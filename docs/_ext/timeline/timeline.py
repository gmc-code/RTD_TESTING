"""
timeline -- a Sphinx directive for event timelines.

Events are placed along a time axis. The same events can be explored,
put in order, or matched to their dates.

    .. timeline:: History of the atomic model
       :mode: order

       c. 400 BCE | Democritus | Matter is made of tiny, uncuttable particles.
       1803 | Dalton's solid sphere | Atoms are indivisible spheres.
       1897 | Thomson's plum pudding | The electron is discovered.
       1911 | Rutherford's nuclear model | A tiny, dense nucleus.
       1913 | Bohr's shell model | Electrons orbit in fixed energy levels.
       1932 | Chadwick's neutron | Neutral particles in the nucleus.

Each line is one event:

    date | title | description | category | image

Only the date and title are needed. A ``*`` in front of the date makes the
event "given": in order and match mode it starts in its place with its date
showing. ``\\|`` puts a | in the text.

Dates
    1803, 1969-07-20, 1969-07, 400 BC, 400 BCE, c. 400 BCE, AD 79, 79 CE,
    4.6 Ga, 541 Ma, 300 ka, 4.6 billion years ago, 66 million years ago,
    12 000 years ago, 4.6 bya, 66 mya, 10 kya.
    A range (1914–1918, 1914 to 1918, 252 Ma – 201 Ma) is drawn as a bar.
    The date is shown as it is written.

Eras (coloured bands along the axis; used by :scale: era and :targets: eras)

    era | 541 Ma | 252 Ma | Palaeozoic | #c3fae8

Modes
    explore  (default) a study timeline: click an event for its details,
             ◀ ▶ to step through, switch between even spacing and true scale,
             show the time gaps between events.
    order    dates hidden; drag the shuffled events into order from oldest to
             most recent, then Check. Correct events show their dates.
    match    the dates (or eras) are on the axis; drag each event to its date.

Options
    :title:          title (or give it after the directive name)
    :mode:           explore | order | match
    :scale:          auto (default) | even | proportional | log | era
    :scales:         the scale buttons offered in explore mode (default:
                     even, proportional, plus log for deep time and era when
                     there are eras); ``none`` hides the buttons
    :targets:        dates (default) | eras -- what events are matched to in
                     match mode
    :tracks:         flag; each category gets its own lane (explore mode)
    :categories:     colours for the categories, e.g.
                     ``Discovery: #1c7ed6, Invention: #e8590c``
    :gaps:           flag; show the time between events from the start
    :theme:          light (default) | dark | auto
    :card-width:     width of the event cards in pixels (default 150)
    :no-reveal:      flag; no Show answer button (order and match mode)
    :worksheet:      order | match -- the kind of printed worksheet (default:
                     order in order mode, match otherwise)
    :print:          worksheet | answers -- what printing the page shows
                     (default: answers in explore mode, worksheet otherwise)
    :instructions:   replaces the instruction line
    :start-label:    label at the start of order mode (default "Oldest")
    :end-label:      label at the end of order mode (default "Most recent")
    :class:          extra CSS class(es)
"""

import datetime
import json
import re
from html import escape
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

__version__ = "1.0.0"

logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

# "Years ago" is measured back from this year, so calendar dates and deep-time
# dates can share one axis.
REF_YEAR = datetime.date.today().year

CATEGORY_COLOURS = ["#1c7ed6", "#e8590c", "#2b8a3e", "#ae3ec9",
                    "#f08c00", "#0c8599", "#c2255c", "#5c940d"]
ERA_COLOURS = ["#d0ebff", "#d3f9d8", "#fff3bf", "#ffe8cc",
               "#f3d9fa", "#c5f6fa", "#ffdeeb", "#e9fac8"]

_AGO_UNITS = [
    (r"(?:ga|gya|bya|b\.y\.a\.?|billion\s+years?(?:\s+ago)?)", 1e9),
    (r"(?:ma|mya|m\.y\.a\.?|million\s+years?(?:\s+ago)?)", 1e6),
    (r"(?:ka|kya|k\.y\.a\.?|thousand\s+years?(?:\s+ago)?)", 1e3),
    (r"(?:years?\s+ago|yrs?\s+ago|bp|ybp)", 1.0),
]
_NUM = r"(\d[\d ,  ]*(?:\.\d+)?|\.\d+)"
_APPROX = re.compile(r"^(?:c\.|ca\.|circa|about|approx\.?|around|~|≈)\s*", re.I)
_RANGE_SPLIT = re.compile(r"\s*[–—]\s*|\s+-\s+|\s+to\s+", re.I)


