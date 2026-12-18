'use strict';
/**
 * C1. Citation-error category generator.
 *
 * For each wiki (ha, ig, yo) this reads, in ONE read-only API request:
 *   - the wikitext of Module:Citation/CS1/Configuration (with its revision id),
 *   - the Cite tracking-category message `cite-tracking-category-cite-error`
 *     ("Pages with reference errors") in the wiki's content language,
 *   - the Category namespace definition (for the first-letter case rule).
 * It then writes src/citation-alert/categories/<wiki>.json.
 *
 * Only ERROR categories are kept: CS1 maintenance (`maint_*`, "CS1 maint: ...")
 * and property categories (`prop_cats`) are left out, and of the Cite tracking
 * messages only `cite-error` is an error (`ref-details` is a property).
 *
 * Fails closed: every wiki is fetched and parsed before anything is written.
 * If any fetch or parse fails the script exits non-zero and writes nothing.
 *
 * Usage:
 *   node scripts/make-categories.js                    # fetch live, write categories/*.json
 *   node scripts/make-categories.js --update-fixtures  # also refresh scripts/fixtures/cs1/*
 *   node scripts/make-categories.js --from-fixtures    # offline: rebuild from the stored copies
 *
 * How the gadget must compare names (C2): the API `prop=categories` returns
 * titles WITH the localized namespace prefix ("Rukuni:Pages with reference
 * errors" on ha). The names in the JSON have NO prefix. Strip the prefix with
 *   title.slice( mw.config.get( 'wgFormattedNamespaces' )[ 14 ].length + 1 )
 * after checking `title.indexOf( prefix + ':' ) === 0`, or add the prefix to
 * the JSON names instead. Do not hard-code "Category:".
 *
 * Do NOT pass `clshow=hidden` in that call: it returns ONLY hidden categories.
 * Most of these categories have no category page on ha/ig/yo (so no
 * __HIDDENCAT__), and are therefore not hidden. Checked 18 Dec 2026 on
 * hawiki "1983 zaben gwamnan jihar Bendel": without clshow the API lists
 * "Rukuni:CS1 errors: dates"; with clshow=hidden it lists neither error
 * category. Omit clshow (all categories) and filter with this list.
 */

const fs = require( 'node:fs' );
const path = require( 'node:path' );

const WIKIS = [ 'ha', 'ig', 'yo' ];
const CONFIG_PAGE = 'Module:Citation/CS1/Configuration';
const CITE_MESSAGES = [ 'cite-tracking-category-cite-error' ];
const USER_AGENT = 'survey-research-script/0.1';
const ROOT = path.join( __dirname, '..' );
const OUT_DIR = path.join( ROOT, 'src', 'citation-alert', 'categories' );
const FIXTURE_DIR = path.join( __dirname, 'fixtures', 'cs1' );

/* ------------------------------------------------------------------ */
/* Minimal Lua tokenizer + table-constructor parser                     */
/* ------------------------------------------------------------------ */

/**
 * Tokenize Lua source. Skips comments; decodes string literals.
 *
 * @param {string} src
 * @param {number} start index to start at
 * @return {Array<{type:string, value:string, pos:number}>}
 */
