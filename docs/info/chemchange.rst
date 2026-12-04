================================================
Physical and chemical change
================================================

The chemchange extension has four directives for physical and chemical change:

- ``changetype`` and ``changeevidence``, on this page, for the outcome "reforming of atoms to create a new substance".
- ``reactiontype`` (types of reactions), on the :doc:`reactiontype <reactiontype>` page.
- ``massconservation`` (conservation of mass), on the :doc:`massconservation <massconservation>` page.

The table under "The chemchange extension" below lists all four and shows how the extension is added to a project.

**On this page:**

| ``changetype`` draws before and after particle diagrams. In a physical change the same particles are there before and after; they have only been rearranged or spread out (melting, boiling, dissolving). In a chemical change the atoms regroup into new molecules. Students decide which kind of change each pair shows, and can write an explanation that must use a key word such as "atoms".
| ``changeevidence`` shows the evidence of a chemical change: bubbles of gas, colour change, precipitate, light, sound, temperature change and smell. It can show the icons as a revision sheet, or scenario pictures (a reaction in a test tube, beaker or dish) where students choose the evidence they can see.

Both of these directives draw their pictures in the page using a "seed", so the same page always shows the same pictures. With ``:dynamic:`` a "New set" button draws different ones.

The chemchange extension
===========================

.. list-table::
   :widths: 26 16 58
   :header-rows: 1

   * - Directive
     - Info page
     - What it does
   * - ``changetype``
     - this page
     - Before and after particle diagrams: is it a physical or a chemical change?
   * - ``changeevidence``
     - this page
     - Evidence of a chemical change: icons, and scenario pictures to name the evidence in.
   * - ``reactiontype``
     - :doc:`reactiontype <reactiontype>`
     - Types of reactions: combination, decomposition, combustion and precipitation, with word equations.
   * - ``massconservation``
     - :doc:`massconservation <massconservation>`
     - Conservation of mass: reactions on a balance in open and sealed containers.

| All four directives come from one extension, ``chemchange``, in ``_ext\chemchange``. Adding ``"chemchange.chemchange"`` to ``extensions`` in ``conf.py`` makes all four available. They share ``chemchange.css`` and ``chemchange-common.js``, and each directive has its own JavaScript file (``changetype.js``, ``changeevidence.js``, ``reactiontype.js`` and ``massconservation.js``).
| The atoms and particles are drawn by the shared :ref:`atomcore <atomcore-note>` extension (in ``_ext\atomcore``), which :doc:`particles <particles>` also uses. ``chemchange`` loads it itself, so it is not added to ``conf.py``, but the ``atomcore`` folder must be in the project's ``_ext`` folder. ``sync_ext.py`` copies it automatically.
| There is no ``chemchange`` directive: a page uses ``.. changetype::``, ``.. changeevidence::``, ``.. reactiontype::`` or ``.. massconservation::``.


----

changetype
=============

Syntax
-------------------

.. code-block:: rst

    .. changetype::

Four before and after pairs chosen from the built-in changes (at least one physical and one chemical), each with Physical change and Chemical change buttons.

.. code-block:: rst

    .. changetype::

        name: count formula (state), count formula -> count formula (state) | explanation

Each line of content is one pair:

.. list-table::
   :widths: 22 78
   :header-rows: 1

   * - Part
     - Description
   * - ``name:``
     - | Optional name of the change, e.g. ``Ice melting:``. It is shown
       | above the arrow when the answer is shown, or all the time with ``:names:``.
   * - ``before -> after``
     - | The particles in the Before box and the After box, separated by ``->``.
       | Each kind of particle is a count and a formula, e.g. ``6 H2, 3 O2``.
   * - ``(state)``
     - | Optional ``(solid)``, ``(liquid)`` or ``(gas)`` after a particle.
       | Each kind of particle can have its own state, e.g. for dissolving:
       | ``16 H2O (liquid), 6 sugar (solid) -> 16 H2O (liquid), 6 sugar (liquid)``.
       | Without a state, ``:state:`` is used (gas).
   * - ``| explanation``
     - | Optional explanation shown when the answer is shown.
       | Without it an explanation is written from the particles.

