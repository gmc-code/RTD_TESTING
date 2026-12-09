===================================
How the wordjumble extension works
===================================

This page explains the ``wordjumble`` extension. Each word is shown with its
letters jumbled. Students type the word in a box, or (with ``:tiles:``) swap
or drag letter tiles into order, then press Check.

**How to read this page:**

#. Start with :ref:`wordjumble-big-picture` and
   :ref:`wordjumble-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`fillin_explained` first.

Try it. Type each word in its box:

.. wordjumble::
    :keep-first:

    evaporation condensation precipitation

And with ``:tiles:``. Tap two tiles to swap them, or drag a tile:

.. wordjumble::
    :tiles:
    :uppercase:

    mitochondria nucleus

.. code-block:: rst

    .. wordjumble::
        :keep-first:

        evaporation condensation precipitation

    .. wordjumble::
        :tiles:
        :uppercase:

        mitochondria nucleus

The options:

.. list-table::
   :widths: 35 65
   :header-rows: 1

   * - Option
     - What it does
   * - ``:tiles:``
     - Letter tiles to swap or drag, instead of a box to type in.
   * - ``:keep-first:``, ``:keep-first-two:``, ``:keep-last:``
     - Leave those letters in place, as a clue. With ``:tiles:``, they're
       locked.
   * - ``:letters:``
     - Jumble only this many letters of each word (an easier version).
   * - ``:shuffle: alpha``
     - Put the jumbled letters in A–Z order instead of a random order.
   * - ``:uppercase:``
     - Show the words in capitals.
   * - ``:fit:``
     - With ``:tiles:``, shrink a long word's tiles so it fits on one line.
   * - ``:size:``
     - ``small``, ``medium``, ``large``, ``x-large``, ``xx-large`` or a
       percentage such as ``150%``.
   * - ``:auto-feedback:``
     - Start with Auto feedback on (each word turns green as soon as it's
       right).
   * - ``:instructions:``, ``:color:``, ``:style:``, ``:theme:``
     - The instructions, accent colour, style and theme.


.. _wordjumble-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. wordjumble::                             eaotroivnpa [            ]
         evaporation condensation ...             cdonsitnaeon [           ]
            │                                           │ type, or swap tiles
            ▼                                           ▼
      wordjumble.py                               wordjumble.js
      jumbles each word (keeping any  ── HTML ─▶  jumbles each word again,
      letters asked for), and writes              compares each answer with
      it with a box or tiles, the                 data-answer, and moves
      real word in data-answer, and               tiles by tapping or
      the jumble settings                         dragging

The words are **jumbled twice**. Python jumbles them when the site is built,
so the page still works if JavaScript can't run (and the printed PDF has
jumbled words). Then ``wordjumble.js`` jumbles them again, with the same
rules, each time the page is opened and each time Reset is pressed. So every
attempt gets a new jumble.

Here is one word in each style (shortened):

.. code-block:: html

    <!-- the settings wordjumble.js needs to jumble the words again -->
    <div class="wordjumble-block ..." data-letters="" data-keep="first"
         data-shuffle="random">

    <!-- a box to type in -->
    <span class="wj-item">
      <span class="wj-word">eaotroivnpa</span>
      <input type="text" class="wj-input" data-answer="evaporation">
    </span>

    <!-- tiles -->
    <span class="wj-item wj-tile-item" data-answer="NUCLEUS">
      <span class="wj-tiles">
        <button class="wj-tile wj-tc-0">U</button>
        <button class="wj-tile wj-tc-1">C</button> ...
      </span>
    </span>

Each tile is a ``<button>``, so it can be reached with the keyboard. Its
class ``wj-tc-0`` to ``wj-tc-11`` gives it one of 12 colours.


.. _wordjumble-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``wordjumble.py`` lines 288–389) reads the options, and keeps the
   jumbling ones for the HTML (lines 297–302).
#. For each word in the text, ``_jumble_word`` jumbles it, making sure the
   result is different from the real word (lines 114–230).
#. Each word is written with a box (lines 370–376) or as tiles (lines
   232–266). Spaces and punctuation are kept.

B. When a student opens the page
--------------------------------

4. ``wordjumble.js`` jumbles every word again (lines 137–145), builds new
   tiles (if any, lines 399–405), and adds Check, Reset and the Auto feedback
   button (lines 132–177).

C. When the student uses the question
-------------------------------------

5. **Typing** or **moving tiles**: with Auto feedback on, each word turns
   green as soon as it's right (lines 179–260).
6. **Tiles**: tap two tiles to swap them (lines 425–442), or drag one (lines
   444–519).
7. **Check** marks every word and shows the right answer for wrong ones
   (lines 263–309).
8. **Reset** empties the boxes and gives every word a new jumble (lines
   312–334).

----

Part 1 – The Python (``wordjumble.py``)
=======================================

1.1 Jumbling one word
---------------------

This is the trickiest function in the extension, because it has to cope with
short words, repeated letters, and letters that must stay in place, and
still never give back the word unjumbled.

.. literalinclude:: /_ext/wordjumble/wordjumble.py
   :language: python
   :lines: 114-230
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 115–117
     - A one-letter word can't be jumbled.
   * - 120–128
     - Which letters **may** move: from ``start_idx`` (0, or 1 or 2 if the
       first letters are kept) up to ``end_idx`` (the end, or one before it
       if the last letter is kept). ``middle_indices`` lists their positions.
   * - 131–137
     - If keeping the first and last letters leaves only identical letters in
       the middle, jumbling them would change nothing. For example, ``book``
       with ``:keep-first:`` and ``:keep-last:`` leaves only ``oo``. Then the
       last letter is allowed to move after all.
   * - 139–140
     - Fewer than 2 movable letters? Give the word back as it is.
   * - 143–146
     - How many letters to jumble: ``:letters:`` (at least 2, at most all),
       or all the movable ones.
   * - 149–158
     - Pick that many positions at random (``random.sample`` picks without
       repeats), up to 20 times, until the letters picked aren't all the
       same. Swapping identical letters changes nothing.
   * - 161–169
     - Still nothing? Try again with the last letter allowed to move.
   * - 171–174
     - Still nothing? Use every movable position. If even those are all the
       same letter, give the word back unchanged.
   * - 179–195
     - **A–Z mode:** sort the picked positions left to right
       (``sorted(swap_indices)``), sort the picked letters alphabetically,
       and put the letters into the positions in that order, so they read
       A–Z. ``random.sample`` gives the positions in a random order, which is
       why they're sorted first. If that happens to spell the real word,
       reverse the letters instead.
   * - 198–204
     - **Random mode:** shuffle the picked letters and put them back.
   * - 207–217
     - If the result **is** the real word (possible with short words), shuffle
       again, up to 50 times.
   * - 220–228
     - Last resort: sort the letters (or reverse them, if already sorted).
   * - 230
     - Give back the jumbled word.

.. note::

   Line 131's test looks at the **kinds** of letter in the middle: if
   there's only one kind (such as ``"ll"``), jumbling them changes nothing.
   ``set(...)`` keeps one of each kind, so ``len(set(...)) <= 1`` means "all
   the same letter".

1.2 Building tiles
------------------

.. literalinclude:: /_ext/wordjumble/wordjumble.py
   :language: python
   :lines: 232-266
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 235–246
     - Work out which leading letters are kept, and lock each one that is
       still in its right place. ``break`` stops at the first that isn't.
   * - 247–248
     - Lock the last letter too, if kept and in place.
   * - 251–261
     - A locked letter is a plain ``<span>`` that can't be moved. Every
       other letter is a ``<button>`` with one of 12 colours (``i % 12``
       repeats 0 to 11).
   * - 262–266
     - Wrap the tiles, with the real word in ``data-answer``.

1.3 ``:size:`` and the options
------------------------------

.. literalinclude:: /_ext/wordjumble/wordjumble.py
   :language: python
   :lines: 268-348
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 268
     - Each size name and how much it scales the question.
   * - 270–286
     - Turn ``:size:`` into a scale. A name is looked up. A number is read
       as a percentage (``150%`` or ``150`` both give 1.5), and must be
       between 50% and 400%. Anything else stops the build with a clear
       message (``self.error``).
   * - 292–296
     - The jumbling options.
   * - 297–302
     - Keep the jumbling options on the node too, so the HTML can pass them
       to ``wordjumble.js`` (see 1.4). The ``[name for name, on in ... if
       on]`` list keeps just the names of the options that are switched on,
       such as ``["first", "last"]``.
   * - 305–325
     - The theme, colour (from a fixed list) and style, each with a default.
   * - 327–335
     - Tiles, fit, auto feedback, size and capitals.
   * - 337–348
     - The default instructions, to suit boxes or tiles.

1.4 Writing every word
----------------------

.. literalinclude:: /_ext/wordjumble/wordjumble.py
   :language: python
   :lines: 350-389
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 350
     - A pattern for a word (``\w+``), or a run of punctuation or spaces.
   * - 353–361
     - For each word: make it capitals if wanted, then jumble it.
   * - 365–368
     - With ``:tiles:``, build tiles.
   * - 369–376
     - Otherwise, show the jumbled word and a text box, with the real word in
       ``data-answer``. ``autocomplete="off"`` and ``spellcheck="false"``
       stop the browser suggesting (or underlining) the answer.
   * - 378–386
     - Keep spaces (new lines become ``<br>``) and punctuation.

``visit_wordjumble_html`` (lines 53–87) writes the outer ``<div>`` with
classes for each setting, ``--wj-scale`` (a CSS variable for ``:size:``),
``data-auto-feedback``, and the jumble settings (lines 72–80):
``data-letters``, ``data-keep`` (such as ``"first last"``) and
``data-shuffle``. The marker is ``wordjumble-block``.

----

Part 2 – The JavaScript (``wordjumble.js``)
===========================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–521
     - The question. Explained below.
   * - 523–652
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`), with
       the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6).
   * - 653–758
     - Print and activitygroup support. Identical to ``fillin.js``: see
       :ref:`fillin-part-4`.

