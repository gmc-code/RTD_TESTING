"""periodictable - a Sphinx directive for a simplified periodic table.

    .. periodictable::

draws a reference table (periods 1 to 4) with the metals, non-metals and
metalloids coloured and the staircase line marked; clicking an element shows
its tile.  ``:rows: 7`` and ``:f-block: show`` give all 118 elements, with
the lanthanides and actinides in rows under the table; oganesson (118) is
grey for "unknown properties".  The symbols of the
artificial elements (Tc, Pm and 93 onwards) are purple, or outlined in grey.  :task: makes it a question:

    regions   colour the marked cells as metal, non-metal or metalloid
    locate    click the element in Period 3, Group 2 / click sodium /
              what period or group is chlorine in?
    fill      type the missing symbols (or names, or atomic numbers) of the
              lettered cells
    tile      name the parts of an element tile, give the symbol and name
              from the numbers, or fill in the missing part

The table is drawn in the browser by _static/periodictable.js with a seeded
random number generator, so the same page always gives the same questions.
``:dynamic:`` adds a "New set" button.  This module only checks the options
and passes them to the page as JSON.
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

logger = logging.getLogger(__name__)

# the elements in each period of the table, not counting the lanthanides
# and actinides, which are in F_BLOCK.  Must match RAW in periodictable.js
PERIODS = [
    "H He",
    "Li Be B C N O F Ne",
    "Na Mg Al Si P S Cl Ar",
    "K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr",
    "Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe",
    "Cs Ba Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn",
    "Fr Ra Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og",
]
# the lanthanides (period 6) and actinides (period 7): one cell in the table,
# or rows under it with :f-block: show
F_BLOCK = {
    6: "La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu",
    7: "Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr",
}
PERIOD_OF = {s: p for p, row in enumerate(PERIODS, 1) for s in row.split()}
IN_F_BLOCK = {s for row in F_BLOCK.values() for s in row.split()}
PERIOD_OF.update({s: p for p, row in F_BLOCK.items() for s in row.split()})

TASKS = ('none', 'regions', 'locate', 'fill', 'tile')
QUESTION_TYPES = ('find', 'name', 'period', 'group')
MAX_COUNT = 40


def choice(values):
    def convert(argument):
        return directives.choice((argument or '').strip().lower(), values)
    return convert


def count_option(argument):
    """A number from 1 to 40, or "all" (regions and fill)."""
    text = (argument or '').strip().lower()
    if text == 'all':
        return 'all'
    value = directives.positive_int(text)
    if not 1 <= value <= MAX_COUNT:
        raise ValueError('expected a whole number from 1 to %d, or "all"' % MAX_COUNT)
    return value


def rows_option(argument):
    value = directives.positive_int(argument)
    if not 1 <= value <= 7:
        raise ValueError('expected a whole number from 1 to 7')
    return value


def words(argument):
    return [w for w in re.split(r'[,\s]+', (argument or '').strip()) if w]


class PeriodicTableDirective(SphinxDirective):
    has_content = False
    required_arguments = 0
    optional_arguments = 0

    option_spec = {
        'title': directives.unchanged,
        'task': choice(TASKS),
        'rows': rows_option,
        'count': count_option,
        'elements': directives.unchanged,
        'questions': directives.unchanged,
        'show': choice(('number-symbol', 'symbol', 'full')),
        'blank': choice(('symbol', 'name', 'number')),
        'tile': choice(('label', 'numbers', 'missing')),
        'f-block': choice(('show', 'hide')),
        'artificial': choice(('show', 'hide')),
        'colours': choice(('show', 'hide')),
        'colors': choice(('show', 'hide')),
        'staircase': choice(('show', 'hide', 'answer')),
        'palette': choice(('colour', 'color', 'grey', 'gray')),
        'dynamic': directives.flag,
        'seed': directives.nonnegative_int,
        'no-solution': directives.flag,
        'no-png': directives.flag,
        'no-legend': directives.flag,
    }

    def _warn(self, message, *args):
        logger.warning('periodictable: ' + message, *args, location=self.get_location())

    def _elements(self, task, rows, fblock):
        """:elements: Na, Cl, Si - checked against the table."""
        if 'elements' not in self.options:
            return None
        good = []
        for symbol in words(self.options['elements']):
            if symbol not in PERIOD_OF:
                lower = {s.lower(): s for s in PERIOD_OF}
                if symbol.lower() in lower:
                    self._warn('"%s" should be written "%s" - used as "%s".',
                               symbol, lower[symbol.lower()], lower[symbol.lower()])
                    symbol = lower[symbol.lower()]
                else:
                    self._warn('"%s" is not an element in the table - ignored.', symbol)
                    continue
            if task != 'tile' and PERIOD_OF[symbol] > rows:
                self._warn('%s is in period %d, but the table only has %d row(s) - '
                           'ignored (use :rows: %d).', symbol, PERIOD_OF[symbol], rows,
                           PERIOD_OF[symbol])
                continue
            if task == 'regions' and symbol == 'Og':
                self._warn('Og has unknown properties, so it cannot be coloured as a '
                           'metal, non-metal or metalloid - ignored.')
                continue
            if task != 'tile' and symbol in IN_F_BLOCK and not fblock:
                self._warn('%s is a lanthanide or actinide, which are only shown with '
                           ':f-block: show - ignored.', symbol)
                continue
            if symbol not in good:
                good.append(symbol)
        if not good:
            self._warn(':elements: has no elements that can be used - chosen at random instead.')
        return good or None

    def _questions(self):
        if 'questions' not in self.options:
            return list(QUESTION_TYPES)
        chosen = []
        for word in words(self.options['questions']):
            word = word.lower()
            if word not in QUESTION_TYPES:
                self._warn('unknown question type "%s" (use %s) - ignored.',
                           word, ', '.join(QUESTION_TYPES))
            elif word not in chosen:
                chosen.append(word)
        return chosen or list(QUESTION_TYPES)

    def run(self):
        task = self.options.get('task', 'none')
        rows = self.options.get('rows', 4)
        fblock = self.options.get('f-block', 'hide') == 'show'
        if fblock and rows < 6:
            self._warn(':f-block: show needs :rows: 6 or 7 - not shown.')
            fblock = False
        elements = self._elements(task, rows, fblock)
        count = self.options.get('count')
        if count == 'all' and task not in ('regions', 'fill'):
            self._warn(':count: all is only used with :task: regions or fill - '
                       'the usual number is used.')
            count = None

        colours = self.options.get('colours', self.options.get('colors'))
        if colours is None:
            colours = 'hide' if task in ('regions', 'tile') else 'show'
        if task == 'regions' and colours == 'show':
            self._warn(':colours: show would give the answers away with :task: regions - hidden.')
            colours = 'hide'
        staircase = self.options.get('staircase')
        if staircase is None:
            staircase = 'answer' if task == 'regions' else 'show'

        if 'seed' in self.options:
            seed = self.options['seed']
        else:
            # the same page always gives the same set until it is changed
            where = '%s:%s' % (self.env.docname, self.lineno)
            seed = zlib.crc32(where.encode('utf-8'))

        palette = self.options.get('palette', 'colour')
        config = {
            'title': self.options.get('title', '').strip(),
            'task': task,
            'rows': rows,
            'count': count,
            'elements': elements,
            'questions': self._questions(),
            'show': self.options.get('show', 'number-symbol'),
            'blank': self.options.get('blank', 'symbol'),
            'tile': self.options.get('tile', 'label'),
            'fblock': fblock,
            'artificial': self.options.get('artificial', 'show') == 'show',
            'colours': colours == 'show',
            'staircase': staircase,
            'palette': 'grey' if palette in ('grey', 'gray') else 'colour',
            'dynamic': 'dynamic' in self.options,
            'seed': seed,
            'noSolution': 'no-solution' in self.options,
            'noPng': 'no-png' in self.options,
            'noLegend': 'no-legend' in self.options,
        }
        config_attr = html.escape(json.dumps(config), quote=True)
        html_output = (
            f'<div class="ptable-block" data-activitygroup-events="check answer" '
            f'data-config="{config_attr}">'
            '<noscript>The periodic table needs JavaScript.</noscript>'
            '</div>'
        )
        return [nodes.raw('', html_output, format='html')]

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('ptable-block',)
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
    app.add_directive('periodictable', PeriodicTableDirective)

    static_path = Path(__file__).parent / '_static'
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    _PAGE_ASSETS.append(("js", 'periodictable.js', dict()))
    _PAGE_ASSETS.append(("css", 'periodictable.css', dict()))
    app.connect("html-page-context", _add_page_assets)
    return {
        'version': '1.0',
        'parallel_read_safe': True,
        'parallel_write_safe': True,
    }
