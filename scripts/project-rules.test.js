'use strict';
// Project rules that apply to every gadget, checked mechanically.
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );

const ROOT = path.join( __dirname, '..' );
const json = ( f ) => JSON.parse( fs.readFileSync( path.join( ROOT, f ), 'utf8' ) );

function gadgetFiles( dir ) {
	return fs.readdirSync( dir, { withFileTypes: true } ).flatMap( ( e ) => {
		const p = path.join( dir, e.name );
		if ( e.isDirectory() ) {
			return e.name === 'test-helpers' || e.name === 'generator' ? [] : gadgetFiles( p );
		}
		return p.endsWith( '.js' ) && !p.endsWith( '.test.js' ) ? [ p ] : [];
	} );
}

test( 'every English message has a translator note in qqq.json, and no note is orphaned', () => {
	const en = Object.keys( json( 'i18n/en.json' ) ).filter( ( k ) => k !== '@metadata' );
	const qqq = Object.keys( json( 'i18n/qqq.json' ) ).filter( ( k ) => k !== '@metadata' );
	assert.deepEqual( en.filter( ( k ) => !qqq.includes( k ) ), [], 'missing in qqq.json' );
	assert.deepEqual( qqq.filter( ( k ) => !en.includes( k ) ), [], 'in qqq.json but not en.json' );
} );

test( 'gadget code never writes HTML strings (innerHTML, outerHTML, insertAdjacentHTML, .html())', () => {
	const offenders = gadgetFiles( path.join( ROOT, 'src' ) ).filter( ( f ) => /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|\.html\(/.test( fs.readFileSync( f, 'utf8' ) ) );
	assert.deepEqual( offenders, [] );
} );

test( 'gadget code loads nothing from outside Wikimedia (no hard-coded http URLs except wiki API paths)', () => {
	const offenders = [];
	gadgetFiles( path.join( ROOT, 'src' ) ).forEach( ( f ) => {
		const urls = fs.readFileSync( f, 'utf8' ).match( /https?:\/\/[^\s'"`)]+/g ) || [];
		urls.filter( ( u ) => !/^https:\/\/[a-z-]+\.wikipedia\.org\b|^https:\/\/w\.wiki\//.test( u ) )
			.forEach( ( u ) => offenders.push( path.relative( ROOT, f ) + ': ' + u ) );
	} );
	assert.deepEqual( offenders, [] );
} );

test( 'each gadget bundles only its own message keys', () => {
	// Uses messagesFor() directly: calling build() here would race with build-wiki.test.js,
	// because node --test runs test files in parallel and both would rewrite wiki/.
	const { GADGETS, messagesFor } = require( './build-wiki.js' );
	const prefix = { refrescue: 'ptaf-rr-', hookedletters: 'ptaf-hl-', citealert: 'ptaf-ca-' };
	GADGETS.forEach( ( g ) => {
		const foreign = Object.keys( messagesFor( g ).en ).filter( ( k ) => !k.startsWith( prefix[ g.name ] ) && k !== 'ptaf-close' );
		assert.deepEqual( foreign, [], g.name );
	} );
} );
