==================================
How the clozegroup extension works
==================================

This page explains the ``clozegroup`` extension. It groups several
:doc:`cloze <cloze_explained>` questions into one test, shown one at a time,
with navigation buttons, a progress bar and one score for the whole group.

**How to read this page:**

#. Start with :ref:`clozegroup-big-picture` and
   :ref:`clozegroup-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`cloze_explained` first. This page explains how a group takes
control of the cloze questions inside it. :doc:`mcqgroup_explained` and
:doc:`quizgroup_explained` work the same way, so this page is the place to
learn the idea.

Try it. Press **Start Cloze Test** first:

.. clozegroup::
    :nav-position: both
    :show-instant-feedback:

    .. cloze:: python

        def @@add@@(a, b):
            return a @@+@@ b

    .. cloze:: python

        for @@i@@ in range(10):
            @@print@@(i)

.. code-block:: rst

    .. clozegroup::
        :nav-position: both
        :show-instant-feedback:

        .. cloze:: python

            def @@add@@(a, b):
                return a @@+@@ b

        .. cloze:: python

            for @@i@@ in range(10):
                @@print@@(i)

The options (each also works with ``_`` instead of ``-``, such as
``:nav_position:``):

.. list-table::
   :widths: 35 65
   :header-rows: 1

   * - Option
     - What it does
   * - ``:nav-position:``
     - Where the First/Prev/Next/Last buttons go: ``top``, ``bottom``
       (default) or ``both``.
   * - ``:show-instant-feedback:``
     - Show an "Instant Feedback" tick box. When ticked, each question is
       marked as soon as all its gaps are filled.
   * - ``:enable-instant-feedback:``
     - Start with that box already ticked.
   * - ``:shuffle-questions:``
     - Put the questions in a random order.
   * - ``:num-questions:``
     - Use only this many questions, chosen at random.


.. _clozegroup-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)        IN THE STUDENT'S BROWSER
    ──────────────────────────────────        ────────────────────────

      .. clozegroup::                          Progress ████░░ 50%   Gaps Correct: 0 / 4
         .. cloze::   ┐                        [Start] [Check Group Answers] [Reset Group]
         .. cloze::   ┘ built as normal        ┌─ Cloze Task 1 ────────────────┐
            │           cloze questions        │  ...                          │
            ▼                                  └───────────────────────────────┘
      clozegroup.py                            [« First] [‹ Prev]  Question 1 of 2  [Next ›] [Last »]
      writes the header, buttons and
      navigation around them          ─ HTML ─▶  clozegroup.js
                                                 takes over: removes each cloze's
                                                 own buttons, shows one at a time,
                                                 and marks them all together

Each cloze question inside the group is still a normal cloze question, built
by ``cloze.py`` and run by ``cloze.js``. So students still drag and tap words
the usual way. clozegroup sits on top and:

* **removes** each cloze's own Check and Reset buttons,
* **shows** one question at a time (or all at once),
* **locks** the gaps until **Start** is pressed,
* **watches** the gaps, to update the progress bar,
* **marks** every gap at once when **Check Group Answers** is pressed.

It doesn't change ``cloze.js`` at all. It works by looking at the cloze
questions' HTML (their gaps, tokens and ``data-correct``) and changing their
classes.


.. _clozegroup-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``clozegroup.py`` lines 138–153) reads the options and builds the
   cloze questions inside as normal (``nested_parse``).
#. ``visit`` writes the header, buttons and top navigation (lines 59–107).
   ``depart`` writes the bottom navigation (lines 110–120). The cloze
   questions are written in between.

B. When a student opens the page
--------------------------------

3. ``cloze.js`` sets up each cloze question as usual.
4. ``clozegroup.js`` removes their Check and Reset buttons (line 25), chooses
   which questions to use and numbers them (lines 81–115), shows the first one
   and locks every gap (lines 355–358).

C. During the test
------------------

5. **Start** unlocks the gaps (lines 371–384).
6. Each time a word is placed, the progress bar updates (lines 237–300 and
   422–426). With Instant Feedback on, a question is marked once all its gaps
   are filled.
7. **Next**, **Prev**, **First** and **Last** move between questions (lines
   386–389). **All Q Mode** shows them all at once (lines 391–396).
8. **Check Group Answers** locks everything and marks every gap (lines
   398–409).
9. **Reset Group** empties everything (lines 411–419).

----

Part 1 – The Python (``clozegroup.py``)
=======================================

1.1 The navigation bar
----------------------

.. literalinclude:: /_ext/clozegroup/clozegroup.py
   :language: python
   :lines: 38-51
   :lineno-match:

A function that gives back the HTML for one navigation bar: First and Prev
on the left, "Question 1 of 0" in the middle, and Next and Last on the right.
The two numbers are in ``<span>`` elements so the JavaScript can change
them. ``&laquo;``, ``&lsaquo;``, ``&rsaquo;`` and ``&raquo;`` are HTML codes
for «, ‹, › and ». It's a function because the bar can appear twice (at the
top and the bottom).

1.2 ``visit``: the header
-------------------------

.. literalinclude:: /_ext/clozegroup/clozegroup.py
   :language: python
   :lines: 59-107
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 60–64
     - Read the settings stored on the node by ``run``.
   * - 66–75
     - Build the ``data-`` attributes that pass the settings to the
       JavaScript. Each one is only added if it's needed.
       *Syntax:* :ref:`data attributes <js-data-attributes>`.
   * - 77
     - Open the group's ``<div>``.
   * - 78–88
     - The top row: the progress text and bar (the bar's fill starts at 0%
       wide), the score badge, and the **All Q Mode** button.
   * - 89–92
     - The action bar: **Start**, **Check Group Answers** and **Reset
       Group**.
   * - 95–99
     - With ``:show-instant-feedback:``, a tick box. ``checked`` ticks it at
       the start, if ``:enable-instant-feedback:`` was used.
   * - 103–104
     - A navigation bar at the top, if wanted.
   * - 106–107
     - Close the header and open the container that the cloze questions go
       in.

1.3 ``depart``: the footer
--------------------------

.. literalinclude:: /_ext/clozegroup/clozegroup.py
   :language: python
   :lines: 110-120
   :lineno-match:

Close the question container, add a navigation bar at the bottom if wanted,
add a hidden **Back to Top** button (used in All Q Mode), and close the
group.

1.4 The directive
-----------------

.. literalinclude:: /_ext/clozegroup/clozegroup.py
   :language: python
   :lines: 123-153
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 125–136
     - Each option is listed twice, once with ``_`` and once with ``-``, so
       either spelling works.
   * - 140–144
     - Read each option, accepting either spelling. For example, line 141
       tries ``num_questions``, then ``num-questions``, then ``None``.
   * - 146–150
     - Store the settings on the node, for ``visit`` to read.
   * - 152
     - Build the cloze questions inside as normal RST.

Lines 158–189 are the page assets and ``setup``, as in every extension. The
marker is ``clozegroup-block`` (line 77).

----

Part 2 – The JavaScript (``clozegroup.js``)
===========================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–428
     - The group. Explained below.
   * - 430–553
     - The Full screen button, the same as ``fillin.js`` (:ref:`fillin-part-3`).
       Line 437 skips nothing, because a group isn't inside another group.

2.1 Shuffling helpers
---------------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 1-20
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1–2
     - Once the page has loaded, find every clozegroup.
   * - 4–9
     - Shuffle an array in place (the Fisher–Yates shuffle, as in
       :doc:`classifying_explained`).
   * - 11–20
     - Shuffle the cloze questions in a group, by moving each one to the end
       of the container in the new order.

2.2 Taking over the cloze questions
-----------------------------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 22-59
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 22
     - For each group (to line 427)...
   * - 24–25
     - Find each cloze question's own Check/Reset panel and **remove** it.
       The group's buttons replace them. This works because ``cloze.js`` has
       already run and found its buttons, and now they're simply gone from
       the page.
   * - 27–28
     - All the cloze questions in the group. None? Stop.
   * - 30–31
     - The ``:num-questions:`` setting, as a number, or ``null``.
   * - 33–37
     - The group's state: the questions in use, which one is showing, whether
       it's showing one at a time (*wizard mode*), whether the test has
       started, and a timer (see 2.7).
   * - 39–59
     - Find all the group's parts: progress text and bar, score, buttons, tick
       box, navigation bars and the number ``<span>`` elements. ``btnsFirst``
       and the rest are arrays, because with ``:nav-position: both`` there
       are **two** of each button.

2.3 Counting and checking gaps
------------------------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 61-79
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 61–67
     - Count the gaps in all the questions in use.
   * - 69–74
     - Is a gap filled? It counts as filled if it has an element inside (a
       token), or text other than "Drop here", or a ``data-word``. Checking
       several ways makes it work even if ``cloze.js`` changes how it fills a
       gap. ``/^Drop here$/i`` is a regular expression for exactly "Drop
       here", with capitals not mattering (``i``).
   * - 76–79
     - Is every gap in a question filled? ``.every`` is ``true`` only if the
       test passes for every gap.
       *Syntax:* :ref:`.every <js-array-methods>`.

2.4 Choosing and numbering the questions
----------------------------------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 81-115
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 82–84
     - With ``:shuffle-questions:`` **or** ``:num-questions:``, shuffle them
       (so a random few are chosen).
   * - 86
     - The questions in their (new) page order.
   * - 88–96
     - If only some are wanted, keep the first few
       (``slice(0, numQuestionsTarget)``) and hide the rest. Each one in use
       is marked with ``data-active-question``. ``delete b.dataset.activeQuestion``
       removes that attribute from the others.
   * - 97–100
     - Otherwise, use them all.
   * - 102–110
     - Give each question a heading, "Cloze Task 1", "Cloze Task 2" ... It's
       only made if it isn't there already. ``prepend`` puts it at the top
       of the question.
   * - 112–114
     - Write the total number of gaps in the score badge, and the number of
       questions in "Question 1 of ...".

2.5 Locking, and showing questions
----------------------------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 117-167
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 117–129
     - Lock or unlock every gap by adding or removing ``disabled``.
       ``cloze.js`` already ignores drops on a gap with that class (see
       :doc:`cloze_explained`, section 2.2), so the group can lock gaps
       without any change to ``cloze.js``.
   * - 131–133
     - Lock or unlock the Instant Feedback tick box.
   * - 135–155
     - **One at a time:** show only the question at ``currentIndex`` and hide
       the others, show the navigation bars, hide Back to Top, update
       "Question 1 of 2", and switch off First/Prev on the first question and
       Next/Last on the last.
   * - 156–166
     - **All at once:** show every question, hide the navigation bars, and
       show Back to Top.

2.6 Marking
-----------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 169-235
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 169–182
     - ``clearBlockValidation``: remove the green and red from one question's
       gaps, empty their ✓/✕ text, and hide any finished code.
   * - 184
     - ``evaluateBlock(block, isInstant)`` marks one question and gives back
       how many gaps are right. ``isInstant = false`` gives the setting a
       default value when it isn't passed.
   * - 187–190
     - For Instant Feedback, only mark a question once **all** its gaps are
       filled. Until then, clear it and count 0.
   * - 194–205
     - For each gap, find the word in it, trying ``data-word`` first, then
       the token's text, then the gap's own text. Again, several ways, to be
       safe.
   * - 212–218
     - A right word: green, "✓ Correct!", and count it.
   * - 219–225
     - A wrong word: red, with the answer. An **empty** gap is left
       uncoloured (``else if (actual)``).
   * - 228–232
     - Show the finished code only if every gap is right.
   * - 234
     - Give back the number right.

2.7 Keeping the progress bar up to date
---------------------------------------

The hard part of a group is knowing **when** something changed. The words
are placed by ``cloze.js``, inside its own listeners, so clozegroup isn't told
directly. It uses three ways to notice.

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 237-300
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 238–240
     - The number of gaps, whether the group has been checked, and whether
       Instant Feedback is on.
   * - 242–248
     - Before Start (and not checked): clear everything and show 0.
   * - 250–267
     - Count the filled gaps. Then, depending on the state: mark every
       question fully (after Check), mark only finished questions (Instant
       Feedback), or clear the marks.
   * - 269–272
     - The progress is the percentage of gaps **filled** (not right). It sets
       both the text and the bar's width. ``Math.round`` rounds to a whole
       number.
   * - 274–276
     - Show the score only after Check or with Instant Feedback.
   * - 279–290
     - **Polling.** ``setInterval(fn, 50)`` runs ``fn`` every 50
       milliseconds until it's stopped. Here it updates the stats 50 times
       (2.5 seconds), then stops itself with ``clearInterval``. Line 280
       stops any earlier timer first, so two never run at once.
   * - 292–300
     - **Watching.** A ``MutationObserver`` on each gap runs ``updateGroupStats``
       whenever the gap's contents change (``childList: true``), including
       anything deeper inside it (``subtree: true``).

**Why both?** The MutationObserver catches a word going into a gap straight
away. Polling for a short time after every click or drop (lines 423–426) is
a backup, in case something changes in a way the observer misses. It works,
but it's a "belt and braces" approach.

2.8 Resetting
-------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 302-339
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 303–305
     - Not started, not checked, and no timer running.
   * - 307
     - Choose and number the questions again (so a shuffled group gets a new
       order).
   * - 309–331
     - For every cloze question: empty each gap, remove its classes and ✓/✕
       text, show every word in the bank again, and hide the finished code.
       This is the same job as cloze's own Reset button, which the group
       removed.
   * - 333–338
     - Switch Check off and Start on, show 0, go back to question 1, and
       redraw.

2.9 Blocking clicks before Start
--------------------------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 341-358
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 342–352
     - A click listener with ``true`` as its **third** argument. Normally a
       click is handled on the way **up**, from the element clicked to its
       parents. ``true`` makes this listener run on the way **down**, before
       the click reaches the word or gap (this is called the *capture*
       phase). So the group sees the click first.
   * - 345–349
     - A click on a word or gap before Start? ``stopPropagation`` stops it
       going any further, so ``cloze.js``'s own listeners never hear it.
   * - 355–358
     - Set everything up: unlock the tick box, reset, lock every gap, and
       start watching the gaps.

2.10 The buttons
----------------

.. literalinclude:: /_ext/clozegroup/_static/clozegroup.js
   :language: javascript
   :lines: 360-428
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 361–363
     - Ticking or unticking Instant Feedback updates the marks straight away.
       ``change`` fires when a tick box is changed.
   * - 365–369
     - **Back to Top:** scroll smoothly to the top of the group.
   * - 371–384
     - **Start:** reset, mark as started, unlock the gaps, lock the tick box,
       and switch Start off and Check on.
   * - 386–389
     - **First / Prev / Next / Last:** change ``currentIndex`` (within the
       limits) and redraw. ``currentIndex--`` means "subtract 1".
   * - 391–396
     - **All Q Mode / 1 Q Mode:** flip between the two views. ``!isWizardMode``
       is the opposite of the current value.
   * - 398–409
     - **Check Group Answers:** mark the group as checked, lock the gaps, and
       update the stats, which now marks every gap.
   * - 411–419
     - **Reset Group:** reset everything and lock the gaps until Start.
   * - 422–426
     - After any change, click, drop or touch inside the group, update the
       stats, or start the short polling.

----

Part 3 – The CSS (``clozegroup.css``)
=====================================

``clozegroup.css`` styles the header, the progress bar, the buttons and the
navigation bars. Most of it is ordinary layout. The progress bar's fill is a
coloured ``<div>`` whose ``width`` the JavaScript sets (JS line 272), so
"50%" fills half the bar.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add ``:shuffle-questions:`` and reload a few
   times.
#. Add ``:num-questions: 1``. Only one of the two questions is used.
#. ``clozegroup.js`` line 109: change ``Cloze Task`` to ``Question``.
#. ``clozegroup.py`` line 90: change ``Start Cloze Test`` to ``Begin``.
