===================================
How the multichoice extension works
===================================

This page explains the ``multichoice`` extension, which makes
multiple-choice and true/false questions, with feedback for each choice.

**How to read this page:**

#. Start with :ref:`multichoice-big-picture` and
   :ref:`multichoice-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`fillin_explained` and :doc:`activitygroup_explained` first. This
page uses ideas from both.

Try it. Tick **Show feedback** before pressing Check to see the feedback for
your choice:

.. multichoice::

    Which part of a plant cell makes energy?

    [ ] Chloroplast | Incorrect. Chloroplasts make glucose by photosynthesis.
    [x] Mitochondria | Correct! Respiration happens in the mitochondria.
    [ ] Cell wall | Incorrect. The cell wall supports the cell.

.. code-block:: rst

    .. multichoice::

        Which part of a plant cell makes energy?

        [ ] Chloroplast | Incorrect. Chloroplasts make glucose by photosynthesis.
        [x] Mitochondria | Correct! Respiration happens in the mitochondria.
        [ ] Cell wall | Incorrect. The cell wall supports the cell.

The question comes first. Then each choice is on a line starting ``[x]``
(right) or ``[ ]`` (wrong), with its feedback after the ``|``. With **more
than one** ``[x]``, the choices become tick boxes and every right one must be
ticked.

The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:torf:``
     - A true/false question: the choice starting with "T" goes first, and
       nothing is shuffled.
   * - ``:no-shuffle:``
     - Keep the choices in the order written.
   * - ``:no-letters:``
     - Leave out the A, B, C letters.
   * - ``:delimiter:``
     - Use something other than ``|`` between a choice and its feedback.
   * - ``:theme: light``
     - A pale grey background instead of white, or one of the colour themes
       ``dark``, ``auto``, ``ocean``, ``forest``, ``sunset`` and ``contrast``
       (the same as cloze and flashcards).


.. _multichoice-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. multichoice::                            Which part of a plant cell ...
         Which part ...?                          ( ) A  Cell wall
         [ ] Chloroplast | ...                    ( ) B  Mitochondria
         [x] Mitochondria | ...                   ( ) C  Chloroplast
            │                                     [Check] [Reset] [ ] Show feedback
            ▼                                           │
      multichoice.py                                    ▼
      splits the question from the   ── HTML ──▶  multichoice.js
      choices, and builds each                    saves the choices, shuffles
      choice's text and feedback                  and letters them, adds the
      as normal RST (so bold,                     buttons, and on Check
      maths and images work)                      colours each choice

Here is the HTML for one choice (shortened):

.. code-block:: html

    <div class="multichoice-choice" data-correct="true">
      <label>
        <input type="radio" name="multichoice-3f2a...">
        <span class="multichoice-letter"></span>
        <div class="multichoice-choice-label"><p>Mitochondria</p></div>
      </label>
      <div class="multichoice-explanation"><p>Correct! Respiration ...</p></div>
    </div>

* ``data-correct`` says whether this choice is right.
* A ``type="radio"`` input is a round button. Radio buttons with the same
  ``name`` form a group where only one can be chosen. With several right
  answers, ``type="checkbox"`` (tick boxes) is used instead.
* The letter ``<span>`` is empty. The JavaScript fills in A, B, C **after**
  shuffling.
* The feedback is in ``multichoice-explanation``, hidden until Check.


.. _multichoice-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``multichoice.py`` lines 112–266) finds the first line starting
   ``[``. Everything before it is the question.
#. The question is built as normal RST (lines 149–151).
#. Each choice line is split into its text and its feedback (lines
   156–203).
#. Each choice's text and feedback is built as normal RST, so it can use
   bold, roles, maths and so on (lines 242–264).

B. When a student opens the page
--------------------------------

5. ``multichoice.js`` saves each question's choices as HTML text (lines
   23–36).
6. ``initBlock`` rebuilds the choices from that saved HTML, shuffles them,
   adds letters and adds the buttons (lines 41–114).

C. When the student presses a button
------------------------------------

7. **Check:** each choice is coloured: green if chosen and right, red if
   chosen and wrong, and marked as "the answer" if right. The feedback for
   the chosen choices is shown if **Show feedback** is ticked (lines
   161–214).
8. **Reset:** ``initBlock`` runs again, rebuilding the choices from the saved
   HTML in a new order (lines 216–218).

----

Part 1 – The Python (``multichoice.py``)
========================================

1.1 Three node types and their HTML
-----------------------------------

.. literalinclude:: /_ext/multichoice/multichoice.py
   :language: python
   :lines: 43-96
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 43–50
     - Three node types: the question, one choice, and the label (button +
       text) inside a choice.
   * - 55–57
     - ``skip_node`` leaves the question out of builds that aren't web pages,
       such as a PDF (see :doc:`fillin_explained`, section 1.1).
   * - 60–73
     - Open the question's ``<div>``. Each setting becomes a ``data-``
       attribute. ``str(True).lower()`` gives ``"true"``, the way JavaScript
       writes it.
   * - 78–80
     - Open a choice, with ``data-correct="true"`` or ``"false"``.
   * - 85–92
     - Open the label: the ``<input>`` (radio button or tick box), an empty
       ``<span>`` for the letter, and a ``<div>`` for the text. Putting them
       all inside ``<label>`` means clicking the text also clicks the button.
   * - 75–76, 82–83, 94–96
     - The ``depart`` functions close the tags that ``visit`` opened. The
       choice's text and feedback are written in between.

1.2 Options, and finding the choices
------------------------------------

.. literalinclude:: /_ext/multichoice/multichoice.py
   :language: python
   :lines: 101-151
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 104–110
     - The options.
   * - 115–116
     - Is it a true/false question?
   * - 119
     - Shuffle unless it's true/false or ``:no-shuffle:`` was used.
   * - 120
     - Show letters unless ``:no-letters:`` was used.
   * - 122–127
     - The theme, and the separator for feedback (``|`` unless changed).
   * - 132–138
     - Find the number of the first line that starts with ``[`` and contains
       ``]``. That's where the choices start.
   * - 140–141
     - No choices? Stop the build with an error. ``DirectiveError`` makes
       Sphinx report a problem with this directive.
   * - 143–144
     - Split the lines into the question and the choices.
   * - 149–151
     - Make a container for the question and build its lines as normal RST
       inside it (see ``nested_parse`` in :doc:`activitygroup_explained`,
       section 1.5).

1.3 Reading each choice
-----------------------

A choice can run over several lines, and so can its feedback. This loop
works through the lines one at a time, keeping track of which choice it's on
and whether it has reached the feedback yet.

.. literalinclude:: /_ext/multichoice/multichoice.py
   :language: python
   :lines: 156-203
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 156–157
     - A list of choices, and the one being read now (none yet).
   * - 162
     - A new choice starts with ``[`` ... ``]``.
   * - 163–164
     - The character after ``[`` is the marker. ``x`` (or ``X``) means
       right.
   * - 166–167
     - Everything after the ``]``.
   * - 169–175
     - Start a new choice: right or wrong, its text lines, its feedback
       lines, and whether the feedback has started.
   * - 177–183
     - If the line contains the separator, the part before is the choice's
       text and the part after is its feedback. From now on, lines belong
       to the feedback.
   * - 184–186
     - Otherwise, the whole line is the choice's text.
   * - 188–200
     - A line that **doesn't** start with ``[``: it continues the current
       choice. If it contains the separator, split it as above. Otherwise,
       add it to the feedback (if the feedback has started) or to the text.
   * - 202–203
     - No choices found? Stop with an error.

1.4 True/false, right answers and grouping
------------------------------------------

.. literalinclude:: /_ext/multichoice/multichoice.py
   :language: python
   :lines: 208-226
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 208–215
     - For true/false, put the choice starting with "t" first. ``[c for c in
       raw_choices if ...]`` is a *list comprehension*: it keeps the items
       that pass the test.
   * - 217
     - Count the right choices. ``True`` counts as 1 and ``False`` as 0, so
       ``sum`` gives the number of ``True`` values.
   * - 218–219
     - No right choice? Stop with an error.
   * - 221–223
     - More than one right choice means tick boxes. One means radio buttons.
   * - 225–226
     - A name for this question's radio buttons, made from the choices'
       text with ``md5``, which turns any text into a fixed-length code. The
       same text always gives the same code. (The JavaScript replaces it
       with its own name anyway: see 2.3.)

1.5 Building each choice
------------------------

.. literalinclude:: /_ext/multichoice/multichoice.py
   :language: python
   :lines: 231-266
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 231–240
     - A tidy-up for lines starting ``|`` (RST's *line blocks*, for keeping
       line breaks). It makes sure there's exactly one space after the
       ``|``.
   * - 243–244
     - Make the choice node and its label node, with their settings.
   * - 246–250
     - Build the choice's text as normal RST. ``StringList`` is Sphinx's
       list-of-lines type, which ``nested_parse`` needs. The text goes into a
       temporary container (``text_proxy``).
   * - 252–253
     - Move what was built into the label, and the label into the choice.
       ``extend`` adds every child at once.
   * - 255–262
     - If there's feedback, build it as normal RST inside a
       ``multichoice-explanation`` container, and add it to the choice.
   * - 264
     - Add the choice to the question.

.. note::

   The page-assets marker (line 271) is ``multichoice-``, which is very
   broad. Any page whose HTML contains that text loads the files, including
   pages (like this one) that only mention class names in code examples.
   That does no harm, because the JavaScript does nothing without a
   question.

----

Part 2 – The question (``multichoice.js`` lines 1–223)
======================================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–223
     - The question. Explained below.
   * - 225–349
     - The Full screen button. The same as ``fillin.js``
       (:ref:`fillin-part-3`), except that line 232 also skips questions
       inside an ``mcqgroup``.
   * - 350–455
     - Print and activitygroup support. Identical to ``fillin.js``: see
       :ref:`fillin-part-4`.

2.1 Helpers
-----------

.. literalinclude:: /_ext/multichoice/_static/multichoice.js
   :language: javascript
   :lines: 1-20
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1–3
     - Wait for the page, find every question, and stop if there are none.
   * - 5
     - Remove any button panels left over from an older version.
   * - 7–12
     - Shuffle an array (the Fisher–Yates shuffle).
   * - 14–20
     - Write A, B, C ... into each choice's letter ``<span>``.
       ``letters[i]`` is the letter at position ``i``. ``|| ""`` gives
       nothing after Z.

2.2 Saving the choices
----------------------

.. literalinclude:: /_ext/multichoice/_static/multichoice.js
   :language: javascript
   :lines: 22-36
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 24–30
     - Save each choice's HTML as one long piece of text, in
       ``data-original-choices-h-t-m-l`` on the question. ``outerHTML`` is an
       element's HTML **including** its own tags. ``.map`` turns each choice
       into its HTML, and ``.join("")`` joins them.
   * - 32–35
     - Make sure each setting is exactly ``"true"`` or ``"false"``. For
       example, line 32 means "if it's ``"false"``, keep ``"false"``,
       otherwise use ``"true"``."

**Why save the HTML?** Reset rebuilds the choices from this saved text.
That gives brand-new elements, with no ticks, no colours and no old
listeners attached, which is simpler than undoing every change one by one.

2.3 ``initBlock``: building the choices
---------------------------------------

.. literalinclude:: /_ext/multichoice/_static/multichoice.js
   :language: javascript
   :lines: 38-114
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 38–39
     - For each question, with its number ``blockIndex``. ``feedbackCheckedState``
       remembers whether "Show feedback" was ticked, so Reset keeps it.
   * - 42
     - Remove the current choices and button panel.
   * - 44–47
     - Make a spare ``<div>`` (not on the page), fill it with the saved HTML,
       and take its children. These are fresh copies of the choices.
   * - 49–56
     - True/false: sort so the choice starting with "t" comes first.
       ``isTrueB - isTrueA`` works because ``true - false`` is ``1`` and
       ``false - true`` is ``-1``, which is what ``.sort`` needs.
   * - 57–59
     - Otherwise, shuffle (unless turned off).
   * - 61
     - Put the choices into the question, in the new order.
   * - 63–65
     - Write the letters, after shuffling, so A is always first.
   * - 67–68
     - One right answer? Then make a radio-button group name that is unique
       to this question **and** this moment. ``Date.now()`` is the time in
       milliseconds. Two identical questions on a page can then never share a
       group.
   * - 70–87
     - For each choice: remove any colours, untick and unlock its button, give
       radio buttons the new group name, and hide its feedback.
   * - 95–102
     - When a choice's button changes, highlight it with ``selected``. For
       radio buttons, un-highlight the others first.
       ``classList.toggle(name, test)`` adds or removes the class to match
       ``test``.
   * - 104–110
     - Clicking anywhere on a choice (not just on the button) picks it. Clicks
       on the ``<label>`` are skipped, because the label already does this
       itself. ``dispatchEvent(new Event("change"))`` fires a ``change``
       event by hand, so lines 95–102 run.
   * - 113
     - Add the buttons (2.4).

2.4 The buttons, and Check
--------------------------

.. literalinclude:: /_ext/multichoice/_static/multichoice.js
   :language: javascript
   :lines: 116-223
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 117–159
     - Make the panel: Check, Reset, a "Show feedback" tick box (inside a
       ``<label>``), and a score badge. The ``style.`` lines set CSS straight
       on the elements. ``.append`` adds several children at once.
   * - 146–148
     - Remember the tick box's state for the next Reset.
   * - 161
     - ``btnScore.onclick = ...`` sets the button's click function. Unlike
       ``addEventListener``, it allows just one function, which is enough
       here because the panel is rebuilt each time.
   * - 162–164
     - The choices, whether to show feedback, and a flag that starts
       ``true`` and becomes ``false`` at the first mistake.
   * - 168
     - Is this choice ticked? ``?.`` is *optional chaining*: if
       ``querySelector`` found nothing (``null``), the result is ``undefined``
       instead of an error. ``|| false`` then turns that into ``false``.
   * - 169
     - Is it a right choice? (``data-correct`` from the Python.)
       *Syntax:* :ref:`data attributes <js-data-attributes>`.
   * - 171–173
     - Every right choice gets ``multichoice-answer``, ticked or not.
   * - 175–181
     - Ticked: green (``multichoice-correct``) if right, red
       (``multichoice-incorrect``) if wrong. A wrong tick spoils the score.
   * - 182–186
     - Not ticked but right: a missed answer, which also spoils the score.
   * - 189–192
     - Show the feedback only for **ticked** choices, and only if "Show
       feedback" is ticked.
   * - 195–202
     - Lock every button, Check and the tick box, and fade the tick box.
   * - 204–213
     - Show "Correct!" in green or "Incorrect" in red. There are no part
       marks: every right choice must be ticked and no wrong one.
   * - 216–218
     - **Reset:** run ``initBlock`` again.
   * - 221
     - Build the question for the first time.

The badge text **"Correct!"** matters. The Print section's ``fullMarks``
function looks for exactly that (see :doc:`fillin_explained`, section 4.2),
so a multichoice question can be the activity in an activitygroup.

----

Part 3 – The CSS (``multichoice.css``)
======================================

.. literalinclude:: /_ext/multichoice/_static/multichoice.css
   :language: css
   :lines: 506-563
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 506–509
     - A chosen choice (``selected``, JS lines 98 and 100).
   * - 520–523
     - A right choice after Check (``multichoice-answer``, JS line 172).
   * - 525–535
     - A ticked right choice is green and a ticked wrong one is red, with a
       thick coloured left edge.
   * - 537–540
     - ``:not(.selected)`` means "doesn't have the class ``selected``". So a
       right choice that **wasn't** ticked gets the "missed" colours.
   * - 542–563
     - ``label::after`` adds a symbol after each choice, from the CSS alone:
       • for an answer, ✓ for a ticked right one, and ✕ for a ticked wrong
       one. (The same ``::after`` trick as in :doc:`classifying_explained`.)

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, mark two choices with ``[x]``. The buttons
   become tick boxes.
#. Add ``:no-shuffle:`` and ``:no-letters:`` to the example.
#. Write a true/false question with ``:torf:``, with ``[ ] False`` written
   first. True is still shown first.
#. ``multichoice.js`` line 211: change ``"Incorrect"`` to ``"Not quite"``.
