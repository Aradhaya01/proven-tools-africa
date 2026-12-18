/**
 * D · Fix-it notes. Not a gadget: three pages that are broken today on three wikis, the
 * note we hand to the person who can fix each, and the page after the fix.
 * The "browser console" strip shows what any visitor's browser logs on the real page today
 * (copied from the live load.php responses recorded in docs/fix-it-notes/*.md).
 */
import { createSim, el } from '../sim/wiki-sim.js';
import labelsHa from '../fixtures/labels-ha.json';
import labelsSo from '../fixtures/labels-so.json';
import labelsDag from '../fixtures/labels-dag.json';
import d1 from '../fixtures/d1-ha.json';
import d2 from '../fixtures/d2-so.json';
import d3 from '../fixtures/d3-dag.json';
import fixedCommonJs from '../../docs/fix-it-notes/files/ha-common.fixed.js?raw';

const D1_TITLE = 'Wikipedia:Edit Miliyan 1!';
// Shown in the milestone page's counter after the fix (the prototype's stand-in for the live API answer).
const D1_LIVE_EDITS = 1003911;

const SO_ERRORS = [
	[ 'Twinkle', 'Gadget-twinklewelcome.js', 'Unexpected \\ on line 45' ],
	[ 'Twinkle', 'Gadget-twinklespeedy.js', 'Unexpected: назначен on line 671' ],
	[ 'Twinkle', 'Gadget-twinkletag.js', 'Unexpected: - on line 816' ],
	[ 'morebits', 'Gadget-morebits.js', 'Unexpected: else on line 3861' ],
	[ 'Navigation_popups', 'Gadget-popups.js', 'Unterminated string on line 3582' ],
	[ 'ImageAnnotator', 'Gadget-ImageAnnotator.js', 'Unexpected: - on line 1344' ],
	[ 'ProveIt-classic', 'Gadget-ProveIt-classic.js', 'Unexpected: "Bogagga" on line 131' ],
	[ 'MenuTabsToggle', 'Gadget-MenuTabsToggle.js', 'Unterminated string on line 50' ],
	[ 'XFDcloser-core', 'Gadget-XFDcloser-core.js', 'Unexpected: } on line 21' ],
	[ 'XFDcloser-core-beta', 'Gadget-XFDcloser-core-beta.js', 'Unexpected: } on line 21' ],
	[ 'Calculator', 'Gadget-calculator.js', 'Unexpected ] on line 1582' ],
	[ 'libSettings', 'Gadget-libSettings.js', 'Unexpected: : on line 2' ]
];

function consoleStrip( lines ) {
	return el( 'div', { class: 'sim-console', role: 'log', 'aria-label': 'Browser console (what the visitor\'s browser logs)' }, [
		el( 'b', { text: 'Browser console — what every visitor\'s browser logs on this page' } )
	].concat( lines.map( ( l ) => el( 'div', { class: l[ 0 ], text: l[ 1 ] } ) ) ) );
}

function noteCard( o ) {
	return el( 'aside', { class: 'sim-note', 'aria-label': 'Fix-it note' }, [
		el( 'b', { text: 'Fix-it note (our part) — ' + o.title } ),
		el( 'ul', {}, o.rows.map( ( r ) => el( 'li', {}, [ el( 'b', { text: r[ 0 ] + ': ' } ), r[ 1 ] ] ) ) ),
		o.button ? el( 'button', { type: 'button', class: 'cdx-button cdx-button--action-progressive cdx-button--weight-primary', text: o.button.label, onclick: o.button.run } ) : null
	] );
}

/** Runs the real fixed MediaWiki:Common.js against the page, with a stand-in for the API. */
function runFixedCommonJs( doc ) {
	const mw = {
		loader: { using: () => ( { done: ( fn ) => fn() } ), load: () => {} },
		util: { getParamValue: () => null, wikiScript: () => '/w/api.php' },
		config: { get: ( k ) => ( { wgScriptPath: '/w' } )[ k ] },
		notify: () => {}
	};
	const fakeFetch = () => Promise.resolve( { ok: true, json: () => Promise.resolve( { query: { statistics: { edits: D1_LIVE_EDITS } } } ) } );
	const shim = Object.create( doc );
	shim.getElementById = ( id ) => doc.querySelector( '#' + CSS.escape( id ) );
	// eslint-disable-next-line no-new-func
	new Function( 'mw', 'fetch', 'document', fixedCommonJs )( mw, fakeFetch, shim );
}

