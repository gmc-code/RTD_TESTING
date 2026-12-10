=====================
Science test page
=====================

| This page is one of three test pages (questions, coding and science) that together use every extension once, so a build shows whether they all still work together.
| Each section is a short example. See the extension's own page for all the options.

----

Pictures
========

label-diagram
-------------

.. label-diagram::
   :image: ../diagrams/Cells - animal 4.jpg
   :width: 560
   :height: 500

   * - label: nucleus
     - pos: 38,125,113,147
     - align: right
   * - label: endoplasmic reticulum
     - pos: 394,132,554,154
     - align: left
   * - label: golgi
     - pos: 47,304,104,326
     - align: right
   * - label: cell membrane
     - pos: 353,387,460,407
     - align: left

imagesequence
-------------

.. imagesequence:: Food chains
   :images: ../food_webs/Stringybark_forest/{name}.png
   :captions: overlay
   :columns: 4
   :arrows: right

   .. chains::

      Native grass → Snail → Magpie → Quoll

foodweb
-------

.. foodweb:: Grassland
   :images: ../food_webs/Stringybark_forest/{name}.png

   Native grass → Snail, Click beetle → Magpie → Quoll

   .. clues::

      Snail: grass, using its rough tongue
      Magpie: snails and beetles it finds in the grass

dichotomouskey
--------------

.. dichotomouskey:: Vertebrate groups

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

Physics
=======

graphing
--------

.. graphing::
    :iv: Mass added
    :iv-unit: g
    :dv: Length of spring
    :dv-unit: cm

    50, 12.4
    100, 16.8
    150, 21.0

lever
-----

.. lever:: 1

    load 6 at 2 left
    effort ? at 4 right

circuit
-------

.. circuit::
    :title: Build a series circuit with 2 globes and an ammeter.
    :build: series, 2 globes, 1 ammeter

----

Chemistry
=========

particles (uses atomcore)
-------------------------

.. particles::
    :task: formula
    :dynamic:

periodictable
-------------

.. periodictable::
    :task: fill
    :dynamic:

chemchange: changetype
----------------------

.. changetype::
    :title: Physical or chemical change?
    :dynamic:

chemchange: changeevidence
--------------------------

.. changeevidence::
    :task: icons
    :title: Evidence of a chemical change

chemchange: reactiontype
------------------------

.. reactiontype::
    :title: What type of reaction?
    :dynamic:

chemchange: massconservation
----------------------------

.. massconservation::
    :title: Why did the mass change?
    :dynamic:

----

Groups
======

activitygroup (graph first)
---------------------------

.. activitygroup::
    :title: Stretching a spring

    .. graphing::
        :iv: Mass added
        :iv-unit: g
        :dv: Length of spring
        :dv-unit: cm

        50, 12.4
        100, 16.8
        150, 21.0

    .. gapfill::
        :instructions: Write the trend shown by the graph.

        As the mass added increases, the length of the spring @@increases | decreases | stays the same@@.

    .. multichoice::

        What is the length of the spring when 100 g is added?

        [x] 16.8 cm | Correct.
        [ ] 12.4 cm | Incorrect. That is the length for 50 g.
        [ ] 21.0 cm | Incorrect. That is the length for 150 g.

activitygroup (questions revealed after Check)
----------------------------------------------

.. activitygroup::
    :reveal: check

    .. circuit::
        :title: Build a series circuit with 2 globes and an ammeter.
        :build: series, 2 globes, 1 ammeter

    .. gapfill::

        The ammeter reads @@0.50 | 1.00 | 2.00@@ A. If a third globe is added in series, the current @@decreases | increases | stays the same@@.
