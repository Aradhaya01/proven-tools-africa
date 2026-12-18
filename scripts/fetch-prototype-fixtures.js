'use strict';
/**
 * Fetches the real pages the Storybook prototype shows, so every screen matches the live
 * wikis: interface labels, rendered article HTML, and the categories MediaWiki assigns.
 *
 * Read-only: only action=query, action=parse (including parse of a text we supply, which
 * renders a preview and saves nothing) and action=raw. One request at a time, with the
 * required User-Agent, backing off on HTTP 429. Writes stories/fixtures/ only, and only after
 * every request has succeeded.
 *
 * Content is from Wikipedia, CC BY-SA 4.0 (see stories/fixtures/SOURCES.md).
 *
 *   node scripts/fetch-prototype-fixtures.js
 */
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const core = require( '../src/reference-rescue/refrescue-core.js' );

const UA = 'proven-tools-africa-prototype/0.1 (read-only fixture fetch)';
const OUT = path.join( __dirname, '..', 'stories', 'fixtures' );
const FIX = path.join( __dirname, '..', 'src', 'reference-rescue', 'fixtures', 'ha-dabenarti' );

const LABELS = [ 'nstab-main', 'talk', 'vector-view-view', 'vector-view-edit', 'visualeditor-ca-editsource',
	'vector-view-history', 'tagline', 'search', 'searchsuggest-search', 'sitesubtitle', 'publishchanges',
	'showpreview', 'showdiff', 'cancel', 'minoredit', 'watchthis', 'summary', 'editing', 'toolbox',
	'createaccount', 'login', 'vector-page-tools-label', 'mainpage-description', 'postedit-confirmation-saved',
	'currentrev-asof', 'diff-empty', 'lineno', 'currentrev', 'yourtext', 'pagecategories', 'ellipsis',
	// Visual editor and Edit Check (the card Hooked Letters' word list switches on).
	'visualeditor-savedialog-title-save', 'visualeditor-savedialog-label-publish-short', 'visualeditor-savedialog-label-review',
	'visualeditor-savedialog-label-resume-editing', 'visualeditor-editsummary', 'visualeditor-toolbar-paragraph-format',
	'visualeditor-toolbar-insert', 'editcheck-dialog-action-replace', 'editcheck-action-dismiss', 'editcheck-textmatch-replace',
	'editcheck-dialog-title', 'preferences', 'prefs-gadgets' ];

const sleep = ( ms ) => new Promise( ( r ) => {
	setTimeout( r, ms );
} );

async function call( wiki, params, post ) {
	const url = 'https://' + wiki + '.wikipedia.org/w/api.php';
	const body = new URLSearchParams( Object.assign( { format: 'json', formatversion: '2' }, params ) );
	for ( let attempt = 0; attempt < 5; attempt++ ) {
		// Global fetch is stable from Node 21; this dev-only script runs on Node 24.
		// eslint-disable-next-line n/no-unsupported-features/node-builtins
		const get = fetch;
		const res = post ?
			await get( url, { method: 'POST', headers: { 'User-Agent': UA }, body } ) :
			await get( url + '?' + body, { headers: { 'User-Agent': UA } } );
		if ( res.status === 429 ) {
			await sleep( 5000 * ( attempt + 1 ) );
			continue;
		}
		if ( !res.ok ) {
			throw new Error( wiki + ' HTTP ' + res.status );
		}
		const data = await res.json();
		if ( data.error ) {
			throw new Error( wiki + ' API ' + data.error.code + ': ' + data.error.info );
		}
		await sleep( 400 );
		return data;
	}
	throw new Error( wiki + ': still HTTP 429 after retries' );
}

async function raw( wiki, title ) {
	// eslint-disable-next-line n/no-unsupported-features/node-builtins
	const res = await fetch( 'https://' + wiki + '.wikipedia.org/w/index.php?action=raw&title=' + encodeURIComponent( title ), { headers: { 'User-Agent': UA } } );
	if ( !res.ok ) {
		throw new Error( wiki + ' raw ' + title + ' HTTP ' + res.status );
	}
	await sleep( 400 );
	return res.text();
}

/**
 * Make parser HTML safe and offline for the prototype: no images or outside requests,
 * links go nowhere, no scripts or inline handlers.
 *
 * @param {string} html
 * @return {string}
 */
