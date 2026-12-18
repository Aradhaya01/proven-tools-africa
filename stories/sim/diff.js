/**
 * Line diff with word highlighting, shown the way MediaWiki's "Show changes" table shows it:
 * changed lines side by side, the changed words marked, one unchanged line of context.
 */

function lcs( a, b ) {
	const n = a.length;
	const m = b.length;
	const t = Array.from( { length: n + 1 }, () => new Array( m + 1 ).fill( 0 ) );
	for ( let i = n - 1; i >= 0; i-- ) {
		for ( let j = m - 1; j >= 0; j-- ) {
			t[ i ][ j ] = a[ i ] === b[ j ] ? t[ i + 1 ][ j + 1 ] + 1 : Math.max( t[ i + 1 ][ j ], t[ i ][ j + 1 ] );
		}
	}
	const ops = [];
	let i = 0;
	let j = 0;
	while ( i < n && j < m ) {
		if ( a[ i ] === b[ j ] ) {
			ops.push( { op: '=', a: a[ i ], b: b[ j ], i, j } );
			i++;
			j++;
		} else if ( t[ i + 1 ][ j ] >= t[ i ][ j + 1 ] ) {
			ops.push( { op: '-', a: a[ i ], i } );
			i++;
		} else {
			ops.push( { op: '+', b: b[ j ], j } );
			j++;
		}
	}
	while ( i < n ) {
		ops.push( { op: '-', a: a[ i ], i } );
		i++;
	}
	while ( j < m ) {
		ops.push( { op: '+', b: b[ j ], j } );
		j++;
	}
	return ops;
}

function words( leftLine, rightLine ) {
	const ta = leftLine.split( /(\s+|[|=<>{}[\]"/])/ ).filter( ( x ) => x !== '' );
	const tb = rightLine.split( /(\s+|[|=<>{}[\]"/])/ ).filter( ( x ) => x !== '' );
	const ops = lcs( ta, tb );
	const left = [];
	const right = [];
	ops.forEach( ( x ) => {
		if ( x.op === '=' ) {
			left.push( x.a );
			right.push( x.b );
		} else if ( x.op === '-' ) {
			const d = document.createElement( 'del' );
			d.textContent = x.a;
			left.push( d );
		} else {
			const s = document.createElement( 'ins' );
			s.textContent = x.b;
			right.push( s );
		}
	} );
	return { left, right };
}

/**
 * @param {string} before
 * @param {string} after
 * @return {Object[]} Rows: { header, left, right } or { leftClass, leftParts, rightClass, rightParts }
 */
export function lineDiff( before, after ) {
	const ops = lcs( before.split( '\n' ), after.split( '\n' ) );
	const rows = [];
	let k = 0;
	while ( k < ops.length ) {
		if ( ops[ k ].op === '=' ) {
			k++;
			continue;
		}
		// A block of changes, with one line of context before it.
		const ctx = k > 0 ? ops[ k - 1 ] : null;
		const dels = [];
		const adds = [];
		let lineA = null;
		let lineB = null;
		while ( k < ops.length && ops[ k ].op !== '=' ) {
			if ( ops[ k ].op === '-' ) {
				dels.push( ops[ k ].a );
				lineA = lineA === null ? ops[ k ].i : lineA;
			} else {
				adds.push( ops[ k ].b );
				lineB = lineB === null ? ops[ k ].j : lineB;
			}
			k++;
		}
		rows.push( { header: true, left: ( ctx ? ctx.i : lineA ) + 1, right: ( ctx ? ctx.j : lineB ) + 1 } );
		if ( ctx ) {
			rows.push( { leftClass: 'ctx', leftParts: [ ctx.a ], rightClass: 'ctx', rightParts: [ ctx.b ] } );
		}
		const pairs = Math.max( dels.length, adds.length );
		for ( let p = 0; p < pairs; p++ ) {
			if ( dels[ p ] !== undefined && adds[ p ] !== undefined ) {
				const w = words( dels[ p ], adds[ p ] );
				rows.push( { leftClass: 'del', leftParts: w.left, rightClass: 'add', rightParts: w.right } );
			} else if ( dels[ p ] !== undefined ) {
				rows.push( { leftClass: 'del', leftParts: [ dels[ p ] ], rightClass: '', rightParts: [] } );
			} else {
				rows.push( { leftClass: '', leftParts: [], rightClass: 'add', rightParts: [ adds[ p ] ] } );
			}
		}
	}
	return rows;
}
