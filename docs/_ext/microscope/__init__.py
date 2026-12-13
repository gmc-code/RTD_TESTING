"""microscope - a Sphinx directive for an interactive Virtual Light Microscope
& Cell Explorer (Victorian Curriculum v2.0, Biological Sciences).

Supports an Explorer mode (working coarse/fine focus knobs, 4x/10x/40x
objective lens turret with dynamic field of view & total magnification,
diaphragm light control, 6 biological specimens with toggleable stain and
clickable structure-to-function organelles) and Assessment tasks (focus &
identify mystery slides, calculate total magnification, and estimate cell
size from the field of view).
"""

from .microscope import setup  # noqa: F401
