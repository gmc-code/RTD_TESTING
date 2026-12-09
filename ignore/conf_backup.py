# Configuration file for the Sphinx documentation builder.
#
# For the full list of built-in configuration values, see the documentation:
# https://www.sphinx-doc.org/en/master/usage/configuration.html

import os
import sys
import sphinx_rtd_theme
from sphinx.highlighting import lexers

sys.path.insert(0, os.path.abspath('../../'))
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

# package_path = os.path.abspath('../..')
# os.environ['PYTHONPATH'] = ':'.join((package_path, os.environ.get('PYTHONPATH', '')))


# Ensure custom extension path is available
# sys.path.append(os.path.abspath("./_ext"))
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "_ext"))

from lexers.pseudocode_lexer import PseudocodeLexer
lexers['pseudocode'] = PseudocodeLexer()

from lexers.vcaapseudocode_lexer import VcaaPseudocodeLexer
lexers['vcaapseudocode'] = VcaaPseudocodeLexer()


# -- Project information -----------------------------------------------------
# https://www.sphinx-doc.org/en/master/usage/configuration.html#project-information

project = "RTD_TESTING"
copyright = "2025-2027, GMC"
author = "GMC"

# ------------------------------------------------------------

from docutils import nodes
from docutils.parsers.rst import roles

def simple_role(name, rawtext, text, lineno, inliner, options={}, content=[]):
    node = nodes.inline(rawtext, text, classes=[name])
    return [node], []


def setup(app):
    roles_to_register = [
        # Experimental / Variables
        "p", "r", "o", "pb", "rb", "ob", "iv", "dv", "cv", "ivb", "dvb", "cvb",
        # Theme / Rheme
        "theme", "rheme", "themep", "rhemep", "themeb", "rhemeb",
        # SFL Functional Roles (Bordered)
        "process", "participant", "circumstance", "conjunction", "text_connective", "part",
        # SFL Functional Roles (Filled Chips)
        "processb", "participantb", "circumstanceb", "conjunctionb", "text_connectiveb", "partb",
        # SFL Functional Roles (Plain Text)
        "processp", "participantp", "circumstancep", "conjunctionp", "text_connectivep", "partp",

        # SFL Nominal Group Roles (Outlined)
        "premodifier", "pointer", "numerative", "describer", "classifier", "thing", "qualifier","postmodifier",
        # SFL Nominal Group Roles (Filled Chips)
        "premodifierb", "pointerb", "numerativeb", "describerb", "classifierb", "thingb", "qualifierb","postmodifierb",
        # SFL Nominal Group Roles (Plain Text)
        "premodifierp", "pointerp", "numerativep", "describerp", "classifierp", "thingp", "qualifierp","postmodifierp",

        # Clause Structure Roles (Bordered)
        "independent", "dependent", "embedded", "relative", "projected",
        # Clause Structure Roles (Filled Chips)
        "independentb", "dependentb", "embeddedb", "relativeb", "projectedb",
        # Clause Structure Roles (Plain Text)
        "independentp", "dependentp", "embeddedp", "relativep", "projectedp",
        # Formatting / Utility
        "rubricsmall"
    ]

    for rolename in roles_to_register:
        app.add_role(rolename, simple_role)

# ------------------------------------------------------------


# -- General configuration ---------------------------------------------------
# Add any Sphinx extension module names here, as strings. They can be
# extensions coming with Sphinx (named 'sphinx.ext.*') or your custom
# ones.
extensions = [
    "sphinx_copybutton",
    "sphinx.ext.todo",
    "sphinx.ext.autodoc",
    "sphinx_togglebutton",
    "sphinx_design",
    "speak_role",
    "mcqgroup.mcqgroup",  # custom directive
    "clozegroup.clozegroup",  # custom directive
    "quizgroup",  # custom directive
    "multichoice.multichoice",  # custom directive
    "cloze.cloze",  # custom directive
    "gapfill.gapfill",  # custom directive
    "classifying.classifying",  # custom directive
    "fillin.fillin",  # custom directive
    "ordering.ordering",  # custom directive
    "wordordering.wordordering",  # custom directive
    "textselect.textselect",  # custom directive
    "wordjumble.wordjumble",  # custom directive
    "labels.labels",  # custom directive
    "structuredquestion.structuredquestion",  # custom directive
    "flashquiz.flashquiz",  # custom directive
    "wordsearch.wordsearch",  # custom directive
    "guessword.guessword",  # custom directive
    "crossword.crossword",  # custom directive
    "flashcards.flashcards",  # custom directive
    "imagesequence.imagesequence",  # custom directive
    "foodweb.foodweb",  # custom directive
    "graphing.graphing",  # custom directive
    "activitygroup.activitygroup",  # custom directive
    "flowchart.flowchart",  # custom directive
    "lever.lever",  # custom directive
    "circuit.circuit",  # custom directive
    "gifscene.gifscene",  # custom directive
    "particles.particles",  # custom directive
    "chemchange.chemchange",  # custom directive
    "periodictable.periodictable",  # custom directive
    "dichotomouskey.dichotomouskey",  # custom directive
 ]

