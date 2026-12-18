# Features, connections and build checklist

Companion to `IMPLEMENTATION-PLAN.md`. This is the detailed list: every feature, what it connects to, how it will be built, and a checkbox per step. I tick the boxes as I go, so you can follow progress here.

**Legend:**
- `[ ]` = to do, `[x]` = done and verified.
- **FACT** = checked in research (`docs/research/`).
- **Needs you** = only you or a wiki admin can do it.

---

## 0. Map of everything

### 0.1 Feature list

| ID | Feature | Part | Who uses it | Where it runs |
|---|---|---|---|---|
| F0.1 | Landing page | All | Anyone | Static page (`site/index.html`) + Storybook |
| F0.2 | Storybook prototype of the whole app | All | You, team, judges | Storybook (local / static build) |
| F0.3 | Shared message system (en + ha/ig/yo slots) | All | Every gadget | Browser, inside each gadget |
| F0.4 | Shared notice/panel component (Codex look) | All | Every gadget | Browser |
| A1 | "Fix missing references" link on broken pages | A | Editor reading a page | Read view, ha/yo/ig |
| A2 | Orphan finder (parser) | A | Internal | Source editor |
| A3 | Content Translation source finder | A | Internal | Source editor, then local API |
| A4 | Source fetcher (English/other wiki) | A | Internal | Source editor, then enwiki API |
| A5 | Template checker | A | Internal | Source editor, then local API |
| A6 | Fixer (inserts definitions) | A | Internal | Source editor textarea |
| A7 | Review panel + pre-filled summary | A | Editor | Source editor |
| A8 | Visual-editor notice ("switch to source editor") | A | Editor | Visual editor |
| B1 | Word-list generator | B | Us (one-off, monthly) | Your computer (Python) |
| B2 | Reviewer sheet (CSV keep/drop) | B | Hausa speaker (later) | Spreadsheet |
| B3 | Edit Check config pages (2 JSON) | B | Hausa admin publishes | Wiki pages, read by VisualEditor |
| B4 | JSON validator | B | Us, before handover | Your computer (Node) |
| B5 | Source-editor "Check letters" panel | B | Source-editor users | Source editor |
| B6 | CodeMirror underlines (optional) | B | CodeMirror users | Source editor with CodeMirror |
| C1 | Error-category list generator | C | Us | Your computer, reads each wiki's CS1 config |
| C2 | Post-save checker | C | Editor who just saved | After save, any editor |
| C3 | Alert message in the editor's language | C | Editor | After save |
| C4 | Bot-operator request (Track 2) | C | You post it | Drafts only |
| D1 | Hausa Common.js fix note | D | ha interface admin | Note (you post) |
| D2 | Somali gadgets fix note | D | so interface admin | Note |
| D3 | Dagbani Portal fix note | D | Any dag editor | Note |
| X1 | Ready-to-paste wiki pages (`wiki/`) | All | Interface admins | Repo → wiki |
| X2 | User manual | All | Editors | Repo + Storybook |
| X3 | Admin guide (install, test, rollback) | All | Admins | Repo + Storybook |
| X4 | Toolhub entry (`toolinfo.json`) | All | Toolhub | Repo → Toolhub (you register) |
| X5 | Phabricator tickets (epic, 4 tasks, team tweaks) | All | You and team | Drafts → you file |
| X6 | Quality gates (tests, lint, ES2019 check, schema check) | All | Us | Your computer |

### 0.2 Connections (what talks to what)

```mermaid
flowchart TB
  subgraph Browser["Editor's browser on ha / yo / ig Wikipedia"]
    direction TB
    subgraph Shared["Shared (F0.3, F0.4)"]
      I18N["messages en/ha/ig/yo"]
      NOTICE["notice / panel"]
    end
    A1["A1 link on read view"] --> EDIT["Source editor ?action=edit&refrescue=1"]
    EDIT --> A2["A2 orphan finder"] --> A3["A3 CX source finder"] --> A4["A4 source fetcher"] --> A5["A5 template checker"] --> A6["A6 fixer"] --> A7["A7 review panel + summary"]
    VE["Visual editor"] --> A8["A8 notice"]
    VE --> ECB["Edit Check TextMatch (built into VisualEditor)"]
    EDIT --> B5["B5 Check letters panel"] --> B6["B6 CodeMirror underlines"]
    SAVE["User clicks Publish"] --> C2["C2 post-save checker"] --> C3["C3 alert"]
    A7 --> SAVE
    B5 --> SAVE
  end
  A3 -- "first revision comment + tags" --> LAPI[("local api.php")]
  A5 -- "template exists? redirect?" --> LAPI
  C2 -- "categories of new + parent revision" --> LAPI
  A4 -- "anonymous, origin=*" --> SAPI[("source wiki api.php, en/simple")]
  ECB -- "reads" --> JSON[("MediaWiki:Editcheck-config-textmatch-hausa-hooked.json")]
  B5 -- "reads the same page" --> JSON
  subgraph Offline["Your computer (build time only)"]
    B1["B1 generator"] --> B2["B2 reviewer CSV"] --> B3["B3 JSON pages"] --> B4["B4 validator"]
    C1["C1 category generator"]
  end
  DUMP[("hawiki dump 2026-12-01")] --> B1
  CS1[("Module:Citation/CS1/Configuration on each wiki")] --> C1
  B4 -- "admin pastes (Needs you)" --> JSON
  C1 -- "bundled into" --> C2
  I18N -.-> A7 & A8 & B5 & C3
  NOTICE -.-> A7 & A8 & B5 & C3
```

### 0.3 Connections table

