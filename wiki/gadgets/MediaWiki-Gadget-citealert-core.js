/**
 * Citation Alert (citealert-core.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Citation Alert: the pure part. Which citation-error categories did this edit add?
 */
'use strict';

/**
 * Category names without the namespace prefix, with spaces (not underscores).
 *
 * @param {string[]} titles e.g. [ 'Rukuni:CS1 errors: dates' ] or parse output 'CS1_errors:_dates'
 * @param {string} nsName Local Category namespace name, e.g. 'Rukuni'
 * @return {string[]}
 */
function stripNamespace( titles, nsName ) {
	const prefixes = [ nsName + ':', 'Category:' ];
	return titles.map( ( t ) => {
		let name = String( t ).replace( /_/g, ' ' );
		prefixes.forEach( ( p ) => {
			if ( name.indexOf( p ) === 0 ) {
				name = name.slice( p.length );
			}
		} );
		return name;
	} );
}

/**
 * @param {string[]} before Category names before the edit (no prefix)
 * @param {string[]} after Category names after the edit (no prefix)
 * @param {{name: string, kind: string, key: string, helpAnchor: string}[]} errorList This wiki's error categories
 * @return {Array} The error categories present after but not before, in list order
 */
function addedErrors( before, after, errorList ) {
	const had = {};
	before.forEach( ( n ) => {
		had[ n ] = true;
	} );
	const has = {};
	after.forEach( ( n ) => {
		has[ n ] = true;
	} );
	return errorList.filter( ( e ) => has[ e.name ] && !had[ e.name ] );
}

module.exports = { stripNamespace, addedErrors };
