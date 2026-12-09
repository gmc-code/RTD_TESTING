====================================
How the quizgroup extension works
====================================

This page explains the ``quizgroup`` extension. Like clozegroup and
mcqgroup, it shows several questions one at a time with navigation, a
progress bar and one score. The difference is that it can **mix question
types**: multichoice, cloze, gapfill, classifying and fillin questions in one
quiz.

Read :doc:`clozegroup_explained` first. quizgroup works the same way, and
this page concentrates on the one big new idea: **adapters**.

**How to read this page:**

#. Start with :ref:`quizgroup-big-picture` and :ref:`quizgroup-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Try it. Press **Start Quiz** first:

.. quizgroup::
    :nav-position: both
    :show-instant-feedback:

    .. multichoice::

        What is the chemical symbol for silver?

        [ ] Au | Incorrect. Au is gold.
        [x] Ag | Correct!

    .. fillin::

        Plants make glucose by @@photosynthesis@@.

    .. gapfill::

        To run code only when something is true, use @@if | for | def@@.

    .. cloze:: python

        def @@square@@(val):
            return val @@*@@ val

.. code-block:: rst

    .. quizgroup::
        :nav-position: both
        :show-instant-feedback:

        .. multichoice::

            What is the chemical symbol for silver?

            [ ] Au | Incorrect. Au is gold.
            [x] Ag | Correct!

        .. fillin::

            Plants make glucose by @@photosynthesis@@.

        .. gapfill::

            To run code only when something is true, use @@if | for | def@@.

        .. cloze:: python

            def @@square@@(val):
                return val @@*@@ val

The options are the same as clozegroup's: ``:nav-position:``,
``:show-instant-feedback:``, ``:enable-instant-feedback:``,
``:shuffle-questions:`` and ``:num-questions:``.


.. _quizgroup-big-picture:

The big picture
===============

A group has to do the same few jobs for every question: lock it, unlock it,
check whether it's answered, mark it, and reset it. But each question type
does those jobs differently. Locking a multichoice question means switching
off radio buttons, while locking a cloze question means adding ``disabled``
to its gaps.

quizgroup solves this with an **adapter** for each type. An adapter is an
object holding the same set of functions, written to suit one type:

.. code-block:: text

    QuestionAdapters
    ├── multichoice   { match, getType, getPoints, isAnswered, lock, unlock, reset, evaluate, ... }
    ├── cloze         { match, getType, getPoints, isAnswered, lock, unlock, reset, evaluate, ... }
    ├── gapfill       { ... the same names ... }
    ├── classifying   { ... the same names ... }
    └── fillin        { ... the same names ... }

The rest of the group never needs to know which type a question is. To lock
every question, it does this:

.. code-block:: javascript

    activeBlocks.forEach((block) => {
        const adapter = getAdapterForBlock(block);   // find the right adapter
        if (adapter) adapter.lock(block);            // same call for every type
    });

Each adapter's ``lock`` does the right thing for its own type. This idea,
where the same call does different things depending on the object, is called
**polymorphism**. It means a new question type could be added by writing one
more adapter, without changing the rest of the group.

Every adapter has these functions:

.. list-table::
   :widths: 25 75
   :header-rows: 1

   * - Function
     - What it does
   * - ``match(block)``
     - ``true`` if this adapter is for this question (by its class).
   * - ``getType()``
     - The label for the question's heading, such as ``MCQ`` or ``Cloze``.
   * - ``getPoints(block)``
     - How many points the question is worth. 1 for multichoice, one per gap
       or item for the others.
   * - ``isAnswered(block)``
     - ``true`` if **anything** has been answered.
   * - ``isFullyAnswered(block)``
     - ``true`` if **everything** has been answered.
   * - ``lock(block)``
     - Stop the question being changed.
   * - ``unlock(block, isStarted)``
     - Allow changes again (only once the quiz has started).
   * - ``clearValidation(block)``
     - Remove the green, red and feedback.
   * - ``reset(block)``
     - Empty the question and lock it.
   * - ``evaluate(block, isInstant)``
     - Mark the question, and give back ``{ score, maxScore }``.


.. _quizgroup-step-by-step:

What happens, step by step
==========================

This is the same as clozegroup, except that every job goes through an
adapter.

A. When ``make html`` runs
--------------------------

#. ``quizgroup.py`` writes the header, buttons and navigation around the
   questions, as in clozegroup.

B. When a student opens the page
--------------------------------

2. Each question's own extension sets it up as usual.
3. ``quizgroup.js`` removes each question's own buttons (lines 571–574),
   chooses and labels the questions (lines 622–661), and resets and locks
   them (lines 786–809).

C. During the quiz
------------------

4. **Start Quiz** unlocks every question through its adapter (lines
   849–865).
5. Typing, picking or dropping updates the progress, and with Instant
   Feedback, marks finished questions (lines 715–761 and 902–917).
6. **Check Quiz Answers** marks every question through its adapter and adds
   up the points (lines 879–890).