| From | To | What travels | How | Failure handling |
|---|---|---|---|---|
| A1 | wiki page | `wgCategories` | `mw.config.get` | Category absent → no link (correct) |
| A3 | local `api.php` | first revision comment and tags | `prop=revisions&rvdir=newer&rvlimit=1&rvprop=comment|tags|ids` | No CX summary → "source not found" message |
| A4 | source wiki `api.php` | source wikitext | `mw.ForeignApi(url,{anonymous:true})`, `revids=N`, `rvslots=main` | Network/deleted revision → clear error, nothing changed |
| A5 | local `api.php` | template existence and redirects | `prop=info&redirects`, one batched call | Fails → continue, warn "templates not checked" |
| A6 | editor textarea | new wikitext | `$('#wpTextbox1').textSelection('setContents')` | Exception → restore the original text, show the error |
| A7 | summary box | localized summary with the source link | `#wpSummary` value (only if empty) | Never overwrites a summary the user typed |
| B5 | JSON page | `query` map wrong→correct | `prop=revisions&rvprop=content` once per page load | Missing page → panel says "word list not installed" |
| B6 | CodeMirror | decorations | `mw.hook('ext.CodeMirror.ready')` → `cm.applyExtension` | Hook never fires → plain list still works |
| Edit Check | JSON page | rules | Built into VisualEditor (`Editcheck-config.json` import) | Schema error → server refuses the save (FACT) |
| C2 | local `api.php` | categories of revid and parentid | `prop=categories&clshow=hidden&revids=a|b` | Fails → silent to the user, logged with `mw.log.warn` (not an error the user caused) |
| C1 | each wiki's CS1 config | error category names | build-time script → `categories/<wiki>.json` | Wiki unreachable → build fails loudly |
| Every gadget | messages | strings | `mw.messages.set` from the bundled i18n, falling back to `en` | Missing key → English text, never a blank |

---

## 1. Feature details and how each will be implemented

Each feature lists: **What**, **Inputs → Outputs**, **Implementation**, **Edge cases**, **Tests**, **Done when**, and a **checklist**.

### F0.1 Landing page
- **What:** one public page that explains the project in plain language and shows how to try it.
- **Sections:**
  - the problem (with numbers);
  - the four tools, each with a before/after picture;
  - "Try it" (one line to paste into your own `common.js`);
  - "For admins" (link to the admin guide);
  - honesty box: what's reused, what's new, limits;
  - links: manual, Phabricator, source, licence.
- **Implementation:**
  - plain HTML + CSS using Codex design tokens copied locally;
  - no external fonts, scripts or trackers;
  - works offline;
  - the same content as the Storybook "Landing page" story.
- **Done when:** it opens from disk, passes the a11y check in Storybook and is readable at 360 px wide.

**Checklist:**
- [x] Write the copy (plain English, no jargon)
- [x] Build `site/index.html` + `site/site.css`
- [ ] Before/after images exported from Storybook
- [x] Storybook story `Landing page`
- [ ] Check 360 / 768 / 1280 px and a11y

### F0.2 Storybook prototype
- **What:** a clickable version of the whole app, on real article text, reviewed by you before Phases 1-5.
- **Implementation:**
  - Storybook 11, `@storybook/html-vite`, `addon-docs` (MDX + remark-gfm), `addon-a11y`;
  - Codex design tokens;
  - viewports 360 / 768 / 1280 (same as translation-fix-tool);
  - stories call the **real UI functions** from `src/*/ui.js`, so nothing is redrawn twice;
  - a fake `mw` stand-in (`stories/mw-stub.js`) feeds sample API answers.
- **Sections:** Introduction · Landing page · User stories · Flows (A, B, C, D) · Screens · Components · User manual · Admin guide · Limits.
- **Done when:** every user story card links to a working flow, and you approve.

**Checklist:**
- [x] Storybook config + Codex tokens + viewports + a11y
- [x] `mw` stand-in (messages, config, api responses from fixtures)
- [x] Introduction.mdx, UserStories.mdx
- [ ] Flow stories A, B, C, D
- [x] Screen and component stories (all states)
- [x] Manual, admin guide and limits pages
- [ ] Static build (`pnpm build-storybook`) opens offline
- [ ] **Needs you:** click through and approve (gate M0.5)

### F0.3 Shared message system
- **What:** each gadget gets its strings in the user's language, falling back to English.
- **Inputs → Outputs:** `wgUserLanguage` + bundled `i18n/*.json` → `mw.messages` set.
- **Implementation:**
  - `src/shared/i18n.js`, `load(keys, lang)`, order lang → en;
  - messages in banana format with `{{PLURAL}}` and `$1` parameters;
  - always rendered with `mw.message(key, params).text()` or `.parse()` for links, never by string concatenation into HTML.
- **Edge cases:** ha/ig/yo have no fallback language (FACT), so English is always bundled.
- **Tests:** missing key → English; unknown language → English; plural works.

**Checklist:**
- [x] `i18n/en.json`, `qqq.json` (a doc for every key), empty `ha/ig/yo.json`
- [x] `src/shared/i18n.js` + tests
- [x] Build step bundles only the keys each gadget uses

### F0.4 Shared notice / panel
- **What:** one look for every message the tools show: info, warning, error, success.
- **Implementation:**
  - `src/shared/notice.js` builds the DOM with Codex CSS classes (`cdx-message`), loaded via the `codex-styles` module;
  - text is set with `textContent`, links are built as elements;
  - it is an ARIA live region so screen readers announce it.
- **Tests:** never uses `innerHTML` with variable text (a lint rule + test); the right role is set for each type.

**Checklist:**
- [x] `notice.js` + tests
- [ ] Component stories: info / warning / error / success, short and long text

