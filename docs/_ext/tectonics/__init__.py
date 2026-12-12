"""tectonics - a Sphinx directive for interactive plate tectonics simulations.

Supports a Boundary Explorer (divergent, oceanic-continental convergent,
continental-continental convergent, and transform boundaries with a time/speed
slider, animated cross-sections, landforms, and earthquake depth patterns) and
Predict & Diagnose tasks (identify the boundary type and plate motion arrows
from landform, earthquake, and volcano clues).
"""

from .tectonics import setup  # noqa: F401
