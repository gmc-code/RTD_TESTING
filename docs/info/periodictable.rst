================================================
Periodic table
================================================

The periodictable directive draws a simplified periodic table. The metals, non-metals and metalloids are coloured and the staircase line between the metals and the non-metals is marked. Clicking an element shows its tile: atomic number, symbol, name and mass number.

``:task:`` turns the table into a question:

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Task
     - What students do
   * - ``none``
     - The reference table (the default). Clicking an element shows its tile, period, group and type.
   * - ``regions``
     - Colour the marked cells as metal, non-metal or metalloid.
   * - ``locate``
     - Answer questions one at a time: click the element in Period 3, Group 2; click sodium; what period (or group) is chlorine in?
   * - ``fill``
     - Type the missing symbol (or name, or atomic number) of each lettered cell.
   * - ``tile``
     - An enlarged element tile: name its parts, give the symbol and name from the numbers, or fill in the missing part.

The questions are made from a "seed", so the same page always shows the same questions. With ``:dynamic:`` a "New set" button makes different ones.

Syntax
-------------------

.. code-block:: rst

    .. periodictable::
        :task: regions

The directive has no content; everything is set by the options.

The table
------------------------------

.. list-table::
   :widths: 26 74
   :header-rows: 1

   * - Part
     - Description
   * - Periods
     - | Periods 1 to 4 (hydrogen to krypton) by default. ``:rows:`` shows 1 to 7.
       | The lanthanides (57 to 71) and actinides (89 to 103) are one grey cell
       | in periods 6 and 7. ``:f-block: show`` draws them in two rows under the
       | table, so ``:rows: 7`` with ``:f-block: show`` shows all 118 elements.
   * - Elements 104 to 118
     - | Only a few atoms of these have ever been made. 104 to 117 are shown as
       | metals. Oganesson (118) is grey for "unknown properties" (striped with
       | ``:palette: grey``), and is not used in ``regions``.
   * - Artificial elements
     - | Technetium (43), promethium (61) and neptunium (93) onwards are made in
       | a laboratory, so their symbols are purple (outlined with ``:palette: grey``).
       | ``:artificial: hide`` turns this off.
   * - Groups
     - Numbered 1 to 18 across the top.
   * - Metalloids
     - Boron, silicon, germanium, arsenic, antimony and tellurium.
   * - Mass number
     - | The relative atomic mass rounded to a whole number, e.g. chlorine 35 and
       | copper 64. For elements with no stable form (technetium, promethium, and
       | polonium onwards) it is the mass number of the longest-lived kind of atom,
       | e.g. radium 226, as on most school tables.
   * - Staircase line
     - | Runs down the left side of boron, along under it, then down between the
       | metals and the metalloids. With ``:task: regions`` it is hidden until
       | Show answer, because it would give the answers away.
   * - Names
     - | Australian spelling: aluminium, sulfur, caesium. Students' answers are
       | also marked right with aluminum, sulphur or cesium.

Options for the periodictable directive
-------------------------------------------

.. list-table::
   :widths: 20 20 14 46
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:title:``
     - string
     - None
     - Title shown above the table.
   * - ``:task:``
     - | ``none``, ``regions``,
       | ``locate``, ``fill``
       | or ``tile``
     - ``none``
     - What students do (see the table above).
   * - ``:rows:``
     - 1 to 7
     - ``4``
     - Number of periods shown.
   * - ``:f-block:``
     - ``show`` or ``hide``
     - ``hide``
     - | ``show``: the lanthanides and actinides in two rows under the table
       | (needs ``:rows:`` 6 or 7). They have no group number, so ``locate`` asks
       | "Click cerium" and "What period …?" about them, not "What group …?".
   * - ``:count:``
     - 1 to 40, or ``all``
     - by task
     - | How many cells to colour (``regions``, 12), questions (``locate``, 5),
       | blank cells (``fill``, 8) or tiles (``tile``, 1 for ``label``, 3 otherwise).
       | ``all`` marks every cell (``regions`` and ``fill`` only).
   * - ``:elements:``
     - list of symbols
     - at random
     - | The elements to use, separated by commas, e.g. ``Na, Cl, Si, Fe``:
       | the cells to colour or leave blank, the elements the questions are about,
       | or the elements on the tiles.
   * - ``:questions:``
     - | ``find``, ``name``,
       | ``period``, ``group``
     - all four
     - | Question types for ``locate``, separated by commas.
       | ``find``: click the element in Period 3, Group 2.
       | ``name``: click sodium.
       | ``period``: what period is chlorine in?
       | ``group``: what group is chlorine in?
   * - ``:blank:``
     - | ``symbol``, ``name``
       | or ``number``
     - ``symbol``
     - What is left out of the lettered cells with ``:task: fill``.
   * - ``:tile:``
     - | ``label``, ``numbers``
       | or ``missing``
     - ``label``
     - | ``label``: choose what each lettered part of the tile shows.
       | ``numbers``: the tile shows only the atomic number and mass number;
       | type the symbol and name.
       | ``missing``: one part of each tile is missing; type it.
   * - ``:show:``
     - | ``number-symbol``,
       | ``symbol`` or ``full``
     - ``number-symbol``
     - | What is written in each cell. ``full`` adds the name and mass number,
       | which are small: best in full screen or printed.
   * - ``:colours:``
     - ``show`` or ``hide``
     - by task
     - | Colour the metals, non-metals and metalloids. Shown for ``none``,
       | ``locate`` and ``fill``; hidden for ``tile``. Always hidden for
       | ``regions`` until Show answer.
   * - ``:staircase:``
     - | ``show``, ``hide``
       | or ``answer``
     - by task
     - | ``answer`` shows the line only after Show answer
       | (the default for ``regions``; ``show`` for the others).
   * - ``:artificial:``
     - ``show`` or ``hide``
     - ``show``
     - | Purple symbols (outlined with ``:palette: grey``) for the artificial
       | elements, with a line in the key.
   * - ``:palette:``
     - ``colour`` or ``grey``
     - ``colour``
     - | ``grey``: metals grey, non-metals white and metalloids dotted,
       | for a black and white printer.
   * - ``:dynamic:``
     - flag
     - Off
     - If present, adds a "New set" button that makes different questions.
   * - ``:seed:``
     - number
     - from the page
     - | Starting set. Change the number to get a different set that stays
       | the same every time the page is built.
   * - ``:no-solution:``
     - flag
     - Off
     - If present, hides the "Show answer" button.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button.
   * - ``:no-legend:``
     - flag
     - Off
     - If present, hides the key to the colours.


