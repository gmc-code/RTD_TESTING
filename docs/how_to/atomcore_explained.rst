=====================================================
How the atomcore extension works
=====================================================

This page explains the ``atomcore`` extension. It is unusual: it has **no
directive of its own**. It is a shared toolbox that the ``particles`` and
``chemchange`` extensions both use to draw atoms and molecules.

**How to read this page:**

#. Start with :ref:`atomcore-big-picture` and :ref:`atomcore-step-by-step`.
   They explain what happens without much code.
#. Then work through the code. Every function is shown **in full, with the
   same line numbers as the real file**, followed by a table that explains
   each line.
#. When a piece of syntax is unfamiliar, follow the link to
   :ref:`js-basics`.

This is the most advanced of the three how-to pages, so read
:doc:`speak_role_explained` and :doc:`fillin_explained` first.

What it draws
=============

Every atom and molecule in this ``particles`` block is drawn by atomcore:

.. particles::
    :title: Element, compound or mixture?
    :dynamic:

.. code-block:: rst

    .. particles::
        :title: Element, compound or mixture?
        :dynamic:

Why have a shared extension?
----------------------------

Without atomcore, ``particles.js`` and the various chemchange ``.js`` files
(``chemchange-common.js``, ``changetype.js``, ``changeevidence.js``,
``reactiontype.js`` and ``massconservation.js``) would each need
their own copy of the element colours, molecule shapes and layout code. A fix
in one copy would be missing from the others. With atomcore there is **one**
copy, and both extensions use it.

The extension's files:

.. code-block:: text

    _ext/
    └── atomcore/
        ├── atomcore.py          ← Python: adds atomcore.js to the right pages
        ├── species.py           ← Python: the list of known particles (H₂O, CO₂ ...),
        │                          and reading items such as "6 H2"
        └── _static/
            └── atomcore.js      ← JavaScript: elements, molecule shapes, layouts, drawing


.. _atomcore-big-picture:

The big picture
===============

.. code-block:: text

    WHEN THE SITE IS BUILT (make html)

      particles.py ──┐                       ┌──▶ atomcore.py
                     ├── setup_extension ────┤    adds atomcore.js to pages
      chemchange.py ─┘   (load atomcore)     │    with a particles or
                     │                       │    chemchange block
                     └── import ─────────────┴──▶ species.py
                                                  the shared list of particles

    IN THE STUDENT'S BROWSER

      atomcore.js runs FIRST ──▶ window.AtomCore   (one shared object)
                                       │
                     ┌─────────────────┴──────────────────┐
                     ▼                                    ▼
               particles.js                     chemchange .js files
               makes its own "kit"              make their own "kit"
               and draws its boxes              and draw their pictures

The key ideas:

* **atomcore draws nothing by itself.** It only provides the tools.
* The other extensions' JavaScript finds those tools in **one object**,
  ``window.AtomCore``. This only works if ``atomcore.js`` has run first, so
  it is given an earlier loading priority.
* Each extension makes its own **kit**: its own copy of the element and
  particle lists, with its own extras added. That way, ``particles`` can draw
  NaCl as a lattice while ``reactiontype`` draws it as a Na–Cl pair, even on
  the same page.


.. _atomcore-step-by-step:

What happens, step by step
==========================

A. When ``make html`` runs
--------------------------

#. ``particles.py`` and ``chemchange.py`` each ask Sphinx to load atomcore
   in their own ``setup``. Sphinx loads it only once, however many ask.
#. atomcore's ``setup`` (``atomcore.py`` lines 51–60) makes its ``_static``
   folder part of the website. The file to add, ``atomcore.js`` with
   priority 400, is listed near the top of the file (lines 30–32).
#. Both extensions' Python import ``species.py`` to check that the particles
   in each directive are ones that can be drawn.
#. Just before each page is saved, ``_add_page_assets`` (lines 41–48) adds
   ``atomcore.js`` if the page has a particles or chemchange block.

B. When a student opens the page
--------------------------------

5. ``atomcore.js`` runs before the other extensions' scripts, because of its
   lower priority number. It builds all its tools and shares them as
   ``window.AtomCore`` (``atomcore.js`` lines 396–405).
6. ``particles.js`` (or a chemchange file) runs next. It takes the tools it
   needs from ``window.AtomCore`` and makes its own kit.

C. When one box of particles is drawn
-------------------------------------

