================================================
Timeline
================================================

The timeline directive places events along a time axis. One list of events can be explored, put in order or matched to dates, so the same content works for teaching, practice and revision.

A timeline shows **scale and clustering**, not just order. Students often picture Dalton, Thomson, Rutherford and Bohr as evenly spaced; switching from **Even spacing** to **To scale** shows more than 2000 years before Dalton, then only 16 years from Thomson to Bohr. Geological time works the same way: on a true scale, humans appear in the last sliver of the axis.

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Mode
     - What students do
   * - ``explore``
     - | A study timeline (the default). Click an event (or press **▶**) to read about it.
       | Switch between **Even spacing**, **To scale** and (for deep time) **Log scale**,
       | and tick **Time gaps** to see how much time passed between events.
   * - ``order``
     - | The dates are hidden. Drag the shuffled events into the numbered boxes from oldest
       | to most recent, then press **Check**. Events in the right place show their dates.
       | Afterwards **See it to scale** shows the same events on a to-scale timeline.
   * - ``match``
     - | The dates sit on the axis. Drag each event onto its date and press **Check**.
       | With ``:targets: eras`` the events are dragged into eras instead (e.g. geological eras).

Cards can also be moved without dragging: click a card to pick it up, then click a box (this works with the keyboard too: Tab to a card, Enter, Tab to a box, Enter).

Syntax
-------------------

.. code-block:: rst

    .. timeline:: History of the atomic model
       :mode: order

       c. 400 BCE | Democritus | Matter is made of tiny, uncuttable particles (atomos).
       1803 | Dalton's solid sphere | Atoms are indivisible spheres, different for each element.
       1897 | Thomson's plum pudding | Cathode rays lead to the discovery of the electron.
       1911 | Rutherford's nuclear model | The gold foil experiment shows a tiny, dense nucleus.
       1913 | Bohr's shell model | Electrons orbit the nucleus in fixed energy levels.
       1932 | Chadwick's neutron | Neutral particles are discovered in the nucleus.

The title can go after the directive name (or in ``:title:``). The events can be written in any order; they are sorted by date.

Writing the events
------------------------------

Each line is one event, with the parts separated by ``|``:

.. code-block:: rst

    date | title | description | category | picture

.. list-table::
   :widths: 20 80
   :header-rows: 1

   * - Part
     - Description
   * - date
     - Needed. Shown exactly as written (see the table of dates below).
   * - title
     - Needed. Kept short: it is the bold line on the card.
   * - description
     - | One or two sentences, shown on the card and in full when the event is clicked.
       | ``**bold**``, ``*italic*``, ``H~2~O`` (subscript) and ``x^2^`` (superscript) can be used.
   * - category
     - | Colours the card and adds a legend, e.g. ``Discovery`` or ``Invention``.
       | With ``:tracks:`` each category gets its own lane.
   * - picture
     - | A picture path (as for ``.. image::``). Shown small on the card and larger in explore
       | mode's details. Pictures help a lot in order mode, e.g. a diagram of each atomic model.

| Leave a part empty to skip it, e.g. ``1869 | Mendeleev's table | | Chemistry``.
| A ``*`` in front of the date makes the event **given**: in order and match mode it starts in its place, with its date showing, as an anchor for students.
| ``\|`` puts a ``|`` in the text. Lines starting with ``#`` or ``..`` are ignored.

Dates
------------------------------

.. list-table::
   :widths: 40 60
   :header-rows: 1

   * - Written as
     - Meaning
   * - ``1803``, ``AD 79``, ``79 CE``
     - A year.
   * - ``400 BCE``, ``400 BC``, ``-400``
     - A year before the Common Era. Axis labels use BCE, or BC if the dates use BC.
   * - ``1969-07-20``, ``1969-07``
     - A day or month (for events close together).
   * - ``c. 400 BCE``, ``~1600``, ``about 1650``
     - An approximate date. Time gaps from it are shown with ≈.
   * - ``4.6 Ga``, ``541 Ma``, ``300 ka``
     - Billions, millions or thousands of years ago (deep time).
   * - ``4.6 billion years ago``, ``66 million years ago``, ``12 000 years ago``
     - The same, in words.
   * - ``4.6 bya``, ``66 mya``, ``10 kya``
     - The same, abbreviated.
   * - ``1914–1918``, ``1914 to 1918``, ``252 – 201 Ma``
     - | A range: drawn as a bar on the axis and placed by its start date.
       | A unit written once applies to both ends.

Years and "years ago" can be mixed on one timeline. A date that cannot be understood gives a warning when the docs are built, naming the line.

