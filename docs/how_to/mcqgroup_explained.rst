===================================
How the mcqgroup extension works
===================================

This page explains the ``mcqgroup`` extension. It groups several
:doc:`multichoice <multichoice_explained>` questions into one quiz, shown one
at a time, with navigation, a progress bar and one score. It can also be
written as ``.. multichoicegroup::``.

mcqgroup is built the same way as clozegroup, so read
:doc:`clozegroup_explained` first. This page explains what's **different**,
and shows the code that differs in full.

**How to read this page:**

#. Start with :ref:`mcqgroup-big-picture` and :ref:`mcqgroup-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Try it. Press **Start Quiz** first:

.. mcqgroup::
    :nav-position: both
    :show-instant-feedback:

    .. multichoice::

        Which part of a plant cell makes energy?

        [ ] Chloroplast  | Incorrect. Chloroplasts make sugars by photosynthesis.
        [x] Mitochondria | Correct! Respiration happens in the mitochondria.

    .. multichoice::

        What is the chemical symbol for silver?

        [x] Ag | Correct! Ag comes from the Latin word argentum.
        [ ] S  | Incorrect. S is the symbol for sulfur.
        [ ] Si | Incorrect. Si is the symbol for silicon.

.. code-block:: rst

    .. mcqgroup::
        :nav-position: both
        :show-instant-feedback:

        .. multichoice::

            Which part of a plant cell makes energy?

            [ ] Chloroplast  | Incorrect. Chloroplasts make sugars by photosynthesis.
            [x] Mitochondria | Correct! Respiration happens in the mitochondria.

        .. multichoice::

            What is the chemical symbol for silver?

            [x] Ag | Correct! Ag comes from the Latin word argentum.
            [ ] S  | Incorrect. S is the symbol for sulfur.
            [ ] Si | Incorrect. Si is the symbol for silicon.

The options are the same as clozegroup's: ``:nav-position:``,
``:show-instant-feedback:``, ``:enable-instant-feedback:``,
``:shuffle-questions:`` and ``:num-questions:`` (each also with ``_``).


.. _mcqgroup-big-picture:

The big picture
===============

The overall design matches clozegroup: the Python writes a header, buttons
and navigation around normal multichoice questions, and the JavaScript takes
control of them. These are the differences:

.. list-table::
   :widths: 28 36 36
   :header-rows: 1

   * -
     - clozegroup
     - mcqgroup
   * - Each question's own buttons
     - **Removed** by the JavaScript
     - **Hidden** by the CSS (2.10)
   * - Locking before Start
     - Adds ``disabled`` to gaps, and blocks clicks
     - Switches the radio buttons and tick boxes off (``input.disabled``)
   * - Noticing changes
     - Watching each gap, and polling
     - Listening for the ``change`` event (2.8), which is much simpler
   * - Progress shows
     - Percentage of **gaps** filled
     - Number of **questions** answered, such as ``1 / 2``
   * - Score counts
     - Right **gaps**
     - Right **questions** (1 point each)
   * - Extra tick box
     - None
     - **Show Feedback**: after Check, show each choice's feedback
   * - Instant Feedback marks
     - A question once all its gaps are filled
     - A one-answer question as soon as a choice is picked

The simpler change detection is possible because radio buttons and tick
boxes fire a ``change`` event when they're clicked, and that event bubbles up
to the group. Words dropped into cloze gaps don't fire any such event.


.. _mcqgroup-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``mcqgroup.py`` lines 136–151) reads the options and builds the
   multichoice questions inside as normal.
#. ``visit`` and ``depart`` write the header, buttons and navigation around
   them (lines 60–118).

B. When a student opens the page
--------------------------------

3. ``multichoice.js`` sets up each question as usual. Its buttons are there
   but hidden by ``mcqgroup.css``.
4. ``mcqgroup.js`` chooses and numbers the questions, shows the first, and
   switches off every choice (lines 336–346).

C. During the quiz
------------------

5. **Start Quiz** switches the choices on (lines 351–367).
6. Each time a choice is picked, the ``change`` listener updates the
   highlighting and the progress, and with Instant Feedback marks the
   question (lines 522–605).
7. **Check Group Answers** colours every choice and shows the score (lines
   417–466).
8. **Show Feedback** shows the feedback once checked (lines 254–279 and
   471–473).
9. **Reset Group** clears the answers (lines 496–513).

----

Part 1 – The Python (``mcqgroup.py``)
=====================================