2.1 Jumbling in the browser
---------------------------

This is ``_jumble_word`` (1.1) and the locked-letter part of ``_tiles_html``
(1.2) written again in JavaScript, so a new jumble can be made each time the
page opens and on Reset.

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.js
   :language: javascript
   :lines: 1-130
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 10–20
     - Read the jumble settings from the block's ``data-`` attributes (written
       by Python, 1.4). ``block.dataset.keep`` is the ``data-keep``
       attribute. ``.split(" ")`` turns ``"first last"`` into a list, and
       ``.includes(...)`` asks whether a name is in it.
   * - 22–29
     - Shuffle a copy of a list. This is the Fisher–Yates shuffle: go from
       the end, swapping each item with a random one at or before it. Python
       has ``random.shuffle`` built in. JavaScript doesn't.
   * - 31–38
     - Three helpers: sort letters ignoring capitals (like Python's
       ``key=lambda c: c.lower()``), test whether some places hold different
       letters, and put letters into places.
   * - 40–102
     - ``jumbleWord``: the same steps as Python lines 114–230, in the same
       order. ``Array.from(word)`` splits the word into letters.
       ``shuffled(middle).slice(0, count)`` picks ``count`` random places,
       like ``random.sample``.
   * - 105–114
     - Which letters to lock: the same rule as Python lines 235–248.
   * - 116–129
     - Make each tile: a ``<span>`` for a locked letter, otherwise a
       ``<button>`` with one of 12 colours.

