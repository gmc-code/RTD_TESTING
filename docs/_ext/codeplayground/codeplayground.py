"""codeplayground - a live HTML, CSS and JavaScript editor with a preview.

Students edit code in the page and see the result straight away, in a safe
sandboxed frame. Their code is saved in their own browser, so it is still
there when they come back. Optional checks tick off as the task is done.

    .. codeplayground:: Make your first heading
       :height: 260

       --- task ---
       Change the heading to your name, then add a paragraph about yourself.

       --- html ---
       <h1>Hello</h1>

       --- css ---
       h1 { color: navy; }

       --- js ---
       console.log("Hi!");

       --- checks ---
       changed: h1 | You changed the heading
       html: p | You added a paragraph
       css: color\\s*: | You used the color property

       --- solution-html ---
       <h1>Sam Smith</h1>
       <p>I like skating and drawing.</p>

Sections start with a line ``--- name ---``. Only the code sections you give
get a tab (``html``, ``css``, ``js``). ``task`` is plain text shown above the
editor (blank lines start new paragraphs; ``code`` in double backticks is
shown as code). ``solution-html``, ``solution-css`` and ``solution-js`` are
shown behind a "Show a solution" button.

Checks (one per line, ``type: test | what the student sees``; the label
starts after the last " | ", so a pattern can use ``|`` without spaces):

    html: selector        the page has an element that matches
    count: selector N     at least N elements match (``count: li 3``)
    none: selector        no element matches (``none: img:not([alt])``)
    changed: selector     the first match's text is different from the start
    text: selector=words  the first match's text contains the words
    css: pattern          the CSS matches a regular expression (any case)
    js: pattern           the JavaScript matches a regular expression (case
                          sensitive, like JavaScript itself)
    console: words        the console shows these words after the code runs
    noerrors: yes         the code was changed and then ran with no errors

Options:
    :height:      height of the preview in pixels (default 260)
    :editor-height: height of the editor in pixels (default 220)
    :autorun:     on or off; off means the preview only updates when Run is
                  pressed. Default: on, unless there is a ``js`` section
    :open:        which tab starts open: html, css or js (default: first)
    :id:          a name to save the student's work under. Default: the page
                  name and the playground's number on the page. Give one if
                  you might reorder playgrounds on a page.
    :theme:       light (default) or dark

When every check passes the block sends ``activitygroup:complete``
(``how = "check"``), so it can be the activity in an ``activitygroup``.

Browser files: _static/codeplayground.js and _static/codeplayground.css,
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

SECTION_RE = re.compile(r"^\s*---\s*([a-z-]+)\s*---\s*$", re.IGNORECASE)
CODE_TABS = ("html", "css", "js")
KNOWN_SECTIONS = set(CODE_TABS) | {
    "task", "checks", "solution-html", "solution-css", "solution-js",
}
CHECK_TYPES = ("html", "count", "none", "changed", "text", "css", "js", "console", "noerrors")
THEMES = ("light", "dark")


class codeplayground_node(nodes.General, nodes.Element):
    pass


def skip_node(self, node):
    """Leave this interactive block out of non-HTML builds (PDF, text)."""
    raise nodes.SkipNode


def _trim_blank_lines(lines):
    while lines and not lines[0].strip():
        lines.pop(0)
    while lines and not lines[-1].strip():
        lines.pop()
    return lines


def _task_html(text):
    """Plain text to HTML: blank lines make paragraphs, ``x`` makes code."""
    paragraphs = re.split(r"\n\s*\n", text.strip())
    out = []
    for para in paragraphs:
        if not para.strip():
            continue
        escaped = html.escape(" ".join(line.strip() for line in para.splitlines()))
        escaped = re.sub(r"``(.+?)``", r"<code>\1</code>", escaped)
        escaped = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", escaped)
        escaped = re.sub(r"(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])", r"<em>\1</em>", escaped)
        out.append(f"<p>{escaped}</p>")
    return "".join(out)


def _json_for_script(data):
    """JSON that is safe inside a <script> element."""
    # \u003c is a valid JSON escape for "<", so neither "</script>" nor
    # "<!--" can appear inside the script element.
    return json.dumps(data).replace("<", "\\u003c")


def visit_codeplayground_html(self, node):
    config = node["config"]
    title = node.get("title", "")
    theme = node.get("theme", "light")
    attrs = [
        f'class="codeplayground-block cp-theme-{theme}"',
        'data-activitygroup-events="check"' if config["checks"] else "",
    ]
    self.body.append(f'<div {" ".join(a for a in attrs if a)}>')
    self.body.append('<div class="cp-header">')
    self.body.append('<span class="cp-badge" aria-hidden="true">&lt;/&gt;</span>')
    self.body.append(f'<span class="cp-title">{html.escape(title or "Try it yourself")}</span>')
    self.body.append('</div>')
    if node.get("task_html"):
        self.body.append(f'<div class="cp-task">{node["task_html"]}</div>')
    self.body.append(
        '<script type="application/json" class="cp-config">'
        f"{_json_for_script(config)}</script>"
    )
    # The script builds the editor here. Without JavaScript the starting code
    # is still readable.
    self.body.append('<div class="cp-mount"><noscript>')
    for tab in CODE_TABS:
        if tab in config["code"]:
            self.body.append(f'<pre>{html.escape(config["code"][tab])}</pre>')
    self.body.append('</noscript></div>')
    self.body.append('</div>')
    raise nodes.SkipNode


class CodePlaygroundDirective(SphinxDirective):
    has_content = True
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        "height": directives.positive_int,
        "editor-height": directives.positive_int,
        "autorun": lambda arg: directives.choice(arg, ("on", "off")),
        "open": lambda arg: directives.choice(arg, CODE_TABS),
        "id": directives.unchanged_required,
        "theme": lambda arg: directives.choice(arg, THEMES),
    }

    def _warn(self, message):
        logger.warning(f"codeplayground: {message}",
                       location=(self.env.docname, self.lineno))

    def run(self):
        sections = {}
        current = None
        for line in self.content:
            match = SECTION_RE.match(line)
            if match:
                current = match.group(1).lower()
                if current not in KNOWN_SECTIONS:
                    self._warn(f"unknown section '--- {current} ---' (ignored)")
                sections.setdefault(current, [])
                continue
            if current is None:
                if line.strip():
                    # Code before any section line is taken to be HTML.
                    current = "html"
                    sections.setdefault(current, [])
                else:
                    continue
            sections[current].append(line)

        sections = {k: "\n".join(_trim_blank_lines(v)) for k, v in sections.items()}
        code = {tab: sections[tab] for tab in CODE_TABS if tab in sections}
        if not code:
            self._warn("no --- html ---, --- css --- or --- js --- section; adding an empty HTML tab")
            code["html"] = ""

        checks = []
        for raw in sections.get("checks", "").splitlines():
            raw = raw.strip()
            if not raw or raw.startswith("#"):
                continue
            # The label follows the last " | ", so a pattern may use | itself.
            test, sep_label, label = raw.rpartition(" | ")
            if not sep_label:
                test, label = raw, ""
            kind, sep, value = test.partition(":")
            kind = kind.strip().lower()
            value = value.strip()
            if not sep or kind not in CHECK_TYPES or not value:
                self._warn(f"cannot read check '{raw}'")
                continue
            if kind in ("css", "js"):
                try:
                    re.compile(value)
                except re.error as err:
                    self._warn(f"bad pattern in check '{raw}': {err}")
                    continue
            checks.append({
                "type": kind,
                "value": value,
                "label": label.strip() or test.strip(),
            })

        solution = {tab: sections[f"solution-{tab}"] for tab in CODE_TABS
                    if f"solution-{tab}" in sections}

        # Each playground on a page gets a number, used to save work.
        counter = self.env.temp_data.setdefault("codeplayground_counter", {})
        number = counter.get(self.env.docname, 0) + 1
        counter[self.env.docname] = number
        store_id = self.options.get("id") or f"{self.env.docname}#{number}"

        autorun = self.options.get("autorun")
        if autorun is None:
            autorun = "off" if "js" in code else "on"

        open_tab = self.options.get("open")
        if open_tab not in code:
            open_tab = next(iter(code))

        node = codeplayground_node()
        node["title"] = self.arguments[0] if self.arguments else ""
        node["theme"] = self.options.get("theme", "light")
        node["task_html"] = _task_html(sections["task"]) if sections.get("task") else ""
        node["config"] = {
            "id": store_id,
            "code": code,
            "solution": solution,
            "checks": checks,
            "autorun": autorun == "on",
            "open": open_tab,
            "height": self.options.get("height", 260),
            "editorHeight": self.options.get("editor-height", 220),
        }
        return [node]


def _reset_counter(app, env, docname):
    env.temp_data.get("codeplayground_counter", {}).pop(docname, None)


# ---------------------------------------------------------------- page assets
_PAGE_MARKERS = ("codeplayground-block",)
_PAGE_ASSETS = (
    ("js", "cp_assets.js", dict()),
    ("js", "codeplayground.js", dict()),
    ("css", "codeplayground.css", dict()),
)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def _write_asset_data(app, exception):
    """Write _static/cp_assets.js: the sample pictures as data URLs.

    The preview is a sandboxed frame, and a browser will not let a sandboxed
    frame load files from disk. So when a built page is opened straight from
    the computer (file://), codeplayground.js swaps images/... paths for these
    data URLs. On a web server the pictures load from _static/cp_assets/ as
    usual and this file is not used.
    """
    if exception or app.builder.format != "html":
        return
    import base64
    folder = Path(__file__).parent / "_static" / "cp_assets" / "images"
    types = {".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
             ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp"}
    data = {}
    for path in sorted(folder.iterdir()) if folder.is_dir() else []:
        kind = types.get(path.suffix.lower())
        if kind:
            encoded = base64.b64encode(path.read_bytes()).decode("ascii")
            data["images/" + path.name] = f"data:{kind};base64,{encoded}"
    out = Path(app.outdir) / "_static" / "cp_assets.js"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("window.CODEPLAYGROUND_ASSETS = " + json.dumps(data, indent=1) + ";\n",
                   encoding="utf-8")


def setup(app):
    app.add_node(
        codeplayground_node,
        html=(visit_codeplayground_html, None),
        latex=(skip_node, None),
        text=(skip_node, None),
    )
    app.add_directive("codeplayground", CodePlaygroundDirective)
    app.connect("env-purge-doc", _reset_counter)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    app.connect("build-finished", _write_asset_data)
    return {
        "version": "1.0",
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
