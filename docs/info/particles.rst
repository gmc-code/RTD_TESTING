================================================
Particles
================================================

The particles directive draws particle diagrams in boxes. Atoms are coloured circles, and the atoms in a molecule overlap. Particles are spread out in a gas, jumbled together at the bottom of a liquid and packed in rows at the bottom of a solid. A key shows which atom each colour stands for.

With no content, a set of boxes is made from box types such as an element, a compound and a mixture, and students classify each box. With content, each line is one box and lists the particles in it, e.g. a before and after picture of a reaction.

``:task: formula`` draws one particle big in each box for students to write its formula. ``:task: build`` gives each box atom buttons so students can build the particle named above it. The box types ``solution``, ``suspension`` and ``colloid`` show water with another substance mixed in.

The diagrams are drawn by the page using a "seed", so the same page always shows the same picture. With ``:dynamic:`` a "New set" button draws different boxes.

The atoms and particles are drawn by the shared :ref:`atomcore <atomcore-note>` extension (in ``_ext\atomcore``), which the :doc:`chemchange <chemchange>` directives also use. ``particles`` loads it itself, so only ``"particles.particles"`` goes in ``conf.py``, but the ``atomcore`` folder must be in the project's ``_ext`` folder. ``sync_ext.py`` copies it automatically.

Syntax
-------------------

.. code-block:: rst

    .. particles::

A set of six boxes (one of each box type) to classify as element, compound or mixture.

.. code-block:: rst

    .. particles::

        label (state): count formula, count formula
        label (state): count formula

Each line of content is one box:

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Part
     - Description
   * - ``label``
     - | Optional name above the box, followed by a colon, e.g. ``Before:``.
       | Without a label the boxes are lettered A, B, C ...
   * - ``(state)``
     - | Optional ``(gas)``, ``(liquid)`` or ``(solid)`` after the label,
       | to draw this box in a different state from ``:state:``,
       | e.g. ``Ice (solid): 24 H2O``.
   * - ``count formula``
     - | The number of particles and the formula, separated by commas,
       | e.g. ``6 H2, 3 O2``. ``H2 x 6`` and ``H2 6`` also work.
       | ``empty`` gives an empty box for students to draw in.
       | ``solution``, ``suspension`` or ``colloid`` on its own draws water with
       | another substance mixed in, e.g. ``Milk: colloid``.
       | A formula on its own is one particle, e.g. ``CO2``.

Particles that can be drawn
------------------------------

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Kind
     - Formulas
   * - Elements made of single atoms
     - ``He`` ``Ne`` ``Ar`` ``Kr`` ``Hg`` ``Cu`` ``Fe`` ``Mg`` ``Al`` ``Na`` ``C``
   * - Elements made of molecules
     - ``H2`` ``O2`` ``N2`` ``Cl2`` ``F2`` ``Br2`` ``I2`` ``O3`` ``S8`` (sulfur ring) ``P4`` (white phosphorus)
   * - Compounds
     - ``H2O`` ``CO2`` ``CO`` ``NH3`` ``CH4`` ``HCl`` ``HF`` ``NO`` ``NO2`` ``SO2`` ``H2S`` ``CCl4``
   * - Compound drawn as a lattice
     - | ``NaCl``: sodium and chlorine in a repeating pattern that fills the box.
       | It must be on its own in a box, and the number in front is not used.

Box types for generated sets
------------------------------

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Type
     - Box
   * - ``atoms``
     - An element made of single atoms, e.g. helium.
   * - ``molecules``
     - An element made of molecules, e.g. oxygen (O\ :sub:`2`).
   * - ``compound``
     - A compound, e.g. water or carbon dioxide.
   * - ``mix-elements``
     - A mixture of two elements.
   * - ``mix-compounds``
     - A mixture of two compounds.
   * - ``mix-element-compound``
     - A mixture of an element and a compound.
   * - ``solution``
     - | Water with single particles of another substance spread evenly through it.
       | Not in the default set; name it in ``:types:``.
   * - ``suspension``
     - | Water with big clumps of another substance settled at the bottom.
       | Not in the default set; name it in ``:types:``.
   * - ``colloid``
     - | Water with small clumps of another substance spread through it.
       | Not in the default set; name it in ``:types:``.

Options for the particles directive
--------------------------------------

