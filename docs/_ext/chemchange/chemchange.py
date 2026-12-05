"""chemchange - Sphinx directives for physical and chemical change.

``changetype``: before and after particle diagrams.  In a physical change the
same particles are there before and after (they have only moved, e.g.
melting or dissolving).  In a chemical change the atoms regroup into new
molecules.  Students classify each pair, or choose the one that shows a
chemical change, and can write an explanation that must use a key word
(e.g. "atoms").

    .. changetype::
        :dynamic:

    .. changetype::
        :task: which
        :explain:

        Melting: 12 H2O (solid) -> 12 H2O (liquid)
        Hydrogen burning: 6 H2, 3 O2 -> 6 H2O

``changeevidence``: evidence of a chemical change (bubbles, colour change,
precipitate, light, sound, temperature change, smell).  Either a reference
set of icons, or scenario pictures (a reaction in a test tube) where students
choose the evidence.

    .. changeevidence::
        :task: icons

    .. changeevidence::

        Magnesium in acid | bubbles, hotter | Hydrogen gas is made and the tube gets warm.
        Iron nail in copper sulfate | colour: blue -> pale green

``reactiontype``: types of reactions (combination, decomposition, combustion,
precipitation).  Students classify each reaction from a diagram or a word
equation, and/or build its word equation from word tiles.  ``:task: pattern``
shows the general pattern for each type as a reference card.

    .. reactiontype::
        :task: both
        :dynamic:

    .. reactiontype::

        Magnesium burns: magnesium + oxygen -> magnesium oxide | combination
        Copper carbonate heated: copper carbonate -> copper oxide + carbon dioxide

``massconservation``: conservation of mass.  A reaction on a balance before
and after, in an open or a sealed container.  Students explain (or predict)
the reading: a gas escaping, oxygen from the air joining on, or nothing
getting in or out.  Particle diagrams count the atoms on the balance and in
the air.

    .. massconservation::
        :dynamic:

    .. massconservation::
        :task: predict

        Marble chips in acid: marble-acid | open
        Marble chips in acid: marble-acid | sealed

Everything is drawn in the browser with a seeded random number generator,
so the same page always gives the same picture.  The JavaScript is in
_static: chemchange-common.js (shared code, loaded first) and one file for
each directive (changetype.js, changeevidence.js, reactiontype.js and
massconservation.js).  The atoms and particles are drawn by the shared
atomcore extension, which setup() loads first.
This module only checks the options and content and passes them to the page
as JSON.
"""

import html
import json
import re
import zlib
from collections import Counter
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

from atomcore.species import BASE_SPECIES, SUBSCRIPTS, split_count

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# shared
# ---------------------------------------------------------------------------

STATES = ('gas', 'liquid', 'solid')
SIZE_NAMES = ('small', 'medium', 'large', 'x-large')
MIN_SIZE, MAX_SIZE = 6, 24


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
    """A size name, or a number from 6 to 24 (medium is 10.5)."""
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


def page_seed(directive):
    if 'seed' in directive.options:
        return directive.options['seed']
    # the same page always gives the same picture until it is changed
    where = '%s:%s' % (directive.env.docname, directive.lineno)
    return zlib.crc32(where.encode('utf-8'))


def raw_block(css_class, config):
    config_attr = html.escape(json.dumps(config), quote=True)
    html_output = (
        f'<div class="cc-block {css_class}" data-activitygroup-events="check answer" '
        f'data-config="{config_attr}">'
        '<noscript>These diagrams need JavaScript.</noscript>'
        '</div>'
    )
    return [nodes.raw('', html_output, format='html')]


# ---------------------------------------------------------------------------
# changetype
# ---------------------------------------------------------------------------

# The particles shared with particles come from atomcore; chemchange adds a
# sugar particle for dissolving.  Must match the kit's extra particles in
# _static/chemchange-common.js
KNOWN_SPECIES = BASE_SPECIES | {'sugar'}

# Must match CHANGES in _static/changetype.js
PHYSICAL_CHANGES = ('melting', 'freezing', 'boiling', 'condensing',
                    'dry-ice', 'iodine', 'bromine', 'dissolving')
CHEMICAL_CHANGES = ('hydrogen-burning', 'methane-burning', 'ammonia',
                    'hydrogen-chloride', 'carbon-monoxide-burning',
                    'carbon-burning', 'nitrogen-dioxide', 'hydrogen-fluoride',
                    'nitrogen-monoxide', 'electrolysis', 'ozone',
                    'hydrogen-sulfide-burning')
CHANGE_GROUPS = {'physical': PHYSICAL_CHANGES, 'chemical': CHEMICAL_CHANGES}

