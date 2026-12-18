/**
 * Citation Alert (ptaf-notice.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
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
