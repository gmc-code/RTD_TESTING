"""forces - a Sphinx directive for force diagrams (free-body diagrams).

An object (a box, a car, a skydiver, a rocket ...) is drawn on a stage.
Students add force arrows from a palette, set the size of each one in
newtons (by dragging the arrow tip, with - and + buttons, or by typing),
and decide whether the forces are balanced.  The net force and the motion
it causes can be checked, and an optional "Test" button animates the
object with the student's own forces.

    .. forces:: Forces on a moving car
        :mode: build
        :year-level: 7

        scene: car
        motion: constant-right | A car drives at a steady 60 km/h on a flat road.
        down: gravity = 10000
        up: normal = 10000
        right: thrust = 500
        left: air-resistance = 300, friction = 200

    .. forces::

        scenario: rocket-liftoff

Ramps: ``scene: ramp`` with ``angle: 30`` adds the directions up-slope,
down-slope, away (at right angles out of the slope) and into.  The net
force is worked out along and at right angles to the slope.

Pulleys: ``scene: pulley`` (two hanging masses), ``scene: table-pulley``
(a block on a table pulled by a hanging mass) and ``scene: ramp-pulley`` (a
block on a ramp pulled up it by a mass hanging over a pulley at the top)
have two objects, A and B.

Multiple pulleys: ``scene: block-and-tackle`` with ``strands: 4`` hangs the
load from a moving pulley block held up by that many rope sections.  Each
section pulls up with the same tension, so students draw one tension arrow
for each section (4 x T = W when it is balanced).
Each line about one of them starts with its letter, e.g.
``A up: tension = 24``, ``B mass: 3``, ``B motion: starting-down``.

Modes
    build    students draw the diagram for the scenario (default)
    analyse  the arrows are drawn; students work out the net force and the
             change in motion (and a = F/m in Year 10)
    missing  some arrows are drawn; students add the missing force
    show     the whole diagram is drawn (no questions), for explaining it;
             the net force read-out and the Test button are on

This module reads the content, checks that the forces agree with the
motion, and passes everything to the page as base64 JSON.  The JavaScript
in _static/forces.js draws the stage and marks the answers.
"""

import base64
import json
import math
import re
from math import gcd
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

__version__ = "1.1"
logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

# ---------------------------------------------------------------------------
# forces
# ---------------------------------------------------------------------------

# key: (label, group, contact force?, colour)
# Forces in the same group are marked as the same force (e.g. weight and
# gravity, or push and thrust), so either name is accepted.
FORCE_TYPES = {
    "gravity": ("Gravity", "gravity", False, "#dc2626"),
    "weight": ("Weight", "gravity", False, "#dc2626"),
    "normal": ("Normal force", "normal", True, "#2563eb"),
    "friction": ("Friction", "friction", True, "#7c3aed"),
    "braking": ("Braking force", "friction", True, "#7c3aed"),
    "push": ("Push", "applied", True, "#16a34a"),
    "pull": ("Pull", "applied", True, "#16a34a"),
    "thrust": ("Thrust", "applied", True, "#16a34a"),
    "driving": ("Driving force", "applied", True, "#16a34a"),
    "air-resistance": ("Air resistance", "drag", True, "#475569"),
    "water-resistance": ("Water resistance", "drag", True, "#475569"),
    "drag": ("Drag", "drag", True, "#475569"),
    "tension": ("Tension", "tension", True, "#92400e"),
    "buoyancy": ("Buoyancy", "buoyancy", True, "#0d9488"),
    "upthrust": ("Upthrust", "buoyancy", True, "#0d9488"),
    "lift": ("Lift", "lift", True, "#0284c7"),
    "magnetic": ("Magnetic force", "magnetic", False, "#db2777"),
    "electrostatic": ("Electrostatic force", "electrostatic", False, "#ca8a04"),
}

FORCE_ALIASES = {
    "gravitational": "gravity", "gravity-force": "gravity", "weight-force": "weight",
    "normal-force": "normal", "support": "normal", "support-force": "normal",
    "reaction": "normal", "reaction-force": "normal",
    "friction-force": "friction", "brakes": "braking",
    "applied": "push", "applied-force": "push", "pushing": "push", "pulling": "pull",
    "driving-force": "driving", "engine": "driving", "engine-force": "driving",
    "forward-force": "driving",
    "air": "air-resistance", "air-res": "air-resistance",
    "water": "water-resistance", "water-res": "water-resistance",
    "buoyant": "buoyancy", "buoyant-force": "buoyancy", "buoyancy-force": "buoyancy",
    "magnet": "magnetic", "magnetism": "magnetic",
    "static": "electrostatic", "static-electricity": "electrostatic",
    "string": "tension", "rope": "tension",
}

# ---------------------------------------------------------------------------
# directions
# ---------------------------------------------------------------------------
# Every direction is an angle (degrees, anticlockwise from "right").  The
# slope directions belong to a ramp that rises to the right at angle theta.

WORLD_DIRS = ("up", "down", "left", "right")
SLOPE_DIRS = ("up-slope", "down-slope", "away", "into")
DIRECTIONS = WORLD_DIRS + SLOPE_DIRS
DIRECTION_ALIASES = {
    "↑": "up", "↓": "down", "←": "left", "→": "right",
    "↗": "up-slope", "↙": "down-slope", "↖": "away", "↘": "into",
    "upward": "up", "upwards": "up", "downward": "down", "downwards": "down",
    "forward": "right", "forwards": "right", "backward": "left", "backwards": "left",
    "up-the-slope": "up-slope", "up-ramp": "up-slope", "up-the-ramp": "up-slope",
    "uphill": "up-slope",
    "down-the-slope": "down-slope", "down-ramp": "down-slope", "down-the-ramp": "down-slope",
    "downhill": "down-slope",
    "perpendicular": "away", "out": "away", "out-of-slope": "away",
    "away-from-slope": "away", "away-from-the-slope": "away",
    "into-slope": "into", "into-the-slope": "into",
}
WORLD_ANGLE = {"right": 0, "up": 90, "left": 180, "down": 270}
OPPOSITE = {"up": "down", "down": "up", "left": "right", "right": "left",
            "up-slope": "down-slope", "down-slope": "up-slope", "away": "into", "into": "away"}


def dir_angle(direction, theta):
    if direction in WORLD_ANGLE:
        return WORLD_ANGLE[direction]
    return {"up-slope": theta, "down-slope": theta + 180,
            "away": theta + 90, "into": theta + 270}[direction]


def components(direction, value, frame, theta):
    """A force as (x, y) in a body's frame: the world (x right, y up) or a
    slope (x up the slope, y away from it)."""
    a = math.radians(dir_angle(direction, theta))
    vx, vy = value * math.cos(a), value * math.sin(a)
    if frame == "slope":
        t = math.radians(theta)
        vx, vy = vx * math.cos(t) + vy * math.sin(t), -vx * math.sin(t) + vy * math.cos(t)
    return round(vx, 6), round(vy, 6)