7. For each particle in the box (for example, 6 × H₂), the kit works out its
   **shape**: where each atom sits and how big it is (``shapeOf`` and
   ``buildShape``, lines 335–376).
8. A seeded random generator (``makeRandom``, lines 40–60) is made, so the
   same box always gives the same picture.
9. A **layout** places the shapes in the box: spread out for a gas
   (``layoutGas``), settled at the bottom for a liquid (``layoutLiquid``),
   or in rows for a solid (``layoutSolid``) (lines 199–300).
10. Each atom is drawn as SVG circles and a symbol (``paintAtom``, lines
    178–195), using ``svgEl`` (lines 31–36) to make each shape.

The rest of the page goes through this code in full.

----

Part 1 – The Python
===================

1.1 ``atomcore.py``: adding the JS where needed
-----------------------------------------------

.. literalinclude:: /_ext/atomcore/atomcore.py
   :language: python
   :lines: 20-48
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 24
     - The loading priority. Sphinx adds script tags in order of priority,
       lowest first, and the default is 500. So 400 means ``atomcore.js``
       always loads **before** ``particles.js`` and the chemchange files.
   * - 29
     - **Two markers to start with**. ``particles-block`` is the class
       ``particles.py`` writes, and ``cc-block`` is the class
       ``chemchange.py`` writes. atomcore writes neither class itself: it
       looks for the classes the **other** extensions write. It is a list
       (square brackets), not a tuple, so more markers can be added to it.
   * - 30–32
     - The one file to add, with ``priority=400`` as its extra setting. When
       ``_add_page_assets`` runs, ``**kwargs`` turns this into
       ``app.add_js_file('atomcore.js', priority=400)``. The comma after the
       entry matters: it makes this a tuple with one item, not just an item
       in brackets.
   * - 35–38
     - ``add_page_marker`` lets another extension add its own marker to the
       list, so atomcore does not need to know about every extension.
       ``balanceeq.py`` calls ``add_page_marker('beq-block')`` in its
       ``setup``. The ``if`` stops the same marker being added twice.
   * - 41–48
     - For every page, just before it is saved: if **any** marker is in
       the page's HTML (``any`` needs only one match), add the listed files.
       This is the same block as in every extension, explained line by line
       in :doc:`speak_role_explained` (section 1.2).

.. list-table::
   :widths: 25 30 45
   :header-rows: 1

   * - Marker
     - Written by
     - Found on pages with
   * - ``particles-block``
     - ``particles.py``
     - a ``.. particles::`` block
   * - ``cc-block``
     - ``chemchange.py``
     - ``.. changetype::``, ``.. changeevidence::``, ``.. reactiontype::``
       or ``.. massconservation::``
   * - ``beq-block``
     - ``balanceeq.py`` (added with ``add_page_marker``)
     - a ``.. balanceeq::`` block

.. important::

   The markers must match the class names that ``particles.py``,
   ``chemchange.py`` and ``balanceeq.py`` write. If either extension's outer ``<div>`` were
   renamed, atomcore would stop being added to those pages. Their JavaScript
   would then fail, because ``window.AtomCore`` would not exist (the console
   shows an error saying ``window.AtomCore`` is undefined). If another
   extension starts using atomcore, it calls ``add_page_marker`` with its
   own marker in its ``setup`` (as ``balanceeq.py`` does), so this file
   does not need to change.

1.2 ``atomcore.py``: ``setup``
------------------------------

.. literalinclude:: /_ext/atomcore/atomcore.py
   :language: python
   :lines: 51-60
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 52–54
     - Find this extension's ``_static`` folder and add it to
       ``html_static_path``, so ``atomcore.js`` is copied into the website.
   * - 55
     - Connect ``_add_page_assets`` to the event Sphinx fires for every page.
   * - 56–60
     - Tell Sphinx the version, and that parallel building is safe.

There is no ``app.add_directive``, because atomcore has no directive. It is
also **not** listed in ``conf.py``. Instead, ``particles.py``,
``chemchange.py`` and ``balanceeq.py`` each load it in their own ``setup``:

.. code-block:: python

    app.setup_extension('atomcore.atomcore')

``setup_extension`` loads another extension. If it is already loaded,
nothing happens, so each extension works with or without the others.
``balanceeq.py`` then imports ``add_page_marker`` and adds its marker:

.. code-block:: python

    app.setup_extension('atomcore.atomcore')
    from atomcore.atomcore import add_page_marker
    add_page_marker('beq-block')

