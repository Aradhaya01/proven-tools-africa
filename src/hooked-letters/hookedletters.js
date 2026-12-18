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
