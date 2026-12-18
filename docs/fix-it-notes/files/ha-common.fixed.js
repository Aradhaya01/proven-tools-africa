mw.loader.using( [ 'mediawiki.util' ] ).done( function () {
	var extraCSS = mw.util.getParamValue( 'withCSS' ),
		extraJS = mw.util.getParamValue( 'withJS' );

	if ( extraCSS ) {
		if ( extraCSS.match( /^MediaWiki:[^&<>=%#]*\.css$/ ) ) {
			mw.loader.load( '/w/index.php?title=' + encodeURIComponent( extraCSS ) + '&action=raw&ctype=text/css', 'text/css' );
		} else {
			mw.notify( 'Dole fejin ya zama daga MediaWiki namespace.', { title: 'Akwai matsala: withCSS' } );
		}
	}

	if ( extraJS ) {
		if ( extraJS.match( /^MediaWiki:[^&<>=%#]*\.js$/ ) ) {
			mw.loader.load( '/w/index.php?title=' + encodeURIComponent( extraJS ) + '&action=raw&ctype=text/javascript' );
		} else {
			mw.notify( 'Dole fejin ya zama daga MediaWiki namespace.', { title: 'Akwai matsala: withJS' } );
		}
	}
} );

/**
 * Live Edit Counter for Hausa Wikipedia 1 Millionth edits milestone tracking.
 */
(function () {
    const counterEl = document.getElementById('ha-live-edit-count');
    if (!counterEl) return;

    const apiUrl = `${mw.config.get('wgScriptPath')}/api.php?action=query&meta=siteinfo&siprop=statistics&format=json`;

    async function updateEditCount() {
        try {
            const response = await fetch(apiUrl);
            if (!response.ok) return;

            const data = await response.json();
            const edits = data && data.query && data.query.statistics && data.query.statistics.edits;

            if (typeof edits === 'number') {
                counterEl.textContent = edits.toLocaleString();
            }
        } catch (err) { /* empty */ }
    }

    updateEditCount();
    setInterval(updateEditCount, 30000);
})();