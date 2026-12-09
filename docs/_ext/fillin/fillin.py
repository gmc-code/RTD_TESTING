"""fillin - a Sphinx directive for type-the-word fill-in-the-blanks.

Words marked @@like this@@ become text boxes that students type into, then
press Check.

    .. fillin::

        Your text goes here with a @@correct_answer@@ placeholder.

Options:
    :theme:           white (default), light, dark, auto, ocean, forest,
                      sunset or contrast
    :case_sensitive:  the letter case must match exactly

Info page with examples: docs/info/fillin.rst
Browser files: _static/fillin.js and _static/fillin.css, added only to pages
that use this directive.
"""

import html
import re
from pathlib import Path
from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util.docutils import SphinxDirective

# white and light are this extension's own; the rest are the theme set shared
# with cloze, flashcards, flashquiz, guessword and the other newer extensions.
THEMES = ("white", "light", "dark", "auto", "ocean", "forest", "sunset", "contrast")


class fillin_node(nodes.General, nodes.Element):
    pass

def skip_node(self, node):
    """Leave this interactive block out of non-HTML builds (PDF, text)."""
    raise nodes.SkipNode


def visit_fillin_html(self, node):
    chosen_theme = node.get('theme', 'white')
    if chosen_theme not in THEMES:
        chosen_theme = "white"
    theme_class = f"fillin-block theme-{chosen_theme}"

    self.body.append(f'<div class="{theme_class}">')
    self.body.append('<div class="fillin-instructions">Type in the missing words to fill in the gaps below:</div>')
    self.body.append(f'<pre class="fillin-content">{node.get("html_content", "")}</pre>')
    self.body.append('</div>')
    raise nodes.SkipNode

def depart_fillin_html(self, node):
    pass


class FillInDirective(SphinxDirective):
    has_content = True

    option_spec = {
        'theme': directives.unchanged,
        'case_sensitive': directives.flag,
    }

    def run(self):
        full_text = "\n".join(self.content)
        node = fillin_node()

        chosen_theme = self.options.get('theme', 'white').strip().lower()
        if chosen_theme not in THEMES:
            chosen_theme = 'white'
        node['theme'] = chosen_theme

        case_sensitive = 'case_sensitive' in self.options
        node['case_sensitive'] = case_sensitive

        gap_pattern = re.compile(r'@@([^@]+)@@')
        parsed_html_parts = []
        remaining_text = full_text

        while True:
            match = gap_pattern.search(remaining_text)
            if not match:
                break

            start_idx, end_idx = match.span()
            parsed_html_parts.append(html.escape(remaining_text[:start_idx]))

            correct_answer = match.group(1).strip()

            if not correct_answer:
                parsed_html_parts.append(html.escape(match.group(0)))
                remaining_text = remaining_text[end_idx:]
                continue

            # Calculate input field size based on answer length
            input_size = max(len(correct_answer) + 3, 8)

            input_html = '<span class="fillin-wrapper">'
            input_html += '<input type="text" class="fillin-text-input fillin-input" '
            input_html += f'data-correct="{html.escape(correct_answer)}" '
            input_html += f'data-case-sensitive="{ "true" if case_sensitive else "false" }" '
            input_html += f'size="{input_size}" placeholder="..." />'
            input_html += '<span class="fillin-inline-feedback"></span>'
            input_html += '</span>'

            parsed_html_parts.append(input_html)
            remaining_text = remaining_text[end_idx:]

        parsed_html_parts.append(html.escape(remaining_text))
        combined_html = "".join(parsed_html_parts).replace("\n", "<br>")
        node['html_content'] = combined_html

        return [node]

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('fillin-block',)
_PAGE_ASSETS = (
    ("js", "fillin.js", dict()),
    ("css", "fillin.css", dict()),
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
    app.add_node(fillin_node, html=(visit_fillin_html, depart_fillin_html), latex=(skip_node, None), text=(skip_node, None))
    app.add_directive("fillin", FillInDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": "1.0",
        "parallel_read_safe": True,
        "parallel_write_safe": True
    }