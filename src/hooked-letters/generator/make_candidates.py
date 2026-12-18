#!/usr/bin/env python3
"""B1: find plain-letter Hausa words that are really hooked-letter words.

Reads a hawiki ``pages-articles.xml.bz2`` dump (streamed, never fully in
memory), counts every word, and proposes ``plain -> hooked`` pairs such as
``kasar -> ƙasar`` for a Hausa speaker to review.

Python 3 standard library only. Runs offline.

Usage:
    python3 make_candidates.py DUMP.xml.bz2 --sha1sums SHA1SUMS.txt \
        --out candidates.csv [--stoplist stoplist.txt]

The dump's SHA-1 is checked against the published sha1sums file first; on a
mismatch (or if the file is not listed) the script stops with exit code 2 and
writes nothing.

Two passes over the dump:
  1. count every word (lower-cased);
  2. collect the first three example sentences for each kept plain word.
"""

import argparse
import bz2
import collections
import csv
import hashlib
import os
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET

# --- Thresholds (see docs/FEATURES-AND-CHECKLIST.md, B1) -------------------
RATIO_MIN = 5          # hooked must be at least 5x as common as plain
PLAIN_MIN = 20         # plain must appear at least 20 times to be worth a rule
# A second hooked spelling for the same plain word at least this share of the
# top one makes the pair ambiguous (e.g. plain "x" could be "ƙx" or "xɗ").
AMBIGUOUS_SHARE = 0.10
EXAMPLES_PER_PAIR = 3
EXAMPLE_MAX_CHARS = 200

HOOKED_TO_PLAIN = str.maketrans({
    'ɓ': 'b', 'ɗ': 'd', 'ƙ': 'k',
    'Ɓ': 'B', 'Ɗ': 'D', 'Ƙ': 'K',
})
HOOKED_CHARS = frozenset('ɓɗƙƁƊƘ')
MODIFIER_APOSTROPHE = 'ʼ'  # ʼ
APOSTROPHE_VARIANTS = str.maketrans({
    "'": MODIFIER_APOSTROPHE,
    '’': MODIFIER_APOSTROPHE,  # ’
    '‘': MODIFIER_APOSTROPHE,  # ‘
})

CSV_COLUMNS = [
    'plain', 'hooked', 'plain_count', 'hooked_count', 'ratio',
    'example_1', 'example_2', 'example_3', 'decision', 'notes',
]

# --- Rough wikitext stripping ----------------------------------------------
_COMMENT = re.compile(r'<!--.*?-->', re.S)
_DROP_TAGS = re.compile(
    r'<(ref|math|gallery|timeline|score|syntaxhighlight|source|pre|nowiki|'
    r'chem|graph|mapframe|templatedata)\b[^>]*?(/>|>.*?</\1\s*>)',
    re.S | re.I)
_TEMPLATE = re.compile(r'\{\{[^{}]*\}\}')
_TABLE = re.compile(r'\{\|[^{}]*?\|\}', re.S)
_LINK = re.compile(r'\[\[([^\[\]|]*)(?:\|([^\[\]]*))?\]\]')
_EXT_LINK = re.compile(r'\[(?:https?:)?//[^\s\]]+\s*([^\]]*)\]')
_URL = re.compile(r'(?:https?:)?//\S+|www\.\S+')
_FILENAME = re.compile(
    r'\S+\.(?:jpe?g|png|gif|svg|tiff?|webp|ogg|ogv|oga|webm|mp3|mp4|pdf|djvu)\b',
    re.I)
_TAG = re.compile(r'</?[a-zA-Z][^>]*>')
_BOLD_ITALIC = re.compile(r"'{2,}")
_ENTITY = {'&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"'}

# Letters ([^\W\d_]) plus common combining-mark blocks; ʼ is a letter (Lm).
_WORD = re.compile(
    r'(?:[^\W\d_]|[̀-ͯ᪰-᫿᷀-᷿⃐-⃿︠-︯])+')
_SENTENCE_SPLIT = re.compile(r'(?<=[.!?])\s+|\n+')


def _link_repl(match):
    target, label = match.group(1), match.group(2)
    if ':' in target:
        # File:, Fayil:, Image:, Category:, Rukuni:, interwiki... drop entirely.
        return ''
    return label if label is not None else target


