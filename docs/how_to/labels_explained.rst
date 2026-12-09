=================================
How the labels extension works
=================================

This page explains the ``labels`` extension, which gives the
``label-diagram`` directive. Students drag labels onto boxes on a picture (or
tap a label, then tap a box), then press Check.

**How to read this page:**

#. Start with :ref:`labels-big-picture` and :ref:`labels-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`cloze_explained` first. Dragging and tapping work in much the
same way.

Try it. **Show Answers** fills in every box. Try **A,B,C Mode** with the
boxes empty.

.. label-diagram::
    :image: ../info/images/vertebrates/Bird - Laughing Kookaburra.webp
    :width: 560
    :height: 313

    * - label: beak
      - pos: 110,96,215,118
      - align: right
    * - label: eye
      - pos: 250,40,330,62
      - align: center
    * - label: wing
      - pos: 400,140,490,162
      - align: left
    * - label: tail
      - pos: 400,268,480,290
      - align: left
    * - label: branch
      - pos: 160,262,250,284
      - align: left

.. code-block:: rst

    .. label-diagram::
        :image: ../info/images/vertebrates/Bird - Laughing Kookaburra.webp
        :width: 560
        :height: 313

        * - label: beak
          - pos: 110,96,215,118
          - align: right
        * - label: eye
          - pos: 250,40,330,62
          - align: center
        ...

Each label has three lines:

.. list-table::
   :widths: 25 75
   :header-rows: 1

   * - Line
     - What it means
   * - ``label:``
     - The word (the right answer for this box).
   * - ``pos: x1,y1,x2,y2``
     - Where the box goes, in pixels from the picture's top-left corner:
       its left, top, right and bottom edges.
   * - ``align:``
     - Which way the box grows when a long label goes in it. ``left`` keeps
       its left edge still and grows to the right, ``right`` keeps its right
       edge still and grows to the left, and ``center`` grows both ways.
       Point the box away from what it labels.

The options are ``:image:`` (the picture, relative to the page), ``:width:``
and ``:height:`` (the size of the diagram in pixels) and ``:font-size:``.

.. tip::

   To find ``pos`` numbers, open the picture in an image editor at the same
   width as ``:width:``, and read the position of the mouse pointer.


.. _labels-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. label-diagram::                          [ beak ] [ branch ] [ eye ] ...  ← word bank
         label: beak                              ┌───────────────────────────┐
         pos: 110,96,215,118                      │  [     ]     picture      │
            │                                     │      [     ]   [     ]    │ ← boxes
            ▼                                     └───────────────────────────┘
      labels.py                                         │ drag or tap
      writes the word bank, the       ── HTML ──▶       ▼
      picture as a background, and                labels.js
      one box per label at its                    moves labels into boxes,
      position, with data-correct                 then compares each box's
                                                  label with data-correct

The picture is the **background** of a ``<div>``, and each box is placed on
top of it with CSS ``position: absolute``, at the pixel position from
``pos``. Here's one box (shortened):

.. code-block:: html

    <div class="label-dropzone"
         style="position: absolute; top: 96px; height: 22px;
                --left-pos: 110px; --right-pos: 345px; --center-pos: 162px; --min-w: 105px;"
         data-correct="beak" data-prefix="A." data-align="right"></div>

The box stores **three** possible horizontal positions as CSS variables
(``--left-pos`` and so on). The CSS uses ``data-align`` to choose which one
applies. Unlike cloze, labels **moves the actual label** into the box, rather
than making a copy.


.. _labels-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``labels.py`` lines 68–231) finds the picture and works out its
   path in the finished website (lines 83–112).
#. It reads each label's ``label``, ``pos`` and ``align`` lines (lines
   120–145).
#. It writes the word bank, sorted A to Z (lines 159–177), the picture as a
   background (lines 180–185), one box per label (lines 188–215), and the
   buttons (lines 218–227).
