import { createSim } from '../sim/wiki-sim.js';
import { INSTALLED, hookedListApi } from '../sim/gadgets.js';
import { markdownToHtml } from '../sim/markdown.js';
import helpMd from '../../docs/help/citation-errors.md?raw';
import labelsHa from '../fixtures/labels-ha.json';
import labelsIg from '../fixtures/labels-ig.json';
import labelsYo from '../fixtures/labels-yo.json';
import cHa from '../fixtures/c-ha.json';
import cIg from '../fixtures/c-ig.json';
import cYo from '../fixtures/c-yo.json';

const CASES = {
	ha: { labels: labelsHa, c: cHa, wikiName: 'Hausa Wikipedia' },
	ig: { labels: labelsIg, c: cIg, wikiName: 'Igbo Wikipedia' },
	yo: { labels: labelsYo, c: cYo, wikiName: 'Yoruba Wikipedia' }
};
const HELP = 'Project:Citation Alert';

function flow( wiki ) {
	const { labels: L, c, wikiName } = CASES[ wiki ];
	const root = document.createElement( 'div' );
	const box = () => root.querySelector( '#wpTextbox1' );
	const sim = createSim( root, {
		wiki,
		labels: L,
		pages: {
			[ c.title ]: { revisions: [ { revid: c.before.revid, text: c.wikitext, html: c.before.html, categories: c.before.categories, comment: '' } ] },
			[ HELP ]: { revisions: [ { revid: 1, text: helpMd, html: '<p><i>English draft of the help page, to be translated by speakers and created under a name the community chooses.</i></p>' + markdownToHtml( helpMd ), categories: [] } ] }
		},
		gadgets: INSTALLED[ wiki ],
		api: hookedListApi,
		render: ( t, text ) => {
			if ( text === c.withCitation.text ) {
				return c.withCitation;
			}
			if ( text === c.fixed.text ) {
				return c.fixed;
			}
			return text.indexOf( '12th Jan 2020' ) !== -1 ? c.withCitation : c.before;
		},
		guide: {
			title: 'Citation Alert on ' + wikiName + ' (real article "' + c.title + '")',
			steps: [
				{ text: 'Open the source editor: click "' + L[ 'visualeditor-ca-editsource' ] + '". (Citation Alert also works after a visual-editor save: both editors fire the same "saved" signal.)' },
				{
					text: 'Add a citation whose date is written "12th Jan 2020" (a form the citation template cannot read), then click "' + L.publishchanges + '".',
					action: { label: 'Add the citation for me', run: () => {
						box().value = c.withCitation.text;
						box().scrollTop = box().scrollHeight;
					} }
				},
				{ text: 'Saved. Right away, only you see the yellow box: your edit added "CS1 errors: dates". ' + wikiName + '\'s parser also shows the red message in the reference list. Click "How to fix".' },
				{
					text: 'The help section for dates. Go back to the article\'s source editor and fix the date.',
					action: { label: 'Back to the article\'s source editor', run: ( s ) => s.open( c.title, 'edit' ) }
				},
				{
					text: 'Change "12th Jan 2020" to "12 January 2020" and publish.',
					action: { label: 'Fix the date for me', run: () => {
						box().value = box().value.replace( c.citation, c.goodCitation );
					} }
				},
				{ text: 'Saved. The red message and the error category are gone, and Citation Alert stays quiet: this edit added no error.' }
			],
			step: ( s, simRef ) => {
				const revs = simRef.o.pages[ c.title ].revisions.length;
				if ( s.title === HELP ) {
					return 3;
				}
				if ( s.action === 'edit' ) {
					return revs === 1 ? 1 : 4;
				}
				if ( revs === 1 ) {
					return 0;
				}
				return revs === 2 ? 2 : 5;
			}
		}
	} );
	setTimeout( () => sim.open( c.title, 'view' ), 0 );
	return root;
}

export default {
	title: 'Flows/C Citation Alert',
	parameters: {
		docs: { description: { component: 'Where it lives: a gadget on Hausa, Igbo and Yoruba Wikipedia. It runs right after a save (source or visual editor) and tells only that editor about citation errors their edit added, with a link to the help section. Real articles; the saved pages and their categories are each wiki\'s own parser output. On Igbo it complements the existing work: IgboRefBot and the citation-maintenance tool fix errors later, across the wiki; Citation Alert tells the editor at the moment of saving, so the error is fixed by the person who made it.' } }
	}
};

export const Igbo = { name: 'Igbo · The Nation (Nigeria) (end to end)', render: () => flow( 'ig' ) };
export const Hausa = { name: 'Hausa · First Bank (Nijeriya) (end to end)', render: () => flow( 'ha' ) };
export const Yoruba = { name: 'Yoruba · People\'s Democratic Party (end to end)', render: () => flow( 'yo' ) };
