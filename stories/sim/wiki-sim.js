/**
 * A small working copy of a Wikipedia page for the prototype.
 *
 * It behaves like the real site where the tools are concerned: every "page load" (read,
 * visual edit, source edit, after publishing) builds a fresh page and starts the installed
 * gadgets again with a fresh `mw`, as the browser would. Read, Gyara (visual editor),
 * Gyara masomi (source editor), Show changes, Show preview and Publish work. Publishing
 * stores a new revision in memory and shows the saved page as the wiki's own parser rendered
 * it (pre-fetched by scripts/fetch-prototype-fixtures.js); nothing is sent anywhere.
 *
 * Labels are each wiki's real interface messages (stories/fixtures/labels-<wiki>.json).
 * The gadget code is the real code, loaded from src/ by gadget-loader.js.
 */
import { load } from '../gadget-loader.js';
import { lineDiff } from './diff.js';
import { attachEditCheck } from './editcheck-sim.js';

const { createFakeMw } = load( '../src/test-helpers/fake-mw.js' );
const { createFakeApi } = load( '../src/test-helpers/fake-api.js' );
const { createFakeJquery } = load( '../src/test-helpers/fake-jquery.js' );

export function el( tag, attrs, children ) {
	const e = document.createElement( tag );
	Object.keys( attrs || {} ).forEach( ( k ) => {
		if ( k === 'text' ) {
			e.textContent = attrs[ k ];
		} else if ( k === 'html' ) {
			// Only for parser output fetched from the wiki and cleaned by the fetch script.
			e.innerHTML = attrs[ k ];
		} else if ( k === 'onclick' ) {
			e.addEventListener( 'click', attrs[ k ] );
		} else {
			e.setAttribute( k, attrs[ k ] );
		}
	} );
	( children || [] ).forEach( ( c ) => c && e.appendChild( typeof c === 'string' ? document.createTextNode( c ) : c ) );
	return e;
}

function changedSpan( before, after ) {
	let p = 0;
	while ( p < before.length && p < after.length && before[ p ] === after[ p ] ) {
		p++;
	}
	let s = 0;
	while ( s < before.length - p && s < after.length - p && before[ before.length - 1 - s ] === after[ after.length - 1 - s ] ) {
		s++;
	}
	return { start: p, oldEnd: before.length - s, newEnd: after.length - s };
}

/**
 * @param {HTMLElement} root Element the page is drawn in
 * @param {Object} o
 * @param {string} o.wiki 'ha' | 'yo' | 'ig' | 'so' | 'dag'
 * @param {Object} o.labels Real interface labels of that wiki (labels-<wiki>.json)
 * @param {Object} o.pages { title: { revisions: [ { revid, text, html, categories, comment } ] } }
 * @param {Function[]} o.gadgets Each ( env ) => void: the installed gadgets' attach calls
 * @param {Function} o.render ( title, text ) => { html, categories }: a saved or previewed page
 * @param {Function} [o.api] ( params, sim ) => handler result, before the default answers
 * @param {Function} [o.foreign] ( params ) => handler result for the other wiki
 * @param {Object} [o.editCheck] Edit Check rule page JSON: turns on the Edit Check card in the visual editor
 * @param {Object} [o.guide] { title, steps: [ { text, action?: { label, run( sim ) } } ], step( state ) => index }
 * @param {Function} [o.onLoad] ( sim, state ) => void, after each page load
 * @return {Object} sim
 */
