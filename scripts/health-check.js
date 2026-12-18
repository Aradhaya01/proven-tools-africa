'use strict';
/**
 * Wiki Health Check: finds site code that is broken on African-language Wikipedias.
 *
 * When a wiki's site JavaScript or a gadget fails to parse, MediaWiki drops it and each
 * visitor's browser only logs "Parse error ..." in its console: nothing on the page says so.
 * This script asks each wiki the same thing the browser asks, and reads those errors.
 *
 * For each wiki, read-only, about 4 requests (+1 per problem):
 *   1. api.php: the wiki's own names for its error tracking categories, and its gadget list;
 *   2. load.php?modules=site: the site script (MediaWiki:Common.js and skin scripts);
 *   3. load.php?modules=ext.gadget.<id>|...: every gadget, in batches;
 *   4. api.php: page counts of the error categories; number of interface administrators;
 *   5. for each broken page: its latest revision (id and time), for the rollback line.
 *
 * Results per check: "ok", "broken", or "not-checked" (with the reason). A request that
 * fails or an answer that does not look like a load.php answer is never counted as "ok".
 * One wiki failing does not stop the others. No user names are stored.
 *
 * Usage:
 *   node scripts/health-check.js              # all wikis in WIKIS, writes health/
 *   node scripts/health-check.js ha so dag    # only these
 *
 * Output: health/report.json and health/REPORT.md (summary table and a DRAFT fix-it note
 * per problem, for a person to check and post; this script never edits a wiki).
 */

const fs = require( 'node:fs' );
const path = require( 'node:path' );

const USER_AGENT = 'proven-tools-africa-health-check/0.1 (read-only; https://www.mediawiki.org/wiki/API:Etiquette)';
const OUT_DIR = path.join( __dirname, '..', 'health' );

// African-language Wikipedias checked by default. Not a complete list: add codes here.
const WIKIS = [ 'ak', 'am', 'bm', 'dag', 'ee', 'ff', 'ha', 'ig', 'kab', 'lg', 'ln', 'ny', 'om', 'rw',
	'sn', 'so', 'ss', 'st', 'sw', 'ti', 'tn', 'ts', 'tw', 've', 'wo', 'xh', 'yo', 'zu' ];

const CATEGORY_MESSAGES = [
	{ key: 'script-errors', message: 'scribunto-common-error-category' },
	{ key: 'reference-errors', message: 'cite-tracking-category-cite-error' }
];
const GADGET_BATCH = 40;

function sleep( ms ) {
	return new Promise( ( resolve ) => {
		setTimeout( resolve, ms );
	} );
}

/**
 * GET a URL; back off and retry on HTTP 429. Throws on any other non-2xx answer.
 *
 * @param {string} url
 * @param {Object} o { fetchImpl, retries, baseDelayMs }
 * @return {Promise<Object>} the response
 */
async function get( url, o ) {
	for ( let attempt = 0; ; attempt++ ) {
		const res = await o.fetchImpl( url, { headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT } } );
		if ( res.status === 429 && attempt < o.retries ) {
			await sleep( o.baseDelayMs * Math.pow( 2, attempt ) );
			continue;
		}
		if ( !res.ok ) {
			throw new Error( 'HTTP ' + res.status + ' for ' + url );
		}
		return res;
	}
}

async function api( wiki, params, o ) {
	const q = new URLSearchParams( Object.assign( { action: 'query', format: 'json', formatversion: '2' }, params ) );
	const data = await ( await get( 'https://' + wiki + '.wikipedia.org/w/api.php?' + q, o ) ).json();
	if ( data.error ) {
		throw new Error( 'API error ' + data.error.code + ': ' + data.error.info );
	}
	return data;
}

async function loadScripts( wiki, modules, o ) {
	const text = await ( await get( 'https://' + wiki + '.wikipedia.org/w/load.php?modules=' +
		modules.map( encodeURIComponent ).join( '|' ) + '&only=scripts&skin=vector-2022', o ) ).text();
	// A real answer always registers module states; anything else is not a usable answer.
	if ( !text || !text.includes( 'mw.loader' ) && !text.includes( 'mw.log.error' ) ) {
		throw new Error( 'unexpected load.php answer (' + ( text ? text.length + ' bytes' : 'empty' ) + ')' );
	}
	return text;
}