# Must match SCENES in _static/forces.js
SCENES = ("box", "push-box", "book", "car", "skydiver", "parachutist", "rocket",
          "ball", "boat", "stone", "cyclist", "plane", "hanging",
          "electromagnet", "van-de-graaff", "charged-rod", "maglev", "bar-magnets",
          "ramp", "pulley", "table-pulley", "ramp-pulley", "block-and-tackle")
SCENE_ALIASES = {"crate": "box", "block": "box", "person-pushing": "push-box",
                 "book-on-table": "book", "toy-car": "car", "truck": "car",
                 "parachute": "parachutist", "bike": "cyclist", "bicycle": "cyclist",
                 "aeroplane": "plane", "airplane": "plane", "rock": "stone",
                 "hanging-mass": "hanging", "mass": "hanging",
                 "magnet-lift": "electromagnet", "magnet-above": "electromagnet",
                 "hover-magnet": "electromagnet",
                 "vdg": "van-de-graaff", "vandegraaff": "van-de-graaff",
                 "van-de-graaf": "van-de-graaff", "static-dome": "van-de-graaff",
                 "static-rod": "charged-rod", "electrostatic-rod": "charged-rod",
                 "maglev-train": "maglev", "magnetic-levitation": "maglev",
                 "magnets": "bar-magnets", "magnet-pair": "bar-magnets",
                 "slope": "ramp", "incline": "ramp", "inclined-plane": "ramp",
                 "atwood": "pulley", "atwood-machine": "pulley",
                 "table": "table-pulley", "pulley-table": "table-pulley",
                 "incline-pulley": "ramp-pulley", "slope-pulley": "ramp-pulley",
                 "pulley-ramp": "ramp-pulley",
                 "multiple-pulley": "block-and-tackle", "multiple-pulleys": "block-and-tackle",
                 "pulley-system": "block-and-tackle", "compound-pulley": "block-and-tackle",
                 "movable-pulley": "block-and-tackle"}
ENVS = ("floor", "table", "sky", "water", "underwater", "ceiling", "space", "plain")
POLES = ("attract", "repel")
# the objects in each scene: "main" for one object, "A" and "B" for two
SCENE_BODIES = {"pulley": ("A", "B"), "table-pulley": ("A", "B"), "ramp-pulley": ("A", "B")}
# scenes with a ramp: the object on the ramp ("main" or A) uses the slope frame
RAMP_SCENES = ("ramp", "ramp-pulley")


def frame_of(scene, body):
    return "slope" if scene in RAMP_SCENES and body in ("main", "A") else "world"


# palette shown when :palette: is not given (forces used in the answer are
# always added)
DEFAULT_PALETTE = ("gravity", "normal", "friction", "push", "thrust",
                   "air-resistance", "buoyancy", "tension", "lift")

MAX_FORCES = 14
MAX_LEN_FACTOR = 1.25         # the longest arrow is this x the biggest force
DEFAULT_ANGLE = 30
MIN_STRANDS, MAX_STRANDS = 2, 6     # rope sections holding up a block-and-tackle load

# ---------------------------------------------------------------------------
# motion
# ---------------------------------------------------------------------------
# A motion has the direction the object is moving in (travel, or None when
# it is still) and how its speed changes:
#   none     at rest, or a steady speed (balanced forces)
#   speed    speeding up in the travel direction
#   slow     slowing down (the net force is against the travel direction)
#   start    starting to move from rest in the travel direction
#   unknown  moving, but the change is for the student to work out (analyse)

MOTION_WORDS = {
    "rest": (None, "none"), "still": (None, "none"), "stationary": (None, "none"),
    "at-rest": (None, "none"), "floating": (None, "none"), "hovering": (None, "none"),
    "terminal": ("down", "none"), "terminal-velocity": ("down", "none"),
    "falling": ("down", "speed"), "sinking": ("down", "speed"),
}
MOTION_PREFIXES = {
    "constant": "none", "steady": "none",
    "speeding": "speed", "accelerating": "speed", "faster": "speed",
    "slowing": "slow", "decelerating": "slow", "slower": "slow",
    "starting": "start", "moving": "unknown", "sliding": "unknown",
}
MOTION_RE = re.compile(r"^([a-z]+)-(up-slope|down-slope|up|down|left|right)$")


def parse_motion(text):
    """``"constant-right"`` -> ``{'key', 'travel', 'change'}``."""
    key = re.sub(r"[\s_]+", "-", (text or "").strip().lower())
    if key in MOTION_WORDS:
        travel, change = MOTION_WORDS[key]
        return {"key": key, "travel": travel, "change": change}
    match = MOTION_RE.match(key)
    if match and match.group(1) in MOTION_PREFIXES:
        return {"key": key, "travel": match.group(2),
                "change": MOTION_PREFIXES[match.group(1)]}
    raise ValueError(
        "unknown motion \"%s\" (use rest, terminal, falling, or constant-, speeding-, "
        "slowing-, starting- or moving- followed by up, down, left, right, up-slope or "
        "down-slope)" % text)


def expected_net(motion, frame, theta):
    """The sign of the net force on each axis of the frame that the motion
    needs, as (x, y) with -1, 0 or 1, or None if the motion does not say."""
    if motion is None or motion["change"] == "unknown":
        return None
    if motion["change"] == "none":
        return (0, 0)
    ux, uy = components(motion["travel"], 1, frame, theta)
    if motion["change"] == "slow":
        ux, uy = -ux, -uy
    return (sign(ux, 0.01), sign(uy, 0.01))


WAY = {"up": "upwards", "down": "downwards", "left": "to the left",
       "right": "to the right", "up-slope": "up the slope", "down-slope": "down the slope"}


def motion_sentence(motion, noun):
    """A plain sentence for a motion, used when the author gives none."""
    t, c = motion["travel"], motion["change"]
    if motion["key"] in ("terminal", "terminal-velocity"):
        return "The %s is falling at a steady speed (terminal velocity)." % noun
    if t is None:
        return "The %s is not moving." % noun
    way = WAY.get(t, t)
    return {
        "none": "The %s is moving %s at a steady speed." % (noun, way),
        "speed": "The %s is moving %s and speeding up." % (noun, way),
        "slow": "The %s is moving %s and slowing down." % (noun, way),
        "start": "The %s starts to move %s from rest." % (noun, way),
        "unknown": "The %s is moving %s." % (noun, way),
    }[c]