| **Answers**: The answer for each pair is worked out from the particles. If the same kinds of particle are in both boxes it is a physical change; if there are new kinds of particle it is a chemical change.
| **Atoms are checked**: When the page is built, a warning is given if the atoms before and after are not the same, because atoms are not made or destroyed.
| **Particles**: The same particles as the :doc:`particles <particles>` directive, plus ``sugar`` (one big particle, for dissolving).

Built-in changes
-------------------

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Kind
     - Names for ``:changes:``
   * - Physical
     - ``melting`` ``freezing`` ``boiling`` ``condensing`` ``dry-ice`` ``iodine`` ``bromine`` ``dissolving``
   * - Chemical
     - ``hydrogen-burning`` ``methane-burning`` ``ammonia`` ``hydrogen-chloride`` ``carbon-monoxide-burning`` ``carbon-burning`` ``nitrogen-dioxide`` ``hydrogen-fluoride`` ``nitrogen-monoxide`` ``electrolysis`` ``ozone`` ``hydrogen-sulfide-burning``

``physical`` or ``chemical`` in ``:changes:`` adds all the changes of that kind.

Options for the changetype directive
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
     - Title shown above the diagrams.
   * - ``:task:``
     - ``classify``, ``which`` or ``none``
     - ``classify``
     - | ``classify``: Physical change and Chemical change buttons under each pair.
       | ``which``: "Which diagram shows a chemical change?" Students choose the pair.
       | ``none``: just the diagrams.
   * - ``:find:``
     - ``chemical`` or ``physical``
     - ``chemical``
     - | For ``:task: which``, the kind of change to find. A generated set has
       | one pair of this kind and the rest of the other kind.
   * - ``:changes:``
     - list
     - all
     - | Built-in changes to choose from, separated by commas,
       | e.g. ``melting, dissolving, hydrogen-burning``.
   * - ``:pairs:``
     - 1 to 8
     - ``4``
     - Number of pairs in a generated set.
   * - ``:columns:``
     - 1 to 4
     - ``2``
     - Pairs in each row.
   * - ``:names:``
     - flag
     - Off
     - | If present, the name of each change is shown above its arrow
       | from the start (good for teaching rather than testing).
   * - ``:explain:``
     - string
     - None
     - | Adds a box for a written explanation with this prompt. With no text the
       | prompt is "Explain your answer using the word atoms."
   * - ``:keywords:``
     - list
     - ``atoms``
     - | Words the explanation must use, separated by commas. "atom" also counts
       | for "atoms". The default is ``atoms`` when the prompt mentions atoms.
   * - ``:state:``
     - ``gas``, ``liquid`` or ``solid``
     - ``gas``
     - State for particles with no state in brackets.
   * - | ``:size:``
       | ``:atom-sizes:``
       | ``:symbols:``
       | ``:key:``
       | ``:palette:``
     -
     -
     - The same as the :doc:`particles <particles>` directive.
   * - ``:dynamic:``
     - flag
     - Off
     - | Adds a "New set" button that draws different changes.
       | With content the button is "Redraw".
   * - ``:seed:``
     - number
     - from the page
     - Starting picture. Change the number to get a different set.
   * - ``:no-solution:``
     - flag
     - Off
     - If present, hides the "Show answer" button.
   * - ``:no-labels:``
     - flag
     - Off
     - If present, the pairs are not lettered.
   * - ``:no-size-buttons:``
     - flag
     - Off
     - If present, hides the − and + "Size" buttons.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button.

