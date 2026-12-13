==========
GIF scene
==========

The ``gifscene`` directive makes a picture full of surprises. Each item in it is an
animated GIF that sits still until a student clicks it, then it plays: the star
twinkles, the bell rings, the present opens. A counter shows how many have been
clicked, and there is a message (and snow, bubbles, confetti or wind) when every one has
been found. A theme sets the colours and the words to suit the scene.

----

A Christmas scene
------------------------

Click a picture to bring it to life.

.. gifscene::
    :theme: christmas
    :title: Christmas scene
    :background: images/christmas_images/background.png
    :folder: images/christmas_images
    :start-effect:
    :sound:
    :play: once

    star.gif | Star | x=50 y=14 width=16.5
    bauble.gif | Bauble | x=18 y=75 width=7
    bell.gif | Bell | x=27.7 y=75 width=8 spawn=note.gif count=4 spread=up
    tree.gif | Christmas tree | x=22 y=58 width=20 spawn=sparkle.gif count=7 spread=burst
    snowman.gif | Snowman | x=72 y=66 width=15
    present.gif | Present | x=37 y=82 width=10
    candle.gif | Candle | x=55.7 y=67.5 width=8
    gingerbread.gif | Gingerbread | x=89 y=80 width=10
    santa_sleigh.gif | Santa's sleigh | x=10 y=33 width=30 seconds=8 move=right spawn=gift.gif count=8 spread=down   spawnwidth=1-3 life=7 spawnfor=6
    shooting_star.gif | Shooting star | x=71.5 y=5.1 width=13 seconds=3 move=left
    elf_green.gif | Green elf | x=47 y=91 width=8 seconds=6 move=wave-right
    elf_red.gif | Red elf | x=40 y=93 width=9.5 seconds=6.5 move=right
    penguin.gif | Penguin | x=75.6 y=95.5 width=7.5 seconds=4 move=left
    snowball.gif | Snowball | x=9.4 y=89.6 width=5 seconds=7 move=right

The sleigh, the shooting star, the elves, the penguin and the snowball have ``move=`` on
their lines, so they travel across the scene when they are clicked.

----

A beach scene
-------------

The same directive with ``:theme: beach``, which brings ocean colours, wind and a
summery message. The pictures that travel
use the other paths: the seagull and the boat bob along (``wave-``), the kangaroo and the
ball bounce (``hop-``) and the dolphin leaps (``jump``).

.. gifscene::
    :theme: beach
    :title: Summer at the beach
    :background: images/beach_images/background.png
    :folder: images/beach_images
    :sound:
    :play: once

    sun.gif | Sun | x=86 y=15 width=13
    cloud.gif | Cloud | x=26 y=17.3 width=15 seconds=24 move=right
    seagull.gif | Seagull | x=62 y=33.9 width=8 seconds=10 move=wave-left
    sailboat.gif | Sailboat | x=42.7 y=48.2 width=7 seconds=20 move=wave-right
    dolphin.gif | Dolphin | x=80 y=57 width=10 seconds=1.5 move=jump spawn=drop.gif count=7 spread=fountain spawnwidth=1-1.5 spawnfor=1.5 life=2.2 distance=25
    surfer.gif | Surfer | x=28 y=60 width=10 seconds=9 move=wave-right
    flag.gif | Red and yellow flag | x=6 y=69 width=6
    flag.gif | Other flag | x=46 y=69 width=6
    umbrella.gif | Beach umbrella | x=74 y=74 width=15
    sandcastle.gif | Sandcastle | x=89.4 y=66.7 width=10
    esky.gif | Esky | x=61.8 y=68.7 width=14.5 spawn=sparkle.gif count=6 spread=burst
    kangaroo.gif | Kangaroo | x=21 y=80 width=11 seconds=57 move=hop-right
    beach_ball.gif | Beach ball | x=36.7 y=85.7 width=5 seconds=7 move=hop-left
    crab.gif | Crab | x=53.8 y=93 width=12.5 seconds=6 move=left

----

As a grid
---------------

Leave out ``:background:`` and the pictures are set out as cards. This one uses
``:play: toggle``, so a click starts a picture and another click stops it.

