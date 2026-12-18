DRAFT — NOT POSTED

# `User:Qwerfjkl (bot)/inform/top|middle|bottom` for Hausa Wikipedia

These three pages are **substituted** by the bot into the editor's talk page (code lines 105-109 of
`en:User:Qwerfjkl (bot)/code/CategoryMonitor`). They must exist **on hawiki**, under the titles below.
The User namespace is `User` on hawiki (not translated; `siprop=namespaces`), so the titles are the same as on enwiki.

Structure copied from the live enwiki and sqwiki pages (read raw on 18 Dec 2026):
- `top` gets `count`, `page`, `diff`.
- `middle` is called once per error with `causes` (from `causesmessage`, e.g. `[[:Rukuni:CS1 errors: dates]]`), `cat` (full category title, with `Rukuni:`), `page`, `diff`. It is a `#switch` on `cat`.
- `bottom` gets `page`, `diff`; it signs with `~~<noinclude />~~` so the signature is added at substitution.

**Text is English.** No Hausa speaker has reviewed it yet. See translator notes after each page.

**Before creating them on hawiki:**
- Replace `HELP_PAGE` with the title of the hawiki help page that holds `docs/help/citation-errors.md` (the anchors `#url`, `#dates`, ... must stay).
- Replace `LOCAL_CONTACT` with a hawiki user who agreed to answer questions (sqwiki uses a local volunteer, not the operator).
- Ask a hawiki admin to protect the three pages: they are substituted into many talk pages (enwiki uses `{{pp-extended}}`; that template was not checked on hawiki, so it is left out).
- Create them with the operator's agreement (they live in the bot's userspace).

---

## `User:Qwerfjkl (bot)/inform/top`

```wikitext
Hello, {{SAFESUBST:<noinclude />ROOTPAGENAME}}! I am [[User:Qwerfjkl (bot)|Qwerfjkl (bot)]], a bot. I noticed that [[Special:Diff/{{{diff|}}}|your edit]] to ''[[:{{{page|}}}]]'' may have added {{SAFESUBST:<noinclude />#ifeq:{{{count|1}}}|1|a citation error|{{{count}}} citation errors}}:
```

Translator notes:
- `{{SAFESUBST:<noinclude />ROOTPAGENAME}}` becomes the editor's user name (the talk page's root name), as on sqwiki.
- `{{{count}}}` is a number. The `#ifeq` picks singular or plural; adjust or remove it if Hausa does not need it.
- Keep `[[Special:Diff/{{{diff|}}}|...]]` and `[[:{{{page|}}}]]` as they are; translate only the words.
- Tone: friendly, not blaming. The editor did nothing wrong on purpose.

## `User:Qwerfjkl (bot)/inform/middle`

