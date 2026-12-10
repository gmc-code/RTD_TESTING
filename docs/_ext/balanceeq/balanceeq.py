"""balanceeq - a Sphinx directive for balancing chemical equations.

Each formula in the equation has a coefficient with - and + buttons.  A
table counts the atoms of each element on the reactant and product sides,
and updates as the coefficients change, so students can see which elements
still do not match.  Molecule diagrams (drawn by the shared atomcore
extension) can show the right number of each molecule.

    .. balanceeq::
        :level: medium
        :dynamic:

    .. balanceeq::

        Making water: H2 + O2 -> H2O | hydrogen + oxygen -> water
        Burning methane: CH4 + O2 -> CO2 + H2O
        Rusting: 4 Fe + O2 -> Fe2O3

A number in front of a formula in the content is given (it is shown but
cannot be changed), as a starting point for a harder equation.

This module reads the equations, works out the balanced coefficients (the
lowest whole numbers) and passes everything to the page as JSON.  The
JavaScript in _static/balanceeq.js draws it; it does not need to balance
anything itself.  The atoms are drawn by the shared atomcore extension,
which setup() loads first.
"""

import html
import json
import re
import zlib
from collections import Counter
from fractions import Fraction
from math import gcd
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# elements and formulas
# ---------------------------------------------------------------------------

ELEMENT_SYMBOLS = frozenset("""
H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu
Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba
La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb
Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs
Mt Ds Rg Cn Nh Fl Mc Lv Ts Og
""".split())

# Relative atomic masses (the rounded values used in school chemistry)
ATOMIC_MASSES = {
    'H': 1, 'He': 4, 'Li': 7, 'Be': 9, 'B': 11, 'C': 12, 'N': 14, 'O': 16, 'F': 19,
    'Ne': 20, 'Na': 23, 'Mg': 24, 'Al': 27, 'Si': 28, 'P': 31, 'S': 32, 'Cl': 35.5,
    'Ar': 40, 'K': 39, 'Ca': 40, 'Sc': 45, 'Ti': 48, 'V': 51, 'Cr': 52, 'Mn': 55,
    'Fe': 56, 'Co': 59, 'Ni': 59, 'Cu': 63.5, 'Zn': 65, 'Ga': 70, 'Ge': 73, 'As': 75,
    'Se': 79, 'Br': 80, 'Kr': 84, 'Rb': 85.5, 'Sr': 88, 'Y': 89, 'Zr': 91, 'Nb': 93,
    'Mo': 96, 'Ag': 108, 'Cd': 112, 'Sn': 119, 'Sb': 122, 'Te': 128, 'I': 127,
    'Xe': 131, 'Cs': 133, 'Ba': 137, 'W': 184, 'Pt': 195, 'Au': 197, 'Hg': 201,
    'Pb': 207, 'Bi': 209, 'U': 238,
}

SUBSCRIPTS = str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789')
STATE_RE = re.compile(r'\s*\((s|l|g|aq)\)\s*$', re.IGNORECASE)
ARROW_RE = re.compile(r'\s*(?:->|→|=>|⟶|=)\s*')
# the arrows that stop "Name: equation" being split at the colon ("=" is
# left out, so a name such as "E = mc2 demo:" still works)
NAME_ARROW_RE = re.compile(r'->|→|=>|⟶')
COEFF_RE = re.compile(r'^(\d+)\s*(.+)$')
TOKEN_RE = re.compile(r'([A-Z][a-z]?)|(\d+)|([(\[])|([)\]])|(\S)')

MAX_EQUATIONS = 8
MAX_TERMS = 6
MIN_MAX, MAX_MAX = 2, 30          # range for :max:
SIZE_NAMES = ('small', 'medium', 'large', 'x-large')
MIN_SIZE, MAX_SIZE = 4, 20


class FormulaError(ValueError):
    pass


