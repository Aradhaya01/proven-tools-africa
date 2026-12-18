# Phabricator ticket drafts: small tasks for the team (after the build)

**Drafts only. Not posted.** File each as a subtask of the epic (T-EPIC) with the tag **#Wiki-Mentor-Africa**. Each task fits one merge request. Before starting: `pnpm install`, then `pnpm check` must pass. Before asking for review: `pnpm check` passes again and every behaviour change has a test that failed before it.

| # | Title | Lane | Size | Needs |
| --- | --- | --- | --- | --- |
| 1 | Translate interface messages into Hausa | i18n | ½ day | Hausa speaker |
| 2 | Translate interface messages into Yoruba | i18n | ½ day | Yoruba speaker |
| 3 | Translate interface messages into Igbo | i18n | ½ day | Igbo speaker |
| 4 | Review the hooked-letter word list | Data | 1 day | 2 Hausa speakers |
| 5 | Manual check of all three tools on your own account | QA | ½ day | Wiki account |
| 6 | Hooked Letters: "Go to" moves to the next place each click | Gadget | ½ day | — |
| 7 | Reference Rescue: old-template list for Hausa | Gadget | ½ day | — |
| 8 | Citation Alert: help page on each wiki | Docs | 1 day | Speakers to translate |
| 9 | Clear the 15 lint warnings | Code health | 2 h | — |
| 10 | Storybook: interaction tests for Undo and Replace | Storybook | ½ day | — |
| 11 | Optional: underline hooked-letter words in CodeMirror (B6) | Gadget | 1 day | — |
| 12 | Fill in toolinfo.json URLs and register on Toolhub | Release | 1 h | Repo URL |

---

## 1–3. Translate interface messages into Hausa / Yoruba / Igbo

**Files you may change:** `i18n/ha.json` (or `yo.json`, `ig.json`) only.
**Task:** for every key in `i18n/en.json`, add the translation. Read `i18n/qqq.json` first: it says where each message appears and what `$1` and `{{PLURAL:…}}` mean. Keep `$1`, `$2` and `{{PLURAL:$1|…|…}}` exactly as they are. **Do not use machine translation.**
**Done when:** every key is translated; `pnpm check` passes; a second speaker has read it; after `pnpm build-wiki`, the language appears in `wiki/gadgets/*-messages.json`.

## 4. Review the hooked-letter word list

**Files you may change:** `src/hooked-letters/data/candidates.csv` (the review columns only), `src/hooked-letters/data/REVIEW.md`.
**Task:** follow `REVIEW.md`. Two speakers mark each pair keep / drop. Drop any word that is also correct without the hooked letter, or that is a common name.
**Done when:** both reviewers have marked every row; disagreements are dropped; `python3 src/hooked-letters/generator/make_editcheck_json.py` rebuilds the JSON and `pnpm check` passes. Only then may a sysop create the Edit Check page.

## 5. Manual check on your own account

**Files you may change:** `docs/manual-check-results.md` (new).
**Task:** follow `docs/admin-guide.md` §2 on Hausa Wikipedia with your own account. Do not publish any edit unless you mean it as a real fix. Record browser, date, each step's result and any console error (screenshots welcome).
**Done when:** every step in §2 has a result; problems are filed as new subtasks.

## 6. Hooked Letters: "Go to" moves to the next place each click

**Files you may change:** `src/hooked-letters/hookedletters-glue.js`, its test.
**Problem:** "Go to" always selects the first place a word appears. With 3 places you cannot reach the 2nd and 3rd.
**Task:** each click on "Go to" for a word selects the next place, wrapping round to the first. "Replace this one" replaces the currently selected place.
**Done when:** a new test (written first and seen failing) clicks "Go to" three times on a word with 2 places and checks the selection moves 1 → 2 → 1; all tests pass.

## 7. Reference Rescue: old-template list for Hausa

**Files you may change:** `src/reference-rescue/refrescue-glue.js` (`LEGACY_TEMPLATES`), its test.
**Problem:** the "old parameters" warning only knows Yoruba templates. Hausa `Samfuri:Cite web` etc. may also lack newer parameters.
**Task:** check the TemplateData or code of the 5 most-used citation templates on ha for `archive-url`, `url-status`, `website`, `access-date`, and add any missing ones under `ha`. Write in the ticket where you checked (page and revision id).
**Done when:** the list matches what you found, with a test for one Hausa template.

## 8. Citation Alert: help page on each wiki

**Files you may change:** `docs/help/citation-errors.md`, `src/citation-alert/citealert-glue.js` (`DEFAULT_HELP_PAGE` per wiki, if names differ).
**Task:** agree a page name with each community (for example `Wikipedia:Citation Alert`), translate `docs/help/citation-errors.md` (keep every `<a id="…">` line unchanged) and give the text to a local editor to create. Update the default help page name in the gadget.
**Done when:** the page exists on at least one wiki and the "How to fix" links open the right section.

## 9. Clear the 15 lint warnings

**Files you may change:** files listed by `pnpm lint`.
**Task:** fix long lines and add the `// The following classes are used here:` comments that `mediawiki/class-doc` asks for. No behaviour change.
**Done when:** `pnpm lint` prints no warnings and all tests still pass.

## 10. Storybook: interaction tests for Undo and Replace

**Files you may change:** `stories/flows/*.stories.js`.
**Task:** add `play` functions that click "Find missing references" then "Undo" (text back to original), and "Check letters" then "Replace this one" (one word changed).
**Done when:** the stories pass in the Storybook test panel and `pnpm build-storybook` succeeds.

## 11. Optional: underline hooked-letter words in CodeMirror (B6)

**Files you may change:** `src/hooked-letters/**`.
**Task:** when the wiki uses CodeMirror 6, use `mw.hook( 'ext.CodeMirror.ready' )` and `cm.applyExtension` to underline matched words. Reuse `findMatches`. Must stay ES2019.
**Done when:** works with CodeMirror on and off; tests for the mapping from matches to ranges; `pnpm check` passes.

## 12. Fill in toolinfo.json URLs and register on Toolhub

**Files you may change:** `toolinfo.json`.
**Task:** replace the `example.invalid` URLs with the gadget documentation pages, then register the file on Toolhub (the maintainer posts it).
**Done when:** the three tools appear on Toolhub.
