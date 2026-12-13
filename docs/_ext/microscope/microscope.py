"""microscope - a Sphinx directive for Year 7-8 Biological Sciences
(Victorian Curriculum v2.0: cells as the basic unit of living things;
plant, animal, and specialised cells; microscope skills).

Modes:
    explorer  Virtual Light Microscope & Cell Explorer:
              - Working coarse & fine focus knobs (blur-to-sharp optics)
              - Objective lens turret (4x, 10x, 40x) that dynamically scales
                the field of view and updates total magnification
              - Diaphragm iris light control (dim -> optimal -> glare)
              - Stage pan & reset controls
              - Specimen switcher: onion epidermis, cheek cell, leaf palisade,
                red blood cell, root hair cell, and neuron
              - Toggleable biological stain and clickable organelles linking
                structure to function

    assess    Assessment Tasks:
              - task: mystery (default) — focus an out-of-focus mystery slide,
                adjust lighting/stain, and identify cell type (plant / animal /
                specialised) and specimen
              - task: magnification — calculate total magnification (or a
                missing lens power) from eyepiece and objective settings
              - task: size — estimate cell length/diameter in micrometres from
                the field of view diameter
              - task: mixed — combined lab practical with all three task types

Example:
    .. microscope:: Virtual Light Microscope
        :mode: explorer

        scenario: explorer-all

    .. microscope:: Mystery Slide Practical
        :mode: assess
        :task: mystery

        scenario: mystery-all

    .. microscope:: Magnification Calculations
        :mode: assess
        :task: magnification

        scenario: calc-magnification

    .. microscope:: Estimate Cell Size
        :mode: assess
        :task: size

        scenario: estimate-size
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
# Optical constants
# ---------------------------------------------------------------------------

OBJECTIVES = (4, 10, 40)
ALLOWED_EYEPIECES = (5, 10, 15, 20)

# Field of view diameter (in micrometres) for a standard 10x eyepiece (FN 18):
#   4x objective  ->  40x total -> 4500 um (4.5 mm)
#   10x objective -> 100x total -> 1800 um (1.8 mm)
#   40x objective -> 400x total ->  450 um (0.45 mm)
FOV_AT_10X_EYEPIECE = {
    4: 4500,
    10: 1800,
    40: 450,
}

# ---------------------------------------------------------------------------
# Specimens (key -> metadata; SVG geometry & organelle hotspots live in JS)
# ---------------------------------------------------------------------------

SPECIMENS = {
    "onion": dict(
        label="Onion Epidermis",
        category="plant",
        kingdom="Plant",
        stainName="Iodine solution",
        cellSizeUm=150,
        cellsAcross400=3,
        idealObjective=40,
        focusTarget=62,
        fineTarget=1,
        idealDiaphragm=3,
        summary="Brick-like rectangular plant cells with rigid cell walls, large central vacuoles, and nuclei pushed to the edge. No chloroplasts because onion bulbs grow underground.",
        hint="Look for rigid rectangular brick-like cell walls arranged in neat rows, with no green chloroplasts.",
    ),
    "cheek": dict(
        label="Human Cheek Cell",
        category="animal",
        kingdom="Animal",
        stainName="Methylene blue",
        cellSizeUm=60,
        cellsAcross400=7.5,
        idealObjective=40,
        focusTarget=48,
        fineTarget=-2,
        idealDiaphragm=2,
        summary="Irregularly rounded, flat animal cells bounded only by a flexible cell membrane, with a prominent central nucleus and granular cytoplasm. No cell wall or chloroplasts.",
        hint="Notice the soft, irregular rounded shape with no rigid cell wall and a clear dark central nucleus when stained.",
    ),
    "palisade": dict(
        label="Leaf Palisade Cell",
        category="specialised",
        kingdom="Plant (specialised)",
        stainName="Toluidine blue",
        cellSizeUm=90,
        cellsAcross400=5,
        idealObjective=40,
        focusTarget=70,
        fineTarget=2,
        idealDiaphragm=3,
        summary="Columnar plant cells packed with green chloroplasts near the cell edge to capture maximum sunlight for photosynthesis, supported by a cell wall and large central vacuole.",
        hint="Look for tall rectangular cells packed with many green oval chloroplasts for photosynthesis.",
    ),
    "rbc": dict(
        label="Red Blood Cell",
        category="specialised",
        kingdom="Animal (specialised)",
        stainName="Giemsa stain",
        cellSizeUm=8,
        cellsAcross400=56,
        idealObjective=40,
        focusTarget=38,
        fineTarget=-1,
        idealDiaphragm=3,
        summary="Tiny biconcave disc-shaped animal cells with no nucleus, packed with haemoglobin to maximise surface area and space for carrying oxygen around the body.",
        hint="Look for smooth, round biconcave discs (paler in the centre) that lack a nucleus.",
    ),
    "roothair": dict(
        label="Root Hair Cell",
        category="specialised",
        kingdom="Plant (specialised)",
        stainName="Toluidine blue",
        cellSizeUm=225,
        cellsAcross400=2,
        idealObjective=40,
        focusTarget=55,
        fineTarget=3,
        idealDiaphragm=3,
        summary="Specialised underground plant cell with a long, thin finger-like extension that greatly increases surface area for absorbing water and dissolved minerals. Contains no chloroplasts.",
        hint="Look for a plant cell with a rigid wall and a long finger-like projection extending outward, with no chloroplasts.",
    ),
    "neuron": dict(
        label="Motor Neuron",
        category="specialised",
        kingdom="Animal (specialised)",
        stainName="Nissl / silver stain",
        cellSizeUm=150,
        cellsAcross400=3,
        idealObjective=10,
        focusTarget=44,
        fineTarget=-3,
        idealDiaphragm=3,
        summary="Specialised nerve cell with branching dendrites to receive signals, a star-shaped cell body containing the nucleus, and a long insulated axon to carry electrical impulses rapidly.",
        hint="Look for a star-shaped cell body with branching dendrites and a very long cable-like axon.",
    ),
}

SPECIMEN_ORDER = (
    "onion",
    "cheek",
    "palisade",
    "rbc",
    "roothair",
    "neuron",
)

SPECIMEN_ALIASES = {
    "onion-epidermis": "onion",
    "onion-cell": "onion",
    "plant": "onion",
    "cheek-cell": "cheek",
    "human-cheek": "cheek",
    "human-cheek-cell": "cheek",
    "animal": "cheek",
    "leaf": "palisade",
    "leaf-palisade": "palisade",
    "palisade-cell": "palisade",
    "leaf-cell": "palisade",
    "red-blood-cell": "rbc",
    "red-blood": "rbc",
    "erythrocyte": "rbc",
    "blood": "rbc",
    "root-hair": "roothair",
    "root-hair-cell": "roothair",
    "root": "roothair",
    "nerve": "neuron",
    "nerve-cell": "neuron",
    "motor-neuron": "neuron",
}

CELL_CATEGORIES = ("plant", "animal", "specialised")

# ---------------------------------------------------------------------------
# Built-in Magnification Calculation Problems
# ---------------------------------------------------------------------------

MAG_PROBLEMS = {
    "mag-10x4": dict(
        specimen="onion",
        eyepiece=10,
        objective=4,
        ask="total",
        answer=40,
        prompt="A student views an onion epidermis slide using a 10× eyepiece lens and the 4× scanning objective. What is the total magnification?",
        hint="Multiply the eyepiece lens magnification by the objective lens magnification.",
        explanation="Total magnification = eyepiece × objective = 10 × 4 = 40×.",
    ),
    "mag-10x10": dict(
        specimen="neuron",
        eyepiece=10,
        objective=10,
        ask="total",
        answer=100,
        prompt="The microscope is set to a 10× eyepiece and the 10× low-power objective lens. Calculate the total magnification.",
        hint="Total magnification = eyepiece magnification × objective magnification.",
        explanation="Total magnification = 10 × 10 = 100×.",
    ),
    "mag-10x40": dict(
        specimen="cheek",
        eyepiece=10,
        objective=40,
        ask="total",
        answer=400,
        prompt="To examine stained cheek cells closely, you rotate the turret to the 40× high-power objective with a 10× eyepiece. What is the total magnification?",
        hint="Multiply 10× (eyepiece) by 40× (objective).",
        explanation="Total magnification = 10 × 40 = 400×.",
    ),
    "mag-15x40": dict(
        specimen="palisade",
        eyepiece=15,
        objective=40,
        ask="total",
        answer=600,
        prompt="A laboratory microscope is fitted with a 15× eyepiece lens and set to the 40× objective lens. Calculate the total magnification.",
        hint="Even with a 15× eyepiece, the same rule applies: eyepiece × objective.",
        explanation="Total magnification = 15 × 40 = 600×.",
    ),
    "mag-find-obj": dict(
        specimen="rbc",
        eyepiece=10,
        objective=40,
        ask="objective",
        targetTotal=400,
        answer=40,
        prompt="A student views red blood cells at a total magnification of 400× using a 10× eyepiece. Which objective lens (4×, 10×, or 40×) must be selected?",
        hint="Rearrange the formula: Objective = Total magnification ÷ Eyepiece.",
        explanation="Objective = 400 ÷ 10 = 40× (the high-power objective lens).",
    ),
    "mag-find-eye": dict(
        specimen="roothair",
        eyepiece=15,
        objective=10,
        ask="eyepiece",
        targetTotal=150,
        answer=15,
        prompt="A root hair slide is viewed at 150× total magnification using the 10× objective lens. What is the magnification of the eyepiece lens?",
        hint="Rearrange the formula: Eyepiece = Total magnification ÷ Objective.",
        explanation="Eyepiece = 150 ÷ 10 = 15×.",
    ),
}

DEFAULT_MAG_PROBLEMS = (
    "mag-10x4",
    "mag-10x40",
    "mag-15x40",
    "mag-find-obj",
    "mag-find-eye",
)

# ---------------------------------------------------------------------------
# Built-in Cell Size Estimation Problems (FOV diameter / cells across)
# ---------------------------------------------------------------------------

SIZE_PROBLEMS = {
    "size-onion": dict(
        specimen="onion",
        eyepiece=10,
        objective=40,
        fovUm=450,
        expectedCount=3,
        expectedUm=150,
        minUm=115,
        maxUm=195,
        prompt="At 400× magnification the field of view diameter is 450 µm. Use the diameter guide to count how many onion epidermis cells fit end-to-end across the field of view, then estimate the length of one cell (in µm).",
        hint="About 3 onion cells fit end-to-end across the 450 µm diameter. Divide 450 µm by the number of cells.",
        explanation="About 3 onion cells span the 450 µm field of view: 450 µm ÷ 3 = 150 µm per cell.",
    ),
    "size-palisade": dict(
        specimen="palisade",
        eyepiece=10,
        objective=40,
        fovUm=450,
        expectedCount=5,
        expectedUm=90,
        minUm=70,
        maxUm=115,
        prompt="At 400× magnification (FOV = 450 µm), estimate the length of one leaf palisade cell in micrometres (µm).",
        hint="Roughly 5 palisade cells fit along the 450 µm diameter. Calculate 450 ÷ 5.",
        explanation="About 5 palisade cells fit across the 450 µm field of view: 450 µm ÷ 5 = 90 µm per cell.",
    ),
    "size-cheek": dict(
        specimen="cheek",
        eyepiece=10,
        objective=40,
        fovUm=450,
        expectedCount=7.5,
        expectedUm=60,
        minUm=45,
        maxUm=80,
        prompt="At 400× magnification (FOV = 450 µm), estimate the diameter of one human cheek cell in micrometres (µm).",
        hint="About 7 to 8 cheek cells fit across the 450 µm diameter. Divide 450 by ~7.5.",
        explanation="About 7.5 cheek cells span the 450 µm field of view: 450 µm ÷ 7.5 ≈ 60 µm per cell.",
    ),
    "size-roothair": dict(
        specimen="roothair",
        eyepiece=10,
        objective=40,
        fovUm=450,
        expectedCount=2,
        expectedUm=225,
        minUm=175,
        maxUm=280,
        prompt="At 400× magnification (FOV = 450 µm), estimate the total length of one root hair cell (including its long hair extension) in micrometres (µm).",
        hint="About 2 root hair cells span the full 450 µm diameter. Calculate 450 ÷ 2.",
        explanation="About 2 root hair cells span the 450 µm field of view: 450 µm ÷ 2 = 225 µm.",
    ),
}

DEFAULT_SIZE_PROBLEMS = (
    "size-onion",
    "size-palisade",
    "size-cheek",
    "size-roothair",
)

# ---------------------------------------------------------------------------
# Built-in Scenario Bank
# ---------------------------------------------------------------------------

BANK = {
    # ---- Explorer ----
    "explorer-all": dict(
        mode="explorer",
        title="Virtual Light Microscope & Cell Explorer",
        text="Switch between six biological specimens, rotate the objective lens turret (4×, 10×, 40×), "
             "focus with the coarse and fine knobs, adjust the diaphragm light, toggle stain, and click "
             "organelles to link structure to function.",
        specimen="onion",
        specimens=list(SPECIMEN_ORDER),
        objective=10,
        eyepiece=10,
        stain=True,
        diaphragm=3,
        showLabels=True,
        showScale=True,
        startBlurred=False,
    ),
    "plant-vs-animal": dict(
        mode="explorer",
        title="Comparing Plant and Animal Cells",
        text="Compare onion epidermis, human cheek cells, and leaf palisade cells. Toggle the stain on and off, "
             "zoom to 400×, and click organelles to identify which structures are unique to plant cells.",
        goal="Goal: Compare cell wall, large central vacuole, and chloroplasts across plant and animal cells.",
        specimen="onion",
        specimens=["onion", "cheek", "palisade"],
        objective=40,
        eyepiece=10,
        stain=True,
        diaphragm=3,
        showLabels=True,
        showScale=True,
        startBlurred=False,
    ),
    "specialised-cells": dict(
        mode="explorer",
        title="Specialised Cells: Structure & Function",
        text="Explore how leaf palisade cells, red blood cells, root hair cells, and motor neurons are "
             "specialised in shape and organelles to carry out specific jobs.",
        goal="Goal: Click at least two structures in each specialised cell and link structure to function.",
        specimen="palisade",
        specimens=["palisade", "rbc", "roothair", "neuron"],
        objective=40,
        eyepiece=10,
        stain=True,
        diaphragm=3,
        showLabels=True,
        showScale=True,
        startBlurred=False,
    ),
    "focus-practice": dict(
        mode="explorer",
        title="Microscope Focusing Lab Prep",
        text="This slide starts out of focus at 4× scanning power. Practise real lab technique: "
             "centre and focus with coarse focus at 4×, step up to 10×, then switch to 40× and sharpen with fine focus only.",
        goal="Goal: Bring the onion epidermis into crisp focus at 400× total magnification.",
        specimen="onion",
        specimens=["onion", "cheek", "palisade"],
        objective=4,
        eyepiece=10,
        stain=False,
        diaphragm=2,
        showLabels=True,
        showScale=True,
        startBlurred=True,
    ),
    # ---- Assessment: Mystery slides ----
    "mystery-all": dict(
        mode="assess",
        task="mystery",
        title="Assessment: Focus & Identify Mystery Slides",
        text="Each mystery slide starts out of focus. Use the coarse and fine focus knobs, objective turret, "
             "diaphragm, and stain toggle to get a clear view, then identify the cell type and specimen.",
        slides=["onion", "cheek", "palisade", "rbc"],
    ),
    "mystery-specialised": dict(
        mode="assess",
        task="mystery",
        title="Assessment: Specialised Cell Detective",
        text="Focus each mystery slide and identify the specialised cell from its structural adaptations.",
        slides=["palisade", "rbc", "roothair", "neuron"],
    ),
    "mystery-six": dict(
        mode="assess",
        task="mystery",
        title="Assessment: All Six Mystery Slides",
        text="Focus and classify all six slides: plant, animal, and specialised cells.",
        slides=list(SPECIMEN_ORDER),
    ),
    # ---- Assessment: Magnification ----
    "calc-magnification": dict(
        mode="assess",
        task="magnification",
        title="Assessment: Calculate Total Magnification",
        text="Use Total Magnification = Eyepiece × Objective to solve each microscope setup.",
        magProblems=list(DEFAULT_MAG_PROBLEMS),
    ),
    # ---- Assessment: Cell size from FOV ----
    "estimate-size": dict(
        mode="assess",
        task="size",
        title="Assessment: Estimate Cell Size from Field of View",
        text="Count how many cells fit across the field of view diameter and divide FOV ÷ cells to estimate cell size in µm.",
        sizeProblems=list(DEFAULT_SIZE_PROBLEMS),
    ),
    # ---- Assessment: Combined Practical ----
    "practical-mixed": dict(
        mode="assess",
        task="mixed",
        title="Microscope Lab Practical Assessment",
        text="Complete a full microscope practical: focus and identify mystery slides, calculate total magnification, "
             "and estimate cell size from the field of view.",
        slides=["onion", "rbc"],
        magProblems=["mag-10x40", "mag-find-obj"],
        sizeProblems=["size-onion", "size-palisade"],
    ),
}

MODES = ("explorer", "assess")
MODE_ALIASES = {
    "explore": "explorer",
    "lab": "explorer",
    "sandbox": "explorer",
    "microscope": "explorer",
    "assessment": "assess",
    "quiz": "assess",
    "challenge": "assess",
    "practical": "assess",
    "mystery": "assess",
}

TASKS = ("mystery", "magnification", "size", "mixed")
TASK_ALIASES = {
    "focus": "mystery",
    "identify": "mystery",
    "slides": "mystery",
    "mag": "magnification",
    "calc": "magnification",
    "calculate": "magnification",
    "fov": "size",
    "estimate": "size",
    "cell-size": "size",
    "all": "mixed",
    "practical": "mixed",
}


class MicroscopeError(ValueError):
    pass


def _slug(text):
    return re.sub(r"[\s_]+", "-", text.strip().lower())


def specimen_key(name):
    k = _slug(name)
    k = SPECIMEN_ALIASES.get(k, k)
    if k not in SPECIMENS:
        raise MicroscopeError(
            'unknown specimen "%s" (choose from %s)'
            % (name.strip(), ", ".join(SPECIMEN_ORDER))
        )
    return k


def mag_problem_key(name):
    k = _slug(name)
    if k not in MAG_PROBLEMS:
        raise MicroscopeError(
            'unknown magnification problem "%s" (choose from %s)'
            % (name.strip(), ", ".join(sorted(MAG_PROBLEMS)))
        )
    return k


def size_problem_key(name):
    k = _slug(name)
    if k not in SIZE_PROBLEMS:
        raise MicroscopeError(
            'unknown size problem "%s" (choose from %s)'
            % (name.strip(), ", ".join(sorted(SIZE_PROBLEMS)))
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
    if v in ("on", "yes", "true", "1", "show", "stained"):
        return True
    if v in ("off", "no", "false", "0", "hide", "unstained"):
        return False
    raise MicroscopeError("%s: needs on or off" % field_name)


def _parse_mag_int(value, allowed, field_name):
    cleaned = re.sub(r"[×xX\s]+$", "", str(value).strip())
    try:
        num = int(float(cleaned))
    except ValueError:
        raise MicroscopeError("%s: expected a number like %s" % (field_name, allowed[0]))
    if num not in allowed:
        raise MicroscopeError(
            "%s: choose from %s" % (field_name, ", ".join("%dx" % n for n in allowed))
        )
    return num


def _parse_diaphragm(value):
    try:
        num = int(float(str(value).strip()))
    except ValueError:
        raise MicroscopeError("diaphragm: expected an integer from 1 to 5")
    return max(1, min(5, num))


# ---------------------------------------------------------------------------
# Node
# ---------------------------------------------------------------------------

class microscope_node(nodes.General, nodes.Element):
    pass


def visit_microscope_html(self, node):
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-ms="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded)
    )


def depart_microscope_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# Directive
# ---------------------------------------------------------------------------

class MicroscopeDirective(SphinxDirective):
    has_content = True
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        "mode": choice(MODES, MODE_ALIASES),
        "task": choice(TASKS, TASK_ALIASES),
        "title": directives.unchanged,
        "no-hints": directives.flag,
        "no-solution": directives.flag,
        "shuffle": directives.flag,
        "class": directives.class_option,
    }

    def _warn(self, msg, *args):
        logger.warning(
            "microscope: " + msg,
            *args,
            location=(self.env.docname, self.lineno),
        )

    def _read_content(self):
        data = {
            "mode": None,
            "task": None,
            "title": "",
            "text": "",
            "goal": "",
            "specimen": None,
            "specimens": None,
            "objective": 10,
            "eyepiece": 10,
            "stain": True,
            "diaphragm": 3,
            "showLabels": True,
            "showScale": True,
            "startBlurred": False,
            "slides": None,
            "magProblems": None,
            "sizeProblems": None,
        }

        for raw in self.content:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if ":" not in line:
                self._warn("ignoring unrecognised line: %s", line)
                continue
            key, val = line.split(":", 1)
            k = _slug(key)
            val = val.strip()

            try:
                if k == "scenario":
                    sk = _slug(val)
                    if sk not in BANK:
                        raise MicroscopeError(
                            'unknown scenario "%s" (choose from %s)'
                            % (val, ", ".join(sorted(BANK)))
                        )
                    for bk, bv in BANK[sk].items():
                        data[bk] = list(bv) if isinstance(bv, list) else bv
                elif k == "mode":
                    data["mode"] = choice(MODES, MODE_ALIASES)(val)
                elif k == "task":
                    data["task"] = choice(TASKS, TASK_ALIASES)(val)
                elif k == "title":
                    data["title"] = val
                elif k in ("text", "intro"):
                    data["text"] = val
                elif k == "goal":
                    data["goal"] = val
                elif k == "specimen":
                    data["specimen"] = specimen_key(val)
                elif k == "specimens":
                    data["specimens"] = parse_list(val, specimen_key)
                elif k == "objective":
                    data["objective"] = _parse_mag_int(val, OBJECTIVES, "objective")
                elif k == "eyepiece":
                    data["eyepiece"] = _parse_mag_int(val, ALLOWED_EYEPIECES, "eyepiece")
                elif k == "stain":
                    data["stain"] = _bool_flag(val, "stain")
                elif k == "diaphragm":
                    data["diaphragm"] = _parse_diaphragm(val)
                elif k in ("labels", "organelles"):
                    data["showLabels"] = _bool_flag(val, k)
                elif k in ("scale", "fov"):
                    data["showScale"] = _bool_flag(val, k)
                elif k in ("blurred", "start-blurred"):
                    data["startBlurred"] = _bool_flag(val, k)
                elif k == "slides":
                    data["slides"] = parse_list(val, specimen_key)
                elif k in ("mag-problems", "magnification-problems"):
                    data["magProblems"] = parse_list(val, mag_problem_key)
                elif k in ("size-problems", "fov-problems"):
                    data["sizeProblems"] = parse_list(val, size_problem_key)
                else:
                    self._warn("unknown option line '%s:' - ignored.", key.strip())
            except (MicroscopeError, ValueError) as exc:
                self._warn("%s", exc)

        return data

    def _build_mystery_slides(self, slide_keys):
        keys = slide_keys or ["onion", "cheek", "palisade", "rbc"]
        out = []
        for k in keys[:6]:
            sp = SPECIMENS[k]
            out.append(
                dict(
                    kind="mystery",
                    id="mystery-" + k,
                    specimen=k,
                    label=sp["label"],
                    category=sp["category"],
                    kingdom=sp["kingdom"],
                    stainName=sp["stainName"],
                    idealObjective=sp["idealObjective"],
                    focusTarget=sp["focusTarget"],
                    fineTarget=sp["fineTarget"],
                    idealDiaphragm=sp["idealDiaphragm"],
                    hint=sp["hint"],
                    summary=sp["summary"],
                )
            )
        return out

    def _build_mag_items(self, problem_keys):
        keys = problem_keys or list(DEFAULT_MAG_PROBLEMS)
        out = []
        for k in keys[:8]:
            p = dict(MAG_PROBLEMS[k])
            p["kind"] = "magnification"
            p["id"] = k
            out.append(p)
        return out

    def _build_size_items(self, problem_keys):
        keys = problem_keys or list(DEFAULT_SIZE_PROBLEMS)
        out = []
        for k in keys[:6]:
            p = dict(SIZE_PROBLEMS[k])
            p["kind"] = "size"
            p["id"] = k
            out.append(p)
        return out

    def run(self):
        data = self._read_content()
        task = self.options.get("task") or data["task"]
        mode = self.options.get("mode") or data["mode"]
        if not mode:
            if task in TASKS or data["slides"] or data["magProblems"] or data["sizeProblems"]:
                mode = "assess"
            else:
                mode = "explorer"

        if mode == "explorer" and task:
            self._warn(":task: %s only applies to assess mode - ignored.", task)
            task = None
        if mode == "assess" and not task:
            if data["magProblems"] and not data["slides"] and not data["sizeProblems"]:
                task = "magnification"
            elif data["sizeProblems"] and not data["slides"] and not data["magProblems"]:
                task = "size"
            elif (
                (data["slides"] and data["magProblems"])
                or (data["slides"] and data["sizeProblems"])
                or (data["magProblems"] and data["sizeProblems"])
            ):
                task = "mixed"
            else:
                task = "mystery"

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
        }

        if mode == "explorer":
            specimens = data["specimens"] or list(SPECIMEN_ORDER)
            specimen = data["specimen"] or specimens[0]
            if specimen not in specimens:
                specimens.insert(0, specimen)
            config.update(
                {
                    "specimen": specimen,
                    "specimens": specimens,
                    "objective": data["objective"],
                    "eyepiece": data["eyepiece"],
                    "stain": data["stain"],
                    "diaphragm": data["diaphragm"],
                    "showLabels": data["showLabels"],
                    "showScale": data["showScale"],
                    "startBlurred": data["startBlurred"],
                }
            )
        else:
            items = []
            if task == "mystery":
                items.extend(self._build_mystery_slides(data["slides"]))
            elif task == "magnification":
                items.extend(self._build_mag_items(data["magProblems"]))
            elif task == "size":
                items.extend(self._build_size_items(data["sizeProblems"]))
            else:  # mixed
                items.extend(self._build_mystery_slides(data["slides"] or ["onion", "rbc"]))
                items.extend(self._build_mag_items(data["magProblems"] or ["mag-10x40", "mag-find-obj"]))
                items.extend(self._build_size_items(data["sizeProblems"] or ["size-onion", "size-palisade"]))
            config["items"] = items

        node = microscope_node()
        node["classes_html"] = ["ms-block"] + list(self.options.get("class", []))
        node["config"] = config

        fallback = nodes.container(classes=["ms-fallback"])
        if mode == "explorer":
            label = "Interactive virtual light microscope and cell explorer"
        elif task == "magnification":
            label = "Interactive microscope magnification calculation activity"
        elif task == "size":
            label = "Interactive cell size estimation activity"
        elif task == "mixed":
            label = "Interactive microscope lab practical assessment"
        else:
            label = "Interactive mystery slide focus and identification activity"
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
# Page assets (added only on pages that use .. microscope::)
# ---------------------------------------------------------------------------

_PAGE_MARKERS = ("ms-block",)
_PAGE_ASSETS = (
    ("css", "microscope.css", dict()),
    ("js", "microscope.js", dict(defer="defer")),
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
        microscope_node,
        html=(visit_microscope_html, depart_microscope_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("microscope", MicroscopeDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
