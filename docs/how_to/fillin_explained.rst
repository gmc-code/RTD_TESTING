=====================================================
How the fillin extension works
=====================================================

This page explains the ``fillin`` extension, which turns a sentence with
``@@answers@@`` in it into a fill-in-the-blanks question. It is the simplest
of the question extensions, so it is the best one for learning how they all
work: a directive, Check and Reset buttons, and marking.

**How to read this page:**

#. Start with :ref:`fillin-big-picture` and :ref:`fillin-step-by-step`. They
   explain what happens without much code.
#. Then work through the code. Every function is shown **in full, with the
   same line numbers as the real file**, followed by a table that explains
   each line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

:doc:`speak_role_explained` is shorter, so it's worth reading first.

Try it:

.. fillin::

    Plants make glucose by @@photosynthesis@@, using energy from @@light@@.

.. code-block:: rst

    .. fillin::

        Plants make glucose by @@photosynthesis@@, using energy from @@light@@.

Two options can be added under the directive line:

* ``:theme: light`` – a pale grey background instead of white, or one of the
  colour themes ``dark``, ``auto``, ``ocean``, ``forest``, ``sunset`` and
  ``contrast`` (the same as cloze and flashcards).
* ``:case_sensitive:`` – capital letters must match exactly.


.. _fillin-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      page.rst                                    the web page
      .. fillin::                                 by [________] using ...
         ... by @@photosynthesis@@ ...                  │
            │                                           │ types, presses Check
            ▼                                           ▼
      fillin.py (Python)                          fillin.js (JavaScript)
      swaps each @@answer@@ for     ── HTML ──▶   adds Check and Reset,
      a text box, and hides the                   compares each box with
      answer in data-correct                      its data-correct, shows
                                                  ✓ or ✕ and a score
                                                        │
                                                        ▼
                                                  fillin.css (CSS)
                                                  green / red boxes,
                                                  coloured score

As with every extension, **Python and JavaScript never talk to each other
directly** (see :ref:`js-data-attributes`). Python runs once when the site is
built, and writes the answers into the HTML. JavaScript runs later in the
browser and reads them back. Here is the HTML Python writes for the example
(shortened, with line breaks added to make it readable):

.. code-block:: html

    <div class="fillin-block theme-white">
      <div class="fillin-instructions">Type in the missing words to fill in the gaps below:</div>
      <pre class="fillin-content">Plants make glucose by
        <span class="fillin-wrapper">
          <input type="text" class="fillin-text-input fillin-input"
                 data-correct="photosynthesis" data-case-sensitive="false"
                 size="17" placeholder="..." />
          <span class="fillin-inline-feedback"></span>
        </span>, using energy from ...</pre>
    </div>

Each gap becomes three things: a wrapper ``<span>``, an ``<input>`` text box
holding the answer in ``data-correct``, and an empty ``<span>`` where the ✓
or ✕ will go.

.. note::

   Because the answers are in the page's HTML, a student who opens the
   browser's developer tools could find them. That's fine for practice, but
   this kind of question isn't suitable for a real test.


.. _fillin-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. Sphinx loads the extension and calls ``setup`` (``fillin.py`` lines
   135–148). It registers the node and the directive, and makes the
   ``_static`` folder part of the website.
#. For each ``.. fillin::`` block, Sphinx calls ``run`` (lines 64–113). It
   reads the options and swaps each ``@@answer@@`` for a text box.
#. When writing the page's HTML, Sphinx calls ``visit_fillin_html`` (lines
   40–50), which wraps the question in its outer ``<div>``.
#. Just before each page is saved, ``_add_page_assets`` (lines 125–132) adds
   ``fillin.js`` and ``fillin.css`` if the page has a fillin question.

B. When a student opens the page
--------------------------------

5. ``fillin.js`` finds every fillin question on the page (``fillin.js``
   line 2).
6. For each one, it empties the boxes (lines 6–26), then adds a **Check**
   button, a **Reset** button and a hidden score badge (lines 29–50).
7. Two more sections of the same file add **Full screen** and **Print**
   buttons (lines 118–348).

C. When the student presses Check (or Enter)
--------------------------------------------

8. Each box is compared with its ``data-correct``, ignoring capitals unless
   ``:case_sensitive:`` was used (lines 67–79).
9. A right box turns green with ✓. A wrong box turns red with ✕ and the
   answer. Every box is then locked (lines 81–91).
