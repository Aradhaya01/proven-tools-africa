'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const { pick, setup } = require( './ptaf-i18n.js' );
const { createFakeMw } = require( '../test-helpers/fake-mw.js' );

const catalogs = {
	en: { 'ptaf-a': 'Hello', 'ptaf-b': 'Found $1 {{PLURAL:$1|reference|references}}' },
	ha: { 'ptaf-a': 'Sannu', 'ptaf-b': '' }
};

test( 'user language text is used when present', () => {
	assert.equal( pick( catalogs, 'ha', [ 'ptaf-a' ] )[ 'ptaf-a' ], 'Sannu' );
} );

test( 'missing or empty translation falls back to English, never a blank or the key', () => {
	assert.equal( pick( catalogs, 'ha', [ 'ptaf-b' ] )[ 'ptaf-b' ], catalogs.en[ 'ptaf-b' ] );
} );

test( 'unknown language falls back to English', () => {
	assert.equal( pick( catalogs, 'fr', [ 'ptaf-a' ] )[ 'ptaf-a' ], 'Hello' );
} );

test( 'a key without English text is a build error', () => {
	assert.throws( () => pick( catalogs, 'en', [ 'ptaf-missing' ] ), /Missing English message/ );
} );

test( 'setup registers messages in the user language and PLURAL works', () => {
	const mw = createFakeMw( { config: { wgUserLanguage: 'ha' } } );
	setup( mw, catalogs );
	assert.equal( mw.message( 'ptaf-a' ).text(), 'Sannu' );
	assert.equal( mw.message( 'ptaf-b', 1 ).text(), 'Found 1 reference' );
	assert.equal( mw.message( 'ptaf-b', 3 ).text(), 'Found 3 references' );
} );

test( 'the banana @metadata block is not treated as a message', () => {
	const mw = createFakeMw();
	const set = setup( mw, { en: { '@metadata': { authors: [] }, 'ptaf-a': 'Hello' } } );
	assert.deepEqual( Object.keys( set ), [ 'ptaf-a' ] );
} );
