'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { build, rewriteRequires } = require( './build-wiki.js' );

test( 'shared requires are rewritten to the gadget\'s own pages', () => {
	assert.equal( rewriteRequires( 'require( \'../shared/ptaf-i18n.js\' )' ), 'require( \'./ptaf-i18n.js\' )' );
} );

test( 'building twice gives identical output', () => {
	const files = build();
	const first = files.map( ( f ) => fs.readFileSync( f, 'utf8' ) );
	const again = build().map( ( f ) => fs.readFileSync( f, 'utf8' ) );
	assert.deepEqual( again, first );
} );

test( 'the Reference Rescue bundle runs its entry with only the declared modules', () => {
	build();
	const code = fs.readFileSync( path.join( __dirname, '../wiki/user-scripts/refrescue.bundle.js' ), 'utf8' );
	assert.match( code, /mw\.loader\.using\( \["mediawiki\.api","mediawiki\.ForeignApi"/ );
	assert.doesNotMatch( code, /\.\.\/shared\// );
	const def = fs.readFileSync( path.join( __dirname, '../wiki/Gadgets-definition.txt' ), 'utf8' );
	assert.match( def, /^\* refrescue\[ResourceLoader\|package\|dependencies=[^\]]+\|namespaces=0\]\|refrescue\.js\|/m );
} );

test( 'each wiki gets a definition with only the gadgets planned for it', () => {
	build();
	const names = ( wiki ) => fs.readFileSync( path.join( __dirname, '../wiki/Gadgets-definition-' + wiki + '.txt' ), 'utf8' )
		.split( '\n' ).filter( ( l ) => l.startsWith( '* ' ) ).map( ( l ) => l.slice( 2, l.indexOf( '[' ) ) );
	assert.deepEqual( names( 'ha' ), [ 'refrescue', 'hookedletters', 'citealert' ] );
	assert.deepEqual( names( 'yo' ), [ 'refrescue', 'citealert' ] );
	assert.deepEqual( names( 'ig' ), [ 'citealert' ] );
} );