/**
 * Read the parse errors ResourceLoader reports in a load.php answer.
 *
 * @param {string} text
 * @return {{message:string, page:string|null, line:number|null}[]}
 */
function parseLoadErrors( text ) {
	const out = [];
	const re = /mw\.log\.error\(\s*"((?:[^"\\]|\\.)*)"\s*\)/g;
	let m;
	while ( ( m = re.exec( text ) ) ) {
		let message;
		try {
			message = JSON.parse( '"' + m[ 1 ] + '"' );
		} catch ( e ) {
			message = m[ 1 ];
		}
		const where = message.match( /on line (\d+) in (\S+)$/ );
		out.push( { message, page: where ? where[ 2 ] : null, line: where ? Number( where[ 1 ] ) : null } );
	}
	return out;
}

/** Copy only the options that are set, so `undefined` never replaces a default. */
function definedOnly( obj ) {
	const out = {};
	Object.keys( obj || {} ).forEach( ( k ) => {
		if ( obj[ k ] !== undefined ) {
			out[ k ] = obj[ k ];
		}
	} );
	return out;
}

function notChecked( err ) {
	return { status: 'not-checked', reason: String( err && err.message || err ) };
}

/**
 * Check one wiki. Never throws: every failure becomes a "not-checked" result.
 *
 * @param {string} wiki
 * @param {Object} [opts] { fetchImpl, retries, baseDelayMs }
 * @return {Promise<Object>}
 */
async function checkWiki( wiki, opts ) {
	const o = Object.assign( {
		// eslint-disable-next-line n/no-unsupported-features/node-builtins
		fetchImpl: globalThis.fetch, retries: 4, baseDelayMs: 2000
	}, definedOnly( opts ) );
	const result = {
		wiki,
		site: { status: 'not-checked', reason: 'not reached' },
		gadgets: { status: 'not-checked', reason: 'not reached', checked: 0, broken: [] },
		categories: [],
		interfaceAdmins: null,
		problems: []
	};

	let info;
	try {
		info = ( await api( wiki, {
			meta: 'allmessages|siteinfo', siprop: 'general',
			ammessages: CATEGORY_MESSAGES.map( ( c ) => c.message ).join( '|' ),
			list: 'gadgets', gaprop: 'id|metadata'
		}, o ) ).query;
	} catch ( e ) {
		const nc = notChecked( e );
		result.site = nc;
		result.gadgets = Object.assign( { checked: 0, broken: [] }, nc );
		return result;
	}

	// 2. Site script.
	try {
		const errors = parseLoadErrors( await loadScripts( wiki, [ 'site' ], o ) );
		result.site = { status: errors.length ? 'broken' : 'ok', errors };
	} catch ( e ) {
		result.site = notChecked( e );
	}

	// 3. Gadgets, in batches; each error is mapped back to the gadget owning that page.
	const gadgets = info.gadgets || [];
	const owner = {};
	gadgets.forEach( ( g ) => {
		( ( g.metadata && g.metadata.module && g.metadata.module.scripts ) || [] ).forEach( ( p ) => {
			owner[ p ] = g.id;
		} );
	} );
	try {
		const broken = [];
		for ( let i = 0; i < gadgets.length; i += GADGET_BATCH ) {
			const ids = gadgets.slice( i, i + GADGET_BATCH ).map( ( g ) => 'ext.gadget.' + g.id );
			parseLoadErrors( await loadScripts( wiki, ids, o ) ).forEach( ( err ) => {
				broken.push( Object.assign( { gadget: owner[ err.page ] || null }, err ) );
			} );
		}
		result.gadgets = { status: broken.length ? 'broken' : 'ok', checked: gadgets.length, broken };
	} catch ( e ) {
		result.gadgets = Object.assign( { checked: 0, broken: [] }, notChecked( e ) );
	}

	// 4. Error categories (names in the wiki's own language) and interface administrators.
	const names = {};
	( info.allmessages || [] ).forEach( ( m ) => {
		names[ m.name ] = m.content;
	} );
	try {
		const wanted = CATEGORY_MESSAGES.filter( ( c ) => names[ c.message ] );
		const pages = wanted.length ? ( await api( wiki, {
			prop: 'categoryinfo', titles: wanted.map( ( c ) => 'Category:' + names[ c.message ] ).join( '|' )
		}, o ) ).query.pages : [];
		result.categories = wanted.map( ( c ) => {
			const p = pages.find( ( x ) => x.title.slice( x.title.indexOf( ':' ) + 1 ) === names[ c.message ] );
			return { key: c.key, name: names[ c.message ], pages: p && p.categoryinfo ? p.categoryinfo.pages : 0 };
		} );
	} catch ( e ) {
		result.categories = CATEGORY_MESSAGES.map( ( c ) => ( { key: c.key, name: names[ c.message ] || null, pages: null, reason: String( e.message ) } ) );
	}
	try {
		result.interfaceAdmins = ( await api( wiki, { list: 'allusers', augroup: 'interface-admin', aulimit: 'max' }, o ) ).query.allusers.length;
	} catch ( e ) {
		result.interfaceAdmins = null;
	}

	// 5. One entry per broken page, with its latest revision for the rollback line.
	const problems = [];
	( result.site.errors || [] ).forEach( ( e ) => problems.push( Object.assign( { kind: 'site', gadget: null }, e ) ) );
	result.gadgets.broken.forEach( ( e ) => problems.push( Object.assign( { kind: 'gadget' }, e ) ) );
	for ( const p of problems ) {
		p.lastEdit = null;
		if ( !p.page ) {
			continue;
		}
		try {
			const pg = ( await api( wiki, { prop: 'revisions', titles: p.page, rvprop: 'ids|timestamp', rvlimit: '1' }, o ) ).query.pages[ 0 ];
			const rev = pg && pg.revisions && pg.revisions[ 0 ];
			p.lastEdit = rev ? { revid: rev.revid, timestamp: rev.timestamp } : null;
		} catch ( e ) {
			p.lastEditReason = String( e.message );
		}
	}
	result.problems = problems;
	return result;
}

