"""rockcycle - a Sphinx directive for Year 7-9 rocks and the rock cycle
(Victorian Curriculum, Earth and space sciences).

Modes:
    sandbox  Rock Cycle Sandbox: apply processes (weathering & erosion,
             deposition/compaction/cementation, heat & pressure, melting,
             cooling & crystallising) to a sample and trace its pathway.
             Tasks: explore, goal
    cooling  Magma Cooling Lab: cooling-rate slider (surface lava to deep
             magma chamber) with live crystal growth.
             Tasks: explore, goal
    rockid   Virtual Rock ID Lab: hand lens, layers, fossils, scratch tests,
             dilute acid and float tests on unknown samples.
             Tasks: type, name

Example:
    .. rockcycle:: From basalt to granite
        :mode: sandbox

        start: basalt
        target: granite

    .. rockcycle::
        :mode: cooling

        scenario: make-granite

    .. rockcycle:: Identify the rocks
        :mode: rockid
        :task: name

        samples: granite, basalt, sandstone, limestone, marble, slate
"""

import base64
import json
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

__version__ = "1.0"
logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

# ---------------------------------------------------------------------------
# Rocks: key -> (name, rock type, composition)
# The look, test results and descriptions of each rock live in rockcycle.js.
# ---------------------------------------------------------------------------

ROCKS = {
    # Igneous
    "granite": ("Granite", "igneous", "felsic"),
    "microgranite": ("Microgranite", "igneous", "felsic"),
    "rhyolite": ("Rhyolite", "igneous", "felsic"),
    "obsidian": ("Obsidian", "igneous", "felsic"),
    "pumice": ("Pumice", "igneous", "felsic"),
    "gabbro": ("Gabbro", "igneous", "mafic"),
    "dolerite": ("Dolerite", "igneous", "mafic"),
    "basalt": ("Basalt", "igneous", "mafic"),
    "scoria": ("Scoria", "igneous", "mafic"),
    # Sedimentary
    "sandstone": ("Sandstone", "sedimentary", "felsic"),
    "shale": ("Shale", "sedimentary", "felsic"),
    "conglomerate": ("Conglomerate", "sedimentary", "felsic"),
    "limestone": ("Limestone", "sedimentary", "felsic"),
    # Metamorphic
    "slate": ("Slate", "metamorphic", "felsic"),
    "schist": ("Schist", "metamorphic", "felsic"),
    "gneiss": ("Gneiss", "metamorphic", "felsic"),
    "marble": ("Marble", "metamorphic", "felsic"),
    "quartzite": ("Quartzite", "metamorphic", "felsic"),
}

ROCK_ALIASES = {
    "diabase": "dolerite",
    "mudstone": "shale",
    "claystone": "shale",
    "micro-granite": "microgranite",
    "volcanic-glass": "obsidian",
}

# Starting states in the sandbox that are not rocks
STATES = {"magma": "Magma", "sediment": "Sediment"}

# Rocks the cooling lab can make
COOLING_ROCKS = (
    "granite", "microgranite", "rhyolite", "obsidian", "pumice",
    "gabbro", "dolerite", "basalt", "scoria",
)

MAFIC_ROCKS = tuple(k for k, v in ROCKS.items() if v[2] == "mafic")

DEFAULT_SAMPLES = ("granite", "basalt", "sandstone", "limestone", "marble", "slate")

TESTS = ("lens", "layers", "fossils", "scratch", "acid", "float")
TEST_ALIASES = {
    "hand-lens": "lens", "magnifier": "lens", "magnify": "lens",
    "layer": "layers", "bands": "layers", "banding": "layers",
    "fossil": "fossils",
    "hardness": "scratch", "mohs": "scratch",
    "fizz": "acid", "hcl": "acid",
    "water": "float", "density": "float", "floats": "float",
}

# ---------------------------------------------------------------------------
# Built-in scenarios
# ---------------------------------------------------------------------------

