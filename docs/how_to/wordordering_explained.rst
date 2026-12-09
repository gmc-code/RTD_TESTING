=====================================
How the wordordering extension works
=====================================

This page explains the ``wordordering`` extension. A sentence is split into
words (or phrases) and shuffled, and students drag them back into order.

**How to read this page:**

#. Start with :ref:`wordordering-big-picture` and
   :ref:`wordordering-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`classifying_explained` first. This page also explains the
**tap, keyboard and touch** section that the ordering extension uses too.

Try it. Drag the words, or tap a word and then tap the word whose place it
should take. You can also Tab to a word and use the arrow keys.

.. wordordering::

    Arachnids possess eight jointed legs and two main body sections.

.. code-block:: rst

    .. wordordering::

        Arachnids possess eight jointed legs and two main body sections.

The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:delimiter:``
     - Split at this character instead of at each word, so whole phrases
       move together. For example, ``:delimiter: |``.
   * - ``:instructions:``
     - The line above the question.
   * - ``:no-solution:``
     - Hide the Show Solution button.
   * - ``:no-reorder:``
     - Keep the order as written (the chips can't be moved).
   * - ``:no-padding:``
     - Less space around each chip.
   * - ``:theme: light``
     - A pale grey background instead of white, or one of the colour themes
       ``dark``, ``auto``, ``ocean``, ``forest``, ``sunset`` and ``contrast``
       (the same as cloze and flashcards).

Chips can contain RST, such as ``**bold**`` or roles.


.. _wordordering-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. wordordering::                           [legs] [Arachnids] [eight] [sections.] ...
         Arachnids possess eight ...                    │
            │                                           │ drag, tap, keys or finger
            ▼                                           ▼
      wordordering.py                             wordordering.js
      splits the sentence into        ── HTML ─▶  moves the chips, then checks
      chips, numbers each one in                  that each chip's number
      order, then shuffles them                   matches its position

Each chip remembers its **correct position** in ``data-correct-idx``:

.. code-block:: html

    <div class="ordering-line sentence-chip" draggable="true" data-correct-idx="0">
      <span class="ordering-handle">☰</span>
      <div class="ordering-code">Arachnids</div>
    </div>

Checking is then simple: the first chip should have ``data-correct-idx="0"``,
the second ``"1"``, and so on.

.. note::

   wordordering uses the **same class names** as the ordering extension
   (``ordering-line``, ``ordering-container`` and so on), plus
   ``sentence-inline-container`` to tell its own questions apart. That lets
   both share styling.

.. warning::

   The sharing goes slightly too far. The first section of ``ordering.js``
   finds **every** ``.ordering-container``, wordordering's included, and it is
   loaded on wordordering pages too. So on a wordordering question, both
   scripts react to Check (it runs twice) and to dragging. See the warning in
   :doc:`ordering_explained`, Part 2, for the one-line fix.


.. _wordordering-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``wordordering.py`` lines 124–203) joins the content into one
   sentence.
#. ``_tokenize_sentence`` splits it into chips (lines 91–106).
#. Each chip is numbered in order, then the chips are shuffled so they're
   never already right (lines 108–122 and 150–162).
#. Each chip's text is turned from RST into HTML (lines 73–89), and the
   chips and buttons are written (lines 164–203).

B. When a student opens the page
--------------------------------

5. ``wordordering.js`` shuffles the chips again and sets up mouse dragging
   (lines 1–93 and 195–196).
6. A second section adds tapping, the keyboard and finger dragging (lines
   330–498).

C. When the student uses the question
-------------------------------------

7. **Moving a chip:** while a chip is dragged, it's moved to the spot nearest
   the pointer (lines 58–92).
8. **Check:** each chip's number is compared with its position (lines
   96–138).
9. **Continue**, **Show Solution** and **Reset** (lines 141–193).

----

Part 1 – The Python (``wordordering.py``)
=========================================

1.1 Turning RST into HTML
-------------------------

.. literalinclude:: /_ext/wordordering/wordordering.py
   :language: python
   :lines: 73-89
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 75–76
     - Empty text becomes ``&nbsp;``, an HTML space that can't be squashed.
   * - 78–83
     - ``publish_parts`` is docutils' own RST-to-HTML converter. It turns one
       chip's text, such as ``**Spiders**``, into HTML. It uses the page's
       settings so it behaves the same as the rest of the page.
   * - 85–87
     - The result is wrapped in ``<p>...</p>`` (a paragraph). For a chip, the
       wrapping is removed: ``[3:-4]`` cuts off the first 3 and last 4
       characters.

.. note::

   The ``:keeprst:`` option is accepted, but nothing reads it. Every chip is
   always turned from RST into HTML, whether ``:keeprst:`` is given or not.

1.2 Splitting the sentence
--------------------------

.. literalinclude:: /_ext/wordordering/wordordering.py
   :language: python
   :lines: 91-106
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 93–94
     - With a delimiter, split at it and trim each piece.
   * - 96
     - Otherwise, a pattern that matches one of three things, in this order:
       a whole RST role (``:name:`text```), a word (``\w+``), or a run of
       punctuation (``[^\w\s]+``). So a role stays in one piece.
   * - 97
     - ``re.findall`` gives every match, in order.
   * - 99–104
     - Stick a single punctuation mark (``.``, ``,``, ``!`` ...) onto the word
       before it. So ``sections`` and ``.`` become one chip, ``sections.``.
       ``merged_tokens[-1] += token`` adds to the last item.

**Example:** ``Arachnids possess eight jointed legs.`` becomes
``["Arachnids", "possess", "eight", "jointed", "legs."]``.

1.3 Shuffling, but never into the right order
---------------------------------------------

.. literalinclude:: /_ext/wordordering/wordordering.py
   :language: python
   :lines: 108-122
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 110–111
     - One chip (or none) can't be shuffled.
   * - 113
     - The correct order of the numbers: ``[0, 1, 2, ...]``.
   * - 116–120
     - Shuffle up to 50 times, stopping as soon as the order **differs** from
       the correct one. ``for _ in range(50)`` repeats 50 times. ``_`` is a
       name for a value that isn't needed.

Without this, a short sentence could start already solved.

1.4 Writing the chips
---------------------

.. literalinclude:: /_ext/wordordering/wordordering.py
   :language: python
   :lines: 124-203
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 129
     - Join the content lines into one sentence.
   * - 133–146
     - Read the options and the instructions.
   * - 148–157
     - Split the sentence, and give each chip its correct position
       (``correct_idx``). ``indent`` and ``is_blank`` are used by the
       ordering extension and are always 0 and ``False`` here.
   * - 159–162
     - Shuffle unless ``:no-reorder:`` was used.
   * - 164–165
     - The outer container, with both ``wordordering-block`` and
       ``ordering-block`` classes.
   * - 167–170
     - The instructions, and the chip container. ``sentence-inline-container``
       makes the chips sit in rows.
   * - 172–186
     - One chip each, with its correct position in ``data-correct-idx``. The
       ☰ handle shows it can be moved.
   * - 189–198
     - The buttons: Check, Continue (hidden), Show Solution (hidden if
       turned off), Reset, and a score badge.

The page-assets marker is ``sentence-inline-container`` (line 170).

----

Part 2 – The question (``wordordering.js`` lines 1–198)
=======================================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–198
     - The question, with mouse dragging. Explained below.
   * - 200–329
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`),
       with the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6).
   * - 330–498
     - Tapping, the keyboard and finger dragging (Part 3).
   * - 500–605
     - Print and activitygroup support, as in ``fillin.js``
       (:ref:`fillin-part-4`). Lines 512–513 pick out only wordordering
       questions.

