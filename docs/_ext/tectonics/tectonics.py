"""tectonics - a Sphinx directive for Year 7-8 plate tectonics
(Victorian Curriculum v2.0, Earth and space sciences).

Modes:
    explorer  Boundary Explorer: switch between divergent, oceanic-continental
              convergent, continental-continental convergent, and transform
              boundaries with a time/speed slider showing subduction, trenches,
              volcanic arcs, fold mountains, mid-ocean ridges, horizontal fault
              offsets, and earthquake depth patterns.
    diagnose  Predict & Diagnose:
              - task: diagnose (default) — given a mystery site's landform,
                earthquake depth profile, and volcanic clues, select the plate
                motion arrows and boundary type, then reveal the real-world
                location and cross-section.
              - task: predict — given plate motion arrows and boundary setup,
                predict the resulting landform, earthquake depth pattern, and
                volcanic activity.

Example:
    .. tectonics:: Plate Boundary Explorer
        :mode: explorer

        scenario: explorer-all

    .. tectonics:: Diagnose the Plate Boundaries
        :mode: diagnose

        scenario: diagnose-four

    .. tectonics:: Predict the Geological Activity
        :mode: diagnose
        :task: predict

        scenario: predict-all
"""

import base64
import json
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

__version__ = "1.1"
logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

# ---------------------------------------------------------------------------
# Boundaries & motion arrow types
# Visual geometry, descriptions and animations live in tectonics.js.
# ---------------------------------------------------------------------------

BOUNDARIES = {
    "divergent": ("Divergent", "apart"),
    "oceanic-continental": ("Convergent (oceanic–continental)", "together"),
    "continental-continental": ("Convergent (continental–continental)", "together"),
    "transform": ("Transform", "sliding"),
}

BOUNDARY_ORDER = (
    "divergent",
    "oceanic-continental",
    "continental-continental",
    "transform",
)

BOUNDARY_ALIASES = {
    "div": "divergent",
    "spreading": "divergent",
    "rift": "divergent",
    "mid-ocean-ridge": "divergent",
    "oceanic-continental-convergent": "oceanic-continental",
    "convergent-oceanic-continental": "oceanic-continental",
    "subduction": "oceanic-continental",
    "oc": "oceanic-continental",
    "o-c": "oceanic-continental",
    "continental-continental-convergent": "continental-continental",
    "convergent-continental-continental": "continental-continental",
    "collision": "continental-continental",
    "fold-mountains": "continental-continental",
    "cc": "continental-continental",
    "c-c": "continental-continental",
    "trans": "transform",
    "strike-slip": "transform",
    "conservative": "transform",
    "sliding": "transform",
}

QUAKE_PATTERNS = ("shallow", "shallow-intermediate", "shallow-to-deep")
QUAKE_ALIASES = {
    "shallow-only": "shallow",
    "benioff": "shallow-to-deep",
    "wadati-benioff": "shallow-to-deep",
    "deep": "shallow-to-deep",
    "all": "shallow-to-deep",
    "shallow-and-intermediate": "shallow-intermediate",
}

VOLCANO_TYPES = ("none", "fissure", "explosive")
VOLCANO_ALIASES = {
    "no": "none",
    "rare": "none",
    "effusive": "fissure",
    "gentle": "fissure",
    "ridge": "fissure",
    "arc": "explosive",
    "volcanic-arc": "explosive",
    "stratovolcano": "explosive",
}

ALLOWED_SPEEDS = (0.5, 1.0, 2.0, 4.0)

# ---------------------------------------------------------------------------
# Built-in Diagnose Cases (key -> metadata; real-world location revealed on solve)
# ---------------------------------------------------------------------------