SCENE_NOUNS = {"box": "box", "push-box": "box", "book": "book", "car": "car",
               "skydiver": "skydiver", "parachutist": "parachutist",
               "rocket": "rocket", "ball": "ball", "boat": "boat", "stone": "stone",
               "cyclist": "cyclist", "plane": "plane", "hanging": "mass",
               "electromagnet": "steel block", "van-de-graaff": "foil tin",
               "charged-rod": "foam ball", "maglev": "maglev train",
               "bar-magnets": "magnet",
               "ramp": "box", "block-and-tackle": "load"}

# ---------------------------------------------------------------------------
# built-in scenarios
# ---------------------------------------------------------------------------
# key: dict(title, year, scene, motion, text, mass, forces, angle)
# forces: "direction: name = value, ..." strings, as in the directive content
#         (with "A " or "B " in front for the two-object scenes)
# motion and mass can be a dict for the two-object scenes: {"A": ..., "B": ...}

BANK = {
    # ---- Year 7: balanced and unbalanced, contact and non-contact ----
    "book-on-table": dict(
        year=7, title="A book on a table", scene="book", motion="rest",
        text="A book is resting on a table.",
        forces=["down: gravity = 20", "up: normal = 20"]),
    "box-pushed-steady": dict(
        year=7, title="Pushing a box at a steady speed", scene="push-box",
        motion="constant-right",
        text="A box is pushed across a rough floor at a steady speed.",
        forces=["down: gravity = 300", "up: normal = 300", "right: push = 150",
                "left: friction = 150"]),
    "box-pushed-faster": dict(
        year=7, title="Pushing a box harder", scene="push-box", motion="speeding-right",
        text="The push on the box is made bigger, so the box speeds up.",
        forces=["down: gravity = 300", "up: normal = 300", "right: push = 200",
                "left: friction = 150"]),
    "toy-car-speeding": dict(
        year=7, title="A toy car speeding up", scene="car", motion="speeding-right",
        text="A wind-up toy car is speeding up across the floor.",
        forces=["down: gravity = 10", "up: normal = 10", "right: thrust = 8",
                "left: friction = 3"]),
    "toy-car-coasting": dict(
        year=7, title="A toy car coasting to a stop", scene="car", motion="slowing-right",
        text="The toy car has run down. It is still rolling to the right, but slowing down.",
        forces=["down: gravity = 10", "up: normal = 10", "left: friction = 3"]),
    "floating-boat": dict(
        year=7, title="A floating boat", scene="boat", motion="floating",
        text="A boat is floating still on a calm lake.",
        forces=["down: gravity = 2000", "up: buoyancy = 2000"]),
    "sinking-stone": dict(
        year=7, title="A sinking stone", scene="stone", motion="speeding-down",
        text="A stone has just been dropped into a pond. It sinks faster and faster.",
        forces=["down: gravity = 30", "up: buoyancy = 10"]),
    "skydiver-jump": dict(
        year=7, title="A skydiver just after jumping", scene="skydiver",
        motion="speeding-down",
        text="A skydiver has just jumped out of a plane and is falling faster and faster.",
        forces=["down: gravity = 700", "up: air-resistance = 200"]),
    "parachute-terminal": dict(
        year=7, title="A parachutist at terminal velocity", scene="parachutist",
        motion="terminal",
        text="A parachutist with an open parachute falls at a steady speed.",
        forces=["down: gravity = 700", "up: air-resistance = 700"]),
    "hanging-mass": dict(
        year=7, title="A mass hanging from a string", scene="hanging", motion="rest",
        text="A mass hangs still from a string.",
        forces=["down: gravity = 50", "up: tension = 50"]),
    "ball-thrown-up": dict(
        year=7, title="A ball thrown upwards", scene="ball", motion="slowing-up",
        text="A ball has been thrown straight up. It has left the hand and is still "
             "going up, but slowing down.",
        forces=["down: gravity = 5", "down: air-resistance = 1"]),
    "cyclist-steady": dict(
        year=7, title="A cyclist at a steady speed", scene="cyclist",
        motion="constant-right",
        text="A cyclist rides along a flat road at a steady speed.",
        forces=["down: gravity = 800", "up: normal = 800", "right: driving = 120",
                "left: air-resistance = 100, friction = 20"]),
    "pulley-balanced": dict(
        year=7, title="Two equal masses on a pulley", scene="pulley",
        motion="rest",
        text="Two 2 kg masses hang still from a string over a pulley.",
        forces=["A down: gravity = 20", "A up: tension = 20",
                "B down: gravity = 20", "B up: tension = 20"]),
    "table-pulley-steady": dict(
        year=7, title="A block pulled across a table", scene="table-pulley",
        motion={"A": "constant-right", "B": "constant-down"},
        text="A hanging mass (B) pulls a block (A) across a rough table at a steady "
             "speed.",
        forces=["A down: gravity = 40", "A up: normal = 40", "A right: tension = 10",
                "A left: friction = 10", "B down: gravity = 10", "B up: tension = 10"]),
    "electromagnet-hover": dict(
        year=7, title="A steel block hovering under an electromagnet", scene="electromagnet",
        motion="hovering",
        text="An electromagnet holds a small steel block hovering still in mid-air without "
             "touching it.",
        forces=["down: gravity = 15", "up: magnetic = 15"]),
    "electromagnet-lift": dict(
        year=7, title="An electromagnet lifting a steel block", scene="electromagnet",
        motion="starting-up",
        text="The current in the electromagnet is turned up, so the steel block starts to "
             "move upwards.",
        forces=["down: gravity = 15", "up: magnetic = 25"]),
    "van-de-graaff-hover": dict(
        year=7, title="A foil tin hovering above a Van de Graaff generator",
        scene="van-de-graaff", motion="hovering",
        text="A positively charged foil pie tin hovers still above a positively charged "
             "Van de Graaff generator dome.",
        forces=["down: gravity = 1", "up: electrostatic = 1"]),
    "charged-rod-hover": dict(
        year=7, title="A foam ball hovering under a charged rod", scene="charged-rod",
        motion="hovering",
        text="A negatively charged rod holds a light positively charged foam ball hovering "
             "still in mid-air.",
        forces=["down: gravity = 2", "up: electrostatic = 2"]),
    "maglev-cruise": dict(
        year=7, title="A maglev train gliding at a steady speed", scene="maglev",
        motion="constant-right",
        text="A maglev train hovers above its magnetic track (no friction!) and glides to "
             "the right at a steady speed.",
        forces=["down: gravity = 20000", "up: magnetic = 20000",
                "right: thrust = 1500", "left: air-resistance = 1500"]),
    "magnets-repel": dict(
        year=7, title="Two bar magnets repelling", scene="bar-magnets", poles="repel",
        motion="starting-right",
        text="Two north poles face each other on a table. The fixed magnet pushes the "
             "other magnet away to the right.",
        forces=["down: gravity = 10", "up: normal = 10",
                "right: magnetic = 6", "left: friction = 2"]),
    "magnets-attract": dict(
        year=7, title="Two bar magnets attracting", scene="bar-magnets", poles="attract",
        motion="starting-left",
        text="Opposite poles (S and N) face each other on a table. The fixed magnet pulls "
             "the other magnet towards it to the left.",
        forces=["down: gravity = 10", "up: normal = 10",
                "left: magnetic = 8", "right: friction = 2"]),
    # ---- Year 10: Newton's laws and F = ma ----
    "car-cruising": dict(
        year=10, title="A car cruising", scene="car", motion="constant-right", mass=1000,
        text="A 1000 kg car drives at a steady 60 km/h on a flat road.",
        forces=["down: weight = 10000", "up: normal = 10000", "right: driving = 500",
                "left: air-resistance = 300, friction = 200"]),
    "rocket-liftoff": dict(
        year=10, title="A rocket at lift-off", scene="rocket", motion="speeding-up",
        mass=80,
        text="An 80 kg model rocket lifts off. The engine gives a thrust of 1200 N and "
             "the rocket's weight is 800 N.",
        forces=["up: thrust = 1200", "down: weight = 800"]),
    "car-braking": dict(
        year=10, title="A car braking hard", scene="car", motion="slowing-right",
        mass=1000,
        text="A 1000 kg car brakes hard. Braking (friction) gives 2500 N and air "
             "resistance 500 N.",
        forces=["down: weight = 10000", "up: normal = 10000",
                "left: braking = 2500, air-resistance = 500"]),
    "tug-of-war": dict(
        year=10, title="Two pushes on a box", scene="box", motion="starting-right",
        mass=10,
        text="Two students push a 10 kg box from opposite sides: 80 N to the right and "
             "50 N to the left. Friction is too small to matter.",
        forces=["down: weight = 100", "up: normal = 100", "right: push = 80",
                "left: push = 50"]),
    "parachute-opening": dict(
        year=10, title="Opening the parachute", scene="parachutist",
        motion="slowing-down", mass=80,
        text="An 80 kg skydiver opens the parachute. Just after it opens, the air "
             "resistance is 1200 N and the weight is 800 N.",
        forces=["down: weight = 800", "up: air-resistance = 1200"]),
    "plane-cruising": dict(
        year=10, title="A plane cruising", scene="plane", motion="constant-right",
        mass=50000,
        text="A 50 000 kg plane flies level at a steady speed.",
        forces=["down: weight = 500000", "up: lift = 500000", "right: thrust = 80000",
                "left: drag = 80000"]),
    "lift-off-crate": dict(
        year=10, title="Lifting a crate with a crane", scene="hanging",
        motion="starting-up", mass=200,
        text="A crane lifts a 200 kg crate off the ground. The tension in the cable is "
             "2400 N and the weight is 2000 N.",
        forces=["up: tension = 2400", "down: weight = 2000"]),
    # ---- ramps (Year 10) ----
    "ramp-at-rest": dict(
        year=10, title="A box resting on a ramp", scene="ramp", angle=30,
        motion="rest", mass=10,
        text="A 10 kg box sits still on a 30° ramp. Its weight is 100 N. Friction stops "
             "it sliding.",
        forces=["down: weight = 100", "away: normal = 86.6", "up-slope: friction = 50"]),
    "ramp-smooth": dict(
        year=10, title="A box sliding down a smooth ramp", scene="ramp", angle=30,
        motion="speeding-down-slope", mass=10,
        text="A 10 kg box slides down a smooth (frictionless) 30° ramp. Its weight is "
             "100 N.",
        forces=["down: weight = 100", "away: normal = 86.6"]),
    "ramp-sliding-steady": dict(
        year=10, title="A box sliding down at a steady speed", scene="ramp", angle=30,
        motion="constant-down-slope", mass=10,
        text="A 10 kg box slides down a rough 30° ramp at a steady speed. Its weight is "
             "100 N.",
        forces=["down: weight = 100", "away: normal = 86.6", "up-slope: friction = 50"]),
    "ramp-pulled-up": dict(
        year=10, title="Pulling a box up a ramp", scene="ramp", angle=30,
        motion="constant-up-slope", mass=10,
        text="A rope parallel to the ramp pulls a 10 kg box up a rough 30° ramp at a "
             "steady speed. Its weight is 100 N and friction is 30 N.",
        forces=["down: weight = 100", "away: normal = 86.6", "up-slope: tension = 80",
                "down-slope: friction = 30"]),
    # ---- pulleys (Year 10) ----
    "atwood": dict(
        year=10, title="Two masses on a pulley", scene="pulley",
        motion={"A": "starting-up", "B": "starting-down"}, mass={"A": 2, "B": 3},
        text="A 2 kg mass (A) and a 3 kg mass (B) hang from a string over a pulley and "
             "are let go. The tension in the string is 24 N.",
        forces=["A down: weight = 20", "A up: tension = 24",
                "B down: weight = 30", "B up: tension = 24"]),
    "table-pulley-smooth": dict(
        year=10, title="A block pulled across a smooth table", scene="table-pulley",
        motion={"A": "starting-right", "B": "starting-down"}, mass={"A": 3, "B": 1},
        text="A 3 kg block (A) on a smooth table is pulled by a 1 kg hanging mass (B). "
             "The tension in the string is 7.5 N.",
        forces=["A down: weight = 30", "A up: normal = 30", "A right: tension = 7.5",
                "B down: weight = 10", "B up: tension = 7.5"]),
    "pulley-system-2": dict(
        year=7, title="A load on a single moving pulley", scene="block-and-tackle", strands=2,
        motion="rest",
        text="A 100 N load hangs still from a moving pulley. Two sections of rope hold it up, "
             "so each pulls up with 50 N.",
        forces=["down: gravity = 100", "up: tension = 50, tension = 50"]),
    "pulley-system-4": dict(
        year=7, title="Lifting a load with four rope sections", scene="block-and-tackle",
        strands=4, motion="constant-up",
        text="A 400 N load is lifted at a steady speed with a pulley system. Four sections of "
             "rope hold it up.",
        forces=["down: gravity = 400",
                "up: tension = 100, tension = 100, tension = 100, tension = 100"]),
    "pulley-system-3-lift": dict(
        year=10, title="A pulley system speeding a load up", scene="block-and-tackle",
        strands=3, motion="starting-up", mass=30,
        text="A 30 kg load (weight 300 N) hangs from a pulley system with three rope sections. "
             "The rope is pulled so the tension is 120 N, and the load starts to rise.",
        forces=["down: weight = 300", "up: tension = 120, tension = 120, tension = 120"]),
    "ramp-pulley": dict(
        year=10, title="Pulled up a ramp by a hanging mass", scene="ramp-pulley", angle=30,
        motion={"A": "starting-up-slope", "B": "starting-down"}, mass={"A": 2, "B": 3},
        text="A 2 kg block (A) on a smooth 30° ramp is joined by a string over a pulley to a "
             "3 kg hanging mass (B). They are let go. The tension in the string is 18 N.",
        forces=["A down: weight = 20", "A away: normal = 17.3", "A up-slope: tension = 18",
                "B down: weight = 30", "B up: tension = 18"]),
    "ramp-pulley-steady": dict(
        year=10, title="Pulled up a rough ramp at a steady speed", scene="ramp-pulley", angle=30,
        motion={"A": "constant-up-slope", "B": "constant-down"}, mass={"A": 4, "B": 3},
        text="A 4 kg block (A) is pulled up a rough 30° ramp at a steady speed by a 3 kg "
             "hanging mass (B). Friction on A is 10 N.",
        forces=["A down: weight = 40", "A away: normal = 34.6", "A up-slope: tension = 30",
                "A down-slope: friction = 10", "B down: weight = 30", "B up: tension = 30"]),
}