The Python is almost the same as ``clozegroup.py`` (see
:doc:`clozegroup_explained`, Part 1). The differences:

.. literalinclude:: /_ext/mcqgroup/mcqgroup.py
   :language: python
   :lines: 86-96
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 87
     - The Start button says "Start Quiz".
   * - 89
     - A **Show Feedback** tick box, always there.
   * - 92–94
     - The **Instant Feedback** tick box, if wanted. ``checked="checked"``
       ticks it at the start.

.. literalinclude:: /_ext/mcqgroup/mcqgroup.py
   :language: python
   :lines: 136-151
   :lineno-match:

Line 139 means that using ``:enable-instant-feedback:`` also **shows** the
tick box, even if ``:show-instant-feedback:`` wasn't written. (In
clozegroup, both are needed.)

``setup`` registers the directive under two names (lines 176–177), so
``.. mcqgroup::`` and ``.. multichoicegroup::`` do exactly the same thing.

----

Part 2 – The JavaScript (``mcqgroup.js``)
=========================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–622
     - The group. Explained below.
   * - 624–747
     - The Full screen button, the same as ``fillin.js``
       (:ref:`fillin-part-3`).

2.1 Helpers
-----------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 1-28
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 4–9
     - Shuffle an array (Fisher–Yates).
   * - 11–17
     - Write A, B, C into the letter ``<span>`` elements, as in
       ``multichoice.js``.
   * - 19–28
     - Shuffle one question's choices and re-letter them. ``[...list]`` is
       the *spread* syntax: it turns the list of elements into a real array,
       like ``Array.from(list)``.
       *Syntax:* :ref:`spread <js-destructuring>`.

2.2 Finding the parts
---------------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 30-74
   :lineno-match:

The same job as clozegroup's section 2.2: find the group's parts, read the
settings, and set up the state. ``feedback`` (line 49) is the new Show
Feedback tick box. Note the comment on lines 34–37: unlike clozegroup, this
group **doesn't** remove each question's buttons.

2.3 Choosing and numbering the questions
----------------------------------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 76-118
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 77
     - All the multichoice questions in the group.
   * - 79–85
     - Shuffle them if wanted, or if only some are to be used.
   * - 87–90
     - The questions in use: the first few, or all of them.
   * - 92–95
     - Show the ones in use and hide the rest. ``activeBlocks.includes(b)``
       is ``true`` if ``b`` is in the list. ``display = ""`` removes the
       setting, so the CSS decides.
   * - 97–110
     - Mark each one in use and give it a heading, "Question 1",
       "Question 2" ...
   * - 112–113
     - Write the number of questions as the score's total and in
       "Question 1 of ...".
   * - 115–117
     - If fewer questions are now in use, make sure ``currentIndex`` is still
       one of them.

2.4 Locking and showing
-----------------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 120-141
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 120–126
     - Switch off every radio button and tick box. The selector
       ``input[type='radio'],input[type='checkbox']`` means "inputs whose
       ``type`` is ``radio``, **or** inputs whose ``type`` is ``checkbox``".
       The comma means *or* in a selector.
   * - 128–136
     - Switch them back on, except in questions already marked
       (``data-checked``).
   * - 138–141
     - Lock or unlock the two tick boxes.

``render`` (lines 143–181) shows one question or all of them, exactly as in
:doc:`clozegroup_explained`, section 2.5.

2.5 Progress and score
----------------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 183-252
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 183
     - ``forceScore`` is ``false`` unless ``true`` is passed (after Check).
   * - 188–192
     - A question counts as answered if **any** of its inputs is ticked.
       ``.some`` is ``true`` if the test passes for at least one item.
       *Syntax:* :ref:`.some <js-array-methods>`.
   * - 194–200
     - Should this question be scored? Only after Check, with Instant
       Feedback, or once it's been marked. And only if it's answered.
   * - 202–215
     - **One right answer:** find the ticked input (``input:checked`` is a
       selector for ticked inputs), then its choice. A point if that choice
       is right. ``?.`` (*optional chaining*) gives ``undefined`` instead of
       an error if no choice is found.
   * - 216–229
     - **Several right answers:** a point only if **every** choice is
       ticked if right and unticked if wrong. Line 223 compares two
       ``true``/``false`` values: "ticked?" ``===`` "right?".
   * - 232–235
     - Progress text, such as ``1 / 2``.
   * - 237–242
     - The bar's width as a percentage. The template literal contains a
       ternary, so it's 0% if there are no questions.
       *Syntax:* :ref:`template literals <js-strings>`,
       :ref:`ternary <js-ternary>`.
   * - 244–251
     - Show the score only after Check or with Instant Feedback.

