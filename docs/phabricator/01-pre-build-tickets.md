# Phabricator ticket drafts: before building

**Drafts only. Not posted.** You file them at https://phabricator.wikimedia.org/maniphest/task/edit/form/1/ with the tag **#Wiki-Mentor-Africa**. The format copies the house template already used on that board (T447525).
When filed, replace `T-EPIC`, `T-A`, `T-B`, `T-C` and `T-D` with the real task numbers.

---

## 1. Epic

**Title:** `Epic: Proven tools for African Wikipedias (Reference Rescue, Hooked Letters, Citation Alert, Fix-it notes)`
**Tags:** #Wiki-Mentor-Africa

**Problem**
Hausa, Igbo and Yoruba Wikipedia have problems that larger wikis solved with tools and settings that never reached them:
- **Missing references:** "Pages with reference errors" holds 20,874 pages on ha, 1,763 on yo and 314 on ig. In samples of 30, 29 ha and 16 yo error pages were made with Content Translation. All 28 sampled missing references exist in the source article.
- **Misspellings:** hooked letters are often written plain. "kasar" is in 18,981 ha articles and "ƙasar" in 30,664. Edit Check TextMatch is enabled, but ha has no word list.
- **Citation errors:** 15,401 CS1 error memberships on ha. The error texts are in English, and nobody tells the editor in Hausa.
- **Broken site scripts:** ha's `MediaWiki:Common.js` has failed for everyone since 18 Nov 2026 (ES2020 syntax on line 37). 10 Somali gadgets are broken. Dagbani Portal templates raise Lua errors in 444 articles.

Survey link (African Technical Needs Survey): P6 references (7 mentions, plus "a tool that helps pinpoint errors in references so as to avoid members from being blocked"); P9 spelling (3); P2 language (45 of 93); P2 "not configured on the small wikis".

**Solution**
Four parts, each tracked in its own subtask:
- T-A Reference Rescue (gadget)
- T-B Hooked Letters (Edit Check config plus a source-editor gadget)
- T-C Citation Alert (gadget)
- T-D Fix-it notes for maintainers

**Principles:**
- The tools never save for the user.
- ES2019 only.
- No external resources.
- Messages in ha, ig, yo and en, reviewed by speakers.

**Existing work we build on, credited:**
- `en:User:Dahawk04/orphanrescue.js` (CC0)
- IgboRefBot (igwiki): we coordinate with its operator and don't duplicate it on ig
- VisualEditor Edit Check TextMatch
- Qwerfjkl (bot) task 17

**Done when:** T-A, T-B, T-C and T-D are closed and the user manual and admin guide are published.

---

## 2. Reference Rescue

**Title:** `Gadget: Reference Rescue restores missing references from the Content Translation source (ha, yo)`
**Repository:** TBD (the repository of the proven-tools-africa project)
**Difficulty:** Medium · **Lane:** Gadget · **Part of:** T-EPIC
**Files you may change:** `src/reference-rescue/**`, `src/shared/**`, `i18n/*.json`, `stories/reference-rescue/**`
**Do not change:** `wiki/Editcheck-*` (B), `src/citation-alert/**` (C)
**Size:** one merge request, about 1 day

**Problem**
Articles translated with Content Translation show red "Cite error" text when a named reference is used (`<ref name="x"/>`) but never defined. The definition is almost always in the source article: all 28 sampled were found. The only existing script, `orphanrescue.js`, looks only in the same page's history, and its parser misses most orphans. Reproduced: any later `</ref>` counts as a definition.

**Task**
1. **Read view:** when the page is in "Pages with reference errors", show a link in the user's language that opens `?action=edit&refrescue=1`.
2. **Source editor:**
   - find the orphaned named refs (respecting `group=`, comments, `nowiki` and list-defined refs);
   - read the source revision from the creation summary with the regex `\[\[:([a-z][a-z0-9-]*):Special:Redirect\/revision\/(\d+)\|`;
   - fetch the source anonymously with `mw.ForeignApi`;
   - copy in the matching definitions;
   - pre-fill a localized summary;
   - explain what was copied, what is missing, and any notes to translate.
3. **The user reviews and publishes.** The tool never saves.
4. **Visual editor:** show a notice that links to the source editor.

**Where to look**
- `docs/research/A-reference-rescue.md`
- ContentTranslation `ApiContentTranslationPublish.php:96-104`
- `ForeignApi.core.js:65,89-92`
- `codemirror.js:1118-1122` (`textSelection`)

**Security and input checks**
- Treat the source wikitext as untrusted.
- Never insert it as HTML; it only goes into the textarea via `textSelection`.
- Messages use `mw.message` parameters, not string concatenation into HTML.
- Only Wikimedia hosts are fetched, and the source language code must match `^[a-z][a-z0-9-]*$`.
- No credentials are sent cross-wiki (`anonymous: true`).