class DateError(ValueError):
    pass


def _number(text):
    return float(re.sub(r"[ ,  ]", "", text))


def parse_point(text):
    """One date -> dict(year=..., ago=..., deep=..., approx=...).

    year: calendar year (fractional for months/days; BC dates negative).
    ago:  years before REF_YEAR.
    deep: True when written as "years ago" (Ma, Ga, ...) rather than a year.
    """
    raw = text.strip()
    s = raw
    approx = False
    m = _APPROX.match(s)
    if m:
        approx = True
        s = s[m.end():]
    s = s.strip()
    if not s:
        raise DateError("empty date")

    # deep time: 4.6 Ga, 66 million years ago ...
    for unit_re, factor in _AGO_UNITS:
        m = re.fullmatch(_NUM + r"\s*" + unit_re, s, re.I)
        if m:
            ago = _number(m.group(1)) * factor
            return {"year": REF_YEAR - ago, "ago": ago, "deep": True, "approx": approx}

    # ISO-style 1969-07-20 or 1969-07
    m = re.fullmatch(r"(-?\d{1,4})-(\d{1,2})(?:-(\d{1,2}))?", s)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3) or 1)
        if not 1 <= mo <= 12 or not 1 <= d <= 31:
            raise DateError("month or day out of range")
        year = y + (mo - 1) / 12 + (d - 1) / 365
        return {"year": year, "ago": REF_YEAR - year, "deep": False, "approx": approx}

    # BC / BCE / AD / CE
    m = re.fullmatch(r"(?:(AD|A\.D\.)\s*)?" + _NUM + r"\s*(BCE|BC|B\.C\.E?\.?|CE|AD|C\.E\.|A\.D\.)?", s, re.I)
    if m:
        year = _number(m.group(2))
        era = (m.group(3) or "").upper().replace(".", "")
        if era in ("BC", "BCE"):
            year = -year
        return {"year": year, "ago": REF_YEAR - year, "deep": False, "approx": approx}

    m = re.fullmatch(r"-\s*" + _NUM, s)
    if m:
        year = -_number(m.group(1))
        return {"year": year, "ago": REF_YEAR - year, "deep": False, "approx": approx}

    raise DateError(f"cannot understand the date '{raw}'")


def parse_date(text):
    """A date or a range. Returns (start, end-or-None)."""
    s = text.strip()
    # 1914-1918 (two years joined by a plain hyphen)
    m = re.fullmatch(r"(\d{3,4})-(\d{3,4})", s)
    if m and int(m.group(2)) > int(m.group(1)):
        return parse_point(m.group(1)), parse_point(m.group(2))
    parts = [p for p in _RANGE_SPLIT.split(s) if p.strip()]
    if len(parts) == 2:
        a, b = parts
        # "252 – 201 Ma": the unit written once applies to both
        pb = parse_point(b)
        unit = re.sub(r"^[~≈\s\d.,]+", "", b)
        # "252 – 201 Ma", "500 – 400 BCE": the unit written once applies to both
        if unit and re.fullmatch(r"\s*[~≈]?\s*" + _NUM + r"\s*", a):
            pa = parse_point(a + " " + unit)
        else:
            pa = parse_point(a)
        if pb["year"] < pa["year"]:
            pa, pb = pb, pa
        return pa, pb
    if len(parts) > 2:
        raise DateError(f"cannot understand the date range '{s}'")
    return parse_point(s), None


def _split_fields(line):
    parts = re.split(r"(?<!\\)\|", line)
    return [p.replace("\\|", "|").strip() for p in parts]


def _choice(allowed):
    def conv(arg):
        return directives.choice(arg, allowed)
    return conv


def _name_list(arg):
    return [part.strip() for part in (arg or "").split(",") if part.strip()]


def _colour_map(arg):
    out = []
    for part in _name_list(arg):
        if ":" in part:
            name, colour = part.split(":", 1)
            out.append((name.strip(), colour.strip()))
        else:
            out.append((part, ""))
    return out


class timeline_node(nodes.General, nodes.Element):
    """The widget. Its children are a plain list of the events (for non-HTML
    builders, and shown in HTML until the script starts) and the pictures."""