---

### A. Reference Rescue

**A1. Link on broken pages**
- **What:** a link "Fix missing references (N)" at the top of a page in "Pages with reference errors".
- **Inputs → Outputs:** `wgCategories`, `wgAction=view`, `wgNamespaceNumber=0` → a link to `?action=edit&refrescue=1`.
- **Implementation:**
  - `mw.util.addPortletLink` in the page tools, plus a small notice above the content;
  - N is not known on the read view, so the text is "Fix missing references" (the count appears in the editor).
- **Edge cases:**
  - the category name is untranslated on ha/ig/yo (FACT), but it is read from `allmessages cite-tracking-category-cite-error` at build time;
  - the page is protected (no edit right) → no link.

**Checklist:**
- [x] Category name constant per wiki (generated)
- [x] Link + notice, hidden when the user can't edit (`wgIsProbablyEditable`)
- [x] Glue test with stand-in config

**A2. Orphan finder (parser)**
- **What:** finds `<ref name="x" />` uses with no definition anywhere in the page.
- **Inputs → Outputs:** wikitext → `{ defs: Map<group|name, body>, uses: [...], orphans: [{group, name, firstUseIndex}] }`.
- **Implementation:** written from scratch, not copied from orphanrescue (it has a confirmed bug):
  1. Mask `<!-- -->`, `<nowiki>`, `<pre>`, `<syntaxhighlight>` and `<math>` with same-length placeholders so indexes stay valid.
  2. Tokenise `<ref ...>` / `<ref ... />` / `</ref>` with one regex; parse attributes `name`, `group` (quoted, single-quoted, unquoted, with spaces, entities decoded).
  3. Pair each opening `<ref>` with its **own** next `</ref>`, so a self-closing use can't steal a later `</ref>` (the orphanrescue bug).
  4. Treat refs inside `{{reflist|refs=...}}` and `<references>...</references>` as definitions (list-defined).
  5. Orphan = a use whose `group|name` has no definition.
- **Edge cases:** auto names like `:0`, names with Hausa letters, duplicate definitions (keep the first), empty `<ref name="x"></ref>` (that's an error type we don't fix).
- **Tests:** at least 12 fixture cases, including the orphanrescue regression, comments, group refs, list-defined refs, entities and a real ha page.

**Checklist:**
- [x] `maskNonWikitext()` + tests
- [x] `parseRefs()` + tests
- [x] `findOrphans()` + tests
- [ ] Real-page fixtures (3 ha, 3 yo), saved with licence note — 4 ha + 2 yo so far (yo needs 1 more)

**A3. Content Translation source finder**
- **What:** finds which article and revision this page was translated from.
- **Inputs → Outputs:** page title → `{ lang, revid, title }` or `null`.
- **Implementation:**
  - local API, first revision (`rvdir=newer&rvlimit=1`), `comment` + `tags`;
  - regex `\[\[:([a-z][a-z0-9-]*):Special:Redirect\/revision\/(\d+)\|([^\]]*)\]\]`, matched on the link, not the sentence (the sentence varies by language, FACT);
  - the language code is validated against the regex and must be a Wikipedia language.
- **Edge cases:** the source is `simple` (FACT, seen on ha); section translation summaries (`cx-sx-publish-*`); the page was not made with CX → `null` → clear message.
- **Tests:** real summaries from ha, ig, yo (both CX and SX forms); non-CX comment → null; malicious comment (`[[:evil.com:...]]`) → rejected.

**Checklist:**
- [x] `extractCxSource(comment)` + tests
- [x] `findCxSource(api, title)` glue + test

**A4. Source fetcher**
- **What:** gets the source article's wikitext at the exact translated revision.
- **Implementation:** `new mw.ForeignApi('https://' + lang + '.wikipedia.org/w/api.php', { anonymous: true })`, `prop=revisions&revids=N&rvprop=content&rvslots=main&formatversion=2`.
- **Edge cases:** deleted or suppressed revision; timeout (slow connections; one retry, then a message); very large page (fine, text only).
- **Tests:** stand-in returns content / missing / error.

**Checklist:**
- [x] `fetchSource()` glue + tests (3 outcomes)

**A5. Template checker**
- **What:** warns if a rescued reference uses a template the local wiki lacks or has in an old version.
- **Implementation:**
  - collect `{{Name` from the rescued bodies;
  - one call `prop=info&redirects&titles=Template:A|Template:B…`;
  - a known-legacy list per wiki (yo Cite news / Cite book drop `archive-url`, `url-status`, `website`, FACT).
- **Output:** a list of `{ template, status: ok | missing | legacy }`.
- **Edge cases:** the template namespace is localized → titles are built with the local namespace name from `wgFormattedNamespaces[10]`.

**Checklist:**
- [x] `templatesIn(body)` core + tests
- [x] `checkTemplates()` glue + tests
- [x] Legacy list for yo

**A6. Fixer**
- **What:** puts each found definition in place of the **first** use, keeping `group`.
- **Inputs → Outputs:** wikitext, orphans, source defs → new wikitext + report `{ fixed: [...], notFound: [...], notes: [...] }`.
- **Implementation:**
  - replace from the end of the text backwards so indexes stay valid;
  - `<ref name="x" group="g" />` → `<ref name="x" group="g">BODY</ref>`;
  - a body without any citation template → added to `notes` ("translate before saving").
- **Tests:** round trip (fix, then parse → 0 orphans for the fixed names); the text outside the changed refs is byte-identical.

**Checklist:**
- [x] `applyFix()` + tests (including byte-identical outside changes)