.. note::

   Python and JavaScript must follow the same rules, or the jumble would
   change when the page finishes loading. If you change one, change the
   other.

2.2 Setting up, and the buttons
-------------------------------

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.js
   :language: javascript
   :lines: 132-177
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 133–135
     - Find the text boxes and tile words. Neither? Stop.
   * - 138–145
     - Read the settings, then give every typed word a new jumble.
       ``jumbleTypedWords`` is used again on Reset.
   * - 147–148
     - Set up the tiles (2.6) and fitting (2.5), if needed.
   * - 151–177
     - Make Check, Reset, the Auto feedback button and a score badge, and add
       them to the question.

2.3 Auto feedback
-----------------

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.js
   :language: javascript
   :lines: 179-260
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 180–182
     - Is Auto feedback on? How many words? ``norm`` trims text and makes it
       lower case, ready to compare.
   * - 184–187
     - Show "On" or "Off" on the button.
   * - 189–200
     - Count the words marked right (``wj-live``) and show "3 / 5 correct",
       or "All 5 correct!" in green.
   * - 202–208
     - A text box: if what's typed matches, turn it green and lock it.
   * - 210–221
     - A tile word: read the tiles' letters in order (``.map`` then
       ``.join("")``). If they spell the word, turn it green and lock the
       tiles.
   * - 223–235
     - Check every word, or clear all the green.
   * - 237–242
     - Each keystroke in a box checks that box.
   * - 243–246
     - ``wj-change`` is a **custom event** this extension fires itself when
       tiles move (lines 436 and 511). Listening for it on the block catches
       moves in any word.
   * - 248–257
     - The button switches Auto feedback on or off.

