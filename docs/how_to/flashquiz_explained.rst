==================================
How the flashquiz extension works
==================================

This page explains the ``flashquiz`` extension: a timed slideshow of
questions for the classroom. Each question shows for a few seconds, then its
answer appears, then the next question comes up by itself.

**How to read this page:**

#. Start with :ref:`flashquiz-big-picture` and
   :ref:`flashquiz-step-by-step`.
#. Then work through the code. The core (the deck of slides and the timer)
   is shown **in full, with the same line numbers as the real file**, with a
   table for each line. Extras such as the settings panel and the arrow
   button shortcuts are summarised.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`flashcards_explained` first. flashquiz is written in the same
older style (``var``, a constructor and ``prototype``), and passes its data
the same way.

Try it. Press **Start**:

.. flashquiz:: Cells
   :question-time: 5
   :answer-time: 3

   # Organelles
   Which organelle controls the cell? | Nucleus
   Where does respiration release energy? | Mitochondria

   # Plant cells
   What is the cell wall made of? | Cellulose
   Where does photosynthesis happen? | Chloroplasts

.. code-block:: rst

    .. flashquiz:: Cells
       :question-time: 5
       :answer-time: 3

       # Organelles
       Which organelle controls the cell? | Nucleus
       ...

Each line is ``question | answer``, and ``# Heading`` starts a section.
Each section gets a title slide and its own colour. The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:question-time:``, ``:answer-time:``
     - Seconds for each question (default 8) and answer (default 4).
   * - ``:section-time:``
     - Seconds for each section title slide (default 3). ``0`` leaves them
       out.
   * - ``:loop:``
     - Start again after the last question.
   * - ``:shuffle:``
     - Shuffle the questions within each section.
   * - ``:autostart:``
     - Start as soon as the page opens.
   * - ``:timer-bar:``
     - ``on`` (default) or ``off``.
   * - ``:review:``
     - ``on`` (default): when looping, the next round is only the tagged
       questions.
   * - ``:theme:``
     - ``dark`` (default), ``light``, ``auto``, ``ocean``, ``forest``,
       ``sunset`` or ``contrast``.

Students can change most of these in ⚙ Settings.


.. _flashquiz-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)        IN THE STUDENT'S BROWSER
    ──────────────────────────────────        ────────────────────────

      .. flashquiz:: Cells                     ┌──────────────────────────┐
         # Organelles                          │ Organelles            1  │
         Which organelle ...? | Nucleus        │ Which organelle controls │
            │                                  │ the cell?                │
            ▼                                  │      [ Nucleus ]         │ ← fades in
      flashquiz.py                             └──────────────────────────┘
      writes the questions as JSON             ████████░░░░░░░░░░░░░░░░░░  ← timer bar
      in a <script> tag, the stage,            ◀◀  ▶  ▶▶   1 / 4    ⚑ ↻ # ⚙
      the toolbar and settings       ─ HTML ─▶
                                               flashquiz.js runs the timer
                                               and changes the slides

**The deck.** When the quiz starts, the JavaScript makes a **deck**: one
list of everything to show, in order. A section title is one item, and each
question is one item:

.. code-block:: text

    deck = [ section "Organelles", question 1, question 2,
             section "Plant cells", question 3, question 4 ]

**Phases.** Each item is shown in one or two **phases**. A section title has
one phase (``section``). A question has two: ``question``, then ``answer``.
Each phase lasts a set time, and then the quiz moves on:

.. code-block:: text

    section ─3 s─▶ question ─5 s─▶ answer ─3 s─▶ question ─5 s─▶ answer ─3 s─▶ ...
                   (same item)     (same item)   (next item)

**The timer.** Instead of one ``setTimeout`` per phase, the quiz uses
``requestAnimationFrame``: it asks the browser to run a function just
before it next redraws the screen (about 60 times a second). Each time, it
adds the time that has passed. This makes pausing easy (just stop adding),
and the timer bar moves smoothly.

**Tagging.** Pressing ⚑ (or **T**) tags a question. Tags are saved in the
browser's ``localStorage``, so a class can tag hard questions in one lesson
and review just those in the next.


.. _flashquiz-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``flashquiz.py`` lines 196–251) reads the sections and questions.
#. ``visit_flashquiz_html`` (lines 77–167) writes the data as JSON, a start
   screen, the timer bar, the toolbar and the settings panel.

B. When a student opens the page
--------------------------------

3. ``flashquiz.js`` makes a ``FlashQuiz`` for each quiz (lines 30–91 and
   970–976).
4. It loads any saved tags and builds the deck (lines 95–136).

C. When the student presses Start
---------------------------------

