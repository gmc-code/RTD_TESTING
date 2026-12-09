=============================
How the cloze extension works
=============================

This page explains the ``cloze`` extension, a drag-the-word
fill-in-the-blanks. Students drag words from a word bank into the gaps (or
tap a word, then tap a gap), then press Check.

**How to read this page:**

#. Start with :ref:`cloze-big-picture` and :ref:`cloze-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`fillin_explained` first. cloze uses the same ``@@answer@@`` idea,
and this page builds on it.

Try it. Drag each word into a gap, or tap a word and then tap a gap.
Double-click a filled gap to empty it.

.. cloze:: python
    :show-code:

    def @@add@@(a, b):
        return a @@+@@ b

.. code-block:: rst

    .. cloze:: python
        :show-code:

        def @@add@@(a, b):
            return a @@+@@ b

The word after ``cloze::`` (here ``python``) is the code language, used to
colour the finished code. The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:instructions:``
     - A line above the word bank.
   * - ``:auto-distract:``
     - Add an extra wrong word to the bank for each gap, borrowed from the
       text.
   * - ``:show-code:``
     - After a score of 100%, show the finished code, ready to copy.
   * - ``:shuffle:`` or ``:shuffle-lines:``
     - Shuffle the lines (for "put the code in order" questions).
   * - ``:theme: light``
     - A pale grey background instead of white.

A gap can also list wrong words: ``@@def | function@@`` puts both words in the
bank, and the **first** is the right one. ``|``, ``/``, ``\`` and ``,`` all
work as separators.


.. _cloze-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. cloze:: python                           Word Bank:  [ + ]  [ add ]
         def @@add@@(a, b):                       ─────────────────────────
            │                                     def [Drop here](a, b):
            ▼                                           │ drag or tap
      cloze.py (Python)                                 ▼
      collects the answers for the   ── HTML ──▶  cloze.js (JavaScript)
      word bank, and swaps each                   moves words into gaps,
      @@...@@ for a "Drop here"                   then compares each gap's
      gap with data-correct                       word with data-correct

Here is the HTML for one gap and one word in the bank (shortened):

.. code-block:: html

    <!-- in the word bank -->
    <div class="cloze-draggable" draggable="true" data-word="add">add</div>

    <!-- in the text -->
    <span class="cloze-wrapper">
      <span class="cloze-dropzone" data-correct="add">Drop here</span>
      <span class="cloze-inline-feedback"></span>
    </span>

When a word is placed, the JavaScript hides it in the bank and puts a copy
(a *token*) in the gap. Checking compares the token's ``data-word`` with the
gap's ``data-correct``.


.. _cloze-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. For each ``.. cloze::``, Sphinx calls ``run`` (``cloze.py`` lines
   72–232).
#. **First pass:** each ``@@...@@`` gives its words to the word bank and is
   replaced by a temporary marker, ``*[ answer ]*`` (lines 104–133).
#. **Second pass:** each line is made safe for HTML and each marker becomes a
   "Drop here" gap (lines 141–169).
#. The word bank, the text and the buttons are joined into one piece of HTML
   (lines 171–202).
#. With ``:show-code:``, a normal Sphinx code block with the answers filled
   in is added, hidden (lines 205–230).

B. When a student opens the page
--------------------------------

6. ``cloze.js`` finds each question's words, gaps and buttons (lines 7–16),
   and makes the words draggable and clickable (lines 64–146).

C. When the student uses the question
-------------------------------------

7. **Dragging or tapping** a word into a gap calls ``placeInZone``, which
   puts a token in the gap and hides the word in the bank (lines 43–61).
8. **Check:** each gap's token is compared with ``data-correct``. A score is
   shown, and at 100% the finished code appears (lines 149–202).
9. **Reset:** the gaps are emptied and every word goes back in the bank
   (lines 205–235).

----

Part 1 – The Python (``cloze.py``)
==================================

1.1 The node and the options
----------------------------

.. literalinclude:: /_ext/cloze/cloze.py
   :language: python
   :lines: 41-70
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 45–47
     - ``skip_node`` is used for builds that aren't web pages, such as a PDF.
       ``raise nodes.SkipNode`` tells Sphinx to leave the question out there,
       since it can't work on paper. ``setup`` uses it on line 255.
   * - 50–56
     - ``visit`` opens the outer ``<div>`` and ``depart`` closes it. Sphinx
       writes the node's children (the HTML and the hidden code block) in
       between.
   * - 61
     - The directive can take **one optional argument**: the language.
   * - 63–70
     - The options. For ``:theme:``, a small ``lambda`` function only accepts
       the names in ``THEMES`` (line 38): ``white`` and ``light``, plus the six
       colour themes shared with flashcards and the other newer extensions.

