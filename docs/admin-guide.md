# Admin guide

## 1. Build

```bash
pnpm install
```

```bash
pnpm check
```

`pnpm check` must end without errors. It writes:

- `wiki/gadgets/MediaWiki-Gadget-<file>` — one wiki page per file;
- `wiki/Gadgets-definition.txt` — the lines to add;
- `wiki/user-scripts/<tool>.bundle.js` — one file per tool, for testing on your own account.

## 2. Test on your own account first (manual check, no admin rights)

Do this on the real wiki before installing for everyone. It affects only you.

1. Create `User:<you>/<tool>.js` with the content of `wiki/user-scripts/<tool>.bundle.js`.
2. Add the `mw.loader.load(...)` line shown at the top of the bundle to `User:<you>/common.js`.
3. Check, with the browser console open (F12) and no red errors:
   - **Reference Rescue:** open an article in "Pages with reference errors" that was made with Content Translation (for example Hausa "Dabenarti"). The "Fix missing references" tab appears. In Edit source, click "Find missing references": the box and summary are filled; "Show changes" shows only reference changes; "Undo" restores the text. **Do not publish** unless you mean to fix the page.
   - **Hooked Letters:** in Edit source of any page, click "Check letters". Before the list is installed it says "not installed"; to test with a list, create `User:<you>/hooked-letters.json` from `wiki/MediaWiki-Editcheck-config-textmatch-hausa-hooked.json` and put `window.ptafHookedLettersPage = 'User:<you>/hooked-letters.json';` before the load line.
   - **Citation Alert:** in your sandbox, save a citation with a bad date (`{{Cite web|url=https://example.org|title=T|date=12th Jan}}`). The yellow box appears after saving. Save again without changing the date: no box.
4. Remove the line from your `common.js` when done.

## 3. Install as gadgets (interface administrator)

1. Create each page from `wiki/gadgets/`: the file `MediaWiki-Gadget-refrescue.js` becomes the page `MediaWiki:Gadget-refrescue.js`, and so on (including the `.json` pages).
2. Create the description page `MediaWiki:Gadget-<name>` (for example `MediaWiki:Gadget-refrescue` with the text "Reference Rescue: copy lost reference text from the source article").
   Also create `MediaWiki:Gadget-section-proven-tools` (for example "Proven tools for African Wikipedias"): it is the heading of the group in Preferences → Gadgets. Without it, the heading shows the raw name "proven-tools".
3. Add the lines from your wiki's file to `MediaWiki:Gadgets-definition`: `wiki/Gadgets-definition-ha.txt` (A, B, C), `-yo.txt` (A, C) or `-ig.txt` (C). Create only the `wiki/gadgets/` pages those lines name.
   To switch a tool on for everyone later (only after the community agrees), add `default` inside its `[...]`, for example `[ResourceLoader|default|package|...]`.
4. Repeat the checks from step 2 with the gadget turned on in Preferences.

**Rollback:** remove the line from `MediaWiki:Gadgets-definition`. The tool stops for everyone at once. The pages can stay.

**Updating:** edit `src/`, run `pnpm check`, then copy only the changed `wiki/gadgets/` pages. Never edit the gadget pages on the wiki directly.

## 4. Hooked-letter list for Edit Check (any sysop on Hausa Wikipedia)

Only after Hausa speakers have reviewed the list (`src/hooked-letters/data/REVIEW.md`):

1. Create `MediaWiki:Editcheck-config-textmatch-hausa-hooked.json` from `wiki/`.
2. If `MediaWiki:Editcheck-config.json` does not exist, create it from `wiki/MediaWiki-Editcheck-config.json`; if it exists, merge by hand.

Rollback: blank or delete the page.

## 5. Updating Citation Alert's category lists

When a wiki changes its citation templates' configuration:

```bash
node scripts/make-categories.js
```

Then run `pnpm check` and copy `MediaWiki-Gadget-citealert-categories.json`. The script reads only public pages and writes nothing if any wiki fails.

## Security notes

- The tools read public pages only. Reference Rescue reads the source wiki with `anonymous: true`: no cookies are sent to the other wiki.
- No text from the wiki is inserted as HTML: everything is set as plain text.
- No tracking, no outside services.
