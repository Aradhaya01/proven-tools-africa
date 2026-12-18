# Research: Part C (citation-error notifications), Part D (fix-it notes), and platform rules

Date checked: 18 Dec 2026. Read-only research: no wiki edits, no logins, nothing posted.
Method: MediaWiki Action API, `load.php`, raw page fetches, Phabricator HTML, GitHub raw files. User-Agent `survey-research-script/0.1`, sequential requests with sleeps, backing off on HTTP 429.

Labels: **FACT** = observed this session (source given). **INFERENCE** = reasoned from facts, not tested. **NOT CHECKED** = could not or did not verify.

---

## C. Citation-error notifications

### C1. Qwerfjkl (bot) task 17: what it is

| Item | Finding | Label / source |
|---|---|---|
| Approval | Approved on enwiki 17 Apr 2023 (trial 50 edits). Pywikibot, automatic, continuous, exclusion compliant | FACT: `en:Wikipedia:Bots/Requests_for_approval/Qwerfjkl_(bot)_17` (raw) |
| Behaviour | Watches for pages added to configured CS1 error categories, waits 15 minutes, and if the error is still there posts a talk-page notice to the editor | FACT: BRFA "Function details"; code `en:User:Qwerfjkl_(bot)/code/CategoryMonitor` lines 60-67 (`60*15`) |
| Source code | Published on-wiki, 140 lines: `en:User:Qwerfjkl (bot)/code/CategoryMonitor`. The user page says "please ask me on my talk page" for source and that reuse is allowed. No licence named beyond that | FACT: raw page; `en:User:Qwerfjkl_(bot)` |
| How it runs | **One process, one config, many wikis.** It reads the EventStreams `recentchange` feed (all wikis), keeps `type=categorize`, non-bot edits on `*.wikipedia.org` whose language code is a key in the config and whose category title is in `CS1CATS` | FACT: CategoryMonitor lines 7-17 |
| Config page | `en:User:Qwerfjkl (bot)/CategoryMonitorConfig.json`. Keys today: `en` (7 categories), `sq` (104 categories). Only the bot account edits it. Last edit 18 Nov 2026 ("add some for sq per User talk:Qwerfjkl#sqwiki CategoryMonitorConfig update") | FACT: raw JSON + revision history API |
| Hosting | Toolforge account `qwerfjklbot` | FACT: `{{toolforge bot|account=qwerfjklbot}}` on user page |
| Opt-out | `{{bots|optout=cs1-errors}}` (or `{{nobots}}`) on the user's talk page | FACT: user page; code lines 92-104 |
| Accounts | Global group `local-bot`. Bot flag on enwiki and sqwiki only. ig: account exists (registered 25 Sep 2025), 0 edits, no flag. ha, yo: account does not exist | FACT: `meta=globaluserinfo`, `list=users` on each wiki |

#### What a new wiki (e.g. `ha`) needs: exact config

Per-wiki JSON block (schema taken from the live `sq` entry):

```json
"ha": {
  "site": "wikipedia:ha",
  "CS1CATS": ["Rukuni:CS1 errors: dates", "..."],
  "removedmessage": "removed from category",
  "causesmessage": "[[:{cause}]]",
  "editsummary": "",
  "sectionheader": "..."
}
```

| Field | Value for ha / ig / yo | Label / source |
|---|---|---|
| `CS1CATS` | Category titles **as they appear in the stream**: local category namespace + name. Namespace is `Rukuni` (ha), `Otú` (ig), `Ẹ̀ka` (yo). The CS1 category names on all three wikis are still English (`CS1 errors: ...`, and on ha/yo the older names `Pages with ... citation errors`) | FACT: `siprop=namespaces`; `Module:Citation/CS1/Configuration` on each wiki. The sq entry uses `Kategoria:` (local namespace), which shows that local prefixes are needed |
| `removedmessage` | Must be a substring of the localized "removed from category" RC comment. ha: `removed from category` (not translated); ig: `e wepụrụ na ngalaba`; yo: `ti jẹ́ yíyọkúrò nínú ojúewé` | FACT: `allmessages` `recentchanges-page-removed-from-category` |
| Message text | Three subst templates **on the target wiki**, in the bot's userspace: `User:Qwerfjkl (bot)/inform/top`, `/middle` (a `#switch` from category to explanation), `/bottom`. sqwiki has all three, localized | FACT: code line 106-108; sqwiki pages `Përdoruesi:Qwerfjkl (bot)/inform/{top,middle,bottom}` |
| `causesmessage` | The code has an `en` branch, an `sq` branch, and a fallback `cause = lambda x: x` (it shows the full category title) | FACT: code lines ~78-85 |
| Opt-out template | Code compares against the literal string `'Template:Bots'` / `'Template:Nobots'`. The local template namespace is `Samfuri` / `Templeeti` / `Àdàkọ`. Template:Bots: exists on ha, missing on ig, missing on yo (yo has Nobots) | FACT for names and existence (API). **INFERENCE**: pywikibot `title()` returns the local namespace name, so the opt-out check may not match on non-English wikis. Needs a test before launch |