1.3 ``species.py``: the shared list of particles
------------------------------------------------

.. literalinclude:: /_ext/atomcore/species.py
   :language: python
   :lines: 10-21
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 10
     - Load Python's regular expression module, used in 1.4.
   * - 13–21
     - The particles atomcore can draw, as a ``frozenset``: a set (no
       repeats, no order) that can't be changed afterwards. It is split into
       single atoms, elements made of molecules, and compounds.

Each extension adds its own extras without changing this set. ``|`` joins
two sets into a **new** one:

.. code-block:: python

    KNOWN_SPECIES = BASE_SPECIES | {'NaCl'}

.. important::

   This list must contain the same particles as ``BASE_SPECIES`` in
   ``atomcore.js`` (2.6). Python uses its list to check the directive when
   the site is built, and JavaScript uses its list to draw.

1.4 ``species.py``: reading "6 H2"
----------------------------------

In a directive, a teacher writes items such as ``6 H2``, ``H2 x 6`` or just
``CO2``. This function turns each one into a formula and a count.

.. literalinclude:: /_ext/atomcore/species.py
   :language: python
   :lines: 23-49
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 23
     - A translation table that changes subscript digits into normal ones,
       so ``H₂O`` becomes ``H2O``.
   * - 24
     - A pattern for "count first": start (``^``), one or more digits
       ``(\d+)``, optional spaces ``\s*``, an optional ``x``, ``×`` or ``*``,
       optional spaces, then letters and digits to the end (``$``). The round
       brackets capture the count and the formula.
   * - 25
     - The same, for "count last", as in ``H2 x 6``.
   * - 28
     - ``item`` is one line from the directive. ``known`` is the set of
       particles the calling extension accepts.
   * - 36
     - Trim spaces.
   * - 37–38
     - Is the whole item a known formula (after changing subscripts)? Then
       it is **one** particle. This is why ``CO2`` means one CO₂, not 2 CO.
       ``formula, count = item, 1`` sets both at once.
   * - 40–42
     - Otherwise, try "count first". ``int(...)`` turns the captured text
       into a number.
   * - 44–46
     - Otherwise, try "count last".
   * - 47–48
     - Otherwise, treat it as one of whatever was written. (The caller checks
       it against ``known`` and gives its own warning.)
   * - 49
     - Give back the formula, with subscripts changed, and the count.

**Examples:**

.. list-table::
   :widths: 30 30 40
   :header-rows: 1

   * - Item
     - Result
     - Because
   * - ``"6 H2"``
     - ``("H2", 6)``
     - count first (lines 40–42)
   * - ``"H2 x 6"``
     - ``("H2", 6)``
     - count last (lines 44–46)
   * - ``"CO2"``
     - ``("CO2", 1)``
     - a known formula on its own (line 37)
   * - ``"3 H₂O"``
     - ``("H2O", 3)``
     - count first, subscript changed

----

Part 2 – The JavaScript (``atomcore.js``)
=========================================

The file is one big IIFE (lines 24–406). Inside it, in order:

* **2.2** making SVG elements
* **2.3** a seeded random generator
* **2.4–2.6** the elements and particles
* **2.7–2.8** colours, patterns and drawing one atom
* **2.9–2.12** placing particles in a box
* **2.13** making a kit for one extension
* **2.14** sharing everything as ``window.AtomCore``

2.1 The wrapper and the box size
--------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 24-29
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 24
     - Start an IIFE: a function that runs straight away and keeps every name
       inside it private. It ends on line 406 with ``})();``. Only what is put
       on ``window`` (2.14) can be seen from outside.
       *Syntax:* :ref:`IIFE <js-iife>`.
   * - 25
     - Strict mode: some silent mistakes become errors.
   * - 27
     - The web address that marks an element as SVG (used in 2.2).
   * - 28
     - Every box is drawn as 200 × 200 units. The picture is then scaled to
       fit the page, so the real size on screen can differ.
   * - 29
     - Particles stay at least 5 units from the edge of the box.

CAPITALS are a convention meaning "this never changes".

2.2 Making SVG elements: ``svgEl``
----------------------------------

