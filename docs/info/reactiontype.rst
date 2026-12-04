================================================
Types of reactions
================================================

The ``reactiontype`` directive is one of the four directives in the chemchange extension (see the table below). It covers four types of reaction:

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Type
     - General pattern
   * - Combination
     - A + B → AB
   * - Decomposition
     - AB → A + B
   * - Combustion
     - fuel + oxygen → carbon dioxide + water
   * - Precipitation
     - AB + CD → AD + CB (two clear solutions → a cloudy solid forms)

| Students classify each reaction from a diagram or from its word equation, then build its word equation from word tiles. ``:task: pattern`` shows the general pattern for each type as a set of reference cards.
| Each type has its own kind of picture: combination and decomposition are drawn as particle diagrams, combustion as a flame, and precipitation as two test tubes being mixed. ``:diagram: blocks`` draws every reaction as coloured blocks instead.

| **Colours**: Each set picks its atom and block colours so that no two look alike. An element keeps its usual colour (e.g. oxygen red, carbon dark grey) unless it is too close to one already used, so the same element can have a different colour in a different set. The key always shows the colours in use.

Pictures are drawn in the page using a "seed", so the same page always shows the same set. With ``:dynamic:`` a "New set" button chooses different reactions.

The chemchange extension
---------------------------

.. list-table::
   :widths: 26 16 58
   :header-rows: 1

   * - Directive
     - Info page
     - What it does
   * - ``changetype``
     - :doc:`chemchange <chemchange>`
     - Before and after particle diagrams: is it a physical or a chemical change?
   * - ``changeevidence``
     - :doc:`chemchange <chemchange>`
     - Evidence of a chemical change: icons, and scenario pictures to name the evidence in.
   * - ``reactiontype``
     - this page
     - Types of reactions: combination, decomposition, combustion and precipitation, with word equations.
   * - ``massconservation``
     - :doc:`massconservation <massconservation>`
     - Conservation of mass: reactions on a balance in open and sealed containers.

| All four directives come from one extension, ``chemchange``, in ``_ext\chemchange``. Adding ``"chemchange.chemchange"`` to ``extensions`` in ``conf.py`` makes all four available. They share ``chemchange.css`` and ``chemchange-common.js``, and each directive has its own JavaScript file (``changetype.js``, ``changeevidence.js``, ``reactiontype.js`` and ``massconservation.js``).
| The atoms and particles are drawn by the shared :ref:`atomcore <atomcore-note>` extension (in ``_ext\atomcore``), which :doc:`particles <particles>` also uses. ``chemchange`` loads it itself, so it is not added to ``conf.py``, but the ``atomcore`` folder must be in the project's ``_ext`` folder. ``sync_ext.py`` copies it automatically.
| There is no ``chemchange`` directive: a page uses ``.. changetype::``, ``.. changeevidence::``, ``.. reactiontype::`` or ``.. massconservation::``.


----

Syntax
-------------------

.. code-block:: rst

    .. reactiontype::

Four reactions chosen from the built-in reactions (one of each type), each with a button for each type.

.. code-block:: rst

    .. reactiontype::

        name: reactant + reactant -> product | type, settings | explanation

Each line of content is one reaction:

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Part
     - Description
   * - ``name:``
     - | Optional description, e.g. ``Copper carbonate heated:``. It is shown when the answer
       | is shown, all the time with ``:names:``, and always for ``:task: equation`` and ``both``.
   * - ``reactants -> products``
     - | The word equation. Substances are separated by ``+``, e.g.
       | ``magnesium + oxygen -> magnesium oxide``.
   * - ``type``
     - | ``combination``, ``decomposition``, ``combustion`` or ``precipitation``
       | (also ``synthesis``, ``burning``). Without it the type is worked out from the equation:
       | fuel + oxygen → carbon dioxide + water is combustion, one product is combination,
       | one reactant is decomposition, and two → two is precipitation.
   * - ``formulas: Mg + O2 -> MgO``
     - | Optional formulas, one for each substance, used for the coloured blocks.
       | Each element (or group in brackets, e.g. ``Cu(OH)2``) is one block.
       | A line with the same word equation as a built-in reaction uses its pictures.
       | Otherwise, without formulas, the blocks show the general pattern with letters.
   * - ``colours: clear + pale blue -> blue``
     - | For precipitation: the colours of the two solutions and of the precipitate.
       | The default is clear + clear → white.
   * - ``explanation``
     - Optional text added to the explanation when the answer is shown.

