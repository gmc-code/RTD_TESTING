"""Lightweight consistency tests for the rockcycle Sphinx extension.

Run with:
    python test_rockcycle.py
"""

import re
import unittest
from pathlib import Path

try:
    from . import rockcycle as rc
except ImportError:
    import rockcycle as rc

HERE = Path(__file__).parent
JS_PATH = HERE / "_static" / "rockcycle.js"


def extract_js_rock_keys(js_text):
    m = re.search(r"const ROCKS = \{(.*?)\n  \};", js_text, re.S)
    assert m, "Could not locate const ROCKS in rockcycle.js"
    return set(re.findall(r"^\s{4}([a-z]+):\s*\{", m.group(1), re.M))


class RockCycleTests(unittest.TestCase):
    def test_python_js_rock_key_parity(self):
        js_text = JS_PATH.read_text(encoding="utf-8")
        js_keys = extract_js_rock_keys(js_text)
        py_keys = set(rc.ROCKS.keys())
        self.assertEqual(py_keys, js_keys)

    def test_bank_scenarios_valid(self):
        for name, entry in rc.BANK.items():
            with self.subTest(scenario=name):
                self.assertIn(entry["mode"], rc.MODES)
                if "start" in entry:
                    self.assertTrue(
                        entry["start"] in rc.ROCKS or entry["start"] in rc.STATES,
                        f"Invalid start {entry['start']} in {name}",
                    )
                if "target" in entry:
                    self.assertIn(entry["target"], rc.ROCKS)
                    if entry["mode"] == "cooling":
                        self.assertIn(entry["target"], rc.COOLING_ROCKS)
                if "samples" in entry:
                    self.assertLessEqual(len(entry["samples"]), 12)
                    for s in entry["samples"]:
                        self.assertIn(s, rc.ROCKS)

    def test_sandbox_targets_reachable(self):
        # Melted crust gives felsic magma, so a mafic target (basalt, gabbro,
        # dolerite, scoria) can only be reached from a mafic start. Felsic
        # targets can be reached from anywhere (weather -> shale -> melt).
        for name, entry in rc.BANK.items():
            if entry["mode"] != "sandbox" or "target" not in entry:
                continue
            with self.subTest(scenario=name):
                start = entry["start"]
                comp = entry.get("start_comp") or (
                    rc.ROCKS[start][2] if start in rc.ROCKS else "felsic"
                )
                self.assertNotEqual(start, entry["target"])
                if entry["target"] in rc.MAFIC_ROCKS:
                    self.assertEqual(
                        comp, "mafic",
                        f"{name}: mafic target {entry['target']} cannot be reached from {start}",
                    )

    def test_parse_start_sediment_always_felsic(self):
        self.assertEqual(rc.parse_start("mafic sediment"), ("sediment", "felsic"))
        self.assertEqual(rc.parse_start("sediment"), ("sediment", "felsic"))
        self.assertEqual(rc.parse_start("mafic magma"), ("magma", "mafic"))
        self.assertEqual(rc.parse_start("basalt"), ("basalt", "mafic"))
        self.assertEqual(rc.parse_start("granite"), ("granite", "felsic"))

    def test_aliases(self):
        self.assertEqual(rc.rock_key("mudstone"), "shale")
        self.assertEqual(rc.rock_key("diabase"), "dolerite")
        self.assertEqual(rc.rock_key("volcanic-glass"), "obsidian")
        self.assertEqual(rc.test_key("hcl"), "acid")
        self.assertEqual(rc.test_key("mohs"), "scratch")


if __name__ == "__main__":
    unittest.main()
