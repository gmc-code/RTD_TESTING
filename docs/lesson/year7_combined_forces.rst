==============================================================
Year 7 Science: Combined Forces, Net Force, and Motion
==============================================================

.. admonition:: Learning Intentions
   :class: note

   By the end of this lesson, you will be able to:

   * **Combine** multiple contact and non-contact forces acting on the same object to calculate the **net (resultant) force** in newtons (N).
   * **Distinguish** between **balanced forces** (net force = 0 N → no change in motion) and **unbalanced forces** (net force ≠ 0 N → acceleration or deceleration).
   * **Add** a missing balancing force, accelerating force, or decelerating force to achieve a specified motion.
   * **Predict** how an object's motion changes from a force diagram, including tackling common misconceptions (steady speed, coasting, and opening a parachute).

.. contents:: Lesson Contents
   :local:
   :depth: 2

----

Key Vocabulary
--------------

.. list-table::
   :widths: 26 74
   :header-rows: 1

   * - Term
     - Meaning
   * - **Net force (resultant force)**
     - The single overall force left after combining all forces acting on an object.
   * - **Balanced forces**
     - Opposite forces that cancel out (net force = 0 N), causing **no change** in motion (stays still OR keeps moving at a steady speed).
   * - **Unbalanced forces**
     - Forces that do not cancel out (net force ≠ 0 N), causing the object's motion to **change**.
   * - **Acceleration**
     - Speeding up (or starting to move from rest) when the net force acts **in the direction of motion**.
   * - **Deceleration**
     - Slowing down when the net force acts **opposite to the direction of motion**.
   * - **Terminal velocity**
     - The steady maximum falling speed reached when upward air resistance balances downward gravity.

Vocabulary Check
^^^^^^^^^^^^^^^^

.. cloze::
   :shuffle-lines:
   :instructions: Drag (or click) each term into the gap that matches its definition.

   The single overall force left after combining all forces on an object is the @@net force@@.
   When opposite forces cancel out to give 0 N and no change in motion, the forces are @@balanced forces@@.
   When forces do not cancel out and cause a change in speed or direction, they are @@unbalanced forces@@.
   Speeding up when the net force acts in the direction of motion is called @@acceleration@@.
   Slowing down when the net force acts opposite to the direction of motion is called @@deceleration@@.
   Falling at a steady speed because air resistance balances gravity is called @@terminal velocity@@.

Study Flashcards
^^^^^^^^^^^^^^^^

.. flashcards:: Combined Forces & Motion Flashcards
   :shuffle:
   :theme: sunset

   Balanced forces (at rest) | Net force = 0 N → a stationary object stays stationary.
   Balanced forces (moving) | Net force = 0 N → a moving object keeps moving at the exact same speed and direction.
   Forces in the same direction | Add their sizes together (e.g. 300 N left + 200 N left = 500 N left).
   Forces in opposite directions | Subtract the smaller from the larger; net force points in the direction of the larger force.
   Net force in the direction of motion | Causes acceleration (the object speeds up).
   Net force opposite to the direction of motion | Causes deceleration (the object slows down while still moving forward).
   Opening a parachute | Air resistance becomes larger than gravity, giving a net UPWARD force that slows the downward fall (it does NOT fly upwards).

----

Part 1: Balanced vs Unbalanced Forces
-------------------------------------

Real objects almost always have **both contact and non-contact forces** acting at the same time — for example, a cyclist has downward **gravity** (non-contact), upward **normal force** (contact), forward **driving force** (contact), and backward **friction + air resistance** (contact).

To predict motion, we check the **vertical** forces (up/down) and **horizontal** forces (left/right) separately:

* **Balanced (net force = 0 N):** No change in motion — stays still OR keeps moving at a **steady speed**.
* **Unbalanced (net force ≠ 0 N):** Motion changes — starts moving, **accelerates** (speeds up), **decelerates** (slows down), or changes direction.

Theory Check
^^^^^^^^^^^^

.. gapfill::
   :instructions: Choose the correct phrase from each dropdown.

   If a car drives along a straight road at a steady 60 km/h, the horizontal forces on it are @@balanced | unbalanced | zero@@. To find the net force when two forces act in the **same** direction, you @@add them together | subtract them | multiply them@@. If the net force acts in the **opposite** direction to a moving car, the car will @@decelerate (slow down) | accelerate (speed up) | instantly move backwards@@.

