# Submission checklist (due 19 Dec 2026, 23:59 UTC)

## Ready in the repository

| What | Where |
|---|---|
| Landing page (problem → tool, live demo, install, limits) | `site/index.html` (served by Storybook at `/site/index.html`) |
| Working prototype, every flow end to end | Storybook: `pnpm storybook`, or the static build `pnpm build-storybook` |
| Recordings on live Hausa Wikipedia | `docs/demo/reference-rescue-real-install-hawiki.gif` (real install, English captions), `docs/demo/ptaf-live-hawiki-demo.gif`; details in `docs/demo/LIVE-RUN.md` |
| Health Check report from a real run (28 wikis) | `health/REPORT.md`; run again with `pnpm health-check` |
| Files to paste on each wiki | `wiki/` (`pnpm build-wiki`) |
| How to try and install | `docs/user-manual.md`, `docs/admin-guide.md` |
| Plan and checklist | `docs/IMPLEMENTATION-PLAN.md`, `docs/FEATURES-AND-CHECKLIST.md` |
| Phabricator ticket texts | `docs/phabricator/` |

## Only you can do these (Claude never logs in or solves CAPTCHAs, and saves on a wiki only when you ask)

1. ~~Try it on your own account~~ Done 18 Dec: installed on `User:Essa237`, run on 3 real pages, recorded (`docs/demo/reference-rescue-real-install-hawiki.gif`). Reviewers can try it with the one line on the landing page.
2. **Citation Alert in a sandbox**: in `User:<you>/sandbox`, add a citation with the date `12th Jan 2020`, save, see the alert, then fix or blank your own sandbox.
3. **Run /ownership** with Claude, then decide what to commit and where to push the code (it needs a public URL for the form and for Toolhub).
4. **File the Phabricator tasks** from `docs/phabricator/01-pre-build-tickets.md`, tagged #Wiki-Mentor-Africa, and link the repository.
5. **Demo video with your voice and English captions:** run `pnpm recorder`, open http://localhost:6010, share only the Wikipedia tab (the video then shows the page alone: no browser bar, tabs or extensions; turn Grammarly off first). Captions start from the beginning (logged-in editor, no tool) and you click "Next caption" in the small floating window at each step.
6. **Submit the contest form** with: the repository link, the landing page, the recording, and the Phabricator epic.

## Not ready, say so in the submission

- Tool messages are English until speakers translate them.
- The Hausa word list is not reviewed by a Hausa speaker yet.
- No gadget is installed on any wiki yet; that needs interface administrators and a community discussion.
- The Health Check runs by hand; a daily run needs a Toolforge account.
- On the mobile website the tool loads but stays hidden (it relies on the page's category list, which the mobile site does not provide). The Wikipedia apps do not run gadgets or user scripts.