function statusText( c ) {
	if ( c.status === 'not-checked' ) {
		return 'not checked (' + c.reason + ')';
	}
	return c.status === 'broken' ? '**BROKEN**' : 'ok';
}

function whoCanFix( page ) {
	if ( /^MediaWiki:.*\.(js|css|json)$/.test( page || '' ) ) {
		return 'an interface administrator (site and gadget code pages need that right)';
	}
	return 'an editor with rights to that page';
}

/**
 * @param {Object} report { generated, wikis: [ checkWiki results ] }
 * @return {string}
 */
function toMarkdown( report ) {
	const cat = ( w, key ) => {
		const c = w.categories.find( ( x ) => x.key === key );
		return c && c.pages !== null ? String( c.pages ) : '?';
	};
	const lines = [
		'# Wiki Health Check: ' + report.generated,
		'',
		'Generated by `scripts/health-check.js` (read-only). "not checked" means the wiki did not answer usably: it is **not** a pass.',
		'Gadgets: number checked; broken ones are listed below. Category counts use each wiki\'s own category names.',
		'',
		'| Wiki | Site script | Gadgets | Pages with script errors | Pages with reference errors | Interface admins |',
		'|---|---|---|---|---|---|'
	];
	report.wikis.forEach( ( w ) => {
		const g = w.gadgets.status === 'not-checked' ? statusText( w.gadgets ) :
			( w.gadgets.status === 'broken' ? '**' + w.gadgets.broken.length + ' errors** in ' : 'ok, ' ) + w.gadgets.checked + ' checked';
		lines.push( '| ' + w.wiki + ' | ' + statusText( w.site ) + ' | ' + g + ' | ' + cat( w, 'script-errors' ) + ' | ' +
			cat( w, 'reference-errors' ) + ' | ' + ( w.interfaceAdmins === null ? '?' : w.interfaceAdmins ) + ' |' );
	} );
	const withProblems = report.wikis.filter( ( w ) => w.problems.length );
	lines.push( '', '## Draft fix-it notes', '' );
	if ( !withProblems.length ) {
		lines.push( 'No broken site scripts or gadgets found in the wikis that answered.' );
	}
	withProblems.forEach( ( w ) => {
		lines.push( '### ' + w.wiki + '.wikipedia.org', '', '> DRAFT, generated: a person must check the cause and write the fix before posting.', '' );
		w.problems.forEach( ( p ) => {
			lines.push( '- **' + ( p.page || 'unknown page' ) + '**' + ( p.gadget ? ' (gadget ' + p.gadget + ')' : ' (site script)' ) );
			lines.push( '  - What visitors\' browsers log: `' + p.message + '`' );
			lines.push( '  - Effect: ' + ( p.kind === 'site' ? 'none of the site-wide JavaScript runs, for anyone.' : 'this gadget does not load for anyone who has it on.' ) );
			lines.push( '  - Who can fix: ' + whoCanFix( p.page ) + '. This wiki has ' + ( w.interfaceAdmins === null ? 'an unknown number of' : w.interfaceAdmins ) + ' interface administrator(s)' +
				( w.interfaceAdmins === 0 ? '; ask global interface editors on Meta.' : '.' ) );
			lines.push( '  - Rollback reference: current revision ' + ( p.lastEdit ? p.lastEdit.revid + ' (' + p.lastEdit.timestamp + '). The error may come from this or an earlier edit: check the history.' : 'unknown.' ) );
			lines.push( '  - Test without risk: open `https://' + w.wiki + '.wikipedia.org/w/load.php?modules=' + ( p.kind === 'site' ? 'site' : 'ext.gadget.' + p.gadget ) + '&only=scripts` after the fix: no `Parse error` should remain.' );
		} );
		lines.push( '' );
	} );
	return lines.join( '\n' ) + '\n';
}

