"""
moonseasons -- a Sphinx directive for seasons and Moon phases, seen from
Australia (southern hemisphere) by default.

A date slider moves the Earth around its orbit. The model shows the Earth's
tilt, how sunlight falls on the Earth, the noon Sun and daylight hours for a
chosen place, and the season there. A second slider moves the Moon around the
Earth and shows its phase as it looks from that place (from the southern
hemisphere a growing Moon is lit on the left).

    .. moonseasons:: Seasons and the Moon

    .. moonseasons:: Why do we have seasons?
       :view: seasons
       :place: Darwin

    .. moonseasons:: Moon phases
       :view: moon
       :moon: first quarter

Tasks: each content line asks students to set the model to something, and
Check marks it.

    .. moonseasons:: Show me ...
       :hide: season, phase

       date | winter solstice
       season | summer | Move the Earth to a day when it is summer in Melbourne.
       date | 25 December
       date | July
       phase | waning crescent

Each line is  kind | target | prompt  (the prompt is optional).
Kinds: date, season, phase, moonpic (a phase shown as a picture), tide
(spring | neap), sun (overhead; tropics only), combo (targets joined by +,
e.g. ``winter + new``), and predict:

    predict | question | choice | *right choice | show: place=Tokyo; day=21 June; moon=full
    (show: may also set tilt=0 (degrees) and time=6 am (needs :sky:); any order)

    date    an event (summer solstice, winter solstice, autumn equinox,
            spring equinox, longest day, shortest day, December solstice,
            March equinox ...), a day (21 June, June 21, 2027-06-21) or a
            month (July)
    season  summer | autumn | winter | spring   (for the place's hemisphere)
    phase   new, waxing crescent, first quarter, waxing gibbous, full,
            waning gibbous, last quarter (or third quarter), waning crescent

Options
    :title:       title (or give it after the directive name)
    :view:        all (default) | seasons | moon
    :hemisphere:  south (default) | north -- sets the default place
                  (Melbourne or London). Seasons and the way the Moon looks
                  always follow the place's latitude.
    :place:       a place from the list (default Melbourne), or a name and
                  latitude, e.g. ``Bundoora, -37.7`` or ``Bundoora, 37.7 S``
    :places:      the places offered in the menu: ``none`` hides the menu;
                  otherwise a list such as ``Melbourne, Darwin, London``.
                  A custom place is written ``Name, latitude`` as for :place:
                  (``Bundoora, -37.7, Darwin`` works; ``;`` may also separate
                  places). The menu is always hidden when there are tasks, so
                  the answers match :place:.
    :seasons:     meteorological (default; 1 Dec, 1 Mar ...) | astronomical
                  (seasons start at the solstices and equinoxes)
    :day:         starting day: today (default), an event, a day or a month
    :moon:        starting Moon: a phase name or a day of the lunar month
                  (0-29.5); default: the Moon on the starting day
    :linked:      flag; the Moon follows the calendar from the start
    :year:        the year shown (default: the current year)
    :hide:        comma-separated: season, phase, daylight, sun, distance,
                  events, moonview -- hidden in the readouts (for test work)
    :tilt:        flag; an axis tilt slider (0-90 degrees) for experiments
    :sky:         flag; a sky clock (the Sun and Moon through the day)
    :mystery:     flag; the place is secret and students choose it from
                  :places: (or a default list) using clues from the model
    :tides:       flag; show the tidal bulge in the Moon's orbit and say
                  whether it is spring tides or neap tides
    :theme:       light (default) | dark | auto
    :no-reveal:   flag; tasks have no Show answer button
    :print:       view | worksheet | answers -- what printing the page shows
                  (default view)
    :class:       extra CSS class(es)
"""

import base64
import datetime
import json
import re
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

__version__ = "1.0.0"

logger = logging.getLogger(__name__)
STATIC_DIR = Path(__file__).parent / "_static"

