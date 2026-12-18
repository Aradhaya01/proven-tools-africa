/**
 * The three gadgets as each wiki would have them installed: the real code, with that wiki's
 * Citation Alert category list (src/citation-alert/categories/<wiki>.json).
 */
import { load } from '../gadget-loader.js';
import en from '../../i18n/en.json';
import ha from '../../src/citation-alert/categories/ha.json';
import ig from '../../src/citation-alert/categories/ig.json';
import yo from '../../src/citation-alert/categories/yo.json';
import rulePage from '../../wiki/MediaWiki-Editcheck-config-textmatch-hausa-hooked.json';

const rr = load( '../src/reference-rescue/refrescue-glue.js' );
const hl = load( '../src/hooked-letters/hookedletters-glue.js' );
const ca = load( '../src/citation-alert/citealert-glue.js' );

export const HOOKED_LIST = rulePage;
export const HOOKED_PAGE = hl.DEFAULT_PAGE;
export const ERROR_CATEGORY = rr.ERROR_CATEGORY;

export const referenceRescue = ( env ) => rr.attach( Object.assign( {}, env, { messages: { en } } ) );
export const hookedLetters = ( env ) => hl.attach( Object.assign( {}, env, { messages: { en } } ) );
export const citationAlert = ( env ) => ca.attach( Object.assign( {}, env, { messages: { en }, categories: { ha, ig, yo } } ) );

/** What each wiki gets (README / implementation plan): A on ha+yo, B on ha, C on ha+ig+yo. */
export const INSTALLED = {
	ha: [ referenceRescue, hookedLetters, citationAlert ],
	yo: [ referenceRescue, citationAlert ],
	ig: [ citationAlert ]
};

/** API answer for the Hooked Letters word-list page. */
export function hookedListApi( p ) {
	if ( p.titles === HOOKED_PAGE && p.prop === 'revisions' ) {
		return { value: { query: { pages: [ { title: HOOKED_PAGE, revisions: [ { slots: { main: { content: JSON.stringify( rulePage ) } } } ] } ] } } };
	}
	return null;
}
