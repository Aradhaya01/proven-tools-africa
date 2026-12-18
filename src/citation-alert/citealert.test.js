'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { JSDOM } = require( 'jsdom' );
const { createFakeMw } = require( '../test-helpers/fake-mw.js' );
const { createFakeApi } = require( '../test-helpers/fake-api.js' );
const core = require( './citealert-core.js' );
const glue = require( './citealert-glue.js' );

const en = JSON.parse( fs.readFileSync( path.join( __dirname, '../../i18n/en.json' ), 'utf8' ) );
const ha = JSON.parse( fs.readFileSync( path.join( __dirname, 'categories/ha.json' ), 'utf8' ) );
const LIST = ha.categories;
const DATES = 'CS1 errors: dates';

// ---- C2 core ----
test( 'an error category added by the edit is reported', () => {
	assert.deepEqual( core.addedErrors( [], [ DATES ], LIST ).map( ( e ) => e.name ), [ DATES ] );
} );

test( 'an error the page already had is not reported', () => {
	assert.deepEqual( core.addedErrors( [ DATES ], [ DATES ], LIST ), [] );
} );

test( 'a removed error is not reported', () => {
	assert.deepEqual( core.addedErrors( [ DATES ], [], LIST ), [] );
} );

test( 'non-error categories are ignored', () => {
	assert.deepEqual( core.addedErrors( [], [ 'Mutanen Najeriya' ], LIST ), [] );
} );

test( 'namespace prefixes and underscores are removed', () => {
	assert.deepEqual( core.stripNamespace( [ 'Rukuni:CS1 errors: dates', 'CS1_errors:_dates' ], 'Rukuni' ), [ DATES, DATES ] );
} );

// ---- C2/C3 glue ----
function setup( opts ) {
	const doc = new JSDOM( '<!doctype html><body><div id="mw-content-text"></div></body>' ).window.document;
	const mw = createFakeMw( { config: Object.assign( { wgContentLanguage: 'ha', wgCurRevisionId: 20, wgNamespaceNumber: 0, wgFormattedNamespaces: { 14: 'Rukuni' } }, opts.config || {} ) } );
	const api = createFakeApi( opts.api );
	const fns = glue.attach( { mw, document: doc, api, messages: { en }, categories: { ha } } );
	return { doc, mw, api, fns };
}

const answers = ( after, before, parent ) => ( p ) => {
	if ( p.action === 'query' ) {
		return { value: { query: { pages: [ { revisions: [ { parentid: parent === undefined ? 19 : parent } ], categories: after.map( ( n ) => ( { title: 'Rukuni:' + n } ) ) } ] } } };
	}
	return { value: { parse: { categories: before.map( ( n ) => ( { category: n.replace( / /g, '_' ) } ) ) } } };
};