**SVG** is a way of describing pictures with tags, such as ``<circle>``,
``<rect>`` and ``<text>``, so they stay sharp at any size. Every shape in a
particle picture is made with this helper.

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 31-36
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 31
     - Three inputs: the tag name (``"circle"``), an object of attributes,
       and (optionally) the element to put it in.
   * - 32
     - Make the element. SVG elements must be made with ``createElementNS``
       and the SVG address. With plain ``createElement``, the browser would
       make an HTML element called ``circle``, which draws nothing.
   * - 33
     - For each key in the attributes object, set that attribute.
       ``for (const key in attrs)`` goes through the object's **keys**, like
       ``for key in d:`` over a Python dictionary. ``attrs[key]`` reads the
       value for that key.
   * - 34
     - If a parent was given, put the new element inside it. If not,
       ``parent`` is ``undefined`` (falsy), so nothing happens.
   * - 35
     - Give back the new element.

Used like this:

.. code-block:: javascript

    svgEl("circle", { cx: 40, cy: 40, r: 10, fill: "#ef4444" }, g);
    // makes <circle cx="40" cy="40" r="10" fill="#ef4444"> inside g

2.3 Seeded random numbers: ``makeRandom``
-----------------------------------------

``Math.random()`` gives different numbers every time. Particle pictures need
to be **repeatable**: the same seed must always draw the same picture, so a
printout matches the screen. So atomcore has its own generator.

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 40-60
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 40
     - ``makeRandom(5)`` makes a generator that starts from the seed 5.
   * - 41
     - Store the seed in ``t``. ``>>> 0`` forces it to be a whole number
       between 0 and about 4.3 billion.
   * - 42
     - ``next`` is the generator: a function stored in a variable. Each call
       gives the next number.
   * - 43–46
     - The maths of a well-known recipe called *mulberry32*. It scrambles
       ``t`` and gives back a decimal from 0 up to (not including) 1. There's
       no need to follow the maths. ``0x6D2B79F5`` is a number written in
       hexadecimal (base 16). ``>>>``, ``^`` and ``|`` work on the 1s and 0s of
       a number. Dividing by 4294967296 (2³²) gives the decimal.
   * - 48
     - ``next.between(10, 20)``: a decimal from 10 to 20.
   * - 49
     - ``next.int(1, 6)``: a whole number from 1 to 6, like a dice roll.
       ``Math.floor`` rounds down.
   * - 50
     - ``next.pick(list)``: one item from a list, at random.
   * - 51–58
     - ``next.shuffle(list)``: a shuffled **copy** of a list. ``.slice()``
       makes the copy. The loop counts down from the last position, swapping
       each item with a random earlier one. Line 55 swaps two items in one
       line (Python: ``a, b = b, a``).
       *Syntax:* :ref:`destructuring <js-destructuring>`.
   * - 59
     - Give back the generator.

**Two things worth noticing:**

* **A closure.** ``t`` is made inside ``makeRandom``, but ``next`` keeps
  using and changing it after ``makeRandom`` has finished. Each call to
  ``makeRandom`` makes a fresh ``t``, so two generators never interfere. This
  is exactly like the counter in :ref:`js-closures`.
* **A function with properties.** In JavaScript a function is also an
  object, so lines 48–51 can add ``between``, ``int``, ``pick`` and
  ``shuffle`` to it. So ``rnd()`` gives a number, and ``rnd.int(1, 6)`` gives
  a dice roll.

.. code-block:: javascript

    const rndA = makeRandom(1);
    const rndB = makeRandom(1);
    rndA();   // 0.627...
    rndA();   // 0.002...
    rndB();   // 0.627...  same seed, same numbers

2.4 The elements
----------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 67-88
   :lineno-match:

An object of objects, one per element. Each has a ``name``, a size ``r``
(compared to a standard atom, so 1.32 for iodine is about a third bigger)
and a ``fill`` colour. ``BASE_ELEMENTS.O.fill`` is ``"#ef4444"`` (red). The
extra spaces only line the columns up. JavaScript ignores them.

2.5 Small helpers for describing particles
------------------------------------------

These *factory* functions build the description of a particle, so the table
in 2.6 doesn't repeat the same shape over and over.

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 95-108
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 95–97
     - ``mono``: a particle that is a **single atom**, such as He. It has a
       centre atom, no outer atoms, and a list of states.
   * - 98–100
     - ``molecule``: a centre atom with outer atoms around it. ``outer`` is a
       list of ``[element, angle]`` pairs. ``bond`` is how much the atoms
       overlap. ``bond || 0.7`` means "the given value, or 0.7 if none was
       given".
       *Syntax:* :ref:`|| default <js-truthy>`.
   * - 101–103
     - ``bent(104.5)``: the two angles for a bent molecule such as water, set
       either side of straight up, so the centre atom is at the bottom of the
       V. (In SVG, ``y`` grows **downwards**, so 90° points down.)
   * - 106–108
     - ``tree``: for a particle that isn't just "centre + outer", such as a
       ring. Each atom is ``[element, parent number, angle]``, placed
       relative to an earlier atom.