1.2 Getting ready
-----------------

.. literalinclude:: /_ext/cloze/cloze.py
   :language: python
   :lines: 72-101
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 73
     - Join the content lines into one text, with spaces trimmed from both
       ends.
   * - 76–87
     - Lines starting ``#.`` are numbered ``1.``, ``2.``, ``3.`` ... ``re.sub``
       calls ``replace_auto_number`` for each match. ``nonlocal`` lets the
       inner function change ``line_counter``, which belongs to ``run``.
       ``re.MULTILINE`` makes ``^`` match the start of **every** line.
   * - 89–94
     - Read the language (``python`` if none was given) and the options.
   * - 96
     - The pattern for a gap, as in fillin.
   * - 98–101
     - Every word longer than two letters, each once, as spare wrong words
       for ``:auto-distract:``. (The same idea as gapfill: see
       :doc:`gapfill_explained`, section 1.1.)

1.3 First pass: collecting the words
------------------------------------

.. literalinclude:: /_ext/cloze/cloze.py
   :language: python
   :lines: 103-138
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 104
     - The word bank, empty for now.
   * - 106–107
     - ``extract_words`` is called for each gap. ``raw_content`` is what's
       between the ``@@``.
   * - 109–117
     - If it contains ``|``, ``/``, ``\`` or ``,``, split it into words. The
       first is the right answer. Add **all** of them to the bank, and give
       back a marker: ``*[ add ]*``.
   * - 118–119
     - Otherwise, it's one word. Add it to the bank.
   * - 120–129
     - With ``:auto-distract:``, also add one spare word that isn't the answer
       and isn't already in the bank.
   * - 131
     - Give back the marker.
   * - 133
     - ``gap_pattern.sub(extract_words, full_text)`` replaces **every** gap
       with whatever ``extract_words`` gives back. So the text now has
       markers instead of gaps, and the bank is full.
   * - 135–138
     - A second copy of the text, with each gap replaced by just its right
       answer. That's the finished code for ``:show-code:``, split into
       lines.

.. note::

   Because ``/`` and ``,`` are separators, an answer that contains them
   (such as ``1/2`` or ``a, b``) is split into separate words. Answers
   like that won't work in a cloze.

**Why the temporary marker?** The text still has to be made safe for HTML
(``<`` becomes ``&lt;`` and so on). If the gaps were turned into HTML first,
that step would spoil their tags. So the gaps become plain markers, the text
is made safe, and **then** the markers become gaps.

1.4 Second pass: making the gaps
--------------------------------

