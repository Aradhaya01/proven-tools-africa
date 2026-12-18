'use strict';
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const os = require( 'node:os' );
const path = require( 'node:path' );
const { spawnSync } = require( 'node:child_process' );
const { validateFiles } = require( './validate-json.js' );

const SCRIPT = path.join( __dirname, 'validate-json.js' );
const IMPORT = 'MediaWiki:Editcheck-config-textmatch-hausa-hooked.json';

function tmpPages( main, rule ) {
	const dir = fs.mkdtempSync( path.join( os.tmpdir(), 'validate-json-' ) );
	const files = [];
	if ( main !== undefined ) {
		const f = path.join( dir, 'MediaWiki-Editcheck-config.json' );
		fs.writeFileSync( f, typeof main === 'string' ? main : JSON.stringify( main ) );
		files.push( f );
	}
	if ( rule !== undefined ) {
		const f = path.join( dir, 'MediaWiki-Editcheck-config-textmatch-hausa-hooked.json' );
		fs.writeFileSync( f, JSON.stringify( rule ) );
		files.push( f );
	}
	return files;
}

const VALID_MAIN = { textMatch: { matchRules: { 'hausa-hooked-letters': { import: IMPORT } } } };
const VALID_RULE = {
	title: 'Hausa spelling: hooked letter',
	message: 'Use the hooked letter.',
	mode: 'replace',
	query: { kasar: 'ƙasar' },
	config: { showAsCheck: true, ignoreQuotedContent: true }
};

test( 'valid pages pass', () => {
	const result = validateFiles( tmpPages( VALID_MAIN, VALID_RULE ) );
	assert.equal( result.ok, true, result.messages.join( '\n' ) );
} );

test( 'a rule page with an unknown field and a bad mode fails with readable messages', () => {
	const broken = Object.assign( {}, VALID_RULE, { mode: 'fix', description: 'not a schema field' } );
	const result = validateFiles( tmpPages( VALID_MAIN, broken ) );
	assert.equal( result.ok, false );
	const text = result.messages.join( '\n' );
	assert.match( text, /\/mode must be equal to one of the allowed values: "", "info", "replace", "delete"/ );
	assert.match( text, /must NOT have additional properties: "description"/ );
} );

test( 'a main page whose import does not match the schema pattern fails', () => {
	const broken = { textMatch: { matchRules: { x: { import: 'MediaWiki:Hausa.json' } } } };
	const result = validateFiles( tmpPages( broken, VALID_RULE ) );
	assert.equal( result.ok, false );
	assert.match( result.messages.join( '\n' ), /\/textMatch\/matchRules\/x\/import/ );
} );

test( 'an import with no matching rule file fails', () => {
	const result = validateFiles( tmpPages( VALID_MAIN ) );
	assert.equal( result.ok, false );
	assert.match( result.messages.join( '\n' ), /is not being validated/ );
} );

test( 'invalid JSON fails', () => {
	const result = validateFiles( tmpPages( '{ "textMatch": ', VALID_RULE ) );
	assert.equal( result.ok, false );
	assert.match( result.messages.join( '\n' ), /FAIL .*MediaWiki-Editcheck-config\.json: .*JSON/ );
} );

test( 'no files is a failure, not a pass', () => {
	assert.equal( validateFiles( [] ).ok, false );
} );

test( 'CLI exits non-zero on a broken page and zero on valid pages', () => {
	const bad = spawnSync( process.execPath, [ SCRIPT, ...tmpPages( VALID_MAIN, Object.assign( {}, VALID_RULE, { query: 5 } ) ) ], { encoding: 'utf8' } );
	assert.equal( bad.status, 1 );
	assert.match( bad.stderr, /\/query/ );
	const good = spawnSync( process.execPath, [ SCRIPT, ...tmpPages( VALID_MAIN, VALID_RULE ) ], { encoding: 'utf8' } );
	assert.equal( good.status, 0, good.stderr );
} );
