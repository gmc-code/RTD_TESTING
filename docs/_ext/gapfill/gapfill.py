"""gapfill - a Sphinx directive for choose-the-word fill-in-the-blanks.

@@right | wrong 1 | wrong 2@@ becomes a drop-down list in the text (the first
choice is the right one; the list is shuffled); students choose, then press
Check.

    .. gapfill::

        Your text goes here with a @@correct_option | incorrect_1 | incorrect_2@@ placeholder.

Options:
    :instructions:  text above the activity
    :theme:         white (default), light, dark, auto, ocean, forest,
                    sunset or contrast

Info page with examples: docs/info/gapfill.rst
Browser files: _static/gapfill.js and _static/gapfill.css, added only to pages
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


class gapfill_node(nodes.General, nodes.Element):
    pass

def skip_node(self, node):
    """Leave this interactive block out of non-HTML builds (PDF, text)."""
    raise nodes.SkipNode


def visit_gapfill_html(self, node):
    chosen_theme = node.get('theme', 'white')
    if chosen_theme not in THEMES:
        chosen_theme = "white"
    theme_class = f"gapfill-block theme-{chosen_theme}"

    self.body.append(f'<div class="{theme_class}">')
    # Render instruction header from node attribute
    self.body.append(f'<div class="gapfill-instructions">{node.get("instructions", "")}</div>')
    self.body.append(f'<pre class="gapfill-content">{node.get("html_content", "")}</pre>')
    self.body.append('</div>')
    raise nodes.SkipNode

def depart_gapfill_html(self, node):
    pass


class GapFillDirective(SphinxDirective):
    has_content = True

    option_spec = {
        'theme': directives.unchanged,
        'instructions': directives.unchanged,  # Added instructions option
    }

    def run(self):
        full_text = "\n".join(self.content)
        node = gapfill_node()

        chosen_theme = self.options.get('theme', 'white').strip().lower()
        if chosen_theme not in THEMES:
            chosen_theme = 'white'
        node['theme'] = chosen_theme

        default_instructions = "Choose from the drop downs to fill in the missing gaps below:"
        custom_instructions = self.options.get('instructions', default_instructions)
        node['instructions'] = html.escape(custom_instructions)

        # Harvest potential distractors directly from the text block context
        all_words_in_text = re.findall(r'\b[a-zA-Z_][a-zA-Z0-9_]*\b', full_text)
        context_distractors = list(set([w for w in all_words_in_text if len(w) > 2]))

        gap_pattern = re.compile(r'@@([^@]+)@@')
        parsed_html_parts = []
        remaining_text = full_text

        while True:
            match = gap_pattern.search(remaining_text)
            if not match:
                break

            start_idx, end_idx = match.span()
            parsed_html_parts.append(html.escape(remaining_text[:start_idx]))

            raw_choices_str = match.group(1).strip()

            if '|' in raw_choices_str:
                raw_options = [opt.strip() for opt in raw_choices_str.split('|') if opt.strip()]
            else:
                raw_options = [raw_choices_str] if raw_choices_str else []

            if not raw_options:
                parsed_html_parts.append(html.escape(match.group(0)))
                remaining_text = remaining_text[end_idx:]
                continue

            correct_answer = raw_options[0]
            options = set(raw_options)

            if len(raw_options) == 1:
                shuffled_pool = context_distractors.copy()
                random.shuffle(shuffled_pool)
                for alt in shuffled_pool:
                    if alt != correct_answer and alt not in options:
                        options.add(alt)
                        break

            dropdown_html = '<span class="gapfill-wrapper">'
            dropdown_html += f'<select class="gapfill-dropdown gapfill-input" data-correct="{html.escape(correct_answer)}">'
            dropdown_html += '<option value="">-- Choose --</option>'

            for opt in sorted(options, key=str.lower):
                dropdown_html += f'<option value="{html.escape(opt)}">{html.escape(opt)}</option>'
            dropdown_html += '</select>'

            dropdown_html += '<span class="gapfill-inline-feedback"></span>'
            dropdown_html += '</span>'

            parsed_html_parts.append(dropdown_html)
            remaining_text = remaining_text[end_idx:]

        parsed_html_parts.append(html.escape(remaining_text))
        combined_html = "".join(parsed_html_parts).replace("\n", "<br>")
        node['html_content'] = combined_html

        return [node]

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('gapfill-block',)
_PAGE_ASSETS = (
    ("js", "gapfill.js", dict()),
    ("css", "gapfill.css", dict()),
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
    app.add_node(gapfill_node, html=(visit_gapfill_html, depart_gapfill_html), latex=(skip_node, None), text=(skip_node, None))
    app.add_directive("gapfill", GapFillDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": "3.0",
        "parallel_read_safe": True,
        "parallel_write_safe": True
    }