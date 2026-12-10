================================================
Balancing chemical equations
================================================

The ``balanceeq`` directive is a chemical equation balancer. Each formula has a number in front of it (the coefficient) with − and + buttons. A table counts the atoms of each element on the reactant side and the product side, and it updates straight away as the numbers change:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Part
     - What it does
   * - − and + buttons
     - | Change the coefficient in front of a formula (from 1 up to ``:max:``).
       | **Keyboard**: click (or Tab to) a coefficient box, then type the number (e.g. ``1``
       | then ``3`` for 13), or use ↑ / ↓. Home sets it to 1 and End to the biggest number.
   * - Atom count table
     - | One row for each element: the number of atoms on each side, worked out as
       | coefficient × subscript (e.g. ``2×2 + 1×1``). A row turns green with ✓ when both
       | sides match, and orange with ✗ when they do not.
   * - Hint button
     - | Gives one next step, worked out from the numbers as they are now, e.g.
       | "Start with hydrogen: it is only in CH₄ on the left and H₂O on the right ... Try 2 in
       | front of H₂O." The hints follow the usual method: balance elements that are in only one
       | compound on each side first, make an odd number even when an element comes in pairs
       | (O₂, H₂, Cl₂), and leave elements written on their own (O₂, Fe) until last.
   * - Molecule diagrams
     - | "Show molecules" draws the right number of each molecule under its formula, using
       | the shared :ref:`atomcore <atomcore-note>` drawing (the same atoms as
       | :doc:`particles <particles>`). Changing a coefficient adds or removes molecules.

| **Check** needs the lowest whole numbers: ``4 H2 + 2 O2 -> 4 H2O`` is balanced but is marked "every number can be divided by 2". ``:allow-multiples:`` accepts any balanced set.
| The small numbers in a formula (subscripts) can never be changed, so students can only balance by changing how many molecules there are, which is the main idea of balancing.

| The balanced answer is worked out when the page is built, so any equation can be typed in the content. Pictures and sets are made from a "seed", so the same page always shows the same set. With ``:dynamic:`` a "New set" button chooses different equations from the built-in list.

| The directive comes from the ``balanceeq`` extension, in ``_ext\balanceeq``. Adding ``"balanceeq"`` to ``extensions`` in ``conf.py`` makes it available.
| The molecules are drawn by the shared :ref:`atomcore <atomcore-note>` extension (in ``_ext\atomcore``), which :doc:`particles <particles>` and :doc:`chemchange <chemchange>` also use. ``balanceeq`` loads it itself, so it is not added to ``conf.py``, but the ``atomcore`` folder must be in the project's ``_ext`` folder. ``sync_ext.py`` copies it automatically.

Quick start
-------------------

.. list-table::
   :widths: 28 42 30
   :header-rows: 1

   * - To ...
     - Use
     - See
   * - give a quick practice set
     - ``.. balanceeq::`` with ``:dynamic:``
     - :ref:`Example 1 <balanceeq-ex1>`
   * - show the molecules being added
     - your own equations and ``:diagrams: show``
     - :ref:`Example 2 <balanceeq-ex2>`
   * - start a hard equation off
     - a number in front of a formula (given)
     - :ref:`Example 3 <balanceeq-ex3>`
   * - make students count the atoms
     - ``:counts: check`` (or ``none``)
     - :ref:`Example 4 <balanceeq-ex4>`
   * - use brackets and state symbols
     - ``Ca(OH)2(aq)``, ``Al2(SO4)3``
     - :ref:`Example 5 <balanceeq-ex5>`
   * - fix or simplify a wrong attempt
     - ``| start: 4, 2, 4`` on a line
     - :ref:`Example 6 <balanceeq-ex6>`
   * - link to conservation of mass
     - ``:mass:``
     - :ref:`Example 7 <balanceeq-ex7>`
   * - follow with questions
     - an :doc:`activitygroup <activitygroup>`
     - :ref:`Example 8 <balanceeq-ex8>`
   * - count the atoms before balancing
     - ``:counts: input``
     - :ref:`Example 9 <balanceeq-ex9>`
   * - ask a ratio question afterwards
     - ``:ratio:``
     - :ref:`Example 10 <balanceeq-ex10>`
   * - count SO₄, OH and other ions as groups
     - ``:ions:``
     - :ref:`Example 11 <balanceeq-ex11>`
   * - print a worksheet or answer key
     - **Print ▾** > Worksheet (blank) or Answer key
     - :ref:`Buttons <balanceeq-buttons>`
   * - plan a lesson
     - ready-made sets of blocks
     - :ref:`Lesson ideas <balanceeq-ideas>`

