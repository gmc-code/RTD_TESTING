===================================
How the classifying extension works
===================================

This page explains the ``classifying`` extension. Each line is an item and
its category. Students choose a category for each item from a drop-down
list, then press Check.

**How to read this page:**

#. Start with :ref:`classifying-big-picture` and
   :ref:`classifying-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`fillin_explained` first: this page builds on it.

Try it:

.. classifying::

   + (Addition / Concatenation): Operators
   list (Sequential collection): Data Structures
   == (Equality comparison): Operators
   dict (Key-value mapping): Data Structures
   tuple (Immutable sequence): Data Structures

.. code-block:: rst

    .. classifying::

       + (Addition / Concatenation): Operators
       list (Sequential collection): Data Structures
       == (Equality comparison): Operators
       dict (Key-value mapping): Data Structures
       tuple (Immutable sequence): Data Structures

Each line is ``item: category``, split at the **last** colon. The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:bins:``
     - The categories, separated by commas, in the order to list them. By
       default, the categories are collected from the lines and sorted A to Z.
   * - ``:instructions:``
     - The line above the question.
   * - ``:theme: light``
     - A pale grey background instead of white, or one of the colour themes
       ``dark``, ``auto``, ``ocean``, ``forest``, ``sunset`` and ``contrast``
       (the same as cloze and flashcards).
   * - ``:nosort:`` or ``:sort: false``
     - Keep the items in the order written, instead of shuffling them.
   * - ``:solution: false``
     - Hide the Solution button.
   * - ``:delimiter:`` or ``:sep:``
     - Split each line at something other than a colon, such as ``=>``.


.. _classifying-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. classifying::                            list (Sequential ...)  [-- Select Bin -- ▼]
         list (...): Data Structures              == (Equality ...)      [-- Select Bin -- ▼]
         == (...): Operators                            │
            │                                           │ chooses, presses Check
            ▼                                           ▼
      classifying.py (Python)                     classifying.js (JavaScript)
      splits each line into item and   ── HTML ─▶ shuffles the rows, compares
      category, numbers the categories,           each choice with its
      and writes a drop-down per item             data-correct-bin, colours
      with data-correct-bin                       each row, shows a score

The Python numbers the categories (``0``, ``1`` ...), and each drop-down
stores the number of the right category in ``data-correct-bin``. Here is one
row (shortened):

.. code-block:: html

    <div class="classifying-line">
      <span class="classifying-code">list (Sequential collection)</span>
      <div class="classifying-indent-controls">
        <select class="sorting-select" data-correct-bin="0">
          <option value="">-- Select Bin --</option>
          <option value="0">Data Structures</option>
          <option value="1">Operators</option>
        </select>
      </div>
    </div>

Each ``<option>``'s ``value`` is the category's number, so checking an answer
is just comparing two numbers (written as text).

Unlike fillin, **the Python writes the buttons too** (Check, Solution and
Reset). The JavaScript only has to find them and make them work.


.. _classifying-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. For each ``.. classifying::``, Sphinx calls ``run`` (``classifying.py``
   lines 95–209).
#. Each line is split into an item and a category (lines 110–128).
#. The categories are put in order and numbered, and each item is given its
   category's number (lines 131–142).
#. The items are shuffled, unless ``:nosort:`` was used (lines 153–162).
#. The HTML is written: one row and drop-down per item, then the buttons
   (lines 171–208).

B. When a student opens the page
--------------------------------

6. For each question, ``classifying.js`` finds the buttons and shuffles the
   rows again (lines 18–32).

C. When the student presses a button
------------------------------------

7. **Check:** each drop-down is compared with its ``data-correct-bin``. Each
   row turns green or red, and a score message appears (lines 35–86).
8. **Solution:** every drop-down is set to the right answer (lines 89–113).
9. **Reset:** everything is cleared and the rows are shuffled again (lines
   116–140).

----

Part 1 – The Python (``classifying.py``)
========================================

1.1 A node that writes nothing itself
-------------------------------------

.. literalinclude:: /_ext/classifying/classifying.py
   :language: python
   :lines: 42-54
   :lineno-match:

Here ``visit`` and ``depart`` do **nothing**. That's because this extension
builds all of its HTML in ``run`` and puts it inside the node as a ``raw``
node (line 208). Sphinx writes the raw HTML as it is, between the empty
``visit`` and ``depart``. This is a different way of doing the same job as
fillin. ``skip_node`` (lines 45–47) leaves the question out of builds that
aren't web pages, such as a PDF (see :doc:`fillin_explained`, section 1.1).

1.2 The options, and showing roles inside items
-----------------------------------------------

.. literalinclude:: /_ext/classifying/classifying.py
   :language: python
   :lines: 56-93
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 59–68
     - The options the directive accepts.
   * - 70
     - ``@staticmethod`` means this function belongs to the class but doesn't
       need ``self``.
   * - 71–73
     - Items can contain RST roles, such as ``:process:`input```. Because the
       HTML is built by hand, Sphinx doesn't process these, so this function
       does. The pattern matches a colon, a name, a colon, then text in
       backticks, and captures the name and the text.
   * - 75–76
     - Where the last match ended, and a list of HTML pieces.
   * - 78
     - ``finditer`` finds each match in turn.
   * - 79–80
     - Keep the plain text before the match, made safe for HTML.
   * - 82–89
     - Write the role as a ``<span>`` with classes named after the role (so
       CSS can colour it), holding the text in ``<code>``.
   * - 90
     - Remember where this match ended.
   * - 92–93
     - Keep the text after the last match, and join everything.

1.3 Reading the lines
---------------------

.. literalinclude:: /_ext/classifying/classifying.py
   :language: python
   :lines: 95-142
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 97
     - The content lines, trimmed, with blank lines left out.
   * - 99–100
     - No lines? Give back nothing.
   * - 103–104
     - The separator: ``:delimiter:``, otherwise ``:sep:``, otherwise empty
       (meaning "use the last colon").
   * - 110–120
     - For each line: with a separator, split at its **first** appearance.
       Otherwise split at the **last** colon. ``rsplit(":", 1)`` splits from
       the right, once, so a colon inside the item (such as in a role) is
       left alone. A line with neither is skipped (``continue``).
   * - 122–125
     - Trim both parts and keep them as a small dictionary.
   * - 127–128
     - Keep a list of the categories, each once, in the order first seen.
   * - 131–135
     - The category names: from ``:bins:`` if given (split at commas), or the
       collected categories sorted A to Z, ignoring capitals.
       ``lambda s: s.lower()`` is a tiny one-line function, used here as the
       sorting key.
   * - 138–142
     - For each item, find its category's position in the list:
       ``bin_names.index(category)``. That number is the right answer. If the
       category isn't in the list (a typing mistake in ``:bins:``), use 0.

**Example:** the categories are ``Data Structures`` and ``Operators``, so
``Data Structures`` is 0 and ``Operators`` is 1. The item ``list`` gets 0.

1.4 Options and shuffling
-------------------------

.. literalinclude:: /_ext/classifying/classifying.py
   :language: python
   :lines: 145-168
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 145–151
     - The theme and the instructions, with defaults.
   * - 153–157
     - Shuffle unless ``:nosort:`` was used or ``:sort:`` says ``false``,
       ``no`` or ``0``.
   * - 159–160
     - Shuffle the items now, when the site is built.
   * - 162
     - Remember the choice as ``"true"`` or ``"false"`` for the HTML, so the
       JavaScript knows whether to shuffle again.
   * - 165–168
     - Show the Solution button unless ``:solution:`` says ``false``, ``no``,
       ``0`` or ``off``.

1.5 Writing the HTML
--------------------

.. literalinclude:: /_ext/classifying/classifying.py
   :language: python
   :lines: 171-209
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 171–173
     - Open the question, write the instructions, and open the container with
       ``data-shuffle``. The question's outer ``<div>`` gets ``theme-`` and the
       theme's name, such as ``theme-white``, for the CSS to colour.
   * - 175–183
     - For each item, start a row: the item (with any roles turned into HTML)
       and a ``<select>`` holding the right category's number in
       ``data-correct-bin``. The ``f'''...'''`` is a string that can run over
       several lines.
   * - 185–186
     - One ``<option>`` per category, numbered from 0. ``enumerate`` gives
       each name with its number.
   * - 188–193
     - Close the row, and after the last row, close the container.
   * - 196
     - The Solution button's HTML, or nothing if it's turned off.
   * - 198–206
     - The buttons: Check, Solution (if wanted), Reset, and an empty badge
       for the score. Then close the question.
   * - 208
     - Put all the HTML inside the node as a ``raw`` node. ``+=`` adds it as
       a child.

1.6 Page assets and ``setup``
-----------------------------

Lines 214–245 are the same as in every extension (see
:doc:`speak_role_explained`, section 1.2). The marker is
``classifying-block`` (line 171).

----

Part 2 – The question (``classifying.js`` lines 1–142)
======================================================

``classifying.js`` has three sections:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–142
     - The question. Explained below.
   * - 144–273
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`),
       with the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6).
   * - 274–379
     - Print and activitygroup support. Identical to ``fillin.js``, apart
       from the name: see :ref:`fillin-part-4`.