#. When the whole build has finished, ``copy_label_images`` copies the
   pictures into the website's ``_images`` folder (lines 233–252).

B. When a student opens the page
--------------------------------

5. ``labels.js`` makes each label draggable and tappable (lines 9–148),
   connects the four buttons (lines 279–295), and shrinks the diagram if the
   screen is too narrow (lines 300–318).

C. When the student uses the diagram
------------------------------------

6. **Dragging or tapping** moves a label into a box (lines 30–43).
7. **Check** compares each box's label with ``data-correct`` (lines
   159–207).
8. **Show Answers** puts every label in its box (lines 211–246).
9. **A,B,C Mode** shows a letter in each empty box (lines 151–157), for
   students labelling a printed copy.
10. **Reset** puts every label back in the bank (lines 248–276).

----

Part 1 – The Python (``labels.py``)
===================================

1.1 Finding the picture
-----------------------

.. literalinclude:: /_ext/labels/labels.py
   :language: python
   :lines: 55-118
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 58–59
     - The directive can take one optional argument (an older way of giving
       the picture).
   * - 61–66
     - The options. ``positive_int`` only accepts a whole number above 0.
   * - 71–77
     - The pictures to copy, kept on Sphinx's ``env``, which lasts for the
       whole build. There is one list per page: a dictionary whose keys are
       page names. ``setdefault`` gets this page's list, making an empty one
       first if there isn't one. A list per page means a page's pictures can
       be forgotten when the page is edited (see 1.5).
   * - 79–81
     - A number for this diagram, counting from 0 on each page.
       ``env.new_serialno`` gives the next number each time it is called. It
       becomes part of each label's ``id`` (see 1.3), so two diagrams on the
       same page never give two labels the same ``id``.
   * - 83–87
     - The picture: the ``:image:`` option, or the argument if there's no
       option.
   * - 91
     - ``env.relfn2path`` turns a path written relative to the page into a
       full path on the computer.
   * - 94–104
     - If the picture exists, choose its name in the ``_images`` folder: the
       picture's name, a dash, and 8 characters worked out from the folder it
       is in (a *hash*), such as ``cell-78c97983.png``. Two pictures both
       called ``cell.png`` in different folders get different names, so one
       can't overwrite the other. ``try`` / ``except`` copes with a picture
       outside the docs folder. Then remember the picture, to be copied at
       the end of the build.
   * - 106–110
     - Work out the path from the finished page to the ``_images`` folder.
       A page in a sub-folder (such as ``how_to/``) needs ``../`` in front,
       one for each folder level.
   * - 111–112
     - If the picture wasn't found, use the path as written.
   * - 114–118
     - The width, height and label size, with defaults.

1.2 Reading the labels
----------------------

.. literalinclude:: /_ext/labels/labels.py
   :language: python
   :lines: 120-152
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 121–124
     - For each content line, skipping blank ones...
   * - 126
     - Strip the ``*``, ``-`` and spaces from the start.
       ``lstrip('*- ')`` removes any of those characters from the left.
   * - 128–134
     - A ``label:`` line starts a new label, with a default position and
       ``left`` alignment.
   * - 135–142
     - A ``pos:`` line sets the last label's position. The numbers are split
       at the commas and turned into whole numbers. ``isdigit()`` keeps only
       pieces made of digits (``lstrip('-')`` allows a minus sign).
       ``labels_data[-1]`` is the **last** item in the list.
   * - 143–145
     - An ``align:`` line sets the last label's alignment.
   * - 147–150
     - No labels? Warn while building. ``location=`` makes the warning name
       the page and the line of the directive.
   * - 152
     - Just the words.

1.3 Writing the word bank and picture
-------------------------------------

