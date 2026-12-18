# Fix-it notes

Short notes that let a local admin or editor fix a live breakage on a small Wikipedia in about five minutes. Each note has: the live re-check (date and evidence), the broken lines, the exact replacement, a local parse or review result, how to test without risk, the rollback revision, who can apply it, where to post, and a ready-to-post message.

**None of these has been posted.** Nobody from this project has edited any wiki. Each message is in English; a native speaker should translate it before posting.

| Note | Wiki | Problem | Status (re-checked 2026-12-18) | Fix tested locally | Who can fix | Where to post |
|---|---|---|---|---|---|---|
| [ha-common-js.md](ha-common-js.md) | Hausa (ha) | `MediaWiki:Common.js` line 37 uses `?.` (ES2020), so the whole site script is rejected; line 29 uses `mw.util` before it is loaded | Still broken. Draft, not posted | Yes: original FAILS, fix PASSES the espree ES2019 parse | Interface administrator only (ha has 1), or a global interface editor on request | `MediaWiki talk:Common.js` (+ the interface admin's talk page) → `Wikipedia:Kofan al'umma` → `m:Steward requests/Miscellaneous` |
| [so-gadgets.md](so-gadgets.md) | Somali (so) | 10 of 115 gadgets (12 pages) fail to parse because the code itself was machine-translated or cut short | Still broken. Draft, not posted | Yes: all 12 so pages FAIL, all 13 upstream sources PASS the espree ES2019 parse; 9 of 10 also load with no parse error on enwiki | Interface administrator only (so has 1), or a global interface editor on request | `Wikipedia:Goob` (+ the interface admin's talk page) |
| [dag-portal.md](dag-portal.md) | Dagbani (dag) | `Module:Portal` calls `mw.title.new(x, "Portal")`, but dag has no Portal namespace, so `{{Portal}}` and `{{Portal bar}}` show a Lua error | Still broken. Draft, not posted | Reviewed line by line; **not run** (no Lua interpreter here). Note explains a no-save test on the wiki | Any logged-in editor (modules are unprotected) | `Wikipedia:Mabiligu dundɔŋ`, then `Module talk:Portal` |

Order of contact: the local talk page or village pump first. Go to Meta only if the local community does not answer, and link the local discussion.

## Fix files

The corrected files the notes refer to are in [`files/`](files/): `ha-common.fixed.js` (D1, parses as ES2019), `Portal.fixed.lua` and `Portal.diff` (D3, reviewed by reading; Lua not run locally).
