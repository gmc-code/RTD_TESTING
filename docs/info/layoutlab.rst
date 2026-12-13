============
Layout lab
============

The ``layoutlab`` directive is a small design editor for social media posts.
Students drag, resize and restyle text, shapes, a picture and a logo on a canvas
that is the real size of a post (1080 px wide). **Design feedback** beside the
canvas updates as they work, checking hierarchy, alignment, contrast, safe zones,
readable text, overlapping text and brand colours. Each problem has a **Show me**
button that highlights the part that is wrong.

The work is saved in the student's browser, and the finished post can be
downloaded as a PNG.

----

Fix a messy post
----------------

.. layoutlab:: Fix the Book Swap post
   :id: info-layoutlab-bookswap
   :format: square
   :background: #ffffff
   :checks: hierarchy, alignment, contrast, safezone, overlap

   --- task ---
   1. Click **Show me** next to a problem to see which part is wrong.
   2. **Hierarchy:** make the heading much bigger than everything else.
   3. **Alignment:** line the text up. Try **Centre on post**, or drag until a pink guide appears.
   4. **Contrast:** "Friday lunch" is white on yellow. Pick a dark colour.
   5. **Space:** pull the text apart so nothing overlaps.

   --- elements ---
   circle | x=640 y=520 w=380 h=380 color=#facc15
   text | Book Swap | x=95 y=150 size=60 weight=bold color=#1e293b role=heading
   text | Bring a book, take a book | x=130 y=260 size=52 color=#1e293b
   text | All years welcome! | x=420 y=290 size=36 color=#64748b
   text | Friday lunch | x=720 y=650 size=40 color=#ffffff
   text | In the library | x=20 y=990 size=36 color=#1e293b

   --- example ---
   circle | x=690 y=690 w=330 h=330 color=#facc15
   text | BOOK SWAP | x=540 y=180 size=130 weight=bold color=#1e293b align=centre role=heading
   text | Bring a book, take a book | x=540 y=400 size=52 color=#1e293b align=centre
   text | All years welcome! | x=540 y=480 size=36 color=#475569 align=centre
   text | In the library | x=540 y=560 size=36 color=#1e293b align=centre
   text | Friday lunch | x=855 y=830 size=36 weight=bold color=#1e293b align=centre

----

A brand, and a square post plus a Story
---------------------------------------

With ``:palette:`` students pick from the brand's colours, and the ``brand`` check
flags any colour that is not one of them. ``:formats:`` lets them switch between
sizes; each format keeps its own layout. In the Story format the top 250 px and the
bottom 340 px are shaded, because the app covers them.

.. layoutlab:: Spring planting day
   :id: info-layoutlab-brand
   :format: square
   :formats: square, story
   :background: #FFF8E7
   :palette: #2E7D32 Leaf green, #F9C80E Sunflower yellow, #5D4037 Soil brown
   :fonts: rounded, sans
   :checks: hierarchy, alignment, contrast, safezone, readable, overlap, brand

   --- task ---
   Make the heading the most important thing, keep to the brand colours, then
   switch to **Story** and fix the layout there too.

   --- elements ---
   rect | x=140 y=640 w=800 h=120 color=#F9C80E radius=40
   text | SPRING PLANTING DAY | x=540 y=200 size=90 weight=bold font=rounded color=#2E7D32 align=centre role=heading
   text | Saturday 12 October\n10 am to 2 pm | x=540 y=420 size=36 color=#5D4037 align=centre
   picture | x=390 y=60 w=300 h=300 shape=circle
   logo | Riverbend | x=900 y=900 w=120 color=#2E7D32

----

Writing a layout lab
--------------------

The content has up to three sections, each starting with a line ``--- name ---``.

.. code-block:: rst

   .. layoutlab:: Fix the messy poster
      :id: gd01-messy-poster
      :format: square
      :background: #FFF8E7
      :checks: hierarchy, alignment, contrast, safezone, readable, overlap

      --- task ---
      Make the heading the most important thing.

      --- elements ---
      text | SPRING PLANTING DAY | x=540 y=200 size=90 weight=bold color=#2E7D32 align=centre role=heading
      text | Saturday 12 October | x=540 y=420 size=36 color=#5D4037 align=centre
      logo | Riverbend | x=900 y=900 w=120 color=#2E7D32

      --- example ---
      (element lines for one good answer)

.. list-table::
   :header-rows: 1
   :widths: 20 80

   * - Section
     - What it holds
   * - ``task``
     - Plain text shown above the lab. Blank lines start paragraphs, lines
       starting with ``1.`` or ``-`` make lists, and ``**bold**`` works.
   * - ``elements``
     - The starting design, one element per line (see `Elements`_).
   * - ``example``
     - Optional. Element lines for a good answer. Students load it with **See an
       example answer**. Loading it does not count as finishing the task.

