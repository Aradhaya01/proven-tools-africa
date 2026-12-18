DRAFT — NOT POSTED

# Request to the operator of Qwerfjkl (bot) task 17: add Hausa Wikipedia

- **Where to post:** `en:User talk:Qwerfjkl`, new section. (The config page's edit summaries point there, for example the 18 Nov 2026 edit "add some for sq per User talk:Qwerfjkl#sqwiki CategoryMonitorConfig update".)
- **When:** only **after** the hawiki village-pump discussion (`qwerfjkl-hawiki-bot-approval.md`) has support, and the three `inform` pages (`qwerfjkl-inform-templates.md`) are ready. Link both in the message.
- **Who posts:** a team member under their own account. Nothing here has been posted.
- **Facts checked 18 Dec 2026** (read-only API / raw page reads):
  - Live config `en:User:Qwerfjkl (bot)/CategoryMonitorConfig.json`, revision 1386435266 (18 Nov 2026), keys `en` and `sq`. The `ha` block below has the same six fields in the same order as `sq` (checked by script: merged into the live JSON, it parses).
  - hawiki Category namespace is `Rukuni` (`siprop=namespaces`). Category names are the 57 error categories in `src/citation-alert/categories/ha.json`, generated from hawiki `Module:Citation/CS1/Configuration` revision 72796 plus the Cite message `cite-tracking-category-cite-error`.
  - hawiki `recentchanges-page-removed-from-category` is `[[:$1]] removed from category` (English, not translated; `allmessages amlang=ha`). Live hawiki categorize RC rows confirm the comment text, e.g. `[[:Marion Leane Smith]] removed from category`.
  - Recent-changes `categorize` rows **are** written for categories that have no category page: of the 57, 53 have no page on hawiki, yet `list=recentchanges&rctype=categorize` shows rows for e.g. `Rukuni:CS1 errors: dates` and `Rukuni:CS1 errors: URL–wikilink conflict`. So the bot will see them.
  - `Qwerfjkl (bot)` has no account on hawiki yet (`list=users`: missing). hawiki has no bureaucrats, so the flag comes from a steward (`m:Steward requests/Bot status`) after local approval.

---

## Message (English)

> == Request: add Hausa Wikipedia (ha) to CategoryMonitor (task 17) ==
>
> Hello Qwerfjkl, and thank you for task 17: telling editors soon after an edit that it introduced a citation error is very useful, and the Albanian setup shows it works on other wikis.
>
> We would like to ask you to add **Hausa Wikipedia** to `User:Qwerfjkl (bot)/CategoryMonitorConfig.json`. Hausa Wikipedia has a large backlog (for example about 20,800 pages in `Rukuni:Pages with reference errors` and 4,900 in `Rukuni:Pages with empty citations`, as of 18 December 2026), and many of these errors are added by new editors who never learn about them.
>
> * Local discussion and support: [[:ha:Wikipedia:Kofan al'umma#LINK-TO-SECTION]]
> * Localized notice pages, ready on hawiki: `ha:User:Qwerfjkl (bot)/inform/top`, `/middle`, `/bottom`
> * Proposed config block (same structure as `sq`, category list generated from hawiki's `Module:Citation/CS1/Configuration`): below.
>
> Two notes from reading the code (`User:Qwerfjkl (bot)/code/CategoryMonitor`), in case they help:
> # **Opt-out on non-English wikis.** The opt-out check compares `template[0].title()` with the literal strings `'Template:Bots'` and `'Template:Nobots'`. On hawiki the Template namespace is `Samfuri`, so I think pywikibot returns `Samfuri:Bots` and the opt-out would never match (the same may already apply on sqwiki, where the namespace is `Stampa`). A namespace-independent check would be, for example:
> #: `if template[0].namespace() == 10 and template[0].title(with_ns=False) in ('Bots', 'Nobots'):`
> #: (Both `Samfuri:Bots` and `Samfuri:Nobots` exist on hawiki.) I have not run this, so please treat it as a suggestion.
> # **Link text for causes.** For languages other than en and sq, the code falls back to `cause = lambda x: x`, so the notice shows the full title (`Rukuni:CS1 errors: dates`). If you prefer the sq behaviour (text after the second colon), `elif lang in ('sq', 'ha'):` would reuse it. Titles with one colon (`Rukuni:Pages with empty citations`) keep the full title either way.
>
> If you would rather start with fewer categories, as on enwiki, the closest Hausa equivalents of the seven English ones are listed under the block. We are happy to test on a sandbox page on hawiki before you switch it on. Thank you for considering it! ~~~~

---

## `ha` block for `en:User:Qwerfjkl (bot)/CategoryMonitorConfig.json`

Insert after the `sq` block (add a comma after the `sq` block's closing brace). Tab indentation as on the live page.

```json
	"ha": {
		"site": "wikipedia:ha",
		"CS1CATS": [
			"Rukuni:CS1 errors: ASIN",
			"Rukuni:CS1 errors: DOI",
			"Rukuni:CS1 errors: HDL",
			"Rukuni:CS1 errors: ISBN",
			"Rukuni:CS1 errors: ISMN",
			"Rukuni:CS1 errors: ISSN",
			"Rukuni:CS1 errors: JFM",
			"Rukuni:CS1 errors: LCCN",
			"Rukuni:CS1 errors: MR",
			"Rukuni:CS1 errors: OCLC",
			"Rukuni:CS1 errors: OL",
			"Rukuni:CS1 errors: PMC",
			"Rukuni:CS1 errors: PMID",
			"Rukuni:CS1 errors: S2CID",
			"Rukuni:CS1 errors: SBN",
			"Rukuni:CS1 errors: SSRN",
			"Rukuni:CS1 errors: URL–wikilink conflict",
			"Rukuni:CS1 errors: Vancouver style",
			"Rukuni:CS1 errors: ZBL",
			"Rukuni:CS1 errors: arXiv",
			"Rukuni:CS1 errors: bibcode",
			"Rukuni:CS1 errors: bioRxiv",
			"Rukuni:CS1 errors: chapter ignored",
			"Rukuni:CS1 errors: citeseerx",
			"Rukuni:CS1 errors: class",
			"Rukuni:CS1 errors: contributor",
			"Rukuni:CS1 errors: dates",
			"Rukuni:CS1 errors: deprecated parameters",
			"Rukuni:CS1 errors: display-names",
			"Rukuni:CS1 errors: empty unknown parameters",
			"Rukuni:CS1 errors: explicit use of et al.",
			"Rukuni:CS1 errors: external links",
			"Rukuni:CS1 errors: generic title",
			"Rukuni:CS1 errors: invalid parameter value",
			"Rukuni:CS1 errors: invisible characters",
			"Rukuni:CS1 errors: markup",
			"Rukuni:CS1 errors: message-id",
			"Rukuni:CS1 errors: missing name",
			"Rukuni:CS1 errors: missing periodical",
			"Rukuni:CS1 errors: missing pipe",
			"Rukuni:CS1 errors: param-access",
			"Rukuni:CS1 errors: parameter link",
			"Rukuni:CS1 errors: script parameters",
			"Rukuni:CS1 errors: ssrn",
			"Rukuni:CS1 errors: translated title",
			"Rukuni:Pages using citations with accessdate and no URL",
			"Rukuni:Pages using citations with format and no URL",
			"Rukuni:Pages using web citations with no URL",
			"Rukuni:Pages with URL errors",
			"Rukuni:Pages with archiveurl citation errors",
			"Rukuni:Pages with citations having bare URLs",
			"Rukuni:Pages with citations having redundant parameters",
			"Rukuni:Pages with citations lacking titles",
			"Rukuni:Pages with citations using unnamed parameters",
			"Rukuni:Pages with citations using unsupported parameters",
			"Rukuni:Pages with empty citations",
			"Rukuni:Pages with reference errors"
		],
		"removedmessage": "removed from category",
		"causesmessage": "[[:{cause}]]",
		"editsummary": "",
		"sectionheader": "Citation error on ''[[{title}]]''"
	}
```

Field notes:
- `removedmessage`: substring of hawiki's localized categorize comment `[[:$1]] removed from category`. **If** that message is ever translated on translatewiki.net, this must change, or the bot will notify on removals too. Re-check with `action=query&meta=allmessages&ammessages=recentchanges-page-removed-from-category&amlang=ha`.
- `sectionheader`: English placeholder. Replace with the Hausa text once a speaker has translated it (keep `''[[{title}]]''`; `{title}` is filled in by Python `str.format`).
- `editsummary`: empty, as for `sq`. Could link to the local discussion once it exists.
- `causesmessage`: same as `sq`.
- `CS1CATS`: regenerate with `node scripts/make-categories.js` and prefix `Rukuni:` if hawiki updates its CS1 module.

### Smaller starting set (optional)

Hausa equivalents of the seven enwiki categories (hawiki runs an older CS1 module, so some names differ; there is no `generic name` category on hawiki):

```json
"CS1CATS": [
	"Rukuni:CS1 errors: ISBN",
	"Rukuni:CS1 errors: generic title",
	"Rukuni:Pages with URL errors",
	"Rukuni:Pages with citations having bare URLs",
	"Rukuni:Pages with citations lacking titles",
	"Rukuni:Pages with citations using unsupported parameters"
],
```

---

## Uncertain / not checked

- **INFERENCE:** that pywikibot's `Page.title()` returns the localized namespace (`Samfuri:Bots`) so the literal comparison fails. Not run. pywikibot's own `botMayEdit()` (called by `save()` by default) may already honour `{{nobots}}` independently; not checked.
- **NOT CHECKED:** whether the operator has a written procedure for adding wikis (none found on the user or config page).
- Whether to include `Rukuni:Pages with reference errors` (a Cite tracking category, not CS1): it is the largest (20,874) and the most frequent in recent changes (19 of 29 error-category rows on 16-18 Dec 2026), so it would produce most of the notices. Ask the hawiki community.
