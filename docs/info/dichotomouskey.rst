================================================
Dichotomous key
================================================

The dichotomouskey directive turns a dichotomous (identification) key into an activity. Each step of the key has two branches, and following the branches that fit a specimen leads to its name. Specimens with observations can be added, so the identifications can be checked.

``:mode:`` sets how the key is shown:

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Mode
     - What students do
   * - ``step``
     - Answer one question at a time with two big buttons. The path so far is shown as chips; clicking a chip goes back to that step. (The default.)
   * - ``tree``
     - See the whole key as a branching diagram and click the branches under the highlighted box to follow it. The path taken is coloured.
   * - ``numbered``
     - Use the classic printed key (1a / 1b … go to 2) and choose each specimen's name from a list.
   * - ``complete``
     - The tree has blank boxes. Drag the questions and names into the boxes (or tap a card, then tap a box) to finish the key.

Syntax
-------------------

.. code-block:: rst

    .. dichotomouskey:: Identify the rock
        :mode: step

        1. Does the rock fizz when dilute acid is dropped on it?
           Yes: 2
           No: 3
        2. Can sugary crystals be seen?
           Yes: Marble (metamorphic rock)
           No: Limestone (sedimentary rock)
        3. Does the rock have gas holes (bubbles)?
           Yes: Pumice (igneous rock)
           No: 4

        specimen: Specimen A
           answer: Limestone
           Acid test: Fizzes
           Crystals: None seen

The title can be written after ``::`` (or with ``:title:``).

The key
-------------------

.. list-table::
   :widths: 26 74
   :header-rows: 1

   * - Part
     - How it is written
   * - Step
     - | A number, a full stop and the question, e.g. ``1. Does it have legs?``
       | The question can go on the next line instead. The first step written is
       | where the key starts (or set ``:start:``).
   * - Branches
     - | Two lines under each step, indented: ``label: target``. ``->`` or ``→``
       | can be used instead of the colon, e.g. ``Has six legs → Insect``.
   * - Target
     - | Another step number (``Yes: 4``) or a name (``Yes: Pumice``).
       | A note can follow the name in brackets or after ``|``, e.g.
       | ``Marble (metamorphic rock)``. The note is shown with the name.
   * - Couplet keys
     - | When the labels are not Yes and No they are shown as the choices,
       | e.g. ``Six legs: Insect`` and ``More than six legs: 3``. The question
       | line can then be left empty (just ``2.``); the tree shows the step
       | number in a circle and the labels on the branches.
   * - Specimen
     - | ``specimen: Name`` (not indented), then indented lines under it:
       | ``answer: Gneiss`` (the right name, needed for Check),
       | ``image: path/to/picture.jpg`` (optional; the path is from the page's
       | folder, or from the docs folder if it starts with ``/``), and any number of
       | observations written ``label: value``, e.g. ``Acid test: No fizz``.
       | Each specimen is identified on its own tab (``step`` and ``tree``),
       | or in its own row (``numbered``).

The key is checked when the page is built. A warning is given for a step without two branches, a branch to a step that is not in the key, a step that cannot be reached, a loop, or a specimen answer that is not a name in the key.

Options for the dichotomouskey directive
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
     - Title shown above the key (or write it after ``::``).
   * - ``:mode:``
     - | ``step``, ``tree``,
       | ``numbered`` or
       | ``complete``
     - ``step``
     - How the key is shown (see the table above).
   * - ``:layout:``
     - ``down`` or ``across``
     - ``down``
     - | ``tree`` and ``complete``: the tree grows down the page, or across it
       | from left to right (better for deep keys with many steps).
   * - ``:images:``
     - path with ``{name}``
     - None
     - | A picture for each name, e.g. ``:images: rocks/{name}.jpg``
       | (spaces in the name become underscores). Shown with the result and
       | in the tree.
   * - ``:blank:``
     - | ``questions``,
       | ``results`` or ``both``
     - ``both``
     - ``complete``: which boxes are left blank.
   * - ``:distractors:``
     - | cards separated
       | by ``;``
     - None
     - | ``complete``: extra cards that do not belong in the key, e.g.
       | ``Is it big?; Is it a nice colour?``
   * - ``:start:``
     - step number
     - first step
     - The step the key starts at.
   * - ``:no-solution:``
     - flag
     - Off
     - If present, hides the "Show answer" button.
   * - ``:no-print:``
     - flag
     - Off
     - If present, hides the "Print" button.
   * - ``:no-png:``
     - flag
     - Off
     - If present, hides the "Save PNG" button (``tree`` and ``complete``).