5. ``start`` shows the first item and starts the timer (lines 450–461).
6. ``tick`` runs every frame. When a phase's time is up, it calls
   ``advance`` (lines 427–437).
7. ``advance`` shows the answer, or moves to the next item (lines 379–412).
8. ``render`` draws each slide (lines 218–307).

----

Part 1 – The Python (``flashquiz.py``)
======================================

1.1 Checking the times
----------------------

.. literalinclude:: /_ext/flashquiz/flashquiz.py
   :language: python
   :lines: 55-74
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 55–63
     - A time must be a number above 0. ``float`` allows ``2.5``. If it
       can't be turned into a number, ``except`` gives a clearer message.
   * - 66–74
     - The same, but 0 is allowed, for ``:section-time:``.

1.2 Reading the questions
-------------------------

.. literalinclude:: /_ext/flashquiz/flashquiz.py
   :language: python
   :lines: 196-251
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 200–203
     - For each line: skip blank lines and RST comments (``..``).
   * - 205–208
     - ``# Heading`` starts a new section. ``lstrip("#")`` removes the ``#``
       characters from the start.
   * - 210–216
     - A line without ``|`` isn't a question. Warn and skip it.
   * - 218–224
     - Split at the first ``|`` and trim both sides. Skip it if either is
       empty.
   * - 226–229
     - Questions before any heading go in a section with no title. Each
       question is stored as a pair: ``[question, answer]``.
   * - 231–237
     - Drop empty sections. No questions at all? Warn.
   * - 239–251
     - Store everything on the node, with the defaults: 8, 4 and 3 seconds,
       timer bar on, review on, dark theme.

1.3 Writing the page
--------------------

.. literalinclude:: /_ext/flashquiz/flashquiz.py
   :language: python
   :lines: 77-106
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 78
     - The title, made safe for HTML.
   * - 79–91
     - All the settings and questions in one dictionary. The names change to
       JavaScript's style (``question_time`` becomes ``questionTime``).
   * - 93
     - Turn it into JSON. ``</`` is changed to ``<\/``, so a question can't
       end the ``<script>`` tag early.
   * - 94
     - Count all the questions.
   * - 98
     - The outer ``<div>``. ``tabindex="0"`` lets it take keyboard focus, so
       key presses reach it.
   * - 99
     - The data, in a ``<script type="application/json">`` tag. The browser
       keeps it as text without running it (see
       :doc:`flashcards_explained`, section 1.2).
   * - 100–106
     - The **stage**, where the slides appear, with the start screen.
       ``aria-live`` makes screen readers read each new slide.

The rest (lines 107–166) is the timer bar, the toolbar, the "go to a
question" panel, and the settings panel. ``&#10;`` in a ``title`` is a new
line, so the tooltips for ◀◀ and ▶▶ list several shortcuts. The JavaScript
fills in the settings and the question numbers.

``setup`` adds the ``_static`` folder to ``html_static_path`` (lines
287–289), as every extension does. Sphinx then copies the files before it
writes the pages, so each file's link gets a ``?v=`` code that changes when
the file does.

----

Part 2 – The JavaScript (``flashquiz.js``)
==========================================

The whole file is an IIFE (lines 6–983). It uses ``var`` and a constructor
function with ``prototype``, as explained in :doc:`flashcards_explained`
(section 2.2).

2.1 Starting up
---------------

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.js
   :language: javascript
   :lines: 9-91
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 9
     - One colour for each section (it starts again after six).
   * - 10–11
     - In full screen, hide the toolbar after 2.5 seconds without the mouse
       moving. A press longer than 0.55 seconds is a **long press**.
   * - 15–19
     - Make text safe for HTML. A ``<div>``'s ``textContent`` is set, and its
       ``innerHTML`` gives the text back with ``<`` written as ``&lt;`` and so
       on.
   * - 21–28
     - Shuffle a **copy** of a list. ``slice()`` copies it.
   * - 31–39
     - Read the JSON. If it's broken, say so on the stage.
   * - 44
     - Every section starts switched on.
   * - 51–53
     - A theme the student picked before (saved for every quiz) wins over
       the directive's ``:theme:``.
   * - 55–56
     - Tagged questions, and whether this is a review round.
   * - 68–76
     - The state. ``index`` is the position in the deck: ``-1`` is the start
       screen, and one past the end is the end screen. ``phase`` is which
       phase is showing. ``phaseMs`` is how long it lasts, and ``elapsed`` is
       how long it has shown so far.
   * - 78–80
     - The save name for tags, made from the page address, which quiz on the
       page it is, and its title. Load any saved tags.
   * - 82–90
     - Build the deck, the settings, and the print sheet, connect the
       buttons, and (with ``:autostart:``) start.

