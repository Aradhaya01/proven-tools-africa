'use strict';
const test = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const core = require( './hookedletters-core.js' );

const RULES = core.readRules( { query: { kasar: 'ƙasar', daya: 'ɗaya', 'karni': 'ƙarni' } } );

test( 'reads the Edit Check "query" map, wherever the page nests it', () => {
	assert.deepEqual( core.readRules( { query: { kasar: 'ƙasar' } } ), [ { wrong: 'kasar', correct: 'ƙasar' } ] );
	assert.deepEqual( core.readRules( { hausa: { mode: 'replace', query: { kasar: 'ƙasar' } } } ), [ { wrong: 'kasar', correct: 'ƙasar' } ] );
	assert.throws( () => core.readRules( { nothing: true } ), /no "query"/ );
} );

test( 'finds a word and counts it', () => {
	const m = core.findMatches( 'A kasar Najeriya, kasar Nijar.', RULES );
	assert.equal( m.length, 1 );
	assert.deepEqual( [ m[ 0 ].wrong, m[ 0 ].correct, m[ 0 ].occurrences.length ], [ 'kasar', 'ƙasar', 2 ] );
} );

test( 'keeps the capital letter: Kasar → Ƙasar, KASAR → ƘASAR', () => {
	const m = core.findMatches( 'Kasar ce. KASAR!', RULES );
	assert.deepEqual( m[ 0 ].occurrences.map( ( o ) => o.replacement ), [ 'Ƙasar', 'ƘASAR' ] );
} );

test( 'whole words only, with Unicode letters as word characters', () => {
	assert.equal( core.findMatches( 'kasarsu ɗankasar akasar', RULES ).length, 0 );
} );

test( 'skips URLs, file names, link targets, ref names and template parameter names', () => {
	const t = 'https://x.org/kasar [[File:kasar.jpg]] [[Kasar Sin|ƙasar]] <ref name="kasar"/> {{Cite web|kasar=1}} <!-- kasar -->';
	assert.equal( core.findMatches( t, RULES ).length, 0 );
} );

test( 'link labels are prose and are checked', () => {
	assert.equal( core.findMatches( '[[Ƙasar Sin|kasar Sin]]', RULES ).length, 1 );
} );

test( 'no match gives an empty list', () => {
	assert.deepEqual( core.findMatches( 'Ƙasar Najeriya ɗaya ce.', RULES ), [] );
} );

test( 'replaceOne changes only that occurrence', () => {
	const text = 'kasar da kasar';
	const occ = core.findMatches( text, RULES )[ 0 ].occurrences[ 1 ];
	assert.equal( core.replaceOne( text, occ ), 'kasar da ƙasar' );
} );

test( 'replaceOne refuses if the text moved (stale position)', () => {
	const occ = core.findMatches( 'kasar', RULES )[ 0 ].occurrences[ 0 ];
	assert.throws( () => core.replaceOne( 'xkasar', occ ), /changed/ );
} );

test( 'results are ordered by first appearance', () => {
	const m = core.findMatches( 'daya da kasar', RULES );
	assert.deepEqual( m.map( ( x ) => x.wrong ), [ 'daya', 'kasar' ] );
} );