| **Check**: Marks each pair right or wrong. With ``:explain:``, the explanation is checked for the key words. The answer is not marked any further, so students compare it with the answer when it is shown.
| **Show answer**: Fills in the answers, names each change and explains it, e.g. "Physical change (melting): the same water molecules are there before and after ..." With ``:explain:`` a model answer is shown under the box.
| **Print** and **Save PNG**: Print or save the diagrams with an answer line under each pair (``classify``) and ruled lines for the explanation. Print before answering for a worksheet, or after "Show answer" for the answer sheet.
| **Questions**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions that unlock when it is correct.

----

Example 1: Physical or chemical?
------------------------------------------

| With no content, four pairs are chosen from the built-in changes. ``:dynamic:`` adds a "New set" button.

.. code-block:: rst

    .. changetype::
        :title: Physical or chemical change?
        :dynamic:

.. changetype::
    :title: Physical or chemical change?
    :dynamic:

----

Example 2: Which diagram shows a chemical change?
-----------------------------------------------------

| ``:task: which`` asks students to choose the chemical change. ``:explain:`` adds the written part of the question: the explanation must use the word "atoms".

.. code-block:: rst

    .. changetype::
        :task: which
        :pairs: 3
        :columns: 1
        :explain:
        :dynamic:

.. changetype::
    :task: which
    :pairs: 3
    :columns: 1
    :explain:
    :dynamic:

----

Example 3: Your own pairs
------------------------------------------

| Each line is one pair. A state in brackets after a particle sets its state, so the sugar is a lump at the bottom before it dissolves.

.. code-block:: rst

    .. changetype::
        :columns: 2

        Sugar dissolving: 16 H2O (liquid), 6 sugar (solid) -> 16 H2O (liquid), 6 sugar (liquid)
        Making water: 6 H2, 3 O2 -> 6 H2O
        Water boiling: 12 H2O (liquid) -> 12 H2O (gas)
        Methane burning: 2 CH4, 4 O2 -> 2 CO2, 4 H2O

.. changetype::
    :columns: 2

    Sugar dissolving: 16 H2O (liquid), 6 sugar (solid) -> 16 H2O (liquid), 6 sugar (liquid)
    Making water: 6 H2, 3 O2 -> 6 H2O
    Water boiling: 12 H2O (liquid) -> 12 H2O (gas)
    Methane burning: 2 CH4, 4 O2 -> 2 CO2, 4 H2O

----

Example 4: Teaching diagrams with names
------------------------------------------

| ``:task: none`` and ``:names:`` show labelled diagrams for notes or the board. ``:symbols:`` writes the symbol on each atom.

.. code-block:: rst

    .. changetype::
        :task: none
        :names:
        :symbols:
        :size: large
        :key: symbols
        :columns: 1

        Melting (physical): 12 H2O (solid) -> 12 H2O (liquid)
        Hydrogen and chlorine react (chemical): 3 H2, 3 Cl2 -> 6 HCl

.. changetype::
    :task: none
    :names:
    :symbols:
    :size: large
    :key: symbols
    :columns: 1

    Melting (physical): 12 H2O (solid) -> 12 H2O (liquid)
    Hydrogen and chlorine react (chemical): 3 H2, 3 Cl2 -> 6 HCl

----

Example 5: Which one is physical?
------------------------------------------

| ``:find: physical`` turns the question round. ``:changes:`` limits the set to burning reactions and changes of state.

.. code-block:: rst

    .. changetype::
        :task: which
        :find: physical
        :changes: hydrogen-burning, methane-burning, carbon-burning, melting, boiling, dry-ice
        :pairs: 4
        :dynamic:

.. changetype::
    :task: which
    :find: physical
    :changes: hydrogen-burning, methane-burning, carbon-burning, melting, boiling, dry-ice
    :pairs: 4
    :dynamic:

----

changeevidence
=================

Syntax
-------------------

.. code-block:: rst

    .. changeevidence::
        :task: icons

The icon set, e.g. for a revision sheet.

.. code-block:: rst

    .. changeevidence::

Four scenario pictures from the built-in scenarios. Students choose the evidence under each picture.

.. code-block:: rst

    .. changeevidence::

        name | evidence, evidence | explanation

