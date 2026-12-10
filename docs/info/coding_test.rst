====================
Coding test page
====================

| This page is one of three test pages (questions, coding and science) that together use every extension once, so a build shows whether they all still work together.
| Each section is a short example. See the extension's own page for all the options.

----

Code questions
==============

ordering
--------

.. ordering::
    :show-code:

    def hello_world():
        print("Hello World")

structuredquestion
------------------

.. structuredquestion:: Data Representation
    :total-marks: 2
    :category: Computer Science

    .. subquestion:: Binary Conversion
        :marks: 2

        Convert the decimal number **13** into 8-bit binary.

        .. model-answer::
            The binary equivalent is **00001101**. *(2 marks)*

        .. marking-guidance::
            - 1 mark for correct representation (1101).
            - 1 mark for full 8-bit padding (00001101).

clozegroup
----------

.. clozegroup::
    :nav-position: both
    :num-questions: 2
    :show-instant-feedback:

    .. cloze:: python
        :show-code:

        def @@add@@(a, b):
            return a @@+@@ b

    .. cloze:: python

        for @@i@@ in range(10):
            @@print@@(i)

----

Algorithms
==========

flowchart
---------

.. flowchart::

    BEGIN
        FOR i ← 0 TO 3
            PRINT i
        NEXT i
    END

tracetable
----------

.. tracetable::
    :title: Adding up to n
    :inputs: 3

    total ← 0
    count ← 1
    INPUT n
    WHILE count <= n
        total ← total + count
        count ← count + 1
    ENDWHILE
    PRINT total

tracetable (Python, demo)
-------------------------

.. tracetable::
    :title: Getting a valid score
    :mode: demo
    :inputs: 12, -3, 7

    score = int(input("Score (0-10): "))
    while score < 0 or score > 10:
        print("Out of range")
        score = int(input("Score (0-10): "))
    print("Saved", score)

----

Multimedia
==========

gifscene
--------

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
