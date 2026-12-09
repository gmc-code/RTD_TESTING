===============================
How the gapfill extension works
===============================

This page explains the ``gapfill`` extension, which turns
``@@right | wrong | wrong@@`` into a drop-down list to choose from.

gapfill is **almost the same as fillin**. The only real difference is that
each gap is a drop-down list instead of a text box. So this page concentrates
on what's different, and points to :doc:`fillin_explained` for the rest.
Read that page first.

**How to read this page:**

#. Start with :ref:`gapfill-big-picture` and :ref:`gapfill-step-by-step`.
#. Then work through the code that differs from fillin. Each part is shown
   **in full, with the same line numbers as the real file**, followed by a
   table that explains each line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Try it:

.. gapfill::

    In Python, boolean values must be capitalised as @@True | true | TRUE@@ or False.

.. code-block:: rst

    .. gapfill::

        In Python, boolean values must be capitalised as @@True | true | TRUE@@ or False.

The **first** choice in each gap is the right one. The list is sorted into
alphabetical order on the page, so the right answer isn't always first.

Options:

* ``:instructions:`` – the line above the question (there's a default).
* ``:theme: light`` – a pale grey background instead of white, or one of the
  colour themes ``dark``, ``auto``, ``ocean``, ``forest``, ``sunset`` and
  ``contrast`` (the same as cloze and flashcards).


.. _gapfill-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. gapfill::                                ... as [ -- Choose -- ▼]
         ... as @@True | true | TRUE@@                  │
            │                                           │ chooses, presses Check
            ▼                                           ▼
      gapfill.py (Python)                         gapfill.js (JavaScript)
      swaps each @@...@@ for a       ── HTML ──▶  compares each choice with
      drop-down list, and hides                   its data-correct, shows
      the first choice in                         ✓ or ✕ and a score
      data-correct

Here is the HTML Python writes for one gap (with line breaks added):

.. code-block:: html

    <span class="gapfill-wrapper">
      <select class="gapfill-dropdown gapfill-input" data-correct="True">
        <option value="">-- Choose --</option>
        <option value="true">true</option>
        <option value="True">True</option>
        <option value="TRUE">TRUE</option>
      </select>
      <span class="gapfill-inline-feedback"></span>
    </span>

A ``<select>`` is a drop-down list, and each ``<option>`` is one choice in
it. Compare this with fillin, where each gap was an ``<input>`` text box.
(These three choices are the same word apart from capitals, so they count as
equal when sorted, and their order can vary.)


.. _gapfill-step-by-step:

What happens, step by step
==========================

This is the same as fillin, except for the parts in **bold**.

A. When ``make html`` runs
--------------------------

#. For each ``.. gapfill::``, Sphinx calls ``run`` (``gapfill.py`` lines
   67–137).
#. **Each** ``@@...@@`` **is split at the** ``|`` **into choices. If there's
   only one choice, a wrong one is borrowed from the text (lines 96–117).**
#. **Each gap becomes a drop-down list, with the first choice stored in**
   ``data-correct`` **(lines 119–128).**

B. When a student opens the page
--------------------------------

4. **Each list's choices are sorted A to Z, ignoring capitals**
   (``gapfill.js`` lines 7–16), and the lists are reset.
5. Check and Reset buttons are added (lines 41–62).

C. When the student presses Check
---------------------------------

6. Each choice is compared with its ``data-correct`` **exactly**, capitals
   included (lines 70–88).
7. The score is shown (lines 90–101).

----

Part 1 – The Python (``gapfill.py``)
====================================

The node, ``visit_gapfill_html`` (lines 34–56) and the page assets and
``setup`` (lines 142–172) work exactly as in fillin. The one addition is
line 50, which writes the instructions from the ``:instructions:`` option.

1.1 Instructions, and words to borrow
-------------------------------------

.. literalinclude:: /_ext/gapfill/gapfill.py
   :language: python
   :lines: 67-82
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 68–74
     - Join the lines, make the node, and read the theme, as in fillin.
   * - 76–78
     - The instructions: the ``:instructions:`` option if given, otherwise
       the default. ``html.escape`` makes them safe to put in HTML.
   * - 81
     - Find every word in the text. The pattern ``\b[a-zA-Z_][a-zA-Z0-9_]*\b``
       means a whole word (``\b`` is a word edge) that starts with a letter or
       ``_``. ``re.findall`` gives a list of them all.
   * - 82
     - Keep the words longer than 2 letters. ``set(...)`` removes repeats,
       and ``list(...)`` turns the result back into a list. These are spare
       wrong answers, used in 1.2 when a gap has only one choice.

1.2 Turning each gap into a drop-down list
------------------------------------------

The loop works through the text one gap at a time, just like fillin's (see
:doc:`fillin_explained`, section 1.3). The new part is what happens to each
gap.

