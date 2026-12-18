'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const os = require( 'node:os' );
const path = require( 'node:path' );
const hc = require( './health-check.js' );

/**
 * A fake fetch that answers by URL pattern. Each route is [ test( url ) , answer ]; an answer
 * is { status, json } or { status, text } or a function ( url ) returning one, or an Error to throw.
 */
function fakeFetch( routes ) {
	const calls = [];
	const impl = async ( url ) => {
		calls.push( url );
		const route = routes.find( ( r ) => r[ 0 ]( url ) );
		if ( !route ) {
			throw new Error( 'unexpected URL ' + url );
		}
		let a = typeof route[ 1 ] === 'function' ? route[ 1 ]( url ) : route[ 1 ];
		if ( a instanceof Error ) {
			throw a;
		}
		a = Object.assign( { status: 200 }, a );
		return {
			ok: a.status >= 200 && a.status < 300,
			status: a.status,
			headers: { get: () => null },
			json: async () => a.json,
			text: async () => ( a.text !== undefined ? a.text : JSON.stringify( a.json ) )
		};
	};
	return { impl, calls };
}

const has = ( s ) => ( url ) => url.includes( s );

const SITEINFO = {
	query: {
		allmessages: [
			{ name: 'scribunto-common-error-category', content: 'Pages with script errors' },
			{ name: 'cite-tracking-category-cite-error', content: 'Peejinima din kundivira bi viɛla' }
		],
		general: { sitename: 'Wikipedia', lang: 'dag' },
		gadgets: [
			{ id: 'Twinkle', metadata: { module: { scripts: [ 'MediaWiki:Gadget-Twinkle.js', 'MediaWiki:Gadget-twinklewelcome.js' ] } } },
			{ id: 'Calculator', metadata: { module: { scripts: [ 'MediaWiki:Gadget-calculator.js' ] } } }
		]
	}
};
const CATINFO = { query: { pages: [
	{ title: 'Category:Pages with script errors', categoryinfo: { pages: 1047 } },
	{ title: 'Category:Peejinima din kundivira bi viɛla', missing: true }
] } };
const ADMINS = { query: { allusers: [ { name: 'A' }, { name: 'B' } ] } };
const REVS = ( url ) => ( { json: { query: { pages: [ { title: decodeURIComponent( url.match( /titles=([^&]+)/ )[ 1 ] ).replace( /_/g, ' ' ), revisions: [ { revid: 987931, timestamp: '2026-11-18T12:18:22Z' } ] } ] } } } );

function healthyRoutes( overrides ) {
	return ( overrides || [] ).concat( [
		[ has( 'modules=site&' ), { text: 'mw.loader.state({"site":"ready"});' } ],
		[ has( 'modules=ext.gadget' ), { text: 'mw.loader.state({"ext.gadget.Twinkle":"ready"});' } ],
		[ has( 'list=gadgets' ), { json: SITEINFO } ],
		[ has( 'prop=categoryinfo' ), { json: CATINFO } ],
		[ has( 'list=allusers' ), { json: ADMINS } ],
		[ has( 'prop=revisions' ), REVS ]
	] );
}

test( 'parse errors are read from a load.php answer, with page, line and decoded text', () => {
	const text = 'mw.log.error("Parse error: Unexpected \\\\ on line 45 in MediaWiki:Gadget-twinklewelcome.js");\n' +
		'mw.log.error("Parse error: Unexpected: \\u043d\\u0430 on line 671 in MediaWiki:Gadget-twinklespeedy.js");\n' +
		'mw.loader.state({"site":"ready"});';
	assert.deepEqual( hc.parseLoadErrors( text ), [
		{ message: 'Parse error: Unexpected \\ on line 45 in MediaWiki:Gadget-twinklewelcome.js', page: 'MediaWiki:Gadget-twinklewelcome.js', line: 45 },
		{ message: 'Parse error: Unexpected: на on line 671 in MediaWiki:Gadget-twinklespeedy.js', page: 'MediaWiki:Gadget-twinklespeedy.js', line: 671 }
	] );
} );

test( 'a clean load.php answer has no errors', () => {
	assert.deepEqual( hc.parseLoadErrors( 'mw.loader.state({"site":"ready"});' ), [] );
} );

