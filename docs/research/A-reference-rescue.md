# A. Reference rescue — research notes

Date: 2026-12-18. Research only, nothing was built, edited or posted. Every request was anonymous, read-only and sequential, with User-Agent `survey-research-script/0.1`.
Labels: **FACT** = observed this session (URL, API call or file:line given), **INFERENCE** = reasoned from facts, **NOT CHECKED** = open.
Scratch data (raw JSON and scripts): `/tmp/claude-1000/s/995636315868/scratchpad/A/` (`sample_*.json`, `orphans_*.json`, `errkeys_*.json`, `misc.json`, `bin/*.py`).

## TL;DR

- **FACT**: CX/SX always writes `[[:<lang>:Special:Redirect/revision/<id>|<title>]]` into the creation summary, and always tags the edit `contenttranslation`. The wording around it varies (localized, English fallback, section-translation variant). Parse the link, not the sentence.
- **FACT**: In "Pages with reference errors", a CX-created first revision was found on **ha 29/30, ig 30/30, yo 16/30** sampled pages.
- **FACT**: In 24 CX pages (8 per wiki), 14 pages had orphaned named refs (28 orphans in total). **28/28 definitions were found in the CX source revision.** That matches the earlier hawiki measurement (41/42).
- **FACT**: The category sizes are very different: ha 20,874 pages, yo 1,763, ig 314. **IgboRefBot** (a bot-flagged account on igwiki, operated by User:Dolphyb, 3,817 edits since 2026-09-28) already fixes reference errors on igwiki, using English Wikipedia as its source. Hausa is where the need is.
- **FACT**: orphanrescue.js (CC0) works only in the source editor, and only from the page's own history. Its ref parser has a real bug, shown below. Reuse its idea and UI pattern, not its regexes.
- **FACT**: An anonymous cross-wiki read works: enwiki returns `access-control-allow-origin: *` when `origin=*` is passed.
- **FACT**: ha, ig and yo all have Template:Cite web, Cite news, Cite book, Cite journal and Webarchive. On yo, Cite news and Cite book are legacy `Citation/core` templates that don't take `archive-url`.
- **FACT**: Interface admins: ha 1, ig 0, yo 0. That is a deployment blocker for a *gadget* on ig and yo, but not for a user script.

---

## 1. User:Dahawk04/orphanrescue.js (v1.3.0)

Source: https://en.wikipedia.org/w/index.php?title=User:Dahawk04/orphanrescue.js&action=raw (287 lines, saved as `scratchpad/A/orphan.js`).

| Aspect | Finding | Label / evidence |
|---|---|---|
| Licence | `@license CC0-1.0 / Public Domain` in the header. We can copy it freely. Attribution is still courteous. | FACT `orphan.js:5` |
| Activation | Runs only when `wgAction==='edit'` or the URL contains `action=edit` / `veaction=edit`. | FACT `:19-24` |
| Modules | `mediawiki.util`, `mediawiki.api` | FACT `:26` |
| Read/write text | Reads and writes `#wpTextbox1.value` directly, with a fallback to `textarea.mw-editfont-monospace`. Otherwise it shows an alert asking you to "switch to source editor". | FACT `:30-48` |
| Parsing | Two regexes: `REF_WITH_BODY` and `REF_SELF`. A name can be `"x"`, `'x'` or bare. The `group` attribute is ignored, so names collide across groups. | FACT `:58-59`, `:68-93` |
| Definition source | (1) The textarea snapshot taken at load (catches defs deleted during this session). (2) The last 25 revisions of the same page (`rvlimit 25`, `rvstartid=wgRevisionId`). **No cross-wiki lookup.** | FACT `:115-130`, `:168-182` |
| Insertion | Turns the **first self-closing use** into `<ref …>content</ref>` by replacing the trailing `/>`. Fallback: inserts before the first `name="x"`, or appends at the end. | FACT `:96-112` |
| Summary | Appends "Rescued orphan refs" to `#wpSummary`. | FACT `:210-214` |
| UI | Inline button next to `#wpSave`, plus portlet links in `vector-page-tools` (Vector 2022 only), plus a debug alert. It uses the deprecated `mw-ui-button` class. A `MutationObserver` on the whole document re-adds the buttons. | FACT `:15`, `:244-286` |
| Editors | Classic/WikiEditor textarea only. **VisualEditor: no.** VE has no `#wpTextbox1`, so the script alerts. **CodeMirror: unsafe.** Writing `.value` on the hidden textarea bypasses CM6 (see §4). | FACT `:30-48`, plus INFERENCE from the CodeMirror source in §4 |

