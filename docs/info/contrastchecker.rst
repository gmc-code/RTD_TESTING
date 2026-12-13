==================
Contrast checker
==================

The ``contrastchecker`` directive checks that text is easy to read on its
background. Students pick a text colour and a background colour and see:

* the **contrast ratio**, worked out with the WCAG formula (from 1 : 1 for no
  contrast up to 21 : 1 for black on white);
* whether it passes the WCAG guidelines for normal text, large text, and icons and
  borders, at the AA and AAA levels;
* a preview of sample words in those colours;
* when it fails, the nearest shade of the text colour that would pass.

Example pairs can be listed under the directive for students to click.

----

Check a colour pair
-------------------

Click an example, or choose your own colours.

.. contrastchecker:: Check your brand colours
   :text: #ffffff
   :background: #f59e0b
   :sample: Surf's up! Board sale this weekend

   #ffffff on #f59e0b | White on orange
   #1e293b on #f59e0b | Navy on orange
   #ffffff on #0f766e | White on teal
   #9ca3af on #ffffff | Light grey on white
   #dc2626 on #16a34a | Red on green
   #fde047 on #1e1b4b | Yellow on dark purple

----

Writing a contrast checker
--------------------------

.. code-block:: rst

   .. contrastchecker:: Check your brand colours
      :text: #1e293b
      :background: #fde047
      :sample: Riverbend Garden open day

      #ffffff on #0f766e | White on teal
      #f97316 on #ffffff | Orange on white
      #777777 on #999999 | Grey on grey

Each content line is an optional example: ``text-colour on background-colour |
label``. Colours are hex codes with 3 or 6 digits, with or without the ``#``. The
content can be left out completely.

Options
-------

.. list-table::
   :header-rows: 1
   :widths: 18 12 14 56

   * - Option
     - Type
     - Default
     - Description
   * - ``:text:``
     - hex colour
     - ``#1e293b``
     - The starting text colour.
   * - ``:background:``
     - hex colour
     - ``#ffffff``
     - The starting background colour.
   * - ``:sample:``
     - string
     - sample words
     - The words shown in the preview. Use words from the students' own project.

----

What the results mean
---------------------

.. list-table::
   :header-rows: 1
   :widths: 22 12 12 54

   * - Text
     - Level
     - Ratio
     - Meaning
   * - Normal text
     - AA
     - 4.5 : 1
     - The minimum for body text, menus and buttons.
   * - Large text
     - AA
     - 3 : 1
     - The minimum for big headings (about 24 px, or 19 px bold, and larger).
   * - Normal text
     - AAA
     - 7 : 1
     - The best level, for the easiest reading.
   * - Large text
     - AAA
     - 4.5 : 1
     - The best level for headings.
   * - Icons and borders
     - AA
     - 3 : 1
     - Shapes people need to see, such as input boxes and icons.

When a pair fails, the checker suggests the closest lighter or darker shade of the
same text colour that reaches 4.5 : 1. If no shade can pass on that background, it
says so and suggests changing the background instead.

Browser files: ``_static/contrastchecker.js`` and ``_static/contrastchecker.css``,
added only to pages that use the directive.