.. list-table::
   :widths: 22 16 14 48
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:title:``
     - string
     - None
     - Title shown above the boxes.
   * - ``:task:``
     - | ``classify``, ``formula``,
       | ``build`` or ``none``
     - by content
     - | ``classify`` puts answer buttons under each box. It is the default
       | with no content. ``none`` just draws the boxes, the default with content.
       | ``formula``: one particle drawn big in each box, and a box under it to
       | type its formula. ``build``: an empty box with atom buttons under it, to
       | build the particle named above it. With no content these two choose
       | particles at random (4 for ``formula``, 3 for ``build``).
   * - ``:types:``
     - list
     - the first six
     - | Box types for a generated set, separated by commas,
       | e.g. ``compound, mix-compounds``.
       | Not used with ``:task: formula`` or ``:task: build``.
   * - ``:boxes:``
     - 1 to 12
     - one per type
     - | Number of boxes in a generated set. With more boxes than types,
       | each type is used once and the rest are chosen at random.
   * - ``:answers:``
     - | ``simple``, ``detailed``
       | or ``mixture-type``
     - ``simple``
     - | ``simple``: Element, Compound or Mixture.
       | ``detailed``: a list with all six box types,
       | e.g. "Mixture of an element and a compound".
       | ``mixture-type``: Solution, Suspension or Colloid. It is the default
       | when every box is a solution, suspension or colloid.
   * - ``:state:``
     - ``gas``, ``liquid`` or ``solid``
     - ``gas``
     - State of the particles in every box.
   * - ``:columns:``
     - 1 to 6
     - ``3``
     - Boxes in each row.
   * - ``:size:``
     - | ``small``, ``medium``,
       | ``large``, ``x-large``
       | or 6 to 24
     - ``medium``
     - | Size of the atoms. A number gives an exact size: ``small`` is 8,
       | ``medium`` 10.5, ``large`` 13 and ``x-large`` 16.
       | Smaller atoms fit more particles in a box; bigger atoms make
       | symbols easier to read.
   * - ``:atom-sizes:``
     - ``real`` or ``equal``
     - ``real``
     - | ``real``: atoms have different sizes, e.g. hydrogen is small and
       | chlorine is big. ``equal``: every atom is the same size, so every
       | symbol is the same size.
   * - ``:key:``
     - ``names``, ``symbols`` or ``none``
     - ``names``
     - | ``names``: "Oxygen atom". ``symbols``: "O".
       | ``none`` hides the key.
   * - ``:symbols:``
     - flag
     - Off
     - | If present, writes the element symbol on each atom.
       | Small atoms such as hydrogen are drawn a little bigger
       | so their symbol fits.
   * - ``:palette:``
     - ``colour`` or ``grey``
     - ``colour``
     - | ``grey`` uses shades of grey and patterns,
       | for printing on a black and white printer.
   * - ``:dynamic:``
     - flag
     - Off
     - | If present, adds a "New set" button that draws different boxes.
       | With content the button is "Redraw": the same particles in new places.
   * - ``:seed:``
     - number
     - from the page
     - | Starting picture. Change the number to get a different picture
       | that stays the same every time the page is built.
   * - ``:arrow:``
     - string
     - None
     - | Puts the boxes in one row with an arrow between them,
       | with the text above each arrow, e.g. ``:arrow: heat``.
       | Labels separated by commas give each arrow its own label,
       | e.g. ``:arrow: melting, boiling``.
   * - ``:back-arrow:``
     - string
     - None
     - | Adds a second arrow pointing back under each arrow,
       | with its label below, e.g. ``:back-arrow: freezing, condensation``.
   * - ``:layout:``
     - ``grid`` or ``cycle``
     - ``grid``
     - | ``cycle`` draws exactly three boxes in a triangle: the first at the
       | bottom left, the second at the bottom right and the third at the top,
       | with arrows between each pair. ``:arrow:`` labels go in the order
       | first → second, second → third, first → third; ``:back-arrow:``
       | labels go the other way in the same order.
   * - ``:no-solution:``
     - flag
     - Off
     - If present, hides the "Show answer" button.
   * - ``:no-labels:``
     - flag
     - Off
     - If present, the boxes are not lettered.
   * - ``:no-size-buttons:``
     - flag
     - Off
     - If present, hides the − and + "Particle size" buttons.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button.


