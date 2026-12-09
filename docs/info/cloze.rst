================================================
Cloze
================================================

The cloze directive creates an interactive fill-in-the-blanks puzzle with dual interaction support.
Users can drag keywords from a word bank tray into target drop zones, or click/tap a keyword to select it and click/tap a target zone to place it.

Syntax
-------------------

.. code-block:: rst

    .. cloze::

        Code text containing @@target_keyword@@ markup blocks.

----

Options for the cloze directive
--------------------------------------

.. list-table::
   :widths: 25 10 12 53
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - | ``:shuffle-lines:`` /
       | ``:shuffle:``
     - flag
     - Off
     - | Randomizes line order on each page render while preserving
       | gap counters and dropzones attached to each individual line.
   * - ``:instructions:``
     - string
     - *None*
     - | Custom instruction text rendered above the word bank tray.
   * - ``:auto-distract:``
     - flag
     - Off
     - | Automatically populates additional distractor tokens in the word bank
       | using unused context words from the text block.
   * - ``:show-code:``
     - flag
     - Off
     - | Displays a syntax-highlighted code block container upon reaching a 100% score.
   * - ``:theme:``
     - string
     - ``white``
     - | ``white`` (default), ``light``, ``dark``, ``auto`` (matches the computer's
       | dark or light setting), ``ocean``, ``forest``, ``sunset`` or ``contrast``
       | (black and white with strong colours, good on a washed-out projector).
       | All but ``white`` and ``light`` are the same colour themes as
       | ``flashcards``, ``flashquiz``, ``guessword`` and ``wordsearch``.

| Indentation: When working with formatted blocks, ensure standard white space indentation remains aligned.
| Single Items: An implicit markup pattern like ``@@return@@`` designates a target drop field.
| Multiple Choice: You can explicitly supply choices by separating alternatives with pipes: ``@@choices | alternatives@@``.
| Distractor Harvesting: Applying the ``:auto-distract:`` flag commands the backend to look ahead, read the code context, and feed vocabulary selections automatically as distractors.
| Interaction Modes: Supports both desktop **Drag and Drop** and mobile/mouse **Click-to-Select / Click-to-Place** (click/tap a word to highlight it, then click/tap a gap to place it).
| **Double-clicking** a filled gap returns the word back to the tray.
| Structure: The directive creates a word bank container layer holding interactive buttons and embeds corresponding drop target fields within the text layout.

----

Example 1: Basic Alternative Choices
-------------------------------------------

The following example explicitly supplies alternative keyword targets separated by slashes.

.. code-block:: rst

    .. cloze::

        When creating a function in Python, you define it using the @@def | function@@ keyword.


.. cloze::

    When creating a function in Python, you define it using the @@def | function@@ keyword.


----

Example 2: themes
-----------------

| ``:theme:`` changes the colours. Without it, the question uses ``white``.

.. code-block:: rst

    .. cloze::
        :theme: light

        To send a result back to the caller, you use @@return | print@@.

.. cloze::
    :theme: light

    To send a result back to the caller, you use @@return | print@@.

| The ``dark`` theme:

.. code-block:: rst

    .. cloze::
        :theme: dark

        To send a result back to the caller, you use @@return | print@@.

.. cloze::
    :theme: dark

    To send a result back to the caller, you use @@return | print@@.

| The ``contrast`` theme, for projectors:

.. code-block:: rst

    .. cloze::
        :theme: contrast

        To send a result back to the caller, you use @@return | print@@.

.. cloze::
    :theme: contrast

    To send a result back to the caller, you use @@return | print@@.

| ``ocean``, ``forest`` and ``sunset`` work the same way. With ``auto``, the
| question is white, or dark when the computer is set to dark mode. A dark
| question always prints in the white theme's colours.


----

Example 3: Auto-Distract Flag Implementation
---------------------------------------------

| The following example relies on the ``:auto-distract:`` flag option.
| The word bank will automatically pull vocabulary terms out of the block to act as distractors.

.. code-block:: rst

    .. cloze::
        :auto-distract:

        An @@array@@ is a sequential structure that stores data elements.

.. cloze::
    :auto-distract:

    An @@array@@ is a sequential structure that stores data elements.



.. code-block:: rst

    .. cloze::
        :auto-distract:

        An @@array@@ is a sequential structure that stores data elements.
        You can look up specific data instances via an integer @@index@@.

.. cloze::
    :auto-distract:

    An @@array@@ is a sequential structure that stores data elements.
    You can look up specific data instances via an integer @@index@@.

----

Example 4: Indentation is retained in code blocks
---------------------------------------------------

| Demonstrating retention of indentation and formatting within a code block, while still allowing fo

.. code-block:: rst

    .. cloze::

        for number @@in | of@@ range(1, 10):
            if number % 2 == 0:
                @@continue | break | pass@@
            print(number)

.. cloze::

    for number @@in | of@@ range(1, 10):
        if number % 2 == 0:
            @@continue | break | pass@@
        print(number)


| The following example shows the preservation of indentation and formatting within the code block, while still allowing for interactive selection of choices from a dropdown menu.

.. code-block:: rst

    .. cloze::

        for number @@in | of@@ [1, 2, 3, 4]:
            if number % 2 == 0:
                @@continue | break | pass@@
            print(number)

.. cloze::

    for number @@in | of@@  [1, 2, 3, 4]:
        if number % 2 == 0:
            @@continue | break | pass@@
        print(number)

----

Example 5: Show code
---------------------------------------------------

| The following example demonstrates the use of the ``:show-code:`` option, which displays the code block in the solution.

.. code-block:: rst

    .. cloze:: python
        :show-code:

        for number @@in | of@@ range(1, 10):
            if number % 2 == 0:
                @@continue | break | pass@@
            print(number)


.. cloze:: python
    :show-code:

    for number @@in | of@@ range(1, 10):
        if number % 2 == 0:
            @@continue | break | pass@@
        print(number)


----

Example 6: Instructions
---------------------------------------------------

| The following example demonstrates the use of the ``:instructions:`` option, which displays instructions in the solution.

.. code-block:: rst

    .. cloze::
        :instructions: Complete the following sentences by dragging the correct verbs into the blanks.

        1. Researchers must @@avoid@@ personal or medical data beyond what participants have consented to.
        2. Scientists should @@respect@@ all required safety procedures to prevent harm during investigations.
        3. When valid alternatives exist, researchers should @@use@@ simulations or models instead of live animals.


.. cloze::
    :instructions: Complete the following sentences by dragging the correct verbs into the blanks.

    1. Researchers must @@avoid@@ personal or medical data beyond what participants have consented to.
    2. Scientists should @@respect@@ all required safety procedures to prevent harm during investigations.
    3. When valid alternatives exist, researchers should @@use@@ simulations or models instead of live animals.

