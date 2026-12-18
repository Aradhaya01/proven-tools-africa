"""Tests for make_candidates.py (B1). Run:
python3 -m unittest discover -s src/hooked-letters/generator -p 'test_*.py'
"""

import bz2
import contextlib
import hashlib
import io
import os
import shutil
import sys
import tempfile
import unittest
from xml.sax.saxutils import escape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import make_candidates as mc  # noqa: E402


def page(title, ns, text, redirect=False):
    return (
        '  <page>\n'
        '    <title>%s</title>\n'
        '    <ns>%d</ns>\n'
        '    <id>1</id>\n'
        '%s'
        '    <revision>\n'
        '      <id>1</id>\n'
        '      <text bytes="1" xml:space="preserve">%s</text>\n'
        '    </revision>\n'
        '  </page>\n'
    ) % (escape(title), ns, '    <redirect title="Kano" />\n' if redirect else '', escape(text))


KANO = (
    'Kasar Kano babba ce.\n'
    # template, ref and file caption must not count; the link label counts once
    '{{Akwati|kasar=kasar}} <ref>kasar</ref> [[Fayil:kasar.jpg|thumb|kasar]] '
    '[[Kasar Hausa|kasar]] ta yi kyau.\n'
    + 'ƙasar ' * 100 + '\n'
    + 'ƙarni ' * 200 + '\n'
    + "'karni' na farko.\n"   # ASCII apostrophes are folded, then stripped
)
ZARIA = (
    'Zaria birni ne a kasar Najeriya.\n'
    + 'kasar ' * 17 + '\n'                         # kasar total = 2 + 1 + 17 = 20
    + 'Karni ' * 20 + '\n'                         # karni total = 1 + 20 = 21 (case folded)
    + 'ɗaya ' * 120 + 'daya ' * 30 + '\n'          # ratio 4 < 5 -> dropped
    + 'ɗan ' * 200 + 'dan ' * 25 + '\n'            # ratio 8, but on the stop list
    + 'ɓangare ' * 200 + 'bangare ' * 19 + '\n'    # plain 19 < 20 -> dropped
    + 'ƴaƙa ' * 100 + 'ƴaka ' * 20 + '\n'          # y-pair -> always excluded
)

FIXTURE_XML = (
    '<mediawiki xmlns="http://www.mediawiki.org/xml/export-0.11/" version="0.11" xml:lang="ha">\n'
    '  <siteinfo><sitename>Wikipedia</sitename></siteinfo>\n'
    + page('Kano', 0, KANO)
    + page('Zaria', 0, ZARIA)
    + page('Kasa', 0, 'kasar ' * 50, redirect=True)        # redirect: ignored
    + page('Tattaunawa:Kano', 1, 'kasar ' * 50)            # talk page: ignored
    + '</mediawiki>\n'
)

DUMP_NAME = 'hawiki-20990101-pages-articles.xml.bz2'

EXPECTED_CSV = (
    'plain,hooked,plain_count,hooked_count,ratio,example_1,example_2,example_3,decision,notes\n'
    'karni,ƙarni,21,200,9.52,Kano: ʼkarniʼ na farko.,Zaria: ' + ' '.join(['Karni'] * 20) + ',,,\n'
    'kasar,ƙasar,20,100,5.00,Kano: Kasar Kano babba ce.,Zaria: Zaria birni ne a kasar Najeriya.,,,\n'
)