ARROW_RE = re.compile(r'\s*(?:->|→|=>)\s*')
STATE_RE = re.compile(r'\((gas|liquid|solid|g|l|s)\)\s*$', re.IGNORECASE)
ATOM_RE = re.compile(r'([A-Z][a-z]?)(\d*)')
SHORT_STATE = {'g': 'gas', 'l': 'liquid', 's': 'solid'}
MAX_PAIRS = 8
MAX_PARTICLES = 40


def atoms_of(formula, count):
    """Counter of atoms in ``count`` particles (sugar counts as itself)."""
    if formula == 'sugar':
        return Counter({'sugar': count})
    out = Counter()
    for symbol, number in ATOM_RE.findall(formula):
        out[symbol] += int(number or 1) * count
    return out


class ChangeTypeDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'task': choice(('classify', 'which', 'none')),
        'find': choice(('chemical', 'physical')),
        'changes': directives.unchanged,
        'pairs': ranged_int(1, MAX_PAIRS),
        'columns': ranged_int(1, 4),
        'names': directives.flag,
        'explain': directives.unchanged,
        'keywords': directives.unchanged,
        'state': choice(STATES),
        'size': atom_size,
        'atom-sizes': choice(('real', 'equal')),
        'symbols': directives.flag,
        'key': choice(('names', 'symbols', 'none')),
        'palette': choice(('colour', 'color', 'grey', 'gray')),
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'no-solution': directives.flag,
        'no-size-buttons': directives.flag,
        'no-png': directives.flag,
        'no-labels': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('changetype: ' + message, *args, location=self.get_location())

    def _parse_changes(self):
        names = []
        for word in word_list(self.options.get('changes', '')):
            if word in CHANGE_GROUPS:
                names.extend(CHANGE_GROUPS[word])
            elif word in PHYSICAL_CHANGES or word in CHEMICAL_CHANGES:
                names.append(word)
            else:
                self._warn('unknown change "%s" (use physical, chemical or one of %s) '
                           '- ignored.', word,
                           ', '.join(PHYSICAL_CHANGES + CHEMICAL_CHANGES))
        seen = []
        for name in names:
            if name not in seen:
                seen.append(name)
        return seen

    def _parse_item(self, item, default_state, line):
        item = item.strip()
        if not item:
            return None
        state = default_state
        match = STATE_RE.search(item)
        if match:
            word = match.group(1).lower()
            state = SHORT_STATE.get(word, word)
            item = item[:match.start()].strip()
        formula, count = split_count(item, KNOWN_SPECIES)
        if formula.lower() == 'sugar':
            formula = 'sugar'
        if formula not in KNOWN_SPECIES:
            self._warn('"%s" is not a particle the directive knows (use one of %s) '
                       '- ignored: %s', formula, ', '.join(sorted(KNOWN_SPECIES)), line)
            return None
        if count < 1:
            return None
        return {'f': formula, 'n': count, 's': state}

    def _parse_side(self, text, default_state, line):
        items = [self._parse_item(part, default_state, line) for part in text.split(',')]
        items = [item for item in items if item]
        if sum(item['n'] for item in items) > MAX_PARTICLES:
            self._warn('a box can hold at most %d particles - extra ones may not fit: %s',
                       MAX_PARTICLES, line)
        return items

    def _parse_pairs(self, default_state):
        """Each content line is ``name: before -> after | explanation``."""
        pairs = []
        for raw in self.content:
            line = raw.strip()
            if not line or line.startswith('#'):
                continue
            explain = ''
            if '|' in line:
                line, explain = line.split('|', 1)
                explain = explain.strip()
            sides = ARROW_RE.split(line)
            if len(sides) != 2:
                self._warn('each line needs "before -> after" - line ignored: %s', raw.strip())
                continue
            before, after = sides
            name = ''
            if ':' in before:
                name, before = before.split(':', 1)
                name = name.strip()
            before_items = self._parse_side(before, default_state, raw.strip())
            after_items = self._parse_side(after, default_state, raw.strip())
            if not before_items or not after_items:
                self._warn('both boxes need particles - line ignored: %s', raw.strip())
                continue
            before_atoms = Counter()
            after_atoms = Counter()
            for item in before_items:
                before_atoms.update(atoms_of(item['f'], item['n']))
            for item in after_items:
                after_atoms.update(atoms_of(item['f'], item['n']))
            if before_atoms != after_atoms:
                self._warn('the atoms before and after are not the same (%s / %s) - '
                           'atoms are not made or destroyed in a change: %s',
                           dict(before_atoms), dict(after_atoms), raw.strip())
            pairs.append({'name': name, 'before': before_items, 'after': after_items,
                          'explain': explain})
        if len(pairs) > MAX_PAIRS:
            self._warn('only the first %d pairs are used.', MAX_PAIRS)
            pairs = pairs[:MAX_PAIRS]
        return pairs

    def run(self):
        state = self.options.get('state', 'gas')
        pairs = self._parse_pairs(state)
        has_content = bool(pairs)
        task = self.options.get('task', 'classify')
        changes = self._parse_changes()
        pair_count = self.options.get('pairs', len(pairs) if has_content else 4)

        explain = self.options.get('explain')
        if explain is not None:
            explain = explain.strip() or 'Explain your answer using the word atoms.'
        keywords = word_list(self.options.get('keywords', ''))
        if explain is not None and not keywords and 'atom' in explain.lower():
            keywords = ['atoms']

        palette = self.options.get('palette', 'colour')
        palette = 'grey' if palette in ('grey', 'gray') else 'colour'

        config = {
            'title': self.options.get('title', '').strip(),
            'task': task,
            'find': self.options.get('find', 'chemical'),
            'changes': changes,
            'pairCount': pair_count,
            'columns': self.options.get('columns', 2),
            'names': 'names' in self.options,
            'explain': explain,
            'keywords': keywords,
            'state': state,
            'size': self.options.get('size', 'medium'),
            'atomSizes': self.options.get('atom-sizes', 'real'),
            'symbols': 'symbols' in self.options,
            'key': self.options.get('key', 'names'),
            'palette': palette,
            'dynamic': 'dynamic' in self.options,
            'seed': page_seed(self),
            'noSolution': 'no-solution' in self.options,
            'noSizeButtons': 'no-size-buttons' in self.options,
            'noPng': 'no-png' in self.options,
            'noLabels': 'no-labels' in self.options,
            'pairs': pairs if has_content else None,
        }
        return raw_block('cc-changetype', config)


