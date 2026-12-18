DRAFT — NOT POSTED

# Village-pump request: local approval for Qwerfjkl (bot) on Hausa Wikipedia

- **Where to post:** `ha:Wikipedia:Kofan al'umma`, new section. hawiki has no separate bot-request page: `Wikipedia:Bot policy` redirects to the village pump, and none of the 255 project pages is a bot-approval page (FACT, research `docs/research/C-D-platform.md` C2).
- **Why local approval is needed:** the global bot policy allows automatic approval only for double-redirect bots, and global bot status needs a flag on 5+ wikis (Qwerfjkl (bot) has 2). So the bot needs "community approval on the most relevant local discussion page", then a steward sets the flag, because hawiki has no bureaucrats (FACT, `m:Bot policy` raw; `list=allusers&augroup=bureaucrat`).
- **Language:** written in English. Ideally a Hausa speaker posts it in Hausa, with the English below it. No speaker has reviewed it yet.
- **Before posting:** ask the operator (Qwerfjkl) first whether they are willing in principle, so the community is not asked to approve something the operator cannot run. Fill in `DATE`, the demo-edit link and the signature.
- **After it passes:** (1) the operator or a volunteer creates the bot account locally (it does not exist on hawiki yet: `list=users` shows it missing); (2) request the flag at `m:Steward requests/Bot status`, linking this discussion; (3) post `qwerfjkl-operator-request.md`.

---

## Message

> == Proposal: a bot that tells editors when their edit added a citation error ==
>
> Hello everyone,
>
> Hausa Wikipedia has many pages with citation errors. On 18 December 2026 there were about **20,870 pages** in [[:Rukuni:Pages with reference errors]], **4,910** in [[:Rukuni:Pages with empty citations]] and **2,010** in [[:Rukuni:Pages with citations lacking titles]]. Many of these errors are added by new editors who do not know they made a mistake: the error message is often hidden, or in English.
>
> **Proposal:** allow [[:en:User:Qwerfjkl (bot)|Qwerfjkl (bot)]] (task 17) to run on Hausa Wikipedia. It already does this on English Wikipedia (approved April 2023) and Albanian Wikipedia.
>
> '''What the bot does'''
> * When an edit to an article adds one of the citation-error categories, the bot waits **15 minutes**.
> * If the error is **still there**, it leaves **one short, friendly message** on the editor's talk page: which page, which error, a link to fix it and a link to ask for help.
> * It does **not** edit articles. It skips bot edits, reverts and undos.
> * Anyone can stop the messages by adding <code><nowiki>{{bots|optout=cs1-errors}}</nowiki></code> to their own talk page.
>
> '''What the message looks like''' (to be written in Hausa; draft text at [[LINK-TO-DRAFT]]):
> : ''Hello, Example! I am Qwerfjkl (bot), a bot. I noticed that your edit to'' Example page ''may have added a citation error: References show this error when they have no title. How to fix it. (Fix it | Ask for help)''
>
> '''Which errors''' The citation-error categories from our [[Module:Citation/CS1/Configuration]] and the "Pages with reference errors" category (57 categories in total). We can start with a smaller set if you prefer.
>
> '''Questions for the community'''
> # Do you support Qwerfjkl (bot) running this task on Hausa Wikipedia?
> # Should the messages cover all citation errors, or only a few common ones at first?
> # Should it include "Pages with reference errors" (broken <code><nowiki><ref></nowiki></code> tags)? It is the largest group, so it would send the most messages.
> # Who can help translate the three message pages into Hausa and check them?
>
> If there is support after **at least 7 days** (DATE), we will ask a steward to give the bot flag, and ask the operator to add Hausa Wikipedia. The operator can do a few test messages on a sandbox talk page first, as was done on Albanian Wikipedia (30 demo edits).
>
> Please reply with '''Support''', '''Oppose''' or comments below. Thank you! ~~~~
>
> === Discussion ===
> * ...

---

## Notes for whoever posts

- Translator note: keep the template code `{{bots|optout=cs1-errors}}` and the category titles exactly as written; translate everything else. "Kofan al'umma" headings in recent sections are in Hausa.
- The 7-day period is a suggestion. NOT CHECKED: any hawiki convention on discussion length.
- The opt-out line depends on the operator fixing the namespace check described in `qwerfjkl-operator-request.md` (note 1). If that fix is not confirmed, say instead: "To stop the messages, write to the operator".
- Mention the team's own tool too if it is ready: **Citation Alert** (a gadget that shows the same information privately, right after saving, without a talk-page message). The two do not conflict: the gadget reaches people who turn it on; the bot reaches everyone.
- Counts are from `prop=categoryinfo` on 18 Dec 2026; re-check on the day of posting.
