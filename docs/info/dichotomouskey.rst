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

    .. dichotomouskey:: Identify the igneous rock
        :mode: step

        1. Does the rock have gas holes (bubbles)?
           Yes: 2
           No: 3
        2. Is the rock pale and light enough to float on water?
           Yes: Pumice (extrusive, frothy lava that cooled very quickly)
           No: Scoria (extrusive, dark gassy lava)
        3. Is the rock glassy, with no crystals at all?
           Yes: Obsidian (extrusive, lava that cooled almost instantly)
           No: 4

        specimen: Specimen A
           answer: Basalt
           Gas holes: None
           Crystals: Too small to see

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
       | ``Granite (intrusive, cooled slowly)``. The note is shown with the name.
       | A note must not contain a colon.
   * - Couplet keys
     - | When the labels are not Yes and No they are shown as the choices,
       | e.g. ``Six legs: Insect`` and ``More than six legs: 3``. The question
       | line can then be left empty (just ``2.``); the tree shows the step
       | number in a circle and the labels on the branches.
   * - Specimen
     - | ``specimen: Name`` (not indented), then indented lines under it:
       | ``answer: Basalt`` (the right name, needed for Check),
       | ``image: path/to/picture.jpg`` (optional; the path is from the page's
       | folder, or from the docs folder if it starts with ``/``; or leave it out
       | and use ``:specimen-images:``), and any number of observations written
       | ``label: value``, e.g. ``In water: Floats``.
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
     - | A picture for each name, e.g. ``:images: images/igneous/{name}.webp``
       | (spaces in the name become underscores). Shown with the result and
       | in the tree. A name with no picture is shown without one.
       | A ``*`` in the file name matches anything, so
       | ``images/vertebrates/{name} - *.webp`` finds
       | ``Mammal - Red Kangaroo.webp`` for Mammal.
   * - ``:specimen-images:``
     - path with ``{name}``
     - None
     - | A picture for each specimen from its answer, e.g.
       | ``:specimen-images: images/igneous/specimens/{name}.webp``, for
       | specimens without an ``image:`` line. ``*`` works as for ``:images:``.
       | The pictures are copied into
       | the built site under neutral names, so the picture's address does
       | not give the answer away.
   * - ``:specimens:``
     - names separated by ``,``
     - None
     - | Quick specimens, e.g. ``:specimens: Basalt, Granite, Pumice``: each is
       | a picture from ``:specimen-images:`` with no observations, named
       | Specimen A, B, ... in a mixed-up order (after any ``specimen:`` blocks).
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

Example 1: Igneous rocks, one question at a time
------------------------------------------------------

| Four specimens, each on its own tab. A dot on a tab shows that the specimen has been identified; Check adds ✓ or ✗. The key sorts igneous rocks by **texture** first (gas holes, glassy, crystal size, which shows how quickly the lava or magma cooled) and then by **colour** (light-coloured rocks are rich in silica, dark ones in iron and magnesium).

.. code-block:: rst

    .. dichotomouskey:: Identify the igneous rocks

        1. Does the rock have gas holes (bubbles)?
           Yes: 2
           No: 3
        2. Is the rock pale and light enough to float on water?
           Yes: Pumice (extrusive, frothy lava that cooled very quickly)
           No: Scoria (extrusive, dark gassy lava)
        3. Is the rock glassy, with no crystals at all?
           Yes: Obsidian (extrusive, lava that cooled almost instantly)
           No: 4
        4. Are the crystals large enough to see easily?
           Yes: 5
           No: 6
        5. Is the rock mostly light-coloured (pink, white or pale grey)?
           Yes: Granite (intrusive, cooled slowly underground)
           No: Gabbro (intrusive, cooled slowly underground)
        6. Is the rock mostly light-coloured (pink, white or pale grey)?
           Yes: Rhyolite (extrusive, cooled quickly at the surface)
           No: Basalt (extrusive, cooled quickly at the surface)

        specimen: Specimen A
           answer: Basalt
           Gas holes: None
           Crystals: Too small to see
           Colour: Dark grey to black
        specimen: Specimen B
           answer: Granite
           Gas holes: None
           Crystals: Large and easy to see
           Colour: Pink, white and black
        specimen: Specimen C
           answer: Pumice
           Gas holes: Many
           In water: Floats
           Colour: Pale grey
        specimen: Specimen D
           answer: Obsidian
           Gas holes: None
           Crystals: None, it looks like glass
           Breaks with: Smooth curved surfaces

