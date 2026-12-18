/**
 * An imitation of VisualEditor's Edit Check "TextMatch" card, for the prototype only.
 *
 * On the real wiki this is Wikipedia's own code (VisualEditor, editcheck/modules/editchecks/
 * checks/TextMatchEditCheck.js); our project only supplies the word-list page it reads. The
 * behaviour copied here, from that file:
 *  - only text the editor changed is checked (the "modified range"), not the whole article;
 *  - whole words, case-insensitive; the suggestion keeps the found word's case
 *    (preserveCase defaults to true when caseSensitive is unset, line 699);
 *  - mode "replace": the card shows the rule's title and message, the prompt
 *    editcheck-textmatch-replace ("Replace "$1" with "$2"?"), and two actions:
 *    editcheck-dialog-action-replace and editcheck-action-dismiss (lines 58-73);
 *  - showAsCheck: true makes the card appear while typing.
 * Matching reuses our Hooked Letters core (the same whole-word, case-keeping rules), so the
 * words flagged here are the words the real list would flag.
 */
import { load } from '../gadget-loader.js';

const core = load( '../src/hooked-letters/hookedletters-core.js' );

function textNodes( root ) {
	const out = [];
	const walker = document.createTreeWalker( root, NodeFilter.SHOW_TEXT );
	let n;
	while ( ( n = walker.nextNode() ) ) {
		out.push( n );
	}
	return out;
}

/** Map an offset in block.textContent to a DOM range. */
function rangeFor( block, start, end ) {
	const range = document.createRange();
	let pos = 0;
	let startSet = false;
	for ( const node of textNodes( block ) ) {
		const len = node.nodeValue.length;
		if ( !startSet && start <= pos + len ) {
			range.setStart( node, start - pos );
			startSet = true;
		}
		if ( startSet && end <= pos + len ) {
			range.setEnd( node, end - pos );
			return range;
		}
		pos += len;
	}
	return null;
}

/**
 * @param {Object} o
 * @param {HTMLElement} o.surface The contenteditable article
 * @param {HTMLElement} o.gutter Where cards go (right of the text)
 * @param {Object} o.rulePage Parsed Edit Check rule page JSON (our generated file)
 * @param {Object} o.labels Wiki interface labels (real Hausa Edit Check texts)
 * @param {Function} [o.onChange] Called after each check with the number of open cards
 * @return {{check: Function, blocks: Function, original: Function}}
 */
export function attachEditCheck( o ) {
	const L = o.labels;
	const rules = core.readRules( o.rulePage );
	const blocks = () => Array.from( o.surface.querySelectorAll( 'p, li, dd, td, th, h2, h3' ) )
		.filter( ( b ) => !b.querySelector( 'p, li' ) );
	const original = new Map();
	blocks().forEach( ( b ) => original.set( b, b.textContent ) );
	const dismissed = new Set();
	const hasHighlights = typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight !== 'undefined';
	let timer = null;

	function changedSpan( before, after ) {
		let p = 0;
		while ( p < before.length && p < after.length && before[ p ] === after[ p ] ) {
			p++;
		}
		let s = 0;
		while ( s < before.length - p && s < after.length - p && before[ before.length - 1 - s ] === after[ after.length - 1 - s ] ) {
			s++;
		}
		return { start: p, end: after.length - s };
	}

	function findings() {
		const out = [];
		blocks().forEach( ( block ) => {
			const now = block.textContent;
			const before = original.has( block ) ? original.get( block ) : '';
			if ( now === before ) {
				return;
			}
			const span = changedSpan( before, now );
			core.findMatches( now, rules ).forEach( ( m ) => {
				m.occurrences.forEach( ( occ ) => {
					const end = occ.index + occ.text.length;
					// Inside (or touching) the text the editor changed.
					if ( end >= span.start && occ.index <= span.end ) {
						const key = now.slice( Math.max( 0, occ.index - 20 ), occ.index ) + '|' + occ.text;
						if ( !dismissed.has( key ) ) {
							out.push( { block, occ, key } );
						}
					}
				} );
			} );
		} );
		return out;
	}

	function card( f ) {
		const c = document.createElement( 'div' );
		c.className = 'sim-ec-card';
		c.setAttribute( 'role', 'group' );
		c.setAttribute( 'aria-label', o.rulePage.title );
		const head = document.createElement( 'div' );
		head.className = 'sim-ec-head';
		head.textContent = o.rulePage.title;
		const msg = document.createElement( 'p' );
		msg.className = 'sim-ec-msg';
		msg.textContent = o.rulePage.message;
		const prompt = document.createElement( 'p' );
		prompt.className = 'sim-ec-prompt';
		prompt.textContent = ( L[ 'editcheck-textmatch-replace' ] || 'Replace "$1" with "$2"?' )
			.replace( '$1', f.occ.text ).replace( '$2', f.occ.replacement );
		const actions = document.createElement( 'div' );
		actions.className = 'sim-ec-actions';
		const replace = document.createElement( 'button' );
		replace.type = 'button';
		replace.className = 'cdx-button cdx-button--action-progressive cdx-button--weight-primary';
		replace.textContent = L[ 'editcheck-dialog-action-replace' ] || 'Replace';
		replace.addEventListener( 'click', () => {
			const r = rangeFor( f.block, f.occ.index, f.occ.index + f.occ.text.length );
			if ( r && r.toString() === f.occ.text ) {
				r.deleteContents();
				r.insertNode( document.createTextNode( f.occ.replacement ) );
				f.block.normalize();
			}
			check();
		} );
		const dismiss = document.createElement( 'button' );
		dismiss.type = 'button';
		dismiss.className = 'cdx-button';
		dismiss.textContent = L[ 'editcheck-action-dismiss' ] || 'Dismiss';
		dismiss.addEventListener( 'click', () => {
			dismissed.add( f.key );
			check();
		} );
		actions.append( replace, dismiss );
		c.append( head, msg, prompt, actions );
		c.addEventListener( 'mouseenter', () => {
			const r = rangeFor( f.block, f.occ.index, f.occ.index + f.occ.text.length );
			if ( r ) {
				r.startContainer.parentElement.scrollIntoView( { block: 'nearest' } );
			}
		} );
		return c;
	}

	function check() {
		const found = findings();
		o.gutter.textContent = '';
		if ( hasHighlights ) {
			const hl = new Highlight();
			found.forEach( ( f ) => {
				const r = rangeFor( f.block, f.occ.index, f.occ.index + f.occ.text.length );
				if ( r ) {
					hl.add( r );
				}
			} );
			CSS.highlights.set( 'sim-editcheck', hl );
		}
		found.forEach( ( f ) => o.gutter.appendChild( card( f ) ) );
		if ( o.onChange ) {
			o.onChange( found.length );
		}
		return found;
	}

	o.surface.addEventListener( 'input', () => {
		clearTimeout( timer );
		timer = setTimeout( check, 400 );
	} );
	return { check, blocks, original: ( b ) => original.get( b ) };
}