.. gifscene::
   :theme: christmas
   :title: Christmas cards
   :folder: images/christmas_images
   :columns: 4
   :play: toggle

   star.gif
   bell.gif
   bauble.gif
   present.gif
   candle.gif
   snowman.gif
   tree.gif | Christmas tree
   gingerbread.gif
   santa_sleigh.gif | Santa's sleigh
   elf_green.gif | Green elf
   elf_red.gif | Red elf
   penguin.gif
   snowball.gif
   shooting_star.gif | Shooting star

----

Getting started
---------------

#. Put a background picture and your GIFs in a folder next to the page.
#. Add the directive, with one line for each GIF:

   .. code-block:: rst

      .. gifscene::
         :theme: christmas
         :title: Our Christmas scene
         :background: christmas/background.png
         :folder: christmas
         :start-effect:

         star.gif    | Star
         tree.gif    | Christmas tree
         present.gif | Present

#. Build the site and open the page. The pictures sit in a row near the bottom.
#. Press **Arrange**, drag each picture to where it belongs, set its size, then
   press **Copy** and paste the lines back over the picture lines in the directive.


Using the scene
---------------

.. list-table::
   :header-rows: 1
   :widths: 26 74

   * - Control
     - What it does
   * - Click a picture
     - Plays its GIF. What a second click does depends on the play mode (see
       `Play modes`_).
   * - **Play all**
     - Plays every picture, one after another.
   * - **Stop all**
     - Returns every picture to its still frame.
   * - **Snow**, **Bubbles**, **Confetti** or **Wind**
     - Shows the effect and how much of it there is, for example **❄ Snow: Medium**.
       Clicking it opens a small panel: **Off**, **Light ●○○**, **Medium ●●○** and
       **Heavy ●●●**. Choosing one applies it and closes the panel (so does clicking
       elsewhere or pressing Escape). The theme or ``:effect:`` decides which effect
       it is, and ``:intensity:`` the level it starts at.
   * - **Sound**
     - Turns the chime on or off. Each picture has its own note.
   * - **Arrange**
     - Lets you drag pictures to new places and resize them (scenes only). See
       `Arranging the pictures`_.
   * - **Full screen**
     - Fills the screen, for a projector.

The pictures can also be reached with the Tab key and played with Enter or the
space bar.


Scene or grid
-------------

