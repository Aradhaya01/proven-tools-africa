/**
 * Runs the REAL gadget files (CommonJS, as shipped to the wiki) inside Storybook, so every
 * screen here is drawn by the same code that runs on Wikipedia, not a copy.
 */
import en from '../i18n/en.json';

const sources = import.meta.glob( '../src/**/*.js', { query: '?raw', import: 'default', eager: true } );
const json = import.meta.glob( '../src/**/*.json', { import: 'default', eager: true } );
const cache = {};

function resolve( from, rel ) {
	const parts = from.split( '/' );
	parts.pop();
	rel.split( '/' ).forEach( ( p ) => {
		if ( p === '..' ) {
			parts.pop();
		} else if ( p !== '.' ) {
			parts.push( p );
		}
	} );
	return parts.join( '/' );
}

/**
 * @param {string} path e.g. '../src/hooked-letters/hookedletters-ui.js'
 * @return {Object} module.exports
 */
export function load( path ) {
	if ( cache[ path ] ) {
		return cache[ path ].exports;
	}
	if ( json[ path ] ) {
		return json[ path ];
	}
	if ( !sources[ path ] ) {
		throw new Error( 'Not found: ' + path );
	}
	const module = { exports: {} };
	cache[ path ] = module;
	// eslint-disable-next-line no-new-func
	new Function( 'module', 'exports', 'require', sources[ path ] )( module, module.exports, ( rel ) => load( resolve( path, rel ) ) );
	return module.exports;
}

/** English message function with $1 and PLURAL, like mw.message().text(). */
export function msg( key, ...params ) {
	let text = en[ key ];
	if ( text === undefined ) {
		throw new Error( 'Missing message ' + key );
	}
	params.forEach( ( p, i ) => {
		text = text.split( '$' + ( i + 1 ) ).join( String( p ) );
	} );
	return text.replace( /\{\{PLURAL:(\d+)\|([^|}]*)(?:\|([^}]*))?\}\}/g, ( m, n, one, many ) => ( Number( n ) === 1 ? one : ( many === undefined ? one : many ) ) );
}
