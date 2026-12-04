================================================
Conservation of mass
================================================

The ``massconservation`` directive is one of the four directives in the chemchange extension (see the table below). Each reaction is drawn on a balance, before and after, in an open or a sealed container:

.. list-table::
   :widths: 30 20 50
   :header-rows: 1

   * - What happens
     - The mass
     - Why
   * - A gas is made in an open container
     - goes down
     - The gas escapes into the air, so its atoms leave the balance.
   * - A gas is made in a sealed flask (or a flask with a balloon)
     - stays the same
     - The gas is trapped, so no atoms get out.
   * - Oxygen joins on in an open container (burning a metal)
     - goes up
     - Oxygen atoms from the air join on, so more atoms are on the balance.
   * - No gas is made or used (a precipitate, dissolving, melting)
     - stays the same
     - No atoms get in or out.

| Students choose the reason for each reading, or predict the reading first and then see the balance. The reasons include two common wrong ideas ("Atoms were destroyed", "New atoms were made"), so a student who thinks mass is lost in a reaction is picked up straight away.
| **Particle diagrams**: When a reason is correct (or the answer is shown), particle diagrams show the atoms on the balance before and after. For an open container there is also an "In the air" box, so the atoms that escaped (or that joined on) can still be counted. A table counts each kind of atom, e.g. "On the balance: 18 atoms before and 12 after. Counting the air too: 18 before and 18 after."

| A set with no content mixes the reactions so that "open means lighter" does not work: the same gas reaction in an open beaker and a sealed flask (side by side), a precipitation in an open beaker (no change), and a metal burning in the open (the mass goes up).

Pictures and readings are made from a "seed", so the same page always shows the same set. With ``:dynamic:`` a "New set" button chooses different reactions and readings.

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
     - :doc:`reactiontype <reactiontype>`
     - Types of reactions: combination, decomposition, combustion and precipitation, with word equations.
   * - ``massconservation``
     - this page
     - Conservation of mass: reactions on a balance in open and sealed containers.

| All four directives come from one extension, ``chemchange``, in ``_ext\chemchange``. Adding ``"chemchange.chemchange"`` to ``extensions`` in ``conf.py`` makes all four available. They share ``chemchange.css`` and ``chemchange-common.js``, and each directive has its own JavaScript file (``changetype.js``, ``changeevidence.js``, ``reactiontype.js`` and ``massconservation.js``).
| The atoms and particles are drawn by the shared :ref:`atomcore <atomcore-note>` extension (in ``_ext\atomcore``), which :doc:`particles <particles>` also uses. ``chemchange`` loads it itself, so it is not added to ``conf.py``, but the ``atomcore`` folder must be in the project's ``_ext`` folder. ``sync_ext.py`` copies it automatically.
| There is no ``chemchange`` directive: a page uses ``.. changetype::``, ``.. changeevidence::``, ``.. reactiontype::`` or ``.. massconservation::``.


----

Syntax
-------------------

.. code-block:: rst

    .. massconservation::

Four reactions chosen from the built-in reactions, as described above.

.. code-block:: rst

    .. massconservation::

        name: reaction | container, mass: 152.40, change: 0.88 | explanation

Each line of content is one reaction:

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Part
     - Description
   * - ``name:``
     - Optional description, e.g. ``Marble chips in acid:``. Without it the built-in name is used.
   * - ``reaction``
     - One of the built-in reactions below, e.g. ``marble-acid``.
   * - ``container``
     - | ``open`` (default), ``sealed`` (a flask with a stopper) or ``balloon`` (a flask with a
       | balloon that fills with the gas). Also ``closed``, ``beaker`` and ``flask``.
   * - ``mass: 152.40``
     - Optional reading before the reaction, in grams. Without it a sensible reading is chosen.
   * - ``change: 0.88``
     - | Optional change in mass, in grams, used when the container is open and a gas
       | escapes or joins on. It is ignored for a reaction that makes no gas.
   * - ``explanation``
     - Optional text added to the explanation when the answer is shown.

| **Warnings**: When the page is built, a warning is given for an unknown reaction or container, a balloon on a reaction that makes no gas, or a change bigger than the mass.

Built-in reactions
-------------------