2.6 The particles
-----------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 110-144
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 111–114
     - Single atoms, with the state each is found in at room temperature.
       Hg (mercury) is a liquid, and the metals are solids.
   * - 116–122
     - Two-atom elements. ``[["O", 0]]`` is a list with one outer atom: an
       O at 0° (to the right of the centre O).
   * - 123
     - O₃: a bent molecule. ``bent(117)`` gives two angles, and
       ``.map(a => ["O", a])`` turns each angle into ``["O", angle]``.
       *Syntax:* :ref:`.map <js-array-methods>`.
   * - 126–127
     - S₈: a ring of 8 sulfur atoms, built with ``tree``. ``[["S"]]`` is the
       first atom. ``.map((a, k) => ["S", k, a])`` makes the other 7, each
       joined to the atom before it (``k``) and turned another 45°.
       ``.concat`` joins the two lists. ``Object.assign(..., { states: [...] })``
       adds the states to what ``tree`` made.
   * - 130
     - P₄: three P atoms in a triangle round a centre P, with more overlap
       (``0.55``), so it looks like a tetrahedron seen from above.
   * - 132–135
     - Bent compounds: water, H₂S, SO₂ and NO₂. Water is listed in all three
       states.
   * - 136–140
     - Straight compounds. CO₂ has an O on each side (0° and 180°).
   * - 141
     - NH₃: three H atoms at 90°, 210° and 330°, evenly spaced.
   * - 142–143
     - CH₄ and CCl₄: four atoms on the diagonals.

2.7 Colours and print patterns
------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 149-170
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 149–150
     - Eight greys and patterns, used instead of colours when a page is to be
       printed in black and white. ``url(#P-dots)`` means "fill with the
       pattern called ``P-dots``". The ``P`` is a stand-in that each extension
       swaps for its own block's id, to match the patterns made below.
   * - 152–153
     - Fill colours that are dark enough to need a **white** symbol.
   * - 156
     - ``addPatterns`` adds the three patterns to one picture. ``blockId``
       keeps their names unique on a page with several pictures.
   * - 157
     - ``<defs>`` holds things to be reused, not drawn directly.
   * - 158–161
     - The **dots** pattern: a 4 × 4 tile with a white square and a black dot,
       repeated to fill a shape. ``userSpaceOnUse`` means the tile size is in
       drawing units.
   * - 162–165
     - The **stripes** pattern: half white, half black, turned 45° to make
       diagonal stripes.
   * - 166–169
     - The **cross** pattern: a light grey square with an X drawn across it.
       ``"stroke-width"`` needs quotes because of its hyphen.

2.8 Drawing one atom: ``paintAtom``
-----------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 172-195
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 172–177
     - A comment listing what can be in ``o``, the settings object.
   * - 178
     - Three inputs: ``g`` (the SVG group to draw into), ``atom`` (its
       element, position and size) and ``o`` (the settings).
   * - 179–180
     - Draw the main circle. ``"class"`` is in quotes because ``class`` is a
       reserved word in JavaScript. ``o.prefix + "-atom"`` gives
       ``particles-atom`` or ``cc-atom``, so each extension's CSS can style
       its own atoms. ``.toFixed(2)`` writes a number with 2 decimal places,
       which keeps the SVG small.
   * - 181–184
     - Draw the **shine**: a small pale circle up and to the left, which makes
       the atom look round. It's skipped in grey (print) mode and on tiny
       atoms.
   * - 185
     - Write the symbol only if symbols are wanted, and this isn't a plain
       "particle" (such as a whole sugar particle).
   * - 186–188
     - Make the ``<text>``. Its size: two-letter symbols such as ``Cl`` are a
       little smaller than one-letter ones, and never smaller than 4.
       *Syntax:* :ref:`ternary <js-ternary>`.
   * - 189
     - Put the symbol (``"O"``, ``"Cl"`` ...) inside the text element.
   * - 190
     - The atom's original fill (or empty text, if there isn't one).
   * - 191–193
     - On a dark fill, use a white symbol (``-symbol-light``). On a pattern,
       put the symbol in a box (``-symbol-boxed``) so it can be read.
       ``o.isDark`` is a **function passed in as a setting**: ``paintAtom``
       doesn't need to know how darkness is worked out (that's in 2.13).