export function createSim( root, o ) {
	const sim = { state: null, o, data: {} };
	const L = o.labels;
	const ns = L[ '@namespaces' ] || { 10: 'Template', 14: 'Category' };
	const plain = ( msg ) => String( msg || '' )
		.replace( /\{\{SITENAME\}\}/g, L[ '@sitename' ] || 'Wikipedia' )
		.replace( /\[\[[^|\]]*\|([^\]]*)\]\]/g, '$1' )
		.replace( /\{\{PLURAL:[^|]*\|([^|}]*)[^}]*\}\}/g, '$1' );
	sim.plain = plain;

	// MediaWiki sends titles with underscores (wgPageName); pages are stored with spaces.
	const page = ( title ) => o.pages[ String( title ).replace( /_/g, ' ' ) ];
	const current = ( title ) => {
		const revs = page( title ).revisions;
		return revs[ revs.length - 1 ];
	};
	function revision( revid ) {
		for ( const t of Object.keys( o.pages ) ) {
			const r = o.pages[ t ].revisions.find( ( x ) => x.revid === revid );
			if ( r ) {
				return r;
			}
		}
		return null;
	}
	sim.current = current;
	const url = ( title, query ) => '/wiki/' + encodeURIComponent( title.replace( / /g, '_' ) ) + ( query ? '?' + query : '' );

	// Answers the API calls the three gadgets make, from the in-memory revisions.
	function defaultApi( p ) {
		if ( p.prop === 'revisions' && p.rvdir === 'newer' ) {
			const first = page( p.titles ).revisions[ 0 ];
			if ( !page( p.titles ) ) {
				return { reject: { code: 'missingtitle' } };
			}
			return { value: { query: { pages: [ { title: p.titles, revisions: [ { revid: first.revid, comment: first.comment, tags: first.tags || [] } ] } ] } } };
		}
		if ( p.prop === 'revisions|categories' ) {
			const r = revision( Number( p.revids ) );
			if ( !r ) {
				return { reject: { code: 'nosuchrevid' } };
			}
			return { value: { query: { pages: [ {
				revisions: [ { revid: r.revid, parentid: r.parentid || 0 } ],
				categories: r.categories.map( ( c ) => ( { title: ns[ 14 ] + ':' + c.replace( /_/g, ' ' ) } ) )
			} ] } } };
		}
		if ( p.action === 'parse' && p.oldid ) {
			const r = revision( Number( p.oldid ) );
			if ( !r ) {
				return { reject: { code: 'nosuchrevid' } };
			}
			return { value: { parse: { categories: r.categories.map( ( c ) => ( { category: c } ) ) } } };
		}
		if ( p.titles && p.redirects ) {
			return { value: { query: { pages: p.titles.split( '|' ).map( ( t ) => ( { title: t } ) ) } } };
		}
		return { reject: { code: 'not-in-prototype', data: p } };
	}

	function notify( content ) {
		let box = root.querySelector( '.sim-notify' );
		if ( !box ) {
			box = el( 'div', { class: 'sim-notify', role: 'status' } );
			root.querySelector( '.sim-page' ).prepend( box );
		}
		box.appendChild( typeof content === 'string' ? el( 'div', { class: 'cdx-message', text: content } ) : content );
	}

	function header() {
		return el( 'header', { class: 'sim-header' }, [
			el( 'button', { class: 'sim-menu', type: 'button', 'aria-label': 'Main menu', text: '☰' } ),
			el( 'a', { class: 'sim-logo', href: '#' }, [
				el( 'span', { class: 'sim-logo-mark', 'aria-hidden': 'true' } ),
				el( 'span', { class: 'sim-logo-text' }, [
					el( 'span', { class: 'sim-logo-name', text: 'Wikipedia' } ),
					el( 'span', { class: 'sim-logo-sub', text: plain( L.sitesubtitle ) } )
				] )
			] ),
			el( 'form', { class: 'sim-search', role: 'search' }, [
				el( 'input', { type: 'search', 'aria-label': plain( L[ 'searchsuggest-search' ] ) || 'Search', placeholder: plain( L[ 'searchsuggest-search' ] ) } ),
				el( 'button', { type: 'button', text: plain( L.search ) || 'Search' } )
			] ),
			el( 'nav', { class: 'sim-user', 'aria-label': 'Personal tools' }, [
				el( 'a', { href: '#', text: plain( L.createaccount ) } ),
				el( 'a', { href: '#', text: plain( L.login ) } )
			] )
		] );
	}

	function tabs( title, action ) {
		const li = ( text, href, selected ) => el( 'li', selected ? { class: 'selected' } : {}, [ el( 'a', { href, text: plain( text ) } ) ] );
		const tools = el( 'details', { class: 'sim-tools' }, [
			el( 'summary', { text: plain( L.toolbox ) || 'Tools' } ),
			el( 'div', { class: 'sim-tools-menu' }, [ el( 'h3', { text: 'Actions' } ), el( 'ul', { id: 'p-cactions' } ) ] )
		] );
		return el( 'nav', { class: 'sim-tabs', 'aria-label': 'Page' }, [
			el( 'ul', {}, [ li( L[ 'nstab-main' ], url( title ), true ), li( L.talk, '#', false ) ] ),
			el( 'ul', {}, [
				li( L[ 'vector-view-view' ], url( title ), action === 'view' ),
				li( L[ 'vector-view-edit' ], url( title, 'veaction=edit' ), action === 've' ),
				li( L[ 'visualeditor-ca-editsource' ], url( title, 'action=edit' ), action === 'edit' ),
				li( L[ 'vector-view-history' ], '#', false ),
				el( 'li', {}, [ tools ] )
			] )
		] );
	}

	function catlinks( cats ) {
		if ( !cats || !cats.length ) {
			return null;
		}
		const box = el( 'div', { class: 'sim-catlinks' }, [ plain( L.pagecategories ) + ': ' ] );
		cats.forEach( ( c, i ) => {
			box.appendChild( el( 'a', { href: '#', class: 'new', text: c.replace( /_/g, ' ' ) } ) );
			if ( i < cats.length - 1 ) {
				box.appendChild( document.createTextNode( ' | ' ) );
			}
		} );
		return box;
	}

	function guideBox() {
		if ( !o.guide ) {
			return null;
		}
		const now = o.guide.step ? o.guide.step( sim.state, sim ) : -1;
		return el( 'aside', { class: 'sim-guide', 'aria-label': 'Prototype guide (not part of the real page)' }, [
			el( 'b', { text: 'Prototype guide — ' + o.guide.title } ),
			el( 'ol', {}, o.guide.steps.map( ( s, i ) => el( 'li', i === now ? { class: 'now' } : {}, [
				( i === now ? '▶ ' : '' ) + s.text,
				s.action && i === now ? el( 'button', { type: 'button', class: 'cdx-button cdx-button--size-small sim-guide-btn', text: s.action.label, onclick: () => s.action.run( sim ) } ) : null
			] ) ) )
		] );
	}
	sim.refreshGuide = function () {
		const old = root.querySelector( '.sim-guide' );
		const fresh = guideBox();
		if ( old && fresh ) {
			old.replaceWith( fresh );
		}
	};

	function editForm( title, text ) {
		const form = el( 'form', { id: 'editform' }, [
			el( 'div', { id: 'sim-diff-area' } ),
			el( 'div', { class: 'wikiEditor-ui' }, [
				el( 'div', { class: 'sim-edit-toolbar', 'aria-hidden': 'true' }, [ el( 'span', { text: 'B' } ), el( 'span', { text: 'I' } ), el( 'span', { text: '🔗' } ), el( 'span', { text: '❝' } ) ] ),
				el( 'textarea', { id: 'wpTextbox1', name: 'wpTextbox1', 'aria-label': plain( L.editing ).replace( '$1', title ) } )
			] ),
			el( 'label', { class: 'sim-summary-label', for: 'wpSummary', text: plain( L.summary ) } ),
			el( 'input', { id: 'wpSummary', type: 'text', maxlength: '500' } ),
			el( 'div', { class: 'sim-checks' }, [
				el( 'label', {}, [ el( 'input', { type: 'checkbox' } ), ' ' + plain( L.minoredit ) ] ),
				el( 'label', {}, [ el( 'input', { type: 'checkbox', checked: 'checked' } ), ' ' + plain( L.watchthis ) ] )
			] ),
			el( 'div', { class: 'editButtons' }, [
				el( 'button', { id: 'wpSave', type: 'button', class: 'cdx-button cdx-button--action-progressive cdx-button--weight-primary', text: plain( L.publishchanges ) } ),
				el( 'button', { id: 'wpPreview', type: 'button', class: 'cdx-button', text: plain( L.showpreview ) } ),
				el( 'button', { id: 'wpDiff', type: 'button', class: 'cdx-button', text: plain( L.showdiff ) } ),
				el( 'a', { class: 'sim-cancel', href: url( title ), text: plain( L.cancel ) } )
			] ),
			el( 'p', { class: 'sim-licence', text: 'CC BY-SA 4.0. Prototype: publishing keeps the change in this page\'s memory only; nothing is sent to Wikipedia.' } )
		] );
		form.querySelector( '#wpTextbox1' ).value = text;
		return form;
	}

	function veSurface( rev ) {
		const ellipsis = L.ellipsis || '…';
		return el( 'div', { class: 'sim-ve' }, [
			el( 'div', { class: 'sim-ve-toolbar', role: 'toolbar', 'aria-label': 'Visual editor toolbar' }, [
				el( 'span', { class: 'sim-ve-tool', text: '↶' } ),
				el( 'span', { class: 'sim-ve-tool', text: plain( L[ 'visualeditor-toolbar-paragraph-format' ] ) + ' ▾' } ),
				el( 'span', { class: 'sim-ve-tool', text: 'A ▾' } ),
				el( 'span', { class: 'sim-ve-tool', text: '🔗' } ),
				el( 'span', { class: 'sim-ve-tool', text: '❝' } ),
				el( 'span', { class: 'sim-ve-tool', text: plain( L[ 'visualeditor-toolbar-insert' ] ) + ' ▾' } ),
				el( 'button', { id: 'sim-ve-publish', type: 'button', class: 'cdx-button cdx-button--action-progressive cdx-button--weight-primary', text: plain( L.publishchanges ) + ellipsis } )
			] ),
			el( 'div', { class: 'sim-ve-body' }, [
				el( 'div', { id: 'sim-ve-surface', class: 'sim-content mw-body-content ve-ce-surface', contenteditable: 'true', spellcheck: 'false', html: rev.html, 'aria-label': plain( L[ 'vector-view-edit' ] ) } ),
				el( 'div', { class: 'sim-ec-gutter', 'aria-live': 'polite' } )
			] )
		] );
	}

	/**
	 * Load a page, like the browser does after a navigation.
	 *
	 * @param {string} title
	 * @param {string} action 'view' | 'edit' (source) | 've' (visual)
	 * @param {Object} [params] URL parameters (e.g. { refrescue: '1' })
	 * @param {Object} [extra] { saved: true } right after publishing; { hash } to scroll to
	 */
	sim.open = function ( title, action, params, extra ) {
		params = params || {};
		extra = extra || {};
		const rev = current( title );
		sim.state = { title, action, params, saved: !!extra.saved, diffShown: false, revid: rev.revid, revisions: page( title ).revisions.length };
		root.textContent = '';
		const main = el( 'main', { class: 'sim-main' } );
		main.appendChild( el( 'h1', { class: 'sim-title', text: action === 'edit' ? plain( L.editing ).replace( '$1', title ) : title } ) );
		main.appendChild( tabs( title, action ) );
		if ( action === 'edit' ) {
			main.appendChild( editForm( title, rev.text ) );
		} else if ( action === 've' ) {
			main.appendChild( veSurface( rev ) );
		} else {
			main.appendChild( el( 'p', { class: 'sim-tagline', text: plain( L.tagline ) } ) );
			if ( extra.saved ) {
				main.appendChild( el( 'div', { class: 'sim-postedit', role: 'status', text: plain( L[ 'postedit-confirmation-saved' ] ) } ) );
			}
			main.appendChild( el( 'div', { id: 'mw-content-text', class: 'sim-content mw-body-content', html: rev.html } ) );
			const cats = catlinks( rev.categories );
			if ( cats ) {
				main.appendChild( cats );
			}
		}
		root.appendChild( header() );
		root.appendChild( el( 'div', { class: 'sim-page' }, [ guideBox(), main ] ) );

		// A fresh mw for this page load, configured like MediaWiki does for this page.
		const mw = createFakeMw( {
			config: {
				wgAction: action === 've' ? 'view' : action, wgPageName: title.replace( / /g, '_' ), wgTitle: title,
				wgNamespaceNumber: /^[A-Za-z]+:/.test( title ) ? 4 : 0,
				wgCategories: rev.categories.map( ( c ) => c.replace( /_/g, ' ' ) ), wgIsProbablyEditable: true,
				wgCurRevisionId: rev.revid, wgRevisionId: rev.revid, wgContentLanguage: o.wiki, wgUserLanguage: o.wiki,
				wgFormattedNamespaces: ns, wgScriptPath: '/w'
			},
			params
		} );
		mw.notify = notify;
		const api = createFakeApi( ( p ) => ( o.api && o.api( p, sim ) ) || defaultApi( p ) );
		const env = {
			mw, $: createFakeJquery( document ), document, api,
			foreignApi: () => createFakeApi( ( p ) => ( o.foreign ? o.foreign( p ) : { reject: { code: 'http' } } ) )
		};
		sim.mw = mw;
		( o.gadgets || [] ).forEach( ( attach ) => attach( env ) );
		const cactions = root.querySelector( '#p-cactions' );
		( mw.ptafPortletLinks || [] ).forEach( ( l ) => {
			cactions.appendChild( el( 'li', {}, [ el( 'a', { id: l.id, href: l.href, title: l.tooltip || '', text: l.text } ) ] ) );
		} );
		if ( action === 've' ) {
			sim.editCheck = o.editCheck ? attachEditCheck( {
				surface: root.querySelector( '#sim-ve-surface' ),
				gutter: root.querySelector( '.sim-ec-gutter' ),
				rulePage: o.editCheck,
				labels: L,
				onChange: ( n ) => {
					sim.state.cards = n;
					sim.refreshGuide();
				}
			} ) : null;
			sim.veOriginal = new Map( Array.from( root.querySelectorAll( '#sim-ve-surface p, #sim-ve-surface li' ) ).map( ( b ) => [ b, b.textContent ] ) );
			// VisualEditor fires this once the editor is ready (gadgets listen to it).
			mw.hook( 've.activationComplete' ).fire();
		}
		if ( extra.saved ) {
			// Both editors fire this after a save (VisualEditor: DesktopArticleTarget.js, fireHook( 'saved' )).
			mw.hook( 'postEdit' ).fire( { savedTo: rev.revid } );
		}
		if ( extra.hash ) {
			const target = root.querySelector( '#' + CSS.escape( extra.hash ) );
			if ( target ) {
				target.scrollIntoView();
			}
		}
		if ( o.onLoad ) {
			o.onLoad( sim, sim.state );
		}
		sim.refreshGuide();
	};

	/** Type text at the end of the first paragraph of the visual editor (guide helper). */
	sim.typeInVisualEditor = function ( text, nth ) {
		const ps = Array.from( root.querySelectorAll( '#sim-ve-surface p' ) ).filter( ( p ) => p.textContent.trim().length > 40 );
		const p = ps[ nth || 0 ];
		const last = p.lastChild && p.lastChild.nodeType === 3 ? p.lastChild : p.appendChild( document.createTextNode( '' ) );
		last.nodeValue = last.nodeValue.replace( /\s*$/, '' ) + ' ' + text;
		p.scrollIntoView( { block: 'center' } );
		root.querySelector( '#sim-ve-surface' ).dispatchEvent( new Event( 'input', { bubbles: true } ) );
	};

	function showDiff() {
		const area = root.querySelector( '#sim-diff-area' );
		const before = current( sim.state.title ).text;
		const after = root.querySelector( '#wpTextbox1' ).value;
		area.textContent = '';
		const rows = lineDiff( before, after );
		if ( !rows.length ) {
			area.appendChild( el( 'p', { class: 'sim-preview-note', text: plain( L[ 'diff-empty' ] ) } ) );
		} else {
			const table = el( 'table', { class: 'sim-diff', 'aria-label': plain( L.showdiff ) } );
			table.appendChild( el( 'tr', {}, [ el( 'th', { text: plain( L.currentrev ) } ), el( 'th', { text: plain( L.yourtext ) } ) ] ) );
			rows.forEach( ( r ) => {
				if ( r.header ) {
					table.appendChild( el( 'tr', {}, [ el( 'td', { class: 'ln', text: plain( L.lineno ).replace( '$1', r.left ) } ), el( 'td', { class: 'ln', text: plain( L.lineno ).replace( '$1', r.right ) } ) ] ) );
					return;
				}
				table.appendChild( el( 'tr', {}, [ el( 'td', { class: r.leftClass }, r.leftParts ), el( 'td', { class: r.rightClass }, r.rightParts ) ] ) );
			} );
			area.appendChild( table );
		}
		sim.state.diffShown = true;
		sim.refreshGuide();
		area.scrollIntoView( { block: 'nearest' } );
	}

	function showPreview() {
		const area = root.querySelector( '#sim-diff-area' );
		const out = o.render( sim.state.title, root.querySelector( '#wpTextbox1' ).value );
		area.textContent = '';
		area.appendChild( el( 'p', { class: 'sim-preview-note', text: 'Preview: your changes have not been saved yet.' } ) );
		area.appendChild( el( 'div', { class: 'sim-content', html: out.html } ) );
		const cats = catlinks( out.categories );
		if ( cats ) {
			area.appendChild( cats );
		}
	}

	function save( title, text, summary, html ) {
		const prev = current( title );
		if ( text === prev.text && !html ) {
			sim.open( title, 'view' );
			return;
		}
		const out = o.render( title, text );
		page( title ).revisions.push( {
			revid: prev.revid + 1, parentid: prev.revid, text, comment: summary,
			html: html || out.html, categories: out.categories
		} );
		sim.open( title, 'view', {}, { saved: true } );
	}

	/**
	 * Turn visual-editor changes into wikitext: each changed paragraph's changed span is found
	 * in the wikitext (anchored on the unchanged text just before it) and replaced. Enough for
	 * typing and word replacements in plain text, which is what the flows do.
	 */
	function veToWikitext( text ) {
		let out = text;
		let unmapped = 0;
		sim.veOriginal.forEach( ( before, block ) => {
			const now = block.textContent;
			if ( now === before ) {
				return;
			}
			const sp = changedSpan( before, now );
			const oldMid = before.slice( sp.start, sp.oldEnd );
			const newMid = now.slice( sp.start, sp.newEnd );
			const anchor = before.slice( Math.max( 0, sp.start - 24 ), sp.start );
			const at = out.indexOf( anchor + oldMid );
			if ( anchor && at !== -1 ) {
				out = out.slice( 0, at + anchor.length ) + newMid + out.slice( at + anchor.length + oldMid.length );
			} else {
				unmapped++;
			}
		} );
		return { text: out, unmapped };
	}

	function veSaveDialog() {
		const title = sim.state.title;
		const overlay = el( 'div', { class: 'sim-dialog-overlay' }, [
			el( 'div', { class: 'sim-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': plain( L[ 'visualeditor-savedialog-title-save' ] ) }, [
				el( 'div', { class: 'sim-dialog-head' }, [
					el( 'button', { type: 'button', class: 'cdx-button', id: 'sim-ve-resume', text: plain( L[ 'visualeditor-savedialog-label-resume-editing' ] ) } ),
					el( 'b', { text: plain( L[ 'visualeditor-savedialog-title-save' ] ) } ),
					el( 'button', { type: 'button', class: 'cdx-button cdx-button--action-progressive cdx-button--weight-primary', id: 'sim-ve-confirm', text: plain( L[ 'visualeditor-savedialog-label-publish-short' ] ) } )
				] ),
				el( 'textarea', { id: 'sim-ve-summary', rows: '3', placeholder: plain( L[ 'visualeditor-editsummary' ] ), 'aria-label': plain( L[ 'visualeditor-editsummary' ] ) } ),
				el( 'p', { class: 'sim-licence', text: 'CC BY-SA 4.0. Prototype: nothing is sent to Wikipedia.' } )
			] )
		] );
		root.querySelector( '.sim-main' ).appendChild( overlay );
		overlay.querySelector( '#sim-ve-summary' ).focus();
		overlay.querySelector( '#sim-ve-resume' ).addEventListener( 'click', () => overlay.remove() );
		overlay.querySelector( '#sim-ve-confirm' ).addEventListener( 'click', () => {
			const mapped = veToWikitext( current( title ).text );
			const surface = root.querySelector( '#sim-ve-surface' ).cloneNode( true );
			sim.data.lastVeUnmapped = mapped.unmapped;
			// The saved page shows what the editor showed (for typed text and word fixes the
			// parser gives the same); the wikitext is kept for later source edits and diffs.
			save( title, mapped.text, overlay.querySelector( '#sim-ve-summary' ).value, surface.innerHTML );
		} );
	}

	root.addEventListener( 'click', ( e ) => {
		const btn = e.target.closest( 'button' );
		if ( btn && btn.id === 'wpDiff' ) {
			showDiff();
			return;
		}
		if ( btn && btn.id === 'wpPreview' ) {
			showPreview();
			return;
		}
		if ( btn && btn.id === 'wpSave' ) {
			save( sim.state.title, root.querySelector( '#wpTextbox1' ).value, root.querySelector( '#wpSummary' ).value );
			return;
		}
		if ( btn && btn.id === 'sim-ve-publish' ) {
			veSaveDialog();
			return;
		}
		const a = e.target.closest( 'a' );
		if ( !a || root.querySelector( '#sim-ve-surface' ) && root.querySelector( '#sim-ve-surface' ).contains( a ) ) {
			if ( a ) {
				e.preventDefault();
			}
			return;
		}
		const href = a.getAttribute( 'href' ) || '';
		const m = href.match( /^\/wiki\/([^?#]+)(?:\?([^#]*))?(?:#(.*))?/ );
		if ( m ) {
			e.preventDefault();
			const title = decodeURIComponent( m[ 1 ] ).replace( /_/g, ' ' );
			const params = Object.fromEntries( new URLSearchParams( m[ 2 ] || '' ) );
			const action = params.veaction ? 've' : ( params.action || 'view' );
			delete params.action;
			delete params.veaction;
			if ( page( title ) ) {
				sim.open( title, action, params, { hash: m[ 3 ] && decodeURIComponent( m[ 3 ] ) } );
			}
		} else if ( href === '#' || href.indexOf( '/w/' ) === 0 ) {
			e.preventDefault();
		}
	} );

	root.className = 'sim';
	return sim;
}