Each line of content is one scenario:

.. list-table::
   :widths: 22 78
   :header-rows: 1

   * - Part
     - Description
   * - ``name``
     - What is happening, shown above the picture, e.g. ``Magnesium in acid``.
   * - ``evidence``
     - | The evidence, separated by commas (see below). ``none`` for a physical change
       | with no evidence; a "No evidence" choice is then added.
   * - ``explanation``
     - Optional text shown with the answer.

Evidence and picture settings
--------------------------------

.. list-table::
   :widths: 34 66
   :header-rows: 1

   * - Write
     - Picture
   * - ``bubbles``
     - Bubbles in the liquid (also ``gas``, ``fizzing``).
   * - ``colour: blue -> pale green``
     - A Before and an After vessel with the two colours (also ``color``).
   * - ``precipitate: yellow``
     - A cloudy liquid with solid settling at the bottom. The default colour is white.
   * - ``light``
     - A bright burst above the vessel (also ``flame``, ``glow``).
   * - ``sound``
     - "POP!" beside the mouth (also ``pop``, ``bang``).
   * - | ``hotter`` or ``warmer``
       | ``colder`` or ``cooler``
     - A thermometer going up (red) or down (blue). The answer is "Temperature change".
   * - ``smell``
     - Wavy smell lines above the vessel (also ``odour``).
   * - ``liquid: pale blue``
     - The colour of the liquid (not evidence). ``liquid: none`` for an empty tube.
   * - ``vessel: beaker``
     - ``tube`` (default), ``beaker`` or ``dish`` (not evidence).

| **Colours**: clear, pale blue, blue, dark blue, pale green, green, dark green, pale yellow, yellow, yellow-brown, orange, orange-brown, red, pink, purple, brown, blue-black, black, white, milky, grey, silver, or a code such as ``#ff8800``.

Built-in scenarios
--------------------

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Name for ``:choose-from:``
     - Scenario
   * - ``magnesium-acid``
     - Magnesium ribbon in hydrochloric acid: bubbles, gets hotter
   * - ``bicarb-vinegar``
     - Bicarb soda added to vinegar: bubbles, gets colder
   * - ``magnesium-burning``
     - Magnesium ribbon burning: light, gets hotter
   * - ``silver-nitrate``
     - Silver nitrate added to salt water: white precipitate
   * - ``lead-iodide``
     - Lead nitrate added to potassium iodide: yellow precipitate
   * - ``copper-hydroxide``
     - Sodium hydroxide added to copper sulfate: blue precipitate
   * - ``iron-copper-sulfate``
     - Iron nail in copper sulfate: blue to pale green
   * - ``hydrogen-pop``
     - Lit splint at a tube of hydrogen: sound
   * - ``rotten-egg``
     - An egg going rotten: smell
   * - ``yeast-peroxide``
     - Yeast added to hydrogen peroxide: bubbles, gets hotter
   * - ``starch-iodine``
     - Iodine on starch: yellow-brown to blue-black
   * - ``burning-sugar``
     - Sugar heated strongly: white to black, smell
   * - ``glow-stick``
     - A glow stick being snapped: light
   * - ``indicator-acid``
     - Acid added to universal indicator: green to red
   * - ``hand-warmer``
     - A chemical hand warmer: gets hotter
   * - ``ice-melting``
     - Ice melting: no evidence (physical change)
   * - ``salt-dissolving``
     - Salt dissolving: no evidence (physical change)

The two physical changes are only used with ``:none-option:``.

