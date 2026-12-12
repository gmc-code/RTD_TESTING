=================================================
Rock Cycle, Crystal Cooling & Rock ID Lab
=================================================

The ``rockcycle`` directive creates interactive Year 7–9 geology simulations for the Victorian Curriculum Earth and space sciences content on sedimentary, igneous and metamorphic rocks: their properties, how they form, and the very different timescales involved. It has three modes:

* **sandbox** — Rock Cycle Sandbox. Geological processes (weathering & erosion; deposition, compaction & cementation; heat & pressure; melting; cooling & crystallising) are applied to a sample. A rock cycle diagram traces the pathway step by step, a pathway log records each change with its timescale, and impossible steps are explained (for example, magma cannot be weathered). Supports **explore** and **goal** tasks.
* **cooling** — Magma Cooling Lab. A slider sets the cooling rate, from lava chilled in the sea to magma in a chamber kilometres underground. A magnified view shows crystals nucleating and growing live, giving glassy, fine-grained (extrusive) or coarse-grained (intrusive) rock. Kept samples are plotted on a cooling time vs crystal size graph. Supports **explore** and **goal** tasks.
* **rockid** — Virtual Rock ID Lab. Unknown samples are inspected and tested (hand lens, layers, fossils, Mohs scratch test, dilute acid, float test) and then classified. Supports **type** (igneous, sedimentary or metamorphic) and **name** tasks.

The directive comes from the ``rockcycle`` extension in ``_ext/rockcycle``. Adding ``"rockcycle"`` to ``extensions`` in ``conf.py`` makes it available.

----

Syntax & Options
----------------

.. code-block:: rst

    .. rockcycle:: Optional title
        :mode: sandbox
        :task: goal

        text: A granite mountain is slowly worn away...
        start: granite
        target: slate

.. code-block:: rst

    .. rockcycle:: Optional title
        :mode: cooling
        :task: goal

        target: granite
        composition: choose
        gas: choose
        rate: 50

.. code-block:: rst

    .. rockcycle:: Optional title
        :mode: rockid
        :task: name

        samples: granite, basalt, sandstone, limestone, marble, slate
        tests: lens, layers, fossils, scratch, acid, float

Instead of writing the lines, a built-in scenario can be loaded with ``scenario: name`` (see below). Lines written after the ``scenario:`` line replace the scenario's values.

.. list-table::
   :widths: 20 26 14 40
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - ``:mode:``
     - ``sandbox``, ``cooling``, ``rockid``
     - ``sandbox``
     - Chooses the simulation. If it is left out, ``samples:`` gives ``rockid`` and an igneous ``target:`` with no ``start:`` gives ``cooling``.
   * - ``:task:``
     - ``explore``, ``goal`` (sandbox, cooling); ``type``, ``name`` (rockid)
     - ``goal`` if a ``target:`` is given, otherwise ``explore``; ``type`` for rockid
     - ``explore`` is free play. ``goal`` asks for a target rock to be made. ``type`` asks for igneous, sedimentary or metamorphic; ``name`` also asks for the rock's name.
   * - ``:title:``
     - text
     - directive argument
     - Alternative way to set the widget title (overrides a ``scenario:`` title).
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button (and the Rock ID key in ``rockid`` mode; useful for assessments).
   * - ``:no-solution:``
     - flag
     - Off
     - Hides the Show answer button.
   * - ``:class:``
     - class names
     - none
     - Extra CSS classes for the block.

.. list-table:: Content lines
   :widths: 18 18 64
   :header-rows: 1

   * - Line
     - Modes
     - Meaning
   * - ``scenario:``
     - all
     - Loads a built-in scenario.
   * - ``title:``
     - all
     - Sets or replaces the widget title.
   * - ``text:``
     - all
     - Introduction shown under the title.
   * - ``goal:``
     - all
     - Replaces the automatic goal line.
   * - ``start:``
     - sandbox
     - Starting sample: any rock below, ``sediment``, ``felsic magma`` or ``mafic magma``. Default ``granite``.
   * - ``target:``
     - sandbox, cooling
     - The rock to make. In cooling mode it must be an igneous rock.
   * - ``composition:``
     - cooling
     - ``felsic``, ``mafic`` or ``choose`` (default — students pick with buttons).
   * - ``gas:``
     - cooling
     - ``on``, ``off`` or ``choose`` (default — a Gas bubbles tick box).
   * - ``rate:``
     - cooling
     - Starting slider position, ``0`` (fastest) to ``100`` (slowest). Default ``50``.
   * - ``samples:``
     - rockid
     - Up to 12 rocks, shown as Sample A, B, C… in the order given.
   * - ``tests:``
     - rockid
     - Which test buttons to show: ``lens``, ``layers``, ``fossils``, ``scratch``, ``acid``, ``float``. Default all.

