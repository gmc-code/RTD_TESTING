===================================
How the wordsearch extension works
===================================

This page explains the ``wordsearch`` extension: an interactive, printable
word search. Students drag across the letters of a word (or tap its first
and last letter) to find it.

**How to read this page:**

#. Start with :ref:`wordsearch-big-picture` and
   :ref:`wordsearch-step-by-step`.
#. Then work through the code. The core (building the grid and finding
   words) is shown **in full, with the same line numbers as the real
   file**, with a table for each line. Extras such as the settings panel and
   timer are summarised.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Try it:

.. wordsearch:: Cells
   :size: 10
   :directions: easy

   NUCLEUS
   CELL WALL
   VACUOLE
   RIBOSOME

.. code-block:: rst

    .. wordsearch:: Cells
       :size: 10
       :directions: easy

       NUCLEUS
       CELL WALL
       VACUOLE
       RIBOSOME

Each line is a word, optionally followed by ``: clue``. Spaces and
punctuation are left out of the grid (``CELL WALL`` becomes ``CELLWALL``)
but kept in the list. The main options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:size:``
     - ``12`` for a 12 × 12 grid, or ``15x10`` for 15 columns and 10 rows.
       It grows if the words don't fit.
   * - ``:directions:``
     - ``easy`` (across and down), ``medium`` (and diagonal, the default),
       ``hard`` (all 8, including backwards), or a list such as
       ``across, diagonal, backwards``.
   * - ``:seed:``
     - The same seed always makes the same grid. ``random`` makes a new grid
       every time the page loads (and on Reset).
   * - ``:clues:``
     - Show the clues instead of the words.
   * - ``:answers:``
     - ``button`` (default), ``hidden`` (no Show answers button) or
       ``print`` (also print an answer key page).
   * - ``:timer:``
     - ``up`` for a stopwatch, or a number of minutes to count down.
   * - ``:no-overlap:``, ``:fill: words``, ``:sort:``, ``:case:``
     - Stop words crossing, fill the gaps with letters from the words
       (harder), order the list, or use lower case.
   * - ``:theme:``, ``:no-settings:``, ``:no-letter-highlight:``,
       ``:no-direction-indicator:``
     - Colour theme, and turning off extras.


.. _wordsearch-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. wordsearch:: Cells                       N U C L E U S A Q T   Words to find
         NUCLEUS                                  C E L L W A L L B R   □ NUCLEUS
         CELL WALL                                ...                   □ CELL WALL
            │                                           │ drag across a word
            ▼                                           ▼
      wordsearch.py                               wordsearch.js
      places the words in a grid,     ── HTML ─▶  draws a line as you drag,
      fills the gaps with random                  and looks up the first and
      letters, and records each                   last cell: if they're a
      word's cells (as JSON)                      word's ends, it's found

**The grid is built in Python**, when the site is built. Each word's
position is saved as the list of cells it covers, inside a ``data-puzzle``
attribute as JSON:

.. code-block:: text

    {"rows": 10, "cols": 10, "words": [{"id": 0, "cells": [[0,0],[0,1],[0,2], ...]}, ...]}

``[0, 2]`` means row 0, column 2. To check a drag, the JavaScript only needs
the **first and last** cells: if they match the two ends of a word (either
way round), the word is found.

**The lines** are drawn with SVG, in a layer over the grid. That layer's
``viewBox`` is ``0 0 cols rows``, so one SVG unit is one cell. A line from
cell ``[r, c]`` is simply drawn from ``(c + 0.5, r + 0.5)``, the middle of the
cell.


.. _wordsearch-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``wordsearch.py`` lines 340–491) reads each word and clue.
#. It works out the allowed directions (lines 127–141) and makes a random
   generator from a seed, so the same words always give the same grid (lines
   371–376).
#. ``build_puzzle`` chooses a grid size and calls ``try_place`` until every
   word fits (lines 196–284).
#. The gaps are filled with random letters (lines 392–399).
#. ``render_html`` writes the grid, an empty SVG layer, the word list and
   (if wanted) a printed answer key (lines 524–602).

B. When a student opens the page
--------------------------------

6. ``wordsearch.js`` reads the puzzle, and makes a lookup of every word's
   two ends (lines 24–54).