test( 'after saving an edit that adds an error, the alert names it with a help link', async () => {
	const { doc, fns } = setup( { api: answers( [ DATES, 'Mutane' ], [ 'Mutane' ] ) } );
	const added = await fns.checkLastEdit();
	assert.deepEqual( added.map( ( e ) => e.name ), [ DATES ] );
	const alert = doc.getElementById( 'ptaf-ca-alert' );
	assert.match( alert.textContent, /Your edit added a citation error/ );
	assert.match( alert.querySelector( 'a' ).getAttribute( 'href' ), /#dates$/ );
} );

test( 'several errors are listed', async () => {
	const { doc, fns } = setup( { api: answers( [ DATES, 'Pages with reference errors' ], [] ) } );
	await fns.checkLastEdit();
	assert.match( doc.getElementById( 'ptaf-ca-alert' ).textContent, /2 citation errors/ );
	assert.equal( doc.querySelectorAll( '.ptaf-ca-list li' ).length, 2 );
} );

test( 'no alert when the page already had the error', async () => {
	const { doc, fns } = setup( { api: answers( [ DATES ], [ DATES ] ) } );
	assert.deepEqual( await fns.checkLastEdit(), [] );
	assert.equal( doc.getElementById( 'ptaf-ca-alert' ), null );
} );

test( 'a new page counts every error category as added (one API call only)', async () => {
	const { fns, api } = setup( { api: answers( [ DATES ], [], 0 ) } );
	assert.equal( ( await fns.checkLastEdit() ).length, 1 );
	assert.equal( api.calls.length, 1 );
} );

test( 'not limited to hidden categories (clshow is not used)', async () => {
	const { fns, api } = setup( { api: answers( [], [] ) } );
	await fns.checkLastEdit();
	assert.equal( api.calls[ 0 ].clshow, undefined );
} );

test( 'if the check fails, the editor sees nothing and a warning is logged', async () => {
	const { doc, mw, fns } = setup( { api: () => ( { reject: { code: 'http' } } ) } );
	assert.equal( await fns.checkLastEdit(), null );
	assert.equal( doc.getElementById( 'ptaf-ca-alert' ), null );
	assert.equal( mw.ptafLogs.warn.length, 1 );
} );

test( 'closing the alert removes it for this page view', async () => {
	const { doc, fns } = setup( { api: answers( [ DATES ], [] ) } );
	await fns.checkLastEdit();
	doc.querySelector( '#ptaf-ca-alert .ptaf-notice__close' ).click();
	assert.equal( doc.getElementById( 'ptaf-ca-alert' ), null );
} );

test( 'runs automatically on the postEdit hook', async () => {
	const { doc, mw } = setup( { api: answers( [ DATES ], [] ) } );
	mw.hook( 'postEdit' ).fire();
	await new Promise( ( r ) => {
		setTimeout( r, 20 );
	} );
	assert.ok( doc.getElementById( 'ptaf-ca-alert' ) );
} );

// ---- User sandboxes: the wiki does not put citation errors in categories in the User
// namespace (FACT, hawiki 18 Dec 2026: action=parse gives no CS1 category for User: titles,
// but does for every other namespace). So a sandbox draft is checked as if it were an article.
const BAD = 'Gwaji.<ref>{{Cite web|url=https://example.org/|title=T|date=12th Jan 2020}}</ref>';
const GOOD = 'Gwaji.<ref>{{Cite web|url=https://example.org/|title=T|date=12 January 2020}}</ref>';
const sandbox = { wgNamespaceNumber: 2, wgTitle: 'Essa237/sandbox', wgPageName: 'User:Essa237/sandbox' };

const sandboxAnswers = ( revs ) => ( p ) => {
	if ( p.action === 'query' ) {
		const r = revs[ p.revids ];
		return { value: { query: { pages: [ { revisions: [ { revid: p.revids, parentid: r.parent, slots: { main: { content: r.text } } } ] } ] } } };
	}
	// Stand-in parser: the bad date gives the dates error category, as CS1 does in articles.
	return { value: { parse: { categories: /12th/.test( p.text ) ? [ { category: 'CS1_errors:_dates' } ] : [] } } };
};

test( 'in a user sandbox, the saved text is checked as if it were an article', async () => {
	const { doc, api, fns } = setup( { config: sandbox, api: sandboxAnswers( { 20: { parent: 19, text: BAD }, 19: { parent: 0, text: GOOD } } ) } );
	const added = await fns.checkLastEdit();
	assert.deepEqual( added.map( ( e ) => e.name ), [ DATES ] );
	assert.ok( doc.getElementById( 'ptaf-ca-alert' ) );
	const parses = api.calls.filter( ( c ) => c.action === 'parse' );
	assert.equal( parses.length, 2 );
	parses.forEach( ( c ) => {
		assert.equal( c.method, 'post', 'drafts can be long, so the text is sent by POST' );
		assert.equal( c.title, 'sandbox', 'parsed under an article title, not User:' );
		assert.equal( c.contentmodel, 'wikitext' );
	} );
} );

test( 'in a user sandbox, an error the draft already had is not reported', async () => {
	const { doc, fns } = setup( { config: sandbox, api: sandboxAnswers( { 20: { parent: 19, text: BAD + ' more' }, 19: { parent: 0, text: BAD } } ) } );
	assert.deepEqual( await fns.checkLastEdit(), [] );
	assert.equal( doc.getElementById( 'ptaf-ca-alert' ), null );
} );

test( 'a new user sandbox counts every error as added (one parse only)', async () => {
	const { fns, api } = setup( { config: sandbox, api: sandboxAnswers( { 20: { parent: 0, text: BAD } } ) } );
	assert.equal( ( await fns.checkLastEdit() ).length, 1 );
	assert.equal( api.calls.filter( ( c ) => c.action === 'parse' ).length, 1 );
} );
