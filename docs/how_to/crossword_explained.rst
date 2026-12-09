==================================
How the crossword extension works
==================================

This page explains the ``crossword`` extension: an interactive, printable
crossword. The words are linked into a grid automatically, and students type
their answers straight into the squares.

**How to read this page:**

#. Start with :ref:`crossword-big-picture` and
   :ref:`crossword-step-by-step`.
#. Then work through the code. The core (building the grid, typing, and
   checking) is shown **in full, with the same line numbers as the real
   file**, with a table for each line. Extras such as the settings panel and
   resizing are summarised.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Try it. Click a square and type. Click a clue to jump to its word:

.. crossword:: Cells
   :wordbank:

   NUCLEUS | Controls the activities of the cell
   CELL WALL | Rigid layer that supports a plant cell
   VACUOLE | Stores cell sap
   RIBOSOME | Makes proteins
   MEMBRANE | Controls what enters and leaves the cell

.. code-block:: rst

    .. crossword:: Cells
       :wordbank:

       NUCLEUS | Controls the activities of the cell
       CELL WALL | Rigid layer that supports a plant cell
       ...

Each line is ``ANSWER | clue``. Spaces and hyphens are left out of the grid,
but show in the letter count: ``CELL WALL`` has the count ``(4,4)``. The
options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:wordbank:``
     - Show the answers in a word bank.
   * - ``:words:``
     - Use only this many words. **↻ New** picks a different set.
   * - ``:hints:``
     - Fill in some letters at the start: a number (``5``) or a percentage
       (``20%``).
   * - ``:first-letters:``
     - Fill in the first letter of every word.
   * - ``:seed:``
     - A number. Change it for a different starting grid.
   * - ``:no-lengths:``, ``:no-save:``
     - Hide the letter counts, or don't save answers in the browser.
   * - ``:letter-size:``, ``:border:``, ``:full-width:``, ``:theme:``
     - How it looks.

Students can change most of these themselves, in ⚙ Settings.


.. _crossword-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)        IN THE STUDENT'S BROWSER
    ──────────────────────────────────        ────────────────────────

      .. crossword:: Cells                      ┌─┬─┬─┬─┬─┬─┬─┐
         NUCLEUS | Controls ...                 │N│U│C│L│E│U│S│   Across
         CELL WALL | Rigid ...                  └─┴─┴─┼─┼─┴─┴─┘   1 Controls ...
            │                                         │E│
            ▼                                         │L│         Down
      crossword.py                                    │L│         2 Rigid ...
      checks the words can all link,                  ...
      and packs the words, clues and     ─ HTML ─▶          ▲
      settings into one data-xw                             │
      attribute (base64)                        crossword.js lays out the
                                                grid ITSELF, draws it, and
                                                handles typing and checking

**The grid is laid out in the browser**, not in Python. That's so the
**↻ New** button can make a fresh pattern (or a new selection of words)
without rebuilding the site. The Python lays out a grid too, but only to
**check** at build time that every word can link in, and to warn you if one
can't.

**Everyone gets the same grid** because the layout uses a **seeded** random
generator: random-looking numbers that are always the same for the same seed.
The seed is made from the words, so it only changes if they change.

**The grid has no black squares.** Each word must cross at least one other
word, and words can't sit side by side. Empty spaces are just left blank.


.. _crossword-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``crossword.py`` lines 318–397) reads each answer and clue, and
   works out each letter count.
#. It lays out a test grid (lines 102–239) and warns about any word that
   won't link.
#. ``visit_crossword_html`` (lines 282–291) writes an almost empty ``<div>``
   with all the data in ``data-xw``.

B. When a student opens the page
--------------------------------

4. ``crossword.js`` reads the data and lays out the grid from the seed (lines
   66–209).
5. It builds a list of squares and words (lines 269–286), and draws the
   grid, clues and buttons (lines 345–439).
6. Saved answers are put back, or hint letters are chosen (lines 221–242).

C. When the student types
-------------------------

7. Each letter goes in the square, and the cursor moves on through the word
   (lines 1002–1021).
8. **Check** marks wrong letters in red (lines 1024–1036). The status line
   says when the puzzle is solved (lines 1078–1099).

----

Part 1 – The Python (``crossword.py``)
======================================

