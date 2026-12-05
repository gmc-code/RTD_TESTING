"""dichotomouskey - a Sphinx directive for dichotomous (identification) keys.

    .. dichotomouskey:: Identify the rock
       :mode: step

       1. Does the rock fizz when dilute acid is dropped on it?
          Yes: 2
          No: 3
       2. Can sugary crystals be seen?
          Yes: Marble (metamorphic rock)
          No: Limestone (sedimentary rock)
       3. ...

       specimen: Specimen B
          answer: Gneiss
          image: rocks/specimen_b.jpg
          Acid test: No fizz
          Crystals: Light and dark bands

Each numbered step has two branches, "label: target".  The target is
another step number or a result (a name, with an optional note in
brackets).  Labels other than Yes and No make a couplet key, e.g.
"Has six legs: Insect"; the question line can then be left empty.

``specimen:`` blocks (optional, any number) give things to identify, with
observations, a picture and the right answer, so the key can be checked.

Specimen pictures:
    :specimen-images: rocks/specimens/{name}.jpg
        a picture for each specimen from its answer ({name}), for specimens
        without their own ``image:`` line. A name with no picture is shown
        without one. A * in the file name matches anything, so
        images/vertebrates/{name} - *.webp finds "Mammal - Red Kangaroo.webp".
    :specimens: Basalt, Granite, Pumice
        quick specimens: Specimen A, B, ... (in a mixed-up order), each with
        just its picture from :specimen-images:.
    Specimen pictures are copied into the build under neutral names
    (dkey-<code>.webp), so a picture's address does not give the answer away.

Modes:
    step      one question at a time, with the path so far (the default)
    tree      the whole key as a branching diagram; click a branch to follow it
    numbered  the classic printed key (1a / 1b ... go to 2)
    complete  the tree with blank boxes; drag the questions and results in

The page is drawn in the browser by _static/dichotomouskey.js; this module
checks the key and passes it to the page as JSON.  Pictures (``image:`` and
``:images:``) are added as hidden image nodes, so Sphinx copies them into
the build, and the script uses their addresses.
"""

import glob
import hashlib
import html
import json
import posixpath
import shutil
import re
import zlib
from pathlib import Path

from docutils import nodes
from docutils.parsers.rst import directives
from sphinx.util import logging
from sphinx.util.docutils import SphinxDirective

logger = logging.getLogger(__name__)

MODES = ('step', 'tree', 'numbered', 'complete')
STEP_RE = re.compile(r'^(\d+)\s*[.)]\s*(.*)$')
SPECIMEN_RE = re.compile(r'^specimen\s*:\s*(.*)$', re.I)
ARROW_RE = re.compile(r'\s*(?:→|->|=>)\s*')
NOTE_RE = re.compile(r'^(.*?)\s*\((.*)\)\s*$')


class dkey_node(nodes.General, nodes.Element):
    pass


def visit_dkey_html(self, node):
    payload = html.escape(json.dumps(node['config'], ensure_ascii=False), quote=True)
    self.body.append(
        f'<div class="dkey-block" data-activitygroup-events="check answer" '
        f'data-config="{payload}">'
        '<noscript>This identification key needs JavaScript.</noscript>'
        '<div class="dkey-images" hidden>')


def depart_dkey_html(self, node):
    # specimen pictures, copied under neutral names (see copy_specimen_pictures)
    imgpath = getattr(self.builder, 'imgpath', '_images')
    for name in node.get('hidden_images', []):
        src = html.escape(posixpath.join(imgpath, name), quote=True)
        self.body.append(f'<img class="dkey-img" src="{src}" alt="">')
    self.body.append('</div></div>\n')


def skip_node(self, node):
    raise nodes.SkipNode


def choice(values):
    def convert(argument):
        return directives.choice((argument or '').strip().lower(), values)
    return convert


def split_branch(text):
    """'Yes: 2', 'Has wings -> Insect' -> (label, target)."""
    parts = ARROW_RE.split(text, maxsplit=1)
    if len(parts) == 2:
        return parts[0].strip(), parts[1].strip()
    if ':' in text:
        label, target = text.rsplit(':', 1)
        return label.strip(), target.strip()
    return None


def split_result(text):
    """'Marble (metamorphic rock)' or 'Marble | metamorphic rock' -> (name, note)."""
    if '|' in text:
        name, note = text.split('|', 1)
        return name.strip(), note.strip()
    m = NOTE_RE.match(text)
    if m and m.group(1):
        return m.group(1).strip(), m.group(2).strip()
    return text.strip(), ''


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') or 'result'


class DichotomousKeyDirective(SphinxDirective):
    has_content = True
    required_arguments = 0
    optional_arguments = 1
    final_argument_whitespace = True

    option_spec = {
        'title': directives.unchanged,
        'mode': choice(MODES),
        'layout': choice(('down', 'across')),
        'images': directives.unchanged,
        'specimen-images': directives.unchanged,
        'specimens': directives.unchanged,
        'blank': choice(('questions', 'results', 'both')),
        'distractors': directives.unchanged,
        'start': directives.positive_int,
        'no-solution': directives.flag,
        'no-png': directives.flag,
        'no-print': directives.flag,
    }

    def _warn(self, message, *args, line=None):
        location = (self.env.docname, line) if line else self.get_location()
        logger.warning('dichotomouskey: ' + message, *args, location=location)

    # ----------------------------------------------------------- parsing
    def _parse(self):
        steps, order, specimens = {}, [], []
        current = None          # the step or specimen being filled
        for offset, raw in enumerate(self.content):
            line_no = self.content_offset + offset + 1
            if not raw.strip():
                continue
            indented = raw[:1] in (' ', '\t')
            text = raw.strip()
            if not indented:
                m = STEP_RE.match(text)
                s = SPECIMEN_RE.match(text)
                if m:
                    number = int(m.group(1))
                    if number in steps:
                        self._warn('step %d is written twice - the second one is ignored.',
                                   number, line=line_no)
                        current = None
                        continue
                    current = {'kind': 'step', 'n': number, 'q': m.group(2).strip(),
                               'branches': [], 'line': line_no}
                    steps[number] = current
                    order.append(number)
                elif s:
                    current = {'kind': 'specimen', 'name': s.group(1).strip() or
                               'Specimen %d' % (len(specimens) + 1), 'answer': '',
                               'image': '', 'obs': [], 'line': line_no}
                    specimens.append(current)
                else:
                    self._warn('"%s" is not a step ("1. Question?") or "specimen: Name" '
                               '- ignored.', text, line=line_no)
                    current = None
                continue
            if current is None:
                self._warn('"%s" is not under a step or specimen - ignored.', text, line=line_no)
                continue
            if current['kind'] == 'step':
                parts = split_branch(text)
                if not parts or not parts[0] or not parts[1]:
                    if not current['branches'] and not parts:
                        # a question written on the line under its number
                        current['q'] = (current['q'] + ' ' + text).strip()
                    else:
                        self._warn('"%s" should be "label: target", e.g. "Yes: 2" - ignored.',
                                   text, line=line_no)
                    continue
                current['branches'].append({'label': parts[0], 'target': parts[1],
                                            'line': line_no})
            else:
                if ':' in text:
                    key, value = text.split(':', 1)
                    key, value = key.strip(), value.strip()
                else:
                    key, value = text, ''
                if key.lower() == 'answer':
                    current['answer'] = value
                elif key.lower() == 'image':
                    current['image'] = value
                else:
                    current['obs'].append([key, value])
        return steps, order, specimens

    # ----------------------------------------------------------- pictures
    def _fill(self, pattern, name):
        """The picture path for a name from a {name} pattern.

        Spaces in the name become underscores unless the pattern has a *.
        A * in the file name matches anything, so {name} - *.webp finds
        "Mammal - Red Kangaroo.webp"; the first match (A to Z) is used, and
        the pattern itself is returned when nothing matches.
        """
        if '*' not in pattern:
            return pattern.replace('{name}', name.replace(' ', '_'))
        uri = pattern.replace('{name}', name)
        _rel, abspath = self.env.relfn2path(pattern.replace('{name}', glob.escape(name)),
                                            self.env.docname)
        matches = sorted(m for m in glob.glob(abspath) if Path(m).is_file())
        if not matches:
            return uri
        return posixpath.join(posixpath.dirname(uri), Path(matches[0]).name)

    def _image(self, uri, alt, images, line=None, quiet=False):
        """Index of a picture in the hidden image list, or None if missing.

        quiet: the picture came from a {name} pattern, so a name without a
        picture is allowed (it is shown without one) and only noted in the log.
        """
        if not uri:
            return None
        _rel, abspath = self.env.relfn2path(uri, self.env.docname)
        if not Path(abspath).exists():
            if quiet:
                logger.info('dichotomouskey: no picture %s - shown without one.', uri,
                            location=self.get_location())
            else:
                self._warn('picture "%s" was not found - not shown.', uri, line=line)
            return None
        image = nodes.image(uri=uri, alt=alt, classes=['dkey-img'])
        image.source, image.line = self.get_source_info()
        images.append(image)
        return len(images) - 1

    # ----------------------------------------------------------- run
    def run(self):
        steps, order, specimens = self._parse()
        if not steps:
            self._warn('the key has no steps.')
            return []

        # results, in the order they first appear
        results, result_ids = {}, {}

        def result_id(text):
            name, note = split_result(text)
            key = name.lower()
            if key not in result_ids:
                rid = slug(name)
                while rid in results:
                    rid += '-x'
                result_ids[key] = rid
                results[rid] = {'name': name, 'note': note, 'img': None}
            elif note and not results[result_ids[key]]['note']:
                results[result_ids[key]]['note'] = note
            return result_ids[key]

        out_steps = {}
        for n in order:
            step = steps[n]
            if len(step['branches']) < 2:
                self._warn('step %d needs two branches ("Yes: ..." and "No: ...").', n,
                           line=step['line'])
            elif len(step['branches']) > 2:
                self._warn('step %d has %d branches; a dichotomous key has two at each step.',
                           n, len(step['branches']), line=step['line'])
            branches = []
            for b in step['branches']:
                target = b['target']
                if re.fullmatch(r'\d+', target):
                    to = int(target)
                    if to not in steps:
                        self._warn('step %d goes to step %d, which is not in the key.',
                                   n, to, line=b['line'])
                        continue
                    if to == n:
                        self._warn('step %d goes to itself - ignored.', n, line=b['line'])
                        continue
                    branches.append({'label': b['label'], 'step': str(to)})
                else:
                    branches.append({'label': b['label'], 'result': result_id(target)})
            if not step['q'] and all(b['label'].lower() in ('yes', 'no') for b in branches):
                self._warn('step %d has Yes and No branches but no question.', n,
                           line=step['line'])
            out_steps[str(n)] = {'q': step['q'], 'branches': branches}

        start = self.options.get('start', order[0])
        if start not in steps:
            self._warn(':start: %d is not a step - step %d is used.', start, order[0])
            start = order[0]

        # every step reachable once, no loops
        seen, stack, cycle = set(), [(str(start), ())], False
        while stack:
            sid, path = stack.pop()
            if sid in path:
                cycle = True
                continue
            if sid in seen:
                self._warn('step %s can be reached in two ways; a key should be a tree, '
                           'so the tree picture repeats it.', sid)
                continue
            seen.add(sid)
            for b in out_steps[sid]['branches']:
                if 'step' in b:
                    stack.append((b['step'], path + (sid,)))
        if cycle:
            self._warn('the key goes round in a loop - check the step numbers.')
            return []
        for n in order:
            if str(n) not in seen:
                self._warn('step %d cannot be reached from step %s.', n, start,
                           line=steps[n]['line'])

        images = []
        pattern = self.options.get('images', '').strip()
        if pattern:
            if '{name}' not in pattern:
                self._warn(':images: needs {name} in it, e.g. :images: rocks/{name}.jpg')
            else:
                for rid, r in results.items():
                    uri = self._fill(pattern, r['name'])
                    r['img'] = self._image(uri, r['name'], images, quiet=True)

        # :specimens: Basalt, Granite, ... adds quick specimens (a picture, no
        # observations), named Specimen A, B, ... in an order mixed up the same
        # way every build, so the letters do not follow the order of the key.
        quick = [n.strip() for n in self.options.get('specimens', '').split(',') if n.strip()]
        if quick:
            shuffle = sorted(quick, key=lambda n: zlib.crc32(
                (self.env.docname + str(self.lineno) + n).encode('utf-8')))
            letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
            used = len(specimens)
            for i, name in enumerate(shuffle):
                label = letters[used + i] if used + i < len(letters) else str(used + i + 1)
                specimens.append({'kind': 'specimen', 'name': 'Specimen ' + label,
                                  'answer': name, 'image': '', 'obs': [],
                                  'line': self.lineno})

        spec_pattern = self.options.get('specimen-images', '').strip()
        if quick and not spec_pattern:
            self._warn(':specimens: gives specimens with no observations; add '
                       ':specimen-images: so each one has a picture.')
        if spec_pattern and '{name}' not in spec_pattern:
            self._warn(':specimen-images: needs {name} in it, e.g. '
                       ':specimen-images: rocks/specimens/{name}.jpg')
            spec_pattern = ''

        hidden = []          # (neutral file name, absolute path) of specimen pictures
        out_specimens = []
        for sp in specimens:
            answer = None
            answer_name = split_result(sp['answer'])[0] if sp['answer'] else ''
            if sp['answer']:
                key = answer_name.lower()
                if key in result_ids:
                    answer = result_ids[key]
                    answer_name = results[answer]['name']
                else:
                    self._warn('%s: the answer "%s" is not a result of the key.',
                               sp['name'], sp['answer'], line=sp['line'])
            uri, quiet = sp['image'], False
            if not uri and spec_pattern and answer_name:
                uri, quiet = self._fill(spec_pattern, answer_name), True
            img = None
            if uri:
                _rel, abspath = self.env.relfn2path(uri, self.env.docname)
                if Path(abspath).exists():
                    # a neutral file name, so the picture's address does not give
                    # the answer away (e.g. specimens/Basalt.webp -> dkey-3f2a....webp)
                    digest = hashlib.sha1(abspath.encode('utf-8')).hexdigest()[:12]
                    neutral = 'dkey-%s%s' % (digest, Path(abspath).suffix.lower())
                    self.env.note_dependency(abspath)
                    hidden.append((neutral, abspath))
                    img = ('hidden', len(hidden) - 1)
                elif quiet:
                    logger.info('dichotomouskey: no picture %s - shown without one.', uri,
                                location=self.get_location())
                else:
                    self._warn('picture "%s" was not found - not shown.', uri, line=sp['line'])
            out_specimens.append({'name': sp['name'], 'answer': answer, 'obs': sp['obs'],
                                  'img': img})
        # the hidden pictures come after the ordinary ones in the page
        for sp in out_specimens:
            if sp['img']:
                sp['img'] = len(images) + sp['img'][1]
        if hidden:
            store = getattr(self.env, 'dkey_specimen_pictures', None)
            if store is None:
                store = self.env.dkey_specimen_pictures = {}
            store.setdefault(self.env.docname, {}).update(dict(hidden))

        mode = self.options.get('mode', 'step')
        distractors = [d.strip() for d in self.options.get('distractors', '').split(';')
                       if d.strip()]
        if distractors and mode != 'complete':
            self._warn(':distractors: is only used with :mode: complete.')

        title = (self.arguments[0] if self.arguments else self.options.get('title', '')).strip()
        where = '%s:%s' % (self.env.docname, self.lineno)
        config = {
            'title': title,
            'mode': mode,
            'layout': self.options.get('layout', 'down'),
            'blank': self.options.get('blank', 'both'),
            'start': str(start),
            'steps': out_steps,
            'order': [str(n) for n in order if str(n) in seen],
            'results': results,
            'specimens': out_specimens,
            'distractors': distractors,
            'seed': zlib.crc32(where.encode('utf-8')),
            'noSolution': 'no-solution' in self.options,
            'noPng': 'no-png' in self.options,
            'noPrint': 'no-print' in self.options,
        }
        node = dkey_node()
        node['config'] = config
        node['hidden_images'] = [name for name, _path in hidden]
        for image in images:
            node += image
        return [node]