CASES = {
    "mid-atlantic": dict(
        label="Mid-Atlantic Ridge",
        boundary="divergent",
        quakePattern="shallow",
        volcanoes="fissure",
        landform="A long underwater mountain chain runs down the middle of the ocean floor with a central rift valley. Seafloor rock gets steadily older moving away from the ridge on both sides.",
        quakeText="Frequent shallow earthquakes (< 70 km) clustered along the central ridge.",
        volcanoText="Gentle basaltic lava eruptions welling up along the rift fissure to form new oceanic crust.",
        hint="New crust is being made as two plates pull away from each other.",
        explanation="At a divergent boundary, plates move apart and rising mantle rock melts to form new oceanic crust at a mid-ocean ridge, producing shallow earthquakes and fissure volcanism.",
    ),
    "andes": dict(
        label="Andes & Peru–Chile Trench",
        boundary="oceanic-continental",
        quakePattern="shallow-to-deep",
        volcanoes="explosive",
        landform="A deep ocean trench sits just off the western coast of a continent, parallel to a high chain of explosive volcanoes inland.",
        quakeText="Earthquakes start shallow near the trench and get progressively deeper (down to > 400 km) further inland.",
        volcanoText="Explosive volcanic arc inland from the trench, fed by magma rising above a sinking plate.",
        hint="Notice the trench and earthquakes getting deeper inland — that diagonal pattern traces a subducting plate.",
        explanation="At an oceanic–continental convergent boundary, the denser oceanic plate subducts beneath the continental plate, forming a deep trench, a sloping Wadati–Benioff zone of shallow-to-deep earthquakes, and a volcanic arc.",
    ),
    "himalayas": dict(
        label="Himalayan Mountain Range",
        boundary="continental-continental",
        quakePattern="shallow-intermediate",
        volcanoes="none",
        landform="Towering fold mountains with crumpled rock layers and ancient marine limestone fossils lifted kilometres above sea level. The crust here is nearly twice as thick as normal.",
        quakeText="Powerful shallow to intermediate earthquakes spread across a wide mountain belt; no very deep subduction zone.",
        volcanoText="No active volcanic arc.",
        hint="Two plates are colliding, but neither plate is dense enough to sink into the mantle, so there is no volcanic arc.",
        explanation="At a continental–continental convergent boundary, two buoyant continental plates collide and crumple upwards into fold mountains, generating strong shallow-to-intermediate earthquakes without volcanic arcs.",
    ),
    "san-andreas": dict(
        label="San Andreas Fault",
        boundary="transform",
        quakePattern="shallow",
        volcanoes="none",
        landform="A long, straight fault valley cuts across the landscape. Streams, ridges, and fences crossing the fault have been shifted sideways by metres to kilometres.",
        quakeText="Frequent, sometimes destructive shallow earthquakes (< 30 km) along the fault line.",
        volcanoText="No volcanoes and no ocean trench.",
        hint="Features are shifted horizontally sideways, with shallow earthquakes and no volcanism.",
        explanation="At a transform boundary, plates slide horizontally past each other. Friction locks the fault until stress releases in shallow earthquakes, offsetting surface features without creating volcanoes or trenches.",
    ),
    "alpine-fault": dict(
        label="Alpine Fault (New Zealand)",
        boundary="transform",
        quakePattern="shallow",
        volcanoes="none",
        landform="Matching rock bands on opposite sides of a major fault line on an island have been displaced horizontally by roughly 480 km.",
        quakeText="Major shallow earthquakes occur along the fault line whenever locked rock suddenly slips.",
        volcanoText="No volcanic arc along this section of the boundary.",
        hint="Look at the huge sideways (horizontal) offset of matching rocks and the shallow earthquakes.",
        explanation="The Alpine Fault is mainly a transform boundary where the Pacific and Australian plates grind past one another sideways, producing shallow earthquakes and dramatic horizontal displacement.",
    ),
    "japan-trench": dict(
        label="Japan Trench (Pacific Ring of Fire)",
        boundary="oceanic-continental",
        quakePattern="shallow-to-deep",
        volcanoes="explosive",
        landform="An 8 km-deep ocean trench runs parallel to a chain of active stratovolcanoes on the overriding plate.",
        quakeText="Shallow megathrust earthquakes near the trench, with intermediate and deep quakes (300–600 km) sloping down beneath the volcanic chain.",
        volcanoText="Frequent explosive eruptions along a volcanic arc.",
        hint="Deep trench + sloping line of shallow-to-deep earthquakes + explosive volcanoes is the signature of subduction.",
        explanation="Subduction of a dense oceanic plate beneath a less dense plate creates a deep ocean trench, a Wadati–Benioff zone of deepening earthquakes, and a parallel volcanic arc.",
    ),
    "east-african-rift": dict(
        label="East African Rift Valley",
        boundary="divergent",
        quakePattern="shallow",
        volcanoes="fissure",
        landform="A wide, flat-floored rift valley bounded by steep fault cliffs is slowly splitting a continent apart, forming long narrow lakes.",
        quakeText="Shallow earthquakes (< 40 km) along normal faults as the crust stretches and thins.",
        volcanoText="Active fissure eruptions and lava lakes along the valley floor.",
        hint="The crust is stretching, thinning, and splitting apart — an early stage of a new ocean basin.",
        explanation="A continental rift is a divergent boundary where a plate pulls apart, causing shallow earthquakes, rift valleys, and fissure volcanism as magma rises into the thinning crust.",
    ),
    "iceland": dict(
        label="Iceland Rift Zone",
        boundary="divergent",
        quakePattern="shallow",
        volcanoes="fissure",
        landform="Fresh black basalt lava flows pour out of long cracks running across a volcanic island as the two halves move apart by about 2.5 cm each year.",
        quakeText="Swarms of shallow earthquakes along the central rift zone.",
        volcanoText="Frequent effusive fissure eruptions building new basaltic crust.",
        hint="Two plates are moving apart at 2.5 cm per year and magma is filling the gap with fresh basalt.",
        explanation="Iceland sits directly on a divergent boundary (the Mid-Atlantic Ridge), where plates pull apart and rising magma erupts along fissures with shallow earthquakes.",
    ),
}

