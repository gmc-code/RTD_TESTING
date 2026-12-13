=================
Code playground
=================

The ``codeplayground`` directive puts a live HTML, CSS and JavaScript editor on
the page, with a preview underneath. Students change the code and see the result
straight away. The preview runs in a safe, sandboxed frame. Their code is saved in
their own browser, so it is still there when they come back. Optional checks tick
off one by one as the task is done, and a solution can be hidden behind a button.

----

A playground with checks
------------------------

Change the code until every check is ticked.

.. codeplayground:: Make your first heading
   :editor-height: 200

   --- task ---
   Change the heading to your name. Then add a paragraph about yourself, and give
   the heading a colour in the **CSS** tab.

   --- html ---
   <h1>Hello</h1>

   --- css ---
   body { font-family: Arial, sans-serif; }

   --- checks ---
   changed: h1 | You changed the heading
   html: p | You added a paragraph
   css: h1\s*\{[^}]*color\s*: | You gave the h1 a colour

   --- solution-html ---
   <h1>Sam Smith</h1>
   <p>I like skating and drawing.</p>

   --- solution-css ---
   body { font-family: Arial, sans-serif; }
   h1 { color: navy; }

----

A playground with JavaScript
----------------------------

With a ``js`` section the preview only updates when **Run** is pressed (unless
``:autorun: on`` is set), and a console shows ``console.log`` output and errors.

.. codeplayground:: Say hello
   :open: js

   --- task ---
   Click the button. Then change the message in the **JS** tab and press **Run**.

   --- html ---
   <button id="hello">Say hello</button>
   <p id="out"></p>

   --- js ---
   document.getElementById("hello").addEventListener("click", function () {
     document.getElementById("out").textContent = "Hello there!";
     console.log("The button was clicked");
   });

   --- checks ---
   js: textContent\s*=\s*"(?!Hello there!") | You changed the message
   noerrors: yes | Your code runs with no errors

----

A demo with no checks
---------------------

Leave out ``checks`` and the solutions for a plain "try it" example. The images
in ``images/`` come with the extension (see `Sample images`_).

.. codeplayground:: A card
   :height: 300

   --- html ---
   <div class="card">
     <img src="images/photo.svg" alt="Mountains under a blue sky">
     <h2>Weekend hike</h2>
     <p>A short walk to the lookout.</p>
   </div>

   --- css ---
   .card {
     width: 220px;
     border-radius: 12px;
     box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
     overflow: hidden;
     font-family: Arial, sans-serif;
   }
   .card img { width: 100%; display: block; }
   .card h2, .card p { margin: 10px 14px; }

----

Writing a playground
--------------------

The content is split into **sections**. Each section starts with a line
``--- name ---``.

.. code-block:: rst

   .. codeplayground:: Make your first heading
      :height: 260

      --- task ---
      Change the heading to your name, then add a paragraph about yourself.

      --- html ---
      <h1>Hello</h1>

      --- css ---
      h1 { color: navy; }

      --- checks ---
      changed: h1 | You changed the heading
      html: p | You added a paragraph

      --- solution-html ---
      <h1>Sam Smith</h1>
      <p>I like skating and drawing.</p>

.. list-table::
   :header-rows: 1
   :widths: 24 76

   * - Section
     - What it holds
   * - ``task``
     - Plain text shown above the editor. Blank lines start new paragraphs, and
       ``code`` in double backticks is shown as code.
   * - ``html``, ``css``, ``js``
     - The starting code. Only the sections you give get a tab. Code before any
       section line is taken to be HTML.
   * - ``checks``
     - One check per line (see `Checks`_).
   * - ``solution-html``, ``solution-css``, ``solution-js``
     - Shown behind a **Stuck? Show a solution** button, with a button that puts
       the code in the editor.

Checks
------

Each check is ``type: test | what the student sees``. The label starts after the
**last** ``" | "``, so a pattern can use ``|`` as long as it has no spaces round it.
A check turns green as soon as it passes.

.. list-table::
   :header-rows: 1
   :widths: 30 70

   * - Check
     - Passes when
   * - ``html: selector``
     - The page has an element that matches the CSS selector.
   * - ``count: selector N``
     - At least N elements match, for example ``count: li 3``.
   * - ``none: selector``
     - No element matches, for example ``none: img:not([alt])``.
   * - ``changed: selector``
     - The first match's text is different from the starting code.
   * - ``text: selector=words``
     - The first match's text contains the words (case and spacing ignored).
   * - ``css: pattern``
     - The CSS matches a regular expression (any case). Comments are ignored.
   * - ``js: pattern``
     - The JavaScript matches a regular expression (case sensitive). Comments are
       ignored.
   * - ``console: words``
     - The console shows these words after the code runs.
   * - ``noerrors: yes``
     - The code has been changed and then ran with no errors.

.. tip::

   In a ``css`` pattern, ``[^}]*`` keeps the match inside one rule:
   ``h1\s*\{[^}]*color\s*:`` means "the h1 rule has a color". To check that a
   value has *changed*, put the space inside a look-ahead:
   ``color\s*:(?!\s*#bbb)``. Written as ``color\s*:\s*(?!#bbb)`` the pattern can
   skip the space and pass by mistake.

Options
-------

.. list-table::
   :header-rows: 1
   :widths: 20 12 14 54

   * - Option
     - Type
     - Default
     - Description
   * - ``:height:``
     - number
     - ``260``
     - Height of the preview in pixels.
   * - ``:editor-height:``
     - number
     - ``220``
     - Height of the editor in pixels.
   * - ``:autorun:``
     - string
     - ``on``
     - ``on`` updates the preview as the student types; ``off`` waits for **Run**.
       The default is ``off`` when there is a ``js`` section.
   * - ``:open:``
     - string
     - first tab
     - Which tab starts open: ``html``, ``css`` or ``js``.
   * - ``:id:``
     - string
     - page and number
     - The name the student's work is saved under. Give one if you might reorder
       the playgrounds on a page, or the saved work will load into the wrong one.
   * - ``:theme:``
     - string
     - ``light``
     - ``light`` or ``dark``.

----

Using the playground
--------------------

* **Run** updates the preview. **Auto-update** turns live updating on or off.
* **Reset** puts the starting code back and clears the saved copy.
* **Download** saves the code as one ``playground.html`` file.
* **Full**, **Tablet** (768 px) and **Phone** (375 px) change the width of the
  preview, to test responsive designs.
* **Tab** indents in the editor. Press **Esc** then **Tab** to move on to the next
  control.
* The work is saved in the browser's local storage under
  ``codeplayground:<id>``. A different computer or browser starts afresh.

Sample images
-------------

``images/`` paths in the code load the extension's own sample pictures, so
examples work without any extra files: ``dog.svg``, ``logo.svg``, ``photo.svg``,
``pizza.svg``, ``profile.svg``, ``work1.svg``, ``work2.svg`` and ``work3.svg``.

In an activity group
--------------------

When every check passes the playground sends ``activitygroup:complete``
(``how = "check"``), so it can be one of the activities in an ``activitygroup``.
A playground with no checks never reports complete.

Browser files: ``_static/codeplayground.js`` and ``_static/codeplayground.css``,
added only to pages that use the directive.
