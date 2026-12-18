# B. Hausa hooked-letter spelling suggestions: research notes

Researched 2026-12-18. Nothing was edited on any wiki, and no login was used.
Labels: **FACT** = observed this session (source given); **INFERENCE** = reasoned from facts; **NOT CHECKED** = open.

Sources used:
- Source code: shallow clones of `mediawiki-extensions-VisualEditor` at `1ded2cb` and `mediawiki-extensions-CodeMirror` at `5209f9d` (both 2026-12-18), from the GitHub mirrors of Gerrit.
- Wikimedia site config: `operations-mediawiki-config` master, `wmf-config/InitialiseSettings.php` (IS) and `wmf-config/CommonSettings.php` (CS). `wmf-config/ext-VisualEditor.php` returned 404, so it no longer exists at that path.
- APIs: hawiki and enwiki, with User-Agent `survey-research-script/0.1`.

---

## 1. VisualEditor Edit Check "TextMatch" on hawiki

| Claim | Label | Evidence |
|---|---|---|
| Edit Check is on for all Wikipedias | FACT | IS: `'wgVisualEditorEditCheck' => [ 'default' => false, 'wikipedia' => true ]`. IS has no `hawiki` override (`grep -c hawiki IS.php` = 0). |
| The suggestions beta is available on all Wikipedias | FACT | IS: `'wgVisualEditorEnableEditCheckSuggestionsBeta' => [ 'wikipedia' => true ] // T415320`, and `visualeditor-editcheck-suggestions` is in `wgBetaFeaturesAllowList`. |
| **`textMatch` is a default (non-experimental) check on hawiki today** | FACT | https://ha.wikipedia.org/wiki/Special:EditChecks?uselang=en lists `textMatch` under "Default checks", with `showAsCheck: true`, `showAsSuggestion: true`, `maximumEditCount: false`, `minimumEditCount: false`. Code default: `TextMatchEditCheck.js:52-57`. |
| hawiki has no rules yet | FACT | API: `MediaWiki:Editcheck-config.json` on ha is `missing`. Control: the same query on enwiki returns the page (last revision 2026-12-17). So the check is loaded but has nothing to match. |
| The config source is the on-wiki message `editcheck-config.json`, merged over `$wgVisualEditorEditCheckDefaultConfig` | FACT | `editcheck/includes/ResourceLoaderData.php:23-32` |
| A rule can `import` `MediaWiki:Editcheck-config-<name>.json`. The import must be in the MediaWiki namespace and match `^Editcheck-config-.+\.json$`. | FACT | `TextMatchEditCheck.js:124-136`. Content is fetched with `action=query&prop=revisions` (`utils.js` `getMediaWikiJSON`). |
| `query` can be an object mapping wrong → correct | FACT | schema `editcheck-config.schema.json` `definitions.textMatchQuery`. Live example: enwiki `MediaWiki:Editcheck-config-textmatch-british-english.json` (464 pairs, `mode: "replace"`, `caseSensitive: true`). |
| Matching is whole-word, literal (unless `isRegExp`), and ignores case by default | FACT | `TextMatchEditCheck.js:337-341` (`SetTextFinder`, `wholeWord: true`). `caseSensitive` is undefined unless set (`:696`). |
| With the default `preserveCase`, `Kasar` → `Ƙasar` | FACT/INFERENCE | `preserveCase` defaults to `!caseSensitive` (`:699`) and calls `mw.editcheck.applyCase` (`:374`). Node test: `'Ƙ'.toLowerCase()==='ƙ'`. Did not test `applyCase` itself. |
| The collator does not merge plain and hooked letters | FACT | `TextMatchEditCheck.js:27-28` uses `Intl.Collator(lang, {sensitivity:'accent'})`. Node, locale `ha`: `compare('kasar','ƙasar') = -1`, `compare('daya','ɗaya') = -1`, `compare('Kasar','kasar') = 0`, and **`compare('ʼya','ƴa') = 0`**: CLDR Hausa treats ʼy and ƴ as equal. |
| Saves of the config pages are validated against the JSON schema | FACT | `editcheck/includes/Hooks.php:136-178`. Import pages are validated against `textMatchRuleInline`. |
| **Check mode (default): only text the user changed in this session is flagged.** | FACT | `isUsableRange` requires the match to touch `getModifiedContentRanges` (`TextMatchEditCheck.js:269-271`). Without suggestions, an empty history gives `[]` (`BaseEditCheck.js:714-716`). |
| Suggestion mode: the whole article is scanned | FACT | `BaseEditCheck.js:720-723`, "In suggestion mode, this will return all content ranges". Suggestion mode is a Beta Feature (opt-in) on Wikipedias. |
| The check runs on edit only, not before save | FACT | `onDocumentChange` (`:427`). `onBeforeSave = null` (`:433`). |
| **Not in the source editor** (neither the 2010 nor the 2017 wikitext editor) | FACT | `controller.js:239-244`: `if ( this.surface.getMode() !== 'visual' ) return;` |
| Mobile VE | INFERENCE | A mobile dialog exists (`MobileEditCheckDialog.js`, `OO.ui.isMobile()` branches in `controller.js`, and `controller.js:76-79`: suggestions visible by default on mobile when available). Did not check whether MobileFrontend's VE target loads `ext.visualEditor.editCheck` on hawiki. **NOT CHECKED** on a device. |
| What the user sees | FACT (code) | The matched word is highlighted, and a card appears (desktop sidebar or gutter, mobile dialog) with the rule `title` and `message`, the prompt `editcheck-textmatch-replace` ("Replace "$1" with "$2"?"), and the buttons **Replace** or **Dismiss** (`:59-74`, `:207-215`). Nothing is replaced automatically. "Replace" calls `insertContent` only on click (`:442-447`). |
| Hausa UI strings exist | FACT | `editcheck/i18n/ha.json` has 150 of 175 en keys, including `editcheck-textmatch-replace`, `editcheck-dialog-action-replace` and `editcheck-dialog-action-decline`. |
| A rule's `config` can also set `hasTemplate`, `ignoreQuotedContent`, `ignoreSections` and similar | FACT | enwiki british-english import. Schema `textMatchRuleConfig` extends `baseEditCheckConfig`. |
| Who can edit `MediaWiki:Editcheck-config*.json` | FACT | ha `meta=siteinfo&siprop=usergroups`: **`sysop` has `editsitejson` + `editinterface`**. `interface-admin` has those plus `editsitejs` and `editsitecss`. **Any of the 19 hawiki admins can publish the word list. No interface admin is needed.** |
| Editor defaults on hawiki | FACT | ha `meta=userinfo&uiprop=options` (anon defaults): `visualeditor-editor=visualeditor`, `usebetatoolbar=1`, **`usecodemirror=false`**. |

