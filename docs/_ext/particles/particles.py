"""particles - a Sphinx directive for particle diagrams in boxes.

Particles (atoms and molecules) are drawn as coloured circles in square boxes,
spread out as a gas, jumbled together as a liquid or in rows as a solid.

With no content a set of boxes is made from box types (element, compound,
mixture ...) and students classify each box:

    .. particles::
        :dynamic:

With content, each line is one box and lists the particles in it:

    .. particles::
        :arrow: reacts

        Before: 6 H2, 3 O2
        After: 6 H2O

:task: formula asks for the formula of the particle in each box (NaCl is
drawn as a lattice), :task: build has students click atoms to build the
particle named above each box, and the box types solution, suspension and
colloid draw water with another substance mixed in.

The drawing is done in the browser by _static/particles.js with a seeded
random number generator, so the same seed always gives the same picture.
The atoms and particles themselves (shapes, layouts and drawing an atom)
come from the shared atomcore extension, which setup() loads first.
``:dynamic:`` adds a "New set" button that picks a new seed.  This module
only checks the options and content and passes them to the page as JSON.
"""

import html
import json
import re
import zlib
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

from atomcore.species import BASE_SPECIES, split_count

logger = logging.getLogger(__name__)

MAX_BOXES = 12
MAX_PARTICLES = 40      # in one box

# The particles shared with chemchange come from atomcore; particles adds
# NaCl, drawn as a lattice (repeating pattern), not molecules.
# Must match the kit's extra particles in particles.js
KNOWN_SPECIES = BASE_SPECIES | {'NaCl'}
LATTICES = {'NaCl'}

BOX_TYPES = (
    'atoms',                  # element made of single atoms
    'molecules',              # element made of molecules
    'compound',
    'mix-elements',
    'mix-compounds',
    'mix-element-compound',
    # the three kinds of mixture of a substance in water
    'solution',
    'suspension',
    'colloid',
)
DEFAULT_TYPES = BOX_TYPES[:6]
MIXTURE_KINDS = ('solution', 'suspension', 'colloid')
TYPE_ALIASES = {
    'element-atoms': 'atoms',
    'element-molecules': 'molecules',
    'compounds': 'compound',
    'mixture-elements': 'mix-elements',
    'mixture-compounds': 'mix-compounds',
    'mixture-element-compound': 'mix-element-compound',
    'mix-compound-element': 'mix-element-compound',
    'solutions': 'solution',
    'suspensions': 'suspension',
    'colloids': 'colloid',
}

STATES = ('gas', 'liquid', 'solid')
LABEL_STATE_RE = re.compile(r'\((gas|liquid|solid)\)', re.IGNORECASE)


def choice(values):
    def convert(argument):
        return directives.choice((argument or '').strip().lower(), values)
    return convert


SIZE_NAMES = ('small', 'medium', 'large', 'x-large')
MIN_SIZE, MAX_SIZE = 6, 24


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


def ranged_int(low, high):
    def convert(argument):
        value = directives.nonnegative_int(argument)
        if not low <= value <= high:
            raise ValueError('expected a whole number from %d to %d' % (low, high))
        return value
    return convert


class ParticlesDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'task': choice(('classify', 'formula', 'build', 'none')),
        'types': directives.unchanged,
        'boxes': ranged_int(1, MAX_BOXES),
        'answers': choice(('simple', 'detailed', 'mixture-type')),
        'state': choice(STATES),
        'columns': ranged_int(1, 6),
        'size': atom_size,
        'atom-sizes': choice(('real', 'equal')),
        'no-size-buttons': directives.flag,
        'no-png': directives.flag,
        'key': choice(('names', 'symbols', 'none')),
        'symbols': directives.flag,
        'palette': choice(('colour', 'color', 'grey', 'gray')),
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'arrow': directives.unchanged,
        'back-arrow': directives.unchanged,
        'layout': choice(('grid', 'cycle')),
        'no-solution': directives.flag,
        'no-labels': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('particles: ' + message, *args, location=self.get_location())

    def _parse_types(self):
        text = self.options.get('types', '').strip()
        if not text:
            return list(DEFAULT_TYPES)
        types = []
        for word in re.split(r'[,\s]+', text):
            word = word.strip().lower()
            if not word:
                continue
            word = TYPE_ALIASES.get(word, word)
            if word not in BOX_TYPES:
                self._warn('unknown box type "%s" (use %s) - ignored.',
                           word, ', '.join(BOX_TYPES))
                continue
            types.append(word)
        return types or list(DEFAULT_TYPES)

    def _parse_item(self, item, line):
        item = item.strip()
        if not item:
            return None
        formula, count = split_count(item, KNOWN_SPECIES)
        if formula not in KNOWN_SPECIES:
            self._warn('"%s" is not a particle the directive knows (use one of '
                       '%s) - ignored: %s', formula,
                       ', '.join(sorted(KNOWN_SPECIES)), line)
            return None
        if count < 1:
            return None
        return {'f': formula, 'n': count}

    def _parse_boxes(self, default_state):
        """Each content line is ``label (state): 6 H2, 3 O2``.

        The label and state are optional.  ``empty`` gives an empty box.
        """
        boxes = []
        for raw in self.content:
            line = raw.strip()
            if not line or line.startswith('#'):
                continue
            label, state, body = '', default_state, line
            if ':' in line:
                label, body = line.split(':', 1)
                state_match = LABEL_STATE_RE.search(label)
                if state_match:
                    state = state_match.group(1).lower()
                    label = LABEL_STATE_RE.sub('', label)
                label = label.strip()
            body = body.strip()
            kind = TYPE_ALIASES.get(body.lower(), body.lower())
            if kind in MIXTURE_KINDS:
                # water with another substance mixed in, e.g. "Milk: colloid"
                boxes.append({'label': label, 'state': 'liquid', 'items': [],
                              'empty': False, 'mixture': kind})
                continue
            if body.lower() in ('empty', 'blank', '?', ''):
                boxes.append({'label': label, 'state': state, 'items': [], 'empty': True})
                continue
            items = [self._parse_item(item, line) for item in body.split(',')]
            items = [item for item in items if item]
            lattice = [item for item in items if item['f'] in LATTICES]
            if lattice and len(items) > 1:
                self._warn('%s is drawn as a lattice that fills the box, so it '
                           'must be on its own - the other particles are left '
                           'out: %s', lattice[0]['f'], line)
                items = lattice[:1]
            total = sum(item['n'] for item in items)
            if total > MAX_PARTICLES:
                self._warn('a box can hold at most %d particles - extra ones '
                           'may not fit: %s', MAX_PARTICLES, line)
            if not items:
                self._warn('no particles in this box - line ignored: %s', line)
                continue
            boxes.append({'label': label, 'state': state, 'items': items, 'empty': False})
        if len(boxes) > MAX_BOXES:
            self._warn('only the first %d boxes are used.', MAX_BOXES)
            boxes = boxes[:MAX_BOXES]
        return boxes

    def _check_targets(self, boxes, task):
        """For :task: formula and :task: build each box has one kind of particle."""
        good = []
        for box in boxes:
            name = box['label'] or 'a box'
            if box.get('mixture') or box['empty']:
                self._warn(':task: %s needs particles in every box - %s is left out.',
                           task, name)
                continue
            kinds = {item['f'] for item in box['items']}
            if len(kinds) != 1:
                self._warn(':task: %s needs one kind of particle in each box - '
                           '%s is left out.', task, name)
                continue
            formula = box['items'][0]['f']
            if task == 'build':
                if formula in LATTICES:
                    self._warn('%s is a lattice and cannot be built - left out.', formula)
                    continue
                box['items'] = [{'f': formula, 'n': 1}]
            good.append(box)
        return good

    def run(self):
        state = self.options.get('state', 'gas')
        boxes = self._parse_boxes(state)
        has_content = bool(boxes)

        task = self.options.get('task', 'none' if has_content else 'classify')
        types = self._parse_types()
        if task in ('formula', 'build'):
            boxes = self._check_targets(boxes, task)
            has_content = bool(boxes)
            default_count = 4 if task == 'formula' else 3
        else:
            default_count = len(types)
        box_count = self.options.get('boxes', len(boxes) if has_content else default_count)

        answers = self.options.get('answers')
        if answers is None:
            # boxes that are all solutions, suspensions and colloids are
            # answered with those three words
            if has_content:
                kinds = [b.get('mixture') for b in boxes]
            else:
                kinds = types
            all_mixtures = kinds and all(k in MIXTURE_KINDS for k in kinds)
            answers = 'mixture-type' if all_mixtures else 'simple'

        if 'seed' in self.options:
            seed = self.options['seed']
        else:
            # the same page always gives the same picture until it is changed
            where = '%s:%s' % (self.env.docname, self.lineno)
            seed = zlib.crc32(where.encode('utf-8'))

        palette = self.options.get('palette', 'colour')
        palette = 'grey' if palette in ('grey', 'gray') else 'colour'

        arrow = self.options.get('arrow')
        back_arrow = self.options.get('back-arrow')
        layout = self.options.get('layout', 'grid')
        if layout == 'cycle':
            if len(boxes) != 3:
                self._warn(':layout: cycle needs exactly three boxes in the content '
                           '- drawn as a normal set of boxes instead.')
                layout = 'grid'
            elif task != 'none':
                self._warn(':task: %s is not used with :layout: cycle.', task)
                task = 'none'
        has_arrows = arrow is not None or back_arrow is not None
        if has_content and has_arrows:
            default_columns = len(boxes)
        elif task in ('formula', 'build'):
            default_columns = min(box_count, 4)
        else:
            default_columns = 3
        columns = self.options.get('columns', min(default_columns, 6) or 3)

        config = {
            'title': self.options.get('title', '').strip(),
            'task': task,
            'types': types,
            'boxCount': box_count,
            'answers': answers,
            'state': state,
            'columns': columns,
            'size': self.options.get('size', 'medium'),
            'atomSizes': self.options.get('atom-sizes', 'real'),
            'noSizeButtons': 'no-size-buttons' in self.options,
            'noPng': 'no-png' in self.options,
            'key': self.options.get('key', 'names'),
            'symbols': 'symbols' in self.options,
            'palette': palette,
            'dynamic': 'dynamic' in self.options,
            'seed': seed,
            'arrow': None if arrow is None else arrow.strip(),
            'backArrow': None if back_arrow is None else back_arrow.strip(),
            'layout': layout,
            'noSolution': 'no-solution' in self.options,
            'noLabels': 'no-labels' in self.options,
            'boxes': boxes if has_content else None,
        }

        config_attr = html.escape(json.dumps(config), quote=True)
        html_output = (
            f'<div class="particles-block" data-activitygroup-events="check answer" '
            f'data-config="{config_attr}">'
            '<noscript>The particle diagrams need JavaScript.</noscript>'
            '</div>'
        )
        return [nodes.raw('', html_output, format='html')]

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('particles-block',)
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
    # the shared atom drawing (loaded once, before particles.js)
    app.setup_extension('atomcore.atomcore')
    app.add_directive('particles', ParticlesDirective)

    static_path = Path(__file__).parent / '_static'
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    _PAGE_ASSETS.append(("js", 'particles.js', dict()))
    _PAGE_ASSETS.append(("css", 'particles.css', dict()))
    app.connect("html-page-context", _add_page_assets)
    return {
        'version': '1.0',
        'parallel_read_safe': True,
        'parallel_write_safe': True,
    }
