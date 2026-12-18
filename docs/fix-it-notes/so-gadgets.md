DRAFT — NOT POSTED

Re-checked live: 2026-12-18, 13:07:30 to 13:11:03 UTC (all 115 gadgets loaded one at a time through `load.php`). Raw pages, histories and upstream sources were fetched in the same session, up to about 13:15 UTC.

# Somali Wikipedia: 10 gadgets fail to load (12 broken pages)

**Wiki:** so.wikipedia.org
**Effect:** each gadget below loads as an error message instead of code. Users who turn it on in Preferences get nothing. Twinkle also stops because `morebits` (a dependency) is broken.
**Who can apply:** an **interface administrator** (so has one; see section 6).
**Cause in one line:** the **code itself** was machine-translated or re-escaped when the pages were created on 25 Oct 2026. Translated text broke quotes and operators, and several files were cut short. The ES2019 rule is not the cause: every upstream version passes the ES2019 parse.

## 1. How this was checked

- `list=gadgets` returns **115** gadgets.
- For each gadget: `https://so.wikipedia.org/w/load.php?modules=ext.gadget.<id>&only=scripts&lang=so`, then grep for `Parse error`.
- Result: **10 gadgets** return a parse error. The other 105 load normally (one, `dark-mode`, was re-fetched after the first loop missed it; it is fine).
- Control: the same grep finds the known Hausa error (`ha-common-js.md`), so the method does detect errors.
- Each broken page was also parsed locally with `espree` 11.2.0 (`ecmaVersion: 2019, sourceType: 'script'`). All 12 broken pages fail at the same line as the live error (see section 3).

## 2. Summary table

| # | Gadget id | Broken page(s) | Live error | Current revid (rollback) | Restore from (upstream page @ revid) | Upstream passes ES2019? |
|---|---|---|---|---|---|---|
| 1 | Twinkle | `Gadget-twinklewelcome.js`, `Gadget-twinklespeedy.js`, `Gadget-twinkletag.js` | `Unexpected \ on line 45`, `Unexpected: назначен on line 671`, `Unexpected: - on line 816` | 310863, 310865, 310870 | en `MediaWiki:Gadget-twinklewelcome.js` @ 1364428170, `-twinklespeedy.js` @ 1360882811, `-twinkletag.js` @ 1371673041 (en versions in place on 25 Oct 2026; see 4.1) | PASS (espree) |
| 2 | morebits (hidden, needed by Twinkle) | `Gadget-morebits.js` | `Unexpected: else on line 3861` | 311231 | en `MediaWiki:Gadget-morebits.js` @ 1360882796 (25 Oct 2026 version) | PASS |
| 3 | Navigation_popups | `Gadget-popups.js` | `Unterminated string on line 3582` | 310904 | en `MediaWiki:Gadget-popups.js` @ 1386943006 | PASS; live on en with no parse error |
| 4 | ImageAnnotator | `Gadget-ImageAnnotator.js` | `Unexpected: - on line 1344` | 310900 | Commons `MediaWiki:Gadget-ImageAnnotator.js` @ 1059094419 | PASS (espree only; see 4.4) |
| 5 | ProveIt-classic | `Gadget-ProveIt-classic.js` | `Unexpected: "Bogagga" on line 131` | 311641 | en `MediaWiki:Gadget-ProveIt-classic.js` @ 1383451798 | PASS; live on en with no parse error |
| 6 | MenuTabsToggle | `Gadget-MenuTabsToggle.js` | `Unterminated string on line 50` | 311047 | en `MediaWiki:Gadget-MenuTabsToggle.js` @ 979415472 | PASS; live on en with no parse error |
| 7 | XFDcloser-core (hidden) | `Gadget-XFDcloser-core.js` | `Unexpected: } on line 21` | 310942 | en `MediaWiki:Gadget-XFDcloser-core.js` @ 1391117239 (built from github.com/wikimedia-gadgets/xfdcloser) | PASS; live on en with no parse error |
| 8 | XFDcloser-core-beta (hidden) | `Gadget-XFDcloser-core-beta.js` | `Unexpected: } on line 21` | 310945 | en `MediaWiki:Gadget-XFDcloser-core-beta.js` @ 1391117233 | PASS; live on en with no parse error |
| 9 | Calculator (default on) | `Gadget-calculator.js` | `Unexpected ] on line 1582` | 310965 | mediawiki.org `MediaWiki:Gadget-Global-Calculator.js` @ 8787480 (the so page header names it as the source) | PASS; en's copy (1391839292) is live with no parse error |
| 10 | libSettings (hidden) | `Gadget-libSettings.js` | `Unexpected: : on line 2` | 311112 | en `MediaWiki:Gadget-libSettings.js` @ 1091077308 (built from github.com/galobtter/libSettings) | PASS; live on en with no parse error |