----

Syntax
-------------------

.. code-block:: rst

    .. balanceeq::

Three equations chosen from the easy and medium built-in equations.

.. code-block:: rst

    .. balanceeq::

        name: equation | word equation | note | start: 4, 2, 4

Each line of content is one equation:

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Part
     - Description
   * - ``name:``
     - Optional description, e.g. ``Burning methane:``.
   * - ``equation``
     - | The unbalanced equation, e.g. ``CH4 + O2 -> CO2 + H2O``, or the name of a built-in
       | equation, e.g. ``methane-burning``. The arrow can be ``->``, ``=>``, ``→`` or ``=``.
       | Brackets (``Ca(OH)2``, ``Al2(SO4)3``), hydrates (``CuSO4.5H2O``) and state symbols
       | (``(s)``, ``(l)``, ``(g)``, ``(aq)``) can be used. Subscript digits (H₂O) also work.
   * - A number in front
     - | A number in front of a formula is **given**: it is shown in a dashed box and cannot be
       | changed, e.g. ``4 Fe + O2 -> Fe2O3``. Use it as a starting point for a harder
       | equation. It must match the balanced answer.
   * - ``word equation``
     - Optional word equation shown under the name, e.g. ``methane + oxygen -> carbon dioxide + water``.
   * - ``note``
     - Optional text added under the balanced equation when it is correct or the answer is shown.
   * - ``start: 4, 2, 4``
     - | Optional starting numbers, one for each formula, that students **can** change (unlike
       | a given number). Use it for "fix this attempt" or "simplify this" tasks. Reset goes
       | back to them, and a blank worksheet prints them. It can go after any ``|``, e.g.
       | ``water | start: 4, 2, 4``, and works with built-in equations too.

| **Warnings**: When the page is built, a warning is given for a formula that cannot be read, a symbol that is not an element, an element on only one side of the arrow, an equation that cannot be balanced (or can be balanced in more than one way), a given number that does not match the answer, or a ``start:`` with the wrong number of numbers.

Built-in equations
-------------------