# Latitudes in degrees (south negative). The first southern and first
# northern place are the defaults for :hemisphere: south / north.
PLACES = [
    ("Melbourne", -37.81),
    ("Sydney", -33.87),
    ("Brisbane", -27.47),
    ("Perth", -31.95),
    ("Adelaide", -34.93),
    ("Hobart", -42.88),
    ("Canberra", -35.28),
    ("Darwin", -12.46),
    ("Cairns", -16.92),
    ("Alice Springs", -23.70),
    ("Mawson Station (Antarctica)", -67.60),
    ("Singapore", 1.35),
    ("London", 51.51),
    ("New York", 40.71),
    ("Tokyo", 35.68),
    ("Tromsø (Norway)", 69.65),
]
PLACE_LOOKUP = {name.lower(): (name, lat) for name, lat in PLACES}
PLACE_LOOKUP.update({name.split(" (")[0].lower(): (name, lat) for name, lat in PLACES})

MONTHS = ["january", "february", "march", "april", "may", "june", "july",
          "august", "september", "october", "november", "december"]

# Solar longitude of each solstice/equinox (0 = March equinox).
EVENT_LON = {"march equinox": 0, "june solstice": 90,
             "september equinox": 180, "december solstice": 270}

PHASES = ["New Moon", "Waxing crescent", "First quarter", "Waxing gibbous",
          "Full Moon", "Waning gibbous", "Last quarter", "Waning crescent"]
PHASE_ALIASES = {
    "new": 0, "new moon": 0,
    "waxing crescent": 1, "crescent": 1,
    "first quarter": 2, "first quarter moon": 2,
    "waxing gibbous": 3,
    "full": 4, "full moon": 4,
    "waning gibbous": 5,
    "last quarter": 6, "third quarter": 6, "last quarter moon": 6,
    "waning crescent": 7,
}
SEASONS = ("summer", "autumn", "winter", "spring")
HIDEABLE = ("season", "phase", "daylight", "sun", "distance", "events", "moonview")
# Choices offered by :mystery: when :places: isn't given.
MYSTERY_DEFAULT = ("Melbourne", "Hobart", "Darwin", "Singapore", "London", "Tromsø")
TIDE_WORDS = {"spring": "spring", "spring tide": "spring", "spring tides": "spring",
              "neap": "neap", "neap tide": "neap", "neap tides": "neap"}
OVERHEAD_WORDS = ("overhead", "sun overhead", "no shadow", "directly overhead", "zenith")
SYNODIC = 29.530588853


def _choice(allowed):
    def conv(arg):
        return directives.choice((arg or "").strip().lower(), allowed)
    return conv


def _name_list(arg):
    return [part.strip() for part in (arg or "").split(",") if part.strip()]


def parse_latitude(text):
    """'-37.8', '37.8 S', '37.8°S', '51.5 N' -> float (south negative)."""
    s = text.strip().upper().replace("°", " ")
    m = re.fullmatch(r"([+-]?\d+(?:\.\d+)?)\s*([NS])?", s)
    if not m:
        raise ValueError(f"cannot understand the latitude '{text}'")
    lat = float(m.group(1))
    if m.group(2) == "S":
        lat = -abs(lat)
    elif m.group(2) == "N":
        lat = abs(lat)
    if not -89.9 <= lat <= 89.9:
        raise ValueError("latitude must be between -89.9 and 89.9")
    return lat


def parse_place_list(text):
    """A list of places: names separated by commas (or semicolons), where a
    custom place is 'Name, latitude'. Returns a list of (name, lat), raising
    ValueError for an entry that can't be understood."""
    if ";" in text:
        parts = [p.strip() for p in text.split(";") if p.strip()]
        return [parse_place(p) for p in parts]
    out, pending = [], None
    for part in _name_list(text):
        try:
            lat = parse_latitude(part)
        except ValueError:
            lat = None
        if lat is not None:
            if pending is None:
                raise ValueError(f"latitude '{part}' has no place name before it")
            out.append((pending, lat))
            pending = None
            continue
        if pending is not None:
            out.append(parse_place(pending))
        pending = part
    if pending is not None:
        out.append(parse_place(pending))
    return out


