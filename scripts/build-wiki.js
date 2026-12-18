'use strict';
/**
 * Turn src/ into ready-to-paste wiki pages:
 *   wiki/gadgets/MediaWiki-Gadget-<file>     one page per file of each package gadget
 *   wiki/Gadgets-definition.txt              the lines an interface admin adds
 *   wiki/user-scripts/<gadget>.bundle.js     one self-contained file to try it as a user script
 *
 * Package gadgets resolve require( './x.js' ) against the gadget's own pages, so shared
 * files are copied into each gadget and '../shared/' becomes './'.
 * Output is deterministic: running it twice gives identical files.
 */
const fs = require( 'node:fs' );
const path = require( 'node:path' );

const ROOT = path.join( __dirname, '..' );
const OUT = path.join( ROOT, 'wiki' );
const LANGS = [ 'en', 'ha', 'ig', 'yo' ];

const GADGETS = [
	{
		name: 'refrescue',
		title: 'Reference Rescue',
		dir: 'src/reference-rescue',
		main: 'refrescue.js',
		files: [ 'refrescue-glue.js', 'refrescue-core.js', 'refrescue-ui.js' ],
		shared: [ 'ptaf-i18n.js', 'ptaf-notice.js', 'ptaf-mask.js' ],
		messages: [ 'ptaf-rr-', 'ptaf-close' ],
		dependencies: [ 'mediawiki.api', 'mediawiki.ForeignApi', 'mediawiki.util', 'jquery.textSelection', 'codex-styles' ],
		actions: null,
		namespaces: '0'
	},
	{
		name: 'hookedletters',
		title: 'Hooked Letters',
		dir: 'src/hooked-letters',
		main: 'hookedletters.js',
		files: [ 'hookedletters-glue.js', 'hookedletters-core.js', 'hookedletters-ui.js' ],
		shared: [ 'ptaf-i18n.js', 'ptaf-notice.js', 'ptaf-mask.js' ],
		messages: [ 'ptaf-hl-', 'ptaf-close' ],
		dependencies: [ 'mediawiki.api', 'mediawiki.util', 'jquery.textSelection', 'codex-styles' ],
		actions: 'edit,submit',
		namespaces: null
	},
	{
		name: 'citealert',
		title: 'Citation Alert',
		dir: 'src/citation-alert',
		main: 'citealert.js',
		files: [ 'citealert-glue.js', 'citealert-core.js', 'citealert-ui.js' ],
		shared: [ 'ptaf-i18n.js', 'ptaf-notice.js' ],
		messages: [ 'ptaf-ca-', 'ptaf-close' ],
		dependencies: [ 'mediawiki.api', 'mediawiki.util', 'mediawiki.action.view.postEdit', 'codex-styles' ],
		actions: null,
		namespaces: null,
		data: { file: 'citealert-categories.json', from: 'src/citation-alert/categories' }
	}
];

// Which gadgets each wiki gets (docs/IMPLEMENTATION-PLAN.md, "Who gets what").
// Igbo already has IgboRefBot for missing references; Hooked Letters is Hausa only.
const WIKIS = {
	ha: [ 'refrescue', 'hookedletters', 'citealert' ],
	yo: [ 'refrescue', 'citealert' ],
	ig: [ 'citealert' ]
};

function read( rel ) {
	return fs.readFileSync( path.join( ROOT, rel ), 'utf8' );
}

function rewriteRequires( code ) {
	return code.replace( /require\( '\.\.\/shared\/([^']+)' \)/g, 'require( \'./$1\' )' );
}

function messagesFor( g ) {
	const out = {};
	for ( const lang of LANGS ) {
		const file = path.join( ROOT, 'i18n', lang + '.json' );
		if ( !fs.existsSync( file ) ) {
			continue;
		}
		const all = JSON.parse( fs.readFileSync( file, 'utf8' ) );
		const picked = {};
		for ( const key of Object.keys( all ).sort() ) {
			if ( key !== '@metadata' && all[ key ] !== '' && g.messages.some( ( p ) => key === p || key.startsWith( p ) ) ) {
				picked[ key ] = all[ key ];
			}
		}
		if ( Object.keys( picked ).length ) {
			out[ lang ] = picked;
		}
	}
	if ( !out.en ) {
		throw new Error( 'No English messages for ' + g.name );
	}
	return out;
}

function dataFor( g ) {
	if ( !g.data ) {
		return null;
	}
	const dir = path.join( ROOT, g.data.from );
	if ( !fs.existsSync( dir ) ) {
		throw new Error( 'Missing data folder ' + g.data.from + ' (run node scripts/make-categories.js)' );
	}
	const out = {};
	for ( const f of fs.readdirSync( dir ).filter( ( x ) => x.endsWith( '.json' ) ).sort() ) {
		const d = JSON.parse( fs.readFileSync( path.join( dir, f ), 'utf8' ) );
		out[ d.wiki ] = d;
	}
	return out;
}

const HEADER = ( g, file ) => `/**
 * ${ g.title } (${ file }), part of "Proven tools for African Wikipedias".
 * Generated from the repository by scripts/build-wiki.js: do not edit on-wiki, edit src/ and rebuild.
 * Code licence: MIT. Source, tests and docs: see the gadget's documentation page.
 */
`;