| **Back a step / chips**: Go back and change an answer. In ``tree`` mode a box on the coloured path can be clicked to go back to it.
| **Check**: Marks each specimen's identification right or wrong and gives a score (``complete``: marks each box). Shown only when specimens have answers, or for ``complete``.
| **Show answer**: Walks each specimen to its answer (``complete``: fills every box). Answers are then locked until "Start again".
| **Print**: Prints the key on its own: the numbered key (``step`` and ``numbered``) or the tree (``tree`` and ``complete``, with the unused cards listed), and a table of the specimens with a line for each name. Print before answering for a worksheet, or after "Show answer" for the answer sheet.
| **Save PNG**: Saves the tree as a picture (PNG file) for a Word document, PowerPoint or test.
| **Questions about the key**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions, which can stay locked until the key is done.


----

Example 1: Identifying rocks, one question at a time
--------------------------------------------------------

| Four specimens, each on its own tab. A dot on a tab shows that the specimen has been identified; Check adds ✓ or ✗.

.. code-block:: rst

    .. dichotomouskey:: Identify the rocks

        1. Does the rock fizz when dilute acid is dropped on it?
           Yes: 2
           No: 3
        2. Can sugary crystals be seen?
           Yes: Marble (metamorphic rock)
           No: Limestone (sedimentary rock)
        3. Does the rock have gas holes (bubbles)?
           Yes: Pumice (igneous rock, extrusive)
           No: 4
        4. Can grains of sand be seen?
           Yes: Sandstone (sedimentary rock)
           No: 5
        5. Are the crystals arranged in bands?
           Yes: Gneiss (metamorphic rock)
           No: Granite (igneous rock, intrusive)

        specimen: Specimen A
           answer: Limestone
           Acid test: Fizzes
           Crystals: None seen
           Fossils: Small shells
        specimen: Specimen B
           answer: Gneiss
           Acid test: No fizz
           Gas holes: None
           Sand grains: None seen
           Crystals: Light and dark bands
        specimen: Specimen C
           answer: Pumice
           Acid test: No fizz
           Gas holes: Many
           In water: Floats
        specimen: Specimen D
           answer: Granite
           Acid test: No fizz
           Gas holes: None
           Sand grains: None seen
           Crystals: Large, pink, white and black, not in bands

.. dichotomouskey:: Identify the rocks

    1. Does the rock fizz when dilute acid is dropped on it?
       Yes: 2
       No: 3
    2. Can sugary crystals be seen?
       Yes: Marble (metamorphic rock)
       No: Limestone (sedimentary rock)
    3. Does the rock have gas holes (bubbles)?
       Yes: Pumice (igneous rock, extrusive)
       No: 4
    4. Can grains of sand be seen?
       Yes: Sandstone (sedimentary rock)
       No: 5
    5. Are the crystals arranged in bands?
       Yes: Gneiss (metamorphic rock)
       No: Granite (igneous rock, intrusive)

    specimen: Specimen A
       answer: Limestone
       Acid test: Fizzes
       Crystals: None seen
       Fossils: Small shells
    specimen: Specimen B
       answer: Gneiss
       Acid test: No fizz
       Gas holes: None
       Sand grains: None seen
       Crystals: Light and dark bands
    specimen: Specimen C
       answer: Pumice
       Acid test: No fizz
       Gas holes: Many
       In water: Floats
    specimen: Specimen D
       answer: Granite
       Acid test: No fizz
       Gas holes: None
       Sand grains: None seen
       Crystals: Large, pink, white and black, not in bands

----

Example 2: The same key as a tree
------------------------------------------

| ``:mode: tree`` draws the whole key. Click Yes or No under the highlighted box; the path taken is coloured.

.. code-block:: rst

    .. dichotomouskey:: Identify the rock
        :mode: tree

        1. Does the rock fizz when dilute acid is dropped on it?
           ...

        specimen: Specimen B
           answer: Gneiss
           ...

.. dichotomouskey:: Identify the rock
    :mode: tree

    1. Does the rock fizz when dilute acid is dropped on it?
       Yes: 2
       No: 3
    2. Can sugary crystals be seen?
       Yes: Marble (metamorphic rock)
       No: Limestone (sedimentary rock)
    3. Does the rock have gas holes (bubbles)?
       Yes: Pumice (igneous rock, extrusive)
       No: 4
    4. Can grains of sand be seen?
       Yes: Sandstone (sedimentary rock)
       No: 5
    5. Are the crystals arranged in bands?
       Yes: Gneiss (metamorphic rock)
       No: Granite (igneous rock, intrusive)

    specimen: Specimen B
       answer: Gneiss
       Acid test: No fizz
       Gas holes: None
       Sand grains: None seen
       Crystals: Light and dark bands

