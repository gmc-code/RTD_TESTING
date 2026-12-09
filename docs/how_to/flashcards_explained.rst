===================================
How the flashcards extension works
===================================

This page explains the ``flashcards`` extension: flip cards for revision,
with **spaced repetition**. Cards a student knows well come back less often,
and cards they get wrong come back soon. Each student's progress is saved in
their own browser.

**How to read this page:**

#. Start with :ref:`flashcards-big-picture` and
   :ref:`flashcards-step-by-step`.
#. Then work through the code. Each part is shown **in full, with the same
   line numbers as the real file**, followed by a table that explains each
   line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

This extension is written differently from the others: it uses an older
style of JavaScript, and it **saves data in the browser**. Both are explained
as they come up.

Try it. Press **Start review**, tap the card to flip it, then rate how well
you knew it:

.. flashcards:: Cells and Organelles

   Nucleus | Controls the cell and contains DNA
   Cell membrane | Controls what enters and leaves the cell
   Cytoplasm | Jelly-like fluid where reactions happen
   Mitochondria | Where respiration releases energy
   Ribosome | Makes proteins

.. code-block:: rst

    .. flashcards:: Cells and Organelles

       Nucleus | Controls the cell and contains DNA
       Cell membrane | Controls what enters and leaves the cell
       ...

Each line is ``front | back``. ``# Heading`` starts a section, and ``\n``
starts a new line on a card. The options:

.. list-table::
   :widths: 30 70
   :header-rows: 1

   * - Option
     - What it does
   * - ``:new-per-session:``
     - How many new cards to add to each review (default 10).
   * - ``:intervals:``
     - Five numbers of days: how long a card in each box waits before it's
       due again (default ``0, 1, 3, 7, 14``).
   * - ``:reverse:``
     - Show the back of each card first.
   * - ``:shuffle:``
     - Shuffle the cards.
   * - ``:theme:``
     - ``dark`` (default), ``light``, ``auto``, ``ocean``, ``forest``,
       ``sunset`` or ``contrast``.
   * - ``:sections:``
     - Which sections start switched on (names or numbers).
   * - ``:id:``
     - A name for the deck's saved progress (see 1.4).

Students can change most of these themselves, in ⚙ Settings.


.. _flashcards-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)        IN THE STUDENT'S BROWSER
    ──────────────────────────────────        ────────────────────────

      .. flashcards:: Cells                    ┌──────────────────────┐
         Nucleus | Controls ...                │  New 1  2  3  4  5   │ ← boxes
            │                                  │      Nucleus         │ ← card
            ▼                                  └──────────────────────┘
      flashcards.py                            [1 ✗ Didn't know] [2 ~ Unsure] [3 ✓ Knew it]
      writes every card as JSON                       │
      inside a <script> tag, plus     ─ HTML ─▶       ▼
      the page layout and a                    flashcards.js
      printable sheet                          builds the card, runs the
                                               boxes, and saves progress
                                               in the browser (localStorage)

How spaced repetition works here (it's called the **Leitner box system**):

.. code-block:: text

    box 1 ──Knew it──▶ box 2 ──Knew it──▶ box 3 ──▶ box 4 ──▶ box 5
      ▲                  │                  │
      └──Didn't know─────┴──────────────────┘   (back to box 1 from any box)

    due again after:   0 days    1 day    3 days    7 days    14 days

* **Knew it** moves the card up one box, so it waits longer.
* **Unsure** keeps it in the same box, but it's due back in half the usual
  wait.
* **Didn't know** sends it back to box 1, and it comes back again a few
  cards later in the same session.

**Saving progress.** Each card's box and due date are saved in the
browser's ``localStorage``: a small store that each website gets in each
browser, which keeps its contents after the page (or browser) is closed. So
each student's progress stays on **their** computer, in **their** browser.
Nothing is sent anywhere.


.. _flashcards-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``run`` (``flashcards.py`` lines 233–304) reads each line into sections
   and cards, and gives each card an id made from its front.
#. ``visit_flashcards_html`` (lines 103–206) writes all the cards and settings
   as JSON inside a ``<script>`` tag, the page layout, and a printable sheet.

B. When a student opens the page
--------------------------------

3. ``flashcards.js`` makes a ``Deck`` for each set of cards (lines 85–126).
   It reads the JSON and loads any saved progress.
4. It builds the box bars, the card and the settings (lines 159–310), and
   shows the start screen (lines 356–404).

C. During a review
------------------

5. **Start review** makes a queue: cards that are due (weakest first), then
   some new ones (lines 406–438).
6. Tapping the card flips it (lines 471–476).
7. Rating it moves it between boxes, sets when it's next due, and saves
   (lines 480–525).
8. At the end, a summary is shown (lines 527–560).

----

Part 1 – The Python (``flashcards.py``)
=======================================

1.1 Checking the options
------------------------

.. literalinclude:: /_ext/flashcards/flashcards.py
   :language: python
   :lines: 62-100
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 62
     - The allowed themes.
   * - 69–70
     - Make a short code from some text with ``sha1``, a function that turns
       any text into a fixed code. The same text always gives the same code.
       ``[:length]`` keeps the first few characters.
   * - 73–80
     - Check ``:new-per-session:``: a whole number, 0 or more. ``raise
       ValueError`` stops with a message Sphinx shows.
   * - 83–93
     - Check ``:intervals:``: exactly five numbers, none negative.
       ``float(v)`` allows decimals such as ``0.5``.
   * - 96–100
     - Check ``:id:``: it mustn't be empty.

1.2 Writing the page
--------------------

.. literalinclude:: /_ext/flashcards/flashcards.py
   :language: python
   :lines: 103-215
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 104–116
     - Put every setting and all the cards in one dictionary.
   * - 118
     - Turn it into JSON. ``ensure_ascii=False`` keeps letters like é as
       they are. ``</`` is changed to ``<\/``, so a card containing
       ``</script>`` can't end the ``<script>`` tag early.
   * - 119
     - The total number of cards.
   * - 123–133
     - Build a table of every card (front and back), for the printable
       sheet. It's made now, so it works even if JavaScript is off.
   * - 135–206
     - The whole layout, in one ``f"""..."""`` string (a string over many
       lines).
   * - 137
     - **The data.** A ``<script type="application/json">`` isn't run as
       code. The browser just keeps the text, and the JavaScript reads it
       with ``JSON.parse``. It's a neat way to hand a lot of structured data
       to JavaScript.
   * - 138–166
     - The heading and box bars, the start screen, the three rating buttons
       (hidden for now), and a toolbar.
   * - 167–199
     - The settings panel: a slider for new cards, tick boxes, a theme list,
       a Reset progress button with a "Yes / No" check, and section tick
       boxes.
   * - 200–204
     - The printable sheet (hidden on screen).
   * - 213–214
     - For any output other than HTML (such as a PDF), skip the flashcards.

1.3 Reading the cards
---------------------

.. literalinclude:: /_ext/flashcards/flashcards.py
   :language: python
   :lines: 233-304
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 238–241
     - For each line: skip blank lines and RST comments (``..``).
   * - 243–246
     - ``# Heading`` starts a new section.
   * - 248–254
     - A line without ``|`` isn't a card. Warn (giving the exact line
       number) and skip it.
   * - 256–262
     - Split at the **first** ``|`` only, and trim both sides. Empty sides are
       skipped with a warning.
   * - 264–265
     - Turn ``\n`` (written as two characters) into real line breaks.
   * - 269
     - The card's id is a code made from its **front** only. The comment
       explains why: fixing a typo on the back keeps the student's progress
       on that card.
   * - 270–276
     - Two cards with the same front would share an id, so the second is
       skipped with a warning.
   * - 278–281
     - Cards before any heading go in an untitled section.
   * - 283–289
     - Drop empty sections. No cards at all? Warn.
   * - 291–292
     - The deck's id: ``:id:`` if given, otherwise a code made from the page
       name and the title.
   * - 294–304
     - Store everything on the node.

1.4 The deck id, and why it matters
-----------------------------------

The saved progress is stored under the deck's id. With no ``:id:``, the id
comes from the **page name and title**. So moving the page, or changing its
title, gives the deck a new id, and students' saved progress won't be found.
Setting ``:id:`` (such as ``:id: cells-y8``) keeps progress safe if the page
is moved or renamed.

1.5 ``:sections:`` and ``setup``
--------------------------------

``_off_sections`` (lines 306–330) turns ``:sections:`` into the list of
sections that start switched **off**. Each item can be a number or a name
(any capitals).

.. literalinclude:: /_ext/flashcards/flashcards.py
   :language: python
   :lines: 333-374
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 336
     - The page marker is ``class="flashcards`` (including the start of the
       HTML attribute), because ``flashcards`` alone could match ordinary
       text.
   * - 337–340
     - The two files to add, in a tuple (a list that can't be changed).
   * - 354–359
     - The node has an HTML writer, and is skipped for LaTeX (PDF) and plain
       text output.
   * - 366–368
     - Add the ``_static`` folder to ``html_static_path``, as in every
       extension. Sphinx copies the files **before** it writes any pages, so
       it can add ``?v=`` and a short code to each file's link. The code
       changes whenever the file changes, so browsers fetch the new version
       after an edit instead of using an old saved copy.

----

Part 2 – The JavaScript (``flashcards.js``)
===========================================

The whole file is an IIFE (lines 5–629). There's no shared Full screen or
Print section: flashcards has its own.

.. note::

   This file uses an **older style** of JavaScript, which still works
   everywhere:

   * ``var`` instead of ``const`` and ``let``. It works like ``let``, with a
     few differences that don't matter here.
   * ``function () { ... }`` instead of arrow functions.
   * A **constructor function** and **prototype** instead of a class (see
     2.2).

2.1 Saving in the browser, and helpers
--------------------------------------

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 8-83
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 8
     - The number of milliseconds in a day (24 × 60 × 60 × 1000). JavaScript
       measures time in milliseconds.
   * - 10
     - Every saved deck's name starts with this. The ``v1`` would let a future
       version change the format without muddling old saves.
   * - 11
     - A backup store in ordinary memory, for browsers that block
       ``localStorage`` (such as some private modes). It's lost when the page
       closes.
   * - 13–20
     - **Load:** ``localStorage.getItem(key)`` gives back saved **text**.
       ``JSON.parse`` turns it back into an object. If ``localStorage`` is
       blocked, ``catch`` uses the memory copy.
   * - 22–27
     - **Save:** keep a memory copy, then save to ``localStorage`` as text
       (``JSON.stringify`` turns an object into JSON text). ``localStorage``
       can only store text, which is why JSON is used.
   * - 29–32
     - **Remove** a saved deck.
   * - 34–40
     - Shuffle a list (Fisher–Yates).
   * - 42–46
     - Midnight today, in milliseconds. ``new Date()`` is now.
       ``setHours(0, 0, 0, 0)`` moves it to midnight. ``getTime()`` gives
       milliseconds.
   * - 50–54
     - When a card is next due, ``days`` from now. Whole days count from
       **midnight**, so a card reviewed in the afternoon with a 1-day wait is
       due first thing tomorrow, not at the same time tomorrow.
   * - 56–64
     - Turn a due time into words: "now", "later today", "tomorrow", "in 3
       days", or a date such as "12 Dec".
   * - 66–71
     - ``el(tag, class, text)``: make an element in one line. ``text !=
       null`` (with ``!=``, not ``!==``) is a common way to test for both
       ``null`` and ``undefined`` at once.
   * - 74–83
     - Put a card's text on the card as plain text (never HTML, so it's
       safe), with ``<br>`` for line breaks. Long text gets ``fc-long`` or
       ``fc-xlong``, which the CSS uses for a smaller font.

2.2 A deck: constructor and prototype
-------------------------------------

Each set of flashcards on a page is a separate **deck object**, made by the
``Deck`` function.

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 85-155
   :lineno-match:

**How a constructor works.** ``new Deck(root)`` (line 621) makes a new empty
object and runs ``Deck`` with ``this`` meaning that new object. So
``this.root = root`` stores ``root`` on the deck. Each deck on a page gets
its own object, with its own cards and progress.

**How the prototype works.** Functions written as
``Deck.prototype.name = function () { ... }`` are **shared** by every deck.
Inside them, ``this`` is whichever deck they were called on. So
``deck.persist()`` saves that deck. This is the older way of writing what a
modern ``class`` does.

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 86–89
     - Find the JSON ``<script>``, read it into ``this.cfg``, and make the
       save name.
   * - 90–96
     - Make one flat list of every card, remembering its section number.
       ``var self = this`` saves the deck in a variable, because inside the
       inner ``function`` ``this`` would mean something else (an
       arrow function would avoid this).
   * - 98–100
     - Load saved progress. ``|| {}`` gives an empty object if there's none.
   * - 103–104
     - If the teacher has changed ``:sections:`` since this student last
       visited, use the new setting.
   * - 105–112
     - The student's settings: each one from their saved choice if there is
       one, otherwise from the directive's options. ``a != null ? a : b``
       allows a saved ``false`` or ``0`` to win.
   * - 114–120
     - The state of a review: the queue of cards, the position, whether
       flipped, the screen (``mode``), a count of each rating, and how many
       times each card has been relearnt.
   * - 122
     - A shortcut: ``this.q(".fc-start")`` finds that element **in this deck**.
   * - 123–125
     - Build the deck, apply the theme, and show the start screen.
   * - 128–130
     - ``persist``: save this deck's progress and settings.
   * - 132–136
     - Remove every theme class, then add the chosen one.
   * - 138–141
     - The cards in sections that are switched on.
       ``indexOf(x) === -1`` means "x is not in the list".
   * - 143–155
     - Count the cards: new ones, how many in each box, how many are due now,
       and when the next one is due.

2.3 Building the deck
---------------------

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 159-329
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 164–178
     - Make six box bars (New and boxes 1–5), each with a number and a
       coloured fill.
   * - 181–204
     - Make the card: a front face and a back face inside ``fc-inner`` (which
       turns over), each with a tag and the text, and a "done" panel.
       ``role="button"`` tells screen readers it can be pressed.
   * - 206–216
     - Tapping the card flips it. Start, Practise, Home and the three rating
       buttons. ``+btn.getAttribute("data-r")`` turns the text ``"3"`` into the
       number 3. ``Array.prototype.forEach.call(list, fn)`` is an older way of
       running ``forEach`` on a list of elements.
   * - 219–230
     - The ⚙ button shows or hides the settings panel.
   * - 232–260
     - Connect each setting to its control. A change updates the setting,
       saves it, and redraws if needed.
   * - 263–284
     - Section tick boxes, one per section (hidden if there's only one).
   * - 287–302
     - **Reset progress** asks "Reset? Yes / No" **on the page**, instead of
       using a browser pop-up. The question disappears after 6 seconds if
       neither is pressed. **Yes** empties the progress and saves.
   * - 304–309
     - Print, Full screen, and key presses.
   * - 312–329
     - Switch one section, or all of them, on or off, and save.

2.4 The start screen
--------------------

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 333-404
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 333–342
     - Update the box bars. Each fill's height is its count as a percentage
       of the biggest count. ``Math.max.apply(null, list)`` is the older way
       of writing ``Math.max(...list)``.
   * - 344–354
     - Switch screens: show and hide the parts for ``home``, ``review``,
       ``practise`` or ``done``. ``hidden = true`` hides an element.
   * - 357–371
     - Show three numbers: cards due, new cards for today, and cards in box
       5.
   * - 374–391
     - Say which sections are switched on, with a "change" link to Settings.
   * - 393–397
     - The Start button shows how many cards are waiting, or "Nothing due"
       (and is switched off).
   * - 399–403
     - A helpful note, such as when the next cards are due.

2.5 Starting a review
---------------------

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 406-476
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 411–413
     - **Practise all:** every card (shuffled, if set). Practising doesn't
       change any boxes or due dates.
   * - 415–418
     - **Review:** the cards that are due now.
   * - 420–423
     - Sort them: lowest box first, then the most overdue. ``(a) || (b)`` uses
       ``b`` only when ``a`` is 0, which means "same box".
   * - 424–427
     - Add new cards, up to the setting, after the due ones.
   * - 429–437
     - Nothing to do? Back to the start screen. Otherwise, reset the counts
       and show the first card.
   * - 440–463
     - **Show a card:** un-flip it **without** the animation. ``fc-noanim``
       turns the animation off, ``void this.cardEl.offsetWidth`` makes the
       browser apply that straight away, then the class is removed again.
       Then fill in both faces (swapped if "Back first"), the tag
       ("Box 2 · Organelles"), and the progress ("3 / 12"). The rating buttons
       are off until the card is flipped.
   * - 471–476
     - **Flip:** toggle ``fc-flipped`` (the CSS turns the card over), and
       switch the rating buttons on.

2.6 Rating a card: the spaced repetition
----------------------------------------

This is the heart of the extension.

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 478-525
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 481
     - Only after the card has been flipped.
   * - 483
     - Count the rating (1, 2 or 3).
   * - 485–487
     - In a review (not practice), get the card's progress, or start it in
       box 1 if it's new.
   * - 490–493
     - **Knew it (3):** count it as right, move up a box (but not past 5),
       and set the due date using that box's wait.
       ``iv[p.box - 1]`` is the wait for the new box (lists count from 0).
   * - 494–496
     - **Unsure (2):** same box, due back in **half** that box's wait.
   * - 497–500
     - **Didn't know (1):** back to box 1, due straight away.
   * - 501–506
     - Note the time, store the progress, count whether it moved up or down,
       save, and update the bars.
   * - 510–517
     - **Didn't know** also puts the card back into **this** session's
       queue, 4 cards later, up to 3 times. ``splice(at, 0, c)`` inserts it.
   * - 519–524
     - Next card, or finish. Keep the keyboard focus on the deck.

**Example**, with the default waits ``0, 1, 3, 7, 14``: a new card rated
**Knew it** goes to box 2, due in 1 day. Next time, **Knew it** again moves
it to box 3, due in 3 days. **Didn't know** at any point sends it back to box
1.

2.7 Finishing, the keyboard, full screen and printing
-----------------------------------------------------

.. literalinclude:: /_ext/flashcards/_static/flashcards.js
   :language: javascript
   :lines: 527-629
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 527–560
     - **Finish:** show how many were rated each way, how many moved up a box,
       and when to come back. The second argument to ``forEach`` on line 540
       (``this``) sets what ``this`` means inside the function.
   * - 564–582
     - **Keys:** Space, Enter or the up and down arrows flip the card. 1, 2 or
       3 rate it. Esc goes home, and F is full screen. Keys pressed in a
       settings control are ignored.
   * - 584–594
     - **Full screen** on or off. ``.catch(function () {})`` quietly ignores
       a refusal.
   * - 599–615
     - **Print:** copy the printable sheet into a holder at the end of the
       page, add ``fc-printing`` (the CSS then hides everything else), print,
       and clean up after printing (or after 1 second, as a backup).
   * - 617–628
     - Make a deck for each set of flashcards, once each. ``try`` / ``catch``
       means a broken deck doesn't stop the others working.

----

Part 3 – The CSS (``flashcards.css``)
=====================================

The card flip is done entirely in CSS:

.. literalinclude:: /_ext/flashcards/_static/flashcards.css
   :language: css
   :lines: 346-385
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 346–352
     - The part that turns over. ``transition`` animates any change to its
       ``transform`` over 0.45 seconds. ``preserve-3d`` lets its two faces
       sit in 3D.
   * - 354
     - When the card has ``fc-flipped`` (JS line 474), turn it 180° round the
       vertical axis.
   * - 355
     - ``fc-noanim`` switches the animation off (JS line 445).
   * - 357–370
     - Both faces sit in the same place. ``backface-visibility: hidden``
       hides a face when it's turned away.
   * - 382
     - The back face starts already turned 180°. So at first the front shows
       and the back is hidden. When the card turns, the front turns away and
       the back turns towards the student.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. In the example at the top, add ``:theme: ocean`` and ``:reverse:``.
#. Add ``# Organelles`` above the first card and a second section, such as
   ``# Plant cells`` with ``Cell wall | Made of cellulose``. Section tick
   boxes appear in ⚙ Settings.
#. Do a review, then reload the page. Your progress is still there. Open
   ⚙ Settings and use **Reset progress**.
#. Add ``:intervals: 0, 0, 0, 0, 0``. Every card is always due, which is
   handy for testing.