Elements
~~~~~~~~

Each line is ``kind | content | key=value ...``. Every size is in pixels of the
real post (1080 wide), so ``x=540`` is the middle.

.. list-table::
   :header-rows: 1
   :widths: 14 86

   * - Kind
     - What it is
   * - ``text``
     - The words to show (write ``\n`` for a new line). ``x`` is the left edge,
       the centre or the right edge, depending on ``align``; ``y`` is the top.
   * - ``rect``
     - A rectangle: ``x``, ``y``, ``w``, ``h``, ``color`` and ``radius`` for
       rounded corners.
   * - ``circle``
     - A circle or oval that fills the box ``x``, ``y``, ``w``, ``h``.
   * - ``picture``
     - A built-in garden illustration (``shape=rect`` or ``circle``). It is
       busy, so text on top of it fails the contrast check.
   * - ``logo``
     - A round logo showing the given name (``x``, ``y``, ``w``, ``color``). It
       keeps its shape and must stay inside the safe area.

Keys: ``x``, ``y``, ``w``, ``h``, ``size``, ``weight`` (``regular`` or ``bold``),
``font``, ``color``, ``align`` (``left``, ``centre``, ``right``), ``radius``,
``shape`` and ``role`` (``heading`` or ``logo``). Mark the main heading with
``role=heading`` so the hierarchy check knows which text should be biggest.

Options
-------

.. list-table::
   :header-rows: 1
   :widths: 16 12 20 52

   * - Option
     - Type
     - Default
     - Description
   * - ``:id:``
     - string
     - page and number
     - The name the work is saved under.
   * - ``:format:``
     - string
     - ``square``
     - ``square`` (1080 × 1080), ``portrait`` (1080 × 1350) or ``story``
       (1080 × 1920).
   * - ``:formats:``
     - list
     - ``:format:`` only
     - The formats students can switch between. Each keeps its own layout; the
       first visit to a format copies the current layout.
   * - ``:background:``
     - hex colour
     - white
     - The post's background colour.
   * - ``:palette:``
     - list
     - none
     - The brand swatches: ``#hex Name, #hex Name, ...``
   * - ``:fonts:``
     - list
     - all
     - The fonts students can pick: ``sans``, ``serif``, ``display``,
       ``rounded``, ``script`` and ``mono``.
   * - ``:checks:``
     - list
     - all but ``brand``
     - The feedback to give: ``hierarchy``, ``alignment``, ``contrast``,
       ``safezone``, ``readable``, ``overlap`` and ``brand``.

----

The checks
----------

.. list-table::
   :header-rows: 1
   :widths: 18 82

   * - Check
     - What it looks for
   * - ``hierarchy``
     - The heading is the biggest text, at least 1.5 times the size of the next
       biggest, and the post uses only 2 or 3 text sizes.
   * - ``alignment``
     - Text lines up with other text, the centre of the post or the margin
       (within 6 px). Pink guides appear when something lines up while dragging.
   * - ``contrast``
     - Text stands out from what is behind it: 4.5 : 1, or 3 : 1 for big text
       (72 px, or 56 px bold).
   * - ``safezone``
     - Text and logos stay inside the 60 px margin (shown as a dashed line) and on
       the post. On a Story, nothing sits in the top 250 px or bottom 340 px,
       where the app's profile picture, reply box and buttons cover the post.
   * - ``readable``
     - Text is 28 px or more, there are no more than two or three fonts, and
       capitals are kept for short headings.
   * - ``overlap``
     - Shown as **No crashes**: text does not overlap other text, sit half on and
       half off a shape, or hide under one.
   * - ``brand``
     - Every colour comes from ``:palette:``.

----

Using the lab
-------------

* The switches above the canvas show or hide the **Margins**, a **Thirds grid**
  and the **Safe zones**, preview the post at **Phone size**, and turn **Snap**
  (lining up with guides) on or off.
* Drag to move; drag the round handle to resize. Arrow keys nudge the selected item
  by 1 px (hold **Shift** for 10 px). **Delete** removes it.
* The panel changes the selected item's words, font, size, weight and colour, and
  has **Centre on post**, **Duplicate**, **Bring forward** and **Send backward**.
* **+ Text**, **+ Rectangle** and **+ Circle** add new items. **Layers** lists every
  item, top first.
* **Undo**, **Reset** and **Download PNG** are in the toolbar.
* Work is saved in the browser's local storage under ``layoutlab:<id>``.

In an activity group
--------------------

When every check passes, in every format, the lab sends ``activitygroup:complete``,
so it can be one of the activities in an ``activitygroup``.

Browser files: ``_static/layoutlab.js`` and ``_static/layoutlab.css``, added only to
pages that use the directive.