def parse_place(text):
    """A listed place, or 'Name, latitude'. Returns (name, lat)."""
    text = (text or "").strip()
    found = PLACE_LOOKUP.get(text.lower())
    if found:
        return found
    if "," in text:
        name, _, lat = text.rpartition(",")
        return name.strip() or "Your place", parse_latitude(lat)
    raise ValueError(
        f"unknown place '{text}'. Use one of: {', '.join(n for n, _ in PLACES)}, "
        "or give a name and latitude, e.g. 'Bundoora, -37.7'")


def event_aliases(south):
    """Event names -> solar longitude, for the place's hemisphere."""
    names = dict(EVENT_LON)
    summer, winter = (270, 90) if south else (90, 270)
    autumn, spring = (0, 180) if south else (180, 0)
    for word, lon in (("summer solstice", summer), ("winter solstice", winter),
                      ("autumn equinox", autumn), ("autumnal equinox", autumn),
                      ("fall equinox", autumn), ("spring equinox", spring),
                      ("vernal equinox", spring), ("longest day", summer),
                      ("shortest day", winter), ("highest sun", summer),
                      ("highest noon sun", summer), ("lowest sun", winter),
                      ("lowest noon sun", winter)):
        names[word] = lon
    return names


def event_name(lon, south):
    """Name of a solstice/equinox for the hemisphere, e.g. 'winter solstice'."""
    summer, winter = (270, 90) if south else (90, 270)
    if lon == summer:
        return "summer solstice"
    if lon == winter:
        return "winter solstice"
    autumn = 0 if south else 180
    return "autumn equinox" if lon == autumn else "spring equinox"


