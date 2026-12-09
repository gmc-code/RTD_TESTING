=================================
How the graphing extension works
=================================

This page explains the ``graphing`` extension: a results table and graph
paper for plotting a line graph. Students fill in (or are given) the
results, plot the points by clicking, and check them. The graph paper is
**true size**, so it prints as real 1 cm squares.

**How to read this page:**

#. Start with :ref:`graphing-big-picture` and
   :ref:`graphing-step-by-step`.
#. Then work through the code. The core (choosing the scales, drawing the
   paper, plotting and checking) is shown **in full, with the same line
   numbers as the real file**, with a table for each line. Extras such as
   the settings and full screen are summarised.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`atomcore_explained` first, for drawing with SVG.

Try it. Plot the four averages, then press **Check points**:

.. graphing::
   :iv: Length of pendulum
   :iv-unit: cm
   :dv: Time for 10 swings
   :dv-unit: s

   20, 9.1, 8.9, 9.0
   40, 12.6, 12.8, 12.7
   60, 15.6, 15.4, 15.5
   80, 18.0, 17.9, 18.1

.. code-block:: rst

    .. graphing::
       :iv: Length of pendulum
       :iv-unit: cm
       :dv: Time for 10 swings
       :dv-unit: s

       20, 9.1, 8.9, 9.0
       40, 12.6, 12.8, 12.7
       ...

Each line is the independent variable's value, then one value (an average)
or up to three trials. With trials, the averages are worked out. With no
data lines, students fill in the whole table themselves. The main options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:iv:``, ``:iv-unit:``, ``:dv:``, ``:dv-unit:``
     - The variables' names and units. Left out, students type them.
   * - ``:title:``, ``:title-form:``
     - A title, or build one: ``effect`` ("The effect of length on time",
       the default), ``vs`` ("Time vs length") or ``none``.
   * - ``:rows:``, ``:trials:``
     - Rows (2 to 12) and trial columns (``averages``, or 1 to 3) for an
       empty table.
   * - ``:width:``, ``:height:``, ``:divisions:``
     - Graph paper size in cm (default 12 × 12), and small squares per cm
       (default 5).
   * - ``:line:``
     - ``points`` (point to point, the default), ``bestfit`` or ``none``.
   * - ``:zero:``
     - Which axes start at 0: ``both`` (default), ``x``, ``y`` or ``none``.
   * - ``:tolerance:``
     - How close a point must be, in small squares (default 0.5).
   * - ``:editable:``, ``:show-coordinates:``, ``:no-solution:``,
       ``:no-settings:``, ``:no-fullscreen:``
     - Let students change given data, show the pointer's position, hide
       Show answer, and hide extras.


.. _graphing-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)        IN THE STUDENT'S BROWSER
    ──────────────────────────────────        ────────────────────────

      .. graphing::                            Results table      ┌──────────────┐
         :iv: Length of pendulum               ┌────┬──────────┐  │      ×       │
         20, 9.1, 8.9, 9.0                     │ 20 │ ... │9.0 │  │   ×          │
            │                                  │ 40 │ ... │12.7│  │×             │
            ▼                                  └────┴──────────┘  └──────────────┘
      graphing.py                                     │             click to plot
      checks the options and data,     ── HTML ─▶     ▼
      and puts them in one             graphing.js builds the table, works out
      data-config attribute (JSON)     the averages and scales, draws the paper
                                       in SVG, and checks the points

**Almost everything happens in the browser.** The Python only checks the
options and data. The JavaScript builds the table and the graph, because
students can type their own results and change the settings, and the graph
must be redrawn each time.

**One SVG unit is one millimetre.** The graph paper is an SVG drawing, and
its ``viewBox`` is measured in mm. The SVG is then given its width in real
``mm`` (such as ``width: 140mm``), so 10 units always print as exactly 1 cm.

**Choosing the scales.** Each axis needs a "nice" value per centimetre: 1, 2
or 5 times a power of ten (such as 0.2, 5 or 10). The smallest one that fits
all the data on the paper is chosen. For the example above, on 12 cm:

