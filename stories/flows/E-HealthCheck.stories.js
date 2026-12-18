/**
 * E · Wiki Health Check: the report scripts/health-check.js writes (health/report.json),
 * as it would be published (for example on a Meta-Wiki page or a Toolforge page).
 * Real data from the last run; nothing here is invented.
 */
import { el } from '../sim/wiki-sim.js';
import report from '../../health/report.json';

const D_STORIES = { ha: 'flows-d-fix-it-notes--d-1-hausa', so: 'flows-d-fix-it-notes--d-2-somali', dag: 'flows-d-fix-it-notes--d-3-dagbani' };

function status( c ) {
	if ( c.status === 'not-checked' ) {
		return el( 'span', { class: 'hc-unk', title: c.reason, text: 'not checked' } );
	}
	return c.status === 'broken' ? el( 'span', { class: 'hc-bad', text: 'BROKEN' } ) : el( 'span', { class: 'hc-ok', text: 'ok' } );
}

function count( w, key ) {
	const c = w.categories.find( ( x ) => x.key === key );
	return c && c.pages !== null ? c.pages.toLocaleString( 'en' ) : '?';
}

function render() {
	const root = el( 'div', { class: 'sim hc' } );
	const broken = report.wikis.filter( ( w ) => w.problems.length );
	const unchecked = report.wikis.filter( ( w ) => w.site.status === 'not-checked' || w.gadgets.status === 'not-checked' );
	const detail = el( 'section', { class: 'hc-detail', 'aria-live': 'polite' } );

	function show( w ) {
		detail.textContent = '';
		detail.appendChild( el( 'h2', { text: w.wiki + '.wikipedia.org — draft fix-it note' } ) );
		detail.appendChild( el( 'p', { class: 'hc-draft', text: 'DRAFT, generated. A person checks the cause and writes the fix before posting on the wiki\'s village pump. The script never edits a wiki.' } ) );
		w.problems.forEach( ( p ) => {
			detail.appendChild( el( 'div', { class: 'hc-problem' }, [
				el( 'b', { text: ( p.page || 'unknown page' ) + ( p.gadget ? ' (gadget ' + p.gadget + ')' : ' (site script)' ) } ),
				el( 'div', { class: 'sim-console' }, [ el( 'div', { class: 'err', text: p.message } ) ] ),
				el( 'ul', {}, [
					el( 'li', { text: p.kind === 'site' ? 'Effect: none of the site-wide JavaScript runs, for anyone.' : 'Effect: this gadget does not load for anyone who has it on.' } ),
					el( 'li', { text: 'Who can fix: an interface administrator. This wiki has ' + ( w.interfaceAdmins === null ? 'an unknown number' : w.interfaceAdmins ) + '.' + ( w.interfaceAdmins === 0 ? ' Ask global interface editors on Meta.' : '' ) } ),
					el( 'li', { text: 'Current revision of the page: ' + ( p.lastEdit ? p.lastEdit.revid + ' (' + p.lastEdit.timestamp.slice( 0, 10 ) + ')' : 'unknown' ) + '.' } )
				] )
			] ) );
		} );
		if ( D_STORIES[ w.wiki ] ) {
			detail.appendChild( el( 'p', {}, [ 'A full, hand-checked note exists for this wiki: ', el( 'a', { href: '/?path=/story/' + D_STORIES[ w.wiki ], target: '_top', text: 'see flow D' } ), '.' ] ) );
		}
		detail.scrollIntoView( { block: 'nearest' } );
	}

	root.appendChild( el( 'h1', { class: 'sim-title', text: 'Wiki Health Check — African-language Wikipedias' } ) );
	root.appendChild( el( 'p', { text: 'Run on ' + report.generated + ' by scripts/health-check.js (read-only). ' + report.wikis.length + ' wikis checked; ' +
		broken.length + ' with broken site code; ' + unchecked.length + ' did not answer fully ("not checked" is not a pass).' } ) );
	root.appendChild( el( 'p', { class: 'hc-why', text: 'Why this matters: when a site script or gadget breaks, nothing on the page says so. Each visitor\'s browser logs an error and the feature silently disappears. This check asks every wiki what the browser asks, so the few people who can fix it find out.' } ) );

	const table = el( 'table', { class: 'hc-table' } );
	table.appendChild( el( 'tr', {}, [ 'Wiki', 'Site script', 'Gadgets', 'Pages with script errors', 'Pages with reference errors', 'Interface admins', '' ].map( ( h ) => el( 'th', { text: h } ) ) ) );
	report.wikis.forEach( ( w ) => {
		const g = w.gadgets.status === 'not-checked' ? status( w.gadgets ) :
			el( 'span', {}, [ status( w.gadgets ), ' ' + w.gadgets.checked + ' checked' + ( w.gadgets.broken.length ? ', ' + w.gadgets.broken.length + ' errors' : '' ) ] );
		table.appendChild( el( 'tr', w.problems.length ? { class: 'hc-row-bad' } : {}, [
			el( 'td', { text: w.wiki } ), el( 'td', {}, [ status( w.site ) ] ), el( 'td', {}, [ g ] ),
			el( 'td', { text: count( w, 'script-errors' ) } ), el( 'td', { text: count( w, 'reference-errors' ) } ),
			el( 'td', { text: w.interfaceAdmins === null ? '?' : String( w.interfaceAdmins ) } ),
			el( 'td', {}, [ w.problems.length ? el( 'button', { type: 'button', class: 'cdx-button cdx-button--size-small', text: 'Draft note', onclick: () => show( w ) } ) : null ] )
		] ) );
	} );
	root.appendChild( table );
	root.appendChild( detail );
	return root;
}

export default {
	title: 'Flows/E Wiki Health Check',
	parameters: {
		docs: { description: { component: 'Language-independent: covers every African-language Wikipedia in the list. Finds site scripts and gadgets that fail to load, counts pages in each wiki\'s own error categories, and drafts a fix-it note per problem. Read-only.' } }
	}
};

export const Report = { name: 'Report (last real run)', render };