#### Process for adding a wiki (observed from the sq case)

1. Local bot approval on the target wiki. sqwiki: `Wikipedia:Robotët/Kërkesë për miratim/Qwerfjkl (bot)`. It needed 30 demo edits on a sandbox page, and the account had to be created locally before a bureaucrat could flag it. (FACT: sqwiki page.)
2. Local community writes the localized `inform/*` templates. (FACT: those pages exist on sqwiki.)
3. The operator adds the wiki block to the enwiki JSON. Changes are requested on `en:User talk:Qwerfjkl`. (FACT: config edit summaries point there.)
4. **NOT CHECKED**: a written "how to add your wiki" procedure by the operator. I found none on the user page or config page.

### C2. Bot policy on ha / ig / yo

| Wiki | Local bot page | Meta Bot policy implementation | Who flags | Label / source |
|---|---|---|---|---|
| ha | None. `Wikipedia:Bot policy` redirects to the village pump `Wikipedia:Kofan al'umma`. No `Neman izinin bot`-style page among the 255 project pages | `aaa=yes, globalbots=yes` | 0 bureaucrats, so a steward via `m:Steward requests/Bot status` | FACT: `list=allpages ns=4`; `m:Bot policy/Implementation` line 287; `augroup=bureaucrat` |
| ig | `Wikipedia:Bots/Requests for approval` (active: IgboRefBot approved, Oct-Nov 2026). The local text says "standard bot policy … but not global bots" | `aaa=yes, globalbots=yes` (**this conflicts with the local page**) | 0 bureaucrats, so a steward | FACT: same sources, line 323 |
| yo | `Wikipedia:Àwọn Bot` (standard bot policy, global bots allowed) | `aaa=yes, globalbots=yes` | 0 bureaucrats, so a steward | FACT: same, line 720 |

Global policy (FACT: `m:Bot_policy` raw):
- Automatic approval covers **only** bots that fix double redirects (line 56).
- The older idea "global bots = interwiki/double-redirect only" no longer matches the text. A global bot now needs a 2-week discussion at SRB and must be "flagged on 5 or more wikis for a single task" (lines 41-45). Qwerfjkl (bot) has 2, so global status does not apply.
- Otherwise the bot needs "community approval on the most relevant local discussion page", then a bureaucrat or steward flags it (line 63). **So each of ha / ig / yo needs its own local consensus plus a steward request.**

### C3. Size of the problem (category counts)

Counted from category names in each wiki's `Module:Citation/CS1/Configuration` (`category = '...'`), using `prop=categoryinfo`. "Sum" means total category memberships; pages in several categories are counted more than once. (FACT: script `scratchpad/C/catcount.py`; output below.)

| Wiki | CS1 module generation | Categories named in config (errors + maint) | Non-empty error categories (maint excluded) | Error memberships (sum) | `Pages with reference errors` (Cite) | `Pages with script errors` |
|---|---|---|---|---|---|---|
| ha | old (1,887-line config, old names such as `Pages with empty citations`) | 80 | 38 | 15,401 | **20,874** | 2,062 |
| ig | current (2,717 lines) | 106 | 40 | 5,083 | 314 | 4,797 |
| yo | old (1,036 lines) | 41 | 19 | 4,156 | 1,763 | 1,519 |

