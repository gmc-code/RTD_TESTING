"""Lightweight consistency tests for the bodysystems Sphinx extension.

Run with:
    python test_bodysystems.py
"""

import re
import unittest
from pathlib import Path

try:
    from . import bodysystems as bs
except ImportError:
    import bodysystems as bs

HERE = Path(__file__).parent
JS_PATH = HERE / "_static" / "bodysystems.js"


def extract_js_object_keys(js_text, const_name):
    m = re.search(r"const " + const_name + r" = \{(.*?)\n  \};", js_text, re.S)
    assert m, "Could not locate const %s in bodysystems.js" % const_name
    return set(re.findall(r'^\s{4}"?([a-z0-9-]+)"?:\s*\{', m.group(1), re.M))


class BodySystemsTests(unittest.TestCase):
    def test_python_js_digestive_stage_parity(self):
        js_text = JS_PATH.read_text(encoding="utf-8")
        js_keys = extract_js_object_keys(js_text, "DIGESTIVE_STAGES")
        py_keys = set(bs.DIGESTIVE_STAGES)
        self.assertEqual(py_keys, js_keys)
        self.assertEqual(py_keys, set(bs.DIGESTIVE_STAGE_META.keys()))

    def test_python_js_substance_parity(self):
        js_text = JS_PATH.read_text(encoding="utf-8")
        js_keys = extract_js_object_keys(js_text, "SUBSTANCES")
        py_keys = set(bs.SUBSTANCES)
        self.assertEqual(py_keys, js_keys)

    def test_problems_valid(self):
        for key, p in bs.PROBLEMS.items():
            with self.subTest(problem=key):
                self.assertIn(p["category"], ("gas-exchange", "digestion", "systems"))
                self.assertTrue(p["prompt"])
                self.assertTrue(p["hint"])
                self.assertTrue(p["explanation"])
                opts = p["options"]
                self.assertGreaterEqual(len(opts), 3)
                correct_count = sum(1 for o in opts if o.get("correct"))
                self.assertEqual(correct_count, 1)

    def test_bank_scenarios_valid(self):
        for name, entry in bs.BANK.items():
            with self.subTest(scenario=name):
                self.assertIn(entry["mode"], bs.MODES)
                if "task" in entry:
                    self.assertIn(entry["task"], bs.TASKS)
                if "stage" in entry:
                    self.assertIn(entry["stage"], bs.DIGESTIVE_STAGES)
                if "substance" in entry:
                    self.assertIn(entry["substance"], bs.SUBSTANCES)
                if "activity" in entry:
                    self.assertGreaterEqual(entry["activity"], 0)
                    self.assertLessEqual(entry["activity"], 100)
                if "problems" in entry:
                    for pk in entry["problems"]:
                        self.assertIn(pk, bs.PROBLEMS)

    def test_stage_and_substance_aliases(self):
        self.assertEqual(bs.stage_key("esophagus"), "oesophagus")
        self.assertEqual(bs.stage_key("Small Intestine"), "small-intestine")
        self.assertEqual(bs.stage_key("colon"), "large-intestine")
        self.assertEqual(bs.substance_key("O2"), "oxygen")
        self.assertEqual(bs.substance_key("carbon dioxide"), "co2")
        self.assertEqual(bs.substance_key("urine"), "urea")

    def test_activity_parsing(self):
        self.assertEqual(bs._parse_activity("rest"), 0)
        self.assertEqual(bs._parse_activity("sprint"), 100)
        self.assertEqual(bs._parse_activity("75%"), 75)
        self.assertEqual(bs._parse_activity("120"), 100)
        self.assertEqual(bs._parse_activity("-5"), 0)


if __name__ == "__main__":
    unittest.main()