7. **Reset Quiz** resets every question through its adapter (lines
   892–899).

----

Part 1 – The Python (``quizgroup.py``)
======================================

The Python is the same as ``clozegroup.py`` (see
:doc:`clozegroup_explained`, Part 1), with different wording on the buttons:
"Start Quiz", "Check Quiz Answers" and "Reset Quiz".

----

Part 2 – The JavaScript (``quizgroup.js``)
==========================================

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Lines
     - What it is
   * - 1–45
     - Shuffling helpers.
   * - 47–567
     - The five adapters, and a function to choose one.
   * - 569–918
     - The group itself.
   * - 921–1049
     - The Full screen button. Like ``fillin.js`` (:ref:`fillin-part-3`),
       with the same small changes as structuredquestion
       (:doc:`structuredquestion_explained`, section 2.6).

2.1 Helpers
-----------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 1-45
   :lineno-match:

These are the same helpers as mcqgroup's and clozegroup's: shuffle an array,
write letters on multichoice choices, shuffle one question's choices, and
shuffle the questions. Line 39 lists every type of question the group knows.

2.2 One adapter in full: multichoice
------------------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 47-147
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 48
     - ``QuestionAdapters`` is one object holding the five adapters, each
       stored under its type's name.
   * - 50
     - The multichoice adapter is itself an object. Each of its properties
       is a function, written ``name: (inputs) => ...``.
       *Syntax:* :ref:`arrow functions <js-arrow>`.
   * - 51
     - It's a multichoice question if it has the class
       ``multichoice-block``.
   * - 52–53
     - Its heading label is "MCQ", and it's worth 1 point.
   * - 54–61
     - Answered if any radio button or tick box is ticked. For multichoice,
       "answered" and "fully answered" are the same.
   * - 62–70
     - Lock by switching the inputs off. Unlock only if the quiz has started
       and this question hasn't been marked.
   * - 71–78
     - Remove the colours and hide the feedback.
   * - 79–101
     - Untick and switch off every input, remove every colour, and shuffle
       the choices again if the question shuffles.
   * - 102
     - ``evaluate`` marks the question. ``isInstant = false`` is a default
       value.
   * - 104
     - No choices? Score 0 out of 1.
   * - 106–111
     - Instant Feedback but nothing picked yet? Clear it and score 0.
       ``QuestionAdapters.multichoice.isAnswered`` calls another function in
       the same adapter.
   * - 116–137
     - For each choice: a ticked right one is green, a ticked wrong one is red
       and spoils the score, and an unticked right one also spoils the score.
       The feedback is shown for ticked choices.
   * - 139–142
     - With Instant Feedback, once answered, mark the question as checked and
       lock it.
   * - 144–145
     - Give back ``{ score, maxScore }``: 1 out of 1 if at least one choice was
       picked and there were no mistakes, otherwise 0 out of 1. An object
       like this is an easy way for a function to give back two values.

2.3 The other four adapters
---------------------------

Each one has the same function names, written for its type. They work the
same way as the question types' own marking, explained on their pages.

.. list-table::
   :widths: 18 14 68
   :header-rows: 1

   * - Adapter
     - Lines
     - How it does its jobs
   * - cloze
     - 150–280
     - Points: one per gap. Locks by adding ``disabled`` to each gap.
       Marking is the same as clozegroup's ``evaluateBlock``
       (:doc:`clozegroup_explained`, section 2.6). Instant Feedback marks it
       once every gap is filled.
   * - gapfill
     - 283–371
     - Points: one per drop-down list. Locks by switching the lists off.
       Compares each list's value with its ``data-correct``, exactly
       (:doc:`gapfill_explained`).
   * - classifying
     - 374–444
     - Points: one per item. Compares each list's value with
       ``data-correct-bin`` and colours each **row**
       (:doc:`classifying_explained`).
   * - fillin
     - 447–557
     - Points: one per text box. Compares the typed text with
       ``data-correct``, ignoring capitals unless case-sensitive
       (:doc:`fillin_explained`).

The cloze adapter:

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 149-280
   :lineno-match:

The gapfill adapter:

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 282-371
   :lineno-match:

The classifying adapter:

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 373-444
   :lineno-match:

The fillin adapter:

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 446-557
   :lineno-match:

The fillin adapter is the only one whose ``evaluate`` takes a **third**
input, ``triggerMode``, which says what caused the marking:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 497–500
     - With Instant Feedback, don't mark while the student is still typing
       (``triggerMode === "input"``). Otherwise a box would turn red after the
       first letter.
   * - 502–505
     - Not all boxes filled? Clear the marks, unless the student has just
       left a box (``"focusout"``).
   * - 515–523
     - With Instant Feedback, leave empty boxes uncoloured.
   * - 541
     - An empty box is marked wrong only after Check (``!isInstant``).

The other adapters simply ignore the third input. JavaScript allows a
function to be given more inputs than it lists, and the extras are ignored.