----

Example 3: A numbered key
------------------------------------------

| ``:mode: numbered`` shows the key as it is usually printed. Each specimen's name is chosen from a list.

.. code-block:: rst

    .. dichotomouskey:: Rock identification key
        :mode: numbered

        (the same steps and specimens as Example 1)

.. dichotomouskey:: Rock identification key
    :mode: numbered

    1. Does the rock fizz when dilute acid is dropped on it?
       Yes: 2
       No: 3
    2. Can sugary crystals be seen?
       Yes: Marble (metamorphic rock)
       No: Limestone (sedimentary rock)
    3. Does the rock have gas holes (bubbles)?
       Yes: Pumice (igneous rock, extrusive)
       No: 4
    4. Can grains of sand be seen?
       Yes: Sandstone (sedimentary rock)
       No: 5
    5. Are the crystals arranged in bands?
       Yes: Gneiss (metamorphic rock)
       No: Granite (igneous rock, intrusive)

    specimen: Specimen A
       answer: Limestone
       Acid test: Fizzes
       Crystals: None seen
       Fossils: Small shells
    specimen: Specimen C
       answer: Pumice
       Acid test: No fizz
       Gas holes: Many
       In water: Floats

----

Example 4: A couplet key
------------------------------------------

| When the branches are not Yes and No, the labels are the choices and the question line can be left empty. ``:layout: across`` grows the tree from left to right.

.. code-block:: rst

    .. dichotomouskey:: Small animals in the leaf litter
        :mode: tree
        :layout: across

        1.
           Has legs: 2
           No legs: 4
        2.
           Six legs: Insect
           More than six legs: 3
        3.
           Eight legs: Spider (arachnid)
           More than eight legs: 5
        4.
           Has a shell: Snail (mollusc)
           No shell: Earthworm (annelid)
        5.
           One pair of legs on each body segment: Centipede
           Two pairs of legs on each body segment: Millipede

        specimen: Animal 1
           answer: Centipede
           Legs: About 30
           Legs on each segment: One pair

.. dichotomouskey:: Small animals in the leaf litter
    :mode: tree
    :layout: across

    1.
       Has legs: 2
       No legs: 4
    2.
       Six legs: Insect
       More than six legs: 3
    3.
       Eight legs: Spider (arachnid)
       More than eight legs: 5
    4.
       Has a shell: Snail (mollusc)
       No shell: Earthworm (annelid)
    5.
       One pair of legs on each body segment: Centipede
       Two pairs of legs on each body segment: Millipede

    specimen: Animal 1
       answer: Centipede
       Legs: About 30
       Legs on each segment: One pair

| The same key in ``step`` mode shows the two labels as buttons:

.. dichotomouskey:: Small animals in the leaf litter

    1.
       Has legs: 2
       No legs: 4
    2.
       Six legs: Insect
       More than six legs: 3
    3.
       Eight legs: Spider (arachnid)
       More than eight legs: 5
    4.
       Has a shell: Snail (mollusc)
       No shell: Earthworm (annelid)
    5.
       One pair of legs on each body segment: Centipede
       Two pairs of legs on each body segment: Millipede

----

Example 5: Complete the key
------------------------------------------

| ``:mode: complete`` blanks the questions and names. ``:distractors:`` adds cards that do not belong: questions that cannot be answered by observation.

.. code-block:: rst

    .. dichotomouskey:: Complete the key to the cells
        :mode: complete
        :distractors: Is it big?; Is it a nice colour?

        1. Does it have a nucleus?
           Yes: 2
           No: Bacterium
        2. Does it have a cell wall?
           Yes: 3
           No: 4
        3. Does it have chloroplasts?
           Yes: Palisade cell
           No: 5
        4. Is it unicellular?
           Yes: Amoeba
           No: Nerve cell
        5. Is it unicellular?
           Yes: Yeast cell
           No: Root hair cell

.. dichotomouskey:: Complete the key to the cells
    :mode: complete
    :distractors: Is it big?; Is it a nice colour?

    1. Does it have a nucleus?
       Yes: 2
       No: Bacterium
    2. Does it have a cell wall?
       Yes: 3
       No: 4
    3. Does it have chloroplasts?
       Yes: Palisade cell
       No: 5
    4. Is it unicellular?
       Yes: Amoeba
       No: Nerve cell
    5. Is it unicellular?
       Yes: Yeast cell
       No: Root hair cell

