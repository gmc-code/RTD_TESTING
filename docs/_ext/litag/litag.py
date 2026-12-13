"""litag - tag a question with the learning intention it checks.

    :li:`3.2`

shows a small badge "LI 3.2", meaning learning intention 2 of lesson 3 in
this unit. Hovering shows "Learning intention 2 from lesson 3". Use it at the
start of a question, or in a line above an activity, so students can see what
each question checks and which lesson to revise.

Several tags can go in one role: :li:`3.2, 3.4`.

Browser file: _static/litag.css, added only to pages that use the role.
"""

import re
from pathlib import Path

from docutils import nodes
from sphinx.util import logging

logger = logging.getLogger(__name__)

TAG_RE = re.compile(r"^(\d+)\.(\d+)$")


def li_role(name, rawtext, text, lineno, inliner, options=None, content=None):
    result = []
    for part in [p.strip() for p in text.split(",") if p.strip()]:
        match = TAG_RE.match(part)
        if not match:
            msg = inliner.reporter.warning(
                f"li role: '{part}' should look like 3.2 (lesson.intention)", line=lineno)
            return [inliner.problematic(rawtext, rawtext, msg)], [msg]
        lesson, number = match.groups()
        badge = nodes.inline(f"LI {part}", f"LI {part}", classes=["li-tag"])
        badge["li-title"] = f"Learning intention {number} from lesson {lesson}"
        result.append(badge)
        result.append(nodes.Text(" "))
    return result, []


def _add_titles(app, doctree, docname):
    # docutils inline nodes have no title attribute, so wrap the text in an
    # abbreviation, which renders as <abbr title="...">.
    for node in list(doctree.findall(nodes.inline)):
        title = node.get("li-title")
        if title:
            abbr = nodes.abbreviation(node.astext(), node.astext(), explanation=title)
            node.children = [abbr]


_PAGE_MARKERS = ('class="li-tag"',)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        app.add_css_file("litag.css")


def setup(app):
    app.add_role("li", li_role)
    app.connect("doctree-resolved", _add_titles)
    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))
    app.connect("html-page-context", _add_page_assets)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