**Conclusion for VE (INFERENCE, well supported):** in VisualEditor, B is a configuration and word-list job, not a gadget. The work is two pages, both editable by a hawiki admin:
- `MediaWiki:Editcheck-config.json`: `{"textMatch":{"matchRules":{"hausa-hooked-letters":{"import":"MediaWiki:Editcheck-config-textmatch-hausa-hooked.json"}}}}` (`matchRules` is the current key; `matchItems` is still accepted, `:178-179`).
- `MediaWiki:Editcheck-config-textmatch-hausa-hooked.json`: `{"title":"…","message":"…","mode":"replace","query":{"kasar":"ƙasar",…},"config":{"ignoreQuotedContent":true}}`.

Because of check-mode scoping, it suggests fixes only for words the editor typed in this session, which is the polite default. Old text is flagged only for users in suggestion mode.

## 2. Source (wikitext) editor

| Claim | Label | Evidence |
|---|---|---|
| ruwiki wfTypos is a plugin of the Wikificator gadget. It is a single generated JS file of ~600 `r(/regex/g,'repl')` calls, built from `Project:AutoWikiBrowser/Typos` by `MediaWiki:Gadget-wfTyposUpdate.js` | FACT | ruwiki `list=gadgets` shows `wfTypos`, `wfTyposUpdate` and `wikificator`. `MediaWiki:Gadget-wfTypos.js` (602 lines), header comment and `window.wfPlugins.push(function(txt,r){…})`. wfTyposUpdate strips `<Typo word=".." find="` and splits on `" replace="` (lines 35-36). |
| Wikificator **applies all replacements at once** when the button is clicked, through `$input.textSelection('getContents'/'setContents')` | FACT | ruwiki `MediaWiki:Gadget-wikificator.js` lines 366-368 and 401-406 |
| The user reviews the result in "Show changes". There is no per-word suggestion step. | INFERENCE | follows from the code above |
| AWB Typos format | FACT | enwiki `Wikipedia:AutoWikiBrowser/Typos` (539,934 bytes, 4,277 `<Typo` lines). Example: `<Typo word="Acclamation" find="\b([aA])c(?:clai|la)mation(s)?\b" replace="$1cclamation$2" />`. `find` is a .NET regex. |
| hawiki has no Typos page | FACT | ha `Project:AutoWikiBrowser/Typos` is `missing`. Control: the same title on enwiki exists (539,934 bytes). The search `insource:"Typo word"` was blocked by rate limiting, so it is **NOT CHECKED**. |
| hawiki gadgets today | FACT | ha `list=gadgets`: `WikimediaHausaApp`, `RTRC`, `Twinkle`. No spelling tool. |
| **CodeMirror is not on by default on hawiki** | FACT | CS: `$wgDefaultUserOptions['usecodemirror'] = false;` ("opt-in globally"). Only `enwiki` gets conditional defaults (new accounts after 2026-09-14 and logged-out users). The ha anon option is `usecodemirror=false`. **The brief's premise that CodeMirror 6 is the default does not hold for hawiki.** Most source edits there use a plain textarea (WikiEditor). |
| Supported CodeMirror 6 integration point: `mw.hook('ext.CodeMirror.ready').add(cm => cm.applyExtension(ext))`, marked `@stable to call` | FACT | CodeMirror `resources/codemirror.js:93-95`, `:1261` (fires), and `:1469-1473` (`applyExtension` → `StateEffect.appendConfig`). There is also a toggleable variant: `cm.extensionRegistry.register(name, ext, cm.view)` (`codemirror.extensionRegistry.js:29-39`). |
| `ext.CodeMirror.lib` exports `Decoration`, `MatchDecorator`, `ViewPlugin`, `EditorView` and `linter` | FACT | `resources/lib/codemirror.bundle.lib.js` (`exports.X =`). A gadget can build a `MatchDecorator` highlight or a `linter` diagnostic (with an "action" button) without bundling CodeMirror. |
| A plain `<textarea>` cannot style individual words | FACT (web platform) | Any textarea UI has to be a list or panel next to the editor ("3 possible misspellings: kasar → ƙasar [select] [fix]"). It can use `$textarea.textSelection('setSelection')` and `'encapsulateSelection'`, which also work under CodeMirror (as Wikificator does). |