10. The score is shown, coloured green, amber or red, and Check is switched
    off (lines 94–105).

D. When the student presses Reset
---------------------------------

11. The boxes are emptied and unlocked, Check is switched back on, and the
    score is hidden (lines 109–114).

The rest of the page goes through this code in full.

----

Part 1 – The Python (``fillin.py``)
===================================

1.1 The node and how it is written as HTML
------------------------------------------

Sphinx builds each page as a tree of *nodes* (paragraphs, headings, lists
...) before turning it into HTML. This part makes a new kind of node for
fillin questions, and says how to write one as HTML.

.. literalinclude:: /_ext/fillin/fillin.py
   :language: python
   :lines: 32-53
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 32–33
     - Make a new kind of node called ``fillin_node``. It is built from two of
       Sphinx's own node types, and ``pass`` means "nothing extra". It exists
       only so Sphinx can tell a fillin question apart from everything else.
   * - 35–37
     - ``skip_node`` is for builds that aren't web pages, such as a PDF or a
       plain-text copy. A fill-in question can't work on paper, so
       ``raise nodes.SkipNode`` tells Sphinx to leave the node, and everything
       inside it, out. ``raise`` stops the function and sends a signal back
       to Sphinx. ``setup`` (line 136) says when to use it.
   * - 40
     - When Sphinx writes HTML and meets a ``fillin_node``, it calls this
       function. ``self`` is the HTML writer, and ``node`` is the question.
   * - 41
     - Read the theme stored on the node by ``run`` (line 71), or ``'white'``
       if there isn't one.
   * - 42–44
     - A theme name that isn't in ``THEMES`` (line 29) becomes ``white``. Then
       choose the classes for the outer ``<div>``: ``fillin-block``, the class
       the JavaScript and CSS look for, and ``theme-`` with the theme's name,
       such as ``theme-light``. The ``f`` before the string lets
       ``{chosen_theme}`` be filled in.
   * - 46–49
     - Add four pieces of HTML to ``self.body``, the list of HTML for the
       page: the opening ``<div>``, the instruction line, the question text
       inside ``<pre>``, and the closing ``</div>``. ``<pre>`` keeps spaces
       and line breaks exactly as typed, which is why code questions keep
       their shape.
   * - 50
     - "Finished. Don't look inside this node for anything else."
   * - 52–53
     - Sphinx expects a second function for the end of a node. This one
       does nothing, because line 50 already finished the job.

1.2 The directive and its options
---------------------------------

This class tells Sphinx what ``.. fillin::`` means.

.. literalinclude:: /_ext/fillin/fillin.py
   :language: python
   :lines: 56-74
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 56
     - A directive is a *class* based on Sphinx's ``SphinxDirective``.
   * - 57
     - The directive has an indented block of text under it (the question).
   * - 59–62
     - The options it accepts. ``unchanged`` keeps the option's text as
       typed. ``flag`` takes no value: it is either written or not.
   * - 64
     - ``run`` is called once for each ``.. fillin::`` in the RST.
   * - 65
     - ``self.content`` is the list of indented lines. ``"\n".join(...)``
       joins them back into one piece of text, with a new line between each.
   * - 66
     - Make an empty fillin node to fill in.
   * - 68
     - Read the ``:theme:`` option, or ``'white'`` if it wasn't given, with
       spaces removed and in lower case.
   * - 69–70
     - Anything not in ``THEMES`` (line 29) is treated as ``white``.
   * - 71
     - Store the theme on the node, like a dictionary, for line 41 to read.
   * - 73–74
     - A flag is tested with ``in``: ``case_sensitive`` is ``True`` only if
       ``:case_sensitive:`` was written. Store it on the node.

1.3 Swapping each ``@@answer@@`` for a text box
-----------------------------------------------

This is the main job of the Python. It works through the question text from
left to right, one gap at a time.