**Bug (FACT, reproduced with node, `scratchpad/A/t.js`):** `REF_WITH_BODY` uses `[^>]*` for the attributes, so it also matches `<ref name="a"/` and then lazily runs on to the next `</ref>` in the page. Input `A<ref name="a"/> B<ref>{{cite web|url=x}}</ref>` gives `DEF a => " B<ref>{{cite web|url=x}}"`. The result is that an orphan counts as "defined" whenever any later unnamed ref exists. This happens on almost every article, so the script silently misses most orphans.

Other edge cases (FACT from reading the code, unless marked otherwise):

| Case | Behaviour in orphanrescue.js | What we need |
|---|---|---|
| `{{sfn}}` / `{{harvnb}}` | Ignored. These are not `<ref name>`, and their errors are not `cite_error_*`. | Out of scope |
| `{{r|name}}` | Not seen as a use. Exists on ha, ig and yo (§5). | Optional. **FACT**: 2 of 30 rendered `cite_error_references_no_text` in our sample were not found by a tag-only parser (yo "Dare Olatunji", ig "Jean Bodel"). These are likely template-generated uses (INFERENCE). |
| List-defined refs `{{reflist|refs=<ref name=x>…</ref>}}` | Seen as definitions in the target (correct). Also found in the source (correct). | Same. Our test parser also handles them. |
| `group=` | Ignored, so a `group=n` def satisfies a plain use. | Key on `(group, name)`. **FACT**: hawiki "Ibrahima Cissé" has an orphan `group="lower-alpha" name="UEL"`, and its source has it. |
| Names with spaces/quotes | `"x y"` works. Bare names stop at whitespace, which matches MediaWiki. HTML entities and `&quot;` are not normalised. | Trim, and decode entities before comparing (INFERENCE) |
| `<!-- -->` / `<nowiki>` | **Not stripped.** A commented-out def counts as defined (FACT, node test). | Strip or mask them before parsing |
| `<ref name=x></ref>` (empty body) | Counts as a definition with empty content. | Treat it as a use |

**Reuse vs write.** Reuse: the overall flow (detect, recover, upgrade first use, append summary, notify), the CC0 code structure, and the "upgrade first self-closing use" insertion strategy. Write: a group-aware parser that masks comments; a source-revision fetch from another wiki; i18n (ha, ig, yo, en); the CodeMirror-safe text access; a review/diff step; and tests.

## 2. CX creation summary: message keys, regex, prevalence

**Message keys and how $1 is built (FACT):**
- Full-page CX: key `cx-publish-summary`. `$1` = `'[[:' . SiteMapper::getDomainCode(from) . ':Special:Redirect/revision/' . sourceRevisionId . '|' . sourcetitle . ']]'`, rendered `->inContentLanguage()`. Source: ContentTranslation `includes/ActionApi/ApiContentTranslationPublish.php:96-104`. Tags `contenttranslation` (plus `contenttranslation-v2`): same file `:131-133`.
- Section translation (SX, mobile): keys `cx-sx-publish-lead-section-summary` ($1 = link) and `cx-sx-publish-summary` ($1 = section, $2 = link). Same link format, `inContentLanguage`. Source: `includes/ActionApi/ApiSectionTranslationPublish.php:81-89`. Tags `contenttranslation` + `sectiontranslation`: `:396-408`.

**Live text** (FACT, `action=query&meta=allmessages&ammessages=cx-publish-summary|cite-tracking-category-cite-error&amlang=<xx>`, plus `i18n/{ha,ig,yo}.json` on GitHub master):

| Wiki | cx-publish-summary | cx-sx-publish-lead-section-summary | cite-tracking-category-cite-error |
|---|---|---|---|
| ha | `An ƙirƙira ta hanyar fassara shafin "$1"` | `Ƙirƙira ta hanyar buɗe sashe daga shafi "$1"` | `Pages with reference errors` |
| ig | `Ekere na itugharị ihụakwụkwọ nke a "$1"` | (not translated, so English fallback) | `Pages with reference errors` |
| yo | `O ti ṣẹ̀dá àyọkà nípa ṣíṣe ògbufọ̀ ojú-ewé "$1"` | (not translated, so English fallback) | `Pages with reference errors` |
| en | `Created by translating the page "$1"` | `Created by translating the opening section from the page "$1"` | (category handler) |

