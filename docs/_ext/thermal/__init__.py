"""thermal - a Sphinx directive for Year 7-8 particle model, phase changes,
heating/cooling curves, and thermal energy transfer (conduction, convection,
and radiation).

Supports:
- curve    : Heating/Cooling Curve + Live Animated Particle Chamber (reusing
             atomcore styling) synced to a live Temperature vs Time graph.
- transfer : Side-by-side animated models of conduction (metal vs wood),
             convection (fluid density loop), and radiation (matte black vs
             shiny silver surfaces).
- all      : Tabbed explorer combining both Curve and Heat Transfer modes.
"""

from .thermal import setup  # noqa: F401
