"""bodysystems - a Sphinx directive for Year 8 Biological Sciences
(Victorian Curriculum v2.0: how body systems — digestive, respiratory,
circulatory, and excretory — work together to sustain life).

Modes:
    cardiorespiratory   Circulatory + Respiratory (Rest vs Exercise):
                        - Activity-level slider (Rest -> Walk -> Jog -> Sprint)
                          adjusting heart rate & breathing rate in real time
                        - Animated double-loop circulatory system (pulmonary &
                          systemic loops, oxygenated vs deoxygenated blood)
                        - Live O2/CO2 gas exchange at alveoli and muscle cells
                        - Optional glucose & excretory system link overlay

    digestive           Digestive Journey step-through:
                        - Interactive progression: mouth -> oesophagus ->
                          stomach -> small intestine -> large intestine
                        - Mechanical vs chemical digestion, enzyme action,
                          visual polymer-to-monomer breakdown, and villi /
                          water absorption linked to the bloodstream

    systems             Four-Systems Integration Hub:
                        - Trace Oxygen (O2), Glucose, Carbon Dioxide (CO2),
                          and Urea/Water across the Digestive, Respiratory,
                          Circulatory, and Excretory systems to/from cells

    assess              Formative Assessment Tasks:
                        - task: gas-exchange — circulatory & respiratory
                        - task: digestion — digestive organs, enzymes & absorption
                        - task: systems — multi-system interactions
                        - task: mixed — combined assessment

Example:
    .. bodysystems:: Circulatory & Respiratory Simulator
        :mode: cardiorespiratory

        scenario: cardio-rest-exercise

    .. bodysystems:: Digestive Journey
        :mode: digestive

        scenario: digestive-journey

    .. bodysystems:: How Body Systems Work Together
        :mode: systems

        scenario: four-systems

    .. bodysystems:: Body Systems Check-Up
        :mode: assess
        :task: mixed

        scenario: assess-mixed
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
# Modes, tasks, stages, substances
# ---------------------------------------------------------------------------

MODES = ("cardiorespiratory", "digestive", "systems", "assess")
MODE_ALIASES = {
    "cardio": "cardiorespiratory",
    "circulatory": "cardiorespiratory",
    "respiratory": "cardiorespiratory",
    "exercise": "cardiorespiratory",
    "double-loop": "cardiorespiratory",
    "heart-lungs": "cardiorespiratory",
    "digestion": "digestive",
    "journey": "digestive",
    "gut": "digestive",
    "digestive-journey": "digestive",
    "overview": "systems",
    "integration": "systems",
    "four-systems": "systems",
    "interact": "systems",
    "quiz": "assess",
    "check": "assess",
    "assessment": "assess",
    "practice": "assess",
}

TASKS = ("gas-exchange", "digestion", "systems", "mixed")
TASK_ALIASES = {
    "cardio": "gas-exchange",
    "cardiorespiratory": "gas-exchange",
    "circulatory": "gas-exchange",
    "respiratory": "gas-exchange",
    "gas": "gas-exchange",
    "digestive": "digestion",
    "gut": "digestion",
    "enzymes": "digestion",
    "integration": "systems",
    "four-systems": "systems",
    "organs": "systems",
    "all": "mixed",
    "combined": "mixed",
}

DIGESTIVE_STAGES = (
    "mouth",
    "oesophagus",
    "stomach",
    "small-intestine",
    "large-intestine",
)
STAGE_ALIASES = {
    "oral": "mouth",
    "oral-cavity": "mouth",
    "esophagus": "oesophagus",
    "gullet": "oesophagus",
    "food-pipe": "oesophagus",
    "small": "small-intestine",
    "smallintestine": "small-intestine",
    "villi": "small-intestine",
    "large": "large-intestine",
    "largeintestine": "large-intestine",
    "colon": "large-intestine",
}

SUBSTANCES = ("oxygen", "glucose", "co2", "urea")
SUBSTANCE_ALIASES = {
    "o2": "oxygen",
    "sugar": "glucose",
    "nutrients": "glucose",
    "carbon-dioxide": "co2",
    "carbondioxide": "co2",
    "waste": "urea",
    "water": "urea",
    "urine": "urea",
}

ACTIVITY_PRESETS = {
    "rest": 0,
    "resting": 0,
    "walk": 28,
    "walking": 28,
    "jog": 60,
    "jogging": 60,
    "run": 80,
    "running": 80,
    "sprint": 100,
    "sprinting": 100,
    "exercise": 75,
}

# ---------------------------------------------------------------------------
# Digestive stage metadata (authoritative keys mirrored in JS)
# ---------------------------------------------------------------------------

DIGESTIVE_STAGE_META = {
    "mouth": dict(
        label="Mouth",
        order=1,
        mechanical="Teeth cut, tear, and grind food into smaller pieces (chewing) to increase surface area; the tongue mixes food with saliva into a soft bolus.",
        chemical="Salivary glands release saliva containing salivary amylase, which begins breaking starch (complex carbohydrate) into maltose (simpler sugars).",
        enzyme="Salivary amylase (starch → maltose)",
        absorption="Minimal absorption; food is prepared for safe swallowing.",
        systemLink="Prepares large food molecules so they can eventually enter the circulatory system.",
    ),
    "oesophagus": dict(
        label="Oesophagus",
        order=2,
        mechanical="Waves of smooth muscle contractions called peristalsis squeeze the food bolus steadily down to the stomach — even if you were upside down.",
        chemical="No new digestive enzymes are secreted here, though salivary amylase continues acting briefly inside the bolus.",
        enzyme="None secreted (peristalsis transport only)",
        absorption="No nutrient absorption occurs in the oesophagus.",
        systemLink="Smooth muscle cells in the oesophagus wall rely on oxygen and glucose delivered by blood vessels.",
    ),
    "stomach": dict(
        label="Stomach",
        order=3,
        mechanical="Thick muscular walls churn and mix the bolus with gastric juice to form a acidic liquid mixture called chyme.",
        chemical="Gastric glands secrete hydrochloric acid (HCl, pH ~2) to kill bacteria and activate the enzyme pepsin, which breaks proteins into smaller peptide chains.",
        enzyme="Pepsin + HCl (proteins → peptides)",
        absorption="Very little absorption (only small amounts of water and certain medicines).",
        systemLink="Acidic breakdown unlocks proteins so amino acids can later be absorbed into the bloodstream.",
    ),
    "small-intestine": dict(
        label="Small Intestine",
        order=4,
        mechanical="Bile (made by the liver, stored in the gallbladder) emulsifies large fat globules into tiny droplets, increasing surface area for enzymes.",
        chemical="Pancreatic and intestinal enzymes finish chemical digestion: amylase (→ glucose), protease (→ amino acids), and lipase (→ fatty acids + glycerol).",
        enzyme="Amylase, Protease, Lipase (+ Bile from liver)",
        absorption="Millions of finger-like villi create a huge surface area with thin walls and dense capillary networks to absorb glucose, amino acids, fatty acids, vitamins, and water into the blood.",
        systemLink="Direct bridge to the CIRCULATORY system: absorbed glucose and amino acids enter capillaries and travel to every cell for respiration and growth.",
    ),
    "large-intestine": dict(
        label="Large Intestine",
        order=5,
        mechanical="Slow muscular contractions compact the remaining undigested material (mostly plant fibre) and move it toward the rectum for egestion.",
        chemical="No digestive enzymes are secreted, though helpful gut bacteria ferment some fibre and produce vitamins (such as vitamin K).",
        enzyme="None secreted (gut bacteria assist)",
        absorption="Reabsorbs most of the remaining water and dissolved mineral salts back into the bloodstream, turning watery waste into solid faeces.",
        systemLink="Conserves water for the CIRCULATORY and EXCRETORY systems while eliminating undigested solid waste (egestion).",
    ),
}

# ---------------------------------------------------------------------------
# Assessment problem bank
# ---------------------------------------------------------------------------

PROBLEMS = {
    # --- Gas exchange & double-loop (cardiorespiratory) ---
    "ge-exercise-rates": dict(
        category="gas-exchange",
        prompt="A student switches from sitting at rest to sprinting across the oval. Why do BOTH their heart rate and breathing rate increase?",
        visual="cardio-sprint",
        options=[
            dict(
                id="a",
                label="Muscle cells need more O₂ and glucose for cellular respiration, and produce more CO₂ that must be removed faster.",
                correct=True,
            ),
            dict(
                id="b",
                label="The lungs need to pump blood directly into the muscles without passing through the heart.",
                correct=False,
            ),
            dict(
                id="c",
                label="Exercise stops cellular respiration, so the body stores extra CO₂ in the muscles.",
                correct=False,
            ),
            dict(
                id="d",
                label="Heart rate increases to cool the lungs, while breathing rate only changes during digestion.",
                correct=False,
            ),
        ],
        hint="Think about the equation for cellular respiration: Glucose + O₂ → CO₂ + H₂O + Energy. What do active muscle cells demand and produce?",
        explanation="Working muscle cells carry out cellular respiration much faster to release energy. Faster breathing brings in more O₂ and exhales more CO₂ at the alveoli, while a faster heart rate pumps oxygenated blood to muscles and returns CO₂-rich blood to the lungs more rapidly.",
    ),
    "ge-double-loop": dict(
        category="gas-exchange",
        prompt="In the human double-loop circulatory system, what happens to blood as it travels through the pulmonary loop (heart → lungs → heart)?",
        visual="cardio-pulmonary",
        options=[
            dict(
                id="a",
                label="Deoxygenated blood releases CO₂ into the alveoli and picks up O₂, returning oxygenated blood to the left side of the heart.",
                correct=True,
            ),
            dict(
                id="b",
                label="Oxygenated blood delivers O₂ to the lungs and returns deoxygenated blood to the right side of the heart.",
                correct=False,
            ),
            dict(
                id="c",
                label="Blood picks up glucose from the alveoli and carries it directly to the kidneys.",
                correct=False,
            ),
            dict(
                id="d",
                label="Blood bypasses the heart completely and flows straight from the lungs to the legs.",
                correct=False,
            ),
        ],
        hint="Follow the top loop: the right ventricle pumps blue (deoxygenated) blood to the lungs. What colour is it when it returns to the left atrium?",
        explanation="The pulmonary loop carries deoxygenated blood from the right ventricle to the lung capillaries surrounding the alveoli. There, CO₂ diffuses out to be exhaled and O₂ diffuses in, returning bright red oxygenated blood to the left atrium ready to be pumped to the body.",
    ),
    "ge-alveoli-diffusion": dict(
        category="gas-exchange",
        prompt="Which pair of structural features makes the alveoli in the lungs highly efficient for O₂ and CO₂ gas exchange?",
        visual="cardio-alveoli",
        options=[
            dict(
                id="a",
                label="Huge total surface area and very thin (one-cell-thick) moist walls surrounded by dense capillaries.",
                correct=True,
            ),
            dict(
                id="b",
                label="Thick muscular walls and strong digestive enzymes that break apart oxygen molecules.",
                correct=False,
            ),
            dict(
                id="c",
                label="Rigid cartilage rings that prevent any gases from crossing the membrane.",
                correct=False,
            ),
            dict(
                id="d",
                label="Large hollow chambers with very few blood vessels so air stays dry.",
                correct=False,
            ),
        ],
        hint="Diffusion works fastest when gases only have to cross a very short distance across a very large area.",
        explanation="Millions of tiny alveoli give the lungs a massive surface area (about the size of half a tennis court), and their moist, one-cell-thick walls sit right beside capillaries so O₂ and CO₂ diffuse rapidly.",
    ),
    "ge-systemic-loop": dict(
        category="gas-exchange",
        prompt="Why does the left ventricle of the heart have a thicker muscular wall than the right ventricle?",
        visual="cardio-systemic",
        options=[
            dict(
                id="a",
                label="It pumps oxygenated blood all the way around the entire body (systemic loop), requiring higher pressure.",
                correct=True,
            ),
            dict(
                id="b",
                label="It only has to pump blood a short distance to the nearby lungs.",
                correct=False,
            ),
            dict(
                id="c",
                label="It digests food particles before sending them into the arteries.",
                correct=False,
            ),
            dict(
                id="d",
                label="It stores extra air between breaths.",
                correct=False,
            ),
        ],
        hint="Compare the distance of the pulmonary loop (heart ↔ lungs) with the systemic loop (heart ↔ head, arms, torso, and legs).",
        explanation="The right ventricle only pumps blood a short distance to the lungs, whereas the left ventricle must generate much higher pressure to drive oxygenated blood through the aorta to every organ and muscle cell in the body.",
    ),
    "ge-muscle-capillary": dict(
        category="gas-exchange",
        prompt="As blood flows through capillaries next to active leg muscle cells, which exchange occurs across the capillary walls?",
        visual="cardio-muscle",
        options=[
            dict(
                id="a",
                label="O₂ and glucose diffuse into the muscle cells; CO₂ diffuses from the muscle cells into the blood.",
                correct=True,
            ),
            dict(
                id="b",
                label="CO₂ and urea diffuse into the muscle cells; O₂ diffuses out of the muscle cells into the blood.",
                correct=False,
            ),
            dict(
                id="c",
                label="Only water moves out of the blood; gases cannot cross capillary walls.",
                correct=False,
            ),
            dict(
                id="d",
                label="Starch and whole proteins diffuse straight into the muscle cells.",
                correct=False,
            ),
        ],
        hint="Muscle cells use O₂ and glucose for cellular respiration and generate CO₂ as a waste gas.",
        explanation="Oxygen and dissolved glucose diffuse from the blood into the muscle cells for cellular respiration. The waste carbon dioxide produced by respiration diffuses out of the cells into the blood, turning it deoxygenated.",
    ),
    # --- Digestion ---
    "dig-small-intestine-villi": dict(
        category="digestion",
        prompt="Where are most digested nutrients (glucose and amino acids) absorbed into the bloodstream, and what structure maximises this absorption?",
        visual="digestive-small-intestine",
        options=[
            dict(
                id="a",
                label="Small intestine — lined with millions of finger-like villi containing dense capillary networks.",
                correct=True,
            ),
            dict(
                id="b",
                label="Stomach — lined with thick hydrochloric acid that absorbs whole starch chains.",
                correct=False,
            ),
            dict(
                id="c",
                label="Oesophagus — uses peristalsis to push glucose straight into the lungs.",
                correct=False,
            ),
            dict(
                id="d",
                label="Large intestine — uses salivary amylase to absorb proteins.",
                correct=False,
            ),
        ],
        hint="Look for the long, coiled organ whose inner surface is folded into tiny finger-like projections rich in capillaries.",
        explanation="The small intestine completes chemical digestion and absorbs small soluble nutrients (glucose, amino acids, fatty acids) through millions of microscopic villi directly into the circulatory system.",
    ),
    "dig-mech-vs-chem": dict(
        category="digestion",
        prompt="Which statement correctly distinguishes mechanical digestion from chemical digestion?",
        visual="digestive-mouth",
        options=[
            dict(
                id="a",
                label="Mechanical digestion physically breaks food into smaller pieces; chemical digestion uses enzymes and acid to break large molecules into small soluble ones.",
                correct=True,
            ),
            dict(
                id="b",
                label="Mechanical digestion only happens in the large intestine; chemical digestion only happens in the oesophagus.",
                correct=False,
            ),
            dict(
                id="c",
                label="Mechanical digestion turns starch into glucose; chemical digestion is chewing with teeth.",
                correct=False,
            ),
            dict(
                id="d",
                label="Mechanical digestion absorbs water into blood; chemical digestion moves food by peristalsis.",
                correct=False,
            ),
        ],
        hint="Think about what teeth and stomach churning do (physical size) versus what enzymes like amylase and pepsin do (molecular bonds).",
        explanation="Mechanical digestion (chewing, churning, bile emulsification) physically breaks food into smaller fragments to increase surface area. Chemical digestion uses enzymes (and stomach acid) to break chemical bonds so large polymers become small, absorbable monomers.",
    ),
    "dig-stomach-pepsin": dict(
        category="digestion",
        prompt="In the stomach, hydrochloric acid (HCl) and the enzyme pepsin work together. What is their main role?",
        visual="digestive-stomach",
        options=[
            dict(
                id="a",
                label="HCl kills harmful microbes and creates an acidic environment so pepsin can break down proteins into peptides.",
                correct=True,
            ),
            dict(
                id="b",
                label="HCl neutralises food and pepsin reabsorbs water to form solid faeces.",
                correct=False,
            ),
            dict(
                id="c",
                label="Pepsin chews food mechanically while HCl pumps oxygen into the blood.",
                correct=False,
            ),
            dict(
                id="d",
                label="HCl turns glucose back into starch for storage in the stomach.",
                correct=False,
            ),
        ],
        hint="Stomach gastric juice has a very low pH (~2) and targets one major macronutrient: proteins.",
        explanation="The stomach's acidic gastric juice destroys most swallowed bacteria and provides the optimal acidic pH for the protease enzyme pepsin to begin chemically digesting proteins into shorter peptide chains.",
    ),
    "dig-large-intestine": dict(
        category="digestion",
        prompt="What is the primary job of the large intestine near the end of the digestive journey?",
        visual="digestive-large-intestine",
        options=[
            dict(
                id="a",
                label="Reabsorbing water and dissolved mineral salts into the bloodstream and compacting undigested fibre into faeces.",
                correct=True,
            ),
            dict(
                id="b",
                label="Secreting pepsin and hydrochloric acid to digest meat.",
                correct=False,
            ),
            dict(
                id="c",
                label="Releasing bile and salivary amylase to break down starch.",
                correct=False,
            ),
            dict(
                id="d",
                label="Exchanging oxygen and carbon dioxide with inhaled air.",
                correct=False,
            ),
        ],
        hint="Most nutrients have already been absorbed in the small intestine — what valuable liquid is left in the watery waste?",
        explanation="By the time chyme reaches the large intestine, most nutrients are already absorbed. The large intestine reabsorbs water and mineral salts back into the blood, leaving solid undigested waste (faeces) for egestion.",
    ),
    "dig-oesophagus-peristalsis": dict(
        category="digestion",
        prompt="How does a swallowed bolus of food travel down the oesophagus to the stomach?",
        visual="digestive-oesophagus",
        options=[
            dict(
                id="a",
                label="Wave-like contractions of smooth muscle called peristalsis push the bolus along.",
                correct=True,
            ),
            dict(
                id="b",
                label="Gravity alone drops the food down an open rigid tube.",
                correct=False,
            ),
            dict(
                id="c",
                label="Blood pressure inside the oesophagus carries the food.",
                correct=False,
            ),
            dict(
                id="d",
                label="Microscopic villi sweep the bolus downward.",
                correct=False,
            ),
        ],
        hint="You can even swallow water while lying flat or upside down — what muscular action makes that possible?",
        explanation="Peristalsis is the rhythmic, wave-like contraction and relaxation of smooth muscles in the oesophagus wall that actively squeezes the food bolus toward the stomach.",
    ),
    # --- Multi-system integration ---
    "sys-respiration-supply": dict(
        category="systems",
        prompt="To perform cellular respiration, every cell in your body needs BOTH oxygen and glucose. Which combination of systems supplies and delivers these two reactants?",
        visual="systems-supply",
        options=[
            dict(
                id="a",
                label="Respiratory system (O₂) + Digestive system (glucose), both transported to cells by the Circulatory system.",
                correct=True,
            ),
            dict(
                id="b",
                label="Excretory system (O₂) + Digestive system (CO₂), transported by the Respiratory system.",
                correct=False,
            ),
            dict(
                id="c",
                label="Digestive system alone delivers both O₂ and glucose directly through the oesophagus.",
                correct=False,
            ),
            dict(
                id="d",
                label="Respiratory system produces glucose in the alveoli and sends it to the kidneys.",
                correct=False,
            ),
        ],
        hint="Where does oxygen enter the body? Where does glucose enter the body? Which system is the transport highway connecting them to cells?",
        explanation="The respiratory system brings O₂ into the blood at the alveoli, the digestive system breaks down carbohydrates and absorbs glucose through the small intestine villi, and the circulatory system transports both to every cell.",
    ),
    "sys-waste-removal": dict(
        category="systems",
        prompt="Cells produce metabolic wastes including carbon dioxide (CO₂) and nitrogenous waste (urea). How are these two wastes removed from the body?",
        visual="systems-waste",
        options=[
            dict(
                id="a",
                label="Blood carries CO₂ to the lungs (respiratory system) to be exhaled, and urea to the kidneys (excretory system) to be filtered into urine.",
                correct=True,
            ),
            dict(
                id="b",
                label="Both CO₂ and urea are removed only through the stomach and mouth.",
                correct=False,
            ),
            dict(
                id="c",
                label="The heart converts CO₂ and urea back into glucose and oxygen.",
                correct=False,
            ),
            dict(
                id="d",
                label="The small intestine exhales CO₂ while the alveoli produce urine.",
                correct=False,
            ),
        ],
        hint="Think about which organ removes waste gas from blood and which organ filters liquid chemical wastes like urea from blood.",
        explanation="The circulatory system collects wastes from cells: CO₂ travels to the lungs to be exhaled (respiratory system), while urea and excess water/salts are filtered from the blood by the kidneys to form urine (excretory system).",
    ),
    "sys-circulatory-bridge": dict(
        category="systems",
        prompt="Why is the circulatory system often described as the 'transport bridge' linking the digestive, respiratory, and excretory systems?",
        visual="systems-hub",
        options=[
            dict(
                id="a",
                label="Blood picks up O₂ at the lungs and nutrients at the small intestine, delivers them to cells, and carries CO₂ and urea away to the lungs and kidneys.",
                correct=True,
            ),
            dict(
                id="b",
                label="Blood vessels physically digest starch and exhale carbon dioxide on their own.",
                correct=False,
            ),
            dict(
                id="c",
                label="The heart is the only organ in the body that needs oxygen or glucose.",
                correct=False,
            ),
            dict(
                id="d",
                label="Because the digestive tract is directly connected to the trachea.",
                correct=False,
            ),
        ],
        hint="In a large multi-cellular organism, deep body cells are far from the air and food — how do substances reach them?",
        explanation="Multi-cellular organisms are too large for diffusion alone to reach deep cells. The circulatory system links all exchange surfaces — alveoli (lungs), villi (small intestine), nephrons (kidneys), and body cells.",
    ),
    "sys-kidneys-excretion": dict(
        category="systems",
        prompt="Students sometimes confuse egestion (passing faeces) with excretion (filtering metabolic waste). Which process is an example of the EXCRETORY system at work?",
        visual="systems-urea",
        options=[
            dict(
                id="a",
                label="The kidneys filtering urea and excess water out of the bloodstream to produce urine.",
                correct=True,
            ),
            dict(
                id="b",
                label="Undigested plant fibre leaving the large intestine as faeces.",
                correct=False,
            ),
            dict(
                id="c",
                label="Teeth chewing a sandwich into smaller pieces in the mouth.",
                correct=False,
            ),
            dict(
                id="d",
                label="Salivary amylase breaking down starch into maltose.",
                correct=False,
            ),
        ],
        hint="Excretion removes chemical wastes made INSIDE body cells (carried in the blood), whereas egestion removes undigested food that never entered cells.",
        explanation="Excretion is the removal of metabolic waste products made by cells (such as urea filtered by the kidneys into urine, and CO₂ exhaled by the lungs). Undigested food leaving the large intestine is egestion, part of the digestive system.",
    ),
    "sys-failure-impact": dict(
        category="systems",
        prompt="If a person's small intestine villi are damaged and absorb much less glucose, how does this affect their muscular and respiratory/circulatory systems during exercise?",
        visual="systems-glucose",
        options=[
            dict(
                id="a",
                label="Even if breathing and heart rate deliver plenty of O₂, muscle cells receive less glucose for cellular respiration and fatigue much faster.",
                correct=True,
            ),
            dict(
                id="b",
                label="There is no effect because muscle cells only need oxygen and never use glucose.",
                correct=False,
            ),
            dict(
                id="c",
                label="The lungs will start digesting food instead of exchanging gases.",
                correct=False,
            ),
            dict(
                id="d",
                label="Muscle cells will run faster because they have less glucose to carry.",
                correct=False,
            ),
        ],
        hint="Cellular respiration needs BOTH inputs: Glucose + O₂ → Energy. What happens if one input is limited?",
        explanation="Because body systems are interdependent, a problem in the digestive system (reduced glucose absorption) limits the fuel carried by the circulatory system to muscle cells, reducing energy release during exercise.",
    ),
}

DEFAULT_GAS_PROBLEMS = (
    "ge-exercise-rates",
    "ge-double-loop",
    "ge-alveoli-diffusion",
    "ge-systemic-loop",
    "ge-muscle-capillary",
)
DEFAULT_DIGESTION_PROBLEMS = (
    "dig-small-intestine-villi",
    "dig-mech-vs-chem",
    "dig-stomach-pepsin",
    "dig-large-intestine",
    "dig-oesophagus-peristalsis",
)
DEFAULT_SYSTEMS_PROBLEMS = (
    "sys-respiration-supply",
    "sys-waste-removal",
    "sys-circulatory-bridge",
    "sys-kidneys-excretion",
    "sys-failure-impact",
)

# ---------------------------------------------------------------------------
# Built-in scenario bank
# ---------------------------------------------------------------------------

BANK = {
    "cardio-rest-exercise": dict(
        mode="cardiorespiratory",
        title="Circulatory & Respiratory Simulator (Rest vs Exercise)",
        text="Slide the activity level from Rest to Sprint to observe how heart rate, breathing rate, blood flow speed, and O₂/CO₂ exchange at the alveoli and muscle cells respond in real time.",
        goal="Compare blood flow and gas exchange at Rest vs Sprint. Click any organ to inspect its role.",
        activity=0,
        showLabels=True,
        showLinks=True,
        autoPlay=True,
    ),
    "cardio-sprint": dict(
        mode="cardiorespiratory",
        title="Exercise Response: High-Intensity Sprint",
        text="Observe the double-loop circulatory system and alveoli under peak exercise demand. Lower the slider to watch the body recover back to rest.",
        goal="Explain why both heart rate and breathing rate must rise together during sprinting.",
        activity=90,
        showLabels=True,
        showLinks=True,
        autoPlay=True,
    ),
    "digestive-journey": dict(
        mode="digestive",
        title="The Digestive Journey: Mouth to Large Intestine",
        text="Step through the five main stages of the digestive tract to see mechanical vs chemical digestion, enzyme action, molecule breakdown, and nutrient/water absorption.",
        goal="Trace how a cheese sandwich (starch, protein, fat, water) is broken down and absorbed into the bloodstream.",
        stage="mouth",
        showLabels=True,
    ),
    "digestive-absorption": dict(
        mode="digestive",
        title="Nutrient Absorption & Villi Explorer",
        text="Start at the small intestine to examine how villi bridge the digestive and circulatory systems, then compare with water reabsorption in the large intestine.",
        goal="Identify which nutrients enter the blood at the small intestine vs what is absorbed in the large intestine.",
        stage="small-intestine",
        showLabels=True,
    ),
    "four-systems": dict(
        mode="systems",
        title="How Four Body Systems Work Together",
        text="Select a substance (Oxygen, Glucose, Carbon Dioxide, or Urea & Water) to trace how the Digestive, Respiratory, Circulatory, and Excretory systems cooperate to sustain every cell.",
        goal="Trace both the inputs needed for cellular respiration (O₂ + Glucose) and the wastes removed (CO₂ + Urea).",
        substance="oxygen",
    ),
    "assess-gas-exchange": dict(
        mode="assess",
        task="gas-exchange",
        title="Check-Up: Circulatory & Respiratory Systems",
        text="Test your understanding of the double-loop circulatory system, alveoli gas exchange, and the body's response to exercise.",
        goal="Answer all 5 questions using evidence from the double-loop model.",
        problems=list(DEFAULT_GAS_PROBLEMS),
    ),
    "assess-digestion": dict(
        mode="assess",
        task="digestion",
        title="Check-Up: The Digestive Journey",
        text="Test your understanding of mechanical vs chemical digestion, digestive enzymes, peristalsis, and nutrient/water absorption.",
        goal="Match each digestive organ and enzyme to its function.",
        problems=list(DEFAULT_DIGESTION_PROBLEMS),
    ),
    "assess-systems": dict(
        mode="assess",
        task="systems",
        title="Check-Up: Interdependent Body Systems",
        text="Apply your understanding of how the digestive, respiratory, circulatory, and excretory systems work together to sustain life.",
        goal="Connect inputs, transport, cellular respiration, and waste removal across all four systems.",
        problems=list(DEFAULT_SYSTEMS_PROBLEMS),
    ),
    "assess-mixed": dict(
        mode="assess",
        task="mixed",
        title="Multi-Cellular Organ Systems Assessment",
        text="A combined Year 8 check-up covering circulatory/respiratory gas exchange, the digestive journey, and how all four organ systems cooperate.",
        goal="Complete all 6 questions across gas exchange, digestion, and system integration.",
        problems=[
            "ge-exercise-rates",
            "ge-double-loop",
            "dig-small-intestine-villi",
            "dig-mech-vs-chem",
            "sys-respiration-supply",
            "sys-waste-removal",
        ],
    ),
}

# ---------------------------------------------------------------------------
# Parsing helpers
# ---------------------------------------------------------------------------


class BodySystemsError(ValueError):
    pass


def _slug(text):
    return re.sub(r"[\s_]+", "-", str(text).strip().lower())


def choice(allowed, aliases=None):
    aliases = aliases or {}

    def _parse(val):
        k = _slug(val)
        k = aliases.get(k, k)
        if k not in allowed:
            raise ValueError(
                'invalid choice "%s" (choose from %s)' % (val, ", ".join(allowed))
            )
        return k

    return _parse


def stage_key(val):
    k = _slug(val)
    k = STAGE_ALIASES.get(k, k)
    if k not in DIGESTIVE_STAGES:
        raise BodySystemsError(
            'unknown digestive stage "%s" (choose from %s)'
            % (val, ", ".join(DIGESTIVE_STAGES))
        )
    return k


def substance_key(val):
    k = _slug(val)
    k = SUBSTANCE_ALIASES.get(k, k)
    if k not in SUBSTANCES:
        raise BodySystemsError(
            'unknown substance "%s" (choose from %s)'
            % (val, ", ".join(SUBSTANCES))
        )
    return k


def problem_key(val):
    k = _slug(val)
    if k not in PROBLEMS:
        raise BodySystemsError(
            'unknown problem "%s" (choose from %s)'
            % (val, ", ".join(sorted(PROBLEMS)))
        )
    return k


def parse_list(val, item_fn):
    parts = [p.strip() for p in re.split(r"[,;]+", val) if p.strip()]
    if not parts:
        raise BodySystemsError("expected at least one item")
    return [item_fn(p) for p in parts]


def _bool_flag(value, field_name):
    k = _slug(value)
    if k in ("on", "true", "yes", "1"):
        return True
    if k in ("off", "false", "no", "0"):
        return False
    raise BodySystemsError('%s: expected "on" or "off" (got "%s")' % (field_name, value))


def _parse_activity(value):
    k = _slug(value)
    if k in ACTIVITY_PRESETS:
        return ACTIVITY_PRESETS[k]
    cleaned = str(value).strip().rstrip("%")
    try:
        num = int(round(float(cleaned)))
    except ValueError:
        raise BodySystemsError(
            'activity: expected 0-100 or a preset (%s)'
            % ", ".join(sorted(("rest", "walk", "jog", "sprint")))
        )
    return max(0, min(100, num))


# ---------------------------------------------------------------------------
# Node
# ---------------------------------------------------------------------------


class bodysystems_node(nodes.General, nodes.Element):
    pass


def visit_bodysystems_html(self, node):
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-bs="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded)
    )


def depart_bodysystems_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


# ---------------------------------------------------------------------------
# Directive
# ---------------------------------------------------------------------------


class BodySystemsDirective(SphinxDirective):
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
            "bodysystems: " + msg,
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
            "activity": 0,
            "showLabels": True,
            "showLinks": True,
            "autoPlay": True,
            "stage": "mouth",
            "substance": "oxygen",
            "problems": None,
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
                        raise BodySystemsError(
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
                elif k in ("activity", "effort", "exercise"):
                    data["activity"] = _parse_activity(val)
                elif k in ("labels", "organ-labels"):
                    data["showLabels"] = _bool_flag(val, k)
                elif k in ("links", "system-links"):
                    data["showLinks"] = _bool_flag(val, k)
                elif k in ("autoplay", "auto-play", "animate"):
                    data["autoPlay"] = _bool_flag(val, k)
                elif k in ("stage", "organ", "start-stage"):
                    data["stage"] = stage_key(val)
                elif k in ("substance", "molecule", "trace"):
                    data["substance"] = substance_key(val)
                elif k in ("problems", "questions"):
                    data["problems"] = parse_list(val, problem_key)
                else:
                    self._warn("unknown option line '%s:' - ignored.", key.strip())
            except (BodySystemsError, ValueError) as exc:
                self._warn("%s", exc)

        return data

    def _build_problems(self, task, problem_keys):
        if problem_keys:
            keys = problem_keys
        elif task == "gas-exchange":
            keys = list(DEFAULT_GAS_PROBLEMS)
        elif task == "digestion":
            keys = list(DEFAULT_DIGESTION_PROBLEMS)
        elif task == "systems":
            keys = list(DEFAULT_SYSTEMS_PROBLEMS)
        else:
            keys = [
                "ge-exercise-rates",
                "ge-double-loop",
                "dig-small-intestine-villi",
                "dig-mech-vs-chem",
                "sys-respiration-supply",
                "sys-waste-removal",
            ]
        out = []
        for k in keys[:10]:
            p = dict(PROBLEMS[k])
            p["id"] = k
            out.append(p)
        return out

    def run(self):
        data = self._read_content()
        task = self.options.get("task") or data["task"]
        mode = self.options.get("mode") or data["mode"]
        if not mode:
            if task in TASKS or data["problems"]:
                mode = "assess"
            else:
                mode = "cardiorespiratory"

        if mode != "assess" and task:
            self._warn(":task: %s only applies to assess mode - ignored.", task)
            task = None
        if mode == "assess" and not task:
            task = "mixed"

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

        if mode == "cardiorespiratory":
            config.update(
                {
                    "activity": data["activity"],
                    "showLabels": data["showLabels"],
                    "showLinks": data["showLinks"],
                    "autoPlay": data["autoPlay"],
                }
            )
        elif mode == "digestive":
            config.update(
                {
                    "stage": data["stage"],
                    "showLabels": data["showLabels"],
                }
            )
        elif mode == "systems":
            config.update(
                {
                    "substance": data["substance"],
                }
            )
        else:
            config["items"] = self._build_problems(task, data["problems"])

        node = bodysystems_node()
        node["classes_html"] = ["bs-block"] + list(self.options.get("class", []))
        node["config"] = config

        fallback = nodes.container(classes=["bs-fallback"])
        if mode == "cardiorespiratory":
            label = "Interactive circulatory and respiratory rest vs exercise simulator"
        elif mode == "digestive":
            label = "Interactive digestive journey simulator"
        elif mode == "systems":
            label = "Interactive four-systems body integration explorer"
        else:
            label = "Interactive multi-cellular organ systems assessment"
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
# Page assets (added only on pages that use .. bodysystems::)
# ---------------------------------------------------------------------------

_PAGE_MARKERS = ("bs-block",)
_PAGE_ASSETS = (
    ("css", "bodysystems.css", dict()),
    ("js", "bodysystems.js", dict(defer="defer")),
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
        bodysystems_node,
        html=(visit_bodysystems_html, depart_bodysystems_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("bodysystems", BodySystemsDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
