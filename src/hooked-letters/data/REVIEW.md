# How to review the hooked-letter word list (about 15 minutes)

Thank you for helping. You need to read Hausa. You do not need to be technical.

## What this list is

A computer counted every word in Hausa Wikipedia. Each row of
`candidates.csv` is a word that is often written **without** its hooked letter
(ɓ, ɗ, ƙ) when the hooked spelling is much more common, for example
`kasar` → `ƙasar`.

If you say **keep**, the visual editor will gently suggest the hooked spelling
when someone types the plain one. It never changes text by itself: the editor
always clicks **Replace** or **Dismiss**.

## What to do

1. Open `candidates.csv` in a spreadsheet (LibreOffice, Excel or Google
   Sheets). Choose **UTF-8** if asked, so ɓ ɗ ƙ show correctly.
2. For each row, read `plain`, `hooked` and the three example sentences
   (`example_1`–`example_3`). The examples show the **plain** spelling as it is
   used today.
3. In the `decision` column, type one word:
   - **keep**: the plain word is always a misspelling of the hooked word.
   - **drop**: the plain word can be correct (it is a different word, a name,
     a borrowed word, or a regional spelling), or you are not sure.
4. Use `notes` for anything useful, e.g. "both valid: kara = cornstalk",
   "name", "Niger spelling".
5. Save as **CSV (UTF-8)** with the same file name, and send it back.

## Rules of thumb

- **When in doubt, drop.** A missing suggestion costs nothing; a wrong one
  annoys editors.
- Ask: *"Could a careful Hausa writer ever mean the plain word here?"*
  If yes, **drop**.
- Names of people and places (e.g. *Dangote*) keep their official spelling:
  **drop**.
- Leave rows you have no time for empty. Only rows marked **keep** are used.
- Do not change the `plain` or `hooked` columns. If the hooked spelling itself
  is wrong, write the right one in `notes` and mark **drop**.

## What happens next

The team runs one command to turn the **keep** rows into the wiki page. A
Hausa Wikipedia administrator then publishes it after a discussion at the
village pump. Words you marked "both valid" are added to the stop list so they
are never proposed again.
