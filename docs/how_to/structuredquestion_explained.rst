==========================================
How the structuredquestion extension works
==========================================

This page explains the ``structuredquestion`` extension, which makes
exam-style questions: a question with parts, a box to type each answer, a
model answer to reveal, and buttons to mark yourself.

**How to read this page:**

#. Start with :ref:`sq-big-picture` and :ref:`sq-step-by-step`. They explain
   what happens without much code.
#. Then work through the code. Every function is shown **in full, with the
   same line numbers as the real file**, followed by a table that explains
   each line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`speak_role_explained` and :doc:`activitygroup_explained` first.
This page uses the visit/depart idea explained in the activitygroup page.

Try it:

.. structuredquestion:: Data Representation
    :total-marks: 2
    :category: Computer Science

    .. subquestion:: Binary Conversion
        :marks: 2

        Convert the decimal number **13** into 8-bit binary.

        .. model-answer::
            The binary equivalent is **00001101**. *(2 marks)*

        .. marking-guidance::
            - 1 mark for correct representation (1101).
            - 1 mark for full 8-bit padding (00001101).

.. code-block:: rst

    .. structuredquestion:: Data Representation
        :total-marks: 2
        :category: Computer Science

        .. subquestion:: Binary Conversion
            :marks: 2

            Convert the decimal number **13** into 8-bit binary.

            .. model-answer::
                The binary equivalent is **00001101**. *(2 marks)*

            .. marking-guidance::
                - 1 mark for correct representation (1101).
                - 1 mark for full 8-bit padding (00001101).

Unlike the other question extensions, this one is made of **five
directives** that fit inside each other:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Directive
     - What it is
   * - ``structuredquestion``
     - The whole question. Its title follows the ``::``. Options:
       ``:total-marks:`` and ``:category:`` (a coloured label).
   * - ``stimulus``
     - Optional background material, such as a scenario.
   * - ``subquestion``
     - One part of the question. Its title follows the ``::``. Option:
       ``:marks:``.
   * - ``model-answer``
     - The model answer, hidden until revealed.
   * - ``marking-guidance``
     - How marks are given, also hidden until revealed.


.. _sq-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. structuredquestion::                     Data Representation   Marks: 0 / 2
         .. subquestion::                         Binary Conversion (2 marks)
            .. model-answer::                     [ type answer here      ]
            .. marking-guidance::                 [Show Model Answer ...]
            │                                           │ click
            ▼                                           ▼
      structuredquestion.py                       structuredquestion.js
      each directive becomes a       ── HTML ──▶  shows the hidden answers,
      node; visit/depart write                    and adds up the marks
      the opening and closing                     chosen with the 0 1 2
      tags around its contents                    buttons

There is **no automatic marking**. The student compares their answer with
the model answer and gives themselves a mark. The JavaScript only shows and
hides things, and adds up the marks.

The HTML for one sub-question looks like this (shortened):

.. code-block:: html

    <div class="sq-subquestion" data-marks="2" data-user-score="0">
      <div class="sq-sub-header">Binary Conversion (2 marks)</div>
      <div class="sq-sub-body">
        Convert the decimal number 13 into 8-bit binary.
        <div class="sq-answer-drawer hidden"> ...Model Answer... </div>
        <div class="sq-answer-drawer hidden"> ...Marking Guidance... </div>
      </div>
      <div class="sq-workspace">
        <textarea class="sq-textarea"></textarea>
        <button class="sq-btn sq-toggle-ans-btn">Show Model Answer &amp; Self-Grading</button>
        <div class="sq-self-grade hidden">
          <button class="sq-score-btn" data-score="0">0</button>
          <button class="sq-score-btn" data-score="1">1</button>
          <button class="sq-score-btn" data-score="2">2</button>
        </div>
      </div>
    </div>

The class ``hidden`` is the key. CSS hides anything with it, so JavaScript
shows or hides the answers just by removing or adding that class.


.. _sq-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. Each of the five directives makes its own node (``structuredquestion.py``
   lines 72–144). The outer ones use ``nested_parse``, so Sphinx builds the
   directives inside them as normal.
#. When writing HTML, each node's ``visit`` function writes its opening tags
   and its ``depart`` function writes the closing tags (lines 157–289).
#. Leaving each sub-question, ``depart_subquestion_node`` adds the text box,
   the Show button and one mark button for each possible mark (lines
   224–255).

B. When a student opens the page
--------------------------------

4. Each question's total is set to 0 (``structuredquestion.js`` lines
   114–124).
5. Three listeners on the whole page wait for clicks, typing and key presses
   (lines 14, 61, 131 and 140).

C. When the student uses the question
-------------------------------------

6. **Show Model Answer:** the hidden drawers and mark buttons appear (lines
   14–56).
7. **A mark button:** it is highlighted, the sub-question remembers the mark,
   and the question's total is added up again (lines 61–109).

The rest of the page goes through this code in full.

----

Part 1 – The Python (``structuredquestion.py``)
===============================================

1.1 Five node types
-------------------

.. literalinclude:: /_ext/structuredquestion/structuredquestion.py
   :language: python
   :lines: 47-64
   :lineno-match:

One node type for each directive. ``pass`` means "nothing extra": each class
only exists so Sphinx can tell the parts apart.

1.2 The directives
------------------

.. literalinclude:: /_ext/structuredquestion/structuredquestion.py
   :language: python
   :lines: 72-144
   :lineno-match:

All five directives follow the same pattern: make a node, store any settings
on it, then use ``nested_parse`` to build the content inside it.

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 74
     - The directive needs **one argument**: the text after the ``::``, such
       as ``Data Representation``.
   * - 75
     - The argument may contain spaces. Without this, ``Data
       Representation`` would be read as two arguments.
   * - 77–80
     - The options. ``positive_int`` only accepts a whole number above 0.
   * - 85–87
     - Store the title, the total marks (0 if not given) and the category
       on the node.
   * - 89
     - Build the content inside this node as normal RST. That's how the
       ``stimulus`` and ``subquestion`` directives inside get built. (See
       ``nested_parse`` in :doc:`activitygroup_explained`, section 1.5.)
   * - 94–102
     - ``stimulus``: no options. Just make a node and build its content.
   * - 105–122
     - ``subquestion``: like ``structuredquestion``, with a title and a
       ``:marks:`` option (1 if not given).
   * - 125–144
     - ``model-answer`` and ``marking-guidance``: like ``stimulus``.

1.3 The question's HTML
-----------------------

As in activitygroup, each node has a ``visit`` function (writes the opening
tags) and a ``depart`` function (writes the closing tags). Sphinx writes the
node's contents in between.

.. literalinclude:: /_ext/structuredquestion/structuredquestion.py
   :language: python
   :lines: 157-198
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 158–159
     - Make the title and category safe for HTML.
   * - 161
     - The category label, or empty text if there isn't a category.
   * - 163–178
     - Open the question's ``<div>`` with ``data-total-marks``, then write
       the header: the title, the category label, and the score tracker
       ``Marks: 0 / 2``. The ``0`` is in its own ``<span class="sq-user-score">``
       so the JavaScript can change it.
   * - 181–182
     - Leaving the question: close its ``<div>``.
   * - 190–198
     - The stimulus: a box with a label, around its content.

1.4 The sub-question's HTML
---------------------------

.. literalinclude:: /_ext/structuredquestion/structuredquestion.py
   :language: python
   :lines: 206-255
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 210
     - "1 mark" or "2 marks": use the plural unless it's exactly 1.
   * - 212–221
     - Open the sub-question with ``data-marks`` and ``data-user-score="0"``
       (the mark given so far), write the header, and open the body. The
       prompt, model answer and marking guidance are written inside the body
       by Sphinx.
   * - 224–231
     - Leaving the sub-question: make one mark button for each mark from 0
       up to the maximum. ``range(marks + 1)`` gives 0, 1, 2 for a 2-mark
       question. ``"".join(...)`` joins the buttons into one piece of HTML.
       Each button stores its mark in ``data-score``.
   * - 233–255
     - Close the body, then add the workspace: a label, the ``<textarea>``
       (a box for several lines of typing), the Show button, and the mark
       buttons inside a ``<div>`` that starts with the class ``hidden``.
       ``aria-expanded`` tells screen readers whether the answers are shown.
       ``&amp;`` is how ``&`` is written inside HTML.

1.5 The model answer and marking guidance
-----------------------------------------

.. literalinclude:: /_ext/structuredquestion/structuredquestion.py
   :language: python
   :lines: 263-289
   :lineno-match:

Each one is a ``<div class="sq-answer-drawer hidden">`` around its content,
with a label. The class ``hidden`` means it starts out hidden. The two
``</div>`` in each ``depart`` close the two ``<div>`` tags opened in
``visit``.

1.6 Page assets and ``setup``
-----------------------------

.. literalinclude:: /_ext/structuredquestion/structuredquestion.py
   :language: python
   :lines: 299-339
   :lineno-match:

The page-assets block is the same as in every extension (see
:doc:`speak_role_explained`, section 1.2). The marker is ``sq-container``
(line 164). ``setup`` registers all five node types with their visit and
depart functions (lines 317–321), and all five directives (lines 327–331).
All five node types are left out of PDF and plain-text builds, as explained
in :doc:`fillin_explained` (section 1.5).

----

Part 2 – The JavaScript (``structuredquestion.js``)
===================================================

The file has two sections:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–148
     - The question: show and hide, marking, totals. Explained below.
   * - 150–278
     - The Full screen button. Like ``fillin.js`` (see :ref:`fillin-part-3`),
       with three small changes explained in 2.6.

There's **no Print section**, so a structured question can't report "full
marks". It can be a *question* inside an activitygroup, but not the
*activity*.

This section uses ``function (event) { ... }`` where other extensions use
arrow functions, such as ``(event) => { ... }``. They work the same here.
See :ref:`js-functions`.

2.1 Two small helpers
---------------------

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 1-9
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1
     - Run everything once the page has loaded (the function ends on line
       148).
   * - 3–5
     - Find the sub-question an element is inside. ``.closest`` climbs up
       from the element until it finds a match.
       *Syntax:* :ref:`the DOM <js-dom>`.
   * - 7–9
     - Find the whole question an element is inside.