2.1 Finding the parts
---------------------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 1-39
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 2
     - Every chip container. The selector ``.a.b`` (no space) needs both
       classes.
   * - 5–12
     - Find the outer block and its buttons and badge.
   * - 13
     - Save the chips' HTML **as it starts**, for Reset (the same idea as
       multichoice: see :doc:`multichoice_explained`, section 2.2).
   * - 17–25
     - A quick shuffle: count down, and each time move a random chip to the
       end. (It's simpler than the Fisher–Yates shuffle, but less evenly
       random.)
   * - 27–39
     - Clear the feedback: hide the badge and Continue, switch Check on, and
       remove the green and red.

2.2 Mouse dragging in rows
--------------------------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 41-93
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 45–50
     - When a chip starts being dragged, clear any feedback and add
       ``dragging``. ``effectAllowed = "move"`` shows a "move" pointer.
   * - 52–54
     - When the drag ends, remove ``dragging``.
   * - 58–61
     - While **anything** is dragged over the container, find the chip being
       dragged.
   * - 63
     - All the other chips. ``:not(.dragging)`` leaves out the dragged one.
   * - 66–85
     - Find the chip the dragged one should go **in front of**, using
       ``.reduce`` to keep the best so far (*Syntax:*
       :ref:`.reduce <js-array-methods>`). ``getBoundingClientRect()`` gives
       a chip's position on the screen.
   * - 70–76
     - If the pointer is in the same row as a chip and **left of its
       middle**, that chip is a candidate. The nearest one wins (the
       largest negative ``offset``).
   * - 77–81
     - If the pointer is **above** a chip's row, the first chip of the
       highest such row is a candidate.
   * - 87–91
     - Put the dragged chip in front of the winner, or at the end if there
       isn't one. ``insertBefore`` moves it.

