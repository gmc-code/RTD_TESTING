"""Lightweight consistency tests for the thermal Sphinx extension.

Run with:
    python test_thermal.py
"""

import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).parent
EXT_ROOT = HERE.parent
if str(EXT_ROOT) not in sys.path:
    sys.path.insert(0, str(EXT_ROOT))

from thermal import thermal as th  # noqa: E402

JS_PATH = HERE / "_static" / "thermal.js"
CSS_PATH = HERE / "_static" / "thermal.css"


class ThermalTests(unittest.TestCase):
    def test_substances_ordered_and_valid(self):
        self.assertEqual(set(th.SUBSTANCE_ORDER), set(th.SUBSTANCES.keys()))
        for key, sub in th.SUBSTANCES.items():
            with self.subTest(substance=key):
                self.assertEqual(sub["key"], key)
                self.assertLess(sub["minTemp"], sub["mp"])
                self.assertLess(sub["mp"], sub["bp"])
                self.assertLess(sub["bp"], sub["maxTemp"])
                self.assertTrue(sub["name"])
                self.assertTrue(sub["formula"])

    def test_scenarios_valid(self):
        for name, sc in th.SCENARIOS.items():
            with self.subTest(scenario=name):
                self.assertIn(sc["mode"], th.MODES)
                if "task" in sc:
                    self.assertIn(sc["task"], th.TASKS)
                if "substance" in sc:
                    self.assertIn(sc["substance"], th.SUBSTANCES)
                if "substances" in sc:
                    for s in sc["substances"]:
                        self.assertIn(s, th.SUBSTANCES)
                if "mechanisms" in sc:
                    for m in sc["mechanisms"]:
                        self.assertIn(m, th.MECHANISMS)
                if "conductionPair" in sc:
                    self.assertIn(sc["conductionPair"], th.CONDUCTION_PAIRS)
                if "convectionPreset" in sc:
                    self.assertIn(sc["convectionPreset"], th.CONVECTION_PRESETS)
                if "radiationMode" in sc:
                    self.assertIn(sc["radiationMode"], th.RADIATION_MODES)

    def test_challenge_case_banks_valid(self):
        for key, c in th.PREDICT_CASES.items():
            with self.subTest(predict=key):
                self.assertIn(c["substance"], th.SUBSTANCES)
                self.assertIn(c["temp"], ("rising", "constant", "dropping"))
                self.assertIn(c["ke"], ("increasing", "constant", "decreasing"))
                self.assertIn(c["pe"], ("increasing", "constant", "decreasing"))
                self.assertTrue(c["explanation"])

        for key, c in th.DIAGNOSE_CASES.items():
            with self.subTest(diagnose=key):
                self.assertIn(c["mechanism"], th.MECHANISMS)
                self.assertEqual(len(c["distractors"]), 2)
                self.assertTrue(c["reason"])
                self.assertTrue(c["explanation"])

        for key, c in th.DESIGN_CASES.items():
            with self.subTest(design=key):
                self.assertIn(c["mode"], ("keep-hot", "heat-up"))
                self.assertEqual(len(c["slots"]), 3)
                for sl in c["slots"]:
                    vals = [o["value"] for o in sl["options"]]
                    self.assertIn(sl["best"], vals)

    def test_aliases(self):
        self.assertEqual(th._norm_substance("H2O"), "water")
        self.assertEqual(th._norm_substance("alcohol"), "ethanol")
        self.assertEqual(th._norm_substance("Fe"), "iron")
        self.assertEqual(th._norm_substance("paraffin"), "wax")
        self.assertEqual(th._norm_substance("Ga"), "gallium")
        self.assertEqual(th._norm_mechanism("ir"), "radiation")
        self.assertEqual(th._norm_mechanism("cond"), "conduction")
        self.assertEqual(th._norm_conduction_pair("copper-wood"), "metal-wood")
        self.assertEqual(th._norm_convection_preset("sea-breeze"), "seabreeze")
        self.assertEqual(th._norm_radiation_mode("emit"), "emission")

    def test_js_has_matching_pairs_presets_and_tasks(self):
        js_text = JS_PATH.read_text(encoding="utf-8")
        for pair in th.CONDUCTION_PAIRS:
            self.assertIn(f'"{pair}"', js_text)
        for preset in th.CONVECTION_PRESETS:
            self.assertRegex(js_text, rf"\b{re.escape(preset)}\s*:")
        for fn in (
            "buildPredictChallenge",
            "buildIdentifyChallenge",
            "buildLabelChallenge",
            "buildDiagnoseChallenge",
            "buildDesignChallenge",
        ):
            self.assertIn(f"function {fn}", js_text)
        self.assertTrue(CSS_PATH.exists())
        self.assertIn(".th-case-pill", CSS_PATH.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