.. dichotomouskey:: Identify the igneous rocks

    1. Does the rock have gas holes (bubbles)?
       Yes: 2
       No: 3
    2. Is the rock pale and light enough to float on water?
       Yes: Pumice (extrusive, frothy lava that cooled very quickly)
       No: Scoria (extrusive, dark gassy lava)
    3. Is the rock glassy, with no crystals at all?
       Yes: Obsidian (extrusive, lava that cooled almost instantly)
       No: 4
    4. Are the crystals large enough to see easily?
       Yes: 5
       No: 6
    5. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Granite (intrusive, cooled slowly underground)
       No: Gabbro (intrusive, cooled slowly underground)
    6. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Rhyolite (extrusive, cooled quickly at the surface)
       No: Basalt (extrusive, cooled quickly at the surface)

    specimen: Specimen A
       answer: Basalt
       Gas holes: None
       Crystals: Too small to see
       Colour: Dark grey to black
    specimen: Specimen B
       answer: Granite
       Gas holes: None
       Crystals: Large and easy to see
       Colour: Pink, white and black
    specimen: Specimen C
       answer: Pumice
       Gas holes: Many
       In water: Floats
       Colour: Pale grey
    specimen: Specimen D
       answer: Obsidian
       Gas holes: None
       Crystals: None, it looks like glass
       Breaks with: Smooth curved surfaces


----

Example 2: The same key as a tree
------------------------------------------

| ``:mode: tree`` draws the whole key. Click the Yes or No under the highlighted box; the path taken is coloured. The tree shows clearly that the coarse-grained (intrusive) rocks and the fine-grained (extrusive) rocks split the same way on colour: granite and rhyolite are the same magma, cooled slowly or quickly, and so are gabbro and basalt.

.. code-block:: rst

    .. dichotomouskey:: Identify the igneous rock
        :mode: tree

        (the same steps as Example 1)

        specimen: Specimen E
           answer: Gabbro
           Gas holes: None
           Crystals: Large and easy to see
           Colour: Dark green-black and grey

.. dichotomouskey:: Identify the igneous rock
    :mode: tree

    1. Does the rock have gas holes (bubbles)?
       Yes: 2
       No: 3
    2. Is the rock pale and light enough to float on water?
       Yes: Pumice (extrusive, frothy lava that cooled very quickly)
       No: Scoria (extrusive, dark gassy lava)
    3. Is the rock glassy, with no crystals at all?
       Yes: Obsidian (extrusive, lava that cooled almost instantly)
       No: 4
    4. Are the crystals large enough to see easily?
       Yes: 5
       No: 6
    5. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Granite (intrusive, cooled slowly underground)
       No: Gabbro (intrusive, cooled slowly underground)
    6. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Rhyolite (extrusive, cooled quickly at the surface)
       No: Basalt (extrusive, cooled quickly at the surface)

    specimen: Specimen E
       answer: Gabbro
       Gas holes: None
       Crystals: Large and easy to see
       Colour: Dark green-black and grey


----

Example 3: Igneous rocks from pictures
--------------------------------------------

| ``:specimen-images:`` gives each specimen a picture from its answer: ``{name}`` is replaced by the answer, so a specimen whose answer is Basalt shows ``images/igneous/specimens/Basalt.webp``. The texture and colour are then observed by looking at the picture; only what cannot be seen (whether it floats) is written in.
| ``:specimens:`` adds quick specimens that are just a picture: they are named Specimen C, D, ... in a mixed-up order, so the letters do not follow the key.
| The pictures are copied into the built site under neutral names, so a picture's address does not give the answer away. Print gives the numbered key and a table of the specimens with their pictures and an answer line for each.

