/**
 * Citation Alert (ptaf-i18n.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Message loader shared by the Proven Tools gadgets.
 *
 * Messages are banana-format JSON (i18n/<lang>.json). Each gadget bundles only its own keys,
 * for every language, as { en: {...}, ha: {...}, ... }. Hausa, Igbo and Yoruba have no fallback
 * language in MediaWiki (they fall straight back to English), so English must always be present.
 */
'use strict';

/**
 * Pick the text of each key in the user's language, falling back to English.
 *
 * @param {Object.<string, Object.<string, string>>} catalogs Messages per language code
 * @param {string} lang User language code, e.g. 'ha'
 * @param {string[]} keys Message keys this gadget uses
 * @return {Object.<string, string>} key -> text
 * @throws {Error} If a key has no English text (a build error, never shown as a blank to users)
 */
function pick( catalogs, lang, keys ) {
	const en = catalogs.en || {};
	const mine = catalogs[ lang ] || {};
	const out = {};
	keys.forEach( ( key ) => {
		if ( typeof mine[ key ] === 'string' && mine[ key ] !== '' ) {
			out[ key ] = mine[ key ];
		} else if ( typeof en[ key ] === 'string' ) {
			out[ key ] = en[ key ];
		} else {
			throw new Error( 'Missing English message: ' + key );
		}
	} );
	return out;
}

/**
 * Register the gadget's messages with mw.messages in the user's language.
 *
 * @param {Object} mw The mediaWiki object (or a stand-in in tests)
 * @param {Object.<string, Object.<string, string>>} catalogs
 * @param {string} [lang] Defaults to wgUserLanguage
 * @return {Object.<string, string>} The messages that were set
 */
function setup( mw, catalogs, lang ) {
	const keys = Object.keys( catalogs.en || {} ).filter( ( k ) => k !== '@metadata' );
	const chosen = pick( catalogs, lang || mw.config.get( 'wgUserLanguage' ), keys );
	mw.messages.set( chosen );
	return chosen;
}

module.exports = { pick: pick, setup: setup };