DEFAULT_DIAGNOSE_CASES = ("mid-atlantic", "andes", "himalayas", "san-andreas")

# ---------------------------------------------------------------------------
# Built-in scenarios
# ---------------------------------------------------------------------------

BANK = {
    # ---- Explorer ----
    "explorer-all": dict(
        mode="explorer",
        title="Plate boundary explorer",
        text="Switch between the four plate boundary types and scrub or play time over 20 million years. "
             "Click the numbered feature pins on the diagram to inspect what is happening.",
        boundary="oceanic-continental",
        boundaries=list(BOUNDARY_ORDER),
    ),
    "subduction-focus": dict(
        mode="explorer",
        title="Oceanic–continental subduction",
        text="Play the simulation over 20 million years. Watch the denser oceanic plate subduct beneath the "
             "continental plate, forming a trench, volcanic arc, and deepening earthquakes.",
        boundary="oceanic-continental",
        boundaries=["oceanic-continental"],
    ),
    "collision-focus": dict(
        mode="explorer",
        title="Continental collision & fold mountains",
        text="Watch two buoyant continental plates collide over millions of years. Notice how the crust "
             "crumples and thickens into fold mountains without forming a volcanic arc.",
        boundary="continental-continental",
        boundaries=["continental-continental"],
    ),
    "divergent-focus": dict(
        mode="explorer",
        title="Seafloor spreading at a divergent boundary",
        text="Watch two plates pull apart as rising magma creates new oceanic crust and pushes older rock "
             "outwards from the mid-ocean ridge.",
        boundary="divergent",
        boundaries=["divergent"],
    ),
    "transform-focus": dict(
        mode="explorer",
        title="Transform fault motion",
        text="Watch two plates slide horizontally past each other. Notice how rivers and ridges are offset "
             "sideways and how shallow earthquakes occur along the locked fault.",
        boundary="transform",
        boundaries=["transform"],
    ),
    # ---- Diagnose ----
    "diagnose-four": dict(
        mode="diagnose",
        task="diagnose",
        title="Diagnose: four mystery plate boundaries",
        text="Examine the landform, volcanic activity, and earthquake depth profile at each mystery site. "
             "Choose the matching plate motion arrows and boundary type to reveal the real-world location.",
        cases=["mid-atlantic", "andes", "himalayas", "san-andreas"],
    ),
    "diagnose-earthquakes": dict(
        mode="diagnose",
        task="diagnose",
        title="Earthquake & volcano detectives",
        text="Use the earthquake depth profile and volcanic clues to diagnose the plate motion and boundary "
             "type at each mystery site.",
        cases=["japan-trench", "alpine-fault", "iceland", "himalayas"],
    ),
    "diagnose-landforms": dict(
        mode="diagnose",
        task="diagnose",
        title="Landform detectives",
        text="Match each major landform and geological pattern to its plate motion arrows and boundary type.",
        cases=["east-african-rift", "andes", "himalayas", "san-andreas"],
    ),
    # ---- Predict ----
    "predict-all": dict(
        mode="diagnose",
        task="predict",
        title="Predict the landforms & geological activity",
        text="Look at the plate types and motion arrows for each boundary. Predict the main landform, "
             "earthquake depth pattern, and volcanic activity it will produce.",
        boundaries=list(BOUNDARY_ORDER),
    ),
    "predict-convergent": dict(
        mode="diagnose",
        task="predict",
        title="Predict: two types of convergent boundary",
        text="Both boundaries involve plates moving together, yet they produce very different landforms "
             "and hazards. Predict what happens at each one.",
        boundaries=["oceanic-continental", "continental-continental"],
    ),
}