.. code-block:: text

    lengths 0 to 80 cm:   1, 2 or 5 cm per cm won't reach 80 in 12 cm.
                          10 cm per cm reaches 120. ✓
    times 0 to 18.0 s:    1 s per cm reaches 12, too short.
                          2 s per cm reaches 24. ✓

**Checking.** Each correct point is matched to the nearest student point
within the tolerance (half a small square, by default). Matched points turn
green, and the rest red. When every point is right, the block tells an
enclosing :doc:`activitygroup <activitygroup_explained>`.


.. _graphing-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``_parse_data`` (``graphing.py`` lines 123–160) reads each line of
   numbers.
#. ``run`` (lines 162–219) works out the number of trials, collects every
   setting in ``config``, and writes an empty ``<div>`` with it in
   ``data-config``.

B. When a student opens the page
--------------------------------

3. ``graphing.js`` builds the results table (lines 145–234), the settings,
   and the buttons (lines 236–335).
4. If the teacher gave the data, it draws the graph paper straight away
   (line 1022).

C. Drawing the graph
--------------------

5. ``readTable`` works out the averages and the points (lines 341–404).
6. ``chooseScale`` picks each axis's scale (lines 46–65).
7. ``buildGraph`` draws the grid, the axes, the numbers and the titles
   (lines 473–580).

D. Plotting and checking
------------------------

8. Clicking adds a cross, snapped to the nearest half small square. Dragging
   moves it, and clicking it removes it (lines 625–706).
9. **Check points** marks each one right or wrong (lines 780–816).

----

Part 1 – The Python (``graphing.py``)
=====================================

1.1 Checking the options
------------------------

Lines 30–93 check each option: the size must be 4 to 25 cm, divisions 1, 2,
4, 5 or 10, rows 2 to 12, and so on. ``raise ValueError("...")`` stops with a
message Sphinx shows. ``trials_option`` (lines 53–64) also accepts the word
``averages`` for 0.

1.2 Reading the data
--------------------

.. literalinclude:: /_ext/graphing/graphing.py
   :language: python
   :lines: 25-27
   :lineno-match:

.. literalinclude:: /_ext/graphing/graphing.py
   :language: python
   :lines: 123-160
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 27
     - A pattern for a number: an optional sign, then digits with an
       optional decimal point (``12``, ``12.5``, ``12.``), or a point and
       digits (``.5``). ``^`` and ``$`` mean the **whole** text must match.
   * - 135
     - Split the line at commas, semicolons, tabs or spaces.
       ``if c != ''`` drops any empty pieces.
   * - 136–141
     - Any piece that isn't a number? Warn and skip the line.
   * - 142–153
     - At least two numbers are needed (the IV and one value). More than four
       (the IV and 3 trials)? Use the first four.
   * - 154
     - The numbers are kept as **text**, as the teacher typed them, so the
       table shows ``9.0`` and not ``9``.
   * - 156–160
     - Use only the first 12 rows.

1.3 Building the settings
-------------------------

.. literalinclude:: /_ext/graphing/graphing.py
   :language: python
   :lines: 162-219
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 164
     - The most values after the IV on any line. ``default=0`` is used if
       there are no lines.
   * - 166–177
     - The number of trials: from ``:trials:`` (dropping extra columns), or
       from the data. One value per line means averages only (0), and more
       means that many trials.
   * - 184–208
     - Every setting, with its default. ``rows`` is at least the number of
       data lines. ``:zero:`` becomes two true/false settings, one for each
       axis.
   * - 210
     - Turn the settings into JSON, made safe for an HTML attribute.
   * - 214
     - ``data-activitygroup-events="check answer"`` tells an enclosing
       activitygroup that this block will report when it's finished, either
       by Check or by Show answer (see :doc:`activitygroup_explained`).
   * - 219
     - Give back the HTML as a ``raw`` node, so Sphinx puts it in the page
       exactly as it is.

----

Part 2 – The JavaScript (``graphing.js``)
=========================================

The whole file is an IIFE (lines 4–1039). Each graph is set up by one big
function, ``initBlock`` (lines 91–1024). All the smaller functions are
**inside** it, so they share its variables (``config``, ``state``, the table
and so on) as closures (see :ref:`js-closures`).