def _parse_group(text):
    """Atoms in a formula without a dot, e.g. ``Al2(SO4)3``."""
    stack = [Counter()]
    last = None                   # the Counter the next number multiplies
    pos = 0
    for match in TOKEN_RE.finditer(text):
        if match.start() != pos and text[pos:match.start()].strip():
            raise FormulaError('cannot read "%s"' % text[pos:match.start()])
        pos = match.end()
        symbol, number, opening, closing, other = match.groups()
        if symbol:
            if symbol not in ELEMENT_SYMBOLS:
                raise FormulaError('"%s" is not an element symbol' % symbol)
            last = Counter({symbol: 1})
            stack[-1] += last
        elif number:
            if last is None:
                raise FormulaError('a number must come after an element or a bracket')
            n = int(number)
            if n == 0:
                raise FormulaError('a subscript cannot be 0')
            for el, k in last.items():
                stack[-1][el] += k * (n - 1)
            last = None
        elif opening:
            stack.append(Counter())
            last = None
        elif closing:
            if len(stack) == 1:
                raise FormulaError('a closing bracket has no opening bracket')
            inner = stack.pop()
            stack[-1] += inner
            last = inner
        else:
            raise FormulaError('"%s" cannot be in a formula' % other)
    if len(stack) != 1:
        raise FormulaError('a bracket is not closed')
    if not stack[0]:
        raise FormulaError('no elements')
    return stack[0]


def parse_formula(text):
    """``"Ca(OH)2"`` -> ``Counter({'O': 2, 'H': 2, 'Ca': 1})``.

    Brackets (round or square) and a hydrate dot (``CuSO4.5H2O`` or
    ``CuSO4·5H2O``) can be used.  Subscript digits are changed to normal
    digits.  Raises FormulaError for anything that cannot be read.
    """
    text = text.translate(SUBSCRIPTS).strip()
    if not text:
        raise FormulaError('no formula')
    total = Counter()
    for k, part in enumerate(re.split(r'[.·•*]', text)):
        part = part.strip()
        times = 1
        if k > 0:
            match = re.match(r'^(\d+)\s*(.*)$', part)
            if match:
                times, part = int(match.group(1)), match.group(2)
                if times == 0:
                    raise FormulaError('the number in front of a hydrate cannot be 0')
        group = _parse_group(part)
        for el, n in group.items():
            total[el] += n * times
    return total


def element_order(terms):
    """Elements in the order they first appear in the equation."""
    order = []
    for term in terms:
        for symbol in re.findall(r'[A-Z][a-z]?', term['formula']):
            if symbol not in order:
                order.append(symbol)
    return order