.. literalinclude:: /_ext/gapfill/gapfill.py
   :language: python
   :lines: 84-137
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 84–94
     - Find the next gap and keep the text before it, as in fillin.
   * - 96
     - The text inside the ``@@ @@``, such as ``True | true | TRUE``.
   * - 98–99
     - If it contains ``|``, split it into choices. This is a *list
       comprehension*: for each piece, trim the spaces, and keep it only if
       it isn't blank. ``True | true | TRUE`` becomes
       ``["True", "true", "TRUE"]``.
   * - 100–101
     - No ``|``: the whole thing is the only choice (or no choices if it's
       blank).
   * - 103–106
     - No choices at all (``@@ @@``)? Keep it as plain text and move on.
   * - 108
     - The **first** choice is the right answer.
   * - 109
     - Put all the choices in a set (no repeats).
   * - 111–117
     - Only one choice? A list with one item would be too easy, so add one
       wrong answer. Shuffle the spare words from line 82, and add the first
       one that isn't the right answer and isn't already a choice. ``break``
       stops after one.
   * - 119–121
     - Start the HTML: the wrapper ``<span>``, the ``<select>`` with the right
       answer in ``data-correct``, and a blank first choice, "-- Choose --".
   * - 123–124
     - Add one ``<option>`` per choice, in A–Z order. ``key=str.lower``
       sorts as if everything were lower case, so capitals don't change the
       order.
   * - 125–128
     - Close the list, and add the empty ``<span>`` for the ✓ or ✕.
   * - 130–137
     - Add the gap's HTML, move on, and finish, as in fillin.

.. note::

   Because line 113 uses ``random``, a gap with only one choice can get a
   **different** wrong answer each time the site is built. Writing two or
   three choices in every gap avoids this.

----

Part 2 – The question (``gapfill.js`` lines 1–112)
==================================================

``gapfill.js`` has the same three sections as ``fillin.js``:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - gapfill.js lines
     - What it is
   * - 1–112
     - The question: buttons, marking, reset. Explained below.
   * - 114–238
     - The Full screen button. Identical to ``fillin.js`` lines 118–241,
       apart from the name: see :ref:`fillin-part-3`.
   * - 239–344
     - Print and activitygroup support. Identical to ``fillin.js`` lines
       243–348, apart from the name: see :ref:`fillin-part-4`.

Most of the question section matches fillin too. The parts that differ are
explained here.

2.1 Sorting the choices: ``initBlock``
--------------------------------------

.. literalinclude:: /_ext/gapfill/_static/gapfill.js
   :language: javascript
   :lines: 1-38
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1–3
     - Wait for the page, find every gapfill question, and stop if there are
       none. As in fillin.
   * - 7
     - For each drop-down list in this question...
   * - 8
     - Make a real array of its choices. ``select.options`` is list-like, and
       ``Array.from`` turns it into an array.
   * - 9
     - ``.shift()`` removes the **first** item and gives it back. That's the
       "-- Choose --" line, kept aside so it stays at the top.
   * - 11
     - Sort the rest A to Z. ``localeCompare`` compares two pieces of text
       the way a dictionary would. ``{ sensitivity: 'base' }`` means capitals
       (and accents) don't count, so ``True`` and ``true`` sort together.
       The function gives a negative number if ``a`` comes first and a
       positive number if ``b`` does, which is what ``.sort`` needs.
   * - 13
     - Empty the list. Setting ``innerHTML`` to ``""`` removes everything
       inside an element.
   * - 14–15
     - Put "-- Choose --" back first, then the sorted choices.
       ``select.add(option)`` adds a choice to the end of the list.
   * - 19–35
     - Empty the ✓/✕ ``<span>`` elements, reset the lists, and switch Check
       back on. This matches fillin, except that ``input.value = ""`` here
       selects the "-- Choose --" line, because its value is ``""``.
   * - 38
     - Run ``initBlock`` on every question once, now.

.. note::

   The Python has already sorted the choices (``gapfill.py`` line 123), so
   lines 7–17 sort them a second time. The two sorts give the same order, so
   this does no harm.

2.2 Buttons, marking and reset
------------------------------

Lines 41–62 make the Check and Reset buttons, exactly as in fillin
(:doc:`fillin_explained`, section 2.3). gapfill has no Enter-key shortcut,
because a drop-down list doesn't use Enter in the same way. The marking is
simpler than fillin's:

.. literalinclude:: /_ext/gapfill/_static/gapfill.js
   :language: javascript
   :lines: 64-112
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 71
     - The choice the student picked. For a ``<select>``, ``.value`` is the
       ``value`` of the chosen ``<option>``.
   * - 72
     - The right answer, from ``data-correct`` (``gapfill.py`` line 120).
       *Syntax:* :ref:`data attributes <js-data-attributes>`.
   * - 74
     - The ✓/✕ ``<span>`` straight after the list.
   * - 75
     - Right if something was chosen **and** it matches exactly. There's no
       lower-case step, unlike fillin. The choices are given, so the capitals
       are part of the question (``True`` is right, ``true`` isn't).
       If nothing was chosen, ``val`` is ``""`` (falsy), so the answer counts
       as wrong.
       *Syntax:* :ref:`truthy and falsy <js-truthy>`.
   * - 77–112
     - Show ✓ or ✕, count the score, colour the score badge, and Reset, all
       exactly as in fillin (:doc:`fillin_explained`, sections 2.5 and 2.6).

----

Part 3 – The CSS (``gapfill.css``)
==================================

``gapfill.css`` is a copy of ``fillin.css`` with the names changed. The
classes JavaScript adds (``correct``, ``incorrect``, ``high``, ``medium``,
``low``) have the same colours. See :doc:`fillin_explained`, Part 5.

.. note::

   ``gapfill.css`` line 134 has ``font-size: 1 rem;``, with a space. Browsers
   ignore a rule they can't read, so the instructions fall back to the normal
   text size. ``1rem`` (no space) is what was meant.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. ``gapfill.py`` line 76: change the default instructions.
#. ``gapfill.py`` line 121: change ``-- Choose --`` to ``Pick one``.
#. In the example at the top, write a gap with just one choice, such as
   ``@@True@@``, and build twice. See which wrong answer is borrowed each
   time.
#. ``gapfill.js`` line 48: change ``"Check"`` to ``"Mark it"``.