| **Formula answers**: ``:task: formula`` marks the formula exactly, so ``H2O`` and ``H₂O`` are right but ``h2o`` is not. A wrong answer gets a hint that does not give the answer away: "Check the capital letters", "Count the atoms again" or "Right atoms, but write it the usual way" (e.g. ``OH2``). Show answer gives the number of each kind of atom.
| **Building**: With ``:task: build`` the atom buttons are the atoms in the key, so a block with several boxes also offers atoms that are not needed. Up to 8 atoms can be added, and Undo and Clear take them away. Only the number of each kind of atom is checked, not where the atoms are, so a straight H–O–H is right for water. Show answer draws the real shape. The name above the box is the formula unless a label is given, e.g. ``Ammonia: NH3`` asks for ammonia without giving its formula.
| **Answers**: The answer for each box is worked out from the particles in it. One kind of particle made of one kind of atom is an element; one kind of particle with different atoms joined together is a compound; more than one kind of particle is a mixture. So every new set can be checked.
| **Check**: Marks each box right or wrong and gives a score.
| **Show answer**: Fills in the answers and explains each one. Answers are then locked until "Start again" or "New set" is pressed.
| **Particle size**: The − and + buttons make the particles smaller or bigger, e.g. to read the symbols on the board. The boxes keep the same particles and any answers already chosen. ``:size:`` sets the starting size.
| **Same colours**: Each kind of atom always has the same colour, e.g. oxygen is red and hydrogen is white, so the key is the same for every box.
| **Print**: The Print button prints just the boxes and key, with an answer line under each box. Print before answering for a worksheet, or after "Show answer" for the answer sheet.
| **Save PNG**: Saves the title, key and boxes as a picture (PNG file) to put in a Word document, PowerPoint or test. Answer lines are included for a classify task. Save before answering for a worksheet picture, or after "Show answer" for the answers.
| **Questions about the boxes**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions, which can stay locked until all the boxes are correct.


----

Example 1: Element, compound or mixture
------------------------------------------

| With no content, one box of each type is drawn in a random order. ``:dynamic:`` adds a "New set" button so students can practise with as many sets as they like.

.. code-block:: rst

    .. particles::
        :title: Element, compound or mixture?
        :dynamic:

.. particles::
    :title: Element, compound or mixture?
    :dynamic:

----

Example 2: Detailed answers
------------------------------------------

| ``:answers: detailed`` asks which of the six box types each box shows.

.. code-block:: rst

    .. particles::
        :answers: detailed
        :dynamic:

.. particles::
    :answers: detailed
    :dynamic:

----

Example 3: Mixtures only, with symbols
------------------------------------------

| ``:types:`` chooses the box types. ``:symbols:`` writes the symbol on each atom and ``:key: symbols`` shortens the key.

.. code-block:: rst

    .. particles::
        :types: mix-elements, mix-compounds, mix-element-compound
        :boxes: 3
        :answers: detailed
        :symbols:
        :key: symbols
        :dynamic:

.. particles::
    :types: mix-elements, mix-compounds, mix-element-compound
    :boxes: 3
    :answers: detailed
    :symbols:
    :key: symbols
    :dynamic:

----

Example 4: Big atoms with symbols
------------------------------------------

| ``:size: x-large`` and ``:atom-sizes: equal`` make every atom big and the same size, so all the symbols are easy to read. Fewer particles fit in each box at this size.

.. code-block:: rst

    .. particles::
        :types: atoms, compound, mix-element-compound
        :boxes: 3
        :symbols:
        :size: x-large
        :atom-sizes: equal
        :key: symbols
        :dynamic:

.. particles::
    :types: atoms, compound, mix-element-compound
    :boxes: 3
    :symbols:
    :size: x-large
    :atom-sizes: equal
    :key: symbols
    :dynamic:

----

Example 5: Choosing the atom size
------------------------------------------

| ``:size:`` sets how big the atoms are. The same two boxes are drawn below at three sizes. Bigger atoms make the symbols easier to read, but fewer particles fit in each box. The − and + buttons under each set change the size on the page.

| ``:size: small``

.. code-block:: rst

    .. particles::
        :size: small
        :symbols:
        :key: symbols
        :seed: 5

        Methane: 5 CH4
        Hydrogen chloride: 6 HCl

.. particles::
    :size: small
    :symbols:
    :key: symbols
    :seed: 5

    Methane: 5 CH4
    Hydrogen chloride: 6 HCl

| ``:size: large``

.. code-block:: rst

    .. particles::
        :size: large
        :symbols:
        :key: symbols
        :seed: 5

        Methane: 5 CH4
        Hydrogen chloride: 6 HCl

.. particles::
    :size: large
    :symbols:
    :key: symbols
    :seed: 5

    Methane: 5 CH4
    Hydrogen chloride: 6 HCl

| ``:size: 20`` (a number gives an exact size; ``medium`` is 10.5)

