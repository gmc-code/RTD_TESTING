"""classifying - a Sphinx directive for sorting items into categories.

Each line is an item and its category; students choose the category for each
item from a drop-down list, then press Check.

    .. classifying::

       Item content text goes here: Category 1
       Another item content statement: Category 2

Options:
    :bins:          comma-separated category names (2 to 6); by default the
                    categories are collected from the items, A-Z
    :instructions:  text above the activity
    :theme:         white (default), light, dark, auto, ocean, forest,
                    sunset or contrast
    :sort:          true (default, items shuffled) or false
    :nosort:        keep the items in the order written
    :solution:      false / no / 0 / off hides the Solution button
    :delimiter:, :sep:  what separates an item from its category, e.g. =>
                    (default: the last colon)

Info page with examples: docs/info/classifying.rst
Browser files: _static/classifying.js and _static/classifying.css, added only to pages
that use this directive.
"""

import html
import random
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util.docutils import SphinxDirective

# white and light are this extension's own; the rest are the theme set shared
# with cloze, flashcards, flashquiz, guessword and the other newer extensions.
THEMES = ("white", "light", "dark", "auto", "ocean", "forest", "sunset", "contrast")


class sorting_node(nodes.General, nodes.Element):
    pass

def skip_node(self, node):
    """Leave this interactive block out of non-HTML builds (PDF, text)."""
    raise nodes.SkipNode


def visit_sorting_html(self, node):
    pass

def depart_sorting_html(self, node):
    pass

class classifyingDirective(SphinxDirective):
    has_content = True

    option_spec = {
        'theme': directives.unchanged,
        'bins': directives.unchanged,         # Explicit comma-separated list of categories
        'instructions': directives.unchanged, # Custom instruction text override
        'delimiter': directives.unchanged,    # Custom separator e.g., '=>', '::', '|'
        'sep': directives.unchanged,          # Alias for delimiter
        'nosort': directives.flag,
        'sort': directives.unchanged,
        'solution': directives.unchanged,     # Accepts "true"/"false" or flag
    }

    @staticmethod
    def format_rst_markup(text):
        """Converts rST roles like :process:`word` into HTML markup."""
        role_pattern = re.compile(r':([a-zA-Z0-9_-]+):`([^`]+)`')

        last_end = 0
        formatted_parts = []

        for match in role_pattern.finditer(text):
            plain_prefix = text[last_end:match.start()]
            formatted_parts.append(html.escape(plain_prefix))

            role_name = html.escape(match.group(1))
            role_content = html.escape(match.group(2))

            # Clean inline element without printing the literal role prefix tag
            formatted_parts.append(
                f'<span class="rst-role rst-role-{role_name} {role_name}">'
                f'<code class="rst-role-content">{role_content}</code>'
                f'</span>')
            last_end = match.end()

        formatted_parts.append(html.escape(text[last_end:]))
        return "".join(formatted_parts)

    def run(self):
        node = sorting_node()
        raw_lines = [line.strip() for line in self.content if line.strip()]

        if not raw_lines:
            return []

        # Determine delimiter (defaults to rsplit on ':' from the right if unassigned)
        delimiter = self.options.get('delimiter',
                                     self.options.get('sep', '')).strip()

        # 1. Parse Items and Categories
        parsed_items = []
        collected_categories = []

        for line in raw_lines:
            item_text = ""
            category = ""

            if delimiter and delimiter in line:
                item_text, category = line.split(delimiter, 1)
            elif ":" in line:
                # Use right-split (rsplit) so colons inside roles like :process:`go` aren't split incorrectly
                item_text, category = line.rsplit(":", 1)
            else:
                continue

            item_text = item_text.strip()
            category = category.strip()

            parsed_items.append({'text': item_text, 'category': category})

            if category not in collected_categories:
                collected_categories.append(category)

        # 2. Resolve Bin Names
        bin_option = self.options.get('bins', '')
        if bin_option:
            bin_names = [b.strip() for b in bin_option.split(',')]
        else:
            bin_names = sorted(collected_categories, key=lambda s: s.lower())

        # Map categories to their bin indices
        items = []
        for item in parsed_items:
            category = item['category']
            bin_idx = bin_names.index(category) if category in bin_names else 0
            items.append({'text': item['text'], 'correct_bin': bin_idx})

        # 3. Handle Sorting / Shuffling & Options
        chosen_theme = self.options.get('theme', 'white').strip().lower()
        if chosen_theme not in THEMES:
            chosen_theme = 'white'

        instructions_text = self.options.get(
            'instructions',
            'Classify each item into its correct category:').strip()

        sort_opt = self.options.get('sort', '').strip().lower()
        if 'nosort' in self.options or sort_opt in ['false', 'no', '0']:
            should_shuffle = False
        else:
            should_shuffle = True

        if should_shuffle:
            random.shuffle(items)

        shuffle_attr = "true" if should_shuffle else "false"

        # Check solution option (flag or explicit boolean)
        solution_opt = self.options.get('solution', '').strip().lower()
        # On by default. A bare ``:solution:`` flag also means on;
        # ``:solution: false`` / ``no`` / ``0`` / ``off`` hides the button.
        show_solution = solution_opt not in ['false', 'no', '0', 'off']

        # 4. Generate HTML Output
        html_output = f'<div class="classifying-block theme-{chosen_theme}">'
        html_output += f'<div class="classifying-instructions">{html.escape(instructions_text)}</div>'
        html_output += f'<div class="classifying-container" data-shuffle="{shuffle_attr}">'

        for item in items:
            formatted_item_html = self.format_rst_markup(item['text'])
            html_output += f'''
            <div class="classifying-line">
                <span class="classifying-code">{formatted_item_html}</span>
                <div class="classifying-indent-controls" style="margin-left: auto;">
                    <select class="sorting-select" data-correct-bin="{item['correct_bin']}">
                        <option value="">-- Select Bin --</option>
            '''

            for idx, bin_name in enumerate(bin_names):
                html_output += f'<option value="{idx}">{html.escape(bin_name)}</option>'

            html_output += '''
                    </select>
                </div>
            </div>
            '''
        html_output += '</div>'

        # Control panel with Solution button
        solution_btn_html = '<button type="button" class="classifying-btn-solution">Solution</button>' if show_solution else ''

        html_output += f'''
        <div class="classifying-controls">
            <button type="button" class="classifying-btn-score">Check</button>
            {solution_btn_html}
            <button type="button" class="classifying-btn-reset">Reset</button>
            <span class="classifying-feedback-badge"></span>
        </div>
        </div>
        '''

        node += nodes.raw("", html_output, format="html")
        return [node]

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('classifying-block',)
_PAGE_ASSETS = (
    ("js", "classifying.js", dict()),
    ("css", "classifying.css", dict()),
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
    app.add_node(sorting_node, html=(visit_sorting_html, depart_sorting_html), latex=(skip_node, None), text=(skip_node, None))
    app.add_directive("classifying", classifyingDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)

    return {
        "version": "1.1",
        "parallel_read_safe": True,
        "parallel_write_safe": True
    }