.. literalinclude:: /_ext/labels/labels.py
   :language: python
   :lines: 154-185
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 155–156
     - Open the container. ``--label-font-size`` is a CSS variable set right
       on it, so the CSS can use the ``:font-size:`` option. ``html.escape``
       makes the option safe to put inside ``style="..."``.
   * - 159
     - Sort the words A to Z, ignoring capitals.
   * - 162–170
     - Choose a class for the word bank's height, depending on how many
       labels there are, so the bank doesn't jump in size as labels are
       moved out.
   * - 173–177
     - The word bank: one ``draggable`` ``<div>`` per word, each with its own
       ``id`` and the word in ``data-word``. The ``id`` has the diagram's
       number and the word's number: ``drag-0-0``, ``drag-0-1`` ... in the
       first diagram on the page, ``drag-1-0`` ... in the second.
   * - 180–185
     - The picture area: a ``<div>`` of the given size, with the picture as
       its background. ``background-size: cover`` fills the area.
       ``position: relative`` lets the boxes inside be placed relative to it.
       Line 182 makes the path safe inside ``url('...')``: ``quote`` turns
       characters such as spaces into ``%20``.

1.4 Writing the boxes and buttons
---------------------------------

.. literalinclude:: /_ext/labels/labels.py
   :language: python
   :lines: 187-231
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 188–191
     - For each label, unpack its position into four names, and make its word
       and alignment safe for HTML.
   * - 192–194
     - Its letter for A,B,C Mode: ``chr(65)`` is ``"A"``, ``chr(66)`` is
       ``"B"`` and so on. ``idx % 26`` wraps round after Z. After 26 labels,
       two letters are used (``AA``, ``AB`` ...).
   * - 196–197
     - The box's width and height, but at least 40 × 20 so it's easy to hit.
       ``abs`` makes a number positive.
   * - 200–201
     - Two more positions: the distance of the right edge from the
       picture's right side, and the middle. ``//`` divides and rounds down.
   * - 203–209
     - The box's style: placed absolutely, at its top position and height,
       with all three horizontal positions as CSS variables.
   * - 211–214
     - The box, with the right answer, its letter and its alignment as
       ``data-`` attributes.
   * - 218–227
     - Four buttons and an empty score area.
   * - 229–231
     - Put the HTML inside the node as a ``raw`` node.

1.5 Copying the pictures, and ``setup``
---------------------------------------

.. literalinclude:: /_ext/labels/labels.py
   :language: python
   :lines: 233-265
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 233–236
     - Runs when the build has finished. If the build failed, or isn't
       making web pages (a PDF build, say), do nothing.
   * - 238–241
     - No pictures to copy? Stop. ``getattr(env, "label_images", None)``
       gives ``None`` if the list was never made.
   * - 243–244
     - Make the ``_images`` folder in the finished website, if needed.
       ``exist_ok=True`` means "don't complain if it's already there".
   * - 246–252
     - Go through each page's list and copy each picture under its new name.
       ``shutil.copy2`` copies a file, keeping its date. A picture that has
       gone missing gets a warning and is skipped.
   * - 255–258
     - Sphinx calls this when a page is about to be read again, or has been
       deleted. The page's list is thrown away, and reading the page makes a
       fresh one, so pictures no longer used aren't copied.
   * - 261–265
     - With ``sphinx-build -j``, several copies of Sphinx read pages at the
       same time, each keeping its own ``env``. Afterwards Sphinx calls this
       to add each copy's lists into the main ``env``. ``.update`` adds one
       dictionary's entries to another. Without it, the pictures found by the
       other copies would be lost.

``setup`` (lines 288–310) registers the node and directive (under the name
``label-diagram``), and connects ``copy_label_images`` to Sphinx's
``build-finished`` event (line 291). Lines 292–293 connect the two functions
above to the events for a page being re-read (``env-purge-doc``) and for the
copies' results being combined (``env-merge-info``). ``env_version`` (line
307) is a number for the shape of the saved picture lists: when it changes,
Sphinx starts afresh instead of reusing an old saved build. The marker is
``label-activity-container`` (line 156).

----

