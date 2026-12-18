// Minimal jQuery stand-in: $( '#id' ).textSelection( 'getContents' | 'setContents', text ),
// backed by the element's value, like jquery.textSelection on a plain textarea.
'use strict';

function createFakeJquery( doc, options ) {
	options = options || {};
	return function ( selector ) {
		const el = doc.querySelector( selector );
		return {
			length: el ? 1 : 0,
			textSelection: function ( command, value ) {
				if ( command === 'getContents' ) {
					return el.value;
				}
				if ( command === 'setSelection' ) {
					el.selectionStart = value.start;
					el.selectionEnd = value.end;
					return this;
				}
				if ( command === 'scrollToCaretPosition' ) {
					return this;
				}
				if ( command === 'replaceSelection' ) {
					el.value = el.value.slice( 0, el.selectionStart ) + value + el.value.slice( el.selectionEnd );
					return this;
				}
				if ( command === 'setContents' ) {
					if ( options.failSet && value !== options.allowValue ) {
						throw new Error( 'setContents failed' );
					}
					el.value = value;
					return this;
				}
				throw new Error( 'Unsupported command ' + command );
			}
		};
	};
}

module.exports = { createFakeJquery: createFakeJquery };
