# Phabricator board plan: Proven tools for African Wikipedias

**Status: posted on 18 Dec 2026** from the account Essa237, after the owner said yes. The project itself does not exist yet: it is requested in T449751.

| Key | Task |
|---|---|
| R (project request) | https://phabricator.wikimedia.org/T449751 |
| EPIC | https://phabricator.wikimedia.org/T449739 |
| A Reference Rescue | https://phabricator.wikimedia.org/T449740 |
| B Hooked Letters | https://phabricator.wikimedia.org/T449741 |
| C Citation Alert | https://phabricator.wikimedia.org/T449742 |
| D Fix-it notes | https://phabricator.wikimedia.org/T449743 |
| E Wiki Health Check | https://phabricator.wikimedia.org/T449744 |
| F1 Mobile detection | https://phabricator.wikimedia.org/T449746 |
| F2 Notes-list warning | https://phabricator.wikimedia.org/T449747 |
| F3 Word list review | https://phabricator.wikimedia.org/T449748 |
| F4 Hausa help page | https://phabricator.wikimedia.org/T449749 |
| F5 After-save alert live | https://phabricator.wikimedia.org/T449750 |
| F6 Gadget install | https://phabricator.wikimedia.org/T449745 |

All 13 in one list: https://phabricator.wikimedia.org/maniphest/?ids=449739,449740,449741,449742,449743,449744,449745,449746,449747,449748,449749,449750,449751

**Merge subtasks** (filed by the repository session, one per branch, each resolved when its branch merges into main; see the GitHub repository for the branches):

| Branch | Task | Parent |
|---|---|---|
| feature/reference-rescue | https://phabricator.wikimedia.org/T449752 | T449740 |
| feature/hooked-letters | https://phabricator.wikimedia.org/T449753 | T449741 |
| feature/citation-alert | https://phabricator.wikimedia.org/T449754 | T449742 |
| feature/wiki-build | https://phabricator.wikimedia.org/T449756 | T449739 |
| feature/health-check | https://phabricator.wikimedia.org/T449757 | T449744 |
| feature/storybook | https://phabricator.wikimedia.org/T449758 | T449739 |
| docs/readme-and-site | https://phabricator.wikimedia.org/T449759 | T449739 |

The "Branch:" lines in T449740, T449741, T449742 and T449744 still name the planned branch names, not these.

Still to do: when Project-Admins create the project, add its tag to every task and place the cards in the columns below. The text below is the plan as posted.

Checked on 18 Dec 2026 (read-only, logged in as Essa237).

## 1. How PULA is set up (the pattern we copy)

| What | PULA (project "Pulac", id 8374) |
|---|---|
| Project type | Component, public |
| Hackathon tag | **#Wiki-Mentor-Africa**, added to every task next to `#Pulac`. Pulac is **not** a subproject of Wiki-Mentor-Africa; it is a separate project, and both tags go on each task. Tasks sit in the Wiki-Mentor-Africa **Backlog** column. |
| Other tags used | `#Epic` on epics; `#Documentation` on docs tasks; `#good first task` on Beginner tasks |
| Story points | 1 = Beginner, 3 = Intermediate, 5 = Advanced (the project description says so) |
| Workboard columns | Backlog · Ready · Incoming Bugs · Incoming features · Blocked · Parked: after stabilisation · Pending · In progress · Review · Merged · Complete (deployed) · Non-Technical Tasks (Outstanding) · Non-Technical Tasks (Completed) · Maintainers: epics and maintainer tasks |
| Epic | Title `Epic: …`; sections **What / Why / Rules / No-code start / Tasks** (a list of subtasks with their level); column "Maintainers: epics and maintainer tasks" |
| Task | Title `Area: what it does`; header lines **Repository / Difficulty / Lane / Part of / Files you may change / Do not change / Depends on / Blocks / Size**; then **Problem / Task / Where to look / Security and input checks / Done when / Branch**. Each task is a subtask of its epic. |

## 2. Can Essa237 create the project? No: it must be requested

- **Checked live:** the "Create Project" form says *"You do not have permission to create or archive projects"*. Only members of `acl*Project-Admins` (and site admins) can create projects.
- **Wikimedia's rule** ([Creating and renaming projects](https://www.mediawiki.org/wiki/Phabricator/Creating_and_renaming_projects)): to get a single project, **file a task tagged #Project-Admins** with the name, type, description, code repository URL and view policy. No waiting time is stated.
- Editing a workboard's columns needs Trusted-Contributors (or similar) rights. If Essa237 cannot add columns after the project is made, we ask in the same request task.

