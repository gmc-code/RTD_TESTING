===========
Checklist
===========

The ``checklist`` directive makes a tick list that remembers what the student has
ticked. Use it for hand-in lists, success criteria and "before you start" lists.
The ticks are saved in the student's own browser, a bar and a counter show how far
through they are, and a message appears when everything is ticked. The list can
be printed with its ticks.

----

A hand-in list
--------------

.. checklist:: Animated GIF: before you hand in
   :id: info-checklist-demo
   :intro: Tick each item as you finish it. Your ticks are saved in this browser.
   :done: Everything is ticked. Check the file names, then hand in your work.

   ## Planning
   Storyboard with at least 6 frames
   Design brief answers
   ## Making
   The GIF is 800 x 800 pixels or smaller
   The GIF **loops** forever
   The PSD file is saved as ``surname_gif.psd``

----

The three themes
----------------

.. checklist:: Gold theme
   :id: info-checklist-gold
   :theme: gold

   I read the brief
   I made three sketches

.. checklist:: Dark theme
   :id: info-checklist-dark
   :theme: dark

   I read the brief
   I made three sketches

----

Writing a checklist
-------------------

Put one item on each line. A line starting with ``##`` starts a group heading.

.. code-block:: rst

   .. checklist:: Before you hand in
      :done: Everything is ticked. Well done!

      ## Planning
      Storyboard with at least 6 frames
      Design brief answers
      ## Making
      GIF is 800 x 800 pixels or smaller
      The GIF **loops** forever

* A line may start with ``-`` or ``- [ ]`` (they are ignored), so a list copied
  from a Markdown file or a document works as it is.
* Words between double asterisks are shown in **bold**, and words between double
  backticks are shown as ``code``, as in the demo above.
* Blank lines are ignored.

Options
-------

.. list-table::
   :header-rows: 1
   :widths: 16 12 22 50

   * - Option
     - Type
     - Default
     - Description
   * - ``:id:``
     - string
     - page and number
     - The name the ticks are saved under. Give one if the list might move on the
       page or be copied to another page, so the ticks stay with the right list.
   * - ``:intro:``
     - string
     - none
     - A sentence shown above the list.
   * - ``:done:``
     - string
     - ``Everything is ticked. Well done!``
     - The message shown when every item is ticked.
   * - ``:theme:``
     - string
     - ``light``
     - ``light``, ``gold`` or ``dark``.

----

Using the checklist
-------------------

* Click an item (or its box) to tick it. The counter shows, for example,
  **3 of 5**, and the bar fills up.
* **Print** prints only this list, with its ticks, so it can be stapled to a
  hand-in.
* **Clear ticks** unticks everything.
* The ticks are saved in the browser's local storage under ``checklist:<id>``. A
  different computer or browser starts with nothing ticked.

In an activity group
--------------------

When every item is ticked the checklist sends ``activitygroup:complete``
(``how = "check"``), so it can be one of the activities in an ``activitygroup``.

Browser files: ``_static/checklist.js`` and ``_static/checklist.css``, added only
to pages that use the directive.