7. It adds the buttons, settings, full screen, printing and timer (lines
   149–394).

C. When the student drags across letters
----------------------------------------

8. A temporary line follows the pointer, snapped to one of the 8 directions
   (lines 516–539).
9. On release, the first and last cells are looked up. A match draws a
   coloured line and ticks the word (lines 541–570 and 484–499).

----

Part 1 – The Python (``wordsearch.py``)
=======================================

1.1 Directions
--------------

.. literalinclude:: /_ext/wordsearch/wordsearch.py
   :language: python
   :lines: 86-95
   :lineno-match:

Each direction is a **step**: ``(rows down, columns across)`` per letter.
``(0, 1)`` is across (no rows, one column right), ``(1, 0)`` is down, and the
two diagonals are ``(1, 1)`` (down-right) and ``(-1, 1)`` (up-right).

.. literalinclude:: /_ext/wordsearch/wordsearch.py
   :language: python
   :lines: 127-141
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 128–129
     - Use ``medium`` if nothing is given, and turn a preset name into its
       list.
   * - 130
     - Split at commas or spaces into a set of names.
   * - 131–132
     - ``all`` means every direction, backwards included.
   * - 133–138
     - Collect the steps for each name. If none were recognised, use across
       and down.
   * - 139–140
     - **Backwards** adds the opposite of every step:
       ``(-dr, -dc)``. So across ``(0, 1)`` gains ``(0, -1)`` (right to left).
   * - 141
     - Give back the steps, and the names in order (used for the seed).

``directions_label`` and ``directions_svg`` (lines 147–193) turn the steps
into words ("Across, down & diagonal") and a small compass picture with the
allowed directions in bold.

1.2 Placing the words
---------------------

This is the heart of the Python.