Classify Balanced vs Unbalanced Motion
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. classifying::
   :bins: Balanced forces (net = 0 N), Unbalanced forces (net ≠ 0 N)

   A book sitting still on a desk: Balanced forces (net = 0 N)
   A car cruising at a steady 80 km/h along a straight highway: Balanced forces (net = 0 N)
   A parachutist falling at a steady terminal velocity: Balanced forces (net = 0 N)
   A maglev train gliding at a constant speed above its track: Balanced forces (net = 0 N)
   A rocket lifting off from rest and speeding up: Unbalanced forces (net ≠ 0 N)
   A toy car coasting to a stop across a rough carpet: Unbalanced forces (net ≠ 0 N)
   A cyclist slamming on the brakes at a red light: Unbalanced forces (net ≠ 0 N)
   A stone dropped into a pond sinking faster and faster: Unbalanced forces (net ≠ 0 N)

Example 1.1: Combining Opposing Forces — A Steady Cyclist
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Both **air resistance** and **friction** act backwards, adding together to balance the forward **driving force**.

.. forces:: Example 1.1 — Cyclist at a steady speed
   :year-level: 7
   :test-motion:

   scenario: cyclist-steady

Example 1.2: Cruising Car (Vertical Forces Given)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Gravity and normal force are locked (`!`). Add thrust, air resistance, and friction so the car cruises at a steady 60 km/h.

.. forces:: Example 1.2 — Car cruising at 60 km/h
   :year-level: 7
   :test-motion:

   scene: car
   motion: constant-right | A car drives at a steady 60 km/h on a flat road. Gravity and the normal force are already shown.
   down: gravity = 10000 !
   up: normal = 10000 !
   right: thrust = 500
   left: air-resistance = 300, friction = 200

Example 1.3: Fix the Mistakes (`start:`)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Press **▶ Test** first to see what each starting diagram actually does, then fix the arrows!

.. forces:: Example 1.3a — Fix the steady-speed box
   :year-level: 7
   :test-motion:

   scene: push-box
   motion: constant-right | A box is pushed across a rough floor at a steady speed. Fix the mistake in the starting diagram.
   down: gravity = 300
   up: normal = 300
   right: push = 150
   left: friction = 150
   start: gravity = 300 down, normal = 300 up, push = 220 right, friction = 150 left

.. forces:: Example 1.3b — Fix the stone sinking at a steady speed
   :year-level: 7
   :test-motion:
   :palette: gravity, buoyancy, water-resistance, air-resistance, normal

   scene: stone
   motion: constant-down | A stone sinks through deep water at a steady speed. Add the missing upward contact force to balance it.
   down: gravity = 30
   up: buoyancy = 10, water-resistance = 20
   start: gravity = 30 down, buoyancy = 10 up

----

Part 2: One Force Drawn — Add the Balancing Force
-------------------------------------------------

In each diagram below, **1 force is already drawn in**. Add the single opposite force that balances it so the net force is **0 N**.

Example 2.1: Balance a Book on a Table
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.1 — Add the balancing normal force
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: book
   motion: rest
   goal: Gravity (25 N down) is already drawn. Add the balancing force so the book stays at rest on the table.
   down: gravity = 25
   up: normal = 25 ?

Example 2.2: Balance a Floating Boat
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.2 — Add the balancing buoyancy force
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: boat
   motion: floating
   goal: Gravity (2400 N down) is already drawn. Add the balancing upward force so the boat floats still on the water.
   down: gravity = 2400
   up: buoyancy = 2400 ?

Example 2.3: Balance a Hanging Mass
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.3 — Add the balancing tension force
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: hanging
   motion: rest
   goal: Gravity (60 N down) is already drawn. Add the balancing force in the string so the mass hangs still.
   down: gravity = 60
   up: tension = 60 ?

Example 2.4: Balance a Steel Block Under an Electromagnet
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.4 — Add the balancing magnetic force
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: electromagnet
   motion: hovering
   goal: Gravity (18 N down) is already drawn. Add the balancing non-contact force so the steel block hovers still.
   down: gravity = 18
   up: magnetic = 18 ?

