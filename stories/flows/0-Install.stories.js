/**
 * 0 · How the tools get onto each wiki and into its interface.
 * Step 1 is the interface administrator's work (pages the build writes to wiki/). Step 2 is
 * what any editor does: Preferences → Gadgets → tick → the tool shows on the wiki's own pages.
 * Until the community agrees to switch a gadget on for everyone, editors opt in like this.
 */
import { createSim, el } from '../sim/wiki-sim.js';
import { referenceRescue, citationAlert, hookedLetters, hookedListApi, HOOKED_LIST } from '../sim/gadgets.js';
import labelsHa from '../fixtures/labels-ha.json';
import labelsYo from '../fixtures/labels-yo.json';
import labelsIg from '../fixtures/labels-ig.json';
import aYo from '../fixtures/a-ituen-basi.json';
import yoMeta from '../../src/reference-rescue/fixtures/yo-ituen-basi/meta.json';
import yoPage from '../../src/reference-rescue/fixtures/yo-ituen-basi/page.wikitext?raw';
import cIg from '../fixtures/c-ig.json';
import fb from '../fixtures/b-first-bank.json';

const PREFS = 'Special:Preferences';
// Description pages the admin creates (MediaWiki:Gadget-<name>); English until translated.
const GADGETS = {
	refrescue: { attach: referenceRescue, label: 'Reference Rescue: copy missing reference text from the article this page was translated from' },
	hookedletters: { attach: hookedLetters, label: 'Hooked Letters: in the source editor, find words that may need ɓ, ɗ or ƙ' },
	citealert: { attach: citationAlert, label: 'Citation Alert: after you save, tell you if your edit added a citation error' }
};

const CASES = {
	ha: {
		labels: labelsHa, wikiName: 'Hausa Wikipedia', names: [ 'refrescue', 'hookedletters', 'citealert' ],
		article: { title: fb.title, rev: { revid: fb.before.revid, text: fb.wikitext, html: fb.before.html, categories: fb.before.categories } },
		then: 'Open the article\'s source editor: "Check letters" is next to the buttons. In the visual editor the Edit Check cards need no gadget: they come from the word-list page (step 1, last line).',
		admin: [ 'Hooked Letters word list, any sysop, only after review: MediaWiki:Editcheck-config-textmatch-hausa-hooked.json (and MediaWiki:Editcheck-config.json).' ]
	},
	yo: {
		labels: labelsYo, wikiName: 'Yoruba Wikipedia', names: [ 'refrescue', 'citealert' ],
		article: { title: aYo.title, rev: { revid: yoMeta.revid, text: yoPage, html: aYo.before.html, categories: aYo.before.categories, comment: yoMeta.firstRevision.comment, tags: yoMeta.firstRevision.tags } },
		then: 'This article has a missing reference: Reference Rescue\'s notice is now at the top, and "Fix missing references" is in the tools menu.',
		admin: []
	},
	ig: {
		labels: labelsIg, wikiName: 'Igbo Wikipedia', names: [ 'citealert' ],
		article: { title: cIg.title, rev: { revid: cIg.before.revid, text: cIg.wikitext, html: cIg.before.html, categories: cIg.before.categories } },
		then: 'Nothing shows while reading: Citation Alert speaks only right after you save an edit that adds a citation error (see flow C).',
		admin: [
			'Igbo Wikipedia has no interface administrator today: the install is requested from global interface editors on Meta, after local agreement.',
			'Reference Rescue is not offered here: IgboRefBot already fixes missing references on this wiki.'
		]
	}
};