function tokenize( src, start ) {
	const tokens = [];
	let i = start || 0;
	const n = src.length;

	function longBracketLevel( at ) {
		// At src[at] === '[': returns level for [[ / [=[ / ..., or -1.
		let j = at + 1;
		let level = 0;
		while ( src[ j ] === '=' ) {
			level++;
			j++;
		}
		return src[ j ] === '[' ? level : -1;
	}

	function readLong( at, level ) {
		const open = 2 + level;
		const close = ']' + '='.repeat( level ) + ']';
		const end = src.indexOf( close, at + open );
		if ( end === -1 ) {
			throw new Error( 'Unterminated long bracket at ' + at );
		}
		let body = src.slice( at + open, end );
		if ( body[ 0 ] === '\n' ) {
			body = body.slice( 1 );
		}
		return { body, next: end + close.length };
	}

	while ( i < n ) {
		const c = src[ i ];
		if ( /\s/.test( c ) ) {
			i++;
			continue;
		}
		if ( c === '-' && src[ i + 1 ] === '-' ) {
			if ( src[ i + 2 ] === '[' && longBracketLevel( i + 2 ) >= 0 ) {
				i = readLong( i + 2, longBracketLevel( i + 2 ) ).next;
			} else {
				const eol = src.indexOf( '\n', i );
				i = eol === -1 ? n : eol + 1;
			}
			continue;
		}
		if ( c === '[' && longBracketLevel( i ) >= 0 ) {
			const r = readLong( i, longBracketLevel( i ) );
			tokens.push( { type: 'string', value: r.body, pos: i } );
			i = r.next;
			continue;
		}
		if ( c === '\'' || c === '"' ) {
			const bytes = [];
			let j = i + 1;
			while ( j < n && src[ j ] !== c ) {
				if ( src[ j ] === '\n' ) {
					throw new Error( 'Unterminated string at ' + i );
				}
				if ( src[ j ] === '\\' ) {
					const e = src[ j + 1 ];
					const simple = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '\\': 92, '"': 34, '\'': 39, '\n': 10 };
					if ( Object.prototype.hasOwnProperty.call( simple, e ) ) {
						bytes.push( simple[ e ] );
						j += 2;
					} else if ( /[0-9]/.test( e ) ) {
						const m = /^[0-9]{1,3}/.exec( src.slice( j + 1 ) )[ 0 ];
						bytes.push( Number( m ) );
						j += 1 + m.length;
					} else {
						throw new Error( 'Unsupported escape \\' + e + ' at ' + j );
					}
					continue;
				}
				const cp = src.codePointAt( j );
				const ch = String.fromCodePoint( cp );
				for ( const b of Buffer.from( ch, 'utf8' ) ) {
					bytes.push( b );
				}
				j += ch.length;
			}
			if ( j >= n ) {
				throw new Error( 'Unterminated string at ' + i );
			}
			tokens.push( { type: 'string', value: Buffer.from( bytes ).toString( 'utf8' ), pos: i } );
			i = j + 1;
			continue;
		}
		if ( /[A-Za-z_]/.test( c ) ) {
			const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec( src.slice( i, i + 200 ) )[ 0 ];
			tokens.push( { type: 'name', value: m, pos: i } );
			i += m.length;
			continue;
		}
		if ( /[0-9]/.test( c ) ) {
			const m = /^[0-9][0-9A-Fa-fxX.]*/.exec( src.slice( i, i + 50 ) )[ 0 ];
			tokens.push( { type: 'number', value: m, pos: i } );
			i += m.length;
			continue;
		}
		const three = src.slice( i, i + 3 );
		const two = src.slice( i, i + 2 );
		if ( three === '...' ) {
			tokens.push( { type: 'op', value: three, pos: i } );
			i += 3;
		} else if ( [ '..', '==', '~=', '<=', '>=', '::', '//' ].includes( two ) ) {
			tokens.push( { type: 'op', value: two, pos: i } );
			i += 2;
		} else {
			tokens.push( { type: 'op', value: c, pos: i } );
			i++;
		}
	}
	return tokens;
}

/**
 * Parse one Lua table constructor starting at tokens[ at ] (which must be '{').
 * Values that are not a single literal or a nested table are returned as
 * `{ expr: '<source>' }` so callers can refuse them (fail closed).
 *
 * @param {Array} tokens
 * @param {number} at
 * @param {string} src original source (for expression text)
 * @return {{ value: Object, next: number }}
 */