function offline( html ) {
	return html
		.replace( /<script[\s\S]*?<\/script>/gi, '' )
		.replace( /\son[a-z]+="[^"]*"/gi, '' )
		.replace( /<img\b[^>]*?(?:width="(\d+)")?[^>]*?(?:height="(\d+)")?[^>]*>/gi, ( m, w, h ) => '<span class="wf-img" style="width:' + ( w || 120 ) + 'px;height:' + ( h || 80 ) + 'px" role="img" aria-label="Image (not loaded in the prototype)"></span>' )
		.replace( /\s(srcset|src)="[^"]*"/gi, '' )
		.replace( /href="(?!#)[^"]*"/gi, 'href="#"' )
		.replace( /<link\b[^>]*>/gi, '' );
}

async function labels( wiki ) {
	const d = await call( wiki, { action: 'query', meta: 'allmessages', amlang: wiki, ammessages: LABELS.join( '|' ) } );
	const out = {};
	d.query.allmessages.forEach( ( m ) => {
		if ( m.content !== undefined ) {
			out[ m.name ] = m.content;
		}
	} );
	const si = await call( wiki, { action: 'query', meta: 'siteinfo', siprop: 'namespaces|general' } );
	out[ '@namespaces' ] = { 10: si.query.namespaces[ 10 ].name, 14: si.query.namespaces[ 14 ].name };
	out[ '@sitename' ] = si.query.general.sitename;
	return out;
}

async function parsePage( wiki, page ) {
	const d = await call( wiki, { action: 'parse', page, prop: 'text|categories|revid|displaytitle', disableeditsection: '1' } );
	return { html: offline( d.parse.text ), categories: d.parse.categories.map( ( c ) => c.category ), revid: d.parse.revid };
}

async function parseText( wiki, title, text ) {
	const d = await call( wiki, { action: 'parse', title, text, contentmodel: 'wikitext', prop: 'text|categories', disableeditsection: '1', pst: '1' }, true );
	return { html: offline( d.parse.text ), categories: d.parse.categories.map( ( c ) => c.category ) };
}

// The citation the Citation Alert flow asks the editor to add (date written in a way CS1 rejects).
// The citation the Citation Alert flow adds (date written in a way CS1 rejects), and the
// same citation after the editor follows the help text. Only a citation is added, to a
// sentence already in the article: we write no Hausa, Igbo or Yoruba text ourselves.
const BAD_CITATION = '<ref>{{Cite web|url=https://example.org/|title=Example source|date=12th Jan 2020}}</ref>';
const GOOD_CITATION = '<ref>{{Cite web|url=https://example.org/|title=Example source|date=12 January 2020}}</ref>';

/**
 * Put the citation at the end of the last text line before the references heading.
 *
 * @param {string} text
 * @param {string} cite
 * @return {string}
 */