Eras
------------------------------

Eras are coloured bands along the axis. They are written as lines among the events:

.. code-block:: rst

    era | start | end | name | colour

The colour is optional. Eras are used three ways:

* On any to-scale timeline they show as labelled bands behind the axis.
* ``:scale: era`` draws each era the same width (events are spaced to scale within their era). This makes short recent eras readable next to the vast Precambrian.
* ``:mode: match`` with ``:targets: eras`` asks students to drag each event into the right era. An event exactly on a boundary is right in either era.

Scales
------------------------------

.. list-table::
   :widths: 20 80
   :header-rows: 1

   * - Scale
     - Spacing
   * - ``even``
     - Every event the same distance apart. Easy to read, but not to scale.
   * - ``proportional``
     - | To scale: the distance between events shows the time between them.
       | Events close in time stack up in rows so they never overlap.
   * - ``log``
     - | For deep time: each step back along the axis is ten times further back
       | (10, 100, 1000 years ago ...). Shows the Big Bang and the Moon landing on one axis.
   * - ``era``
     - Each era the same width (needs era lines).

``:scale: auto`` (the default) picks ``era`` for deep time with eras, ``log`` for deep time spanning a huge range, and ``proportional`` otherwise. In explore and match mode, buttons let students switch scale; ``:scales:`` chooses which buttons appear.

Printing
------------------------------

| The 🖨 menu prints this timeline on its own, as either:
| **Worksheet (blank)**: a name line, the instructions, empty boxes (order) or a blank axis with the dates (match), and a shuffled, lettered event bank. Students write the letters in the boxes. The letters are the same every time the page is printed.
| **Timeline with answers**: the events on the axis with their dates, the worksheet answers (box number and letter) and a list of every event with its description.
| Printing the whole page (Ctrl+P) prints each timeline's worksheet, or the timeline with answers in explore mode; ``:print:`` changes this.

Options for the timeline directive
-------------------------------------------

.. list-table::
   :widths: 20 20 14 46
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:title:``
     - string
     - None
     - Title shown above the timeline (or give it after ``.. timeline::``).
   * - ``:mode:``
     - | ``explore``, ``order``
       | or ``match``
     - ``explore``
     - What students do (see the table above).
   * - ``:scale:``
     - | ``auto``, ``even``,
       | ``proportional``, ``log``
       | or ``era``
     - ``auto``
     - How the events are spaced at the start (see Scales above).
   * - ``:scales:``
     - list
     - see Description
     - | The scale buttons, e.g. ``even, proportional``. Default: even and proportional, plus log
       | for deep time and era when there are eras. ``none`` hides the buttons.
   * - ``:targets:``
     - ``dates`` or ``eras``
     - ``dates``
     - Match mode: drag events to their dates or into eras.
   * - ``:tracks:``
     - flag
     - Off
     - Explore mode: each category in its own lane (parallel tracks).
   * - ``:categories:``
     - list
     - automatic
     - | Colours (and order) of the categories, e.g. ``Discovery: #1c7ed6, Invention: #e8590c``.
       | Categories not listed get colours automatically.
   * - ``:gaps:``
     - flag
     - Off
     - Shows the time gaps between events from the start (students can still untick it).
   * - ``:theme:``
     - | ``light``, ``dark``
       | or ``auto``
     - ``light``
     - ``auto`` follows the computer's light or dark setting.
   * - ``:card-width:``
     - number (px)
     - ``150``
     - Width of the event cards.
   * - ``:no-reveal:``
     - flag
     - Off
     - Leaves out the Show answer button (for tests).
   * - ``:worksheet:``
     - ``order`` or ``match``
     - | ``order`` in order mode,
       | otherwise ``match``
     - The kind of printed worksheet.
   * - ``:print:``
     - ``worksheet`` or ``answers``
     - | ``answers`` in explore,
       | otherwise ``worksheet``
     - What is printed when the whole page is printed.
   * - ``:instructions:``
     - string
     - see Description
     - Replaces the instruction line under the toolbar.
   * - ``:start-label:``
     - string
     - ``Oldest``
     - Label before the first box in order mode.
   * - ``:end-label:``
     - string
     - ``Most recent``
     - Label after the last box in order mode.
   * - ``:class:``
     - string
     - None
     - Extra CSS class(es) for the timeline.

