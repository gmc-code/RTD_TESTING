"""labels - the label-diagram Sphinx directive for labelling a picture.

Students drag labels from a word bank onto boxes on the picture, or tap a
label and then tap a box, then press Check. The diagram shrinks to fit narrow
screens.

    .. label-diagram::
       :image: path/to/image.jpg
       :width: 560
       :height: 500

       * - label: target_label_text
         - pos: x1,y1,x2,y2
         - align: left

Options:
    :image:      the picture (required), relative to the page
    :width:      width of the diagram in pixels (default 560)
    :height:     height of the diagram in pixels (default 500)
    :font-size:  size of the labels, e.g. 14px or 1.2rem (default 0.95rem)

Info page with examples: docs/info/labels.rst
Browser files: _static/labels.js and _static/labels.css, added only to pages
that use this directive.
"""

import hashlib
import html
import shutil
from pathlib import Path
from urllib.parse import quote
from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

# Sphinx's own logger, so warnings show the page and line and count under -W.
logger = logging.getLogger(__name__)

class label_node(nodes.General, nodes.Element):
    pass

def skip_node(self, node):
    """Leave this interactive block out of non-HTML builds (PDF, text)."""
    raise nodes.SkipNode


def visit_label_html(self, node):
    self.body.append('<div class="label-interactive-block">')

def depart_label_html(self, node):
    self.body.append('</div>')


class LabelDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        'image': directives.unchanged,
        'width': directives.positive_int,
        'height': directives.positive_int,
        'font-size': directives.unchanged,  # Accepts values like "0.85rem", "14px", "1.2rem"
    }

    def run(self):
        env = self.env

        # Pictures to copy into _images, kept per page:
        #   {docname: {source path: output file name}}
        # so they can be purged when a page changes and merged after a
        # parallel (-j) build.
        if not hasattr(env, "label_images"):
            env.label_images = {}
        page_images = env.label_images.setdefault(env.docname, {})

        # A number unique to this diagram on this page, so two diagrams on the
        # same page never share element ids (labels.js drags labels by id).
        block_id = env.new_serialno("label-diagram")

        img_rel = self.options.get('image', '')
        if not img_rel and self.arguments:
            arg = self.arguments[0].strip()
            if not arg.startswith(':') and not arg.startswith('*'):
                img_rel = arg

        rel_img_path = ""
        if img_rel:
            _, img_full_path = env.relfn2path(img_rel, env.docname)
            img_path_obj = Path(img_full_path)

            if img_path_obj.exists():
                # Add a short hash of the picture's folder to its name, so two
                # pictures with the same name in different folders don't
                # overwrite each other in _images.
                try:
                    rel_src = img_path_obj.resolve().relative_to(Path(env.srcdir).resolve())
                except ValueError:
                    rel_src = img_path_obj.resolve()
                digest = hashlib.md5(rel_src.parent.as_posix().encode("utf-8")).hexdigest()[:8]
                image_filename = f"{img_path_obj.stem}-{digest}{img_path_obj.suffix}"
                page_images[str(img_path_obj)] = image_filename

                doc_path = Path(env.docname)
                depth = len(doc_path.parents) - 1 if str(
                    doc_path.parent) != '.' else 0
                rel_prefix = "../" * depth if depth > 0 else ""
                rel_img_path = f"{rel_prefix}_images/{image_filename}"
            else:
                rel_img_path = Path(img_rel).as_posix()

        width = self.options.get('width', 560)
        height = self.options.get('height', 500)

        # Default font size if none specified in RST
        font_size = self.options.get('font-size', '0.95rem')

        labels_data = []
        for line in self.content:
            line_str = line.strip()
            if not line_str:
                continue

            cleaned_line = line_str.lstrip('*- ').strip()

            if 'label:' in cleaned_line:
                lbl = cleaned_line.split('label:', 1)[1].strip()
                labels_data.append({
                    'label': lbl,
                    'pos': [0, 0, 0, 0],
                    'align': 'left'
                })
            elif 'pos:' in cleaned_line and labels_data:
                coords_str = cleaned_line.split('pos:', 1)[1].strip()
                coords = [
                    int(c.strip()) for c in coords_str.split(',')
                    if c.strip().lstrip('-').isdigit()
                ]
                if len(coords) >= 4:
                    labels_data[-1]['pos'] = coords[:4]
            elif 'align:' in cleaned_line and labels_data:
                align_str = cleaned_line.split('align:', 1)[1].strip()
                labels_data[-1]['align'] = align_str

        if not labels_data:
            logger.warning(
                "[label-diagram] No labels found in the directive's content.",
                location=(env.docname, self.lineno))

        labels = [d['label'] for d in labels_data]

        # Pass the font size as a CSS variable on the main container
        font_size_attr = html.escape(str(font_size), quote=True)
        html_out = f'<div class="label-activity-container" style="--label-font-size: {font_size_attr};">'

        # Sort labels A to Z
        sorted_labels = sorted(labels, key=lambda s: s.lower())

        # Determine line count variant class based on total number/length of labels
        num_items = len(sorted_labels)
        if num_items <= 6:
            line_class = "lines-1"
        elif num_items <= 12:
            line_class = "lines-2"
        elif num_items <= 16:
            line_class = "lines-3"
        else:
            line_class = "lines-4"

        # Word Bank Tray with dynamic line variant class
        html_out += f'<div class="label-wordbank-tray {line_class}" data-role="bank">'
        for idx, label in enumerate(sorted_labels):
            clean_label = html.escape(label)
            html_out += f'<div class="label-draggable" draggable="true" id="drag-{block_id}-{idx}" data-word="{clean_label}">{clean_label}</div>'
        html_out += '</div>'

        # Canvas
        canvas_style = f"position: relative; width: {width}px; height: {height}px; background-size: cover; background-position: center; background-repeat: no-repeat;"
        if rel_img_path:
            safe_url = html.escape(quote(rel_img_path, safe="/:.-_~"), quote=True)
            canvas_style += f" background-image: url('{safe_url}');"

        html_out += f'<div class="label-diagram-canvas" style="{canvas_style}">'

        # Drop Zones
        for idx, item in enumerate(labels_data):
            x1, y1, x2, y2 = item['pos']
            correct_word = html.escape(item['label'])
            align_val = html.escape(item['align'])
            letter_prefix = chr(
                65 + (idx % 26)
            ) if idx < 26 else f"{chr(65 + (idx // 26) - 1)}{chr(65 + (idx % 26))}"

            w = max(abs(x2 - x1), 40)
            h = max(abs(y2 - y1), 20)

            # Alignment anchors
            right_pos = width - x2
            x_center = (x1 + x2) // 2  # True horizontal midpoint

            style = (f"position: absolute; "
                     f"top: {y1}px; "
                     f"height: {h}px; "
                     f"--left-pos: {x1}px; "
                     f"--right-pos: {right_pos}px; "
                     f"--center-pos: {x_center}px; "
                     f"--min-w: {w}px;")

            html_out += (f'<div class="label-dropzone" style="{style}" '
                         f'data-correct="{correct_word}" '
                         f'data-prefix="{letter_prefix}." '
                         f'data-align="{align_val}"></div>')
        html_out += '</div>'

        # Controls
        html_out += '''
        <div class="label-controls">
            <button class="label-btn label-btn-check" type="button">Check</button>
            <button class="label-btn label-btn-reference" type="button">A,B,C Mode</button>
            <button class="label-btn label-btn-answers" type="button">Show Answers</button>
            <button class="label-btn label-btn-reset" type="button">Reset</button>
            <span class="label-score-display"></span>
        </div>
        </div>
        '''

        node = label_node()
        node += nodes.raw("", html_out, format="html")
        return [node]