.. literalinclude:: /_ext/cloze/cloze.py
   :language: python
   :lines: 140-169
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 141
     - A pattern for the markers: ``*[``, the answer, then ``]*``. The ``\``
       before ``*`` and ``[`` means "this exact character" (they have special
       meanings in patterns). ``.*?`` matches as little as possible, so two
       markers on one line aren't swallowed as one.
   * - 143–151
     - ``replace_gap`` turns one marker into a gap. It writes ``Drop here``
       with the right answer in ``data-correct``. Line 145 undoes the
       safe-HTML step on the answer, so that line 148 makes it safe exactly
       once.
   * - 154–163
     - For each line: make it safe for HTML, put the markers' ``*[`` and
       ``]*`` back as they were (making it safe changed nothing there, but
       this guarantees it), then turn each marker into a gap.
   * - 166–167
     - With ``:shuffle:``, shuffle the lines.
   * - 169
     - Join the lines with ``<br>`` (HTML's line break).

1.5 The word bank, buttons and hidden code
------------------------------------------

.. literalinclude:: /_ext/cloze/cloze.py
   :language: python
   :lines: 171-232
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 171
     - Sort the bank A to Z, so the order doesn't give away the answers.
   * - 174–183
     - The instructions (if any), and the bank's heading, which mentions the
       code if ``:show-code:`` is on.
   * - 185–188
     - One ``<div>`` per word. ``draggable="true"`` lets the browser drag it.
       ``data-word`` holds the word.
   * - 190–196
     - The Check and Reset buttons and an empty score badge. ``"""..."""`` is
       a string that runs over several lines.
   * - 198
     - Put it all together: bank, then the text inside ``<pre>`` (which keeps
       code's spacing), then the buttons.
   * - 200–202
     - Make the node, set its theme, and put the HTML inside it as a ``raw``
       node.
   * - 205–218
     - With ``:show-code:``, borrow Sphinx's own ``code-block`` directive.
       ``CodeBlock(...)`` sets it up with the finished lines and the language,
       and ``.run()`` makes its nodes, just as if ``.. code-block:: python``
       had been written. This gives proper colouring and a copy button.
   * - 220–228
     - Put the code in a container with a small heading. ``cloze.css`` hides
       the container (``display: none``) until ``cloze.js`` shows it.
   * - 230–232
     - Add it to the node, and give the node back.

Lines 237–268 are the page assets and ``setup``, as in every extension. The
marker is ``cloze-block`` (line 52).

----

Part 2 – The question (``cloze.js`` lines 1–237)
================================================

``cloze.js`` has three sections:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–237
     - The question. Explained below.
   * - 239–363
     - The Full screen button. The same as ``fillin.js``
       (:ref:`fillin-part-3`), except that line 246 also skips questions
       inside a ``clozegroup``.
   * - 364–469
     - Print and activitygroup support. Identical to ``fillin.js``: see
       :ref:`fillin-part-4`.

2.1 Finding the parts
---------------------

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 1-26
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1–3
     - Wait for the page, find every cloze question, and stop if there are
       none.
   * - 5
     - The word being dragged right now. It is outside the ``forEach``, so it
       is shared by every question on the page (only one word can be dragged
       at a time).
   * - 7
     - For each question (to line 236)...
   * - 9–16
     - Find this question's hidden code, words, gaps, word bank, buttons and
       score badge. The Python wrote them all.
   * - 19
     - The word that has been **tapped** (for tap-then-tap), or ``null``.
   * - 21–26
     - ``clearSelection`` un-highlights the tapped word and forgets it.

2.2 Two helpers: putting words back, and placing them
-----------------------------------------------------

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 28-61
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 29–30
     - ``returnTokenToBank(zone)``: is there a token in this gap?
   * - 32–34
     - Find a word in the bank with the same ``data-word`` that is currently
       hidden. ``.find`` gives the first match.
       *Syntax:* :ref:`.find <js-array-methods>`.
   * - 35–38
     - Show it in the bank again.
   * - 43–44
     - ``placeInZone(zone, item)`` puts a word in a gap, unless the gap is
       locked (after Check).
   * - 47
     - If the gap already has a word, send that one back to the bank first.
   * - 50–54
     - Make a token: a ``<span>`` holding the word. ``replaceChildren(token)``
       empties the gap and puts the token in, in one step. Building it with
       ``createElement`` and ``textContent`` keeps characters like ``<`` and
       ``&`` safe.
   * - 56–57
     - Mark the gap as filled, and remove any colours.
   * - 58
     - Hide the word in the bank, so it can't be used twice.
   * - 60
     - Forget any tapped word.

2.3 Dragging and tapping words
------------------------------

Dragging uses the browser's built-in **drag and drop** events. Each one is a
different moment in a drag.

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 63-89
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 65
     - ``dragstart``: a word has started being dragged.
   * - 66–69
     - Forget any tapped word, remember which word is being dragged, store
       the word in the drag's data (``dataTransfer``), and add ``dragging``
       so CSS can fade it.
   * - 72–75
     - ``dragend``: the drag is over (dropped anywhere, or cancelled). Remove
       the fade and forget the word.
   * - 77–78
     - A **tap** on a word. ``e.stopPropagation()`` stops the click
       travelling up to the question's own click listener (line 144), which
       would clear the selection straight away.
   * - 80–83
     - Tapping the same word again un-selects it.
   * - 85–87
     - Otherwise, select this word and highlight it.

2.4 The gaps
------------

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 91-124
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 93–96
     - ``dragover``: a word is being dragged over this gap.
       ``e.preventDefault()`` is essential: by default the browser **refuses**
       drops, and this says "drops are allowed here". The ``hovered`` class
       is added too.
   * - 98–100
     - ``dragleave``: the word has moved off the gap.
   * - 102–107
     - ``drop``: the word was let go over this gap. Unless the gap is locked,
       place it.
   * - 109–114
     - A **tap** on a gap: if a word has been tapped first, place it here.
   * - 116–123
     - A **double-click** on a gap: send its word back to the bank and empty
       the gap.

.. note::

   Nothing in ``cloze.css`` styles the ``hovered`` class, so dragging over a
   gap doesn't change how it looks. A rule such as
   ``.cloze-dropzone.hovered { outline: 2px dashed #0d9488; }`` would show
   where the word will land.

2.5 The word bank, and tapping elsewhere
----------------------------------------

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 126-146
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 128
     - Allow drops on the bank (see line 94).
   * - 130–134
     - A word dropped on the bank is shown there.
   * - 136–141
     - Tapping the bank while a word is selected un-selects it.
   * - 144–146
     - Tapping anywhere else in the question un-selects too. Taps on words and
       gaps don't reach this, because of ``stopPropagation``.

2.6 Check
---------

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 148-202
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 149
     - Only if there's a Check button.
   * - 152–153
     - Count the right answers, out of the number of gaps.
   * - 156
     - Lock the gap.
   * - 157
     - The token in it, or ``null`` if it's empty.
   * - 159–160
     - The right answer and the word placed, trimmed. ``a ? b : ""`` guards
       against a missing value, giving empty text instead of an error.
       *Syntax:* :ref:`ternary <js-ternary>`.
   * - 162–163
     - Find the gap's ✓/✕ ``<span>``, via its wrapper.
   * - 167–173
     - Right: colour the gap green, show "✓ Correct!", and count it.
   * - 174–180
     - Wrong (or empty): colour it red and show the right answer.
   * - 183–191
     - Show the score and colour it, as in fillin.
   * - 194–196
     - Show the finished code only at exactly 100%.
   * - 200
     - Switch Check off.

2.7 Reset
---------

.. literalinclude:: /_ext/cloze/_static/cloze.js
   :language: javascript
   :lines: 204-237
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 207–213
     - Forget any tapped word, and hide the score and the finished code.
   * - 215–217
     - Empty each gap, and set its classes back to just ``cloze-dropzone``,
       which unlocks it and removes any colour.
   * - 219–224
     - Empty its ✓/✕ text.
   * - 227–230
     - Show every word in the bank again.
   * - 233
     - Switch Check back on.

----

Part 3 – The CSS (``cloze.css``)
================================

.. literalinclude:: /_ext/cloze/_static/cloze.css
   :language: css
   :lines: 372-387
   :lineno-match:

A tapped word gets a teal outline (``selected``, JS line 87). A word being
dragged is faded (``dragging``, JS line 69).

.. literalinclude:: /_ext/cloze/_static/cloze.css
   :language: css
   :lines: 467-482
   :lineno-match:

After Check, gaps with ``correct`` or ``incorrect`` (JS lines 168 and 175)
turn green or red, and so does the token inside them.

**Themes.** Every colour in ``cloze.css`` is a *CSS variable*, a named value
such as ``--cloze-bg``. The rules use ``var(--cloze-bg)`` instead of a fixed
colour, so a theme only has to change the variables.

.. literalinclude:: /_ext/cloze/_static/cloze.css
   :language: css
   :lines: 93-118
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 94–98
     - The question's background, border and text use the variables.
   * - 107–110
     - ``theme-light`` (the class ``visit`` adds for ``:theme: light``) only
       changes the background and border.
   * - 113–118
     - ``theme-dark`` changes about 45 variables: the background, text, word
       bank, gaps, buttons, and the green and red for right and wrong.
       ``color-scheme: dark`` tells the browser to draw its own parts, such
       as scrollbars, dark too.

The other themes work the same way. ``auto`` (line 161) repeats the dark
values inside ``@media (prefers-color-scheme: dark)``, so they apply only
when the computer is set to dark mode. ``contrast`` (line 272) uses black,
white and strong colours. The last ``@media print`` rule (line 726) puts a
dark or auto question back to the white colours for printing.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change ``@@add@@`` to ``@@add | sum | plus@@``.
   All three words appear in the bank.
#. Add ``:auto-distract:`` to the example, and build twice to see which
   spare words are borrowed.
#. ``cloze.py`` line 148: change ``Drop here`` to ``____``. (Also change it
   in ``cloze.js`` lines 120 and 216, which put it back.)
#. Add the ``hovered`` rule from the note in 2.4 to ``cloze.css``.