| **Check** marks each placed event green or red and gives a score. Events in the right place show their dates. Events with the same date may go either way round.
| **Show answer** puts every event in place (in purple). **Check** stays off until **Start again**, so the answer cannot be copied and then "checked".
| **⛶** shows the timeline full screen, with bigger cards, for the class.
| Inside an ``activitygroup``, a correct Check (or Show answer, if the group allows it) unlocks the questions.

----

Example 1: Exploring the atomic model
------------------------------------------

| Press **To scale**, then tick **Time gaps**: the four models from Thomson to Chadwick crowd together at the far end of the axis, 2200 years after Democritus.

.. code-block:: rst

    .. timeline:: History of the atomic model
       :scale: even

       c. 400 BCE | Democritus | Matter is made of tiny, uncuttable particles called *atomos*.
       1803 | Dalton's solid sphere | Atoms are indivisible spheres, different for each element.
       1897 | Thomson's plum pudding | Cathode rays lead to the discovery of the electron, spread through a positive sphere.
       1911 | Rutherford's nuclear model | The gold foil experiment shows a tiny, dense, positive nucleus.
       1913 | Bohr's shell model | Electrons orbit the nucleus in fixed energy levels (shells).
       1932 | Chadwick's neutron | Neutral particles are discovered in the nucleus.

.. timeline:: History of the atomic model
   :scale: even

   c. 400 BCE | Democritus | Matter is made of tiny, uncuttable particles called *atomos*.
   1803 | Dalton's solid sphere | Atoms are indivisible spheres, different for each element.
   1897 | Thomson's plum pudding | Cathode rays lead to the discovery of the electron, spread through a positive sphere.
   1911 | Rutherford's nuclear model | The gold foil experiment shows a tiny, dense, positive nucleus.
   1913 | Bohr's shell model | Electrons orbit the nucleus in fixed energy levels (shells).
   1932 | Chadwick's neutron | Neutral particles are discovered in the nucleus.

----

Example 2: Putting the atomic model in order
-----------------------------------------------

| The same events in order mode. Democritus is given as a starting point. After a correct Check, **See it to scale** shows how bunched up the last four are.

.. code-block:: rst

    .. timeline:: Order the models of the atom
       :mode: order

       *c. 400 BCE | Democritus | Matter is made of tiny, uncuttable particles.
       1803 | Dalton's solid sphere | Atoms are indivisible spheres, different for each element.
       1897 | Thomson's plum pudding | Electrons spread through a sphere of positive charge.
       1911 | Rutherford's nuclear model | A tiny, dense, positive nucleus with electrons around it.
       1913 | Bohr's shell model | Electrons orbit in fixed energy levels.
       1932 | Chadwick's neutron | Neutral particles found in the nucleus.

.. timeline:: Order the models of the atom
   :mode: order

   *c. 400 BCE | Democritus | Matter is made of tiny, uncuttable particles.
   1803 | Dalton's solid sphere | Atoms are indivisible spheres, different for each element.
   1897 | Thomson's plum pudding | Electrons spread through a sphere of positive charge.
   1911 | Rutherford's nuclear model | A tiny, dense, positive nucleus with electrons around it.
   1913 | Bohr's shell model | Electrons orbit in fixed energy levels.
   1932 | Chadwick's neutron | Neutral particles found in the nucleus.

----

Example 3: Development of the periodic table (match the dates)
-------------------------------------------------------------------

| Match mode with the dates on the axis. Students can switch to **Even spacing** if the to-scale axis is crowded.

.. code-block:: rst

    .. timeline:: Development of the periodic table
       :mode: match

       1789 | Lavoisier's list of elements | Lists 33 "simple substances", including light and heat.
       1829 | Döbereiner's triads | Groups of three elements with similar properties.
       1864 | Newlands' law of octaves | Properties repeat every eighth element.
       1869 | Mendeleev's periodic table | Leaves gaps for undiscovered elements and predicts their properties.
       1913 | Moseley's atomic numbers | Orders the table by atomic number (protons), not atomic mass.

.. timeline:: Development of the periodic table
   :mode: match

   1789 | Lavoisier's list of elements | Lists 33 "simple substances", including light and heat.
   1829 | Döbereiner's triads | Groups of three elements with similar properties.
   1864 | Newlands' law of octaves | Properties repeat every eighth element.
   1869 | Mendeleev's periodic table | Leaves gaps for undiscovered elements and predicts their properties.
   1913 | Moseley's atomic numbers | Orders the table by atomic number (protons), not atomic mass.

----

Example 4: Geological time and evolution (log scale)
--------------------------------------------------------

| Deep-time dates with eras. ``:scale: log`` spreads out the recent events; **To scale** shows the true picture, with almost everything crowded at the right-hand end.