| **Check**: Marks each answer right or wrong and gives a score. Symbols must have the right capital letters; a symbol in the wrong case gets the hint "Check the capital letters". Names can be typed in any case.
| **Locate**: Each question is answered once, by clicking the table or a number button, then shows the right answer and a Next question button. The score is given at the end.
| **Show answer**: Fills in the answers (for ``locate``, the answer to the current question). Answers are then locked until "Start again" or "New set" is pressed.
| **Print**: Prints just the table (or tiles) with answer lines: the lettered cells for ``fill``, and the questions written out for ``locate`` (e.g. "Write the symbol for oxygen."). Print before answering for a worksheet, or after "Show answer" for the answer sheet.
| **Save PNG**: Saves the table or tiles as a picture (PNG file) for a Word document, PowerPoint or test, with the answer lines for ``fill`` and ``locate``.
| **Questions about the table**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions, which can stay locked until the task is done.


----

Example 1: The periodic table
------------------------------------------

| With no options, the reference table. Click an element to see its tile.

.. code-block:: rst

    .. periodictable::
        :title: The periodic table

.. periodictable::
    :title: The periodic table

----

Example 2: Metals, non-metals and metalloids
----------------------------------------------

| ``:task: regions`` marks 12 cells, always including some of each kind. Students choose a colour and click each marked cell. The staircase line appears with Show answer.

.. code-block:: rst

    .. periodictable::
        :title: Colour the marked elements
        :task: regions
        :dynamic:

.. periodictable::
    :title: Colour the marked elements
    :task: regions
    :dynamic:

----

Example 3: Periods and groups
------------------------------------------

| ``:task: locate`` asks five questions, one at a time.

.. code-block:: rst

    .. periodictable::
        :task: locate
        :dynamic:

.. periodictable::
    :task: locate
    :dynamic:

| ``:questions:`` chooses the kinds of question, e.g. only finding elements from their period and group:

.. code-block:: rst

    .. periodictable::
        :task: locate
        :questions: find
        :count: 6
        :colours: hide
        :dynamic:

.. periodictable::
    :task: locate
    :questions: find
    :count: 6
    :colours: hide
    :dynamic:

----

Example 4: Fill in the missing symbols
------------------------------------------

| ``:task: fill`` leaves out the symbol of the lettered cells.

.. code-block:: rst

    .. periodictable::
        :task: fill
        :dynamic:

.. periodictable::
    :task: fill
    :dynamic:

| ``:blank: name`` with ``:elements:`` asks for the names of particular elements:

.. code-block:: rst

    .. periodictable::
        :task: fill
        :blank: name
        :elements: H, C, N, O, Na, Cl, Fe, Cu

.. periodictable::
    :task: fill
    :blank: name
    :elements: H, C, N, O, Na, Cl, Fe, Cu

----

Example 5: Label an element tile
------------------------------------------

| ``:task: tile`` shows an enlarged tile with its parts lettered. The letters go on the parts in a new order each set.

.. code-block:: rst

    .. periodictable::
        :task: tile
        :elements: Na
        :dynamic:

.. periodictable::
    :task: tile
    :elements: Na
    :dynamic:

----

Example 6: From the numbers to the element
---------------------------------------------

| ``:tile: numbers`` shows only the atomic number and mass number. Students use the table to find the symbol and name.

.. code-block:: rst

    .. periodictable::
        :task: tile
        :tile: numbers
        :dynamic:

.. periodictable::
    :task: tile
    :tile: numbers
    :dynamic:

| ``:tile: missing`` leaves out one part of each tile:

.. code-block:: rst

    .. periodictable::
        :task: tile
        :tile: missing
        :count: 4
        :dynamic:

.. periodictable::
    :task: tile
    :tile: missing
    :count: 4
    :dynamic:

----

Example 7: Six periods, for a black and white printer
--------------------------------------------------------

| ``:rows: 6`` shows periods 1 to 6, ``:show: full`` adds the names and mass numbers, and ``:palette: grey`` uses grey shades and dots.

.. code-block:: rst

    .. periodictable::
        :rows: 6
        :show: full
        :palette: grey

.. periodictable::
    :rows: 6
    :show: full
    :palette: grey

----

Example 8: All 118 elements
------------------------------------------

| ``:rows: 7`` with ``:f-block: show`` shows every element, with the lanthanides and actinides underneath. The purple symbols are the artificial elements.

.. code-block:: rst

    .. periodictable::
        :title: All 118 elements
        :rows: 7
        :f-block: show

.. periodictable::
    :title: All 118 elements
    :rows: 7
    :f-block: show

| The tasks work on the full table too, e.g. questions about all of it:

.. code-block:: rst

    .. periodictable::
        :task: locate
        :rows: 7
        :f-block: show
        :count: 8
        :dynamic:

.. periodictable::
    :task: locate
    :rows: 7
    :f-block: show
    :count: 8
    :dynamic:
