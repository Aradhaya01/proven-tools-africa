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
