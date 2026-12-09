================================================
WordJumble
================================================

The wordjumble directive creates an interactive text unscrambling exercise.
Words in the input text are automatically jumbled, rendering an interactive input text box to the right of each word for student entry and answer validation.
With the ``:tiles:`` option, each word is shown as coloured letter tiles that students click to swap or drag into order.

----

Syntax
-------------------

.. code-block:: rst

    .. wordjumble::

        word1 word2 word3

----

Options for the wordjumble directive
--------------------------------------

.. list-table::
   :widths: 20 10 35 35
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:letters:``
     - integer
     - *All*
     - | Number of characters to scramble per word
       | (minimum 2).
   * - ``:shuffle:``
     - string
     - ``random``
     - | Shuffle strategy. Options are ``random`` or ``alpha``
       | (sorts scrambled letters A-Z).
   * - ``:keep-first:``
     - flag
     - *None*
     - Locks the first letter of each word in place.
   * - ``:keep-first-two:``
     - flag
     - *None*
     - Locks the first two letters of each word in place.
   * - ``:keep-last:``
     - flag
     - *None*
     - Locks the last letter of each word in place.
   * - ``:instructions:``
     - string
     - | *Default text* is "Unjumble each word by typing the
       | correct spelling in the box next to it."
     - | Custom instruction header displayed
       | above the exercise block.
   * - ``:theme:``
     - string
     - ``white``
     - | Visual background theme.
       | Options are ``white`` (default), ``light``, ``dark``, ``auto`` (matches
       | the computer's dark or light setting), ``ocean``, ``forest``, ``sunset``
       | or ``contrast`` (black and white with strong colours, for projectors).
   * - ``:color:``
     - string
     - ``blue``
     - | Accent color for instruction headers
       | (e.g., ``blue``, ``green``, ``red``).
   * - ``:style:``
     - string
     - ``filled``
     - | Container border variant.
       | Options are ``filled``,  or ``plain``.
   * - ``:tiles:``
     - flag
     - *None*
     - | Shows each word as coloured letter tiles instead of a text box.
       | Click two tiles to swap them, or drag a tile to a new position.
   * - ``:uppercase:``
     - flag
     - *None*
     - | Shows every word in capital letters, in both the jumbled words
       | and the answers. Works with the text box and with ``:tiles:``.
   * - ``:size:``
     - string
     - ``medium``
     - | Size of the letters, tiles and text boxes.
       | ``small`` (85%), ``medium`` (100%), ``large`` (130%),
       | ``x-large`` (160%), ``xx-large`` (200%), or a percentage such as ``150%``.
   * - ``:fit:``
     - flag
     - *None*
     - | With ``:tiles:``, keeps each word on one line. A word that is too wide
       | gets narrower tiles, then smaller letters, until it fits. Short words
       | stay at the ``:size:`` setting. Re-fits when the window is resized.
   * - ``:auto-feedback:``
     - flag
     - *None*
     - | Starts with the **Auto feedback** button switched on.
       | Students can still switch it off.

| Minimum Scramble Rule: A minimum of 2 letters will always be jumbled per word.
| New Jumble Each Time: The words are jumbled again each time the page is opened and each time "Reset" is pressed, so students get a different jumble on each attempt. (Without JavaScript, and when printed, the jumble made when the site was built is shown.)
| Anti-Identity Guarantee: If a shuffle, using specified options produces the original word, it automatically retries. If it fails repeatedly, it falls back to a shuffle to ensure the word is never displayed unshuffled.
| Dynamic Input Box Sizing: Text boxes automatically size themselves based on the character length of the target word.
| Answer Verification: Click the "Check" button to validate entries. Incorrect entries reveal the correct spelling in green.
| Auto Feedback: The "Auto feedback" button marks each word green and locks it as soon as it is correct, and shows how many words are done. Wrong words are not marked until "Check" is pressed.

----

Example 1: Basic Word List (Default Options)
--------------------------------------------

| Scrambles all characters within a list of science terms using default settings.

.. code-block:: rst

    .. wordjumble::

        chromatography crystallization evaporation

.. wordjumble::

    chromatography crystallization evaporation

----

Example 2: Alphabetical Sorting (:shuffle:)
-------------------------------------------

| Uses ``:shuffle: alpha`` to sort the scrambled characters in alphabetical order (A-Z) instead of a random shuffle.

.. code-block:: rst

    .. wordjumble::
        :shuffle: alpha
        :instructions: Unjumble these biology terms (scrambled letters are sorted A to Z):

        bioluminescence biodegradability photosynthesizers

.. wordjumble::
    :shuffle: alpha
    :instructions: Unjumble these biology terms (scrambled letters are sorted A to Z):

    bioluminescence biodegradability photosynthesizers

----

Example 3: Partial Scramble (:letters:)
---------------------------------------

| Uses ``:letters: 2`` to limit character swaps to a minimum/maximum of two letters per word, making the puzzle easier.

.. code-block:: rst

    .. wordjumble::
        :letters: 2

        root cell seed

.. wordjumble::
    :letters: 2

    root cell seed

----

Example 4: Lock First & Last Letters
------------------------------------

| Combines ``:keep-first:`` and ``:keep-last:`` flags so only inner characters are scrambled (the *typoglycemia* effect).

.. code-block:: rst

    .. wordjumble::
        :keep-first:
        :keep-last:
        :letters: 2

        root cell seed

.. wordjumble::
    :keep-first:
    :keep-last:
    :letters: 2

    root cell seed


.. code-block:: rst

    .. wordjumble::
        :keep-first:
        :keep-last:
        :shuffle: alpha

        root cell seed

.. wordjumble::
    :keep-first:
    :keep-last:
    :shuffle: alpha

    root cell seed


.. code-block:: rst

    .. wordjumble::
        :keep-first-two:
        :keep-last:
        :letters: 2

        roots cells seeds

.. wordjumble::
    :keep-first-two:
    :keep-last:
    :letters: 2

        roots cells seeds

----

Example 5: Custom Instructions
--------------------------------------

| Demonstrates custom instruction header textt.

.. code-block:: rst

    .. wordjumble::
        :instructions: Unjumble these cell biology terms:
        :color: green

        nucleus membrane vacuole

.. wordjumble::
    :instructions: Unjumble these cell biology terms:
    :color: green

    nucleus membrane vacuole

----

Example 6: Style Variants (:style:)
-----------------------------------

| Demonstrates the ``plain`` container style variant using Earth & Space science terms.

.. code-block:: rst

    .. wordjumble::
        :style: plain
        :instructions: Unjumble these space terms:

        gravity planet

.. wordjumble::
    :style: plain
    :instructions: Unjumble these space terms:

    gravity planet

| Demonstrates the ``filled`` container style variant using Earth & Space science terms.

.. code-block:: rst

    .. wordjumble::
        :style: filled
        :color: red
        :instructions: Unjumble these space terms:

        gravity planet

.. wordjumble::
    :style: filled
    :instructions: Unjumble these space terms:

    gravity planet

----

Example 7: Theme
--------------------------------------

| Demonstrates the ``light`` theme variant.

.. code-block:: rst

    .. wordjumble::
        :theme: light

        nucleus membrane

.. wordjumble::
    :theme: light

    nucleus membrane

| Demonstrates the ``light`` theme variant with the :style: plain variant.

.. code-block:: rst

    .. wordjumble::
        :theme: light
        :style: plain

        nucleus membrane

.. wordjumble::
    :theme: light
    :style: plain

    nucleus membrane

----

Example 8: Letter Tiles (:tiles:)
---------------------------------

| Uses ``:tiles:`` to show each word as a row of coloured letter tiles instead of a text box. Each letter has its own colour, which moves with it.
| Click one tile, then another tile in the same word, to swap them. Or drag a tile to a new position (works with a mouse or a finger on a touch screen).
| Click "Check" to mark each word: correct words get a green border and a tick, incorrect words show the right spelling. "Reset" clears the marking and gives every word a new jumble.

.. code-block:: rst

    .. wordjumble::
        :tiles:

        energy circuit battery

.. wordjumble::
    :tiles:

    energy circuit battery

| Combines ``:tiles:`` with ``:keep-first:`` and ``:keep-last:``. Kept letters show as grey dashed tiles that can't be moved.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :keep-first:
        :keep-last:

        resistor voltage current

.. wordjumble::
    :tiles:
    :keep-first:
    :keep-last:

    resistor voltage current

| Combines ``:tiles:`` with ``:letters: 3`` so only three letters per word are moved, which suits long words.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :letters: 3

        photosynthesis chlorophyll respiration

.. wordjumble::
    :tiles:
    :letters: 3

    photosynthesis chlorophyll respiration

| Combines ``:tiles:`` with ``:shuffle: alpha``, a colour, the ``light`` theme and custom instructions.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :shuffle: alpha
        :color: green
        :theme: light
        :instructions: Put the letters in order to name these parts of a plant cell:

        nucleus vacuole membrane

.. wordjumble::
    :tiles:
    :shuffle: alpha
    :color: green
    :theme: light
    :instructions: Put the letters in order to name these parts of a plant cell:

    nucleus vacuole membrane

----

Example 9: Capital Letters (:uppercase:)
-----------------------------------------

| ``:uppercase:`` shows every word in capital letters. It works with both the text box and ``:tiles:``. Typed answers are shown in capitals and are marked correct whatever case is typed.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :uppercase:
        :keep-first:
        :keep-last:
        :letters: 2

        energy potential kinetic

.. wordjumble::
    :tiles:
    :uppercase:
    :keep-first:
    :keep-last:
    :letters: 2

    energy potential kinetic

.. code-block:: rst

    .. wordjumble::
        :uppercase:

        mitochondria nucleus

.. wordjumble::
    :uppercase:

    mitochondria nucleus

----

Example 10: Bigger Letters (:size:)
-----------------------------------------

| ``:size:`` makes the letters, tiles and text boxes bigger or smaller. Use a name or a percentage.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :size: large
        :keep-first:
        :keep-last:
        :letters: 2

        energy potential kinetic

.. wordjumble::
    :tiles:
    :size: large
    :keep-first:
    :keep-last:
    :letters: 2

    energy potential kinetic

.. code-block:: rst

    .. wordjumble::
        :size: 150%

        mitochondria nucleus

.. wordjumble::
    :size: 150%

    mitochondria nucleus

----

Example 11: Fit Long Words (:fit:)
-----------------------------------------

| ``:fit:`` shrinks only the words that are too wide for the page, so long words stay on one line while short words keep the ``:size:`` setting.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :size: x-large
        :fit:
        :keep-first:
        :keep-last:
        :letters: 2

        cell photosynthesis electromagnetic biodiversity

.. wordjumble::
    :tiles:
    :size: x-large
    :fit:
    :keep-first:
    :keep-last:
    :letters: 2

    cell photosynthesis electromagnetic biodiversity

----

Example 12: Auto Feedback (:auto-feedback:)
--------------------------------------------

| Every wordjumble has an **Auto feedback** button. When it is on, each word turns green and locks as soon as it is correct, and a counter shows how many are done. ``:auto-feedback:`` switches it on from the start.

.. code-block:: rst

    .. wordjumble::
        :tiles:
        :auto-feedback:
        :keep-first:
        :keep-last:
        :letters: 2

        energy potential kinetic

.. wordjumble::
    :tiles:
    :auto-feedback:
    :keep-first:
    :keep-last:
    :letters: 2

    energy potential kinetic

.. code-block:: rst

    .. wordjumble::
        :auto-feedback:

        mitochondria nucleus

.. wordjumble::
    :auto-feedback:

    mitochondria nucleus

----

Colour themes
-------------

| Besides ``white`` and ``light``, ``:theme:`` accepts ``dark``, ``auto``, ``ocean``,
| ``forest``, ``sunset`` and ``contrast``: the same colour themes as cloze, flashcards,
| flashquiz and the other newer activities. With ``auto`` the activity is white, or dark
| when the computer is set to dark mode. A dark activity always prints in white.
| The ``dark`` theme:

.. code-block:: rst

    .. wordjumble::
        :theme: dark

        glucose photosynthesis

.. wordjumble::
    :theme: dark

    glucose photosynthesis