test( 'a wiki with a broken site script and a broken gadget is reported with both, by name', async () => {
	const f = fakeFetch( healthyRoutes( [
		[ has( 'modules=site&' ), { text: 'mw.log.error("Parse error: Unexpected: . on line 37 in MediaWiki:Common.js");' } ],
		[ has( 'modules=ext.gadget' ), { text: 'mw.log.error("Parse error: Unexpected ] on line 1582 in MediaWiki:Gadget-calculator.js");' } ]
	] ) );
	const r = await hc.checkWiki( 'dag', { fetchImpl: f.impl, baseDelayMs: 1 } );
	assert.equal( r.site.status, 'broken' );
	assert.equal( r.site.errors[ 0 ].page, 'MediaWiki:Common.js' );
	assert.equal( r.gadgets.status, 'broken' );
	assert.deepEqual( r.gadgets.broken.map( ( b ) => [ b.gadget, b.page, b.line ] ), [ [ 'Calculator', 'MediaWiki:Gadget-calculator.js', 1582 ] ] );
	assert.equal( r.gadgets.checked, 2 );
	// Category names come from the wiki's own messages, not hard-coded.
	assert.deepEqual( r.categories, [
		{ key: 'script-errors', name: 'Pages with script errors', pages: 1047 },
		{ key: 'reference-errors', name: 'Peejinima din kundivira bi viɛla', pages: 0 }
	] );
	assert.equal( r.interfaceAdmins, 2 );
	assert.equal( r.problems.length, 2 );
	assert.deepEqual( r.problems[ 0 ].lastEdit, { revid: 987931, timestamp: '2026-11-18T12:18:22Z' } );
} );

test( 'when load.php cannot be reached, the site is "not checked", never "ok"', async () => {
	const f = fakeFetch( healthyRoutes( [ [ has( 'modules=site&' ), new Error( 'ECONNRESET' ) ] ] ) );
	const r = await hc.checkWiki( 'ha', { fetchImpl: f.impl, baseDelayMs: 1 } );
	assert.equal( r.site.status, 'not-checked' );
	assert.match( r.site.reason, /ECONNRESET/ );
} );

test( 'an empty load.php answer is "not checked", not "ok"', async () => {
	const f = fakeFetch( healthyRoutes( [ [ has( 'modules=site&' ), { text: '' } ] ] ) );
	const r = await hc.checkWiki( 'ha', { fetchImpl: f.impl, baseDelayMs: 1 } );
	assert.equal( r.site.status, 'not-checked' );
} );

test( 'HTTP 429 is retried with back-off, then the answer is used', async () => {
	let n = 0;
	const f = fakeFetch( healthyRoutes( [ [ has( 'modules=site&' ), () => ( ++n < 3 ? { status: 429, text: '' } : { text: 'mw.loader.state({"site":"ready"});' } ) ] ] ) );
	const r = await hc.checkWiki( 'ha', { fetchImpl: f.impl, baseDelayMs: 1 } );
	assert.equal( r.site.status, 'ok' );
	assert.equal( n, 3 );
} );

test( 'a whole wiki failing is recorded as not checked and the run carries on', async () => {
	const f = fakeFetch( healthyRoutes( [ [ ( url ) => url.indexOf( 'https://zz.' ) === 0, { status: 503, text: '' } ] ] ) );
	const outDir = fs.mkdtempSync( path.join( os.tmpdir(), 'hc-' ) );
	const report = await hc.run( { wikis: [ 'zz', 'dag' ], outDir, fetchImpl: f.impl, delayMs: 0, baseDelayMs: 1, generated: '2026-12-18' } );
	assert.equal( report.wikis.length, 2 );
	assert.equal( report.wikis[ 0 ].site.status, 'not-checked' );
	assert.equal( report.wikis[ 1 ].site.status, 'ok' );
	assert.ok( fs.existsSync( path.join( outDir, 'report.json' ) ) );
	const md = fs.readFileSync( path.join( outDir, 'REPORT.md' ), 'utf8' );
	assert.match( md, /\| zz \| not checked/ );
} );

test( 'the Markdown report gives each problem a draft note saying who can fix it and how to roll back', () => {
	const md = hc.toMarkdown( { generated: '2026-12-18', wikis: [ {
		wiki: 'ha', site: { status: 'broken', errors: [] }, gadgets: { status: 'ok', checked: 3, broken: [] },
		categories: [], interfaceAdmins: 1,
		problems: [ { kind: 'site', page: 'MediaWiki:Common.js', line: 37, message: 'Parse error: Unexpected: . on line 37 in MediaWiki:Common.js', lastEdit: { revid: 987931, timestamp: '2026-11-18T12:18:22Z' } } ]
	} ] } );
	assert.match( md, /MediaWiki:Common\.js/ );
	assert.match( md, /interface administrator/ );
	assert.match( md, /987931/ );
	assert.match( md, /DRAFT/ );
} );

test( 'options passed as undefined keep their defaults (run() passes them through)', async () => {
	let n = 0;
	const f = fakeFetch( healthyRoutes( [ [ has( 'modules=site&' ), () => ( ++n < 2 ? { status: 429, text: '' } : { text: 'mw.loader.state({"site":"ready"});' } ) ] ] ) );
	const r = await hc.checkWiki( 'ha', { fetchImpl: f.impl, retries: undefined, baseDelayMs: 1 } );
	assert.equal( r.site.status, 'ok' );
} );
