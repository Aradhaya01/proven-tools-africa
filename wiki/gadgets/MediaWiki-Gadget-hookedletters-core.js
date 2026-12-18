/**
 * Hooked Letters (hookedletters-core.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Hooked Letters: the pure part. Reads the same word list Edit Check uses (its "query" map,
 * wrong → correct) and finds those words in source-editor text.
 *
 * Whole words only, case kept (Kasar → Ƙasar), and never in URLs, file names, link targets,
 * tag attributes, template names or parameter names. There is no "replace all" on purpose.
 */
'use strict';

const { maskNonProse } = require( './ptaf-mask.js' );

const WORD = '\\p{L}\\p{M}\\p{N}';

/**
 * Find the first object with a "query" map, up to three levels deep.
 *
 * @param {Object} json
 * @param {number} depth
 * @return {Object|null}
 */
function findQuery( json, depth ) {
	if ( !json || typeof json !== 'object' || depth > 3 ) {
		return null;
	}
	if ( json.query && typeof json.query === 'object' && !Array.isArray( json.query ) ) {
		return json.query;
	}
	const keys = Object.keys( json );
	for ( let i = 0; i < keys.length; i++ ) {
		const found = findQuery( json[ keys[ i ] ], depth + 1 );
		if ( found ) {
			return found;
		}
	}
	return null;
}

/**
 * @param {Object} json Parsed Edit Check config page
 * @return {{wrong: string, correct: string}[]}
 * @throws {Error} If no "query" map exists
 */
function readRules( json ) {
	const query = findQuery( json, 0 );
	if ( !query ) {
		throw new Error( 'The word list has no "query" map' );
	}
	return Object.keys( query ).filter( ( k ) => typeof query[ k ] === 'string' && k.trim() !== '' )
		.map( ( k ) => ( { wrong: k.normalize( 'NFC' ), correct: query[ k ].normalize( 'NFC' ) } ) );
}

function escapeRegExp( s ) {
	return s.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' );
}

/**
 * Apply the case of the found word to the suggestion.
 *
 * @param {string} found
 * @param {string} correct
 * @return {string}
 */
function keepCase( found, correct ) {
	if ( found.length > 1 && found === found.toUpperCase() && found !== found.toLowerCase() ) {
		return correct.toUpperCase();
	}
	const first = found.charAt( 0 );
	if ( first !== first.toLowerCase() ) {
		return correct.charAt( 0 ).toUpperCase() + correct.slice( 1 );
	}
	return correct;
}

/**
 * @param {string} text Wikitext
 * @param {{wrong: string, correct: string}[]} rules
 * @return {{wrong: string, correct: string, occurrences: {index: number, text: string, replacement: string}[]}[]}
 */
function findMatches( text, rules ) {
	if ( !rules.length ) {
		return [];
	}
	const byLower = {};
	rules.forEach( ( r ) => {
		byLower[ r.wrong.toLowerCase() ] = r;
	} );
	const alternatives = Object.keys( byLower ).sort( ( a, b ) => b.length - a.length ).map( escapeRegExp );
	const re = new RegExp( '(?<![' + WORD + '])(' + alternatives.join( '|' ) + ')(?![' + WORD + '])', 'giu' );
	const masked = maskNonProse( text );
	const groups = {};
	const order = [];
	let m;
	while ( ( m = re.exec( masked ) ) !== null ) {
		const found = text.slice( m.index, m.index + m[ 1 ].length );
		const rule = byLower[ found.toLowerCase() ];
		if ( !rule ) {
			continue;
		}
		if ( !groups[ rule.wrong ] ) {
			groups[ rule.wrong ] = { wrong: rule.wrong, correct: rule.correct, occurrences: [] };
			order.push( rule.wrong );
		}
		groups[ rule.wrong ].occurrences.push( { index: m.index, text: found, replacement: keepCase( found, rule.correct ) } );
	}
	return order.map( ( w ) => groups[ w ] );
}

/**
 * Replace one occurrence, after checking the text at that position is still the same.
 *
 * @param {string} text
 * @param {{index: number, text: string, replacement: string}} occ
 * @return {string}
 * @throws {Error} If the text changed since the occurrence was found
 */
function replaceOne( text, occ ) {
	if ( text.slice( occ.index, occ.index + occ.text.length ) !== occ.text ) {
		throw new Error( 'The text changed; check again' );
	}
	return text.slice( 0, occ.index ) + occ.replacement + text.slice( occ.index + occ.text.length );
}

module.exports = { readRules, findMatches, replaceOne, keepCase };
