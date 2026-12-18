/**
 * Just enough Markdown to show docs/help/citation-errors.md as a wiki help page in the
 * prototype: headings, paragraphs, lists, code, bold, and the <a id="..."> anchors.
 * Input is our own repository file, escaped before formatting.
 */
const esc = ( s ) => s.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' );
const inline = ( s ) => esc( s )
	.replace( /`([^`]+)`/g, '<code>$1</code>' )
	.replace( /\*\*([^*]+)\*\*/g, '<b>$1</b>' )
	.replace( /\[([^\]]+)\]\([^)]+\)/g, '$1' );

export function markdownToHtml( md ) {
	const out = [];
	let list = null;
	let para = [];
	const flush = () => {
		if ( para.length ) {
			out.push( '<p>' + inline( para.join( ' ' ) ) + '</p>' );
			para = [];
		}
		if ( list ) {
			out.push( '<ul>' + list.map( ( li ) => '<li>' + inline( li ) + '</li>' ).join( '' ) + '</ul>' );
			list = null;
		}
	};
	md.split( '\n' ).forEach( ( line ) => {
		const anchor = line.match( /^<a id="([a-z0-9-]+)"><\/a>\s*$/ );
		const h = line.match( /^(#{1,3})\s+(.*)/ );
		const li = line.match( /^\s*[-*]\s+(.*)/ );
		if ( anchor ) {
			flush();
			out.push( '<span id="' + anchor[ 1 ] + '"></span>' );
		} else if ( h ) {
			flush();
			out.push( '<h2>' + inline( h[ 2 ] ) + '</h2>' );
		} else if ( li ) {
			if ( para.length ) {
				flush();
			}
			list = list || [];
			list.push( li[ 1 ] );
		} else if ( !line.trim() ) {
			flush();
		} else if ( !/^>/.test( line ) ) {
			para.push( line.trim() );
		}
	} );
	flush();
	return out.join( '\n' );
}
