==========================
Learning intention tags
==========================

The ``li`` role tags a question or activity with the learning intention it checks.
It shows a small badge such as :li:`3.2`, which means learning intention 2 from
lesson 3 of the unit. Hovering over the badge (or focusing it) shows the meaning in
words. Students can see what each question checks and which lesson to revise.

----

Examples
--------

:li:`1.1` Explain what happens between typing a web address and seeing the page.

:li:`2.3, 2.4` Write a page with a heading, a paragraph and a link, then check it in
the validator.

A badge can also go in the middle of a sentence: this activity practises
:li:`5.1` and also revises :li:`4.2`.

In a question's stimulus
~~~~~~~~~~~~~~~~~~~~~~~~

.. structuredquestion:: How a website works
   :total-marks: 2

   .. stimulus::

      :li:`1.1, 1.2`

      A Year 7 student asks you how a web page gets onto their screen.

   .. subquestion:: Explain what happens between typing a web address and seeing the page.
      :marks: 2

      .. model-answer::

         A DNS server turns the domain name into an IP address. The browser asks
         the web server for the page, and the server sends back the files, which
         the browser draws.

----

Writing a tag
-------------

.. code-block:: rst

   :li:`3.2` Explain why the ball squashes when it hits the floor.

   :li:`3.2, 3.4` Two intentions in one role.

* Each tag is ``lesson.intention``: two whole numbers with a dot between them.
* Several tags go in one role, separated by commas.
* A tag in the wrong form (for example ``three`` or ``3`` instead of ``3.2``) gives a
  build warning and shows as an error on the page, so mistakes are easy to find.

.. tip::

   Number the learning intentions on each lesson page (1, 2, 3...) so the tags match
   what students see. Revision pages can then tag every question, and a student who
   gets one wrong knows exactly which lesson and intention to go back to.

----

How it works
------------

``li`` is a **role** (used inside a line of text), not a directive, so it has no
options. Each tag becomes a badge with a hover title such as "Learning intention 2
from lesson 3", built as an ``<abbr>`` element so screen readers can read it too.

Browser file: ``_static/litag.css``, added only to pages that use the role.