| **Checking the word equation**: The order of the substances on each side of the arrow does not matter. Capitals, "(II)", and words such as "gas" and "solution" are ignored, and common other names are accepted (e.g. salt for sodium chloride, petrol for octane, sulphur for sulfur).
| **Warnings**: When the page is built, a warning is given if a line does not fit the pattern for its type, e.g. a combustion reaction without carbon dioxide and water.

Built-in reactions
-------------------

.. list-table::
   :widths: 20 30 50
   :header-rows: 1

   * - Type
     - Name for ``:reactions:``
     - Word equation
   * - Combination
     - ``magnesium-oxygen``
     - magnesium + oxygen → magnesium oxide
   * -
     - ``iron-sulfur``
     - iron + sulfur → iron sulfide
   * -
     - ``sodium-chlorine``
     - sodium + chlorine → sodium chloride
   * -
     - ``copper-oxygen``
     - copper + oxygen → copper oxide
   * -
     - ``hydrogen-oxygen``
     - hydrogen + oxygen → water
   * -
     - ``nitrogen-hydrogen``
     - nitrogen + hydrogen → ammonia
   * -
     - ``hydrogen-chlorine``
     - hydrogen + chlorine → hydrogen chloride
   * - Decomposition
     - ``copper-carbonate``
     - copper carbonate → copper oxide + carbon dioxide
   * -
     - ``calcium-carbonate``
     - calcium carbonate → calcium oxide + carbon dioxide
   * -
     - ``water-electrolysis``
     - water → hydrogen + oxygen
   * -
     - ``mercury-oxide``
     - mercury oxide → mercury + oxygen
   * -
     - ``sodium-chloride-electrolysis``
     - sodium chloride → sodium + chlorine
   * - Combustion
     - | ``methane`` ``propane`` ``butane``
       | ``ethanol`` ``octane`` ``wax``
     - fuel + oxygen → carbon dioxide + water
   * - Precipitation
     - ``silver-chloride``
     - silver nitrate + sodium chloride → silver chloride + sodium nitrate
   * -
     - ``lead-iodide``
     - lead nitrate + potassium iodide → lead iodide + potassium nitrate
   * -
     - ``copper-hydroxide``
     - copper sulfate + sodium hydroxide → copper hydroxide + sodium sulfate
   * -
     - ``barium-sulfate``
     - barium chloride + sodium sulfate → barium sulfate + sodium chloride
   * -
     - ``calcium-carbonate-precipitate``
     - calcium chloride + sodium carbonate → calcium carbonate + sodium chloride
   * -
     - ``iron-hydroxide``
     - iron chloride + sodium hydroxide → iron hydroxide + sodium chloride

``combination``, ``decomposition``, ``combustion`` or ``precipitation`` in ``:reactions:`` adds all the reactions of that type.