Part 2 – The JavaScript (``labels.js``)
=======================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–341
     - The diagram. Explained below.
   * - 343–472
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`), with
       the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6), and a starting
       zoom of 1.15.
   * - 468–573
     - Print and activitygroup support. Identical to ``fillin.js``
       (:ref:`fillin-part-4`), except that line 485 names the container.

The whole first section is an IIFE (lines 5–341), so its names stay private.
See :ref:`js-iife`.

2.1 Moving labels
-----------------

.. literalinclude:: /_ext/labels/_static/labels.js
   :language: javascript
   :lines: 9-62
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 10–15
     - For each diagram, find its labels, boxes and word bank.
   * - 17–24
     - The tapped label, and a function to forget it.
   * - 26–28
     - After Show Answers, the diagram is marked as "answers revealed". Any
       change clears that.
   * - 30–36
     - ``placeInZone``: if the box already has a label, send that one back to
       the bank.
   * - 39–42
     - Move the label into the box. ``appendChild`` on an element that's
       already on the page **moves** it. Then remove any colour from the box.
   * - 45–56
     - ``returnToBank``: move a label back to the bank. Line 49 notes the box
       it is leaving **before** it moves, so lines 50–52 can clear that box's
       green or red colour. (After the move, the label's parent would be the
       bank, and the box would be forgotten.)
       *Syntax:* :ref:`the page's elements <js-dom>`.
   * - 58–62
     - Put back the label's own word, in case Show Answers added a letter
       to it.

2.2 Dragging, dropping and tapping
----------------------------------

.. literalinclude:: /_ext/labels/_static/labels.js
   :language: javascript
   :lines: 64-148
   :lineno-match:

This works like cloze (see :doc:`cloze_explained`, sections 2.3–2.5), with
one difference in dragging:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 68
     - When a drag starts, store the label's ``id`` (such as ``drag-0-2``) in
       the drag's data.
   * - 100–101
     - When it's dropped, read the ``id`` back and find the label with
       ``document.getElementById``. So no variable is needed to remember
       which label is being dragged.
   * - 105–107
     - ``getElementById`` searches the **whole page**, so the label might
       belong to a different diagram. ``container.contains(draggable)`` is
       ``true`` only if the label is inside this diagram. A label dragged
       across from another diagram is ignored and stays where it was.
   * - 117–123
     - Double-clicking a box sends its label back to the bank.
   * - 126–142
     - Dropping or tapping on the bank sends a label back. Line 132 makes the
       same check as line 105.
   * - 144–146
     - Tapping anywhere else forgets the tapped label.

2.3 A,B,C Mode and Check
------------------------

.. literalinclude:: /_ext/labels/_static/labels.js
   :language: javascript
   :lines: 150-207
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 151–157
     - **A,B,C Mode:** ``classList.toggle`` adds the class if it's missing
       and removes it if it's there, and gives back ``true`` if it's now
       there. The CSS then shows a letter in each **empty** box (Part 3). The
       button's words change to match.
   * - 159–161
     - **Check** works on the diagram the button belongs to.
       ``btn.closest(...)`` climbs up from the button to find it.
   * - 163–170
     - After Show Answers, checking would be pointless, so ask for a Reset.
   * - 176–187
     - For each box: if the label in it has the right ``data-word``, it's
       right (green). Otherwise, including an empty box, it's wrong (red).
   * - 189–206
     - Colour the score and show it, such as ``Score: 4 / 5 (80%)``.

2.4 Show Answers and Reset
--------------------------

.. literalinclude:: /_ext/labels/_static/labels.js
   :language: javascript
   :lines: 209-276
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 217–219
     - Is A,B,C Mode on? Mark the diagram as "answers revealed".
   * - 221–238
     - For each box, find the label with its word and move it in. In A,B,C
       Mode the label shows its letter too, such as ``A. beak``, ready for a
       teacher's answer key.
   * - 240–245
     - Show "Answers Revealed".
   * - 248–276
     - **Reset:** turn off A,B,C Mode, move every label back to the bank with
       its own word, and remove every colour and the score.