1.1 Cleaning answers and counting letters
-----------------------------------------

.. literalinclude:: /_ext/crossword/crossword.py
   :language: python
   :lines: 70-91
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 70–72
     - Keep only letters and digits, in capitals: ``Cell wall`` becomes
       ``CELLWALL``. ``[^A-Z0-9]`` means "anything that's **not** a capital
       letter or digit".
   * - 75–91
     - The letter count. ``re.split(r"(\s+|-)", ...)`` splits at spaces and
       hyphens, and the round brackets keep them in the list. Each word part
       becomes its length, each space a comma, and each hyphen a hyphen: so
       ``X-ray`` gives ``1-3``.
   * - 90
     - Remove any commas or hyphens left at the start or end.

1.2 The grid, as a dictionary
-----------------------------

The grid can grow in any direction, so instead of a fixed table it's a
**dictionary** of filled squares: ``(row, column)`` → letter. Rows and
columns can even go below 0 while it's being built.

.. literalinclude:: /_ext/crossword/crossword.py
   :language: python
   :lines: 98-159
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 98–99
     - Across is a step of one column ``(0, 1)``. Down is one row ``(1, 0)``.
   * - 106–109
     - The letters, the direction(s) of the word(s) through each square, the
       words placed so far, and the number of crossings.
   * - 111–114
     - The smallest and largest row and column used.
   * - 116–131
     - **Can the word go here?** Give back the number of crossings, or
       ``-1`` if not.
   * - 120–121
     - The squares just before the start and just after the end must be
       empty. Otherwise the word would run into another one.
   * - 123–128
     - A filled square is only allowed if it has the **same letter**, and
       isn't already part of a word going the **same way**. Count it as a
       crossing.
   * - 129–130
     - An empty square mustn't have a letter on either side of it (to the
       left and right of a down word, or above and below an across word).
       Otherwise the word would sit side by side with another, making
       nonsense words.
   * - 133–140
     - Write the word's letters in, and record its direction in each square.
   * - 142–159
     - **Every place the word could cross.** For each letter already in the
       grid, and each matching letter in the new word, try lining them up,
       across and down. ``seen`` stops the same position being tried twice.
       ``yield`` gives back each good position one at a time (this is a
       **generator**: a function that hands out results as it goes).

1.3 Building and scoring grids
------------------------------

.. literalinclude:: /_ext/crossword/crossword.py
   :language: python
   :lines: 162-204
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 163–165
     - Put the first word at ``(0, 0)``, across or down at random.
   * - 166–170
     - Keep going round the words still to place, as long as at least one
       was placed last time round. A word that can't link now might link
       once another word is in.
   * - 174–181
     - Score each possible position. **More crossings** scores higher. A
       **bigger** grid, or one that's **less square**, scores lower. A
       little randomness breaks ties. Keep the best.
   * - 182–185
     - Place the best one.
   * - 189–204
     - Try 250 times, each with the words in a slightly different order
       (longest first, with some randomness). Keep the grid that places the
       **most words**, then the best score. Comparing ``key`` pairs compares
       the first item first, then the second.

``build_puzzle`` (lines 207–239) numbers the words and lists any that
couldn't be placed. Only that list is used, for the warning in 1.4.

1.4 Reading the words, and writing the HTML
-------------------------------------------

.. literalinclude:: /_ext/crossword/crossword.py
   :language: python
   :lines: 282-291
   :lineno-match:

.. literalinclude:: /_ext/crossword/crossword.py
   :language: python
   :lines: 318-397
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 284
     - Turn the data into JSON, then into **base64**: text made only of
       letters, digits, ``+``, ``/`` and ``=``. That can go safely inside an
       HTML attribute without any escaping.
   * - 285–290
     - Write an empty ``<div>`` with the data in ``data-xw``. The
       ``<noscript>`` message only shows if JavaScript is off.
   * - 320–341
     - For each line: skip blanks and ``#`` comments, warn about lines
       without ``|``, answers shorter than 2 letters, missing clues and
       repeated answers. Store each answer, clue and letter count.
   * - 343–345
     - At least two words are needed.
   * - 347–351
     - The seed: ``:seed:`` if given, otherwise made from the answers with
       ``md5``. The comment explains why Python's own ``hash()`` isn't used:
       it gives a different number each time Python runs.
   * - 353–364
     - If all the words are used, lay out a test grid, and warn about any
       word that won't link.
   * - 366–367
     - An id for the puzzle, such as ``crossword-how_to-crossword_explained-0``.
   * - 370–390
     - Everything the browser needs. ``key`` is a code made from the words,
       used in the save name, so changing the words starts students afresh.