# ---------------------------------------------------------------- page assets
# This extension's JavaScript and CSS are added only to pages that use it
# (pages whose HTML contains one of these markers), so other pages stay light.
_PAGE_MARKERS = ('dkey-block',)
_PAGE_ASSETS = []


def _add_page_assets(app, pagename, templatename, context, doctree):
    body = context.get("body") or ""
    if any(marker in body for marker in _PAGE_MARKERS):
        for kind, filename, kwargs in _PAGE_ASSETS:
            if kind == "js":
                app.add_js_file(filename, **kwargs)
            else:
                app.add_css_file(filename, **kwargs)


def purge_specimen_pictures(app, env, docname):
    store = getattr(env, 'dkey_specimen_pictures', None)
    if store:
        store.pop(docname, None)


def merge_specimen_pictures(app, env, docnames, other):
    theirs = getattr(other, 'dkey_specimen_pictures', {})
    if theirs:
        mine = getattr(env, 'dkey_specimen_pictures', None)
        if mine is None:
            mine = env.dkey_specimen_pictures = {}
        for docname in docnames:
            if docname in theirs:
                mine[docname] = theirs[docname]


def copy_specimen_pictures(app, exception):
    """Copy the specimen pictures into _images under their neutral names."""
    if exception is not None or app.builder.format != 'html':
        return
    store = getattr(app.env, 'dkey_specimen_pictures', {}) or {}
    target = Path(app.outdir) / getattr(app.builder, 'imagedir', '_images')
    for pictures in store.values():
        for neutral, abspath in pictures.items():
            dest = target / neutral
            try:
                if not dest.exists() or dest.stat().st_mtime < Path(abspath).stat().st_mtime:
                    target.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(abspath, dest)
            except OSError as error:
                logger.warning('dichotomouskey: could not copy %s: %s', abspath, error)


def setup(app):
    app.add_node(dkey_node, html=(visit_dkey_html, depart_dkey_html),
                 latex=(skip_node, None), text=(skip_node, None))
    app.add_directive('dichotomouskey', DichotomousKeyDirective)
    app.connect('env-purge-doc', purge_specimen_pictures)
    app.connect('env-merge-info', merge_specimen_pictures)
    app.connect('build-finished', copy_specimen_pictures)

    static_path = Path(__file__).parent / '_static'
    if str(static_path) not in app.config.html_static_path:
        app.config.html_static_path.append(str(static_path))

    _PAGE_ASSETS.append(("js", 'dichotomouskey.js', dict()))
    _PAGE_ASSETS.append(("css", 'dichotomouskey.css', dict()))
    app.connect("html-page-context", _add_page_assets)
    return {
        'version': '1.0',
        'parallel_read_safe': True,
        'parallel_write_safe': True,
    }
