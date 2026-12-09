================================================
Gapfill
================================================

The gapfill directive creates an interactive "Fill-in-the-Blanks" text or code exercise.
Users can select the correct terms from inline dropdown boxes embedded directly within the paragraph or code structure.

Syntax
-------------------

.. code-block:: rst

    .. gapfill::

        Your text goes here with a @@correct_option | incorrect_1 | incorrect_2@@ placeholder.

Options for the gapfill directive
--------------------------------------

.. list-table::
   :widths: 20 10 30 40
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:theme:``
     - string
     - ``white``
     - Set the visual theme. Options are ``white`` (default), ``light``, ``dark``, ``auto`` (matches the computer's dark or light setting), ``ocean``, ``forest``, ``sunset`` or ``contrast`` (black and white with strong colours, good on a washed-out projector).
   * - ``:instructions:``
     - string
     - "Choose from the drop downs to fill in the missing gaps below:"
     - | Custom instruction header
       | Default: "Choose from the drop downs to fill in the missing gaps below:"


| Syntax Rules: Inline dropdown segments are declared using the sequence format
| ``@@correct | incorrect | incorrect_2@@``.
| Correct Answer: The **first** element inside the bracketed option block represents the correct target validation key.
| Shuffling: The directive automatically shuffles options alphabetically when rendering choices to prevent positioning giveaways.
| Dual-Option Fallback: If you only specify a single word like ``@@answer@@``, the directive automatically generates a generic placeholder fallback choice.

----

Example 1: Single Sentences
------------------------------------

| The following example demonstrates a simple gap with 3 choices.
| The correct answer is the first option in the list.

.. code-block:: rst

    .. gapfill::

        In Python, boolean values must be capitalized as @@True | true | TRUE@@ or False.

.. gapfill::

    In Python, boolean values must be capitalized as @@True | true | TRUE@@ or False.

----

Example 2: Multiple Sentences
------------------------------------

| The following example demonstrates a simple gap with 3 choices.
| The correct answer is the first option in the list.

.. code-block:: rst

    .. gapfill::

        In Python, boolean values must be capitalized as @@True | true | TRUE@@ or False.
        In Python, variables are expected to use snake case, such as @@high_score | highscore | highScore@@.

.. gapfill::

    In Python, boolean values must be capitalized as @@True | true | TRUE@@ or False.
    In Python, variables are expected to use snake case, such as @@high_score | highscore | highScore@@.

----

Example 3: light theme and instructions
---------------------------------------------

| The following example demonstrates the gapfill directive with the light theme. `:theme: light` is optional since it is not the default.

.. code-block:: rst

    .. gapfill::
        :instructions: Choose the correct option from the dropdowns below.
        :theme: light

        To execute code conditionally, use the @@if | None | else@@ keyword followed by an expression.

.. gapfill::
    :instructions: Choose the correct option from the dropdowns below.
    :theme: light

    To execute code conditionally, use the @@if | None | else@@ keyword followed by an expression.

----

Example 4: Single Parameter
-------------------------------------------------

The following example shows what happens when omitting an alternative choice option. The directive creates an alternative fallback choice automatically.

.. code-block:: rst

    .. gapfill::

        Python is an @@interpreted@@ programming language.


.. gapfill::

    Python is an @@interpreted@@ programming language.


----

Example 5: Multiple Options inside Code Snippets
--------------------------------------------------

| The example shows the preservation of indentation and formatting within the code block, while still allowing for interactive selection of choices from a dropdown menu.

.. code-block:: rst

    .. gapfill::

        def find_max(numbers):
            max_val = numbers[@@0 | 1@@]
            for num in @@numbers | max_val@@:
                if num @@> | == | <@@ max_val:
                    max_val = @@num | 0@@
            return max_val

        @@print | return@@(find_max([1, 5, 9]))


.. gapfill::

    def find_max(numbers):
        max_val = numbers[@@0 | 1@@]
        for num in @@numbers | max_val@@:
            if num @@> | == | <@@ max_val:
                max_val = @@num | 0@@
        return max_val

    @@print | return@@(find_max([1, 5, 9]))


.. code-block:: rst

    .. gapfill::

        for number @@in | of@@ [1, 2, 3, 4]:
            if number % 2 == 0:
                @@continue | break | pass@@
            print(number)

.. gapfill::

    for number @@in | of@@  [1, 2, 3, 4]:
        if number % 2 == 0:
            @@continue | break | pass@@
        print(number)

----

Colour themes
-------------

| Besides ``white`` and ``light``, ``:theme:`` accepts ``dark``, ``auto``, ``ocean``,
| ``forest``, ``sunset`` and ``contrast``: the same colour themes as cloze, flashcards,
| flashquiz and the other newer activities. With ``auto`` the activity is white, or dark
| when the computer is set to dark mode. A dark activity always prints in white.
| The ``dark`` theme:

.. code-block:: rst

    .. gapfill::
        :theme: dark

        Plants make @@glucose|oxygen@@ by @@photosynthesis|respiration@@.

.. gapfill::
    :theme: dark

    Plants make @@glucose|oxygen@@ by @@photosynthesis|respiration@@.