def parse_day(text, south):
    """A day spec -> dict understood by moonseasons.js, or None for today."""
    s = re.sub(r"\s+", " ", (text or "").strip().lower())
    if not s or s == "today":
        return None
    events = event_aliases(south)
    if s in events:
        return {"kind": "event", "lon": events[s], "tol": 3}
    if s in SEASONS or s == "fall":
        return {"kind": "season", "season": "autumn" if s == "fall" else s}
    month_idx = {m: i + 1 for i, m in enumerate(MONTHS)}
    month_idx.update({m[:3]: i + 1 for i, m in enumerate(MONTHS)})
    month_idx["sept"] = 9
    if s in month_idx:
        return {"kind": "month", "m": month_idx[s]}
    m = re.fullmatch(r"(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if m:
        mo, d = int(m.group(2)), int(m.group(3))
    else:
        m = (re.fullmatch(r"(\d{1,2})(?:st|nd|rd|th)? (?:of )?([a-z]+)\.?", s)
             or re.fullmatch(r"([a-z]+)\.? (\d{1,2})(?:st|nd|rd|th)?", s))
        if not m:
            raise ValueError(f"cannot understand the day '{text}'")
        a, b = m.group(1), m.group(2)
        day, name = (a, b) if a.isdigit() else (b, a)
        if name not in month_idx:
            raise ValueError(f"unknown month in '{text}'")
        mo, d = month_idx[name], int(day)
    try:
        datetime.date(2024, mo, d)        # a leap year, so 29 February is allowed
    except ValueError:
        raise ValueError(f"'{text}' is not a real day")
    return {"kind": "date", "m": mo, "d": d, "tol": 3}


def parse_time(text):
    """'6', '6:30', '6 am', '6:30 pm', '18:00', 'midday', 'midnight' -> hours (0-24)."""
    s = text.strip().lower().replace(".", "")
    words = {"midday": 12.0, "noon": 12.0, "midnight": 0.0}
    if s in words:
        return words[s]
    m = re.fullmatch(r"(\d{1,2})(?::(\d{2}))?\s*(am|pm)?", s)
    if not m:
        raise ValueError(f"cannot understand the time '{text}' (e.g. 6, 6:30 am, 18:00)")
    h, mi, ap = int(m.group(1)), int(m.group(2) or 0), m.group(3)
    if ap == "pm" and h < 12:
        h += 12
    if ap == "am" and h == 12:
        h = 0
    if not (0 <= h <= 24 and 0 <= mi < 60):
        raise ValueError(f"'{text}' is not a real time")
    return h + mi / 60


def parse_phase(text):
    s = re.sub(r"\s+", " ", (text or "").strip().lower())
    if s in PHASE_ALIASES:
        return PHASE_ALIASES[s]
    raise ValueError(f"unknown Moon phase '{text}'. Use one of: "
                     + ", ".join(p.lower() for p in PHASES))


def _day_words(spec, south, place):
    """A short description of a day spec, for prompts."""
    kind = spec["kind"]
    if kind == "event":
        name = event_name(spec["lon"], south)
        extra = {"summer solstice": f"the longest day in {place}",
                 "winter solstice": f"the shortest day in {place}"}.get(name)
        return f"the {name}" + (f" ({extra})" if extra else "")
    if kind == "date":
        return f"{spec['d']} {MONTHS[spec['m'] - 1].capitalize()}"
    if kind == "month":
        return f"a day in {MONTHS[spec['m'] - 1].capitalize()}"
    return f"a day when it is {spec['season']} in {place}"


class moonseasons_node(nodes.General, nodes.Element):
    """The widget; moonseasons.js draws it from the data-ms config."""


def visit_moonseasons_html(self, node):
    # Base64, as guessword does, so task answers aren't plain text in the page.
    payload = json.dumps(node["config"], ensure_ascii=False).encode("utf-8")
    encoded = base64.b64encode(payload).decode("ascii")
    self.body.append(
        '<div class="%s" data-ms="%s" data-activitygroup-events="check answer">'
        % (" ".join(node["classes_html"]), encoded))


def depart_moonseasons_html(self, node):
    self.body.append("</div>\n")


def visit_other(self, node):
    pass


def depart_other(self, node):
    pass


class MoonSeasonsDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True
    option_spec = {
        "title": directives.unchanged,
        "view": _choice(("all", "seasons", "moon")),
        "hemisphere": _choice(("south", "north")),
        "place": directives.unchanged_required,
        "places": directives.unchanged,
        "seasons": _choice(("meteorological", "astronomical")),
        "day": directives.unchanged_required,
        "moon": directives.unchanged_required,
        "linked": directives.flag,
        "year": directives.positive_int,
        "hide": _name_list,
        "tides": directives.flag,
        "tilt": directives.flag,
        "sky": directives.flag,
        "mystery": directives.flag,
        "theme": _choice(("light", "dark", "auto")),
        "no-reveal": directives.flag,
        "print": _choice(("view", "worksheet", "answers")),
        "class": directives.class_option,
    }

    def warn(self, msg, lineno=None):
        logger.warning("moonseasons: " + msg,
                       location=(self.env.docname, lineno or self.lineno))

    # One target (for date, season, phase, tide, sun and combo tasks).
    # Returns (spec, words for a prompt).
    def parse_target(self, kind, text, view, south, lat, place, lineno, combo=False):
        t = re.sub(r"\s+", " ", text.strip().lower())
        needs_seasons = "date and season targets need :view: all or seasons"
        needs_moon = "Moon targets need :view: all or moon"
        if kind == "tide" or (combo and t in TIDE_WORDS and t not in ("spring",)):
            if t not in TIDE_WORDS:
                raise ValueError(f"'{text}' is not a tide (use spring or neap)")
            if view == "seasons":
                raise ValueError(needs_moon)
            tide = TIDE_WORDS[t]
            return {"kind": "tide", "tide": tide}, f"{tide} tides"
        if kind == "sun" or (combo and t in OVERHEAD_WORDS):
            if t not in OVERHEAD_WORDS:
                raise ValueError(f"'{text}' is not a sun target (use overhead)")
            if view == "moon":
                raise ValueError(needs_seasons)
            if abs(lat) >= 23.44:
                raise ValueError(f"the noon Sun is never directly overhead in {place} "
                                 "(only between the tropics, 23.4° N to 23.4° S)")
            return {"kind": "overhead", "tol": 1.0}, "a day when the noon Sun is directly overhead (no shadow)"
        if kind in ("phase", "moon", "moonpic") or (combo and t in PHASE_ALIASES):
            if view == "seasons":
                raise ValueError(needs_moon)
            idx = parse_phase(t)
            name = PHASES[idx].lower()
            return {"kind": "phase", "idx": idx}, (name if idx in (0, 4) else f"a {name} Moon")
        if view == "moon":
            raise ValueError(needs_seasons)
        spec = parse_day(t, south)
        if spec is None:
            raise ValueError("'today' can't be a task")
        if kind == "season" and spec["kind"] != "season":
            raise ValueError(f"'{text}' is not a season")
        if (abs(lat) < 23.44 and spec["kind"] == "event"
                and t in ("highest sun", "highest noon sun")):
            self.warn(f"{place} is in the tropics, where the noon Sun is highest "
                      "(directly overhead) twice a year, not at the solstice. "
                      "The task uses the summer solstice; try 'sun | overhead' instead.", lineno)
        words = _day_words(spec, south, place)
        if spec["kind"] == "season":
            words = spec["season"]
        return spec, words

    def parse_task(self, parts, view, south, lat, place, lineno):
        kind = parts[0].lower()
        if kind in ("date", "day", "event", "month", "season", "phase", "moon", "tide", "sun"):
            spec, words = self.parse_target(kind, parts[1], view, south, lat, place, lineno)
            prompt = parts[2] if len(parts) > 2 else ""
            if not prompt:
                if spec["kind"] in ("phase", "tide"):
                    prompt = f"Move the Moon so it is {words}." if spec["kind"] == "phase" \
                        else f"Move the Moon to a position that gives {words}."
                elif spec["kind"] == "overhead":
                    prompt = f"Find {words} in {place}."
                elif spec["kind"] == "season":
                    prompt = f"Move the Earth to a day when it is {words} in {place}."
                else:
                    prompt = f"Move the Earth to {words}."
            return {"target": spec, "prompt": prompt}
        if kind == "moonpic":
            spec, words = self.parse_target("phase", parts[1], view, south, lat, place, lineno)
            spec["picture"] = True
            prompt = parts[2] if len(parts) > 2 else f"Move the Moon in its orbit so it looks like this from {place}:"
            return {"target": spec, "prompt": prompt}
        if kind in ("combo", "both", "all"):
            pieces = [p.strip() for p in parts[1].split("+") if p.strip()]
            if len(pieces) < 2:
                raise ValueError("a combo needs two or more targets joined by +, e.g. winter + new")
            specs, words = [], []
            for piece in pieces:
                spec, w = self.parse_target("", piece, view, south, lat, place, lineno, combo=True)
                specs.append(spec)
                words.append(w)
            prompt = parts[2] if len(parts) > 2 else \
                f"Set the model so that it is {' and '.join(words)} in {place}."
            return {"target": {"kind": "all", "parts": specs}, "prompt": prompt}
        if kind == "predict":
            return self.parse_predict(parts, view, south, lat, place, lineno)
        raise ValueError(f"unknown kind '{parts[0]}' "
                         "(use date, season, phase, tide, sun, combo, moonpic or predict)")

    # predict | question | choice | *right choice | ... | show: place=Tokyo; day=21 December
    def parse_predict(self, parts, view, south, lat, place, lineno):
        question = parts[1]
        rest = parts[2:]
        show = {}
        if rest and rest[-1].lower().startswith("show:"):
            # Read every setting first, so the order doesn't matter (a day
            # such as 'summer solstice' depends on the place's hemisphere).
            items = {}
            for item in rest[-1][5:].split(";"):
                if not item.strip():
                    continue
                key, _, value = item.partition("=")
                key, value = key.strip().lower(), value.strip()
                key = {"date": "day", "phase": "moon"}.get(key, key)
                if key not in ("place", "day", "moon", "tilt", "time"):
                    raise ValueError(f"show: unknown setting '{key}' (use place, day, moon, tilt or time)")
                items[key] = value
            if "place" in items:
                name, plat = parse_place(items["place"])
                show["place"] = {"name": name, "lat": plat}
            # Each setting must be something this model shows.
            if view == "seasons" and "moon" in items:
                raise ValueError("show: moon needs :view: all or moon")
            if view == "moon" and ("day" in items or "tilt" in items):
                raise ValueError("show: day and tilt need :view: all or seasons")
            if "tilt" in items and "tilt" not in self.options:
                self.warn("show: tilt works best with the :tilt: option, so students "
                          "can see the tilt on the slider", lineno)
            if "day" in items:
                if "place" in show:
                    plat = show["place"]["lat"]
                    target_south = plat < 0 or (plat == 0 and self.options.get("hemisphere", "south") == "south")
                else:
                    target_south = south
                spec = parse_day(items["day"], target_south)
                if spec is None:
                    raise ValueError("show: day can't be 'today'")
                show["day"] = spec
            if "moon" in items:
                show["moon"] = parse_phase(items["moon"])
            if "tilt" in items:
                try:
                    tilt = float(items["tilt"].rstrip("°").strip())
                except ValueError:
                    raise ValueError(f"show: tilt '{items['tilt']}' should be a number of degrees")
                if not 0 <= tilt <= 90:
                    raise ValueError("show: tilt must be between 0 and 90")
                show["tilt"] = tilt
            if "time" in items:
                if "sky" not in self.options:
                    raise ValueError("show: time needs the :sky: option")
                show["time"] = parse_time(items["time"])
            rest = rest[:-1]
        choices, answer = [], None
        for c in rest:
            if c.startswith("*"):
                answer = len(choices)
                c = c[1:].strip()
            if c:
                choices.append(c)
        if len(choices) < 2:
            raise ValueError("a predict task needs at least two choices")
        if answer is None:
            raise ValueError("mark the right choice with *")
        return {"target": {"kind": "predict", "choices": choices, "answer": answer, "show": show},
                "prompt": question}

    def run(self):
        title = (self.arguments[0] if self.arguments
                 else self.options.get("title", "")).strip()
        view = self.options.get("view", "all")
        hemisphere = self.options.get("hemisphere", "south")

        # ---- place
        default_place = "Melbourne" if hemisphere == "south" else "London"
        try:
            place_name, lat = parse_place(self.options.get("place", default_place))
        except ValueError as err:
            self.warn(str(err))
            place_name, lat = PLACE_LOOKUP[default_place.lower()]
        south = lat < 0 or (lat == 0 and hemisphere == "south")

        places_opt = (self.options.get("places") or "").strip()
        if places_opt.lower() == "none":
            places = []
        elif places_opt:
            try:
                places = parse_place_list(places_opt)
            except ValueError as err:
                self.warn(f":places: {err}")
                places = list(PLACES)
        else:
            places = list(PLACES)
        if places and (place_name, lat) not in places:
            places.insert(0, (place_name, lat))

        # ---- starting day and Moon
        try:
            start_day = parse_day(self.options.get("day", "today"), south)
        except ValueError as err:
            self.warn(f":day: {err}")
            start_day = None

        start_moon = None
        moon_opt = self.options.get("moon")
        if moon_opt:
            try:
                age = float(moon_opt)
                if not 0 <= age <= SYNODIC:
                    raise ValueError
                start_moon = {"age": age}
            except ValueError:
                try:
                    start_moon = {"phase": parse_phase(moon_opt)}
                except ValueError as err:
                    self.warn(f":moon: {err}")

        hide = [h.lower() for h in self.options.get("hide", [])]
        for h in hide:
            if h not in HIDEABLE:
                self.warn(f":hide: '{h}' is not one of {', '.join(HIDEABLE)}")
        hide = [h for h in hide if h in HIDEABLE]

        # ---- tasks
        # In a mystery the prompts mustn't give the place away.
        prompt_place = "the mystery place" if "mystery" in self.options else place_name
        tasks = []
        for offset, line in enumerate(self.content):
            lineno = self.content_offset + offset + 1
            text = line.strip()
            if not text or text.startswith("#") or text.startswith(".."):
                continue
            parts = [p.strip() for p in text.split("|")]
            if len(parts) < 2 or not parts[1]:
                self.warn(f"'{text}' should be: kind | target | prompt", lineno)
                continue
            try:
                task = self.parse_task(parts, view, south, lat, prompt_place, lineno)
            except ValueError as err:
                self.warn(f"{err} (in '{text}')", lineno)
                continue
            tasks.append(task)

        # ---- mystery place
        mystery = None
        if "mystery" in self.options:
            choices = list(places) if places_opt and places else [
                PLACE_LOOKUP[n.lower()] for n in MYSTERY_DEFAULT]
            if (place_name, lat) not in choices:
                choices.append((place_name, lat))
            choices.sort(key=lambda p: p[0])
            if len(choices) < 2:
                self.warn(":mystery: needs at least two places to choose from; "
                          "add more to :places: (or leave :places: out for the default list)")
            if view == "moon":
                self.warn(":mystery: with :view: moon leaves only the Moon as a clue, which shows the "
                          "hemisphere but not how far from the equator; use :view: all or seasons")
            mystery = {"choices": [{"name": n, "lat": la} for n, la in choices]}
            places = []

        config = {
            "title": title,
            "view": view,
            "place": {"name": place_name, "lat": lat},
            "south": south,
            "tides": "tides" in self.options,
            "places": [{"name": n, "lat": la} for n, la in places] if not tasks else [],
            "tilt": "tilt" in self.options,
            "sky": "sky" in self.options,
            "mystery": mystery,
            "seasons": self.options.get("seasons", "meteorological"),
            "startDay": start_day,
            "startMoon": start_moon,
            "linked": "linked" in self.options,
            "year": self.options.get("year"),
            "hide": hide,
            "theme": self.options.get("theme", "light"),
            "reveal": "no-reveal" not in self.options,
            "print": self.options.get("print", "view"),
            "tasks": tasks,
        }

        node = moonseasons_node()
        node["classes_html"] = (["ms-widget", "ms-theme-" + config["theme"]]
                                + list(self.options.get("class", [])))
        node["config"] = config

        # Shown by non-HTML builders, and in HTML until the script runs.
        fallback = nodes.container(classes=["ms-fallback"])
        fallback += nodes.paragraph(
            text=(title + ": " if title else "")
            + "an interactive model of the seasons and Moon phases "
              f"(seen from {prompt_place}). It needs JavaScript.")
        if tasks:
            blist = nodes.enumerated_list()
            for task in tasks:
                item = nodes.list_item()
                item += nodes.paragraph(text=task["prompt"])
                blist += item
            fallback += blist
        node += fallback

        self.add_name(node)
        self.state.document.settings.record_dependencies.add(__file__)
        return [node]


# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it.
_PAGE_MARKERS = ("ms-widget",)
_PAGE_ASSETS = (
    ("css", "moonseasons.css", dict()),
    ("js", "moonseasons.js", dict(defer="defer")),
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
        moonseasons_node,
        html=(visit_moonseasons_html, depart_moonseasons_html),
        latex=(visit_other, depart_other),
        text=(visit_other, depart_other),
        man=(visit_other, depart_other),
        texinfo=(visit_other, depart_other),
    )
    app.add_directive("moonseasons", MoonSeasonsDirective)

    static_path = str(STATIC_DIR)
    if static_path not in app.config.html_static_path:
        app.config.html_static_path.append(static_path)

    app.connect("html-page-context", _add_page_assets)
    return {
        "version": __version__,
        "parallel_read_safe": True,
        "parallel_write_safe": True,
    }
