'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { JSDOM } = require( 'jsdom' );
const notice = require( './ptaf-notice.js' );

function doc() {
	return new JSDOM( '<!doctype html><body><button id="before">x</button></body>' ).window.document;
}

test( 'markup in text is shown literally, never executed', () => {
	const d = doc();
	const box = notice.build( d, { type: 'notice', parts: [ '<script>alert(1)</script>' ] } );
	assert.equal( box.querySelector( 'script' ), null );
	assert.match( box.textContent, /<script>alert\(1\)<\/script>/ );
} );

test( 'errors are announced immediately, others politely', () => {
	const d = doc();
	assert.equal( notice.build( d, { type: 'error', parts: [ 'x' ] } ).getAttribute( 'role' ), 'alert' );
	const info = notice.build( d, { type: 'success', parts: [ 'x' ] } );
	assert.equal( info.getAttribute( 'role' ), 'status' );
	assert.equal( info.getAttribute( 'aria-live' ), 'polite' );
} );

test( 'links are real elements with safe text', () => {
	const d = doc();
	const box = notice.build( d, { type: 'notice', parts: [ 'See ', { text: '<b>help</b>', href: '/wiki/Help' } ] } );
	const a = box.querySelector( 'a' );
	assert.equal( a.getAttribute( 'href' ), '/wiki/Help' );
	assert.equal( a.textContent, '<b>help</b>' );
} );

test( 'close removes the box and returns focus', () => {
	const d = doc();
	const before = d.getElementById( 'before' );
	before.focus();
	const box = notice.build( d, { type: 'notice', parts: [ 'x' ], closeLabel: 'Close' } );
	d.body.appendChild( box );
	box.querySelector( 'button' ).click();
	assert.equal( d.body.contains( box ), false );
	assert.equal( d.activeElement, before );
} );

test( 'unknown type is rejected', () => {
	assert.throws( () => notice.build( doc(), { type: 'loud', parts: [] } ) );
} );
