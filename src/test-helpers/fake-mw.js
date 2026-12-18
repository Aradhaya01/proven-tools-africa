// Stand-in for the parts of `mw` the gadgets use. Shared by tests and Storybook stories.
// Behaviour copies MediaWiki's: mw.message(key, ...params).text() replaces $1.. and handles
// {{PLURAL:n|one|other}} (English rules; real MediaWiki applies each language's rules).
'use strict';

function format( text, params ) {
	const filled = text.replace( /\$(\d+)/g, ( m, n ) => {
		const v = params[ Number( n ) - 1 ];
		return v === undefined ? m : String( v );
	} );
	return filled.replace( /\{\{PLURAL:([^|}]+)\|([^|}]*)(?:\|([^}]*))?\}\}/g, ( m, n, one, other ) => Number( n ) === 1 ? one : ( other === undefined ? one : other ) );
}

function createFakeMw( options ) {
	options = options || {};
	const config = Object.assign( { wgUserLanguage: 'en' }, options.config || {} );
	const store = {};
	const hooks = {};
	const logs = { warn: [], error: [] };
	const mw = {
		config: {
			get: function ( k ) {
				return config[ k ];
			},
			set: function ( k, v ) {
				config[ k ] = v;
			}
		},
		messages: {
			set: function ( map ) {
				Object.assign( store, map );
			},
			get: function ( k ) {
				return store[ k ];
			}
		},
		message: function ( key ) {
			const params = Array.prototype.slice.call( arguments, 1 );
			return {
				text: function () {
					return store[ key ] === undefined ? '⧼' + key + '⧽' : format( store[ key ], params );
				},
				exists: function () {
					return store[ key ] !== undefined;
				}
			};
		},
		msg: function () {
			return mw.message.apply( null, arguments ).text();
		},
		hook: function ( name ) {
			hooks[ name ] = hooks[ name ] || { handlers: [], fired: null };
			const h = hooks[ name ];
			return {
				add: function ( fn ) {
					h.handlers.push( fn );
					if ( h.fired ) {
						fn.apply( null, h.fired );
					}
					return this;
				},
				fire: function () {
					h.fired = Array.prototype.slice.call( arguments );
					h.handlers.forEach( ( fn ) => {
						fn.apply( null, h.fired );
					} );
					return this;
				}
			};
		},
		util: {
			getUrl: function ( title, params ) {
				const q = params ? '?' + Object.keys( params ).map( ( k ) => encodeURIComponent( k ) + '=' + encodeURIComponent( params[ k ] ) ).join( '&' ) : '';
				return '/wiki/' + encodeURIComponent( String( title ).replace( / /g, '_' ) ) + q;
			},
			getParamValue: function ( name ) {
				return ( options.params || {} )[ name ] || null;
			},
			addPortletLink: function ( portlet, href, text, id, tooltip ) {
				mw.ptafPortletLinks.push( { portlet: portlet, href: href, text: text, id: id, tooltip: tooltip } );
				return null;
			}
		},
		notify: function ( content, opts ) {
			mw.ptafNotifications.push( { content: content, opts: opts } );
		},
		ptafPortletLinks: [],
		ptafNotifications: [],
		log: {
			warn: function () {
				logs.warn.push( Array.prototype.slice.call( arguments ) );
			},
			error: function () {
				logs.error.push( Array.prototype.slice.call( arguments ) );
			}
		},
		ptafLogs: logs
	};
	return mw;
}

module.exports = { createFakeMw: createFakeMw, format: format };