def visit_timeline_html(self, node):
    self.body.append(
        '<div class="%s" data-tl="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), escape(json.dumps(node["config"]), quote=True)))


def depart_timeline_html(self, node):
    self.body.append("</div>\n")


def visit_timeline_other(self, node):
    pass


def depart_timeline_other(self, node):
    pass


class TimelineDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "title": directives.unchanged,
        "mode": _choice(("explore", "order", "match", "match-date")),
        "scale": _choice(("auto", "even", "proportional", "log", "era")),
        "scales": _name_list,
        "targets": _choice(("dates", "eras")),
        "tracks": directives.flag,
        "categories": _colour_map,
        "gaps": directives.flag,
        "theme": _choice(("light", "dark", "auto")),
        "card-width": directives.positive_int,
        "no-reveal": directives.flag,
        "worksheet": _choice(("order", "match")),
        "print": _choice(("worksheet", "answers")),
        "instructions": directives.unchanged,
        "start-label": directives.unchanged,
        "end-label": directives.unchanged,
        "class": directives.class_option,
    }

    def warn(self, msg, lineno=None):
        logger.warning("timeline: " + msg,
                       location=(self.env.docname, lineno or self.lineno))

    def run(self):
        self.assert_has_content()
        title = (self.arguments[0] if self.arguments else self.options.get("title", "")).strip()

        events, eras = [], []
        for offset, line in enumerate(self.content):
            lineno = self.content_offset + offset + 1
            text = line.strip()
            if not text or text.startswith("..") or text.startswith("#"):
                continue
            fields = _split_fields(text)
            if fields[0].lower() == "era":
                if len(fields) < 4:
                    self.warn(f"'{text}' should be: era | start | end | name | colour", lineno)
                    continue
                try:
                    a, _ = parse_date(fields[1])
                    b, _ = parse_date(fields[2])
                except DateError as err:
                    self.warn(f"{err} (in '{text}')", lineno)
                    continue
                if b["year"] < a["year"]:
                    a, b = b, a
                eras.append({
                    "name": fields[3],
                    "startLabel": fields[1], "endLabel": fields[2],
                    "start": a["year"], "end": b["year"],
                    "startAgo": a["ago"], "endAgo": b["ago"],
                    "deep": a["deep"] or b["deep"],
                    "colour": fields[4] if len(fields) > 4 and fields[4] else "",
                })
                continue

            given = False
            date_text = fields[0]
            if date_text.startswith("*"):
                given = True
                date_text = date_text[1:].strip()
            if len(fields) < 2 or not fields[1]:
                self.warn(f"'{text}' needs at least: date | title", lineno)
                continue
            try:
                start, end = parse_date(date_text)
            except DateError as err:
                self.warn(f"{err} (in '{text}')", lineno)
                continue
            ev = {
                "label": date_text,
                "title": fields[1],
                "desc": fields[2] if len(fields) > 2 else "",
                "cat": fields[3] if len(fields) > 3 else "",
                "year": start["year"], "ago": start["ago"],
                "deep": start["deep"], "approx": start["approx"],
                "given": given,
                "img": False,
                "alt": fields[1],
            }
            if end:
                ev.update({"endYear": end["year"], "endAgo": end["ago"]})
            image = fields[4] if len(fields) > 4 else ""
            if image:
                ev["_image"] = image
                ev["_lineno"] = lineno
            events.append(ev)

        if len(events) < 2:
            self.warn("needs at least two events (date | title)")

        # Chronological order; the order written breaks ties.
        for i, ev in enumerate(events):
            ev["src"] = i
        events.sort(key=lambda e: (e["year"], e["src"]))
        for i, ev in enumerate(events):
            ev["id"] = i
            del ev["src"]
        eras.sort(key=lambda e: e["start"])
        for i, era in enumerate(eras):
            if not era["colour"]:
                era["colour"] = ERA_COLOURS[i % len(ERA_COLOURS)]

        # Categories, in the order of :categories: then first use.
        cat_colours = dict(self.options.get("categories", []))
        cat_names = [n for n, _ in self.options.get("categories", [])]
        for ev in events:
            if ev["cat"] and ev["cat"] not in cat_names:
                cat_names.append(ev["cat"])
        categories = []
        for i, name in enumerate(cat_names):
            categories.append({"name": name,
                               "colour": cat_colours.get(name) or CATEGORY_COLOURS[i % len(CATEGORY_COLOURS)]})

        deep = any(e["deep"] for e in events)
        mode = self.options.get("mode", "explore")
        if mode == "match-date":
            mode = "match"
        targets = self.options.get("targets", "eras" if (mode == "match" and self.options.get("scale") == "era") else "dates")
        if targets == "eras" and not eras:
            self.warn(":targets: eras needs some 'era | start | end | name' lines")
            targets = "dates"
        if targets == "eras":
            for ev in events:
                if not any(era["start"] <= ev["year"] <= era["end"] for era in eras):
                    self.warn(f"'{ev['title']}' ({ev['label']}) is not inside any era")

        scale = self.options.get("scale", "auto")
        if scale == "era" and not eras:
            self.warn(":scale: era needs some 'era | start | end | name' lines")
            scale = "auto"
        if scale == "log" and any(e["ago"] <= 0 for e in events):
            self.warn(":scale: log needs every date to be in the past")
        if scale == "auto":
            agos = [max(e["ago"], 1) for e in events]
            if eras and deep:
                scale = "era"
            elif deep and agos and max(agos) / min(agos) > 1e4:
                scale = "log"
            else:
                scale = "proportional"

        scales = [s.lower() for s in self.options.get("scales", [])]
        if not scales:
            scales = ["even", "proportional"]
            if deep:
                scales.append("log")
            if eras:
                scales.append("era")
            if scale not in scales:
                scales.append(scale)
        elif scales == ["none"]:
            scales = []
        for s in scales:
            if s not in ("even", "proportional", "log", "era"):
                self.warn(f":scales: '{s}' is not one of even, proportional, log, era")
        scales = [s for s in scales if s in ("even", "proportional", "log", "era")
                  and (s != "era" or eras)]

        config = {
            "title": title,
            "mode": mode,
            "scale": scale,
            "scales": scales,
            "targets": targets,
            "tracks": "tracks" in self.options,
            "gaps": "gaps" in self.options,
            "theme": self.options.get("theme", "light"),
            "cardWidth": self.options.get("card-width", 150),
            "reveal": "no-reveal" not in self.options,
            "worksheet": self.options.get("worksheet", "order" if mode == "order" else "match"),
            "print": self.options.get("print", "answers" if mode == "explore" else "worksheet"),
            "instructions": self.options.get("instructions", ""),
            "startLabel": self.options.get("start-label", "Oldest"),
            "endLabel": self.options.get("end-label", "Most recent"),
            "deep": deep,
            "refYear": REF_YEAR,
            "bce": "BCE" if not any(re.search(r"\bBC\b|B\.C\.(?!E)", e["label"]) for e in events) else "BC",
            "categories": categories,
            "eras": eras,
            "events": events,
        }

        node = timeline_node()
        node["classes_html"] = ["tl-widget", "tl-theme-" + config["theme"]] + list(self.options.get("class", []))

        # Plain list of the events: shown by non-HTML builders, and in HTML
        # until the script takes over.
        fallback = nodes.container(classes=["tl-fallback"])
        if title:
            fallback += nodes.paragraph(text=title, classes=["tl-fallback-title"])
        blist = nodes.bullet_list()
        for ev in events:
            item = nodes.list_item()
            para = nodes.paragraph()
            para += nodes.strong(text=ev["label"])
            para += nodes.Text(" – " + ev["title"])
            if ev["desc"]:
                para += nodes.Text(": " + ev["desc"])
            item += para
            blist += item
        fallback += blist
        node += fallback

        # Pictures: real image nodes, so Sphinx copies them to _images; the
        # script finds each one by its tl-img-N class.
        for ev in events:
            uri = ev.pop("_image", None)
            lineno = ev.pop("_lineno", None)
            if not uri:
                continue
            uri = directives.uri(uri)
            _rel, abspath = self.env.relfn2path(uri, self.env.docname)
            if not Path(abspath).exists():
                self.warn(f"picture not found: {uri}", lineno)
                continue
            holder = nodes.container(classes=["tl-imgsrc", "tl-img-%d" % ev["id"]])
            image = nodes.image(uri=uri, alt=ev["title"])
            image.source, image.line = self.env.doc2path(self.env.docname), lineno
            holder += image
            node += holder
            ev["img"] = True

        node["config"] = config
        self.add_name(node)
        self.state.document.settings.record_dependencies.add(__file__)
        return [node]


# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it.
_PAGE_MARKERS = ("tl-widget",)
_PAGE_ASSETS = (
    ("js", "timeline.js", dict()),
    ("css", "timeline.css", dict()),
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
        timeline_node,
        html=(visit_timeline_html, depart_timeline_html),
        latex=(visit_timeline_other, depart_timeline_other),
        text=(visit_timeline_other, depart_timeline_other),
        man=(visit_timeline_other, depart_timeline_other),
        texinfo=(visit_timeline_other, depart_timeline_other),
    )
    app.add_directive("timeline", TimelineDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
