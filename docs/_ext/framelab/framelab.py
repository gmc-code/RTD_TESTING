"""framelab - explore frames, timing and spacing like a GIF animator.

A ball (or other shape) is drawn frame by frame, like the frames in the
Photoshop Timeline. Students change the number of frames, the delay on each
frame, the easing (spacing), onion skinning and looping, and see at once how
it changes the movement. A filmstrip shows every frame and a spacing chart
shows how far the object moves between frames.

    .. framelab:: Timing and spacing
       :motion: across
       :frames: 8
       :delay: 0.1
       :easing: linear

       Try 4 frames, then 16 frames. Which looks smoother?

Content (optional) is a short task shown above the lab.

Options:
    :motion:   across (default), bounce, drop, grow, fade, spin
    :frames:   starting number of frames, 2 to 30 (default 8)
    :delay:    starting delay per frame in seconds (default 0.1)
    :easing:   linear (default), ease-in, ease-out, ease-in-out
    :loop:     forever (default), once, ping-pong
    :onion:    show onion skin from the start
    :squash:   turn on squash and stretch from the start
    :lock:     controls to hide, e.g. ``:lock: motion, easing``. Choose from
               motion, frames, delay, easing, loop, onion, squash

Browser files: _static/framelab.js and _static/framelab.css, added only to
pages that use this directive.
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

MOTIONS = ("across", "bounce", "drop", "grow", "fade", "spin")
EASINGS = ("linear", "ease-in", "ease-out", "ease-in-out")
LOOPS = ("forever", "once", "ping-pong")
CONTROLS = ("motion", "frames", "delay", "easing", "loop", "onion", "squash")


class framelab_node(nodes.General, nodes.Element):
    pass


def skip_node(self, node):
    raise nodes.SkipNode


def visit_framelab_html(self, node):
    data = html.escape(json.dumps(node["config"]), quote=True)
    self.body.append(f'<div class="framelab-block" data-config="{data}">')
    self.body.append('<div class="fl-head"><span class="fl-icon" aria-hidden="true">🎞</span>')
    self.body.append(f'<span class="fl-title">{html.escape(node["title"])}</span></div>')
    if node["task"]:
        self.body.append(f'<div class="fl-task">{node["task"]}</div>')
    self.body.append('<div class="fl-mount"><noscript>The frame lab needs JavaScript.</noscript></div>')
    self.body.append('</div>')
    raise nodes.SkipNode


def _task_html(lines):
    """Short task text: paragraphs, and lines starting ``1.`` or ``-`` as lists."""
    out = []
    para = []
    items = []
    list_tag = None

    def flush_para():
        if para:
            out.append(f"<p>{html.escape(' '.join(para))}</p>")
            para.clear()

    def flush_list():
        nonlocal list_tag
        if items:
            out.append(f"<{list_tag}>" + "".join(f"<li>{html.escape(i)}</li>" for i in items) + f"</{list_tag}>")
            items.clear()
        list_tag = None

    for raw in lines:
        line = raw.strip()
        numbered = re.match(r"^\d+[.)]\s+(.*)$", line)
        bullet = re.match(r"^[-*]\s+(.*)$", line)
        if numbered or bullet:
            flush_para()
            tag = "ol" if numbered else "ul"
            if list_tag and list_tag != tag:
                flush_list()
            list_tag = tag
            items.append((numbered or bullet).group(1))
        elif not line:
            flush_para()
            flush_list()
        elif items:
            items[-1] += " " + line       # a wrapped list item
        else:
            para.append(line)
    flush_para()
    flush_list()
    return "".join(out)


def _seconds(arg):
    try:
        value = float(arg)
    except ValueError:
        raise ValueError("delay must be a number of seconds, such as 0.1")
    if not 0 <= value <= 5:
        raise ValueError("delay must be between 0 and 5 seconds")
    return value


def _frames(arg):
    value = int(arg)
    if not 2 <= value <= 30:
        raise ValueError("frames must be from 2 to 30")
    return value


def _lock(arg):
    names = [part.strip().lower() for part in (arg or "").split(",") if part.strip()]
    for name in names:
        if name not in CONTROLS:
            raise ValueError(f"unknown control '{name}'; choose from {', '.join(CONTROLS)}")
    return names


class FrameLabDirective(SphinxDirective):
    has_content = True
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "motion": lambda a: directives.choice(a, MOTIONS),
        "frames": _frames,
        "delay": _seconds,
        "easing": lambda a: directives.choice(a, EASINGS),
        "loop": lambda a: directives.choice(a, LOOPS),
        "onion": directives.flag,
        "squash": directives.flag,
        "lock": _lock,
    }

    def run(self):
        task = _task_html(self.content) if self.content else ""
        node = framelab_node()
        node["title"] = self.arguments[0] if self.arguments else "Frame lab"
        node["task"] = task
        node["config"] = {
            "motion": self.options.get("motion", "across"),
            "frames": self.options.get("frames", 8),
            "delay": self.options.get("delay", 0.1),
            "easing": self.options.get("easing", "linear"),
            "loop": self.options.get("loop", "forever"),
            "onion": "onion" in self.options,
            "squash": "squash" in self.options,
            "lock": self.options.get("lock", []),
        }
        return [node]


_PAGE_MARKERS = ("framelab-block",)
_PAGE_ASSETS = (
    ("js", "framelab.js", dict()),
    ("css", "framelab.css", dict()),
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
        framelab_node,
        html=(visit_framelab_html, None),
        latex=(skip_node, None),
        text=(skip_node, None),
    )
    app.add_directive("framelab", FrameLabDirective)

    static_path = Path(__file__).parent / "_static"
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)
    return {"version": "1.0", "parallel_read_safe": True, "parallel_write_safe": True}