2.5 Connecting the buttons
--------------------------

.. literalinclude:: /_ext/labels/_static/labels.js
   :language: javascript
   :lines: 278-295
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 279–284
     - An object linking each button's class to its function. The values are
       the functions themselves, with no brackets.
       *Syntax:* :ref:`callbacks <js-callbacks>`.
   * - 287–289
     - For each button, skip it if it's already connected, and mark it.
   * - 290
     - ``Object.keys(BUTTON_ACTIONS)`` is the list of class names. ``.find``
       gives the one this button has.
   * - 292
     - Older pages had ``onclick="..."`` written in the HTML. Remove it so
       the button doesn't run twice.
   * - 293
     - On click, look up the function and call it with the button.
       ``BUTTON_ACTIONS[name]`` reads the property whose name is in ``name``.

2.6 Fitting narrow screens
--------------------------

The boxes are placed in pixels, so the diagram can't simply squash to fit a
phone. Instead, the whole diagram is **scaled down**, boxes and all.

.. literalinclude:: /_ext/labels/_static/labels.js
   :language: javascript
   :lines: 297-341
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 301–308
     - Wrap each picture area in a ``label-fit`` ``<div>``, the first time.
   * - 309–311
     - The diagram's size, and the room available. If there's less room than
       the diagram needs, the scale is room ÷ width (such as 0.7).
       Otherwise it's 1.
   * - 312–313
     - ``transform: scale(0.7)`` draws the diagram at 70% size, from its
       top-left corner.
   * - 314–316
     - A scaled element still takes up its full space on the page, so the
       wrapper is set to the scaled size, to remove the gap.
   * - 320–323
     - Start up: set up the diagrams, connect the buttons, and fit.
   * - 324–325
     - ``refit`` waits 80 milliseconds before fitting, and restarts the wait
       each time it's called. So while a window is being resized, it fits
       only once, when the resizing stops. (This is called *debouncing*.)
   * - 326–331
     - Refit when the window changes size, when full screen changes, or when
       the container itself changes size (``ResizeObserver`` watches an
       element's size).
   * - 334–337
     - Share the four button functions on ``window``, for older pages that
       call them from ``onclick``.
   * - 339–340
     - Start now, or once the page has loaded.

----

Part 3 – The CSS (``labels.css``)
=================================

3.1 Which way a box grows
-------------------------

.. literalinclude:: /_ext/labels/_static/labels.css
   :language: css
   :lines: 192-212
   :lineno-match:

``[data-align="left"]`` is an *attribute selector*: it matches boxes whose
``data-align`` is ``left``. Each rule picks one of the three CSS variables
the Python wrote:

* ``left``: fix the left edge at ``--left-pos``. The box grows rightwards.
* ``right``: fix the right edge at ``--right-pos``. It grows leftwards.
* ``center``: put the left edge at the middle, then
  ``translateX(-50%)`` shifts it back by half its own width, so it stays
  centred however wide it grows.

3.2 Letters in A,B,C Mode
-------------------------

.. literalinclude:: /_ext/labels/_static/labels.css
   :language: css
   :lines: 340-348
   :lineno-match:

In A,B,C Mode, every box that **doesn't** contain a label
(``:not(:has(.label-draggable))``) shows its letter after it. ``attr(data-prefix)``
reads the text straight from the box's ``data-prefix`` attribute, so the CSS
shows the letter the Python wrote, with no JavaScript needed.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change the ``eye`` box's ``align`` to
   ``left``. Show the answers, and see which way it grows now.
#. Add a sixth label for ``breast`` at ``pos: 190,160,280,182`` with
   ``align: right``.
#. ``labels.py`` line 159: remove the sorting (use ``labels`` instead of
   ``sorted(...)``), and see the word bank in the written order.
#. Make your browser window narrow and watch the diagram shrink.
