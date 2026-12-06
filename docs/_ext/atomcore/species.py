"""The particles shared by the particles and chemchange extensions, and
reading "count formula" items from directive content.

Each extension adds its own extras to BASE_SPECIES, e.g.

    from atomcore.species import BASE_SPECIES, split_count
    KNOWN_SPECIES = BASE_SPECIES | {'NaCl'}
"""

import re

# Must match BASE_SPECIES in _static/atomcore.js
BASE_SPECIES = frozenset({
    # elements made of single atoms
    'He', 'Ne', 'Ar', 'Kr', 'Hg', 'Cu', 'Fe', 'Mg', 'Al', 'Na', 'C',
    # elements made of molecules
    'H2', 'O2', 'N2', 'Cl2', 'F2', 'Br2', 'I2', 'O3', 'S8', 'P4',
    # compounds
    'H2O', 'CO2', 'CO', 'NH3', 'CH4', 'HCl', 'NO', 'NO2', 'SO2', 'H2S',
    'CCl4', 'HF',
})

SUBSCRIPTS = str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789')
COUNT_FIRST_RE = re.compile(r'^(\d+)\s*[x×*]?\s*([A-Za-z0-9₀-₉]+)$')
COUNT_LAST_RE = re.compile(r'^([A-Za-z0-9₀-₉]+)\s*[x×*]?\s*(\d+)$')


def split_count(item, known):
    """``"6 H2"`` -> ``("H2", 6)``.  ``"H2 x 6"`` and ``"H2 6"`` also work.

    A known formula on its own is one particle, so ``"CO2"`` is one CO2 (not
    2 CO) and ``"CH4"`` is one CH4 (not 4 CH).  Subscript digits are changed
    to normal digits.  The formula is not checked against ``known`` here:
    the caller does that, so it can give its own warning.
    """
    item = item.strip()
    if item.translate(SUBSCRIPTS) in known:
        formula, count = item, 1
    else:
        match = COUNT_FIRST_RE.match(item)
        if match:
            count, formula = int(match.group(1)), match.group(2)
        else:
            match = COUNT_LAST_RE.match(item)
            if match:
                formula, count = match.group(1), int(match.group(2))
            else:
                formula, count = item, 1
    return formula.translate(SUBSCRIPTS), count