.. list-table::
   :widths: 24 14 62
   :header-rows: 1

   * - Name
     - Level
     - Balanced equation
   * - ``water``
     - easy
     - 2H₂ + O₂ → 2H₂O
   * - ``ammonia``
     - easy
     - N₂ + 3H₂ → 2NH₃
   * - ``magnesium-burning``
     - easy
     - 2Mg + O₂ → 2MgO
   * - ``sodium-chloride``
     - easy
     - 2Na + Cl₂ → 2NaCl
   * - ``hydrogen-chloride``
     - easy
     - H₂ + Cl₂ → 2HCl
   * - ``peroxide``
     - easy
     - 2H₂O₂ → 2H₂O + O₂
   * - ``copper-oxide``
     - easy
     - 2Cu + O₂ → 2CuO
   * - ``electrolysis``
     - easy
     - 2H₂O → 2H₂ + O₂
   * - ``calcium-oxide``
     - easy
     - 2Ca + O₂ → 2CaO
   * - ``carbon-monoxide``
     - easy
     - 2C + O₂ → 2CO
   * - ``methane-burning``
     - medium
     - CH₄ + 2O₂ → CO₂ + 2H₂O
   * - ``aluminium-oxide``
     - medium
     - 4Al + 3O₂ → 2Al₂O₃
   * - ``rusting``
     - medium
     - 4Fe + 3O₂ → 2Fe₂O₃
   * - ``zinc-acid``
     - medium
     - Zn + 2HCl → ZnCl₂ + H₂
   * - ``magnesium-acid``
     - medium
     - Mg + 2HCl → MgCl₂ + H₂
   * - ``potassium-chlorate``
     - medium
     - 2KClO₃ → 2KCl + 3O₂
   * - ``marble-acid``
     - medium
     - CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂
   * - ``sodium-water``
     - medium
     - 2Na + 2H₂O → 2NaOH + H₂
   * - ``neutralisation``
     - medium
     - 2NaOH + H₂SO₄ → Na₂SO₄ + 2H₂O
   * - ``aluminium-chloride``
     - medium
     - 2Al + 3Cl₂ → 2AlCl₃
   * - ``propane-burning``
     - hard
     - C₃H₈ + 5O₂ → 3CO₂ + 4H₂O
   * - ``ethane-burning``
     - hard
     - 2C₂H₆ + 7O₂ → 4CO₂ + 6H₂O
   * - ``butane-burning``
     - hard
     - 2C₄H₁₀ + 13O₂ → 8CO₂ + 10H₂O
   * - ``ethanol-burning``
     - hard
     - C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O
   * - ``respiration``
     - hard
     - C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O
   * - ``photosynthesis``
     - hard
     - 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂
   * - ``aluminium-acid``
     - hard
     - 2Al + 6HCl → 2AlCl₃ + 3H₂
   * - ``blast-furnace``
     - hard
     - Fe₂O₃ + 3CO → 2Fe + 3CO₂
   * - ``thermite``
     - hard
     - 2Al + Fe₂O₃ → Al₂O₃ + 2Fe
   * - ``limewater-acid``
     - hard
     - Ca(OH)₂ + 2HCl → CaCl₂ + 2H₂O
   * - ``aluminium-sulfate``
     - hard
     - Al₂(SO₄)₃ + 6NaOH → 2Al(OH)₃ + 3Na₂SO₄

| ``easy``, ``medium`` or ``hard`` in ``:equations:`` adds all the equations of that level.
| **Molecule diagrams**: Common molecules have their own shape (e.g. CH₄, CO₂, H₂SO₄, C₃H₈). Any other formula is drawn as a tidy cluster of its atoms, so the atoms can still be counted.

Options for the balanceeq directive
---------------------------------------------

