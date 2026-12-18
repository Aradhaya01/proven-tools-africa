/**
 * Hooked Letters (hookedletters.bundle.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
// Try it: add this line to your own User:<you>/common.js (only you are affected):
// mw.loader.load( '/w/index.php?title=User:<you>/hookedletters.js&action=raw&ctype=text/javascript' );
( function () {
	'use strict';
	var modules = {
	'./hookedletters.js': function ( module, exports, require ) {
/**
 * Hooked Letters: entry point on the wiki (source editor). Never saves anything.
 * To try a word list from your own user space before an admin installs the real one, set
 * window.ptafHookedLettersPage = 'User:<you>/hooked-letters.json'; before loading.
 */
'use strict';
/* global $ */

require( './hookedletters-glue.js' ).attach( {
	mw: mw,
	$: $,
	document: document,
	api: new mw.Api(),
	messages: require( './hookedletters-messages.json' ),
	page: window.ptafHookedLettersPage
} );

	},
	'./hookedletters-glue.js': function ( module, exports, require ) {
/**
 * Hooked Letters: connects the core and the panel to the source editor.
 *
 * env: { mw, $, document, api, messages, page }
 *   page: title of the word-list page (default: the Edit Check page). A user can point it at
 *   a JSON page in their own user space to try it before an admin installs the real list.
 *
 * Reads the list once per page load. Changes text only through jquery.textSelection, one
 * occurrence per click. Never saves.
 */
'use strict';

const core = require( './hookedletters-core.js' );
const ui = require( './hookedletters-ui.js' );
const i18n = require( './ptaf-i18n.js' );

const DEFAULT_PAGE = 'MediaWiki:Editcheck-config-textmatch-hausa-hooked.json';

function toPromise( thenable ) {
	return new Promise( ( resolve, reject ) => {
		thenable.then( resolve, ( code, data ) => reject( { code: code, data: data } ) );
	} );
}

function attach( env ) {
	const mw = env.mw;
	const doc = env.document;
	const page = env.page || DEFAULT_PAGE;
	i18n.setup( mw, env.messages );
	const msg = function () {
		return mw.message.apply( null, arguments ).text();
	};
	let rulesPromise = null;
	let lastText = null;

	function loadRules() {
		if ( !rulesPromise ) {
			rulesPromise = toPromise( env.api.get( {
				action: 'query',
				prop: 'revisions',
				titles: page,
				rvprop: 'content',
				rvslots: 'main',
				formatversion: 2
			} ) ).then( ( data ) => {
				const p = data && data.query && data.query.pages && data.query.pages[ 0 ];
				if ( !p || p.missing || !p.revisions ) {
					return null;
				}
				return core.readRules( JSON.parse( p.revisions[ 0 ].slots.main.content ) );
			} );
			rulesPromise.catch( () => {
				rulesPromise = null;
			} );
		}
		return rulesPromise;
	}

	function host() {
		let h = doc.getElementById( 'ptaf-hl-host' );
		if ( !h ) {
			h = doc.createElement( 'div' );
			h.id = 'ptaf-hl-host';
			const box = doc.getElementById( 'wpTextbox1' );
			const anchor = ( box && box.closest( '.wikiEditor-ui' ) ) || box;
			if ( anchor && anchor.parentNode ) {
				anchor.parentNode.insertBefore( h, anchor );
			} else {
				doc.body.appendChild( h );
			}
		}
		return h;
	}

	function show( state ) {
		const h = host();
		while ( h.firstChild ) {
			h.removeChild( h.firstChild );
		}
		h.appendChild( ui.renderPanel( doc, msg, state, { onGoTo: goTo, onReplace: replace } ) );
	}

	const $box = () => env.$( '#wpTextbox1' );

	/**
	 * @return {Promise<Object>} The state that was shown
	 */
	function check() {
		show( { state: 'loading' } );
		return loadRules().then( ( rules ) => {
			if ( rules === null ) {
				return { state: 'not-installed' };
			}
			lastText = $box().textSelection( 'getContents' );
			const matches = core.findMatches( lastText, rules );
			return matches.length ? { state: 'matches', matches: matches } : { state: 'none' };
		} ).catch( ( err ) => {
			mw.log.error( 'Hooked Letters', err );
			return { state: 'error', errorDetail: String( ( err && ( err.message || err.code ) ) || err ) };
		} ).then( ( state ) => {
			show( state );
			return state;
		} );
	}

	function freshOccurrence( match ) {
		const text = $box().textSelection( 'getContents' );
		if ( text !== lastText ) {
			show( { state: 'stale' } );
			return null;
		}
		return match.occurrences[ 0 ];
	}

	function goTo( match ) {
		const occ = freshOccurrence( match );
		if ( occ ) {
			$box().textSelection( 'setSelection', { start: occ.index, end: occ.index + occ.text.length } );
			$box().textSelection( 'scrollToCaretPosition' );
		}
	}

	function replace( match ) {
		const occ = freshOccurrence( match );
		if ( !occ ) {
			return null;
		}
		$box().textSelection( 'setSelection', { start: occ.index, end: occ.index + occ.text.length } );
		$box().textSelection( 'replaceSelection', occ.replacement );
		return check();
	}

	function addButton() {
		if ( doc.getElementById( 'ptaf-hl-button' ) ) {
			return;
		}
		const b = doc.createElement( 'button' );
		b.type = 'button';
		b.id = 'ptaf-hl-button';
		b.className = 'cdx-button';
		b.textContent = msg( 'ptaf-hl-button' );
		b.addEventListener( 'click', check );
		const diff = doc.getElementById( 'wpDiff' );
		if ( diff && diff.parentNode ) {
			diff.parentNode.insertBefore( b, diff.nextSibling );
		} else {
			host().appendChild( b );
		}
	}

	const action = mw.config.get( 'wgAction' );
	if ( ( action === 'edit' || action === 'submit' ) && doc.getElementById( 'wpTextbox1' ) ) {
		addButton();
	}
	return { check: check, goTo: goTo, replace: replace };
}

module.exports = { attach: attach, DEFAULT_PAGE: DEFAULT_PAGE };

	},
	'./hookedletters-core.js': function ( module, exports, require ) {
/**
 * Hooked Letters: the pure part. Reads the same word list Edit Check uses (its "query" map,
 * wrong → correct) and finds those words in source-editor text.
 *
 * Whole words only, case kept (Kasar → Ƙasar), and never in URLs, file names, link targets,
 * tag attributes, template names or parameter names. There is no "replace all" on purpose.
 */
'use strict';

const { maskNonProse } = require( './ptaf-mask.js' );

const WORD = '\\p{L}\\p{M}\\p{N}';

/**
 * Find the first object with a "query" map, up to three levels deep.
 *
 * @param {Object} json
 * @param {number} depth
 * @return {Object|null}
 */
function findQuery( json, depth ) {
	if ( !json || typeof json !== 'object' || depth > 3 ) {
		return null;
	}
	if ( json.query && typeof json.query === 'object' && !Array.isArray( json.query ) ) {
		return json.query;
	}
	const keys = Object.keys( json );
	for ( let i = 0; i < keys.length; i++ ) {
		const found = findQuery( json[ keys[ i ] ], depth + 1 );
		if ( found ) {
			return found;
		}
	}
	return null;
}

/**
 * @param {Object} json Parsed Edit Check config page
 * @return {{wrong: string, correct: string}[]}
 * @throws {Error} If no "query" map exists
 */
function readRules( json ) {
	const query = findQuery( json, 0 );
	if ( !query ) {
		throw new Error( 'The word list has no "query" map' );
	}
	return Object.keys( query ).filter( ( k ) => typeof query[ k ] === 'string' && k.trim() !== '' )
		.map( ( k ) => ( { wrong: k.normalize( 'NFC' ), correct: query[ k ].normalize( 'NFC' ) } ) );
}

function escapeRegExp( s ) {
	return s.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
}

/**
 * Apply the case of the found word to the suggestion.
 *
 * @param {string} found
 * @param {string} correct
 * @return {string}
 */
function keepCase( found, correct ) {
	if ( found.length > 1 && found === found.toUpperCase() && found !== found.toLowerCase() ) {
		return correct.toUpperCase();
	}
	const first = found.charAt( 0 );
	if ( first !== first.toLowerCase() ) {
		return correct.charAt( 0 ).toUpperCase() + correct.slice( 1 );
	}
	return correct;
}

/**
 * @param {string} text Wikitext
 * @param {{wrong: string, correct: string}[]} rules
 * @return {{wrong: string, correct: string, occurrences: {index: number, text: string, replacement: string}[]}[]}
 */
function findMatches( text, rules ) {
	if ( !rules.length ) {
		return [];
	}
	const byLower = {};
	rules.forEach( ( r ) => {
		byLower[ r.wrong.toLowerCase() ] = r;
	} );
	const alternatives = Object.keys( byLower ).sort( ( a, b ) => b.length - a.length ).map( escapeRegExp );
	const re = new RegExp( '(?<![' + WORD + '])(' + alternatives.join( '|' ) + ')(?![' + WORD + '])', 'giu' );
	const masked = maskNonProse( text );
	const groups = {};
	const order = [];
	let m;
	while ( ( m = re.exec( masked ) ) !== null ) {
		const found = text.slice( m.index, m.index + m[ 1 ].length );
		const rule = byLower[ found.toLowerCase() ];
		if ( !rule ) {
			continue;
		}
		if ( !groups[ rule.wrong ] ) {
			groups[ rule.wrong ] = { wrong: rule.wrong, correct: rule.correct, occurrences: [] };
			order.push( rule.wrong );
		}
		groups[ rule.wrong ].occurrences.push( { index: m.index, text: found, replacement: keepCase( found, rule.correct ) } );
	}
	return order.map( ( w ) => groups[ w ] );
}

/**
 * Replace one occurrence, after checking the text at that position is still the same.
 *
 * @param {string} text
 * @param {{index: number, text: string, replacement: string}} occ
 * @return {string}
 * @throws {Error} If the text changed since the occurrence was found
 */
function replaceOne( text, occ ) {
	if ( text.slice( occ.index, occ.index + occ.text.length ) !== occ.text ) {
		throw new Error( 'The text changed; check again' );
	}
	return text.slice( 0, occ.index ) + occ.replacement + text.slice( occ.index + occ.text.length );
}

module.exports = { readRules, findMatches, replaceOne, keepCase };

	},
	'./hookedletters-ui.js': function ( module, exports, require ) {
/**
 * Hooked Letters: the panel the editor sees. Pure DOM (shared with Storybook).
 */
'use strict';

const notice = require( './ptaf-notice.js' );

function button( doc, label, onClick ) {
	const b = doc.createElement( 'button' );
	b.type = 'button';
	b.className = 'cdx-button cdx-button--size-small';
	b.textContent = label;
	b.addEventListener( 'click', onClick );
	return b;
}

/**
 * @param {Document} doc
 * @param {Function} msg (key, ...params) -> text
 * @param {Object} state
 * @param {'loading'|'matches'|'none'|'not-installed'|'error'|'stale'} state.state
 * @param {Array} [state.matches] From core.findMatches
 * @param {string} [state.errorDetail]
 * @param {Object} [handlers] { onGoTo( match ), onReplace( match ) }
 * @return {HTMLElement}
 */
function renderPanel( doc, msg, state, handlers ) {
	handlers = handlers || {};
	const wrap = doc.createElement( 'div' );
	wrap.className = 'ptaf-hl-panel';
	wrap.setAttribute( 'data-state', state.state );
	const simple = {
		loading: [ 'notice', 'ptaf-hl-loading' ],
		none: [ 'success', 'ptaf-hl-none' ],
		'not-installed': [ 'warning', 'ptaf-hl-not-installed' ],
		stale: [ 'warning', 'ptaf-hl-stale' ]
	};
	if ( simple[ state.state ] ) {
		wrap.appendChild( notice.build( doc, {
			type: simple[ state.state ][ 0 ],
			parts: [ msg( simple[ state.state ][ 1 ] ) ],
			closeLabel: state.state === 'loading' ? null : msg( 'ptaf-close' )
		} ) );
		return wrap;
	}
	if ( state.state === 'error' ) {
		wrap.appendChild( notice.build( doc, { type: 'error', parts: [ msg( 'ptaf-hl-failed', state.errorDetail || '' ) ], closeLabel: msg( 'ptaf-close' ) } ) );
		return wrap;
	}
	const list = doc.createElement( 'ul' );
	list.className = 'ptaf-hl-list';
	state.matches.forEach( ( match ) => {
		const li = doc.createElement( 'li' );
		const label = doc.createElement( 'span' );
		label.className = 'ptaf-hl-row';
		label.textContent = msg( 'ptaf-hl-row', match.occurrences[ 0 ].text, match.occurrences[ 0 ].replacement, match.occurrences.length );
		li.appendChild( label );
		li.appendChild( doc.createTextNode( ' ' ) );
		li.appendChild( button( doc, msg( 'ptaf-hl-goto' ), () => {
			if ( handlers.onGoTo ) {
				handlers.onGoTo( match );
			}
		} ) );
		li.appendChild( doc.createTextNode( ' ' ) );
		li.appendChild( button( doc, msg( 'ptaf-hl-replace' ), () => {
			if ( handlers.onReplace ) {
				handlers.onReplace( match );
			}
		} ) );
		list.appendChild( li );
	} );
	const hint = doc.createElement( 'p' );
	hint.className = 'ptaf-hl-hint';
	hint.textContent = msg( 'ptaf-hl-hint' );
	wrap.appendChild( notice.build( doc, {
		type: 'warning',
		title: msg( 'ptaf-hl-title', state.matches.length ),
		parts: [ list, hint ],
		closeLabel: msg( 'ptaf-close' )
	} ) );
	return wrap;
}

module.exports = { renderPanel };

	},
	'./ptaf-i18n.js': function ( module, exports, require ) {
/**
 * Message loader shared by the Proven Tools gadgets.
 *
 * Messages are banana-format JSON (i18n/<lang>.json). Each gadget bundles only its own keys,
 * for every language, as { en: {...}, ha: {...}, ... }. Hausa, Igbo and Yoruba have no fallback
 * language in MediaWiki (they fall straight back to English), so English must always be present.
 */
'use strict';

/**
 * Pick the text of each key in the user's language, falling back to English.
 *
 * @param {Object.<string, Object.<string, string>>} catalogs Messages per language code
 * @param {string} lang User language code, e.g. 'ha'
 * @param {string[]} keys Message keys this gadget uses
 * @return {Object.<string, string>} key -> text
 * @throws {Error} If a key has no English text (a build error, never shown as a blank to users)
 */
function pick( catalogs, lang, keys ) {
	const en = catalogs.en || {};
	const mine = catalogs[ lang ] || {};
	const out = {};
	keys.forEach( ( key ) => {
		if ( typeof mine[ key ] === 'string' && mine[ key ] !== '' ) {
			out[ key ] = mine[ key ];
		} else if ( typeof en[ key ] === 'string' ) {
			out[ key ] = en[ key ];
		} else {
			throw new Error( 'Missing English message: ' + key );
		}
	} );
	return out;
}

/**
 * Register the gadget's messages with mw.messages in the user's language.
 *
 * @param {Object} mw The mediaWiki object (or a stand-in in tests)
 * @param {Object.<string, Object.<string, string>>} catalogs
 * @param {string} [lang] Defaults to wgUserLanguage
 * @return {Object.<string, string>} The messages that were set
 */
function setup( mw, catalogs, lang ) {
	const keys = Object.keys( catalogs.en || {} ).filter( ( k ) => k !== '@metadata' );
	const chosen = pick( catalogs, lang || mw.config.get( 'wgUserLanguage' ), keys );
	mw.messages.set( chosen );
	return chosen;
}

module.exports = { pick: pick, setup: setup };

	},
	'./ptaf-notice.js': function ( module, exports, require ) {
/**
 * One look for every message the Proven Tools gadgets show, using Codex's CSS-only
 * "message" component (classes from the `codex-styles` module on wiki).
 *
 * Text is always set with textContent; links are built as elements. Never innerHTML with
 * variable text, so wikitext or titles from another wiki can't inject markup.
 */
'use strict';

const ICON_CLASS = {
	notice: 'cdx-message--notice',
	warning: 'cdx-message--warning',
	error: 'cdx-message--error',
	success: 'cdx-message--success'
};

/**
 * Build a message box.
 *
 * @param {Document} doc
 * @param {Object} opts
 * @param {'notice'|'warning'|'error'|'success'} opts.type
 * @param {string} [opts.title] Bold first line
 * @param {Array.<string|{text: string, href: string}|Node>} opts.parts Text, links or nodes
 * @param {string} [opts.closeLabel] If given, adds a close button with this accessible name
 * @param {string} [opts.id] Optional element id
 * @return {HTMLElement}
 */
function build( doc, opts ) {
	if ( !ICON_CLASS[ opts.type ] ) {
		throw new Error( 'Unknown notice type: ' + opts.type );
	}
	const box = doc.createElement( 'div' );
	box.className = 'cdx-message cdx-message--block ' + ICON_CLASS[ opts.type ] + ' ptaf-notice';
	if ( opts.id ) {
		box.id = opts.id;
	}
	if ( opts.type === 'error' ) {
		box.setAttribute( 'role', 'alert' );
	} else {
		box.setAttribute( 'role', 'status' );
		box.setAttribute( 'aria-live', 'polite' );
	}
	const icon = doc.createElement( 'span' );
	icon.className = 'cdx-message__icon';
	box.appendChild( icon );

	const content = doc.createElement( 'div' );
	content.className = 'cdx-message__content';
	if ( opts.title ) {
		const strong = doc.createElement( 'strong' );
		strong.textContent = opts.title;
		content.appendChild( strong );
		content.appendChild( doc.createTextNode( ' ' ) );
	}
	( opts.parts || [] ).forEach( ( part ) => {
		content.appendChild( toNode( doc, part ) );
	} );
	box.appendChild( content );

	if ( opts.closeLabel ) {
		const close = doc.createElement( 'button' );
		close.type = 'button';
		close.className = 'cdx-button cdx-button--weight-quiet cdx-button--icon-only ptaf-notice__close';
		close.setAttribute( 'aria-label', opts.closeLabel );
		close.textContent = '×';
		close.addEventListener( 'click', () => {
			const previous = box.ptafPreviousFocus;
			if ( box.parentNode ) {
				box.parentNode.removeChild( box );
			}
			if ( previous && typeof previous.focus === 'function' ) {
				previous.focus();
			}
		} );
		box.appendChild( close );
		box.ptafPreviousFocus = doc.activeElement;
	}
	return box;
}

/**
 * @param {Document} doc
 * @param {string|{text: string, href: string}|Node} part
 * @return {Node}
 */
function toNode( doc, part ) {
	if ( typeof part === 'string' ) {
		return doc.createTextNode( part );
	}
	if ( part && typeof part.href === 'string' ) {
		const a = doc.createElement( 'a' );
		a.href = part.href;
		a.textContent = part.text;
		return a;
	}
	if ( part && typeof part.nodeType === 'number' ) {
		return part;
	}
	throw new Error( 'Unsupported notice part' );
}

module.exports = { build: build, toNode: toNode };

	},
	'./ptaf-mask.js': function ( module, exports, require ) {
/**
 * Hide the parts of wikitext that must never be changed or counted, by replacing them with
 * spaces of the same length (so positions in the masked text match the real text).
 */
'use strict';

// Regions MediaWiki does not parse as wikitext.
const NON_WIKITEXT = [
	/<!--[\s\S]*?(?:-->|$)/g,
	/<nowiki\b[^>]*?\/>/gi,
	/<nowiki\b[^>]*>[\s\S]*?(?:<\/nowiki\s*>|$)/gi,
	/<pre\b[^>]*>[\s\S]*?(?:<\/pre\s*>|$)/gi,
	/<syntaxhighlight\b[^>]*>[\s\S]*?(?:<\/syntaxhighlight\s*>|$)/gi,
	/<source\b[^>]*>[\s\S]*?(?:<\/source\s*>|$)/gi,
	/<math\b[^>]*>[\s\S]*?(?:<\/math\s*>|$)/gi
];

// Places where a word is part of a name, address or setting, not running text.
const NOT_PROSE = [
	/https?:\/\/[^\s\]|}<]+/gi, // URLs
	/<[a-z][^>]*>/gi, // HTML/extension tag attributes, e.g. <ref name="kasar">
	/\[\[[^\]|]*(?=\||\]\])/g, // link targets: [[Target|label]] keeps only the label
	/\{\{\s*[^{}|]*/g, // template names
	/\|\s*[^=|{}[\]\n]*=/g // template parameter names: |title=
];

function blank( m ) {
	return m.replace( /[^\n]/g, ' ' );
}

/**
 * @param {string} text
 * @return {string} Same length, non-wikitext regions replaced by spaces
 */
function maskNonWikitext( text ) {
	let out = text;
	NON_WIKITEXT.forEach( ( re ) => {
		out = out.replace( re, blank );
	} );
	return out;
}

/**
 * @param {string} text
 * @return {string} Same length; only running text (prose and link labels) is left visible
 */
function maskNonProse( text ) {
	let out = maskNonWikitext( text );
	NOT_PROSE.forEach( ( re ) => {
		out = out.replace( re, blank );
	} );
	return out;
}

module.exports = { maskNonWikitext, maskNonProse };

	},
	'./hookedletters-messages.json': function ( module ) {
		module.exports = {"en":{"ptaf-close":"Close","ptaf-hl-button":"Check letters","ptaf-hl-failed":"Hooked Letters stopped because of an unexpected problem: $1. Nothing was changed.","ptaf-hl-goto":"Go to","ptaf-hl-hint":"Suggestions come from this wiki's hooked-letter word list. Names and words in other languages can be correct as they are: change only what is really wrong.","ptaf-hl-loading":"Checking…","ptaf-hl-name":"Hooked Letters","ptaf-hl-none":"No words from the list were found. Nothing was changed.","ptaf-hl-not-installed":"The hooked-letter word list isn't installed on this wiki yet, so there is nothing to check against.","ptaf-hl-replace":"Replace this one","ptaf-hl-row":"“$1” → “$2” ($3 {{PLURAL:$3|time|times}})","ptaf-hl-stale":"The text changed since the check. Click “Check letters” again.","ptaf-hl-title":"$1 {{PLURAL:$1|word|words}} may be missing a hooked letter."}};
	}
	};
	var cache = {};
	function req( name ) {
		if ( !cache[ name ] ) {
			if ( !modules[ name ] ) {
				throw new Error( 'Module not found: ' + name );
			}
			cache[ name ] = { exports: {} };
			modules[ name ]( cache[ name ], cache[ name ].exports, req );
		}
		return cache[ name ].exports;
	}
	mw.loader.using( ["mediawiki.api","mediawiki.util","jquery.textSelection","codex-styles"] ).then( function () {
		req( './hookedletters.js' );
	} );
}() );
