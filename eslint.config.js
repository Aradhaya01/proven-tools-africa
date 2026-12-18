'use strict';
// Gadget code (src/, not tests): Wikimedia client rules, ES2019 ceiling (what ResourceLoader accepts).
// Tests, test helpers and build scripts: Node rules.
const wikimedia = require( 'eslint-config-wikimedia/flat' );

// Keep only the JavaScript parts of a Wikimedia profile and point them at our files.
function scoped( profile, files, ignores ) {
	return profile
		.filter( ( c ) => !c.files || c.files.some( ( f ) => /\.js|\*\*\/\*$/.test( String( f ) ) ) )
		.map( ( c ) => ( { ...c, files, ignores: ignores || [] } ) );
}

const GADGET = [ 'src/**/*.js' ];
const NOT_GADGET = [ 'src/**/*.test.js', 'src/test-helpers/**' ];

module.exports = [
	{ ignores: [ 'node_modules/**', 'storybook-static/**', 'wiki/**', 'site/**', 'stories/**', '.storybook/**', 'data/**', 'schemas/**' ] },
	...scoped( wikimedia( 'client/es2019', 'mediawiki' ), GADGET, NOT_GADGET ),
	{ files: GADGET, ignores: NOT_GADGET, languageOptions: { globals: { module: 'readonly', require: 'readonly' } } },
	...scoped( wikimedia( 'node', 'language/es2022' ), [ 'src/**/*.test.js', 'src/test-helpers/**/*.js', 'scripts/**/*.js', 'eslint.config.js' ] )
];