Rocks
^^^^^

.. list-table::
   :widths: 18 52 30
   :header-rows: 1

   * - Type
     - Rocks (keys)
     - Notes
   * - Igneous
     - ``granite``, ``microgranite``, ``rhyolite``, ``obsidian``, ``pumice`` (felsic); ``gabbro``, ``dolerite``, ``basalt``, ``scoria`` (mafic)
     - Felsic = light, silica-rich. Mafic = dark, iron- and magnesium-rich. Aliases: ``diabase`` (dolerite), ``volcanic-glass`` (obsidian).
   * - Sedimentary
     - ``sandstone``, ``shale``, ``conglomerate``, ``limestone``
     - ``mudstone`` and ``claystone`` are accepted for ``shale``.
   * - Metamorphic
     - ``slate``, ``schist``, ``gneiss``, ``marble``, ``quartzite``
     - Shale → slate → schist → gneiss with increasing heat & pressure.

Built-in Scenarios
^^^^^^^^^^^^^^^^^^

* **Sandbox:** ``explore-granite``, ``granite-to-slate``, ``limestone-to-marble``, ``shale-to-gneiss``, ``basalt-to-granite``, ``sandstone-to-pumice``, ``magma-to-sandstone``
* **Cooling:** ``cooling-explore``, ``make-granite``, ``make-basalt``, ``make-obsidian``, ``make-pumice``, ``make-gabbro``
* **Rock ID:** ``mixed``, ``igneous-set``, ``sedimentary-set``, ``metamorphic-set``, ``lookalikes``

----

How the Simulations Work
------------------------

Rock Cycle Sandbox
^^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 26 30 44
   :header-rows: 1

   * - Process
     - Works on
     - Result
   * - Weathering & erosion
     - any solid rock
     - Sediment. Deep rocks (intrusive igneous, metamorphic) are first uplifted and exposed.
   * - Deposition, compaction & cementation
     - sediment
     - A choice of setting: sand → sandstone, mud → shale, pebbles → conglomerate, shells → limestone.
   * - Heat & pressure
     - any solid rock
     - Sandstone → quartzite, shale → slate → schist → gneiss, limestone → marble, granite → gneiss, basalt → schist.
   * - Melting
     - any solid rock
     - Magma. Mafic igneous rocks (basalt, gabbro, dolerite, scoria) — and metamorphic rocks formed from them — give mafic magma; all other rocks give felsic magma.
   * - Cooling & crystallising
     - magma
     - A choice of setting, from chilled lava (obsidian, pumice) to a deep magma chamber (granite, gabbro).

Because melted continental/sedimentary crust gives felsic magma, mafic rocks such as basalt can only be made from a mafic start (a mafic rock or mafic magma). Hovering a process button highlights the matching arrow on the diagram, and clicking a valid arrow applies that process. A build warning appears if a sandbox ``target:`` cannot be reached from its ``start:``. The Check button reports whether the pathway used was the shortest possible, and Show answer animates one shortest pathway.

Magma Cooling Lab
^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 14 36 22 28
   :header-rows: 1

   * - Slider
     - Setting
     - Cooling time
     - Felsic / mafic rock
   * - 0–7
     - Lava chilled almost instantly
     - about 1 to 35 minutes
     - obsidian / glassy basalt
   * - 8–44
     - Lava flow at the surface (extrusive)
     - about 1 hour to 7 years
     - rhyolite / basalt (pumice / scoria with gas)
   * - 45–67
     - Dyke or sill a few hundred metres down
     - about 10 to 7,000 years
     - microgranite / dolerite
   * - 68–100
     - Magma chamber kilometres down (intrusive)
     - about 10,000 to 1 million years
     - granite / gabbro

