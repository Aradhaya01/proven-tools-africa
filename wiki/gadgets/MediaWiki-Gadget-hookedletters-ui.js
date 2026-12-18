/**
 * Hooked Letters (hookedletters-ui.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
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
