"""Lightweight consistency tests for the microscope Sphinx extension.

Run with:
    python test_microscope.py
"""

import re
import unittest
from pathlib import Path

try:
    from . import microscope as ms
except ImportError:
    import microscope as ms

HERE = Path(__file__).parent
JS_PATH = HERE / "_static" / "microscope.js"


def extract_js_specimen_keys(js_text):
    m = re.search(r"const SPECIMENS = \{(.*?)\n  \};", js_text, re.S)
    assert m, "Could not locate const SPECIMENS in microscope.js"
    return set(re.findall(r'^\s{4}"([a-z]+)":\s*\{', m.group(1), re.M))


class MicroscopeTests(unittest.TestCase):
    def test_python_js_specimen_key_parity(self):
        js_text = JS_PATH.read_text(encoding="utf-8")
        js_keys = extract_js_specimen_keys(js_text)
        py_keys = set(ms.SPECIMENS.keys())
        self.assertEqual(py_keys, js_keys)

    def test_specimens_valid(self):
        for key, sp in ms.SPECIMENS.items():
            with self.subTest(specimen=key):
                self.assertIn(sp["category"], ms.CELL_CATEGORIES)
                self.assertIn(sp["idealObjective"], ms.OBJECTIVES)
                self.assertGreaterEqual(sp["focusTarget"], 0)
                self.assertLessEqual(sp["focusTarget"], 100)
                self.assertGreaterEqual(sp["idealDiaphragm"], 1)
                self.assertLessEqual(sp["idealDiaphragm"], 5)
                self.assertTrue(sp["label"])
                self.assertTrue(sp["summary"])
                self.assertTrue(sp["hint"])

    def test_mag_problems_valid(self):
        for key, p in ms.MAG_PROBLEMS.items():
            with self.subTest(problem=key):
                self.assertIn(p["specimen"], ms.SPECIMENS)
                self.assertIn(p["eyepiece"], ms.ALLOWED_EYEPIECES)
                self.assertIn(p["objective"], ms.OBJECTIVES)
                if p["ask"] == "total":
                    self.assertEqual(p["answer"], p["eyepiece"] * p["objective"])
                elif p["ask"] == "objective":
                    self.assertEqual(p["answer"], p["objective"])
                    self.assertEqual(p["targetTotal"], p["eyepiece"] * p["objective"])
                elif p["ask"] == "eyepiece":
                    self.assertEqual(p["answer"], p["eyepiece"])
                    self.assertEqual(p["targetTotal"], p["eyepiece"] * p["objective"])

    def test_size_problems_valid(self):
        for key, p in ms.SIZE_PROBLEMS.items():
            with self.subTest(problem=key):
                self.assertIn(p["specimen"], ms.SPECIMENS)
                self.assertGreater(p["fovUm"], 0)
                self.assertLess(p["minUm"], p["expectedUm"])
                self.assertGreater(p["maxUm"], p["expectedUm"])
                self.assertAlmostEqual(p["fovUm"] / p["expectedCount"], p["expectedUm"], delta=2.0)

    def test_bank_scenarios_valid(self):
        for name, entry in ms.BANK.items():
            with self.subTest(scenario=name):
                self.assertIn(entry["mode"], ms.MODES)
                if "task" in entry:
                    self.assertIn(entry["task"], ms.TASKS)
                if "specimen" in entry:
                    self.assertIn(entry["specimen"], ms.SPECIMENS)
                if "specimens" in entry:
                    for s in entry["specimens"]:
                        self.assertIn(s, ms.SPECIMENS)
                if "slides" in entry:
                    for s in entry["slides"]:
                        self.assertIn(s, ms.SPECIMENS)
                if "magProblems" in entry:
                    for m in entry["magProblems"]:
                        self.assertIn(m, ms.MAG_PROBLEMS)
                if "sizeProblems" in entry:
                    for sz in entry["sizeProblems"]:
                        self.assertIn(sz, ms.SIZE_PROBLEMS)

    def test_specimen_aliases(self):
        self.assertEqual(ms.specimen_key("onion-epidermis"), "onion")
        self.assertEqual(ms.specimen_key("human cheek cell"), "cheek")
        self.assertEqual(ms.specimen_key("leaf palisade"), "palisade")
        self.assertEqual(ms.specimen_key("red blood cell"), "rbc")
        self.assertEqual(ms.specimen_key("root hair"), "roothair")
        self.assertEqual(ms.specimen_key("motor neuron"), "neuron")

    def test_mag_int_parsing(self):
        self.assertEqual(ms._parse_mag_int("40x", ms.OBJECTIVES, "objective"), 40)
        self.assertEqual(ms._parse_mag_int("10×", ms.OBJECTIVES, "objective"), 10)
        self.assertEqual(ms._parse_mag_int("15x", ms.ALLOWED_EYEPIECES, "eyepiece"), 15)


if __name__ == "__main__":
    unittest.main()