# ---------------------------------------------------------------------------
# changeevidence
# ---------------------------------------------------------------------------

# Must match EVIDENCE in _static/changeevidence.js
EVIDENCE = ('bubbles', 'colour', 'precipitate', 'light', 'sound', 'temperature', 'odour')
EVIDENCE_ALIASES = {
    'bubble': 'bubbles', 'gas': 'bubbles', 'fizz': 'bubbles', 'fizzing': 'bubbles',
    'effervescence': 'bubbles',
    'color': 'colour', 'colour change': 'colour', 'color change': 'colour',
    'solid': 'precipitate', 'precipitate forms': 'precipitate', 'cloudy': 'precipitate',
    'flame': 'light', 'glow': 'light', 'spark': 'light', 'sparks': 'light',
    'pop': 'sound', 'bang': 'sound', 'crackle': 'sound', 'noise': 'sound',
    'temp': 'temperature', 'heat': 'temperature', 'hotter': 'temperature',
    'warmer': 'temperature', 'colder': 'temperature', 'cooler': 'temperature',
    'smell': 'odour', 'odor': 'odour',
}
TEMP_WORDS = {'hotter': 'up', 'warmer': 'up', 'heat': 'up', 'up': 'up', 'hot': 'up',
              'warm': 'up', 'increase': 'up', 'increases': 'up', 'rises': 'up',
              'colder': 'down', 'cooler': 'down', 'down': 'down', 'cold': 'down',
              'cool': 'down', 'decrease': 'down', 'decreases': 'down', 'falls': 'down'}

# Must match COLOURS in _static/chemchange-common.js
COLOUR_NAMES = {
    'clear', 'colourless', 'colorless', 'pale blue', 'light blue', 'blue', 'dark blue',
    'pale green', 'light green', 'green', 'dark green', 'pale yellow', 'yellow',
    'yellow-brown', 'orange', 'orange-brown', 'red', 'pink', 'purple', 'brown',
    'blue-black', 'black', 'white', 'milky', 'grey', 'gray', 'silver', 'none',
}
VESSELS = ('tube', 'beaker', 'dish')
# Must match SCENARIOS in _static/changeevidence.js
SCENARIO_NAMES = (
    'magnesium-acid', 'bicarb-vinegar', 'magnesium-burning', 'silver-nitrate',
    'lead-iodide', 'copper-hydroxide', 'iron-copper-sulfate', 'hydrogen-pop',
    'rotten-egg', 'yeast-peroxide', 'starch-iodine', 'burning-sugar', 'glow-stick',
    'indicator-acid', 'hand-warmer', 'ice-melting', 'salt-dissolving',
)
MAX_SCENARIOS = 12


class ChangeEvidenceDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'task': choice(('name', 'icons')),
        'icons': directives.unchanged,
        'scenarios': ranged_int(1, MAX_SCENARIOS),
        'choose-from': directives.unchanged,
        'columns': ranged_int(1, 6),
        'none-option': directives.flag,
        'no-descriptions': directives.flag,
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'no-solution': directives.flag,
        'no-png': directives.flag,
        'no-labels': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('changeevidence: ' + message, *args, location=self.get_location())

    def _evidence_key(self, word):
        word = word.strip().lower()
        if word in EVIDENCE:
            return word
        return EVIDENCE_ALIASES.get(word)

    def _colour(self, text, line):
        text = (text or '').strip().lower()
        if not text:
            return None
        if text.startswith('#') or text in COLOUR_NAMES:
            return text
        self._warn('unknown colour "%s" (use a colour name such as %s, or #rrggbb) '
                   '- used anyway: %s', text, ', '.join(sorted(COLOUR_NAMES)), line)
        return text

    def _parse_icons(self):
        out = []
        for word in word_list(self.options.get('icons', '')):
            key = self._evidence_key(word)
            if not key:
                self._warn('unknown evidence "%s" (use %s) - ignored.', word, ', '.join(EVIDENCE))
                continue
            if key not in out:
                out.append(key)
        return out or list(EVIDENCE)

    def _parse_choose_from(self):
        out = []
        for word in word_list(self.options.get('choose-from', '')):
            if word in SCENARIO_NAMES:
                out.append(word)
            else:
                self._warn('unknown scenario "%s" (use one of %s) - ignored.',
                           word, ', '.join(SCENARIO_NAMES))
        return out

    def _parse_scenario(self, raw):
        """``name | evidence, evidence | explanation``"""
        line = raw.strip()
        parts = [p.strip() for p in line.split('|')]
        if len(parts) < 2:
            self._warn('each line needs "name | evidence" - line ignored: %s', line)
            return None
        name, evidence_text = parts[0], parts[1]
        explain = ' | '.join(parts[2:]).strip()
        scenario = {'name': name, 'evidence': [], 'temp': None, 'from': None, 'to': None,
                    'precipitate': None, 'liquid': None, 'vessel': 'tube', 'explain': explain}
        for token in evidence_text.split(','):
            token = token.strip()
            if not token:
                continue
            key, value = token, ''
            if ':' in token:
                key, value = token.split(':', 1)
                value = value.strip()
            key = key.strip().lower()
            if key in ('none', 'no evidence', 'nothing'):
                continue
            if key == 'liquid':
                scenario['liquid'] = self._colour(value, line)
                continue
            if key == 'vessel':
                vessel = value.lower()
                if vessel in ('test tube', 'test-tube'):
                    vessel = 'tube'
                if vessel not in VESSELS:
                    self._warn('unknown vessel "%s" (use %s): %s', value, ', '.join(VESSELS), line)
                else:
                    scenario['vessel'] = vessel
                continue
            evidence = self._evidence_key(key)
            if not evidence:
                self._warn('unknown evidence "%s" (use %s) - ignored: %s',
                           key, ', '.join(EVIDENCE), line)
                continue
            if evidence not in scenario['evidence']:
                scenario['evidence'].append(evidence)
            if evidence == 'temperature':
                direction = TEMP_WORDS.get(key) or TEMP_WORDS.get(value.lower()) or 'up'
                scenario['temp'] = direction
            elif evidence == 'colour':
                if value:
                    colours = ARROW_RE.split(value)
                    if len(colours) == 2:
                        scenario['from'] = self._colour(colours[0], line)
                        scenario['to'] = self._colour(colours[1], line)
                    else:
                        scenario['to'] = self._colour(value, line)
            elif evidence == 'precipitate':
                scenario['precipitate'] = self._colour(value, line) if value else 'white'
        return scenario

    def run(self):
        scenarios = []
        for raw in self.content:
            if not raw.strip() or raw.strip().startswith('#'):
                continue
            scenario = self._parse_scenario(raw)
            if scenario:
                scenarios.append(scenario)
        if len(scenarios) > MAX_SCENARIOS:
            self._warn('only the first %d scenarios are used.', MAX_SCENARIOS)
            scenarios = scenarios[:MAX_SCENARIOS]

        task = self.options.get('task', 'name')
        if task == 'icons' and scenarios:
            self._warn(':task: icons does not use the content lines - they are ignored.')
            scenarios = []
        none_option = 'none-option' in self.options or any(
            not s['evidence'] for s in scenarios)

        config = {
            'title': self.options.get('title', '').strip(),
            'task': task,
            'icons': self._parse_icons(),
            'count': self.options.get('scenarios', len(scenarios) if scenarios else 4),
            'chooseFrom': self._parse_choose_from(),
            'columns': self.options.get('columns', 4 if task == 'icons' else 3),
            'noneOption': none_option,
            'noDescriptions': 'no-descriptions' in self.options,
            'dynamic': 'dynamic' in self.options,
            'seed': page_seed(self),
            'noSolution': 'no-solution' in self.options,
            'noPng': 'no-png' in self.options,
            'noLabels': 'no-labels' in self.options,
            'scenarios': scenarios or None,
        }
        return raw_block('cc-evidence', config)


