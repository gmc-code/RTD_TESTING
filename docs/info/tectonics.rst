=================================================
Plate Boundaries & Geological Activity
=================================================

The ``tectonics`` directive creates interactive Year 7–8 plate tectonics simulations for the Victorian Curriculum v2.0 Earth and Space Sciences content on how plate motion explains global patterns of geological activity, landforms, and continental movement. It has two modes:

* **explorer** — Boundary Explorer. Switch between **divergent**, **oceanic–continental convergent**, **continental–continental convergent**, and **transform** boundaries. A time slider (0–20 Ma) and Play/Pause speed control animate subduction, ocean trenches, volcanic arcs, fold mountains, mid-ocean ridges, seafloor spreading, horizontal fault offsets, and earthquake depth patterns (shallow, intermediate, and deep Wadati–Benioff zones).
* **diagnose** — Predict & Diagnose. Given real-world or custom landform observations, volcanic activity, and an earthquake depth profile, students select the matching **plate motion arrows** and **plate boundary type**.

The directive comes from the ``tectonics`` extension in ``_ext/tectonics``. Adding ``"tectonics"`` to ``extensions`` in ``conf.py`` makes it available.

----

Syntax & Options
----------------

.. code-block:: rst

    .. tectonics:: Optional title
        :mode: explorer

        scenario: explorer-all

.. code-block:: rst

    .. tectonics:: Optional title
        :mode: diagnose

        scenario: diagnose-four

.. code-block:: rst

    .. tectonics:: Custom field site
        :mode: diagnose

        location: Cascadia Subduction Zone
        boundary: oceanic-continental
        clue: A deep trench lies off the Pacific Northwest coast, parallel to Mount St. Helens and Mount Rainier.
        quake-pattern: shallow-to-deep
        volcanoes: explosive

Instead of writing individual lines, a built-in scenario can be loaded with ``scenario: name`` (see below). Lines written after ``scenario:`` override the scenario's defaults.

.. list-table::
   :widths: 20 26 14 40
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - ``:mode:``
     - ``explorer``, ``diagnose``
     - ``explorer``
     - Chooses the mode. If omitted, ``cases:`` or ``clue:`` automatically selects ``diagnose``.
   * - ``:title:``
     - text
     - directive argument
     - Alternative way to set the widget title (overrides a ``scenario:`` title).
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button in ``diagnose`` mode (useful for assessments).
   * - ``:no-solution:``
     - flag
     - Off
     - Hides the Show answer button in ``diagnose`` mode.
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
     - Loads a built-in scenario from the scenario bank.
   * - ``title:``
     - all
     - Sets or replaces the widget title.
   * - ``text:``
     - all
     - Introduction shown under the title.
   * - ``goal:``
     - all
     - Optional highlighted goal banner.
   * - ``boundary:``
     - explorer, diagnose
     - Starting boundary in ``explorer`` mode, or correct boundary for a custom ``diagnose`` case: ``divergent``, ``oceanic-continental``, ``continental-continental``, or ``transform``.
   * - ``boundaries:``
     - explorer
     - Comma-separated list of boundaries to include in the tab bar (default: all four).
   * - ``time:``
     - explorer
     - Starting elapsed time in millions of years, ``0`` to ``20`` (default ``8``).
   * - ``speed:``
     - explorer
     - Starting playback speed multiplier, ``0.25`` to ``4`` (default ``1``).
   * - ``labels:``
     - explorer
     - ``on`` or ``off`` (default ``on``).
   * - ``earthquakes:``
     - explorer, diagnose
     - ``on``/``off`` in ``explorer`` mode; in a custom ``diagnose`` case, accepts a pattern (``shallow``, ``shallow-intermediate``, ``shallow-to-deep``) or custom text.
   * - ``convection:``
     - explorer
     - ``on`` or ``off`` for mantle convection & plate motion arrows (default ``on``).
   * - ``cases:``
     - diagnose
     - Comma-separated list of built-in case keys (up to 8).
   * - ``location:``
     - diagnose
     - Title/location name for a custom diagnose case.
   * - ``clue:``
     - diagnose
     - Landform and field observation text for a custom diagnose case.
   * - ``quake-pattern:``
     - diagnose
     - ``shallow``, ``shallow-intermediate``, or ``shallow-to-deep`` (controls the mini depth profile SVG).
   * - ``volcanoes:``
     - diagnose
     - ``none``, ``fissure``, ``explosive``, or custom volcanic activity text.
   * - ``hint:`` / ``explanation:``
     - diagnose
     - Custom hint and explanation text for a custom diagnose case.

