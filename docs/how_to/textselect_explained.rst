===================================
How the textselect extension works
===================================

This page explains the ``textselect`` extension. Students click words in a
text to highlight them (or drag across words, or shift-click for a run),
then press Check. It's used for finding, for example, the process in a
clause, or the theme of a sentence.

**How to read this page:**

#. Start with :ref:`textselect-big-picture` and
   :ref:`textselect-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`fillin_explained` first.

Try it. Click a word to highlight it, or drag across several:

.. textselect::
    :instructions: Select the Process (action verb).
    :colour: green

    {{Observe}} the flame.
    {{Turn off}} the gas.

.. code-block:: rst

    .. textselect::
        :instructions: Select the Process (action verb).
        :colour: green

        {{Observe}} the flame.
        {{Turn off}} the gas.

Words to find are written ``{{like this}}``. In **multi** mode, each target
has a role (``{{participant: ...}}``), and students choose a colour before
highlighting:

.. textselect::
   :mode: multi
   :instructions: Highlight the participant in red and process in green.

   {{participant:The quick brown fox}} {{process:jumps}} over the lazy dog.

.. code-block:: rst

    .. textselect::
       :mode: multi
       :instructions: Highlight the participant in red and process in green.

       {{participant:The quick brown fox}} {{process:jumps}} over the lazy dog.

The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:instructions:``
     - What to select.
   * - ``:colour:`` (or ``:color:``)
     - The highlight colour or role, such as ``red`` or ``participant``,
       ``green`` or ``process``, ``blue`` or ``circumstance``, ``theme``
       ... (default ``blue``).
   * - ``:mode:``
     - ``single`` (default, one colour) or ``multi`` (several roles, with a
       colour palette).
   * - ``:style:``
     - ``filled`` (default), ``plain`` or ``border``.
   * - ``:shuffle:``
     - Shuffle the lines (again on Reset).
   * - ``:theme: light``
     - A pale grey background instead of white.


.. _textselect-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. textselect::                             Observe the flame.
         {{Observe}} the flame.                   Turn off the gas.
            │                                           │ click, drag, shift-click
            ▼                                           ▼
      textselect.py                               textselect.js
      splits the text into words,     ── HTML ─▶  highlights words, then checks
      numbers every word, and                     each word against the answer
      writes a list of which numbers              list, and groups the results
      are answers (as JSON)                       into phrases

This extension stores the answers differently from the others. Every word
becomes its own ``<span>`` with a number, and **one** list says which numbers
are answers, and in which colour:

.. code-block:: html

    <div class="textselect-content" data-targets='{"0": ["green"], "3": ["green"], "4": ["green"]}'>
      <div class="ts-line">
        <span class="ts-word" data-idx="0">Observe</span><span class="ts-space"> </span>
        <span class="ts-word" data-idx="1">the</span> ...
      </div>
      ...
    </div>

``data-targets`` is written in **JSON**, a standard way of writing lists and
dictionaries as text. ``{"0": ["green"]}`` means "word 0 should be green".
JavaScript turns it back into an object with ``JSON.parse``.


.. _textselect-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``textselect.py`` lines 144–328) reads the options.
#. RST roles in the text are turned into fixed, unclickable labels (lines
   181–194).
#. ``parse_nested_text`` works through each line, character by character. It
   turns every word into a numbered ``<span>``, and notes which numbers are
   inside ``{{ }}`` (lines 199–302).
#. The answer list is written as JSON (line 326).

B. When a student opens the page
--------------------------------

5. ``textselect.js`` reads the answer list, shuffles the lines if wanted,
   works out the colours in use, and (in multi mode) adds a colour palette
   (lines 5–122).
6. It sets up clicking and dragging on every word, and adds Check and Reset
   (lines 170–232).

C. When the student uses the question
-------------------------------------

7. **Clicking or dragging** highlights words with the current colour (lines
   138–206).
8. **Check** compares each word with the answer list. It colours the right,
   wrong and missed words, groups neighbouring words into phrases, and shows
   a score (lines 237–458).
9. **Reset** undoes all of that (lines 463–498).

----

Part 1 – The Python (``textselect.py``)
=======================================

1.1 The supported roles
-----------------------

.. literalinclude:: /_ext/textselect/textselect.py
   :language: python
   :lines: 43-69
   :lineno-match:

The names that can be used as a role or colour, matching the CSS. They come
in families: for example, ``process`` (bordered), ``processb`` (filled chip)
and ``processp`` (plain text). The list is used on line 158, to accept a
role name given as ``:mode:``.

1.2 Writing the HTML
--------------------

.. literalinclude:: /_ext/textselect/textselect.py
   :language: python
   :lines: 80-124
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 81–90
     - Read the settings and turn them into class names. The colour class
       is only used in single mode.
   * - 92–103
     - Join the class names with spaces. ``filter(None, [...])`` drops empty
       ones, such as a missing theme.
   * - 105–107
     - Open the block, with the mode and shuffle setting as ``data-``
       attributes.
   * - 109–113
     - The instructions.
   * - 117–120
     - Open the content ``<div>``, with the answer list in ``data-targets``.
       The attribute uses **single** quotes (``'``) because the JSON inside
       is full of double quotes (``"``).
   * - 122–124
     - The words, then close both ``<div>`` tags, and skip the node's
       children.

1.3 Options and roles in the text
---------------------------------

.. literalinclude:: /_ext/textselect/textselect.py
   :language: python
   :lines: 144-197
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 145–156
     - Join the lines, and read the shuffle, mode and theme.
   * - 158–159
     - The colour: ``:colour:``, otherwise ``:color:``, otherwise the mode
       (if it's a role name), otherwise ``blue``.
   * - 161–164
     - The style, with ``filled`` as the default.
   * - 166–173
     - The instructions, with a default to suit the mode.
   * - 175–176
     - The answer list (empty for now), and a counter for numbering words.
   * - 181–194
     - Turn every RST role in the text, such as ``:premodifier:`a power```,
       into a ``<span class="ts-static-role ...">``. These show a fixed
       coloured label that can't be clicked, which is useful for showing
       part of the analysis as an example.

1.4 Turning the text into numbered words
----------------------------------------

This is the main job of the Python. ``parse_nested_text`` works through one
line, one piece at a time, keeping track of which ``{{ }}`` it's inside.

.. literalinclude:: /_ext/textselect/textselect.py
   :language: python
   :lines: 199-328
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 199–200
     - ``active_colors`` is the list of colours of the ``{{ }}`` the text is
       inside right now. ``nonlocal`` lets this inner function change the
       word counter that belongs to ``run``.
   * - 204
     - Keep going until the end of the text. ``i`` is the current position.
   * - 208–243
     - **A fixed role label** (from 1.3): split its words into unclickable
       ``ts-static-word`` spans, so the phrase can still wrap at spaces, then
       jump past it.
   * - 245–248
     - **The start of a target,** ``{{``: find its matching ``}}`` and take
       what's inside.
   * - 250–258
     - If the inside starts with a name and a colon, such as
       ``process: jumps``, that name is the target's colour.
   * - 261–264
     - In single mode, a target with a **different** role isn't one of the
       answers here, so it's shown but not marked as an answer.
   * - 266–276
     - Work through the inside **by calling this same function again**, with
       the colour added to ``active_colors``. A function calling itself is
       called *recursion*. It's how ``{{ }}`` inside ``{{ }}`` works: each
       level adds its own colour. Then jump past the ``}}``.
   * - 278
     - Otherwise, take the next word (``\w+``), or the next run of
       punctuation or spaces.
   * - 281–290
     - **A word:** if it's inside any ``{{ }}``, record its number and
       colours in the answer list. Then write it as a numbered ``<span>``,
       and add 1 to the counter. ``list(set(...))`` removes repeated colours.
   * - 291–300
     - **Spaces** become ``ts-space`` spans (so they can be grouped later).
       **Punctuation** is written as it is.
   * - 304–318
     - Find the ``}}`` that matches a ``{{``, counting ``depth``: each
       ``{{`` adds 1 and each ``}}`` takes 1 away. The match is where the
       depth gets back to 0. So ``{{a {{b}} c}}`` is read correctly.
   * - 320–323
     - Do this for every line, wrapping each in a ``ts-line`` ``<div>``.
   * - 325–326
     - Store the HTML, and the answer list as JSON. ``json.dumps`` turns a
       Python dictionary into JSON text.

**Example:** ``{{Observe}} the flame.`` gives word 0 ``Observe`` (an answer,
green), word 1 ``the`` and word 2 ``flame``, then the full stop. The answer
list is ``{"0": ["green"]}``.

----

Part 2 – The JavaScript (``textselect.js``)
===========================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–500
     - The question. Explained below.
   * - 502–631
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`), with
       the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6).
   * - 632–737
     - Print and activitygroup support. Identical to ``fillin.js``: see
       :ref:`fillin-part-4`.