# ---------------------------------------------------------------------------
# reactiontype
# ---------------------------------------------------------------------------

REACTION_TYPES = ('combination', 'decomposition', 'combustion', 'precipitation')
TYPE_ALIASES = {
    'synthesis': 'combination', 'combine': 'combination', 'combining': 'combination',
    'decompose': 'decomposition', 'breakdown': 'decomposition', 'break down': 'decomposition',
    'burning': 'combustion', 'burn': 'combustion',
    'precipitate': 'precipitation',
}
# Must match REACTIONS in _static/reactiontype.js
BUILTIN_REACTIONS = {
    'combination': ('magnesium-oxygen', 'iron-sulfur', 'sodium-chlorine', 'copper-oxygen',
                    'hydrogen-oxygen', 'nitrogen-hydrogen', 'hydrogen-chlorine'),
    'decomposition': ('copper-carbonate', 'calcium-carbonate', 'water-electrolysis',
                      'mercury-oxide', 'sodium-chloride-electrolysis'),
    'combustion': ('methane', 'propane', 'butane', 'ethanol', 'octane', 'wax'),
    'precipitation': ('silver-chloride', 'lead-iodide', 'copper-hydroxide', 'barium-sulfate',
                      'calcium-carbonate-precipitate', 'iron-hydroxide'),
}
ALL_REACTIONS = tuple(name for names in BUILTIN_REACTIONS.values() for name in names)
MAX_REACTIONS = 8


def reaction_type_word(word):
    word = (word or '').strip().lower()
    if word in REACTION_TYPES:
        return word
    return TYPE_ALIASES.get(word)


def guess_reaction_type(reactants, products):
    """The type that the word equation fits, or None."""
    lower_r = [r.lower() for r in reactants]
    lower_p = [p.lower() for p in products]
    if ('oxygen' in lower_r and 'carbon dioxide' in lower_p and 'water' in lower_p
            and len(reactants) == 2):
        return 'combustion'
    if len(reactants) >= 2 and len(products) == 1:
        return 'combination'
    if len(reactants) == 1 and len(products) >= 2:
        return 'decomposition'
    if len(reactants) == 2 and len(products) == 2:
        return 'precipitation'
    return None


class ReactionTypeDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'task': choice(('classify', 'equation', 'both', 'pattern', 'none')),
        'show': choice(('diagram', 'equation', 'both', 'mixed')),
        'diagram': choice(('auto', 'blocks', 'particles')),
        'types': directives.unchanged,
        'reactions': directives.unchanged,
        'count': ranged_int(1, MAX_REACTIONS),
        'columns': ranged_int(1, 4),
        'names': directives.flag,
        'entry': choice(('tiles', 'type')),
        'distractors': ranged_int(0, 6),
        'symbols': directives.flag,
        'key': choice(('names', 'symbols', 'none')),
        'size': atom_size,
        'no-examples': directives.flag,
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'no-solution': directives.flag,
        'no-png': directives.flag,
        'no-labels': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('reactiontype: ' + message, *args, location=self.get_location())

    def _parse_types(self):
        out = []
        for word in word_list(self.options.get('types', '')):
            kind = reaction_type_word(word)
            if not kind:
                self._warn('unknown type "%s" (use %s) - ignored.', word, ', '.join(REACTION_TYPES))
            elif kind not in out:
                out.append(kind)
        return out

    def _parse_reactions(self):
        out = []
        for word in word_list(self.options.get('reactions', '')):
            kind = reaction_type_word(word)
            names = BUILTIN_REACTIONS[kind] if kind else ((word,) if word in ALL_REACTIONS else ())
            if not names:
                self._warn('unknown reaction "%s" (use a type or one of %s) - ignored.',
                           word, ', '.join(ALL_REACTIONS))
            for name in names:
                if name not in out:
                    out.append(name)
        return out

    def _parse_colours(self, text, line):
        """``clear + pale blue -> yellow``: the two solutions and the precipitate."""
        sides = ARROW_RE.split(text)
        if len(sides) != 2:
            self._warn('colours need "solution + solution -> precipitate": %s', line)
            return None
        solutions = [s.strip().lower() for s in sides[0].split('+')]
        if len(solutions) == 1:
            solutions.append(solutions[0])
        colours = solutions[:2] + [sides[1].strip().lower()]
        for colour in colours:
            if colour and not colour.startswith('#') and colour not in COLOUR_NAMES:
                self._warn('unknown colour "%s" (use a colour name such as %s, or #rrggbb): %s',
                           colour, ', '.join(sorted(COLOUR_NAMES)), line)
        return {'s1': colours[0], 's2': colours[1], 'ppt': colours[2] or 'white'}

    def _parse_line(self, raw):
        """``name: reactant + reactant -> product | type, settings | explanation``"""
        line = raw.strip()
        parts = [p.strip() for p in line.split('|')]
        equation = parts[0]
        settings = parts[1] if len(parts) > 1 else ''
        explain = ' | '.join(parts[2:]).strip()
        sides = ARROW_RE.split(equation)
        if len(sides) != 2:
            self._warn('each line needs "reactants -> products" - line ignored: %s', line)
            return None
        left, right = sides
        name = ''
        if ':' in left:
            name, left = left.split(':', 1)
            name = name.strip()
        reactants = [s.strip() for s in left.split('+') if s.strip()]
        products = [s.strip() for s in right.split('+') if s.strip()]
        if not reactants or not products:
            self._warn('both sides of the arrow need a substance - line ignored: %s', line)
            return None

        reaction = {'name': name, 'type': None, 'reactants': reactants, 'products': products,
                    'formulas': None, 'colours': None, 'explain': explain}
        for token in [t.strip() for t in settings.split(',') if t.strip()]:
            key, value = token, ''
            if ':' in token:
                key, value = token.split(':', 1)
                value = value.strip()
            key = key.strip().lower()
            kind = reaction_type_word(key) if not value else None
            if kind:
                reaction['type'] = kind
            elif key in ('formulas', 'formula', 'symbols'):
                sides = ARROW_RE.split(value)
                if len(sides) != 2:
                    self._warn('formulas need "Mg + O2 -> MgO": %s', line)
                    continue
                f_left = [f.strip().translate(SUBSCRIPTS) for f in sides[0].split('+') if f.strip()]
                f_right = [f.strip().translate(SUBSCRIPTS) for f in sides[1].split('+') if f.strip()]
                if len(f_left) != len(reactants) or len(f_right) != len(products):
                    self._warn('there must be one formula for each substance - formulas '
                               'ignored: %s', line)
                    continue
                reaction['formulas'] = {'r': f_left, 'p': f_right}
            elif key in ('colours', 'colors', 'colour', 'color'):
                reaction['colours'] = self._parse_colours(value, line)
            else:
                self._warn('unknown setting "%s" (use a type, formulas: or colours:): %s',
                           token, line)

        guess = guess_reaction_type(reactants, products)
        if not reaction['type']:
            if not guess:
                self._warn('could not tell the type of reaction - add it after a | '
                           '(e.g. | decomposition) - line ignored: %s', line)
                return None
            reaction['type'] = guess
        else:
            kind = reaction['type']
            lower_r = [r.lower() for r in reactants]
            lower_p = [p.lower() for p in products]
            if kind == 'combination' and len(products) != 1:
                self._warn('a combination reaction usually has one product: %s', line)
            elif kind == 'decomposition' and len(reactants) != 1:
                self._warn('a decomposition reaction usually has one reactant: %s', line)
            elif kind == 'combustion' and not ('oxygen' in lower_r and 'carbon dioxide' in lower_p
                                               and 'water' in lower_p):
                self._warn('the combustion pattern is fuel + oxygen -> carbon dioxide + water: %s',
                           line)
            elif kind == 'precipitation' and (len(reactants) != 2 or len(products) != 2):
                self._warn('the precipitation pattern is AB + CD -> AD + CB: %s', line)
        return reaction

    def run(self):
        reactions = []
        for raw in self.content:
            if not raw.strip() or raw.strip().startswith('#'):
                continue
            reaction = self._parse_line(raw)
            if reaction:
                reactions.append(reaction)
        if len(reactions) > MAX_REACTIONS:
            self._warn('only the first %d reactions are used.', MAX_REACTIONS)
            reactions = reactions[:MAX_REACTIONS]

        task = self.options.get('task', 'classify')
        if task == 'pattern' and reactions:
            self._warn(':task: pattern does not use the content lines - they are ignored.')
            reactions = []
        types = self._parse_types() or list(REACTION_TYPES)
        for reaction in reactions:
            if reaction['type'] not in types:
                types.append(reaction['type'])
        types = [t for t in REACTION_TYPES if t in types]

        config = {
            'title': self.options.get('title', '').strip(),
            'task': task,
            'show': self.options.get('show', 'diagram'),
            'diagram': self.options.get('diagram', 'auto'),
            'types': types,
            'reactionKeys': self._parse_reactions(),
            'count': self.options.get('count', len(reactions) if reactions else 4),
            'columns': self.options.get('columns', 2),
            'names': 'names' in self.options,
            'entry': self.options.get('entry', 'tiles'),
            'distractors': self.options.get('distractors', 2),
            'symbols': 'symbols' in self.options,
            'key': self.options.get('key', 'names'),
            'size': self.options.get('size', 'medium'),
            'noExamples': 'no-examples' in self.options,
            'dynamic': 'dynamic' in self.options,
            'seed': page_seed(self),
            'noSolution': 'no-solution' in self.options,
            'noPng': 'no-png' in self.options,
            'noLabels': 'no-labels' in self.options,
            'reactions': reactions or None,
        }
        return raw_block('cc-reaction', config)


