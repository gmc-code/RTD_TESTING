=====================================================
How the speak role works
=====================================================

This page explains the ``speak_role`` extension, which adds a 🔊 button that
reads text aloud. It is the smallest extension in the project, so it is the
best one to start with.

**How to read this page:**

#. Start with :ref:`speak-big-picture` and :ref:`speak-step-by-step`. They
   explain what happens without much code.
#. Then work through the code. Every function is shown **in full, with the
   same line numbers as the real file**, followed by a table that explains
   each line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

Press each 🔊 button:

* :speak:`photosynthesis`
* :speak:`H₂O <water>`

.. code-block:: rst

    * :speak:`photosynthesis`
    * :speak:`H₂O <water>`

The second form shows one thing (H₂O) and says another ("water"). That is
handy for symbols the speech engine would read badly.


.. _speak-big-picture:

The big picture
===============

The extension has three files, and each one does a different job at a
different time:

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)           IN THE STUDENT'S BROWSER
    ──────────────────────────────────           ────────────────────────

      page.rst                                    the web page
      :speak:`H₂O <water>`                        H₂O 🔊
            │                                           │
            ▼                                           │ click
      __init__.py (Python)                              ▼
      turns the role into HTML  ───── HTML ───▶   speak.js (JavaScript)
      and hides "water" in the                    reads "water" from the
      button's data-speak-text                    button and says it
                                                        │
                                                        ▼
                                                  speak.css (CSS)
                                                  outlines the button
                                                  while it is talking

The key idea: **Python and JavaScript never talk to each other directly.**
Python runs once, when the site is built. JavaScript runs later, in the
browser. Python passes information along by writing it into the HTML, as an
attribute on the button:

.. code-block:: html

    <span class="speak-container">
      <button type="button" class="speak-btn" data-speak-text="water" title="Listen">🔊</button>
      <span class="speak-text">H₂O</span>
    </span>

JavaScript then finds the button and reads ``data-speak-text`` back.


.. _speak-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. Sphinx loads the extension and calls ``setup`` (``__init__.py`` lines
   91–116). This registers the ``:speak:`` role and makes the ``_static``
   folder part of the website.
#. For each ``:speak:`...``` in the RST, Sphinx calls ``speak_role_fn``
   (lines 17–69). It writes the HTML shown above.
#. Just before each page is saved, Sphinx calls ``_add_page_assets`` (lines
   81–88). If the page has a 🔊 on it, ``speak.js`` and ``speak.css`` are
   added to that page.

B. When a student opens the page
--------------------------------

4. The browser reads the HTML and loads ``speak.js``.
5. Once the page is ready, ``speak.js`` first checks that the browser can
   speak. If it can't, the 🔊 buttons are hidden and nothing else happens
   (``speak.js`` lines 3–12). Otherwise it picks a voice, preferring
   Australian English (lines 23–101).
6. It starts listening for clicks anywhere on the page (line 107).

C. When the student presses 🔊
------------------------------

7. The click is checked: was it on a 🔊 button? If not, it is ignored
   (lines 109–113).
8. If that button is already talking, the speech stops, and that's all
   (lines 119–126).
9. Any other speech is stopped (lines 130–134).
10. The words to say are read from the button's ``data-speak-text`` (line
    137).
11. A speech object is made with those words, a slower speed and the chosen
    voice (lines 144–163).
12. Instructions are attached for when speaking starts, ends or fails: add
    or remove the blue outline (lines 167–180).
13. The browser starts speaking (line 183). As it starts, the button gets
    the ``speaking`` class, and CSS draws the outline. When it ends, the
    class is removed.

The rest of the page goes through this code in full.

----

Part 1 – The Python (``__init__.py``)
=====================================

1.1 Turning the role into HTML
------------------------------

Sphinx calls this function once for every ``:speak:`...``` on every page.

