import { load, msg } from '../gadget-loader.js';

const rrUi = load( '../src/reference-rescue/refrescue-ui.js' );
const hlUi = load( '../src/hooked-letters/hookedletters-ui.js' );
const notice = load( '../src/shared/ptaf-notice.js' );

const pad = ( node ) => {
	const d = document.createElement( 'div' );
	d.style.padding = '16px';
	d.style.maxWidth = '720px';
	d.appendChild( node );
	return d;
};

export default { title: 'Components/All states' };

export const NoticeTypes = {
	render: () => {
		const d = document.createElement( 'div' );
		[ 'notice', 'success', 'warning', 'error' ].forEach( ( type ) => d.appendChild( notice.build( document, { type, title: type, parts: [ 'Shared message box (Codex cdx-message), used by all three tools.' ], closeLabel: msg( 'ptaf-close' ) } ) ) );
		return pad( d );
	}
};

export const RescueFixedWithWarnings = {
	render: () => pad( rrUi.renderReport( document, msg, {
		state: 'fixed',
		source: { lang: 'en', revid: 947287934, title: 'Dabenarti', url: '#' },
		fixed: [ { name: 'Reisner1960', group: '', body: '{{cite book|last=Reisner|first=George|year=1960|title=Kerma}}' }, { name: 'n1', group: 'lower-alpha', body: 'A note.', isNote: true } ],
		notFound: [ { name: 'Smith2001', group: '' } ],
		templates: [ { template: 'Cite magazine', status: 'missing' }, { template: 'Cite news', status: 'legacy', params: [ 'archive-url' ] } ]
	}, { onShowChanges: () => {}, onUndo: () => {} } ) )
};

export const RescueWorking = { render: () => pad( rrUi.renderReport( document, msg, { state: 'working' } ) ) };
export const RescueUndone = { render: () => pad( rrUi.renderReport( document, msg, { state: 'undone' } ) ) };
export const RescueUnexpectedError = { render: () => pad( rrUi.renderReport( document, msg, { state: 'error', errorKey: 'ptaf-rr-failed', errorDetail: 'TypeError: x is undefined' } ) ) };

export const HookedList = {
	render: () => pad( hlUi.renderPanel( document, msg, { state: 'matches', matches: [
		{ wrong: 'alaka', correct: 'alaƙa', occurrences: [ { index: 0, text: 'Alaka', replacement: 'Alaƙa' }, { index: 9, text: 'alaka', replacement: 'alaƙa' } ] },
		{ wrong: 'daya', correct: 'ɗaya', occurrences: [ { index: 20, text: 'daya', replacement: 'ɗaya' } ] }
	] } ) )
};
export const HookedStale = { render: () => pad( hlUi.renderPanel( document, msg, { state: 'stale' } ) ) };
export const HookedError = { render: () => pad( hlUi.renderPanel( document, msg, { state: 'error', errorDetail: 'http' } ) ) };