.. list-table::
   :widths: 26 30 44
   :header-rows: 1

   * - Name
     - Reaction
     - In an open container
   * - ``marble-acid``
     - Marble chips in hydrochloric acid
     - Carbon dioxide escapes: the mass goes down.
   * - ``magnesium-acid``
     - Magnesium ribbon in hydrochloric acid
     - Hydrogen escapes: the mass goes down (only a little, as hydrogen is very light).
   * - ``peroxide``
     - Hydrogen peroxide breaking down with a catalyst
     - Oxygen escapes: the mass goes down.
   * - ``silver-chloride``
     - Silver nitrate solution added to salt water
     - A white precipitate forms, no gas: the mass stays the same.
   * - ``lead-iodide``
     - Lead nitrate solution added to potassium iodide solution
     - A yellow precipitate forms, no gas: the mass stays the same.
   * - ``magnesium-burning``
     - Magnesium ribbon burning in a crucible
     - Oxygen joins on: the mass goes up.
   * - ``steel-wool``
     - Steel wool burning on a heatproof mat
     - Oxygen joins on: the mass goes up.
   * - ``salt-dissolving``
     - Salt dissolving in water (physical change)
     - The mass stays the same.
   * - ``ice-melting``
     - Ice melting (physical change)
     - The mass stays the same.

| In a sealed flask every reaction keeps the same mass. For the burning reactions the oxygen comes from the air already inside the flask.
| ``gas-out``, ``gas-in`` or ``no-gas`` in ``:reactions:`` adds all the reactions of that kind.
| **The pictures**: In an open beaker the second reactant is in a small beaker or on a watch glass beside it. In a sealed flask it is in a small tube standing inside the flask, which is tipped over to start the reaction.

Options for the massconservation directive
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
     - Title shown above the reactions.
   * - ``:task:``
     - | ``explain``, ``predict``
       | or ``none``
     - ``explain``
     - | ``explain``: both readings are shown; choose why the mass changed or stayed the same.
       | ``predict``: the reading after is hidden; choose what happens to the mass and why,
       | then Check shows the balance.
       | ``none``: just the pictures (with "Show the atoms" for the particle diagrams).
   * - ``:particles:``
     - | ``answer``, ``always``
       | or ``none``
     - ``answer``
     - | When the particle diagrams and atom count are shown: once the reason is correct
       | (or the answer is shown), all the time, or never.
   * - ``:no-tally:``
     - flag
     - Off
     - Leaves out the table that counts the atoms.
   * - ``:reactions:``
     - list
     - all
     - Built-in reactions (or kinds) to choose from, separated by commas.
   * - ``:containers:``
     - list
     - ``open, sealed``
     - | Containers a generated set can use, e.g. ``open, balloon``. ``balloon`` is only used
       | for reactions that make a gas.
   * - ``:count:``
     - 1 to 8
     - ``4``
     - Number of reactions in a generated set.
   * - ``:columns:``
     - 1 to 4
     - ``2``
     - Reactions in each row.
   * - ``:no-equation:``
     - flag
     - Off
     - Hides the word equation under each name.
   * - ``:no-misconceptions:``
     - flag
     - Off
     - Leaves out the two wrong reasons ("Atoms were destroyed", "New atoms were made").
   * - ``:toggle:``
     - flag
     - Off
     - | Adds a "Seal it" / "Open it" button to each reaction, to run the same reaction
       | in the other container.
   * - ``:explain:``
     - string
     - None
     - | Adds a written explanation box below the reactions, with this prompt. With no text the
       | prompt is "Explain the readings on the balances using the word atoms."
   * - ``:keywords:``
     - list
     - ``atoms``
     - Words the written explanation must use (when the prompt mentions atoms).
   * - ``:symbols:``
     - flag
     - Off
     - Writes the symbol on each atom.
   * - ``:key:``
     - ``names``, ``symbols`` or ``none``
     - ``names``
     - What the key shows next to each colour.
   * - ``:size:``
     - | ``small``, ``medium``, ``large``,
       | ``x-large`` or 6 to 24
     - ``large``
     - Size of the atoms in the particle diagrams.
   * - ``:dynamic:``
     - flag
     - Off
     - | Adds a "New set" button that chooses different reactions.
       | With content the button is "Redraw" (new readings where none are given).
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