2.1 Helpers, scales and the line of best fit
--------------------------------------------

.. literalinclude:: /_ext/graphing/_static/graphing.js
   :language: javascript
   :lines: 12-87
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 12–24
     - Make an SVG element (see :doc:`atomcore_explained`, section 2.2) or
       an HTML element in one line.
   * - 27–29
     - Computers store decimals slightly inaccurately, so ``0.1 + 0.2`` gives
       ``0.30000000000000004``. ``toPrecision(12)`` rounds to 12 significant
       figures, which removes this.
   * - 32–36
     - Turn text into a number, or ``null`` if it isn't one. ``3,5`` is
       accepted as ``3.5`` (as some countries write it).
   * - 38–41
     - Count the decimal places in some text: ``"12.75"`` has 2.
       ``\.(\d+)$`` matches a point and the digits after it at the end.
   * - 46–50
     - **Choose a scale.** If the axis starts at 0, stretch the range to
       include 0.
   * - 51–53
     - The range, and roughly the value per cm needed. ``Math.log10`` gives
       its power of ten (for 6.67 that's 0.82, which rounds down to 0).
       Start one power lower, to be safe.
   * - 55–57
     - Try 1, 2 and 5 times each power of ten, smallest first.
   * - 58
     - Where the axis would start: the largest whole number of steps at or
       below the smallest value. ``1e-9`` (0.000000001) allows for tiny
       rounding errors.
   * - 59–61
     - If ``cm`` steps from there reach the largest value, this scale fits.
       Give back the start, the step and the number of cm.
   * - 64
     - (Should never be needed.) Just fit the range exactly.
   * - 67–75
     - The numbers along an axis, with enough decimal places for the step:
       a step of 0.2 gives ``0.0, 0.2, 0.4``.
   * - 78–87
     - **Line of best fit**, by "least squares": the straight line that's as
       close as possible to all the points. ``slope`` is its gradient, and
       ``intercept`` is where it crosses the y-axis. If every point has the
       same x, there's no such line (``null``).

2.2 Setting up, and the results table
-------------------------------------

.. literalinclude:: /_ext/graphing/_static/graphing.js
   :language: javascript
   :lines: 91-123
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 93–99
     - Read the settings from ``data-config``, then empty the ``<div>``.
   * - 101–103
     - The table is locked if the teacher gave the data (unless
       ``:editable:``). A name or unit the teacher gave is locked too.
   * - 105–123
     - Everything that can change: the settings, whether the paper has been
       drawn, the student's points, the correct points, and the scales.
       Points are stored as **data values** (such as ``{x: 40, y: 12.7}``),
       not positions on the paper, so they stay correct when the paper is
       redrawn at a different size.

Lines 125–335 build the page:

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Lines
     - What they do
   * - 148–195
     - The table headings: a box each for the variables' names and units
       (read-only if the teacher set them), and "Trial 1 … Average" headings.
       ``colSpan`` and ``rowSpan`` make a heading cover several columns or
       rows.
   * - 197–223
     - One row of number boxes per result, plus an Average cell.
       ``inputMode = "decimal"`` gives a number keypad on phones.
   * - 225–238
     - **+ Row**, **− Row**, and **Draw graph paper** (not needed if the
       teacher gave the data, as it's drawn straight away).
   * - 241–292
     - ⚙ Graph settings, inside a ``<details>`` element: a heading
       (``<summary>``) that opens and closes by itself, with no JavaScript
       needed.
   * - 295–335
     - The graph area, and the Check points, Draw my line, Show answer, Clear
       points and Print buttons (hidden until the paper is drawn).

2.3 Reading the table
---------------------

.. literalinclude:: /_ext/graphing/_static/graphing.js
   :language: javascript
   :lines: 341-404
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 347–358
     - Decimal places for the averages: ``:average-dp:`` if given, otherwise
       the most decimal places in any trial. ``Array.from(tbody.rows)`` turns
       the table's rows into a real list, so ``forEach`` can be used.
   * - 360–368
     - For each row: get the text in each box, and clear any red. Skip rows
       that are completely empty.
   * - 370–377
     - Turn each box into a number: ``undefined`` if empty, ``null`` if it
       isn't a number. A box that isn't a number turns red, and the first
       such problem is kept as the message. ``error = error || "..."`` keeps
       the first message, not the last.
   * - 379–387
     - The average of the trials that were filled in. ``reduce`` adds them up
       (see :ref:`js-array-methods`). With trials, round it, and show it in
       the Average cell.
   * - 389–397
     - A missing IV or DV value is a problem. Otherwise, add the point.
   * - 400–403
     - At least 2 points are needed. Give back the points, any problem, and
       whether anything was typed.

Lines 406–433 build the axis titles, such as ``Length of pendulum (cm)``,
and the graph title. ``midSentence`` turns ``Length`` into ``length`` for
"The effect of length of pendulum on ...", but leaves names such as ``pH``
alone.

2.4 Drawing the graph paper
---------------------------

.. literalinclude:: /_ext/graphing/_static/graphing.js
   :language: javascript
   :lines: 470-580
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 470–471
     - **Data value to position in mm.** How many steps from the axis
       start, times 10 mm. ``toY`` is subtracted from the bottom, because
       in SVG, y counts **downwards** from the top.
   * - 475–476
     - The paper's size in mm, and the size of a small square: with 5 per
       cm, 2 mm.
   * - 478–482
     - The numbers for each axis, and the longest, to work out how much room
       they need.
   * - 485–496
     - The margins around the paper (bigger for longer numbers), and the
       total size.
   * - 499–513
     - Empty the area, add the title above the paper, and make the SVG with
       a ``viewBox`` in mm. ``sizeGraph`` (lines 455–468) then sets its
       width and height in real ``mm``, so it's true size.
   * - 518–533
     - **The grid.** A line every small square, across and down. Every
       ``divisions``-th line is a cm line (``i % state.divisions === 0``).
       With 10 per cm, every 5th is a half-cm line. Each kind gets a class,
       so the CSS can make cm lines darker.
   * - 536–537
     - The two axes.
   * - 540–554
     - The numbers along each axis, with a short tick mark. If the numbers
       along the bottom are long, every second one is left out, so they
       don't overlap.
   * - 557–563
     - The axis titles. The vertical one is turned round with
       ``rotate(-90 x y)``: 90° anticlockwise about the point ``(x, y)``.
   * - 566–568
     - A **clip path**: lines drawn in a group that uses it are cut off at
       the edge of the grid, so a line of best fit can't run onto the
       numbers.
   * - 570–572
     - Three layers, from bottom to top: lines, the correct points, and the
       student's crosses.
   * - 575–577
     - An invisible rectangle on top, a little bigger than the grid, that
       catches the clicks.

``drawLine`` and ``renderMarks`` (lines 582–621) draw the lines and points:
a line joining the points in order (``polyline``), or the line of best fit;
the correct points as blue circles; and each student point as a cross (an
SVG ``path`` with two diagonal strokes), coloured if it's been checked.

2.5 Plotting with the mouse or a finger
---------------------------------------

.. literalinclude:: /_ext/graphing/_static/graphing.js
   :language: javascript
   :lines: 625-706
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 625–629
     - **Screen position to mm.** ``getScreenCTM()`` describes how the SVG
       is stretched and moved on the screen. ``.inverse()`` undoes that, so
       ``matrixTransform`` turns the pointer's screen position into a
       position in the SVG's own mm. This works however big the SVG is
       shown, including in full screen.
   * - 632–642
     - **Snap** to the nearest half small square (1 mm, with 5 per cm), keep
       it on the grid, and turn it into data values.
   * - 644–651
     - Is there a cross within 2.2 mm? Give back the nearest one, or ``-1``.
       ``Math.hypot(dx, dy)`` is the distance (by Pythagoras).
   * - 653–657
     - Remove the right and wrong colours, and the feedback.
   * - 662–676
     - **Pointer down.** On a cross: start dragging it. Elsewhere: add a new
       cross there. ``setPointerCapture`` sends all of this pointer's moves to
       the rectangle, even if it leaves it.
   * - 678–693
     - **Pointer move.** Show the position (with ``:show-coordinates:``). If
       dragging, move the cross when it reaches a new snap position.
   * - 695–703
     - **Pointer up.** A cross that was pressed but **not** moved is removed.
       So one tap removes a cross, and a drag moves it.

2.6 Drawing, checking and the answer
------------------------------------

.. literalinclude:: /_ext/graphing/_static/graphing.js
   :language: javascript
   :lines: 715-842
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 717–720
     - **Tell an activitygroup.** Send an ``activitygroup:complete`` event,
       saying how (``check`` or ``answer``). ``bubbles: true`` lets it travel
       up to the group around the block (see :doc:`activitygroup_explained`).
   * - 722–729
     - Turn buttons on or off, and change their labels.
   * - 732–756
     - **Draw from the table.** Read it, and stop with a message if there's
       a problem. Otherwise, the points are the correct answer. Work out the
       scales from the smallest and largest x and y, and draw.
       ``Math.min.apply(null, xs)`` finds the smallest number in a list.
   * - 761–768
     - Typing in the table updates the averages, and redraws the paper if
       it's already drawn.
   * - 770–778
     - Add or remove a row (keeping 2 to 12).
   * - 780–786
     - **Check.** The tolerance in mm: 0.5 of a 2 mm square is 1 mm. Mark
       every cross wrong to start with.
   * - 788–801
     - For each correct point, find the closest cross that's within the
       tolerance across **and** up, and not already matched. Mark it right.
       So each cross can only count once.
   * - 803–814
     - All right, with no extras? Say so, and tell the activitygroup.
       Otherwise, say how many are right, wrong and missing.
   * - 818–822
     - **Draw my line** through the student's own crosses.
   * - 825–833
     - **Show answer:** show the correct points, and tell the activitygroup.
       Plotting stays off until **Start again**.
   * - 835–842
     - **Clear points** (or Start again): remove every cross.

2.7 The other parts
-------------------

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Lines
     - What they do
   * - 846–872
     - **Print.** The block itself (not a copy) is moved into a holder at the
       end of the page, so the typed results and crosses are printed too. A
       comment is left where it was, so it can be put back after printing.
       The CSS hides everything else.
   * - 883–934
     - **Questions in full screen.** In an activitygroup, the questions are
       outside the block, so full screen would hide them. They're moved
       under the table while in full screen, and put back afterwards. A
       ``MutationObserver`` watches the group's ``class``, so the questions
       still unlock while they're moved.
   * - 936–995
     - **Full screen:** the table and graph fill the screen, and the paper is
       scaled up (in pixels) to make plotting easier. If the browser won't
       allow real full screen, CSS fakes it (``pseudo``).
   * - 1002–1019
     - **Settings** changes redraw the paper.
   * - 1022–1023
     - With the teacher's data, draw straight away. Otherwise, just get the
       table ready.
   * - 1026–1031
     - Set up each graph on the page, once each.

----

Part 3 – The CSS (``graphing.css``)
===================================

.. literalinclude:: /_ext/graphing/_static/graphing.css
   :language: css
   :lines: 300-332
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 300–303
     - The grid lines' thicknesses, **in mm** (because one SVG unit is one
       mm): 0.1 mm for small squares, 0.26 mm for cm lines, and 0.4 mm for the
       axes.
   * - 307, 313
     - The numbers are 3 mm tall, and the axis titles 3.6 mm.
   * - 318–322
     - The click layer is see-through, with a crosshair cursor.
       ``touch-action: none`` stops a finger dragging on it from scrolling
       the page.
   * - 324–332
     - The crosses, and their green and red colours after checking.

When printing (lines 528–552), the buttons are hidden, the grid lines'
colours are printed exactly (``print-color-adjust: exact``), and with the
Print button, everything except the graph is hidden.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add ``:line: bestfit``. Plot the points, then
   press **Draw my line**.
#. Add ``:divisions: 10`` and ``:show-coordinates:``.
#. Remove all four data lines and add ``:trials: 3``. Fill in the table
   yourself, then press **Draw graph paper**.
#. Press **Print** and look at the preview: the squares are true size.