.. literalinclude:: /_ext/fillin/fillin.py
   :language: python
   :lines: 76-113
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 76
     - A *regular expression* (a text pattern) for one gap: two ``@``, then
       one or more characters that aren't ``@`` (``[^@]+``), then two ``@``.
       The round brackets *capture* the part in the middle, the answer.
   * - 77
     - An empty list that will collect the pieces of HTML.
   * - 78
     - The text still to be worked through. At first, all of it.
   * - 80
     - Repeat for ever... until line 83 says stop.
   * - 81
     - Find the **next** gap in what's left.
   * - 82–83
     - No more gaps? Stop repeating.
   * - 85
     - ``.span()`` gives where the gap starts and ends, as two numbers.
   * - 86
     - Keep the text **before** the gap. ``remaining_text[:start_idx]`` is
       everything up to the gap. ``html.escape`` makes it safe to put in
       HTML.
   * - 88
     - The answer: the captured middle part, with spaces trimmed.
   * - 90–93
     - If the answer is blank (someone typed ``@@ @@``), keep the ``@@ @@``
       as plain text, move past it, and ``continue`` round to the next gap.
   * - 96
     - The box's width, in characters: the answer's length plus 3, but at
       least 8. The extra space means the box doesn't give away exactly how
       long the answer is.
   * - 98–104
     - Build the HTML for one gap, piece by piece. ``+=`` adds text to the
       end of ``input_html``. Line 100 hides the answer in ``data-correct``.
       Line 101 writes ``data-case-sensitive`` as ``"true"`` or ``"false"``.
       Line 103 is the empty ``<span>`` for the ✓ or ✕ later.
   * - 106
     - Add the gap's HTML to the list.
   * - 107
     - Cut off everything up to the end of this gap, so the next time round
       the search starts **after** it.
   * - 109
     - After the last gap, keep whatever text is left over.
   * - 110
     - Join all the pieces into one string, and change each new line into
       ``<br>``, HTML's line break.
   * - 111
     - Store the finished HTML on the node, for line 48 to write out.
   * - 113
     - Give back the node, inside a list (Sphinx always expects a list).

**Following the example through the loop:**

.. list-table::
   :widths: 10 45 45
   :header-rows: 1

   * - Round
     - Found
     - Added to ``parsed_html_parts``
   * - 1
     - ``@@photosynthesis@@``
     - ``Plants make glucose by``, then a text box for *photosynthesis*
   * - 2
     - ``@@light@@``
     - ``, using energy from``, then a text box for *light*
   * - 3
     - nothing – loop stops
     - the final ``.``

1.4 Adding the JS and CSS only where needed
-------------------------------------------

.. literalinclude:: /_ext/fillin/fillin.py
   :language: python
   :lines: 118-132
   :lineno-match:

This is the same block as in every extension. Only the marker and file names
change. It is explained line by line in
:doc:`speak_role_explained` (section 1.2). The important part here:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 118
     - The marker is ``fillin-block``, the class every question's outer
       ``<div>`` has (line 44). A page containing it has a fillin question.
   * - 119–122
     - The two files to add, in a tuple (a list that can't be changed).
   * - 125–132
     - For every page, just before it is saved: if the marker is in the
       page's HTML, add ``fillin.js`` and ``fillin.css`` to that page.

.. important::

   The marker and line 44 must agree. If line 44 were changed to write
   ``class="fi-block"``, the page would no longer contain ``fillin-block``.
   The JS and CSS would silently stop loading, and the questions would have
   no buttons and no styling.

1.5 ``setup``: registering everything
-------------------------------------

.. literalinclude:: /_ext/fillin/fillin.py
   :language: python
   :lines: 135-148
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 136
     - Register the node: "to write a ``fillin_node`` as HTML, use these two
       functions". ``latex=`` and ``text=`` say what to do in a PDF or
       plain-text build: run ``skip_node`` (line 35), which leaves the
       question out.
   * - 137
     - Register the directive: "``.. fillin::`` means ``FillInDirective``".
   * - 139–141
     - Find this extension's ``_static`` folder and add it to
       ``html_static_path``, so its files are copied into the website.
   * - 143
     - Connect ``_add_page_assets``, as in 1.4.
   * - 144–148
     - Tell Sphinx the version, and that it is safe to build several pages at
       the same time.

----

Part 2 – The question (``fillin.js`` lines 1–116)
=================================================

``fillin.js`` has three separate sections:

#. **lines 1–116** – the question itself: buttons, marking and reset
   (this part)
#. **lines 118–241** – a Full screen button (:ref:`fillin-part-3`)
#. **lines 243–348** – a Print button and activitygroup support
   (:ref:`fillin-part-4`)

Sections 2 and 3 are the same in every question extension, with only the
names changed. Section 1 is the part that makes fillin work.

This first section leaves the ``;`` off the end of each line. JavaScript adds
them automatically, so the code works either way (see
:ref:`js-statements`).

2.1 Finding the questions
-------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 1-3
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1
     - "When the page has finished loading, run this function." The function
       runs to line 116.
       *Syntax:* :ref:`events <js-events>`, :ref:`arrow functions <js-arrow>`.
   * - 2
     - Find every element with the class ``fillin-block``, so every question
       on the page. ``querySelectorAll`` gives a list-like object, and
       ``Array.from(...)`` turns it into a real array.
       *Syntax:* :ref:`the DOM <js-dom>`.
   * - 3
     - No questions on this page? Stop.
       *Syntax:* :ref:`guard clause <js-functions>`.

2.2 Emptying a question: ``initBlock``
--------------------------------------

This function puts one question back to its starting state. It is used when
the page loads, and again whenever Reset is pressed.

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 6-26
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 6
     - A function that takes one question, called ``block``.
   * - 7–10
     - Find every ✓/✕ ``<span>`` **inside this question only** and empty it.
       ``className = "..."`` replaces all its classes, removing any
       ``text-correct`` or ``text-incorrect``.
       *Syntax:* :ref:`forEach <js-array-methods>`.
   * - 12–16
     - Find every text box in this question. Empty it (``value`` is what was
       typed), unlock it (``disabled = false``), and remove the green or red
       class.
   * - 19
     - Find this question's Check button. ``querySelector`` gives the first
       match, or ``null`` if there isn't one.
   * - 20–22
     - If there is a Check button, switch it back on. When the page first
       loads, the buttons haven't been made yet, so ``scoreBtn`` is ``null``,
       and this ``if`` stops an error.
   * - 26
     - Run ``initBlock`` on every question once, now.

**Why search inside** ``block`` **rather than** ``document``? With two
fillin questions on one page, each must only touch its own boxes.
``block.querySelectorAll(...)`` searches inside that one question.

2.3 Making the buttons
----------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 29-50
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 29
     - For each question... Everything from here to line 115 runs once per
       question.
   * - 30–31
     - Make a new ``<div>`` to hold the buttons, and give it a class for the
       CSS. It exists, but isn't on the page yet.
   * - 33–36
     - Make the **Check** button. ``type = "button"`` stops it acting as a
       form's submit button. ``textContent`` is the text on it.
   * - 38–41
     - Make the **Reset** button the same way.
   * - 43–45
     - Make a ``<span>`` for the score, hidden for now
       (``display = "none"``).
   * - 47–49
     - Put the two buttons and the score inside the ``<div>``, in that order.
   * - 50
     - Put the ``<div>`` at the end of the question. Now it appears on the
       page.

**The closure.** Because lines 30–114 run separately for each question,
``btnScore``, ``btnReset``, ``scoreBadge`` and ``block`` belong to **one
question**. The click functions below remember their own question's buttons.
That's a :ref:`closure <js-closures>`.

2.4 Pressing Enter
------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 53-59
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 53
     - For each text box in this question...
   * - 54
     - ...listen for a key being pressed in it. ``e`` describes the key.
   * - 55
     - Was it **Enter**, and is Check still switched on? ``e.key`` is the
       key's name. ``!btnScore.disabled`` means "not disabled".
       *Syntax:* :ref:`&& and ! <js-comparison>`.
   * - 56
     - Pretend the Check button was clicked. This runs the marking code in
       2.5, so it only has to be written once.

2.5 Marking: the Check button
-----------------------------

This runs when Check is pressed. It looks at each box in turn, then shows
the score.

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 62-106
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 62
     - "When this question's Check button is clicked, run this function."
   * - 63
     - Find all the text boxes in this question.
   * - 64–65
     - Count the gaps, and start the number correct at 0. ``let`` is used
       because ``correctGaps`` will go up.
   * - 67
     - For each box... (to line 92).
   * - 68
     - What the student typed, with spaces trimmed from both ends.
   * - 69
     - The right answer, read from the box's ``data-correct``, which the
       Python wrote (``fillin.py`` line 100). **This is where Python and
       JavaScript meet.**
       *Syntax:* :ref:`data attributes <js-data-attributes>`.
   * - 70
     - Should capitals matter? ``data-case-sensitive`` is **text**, either
       ``"true"`` or ``"false"``. Comparing it with ``"true"`` turns it into a
       real ``true`` or ``false``.
   * - 72
     - The ✓/✕ ``<span>``. ``nextElementSibling`` means "the next element
       alongside this one". The Python always puts that ``<span>`` straight
       after the box (``fillin.py`` line 103), so no search is needed.
   * - 74–79
     - Is the answer right? If capitals matter, compare exactly. If not,
       make both lower case first, so ``Light``, ``LIGHT`` and ``light`` all
       match.
       *Syntax:* :ref:`=== <js-comparison>`, :ref:`string methods <js-strings>`.
   * - 81–85
     - **Right:** add the class ``correct`` (CSS turns the box green), show
       ✓ in green, and add 1 to the score. ``correctGaps++`` means "add 1".
   * - 86–89
     - **Wrong:** add the class ``incorrect`` (CSS turns it red), and show ✕
       with the right answer. The backtick text puts ``expectedValue``
       inside the message.
       *Syntax:* :ref:`template literals <js-strings>`.
   * - 91
     - Lock the box so the answer can't be changed.
   * - 95
     - Write the score, such as ``Score: 1 / 2``.
   * - 96
     - Show the score (``inline-block`` undoes the ``none`` from line 53).
   * - 97
     - Reset its classes, removing any colour from a previous attempt.
   * - 99
     - The score as a fraction, from 0 to 1. If there are no gaps, use 0
       instead of dividing by zero.
       *Syntax:* :ref:`ternary <js-ternary>`.
   * - 100–102
     - 80% or more: add ``high`` (green). 50% or more: ``medium`` (amber).
       Otherwise: ``low`` (red). ``else if`` is Python's ``elif``.
   * - 105
     - Switch Check off until Reset is pressed.

2.6 Reset
---------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 109-116
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 109
     - "When this question's Reset button is clicked, run this function."
   * - 110
     - Run ``initBlock`` (2.2) on this question. It empties and unlocks the
       boxes, and this time it does find the Check button, so it switches it
       back on.
   * - 111–113
     - Empty and hide the score, and remove its colour.
   * - 115
     - End of the "for each question" from line 29.
   * - 116
     - End of the function from line 1.

----

.. _fillin-part-3:

Part 3 – The Full screen button (``fillin.js`` lines 118–241)
=============================================================

This section adds **A−**, **A+** and **Full screen** buttons to the top of
each question, for showing it on the board. It is copied into every question
extension, with only ``PREFIX`` changed, so once it makes sense here it makes
sense everywhere.

3.1 Settings and two helpers
----------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 118-142
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 118
     - The ``;`` at the start ends the previous section's code cleanly, so
       line 122's ``(`` isn't joined onto it. The rest of lines 118–121 is a
       comment.
   * - 122
     - The start of an IIFE: a function that runs straight away and keeps its
       names private. It ends on line 241.
       *Syntax:* :ref:`IIFE <js-iife>`.
   * - 123
     - Strict mode: some silent mistakes become errors.
   * - 124
     - ``PREFIX`` is the only line that changes between extensions. Every
       class name below is built from it, so ``PREFIX + "-fs-btn"`` becomes
       ``"fillin-fs-btn"``.
   * - 125
     - Questions inside a ``quizgroup`` are skipped, because the group has
       its own Full screen button.
   * - 126
     - The zoom settings: each press changes the size by 0.15, between 0.8 and
       2.5, starting at 1.25. Four constants are made in one line.
   * - 128–129
     - The two icons, written as SVG pictures inside text.
   * - 131–133
     - Which element is in full screen right now, if any? Older Safari uses
       names starting with ``webkit``, so both are tried. ``a || b || null``
       gives the first one that exists.
       *Syntax:* :ref:`|| <js-truthy>`.
   * - 135–142
     - A helper that makes a button, so the three buttons below each take one
       line. ``innerHTML`` sets the button's contents as HTML, which allows
       an SVG icon. The ``title`` (the tooltip) is only set if one was given.

3.2 Making the toolbar
----------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 144-157
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 144
     - This function adds the toolbar to one question. It runs to line 234.
   * - 145
     - Already done this question? Stop. This stops a second toolbar being
       added.
   * - 146
     - Inside a quizgroup? Stop (see line 125).
   * - 147
     - Mark the question as done, by writing ``data-fs-ready="true"`` on it.
   * - 149
     - One object holds everything that changes: is full screen on, is it the
       backup kind (*pseudo*, see 3.4), and the zoom level.
   * - 151–157
     - Make the toolbar ``<div>`` and its three buttons. ``.append`` adds
       several children at once. ``.prepend`` puts the toolbar at the
       **start** of the question.

3.3 Zoom and switching full screen on or off
--------------------------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 159-183
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 159–160
     - Set a **CSS variable** called ``--fillin-fs-zoom`` on the question. The
       CSS uses it to scale the text, so JavaScript only changes one number.
   * - 161–162
     - Switch A− off at the smallest size and A+ off at the largest. The
       comparison gives ``true`` or ``false``, which is stored straight in
       ``disabled``. ``1e-9`` (0.000000001) allows for tiny rounding errors
       in decimals.
   * - 165
     - ``setOn(true)`` switches full screen on, and ``setOn(false)`` switches
       it off.
   * - 166–167
     - Remember the new state. When switching off, it's no longer the backup
       kind either.
   * - 168–169
     - ``classList.toggle(name, test)`` adds the class if ``test`` is true and
       removes it if false. The CSS uses these classes to make the question
       fill the screen.
   * - 170–171
     - If any question on the page is in backup full screen, add
       ``rtd-fs-lock`` to the ``<html>`` element, which stops the page behind
       it scrolling. ``[class*='-is-pseudo']`` finds any element whose class
       contains ``-is-pseudo``. ``!!`` turns the result into a real ``true``
       or ``false``.
   * - 172–175
     - Change the button's icon, words, tooltip and ``aria-pressed`` (which
       tells screen readers whether it's on) to suit the new state.
       *Syntax:* :ref:`ternary <js-ternary>`.
   * - 176
     - When switching on, scroll the question back to its top.
   * - 177
     - Update the zoom.
   * - 180–183
     - Switch on the backup kind of full screen (see 3.4).

3.4 Entering and leaving full screen
------------------------------------

Browsers have a built-in full screen mode. Some (such as iPhones) don't
allow it, and school settings can block it. Then the code uses a backup: CSS
stretches the question over the whole window. The code calls this *pseudo*
full screen.

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 185-202
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 186
     - Get the browser's full screen function (the normal name, or Safari's).
   * - 187
     - If neither exists, use the backup and stop.
   * - 188–193
     - ``try`` / ``catch`` is Python's ``try`` / ``except``. If anything
       inside ``try`` goes wrong, the ``catch`` part runs instead.
   * - 189
     - Ask for full screen. ``request.call(block)`` runs the function as if
       it were written ``block.requestFullscreen()``. Storing a method in a
       variable loses which element it belongs to, and ``.call(block)`` puts
       that back.
   * - 190
     - The browser answers later, with a *Promise* (an object for a result
       that arrives later). ``.catch(enterPseudo)`` means "if it's refused,
       use the backup".
       *Syntax:* :ref:`things that happen later <js-async>`.
   * - 196–202
     - Leaving. Real full screen: ask the browser to exit (the browser then
       fires an event that 3.5 handles). Backup full screen: just switch off.