2.1 Reading the answers, and shuffling
--------------------------------------

.. literalinclude:: /_ext/textselect/_static/textselect.js
   :language: javascript
   :lines: 1-40
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 6–8
     - Is it multi mode? Shuffle? Find the content.
   * - 12–17
     - Turn the answer list from JSON text into an object. ``try`` /
       ``catch`` stops a broken list crashing everything. It's reported in
       the console instead.
   * - 22–36
     - Shuffle the lines (Fisher–Yates), if wanted.
   * - 40
     - All the words, in their order on the page.

2.2 Colours and the palette
---------------------------

.. literalinclude:: /_ext/textselect/_static/textselect.js
   :language: javascript
   :lines: 42-122
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 45–57
     - Collect every colour used in the answer list, each once.
       ``Object.values`` gives an object's values. A ``Set`` keeps one of
       each. ``Array.isArray`` checks whether something is a list.
   * - 65–71
     - Single mode's colour: from the block's ``ts-color-...`` class,
       otherwise the first colour in the answers, otherwise ``blue``.
       ``.replace`` removes the start of the class name, leaving the colour.
   * - 73–75
     - The colour to highlight with now.
   * - 77–78
     - Is the mouse button held down? Which word was clicked last (for
       shift-click)?
   * - 83–85
     - While dragging across words, stop the browser's own text selection.
   * - 90–122
     - **Multi mode:** add one button per colour. Clicking one makes it the
       current colour and highlights that button. The palette goes just
       above the text.

