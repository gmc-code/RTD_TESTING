# Sphinx configuration for the RTD_TESTING docs.
# All settings: https://www.sphinx-doc.org/en/master/usage/configuration.html

import os
import sys

from docutils import nodes
from sphinx.highlighting import lexers

# -- Paths -------------------------------------------------------------------
# Sphinx runs this file from the docs folder; building the paths from
# __file__ means they work wherever sphinx-build is started from.
DOCS_DIR = os.path.dirname(os.path.abspath(__file__))

sys.path.insert(0, DOCS_DIR)                        # for docs/lexers
sys.path.append(os.path.join(DOCS_DIR, "_ext"))     # for the custom extensions

# -- Pseudocode syntax highlighting ------------------------------------------
from lexers.pseudocode_lexer import PseudocodeLexer
from lexers.vcaapseudocode_lexer import VcaaPseudocodeLexer

lexers["pseudocode"] = PseudocodeLexer()
lexers["vcaapseudocode"] = VcaaPseudocodeLexer()

# -- Project information -----------------------------------------------------
project = "RTD_TESTING"
copyright = "2025-2027, GMC"
author = "GMC"

# -- Extensions --------------------------------------------------------------
extensions = [
    # Sphinx and third-party (listed in requirements.txt)
    "sphinx.ext.todo",
    "sphinx.ext.autodoc",
    "sphinx_copybutton",
    "sphinx_togglebutton",
    "sphinx_design",

    # Custom extensions in docs/_ext
    "speak_role",
    "mcqgroup",
    "clozegroup",
    "quizgroup",
    "multichoice",
    "cloze",
    "gapfill",
    "classifying",
    "fillin",
    "ordering",
    "wordordering",
    "textselect",
    "wordjumble",
    "labels",
    "structuredquestion",
    "flashquiz",
    "wordsearch",
    "guessword",
    "crossword",
    "flashcards",
    "imagesequence",
    "foodweb",
    "graphing",
    "activitygroup",
    "flowchart",
    "lever",
    "circuit",
    "gifscene",
    "particles",
    "chemchange",
    "periodictable",
    "dichotomouskey",
    "tracetable",
    "timeline",
    "moonseasons",
    "balanceeq",
    "forces",
    "energy",
    "rockcycle",
    "tectonics",
    "thermal",
    "microscope",
    "bodysystems",
    # added for the Year 10 course: live coding, saved checklists,
    # colour contrast and animation timing
    "codeplayground",
    "checklist",
    "contrastchecker",
    "framelab",
    "litag",
    "layoutlab",
]

# -- General -----------------------------------------------------------------
templates_path = ["_templates"]
exclude_patterns = ["_build", "Thumbs.db", ".DS_Store"]
root_doc = "index"
todo_include_todos = True     # show .. todo:: boxes on the pages
pygments_style = "sphinx"     # code highlighting colours

# sphinx-copybutton: no copy button on code blocks given :class: no-copybutton
# (e.g. inside Parsons puzzles).
copybutton_selector = "div.highlight pre:not(.no-copybutton)"
copybutton_exclude = ".no-copybutton"

# -- HTML output -------------------------------------------------------------
html_theme = "sphinx_rtd_theme"
html_title = "RTD_TESTING_GMC"
html_favicon = "_static/favicon.ico"
html_logo = "_static/logo_navyblue.png"

# Only the docs' own _static folder goes here; each custom extension adds its
# own _static folder itself.
html_static_path = ["_static"]
html_css_files = [
    "css/custom.css",
    "css/sfg.css",
]

html_use_index = False        # no genindex page
html_domain_indices = False   # no Python module index page

# sphinx-rtd-theme options:
# https://sphinx-rtd-theme.readthedocs.io/en/stable/configuring.html
html_theme_options = {
    "logo_only": False,                    # show the project name beside the logo
    "prev_next_buttons_location": "both",  # Previous/Next buttons top and bottom
    "style_external_links": True,          # icon after external links
    "style_nav_header_background":
        "linear-gradient(to right, blueviolet 15%, limegreen 50%, royalblue 80%)",
    # Sidebar navigation
    "collapse_navigation": True,   # expand only the current page's section
    "sticky_navigation": False,    # sidebar scrolls with the page
    "navigation_depth": 2,         # levels shown in the sidebar (-1 = all)
    "includehidden": False,        # leave out :hidden: toctrees
    "titles_only": False,          # include page subheadings in the sidebar
}


# -- Inline styling roles ----------------------------------------------------
# Each role wraps its text in <span class="ROLENAME">; the look comes from
# _static/css/custom.css and sfg.css. Example: :process:`runs`
STYLING_ROLES = [
    # Experimental variables
    "p", "r", "o", "pb", "rb", "ob",
    "iv", "dv", "cv", "ivb", "dvb", "cvb",
    # Theme / Rheme
    "theme", "rheme", "themep", "rhemep", "themeb", "rhemeb",
    # SFL functional roles: bordered, filled chips (b), plain text (p)
    "process", "participant", "circumstance", "conjunction", "text_connective", "part",
    "processb", "participantb", "circumstanceb", "conjunctionb", "text_connectiveb", "partb",
    "processp", "participantp", "circumstancep", "conjunctionp", "text_connectivep", "partp",
    # SFL nominal group roles: outlined, filled chips (b), plain text (p)
    "premodifier", "pointer", "numerative", "describer",
    "classifier", "thing", "qualifier", "postmodifier",
    "premodifierb", "pointerb", "numerativeb", "describerb",
    "classifierb", "thingb", "qualifierb", "postmodifierb",
    "premodifierp", "pointerp", "numerativep", "describerp",
    "classifierp", "thingp", "qualifierp", "postmodifierp",
    # Clause structure roles: bordered, filled chips (b), plain text (p)
    "independent", "dependent", "embedded", "relative", "projected",
    "independentb", "dependentb", "embeddedb", "relativeb", "projectedb",
    "independentp", "dependentp", "embeddedp", "relativep", "projectedp",
    # Formatting / utility
    "rubricsmall",
]


def styling_role(name, rawtext, text, lineno, inliner, options=None, content=None):
    """Wrap the text in a span whose class is the role's name."""
    node = nodes.inline(rawtext, text, classes=[name])
    return [node], []


def setup(app):
    for role_name in STYLING_ROLES:
        app.add_role(role_name, styling_role)