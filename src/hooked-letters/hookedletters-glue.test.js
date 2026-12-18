'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { JSDOM } = require( 'jsdom' );
const { createFakeMw } = require( '../test-helpers/fake-mw.js' );
const { createFakeApi } = require( '../test-helpers/fake-api.js' );
const { createFakeJquery } = require( '../test-helpers/fake-jquery.js' );
const glue = require( './hookedletters-glue.js' );

const en = JSON.parse( fs.readFileSync( path.join( __dirname, '../../i18n/en.json' ), 'utf8' ) );
const LIST = JSON.stringify( { mode: 'replace', query: { kasar: 'ƙasar', daya: 'ɗaya' } } );

function setup( opts ) {
	opts = opts || {};
	const doc = new JSDOM( '<!doctype html><body><textarea id="wpTextbox1"></textarea><span><button id="wpDiff"></button></span></body>' ).window.document;
	doc.getElementById( 'wpTextbox1' ).value = opts.text === undefined ? 'Kasar da kasar, daya.' : opts.text;
	const mw = createFakeMw( { config: { wgAction: opts.action || 'edit' } } );
	const api = createFakeApi( opts.api || ( () => ( { value: { query: { pages: [ { revisions: [ { slots: { main: { content: LIST } } } ] } ] } } } ) ) );
	const fns = glue.attach( { mw, document: doc, api, $: createFakeJquery( doc ), messages: { en }, page: opts.page } );
	return { doc, api, fns, box: doc.getElementById( 'wpTextbox1' ) };
}

const state = ( doc ) => doc.querySelector( '.ptaf-hl-panel' ).getAttribute( 'data-state' );

test( 'adds the button in the source editor only', () => {
	assert.ok( setup().doc.getElementById( 'ptaf-hl-button' ) );
	assert.equal( setup( { action: 'view' } ).doc.getElementById( 'ptaf-hl-button' ), null );
} );

test( 'lists each word once with its count and the case-kept suggestion', async () => {
	const { doc, fns } = setup();
	const s = await fns.check();
	assert.equal( s.state, 'matches' );
	const rows = [ ...doc.querySelectorAll( '.ptaf-hl-row' ) ].map( ( r ) => r.textContent );
	assert.deepEqual( rows, [ '“Kasar” → “Ƙasar” (2 times)', '“daya” → “ɗaya” (1 time)' ] );
} );

test( 'Go to selects the next occurrence', async () => {
	const { doc, fns, box } = setup();
	await fns.check();
	doc.querySelectorAll( '.ptaf-hl-list button' )[ 0 ].click();
	assert.deepEqual( [ box.selectionStart, box.selectionEnd ], [ 0, 5 ] );
} );

test( 'Replace this one changes only that occurrence and refreshes the list', async () => {
	const { doc, fns, box } = setup();
	await fns.check();
	await fns.replace( ( await fns.check() ).matches[ 0 ] );
	assert.equal( box.value, 'Ƙasar da kasar, daya.' );
	const rows = [ ...doc.querySelectorAll( '.ptaf-hl-row' ) ].map( ( r ) => r.textContent );
	assert.equal( rows[ 0 ], '“kasar” → “ƙasar” (1 time)' );
} );

test( 'there is no replace-all button', async () => {
	const { doc, fns } = setup();
	await fns.check();
	const labels = [ ...doc.querySelectorAll( '.ptaf-hl-panel button' ) ].map( ( b ) => b.textContent );
	assert.ok( labels.every( ( l ) => [ en[ 'ptaf-hl-goto' ], en[ 'ptaf-hl-replace' ], '×' ].includes( l ) ) );
} );

test( 'if the user edited the text after checking, it refuses and asks to check again', async () => {
	const { doc, fns, box } = setup();
	const s = await fns.check();
	box.value = 'x' + box.value;
	assert.equal( fns.replace( s.matches[ 0 ] ), null );
	assert.equal( state( doc ), 'stale' );
	assert.equal( box.value, 'xKasar da kasar, daya.' );
} );

test( 'no words found → friendly message', async () => {
	const { doc, fns } = setup( { text: 'Ƙasar ɗaya.' } );
	assert.equal( ( await fns.check() ).state, 'none' );
	assert.equal( state( doc ), 'none' );
} );

test( 'word-list page missing → "not installed"', async () => {
	const { fns } = setup( { api: () => ( { value: { query: { pages: [ { missing: true } ] } } } ) } );
	assert.equal( ( await fns.check() ).state, 'not-installed' );
} );

test( 'API failure → error shown, text untouched', async () => {
	const { fns, box } = setup( { api: () => ( { reject: { code: 'http' } } ) } );
	assert.equal( ( await fns.check() ).state, 'error' );
	assert.equal( box.value, 'Kasar da kasar, daya.' );
} );

test( 'loads the list once per page and can read a user-space test page', async () => {
	const { fns, api } = setup( { page: 'User:Me/hooked.json' } );
	await fns.check();
	await fns.check();
	assert.equal( api.calls.length, 1 );
	assert.equal( api.calls[ 0 ].titles, 'User:Me/hooked.json' );
} );