2.9 Placing one particle, and checking it fits
----------------------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 199-217
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 199
     - ``placeAtoms`` takes a particle's shape, a position ``(x, y)`` and an
       angle to turn it by, and gives back its atoms in their new places.
   * - 200
     - Work out cos and sin of the angle once. Two constants in one line.
   * - 201–203
     - Make a **new** list of atoms. Each one keeps its element and size, and
       gets a new ``x`` and ``y``: turned by the angle (the standard rotation
       formula) and then moved to ``(x, y)``. The round brackets in
       ``a => ({ ... })`` are needed to give back an object.
       *Syntax:* :ref:`arrow functions <js-arrow>`.
   * - 206
     - ``fits`` checks whether some atoms can go in the box without hitting
       the atoms already ``placed``, keeping at least ``gap`` between them.
   * - 207
     - For each new atom... ``for (const a of atoms)`` goes through an
       array's **values**, like Python's ``for a in atoms:``. (Compare
       ``for...in`` in 2.2, which goes through an object's keys.)
   * - 208–209
     - Does any part of the atom stick out of the box? Then it doesn't fit.
   * - 210–214
     - For each atom already placed: are the two closer than their sizes
       plus the gap? That's Pythagoras. Comparing ``dx² + dy²`` with
       ``need²`` avoids a slow square root.
   * - 216
     - No problems found, so it fits.

``return false`` inside a loop leaves the **whole function** straight away.

2.10 Gas: spread out at random
------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 219-241
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 224
     - Takes the particle shapes, a random generator and a list of atoms
       already placed (which it adds to).
   * - 225
     - A list of the particles that fit, to give back.
   * - 226
     - Sort a **copy** of the shapes from biggest to smallest, so big ones go
       in first, while there's still room. ``.sort`` takes a function that
       compares two items: ``b.reach - a.reach`` puts the bigger first.
       Then go through each shape.
   * - 227
     - Try three times, each less fussy: 500 tries with a gap of 7, then 400
       with a gap of 3, then 300 with almost no gap. ``[tries, gap]`` unpacks
       each pair.
       *Syntax:* :ref:`destructuring <js-destructuring>`.
   * - 228–231
     - Each try: a random position (kept away from the edges) and a random
       angle (a full turn is 2π), then place the atoms there.
   * - 232–235
     - If they fit, add them to ``placed``, add the particle to ``groups``,
       and ``return``. That return leaves only the arrow function, so it
       moves on to the **next shape**.
       ``...atoms`` adds each atom separately.
       *Syntax:* :ref:`spread <js-destructuring>`.
   * - 240
     - Give back the particles that fitted. Any that never fitted are left
       out.

2.11 Liquid: settled at the bottom
----------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 243-265
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 246
     - Shuffle the shapes, then go through each one.
   * - 247
     - The best spot found so far. None yet.
   * - 248–250
     - Try 16 random positions across the box, each with a random angle.
   * - 251
     - For each try, start at the **bottom** of the box and move **up** one
       unit at a time.
   * - 252–256
     - At the first height where it fits, stop moving up (``break``). If this
       spot is lower than the best so far (a bigger ``y`` is lower, because
       SVG's ``y`` grows downwards), remember it.
   * - 259–262
     - Place the particle at the lowest spot found.

The result: particles touching and jumbled at the bottom, like a liquid
poured in.

2.12 Solid: packed in rows
--------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 267-300
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 269
     - ``solidGrid`` works out how many rows and columns fit in the box.
   * - 270
     - Are all the particles single atoms? ``.every`` is ``true`` only if
       every shape has one atom.
       *Syntax:* :ref:`.every <js-array-methods>`.
   * - 271–272
     - The size of each grid cell: the widest and tallest particle, plus a
       little space. ``Math.max(...list)`` needs the spread ``...``, because
       ``Math.max`` takes separate numbers, not a list.
   * - 273
     - Single atoms are packed in **offset rows** (like oranges in a box), so
       each row takes only 0.87 of the height.
   * - 274–276
     - The space inside the edges, and the number of columns and rows that
       fit (at least 1 of each).
   * - 277
     - Give back all these numbers in one object.
   * - 282
     - ``layoutSolid``: ``lump`` means only part of the box is solid, such as
       sugar before it dissolves.
   * - 284–285
     - For a lump, use fewer columns so it stays narrow and piled up.
   * - 286–288
     - Shuffle the shapes, and work out how many fit in the grid.
   * - 289
     - For each shape that fits, with its position ``n`` (0, 1, 2 ...).
   * - 290–291
     - Turn ``n`` into a row and a column. ``%`` is the remainder, so with 5
       columns, ``n = 7`` is row 1, column 2.
   * - 292–294
     - Work out where this row starts, so each row is centred. Every other row
       of single atoms is pushed half a cell to the right (``row % 2``).
   * - 295
     - Place the particle, counting rows up from the **bottom**, with no
       rotation.
   * - 296–297
     - Add it to ``placed`` and ``groups``.

2.13 A kit for one extension
----------------------------

This is the key design idea of atomcore. ``kit`` gives an extension its own
copy of the lists, with its extras added, plus functions that work on that
copy.

The lists and three small helpers
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 307-323
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 307
     - The extension passes in its extra elements and extra particles.
   * - 308
     - ``Object.assign({}, A, B)`` copies ``A`` and then ``B`` into a **new,
       empty** object ``{}``. Where both have the same name, ``B`` wins. The
       result is this kit's own element list. ``|| {}`` uses an empty object
       if no extras were given.
   * - 309
     - The same for the particles.
   * - 310
     - This kit's own copy of the dark colours.
   * - 311
     - An empty store for shapes already worked out (used by ``shapeOf``).
   * - 313–317
     - ``elementsIn("H2O")`` gives ``["O", "H", "H"]``: the element of every
       atom in the particle.
   * - 318–320
     - Is it an element? A ``Set`` removes repeats, so if only one kind of
       element is left, it's an element. ``["O", "H", "H"]`` gives a set of
       2, so water isn't.
   * - 321–323
     - How many atoms are in the particle?

**Why each kit has its own copies.** ``particles`` adds NaCl as a lattice,
and ``reactiontype`` adds NaCl as a pair. If both changed the same list, one
would spoil the other. With ``Object.assign({}, ...)``, each gets a fresh
copy. The functions inside ``kit`` are closures: they always use **this**
kit's ``ELEMENTS`` and ``SPECIES``.

How big is each atom?
^^^^^^^^^^^^^^^^^^^^^

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 325-331
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 325–327
     - A comment describing ``sizing``, the settings for the drawing.
   * - 329
     - The atom's size compared to a standard atom. If all atoms should look
       the same size, use 1. Otherwise use the element's own ``r``, but never
       less than ``minRel`` (so a symbol still fits on a tiny H).
   * - 330
     - Multiply by the standard atom size to get the size in drawing units.

Building a particle's shape
^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 333-368
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 337
     - How much atoms overlap. With ``spread`` on, at least 0.86, so the
       atoms overlap less and symbols aren't covered.
   * - 338–346
     - **A tree** (such as S₈). The first atom goes at 0, 0. Each later atom
       goes next to its parent atom, at its angle. ``([el, parent, angle], i)``
       unpacks each item, and ``i`` is its position in the list.
   * - 348–354
     - **Centre + outer** (most particles). Each outer atom goes at its angle,
       a distance ``d`` from the centre. ``angle * Math.PI / 180`` turns
       degrees into radians, which ``Math.cos`` and ``Math.sin`` need.
       Multiplying by ``bond`` (less than 1) makes the atoms overlap, which is
       how molecules are drawn.
   * - 355
     - The centre atom is added **last**, so it is drawn last and sits on
       top.
   * - 357–361
     - Find the particle's outline: the smallest and largest ``x`` and ``y``
       of any atom's edge. Starting at ``Infinity`` and ``-Infinity`` means
       the first atom always replaces them.
   * - 362–363
     - Move every atom so the particle is centred on the middle of its
       outline. ``a.x -= cx`` means ``a.x = a.x - cx``.
   * - 364
     - ``reach``: the distance from the middle to the furthest edge.
       ``Math.hypot(x, y)`` is √(x² + y²).
   * - 365
     - The total area of the atoms. ``.reduce`` starts at 0 and adds each
       atom's area (Python: ``sum(...)``).
       *Syntax:* :ref:`.reduce <js-array-methods>`.
   * - 366–367
     - Give back the shape: its atoms, reach, width, height and area.

Remembering shapes: a cache
^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 370-376
   :lineno-match:

A box of 20 water particles would otherwise work out the same water shape 20
times.

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 371
     - Make one label from the formula and settings, such as
       ``"H2O@10.5@false@0.5@false"``. ``.join("@")`` glues the list together
       with ``@``.
   * - 372
     - Seen this label before? Give back the saved shape.
   * - 373–375
     - Otherwise, build it, save it under the label, and give it back.

Is a colour dark?
^^^^^^^^^^^^^^^^^

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 378-394
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 379
     - In the dark list? Then it's dark. ``.includes`` checks whether a list
       contains something (Python: ``in``).
   * - 380–381
     - Otherwise, is it a colour written like ``#ef4444``? ``/.../i`` is a
       regular expression, and the ``i`` means capitals don't matter.
       ``.exec`` gives the match, or ``null``.
   * - 382–385
     - Split the colour into its red, green and blue parts (``"ef"``, ``"44"``,
       ``"44"``). ``parseInt(text, 16)`` reads each as a base-16 number,
       divided by 255 to give 0 to 1. Line 384 adjusts it for how eyes see
       brightness.
   * - 386
     - The standard formula for how bright a colour looks (green counts
       most). Below 0.3 counts as dark, so its symbol is written in white.
   * - 389–393
     - The kit gives back its lists and functions as one object. Everything
       else inside ``kit`` stays private.

2.14 Sharing it all: ``window.AtomCore``
----------------------------------------

.. literalinclude:: /_ext/atomcore/_static/atomcore.js
   :language: javascript
   :lines: 396-406
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 396–405
     - Put one object on ``window``. Anything on ``window`` can be seen by
       every script on the page, so this is the only part of the file the
       other extensions can reach. Each line lists tools to share, written
       ``name: value``.
   * - 406
     - End of the IIFE from line 24. The final ``()`` runs it.

----

Part 3 – How ``particles.js`` uses atomcore
===========================================

3.1 Taking the tools
--------------------

.. literalinclude:: /_ext/particles/_static/particles.js
   :language: javascript
   :lines: 17-40
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 18–21
     - Take the named tools out of ``window.AtomCore`` and store each in a
       constant with the same name. Afterwards ``particles.js`` can write
       ``svgEl(...)`` instead of ``window.AtomCore.svgEl(...)``. This is
       **destructuring**.
       *Syntax:* :ref:`destructuring <js-destructuring>`.
   * - 32–39
     - Make a kit with particles' own extras: two plain "particles" (water
       and another substance) for solutions and colloids, and NaCl as a
       lattice.
   * - 40
     - Take the kit's lists and functions out in the same way.

3.2 Choosing a layout
---------------------

.. literalinclude:: /_ext/particles/_static/particles.js
   :language: javascript
   :lines: 184-192
   :lineno-match:

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Lines
     - What happens
   * - 184–187
     - Make a list of shapes: one for each particle in the box. For ``6 H2``,
       the H₂ shape is added 6 times (``shapeOf`` builds it once, then
       reuses it from the cache).
   * - 188
     - Nothing to draw? Stop.
   * - 189–190
     - Choose the layout function: solid, liquid, or (otherwise) gas. This is
       a chained ternary. The value stored is the **function itself**, with
       no brackets.
       *Syntax:* :ref:`ternary <js-ternary>`, :ref:`callbacks <js-callbacks>`.
   * - 191
     - Run the chosen layout.
   * - 192
     - Give back the placed particles, and how many didn't fit.

----

Try it yourself
===============

After each change, run ``make html`` and refresh the page with
**Ctrl + F5**. Keep a copy of ``atomcore.js`` first: every particle picture
uses it, so a mistake shows up everywhere.

#. ``atomcore.js`` line 72: change oxygen's ``fill`` to ``"#f472b6"`` (pink).
   Every oxygen atom on the site changes.
#. ``atomcore.js`` line 99: change ``bond || 0.7`` to ``bond || 0.9``.
   Molecules overlap less.
#. ``atomcore.js`` line 227: change ``[500, 7]`` to ``[500, 20]``. Gas
   particles spread further apart.
#. In the browser console (F12) on a page with particles, type
   ``AtomCore.makeRandom(5)()`` and press Enter, then do it again. The same
   number appears both times, because the seed is the same.
#. Add ``NH4`` to ``BASE_SPECIES`` in **both** ``atomcore.js`` and
   ``species.py``, then use it in a particles box.
