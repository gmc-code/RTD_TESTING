================================================
Energy Transfers, Sankey Diagrams & Conservation
================================================

The ``energy`` directive creates interactive Year 8–10 energy simulations in three modes:

* **sankey** — Proportional Sankey diagrams where arrow widths scale to joules (J). Supports **build**, **analyse**, and **missing** tasks, live conservation-of-energy checks, and percentage efficiency (:math:`\text{Efficiency} = \frac{\text{Useful}}{\text{Input}} \times 100\%`).
* **chain** — Multi-step energy transformation chains with an optional wasted-energy branch.
* **coaster** — Live animated roller-coaster conservation-of-energy simulator with adjustable start height, mass, friction, and real-time **GPE + KE + Thermal = Total Energy** bar charts.

The directive comes from the ``energy`` extension in ``_ext\energy``. Adding ``"energy"`` to ``extensions`` in ``conf.py`` makes it available.

----

Syntax & Options
----------------

.. code-block:: rst

    .. energy:: Optional title
        :mode: sankey
        :task: build

        device: LED bulb
        unit: J
        text: An LED bulb uses 100 J of electrical energy...
        input: electrical = 100
        useful: light = 40
        wasted: thermal = 60

A note in brackets after an energy type labels that flow, for example ``useful: thermal (bread) = 300`` and ``wasted: thermal (case & air) = 60``. This allows the same energy type to appear as both useful and wasted energy, or as two separate wasted flows. Separate several flows with commas.

A custom ``chain`` lists its stages on one ``steps:`` line, separated by ``->``. Each stage is an energy type, with the caption for its box in brackets. An optional ``wasted:`` line adds the main wasted-energy box.

.. code-block:: rst

    .. energy:: Optional title
        :mode: chain

        text: Trace the energy transformations...
        steps: chemical (Battery) -> electrical (Wires) -> light (Globe)
        wasted: thermal

.. list-table::
   :widths: 22 22 14 42
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - ``:mode:``
     - ``sankey``, ``chain``, ``coaster``
     - ``sankey``
     - Chooses the simulation type.
   * - ``:task:``
     - ``build``, ``analyse``, ``missing``
     - ``build``
     - For ``sankey`` and ``chain``: build from palette, analyse a drawn diagram, or find the missing flow marked ``?``.
   * - ``:palette:``
     - energy names
     - 8 common types
     - Limits the palette chips shown (answers are always included).
   * - ``:no-efficiency:``
     - flag
     - Off
     - Hides the percentage efficiency question in ``sankey`` mode.
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button (e.g. for assessments).
   * - ``:no-solution:``
     - flag
     - Off
     - Hides the Show answer button.

Built-in Scenarios
^^^^^^^^^^^^^^^^^^

* **Sankey:** ``incandescent-bulb``, ``led-bulb``, ``petrol-car``, ``electric-car``, ``solar-panel``, ``hydro-dam``, ``toaster``, ``hairdryer``, ``television``, ``wind-turbine``, ``cyclist``
* **Chain:** ``torch``, ``hydro-station``, ``coal-power``, ``bouncing-ball``, ``solar-lamp``, ``bow-and-arrow``, ``food-to-motion``
* **Coaster:** ``coaster-smooth``, ``coaster-friction``

The Sankey scenarios use rounded classroom figures with realistic efficiencies. Each one passes a conservation-of-energy check when the docs are built.