- Largest error categories. ha: `Pages with empty citations` 4,910; `Pages with citations lacking titles` 2,013; `CS1 errors: param-access` 1,178. ig: `CS1 errors: unsupported parameter` 807; `external links` 774. yo: `Pages with citations using unsupported parameters` 1,918; `Pages with empty citations` 1,496. (FACT.)
- The tracking-category messages are the default English ones on all three wikis: `cite-tracking-category-cite-error` = "Pages with reference errors". (FACT: `allmessages`.)
- Cite error texts are **not translated into Hausa**. For example, `cite_error_ref_no_key` on ha is English. ha/ig/yo have no language fallback (they fall back straight to English). (FACT: `allmessages amlang=ha`; `meta=languageinfo`.) Effect: even a Hausa notice will link to an English error message.

### C4. Existing related work (avoid duplication)

| Item | Relevance | Label / source |
|---|---|---|
| **IgboRefBot** (operator Dolphyb) | Bot-flagged on igwiki since autumn 2026, 3,817 edits, "Reference error corrected (bot)". It **fixes** reference errors on ig. That is a different job from notifying editors, but the same pages, so coordinate | FACT: `list=users`, `usercontribs` on ig; ig BRFA page |
| Toolhub `toolforge-wikipedia-citation-maintenance` | "detect, report, and fix citation-related issues … starting with Igbo Wikipedia" (probably the same project as above) | FACT: Toolhub API |
| Toolhub `toolforge-cs1-fixer`, `toolforge-smallem` | Web apps for fixing CS1 errors. No notification | FACT: Toolhub API |
| A user script that tells the editor "your edit added a citation error" after saving | **None found.** CirrusSearch `insource:"postEdit" insource:"CS1"` (ns 2, 8, JS) on enwiki gives 3 hits, all `User:Alexis Jazz/Factotum*.js`, where `postEdit` is used for an unrelated VE header fix (Factotum.js:11867). Control query `insource:"postEdit"` gives 52 hits, so the search works | FACT |

### C5. Fallback the team owns: a post-save gadget

INFERENCE (design based on facts above). Use it if the operator does not respond, or as well as the bot.
- Hook: `mw.hook('postEdit')`. The module `mediawiki.action.view.postEdit` is registered on ha (FACT: startup registry). On save, call `action=query&prop=categories&clshow=hidden&revids=` for the new revision and its parent revision (or `action=parse&oldid=`), compute which CS1/Cite error categories were **added**, and show a Codex message (Hausa text) that links the matching help section.
- Advantages: immediate (instead of 15 minutes later), private to the editor (no talk-page post), no bot approval. As a default gadget it needs only an interface admin and local consensus.
- Limits: only reaches people who have it on (default-on needs consensus). It does not see edits from apps or bots. It also adds two API calls per save.
- Lighter partial option: many CS1 error messages are hidden by CSS. Wikis often unhide them for everyone with `.mw-parser-output .cs1-hidden-error{display:inline}` in Common.css. **NOT CHECKED** for ha/ig/yo.

---

## D. Fix-it notes: current status (re-checked 18 Dec 2026)

### D1. Hausa `MediaWiki:Common.js`: **STILL BROKEN**

| Item | Finding | Label / source |
|---|---|---|
| Symptom | `load.php?modules=site&only=scripts` returns only `mw.log.error("Parse error: Unexpected: . on line 37 in MediaWiki:Common.js")`. **The entire site script does not run**, including the older `withJS`/`withCSS` loader in lines 1-20 | FACT |
| Cause | rev 987931, Ammarpad, 2026-11-18T12:18:22Z, "add temporary script for 1M milestone program". Line 37: `const edits = data?.query?.statistics?.edits;`. Optional chaining is ES2020; ResourceLoader validates with ES2019 (see P1) | FACT: history API, raw page line 37 |
| Second issue | Line 29 calls `mw.util.wikiScript` **outside** the `mw.loader.using('mediawiki.util')` callback | FACT (code). INFERENCE: this is a load-order race (`site` does not declare a dependency on `mediawiki.util`) |
| Minimal fix | Line 37 becomes `var edits = data && data.query && data.query.statistics && data.query.statistics.edits;`. Line 29 becomes `mw.config.get('wgScriptPath') + '/api.php?...'`, or move the IIFE inside the existing `using` block. `async`/`await`/`const`/template literals are ES2017 and are fine | INFERENCE (follows from P1) |
| Who can fix | Interface-admin on ha: **1**, Ammarpad (the author; last edit 2026-12-07) | FACT: `augroup=interface-admin`, usercontribs |
| Where to post | First `ha:MediaWiki talk:Common.js` and `User talk:Ammarpad`. Then village pump `ha:Wikipedia:Kofan al'umma` (active, last edit 2026-12-16). If there is no answer: `m:Steward requests/Miscellaneous` (venue for help from global interface editors) | FACT for page names; venue from `m:Interface_administrators` line 19 |