def strip_markup(text):
    """Very rough wikitext -> plain text. Good enough for counting words."""
    text = _COMMENT.sub(' ', text)
    text = _DROP_TAGS.sub(' ', text)
    for _ in range(10):  # innermost templates first, nested up to 10 deep
        new = _TEMPLATE.sub(' ', text)
        if new == text:
            break
        text = new
    for _ in range(5):
        new = _TABLE.sub(' ', text)
        if new == text:
            break
        text = new
    for _ in range(5):  # innermost links first (captions can contain links)
        new = _LINK.sub(_link_repl, text)
        if new == text:
            break
        text = new
    text = _EXT_LINK.sub(r' \1 ', text)
    text = _URL.sub(' ', text)
    text = _FILENAME.sub(' ', text)
    text = _TAG.sub(' ', text)
    text = _BOLD_ITALIC.sub('', text)
    for entity, char in _ENTITY.items():
        text = text.replace(entity, char)
    return text


def normalise(text):
    """NFC, then fold apostrophe variants to ʼ (U+02BC)."""
    return unicodedata.normalize('NFC', text).translate(APOSTROPHE_VARIANTS)


def tokenise(text):
    """Yield words (runs of letters/marks). Trailing ʼ is dropped; a leading ʼ
    is kept only before y (Hausa ʼy), otherwise it is a quote mark."""
    for raw in _WORD.findall(text):
        word = raw.rstrip(MODIFIER_APOSTROPHE)
        if word.startswith(MODIFIER_APOSTROPHE) and word[1:2] not in ('y', 'Y'):
            word = word.lstrip(MODIFIER_APOSTROPHE)
        if word:
            yield word


def dehook(word):
    return word.translate(HOOKED_TO_PLAIN)


def has_hook(word):
    return not HOOKED_CHARS.isdisjoint(word)


def involves_y(word):
    w = word.lower()
    return 'ƴ' in w or (MODIFIER_APOSTROPHE + 'y') in w


# --- Dump reading ------------------------------------------------------------
def _local(tag):
    return tag.rsplit('}', 1)[-1]


def iter_articles(dump_path):
    """Yield (title, wikitext) for namespace-0, non-redirect pages.

    Memory is bounded: each <page> is cleared after use and detached from the
    root, so the tree never grows.
    """
    with bz2.open(dump_path, 'rb') as fh:
        context = ET.iterparse(fh, events=('start', 'end'))
        root = None
        for event, elem in context:
            if root is None and event == 'start':
                root = elem
                continue
            if event != 'end' or _local(elem.tag) != 'page':
                continue
            ns = title = text = None
            redirect = False
            for child in elem.iter():
                name = _local(child.tag)
                if name == 'ns':
                    ns = (child.text or '').strip()
                elif name == 'title':
                    title = child.text or ''
                elif name == 'redirect':
                    redirect = True
                elif name == 'text':
                    text = child.text or ''
            if ns == '0' and not redirect and text is not None:
                yield title, text
            elem.clear()
            if root is not None:
                root.clear()


def iter_clean_articles(dump_path):
    for title, text in iter_articles(dump_path):
        yield normalise(title), normalise(strip_markup(text))


# --- Checksum ----------------------------------------------------------------
class ChecksumError(Exception):
    pass


def sha1_of(path):
    digest = hashlib.sha1()
    with open(path, 'rb') as fh:
        for block in iter(lambda: fh.read(1 << 20), b''):
            digest.update(block)
    return digest.hexdigest()


def verify_checksum(dump_path, sha1sums_path):
    """Raise ChecksumError unless the dump's SHA-1 matches the published one."""
    name = os.path.basename(dump_path)
    expected = None
    with open(sha1sums_path, encoding='utf-8') as fh:
        for line in fh:
            parts = line.split()
            if len(parts) == 2 and parts[1].lstrip('*') == name:
                expected = parts[0].lower()
                break
    if expected is None:
        raise ChecksumError('%s is not listed in %s' % (name, sha1sums_path))
    actual = sha1_of(dump_path)
    if actual != expected:
        raise ChecksumError(
            'SHA-1 mismatch for %s: expected %s, got %s' % (name, expected, actual))
    return actual


# --- Stop list ---------------------------------------------------------------
def load_stoplist(path):
    words = set()
    if path is None:
        return words
    with open(path, encoding='utf-8') as fh:
        for line in fh:
            line = line.split('#', 1)[0].strip()
            if line:
                words.add(normalise(line).lower())
    return words


# --- Core --------------------------------------------------------------------
def count_words(articles):
    counts = collections.Counter()
    pages = 0
    for _title, text in articles:
        pages += 1
        counts.update(w.lower() for w in tokenise(text))
    return counts, pages


