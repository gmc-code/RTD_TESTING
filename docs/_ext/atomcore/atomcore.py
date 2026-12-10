"""atomcore - the shared atom and particle drawing for the particles and
chemchange extensions.

It has no directive of its own.  particles.py, chemchange.py and
balanceeq.py load it in their own setup() with
``app.setup_extension('atomcore.atomcore')``, so it does not need to be
listed in conf.py, and each extension works without the others.  Sphinx
loads it only once, however many extensions ask for it.

An extension whose blocks are not marked particles-block or cc-block tells
atomcore its own marker with add_page_marker() (balanceeq uses
'beq-block'), so atomcore.js is loaded on its pages too.

  _static/atomcore.js  elements, particles, shapes, layouts and atom drawing
                       for the browser (shared as window.AtomCore)
  species.py           the particles both extensions know, and reading a
                       count and formula such as "6 H2" from directive content
"""

from pathlib import Path

# loaded before the default priority (500), so it is always ready before
# particles.js and chemchange-common.js
JS_PRIORITY = 400

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ['particles-block', 'cc-block']
_PAGE_ASSETS = (
    ("js", 'atomcore.js', dict(priority=JS_PRIORITY)),
)


def add_page_marker(marker):
    """Load atomcore.js on pages whose HTML contains ``marker`` too."""
    if marker not in _PAGE_MARKERS:
        _PAGE_MARKERS.append(marker)


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def setup(app):
    static_path = Path(__file__).parent / '_static'
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))
    app.connect("html-page-context", _add_page_assets)
    return {
        'version': '1.0',
        'parallel_read_safe': True,
        'parallel_write_safe': True,
    }