.. note::

   The browser uses its own random generator, so its grid isn't the same as
   the test grid. Both follow the same rules, so a word that links in one
   will almost always link in the other.

----

Part 2 – The JavaScript (``crossword.js``)
==========================================

The whole file is an IIFE (lines 7–1174). It uses two **classes**:
``Grid`` (for laying out) and ``Crossword`` (one for each puzzle on the page).

.. note::

   A ``class`` is the modern way of writing a constructor and its prototype
   (compare :doc:`flashcards_explained`, section 2.2). ``constructor`` runs
   when ``new Crossword(root)`` makes a puzzle, and every other function
   inside the class is shared by all puzzles. Inside them, ``this`` is the
   puzzle.

2.1 Helpers and seeded random numbers
-------------------------------------

.. literalinclude:: /_ext/crossword/_static/crossword.js
   :language: javascript
   :lines: 10-60
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 10–12
     - Two names for the directions, ``other`` to swap them, and ``key``
       to make the text ``"3,5"`` for row 3, column 5.
   * - 18–23
     - Undo the base64. ``atob`` turns base64 back into bytes, and
       ``TextDecoder`` reads them as UTF-8 text (so letters like é come back
       correctly). Then ``JSON.parse``.
   * - 25–30
     - ``el(tag, class, text)`` makes an element in one line.
   * - 33–41
     - **A seeded random generator** (called mulberry32).
       ``seededRandom(42)`` gives back a **function**. Each call gives the
       next number between 0 and 1, and the same seed always gives the same
       numbers. It's a closure (see :ref:`js-closures`): the function
       remembers ``a`` and changes it each time. The lines inside mix up the
       number's bits; you don't need to follow them.
   * - 43–50
     - Shuffle a list, with the seeded generator if one is given.
   * - 52–60
     - Load, save and remove in ``localStorage``, ignoring any errors.

2.2 Laying out the grid
-----------------------

Lines 66–169 are the same as the Python in sections 1.2 and 1.3, translated
into JavaScript. A few differences in how it's written:

* The grid is a ``Map`` with text keys such as ``"3,5"``, because a list
  such as ``[3, 5]`` can't be used as a key the way a Python tuple can.
* ``this.dirs`` holds ``"a"``, ``"d"`` or ``"ad"``, so ``includes(d)`` checks
  whether a word already goes that way.
* ``*candidates(word)`` is a generator, as in Python: the ``*`` before its
  name allows ``yield``, and ``for (const [r, c, d, crosses] of
  g.candidates(word))`` uses each position it gives.
* ``place`` keeps track of the smallest and largest row and column as it
  goes (lines 101–102), instead of working them out each time.

.. literalinclude:: /_ext/crossword/_static/crossword.js
   :language: javascript
   :lines: 173-209
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 174–178
     - Shuffle the words with the seeded generator. Take the first ``n`` (all
       of them, unless ``:words:`` is set). The rest are spares.
   * - 179
     - Fewer attempts with more words, so it stays quick: between 40 and 150.
   * - 181–187
     - Lay out the chosen words, up to 6 times. Keep the best. If a word
       couldn't link and there are spares, swap a spare in for it and try
       again.
   * - 188–195
     - If a word still won't link and there are no spares left, try up to 8
       more layouts, keeping the best. They use the same seeded generator, so
       everyone still gets the same puzzle, and a layout where every word
       already fits doesn't change.
   * - 198–201
     - **Number the words.** Find each word's starting square (``Set``
       removes repeats, since an across and a down word can start in the same
       square). Sort them top to bottom, then left to right, and number them
       1, 2, 3 ... in that order, as in a printed crossword.
   * - 202–206
     - Make each word's details: its entry, number, direction and starting
       square. Subtracting ``g.r0`` and ``g.c0`` moves the grid so it starts
       at row 0, column 0.
   * - 207
     - Across words first, then down, each in number order.

2.3 Starting a puzzle, and the squares
--------------------------------------