.. list-table::
   :widths: 22 18 14 46
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:title:``
     - string
     - None
     - Title shown above the equations.
   * - ``:level:``
     - | ``easy``, ``medium``,
       | ``hard`` or ``all``
     - | ``easy,``
       | ``medium``
     - Levels a generated set chooses from, separated by commas.
   * - ``:equations:``
     - list
     - None
     - Built-in equations (or levels) a generated set chooses from, separated by commas.
   * - ``:count:``
     - 1 to 8
     - ``3``
     - Number of equations in a generated set.
   * - ``:counts:``
     - | ``live``, ``check``,
       | ``input`` or ``none``
     - ``live``
     - | ``live``: the atom count table updates as the numbers change.
       | ``check``: the table is hidden until Check is pressed (then it stays).
       | ``input``: students type the starting counts into the table first. "Check counts"
       | marks them, and the − and + buttons unlock when they are all right.
       | ``none``: no table, so students count the atoms themselves.
   * - ``:diagrams:``
     - | ``button``, ``show``
       | or ``none``
     - ``button``
     - | ``button``: a "Show molecules" button shows and hides the molecule diagrams.
       | ``show``: the diagrams are shown from the start. ``none``: no diagrams.
   * - ``:size:``
     - | ``small``, ``medium``, ``large``,
       | ``x-large`` or 4 to 20
     - ``medium``
     - Size of the atoms in the molecule diagrams.
   * - ``:no-symbols:``
     - flag
     - Off
     - Leaves the element symbols off the atoms.
   * - ``:key:``
     - ``names``, ``symbols`` or ``none``
     - ``names``
     - What the key shows next to each colour (when the molecules are shown).
   * - ``:max:``
     - 2 to 30
     - ``10``
     - | Biggest coefficient the + button goes to. It is raised automatically if an answer
       | needs a bigger number (e.g. 13 O₂ for butane).
   * - ``:allow-multiples:``
     - flag
     - Off
     - Accepts any balanced set of numbers, not only the lowest.
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint buttons (e.g. for a test).
   * - ``:mass:``
     - flag
     - Off
     - | Adds a "Relative mass" row to the count table: number × relative formula mass for
       | each formula, e.g. ``2×2 + 1×32 = 36`` and ``2×18 = 36``. The masses only match when
       | the equation is balanced. With ``:counts: none`` the masses are shown with the answer.
   * - ``:ratio:``
     - flag
     - Off
     - | Once an equation is balanced, asks one question about amounts, e.g. "If 6 molecules
       | of H₂ react with plenty of O₂, how many molecules of H₂O are made?" The numbers come
       | from the balanced equation, and a right answer shows the working.
   * - ``:ions:``
     - flag
     - Off
     - | Counts polyatomic ions that stay together (SO₄, OH, NO₃, CO₃, PO₄, NH₄ and others)
       | as one group in the count table, with an **Atoms / Groups** switch. An ion is only
       | used when it is on both sides and the equation still balances with it as a group.
   * - ``:no-word:``
     - flag
     - Off
     - Hides the word equations.
   * - ``:columns:``
     - 1 or 2
     - ``1``
     - Equations in each row.
   * - ``:dynamic:``
     - flag
     - Off
     - | Adds a "New set" button that chooses different built-in equations.
       | Only used when there is no content.
   * - ``:seed:``
     - number
     - from the page
     - Starting set. Change the number to get a different set.
   * - ``:no-solution:``
     - flag
     - Off
     - If present, hides the "Show answer" button.
   * - ``:no-labels:``
     - flag
     - Off
     - If present, the equations are not lettered.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button.

.. _balanceeq-buttons:

| **Check**: Marks each equation. A wrong one says which elements do not match, e.g. "Not balanced yet: H and O do not match." A correct one shows the balanced equation with the 1s left out, e.g. "2H₂ + O₂ → 2H₂O".
| **Show answer**: Sets every coefficient to the answer and shows the balanced equation.
| **Reset**: Puts every coefficient back to 1 (given numbers stay).
| **Hint**: One next step for that equation (see the table at the top). Changing a number clears the hint.
| **Print ▾**: A menu with three choices. **Worksheet (blank)**: empty boxes (given and ``start:`` numbers are still printed), an empty count table and a line for the balanced equation. **Current work**: the numbers as they are now. **Answer key**: the balanced equations, with the counts. Each choice prints the equations without changing what is on the screen.
| **Save PNG**: Saves the equations with their numbers (and the molecules, if shown) as a picture.
| **Full screen**: Fills the screen with the equations, with A− and A+ to make them bigger for the board.
| **Questions**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions that unlock when every equation is balanced.

----

.. _balanceeq-ex1:

Example 1: A generated set
------------------------------------------

| With no content, three equations are chosen from the easy and medium lists. ``:dynamic:`` adds "New set".

.. code-block:: rst

    .. balanceeq::
        :title: Balance these equations
        :dynamic:

.. balanceeq::
    :title: Balance these equations
    :dynamic:

----

.. _balanceeq-ex2:

Example 2: Your own equations, with molecules
-----------------------------------------------

| ``:diagrams: show`` draws the molecules from the start, so each + adds another molecule to count.

.. code-block:: rst

    .. balanceeq::
        :diagrams: show

        Making water: H2 + O2 -> H2O | hydrogen + oxygen -> water
        Burning methane: CH4 + O2 -> CO2 + H2O | methane + oxygen -> carbon dioxide + water

.. balanceeq::
    :diagrams: show

    Making water: H2 + O2 -> H2O | hydrogen + oxygen -> water
    Burning methane: CH4 + O2 -> CO2 + H2O | methane + oxygen -> carbon dioxide + water