def solve(terms, elements):
    """The lowest whole-number coefficients that balance the equation.

    Returns (coefficients, problem): coefficients is a list of positive
    whole numbers or None, and problem says why there is no single answer.
    """
    # one row per element: reactant atoms positive, product atoms negative
    rows = []
    for el in elements:
        row = []
        for term in terms:
            n = term['atoms'].get(el, 0)
            row.append(Fraction(n if term['side'] == 'left' else -n))
        rows.append(row)
    cols = len(terms)

    # reduced row echelon form
    pivots = []
    r = 0
    for c in range(cols):
        pivot = next((i for i in range(r, len(rows)) if rows[i][c] != 0), None)
        if pivot is None:
            continue
        rows[r], rows[pivot] = rows[pivot], rows[r]
        lead = rows[r][c]
        rows[r] = [v / lead for v in rows[r]]
        for i in range(len(rows)):
            if i != r and rows[i][c] != 0:
                factor = rows[i][c]
                rows[i] = [a - factor * b for a, b in zip(rows[i], rows[r])]
        pivots.append(c)
        r += 1
        if r == len(rows):
            break

    free = [c for c in range(cols) if c not in pivots]
    if not free:
        return None, 'it cannot be balanced (check the formulas)'
    if len(free) > 1:
        return None, ('it can be balanced in more than one way (it is really two '
                      'reactions written together)')

    f = free[0]
    values = [Fraction(0)] * cols
    values[f] = Fraction(1)
    for row_index, c in enumerate(pivots):
        values[c] = -rows[row_index][f]
    if any(v <= 0 for v in values):
        if all(v < 0 for v in values):
            values = [-v for v in values]
        else:
            return None, 'it cannot be balanced with every formula on its side of the arrow'
    if any(v <= 0 for v in values):
        return None, 'it cannot be balanced with every formula on its side of the arrow'

    lcm = 1
    for v in values:
        lcm = lcm * v.denominator // gcd(lcm, v.denominator)
    whole = [int(v * lcm) for v in values]
    common = 0
    for n in whole:
        common = gcd(common, n)
    return [n // common for n in whole], ''


def parse_equation(text):
    """``"2 H2 + O2 -> 2 H2O"`` -> list of terms.

    Each term: formula, state (or ''), side ('left' or 'right'), given (a
    number written in front, or None) and atoms (a Counter).
    Raises FormulaError for anything that cannot be read.
    """
    sides = ARROW_RE.split(text.strip())
    if len(sides) != 2 or not sides[0].strip() or not sides[1].strip():
        raise FormulaError('an equation needs reactants, one arrow (->) and products')
    terms = []
    for side_name, side in zip(('left', 'right'), sides):
        for raw in side.split('+'):
            raw = raw.strip()
            if not raw:
                raise FormulaError('a "+" has nothing next to it')
            state = ''
            match = STATE_RE.search(raw)
            if match:
                state = match.group(1).lower()
                raw = raw[:match.start()].strip()
            given = None
            match = COEFF_RE.match(raw)
            if match:
                given, raw = int(match.group(1)), match.group(2).strip()
                if given == 0:
                    raise FormulaError('a coefficient cannot be 0')
            formula = raw.translate(SUBSCRIPTS).replace(' ', '')
            atoms = parse_formula(formula)
            terms.append({'formula': formula, 'state': state, 'side': side_name,
                          'given': given, 'atoms': atoms})
    return terms


# ---------------------------------------------------------------------------
# built-in equations
# ---------------------------------------------------------------------------

# key: (level, name, equation, word equation)
BANK = {
    # easy: two or three formulas, one change fixes most of it
    'water': ('easy', 'Making water', 'H2 + O2 -> H2O', 'hydrogen + oxygen -> water'),
    'ammonia': ('easy', 'Making ammonia', 'N2 + H2 -> NH3', 'nitrogen + hydrogen -> ammonia'),
    'magnesium-burning': ('easy', 'Burning magnesium', 'Mg + O2 -> MgO',
                          'magnesium + oxygen -> magnesium oxide'),
    'sodium-chloride': ('easy', 'Making salt', 'Na + Cl2 -> NaCl',
                        'sodium + chlorine -> sodium chloride'),
    'hydrogen-chloride': ('easy', 'Making hydrogen chloride', 'H2 + Cl2 -> HCl',
                          'hydrogen + chlorine -> hydrogen chloride'),
    'peroxide': ('easy', 'Hydrogen peroxide breaking down', 'H2O2 -> H2O + O2',
                 'hydrogen peroxide -> water + oxygen'),
    'copper-oxide': ('easy', 'Heating copper in air', 'Cu + O2 -> CuO',
                     'copper + oxygen -> copper oxide'),
    'electrolysis': ('easy', 'Splitting water (electrolysis)', 'H2O -> H2 + O2',
                     'water -> hydrogen + oxygen'),
    'calcium-oxide': ('easy', 'Burning calcium', 'Ca + O2 -> CaO',
                      'calcium + oxygen -> calcium oxide'),
    'carbon-monoxide': ('easy', 'Carbon burning in little air', 'C + O2 -> CO',
                        'carbon + oxygen -> carbon monoxide'),
    # medium: three or four formulas
    'methane-burning': ('medium', 'Burning methane', 'CH4 + O2 -> CO2 + H2O',
                        'methane + oxygen -> carbon dioxide + water'),
    'aluminium-oxide': ('medium', 'Aluminium reacting with oxygen', 'Al + O2 -> Al2O3',
                        'aluminium + oxygen -> aluminium oxide'),
    'rusting': ('medium', 'Iron rusting', 'Fe + O2 -> Fe2O3',
                'iron + oxygen -> iron(III) oxide'),
    'zinc-acid': ('medium', 'Zinc in hydrochloric acid', 'Zn + HCl -> ZnCl2 + H2',
                  'zinc + hydrochloric acid -> zinc chloride + hydrogen'),
    'magnesium-acid': ('medium', 'Magnesium in hydrochloric acid', 'Mg + HCl -> MgCl2 + H2',
                       'magnesium + hydrochloric acid -> magnesium chloride + hydrogen'),
    'potassium-chlorate': ('medium', 'Heating potassium chlorate', 'KClO3 -> KCl + O2',
                           'potassium chlorate -> potassium chloride + oxygen'),
    'marble-acid': ('medium', 'Marble chips in acid', 'CaCO3 + HCl -> CaCl2 + H2O + CO2',
                    'calcium carbonate + hydrochloric acid -> '
                    'calcium chloride + water + carbon dioxide'),
    'sodium-water': ('medium', 'Sodium in water', 'Na + H2O -> NaOH + H2',
                     'sodium + water -> sodium hydroxide + hydrogen'),
    'neutralisation': ('medium', 'Neutralising sulfuric acid', 'NaOH + H2SO4 -> Na2SO4 + H2O',
                       'sodium hydroxide + sulfuric acid -> sodium sulfate + water'),
    'aluminium-chloride': ('medium', 'Aluminium in chlorine', 'Al + Cl2 -> AlCl3',
                           'aluminium + chlorine -> aluminium chloride'),
    # hard: bigger numbers, or brackets
    'propane-burning': ('hard', 'Burning propane (BBQ gas)', 'C3H8 + O2 -> CO2 + H2O',
                        'propane + oxygen -> carbon dioxide + water'),
    'ethane-burning': ('hard', 'Burning ethane', 'C2H6 + O2 -> CO2 + H2O',
                       'ethane + oxygen -> carbon dioxide + water'),
    'butane-burning': ('hard', 'Burning butane (lighter fuel)', 'C4H10 + O2 -> CO2 + H2O',
                       'butane + oxygen -> carbon dioxide + water'),
    'ethanol-burning': ('hard', 'Burning ethanol', 'C2H5OH + O2 -> CO2 + H2O',
                        'ethanol + oxygen -> carbon dioxide + water'),
    'respiration': ('hard', 'Respiration', 'C6H12O6 + O2 -> CO2 + H2O',
                    'glucose + oxygen -> carbon dioxide + water'),
    'photosynthesis': ('hard', 'Photosynthesis', 'CO2 + H2O -> C6H12O6 + O2',
                       'carbon dioxide + water -> glucose + oxygen'),
    'aluminium-acid': ('hard', 'Aluminium in hydrochloric acid', 'Al + HCl -> AlCl3 + H2',
                       'aluminium + hydrochloric acid -> aluminium chloride + hydrogen'),
    'blast-furnace': ('hard', 'Making iron in a blast furnace', 'Fe2O3 + CO -> Fe + CO2',
                      'iron(III) oxide + carbon monoxide -> iron + carbon dioxide'),
    'thermite': ('hard', 'The thermite reaction', 'Al + Fe2O3 -> Al2O3 + Fe',
                 'aluminium + iron(III) oxide -> aluminium oxide + iron'),
    'limewater-acid': ('hard', 'Calcium hydroxide and acid', 'Ca(OH)2 + HCl -> CaCl2 + H2O',
                       'calcium hydroxide + hydrochloric acid -> calcium chloride + water'),
    'aluminium-sulfate': ('hard', 'Aluminium sulfate and sodium hydroxide',
                          'Al2(SO4)3 + NaOH -> Al(OH)3 + Na2SO4',
                          'aluminium sulfate + sodium hydroxide -> '
                          'aluminium hydroxide + sodium sulfate'),
}
LEVELS = ('easy', 'medium', 'hard')


def build_equation(text, name='', word='', note=''):
    """One equation for the page, or raises FormulaError."""
    terms = parse_equation(text)
    if len(terms) > MAX_TERMS:
        raise FormulaError('at most %d formulas can be in one equation' % MAX_TERMS)
    elements = element_order(terms)
    left = set().union(*(t['atoms'] for t in terms if t['side'] == 'left'))
    right = set().union(*(t['atoms'] for t in terms if t['side'] == 'right'))
    if left != right:
        missing = sorted(left ^ right)
        raise FormulaError('%s is only on one side of the arrow' % ', '.join(missing))
    answer, problem = solve(terms, elements)
    if answer is None:
        raise FormulaError(problem)
    return {
        'name': name,
        'word': word,
        'note': note,
        'elements': elements,
        'terms': [{'formula': t['formula'], 'state': t['state'], 'side': t['side'],
                   'given': t['given'], 'answer': a, 'atoms': dict(t['atoms'])}
                  for t, a in zip(terms, answer)],
    }


# ---------------------------------------------------------------------------
# polyatomic ions (counted as groups with :ions:)
# ---------------------------------------------------------------------------

# Must match ION_NAMES in _static/balanceeq.js
IONS = ('HCO3', 'MnO4', 'ClO3', 'SO4', 'SO3', 'NO3', 'NO2', 'CO3', 'PO4', 'NH4', 'OH')


def ion_units(formula):
    """``"Al2(SO4)3"`` -> ``Counter({'SO4': 3, 'Al': 2})``: the formula as
    polyatomic ions plus single atoms.  An ion is found in brackets, at the
    end of the formula (``Na2SO4``, ``NaOH``) or, for NH4, at the start.  A
    formula that is only the ion's atoms (e.g. the gas NO2) is not an ion.
    """
    text = re.split(r'[.·•*]', formula)[0]
    if text in IONS:
        return parse_formula(formula)
    # the water (or anything else) after a hydrate dot stays as atoms
    units = parse_formula(formula) - parse_formula(text)
    for ion in IONS:
        pattern = re.compile(r'[(\[]' + ion + r'[)\]](\d*)')
        for match in pattern.finditer(text):
            units[ion] += int(match.group(1) or 1)
        text = pattern.sub('', text)
    for ion in IONS:
        # an ion's first letter is a capital, so it always starts a symbol
        if text.endswith(ion) and (len(text) > len(ion) or units):
            units[ion] += 1
            text = text[:-len(ion)]
            break
    if text.startswith('NH4') and len(text) > 3:
        units['NH4'] += 1
        text = text[3:]
    if text:
        units += parse_formula(text)
    return units


def ion_groups(entry):
    """The ions that stay together in this equation, as
    ``{'order': [...], 'units': [Counter, ...]}``, or None.

    An ion is used only if it is on both sides and the equation still
    balances when it is counted as one group (so the OH in ethanol, which
    is not a hydroxide ion, is not used).
    """
    try:
        full = [ion_units(t['formula']) for t in entry['terms']]
    except FormulaError:
        return None
    sides = {'left': set(), 'right': set()}
    for units, term in zip(full, entry['terms']):
        sides[term['side']].update(k for k in units if k in IONS)
    candidates = [ion for ion in IONS if ion in sides['left'] and ion in sides['right']]

    def units_with(ions):
        out = []
        for units in full:
            u = Counter()
            for key, n in units.items():
                if key in IONS and key not in ions:
                    u += Counter({el: k * n for el, k in parse_formula(key).items()})
                else:
                    u[key] += n
            out.append(u)
        return out

    def balances(units):
        totals = {'left': Counter(), 'right': Counter()}
        for u, term in zip(units, entry['terms']):
            for key, n in u.items():
                totals[term['side']][key] += n * term['answer']
        return totals['left'] == totals['right']

    chosen = []
    for ion in candidates:
        if balances(units_with(chosen + [ion])):
            chosen.append(ion)
    if not chosen:
        return None
    units = units_with(chosen)
    used = set().union(*units)
    # the elements in the order they appear in the equation, then the ions
    order = [el for el in entry['elements'] if el in used]
    for u in units:
        for key in u:
            if key in IONS and key not in order:
                order.append(key)
    return {'order': order, 'units': [dict(u) for u in units]}


def formula_mass(atoms):
    """Relative formula mass, or None if an element's mass is not listed."""
    total = 0
    for el, n in atoms.items():
        if el not in ATOMIC_MASSES:
            return None
        total += ATOMIC_MASSES[el] * n
    return round(total, 1)


def with_masses(entry):
    """A copy of the equation with the relative mass of each formula
    (``masses``), or None if one of its elements has no listed mass."""
    masses = [formula_mass(t['atoms']) for t in entry['terms']]
    out = dict(entry)
    out['masses'] = None if None in masses else masses
    return out


def _bank_entries():
    out = {}
    for key, (level, name, text, word) in BANK.items():
        entry = build_equation(text, name, word)
        entry['key'] = key
        entry['level'] = level
        out[key] = entry
    return out


BANK_ENTRIES = _bank_entries()     # checked when Sphinx loads the extension


# ---------------------------------------------------------------------------
# the directive
# ---------------------------------------------------------------------------

def choice(values):
    def convert(argument):
        return directives.choice((argument or '').strip().lower(), values)
    return convert


def ranged_int(low, high):
    def convert(argument):
        value = directives.nonnegative_int(argument)
        if not low <= value <= high:
            raise ValueError('expected a whole number from %d to %d' % (low, high))
        return value
    return convert


def atom_size(argument):
    """A size name, or a number from 4 to 20 (medium is 10)."""
    text = (argument or '').strip().lower()
    if text in SIZE_NAMES:
        return text
    try:
        value = float(text)
    except ValueError:
        raise ValueError('expected %s or a number from %d to %d'
                         % (', '.join(SIZE_NAMES), MIN_SIZE, MAX_SIZE))
    if not MIN_SIZE <= value <= MAX_SIZE:
        raise ValueError('expected a number from %d to %d' % (MIN_SIZE, MAX_SIZE))
    return value


def word_list(text):
    return [w.strip().lower() for w in re.split(r'[,\n]+', text or '') if w.strip()]


class BalanceEqDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'level': directives.unchanged,
        'equations': directives.unchanged,
        'count': ranged_int(1, MAX_EQUATIONS),
        'counts': choice(('live', 'check', 'input', 'none')),
        'diagrams': choice(('button', 'show', 'none')),
        'size': atom_size,
        'no-symbols': directives.flag,
        'key': choice(('names', 'symbols', 'none')),
        'max': ranged_int(MIN_MAX, MAX_MAX),
        'allow-multiples': directives.flag,
        'no-word': directives.flag,
        'no-hints': directives.flag,
        'mass': directives.flag,
        'ratio': directives.flag,
        'ions': directives.flag,
        'columns': ranged_int(1, 2),
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'no-solution': directives.flag,
        'no-png': directives.flag,
        'no-labels': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('balanceeq: ' + message, *args, location=self.get_location())

    def _parse_levels(self):
        levels = []
        for word in word_list(self.options.get('level', '')):
            if word == 'all':
                return list(LEVELS)
            if word not in LEVELS:
                self._warn('unknown level "%s" (use easy, medium, hard or all) - ignored.', word)
            elif word not in levels:
                levels.append(word)
        return levels

    def _parse_keys(self):
        keys = []
        for word in word_list(self.options.get('equations', '')):
            key = re.sub(r'\s+', '-', word)
            if key in LEVELS:
                names = [k for k, e in BANK_ENTRIES.items() if e['level'] == key]
            elif key in BANK_ENTRIES:
                names = [key]
            else:
                self._warn('unknown equation "%s" (see the list on the balanceeq page) - ignored.',
                           word)
                names = []
            for name in names:
                if name not in keys:
                    keys.append(name)
        return keys

    def _parse_start(self, text, entry, line):
        """``start: 4, 2, 4`` -> a list of starting coefficients, or None."""
        values = [v.strip() for v in re.split(r'[,\s]+', text.strip()) if v.strip()]
        terms = entry['terms']
        if len(values) != len(terms):
            self._warn('start: needs %d numbers (one for each formula) - ignored: %s',
                       len(terms), line)
            return None
        start = []
        for value, term in zip(values, terms):
            if not value.isdigit() or int(value) < 1:
                self._warn('start: numbers must be whole numbers from 1 - ignored: %s', line)
                return None
            number = int(value)
            if term['given'] is not None and number != term['given']:
                self._warn('start: %s is given as %d, so its start number is ignored: %s',
                           term['formula'], term['given'], line)
                number = term['given']
            start.append(number)
        if start == [t['answer'] for t in terms]:
            self._warn('start: is already the answer: %s', line)
        return start

    def _parse_line(self, raw):
        """``name: equation | word equation | note | start: 4, 2, 4``"""
        line = raw.strip()
        parts = [p.strip() for p in line.split('|')]
        start_text = None
        for k in range(len(parts) - 1, 0, -1):
            if re.match(r'^start\s*:', parts[k], re.IGNORECASE):
                start_text = parts.pop(k).split(':', 1)[1]
        first = parts[0]
        word = parts[1] if len(parts) > 1 else ''
        note = ' | '.join(parts[2:]).strip()
        name = ''
        # "Name: equation" - the name is before the first colon, as long as
        # it is not part of the equation itself
        if ':' in first:
            before, after = first.split(':', 1)
            if not NAME_ARROW_RE.search(before):
                name, first = before.strip(), after.strip()
        key = re.sub(r'\s+', '-', first.lower())
        if key in BANK_ENTRIES and not ARROW_RE.search(first):
            entry = dict(BANK_ENTRIES[key])
            entry['name'] = name or entry['name']
            entry['word'] = word or entry['word']
            entry['note'] = note
            if start_text is not None:
                entry['start'] = self._parse_start(start_text, entry, line)
            return entry
        try:
            entry = build_equation(first, name, word, note)
        except FormulaError as error:
            self._warn('%s - line ignored: %s', error, line)
            return None
        for term in entry['terms']:
            if term['given'] is not None and term['given'] != term['answer']:
                self._warn('the given %d %s does not match the balanced equation '
                           '(which needs %d) - shown as a normal coefficient: %s',
                           term['given'], term['formula'], term['answer'], line)
                term['given'] = None
        if all(t['given'] is not None for t in entry['terms']):
            self._warn('every coefficient is given, so there is nothing to balance: %s', line)
        if start_text is not None:
            entry['start'] = self._parse_start(start_text, entry, line)
        return entry

    def run(self):
        equations = []
        for raw in self.content:
            if not raw.strip() or raw.strip().startswith('#'):
                continue
            entry = self._parse_line(raw)
            if entry:
                equations.append(entry)
        if len(equations) > MAX_EQUATIONS:
            self._warn('only the first %d equations are used.', MAX_EQUATIONS)
            equations = equations[:MAX_EQUATIONS]
        if equations and 'dynamic' in self.options:
            self._warn(':dynamic: chooses new equations, so it is only used with no content '
                       '- ignored.')
        if self.content and not equations:
            self._warn('no equations could be read, so a built-in set is used.')

        # the equations a generated set can choose from
        levels = self._parse_levels()
        keys = self._parse_keys()
        if not keys:
            use = levels or ['easy', 'medium']
            keys = [k for k, e in BANK_ENTRIES.items() if e['level'] in use]
        elif levels:
            keys = [k for k in keys if BANK_ENTRIES[k]['level'] in levels] or keys
        bank = [BANK_ENTRIES[k] for k in keys]

        if 'mass' in self.options:
            equations = [with_masses(e) for e in equations]
            bank = [with_masses(e) for e in bank]
            for e in equations:
                if e['masses'] is None:
                    missing = sorted(el for el in e['elements'] if el not in ATOMIC_MASSES)
                    self._warn('no relative atomic mass is listed for %s, so "%s" has no mass row.',
                               ', '.join(missing), e['name'] or e['terms'][0]['formula'])

        if 'ions' in self.options:
            def add_groups(e):
                out = dict(e)
                out['groups'] = ion_groups(e)
                return out
            equations = [add_groups(e) for e in equations]
            bank = [add_groups(e) for e in bank]
            if equations and not any(e['groups'] for e in equations):
                self._warn(':ions: is set, but none of these equations has an ion that stays '
                           'together (e.g. SO4 or OH on both sides).')

        starts = [n for e in equations for n in (e.get('start') or [])]
        biggest = max([t['answer'] for e in (equations or bank) for t in e['terms']] + starts or [1])
        top = max(self.options.get('max', 10), biggest)

        seed = self.options.get('seed')
        if seed is None:
            where = '%s:%s' % (self.env.docname, self.lineno)
            seed = zlib.crc32(where.encode('utf-8'))

        config = {
            'title': self.options.get('title', '').strip(),
            'equations': equations or None,
            'bank': None if equations else bank,
            'count': self.options.get('count', min(3, len(bank))),
            'counts': self.options.get('counts', 'live'),
            'diagrams': self.options.get('diagrams', 'button'),
            'size': self.options.get('size', 'medium'),
            'symbols': 'no-symbols' not in self.options,
            'key': self.options.get('key', 'names'),
            'max': top,
            'allowMultiples': 'allow-multiples' in self.options,
            'word': 'no-word' not in self.options,
            'hints': 'no-hints' not in self.options,
            'mass': 'mass' in self.options,
            'ratio': 'ratio' in self.options,
            'ions': 'ions' in self.options,
            'columns': self.options.get('columns', 1),
            'dynamic': 'dynamic' in self.options and not equations,
            'seed': seed,
            'noSolution': 'no-solution' in self.options,
            'noPng': 'no-png' in self.options,
            'noLabels': 'no-labels' in self.options,
        }
        config_attr = html.escape(json.dumps(config), quote=True)
        html_output = (
            '<div class="beq-block" data-activitygroup-events="check answer" '
            f'data-config="{config_attr}">'
            '<noscript>The equation balancer needs JavaScript.</noscript>'
            '</div>'
        )
        return [nodes.raw('', html_output, format='html')]


# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains this marker), so other pages stay light.
_PAGE_MARKERS = ('beq-block',)
_PAGE_ASSETS = (
    ("js", 'balanceeq.js', dict()),
    ("css", 'balanceeq.css', dict()),
)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def setup(app):
    # the shared atom drawing (loaded once, before balanceeq.js), told to
    # load on balanceeq pages too
    app.setup_extension('atomcore.atomcore')
    from atomcore.atomcore import add_page_marker
    add_page_marker('beq-block')

    app.add_directive('balanceeq', BalanceEqDirective)

    static_path = Path(__file__).parent / '_static'
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {
        'version': '1.0',
        'parallel_read_safe': True,
        'parallel_write_safe': True,
    }