.. literalinclude:: /_ext/crossword/_static/crossword.js
   :language: javascript
   :lines: 220-286
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 223
     - Read the data from ``data-xw``.
   * - 224–227
     - The save names, made from the page address, the puzzle's id and the
       words' ``key``. Load the student's settings.
   * - 229–232
     - Load saved answers. They're only used if they were for the same
       number of words. Then lay out and draw the grid (from the saved seed,
       if the student had pressed **↻ New**), and put the answers back. If
       there were no saved hint letters, choose new ones.
   * - 235–241
     - Resize on window changes, react to full screen, and close any open
       menu when clicking elsewhere.
   * - 244–248
     - How many words to use (0 means all).
   * - 251–259
     - Lay out a grid from a seed, build the model, and draw it.
   * - 261–266
     - **↻ New:** a random seed, so a different grid.
   * - 269–286
     - **The model.** For each word, for each letter, find or make that
       square's object: its position, the correct letter (``sol``), its
       number, and the words through it (``words.across`` and
       ``words.down``). A square where two words cross is shared, so it
       belongs to both. Each word also gets the list of its squares, and its
       first square gets its number.

2.4 Drawing the grid and clues
------------------------------

.. literalinclude:: /_ext/crossword/_static/crossword.js
   :language: javascript
   :lines: 345-439
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 348
     - Empty the ``<div>``, so it can be redrawn (such as after **↻ New**).
   * - 350–356
     - Name, Class and Date lines (only shown when printed).
   * - 359–362
     - The toolbar and settings panel (summarised in 2.7).
   * - 367–369
     - The current clue, shown above the grid.
   * - 372–374
     - A CSS grid with the right number of columns and rows.
   * - 376–396
     - For every position: a blank ``<div>`` if there's no letter, otherwise
       a square with its number, an ``<input>`` to type in, and the answer in
       a hidden ``<span class="xw-sol">`` (shown only on the printed answer
       sheet). ``maxLength = 2`` lets a phone keyboard add a second letter,
       which the code then replaces (see 2.5).
   * - 400–402
     - The status line. ``aria-live`` makes screen readers read out changes.
   * - 405–426
     - The Across and Down clue lists. Clicking a clue jumps to its word.
       Each word remembers its clue (``w.li``) to highlight it later.
   * - 429–438
     - The word bank, in alphabetical order. ``localeCompare`` compares text
       the way a dictionary does.

2.5 Typing, and moving around
-----------------------------