function flow( wiki ) {
	const c = CASES[ wiki ];
	const L = c.labels;
	const on = new Set();
	const root = document.createElement( 'div' );
	const gadgets = [];
	const prefsHtml = () => '<p>' + 'Prototype of the Gadgets tab. On the real wiki this is ' + PREFS + ' → ' + L[ 'prefs-gadgets' ] + '.</p>';
	const sim = createSim( root, {
		wiki,
		labels: L,
		pages: {
			[ c.article.title ]: { revisions: [ c.article.rev ] },
			[ PREFS ]: { revisions: [ { revid: 1, text: '', html: prefsHtml(), categories: [] } ] }
		},
		gadgets,
		api: hookedListApi,
		editCheck: wiki === 'ha' ? HOOKED_LIST : null,
		render: () => c.article.rev,
		guide: {
			title: 'Getting the tools onto ' + c.wikiName,
			steps: [
				{ text: 'Step 1 (once, by an interface administrator): the pages listed in the box below are created on the wiki. Nothing changes for anyone yet.' },
				{ text: 'Step 2 (each editor, until the community switches it on for everyone): open ' + L.preferences + ' → ' + L[ 'prefs-gadgets' ] + ', tick the tool and save.', action: { label: 'Open ' + L.preferences, run: ( s ) => s.open( PREFS, 'view' ) } },
				{ text: 'Tick the tools and save. Then go back to the article.' },
				{ text: 'Back on the article with the tools on. ' + c.then }
			],
			step: ( s ) => {
				if ( s.title === PREFS ) {
					return 2;
				}
				// Step 1 is the admin box shown on the page; the editor starts at step 2.
				return on.size ? 3 : 1;
			}
		},
		onLoad: ( s, state ) => {
			const main = root.querySelector( '.sim-main' );
			if ( state.title === PREFS ) {
				root.querySelector( '.sim-title' ).textContent = L.preferences;
				const form = el( 'fieldset', { class: 'sim-prefs' }, [ el( 'legend', { text: L[ 'prefs-gadgets' ] + ' — Proven tools' } ) ].concat(
					c.names.map( ( n ) => el( 'label', {}, [
						el( 'input', Object.assign( { type: 'checkbox', value: n }, on.has( n ) ? { checked: 'checked' } : {} ) ),
						' ' + GADGETS[ n ].label
					] ) ) ) );
				form.appendChild( el( 'button', { type: 'button', class: 'cdx-button cdx-button--action-progressive cdx-button--weight-primary', text: 'Save', onclick: () => {
					on.clear();
					gadgets.length = 0;
					form.querySelectorAll( 'input:checked' ).forEach( ( i ) => {
						on.add( i.value );
						gadgets.push( GADGETS[ i.value ].attach );
					} );
					s.open( c.article.title, 'view' );
				} } ) );
				root.querySelector( '#mw-content-text' ).appendChild( form );
				return;
			}
			if ( !on.size ) {
				main.prepend( el( 'aside', { class: 'sim-note', 'aria-label': 'Admin install steps' }, [
					el( 'b', { text: 'Step 1 — the interface administrator creates these pages on ' + c.wikiName + ' (all written by "pnpm build-wiki" into wiki/)' } ),
					el( 'ul', {}, [
						el( 'li', { text: 'One page per file in wiki/gadgets/ for: ' + c.names.join( ', ' ) + ' (for example MediaWiki:Gadget-' + c.names[ 0 ] + '.js).' } ),
						el( 'li', { text: 'One short description page per tool: MediaWiki:Gadget-' + c.names.join( ', MediaWiki:Gadget-' ) + '.' } ),
						el( 'li', { text: 'The lines from wiki/Gadgets-definition-' + wiki + '.txt added to MediaWiki:Gadgets-definition.' } )
					].concat( c.admin.map( ( t ) => el( 'li', { text: t } ) ) ).concat( [
						el( 'li', { text: 'Rollback: remove those lines from MediaWiki:Gadgets-definition; the tool stops for everyone at once.' } )
					] ) )
				] ) );
			}
		}
	} );
	setTimeout( () => sim.open( c.article.title, 'view' ), 0 );
	return root;
}

export default {
	title: 'Flows/0 Getting the tools onto each wiki',
	parameters: {
		docs: { description: { component: 'How each tool is added and where it then appears in the wiki\'s own interface. Hausa: A, B, C. Yoruba: A, C. Igbo: C. D is not installed: it is a set of notes for each wiki\'s admins.' } }
	}
};

export const Igbo = { name: 'Igbo · C', render: () => flow( 'ig' ) };
export const Hausa = { name: 'Hausa · A + B + C', render: () => flow( 'ha' ) };
export const Yoruba = { name: 'Yoruba · A + C', render: () => flow( 'yo' ) };