2.3 Highlighting words
----------------------

.. literalinclude:: /_ext/textselect/_static/textselect.js
   :language: javascript
   :lines: 124-206
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 127–136
     - Remove a word's highlight: every ``ts-sel-...`` class, ``selected``,
       and its stored colour.
   * - 138
     - ``setWordColor(word, colour, toggle)``. With ``toggle``, clicking an
       already-highlighted word un-highlights it.
   * - 139–150
     - **Multi mode:** the same colour again un-highlights it. Otherwise
       replace its highlight with the new colour, stored in
       ``data-selected-color``.
   * - 151–164
     - **Single mode:** toggle the one colour.
   * - 173–177
     - Pressing the mouse on a word (unless the question is locked). The mouse
       is now down.
   * - 179–187
     - **Shift-click:** highlight every word from the last one clicked to
       this one. ``Math.min`` and ``Math.max`` put the two numbers in order.
   * - 188–191
     - **Normal click:** toggle this word, and remember it.
   * - 194–201
     - Moving onto a word with the mouse held down highlights it. That's
       how dragging across words works.
   * - 204–206
     - Letting go **anywhere** on the page ends the drag. That's why it's
       on ``window``, not on a word.

.. note::

   Shift-click uses each word's original number (``data-idx``) to look up
   words in the ``words`` list, but with ``:shuffle:`` that list is in the
   **shuffled** page order. So with shuffling on, shift-click can highlight
   the wrong run of words. (Clicking and dragging aren't affected.)

2.4 Grouping words into phrases
-------------------------------

After Check, neighbouring right words are wrapped together, so "Turn off"
shows as one green phrase rather than two green words with a gap.

.. literalinclude:: /_ext/textselect/_static/textselect.js
   :language: javascript
   :lines: 234-354
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 237–245
     - Group the words with one class (such as ``ts-correct-token``) in one
       line into wrappers (such as ``ts-correct-phrase``). ``childNodes``
       includes text as well as elements.
   * - 247–285
     - ``finalizeGroup`` wraps the words collected so far. It drops spaces
       from the end (``pop`` removes the last item), puts a new ``<span>`` in
       front of the first word, and moves the words into it.
   * - 287–300
     - For each node: is it a word with the class? What colour? ``nodeType
       === 1`` means it's an element (not plain text).
   * - 302–329
     - Is it a space **between** two such words (of the same colour, in multi
       mode)? Then it belongs in the phrase.
   * - 331–350
     - Add the word or space to the current group, or finish the group and
       perhaps start a new one.
   * - 353
     - Finish the last group.

2.5 Check
---------

.. literalinclude:: /_ext/textselect/_static/textselect.js
   :language: javascript
   :lines: 356-458
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 360–366
     - Lock the question, and count the answers.
   * - 368–381
     - For each word: its chosen colour (if any), and its right colours from
       the answer list (an empty list if it isn't an answer).
   * - 383–389
     - Remove the highlight classes.
   * - 391–400
     - Highlighted in a right colour: ``ts-correct-token``, and count it.
   * - 401–403
     - Highlighted but wrong: ``ts-incorrect-token``. A wrong highlight
       counts as "extra".
   * - 404–409
     - Not highlighted but an answer: ``ts-missed-token``, in its right
       colour, so the student can see what they missed.
   * - 412–436
     - Group the right, wrong and missed words into phrases, line by line.
   * - 438–457
     - Show ``Found: 2 / 3 (Extra/Wrong: 0)``, coloured green (80% or more,
       with no extras), amber (50% or more) or red.

``Found: ... (Extra/Wrong: 0)`` is one of the score messages the Print
section's ``fullMarks`` recognises, so textselect can be an activity in an
activitygroup (:doc:`fillin_explained`, section 4.2).

2.6 Reset
---------

.. literalinclude:: /_ext/textselect/_static/textselect.js
   :language: javascript
   :lines: 460-500
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 464–465
     - Unlock, and switch Check on.
   * - 467–484
     - Unwrap every phrase: move each child out in front of the wrapper,
       then remove the empty wrapper.
   * - 486–489
     - Set every word back to plain ``ts-word``.
   * - 491–497
     - Hide the score, forget the last click, and shuffle again.

----

Part 3 – The CSS (``textselect.css``)
=====================================

``textselect.css`` is long, because it has colours for every role in every
style. The pattern is the same throughout. For example:

.. literalinclude:: /_ext/textselect/_static/textselect.css
   :language: css
   :lines: 538-538
   :lineno-match:

A word highlighted as ``process`` (or ``green``, ``r``, ``dv`` and so on)
gets a pale background and coloured text. ``color-mix(in srgb, colour 25%,
transparent)`` makes a see-through version of the role's colour, so one
colour setting (``--hsl-process``) gives both the text colour and the
background.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the first example, change ``:colour: green`` to ``:colour: red``.
#. Add a third line to the first example: ``{{Close}} the lid.``
#. In the multi example, add ``{{circumstance:over the lazy dog}}``. A third
   colour appears in the palette.
#. Select every word in the first example and press Check, to see the
   "Extra/Wrong" count.