.. literalinclude:: /_ext/crossword/_static/crossword.js
   :language: javascript
   :lines: 842-1021
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 844–852
     - Clicking a square that was **already** selected, where two words
       cross, switches between across and down. ``pointerdown`` happens
       before ``focus``, so it can note whether the square was selected
       already.
   * - 853–856
     - When a square gets focus, highlight its word, and select its letter,
       so typing replaces it.
   * - 859–864
     - A backup for phone keyboards, which don't always say which key was
       pressed. Take the **last** letter typed in the box.
   * - 867–874
     - A letter or digit key: enter it. ``preventDefault`` stops the browser
       also typing it into the box.
   * - 875–890
     - Arrow keys. The first press in a new direction just turns to that
       direction. After that, it moves to the next square that way,
       skipping blanks.
   * - 892–895
     - ``?`` reveals the letter in this square.
   * - 896–905
     - **Backspace** clears this square, or if it's already empty, goes back
       one square and clears that (skipping hint letters).
   * - 910–914
     - Space or Enter switches between across and down.
   * - 915–921
     - **Tab** goes to the next word (Shift + Tab, the one before).
       ``% this.words.length`` wraps round from the last word to the first.
   * - 929–931
     - The word being worked on.
   * - 933–941
     - Find the next square in a direction, skipping blanks.
   * - 944–949
     - The next (or previous) square in the current word. ``w.cells[i] ||
       null`` gives ``null`` past either end.
   * - 956–965
     - Jump to a word: its first empty square, stepping back over hint
       letters just before it.
   * - 967–992
     - **Select a square:** highlight its word and clue (and the crossing
       word's clue more faintly), and show the clue above the grid. If the
       clue list scrolls, scroll it to show the clue.
   * - 995–1000
     - Put a letter in a square (never in a hint square), and remove any red
       or green from Check.
   * - 1002–1021
     - **Enter a letter.** On a hint square, typing the hint letter just
       moves on. Any other letter goes into the next square that **isn't** a
       hint. That way, typing the whole word works, and so does typing just
       the missing letters. Otherwise, put the letter in, move to the next
       square, and save.

2.6 Check, Reveal, Clear, status and saving
-------------------------------------------

.. literalinclude:: /_ext/crossword/_static/crossword.js
   :language: javascript
   :lines: 1024-1127
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1024–1036
     - **Check:** each filled square (not hints) turns green or red. Then say
       how many letters are wrong.
   * - 1038–1059
     - **Reveal** a letter, the word, or the whole puzzle. Revealed squares
       get ``xw-revealed`` so they can be shown differently.
   * - 1061–1069
     - **Clear** every answer (hint letters stay).
   * - 1071–1076
     - Show a message for 4 seconds, then go back to the normal status.
   * - 1078–1099
     - **Status.** Grey out the clues of filled words, and cross off correct
       words in the word bank. "Solved! Well done." only shows if the
       student solved it **without** revealing anything. Otherwise, say how
       much was revealed, or how many words are filled in.
   * - 1102–1113
     - **Save:** the seed, the typed letters (with ``!`` after revealed ones),
       and the hint squares.
   * - 1116–1127
     - **Restore:** put the letters back. Use the saved hint squares only if
       the hint settings haven't changed.

2.7 The other parts
-------------------

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Lines
     - What they do
   * - 441–523
     - The toolbar: **✓ Check**, **💡 Reveal letter** (with a ▾ menu for the
       word or whole puzzle), **Clear**, and **↻ New**, which changes to "Sure? Click
       again" for 3 seconds if anything's been typed. 🖨 Print (a blank copy
       or the answer key), ⚙ Settings and full screen.
   * - 525–551
     - Full screen, and closing menus.
   * - 552–708
     - The ⚙ panel: letter size, fill width, hints (with ↻ for new hint
       letters), first letters, number of words, theme, border, and Reset.
       Changes are saved in ``localStorage``.
   * - 710–723
     - A label for screen readers, such as "1 across, letter 3 of 7". A
       square where two words cross gets both, joined by ``;``.
   * - 725–795
     - Work out the square size, so the grid fits the page (or the screen, in
       full screen, with the clues beside it).
   * - 797–839
     - **Hints:** spread hint letters across the words, a few at a time,
       never filling a whole word. Hint squares are read-only.
   * - 1130–1161
     - **Print:** copy the puzzle, clean the copy (no answers, colours or
       highlights), size the squares to fit A4 in millimetres, add it to the
       page, and print. The CSS hides everything else (see Part 3).
   * - 1164–1173
     - Make a ``Crossword`` for each puzzle, once each. If one fails, show
       the error message in its place.

crossword has **no** shared Print/activitygroup section, so it can't unlock
an activitygroup.

----

Part 3 – The CSS (``crossword.css``)
====================================

Printing is the most interesting part of the CSS:

.. literalinclude:: /_ext/crossword/_static/crossword.css
   :language: css
   :lines: 425-431
   :lineno-match:

.. literalinclude:: /_ext/crossword/_static/crossword.css
   :language: css
   :lines: 464-476
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 425
     - The print copy is hidden on screen.
   * - 428–431
     - When printing, with ``xw-printing`` on the ``<body>`` (JS line 1153),
       hide **every** direct child of the ``<body>`` except the print copy.
       ``>`` means "direct child", and ``:not(...)`` means "except".
   * - 464–465
     - On the answer sheet, hide the typing boxes (and hint squares' boxes).
   * - 466–476
     - Show the hidden ``xw-sol`` letters instead, centred in each square.
       ``inset: 0`` stretches the letter over the whole square.

Square sizes use the CSS variable ``--xw-cell``, set by the JavaScript (in
pixels on screen, and millimetres when printing). The themes change colour
variables such as ``--xw-solved``.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add ``:first-letters:``.
#. Add ``:hints: 30%``.
#. Add more words, then ``:words: 4``. Press **↻ New** a few times.
#. Add a word that shares no letters with the others, such as ``XYZ | test``.
   ``make html`` warns that it couldn't link.