Plate Boundaries Reference
^^^^^^^^^^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 22 14 26 20 18
   :header-rows: 1

   * - Boundary (key)
     - Plate motion
     - Key landforms
     - Earthquake depths
     - Volcanism
   * - ``divergent``
     - Moving apart
     - Mid-ocean ridge, rift valley, new oceanic crust
     - Shallow (< 70 km)
     - Effusive fissure eruptions
   * - ``oceanic-continental``
     - Moving together
     - Ocean trench, subduction zone, volcanic arc
     - Shallow → intermediate → deep (Wadati–Benioff zone)
     - Explosive volcanic arc
   * - ``continental-continental``
     - Moving together
     - Fold mountains, folded strata, thickened crustal root
     - Shallow to intermediate (broad belt)
     - Rare or none
   * - ``transform``
     - Sliding past
     - Linear fault valley, horizontally offset rivers & rocks
     - Shallow (< 70 km)
     - None

Built-in Scenarios & Cases
^^^^^^^^^^^^^^^^^^^^^^^^^^

* **Explorer scenarios:** ``explorer-all``, ``subduction-focus``, ``collision-focus``, ``divergent-focus``, ``transform-focus``
* **Diagnose scenarios:** ``diagnose-four``, ``diagnose-earthquakes``, ``diagnose-landforms``
* **Diagnose cases:** ``mid-atlantic``, ``andes``, ``himalayas``, ``san-andreas``, ``alpine-fault``, ``japan-trench``, ``east-african-rift``, ``iceland``

----

Example 1: Plate Boundary Explorer (all four boundaries)
--------------------------------------------------------

.. code-block:: rst

    .. tectonics::
        :mode: explorer

        scenario: explorer-all

.. tectonics::
    :mode: explorer

    scenario: explorer-all

----

Example 2: Focused Explorer (subduction over 20 million years)
--------------------------------------------------------------

.. code-block:: rst

    .. tectonics::
        :mode: explorer

        scenario: subduction-focus
        time: 2

.. tectonics::
    :mode: explorer

    scenario: subduction-focus
    time: 2

----

Example 3: Predict & Diagnose (four plate boundaries)
-----------------------------------------------------

.. code-block:: rst

    .. tectonics::
        :mode: diagnose

        scenario: diagnose-four

.. tectonics::
    :mode: diagnose

    scenario: diagnose-four

----

Example 4: Predict & Diagnose (earthquake & volcano detectives)
---------------------------------------------------------------

.. code-block:: rst

    .. tectonics::
        :mode: diagnose

        scenario: diagnose-earthquakes

.. tectonics::
    :mode: diagnose

    scenario: diagnose-earthquakes

----

Example 5: Custom Field Site (assessment mode)
----------------------------------------------

.. code-block:: rst

    .. tectonics:: Mystery Pacific Northwest Site
        :mode: diagnose
        :no-solution:

        location: Cascadia Margin
        boundary: oceanic-continental
        clue: A deep ocean trench sits offshore, while snow-capped stratovolcanoes rise inland along the coast.
        quake-pattern: shallow-to-deep
        volcanoes: explosive
        hint: Check how earthquake depth changes moving inland from the trench.
        explanation: The Juan de Fuca oceanic plate is subducting beneath the North American continental plate, producing a trench, deepening earthquakes, and the Cascade volcanic arc.

.. tectonics:: Mystery Pacific Northwest Site
    :mode: diagnose
    :no-solution:

    location: Cascadia Margin
    boundary: oceanic-continental
    clue: A deep ocean trench sits offshore, while snow-capped stratovolcanoes rise inland along the coast.
    quake-pattern: shallow-to-deep
    volcanoes: explosive
    hint: Check how earthquake depth changes moving inland from the trench.
    explanation: The Juan de Fuca oceanic plate is subducting beneath the North American continental plate, producing a trench, deepening earthquakes, and the Cascade volcanic arc.

----

Use with activitygroup
----------------------

Each widget fires the ``activitygroup:complete`` event when finished, so it can unlock follow-up questions inside an ``activitygroup``. In ``explorer`` mode the event fires once all enabled boundaries have been visited (or time passes 10 Ma in a single-boundary explorer); in ``diagnose`` mode it fires once all cases have been solved.