----

.. _balanceeq-ex3:

Example 3: Hard equations with a given number
------------------------------------------------

| A number in front of a formula is given. Here 2 C₄H₁₀ is given, so students only work out the others (the oxygen needs 13).

.. code-block:: rst

    .. balanceeq::
        :title: Burning fuels

        Burning propane: C3H8 + O2 -> CO2 + H2O
        Burning butane: 2 C4H10 + O2 -> CO2 + H2O | | Lighter fuel needs 13 oxygen molecules for every 2 butane molecules.

.. balanceeq::
    :title: Burning fuels

    Burning propane: C3H8 + O2 -> CO2 + H2O
    Burning butane: 2 C4H10 + O2 -> CO2 + H2O | | Lighter fuel needs 13 oxygen molecules for every 2 butane molecules.

----

.. _balanceeq-ex4:

Example 4: Count the atoms yourself
------------------------------------------

| ``:counts: check`` hides the table until Check is pressed, so students count the atoms first. ``:level: hard`` uses the hard list.

.. code-block:: rst

    .. balanceeq::
        :level: hard
        :counts: check
        :count: 2
        :dynamic:

.. balanceeq::
    :level: hard
    :counts: check
    :count: 2
    :dynamic:

----

.. _balanceeq-ex5:

Example 5: Brackets and state symbols
------------------------------------------

| Brackets multiply everything inside them: Al₂(SO₄)₃ has 2 Al, 3 S and 12 O atoms. State symbols are shown but not counted.

.. code-block:: rst

    .. balanceeq::
        :columns: 1

        Ca(OH)2(aq) + HCl(aq) -> CaCl2(aq) + H2O(l)
        aluminium-sulfate

.. balanceeq::
    :columns: 1

    Ca(OH)2(aq) + HCl(aq) -> CaCl2(aq) + H2O(l)
    aluminium-sulfate

----

.. _balanceeq-ex6:

Example 6: Fix the mistake
------------------------------------------

| ``start:`` sets numbers that students can change. The first attempt is balanced but not in the lowest numbers, and the second is wrong. The Hint button says what to do next.

.. code-block:: rst

    .. balanceeq::
        :title: Fix these attempts

        A student wrote: water | start: 4, 2, 4
        A student wrote: Mg + O2 -> MgO | start: 1, 1, 2

.. balanceeq::
    :title: Fix these attempts

    A student wrote: water | start: 4, 2, 4
    A student wrote: Mg + O2 -> MgO | start: 1, 1, 2

----

.. _balanceeq-ex7:

Example 7: Conservation of mass
------------------------------------------

| ``:mass:`` adds a relative mass row. The masses only match when the equation is balanced, which links to :doc:`massconservation <massconservation>`.

.. code-block:: rst

    .. balanceeq::
        :mass:

        Burning methane: methane-burning
        Marble chips in acid: marble-acid

.. balanceeq::
    :mass:

    Burning methane: methane-burning
    Marble chips in acid: marble-acid

| The relative atomic masses are the rounded values used in school chemistry, e.g. H = 1, C = 12, O = 16, Na = 23, Mg = 24, Al = 27, S = 32, Cl = 35.5, Ca = 40, Fe = 56, Cu = 63.5.

----

.. _balanceeq-ex8:

Example 8: Questions after balancing
------------------------------------------

| Inside an :doc:`activitygroup <activitygroup>`, the question unlocks when every equation is balanced.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. balanceeq::

            rusting
            zinc-acid

        .. multichoice::

            Why can't H₂O be changed to H₂O₂ to balance an equation?

            [ ] H₂O₂ has too many atoms | Incorrect. The number of atoms is not the problem.
            [x] H₂O₂ is a different substance (hydrogen peroxide), not water | Correct. Only the numbers in front can change.
            [ ] Oxygen atoms cannot be counted | Incorrect. Every atom can be counted.