.. code-block:: rst

    .. timeline:: Earth's history
       :scale: log
       :gaps:

       era | 4.6 Ga | 541 Ma | Precambrian
       era | 541 Ma | 252 Ma | Palaeozoic
       era | 252 Ma | 66 Ma | Mesozoic
       era | 66 Ma | 0 Ma | Cenozoic
       4.6 Ga | Earth forms | The Earth forms from dust and gas around the young Sun.
       3.7 Ga | First life | Single-celled microbes; the oldest evidence is stromatolites.
       2.4 Ga | Great Oxygenation Event | Photosynthesising bacteria fill the air with oxygen.
       541 Ma | Cambrian explosion | Most major animal groups appear in the fossil record.
       230 Ma | First dinosaurs | Dinosaurs appear in the Triassic period.
       66 Ma | K–Pg extinction | An asteroid impact wipes out the non-bird dinosaurs.
       300 ka | *Homo sapiens* | Modern humans appear in Africa.

.. timeline:: Earth's history
   :scale: log
   :gaps:

   era | 4.6 Ga | 541 Ma | Precambrian
   era | 541 Ma | 252 Ma | Palaeozoic
   era | 252 Ma | 66 Ma | Mesozoic
   era | 66 Ma | 0 Ma | Cenozoic
   4.6 Ga | Earth forms | The Earth forms from dust and gas around the young Sun.
   3.7 Ga | First life | Single-celled microbes; the oldest evidence is stromatolites.
   2.4 Ga | Great Oxygenation Event | Photosynthesising bacteria fill the air with oxygen.
   541 Ma | Cambrian explosion | Most major animal groups appear in the fossil record.
   230 Ma | First dinosaurs | Dinosaurs appear in the Triassic period.
   66 Ma | K–Pg extinction | An asteroid impact wipes out the non-bird dinosaurs.
   300 ka | *Homo sapiens* | Modern humans appear in Africa.

----

Example 5: Sorting events into geological eras
--------------------------------------------------

| ``:targets: eras`` makes each era a box; events are dragged into the right era. ``:scale: era`` would do the same.

.. code-block:: rst

    .. timeline:: Which era?
       :mode: match
       :targets: eras

       era | 4.6 Ga | 541 Ma | Precambrian
       era | 541 Ma | 252 Ma | Palaeozoic
       era | 252 Ma | 66 Ma | Mesozoic
       era | 66 Ma | 0 Ma | Cenozoic
       3.7 Ga | First life | Single-celled microbes.
       2.4 Ga | Oxygen builds up | Photosynthesising bacteria release oxygen.
       520 Ma | First fish | The first animals with backbones.
       375 Ma | Animals reach land | Fish with leg-like fins move onto land.
       150 Ma | Archaeopteryx | A feathered dinosaur, linking dinosaurs and birds.
       230 Ma | First dinosaurs | Dinosaurs appear.
       55 Ma | First primates | Early primates live in forests.
       300 ka | *Homo sapiens* | Modern humans appear.

.. timeline:: Which era?
   :mode: match
   :targets: eras

   era | 4.6 Ga | 541 Ma | Precambrian
   era | 541 Ma | 252 Ma | Palaeozoic
   era | 252 Ma | 66 Ma | Mesozoic
   era | 66 Ma | 0 Ma | Cenozoic
   3.7 Ga | First life | Single-celled microbes.
   2.4 Ga | Oxygen builds up | Photosynthesising bacteria release oxygen.
   520 Ma | First fish | The first animals with backbones.
   375 Ma | Animals reach land | Fish with leg-like fins move onto land.
   150 Ma | Archaeopteryx | A feathered dinosaur, linking dinosaurs and birds.
   230 Ma | First dinosaurs | Dinosaurs appear.
   55 Ma | First primates | Early primates live in forests.
   300 ka | *Homo sapiens* | Modern humans appear.

----

Example 6: Germ theory and medicine (categories and tracks)
---------------------------------------------------------------

| A category for each event colours the cards. ``:tracks:`` puts each category in its own lane, so students can see how a new instrument led to new discoveries and treatments.

