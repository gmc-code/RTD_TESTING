=======================
Questions test page
=======================

| This page is one of three test pages (questions, coding and science) that together use every extension once, so a build shows whether they all still work together.
| Each section is a short example. See the extension's own page for all the options.

----

Questions
=========

multichoice (with the speak role)
---------------------------------

.. multichoice::

   :speak:`Which of these does an equality check in Python?`

   [x] == | Correct.
   [ ] = | Incorrect. That does assignment.

multichoice (true or false)
---------------------------

.. multichoice::
    :torf:

    Water boils at 100 °C at sea level.

    [x] True | Correct.
    [ ] False | Incorrect. At sea level water boils at 100 °C.

cloze
-----

.. cloze::

    To send a result back to the caller, you use @@return | print@@.

gapfill
-------

.. gapfill::

    Python is an @@interpreted@@ programming language.

fillin
------

.. fillin::

    Plants make @@glucose@@ by @@photosynthesis@@.

classifying
-----------

.. classifying::

    Iron: Element
    Water: Compound
    Air: Mixture

wordordering
------------

.. wordordering::

    Plants make glucose by photosynthesis.

textselect
----------

.. textselect::
    :instructions: Select the Process (action verb).
    :color: green

    {{Observe}} the flame.
    {{Turn off}} the gas.

wordjumble
----------

.. wordjumble::
    :keep-first:

    evaporation condensation precipitation

.. wordjumble::
    :tiles:

    nucleus membrane

----

Revision games
==============

flashcards
----------

.. flashcards:: Cells and Organelles

   Nucleus | Controls the cell and contains DNA
   Cell membrane | Controls what enters and leaves the cell
   Cytoplasm | Jelly-like fluid where reactions happen
   Mitochondria | Where respiration releases energy

flashquiz
---------

.. flashquiz:: Energy (short)
   :question-time: 6
   :answer-time: 4
   :section-time: 3

   # Forms of energy
   What is the energy of a moving object called? | Kinetic
   Which type of energy is stored energy? | Potential
   Food, fuel and batteries store which energy? | Chemical

   # Circuits
   Which circuit has one single pathway? | Series
   Which meter measures current? | Ammeter

guessword
---------

.. guessword:: evaporation
   :lives: 3

wordsearch
----------

.. wordsearch::

   ATOM
   ELEMENT
   COMPOUND
   MIXTURE
   MOLECULE

crossword
---------

.. crossword:: Forces
   :seed: 3

   GRAVITY      | Force that pulls objects towards the Earth
   FRICTION     | Force that opposes motion between two surfaces
   NEWTON       | Unit of force
   MASS         | Amount of matter in an object, measured in kilograms
   WEIGHT       | Force of gravity acting on a mass

----

Groups
======

mcqgroup
--------

.. mcqgroup::
    :nav_position: both
    :show-instant-feedback:
    :num_questions: 3

    .. multichoice::

        Which part of a plant cell releases energy?

        [ ] Chloroplast | Incorrect. Chloroplasts make sugars by photosynthesis.
        [x] Mitochondria | Correct!

    .. multichoice::

        What is the chemical symbol for silver?

        [x] Ag | Correct!
        [ ] S | Incorrect. S is the symbol for sulfur.

    .. multichoice::
        :torf:

        In Python, ``==`` checks whether two values are equal.

        [x] True | Correct!
        [ ] False | Incorrect. ``==`` is the equality operator.

quizgroup
---------

.. quizgroup::
    :nav-position: both
    :show-instant-feedback:
    :num-questions: 5

    .. cloze:: python
        :instructions: Complete the following code.
        :show-code:

        def @@square@@(val):
            return val @@*@@ val

    .. multichoice::

        What is the chemical symbol for silver?

        [ ] Au | Incorrect.
        [x] Ag | Correct!

    .. gapfill::

        To execute code conditionally, use the @@if | None | else@@ keyword.

    .. classifying::

        Iron: Element
        Water: Compound
        Air: Mixture

    .. fillin::

        You can return part of a string by using the @@slice@@ syntax.