# ---------------------------------------------------------------------------
# reading force lists
# ---------------------------------------------------------------------------

NUMBER_RE = re.compile(r"(\d+(?:\.\d+)?)")
BODY_RE = re.compile(r"^\s*([AaBb])\s+(.*)$")


class ForceError(ValueError):
    pass


def force_key(name):
    key = re.sub(r"[\s_]+", "-", name.strip().lower()).strip("-")
    key = FORCE_ALIASES.get(key, key)
    if key not in FORCE_TYPES and key.endswith("-force"):
        key = FORCE_ALIASES.get(key[:-6], key[:-6])
    if key not in FORCE_TYPES:
        raise ForceError('unknown force "%s" (see the list on the forces page)' % name.strip())
    return key


def direction_key(word):
    word = re.sub(r"[\s_]+", "-", word.strip().lower())
    word = DIRECTION_ALIASES.get(word, word)
    if word not in DIRECTIONS:
        raise ForceError('unknown direction "%s" (use up, down, left, right, or on a ramp '
                         'up-slope, down-slope, away or into)' % word)
    return word


def parse_item(text, direction=None):
    """``"friction = 200"`` or ``"gravity 500 down ?"`` -> a force dict.

    ``?`` marks the missing force (missing mode); ``!`` marks a force that is
    given (drawn and locked) in build mode.
    """
    raw = text.strip()
    match = NUMBER_RE.search(raw)
    if not match:
        raise ForceError('"%s" needs a size in newtons, e.g. friction = 200' % raw)
    before, after = raw[:match.start()], raw[match.end():]
    flags = before + after
    name = re.sub(r"[=:?!]", " ", before).strip()
    rest = re.sub(r"[=:?!]", " ", after)
    rest = re.sub(r"\bN\b|\bnewtons?\b", " ", rest, flags=re.IGNORECASE).strip()
    if rest:
        direction = direction_key(rest)
    if not name:
        raise ForceError('"%s" needs the name of a force' % raw)
    if direction is None:
        raise ForceError('"%s" needs a direction (e.g. "down: gravity = 500")' % raw)
    key = force_key(name)
    value = float(match.group(1))
    if value == int(value):
        value = int(value)
    label, group, contact, colour = FORCE_TYPES[key]
    return {"type": key, "label": label, "group": group, "contact": contact,
            "colour": colour, "dir": direction, "value": value, "body": None,
            "missing": "?" in flags, "given": "!" in flags}