BANK = {
    # ---- Sandbox ----
    "explore-granite": dict(
        mode="sandbox", title="Rock cycle sandbox",
        text="Start with a piece of granite. Apply geological processes to it and watch "
             "where it travels around the rock cycle. Try to turn it into all three types "
             "of rock.",
        start="granite",
    ),
    "granite-to-slate": dict(
        mode="sandbox", title="From granite to slate",
        text="A granite mountain is slowly worn away. Find a pathway that turns the granite "
             "into slate.",
        start="granite", target="slate",
    ),
    "limestone-to-marble": dict(
        mode="sandbox", title="From limestone to marble",
        text="Limestone is buried deep underground near a mountain range that is forming. "
             "Which process turns it into marble?",
        start="limestone", target="marble",
    ),
    "shale-to-gneiss": dict(
        mode="sandbox", title="From shale to gneiss",
        text="As shale is buried deeper and deeper, it meets more and more heat and "
             "pressure. Trace the metamorphic rocks it becomes on the way to gneiss.",
        start="shale", target="gneiss",
    ),
    "basalt-to-granite": dict(
        mode="sandbox", title="From basalt to granite",
        text="Basalt is a dark, mafic rock. Granite is a light, felsic rock. Melting basalt "
             "only makes mafic magma, so a more roundabout pathway is needed.",
        start="basalt", target="granite",
    ),
    "sandstone-to-pumice": dict(
        mode="sandbox", title="From sandstone to pumice",
        text="Find a pathway that turns a layer of sandstone into a piece of pumice that "
             "floats on water.",
        start="sandstone", target="pumice",
    ),
    "magma-to-sandstone": dict(
        mode="sandbox", title="From magma to sandstone",
        text="Start with a pool of magma. Find a pathway that ends with a layer of sandstone.",
        start="magma", start_comp="felsic", target="sandstone",
    ),
    # ---- Cooling lab ----
    "cooling-explore": dict(
        mode="cooling", title="Magma cooling lab",
        text="Move the slider to choose where the magma cools, then cool it. Keep a sample "
             "from each setting and compare their crystal sizes on the graph.",
    ),
    "make-granite": dict(
        mode="cooling", title="Make granite",
        text="Granite is a light-coloured igneous rock with crystals large enough to see "
             "easily. Choose the magma and the cooling setting that would make it.",
        target="granite",
    ),
    "make-basalt": dict(
        mode="cooling", title="Make basalt",
        text="Basalt is a dark igneous rock with crystals too small to see without a hand "
             "lens. Choose the magma and the cooling setting that would make it.",
        target="basalt",
    ),
    "make-obsidian": dict(
        mode="cooling", title="Make obsidian",
        text="Obsidian is natural volcanic glass. It has no crystals at all. Choose the "
             "cooling setting that would make it.",
        target="obsidian", composition="felsic",
    ),
    "make-pumice": dict(
        mode="cooling", title="Make pumice",
        text="Pumice is so full of gas holes that it floats on water. Choose the magma and "
             "the setting that would make it.",
        target="pumice",
    ),
    "make-gabbro": dict(
        mode="cooling", title="Make gabbro",
        text="Gabbro has the same minerals as basalt, but its crystals are large enough to "
             "see easily. Choose the magma and the cooling setting that would make it.",
        target="gabbro",
    ),
    # ---- Rock ID ----
    "mixed": dict(
        mode="rockid", title="Identify the rocks",
        text="Inspect and test each unknown sample, then classify it.",
        samples=list(DEFAULT_SAMPLES),
    ),
    "igneous-set": dict(
        mode="rockid", title="Igneous rocks",
        text="All of these samples are igneous. Use the hand lens, the float test and the "
             "colour to tell them apart.",
        samples=["granite", "basalt", "obsidian", "pumice", "gabbro", "rhyolite"],
    ),
    "sedimentary-set": dict(
        mode="rockid", title="Sedimentary rocks",
        text="All of these samples are sedimentary. Look at the grain size, layers and "
             "fossils, and test them with acid.",
        samples=["sandstone", "shale", "conglomerate", "limestone"],
    ),
    "metamorphic-set": dict(
        mode="rockid", title="Metamorphic rocks",
        text="All of these samples are metamorphic. Look for cleavage, foliation and "
             "banding, and use the scratch and acid tests.",
        samples=["slate", "schist", "gneiss", "marble", "quartzite"],
    ),
    "lookalikes": dict(
        mode="rockid", title="Lookalike pairs",
        text="Each sedimentary rock here has a metamorphic lookalike that formed from it. "
             "Use the tests to tell each pair apart.",
        samples=["limestone", "marble", "sandstone", "quartzite", "shale", "slate"],
    ),
}

