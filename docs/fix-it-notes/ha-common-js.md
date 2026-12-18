DRAFT — NOT POSTED

Re-checked live: 2026-12-18 13:06:39 UTC (load.php, raw page and history fetched at that time; edit count and old revision checked a few minutes later).

# Hausa Wikipedia: `MediaWiki:Common.js` does not run

**Wiki:** ha.wikipedia.org (MediaWiki 1.48.0-wmf.9)
**Page:** [MediaWiki:Common.js](https://ha.wikipedia.org/wiki/MediaWiki:Common.js)
**Effect:** none of the site-wide JavaScript runs for anyone. That includes the `withJS` / `withCSS` loader in lines 1-20, which worked before 18 Nov 2026.
**Who can apply:** only an **interface administrator** (ha has one; see "Who can apply").
**Time to apply:** about 5 minutes.

## 1. Evidence (live, 2026-12-18)

`https://ha.wikipedia.org/w/load.php?modules=site&only=scripts` returns only this:

```
mw.log.error("Parse error: Unexpected: . on line 37 in MediaWiki:Common.js");
mw.loader.state({"site":"ready"});
```

The page history (API, `prop=revisions`):

| revid | Date (UTC) | Size | Summary |
|---|---|---|---|
| **987931** (current) | 2026-11-18 12:18:22 | 1,586 | "add temporary script for 1M milestone program" |
| 732471 | 2025-11-09 15:15:31 | 789 | "encode passed value for withCSS/withJS" |
| 732467 | 2025-11-09 15:07:15 | 745 | "Allow adhoc script/styles load" |

Why it fails: ResourceLoader checks site scripts with an **ES2019** parser (`Peast::ES2019` in `includes/ResourceLoader/Module.php`; see `docs/research/C-D-platform.md` P1). Optional chaining (`?.`) is ES2020, so the parser rejects the whole file. The upgrade to ES2020 (T429706) is still open, so this will not fix itself.

## 2. Current page source (revid 987931), the lines that matter

The full page is 46 lines. Lines 22-47 (the part added in 987931):

```js
22  /**
23   * Live Edit Counter for Hausa Wikipedia 1 Millionth edits milestone tracking.
24   */
25  (function () {
26      const counterEl = document.getElementById('ha-live-edit-count');
27      if (!counterEl) return;
28
29      const apiUrl = `${mw.util.wikiScript('api')}?action=query&meta=siteinfo&siprop=statistics&format=json`;
30
31      async function updateEditCount() {
32          try {
33              const response = await fetch(apiUrl);
34              if (!response.ok) return;
35
36              const data = await response.json();
37              const edits = data?.query?.statistics?.edits;
38
39              if (typeof edits === 'number') {
40                  counterEl.textContent = edits.toLocaleString();
41              }
42          } catch (err) { /* empty */ }
43      }
44
45      updateEditCount();
46      setInterval(updateEditCount, 30000);
47  })();
```

Two problems:

1. **Line 37 (blocks everything):** `data?.query?.statistics?.edits` uses `?.`, which is ES2020.
2. **Line 29 (would break next):** `mw.util.wikiScript` is called **outside** the `mw.loader.using( [ 'mediawiki.util' ] )` block in lines 1-20. The `site` module does not declare `mediawiki.util` as a dependency, so `mw.util` may not be loaded yet when this line runs. (FACT: the call is outside the block. INFERENCE: this is a load-order race; it may work on most page views and fail on some.)

`const`, `async`/`await` and template literals are ES2017 and are fine.

The only page that uses the counter is `Wikipedia:Edit Miliyan 1!` (it contains `id="ha-live-edit-count"`; FACT: `insource:` search, 2 hits: that page and Common.js itself).

## 3. The fix (two lines)

Replace line 29:

```js
    const apiUrl = `${mw.util.wikiScript('api')}?action=query&meta=siteinfo&siprop=statistics&format=json`;
```

with:

```js
    const apiUrl = `${mw.config.get('wgScriptPath')}/api.php?action=query&meta=siteinfo&siprop=statistics&format=json`;
```

Replace line 37:

```js
            const edits = data?.query?.statistics?.edits;
```

with:

```js
            const edits = data && data.query && data.query.statistics && data.query.statistics.edits;
```

Nothing else changes. Why these replacements:

- `mw.config` is part of the base `mediawiki` module, which is always loaded before any site script, so it has no load-order risk. `mw.util.wikiScript('api')` returns `wgScriptPath + '/api.php'`; on ha `wgScriptPath` is `/w` (FACT: `meta=siteinfo`, `scriptpath: "/w"`), so the URL is the same as before.
- The `&&` chain gives the same result as `?.` here: if any part is missing, `edits` is not a number and the `typeof` check on line 39 skips the update.

The exact `diff` between the live page and the fixed file:

```diff
29c29
<     const apiUrl = `${mw.util.wikiScript('api')}?action=query&meta=siteinfo&siprop=statistics&format=json`;
---
>     const apiUrl = `${mw.config.get('wgScriptPath')}/api.php?action=query&meta=siteinfo&siprop=statistics&format=json`;
37c37
<             const edits = data?.query?.statistics?.edits;
---
>             const edits = data && data.query && data.query.statistics && data.query.statistics.edits;
```

### Alternative: remove the counter

The script is labelled "temporary" for the 1-million-edits programme. ha passed 1 million edits: `meta=siteinfo&siprop=statistics` returned `"edits":1003578` on 2026-12-18. If the community no longer needs the live counter, restoring **revid 732471** removes it and brings back the `withJS`/`withCSS` loader. Revid 732471 passes the same ES2019 parse (see below). The page `Wikipedia:Edit Miliyan 1!` would still show `{{NUMBEROFEDITS}}`, which updates on page refresh. Ask the community which they prefer; either way the site script runs again.

## 4. Proof that the fix parses as ES2019 (tested locally)

Method: saved the live raw page (`action=raw`, sha256 `627057b6…`) and the fixed version (sha256 `fbe7f17c…`), then parsed both with `espree` 11.2.0 from the project's `node_modules`, options `{ ecmaVersion: 2019, sourceType: 'script' }`. espree is a different parser from Peast, but both apply the ES2019 grammar.

Output:

```
FAIL raw/ha-common.js - Unexpected token . line 37 col 32
PASS ha-common.fixed.js
control: original PASSES at ecmaVersion 2020
PASS raw/ha-732471.js
```

- The original fails at line 37, the same line Peast reports live.
- The fixed file passes.
- Control: the original parses at ES2020, which confirms `?.` is the only ES2019 problem.
- Revid 732471 (the "remove the counter" option) also passes.

What was **not** tested: running the fixed code in a browser on ha. That needs a logged-in account (see step 5).

## 5. How to test without risk (before saving the site page)

`?withJS=` does **not** help here, for two reasons:
- The loader only accepts pages in the `MediaWiki:` namespace (regex `^MediaWiki:[^&<>=%#]*\.js$` on line 14). A user subpage is refused with the "Dole fejin ya zama daga MediaWiki namespace." notice. Creating a `MediaWiki:` test page needs the same interface-admin right as the fix itself.
- The loader lives in Common.js, which does not run at all right now.

Safe test instead (any logged-in user can do it):

1. Open `Special:MyPage/common.js` (your own `User:<name>/common.js`) and paste in lines 22-47 of the fixed version.
2. Save, then open `Wikipedia:Edit Miliyan 1!`. Within a few seconds the big number should switch from the server value to a formatted one (for example `1,003,578`). Open the browser console (F12) and check there is no `Parse error` and no `TypeError`. User scripts go through the same ES2019 check as site scripts, so a syntax problem shows up here as `Parse error … in User:<name>/common.js`.
3. Remove the code from your `common.js` afterwards, or the counter will run twice once the site fix is live.

After saving the site page:

4. Open `https://ha.wikipedia.org/w/load.php?modules=site&only=scripts`. It should return the script text, not `mw.log.error("Parse error …")`.
5. Test the restored loader: `https://ha.wikipedia.org/wiki/Special:BlankPage?withJS=MediaWiki:Nonexistent.js` should request that page (visible in the browser's Network tab), and `?withJS=User:X/a.js` should show the "Akwai matsala: withJS" notice.

## 6. Rollback

If anything goes wrong, restore **revid 987931** (the current version) from the page history. You can also undo the fix edit. Both give back exactly today's state (which is broken but known).

## 7. Who can apply and where to ask

- Only accounts with **`editsitejs`** can edit `MediaWiki:Common.js`. On ha that is the **interface-admin** group only. Sysops have `editinterface` but not `editsitejs` (FACT: `siprop=usergroups`). ha has **1** interface administrator (FACT: `list=allusers&augroup=interface-admin`, 2026-12-18), who is also the author of revid 987931. Interface admins must use two-factor authentication (2FA).
- Where to post, in order:
  1. `MediaWiki talk:Common.js` on ha (the local name is `Tattaunawar MediaWiki:Common.js`; the page does not exist yet, so posting creates it). Also leave a short pointer on the interface administrator's user talk page; you can find them at `Special:ListUsers/interface-admin`.
  2. If there is no reply within a few days, post at the village pump: `Wikipedia:Kofan al'umma` (active, last touched 2026-12-17).
  3. If there is still no reply, ask at `m:Steward requests/Miscellaneous` for a **global interface editor**. They may do "non-controversial maintenance" on small wikis or act "by request of the local community". Link the local discussion so they can see the community asked.

## 8. Ready-to-post message (English; a Hausa translation still needs a native speaker)

> **Heading:** Common.js has a syntax error, so no site script runs
>
> Hello. Since revision 987931 (18 November 2026), `MediaWiki:Common.js` does not load. `load.php?modules=site&only=scripts` returns `Parse error: Unexpected: . on line 37`. MediaWiki checks site scripts as ES2019 JavaScript, and line 37 uses optional chaining (`?.`), which is ES2020. Because of this, the `withJS`/`withCSS` loader does not work either.
>
> A two-line fix, tested to parse as ES2019:
> * line 37: `const edits = data && data.query && data.query.statistics && data.query.statistics.edits;`
> * line 29: use `mw.config.get('wgScriptPath') + '/api.php'` instead of `mw.util.wikiScript('api')`, because `mw.util` is not guaranteed to be loaded at that point.
>
> Another option: the 1M-edits programme is over (the wiki has 1,003,578 edits), so the counter could be removed by restoring revision 732471.
>
> Only an interface administrator can make this edit. To roll back, restore revision 987931. Thank you! ~~~~