function addCitation( text, cite ) {
	const lines = text.split( '\n' );
	const refsAt = lines.findIndex( ( l ) => /\{\{\s*(reflist|references|manazarta|itọ́kasí)|<references/i.test( l ) );
	let heading = refsAt;
	while ( heading > 0 && !/^==/.test( lines[ heading ] ) ) {
		heading--;
	}
	for ( let i = heading - 1; i >= 0; i-- ) {
		if ( /^[^{|}=*#<!\[\s]/.test( lines[ i ] ) && /[.!?)>]\s*$/.test( lines[ i ] ) ) {
			lines[ i ] = lines[ i ].replace( /\s*$/, '' ) + cite;
			return lines.join( '\n' );
		}
	}
	throw new Error( 'No text line before the references to attach the citation to' );
}

async function main() {
	const out = {};
	out[ 'labels-ha.json' ] = await labels( 'ha' );
	out[ 'labels-dag.json' ] = await labels( 'dag' );
	out[ 'labels-so.json' ] = await labels( 'so' );
	out[ 'labels-yo.json' ] = await labels( 'yo' );
	out[ 'labels-ig.json' ] = await labels( 'ig' );

	// A · Reference Rescue: before (live) and after (the rescued text, rendered as a preview).
	const pageText = fs.readFileSync( path.join( FIX, 'page.wikitext' ), 'utf8' );
	const sourceText = fs.readFileSync( path.join( FIX, 'source.wikitext' ), 'utf8' );
	const before = await parseText( 'ha', 'Dabenarti', pageText );
	const after = await parseText( 'ha', 'Dabenarti', core.rescue( pageText, sourceText ).text );
	out[ 'a-dabenarti.json' ] = { title: 'Dabenarti', before, after };

	// A · Yoruba: a second real broken page.
	const yoFix = path.join( __dirname, '..', 'src', 'reference-rescue', 'fixtures', 'yo-ituen-basi' );
	const yoPage = fs.readFileSync( path.join( yoFix, 'page.wikitext' ), 'utf8' );
	const yoSource = fs.readFileSync( path.join( yoFix, 'source.wikitext' ), 'utf8' );
	out[ 'a-ituen-basi.json' ] = {
		title: 'Ituen Basi',
		before: await parseText( 'yo', 'Ituen Basi', yoPage ),
		after: await parseText( 'yo', 'Ituen Basi', core.rescue( yoPage, yoSource ).text )
	};

	// B · a short real Hausa article that uses two demo-list words.
	const fbTitle = 'First Bank (Nijeriya)';
	out[ 'b-first-bank.json' ] = { title: fbTitle, wikitext: await raw( 'ha', fbTitle ), before: await parsePage( 'ha', fbTitle ) };

	// C · one real article per wiki: as it is, with the bad citation, and after the fix.
	const cPages = { ha: fbTitle, ig: 'The Nation (Nigeria)', yo: 'People\'s Democratic Party' };
	for ( const [ wiki, title ] of Object.entries( cPages ) ) {
		const text = await raw( wiki, title );
		const withCitation = addCitation( text, BAD_CITATION );
		const fixedText = withCitation.replace( BAD_CITATION, GOOD_CITATION );
		out[ 'c-' + wiki + '.json' ] = {
			wiki, title, wikitext: text, citation: BAD_CITATION, goodCitation: GOOD_CITATION,
			before: await parsePage( wiki, title ),
			withCitation: Object.assign( { text: withCitation }, await parseText( wiki, title, withCitation ) ),
			fixed: Object.assign( { text: fixedText }, await parseText( wiki, title, fixedText ) )
		};
	}

	// D1 · Hausa Common.js: the page the broken script should update, and the live server answer.
	out[ 'd1-ha.json' ] = { milestone: await parsePage( 'ha', 'Wikipedia:Edit Miliyan 1!' ) };

	// D3 · Dagbani: a live article that shows the Portal Lua error.
	// The full page is over 500 KB: keep its first two paragraphs and the paragraph with the error.
	const film = await parsePage( 'dag', '2022 in film' );
	const paras = film.html.match( /<p>[\s\S]*?<\/p>/g ) || [];
	const errPara = paras.find( ( x ) => x.includes( 'scribunto-error' ) );
	if ( !errPara ) {
		throw new Error( 'dag "2022 in film" no longer shows a Lua error: re-check the D3 note' );
	}
	const lead = paras.filter( ( x ) => x.replace( /<[^>]+>/g, '' ).trim().length > 40 ).slice( 0, 2 ).join( '\n' );
	out[ 'd3-dag.json' ] = {
		title: '2022 in film',
		revid: film.revid,
		before: { html: lead + '\n<p>…</p>\n' + errPara, categories: film.categories },
		// What the guard does (renders nothing): the same paragraph without the Lua error.
		// Simulated: the fix is not saved on the wiki, so the wiki cannot render it yet.
		after: { html: lead + '\n<p>…</p>\n' + errPara.replace( /<strong class="error"><span class="scribunto-error[\s\S]*?<\/span><\/strong>/, '' ) }
	};

	// D2 · Somali: a short real article (opening only) to frame the broken-gadget screens.
	const mq = await parsePage( 'so', 'Muqdisho' );
	const mqParas = ( mq.html.match( /<p>[\s\S]*?<\/p>/g ) || [] ).filter( ( x ) => x.replace( /<[^>]+>/g, '' ).trim().length > 40 ).slice( 0, 2 );
	if ( !mqParas.length ) {
		throw new Error( 'so "Muqdisho" has no text paragraphs' );
	}
	out[ 'd2-so.json' ] = { title: 'Muqdisho', revid: mq.revid, html: mqParas.join( '\n' ) };

	fs.mkdirSync( OUT, { recursive: true } );
	for ( const [ name, data ] of Object.entries( out ) ) {
		fs.writeFileSync( path.join( OUT, name ), JSON.stringify( data, null, '\t' ) + '\n' );
	}
	fs.writeFileSync( path.join( OUT, 'SOURCES.md' ), '# Prototype fixtures\n\nFetched ' + new Date().toISOString().slice( 0, 10 ) +
		' by `scripts/fetch-prototype-fixtures.js` (read-only). Article HTML is Wikipedia content, CC BY-SA 4.0; see each page\'s history on ha.wikipedia.org / dag.wikipedia.org. Images and links are removed so the prototype works offline. "after" and "withCitation" are previews rendered by the wiki\'s own parser (`action=parse` with our text); nothing was saved.\n' );
	console.log( 'wrote ' + Object.keys( out ).length + ' fixture files to stories/fixtures/' );
}

if ( require.main === module ) {
	main().catch( ( e ) => {
		console.error( 'fetch-prototype-fixtures: ' + e.message + '\nNothing was written.' );
		process.exitCode = 1;
	} );
}