| ``:blank: questions`` leaves the names in, so only the questions are placed:

.. code-block:: rst

    .. dichotomouskey:: Which question goes where?
        :mode: complete
        :blank: questions

        (the same steps)

.. dichotomouskey:: Which question goes where?
    :mode: complete
    :blank: questions

    1. Does it have a nucleus?
       Yes: 2
       No: Bacterium
    2. Does it have a cell wall?
       Yes: 3
       No: 4
    3. Does it have chloroplasts?
       Yes: Palisade cell
       No: 5
    4. Is it unicellular?
       Yes: Amoeba
       No: Nerve cell
    5. Is it unicellular?
       Yes: Yeast cell
       No: Root hair cell

----

Example 6: A key to explore
------------------------------------------

| With no specimens there is nothing to check: students walk through the key and see where it leads.

.. code-block:: rst

    .. dichotomouskey:: Which kind of rock?

        1. Did it form from melted rock (magma or lava)?
           Yes: 2
           No: 3
        2. Did it cool above the ground?
           Yes: Extrusive igneous rock (small crystals or gas holes)
           No: Intrusive igneous rock (large crystals)
        3. Was it changed by heat and pressure?
           Yes: Metamorphic rock
           No: Sedimentary rock (layers of sediment, compacted and cemented)

.. dichotomouskey:: Which kind of rock?

    1. Did it form from melted rock (magma or lava)?
       Yes: 2
       No: 3
    2. Did it cool above the ground?
       Yes: Extrusive igneous rock (small crystals or gas holes)
       No: Intrusive igneous rock (large crystals)
    3. Was it changed by heat and pressure?
       Yes: Metamorphic rock
       No: Sedimentary rock (layers of sediment, compacted and cemented)

----

Example 7: Identifying rocks from pictures
------------------------------------------------

| Each specimen has a picture (``image:``), so most of the observations are made by looking at it. Only what cannot be seen, such as the acid test, is written in. Pressing Print gives the numbered key and a table of the specimens with their pictures and an answer line for each.

.. code-block:: rst

    .. dichotomouskey:: Identify the rocks from their pictures

        1. Does the rock fizz when dilute acid is dropped on it?
           Yes: 2
           No: 3
        2. Can sugary crystals be seen?
           Yes: Marble (metamorphic rock)
           No: Limestone (sedimentary rock)
        3. Does the rock have gas holes (bubbles)?
           Yes: Pumice (igneous rock, extrusive)
           No: 4
        4. Can grains of sand be seen?
           Yes: Sandstone (sedimentary rock)
           No: 5
        5. Are the crystals arranged in bands?
           Yes: Gneiss (metamorphic rock)
           No: Granite (igneous rock, intrusive)

        specimen: Specimen A
           answer: Limestone
           image: images/rocks/specimens/specimen_a.jpg
           Acid test: Fizzes
        specimen: Specimen B
           answer: Gneiss
           image: images/rocks/specimens/specimen_b.jpg
           Acid test: No fizz
        specimen: Specimen C
           answer: Pumice
           image: images/rocks/specimens/specimen_c.jpg
           Acid test: No fizz
           In water: Floats
        specimen: Specimen D
           answer: Granite
           image: images/rocks/specimens/specimen_d.jpg
           Acid test: No fizz
        specimen: Specimen E
           answer: Sandstone
           image: images/rocks/specimens/specimen_e.jpg
           Acid test: No fizz
           Feel: Rough and gritty
        specimen: Specimen F
           answer: Marble
           image: images/rocks/specimens/specimen_f.jpg
           Acid test: Fizzes


.. dichotomouskey:: Identify the rocks from their pictures

    1. Does the rock fizz when dilute acid is dropped on it?
       Yes: 2
       No: 3
    2. Can sugary crystals be seen?
       Yes: Marble (metamorphic rock)
       No: Limestone (sedimentary rock)
    3. Does the rock have gas holes (bubbles)?
       Yes: Pumice (igneous rock, extrusive)
       No: 4
    4. Can grains of sand be seen?
       Yes: Sandstone (sedimentary rock)
       No: 5
    5. Are the crystals arranged in bands?
       Yes: Gneiss (metamorphic rock)
       No: Granite (igneous rock, intrusive)

    specimen: Specimen A
       answer: Limestone
       image: images/rocks/specimens/specimen_a.jpg
       Acid test: Fizzes
    specimen: Specimen B
       answer: Gneiss
       image: images/rocks/specimens/specimen_b.jpg
       Acid test: No fizz
    specimen: Specimen C
       answer: Pumice
       image: images/rocks/specimens/specimen_c.jpg
       Acid test: No fizz
       In water: Floats
    specimen: Specimen D
       answer: Granite
       image: images/rocks/specimens/specimen_d.jpg
       Acid test: No fizz
    specimen: Specimen E
       answer: Sandstone
       image: images/rocks/specimens/specimen_e.jpg
       Acid test: No fizz
       Feel: Rough and gritty
    specimen: Specimen F
       answer: Marble
       image: images/rocks/specimens/specimen_f.jpg
       Acid test: Fizzes


