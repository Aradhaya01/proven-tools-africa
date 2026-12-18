/**
 * Citation Alert (citealert.bundle.js), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
// Try it: add this line to your own User:<you>/common.js (only you are affected):
// mw.loader.load( '/w/index.php?title=User:<you>/citealert.js&action=raw&ctype=text/javascript' );
( function () {
	'use strict';
	var modules = {
	'./citealert.js': function ( module, exports, require ) {
/**
 * Citation Alert: entry point on the wiki. Runs after each save (mw.hook( 'postEdit' )).
 */
'use strict';

require( './citealert-glue.js' ).attach( {
	mw: mw,
	document: document,
	api: new mw.Api(),
	messages: require( './citealert-messages.json' ),
	categories: require( './citealert-categories.json' ),
	helpPage: window.ptafCitationAlertHelpPage
} );

	},
	'./citealert-glue.js': function ( module, exports, require ) {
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

	},
	'./citealert-core.js': function ( module, exports, require ) {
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

	},
	'./citealert-ui.js': function ( module, exports, require ) {
/**
 * Citation Alert: the message shown after saving. Pure DOM (shared with Storybook).
 */
'use strict';

const notice = require( './ptaf-notice.js' );

/**
 * @param {Document} doc
 * @param {Function} msg (key, ...params) -> text
 * @param {Array} errors [{ name, helpAnchor }]
 * @param {Function} helpUrl ( anchor ) -> URL
 * @return {HTMLElement}
 */
function renderAlert( doc, msg, errors, helpUrl ) {
	const list = doc.createElement( 'ul' );
	list.className = 'ptaf-ca-list';
	errors.forEach( ( e ) => {
		const li = doc.createElement( 'li' );
		li.appendChild( doc.createTextNode( e.name + ' — ' ) );
		const a = doc.createElement( 'a' );
		a.href = helpUrl( e.helpAnchor );
		a.textContent = msg( 'ptaf-ca-howto' );
		li.appendChild( a );
		list.appendChild( li );
	} );
	const box = notice.build( doc, {
		id: 'ptaf-ca-alert',
		type: 'warning',
		title: msg( 'ptaf-ca-title', errors.length ),
		parts: [ msg( 'ptaf-ca-intro', errors.length ), list ],
		closeLabel: msg( 'ptaf-close' )
	} );
	return box;
}

module.exports = { renderAlert };

	},
	'./ptaf-i18n.js': function ( module, exports, require ) {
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

	},
	'./ptaf-notice.js': function ( module, exports, require ) {
/**
 * One look for every message the Proven Tools gadgets show, using Codex's CSS-only
 * "message" component (classes from the `codex-styles` module on wiki).
 *
 * Text is always set with textContent; links are built as elements. Never innerHTML with
 * variable text, so wikitext or titles from another wiki can't inject markup.
 */
'use strict';

const ICON_CLASS = {
	notice: 'cdx-message--notice',
	warning: 'cdx-message--warning',
	error: 'cdx-message--error',
	success: 'cdx-message--success'
};

/**
 * Build a message box.
 *
 * @param {Document} doc
 * @param {Object} opts
 * @param {'notice'|'warning'|'error'|'success'} opts.type
 * @param {string} [opts.title] Bold first line
 * @param {Array.<string|{text: string, href: string}|Node>} opts.parts Text, links or nodes
 * @param {string} [opts.closeLabel] If given, adds a close button with this accessible name
 * @param {string} [opts.id] Optional element id
 * @return {HTMLElement}
 */
function build( doc, opts ) {
	if ( !ICON_CLASS[ opts.type ] ) {
		throw new Error( 'Unknown notice type: ' + opts.type );
	}
	const box = doc.createElement( 'div' );
	box.className = 'cdx-message cdx-message--block ' + ICON_CLASS[ opts.type ] + ' ptaf-notice';
	if ( opts.id ) {
		box.id = opts.id;
	}
	if ( opts.type === 'error' ) {
		box.setAttribute( 'role', 'alert' );
	} else {
		box.setAttribute( 'role', 'status' );
		box.setAttribute( 'aria-live', 'polite' );
	}
	const icon = doc.createElement( 'span' );
	icon.className = 'cdx-message__icon';
	box.appendChild( icon );

	const content = doc.createElement( 'div' );
	content.className = 'cdx-message__content';
	if ( opts.title ) {
		const strong = doc.createElement( 'strong' );
		strong.textContent = opts.title;
		content.appendChild( strong );
		content.appendChild( doc.createTextNode( ' ' ) );
	}
	( opts.parts || [] ).forEach( ( part ) => {
		content.appendChild( toNode( doc, part ) );
	} );
	box.appendChild( content );

	if ( opts.closeLabel ) {
		const close = doc.createElement( 'button' );
		close.type = 'button';
		close.className = 'cdx-button cdx-button--weight-quiet cdx-button--icon-only ptaf-notice__close';
		close.setAttribute( 'aria-label', opts.closeLabel );
		close.textContent = '×';
		close.addEventListener( 'click', () => {
			const previous = box.ptafPreviousFocus;
			if ( box.parentNode ) {
				box.parentNode.removeChild( box );
			}
			if ( previous && typeof previous.focus === 'function' ) {
				previous.focus();
			}
		} );
		box.appendChild( close );
		box.ptafPreviousFocus = doc.activeElement;
	}
	return box;
}

/**
 * @param {Document} doc
 * @param {string|{text: string, href: string}|Node} part
 * @return {Node}
 */
function toNode( doc, part ) {
	if ( typeof part === 'string' ) {
		return doc.createTextNode( part );
	}
	if ( part && typeof part.href === 'string' ) {
		const a = doc.createElement( 'a' );
		a.href = part.href;
		a.textContent = part.text;
		return a;
	}
	if ( part && typeof part.nodeType === 'number' ) {
		return part;
	}
	throw new Error( 'Unsupported notice part' );
}

module.exports = { build: build, toNode: toNode };

	},
	'./citealert-messages.json': function ( module ) {
		module.exports = {"en":{"ptaf-ca-howto":"How to fix","ptaf-ca-intro":"Fixing {{PLURAL:$1|it|them}} now removes the red error text from the page:","ptaf-ca-name":"Citation Alert","ptaf-ca-title":"Your edit added {{PLURAL:$1|a citation error|$1 citation errors}}.","ptaf-close":"Close"}};
	},
	'./citealert-categories.json': function ( module ) {
		module.exports = {"ha":{"wiki":"ha","source":{"page":"Module:Citation/CS1/Configuration","revid":72796,"messages":["cite-tracking-category-cite-error"]},"generated":"2026-12-18","categories":[{"name":"Pages with reference errors","kind":"cite","key":"cite-tracking-category-cite-error","helpAnchor":"reference-tags"},{"name":"CS1 errors: ASIN","kind":"cs1","key":"err_bad_asin","helpAnchor":"identifiers"},{"name":"CS1 errors: DOI","kind":"cs1","key":"err_bad_doi","helpAnchor":"identifiers"},{"name":"CS1 errors: HDL","kind":"cs1","key":"err_bad_hdl","helpAnchor":"identifiers"},{"name":"CS1 errors: ISBN","kind":"cs1","key":"err_bad_isbn","helpAnchor":"identifiers"},{"name":"CS1 errors: ISMN","kind":"cs1","key":"err_bad_ismn","helpAnchor":"identifiers"},{"name":"CS1 errors: ISSN","kind":"cs1","key":"err_bad_issn","helpAnchor":"identifiers"},{"name":"CS1 errors: JFM","kind":"cs1","key":"err_bad_jfm","helpAnchor":"identifiers"},{"name":"CS1 errors: LCCN","kind":"cs1","key":"err_bad_lccn","helpAnchor":"identifiers"},{"name":"CS1 errors: MR","kind":"cs1","key":"err_bad_mr","helpAnchor":"identifiers"},{"name":"CS1 errors: OCLC","kind":"cs1","key":"err_bad_oclc","helpAnchor":"identifiers"},{"name":"CS1 errors: OL","kind":"cs1","key":"err_bad_ol","helpAnchor":"identifiers"},{"name":"CS1 errors: PMC","kind":"cs1","key":"err_bad_pmc","helpAnchor":"identifiers"},{"name":"CS1 errors: PMID","kind":"cs1","key":"err_bad_pmid","helpAnchor":"identifiers"},{"name":"CS1 errors: S2CID","kind":"cs1","key":"bad_s2cid_err","helpAnchor":"identifiers"},{"name":"CS1 errors: SBN","kind":"cs1","key":"err_bad_sbn","helpAnchor":"identifiers"},{"name":"CS1 errors: SSRN","kind":"cs1","key":"err_bad_ssrn","helpAnchor":"identifiers"},{"name":"CS1 errors: URL–wikilink conflict","kind":"cs1","key":"err_wikilink_in_url","helpAnchor":"url"},{"name":"CS1 errors: Vancouver style","kind":"cs1","key":"err_vancouver","helpAnchor":"names"},{"name":"CS1 errors: ZBL","kind":"cs1","key":"err_bad_zbl","helpAnchor":"identifiers"},{"name":"CS1 errors: arXiv","kind":"cs1","key":"err_arxiv_missing","helpAnchor":"identifiers"},{"name":"CS1 errors: bibcode","kind":"cs1","key":"err_bad_bibcode","helpAnchor":"identifiers"},{"name":"CS1 errors: bioRxiv","kind":"cs1","key":"err_bad_biorxiv","helpAnchor":"identifiers"},{"name":"CS1 errors: chapter ignored","kind":"cs1","key":"err_chapter_ignored","helpAnchor":"parameters"},{"name":"CS1 errors: citeseerx","kind":"cs1","key":"err_bad_citeseerx","helpAnchor":"identifiers"},{"name":"CS1 errors: class","kind":"cs1","key":"err_class_ignored","helpAnchor":"identifiers"},{"name":"CS1 errors: contributor","kind":"cs1","key":"err_contributor_ignored","helpAnchor":"names"},{"name":"CS1 errors: dates","kind":"cs1","key":"err_bad_date","helpAnchor":"dates"},{"name":"CS1 errors: deprecated parameters","kind":"cs1","key":"err_deprecated_params","helpAnchor":"parameters"},{"name":"CS1 errors: display-names","kind":"cs1","key":"err_disp_name","helpAnchor":"names"},{"name":"CS1 errors: empty unknown parameters","kind":"cs1","key":"err_param_unknown_empty","helpAnchor":"parameters"},{"name":"CS1 errors: explicit use of et al.","kind":"cs1","key":"err_etal","helpAnchor":"names"},{"name":"CS1 errors: external links","kind":"cs1","key":"err_param_has_ext_link","helpAnchor":"url"},{"name":"CS1 errors: generic title","kind":"cs1","key":"err_generic_title","helpAnchor":"missing-title"},{"name":"CS1 errors: invalid parameter value","kind":"cs1","key":"err_invalid_param_val","helpAnchor":"parameters"},{"name":"CS1 errors: invisible characters","kind":"cs1","key":"err_invisible_char","helpAnchor":"formatting"},{"name":"CS1 errors: markup","kind":"cs1","key":"err_apostrophe_markup","helpAnchor":"formatting"},{"name":"CS1 errors: message-id","kind":"cs1","key":"err_bad_usenet_id","helpAnchor":"identifiers"},{"name":"CS1 errors: missing name","kind":"cs1","key":"err_first_missing_last","helpAnchor":"names"},{"name":"CS1 errors: missing periodical","kind":"cs1","key":"err_missing_periodical","helpAnchor":"parameters"},{"name":"CS1 errors: missing pipe","kind":"cs1","key":"err_missing_pipe","helpAnchor":"formatting"},{"name":"CS1 errors: param-access","kind":"cs1","key":"err_param_access_requires_param","helpAnchor":"url"},{"name":"CS1 errors: parameter link","kind":"cs1","key":"err_bad_paramlink","helpAnchor":"parameters"},{"name":"CS1 errors: script parameters","kind":"cs1","key":"err_script_parameter","helpAnchor":"translated-title"},{"name":"CS1 errors: ssrn","kind":"cs1","key":"err_ssrn_missing","helpAnchor":"identifiers"},{"name":"CS1 errors: translated title","kind":"cs1","key":"err_trans_missing_title","helpAnchor":"translated-title"},{"name":"Pages using citations with accessdate and no URL","kind":"cs1","key":"err_accessdate_missing_url","helpAnchor":"url"},{"name":"Pages using citations with format and no URL","kind":"cs1","key":"err_format_missing_url","helpAnchor":"url"},{"name":"Pages using web citations with no URL","kind":"cs1","key":"err_cite_web_url","helpAnchor":"url"},{"name":"Pages with URL errors","kind":"cs1","key":"err_bad_url","helpAnchor":"url"},{"name":"Pages with archiveurl citation errors","kind":"cs1","key":"err_archive_missing_date","helpAnchor":"archive-link"},{"name":"Pages with citations having bare URLs","kind":"cs1","key":"err_bare_url_missing_title","helpAnchor":"url"},{"name":"Pages with citations having redundant parameters","kind":"cs1","key":"err_redundant_parameters","helpAnchor":"parameters"},{"name":"Pages with citations lacking titles","kind":"cs1","key":"err_citation_missing_title","helpAnchor":"missing-title"},{"name":"Pages with citations using unnamed parameters","kind":"cs1","key":"err_text_ignored","helpAnchor":"parameters"},{"name":"Pages with citations using unsupported parameters","kind":"cs1","key":"err_parameter_ignored","helpAnchor":"parameters"},{"name":"Pages with empty citations","kind":"cs1","key":"err_empty_citation","helpAnchor":"empty-citation"}]},"ig":{"wiki":"ig","source":{"page":"Module:Citation/CS1/Configuration","revid":642134,"messages":["cite-tracking-category-cite-error"]},"generated":"2026-12-18","categories":[{"name":"Pages with reference errors","kind":"cite","key":"cite-tracking-category-cite-error","helpAnchor":"reference-tags"},{"name":"CS1 errors: ASIN","kind":"cs1","key":"err_bad_asin","helpAnchor":"identifiers"},{"name":"CS1 errors: ASIN TLD","kind":"cs1","key":"err_asintld_missing_asin","helpAnchor":"identifiers"},{"name":"CS1 errors: DOI","kind":"cs1","key":"err_bad_doi","helpAnchor":"identifiers"},{"name":"CS1 errors: HDL","kind":"cs1","key":"err_bad_hdl","helpAnchor":"identifiers"},{"name":"CS1 errors: ISBN","kind":"cs1","key":"err_bad_isbn","helpAnchor":"identifiers"},{"name":"CS1 errors: ISBN date","kind":"cs1","key":"err_invalid_isbn_date","helpAnchor":"identifiers"},{"name":"CS1 errors: ISMN","kind":"cs1","key":"err_bad_ismn","helpAnchor":"identifiers"},{"name":"CS1 errors: ISSN","kind":"cs1","key":"err_bad_issn","helpAnchor":"identifiers"},{"name":"CS1 errors: JFM","kind":"cs1","key":"err_bad_jfm","helpAnchor":"identifiers"},{"name":"CS1 errors: JSTOR","kind":"cs1","key":"err_bad_jstor","helpAnchor":"identifiers"},{"name":"CS1 errors: LCCN","kind":"cs1","key":"err_bad_lccn","helpAnchor":"identifiers"},{"name":"CS1 errors: MR","kind":"cs1","key":"err_bad_mr","helpAnchor":"identifiers"},{"name":"CS1 errors: OCLC","kind":"cs1","key":"err_bad_oclc","helpAnchor":"identifiers"},{"name":"CS1 errors: OL","kind":"cs1","key":"err_bad_ol","helpAnchor":"identifiers"},{"name":"CS1 errors: OSTI","kind":"cs1","key":"err_bad_osti","helpAnchor":"identifiers"},{"name":"CS1 errors: PMC","kind":"cs1","key":"err_bad_pmc","helpAnchor":"identifiers"},{"name":"CS1 errors: PMC embargo","kind":"cs1","key":"err_embargo_missing_pmc","helpAnchor":"identifiers"},{"name":"CS1 errors: PMID","kind":"cs1","key":"err_bad_pmid","helpAnchor":"identifiers"},{"name":"CS1 errors: RFC","kind":"cs1","key":"err_bad_rfc","helpAnchor":"identifiers"},{"name":"CS1 errors: S2CID","kind":"cs1","key":"err_bad_s2cid","helpAnchor":"identifiers"},{"name":"CS1 errors: SBN","kind":"cs1","key":"err_bad_sbn","helpAnchor":"identifiers"},{"name":"CS1 errors: SSRN","kind":"cs1","key":"err_bad_ssrn","helpAnchor":"identifiers"},{"name":"CS1 errors: URL","kind":"cs1","key":"err_bad_url","helpAnchor":"url"},{"name":"CS1 errors: URL–wikilink conflict","kind":"cs1","key":"err_wikilink_in_url","helpAnchor":"url"},{"name":"CS1 errors: Vancouver style","kind":"cs1","key":"err_vancouver","helpAnchor":"names"},{"name":"CS1 errors: Zbl","kind":"cs1","key":"err_bad_zbl","helpAnchor":"identifiers"},{"name":"CS1 errors: access-date without URL","kind":"cs1","key":"err_accessdate_missing_url","helpAnchor":"url"},{"name":"CS1 errors: arXiv","kind":"cs1","key":"err_arxiv_missing","helpAnchor":"identifiers"},{"name":"CS1 errors: archive-url","kind":"cs1","key":"err_archive_date_missing_url","helpAnchor":"archive-link"},{"name":"CS1 errors: bare URL","kind":"cs1","key":"err_bare_url_missing_title","helpAnchor":"url"},{"name":"CS1 errors: bibcode","kind":"cs1","key":"err_bad_bibcode","helpAnchor":"identifiers"},{"name":"CS1 errors: bioRxiv","kind":"cs1","key":"err_bad_biorxiv","helpAnchor":"identifiers"},{"name":"CS1 errors: chapter ignored","kind":"cs1","key":"err_chapter_ignored","helpAnchor":"parameters"},{"name":"CS1 errors: citeseerx","kind":"cs1","key":"err_bad_citeseerx","helpAnchor":"identifiers"},{"name":"CS1 errors: class","kind":"cs1","key":"err_class_ignored","helpAnchor":"identifiers"},{"name":"CS1 errors: contributor","kind":"cs1","key":"err_contributor_ignored","helpAnchor":"names"},{"name":"CS1 errors: dates","kind":"cs1","key":"err_bad_date","helpAnchor":"dates"},{"name":"CS1 errors: deprecated parameters","kind":"cs1","key":"err_deprecated_params","helpAnchor":"parameters"},{"name":"CS1 errors: display-names","kind":"cs1","key":"err_disp_name","helpAnchor":"names"},{"name":"CS1 errors: empty citation","kind":"cs1","key":"err_empty_citation","helpAnchor":"empty-citation"},{"name":"CS1 errors: empty unknown parameters","kind":"cs1","key":"err_param_unknown_empty","helpAnchor":"parameters"},{"name":"CS1 errors: explicit use of et al.","kind":"cs1","key":"err_etal","helpAnchor":"names"},{"name":"CS1 errors: external links","kind":"cs1","key":"err_param_has_ext_link","helpAnchor":"url"},{"name":"CS1 errors: extra text: edition","kind":"cs1","key":"err_extra_text_edition","helpAnchor":"extra-text"},{"name":"CS1 errors: extra text: issue","kind":"cs1","key":"err_extra_text_issue","helpAnchor":"extra-text"},{"name":"CS1 errors: extra text: pages","kind":"cs1","key":"err_extra_text_pages","helpAnchor":"extra-text"},{"name":"CS1 errors: extra text: volume","kind":"cs1","key":"err_extra_text_volume","helpAnchor":"extra-text"},{"name":"CS1 errors: format without URL","kind":"cs1","key":"err_format_missing_url","helpAnchor":"url"},{"name":"CS1 errors: generic name","kind":"cs1","key":"err_generic_name","helpAnchor":"names"},{"name":"CS1 errors: generic title","kind":"cs1","key":"err_generic_title","helpAnchor":"missing-title"},{"name":"CS1 errors: invalid parameter value","kind":"cs1","key":"err_invalid_param_val","helpAnchor":"parameters"},{"name":"CS1 errors: invisible characters","kind":"cs1","key":"err_invisible_char","helpAnchor":"formatting"},{"name":"CS1 errors: markup","kind":"cs1","key":"err_apostrophe_markup","helpAnchor":"formatting"},{"name":"CS1 errors: medRxiv","kind":"cs1","key":"err_bad_medrxiv","helpAnchor":"identifiers"},{"name":"CS1 errors: message-id","kind":"cs1","key":"err_bad_usenet_id","helpAnchor":"identifiers"},{"name":"CS1 errors: missing name","kind":"cs1","key":"err_first_missing_last","helpAnchor":"names"},{"name":"CS1 errors: missing periodical","kind":"cs1","key":"err_missing_periodical","helpAnchor":"parameters"},{"name":"CS1 errors: missing pipe","kind":"cs1","key":"err_missing_pipe","helpAnchor":"formatting"},{"name":"CS1 errors: missing publisher","kind":"cs1","key":"err_missing_publisher","helpAnchor":"parameters"},{"name":"CS1 errors: missing title","kind":"cs1","key":"err_citation_missing_title","helpAnchor":"missing-title"},{"name":"CS1 errors: numeric name","kind":"cs1","key":"err_numeric_names","helpAnchor":"names"},{"name":"CS1 errors: param-access","kind":"cs1","key":"err_param_access_requires_param","helpAnchor":"url"},{"name":"CS1 errors: parameter link","kind":"cs1","key":"err_bad_paramlink","helpAnchor":"parameters"},{"name":"CS1 errors: periodical ignored","kind":"cs1","key":"err_periodical_ignored","helpAnchor":"parameters"},{"name":"CS1 errors: redundant parameter","kind":"cs1","key":"err_redundant_parameters","helpAnchor":"parameters"},{"name":"CS1 errors: requires URL","kind":"cs1","key":"err_cite_web_url","helpAnchor":"url"},{"name":"CS1 errors: script parameters","kind":"cs1","key":"err_script_parameter","helpAnchor":"translated-title"},{"name":"CS1 errors: translated title","kind":"cs1","key":"err_trans_missing_title","helpAnchor":"translated-title"},{"name":"CS1 errors: unrecognized parameter","kind":"cs1","key":"err_text_ignored","helpAnchor":"parameters"},{"name":"CS1 errors: unsupported parameter","kind":"cs1","key":"err_parameter_ignored","helpAnchor":"parameters"}]},"yo":{"wiki":"yo","source":{"page":"Module:Citation/CS1/Configuration","revid":514967,"messages":["cite-tracking-category-cite-error"]},"generated":"2026-12-18","categories":[{"name":"Pages with reference errors","kind":"cite","key":"cite-tracking-category-cite-error","helpAnchor":"reference-tags"},{"name":"CS1 errors: ASIN","kind":"cs1","key":"bad_asin","helpAnchor":"identifiers"},{"name":"CS1 errors: DOI","kind":"cs1","key":"bad_doi","helpAnchor":"identifiers"},{"name":"CS1 errors: HDL","kind":"cs1","key":"bad_hdl","helpAnchor":"identifiers"},{"name":"CS1 errors: ISBN","kind":"cs1","key":"bad_isbn","helpAnchor":"identifiers"},{"name":"CS1 errors: ISMN","kind":"cs1","key":"bad_ismn","helpAnchor":"identifiers"},{"name":"CS1 errors: ISSN","kind":"cs1","key":"bad_issn","helpAnchor":"identifiers"},{"name":"CS1 errors: LCCN","kind":"cs1","key":"bad_lccn","helpAnchor":"identifiers"},{"name":"CS1 errors: OCLC","kind":"cs1","key":"bad_oclc","helpAnchor":"identifiers"},{"name":"CS1 errors: OL","kind":"cs1","key":"bad_ol","helpAnchor":"identifiers"},{"name":"CS1 errors: PMC","kind":"cs1","key":"bad_pmc","helpAnchor":"identifiers"},{"name":"CS1 errors: PMID","kind":"cs1","key":"bad_pmid","helpAnchor":"identifiers"},{"name":"CS1 errors: SSRN","kind":"cs1","key":"bad_ssrn","helpAnchor":"identifiers"},{"name":"CS1 errors: URL–wikilink conflict","kind":"cs1","key":"wikilink_in_url","helpAnchor":"url"},{"name":"CS1 errors: Vancouver style","kind":"cs1","key":"vancouver","helpAnchor":"names"},{"name":"CS1 errors: arXiv","kind":"cs1","key":"arxiv_missing","helpAnchor":"identifiers"},{"name":"CS1 errors: bibcode","kind":"cs1","key":"bad_bibcode","helpAnchor":"identifiers"},{"name":"CS1 errors: bioRxiv","kind":"cs1","key":"bad_biorxiv","helpAnchor":"identifiers"},{"name":"CS1 errors: chapter ignored","kind":"cs1","key":"chapter_ignored","helpAnchor":"parameters"},{"name":"CS1 errors: citeseerx","kind":"cs1","key":"bad_citeseerx","helpAnchor":"identifiers"},{"name":"CS1 errors: contributor","kind":"cs1","key":"contributor_ignored","helpAnchor":"names"},{"name":"CS1 errors: dates","kind":"cs1","key":"bad_date","helpAnchor":"dates"},{"name":"CS1 errors: deprecated parameters","kind":"cs1","key":"deprecated_params","helpAnchor":"parameters"},{"name":"CS1 errors: external links","kind":"cs1","key":"param_has_ext_link","helpAnchor":"url"},{"name":"CS1 errors: invalid parameter value","kind":"cs1","key":"invalid_param_val","helpAnchor":"parameters"},{"name":"CS1 errors: invisible characters","kind":"cs1","key":"invisible_char","helpAnchor":"formatting"},{"name":"CS1 errors: message-id","kind":"cs1","key":"bad_message_id","helpAnchor":"identifiers"},{"name":"CS1 errors: missing author or editor","kind":"cs1","key":"first_missing_last","helpAnchor":"names"},{"name":"CS1 errors: param-access","kind":"cs1","key":"param_access_requires_param","helpAnchor":"url"},{"name":"CS1 errors: parameter link","kind":"cs1","key":"bad_paramlink","helpAnchor":"parameters"},{"name":"CS1 errors: translated title","kind":"cs1","key":"trans_missing_title","helpAnchor":"translated-title"},{"name":"Pages using citations with accessdate and no URL","kind":"cs1","key":"accessdate_missing_url","helpAnchor":"url"},{"name":"Pages using citations with format and no URL","kind":"cs1","key":"format_missing_url","helpAnchor":"url"},{"name":"Pages using web citations with no URL","kind":"cs1","key":"cite_web_url","helpAnchor":"url"},{"name":"Pages with URL errors","kind":"cs1","key":"bad_url","helpAnchor":"url"},{"name":"Pages with archiveurl citation errors","kind":"cs1","key":"archive_missing_date","helpAnchor":"archive-link"},{"name":"Pages with citations having bare URLs","kind":"cs1","key":"bare_url_missing_title","helpAnchor":"url"},{"name":"Pages with citations having redundant parameters","kind":"cs1","key":"redundant_parameters","helpAnchor":"parameters"},{"name":"Pages with citations lacking titles","kind":"cs1","key":"citation_missing_title","helpAnchor":"missing-title"},{"name":"Pages with citations using unnamed parameters","kind":"cs1","key":"text_ignored","helpAnchor":"parameters"},{"name":"Pages with citations using unsupported parameters","kind":"cs1","key":"parameter_ignored","helpAnchor":"parameters"},{"name":"Pages with empty citations","kind":"cs1","key":"empty_citation","helpAnchor":"empty-citation"}]}};
	}
	};
	var cache = {};
	function req( name ) {
		if ( !cache[ name ] ) {
			if ( !modules[ name ] ) {
				throw new Error( 'Module not found: ' + name );
			}
			cache[ name ] = { exports: {} };
			modules[ name ]( cache[ name ], cache[ name ].exports, req );
		}
		return cache[ name ].exports;
	}
	mw.loader.using( ["mediawiki.api","mediawiki.util","mediawiki.action.view.postEdit","codex-styles"] ).then( function () {
		req( './citealert.js' );
	} );
}() );