2.1 Shuffling rows in the browser
---------------------------------

.. literalinclude:: /_ext/classifying/_static/classifying.js
   :language: javascript
   :lines: 1-16
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1–2
     - Once the page has loaded, find every classifying question.
   * - 5–6
     - ``shuffleRows`` takes the container and makes a real array of its rows.
   * - 9–12
     - The *Fisher–Yates* shuffle, the standard fair way to shuffle: count down
       from the last row, swapping each with a random earlier one (or
       itself). Line 11 swaps two items in one line.
       *Syntax:* :ref:`destructuring <js-destructuring>`.
   * - 15
     - Put each row back at the end of the container, in the new order.
       ``appendChild`` on something already on the page **moves** it, so
       this rearranges the rows.

2.2 Setting up each question
----------------------------

.. literalinclude:: /_ext/classifying/_static/classifying.js
   :language: javascript
   :lines: 18-32
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 18
     - For each question (to line 141)...
   * - 19–23
     - Find the buttons, the score badge and the container. The Python wrote
       them, so they only need finding.
   * - 25
     - If anything essential is missing, stop for this question. ``||``
       means *or*.
   * - 27
     - Shuffle unless ``data-shuffle`` says ``"false"``. ``!==`` means "is
       not".
   * - 30–32
     - Shuffle now. So the order changes each time the page is opened, not
       only each time the site is built.

