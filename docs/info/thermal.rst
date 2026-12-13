=====================================================
Thermal Energy, Particle Model & Heat Transfer
=====================================================

The ``thermal`` directive (and its ``heatingcurve`` alias) creates interactive Year 7–8 simulations for the Victorian Curriculum v2.0 Chemical & Physical Sciences content on the **particle model of matter**, **states of matter & phase changes**, and **thermal energy transfer (conduction, convection, and radiation)**.

While ``particles`` draws static particle-in-a-box diagrams and ``energy`` covers Sankey diagrams, chains, and roller-coasters, ``thermal`` directly targets the classic Year 8 misconception of **why temperature plateaus during melting and boiling** — syncing live animated ``atomcore``-styled particles to a real-time Temperature vs Time graph alongside Kinetic and Potential Energy meters.

It supports four modes:

* **curve** (default) — **Heating/Cooling Curve + Live Particle Chamber**. A heat input slider (cooling through hold to high heat) and interactive graph scrubber drive an animated particle chamber synced to a live Temperature vs Time graph, highlighting **solid**, **melting/freezing plateau**, **liquid**, **boiling/condensing plateau**, and **gas** for presets including **Water**, **Ethanol**, **Iron**, **Copper**, **Paraffin Wax**, **Nitrogen**, and **Gallium** (or any custom substance).
* **transfer** — **Heat Transfer Mode**. Side-by-side animated models of **conduction** (lattice vibration & free electrons in a metal conductor vs wood/glass/plastic insulator), **convection** (warm-rises / cool-sinks fluid density loop in a beaker, room, or coastal sea breeze), and **radiation** (infrared waves travelling through empty space onto matte black vs shiny silver surfaces, in both absorption and emission modes).
* **all** — **Combined Explorer**. A single tabbed widget containing both the Heating/Cooling Curve and the Heat Transfer models.
* **challenge** — **Interactive Student Activities** (auto-selected whenever ``:task:`` is given). Supports five classroom activities with Check / Hint / Show Answer feedback and ``activitygroup`` completion events: ``predict`` (POE on slopes & plateaus), ``identify`` (Mystery Substance Detective), ``label`` (Label the Curve — states or KE/PE), ``diagnose`` (Real-World Heat Transfer Detective with live model reveal), and ``design`` (Design a Thermos / Solar Water Heater live 60-minute temperature race).

The directive comes from the ``thermal`` extension in ``_ext/thermal``. Adding ``"thermal"`` to ``extensions`` in ``conf.py`` registers both ``.. thermal::`` and ``.. heatingcurve::`` (and automatically loads the shared ``atomcore`` asset on pages that use it).

----

Syntax & Options
----------------

.. code-block:: rst

    .. thermal:: Optional title
        :mode: curve

        scenario: water-heating

.. code-block:: rst

    .. thermal:: Optional title
        :mode: transfer

        scenario: transfer-all

.. code-block:: rst

    .. heatingcurve:: Quick Boiling Plateau Demo
        :substance: ethanol
        :phase: boiling
        :symbols:

.. list-table:: Directive options
   :widths: 20 26 14 40
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - ``:mode:``
     - ``curve``, ``transfer``, ``all``, ``challenge``
     - ``curve``
     - Chooses the view. Automatically selects ``challenge`` when ``:task:`` is set, or ``transfer`` when transfer keys are used.
   * - ``:task:``
     - ``predict``, ``identify``, ``label``, ``diagnose``, ``design``
     - ``predict`` (in ``challenge``)
     - Chooses the student activity task in ``challenge`` mode.
   * - ``:label-focus:``
     - ``states``, ``energy``
     - ``states``
     - For ``:task: label``: label regions A–E by phase/state or by Kinetic vs Potential Energy change.
   * - ``:shuffle:``
     - flag
     - Off
     - Randomizes case order in ``challenge`` activities on page load.
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button in ``challenge`` activities (useful for assessments).
   * - ``:no-solution:``
     - flag
     - Off
     - Hides the Show Answer / Show Best Design button in ``challenge`` activities.
   * - ``:title:``
     - text
     - directive argument
     - Alternative way to set or override the widget title.
   * - ``:substance:``
     - ``water``, ``ethanol``, ``iron``, ``copper``, ``wax``, ``nitrogen``
     - ``water``
     - Starting substance in ``curve`` mode (also accepts aliases such as ``H2O``, ``Fe``, ``Cu``, ``paraffin``, ``N2``).
   * - ``:substances:``
     - comma-separated list
     - ``water, ethanol, iron``
     - Substances shown in the switcher bar in ``curve`` mode.
   * - ``:direction:``
     - ``heating``, ``cooling``
     - ``heating``
     - Draws a rising **heating curve** or a falling **cooling curve** (Gas → Condensing → Liquid → Freezing → Solid).
   * - ``:phase:``
     - ``solid``, ``melting``, ``liquid``, ``boiling``, ``gas``
     - ``solid`` (heating) / ``gas`` (cooling)
     - Starting phase on the curve.
   * - ``:mechanisms:``
     - comma-separated list of ``conduction``, ``convection``, ``radiation``
     - all three
     - Selects which heat transfer cards appear in ``transfer`` (or ``all``) mode.
   * - ``:symbols:``
     - flag
     - Off
     - Displays element symbols (``O``, ``H``, ``Fe``, ``C``, …) on ``atomcore`` particles by default.
   * - ``:autoplay:``
     - flag
     - Off (``curve``) / On (``transfer``)
     - Starts the animation playing automatically on page load.
   * - ``:no-energy:``
     - flag
     - Off
     - Hides the Kinetic Energy vs Potential Energy bars under the curve.
   * - ``:no-callout:``
     - flag
     - Off
     - Hides the phase / plateau misconception explanation callout (useful for assessment or student-explanation prompts).
   * - ``:no-labels:``
     - flag
     - Off
     - Starts with graph region & plateau labels hidden (students can still toggle them on).
   * - ``:no-fullscreen:``
     - flag
     - Off
     - Hides the Fullscreen button in the header.
   * - ``:class:``
     - class names
     - none
     - Extra CSS classes added to the outer ``.th-block`` container.

.. list-table:: Content lines
   :widths: 22 18 60
   :header-rows: 1

   * - Line
     - Modes
     - Meaning
   * - ``scenario:``
     - all
     - Loads a built-in scenario from the scenario bank (see below). Any lines written afterwards override the scenario.
   * - ``title:``
     - all
     - Sets the widget title.
   * - ``text:``
     - all
     - Intro paragraph shown beneath the title.
   * - ``goal:``
     - all
     - Highlighted orange goal banner for students.
   * - ``substance:`` / ``substances:``
     - curve, all
     - Starting substance and list of substance pills.
   * - ``direction:``
     - curve, all
     - ``heating`` or ``cooling``.
   * - ``phase:``
     - curve, all
     - Starting phase (``solid``, ``melting``, ``liquid``, ``boiling``, ``gas``).
   * - ``progress:``
     - curve, all
     - Exact starting position along the curve (``0`` to ``100``).
   * - ``heat:``
     - all
     - Initial heat slider value (``-3`` to ``+3`` in ``curve`` mode; ``0`` to ``3`` in ``transfer`` mode).
   * - ``energy-bars:`` / ``callout:`` / ``labels:`` / ``symbols:`` / ``autoplay:``
     - curve, all
     - ``on`` or ``off``.
   * - ``mechanisms:``
     - transfer, all
     - Comma-separated subset of ``conduction``, ``convection``, ``radiation``.
   * - ``conduction-pair:``
     - transfer, all
     - Starting material pair: ``metal-wood``, ``copper-glass``, or ``iron-plastic``.
   * - ``convection-preset:``
     - transfer, all
     - Starting convection context: ``beaker``, ``room``, or ``seabreeze``.
   * - ``radiation-mode:``
     - transfer, all
     - Starting radiation comparison: ``absorption`` or ``emission``.
   * - ``electrons:`` / ``arrows:``
     - transfer, all
     - ``on`` or ``off`` for free delocalised electrons in conduction and convection loop arrows.
   * - ``custom-name:`` / ``custom-formula:`` / ``custom-mp:`` / ``custom-bp:`` / ``custom-min-temp:`` / ``custom-max-temp:`` / ``custom-note:``
     - curve, all
     - Defines a custom substance with your own melting point and boiling point (in °C).

