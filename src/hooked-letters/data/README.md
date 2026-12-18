# Hooked Letters data

| File | What it is |
|---|---|
| `candidates.csv` | Output of B1: proposed `plain → hooked` pairs, with counts and 3 example sentences each. **Status: needs Hausa speaker review.** |
| `REVIEW.md` | One-page guide for the Hausa reviewer (B2). |
| `TICKET-review-draft.md` | Phabricator ticket draft for the review. |

The wiki pages built from this CSV are in `wiki/` (B3) and are checked by
`pnpm validate-json` (B4).

## How to regenerate

```sh
# 1. Download (about 183 MiB) into data/dumps/ (gitignored)
D=20261201
curl -A 'survey-research-script/0.1' -o data/dumps/hawiki-$D-sha1sums.txt \
  https://dumps.wikimedia.org/hawiki/$D/hawiki-$D-sha1sums.txt
curl -A 'survey-research-script/0.1' -o data/dumps/hawiki-$D-pages-articles.xml.bz2 \
  https://dumps.wikimedia.org/hawiki/$D/hawiki-$D-pages-articles.xml.bz2

# 2. Candidates (checks the SHA-1 first; stops with exit 2 on mismatch)
python3 src/hooked-letters/generator/make_candidates.py \
  data/dumps/hawiki-$D-pages-articles.xml.bz2 \
  --sha1sums data/dumps/hawiki-$D-sha1sums.txt \
  --out src/hooked-letters/data/candidates.csv

# 3. Wiki pages (keep rows, or a DEMO set while nothing is reviewed), then validate
python3 src/hooked-letters/generator/make_editcheck_json.py \
  src/hooked-letters/data/candidates.csv --out-dir wiki/
pnpm validate-json
```

Re-running on a newer dump overwrites the CSV and loses review decisions:
copy the old `decision`/`notes` across, or add "both valid" words to
`generator/stoplist.txt` first.

## Rules used (B1)

A pair is kept only if **all** hold (constants at the top of `make_candidates.py`):

1. The hooked form is at least **5×** as common as the plain form.
2. The plain form appears at least **20** times.
3. The plain form is not in `generator/stoplist.txt` (real words in their own right, names, English).
4. No `y` pairs (`ƴ`, `ʼy`): Niger and Nigeria spell these differently, so v1 leaves them out.
5. Only one hooked spelling is common for that plain form (a second one at ≥10 % of the first makes it ambiguous).

Counting: namespace 0, redirects skipped, templates/refs/tables/file links/URLs
stripped roughly, NFC, apostrophes `' ’ ‘` folded to `ʼ`, words lower-cased.
Example sentences show the **plain** spelling in use (first 3 articles in dump order).

## Run record (2026-12-18)

| Item | Value |
|---|---|
| Dump | `hawiki-20261201-pages-articles.xml.bz2`, 191,843,884 bytes |
| SHA-1 | `86296f5b2ee021d3accb1c204db7770a99a69434`, matches `hawiki-20261201-sha1sums.txt` |
| Articles counted (ns 0, not redirects) | 126,325 |
| Word tokens | 61,099,075 |
| Distinct words (lower-cased) | 721,155 |
| Distinct words with ɓ/ɗ/ƙ | 7,093 |
| Dropped: plain form < 20 | 5,055 |
| Dropped: hooked < 5× plain | 1,688 |
| Dropped: stop list | 18 |
| Dropped: y-pairs | 19 |
| Dropped: ambiguous | 0 |
| **Pairs kept** | **114** |
| Runtime | 2 min 53 s wall, 114 MB peak memory (Python 3.14.10, one laptop core) |
| Output SHA-1 | `67a1c85c592b9e268156441877dc17e34b62a4a2` (a second full run gave the same SHA-1: byte-identical) |

### The headline pairs from the plan do NOT pass the 5× rule

Exact token counts from the same dump (lower-cased):

| plain | hooked | plain count | hooked count | ratio |
|---|---|---|---|---|
| kasar | ƙasar | 43,251 | 57,934 | 1.34 |
| daya | ɗaya | 37,642 | 81,718 | 2.17 |
| bangare | ɓangare | 7,968 | 18,380 | 2.31 |
| karni | ƙarni | 14,662 | 14,233 | 0.97 |
| dan | ɗan | 54,660 | 111,389 | 2.04 (also on the stop list) |
| kasa | ƙasa | 92,287 | 107,737 | 1.17 (also on the stop list) |
| kwallon | ƙwallon | 18,206 | 34,048 | 1.87 |
| dauki | ɗauki | 10,069 | 13,579 | 1.35 |
| kungiya | ƙungiya | 4,805 | 8,139 | 1.69 |
| dalibai | ɗalibai | 6,064 | 10,513 | 1.73 |
| kauye | ƙauye | 1,165 | 3,769 | 3.24 |
| bata | ɓata | 1,308 | 989 | 0.76 (also on the stop list) |

The plain spellings of the most common words are so widespread that the
counts alone cannot say they are errors (karni is even more common than
ƙarni). A Hausa speaker can still add such words by hand; the 5× rule is
there because nobody on the team speaks Hausa.

### Spot-check of the top 10 against live search (2026-12-18)

`list=search`, `srwhat=text`, namespace 0, `srinfo=totalhits`, sequential, 3 s
apart, User-Agent `survey-research-script/0.1`; four HTTP 429 replies were
retried after 30 s. Search counts **articles** matching a loose (stemmed)
query, the dump counts **word occurrences**, so only the direction is compared.

| plain | hooked | dump plain | dump hooked | search plain | search hooked | hooked wins in both? |
|---|---|---|---|---|---|---|
| kananan | ƙananan | 4,454 | 24,086 | 3,759 | 15,247 | yes |
| alaka | alaƙa | 1,933 | 23,013 | 1,538 | 14,895 | yes |
| kida | kiɗa | 1,708 | 11,435 | 2,417 | 6,379 | yes |
| hadu | haɗu | 1,512 | 9,912 | 1,390 | 8,055 | yes |
| bakar | baƙar | 1,459 | 7,970 | 930 | 4,019 | yes |
| hadari | haɗari | 1,408 | 8,692 | 1,121 | 5,099 | yes |
| kauyen | ƙauyen | 1,357 | 8,954 | 1,048 | 5,207 | yes |
| wakokin | waƙoƙin | 1,298 | 6,631 | 806 | 3,204 | yes |
| hadi | haɗi | 1,110 | 9,450 | 1,002 | 10,009 | yes |
| wakar | waƙar | 1,029 | 9,526 | 673 | 3,578 | yes |

All 10 point the same way in both sources. Search ratios are smaller (one
article can hold many occurrences, and search may match related forms), so the
dump stays the source of truth.

## The wiki pages in `wiki/` are a DEMO

No row has been reviewed yet, so `make_editcheck_json.py` wrote the **top 20
pairs** as a demo. The Edit Check schema has no free "description" field for
a rule page (`textMatchRuleInline` has `additionalProperties: false`), so the
demo label is in the rule's `title` ("[DEMO, not reviewed] …") and the start
of its `message`. If it were published by mistake, every card would say DEMO.
**Do not publish it.** After review, re-run step 3 and the label disappears.

Two schema facts the pages rely on (checked in VisualEditor master
`1ded2cb` and in the code hawiki runs today, MediaWiki 1.48.0-wmf.9):

- A TextMatch **rule** defaults to `showAsCheck: false` (suggestion mode only,
  a beta). The page sets `config.showAsCheck: true` so the card appears while
  editors type.
- Matching is case-insensitive and `preserveCase` is on by default, so keys
  are lower case only; "Kananan" would be offered "Ƙananan".
