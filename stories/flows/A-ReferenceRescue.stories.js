import { createSim } from '../sim/wiki-sim.js';
import { INSTALLED } from '../sim/gadgets.js';
import { load } from '../gadget-loader.js';
import labelsHa from '../fixtures/labels-ha.json';
import labelsYo from '../fixtures/labels-yo.json';
import aHa from '../fixtures/a-dabenarti.json';
import aYo from '../fixtures/a-ituen-basi.json';
import haPage from '../../src/reference-rescue/fixtures/ha-dabenarti/page.wikitext?raw';
import haSource from '../../src/reference-rescue/fixtures/ha-dabenarti/source.wikitext?raw';
import haMeta from '../../src/reference-rescue/fixtures/ha-dabenarti/meta.json';
import yoPage from '../../src/reference-rescue/fixtures/yo-ituen-basi/page.wikitext?raw';
import yoSource from '../../src/reference-rescue/fixtures/yo-ituen-basi/source.wikitext?raw';
import yoMeta from '../../src/reference-rescue/fixtures/yo-ituen-basi/meta.json';

const core = load( '../src/reference-rescue/refrescue-core.js' );

const CASES = {
	ha: { labels: labelsHa, fixture: aHa, page: haPage, source: haSource, meta: haMeta, wikiName: 'Hausa Wikipedia' },
	yo: { labels: labelsYo, fixture: aYo, page: yoPage, source: yoSource, meta: yoMeta, wikiName: 'Yoruba Wikipedia' }
};

function flow( wiki, opts ) {
	opts = opts || {};
	const c = CASES[ wiki ];
	const L = c.labels;
	const title = c.fixture.title;
	const rescued = core.rescue( c.page, c.source ).text;
	const current = { revid: c.meta.revid, text: c.page, html: c.fixture.before.html, categories: c.fixture.before.categories, comment: '' };
	const revisions = c.meta.firstRevision.revid === c.meta.revid ?
		[ Object.assign( {}, current, { comment: opts.comment !== undefined ? opts.comment : c.meta.firstRevision.comment, tags: c.meta.firstRevision.tags } ) ] :
		[ { revid: c.meta.firstRevision.revid, comment: opts.comment !== undefined ? opts.comment : c.meta.firstRevision.comment, tags: c.meta.firstRevision.tags, text: c.page, html: '', categories: [] }, current ];
	const root = document.createElement( 'div' );
	const sim = createSim( root, {
		wiki,
		labels: L,
		pages: { [ title ]: { revisions } },
		gadgets: INSTALLED[ wiki ],
		foreign: opts.foreign || ( () => ( { value: { query: { pages: [ { revisions: [ { slots: { main: { content: c.source } } } ] } ] } } } ) ),
		render: ( t, text ) => ( text === rescued ? c.fixture.after : c.fixture.before ),
		guide: {
			title: 'Reference Rescue on ' + c.wikiName + ' (real page "' + title + '")',
			steps: [
				{ text: 'Reading the article. The red "Cite error" means a reference was copied without its text when the page was translated. Reference Rescue adds a short notice at the top (and "Fix missing references" under "' + L.toolbox + '"). Click "Fix missing references".' },
				{ text: 'The source editor ("' + L[ 'visualeditor-ca-editsource' ] + '") opened and Reference Rescue ran: it read the English article this page was translated from, copied the missing text into the box, and filled the summary. Nothing is saved. Click "' + L.showdiff + '" to check.' },
				{ text: 'The diff shows only the reference text being added. Click "' + L.publishchanges + '".' },
				{ text: 'Saved. This is ' + c.wikiName + '\'s own parser rendering the new text: the red error and the "Pages with reference errors" category are gone. Citation Alert (also installed) stays quiet because the edit added no error.' },
				{ text: 'You opened the visual editor ("' + L[ 'vector-view-edit' ] + '"). Reference Rescue needs the source text, so it shows a message with a link to the source editor.' }
			],
			step: ( s ) => {
				if ( s.action === 've' ) {
					return 4;
				}
				if ( s.action === 'edit' ) {
					return s.diffShown ? 2 : 1;
				}
				return s.saved ? 3 : 0;
			}
		}
	} );
	setTimeout( () => sim.open( title, opts.start || 'view', opts.params || {} ), 0 );
	return root;
}

export default {
	title: 'Flows/A Reference Rescue',
	parameters: {
		docs: { description: { component: 'Where it lives: a gadget on Hausa and Yoruba Wikipedia (Igbo already has IgboRefBot). It appears on articles in "Pages with reference errors" and in the source editor. It reads the English source article and never saves for you. Real pages; the saved result is the wiki\'s own parser output.' } }
	}
};

export const Hausa = { name: 'Hausa · Dabenarti (end to end)', render: () => flow( 'ha' ) };
export const Yoruba = { name: 'Yoruba · Ituen Basi (end to end)', render: () => flow( 'yo' ) };
export const NotATranslation = {
	name: 'Hausa · page not made with Content Translation',
	render: () => flow( 'ha', { comment: 'Sabon shafi', start: 'edit', params: { refrescue: '1' } } )
};
export const NoConnection = {
	name: 'Hausa · no connection to the English article',
	render: () => flow( 'ha', { foreign: () => ( { reject: { code: 'http' } } ), start: 'edit', params: { refrescue: '1' } } )
};
