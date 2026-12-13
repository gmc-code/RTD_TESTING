"""contrastchecker - check that text is easy to read on its background.

Students pick a text colour and a background colour. The tool shows the
contrast ratio, whether it passes the WCAG accessibility guidelines for
normal and large text, a preview, and a suggested fix when it fails.

    .. contrastchecker:: Check your brand colours
       :text: #1e293b
       :background: #fde047
       :sample: Riverbend Garden open day

       #ffffff on #0f766e | White on teal
       #f97316 on #ffffff | Orange on white
       #777777 on #999999 | Grey on grey

Each content line is an optional example pair the student can click:
``text-colour on background-colour | label``.

Options:
    :text:        starting text colour (default #1e293b)
    :background:  starting background colour (default #ffffff)
    :sample:      the words shown in the preview

Browser files: _static/contrastchecker.js and _static/contrastchecker.css,
added only to pages that use this directive.
"""

import html
import json
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

logger = logging.getLogger(__name__)

HEX_RE = re.compile(r"^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
PAIR_RE = re.compile(r"^\s*(#?[0-9a-fA-F]{3,6})\s+on\s+(#?[0-9a-fA-F]{3,6})\s*(?:\|\s*(.*))?$", re.I)


def normalise_hex(value):
    match = HEX_RE.match(value.strip())
    if not match:
        return None
    digits = match.group(1).lower()
    if len(digits) == 3:
        digits = "".join(ch * 2 for ch in digits)
    return "#" + digits


class contrastchecker_node(nodes.General, nodes.Element):
    pass


def skip_node(self, node):
    raise nodes.SkipNode


def visit_contrastchecker_html(self, node):
    config = {
        "text": node["text"],
        "background": node["background"],
        "sample": node["sample"],
        "presets": node["presets"],
    }
    data = html.escape(json.dumps(config), quote=True)
    self.body.append(f'<div class="contrastchecker-block" data-config="{data}">')
    self.body.append('<div class="cc-head"><span class="cc-icon" aria-hidden="true">◐</span>')
    self.body.append(f'<span class="cc-title">{html.escape(node["title"])}</span></div>')
    self.body.append('<div class="cc-mount"><noscript>The contrast checker needs JavaScript.</noscript></div>')
    self.body.append('</div>')
    raise nodes.SkipNode


class ContrastCheckerDirective(SphinxDirective):
    has_content = True
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "text": directives.unchanged_required,
        "background": directives.unchanged_required,
        "sample": directives.unchanged,
    }

    def _colour(self, name, default):
        raw = self.options.get(name, default)
        value = normalise_hex(raw)
        if not value:
            logger.warning(f"contrastchecker: '{raw}' is not a hex colour",
                           location=(self.env.docname, self.lineno))
            value = default
        return value

    def run(self):
        presets = []
        for line in self.content:
            if not line.strip():
                continue
            match = PAIR_RE.match(line)
            fg = normalise_hex(match.group(1)) if match else None
            bg = normalise_hex(match.group(2)) if match else None
            if not (fg and bg):
                logger.warning(f"contrastchecker: cannot read '{line.strip()}' "
                               "(use '#ffffff on #000000 | label')",
                               location=(self.env.docname, self.lineno))
                continue
            presets.append({"text": fg, "background": bg,
                            "label": (match.group(3) or "").strip() or f"{fg} on {bg}"})

        node = contrastchecker_node()
        node["title"] = self.arguments[0] if self.arguments else "Contrast checker"
        node["text"] = self._colour("text", "#1e293b")
        node["background"] = self._colour("background", "#ffffff")
        node["sample"] = self.options.get("sample") or "The quick brown fox jumps over the lazy dog"
        node["presets"] = presets
        return [node]


_PAGE_MARKERS = ("contrastchecker-block",)
_PAGE_ASSETS = (
    ("js", "contrastchecker.js", dict()),
    ("css", "contrastchecker.css", dict()),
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
    app.add_node(
        contrastchecker_node,
        html=(visit_contrastchecker_html, None),
        latex=(skip_node, None),
        text=(skip_node, None),
    )
    app.add_directive("contrastchecker", ContrastCheckerDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
