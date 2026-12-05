=========================
Introduction
=========================

| The following directive documentation provides an overview of the available directives and their usage.
| Each directive is explained with examples and code snippets to illustrate its functionality.

The directives covered in this documentation include:

- :doc:`multichoice <multichoice>`
- :doc:`trueorfalse <trueorfalse>`
- :doc:`cloze <cloze>`
- :doc:`gapfill <gapfill>`
- :doc:`classifying <classifying>`
- :doc:`fillin <fillin>`
- :doc:`textselect <textselect>`
- :doc:`wordjumble <wordjumble>`
- :doc:`ordering <ordering>`
- :doc:`wordordering <wordordering>`
- :doc:`structuredquestion <structuredquestion>`
- :doc:`labels <labels>`
- :doc:`flashquiz <flashquiz>`
- :doc:`flashcards <flashcards>`
- :doc:`guessword <guessword>`
- :doc:`wordsearch <wordsearch>`
- :doc:`crossword <crossword>`
- :doc:`imagesequence <imagesequence>`
- :doc:`graphing <graphing>`
- :doc:`flowchart <flowchart>`
- :doc:`lever <lever>`
- :doc:`circuit <circuit>`
- :doc:`foodweb <foodweb>`
- :doc:`gifscene <gifscene>`
- :doc:`particles <particles>`
- :doc:`periodictable <periodictable>`
- :doc:`dichotomouskey <dichotomouskey>`

Chemical change directives (all four come from the chemchange extension):

- :doc:`changetype <chemchange>`
- :doc:`changeevidence <chemchange>`
- :doc:`reactiontype <reactiontype>`
- :doc:`massconservation <massconservation>`

.. _atomcore-note:

| ``particles`` and the four chemical change directives draw their atoms with the shared ``atomcore`` extension (in ``_ext\atomcore``). It has no directive of its own and is loaded automatically by ``particles`` and ``chemchange``, so it is not added to ``conf.py``. Its folder must be in the project's ``_ext`` folder; ``sync_ext.py`` copies it automatically.


Group directives:

- :doc:`quizgroup <quizgroup>`
- :doc:`clozegroup <clozegroup>`
- :doc:`activitygroup <activitygroup>`
- :doc:`mcqgroup <mcqgroup>`