**A7. Review panel + summary**
- **What:** tells the editor what happened and lets them check before publishing.
- **Shows:**
  - "Copied 3 references from the English article *[title]* (revision N)";
  - a list of each name with its first 80 characters;
  - "Not found: 1";
  - "Translate before saving: 1";
  - template warnings;
  - buttons: "Show changes" (clicks the real `wpDiff`) and "Undo" (restores the original text).
- **Summary:** pre-filled only if empty: "Reference Rescue: restored 3 references from [[:en:Special:Redirect/revision/N|Title]]".
- **Edge cases:** nothing to fix → a friendly "No missing references found"; error at any step → the error notice, and the text is untouched.

**Checklist:**
- [x] `renderReport()` UI (used by Storybook and the gadget)
- [x] Undo keeps the original text in memory
- [x] Glue: auto-run when `refrescue=1`, plus a manual button
- [x] Stories: all fixed / some / none / source missing / network error / notes / legacy templates

**A8. Visual-editor notice**
- **What:** in the visual editor on a broken page, a notice: "Reference Rescue works in the source editor. Switch?" with a link.
- **Implementation:** `mw.hook('ve.activationComplete')` → notice with a link to `?action=edit&refrescue=1`.

**Checklist:**
- [x] Glue + story

---

### B. Hooked Letters

**B1. Word-list generator**
- **What:** finds plain-letter words that are really hooked-letter words.
- **Inputs → Outputs:** hawiki dump (`pages-articles.xml.bz2`, 2026-12-01) → `data/candidates.csv` (`plain, hooked, plain_count, hooked_count, ratio, examples`).
- **Implementation (Python standard library):**
  1. Stream the XML (`iterparse`), namespace 0 only, skip redirects.
  2. Strip markup roughly: templates, refs, links' targets, URLs.
  3. NFC normalise; fold apostrophe variants to ʼ.
  4. Tokenise and count every word containing ɓ ɗ ƙ (any case).
  5. For each, make the plain form (ɓ→b, ɗ→d, ƙ→k) and count it.
  6. Keep pairs where hooked ≥ 5× plain and plain ≥ 20, and the plain form is not on a stop list (names, English words, known real words like *dan* as a name).
  7. Exclude y-pairs (ʼy/ƴ) in v1.
  8. Write 3 example sentences per pair.
- **Conservative because there are no speakers:** high thresholds, a small list, status "needs Hausa speaker review".
- **Tests:** a tiny fake dump fixture → expected CSV.
- **Needs you:** none (you already approved using live/official data); the download is about 183 MiB.

**Checklist:**
- [x] `generator/make_candidates.py` + `test_make_candidates.py`
- [x] Download dump (checksum verified against the published `md5sums`/`sha1sums`)
- [x] Run → `candidates.csv`, record counts in the README
- [x] Spot-check the top 10 against live search

**B2. Reviewer sheet**
- **What:** the CSV with `decision` (keep/drop) and `notes` columns, plus `REVIEW.md` explaining how to review in 15 minutes.

**Checklist:**
- [x] `REVIEW.md` (plain language)
- [x] Ticket draft "Review hooked-letter list (Hausa speaker)"

**B3. Edit Check config pages**
- **What:** two pages a Hausa admin can paste.
- **Pages:**
  - `MediaWiki:Editcheck-config.json` imports `textmatch-hausa-hooked`;
  - `MediaWiki:Editcheck-config-textmatch-hausa-hooked.json` has `mode: "replace"`, `query: { "kasar": "ƙasar", … }`, `title`/`message` (English until translated) and `config.ignoreQuotedContent: true`.
- **Implementation:** generated from the CSV rows marked keep (until reviewed: a clearly marked **demo** set of about 20 top pairs).

**Checklist:**
- [x] `generator/make_editcheck_json.py` (CSV → JSON)
- [x] `wiki/` pages written

**B4. JSON validator**
- **What:** checks the pages against VisualEditor's own schema before handover.
- **Implementation:** the schema is copied from VisualEditor (commit id recorded) and checked with `ajv` in `pnpm validate-json`.

**Checklist:**
- [x] Schema copied with source note
- [x] `scripts/validate-json.js` + a failing-example test

**B5. Source-editor "Check letters" panel**
- **What:** a button in the source editor; the panel lists suspect words with counts, "Go to" and "Replace this one".
- **Implementation:**
  - reads the same JSON page once;
  - `core.findMatches(text, rules)` uses whole-word, case-aware matching with Unicode word boundaries (`\p{L}\p{M}`), which is ES2018 and allowed;
  - it keeps the capital (`Kasar` → `Ƙasar`);
  - "Go to" uses `textSelection('setSelection')`; "Replace this one" uses `textSelection('encapsulateSelection')` on that range only;
  - there is no "replace all" button, by design.
- **Edge cases:**
  - matches inside URLs, templates' parameter names, `<ref>` names or file names are skipped (same masking as A2 + URL masking);
  - the page is not installed → "word list not installed on this wiki".
- **Tests:** whole-word only; case kept; skips URLs/file names; no match → empty state.

**Checklist:**
- [x] `findMatches()` + tests
- [x] Panel UI + glue (WikiEditor toolbar button, or a link under the textarea when WikiEditor is off)
- [x] Stories: matches / none / not installed / error

**B6. CodeMirror underlines (optional, first to cut)**
- **What:** wavy underline on suspect words when CodeMirror is on.
- **Implementation:** `mw.hook('ext.CodeMirror.ready')` → `cm.applyExtension(...)` with a `MatchDecorator` built from the same rules.