.. literalinclude:: /_ext/speak_role/__init__.py
   :language: python
   :lines: 17-69
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 17–25
     - The function's name and its *parameters*. Every role function has
       exactly these seven, because Sphinx always calls them the same way.
       Only ``text`` is used: it holds what is between the backticks, for
       example ``H₂O <water>``.
   * - 26–34
     - A *docstring*, a comment explaining how the role is used. It does
       nothing when the code runs.
   * - 36–37
     - If no ``options`` were given, use an empty dictionary. (It isn't used
       later, but it's a common safety habit.)
   * - 41
     - Test: does the text contain ``<`` **and** end with ``>``? That means the
       two-part form, ``display <spoken>``, was used.
   * - 42
     - Split it into two parts. ``text[:-1]`` is the text without its last
       character (the ``>``). ``.split('<', 1)`` cuts it at the **first** ``<``
       into two pieces. The first piece goes into ``display_text`` and the
       second into ``spoken_text``.
   * - 43–44
     - ``.strip()`` removes spaces from both ends of each piece.
   * - 45–47
     - Otherwise (the one-part form), the text is both shown **and** spoken.
   * - 50
     - Load Python's ``html`` module, which has the ``escape`` function.
   * - 52–53
     - ``html.escape`` makes the text safe to put inside HTML. Characters like
       ``<``, ``>`` and ``"`` are changed into codes (``&lt;`` ...) so they
       can't break the HTML around them.
   * - 55–65
     - Build the HTML as one long string. Strings written next to each other
       inside round brackets are joined automatically. An ``f'...'`` string
       replaces ``{spoken_text_html}`` with that variable's value. Line 59 is
       the important one: it hides the spoken words in the button's
       ``data-speak-text`` attribute, ready for the JavaScript.
   * - 67
     - Wrap the HTML in a ``raw`` *node*. Sphinx builds each page as a tree
       of nodes, and a ``raw`` node holds HTML that is copied into the page
       unchanged.
   * - 69
     - Give back two lists: the nodes to put in the page (one), and any
       error messages (none).

1.2 Adding the JS and CSS only where needed
-------------------------------------------

Most pages don't use ``:speak:``, so there's no point making them load
``speak.js`` and ``speak.css``. This code adds the files only to pages that
need them.

.. literalinclude:: /_ext/speak_role/__init__.py
   :language: python
   :lines: 74-88
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 74
     - The *marker*: a class name that only this extension writes (see line
       56). If a page's HTML contains ``speak-container``, the page has a 🔊.
       The comma makes it a *tuple* (a fixed list) with one item. Without the
       comma it would just be a string in brackets.
   * - 75–78
     - The files to add. Each entry has three parts: the kind, the file name,
       and a dictionary of extra settings (``dict()`` is an empty one). Round
       brackets make it a tuple, which can't be changed after it's made, so
       the list is the same however many times Sphinx loads the extension.
   * - 81
     - Sphinx calls this function for every page, just before saving it (it
       is connected on line 110). Sphinx passes five values, and only ``app``
       and ``context`` are used.
   * - 82
     - ``context["body"]`` is the page's finished HTML. ``or ""`` gives an
       empty string if there isn't any, so line 83 can't fail.
   * - 83
     - Is any marker found in the HTML? ``any(...)`` is ``True`` if at least
       one is. ``marker in body`` searches the HTML text for the marker text.
   * - 84
     - Go through the files one at a time. Each entry has three parts, which
       are unpacked into ``kind``, ``filename`` and ``kwargs``.
   * - 85–88
     - Add a ``<script>`` tag for a JS file or a ``<link>`` tag for a CSS file,
       to **this page only**. ``**kwargs`` passes on any extra settings. Here
       there are none.

.. note::

   This same block appears in every extension in the project. Only the
   marker and file names change. The marker must be a class name the
   extension's Python always writes. If the HTML changes and the marker is no
   longer in it, the JS and CSS silently stop loading.

1.3 ``setup``: registering everything
-------------------------------------

Sphinx calls ``setup`` once, when it loads the extension.

.. literalinclude:: /_ext/speak_role/__init__.py
   :language: python
   :lines: 91-116
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 95
     - Register the role: "when ``:speak:`` appears, call ``speak_role_fn``".
   * - 101
     - Work out where the ``_static`` folder is. ``__file__`` is the path of
       this Python file, ``.parent`` is its folder, and ``/ '_static'`` joins
       on the folder name.
   * - 104
     - Turn that into a full path written as text.
   * - 106–107
     - Add the folder to ``html_static_path``, unless it's already there.
       Sphinx copies everything in these folders into the website, so
       ``speak.js`` and ``speak.css`` end up in ``_build/html/_static``.
   * - 110
     - Connect ``_add_page_assets`` to the ``html-page-context`` event, which
       Sphinx fires for every page just before saving it.
   * - 112–116
     - Tell Sphinx the version, and that it is safe to build several pages at
       the same time.

----

Part 2 – The JavaScript (``speak.js``)
======================================

The whole file is one function that runs once the page has loaded. Inside
it are a check and three parts:

* **2.1** a check that the browser can speak at all (lines 3–12)
* **2.2** a function that chooses a voice (lines 23–80)
* **2.3** code that runs it when the voices are ready (lines 89–101)
* **2.4** the click handler, which does the speaking (lines 107–185)

2.1 The wrapper
---------------

.. literalinclude:: /_ext/speak_role/_static/speak.js
   :language: javascript
   :lines: 1-1
   :lineno-match:

.. literalinclude:: /_ext/speak_role/_static/speak.js
   :language: javascript
   :lines: 187-187
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 1
     - "When the page has finished loading, run this function." The
       function starts at ``() => {`` and ends at the ``}`` on line 187.
       Everything else in the file is inside it.
       *Syntax:* :ref:`events <js-events>`, :ref:`arrow functions <js-arrow>`.
   * - 187
     - ``}`` ends the function, and ``)`` ends the ``addEventListener(`` that
       began on line 1.

**Why wait?** If the code ran before the page had loaded, the buttons
wouldn't exist yet. Being inside a function also keeps this file's variables
private, so they can't clash with other scripts.

**Browsers that can't speak.** A few browsers, and some apps that show web
pages inside them, have no speech engine. The first thing the function does
is check for one.

.. literalinclude:: /_ext/speak_role/_static/speak.js
   :language: javascript
   :lines: 3-12
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 7
     - Is the speech engine missing? ``"speechSynthesis" in window`` is
       ``true`` if the browser has one, and ``!`` turns that round. ``||``
       means "or", so this also catches a browser that has the engine but
       can't make the speech objects used in 2.4. ``typeof`` gives the kind
       of thing a name refers to, and ``"undefined"`` means it doesn't exist.
       *Syntax:* :ref:`truthy and falsy <js-truthy>`.
   * - 8–10
     - Find every 🔊 button on the page and hide it, so students don't press a
       button that can't work. ``.hidden = true`` hides an element.
       *Syntax:* :ref:`.forEach <js-array-methods>`.
   * - 11
     - Stop the function here. Nothing below runs, so no errors appear.

2.2 Choosing a voice
--------------------

Browsers have several voices built in, and they differ between computers.
This function picks the best one available, trying six things in order and
stopping at the first that works.

.. literalinclude:: /_ext/speak_role/_static/speak.js
   :language: javascript
   :lines: 23-80
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 23
     - Start a function called ``findPreferredVoice``. It takes nothing in,
       and gives back a voice (or ``null``).
       *Syntax:* :ref:`functions <js-functions>`.
   * - 25
     - Ask the browser for its list of voices. ``window.speechSynthesis`` is
       the browser's built-in speech engine, and ``getVoices()`` gives an
       *array* (list) of voice objects. Each voice has a ``.name`` (such as
       ``"Karen"``), a ``.lang`` (such as ``"en-AU"``) and ``.default``
       (``true`` or ``false``).
       *Syntax:* :ref:`const <js-variables>`.
   * - 27–29
     - If the list is empty (``length`` is 0), give back ``null`` and stop.
       Some browsers haven't loaded their voices yet at this point.
       *Syntax:* :ref:`truthy and falsy <js-truthy>`.
   * - 32–34
     - **Try 1:** find the first voice whose language is exactly ``en-au``.
       ``.toLowerCase()`` is used because browsers write it differently
       (``en-AU`` or ``en-au``). The result goes into ``voice``, or
       ``undefined`` if there isn't one. ``let`` is used because ``voice``
       will be given new values below.
       *Syntax:* :ref:`.find and arrow functions <js-array-methods>`,
       :ref:`=== <js-comparison>`.
   * - 36–38
     - If a voice was found, give it back. The function stops here.
   * - 41–47
     - **Try 2:** a language that *starts with* ``en-au``. This catches
       variants like ``en-AU-x-...``.
       *Syntax:* :ref:`string methods <js-strings>`.
   * - 50–56
     - **Try 3:** exactly ``en-us`` (American English).
   * - 59–65
     - **Try 4:** starts with ``en-us``.
   * - 68–74
     - **Try 5:** starts with ``en-``, so any English at all.
   * - 77
     - **Try 6:** the voice the browser marks as its default.
   * - 79
     - Give back that voice, or ``null`` if even that failed.
       ``voice || null`` means "``voice`` if there is one, otherwise ``null``".
       *Syntax:* :ref:`|| default <js-truthy>`.
   * - 80
     - End of the function.

2.3 Loading the voice when it's ready
-------------------------------------

Some browsers (especially Chrome) give an empty voice list at first and load
the voices a moment later. This part copes with both cases.

.. literalinclude:: /_ext/speak_role/_static/speak.js
   :language: javascript
   :lines: 89-101
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 89
     - A variable to hold the chosen voice, ``null`` for now. It is made
       **outside** ``loadVoice`` so that the click handler (2.4) can use it
       too.
       *Syntax:* :ref:`closures <js-closures>`.
   * - 91–93
     - ``loadVoice`` runs ``findPreferredVoice`` and stores the answer.
   * - 95–98
     - "When the browser's voices change (that is, finish loading), run
       ``loadVoice``." Note that ``loadVoice`` has **no brackets**: the
       function is handed over to be run later, not run now.
       *Syntax:* :ref:`callbacks <js-callbacks>`.
   * - 101
     - Also run ``loadVoice`` **now**, for browsers whose voices are already
       ready.

2.4 Handling a click
--------------------

This is the main part of the file. It runs every time anything on the page
is clicked.

.. literalinclude:: /_ext/speak_role/_static/speak.js
   :language: javascript
   :lines: 107-185
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 107
     - Listen for clicks on the **whole page** (``document.body``), not on
       each button. Clicks travel up from the button to the body, so this one
       listener hears them all. ``e`` holds information about the click.
       *Syntax:* :ref:`event delegation <js-delegation>`.
   * - 109
     - ``e.target`` is what was actually clicked. ``.closest(".speak-btn")``
       checks that element, then its parent, then its parent's parent ...
       until it finds one with the class ``speak-btn``. The result is the
       button, or ``null`` if the click wasn't on a 🔊.
       *Syntax:* :ref:`the DOM <js-dom>`.
   * - 111–113
     - Not a 🔊 button? Ignore the click and stop.
   * - 115
     - Stop the browser doing anything else with this click (a safety
       habit).
   * - 119–122
     - Test two things: is the browser speaking right now, **and** does this
       button have the class ``speaking``? Both true means this button is the
       one talking. ``&&`` means *and*.
       *Syntax:* :ref:`&& <js-comparison>`.
   * - 123–125
     - ...then it's a "stop" press. Stop the speech, remove the outline, and
       finish.
   * - 130
     - Stop any speech that is already playing (from another button).
   * - 132–134
     - Find every button with the ``speaking`` class and remove it, so only
       one outline is ever shown. The three lines are one statement, split
       up to make it easier to read.
       *Syntax:* :ref:`querySelectorAll and forEach <js-array-methods>`.
   * - 137
     - Read the words to say from the button's ``data-speak-text`` attribute,
       which the Python wrote (``__init__.py`` line 59). **This is where
       Python and JavaScript meet.**
   * - 139–141
     - No words? Stop.
   * - 144
     - Make a *speech object* holding the words.
       *Syntax:* :ref:`new <js-objects-new>`.
   * - 146
     - Set the speed. 1 is normal, so 0.6 is slower and clearer for
       students.
   * - 152–157
     - If a voice was chosen in 2.3, use it, along with its language.
   * - 159–163
     - Otherwise (no voice has loaded yet), just ask for Australian English.
   * - 167–169
     - "When speaking **starts**, add the class ``speaking`` to this button."
       The CSS then draws the blue outline.
   * - 172–174
     - "When speaking **ends**, remove the class." The outline goes.
   * - 177–180
     - "If speaking **fails**, print a warning and remove the class."
       Pressing a different button causes this on purpose (line 130 cancels
       the old speech), so the warning is normal.
   * - 183
     - Start speaking. The code doesn't wait here: speaking takes time, and
       lines 167–180 are run later as it starts and ends.
       *Syntax:* :ref:`things that happen later <js-async>`.
   * - 185
     - End of the click handler.

**How do lines 167–180 know which button to outline?** They run seconds
after the click, but each one still knows its own ``btn`` from line 109.
A function remembers the variables from where it was written. This is
called a :ref:`closure <js-closures>`.

----

Part 3 – The CSS (``speak.css``)
================================

.. literalinclude:: /_ext/speak_role/_static/speak.css
   :language: css
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 22–25
     - The only rule in use. ``.speak-btn.speaking`` (no space) means "an
       element with **both** classes". The JavaScript adds ``speaking`` while
       the button talks (line 168), so this draws a blue outline and fades the
       button slightly for that time.
   * - 1–20
     - Leftover rules for ``.speech-icon-btn`` and ``.speech-wrapper``. The
       Python now writes ``speak-btn`` and ``speak-container``, so these
       rules match nothing.

This is how JavaScript and CSS usually work together: **JavaScript adds or
removes a class, and CSS decides what that class looks like.**

.. note::

   Renaming ``.speech-icon-btn`` to ``.speak-btn`` and ``.speech-wrapper`` to
   ``.speak-container`` would give the plain, borderless 🔊 those rules were
   written for. At the moment the button shows the theme's ordinary button
   style.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**.

#. ``speak.js`` line 146: change ``0.6`` to ``1``, then to ``0.4``. Listen to
   the difference.
#. Add ``utterance.pitch = 1.5;`` on a new line after line 146.
#. Swap the order of the tries so ``en-us`` comes first. Press a 🔊 button to
   hear which voice is now chosen.
#. ``speak.css`` line 23: change ``#007bff`` to ``#16a34a`` (green).
#. ``__init__.py`` line 61: change ``'🔊'`` to ``'▶'``.