.. code-block:: rst

    .. dichotomouskey:: Identify the igneous rocks from their pictures
        :specimen-images: images/igneous/specimens/{name}.webp
        :specimens: Basalt, Granite, Gabbro, Rhyolite

        (the same steps as Example 1)

        specimen: Specimen A
           answer: Pumice
           In water: Floats
        specimen: Specimen B
           answer: Scoria
           In water: Sinks

.. dichotomouskey:: Identify the igneous rocks from their pictures
    :specimen-images: images/igneous/specimens/{name}.webp
    :specimens: Basalt, Granite, Gabbro, Rhyolite

    1. Does the rock have gas holes (bubbles)?
       Yes: 2
       No: 3
    2. Is the rock pale and light enough to float on water?
       Yes: Pumice (extrusive, frothy lava that cooled very quickly)
       No: Scoria (extrusive, dark gassy lava)
    3. Is the rock glassy, with no crystals at all?
       Yes: Obsidian (extrusive, lava that cooled almost instantly)
       No: 4
    4. Are the crystals large enough to see easily?
       Yes: 5
       No: 6
    5. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Granite (intrusive, cooled slowly underground)
       No: Gabbro (intrusive, cooled slowly underground)
    6. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Rhyolite (extrusive, cooled quickly at the surface)
       No: Basalt (extrusive, cooled quickly at the surface)

    specimen: Specimen A
       answer: Pumice
       In water: Floats
    specimen: Specimen B
       answer: Scoria
       In water: Sinks


----

Example 4: A picture for each name
------------------------------------------

| ``:images:`` gives every name a picture, shown in the tree and with the result. ``{name}`` is replaced by the name, so ``images/igneous/{name}.webp`` finds ``images/igneous/Basalt.webp``. A name with no picture (here obsidian) is shown without one. With no specimens the key is a reference to explore.

.. code-block:: rst

    .. dichotomouskey:: The igneous rocks
        :mode: tree
        :images: images/igneous/{name}.webp

        (the same steps as Example 1)

.. dichotomouskey:: The igneous rocks
    :mode: tree
    :images: images/igneous/{name}.webp

    1. Does the rock have gas holes (bubbles)?
       Yes: 2
       No: 3
    2. Is the rock pale and light enough to float on water?
       Yes: Pumice (extrusive, frothy lava that cooled very quickly)
       No: Scoria (extrusive, dark gassy lava)
    3. Is the rock glassy, with no crystals at all?
       Yes: Obsidian (extrusive, lava that cooled almost instantly)
       No: 4
    4. Are the crystals large enough to see easily?
       Yes: 5
       No: 6
    5. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Granite (intrusive, cooled slowly underground)
       No: Gabbro (intrusive, cooled slowly underground)
    6. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Rhyolite (extrusive, cooled quickly at the surface)
       No: Basalt (extrusive, cooled quickly at the surface)


.. note::

   Use different pictures for ``:images:`` and ``:specimen-images:`` (as here, where the specimen pictures are in their own folder), or students could find the answer by matching the pictures instead of using the key.

----

Example 5: Arthropods: a couplet key
------------------------------------------

| When the branches are not Yes and No, the two labels are the choices (a couplet) and the question line is left empty. ``:layout: across`` grows the tree from left to right, which leaves room for long labels. Animal C is a slater: it lives on land, but it is a crustacean.

.. code-block:: rst

    .. dichotomouskey:: Classify the arthropods
        :mode: tree
        :layout: across

        1.
           Six legs: Insect (three body parts, usually wings)
           More than six legs: 2
        2.
           Eight legs: Arachnid (two body parts, e.g. spiders, scorpions, mites)
           More than eight legs: 3
        3.
           Two pairs of antennae and a hard shell: Crustacean (e.g. crabs, prawns, slaters)
           One pair of antennae and a long body of many segments: 4
        4.
           One pair of legs on each body segment: Centipede
           Two pairs of legs on each body segment: Millipede

        specimen: Animal A
           answer: Arachnid
           Legs: 8
           Body parts: 2
           Antennae: None
        specimen: Animal B
           answer: Insect
           Legs: 6
           Body parts: 3
           Wings: 2 pairs
        specimen: Animal C
           answer: Crustacean
           Legs: 14
           Antennae: 2 pairs (one pair tiny)
           Found: Under logs in damp soil
        specimen: Animal D
           answer: Millipede
           Legs: About 200
           Antennae: 1 pair
           Legs on each segment: 2 pairs
        specimen: Animal E
           answer: Centipede
           Legs: 30
           Antennae: 1 pair
           Legs on each segment: 1 pair

