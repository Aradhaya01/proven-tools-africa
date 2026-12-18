#!/usr/bin/env python3
"""B3: turn the reviewed candidates CSV into the two Edit Check wiki pages.

Usage:
    python3 make_editcheck_json.py candidates.csv --out-dir wiki/ [--demo-size 20]

Writes:
    MediaWiki-Editcheck-config.json
        -> paste into MediaWiki:Editcheck-config.json (imports the rule page)
    MediaWiki-Editcheck-config-textmatch-hausa-hooked.json
        -> paste into MediaWiki:Editcheck-config-textmatch-hausa-hooked.json

Rows with decision=keep are used. If NO row has been reviewed yet (every
decision is empty) a DEMO page is written from the top --demo-size rows, and
"DEMO" is put in the rule's title and message. The Edit Check schema has no
free "description" field for an imported rule (textMatchRuleInline has
additionalProperties: false), so the label lives in fields users would see:
a demo page published by mistake announces itself.

Fails closed (exit 1, nothing written) on: unknown decision values, a plain
word kept with two different hooked spellings, a hooked word that does not
de-hook to its plain word, or a reviewed CSV with no keep rows.

Only fields that exist in VisualEditor's editcheck-config.schema.json are
used (see schemas/SOURCE.md for the commit).
"""

import argparse
import csv
import json
import os
import sys
import unicodedata

IMPORT_PAGE = 'MediaWiki:Editcheck-config-textmatch-hausa-hooked.json'
RULE_ID = 'hausa-hooked-letters'
MAIN_FILE = 'MediaWiki-Editcheck-config.json'
RULE_FILE = 'MediaWiki-Editcheck-config-textmatch-hausa-hooked.json'
DEMO_SIZE = 20

TITLE = 'Hausa spelling: hooked letter'
MESSAGE = (
    'In Hausa this word is normally written with a hooked letter '
    '(ɓ, ɗ or ƙ). Check that the suggestion fits this sentence before '
    'replacing; names and quotations may be spelled differently.'
)
DEMO_TITLE_PREFIX = '[DEMO, not reviewed] '
DEMO_MESSAGE_PREFIX = (
    'DEMO LIST: generated automatically and NOT yet reviewed by a Hausa '
    'speaker. Do not publish on a live wiki. '
)

HOOKED_TO_PLAIN = str.maketrans({'ɓ': 'b', 'ɗ': 'd', 'ƙ': 'k', 'Ɓ': 'B', 'Ɗ': 'D', 'Ƙ': 'K'})


class InputError(Exception):
    pass


def _norm(word):
    return unicodedata.normalize('NFC', word.strip()).lower()


def read_rows(csv_path):
    with open(csv_path, encoding='utf-8', newline='') as fh:
        reader = csv.DictReader(fh)
        missing = {'plain', 'hooked', 'decision'} - set(reader.fieldnames or [])
        if missing:
            raise InputError('CSV is missing column(s): %s' % ', '.join(sorted(missing)))
        rows = []
        for line_no, row in enumerate(reader, start=2):
            decision = (row.get('decision') or '').strip().lower()
            if decision not in ('', 'keep', 'drop'):
                raise InputError(
                    'line %d: decision must be keep, drop or empty, got %r'
                    % (line_no, row.get('decision')))
            plain, hooked = _norm(row['plain']), _norm(row['hooked'])
            if not plain or hooked.translate(HOOKED_TO_PLAIN) != plain or plain == hooked:
                raise InputError(
                    'line %d: %r is not the de-hooked form of %r' % (line_no, plain, hooked))
            rows.append({'line': line_no, 'plain': plain, 'hooked': hooked, 'decision': decision})
    return rows


def choose(rows, demo_size):
    """Return (pairs, is_demo). pairs: list of (plain, hooked), de-duplicated."""
    reviewed = [r for r in rows if r['decision']]
    if reviewed:
        chosen = [r for r in rows if r['decision'] == 'keep']
        if not chosen:
            raise InputError('the CSV has been reviewed but no row is marked keep')
        is_demo = False
    else:
        chosen = rows[:demo_size]
        is_demo = True
    seen = {}
    for r in chosen:
        if r['plain'] in seen and seen[r['plain']] != r['hooked']:
            raise InputError('line %d: %r is kept with two spellings: %r and %r'
                             % (r['line'], r['plain'], seen[r['plain']], r['hooked']))
        seen[r['plain']] = r['hooked']
    if not seen:
        raise InputError('no rows to write')
    return sorted(seen.items()), is_demo


def build_pages(pairs, is_demo):
    main = {'textMatch': {'matchRules': {RULE_ID: {'import': IMPORT_PAGE}}}}
    rule = {
        'title': (DEMO_TITLE_PREFIX if is_demo else '') + TITLE,
        'message': (DEMO_MESSAGE_PREFIX if is_demo else '') + MESSAGE,
        'mode': 'replace',
        # Keys are lower case on purpose: matching is case-insensitive by
        # default and preserveCase (default when caseSensitive is unset) turns
        # "Kasar" into "Ƙasar" (TextMatchEditCheck.js, utils.js applyCase).
        'query': dict(pairs),
        'config': {
            # TextMatch rules default to showAsCheck: false (suggestion mode
            # only, a beta). true makes the card appear while typing.
            'showAsCheck': True,
            'ignoreQuotedContent': True,
        },
    }
    return main, rule


def dump_json(obj):
    return json.dumps(obj, ensure_ascii=False, indent='\t') + '\n'


def run(csv_path, out_dir, demo_size):
    pairs, is_demo = choose(read_rows(csv_path), demo_size)
    main, rule = build_pages(pairs, is_demo)
    os.makedirs(out_dir, exist_ok=True)
    for name, obj in ((MAIN_FILE, main), (RULE_FILE, rule)):
        path = os.path.join(out_dir, name)
        with open(path + '.tmp', 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(dump_json(obj))
        os.replace(path + '.tmp', path)
    return len(pairs), is_demo


def main(argv=None):
    parser = argparse.ArgumentParser(description='CSV -> Edit Check JSON pages')
    parser.add_argument('csv')
    parser.add_argument('--out-dir', required=True)
    parser.add_argument('--demo-size', type=int, default=DEMO_SIZE)
    args = parser.parse_args(argv)
    try:
        count, is_demo = run(args.csv, args.out_dir, args.demo_size)
    except (InputError, OSError, KeyError) as exc:
        print('ERROR: %s' % exc, file=sys.stderr)
        return 1
    print('wrote %d pair(s)%s to %s' % (count, ' (DEMO, not reviewed)' if is_demo else '', args.out_dir))
    return 0


if __name__ == '__main__':
    sys.exit(main())
