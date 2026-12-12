"""energy - a Sphinx directive for Year 8-10 energy transfers, Sankey diagrams,
energy transformation chains, and conservation of energy simulations.

Modes:
    sankey   Proportional Sankey diagram (tasks: build, analyse, missing)
    chain    Multi-step energy transformation chain (build or analyse)
    coaster  Interactive roller-coaster conservation of energy simulator

Example:
    .. energy:: Incandescent light bulb
        :mode: sankey
        :task: analyse

        scenario: incandescent-bulb

    .. energy::
        :mode: coaster

        scenario: coaster-friction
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
# Energy types: key -> (label, colour)
# ---------------------------------------------------------------------------

ENERGY_TYPES = {
    "chemical": ("Chemical", "#16a34a"),
    "electrical": ("Electrical", "#eab308"),
    "kinetic": ("Kinetic", "#2563eb"),
    "gpe": ("Gravitational potential", "#7c3aed"),
    "elastic": ("Elastic potential", "#0891b2"),
    "thermal": ("Thermal (heat)", "#dc2626"),
    "light": ("Light", "#f59e0b"),
    "sound": ("Sound", "#db2777"),
    "nuclear": ("Nuclear", "#4f46e5"),
}

ENERGY_ALIASES = {
    "chem": "chemical",
    "electric": "electrical", "electricity": "electrical",
    "movement": "kinetic", "motion": "kinetic", "ke": "kinetic",
    "gravitational": "gpe", "gravitational-potential": "gpe", "gravity": "gpe",
    "potential": "gpe",
    "elastic-potential": "elastic", "spring": "elastic", "strain": "elastic",
    "heat": "thermal", "warmth": "thermal",
    "radiant": "light", "solar": "light", "electromagnetic": "light",
    "acoustic": "sound", "noise": "sound",
    "atomic": "nuclear",
}

DEFAULT_PALETTE = (
    "chemical", "electrical", "kinetic", "gpe", "elastic",
    "thermal", "light", "sound",
)

# ---------------------------------------------------------------------------
# Built-in scenarios
# ---------------------------------------------------------------------------

BANK = {
    # ---- Sankey scenarios ----
    # Values are rounded classroom figures, chosen so the efficiencies are
    # realistic and the smallest flows are still visible on the diagram.
    "incandescent-bulb": dict(
        mode="sankey", title="Incandescent light bulb",
        device="Incandescent bulb", unit="J",
        text="An incandescent light bulb receives 100 J of electrical energy. Its thin wire "
             "filament glows white-hot, so only 10 J leaves as useful light. The other 90 J is "
             "wasted as thermal energy that heats the bulb and the air around it.",
        input="electrical = 100",
        useful=["light = 10"],
        wasted=["thermal = 90"],
    ),
    "led-bulb": dict(
        mode="sankey", title="LED light bulb",
        device="LED bulb", unit="J",
        text="An LED bulb receives 100 J of electrical energy. 40 J becomes useful light and "
             "60 J is wasted as thermal energy, mostly in the bulb's base. That is four times "
             "as much light as an incandescent bulb gives from the same energy.",
        input="electrical = 100",
        useful=["light = 40"],
        wasted=["thermal = 60"],
    ),
    "petrol-car": dict(
        mode="sankey", title="Petrol car engine",
        device="Petrol engine", unit="J",
        text="A petrol car engine releases 1000 J of chemical energy from its fuel. Only 250 J "
             "becomes useful kinetic energy that moves the car. 700 J is wasted as thermal "
             "energy in the engine, radiator and exhaust, and 50 J is wasted as sound.",
        input="chemical = 1000",
        useful=["kinetic = 250"],
        wasted=["thermal = 700", "sound = 50"],
    ),
    "electric-car": dict(
        mode="sankey", title="Electric car motor",
        device="Electric motor", unit="J",
        text="An electric car's motor receives 1000 J of electrical energy from its battery. "
             "850 J becomes useful kinetic energy that moves the car. 130 J is wasted as "
             "thermal energy in the motor and wires, and 20 J is wasted as sound.",
        input="electrical = 1000",
        useful=["kinetic = 850"],
        wasted=["thermal = 130", "sound = 20"],
    ),
    "solar-panel": dict(
        mode="sankey", title="Solar panel",
        device="Solar panel", unit="J",
        text="200 J of light energy from the Sun reaches a rooftop solar panel. 40 J is "
             "transformed into useful electrical energy. 20 J of light is reflected off the "
             "glass and 140 J is wasted as thermal energy that heats the panel.",
        input="light = 200",
        useful=["electrical = 40"],
        wasted=["thermal = 140", "light (reflected) = 20"],
    ),
    "hydro-dam": dict(
        mode="sankey", title="Hydroelectric power station",
        device="Turbine & generator", unit="J",
        text="Water falling from a dam supplies 1000 J of gravitational potential energy to a "
             "turbine and generator. 850 J becomes useful electrical energy. 120 J is wasted as "
             "thermal energy (friction in the turbine and generator) and 30 J as sound.",
        input="gpe = 1000",
        useful=["electrical = 850"],
        wasted=["thermal = 120", "sound = 30"],
    ),
    "toaster": dict(
        mode="sankey", title="Electric toaster",
        device="Toaster", unit="J",
        text="A toaster receives 400 J of electrical energy. 300 J of thermal energy usefully "
             "toasts the bread. 60 J of thermal energy is wasted heating the toaster case and "
             "the air, 30 J is wasted as light from the glowing elements and 10 J as sound.",
        input="electrical = 400",
        useful=["thermal (bread) = 300"],
        wasted=["thermal (case & air) = 60", "light = 30", "sound = 10"],
    ),
    "hairdryer": dict(
        mode="sankey", title="Hairdryer",
        device="Hairdryer", unit="J",
        text="A hairdryer receives 600 J of electrical energy. It gives 360 J of useful thermal "
             "energy (hot air) and 150 J of useful kinetic energy (moving air). 50 J is wasted "
             "as sound and 40 J as thermal energy that heats the casing.",
        input="electrical = 600",
        useful=["thermal (hot air) = 360", "kinetic (moving air) = 150"],
        wasted=["sound = 50", "thermal (casing) = 40"],
    ),
    "television": dict(
        mode="sankey", title="Television",
        device="TV", unit="J",
        text="A television receives 200 J of electrical energy. 70 J becomes useful light from "
             "the screen and 10 J becomes useful sound from the speakers. The remaining 120 J "
             "is wasted as thermal energy, which is why the back of a TV feels warm.",
        input="electrical = 200",
        useful=["light (screen) = 70", "sound (speakers) = 10"],
        wasted=["thermal = 120"],
    ),
    "wind-turbine": dict(
        mode="sankey", title="Wind turbine",
        device="Wind turbine", unit="J",
        text="Moving air carries 1000 J of kinetic energy into the blades of a wind turbine. "
             "400 J is transformed into useful electrical energy. 500 J stays as kinetic energy "
             "in the air that keeps moving past the blades, 80 J is wasted as thermal energy in "
             "the gearbox and generator, and 20 J as sound.",
        input="kinetic (wind) = 1000",
        useful=["electrical = 400"],
        wasted=["kinetic (air leaving) = 500", "thermal = 80", "sound = 20"],
    ),
    "cyclist": dict(
        mode="sankey", title="Riding a bicycle",
        device="Cyclist's body", unit="J",
        text="A cyclist's muscles use 1000 J of chemical energy from food. Only 200 J becomes "
             "useful kinetic energy of the bike and rider. 750 J is wasted as thermal energy "
             "(body heat, which is why riders get hot and sweaty) and 50 J as thermal energy "
             "from friction in the chain, tyres and air.",
        input="chemical (food) = 1000",
        useful=["kinetic = 200"],
        wasted=["thermal (friction) = 50", "thermal (body heat) = 750"],
    ),
    # ---- Chain scenarios ----
    "torch": dict(
        mode="chain", title="Battery-powered torch",
        text="Trace the energy transformations in a torch from the battery to the glowing globe.",
        steps=[
            ("chemical", "Battery"),
            ("electrical", "Wires"),
            ("light", "Glowing globe"),
        ],
        wasted="thermal",
    ),
    "hydro-station": dict(
        mode="chain", title="Hydroelectric power station",
        text="Trace the energy transformations as water behind a dam generates electricity.",
        steps=[
            ("gpe", "Water stored in dam"),
            ("kinetic", "Falling water spins turbine"),
            ("electrical", "Generator output"),
        ],
        wasted="thermal",
    ),
    "coal-power": dict(
        mode="chain", title="Coal-fired power station",
        text="Trace the four energy stages from burning coal to electrical power.",
        steps=[
            ("chemical", "Coal"),
            ("thermal", "Boiler & steam"),
            ("kinetic", "Spinning turbine"),
            ("electrical", "Generator"),
        ],
        wasted="thermal",
    ),
    "bouncing-ball": dict(
        mode="chain", title="Dropping and bouncing a rubber ball",
        text="Trace how energy transforms as a ball falls, squashes on the floor, and rebounds.",
        steps=[
            ("gpe", "Held high"),
            ("kinetic", "Falling"),
            ("elastic", "Squashed on floor"),
            ("kinetic", "Rebounding upwards"),
        ],
        wasted="thermal",
    ),
    "solar-lamp": dict(
        mode="chain", title="Solar garden lamp",
        text="Trace how sunlight is captured during the day, stored, and used to light a garden lamp at night.",
        steps=[
            ("light", "Sunlight"),
            ("electrical", "Solar panel"),
            ("chemical", "Rechargeable battery"),
            ("light", "LED lamp at night"),
        ],
        wasted="thermal",
    ),
    "bow-and-arrow": dict(
        mode="chain", title="Shooting a bow and arrow upwards",
        text="Trace the energy transformations from an archer pulling back a bowstring to an arrow climbing into the sky.",
        steps=[
            ("chemical", "Archer's muscles"),
            ("elastic", "Stretched bow"),
            ("kinetic", "Flying arrow"),
            ("gpe", "Arrow at peak height"),
        ],
        wasted="sound",
    ),
    "food-to-motion": dict(
        mode="chain", title="Sunlight to running (food energy)",
        text="Trace how energy from the Sun passes through plants to power a sprinter.",
        steps=[
            ("light", "Sunlight"),
            ("chemical", "Food in plants"),
            ("kinetic", "Person running"),
        ],
        wasted="thermal",
    ),
    # ---- Roller coaster conservation scenarios ----
    "coaster-smooth": dict(
        mode="coaster", title="Roller coaster — frictionless track",
        text="Drop the coaster car from the starting hill with zero friction. Watch GPE and KE "
             "trade back and forth while Total Energy stays completely constant!",
        height=20, mass=500, friction=0,
    ),
    "coaster-friction": dict(
        mode="coaster", title="Roller coaster — with track friction",
        text="Turn on track friction and watch mechanical energy gradually transfer into thermal "
             "energy — yet GPE + KE + Thermal still equals the exact same Total Energy!",
        height=20, mass=500, friction=0.18,
    ),
}

# ---------------------------------------------------------------------------
# Parsing helpers
# ---------------------------------------------------------------------------

NUMBER_RE = re.compile(r"(\d+(?:\.\d+)?)")
PAREN_RE = re.compile(r"\(([^)]+)\)")


class EnergyError(ValueError):
    pass


def energy_key(name):
    key = re.sub(r"[\s_]+", "-", name.strip().lower()).strip("-")
    key = ENERGY_ALIASES.get(key, key)
    if key not in ENERGY_TYPES and key.endswith("-energy"):
        key = ENERGY_ALIASES.get(key[:-7], key[:-7])
    if key not in ENERGY_TYPES:
        raise EnergyError(
            'unknown energy type "%s" (use %s)' % (name.strip(), ", ".join(ENERGY_TYPES))
        )
    return key


def parse_flow_item(text):
    """Parse ``"light = 10"``, ``"thermal (air) = 80 ?"``, etc."""
    raw = text.strip()
    note = ""
    pm = PAREN_RE.search(raw)
    if pm:
        note = pm.group(1).strip()
        raw = raw[:pm.start()] + " " + raw[pm.end():]
    m = NUMBER_RE.search(raw)
    if not m:
        raise EnergyError('"%s" needs a number (e.g. light = 10)' % text.strip())
    before, after = raw[:m.start()], raw[m.end():]
    flags = before + after
    name = re.sub(r"[=:?!]", " ", before).strip()
    if not name:
        raise EnergyError('"%s" needs an energy type name' % text.strip())
    key = energy_key(name)
    val = float(m.group(1))
    if val == int(val):
        val = int(val)
    label, colour = ENERGY_TYPES[key]
    return {
        "type": key,
        "label": (re.sub(r"\s*\(.*\)$", "", label) + " (" + note + ")") if note else label,
        "baseLabel": label,
        "note": note,
        "colour": colour,
        "value": val,
        "missing": "?" in flags,
    }


def parse_flow_list(text):
    return [parse_flow_item(p) for p in re.split(r"[,;]", text) if p.strip()]


def parse_chain_steps(text):
    """Parse ``"chemical (Battery) -> electrical (Wires) -> light (Globe)"``."""
    steps = []
    for part in re.split(r"\s*->\s*|\s*→\s*", text.strip()):
        part = part.strip()
        if not part:
            continue
        note = ""
        pm = PAREN_RE.search(part)
        if pm:
            note = pm.group(1).strip()
            part = (part[:pm.start()] + " " + part[pm.end():]).strip()
        key = energy_key(part)
        label, colour = ENERGY_TYPES[key]
        steps.append({
            "type": key,
            "label": label,
            "colour": colour,
            "caption": note or label,
        })
    return steps


def _num(text):
    m = NUMBER_RE.search(text or "")
    if not m:
        return None
    v = float(m.group(1))
    return int(v) if v == int(v) else v


def choice(values, aliases=None):
    def convert(argument):
        text = (argument or "").strip().lower()
        text = (aliases or {}).get(text, text)
        return directives.choice(text, values)
    return convert


# ---------------------------------------------------------------------------
# Sphinx node & HTML writer
# ---------------------------------------------------------------------------

class energy_node(nodes.General, nodes.Element):
    """Interactive energy diagram/simulator node rendered by energy.js."""


def visit_energy_html(self, node):
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-eng="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded)
    )


def depart_energy_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# The directive
# ---------------------------------------------------------------------------

class EnergyDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        "title": directives.unchanged,
        "mode": choice(("sankey", "chain", "coaster"), {"rollercoaster": "coaster"}),
        "task": choice(("build", "analyse", "missing"), {"analyze": "analyse"}),
        "palette": directives.unchanged,
        "no-efficiency": directives.flag,
        "no-hints": directives.flag,
        "no-solution": directives.flag,
        "class": directives.class_option,
    }

    def _warn(self, message, *args, line=None):
        logger.warning(
            "energy: " + message, *args,
            location=(self.env.docname, line) if line else self.get_location(),
        )

    def _load_bank(self, data, key):
        entry = BANK[key]
        data["mode"] = entry["mode"]
        data["title"] = entry["title"]
        data["text"] = entry["text"]
        if entry["mode"] == "sankey":
            data["device"] = entry["device"]
            data["unit"] = entry.get("unit", "J")
            data["input"] = parse_flow_item(entry["input"])
            data["useful"] = [parse_flow_item(s) for s in entry["useful"]]
            data["wasted"] = [parse_flow_item(s) for s in entry["wasted"]]
        elif entry["mode"] == "chain":
            data["steps"] = [
                {
                    "type": k,
                    "label": ENERGY_TYPES[k][0],
                    "colour": ENERGY_TYPES[k][1],
                    "caption": cap,
                }
                for k, cap in entry["steps"]
            ]
            if entry.get("wasted"):
                wk = entry["wasted"]
                data["chainWasted"] = {
                    "type": wk,
                    "label": ENERGY_TYPES[wk][0],
                    "colour": ENERGY_TYPES[wk][1],
                }
        elif entry["mode"] == "coaster":
            data["height"] = entry.get("height", 20)
            data["mass"] = entry.get("mass", 500)
            data["friction"] = entry.get("friction", 0)

    def _read_content(self):
        data = {
            "mode": None, "title": "", "text": "", "goal": "",
            "device": "Device", "unit": "J",
            "input": None, "useful": [], "wasted": [],
            "steps": [], "chainWasted": None,
            "height": 20, "mass": 500, "friction": 0,
        }
        custom_useful = False
        custom_wasted = False
        for offset, raw in enumerate(self.content):
            line = raw.strip()
            lineno = self.content_offset + offset + 1
            if not line or line.startswith("#"):
                continue
            rawkey, sep, value = line.partition(":")
            key = re.sub(r"\s+", "-", rawkey.strip().lower())
            value = value.strip()
            bare = re.sub(r"\s+", "-", line.lower())
            try:
                if not sep and bare in BANK:
                    self._load_bank(data, bare)
                elif key in ("scenario", "use"):
                    name = re.sub(r"\s+", "-", value.lower())
                    if name not in BANK:
                        raise EnergyError('unknown scenario "%s"' % value)
                    self._load_bank(data, name)
                elif key in ("text", "description", "prompt"):
                    data["text"] = value
                elif key in ("goal", "task"):
                    data["goal"] = value
                elif key in ("device", "system", "object"):
                    data["device"] = value
                elif key == "unit":
                    data["unit"] = value or "J"
                elif key == "input":
                    data["input"] = parse_flow_item(value)
                elif key == "useful":
                    if not custom_useful:
                        data["useful"] = []
                        custom_useful = True
                    data["useful"].extend(parse_flow_list(value))
                elif key == "wasted":
                    if data["mode"] == "chain" or (not data["input"] and not NUMBER_RE.search(value)):
                        wk = energy_key(value)
                        data["chainWasted"] = {
                            "type": wk,
                            "label": ENERGY_TYPES[wk][0],
                            "colour": ENERGY_TYPES[wk][1],
                        }
                    else:
                        if not custom_wasted:
                            data["wasted"] = []
                            custom_wasted = True
                        data["wasted"].extend(parse_flow_list(value))
                elif key in ("steps", "chain"):
                    data["steps"] = parse_chain_steps(value)
                elif key == "height":
                    h = _num(value)
                    if h is None or not 5 <= h <= 40:
                        raise EnergyError("height: needs a number from 5 to 40 (m)")
                    data["height"] = h
                elif key == "mass":
                    m = _num(value)
                    if m is None or not 10 <= m <= 2000:
                        raise EnergyError("mass: needs a number from 10 to 2000 (kg)")
                    data["mass"] = m
                elif key == "friction":
                    f = _num(value)
                    if f is None or not 0 <= f <= 0.5:
                        raise EnergyError("friction: needs a number from 0 to 0.5")
                    data["friction"] = f
                else:
                    raise EnergyError('cannot read line "%s"' % line)
            except (EnergyError, ValueError) as err:
                self._warn("%s - line ignored: %s", err, line, line=lineno)
        return data

    def _palette(self, needed):
        if "palette" in self.options:
            keys = []
            for w in re.split(r"[,\n]+", self.options["palette"] or ""):
                if not w.strip():
                    continue
                try:
                    k = energy_key(w)
                    if k not in keys:
                        keys.append(k)
                except EnergyError as err:
                    self._warn("%s - left out of palette.", err)
        else:
            keys = list(DEFAULT_PALETTE)
        for k in needed:
            if k not in keys:
                keys.append(k)
        return [
            {"type": k, "label": ENERGY_TYPES[k][0], "colour": ENERGY_TYPES[k][1]}
            for k in keys
        ]

    def run(self):
        data = self._read_content()
        mode = self.options.get("mode") or data["mode"]
        if not mode:
            if data["steps"]:
                mode = "chain"
            else:
                mode = "sankey"
        task = self.options.get("task", "build")
        title = (
            self.arguments[0]
            if self.arguments
            else self.options.get("title", "") or data["title"]
        ).strip()

        needed = []
        if mode == "sankey":
            if not data["input"]:
                self._warn("sankey mode needs an input: line (e.g. input: electrical = 100).")
            else:
                needed.append(data["input"]["type"])
                outputs = data["useful"] + data["wasted"]
                for o in outputs:
                    needed.append(o["type"])
                total_out = sum(o["value"] for o in outputs)
                if outputs and abs(total_out - data["input"]["value"]) > 1e-6:
                    self._warn(
                        "conservation of energy mismatch: input is %s %s but outputs add up to %s %s.",
                        data["input"]["value"], data["unit"], total_out, data["unit"],
                    )
                if task == "missing":
                    if not any(o["missing"] for o in outputs):
                        if data["wasted"]:
                            data["wasted"][-1]["missing"] = True
                        elif data["useful"]:
                            data["useful"][-1]["missing"] = True
                else:
                    for o in outputs:
                        o["missing"] = False
        elif mode == "chain":
            for st in data["steps"]:
                needed.append(st["type"])
            if data["chainWasted"]:
                needed.append(data["chainWasted"]["type"])
            if not data["steps"]:
                self._warn("chain mode needs steps: (e.g. steps: chemical (Battery) -> electrical (Wires) -> light (Globe)).")

        config = {
            "title": title,
            "mode": mode,
            "task": task,
            "text": data["text"],
            "goal": data["goal"],
            "device": data["device"],
            "unit": data["unit"],
            "input": data["input"],
            "useful": data["useful"],
            "wasted": data["wasted"],
            "steps": data["steps"],
            "chainWasted": data["chainWasted"],
            "height": data["height"],
            "mass": data["mass"],
            "friction": data["friction"],
            "palette": self._palette(needed),
            "efficiency": "no-efficiency" not in self.options,
            "hints": "no-hints" not in self.options,
            "noSolution": "no-solution" in self.options,
        }

        node = energy_node()
        node["classes_html"] = ["eng-block"] + list(self.options.get("class", []))
        node["config"] = config

        fallback = nodes.container(classes=["eng-fallback"])
        fallback += nodes.paragraph(
            text=(title + ": " if title else "")
            + (data["text"] or "Interactive energy simulation")
            + " (Requires JavaScript.)"
        )
        node += fallback

        self.add_name(node)
        self.state.document.settings.record_dependencies.add(__file__)
        return [node]


# ---------------------------------------------------------------------------
# Page assets (added only on pages that use .. energy::)
# ---------------------------------------------------------------------------

_PAGE_MARKERS = ("eng-block",)
_PAGE_ASSETS = (
    ("css", "energy.css", dict()),
    ("js", "energy.js", dict(defer="defer")),
)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(m in body for m in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def _check_bank():
    for key, entry in BANK.items():
        if entry["mode"] == "sankey":
            inp = parse_flow_item(entry["input"])
            outs = [parse_flow_item(s) for s in entry["useful"] + entry["wasted"]]
            if abs(sum(o["value"] for o in outs) - inp["value"]) > 1e-6:
                raise ValueError("energy: scenario %s violates conservation of energy" % key)


_check_bank()


def setup(app):
    app.add_node(
        energy_node,
        html=(visit_energy_html, depart_energy_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("energy", EnergyDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