.. list-table::
   :widths: 20 18 30 32
   :header-rows: 1

   * - Scenario
     - Input
     - Useful output
     - Wasted output (efficiency)
   * - ``incandescent-bulb``
     - 100 J electrical
     - 10 J light
     - 90 J thermal (10%)
   * - ``led-bulb``
     - 100 J electrical
     - 40 J light
     - 60 J thermal (40%)
   * - ``petrol-car``
     - 1000 J chemical
     - 250 J kinetic
     - 700 J thermal, 50 J sound (25%)
   * - ``electric-car``
     - 1000 J electrical
     - 850 J kinetic
     - 130 J thermal, 20 J sound (85%)
   * - ``solar-panel``
     - 200 J light
     - 40 J electrical
     - 140 J thermal, 20 J reflected light (20%)
   * - ``hydro-dam``
     - 1000 J gravitational potential
     - 850 J electrical
     - 120 J thermal, 30 J sound (85%)
   * - ``toaster``
     - 400 J electrical
     - 300 J thermal (bread)
     - 60 J thermal (case & air), 30 J light, 10 J sound (75%)
   * - ``hairdryer``
     - 600 J electrical
     - 360 J thermal (hot air), 150 J kinetic (moving air)
     - 50 J sound, 40 J thermal (casing) (85%)
   * - ``television``
     - 200 J electrical
     - 70 J light, 10 J sound
     - 120 J thermal (40%)
   * - ``wind-turbine``
     - 1000 J kinetic (wind)
     - 400 J electrical
     - 500 J kinetic (air leaving), 80 J thermal, 20 J sound (40%)
   * - ``cyclist``
     - 1000 J chemical (food)
     - 200 J kinetic
     - 50 J thermal (friction), 750 J thermal (body heat) (20%)

Good pairs for comparison: ``incandescent-bulb`` and ``led-bulb``, ``petrol-car`` and ``electric-car``, ``solar-panel`` and ``wind-turbine``, ``petrol-car`` and ``cyclist``.

----

Example 1: Analyse a Sankey Diagram (Incandescent Bulb)
-------------------------------------------------------

.. code-block:: rst

    .. energy::
        :mode: sankey
        :task: analyse

        scenario: incandescent-bulb

.. energy::
    :mode: sankey
    :task: analyse

    scenario: incandescent-bulb

----

Example 2: Build a Sankey Diagram (LED Bulb)
--------------------------------------------

.. code-block:: rst

    .. energy::
        :mode: sankey
        :task: build

        scenario: led-bulb

.. energy::
    :mode: sankey
    :task: build

    scenario: led-bulb

----

Example 3: Missing Energy Flow (Conservation of Energy)
-------------------------------------------------------

.. code-block:: rst

    .. energy:: Petrol car — find the missing thermal loss
        :mode: sankey
        :task: missing

        device: Petrol engine
        text: A petrol engine takes in 1000 J of chemical energy. 250 J becomes kinetic energy and 50 J is sound. Use conservation of energy to add the missing wasted thermal energy!
        input: chemical = 1000
        useful: kinetic = 250
        wasted: thermal = 700 ?, sound = 50

.. energy:: Petrol car — find the missing thermal loss
    :mode: sankey
    :task: missing

    device: Petrol engine
    text: A petrol engine takes in 1000 J of chemical energy. 250 J becomes kinetic energy and 50 J is sound. Use conservation of energy to add the missing wasted thermal energy!
    input: chemical = 1000
    useful: kinetic = 250
    wasted: thermal = 700 ?, sound = 50

----

Example 4: Energy Transformation Chains (All 7 Built-in Scenarios)
------------------------------------------------------------------

Each chain scales its stage boxes so up to 4 stages fit cleanly on a single line.

**4a. Battery-powered torch (``torch`` — 3 stages):**

.. code-block:: rst

    .. energy::
        :mode: chain

        scenario: torch

.. energy::
    :mode: chain

    scenario: torch

**4b. Hydroelectric power station (``hydro-station`` — 3 stages):**

.. code-block:: rst

    .. energy::
        :mode: chain

        scenario: hydro-station

.. energy::
    :mode: chain

    scenario: hydro-station

**4c. Coal-fired power station (``coal-power`` — 4 stages):**

.. code-block:: rst

    .. energy::
        :mode: chain

        scenario: coal-power

.. energy::
    :mode: chain

    scenario: coal-power

**4d. Bouncing rubber ball (``bouncing-ball`` — 4 stages, shown completed with ``:task: analyse``):**

.. code-block:: rst

    .. energy::
        :mode: chain
        :task: analyse

        scenario: bouncing-ball

.. energy::
    :mode: chain
    :task: analyse

    scenario: bouncing-ball

**4e. Solar garden lamp (``solar-lamp`` — 4 stages):**

.. code-block:: rst

    .. energy::
        :mode: chain

        scenario: solar-lamp

.. energy::
    :mode: chain

    scenario: solar-lamp

**4f. Shooting a bow and arrow (``bow-and-arrow`` — 4 stages):**

.. code-block:: rst

    .. energy::
        :mode: chain

        scenario: bow-and-arrow

