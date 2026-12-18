# Proven tools for African Wikipedias: design and implementation plan

**Status:** plan for review, 18 Dec 2026. Nothing is built, posted or installed yet. Building starts only after you approve this plan.
**Contest:** Wiki Mentor Africa Innov-a-thon. Submission is due 19 Dec 2026, 23:59 UTC. Tracked under Phabricator #Wiki-Mentor-Africa.
**Evidence:** every number here comes from `docs/research/` (A, B and C-D-platform notes) or from `pula-hackathon-2026/contest-idea-options.md`, Rounds 19-24 and 26-27.

---

## 1. The idea in plain words

Hausa, Igbo and Yoruba Wikipedia have problems that bigger wikis solved long ago, because the tools and settings never reached them. We bring four fixes over. Each one adds the African-specific piece that was missing, and each one talks to the editor in their own language.

| Part | Name | What the editor gets | The problem today |
|---|---|---|---|
| A | **Reference Rescue** | One click finds the references missing from a translated article, copies them from the English source and explains the fix. The editor checks and publishes it. | Hausa has 20,874 pages with red "Cite error" messages, and Yoruba has 1,763. 29 of 30 sampled Hausa error pages were made with Content Translation. All 28 sampled missing references were in the English source. |
| B | **Hooked Letters** | While typing, a word such as "alaka" is highlighted with the suggestion "alaƙa", and one click fixes it. This works in the visual editor (built-in Edit Check) and in the source editor (our gadget). | "kasar" appears in 18,981 Hausa articles and "ƙasar" in 30,664 (the scale of the problem; "kasar" itself did not pass the list's safety threshold, so the demo list uses pairs such as alaka→alaƙa, kananan→ƙananan). Hausa has no word list for Edit Check. |
| C | **Citation Alert** | Right after saving, the editor sees: "Your edit added a citation error. Here is how to fix it." (English until speakers translate it; no machine translation.) | 15,401 citation-error memberships on Hausa. The error texts are in English, and no Hausa notification exists. |
| D | **Fix-it notes** | The few people who can repair broken site scripts get a ready-made fix. | Hausa's site JavaScript has failed for everyone since 18 Nov. 10 Somali gadgets are broken. Dagbani Portal templates break 444 articles. |

### Survey problems it answers
| Survey problem | Count in the survey | Parts |
|---|---|---|
| P6 references: "a tool that helps pinpoint errors in references so as to avoid members from being blocked" (Nigeria) | 7 mentions + quote | A, C |
| P9 spelling and language quality | 3 | B |
| P2 tools not in their language | 45 of 93 | all of them: every message is in ha, ig, yo and en |
| P2 tools "not configured on the small wikis and getting help is challenging" (Uganda) | quote | B (configuration), D |
| P11 long-term support | quote | Section 9: named owners, handoff pages, team tickets |
| **P1 connectivity and devices (the biggest, 70 of 93)** | | **Not addressed.** We keep the tools small: no external calls, one JSON page per session. |

### What is new, and what is reused (we say this openly)
| Exists already | What we add |
|---|---|
| `orphanrescue.js` (enwiki, CC0) restores missing references **from the same page's history**, and its parser has a confirmed bug | Reads the **Content Translation source on another wiki**, which is where these references actually are. A new, tested parser. Local-language explanations. |
| **IgboRefBot** (igwiki, since Sep 2026) fixes these errors on Igbo by bot | We do it **for Hausa and Yoruba**, **with the editor** (no bot), and we coordinate with its operator for Igbo. |
| Edit Check TextMatch is switched on for all Wikipedias | The **Hausa word list**, generated from hawiki itself and checked by speakers. The first source-editor front end that reads the same list. |
| Qwerfjkl's bot notifies English and Albanian editors about citation errors after 15 minutes, on their talk page | **Instant, private, in Hausa,** and it needs no bot approval (a post-save gadget). Bot-request drafts are included as a second track. |

---

## 2. Users and user stories

**People:**
- **Amina:** a new Hausa editor on a phone, who translates with Content Translation.
- **Chinedu:** an experienced Igbo/Yoruba editor in the source editor.
- **Musa:** a Hausa admin who publishes JSON pages.
- **The interface admin:** one person on ha, none on ig/yo.
- **Team member:** a contributor taking a small Phabricator task.

### A. Reference Rescue
1. As **Amina**, when my translated article shows red "Cite error" text, I see a link in my language, "Gyara bayanan da suka ɓace (3)" ("Fix missing references"), so I know it can be fixed.
2. As **Amina**, when I click it, the editor opens with the missing references already filled in and a short explanation of what was copied and from where, so I understand the change before I publish.
3. As **Amina**, I click "Show changes" and then "Publish" myself. The tool never saves for me, so the edit is mine and reviewable.
4. As **Chinedu**, I see which references could **not** be found and which templates may display badly (old Yoruba templates), so I can finish by hand.
5. As **Chinedu**, if a copied reference is an English explanatory note rather than a citation, it is marked "translate this before saving".
6. As **anyone**, if the source can't be found (no Content Translation summary, or the revision was deleted), I get a clear message rather than silence.

### B. Hooked Letters
1. As **Amina** in the visual editor, when I type "alaka", it is underlined and a card asks "Sauya "alaka" da "alaƙa"?" with "Maye gurbi" (Replace) and "yi watsi da" (Dismiss). Nothing changes unless I click.
2. As **Chinedu** in the source editor, I click "Duba haruffa" ("check letters") and get a list of suspect words with counts. For each one I can jump to it or replace that one occurrence.
3. As **Musa**, I publish one reviewed JSON page. The same list then drives both editors, so the lists can't drift apart.
4. As a **Hausa speaker reviewer**, I review a CSV with counts and examples and mark each pair keep/drop, so names like "Dan" aren't "corrected".

### C. Citation Alert
1. As **Amina**, right after I save, if my edit **added** a citation-error category, a small message in Hausa says which error it is and links to a Hausa help section.
2. As **Amina**, if I didn't cause an error (the page already had it), I am not bothered.
3. As **Musa**, I can turn the gadget on by default after community agreement. Until then, editors opt in.

### D. Fix-it notes
1. As **the Hausa interface admin**, I get a note with the exact broken line, the fixed line, a way to test it safely and a rollback revision, so I can fix it in five minutes.
2. As **a Dagbani editor**, I get a two-line Lua guard I can apply myself, because the module is unprotected.

### Team
1. As **a team member**, I pick a small, well-described Phabricator task (translate messages, add a test case, write a help page) with clear "Done when" criteria, so I can show my contribution.

---

## 3. System design

```mermaid
flowchart LR
  subgraph Wiki["ha / ig / yo Wikipedia (in the browser)"]
    RV["Read view"] -->|"page in 'Pages with reference errors'"| ALink["A: 'Fix missing references' link"]
    ALink --> SE["Source editor (?action=edit&refrescue=1)"]
    SE --> ACore["A core: parse refs, find orphans, match, apply"]
    ACore -->|"textSelection setContents + summary"| SE
    SE -->|"user clicks Publish"| Save["Save"]
    Save -->|"postEdit hook"| CCore["C core: categories before/after diff"]
    CCore --> CMsg["C: Hausa message + help link"]
    VE["Visual editor"] --> EC["Edit Check TextMatch (built in)"]
    SE --> BG["B: source-editor panel"]
  end
  ACore -->|"first revision: CX summary regex + tag"| LocalAPI["local api.php"]
  ACore -->|"anonymous ForeignApi, revids=N"| EnAPI["en.wikipedia api.php (CORS origin=*)"]
  CCore --> LocalAPI
  EC -->|"reads"| JSON["MediaWiki:Editcheck-config-textmatch-hausa-hooked.json"]
  BG -->|"reads the same page"| JSON
  Gen["B generator (Python, offline): hawiki dump → candidates.csv"] --> Review["Hausa speakers review"] --> JSON
```

### Design principles (best-practice decisions)
| Decision | Why |
|---|---|
| **The tool never saves.** It fills the editor and the summary, and the human publishes. | Wikimedia assisted-editing norms (WP:ASSISTED, WP:MEATBOT); no bot approval needed; every edit is reviewable. |
| **Pure core and thin glue.** Each part has a `core.js` (pure functions: text in, data out) and a `glue.js` (MediaWiki/DOM). | The core is unit-tested in Node with real wikitext fixtures. The glue is small and tested against stand-ins, as in `translation-fix-tool/gadget`. |
| **ES2019 only, checked in CI.** | ResourceLoader rejects anything newer (`Module.php:992`), and the whole script then fails silently. Hausa's Common.js is broken today for exactly this reason. |
| **Only Wikimedia resources.** ResourceLoader modules, local `api.php` and anonymous enwiki `api.php`. | Reader privacy; the CSP allows some CDNs but norms forbid them. |
| **One word list, two front ends** (B). | The lists can't drift, and admins edit one JSON page. |
| **Package gadget format** (`MediaWiki:Gadgets-definition` line plus `.js`/`.json` pages), mirroring Hausa's own WikimediaHausaApp gadget. | It is what these wikis use; there is no JSON gadget namespace there. |
| **Messages in banana JSON** (`i18n/en.json`, `qqq.json`, `ha.json`, `ig.json`, `yo.json`), bundled into each gadget. | Ready for translatewiki; ha/ig/yo have no fallback language, so English is always included. |
| **Fail loudly to the user.** On any internal error, show "Reference Rescue stopped: <reason>", never nothing. | Your rule: fail closed. |
| **Use `$.textSelection`, never `textarea.value`.** | Works with a plain textarea, WikiEditor and CodeMirror 6 without desync (`codemirror.js:1118`). |
| **Ship user scripts first, gadgets later.** | ig/yo have 0 interface admins and ha has 1; user scripts need nobody's approval to test. |

### Data flow for A, step by step
1. **Read view:** if `wgCategories` contains "Pages with reference errors" (untranslated on all three wikis, FACT), add the link.
2. **Source editor with `refrescue=1`:**
   - `getContents`;
   - `maskCommentsNowiki`;
   - `parseRefs` returns definitions and uses, keyed by group and name;
   - `orphans` lists the uses that have no definition.
3. **`findCxSource`:** fetch the first revision's comment and tags. The regex is `\[\[:([a-z][a-z0-9-]*):Special:Redirect\/revision\/(\d+)\|([^\]]*)\]\]`, and the source wiki can be `en` or `simple` (FACT).
4. **`fetchSource`:** `new mw.ForeignApi('https://<src>.wikipedia.org/w/api.php', {anonymous: true})` with `prop=revisions&revids=N&rvprop=content&rvslots=main`.
5. **Match:** `parseRefs(source)` gives definitions for the orphan names.
6. **`checkTemplates`:** one call, `prop=info|pageprops`, for the templates used in rescued references. Missing or legacy templates get a warning.
7. **`applyFix`:** turn the **first** self-closing use into the full definition and keep `group=`.
8. **Show the review panel** (Codex message) with what was found, what is missing and any notes that need translating. Fill `#wpSummary` with a localized summary linking the source revision.

### Data flow for C
- On `postEdit`: one call, `prop=categories&clshow=hidden`, for the new revision and its parent. If an error category was added, show a message in Hausa with a link to the help section.
- The error categories come from each wiki's `Module:Citation/CS1/Configuration`, generated at build time (ha and yo run an older CS1 module).

---

### Where each tool appears, and how it is added (per wiki)

Every tool lives inside the wiki's own interface: no separate site, nothing for editors to install from outside. The prototype shows each case on real pages with each wiki's real interface labels (Storybook: *Flows › 0 Getting the tools onto each wiki*).

| Wiki | Gets | Where the editor sees it | How it is added | Who |
|---|---|---|---|---|
| Hausa (ha) | A, B, C | A: notice at the top of articles with reference errors, "Fix missing references" under *Kayan aiki*, button in *Gyara masomi*. B: Edit Check card in *Gyara* (visual editor) while typing; "Check letters" button in *Gyara masomi*. C: yellow box right after *Wallafa sauye-sauye*. | Pages from `wiki/gadgets/`, description pages `MediaWiki:Gadget-<name>`, lines from `wiki/Gadgets-definition-ha.txt` into `MediaWiki:Gadgets-definition`. B's visual-editor part: `MediaWiki:Editcheck-config-textmatch-hausa-hooked.json` (+ `MediaWiki:Editcheck-config.json`), **only after speaker review**. | Interface administrator; the word list any sysop. |
| Yoruba (yo) | A, C | Same places as on Hausa, with Yoruba labels (*Àtúnṣe àmìọ̀rọ̀*, *Ṣàtẹ̀jáde àtúnṣe*). | Same, with `wiki/Gadgets-definition-yo.txt`. | Interface administrator. |
| Igbo (ig) | C | Yellow box after *Bipụta mgbanwe*. Not A: IgboRefBot already handles missing references. | Same, with `wiki/Gadgets-definition-ig.txt`. | Interface administrator. |
| ha, so, dag | D | Nothing new: the broken page simply works again. | A fix-it note (`docs/fix-it-notes/`) posted by the user to the wiki's village pump; the local admin applies it. | ha/so: interface administrator. dag: any logged-in editor. |

Order of switching on, per wiki:
1. **Try it alone** (any editor): load `wiki/user-scripts/<gadget>.bundle.js` from their own `common.js` (admin guide, section 2). Affects only them.
2. **Opt-in gadget** (interface admin): create the pages above. Editors tick it in *Preferences → Gadgets*. Rollback: remove the definition lines.
3. **On for everyone** (only after the community agrees on the village pump): add `default` to the gadget's definition line.

Interface text: English until speakers translate `i18n/<lang>.json`; then the build puts each language into the gadget's messages page. No machine translation.

### Working on every African Wikipedia: one code, one settings file per wiki

Every Wikipedia is set up differently, the way French Wikipedia differs from English Wikipedia. Checked live on 18 Dec 2026:

| What differs | Examples we met | Tool affected |
|---|---|---|
| Citation system | CS1 (English style) on ha, yo, ig, sw, wo, bm, ff, kab, am, zu; Module:Biblio (French style) on fr; both on ln | C (error categories), A (templates in copied references) |
| Namespace names | Category: *Rukuni* (ha), *Ẹ̀ka* (yo), *Otú* (ig), *Pubu* (dag). Template: *Samfuri*, *Àdàkọ*, *Templeeti* | A, C |
| Templates and infoboxes | ha's Dabenarti uses `{{Databox}}`; the references heading is *Manazarta* (ha), *Àwọn Ìtọ́kasí* (yo), *Edensibia* (ig) | A (copied references may use templates the wiki lacks), B (must not touch template names) |
| Interface translation | ha has the Edit Check card in Hausa but the save dialog in English; our own 41 messages are English only today | All |
| Source language of translations | mostly English for ha, yo, ig; French is likely for French-speaking countries (not measured) | A |
| People and bots | Interface admins: ha 1, ig 0, yo 0. IgboRefBot fixes references on ig | Install route, which tools to offer |

**How the tools handle it (already in the code).** On the wiki, each tool detects where it runs and adapts; nobody chooses a language:
- the wiki: `wgContentLanguage` picks that wiki's settings (`citealert-glue.js:33`; on a wiki with no settings Citation Alert stays silent instead of guessing);
- local names: `wgFormattedNamespaces` (`citealert-glue.js:34`, `refrescue-glue.js:187`);
- the editor's language: `wgUserLanguage` picks the message language, English if not yet translated (`ptaf-i18n.js:45`);
- templates: before publishing, Reference Rescue checks every template in the copied references exists on this wiki and warns if not (`refrescue-glue.js:211`).

**What is still per wiki: a settings file ("wiki profile"), generated, never typed by hand.** One script reads each wiki (read-only) and writes `profiles/<wiki>.json`: namespace names, citation system, error category names, references templates, interface-admin count, related bots, and which tools fit. Citation Alert's category lists are already made this way (`scripts/make-categories.js`); the profile extends the same method.

| Tool | Shared by all wikis | Per wiki | Per language (needs speakers) |
|---|---|---|---|
| A Reference Rescue | all logic | profile; test on one real broken page | 41 messages (shared by all tools) |
| B Hooked Letters | method, matching code, Edit Check | — | its own word list, generated from that wiki's text and reviewed by speakers. Candidates with the same problem: Igbo (ị ọ ụ ṅ), Dagbani/Twi/Ewe (ɛ ɔ ŋ). Yoruba tone marks change meaning, so automatic suggestions are risky there (judgement, not measured). |
| C Citation Alert | all logic | error categories (CS1 wikis: generated; French-style wikis: a Biblio reader is needed) | help page text |
| D Fix-it notes | the scanner (below) | the note | message to post |

**Adding a new wiki (checklist):**
1. Run the profile script for the wiki; read the readiness table it prints.
2. Test each offered tool on one real page of that wiki in the Storybook prototype (fixtures fetched read-only).
3. A speaker translates `i18n/<lang>.json` and the help page. No machine translation.
4. Post on the wiki's village pump; wait for agreement.
5. Install: interface admin, or a request to global interface editors on Meta when the wiki has none (ig, yo).

**What we claim for the contest:** built and shown on Hausa, Yoruba and Igbo; designed so another wiki needs settings and translations, not new code.

### E. Wiki Health Check (built 18 Dec 2026): turning D into a tool for every African wiki

**Status:** `scripts/health-check.js` (`pnpm health-check`), tests in `scripts/health-check.test.js`, output in `health/report.json` and `health/REPORT.md`, shown in Storybook under *Flows › E Wiki Health Check*. Runs by hand today; a daily run on Toolforge is the next step (needs a Toolforge account; not set up).

**The gap no other tool covers.** When a wiki's site JavaScript or a gadget breaks, nothing on the page says so: each visitor's browser logs an error and the feature silently disappears. Hausa's `MediaWiki:Common.js` has failed for everyone since 18 Nov 2026 and was still failing on 18 Dec. Other projects in this space fix content (IgboRefBot, the Igbo citation-maintenance tool), sources (SourceWiki) or events; none watches whether a wiki's own code still works.

**Feasibility, measured 18 Dec 2026.** A read-only script fetched `load.php?modules=site&only=scripts` for 28 African Wikipedias (ak, am, bm, dag, ee, ff, ha, ig, kab, lg, ln, ny, om, rw, sn, so, ss, st, sw, ti, tn, ts, tw, ve, wo, xh, yo, zu) in about a minute. It found the Hausa parse error and reported the other 27 site scripts as loading. Somali's broken gadgets did not show in this check, so the full version must also load each gadget module (gadget list from the API).

**What it does:**
1. For every wiki in its list: loads the site script and every gadget the way a browser does and reads the parse errors; counts pages in the wiki's script-error and reference-error categories, using each wiki's own category names; counts interface administrators (numbers only, no names).
2. Writes a health table. A wiki or check that does not answer is shown as "not checked", never as a pass.
3. For each broken page, drafts a fix-it note (what browsers log, effect, who can fix, current revision for rollback, how to test). A person checks and posts it. It never edits a wiki.

**First full run (18 Dec 2026, `health/REPORT.md`):** 28 wikis and 181 gadgets checked, all answered. Broken: ha (site script, Common.js line 37) and so (12 gadget pages, the same 12 found by hand in D2). Cross-checks: ha 20,874 and yo 1,763 pages with reference errors, the figures measured separately earlier. New findings: 21 of 28 wikis have **no interface administrator** (only ha, lg, ny, so, sw, ti, wo have one), so on most wikis a fix or a gadget install has to be requested from global interface editors on Meta; pages with Lua script errors are in the thousands on ig (4,797), ha (2,062), yo (1,519), kab (1,492), sw (1,162) and dag (1,047). Category counts are a snapshot of the wiki's own tracking categories, not checked page by page.

**Why it fits "all African languages":** it needs no language knowledge, so it covers every wiki on day one, and it is the same script that builds the wiki profiles above.

**Second, smaller idea:** a "fix it for me" button in Citation Alert for errors with one safe answer (for example a date CS1 cannot read), shown as a suggested change the editor confirms, like Hooked Letters' Replace.

## 4. Stack

| Layer | Choice | Reason / vetting |
|---|---|---|
| Gadget code | Plain JavaScript, **ES2019**, no build step | What ResourceLoader accepts; what an interface admin can read and paste |
| MediaWiki modules | `mediawiki.api`, `mediawiki.ForeignApi`, `jquery.textSelection`, `mediawiki.util`, `@wikimedia/codex` (CSS-only components for messages) | All are present on ha (FACT from startup registry); no external code |
| Unit tests | `node --test` (Node ≥ 20, built in) | Same as your translation-fix-tool; zero dependencies |
| Lint | `eslint` + `eslint-config-wikimedia` (client ES2019 profile) | Wikimedia's own official config; enforces the ES2019 ceiling |
| Storybook | Storybook 11 with **`@storybook/html-vite`**, `addon-docs` (MDX + remark-gfm) and `addon-a11y`, with Codex design tokens | Same version and addons as your existing Storybook. Gadget UI is plain DOM, not React, so the HTML framework renders the **real gadget UI code**. Phone/tablet/desktop viewports as in your preview. |
| Word-list generator (B) | Python 3 standard library only (`bz2`, `xml.etree.iterparse`, `unicodedata`, `csv`) | No dependencies; reproducible; **needs your OK to download the 183 MiB hawiki dump** |
| Edit Check JSON validation | `ajv` (devDependency) against `editcheck-config.schema.json` copied from VisualEditor (with commit id) | Catches schema errors before an admin pastes; the server also validates on save |
| Package manager | pnpm (as in your existing project) | Consistency |
| Docs | Markdown in the repo + MDX pages in Storybook | One source; the user manual is readable both on GitHub/GitLab and in Storybook |
| Licence | Code **MIT** (as your other project) or **CC0** (simplest on-wiki), your call. Word list and wiki texts are **CC BY-SA 4.0**, since they are derived from hawiki text. | On-wiki code pages are also published under CC BY-SA/GFDL, so the header states the dual status |

**Not used, on purpose:** Vue (only Codex CSS is needed, which keeps the gadgets small), TypeScript (gadget pages must be plain readable JS), any server, Toolforge or database.

---

## 5. Repository layout

```
proven-tools-africa/
  README.md                     start here: what, why, how to run
  package.json                  scripts: test, lint, storybook, build-storybook, check-es2019, validate-json
  eslint.config.js
  i18n/                         en.json, qqq.json, ha.json, ig.json, yo.json (banana)
  src/
    reference-rescue/           core.js, glue.js, core.test.js, glue.test.js, fixtures/ (real ha/yo pages, CC BY-SA)
    hooked-letters/             core.js, glue.js, tests, generator/ (Python), data/candidates.csv
    citation-alert/             core.js, glue.js, tests, categories/ (generated per wiki)
    shared/                     i18n.js (message loader with en fallback), notice.js (Codex message), wikitext.js (masking helpers)
  wiki/                         ready-to-paste pages: Gadgets-definition lines, MediaWiki:Gadget-*.js/.json, Editcheck JSON pages
  stories/                      Storybook stories (real gadget DOM) + docs/*.mdx
  docs/
    research/                   (done) A, B, C-D-platform notes
    IMPLEMENTATION-PLAN.md      this file
    user-manual.md              for editors, in plain language (en; ha/ig/yo by team)
    admin-guide.md              for interface admins: install, test with withJS, rollback
    fix-it-notes/               D: one note per wiki
    community-posts/            village-pump drafts (not posted)
    phabricator/                ticket drafts (not posted)
    toolinfo.json               Toolhub registration
```

---

## 6. What will restrict us, and how we handle it

| # | Restriction | Handling |
|---|---|---|
| 1 | ES2019 ceiling; newer syntax kills the whole script silently | ESLint ES2019 profile + a `check-es2019` script that parses every shipped file |
| 2 | Interface admins: ha 1, ig 0, yo 0 | User scripts first; one package gadget per part; an admin handoff page with a test link and rollback; a Meta request draft for ig/yo |
| 3 | No local bureaucrats; bot flags go through stewards | C does not need a bot (post-save gadget); bot requests are drafts only |
| 4 | Part C's bot is someone else's (shared enwiki config, per-wiki approval, possible opt-out bug with localized namespaces) | Track 1: our gadget. Track 2: a drafted request to the operator with the ready `ha` config block, `inform/*` texts and a note on the opt-out issue |
| 5 | Old CS1 modules on ha/yo with different category names | Category lists generated from each wiki's `Module:Citation/CS1/Configuration` |
| 6 | Error texts are English and there is no fallback language | Our own Hausa/Igbo/Yoruba messages and help sections; English always included |
| 7 | IgboRefBot already fixes Igbo reference errors | Target ha then yo; on ig the tool is user-driven only; contact the operator (draft) |
| 8 | Copying English notes into Hausa articles | Rescued definitions with no citation template are flagged "translate before saving" |
| 9 | Old Yoruba Cite news/Cite book drop parameters | Warn in the review panel; never rewrite parameters |
| 10 | References used through `{{r}}`/templates aren't seen by a tag parser | Out of scope for v1; reported as "could not check" |
| 11 | Visual editor model editing is too complex for one day | A works in the source editor; in the visual editor it shows a link to switch |
| 12 | Edit Check flags only newly typed words (except for suggestion-mode beta users) | Said honestly in the docs; the source-editor panel scans the whole page |
| 13 | False positives in B (dan/ɗan, names, ʼy/ƴ regional spelling) | Strict generator filters, speaker review, y-pairs excluded from v1, always Dismiss |
| 14 | No hawiki dump yet (183 MiB download) | Ask your OK; fallback: a small API sample with a clearly labelled lower-confidence list |
| 15 | Low-traffic village pumps; consensus is slow | Drafts ready now; ping active editors through Wiki Mentor Africa; allow 7+ days |
| 16 | Mobile `action=edit` and mobile Edit Check untested | Desktop is the MVP; a real phone test is a named task; never claim mobile until tested |
| 17 | Hausa/Igbo/Yoruba wording needs fluent speakers; machine translation is not acceptable | English + `qqq` shipped; ha/ig/yo are team tickets with speaker review |
| 18 | Rate limits (HTTP 429) during development | No search calls at edit time; fixtures stored locally; generator works offline |

**What only you or other people can do:** save anything on a wiki, install gadgets (interface admins), publish the JSON (Hausa admins), post village-pump messages, file Phabricator tasks, register on Toolhub, submit the contest form, and speak Hausa/Igbo/Yoruba.

---

## 7. Implementation plan in phases and milestones

Times are for today (18 Dec) and tomorrow (19 Dec, deadline 23:59 UTC). Each milestone ends with a check you can see.

### Phase 0: Foundation (about 1 h)
- `package.json`, ESLint (ES2019), `node --test`, the `check-es2019` script, the Storybook skeleton (html-vite, Codex tokens, viewports, a11y), `shared/i18n.js` and `shared/notice.js`, `i18n/en.json` + `qqq.json`.
- **M0 done when:** `pnpm test`, `pnpm lint`, `pnpm check-es2019` and `pnpm storybook` all run (green on an empty suite), with the Introduction page visible.

### Phase 1: A, Reference Rescue core (about 3 h)
- `parseRefs` (groups, comments, nowiki, list-defined refs, `:0` names, entities), `orphans`, `extractCxSource`, `applyFix`.
- Tests: the cases from research §1, including the orphanrescue bug as a regression case, plus 3 real pages each from ha and yo stored as fixtures.
- **M1 done when:** core tests pass. Run on the stored fixtures, the core recovers the same share of references as the research sample, and that number is printed in the test output.

### Phase 2: A, glue and UI (about 2 h)
- Read-view link, `refrescue=1` auto-run, ForeignApi fetch, template check, review panel, localized summary, visual-editor notice, visible errors.
- Glue tests with stand-ins; Storybook stories for every panel state (found all, found some, none found, source not found, network error, note to translate).
- **M2 done when:** you can load it as a user script on hawiki (`importScript` from your own user page, which only you can do), open a broken page, see the filled editor and **not** publish. I prepare exact steps and a test checklist.

### Phase 3: B, Hooked Letters (about 3 h)
- Generator (Python), `candidates.csv` with counts and example contexts, and a reviewer sheet.
- `wiki/Editcheck-config.json` + `wiki/Editcheck-config-textmatch-hausa-hooked.json`, validated with ajv.
- Source-editor panel (`core.js` finds matches; `glue.js` handles list, jump and replace-one), with optional CodeMirror underlines through `ext.CodeMirror.ready`.
- **M3 done when:** schema validation passes, panel tests pass, Storybook shows the panel, and the CSV is ready for speakers. Needs your OK for the dump download.

### Phase 4: C, Citation Alert (about 2 h)
- Category generator per wiki; `core.js` (added-categories diff → message key); `glue.js` (`postEdit`, two API calls, Codex message); Hausa help section draft (English text for speakers to translate).
- Track 2: drafts of the bot-operator request, the `ha` config block and the `inform/*` texts.
- **M4 done when:** tests pass, Storybook shows the alert, and the drafts are in `docs/community-posts/`.

### Phase 5: D, Fix-it notes (about 1 h)
- Three notes (Hausa Common.js, Somali gadgets, Dagbani Portal), each with the broken line, the fixed line, a test link, rollback and where to post. Re-checked live just before writing.
- **M5 done when:** the notes are in `docs/fix-it-notes/` and each fix is tested locally (the Hausa line parses under ES2019; the Lua guard is reviewed).

### Phase 6: Documentation and Storybook (about 2 h)
- `README.md`, `docs/user-manual.md` (plain language, screenshots from Storybook), `docs/admin-guide.md` (install, `withJS` test, rollback), and Storybook MDX: Introduction, User stories, How it works, User manual, Admin guide, Limits.
- `wiki/` ready-to-paste pages; `toolinfo.json`.
- **M6 done when:** a new team member can follow the README from zero to a running Storybook and the tests, and the user manual covers every story in Section 2.

### Phase 7: Review and hand-over (about 1 h)
- Self-review of the whole diff (correctness, security, blast radius). Full run of test, lint, ES2019 check, schema validation and the Storybook build, with the output quoted.
- Phabricator drafts finalised, plus the team "minor tweak" ticket drafts.
- `/ownership` questions for you before anything is committed or published.
- **M7 done when:** all checks are green with quoted output and you have answered the ownership questions.

**Total:** about 15 h of build time. That is tight for today plus tomorrow, so the order is **A → B → C → D → docs**. If we run late, the cut line is the CodeMirror underlines (B) and Track 2 of C. Both are then filed as team tickets.

---

## 8. Phabricator tracking

I **draft** the tickets in `docs/phabricator/`. You file them, because I never post. They follow the house template already used on #Wiki-Mentor-Africa (from T447525): Repository, Difficulty, Lane, Part of, Files you may change, Do not change, Depends on, Size, Problem, Task, Where to look, Security and input checks, Done when, and Branch.

**Before building (file now):**
1. `Epic: Proven tools for African Wikipedias (Reference Rescue, Hooked Letters, Citation Alert, Fix-it notes)`
2. `Gadget: Reference Rescue restores missing references from the Content Translation source (ha, yo)`
3. `Config: Hausa hooked-letter word list for Edit Check + source-editor panel`
4. `Gadget: Citation Alert tells editors in Hausa when their edit added a citation error`
5. `Maintainers: fix-it notes for Hausa Common.js, Somali gadgets and Dagbani Portal templates`

**After building (team "minor tweak" tickets, about 1-3 h each, good first tasks):**
- Translate the Reference Rescue messages into Hausa, Igbo and Yoruba (one ticket each, speaker review).
- Review the hooked-letter `candidates.csv` (keep/drop) as a Hausa speaker.
- Write the Hausa help section linked by Citation Alert.
- Add 3 more real-page fixtures and tests for Yoruba.
- Add CodeMirror underlines to the Hooked Letters panel (if cut).
- Test Reference Rescue on a real phone (ha.m.wikipedia.org) and report.
- Test Edit Check hooked-letter suggestions in the mobile visual editor and report.
- Add a Storybook story for the "source revision deleted" case.
- Write the Toolhub entry and register it.
- Draft the Meta request for a global interface editor to install the gadget on ig/yo (posted only after local consensus).

---

## 9. Making it last (survey P11)
- **Named owners per part**, to be decided by you after the build. Each gadget header and the admin guide name them.
- **Handoff page for interface admins:** the diff, a test link and a rollback revision, so installing is a five-minute job.
- **No servers to keep alive:** everything runs in the browser from on-wiki pages.
- **The word list lives on-wiki and is owned by Hausa speakers,** not by our repo.
- **Fixture-based tests** let anyone change the parser safely.

## 10. Decisions (answered 18 Dec)
| Question | Answer | Consequence |
|---|---|---|
| Word-list data | "Can we not take this from live data?" Yes; see below | The tool itself always runs on live data. Only the one-off counting step uses the dump. |
| Licence | "Pick the best" → **MIT for code, CC BY-SA 4.0 for the word list and help texts** | MIT is OSI-approved, is accepted by Toolhub (SPDX), credits the authors and matches translation-fix-tool. The word list is derived from hawiki text, which is CC BY-SA 4.0, so it must keep that licence. |
| Git | Yes to `git init` (done); pushing later | No commits until you ask |
| Speakers | **Nobody on the team speaks Hausa, Igbo or Yoruba** | See "Without speakers" below |
| Landing page | Yes, needed | New Phase 0.5 |
| See the whole app first | Yes | New Phase 0.5: a clickable Storybook prototype of every feature and journey, reviewed by you **before** the real code |

### Live data or dump? (B word list)
- **The tool is real and live.** Edit Check and our source-editor panel read the on-wiki JSON page every time someone edits. Reference Rescue and Citation Alert call the live API on every use.
- **Only the one-off counting step** (which plain words are really misspelled hooked words) needs every word of all **122,825 Hausa articles** (FACT, `meta=siteinfo`, 18 Dec).
- **Ways to get them:**
  - **Live API:** about 2,500 requests of 50 pages each, plus search, which is rate-limited (we hit HTTP 429 repeatedly) and counts loose matches, not exact words.
  - **Official dump:** dated 1 Dec 2026, 17 days old. It's the same text, Wikimedia asks bulk readers to use dumps, and it is reproducible.
- **Decision:** count from the dump, then spot-check the top pairs against live search before publishing. The generator can be re-run on each monthly dump.

### Without speakers (honest consequences)
- **No machine translation of interface text.** The gadgets ship with **English** messages plus translator notes (`qqq.json`). Hausa/Igbo/Yoruba translations become Phabricator tickets for community translators, recruited through Wiki Mentor Africa and the Hausa village pump.
- **The B word list can't be published without a Hausa speaker.** I make it **very conservative**: only pairs where the hooked form wins by a large margin and the plain form is never a word on its own, with names and y-pairs excluded. Its status stays **"needs Hausa speaker review"** in the repo and in the village-pump draft. The demo uses a test page.
- **The Edit Check card text** (title and message) stays English until translated. This is the same as the rest of Hausa's untranslated interface today.

---

## 11. Added: Phase 0.5, landing page and Storybook prototype of the whole app (design review gate)
This happens **before** Phases 1-5. It follows your translation-fix-tool approach: Storybook runs the product on real article text and sample data, so you can click through every journey.

| Storybook section | What you see |
|---|---|
| **Introduction** | The problem, the four parts, survey links, what's new versus reused |
| **Landing page** | The public page: what it is, who it's for, before/after screenshots, how to try it (user script line), install for admins, links to the manual, Phabricator and source. Also exported as static `site/index.html` (no external fonts or scripts), to host later on Toolforge or GitLab Pages, your choice. |
| **User stories** | The stories from Section 2 as cards, each linking to the flow that shows it |
| **Flows › Reference Rescue** | A broken Hausa page (real text, CC BY-SA) → link → editor fills in → review panel → "Show changes" diff. Plus the states: found some, none found, source missing, note to translate, network error. |
| **Flows › Hooked Letters** | The visual editor card ("alaka" → "alaƙa"), the source-editor panel list (jump, replace one) and the reviewer CSV view |
| **Flows › Citation Alert** | Save → alert; the page already had the error → no alert |
| **Flows › Fix-it notes** | Each note as an admin would read it |
| **Screens / Components** | Every panel and message, at phone/tablet/desktop sizes, with the accessibility check on |
| **User manual, Admin guide, Limits** | The written docs as Storybook pages |

**M0.5 done when:** you have clicked through every flow and said yes, or listed changes. Then Phases 1-5 build the real gadgets behind exactly these screens, with the same UI code, so the prototype is not throwaway.
**Time:** about 3 h. Total is now about 18 h. That is very tight for the deadline, so the cut line in Section 7 still applies.