.. activitygroup::
    :reveal: check

    .. balanceeq::

        rusting
        zinc-acid

    .. multichoice::

        Why can't H₂O be changed to H₂O₂ to balance an equation?

        [ ] H₂O₂ has too many atoms | Incorrect. The number of atoms is not the problem.
        [x] H₂O₂ is a different substance (hydrogen peroxide), not water | Correct. Only the numbers in front can change.
        [ ] Oxygen atoms cannot be counted | Incorrect. Every atom can be counted.

----

.. _balanceeq-ex9:

Example 9: Count the atoms first
------------------------------------------

| ``:counts: input`` makes students count before they balance. They type the number of atoms of each element on each side into the table, and "Check counts" marks them. The − and + buttons unlock when every count is right. This catches the common mistakes with brackets, e.g. counting Ca(OH)₂ as 1 O and 2 H.

.. code-block:: rst

    .. balanceeq::
        :counts: input

        Calcium hydroxide and acid: limewater-acid
        Burning propane: propane-burning

.. balanceeq::
    :counts: input

    Calcium hydroxide and acid: limewater-acid
    Burning propane: propane-burning

----

.. _balanceeq-ex10:

Example 10: A ratio question
------------------------------------------

| ``:ratio:`` adds one question when an equation is balanced, using its numbers. The question is chosen from the seed, so it stays the same on the page.

.. code-block:: rst

    .. balanceeq::
        :ratio:

        water
        methane-burning

.. balanceeq::
    :ratio:

    water
    methane-burning

----

.. _balanceeq-ex11:

Example 11: Counting ions as groups
------------------------------------------

| With ``:ions:``, the table counts SO₄ and OH as single groups, which makes bracket equations much quicker: 3 SO₄ on the left in Al₂(SO₄)₃, so 3 Na₂SO₄ on the right. The **Atoms / Groups** switch shows the full atom count too.

.. code-block:: rst

    .. balanceeq::
        :ions:

        aluminium-sulfate
        neutralisation
        Lead nitrate and potassium iodide: Pb(NO3)2 + KI -> PbI2 + KNO3 | lead nitrate + potassium iodide -> lead iodide + potassium nitrate

.. balanceeq::
    :ions:

    aluminium-sulfate
    neutralisation
    Lead nitrate and potassium iodide: Pb(NO3)2 + KI -> PbI2 + KNO3 | lead nitrate + potassium iodide -> lead iodide + potassium nitrate

| A group is only used when it really stays together. In ``ethanol-burning`` the OH in C₂H₅OH is not a hydroxide ion (it does not stay together), so that equation is counted in atoms.

----

.. _balanceeq-ideas:

Lesson ideas
-------------------

These use the options above. Each one can be copied into a lesson page.

**1. From guided to independent**

| Three blocks, each with less help. Students move down the page as they get more confident.

.. code-block:: rst

    **Guided**: watch the molecules and the counts. One number is given.

    .. balanceeq::
        :diagrams: show
        :no-word:

        2 C4H10 + O2 -> CO2 + H2O

    **Supported**: the counts are there, the molecules are on a button.

    .. balanceeq::
        :level: medium
        :count: 2
        :dynamic:

    **On your own**: count the atoms yourself. No hints, no answers.

    .. balanceeq::
        :level: medium, hard
        :count: 3
        :diagrams: none
        :counts: check
        :no-hints:
        :no-solution:
        :dynamic:

**Guided**: watch the molecules and the counts. One number is given.

.. balanceeq::
    :diagrams: show
    :no-word:

    2 C4H10 + O2 -> CO2 + H2O

**Supported**: the counts are there, the molecules are on a button.

.. balanceeq::
    :level: medium
    :count: 2
    :dynamic:

**On your own**: count the atoms yourself. No hints, no answers.

.. balanceeq::
    :level: medium, hard
    :count: 3
    :diagrams: none
    :counts: check
    :no-hints:
    :no-solution:
    :dynamic:

**2. Warm-up: what went wrong?**

| Two common mistakes, set with ``start:``. The first is balanced but not in the lowest numbers (every number can be divided by 2). The second has the wrong amount of oxygen: it is not a doubled answer, as the oxygen atoms do not match.