So the chip moves **while** it's being dragged, and the others shuffle along
to make room.

2.3 Check
---------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 95-138
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 100–102
     - The chips in their current order.
   * - 104–114
     - For each chip, with its position ``index``: if its
       ``data-correct-idx`` equals ``index``, it's in the right place
       (green). Otherwise it's red.
   * - 116
     - The percentage right, rounded.
   * - 121–124
     - 100%: "✓ Perfect!" in green.
   * - 125–134
     - Otherwise, show **Continue**, and "Getting Close!" (amber) or "Keep
       Trying!" (red).

"Perfect!" is the word the Print section's ``fullMarks`` looks for, for an
activitygroup (:doc:`fillin_explained`, section 4.2).

2.4 Continue, Show Solution and Reset
-------------------------------------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 140-198
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 141–146
     - **Continue:** clear the colours, so the student can keep working from
       where they are.
   * - 150–155
     - **Show Solution:** sort the chips by their correct number. Subtracting
       one number from the other gives what ``.sort`` needs.
   * - 157–162
     - Put each chip back in that order, colour it green, and stop it moving.
   * - 164–173
     - Switch Check and Show Solution off, and show "Solution Displayed".
   * - 179–192
     - **Reset:** put back the saved HTML, clear the badge and buttons,
       shuffle, and set up dragging again. The saved HTML gives brand-new
       chips, so their old listeners are gone.
   * - 195–196
     - When the page loads: shuffle, and set up dragging.

.. note::

   ``initPuzzleEvents`` adds a ``dragover`` listener to the **container**
   (line 58). The container itself isn't replaced by Reset, so each Reset
   adds another copy of that listener. They all do the same job, so it still
   works, but the work is repeated once more after every Reset.

----

Part 3 – Tapping, the keyboard and touch (lines 330–498)
========================================================

Browsers' built-in drag and drop only works with a **mouse**. This section
adds three more ways to move a chip, so the question works on tablets, on
phones and from the keyboard. The ordering extension has the same section.

The clever part: every move is made by **sending the question's own drag
events**, as if a mouse had dragged the chip. So the moving code from 2.2
does all the work, and nothing else needs changing.

