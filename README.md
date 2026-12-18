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

## Try it online

- Working prototype (every flow, in Storybook): https://proven-tools-africa.vercel.app/
- Landing page: https://proven-tools-africa.vercel.app/site/index.html

Vercel rebuilds both from `main` on every push (settings in `vercel.json`). A copy is also published to GitHub Pages by `.github/workflows/pages.yml` (https://vanessa082.github.io/proven-tools-africa/), which some networks cannot reach.

## Phabricator

All tasks carry the hackathon tag [#Wiki-Mentor-Africa](https://phabricator.wikimedia.org/tag/wiki-mentor-africa/).

- Epic: [T449739](https://phabricator.wikimedia.org/T449739)
- Parts: A Reference Rescue [T449740](https://phabricator.wikimedia.org/T449740) · B Hooked Letters [T449741](https://phabricator.wikimedia.org/T449741) · C Citation Alert [T449742](https://phabricator.wikimedia.org/T449742) · D Fix-it notes [T449743](https://phabricator.wikimedia.org/T449743) · E Wiki Health Check [T449744](https://phabricator.wikimedia.org/T449744)
- Follow-ups: gadget install by an interface admin [T449745](https://phabricator.wikimedia.org/T449745) · mobile detection [T449746](https://phabricator.wikimedia.org/T449746) · notes-list warning [T449747](https://phabricator.wikimedia.org/T449747) · word list review by Hausa speakers [T449748](https://phabricator.wikimedia.org/T449748) · Hausa help page [T449749](https://phabricator.wikimedia.org/T449749) · Citation Alert after-save check [T449750](https://phabricator.wikimedia.org/T449750)
- Project board: requested in [T449751](https://phabricator.wikimedia.org/T449751) (Wikimedia Project-Admins create new projects).

## Set up the repository

### 1. Install the tools

- **Git**
- **Node.js 22 or newer** (tested on 22 and 24; the test command needs Node 21+ to expand its file patterns)
- **pnpm 10** (the repository pins 10.24.0). If you don't have it: `npm install -g pnpm@10`
- **Python 3** (the word-list generator and its tests)

Check them:

```bash
node -v && pnpm -v && python3 --version
```

### 2. Get the code

```bash
git clone https://github.com/Vanessa082/proven-tools-africa.git
```

```bash
cd proven-tools-africa
```

### 3. Install and check

```bash
pnpm install
```

```bash
pnpm check
```

```bash
pnpm storybook
```

`pnpm check` runs the tests, lint, the wiki build, the ES2019 check and the JSON validation. On a fresh clone (18 Dec 2026) it passes: 137 JavaScript tests and 20 Python tests, lint with 0 errors (15 known warnings, not yet fixed), "ES2019 OK: 18 files", and both Edit Check JSON pages valid. If it fails, stop and fix that first.

`pnpm storybook` opens the clickable prototype at http://localhost:6007; it runs the real gadget files against stand-ins for the wiki.

### 4. Other commands

| Command | What it does |
| --- | --- |
| `pnpm test` | Tests only |
| `pnpm lint` | ESLint (Wikimedia rules) |
| `pnpm build-wiki` | Writes the pages to paste on a wiki into `wiki/` |
| `pnpm health-check` | Read-only check of 28 Wikipedias; needs internet; writes `health/REPORT.md` |
| `pnpm build-storybook` | Static prototype in `storybook-static/` |

To run a tool on a real wiki, see [Try it on your own account](#try-it-on-your-own-account) above.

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
