/**
 * Citation Alert (citealert.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Citation Alert: entry point on the wiki. Runs after each save (mw.hook( 'postEdit' )).
 */
'use strict';

require( './citealert-glue.js' ).attach( {
	mw: mw,
	document: document,
	api: new mw.Api(),
	messages: require( './citealert-messages.json' ),
	categories: require( './citealert-categories.json' ),
	helpPage: window.ptafCitationAlertHelpPage
} );