.. dichotomouskey:: Classify the arthropods
    :mode: tree
    :layout: across

    1.
       Six legs: Insect (three body parts, usually wings)
       More than six legs: 2
    2.
       Eight legs: Arachnid (two body parts, e.g. spiders, scorpions, mites)
       More than eight legs: 3
    3.
       Two pairs of antennae and a hard shell: Crustacean (e.g. crabs, prawns, slaters)
       One pair of antennae and a long body of many segments: 4
    4.
       One pair of legs on each body segment: Centipede
       Two pairs of legs on each body segment: Millipede

    specimen: Animal A
       answer: Arachnid
       Legs: 8
       Body parts: 2
       Antennae: None
    specimen: Animal B
       answer: Insect
       Legs: 6
       Body parts: 3
       Wings: 2 pairs
    specimen: Animal C
       answer: Crustacean
       Legs: 14
       Antennae: 2 pairs (one pair tiny)
       Found: Under logs in damp soil
    specimen: Animal D
       answer: Millipede
       Legs: About 200
       Antennae: 1 pair
       Legs on each segment: 2 pairs
    specimen: Animal E
       answer: Centipede
       Legs: 30
       Antennae: 1 pair
       Legs on each segment: 1 pair


----

Example 6: The same couplet key, one step at a time
---------------------------------------------------------

| In ``step`` mode the two labels of each couplet are shown as buttons.

.. code-block:: rst

    .. dichotomouskey:: Classify the arthropods

        (the same couplets and specimens as Example 5)

.. dichotomouskey:: Classify the arthropods

    1.
       Six legs: Insect (three body parts, usually wings)
       More than six legs: 2
    2.
       Eight legs: Arachnid (two body parts, e.g. spiders, scorpions, mites)
       More than eight legs: 3
    3.
       Two pairs of antennae and a hard shell: Crustacean (e.g. crabs, prawns, slaters)
       One pair of antennae and a long body of many segments: 4
    4.
       One pair of legs on each body segment: Centipede
       Two pairs of legs on each body segment: Millipede

    specimen: Animal A
       answer: Arachnid
       Legs: 8
       Body parts: 2
       Antennae: None
    specimen: Animal B
       answer: Insect
       Legs: 6
       Body parts: 3
       Wings: 2 pairs
    specimen: Animal C
       answer: Crustacean
       Legs: 14
       Antennae: 2 pairs (one pair tiny)
       Found: Under logs in damp soil
    specimen: Animal D
       answer: Millipede
       Legs: About 200
       Antennae: 1 pair
       Legs on each segment: 2 pairs
    specimen: Animal E
       answer: Centipede
       Legs: 30
       Antennae: 1 pair
       Legs on each segment: 1 pair


----

Example 7: Vertebrates: a numbered key
--------------------------------------------

| ``:mode: numbered`` shows the key as it is usually printed; each animal's class is chosen from a list. Each animal has a photo from ``images/vertebrates/Specimens``, found from its answer by ``{name} - *.webp`` (so the answer Mammal finds ``Mammal - Koala.webp``). The animals test the key: Animal 3 (a leafy seadragon) has bony plates instead of scales but still has gills and fins, and Animal 2 (a frill-necked lizard) is checked for feathers and gills before its scales. Print before answering for a worksheet, or after Show answer for the answer sheet.