2.4 Choosing the adapter
------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 560-567
   :lineno-match:

Try each adapter's ``match`` in turn and give back the first that fits, or
``null`` if none does. A question of an unknown type is then simply skipped
by every job (``if (adapter) ...``).

2.5 Taking over the questions
-----------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 569-620
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 571–574
     - Remove each question's own button panel, whatever its type. (The CSS
       also hides them, as a backup.)
   * - 576–579
     - All the questions. None? Stop.
   * - 581–611
     - The settings, the state and the group's parts, as in clozegroup
       (:doc:`clozegroup_explained`, section 2.2).
   * - 613–620
     - The quiz's total points: add up ``getPoints`` from each question's
       adapter. A multichoice question adds 1, and a fillin question with 3
       boxes adds 3.

2.6 Choosing, labelling, locking and showing
--------------------------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 622-679
   :lineno-match:

This matches clozegroup (section 2.4), with two adapter changes:

* Lines 645–656 label each question with its adapter's ``getType()``, so the
  headings read "MCQ 1", "Fill-In 2", "GapFill 3", "Cloze 4" ...
* Lines 663–675 lock and unlock **through the adapters**.

``renderView`` (lines 681–713) shows one question or all of them, as in
clozegroup.

2.7 Progress and score
----------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 715-761
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 715
     - ``triggerMode`` says what caused the update (``"input"``,
       ``"change"``, ``"focusout"``, ``"check"`` ...). It's passed on to
       ``evaluate`` (for the fillin adapter).
   * - 719–728
     - Before Start: clear everything and show 0.
   * - 733–750
     - For each question, through its adapter: count it if answered, then
       mark it fully (after Check), mark it for Instant Feedback, or clear
       it. ``res.score`` is the score from the object ``evaluate`` gives
       back.
   * - 752–756
     - The progress is the percentage of **questions** answered.
   * - 758–760
     - Show the points only after Check or with Instant Feedback.

2.8 Watching, polling and resetting
-----------------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 763-809
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 763–784
     - Polling and watching cloze gaps, as in clozegroup (section 2.7). Only
       cloze questions need this, because the other types fire ``input`` or
       ``change`` events.
   * - 791–793
     - Put Instant Feedback back how the page started. ``defaultChecked`` is
       whether the tick box was ticked in the original HTML.
   * - 795–800
     - Choose the questions again, and reset each one through its adapter.
   * - 802–808
     - Switch Check off and Start on, show 0, go to the first question,
       redraw, and lock everything.

2.9 Blocking everything before Start
------------------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 811-836
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 812–813
     - Four kinds of event: clicks, mouse presses, pointer presses (mouse,
       pen or finger) and an element getting focus (for example, by
       pressing Tab).
   * - 814–830
     - A *capture* listener (the ``true`` on line 829) for each one, so the
       group sees it **before** the question does. See
       :doc:`clozegroup_explained`, section 2.9.
   * - 817
     - Once the quiz has started, let everything through.
   * - 818–820
     - The group's own buttons are always allowed.
   * - 821–826
     - Anything else is stopped. ``blur()`` takes the focus away from
       whatever has it, so a text box can't be typed in.
       ``typeof x === "function"`` checks that ``blur`` exists before calling
       it.
   * - 834–836
     - Set up: unlock the tick box, reset, and start watching the cloze gaps.

2.10 The buttons and events
---------------------------

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.js
   :language: javascript
   :lines: 838-919
   :lineno-match:

Lines 838–899 are the same buttons as in clozegroup (section 2.10). Start,
Check and Reset call the adapters through ``unlockAll``, ``lockAll`` and
``resetQuizState``.

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 902
     - ``input`` fires on every keystroke in a text box.
   * - 903
     - ``change`` fires when a choice or list is changed.
   * - 904–908
     - ``focusout`` fires when a fillin box loses focus (the student clicked
       or tabbed away). This is when Instant Feedback marks a fillin
       question.
   * - 909–913
     - Pressing **Enter** in a fillin box counts the same as leaving it.
   * - 914–917
     - The short polling after clicks, drops and touches, for cloze
       questions.

----

Part 3 – The CSS (``quizgroup.css``)
====================================

.. literalinclude:: /_ext/quizgroup/_static/quizgroup.css
   :language: css
   :lines: 220-227
   :lineno-match:

Inside a quizgroup, every question type's own button panel is hidden. The
JavaScript removes them too (line 574). The rest of the file styles the
header, progress bar and navigation.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add a ``classifying`` question to the group.
#. ``quizgroup.js`` line 52: change ``"MCQ"`` to ``"Multiple choice"``.
#. ``quizgroup.js`` line 53: make multichoice questions worth 2 points with
   ``getPoints: () => 2``. (The score from line 145 would also need to be
   ``2``.)
#. Tick Instant Feedback, start the quiz, and type into the fillin question.
   It isn't marked until you click away or press Enter.