def parse_force_line(direction, text, body=None):
    """``"left"``, ``"air-resistance = 300, friction = 200"`` -> list of forces."""
    direction = direction_key(direction)
    out = [parse_item(part, direction) for part in re.split(r"[,;]", text) if part.strip()]
    for f in out:
        f["body"] = body
    return out


def parse_start(text, body=None):
    """``"gravity = 20 down, normal = 5 up"`` -> list of forces (each needs a
    direction).  ``none`` gives an empty list."""
    if text.strip().lower() in ("none", "empty", "nothing", ""):
        return []
    out = []
    for part in re.split(r"[,;]", text):
        if part.strip():
            item = parse_item(part)
            item["missing"] = item["given"] = False
            item["body"] = body
            out.append(item)
    return out


def split_key(key):
    """``"A up"`` -> ``("A", "up")``; ``"left"`` -> ``(None, "left")``."""
    match = BODY_RE.match(key)
    if match:
        return match.group(1).upper(), match.group(2).strip().lower()
    return None, key.strip().lower()


def parse_spec(spec):
    """A bank line ``"A up: tension = 24"`` -> list of forces."""
    key, _, items = spec.partition(":")
    body, direction = split_key(key)
    return parse_force_line(direction, items, body)


def net_of(forces, body, frame, theta):
    x = y = 0.0
    for f in forces:
        if f["body"] != body:
            continue
        cx, cy = components(f["dir"], f["value"], frame, theta)
        x += cx
        y += cy
    return round(x, 6), round(y, 6)


def sign(v, tol=1e-9):
    return (v > tol) - (v < -tol)


def nice_ceiling(value):
    """The next 'nice' number (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8 x 10^n)."""
    if value <= 0:
        return 10
    power = 1
    while power * 10 <= value:
        power *= 10
    while power > value:
        power /= 10
    for m in (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10):
        if m * power >= value - 1e-9:
            out = m * power
            return int(out) if out == int(out) else round(out, 6)
    return value


def nice_floor_step(value):
    """The biggest 1, 2 or 5 x 10^n that is not more than value."""
    power = 1.0
    while power * 10 <= value:
        power *= 10
    while power > value:
        power /= 10
    for m in (5, 2, 1):
        if m * power <= value + 1e-9:
            out = m * power
            return int(out) if out == int(out) else round(out, 6)
    return power


def step_for(values, top):
    """A stepper step that every value is a multiple of (from 1, 2, 5 x 10^n),
    no bigger than a tenth of the scale.  If that step would be tiny (e.g.
    86.6 N on a ramp), a round step is used instead and odd sizes are typed."""
    tenths = [int(round(v * 10)) for v in values if v]
    if not tenths:
        return nice_ceiling(top / 20)
    common = 0
    for t in tenths:
        common = gcd(common, t)
    best = 0.1
    for candidate in (0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000,
                      5000, 10000, 20000, 50000, 100000):
        c10 = int(round(candidate * 10))
        if common % c10 == 0 and candidate <= max(top / 10, 0.1):
            best = candidate
    if best < top / 200:
        best = nice_floor_step(top / 50)
    return int(best) if best == int(best) else best


# ---------------------------------------------------------------------------
# the node
# ---------------------------------------------------------------------------

class forces_node(nodes.General, nodes.Element):
    """The widget; forces.js draws it from the data-frc config."""


def visit_forces_html(self, node):
    # Base64, as moonseasons does, so the answers are not plain text in the page.
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-frc="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded))


def depart_forces_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# the directive
# ---------------------------------------------------------------------------