function d1Flow() {
	const root = document.createElement( 'div' );
	let fixed = false;
	const sim = createSim( root, {
		wiki: 'ha',
		labels: labelsHa,
		pages: { [ D1_TITLE ]: { revisions: [ { revid: d1.milestone.revid, text: '', html: d1.milestone.html, categories: d1.milestone.categories } ] } },
		render: () => d1.milestone,
		onLoad: ( s ) => {
			const main = root.querySelector( '.sim-main' );
			main.prepend( noteCard( {
				title: 'Hausa Wikipedia, MediaWiki:Common.js',
				rows: [
					[ 'Problem', 'since 18 Nov 2026 none of the site-wide JavaScript runs for anyone: one line uses "?." (newer JavaScript), and MediaWiki rejects the whole file. The live counter on this page is frozen.' ],
					[ 'Fix', 'one line: data?.query?.statistics?.edits → data && data.query && data.query.statistics && data.query.statistics.edits (file: docs/fix-it-notes/files/ha-common.fixed.js, checked with our ES2019 check).' ],
					[ 'Who', 'an interface administrator on Hausa Wikipedia (about 5 minutes).' ],
					[ 'Test first', 'put the fixed lines in your own User:<name>/common.js, open this page, and check the number changes and the browser console shows no error (?withJS= cannot test this: see the note).' ],
					[ 'Other option', 'if the counter is no longer wanted, restore revision 732471 (also passes the check). Either way the site script runs again.' ],
					[ 'Rollback', 'revert to revision 987931 from the page history.' ],
					[ 'Where we post', 'Hausa Wikipedia village pump (the user posts; draft in docs/fix-it-notes/ha-common-js.md).' ]
				],
				button: fixed ? null : { label: 'Apply the fix (prototype: runs the fixed Common.js)', run: () => {
					fixed = true;
					s.open( D1_TITLE, 'view' );
				} }
			} ) );
			main.appendChild( consoleStrip( fixed ?
				[ [ 'ok', 'load.php?modules=site — loaded, no errors. The counter now updates from the live edit count.' ] ] :
				[ [ 'err', 'Parse error: Unexpected: . on line 37 in MediaWiki:Common.js' ] ] ) );
			if ( fixed ) {
				runFixedCommonJs( document );
			}
		}
	} );
	setTimeout( () => sim.open( D1_TITLE, 'view' ), 0 );
	return root;
}

function d2Flow() {
	const root = document.createElement( 'div' );
	let fixed = false;
	const sim = createSim( root, {
		wiki: 'so',
		labels: labelsSo,
		pages: { [ d2.title ]: { revisions: [ { revid: d2.revid, text: '', html: d2.html, categories: [] } ] } },
		render: () => d2,
		onLoad: ( s ) => {
			const main = root.querySelector( '.sim-main' );
			main.prepend( noteCard( {
				title: 'Somali Wikipedia, 10 gadgets (12 pages)',
				rows: [
					[ 'Problem', 'the program code of these gadgets was machine-translated along with the messages (for example "||" became "\\vert{}\\vert{}"), so they fail to load for everyone who turned them on, including the Calculator, which is on by default.' ],
					[ 'Fix', 'restore each page from its upstream copy (English Wikipedia, Commons or mediawiki.org) at the revision listed in the note; each upstream copy passes our ES2019 check. Translate only the message strings afterwards.' ],
					[ 'Who', 'an interface administrator on Somali Wikipedia.' ],
					[ 'Rollback', 'each page\'s current revision id is in the note (for example Gadget-popups.js 310904).' ],
					[ 'Where we post', 'Somali Wikipedia village pump (the user posts; draft in docs/fix-it-notes/so-gadgets.md).' ]
				],
				button: fixed ? null : { label: 'Show the page after the pages are restored', run: () => {
					fixed = true;
					s.open( d2.title, 'view' );
				} }
			} ) );
			main.appendChild( consoleStrip( fixed ?
				[ [ 'ok', 'load.php?modules=ext.gadget.* — all gadgets loaded, no errors.' ] ] :
				SO_ERRORS.map( ( e ) => [ 'err', 'Parse error: ' + e[ 2 ] + ' in MediaWiki:' + e[ 1 ] + '  (gadget ' + e[ 0 ] + ')' ] ) ) );
		}
	} );
	setTimeout( () => sim.open( d2.title, 'view' ), 0 );
	return root;
}

function d3Flow() {
	const root = document.createElement( 'div' );
	let fixed = false;
	const sim = createSim( root, {
		wiki: 'dag',
		labels: labelsDag,
		pages: { [ d3.title ]: { revisions: [ { revid: d3.revid, text: '', html: d3.before.html, categories: d3.before.categories } ] } },
		render: () => d3.before,
		onLoad: ( s ) => {
			const main = root.querySelector( '.sim-main' );
			if ( fixed ) {
				root.querySelector( '#mw-content-text' ).innerHTML = d3.after.html;
			}
			main.prepend( noteCard( {
				title: 'Dagbani Wikipedia, Module:Portal',
				rows: [
					[ 'Problem', 'articles show the red "Lua bi niŋ dede" error: Module:Portal asks for a "Portal" namespace this wiki does not have.' ],
					[ 'Fix', 'an 8-line guard in Module:Portal (docs/fix-it-notes/files/Portal.diff). The page after the fix is simulated: the Lua line removed from today\'s real page.' ],
					[ 'Who', 'any logged-in editor (the module is not protected).' ],
					[ 'Test first', 'Module:Portal → edit → "Preview page with this template" on an affected article, without saving.' ],
					[ 'Rollback', 'revert Module:Portal to its current revision.' ],
					[ 'Where we post', 'Dagbani Wikipedia community page (the user posts; draft in docs/fix-it-notes/dag-portal.md).' ]
				],
				button: fixed ? null : { label: 'Show the page after the fix (simulated)', run: () => {
					fixed = true;
					s.open( d3.title, 'view' );
				} }
			} ) );
		}
	} );
	setTimeout( () => sim.open( d3.title, 'view' ), 0 );
	return root;
}

export default {
	title: 'Flows/D Fix-it notes',
	parameters: {
		docs: { description: { component: 'Not a gadget. Pages broken today on three wikis; we write the exact fix, the test and the rollback, and hand it to the person who has the right to apply it. We do not edit any wiki. Real pages from each wiki; real console errors from the live site.' } }
	}
};

export const D1Hausa = { name: 'D1 · Hausa · site JavaScript stopped (Common.js)', render: d1Flow };
export const D2Somali = { name: 'D2 · Somali · 10 gadgets broken by translation', render: d2Flow };
export const D3Dagbani = { name: 'D3 · Dagbani · Lua error on articles', render: d3Flow };