### D2. Somali Wikipedia gadgets: **STILL BROKEN, exactly 10 of 115**

`list=gadgets` returns 115 gadgets today (the survey said 92). Each was loaded with `load.php?modules=ext.gadget.<id>&only=scripts`. Control: the same grep finds the known ha error. (FACT.)

| Gadget | Parse error (file:line) | Visible cause (FACT: raw line) |
|---|---|---|
| Twinkle | Gadget-twinklewelcome.js:45 | `\vert{}\vert{}` where `\|\|` should be (LaTeX-style corruption) |
| morebits | Gadget-morebits.js:3861 | `} else {`, broken structure further up |
| Navigation_popups | Gadget-popups.js:3582 | `return typeof x === '`, string cut off |
| ImageAnnotator | Gadget-ImageAnnotator.js:1344 | a stray `-` before a translated comment |
| ProveIt-classic | `Unexpected: \` | escaping corruption |
| MenuTabsToggle | Gadget-MenuTabsToggle.js:50 | unterminated string |
| XFDcloser-core | Gadget-XFDcloser-core.js:21 | bundled file damaged |
| XFDcloser-core-beta | Gadget-XFDcloser-core-beta.js:21 | same |
| Calculator | Gadget-calculator.js:1582 | translated text broke the quotes: `" + itemId ] oo …"` |
| libSettings | Gadget-libSettings.js:2 | bundled JSON string broken by translated text |

- INFERENCE: these are damaged by machine-translating or escaping the **code** itself, not by the ES version. Minimal fix: restore each file from its upstream (enwiki / the gadget's repo) and put Somali strings only in message tables.
- Who: so interface-admin **1**, Isma4l (active 2026-12-18). Post at `so:Wikipedia:Goob` (village pump, last edit 2026-12-06) and on `User talk:Isma4l`. (FACT.)

### D3. Dagbani Portal templates: **STILL BROKEN**

| Item | Finding | Label / source |
|---|---|---|
| Symptom | Parsing `{{Portal|Ghana}}` and `{{Portal bar|Ghana}}` gives `Lua error: bad argument #2 to 'title.new' (unrecognized namespace name 'Portal')` and adds `Pages with script errors` | FACT: `action=parse` on dag |
| Cause | dag has no Portal namespace (100). Namespaces ≥100: 104 `Salima` (holds lesson-style pages, not portals), 126 MOS, 710, 828, 1728. `Module:Portal` line 154: `mw.title.new(portal,"Portal")`. `Module:Portal bar` line 73 builds `[[Portal:%s]]` links | FACT: siteinfo; raw modules |
| Scale | Module:Portal used in 444 articles, Module:Portal bar in 181. dag `Pages with script errors` has 1,047 pages (not all from this) | FACT: embeddedin (paged), categoryinfo |
| Minimal fix | Short term: in Module:Portal, guard with `if mw.site.namespaces.Portal then … end` (otherwise treat it as "no portals"), and in Portal bar return an empty string when the namespace is missing. Proper fix: request a Portal namespace through Phabricator (#Wikimedia-Site-requests) **only if** the community wants portals | INFERENCE |
| Who can fix | **Anyone.** Both modules are unprotected (`protection: []`). Scribunto modules are not interface pages; no interface-admin needed. dag interface-admins: 0 | FACT |
| Where to post | `dag:Wikipedia:Mabiligu dundɔŋ` (village pump; last edit 2026-11-16, MassMessage), plus `Module talk:Portal` | FACT (name via Wikidata Q16503 sitelinks) |

---

## Platform rules (Wikimedia best practice, Dec 2026)

### P1. JavaScript syntax that ResourceLoader accepts: **target ES2019**

| Evidence | Label / source |
|---|---|
| `includes/ResourceLoader/Module.php:992`: `Peast::ES2019( $contents )->parse();`. The comment says it runs for `modules=site`, `modules=user` and Gadgets (lines 974-977) | FACT: wikimedia/mediawiki master |
| `resources/src/startup/startup.js:39-64`: feature tests "Ensure ES2019 runtime API … grammar and syntax support" | FACT |
| T419142 (ES2017 → ES2019): **Resolved**. T429706 (ES2019 → ES2020, which would allow `?.` and `??`): **Open**. Blockers listed: minifier support (T386530, Resolved) and sign-off on browser support. T434710 (→ ES2021): Open | FACT: Phabricator pages |
| Gadget option `requiresES6` (skips validation) was **removed in MW 1.47** (gerrit 1337991). ha runs 1.48.0-wmf.9, so there is no escape hatch | FACT: `mw:Extension:Gadgets` "Removed options" table; siteinfo generator |
| Live proof: ha Common.js fails on `?.` | FACT (D1) |

**Safe target: ES2019 syntax.** Allowed: `const`/`let`, arrow functions, classes, template literals, `async`/`await`, spread, optional catch binding, `Object.fromEntries`. **Not allowed:** `?.`, `??`, BigInt, dynamic `import()`, `||=`, numeric separators. Enforce in CI with `eslint-config-wikimedia` (client ES2019 profile), plus a Peast-equivalent parse check (e.g. acorn with `ecmaVersion: 2019`). (RECOMMENDATION; exact preset name NOT CHECKED.)

### P2. Gadget definition format on ha / ig / yo

| Wiki | `MediaWiki:Gadgets-definition` | Gadgets | JSON / "Gadget definition" namespace |
|---|---|---|---|
| ha | exists (810 bytes) | 3: WikimediaHausaApp, RTRC, Twinkle | not enabled (API rejects ns 2300) |
| ig | exists (44 bytes) | 1: HotCat | not enabled |
| yo | exists (2,163 bytes) | 16 (Twinkle, popups, HotCat, wikEd, …) | not enabled |

FACT: `list=gadgets`, `prop=info`, `list=allpages apnamespace=2300` (error "Unrecognized value"). **Use the classic `MediaWiki:Gadgets-definition` line format.** None of the gadgets on ha/ig/yo failed `load.php` validation today (FACT).

### P3. Codex and Vue in gadgets: **yes**

- `vue`, `@wikimedia/codex`, `codex-styles`, `mediawiki.codex.messagebox.styles` are registered on ha, and `@wikimedia/codex` loads. (FACT: ha startup module registry; `load.php?modules=@wikimedia/codex`.)
- Package gadgets can include `.vue` files (since MW 1.45) and `codexIcons=`. (FACT: `mw:Extension:Gadgets`, lines 354 and 366.)
- **Local precedent on ha:** `WikimediaHausaApp [package|dependencies=vue,@wikimedia/codex,mediawiki.util,mediawiki.api|…|codexIcons=cdxIconClose] | WikimediaHausaApp.js | WikimediaHausaApp/main.vue | … | WikimediaHausaApp/i18n.json`, maintained by Ammarpad. (FACT: ha Gadgets-definition.) Follow this pattern.

### P4. i18n for gadgets

| Option | Notes | Label |
|---|---|---|
| Package gadget with `i18n.json` + `mw.messages.set()` | Used on ha today (WikimediaHausaApp/i18n.json, keyed `en`, …) | FACT |
| `messages=` gadget option | Loads existing interface messages (core/extension keys). Useful for reusing translated core strings | FACT: option is in the Extension:Gadgets definition schema; INFERENCE on use |
| Inline message table with a manual fallback chain | ha/ig/yo have **no fallbacks** (straight to `en`), so always include `en` | FACT: `meta=languageinfo` |
| translatewiki.net | **NOT CHECKED.** translatewiki.net returned a Cloudflare bot challenge (HTTP 403) to the script, so it was not bypassed. Gadgets usually live outside translatewiki. Recommend banana-format `i18n/*.json` in the repo, synced into the package gadget's JSON page | RECOMMENDATION |

### P5. Who can edit site JS/CSS

| Wiki | interface-admin | sysop | bureaucrat |
|---|---|---|---|
| ha | 1 (Ammarpad) | 19 | 0 |
| ig | 0 | 3 | 0 |
| yo | 0 | 4 | 0 |
| so | 1 (Isma4l) | NOT CHECKED | NOT CHECKED |
| dag | 0 | NOT CHECKED | NOT CHECKED |

- On ha, `sysop` has `editinterface` and `editsitejson` but **not** `editsitejs`/`editsitecss`. Only `interface-admin` has those. (FACT: `siprop=usergroups`.) INFERENCE: sysops can edit `MediaWiki:Gadgets-definition` (wikitext) and gadget `.json` pages, but not the `.js`/`.css`/`.vue` files.
- Global interface editors: **25** (FACT: `globalallusers agugroup=global-interface-editor`). They may act on small wikis "for non-controversial maintenance, or by request of the local community", and should avoid wikis with established processes (FACT: `m:Global_interface_editors` lines 8-14). Request venue: `m:Steward requests/Miscellaneous` (FACT: line 40 there, and `m:Interface_administrators` line 19).
- Getting a local interface-admin when a wiki has no bureaucrats: `m:Steward requests/Permissions#Interface administrator access` (FACT: `m:Interface_administrators` line 18).
- **2FA is required and enforced** for interface admins and global interface editors (FACT: `{{2FA-required|enforced=1}}` / `enforced=yes` on both meta pages).

### P6. Security norms

| Rule | Finding | Label |
|---|---|---|
| CSP | The ha page view sends an **enforcing** `content-security-policy`. `script-src` allows WMF domains, `*.toolforge.org`, `*.wmcloud.org`, and also some CDNs (jsdelivr, unpkg, cdnjs, raw.githubusercontent.com, *.google.com, …). `object-src 'none'`. Violations are reported to `api.php?action=cspreport` | FACT: response header |
| Third-party policy | `m:Third-party resources policy` redirects to "2023 Third-party resources policy draft": consultation closed July 2023, **not adopted as policy** | FACT |
| Practice | Even where CSP allows it, loading from non-WMF hosts sends readers' IPs to third parties, which conflicts with the privacy policy's expectations. **Load nothing from outside WMF.** Bundle Codex from ResourceLoader and call only same-wiki `api.php`. Toolforge APIs are allowed by CSP but count as a dependency; avoid them for default gadgets | INFERENCE / RECOMMENDATION |
| Review | Use `mw.Api` (CSRF tokens handled), never `innerHTML` with wiki data (XSS), no `eval`. Code goes through interface-admin review on-wiki; keep the source in a public repo with tests | RECOMMENDATION |

### P7. Phabricator `#Wiki-Mentor-Africa`

- **Exists.** `https://phabricator.wikimedia.org/tag/wiki-mentor-africa/`, project id 6926, `PHID-PROJ-jebe6cdiag2dv2be45zl`. (FACT.)
- Workboard has 717 cards. Columns: Backlog, Mini Hackathon, Non-Technical Tasks (Outstanding), Blocked, Pending, In progress, Review, Merged, Complete (deployed), Non-Technical Tasks (Completed). Most common co-tags: wdaudiolex 295, **pulac 176**, sourcewiki 91, good_first_task 80, documentation 65, tool-scout 40. (FACT: parsed workboard HTML.)
- Sample titles (FACT): T449666 "Review and Validate the Complete Scout Contributors Guide Swahili Translation"; T449642 "Review and validate the complete Scout Contributors Guide Hausa translation"; T447525 "Docs: User Manual sections on adding missing forms and completing forms"; T449455 "Website: One click on a picture publishes it to Wikidata, with no preview, credit or undo"; T447526 "Maintainers: tell the Lexeme Forms maintainers PULA will read their template API…".
- House task template, from T447525 (FACT): **Repository · Difficulty · Lane · Part of (epic) · Files you may change · Do not change · Merge request target · Depends on · Blocks · Size ("one merge request, about 1 to 2 days…") · Problem · Task · Where to look · Resources to learn · Security and input checks · Done when · Branch (`T447525/forms-manual`) · "To work on this task: Assign/Claim, move to In progress, comment 'Taking this'".** Titles start with an area prefix (`Website:`, `API:`, `Docs:`, `Maintainers:`, `Epic:`). Copy this format.

### P8. Toolhub registration (toolinfo.json, schema 1.2.2)

- Required: `name`, `title`, `description`, `url`. (FACT: `wikimedia/toolhub` `jsonschema/toolinfo/1.2.2.json`, `definitions/tool.required`.)
- Useful optional fields: `tool_type` (enum includes `gadget`, `user script`, `bot`), `for_wikis` (e.g. `hawiki`), `available_ui_languages`, `repository`, `license` (SPDX), `author`, `bugtracker_url` (the Phabricator tag), `user_docs_url`, `developer_docs_url`, `privacy_policy_url`, `translate_url`, `keywords`, `icon`, `experimental`. `title` is recommended at 25 characters or fewer. (FACT: same file.)
- Register on Toolhub with a Wikimedia login, or host a toolinfo.json URL for crawling. **NOT CHECKED** this session (no login).

---

## Constraints that will restrict the build

1. **ES2019 ceiling, no bypass.** `?.`, `??` and newer syntax make the whole module fail silently. Gadgets and site JS are validated server-side (P1), and `requiresES6` is gone.
2. **Almost no interface admins.** ha 1, ig 0, yo 0 (P5). Every `.js`/`.css`/`.vue` deploy depends on one person or on the 25 global interface editors (2FA-gated) via a meta request.
3. **No local bureaucrats on ha/ig/yo.** Bot flags and interface-admin rights go through stewards after local consensus (C2, P5).
4. **Part C bot is not ours.** It is one shared config on enwiki edited only by the operator, needs local BRFA/consensus per wiki, the bot has no account on ha/yo, and the opt-out check may not work with localized namespaces (C1).
5. **Old CS1 modules on ha and yo** use old category names, so category lists differ per wiki and will change if the module is updated (C3).
6. **English leaks through.** Cite/CS1 error texts and RC messages are untranslated on ha (C3, C1), and there are no fallback languages.
7. **ig already has IgboRefBot** fixing reference errors. A notifier must not duplicate it or conflict with it (C4).
8. **Third-party loading** is allowed by CSP for some CDNs, but privacy norms forbid it (P6).
9. **Classic Gadgets-definition only.** No JSON definition namespace on these wikis (P2).
10. **Village pumps have low traffic** (ig last edit Sep 2026, yo Aug 2026), so consensus may be slow (D, C2).
11. **translatewiki could not be checked** (bot challenge), so i18n hosting is unconfirmed (P4).

## How to handle each

| # | Handling |
|---|---|
| 1 | CI gate: ESLint with Wikimedia's ES2019 client config, plus a parse-with-ES2019 test over every built file. Add a smoke test that loads the module via `load.php` on a test wiki and fails on `mw.log.error`. Keep D1's fix as the worked example in the docs |
| 2 | Package everything as **one** package gadget per part (like WikimediaHausaApp) so each deploy is a single reviewed paste. Prepare an "interface-admin handoff" page with the diff, a test link (`withJS` on a user subpage), and a rollback revision. Ask Ammarpad early. For ig/yo, prepare a `m:Steward requests/Miscellaneous` request with a link to local consensus |
| 3 | Start local discussions on Kofan al'umma / Ụ̀gbàmmiri / Abẹ́ igi in week 1. Steward requests take time |
| 4 | Two-track plan for C: (a) ask Qwerfjkl on `en:User talk:Qwerfjkl` to add ha, with the config block, localized `inform/*` text and local BRFA ready (prepare it, do not post it without the user's go-ahead); (b) build the team-owned `postEdit` gadget (C5), which needs no bot approval. Raise the opt-out namespace issue with the operator, with a suggested fix (compare `template.title(with_ns=False)` or use the namespace number) |
| 5 | Generate category lists from each wiki's `Module:Citation/CS1/Configuration` at build time (as `catcount.py` does), never by hand |
| 6 | Put Hausa help text in our own messages (i18n JSON) and link to Hausa help pages we write. Offer translations of `cite_error_*` through translatewiki as a contribution task |
| 7 | Contact Dolphyb (IgboRefBot) before enabling C on ig. Position C as "tell the editor" and IgboRefBot as "fix later" |
| 8 | Load only ResourceLoader modules and same-wiki `api.php`. No CDNs, no Toolforge calls in default gadgets |
| 9 | Ship a ready-to-paste `Gadgets-definition` line plus the `MediaWiki:Gadget-*.js/.json/.vue` pages |
| 10 | Also ping known active local editors (e.g. via the Wiki Mentor Africa community) and allow 7+ days per discussion |
| 11 | Default to repo-hosted banana JSON. Ask on Phabricator / translatewiki support whether gadget message groups are accepted |

Scratch evidence (raw API dumps, scripts): `/tmp/claude-1000/s/995636315868/scratchpad/C/`.
