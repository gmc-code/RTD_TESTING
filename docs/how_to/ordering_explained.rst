=================================
How the ordering extension works
=================================

This page explains the ``ordering`` extension. Lines of code (or sentences,
or paragraphs) are shuffled, and students drag them back into order and set
each line's indentation.

**How to read this page:**

#. Start with :ref:`ordering-big-picture` and :ref:`ordering-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`wordordering_explained` first. ordering works the same way, with
lines in a column instead of words in rows, plus indentation and fixed lines.

Try it. The first line is fixed in place. Use « and » to set each line's
indentation:

.. ordering:: python
    :show-code:
    :fixed: 1

    total = 0
    for n in range(1, 4):
        total = total + n
    print(total)

.. code-block:: rst

    .. ordering:: python
        :show-code:
        :fixed: 1

        total = 0
        for n in range(1, 4):
            total = total + n
        print(total)

The word after ``ordering::`` is the code language, used by ``:show-code:``.
Each group of 4 spaces at the start of a line is one level of indentation,
and the student must set it to match. The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:fixed:``
     - Line numbers locked in place, such as ``1, 4-6``. They're shaded,
       show 🔒, and aren't marked.
   * - ``:no-indent:``
     - No indentation buttons (for plain text).
   * - ``:paragraph:``
     - Split each paragraph into sentences, and put the sentences in order.
   * - ``:paragraphblocks:``
     - Put whole paragraphs in order (paragraphs are separated by a blank
       line).
   * - ``:no-reorder:``
     - Keep the order. Only the indentation is set.
   * - ``:show-code:``
     - After a score of 100%, show the finished code, ready to copy.
   * - ``:keeprst:``
     - Turn RST in the lines (such as ``**bold**``) into formatting.
   * - ``:no-solution:``, ``:no-padding:``, ``:theme:``
     - Hide Show Solution, use less space, or a theme: ``light`` or one of
       the colour themes such as ``dark`` or ``contrast``.


.. _ordering-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. ordering:: python                        🔒 total = 0
         total = 0                                ☰  print(total)            « »
         for n in range(1, 4):                    ☰  total = total + n       « »
             total = total + n                    ☰  for n in range(1, 4):   « »
            │                                           │ drag, set indents
            ▼                                           ▼
      ordering.py                                 ordering.js
      numbers each line and records   ── HTML ─▶  moves lines, changes indents,
      its indentation, then shuffles              then checks each line's
      (fixed lines stay put)                      position AND indentation

Each line stores its correct position **and** its correct indentation:

.. code-block:: html

    <div class="ordering-line" draggable="true"
         data-correct-idx="2" data-correct-indent="1"
         data-current-indent="0" style="--indent-level: 0;">
      <span class="ordering-handle">☰</span>
      <div class="ordering-code">total = total + n</div>
      <div class="ordering-indent-controls">
        <button class="indent-btn decrease">«</button>
        <button class="indent-btn increase">»</button>
      </div>
    </div>

A line is right only if it's in position 2 **and** indented 1 level. The «
and » buttons change ``data-current-indent`` and the ``--indent-level`` CSS
variable, which sets how far in the line is drawn.


.. _ordering-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``ordering.py`` lines 158–380) splits the content into items:
   lines (the usual case), sentences (``:paragraph:``) or paragraphs
   (``:paragraphblocks:``). For code lines, it records the indentation (lines
   183–252).
#. It marks the ``:fixed:`` lines (lines 254–268).
#. ``_arrange`` shuffles the other lines around the fixed ones (lines 142–156
   and 260).
#. It writes each line, the buttons, and (with ``:show-code:``) the hidden
   finished code (lines 273–380).

B. When a student opens the page
--------------------------------

5. ``ordering.js`` shuffles again, keeping fixed lines in place, and sets up
   dragging and the indent buttons (lines 1–163 and 295–296).
6. A second section adds tapping, the keyboard and finger dragging (lines
   430–598). It's the same as wordordering's.

C. When the student uses the question
-------------------------------------

7. **Dragging** slots the line among the movable lines, keeping fixed lines
   pinned (lines 142–163).
8. **« and »** change a line's indentation (lines 110–135).
9. **Check** marks each movable line on position and indentation (lines
   166–224).
10. **Continue**, **Show Solution** and **Reset** (lines 227–293).

----

Part 1 – The Python (``ordering.py``)
=====================================

1.1 Reading ``:fixed: 1, 4-6``
------------------------------

