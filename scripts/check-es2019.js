'use strict';
/**
 * ResourceLoader rejects gadget and site JavaScript newer than ES2019 (Module.php:992), and
 * a rejected file fails silently for every user. Parse every shipped file as ES2019 script.
 */
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const espree = require( 'espree' );

function filesIn( dir ) {
	if ( !fs.existsSync( dir ) ) {
		return [];
	}
	return fs.readdirSync( dir, { withFileTypes: true } ).flatMap( ( e ) => {
		const p = path.join( dir, e.name );
		return e.isDirectory() ? filesIn( p ) : ( p.endsWith( '.js' ) ? [ p ] : [] );
	} );
}

function check( file ) {
	try {
		espree.parse( fs.readFileSync( file, 'utf8' ), { ecmaVersion: 2019, sourceType: 'script' } );
		return null;
	} catch ( e ) {
		return file + ':' + e.lineNumber + ':' + e.column + ' ' + e.message;
	}
}

if ( require.main === module ) {
	const root = path.join( __dirname, '..' );
	const files = filesIn( path.join( root, 'wiki' ) );
	if ( !files.length ) {
		throw new Error( 'No files in wiki/. Run pnpm build-wiki first.' );
	}
	const errors = files.map( check ).filter( Boolean );
	if ( errors.length ) {
		throw new Error( 'Not valid ES2019:\n' + errors.join( '\n' ) );
	}
	console.log( 'ES2019 OK: ' + files.length + ' files' );
}

module.exports = { check };