# ---------------------------------------------------------------------------
# massconservation
# ---------------------------------------------------------------------------

# Must match MASS_REACTIONS in _static/massconservation.js
MASS_REACTIONS = {
    'marble-acid': 'out', 'magnesium-acid': 'out', 'peroxide': 'out',
    'silver-chloride': None, 'lead-iodide': None,
    'magnesium-burning': 'in', 'steel-wool': 'in',
    'salt-dissolving': None, 'ice-melting': None,
}
MASS_GROUPS = {
    'gas-out': tuple(k for k, v in MASS_REACTIONS.items() if v == 'out'),
    'gas-in': tuple(k for k, v in MASS_REACTIONS.items() if v == 'in'),
    'no-gas': tuple(k for k, v in MASS_REACTIONS.items() if v is None),
}
MASS_ALIASES = {
    'marble': 'marble-acid', 'marble-chips': 'marble-acid', 'calcium-carbonate': 'marble-acid',
    'magnesium-hydrochloric-acid': 'magnesium-acid', 'hydrogen-peroxide': 'peroxide',
    'precipitation': 'silver-chloride', 'silver-nitrate': 'silver-chloride',
    'lead-nitrate': 'lead-iodide', 'burning-magnesium': 'magnesium-burning',
    'iron-wool': 'steel-wool', 'dissolving': 'salt-dissolving', 'melting': 'ice-melting',
}
CONTAINERS = ('open', 'sealed', 'balloon')
CONTAINER_ALIASES = {
    'closed': 'sealed', 'stoppered': 'sealed', 'flask': 'sealed', 'sealed flask': 'sealed',
    'beaker': 'open', 'open beaker': 'open', 'unsealed': 'open', 'crucible': 'open',
    'balloon flask': 'balloon',
}
MAX_MASS = 8


def mass_reaction_key(word):
    word = re.sub(r'\s+', '-', (word or '').strip().lower())
    if word in MASS_REACTIONS:
        return word
    return MASS_ALIASES.get(word)


def container_word(word):
    word = (word or '').strip().lower()
    if word in CONTAINERS:
        return word
    return CONTAINER_ALIASES.get(word)


class MassConservationDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'task': choice(('explain', 'predict', 'none')),
        'particles': choice(('answer', 'always', 'none')),
        'no-tally': directives.flag,
        'reactions': directives.unchanged,
        'containers': directives.unchanged,
        'count': ranged_int(1, MAX_MASS),
        'columns': ranged_int(1, 4),
        'no-equation': directives.flag,
        'no-misconceptions': directives.flag,
        'toggle': directives.flag,
        'explain': directives.unchanged,
        'keywords': directives.unchanged,
        'symbols': directives.flag,
        'key': choice(('names', 'symbols', 'none')),
        'size': atom_size,
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'no-solution': directives.flag,
        'no-png': directives.flag,
        'no-labels': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('massconservation: ' + message, *args, location=self.get_location())

    def _parse_reactions(self):
        out = []
        for word in word_list(self.options.get('reactions', '')):
            group = re.sub(r'\s+', '-', word)
            names = MASS_GROUPS.get(group)
            if not names:
                key = mass_reaction_key(word)
                names = (key,) if key else ()
            if not names:
                self._warn('unknown reaction "%s" (use gas-out, gas-in, no-gas or one of %s) - ignored.',
                           word, ', '.join(MASS_REACTIONS))
            for name in names:
                if name not in out:
                    out.append(name)
        return out

    def _parse_containers(self):
        out = []
        for word in word_list(self.options.get('containers', '')):
            container = container_word(word)
            if not container:
                self._warn('unknown container "%s" (use %s) - ignored.', word, ', '.join(CONTAINERS))
            elif container not in out:
                out.append(container)
        return out

    def _number(self, value, line, what):
        try:
            number = float(value.lower().replace('g', '').strip())
        except ValueError:
            self._warn('%s must be a number of grams - ignored: %s', what, line)
            return None
        if number < 0:
            self._warn('%s cannot be negative - ignored: %s', what, line)
            return None
        return round(number, 2)

    def _parse_line(self, raw):
        """``name: reaction | container, mass: 152.40, change: 0.88 | explanation``"""
        line = raw.strip()
        parts = [p.strip() for p in line.split('|')]
        first = parts[0]
        settings = parts[1] if len(parts) > 1 else ''
        explain = ' | '.join(parts[2:]).strip()
        name = ''
        if ':' in first:
            name, first = first.rsplit(':', 1)
            name = name.strip()
        key = mass_reaction_key(first)
        if not key:
            self._warn('unknown reaction "%s" (use one of %s) - line ignored: %s',
                       first.strip(), ', '.join(MASS_REACTIONS), line)
            return None
        spec = {'key': key, 'name': name, 'container': 'open', 'mass': None, 'change': None,
                'explain': explain}
        for token in [t.strip() for t in settings.split(',') if t.strip()]:
            word, value = token, ''
            if ':' in token:
                word, value = token.split(':', 1)
                value = value.strip()
            word = word.strip().lower()
            container = container_word(word) if not value else None
            if container:
                spec['container'] = container
            elif word in ('mass', 'start', 'before'):
                spec['mass'] = self._number(value, line, 'mass')
            elif word in ('change', 'gas', 'difference'):
                spec['change'] = self._number(value, line, 'change')
            else:
                self._warn('unknown setting "%s" (use open, sealed, balloon, mass: or change:): %s',
                           token, line)
        gas = MASS_REACTIONS[key]
        if spec['container'] == 'balloon' and gas != 'out':
            self._warn('a balloon only fills up when a gas is made - "%s" makes no gas: %s', key, line)
        if spec['change'] and not gas:
            self._warn('"%s" makes no gas, so the mass does not change - change: ignored: %s', key, line)
            spec['change'] = None
        if (spec['mass'] is not None and spec['change'] is not None and gas == 'out'
                and spec['change'] >= spec['mass']):
            self._warn('the change must be smaller than the mass - change: ignored: %s', line)
            spec['change'] = None
        return spec

    def run(self):
        scenarios = []
        for raw in self.content:
            if not raw.strip() or raw.strip().startswith('#'):
                continue
            spec = self._parse_line(raw)
            if spec:
                scenarios.append(spec)
        if len(scenarios) > MAX_MASS:
            self._warn('only the first %d reactions are used.', MAX_MASS)
            scenarios = scenarios[:MAX_MASS]

        task = self.options.get('task', 'explain')
        explain = self.options.get('explain')
        if explain is not None:
            explain = explain.strip() or 'Explain the readings on the balances using the word atoms.'
        keywords = word_list(self.options.get('keywords', ''))
        if explain is not None and not keywords and 'atom' in explain.lower():
            keywords = ['atoms']

        config = {
            'title': self.options.get('title', '').strip(),
            'task': task,
            'particles': self.options.get('particles', 'answer'),
            'noTally': 'no-tally' in self.options,
            'reactionKeys': self._parse_reactions(),
            'containers': self._parse_containers(),
            'count': self.options.get('count', len(scenarios) if scenarios else 4),
            'columns': self.options.get('columns', 2),
            'noEquation': 'no-equation' in self.options,
            'noMisconceptions': 'no-misconceptions' in self.options,
            'toggle': 'toggle' in self.options,
            'explain': explain,
            'keywords': keywords,
            'symbols': 'symbols' in self.options,
            'key': self.options.get('key', 'names'),
            'size': self.options.get('size', 'large'),
            'palette': 'colour',
            'dynamic': 'dynamic' in self.options,
            'seed': page_seed(self),
            'noSolution': 'no-solution' in self.options,
            'noPng': 'no-png' in self.options,
            'noLabels': 'no-labels' in self.options,
            'scenarios': scenarios or None,
        }
        return raw_block('cc-mass', config)

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('cc-block',)
_PAGE_ASSETS = []


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def setup(app):
    # the shared atom drawing (loaded once, before chemchange's own files)
    app.setup_extension('atomcore.atomcore')
    app.add_directive('changetype', ChangeTypeDirective)
    app.add_directive('changeevidence', ChangeEvidenceDirective)
    app.add_directive('reactiontype', ReactionTypeDirective)
    app.add_directive('massconservation', MassConservationDirective)

    static_path = Path(__file__).parent / '_static'
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    # the shared code first, then one file for each directive;
    # reactiontype.js must come before massconservation.js
    for js_file in ('chemchange-common.js', 'changetype.js', 'changeevidence.js',
                    'reactiontype.js', 'massconservation.js'):
        _PAGE_ASSETS.append(("js", js_file, dict()))
    _PAGE_ASSETS.append(("css", 'chemchange.css', dict()))
    app.connect("html-page-context", _add_page_assets)
    return {
        'version': '1.0',
        'parallel_read_safe': True,
        'parallel_write_safe': True,
    }
