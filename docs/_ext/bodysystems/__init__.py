"""bodysystems - a Sphinx directive for an interactive Multi-Cellular Organ
Systems Simulator (Victorian Curriculum v2.0, Year 8 Biological Sciences).

Supports interactive exploration of how body systems (digestive, respiratory,
circulatory, and excretory) work together to sustain life:
- cardiorespiratory: Circulatory + Respiratory (Rest vs Exercise) double-loop
  simulator with live heart rate, breathing rate, and O2/CO2 gas exchange
- digestive: Interactive Digestive Journey step-through (mouth -> oesophagus ->
  stomach -> small intestine -> large intestine) with mechanical vs chemical
  digestion, enzymes, and nutrient/water absorption
- systems: Four-Systems Integration Hub tracing oxygen, glucose, carbon dioxide,
  and urea across digestive, respiratory, circulatory, and excretory systems
- assess: Formative assessment tasks with activitygroup integration
"""

from .bodysystems import setup  # noqa: F401