| **Check**: Marks the reason for each reaction. A wrong reason gets a hint, e.g. "A gas was made, but could it get out of the sealed flask?" or "Atoms are never made or destroyed in a reaction."
| **Predict**: Check shows the reading on the balance for each reaction with a prediction (the reading counts up or down to the new value) and locks the prediction. The reason can be changed until it is right. The feedback gives the score for the predictions separately, e.g. "Your predictions: 3 out of 4 right."
| **Show answer**: Fills in the answers, shows the particle diagrams and explains each reading, e.g. "The mass went down by 0.88 g. Carbon dioxide gas was made and escaped from the open beaker into the air ..."
| **Print** and **Save PNG**: Print or save the reactions with the choices as a tick list. Print before answering for a worksheet, or after "Show answer" for the answer sheet with the particle diagrams.
| **Questions**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions that unlock when it is correct.

----

Example 1: A mixed set
------------------------------------------

| With no content, four reactions are chosen: a gas reaction open and sealed, a precipitation and a metal burning.

.. code-block:: rst

    .. massconservation::
        :title: Why did the mass change?
        :dynamic:

.. massconservation::
    :title: Why did the mass change?
    :dynamic:

----

Example 2: Open beaker or sealed flask
------------------------------------------

| The same reaction in both containers, side by side. ``:particles: always`` shows the atom count from the start, so the atoms that escaped can be seen in the air.

.. code-block:: rst

    .. massconservation::
        :particles: always

        Marble chips in acid: marble-acid | open, mass: 152.40, change: 0.88
        Marble chips in acid: marble-acid | sealed, mass: 168.25

.. massconservation::
    :particles: always

    Marble chips in acid: marble-acid | open, mass: 152.40, change: 0.88
    Marble chips in acid: marble-acid | sealed, mass: 168.25

----

Example 3: Predict, then see the balance
------------------------------------------

| ``:task: predict`` hides the reading after the reaction. Students choose what happens to the mass and why, then Check shows the balance.

.. code-block:: rst

    .. massconservation::
        :task: predict
        :containers: open, balloon
        :dynamic:

.. massconservation::
    :task: predict
    :containers: open, balloon
    :dynamic:

----

Example 4: When "open" does not mean lighter
---------------------------------------------

| A precipitation and a metal burning are both in open containers, but one keeps the same mass and one gets heavier.

.. code-block:: rst

    .. massconservation::
        :task: predict

        lead-iodide | open
        magnesium-burning | open
        steel-wool | open
        peroxide | open

.. massconservation::
    :task: predict

    lead-iodide | open
    magnesium-burning | open
    steel-wool | open
    peroxide | open

----

Example 5: A demonstration with Seal it / Open it
---------------------------------------------------

| ``:task: none`` with ``:toggle:``: the teacher switches each reaction between an open and a sealed container. ``:symbols:`` writes the symbols on the atoms.

.. code-block:: rst

    .. massconservation::
        :task: none
        :toggle:
        :particles: always
        :symbols:
        :columns: 1

        magnesium-burning | open

.. massconservation::
    :task: none
    :toggle:
    :particles: always
    :symbols:
    :columns: 1

    magnesium-burning | open

----

Example 6: A written explanation
------------------------------------------

| ``:explain:`` adds a box for a written explanation that must use the word "atoms".

.. code-block:: rst

    .. massconservation::
        :explain: Explain why the mass went down in the open beaker but not in the sealed flask. Use the word atoms.

        peroxide | open
        peroxide | sealed

.. massconservation::
    :explain: Explain why the mass went down in the open beaker but not in the sealed flask. Use the word atoms.

    peroxide | open
    peroxide | sealed

----

Example 7: Questions after the reactions
------------------------------------------

| Inside an :doc:`activitygroup <activitygroup>`, the question unlocks when all the reasons are correct.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. massconservation::
            :count: 2
            :reactions: marble-acid

        .. multichoice::

            Why did the mass decrease in the open beaker?

            [ ] Atoms were destroyed in the reaction | Incorrect. Atoms are never destroyed in a reaction.
            [x] Carbon dioxide gas escaped into the air | Correct. The atoms are still there, but they are no longer on the balance.
            [ ] Gases have no mass | Incorrect. Gases are made of atoms, so they have mass.

.. activitygroup::
    :reveal: check

    .. massconservation::
        :count: 2
        :reactions: marble-acid

    .. multichoice::

        Why did the mass decrease in the open beaker?

        [ ] Atoms were destroyed in the reaction | Incorrect. Atoms are never destroyed in a reaction.
        [x] Carbon dioxide gas escaped into the air | Correct. The atoms are still there, but they are no longer on the balance.
        [ ] Gases have no mass | Incorrect. Gases are made of atoms, so they have mass.