2.4 Check and Reset
-------------------

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.js
   :language: javascript
   :lines: 262-334
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 264–266
     - Lock the question, Check and Auto feedback.
   * - 271–283
     - Each box: right (ignoring capitals) is green. Wrong (or empty) is red,
       with the right word added after it.
   * - 285–298
     - Each tile word: lock the tiles, read their letters, and mark it the
       same way. (Tiles are always the word's own letters, so capitals
       always match.)
   * - 301–308
     - Show and colour the score.
   * - 312–334
     - **Reset:** unlock, remove the answer labels, empty the boxes, and give
       every word a **new** jumble: typed words on line 324, and new tiles
       for each tile word on line 328 (``item._rejumble``, from 2.6).

2.5 Fitting long words
----------------------

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.js
   :language: javascript
   :lines: 337-380
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 344–350
     - Reset the word's size, then compare the tiles' full width
       (``scrollWidth``) with the room available (``clientWidth``). If it
       fits, stop.
   * - 352
     - First try narrower tiles (``wj-tight``).
   * - 353–357
     - Then shrink the letters, up to 4 times, by the fraction needed (and a
       little extra), but never below 40%. ``--wj-fit`` is a CSS variable the
       CSS uses to scale the tiles.
   * - 360–368
     - Fit every word now, again once the fonts have loaded
       (``document.fonts.ready`` is a Promise), and again 100 ms after the
       window stops changing size.
   * - 371–380
     - Two helpers: add a "(answer)" label, and un-select every tile.

2.6 Making and moving tiles
---------------------------

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.js
   :language: javascript
   :lines: 382-521
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 386
     - A press must move 6 pixels before it counts as a drag. Less is a tap.
   * - 391–397
     - ``bind`` makes a tile listen for a press. A "click" with
       ``e.detail === 0`` comes from the keyboard (Enter or Space), so it
       counts as a tap.
   * - 400–405
     - ``item._rejumble`` jumbles the word (2.1), swaps the old tiles for new
       ones (``replaceChildren``), and makes each new tile listen. It's
       stored straight on the element so Reset can use it, and it runs once
       now.
   * - 408–415
     - **Swap two tiles.** A temporary marker holds A's place, A moves to B's
       place, then B moves to the marker, and the marker is removed.
   * - 417–423
     - Flash moved tiles. Removing and re-adding the class restarts its CSS
       animation. ``void t.offsetWidth`` forces the browser to notice the
       class was removed in between.
   * - 425–442
     - **Tapping:** with nothing selected, select this tile. Tapping it again
       un-selects it. Tapping another tile in the same word swaps them, and
       fires ``wj-change``. A tile in a different word moves the selection.
   * - 444–456
     - **Pressing on a tile:** remember where the pointer started, and where
       on the tile it grabbed.
   * - 458–465
     - Draw the tile under the pointer with ``transform: translate(...)``,
       slightly enlarged. ``currentCSSZoom`` allows for the full screen zoom.
   * - 468–477
     - Each pointer move: until it's moved 6 pixels, it might be a tap.
   * - 480–498
     - Find the **nearest** other movable tile (by the distance to its
       middle), and put the dragged tile before it (pointer on its left) or
       after it. Locked letters are never candidates, so they can't be
       pushed out of place.
   * - 502–514
     - On release: stop listening, put the tile down, and either fire
       ``wj-change`` (it was a drag) or treat it as a tap.
   * - 516–518
     - Listen on the whole **document**, so the drag keeps working even if
       the pointer leaves the tile (the comment on line 467 explains why).

----

Part 3 – The CSS (``wordjumble.css``)
=====================================

.. literalinclude:: /_ext/wordjumble/_static/wordjumble.css
   :language: css
   :lines: 602-602
   :lineno-match:

The tiles' text size is 20 pixels multiplied by ``--wj-scale`` (from
``:size:``) and by ``--wj-fit`` (from 2.5). ``var(--wj-fit, 1)`` means "use
``--wj-fit``, or 1 if it isn't set". So ``:size:`` and ``:fit:`` each only
need to change one number.

The rest of the file gives each ``wj-tc-0`` to ``wj-tc-11`` class its own
tile colour (from line 623), styles locked letters (``wj-locked``, line 637),
and colours right and wrong words green and red (lines 545–557 and
671–672).

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the first example, change ``:keep-first:`` to ``:keep-last:``.
#. Add ``:letters: 3`` to the first example, for an easier version.
#. Add ``:shuffle: alpha``, and see the letters in A–Z order.
#. In the tiles example, add ``:size: x-large`` and ``:fit:``.
#. Press Reset a few times, or refresh the page, and watch the jumble change.
