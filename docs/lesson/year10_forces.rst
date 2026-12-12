============================================================
Year 10 Physics: Newton's Laws, Forces, and Inclined Planes
============================================================

.. admonition:: Learning Intentions
   :class: note

   By the end of this lesson, you will be able to:

   * **Apply** **Newton's First Law** (inertia) to explain why objects remain at rest or move at a constant velocity when :math:`F_{\text{net}} = 0`.
   * **Calculate** net force, acceleration, and deceleration using **Newton's Second Law** (:math:`F_{\text{net}} = ma`) and weight (:math:`W = mg`).
   * **Resolve** weight into components **parallel** (:math:`W \sin\theta`) and **perpendicular** (:math:`W \cos\theta`) to an inclined plane (ramp) using trigonometry.
   * **Draw and analyse** exact force diagrams for horizontal motion, vertical motion, angled ramps at multiple angles, and connected pulley systems.

.. note::

   Throughout this lesson, take gravitational field strength as :math:`g = 10\text{ m/s}^2`, so weight is :math:`W = m \times 10\text{ N}`.

----

Key Formulas & Vocabulary
-------------------------

.. list-table::
   :widths: 28 24 48
   :header-rows: 1

   * - Quantity / Law
     - Formula
     - Meaning
   * - **Weight**
     - :math:`W = mg`
     - Gravitational force on a mass :math:`m` (kg) in newtons (N).
   * - **Newton's First Law**
     - :math:`F_{\text{net}} = 0 \Rightarrow a = 0`
     - An object stays at rest or moves at a constant velocity unless acted on by an unbalanced force.
   * - **Newton's Second Law**
     - :math:`F_{\text{net}} = ma`, :math:`a = \dfrac{F_{\text{net}}}{m}`
     - Acceleration (:math:`\text{m/s}^2`) is proportional to net force and inversely proportional to mass.
   * - **Weight along a slope**
     - :math:`W_{\parallel} = W \sin\theta`
     - Component of weight pulling an object **down the slope**.
   * - **Weight into a slope**
     - :math:`W_{\perp} = W \cos\theta`
     - Component of weight pressing **into the slope**, balanced by the normal force (:math:`N = W \cos\theta`).
   * - **Tension in a connected string**
     - :math:`T_A = T_B`
     - A light inextensible string over a smooth pulley pulls both connected objects with the same tension and they share the same magnitude of acceleration.

Formula & Concept Check
^^^^^^^^^^^^^^^^^^^^^^^

.. cloze::
   :shuffle-lines:
   :instructions: Drag (or click) each term or expression into the matching gap.

   The gravitational force acting on an object of mass m is its @@weight (W = mg)@@.
   When the net force is zero, an object's acceleration is zero according to @@Newton's First Law@@.
   The acceleration of an object is found by dividing the net force by mass: @@a = F_net / m@@.
   On a ramp at angle θ, the component of weight acting down the slope is @@W sin θ@@.
   On a ramp at angle θ, the normal force acts perpendicular (away from the slope) and equals @@W cos θ@@.
   Two masses joined by one taut string over a smooth pulley experience the same @@tension@@.

----

Part 1: Newton's First Law — Equilibrium (:math:`F_{\text{net}} = 0`)
---------------------------------------------------------------------

In Year 10 **build mode**, every arrow must match the **exact size in newtons** described in the scenario. Notice that the palette uses **Weight** instead of **Gravity**.

Example 1.1: A Car Cruising at 60 km/h
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 1000 kg car drives at a steady 60 km/h along a flat road. Its weight is 10 000 N, air resistance is 300 N, and rolling friction is 200 N. Draw all forces to exact scale.

.. forces:: Example 1.1 — Car cruising (exact Year 10 values)
   :year-level: 10
   :test-motion:

   scenario: car-cruising

Example 1.2: An Aeroplane in Level Flight
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 50 000 kg aeroplane cruises horizontally at a steady speed. Draw all four forces (weight = 500 000 N, thrust = 80 000 N).

