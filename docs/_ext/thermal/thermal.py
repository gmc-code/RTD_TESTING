"""thermal - a Sphinx directive for Year 7-8 particle model, phase changes,
heating/cooling curves, heat transfer, and interactive student activities
(Victorian Curriculum v2.0, Chemical & Physical Sciences).

Modes:
    curve      Heating/Cooling Curve + Live Particles.
    transfer   Side-by-side Conduction, Convection & Radiation models.
    all        Tabbed explorer combining both ``curve`` and ``transfer``.
    challenge  Interactive student activities (auto-selected when ``:task:`` is set):
               - ``predict``  : Predict-Observe-Explain (POE) on slopes & plateaus
               - ``identify`` : Mystery Substance Detective (unlabelled curve + table)
               - ``label``    : Label the 5 curve segments (states or KE/PE)
               - ``diagnose`` : Everyday Heat Transfer Diagnose + animated verify
               - ``design``   : Design a Thermos / Solar Cooker live temperature race

Also registers ``.. heatingcurve::`` as a convenience alias that defaults to
``:mode: curve``.
"""

import base64
import json
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

from atomcore import atomcore as atomcore_ext

__version__ = "1.1"
logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

# ---------------------------------------------------------------------------
# Built-in substances (melting & boiling points in deg C)
# ---------------------------------------------------------------------------

SUBSTANCES = {
    "water": dict(
        key="water",
        name="Water",
        formula="H2O",
        species="H2O",
        mp=0,
        bp=100,
        minTemp=-30,
        maxTemp=140,
        note="Ice melts at 0 °C and liquid water boils at 100 °C (at 1 atm). Hydrogen bonds keep liquid water cohesive, giving long plateaus.",
    ),
    "ethanol": dict(
        key="ethanol",
        name="Ethanol",
        formula="C2H5OH",
        species="C2H5OH",
        mp=-114,
        bp=78,
        minTemp=-140,
        maxTemp=115,
        note="Ethanol has weaker intermolecular attractions than water, so it freezes at −114 °C and boils at just 78 °C.",
    ),
    "iron": dict(
        key="iron",
        name="Iron",
        formula="Fe",
        species="Fe",
        mp=1538,
        bp=2862,
        minTemp=0,
        maxTemp=3200,
        note="Strong metallic bonds lock iron atoms into a crystal lattice until 1538 °C; boiling iron into vapour requires 2862 °C.",
    ),
    "copper": dict(
        key="copper",
        name="Copper",
        formula="Cu",
        species="Cu",
        mp=1085,
        bp=2562,
        minTemp=0,
        maxTemp=2900,
        note="Copper atoms form a closely packed metallic lattice that melts at 1085 °C and boils at 2562 °C.",
    ),
    "wax": dict(
        key="wax",
        name="Paraffin Wax",
        formula="C20H42",
        species="Wax",
        mp=55,
        bp=370,
        minTemp=10,
        maxTemp=420,
        note="A classic Year 8 lab substance: paraffin wax melts gently around 55 °C, making its melting/freezing plateau easy to measure with a thermometer.",
    ),
    "nitrogen": dict(
        key="nitrogen",
        name="Nitrogen",
        formula="N2",
        species="N2",
        mp=-210,
        bp=-196,
        minTemp=-230,
        maxTemp=-150,
        note="Nitrogen molecules attract each other very weakly, so N2 is a gas at room temperature and only condenses below −196 °C.",
    ),
    "gallium": dict(
        key="gallium",
        name="Gallium",
        formula="Ga",
        species="Custom",
        mp=30,
        bp=2400,
        minTemp=0,
        maxTemp=2650,
        note="Gallium is a solid metal at room temperature (22 °C) that melts in your warm hand at 30 °C, yet does not boil until 2400 °C.",
    ),
}

SUBSTANCE_ORDER = ("water", "ethanol", "iron", "copper", "wax", "nitrogen", "gallium")
DEFAULT_SUBSTANCES = ("water", "ethanol", "iron")

SUBSTANCE_ALIASES = {
    "h2o": "water",
    "ice": "water",
    "steam": "water",
    "alcohol": "ethanol",
    "c2h5oh": "ethanol",
    "fe": "iron",
    "cu": "copper",
    "paraffin": "wax",
    "paraffin-wax": "wax",
    "stearic": "wax",
    "n2": "nitrogen",
    "ga": "gallium",
}

PHASES = ("solid", "melting", "liquid", "boiling", "gas")
PHASE_PROGRESS = {
    "solid": 8,
    "melting": 28,
    "liquid": 49,
    "boiling": 72,
    "gas": 91,
}

MODES = ("curve", "transfer", "all", "challenge")
TASKS = ("predict", "identify", "label", "diagnose", "design")
LABEL_FOCUSES = ("states", "energy")

MECHANISMS = ("conduction", "convection", "radiation")
MECHANISM_ALIASES = {
    "cond": "conduction",
    "conduct": "conduction",
    "conv": "convection",
    "convect": "convection",
    "rad": "radiation",
    "radiate": "radiation",
    "infrared": "radiation",
    "ir": "radiation",
}

CONDUCTION_PAIRS = ("metal-wood", "copper-glass", "iron-plastic")
CONDUCTION_PAIR_ALIASES = {
    "copper-wood": "metal-wood",
    "metal-insulator": "metal-wood",
    "conductor-insulator": "metal-wood",
    "iron-wood": "metal-wood",
    "al-glass": "copper-glass",
    "metal-plastic": "iron-plastic",
}

CONVECTION_PRESETS = ("beaker", "room", "seabreeze")
CONVECTION_PRESET_ALIASES = {
    "water": "beaker",
    "water-beaker": "beaker",
    "air": "room",
    "heater": "room",
    "room-air": "room",
    "sea-breeze": "seabreeze",
    "coast": "seabreeze",
}