/**
 * Check every wiki (one after the other, politely), then write the report.
 *
 * @param {Object} [opts] { wikis, outDir, fetchImpl, delayMs, baseDelayMs, generated }
 * @return {Promise<Object>} the report
 */
async function run( opts ) {
	const o = Object.assign( { wikis: WIKIS, outDir: OUT_DIR, delayMs: 1500, generated: new Date().toISOString().slice( 0, 10 ) }, definedOnly( opts ) );
	const wikis = [];
	for ( const wiki of o.wikis ) {
		if ( wikis.length ) {
			await sleep( o.delayMs );
		}
		wikis.push( await checkWiki( wiki, { fetchImpl: o.fetchImpl, baseDelayMs: o.baseDelayMs } ) );
	}
	const report = { generated: o.generated, tool: 'scripts/health-check.js', wikis };
	fs.mkdirSync( o.outDir, { recursive: true } );
	fs.writeFileSync( path.join( o.outDir, 'report.json' ), JSON.stringify( report, null, '\t' ) + '\n' );
	fs.writeFileSync( path.join( o.outDir, 'REPORT.md' ), toMarkdown( report ) );
	return report;
}

module.exports = { parseLoadErrors, checkWiki, toMarkdown, run, WIKIS };

if ( require.main === module ) {
	const args = process.argv.slice( 2 ).filter( ( a ) => /^[a-z-]+$/.test( a ) );
	run( args.length ? { wikis: args } : {} ).then( ( r ) => {
		const broken = r.wikis.filter( ( w ) => w.problems.length ).map( ( w ) => w.wiki + ' (' + w.problems.length + ')' );
		const unchecked = r.wikis.filter( ( w ) => w.site.status === 'not-checked' || w.gadgets.status === 'not-checked' ).map( ( w ) => w.wiki );
		const none = r.wikis.every( ( w ) => w.site.status === 'not-checked' && w.gadgets.status === 'not-checked' );
		if ( none ) {
			// Fail closed: a report where nothing could be checked must not look like a clean run.
			process.exitCode = 1;
		}
		console.log( ( none ? 'FAILED: no wiki could be checked. ' : '' ) + 'checked ' + r.wikis.length + ' wikis; with problems: ' + ( broken.join( ', ' ) || 'none' ) +
			'; not fully checked: ' + ( unchecked.join( ', ' ) || 'none' ) + '. Wrote health/report.json and health/REPORT.md' );
	}, ( e ) => {
		console.error( 'health-check: ' + e.message );
		process.exitCode = 1;
	} );
}
