// Stand-in for mw.Api / mw.ForeignApi: get( params ) returns a jQuery-like thenable that
// resolves with the handler's answer, or rejects with ( code, data ) like mw.Api does.
'use strict';

function thenable( outcome ) {
	return {
		then: function ( ok, fail ) {
			return Promise.resolve().then( () => {
				if ( outcome.reject ) {
					return fail ? fail( outcome.reject.code, outcome.reject.data ) : undefined;
				}
				return ok ? ok( outcome.value ) : outcome.value;
			} );
		}
	};
}

/**
 * @param {Function} handler ( params ) -> { value } | { reject: { code, data } } | never (hangs)
 * @return {{get: Function, calls: Object[]}}
 */
function createFakeApi( handler ) {
	const api = {
		calls: [],
		get: function ( params ) {
			api.calls.push( params );
			const outcome = handler( params );
			if ( outcome === 'hang' ) {
				return { then: function () {} };
			}
			return thenable( outcome );
		}
	};
	// Same behaviour for POST (mw.Api#post); calls record it with method: 'post'.
	api.post = function ( params ) {
		return api.get( Object.assign( { method: 'post' }, params ) );
	};
	return api;
}

module.exports = { createFakeApi: createFakeApi };