MODES = ("explorer", "diagnose")
MODE_ALIASES = {
    "explore": "explorer",
    "boundary": "explorer",
    "boundaries": "explorer",
    "sandbox": "explorer",
    "predict": "diagnose",
    "predict-diagnose": "diagnose",
    "quiz": "diagnose",
    "challenge": "diagnose",
}

TASKS = ("diagnose", "predict")
TASK_ALIASES = {
    "identify": "diagnose",
    "detective": "diagnose",
    "forecast": "predict",
}


class TectonicsError(ValueError):
    pass


def _slug(text):
    return re.sub(r"[\s_]+", "-", text.strip().lower())


def boundary_key(name):
    k = _slug(name)
    k = BOUNDARY_ALIASES.get(k, k)
    if k not in BOUNDARIES:
        raise TectonicsError(
            'unknown boundary "%s" (choose from %s)'
            % (name.strip(), ", ".join(BOUNDARY_ORDER))
        )
    return k


def case_key(name):
    k = _slug(name)
    if k not in CASES:
        raise TectonicsError(
            'unknown case "%s" (choose from %s)'
            % (name.strip(), ", ".join(sorted(CASES)))
        )
    return k


def parse_list(text, keyfn):
    out = []
    for item in re.split(r"[,;\n]+", text or ""):
        if item.strip():
            k = keyfn(item)
            if k not in out:
                out.append(k)
    return out


def choice(values, aliases=None):
    aliases = aliases or {}

    def convert(argument):
        v = _slug(argument or "")
        v = aliases.get(v, v)
        if v not in values:
            raise ValueError(
                '"%s" unknown; choose from %s' % (argument, ", ".join(values))
            )
        return v

    return convert


def _bool_flag(value, field_name):
    v = _slug(value)
    if v in ("on", "yes", "true", "1", "show"):
        return True
    if v in ("off", "no", "false", "0", "hide"):
        return False
    raise TectonicsError("%s: needs on or off" % field_name)


def _num(text):
    try:
        return float(str(text).strip().replace(",", "."))
    except ValueError:
        return None


def _nearest_speed(val):
    return min(ALLOWED_SPEEDS, key=lambda s: abs(s - val))


# ---------------------------------------------------------------------------
# Node
# ---------------------------------------------------------------------------

class tectonics_node(nodes.General, nodes.Element):
    pass


def visit_tectonics_html(self, node):
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-tc="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded)
    )


def depart_tectonics_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# The directive
# ---------------------------------------------------------------------------