# "sphinx.ext.doctest",
#     "sphinx.ext.napoleon",


# for copybutton to allow use of :class: no-copybutton  in code blocks
# copybutton_selector = "div:not(.no-copybutton) > div.highlight > pre"

copybutton_exclude = ".no-copybutton"

# copybutton_exclude = ".highlight.no-copybutton, .highlight-python.no-copybutton, .no-copybutton"
# Only add copy buttons to code blocks that are NOT inside Parsons puzzles
copybutton_selector = "div.highlight pre:not(.no-copybutton)"


# Add any paths that contain templates here, relative to this directory.
templates_path = ["_templates"]

# List of patterns, relative to source directory, that match files and
# directories to ignore when looking for source files.
# This pattern also affects html_static_path and html_extra_path.
exclude_patterns = ["_build", "Thumbs.db", ".DS_Store"]

# The suffix of source filenames.
source_suffix = ".rst"

# The encoding of source files.
# source_encoding = 'utf-8-sig'

# The master toctree document.
master_doc = "index"

# if using To Dos and want them to showup
todo_include_todos = True

# default python Pygments (syntax highlighting) style to use.
# for other styles see https://pygments.org/docs/lexers/#lexers-for-python-and-related-languages
pygments_style = "sphinx"

# -- Options for HTML output -------------------------------------------------
# see https://www.sphinx-doc.org/en/master/usage/configuration.html#options-for-html-output

# The theme to use for HTML and HTML Help pages.
# See the documentation for a list of builtin themes.
html_theme = "sphinx_rtd_theme"

# The name for this set of Sphinx documents.  If None, it defaults to
# "<project> v<release> documentation".
# html_title = None
html_title = "RTD_TESTING_GMC"

# Add any paths that contain custom static files (such as style sheets) here,
# relative to this directory. They are copied after the builtin static files,
# so a file named "default.css" will overwrite the builtin "default.css".
# Only mount your root global static paths. The extensions handle mounting their own folders cleanly.

html_static_path = ["_static"]

# ,'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css']

# Use custom css  html_css_files = ["custom.css"]
html_css_files = [
    "css/custom.css",
    "css/sfg.css",
]

# Custom JS
html_js_files = []

# for rtd


# , "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css"]


# If true, add an index to the HTML documents. Default is True.
html_use_index = False

# If true, generate domain-specific indices in addition to the general index. For e.g. the Python domain, this is the global module index. Default is True.
# This value can be a bool or a list of index names that should be generated. To find out the index name for a specific index, look at the HTML file name. For example, the Python module index has the name 'py-modindex'.
html_domain_indices = False

# -- sphinx-rtd-theme Theme Options ------------------------------------------
# See: https://sphinx-rtd-theme.readthedocs.io/en/latest/configuring.html
html_theme_options = {
    "logo_only": False,  # False so text is shown
    "prev_next_buttons_location": "both",  # Can be bottom, top, both , or None
    "style_external_links": True,  # True to Add an icon next to external links
    # 'style_nav_header_background': 'blue',
    "style_nav_header_background": "linear-gradient(to right, blueviolet 15%, limegreen 50%, royalblue 80%)",
    # Toc options
    "collapse_navigation": True,  # False so nav entries have the [+] icons
    "sticky_navigation": False,  # False so the nav does not scroll
    "navigation_depth": 2,  # -1 for no limit
    "includehidden": False,  # displays toctree that are hidden
    "titles_only": False,  # False so page subheadings are in the nav.
}

# -- RTDs logos -------------------------------------------------
html_favicon = "_static/favicon.ico"
html_logo = "_static/logo_navyblue.png"

# ------------latex----------------