**Done when**
- `node --test` passes, including the orphanrescue regression case and real ha/yo fixtures.
- `pnpm check-es2019` passes.
- The Storybook stories cover every panel state.
- A manual test on hawiki as a user script fills the editor correctly without publishing, with the result recorded in a comment.

**Branch:** `T-A/reference-rescue`

---

## 3. Hooked Letters

**Title:** `Config: Hausa hooked-letter word list for Edit Check + source-editor panel`
**Difficulty:** Medium · **Lane:** Config + Gadget · **Part of:** T-EPIC
**Files you may change:** `src/hooked-letters/**`, `wiki/Editcheck-config*.json`, `i18n/*.json`, `stories/hooked-letters/**`
**Size:** one merge request, about 1 day (plus speaker review)

**Problem**
Hausa hooked letters (ɓ ɗ ƙ) are often typed plain. Edit Check TextMatch is enabled on hawiki (Special:EditChecks lists `textMatch` as a default check), but `MediaWiki:Editcheck-config.json` doesn't exist there, so no suggestions appear. The source editor has no equivalent check.

**Task**
1. **Word list:**
   - a reproducible offline generator (Python standard library) over the hawiki dump writes `candidates.csv` with counts and example contexts;
   - filters: the hooked form must dominate, the plain form must not be a word in its own right, and names are excluded;
   - y-pairs (ʼy/ƴ) are left out of v1.
2. **Edit Check pages:** draft `MediaWiki:Editcheck-config.json` (import) and `MediaWiki:Editcheck-config-textmatch-hausa-hooked.json` (`mode: "replace"`, `query` wrong→correct), validated against VisualEditor's `editcheck-config.schema.json`.
3. **Source-editor panel:**
   - "Duba haruffa" lists matches;
   - the user can jump to each one and replace them one at a time, but never all at once;
   - it reads the same JSON page.
4. **Publishing:** a Hausa admin publishes after village-pump agreement. We draft the post.

**Where to look**
- `docs/research/B-hausa-spelling.md`
- `TextMatchEditCheck.js:124-136,337-341`
- `controller.js:239-244`

**Security and input checks**
- The JSON is validated before handover.
- The panel inserts words only through `textSelection`.
- No search API calls at edit time.

**Done when**
- The schema validation and panel tests pass.
- The CSV is reviewed by at least one Hausa speaker (keep/drop column filled in).
- The pages are ready to paste in `wiki/`.

**Branch:** `T-B/hooked-letters`

---

## 4. Citation Alert

**Title:** `Gadget: Citation Alert tells editors in Hausa when their edit added a citation error`
**Difficulty:** Easy-Medium · **Lane:** Gadget · **Part of:** T-EPIC
**Files you may change:** `src/citation-alert/**`, `i18n/*.json`, `stories/citation-alert/**`, `docs/community-posts/qwerfjkl-*`
**Size:** about half a day

**Problem**
hawiki has 15,401 CS1 error memberships and 20,874 pages with reference errors. The error texts are English, and nobody tells the editor. Qwerfjkl (bot) task 17 does this for en and sq, but adding ha needs the operator plus local bot approval, and there are no local bureaucrats.

**Task**
- **Track 1:** a post-save gadget (`mw.hook('postEdit')`) compares the categories of the new revision and its parent. If an error category was added, it shows a short message in Hausa with a help link. The category lists are generated from each wiki's `Module:Citation/CS1/Configuration`, because ha and yo run an older module.
- **Track 2:** drafts (not posted):
  - the request to the bot operator, including the `ha` config block and the `inform/top|middle|bottom` texts;
  - a note on the opt-out check that compares against the literal `Template:Bots`.

**Security and input checks**
- Category names are rendered as text, not HTML.
- Two API calls per save, maximum.

**Done when**
- Tests pass, including a case where the page already had the error and no alert is shown.
- The Storybook story exists.
- The drafts are in `docs/community-posts/`.

**Branch:** `T-C/citation-alert`

---

## 5. Fix-it notes

**Title:** `Maintainers: fix-it notes for Hausa Common.js, Somali gadgets and Dagbani Portal templates`
**Difficulty:** Easy · **Lane:** Non-technical/Docs · **Part of:** T-EPIC
**Files you may change:** `docs/fix-it-notes/**`
**Size:** about 2 hours

**Problem**
- **ha `MediaWiki:Common.js`:** line 37 uses optional chaining (`?.`). ResourceLoader accepts ES2019 at most (`Module.php:992`), so the whole site script fails for every reader and editor (since 18 Nov 2026).
- **Somali (so):** 10 of 115 gadgets fail to parse.
- **Dagbani (dag):** `Module:Portal` and `Module:Portal bar` raise "unrecognized namespace name 'Portal'" in 444 and 181 articles. dag has no Portal namespace.

**Task**
For each, write a note containing:
- the broken line and the fixed line;
- how to test safely;
- the rollback revision;
- who can apply it and where to post.

Re-check live status just before writing. We do not post; the issue reporter does.

**Done when:** three notes exist, and each fix is verified locally (ES2019 parse for JS; Lua guard reviewed).