Built-in Substances
-------------------

.. list-table::
   :widths: 16 14 14 14 42
   :header-rows: 1

   * - Key
     - Formula
     - Melting Point
     - Boiling Point
     - Teaching Highlight
   * - ``water``
     - H₂O
     - 0 °C
     - 100 °C
     - Familiar everyday reference with strong hydrogen bonding.
   * - ``ethanol``
     - C₂H₅OH
     - −114 °C
     - 78 °C
     - Weaker intermolecular forces than water; boils well below 100 °C.
   * - ``iron``
     - Fe
     - 1538 °C
     - 2862 °C
     - Strong metallic lattice requiring extreme temperatures to melt and boil.
   * - ``copper``
     - Cu
     - 1085 °C
     - 2562 °C
     - Metallic solid for comparing melting points across metals.
   * - ``wax``
     - C₂₀H₄₂
     - 55 °C
     - 370 °C
     - Safe school-lab substance for measuring a melting/freezing plateau.
   * - ``nitrogen``
     - N₂
     - −210 °C
     - −196 °C
     - Very weak intermolecular forces; gas at room temperature.

Built-in Scenarios
------------------

.. list-table::
   :widths: 22 14 64
   :header-rows: 1

   * - Scenario
     - Mode
     - Description
   * - ``water-heating``
     - ``curve``
     - Heating curve of water with Water, Ethanol, and Iron presets.
   * - ``water-cooling``
     - ``curve``
     - Cooling curve starting from steam down to ice (with Water, Ethanol, Wax).
   * - ``plateau-focus``
     - ``curve``
     - Opens directly on water's 0 °C melting plateau with symbols enabled.
   * - ``ethanol-heating``
     - ``curve``
     - Ethanol heating curve paired with water for comparison.
   * - ``iron-heating``
     - ``curve``
     - Iron metallic lattice heating curve paired with copper and water.
   * - ``wax-lab``
     - ``curve``
     - Paraffin wax melting/freezing lab reference (55 °C plateau).
   * - ``compare-substances``
     - ``curve``
     - All six built-in substances enabled in the switcher bar.
   * - ``transfer-all``
     - ``transfer``
     - Side-by-side Conduction, Convection, and Radiation models.
   * - ``conduction-compare``
     - ``transfer``
     - Focused Conduction card (Copper vs Wood with free electrons).
   * - ``convection-loop``
     - ``transfer``
     - Focused Convection card (Water in Beaker, Room Air, Sea Breeze).
   * - ``radiation-surfaces``
     - ``transfer``
     - Focused Radiation card (Matte Black vs Shiny Silver, Absorption & Emission).
   * - ``full-thermal``
     - ``all``
     - Combined tabbed explorer with both Heating Curve and Heat Transfer modes.
   * - ``poe-plateaus``
     - ``challenge`` (``predict``)
     - 4 Predict–Observe–Explain (POE) plateau & slope challenges.
   * - ``mystery-substances``
     - ``challenge`` (``identify``)
     - 4 unlabelled mystery substance curves (Water, Ethanol, Wax, Gallium) + data table.
   * - ``label-heating``
     - ``challenge`` (``label``)
     - Label regions A–E of a heating curve by state / phase change.
   * - ``label-cooling-energy``
     - ``challenge`` (``label``)
     - Classify regions A–E of a cooling curve by Kinetic vs Potential Energy.
   * - ``diagnose-transfer``
     - ``challenge`` (``diagnose``)
     - 5 real-world heat transfer puzzles with animated model verification.
   * - ``design-thermos``
     - ``challenge`` (``design``)
     - Thermos flask & solar water heater engineering race lab.

----

Examples — Heating & Cooling Curves
------------------------------------

Example 1: Heating Curve of Water (Default Presets)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Uses ``scenario: water-heating`` with Water, Ethanol, and Iron presets, live KE/PE energy bars, and the plateau explanation callout. Press **Play**, adjust the **Heat Input** slider, or drag directly on the graph.