.. code-block:: rst

    .. balanceeq::
        :title: What went wrong?

        Simplify this: water | start: 4, 2, 4
        Find the mistake: magnesium-burning | start: 2, 2, 2

.. balanceeq::
    :title: What went wrong?

    Simplify this: water | start: 4, 2, 4
    Find the mistake: magnesium-burning | start: 2, 2, 2

**3. Biology link: respiration and photosynthesis**

| Balance both, with the masses shown, then answer questions that unlock when both are balanced.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. balanceeq::
            :mass:

            respiration
            photosynthesis

        .. multichoice::

            How are the two balanced equations related?

            [ ] They have nothing in common | Incorrect. Look at the substances on each side.
            [x] One is the reverse of the other, with the same numbers | Correct. Photosynthesis builds glucose and oxygen; respiration breaks them down again.
            [ ] They use the same reactants | Incorrect. The reactants of one are the products of the other.

        .. multichoice::

            In respiration, the reactants have a relative mass of 372. What is the relative mass of the products?

            [ ] Less than 372, because gases are made | Incorrect. The gases still have mass.
            [x] 372 | Correct. The atoms are only rearranged, so the mass is the same.
            [ ] More than 372, because there are more molecules | Incorrect. More molecules, but the same atoms.

.. activitygroup::
    :reveal: check

    .. balanceeq::
        :mass:

        respiration
        photosynthesis

    .. multichoice::

        How are the two balanced equations related?

        [ ] They have nothing in common | Incorrect. Look at the substances on each side.
        [x] One is the reverse of the other, with the same numbers | Correct. Photosynthesis builds glucose and oxygen; respiration breaks them down again.
        [ ] They use the same reactants | Incorrect. The reactants of one are the products of the other.

    .. multichoice::

        In respiration, the reactants have a relative mass of 372. What is the relative mass of the products?

        [ ] Less than 372, because gases are made | Incorrect. The gases still have mass.
        [x] 372 | Correct. The atoms are only rearranged, so the mass is the same.
        [ ] More than 372, because there are more molecules | Incorrect. More molecules, but the same atoms.

**4. Fuels and carbon dioxide**

| Balance three fuels, then compare how much CO₂ each makes. The trap: butane's balanced equation starts with **2** C₄H₁₀, so it makes 8 CO₂ for 2 molecules, which is 4 for each molecule.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. balanceeq::
            :mass:

            methane-burning
            propane-burning
            butane-burning

        .. multichoice::

            Which fuel makes the most carbon dioxide for each molecule of fuel burned?

            [ ] Methane, CH₄ | Incorrect. One CH₄ makes one CO₂.
            [ ] Propane, C₃H₈ | Incorrect. One C₃H₈ makes 3 CO₂.
            [x] Butane, C₄H₁₀ | Correct. 2 C₄H₁₀ make 8 CO₂, so each butane molecule makes 4.
            [ ] They all make the same amount | Incorrect. Count the carbon atoms in each fuel.

.. activitygroup::
    :reveal: check

    .. balanceeq::
        :mass:

        methane-burning
        propane-burning
        butane-burning

    .. multichoice::

        Which fuel makes the most carbon dioxide for each molecule of fuel burned?

        [ ] Methane, CH₄ | Incorrect. One CH₄ makes one CO₂.
        [ ] Propane, C₃H₈ | Incorrect. One C₃H₈ makes 3 CO₂.
        [x] Butane, C₄H₁₀ | Correct. 2 C₄H₁₀ make 8 CO₂, so each butane molecule makes 4.
        [ ] They all make the same amount | Incorrect. Count the carbon atoms in each fuel.

**5. A quick printed warm-up**

| Press **New set** until the set suits the class, then **Print ▾** > **Worksheet (blank)** for the students and **Print ▾** > **Answer key** for marking.

.. code-block:: rst

    .. balanceeq::
        :title: Warm-up: balance these
        :count: 4
        :dynamic:

.. balanceeq::
    :title: Warm-up: balance these
    :count: 4
    :dynamic:
