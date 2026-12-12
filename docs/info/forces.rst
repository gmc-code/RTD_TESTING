================================================
Force diagrams
================================================

The ``forces`` directive draws an object (a box, a car, a skydiver, a rocket ...) and lets students draw the force arrows on it. Each arrow's length is in proportion to the size of the force, so balanced and unbalanced forces can be seen as well as calculated. It covers Year 7 (contact and non-contact forces - including magnets, electromagnets and static electricity - balanced and unbalanced forces, net force) and Year 10 (Newton's laws, :math:`F_{net} = ma`, terminal velocity, ramps and pulleys).

| Two complete lessons are built with this directive: :doc:`Year 7 Science: Forces and Motion <../lesson/year7_forces>` and :doc:`Year 10 Physics: Newton's Laws, Forces, and Inclined Planes <../lesson/year10_forces>`. Every scene is shown in the :ref:`scene gallery <forces-gallery>` at the end of this page.

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Part
     - What it does
   * - Force palette
     - | Click a force (e.g. **Friction**), then click the direction it acts (↑ ↓ ← →) on the
       | stage. Arrows start at the edge of the object. Any number of forces can be added.
   * - Arrow sizes
     - | Drag the round handle at an arrow's tip, use − and + in the table, or click the size
       | and type a number (↑ / ↓ keys also work). Longer arrows are bigger forces.
   * - Net force read-out
     - | The net (resultant) force across and up/down, worked out as the arrows change
       | (``:counts:``). It is hidden in analyse mode, where working it out is the task.
   * - Questions
     - | **Balanced or unbalanced?**, and in analyse mode the net force, the change in motion
       | and (Year 10, with a mass) the acceleration :math:`a = F_{net} \div m`.
   * - Hint button
     - | One targeted hint for the first thing that is wrong, aimed at the usual misconceptions,
       | e.g. "Constant speed means balanced forces", "At rest still has forces: gravity always
       | acts", "Check the vertical forces too", "Friction always acts against the motion".
   * - ▶ Test
     - | (``:test-motion:``) Moves the object using the student's own arrows: it stays still,
       | glides at a steady speed, speeds up or slows down, and says whether that matches
       | the description.

| **Check** compares the student's diagram with the answer. Forces are compared by kind, so *weight* and *gravity* are the same force, as are *push*, *thrust* and *driving force*, and *air resistance* and *drag*. In Year 7 build mode the sizes only need to be right *relative to each other* (balanced where they should be, and the bigger force in the right direction). In Year 10 the sizes must match the numbers in the description.

| The directive comes from the ``forces`` extension, in ``_ext\forces``. Adding ``"forces"`` to ``extensions`` in ``conf.py`` makes it available.

Quick start
-------------------

.. list-table::
   :widths: 30 40 30
   :header-rows: 1

   * - To ...
     - Use
     - See
   * - draw the forces for a scenario
     - your own forces, or a built-in scenario
     - :ref:`Example 1 <forces-ex1>`
   * - use a ready-made scenario
     - ``scenario: book-on-table``
     - :ref:`Example 2 <forces-ex2>`
   * - sort contact and non-contact forces
     - ``:contact:``
     - :ref:`Example 3 <forces-ex3>`
   * - work out the net force and motion
     - ``:mode: analyse``
     - :ref:`Example 4 <forces-ex4>`
   * - use :math:`F = ma` (Year 10)
     - ``:year-level: 10`` and ``mass:``
     - :ref:`Example 5 <forces-ex5>`
   * - give some forces, draw the rest
     - ``!`` after a force
     - :ref:`Example 6 <forces-ex6>`
   * - find the missing force
     - ``:mode: missing`` and ``?``
     - :ref:`Example 7 <forces-ex7>`
   * - fix a wrong diagram
     - ``start:``
     - :ref:`Example 8 <forces-ex8>`
   * - tackle the parachute misconception
     - ``scenario: parachute-opening``
     - :ref:`Example 9 <forces-ex9>`
   * - follow with questions
     - an :doc:`activitygroup <activitygroup>`
     - :ref:`Example 10 <forces-ex10>`
   * - put a box on a ramp
     - ``scene: ramp`` and ``angle:``
     - :ref:`Example 11 <forces-ex11>`
   * - join two masses over a pulley
     - ``scene: pulley`` or ``table-pulley``, ``A`` / ``B`` lines
     - :ref:`Example 12 <forces-ex12>`
   * - pull a block up a ramp with a hanging mass
     - ``scene: ramp-pulley``
     - :ref:`Example 13 <forces-ex13>`
   * - show a multiple pulley system
     - ``scene: block-and-tackle`` and ``strands:``
     - :ref:`Example 14 <forces-ex14>`
   * - show non-contact forces (magnets, static)
     - ``scene: electromagnet``, ``bar-magnets``, ``van-de-graaff`` ...
     - :ref:`Example 15 <forces-ex15>`
   * - explain a finished diagram
     - ``:mode: show``
     - :ref:`Example 16 <forces-ex16>`
   * - see every scene
     - ``:mode: show`` for each one
     - :ref:`Scene gallery <forces-gallery>`
   * - print a worksheet or answer key
     - **Print ▾** > Worksheet (blank) or Answer key
     - :ref:`Buttons <forces-buttons>`
   * - plan a lesson
     - ready-made sets of blocks
     - :ref:`Lesson ideas <forces-ideas>`

----

Syntax
-------------------

.. code-block:: rst

    .. forces:: Optional title
        :mode: build

        scene: car
        motion: constant-right | A car drives at a steady 60 km/h on a flat road.
        mass: 1000
        down: gravity = 10000
        up: normal = 10000
        right: thrust = 500
        left: air-resistance = 300, friction = 200

Each line of content is one of these:

.. list-table::
   :widths: 26 74
   :header-rows: 1

   * - Line
     - Description
   * - ``scenario: name``
     - | A built-in scenario (see the list below), e.g. ``scenario: rocket-liftoff``. The name
       | can also be on a line by itself. Other lines change parts of it: ``up:`` / ``down:`` /
       | ``left:`` / ``right:`` lines replace its forces, and ``motion:`` replaces its motion.
   * - ``scene: car``
     - The object that is drawn (see Scenes below). Default: ``box``.
   * - ``motion: key | text``
     - | How the object is moving (see Motions below), then the description students read.
       | The description is optional; one is written from the motion if it is left out.
   * - ``text: ...``
     - The description, if it is not given after ``motion:``.
   * - ``up: name = value, ...``
     - | The forces acting in that direction (``up``, ``down``, ``left``, ``right``, or
       | ``↑ ↓ ← →``), in newtons, e.g. ``left: air-resistance = 300, friction = 200``.
       | ``!`` after a force (``down: weight = 800 !``) **gives** it: it is drawn and cannot be
       | changed. ``?`` after a force marks the **missing** force in ``:mode: missing``.
   * - ``mass: 80``
     - | The mass in kg, for :math:`a = F_{net} \div m`. Only used with ``:year-level: 10``.
       | With two objects: ``mass: A = 2, B = 3`` (or ``A mass: 2``).
   * - ``A up: ...``, ``B motion: ...``
     - | In the pulley scenes there are two objects, A and B. Every force, motion, mass and
       | ``start:`` line about one of them starts with its letter, e.g. ``A up: tension = 24``,
       | ``B motion: starting-down``. A ``motion: rest`` with no letter is used for both.
   * - ``angle: 30``
     - The angle of the ramp in degrees (5 to 60) for ``scene: ramp`` and ``ramp-pulley``. Default 30.
   * - ``strands: 4``
     - | For ``scene: block-and-tackle``: how many sections of rope hold up the load (2 to 6).
       | Each section pulls up with the same tension, so the answer has that many
       | ``tension`` arrows up, all the same size, e.g. ``up: tension = 100, tension = 100, ...``.
   * - ``poles: repel``
     - | For ``scene: bar-magnets``: ``repel`` (like poles face each other) or ``attract``
       | (unlike poles). Left out, it follows the magnetic force: to the right (away from the
       | fixed magnet) is repel, to the left is attract.
   * - ``env: space``
     - | Changes the surroundings drawn behind the object: ``floor``, ``table``, ``sky``,
       | ``water``, ``underwater``, ``ceiling``, ``space`` or ``plain``. With ``floor`` or
       | ``table`` the object sits on the surface (so it gets a normal force hint and friction
       | is drawn along the bottom); with the others it does not.
   * - ``goal: ...``
     - The task for ``:mode: missing``, e.g. ``goal: Make the crate speed up to the right.``
   * - ``start: ...``
     - | A starting diagram that students can change (build mode), for "fix the mistake" tasks,
       | e.g. ``start: gravity = 20 down``. Each force needs its direction at the end.

| Lines starting with ``#`` are comments.
| **Warnings**: When the page is built, a warning is given for an unknown force, direction, scene, motion or scenario, a line that cannot be read, or forces that do not match the motion (e.g. ``motion: constant-right`` with a bigger force to the right than to the left).

Forces
^^^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 30 30 20 20
   :header-rows: 1

   * - Name
     - Marked the same as
     - Contact?
     - Colour
   * - ``gravity``, ``weight``
     - each other
     - non-contact
     - red
   * - ``normal`` (also ``support``, ``reaction``)
     -
     - contact
     - blue
   * - ``friction``, ``braking``
     - each other
     - contact
     - purple
   * - ``push``, ``pull``, ``thrust``, ``driving``
     - each other
     - contact
     - green
   * - ``air-resistance``, ``water-resistance``, ``drag``
     - each other
     - contact
     - slate grey
   * - ``tension``
     -
     - contact
     - brown
   * - ``buoyancy``, ``upthrust``
     - each other
     - contact
     - teal
   * - ``lift``
     -
     - contact
     - sky blue
   * - ``magnetic``
     -
     - non-contact
     - pink
   * - ``electrostatic``
     -
     - non-contact
     - gold

| Spaces or hyphens can be used (``air resistance`` or ``air-resistance``), and "force" can be added (``normal force``, ``driving force``).

Directions
^^^^^^^^^^^^^^^^^^^

| Every object can have forces ``up``, ``down``, ``left`` and ``right`` (or ``↑ ↓ ← →``).
| An object **on a ramp** (``scene: ramp``, and A in ``scene: ramp-pulley``) can also have ``up-slope``, ``down-slope``, ``away`` (at right angles out of the slope) and ``into``. Its net force is worked out **along** and **at right angles to** the slope, so the weight (drawn straight down) is split into a part along the slope (:math:`W \sin\theta`) and a part into the slope (:math:`W \cos\theta`).
| Students can still choose ``up`` for the normal force on a ramp, so the classic mistake (normal force straight up) can be made and gets its own hint.
| On a ramp every arrow starts from the middle of the bottom edge of the box, where it touches the slope, so the forces visibly act at one point.
| Sizes on a ramp are usually rounded (e.g. :math:`100 \cos 30° = 86.6` N), so they are marked to within 1% of the biggest force.

Scenes
^^^^^^^^^^^^^^^^^^^

``box`` (also ``crate``), ``push-box`` (a person pushing a crate), ``book`` (on a table), ``car`` (also ``toy-car``), ``cyclist``, ``skydiver``, ``parachutist``, ``rocket``, ``plane``, ``ball``, ``boat`` (floating), ``stone`` (under water) and ``hanging`` (a mass on a string).

