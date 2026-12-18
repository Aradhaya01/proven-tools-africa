# Ticket draft: Review hooked-letter list (Hausa speaker)

Draft for Phabricator. Not filed; a team member files it.

**Title:** Review hooked-letter word list for Hausa Wikipedia Edit Check (Hausa speaker needed)

**Tags:** proven-tools-africa, Hausa Wikipedia, VisualEditor-EditCheck, good first task (for a Hausa speaker)

**Description:**
We generated candidate spelling pairs such as `kasar` → `ƙasar` from the
Hausa Wikipedia dump of 2026-12-01 (`src/hooked-letters/data/candidates.csv`).
Before any of them can be suggested to editors, a Hausa speaker must confirm
that each plain spelling is really a misspelling and never a separate word or
name.

How to review (about 15 minutes): see `src/hooked-letters/data/REVIEW.md`.

**Acceptance criteria:**
- [ ] Every row you reviewed has `decision` = `keep` or `drop` (empty = not reviewed).
- [ ] "Both valid" words are noted so they can be added to `generator/stoplist.txt`.
- [ ] `python3 src/hooked-letters/generator/make_editcheck_json.py src/hooked-letters/data/candidates.csv --out-dir wiki/`
      then `pnpm validate-json` pass, and the rule title no longer says DEMO.
- [ ] Optional: Hausa `title` and `message` for the Edit Check card.

**Not in scope:** publishing on hawiki (needs a village-pump discussion and a hawiki admin).