.. code-block:: rst

    .. timeline:: Germs, vaccines and medicine
       :tracks:
       :categories: Instrument: #0c8599, Discovery: #1c7ed6, Treatment: #2b8a3e

       1665 | Hooke's microscope | Hooke describes "cells" in cork in *Micrographia*. | Instrument
       1676 | Van Leeuwenhoek's microbes | Sees bacteria and other "animalcules" through his lenses. | Discovery
       1796 | Jenner's smallpox vaccine | Cowpox is used to protect against smallpox. | Treatment
       1861 | Pasteur's germ theory | Shows that microbes cause decay and disease. | Discovery
       1928 | Fleming's penicillin | Mould kills bacteria: the first antibiotic. | Treatment
       1931 | Electron microscope | Ruska and Knoll build a microscope using electrons. | Instrument
       1953 | Structure of DNA | Franklin's X-ray images lead to the double helix of Watson and Crick. | Discovery
       2020 | mRNA vaccines | The first mRNA vaccines are approved, for COVID-19. | Treatment

.. timeline:: Germs, vaccines and medicine
   :tracks:
   :categories: Instrument: #0c8599, Discovery: #1c7ed6, Treatment: #2b8a3e

   1665 | Hooke's microscope | Hooke describes "cells" in cork in *Micrographia*. | Instrument
   1676 | Van Leeuwenhoek's microbes | Sees bacteria and other "animalcules" through his lenses. | Discovery
   1796 | Jenner's smallpox vaccine | Cowpox is used to protect against smallpox. | Treatment
   1861 | Pasteur's germ theory | Shows that microbes cause decay and disease. | Discovery
   1928 | Fleming's penicillin | Mould kills bacteria: the first antibiotic. | Treatment
   1931 | Electron microscope | Ruska and Knoll build a microscope using electrons. | Instrument
   1953 | Structure of DNA | Franklin's X-ray images lead to the double helix of Watson and Crick. | Discovery
   2020 | mRNA vaccines | The first mRNA vaccines are approved, for COVID-19. | Treatment

----

Example 7: Plate tectonics (ranges and a dark theme)
--------------------------------------------------------

| A range (``1947–1953``) is drawn as a bar. ``:theme: dark`` suits a projector in a dim room.

.. code-block:: rst

    .. timeline:: From continental drift to plate tectonics
       :theme: dark
       :gaps:

       1912 | Wegener's continental drift | The continents were once joined in one supercontinent, Pangaea.
       1947–1953 | Sonar maps the sea floor | Ships map the mid-ocean ridges and deep trenches.
       1962 | Hess's sea-floor spreading | New crust forms at ridges and moves away on both sides.
       1963 | Magnetic striping | Matching magnetic stripes either side of ridges support spreading.
       1968 | Plate tectonics | The ideas join into one theory of moving plates.

.. timeline:: From continental drift to plate tectonics
   :theme: dark
   :gaps:

   1912 | Wegener's continental drift | The continents were once joined in one supercontinent, Pangaea.
   1947–1953 | Sonar maps the sea floor | Ships map the mid-ocean ridges and deep trenches.
   1962 | Hess's sea-floor spreading | New crust forms at ridges and moves away on both sides.
   1963 | Magnetic striping | Matching magnetic stripes either side of ridges support spreading.
   1968 | Plate tectonics | The ideas join into one theory of moving plates.

----

Example 8: Astronomy and space (order, with a test setting)
---------------------------------------------------------------

| ``:no-reveal:`` leaves out Show answer, as in a test. Two events are given as anchors.

.. code-block:: rst

    .. timeline:: Astronomy and space exploration
       :mode: order
       :no-reveal:

       *c. 150 CE | Ptolemy's geocentric model | The Earth is at the centre, with everything circling it.
       1543 | Copernicus | The Sun is at the centre, with the planets orbiting it.
       1610 | Galileo's telescope | Moons orbiting Jupiter show that not everything circles the Earth.
       1687 | Newton's law of gravitation | One force explains falling apples and orbiting planets.
       1957 | Sputnik 1 | The first artificial satellite orbits the Earth.
       *1969 | Apollo 11 | Humans walk on the Moon.
       2021 | James Webb Space Telescope | An infrared telescope that sees the earliest galaxies.

.. timeline:: Astronomy and space exploration
   :mode: order
   :no-reveal:

   *c. 150 CE | Ptolemy's geocentric model | The Earth is at the centre, with everything circling it.
   1543 | Copernicus | The Sun is at the centre, with the planets orbiting it.
   1610 | Galileo's telescope | Moons orbiting Jupiter show that not everything circles the Earth.
   1687 | Newton's law of gravitation | One force explains falling apples and orbiting planets.
   1957 | Sputnik 1 | The first artificial satellite orbits the Earth.
   *1969 | Apollo 11 | Humans walk on the Moon.
   2021 | James Webb Space Telescope | An infrared telescope that sees the earliest galaxies.