Year 10 scenes:

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Scene
     - What is drawn
   * - ``ramp``
     - A box on a ramp at ``angle:`` degrees (rising to the right).
   * - ``pulley``
     - Two masses, A and B, hanging from one string over a pulley (an Atwood machine).
   * - ``table-pulley``
     - Block A on a table, pulled by a string over a pulley at the edge to mass B hanging below.
   * - ``ramp-pulley``
     - | Block A on a ramp, pulled up the slope by a string (parallel to the slope) over a pulley
       | at the top to mass B hanging down the far side. A uses the slope directions; B uses
       | up and down.
   * - ``block-and-tackle``
     - | A multiple pulley system: a load on a moving pulley block, held up by ``strands:``
       | sections of one rope from a fixed block on the ceiling. A dot shows where the rope is
       | tied (to the fixed block for an even number of sections, to the moving block for an
       | odd number). The free end drops off the last wheel and is marked "pulled here" (that
       | pull acts on the rope, not on the load).

Non-contact scenes (Year 7):

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Scene
     - What is drawn
   * - ``electromagnet``
     - A steel block below an electromagnet (iron core, copper coil) hung from the ceiling.
   * - ``van-de-graaff``
     - A positively charged foil pie tin above the charged (+) dome of a Van de Graaff generator.
   * - ``charged-rod``
     - A light positively charged foam ball below a negatively charged (−) rod.
   * - ``maglev``
     - A maglev train hovering above its magnetic track (N facing N), with no wheels touching.
   * - ``bar-magnets``
     - | A bar magnet on a table next to a fixed, clamped magnet. ``poles:`` sets whether like or
       | unlike poles face each other.

Motions
^^^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 34 66
   :header-rows: 1

   * - Motion
     - Meaning (and the net force it needs)
   * - ``rest`` (also ``floating``, ``hovering``)
     - Not moving: balanced.
   * - ``constant-right`` (or ``-left``, ``-up``, ``-down``)
     - A steady speed in that direction: balanced.
   * - ``terminal``
     - Falling at terminal velocity: balanced.
   * - ``speeding-right`` (or ``falling`` = ``speeding-down``)
     - Speeding up in that direction: net force in that direction.
   * - ``slowing-right``
     - Still moving right but slowing down: net force to the left.
   * - ``starting-right``
     - Starting to move right from rest: net force to the right.
   * - ``moving-right``
     - | Moving right; the change is not given (for ``:mode: analyse``, where the student
       | works it out). In build mode use one of the others.
   * - ``constant-down-slope``, ``speeding-up-slope`` ...
     - | For an object on a ramp, any of the above with ``up-slope`` or ``down-slope`` (e.g.
       | ``starting-down-slope``). The net force needed is along the slope.

Built-in scenarios
^^^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 26 10 64
   :header-rows: 1

   * - Name
     - Year
     - Scenario
   * - ``book-on-table``
     - 7
     - A book resting on a table (gravity = normal, balanced).
   * - ``box-pushed-steady``
     - 7
     - A box pushed at a steady speed (push = friction, gravity = normal).
   * - ``box-pushed-faster``
     - 7
     - The push is made bigger, so the box speeds up (push > friction).
   * - ``toy-car-speeding``
     - 7
     - A wind-up toy car speeding up (thrust > friction).
   * - ``toy-car-coasting``
     - 7
     - The toy car coasting to a stop (only friction across - no forward force!).
   * - ``floating-boat``
     - 7
     - A boat floating still (gravity = buoyancy).
   * - ``sinking-stone``
     - 7
     - A stone sinking faster and faster (gravity > buoyancy).
   * - ``skydiver-jump``
     - 7
     - A skydiver just after jumping (gravity > air resistance).
   * - ``parachute-terminal``
     - 7
     - A parachutist at terminal velocity (gravity = air resistance).
   * - ``hanging-mass``
     - 7
     - A mass hanging from a string (gravity = tension).
   * - ``ball-thrown-up``
     - 7
     - A ball going up after it is thrown (only downward forces - no upward force!).
   * - ``cyclist-steady``
     - 7
     - A cyclist at a steady speed (driving force = air resistance + friction).
   * - ``car-cruising``
     - 10
     - A 1000 kg car at a steady speed (driving force 500 N = 300 N + 200 N).
   * - ``rocket-liftoff``
     - 10
     - An 80 kg rocket: thrust 1200 N, weight 800 N → 400 N up, 5 m/s².
   * - ``car-braking``
     - 10
     - A 1000 kg car braking: 2500 N + 500 N backwards → 3 m/s² backwards.
   * - ``tug-of-war``
     - 10
     - A 10 kg box pushed 80 N right and 50 N left → 3 m/s² right.
   * - ``parachute-opening``
     - 10
     - An 80 kg skydiver just after the parachute opens: air resistance 1200 N > weight 800 N, so it slows down while still falling.
   * - ``plane-cruising``
     - 10
     - A 50 000 kg plane in level flight (lift = weight, thrust = drag).
   * - ``lift-off-crate``
     - 10
     - A crane lifting a 200 kg crate: tension 2400 N, weight 2000 N → 2 m/s² up.
   * - ``pulley-balanced``
     - 7
     - Two equal masses hanging still on a pulley (tension = gravity on each).
   * - ``table-pulley-steady``
     - 7
     - A hanging mass pulls a block across a rough table at a steady speed (tension = friction).
   * - ``pulley-system-2``
     - 7
     - A 100 N load on a single moving pulley: 2 rope sections of 50 N each.
   * - ``pulley-system-4``
     - 7
     - A 400 N load lifted at a steady speed by 4 rope sections of 100 N each.
   * - ``ramp-at-rest``
     - 10
     - A 10 kg box at rest on a 30° ramp: normal 86.6 N, friction 50 N up the slope.
   * - ``ramp-smooth``
     - 10
     - The box on a smooth ramp: 50 N down the slope → 5 m/s².
   * - ``ramp-sliding-steady``
     - 10
     - The box sliding down a rough ramp at a steady speed (friction 50 N up the slope).
   * - ``ramp-pulled-up``
     - 10
     - Pulled up the ramp at a steady speed: tension 80 N = 50 N (weight along the slope) + 30 N friction.
   * - ``atwood``
     - 10
     - 2 kg and 3 kg masses on a pulley: tension 24 N → 2 m/s² (A up, B down).
   * - ``table-pulley-smooth``
     - 10
     - A 3 kg block on a smooth table pulled by a 1 kg mass: tension 7.5 N → 2.5 m/s².
   * - ``ramp-pulley``
     - 10
     - A 2 kg block on a smooth 30° ramp pulled up by a 3 kg hanging mass: tension 18 N → 4 m/s².
   * - ``ramp-pulley-steady``
     - 10
     - A 4 kg block pulled up a rough ramp at a steady speed by a 3 kg mass (friction 10 N).
   * - ``pulley-system-3-lift``
     - 10
     - A 30 kg load with 3 rope sections of 120 N: 360 N up, 300 N down → 2 m/s² up.
   * - ``electromagnet-hover``
     - 7
     - A steel block hovering still under an electromagnet (magnetic force = gravity, both non-contact).
   * - ``electromagnet-lift``
     - 7
     - The current is turned up: magnetic force 25 N > gravity 15 N, so the block starts to rise.
   * - ``van-de-graaff-hover``
     - 7
     - A foil tin hovering above a Van de Graaff dome (like charges repel: electrostatic = gravity).
   * - ``charged-rod-hover``
     - 7
     - A foam ball hovering under a charged rod (unlike charges attract: electrostatic = gravity).
   * - ``maglev-cruise``
     - 7
     - A maglev train at a steady speed: magnetic = gravity, thrust = air resistance (no friction).
   * - ``magnets-repel``
     - 7
     - Like poles facing: the magnet is pushed away to the right (magnetic 6 N > friction 2 N).
   * - ``magnets-attract``
     - 7
     - Unlike poles facing: the magnet is pulled to the left (magnetic 8 N > friction 2 N).

