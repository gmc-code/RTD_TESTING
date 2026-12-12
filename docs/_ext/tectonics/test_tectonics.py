"""Lightweight consistency tests for the tectonics Sphinx extension.

Run with:
    python test_tectonics.py
"""

import re
import unittest
from pathlib import Path

try:
    from . import tectonics as tc
except ImportError:
    import tectonics as tc

HERE = Path(__file__).parent
JS_PATH = HERE / "_static" / "tectonics.js"


def extract_js_boundary_keys(js_text):
    m = re.search(r"const BOUNDARIES = \{(.*?)\n  \};", js_text, re.S)
    assert m, "Could not locate const BOUNDARIES in tectonics.js"
    return set(re.findall(r'^\s{4}"([a-z-]+)":\s*\{', m.group(1), re.M))


class TectonicsTests(unittest.TestCase):
    def test_python_js_boundary_key_parity(self):
        js_text = JS_PATH.read_text(encoding="utf-8")
        js_keys = extract_js_boundary_keys(js_text)
        py_keys = set(tc.BOUNDARIES.keys())
        self.assertEqual(py_keys, js_keys)

    def test_cases_valid(self):
        for name, entry in tc.CASES.items():
            with self.subTest(case=name):
                self.assertIn(entry["boundary"], tc.BOUNDARIES)
                self.assertIn(entry["quakePattern"], tc.QUAKE_PATTERNS)
                self.assertIn(entry["volcanoes"], tc.VOLCANO_TYPES)
                self.assertTrue(entry["landform"])
                self.assertTrue(entry["explanation"])

    def test_bank_scenarios_valid(self):
        for name, entry in tc.BANK.items():
            with self.subTest(scenario=name):
                self.assertIn(entry["mode"], tc.MODES)
                if "task" in entry:
                    self.assertIn(entry["task"], tc.TASKS)
                if "boundary" in entry:
                    self.assertIn(entry["boundary"], tc.BOUNDARIES)
                if "boundaries" in entry:
                    for b in entry["boundaries"]:
                        self.assertIn(b, tc.BOUNDARIES)
                if "cases" in entry:
                    self.assertGreaterEqual(len(entry["cases"]), 1)
                    for c in entry["cases"]:
                        self.assertIn(c, tc.CASES)

    def test_aliases(self):
        self.assertEqual(tc.boundary_key("subduction"), "oceanic-continental")
        self.assertEqual(tc.boundary_key("fold-mountains"), "continental-continental")
        self.assertEqual(tc.boundary_key("mid-ocean-ridge"), "divergent")
        self.assertEqual(tc.boundary_key("strike-slip"), "transform")

    def test_nearest_speed(self):
        self.assertEqual(tc._nearest_speed(0.5), 0.5)
        self.assertEqual(tc._nearest_speed(1.2), 1.0)
        self.assertEqual(tc._nearest_speed(2.4), 2.0)
        self.assertEqual(tc._nearest_speed(3.8), 4.0)


if __name__ == "__main__":
    unittest.main()