## 3. Word-list generation (reproducible)

Corpus options:
- **CirrusSearch API counts.** Fine for checking about 50 pairs. Search is rate-limited hard: this session got repeated HTTP 429 from both `urllib` and `curl`, even at one request per 5 s with 60–480 s back-off, probably because other sessions share the IP. Not usable for discovering pairs.
- **Dump (recommended).** https://dumps.wikimedia.org/hawiki/latest/ `hawiki-latest-pages-articles.xml.bz2` = **191,843,884 bytes (~183 MiB), dated 01-Dec-2026** (FACT, directory listing). The multistream variant is 198,421,015 bytes. Not downloaded; downloading needs the user's OK.

Algorithm (one Python script, standard library plus `mwparserfromhell` if it is vetted, or regex stripping):

1. Stream the bz2 XML and keep `ns=0`, non-redirect pages. Strip templates, refs, links' targets (keep labels), tables and URLs. Lowercase with `str.lower()`, which maps Ɓ Ɗ Ƙ Ƴ to ɓ ɗ ƙ ƴ (FACT: Node check, and the same in Python).
2. Normalise:
   - NFC. ɓ ɗ ƙ ƴ are atomic code points (U+0253, U+0257, U+0199, U+01B4) with no decomposition (FACT: `'ƙ'.normalize('NFD').length === 1`). NFC matters only for stray combining marks.
   - Fold the apostrophe variants `' ’ ʻ` → `ʼ` (U+02BC) **for counting only**. The Nigerian standard writes ʼy with U+02BC. The Niger standard uses ƴ.