2.6 Showing feedback
--------------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 254-279
   :lineno-match:

For each choice in each question, show its feedback only if **all** of these
are true: the question has been marked, Show Feedback is ticked, and the
choice was picked **or** is a right answer. So after Check, students see why
their choice was wrong **and** why the right one is right.

2.7 Resetting
-------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 287-346
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 288–290
     - Not checked any more. Choose and number the questions again.
   * - 292–315
     - For every question: forget it was marked, untick every input, remove
       every colour, and hide every feedback.
   * - 317–322
     - Shuffle its choices again, if it shuffles.
   * - 325–330
     - Switch Check off, show a score of 0, go back to the first question,
       and redraw.
   * - 336–346
     - When the page loads: choose the questions, untick Show Feedback,
       reset, and switch every choice off until Start. Instant Feedback is
       left as the HTML set it.

2.8 Start, navigation and the view
----------------------------------

Lines 351–412 work as in clozegroup (:doc:`clozegroup_explained`, section
2.10). **Start Quiz** resets the answers, switches the choices on, locks the
tick boxes, and swaps which of Start and Check is switched on. The navigation
buttons change ``currentIndex``, and the toggle flips between one question
and all of them.

2.9 Check, the tick boxes, and Reset
------------------------------------

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 417-513
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 419–427
     - Mark the group as checked, unlock the tick boxes, and swap the Start
       and Check buttons.
   * - 429–437
     - For each question, mark it as checked and switch its inputs off.
   * - 439–460
     - Colour each choice: a ticked one green or red, and an unticked right
       one as "the answer". These are multichoice's own classes, so
       ``multichoice.css`` supplies the colours.
   * - 463–464
     - Show feedback (if wanted) and the final score.
   * - 471–473
     - Ticking Show Feedback shows or hides the feedback straight away.
   * - 478–491
     - Unticking Instant Feedback during the quiz switches the choices back
       on (Instant Feedback locks each question as it's answered). Either
       way, update the score and feedback.
   * - 496–512
     - **Reset Group:** not started, Start switched on, Show Feedback
       unticked, answers cleared, choices switched off.

2.10 Picking a choice
---------------------

This one listener on the whole group replaces clozegroup's watching and
polling.

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.js
   :language: javascript
   :lines: 515-622
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 522–523
     - A ``change`` anywhere in the group. It bubbles up from whichever input
       changed. ``e.target`` is that input.
       *Syntax:* :ref:`event delegation <js-delegation>`.
   * - 525–531
     - Not a radio button or tick box? Ignore it. ``.matches(selector)`` is
       ``true`` if the element fits the selector.
   * - 533–538
     - The group's own two tick boxes are inputs too, so ignore them here.
   * - 540
     - Before Start? Ignore it.
   * - 542–550
     - Find the question. If it's already marked, ignore the change.
   * - 552–561
     - Highlight the ticked choices with ``selected``. ``!!`` turns the
       result into a real ``true`` or ``false``.
   * - 566–602
     - With Instant Feedback, a one-answer question is marked **at once**:
       it's flagged as checked, the picked choice turns green or red, its
       radio buttons are switched off, and the feedback is shown (if
       wanted). Several-answer questions wait for Check, because there's no
       way to know when the student has finished ticking.
   * - 604
     - Update the progress and score.
   * - 610–617
     - **Back to Top:** scroll smoothly to the top of the group.
   * - 619–620
     - Draw the first view.

----

Part 3 – The CSS (``mcqgroup.css``)
===================================

.. literalinclude:: /_ext/mcqgroup/_static/mcqgroup.css
   :language: css
   :lines: 280-286
   :lineno-match:

Inside a group (``.mcqgroup-block``), each multichoice question's own panel,
Check and Reset buttons, feedback tick box and score badge are hidden. The
group's buttons do their jobs instead.

The rest of the file styles the header, progress bar and navigation, and
repeats some multichoice styling so the questions look right inside the
group.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change ``.. mcqgroup::`` to
   ``.. multichoicegroup::``. Nothing changes.
#. Add ``:enable-instant-feedback:`` to the example, and answer the first
   question.
#. ``mcqgroup.js`` line 109: change ``Question`` to ``Q``.
#. Delete lines 280–286 of ``mcqgroup.css`` (keep a copy), and see each
   question's own buttons appear inside the group.