2.2 Show and hide the model answer
----------------------------------

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 14-56
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 14
     - One click listener for the **whole page**, not one per button.
       *Syntax:* :ref:`event delegation <js-delegation>`.
   * - 15–16
     - Was the click on a Show button? If not, ignore it.
   * - 18–19
     - Find that button's sub-question.
   * - 21–22
     - Find the sub-question's two drawers and its mark buttons.
   * - 24–27
     - No drawers? Warn in the console and stop.
   * - 29
     - Decide which way to go. If the first drawer is hidden now, show
       everything. If not, hide everything. So the same button both shows and
       hides.
   * - 31–37
     - Show or hide every drawer by removing or adding the class ``hidden``.
   * - 39–45
     - The same for the mark buttons.
   * - 47–55
     - Change the button's words, add or remove the class ``active`` (which
       colours it), and update ``aria-expanded`` for screen readers.

2.3 Giving a mark
-----------------

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 61-83
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 61–63
     - Another page-wide click listener. Was the click on a mark button?
   * - 65–66
     - Find its sub-question.
   * - 68–73
     - Remove ``active`` from all of this sub-question's mark buttons, then
       add it to the one clicked. Only one is highlighted at a time.
   * - 75
     - Read the mark from the button's ``data-score``. It's text, so
       ``parseInt(text, 10)`` turns it into a whole number (the ``10`` means
       base 10).
       *Syntax:* :ref:`data attributes <js-data-attributes>`.
   * - 76–79
     - ``Number.isNaN`` is ``true`` if it wasn't a number (*NaN* means "Not a
       Number"). Then warn and stop.
   * - 81
     - Store the mark on the sub-question, in ``data-user-score``. Setting
       ``dataset.userScore`` writes the attribute. ``String(score)`` turns
       the number back into text, because attributes are always text.
   * - 82
     - Add up the question's total again.

**Storing the mark on the page.** There's no variable holding the marks.
Each sub-question carries its own mark in ``data-user-score``, and 2.4 reads
them all back. Keeping the state in the HTML like this means there's nothing
to get out of step.

2.4 Adding up the total
-----------------------

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 88-124
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 89–90
     - Find the whole question.
   * - 92–93
     - Start the total at 0 and find all its sub-questions.
   * - 95–103
     - For each sub-question, read its ``data-user-score``. If it's there and
       is a number, add it to the total. ``+=`` means "add to".
   * - 105–108
     - Write the total into the ``sq-user-score`` ``<span>`` in the header.
   * - 114–124
     - When the page loads, give every sub-question a mark of ``"0"`` if it
       doesn't have one, then set each total. (The Python already writes
       ``data-user-score="0"``, so this is a safety net.)

2.5 Typing, and the keyboard
----------------------------

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 131-148
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 131–135
     - The ``input`` event fires each time something is typed. When it's in
       an answer box, copy what's typed (``value``) into the box's text
       (``textContent``). What's typed into a box isn't part of the page's
       HTML, so some browsers leave it out when printing. Copying it in makes
       it print.
   * - 140–147
     - Make the mark buttons work with the keyboard: on a mark button,
       **Enter** or **Space** clicks it. ``preventDefault`` stops Space
       scrolling the page.

2.6 The Full screen button
--------------------------

Lines 150–278 match ``fillin.js`` (:ref:`fillin-part-3`), except for these
changes:

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 156-159
   :lineno-match:

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.js
   :language: javascript
   :lines: 191-194
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 156
     - The prefix is ``sq``, so class names are ``sq-fs-btn`` and so on.
   * - 157
     - No groups to skip (empty text).
   * - 158
     - Which elements get a toolbar. The question's class is
       ``sq-container``, not ``sq-block``, so it is written out here and
       used on line 274.
   * - 191–194
     - A ``MutationObserver`` watches an element and runs a function when its
       contents change. If anything else gets put first in the question, the
       toolbar is moved back to the top.

----

Part 3 – The CSS (``structuredquestion.css``)
=============================================

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.css
   :language: css
   :lines: 285-287
   :lineno-match:

This one rule does all the hiding. Anything with the class ``hidden`` isn't
shown, and ``!important`` makes sure no other rule can override it.

.. literalinclude:: /_ext/structuredquestion/_static/structuredquestion.css
   :language: css
   :lines: 211-216
   :lineno-match:

The chosen mark button turns green when JavaScript adds ``active`` (JS line
73).

The print rules (from line 310) take a different approach from fillin's.
Instead of moving one question to the top of the page, they hide everything
that isn't part of a structured question, so **all** the structured
questions on a page print together. The comment above them (lines 293–308)
explains how.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. ``structuredquestion.py`` line 239: change the placeholder text in the
   answer box.
#. ``structuredquestion.py`` line 193: change ``Scenario / Stimulus`` to
   ``Background``.
#. ``structuredquestion.js`` line 48: change the words shown when the answers
   are open.
#. ``structuredquestion.css`` line 212: change the chosen mark's colour.
