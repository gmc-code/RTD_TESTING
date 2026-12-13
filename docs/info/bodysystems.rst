===================================================
Multi-Cellular Organ Systems Simulator
===================================================

The ``bodysystems`` directive creates an interactive Year 8 Multi-Cellular Organ Systems Simulator aligned to the Victorian Curriculum v2.0 Biological Sciences content on how body systems (**digestive**, **respiratory**, **circulatory**, and **excretory**) work together to sustain life. It helps students move beyond memorising organs in isolation by visualising how systems interact to deliver oxygen and glucose and remove metabolic waste.

It supports four modes:

* **cardiorespiratory** (default) — **Circulatory + Respiratory (Rest vs Exercise)**. Includes **Control Challenge ("Be the Brainstem!")** where students manually balance Heart Rate and Breathing Rate across 4 activity missions (Rest → Brisk Walk → 800 m Run → 100 m Sprint) to keep the athlete in homeostasis, an **Auto-Sync Explorer** slider, a **Low Glucose Test** showing why digestion and respiration must work together, animated double-loop blood flow (oxygenated vs deoxygenated), live **O₂/CO₂ gas exchange** at alveoli and muscle cells, and a clickable organ inspector.
* **digestive** — **Digestive Journey Hands-On Lab**. Students actively perform digestion across all 5 stages (**mouth → oesophagus → stomach → small intestine → large intestine**): chewing food to boost surface area, releasing salivary amylase, triggering peristalsis waves, secreting HCl acid to kill bacteria before activating pepsin, adding bile and pancreatic enzymes before villi can absorb monomers into blood, and reabsorbing water + passing the egestion vs excretion check.
* **systems** — **Four-Systems Pathway Builder**. Students click organ systems on the diagram in the exact biological order to route **Oxygen (O₂)**, **Glucose**, **Carbon Dioxide (CO₂)**, and **Urea & Excess Water** across the respiratory, digestive, circulatory, and excretory systems (or switch to **Watch Demo**).
* **assess** — **Formative Assessment Check-Up** (``:task: gas-exchange``, ``digestion``, ``systems``, or ``mixed``) with contextual mini-diagrams, streak counter, hints, explanations, collapsible reference key, and ``activitygroup`` integration.

The directive comes from the ``bodysystems`` extension in ``_ext/bodysystems``. Adding ``"bodysystems"`` to ``extensions`` in ``conf.py`` makes it available.

----

Syntax & Options
----------------

.. code-block:: rst

    .. bodysystems:: Circulatory & Respiratory Simulator
        :mode: cardiorespiratory

        scenario: cardio-rest-exercise

.. code-block:: rst

    .. bodysystems:: Digestive Journey
        :mode: digestive

        scenario: digestive-journey

.. code-block:: rst

    .. bodysystems:: How Four Body Systems Work Together
        :mode: systems

        scenario: four-systems

.. code-block:: rst

    .. bodysystems:: Body Systems Check-Up
        :mode: assess
        :task: mixed

        scenario: assess-mixed

Instead of writing individual lines, a built-in scenario can be loaded with ``scenario: name``. Lines written after ``scenario:`` override the scenario's defaults.

.. list-table::
   :widths: 20 26 14 40
   :header-rows: 1

   * - Option
     - Values
     - Default
     - Description
   * - ``:mode:``
     - ``cardiorespiratory``, ``digestive``, ``systems``, ``assess``
     - ``cardiorespiratory``
     - Chooses the mode. If omitted, ``:task:`` or ``problems:`` automatically selects ``assess``.
   * - ``:task:``
     - ``gas-exchange``, ``digestion``, ``systems``, ``mixed``
     - ``mixed``
     - Applies to ``assess`` mode. Chooses which assessment bank to run.
   * - ``:title:``
     - text
     - directive argument
     - Alternative way to set the widget title (overrides a ``scenario:`` title).
   * - ``:no-hints:``
     - flag
     - Off
     - Hides the Hint button and the collapsible Reference Key in ``assess`` mode.
   * - ``:no-solution:``
     - flag
     - Off
     - Hides the Show Answer button in ``assess`` mode.
   * - ``:shuffle:``
     - flag
     - Off
     - Randomises question and option order on each page load in ``assess`` mode.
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
   * - ``activity:``
     - cardiorespiratory
     - Starting activity level: ``0``–``100`` or preset ``rest``, ``walk``, ``jog``, ``sprint`` (default ``0``).
   * - ``labels:``
     - cardiorespiratory, digestive
     - ``on`` or ``off`` for organ/vessel labels (default ``on``).
   * - ``links:``
     - cardiorespiratory
     - ``on`` or ``off`` for the Digestive & Excretory system links overlay (default ``on``).
   * - ``autoplay:``
     - cardiorespiratory
     - ``on`` or ``off`` to start the blood flow and gas exchange animation automatically (default ``on``).
   * - ``stage:``
     - digestive
     - Starting stage: ``mouth``, ``oesophagus``, ``stomach``, ``small-intestine``, or ``large-intestine`` (default ``mouth``).
   * - ``substance:``
     - systems
     - Starting substance to trace: ``oxygen``, ``glucose``, ``co2``, or ``urea`` (default ``oxygen``).
   * - ``problems:``
     - assess
     - Comma-separated list of built-in problem keys.

Built-in Scenarios
^^^^^^^^^^^^^^^^^^

* **Circulatory + Respiratory:** ``cardio-rest-exercise``, ``cardio-sprint``
* **Digestive Journey:** ``digestive-journey``, ``digestive-absorption``
* **Four-Systems Hub:** ``four-systems``
* **Assessment:** ``assess-gas-exchange``, ``assess-digestion``, ``assess-systems``, ``assess-mixed``

----

Circulatory + Respiratory (Rest vs Exercise)
--------------------------------------------

.. bodysystems::
    :mode: cardiorespiratory

    scenario: cardio-rest-exercise

----

Digestive Journey (Mouth to Large Intestine)
--------------------------------------------

.. bodysystems::
    :mode: digestive

    scenario: digestive-journey

----

Four Body Systems Working Together
----------------------------------

.. bodysystems::
    :mode: systems

    scenario: four-systems

----

Assessment: Multi-Cellular Organ Systems Check-Up
-------------------------------------------------

.. bodysystems::
    :mode: assess
    :task: mixed
    :shuffle:

    scenario: assess-mixed