3. Tokenise on `[^\wʼ]+`, keeping `ʼ` inside words.
4. Count every token. For each token containing ɓ, ɗ, ƙ or ƴ/ʼy, derive the plain form (ɓ→b, ɗ→d, ƙ→k, ƴ/ʼy→y or 'y).
5. Keep the pair `plain → hooked` only if all of these hold:
   - (a) `count(hooked) ≥ 5 × count(plain)`, or the plain form is a known error.
   - (b) `count(hooked) ≥ 20`.
   - (c) Exactly one hooked form maps to that plain form. If both `ɗan` and `dan` are real words, or `kasa` can be both `ƙasa` and `kasa`, drop it.
   - (d) The plain form is not in a stop-list: English and other loanwords, personal names, place names, and codes. `dan` is an English name and also a Hausa word in its own right, and `bata`/`ɓata` are both words. Any pair a reviewer marks "both valid" goes on the stop-list.
6. Output a CSV `plain,hooked,count_plain,count_hooked,example_titles` for **Hausa-speaker review**. Only reviewed rows go into the JSON `query`. Inflected forms are separate keys, because matching is whole-word only.
7. Re-run after each dump to track progress. It can be repeated: pin the dump date in the output.

Counts gathered (namespace 0, `srlimit=1`, `srinfo=totalhits`):

| Pair | hooked | plain | Source |
|---|---|---|---|
| ƙasar / kasar | 30,664 → **37,049** today | 18,981 | brief. Today's `ƙasar` count was FACT, API 2026-12-18; the difference may be a different query form. The top snippet for `ƙasar` reads "Ƙasar Ingila a kasar Turai", **mixed spelling inside one article**. |
| ɗaya / daya | 39,205 | 22,260 | brief, not re-measured |
| ɓangare / bangare | 14,207 | 6,583 | brief, not re-measured |
| ƙarni / karni | 8,136 | 7,770 | brief, not re-measured |
| ɗan / dan | 52,094 | 19,707 | brief. **High false-positive risk** (English "Dan", names) |
| kasa, kungiya, dalibai, kauye, dauki, kwallon, bata, 'yan/ʼyan/ƴan | — | — | **NOT CHECKED**: blocked by HTTP 429 after the first query. Get these from the dump instead. |

| ƙasa / kasa | **93,814** | NOT CHECKED | FACT, API 2026-12-18. The top snippet highlights both `Ƙasa` and `ƙasar` for the query `ƙasa`. |

**Warning (FACT):** searching `ƙasa` also highlights `ƙasar`. CirrusSearch totals therefore count *articles matching a fuzzy or stemmed query*, not exact word occurrences. Use them only as rough signals. The dump count (exact tokens) is the source of truth for the list.

Search folding (INFERENCE): the different totals and the snippet highlighting only `Ƙasar` suggest CirrusSearch on ha does not fold ƙ to k, so the counts measure what they appear to. `action=cirrus-settings-dump` is not available on ha, so this is NOT CHECKED directly.

## 4. Existing Hausa spellcheck resources

| Resource | Licence | Label |
|---|---|---|
| kasahorow "Hausa Spelling Dictionary" Firefox add-on (v0.2.3, updated 2024-04-25) | **No licence stated**: AMO API `license: null` (https://addons.mozilla.org/api/v5/addons/addon/hausa-spelling-dictionary/) | FACT. Not reusable without permission. |
| OpenOffice linguistic component listing for Hausa (Fedora wiki) | Informally "assume GPLv3" from private correspondence; no licence file | FACT (search summary of https://www.fedoraproject.org/wiki/OpenOffice.org/LinguisticComponents). Too weak to rely on. |
| HausaNLP catalogue and datasets (https://github.com/hausanlp, catalog.hausanlp.org) | Mixed. Naija-Lex is CC BY-NC-SA 4.0 (non-commercial, **incompatible** with CC BY-SA wiki content) | FACT from search results. Did not find a hooked-letter word list. |
| 2014 Hausa spell-checker paper (https://aclanthology.org/W14-6506/) | academic, no data licence seen | NOT CHECKED |

Best-practice recommendation: build the list from hawiki's own text (CC BY-SA 4.0, so no licence issue) and have Hausa speakers confirm it. External lists can be cited as cross-checks only.

## 5. Who can act on hawiki

| Item | Value | Evidence |
|---|---|---|
| interface-admin | **1** (Ammarpad) | FACT, `list=allusers&augroup=interface-admin` |
| sysop | **19** | FACT, `list=allusers&augroup=sysop` (the earlier README said 20; it is 19 today) |
| sysop rights include `editsitejson` and `editinterface` | yes | FACT, `siprop=usergroups` |
| AWB/Typos-equivalent page | none | FACT (missing; enwiki control exists) |

A gadget (JS) needs the single interface admin to install it in `MediaWiki:Gadgets-definition` and `MediaWiki:Gadget-*.js`. The Edit Check JSON needs any one of the 19 admins.

---

## Recommended design for a 1-day build

**Do both, but in priority order: Edit Check config first (most of the value, no code), then a small source-editor gadget.**

1. **Edit Check TextMatch config (primary, roughly half a day including the list).**
   - Deliverables: the generator script (section 3), a reviewed CSV, and the two JSON pages drafted in the repo: `Editcheck-config.json` with the import, and `Editcheck-config-textmatch-hausa-hooked.json` with `mode: "replace"`, a Hausa `title`/`message` written by a speaker, and `config.ignoreQuotedContent: true`.
   - Validate locally against `editcheck-config.schema.json` before handing over.
   - A hawiki admin publishes after community discussion at the Hausa village pump. We do not post.
   - Demo with a test page: type "kasar", see the card, click Replace.
   - Covers VE desktop and (INFERENCE) mobile VE. Suggestions only. Old text is only flagged for suggestion-mode users.
2. **Source-editor gadget (secondary, the rest of the day).**
   - Reads the *same* JSON page through `action=query&prop=revisions`. One word list, two front ends, so the lists cannot drift.
   - On a button ("Duba haruffa" / check letters), lists the matches with counts, plus "select" (scroll to it with `textSelection('setSelection')`) and "replace this one".
   - Works on a plain textarea and on CodeMirror. When `ext.CodeMirror.ready` fires, also add a `MatchDecorator` underline through `cm.applyExtension` (stable API).
   - It never auto-replaces and never makes bulk replacements without a per-item click.
   - It ships as an opt-in gadget, which needs the 1 interface admin. Until then it can be tested as a user script.
3. Not recommended: an AWB Typos page or a Wikificator-style bulk replace. Its regex format is .NET-specific, and its UX is all-at-once replacement, which conflicts with "never auto-replace".

## Risks

- **False positives** where both forms are real words or names (`dan`/`ɗan`, `bata`/`ɓata`, `kasa`?). Mitigation: rule (c)/(d) filtering, speaker review, `Dismiss` is always available, start with a small high-confidence list (~50–200 pairs).
- **Regional orthography.** Niger uses ƴ and Nigeria uses ʼy. Do not "correct" one to the other. The collator already treats `ʼya` = `ƴa` (FACT), so a key for one may match the other: test before including any y-pairs, or leave them out of v1.
- **Check-mode scope.** Most editors will see suggestions only for words they type. If the goal is fixing the backlog, that needs suggestion mode (a beta, opt-in) or a separate maintenance list. That would be a separate feature and must not use bots without community approval.
- **Source editor is the bigger audience for experienced editors and has no Edit Check** (FACT `controller.js:239`). The gadget needs the single interface admin, which makes it a bus-factor-1 dependency.
- **Mobile VE behaviour is unverified** (INFERENCE only). Test on a device before claiming it.
- **Edit Check is under active development** (`matchItems` → `matchRules` rename T424678, `caseSensitive` moved T426004). Pin to documented schema fields and re-validate on save. The save hook does this server-side.
- **Rate limits.** Do not build anything that queries CirrusSearch per word at edit time. Load one JSON page per session, which is what TextMatch already does.
- **Governance.** The list must be owned on-wiki by Hausa speakers. A hackathon team must not publish it without a village-pump discussion and admin action. Licence: generate from hawiki text only. Do not import the kasahorow list (no licence).