.. forces:: Example 1.2 — Aeroplane cruising
   :year-level: 10
   :test-motion:

   scenario: plane-cruising

Example 1.3: A Maglev Train Cruising With Zero Friction
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 2000 kg maglev train hovers above its magnetic track (weight = 20 000 N) and glides at a constant velocity with 1500 N of thrust balanced solely by air resistance.

.. forces:: Example 1.3 — Maglev train in equilibrium
   :year-level: 10
   :test-motion:
   :palette: weight, magnetic, thrust, air-resistance, friction, normal

   scene: maglev
   motion: constant-right | A 2000 kg maglev train hovers above its track and glides at a steady speed. Thrust is 1500 N and friction is zero.
   mass: 2000
   down: weight = 20000
   up: magnetic = 20000
   right: thrust = 1500
   left: air-resistance = 1500

----

Part 2: Newton's Second Law — :math:`F_{\text{net}} = ma`
---------------------------------------------------------

When forces are unbalanced, the object accelerates in the **direction of the net force**:

.. math::

   a = \frac{F_{\text{net}}}{m}

* If :math:`F_{\text{net}}` is in the **same direction** as velocity, the object **speeds up**.
* If :math:`F_{\text{net}}` is in the **opposite direction** to velocity, the object **slows down (decelerates)**.

