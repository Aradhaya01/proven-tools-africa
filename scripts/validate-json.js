'use strict';
/**
 * B4: validate the Edit Check wiki pages in wiki/ against VisualEditor's own
 * schema (schemas/editcheck-config.schema.json, commit in schemas/SOURCE.md),
 * the same way the wiki validates them on save (editcheck/includes/Hooks.php):
 *
 *   MediaWiki-Editcheck-config.json         -> the whole schema
 *   MediaWiki-Editcheck-config-<name>.json  -> definitions/textMatchRuleInline
 *
 * Also checks that every "import" in the main page has a matching file here.
 *
 * Usage: node scripts/validate-json.js [file ...]
 *   With no arguments, validates every wiki/MediaWiki-Editcheck-config*.json.
 * Exits 1 with readable errors if anything is invalid or no file is found.
 */
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const Ajv = require( 'ajv' );

const ROOT = path.join( __dirname, '..' );
const SCHEMA_PATH = path.join( ROOT, 'schemas', 'editcheck-config.schema.json' );
const WIKI_DIR = path.join( ROOT, 'wiki' );
const MAIN_NAME = 'MediaWiki-Editcheck-config.json';
const RULE_NAME = /^MediaWiki-Editcheck-config-.+\.json$/;

function makeValidators( schemaPath ) {
	const schema = JSON.parse( fs.readFileSync( schemaPath, 'utf8' ) );
	// The schema is draft-07, Ajv's default draft. Strict mode stays on, so an
	// unknown keyword in a refreshed schema fails loudly. allowUnionTypes is
	// needed for "type": [ "array", "object" ] in the schema. strictTypes is off
	// because it only lints the upstream schema's style ("required" without
	// "type": "object"); it does not change what is valid.
	const ajv = new Ajv( { allErrors: true, allowUnionTypes: true, strictTypes: false } );
	ajv.addSchema( schema, 'editcheck' );
	return {
		main: ajv.getSchema( 'editcheck' ),
		rule: ajv.getSchema( 'editcheck#/definitions/textMatchRuleInline' )
	};
}

function kindOf( file ) {
	const name = path.basename( file );
	if ( name === MAIN_NAME ) {
		return 'main';
	}
	if ( RULE_NAME.test( name ) ) {
		return 'rule';
	}
	return null;
}

function formatError( err ) {
	const where = err.instancePath || '(top level)';
	let detail = err.message;
	if ( err.keyword === 'additionalProperties' ) {
		detail += ': "' + err.params.additionalProperty + '"';
	} else if ( err.keyword === 'enum' ) {
		detail += ': ' + err.params.allowedValues.map( ( v ) => JSON.stringify( v ) ).join( ', ' );
	}
	return where + ' ' + detail;
}

/**
 * @param {string[]} files
 * @param {string} [schemaPath]
 * @return {{ok: boolean, messages: string[]}}
 */
function validateFiles( files, schemaPath ) {
	const validators = makeValidators( schemaPath || SCHEMA_PATH );
	const messages = [];
	let ok = true;
	if ( files.length === 0 ) {
		return { ok: false, messages: [ 'No MediaWiki-Editcheck-config*.json files found to validate.' ] };
	}
	const present = new Set( files.map( ( f ) => path.basename( f ) ) );
	for ( const file of files ) {
		const kind = kindOf( file );
		const label = path.relative( process.cwd(), file ) || file;
		if ( !kind ) {
			ok = false;
			messages.push( 'FAIL ' + label + ': not an Edit Check page name (expected ' + MAIN_NAME + ' or MediaWiki-Editcheck-config-<name>.json)' );
			continue;
		}
		let data;
		try {
			data = JSON.parse( fs.readFileSync( file, 'utf8' ) );
		} catch ( e ) {
			ok = false;
			messages.push( 'FAIL ' + label + ': ' + e.message );
			continue;
		}
		const validate = validators[ kind ];
		const errors = [];
		if ( !validate( data ) ) {
			// oneOf failures repeat each branch's errors; keep each line once.
			errors.push( ...new Set( validate.errors.map( formatError ) ) );
		}
		if ( kind === 'main' ) {
			const rules = ( data.textMatch && ( data.textMatch.matchRules || data.textMatch.matchItems ) ) || {};
			for ( const [ id, rule ] of Object.entries( rules ) ) {
				if ( rule && typeof rule.import === 'string' ) {
					const local = rule.import.replace( /^MediaWiki:/, 'MediaWiki-' );
					if ( !present.has( local ) ) {
						errors.push( '/textMatch/matchRules/' + id + '/import points to ' + rule.import + ', but ' + local + ' is not being validated' );
					}
				}
			}
		}
		if ( errors.length ) {
			ok = false;
			messages.push( 'FAIL ' + label + ' (' + kind + ' page):' );
			errors.forEach( ( e ) => messages.push( '  - ' + e ) );
		} else {
			messages.push( 'ok   ' + label + ' (' + kind + ' page)' );
		}
	}
	return { ok, messages };
}

function defaultFiles() {
	if ( !fs.existsSync( WIKI_DIR ) ) {
		return [];
	}
	return fs.readdirSync( WIKI_DIR )
		.filter( ( n ) => n === MAIN_NAME || RULE_NAME.test( n ) )
		.sort()
		.map( ( n ) => path.join( WIKI_DIR, n ) );
}

if ( require.main === module ) {
	const args = process.argv.slice( 2 );
	const files = args.length ? args.map( ( f ) => path.resolve( f ) ) : defaultFiles();
	let result;
	try {
		result = validateFiles( files );
	} catch ( e ) {
		result = { ok: false, messages: [ 'ERROR: ' + e.message ] };
	}
	result.messages.forEach( ( m ) => ( result.ok ? console.log : console.error )( m ) );
	process.exitCode = result.ok ? 0 : 1;
}

module.exports = { validateFiles };