.. code-block:: rst

    .. dichotomouskey:: Classify the vertebrates
        :mode: numbered
        :specimen-images: images/vertebrates/Specimens/{name} - *.webp

        1. Does it have hair or fur (even just a few whiskers)?
           Yes: Mammal (feeds its young on milk)
           No: 2
        2. Does it have feathers?
           Yes: Bird
           No: 3
        3. Does it breathe with gills all its life, and have fins?
           Yes: Fish
           No: 4
        4. Does it have dry skin covered in scales?
           Yes: Reptile
           No: Amphibian (moist skin, young live in water)

        specimen: Animal 1
           answer: Mammal
           Body covering: Thick grey fur
           Young: Born tiny, then drink milk in a pouch
           Lives: In eucalyptus trees
        specimen: Animal 2
           answer: Reptile
           Skin: Dry, with scales
           Eggs: Leathery, laid in the ground
           Neck: A large frill, opened when it is threatened
        specimen: Animal 3
           answer: Fish
           Body covering: Bony plates with leafy flaps (no scales)
           Breathes with: Gills
           Fins: Small and see-through
        specimen: Animal 4
           answer: Bird
           Body covering: Brightly coloured feathers
           Beak: Short and curved
           Eggs: Hard-shelled, laid in tree hollows
        specimen: Animal 5
           answer: Amphibian
           Skin: Smooth and moist, yellow and black stripes
           Young: Tadpoles that breathe with gills
           Lives: Wet alpine bogs

.. dichotomouskey:: Classify the vertebrates
    :mode: numbered
    :specimen-images: images/vertebrates/Specimens/{name} - *.webp

    1. Does it have hair or fur (even just a few whiskers)?
       Yes: Mammal (feeds its young on milk)
       No: 2
    2. Does it have feathers?
       Yes: Bird
       No: 3
    3. Does it breathe with gills all its life, and have fins?
       Yes: Fish
       No: 4
    4. Does it have dry skin covered in scales?
       Yes: Reptile
       No: Amphibian (moist skin, young live in water)

    specimen: Animal 1
       answer: Mammal
       Body covering: Thick grey fur
       Young: Born tiny, then drink milk in a pouch
       Lives: In eucalyptus trees
    specimen: Animal 2
       answer: Reptile
       Skin: Dry, with scales
       Eggs: Leathery, laid in the ground
       Neck: A large frill, opened when it is threatened
    specimen: Animal 3
       answer: Fish
       Body covering: Bony plates with leafy flaps (no scales)
       Breathes with: Gills
       Fins: Small and see-through
    specimen: Animal 4
       answer: Bird
       Body covering: Brightly coloured feathers
       Beak: Short and curved
       Eggs: Hard-shelled, laid in tree hollows
    specimen: Animal 5
       answer: Amphibian
       Skin: Smooth and moist, yellow and black stripes
       Young: Tadpoles that breathe with gills
       Lives: Wet alpine bogs


----

Example 8: Vertebrates from photos
--------------------------------------------

| ``:images:`` gives each class an example photo from ``images/vertebrates`` (``Mammal - Red Kangaroo.webp``, ``Bird - Laughing Kookaburra.webp`` ...), shown in the tree and with each result. ``:specimens:`` adds five photo-only specimens from the ``Specimens`` folder (koala, rainbow lorikeet, leafy seadragon, corroboree frog, frill-necked lizard), so each class is identified from a different animal than its example. Click any photo to see it large.

.. code-block:: rst

    .. dichotomouskey:: Which class is each animal?
        :mode: tree
        :images: images/vertebrates/{name} - *.webp
        :specimen-images: images/vertebrates/Specimens/{name} - *.webp
        :specimens: Mammal, Bird, Fish, Amphibian, Reptile

        (the same steps as Example 7)

.. dichotomouskey:: Which class is each animal?
    :mode: tree
    :images: images/vertebrates/{name} - *.webp
    :specimen-images: images/vertebrates/Specimens/{name} - *.webp
    :specimens: Mammal, Bird, Fish, Amphibian, Reptile

    1. Does it have hair or fur (even just a few whiskers)?
       Yes: Mammal (feeds its young on milk)
       No: 2
    2. Does it have feathers?
       Yes: Bird
       No: 3
    3. Does it breathe with gills all its life, and have fins?
       Yes: Fish
       No: 4
    4. Does it have dry skin covered in scales?
       Yes: Reptile
       No: Amphibian (moist skin, young live in water)