Options for the forces directive
--------------------------------------

.. list-table::
   :widths: 22 18 16 44
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - title (argument)
     - text
     - the scenario's title
     - Title shown above the diagram. ``:title:`` can be used instead.
   * - ``:mode:``
     - ``build``, ``analyse``, ``missing``, ``show``
     - ``build``
     - | **build**: students draw the diagram. **analyse**: the arrows are drawn; students work
       | out the net force, balanced or unbalanced, and the change in motion. **missing**: some
       | arrows are drawn; students add the force marked ``?``. **show**: the whole diagram is
       | drawn with no questions, the net force read-out showing and **▶ Test** on, for
       | explaining a diagram to the class.
   * - ``:year-level:``
     - 7 to 12
     - ``7`` (or the scenario's)
     - | 10 and above: the palette says *Weight* instead of *Gravity*, build mode checks the
       | sizes exactly, and with ``mass:`` the acceleration question is added.
   * - ``:counts:``
     - ``live``, ``check``, ``none``
     - | ``live`` (build),
       | ``check`` (missing),
       | ``none`` (analyse)
     - | When the net force read-out is shown: all the time, after Check, or never (it is still
       | shown with the answer).
   * - ``:values:``
     - ``exact``, ``relative``
     - | ``relative`` (Year 7 build),
       | ``exact`` (others)
     - | **relative**: in build mode only the balance matters (equal where it should be, bigger in
       | the right direction). **exact**: every force must be the size in the answer.
   * - ``:test-motion:``
     - flag
     - Off
     - Adds the **▶ Test** button that moves the object with the student's forces.
   * - ``:contact:``
     - flag
     - Off
     - Adds Contact / Non-contact buttons to each force, which are marked by Check.
   * - ``:components:``
     - ``button``, ``show``, ``none``
     - ``none``
     - | (Ramps only.) Draws dashed arrows for the parts of each upright force (e.g. the weight)
       | along the slope and at right angles to it, labelled with their sizes. **button** adds a
       | "Show components" button; **show** draws them from the start.
   * - ``:palette:``
     - force names
     - see below
     - | The forces students can add, e.g. ``:palette: gravity, normal, friction, push``. The
       | forces in the answer are always added. Default: gravity (or weight), normal, friction,
       | push, thrust, air resistance, buoyancy, tension and lift.
   * - ``:max:``
     - number (N)
     - 1.25 × the biggest force
     - The force drawn with the longest arrow (and the biggest size allowed).
   * - ``:step:``
     - number (N)
     - from the forces
     - How much − and + (and dragging) change a force, e.g. ``:step: 10``.
   * - ``:no-questions:``
     - flag
     - Off
     - Hides "Balanced or unbalanced?" (and "What happens to the motion?").
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button (e.g. for a test).
   * - ``:no-solution:``
     - flag
     - Off
     - Hides "Show answer" and the Answer key print choice.
   * - ``:no-badge:``
     - flag
     - Off
     - Hides the motion badge (e.g. *Constant speed →*) next to the description.
   * - ``:no-png:``
     - flag
     - Off
     - Hides the "Save PNG" button.

.. _forces-buttons:

| **Check**: Marks the diagram and the answers. Problems are listed, e.g. "A force is missing (look at the up and down forces)" or "Constant speed means balanced forces ...". Arrows and rows that are wrong are marked in red.
| **Hint**: One hint for the first problem, more specific than Check, e.g. "The table pushes up on the book: that is the normal (support) force."
| **Show answer**: Draws the correct arrows and fills in the answers.
| **Reset**: Back to the start (given and ``start:`` arrows stay).
| **▶ Test**: (``:test-motion:``) Moves the object using the student's arrows and says what happened. With two objects both move (the strings stretch with them).
| **Show components**: (``:components: button``) Shows the weight's parts along and at right angles to the slope.
| **Print ▾**: **Worksheet (blank)**: the object with space round it to draw the arrows by hand (given arrows are printed), a blank table (Force, Direction, Size, and Contact if ``:contact:``) and empty answers. **Current work**: the diagram as it is. **Answer key**: the correct arrows and answers. Printing does not change what is on the screen.
| **Save PNG**: Saves the diagram as a picture.
| **Full screen**: Fills the screen, with A− and A+ to make it bigger for the board.
| **Questions**: Put the directive inside an :doc:`activitygroup <activitygroup>` to follow it with questions that unlock when it is correct.

----

.. _forces-ex1:

Example 1: Draw the forces on a moving car
------------------------------------------

| A Year 7 build task. The sizes only need to be right relative to each other: constant speed means the forward and backward forces must be equal. ``:test-motion:`` adds **▶ Test**.

.. code-block:: rst

    .. forces:: Forces on a moving car
        :test-motion:

        scene: car
        motion: constant-right | A car drives at a steady 60 km/h on a flat road.
        down: gravity = 10000
        up: normal = 10000
        right: thrust = 500
        left: air-resistance = 300, friction = 200

.. forces:: Forces on a moving car
    :test-motion:

    scene: car
    motion: constant-right | A car drives at a steady 60 km/h on a flat road.
    down: gravity = 10000
    up: normal = 10000
    right: thrust = 500
    left: air-resistance = 300, friction = 200

----

.. _forces-ex2:

Example 2: A built-in scenario
------------------------------------------

| ``scenario:`` gives the scene, the description and the answer. A book at rest still has two forces on it - a classic misconception is to draw none, or only gravity.

.. code-block:: rst

    .. forces::

        scenario: book-on-table

.. forces::

    scenario: book-on-table

----

.. _forces-ex3:

Example 3: Contact and non-contact forces
------------------------------------------

| ``:contact:`` adds Contact / Non-contact buttons to every force. Here the palette is cut down with ``:palette:``.

.. code-block:: rst

    .. forces:: A floating boat
        :contact:
        :palette: gravity, normal, buoyancy, friction, magnetic

        scenario: floating-boat

.. forces:: A floating boat
    :contact:
    :palette: gravity, normal, buoyancy, friction, magnetic

    scenario: floating-boat

----

.. _forces-ex4:

Example 4: Find the net force and predict the motion
-----------------------------------------------------

| ``:mode: analyse`` draws the arrows with their sizes. Students work out the net force, choose balanced or unbalanced, and say what happens to the motion.

.. code-block:: rst

    .. forces::
        :mode: analyse

        scenario: skydiver-jump
        motion: rest | A skydiver has just jumped. What happens next?

.. forces::
    :mode: analyse

    scenario: skydiver-jump
    motion: rest | A skydiver has just jumped. What happens next?

----

.. _forces-ex5:

Example 5: Year 10 - F = ma
------------------------------------------

| With ``:year-level: 10`` and a ``mass:``, students also calculate :math:`a = F_{net} \div m` and its direction. The built-in Year 10 scenarios have a mass.

.. code-block:: rst

    .. forces::
        :mode: analyse
        :year-level: 10

        scenario: rocket-liftoff
        motion: rest | An 80 kg model rocket is on the launch pad when its engine fires.

.. forces::
    :mode: analyse
    :year-level: 10

    scenario: rocket-liftoff
    motion: rest | An 80 kg model rocket is on the launch pad when its engine fires.

----

.. _forces-ex6:

Example 6: Some forces given
------------------------------------------

| ``!`` after a force draws it and locks it. Year 10 build mode checks the sizes, so the description gives the numbers.

.. code-block:: rst

    .. forces:: A car braking hard
        :year-level: 10
        :test-motion:

        scene: car
        motion: slowing-right | A 1000 kg car brakes hard. The brakes give 2500 N of friction and air resistance is 500 N.
        mass: 1000
        down: weight = 10000 !
        up: normal = 10000 !
        left: braking = 2500, air-resistance = 500

.. forces:: A car braking hard
    :year-level: 10
    :test-motion:

    scene: car
    motion: slowing-right | A 1000 kg car brakes hard. The brakes give 2500 N of friction and air resistance is 500 N.
    mass: 1000
    down: weight = 10000 !
    up: normal = 10000 !
    left: braking = 2500, air-resistance = 500

----

.. _forces-ex7:

Example 7: Missing force challenge
------------------------------------------

| ``:mode: missing`` draws every force except the ones marked ``?``. The ``goal:`` says what the missing force must do; students add it with the right direction and size.

.. code-block:: rst

    .. forces:: The missing force
        :mode: missing

        scene: push-box
        motion: speeding-right
        goal: Make the crate speed up to the right with a net force of 60 N.
        down: gravity = 500
        up: normal = 500
        left: friction = 40
        right: push = 100 ?

.. forces:: The missing force
    :mode: missing

    scene: push-box
    motion: speeding-right
    goal: Make the crate speed up to the right with a net force of 60 N.
    down: gravity = 500
    up: normal = 500
    left: friction = 40
    right: push = 100 ?

----

.. _forces-ex8:

Example 8: Fix the mistake
------------------------------------------

| ``start:`` gives a wrong diagram to fix: here a parachutist at terminal velocity with gravity bigger than air resistance (the speed would keep going up).

.. code-block:: rst

    .. forces:: What is wrong with this diagram?

        scenario: parachute-terminal
        start: gravity = 700 down, air-resistance = 400 up

.. forces:: What is wrong with this diagram?

    scenario: parachute-terminal
    start: gravity = 700 down, air-resistance = 400 up

----

.. _forces-ex9:

Example 9: The parachute misconception
------------------------------------------

| Just after the parachute opens, air resistance is bigger than the weight, so the net force is **up** - but the skydiver is still moving **down**, just slowing down. Many students choose "goes up".

.. code-block:: rst

    .. forces::
        :mode: analyse
        :year-level: 10
        :test-motion:

        scenario: parachute-opening
        motion: moving-down | An 80 kg skydiver opens the parachute. Just after it opens, the air resistance is 1200 N.

.. forces::
    :mode: analyse
    :year-level: 10
    :test-motion:

    scenario: parachute-opening
    motion: moving-down | An 80 kg skydiver opens the parachute. Just after it opens, the air resistance is 1200 N.

----

.. _forces-ex10:

Example 10: Questions after the diagram
------------------------------------------

| Inside an :doc:`activitygroup <activitygroup>`, the questions unlock when the diagram is correct.

.. code-block:: rst

    .. activitygroup::
        :reveal: check

        .. forces::

            scenario: toy-car-coasting

        .. multichoice::

            The toy car is still moving to the right. Why is there no force to the right?

            [ ] The force to the right has run out | Incorrect. A moving object does not carry a force with it.
            [x] Nothing is pushing it - it keeps moving, and friction slows it down | Correct. A force is needed to change motion, not to keep it.
            [ ] Friction acts to the right | Incorrect. Friction acts against the motion.

.. activitygroup::
    :reveal: check

    .. forces::

        scenario: toy-car-coasting

    .. multichoice::

        The toy car is still moving to the right. Why is there no force to the right?

        [ ] The force to the right has run out | Incorrect. A moving object does not carry a force with it.
        [x] Nothing is pushing it - it keeps moving, and friction slows it down | Correct. A force is needed to change motion, not to keep it.
        [ ] Friction acts to the right | Incorrect. Friction acts against the motion.

----

.. _forces-ex11:

Example 11: A box on a ramp
------------------------------------------

| The weight acts straight down; the normal force acts at right angles to the slope; friction acts along it. ``:components: button`` lets students see the weight split into :math:`W \sin\theta` and :math:`W \cos\theta`.

.. code-block:: rst

    .. forces::
        :components: button
        :test-motion:

        scenario: ramp-at-rest

.. forces::
    :components: button
    :test-motion:

    scenario: ramp-at-rest

| Analysing a smooth ramp (Year 10): the net force is 50 N down the slope and 0 N at right angles to it.

.. code-block:: rst

    .. forces::
        :mode: analyse
        :components: show

        scenario: ramp-smooth
        motion: rest | A 10 kg box is let go on a smooth 30° ramp. Its weight is 100 N.

.. forces::
    :mode: analyse
    :components: show

    scenario: ramp-smooth
    motion: rest | A 10 kg box is let go on a smooth 30° ramp. Its weight is 100 N.

----

.. _forces-ex12:

Example 12: Two masses and a pulley
------------------------------------------

| Each mass has its own forces. Lines for one mass start with its letter. Students draw both diagrams; the string pulls up on each mass with the same tension.

.. code-block:: rst

    .. forces:: Two masses on a pulley
        :year-level: 10
        :test-motion:

        scene: pulley
        A motion: starting-up
        B motion: starting-down | A 2 kg mass (A) and a 3 kg mass (B) are let go. The tension is 24 N.
        mass: A = 2, B = 3
        A down: weight = 20
        A up: tension = 24
        B down: weight = 30
        B up: tension = 24

.. forces:: Two masses on a pulley
    :year-level: 10
    :test-motion:

    scene: pulley
    A motion: starting-up
    B motion: starting-down | A 2 kg mass (A) and a 3 kg mass (B) are let go. The tension is 24 N.
    mass: A = 2, B = 3
    A down: weight = 20
    A up: tension = 24
    B down: weight = 30
    B up: tension = 24

| A block on a table, as a missing force task:

.. code-block:: rst

    .. forces::
        :mode: missing

        scene: table-pulley
        A motion: constant-right
        B motion: constant-down
        goal: Add the force on A that makes it slide at a steady speed.
        A down: gravity = 40
        A up: normal = 40
        A right: tension = 10
        A left: friction = 10 ?
        B down: gravity = 10
        B up: tension = 10

.. forces::
    :mode: missing

    scene: table-pulley
    A motion: constant-right
    B motion: constant-down
    goal: Add the force on A that makes it slide at a steady speed.
    A down: gravity = 40
    A up: normal = 40
    A right: tension = 10
    A left: friction = 10 ?
    B down: gravity = 10
    B up: tension = 10

----

.. _forces-ex13:

Example 13: Pulled up a ramp by a hanging mass
-----------------------------------------------

| ``scene: ramp-pulley`` joins the two: block A on the ramp uses the slope directions (the tension acts **up the slope**, along the string), and mass B uses up and down.

.. code-block:: rst

    .. forces::
        :test-motion:
        :components: button

        scenario: ramp-pulley

.. forces::
    :test-motion:
    :components: button

    scenario: ramp-pulley

----

.. _forces-ex14:

Example 14: A multiple pulley system
------------------------------------------

| ``scene: block-and-tackle`` with ``strands: 4``: four sections of one rope hold up the load, so there are four tension arrows, each a quarter of the weight. Check says so if a student draws one big tension arrow instead, or sections of different sizes (it is one rope, so every section has the same tension).
| **Mechanical advantage**: the tension in the rope is also the pull on the free end, so a person pulling with 100 N holds up a 400 N load - a force 4 times bigger. The trade-off is distance: to lift the load 1 m, 4 m of rope must be pulled through. (Compare the :doc:`lever <lever>` directive.)

.. code-block:: rst

    .. forces::
        :test-motion:

        scenario: pulley-system-4

.. forces::
    :test-motion:

    scenario: pulley-system-4

| Your own: 3 sections and a 240 N load. Pulling the free end with just 80 N holds up the 240 N load (3 times the force), but 3 m of rope must be pulled to lift it 1 m.

.. code-block:: rst

    .. forces:: How much does each rope section pull?
        :mode: missing

        scene: block-and-tackle
        strands: 3
        motion: rest
        goal: Add the three tension forces that hold the 240 N load still.
        down: gravity = 240
        up: tension = 80 ?, tension = 80 ?, tension = 80 ?

.. forces:: How much does each rope section pull?
    :mode: missing

    scene: block-and-tackle
    strands: 3
    motion: rest
    goal: Add the three tension forces that hold the 240 N load still.
    down: gravity = 240
    up: tension = 80 ?, tension = 80 ?, tension = 80 ?

----

.. _forces-ex15:

Example 15: Non-contact forces
------------------------------------------

| The non-contact scenes make magnetic and electrostatic forces visible: the object hovers with nothing touching it, so both forces on it are non-contact. ``:contact:`` asks students to sort them.

.. code-block:: rst

    .. forces:: A steel block under an electromagnet
        :contact:
        :test-motion:
        :palette: gravity, magnetic, normal, electrostatic, tension

        scenario: electromagnet-hover

.. forces:: A steel block under an electromagnet
    :contact:
    :test-motion:
    :palette: gravity, magnetic, normal, electrostatic, tension

    scenario: electromagnet-hover

| Bar magnets on a table mix both kinds: magnetic force and gravity (non-contact) with the normal force and friction (contact). ``poles: attract`` turns the fixed magnet round.

.. code-block:: rst

    .. forces:: Unlike poles attract
        :contact:
        :test-motion:

        scene: bar-magnets
        poles: attract
        motion: starting-left | The fixed magnet's N pole faces this magnet's S pole... which way will it slide?
        down: gravity = 10
        up: normal = 10
        left: magnetic = 8
        right: friction = 2

.. forces:: Unlike poles attract
    :contact:
    :test-motion:

    scene: bar-magnets
    poles: attract
    motion: starting-left | The fixed magnet's N pole faces this magnet's S pole... which way will it slide?
    down: gravity = 10
    up: normal = 10
    left: magnetic = 8
    right: friction = 2

----

.. _forces-ex16:

Example 16: Explaining a diagram (show mode)
---------------------------------------------

| ``:mode: show`` draws the finished diagram, with the net force read-out and **▶ Test**, and no questions - for talking through on the board. ``env: space`` changes the surroundings: far from any planet there is no gravity or air, so the engine's thrust is the only force (with the engine off, the rocket would coast at a steady speed with no forces at all).

.. code-block:: rst

    .. forces:: A rocket firing its engine in deep space
        :mode: show

        scene: rocket
        env: space
        motion: starting-up | Far out in space there is no gravity and no air. The engine fires.
        up: thrust = 500

.. forces:: A rocket firing its engine in deep space
    :mode: show

    scene: rocket
    env: space
    motion: starting-up | Far out in space there is no gravity and no air. The engine fires.
    up: thrust = 500

----

.. _forces-ideas:

Lesson ideas
-------------------

These use the options above. Each one can be copied into a lesson page. For complete worked lessons, see :doc:`Year 7 Science: Forces and Motion <../lesson/year7_forces>` and :doc:`Year 10 Physics: Newton's Laws, Forces, and Inclined Planes <../lesson/year10_forces>`.

**1. Year 7: balanced or unbalanced?**

| Steady, speeding up and coasting to a stop. Students see that the *speed* is not what needs a force - the *change* in speed is. (The coasting toy car has no forward force at all.)

.. code-block:: rst

    .. forces::
        :test-motion:

        scenario: box-pushed-steady

    .. forces::
        :test-motion:

        scenario: box-pushed-faster

    .. forces::
        :test-motion:

        scenario: toy-car-coasting

.. forces::
    :test-motion:

    scenario: box-pushed-steady

.. forces::
    :test-motion:

    scenario: box-pushed-faster

.. forces::
    :test-motion:

    scenario: toy-car-coasting

**2. Year 7: the skydiver story**

| Three stages of a skydive in order. Students build each diagram and watch the forces change.

.. code-block:: rst

    .. forces:: 1. Just after jumping

        scenario: skydiver-jump

    .. forces:: 2. Falling at terminal velocity
        :palette: gravity, air-resistance, lift, thrust

        scene: skydiver
        motion: terminal
        down: gravity = 700
        up: air-resistance = 700

    .. forces:: 3. Parachute open, at a new steady speed

        scenario: parachute-terminal

.. forces:: 1. Just after jumping

    scenario: skydiver-jump

.. forces:: 2. Falling at terminal velocity
    :palette: gravity, air-resistance, lift, thrust

    scene: skydiver
    motion: terminal
    down: gravity = 700
    up: air-resistance = 700

.. forces:: 3. Parachute open, at a new steady speed

    scenario: parachute-terminal

**3. Year 10: F = ma practice**

| Analyse three situations, with no hints. After Check, **▶ Test** shows the motion the forces cause.

.. code-block:: rst

    .. forces::
        :mode: analyse
        :year-level: 10
        :no-hints:
        :test-motion:

        scenario: tug-of-war
        motion: rest

    .. forces::
        :mode: analyse
        :year-level: 10
        :no-hints:
        :test-motion:

        scenario: car-braking
        motion: moving-right

    .. forces::
        :mode: analyse
        :year-level: 10
        :no-hints:
        :test-motion:

        scenario: lift-off-crate
        motion: rest

.. forces::
    :mode: analyse
    :year-level: 10
    :no-hints:
    :test-motion:

    scenario: tug-of-war
    motion: rest

.. forces::
    :mode: analyse
    :year-level: 10
    :no-hints:
    :test-motion:

    scenario: car-braking
    motion: moving-right

.. forces::
    :mode: analyse
    :year-level: 10
    :no-hints:
    :test-motion:

    scenario: lift-off-crate
    motion: rest

**4. Year 10: ramps and pulleys**

| From one object to two. Students analyse the ramp, then draw the two pulley diagrams.

.. code-block:: rst

    .. forces::
        :mode: analyse
        :components: button

        scenario: ramp-smooth
        motion: rest

    .. forces::

        scenario: atwood

    .. forces::
        :test-motion:

        scenario: ramp-pulley-steady

.. forces::
    :mode: analyse
    :components: button

    scenario: ramp-smooth
    motion: rest

.. forces::

    scenario: atwood

.. forces::
    :test-motion:

    scenario: ramp-pulley-steady

----

.. _forces-gallery:

Scene gallery
-------------------

| Every scene, drawn with a built-in scenario in ``:mode: show`` (press **▶ Test** on any of them). Each one is made like this:

.. code-block:: rst

    .. forces::
        :mode: show

        scenario: book-on-table

Everyday scenes
^^^^^^^^^^^^^^^

**A box** - ``scene: box`` (``scenario: tug-of-war``)

.. forces::
    :mode: show

    scenario: tug-of-war

**A person pushing a box** - ``scene: push-box`` (``scenario: box-pushed-steady``)

.. forces::
    :mode: show

    scenario: box-pushed-steady

**A book on a table** - ``scene: book`` (``scenario: book-on-table``)

.. forces::
    :mode: show

    scenario: book-on-table

**A car** - ``scene: car`` (``scenario: car-cruising``)

.. forces::
    :mode: show

    scenario: car-cruising

**A cyclist** - ``scene: cyclist`` (``scenario: cyclist-steady``)

.. forces::
    :mode: show

    scenario: cyclist-steady

**A skydiver** - ``scene: skydiver`` (``scenario: skydiver-jump``)

.. forces::
    :mode: show

    scenario: skydiver-jump

**A parachutist** - ``scene: parachutist`` (``scenario: parachute-terminal``)

.. forces::
    :mode: show

    scenario: parachute-terminal

**A rocket** - ``scene: rocket`` (``scenario: rocket-liftoff``)

.. forces::
    :mode: show

    scenario: rocket-liftoff

**A plane** - ``scene: plane`` (``scenario: plane-cruising``)

.. forces::
    :mode: show

    scenario: plane-cruising

**A ball** - ``scene: ball`` (``scenario: ball-thrown-up``)

.. forces::
    :mode: show

    scenario: ball-thrown-up

**A floating boat** - ``scene: boat`` (``scenario: floating-boat``)

.. forces::
    :mode: show

    scenario: floating-boat

**A stone under water** - ``scene: stone`` (``scenario: sinking-stone``)

.. forces::
    :mode: show

    scenario: sinking-stone

**A hanging mass** - ``scene: hanging`` (``scenario: hanging-mass``)

.. forces::
    :mode: show

    scenario: hanging-mass

Ramps and pulleys
^^^^^^^^^^^^^^^^^

**A box on a ramp** - ``scene: ramp`` (``scenario: ramp-at-rest``)

.. forces::
    :mode: show

    scenario: ramp-at-rest

**Two masses on a pulley** - ``scene: pulley`` (``scenario: atwood``)

.. forces::
    :mode: show

    scenario: atwood

**A block on a table pulled by a hanging mass** - ``scene: table-pulley`` (``scenario: table-pulley-smooth``)

.. forces::
    :mode: show

    scenario: table-pulley-smooth

**A block pulled up a ramp by a hanging mass** - ``scene: ramp-pulley`` (``scenario: ramp-pulley``)

.. forces::
    :mode: show

    scenario: ramp-pulley

**A multiple pulley system** - ``scene: block-and-tackle`` (``scenario: pulley-system-4``)

.. forces::
    :mode: show

    scenario: pulley-system-4

Non-contact scenes
^^^^^^^^^^^^^^^^^^

**An electromagnet** - ``scene: electromagnet`` (``scenario: electromagnet-hover``)

.. forces::
    :mode: show

    scenario: electromagnet-hover

**A Van de Graaff generator** - ``scene: van-de-graaff`` (``scenario: van-de-graaff-hover``)

.. forces::
    :mode: show

    scenario: van-de-graaff-hover

**A charged rod** - ``scene: charged-rod`` (``scenario: charged-rod-hover``)

.. forces::
    :mode: show

    scenario: charged-rod-hover

**A maglev train** - ``scene: maglev`` (``scenario: maglev-cruise``)

.. forces::
    :mode: show

    scenario: maglev-cruise

**Two bar magnets** - ``scene: bar-magnets`` (``scenario: magnets-repel``)

.. forces::
    :mode: show

    scenario: magnets-repel