Options for the changeevidence directive
-------------------------------------------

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
     - Title shown above the pictures or icons.
   * - ``:task:``
     - ``name`` or ``icons``
     - ``name``
     - | ``name``: scenario pictures; students choose the evidence.
       | ``icons``: the icon set with a short description of each.
   * - ``:icons:``
     - list
     - all seven
     - | For ``:task: icons``, which icons to show, separated by commas,
       | e.g. ``bubbles, colour, precipitate``.
   * - ``:no-descriptions:``
     - flag
     - Off
     - For ``:task: icons``, shows just the icons and their names.
   * - ``:scenarios:``
     - 1 to 12
     - ``4``
     - Number of scenarios in a generated set.
   * - ``:choose-from:``
     - list
     - all
     - Built-in scenarios to choose from, separated by commas.
   * - ``:none-option:``
     - flag
     - Off
     - | Adds a "No evidence" choice, and a physical change to a
       | generated set. Added by itself when a content line has ``none``.
   * - ``:columns:``
     - 1 to 6
     - ``3`` (``4`` for icons)
     - Pictures or icons in each row.
   * - ``:dynamic:``
     - flag
     - Off
     - Adds a "New set" button for a generated set.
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
     - If present, the pictures are not lettered.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button.

| **Check**: A picture is correct when all of its evidence, and nothing else, is chosen. "There is more evidence to find" means the choices are right so far.
| **Show answer**: Chooses the evidence and explains it, e.g. "Evidence: bubbles of gas (fizzing) and a temperature change (it gets hotter)."
| **Print** and **Save PNG**: The icons and pictures print in colour. A scenario sheet saved before answering has an "Evidence:" answer line under each picture.

----

Example 6: Evidence icons for a revision sheet
-------------------------------------------------

.. code-block:: rst

    .. changeevidence::
        :task: icons
        :title: Evidence of a chemical change

.. changeevidence::
    :task: icons
    :title: Evidence of a chemical change

----

Example 7: Name the evidence
------------------------------------------

| With no content, four scenarios are chosen from the built-in ones. ``:none-option:`` adds a physical change and a "No evidence" choice.

.. code-block:: rst

    .. changeevidence::
        :title: What is the evidence?
        :none-option:
        :dynamic:

.. changeevidence::
    :title: What is the evidence?
    :none-option:
    :dynamic:

----

Example 8: Your own scenarios
------------------------------------------

.. code-block:: rst

    .. changeevidence::

        Magnesium in hydrochloric acid | bubbles, hotter | Hydrogen gas is made and the tube gets warm.
        Copper sulfate and sodium hydroxide | precipitate: blue, liquid: pale blue
        Iron nail in copper sulfate | colour: blue -> pale green
        Bicarb soda and vinegar | fizzing, colder, vessel: beaker
        Hydrogen and a lit splint | pop, liquid: none
        Ice melting | none, vessel: beaker | Melting is a physical change.

.. changeevidence::

    Magnesium in hydrochloric acid | bubbles, hotter | Hydrogen gas is made and the tube gets warm.
    Copper sulfate and sodium hydroxide | precipitate: blue, liquid: pale blue
    Iron nail in copper sulfate | colour: blue -> pale green
    Bicarb soda and vinegar | fizzing, colder, vessel: beaker
    Hydrogen and a lit splint | pop, liquid: none
    Ice melting | none, vessel: beaker | Melting is a physical change.

----

Example 9: Questions after the diagrams
------------------------------------------

| Inside an :doc:`activitygroup <activitygroup>`, the questions unlock when all the pairs are correct.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. changetype::
            :changes: melting, dissolving, hydrogen-burning, ammonia
            :pairs: 4

        .. multichoice::

            What happens to the atoms in a chemical change?

            [x] They regroup to make new molecules | Correct.
            [ ] They are destroyed | Incorrect. Atoms are not made or destroyed.
            [ ] They stay in the same molecules | Incorrect. That is a physical change.

.. activitygroup::
    :reveal: check

    .. changetype::
        :changes: melting, dissolving, hydrogen-burning, ammonia
        :pairs: 4

    .. multichoice::

        What happens to the atoms in a chemical change?

        [x] They regroup to make new molecules | Correct.
        [ ] They are destroyed | Incorrect. Atoms are not made or destroyed.
        [ ] They stay in the same molecules | Incorrect. That is a physical change.