The category is untranslated on all three wikis: `Category:Pages with reference errors`.
Observed variants in real summaries (FACT, from samples): English `Created by translating the page …` on ha (older edits, before the translation existed), and English `Created by translating the opening section from the page …` on yo (SX). Source language `simple` appears once on ha.

**Robust extraction (recommendation):** ignore the sentence and match only the link CX itself generates:
```js
const CX_SRC = /\[\[:([a-z][a-z0-9-]*):Special:Redirect\/revision\/(\d+)\|([^\]]*)\]\]/;
// m[1] = domain code (e.g. en, simple) → https://${m[1]}.wikipedia.org/w/api.php
// m[2] = source revision id, m[3] = source title
```
Also confirm the `contenttranslation` tag on the same revision (`rvprop=ids|comment|tags`). Fallback if the summary is missing or hidden: use the page's `langlinks` to the source wiki, and take the source revision current at the CX timestamp (`rvstart=<ts>&rvdir=older&rvlimit=1`). (INFERENCE: not built or tested.) `list=cxpublishedtranslations` exists (FACT, ha API), but it can't filter by title, so it is not useful per page.

**Prevalence** (FACT, `scratchpad/A/bin/sample.py`). Method: 30 random members of ns0 in the category. First revision via `prop=revisions&rvdir=newer&rvlimit=1&rvprop=ids|comment|tags`. Seed 42. Where the category has more than 500 pages, members were pooled from 6 sort-key prefixes (B, D, I, M, S, Y). That makes it a convenience sample, not uniform.

| Wiki | Category size (`prop=categoryinfo`) | First rev has CX tag | Regex hit | Source langs |
|---|---|---|---|---|
| ha | 20,874 | 29/30 | 29/30 | en 28, simple 1 |
| ig | 314 | 30/30 | 30/30 | en 30 |
| yo | 1,763 | 16/30 | 16/30 | en 16 |

Tag and regex agreed on every page (FACT). yo's non-CX pages were created by hand or by pasting from English (summaries like `Ṣ'èdá ojúewé pẹ̀lú "{{Infobox…`), and by old 2008-2012 edits.

Three real examples per wiki (FACT, title → source revision):
- ha: Dabenarti → en 947287934; Babban Dajin Northumberland → en 1237404958; Ido da aka yi wa Deotale → en 1361573701
- ig: Freemartin → en 1230122481; Asystasia gangetica → en 1090346071; Ndepụta nke ihe omume Tiny Toon Adventures → en 1180618445
- yo: Diana Mitchell → en 1170190392; Barbara Burke → en 1055909171; Ituen Basi → en 1345258780

**What errors actually appear** (FACT, `action=parse&page=…&uselang=qqx`, so error message keys show raw; `scratchpad/A/errkeys_*.json`), 8 CX pages per wiki:

| Wiki | Pages with orphans / 8 | Orphan names | Found in source rev | Other errors seen |
|---|---|---|---|---|
| ha | 7 | 19 | 19 | `references_duplicate_key` (2), `group_refs_without_references` (1) |
| ig | 2 | 2 | 2 | `included_ref` (Closing `</ref>` missing, 5/8 pages), `group_refs_without_references` (1) |
| yo | 5 | 7 | 7 | `references_duplicate_key` (1), `references_missing_key` (1) |

Orphan names are often VE/CX auto names such as `:0`, `:1` and `:3`, and these still match the source (FACT, e.g. yo "Immaculée Birhaheka" `:0,:1,:3` all found). INFERENCE: ig's remaining errors are mostly other kinds (`included_ref`) because IgboRefBot has already cleared the named-ref orphans there.

## 3. Fetching enwiki wikitext from a gadget on ha.wikipedia.org

