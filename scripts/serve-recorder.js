/**
 * Local helper for the demo video, on http://localhost:6010 (localhost counts as a secure
 * context, which screen and microphone recording need):
 *   /          the recorder (tools/recorder/index.html)
 *   /booth     the voice booth, to record the narration line by line (tools/recorder/booth.html)
 *   /card      the video title/end card (site/video/card.html)
 *   /voice/NN  narration clip NN (01-16): the presenter's own recording (NN.webm) if it
 *              exists, otherwise the generated one (NN.wav). ?mine=1 serves only NN.webm.
 *              PUT saves the presenter's recording as NN.webm.
 * Listens on 127.0.0.1 only. The only thing it writes is site/video/voice/NN.webm.
 */
'use strict';

const http = require( 'node:http' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );

const PORT = 6010;
const MAX_CLIP_BYTES = 10 * 1024 * 1024;
const VOICE_DIR = path.join( __dirname, '..', 'site', 'video', 'voice' );
const PAGES = {
	'/': path.join( __dirname, '..', 'tools', 'recorder', 'index.html' ),
	'/booth': path.join( __dirname, '..', 'tools', 'recorder', 'booth.html' ),
	'/card': path.join( __dirname, '..', 'site', 'video', 'card.html' )
};

function send( res, code, text ) {
	res.writeHead( code, { 'Content-Type': 'text/plain; charset=utf-8' } );
	res.end( text );
}

function sendFile( req, res, file, type ) {
	fs.readFile( file, ( err, data ) => {
		if ( err ) {
			send( res, err.code === 'ENOENT' ? 404 : 500, err.code === 'ENOENT' ? 'Not found' : 'Could not read the file' );
			return;
		}
		res.writeHead( 200, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Content-Length': data.length } );
		res.end( req.method === 'HEAD' ? undefined : data );
	} );
}

function saveClip( req, res, n ) {
	const parts = [];
	let size = 0;
	let tooBig = false;
	req.on( 'data', ( c ) => {
		size += c.length;
		if ( size > MAX_CLIP_BYTES ) {
			tooBig = true;
			req.destroy();
			return;
		}
		parts.push( c );
	} );
	req.on( 'end', () => {
		if ( tooBig || !size ) {
			send( res, 413, tooBig ? 'Clip too large' : 'Empty clip' );
			return;
		}
		fs.writeFile( path.join( VOICE_DIR, n + '.webm' ), Buffer.concat( parts ), ( err ) => {
			if ( err ) {
				send( res, 500, 'Could not save the clip' );
				return;
			}
			send( res, 200, 'Saved' );
		} );
	} );
	req.on( 'error', () => send( res, 400, 'Upload failed' ) );
}

http.createServer( ( req, res ) => {
	const url = new URL( req.url || '/', 'http://localhost' );
	const route = url.pathname.replace( /^\/index\.html$/, '/' );
	const voice = /^\/voice\/(0[1-9]|1[0-6])(?:\.wav)?$/.exec( route );
	if ( voice ) {
		const n = voice[ 1 ];
		if ( req.method === 'PUT' ) {
			saveClip( req, res, n );
			return;
		}
		if ( req.method !== 'GET' && req.method !== 'HEAD' ) {
			send( res, 405, 'Method not allowed' );
			return;
		}
		const mine = path.join( VOICE_DIR, n + '.webm' );
		if ( fs.existsSync( mine ) ) {
			sendFile( req, res, mine, 'audio/webm' );
		} else if ( url.searchParams.get( 'mine' ) === '1' ) {
			send( res, 404, 'Not recorded yet' );
		} else {
			sendFile( req, res, path.join( VOICE_DIR, n + '.wav' ), 'audio/wav' );
		}
		return;
	}
	const page = Object.prototype.hasOwnProperty.call( PAGES, route ) ? PAGES[ route ] : null;
	if ( !page || ( req.method !== 'GET' && req.method !== 'HEAD' ) ) {
		send( res, 404, 'Not found' );
		return;
	}
	sendFile( req, res, page, 'text/html; charset=utf-8' );
} ).listen( PORT, '127.0.0.1', () => {
	console.log( 'Demo recorder: http://localhost:' + PORT + '/  Voice booth: http://localhost:' + PORT + '/booth' );
} );