def choice(values, aliases=None):
    def convert(argument):
        text = (argument or "").strip().lower()
        text = (aliases or {}).get(text, text)
        return directives.choice(text, values)
    return convert


def year_level(argument):
    text = re.sub(r"[^0-9]", "", argument or "")
    if not text or not 7 <= int(text) <= 12:
        raise ValueError("expected a year level from 7 to 12")
    return int(text)


def positive_number(argument):
    value = float((argument or "").strip())
    if value <= 0:
        raise ValueError("expected a number bigger than 0")
    return int(value) if value == int(value) else value


def word_list(text):
    return [w.strip() for w in re.split(r"[,\n]+", text or "") if w.strip()]


def _number(text):
    number = NUMBER_RE.search(text or "")
    if not number:
        return None
    v = float(number.group(1))
    return int(v) if v == int(v) else v


class ForcesDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        "title": directives.unchanged,
        "mode": choice(("build", "analyse", "missing", "show"),
                       {"analyze": "analyse", "analysis": "analyse", "draw": "build",
                        "missing-force": "missing", "demo": "show", "explain": "show"}),
        "year-level": year_level,
        "counts": choice(("live", "check", "none")),
        "values": choice(("exact", "relative")),
        "test-motion": directives.flag,
        "contact": directives.flag,
        "components": choice(("button", "show", "none")),
        "palette": directives.unchanged,
        "max": positive_number,
        "step": positive_number,
        "no-questions": directives.flag,
        "no-hints": directives.flag,
        "no-solution": directives.flag,
        "no-png": directives.flag,
        "no-badge": directives.flag,
        "class": directives.class_option,
    }

    def _warn(self, message, *args, line=None):
        logger.warning("forces: " + message, *args,
                       location=(self.env.docname, line) if line else self.get_location())

    # ---- content ----
    def _read_content(self):
        data = {"scene": None, "env": None, "poles": None, "motions": {}, "text": "",
                "goal": "", "masses": {}, "forces": [], "start": None, "title": "",
                "year": None, "angle": None, "strands": None}
        for offset, raw in enumerate(self.content):
            line = raw.strip()
            lineno = self.content_offset + offset + 1
            if not line or line.startswith("#"):
                continue
            rawkey, sep, value = line.partition(":")
            body, key = split_key(rawkey)
            key = re.sub(r"\s+", "-", key)
            value = value.strip()
            bare = re.sub(r"\s+", "-", line.lower())
            try:
                if not sep and bare in BANK:
                    self._load_bank(data, bare)
                elif key in ("scenario", "use"):
                    name = re.sub(r"\s+", "-", value.lower())
                    if name not in BANK:
                        raise ForceError('unknown scenario "%s" (see the list on the forces '
                                         'page)' % value)
                    self._load_bank(data, name)
                elif key in ("scene", "object"):
                    name = re.sub(r"\s+", "-", value.lower())
                    name = SCENE_ALIASES.get(name, name)
                    if name not in SCENES:
                        raise ForceError('unknown scene "%s" (use %s)' % (value, ", ".join(SCENES)))
                    data["scene"] = name
                elif key in ("env", "environment", "background"):
                    name = re.sub(r"\s+", "-", value.lower())
                    if name not in ENVS:
                        raise ForceError('unknown env "%s" (use %s)' % (value, ", ".join(ENVS)))
                    data["env"] = name
                elif key == "poles":
                    name = value.strip().lower()
                    if name not in POLES:
                        raise ForceError('unknown poles "%s" (use attract or repel)' % value)
                    data["poles"] = name
                elif key in ("angle", "slope-angle"):
                    angle = _number(value)
                    if angle is None or not 5 <= angle <= 60:
                        raise ForceError("angle: needs a number of degrees from 5 to 60")
                    data["angle"] = angle
                elif key in ("strands", "rope-sections", "sections", "supporting-ropes"):
                    n = _number(value)
                    if n is None or n != int(n) or not MIN_STRANDS <= n <= MAX_STRANDS:
                        raise ForceError("strands: needs a whole number from %d to %d"
                                         % (MIN_STRANDS, MAX_STRANDS))
                    data["strands"] = int(n)
                elif key == "motion":
                    motion_text, _, text = value.partition("|")
                    data["motions"][body or "*"] = parse_motion(motion_text)
                    if text.strip():
                        data["text"] = text.strip()
                elif key in ("text", "prompt", "question", "description"):
                    data["text"] = value
                elif key in ("goal", "task"):
                    data["goal"] = value
                elif key == "mass":
                    if body is None and "=" in value:
                        for part in re.split(r"[,;]", value):
                            who, _, amount = part.partition("=")
                            who = who.strip().upper()
                            m = _number(amount)
                            if who not in ("A", "B") or not m:
                                raise ForceError("mass: should be like mass: A = 2, B = 3")
                            data["masses"][who] = m
                    else:
                        m = _number(value)
                        if not m:
                            raise ForceError("mass: needs a number of kilograms, e.g. mass: 80")
                        data["masses"][body or "*"] = m
                elif key in DIRECTIONS or key in DIRECTION_ALIASES:
                    if data.get("_from_bank"):
                        # forces written in the content replace the scenario's forces
                        data["forces"] = []
                        data["_from_bank"] = False
                    for f in parse_force_line(key, value, body):
                        f["_line"] = lineno
                        data["forces"].append(f)
                elif key == "start":
                    if data["start"] is None or data.get("_start_bank"):
                        data["start"] = []
                        data["_start_bank"] = False
                    data["start"].extend(parse_start(value, body))
                else:
                    raise ForceError('cannot read this line (it should start with scene:, '
                                     'motion:, mass:, angle:, up:, down:, left:, right:, '
                                     'start: or scenario:)')
            except (ForceError, ValueError) as error:
                self._warn("%s - line ignored: %s", error, line, line=lineno)
        data.pop("_from_bank", None)
        data.pop("_start_bank", None)
        return data

    def _load_bank(self, data, key):
        entry = BANK[key]
        data["scene"] = entry["scene"]
        motion = entry["motion"]
        if isinstance(motion, dict):
            data["motions"] = {b: parse_motion(m) for b, m in motion.items()}
        else:
            data["motions"] = {"*": parse_motion(motion)}
        mass = entry.get("mass")
        if isinstance(mass, dict):
            data["masses"] = dict(mass)
        else:
            data["masses"] = {"*": mass} if mass else {}
        data["text"] = entry["text"]
        data["title"] = entry["title"]
        data["year"] = entry["year"]
        data["angle"] = entry.get("angle")
        data["strands"] = entry.get("strands")
        data["env"] = entry.get("env")
        data["poles"] = entry.get("poles")
        data["forces"] = []
        for spec in entry["forces"]:
            data["forces"].extend(parse_spec(spec))
        data["_from_bank"] = True

    def _palette(self, forces, year):
        needed = []
        for f in forces:
            if f["type"] not in needed:
                needed.append(f["type"])
        if "palette" in self.options:
            keys = []
            for word in word_list(self.options["palette"]):
                try:
                    key = force_key(word)
                except ForceError as error:
                    self._warn("%s - left out of the palette.", error)
                    continue
                if key not in keys:
                    keys.append(key)
        else:
            keys = list(DEFAULT_PALETTE)
            # use the answer's word for gravity / weight
            if "weight" in needed or (year >= 10 and "gravity" not in needed):
                keys[keys.index("gravity")] = "weight"
        for k in needed:
            if k not in keys:
                keys.append(k)
        if len(keys) > 14:
            # drop forces that are not in the answer first, so the task can
            # always be done
            spare = 14 - len([k for k in keys if k in needed])
            dropped = [k for k in keys if k not in needed][max(spare, 0):]
            keys = [k for k in keys if k not in dropped]
            self._warn("the palette has too many forces (14 at most); left out: %s.",
                       ", ".join(dropped))
        return [{"type": k, "label": FORCE_TYPES[k][0], "group": FORCE_TYPES[k][1],
                 "contact": FORCE_TYPES[k][2], "colour": FORCE_TYPES[k][3]} for k in keys]

    def _resolve_bodies(self, forces, body_ids, where):
        """Give every force its object, dropping any that cannot be placed."""
        multi = len(body_ids) > 1
        out = []
        for f in forces:
            line = f.pop("_line", None)
            if multi:
                if f["body"] not in body_ids:
                    self._warn("%s (%s) needs A or B in front, e.g. \"A up: tension = 20\" - "
                               "ignored.", f["label"], where, line=line)
                    continue
            else:
                if f["body"] is not None:
                    self._warn("%s: there is only one object here, so \"%s\" is ignored.",
                               f["label"], f["body"], line=line)
                f["body"] = "main"
            out.append(f)
        return out

    def run(self):
        data = self._read_content()
        mode = self.options.get("mode", "build")
        title = (self.arguments[0] if self.arguments else
                 self.options.get("title", "") or data["title"]).strip()
        year = self.options.get("year-level", data["year"] or 7)
        scene = data["scene"] or "box"
        body_ids = SCENE_BODIES.get(scene, ("main",))
        multi = len(body_ids) > 1
        ramp = scene in RAMP_SCENES
        theta = (data["angle"] or DEFAULT_ANGLE) if ramp else 0
        if data["angle"] and not ramp:
            self._warn("angle: is only used with scene: ramp or ramp-pulley - ignored.")

        if not data["scene"]:
            self._warn("no scene: given, so a box is drawn.")
        strands = None
        if scene == "block-and-tackle":
            strands = data["strands"] or MIN_STRANDS
        elif data["strands"]:
            self._warn("strands: is only used with scene: block-and-tackle - ignored.")

        forces = self._resolve_bodies(data["forces"], body_ids, "a force")
        start = None
        if data["start"] is not None:
            start = self._resolve_bodies(data["start"], body_ids, "start:")
        for group in (forces, start or []):
            for f in list(group):
                if f["dir"] in SLOPE_DIRS and frame_of(scene, f["body"]) != "slope":
                    self._warn("%s: %s is only a direction for an object on a ramp - ignored.",
                               f["label"], f["dir"])
                    group.remove(f)

        if not forces:
            self._warn("no forces are given (e.g. down: gravity = 500), so there is "
                       "nothing to check.")
        if strands:
            ups = [f for f in forces if f["group"] == "tension" and f["dir"] == "up"]
            if forces and len(ups) != strands:
                self._warn("strands: %d means %d tension arrows up (one for each rope section), "
                           "but the content has %d.", strands, strands, len(ups))
            elif len({f["value"] for f in ups}) > 1:
                self._warn("the rope sections should all have the same tension (it is one rope).")
        if len(forces) > MAX_FORCES:
            self._warn("only the first %d forces are used.", MAX_FORCES)
            forces = forces[:MAX_FORCES]

        # missing and given marks
        if mode == "missing":
            if not any(f["missing"] for f in forces):
                self._warn(":mode: missing needs a force marked with ? (e.g. right: push = "
                           "100 ?) - the last force is used as the missing one.")
                if forces:
                    forces[-1]["missing"] = True
        else:
            if any(f["missing"] for f in forces):
                self._warn("? (missing force) is only used with :mode: missing - ignored.")
            for f in forces:
                f["missing"] = False
        if mode != "build":
            for f in forces:
                f["given"] = False

        if start is not None and mode != "build":
            self._warn("start: is only used with :mode: build - ignored.")
            start = None

        # tolerance for "balanced": ramp sizes are rounded (86.6 N)
        values = [f["value"] for f in forces]
        tol = 0.01 * max(values or [1]) if ramp else 1e-6

        # motions and masses for each object
        motions = data["motions"]
        masses = data["masses"]
        if multi:
            star = motions.get("*")
            if star and star["change"] != "none" and not all(b in motions for b in body_ids):
                self._warn('give each object its own motion (e.g. "A motion: starting-up" '
                           'and "B motion: starting-down").')
            if "*" in masses:
                self._warn('give each object its own mass (e.g. "mass: A = 2, B = 3") - '
                           'the mass is ignored.')
        bodies = []
        for b in body_ids:
            frame = frame_of(scene, b)
            motion = motions.get(b) or motions.get("*")
            if motion and motion["travel"]:
                if frame == "slope" and motion["travel"] not in ("up-slope", "down-slope"):
                    self._warn("on a ramp the motion should be up-slope or down-slope (e.g. "
                               "constant-down-slope) - \"%s\" ignored.", motion["key"])
                    motion = None
                elif frame != "slope" and motion["travel"] in SLOPE_DIRS:
                    self._warn("%s is only used for an object on a ramp - ignored.",
                               motion["key"])
                    motion = None
            mass = masses.get(b) if multi else masses.get("*")
            if mass is not None and year < 10:
                self._warn("mass: is only used with :year-level: 10 (for a = F/m) - ignored.")
                mass = None
            noun = ("mass " + b) if multi else SCENE_NOUNS.get(scene, "object")
            if scene in ("table-pulley", "ramp-pulley") and b == "A":
                noun = "block A"
            bodies.append({"id": b, "name": b if multi else "", "noun": noun,
                           "frame": frame, "mass": mass, "motion": motion,
                           "net": list(net_of(forces, b, frame, theta))})
            if motion is None and mode == "build" and forces:
                self._warn("no motion: given%s, so students cannot tell what the forces "
                           "should do (e.g. motion: rest or motion: constant-right).",
                           " for " + b if multi else "")
            elif motion is not None and mode != "analyse":
                # (in analyse mode the motion is only where it starts: the change is
                # what the student works out from the forces)
                need = expected_net(motion, frame, theta)
                nx, ny = bodies[-1]["net"]
                if need is not None and forces and (sign(nx, tol), sign(ny, tol)) != need:
                    self._warn('the forces%s (net %s N %s, %s N %s) do not match the motion '
                               '"%s".', " on " + b if multi else "", _num(nx),
                               "along the slope" if frame == "slope" else "across",
                               _num(ny), "out of the slope" if frame == "slope" else "up",
                               motion["key"])

        if multi and year >= 10:
            with_mass = [bd["id"] for bd in bodies if bd["mass"]]
            if len(with_mass) == 1:
                self._warn("only %s has a mass, so %s (e.g. \"mass: A = 2, B = 3\").",
                           with_mass[0],
                           "there is no acceleration question" if with_mass[0] != bodies[0]["id"]
                           else "A and B's accelerations cannot be compared")
        accel = year >= 10 and mode in ("build", "analyse") and bool(bodies[0]["mass"])
        if accel and multi:
            rates = [math.hypot(*[v if abs(v) > tol else 0 for v in bd["net"]]) / bd["mass"]
                     for bd in bodies if bd["mass"]]
            if len(rates) == 2 and abs(rates[0] - rates[1]) > 0.02 * max(rates + [0.01]):
                self._warn("A and B are joined, so they should have the same acceleration, "
                           "but the forces give %.3g and %.3g m/s².", rates[0], rates[1])

        # ---- scales: each world axis has its own, so small sideways forces (e.g.
        # 200 N of friction) still show next to a big weight (e.g. 10 000 N).  On a
        # ramp both share one, as the arrows are at angles.
        everything = forces + (start or [])
        scale, step = {}, {}
        groups = ((("x", ("left", "right")), ("y", ("up", "down"))) if not ramp
                  else (("x", DIRECTIONS), ("y", DIRECTIONS)))
        for axis, dirs in groups:
            vals = [f["value"] for f in everything if f["dir"] in dirs]
            if "max" in self.options:
                top = self.options["max"]
                if vals and top < max(vals):
                    self._warn(":max: %s is smaller than the biggest force (%s N) - raised.",
                               _num(top), _num(max(vals)))
                    top = nice_ceiling(max(vals))
            else:
                top = nice_ceiling(max(vals) * MAX_LEN_FACTOR) if vals else None
            scale[axis] = top
            step[axis] = self.options.get("step") or (step_for(vals, top) if vals else None)
        if scale["x"] is None and scale["y"] is None:
            scale = {"x": 10, "y": 10}
            step = {"x": 1, "y": 1}
        for a, b in (("x", "y"), ("y", "x")):
            if scale[a] is None:
                scale[a], step[a] = scale[b], step[b]

        if mode == "build":
            default_values = "exact" if year >= 10 else "relative"
        else:
            default_values = "exact"
        counts_default = {"build": "live", "analyse": "none", "missing": "check",
                          "show": "live"}[mode]

        if data["text"]:
            text = data["text"]
        else:
            text = " ".join(motion_sentence(bd["motion"], bd["noun"]).replace(
                "The mass", "Mass").replace("The block", "Block")
                for bd in bodies if bd["motion"])

        components_mode = self.options.get("components", "none")
        if components_mode != "none" and not ramp:
            self._warn(":components: is only used with scene: ramp or ramp-pulley - ignored.")
            components_mode = "none"

        config = {
            "title": title,
            "mode": mode,
            "year": year,
            "scene": scene,
            "env": data["env"],
            "poles": data["poles"],
            "angle": theta,
            "strands": strands,
            "bodies": bodies,
            "text": text,
            "goal": data["goal"],
            "accel": accel,
            "tol": tol,
            "forces": forces,
            "start": start or [],
            "palette": self._palette(forces, year) if mode in ("build", "missing") else [],
            "counts": self.options.get("counts", counts_default),
            "values": self.options.get("values", default_values),
            "max": scale,
            "step": step,
            "testMotion": "test-motion" in self.options or mode == "show",
            "contact": "contact" in self.options,
            "components": components_mode,
            "questions": "no-questions" not in self.options and mode != "show",
            "hints": "no-hints" not in self.options,
            "noSolution": "no-solution" in self.options,
            "noPng": "no-png" in self.options,
            "badge": "no-badge" not in self.options,
        }

        node = forces_node()
        node["classes_html"] = ["frc-block"] + list(self.options.get("class", []))
        node["config"] = config

        # Shown by non-HTML builders, and in HTML until the script runs.
        fallback = nodes.container(classes=["frc-fallback"])
        fallback += nodes.paragraph(
            text=(title + ": " if title else "") + (text or "a force diagram")
            + " (An interactive force diagram - it needs JavaScript.)")
        if mode != "build":
            shown = [f for f in forces if not f["missing"]]
            if shown:
                blist = nodes.bullet_list()
                for f in shown:
                    item = nodes.list_item()
                    item += nodes.paragraph(text="%s%s: %s N %s" % (
                        f["body"] + " - " if multi else "", f["label"], _num(f["value"]),
                        f["dir"]))
                    blist += item
                fallback += blist
        node += fallback

        self.add_name(node)
        self.state.document.settings.record_dependencies.add(__file__)
        return [node]