**Verified with curl (FACT):**
```
GET https://en.wikipedia.org/w/api.php?action=query&prop=revisions&revids=1300021014
    &rvprop=content|ids&rvslots=main&formatversion=2&format=json&origin=*
(with header Origin: https://ha.wikipedia.org)
→ HTTP/2 200, access-control-allow-origin: *, access-control-allow-credentials: false
→ "Bintou Sanankoua", rev 1300021014, 8,307 bytes, 19 <ref tags
```
- **Option A: `new mw.ForeignApi('https://en.wikipedia.org/w/api.php', { anonymous: true })`.** In core `mediawiki.ForeignApi.core.js`, `anonymous` sets `withCredentials:false` (`:65`) and `getOrigin()` returns `'*'` (`:89-92`). (FACT, GitHub master.) Without `anonymous`, it sends the user's origin with credentials. That's unnecessary for public reads.
- **Option B: plain `fetch(url + '&origin=*')`.** It is equivalent and has no module dependency. Recommendation: `mw.ForeignApi({anonymous:true})`, for consistency with MW conventions and its built-in error handling. Either is fine.
- Use `revids=<id>`, not the title: we want the exact revision that was translated. Handle `badrevids` (deleted or suppressed revision) by falling back to langlinks (§2). Use `https://${domainCode}.wikipedia.org`, since `simple` occurs.

## 4. Editor integration

**(a) Source editor / WikiEditor / CodeMirror 6: realistic.**
- CodeMirror 6 registers a `$.textSelection` override on both the CM view and the hidden `#wpTextbox1` (FACT, CodeMirror ext `resources/codemirror.js:1118-1122`). `CodeMirrorTextSelection.getContents/setContents` exist (`resources/codemirror.textSelection.js:35,46`). So `$('#wpTextbox1').textSelection('getContents')` / `('setContents', text)` is the **supported, editor-agnostic way**: it works for a plain textarea, WikiEditor, and CM6. Writing `.value` directly (as orphanrescue does) leaves CM6 out of sync (INFERENCE from the override). Load the `jquery.textSelection` module. Hook `ext.CodeMirror.ready` exists if needed (FACT `codemirror.js:93`).
- Summary field: `#wpSummary`. Diff: the user clicks "Show changes" (`#wpDiff`), and the core diff and edit-conflict handling come for free.

