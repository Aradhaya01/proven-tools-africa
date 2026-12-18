import { createSim } from '../sim/wiki-sim.js';
import { INSTALLED, HOOKED_LIST, hookedListApi } from '../sim/gadgets.js';
import { load } from '../gadget-loader.js';
import L from '../fixtures/labels-ha.json';
import fb from '../fixtures/b-first-bank.json';

const core = load( '../src/hooked-letters/hookedletters-core.js' );
const RULES = core.readRules( HOOKED_LIST );

/**
 * The saved page after a source-editor edit: the real rendered article with each word the
 * editor replaced changed in the text (categories do not change for a spelling fix).
 */
function renderWithReplacements( text ) {
	const count = ( t ) => {
		const c = {};
		core.findMatches( t, RULES ).forEach( ( m ) => m.occurrences.forEach( ( o ) => {
			c[ o.text ] = ( c[ o.text ] || { n: 0, to: o.replacement } );
			c[ o.text ].n++;
		} ) );
		return c;
	};
	const before = count( fb.wikitext );
	const after = count( text );
	const tpl = document.createElement( 'template' );
	tpl.innerHTML = fb.before.html;
	Object.keys( before ).forEach( ( word ) => {
		let todo = before[ word ].n - ( after[ word ] ? after[ word ].n : 0 );
		const re = new RegExp( '(?<![\\p{L}\\p{M}])' + word + '(?![\\p{L}\\p{M}])', 'u' );
		const walker = document.createTreeWalker( tpl.content, NodeFilter.SHOW_TEXT );
		let n;
		while ( todo > 0 && ( n = walker.nextNode() ) ) {
			while ( todo > 0 && re.test( n.nodeValue ) ) {
				n.nodeValue = n.nodeValue.replace( re, before[ word ].to );
				todo--;
			}
		}
	} );
	return { html: tpl.innerHTML, categories: fb.before.categories };
}

function flow( start ) {
	const root = document.createElement( 'div' );
	const sim = createSim( root, {
		wiki: 'ha',
		labels: L,
		pages: { [ fb.title ]: { revisions: [ { revid: fb.before.revid, text: fb.wikitext, html: fb.before.html, categories: fb.before.categories, comment: '' } ] } },
		gadgets: INSTALLED.ha,
		api: hookedListApi,
		editCheck: HOOKED_LIST,
		render: ( t, text ) => renderWithReplacements( text ),
		guide: {
			title: 'Hooked Letters on Hausa Wikipedia (real article "' + fb.title + '")',
			steps: [
				{ text: 'The problem: Hausa needs ɓ ɗ ƙ, but most keyboards do not have them, so people type "alaka" instead of "alaƙa" (this very article has "alaka" and "kananan"). Most editors use the visual editor: click "' + L[ 'vector-view-edit' ] + '".' },
				{
					text: 'Visual editor. Type a word from the list, for example "alaka", anywhere in the text (Edit Check only checks what you type). A card appears on the right: Wikipedia\'s own Edit Check, reading our word list.',
					action: { label: 'Type "alaka" for me', run: ( s ) => s.typeInVisualEditor( 'alaka' ) }
				},
				{ text: 'The card asks "' + L[ 'editcheck-textmatch-replace' ].replace( '$1', 'alaka' ).replace( '$2', 'alaƙa' ) + '". Click "' + L[ 'editcheck-dialog-action-replace' ] + '" to fix it, or "' + L[ 'editcheck-action-dismiss' ] + '" if the word is right here (a name, a quotation). Then click "' + L.publishchanges + '…".' },
				{ text: 'Saved with the corrected spelling. Nothing to install for editors: once a Hausa sysop creates the word-list page, every editor gets these cards.' },
				{ text: 'Source editor ("' + L[ 'visualeditor-ca-editsource' ] + '"): Edit Check does not run here, so our panel covers it. Click "Check letters" next to "' + L.showdiff + '", then "Replace this one" for each word you agree with, then "' + L.showdiff + '" and "' + L.publishchanges + '".' }
			],
			step: ( s ) => {
				if ( s.action === 'edit' ) {
					return 4;
				}
				if ( s.action === 've' ) {
					return s.cards ? 2 : 1;
				}
				return s.saved ? 3 : 0;
			}
		}
	} );
	setTimeout( () => sim.open( fb.title, start || 'view' ), 0 );
	return root;
}

export default {
	title: 'Flows/B Hooked Letters',
	parameters: {
		docs: { description: { component: 'Where it lives: Hausa Wikipedia only. (1) A word-list page any Hausa sysop creates (MediaWiki:Editcheck-config-textmatch-hausa-hooked.json); Wikipedia\'s built-in Edit Check reads it and shows cards in the visual editor. (2) A gadget panel for the source editor, where Edit Check does not run. The list shown is the generated DEMO list, not yet reviewed by Hausa speakers. The Edit Check card is imitated from VisualEditor\'s code with Hausa Wikipedia\'s real Hausa labels.' } }
	}
};

export const VisualEditor = { name: 'Hausa · visual editor with Edit Check (end to end)', render: () => flow( 'view' ) };
export const SourceEditor = { name: 'Hausa · source editor panel (end to end)', render: () => flow( 'edit' ) };