.. energy::
    :mode: chain

    scenario: bow-and-arrow

**4g. Sunlight to running (``food-to-motion`` — 3 stages):**

.. code-block:: rst

    .. energy::
        :mode: chain

        scenario: food-to-motion

.. energy::
    :mode: chain

    scenario: food-to-motion

----

Example 5: Live Roller Coaster Conservation Simulator
-----------------------------------------------------

Press **▶ Play**, switch between **Frictionless** and **With friction**, and watch the stacked **Total Energy** bar remain completely constant!

.. code-block:: rst

    .. energy::
        :mode: coaster

        scenario: coaster-friction

.. energy::
    :mode: coaster

    scenario: coaster-friction

----

Example 6: Unlocking Questions Inside an Activity Group
-------------------------------------------------------

.. activitygroup::
    :title: Solar Panel Efficiency
    :reveal: check

    .. energy:: Solar panel Sankey analysis
        :mode: sankey
        :task: analyse

        scenario: solar-panel

    .. multichoice::

        Only 20% of the light energy hitting the solar panel becomes electrical energy. What happened to the other 80%?

        [ ] It was destroyed inside the panel | Incorrect. Energy cannot be created or destroyed!
        [x] Most was transformed into wasted thermal energy (heating the panel) and some light was reflected | Correct! Most of it (140 J) became thermal energy and 20 J of light was reflected: 40 J + 140 J + 20 J = 200 J.
        [ ] It turned into gravitational potential energy | Incorrect. The panel is stationary on the roof.

----

Example 7: Wind Turbine (Wasted Energy Is Not Always Heat)
----------------------------------------------------------

The air leaving a wind turbine is still moving, so half of the input energy stays as kinetic energy. This scenario shows that wasted energy can be any type, not just thermal energy and sound.

.. code-block:: rst

    .. energy::
        :mode: sankey
        :task: analyse

        scenario: wind-turbine

.. energy::
    :mode: sankey
    :task: analyse

    scenario: wind-turbine

----

Example 8: Riding a Bicycle (Find the Missing Body Heat)
--------------------------------------------------------

Built-in scenarios work with every task. With ``:task: missing`` and no flow marked ``?``, the last wasted flow is hidden, so here the 50 J of friction is given and the body heat is left out. A ``text:`` line after ``scenario:`` replaces the built-in description, so the missing amount is not given away.

.. code-block:: rst

    .. energy::
        :mode: sankey
        :task: missing

        scenario: cyclist
        text: A cyclist's muscles use 1000 J of chemical energy from food. 200 J becomes useful kinetic energy and 50 J is wasted as thermal energy from friction. Use conservation of energy to add the missing body heat.

.. energy::
    :mode: sankey
    :task: missing

    scenario: cyclist
    text: A cyclist's muscles use 1000 J of chemical energy from food. 200 J becomes useful kinetic energy and 50 J is wasted as thermal energy from friction. Use conservation of energy to add the missing body heat.

----

Example 9: Writing Your Own Energy Chains
-----------------------------------------

These chains are written with ``steps:`` instead of a built-in scenario. Any energy type a chain needs is always added to the palette, even when it is not one of the 8 common types (``nuclear`` in 9b).

**9a. Bicycle dynamo light (4 stages, build):**

