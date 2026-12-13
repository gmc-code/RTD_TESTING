"""layoutlab - arrange text and shapes on a social media post and get feedback.

Students drag, resize and restyle text, shapes, a picture and a logo on a
canvas that is the real size of a social media post (1080 px wide). Live
feedback checks the design for hierarchy, alignment, contrast, safe zones,
readable text, overlapping text and brand colours. The work is saved in the
browser, and the block reports "activitygroup:complete" when every check
passes in every format.

    .. layoutlab:: Fix the messy poster
       :id: gd01-messy-poster
       :format: square
       :formats: square, story
       :background: #FFF8E7
       :palette: #2E7D32 Leaf green, #F9C80E Sunflower yellow, #5D4037 Soil brown
       :fonts: rounded, sans
       :checks: hierarchy, alignment, contrast, safezone, readable, overlap, brand

       --- task ---
       Make the heading the most important thing. Plain text: blank lines
       make paragraphs, lines starting with "1." or "-" make lists,
       ``code`` and **bold** work.

       --- elements ---
       rect | x=140 y=640 w=800 h=120 color=#F9C80E radius=40
       text | SPRING PLANTING DAY | x=540 y=200 size=90 weight=bold font=rounded color=#2E7D32 align=centre role=heading
       text | Saturday 12 October\n10 am to 2 pm | x=540 y=420 size=36 color=#5D4037 align=centre
       picture | x=390 y=60 w=300 h=300 shape=circle
       logo | Riverbend | x=900 y=900 w=120 color=#2E7D32

       --- example ---
       (optional) element lines for a good answer. Students can load it with
       "Show an example", but it does not count as finishing the task.

Element lines are ``kind | content | key=value ...``. Kinds:

    text     words to show; write \\n for a new line. x is the left edge, the
             centre or the right edge (see align); y is the top of the text.
    rect     a rectangle (x, y, w, h, color, radius)
    circle   a circle or oval inside the box x, y, w, h
    picture  a built-in garden illustration (x, y, w, h, shape=rect|circle).
             It is "busy", so text on top of it fails the contrast check.
    logo     a round logo with the given name (x, y, w, color). It always
             keeps its shape, and it must stay inside the safe area.

Keys: x, y, w, h, size, weight (regular or bold), font, color, align
(left, centre, right), radius, shape, role (heading or logo).
All sizes are in pixels of the real post (1080 wide).

Options:
    :id:          name used to save work (default: page name + number)
    :format:      square (1080 x 1080), portrait (1080 x 1350) or
                  story (1080 x 1920). Default square.
    :formats:     the formats a student can switch between. Each format
                  keeps its own layout. The first visit to a format copies
                  the current layout. Default: just :format:.
    :background:  the post's background colour
    :palette:     the brand swatches students can pick: "#hex Name, ..."
    :fonts:       which fonts students can pick from: sans, serif,
                  display, rounded, script, mono
    :checks:      which feedback to give: hierarchy, alignment, contrast,
                  safezone, readable, overlap, brand. Default: all but brand.

Browser files: _static/layoutlab.js and _static/layoutlab.css, added only
to pages that use this directive.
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
KNOWN_SECTIONS = {"task", "elements", "example"}
HEX_RE = re.compile(r"^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
LIST_MARK_RE = re.compile(r"^(\d+\.|#\.|[-*])\s+")

FORMATS = {
    "square": (1080, 1080),
    "portrait": (1080, 1350),
    "story": (1080, 1920),
}
FONTS = ("sans", "serif", "display", "rounded", "script", "mono")
CHECKS = ("hierarchy", "alignment", "contrast", "safezone", "readable", "overlap", "brand")
DEFAULT_CHECKS = ("hierarchy", "alignment", "contrast", "safezone", "readable", "overlap")
KINDS = ("text", "rect", "circle", "picture", "logo")
NUMBER_KEYS = ("x", "y", "w", "h", "size", "radius")
ALIGNS = {"left": "left", "centre": "centre", "center": "centre", "middle": "centre", "right": "right"}
WEIGHTS = {"regular": "regular", "normal": "regular", "400": "regular",
           "bold": "bold", "700": "bold", "900": "bold", "black": "bold"}


def normalise_hex(value):
    match = HEX_RE.match(value.strip())
    if not match:
        return None
    digits = match.group(1).lower()
    if len(digits) == 3:
        digits = "".join(ch * 2 for ch in digits)
    return "#" + digits


class layoutlab_node(nodes.General, nodes.Element):
    pass


def skip_node(self, node):
    """Leave this interactive block out of non-HTML builds (PDF, text)."""
    raise nodes.SkipNode


def _inline(text):
    escaped = html.escape(text)
    escaped = re.sub(r"``(.+?)``", r"<code>\1</code>", escaped)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", escaped)
    return escaped


def _task_html(text):
    """Plain text to HTML: paragraphs, "1." numbered lists and "-" bullet lists."""
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = [line.strip() for line in block.splitlines() if line.strip()]
        if not lines:
            continue
        numbered = all(re.match(r"^(\d+\.|#\.)\s+", line) for line in lines)
        bullets = all(re.match(r"^[-*]\s+", line) for line in lines)
        if numbered or bullets:
            tag = "ol" if numbered else "ul"
            items = "".join(f"<li>{_inline(LIST_MARK_RE.sub('', line))}</li>" for line in lines)
            out.append(f"<{tag}>{items}</{tag}>")
        else:
            out.append(f"<p>{_inline(' '.join(lines))}</p>")
    return "".join(out)


def _json_for_script(data):
    """JSON that is safe inside a <script> element."""
    return json.dumps(data).replace("<", "\\u003c")


def visit_layoutlab_html(self, node):
    config = node["config"]
    self.body.append('<div class="layoutlab-block" data-activitygroup-events="check">')
    self.body.append('<div class="ll-header">')
    self.body.append('<span class="ll-badge" aria-hidden="true">&#9638;</span>')
    self.body.append(f'<span class="ll-title">{html.escape(node["title"])}</span>')
    self.body.append('</div>')
    if node.get("task_html"):
        self.body.append(f'<div class="ll-task">{node["task_html"]}</div>')
    self.body.append(
        '<script type="application/json" class="ll-config">'
        f"{_json_for_script(config)}</script>"
    )
    self.body.append('<div class="ll-mount"><noscript>The layout lab needs JavaScript.</noscript></div>')
    self.body.append('</div>')
    raise nodes.SkipNode


class LayoutLabDirective(SphinxDirective):
    has_content = True
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "id": directives.unchanged_required,
        "format": lambda arg: directives.choice(arg.strip().lower(), tuple(FORMATS)),
        "formats": directives.unchanged_required,
        "background": directives.unchanged_required,
        "palette": directives.unchanged_required,
        "fonts": directives.unchanged_required,
        "checks": directives.unchanged_required,
    }

    def _warn(self, message):
        logger.warning(f"layoutlab: {message}", location=(self.env.docname, self.lineno))

    def _list_option(self, name, allowed, default):
        raw = self.options.get(name)
        if not raw:
            return list(default)
        items = []
        for item in re.split(r"[,\s]+", raw.strip().lower()):
            if not item:
                continue
            if item not in allowed:
                self._warn(f"unknown {name} value '{item}' (use {', '.join(allowed)})")
                continue
            if item not in items:
                items.append(item)
        return items or list(default)

    def _palette(self):
        swatches = []
        raw = self.options.get("palette", "")
        for part in raw.split(","):
            part = part.strip()
            if not part:
                continue
            colour, _, name = part.partition(" ")
            value = normalise_hex(colour)
            if not value:
                self._warn(f"palette entry '{part}' does not start with a hex colour")
                continue
            swatches.append({"color": value, "name": name.strip() or value})
        return swatches

    def _element(self, line):
        parts = [p.strip() for p in line.split(" | ")]
        kind = parts[0].lower()
        if kind not in KINDS:
            self._warn(f"unknown element '{parts[0]}' in '{line.strip()}' (use {', '.join(KINDS)})")
            return None
        element = {"kind": kind}
        rest = parts[1:]
        if kind in ("text", "logo"):
            if not rest or "=" in rest[0].split(" ")[0]:
                self._warn(f"{kind} needs words after the first '|': '{line.strip()}'")
                return None
            element["text"] = rest[0].replace("\\n", "\n")
            rest = rest[1:]
        attrs = " ".join(rest)
        for token in attrs.split():
            key, sep, value = token.partition("=")
            key = key.lower()
            if not sep or not value:
                self._warn(f"cannot read '{token}' in '{line.strip()}' (use key=value)")
                continue
            if key in NUMBER_KEYS:
                try:
                    element[key] = float(value)
                except ValueError:
                    self._warn(f"'{token}' needs a number")
            elif key == "color":
                colour = normalise_hex(value)
                if colour:
                    element["color"] = colour
                else:
                    self._warn(f"'{value}' is not a hex colour")
            elif key == "align":
                if value.lower() in ALIGNS:
                    element["align"] = ALIGNS[value.lower()]
                else:
                    self._warn(f"align should be left, centre or right, not '{value}'")
            elif key == "weight":
                if value.lower() in WEIGHTS:
                    element["weight"] = WEIGHTS[value.lower()]
                else:
                    self._warn(f"weight should be regular or bold, not '{value}'")
            elif key == "font":
                if value.lower() in FONTS:
                    element["font"] = value.lower()
                else:
                    self._warn(f"font should be one of {', '.join(FONTS)}, not '{value}'")
            elif key == "shape":
                if value.lower() in ("rect", "circle"):
                    element["shape"] = value.lower()
                else:
                    self._warn(f"shape should be rect or circle, not '{value}'")
            elif key == "role":
                element["role"] = value.lower()
            else:
                self._warn(f"unknown key '{key}' in '{line.strip()}'")
        return element

    def _elements(self, text):
        elements = []
        for line in text.splitlines():
            if not line.strip() or line.strip().startswith("#"):
                continue
            element = self._element(line)
            if element:
                elements.append(element)
        return elements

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
                    current = "elements"
                    sections.setdefault(current, [])
                else:
                    continue
            sections[current].append(line)
        sections = {k: "\n".join(v).strip("\n") for k, v in sections.items()}

        elements = self._elements(sections.get("elements", ""))
        if not elements:
            self._warn("no elements: add a '--- elements ---' section")
        example = self._elements(sections.get("example", "")) if sections.get("example") else []

        start = self.options.get("format", "square")
        formats = self._list_option("formats", tuple(FORMATS), [start])
        if start not in formats:
            formats.insert(0, start)

        background = normalise_hex(self.options.get("background", "#ffffff"))
        if not background:
            self._warn(f"background '{self.options['background']}' is not a hex colour")
            background = "#ffffff"

        counter = self.env.temp_data.setdefault("layoutlab_counter", {})
        number = counter.get(self.env.docname, 0) + 1
        counter[self.env.docname] = number

        node = layoutlab_node()
        node["title"] = self.arguments[0] if self.arguments else "Layout lab"
        node["task_html"] = _task_html(sections["task"]) if sections.get("task") else ""
        node["config"] = {
            "id": self.options.get("id") or f"{self.env.docname}#{number}",
            "format": start,
            "formats": formats,
            "sizes": {name: FORMATS[name] for name in formats},
            "background": background,
            "palette": self._palette(),
            "fonts": self._list_option("fonts", FONTS, FONTS),
            "checks": self._list_option("checks", CHECKS, DEFAULT_CHECKS),
            "elements": elements,
            "example": example,
        }
        return [node]


_PAGE_MARKERS = ("layoutlab-block",)
_PAGE_ASSETS = (
    ("js", "layoutlab.js", dict()),
    ("css", "layoutlab.css", dict()),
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
        layoutlab_node,
        html=(visit_layoutlab_html, None),
        latex=(skip_node, None),
        text=(skip_node, None),
    )
    app.add_directive("layoutlab", LayoutLabDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