Example 2.5: Balance a Parachutist at Terminal Velocity
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 2.5 — Add the balancing air resistance
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: parachutist
   motion: terminal
   goal: Gravity (750 N down) is already drawn. Add the balancing upward force so the parachutist falls at a steady speed.
   down: gravity = 750
   up: air-resistance = 750 ?

----

Part 3: Add an Unbalanced Force — Acceleration and Deceleration
---------------------------------------------------------------

In each diagram below, add an **unbalanced force** so the object **accelerates** (speeds up or starts moving) or **decelerates** (slows down) with the exact net force stated.

Example 3.1: Accelerate a Crate to the Right
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 3.1 — Accelerate a crate right (net 60 N)
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: push-box
   motion: speeding-right
   goal: Friction is 40 N left. Add a push force so the crate accelerates to the right with a net force of 60 N.
   down: gravity = 500
   up: normal = 500
   left: friction = 40
   right: push = 100 ?

Example 3.2: Accelerate a Model Rocket Upwards
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 3.2 — Accelerate a rocket upwards (net 50 N)
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: rocket
   motion: starting-up
   goal: Gravity (150 N down) is drawn. Add engine thrust to accelerate the rocket upwards with a net force of 50 N.
   down: gravity = 150
   up: thrust = 200 ?

Example 3.3: Accelerate a Steel Block Upwards with an Electromagnet
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 3.3 — Accelerate a steel block upwards (net 15 N)
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: electromagnet
   motion: starting-up
   goal: Gravity (20 N down) is drawn. Add the magnetic force needed to accelerate the steel block upwards with a net force of 15 N.
   down: gravity = 20
   up: magnetic = 35 ?

Example 3.4: Decelerate a Braking Car
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 3.4 — Decelerate a car moving right (net 2500 N left)
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: car
   motion: slowing-right
   goal: A car moves right with 400 N of air resistance. Add the braking force needed to decelerate with a net force of 2500 N to the left.
   down: gravity = 10000
   up: normal = 10000
   left: air-resistance = 400, braking = 2100 ?

Example 3.5: Decelerate a Falling Parachutist
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 3.5 — Decelerate a falling skydiver (net 400 N up)
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: parachutist
   motion: slowing-down
   goal: Gravity (700 N down) is drawn. Add air resistance so the falling skydiver decelerates with a net upward force of 400 N.
   down: gravity = 700
   up: air-resistance = 1100 ?

Example 3.6: Decelerate a Cyclist Riding Into a Headwind
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 3.6 — Decelerate a cyclist (net 60 N left)
   :mode: missing
   :year-level: 7
   :test-motion:

   scene: cyclist
   motion: slowing-right
   goal: The cyclist pedals right (100 N) against 20 N of friction. Add the air resistance force that causes the cyclist to decelerate with a net force of 60 N to the left.
   down: gravity = 800
   up: normal = 800
   right: driving = 100
   left: friction = 20, air-resistance = 140 ?

----

Part 4: Calculating Net Force and Predicting Motion
---------------------------------------------------

Order the Steps to Calculate Net Force
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. ordering::

   Separate the forces into horizontal (left/right) and vertical (up/down) groups.
   Add together any forces acting in the same direction.
   Subtract the smaller opposing total from the larger opposing total.
   State the direction of the net force (the direction of the larger total) and predict the change in motion.

