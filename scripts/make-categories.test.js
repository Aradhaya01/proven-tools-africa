'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const os = require( 'node:os' );
const path = require( 'node:path' );
const gen = require( './make-categories.js' );

const ROOT = path.join( __dirname, '..' );

// Computed once from the stored hawiki copy (revid 72796, fetched 18 Dec 2026)
// and cross-checked two ways: (1) an independent awk extraction of
// `category = '...'` lines in error_conditions gave the same 56 CS1 names;
// (2) live `prop=categoryinfo` on hawiki: 39 of these 57 have members, e.g.
// "Pages with reference errors" 20,874, "Pages with empty citations" 4,910,
// "CS1 errors: param-access" 1,178, "CS1 errors: dates" 482 (no title was
// normalized by the API, so the names are canonical).
// Note: "CS1 errors: SSRN" and "CS1 errors: ssrn" are both real (upstream quirk).
const HA_EXPECTED = [
	[ 'cite', 'Pages with reference errors', 'cite-tracking-category-cite-error', 'reference-tags' ],
	[ 'cs1', 'CS1 errors: ASIN', 'err_bad_asin', 'identifiers' ],
	[ 'cs1', 'CS1 errors: DOI', 'err_bad_doi', 'identifiers' ],
	[ 'cs1', 'CS1 errors: HDL', 'err_bad_hdl', 'identifiers' ],
	[ 'cs1', 'CS1 errors: ISBN', 'err_bad_isbn', 'identifiers' ],
	[ 'cs1', 'CS1 errors: ISMN', 'err_bad_ismn', 'identifiers' ],
	[ 'cs1', 'CS1 errors: ISSN', 'err_bad_issn', 'identifiers' ],
	[ 'cs1', 'CS1 errors: JFM', 'err_bad_jfm', 'identifiers' ],
	[ 'cs1', 'CS1 errors: LCCN', 'err_bad_lccn', 'identifiers' ],
	[ 'cs1', 'CS1 errors: MR', 'err_bad_mr', 'identifiers' ],
	[ 'cs1', 'CS1 errors: OCLC', 'err_bad_oclc', 'identifiers' ],
	[ 'cs1', 'CS1 errors: OL', 'err_bad_ol', 'identifiers' ],
	[ 'cs1', 'CS1 errors: PMC', 'err_bad_pmc', 'identifiers' ],
	[ 'cs1', 'CS1 errors: PMID', 'err_bad_pmid', 'identifiers' ],
	[ 'cs1', 'CS1 errors: S2CID', 'bad_s2cid_err', 'identifiers' ],
	[ 'cs1', 'CS1 errors: SBN', 'err_bad_sbn', 'identifiers' ],
	[ 'cs1', 'CS1 errors: SSRN', 'err_bad_ssrn', 'identifiers' ],
	[ 'cs1', 'CS1 errors: URL–wikilink conflict', 'err_wikilink_in_url', 'url' ],
	[ 'cs1', 'CS1 errors: Vancouver style', 'err_vancouver', 'names' ],
	[ 'cs1', 'CS1 errors: ZBL', 'err_bad_zbl', 'identifiers' ],
	[ 'cs1', 'CS1 errors: arXiv', 'err_arxiv_missing', 'identifiers' ],
	[ 'cs1', 'CS1 errors: bibcode', 'err_bad_bibcode', 'identifiers' ],
	[ 'cs1', 'CS1 errors: bioRxiv', 'err_bad_biorxiv', 'identifiers' ],
	[ 'cs1', 'CS1 errors: chapter ignored', 'err_chapter_ignored', 'parameters' ],
	[ 'cs1', 'CS1 errors: citeseerx', 'err_bad_citeseerx', 'identifiers' ],
	[ 'cs1', 'CS1 errors: class', 'err_class_ignored', 'identifiers' ],
	[ 'cs1', 'CS1 errors: contributor', 'err_contributor_ignored', 'names' ],
	[ 'cs1', 'CS1 errors: dates', 'err_bad_date', 'dates' ],
	[ 'cs1', 'CS1 errors: deprecated parameters', 'err_deprecated_params', 'parameters' ],
	[ 'cs1', 'CS1 errors: display-names', 'err_disp_name', 'names' ],
	[ 'cs1', 'CS1 errors: empty unknown parameters', 'err_param_unknown_empty', 'parameters' ],
	[ 'cs1', 'CS1 errors: explicit use of et al.', 'err_etal', 'names' ],
	[ 'cs1', 'CS1 errors: external links', 'err_param_has_ext_link', 'url' ],
	[ 'cs1', 'CS1 errors: generic title', 'err_generic_title', 'missing-title' ],
	[ 'cs1', 'CS1 errors: invalid parameter value', 'err_invalid_param_val', 'parameters' ],
	[ 'cs1', 'CS1 errors: invisible characters', 'err_invisible_char', 'formatting' ],
	[ 'cs1', 'CS1 errors: markup', 'err_apostrophe_markup', 'formatting' ],
	[ 'cs1', 'CS1 errors: message-id', 'err_bad_usenet_id', 'identifiers' ],
	[ 'cs1', 'CS1 errors: missing name', 'err_first_missing_last', 'names' ],
	[ 'cs1', 'CS1 errors: missing periodical', 'err_missing_periodical', 'parameters' ],
	[ 'cs1', 'CS1 errors: missing pipe', 'err_missing_pipe', 'formatting' ],
	[ 'cs1', 'CS1 errors: param-access', 'err_param_access_requires_param', 'url' ],
	[ 'cs1', 'CS1 errors: parameter link', 'err_bad_paramlink', 'parameters' ],
	[ 'cs1', 'CS1 errors: script parameters', 'err_script_parameter', 'translated-title' ],
	[ 'cs1', 'CS1 errors: ssrn', 'err_ssrn_missing', 'identifiers' ],
	[ 'cs1', 'CS1 errors: translated title', 'err_trans_missing_title', 'translated-title' ],
	[ 'cs1', 'Pages using citations with accessdate and no URL', 'err_accessdate_missing_url', 'url' ],
	[ 'cs1', 'Pages using citations with format and no URL', 'err_format_missing_url', 'url' ],
	[ 'cs1', 'Pages using web citations with no URL', 'err_cite_web_url', 'url' ],
	[ 'cs1', 'Pages with URL errors', 'err_bad_url', 'url' ],
	[ 'cs1', 'Pages with archiveurl citation errors', 'err_archive_missing_date', 'archive-link' ],
	[ 'cs1', 'Pages with citations having bare URLs', 'err_bare_url_missing_title', 'url' ],
	[ 'cs1', 'Pages with citations having redundant parameters', 'err_redundant_parameters', 'parameters' ],
	[ 'cs1', 'Pages with citations lacking titles', 'err_citation_missing_title', 'missing-title' ],
	[ 'cs1', 'Pages with citations using unnamed parameters', 'err_text_ignored', 'parameters' ],
	[ 'cs1', 'Pages with citations using unsupported parameters', 'err_parameter_ignored', 'parameters' ],
	[ 'cs1', 'Pages with empty citations', 'err_empty_citation', 'empty-citation' ]
].map( ( [ kind, name, key, helpAnchor ] ) => ( { name, kind, key, helpAnchor } ) );