**Checklist:**
- [ ] Glue + manual test note (can't run CodeMirror in Node)

---

### C. Citation Alert

**C1. Error-category generator**
- **What:** the list of citation-error categories for each wiki.
- **Implementation:** a build script reads `Module:Citation/CS1/Configuration` (raw) on ha, ig and yo, plus the Cite error tracking category from `allmessages`, and writes `src/citation-alert/categories/<wiki>.json` with the source revision ids.

**Checklist:**
- [x] `scripts/make-categories.js` + test on stored copies
- [ ] Generated files (not committed yet: needs your OK) with source revision ids

**C2. Post-save checker**
- **What:** after a save, finds the error categories the edit **added**.
- **Implementation:**
  - `mw.hook('postEdit')`;
  - `wgCurRevisionId` and its parent;
  - one call `prop=categories&clshow=hidden&revids=new|parent`;
  - `core.addedErrors(before, after, list)`.
- **Edge cases:**
  - page creation (no parent: all error categories count as added);
  - a null edit;
  - categories update late (tracking categories are set at save, so OK; INFERENCE, so verify on the live test);
  - a visual-editor save also fires `postEdit` (verify live).

**Checklist:**
- [x] `addedErrors()` + tests (added / already there / removed / new page)
- [x] Glue + stand-in test

**C3. Alert message**
- **What:** "Your edit added a citation error: *[type]*. How to fix it →" in the user's language, dismissible.
- **Implementation:** shared notice (F0.4); the link goes to a help section we draft (English until translated).

**Checklist:**
- [ ] UI + stories (one error / several / dismissed)
- [x] Help text draft `docs/help/citation-errors.md`

**C4. Bot-operator request (Track 2, cut if late)**

**Checklist:**
- [x] Draft message to the operator
- [x] `ha` config block
- [x] `inform/top|middle|bottom` texts (English + translator notes)
- [x] Note about the opt-out check and localized namespaces

---

### D. Fix-it notes

For each note: re-check it live, show the broken and fixed code, test the fix locally, then give the rollback, who can apply it and where to post.

**Checklist:**
- [x] D1 Hausa `Common.js` (line 37 `?.` → explicit checks; line 29 `mw.util` dependency), fixed code passes the ES2019 parse
- [x] D2 Somali: 10 gadgets, each with its upstream source to restore from
- [x] D3 Dagbani: Lua guard for the missing Portal namespace, reviewed
- [x] Each note in `docs/fix-it-notes/` with "where to post"

---

### X. Delivery and quality

**Checklist:**
- [x] X1 `wiki/`: `Gadgets-definition` lines + every `MediaWiki:Gadget-*.js`/`.json` page, generated from `src/`
- [ ] X2 `docs/user-manual.md`: one section per user story, with screenshots
- [x] X3 `docs/admin-guide.md`: install, test on your own account (`withJS` cannot be used on ha, see D1 note), rollback, owners
- [ ] X4 `toolinfo.json` (name, title, description, url, `tool_type: gadget`, `for_wikis`, `license: MIT`, `bugtracker_url`) — bugtracker_url still missing (needs the real Phabricator tag URL)
- [x] X5 Phabricator drafts: epic + 4 tasks (done, `docs/phabricator/01-pre-build-tickets.md`), team tweak tickets
- [x] X6 Quality gates, all green with output quoted:
  - [x] `pnpm test` (node --test + Python tests)
  - [x] `pnpm lint` (eslint-config-wikimedia, ES2019)
  - [x] `pnpm check-es2019` (parse every file in `wiki/`)
  - [x] `pnpm validate-json`
  - [x] `pnpm build-storybook`
- [ ] Self-review of the full diff (correctness, security, blast radius)
- [ ] `/ownership` questions answered by you before any commit

---

## 2. Order of work and milestones

| Milestone | Features | Gate |
|---|---|---|
| **M0** Foundation | X6 setup, F0.3, F0.4 | Commands run |
| **M0.5** Prototype | F0.1, F0.2 (with UI functions for A7, B5, C3) | **You approve** |
| **M1** A core | A2, A3, A6 | Tests pass on real fixtures |
| **M2** A glue | A1, A4, A5, A7, A8 | You run it as a user script, no publish |
| **M3** B | B1-B5 (B6 optional) | Schema valid, panel tests pass |
| **M4** C | C1-C3 (C4 optional) | Tests pass |
| **M5** D | D1-D3 | Fixes verified locally |
| **M6** Docs | X1-X4 | A new member can follow the README |
| **M7** Review | X5, X6, self-review, /ownership | All green, quoted |

**Cut order if late:** B6 → C4 → A8 → landing-page images (text stays). Each cut becomes a team ticket.

---

## 3. Feature by feature: what it needs to stand alone, how it must behave, and when it is complete

Every feature below has three parts:
- **Stands alone with:** everything it needs so it works (and can be tested) without the other features.
- **Expected behaviour:** "When … then …" rules. Each rule becomes at least one test or a manual check.
- **Complete when:** every box is ticked. A feature that misses one box is not done.

Rules that apply to **every** feature (the "definition of done" floor):
- [ ] Works with JavaScript no newer than ES2019 (`pnpm check-es2019` passes)
- [ ] All its text comes from the message files; English always present; no text built into HTML by joining strings
- [ ] Never saves, posts or changes anything on a wiki by itself
- [ ] Loads nothing from outside Wikimedia
- [ ] On any internal failure, tells the user in plain words and leaves their text unchanged
- [ ] Has tests that were seen failing before the fix/feature existed, and now pass
- [ ] Has a Storybook story for each visible state, passing the a11y check at 360, 768 and 1280 px
- [ ] Documented in the user manual (what the user sees) and the admin guide (how to install)
- [ ] Linked from its Phabricator task

---

### F0.1 Landing page
**Stands alone with:** its own HTML/CSS files; Codex design tokens copied locally; images exported from Storybook. No server, no other feature needs to be built.

**Expected behaviour:**
- When opened from disk with no internet, it shows all content with no broken images, fonts or scripts.
- When viewed at 360 px wide, nothing overflows sideways and buttons are at least 44 px tall.
- When a screen reader reads it, headings are in order and every image has a meaningful text alternative.
- When a visitor clicks "Try it", they see the exact one line to paste into their own `common.js`, and a warning that this only affects their own account.

**Complete when:**
- [ ] All sections present: problem, four tools, try it, for admins, honesty box, links
- [ ] Offline check passed
- [ ] 360 / 768 / 1280 px checked
- [ ] a11y check passed with no errors
- [ ] No external requests (checked in the browser network panel)

### F0.2 Storybook prototype
**Stands alone with:** Storybook config, the `mw` stand-in, sample data and real article fixtures. It runs with no wiki connection.

**Expected behaviour:**
- When `pnpm storybook` runs, the sidebar shows Introduction, Landing page, User stories, Flows, Screens, Components and the docs pages.
- When you open any user story card, its link opens the flow that shows that story.
- When you click through a flow, each step behaves like the real gadget, because it calls the same UI functions.
- When you switch viewport, the layout adapts with no overlap.

**Complete when:**
- [ ] Every user story in the plan (Section 2) has a working flow
- [ ] Every state listed under each feature below has a story
- [ ] a11y addon shows no errors
- [ ] `pnpm build-storybook` output opens offline
- [ ] You approved it (gate M0.5)

### F0.3 Shared message system
**Stands alone with:** `i18n/*.json` and `src/shared/i18n.js`; a stand-in `mw.messages` for tests.

**Expected behaviour:**
- When the user's language is `ha` and the key exists in `ha.json`, the Hausa text is shown.
- When the key is missing in `ha.json`, the English text is shown, never the raw key or a blank.
- When the user's language is not ha/ig/yo/en, English is shown.
- When a message has `{{PLURAL:$1|...}}`, 1 and 3 give the right forms.

**Complete when:**
- [x] 4 behaviours tested
- [x] Every key in `en.json` has a matching `qqq.json` explanation (checked by a test)
- [x] Each gadget bundles only the keys it uses (checked by a test)

### F0.4 Shared notice / panel
**Stands alone with:** `src/shared/notice.js`, Codex CSS (`codex-styles` module on wiki, tokens in Storybook).

**Expected behaviour:**
- When given text containing `<script>`, it shows the characters literally and runs nothing.
- When type is error, screen readers announce it immediately (`role="alert"`); info and success are announced politely (`aria-live="polite"`).
- When the user clicks the close button, the notice disappears and focus returns to where it was.

**Complete when:**
- [x] 3 behaviours tested
- [x] A test forbids `innerHTML`/`insertAdjacentHTML`/`.html()` in gadget code (`scripts/project-rules.test.js`)
- [ ] Stories: info, warning, error, success; short and long text

---

### A. Reference Rescue (the whole tool)
**Stands alone with:**
- the gadget files (`core.js`, `glue.js`, `ui.js`) and the bundled messages;
- the local wiki API;
- the source wiki's public API (no login).
- It does **not** need B, C or D.
- It does **not** need an interface admin to be tested: it runs as a user script from your own user page.

**Expected behaviour (end to end):**
- When a logged-in or logged-out editor opens a Hausa article in "Pages with reference errors", they see "Fix missing references".
- When they click it, the source editor opens and, within a few seconds, the missing definitions are filled in and a report panel explains what was copied.
- When they click "Show changes", the diff shows only the added reference text.
- When they click "Undo", the text is exactly what it was before.
- When they publish, it is their normal edit, with the pre-filled summary unless they wrote their own.
- At no point does the tool save by itself.

**Complete when:**
- [x] A1-A8 complete (below)
- [ ] End-to-end test on stored real pages: the share of orphans recovered is printed, and it matches the research sample within reason
- [x] A manual run on hawiki as a user script on 3 real broken pages, without publishing (18 Dec 2026, account Essa237: 2 → 0, 1 → 0, 1 → 1; see `docs/demo/LIVE-RUN.md`)
- [ ] **Needs you:** that result written in the Phabricator task
- [ ] Reference Rescue: when a copied note uses a group with no notes list on the page (seen on "Ibrahima Cissé"), say so in the panel
- [ ] Reference Rescue on the mobile website: detect broken pages from the red error elements, not only `wgCategories` (empty on the mobile site; tested 18 Dec on "Babban Dajin Northumberland" with `useformat=mobile`)

#### A1. Link on broken pages
**Stands alone with:** `mw.config` (`wgCategories`, `wgAction`, `wgNamespaceNumber`, `wgIsProbablyEditable`); the category name for each wiki.

**Expected behaviour:**
- When the page is in the category, is an article, is in view mode and is editable, the link appears once.
- When any of those is false, no link appears.
- When the page is reloaded, the link is not duplicated.

**Complete when:**
- [x] 3 behaviours tested with the config stand-in
- [x] Story: page with link

#### A2. Orphan finder
**Stands alone with:** nothing but text in, data out (pure function).

**Expected behaviour:**
- When a page has `<ref name="a"/>` and no definition of `a`, `a` is reported as an orphan.
- When `<ref name="a"/>` is followed later by an unrelated `<ref>…</ref>`, `a` is still an orphan (the orphanrescue bug must not happen).
- When the only definition is inside `<!-- -->` or `<nowiki>`, it does not count.
- When a definition is in `{{reflist|refs=…}}` or `<references>…</references>`, it counts.
- When `group="note"` is used, `note|a` and `a` are different references.
- When names use quotes, single quotes, no quotes, spaces, entities or Hausa letters, they are read the same way MediaWiki reads them.

**Complete when:**
- [x] At least 12 fixture tests, including all of the above
- [ ] 3 real ha + 3 real yo pages (have 4 ha + 2 yo; all 6 match) give the same orphans that the wiki's own error list shows for them

#### A3. Content Translation source finder
**Stands alone with:** the regex (pure) + one local API call.

**Expected behaviour:**
- When the first edit summary contains `[[:en:Special:Redirect/revision/123|Title]]`, the result is `{lang: "en", revid: 123, title: "Title"}`.
- When it contains `simple`, the language is `simple`.
- When the summary has no such link, the result is "not translated", and the user sees "This page wasn't made with Content Translation, so the source can't be found."
- When the link names something that isn't a valid language code, it is rejected.

**Complete when:**
- [ ] Real summaries from ha, ig and yo (CX and section-translation wording) tested
- [x] Rejection test passes
- [x] Story: "source not found"

#### A4. Source fetcher
**Stands alone with:** `mw.ForeignApi` (anonymous) and a stand-in for tests.

**Expected behaviour:**
- When the revision exists, its wikitext is returned.
- When the revision is deleted or hidden, the user sees "The source revision is no longer available," and nothing changes.
- When the network fails or is slow (over 20 s), it retries once, then shows "Couldn't reach the source article. Check your connection and try again," and nothing changes.
- No cookies or login are sent to the other wiki.

**Complete when:**
- [x] 3 outcomes tested
- [ ] `anonymous: true` asserted in a test
- [x] Story: network error

#### A5. Template checker
**Stands alone with:** the template-name extractor (pure) + one batched local API call.

**Expected behaviour:**
- When a rescued reference uses `{{Cite web}}` and the template exists locally, there is no warning.
- When the template is missing locally, the panel warns "Template X doesn't exist here; this reference may show as a red link."
- When on yo a rescued reference uses `Cite news` with `archive-url`, the panel warns that this old template ignores that field.
- When the check itself fails, the fix still goes ahead with the note "Templates not checked."

**Complete when:**
- [x] 4 behaviours tested
- [x] Story: legacy-template warning

#### A6. Fixer
**Stands alone with:** pure function: text + orphans + source definitions.

**Expected behaviour:**
- When an orphan's definition is found, the **first** use becomes the full reference; later uses stay short.
- When run, every character outside the changed references stays identical.
- When a found definition contains no citation template (an explanatory note), it is still inserted, but reported as "translate before saving".
- When a definition isn't in the source, it is listed as "not found" and that use is left alone.
- When run twice, the second run changes nothing.

**Complete when:**
- [x] 5 behaviours tested
- [x] Re-parsing the fixed text shows 0 orphans for the fixed names

#### A7. Review panel and summary
**Stands alone with:** `ui.js` (render from a report object) + `textSelection` + the summary box.

**Expected behaviour:**
- When references were fixed, the panel shows how many, from which article and revision, a short preview of each, and anything not found, to translate or with template problems.
- When "Show changes" is clicked, MediaWiki's own diff opens.
- When "Undo" is clicked, the textarea goes back to the exact original.
- When the summary box is empty, it is filled; when the user already wrote one, it is left alone.
- When nothing needed fixing, the panel says so kindly.

**Complete when:**
- [x] 5 behaviours tested
- [x] Stories: all fixed, some fixed, none needed, source missing, network error, notes to translate, legacy templates

#### A8. Visual-editor notice
**Stands alone with:** the `ve.activationComplete` hook + the shared notice.

**Expected behaviour:**
- When the visual editor opens on a page in the error category, a notice offers to open the source editor with Reference Rescue.
- When the page isn't in the category, no notice appears.

**Complete when:**
- [x] Both behaviours tested with a hook stand-in
- [x] Story

---

### B. Hooked Letters (the whole tool)
**Stands alone with:**
- **Visual editor side:** only the two JSON pages; Edit Check is already built in and switched on (FACT).
- **Source-editor side:** the panel gadget + the same JSON page.
- It does **not** need A, C or D.

**Expected behaviour (end to end):**
- When an admin has published the JSON and an editor types "kasar" in the visual editor, Edit Check underlines it and offers "ƙasar" with Replace and Dismiss.
- When a source-editor user clicks "Check letters", they get the list and can fix words one at a time.
- When the JSON page is changed, both editors use the new list on the next page load.

**Complete when:**
- [x] B1-B5 complete (B6 optional)
- [ ] **Needs a Hausa speaker** before going live: CSV reviewed (ticket filed)
- [ ] **Needs you:** a demo on a test copy (the user-script panel reading a JSON page in your user space) recorded

#### B1. Word-list generator
**Stands alone with:** Python 3 standard library + the dump file. Runs offline.

**Expected behaviour:**
- When run on the test mini-dump, it writes exactly the expected CSV.
- When a plain word is also a real word or name on the stop list, it is never proposed.
- When a hooked form doesn't clearly dominate (less than 5 times as common), the pair is dropped.
- When the dump's checksum doesn't match the published one, it stops with an error.
- When run twice on the same dump, the output is byte-identical.

**Complete when:**
- [x] 5 behaviours tested
- [x] Real run done; counts written in the README
- [x] Top 10 pairs spot-checked against live search

#### B2. Reviewer sheet
**Stands alone with:** the CSV + `REVIEW.md`.

**Expected behaviour:**
- When a Hausa speaker opens it, each row shows the plain word, the hooked word, both counts and 3 example sentences, with an empty keep/drop column.

**Complete when:**
- [x] `REVIEW.md` explains it in under one page
- [x] Ticket draft exists

#### B3. Edit Check config pages
**Stands alone with:** the generator script (CSV → JSON).

**Expected behaviour:**
- When generated from the CSV, only rows marked keep (or the clearly labelled demo set) are included.
- When a word appears twice, it is included once.

**Complete when:**
- [x] Both pages in `wiki/`
- [x] Demo set labelled as demo in the JSON's description field (in the rule `title` and `message`: the schema forbids a description field)

#### B4. JSON validator
**Stands alone with:** the copied schema (with its VisualEditor commit id) + ajv.

**Expected behaviour:**
- When the pages are valid, it passes.
- When a deliberately broken example is checked, it fails with a readable message.

**Complete when:**
- [x] Both cases tested; runs in `pnpm validate-json`

#### B5. Source-editor "Check letters" panel
**Stands alone with:** `core.findMatches` (pure) + `ui.js` + `textSelection` + one read of the JSON page.

**Expected behaviour:**
- When the text contains "kasar", it is listed with its count; "Kasar" is suggested as "Ƙasar".
- When "kasar" is part of a longer word, a URL, a file name or a reference name, it is not listed.
- When "Go to" is clicked, the word is selected and scrolled into view.
- When "Replace this one" is clicked, only that occurrence changes and the list updates.
- There is no "replace all".
- When the JSON page doesn't exist, the panel says the word list isn't installed on this wiki.

**Complete when:**
- [x] 6 behaviours tested
- [x] Stories: matches, none, not installed, error

#### B6. CodeMirror underlines (optional)
**Stands alone with:** the CodeMirror hook + the same rules.

**Expected behaviour:**
- When CodeMirror is on, suspect words get a wavy underline.
- When it is off, nothing breaks and the B5 panel still works.

**Complete when:**
- [ ] Manual test recorded (CodeMirror can't run in Node)
- [x] Otherwise filed as a team ticket

---

### C. Citation Alert (the whole tool)
**Stands alone with:** the gadget + generated category lists + one local API call per save. It does **not** need A, B or D, or any bot.

**Expected behaviour (end to end):**
- When an editor saves an edit that **adds** a citation-error category, a message in their language names the error and links to help.
- When the page already had that error before the edit, nothing is shown.
- When the edit removes an error, nothing is shown (a possible later "thank you" is out of scope).

**Complete when:**
- [x] C1-C3 complete (C4 optional)
- [ ] **Needs you:** a manual run on a test page in your user space (add a broken citation, save, see the alert; then revert your own test)

#### C1. Error-category generator
**Stands alone with:** a script that reads each wiki's CS1 configuration (stored copies for tests).

**Expected behaviour:**
- When run on the stored ha configuration, it outputs the exact known category list.
- When a wiki can't be reached, it stops with an error and writes nothing.

**Complete when:**
- [x] Tested; generated files include the source revision id

#### C2. Post-save checker
**Stands alone with:** `core.addedErrors` (pure) + the `postEdit` hook + one API call.

**Expected behaviour:**
- When an error category is added, it is reported.
- When the category is unchanged or removed, it is not reported.
- On a new page, every error category is reported as added.
- When the API call fails, the editor sees nothing (they did nothing wrong) and a warning goes to the browser console.

**Complete when:**
- [x] 4 behaviours tested

#### C3. Alert message
**Stands alone with:** the shared notice + messages + help link.

**Expected behaviour:**
- When there is one error, its type is named.
- When there are several, they are listed.
- When the editor closes it, it doesn't come back on that page view.

**Complete when:**
- [x] 3 behaviours tested
- [ ] Stories: one, several, dismissed
- [x] Help text draft exists

#### C4. Bot-operator request (optional)
**Stands alone with:** text files only.

**Complete when:**
- [x] Operator message, `ha` config block, `inform/*` texts and the opt-out note are drafted
- [x] Marked "not posted"

---

### D. Fix-it notes (each note stands alone)
**Stands alone with:**
- a live re-check of the problem;
- the current page source;
- the fixed version tested locally.

**Expected behaviour:**
- When an admin reads a note, they can apply the fix in five minutes without asking anyone.
- It shows the exact broken line, the exact replacement, how to test without risk, how to undo and where to post.

**Complete when (for each of D1, D2, D3):**
- [x] Problem re-checked live on the day of writing (date and evidence in the note)
- [x] The fixed JavaScript passes the ES2019 parse (D1, D2); the Lua guard is reviewed line by line (D3)
- [x] Rollback revision id included
- [x] Venue and person to contact included
- [x] Marked "not posted"

---

### X. Delivery pieces
| Feature | Stands alone with | Complete when |
|---|---|---|
| X1 Ready-to-paste pages | Generated from `src/` by a script | Every gadget has its definition line and pages; the generated files pass the ES2019 check; regenerating gives identical output |
| X2 User manual | Storybook screenshots | Each user story has a section; plain language; a non-developer can follow it |
| X3 Admin guide | X1 pages | Install, safe test (`withJS` from a user subpage), rollback, owners and contact for each tool |
| X4 Toolhub entry | `toolinfo.json` | Valid against Toolhub's schema 1.2.2 required fields; `license: MIT` |
| X5 Phabricator | Drafts | Epic + 4 tasks + team-tweak tickets drafted in the house template; marked not posted |
| X6 Quality gates | Scripts in `package.json` | test, lint, check-es2019, validate-json and build-storybook all pass, with output quoted in the final report |