Example 2.1: Rocket Lift-Off (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Calculate the net force and upward acceleration of an 80 kg model rocket at lift-off.

.. forces:: Example 2.1 — Rocket lift-off
   :mode: analyse
   :year-level: 10
   :test-motion:

   scenario: rocket-liftoff
   motion: rest | An 80 kg model rocket is on the launch pad when its engine fires with 1200 N of thrust.

Example 2.2: Opposing Pushes on a Crate (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.2 — Two pushes on a 10 kg box
   :mode: analyse
   :year-level: 10
   :test-motion:

   scenario: tug-of-war
   motion: rest | Two students push a stationary 10 kg box from opposite sides: 80 N right and 50 N left (negligible friction).

Example 2.3: A Car Braking Hard (Build with Given Vertical Forces)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Weight (10 000 N) and the normal force (10 000 N) are locked in place. Add the braking force (2500 N) and air resistance (500 N), then check the deceleration (:math:`a = 3\text{ m/s}^2` to the left).

.. forces:: Example 2.3 — Braking car
   :year-level: 10
   :test-motion:

   scene: car
   motion: slowing-right | A 1000 kg car brakes hard. Braking friction is 2500 N and air resistance is 500 N.
   mass: 1000
   down: weight = 10000 !
   up: normal = 10000 !
   left: braking = 2500, air-resistance = 500

Example 2.4: Crane Lifting a Crate (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.4 — Lifting a 200 kg crate
   :mode: analyse
   :year-level: 10
   :test-motion:

   scenario: lift-off-crate
   motion: rest | A crane lifts a 200 kg crate from rest with 2400 N of cable tension.

Example 2.5: Opening the Parachute — Upward Acceleration While Falling
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Complete the analysis of the 80 kg skydiver right after the parachute opens, then answer the conceptual check.

.. activitygroup::
   :title: Activity 2.5 — Deceleration during a skydive
   :reveal: check

   .. forces:: Opening the parachute
      :mode: analyse
      :year-level: 10
      :test-motion:

      scenario: parachute-opening
      motion: moving-down | An 80 kg skydiver opens the parachute. Just after it opens, air resistance is 1200 N and weight is 800 N.

   .. multichoice::

      The net force is 400 N **upwards**, giving an acceleration of :math:`5\text{ m/s}^2` **upwards**. What does the skydiver actually do?

      [ ] Immediately reverses direction and rises upwards | Incorrect. An upward acceleration on a downward-moving object reduces its downward speed.
      [x] Continues moving downwards, but slows down rapidly at 5 m/s² | Correct! Acceleration opposite to velocity produces deceleration.
      [ ] Falls at a constant speed of 5 m/s | Incorrect. Constant speed only occurs when net force = 0 N.

----

Part 3: Angled Diagrams & Trigonometry — Inclined Planes (Ramps)
----------------------------------------------------------------

On an inclined plane tilted at angle :math:`\theta` to the horizontal:

* **Weight** (:math:`W = mg`) always acts **straight down** (vertically).
* The **normal force** (:math:`N`) always acts **perpendicular (away)** from the ramp surface — **never** straight up!
* **Friction** (:math:`f`) and **tension** (:math:`T`) act **along** the ramp (``up-slope`` or ``down-slope``).

To find the net force along the ramp, split weight :math:`W` into a right-angled triangle aligned with the slope:

.. math::

   W_{\parallel} = W \sin\theta \quad (\text{down-slope})

.. math::

   W_{\perp} = W \cos\theta \quad (\text{into-slope}) \implies N = W \cos\theta \quad (\text{away from slope})

.. list-table:: Handy Trigonometry Reference Table
   :widths: 16 14 14 14 14 14 14
   :header-rows: 1

   * - Function
     - :math:`20^\circ`
     - :math:`30^\circ`
     - :math:`37^\circ`
     - :math:`45^\circ`
     - :math:`53^\circ`
     - :math:`60^\circ`
   * - :math:`\sin\theta`
     - 0.342
     - 0.500
     - 0.602
     - 0.707
     - 0.799
     - 0.866
   * - :math:`\cos\theta`
     - 0.940
     - 0.866
     - 0.799
     - 0.707
     - 0.602
     - 0.500

.. tip::

   **Worked example** (:math:`30^\circ` ramp, 10 kg box):

   * Weight: :math:`W = 10 \times 10 = 100\text{ N}` straight down.
   * Parallel component: :math:`W_{\parallel} = 100 \sin 30^\circ = 50.0\text{ N}` down-slope.
   * Perpendicular component: :math:`W_{\perp} = 100 \cos 30^\circ = 86.6\text{ N}` into-slope, so :math:`N = 86.6\text{ N}` away from the slope.
   * If the ramp is **smooth** (no friction), :math:`F_{\text{net}} = 50.0\text{ N}` down-slope, so :math:`a = \dfrac{50.0}{10} = 5.0\text{ m/s}^2` down-slope!

Example 3.1: Box at Rest on a :math:`30^\circ` Ramp (Components Shown)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

The dashed arrows show :math:`W \sin 30^\circ = 50\text{ N}` and :math:`W \cos 30^\circ = 86.6\text{ N}`. Draw weight (straight down), the normal force (``away``), and the static friction (``up-slope``) that keeps the 10 kg box at rest.

.. forces:: Example 3.1 — Box at rest on a 30° ramp
   :year-level: 10
   :components: show
   :test-motion:

   scenario: ramp-at-rest

Example 3.2: Smooth :math:`30^\circ` Ramp — Calculating Acceleration (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

There is no friction on this smooth :math:`30^\circ` ramp. Use the resolved weight components to find the net force and acceleration down the slope.

.. forces:: Example 3.2 — Smooth 30° ramp
   :mode: analyse
   :year-level: 10
   :components: show
   :test-motion:

   scenario: ramp-smooth
   motion: rest | A 10 kg box is released on a smooth (frictionless) 30° ramp. Its weight is 100 N.

Example 3.3: Rough :math:`37^\circ` Ramp — Accelerating Down-Slope (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 10 kg box (:math:`W = 100\text{ N}`) is released on a rough :math:`37^\circ` ramp where friction is 20.2 N up the slope. Click **Show components** if you want to check your trig (:math:`100 \sin 37^\circ = 60.2\text{ N}`, :math:`100 \cos 37^\circ = 79.9\text{ N}`), then calculate :math:`F_{\text{net}}` and :math:`a`.

.. forces:: Example 3.3 — Rough 37° ramp (trig calculation)
   :mode: analyse
   :year-level: 10
   :components: button
   :test-motion:

   scene: ramp
   angle: 37
   motion: rest | A 10 kg box (weight 100 N) is released on a rough 37° ramp. Friction is 20.2 N up the slope.
   mass: 10
   down: weight = 100
   away: normal = 79.9
   up-slope: friction = 20.2

Example 3.4: Rough :math:`45^\circ` Ramp — Sliding at Constant Speed (Build)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 20 kg box (:math:`W = 200\text{ N}`) slides down a rough :math:`45^\circ` ramp at a **steady speed**. Calculate :math:`200 \sin 45^\circ` and :math:`200 \cos 45^\circ` (both :math:`141.4\text{ N}`!) and draw all three forces.

.. forces:: Example 3.4 — Constant speed on a 45° ramp
   :year-level: 10
   :components: button
   :test-motion:

   scene: ramp
   angle: 45
   motion: constant-down-slope | A 20 kg box (weight 200 N) slides down a rough 45° ramp at a steady speed. Use sin 45° = cos 45° = 0.707.
   mass: 20
   down: weight = 200
   away: normal = 141.4
   up-slope: friction = 141.4

Example 3.5: Pulling a Crate Up a :math:`20^\circ` Ramp at Steady Speed (Missing Force)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 25 kg crate (:math:`W = 250\text{ N}`) is pulled **up** a rough :math:`20^\circ` ramp at a steady speed. Friction acts **down** the slope at 34.5 N. Use :math:`W_{\parallel} = 250 \sin 20^\circ = 85.5\text{ N}` to calculate the exact rope tension needed!

.. forces:: Example 3.5 — Find the tension on a 20° ramp
   :mode: missing
   :year-level: 10
   :components: button
   :test-motion:

   scene: ramp
   angle: 20
   motion: constant-up-slope
   mass: 25
   goal: Weight is 250 N (250 sin 20° = 85.5 N) and friction is 34.5 N down-slope. Add the tension up the slope needed for a steady speed.
   down: weight = 250
   away: normal = 234.9
   down-slope: friction = 34.5
   up-slope: tension = 120 ?

Example 3.6: Steep Smooth :math:`53^\circ` Ramp (Build)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 5 kg box (:math:`W = 50\text{ N}`) slides down a steep, smooth (frictionless) :math:`53^\circ` ramp. Calculate the normal force using :math:`50 \cos 53^\circ = 30.1\text{ N}` and draw the diagram.

.. forces:: Example 3.6 — Smooth 53° ramp
   :year-level: 10
   :components: button
   :test-motion:

   scene: ramp
   angle: 53
   motion: speeding-down-slope | A 5 kg box (weight 50 N) slides down a smooth 53° ramp. Use cos 53° = 0.602 and sin 53° = 0.799.
   mass: 5
   down: weight = 50
   away: normal = 30.1

Example 3.7: Accelerating UP a :math:`30^\circ` Ramp (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A winch pulls a 10 kg box (:math:`W = 100\text{ N}`) up a rough :math:`30^\circ` ramp with 100 N of tension against 20 N of friction. Find the net force along the slope and the upward acceleration.

.. forces:: Example 3.7 — Accelerating up a 30° ramp
   :mode: analyse
   :year-level: 10
   :components: show
   :test-motion:

   scene: ramp
   angle: 30
   motion: rest | A 10 kg box (weight 100 N) on a rough 30° ramp is pulled up-slope by a 100 N cable against 20 N of friction.
   mass: 10
   down: weight = 100
   away: normal = 86.6
   up-slope: tension = 100
   down-slope: friction = 20

Example 3.8: Holding a Crate Still on a Steep :math:`60^\circ` Ramp (Missing Force)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 20 kg crate (:math:`W = 200\text{ N}`) sits at rest on a steep :math:`60^\circ` ramp. Use :math:`200 \sin 60^\circ = 173.2\text{ N}` to add the missing static friction force.

.. forces:: Example 3.8 — Static friction on a 60° ramp
   :mode: missing
   :year-level: 10
   :components: button
   :test-motion:

   scene: ramp
   angle: 60
   motion: rest
   mass: 20
   goal: Weight is 200 N (200 sin 60° = 173.2 N) and normal force is 100 N. Add the friction force needed to hold the crate at rest.
   down: weight = 200
   away: normal = 100
   up-slope: friction = 173.2 ?

Example 3.9: Fix the Classic Ramp Mistake (``start:``)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A student drew the normal force **straight up** (100 N) on a :math:`30^\circ` ramp! Fix the direction and size of the normal force so the diagram is physically correct.

.. forces:: Example 3.9 — Fix the normal force on a ramp
   :year-level: 10
   :components: button
   :test-motion:

   scenario: ramp-at-rest
   start: weight = 100 down, normal = 100 up, friction = 50 up-slope

----

Part 4: Connected Bodies — Pulleys and Ramp-Pulley Systems
----------------------------------------------------------

When two objects **A** and **B** are connected by a taut string over a smooth pulley:

* Both objects experience the **same tension** :math:`T` along the string.
* Both objects have the **same magnitude of acceleration** :math:`a`.
* Combine both masses to find the system acceleration: :math:`a = \dfrac{F_{\text{net, system}}}{m_A + m_B}`.

Example 4.1: Atwood Machine (Two Hanging Masses)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 2 kg mass (A) and a 3 kg mass (B) hang over a pulley and are released. The tension is 24 N. Draw both force diagrams and verify that both accelerate at :math:`2\text{ m/s}^2`.

.. forces:: Example 4.1 — Atwood machine
   :year-level: 10
   :test-motion:

   scenario: atwood

Example 4.2: Block on a Smooth Table Pulled by a Hanging Mass (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 4.2 — Smooth table pulley
   :mode: analyse
   :year-level: 10
   :test-motion:

   scenario: table-pulley-smooth
   motion: rest | A 3 kg block (A) on a smooth table is joined to a 1 kg hanging mass (B). The string tension is 7.5 N.

Example 4.3: Smooth :math:`30^\circ` Ramp-Pulley System (Build)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Block A (2 kg) sits on a smooth :math:`30^\circ` ramp, connected to a 3 kg hanging mass (B). Draw both force diagrams (tension = 18 N, :math:`a = 4\text{ m/s}^2`).

.. forces:: Example 4.3 — Smooth 30° ramp-pulley
   :year-level: 10
   :components: button
   :test-motion:

   scenario: ramp-pulley

Example 4.4: Rough :math:`30^\circ` Ramp-Pulley at Constant Speed (Build)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Block A (4 kg) is pulled up a rough :math:`30^\circ` ramp at a steady speed by a 3 kg hanging mass (B). Friction on A is 10 N.

.. forces:: Example 4.4 — Rough 30° ramp-pulley (steady speed)
   :year-level: 10
   :components: button
   :test-motion:

   scenario: ramp-pulley-steady

Example 4.5: Smooth :math:`37^\circ` Ramp-Pulley System (Analyse with Trig)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 5 kg block (A, :math:`W_A = 50\text{ N}`) on a smooth :math:`37^\circ` ramp (:math:`50 \sin 37^\circ = 30.1\text{ N}`, :math:`50 \cos 37^\circ = 39.9\text{ N}`) is pulled up the slope by a 5 kg hanging mass (B, :math:`W_B = 50\text{ N}`). The tension is 40 N. Calculate the net force and acceleration of both masses (:math:`a = 2\text{ m/s}^2`).

.. forces:: Example 4.5 — 37° ramp-pulley analysis
   :mode: analyse
   :year-level: 10
   :components: show
   :test-motion:

   scene: ramp-pulley
   angle: 37
   A motion: rest
   B motion: rest | A 5 kg block (A) on a smooth 37° ramp is joined to a 5 kg hanging mass (B). Tension is 40 N.
   mass: A = 5, B = 5
   A down: weight = 50
   A away: normal = 39.9
   A up-slope: tension = 40
   B down: weight = 50
   B up: tension = 40

Example 4.6: Multiple Pulley System — Accelerating a Load (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 30 kg load (weight 300 N) hangs from a 3-strand block and tackle. Each rope section pulls up with 120 N of tension. Find the net upward force and acceleration.

.. forces:: Example 4.6 — 3-strand block and tackle accelerating
   :mode: analyse
   :year-level: 10
   :test-motion:

   scenario: pulley-system-3-lift
   motion: rest | A 30 kg load (weight 300 N) hangs from 3 rope sections, each with 120 N of tension.

----

Part 5: Year 10 Mastery Check
-----------------------------

Hints and motion badges are turned off. Show all trigonometry and :math:`F_{\text{net}} = ma` steps on paper before checking!

Challenge 1: Required Tension to Accelerate Up a :math:`30^\circ` Ramp
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 10 kg box (:math:`W = 100\text{ N}`) is on a rough :math:`30^\circ` ramp with 10 N of friction acting down-slope. Add the exact tension up the slope needed to accelerate the box **up the slope** at :math:`2\text{ m/s}^2` (so :math:`F_{\text{net}} = 20\text{ N}` up-slope).

.. forces:: Mastery Challenge 1 — Target acceleration up a 30° ramp
   :mode: missing
   :year-level: 10
   :components: button
   :no-hints:
   :no-badge:
   :test-motion:

   scene: ramp
   angle: 30
   motion: starting-up-slope
   mass: 10
   goal: Accelerate the 10 kg box up the 30° ramp at 2 m/s² (net force 20 N up-slope). Friction is 10 N down-slope.
   down: weight = 100
   away: normal = 86.6
   down-slope: friction = 10
   up-slope: tension = 80 ?

Challenge 2: Analyse a Rough :math:`45^\circ` Ramp
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 10 kg box (:math:`W = 100\text{ N}`) is released on a rough :math:`45^\circ` ramp where friction is 20.7 N up the slope. Find the net force and acceleration down the slope.

.. forces:: Mastery Challenge 2 — Analyse a rough 45° ramp
   :mode: analyse
   :year-level: 10
   :components: button
   :no-hints:
   :no-badge:
   :test-motion:

   scene: ramp
   angle: 45
   motion: rest | A 10 kg box (weight 100 N) is released on a rough 45° ramp. Friction is 20.7 N up-slope.
   mass: 10
   down: weight = 100
   away: normal = 70.7
   up-slope: friction = 20.7

Challenge 3: Braking Force for a Target Deceleration
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

A 1000 kg car moving to the right experiences 500 N of air resistance. Add the exact braking force required to decelerate the car at :math:`4\text{ m/s}^2` to the left.

.. forces:: Mastery Challenge 3 — Braking for 4 m/s² deceleration
   :mode: missing
   :year-level: 10
   :no-hints:
   :no-badge:
   :test-motion:

   scene: car
   motion: slowing-right
   mass: 1000
   goal: Decelerate the 1000 kg car at 4 m/s² to the left (air resistance is 500 N left).
   down: weight = 10000
   up: normal = 10000
   left: air-resistance = 500, braking = 3500 ?

----

Lesson Summary
--------------

.. admonition:: Key Takeaways
   :class: tip

   * **Newton's First Law:** :math:`F_{\text{net}} = 0 \iff a = 0` (at rest or constant velocity).
   * **Newton's Second Law:** :math:`F_{\text{net}} = ma`; deceleration happens when :math:`F_{\text{net}}` opposes the direction of motion.
   * **Inclined Planes (Trigonometry):** Always resolve weight into :math:`W_{\parallel} = W \sin\theta` (down-slope) and :math:`W_{\perp} = W \cos\theta` (into-slope), with :math:`N = W \cos\theta` perpendicular to the ramp.
   * **Connected Pulleys:** Both bodies share the same rope tension :math:`T` and the same magnitude of acceleration :math:`a`.