function buildFromFixture( wiki ) {
	return gen.buildWikiFile( Object.assign( {}, gen.loadFixture( wiki ), { generated: '2026-12-18' } ) );
}

function tmpDir() {
	return fs.mkdtempSync( path.join( os.tmpdir(), 'make-categories-' ) );
}

test( 'stored ha configuration yields the exact known category list', () => {
	const out = buildFromFixture( 'ha' );
	assert.equal( out.wiki, 'ha' );
	assert.deepEqual( out.source, { page: 'Module:Citation/CS1/Configuration', revid: 72796, messages: [ 'cite-tracking-category-cite-error' ] } );
	assert.deepEqual( out.categories, HA_EXPECTED );
} );

test( 'no maintenance or property categories are included (all wikis)', () => {
	for ( const wiki of gen.WIKIS ) {
		for ( const c of buildFromFixture( wiki ).categories ) {
			assert.doesNotMatch( c.name, /^CS1 (maint|properties)|^CS1: /, wiki + ': ' + c.name );
			assert.doesNotMatch( c.key, /^maint_/, wiki + ': ' + c.key );
			assert.doesNotMatch( c.name, /\$\d/, wiki + ': ' + c.name );
		}
	}
} );

test( 'old (yo) and new (ig) module styles both parse', () => {
	const yo = buildFromFixture( 'yo' );
	const ig = buildFromFixture( 'ig' );
	const yoNames = yo.categories.map( ( c ) => c.name );
	const igNames = ig.categories.map( ( c ) => c.name );
	// yo keys have no err_ prefix (old module)
	assert.ok( yo.categories.some( ( c ) => c.key === 'bad_date' && c.name === 'CS1 errors: dates' ) );
	assert.ok( yoNames.includes( 'Pages with empty citations' ) );
	assert.ok( igNames.includes( 'CS1 errors: unsupported parameter' ) );
	assert.ok( igNames.includes( 'CS1 errors: access-date without URL' ) );
	assert.ok( !igNames.includes( 'Pages using citations with accessdate and no URL' ) );
} );

test( 'output is sorted deterministically and has no duplicate names', () => {
	for ( const wiki of gen.WIKIS ) {
		const cats = buildFromFixture( wiki ).categories;
		const names = cats.map( ( c ) => c.name );
		assert.equal( new Set( names ).size, names.length, wiki );
		const sorted = cats.slice().sort( ( a, b ) => ( a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0 ) );
		assert.deepEqual( cats, sorted, wiki );
	}
} );

test( 'committed categories/*.json match what the stored copies produce', () => {
	for ( const wiki of gen.WIKIS ) {
		const committed = JSON.parse( fs.readFileSync( path.join( ROOT, 'src/citation-alert/categories', wiki + '.json' ), 'utf8' ) );
		const built = buildFromFixture( wiki );
		assert.deepEqual( committed.categories, built.categories, wiki + ': run `node scripts/make-categories.js --from-fixtures`' );
		assert.deepEqual( committed.source, built.source, wiki );
		assert.equal( typeof committed.source.revid, 'number' );
	}
} );