| The pictures are drawings of the main features of each rock (crystals, bands, holes, grains, fossils), not photographs. Photographs of real specimens can be used in the same way.

----

Example 8: A picture for each name
------------------------------------------

| ``:images:`` gives every name a picture, shown in the tree and with the result. ``{name}`` is replaced by the name, so ``images/rocks/{name}.jpg`` finds ``images/rocks/Gneiss.jpg``. Here there are no specimens: the key is a reference to explore.

.. code-block:: rst

    .. dichotomouskey:: What each rock looks like
        :mode: tree
        :images: images/rocks/{name}.jpg

        1. Does the rock fizz when dilute acid is dropped on it?
           Yes: 2
           No: 3
        2. Can sugary crystals be seen?
           Yes: Marble (metamorphic rock)
           No: Limestone (sedimentary rock)
        3. Does the rock have gas holes (bubbles)?
           Yes: Pumice (igneous rock, extrusive)
           No: 4
        4. Can grains of sand be seen?
           Yes: Sandstone (sedimentary rock)
           No: 5
        5. Are the crystals arranged in bands?
           Yes: Gneiss (metamorphic rock)
           No: Granite (igneous rock, intrusive)


.. dichotomouskey:: What each rock looks like
    :mode: tree
    :images: images/rocks/{name}.jpg

    1. Does the rock fizz when dilute acid is dropped on it?
       Yes: 2
       No: 3
    2. Can sugary crystals be seen?
       Yes: Marble (metamorphic rock)
       No: Limestone (sedimentary rock)
    3. Does the rock have gas holes (bubbles)?
       Yes: Pumice (igneous rock, extrusive)
       No: 4
    4. Can grains of sand be seen?
       Yes: Sandstone (sedimentary rock)
       No: 5
    5. Are the crystals arranged in bands?
       Yes: Gneiss (metamorphic rock)
       No: Granite (igneous rock, intrusive)


.. note::

   Avoid using ``:images:`` together with specimen pictures in a task that is checked: students could find the answer by matching the pictures instead of using the key.

----

Example 9: A printable worksheet with pictures
------------------------------------------------

| ``:mode: numbered`` with the same specimens. On screen each specimen's name is chosen from a list. Print before answering for a worksheet, or after Show answer for the answer sheet.

.. code-block:: rst

    .. dichotomouskey:: Rock identification worksheet
        :mode: numbered

        (the same steps and specimens as Example 7)

.. dichotomouskey:: Rock identification worksheet
    :mode: numbered

    1. Does the rock fizz when dilute acid is dropped on it?
       Yes: 2
       No: 3
    2. Can sugary crystals be seen?
       Yes: Marble (metamorphic rock)
       No: Limestone (sedimentary rock)
    3. Does the rock have gas holes (bubbles)?
       Yes: Pumice (igneous rock, extrusive)
       No: 4
    4. Can grains of sand be seen?
       Yes: Sandstone (sedimentary rock)
       No: 5
    5. Are the crystals arranged in bands?
       Yes: Gneiss (metamorphic rock)
       No: Granite (igneous rock, intrusive)

    specimen: Specimen A
       answer: Limestone
       image: images/rocks/specimens/specimen_a.jpg
       Acid test: Fizzes
    specimen: Specimen B
       answer: Gneiss
       image: images/rocks/specimens/specimen_b.jpg
       Acid test: No fizz
    specimen: Specimen C
       answer: Pumice
       image: images/rocks/specimens/specimen_c.jpg
       Acid test: No fizz
       In water: Floats
    specimen: Specimen D
       answer: Granite
       image: images/rocks/specimens/specimen_d.jpg
       Acid test: No fizz
    specimen: Specimen E
       answer: Sandstone
       image: images/rocks/specimens/specimen_e.jpg
       Acid test: No fizz
       Feel: Rough and gritty
    specimen: Specimen F
       answer: Marble
       image: images/rocks/specimens/specimen_f.jpg
       Acid test: Fizzes