MODES = ("sandbox", "cooling", "rockid")
MODE_ALIASES = {
    "cycle": "sandbox", "rock-cycle": "sandbox", "rockcycle": "sandbox",
    "cool": "cooling", "magma": "cooling", "crystals": "cooling", "crystal": "cooling",
    "id": "rockid", "rock-id": "rockid", "identify": "rockid", "identification": "rockid",
}
TASKS = ("explore", "goal", "type", "name")
TASK_ALIASES = {"target": "goal", "challenge": "goal", "classify": "type", "names": "name"}
MODE_TASKS = {
    "sandbox": ("explore", "goal"),
    "cooling": ("explore", "goal"),
    "rockid": ("type", "name"),
}


class RockCycleError(ValueError):
    pass


def _slug(text):
    return re.sub(r"[\s_]+", "-", text.strip().lower())


def rock_key(name, allow_states=False):
    k = _slug(name)
    k = ROCK_ALIASES.get(k, k)
    if k in ROCKS or (allow_states and k in STATES):
        return k
    choices = sorted(ROCKS) + (sorted(STATES) if allow_states else [])
    raise RockCycleError('unknown rock "%s" (choose from %s)' % (name.strip(), ", ".join(choices)))


def parse_start(text):
    """'granite', 'magma', 'felsic magma', 'magma (mafic)' -> (key, comp)."""
    words = re.findall(r"[a-zA-Z\-]+", text.lower())
    comp = None
    rest = []
    for w in words:
        if w in ("felsic", "mafic"):
            comp = w
        else:
            rest.append(w)
    key = rock_key(" ".join(rest), allow_states=True)
    if key in ROCKS:
        comp = ROCKS[key][2]
    elif key == "sediment":
        comp = "felsic"
    return key, comp or "felsic"


def parse_list(text, keyfn):
    out = []
    for w in re.split(r"[,;\n]+", text or ""):
        if w.strip():
            k = keyfn(w)
            if k not in out:
                out.append(k)
    return out


def test_key(name):
    k = _slug(name)
    k = TEST_ALIASES.get(k, k)
    if k not in TESTS:
        raise RockCycleError('unknown test "%s" (choose from %s)' % (name.strip(), ", ".join(TESTS)))
    return k


def choice(values, aliases=None):
    aliases = aliases or {}

    def convert(argument):
        v = _slug(argument or "")
        v = aliases.get(v, v)
        if v not in values:
            raise ValueError('"%s" unknown; choose from %s' % (argument, ", ".join(values)))
        return v

    return convert


def _num(text):
    try:
        return float(str(text).strip().replace(",", "."))
    except ValueError:
        return None


# ---------------------------------------------------------------------------
# Node
# ---------------------------------------------------------------------------

class rockcycle_node(nodes.General, nodes.Element):
    pass


def visit_rockcycle_html(self, node):
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-rc="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded)
    )


def depart_rockcycle_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# The directive
# ---------------------------------------------------------------------------

class RockCycleDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "title": directives.unchanged,
        "mode": choice(MODES, MODE_ALIASES),
        "task": choice(TASKS, TASK_ALIASES),
        "no-hints": directives.flag,
        "no-solution": directives.flag,
        "class": directives.class_option,
    }

    def _warn(self, message, *args, line=None):
        logger.warning(
            "rockcycle: " + message, *args,
            location=(self.env.docname, line) if line else self.get_location(),
        )

    def _load_bank(self, data, key):
        entry = BANK[key]
        data["mode"] = entry["mode"]
        data["title"] = entry["title"]
        data["text"] = entry.get("text", "")
        if "start" in entry:
            data["start"] = entry["start"]
            data["startComp"] = entry.get("start_comp") or (
                ROCKS[entry["start"]][2] if entry["start"] in ROCKS else "felsic"
            )
        if "target" in entry:
            data["target"] = entry["target"]
        if "composition" in entry:
            data["composition"] = entry["composition"]
        if "samples" in entry:
            data["samples"] = list(entry["samples"])

    def _read_content(self):
        data = {
            "mode": None, "title": "", "text": "", "goal": "",
            "start": None, "startComp": "felsic", "target": None,
            "composition": "choose", "gas": "choose", "rate": None,
            "samples": [], "tests": list(TESTS),
        }
        for offset, raw in enumerate(self.content):
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            lineno = self.content_offset + offset + 1
            rawkey, sep, value = line.partition(":")
            key = re.sub(r"\s+", "-", rawkey.strip().lower())
            value = value.strip()
            try:
                if not sep:
                    raise RockCycleError('cannot read line "%s" (expected key: value)' % line)
                if key == "scenario":
                    k = _slug(value)
                    if k not in BANK:
                        raise RockCycleError(
                            'unknown scenario "%s" (choose from %s)' % (value, ", ".join(BANK))
                        )
                    self._load_bank(data, k)
                elif key == "title":
                    data["title"] = value
                elif key in ("text", "intro", "description"):
                    data["text"] = value
                elif key == "goal":
                    data["goal"] = value
                elif key in ("start", "sample", "begin"):
                    data["start"], data["startComp"] = parse_start(value)
                elif key in ("target", "end", "make"):
                    data["target"] = rock_key(value)
                elif key in ("composition", "magma"):
                    v = _slug(value)
                    if v in ("light", "silica-rich", "granitic"):
                        v = "felsic"
                    elif v in ("dark", "silica-poor", "basaltic"):
                        v = "mafic"
                    if v not in ("felsic", "mafic", "choose"):
                        raise RockCycleError("composition: needs felsic, mafic or choose")
                    data["composition"] = v
                elif key in ("gas", "bubbles"):
                    v = _slug(value)
                    v = {"yes": "on", "true": "on", "no": "off", "false": "off",
                         "none": "off"}.get(v, v)
                    if v not in ("on", "off", "choose"):
                        raise RockCycleError("gas: needs on, off or choose")
                    data["gas"] = v
                elif key in ("rate", "slider", "start-rate"):
                    r = _num(value)
                    if r is None or not 0 <= r <= 100:
                        raise RockCycleError("rate: needs a number from 0 (fastest) to 100 (slowest)")
                    data["rate"] = r
                elif key in ("samples", "rocks"):
                    data["samples"] = parse_list(value, rock_key)
                elif key == "tests":
                    data["tests"] = parse_list(value, test_key)
                else:
                    raise RockCycleError('cannot read line "%s"' % line)
            except (RockCycleError, ValueError) as err:
                self._warn("%s - line ignored: %s", err, line, line=lineno)
        return data

    def run(self):
        data = self._read_content()
        mode = self.options.get("mode") or data["mode"]
        if not mode:
            if data["samples"]:
                mode = "rockid"
            elif data["start"]:
                mode = "sandbox"
            elif data["target"] in COOLING_ROCKS:
                mode = "cooling"
            else:
                mode = "sandbox"

        task = self.options.get("task")
        if task and task not in MODE_TASKS[mode]:
            self._warn(
                ':task: %s does not apply to %s mode (use %s) - using the default.',
                task, mode, " or ".join(MODE_TASKS[mode]),
            )
            task = None
        if not task:
            if mode == "rockid":
                task = "type"
            else:
                task = "goal" if data["target"] else "explore"

        title = (
            self.arguments[0]
            if self.arguments
            else self.options.get("title", "") or data["title"]
        ).strip()

        target = data["target"]
        if mode == "sandbox":
            if not data["start"]:
                data["start"], data["startComp"] = "granite", "felsic"
            if task == "goal":
                if not target:
                    self._warn("goal task needs a target: line (e.g. target: marble) - using explore.")
                    task = "explore"
                elif target == data["start"]:
                    self._warn("target: is the same as start: - using explore.")
                    task = "explore"
                    target = None
                elif target in MAFIC_ROCKS and data["startComp"] == "felsic":
                    self._warn(
                        "target %s is a mafic rock, which can only form from mafic magma; it "
                        "cannot be reached from %s. Start from %s or mafic magma.",
                        target, data["start"], ", ".join(MAFIC_ROCKS),
                    )
        elif mode == "cooling":
            if task == "goal":
                if not target:
                    self._warn("goal task needs a target: line (e.g. target: granite) - using explore.")
                    task = "explore"
                elif target not in COOLING_ROCKS:
                    self._warn(
                        "target %s is not an igneous rock the cooling lab can make (choose from %s) "
                        "- using explore.", target, ", ".join(COOLING_ROCKS),
                    )
                    task = "explore"
                    target = None
                else:
                    tcomp = ROCKS[target][2]
                    if data["composition"] not in ("choose", tcomp):
                        self._warn(
                            "target %s needs %s magma but composition: is %s.",
                            target, tcomp, data["composition"],
                        )
                    if target in ("pumice", "scoria") and data["gas"] == "off":
                        self._warn("target %s needs gas bubbles but gas: is off.", target)
        elif mode == "rockid":
            if not data["samples"]:
                data["samples"] = list(DEFAULT_SAMPLES)
            if len(data["samples"]) > 12:
                self._warn("more than 12 samples - only the first 12 are used.")
                data["samples"] = data["samples"][:12]
            if not data["tests"]:
                data["tests"] = list(TESTS)

        config = {
            "title": title,
            "mode": mode,
            "task": task,
            "text": data["text"],
            "goal": data["goal"],
            "start": data["start"],
            "startComp": data["startComp"],
            "target": target if task == "goal" else None,
            "composition": data["composition"],
            "gas": data["gas"],
            "rate": data["rate"],
            "samples": data["samples"],
            "tests": data["tests"],
            "hints": "no-hints" not in self.options,
            "noSolution": "no-solution" in self.options,
        }

        node = rockcycle_node()
        node["classes_html"] = ["rc-block"] + list(self.options.get("class", []))
        node["config"] = config

        fallback = nodes.container(classes=["rc-fallback"])
        label = {
            "sandbox": "Interactive rock cycle sandbox",
            "cooling": "Interactive magma cooling lab",
            "rockid": "Interactive rock identification lab",
        }[mode]
        fallback += nodes.paragraph(
            text=(title + ": " if title else "")
            + (data["text"] or label)
            + " (Requires JavaScript.)"
        )
        node += fallback

        self.add_name(node)
        self.state.document.settings.record_dependencies.add(__file__)
        return [node]


# ---------------------------------------------------------------------------
# Page assets (added only on pages that use .. rockcycle::)
# Sphinx (3.5+) restores its CSS/JS list after each page, so adding the files in
# html-page-context affects that page only, including in parallel builds.
# ---------------------------------------------------------------------------

_PAGE_MARKERS = ("rc-block",)
_PAGE_ASSETS = (
    ("css", "rockcycle.css", dict()),
    ("js", "rockcycle.js", dict(defer="defer")),
)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(m in body for m in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def setup(app):
    app.add_node(
        rockcycle_node,
        html=(visit_rockcycle_html, depart_rockcycle_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("rockcycle", RockCycleDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
