"""Tests for make_editcheck_json.py (B3)."""

import contextlib
import io
import json
import os
import shutil
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import make_editcheck_json as mej  # noqa: E402

HEADER = 'plain,hooked,plain_count,hooked_count,ratio,example_1,example_2,example_3,decision,notes\n'


class EditcheckJsonTest(unittest.TestCase):

    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.csv = os.path.join(self.dir, 'c.csv')
        self.out = os.path.join(self.dir, 'wiki')

    def tearDown(self):
        shutil.rmtree(self.dir)

    def write_csv(self, rows):
        with open(self.csv, 'w', encoding='utf-8') as fh:
            fh.write(HEADER)
            for plain, hooked, decision in rows:
                fh.write('%s,%s,30,300,10.00,,,,%s,\n' % (plain, hooked, decision))

    def run_main(self, *extra):
        err = io.StringIO()
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(err):
            code = mej.main([self.csv, '--out-dir', self.out] + list(extra))
        return code, err.getvalue()

    def load(self, name):
        with open(os.path.join(self.out, name), encoding='utf-8') as fh:
            return json.load(fh)

    def test_only_keep_rows_are_included(self):
        self.write_csv([('kasar', 'ƙasar', 'keep'), ('daya', 'ɗaya', 'drop'),
                        ('karni', 'ƙarni', ''), ('bangare', 'ɓangare', 'Keep ')])
        self.assertEqual(self.run_main()[0], 0)
        rule = self.load(mej.RULE_FILE)
        self.assertEqual(rule['query'], {'bangare': 'ɓangare', 'kasar': 'ƙasar'})
        self.assertNotIn('DEMO', rule['title'])
        self.assertEqual(rule['mode'], 'replace')
        self.assertEqual(rule['config'], {'showAsCheck': True, 'ignoreQuotedContent': True})

    def test_main_page_imports_the_rule_page(self):
        self.write_csv([('kasar', 'ƙasar', 'keep')])
        self.run_main()
        main = self.load(mej.MAIN_FILE)
        self.assertEqual(main, {'textMatch': {'matchRules': {'hausa-hooked-letters': {
            'import': 'MediaWiki:Editcheck-config-textmatch-hausa-hooked.json'}}}})
        # the local file name mirrors the wiki title (':' -> '-')
        self.assertEqual(mej.IMPORT_PAGE.replace(':', '-'), mej.RULE_FILE)

    def test_duplicate_word_is_included_once(self):
        self.write_csv([('kasar', 'ƙasar', 'keep'), ('Kasar', 'Ƙasar', 'keep')])
        self.assertEqual(self.run_main()[0], 0)
        self.assertEqual(self.load(mej.RULE_FILE)['query'], {'kasar': 'ƙasar'})

    def test_conflicting_duplicate_fails(self):
        self.write_csv([('kada', 'ƙada', 'keep'), ('kada', 'kaɗa', 'keep')])
        code, err = self.run_main()
        self.assertEqual(code, 1)
        self.assertIn('two spellings', err)
        self.assertFalse(os.path.exists(self.out))

    def test_unreviewed_csv_gives_labelled_demo_of_top_rows(self):
        self.write_csv([('w' + str(i) + 'da', 'w' + str(i) + 'ɗa', '') for i in range(30)])
        self.assertEqual(self.run_main('--demo-size', '20')[0], 0)
        rule = self.load(mej.RULE_FILE)
        self.assertEqual(len(rule['query']), 20)
        self.assertIn('w0da', rule['query'])
        self.assertNotIn('w20da', rule['query'])
        self.assertTrue(rule['title'].startswith('[DEMO, not reviewed]'))
        self.assertIn('NOT yet reviewed', rule['message'])

    def test_reviewed_with_no_keep_fails(self):
        self.write_csv([('kasar', 'ƙasar', 'drop')])
        self.assertEqual(self.run_main()[0], 1)

    def test_bad_decision_value_fails(self):
        self.write_csv([('kasar', 'ƙasar', 'yes')])
        code, err = self.run_main()
        self.assertEqual(code, 1)
        self.assertIn('line 2', err)

    def test_hooked_must_dehook_to_plain(self):
        self.write_csv([('kasar', 'ƙasa', 'keep')])
        self.assertEqual(self.run_main()[0], 1)

    def test_output_is_deterministic(self):
        self.write_csv([('karni', 'ƙarni', 'keep'), ('kasar', 'ƙasar', 'keep')])
        self.run_main()
        with open(os.path.join(self.out, mej.RULE_FILE), 'rb') as fh:
            first = fh.read()
        self.run_main()
        with open(os.path.join(self.out, mej.RULE_FILE), 'rb') as fh:
            self.assertEqual(first, fh.read())


if __name__ == '__main__':
    unittest.main()