"Live on en with no parse error" means `https://en.wikipedia.org/w/load.php?modules=ext.gadget.<id>&only=scripts` returned code with no `Parse error` on 2026-12-18. That is the same Peast ES2019 check, run by the server. The so gadget definitions (scripts and dependencies) match en's exactly for all ten (FACT: `list=gadgets&gaprop=metadata` on both wikis), so the en code will load the same way on so.

**No earlier so revision is usable.** Most of these pages have only one revision. The older revisions that do exist also fail: morebits 310915 (`Unexpected token` at line 3067) and 311230 (`Unterminated comment` at line 3654), twinklewelcome 310862 (line 47). The fix is to restore from upstream, not to revert.

## 3. Each broken page: the line and the cause

Line numbers are from the live error. The espree line is the same except where noted.

**Twinkle / `Gadget-twinklewelcome.js` line 45.** The `||` operator was turned into LaTeX:
```js
const diffHasRedlinkedTalkPage = $oldDiffHasRedlinkedTalkPage.length > 0 \vert{}\vert{}$newDiffHasRedlinkedTalkPage.length > 0;
```

**Twinkle / `Gadget-twinklespeedy.js` line 671 (column 520).** A Russian word (`назначен`) was inserted inside a translated string, which broke the string's quoting:
```
… (sida maqaallada tusmada go' назначен ama liisaska)'
```

**Twinkle / `Gadget-twinkletag.js` line 816.** An object key was translated into a hyphenated word without quotes. In en (rev 1371673041, line 876) the key is `Merging:`:
```js
	Isku-dhafka: [
```

**morebits line 3861.** `} else {` with no matching `if`. The block structure above this line was damaged during translation, and the file is 6,012 lines against 6,042 upstream.

**Navigation_popups line 3582.** The file **stops in the middle of a line**:
```js
	function isNumber(x) {
		return typeof x === '
```
The so file has 3,581 lines; the en source has 9,652. About two thirds of the code is missing.

**ImageAnnotator line 1344.** A stray `-` and tab were put in front of a translated comment line:
```js
			-			// muhiim, sababtoo ah qaabka duugga ah wuxuu sidoo kale isticmaalay ImageNote template, …
```
The so file has 3,101 lines; Commons has 4,037, so it is probably cut short too (INFERENCE).

**ProveIt-classic line 131.** Stray Pashto/Arabic characters were put before a string:
```js
			pages:رځ "Bogagga",
```

**MenuTabsToggle line 50 (espree: line 49; the server counts one more line).** Two selectors were merged into one string with an extra quote:
```js
	$( '.vector-menu-dropdown, '.vector-menu-tabs' ).each( function(i) {
```

**XFDcloser-core and -beta line 21.** This is a minified/bundled build (one very long line). Translating it broke the bundle structure (error at column ~37,600). The so file is 213 KB; upstream is 699 KB. Minified code cannot be fixed by hand.

**Calculator line 1582.** A translated log message broke the string:
```js
console.log( "Waxaa la isku dayay in la cusboonaysiiyo beerta " + itemId ] oo aan lahayn caano" );
```

**libSettings line 2 (column 3120).** Minified build. A comma became a colon inside the code:
```js
return n=s,(i:[{key:"value",get:function(){…
```

## 4. How to restore, per gadget

General method for each page: open the upstream page at the revid in the table, choose **"View source" / `action=raw&oldid=<revid>`**, copy everything, and paste it over the so page. Edit summary: `Restore from <upstream page> revid <n>: previous content failed ResourceLoader parse (<error>)`. That records where the code came from, which the licence requires. Do **not** machine-translate code. Translate only text inside messages, and check the result parses before saving (section 5).

### 4.1 Twinkle (3 pages) and morebits: do these together

- Twinkle depends on `ext.gadget.morebits` and `ext.gadget.select2`. Twinkle cannot work until morebits is fixed.
- The 17 working so Twinkle modules were created on 25 Oct 2026 from en code. Mixing module versions from different dates can break Twinkle at runtime even when every file parses. So the table points to the **en revisions that were current on 25 Oct 2026** (picked with `rvstart=2026-10-25T00:00:00Z&rvdir=older`). INFERENCE: these are the closest match to what so copied. This could not be proven, because the so files are translated and cannot be compared to en line by line.
  - twinklewelcome: en 1364428170 (2026-07-16) — current en is 1388783713
  - twinklespeedy: en 1360882811 (2026-06-24) — same as current en
  - twinkletag: en 1371673041 (2026-08-27) — current en is 1391296616
  - morebits: en 1360882796 (2026-06-24) — current en is 1391296608
  - All four 25-Oct revisions PASS the espree ES2019 parse, and so do the current en revisions.