function parseTable( tokens, at, src ) {
	if ( !tokens[ at ] || tokens[ at ].value !== '{' ) {
		throw new Error( 'Expected { at token ' + at );
	}
	const fields = {};
	const list = [];
	let i = at + 1;

	function parseValue( j ) {
		if ( tokens[ j ] && tokens[ j ].value === '{' && tokens[ j ].type === 'op' ) {
			return parseTable( tokens, j, src );
		}
		const startTok = j;
		let depth = 0;
		while ( j < tokens.length ) {
			const t = tokens[ j ];
			if ( t.type === 'op' ) {
				if ( depth === 0 && ( t.value === ',' || t.value === ';' || t.value === '}' ) ) {
					break;
				}
				if ( t.value === '(' || t.value === '{' || t.value === '[' ) {
					depth++;
				} else if ( t.value === ')' || t.value === '}' || t.value === ']' ) {
					depth--;
				}
			} else if ( t.type === 'name' && t.value === 'function' ) {
				throw new Error( 'Function values are not supported (at ' + t.pos + ')' );
			}
			j++;
		}
		if ( j >= tokens.length ) {
			throw new Error( 'Unterminated table value starting at ' + tokens[ startTok ].pos );
		}
		const toks = tokens.slice( startTok, j );
		let value;
		if ( toks.length === 1 && toks[ 0 ].type === 'string' ) {
			value = toks[ 0 ].value;
		} else if ( toks.length === 1 && toks[ 0 ].type === 'name' && [ 'true', 'false', 'nil' ].includes( toks[ 0 ].value ) ) {
			value = toks[ 0 ].value === 'nil' ? null : toks[ 0 ].value === 'true';
		} else if ( toks.length === 1 && toks[ 0 ].type === 'number' ) {
			value = Number( toks[ 0 ].value );
		} else {
			const endPos = tokens[ j ].pos;
			value = { expr: src.slice( toks[ 0 ] ? toks[ 0 ].pos : endPos, endPos ).trim() };
		}
		return { value, next: j };
	}

	while ( i < tokens.length ) {
		const t = tokens[ i ];
		if ( t.type === 'op' && t.value === '}' ) {
			return { value: { fields, list }, next: i + 1 };
		}
		let key = null;
		if ( t.type === 'name' && tokens[ i + 1 ] && tokens[ i + 1 ].value === '=' ) {
			key = t.value;
			i += 2;
		} else if ( t.type === 'op' && t.value === '[' ) {
			const k = tokens[ i + 1 ];
			if ( !k || ( k.type !== 'string' && k.type !== 'number' ) || tokens[ i + 2 ].value !== ']' || tokens[ i + 3 ].value !== '=' ) {
				throw new Error( 'Unsupported table key at ' + t.pos );
			}
			key = k.value;
			i += 4;
		}
		const r = parseValue( i );
		if ( key === null ) {
			list.push( r.value );
		} else {
			fields[ key ] = r.value;
		}
		i = r.next;
		const sep = tokens[ i ];
		if ( sep && sep.type === 'op' && ( sep.value === ',' || sep.value === ';' ) ) {
			i++;
		}
	}
	throw new Error( 'Unterminated table starting at ' + tokens[ at ].pos );
}

/* ------------------------------------------------------------------ */
/* CS1 configuration → error categories                                */
/* ------------------------------------------------------------------ */

/**
 * Return true if an error_conditions entry is a maintenance entry.
 * New modules (ig) keep maint entries in error_conditions with a `maint_`
 * key prefix; old ones (yo) keep them in a separate maint_cats table; ha
 * (also old, but newer than yo) mixes both styles. Check key and name.
 *
 * @param {string} key
 * @param {string} name
 * @return {boolean}
 */
function isMaintenance( key, name ) {
	return /^maint_/.test( key ) || /^CS1 maint:/i.test( name );
}

/**
 * Parse the error categories out of a Module:Citation/CS1/Configuration source.
 * Works for the old (`bad_date = {...}`) and new (`err_bad_date = {...}`) styles.
 *
 * @param {string} lua
 * @return {Array<{name:string, key:string, anchor:string|null}>} one entry per
 *   config key (several keys may share a category name), in source order
 */