def copy_label_images(app, exception):
    """Copy the diagrams' pictures into the build's _images folder."""
    if exception or app.builder.format != "html":
        return

    env = app.builder.env
    label_images = getattr(env, "label_images", None)
    if not label_images:
        return

    images_dir = Path(app.builder.outdir) / "_images"
    images_dir.mkdir(parents=True, exist_ok=True)

    for page_images in label_images.values():
        for src, name in page_images.items():
            src = Path(src)
            if not src.exists():
                logger.warning(f"[label-diagram] Picture not found: {src}")
                continue
            shutil.copy2(src, images_dir / name)


def purge_label_images(app, env, docname):
    """Forget a page's pictures when the page is re-read or removed."""
    if hasattr(env, "label_images"):
        env.label_images.pop(docname, None)


def merge_label_images(app, env, docnames, other):
    """Bring pictures found by parallel (-j) worker processes into the main env."""
    if not hasattr(env, "label_images"):
        env.label_images = {}
    env.label_images.update(getattr(other, "label_images", {}))


# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('label-activity-container',)
_PAGE_ASSETS = (
    ("js", "labels.js", dict()),
    ("css", "labels.css", dict()),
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
    app.add_node(label_node, html=(visit_label_html, depart_label_html), latex=(skip_node, None), text=(skip_node, None))
    app.add_directive("label-diagram", LabelDirective)
    app.connect("build-finished", copy_label_images)
    app.connect("env-purge-doc", purge_label_images)
    app.connect("env-merge-info", merge_label_images)

    static_path = Path(__file__).parent / "_static"
    if static_path.exists():
        if str(static_path) not in app.config.html_static_path:
            app.config.html_static_path.append(str(static_path))

    app.connect("html-page-context", _add_page_assets)

    return {
        "version": "8.2",
        # Bumped because env.label_images changed shape (now kept per page);
        # this makes Sphinx start a fresh environment instead of reusing an
        # old saved one.
        "env_version": 2,
        "parallel_read_safe": True,
        "parallel_write_safe": True
    }