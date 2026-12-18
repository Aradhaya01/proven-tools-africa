# Proven tools for African Wikipedias

Three small MediaWiki gadgets and three fix-it notes, answering needs in the African Technical Needs Survey (Wiki Mentor Africa Innov-a-thon 2026).

| Part | Folder | What it does |
| --- | --- | --- |
| A · Reference Rescue | `src/reference-rescue/` | Copies lost reference text back from the article a page was translated from (source editor, ha/yo) |
| B · Hooked Letters | `src/hooked-letters/` | Lists Hausa words missing ɓ ɗ ƙ (source editor) and builds the Edit Check word list (visual editor) |
| C · Citation Alert | `src/citation-alert/` | After saving, tells the editor if their edit added a citation error (ha/ig/yo) |
| D · Fix-it notes | `docs/fix-it-notes/` | Ready-to-apply fixes for broken site code on ha, so and dag |
| E · Wiki Health Check | `scripts/health-check.js` (`pnpm health-check`) | Read-only check of site scripts and gadgets on 28 African-language Wikipedias; writes `health/REPORT.md` with a draft fix-it note per problem |

**No tool saves an edit.** They fill the edit box or show a message; the editor publishes.

## Seen working on real Hausa Wikipedia

All three tools were run on Hausa Wikipedia from a normal editor account (no admin rights), as personal user scripts. Details and revision numbers: [`docs/demo/LIVE-RUN.md`](docs/demo/LIVE-RUN.md).

- **Reference Rescue:** red reference errors fixed in the edit box on 3 of 4 real articles (2 → 0, 1 → 0, 1 → 0; one needs a notes list and stays 1 → 1). Nothing was published.
- **Hooked Letters:** found "alaka" → "alaƙa" and "kida" → "kiɗa" in a real article; one click replaced each.
- **Citation Alert:** in a sandbox draft, a bad citation date showed the alert right after saving; fixing the date removed it.
- **Gadget install:** tested on a local MediaWiki 1.47.1 wiki in Hausa, following [`docs/admin-guide.md`](docs/admin-guide.md): the tools appear in Preferences → Gadgets and load when ticked. No Wikipedia has installed them as gadgets yet; that needs an interface admin.

Demo video (5½ minutes, narrated): [on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Proven_tools_for_African_Wikipedias_%E2%80%93_demo_on_Hausa_Wikipedia_(2026).webm) (same file as `docs/demo/proven-tools-demo.webm`). Narration script: [`docs/demo/VOICEOVER.md`](docs/demo/VOICEOVER.md).

## Try it on your own account

Any editor can try a tool without admin rights; only you are affected. On Hausa Wikipedia, add this line to `User:<you>/common.js`:

```js
mw.loader.load( '/w/index.php?title=User:Essa237/refrescue.js&action=raw&ctype=text/javascript' );
```

The same works with `citealert.js` and `hookedletters.js`. Step-by-step: [`docs/user-manual.md`](docs/user-manual.md). For interface admins: [`docs/admin-guide.md`](docs/admin-guide.md).

## Phabricator

- Hackathon tag: [#Wiki-Mentor-Africa](https://phabricator.wikimedia.org/tag/wiki-mentor-africa/)
- Project board and tasks: planned in [`docs/phabricator/BOARD-PLAN.md`](docs/phabricator/BOARD-PLAN.md): one epic, one task per part (A–E) and six follow-ups. The task links (T-numbers) will be added here once they are filed.

## Quick start

Needs Node 20+ (tested on 24), pnpm 10 and Python 3.

```bash
pnpm install
```

```bash
pnpm check
```

```bash
pnpm storybook
```

`pnpm check` runs the tests, lint, the wiki build, the ES2019 check and the JSON validation. `pnpm storybook` opens the clickable prototype at http://localhost:6007; it runs the real gadget files against stand-ins for the wiki.

## Layout

- `src/<tool>/` — gadget code. `*-core.js` is pure logic, `*-ui.js` draws, `*-glue.js` talks to MediaWiki, `<tool>.js` is the on-wiki entry. Tests sit next to the code.
- `src/shared/` — message loading, the shared Codex message box, wikitext masking.
- `i18n/` — interface text (`en.json`, `qqq.json` documents each message). Hausa, Igbo and Yoruba files are empty on purpose: speakers translate, no machine translation.
- `scripts/build-wiki.js` — writes `wiki/` (gadget pages, `Gadgets-definition.txt`, user-script bundles). Never edit `wiki/` by hand.
- `scripts/make-categories.js` — rebuilds Citation Alert's category lists from each wiki's CS1 configuration.
- `stories/`, `.storybook/` — the prototype. `site/` — the landing page (no scripts).
- `docs/` — plan, features checklist, research, user manual, admin guide, fix-it notes, Phabricator and community drafts.

## Rules for contributors

- Gadget code must parse as **ES2019** (MediaWiki rejects newer syntax and the whole gadget silently fails). `pnpm check-es2019` enforces it.
- Every user-visible string is a message in `i18n/en.json` with a `qqq.json` entry.
- Tests describe behaviour. A bug fix comes with a test that failed before the fix.
- Never commit `data/dumps/` or anything with credentials.

## Licence

Code: MIT (`LICENSE`). Word list, help texts and messages: CC BY-SA 4.0 (`LICENSE-CONTENT.md`). Test fixtures are Wikipedia pages (CC BY-SA 4.0, see each `meta.json`).