.. code-block:: rst

    .. thermal::
        :mode: curve

        scenario: water-heating

.. thermal::
    :mode: curve

    scenario: water-heating

----

Example 2: Cooling Curve — Steam to Ice
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Setting ``:direction: cooling`` (or ``scenario: water-cooling``) flips the graph into a textbook **cooling curve** so students see condensation (100 °C) and freezing (0 °C) plateaus as thermal energy leaves the chamber.

.. code-block:: rst

    .. thermal::
        :mode: curve

        scenario: water-cooling

.. thermal::
    :mode: curve

    scenario: water-cooling

----

Example 3: Targeting the Year 8 Melting Plateau Misconception
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Starts directly on the **0 °C melting plateau** with ``:symbols:`` turned on so students immediately see solid ice and liquid water coexisting while the thermometer stays flat and Potential Energy climbs.

.. code-block:: rst

    .. thermal::
        :mode: curve

        scenario: plateau-focus

.. thermal::
    :mode: curve

    scenario: plateau-focus

----

Example 4: Compare All Six Substances
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Enables Water, Ethanol, Iron, Copper, Paraffin Wax, and Nitrogen in one widget so students can compare how intermolecular/metallic bond strength shifts the melting and boiling plateaus.

.. code-block:: rst

    .. thermal::
        :mode: curve

        scenario: compare-substances

.. thermal::
    :mode: curve

    scenario: compare-substances

----

Example 5: Metallic Lattice — Iron & Copper
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Demonstrates ``scenario: iron-heating`` with element symbols on, showing close-packed ``Fe`` atoms vibrating in a solid crystal lattice before melting at 1538 °C.

.. code-block:: rst

    .. thermal::
        :mode: curve

        scenario: iron-heating

.. thermal::
    :mode: curve

    scenario: iron-heating

----

Example 6: Year 8 Paraffin Wax Lab
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Matches the classic Year 8 practical where students heat and cool wax in a water bath and record a flat plateau near 55 °C.

.. code-block:: rst

    .. thermal::
        :mode: curve

        scenario: wax-lab

.. thermal::
    :mode: curve

    scenario: wax-lab

----

Example 7: Minimal / Assessment View with ``.. heatingcurve::`` Alias
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Uses the ``.. heatingcurve::`` alias with ``:phase: boiling``, ``:no-energy:``, ``:no-callout:``, and ``:no-labels:`` so students must explain in their own words what is happening on the flat section of the graph.

.. code-block:: rst

    .. heatingcurve:: Mystery Plateau — Explain What You See!
        :substance: ethanol
        :substances: ethanol
        :phase: boiling
        :no-energy:
        :no-callout:
        :no-labels:
        :no-fullscreen:

        text: Observe the particles and the thermometer as you drag across the flat upper section of the graph. Why isn't the temperature rising?

.. heatingcurve:: Mystery Plateau — Explain What You See!
    :substance: ethanol
    :substances: ethanol
    :phase: boiling
    :no-energy:
    :no-callout:
    :no-labels:
    :no-fullscreen:

    text: Observe the particles and the thermometer as you drag across the flat upper section of the graph. Why isn't the temperature rising?

----

Example 8: Custom Substance (Gallium — Melts in Your Hand!)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Use ``custom-name``, ``custom-formula``, ``custom-mp``, ``custom-bp``, ``custom-min-temp``, ``custom-max-temp``, and ``custom-note`` to plot any substance not in the built-in list.

.. code-block:: rst

    .. thermal:: Custom Substance — Gallium (Ga)
        :mode: curve

        text: Gallium is a solid metal at room temperature (22 °C) that melts in your hand at 30 °C, yet does not boil until 2400 °C!
        substances: water
        custom-name: Gallium
        custom-formula: Ga
        custom-mp: 30
        custom-bp: 2400
        custom-min-temp: 0
        custom-max-temp: 2600
        custom-note: Gallium has an extraordinarily wide liquid range (30 °C to 2400 °C) and is famous for melting on a warm palm.
        phase: solid