Options for the reactiontype directive
-----------------------------------------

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
     - Title shown above the reactions.
   * - ``:task:``
     - | ``classify``, ``equation``,
       | ``both``, ``pattern`` or ``none``
     - ``classify``
     - | ``classify``: a button for each type under each reaction.
       | ``equation``: build the word equation from the picture and its name.
       | ``both``: choose the type, then build the word equation.
       | ``pattern``: reference cards with the general pattern for each type.
       | ``none``: just the pictures.
   * - ``:show:``
     - | ``diagram``, ``equation``,
       | ``both`` or ``mixed``
     - ``diagram``
     - | For ``:task: classify``, what each reaction shows: the picture, the word equation,
       | both, or a mix (half pictures and half word equations).
   * - ``:diagram:``
     - | ``auto``, ``blocks``
       | or ``particles``
     - ``auto``
     - | ``auto``: particle diagrams for combination and decomposition, a flame for
       | combustion and test tubes for precipitation.
       | ``blocks``: coloured blocks for every reaction (one block for each element;
       | joined blocks are a compound).
       | ``particles``: particle diagrams where there is one (including methane burning),
       | otherwise blocks.
   * - ``:types:``
     - list
     - all four
     - | Types to use, separated by commas, e.g. ``combination, decomposition``.
       | Only these buttons are shown, and a generated set only uses these types.
   * - ``:reactions:``
     - list
     - all
     - Built-in reactions (or types) to choose from, separated by commas.
   * - ``:count:``
     - 1 to 8
     - ``4``
     - Number of reactions in a generated set.
   * - ``:columns:``
     - 1 to 4
     - ``2``
     - Reactions (or pattern cards) in each row.
   * - ``:names:``
     - flag
     - Off
     - For ``:task: classify``, shows the name of each reaction from the start.
   * - ``:entry:``
     - ``tiles`` or ``type``
     - ``tiles``
     - | ``tiles``: click word tiles into the boxes of the word equation.
       | ``type``: type each substance into its box.
   * - ``:distractors:``
     - 0 to 6
     - ``2``
     - Extra (wrong) word tiles for each reaction.
   * - ``:symbols:``
     - flag
     - Off
     - Writes the symbol on each atom and each block.
   * - ``:key:``
     - ``names``, ``symbols`` or ``none``
     - ``names``
     - What the key shows next to each colour.
   * - ``:size:``
     - | ``small``, ``medium``, ``large``,
       | ``x-large`` or 6 to 24
     - ``medium``
     - Size of the atoms in particle diagrams.
   * - ``:no-examples:``
     - flag
     - Off
     - For ``:task: pattern``, leaves out the example word equation on each card.
   * - ``:dynamic:``
     - flag
     - Off
     - | Adds a "New set" button that chooses different reactions.
       | With content the button is "Redraw".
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
     - If present, the reactions are not lettered.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button.

| **Word tiles**: Clicking a tile puts it in the chosen box (the first empty box if none is chosen). Clicking a word in a box takes it out again.
| **Check**: Marks each reaction. For ``both``, the type and the word equation must both be right, and the mark says which part to fix, e.g. "The reactants are right. Check the products."
| **Show answer**: Fills in the type and the word equation and explains them, e.g. "Decomposition: one substance, copper carbonate, breaks down into copper oxide and carbon dioxide. (AB → A + B)"
| **Print** and **Save PNG**: Print or save the reactions with a "Type of reaction" answer line, blank lines for the word equation and the word bank. Print before answering for a worksheet, or after "Show answer" for the answer sheet.
| **Questions**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions that unlock when it is correct.

----

Example 1: The general patterns
------------------------------------------

| ``:task: pattern`` shows a reference card for each type, with the coloured-block pattern, a picture for combustion and precipitation, what to look for, and an example.

.. code-block:: rst

    .. reactiontype::
        :task: pattern
        :title: Four types of reaction

.. reactiontype::
    :task: pattern
    :title: Four types of reaction

----

Example 2: Classify the reaction from the diagram
---------------------------------------------------

| With no content, four reactions are chosen, one of each type.

.. code-block:: rst

    .. reactiontype::
        :title: What type of reaction?
        :dynamic:

.. reactiontype::
    :title: What type of reaction?
    :dynamic:

----

Example 3: Classify from the word equation
------------------------------------------

| ``:show: equation`` shows the word equation instead of the picture. ``:count: 6`` gives six reactions.

