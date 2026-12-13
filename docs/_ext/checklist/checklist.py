"""checklist - a tick list that remembers what the student has ticked.

Use it for hand-in lists, success criteria and "before you start" lists. The
ticks are saved in the student's own browser, a bar shows how far through
they are, and the list prints neatly with its ticks.

    .. checklist:: Before you hand in

       ## Planning
       Storyboard with at least 6 frames
       Design brief answers
       ## Making
       GIF is 800 x 800 pixels or smaller
       The GIF **loops** forever

One item per line. ``## words`` starts a group heading. A line may start with
``-`` or ``- [ ]`` (they are ignored), so a list copied from elsewhere works.
``**bold**`` and ``code`` in double backticks are shown as bold and as code.

Options:
    :id:       a name to save the ticks under. Default: the page name and
               the checklist's number on the page.
    :intro:    a sentence shown above the list
    :done:     a message shown when every item is ticked
               (default "Everything is ticked. Well done!")
    :theme:    light (default), gold or dark

When every item is ticked the block sends ``activitygroup:complete``
(``how = "check"``), so it can be the activity in an ``activitygroup``.

Browser files: _static/checklist.js and _static/checklist.css, added only to
pages that use this directive.
"""

import html
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

logger = logging.getLogger(__name__)

THEMES = ("light", "gold", "dark")
LEAD_RE = re.compile(r"^\s*(?:[-*]\s+)?(?:\[[ xX]?\]\s*)?")


class checklist_node(nodes.General, nodes.Element):
    pass


def skip_node(self, node):
    raise nodes.SkipNode


def _inline(text):
    escaped = html.escape(text)
    escaped = re.sub(r"``(.+?)``", r"<code>\1</code>", escaped)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", escaped)
    return escaped


def visit_checklist_html(self, node):
    out = self.body
    out.append(
        f'<div class="checklist-block cl-theme-{node["theme"]}" '
        f'data-checklist-id="{html.escape(node["store_id"])}" '
        f'data-done="{html.escape(node["done"])}" '
        'data-activitygroup-events="check">'
    )
    out.append('<div class="cl-head">')
    out.append('<span class="cl-icon" aria-hidden="true">✔</span>')
    out.append(f'<span class="cl-title">{_inline(node["title"])}</span>')
    out.append('<span class="cl-count" aria-live="polite"></span>')
    out.append('</div>')
    out.append('<div class="cl-bar" aria-hidden="true"><div class="cl-bar-fill"></div></div>')
    if node["intro"]:
        out.append(f'<p class="cl-intro">{_inline(node["intro"])}</p>')
    out.append('<ul class="cl-list">')
    number = 0
    for kind, text in node["rows"]:
        if kind == "heading":
            out.append(f'<li class="cl-group" role="presentation">{_inline(text)}</li>')
            continue
        number += 1
        out.append(
            '<li class="cl-item"><label>'
            f'<input type="checkbox" class="cl-box" data-index="{number}">'
            f'<span class="cl-text">{_inline(text)}</span>'
            '</label></li>'
        )
    out.append('</ul>')
    out.append('<div class="cl-foot">')
    out.append('<span class="cl-message" aria-live="polite"></span>')
    out.append('<span class="cl-buttons">')
    out.append('<button type="button" class="cl-btn cl-print">Print</button>')
    out.append('<button type="button" class="cl-btn cl-clear">Clear ticks</button>')
    out.append('</span></div>')
    out.append('<p class="cl-note">Your ticks are saved in this browser only.</p>')
    out.append('</div>')
    raise nodes.SkipNode


class ChecklistDirective(SphinxDirective):
    has_content = True
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "id": directives.unchanged_required,
        "intro": directives.unchanged,
        "done": directives.unchanged,
        "theme": lambda arg: directives.choice(arg, THEMES),
    }

    def run(self):
        rows = []
        for line in self.content:
            if not line.strip():
                continue
            stripped = line.strip()
            if stripped.startswith("##"):
                rows.append(("heading", stripped.lstrip("#").strip()))
                continue
            text = LEAD_RE.sub("", stripped).strip()
            if text:
                rows.append(("item", text))
        if not any(kind == "item" for kind, _ in rows):
            logger.warning("checklist: no items", location=(self.env.docname, self.lineno))

        counter = self.env.temp_data.setdefault("checklist_counter", 0) + 1
        self.env.temp_data["checklist_counter"] = counter

        node = checklist_node()
        node["title"] = self.arguments[0] if self.arguments else "Checklist"
        node["rows"] = rows
        node["intro"] = self.options.get("intro", "")
        node["done"] = self.options.get("done") or "Everything is ticked. Well done!"
        node["theme"] = self.options.get("theme", "light")
        node["store_id"] = self.options.get("id") or f"{self.env.docname}#{counter}"
        return [node]


_PAGE_MARKERS = ("checklist-block",)
_PAGE_ASSETS = (
    ("js", "checklist.js", dict()),
    ("css", "checklist.css", dict()),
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
        checklist_node,
        html=(visit_checklist_html, None),
        latex=(skip_node, None),
        text=(skip_node, None),
    )
    app.add_directive("checklist", ChecklistDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