.. thermal:: Custom Substance — Gallium (Ga)
    :mode: curve

    text: Gallium is a solid metal at room temperature (22 °C) that melts in your hand at 30 °C, yet does not boil until 2400 °C!
    substances: water
    custom-name: Gallium
    custom-formula: Ga
    custom-mp: 30
    custom-bp: 2400
    custom-min-temp: 0
    custom-max-temp: 2600
    custom-note: Gallium has an extraordinarily wide liquid range (30 °C to 2400 °C) and is famous for melting on a warm palm.
    phase: solid

----

Examples — Heat Transfer Mode
------------------------------

Example 9: All Three Mechanisms Side-by-Side
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Displays **Conduction**, **Convection**, and **Radiation** side-by-side driven by a shared Heat Source slider.

.. code-block:: rst

    .. thermal::
        :mode: transfer

        scenario: transfer-all

.. thermal::
    :mode: transfer

    scenario: transfer-all

----

Example 10: Conduction Deep Dive — Iron vs Plastic
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Isolates the **Conduction** card with ``conduction-pair: iron-plastic`` and free electrons enabled so students can watch heat diffuse through a metal frying pan handle vs an insulated grip.

.. code-block:: rst

    .. thermal:: Why Do Metal Saucepans Have Plastic Handles?
        :mode: transfer

        text: Compare how fast thermal energy travels from the hot left end to the far right end of an iron rod versus a plastic rod.
        goal: Toggle "Free e⁻" on and off to discuss why metals conduct heat much faster than non-metals.
        mechanisms: conduction
        conduction-pair: iron-plastic
        electrons: on
        heat: 2.5

.. thermal:: Why Do Metal Saucepans Have Plastic Handles?
    :mode: transfer

    text: Compare how fast thermal energy travels from the hot left end to the far right end of an iron rod versus a plastic rod.
    goal: Toggle "Free e⁻" on and off to discuss why metals conduct heat much faster than non-metals.
    mechanisms: conduction
    conduction-pair: iron-plastic
    electrons: on
    heat: 2.5

----

Example 11: Convection Deep Dive — Coastal Sea Breeze
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Focuses on **Convection** using ``convection-preset: seabreeze`` to connect the particle density loop to Earth and weather phenomena.

.. code-block:: rst

    .. thermal:: Convection in Nature — Coastal Sea Breeze
        :mode: transfer

        text: During the day, land warms faster than the ocean. Warm air over the land expands and rises, while cooler, denser air from the sea flows in to replace it.
        mechanisms: convection
        convection-preset: seabreeze
        arrows: on
        heat: 2

.. thermal:: Convection in Nature — Coastal Sea Breeze
    :mode: transfer

    text: During the day, land warms faster than the ocean. Warm air over the land expands and rises, while cooler, denser air from the sea flows in to replace it.
    mechanisms: convection
    convection-preset: seabreeze
    arrows: on
    heat: 2

----

Example 12: Radiation Deep Dive — Cooling by Emission
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Starts the **Radiation** card in ``radiation-mode: emission`` (both canisters starting at 90 °C) to demonstrate that matte black surfaces are not only the best absorbers of infrared radiation, but also the best emitters.

.. code-block:: rst

    .. thermal:: Which Hot Drink Cools Faster — Matte Black or Shiny Silver?
        :mode: transfer

        text: Both metal flasks start filled with 90 °C water in a vacuum. Watch which surface emits infrared radiation faster and drops in temperature first.
        mechanisms: radiation
        radiation-mode: emission
        heat: 2

.. thermal:: Which Hot Drink Cools Faster — Matte Black or Shiny Silver?
    :mode: transfer

    text: Both metal flasks start filled with 90 °C water in a vacuum. Watch which surface emits infrared radiation faster and drops in temperature first.
    mechanisms: radiation
    radiation-mode: emission
    heat: 2

----

Example 13: Two-Mechanism Comparison (Conduction vs Convection)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Uses ``mechanisms: conduction, convection`` to place solid particle-to-particle conduction right beside fluid density-loop convection.

.. code-block:: rst

    .. thermal:: Solids vs Fluids: Conduction & Convection
        :mode: transfer

        text: Compare how particles stay locked in place during conduction (passing vibrations to neighbours) versus physically circulating around the container during convection.
        mechanisms: conduction, convection
        conduction-pair: copper-glass
        convection-preset: room
        heat: 2