- Simpler and more consistent, but loses the Somali text: replace **all 20** Twinkle pages, plus morebits and select2, from current en at the same time.
- After restoring, those three modules will show English text until someone translates the strings carefully.
- **Ask the community first** whether Twinkle is wanted at all. Twinkle is configured for English Wikipedia (its speedy-deletion criteria, tag templates and welcome templates are enwiki's), so on so it will try to use templates that may not exist there. If nobody uses it, removing the line from `MediaWiki:Gadgets-definition` (current revid **311218**) is the safest fix.

### 4.2 Navigation_popups
Restore en 1386943006 in full. Popups works on any wiki without local configuration.

### 4.3 ProveIt-classic, MenuTabsToggle, libSettings
Restore in full from the en revids in the table. libSettings is a minified build, so restore it exactly, byte for byte. Its source and messages live at github.com/galobtter/libSettings.

### 4.4 ImageAnnotator
Restore Commons 1059094419. Note: Commons does **not** load this as a gadget called `ImageAnnotator` (`list=gadgets&gaids=ImageAnnotator` on Commons is empty, and its `load.php` returns `"missing"`). So the server-side ES2019 check could not be confirmed there; only espree was used (PASS). The tool is built around Commons' image-note templates. Ask whether anyone on so uses it before restoring; disabling it is a valid alternative.

### 4.5 XFDcloser-core and XFDcloser-core-beta
Restore en 1391117239 and 1391117233 (identical content today, 699,359 bytes). XFDcloser closes English Wikipedia's deletion discussions (AfD, TfD, …). Unless so has the same pages and templates, it cannot do anything useful there. Recommendation: remove it from `MediaWiki:Gadgets-definition` instead of restoring it. Ask first.

### 4.6 Calculator
Restore mediawiki.org `MediaWiki:Gadget-Global-Calculator.js` @ 8787480. That page is the shared source, and the so page's own header points to it. Calculator is **on by default** but only loads on pages in `Category:Pages using gadget Calculator`. That category is empty on so today (FACT), so no reader sees the error now. It is still worth fixing before someone uses it.

## 5. How to test without risk

Before saving a `MediaWiki:` page:
1. Paste the upstream code into your own `User:<name>/common.js` (or a subpage you load from it) and save. User scripts go through the same ES2019 check. If the browser console (F12) shows `Parse error … in User:<name>/common.js`, do not copy that code to the site page. Remove it from your `common.js` afterwards.
2. Locally (optional, what this note did): `node -e "require('espree').parse(require('fs').readFileSync('file.js','utf8'),{ecmaVersion:2019})"`.

After saving each site page:
3. Open `https://so.wikipedia.org/w/load.php?modules=ext.gadget.<id>&only=scripts&lang=so`. It must return code, not `mw.log.error("Parse error …")`.
4. Turn the gadget on in `Special:Preferences#mw-prefsection-gadgets`, reload a page, and check the console for errors.

## 6. Rollback, who can apply, where to post

- **Rollback:** each so page can be put back to its current revid (column "Current revid" in the table) from its history. Every one of those revisions is already broken, so rolling back only restores today's state. For `MediaWiki:Gadgets-definition`, the current revid is **311218**.
- **Who:** editing `MediaWiki:Gadget-*.js` needs `editsitejs`, which normally only **interface administrators** have. so has **1** interface administrator (FACT: `list=allusers&augroup=interface-admin`, 2026-12-18), who also created all of these pages. Find them at `Special:ListUsers/interface-admin`. Whether so sysops can edit `MediaWiki:Gadgets-definition` was NOT CHECKED. On ha, sysops can edit it, but group rights differ between wikis. If there is no local answer, ask a **global interface editor** at `m:Steward requests/Miscellaneous` and link the local discussion.
- **Where to post:** `Wikipedia:Goob` (so village pump, last edit 2026-12-06), and a short pointer on the interface administrator's user talk page. `MediaWiki talk:Gadgets-definition` exists (last edit 2023) and is a fine place for a copy.

## 7. Ready-to-post message (English; needs a Somali translation by a native speaker)

> **Heading:** 10 gadgets do not load: restore from the original source
>
> Hello. I checked all 115 gadgets with `load.php`. Ten of them return a JavaScript parse error, so they do nothing when turned on: Twinkle, morebits, Navigation popups, ImageAnnotator, ProveIt-classic, MenuTabsToggle, XFDcloser-core, XFDcloser-core-beta, Calculator and libSettings. (12 pages are broken; Twinkle has 3.)
>
> The cause is that the program code itself was translated, not only the messages. For example, in `Gadget-twinklewelcome.js` line 45 the `||` operator became `\vert{}\vert{}`. `Gadget-popups.js` stops in the middle of a line at line 3582, and the bundled XFDcloser and libSettings files are damaged.
>
> The original versions all pass MediaWiki's check. For each page I have listed the exact source and revision (English Wikipedia, Commons, or mediawiki.org for Calculator): [link to this note]. Twinkle and XFDcloser are set up for English Wikipedia, so it may be better to remove them from `MediaWiki:Gadgets-definition` unless someone here uses them.
>
> Only an interface administrator can edit these pages. Each current revision is listed for rollback. Could you restore them, or say which gadgets the community wants to keep? Thank you! ~~~~