.. code-block:: rst

    .. reactiontype::
        :show: equation
        :count: 6
        :columns: 3
        :dynamic:

.. reactiontype::
    :show: equation
    :count: 6
    :columns: 3
    :dynamic:

----

Example 4: Classify, then write the word equation
---------------------------------------------------

| ``:task: both`` asks for the type and then the word equation, built from word tiles. ``:distractors: 3`` adds three wrong tiles to each word bank.

.. code-block:: rst

    .. reactiontype::
        :task: both
        :distractors: 3
        :dynamic:

.. reactiontype::
    :task: both
    :distractors: 3
    :dynamic:

----

Example 5: Coloured blocks
------------------------------------------

| ``:diagram: blocks`` draws every reaction as coloured blocks. Each element (or group, such as nitrate) is one block; joined blocks are a compound. ``:symbols:`` writes the symbols on the blocks.

.. code-block:: rst

    .. reactiontype::
        :diagram: blocks
        :symbols:
        :count: 4
        :columns: 1
        :dynamic:

.. reactiontype::
    :diagram: blocks
    :symbols:
    :count: 4
    :columns: 1
    :dynamic:

----

Example 6: Typing the word equation
------------------------------------------

| ``:task: equation`` with ``:entry: type``: students type each substance. ``:types:`` limits the set to combination and decomposition.

.. code-block:: rst

    .. reactiontype::
        :task: equation
        :entry: type
        :types: combination, decomposition
        :dynamic:

.. reactiontype::
    :task: equation
    :entry: type
    :types: combination, decomposition
    :dynamic:

----

Example 7: Your own reactions
------------------------------------------

| Each line is one reaction. The first has no type, so it is worked out from the equation (one product: combination), and ``formulas:`` gives its blocks. The calcium carbonate line matches a built-in reaction, so it uses that particle diagram. ``colours:`` sets the test tube colours for a precipitation.

.. code-block:: rst

    .. reactiontype::
        :show: both
        :columns: 2

        Zinc heated in oxygen: zinc + oxygen -> zinc oxide | formulas: Zn + O2 -> ZnO
        Calcium carbonate heated: calcium carbonate -> calcium oxide + carbon dioxide | decomposition
        A gas stove: methane + oxygen -> carbon dioxide + water | combustion | Methane is the fuel.
        Potassium iodide and lead nitrate: lead nitrate + potassium iodide -> lead iodide + potassium nitrate | precipitation, colours: clear + clear -> yellow

.. reactiontype::
    :show: both
    :columns: 2

    Zinc heated in oxygen: zinc + oxygen -> zinc oxide | formulas: Zn + O2 -> ZnO
    Calcium carbonate heated: calcium carbonate -> calcium oxide + carbon dioxide | decomposition
    A gas stove: methane + oxygen -> carbon dioxide + water | combustion | Methane is the fuel.
    Potassium iodide and lead nitrate: lead nitrate + potassium iodide -> lead iodide + potassium nitrate | precipitation, colours: clear + clear -> yellow

----

Example 8: Questions after the reactions
------------------------------------------

| Inside an :doc:`activitygroup <activitygroup>`, the question unlocks when all the reactions are correct.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. reactiontype::
            :show: mixed
            :count: 4

        .. multichoice::

            Which type of reaction has only one reactant?

            [ ] Combination | Incorrect. Combination has two or more reactants and one product.
            [x] Decomposition | Correct. One substance breaks down: AB → A + B.
            [ ] Precipitation | Incorrect. Precipitation has two reactants: AB + CD → AD + CB.

.. activitygroup::
    :reveal: check

    .. reactiontype::
        :show: mixed
        :count: 4

    .. multichoice::

        Which type of reaction has only one reactant?

        [ ] Combination | Incorrect. Combination has two or more reactants and one product.
        [x] Decomposition | Correct. One substance breaks down: AB → A + B.
        [ ] Precipitation | Incorrect. Precipitation has two reactants: AB + CD → AD + CB.
