=================================================
Virtual Light Microscope & Cell Explorer
=================================================

The ``microscope`` directive creates an interactive Year 7–8 Virtual Light Microscope and Cell Explorer aligned to the Victorian Curriculum v2.0 Biological Sciences content on cells as the basic unit of living things, plant/animal/specialised cells, and microscope skills. It supports hands-on exploration and three assessment tasks across two modes:

* **explorer** — Virtual Light Microscope & Cell Explorer. Features working **coarse and fine focus knobs** (realistic blur-to-sharp optics with objective-dependent depth of field), a colour-coded **objective lens turret** (``4×``, ``10×``, ``40×``) that dynamically scales the field of view and updates total magnification, **diaphragm light control** (dim to glare), stage panning, a **6-specimen switcher** (onion epidermis, human cheek cell, leaf palisade cell, red blood cell, root hair cell, and motor neuron), **toggleable biological stain**, and **clickable organelles** linking structure to function.
* **assess** (``:task: mystery``, default) — Focus & Identify Mystery Slides. Mystery slides start out of focus at low power and unstained; students must bring the slide into sharp focus at 10× or 40×, adjust lighting/stain, and identify both the **cell type** (plant / animal / specialised) and the **specimen**.
* **assess** (``:task: magnification``) — Calculate Total Magnification. Students calculate total magnification (or a missing eyepiece/objective power) using ``Total magnification = Eyepiece × Objective``.
* **assess** (``:task: size``) — Estimate Cell Size from Field of View. Students use the interactive FOV diameter ruler to count how many cells fit across the field of view and estimate cell size in micrometres (``µm``).
* **assess** (``:task: mixed``) — Combined Lab Practical combining mystery slides, magnification calculations, and cell size estimations.

The directive comes from the ``microscope`` extension in ``_ext/microscope``. Adding ``"microscope"`` to ``extensions`` in ``conf.py`` makes it available.

----

Syntax & Options
----------------

.. code-block:: rst

    .. microscope:: Virtual Light Microscope
        :mode: explorer

        scenario: explorer-all

.. code-block:: rst

    .. microscope:: Mystery Slide Practical
        :mode: assess
        :task: mystery

        scenario: mystery-all

.. code-block:: rst

    .. microscope:: Magnification Calculations
        :mode: assess
        :task: magnification

        scenario: calc-magnification

.. code-block:: rst

    .. microscope:: Estimate Cell Size
        :mode: assess
        :task: size

        scenario: estimate-size

Instead of writing individual lines, a built-in scenario can be loaded with ``scenario: name``. Lines written after ``scenario:`` override the scenario's defaults.

.. list-table::
   :widths: 20 26 14 40
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - ``:mode:``
     - ``explorer``, ``assess``
     - ``explorer``
     - Chooses the mode. If omitted, ``:task:``, ``slides:``, ``mag-problems:``, or ``size-problems:`` automatically selects ``assess``.
   * - ``:task:``
     - ``mystery``, ``magnification``, ``size``, ``mixed``
     - ``mystery``
     - Applies to ``assess`` mode. Chooses which assessment workflow to run.
   * - ``:title:``
     - text
     - directive argument
     - Alternative way to set the widget title (overrides a ``scenario:`` title).
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button and the collapsible Reference key in ``assess`` mode (useful for formal assessments).
   * - ``:no-solution:``
     - flag
     - Off
     - Hides the Show answer button.
   * - ``:shuffle:``
     - flag
     - Off
     - Randomises the order of assessment slides/questions on each page load.
   * - ``:class:``
     - class names
     - none
     - Extra CSS classes for the block.