def select_pairs(counts, stoplist):
    """Return (pairs, stats). pairs: list of dicts sorted by plain_count desc,
    then plain. Every rule here is a reason a pair is *dropped*."""
    by_plain = collections.defaultdict(list)
    for word, n in counts.items():
        if has_hook(word):
            by_plain[dehook(word)].append((n, word))

    stats = collections.Counter({k: 0 for k in (
        'dropped_y', 'dropped_plain_rare', 'dropped_stoplist', 'dropped_ratio', 'dropped_ambiguous')})
    pairs = []
    for plain, hooked_forms in by_plain.items():
        hooked_forms.sort(key=lambda t: (-t[0], t[1]))
        hooked_count, hooked = hooked_forms[0]
        plain_count = counts.get(plain, 0)
        if involves_y(plain) or involves_y(hooked):
            stats['dropped_y'] += 1
            continue
        if plain_count < PLAIN_MIN:
            stats['dropped_plain_rare'] += 1
            continue
        if plain in stoplist:
            stats['dropped_stoplist'] += 1
            continue
        if hooked_count < RATIO_MIN * plain_count:
            stats['dropped_ratio'] += 1
            continue
        if len(hooked_forms) > 1 and hooked_forms[1][0] >= AMBIGUOUS_SHARE * hooked_count:
            stats['dropped_ambiguous'] += 1
            continue
        pairs.append({
            'plain': plain,
            'hooked': hooked,
            'plain_count': plain_count,
            'hooked_count': hooked_count,
        })
    pairs.sort(key=lambda p: (-p['plain_count'], p['plain']))
    stats['kept'] = len(pairs)
    stats['hooked_word_types'] = sum(len(v) for v in by_plain.values())
    return pairs, stats


def _shorten(sentence, word):
    sentence = ' '.join(sentence.split())
    if len(sentence) <= EXAMPLE_MAX_CHARS:
        return sentence
    idx = sentence.lower().find(word)
    start = max(0, idx - EXAMPLE_MAX_CHARS // 2)
    snippet = sentence[start:start + EXAMPLE_MAX_CHARS]
    return ('…' if start > 0 else '') + snippet + ('…' if start + EXAMPLE_MAX_CHARS < len(sentence) else '')


def collect_examples(articles, plains):
    """First EXAMPLES_PER_PAIR sentences (one per article, dump order) that use
    each plain word, formatted 'Title: sentence'."""
    examples = {p: [] for p in plains}
    open_words = set(plains)
    for title, text in articles:
        if not open_words:
            break
        found = set(w.lower() for w in tokenise(text)) & open_words
        if not found:
            continue
        sentences = _SENTENCE_SPLIT.split(text)
        for word in sorted(found):
            for sentence in sentences:
                if word in (w.lower() for w in tokenise(sentence)):
                    examples[word].append('%s: %s' % (title, _shorten(sentence, word)))
                    break
            if len(examples[word]) >= EXAMPLES_PER_PAIR:
                open_words.discard(word)
    return examples


def write_csv(pairs, examples, out):
    writer = csv.writer(out, lineterminator='\n')
    writer.writerow(CSV_COLUMNS)
    for p in pairs:
        ex = examples.get(p['plain'], []) + [''] * EXAMPLES_PER_PAIR
        writer.writerow([
            p['plain'], p['hooked'], p['plain_count'], p['hooked_count'],
            '%.2f' % (p['hooked_count'] / p['plain_count']),
            ex[0], ex[1], ex[2], '', '',
        ])


def run(dump_path, sha1sums_path, out_path, stoplist_path):
    verify_checksum(dump_path, sha1sums_path)
    stoplist = load_stoplist(stoplist_path)
    counts, pages = count_words(iter_clean_articles(dump_path))
    pairs, stats = select_pairs(counts, stoplist)
    examples = collect_examples(iter_clean_articles(dump_path), [p['plain'] for p in pairs])
    tmp = out_path + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='') as out:
        write_csv(pairs, examples, out)
    os.replace(tmp, out_path)  # never leave a half-written CSV behind
    stats['articles'] = pages
    stats['tokens'] = sum(counts.values())
    stats['word_types'] = len(counts)
    return stats


def default_stoplist():
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stoplist.txt')


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('dump', help='hawiki-YYYYMMDD-pages-articles.xml.bz2')
    parser.add_argument('--sha1sums', required=True, help='hawiki-YYYYMMDD-sha1sums.txt')
    parser.add_argument('--out', required=True, help='output CSV path')
    parser.add_argument('--stoplist', default=default_stoplist())
    args = parser.parse_args(argv)
    try:
        stats = run(args.dump, args.sha1sums, args.out, args.stoplist)
    except ChecksumError as exc:
        print('ERROR: %s' % exc, file=sys.stderr)
        return 2
    except (OSError, ET.ParseError, EOFError) as exc:
        print('ERROR: %s' % exc, file=sys.stderr)
        return 1
    for key in sorted(stats):
        print('%s=%d' % (key, stats[key]))
    return 0


if __name__ == '__main__':
    sys.exit(main())
