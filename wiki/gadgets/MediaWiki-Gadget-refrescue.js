/**
 * Reference Rescue (refrescue.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Reference Rescue: entry point on the wiki. Wires real MediaWiki objects into the glue.
 * Never saves anything: it fills the source editor and the summary; the user publishes.
 */
'use strict';
/* global $ */

require( './refrescue-glue.js' ).attach( {
	mw: mw,
	$: $,
	document: document,
	api: new mw.Api(),
	foreignApi: function ( url ) {
		// anonymous: no cookies or login are sent to the other wiki (origin=*).
		return new mw.ForeignApi( url, { anonymous: true } );
	},
	messages: require( './refrescue-messages.json' )
} );