.. list-table:: Content lines
   :widths: 20 18 62
   :header-rows: 1

   * - Line
     - Modes
     - Meaning
   * - ``scenario:``
     - all
     - Loads a built-in scenario from the scenario bank.
   * - ``title:``
     - all
     - Sets or replaces the widget title.
   * - ``text:``
     - all
     - Introduction shown under the title.
   * - ``goal:``
     - all
     - Optional highlighted goal banner.
   * - ``specimen:``
     - explorer
     - Starting specimen: ``onion``, ``cheek``, ``palisade``, ``rbc``, ``roothair``, or ``neuron``.
   * - ``specimens:``
     - explorer
     - Comma-separated list of specimens to include in the switcher (default: all six).
   * - ``objective:``
     - explorer
     - Starting objective lens: ``4x``, ``10x``, or ``40x`` (default ``10x``).
   * - ``eyepiece:``
     - explorer
     - Eyepiece lens magnification: ``5x``, ``10x``, ``15x``, or ``20x`` (default ``10x``).
   * - ``stain:``
     - explorer
     - ``on`` or ``off`` (default ``on``).
   * - ``diaphragm:``
     - explorer
     - Starting light intensity level from ``1`` (dim) to ``5`` (glare), default ``3``.
   * - ``labels:``
     - explorer
     - ``on`` or ``off`` for clickable organelle pins (default ``on``).
   * - ``scale:``
     - explorer
     - ``on`` or ``off`` for the eyepiece scale bar (default ``on``).
   * - ``start-blurred:``
     - explorer
     - ``on`` or ``off`` to start out of focus for focusing practice (default ``off``).
   * - ``slides:``
     - assess (mystery / mixed)
     - Comma-separated list of specimen keys to include as mystery slides.
   * - ``mag-problems:``
     - assess (magnification / mixed)
     - Comma-separated list of built-in magnification problem keys.
   * - ``size-problems:``
     - assess (size / mixed)
     - Comma-separated list of built-in cell size estimation problem keys.

Specimens Reference
^^^^^^^^^^^^^^^^^^^

.. list-table::
   :widths: 18 16 18 16 32
   :header-rows: 1

   * - Specimen (key)
     - Category
     - Biological stain
     - Typical size
     - Key visible features
   * - ``onion`` (Onion Epidermis)
     - Plant cell
     - Iodine solution
     - ~150 µm
     - Rigid brick-like cell walls, large central vacuole, peripheral nucleus, no chloroplasts.
   * - ``cheek`` (Human Cheek Cell)
     - Animal cell
     - Methylene blue
     - ~60 µm
     - Irregular rounded cell membrane, prominent central nucleus, granular cytoplasm, no cell wall.
   * - ``palisade`` (Leaf Palisade Cell)
     - Specialised (plant)
     - Toluidine blue
     - ~90 µm
     - Columnar cell wall, large central vacuole, packed with green oval chloroplasts.
   * - ``rbc`` (Red Blood Cell)
     - Specialised (animal)
     - Giemsa stain
     - ~8 µm
     - Smooth biconcave discs (paler centre), haemoglobin-rich cytoplasm, no nucleus.
   * - ``roothair`` (Root Hair Cell)
     - Specialised (plant)
     - Toluidine blue
     - ~225 µm
     - Rectangular base with long finger-like hair extension, extended vacuole, no chloroplasts.
   * - ``neuron`` (Motor Neuron)
     - Specialised (animal)
     - Nissl / silver stain
     - ~150 µm+
     - Star-shaped soma with nucleus, branching dendrites, long myelin-insulated axon, axon terminals.

Built-in Scenarios
^^^^^^^^^^^^^^^^^^

* **Explorer:** ``explorer-all``, ``plant-vs-animal``, ``specialised-cells``, ``focus-practice``
* **Mystery Slides:** ``mystery-all``, ``mystery-specialised``, ``mystery-six``
* **Magnification:** ``calc-magnification``
* **Cell Size Estimation:** ``estimate-size``
* **Combined Practical:** ``practical-mixed``

----

Explorer: Full Virtual Light Microscope
---------------------------------------

.. microscope::
    :mode: explorer

    scenario: explorer-all

----

Explorer: Focusing Lab Prep (Starts Out of Focus)
-------------------------------------------------

.. microscope::
    :mode: explorer

    scenario: focus-practice

----

Assessment: Focus & Identify Mystery Slides
-------------------------------------------

.. microscope::
    :mode: assess
    :task: mystery

    scenario: mystery-all

----

Assessment: Calculate Total Magnification
-----------------------------------------

.. microscope::
    :mode: assess
    :task: magnification

    scenario: calc-magnification

----

Assessment: Estimate Cell Size from Field of View
-------------------------------------------------

.. microscope::
    :mode: assess
    :task: size

    scenario: estimate-size

----

Assessment: Combined Microscope Lab Practical
---------------------------------------------

.. microscope::
    :mode: assess
    :task: mixed
    :shuffle:

    scenario: practical-mixed