----

Example 9: Complete the vertebrate key
--------------------------------------------

| ``:mode: complete`` blanks the questions and the names. ``:distractors:`` adds cards that do not belong: questions that do not separate the classes (whales live in water, bats fly, platypuses lay eggs).

.. code-block:: rst

    .. dichotomouskey:: Complete the key to the vertebrates
        :mode: complete
        :distractors: Does it live in water?; Can it fly?; Does it lay eggs?

        1. Does it have hair or fur (even just a few whiskers)?
           Yes: Mammal (feeds its young on milk)
           No: 2
        2. Does it have feathers?
           Yes: Bird
           No: 3
        3. Does it breathe with gills all its life, and have fins?
           Yes: Fish
           No: 4
        4. Does it have dry skin covered in scales?
           Yes: Reptile
           No: Amphibian (moist skin, young live in water)

.. dichotomouskey:: Complete the key to the vertebrates
    :mode: complete
    :distractors: Does it live in water?; Can it fly?; Does it lay eggs?

    1. Does it have hair or fur (even just a few whiskers)?
       Yes: Mammal (feeds its young on milk)
       No: 2
    2. Does it have feathers?
       Yes: Bird
       No: 3
    3. Does it breathe with gills all its life, and have fins?
       Yes: Fish
       No: 4
    4. Does it have dry skin covered in scales?
       Yes: Reptile
       No: Amphibian (moist skin, young live in water)


----

Example 10: Which question goes where?
-------------------------------------------

| ``:blank: questions`` leaves the names in, so only the questions are placed.

.. code-block:: rst

    .. dichotomouskey:: Which question goes where?
        :mode: complete
        :blank: questions
        :distractors: Does it live in water?; Can it fly?

        (the same steps as Example 9)

.. dichotomouskey:: Which question goes where?
    :mode: complete
    :blank: questions
    :distractors: Does it live in water?; Can it fly?

    1. Does it have hair or fur (even just a few whiskers)?
       Yes: Mammal (feeds its young on milk)
       No: 2
    2. Does it have feathers?
       Yes: Bird
       No: 3
    3. Does it breathe with gills all its life, and have fins?
       Yes: Fish
       No: 4
    4. Does it have dry skin covered in scales?
       Yes: Reptile
       No: Amphibian (moist skin, young live in water)


----

Example 11: A printable worksheet with pictures
-----------------------------------------------------

| ``:mode: numbered`` with six quick picture specimens. On screen each specimen's name is chosen from a list; Print gives the key and a table of the pictures with an answer line for each.

.. code-block:: rst

    .. dichotomouskey:: Igneous rock identification worksheet
        :mode: numbered
        :specimen-images: images/igneous/specimens/{name}.webp
        :specimens: Basalt, Gabbro, Granite, Pumice, Rhyolite, Scoria

        (the same steps as Example 1)

.. dichotomouskey:: Igneous rock identification worksheet
    :mode: numbered
    :specimen-images: images/igneous/specimens/{name}.webp
    :specimens: Basalt, Gabbro, Granite, Pumice, Rhyolite, Scoria

    1. Does the rock have gas holes (bubbles)?
       Yes: 2
       No: 3
    2. Is the rock pale and light enough to float on water?
       Yes: Pumice (extrusive, frothy lava that cooled very quickly)
       No: Scoria (extrusive, dark gassy lava)
    3. Is the rock glassy, with no crystals at all?
       Yes: Obsidian (extrusive, lava that cooled almost instantly)
       No: 4
    4. Are the crystals large enough to see easily?
       Yes: 5
       No: 6
    5. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Granite (intrusive, cooled slowly underground)
       No: Gabbro (intrusive, cooled slowly underground)
    6. Is the rock mostly light-coloured (pink, white or pale grey)?
       Yes: Rhyolite (extrusive, cooled quickly at the surface)
       No: Basalt (extrusive, cooled quickly at the surface)

