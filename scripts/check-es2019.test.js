'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const os = require( 'node:os' );
const path = require( 'node:path' );
const { check } = require( './check-es2019.js' );

function tmp( code ) {
	const f = path.join( fs.mkdtempSync( path.join( os.tmpdir(), 'es2019-' ) ), 'x.js' );
	fs.writeFileSync( f, code );
	return f;
}

test( 'optional chaining (the Hausa Common.js bug) is rejected', () => {
	assert.match( check( tmp( 'var a = data?.query;' ) ), /x\.js:1/ );
} );

test( 'nullish coalescing is rejected', () => {
	assert.ok( check( tmp( 'var a = b ?? c;' ) ) );
} );

test( 'ES2019 code passes', () => {
	assert.equal( check( tmp( 'var o = { ...{ a: 1 } }; try { x(); } catch { } [ 1 ].flat();' ) ), null );
} );