class TectonicsDirective(SphinxDirective):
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
        "shuffle": directives.flag,
        "show-location": directives.flag,
        "class": directives.class_option,
    }

    def _warn(self, message, *args, line=None):
        logger.warning(
            "tectonics: " + message,
            *args,
            location=(self.env.docname, line) if line else self.get_location(),
        )

    def _load_bank(self, data, key):
        entry = BANK[key]
        data["mode"] = entry["mode"]
        if "task" in entry:
            data["task"] = entry["task"]
        data["title"] = entry["title"]
        data["text"] = entry.get("text", "")
        if "boundary" in entry:
            data["boundary"] = entry["boundary"]
        if "boundaries" in entry:
            data["boundaries"] = list(entry["boundaries"])
        if "cases" in entry:
            data["cases"] = list(entry["cases"])

    def _read_content(self):
        data = {
            "mode": None,
            "task": None,
            "title": "",
            "text": "",
            "goal": "",
            "boundary": None,
            "boundaries": [],
            "time": 8.0,
            "speed": 1.0,
            "showLabels": True,
            "showQuakes": True,
            "showConvection": True,
            "cases": [],
            # Optional custom single diagnose case fields
            "customLabel": "",
            "customClue": "",
            "customQuakePattern": None,
            "customQuakeText": "",
            "customVolcanoes": None,
            "customVolcanoText": "",
            "customHint": "",
            "customExplanation": "",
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
                    raise TectonicsError(
                        'cannot read line "%s" (expected key: value)' % line
                    )
                if key == "scenario":
                    k = _slug(value)
                    if k not in BANK:
                        raise TectonicsError(
                            'unknown scenario "%s" (choose from %s)'
                            % (value, ", ".join(BANK))
                        )
                    self._load_bank(data, k)
                elif key == "title":
                    data["title"] = value
                elif key in ("text", "intro", "description"):
                    data["text"] = value
                elif key == "goal":
                    data["goal"] = value
                elif key in ("boundary", "answer"):
                    data["boundary"] = boundary_key(value)
                elif key == "boundaries":
                    data["boundaries"] = parse_list(value, boundary_key)
                elif key == "time":
                    t = _num(value)
                    if t is None or not 0 <= t <= 20:
                        raise TectonicsError("time: needs a number from 0 to 20 (Ma)")
                    data["time"] = t
                elif key == "speed":
                    s = _num(value)
                    if s is None or not 0.5 <= s <= 4:
                        raise TectonicsError("speed: choose from 0.5, 1, 2 or 4")
                    data["speed"] = _nearest_speed(s)
                elif key == "labels":
                    data["showLabels"] = _bool_flag(value, "labels")
                elif key == "convection":
                    data["showConvection"] = _bool_flag(value, "convection")
                elif key == "earthquakes":
                    v = _slug(value)
                    if v in ("on", "off", "yes", "no", "true", "false", "1", "0", "show", "hide"):
                        data["showQuakes"] = _bool_flag(value, "earthquakes")
                    else:
                        q = QUAKE_ALIASES.get(v, v)
                        if q in QUAKE_PATTERNS:
                            data["customQuakePattern"] = q
                        else:
                            data["customQuakeText"] = value
                elif key == "quake-pattern":
                    v = QUAKE_ALIASES.get(_slug(value), _slug(value))
                    if v not in QUAKE_PATTERNS:
                        raise TectonicsError(
                            "quake-pattern: choose from %s" % ", ".join(QUAKE_PATTERNS)
                        )
                    data["customQuakePattern"] = v
                elif key == "volcanoes":
                    v = VOLCANO_ALIASES.get(_slug(value), _slug(value))
                    if v in VOLCANO_TYPES:
                        data["customVolcanoes"] = v
                    else:
                        data["customVolcanoText"] = value
                elif key == "cases":
                    data["cases"] = parse_list(value, case_key)
                elif key in ("clue", "landform", "evidence"):
                    data["customClue"] = value
                elif key in ("location", "region", "site"):
                    data["customLabel"] = value
                elif key == "hint":
                    data["customHint"] = value
                elif key == "explanation":
                    data["customExplanation"] = value
                else:
                    raise TectonicsError('cannot read line "%s"' % line)
            except (TectonicsError, ValueError) as err:
                self._warn("%s - line ignored: %s", err, line, line=lineno)
        return data

    def _build_diagnose_cases(self, data):
        built = []
        for k in data["cases"]:
            c = dict(CASES[k])
            c["id"] = k
            c["motion"] = BOUNDARIES[c["boundary"]][1]
            built.append(c)

        # If author wrote a custom single case (clue: + boundary:)
        if data["customClue"]:
            if not data["boundary"]:
                self._warn("custom diagnose case needs a boundary: line (e.g. boundary: divergent).")
            else:
                b = data["boundary"]
                default_qp = {
                    "divergent": "shallow",
                    "oceanic-continental": "shallow-to-deep",
                    "continental-continental": "shallow-intermediate",
                    "transform": "shallow",
                }[b]
                default_volc = {
                    "divergent": "fissure",
                    "oceanic-continental": "explosive",
                    "continental-continental": "none",
                    "transform": "none",
                }[b]
                qp = data["customQuakePattern"] or default_qp
                volc = data["customVolcanoes"] or default_volc
                default_qtext = {
                    "shallow": "Shallow earthquakes (< 70 km) concentrated near the boundary.",
                    "shallow-intermediate": "Shallow to intermediate earthquakes across a wide deformation zone.",
                    "shallow-to-deep": "Earthquakes deepen along a sloping zone from < 70 km near the trench to > 400 km inland.",
                }[qp]
                default_vtext = {
                    "none": "No active volcanic arc.",
                    "fissure": "Effusive basaltic fissure eruptions building new crust.",
                    "explosive": "Explosive volcanic arc parallel to the boundary.",
                }[volc]
                built.append(
                    dict(
                        id="custom",
                        label=data["customLabel"] or "Field Site",
                        boundary=b,
                        motion=BOUNDARIES[b][1],
                        quakePattern=qp,
                        volcanoes=volc,
                        landform=data["customClue"],
                        quakeText=data["customQuakeText"] or default_qtext,
                        volcanoText=data["customVolcanoText"] or default_vtext,
                        hint=data["customHint"]
                        or "Compare the landform, earthquake depth pattern, and volcanism.",
                        explanation=data["customExplanation"]
                        or (
                            "This pattern matches a %s boundary."
                            % BOUNDARIES[b][0].lower()
                        ),
                    )
                )

        if not built:
            for k in DEFAULT_DIAGNOSE_CASES:
                c = dict(CASES[k])
                c["id"] = k
                c["motion"] = BOUNDARIES[c["boundary"]][1]
                built.append(c)
        return built[:8]

    def run(self):
        data = self._read_content()
        task = self.options.get("task") or data["task"]
        mode = self.options.get("mode") or data["mode"]
        if not mode:
            if task in TASKS or data["cases"] or data["customClue"]:
                mode = "diagnose"
            else:
                mode = "explorer"

        if mode == "explorer" and task:
            self._warn(":task: %s only applies to diagnose mode - ignored.", task)
            task = None
        if mode == "diagnose" and not task:
            task = "diagnose"

        title = (
            self.arguments[0]
            if self.arguments
            else self.options.get("title", "") or data["title"]
        ).strip()

        config = {
            "title": title,
            "mode": mode,
            "task": task,
            "text": data["text"],
            "goal": data["goal"],
            "hints": "no-hints" not in self.options,
            "noSolution": "no-solution" in self.options,
            "shuffle": "shuffle" in self.options,
            "showLocation": "show-location" in self.options,
        }

        if mode == "explorer":
            boundaries = data["boundaries"] or list(BOUNDARY_ORDER)
            boundary = data["boundary"] or boundaries[0]
            if boundary not in boundaries:
                boundaries.insert(0, boundary)
            config.update(
                {
                    "boundary": boundary,
                    "boundaries": boundaries,
                    "time": data["time"],
                    "speed": data["speed"],
                    "showLabels": data["showLabels"],
                    "showQuakes": data["showQuakes"],
                    "showConvection": data["showConvection"],
                }
            )
        elif task == "predict":
            boundaries = data["boundaries"] or list(BOUNDARY_ORDER)
            if data["boundary"] and data["boundary"] not in boundaries:
                boundaries.insert(0, data["boundary"])
            config["boundaries"] = boundaries
        else:
            config["cases"] = self._build_diagnose_cases(data)

        node = tectonics_node()
        node["classes_html"] = ["tc-block"] + list(self.options.get("class", []))
        node["config"] = config

        fallback = nodes.container(classes=["tc-fallback"])
        if mode == "explorer":
            label = "Interactive plate boundary explorer"
        elif task == "predict":
            label = "Interactive plate tectonics prediction activity"
        else:
            label = "Interactive plate tectonics diagnose activity"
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
# Page assets (added only on pages that use .. tectonics::)
# ---------------------------------------------------------------------------

_PAGE_MARKERS = ("tc-block",)
_PAGE_ASSETS = (
    ("css", "tectonics.css", dict()),
    ("js", "tectonics.js", dict(defer="defer")),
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
        tectonics_node,
        html=(visit_tectonics_html, depart_tectonics_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("tectonics", TectonicsDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