function parseCs1ErrorEntries( lua ) {
	const m = /^local[ \t]+error_conditions[ \t]*=[ \t]*\{/m.exec( lua );
	if ( !m ) {
		throw new Error( 'error_conditions table not found in CS1 configuration' );
	}
	const braceAt = m.index + m[ 0 ].length - 1;
	const tokens = tokenize( lua, braceAt );
	const table = parseTable( tokens, 0, lua ).value;
	const out = [];
	for ( const key of Object.keys( table.fields ) ) {
		const entry = table.fields[ key ];
		if ( !entry || !entry.fields ) {
			throw new Error( 'error_conditions.' + key + ' is not a table' );
		}
		const cat = entry.fields.category;
		if ( cat === undefined || cat === null ) {
			continue; // condition with no category (message only)
		}
		if ( typeof cat !== 'string' ) {
			if ( /^maint_/.test( key ) ) {
				continue;
			}
			throw new Error( 'error_conditions.' + key + '.category is not a plain string: ' + JSON.stringify( cat ) );
		}
		if ( isMaintenance( key, cat ) ) {
			continue;
		}
		if ( /\$\d/.test( cat ) ) {
			throw new Error( 'error_conditions.' + key + '.category has a placeholder: ' + cat );
		}
		const anchor = typeof entry.fields.anchor === 'string' ? entry.fields.anchor : null;
		out.push( { name: cat, key, anchor } );
	}
	if ( out.length === 0 ) {
		throw new Error( 'No error categories found in error_conditions' );
	}
	return out;
}

/**
 * Normalize a category name the way MediaWiki stores the title text:
 * underscores → spaces, whitespace collapsed, first letter upper-cased when
 * the Category namespace is first-letter case.
 *
 * @param {string} name
 * @param {string} nsCase 'first-letter' or 'case-sensitive'
 * @return {string}
 */
function normalizeCategoryName( name, nsCase ) {
	let s = name.replace( /_/g, ' ' ).replace( /\s+/g, ' ' ).trim();
	if ( nsCase !== 'case-sensitive' && s ) {
		const first = String.fromCodePoint( s.codePointAt( 0 ) );
		s = first.toUpperCase() + s.slice( first.length );
	}
	return s;
}

/**
 * Help-section anchor in docs/help/citation-errors.md for a category.
 * Rules are checked in order; the first match wins.
 */
const HELP_RULES = [
	[ 'reference-tags', /^Pages with reference errors$/ ],
	[ 'empty-citation', /empty citation/i ],
	[ 'archive-link', /archive/i ],
	[ 'missing-title', /missing title|lacking titles|generic title/i ],
	[ 'url', /URL|external links|param-access|requires URL/i ],
	[ 'dates', /errors: dates$/i ],
	[ 'names', /\bnames?\b|author|contributor|et al|Vancouver/i ],
	[ 'extra-text', /extra text/i ],
	[ 'translated-title', /translated title|script parameters/i ],
	[ 'formatting', /markup|invisible characters|missing pipe/i ],
	[ 'identifiers', /CS1 errors: (arXiv|ASIN|ASIN TLD|bibcode|bioRxiv|citeseerx|class|DOI|HDL|ISBN|ISBN date|ISMN|ISSN|JFM|JSTOR|LCCN|medRxiv|message-id|MR|OCLC|OL|OSTI|PMC|PMC embargo|PMID|RFC|S2CID|SBN|SSRN|Zbl)$/i ],
	[ 'parameters', /parameter|ignored|missing periodical|missing publisher/i ]
];
const HELP_FALLBACK = 'other-citation-error';

/**
 * @param {string} name category name
 * @return {string} anchor
 */
function helpAnchorFor( name ) {
	for ( const [ anchor, re ] of HELP_RULES ) {
		if ( re.test( name ) ) {
			return anchor;
		}
	}
	return HELP_FALLBACK;
}

/** Code-point order, independent of the machine's locale. */
function compareCodePoints( a, b ) {
	return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Build the JSON object for one wiki from already-fetched data. Pure.
 *
 * @param {Object} input
 * @param {string} input.wiki
 * @param {number} input.revid revision id of the configuration page
 * @param {string} input.lua configuration source
 * @param {Object<string,string>} input.citeMessages message name → content
 * @param {string} input.nsCase Category namespace `case`
 * @param {string} input.generated ISO date
 * @return {Object}
 */
function buildWikiFile( input ) {
	const byName = new Map();
	for ( const e of parseCs1ErrorEntries( input.lua ) ) {
		const name = normalizeCategoryName( e.name, input.nsCase );
		const prev = byName.get( name );
		// Several config keys can share a category: keep the first key in code-point order.
		if ( !prev || compareCodePoints( e.key, prev.key ) < 0 ) {
			byName.set( name, { name, kind: 'cs1', key: e.key, helpAnchor: helpAnchorFor( name ) } );
		}
	}
	for ( const msg of CITE_MESSAGES ) {
		const content = input.citeMessages[ msg ];
		if ( typeof content !== 'string' || !content.trim() ) {
			throw new Error( input.wiki + ': message ' + msg + ' is missing or empty' );
		}
		const name = normalizeCategoryName( content, input.nsCase );
		byName.set( name, { name, kind: 'cite', key: msg, helpAnchor: 'reference-tags' } );
	}
	const categories = Array.from( byName.values() ).sort( ( a, b ) => compareCodePoints( a.kind, b.kind ) || compareCodePoints( a.name, b.name ) );
	return {
		wiki: input.wiki,
		source: { page: CONFIG_PAGE, revid: input.revid, messages: CITE_MESSAGES.slice() },
		generated: input.generated,
		categories
	};
}

/* ------------------------------------------------------------------ */
/* Network (read-only)                                                  */
/* ------------------------------------------------------------------ */

/** Copy of obj without undefined values, so they don't override defaults. */
function definedOnly( obj ) {
	return Object.fromEntries( Object.entries( obj || {} ).filter( ( e ) => e[ 1 ] !== undefined ) );
}

function sleep( ms ) {
	return new Promise( ( resolve ) => {
		setTimeout( resolve, ms );
	} );
}

/**
 * GET a JSON URL with the project User-Agent; back off on HTTP 429.
 *
 * @param {string} url
 * @param {Object} [opts]
 * @param {Function} [opts.fetchImpl]
 * @param {number} [opts.retries]
 * @param {number} [opts.baseDelayMs]
 * @return {Promise<Object>}
 */
async function getJson( url, opts ) {
	// fetch is built into Node >= 18 (experimental label until 21, but enabled by default).
	// eslint-disable-next-line n/no-unsupported-features/node-builtins
	const o = Object.assign( { fetchImpl: globalThis.fetch, retries: 4, baseDelayMs: 2000 }, definedOnly( opts ) );
	for ( let attempt = 0; ; attempt++ ) {
		const res = await o.fetchImpl( url, { headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT } } );
		if ( res.status === 429 && attempt < o.retries ) {
			const retryAfter = Number( res.headers && res.headers.get && res.headers.get( 'retry-after' ) );
			const wait = Number.isFinite( retryAfter ) && retryAfter > 0 ? retryAfter * 1000 : o.baseDelayMs * Math.pow( 2, attempt );
			await sleep( wait );
			continue;
		}
		if ( !res.ok ) {
			throw new Error( 'HTTP ' + res.status + ' for ' + url );
		}
		const data = await res.json();
		if ( data.error ) {
			throw new Error( 'API error ' + data.error.code + ': ' + data.error.info );
		}
		return data;
	}
}

/**
 * Fetch everything needed for one wiki in a single API request.
 *
 * @param {string} wiki
 * @param {Object} [opts] passed to getJson
 * @return {Promise<{wiki:string, revid:number, timestamp:string, lua:string, citeMessages:Object, nsCase:string, nsName:string}>}
 */
async function fetchWiki( wiki, opts ) {
	const params = new URLSearchParams( {
		action: 'query',
		format: 'json',
		formatversion: '2',
		prop: 'revisions',
		titles: CONFIG_PAGE,
		rvprop: 'ids|timestamp|content',
		rvslots: 'main',
		meta: 'allmessages|siteinfo',
		ammessages: CITE_MESSAGES.join( '|' ),
		amlang: wiki,
		amenableparser: '1',
		siprop: 'namespaces'
	} );
	const url = 'https://' + wiki + '.wikipedia.org/w/api.php?' + params.toString();
	const data = await getJson( url, opts );
	const q = data.query || {};
	const page = q.pages && q.pages[ 0 ];
	if ( !page || page.missing || !page.revisions || !page.revisions[ 0 ] ) {
		throw new Error( wiki + ': ' + CONFIG_PAGE + ' not found' );
	}
	const rev = page.revisions[ 0 ];
	const lua = rev.slots && rev.slots.main && rev.slots.main.content;
	if ( typeof lua !== 'string' || !lua ) {
		throw new Error( wiki + ': empty content for ' + CONFIG_PAGE );
	}
	const citeMessages = {};
	for ( const m of q.allmessages || [] ) {
		if ( m.missing ) {
			throw new Error( wiki + ': message ' + m.name + ' does not exist' );
		}
		citeMessages[ m.name ] = m.content;
	}
	const ns = q.namespaces && q.namespaces[ '14' ];
	if ( !ns ) {
		throw new Error( wiki + ': Category namespace (14) missing from siteinfo' );
	}
	return { wiki, revid: rev.revid, timestamp: rev.timestamp, lua, citeMessages, nsCase: ns.case, nsName: ns.name };
}

/* ------------------------------------------------------------------ */
/* Fixtures and writing                                                 */
/* ------------------------------------------------------------------ */

function fixturePaths( wiki, dir ) {
	return {
		lua: path.join( dir, wiki + '-Configuration.lua' ),
		meta: path.join( dir, wiki + '-Configuration.meta.json' )
	};
}

/**
 * Load a stored copy (same shape fetchWiki returns).
 *
 * @param {string} wiki
 * @param {string} [dir]
 * @return {Object}
 */
function loadFixture( wiki, dir ) {
	const p = fixturePaths( wiki, dir || FIXTURE_DIR );
	const meta = JSON.parse( fs.readFileSync( p.meta, 'utf8' ) );
	return Object.assign( {}, meta, { lua: fs.readFileSync( p.lua, 'utf8' ) } );
}

function fixtureFiles( fetched, dir ) {
	const p = fixturePaths( fetched.wiki, dir );
	const meta = {
		wiki: fetched.wiki,
		page: CONFIG_PAGE,
		revid: fetched.revid,
		timestamp: fetched.timestamp,
		citeMessages: fetched.citeMessages,
		nsCase: fetched.nsCase,
		nsName: fetched.nsName
	};
	return [
		[ p.lua, fetched.lua ],
		[ p.meta, JSON.stringify( meta, null, '\t' ) + '\n' ]
	];
}

/** Write all files via temp files, then rename, so a crash mid-way leaves no half-written file. */
function writeAll( files ) {
	const tmp = files.map( ( [ file, content ] ) => {
		fs.mkdirSync( path.dirname( file ), { recursive: true } );
		const t = file + '.tmp-' + process.pid;
		fs.writeFileSync( t, content );
		return [ t, file ];
	} );
	for ( const [ t, file ] of tmp ) {
		fs.renameSync( t, file );
	}
}

/**
 * Run the generator. Fetches (or loads) every wiki first; writes only if all succeed.
 *
 * @param {Object} [opts]
 * @param {string[]} [opts.wikis]
 * @param {boolean} [opts.fromFixtures]
 * @param {boolean} [opts.updateFixtures]
 * @param {string} [opts.outDir]
 * @param {string} [opts.fixtureDir]
 * @param {Function} [opts.fetchImpl]
 * @param {string} [opts.generated] ISO date (default: today, UTC)
 * @param {number} [opts.delayMs] pause between wikis (sequential, polite)
 * @param {number} [opts.baseDelayMs] 429 back-off base
 * @return {Promise<Object[]>} the built files
 */
async function run( opts ) {
	const o = Object.assign( {
		wikis: WIKIS,
		outDir: OUT_DIR,
		fixtureDir: FIXTURE_DIR,
		generated: new Date().toISOString().slice( 0, 10 ),
		delayMs: 1000
	}, definedOnly( opts ) );
	const fetched = [];
	for ( const wiki of o.wikis ) {
		if ( o.fromFixtures ) {
			fetched.push( loadFixture( wiki, o.fixtureDir ) );
		} else {
			if ( fetched.length ) {
				await sleep( o.delayMs );
			}
			fetched.push( await fetchWiki( wiki, { fetchImpl: o.fetchImpl, baseDelayMs: o.baseDelayMs } ) );
		}
	}
	const built = fetched.map( ( f ) => buildWikiFile( Object.assign( {}, f, { generated: o.generated } ) ) );
	const files = built.map( ( b ) => [ path.join( o.outDir, b.wiki + '.json' ), JSON.stringify( b, null, '\t' ) + '\n' ] );
	if ( o.updateFixtures && !o.fromFixtures ) {
		for ( const f of fetched ) {
			files.push( ...fixtureFiles( f, o.fixtureDir ) );
		}
	}
	writeAll( files );
	return built;
}

module.exports = {
	tokenize,
	parseTable,
	parseCs1ErrorEntries,
	normalizeCategoryName,
	helpAnchorFor,
	HELP_FALLBACK,
	buildWikiFile,
	getJson,
	fetchWiki,
	loadFixture,
	run,
	WIKIS,
	CONFIG_PAGE
};

if ( require.main === module ) {
	const args = process.argv.slice( 2 );
	run( {
		fromFixtures: args.includes( '--from-fixtures' ),
		updateFixtures: args.includes( '--update-fixtures' )
	} ).then( ( built ) => {
		for ( const b of built ) {
			const unmapped = b.categories.filter( ( c ) => c.helpAnchor === HELP_FALLBACK ).map( ( c ) => c.name );
			process.stdout.write( b.wiki + ': ' + b.categories.length + ' error categories (config revid ' + b.source.revid + ')\n' );
			if ( unmapped.length ) {
				process.stdout.write( '  warning: no specific help section for: ' + unmapped.join( '; ' ) + '\n' );
			}
		}
	} ).catch( ( err ) => {
		process.stderr.write( 'make-categories: ' + err.message + '\nNothing was written.\n' );
		process.exitCode = 1;
	} );
}