.. code-block:: rst

    .. particles::
        :size: 20
        :symbols:
        :key: symbols
        :seed: 5

        Methane: 3 CH4
        Hydrogen chloride: 4 HCl

.. particles::
    :size: 20
    :symbols:
    :key: symbols
    :seed: 5

    Methane: 3 CH4
    Hydrogen chloride: 4 HCl

----

Example 6: Real or equal atom sizes
------------------------------------------

| With ``:atom-sizes: real`` (the default) atoms are different sizes, e.g. hydrogen is small and chlorine is big. With ``:atom-sizes: equal`` every atom is the same size, so every symbol is the same size.

| ``:atom-sizes: real``

.. code-block:: rst

    .. particles::
        :size: large
        :symbols:
        :key: symbols
        :seed: 8

        Methane: 4 CH4
        Hydrogen chloride: 5 HCl

.. particles::
    :size: large
    :symbols:
    :key: symbols
    :seed: 8

    Methane: 4 CH4
    Hydrogen chloride: 5 HCl

| ``:atom-sizes: equal``

.. code-block:: rst

    .. particles::
        :size: large
        :atom-sizes: equal
        :symbols:
        :key: symbols
        :seed: 8

        Methane: 4 CH4
        Hydrogen chloride: 5 HCl

.. particles::
    :size: large
    :atom-sizes: equal
    :symbols:
    :key: symbols
    :seed: 8

    Methane: 4 CH4
    Hydrogen chloride: 5 HCl

----

Example 7: Your own boxes to classify
------------------------------------------

| With content, ``:task: classify`` adds the answer buttons. The answers are worked out from the particles.

.. code-block:: rst

    .. particles::
        :task: classify
        :columns: 4

        8 He
        5 O2
        6 CO2
        4 N2, 4 O2

.. particles::
    :task: classify
    :columns: 4

    8 He
    5 O2
    6 CO2
    4 N2, 4 O2

----

Example 8: Before and after a reaction
------------------------------------------

| ``:arrow:`` puts the boxes in a row with an arrow between them. The same number of each kind of atom is in both boxes, which shows conservation of mass.

.. code-block:: rst

    .. particles::
        :title: Hydrogen burning in oxygen
        :arrow: reacts
        :dynamic:

        Before: 6 H2, 3 O2
        After: 6 H2O

.. particles::
    :title: Hydrogen burning in oxygen
    :arrow: reacts
    :dynamic:

    Before: 6 H2, 3 O2
    After: 6 H2O

----

Example 9: Ice, water and steam
------------------------------------------

| A state in brackets after each label draws that box as a solid, liquid or gas.

.. code-block:: rst

    .. particles::
        :arrow:
        :key: none

        Ice (solid): 24 H2O
        Water (liquid): 24 H2O
        Steam (gas): 8 H2O

.. particles::
    :arrow:
    :key: none

    Ice (solid): 24 H2O
    Water (liquid): 24 H2O
    Steam (gas): 8 H2O

----

Example 10: Changes of state
------------------------------------------

| ``:arrow:`` with a label for each arrow, and ``:back-arrow:`` for the arrows going back, show the changes between solid, liquid and gas.

.. code-block:: rst

    .. particles::
        :title: Changes of state
        :arrow: melting, evaporation / boiling
        :back-arrow: freezing, condensation
        :key: none

        Solid (solid): 24 H2O
        Liquid (liquid): 24 H2O
        Gas (gas): 8 H2O

.. particles::
    :title: Changes of state
    :arrow: melting, evaporation / boiling
    :back-arrow: freezing, condensation
    :key: none

    Solid (solid): 24 H2O
    Liquid (liquid): 24 H2O
    Gas (gas): 8 H2O

----

Example 11: Change of state cycle
------------------------------------------

| ``:layout: cycle`` puts the three states in a triangle with arrows both ways between each pair, so sublimation (solid to gas) and deposition (gas to solid) can be shown too.

.. code-block:: rst

    .. particles::
        :title: The change of state cycle
        :layout: cycle
        :arrow: melting, evaporation / boiling, sublimation
        :back-arrow: freezing, condensation, deposition
        :key: none

        Solid (solid): 24 H2O
        Liquid (liquid): 24 H2O
        Gas (gas): 8 H2O

.. particles::
    :title: The change of state cycle
    :layout: cycle
    :arrow: melting, evaporation / boiling, sublimation
    :back-arrow: freezing, condensation, deposition
    :key: none

    Solid (solid): 24 H2O
    Liquid (liquid): 24 H2O
    Gas (gas): 8 H2O