RADIATION_MODES = ("absorption", "emission")
RADIATION_MODE_ALIASES = {
    "absorb": "absorption",
    "absorbing": "absorption",
    "emit": "emission",
    "emitting": "emission",
    "cooling": "emission",
}

# ---------------------------------------------------------------------------
# Activity Case Banks
# ---------------------------------------------------------------------------

PREDICT_CASES = {
    "ice-melting": dict(
        key="ice-melting",
        label="Melting Ice (0 °C)",
        substance="water",
        direction="heating",
        startProgress=21,
        endProgress=36,
        heat=1.5,
        prompt="Ice in the chamber has just reached 0 °C and is starting to melt while the burner stays ON. Predict what happens to temperature, particle speed (KE), and bond-breaking (PE) over the next 30 seconds.",
        temp="constant",
        ke="constant",
        pe="increasing",
        hint="Look closely at the flat plateau on the graph: the burner is adding energy, so something must increase — is it particle speed or breaking bonds?",
        explanation="During melting at 0 °C, temperature and average kinetic energy stay constant. All incoming heat energy is used to break the attractions holding water molecules in the solid lattice, increasing potential energy.",
    ),
    "water-warming": dict(
        key="water-warming",
        label="Warming Liquid Water",
        substance="water",
        direction="heating",
        startProgress=41,
        endProgress=59,
        heat=1.5,
        prompt="All the ice has melted into liquid water (around 15 °C) and the burner stays ON. Predict what happens as we heat the liquid water (before it reaches boiling).",
        temp="rising",
        ke="increasing",
        pe="constant",
        hint="The water is on a sloping section of the curve — no phase change is occurring yet.",
        explanation="Between 0 °C and 100 °C, no phase change is occurring. Added heat increases the particles' kinetic energy so they slide faster, making the temperature rise steadily while potential energy stays steady.",
    ),
    "water-boiling": dict(
        key="water-boiling",
        label="Boiling Water (100 °C)",
        substance="water",
        direction="heating",
        startProgress=64,
        endProgress=80,
        heat=1.5,
        prompt="Water has reached 100 °C and is vigorously boiling with the burner still on high. Predict what happens to temperature, kinetic energy, and potential energy while it boils.",
        temp="constant",
        ke="constant",
        pe="increasing",
        hint="Turning up the stove under a boiling pot makes it boil faster, NOT hotter than 100 °C!",
        explanation="At 100 °C, incoming heat energy overcomes the attractions between liquid water molecules so they escape far apart as gas (steam). Potential energy increases while average kinetic energy and temperature stay flat at 100 °C.",
    ),
    "steam-condensing": dict(
        key="steam-condensing",
        label="Condensing Steam (100 °C)",
        substance="water",
        direction="cooling",
        startProgress=80,
        endProgress=64,
        heat=-1.5,
        prompt="Hot steam has cooled down to 100 °C and is now condensing back into liquid droplets as heat leaves the chamber. Predict what happens during condensation.",
        temp="constant",
        ke="constant",
        pe="decreasing",
        hint="Condensation is the reverse of boiling: particles are moving closer together as attractions pull them into a liquid.",
        explanation="During condensation at 100 °C, heat energy is released as gas molecules move closer together (potential energy decreases). Average kinetic energy and temperature stay flat at 100 °C until all steam condenses.",
    ),
    "wax-freezing": dict(
        key="wax-freezing",
        label="Freezing Paraffin Wax (55 °C)",
        substance="wax",
        direction="cooling",
        startProgress=36,
        endProgress=21,
        heat=-1.5,
        prompt="Liquid paraffin wax in a test tube has cooled to 55 °C and is beginning to solidify while sitting in cool air. Predict what happens while the wax freezes.",
        temp="constant",
        ke="constant",
        pe="decreasing",
        hint="Just like melting in reverse: particles lock into a solid lattice while losing potential energy.",
        explanation="As liquid wax freezes at 55 °C, molecules lock into a solid lattice and release potential energy to the surroundings. Temperature and average kinetic energy stay flat until all wax is solid.",
    ),
}

PREDICT_DEFAULT_CASES = ("ice-melting", "water-warming", "water-boiling", "steam-condensing")

DIAGNOSE_CASES = {
    "metal-spoon": dict(
        key="metal-spoon",
        label="Metal vs Wooden Spoon",
        scenario="A metal spoon and a wooden spoon are left standing in a pot of hot soup. After 2 minutes, the metal handle is too hot to touch while the wooden handle is still cool.",
        mechanism="conduction",
        conductionPair="metal-wood",
        reason="Metal atoms and free electrons pass vibrational kinetic energy rapidly along the solid handle; wood has no free electrons and insulates.",
        distractors=[
            "Hot soup rises up inside the solid metal spoon by density currents.",
            "Infrared waves from the soup pass through the metal spoon without touching any particles.",
        ],
        hint="The soup is touching the solid spoon directly — particles are not flowing up the handle.",
        explanation="Conduction transfers thermal energy through a solid by colliding vibrating particles (and fast free electrons in metals). Wood is an insulator, so vibrations barely propagate.",
    ),
    "aircon-high": dict(
        key="aircon-high",
        label="Wall Air Conditioner",
        scenario="Split-system air conditioners are mounted high near the ceiling rather than down near the floor so they can cool an entire bedroom evenly.",
        mechanism="convection",
        convectionPreset="room",
        reason="Cold air blown from the unit is denser and sinks to the floor, pushing warmer, less-dense air upward to be cooled in a loop.",
        distractors=[
            "Air is an excellent solid conductor that passes vibrations straight down from the ceiling.",
            "The air conditioner shoots infrared radiation beams downward to freeze the floor.",
        ],
        hint="Air is a fluid — think about what happens to cold, dense air compared to warm, less-dense air.",
        explanation="Convection currents circulate the room air: dense cool air sinks from the high unit while warm air rises to replace it, cooling the whole room.",
    ),
    "solar-panel": dict(
        key="solar-panel",
        label="Black Solar Water Heater",
        scenario="Solar hot-water absorber pipes on a house roof are painted matte black instead of shiny silver so the water heats up as fast as possible.",
        mechanism="radiation",
        radiationMode="absorption",
        reason="Sunlight carries infrared radiation across empty space; matte dark surfaces absorb far more radiation than shiny surfaces, which reflect it.",
        distractors=[
            "Black paint creates convection currents in outer space between the Sun and the roof.",
            "Black paint has more free electrons than silver, so it conducts heat better from the Sun.",
        ],
        hint="Energy from the Sun travels through the vacuum of space — no particles exist there!",
        explanation="Thermal radiation travels as electromagnetic (infrared) waves without needing particles. Matte black surfaces are the strongest absorbers of radiation.",
    ),
    "foil-blanket": dict(
        key="foil-blanket",
        label="Shiny Emergency Blanket",
        scenario="Paramedics wrap cold, wet hikers in a thin shiny silver 'space blanket' to stop them losing body heat rapidly.",
        mechanism="radiation",
        radiationMode="emission",
        reason="Shiny metallic surfaces are poor emitters and strong reflectors of infrared radiation, bouncing the hiker's body heat back inward.",
        distractors=[
            "Shiny foil creates a rising convection current that warms the hiker's skin.",
            "Thin aluminium foil is a strong thermal insulator that stops conduction completely.",
        ],
        hint="Think about shiny vs matte black surfaces for emitting and reflecting infrared waves.",
        explanation="Shiny silver surfaces emit very little infrared radiation and reflect radiated body heat back toward the person, drastically reducing radiative heat loss.",
    ),
    "sea-breeze": dict(
        key="sea-breeze",
        label="Afternoon Sea Breeze",
        scenario="On a hot summer afternoon at a Victorian beach, a cool wind consistently blows off the ocean onto the warm sand.",
        mechanism="convection",
        convectionPreset="seabreeze",
        reason="Air over the hot land warms, expands (becomes less dense), and rises; cooler, denser air from over the sea flows inland to replace it.",
        distractors=[
            "Sand conducts heat horizontally through the air molecules out to the ocean.",
            "Ocean water reflects infrared waves sideways to push air molecules onto the beach.",
        ],
        hint="Air is a fluid moving in a giant loop between warm land and cooler ocean.",
        explanation="A sea breeze is a large-scale convection current driven by uneven heating of land and sea.",
    ),
    "pan-base": dict(
        key="pan-base",
        label="Copper-Bottomed Saucepan",
        scenario="A chef's saucepan has a heavy copper base to heat food quickly and evenly, attached to a thick plastic handle.",
        mechanism="conduction",
        conductionPair="iron-plastic",
        reason="Copper is a metallic conductor that transfers heat rapidly from the stove to the food by lattice vibrations and free electrons, while plastic insulates the hand.",
        distractors=[
            "The copper base floats upward through the plastic handle by convection.",
            "Plastic absorbs more infrared radiation than copper, keeping the handle cool.",
        ],
        hint="Heat travels straight through the solid metal base into the food, but must be blocked from reaching the chef's hand.",
        explanation="Good conductors (copper, iron) move heat quickly through solids by conduction; insulators (plastic, wood) block conduction to keep handles safe.",
    ),
}

DIAGNOSE_DEFAULT_CASES = ("metal-spoon", "aircon-high", "solar-panel", "foil-blanket", "sea-breeze")

DESIGN_CASES = {
    "hot-thermos": dict(
        key="hot-thermos",
        label="Design a Thermos Flask",
        goal="Keep 90 °C hot chocolate as hot as possible for 60 minutes! Beat the plain metal control cup.",
        mode="keep-hot",
        startTemp=90,
        ambientTemp=20,
        targetTemp=78,
        slots=[
            dict(
                id="wall",
                label="1. Outer Wall Material (Conduction)",
                options=[
                    dict(value="plastic", label="Insulating Plastic", score=1, note="Slows conduction"),
                    dict(value="metal", label="Bare Copper Metal", score=0, note="Conducts heat out fast"),
                ],
                best="plastic",
            ),
            dict(
                id="gap",
                label="2. Double-Wall Gap (Convection & Conduction)",
                options=[
                    dict(value="vacuum", label="Vacuum Gap (no air)", score=1, note="Stops convection & conduction"),
                    dict(value="air", label="Air-Filled Gap", score=0, note="Air circulates by convection"),
                ],
                best="vacuum",
            ),
            dict(
                id="surface",
                label="3. Inner Wall Surface (Radiation)",
                options=[
                    dict(value="shiny", label="Shiny Silver Coating", score=1, note="Reflects IR back in, poor emitter"),
                    dict(value="dark", label="Matte Black Coating", score=0, note="Emits IR rapidly"),
                ],
                best="shiny",
            ),
        ],
        hint="To keep heat IN, block all three pathways: use an insulator (conduction), remove air particles (convection), and use a shiny surface (radiation).",
        explanation="A real vacuum flask defeats all three heat-transfer mechanisms: plastic/glass walls slow conduction, a vacuum gap stops conduction and convection completely, and shiny silver walls reflect infrared radiation back inside.",
    ),
    "solar-cooker": dict(
        key="solar-cooker",
        label="Design a Solar Water Heater",
        goal="Heat 20 °C water as hot as possible in 60 minutes of bright sunlight! Beat the plain open cup.",
        mode="heat-up",
        startTemp=20,
        ambientTemp=20,
        targetTemp=62,
        slots=[
            dict(
                id="surface",
                label="1. Collector Surface (Radiation)",
                options=[
                    dict(value="dark", label="Matte Black Surface", score=1, note="Absorbs solar IR strongly"),
                    dict(value="shiny", label="Shiny Silver Surface", score=0, note="Reflects sunlight away"),
                ],
                best="dark",
            ),
            dict(
                id="wall",
                label="2. Absorber Plate Material (Conduction into Water)",
                options=[
                    dict(value="metal", label="Copper Plate", score=1, note="Conducts heat into water fast"),
                    dict(value="plastic", label="Thick Plastic Plate", score=0, note="Blocks heat reaching water"),
                ],
                best="metal",
            ),
            dict(
                id="gap",
                label="3. Top Cover (Convection Loss)",
                options=[
                    dict(value="lid", label="Clear Glass Cover", score=1, note="Lets sunlight in, traps warm air"),
                    dict(value="open", label="Open Top (no lid)", score=0, note="Warm air escapes by convection"),
                ],
                best="lid",
            ),
        ],
        hint="To heat water FAST with sunlight, absorb radiation (matte black), conduct it into the water (metal), and stop warm air from escaping (clear cover).",
        explanation="An effective solar water heater uses a matte black surface to absorb infrared radiation, a metal plate to conduct thermal energy into the water, and a clear glass cover to stop warm air escaping by convection.",
    ),
}