2.3 Check
---------

.. literalinclude:: /_ext/classifying/_static/classifying.js
   :language: javascript
   :lines: 35-86
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 36–37
     - Mark the question as done and switch Check off.
   * - 39–40
     - Find all the drop-downs and all the rows. Each row has one drop-down,
       in the same order, so drop-down number ``idx`` belongs to row number
       ``idx``.
   * - 42–44
     - Counters: how many items, how many right, and whether every one was
       answered.
   * - 46
     - For each drop-down, with its number ``idx``...
   * - 47–49
     - Its row, what was chosen, and the right answer from
       ``data-correct-bin``. Both are text, such as ``"0"``.
   * - 51–53
     - Nothing chosen? Remember that not everything was answered.
   * - 55
     - Lock the drop-down.
   * - 57–64
     - Right: count it, and give the row the class ``correct-line``. Wrong:
       give it ``incorrect-line``. Each removes the other class first.
   * - 67
     - The score as a percentage (0 if there are no items).
       *Syntax:* :ref:`ternary <js-ternary>`.
   * - 69–70
     - Clear any colour from before, and show the badge.
   * - 72–81
     - 100%: "Perfect!" in green. 50% or more: "Getting Close!" in amber.
       Otherwise: "Try Again!" in red.
       *Syntax:* :ref:`template literals <js-strings>`.
   * - 83–85
     - If anything was left blank, add "(Incomplete)". ``+=`` adds text to
       the end.

The word **"Perfect!"** matters. The Print section's ``fullMarks`` function
(see :doc:`fillin_explained`, section 4.2) looks for it to decide whether to
tell an activitygroup the question is finished.

2.4 Solution
------------

.. literalinclude:: /_ext/classifying/_static/classifying.js
   :language: javascript
   :lines: 88-113
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 89
     - Only if there is a Solution button (it can be turned off).
   * - 91–92
     - Mark as done and switch Check off.
   * - 97–106
     - For each drop-down, choose the right answer by setting its ``value``,
       lock it, and turn its row green.
   * - 108–111
     - Show "Solution Revealed" in green.

The Solution button's class, ``classifying-btn-solution``, matches the
Print section's ``ANSWER`` pattern. So pressing it tells an activitygroup
"answer shown" (see :doc:`activitygroup_explained`).

2.5 Reset
---------

.. literalinclude:: /_ext/classifying/_static/classifying.js
   :language: javascript
   :lines: 115-143
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 117–118
     - Mark as not done, and switch Check back on.
   * - 123–126
     - Empty and unlock every drop-down. ``value = ""`` selects
       "-- Select Bin --".
   * - 128–130
     - Remove the green and red from every row.
   * - 132–134
     - Hide and empty the score badge.
   * - 137–139
     - Shuffle the rows again.
   * - 142
     - End of the function from line 1. There's no ``;`` here, but the next
       section starts with ``;``, which keeps the two apart (see
       :ref:`js-iife`).

----

Part 3 – The CSS (``classifying.css``)
======================================

.. literalinclude:: /_ext/classifying/_static/classifying.css
   :language: css
   :lines: 469-505
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 469–477
     - A row with ``correct-line`` (JS line 60) gets a green background and
       border. One with ``incorrect-line`` (JS line 63) gets red.
   * - 480–486
     - Settings for the ✓ or ✗ after each item.
   * - 492–495
     - ``::after`` adds content **after** an element, from the CSS alone. So
       the ✓ is added by CSS, not by JavaScript or HTML. It appears whenever
       the row has ``correct-line``.
   * - 501–505
     - The same with ✗ for ``incorrect-line``.

This is a neat trick: JavaScript only adds a class, and CSS adds both the
colour **and** the symbol.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add ``:bins: Operators, Data Structures``.
   The drop-down lists now show Operators first.
#. Add ``:nosort:`` to the example. The items stay in the written order.
#. ``classifying.js`` line 73: change ``Perfect!`` to ``Excellent!``. Then
   try the question inside an activitygroup: it no longer unlocks, because
   ``fullMarks`` looks for "Perfect!". (Change it back afterwards.)
#. ``classifying.css`` line 493: change ``" ✓"`` to ``" 👍"``.