class GeneratorTest(unittest.TestCase):

    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.dump = os.path.join(self.dir, DUMP_NAME)
        with bz2.open(self.dump, 'wb') as fh:
            fh.write(FIXTURE_XML.encode('utf-8'))
        with open(self.dump, 'rb') as fh:
            sha1 = hashlib.sha1(fh.read()).hexdigest()
        self.sha1sums = os.path.join(self.dir, 'sha1sums.txt')
        with open(self.sha1sums, 'w', encoding='utf-8') as fh:
            fh.write('0000000000000000000000000000000000000000  hawiki-20990101-stub-articles.xml.gz\n')
            fh.write('%s  %s\n' % (sha1, DUMP_NAME))
        self.stoplist = os.path.join(self.dir, 'stop.txt')
        with open(self.stoplist, 'w', encoding='utf-8') as fh:
            fh.write('# test stop list\ndan  # name\n')
        self.out = os.path.join(self.dir, 'out.csv')

    def tearDown(self):
        shutil.rmtree(self.dir)

    def run_main(self, *extra, stoplist=None):
        args = [self.dump, '--sha1sums', self.sha1sums, '--out', self.out,
                '--stoplist', stoplist or self.stoplist] + list(extra)
        stdout, stderr = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            code = mc.main(args)
        return code, stdout.getvalue(), stderr.getvalue()

    def read_out(self):
        with open(self.out, 'rb') as fh:
            return fh.read()

    def test_mini_dump_gives_exact_csv(self):
        code, stdout, _ = self.run_main()
        self.assertEqual(code, 0)
        self.assertEqual(self.read_out().decode('utf-8'), EXPECTED_CSV)
        self.assertIn('articles=2', stdout)  # redirect and talk page skipped

    def test_stoplist_word_is_never_proposed(self):
        self.run_main()
        self.assertNotIn('\ndan,', self.read_out().decode('utf-8'))
        # Control: with an empty stop list the same pair IS proposed, so the
        # absence above is caused by the stop list, not by something else.
        empty = os.path.join(self.dir, 'empty.txt')
        open(empty, 'w').close()
        self.run_main(stoplist=empty)
        self.assertIn('\ndan,ɗan,25,200,8.00,', self.read_out().decode('utf-8'))

    def test_pairs_below_threshold_are_dropped(self):
        self.run_main()
        csv_text = self.read_out().decode('utf-8')
        self.assertNotIn('daya', csv_text)      # ratio 4 < 5
        self.assertNotIn('bangare', csv_text)   # plain count 19 < 20
        self.assertNotIn('ƴaka', csv_text)      # y-pairs excluded in v1

    def test_output_is_byte_identical_across_runs(self):
        self.run_main()
        first = self.read_out()
        self.run_main()
        self.assertEqual(first, self.read_out())

    def test_checksum_mismatch_stops_with_error(self):
        with open(self.sha1sums, 'w', encoding='utf-8') as fh:
            fh.write('%s  %s\n' % ('f' * 40, DUMP_NAME))
        code, _, stderr = self.run_main()
        self.assertEqual(code, 2)
        self.assertIn('SHA-1 mismatch', stderr)
        self.assertFalse(os.path.exists(self.out))

    def test_dump_missing_from_checksum_file_stops(self):
        with open(self.sha1sums, 'w', encoding='utf-8') as fh:
            fh.write('%s  other-file.xml.bz2\n' % ('f' * 40))
        code, _, stderr = self.run_main()
        self.assertEqual(code, 2)
        self.assertIn('not listed', stderr)
        self.assertFalse(os.path.exists(self.out))


class HelperTest(unittest.TestCase):

    def test_dehook_covers_both_cases(self):
        self.assertEqual(mc.dehook('ɓɗƙƁƊƘ'), 'bdkBDK')

    def test_apostrophe_variants_fold_to_modifier_letter(self):
        self.assertEqual(mc.normalise("'’‘ʼ"), 'ʼʼʼʼ')

    def test_tokenise_keeps_y_apostrophe_and_drops_quotes(self):
        self.assertEqual(list(mc.tokenise('ʼyan ʼkasarʼ ƙasa2')), ['ʼyan', 'kasar', 'ƙasa'])

    def test_strip_markup(self):
        text = mc.strip_markup('a {{t|{{u|x}}}} [[B|c]] [[Rukuni:D]] [http://e.org f] http://g.org h')
        self.assertEqual(text.split(), ['a', 'c', 'f', 'h'])

    def test_ambiguous_hooked_forms_are_dropped(self):
        counts = {'kaɗa': 100, 'ƙada': 50, 'kada': 10}
        counts = {k: v * 10 for k, v in counts.items()}
        pairs, stats = mc.select_pairs(counts, set())
        self.assertEqual(pairs, [])
        self.assertEqual(stats['dropped_ambiguous'], 1)


if __name__ == '__main__':
    unittest.main()
