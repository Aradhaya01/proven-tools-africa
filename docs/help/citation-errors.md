# Citation errors: what they mean and how to fix them

DRAFT, English only. Not yet on any wiki.

This is the help text that Citation Alert links to after an edit adds a citation error.
Each section has a fixed anchor (`<a id="...">`). The anchors are used by
`src/citation-alert/categories/<wiki>.json` (`helpAnchor`), so **do not rename them**,
even in translation. A test (`scripts/make-categories.test.js`) checks that every anchor
used in those files exists here.

> **Note for translators (Hausa, Igbo, Yoruba).** Please translate the headings and the
> text, and keep each `<a id="..."></a>` line exactly as it is. Parameter names inside
> `code` (for example `|url=`, `|title=`) are typed by editors in English on all three
> wikis; keep them as they are. Category names are also still English on ha, ig and yo.
> When this is placed on a wiki (a Help-namespace page whose title the local community
> chooses), the anchors become `#url`, `#dates` and so on.
> No Hausa, Igbo or Yoruba speaker has reviewed this text yet.

In every case: open the editor, find the reference the error message points to (it is
shown in red, or hidden until you preview), fix it, then **Show preview** to check the red
message has gone before you publish.

---

<a id="reference-tags"></a>
## Problem with a `<ref>` tag

**What it means:** a footnote is broken. Common causes: a named reference
(`<ref name="x" />`) that is never defined, two references with the same name but
different text, a `<ref>` with nothing inside, or a page with references but no
`{{reflist}}` / `<references />`.

**How to fix:**
1. Read the red message under the references list: it says which kind of problem it is.
2. If a name is never defined, copy the full reference into one `<ref name="x">...</ref>`, or remove the reuse.
3. If the list is missing, add `{{reflist}}` under a references heading.

<a id="empty-citation"></a>
## Empty citation

**What it means:** a citation template (for example `{{cite web}}`) was added with no
usable information in it.

**How to fix:**
1. Fill in at least the title and the link or publication details, or
2. delete the empty template if it is not needed.

<a id="missing-title"></a>
## Citation without a title

**What it means:** the citation has no `|title=`, or the title is a placeholder such as
"Archived copy", "Login" or "Untitled".

**How to fix:**
1. Open the source and copy its real title into `|title=`.
2. If you cannot find a title, write a short accurate description of the source.

<a id="url"></a>
## Problem with a link (URL)

**What it means:** a link is missing, broken or in the wrong place. Examples: a bare link
with no title, an `|access-date=` or `|format=` without a `|url=`, a `{{cite web}}` with no
`|url=`, a link that is not a valid address, a wiki link `[[...]]` inside `|url=`, or a link
written into a parameter that should hold plain text.

**How to fix:**
1. Make sure `|url=` holds one full address starting with `https://` (no spaces, no `[[ ]]`).
2. Add a `|title=` for the link.
3. If there is no link, remove `|access-date=`, `|format=` and `|url-access=`, or use a template for printed sources (for example `{{cite book}}`).

<a id="archive-link"></a>
## Problem with an archive link

**What it means:** `|archive-url=` and `|archive-date=` must be used together, and the
original `|url=` must be kept. The archive link may also be malformed.

**How to fix:**
1. Make sure the citation has all three: `|url=`, `|archive-url=`, `|archive-date=`.
2. Use the date shown in the archive link (for example from the Wayback Machine address).

<a id="dates"></a>
## Date problem

**What it means:** a date (in `|date=`, `|access-date=`, `|archive-date=`, ...) is in a form
the citation templates do not understand, or is impossible (for example in the future).

**How to fix:**
1. Write the date in a standard form, for example `2026-12-18`, `18 December 2026` or `December 2026`.
2. Remove extra words such as "accessed" or "retrieved" from the date field.

<a id="names"></a>
## Problem with author or editor names

**What it means:** a name is missing, not a real name (for example "Staff" or "Admin"),
contains a number, uses "et al." inside a name field, or the first name is given without
a last name.

**How to fix:**
1. Put each person in their own pair: `|last1=` `|first1=`, `|last2=` `|first2=`, ...
2. Leave out names that are not people; use `|display-authors=etal` instead of writing "et al.".

<a id="identifiers"></a>
## Invalid identifier (ISBN, DOI, ISSN, ...)

**What it means:** a book or article number such as an ISBN, DOI, ISSN, PMID or OCLC fails
its check: usually a typing mistake, a missing digit, or the wrong kind of number in the field.

**How to fix:**
1. Copy the number again from the source (the book's copyright page, or the article page).
2. Make sure it is in the right parameter (an ISSN is not an ISBN).
3. If the number really is printed wrong in the source, ask on the talk page instead of guessing.

<a id="parameters"></a>
## Unknown, unsupported or repeated parameter

**What it means:** the citation uses a parameter the template does not know (often a
spelling mistake or a translated name), an old parameter that is no longer supported, the
same information twice, a value that is not allowed, or text outside any parameter.
Some parameters are ignored in some templates (for example `|chapter=` in `{{cite web}}`).

**How to fix:**
1. Check the spelling of each `|name=` against the template's documentation.
2. Remove duplicates (for example `|author=` and `|last=` together) and empty unknown parameters.
3. Put any loose text inside the right parameter, after a `|name=`.

<a id="extra-text"></a>
## Extra words in a number field

**What it means:** `|pages=`, `|volume=`, `|issue=` or `|edition=` contains words the template
already adds, such as "p.", "pp.", "vol." or "edition".

**How to fix:**
1. Keep only the number, for example `|pages=12–15`, `|volume=3`, `|edition=2nd`.

<a id="translated-title"></a>
## Problem with a translated or original-script title

**What it means:** `|trans-title=` (a translation) is given without the original `|title=`, or
`|script-title=` is missing its language code.

**How to fix:**
1. Always give the original title in `|title=` when you add `|trans-title=`.
2. Start `|script-title=` with a language code, for example `|script-title=ar:...`.

<a id="formatting"></a>
## Formatting inside a citation

**What it means:** the citation contains markup it should not, such as `''italic''` or
`'''bold'''` quotes, invisible characters copied from another site, or a missing `|` between
two parameters.

**How to fix:**
1. Remove `''` and `'''` from the parameter: the template formats the text itself.
2. Retype the affected text by hand to remove invisible characters.
3. Check there is a `|` before every parameter name.

<a id="other-citation-error"></a>
## Other citation error

**What it means:** the citation has a problem this page does not describe yet.

**How to fix:**
1. Preview the page and read the red message next to the citation; its "help" link explains the error.
2. Ask on the village pump if you are not sure.

More detail (English): <https://en.wikipedia.org/wiki/Help:CS1_errors> and
<https://en.wikipedia.org/wiki/Help:Cite_errors>.