function build() {
	if ( fs.existsSync( OUT + '/gadgets' ) ) {
		fs.rmSync( OUT + '/gadgets', { recursive: true } );
	}
	if ( fs.existsSync( OUT + '/user-scripts' ) ) {
		fs.rmSync( OUT + '/user-scripts', { recursive: true } );
	}
	fs.mkdirSync( OUT + '/gadgets', { recursive: true } );
	fs.mkdirSync( OUT + '/user-scripts', { recursive: true } );
	const lines = [ '== proven-tools ==' ];
	const byName = {};
	const written = [];

	for ( const g of GADGETS ) {
		const mainPath = path.join( ROOT, g.dir, g.main );
		if ( !fs.existsSync( mainPath ) ) {
			console.warn( 'skip (not built yet): ' + g.name );
			continue;
		}
		const pages = {};
		pages[ g.main ] = rewriteRequires( read( path.join( g.dir, g.main ) ) );
		for ( const f of g.files ) {
			pages[ f ] = rewriteRequires( read( path.join( g.dir, f ) ) );
		}
		for ( const f of g.shared ) {
			pages[ f ] = read( path.join( 'src/shared', f ) );
		}
		const msgFile = g.name + '-messages.json';
		const jsonPages = {};
		jsonPages[ msgFile ] = messagesFor( g );
		const data = dataFor( g );
		if ( data ) {
			jsonPages[ g.data.file ] = data;
		}

		for ( const [ f, code ] of Object.entries( pages ) ) {
			const out = path.join( OUT, 'gadgets', 'MediaWiki-Gadget-' + f );
			fs.writeFileSync( out, HEADER( g, f ) + code );
			written.push( out );
		}
		for ( const [ f, obj ] of Object.entries( jsonPages ) ) {
			const out = path.join( OUT, 'gadgets', 'MediaWiki-Gadget-' + f );
			fs.writeFileSync( out, JSON.stringify( obj, null, '\t' ) + '\n' );
		}

		const opts = [ 'ResourceLoader', 'package', 'dependencies=' + g.dependencies.join( ',' ) ];
		if ( g.actions ) {
			opts.push( 'actions=' + g.actions );
		}
		if ( g.namespaces ) {
			opts.push( 'namespaces=' + g.namespaces );
		}
		const fileList = [ g.main ].concat( g.files, g.shared, Object.keys( jsonPages ) );
		lines.push( '* ' + g.name + '[' + opts.join( '|' ) + ']|' + fileList.join( '|' ) );
		byName[ g.name ] = lines[ lines.length - 1 ];

		// Self-contained user-script bundle with a tiny CommonJS loader.
		const mods = Object.entries( pages ).map( ( [ f, code ] ) => '\t\'./' + f + '\': function ( module, exports, require ) {\n' + code + '\n\t}' )
			.concat( Object.entries( jsonPages ).map( ( [ f, obj ] ) => '\t\'./' + f + '\': function ( module ) {\n\t\tmodule.exports = ' + JSON.stringify( obj ) + ';\n\t}' ) );
		const bundle = HEADER( g, g.name + '.bundle.js' ) +
			'// Try it: add this line to your own User:<you>/common.js (only you are affected):\n' +
			'// mw.loader.load( \'/w/index.php?title=User:<you>/' + g.name + '.js&action=raw&ctype=text/javascript\' );\n' +
			'( function () {\n\t\'use strict\';\n\tvar modules = {\n' + mods.join( ',\n' ) + '\n\t};\n' +
			'\tvar cache = {};\n' +
			'\tfunction req( name ) {\n\t\tif ( !cache[ name ] ) {\n\t\t\tif ( !modules[ name ] ) {\n\t\t\t\tthrow new Error( \'Module not found: \' + name );\n\t\t\t}\n' +
			'\t\t\tcache[ name ] = { exports: {} };\n\t\t\tmodules[ name ]( cache[ name ], cache[ name ].exports, req );\n\t\t}\n\t\treturn cache[ name ].exports;\n\t}\n' +
			'\tmw.loader.using( ' + JSON.stringify( g.dependencies ) + ' ).then( function () {\n\t\treq( \'./' + g.main + '\' );\n\t} );\n}() );\n';
		const out = path.join( OUT, 'user-scripts', g.name + '.bundle.js' );
		fs.writeFileSync( out, bundle );
		written.push( out );
	}
	fs.writeFileSync( path.join( OUT, 'Gadgets-definition.txt' ), lines.join( '\n' ) + '\n' );
	for ( const [ wiki, names ] of Object.entries( WIKIS ) ) {
		const missing = names.filter( ( n ) => !byName[ n ] );
		if ( missing.length ) {
			throw new Error( 'WIKIS.' + wiki + ' names unknown gadgets: ' + missing.join( ', ' ) );
		}
		fs.writeFileSync( path.join( OUT, 'Gadgets-definition-' + wiki + '.txt' ),
			lines[ 0 ] + '\n' + names.map( ( n ) => byName[ n ] ).join( '\n' ) + '\n' );
	}
	return written;
}

if ( require.main === module ) {
	const files = build();
	console.log( 'wrote ' + files.length + ' JavaScript files to wiki/' );
}

module.exports = { build, rewriteRequires, messagesFor, GADGETS, WIKIS };