3.1 Settings, and pretending to drag
------------------------------------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 338-374
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 340–343
     - The settings that change between extensions. ``FLOW = true`` means the
       chips sit in rows (wordordering). The ordering extension uses
       ``false``, for lines in a column.
   * - 345–347
     - Can a chip be moved? Only if it's draggable and not locked.
   * - 349–357
     - **Pretend to drag** a chip to the point ``(x, y)``. Make a
       ``DataTransfer`` (the drag's data) if the browser allows it, then send
       ``dragstart`` to the chip, ``dragover`` to the container at that
       point, and ``dragend`` to the chip. ``new DragEvent(...)`` makes an
       event and ``dispatchEvent`` sends it. The code in 2.2 reacts exactly
       as if it were a real drag.
   * - 360–374
     - **Move one chip onto another's place.** Work out whether it's moving
       forwards or backwards, then choose a point just inside the target's
       far edge (forwards) or near edge (backwards), and pretend to drag
       there.

3.2 Tapping
-----------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 376-426
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 377–379
     - Set up each container once. ``picked`` is the tapped chip.
       ``dragged`` notes that a finger drag just ended (see 3.4).
   * - 381–386
     - Add the hint line above the chips.
   * - 388–398
     - Make every movable chip reachable with **Tab** (``tabIndex = 0``), and
       describe it for screen readers.
   * - 400
     - Run ``prepare`` again whenever the chips change, such as after Reset
       or Show Solution. ``attributeFilter`` watches only the ``class`` and
       ``draggable`` attributes.
   * - 402–406
     - Pick a chip (highlight it with ``ordering-picked``), or un-pick with
       ``pick(null)``.
   * - 408–426
     - On a tap: ignore buttons and the end of a finger drag. With nothing
       picked, pick this chip. Tapping the picked chip un-picks it. Tapping a
       different chip moves the picked one onto its place, and keeps the
       keyboard focus on the moved chip.

3.3 The keyboard
----------------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 428-448
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 429–430
     - Only for a key pressed on a movable chip.
   * - 431–435
     - **Enter** or **Space** acts like a tap.
   * - 436–438
     - The arrow keys that move a chip back or ahead. In rows, left and up go
       back, and right and down go ahead.
   * - 440–442
     - Find the chip next to it, skipping locked ones.
   * - 443–447
     - Move onto that chip's place, and keep the focus on the moved chip, so
       pressing the arrow again keeps moving it.

3.4 Finger and pen dragging
---------------------------

.. literalinclude:: /_ext/wordordering/_static/wordordering.js
   :language: javascript
   :lines: 450-498
   :lineno-match:

*Pointer events* (``pointerdown``, ``pointermove``, ``pointerup``) work for
mice, fingers and pens alike.

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 452–458
     - A finger or pen touches a movable chip (a mouse is left to the
       browser's own dragging). Remember the chip, which finger
       (``pointerId``) and where.
   * - 459–464
     - As the finger moves: until it has moved 8 pixels, it might just be a
       tap, so do nothing yet.
   * - 465–468
     - Past 8 pixels, start a drag: send ``dragstart``, add ``dragging``, and
       *capture* the pointer, so the container keeps getting the moves even if
       the finger leaves it.
   * - 470–472
     - Stop the page scrolling, and send ``dragover`` at the finger's
       position. The code in 2.2 moves the chip.
   * - 474–485
     - When the finger lifts (or the touch is cancelled), send ``dragend``.
       ``dragged`` is set for 400 milliseconds, so the tap that the browser
       fires as the finger lifts is ignored (line 409).
   * - 488–490
     - Tapping anywhere outside the chips un-picks.
   * - 493–497
     - Set up every container, now or once the page has loaded.

----

Part 4 – The CSS (``wordordering.css``)
=======================================

.. literalinclude:: /_ext/wordordering/_static/wordordering.css
   :language: css
   :lines: 422-430
   :lineno-match:

Chips with ``correct-line`` or ``incorrect-line`` (JS lines 109 and 112) are
coloured green or red.

.. literalinclude:: /_ext/wordordering/_static/wordordering.css
   :language: css
   :lines: 570-577
   :lineno-match:

The hint line, the orange outline on a tapped chip (``ordering-picked``, JS
line 405), and a blue outline on a chip reached with the keyboard
(``:focus-visible``). ``touch-action: none`` stops a finger drag on a chip
from scrolling the page instead.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add ``:delimiter: ,`` and write the sentence
   as phrases separated by commas.
#. Add ``:no-solution:`` to the example.
#. ``wordordering.js`` line 343: change the hint text.
#. Open the page on a phone or tablet and drag a chip with your finger.