test( 'every helpAnchor has a section in docs/help/citation-errors.md', () => {
	const help = fs.readFileSync( path.join( ROOT, 'docs/help/citation-errors.md' ), 'utf8' );
	const anchors = new Set( [ gen.HELP_FALLBACK ] );
	for ( const wiki of gen.WIKIS ) {
		buildFromFixture( wiki ).categories.forEach( ( c ) => anchors.add( c.helpAnchor ) );
	}
	for ( const a of anchors ) {
		assert.ok( help.includes( '<a id="' + a + '"></a>' ), 'missing help anchor: ' + a );
	}
} );

test( 'normalizeCategoryName applies MediaWiki title rules', () => {
	assert.equal( gen.normalizeCategoryName( 'pages_with  reference errors ', 'first-letter' ), 'Pages with reference errors' );
	assert.equal( gen.normalizeCategoryName( 'pages with x', 'case-sensitive' ), 'pages with x' );
} );

test( 'parser decodes Lua escapes and skips comments', () => {
	const lua = [
		'local error_conditions = {',
		'\t--[[ a long comment with { braces } ]]',
		'\terr_a = { message = \'x\' .. y, anchor = "a", category = \'CS1 errors: en\\226\\128\\147dash\' }, -- line { comment',
		'\tmaint_b = { category = \'CS1 maint: $1\' },',
		'\terr_c = { message = [[long { string ]]}',
		'}'
	].join( '\n' );
	assert.deepEqual( gen.parseCs1ErrorEntries( lua ), [ { name: 'CS1 errors: en–dash', key: 'err_a', anchor: 'a' } ] );
} );

test( 'parser fails closed on a computed error category', () => {
	const lua = 'local error_conditions = {\n\terr_a = { category = \'CS1 errors: \' .. x },\n}';
	assert.throws( () => gen.parseCs1ErrorEntries( lua ), /not a plain string/ );
	assert.throws( () => gen.parseCs1ErrorEntries( 'local other = {}' ), /error_conditions table not found/ );
} );

function fakeResponse( status, body ) {
	return {
		status,
		ok: status >= 200 && status < 300,
		headers: { get: () => null },
		json: async () => body
	};
}

/** A fake fetch that serves the stored copies, failing for one wiki. */
function fixtureFetch( failWiki, failWith ) {
	const calls = [];
	const impl = async ( url ) => {
		const wiki = new URL( url ).hostname.split( '.' )[ 0 ];
		calls.push( wiki );
		if ( wiki === failWiki ) {
			if ( failWith === 'throw' ) {
				throw new TypeError( 'fetch failed' );
			}
			return fakeResponse( failWith, {} );
		}
		const f = gen.loadFixture( wiki );
		return fakeResponse( 200, { query: {
			pages: [ { title: gen.CONFIG_PAGE, revisions: [ { revid: f.revid, timestamp: f.timestamp, slots: { main: { content: f.lua } } } ] } ],
			allmessages: Object.keys( f.citeMessages ).map( ( name ) => ( { name, content: f.citeMessages[ name ] } ) ),
			namespaces: { 14: { id: 14, case: f.nsCase, name: f.nsName } }
		} } );
	};
	return { impl, calls };
}

for ( const failWith of [ 'throw', 503 ] ) {
	test( 'a fetch failure (' + failWith + ') on the last wiki throws and writes nothing', async () => {
		const outDir = tmpDir();
		const fixtureDir = tmpDir();
		const f = fixtureFetch( 'yo', failWith );
		await assert.rejects( gen.run( { outDir, fixtureDir, fetchImpl: f.impl, delayMs: 0, updateFixtures: true } ) );
		assert.deepEqual( f.calls, [ 'ha', 'ig', 'yo' ], 'requests are sequential, in order' );
		assert.deepEqual( fs.readdirSync( outDir ), [] );
		assert.deepEqual( fs.readdirSync( fixtureDir ), [] );
	} );
}

test( 'HTTP 429 is retried with back-off, then succeeds', async () => {
	const outDir = tmpDir();
	const f = fixtureFetch();
	let served429 = false;
	const impl = async ( url ) => {
		if ( !served429 ) {
			served429 = true;
			return fakeResponse( 429, {} );
		}
		return f.impl( url );
	};
	const built = await gen.run( { wikis: [ 'ha' ], outDir, fetchImpl: impl, delayMs: 0, baseDelayMs: 1, generated: '2026-12-18' } );
	assert.equal( built[ 0 ].categories.length, HA_EXPECTED.length );
	assert.deepEqual( fs.readdirSync( outDir ), [ 'ha.json' ] );
} );

test( 'an API error response fails the run', async () => {
	const outDir = tmpDir();
	const impl = async () => fakeResponse( 200, { error: { code: 'ratelimited', info: 'slow down' } } );
	await assert.rejects( gen.run( { wikis: [ 'ha' ], outDir, fetchImpl: impl, delayMs: 0 } ), /ratelimited/ );
	assert.deepEqual( fs.readdirSync( outDir ), [] );
} );