**So the order is:**
1. File the project request (ticket R below).
2. File the epic and all tasks now, tagged **#Wiki-Mentor-Africa** (the hackathon tag PULA uses). The contest deadline (19 Dec 2026, 23:59 UTC) does not wait for the project.
3. When the project exists, add its tag to every task and place each card in the column listed below.

## 3. The board (after the project exists)

- **Name:** `Proven-Tools-Africa` (Wikimedia's naming advice: one word, or words joined by dashes)
- **Type:** Component · **Visible to:** Public
- **Columns** (PULA's, minus the ones this small project does not need): Backlog · Ready · Blocked · In progress · Review · Merged · Complete (deployed) · Non-Technical Tasks (Outstanding) · Non-Technical Tasks (Completed) · Maintainers: epics and maintainer tasks
- **Description:**
  > Three small gadgets for Hausa, Yoruba and Igbo Wikipedia: Reference Rescue (brings back references lost in translation), Hooked Letters (suggests missing ɓ ɗ ƙ ƴ) and Citation Alert (warns right after a save that added a citation error). Plus fix-it notes and a Wiki Health Check for 28 African-language Wikipedias. No tool saves an edit by itself. Wiki Mentor Africa Innov-a-thon 2026.
  >
  > Code repository: https://github.com/Vanessa082/proven-tools-africa
  >
  > Difficulty on the board: the number on each card is its story points: 1 = Beginner, 3 = Intermediate, 5 = Advanced. Beginner tasks also carry the good first task tag.

## 4. Tickets

Short names used below: **EPIC**, **A**, **B**, **C**, **D**, **E**, **F1–F6** are replaced with real task numbers as they are created. Every ticket gets **#Wiki-Mentor-Africa** now and **#Proven-Tools-Africa** once it exists.

| Key | Title | Tags (besides #Wiki-Mentor-Africa) | Points | Column (new board) | Parent |
|---|---|---|---|---|---|
| R | Create project tag for Proven-Tools-Africa | #Project-Admins | – | – | – |
| EPIC | Epic: Proven tools for African Wikipedias (Reference Rescue, Hooked Letters, Citation Alert, Fix-it notes, Wiki Health Check) | #Epic | – | Maintainers: epics and maintainer tasks | – |
| A | Gadget: Reference Rescue brings back references lost in translation (ha, yo) | – | 5 | Review | EPIC |
| B | Gadget + config: Hooked Letters suggests missing ɓ ɗ ƙ ƴ in Hausa | – | 5 | Review | EPIC |
| C | Gadget: Citation Alert warns right after a save that added a citation error (ha, ig, yo) | – | 3 | Review | EPIC |
| D | Maintainers: fix-it notes for Hausa Common.js, Somali gadgets and Dagbani Portal modules | #Documentation | 1 | Non-Technical Tasks (Outstanding) | EPIC |
| E | Tool: Wiki Health Check of site scripts and gadgets on 28 African-language Wikipedias | – | 3 | Review | EPIC |
| F1 | Reference Rescue: find broken pages on the mobile website | – | 3 | Backlog | A |
| F2 | Reference Rescue: warn when a copied note has no notes list on the page | good first task | 1 | Backlog | A |
| F3 | Hooked Letters: two Hausa speakers review the word list | – | 3 | Non-Technical Tasks (Outstanding) | B |
| F4 | Citation Alert: Hausa help page for citation errors | #Documentation | 3 | Non-Technical Tasks (Outstanding) | C |
| F5 | Citation Alert: confirm the automatic after-save alert live | good first task | 1 | Ready | C |
| F6 | Install the three gadgets on Hausa Wikipedia (needs an interface administrator) | – | 3 | Blocked | EPIC |

The full text of each ticket follows. Text in `code` stays as written.

---

### R. Create project tag for Proven-Tools-Africa

**Tags:** #Project-Admins

> Please create a project for the "Proven tools for African Wikipedias" project of the Wiki Mentor Africa Innov-a-thon 2026.
>
> - **Name:** Proven-Tools-Africa
> - **Type:** Component
> - **Description:** (the text in section 3 of this plan)
> - **Code repository:** https://github.com/Vanessa082/proven-tools-africa
> - **View policy:** Public
> - **Workboard columns** (same as #Pulac, which I also maintain): Backlog, Ready, Blocked, In progress, Review, Merged, Complete (deployed), Non-Technical Tasks (Outstanding), Non-Technical Tasks (Completed), Maintainers: epics and maintainer tasks. If I may not edit the workboard myself, could you add these columns, please?
>
> The work is tracked under #Wiki-Mentor-Africa in EPIC.

---

### EPIC. Epic: Proven tools for African Wikipedias

**Tags:** #Epic, #Wiki-Mentor-Africa

> **What:** Three small gadgets for Hausa, Yoruba and Igbo Wikipedia, plus notes and a check that help local admins fix broken site code:
> - Reference Rescue brings back references lost when an article was translated with Content Translation.
> - Hooked Letters lists Hausa words written without ɓ ɗ ƙ ƴ and suggests the right spelling.
> - Citation Alert tells the editor, right after saving, that their edit added a citation error.
> - Fix-it notes: ready-to-apply fixes for broken site code on ha, so and dag.
> - Wiki Health Check: a read-only report on site scripts and gadgets on 28 African-language Wikipedias.
>
> **Why:**
> - "Pages with reference errors" holds 20,874 pages on ha, 1,763 on yo and 314 on ig. In samples of 30, 29 ha and 16 yo error pages were made with Content Translation. All 28 sampled missing references exist in the source article.
> - Hooked letters are often typed plain: "kasar" is in 18,981 ha articles, "ƙasar" in 30,664. Edit Check can suggest corrections, but ha has no word list.
> - ha has 15,401 citation-error category memberships. The error texts are in English, and nobody tells the editor.
> - ha's `MediaWiki:Common.js` has failed for every reader since 18 Nov 2026; 10 Somali gadgets fail; Dagbani Portal templates show Lua errors.
> - African Technical Needs Survey: references, spelling and language are among the needs most often named.
>
> **Rules:** no tool saves an edit by itself (it fills the edit box or shows a message, and the editor publishes); JavaScript no newer than ES2019; nothing loaded from outside Wikimedia; messages in English now, Hausa, Yoruba and Igbo by speakers (no machine translation).
>
> **Results so far (18 Dec 2026, Hausa Wikipedia, from Essa237's own account as user scripts; nothing was published):**
> - Reference Rescue on 4 real articles: 3 went from 1–2 cite errors to 0 and would leave "Pages with reference errors"; 1 still has an error because the page has no notes list (F2).
> - Hooked Letters on "Jamus": found 2 words ("alaka" → "alaƙa", "kida" → "kiɗa"); one was replaced. The word list is not reviewed by a Hausa speaker yet (F3).
> - Citation Alert in Essa237's own sandbox: with a bad date (`12th Jan 2020`) it showed "CS1 errors: dates — How to fix"; after the date was fixed, no error and no alert. The automatic alert right after a save with the latest code is not seen live yet (F5).
> - Gadget install tested on a local MediaWiki 1.47.1 test wiki (Hausa): all three gadgets appear in Preferences → Gadgets and load when ticked (F6).
> - Wiki Health Check ran on 28 wikis and found the ha site script, 12 so gadget pages and the dag Portal modules broken.
>
> **Demo video:** [Proven tools for African Wikipedias – demo on Hausa Wikipedia (2026)](https://commons.wikimedia.org/wiki/File:Proven_tools_for_African_Wikipedias_%E2%80%93_demo_on_Hausa_Wikipedia_(2026).webm)
>
> **Code:** https://github.com/Vanessa082/proven-tools-africa
>
> **Not done yet:** no gadget is installed on any wiki (F6); messages are English only.
>
> **No-code start:** Hausa, Yoruba and Igbo speakers can review the word list (F3) and translate the help page (F4).
>
> **Tasks:**
> - A Reference Rescue (Advanced)
> - B Hooked Letters (Advanced)
> - C Citation Alert (Intermediate)
> - D Fix-it notes (Beginner)
> - E Wiki Health Check (Intermediate)
> - F6 Install the gadgets on Hausa Wikipedia (needs an interface administrator)

---

### A. Gadget: Reference Rescue brings back references lost in translation (ha, yo)

**Tags:** #Wiki-Mentor-Africa · **Points:** 5 · **Parent:** EPIC

> Repository: https://github.com/Vanessa082/proven-tools-africa
> Difficulty: Advanced
> Lane: Gadget
> Part of: EPIC
> Files you may change: `src/reference-rescue/**`, `src/shared/**`, `i18n/*.json`, `stories/reference-rescue/**`
> Do not change: `src/hooked-letters/**`, `src/citation-alert/**`
> Size: built; this task tracks review and install
>
> **Problem**
> Translated articles show red "Cite error" text when a named reference (`<ref name="x"/>`) is used but never defined. The definition is almost always in the source article.
>
> **What it does**
> 1. On a page in "Pages with reference errors", it shows a link "Fix missing references".
> 2. In the source editor it finds the missing named references, reads the source revision from the page's first edit summary, fetches the source article (read-only, no login sent), copies in the matching definitions and fills the edit summary.
> 3. The editor checks "Show changes" and publishes. The tool never saves.
>
> **Live results (18 Dec 2026, Hausa Wikipedia, user script on Essa237's account, nothing published):**
>
> | Page | Cite errors before → after |
> |---|---|
> | Babban Dajin Northumberland | 2 → 0 |
> | Ido da aka yi wa Deotale | 1 → 0 |
> | Dabenarti | 1 → 0 |
> | Ibrahima Cissé | 1 → 1 (no notes list on the page: F2) |
>
> Measured with the wiki's own parser on the text the tool put in the editor.
>
> **Security and input checks**
> Source wikitext is treated as untrusted and only inserted as text into the edit box; only Wikimedia hosts are fetched; the language code is checked; no login is sent across wikis.
>
> **Done when**
> Tests and the ES2019 check pass (done locally); F1 and F2 are closed; installed as a gadget (F6).
>
> Branch: `A/reference-rescue`

---

### B. Gadget + config: Hooked Letters suggests missing ɓ ɗ ƙ ƴ in Hausa

**Tags:** #Wiki-Mentor-Africa · **Points:** 5 · **Parent:** EPIC

> Repository: https://github.com/Vanessa082/proven-tools-africa
> Difficulty: Advanced
> Lane: Config + Gadget
> Part of: EPIC
> Files you may change: `src/hooked-letters/**`, `wiki/Editcheck-config*.json`, `i18n/*.json`, `stories/hooked-letters/**`
> Size: built; this task tracks review and install
>
> **Problem**
> Hausa hooked letters are often typed plain. Edit Check can suggest corrections in the visual editor, but Hausa Wikipedia has no word list, and the source editor has no such check.
>
> **What it does**
> 1. A word-list generator (run offline on the Hausa Wikipedia dump) writes candidate pairs with counts.
> 2. It builds the Edit Check word-list pages for the visual editor.
> 3. In the source editor, "Check letters" lists the words found; the editor can go to each one and replace it, one at a time (never all at once).
>
> **Live result (18 Dec 2026, page "Jamus", nothing published):** found "alaka" → "alaƙa" and "kida" → "kiɗa"; "Replace this one" changed the first. The word list came from the local file because it is not on the wiki yet.
>
> **Not done:** the word list is not reviewed by Hausa speakers (F3). Only a Hausa admin can publish it, after a community discussion.
>
> **Done when**
> F3 is closed; the Edit Check pages are published by a Hausa admin; installed as a gadget (F6).
>
> Branch: `B/hooked-letters`

---

### C. Gadget: Citation Alert warns right after a save that added a citation error (ha, ig, yo)

**Tags:** #Wiki-Mentor-Africa · **Points:** 3 · **Parent:** EPIC

> Repository: https://github.com/Vanessa082/proven-tools-africa
> Difficulty: Intermediate
> Lane: Gadget
> Part of: EPIC
> Files you may change: `src/citation-alert/**`, `i18n/*.json`, `stories/citation-alert/**`
> Size: built; this task tracks review and install
>
> **Problem**
> Hausa Wikipedia has 15,401 citation-error category memberships. The error texts are English, and nobody tells the editor.
>
> **What it does**
> After a save, it compares the error categories of the new revision with the one before. If the edit added an error, it shows a short message with a link to help. If the page already had the error, it says nothing. At most two API calls per save. The category lists are built from each wiki's own citation module settings.
>
> **User sandboxes:** Hausa Wikipedia puts no citation-error categories on User: pages (checked with `action=parse`; every other namespace gets them). So for a draft in a user sandbox, the tool parses the saved text under an article title and checks that. Tests for this were written first and seen failing; 137 tests pass.
>
> **Live result (18 Dec 2026, `User:Essa237/sandbox`, code at `User:Essa237/citealert.js` rev 1003789):**
> - Rev 1003790, citation with the date `12th Jan 2020`: the alert showed "CS1 errors: dates — How to fix".
> - Rev 1003792, date fixed: no error, no alert.
> - Caveat: on the first save the browser still had the old cached script, so the alert did not appear by itself. It appeared when the updated code was run on the saved page. The automatic after-save alert with the new code is not seen live yet (F5).
>
> **Not done:** help page not written in Hausa yet (F4).
>
> **Done when**
> F4 and F5 are closed; installed as a gadget (F6).
>
> Branch: `C/citation-alert`

---

### D. Maintainers: fix-it notes for Hausa Common.js, Somali gadgets and Dagbani Portal modules

**Tags:** #Documentation, #Wiki-Mentor-Africa · **Points:** 1 · **Parent:** EPIC

> Repository: https://github.com/Vanessa082/proven-tools-africa, `docs/fix-it-notes/`
> Difficulty: Beginner
> Lane: Non-technical / Docs
> Part of: EPIC
>
> **Problem** (re-checked live on 18 Dec 2026)
> - ha `MediaWiki:Common.js`: line 37 uses `?.` (newer than ES2019), so the whole site script is rejected for every reader.
> - so: 10 of 115 gadgets (12 pages) fail to parse.
> - dag: `Module:Portal` asks for a "Portal" namespace that dag does not have, so `{{Portal}}` and `{{Portal bar}}` show a Lua error.
>
> **What is done**
> Three notes, each with the broken lines, the exact fix, how to test without risk, the rollback revision, who can apply it and where to post. The ha and so fixes pass the ES2019 parse; the dag fix is reviewed line by line but not run.
>
> **Not done:** none of the notes is posted. Each message should be translated by a speaker first.
>
> **Done when**
> Each note is posted on the local wiki (talk page or village pump) and the result is written here.

---

### E. Tool: Wiki Health Check of site scripts and gadgets on 28 African-language Wikipedias

**Tags:** #Wiki-Mentor-Africa · **Points:** 3 · **Parent:** EPIC

> Repository: https://github.com/Vanessa082/proven-tools-africa, `scripts/health-check.js` (`pnpm health-check`)
> Difficulty: Intermediate
> Lane: Tool
> Part of: EPIC
>
> **What it does**
> A read-only check of each wiki's site script and gadgets (does the code parse as ES2019?), plus the size of the script-error and reference-error categories and the number of interface admins. It writes `health/REPORT.md` with a draft fix-it note for each problem.
>
> **Result (18 Dec 2026, 28 wikis):** ha site script broken; 12 errors in 115 so gadgets; dag has 1,047 pages with script errors. Most wikis have 0 or 1 interface admin. Wikis that did not answer are marked "not checked", never "ok".
>
> **Not done:** it runs by hand. A daily run needs a Toolforge account.
>
> **Done when**
> The report is linked from the project page and the run is scheduled.

---

### F1. Reference Rescue: find broken pages on the mobile website

**Tags:** #Wiki-Mentor-Africa · **Points:** 3 · **Parent:** A

> Difficulty: Intermediate · Lane: Gadget · Part of: A
> Files you may change: `src/reference-rescue/**` and its tests
>
> **Problem**
> On the mobile website the tool loads but stays hidden: it looks for the page in "Pages with reference errors", and the mobile site gives an empty category list (`wgCategories`). Tested 18 Dec 2026 on "Babban Dajin Northumberland" with `useformat=mobile`.
>
> **Task**
> Also detect broken pages from the red cite-error elements in the page.
>
> **Done when**
> A test (seen failing first) shows the link on a mobile page with a cite error and no categories; the desktop behaviour is unchanged.

---

### F2. Reference Rescue: warn when a copied note has no notes list on the page

**Tags:** good first task, #Wiki-Mentor-Africa · **Points:** 1 · **Parent:** A

> Difficulty: Beginner · Lane: Gadget · Part of: A
> Files you may change: `src/reference-rescue/**`, `i18n/en.json`, `i18n/qqq.json`
>
> **Problem**
> On "Ibrahima Cissé" the tool copied the missing note, but the error stayed: the page has no notes list for that group (`<references group="lower-alpha"/>` or `{{notelist}}`).
>
> **Task**
> When a copied reference uses a group that has no notes list on the page, say so in the panel and tell the editor what to add. Do not add it automatically.
>
> **Done when**
> A test (seen failing first) with the "Ibrahima Cissé" case shows the warning; all tests pass.

---

### F3. Hooked Letters: two Hausa speakers review the word list

**Tags:** #Wiki-Mentor-Africa · **Points:** 3 · **Parent:** B

> Difficulty: Intermediate (no code) · Lane: Data · Part of: B
> Files you may change: `src/hooked-letters/data/candidates.csv` (review columns only), `src/hooked-letters/data/REVIEW.md`
>
> **Task**
> Follow `REVIEW.md`. Two Hausa speakers mark each pair keep or drop. Drop any word that is also correct without the hooked letter, or that is a common name. Pairs the two disagree on are dropped.
>
> **Done when**
> Both reviewers have marked every row; the Edit Check JSON is rebuilt and passes the checks. Only then may a Hausa admin publish it.

---

### F4. Citation Alert: Hausa help page for citation errors

**Tags:** #Documentation, #Wiki-Mentor-Africa · **Points:** 3 · **Parent:** C

> Difficulty: Intermediate · Lane: Docs · Part of: C
> Files you may change: `docs/help/citation-errors.md`; `src/citation-alert/citealert-glue.js` (help page name only)
>
> **Task**
> Agree a page name with the Hausa community, translate `docs/help/citation-errors.md` into Hausa (keep every `<a id="…">` line unchanged, no machine translation) and give it to a local editor to create. Update the help page name in the gadget if it differs.
>
> **Done when**
> The page exists on Hausa Wikipedia and the "How to fix" links open the right section.

---

### F5. Citation Alert: confirm the automatic after-save alert live

**Tags:** good first task, #Wiki-Mentor-Africa · **Points:** 1 · **Parent:** C

> Difficulty: Beginner · Lane: QA · Part of: C
> Files you may change: `docs/demo/LIVE-RUN.md`
>
> **Problem**
> The alert was seen live in a sandbox on 18 Dec 2026, but only when the updated code was run on the saved page: the browser still had the old cached script at save time. The automatic alert right after a save has not been seen live with the new code.
>
> **Task**
> Load Citation Alert as a user script (admin guide, step 2) and do a hard reload first (Ctrl+Shift+R). In your own sandbox, add a citation with a badly written date (for example `12th Jan 2020`), save, and check the alert appears by itself. Then save again on a page that already had the error and check no alert appears. Fix or blank your own sandbox afterwards.
>
> **Done when**
> Both results (with browser and date) are written in `LIVE-RUN.md` and in a comment here.

---

### F6. Install the three gadgets on Hausa Wikipedia (needs an interface administrator)

**Tags:** #Wiki-Mentor-Africa · **Points:** 3 · **Parent:** EPIC · **Column:** Blocked

> Difficulty: Intermediate · Lane: Release · Part of: EPIC
> Depends on: A, B (after F3), C, and a community discussion on Hausa Wikipedia
>
> **Problem**
> Gadgets can only be installed by an interface administrator. Hausa Wikipedia has one. On Hausa Wikipedia the tools have so far run only as user scripts from one editor's own account. The install steps were tested on a local MediaWiki 1.47.1 test wiki (Hausa): all three gadgets appear in Preferences → Gadgets and load when ticked. The one gap found (the guide did not mention the section heading page `MediaWiki:Gadget-section-proven-tools`) is already fixed in `docs/admin-guide.md` section 3.
>
> **Task**
> 1. Post a proposal on the Hausa village pump, with links to the recordings and the admin guide.
> 2. After agreement, ask the interface administrator (or a global interface editor) to create the gadget pages from `wiki/` and add the lines to `MediaWiki:Gadgets-definition`, opt-in first.
>
> **Done when**
> The three gadgets appear in Special:Preferences → Gadgets on Hausa Wikipedia, and the link is written here.

## 5. How the tickets will be created (after the owner says yes)

1. In a new tab of the owner's Chrome, logged in as Essa237, file R, then EPIC, then A–E and F6 with EPIC as parent ("Create Subtask"), then F1–F5 under their part.
2. Fill in the real task numbers in the epic's task list and in each "Part of:" line.
3. If a login or CAPTCHA appears, stop and ask the owner.
4. When the Proven-Tools-Africa project exists, add its tag to every task and move each card to its column.