.. literalinclude:: /_ext/ordering/ordering.py
   :language: python
   :lines: 50-69
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 50
     - A function used as the ``:fixed:`` option's checker (line 103). It turns
       the text into a sorted list of numbers.
   * - 52–53
     - Nothing given? Report an error. ``raise ValueError`` stops with a
       message, which Sphinx shows as a problem with the directive.
   * - 55
     - A set of numbers (no repeats).
   * - 56
     - Remove spaces around dashes, so ``4 - 6`` becomes ``4-6``.
   * - 57
     - Split at commas or spaces.
   * - 60
     - Each part must be a number, or two numbers with a dash. ``(?:-(\d+))?``
       means "optionally, a dash and a second number".
   * - 64–67
     - The start and end of the range (the same number if there's no dash).
       Numbers must start at 1 and go upwards.
   * - 68–69
     - Add every number in the range, then give back the numbers in order.
       ``range(4, 7)`` is 4, 5, 6.

1.2 Shuffling around fixed lines
--------------------------------

.. literalinclude:: /_ext/ordering/ordering.py
   :language: python
   :lines: 125-156
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 125–140
     - Shuffle so the result is never already right, as in wordordering
       (:doc:`wordordering_explained`, section 1.3).
   * - 145–147
     - Take out the movable lines and shuffle them.
   * - 149
     - A list of empty slots, one per line. ``[None] * 4`` is
       ``[None, None, None, None]``.
   * - 150–152
     - Put each fixed line in its own correct slot.
   * - 154–156
     - Fill every empty slot with the next movable line. ``iter(...)`` makes
       something that gives the items one at a time, and ``next(...)`` takes
       the next one.

**Example** with ``:fixed: 1`` and four lines: slot 0 holds the fixed line,
and slots 1–3 are filled with the other three, shuffled.

1.3 Splitting into items
------------------------

.. literalinclude:: /_ext/ordering/ordering.py
   :language: python
   :lines: 158-252
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 164–173
     - The language, theme and options.
   * - 176–178
     - Which mode? "Paragraph mode" (no indentation) covers
       ``:paragraphblocks:``, ``:paragraph:`` and ``:no-indent:``.
   * - 184–206
     - **Whole paragraphs:** collect lines until a blank line, then save them
       as one item.
   * - 209–237
     - **Sentences:** collect each paragraph into one line of text, then split
       it into sentences. ``(?<=[.!?])\s+`` means "spaces that come just
       after a ``.``, ``!`` or ``?``". The ``(?<=...)`` part looks behind
       without including the punctuation in the split, so each sentence keeps
       its full stop.
   * - 240–252
     - **Lines (the usual case):** for each line, count its leading spaces
       (the full length minus the length without them). Every 4 spaces is one
       indent level (``// 4`` divides and rounds down). Blank lines are kept
       as blank items.

1.4 Fixed lines and instructions
--------------------------------

.. literalinclude:: /_ext/ordering/ordering.py
   :language: python
   :lines: 254-295
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 255–263
     - Turn the ``:fixed:`` numbers (counting from 1) into positions
       (counting from 0). A number past the last line gives a warning.
   * - 265–268
     - Mark each item as fixed or not.
   * - 271
     - Arrange the items (1.2), shuffling unless ``:no-reorder:`` was used.
   * - 274–275
     - The outer container.
   * - 277–290
     - Choose the instructions to suit the mode, and mention fixed lines and
       ``:show-code:`` if used.
   * - 294–295
     - Open the line container. (Notice it has **no**
       ``sentence-inline-container`` class, which is how the JavaScript tells
       ordering questions from wordordering ones.)

1.5 Writing each line
---------------------

.. literalinclude:: /_ext/ordering/ordering.py
   :language: python
   :lines: 297-352
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 298–300
     - A blank line shows as an empty placeholder.
   * - 302–307
     - Otherwise, the text: turned from RST into HTML with ``:keeprst:``, or
       just made safe for HTML.
   * - 309–310
     - A fixed line (or any line with ``:no-reorder:``) can't be dragged.
   * - 313
     - A fixed line starts at its **correct** indentation. Others start at 0.
   * - 315–320
     - A fixed line gets 🔒 instead of the ☰ handle, and the class
       ``ordering-fixed``.
   * - 322–327
     - The « and » buttons, except in paragraph mode or on fixed lines.
   * - 329–340
     - The line, with its correct position, correct indentation and starting
       indentation. ``--indent-level`` is a CSS variable for the indentation.
   * - 343–352
     - The buttons, as in wordordering.

Lines 357–378 add the hidden finished code with ``:show-code:``, exactly as
cloze does (see :doc:`cloze_explained`, section 1.5). The page-assets marker
is ``ordering-container`` (line 385).

----

Part 2 – The question (``ordering.js`` lines 1–298)
===================================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–298
     - The question, with mouse dragging. Explained below.
   * - 300–429
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`),
       with the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6).
   * - 430–598
     - Tapping, the keyboard and finger dragging. The same as wordordering's
       (:doc:`wordordering_explained`, Part 3), with three settings changed:
       ``FLOW = false`` (lines in a column, so only up and down arrows move a
       line), ``HANDLE = ".ordering-handle"`` (a finger drag must start on
       the ☰, so the page can still be scrolled by touching the code), and
       the hint's wording.
   * - 600–705
     - Print and activitygroup support, as in ``fillin.js``
       (:ref:`fillin-part-4`), picking out only ordering questions.

.. warning::

   Line 2 finds **every** ``.ordering-container``, which includes
   wordordering questions. ``ordering.py``'s page marker
   (``ordering-container``) also matches wordordering pages, so
   ``ordering.js`` is loaded there too. As a result, on a wordordering
   question **both** scripts react to Check and to dragging: Check runs
   twice, and both scripts try to move a dragged chip. The other three
   sections of ``ordering.js`` already leave wordordering alone with
   ``:not(.sentence-inline-container)``. Using the same selector on line 2,
   ``".ordering-container:not(.sentence-inline-container)"``, would stop
   this section running there too.

2.1 Keeping fixed lines in place
--------------------------------

.. literalinclude:: /_ext/ordering/_static/ordering.js
   :language: javascript
   :lines: 1-71
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 4–15
     - For each question, find its block, hidden code, buttons and badge.
       Save the lines' starting HTML for Reset.
   * - 17–18
     - Two one-line helpers: is a line fixed, and what is its correct
       position?
   * - 23–25
     - ``applyLayout`` takes the movable lines in a new order. It makes an
       empty slot for every line. ``new Array(n).fill(null)`` makes ``n``
       empty slots.
   * - 27–30
     - Put each fixed line in its correct slot.
   * - 32–35
     - Fill the empty slots with the movable lines, in order. ``next++``
       uses ``next``, **then** adds 1 to it.
   * - 37–38
     - Only if the order has actually changed, put the lines on the page in
       slot order. ``.some`` is ``true`` if any slot differs.
   * - 43–48
     - ``shuffleLines``: take the movable lines.
   * - 53–68
     - Shuffle them (Fisher–Yates, swapping with a temporary variable) up to
       50 times, until they're **not** already in order. They're in order if
       each line's correct position is higher than the one before it.
   * - 70
     - Put them on the page around the fixed lines.

This is the same idea as the Python's ``_arrange`` (1.2), done again in the
browser.

2.2 Dragging and indenting
--------------------------

.. literalinclude:: /_ext/ordering/_static/ordering.js
   :language: javascript
   :lines: 73-163
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 74–87
     - Clear the feedback and colours, and hide the finished code.
   * - 95
     - Fixed lines get no listeners, so they can't be dragged or indented.
   * - 98–107
     - Start and end of a drag, as in wordordering.
   * - 110–122
     - **»**: add 1 to the line's indentation, store it in
       ``data-current-indent``, and set the ``--indent-level`` CSS variable.
       ``setProperty`` sets a CSS variable on one element.
   * - 124–135
     - **«**: the same, taking 1 away, but never below 0.
   * - 142–145
     - While a line is dragged over the container, find it.
   * - 147–149
     - The other movable lines.
   * - 151–154
     - Find the first line whose **middle** is below the pointer.
       ``findIndex`` gives its position, or ``-1`` if there isn't one.
   * - 156–160
     - Insert the dragged line there (or at the end). ``splice(i, 0, x)``
       inserts ``x`` at position ``i``.
   * - 162
     - Lay out the lines, keeping fixed ones pinned.

This listener is added **once**, outside ``initPuzzleEvents``, so unlike
wordordering's, it isn't added again on every Reset (see the comment on line
139).

2.3 Check
---------

.. literalinclude:: /_ext/ordering/_static/ordering.js
   :language: javascript
   :lines: 165-224
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 175–178
     - Fixed lines are given, so they're skipped and not counted.
   * - 180–190
     - A line is right only if it's in its correct position **and** at its
       correct indentation.
   * - 193–195
     - The percentage. With no movable lines, it's 100%.
   * - 199–207
     - 100%: "Perfect!", and show the finished code.
   * - 208–221
     - Otherwise: show Continue, hide the code, and show "Getting Close!" or
       "Keep Trying!".

2.4 Continue, Show Solution and Reset
-------------------------------------

.. literalinclude:: /_ext/ordering/_static/ordering.js
   :language: javascript
   :lines: 226-298
   :lineno-match:

These work as in wordordering (:doc:`wordordering_explained`, section 2.4).
The differences: Show Solution also sets each line to its correct indentation
(lines 247–249), and fixed lines keep their own shading instead of turning
green (line 254).

----

Part 3 – The CSS (``ordering.css``)
===================================

.. literalinclude:: /_ext/ordering/_static/ordering.css
   :language: css
   :lines: 125-125
   :lineno-match:

The indentation: each level adds 32 pixels of space on the left.
``calc(...)`` does sums in CSS, and ``var(--indent-level)`` reads the number
the JavaScript sets. So the JavaScript only changes one number, and the CSS
moves the line.

.. literalinclude:: /_ext/ordering/_static/ordering.css
   :language: css
   :lines: 675-693
   :lineno-match:

Fixed lines are shaded, and stay the same when hovered or pressed.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change ``:fixed: 1`` to ``:fixed: 1, 4``.
#. Write a paragraph of three sentences with ``:paragraph:`` instead of code.
#. ``ordering.css`` line 125: change ``32px`` to ``48px`` for deeper
   indentation.
#. ``ordering.js`` line 2: add ``:not(.sentence-inline-container)``, as in
   the warning above, and check that wordordering questions still work.
