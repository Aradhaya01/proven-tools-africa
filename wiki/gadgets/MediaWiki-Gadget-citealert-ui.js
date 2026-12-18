/**
 * Citation Alert (citealert-ui.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Citation Alert: the message shown after saving. Pure DOM (shared with Storybook).
 */
'use strict';

const notice = require( './ptaf-notice.js' );

/**
 * @param {Document} doc
 * @param {Function} msg (key, ...params) -> text
 * @param {Array} errors [{ name, helpAnchor }]
 * @param {Function} helpUrl ( anchor ) -> URL
 * @return {HTMLElement}
 */
function renderAlert( doc, msg, errors, helpUrl ) {
	const list = doc.createElement( 'ul' );
	list.className = 'ptaf-ca-list';
	errors.forEach( ( e ) => {
		const li = doc.createElement( 'li' );
		li.appendChild( doc.createTextNode( e.name + ' — ' ) );
		const a = doc.createElement( 'a' );
		a.href = helpUrl( e.helpAnchor );
		a.textContent = msg( 'ptaf-ca-howto' );
		li.appendChild( a );
		list.appendChild( li );
	} );
	const box = notice.build( doc, {
		id: 'ptaf-ca-alert',
		type: 'warning',
		title: msg( 'ptaf-ca-title', errors.length ),
		parts: [ msg( 'ptaf-ca-intro', errors.length ), list ],
		closeLabel: msg( 'ptaf-close' )
	} );
	return box;
}

module.exports = { renderAlert };