**(b) VisualEditor (desktop and mobile): possible in theory, too big for one day.**
- Hooks exist: `ve.activationComplete` (FACT, `ve.init.mw.ArticleTarget.js:585`), `ve.activate`, `ve.deactivate`, `ve.wikitextInteractive` (`ve.init.mw.DesktopArticleTarget.js:1038,1152,1516`). Plugin loading: `mw.libs.ve.addPlugin('ext.gadget.foo')` (`ve.init.mw.DesktopArticleTarget.init.js:875-887`).
- Reference model API: `ve.dm.MWReferenceModel` has `insertInternalItem`, `updateInternalItem(surfaceModel)`, `insertReferenceNode` and `findInternalItem` (FACT, Cite `modules/ve-cite/ve.dm.MWReferenceModel.js:181-308`). Filling an orphan means: find `mwReference` nodes whose listKey is `literal/<name>` with no `contentsUsed` (`ve.dm.MWReferenceNode.js:163,367-424`), convert the English **wikitext** into a VE sub-document (Parsoid round-trip), and update the internal item. That relies on internal, unstable VE APIs and needs Parsoid conversion. **Not feasible in 1 day** (INFERENCE).
- Gadget loading: the Gadgets `actions=edit` option does not cover VE, which runs on `action=view` with `veaction` (INFERENCE from the Gadgets docs at https://www.mediawiki.org/wiki/Extension:Gadgets, which also say "Do not use `targets`"; gadgets now load on all skins, including Minerva, unless restricted by `skins`).
- 2017 wikitext editor (VE source mode): no `#wpTextbox1`. Text lives in the VE surface. **NOT CHECKED** for a safe read/replace API.
- **Pragmatic VE answer:** when VE is active, show a notice: "This page has N missing references. [Fix in source editor]". The button links to `?action=edit&refrescue=1`.

**(c) "Fix it" button on the read view: recommended entry point.**
- Show it only when the page is in `Category:Pages with reference errors` (`mw.config.get('wgCategories')`) and `wgAction==='view'`.
- Safest flow: the button goes to `?action=edit&refrescue=1`. The gadget applies the fix through `$.textSelection` and pre-fills the summary. The user sees the standard "Show changes" diff and clicks Publish themselves. No custom save code is needed, and core handles edit conflicts, AbuseFilter, CAPTCHA and tags.
- Alternative: in-page dialog, `action=compare` (fromrev / totext) for the diff, then `api.postWithEditToken({action:'edit', baserevid, basetimestamp, starttimestamp, nocreate:1, summary})`. More code, and it re-implements conflict handling. Use only if there's time.
- Norms (FACT, enwiki `Wikipedia:Bot policy` §Assisted editing, `WP:ASSISTED`/`WP:MEATBOT`): tools that "do not alter Wikipedia's content without some human interaction" are assisted editing, not bots. High speed or volume can be seen as disruptive, and large runs need consensus first. ha, ig and yo have no local equivalent that I checked (**NOT CHECKED**). So: human review of each diff, a descriptive summary, one page per click, no batch mode.
- Change tags: a custom tag needs an admin to create it at Special:Tags (INFERENCE). Put a recognisable string in the summary instead (e.g. `[[Project:Reference rescue|…]]`).

**Mobile (Minerva):** the gadget loads on mobile by default (see Gadgets docs above). Whether `?action=edit` on `ha.m.wikipedia.org` shows the classic form with `#wpTextbox1` is **NOT CHECKED**. Test it on the day.

## 5. Templates in copied refs

Templates used inside the rescued English definitions in our sample (FACT, `orphans_*.json`): `Cite web`, `cite web`, `Cite news`, `cite news`, `Cite book`, `cite book`, `webarchive`. One was a plain-text note.

Existence on target (FACT, `prop=info|templates&redirects=1`; `scratchpad/A/misc.json`):

| Template | ha | ig | yo |
|---|---|---|---|
| Cite web | yes (CS1 module) | yes | yes (CS1) |
| Cite news | **redirect → Cite web** | yes | yes, **legacy `Citation/core`** (no `archive-url`, `url-status`, `website`) |
| Cite book | yes (`#invoke:citation/CS1`) | yes | yes, **legacy `Citation/core`** (no `archive-url`, `work`) |
| Cite journal | yes | yes | yes (legacy) |
| Webarchive | yes | yes | yes |
| Module:Citation/CS1 | yes | yes | yes |
| R / Sfn / Efn / Notelist / Reflist | yes | yes | yes |

First-letter case is insensitive, so `cite web` resolves to `Cite web`.
- **Risk:** on yo, parameters the legacy templates don't support are silently dropped (archive links lost). Nothing turns red.
- **Fallback design:** before inserting, collect the template names in each definition and check them with one `prop=info` call on the local wiki. If a template is missing, still insert the definition, but flag it in the review panel ("Template X doesn't exist here"). Never invent a substitution. Plain-URL refs and wikilinks need no check. Interwiki-unsafe wikilinks inside a ref (e.g. `[[Some English article]]`) will turn into red links. Flag them too, or prefix them with `:en:`. Prefixing is a product decision; recommend flagging only.

## 6. Existing tools

| Tool | What it does | Cross-language? | Evidence |
|---|---|---|---|
| AnomieBOT OrphanReferenceFixer (enwiki) | Copies orphaned named-ref content "from past page revisions" and "from linked articles". | **No.** When collecting links from edit summaries it explicitly skips interwiki links (`next if $l=~/^\s*(?::\s*)?$re\s*:/i`, where `$re` includes `interwiki_re()`). The account doesn't exist on ha or yo. On ig it has only TemplateSubster edits. | FACT `User:AnomieBOT/source/tasks/OrphanReferenceFixer.pm:41-42,959,974-975`; `list=users`/`usercontribs` on ha, ig, yo |
| **IgboRefBot** (igwiki) | Bot flag on igwiki, 3,817 edits, registered 2026-09-28, operator User:Dolphyb, supervised by User:King ChristLike. Its user page says it fixes "Named reference without any definition found" among other ref errors, and that its "primary source of information is the equivalent article on English Wikipedia". Recent article edits seen add `== Edensibịa ==` + `{{Reflist}}`. Monthly logs at `User:IgboRefBot/Log/2026/MM`. Global account exists on ha and yo with 0 edits. | **Yes, ig only.** Source code location: NOT CHECKED (not on Toolhub). | FACT `ig: list=users`, `usercontribs`, User:IgboRefBot page content, compare of revs 758058/758061 |
| orphanrescue.js (enwiki) | §1 | No | FACT |
| Toolhub search (`orphan reference`, `orphaned references`, `reference rescue`, `content translation references`, `cite error`, `IgboRefBot`) | No cross-language orphan rescue tool | n/a | FACT `toolhub.wikimedia.org/api/search/tools/?q=…` |
| CirrusSearch insource on en, meta, mediawiki.org (ns 2 and 8, JS) | `"Special:Redirect/revision"`: en 4 user skins/scripts, meta 1 (ForkAPage). `"contenttranslation" "ref name"`: meta 1 global.js. None is an orphan rescuer by title. The control search `insource:"Rescue orphan refs"` found orphanrescue.js, so the search method works. | No | FACT; hit titles in `scratchpad/A` run output. The meta hits weren't opened (NOT CHECKED in detail). |

Implication: **on igwiki, coordinate with Dolphyb rather than compete.** The user tool and the bot are complementary: the bot handles confident cases, and the tool serves the editor who is looking at the page. Pitch the tool mainly for **hawiki** (20,874 pages) and yowiki.

## Deployment constraint

**FACT** (`list=allusers&augroup=interface-admin`): ha has 1 interface admin (Ammarpad) and 19 sysops; ig has 0 and 3 sysops; yo has 0 and 4 sysops. Installing a gadget needs an interface admin. On ig and yo that means a request to global interface editors or stewards on Meta, with local consensus. For the hackathon, ship it as a **user script** (for example on Meta as `User:<dev>/refrescue.js`, loaded by testers through `mw.loader.load` in their own `common.js`/`global.js`). Propose it as a gadget afterwards.

## Recommended design for a 1-day build

1. **Form:** a single user script (later a gadget), ES2017, modules `mediawiki.api`, `mediawiki.ForeignApi`, `jquery.textSelection`, `mediawiki.util`, and Codex/OOUI only if needed for a notice. The UI strings are a small i18n table (ha, ig, yo, en). Reviewed by native speakers, never machine translation alone.
2. **Entry points:**
   - Read view: banner or portlet link "Gyara bayanan da suka ɓace (N)", shown when `wgCategories` contains the tracking category. It links to `?action=edit&refrescue=1`.
   - Source editor: a button near Save, plus auto-run when `refrescue=1`.
   - VE: a notice with a link to the source editor (no VE model editing).
3. **Pipeline** (pure functions, unit-testable with node and fixture wikitext):
   `maskCommentsNowiki` → `parseRefs(text) → {defs: Map<group|name, body>, uses}` → `orphans` → `findCxSource(title)` (first rev via `rvdir=newer`, regex + `contenttranslation` tag) → `fetchSource(domain, revid)` with `ForeignApi({anonymous:true})` → `parseRefs(source)` → `matches` → `checkTemplates(local)` → `applyFix(text)` (upgrade the first self-closing use, keep `group`, skip names with no source def).
4. **Review:** set the text with `$.textSelection('setContents')`. Pre-fill `#wpSummary` with a localized summary that links the source revision. Explain in the local language what was wrong and what was copied, and list unrecovered names and missing templates. The user clicks "Show changes" and "Publish". **The tool never saves.**
5. **Tests:** the fixture cases from §1 (unnamed ref after a self-closing use, commented-out def, group refs, list-defined refs, `:0` names, entities), plus 3 real pages per wiki stored as fixtures.
6. **Scope cuts (explicitly out):** VE model editing, `{{r}}`/template-generated uses, batch mode, auto-save, other error types (`included_ref`, `duplicate_key`).

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Copying English text into local articles (content language). Refs are mostly citation templates, but some are explanatory notes (e.g. ha "Ibrahima Cissé": "Appearances in the Europa League") | Medium | Flag defs with no citation template as "note — translate before saving" |
| The source definition differs from what the translator meant (auto names `:0`) | Low (CX preserves names; INFERENCE) | Show each rescued def in the review panel |
| Overlap or edit-war with IgboRefBot on ig | Medium | Contact Dolphyb. The tool is user-driven, and the bot's skip logic is its own. |
| Legacy yo templates drop parameters | Medium (yo) | Warn. Don't rewrite parameters. |
| Source revision deleted, or the summary edited out | Low | Fall back to langlinks + timestamp, otherwise report "source not found" |
| CodeMirror/WikiEditor desync | Low if `$.textSelection` is used | Never write `.value` directly |
| Mobile `action=edit` behaviour | Unknown (NOT CHECKED) | Test on ha.m.wikipedia.org on the day. Desktop is the MVP. |
| Gadget install blocked (ig and yo have no interface admins) | High for gadget, none for user script | Ship as a user script. Gadget request later. |
| Seen as mass/meat-bot editing | Low with one page per click and a diff | No batch mode. Clear summary. Community announcement on each Village Pump before promoting the tool. |
| Bias in this survey's sample (prefix-pooled on ha and yo; 8 pages per wiki for the orphan check) | — | Treat the percentages as indicative. Re-run a uniform sample if they are used in the pitch. |