3.5 The buttons and keeping in step
-----------------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 204-241
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 204
     - Full screen button: if it's on, leave, otherwise enter.
   * - 205–212
     - A− and A+: change the zoom by 0.15. ``Math.round(x * 100) / 100``
       rounds to two decimal places. ``Math.max`` and ``Math.min`` keep it
       within the limits.
   * - 214–220
     - The student can leave real full screen by pressing **Esc**, which
       doesn't go through the button. The browser then fires
       ``fullscreenchange``, and ``onChange`` updates the buttons to match.
   * - 221–223
     - Esc doesn't affect the backup kind, so it's handled here.
   * - 227–231
     - Replace the question's own ``scrollIntoView`` method with a new one.
       Line 227 saves the original. In full screen the new one scrolls to the
       top of the question. Otherwise it calls the original. This keeps links
       such as "Back to top" working.
   * - 233
     - Start switched off, which also sets the button's words and icon.
   * - 236–238
     - Add the toolbar to every fillin question.
   * - 239–240
     - If the page is still loading, wait for it. If not, run now.
   * - 241
     - End of the IIFE from line 122. The final ``()`` runs it.

----

.. _fillin-part-4:

Part 4 – Print and activitygroup (``fillin.js`` lines 243–348)
==============================================================

This section does two jobs:

* adds a **Print** button that prints just this question, and
* tells a surrounding ``activitygroup`` when the question has been finished
  with full marks.

Like Part 3, it is copied into every question extension.

4.1 Settings and finding the questions
--------------------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 252-265
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 252–253
     - Another IIFE in strict mode, ending on line 348.
   * - 254–257
     - The settings that change between extensions. ``HAS`` and ``HAS_NOT``
       are empty for fillin. Other extensions use them to pick out only some
       of their blocks.
   * - 259–260
     - Two regular expressions that recognise button class names.
       ``(score|check)`` means "score or check", and ``\b`` means the word
       ends there. So ``CHECK`` matches ``fillin-btn-score``.
       ``answers?`` means "answer" with an optional "s".
   * - 262–265
     - Find all the questions, then ``.filter`` keeps the ones that pass the
       ``HAS`` / ``HAS_NOT`` tests. With both empty, all are kept.
       *Syntax:* :ref:`filter <js-array-methods>`.

4.2 Full marks, and telling the group
-------------------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 267-286
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 269–270
     - Find score messages: elements whose class contains ``output``,
       ``badge`` or ``score-display``. That catches fillin's ``fillin-output``
       and the score badges of the other extensions.
   * - 271
     - Keep only those that aren't buttons, are visible (``offsetParent``
       is ``null`` for hidden elements), and have some text.
   * - 272
     - No score showing? Not full marks.
   * - 273
     - ``.every`` is ``true`` only if **every** score message shows full
       marks.
   * - 274
     - The message's text, with runs of spaces squashed to one.
   * - 276
     - Does it read ``Score: X / Y``? If so, full marks means X equals Y (and
       Y is more than 0). ``(m = ...)`` stores the match **and** tests it in
       one go. ``m[1]`` and ``m[2]`` are the two captured numbers.
       ``+m[2]`` turns the text into a number.
   * - 277–278
     - Patterns used by other extensions' messages (``Found: ...``,
       ``Perfect!``, ``All 5 correct`` ...). fillin only uses line 276.
   * - 283–286
     - Announce "finished" by firing a **custom event** called
       ``activitygroup:complete``. ``bubbles: true`` lets it travel up the
       page to a surrounding activitygroup, which listens for it. The
       question doesn't need to know whether there is a group at all.