Example 4.1: Tug-of-War on a Heavy Crate (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 4.1 — Opposing pushes on a crate
   :mode: analyse
   :year-level: 7
   :test-motion:

   scene: box
   motion: rest | Two students push a stationary crate from opposite sides: 90 N to the right and 60 N to the left. Friction is negligible.
   down: gravity = 200
   up: normal = 200
   right: push = 90
   left: push = 60

Example 4.2: Cyclist Pedalling Into a Strong Headwind (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 4.2 — Cycling into a headwind
   :mode: analyse
   :year-level: 7
   :test-motion:

   scene: cyclist
   motion: moving-right | A cyclist is riding to the right when a strong headwind hits.
   down: gravity = 750
   up: normal = 750
   right: driving = 100
   left: air-resistance = 130, friction = 20

Example 4.3: Crane Lifting a Crate (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Example 4.3 — Lifting a crate with a crane
   :mode: analyse
   :year-level: 7
   :test-motion:

   scene: hanging
   motion: rest | A crane pulls up on a stationary crate with a cable tension of 650 N. Gravity pulls down with 500 N.
   up: tension = 650
   down: gravity = 500

Example 4.4: Opening the Parachute — The Classic Misconception (Analyse)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. activitygroup::
   :title: Activity 4.4 — What happens the instant a parachute opens?
   :reveal: check

   .. forces:: Just after the parachute opens
      :mode: analyse
      :year-level: 7
      :test-motion:

      scene: parachutist
      motion: moving-down | A falling skydiver opens the parachute. Just after it opens, air resistance is 1100 N and gravity is 700 N.
      down: gravity = 700
      up: air-resistance = 1100

   .. multichoice::

      The net force is 400 N **upwards**, yet the skydiver is still moving **downwards**. What happens to the skydiver?

      [ ] They shoot back up into the sky | Incorrect. A net force opposite to motion slows the object down — it does not reverse its motion upwards!
      [x] They continue falling downwards, but rapidly decelerate (slow down) | Correct! Because the net force opposes the downward velocity, the skydiver slows down.
      [ ] They stop dead in mid-air | Incorrect. Slowing down takes time; they continue downwards at a slower speed until forces balance again.

----

Part 5: Combined Forces Question Bank & Mastery Check
-----------------------------------------------------

Multiple-Choice & True/False Bank
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. mcqgroup::

   .. multichoice::

      A box has a push of 85 N to the right and friction of 35 N to the left. What is the net horizontal force?

      [ ] 120 N to the right | Incorrect. Opposite forces subtract, not add!
      [x] 50 N to the right | Correct! 85 N − 35 N = 50 N to the right.
      [ ] 50 N to the left | Incorrect. The larger force (85 N) points to the right.
      [ ] 0 N (balanced) | Incorrect. 85 N and 35 N are not equal.

   .. multichoice::

      A car is travelling to the right at 50 km/h. Its engine provides 600 N right, air resistance is 400 N left, and friction is 200 N left. What happens to the car?

      [ ] It speeds up to the right | Incorrect. Total left = 400 + 200 = 600 N, which balances 600 N right.
      [ ] It slows down to a stop | Incorrect. The forces are balanced (net force = 0 N).
      [x] It continues moving to the right at a steady 50 km/h | Correct! 600 N right balances 600 N left, so net force = 0 N and speed stays constant.
      [ ] It moves to the left | Incorrect. Balanced forces cause no change in motion.

   .. multichoice::

      A falling skydiver has a weight (gravity) of 700 N downwards and air resistance of 250 N upwards. What is the net force?

      [ ] 950 N downwards | Incorrect. Upward and downward forces oppose each other, so subtract them.
      [x] 450 N downwards | Correct! 700 N − 250 N = 450 N downwards (so the skydiver speeds up downwards).
      [ ] 450 N upwards | Incorrect. Gravity (700 N) is larger than air resistance (250 N).
      [ ] 0 N | Incorrect. The two vertical forces are unequal.

   .. multichoice::

      A spacecraft in deep space (no air resistance, no friction, negligible gravity) turns off its engines while travelling at 10 000 m/s. What happens?

      [ ] It quickly slows down and stops | Incorrect. There is no friction or air resistance in space to slow it down.
      [x] It keeps moving in a straight line at a steady 10 000 m/s | Correct! With 0 N net force, an object in motion stays in motion at constant speed and direction.
      [ ] It speeds up forever | Incorrect. Speeding up requires an unbalanced forward thrust.
      [ ] It curves in a circle | Incorrect. Changing direction requires an unbalanced force.

   .. multichoice::
      :torf:

      True or False: If an object is moving at a constant speed, the forward force must be bigger than the backward force.

      [ ] True | Incorrect. A bigger forward force would make it speed up (accelerate)! Constant speed means balanced forces.
      [x] False | Correct! Constant speed means net force = 0 N, so forward force equals total backward force.

   .. multichoice::
      :torf:

      True or False: An object can have unbalanced forces acting on it and still be moving in the opposite direction to the net force (for example, while braking).

      [x] True | Correct! When braking, the car still moves forward while the net force points backwards to decelerate it.
      [ ] False | Incorrect. Whenever an object slows down (decelerates), the net force points opposite to its direction of motion.

Quick Net-Force Arithmetic
^^^^^^^^^^^^^^^^^^^^^^^^^^

.. fillin::

   Two students pull a sled to the right with 40 N and 35 N. Their combined pull is @@75@@ N right.
   A crate is pushed 110 N right against 45 N of friction. The net force is @@65@@ N right.
   A rocket has 320 N upward thrust and 200 N downward gravity. The net upward force is @@120@@ N.
   A boat moving right has 0 N thrust and 180 N water resistance left. The net force is @@180@@ N left.

Mastery Check (No Hints or Motion Badges)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. forces:: Mastery Challenge 1 — Exact speeding toy car with contact classification
   :year-level: 7
   :values: exact
   :contact:
   :no-hints:
   :no-badge:
   :test-motion:

   scene: car
   motion: speeding-right | A toy car speeds up to the right. Gravity is 20 N, normal force is 20 N, thrust is 14 N right, and friction is 6 N left.
   down: gravity = 20
   up: normal = 20
   right: thrust = 14
   left: friction = 6

.. forces:: Mastery Challenge 2 — Analyse a falling ball
   :mode: analyse
   :year-level: 7
   :no-hints:
   :no-badge:
   :test-motion:

   scene: ball
   motion: moving-down | A ball is falling downwards through the air. Gravity is 12 N and air resistance is 4 N.
   down: gravity = 12
   up: air-resistance = 4

.. forces:: Mastery Challenge 3 — Boat coasting to a stop in water
   :mode: missing
   :year-level: 7
   :no-hints:
   :test-motion:

   scene: boat
   motion: slowing-right
   goal: Add the missing water resistance force so the boat slows down with a net force of 300 N to the left.
   down: gravity = 3000
   up: buoyancy = 3000
   left: water-resistance = 300 ?

Structured Written Response
^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. structuredquestion:: Analysing a Skydive Using Net Force
   :total-marks: 8
   :category: Year 7 Physical Sciences

   .. stimulus::
      A skydiver with a weight (gravity) of **700 N** jumps out of an aeroplane.
      * **Stage A (just after jumping):** air resistance = 150 N upwards.
      * **Stage B (terminal velocity):** air resistance = 700 N upwards.
      * **Stage C (just after opening the parachute):** air resistance = 1100 N upwards.

   .. subquestion:: Part (a) — Stage A net force and motion
      :marks: 2

      Calculate the net force in **Stage A** (including direction) and describe what happens to the skydiver's speed.

      .. model-answer::
         Net force = 700 N − 150 N = **550 N downwards** (unbalanced). The skydiver **accelerates (speeds up) downwards**.

      .. marking-guidance::
         * 1 mark for 550 N downwards.
         * 1 mark for stating the skydiver speeds up / accelerates downwards.

   .. subquestion:: Part (b) — Stage B balanced forces
      :marks: 2

      State the net force in **Stage B** and explain why the skydiver does not stop falling even though the forces are balanced.

      .. model-answer::
         Net force = **0 N** (balanced). Balanced forces cause **no change in motion**, so the already-falling skydiver keeps falling downwards at a **constant (steady) speed** (terminal velocity).

      .. marking-guidance::
         * 1 mark for 0 N / balanced.
         * 1 mark for explaining balanced forces keep a moving object at a constant speed rather than stopping it.

   .. subquestion:: Part (c) — Stage C parachute opening
      :marks: 2

      Calculate the net force in **Stage C** (including direction) and explain what happens to the skydiver's motion.

      .. model-answer::
         Net force = 1100 N − 700 N = **400 N upwards** (unbalanced). Because this net force acts opposite to the skydiver's downward motion, the skydiver **decelerates (slows down)** while still moving downwards.

      .. marking-guidance::
         * 1 mark for 400 N upwards.
         * 1 mark for stating they decelerate / slow down while still moving downwards (NOT flying upwards).

   .. subquestion:: Part (d) — Contact vs non-contact forces
      :marks: 2

      Classify the two forces acting on the skydiver (gravity and air resistance) as **contact** or **non-contact**, giving a brief reason for each.

      .. model-answer::
         * **Gravity:** **non-contact force**, because Earth pulls on the skydiver across a distance without touching them.
         * **Air resistance:** **contact force**, because air particles must physically collide with and push against the skydiver and parachute.

      .. marking-guidance::
         * 1 mark for gravity = non-contact with valid reason.
         * 1 mark for air resistance = contact with valid reason.
