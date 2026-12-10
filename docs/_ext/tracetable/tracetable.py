"""
tracetable -- a Sphinx directive for algorithm trace tables.

Short pseudocode or Python is shown beside a trace table with a column for
each variable, the condition and the output. The algorithm is run in the
browser to work out the answers.

    .. tracetable::
        :title: Adding up
        :inputs: 3

        total ← 0
        count ← 1
        INPUT n
        WHILE count <= n
            total ← total + count
            count ← count + 1
        ENDWHILE
        PRINT total

Modes
    fill    (default) students fill in the table. Step moves through the rows
            and lights up the line each row comes from. Check marks the cells,
            Next row fills in one row as a hint, Reveal fills in the lot.
    demo    the table fills itself in one row at a time as Step is pressed,
            with the line lit up and a sentence saying what happened.

One row is made each time a line does something: changes a variable, tests a
condition (IF, ELSE IF, WHILE, UNTIL) or prints. A blank variable cell means
"no change".

Options
    :mode:          fill | demo
    :title:         caption shown above the widget
    :language:      auto (default) | pseudocode | python
    :inputs:        values typed in when INPUT / input() runs, separated by
                    commas, e.g. ``5, 3`` or ``"Sam", 12``
    :change-inputs: flag; adds a box so the inputs can be changed on the page
    :variables:     the variable columns, in order (default: every variable,
                    in the order they first get a value)
    :hide:          columns to leave out: any of line, condition, output
    :lines:         given (default) | blank -- students fill in the line numbers
    :fill:          changes (default: only values that change) | all (every
                    variable's value on every row)
    :prefill:       number of rows filled in at the start as a worked example
    :extra-rows:    blank rows added at the end so the number of rows does
                    not give the answer away
    :match:         lenient (default: any letter case, quotes optional) | exact
    :no-reveal:     flag; leaves out the Next row and Reveal buttons
    :layout:        auto (default) | side | stacked
    :max-steps:     stop after this many rows (default 500)
    :class:         extra CSS class(es)
"""

import json
import re
from html import escape
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.highlighting import lexers
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

__version__ = "1.0.0"

logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

_PYTHON_HINTS = re.compile(
    r"^\s*(if .+:|elif .+:|else:|while .+:|for \w+ in .+:|print\(|def |\w+\s*=\s*input\()",
    re.M,
)
_HIDE_CHOICES = ("line", "condition", "output")


class tracetable_node(nodes.General, nodes.Element):
    """Holds the widget HTML; its literal_block child is the non-HTML fallback."""


def visit_tracetable_html(self, node):
    self.body.append(node["html"])
    raise nodes.SkipNode


def visit_tracetable_other(self, node):
    pass


def depart_tracetable_other(self, node):
    pass


def _choice(allowed):
    def conv(arg):
        return directives.choice(arg, allowed)
    return conv


def _name_list(arg):
    return [part.strip() for part in (arg or "").split(",") if part.strip()]


def guess_language(source):
    """python if the code looks like Python, otherwise pseudocode."""
    if "←" in source or re.search(r"^\s*(END\s*IF|ENDWHILE|END\s+WHILE|UNTIL|NEXT)\b", source, re.M):
        return "pseudocode"
    return "python" if _PYTHON_HINTS.search(source) else "pseudocode"


class TraceTableDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 0
    option_spec = {
        "mode": _choice(("fill", "demo")),
        "title": directives.unchanged,
        "language": _choice(("auto", "pseudocode", "python")),
        "inputs": directives.unchanged,
        "change-inputs": directives.flag,
        "variables": _name_list,
        "hide": _name_list,
        "lines": _choice(("given", "blank")),
        "fill": _choice(("changes", "all")),
        "prefill": directives.nonnegative_int,
        "extra-rows": directives.nonnegative_int,
        "match": _choice(("lenient", "exact")),
        "no-reveal": directives.flag,
        "layout": _choice(("auto", "side", "stacked")),
        "max-steps": directives.positive_int,
        "class": directives.class_option,
    }

    def run(self):
        self.assert_has_content()
        lines = list(self.content)
        while lines and not lines[0].strip():
            lines.pop(0)
        while lines and not lines[-1].strip():
            lines.pop()
        source = "\n".join(lines)

        language = self.options.get("language", "auto")
        if language == "auto":
            language = guess_language(source)

        hide = [h.lower() for h in self.options.get("hide", [])]
        for item in hide:
            if item not in _HIDE_CHOICES:
                logger.warning(
                    "tracetable: :hide: '%s' is not one of %s",
                    item, ", ".join(_HIDE_CHOICES),
                    location=(self.env.docname, self.lineno),
                )

        uses_input = re.search(
            r"\binput\s*\(" if language == "python" else r"^\s*(INPUT|GET|READ)\b",
            source, re.M | (0 if language == "python" else re.I),
        )
        if uses_input and not self.options.get("inputs", "").strip():
            logger.warning(
                "tracetable: the code asks for input but there is no :inputs: option",
                location=(self.env.docname, self.lineno),
            )

        config = {
            "mode": self.options.get("mode", "fill"),
            "title": self.options.get("title", ""),
            "language": language,
            "inputs": self.options.get("inputs", ""),
            "changeInputs": "change-inputs" in self.options,
            "variables": self.options.get("variables", []),
            "hide": hide,
            "lines": self.options.get("lines", "given"),
            "fill": self.options.get("fill", "changes"),
            "prefill": self.options.get("prefill", 0),
            "extraRows": self.options.get("extra-rows", 0),
            "match": self.options.get("match", "lenient"),
            "reveal": "no-reveal" not in self.options,
            "layout": self.options.get("layout", "auto"),
            "maxSteps": self.options.get("max-steps", 500),
        }
        classes = ["tt-widget"] + list(self.options.get("class", []))
        html = (
            '<div class="%s" data-tt="%s">'
            '<pre class="tt-source">%s</pre>'
            "</div>\n"
        ) % (
            " ".join(classes),
            escape(json.dumps(config), quote=True),
            escape(source),
        )

        node = tracetable_node()
        node["html"] = html
        fallback = nodes.literal_block(source, source)
        if language == "python":
            fallback["language"] = "python"
        else:
            fallback["language"] = "pseudocode" if "pseudocode" in lexers else "text"
        node += fallback
        self.add_name(node)
        return [node]


# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ("tt-widget",)
_PAGE_ASSETS = (
    ("js", "tracetable.js", dict()),
    ("css", "tracetable.css", dict()),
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
        tracetable_node,
        html=(visit_tracetable_html, None),
        latex=(visit_tracetable_other, depart_tracetable_other),
        text=(visit_tracetable_other, depart_tracetable_other),
        man=(visit_tracetable_other, depart_tracetable_other),
        texinfo=(visit_tracetable_other, depart_tracetable_other),
    )
    app.add_directive("tracetable", TraceTableDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