```wikitext
* {{{causes|A citation error}}}: {{SAFESUBST:<noinclude />#switch: {{{cat|}}}
| Rukuni:Pages with reference errors = References show this error when a <code>&lt;ref&gt;</code> tag is broken: for example a named reference that is never defined, or references with no references list. [[HELP_PAGE#reference-tags|How to fix it]].
| Rukuni:CS1 errors: ASIN
| Rukuni:CS1 errors: DOI
| Rukuni:CS1 errors: HDL
| Rukuni:CS1 errors: ISBN
| Rukuni:CS1 errors: ISMN
| Rukuni:CS1 errors: ISSN
| Rukuni:CS1 errors: JFM
| Rukuni:CS1 errors: LCCN
| Rukuni:CS1 errors: MR
| Rukuni:CS1 errors: OCLC
| Rukuni:CS1 errors: OL
| Rukuni:CS1 errors: PMC
| Rukuni:CS1 errors: PMID
| Rukuni:CS1 errors: S2CID
| Rukuni:CS1 errors: SBN
| Rukuni:CS1 errors: SSRN
| Rukuni:CS1 errors: ZBL
| Rukuni:CS1 errors: arXiv
| Rukuni:CS1 errors: bibcode
| Rukuni:CS1 errors: bioRxiv
| Rukuni:CS1 errors: citeseerx
| Rukuni:CS1 errors: class
| Rukuni:CS1 errors: message-id
| Rukuni:CS1 errors: ssrn = References show this error when an identifier such as an ISBN, DOI or ISSN is not valid. [[HELP_PAGE#identifiers|How to fix it]].
| Rukuni:CS1 errors: URL–wikilink conflict
| Rukuni:CS1 errors: external links
| Rukuni:CS1 errors: param-access
| Rukuni:Pages using citations with accessdate and no URL
| Rukuni:Pages using citations with format and no URL
| Rukuni:Pages using web citations with no URL
| Rukuni:Pages with URL errors
| Rukuni:Pages with citations having bare URLs = References show this error when a link (URL) is missing, invalid, or in the wrong parameter. [[HELP_PAGE#url|How to fix it]].
| Rukuni:CS1 errors: Vancouver style
| Rukuni:CS1 errors: contributor
| Rukuni:CS1 errors: display-names
| Rukuni:CS1 errors: explicit use of et al.
| Rukuni:CS1 errors: missing name = References show this error when an author or editor name is missing or is not a real name. [[HELP_PAGE#names|How to fix it]].
| Rukuni:CS1 errors: chapter ignored
| Rukuni:CS1 errors: deprecated parameters
| Rukuni:CS1 errors: empty unknown parameters
| Rukuni:CS1 errors: invalid parameter value
| Rukuni:CS1 errors: missing periodical
| Rukuni:CS1 errors: parameter link
| Rukuni:Pages with citations having redundant parameters
| Rukuni:Pages with citations using unnamed parameters
| Rukuni:Pages with citations using unsupported parameters = References show this error when the citation uses a parameter that does not exist, is no longer supported, or is repeated. [[HELP_PAGE#parameters|How to fix it]].
| Rukuni:CS1 errors: dates = References show this error when a date is written in a form the citation templates do not understand. [[HELP_PAGE#dates|How to fix it]].
| Rukuni:CS1 errors: generic title
| Rukuni:Pages with citations lacking titles = References show this error when they have no title, or a placeholder title. [[HELP_PAGE#missing-title|How to fix it]].
| Rukuni:CS1 errors: invisible characters
| Rukuni:CS1 errors: markup
| Rukuni:CS1 errors: missing pipe = References show this error when the citation contains bold or italic markup, invisible characters, or a missing <code>&#124;</code>. [[HELP_PAGE#formatting|How to fix it]].
| Rukuni:CS1 errors: script parameters
| Rukuni:CS1 errors: translated title = References show this error when a translated or original-script title is used without the original title or language code. [[HELP_PAGE#translated-title|How to fix it]].
| Rukuni:Pages with archiveurl citation errors = References show this error when <code>&#124;archive-url=</code>, <code>&#124;archive-date=</code> and <code>&#124;url=</code> are not used together, or the archive link is malformed. [[HELP_PAGE#archive-link|How to fix it]].
| Rukuni:Pages with empty citations = References show this error when a citation template has no information in it. [[HELP_PAGE#empty-citation|How to fix it]].
| #default = References show this error when a citation has a problem. [[HELP_PAGE#other-citation-error|How to fix it]].
}} ([{{SAFESUBST:<noinclude />fullurl:{{{page|Wikipedia:Sandbox}}}|action=edit}} Fix it] | [{{SAFESUBST:<noinclude />fullurl:Wikipedia:Kofan al'umma|action=edit&section=new&preloadtitle=Citation%20error%20on%20{{SAFESUBST:<noinclude />urlencode:{{{page|}}}|PATH}}}} Ask for help])
```

Translator notes:
- **Do not translate** the case labels (`Rukuni:CS1 errors: ...`, `Rukuni:Pages with ...`): they must match the category titles exactly. They are still English on hawiki. Translate only the text after `=`.
- Several labels in a row share one text (a `#switch` fall-through). The groups match the sections of the help page.
- The list of labels is generated from `src/citation-alert/categories/ha.json` (hawiki CS1 configuration revision 72796). Regenerate it if the module changes.
- `How to fix it`, `Fix it`, `Ask for help` and the `preloadtitle` text (`Citation error on`) need translating. In `preloadtitle`, spaces must be written as `%20`.
- `<code>&#124;url=</code>` shows `|url=`; keep parameter names in English.
- The "Fix it" link opens the editor on the article. The "Ask for help" link opens a new section on the village pump (`Wikipedia:Kofan al'umma`); change it if hawiki has a better help venue.

## `User:Qwerfjkl (bot)/inform/bottom`

```wikitext
Please check the page and fix the errors listed above: preview the page and look for the red message next to the citation. If you think this is a mistake, or you need help, write to [[User talk:LOCAL_CONTACT|LOCAL_CONTACT]] or to the bot's operator at [[:en:User talk:Qwerfjkl]]. If you do not want these messages, add <code><nowiki>{{bots|optout=cs1-errors}}</nowiki></code> to your talk page.
Thank you! <!-- User:Qwerfjkl (bot)/inform -->~~<noinclude />~~
```

Translator notes:
- The bot calls `bottom` with `page` and `diff` only (no `count`), so this text must read correctly for one error or several ("the errors listed above").
- The opt-out line is only true once the operator fixes the namespace check (see `qwerfjkl-operator-request.md`, note 1). Until then, either remove that sentence or keep it and make sure the fix is in place first.
- Keep `<!-- User:Qwerfjkl (bot)/inform -->` and `~~<noinclude />~~` exactly: the comment marks the bot's messages, and the split tildes sign at substitution.