.. thermal:: Solids vs Fluids: Conduction & Convection
    :mode: transfer

    text: Compare how particles stay locked in place during conduction (passing vibrations to neighbours) versus physically circulating around the container during convection.
    mechanisms: conduction, convection
    conduction-pair: copper-glass
    convection-preset: room
    heat: 2

----

Example 14: Combined Tabbed Explorer (``:mode: all``)
-----------------------------------------------------

Combines both the **Heating/Cooling Curve + Live Particles** and **Heat Transfer** modes into a single tabbed interactive widget using ``scenario: full-thermal``.

.. code-block:: rst

    .. thermal::
        :mode: all

        scenario: full-thermal

.. thermal::
    :mode: all

    scenario: full-thermal

----

Examples — Interactive Student Activities (``:mode: challenge``)
----------------------------------------------------------------

Example 15: Predict–Observe–Explain (POE) on Slopes & Plateaus
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Students lock in their predictions for **Temperature**, **Kinetic Energy**, and **Potential Energy**, then click **Test Prediction** to watch the live chamber run forward and check whether reality matches their prediction.

.. code-block:: rst

    .. thermal::
        :mode: challenge
        :task: predict

        scenario: poe-plateaus

.. thermal::
    :mode: challenge
    :task: predict

    scenario: poe-plateaus

----

Example 16: Mystery Substance Detective (Unlabelled Curves)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Students scrub along each unlabelled heating curve to read the melting point and boiling point from the two flat plateaus, then use the Reference Data Table to identify each mystery substance.

.. code-block:: rst

    .. thermal::
        :task: identify
        :shuffle:

        scenario: mystery-substances

.. thermal::
    :task: identify
    :shuffle:

    scenario: mystery-substances

----

Example 17: Label the Heating Curve (States & Phase Changes)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Students click each lettered region (A–E) on the heating curve to observe how the live particles move in that region, then assign the correct state or phase change.

.. code-block:: rst

    .. thermal::
        :task: label

        scenario: label-heating

.. thermal::
    :task: label

    scenario: label-heating

----

Example 18: Label the Cooling Curve (Kinetic vs Potential Energy)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Using ``:direction: cooling`` and ``:label-focus: energy`` (via ``scenario: label-cooling-energy``), students classify each segment of a cooling curve by whether Kinetic Energy or Potential Energy is decreasing.

.. code-block:: rst

    .. thermal::
        :task: label

        scenario: label-cooling-energy

.. thermal::
    :task: label

    scenario: label-cooling-energy

----

Example 19: Heat Transfer Real-World Detective (with Live Model Reveal)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Students read everyday thermal puzzles, select both the dominant heat transfer mechanism and the particle-level explanation, and unlock the matching live animated model to verify their diagnosis.

.. code-block:: rst

    .. thermal::
        :task: diagnose

        scenario: diagnose-transfer

.. thermal::
    :task: diagnose

    scenario: diagnose-transfer

----

Example 20: Thermal Engineering Lab — Design a Thermos & Solar Heater
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Students choose the wall material (conduction), gap/cover (convection), and surface coating (radiation) to beat a plain control cup in a live 60-minute temperature race.

.. code-block:: rst

    .. thermal::
        :task: design

        scenario: design-thermos

.. thermal::
    :task: design

    scenario: design-thermos

----

Example 21: Assessment Mode (``:no-hints:``, ``:no-solution:``, ``:shuffle:``)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Any challenge task can be locked down for quizzes or formative assessments by hiding hints and answers and shuffling case order.

.. code-block:: rst

    .. thermal:: Quick Assessment: Heat Transfer Mechanisms
        :task: diagnose
        :no-hints:
        :no-solution:
        :shuffle:

        cases: metal-spoon, aircon-high, solar-panel

.. thermal:: Quick Assessment: Heat Transfer Mechanisms
    :task: diagnose
    :no-hints:
    :no-solution:
    :shuffle:

    cases: metal-spoon, aircon-high, solar-panel
