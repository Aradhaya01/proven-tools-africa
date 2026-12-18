/**
 * Hooked Letters (hookedletters-glue.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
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
