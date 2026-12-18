/**
 * Hooked Letters (ptaf-mask.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Hide the parts of wikitext that must never be changed or counted, by replacing them with
 * spaces of the same length (so positions in the masked text match the real text).
 */
'use strict';

// Regions MediaWiki does not parse as wikitext.
const NON_WIKITEXT = [
	/<!--[\s\S]*?(?:-->|$)/g,
	/<nowiki\b[^>]*?\/>/gi,
	/<nowiki\b[^>]*>[\s\S]*?(?:<\/nowiki\s*>|$)/gi,
	/<pre\b[^>]*>[\s\S]*?(?:<\/pre\s*>|$)/gi,
	/<syntaxhighlight\b[^>]*>[\s\S]*?(?:<\/syntaxhighlight\s*>|$)/gi,
	/<source\b[^>]*>[\s\S]*?(?:<\/source\s*>|$)/gi,
	/<math\b[^>]*>[\s\S]*?(?:<\/math\s*>|$)/gi
];

// Places where a word is part of a name, address or setting, not running text.
const NOT_PROSE = [
	/https?:\/\/[^\s\]|}<]+/gi, // URLs
	/<[a-z][^>]*>/gi, // HTML/extension tag attributes, e.g. <ref name="kasar">
	/\[\[[^\]|]*(?=\||\]\])/g, // link targets: [[Target|label]] keeps only the label
	/\{\{\s*[^{}|]*/g, // template names
	/\|\s*[^=|{}[\]\n]*=/g // template parameter names: |title=
];

function blank( m ) {
	return m.replace( /[^\n]/g, ' ' );
}

/**
 * @param {string} text
 * @return {string} Same length, non-wikitext regions replaced by spaces
 */
function maskNonWikitext( text ) {
	let out = text;
	NON_WIKITEXT.forEach( ( re ) => {
		out = out.replace( re, blank );
	} );
	return out;
}

/**
 * @param {string} text
 * @return {string} Same length; only running text (prose and link labels) is left visible
 */
function maskNonProse( text ) {
	let out = maskNonWikitext( text );
	NOT_PROSE.forEach( ( re ) => {
		out = out.replace( re, blank );
	} );
	return out;
}

module.exports = { maskNonWikitext, maskNonProse };