.. code-block:: rst

    .. energy:: Bicycle dynamo light
        :mode: chain

        text: A cyclist pedals to turn a wheel. A small dynamo rubbing on the tyre lights up the bike's headlight. Trace the energy transformations.
        steps: chemical (Cyclist's muscles) -> kinetic (Turning wheel) -> electrical (Dynamo) -> light (Headlight)
        wasted: thermal

.. energy:: Bicycle dynamo light
    :mode: chain

    text: A cyclist pedals to turn a wheel. A small dynamo rubbing on the tyre lights up the bike's headlight. Trace the energy transformations.
    steps: chemical (Cyclist's muscles) -> kinetic (Turning wheel) -> electrical (Dynamo) -> light (Headlight)
    wasted: thermal

**9b. Nuclear power station (4 stages, build with the nuclear energy type):**

.. code-block:: rst

    .. energy:: Nuclear power station
        :mode: chain

        text: Splitting uranium atoms releases energy that boils water. The steam spins a turbine connected to a generator.
        steps: nuclear (Uranium fuel) -> thermal (Reactor & steam) -> kinetic (Spinning turbine) -> electrical (Generator)
        wasted: thermal

.. energy:: Nuclear power station
    :mode: chain

    text: Splitting uranium atoms releases energy that boils water. The steam spins a turbine connected to a generator.
    steps: nuclear (Uranium fuel) -> thermal (Reactor & steam) -> kinetic (Spinning turbine) -> electrical (Generator)
    wasted: thermal

**9c. Wind turbine with a smaller palette (3 stages):**

``:palette:`` limits the chips to the energy types listed. Only the five types below are offered, so the task is easier for younger students. The answers are always included, even if they are not listed.

.. code-block:: rst

    .. energy:: Wind turbine to street light
        :mode: chain
        :palette: kinetic, electrical, light, sound, thermal

        text: Wind turns the blades of a turbine. The electricity it generates powers a street light at night.
        steps: kinetic (Wind turns blades) -> electrical (Generator) -> light (Street light)
        wasted: thermal

.. energy:: Wind turbine to street light
    :mode: chain
    :palette: kinetic, electrical, light, sound, thermal

    text: Wind turns the blades of a turbine. The electricity it generates powers a street light at night.
    steps: kinetic (Wind turns blades) -> electrical (Generator) -> light (Street light)
    wasted: thermal

**9d. Car braking, shown completed (:task: analyse):**

``:task: analyse`` fills in every box, so the chain becomes a worked example to discuss as a class. Here the useful outcome is stopping the car: the brakes transform kinetic energy into thermal energy, and some is wasted as the squeal of the brakes.

.. code-block:: rst

    .. energy:: Braking a car
        :mode: chain
        :task: analyse

        text: A moving car brakes to a stop. Friction between the brake pads and the discs transforms its kinetic energy.
        steps: chemical (Fuel in the tank) -> kinetic (Moving car) -> thermal (Hot brake discs)
        wasted: sound

.. energy:: Braking a car
    :mode: chain
    :task: analyse

    text: A moving car brakes to a stop. Friction between the brake pads and the discs transforms its kinetic energy.
    steps: chemical (Fuel in the tank) -> kinetic (Moving car) -> thermal (Hot brake discs)
    wasted: sound

**9e. Mobile phone call, for assessment (:no-solution:):**

``:no-solution:`` removes the Show answer button, so the chain can be used in a test.

.. code-block:: rst

    .. energy:: Making a phone call
        :mode: chain
        :no-solution:

        text: During a phone call, the phone's battery powers its circuits, which drive the speaker so the other person can be heard.
        steps: chemical (Battery) -> electrical (Circuits) -> sound (Speaker)
        wasted: thermal

.. energy:: Making a phone call
    :mode: chain
    :no-solution:

    text: During a phone call, the phone's battery powers its circuits, which drive the speaker so the other person can be heard.
    steps: chemical (Battery) -> electrical (Circuits) -> sound (Speaker)
    wasted: thermal

----

Example 10: Energy Chain Inside an Activity Group
-------------------------------------------------

Checking the chain correctly unlocks the follow-up question.

.. code-block:: rst

    .. activitygroup::
        :title: Solar Garden Lamp
        :reveal: check

        .. energy::
            :mode: chain

            scenario: solar-lamp

        .. multichoice::

            Why does the solar garden lamp need a rechargeable battery?

            [ ] To change light energy into electrical energy | Incorrect. The solar panel does that.
            [x] To store energy as chemical energy so the lamp can glow at night | Correct! The battery stores the energy until it gets dark.
            [ ] To make the LED brighter during the day | Incorrect. The lamp is not needed during the day.

.. activitygroup::
    :title: Solar Garden Lamp
    :reveal: check

    .. energy::
        :mode: chain

        scenario: solar-lamp

    .. multichoice::

        Why does the solar garden lamp need a rechargeable battery?

        [ ] To change light energy into electrical energy | Incorrect. The solar panel does that.
        [x] To store energy as chemical energy so the lamp can glow at night | Correct! The battery stores the energy until it gets dark.
        [ ] To make the LED brighter during the day | Incorrect. The lamp is not needed during the day.