.. literalinclude:: /_ext/wordsearch/wordsearch.py
   :language: python
   :lines: 196-238
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 201
     - An empty grid: a list of rows, each a list of ``None``.
       ``[[None] * cols for _ in range(rows)]`` makes a **separate** list for
       each row.
   * - 202
     - Where each word ends up.
   * - 203
     - Place the **longest** words first, while there's the most room. The
       key ``-len(...)`` sorts from longest to shortest.
   * - 206–209
     - Try **every** direction, starting from **every** cell.
   * - 210–212
     - Where would the word end? If that's outside the grid, skip this
       start.
   * - 213–222
     - Check each letter's cell. An empty cell is fine. A filled cell is only
       fine if it already holds the **same** letter (the words cross there),
       and never with ``:no-overlap:``. Count the crossings.
   * - 223–224
     - If it fits (and isn't **entirely** on top of another word), keep it as
       an option: its crossings, a random number, and its start and
       direction.
   * - 225–226
     - Nowhere to put this word? Give up on this attempt (``None``).
   * - 228–231
     - Shuffle the options and take the first. About a third of the time
       (``< 0.35``), sort first so the option with the most crossings wins.
       That makes grids where words cross now and then.
   * - 232–237
     - Write the word's letters into the grid, and record its cells.
   * - 238
     - Give back the grid and the positions.

1.3 Choosing the grid size
--------------------------

.. literalinclude:: /_ext/wordsearch/wordsearch.py
   :language: python
   :lines: 255-284
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 258–259
     - The longest word, and the total number of letters.
   * - 260–263
     - No ``:size:``: a square big enough for the longest word, at least 8
       across, and with room for all the letters (about 2.2 times their total
       area, or 2.8 without crossings). ``** 0.5`` is a square root.
       ``+ 0.999`` before ``int`` rounds up.
   * - 268–272
     - If the longest word is longer than the grid's longer side, grow only
       that side, so a wide grid stays wide.
   * - 273–276
     - With ``:no-overlap:``, every letter needs its own cell.
   * - 277–284
     - Try to place the words 40 times. If none works, add a row and a
       column, and try again, up to 40 across.

1.4 Reading the words and building the puzzle
---------------------------------------------

.. literalinclude:: /_ext/wordsearch/wordsearch.py
   :language: python
   :lines: 340-399
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 343–355
     - For each line (skipping blanks and ``#`` comments): split at the first
       ``:`` into word and clue. The grid form keeps only letters and digits,
       in capitals.
   * - 361–367
     - With ``:clues:``, warn about any word without a clue.
   * - 369
     - The allowed directions.
   * - 371–376
     - **The seed.** ``random.Random(seed)`` is a random generator that
       always gives the same numbers for the same seed. With no ``:seed:``,
       the seed is made from the words and directions, so the grid only
       changes if they change. ``md5`` turns that text into a number.
       ``:seed: random`` uses a generator with no fixed seed.
   * - 378–390
     - Build the puzzle, and warn if the grid had to grow.
   * - 392–399
     - Fill every empty cell with a random letter: from A–Z, or (with
       ``:fill: words``) from the words' own letters, which makes decoys
       that look like real fragments.

Lines 401–491 read the remaining options (timer, answers, theme,
instructions and list order), and collect what the JavaScript needs into
``data``: the grid size, each word's cells, and (for ``:seed: random``)
everything needed to build a fresh grid in the browser.

1.5 Writing the HTML
--------------------

.. literalinclude:: /_ext/wordsearch/wordsearch.py
   :language: python
   :lines: 494-509
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 494–503
     - The grid: one ``<span class="ws-cell">`` per letter, with its row and
       column in ``data-r`` and ``data-c``. ``--ws-cols`` and ``--ws-rows`` are
       CSS variables, so the CSS can lay the cells out in a grid of the right
       size.
   * - 505–509
     - An SVG line from the middle of a word's first cell to the middle of
       its last (used for the printed answer key).

``render_html`` (lines 524–602) puts it all together: the title and
instructions, a toolbar, the grid with an **empty** SVG layer on top
(``viewBox="0 0 cols rows"``, line 551), the word or clue list, a status
line, and (with ``:answers: print``) an answer key with lines drawn on it.
The puzzle data goes in ``data-puzzle`` (line 534), as JSON made safe for an
HTML attribute.

.. note::

   As with the other extensions, the answers (each word's cells) are in the
   page's HTML, so they could be found with the browser's developer tools.

----

Part 2 – The JavaScript (``wordsearch.js``)
===========================================

The whole file is one ``DOMContentLoaded`` function. wordsearch has **no**
shared Print/activitygroup section, so it can't unlock an activitygroup.

2.1 The keyboard, and reading the puzzle
----------------------------------------

.. literalinclude:: /_ext/wordsearch/_static/wordsearch.js
   :language: javascript
   :lines: 1-54
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 4–7
     - Twelve colours for found words.
   * - 11–22
     - **One** key listener for the whole page. Each puzzle registers itself
       in ``registry``. A key goes to the puzzle that has focus, or the last
       one used, or the only one. Keys typed into boxes are ignored.
       ``/^(INPUT|TEXTAREA|SELECT)$/`` is a regular expression for those tag
       names.
   * - 24–30
     - For each puzzle, read the JSON from ``data-puzzle``. If it's broken,
       skip this puzzle.
   * - 31–40
     - The grid size, the words, and the page parts.
       ``:not(.ws-grid-key)`` leaves out the printed answer key's grid.
   * - 43
     - ``keyOf([0,0], [0,6])`` makes the text ``"0,0-0,6"``, a key for a
       pair of cells.
   * - 44–54
     - A ``Map`` (a dictionary that can use any value as a key) from each
       word's ends to the word. Each word is added **twice**, once each way
       round, so a word dragged backwards is still found.

2.2 A new grid for ``:seed: random``
------------------------------------

Lines 56–136 repeat the Python's ``try_place`` in JavaScript (compare
section 1.2 line by line: the logic is the same). With ``:seed: random``, a
new grid is built when the page loads and on each Reset, and the letters on
the page are replaced. ``Array.from({ length: rows }, () => ...)`` makes a
list of ``rows`` new rows.

2.3 Toolbar, settings, full screen, printing and timer
------------------------------------------------------

These parts are extras, summarised here:

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Lines
     - What they do
   * - 138–168
     - Shuffle the word list (for ``:sort: random``), and make the Show
       answers, Reset and Print buttons.
   * - 170–289
     - A ⚙ settings panel (theme, letter size, letter highlight). Choices
       are saved in ``localStorage`` under a name made from the page's
       address and which puzzle it is. ``Object.assign({}, teacher, saved)``
       starts from the directive's settings and lays the student's saved
       choices on top.
   * - 291–323
     - Full screen, with the grid sized to fit the screen.
   * - 325–357
     - **Print** copies the puzzle into a hidden ``<iframe>`` (a page inside
       the page) with the CSS, and prints that. So only the puzzle (and its
       answer key page) is printed, and page breaks still work.
   * - 359–394
     - The timer. ``setInterval(drawTimer, 250)`` redraws it 4 times a
       second. ``padStart(2, "0")`` writes 5 seconds as ``05``. A countdown
       turns red in the last 30 seconds, and says "Time's up!" at 0.

2.4 Drawing lines and finding words
-----------------------------------

.. literalinclude:: /_ext/wordsearch/_static/wordsearch.js
   :language: javascript
   :lines: 396-463
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 397–403
     - Show a message, and the "(2 / 5)" count.
   * - 404–408
     - Which cell is at this point on the screen?
       ``document.elementFromPoint(x, y)`` gives the element there. If it's a
       cell in this grid, give back its row and column.
   * - 409–419
     - Draw an SVG line between two cells' middles. See
       :doc:`atomcore_explained` (section 2.2) for making SVG elements.
   * - 421–438
     - **Snap** the end of a drag onto one of the 8 straight directions.
       ``Math.atan2`` gives the angle of the drag. Dividing by 45° and
       rounding picks the nearest direction. Then go as far as the drag
       did, staying inside the grid.
   * - 439–444
     - Mark a word's cells as found.
   * - 446–463
     - **Found:** add the word to the set, draw its line in the next colour
       (or grey, if revealed by Show answers), mark its cells, tick it in the
       list, and update the count.

2.5 Dragging and tapping
------------------------

.. literalinclude:: /_ext/wordsearch/_static/wordsearch.js
   :language: javascript
   :lines: 465-570
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 466–470
     - The drag's start cell, whether dragging, whether it moved, a tapped
       first cell (for tap-tap), and the temporary line.
   * - 472–483
     - Remove or move the temporary line.
   * - 484–499
     - ``tryWord(a, b)``: look up the two end cells. A word not yet found is
       marked found (and if it's the last, finish). One already found says
       "Already found!". Anything else says "try again", and the grid shakes
       briefly (a CSS animation, removed after 350 ms).
   * - 501–512
     - **Finish:** stop the timer and show "All 5 words found!", with the
       time.
   * - 516–530
     - **Pointer down** on a cell: start the timer and a drag, from the tapped
       first cell if there is one.
   * - 532–539
     - **Pointer move** (on the whole window, so the drag keeps working off
       the grid): snap the end and move the temporary line.
   * - 541–555
     - **Pointer up** after a first tap: this is the second tap, so try the
       word between the two cells.
   * - 556–566
     - A press that didn't move: remember it as the first tap, and highlight
       that cell.
   * - 567–569
     - A real drag: try the word.

2.6 Letter highlight, Show answers and Reset
--------------------------------------------

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Lines
     - What they do
   * - 572–603
     - **Letter highlight:** pressing a letter key highlights every cell with
       that letter, and shows "E × 7". The same key again (or Esc) clears it.
   * - 605–626
     - Register this puzzle for the page-wide key listener, and make it
       focusable (``tabindex="0"``) so keys can reach it.
   * - 629–637
     - **Show answers:** mark every word found, in grey.
   * - 639–664
     - **Reset:** clear the lines, ticks and timer, build a new grid (with
       ``:seed: random``), reshuffle the list, and clear the highlight.

----

Part 3 – The CSS (``wordsearch.css``)
=====================================

The grid uses CSS Grid, with ``--ws-cols`` and ``--ws-rows`` (set in the
HTML) for the number of columns and rows. The SVG layer sits exactly on top
of the grid, so its lines line up with the cells. Found cells
(``ws-cell-found``), the tapped first cell (``ws-cell-anchor``) and
highlighted letters (``ws-cell-hint``) each get their own colour, and the
eight themes change the colours through CSS variables.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change ``:directions: easy`` to ``hard``.
#. Add ``:seed: random`` and reload the page a few times.
#. Add a clue to each word (``NUCLEUS : Control centre of the cell``) and
   ``:clues:``.
#. Add ``:timer: 2`` for a two-minute countdown.