2.2 The deck
------------

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.js
   :language: javascript
   :lines: 95-140
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 100–101
     - For each section that's switched on.
   * - 104–112
     - Make an item for each question: its section (``si``), its number,
       and a ``key`` made from the section title and the question. The key is
       used for tags. ``␟`` is an unusual character, used to join the two
       parts so they can't be confused.
   * - 113–115
     - In a review round, keep only the tagged questions.
   * - 117
     - Shuffle within the section.
   * - 118–120
     - Add the section title slide (unless ``:section-time:`` is 0, or the
       section has no title).
   * - 121–127
     - Add the questions, numbering them through the whole deck
       (``overall``).
   * - 129–132
     - A review round starts with a "⚑ Review round" slide.
       ``unshift`` adds an item at the **start** of a list.
   * - 138–140
     - The section's colour. ``si % PALETTE.length`` goes back to the first
       colour after the sixth section.

2.3 Drawing a slide
-------------------

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.js
   :language: javascript
   :lines: 218-307
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 222–247
     - The start and end screens, each with a button, and a "⚑ Review 3
       tagged" button if any questions are tagged. Every piece of text from
       the quiz goes through ``esc``.
   * - 249–252
     - Find the item and its section. Set ``--fq-accent`` to the section's
       colour: the CSS uses this variable for the answer box.
   * - 254–274
     - A review round slide, or a section title slide.
   * - 278
     - **A question slide.** Only rebuild it when the slide **changes**.
       Otherwise, when the answer phase starts on the same slide, rebuilding
       would replace the answer box, and its fade-in wouldn't show.
   * - 279–286
     - The section name, a ⚑ badge, the question number, the question, and
       the answer box (already there, but invisible).
   * - 288–293
     - Clicking the answer box shows the answer early. Clicking ⚑ tags the
       question.
   * - 296–300
     - **In the answer phase**, add ``fq-shown``: the CSS fades the answer
       in. ``void ans.offsetWidth`` makes the browser work out the layout
       first, so the change from hidden to shown is animated (the same trick
       as in :doc:`flashcards_explained`, section 2.5).
   * - 301–304
     - Otherwise, hide it. ``aria-hidden`` stops screen readers reading out
       the answer before it's shown.

2.4 Phases and moving on
------------------------

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.js
   :language: javascript
   :lines: 340-425
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 340–345
     - **The timer bar.** How far through the phase, from 0 to 1
       (``Math.min(1, ...)`` stops it going over 1), as a width:
       ``"62.50%"``.
   * - 349–366
     - **Show an item.** Set ``index``, and work out the phase: start, end,
       section, or (for a question) ``question`` unless told otherwise.
       Reset ``elapsed`` to 0, look up how long this phase lasts, and draw.
   * - 368–377
     - **How long?** Section titles use the section time (the review round
       slide always gets at least 3 seconds), questions the question time,
       and answers the answer time, in milliseconds. The start and end
       screens don't time out (0).
   * - 379–385
     - **Show the answer:** the same item, but the answer phase, with its own
       time.
   * - 387–393
     - **Move on:** from a question to its answer, otherwise to the next
       item.
   * - 396–412
     - Past the last item: with ``:loop:``, start again (a review round, if
       questions are tagged and review is on). Without it, stop and show the
       end screen.
   * - 414–425
     - **Back:** from an answer to its question; otherwise to the question
       before, skipping section title slides.

2.5 The timer loop
------------------

This is the heart of the extension.

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.js
   :language: javascript
   :lines: 427-484
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 427–428
     - ``tick`` is given ``now``: the time in milliseconds. If paused, stop.
   * - 429–431
     - How long since the last tick (``dt``, often about 16 ms)? Add it to
       ``elapsed``.
   * - 432–434
     - If this phase's time is up, move on.
   * - 435
     - Update the timer bar.
   * - 436
     - **Ask for the next tick.** ``requestAnimationFrame(fn)`` runs ``fn``
       just before the browser next draws the screen. Asking again each time
       makes a loop. ``this.tick.bind(this)`` makes a copy of ``tick`` in
       which ``this`` is always this quiz (without it, ``this`` would be lost
       when the browser calls the function).
   * - 439–443
     - **Start the loop:** cancel any old one, note the time now, and ask for
       the first tick. ``performance.now()`` is the same clock that
       ``requestAnimationFrame`` uses.
   * - 445–448
     - **Stop the loop.** ``cancelAnimationFrame`` cancels the next tick.
   * - 450–461
     - **Start:** build the deck (a review round if asked). If every section
       is switched off, say so. Otherwise, play from the first item.
   * - 463–471
     - **Play / pause.** Pausing just stops the loop: ``elapsed`` stays as it
       is, so playing again carries on from the same point.
   * - 473–484
     - **▶▶ and ◀◀.** Move on or back, then restart the loop. That resets
       ``lastTick``, so the time spent before the click isn't counted.