4.3 Printing one question
-------------------------

Printing normally prints the whole page. To print just one question, the
code moves it to the top of the page, hides everything else, prints, and
moves it back.

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 288-307
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 289
     - Already printing? Stop.
   * - 290–291
     - Leave an invisible *comment* where the question was, to mark the spot
       to put it back.
   * - 292–295
     - Make a holder ``<div>`` at the end of ``<body>``, and move the question
       into it. Appending an element that is already on the page **moves**
       it rather than copying it.
   * - 296
     - Add ``fillin-printing`` to ``<body>``. The CSS then hides everything
       except the holder when printing.
   * - 297–304
     - ``done`` undoes all of this: put the question back at the marker,
       remove the marker and holder, and remove the class. ``if
       (!marker.parentNode) return;`` stops it running twice.
   * - 305
     - Run ``done`` when the browser fires ``afterprint`` (the print window
       has closed).
   * - 306
     - Store ``done`` on the question, so the project's tests can call it.

4.4 Setting up each question
----------------------------

This function shares its name, ``initBlock``, with the one in Part 2. Each
one is private to its own section (that's what the IIFE is for), so they
never clash.

.. literalinclude:: /_ext/fillin/_static/fillin.js
   :language: javascript
   :lines: 309-348
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 310–311
     - Already set up? Stop. Otherwise mark it as set up.
   * - 312
     - Write ``data-activitygroup-events="check answer"`` on the question,
       telling a surrounding group which kinds of "finished" to listen for.
   * - 314–316
     - One click listener on the whole question. ``closest("button")`` finds
       the button that was clicked, if any. ``block.contains(button)`` checks
       it's inside this question.
       *Syntax:* :ref:`event delegation <js-delegation>`.
   * - 317–319
     - Was it the Check button? Wait 60 milliseconds, then, if it's full
       marks, announce it. The wait is needed because this listener can run
       **before** the Check button's own listener (2.5) has written the
       score.
   * - 320–321
     - Was it a "show answers" button? fillin doesn't have one, so this
       never happens here.
   * - 325
     - Inside an activitygroup? Stop here: the group prints the whole
       activity, so no Print button is added.
   * - 326–328
     - Find the row of buttons: the parent of the last button that isn't a
       full screen button. That's the Check/Reset row from Part 2.
   * - 329–333
     - Make the Print button.
   * - 334–336
     - Put it in the row before the score badge, if the badge is there, or
       at the end of the row otherwise.
   * - 337–340
     - When Print is clicked, move the question (4.3) and open the
       browser's print window.
   * - 343–347
     - Set up every question, now or once the page has loaded.

----

Part 5 – The CSS (``fillin.css``)
=================================

The CSS file is long, but most of it is ordinary styling. These are the
parts that connect to the JavaScript.

5.1 Colour settings
-------------------

.. literalinclude:: /_ext/fillin/_static/fillin.css
   :language: css
   :lines: 4-58
   :lineno-match:

``:root`` is the whole page. Names starting with ``--`` are **CSS
variables**: a colour is stored once here and used elsewhere as
``var(--fi-correct-border)``. Changing a colour on one line changes it
everywhere it is used. The last group (from line 33) holds the colours the
themes change: the background, the boxes, the buttons and so on (see 5.4).

5.2 The boxes: right and wrong
------------------------------

.. literalinclude:: /_ext/fillin/_static/fillin.css
   :language: css
   :lines: 89-138
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 89–101
     - How every text box looks normally.
   * - 103–107
     - ``:focus`` is a state, not a class: it applies to the box the cursor is
       in, with no JavaScript needed. It adds a blue glow.
   * - 110–115
     - ``.fillin-input.correct`` (no space) means "a box that also has the
       class ``correct``". JavaScript adds that class for a right answer
       (``fillin.js`` line 82), so the box turns green. ``!important`` makes
       this rule win over any other styling.
   * - 117–122
     - The same in red, for ``incorrect`` (``fillin.js`` line 87).
   * - 125–138
     - The ✓/✕ text after each box. ``text-correct`` and ``text-incorrect``
       are added by ``fillin.js`` lines 84 and 89.

5.3 The score colours
---------------------

.. literalinclude:: /_ext/fillin/_static/fillin.css
   :language: css
   :lines: 406-431
   :lineno-match:

The score badge starts hidden (``display: none``). ``fillin.js`` lines
100–102 add ``high``, ``medium`` or ``low``, and each of these rules gives it
green, amber or red.

5.4 Themes
----------

.. literalinclude:: /_ext/fillin/_static/fillin.css
   :language: css
   :lines: 151-157
   :lineno-match:

The rules in 5.1–5.3 never use a fixed colour: they use variables such as
``var(--fi-bg)`` and ``var(--fi-input-bg)``. A theme only has to give those
variables new values, on the outer ``<div>``. Variables pass down to
everything inside, so one class on the outer ``<div>`` (``fillin.py``
line 44) restyles the whole question.

``theme-light`` (above) changes five variables. The other themes work the
same way, with more of them:

.. literalinclude:: /_ext/fillin/_static/fillin.css
   :language: css
   :lines: 167-175
   :lineno-match:

``theme-dark`` (line 167) goes on to set about 30 variables, including the
green and red for right and wrong. ``auto`` (line 206) repeats the dark
values inside ``@media (prefers-color-scheme: dark)``, so it is dark only
when the computer is set to dark mode. ``contrast`` (line 283) is black and
white with strong colours, for projectors. The ``@media print`` rule
(line 314) puts a dark or auto question back to white for printing.

**The pattern:** JavaScript adds or removes classes, and CSS decides what
each class looks like.

----

The pattern in every question extension
=======================================

All the question extensions follow fillin's pattern, only with more parts:

#. **Python** reads the RST and writes HTML, with the answers in ``data-``
   attributes.
#. **JavaScript** finds each question, adds buttons, and on **Check**
   compares what was entered with the ``data-`` values.
#. **JavaScript** shows the results by adding classes (``correct``,
   ``incorrect``, ``high``, ``low``).
#. **CSS** gives those classes their colours.
#. The shared Full screen and Print sections are pasted in, with a new
   ``PREFIX``.

Once fillin makes sense, ``gapfill``, ``cloze`` and ``multichoice`` will look
familiar.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. ``fillin.py`` line 47: change the instruction to ``Type the missing
   words:``.
#. ``fillin.py`` line 96: change ``max(len(correct_answer) + 3, 8)`` to
   ``12``, so every box is the same size and gives nothing away.
#. ``fillin.js`` line 36: change ``"Check"`` to ``"Mark it"``.
#. ``fillin.js`` line 88: change the message to ``" ✕"``, so wrong answers
   aren't revealed.
#. ``fillin.js`` line 100: change ``percent >= 0.8`` to ``percent === 1``, so
   only full marks turn green.
#. ``fillin.css`` line 25: change ``--fi-correct-border`` to ``#0ea5e9``
   (sky blue).