def _num(v):
    return ("%g" % v) if isinstance(v, float) else str(v)


# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it.
_PAGE_MARKERS = ("frc-block",)
_PAGE_ASSETS = (
    ("css", "forces.css", dict()),
    ("js", "forces.js", dict(defer="defer")),
)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def _check_bank():
    """Every built-in scenario must read and match its motion."""
    for key, entry in BANK.items():
        scene = entry["scene"]
        if scene not in SCENES:
            raise ValueError("forces: built-in scenario %s has an unknown scene" % key)
        theta = entry.get("angle", DEFAULT_ANGLE) if scene in RAMP_SCENES else 0
        forces = []
        for spec in entry["forces"]:
            forces.extend(parse_spec(spec))
        body_ids = SCENE_BODIES.get(scene, ("main",))
        if len(body_ids) == 1:
            for f in forces:
                f["body"] = "main"
        tol = 0.01 * max(f["value"] for f in forces) if scene in RAMP_SCENES else 1e-6
        motion = entry["motion"]
        for b in body_ids:
            frame = frame_of(scene, b)
            m = parse_motion(motion[b] if isinstance(motion, dict) else motion)
            need = expected_net(m, frame, theta)
            nx, ny = net_of(forces, b, frame, theta)
            if need is not None and (sign(nx, tol), sign(ny, tol)) != need:
                raise ValueError("forces: built-in scenario %s does not match its motion" % key)


_check_bank()      # checked when Sphinx loads the extension


def setup(app):
    app.add_node(
        forces_node,
        html=(visit_forces_html, depart_forces_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("forces", ForcesDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
