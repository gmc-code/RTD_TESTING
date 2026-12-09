=====================================
How the activitygroup extension works
=====================================

This page explains the ``activitygroup`` extension. It puts one **activity**
(such as a graph to draw) together with **questions** about it, in one box.
It can keep the questions locked until the activity has been finished.

**How to read this page:**

#. Start with :ref:`activitygroup-big-picture` and
   :ref:`activitygroup-step-by-step`. They explain what happens without much
   code.
#. Then work through the code. Every function is shown **in full, with the
   same line numbers as the real file**, followed by a table that explains
   each line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Read :doc:`fillin_explained` first: this page builds on it.

Try it. The second question stays locked until the first has full marks:

.. activitygroup::
    :title: Photosynthesis
    :reveal: check

    .. fillin::

        Plants make glucose by @@photosynthesis@@.

    .. fillin::

        The gas plants take in is @@carbon dioxide@@.

.. code-block:: rst

    .. activitygroup::
        :title: Photosynthesis
        :reveal: check

        .. fillin::

            Plants make glucose by @@photosynthesis@@.

        .. fillin::

            The gas plants take in is @@carbon dioxide@@.

The **first** directive inside is the activity, and **every directive after
it** is a question. The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:title:``
     - A heading at the top of the box.
   * - ``:reveal:``
     - ``always`` (default): questions are shown from the start.
       ``check``: locked until the activity has full marks.
       ``answer``: locked until the activity has full marks **or** its
       answer is shown.
   * - ``:questions-title:``
     - The heading above the questions (default ``Questions``).
   * - ``:locked-message:``
     - The message shown while the questions are locked.
   * - ``:no-print:``
     - Leaves out the Print button.


.. _activitygroup-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      .. activitygroup::                          ┌─ activity ──────────┐
         .. fillin::     ← activity               │  (fillin, graphing) │
         .. fillin::     ← question               └──────────┬──────────┘
            │                                                │ full marks:
            ▼                                                │ fires
      activitygroup.py                                       │ "activitygroup:complete"
      splits the content in two,                             ▼
      lets Sphinx build each part,   ── HTML ──▶   activitygroup.js
      and wraps them in <div>s                     hears the event and
                                                   unlocks the questions

The key idea is that **activitygroup doesn't know how any activity works.**
It doesn't check graphs or text boxes itself. Instead, there is an agreement
(a *protocol*) that any activity can follow:

#. The activity marks itself with a ``data-activitygroup-events`` attribute,
   meaning "I can say when I'm finished".
#. When it is finished, it fires an event called ``activitygroup:complete``,
   saying how (``"check"`` for full marks or ``"answer"`` for answer shown).

The Print section of each question extension's JavaScript does both of these
(see :doc:`fillin_explained`, Part 4). activitygroup just listens.

Here is the HTML the Python writes for the example (shortened):

.. code-block:: html

    <div class="activitygroup-block" data-reveal="check">
      <div class="activitygroup-title">Photosynthesis</div>
      <div class="activitygroup-activity">
        ... the first fillin question ...
      </div>
      <div class="activitygroup-lock-notice">🔒 Complete the activity above ...</div>
      <div class="activitygroup-questions">
        <div class="activitygroup-questions-title">Questions</div>
        ... the second fillin question ...
      </div>
      <div class="activitygroup-controls">
        <button class="activitygroup-btn-print">Print activity and questions</button>
      </div>
    </div>


.. _activitygroup-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. For each ``.. activitygroup::``, Sphinx calls ``run`` (``activitygroup.py``
   lines 113–150).
#. ``_split_index`` (lines 100–111) finds where the first directive ends,
   which is where the questions start.
#. ``run`` asks Sphinx to build the activity part and the questions part
   separately, as if they were ordinary RST (lines 130–144).
#. When the HTML is written, the visit and depart functions (lines 48–82)
   wrap each part in its own ``<div>``.

B. When a student opens the page
--------------------------------

5. The page loads, and every extension's script sets itself up.
6. A moment later, ``activitygroup.js`` sets up each group (lines 81–91).
7. If the questions should be locked, the group gets the class
   ``activitygroup-locked``, which the CSS uses to hide them (lines 31–32).
8. It starts listening for the activity's ``activitygroup:complete`` event
   (lines 42–45).

C. When the activity is finished
--------------------------------

9. The activity fires ``activitygroup:complete``.
10. ``activitygroup.js`` checks the ``how`` against the ``:reveal:`` option,
    and if it matches, unlocks the questions (lines 18–29 and 44).

The rest of the page goes through this code in full.

----

Part 1 – The Python (``activitygroup.py``)
==========================================

1.1 Settings at the top
-----------------------

.. literalinclude:: /_ext/activitygroup/activitygroup.py
   :language: python
   :lines: 25-40
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 25
     - A *logger*, used to print warnings while the site builds (lines 119
       and 146).
   * - 27
     - A pattern that matches the first line of any directive: ``..``, a
       space, a name, then ``::``. So ``.. fillin::`` and ``.. graphing::``
       both match.
   * - 29–32
     - The default lock messages, one for each ``:reveal:`` setting.
   * - 35–40
     - **Two** node types: one for the whole group, and one for each part
       (the activity, or the questions).

1.2 Writing the HTML
--------------------

.. literalinclude:: /_ext/activitygroup/activitygroup.py
   :language: python
   :lines: 48-82
   :lineno-match:

**Visit and depart.** In fillin, ``visit`` wrote everything and then skipped
the rest. Here the group **contains** other directives, so the work is split
in two:

* ``visit`` runs when Sphinx **enters** the node. It writes the opening tags.
* Sphinx then writes everything inside the node (the activity and questions)
  in the usual way.
* ``depart`` runs when Sphinx **leaves** the node. It writes the closing
  tags.

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 48–50
     - Open the group's ``<div>``. ``data-reveal`` passes the ``:reveal:``
       setting to the JavaScript.
       *Syntax:* :ref:`data attributes <js-data-attributes>`.
   * - 51–53
     - If there is a title, write it (escaped, so it's safe HTML).
   * - 56–62
     - Leaving the group: add the Print button (unless ``:no-print:`` was
       used), then close the ``<div>``.
   * - 65–68
     - Entering a part. For the activity, just open its ``<div>`` and stop.
   * - 70–74
     - For the questions: if there is a lock message, write it first.
       ``\U0001F512`` is the 🔒 emoji. ``aria-live="polite"`` tells screen
       readers to read the message out when it changes.
   * - 75–78
     - Open the questions' ``<div>``, with its heading.
   * - 81–82
     - Leaving any part: close its ``<div>``.

1.3 The directive and its options
---------------------------------

.. literalinclude:: /_ext/activitygroup/activitygroup.py
   :language: python
   :lines: 85-98
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 85–86
     - A checker for ``:reveal:``. ``directives.choice`` only accepts one of
       the listed words, and gives an error for anything else.
   * - 90
     - The directive has content (the activity and questions).
   * - 92–98
     - The options it accepts. ``reveal`` uses the checker from line 85.

1.4 Finding where the questions start
-------------------------------------

The content is one list of lines. This function finds where the first
directive (the activity) ends.

.. literalinclude:: /_ext/activitygroup/activitygroup.py
   :language: python
   :lines: 100-111
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 103
     - Make an ordinary list of the content lines.
   * - 104–105
     - Find the number of the first line that starts a directive.
       ``enumerate`` gives each line with its number. ``next(..., None)``
       gives the first match, or ``None`` if there is none.
   * - 106–107
     - No directive at all? Give back ``None``.
   * - 108–110
     - Go through the lines after it. The activity's own lines are all
       indented. The first non-blank line that **isn't** indented
       (``not lines[i][0].isspace()``) is the start of the next directive,
       so that's where the questions start.
   * - 111
     - No such line: everything is the activity.

**Example:**

.. code-block:: text

    line 0   .. fillin::                          ← first directive starts
    line 1                                        (blank)
    line 2       Plants make glucose by ...       (indented: part of the activity)
    line 3                                        (blank)
    line 4   .. fillin::                          ← not indented: questions start here

Here ``_split_index`` gives back 4.

1.5 ``run``: building the two parts
-----------------------------------

.. literalinclude:: /_ext/activitygroup/activitygroup.py
   :language: python
   :lines: 113-150
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 114
     - Give an error if the directive is empty.
   * - 115
     - Read ``:reveal:``, or ``always`` if it wasn't given.
   * - 117–123
     - Find the split. If there's no directive at all, print a warning while
       building and treat everything as the activity.
   * - 125–128
     - Make the group node and store its settings on it.
   * - 130–131
     - Make the activity part.
   * - 132
     - ``nested_parse`` asks Sphinx to build some RST lines **as normal
       RST**, putting the results inside ``activity``. ``self.content[:split]``
       is the lines before the split. This is how a directive can contain
       other directives: Sphinx builds the inner fillin as usual.
   * - 133
     - Add the activity to the group. ``+=`` adds a child node.
   * - 135
     - The lines after the split are the questions.
   * - 136
     - Are any of them not blank?
   * - 137–142
     - Make the questions part, with its heading and lock message. With
       ``always``, there's no lock message. Otherwise, use the
       ``:locked-message:`` option, or the default for that ``:reveal:``.
       ``a or b`` gives ``b`` if ``a`` is empty.
   * - 143–144
     - Build the questions as normal RST and add them to the group.
       ``self.content_offset + split`` keeps the line numbers in any error
       messages correct.
   * - 145–148
     - No questions, but ``:reveal:`` was set? Warn that it does nothing.
   * - 150
     - Give back the group.

1.6 Page assets and ``setup``
-----------------------------

.. literalinclude:: /_ext/activitygroup/activitygroup.py
   :language: python
   :lines: 155-188
   :lineno-match:

The page-assets block is the same as in every extension (explained in
:doc:`speak_role_explained`, section 1.2). The marker is
``activitygroup-block``, the class from line 50, and the two files are
listed on lines 156–159. ``setup`` registers both node types (lines
173–176), the directive and the static folder. Both node types are left
out of PDF and plain-text builds, as explained in :doc:`fillin_explained`
(section 1.5).

----

Part 2 – The JavaScript (``activitygroup.js``)
==============================================

The whole file is an IIFE (lines 6–92), so its names stay private. See
:ref:`js-iife`.

2.1 Finding the parts of a group
--------------------------------

.. literalinclude:: /_ext/activitygroup/_static/activitygroup.js
   :language: javascript
   :lines: 9-16
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 9
     - Set up one group.
   * - 10–11
     - Already set up? Stop. Otherwise mark it as set up, by writing
       ``data-activitygroup-ready="true"`` on it.
   * - 13
     - Read the ``:reveal:`` setting from ``data-reveal`` (Python line 45), or
       ``"always"``.
   * - 14–16
     - Find the activity, the questions and the lock notice. ``:scope >``
       means "a **direct** child of this group". Without it, a group inside
       another group could find the wrong parts.

2.2 Unlocking
-------------

.. literalinclude:: /_ext/activitygroup/_static/activitygroup.js
   :language: javascript
   :lines: 18-29
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 18
     - ``unlock(true)`` unlocks and says so. ``unlock(false)`` unlocks quietly.
   * - 19
     - Not locked? Nothing to do.
   * - 20
     - Remove the class. The CSS no longer hides the questions.
   * - 21–25
     - If there's a notice and the unlocking should be announced, turn the
       notice green and change its words to "Questions unlocked".
   * - 26
     - Otherwise, remove the notice altogether.

2.3 Locking and listening
-------------------------

.. literalinclude:: /_ext/activitygroup/_static/activitygroup.js
   :language: javascript
   :lines: 31-47
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 31
     - Only if there are questions **and** ``:reveal:`` isn't ``always``.
   * - 32
     - Lock: add ``activitygroup-locked``, which the CSS uses to hide the
       questions.
   * - 36
     - Can the activity say when it's finished? Look inside it for the
       ``data-activitygroup-events`` attribute (step 1 of the protocol).
   * - 37–40
     - If not, the questions would stay locked for ever. So warn in the
       console and unlock straight away, quietly.
   * - 42
     - Otherwise, listen for the activity's ``activitygroup:complete`` event
       (step 2 of the protocol).
       *Syntax:* :ref:`events <js-events>`.
   * - 43
     - Read ``how`` from the event. ``event.detail && event.detail.how``
       guards against an event with no ``detail``: if ``detail`` is missing,
       the result is ``undefined`` rather than an error.
   * - 44
     - Unlock on ``"check"`` (full marks) always. Unlock on ``"answer"``
       (answer shown) only when ``:reveal: answer`` was chosen.

2.4 Printing the group
----------------------

.. literalinclude:: /_ext/activitygroup/_static/activitygroup.js
   :language: javascript
   :lines: 49-77
   :lineno-match:

This works the same way as printing one question in
:doc:`fillin_explained` (section 4.3): leave a marker, move the group into a
holder at the top of the page, add a class so the CSS hides everything else,
print, then move it back when the browser fires ``afterprint``. The question
extensions don't add their own Print buttons inside a group, so this one
button prints the activity and its questions together.

2.5 Starting up, after everything else
--------------------------------------

.. literalinclude:: /_ext/activitygroup/_static/activitygroup.js
   :language: javascript
   :lines: 79-92
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 81–85
     - Set up every group, but inside ``setTimeout(..., 0)``. A wait of 0
       doesn't mean "now": it means "as soon as everything already waiting
       has finished".
       *Syntax:* :ref:`things that happen later <js-async>`.
   * - 87–91
     - Start once the page has loaded, or straight away if it already has.

**Why wait?** Line 36 looks for ``data-activitygroup-events``, which the
activity's own script adds when it sets up. If activitygroup ran first, the
attribute wouldn't be there yet, and the questions would be unlocked by
mistake. The short wait lets every other script go first.

----

Part 3 – The CSS (``activitygroup.css``)
========================================

.. literalinclude:: /_ext/activitygroup/_static/activitygroup.css
   :language: css
   :lines: 38-64
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 39–47
     - The yellow lock notice.
   * - 49–53
     - Green, once JavaScript adds ``activitygroup-lock-open`` (JS line 23).
   * - 57–64
     - While the group has ``activitygroup-locked`` (JS line 32), squash the
       questions to zero height and make them invisible.

**Why not just** ``display: none``? Some question extensions measure their
own size when they set up. An element with ``display: none`` has no size at
all, so they would measure wrong. Zero height with ``visibility: hidden``
hides the questions but still lets them measure themselves.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, change ``:reveal: check`` to ``:reveal:
   always``. The second question is shown from the start.
#. ``activitygroup.py`` line 30: change the default lock message.
#. ``activitygroup.js`` line 24: change ``"🔓 Questions unlocked."`` to your
   own message.
#. ``activitygroup.css`` line 44: change the lock notice's background colour.