Why ``requestAnimationFrame`` and not ``setTimeout``? Browsers slow down or
stop animation frames when a tab is hidden. The quiz also pauses itself when
the tab is hidden (line 943), so it doesn't race ahead while nobody's
watching.

2.6 Tagging
-----------

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.js
   :language: javascript
   :lines: 153-195
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 153–157
     - Count the tags. ``for (var k in this.tags)`` goes through each key in
       an object.
   * - 161–168
     - Tag or untag the question on screen. ``delete`` removes a key from an
       object.
   * - 170–175
     - Clear every tag.
   * - 180–187
     - Load the tags: ``localStorage`` stores them as a JSON list of keys.
       Turn the list into an object, ``{key: true, ...}``, so looking one up
       is quick.
   * - 189–195
     - Save the tags as a list, or remove the save if there are none. The
       second argument to ``filter`` (``this``) sets what ``this`` means
       inside the function.

``updateTagUI`` (lines 197–214) shows whether the current question is
tagged, on the ⚑ button, the slide, and the numbered grid.

2.7 The other parts
-------------------

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Lines
     - What they do
   * - 325–338
     - The "2 / 4" progress, and the play button's ▶ or ❚❚.
   * - 486–564
     - **Shortcuts on ◀◀ and ▶▶:** Shift (or a long press) goes by section,
       Alt skips without the answer (or replays the question), and Ctrl goes
       to the first or last question. ``arrow`` works out which one was
       meant.
   * - 566–651
     - **#** opens a grid of numbered buttons, grouped and coloured by
       section, to jump to any question.
   * - 652–658
     - **↻ Restart:** back to the start screen.
   * - 662–790
     - **⚙ Settings.** Changes apply straight away. Changing the section
       time rebuilds the deck **without** losing the current question
       (``rebuildKeepingPlace``).
   * - 796–833
     - **🖨 Print:** a table of questions and answers, to cut into strips and
       fold down the middle. Printing works the same way as flashcards.
   * - 837–876
     - Connect the buttons. A **long press** uses ``setTimeout``: if the
       press is still down after 0.55 seconds, it acts as if Shift were held,
       and the ``click`` that follows is ignored. This helps on touch screens
       and whiteboards, which have no Shift key.
   * - 888–919
     - **Keys:** left and right arrows (with Shift, Alt or Ctrl as above),
       Space or K to play or pause, F for full screen, R to restart, and T
       to tag.
   * - 922–928
     - Clicking the slide moves on.
   * - 931–956
     - In full screen, hide the toolbar and cursor until the mouse moves.
   * - 942–944
     - Pause when the tab is hidden.
   * - 970–982
     - Number each quiz on the page (for the save name), and make a
       ``FlashQuiz`` for each, once only.

flashquiz has **no** shared Print/activitygroup section, so it can't unlock
an activitygroup.

----

Part 3 – The CSS (``flashquiz.css``)
====================================

The answer's fade-in:

.. literalinclude:: /_ext/flashquiz/_static/flashquiz.css
   :language: css
   :lines: 200-220
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 203–207
     - ``cqi`` is a **container query unit**: 1% of the width of the
       quiz (not the screen). Because the quiz is a "container" (``container-
       type: inline-size``, line 42), the text grows and shrinks with it, the
       same in a narrow column, a wide page, or full screen. ``clamp(min,
       preferred, max)`` keeps the size between a minimum and a maximum.
   * - 205
     - The section's colour, from ``--fq-accent`` (JS line 252).
   * - 210–212
     - At first: invisible, and a little smaller. ``transition`` animates
       any change to ``opacity`` and ``transform`` over 0.45 seconds.
   * - 217–220
     - With ``fq-shown``, fully visible and full size. So the answer fades
       and grows in. Because it was only invisible (not removed), it keeps
       its space, and the question doesn't jump.

The stage's height is ``max(300px, 56.25cqw)`` (line 145): 56.25% of its
width, which is the 16:9 shape of a projector screen, but never shorter than
300 pixels.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change ``:answer-time:`` to ``1``.
#. Add ``:loop:``. During the quiz, press **T** on a question to tag it.
   After the last question, the next round is just the tagged ones.
#. Add ``:section-time: 0``. The section title slides disappear.
#. Add ``:theme: ocean`` and ``:shuffle:``.
