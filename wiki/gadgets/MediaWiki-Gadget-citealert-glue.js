/**
 * Citation Alert (citealert-glue.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
/**
 * Citation Alert: after a save, tells the editor (in their language) if their edit added a
 * citation-error category. Private to the editor, instant, needs no bot.
 *
 * env: { mw, document, api, messages, categories: { ha: {...}, ig: {...}, yo: {...} }, helpPage }
 *
 * Two API calls per save: the current categories (after) and the parent revision's
 * categories (before, via action=parse). Not limited to hidden categories: most error
 * categories have no category page on these wikis, so they are not hidden (FACT, C1 report).
 * If anything fails, the editor sees nothing (they did nothing wrong) and a console warning is logged.
 */
'use strict';

const core = require( './citealert-core.js' );
const ui = require( './citealert-ui.js' );
const i18n = require( './ptaf-i18n.js' );

const DEFAULT_HELP_PAGE = 'Project:Citation Alert';

function toPromise( thenable ) {
	return new Promise( ( resolve, reject ) => {
		thenable.then( resolve, ( code, data ) => reject( { code: code, data: data } ) );
	} );
}

function attach( env ) {
	const mw = env.mw;
	const doc = env.document;
	i18n.setup( mw, env.messages );
	const msg = function () {
		return mw.message.apply( null, arguments ).text();
	};
	const wikiData = env.categories[ mw.config.get( 'wgContentLanguage' ) ];
	const nsName = ( mw.config.get( 'wgFormattedNamespaces' ) || {} )[ 14 ] || 'Category';
	const helpPage = env.helpPage || DEFAULT_HELP_PAGE;

	function helpUrl( anchor ) {
		return mw.util.getUrl( helpPage ) + '#' + encodeURIComponent( anchor );
	}

	/**
	 * The wiki does not put citation errors in categories on User pages (FACT, hawiki: no CS1
	 * category for any User: title in action=parse; every other namespace gets one). Sandbox
	 * drafts are where new editors write before an article exists, so check them as articles:
	 * parse the saved text and its previous version under a plain (article) title.
	 *
	 * @param {number} revid
	 * @return {Promise<{before: string[], after: string[]}>}
	 */
	function draftCategories( revid ) {
		const title = String( mw.config.get( 'wgTitle' ) || '' ).split( '/' ).pop() || 'Draft';
		const revision = ( id ) => toPromise( env.api.get( {
			action: 'query',
			prop: 'revisions',
			revids: id,
			rvprop: 'ids|content',
			rvslots: 'main',
			formatversion: 2
		} ) ).then( ( data ) => {
			const rev = data.query.pages[ 0 ].revisions[ 0 ];
			return { text: rev.slots.main.content, parent: rev.parentid };
		} );
		const asArticle = ( text ) => toPromise( env.api.post( {
			action: 'parse',
			title: title,
			text: text,
			contentmodel: 'wikitext',
			prop: 'categories',
			formatversion: 2
		} ) ).then( ( r ) => core.stripNamespace(
			( r.parse.categories || [] ).map( ( c ) => c.category ),
			nsName
		) );
		return revision( revid ).then( ( cur ) => asArticle( cur.text ).then( ( after ) => {
			if ( !cur.parent ) {
				return { before: [], after: after };
			}
			return revision( cur.parent )
				.then( ( old ) => asArticle( old.text ) )
				.then( ( before ) => ( { before: before, after: after } ) );
		} ) );
	}

	/**
	 * @return {Promise<Array|null>} The added errors, or null if the check could not run
	 */
	function checkLastEdit() {
		if ( !wikiData ) {
			return Promise.resolve( null );
		}
		const revid = mw.config.get( 'wgCurRevisionId' );
		const found = mw.config.get( 'wgNamespaceNumber' ) === 2 ?
			draftCategories( revid ) :
			articleCategories( revid );
		return found.then( ( both ) => {
			const added = core.addedErrors( both.before, both.after, wikiData.categories );
			if ( added.length ) {
				show( added );
			}
			return added;
		} ).catch( ( err ) => {
			mw.log.warn( 'Citation Alert: check failed', err );
			return null;
		} );
	}

	/**
	 * @param {number} revid
	 * @return {Promise<{before: string[], after: string[]}>}
	 */
	function articleCategories( revid ) {
		return toPromise( env.api.get( {
			action: 'query',
			prop: 'revisions|categories',
			revids: revid,
			rvprop: 'ids',
			cllimit: 'max',
			formatversion: 2
		} ) ).then( ( data ) => {
			const page = data.query.pages[ 0 ];
			const after = core.stripNamespace( ( page.categories || [] ).map( ( c ) => c.title ), nsName );
			const parent = page.revisions && page.revisions[ 0 ] && page.revisions[ 0 ].parentid;
			if ( !parent ) {
				return { before: [], after: after };
			}
			return toPromise( env.api.get( {
				action: 'parse',
				oldid: parent,
				prop: 'categories',
				formatversion: 2
			} ) ).then( ( old ) => ( {
				before: core.stripNamespace( ( old.parse.categories || [] ).map( ( c ) => c.category ), nsName ),
				after: after
			} ) );
		} );
	}

	function show( added ) {
		const old = doc.getElementById( 'ptaf-ca-alert' );
		if ( old && old.parentNode ) {
			old.parentNode.removeChild( old );
		}
		const box = ui.renderAlert( doc, msg, added, helpUrl );
		const content = doc.getElementById( 'mw-content-text' );
		if ( content && content.parentNode ) {
			content.parentNode.insertBefore( box, content );
		} else {
			mw.notify( box, { autoHide: false, tag: 'ptaf-ca' } );
		}
	}

	mw.hook( 'postEdit' ).add( () => {
		checkLastEdit();
	} );
	return { checkLastEdit: checkLastEdit };
}

module.exports = { attach: attach, DEFAULT_HELP_PAGE: DEFAULT_HELP_PAGE };