| Leave out the labels for a worksheet where the names of the changes are written in:

.. code-block:: rst

    .. particles::
        :layout: cycle
        :arrow:
        :back-arrow:
        :key: none
        :seed: 3

        Solid (solid): 24 H2O
        Liquid (liquid): 24 H2O
        Gas (gas): 8 H2O

.. particles::
    :layout: cycle
    :arrow:
    :back-arrow:
    :key: none
    :seed: 3

    Solid (solid): 24 H2O
    Liquid (liquid): 24 H2O
    Gas (gas): 8 H2O

----

Example 12: Worksheet for a black and white printer
------------------------------------------------------

| ``:palette: grey`` uses grey shades and patterns. ``:seed:`` fixes the picture, and an ``empty`` box is left for students to draw in. Print it with the Print button.

.. code-block:: rst

    .. particles::
        :palette: grey
        :seed: 12
        :arrow: reacts

        Before: 4 CH4, 8 O2
        After: empty

.. particles::
    :palette: grey
    :seed: 12
    :arrow: reacts

    Before: 4 CH4, 8 O2
    After: empty

----

Example 13: Write the formula
------------------------------------------

| ``:task: formula`` draws one particle big in each box. Students use the key to write its formula. NaCl is drawn as a lattice, because it does not form separate molecules.

.. code-block:: rst

    .. particles::
        :title: Write the formula
        :task: formula
        :key: symbols

        H2O
        CO2
        CH4
        NaCl

.. particles::
    :title: Write the formula
    :task: formula
    :key: symbols

    H2O
    CO2
    CH4
    NaCl

----

Example 14: Random formulas
------------------------------------------

| With no content, ``:task: formula`` picks particles at random. ``:key: names`` (the default) makes students work out each symbol from the name of the atom.

.. code-block:: rst

    .. particles::
        :task: formula
        :dynamic:

.. particles::
    :task: formula
    :dynamic:

----

Example 15: Build a molecule
------------------------------------------

| ``:task: build`` gives each box atom buttons. Students click the atoms to build the particle named above the box. A label such as ``Ammonia:`` asks for the particle by name instead of by formula.

.. code-block:: rst

    .. particles::
        :title: Build each molecule using the key
        :task: build

        H2O
        Ammonia: NH3
        CO2

.. particles::
    :title: Build each molecule using the key
    :task: build

    H2O
    Ammonia: NH3
    CO2

----

Example 16: Solution, suspension or colloid?
----------------------------------------------

| ``:types: solution, suspension, colloid`` draws water with another substance mixed in. The answers are Solution, Suspension or Colloid.

.. code-block:: rst

    .. particles::
        :title: Solution, suspension or colloid?
        :types: solution, suspension, colloid
        :dynamic:

.. particles::
    :title: Solution, suspension or colloid?
    :types: solution, suspension, colloid
    :dynamic:

----

Example 17: Everyday mixtures
------------------------------------------

| With content, a label and ``solution``, ``suspension`` or ``colloid`` draws that mixture with an everyday example above it. Without ``:task: classify`` the boxes are just drawn, e.g. for a summary sheet.

.. code-block:: rst

    .. particles::
        :title: Three kinds of mixture

        Salt water: solution
        Muddy water: suspension
        Milk: colloid

.. particles::
    :title: Three kinds of mixture

    Salt water: solution
    Muddy water: suspension
    Milk: colloid

----

Example 18: Sulfur and phosphorus
------------------------------------------

| ``S8`` is a ring of eight sulfur atoms (the crown-shaped molecule seen from above) and ``P4`` is white phosphorus, four atoms in a tetrahedron (three in a triangle with the fourth on top). Both are elements made of bigger molecules.
| An S₈ ring is large, so ``:size: small`` lets more rings fit in a solid box.

.. code-block:: rst

    .. particles::
        :title: Sulfur and white phosphorus as solids
        :columns: 2
        :size: small
        :symbols:

        Sulfur (solid): 9 S8
        White phosphorus (solid): 16 P4

.. particles::
    :title: Sulfur and white phosphorus as solids
    :columns: 2
    :size: small
    :symbols:

    Sulfur (solid): 9 S8
    White phosphorus (solid): 16 P4

.. code-block:: rst

    .. particles::
        :title: Write the formula
        :task: formula
        :symbols:

        S8
        P4
        O3
        I2

.. particles::
    :title: Write the formula
    :task: formula
    :symbols:

    S8
    P4
    O3
    I2