The magnified view is 20 mm across. Nuclei appear and grow until the crystals meet: fast cooling gives many tiny crystals (or no time for crystals at all — glass), while slow cooling gives a few large crystals. Gas bubbles only form near the surface, where the pressure is low. Up to 6 samples can be kept, clicked to reload their settings, or removed individually with ``×``.

Virtual Rock ID Lab
^^^^^^^^^^^^^^^^^^^

The scratch test uses a fingernail (2.5), a copper coin (3.5) and a steel nail (5.5) on the Mohs scale. Values are typical for each rock as a whole. Pairs that are hard to tell apart (limestone/marble, sandstone/quartzite, shale/slate, granite/gneiss, basalt/slate) can each be separated by at least one test. Students can toggle a **Rock ID key** (hidden when ``:no-hints:`` is set; in the ``name`` task it gives clues only, without rock names) and use **Compare** to view two samples and their observations side by side.

----

Example 1: Rock Cycle Sandbox (explore)
---------------------------------------

.. code-block:: rst

    .. rockcycle::
        :mode: sandbox

        scenario: explore-granite

.. rockcycle::
    :mode: sandbox

    scenario: explore-granite

----

Example 2: Rock Cycle Sandbox (goal — a non-linear pathway)
-----------------------------------------------------------

.. code-block:: rst

    .. rockcycle::
        :mode: sandbox

        scenario: basalt-to-granite

.. rockcycle::
    :mode: sandbox

    scenario: basalt-to-granite

----

Example 3: Custom Sandbox Goal
------------------------------

.. code-block:: rst

    .. rockcycle:: Mountain to roof tiles
        :mode: sandbox

        text: Granite in a mountain range is worn away over millions of years. Find a pathway that ends with slate roof tiles.
        start: granite
        target: slate

.. rockcycle:: Mountain to roof tiles
    :mode: sandbox

    text: Granite in a mountain range is worn away over millions of years. Find a pathway that ends with slate roof tiles.
    start: granite
    target: slate

----

Example 4: Magma Cooling Lab (explore)
--------------------------------------

.. code-block:: rst

    .. rockcycle::
        :mode: cooling

        scenario: cooling-explore

.. rockcycle::
    :mode: cooling

    scenario: cooling-explore

----

Example 5: Magma Cooling Lab (goal)
-----------------------------------

.. code-block:: rst

    .. rockcycle::
        :mode: cooling

        scenario: make-granite

.. rockcycle::
    :mode: cooling

    scenario: make-granite

----

Example 6: Fixed Magma, Starting Fast
-------------------------------------

.. code-block:: rst

    .. rockcycle:: Same magma, different rocks
        :mode: cooling

        text: The magma is mafic. Cool it at three different depths and keep a sample of each.
        composition: mafic
        gas: off
        rate: 10

.. rockcycle:: Same magma, different rocks
    :mode: cooling

    text: The magma is mafic. Cool it at three different depths and keep a sample of each.
    composition: mafic
    gas: off
    rate: 10

----

Example 7: Virtual Rock ID (rock types)
---------------------------------------

.. code-block:: rst

    .. rockcycle::
        :mode: rockid

        scenario: mixed

.. rockcycle::
    :mode: rockid

    scenario: mixed

----

Example 8: Virtual Rock ID (names, lookalike pairs)
---------------------------------------------------

.. code-block:: rst

    .. rockcycle::
        :mode: rockid
        :task: name

        scenario: lookalikes

.. rockcycle::
    :mode: rockid
    :task: name

    scenario: lookalikes

----

Example 9: Custom Samples and Tests
-----------------------------------

.. code-block:: rst

    .. rockcycle:: Volcanic rocks
        :mode: rockid
        :task: name
        :no-solution:

        text: All four samples came from the same volcano.
        samples: pumice, obsidian, basalt, scoria
        tests: lens, float, scratch

.. rockcycle:: Volcanic rocks
    :mode: rockid
    :task: name
    :no-solution:

    text: All four samples came from the same volcano.
    samples: pumice, obsidian, basalt, scoria
    tests: lens, float, scratch

----

Use with activitygroup
----------------------

Each widget fires the ``activitygroup:complete`` event when Check is correct or Show answer is used, so it can unlock questions inside an ``activitygroup``. In explore tasks the event fires when all three rock types have been made (sandbox), or when both a fast-cooled and a slowly cooled sample have been kept (cooling lab).