DESIGN_DEFAULT_CASES = ("hot-thermos", "solar-cooker")

# ---------------------------------------------------------------------------
# Built-in Scenario Bank
# ---------------------------------------------------------------------------

SCENARIOS = {
    "water-heating": dict(
        mode="curve",
        title="Heating Curve & Particle Model — Water",
        text="Slide the heat input or scrub along the graph to watch water molecules change from vibrating ice to liquid water to steam. Notice what happens to temperature during melting (0 °C) and boiling (100 °C).",
        goal="Observe why temperature stays flat on the melting and boiling plateaus even though heat is still entering the chamber.",
        substance="water",
        substances=["water", "ethanol", "iron"],
        direction="heating",
        heat=1,
        progress=6,
        showEnergy=True,
        showSymbols=False,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "water-cooling": dict(
        mode="curve",
        title="Cooling Curve — Steam to Ice",
        text="Start with hot steam and remove thermal energy. Watch the temperature drop, then pause flat during condensation (100 °C) and freezing (0 °C) as intermolecular bonds re-form.",
        goal="Compare the cooling plateaus (condensing and freezing) with heating plateaus.",
        substance="water",
        substances=["water", "ethanol", "wax"],
        direction="cooling",
        heat=-1,
        progress=94,
        showEnergy=True,
        showSymbols=False,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "plateau-focus": dict(
        mode="curve",
        title="Why Does Temperature Plateau During Melting?",
        text="This chamber starts right on the melting plateau of water at 0 °C. Heat is still flowing in, yet the thermometer stays at 0 °C while the ice lattice breaks apart into liquid.",
        goal="Compare the Kinetic Energy (particle speed) and Potential Energy (bond breaking) bars as you move across the 0 °C plateau.",
        substance="water",
        substances=["water"],
        direction="heating",
        heat=1,
        progress=26,
        showEnergy=True,
        showSymbols=True,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "ethanol-heating": dict(
        mode="curve",
        title="Heating Curve — Ethanol (C₂H₅OH)",
        text="Ethanol melts at −114 °C and boils at 78 °C. Compare its boiling point with water (100 °C) and notice how its molecules move faster as kinetic energy rises.",
        substance="ethanol",
        substances=["ethanol", "water"],
        direction="heating",
        heat=1,
        progress=10,
        showEnergy=True,
        showSymbols=False,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "iron-heating": dict(
        mode="curve",
        title="Heating Curve — Iron (Fe)",
        text="Metals have strong bonds between atoms. Watch iron atoms vibrate in a tight crystal lattice up to 1538 °C before melting into molten iron and boiling at 2862 °C.",
        substance="iron",
        substances=["iron", "copper", "water"],
        direction="heating",
        heat=1,
        progress=8,
        showEnergy=True,
        showSymbols=True,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "wax-lab": dict(
        mode="curve",
        title="Year 8 Lab: Melting & Freezing Paraffin Wax",
        text="Paraffin wax melts around 55 °C — safe to heat in a water bath in the school lab. Scrub between solid and liquid to see the flat plateau you measure on a lab thermometer.",
        substance="wax",
        substances=["wax", "water"],
        direction="heating",
        heat=1,
        progress=15,
        showEnergy=True,
        showSymbols=False,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "compare-substances": dict(
        mode="curve",
        title="Compare Heating Curves Across Substances",
        text="Switch between Water, Ethanol, Iron, Copper, Paraffin Wax, Nitrogen, and Gallium to see how bond strength sets each substance's melting and boiling points.",
        substance="water",
        substances=list(SUBSTANCE_ORDER),
        direction="heating",
        heat=1,
        progress=10,
        showEnergy=True,
        showSymbols=False,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    "transfer-all": dict(
        mode="transfer",
        title="Heat Transfer: Conduction, Convection & Radiation",
        text="Compare the three ways thermal energy moves: particle-to-particle vibration (conduction), rising and sinking fluid currents (convection), and infrared waves that need no particles at all (radiation).",
        goal="Adjust the heat source slider and compare how each mechanism transfers energy.",
        mechanisms=["conduction", "convection", "radiation"],
        heat=2,
        conductionPair="metal-wood",
        convectionPreset="beaker",
        radiationMode="absorption",
        showElectrons=True,
        showArrows=True,
        showLabels=True,
        autoplay=True,
    ),
    "conduction-compare": dict(
        mode="transfer",
        title="Conduction: Conductor vs Insulator",
        text="Heat enters the left end of both rods at the same rate. Watch how tightly packed metal atoms and free electrons pass kinetic energy rapidly across the metal rod, while wood insulates.",
        goal="Compare the temperature probes on the right end of the metal and wood rods.",
        mechanisms=["conduction"],
        heat=2,
        conductionPair="metal-wood",
        showElectrons=True,
        showLabels=True,
        autoplay=True,
    ),
    "convection-loop": dict(
        mode="transfer",
        title="Convection Currents in a Fluid",
        text="Warm fluid particles move faster, spread apart (becoming less dense), and rise. Near the cool top, they slow down, pack closer (more dense), and sink — forming a continuous convection loop.",
        goal="Switch between Water in a Beaker, Room Air & Heater, and Sea Breeze to see the same density loop in different contexts.",
        mechanisms=["convection"],
        heat=2,
        convectionPreset="beaker",
        showArrows=True,
        showLabels=True,
        autoplay=True,
    ),
    "radiation-surfaces": dict(
        mode="transfer",
        title="Thermal Radiation: Dark vs Shiny Surfaces",
        text="Infrared radiation travels as electromagnetic waves — even across empty space (a vacuum). Compare how matte black and shiny silver surfaces absorb or emit radiation.",
        goal="Toggle between Absorption and Emission to see why good absorbers are also good emitters.",
        mechanisms=["radiation"],
        heat=2,
        radiationMode="absorption",
        showLabels=True,
        autoplay=True,
    ),
    "full-thermal": dict(
        mode="all",
        title="Thermal Energy Explorer — Phase Changes & Heat Transfer",
        text="Explore both the Heating/Cooling Curve + Live Particle Chamber and the side-by-side Heat Transfer models (conduction, convection, and radiation).",
        substance="water",
        substances=["water", "ethanol", "iron", "wax"],
        direction="heating",
        heat=1,
        progress=8,
        mechanisms=["conduction", "convection", "radiation"],
        conductionPair="metal-wood",
        convectionPreset="beaker",
        radiationMode="absorption",
        showEnergy=True,
        showSymbols=False,
        showElectrons=True,
        showArrows=True,
        showLabels=True,
        showCallout=True,
        autoplay=False,
    ),
    # --- Student Activity Scenarios ---
    "poe-plateaus": dict(
        mode="challenge",
        task="predict",
        title="Predict–Observe–Explain: What Happens on a Plateau?",
        text="Lock in your predictions for Temperature, Kinetic Energy (particle speed), and Potential Energy (bonds), then run the chamber to test whether your prediction matches reality!",
        goal="Complete all 4 POE challenges to bust the melting/boiling temperature misconception.",
        cases=list(PREDICT_DEFAULT_CASES),
    ),
    "mystery-substances": dict(
        mode="challenge",
        task="identify",
        title="Mystery Substance Detective",
        text="Scrub along each unlabelled heating curve to read its melting point and boiling point from the two flat plateaus, then use the data table to identify the mystery substance.",
        goal="Identify all 4 mystery substances from their heating curves.",
        substances=["water", "ethanol", "wax", "gallium"],
    ),
    "label-heating": dict(
        mode="challenge",
        task="label",
        title="Label the Heating Curve (States & Phase Changes)",
        text="Click each numbered region (A–E) on the heating curve to watch the live particles in that region, then assign the correct state or phase change.",
        goal="Correctly label all 5 regions of the heating curve.",
        substance="water",
        direction="heating",
        labelFocus="states",
    ),
    "label-cooling-energy": dict(
        mode="challenge",
        task="label",
        title="Label the Cooling Curve (Kinetic vs Potential Energy)",
        text="Inspect each region (A–E) of the cooling curve and classify whether Kinetic Energy (temperature) or Potential Energy (bonds) is decreasing.",
        goal="Classify all 5 segments of the cooling curve by energy change.",
        substance="water",
        direction="cooling",
        labelFocus="energy",
    ),
    "diagnose-transfer": dict(
        mode="challenge",
        task="diagnose",
        title="Heat Transfer Detective — Real-World Scenarios",
        text="Read each everyday thermal puzzle, choose the dominant heat transfer mechanism and particle explanation, and check your answer with the live model.",
        goal="Diagnose all 5 real-world heat transfer scenarios.",
        cases=list(DIAGNOSE_DEFAULT_CASES),
    ),
    "design-thermos": dict(
        mode="challenge",
        task="design",
        title="Thermal Engineering Lab: Thermos & Solar Heater",
        text="Choose the wall material, gap/cover, and surface finish to beat the plain control cup in a live 60-minute temperature race!",
        goal="Pass both engineering challenges by defeating conduction, convection, and radiation.",
        cases=list(DESIGN_DEFAULT_CASES),
    ),
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _choice(values):
    def convert(argument):
        return directives.choice((argument or "").strip().lower(), values)
    return convert


def _parse_bool(val, default=True):
    low = (val or "").strip().lower()
    if low in ("on", "true", "yes", "1", "show"):
        return True
    if low in ("off", "false", "no", "0", "hide"):
        return False
    return default


def _norm_substance(raw):
    key = re.sub(r"[\s_]+", "-", (raw or "").strip().lower())
    key = SUBSTANCE_ALIASES.get(key, key)
    return key if key in SUBSTANCES else None


def _norm_mechanism(raw):
    key = re.sub(r"[\s_]+", "-", (raw or "").strip().lower())
    key = MECHANISM_ALIASES.get(key, key)
    return key if key in MECHANISMS else None


def _norm_conduction_pair(raw):
    key = re.sub(r"[\s_]+", "-", (raw or "").strip().lower())
    key = CONDUCTION_PAIR_ALIASES.get(key, key)
    return key if key in CONDUCTION_PAIRS else None


def _norm_convection_preset(raw):
    key = re.sub(r"[\s_]+", "-", (raw or "").strip().lower())
    key = CONVECTION_PRESET_ALIASES.get(key, key)
    return key if key in CONVECTION_PRESETS else None


def _norm_radiation_mode(raw):
    key = re.sub(r"[\s_]+", "-", (raw or "").strip().lower())
    key = RADIATION_MODE_ALIASES.get(key, key)
    return key if key in RADIATION_MODES else None


def _clamp_float(raw, lo, hi, default):
    try:
        v = float(str(raw).strip())
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, v))


# ---------------------------------------------------------------------------
# Docutils node & HTML visitors
# ---------------------------------------------------------------------------

class thermal_node(nodes.General, nodes.Element):
    pass


def visit_thermal_html(self, node):
    classes = " ".join(node["classes_html"])
    raw_json = json.dumps(node["config"], separators=(",", ":"))
    b64 = base64.b64encode(raw_json.encode("utf-8")).decode("ascii")
    self.body.append(
        f'<div class="{classes}" data-th-config="{b64}">'
    )


def depart_thermal_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# Directive
# ---------------------------------------------------------------------------

class ThermalDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        "mode": _choice(MODES),
        "task": _choice(TASKS),
        "title": directives.unchanged,
        "substance": directives.unchanged,
        "substances": directives.unchanged,
        "direction": _choice(("heating", "cooling")),
        "phase": _choice(PHASES),
        "label-focus": _choice(LABEL_FOCUSES),
        "mechanisms": directives.unchanged,
        "symbols": directives.flag,
        "autoplay": directives.flag,
        "shuffle": directives.flag,
        "no-hints": directives.flag,
        "no-solution": directives.flag,
        "no-energy": directives.flag,
        "no-callout": directives.flag,
        "no-labels": directives.flag,
        "no-fullscreen": directives.flag,
        "class": directives.class_option,
    }

    default_mode = None  # overridden by HeatingCurveDirective

    def _warn(self, message, *args):
        logger.warning("thermal: " + message, *args, location=self.get_location())

    def _parse_content(self):
        data = {
            "scenario": None,
            "mode": None,
            "task": None,
            "title": None,
            "text": "",
            "goal": "",
            "substance": None,
            "substances": None,
            "direction": None,
            "labelFocus": None,
            "cases": None,
            "heat": None,
            "progress": None,
            "mechanisms": None,
            "conductionPair": None,
            "convectionPreset": None,
            "radiationMode": None,
            "showEnergy": None,
            "showSymbols": None,
            "showElectrons": None,
            "showArrows": None,
            "showLabels": None,
            "showCallout": None,
            "autoplay": None,
            "custom": {},
        }

        for raw_line in self.content:
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            if ":" not in line:
                self._warn("ignoring line without 'key: value': %s", line)
                continue
            key, val = line.split(":", 1)
            k = key.strip().lower()
            v = val.strip()

            if k == "scenario":
                sc_key = re.sub(r"[\s_]+", "-", v.lower())
                if sc_key in SCENARIOS:
                    data["scenario"] = sc_key
                    sc = SCENARIOS[sc_key]
                    for sk, sv in sc.items():
                        if data.get(sk) is None or data.get(sk) == "":
                            data[sk] = list(sv) if isinstance(sv, list) else sv
                else:
                    self._warn(
                        "unknown scenario %r (available: %s)",
                        v,
                        ", ".join(sorted(SCENARIOS)),
                    )
            elif k == "mode":
                low = v.lower()
                if low in MODES:
                    data["mode"] = low
                else:
                    self._warn("unknown mode %r (use %s)", v, ", ".join(MODES))
            elif k == "task":
                low = v.lower()
                if low in TASKS:
                    data["task"] = low
                else:
                    self._warn("unknown task %r (use %s)", v, ", ".join(TASKS))
            elif k == "label-focus":
                low = v.lower()
                if low in LABEL_FOCUSES:
                    data["labelFocus"] = low
                else:
                    self._warn("unknown label-focus %r (use states or energy)", v)
            elif k == "cases":
                parts = [re.sub(r"[\s_]+", "-", p.strip().lower()) for p in re.split(r"[,;]+", v) if p.strip()]
                if parts:
                    data["cases"] = parts
            elif k == "title":
                data["title"] = v
            elif k in ("text", "intro", "description"):
                data["text"] = v
            elif k == "goal":
                data["goal"] = v
            elif k == "substance":
                sub = _norm_substance(v)
                if sub:
                    data["substance"] = sub
                else:
                    self._warn(
                        "unknown substance %r (available: %s)",
                        v,
                        ", ".join(SUBSTANCE_ORDER),
                    )
            elif k == "substances":
                subs = []
                for part in re.split(r"[,;\s]+", v):
                    if not part:
                        continue
                    sub = _norm_substance(part)
                    if sub and sub not in subs:
                        subs.append(sub)
                    elif not sub:
                        self._warn("unknown substance %r in substances list", part)
                if subs:
                    data["substances"] = subs
            elif k == "direction":
                low = v.lower()
                if low in ("heating", "cooling"):
                    data["direction"] = low
                else:
                    self._warn("direction must be 'heating' or 'cooling', got %r", v)
            elif k == "phase":
                low = v.lower()
                if low in PHASE_PROGRESS:
                    data["progress"] = PHASE_PROGRESS[low]
                else:
                    self._warn("unknown phase %r (use %s)", v, ", ".join(PHASES))
            elif k in ("progress", "energy"):
                data["progress"] = _clamp_float(v, 0, 100, 8)
            elif k in ("heat", "power"):
                data["heat"] = _clamp_float(v, -3, 3, 1)
            elif k in ("mechanisms", "mechanism", "transfers", "transfer"):
                mechs = []
                for part in re.split(r"[,;\s]+", v):
                    if not part:
                        continue
                    m = _norm_mechanism(part)
                    if m and m not in mechs:
                        mechs.append(m)
                    elif not m:
                        self._warn("unknown mechanism %r (use conduction, convection, radiation)", part)
                if mechs:
                    data["mechanisms"] = mechs
            elif k in ("conduction-pair", "conduction", "rods"):
                pair = _norm_conduction_pair(v)
                if pair:
                    data["conductionPair"] = pair
                else:
                    self._warn("unknown conduction-pair %r (use %s)", v, ", ".join(CONDUCTION_PAIRS))
            elif k in ("convection-preset", "convection", "fluid"):
                preset = _norm_convection_preset(v)
                if preset:
                    data["convectionPreset"] = preset
                else:
                    self._warn("unknown convection-preset %r (use %s)", v, ", ".join(CONVECTION_PRESETS))
            elif k in ("radiation-mode", "radiation"):
                rmode = _norm_radiation_mode(v)
                if rmode:
                    data["radiationMode"] = rmode
                else:
                    self._warn("unknown radiation-mode %r (use absorption or emission)", v)
            elif k in ("energy-bars", "show-energy"):
                data["showEnergy"] = _parse_bool(v, True)
            elif k in ("symbols", "show-symbols"):
                data["showSymbols"] = _parse_bool(v, False)
            elif k in ("electrons", "show-electrons", "free-electrons"):
                data["showElectrons"] = _parse_bool(v, True)
            elif k in ("arrows", "show-arrows"):
                data["showArrows"] = _parse_bool(v, True)
            elif k in ("labels", "show-labels"):
                data["showLabels"] = _parse_bool(v, True)
            elif k in ("callout", "show-callout", "explanation"):
                data["showCallout"] = _parse_bool(v, True)
            elif k == "autoplay":
                data["autoplay"] = _parse_bool(v, False)
            elif k == "custom-name":
                data["custom"]["name"] = v
            elif k == "custom-formula":
                data["custom"]["formula"] = v
            elif k == "custom-mp":
                data["custom"]["mp"] = _clamp_float(v, -270, 5000, 0)
            elif k == "custom-bp":
                data["custom"]["bp"] = _clamp_float(v, -260, 6000, 100)
            elif k == "custom-min-temp":
                data["custom"]["minTemp"] = _clamp_float(v, -273, 5000, -30)
            elif k == "custom-max-temp":
                data["custom"]["maxTemp"] = _clamp_float(v, -250, 7000, 140)
            elif k == "custom-note":
                data["custom"]["note"] = v
            else:
                self._warn("unknown key %r", k)

        return data

    def _build_custom_substance(self, raw_custom):
        if not raw_custom:
            return None
        name = raw_custom.get("name") or "Custom Substance"
        formula = raw_custom.get("formula") or "X"
        mp = float(raw_custom.get("mp", 20))
        bp = float(raw_custom.get("bp", 120))
        if bp <= mp:
            self._warn("custom-bp (%.1f) must be greater than custom-mp (%.1f); adjusting", bp, mp)
            bp = mp + 50
        span = max(20.0, (bp - mp) * 0.25)
        min_t = float(raw_custom.get("minTemp", round(mp - span)))
        max_t = float(raw_custom.get("maxTemp", round(bp + span)))
        if min_t >= mp:
            min_t = mp - 20
        if max_t <= bp:
            max_t = bp + 20
        return dict(
            key="custom",
            name=name,
            formula=formula,
            species="Custom",
            mp=mp,
            bp=bp,
            minTemp=min_t,
            maxTemp=max_t,
            note=raw_custom.get("note") or f"{name} melts at {mp:g} °C and boils at {bp:g} °C.",
        )

    def _resolve_cases(self, bank, default_keys, requested):
        keys = requested or list(default_keys)
        out = []
        for k in keys:
            if k in bank:
                out.append(bank[k])
            else:
                self._warn("unknown case %r (available: %s)", k, ", ".join(sorted(bank)))
        if not out:
            out = [bank[k] for k in default_keys]
        return out

    def run(self):
        data = self._parse_content()
        task = self.options.get("task") or data["task"]

        # Determine mode: option > content/scenario > task inference > directive default > infer
        mode = self.options.get("mode") or data["mode"]
        if not mode:
            if task:
                mode = "challenge"
            elif self.default_mode:
                mode = self.default_mode
            elif (
                self.options.get("mechanisms")
                or data["mechanisms"]
                or data["conductionPair"]
                or data["convectionPreset"]
                or data["radiationMode"]
            ):
                mode = "transfer"
            else:
                mode = "curve"

        if mode == "challenge" and not task:
            task = "predict"

        title = (
            self.options.get("title")
            or (self.arguments[0].strip() if self.arguments else "")
            or data["title"]
            or ""
        )

        # Substances list
        opt_sub = self.options.get("substance")
        if opt_sub:
            norm = _norm_substance(opt_sub)
            if norm:
                data["substance"] = norm
            else:
                self._warn("unknown :substance: %r", opt_sub)

        opt_subs = self.options.get("substances")
        if opt_subs:
            parsed = []
            for part in re.split(r"[,;\s]+", opt_subs):
                if not part:
                    continue
                norm = _norm_substance(part)
                if norm and norm not in parsed:
                    parsed.append(norm)
            if parsed:
                data["substances"] = parsed

        custom_sub = self._build_custom_substance(data["custom"])
        if mode == "challenge" and task == "identify":
            substances_keys = list(data["substances"] or ("water", "ethanol", "wax", "gallium"))
        else:
            substances_keys = list(data["substances"] or DEFAULT_SUBSTANCES)

        active_substance = data["substance"] or substances_keys[0]
        if active_substance not in substances_keys:
            substances_keys.insert(0, active_substance)

        substances_payload = [SUBSTANCES[k] for k in substances_keys]
        if custom_sub:
            substances_payload.insert(0, custom_sub)
            active_substance = "custom"

        direction = self.options.get("direction") or data["direction"] or "heating"
        opt_phase = self.options.get("phase")
        if opt_phase and opt_phase in PHASE_PROGRESS:
            progress = PHASE_PROGRESS[opt_phase]
        elif data["progress"] is not None:
            progress = data["progress"]
        else:
            progress = 94 if direction == "cooling" else 8

        if data["heat"] is not None:
            heat = data["heat"]
        else:
            heat = -1 if direction == "cooling" else 1

        opt_mechs = self.options.get("mechanisms")
        if opt_mechs:
            parsed = []
            for part in re.split(r"[,;\s]+", opt_mechs):
                if not part:
                    continue
                m = _norm_mechanism(part)
                if m and m not in parsed:
                    parsed.append(m)
            if parsed:
                data["mechanisms"] = parsed

        mechanisms = list(data["mechanisms"] or MECHANISMS)

        show_energy = False if "no-energy" in self.options else (True if data["showEnergy"] is None else data["showEnergy"])
        show_symbols = True if "symbols" in self.options else (False if data["showSymbols"] is None else data["showSymbols"])
        show_callout = False if "no-callout" in self.options else (True if data["showCallout"] is None else data["showCallout"])
        show_labels = False if "no-labels" in self.options else (True if data["showLabels"] is None else data["showLabels"])
        show_electrons = True if data["showElectrons"] is None else data["showElectrons"]
        show_arrows = True if data["showArrows"] is None else data["showArrows"]
        autoplay = True if "autoplay" in self.options else (
            (mode == "transfer") if data["autoplay"] is None else data["autoplay"]
        )

        config = {
            "mode": mode,
            "task": task,
            "title": title,
            "text": data["text"],
            "goal": data["goal"],
            "substance": active_substance,
            "substances": substances_payload,
            "direction": direction,
            "progress": progress,
            "heat": heat,
            "mechanisms": mechanisms,
            "conductionPair": data["conductionPair"] or "metal-wood",
            "convectionPreset": data["convectionPreset"] or "beaker",
            "radiationMode": data["radiationMode"] or "absorption",
            "showEnergy": show_energy,
            "showSymbols": show_symbols,
            "showElectrons": show_electrons,
            "showArrows": show_arrows,
            "showLabels": show_labels,
            "showCallout": show_callout,
            "autoplay": autoplay,
            "shuffle": "shuffle" in self.options,
            "noHints": "no-hints" in self.options,
            "noSolution": "no-solution" in self.options,
            "noFullscreen": "no-fullscreen" in self.options,
        }

        if mode == "challenge":
            if task == "predict":
                cases = self._resolve_cases(PREDICT_CASES, PREDICT_DEFAULT_CASES, data["cases"])
                # Include all substances referenced by predict cases
                needed = {c["substance"] for c in cases}
                config["caseSubstances"] = {k: SUBSTANCES[k] for k in needed}
                config["cases"] = cases
            elif task == "identify":
                config["referenceTable"] = [SUBSTANCES[k] for k in SUBSTANCE_ORDER]
            elif task == "label":
                config["labelFocus"] = self.options.get("label-focus") or data["labelFocus"] or "states"
            elif task == "diagnose":
                config["cases"] = self._resolve_cases(DIAGNOSE_CASES, DIAGNOSE_DEFAULT_CASES, data["cases"])
            elif task == "design":
                config["cases"] = self._resolve_cases(DESIGN_CASES, DESIGN_DEFAULT_CASES, data["cases"])

        node = thermal_node()
        node["classes_html"] = ["th-block"] + list(self.options.get("class", []))
        node["config"] = config

        fallback = nodes.container(classes=["th-fallback"])
        if mode == "transfer":
            label = "Interactive heat transfer simulation (conduction, convection, radiation)"
        elif mode == "challenge":
            label = f"Interactive thermal energy student activity ({task})"
        elif mode == "all":
            label = "Interactive thermal energy, heating curve & heat transfer explorer"
        else:
            label = "Interactive heating/cooling curve and animated particle chamber"
        fallback += nodes.paragraph(
            text=(title + ": " if title else "")
            + (data["text"] or label)
            + " (Requires JavaScript.)"
        )
        node += fallback

        self.add_name(node)
        self.state.document.settings.record_dependencies.add(__file__)
        return [node]


class HeatingCurveDirective(ThermalDirective):
    """Convenience alias ``.. heatingcurve::`` defaulting to ``:mode: curve``."""
    default_mode = "curve"


# ---------------------------------------------------------------------------
# Page assets (added only on pages that use .. thermal:: or .. heatingcurve::)
# ---------------------------------------------------------------------------

_PAGE_MARKERS = ("th-block",)
_PAGE_ASSETS = (
    ("css", "thermal.css", dict()),
    ("js", "thermal.js", dict(defer="defer")),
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
    app.setup_extension("atomcore.atomcore")
    atomcore_ext.add_page_marker("th-block")

    app.add_node(
        thermal_node,
        html=(visit_thermal_html, depart_thermal_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("thermal", ThermalDirective)
    app.add_directive("heatingcurve", HeatingCurveDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