With ``:background:`` the pictures are placed over the background picture. Each
one has a position (``x`` across and ``y`` down, as percentages of the background)
and a ``width`` (a percentage of the background's width), so the scene keeps its
layout at any size, including full screen.

Without ``:background:`` the pictures are set out as a grid of cards with their
names underneath. ``:columns:`` sets how many are in a row.


Play modes
----------

.. list-table::
   :header-rows: 1
   :widths: 26 74

   * - ``:play:``
     - What a click does
   * - ``once`` (default)
     - Plays the GIF once through from its first frame, then returns to the still
       picture. Clicking while it is playing starts it again.
   * - ``toggle``
     - Starts the GIF. It keeps going until it is clicked again.
   * - ``hover``
     - Plays while the mouse is over the picture. On a touch screen a tap starts
       and stops it.

The length of each GIF is read from the file when the site is built, so ``once``
plays exactly one run. Add ``seconds=`` to a line to make a picture play for
longer or shorter, for example ``seconds=3`` to let a 1 second GIF repeat three
times.

One picture can have its own mode with ``play=`` on its line. It overrides
``:play:`` for that picture only; the others keep the scene's mode.

.. code-block:: rst

   .. gifscene::
      :play: once

      star.gif     | Star     | x=50 y=12 width=10
      snowman.gif  | Snowman  | x=78 y=62 width=14 play=toggle
      candle.gif   | Candle   | x=40 y=70 width=6 play=hover

Here the star plays once per click, the snowman keeps going until it is clicked
again, and the candle flickers while the mouse is over it. **Play all** plays the
``once`` pictures for one run and starts the others until **Stop all**. In a
student kit it is ``play: "toggle"`` on the picture's line in ``myGifs``.


Pictures that travel
--------------------

Add ``move=`` to a line and the picture travels when it is clicked, with its GIF playing
the whole way. Every trip ends with the picture back in its place.

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - ``move=``
     - Path
   * - ``right`` / ``left``
     - Straight off that side of the scene, back in on the other side and home.
   * - ``up`` / ``down``
     - The same, off the top or the bottom.
   * - ``wave-right`` / ``wave-left``
     - Across and back in, bobbing up and down like a wave (a seagull, a boat).
   * - ``hop-right`` / ``hop-left``
     - Across and back in, bouncing in hops (a kangaroo, a ball).
   * - ``jump``
     - Leaps up in an arc, tilting nose up then nose down, and lands in its place
       (a dolphin).

.. code-block:: rst

   santa_sleigh.gif | Santa's sleigh | x=40 y=33 width=30 move=right seconds=8
   kangaroo.gif     | Kangaroo       | x=21 y=80 width=11 move=hop-right seconds=7
   dolphin.gif      | Dolphin        | x=80 y=57 width=10 move=jump

* ``seconds`` is how long the whole trip takes: 6 if it is left out, or 1.5 for ``jump``.
  A bigger number makes a slower trip.
* Waves and hops are sized from the picture (higher hops for a taller picture), and a lap
  always holds a whole number of them, so the picture lands exactly where it started.
* Draw the picture facing the way it travels. The sleigh and the elves face right; the
  penguin, the shooting star and the seagull face left.
* In ``toggle`` mode the picture keeps doing laps (or jumps) until it is clicked again.
* Travelling only happens in a scene. In a grid the GIF plays on the spot.


Themes and effects
------------------

``:theme:`` sets the colours and the defaults for the title, the effect, the icon and
the finishing message. Anything you set on the directive wins over the theme.

.. list-table::
   :header-rows: 1
   :widths: 16 18 14 8 44

   * - ``:theme:``
     - Default title
     - Effect
     - Icon
     - Message
   * - (left out)
     - Scene
     - confetti
     - ★
     - You found them all!
   * - ``christmas``
     - Christmas
     - snow
     - 🎄
     - You found them all. Merry Christmas!
   * - ``beach``
     - At the beach
     - wind
     - ☀
     - You found them all. Have a sunny summer holiday!
   * - ``reef``
     - Coral reef
     - bubbles
     - 🐠
     - You found them all. What a reef!
   * - ``toyroom``
     - Toy room
     - confetti
     - 🧸
     - You found them all. Time to tidy up!

* The effect is ``snow`` (falls), ``bubbles`` (rise from the bottom), ``confetti``
  (falls and spins) or ``wind`` (thin white streaks blow across from left to
  right). It always comes on when every picture has been found;
  ``:start-effect:`` also turns it on when the page opens.
* ``:intensity:`` sets how much of the effect there is:

  .. list-table::
     :header-rows: 1
     :widths: 20 80

     * - ``:intensity:``
       - What it looks like
     * - ``light``
       - About half as many pieces, moving more slowly: a few snowflakes, a gentle
         breeze.
     * - ``medium`` (default)
       - The normal amount.
     * - ``heavy``
       - More than twice as many pieces, moving faster: a blizzard, a gale, a
         shower of confetti.

  Wind has its own settings, so even Heavy stays made of thin lines:

  .. list-table::
     :header-rows: 1
     :widths: 20 16 22 20 22

     * - Wind
       - Streaks
       - Length
       - Thickness
       - Speed
     * - ``light``
       - 10
       - 30 to 70 px
       - 1 to 2 px
       - slow
     * - ``medium``
       - 17
       - 60 to 170 px
       - 1 to 2 px
       - medium
     * - ``heavy``
       - 58
       - 80 to 240 px
       - 1 to 2 px
       - fast

  The numbers are in the ``WIND`` table near the top of ``gifscene.js``. Each level
  also has ``sand: false``; set it to ``true`` to bring back grains of sand.

  In a student kit it is ``effectIntensity = "light"`` (or ``"medium"``,
  ``"heavy"``). This is only where it starts: choosing a level from the effect
  button's panel changes it while the page is open.
* Leaving out ``:theme:`` gives a neutral navy and gold box. ``christmas`` is green,
  red and gold; ``beach`` uses ocean colours; ``reef`` is deep blue and coral;
  ``toyroom`` is purple, pink and yellow.


Spawning more GIFs
------------------

A picture can make copies of another, smaller GIF come out of it when it plays. In the
scenes at the top of this page the bell sends up music notes, the tree bursts into
sparkles, Santa's sleigh drops presents, the dolphin splashes water drops and the esky
sparkles.

.. code-block:: rst

   bell.gif         | Bell           | x=27.7 y=75 width=8 spawn=note.gif count=4 spread=up
   santa_sleigh.gif | Santa's sleigh | x=40 y=33 width=30 move=right seconds=8 spawn=gift.gif count=6 spread=trail spawnwidth=4

.. list-table::
   :header-rows: 1
   :widths: 20 50 30

   * - ``spread=``
     - What the copies do
     - Good for
   * - ``burst`` (default)
     - Fly out in all directions and fade away
     - sparkles, fireworks, a party popper
   * - ``up``
     - Float upwards, drifting from side to side
     - bubbles, music notes, hearts
   * - ``down``
     - Fall, getting faster as they go
     - raindrops, leaves, snowflakes
   * - ``fountain``
     - Shoot up, then curve over and fall
     - coins, water splashes
   * - ``trail``
     - Drop out one at a time behind the picture for as long as it plays
     - presents from a sleigh, bubbles behind a submarine

* ``count=`` is how many copies come out (5 if it is left out, up to 20). With
  ``trail`` it is how many drop out during one trip (one every ``seconds ÷ count``).
* ``spawnwidth=`` is the size of the copies, as a percentage of the background's
  width. Left out, they are a third of the width of the picture. A range such as
  ``spawnwidth=2-5`` gives each copy a random size between the two.
* The small GIF is found the same way as the pictures (in ``:folder:``, then next to
  the page). 120 × 120 pixels and 4 to 6 frames is plenty: lots of copies are on the
  screen at once.
* Copies start from wherever the picture is, so they follow a travelling picture.
  They cannot be clicked and are not counted in **Clicked ... of ...**.
* Spawning only happens in a scene. In a grid of cards the picture plays without
  spawning.

Controlling the copies
~~~~~~~~~~~~~~~~~~~~~~

.. list-table::
   :header-rows: 1
   :widths: 22 78

   * - Setting
     - What it does
   * - ``every=``
     - Copies come out one at a time, this many seconds apart (0.05 to 10), like a
       stream. ``count`` is not used.
   * - ``spawnfor=``
     - How many seconds the stream keeps going (0.1 to 60). Left out, it stops when
       the picture stops playing. With ``spawnfor`` but no ``every``, ``count`` copies
       are spread out over that time. A stream with ``spawnfor`` carries on after a
       short GIF has finished playing; **Stop all** (or a second click in ``toggle``
       mode) still stops it.
   * - ``life=``
     - How many seconds each copy takes to finish its path and fade (0.2 to 20, give
       or take 10%). Left out, each spread has its own timing (about 1 to 3.5 s).
   * - ``distance=``
     - How far each copy goes, as a percentage of the scene (1 to 150, give or take
       15%): how far a ``burst`` flies out, how high ``up`` copies rise, the height of
       a ``fountain`` and how far ``down`` and ``trail`` copies fall.

.. code-block:: rst

   pufferfish.gif | Pufferfish | x=38 y=68 width=8 spawn=bubble.gif spread=up spawnwidth=1.5-4 every=0.25 spawnfor=3 life=4

That pufferfish blows a bubble every quarter of a second for 3 seconds, each a random
size from 1.5 to 4, and each floating up for about 4 seconds. At most 60 copies are on
screen at once in a scene; any more are skipped so the page stays smooth.

In a student kit the settings go on the picture's line in ``myGifs``:

.. code-block:: javascript

   { file: "bell.gif", name: "Bell", x: 27.7, y: 75, width: 8, spawn: "note.gif", count: 4, spread: "up" },
   { file: "pufferfish.gif", name: "Pufferfish", x: 38, y: 68, width: 8, spawn: "bubble.gif", spread: "up", spawnWidth: "1.5-4", every: 0.25, spawnFor: 3, life: 4 },


Arranging the pictures
----------------------

#. Press **Arrange**. Each picture gets a dashed outline and its name.
#. Drag a picture to move it. Click it and use the **Size** slider to resize it.
   The arrow keys move the chosen picture a little at a time.
#. The box under the scene lists every picture with its new position. Press
   **Copy** and paste the lines over the picture lines in the directive.
#. Press **Arrange** again to finish.

Positions are not saved by the page itself. They only last once they are pasted
into the directive (or, in the student kit, into ``my_scene.js``).


Making GIFs that work well
--------------------------

* **See-through background.** Export with *Transparency* ticked so the scene
  shows around the picture.
* **Square and small.** 300 × 300 pixels is plenty. Most GIFs in the example are
  under 70 KB.
* **A good first frame.** The first frame is what shows before the click, so it
  should be the "resting" picture: the closed present, the bell hanging straight.
* **Short.** One or two seconds, 4 to 12 frames.
* **Looping set to Forever** suits every play mode. A GIF exported with *Once*
  still works, but stops on its last frame in ``toggle`` and ``hover`` modes.

To show a different picture before the click (a wrapped box that turns into
something else, for example), add ``still=wrapped.png`` to the line.


Running it as a class activity
------------------------------

The christmas_tutorial uses a kit that runs
without this website: students unzip a folder, make GIFs in Photoshop, add a line
for each one to ``my_scene.js`` and double-click ``index.html``.

Troubleshooting
---------------

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Problem
     - Fix
   * - A red dashed box says "Cannot find ..."
     - The file name on the line does not match the file. Check the spelling,
       capital letters and the ``.gif`` ending, and that ``:folder:`` is right.
   * - A picture does not move when clicked
     - It has only one frame. Re-export it from the Timeline as a GIF; the build
       gives a warning that names the file.
   * - A picture has a white box around it
     - It was exported without *Transparency*, or its bottom layer is a white
       background layer.
   * - A picture stops too soon or too late
     - Add ``seconds=`` to its line.
   * - No snow (or bubbles, confetti, wind)
     - Add ``:start-effect:`` or press the effect button. It always comes on when every
       picture has been found. If the computer is set to reduce motion (Windows:
       Settings > Accessibility > Visual effects > Animation effects off), the effect
       never starts by itself, but it still plays when it is chosen from the effect
       button.
   * - Nothing comes out of a picture with ``spawn=``
     - Check the small GIF's file name and that it is in the same folder as the
       pictures. Spawning only happens in a scene, not a grid.
   * - A picture does not travel
     - Check the ``move=`` word against the table in `Pictures that travel`_. The
       build gives a warning for one it does not know.


----

For developers
--------------

The ``gifscene`` directive shows animated GIFs that stay on their first frame
until they are clicked.

Installing
~~~~~~~~~~

#. Copy the ``gifscene`` folder into ``docs/_ext``. It holds ``__init__.py``,
   ``gifscene.py`` and ``_static/gifscene.css`` and ``_static/gifscene.js``.
#. Add it to ``extensions`` in ``conf.py``:

   .. code-block:: python

      extensions = [
          "gifscene.gifscene",
      ]

No extra Python packages are needed. GIF sizes and lengths are read by a small
parser in ``gifscene.py``.


Directive
~~~~~~~~~

.. code-block:: rst

   .. gifscene::
      :theme: christmas
      :title: Our Christmas scene
      :background: christmas/background.png
      :folder: christmas
      :play: once
      :start-effect:
      :sound:

      star.gif    | Star    | x=50 y=14 width=9
      present.gif | Present | x=37 y=82 width=10 seconds=3
      box.gif     | Mystery | x=60 y=80 width=10 still=box_wrapped.png


Options
~~~~~~~

.. list-table::
   :header-rows: 1
   :widths: 24 16 60

   * - Option
     - Default
     - Meaning
   * - ``:theme:``
     - none
     - ``christmas``, ``beach``, ``reef`` or ``toyroom``. Sets the colours and the defaults for
       ``:title:``, ``:effect:``, ``:icon:`` and ``:message:`` (see
       `Themes and effects`_).
   * - ``:title:``
     - from the theme
     - Heading shown above the scene.
   * - ``:background:``
     - none
     - Background picture. With it the pictures are placed by position (a scene);
       without it they are set out as a grid.
   * - ``:folder:``
     - none
     - Folder that holds the pictures, so each line only needs a file name. It is
       relative to the page, or to the top of ``docs`` if it starts with ``/``.
   * - ``:play:``
     - once
     - ``once``, ``toggle`` or ``hover``. A picture's own ``play=`` overrides it.
   * - ``:columns:``
     - 4
     - Cards in each row of a grid (1 to 8).
   * - ``:message:``
     - from the theme
     - Shown when every picture has been clicked.
   * - ``:effect:``
     - from the theme
     - ``snow``, ``bubbles``, ``confetti`` or ``wind``.
   * - ``:intensity:``
     - medium
     - ``light``, ``medium`` or ``heavy`` (see `Themes and effects`_).
   * - ``:icon:``
     - from the theme
     - Shown in front of ``:message:``.
   * - ``:start-effect:``
     - off
     - Start with the effect on.
   * - ``:sound:``
     - off
     - Start with the chime on.
   * - ``:hide-names:``
     - off
     - Do not show the picture names.
   * - ``:class:``
     - none
     - Extra CSS classes for the outer ``div``.


Content lines
~~~~~~~~~~~~~

Each line is ``file | name | settings``. Blank lines and lines starting with
``#`` are skipped. The name defaults to the file name. Settings are separated by
spaces:

.. list-table::
   :header-rows: 1
   :widths: 24 76

   * - Setting
     - Meaning
   * - ``x=`` ``y=``
     - Centre of the picture, as a percentage across and down the background
       (0 to 100). Left out, the pictures are spread in a row at ``y=80``.
   * - ``width=``
     - Width as a percentage of the background's width.
   * - ``seconds=``
     - How long the picture plays in ``once`` mode. The default is the length of
       one run of the GIF, read from the file.
   * - ``still=``
     - A picture to show while the GIF is not playing, in place of its first frame.
   * - ``play=``
     - ``once``, ``toggle`` or ``hover`` for this picture only, overriding
       ``:play:`` (see `Play modes`_).
   * - ``move=``
     - ``right``, ``left``, ``up``, ``down``, ``wave-right``, ``wave-left``,
       ``hop-right``, ``hop-left`` or ``jump`` (see `Pictures that travel`_).
       ``seconds`` is then the time for the trip (default 6, or 1.5 for ``jump``).
       Scenes only.
   * - ``spawn=``
     - A small GIF that comes out of the picture when it plays (see
       `Spawning more GIFs`_). Scenes only.
   * - ``count=``
     - How many copies of the ``spawn`` GIF come out (1 to 20, default 5).
   * - ``spread=``
     - ``burst`` (default), ``up``, ``down``, ``fountain`` or ``trail``.
   * - ``spawnwidth=``
     - Width of the copies, as a percentage of the background (default a third of
       the picture's width), or a range like ``2-5`` for random sizes.
   * - ``every=``
     - Seconds between copies, which makes a stream (see `Controlling the copies`_).
   * - ``spawnfor=``
     - Seconds the stream keeps going (default: while the picture plays).
   * - ``life=``
     - Seconds each copy takes (default depends on ``spread``).
   * - ``distance=``
     - How far each copy goes, as a percentage of the scene.


How it works
~~~~~~~~~~~~

* **At build time** each picture is found (in ``:folder:``, then next to the
  page), copied to ``_static/gifscene-media`` under a name that starts with a
  checksum of the file, and described in a JSON block on a
  ``<div class="gifscene" data-gifscene="...">``. A changed GIF therefore gets
  a new address and is never served from an old cached copy.
* **The still frame** is the first frame of the GIF drawn onto a ``<canvas>``,
  because a browser cannot pause a GIF.
* **Playing** shows an ``<img>`` of the GIF on top of the canvas. A GIF only
  restarts from its first frame when the browser sees a new address, so each
  play uses a fresh object URL made from a copy fetched once (on a website), or
  a ``?play=`` query (when opened from a folder as ``file://``).
* **Travelling** (``move=``) animates the picture's ``left`` and ``top`` with the
  Web Animations API: out to the edge, a jump to the opposite edge, and back to its
  ``x`` (``top`` for ``up``/``down``). For ``wave-`` and ``hop-`` the keyframes are
  sampled along the path, with the height worked out from the distance travelled;
  ``jump`` is a sampled arc that also rotates the picture. It runs once in ``once``
  mode and repeats in ``toggle`` and ``hover``.
* **Spawning** (``spawn=``) adds an ``<img>`` of the small GIF to a layer over the
  pictures for each copy, starting at the middle of the picture (read from its
  position on screen, so it follows a travelling picture). Each copy is moved with a
  Web Animations keyframe path for its ``spread`` and removed when the animation
  ends. A stream (``every``, ``trail``, or ``spawnfor`` without ``every``) uses a
  timer that adds one copy at a time until ``spawnfor`` runs out or the picture
  stops; otherwise all the copies go at once, 70 ms apart. ``life`` replaces the
  animation's duration and ``distance`` scales its path. No more than 60 copies are
  kept on screen per scene.
* **Themes** are applied in ``gifscene.js``: the directive passes on only the
  ``:title:``, ``:effect:``, ``:icon:`` and ``:message:`` it was given, and the
  rest come from the theme's defaults. The colours are the ``--gs-*`` CSS
  variables, which the ``gs-christmas``, ``gs-beach``, ``gs-reef`` and ``gs-toyroom``
  classes change.
* **The student kit** loads the same ``gifscene.js`` and ``gifscene.css``. In
  place of the JSON block it reads the ``myGifs`` list and the other settings
  from ``my_scene.js`` and draws into ``<div data-gifscene-kit>``. The kit
  settings are ``sceneTitle``, ``sceneBackground``, ``sceneTheme``, ``myGifs``,
  ``playMode``, ``sceneEffect``, ``effectIntensity``, ``startEffect``, ``playSound``, ``finishIcon``
  and ``finishMessage``. Each line in ``myGifs`` can have ``file``, ``name``,
  ``x``, ``y``, ``width``, ``seconds``, ``move``, ``play``, ``still``, ``spawn``, ``count``,
  ``spread``, ``spawnWidth``, ``every``, ``spawnFor``, ``life`` and ``distance``. Any that are left out come from the theme. If
  ``my_scene.js`` has a mistake that stops it loading, the page says so in plain
  words.

Build warnings are given for a file that cannot be found (including a ``spawn``
GIF), a GIF with only one frame, a file that is not a GIF, a setting that is not
understood, a number out of range, and a spawn setting (``count``, ``spread``,
``spawnwidth``, ``every``, ``spawnfor``, ``life``, ``distance``) used without ``spawn``.


Updating the student kit
~~~~~~~~~~~~~~~~~~~~~~~~

The kit zips in PC-MultiMedia (``christmas/christmas_kit/christmas_student_kit.zip``,
``christmas/beach_kit/beach_student_kit.zip``, ``scenes/reef_kit/reef_student_kit.zip`` and
``scenes/toyroom_kit/toyroom_student_kit.zip``) each hold their own copy
of ``gifscene.js`` and ``gifscene.css`` in their ``engine`` folder. After changing
either file in ``_ext/gifscene/_static``, copy them into each kit and zip it again.

Each kit also has ``photoshop_frames`` folders for its small spawn GIFs (for
example ``gift``, ``note`` and ``sparkle`` in the Christmas kit).

The Christmas kit also holds the Photoshop resources: ``photoshop_frames`` (the star frames,
a plain tree, and a folder of numbered frames for each of the other GIFs,
including the six that travel) and ``photoshop_parts`` (the bell, bauble, present,
candle, snowman and gingerbread as separate pieces).
