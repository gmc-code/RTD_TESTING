===========
Frame lab
===========

The ``framelab`` directive lets students explore frames, timing and spacing the way
a GIF animator does. A ball (or another shape) is drawn frame by frame, like the
frames in the Photoshop Timeline. Students change the number of frames, the delay
on each frame, the easing, looping, onion skinning and squash and stretch, and see
straight away how the movement changes.

Under the preview a **filmstrip** shows every frame, a **spacing** chart shows how
far the object moves between frames, and a short summary works out the length of
one play and the frames per second.

----

Timing: frames and delay
------------------------

.. framelab:: Timing and spacing
   :motion: across
   :frames: 8
   :delay: 0.1
   :easing: linear

   Try 4 frames, then 16 frames. Which looks smoother? Then change the delay and
   watch how long one play lasts.

----

A bouncing ball
---------------

.. framelab:: The bouncing ball lab
   :motion: bounce
   :frames: 10
   :delay: 0.05
   :easing: linear
   :loop: forever

   1. With Linear easing the ball moves the same distance every frame. Does it look like a real ball?
   2. Change the easing to Ease in. Look at the spacing chart. Where are the frames close together?
   3. Turn on Squash and stretch. What happens when the ball hits the ground?

----

Locked controls
---------------

``:lock:`` hides controls, so students can focus on one idea. Here only the frames
and the delay can be changed.

.. framelab:: Just the timing
   :motion: spin
   :frames: 6
   :delay: 0.2
   :lock: motion, easing, loop, onion, squash

   Make the spin last exactly 0.6 seconds. Find two different ways.

----

Writing a frame lab
-------------------

.. code-block:: rst

   .. framelab:: Timing and spacing
      :motion: across
      :frames: 8
      :delay: 0.1
      :easing: linear

      Try 4 frames, then 16 frames. Which looks smoother?

The content is optional. It is a short task shown above the lab: blank lines start
new paragraphs, and lines starting with ``1.`` or ``-`` make a list.

Options
-------

.. list-table::
   :header-rows: 1
   :widths: 16 12 14 58

   * - Option
     - Type
     - Default
     - Description
   * - ``:motion:``
     - string
     - ``across``
     - What moves: ``across``, ``bounce``, ``drop``, ``grow``, ``fade`` or ``spin``.
   * - ``:frames:``
     - number
     - ``8``
     - The starting number of frames, from 2 to 30.
   * - ``:delay:``
     - number
     - ``0.1``
     - The starting delay on each frame, in seconds.
   * - ``:easing:``
     - string
     - ``linear``
     - The spacing: ``linear``, ``ease-in``, ``ease-out`` or ``ease-in-out``.
   * - ``:loop:``
     - string
     - ``forever``
     - ``forever``, ``once`` or ``ping-pong`` (plays forwards, then backwards).
   * - ``:onion:``
     - flag
     - off
     - Turns on onion skinning from the start (faint orange copies of the two
       frames before the current one).
   * - ``:squash:``
     - flag
     - off
     - Turns on squash and stretch from the start.
   * - ``:lock:``
     - list
     - none
     - Controls to hide, for example ``:lock: motion, easing``. Choose from
       ``motion``, ``frames``, ``delay``, ``easing``, ``loop``, ``onion`` and
       ``squash``.

----

Using the lab
-------------

* **Play** and **Pause** start and stop the animation. **◀** and **▶** (or the
  arrow keys on the preview) step one frame at a time.
* Click a frame in the filmstrip to jump to it.
* The summary shows the frames in the GIF, how long one play lasts (frames ×
  delay) and the speed in frames per second.
* Notes appear when something is worth knowing:

  * a delay of 0 seconds plays at about 0.1 seconds in most browsers, so it is
    slower than expected;
  * under 5 frames per second, movement looks jerky;
  * with ``forever`` looping, an object that does not end where it started jumps
    back each loop (try ``ping-pong``).

Browser files: ``_static/framelab.js`` and ``_static/framelab.css``, added only to
pages that use the directive.
