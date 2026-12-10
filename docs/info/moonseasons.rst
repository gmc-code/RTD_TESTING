================================================
Seasons and Moon phases
================================================

The moonseasons directive is an interactive model of the seasons and the phases of the Moon, seen from Australia. A **date slider** moves the Earth around the Sun; a **Moon slider** moves the Moon around the Earth.

The model shows students *why* things happen, not just what happens:

* The Earth's axis always leans the same way in space, so for half the year the South Pole is tilted towards the Sun (summer in Australia) and for half the year away from it (winter).
* The side view shows sunlight falling on the Earth, with the place's latitude drawn in orange. The noon Sun panel shows the Sun's height, the shadow and how a beam of sunlight spreads out when the Sun is low.
* The daylight graph shows the longest and shortest days, coloured by season.
* The Earth is closest to the Sun in **early January**, during Australia's summer. The model shows the distance so students can see that distance is not what causes the seasons.
* From the southern hemisphere the Moon looks upside down compared with the northern hemisphere, so a growing (waxing) Moon is **lit on the left**. Most textbooks and the Moon emoji show the northern view.

This matches ``guessword``, whose ``daynight`` and ``moon`` pictures are also drawn for the southern hemisphere unless ``:hemisphere: north`` is given.

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Panel
     - What it shows
   * - Earth's orbit around the Sun
     - | The Earth (with its axis) and the Moon going around the Sun, seen from above and to one side.
       | The solstices and equinoxes are marked on the orbit. Drag the Earth around its orbit to change the date.
   * - Sunlight on the Earth
     - | The Earth from the side, with sunlight from the left. The orange line is the place's latitude
       | and the orange dot is the place at noon. The small yellow dot is where the Sun is directly overhead.
   * - The noon Sun
     - | Looking east, with north on the left. The Sun's height at noon, the shadow of a pole, and a beam
       | of sunlight showing how much ground it covers.
   * - Information
     - | The date, the season, the next solstice or equinox, which pole is tilted towards the Sun,
       | where the Sun is overhead, daylight hours, the noon Sun's height and the distance from the Sun.
       | For a place in the tropics it also says that the noon Sun is overhead on two days a year (with the dates),
       | not at the solstice, and that many tropical places have a wet and a dry season rather than four seasons.
   * - Daylight through the year
     - Daylight hours for every day of the year. Click or drag on the graph to change the date.
   * - The sky through the day
     - | With ``:sky:``: the Sun and the Moon crossing the sky, with a time-of-day slider. Shows why
       | a first or last quarter Moon can be seen in the daytime.
   * - The Moon's orbit
     - | The Moon going around the Earth, seen from far above the North Pole, with sunlight from the left.
       | The Sun always lights the half of the Moon facing it. Drag the Moon, or click a position, to move it.
       | With ``:tides:`` a blue bulge of water shows the tides.
   * - The Moon from the place
     - | How the Moon looks from the place, the phase, how much is lit, which side is lit,
       | when to look for it and roughly when it rises and sets. At new and full Moon a note explains why
       | there isn't an eclipse every month (the Moon's orbit is tilted about 5°).

| **▶** plays the year (or a lunar month). **‹** and **›** move one day back or forward, which is easier than dragging on a tablet. **Today** jumps to today's date. The **Place** menu changes the place: the seasons, daylight and the way the Moon looks all follow its latitude, so choosing London shows the opposite seasons and a Moon lit on the right.
| **📌 Pin this day** keeps the current day and place. The noon Sun panel then shows the pinned Sun and shadow faintly, the daylight graph marks the pinned day, and a table compares the pinned day with the current one (daylight, noon Sun height, sunlight spread and the differences). The place can be changed after pinning, e.g. pin Hobart's shortest day, then choose Darwin. **📌 Unpin** clears it.
| **⇄ Other hemisphere** switches to the place in the menu that is about the same distance from the equator in the other hemisphere (Melbourne ⇄ Tokyo), on the same date. Pressing it again switches back.
| Ticking **Moon follows the calendar** links the two sliders as in the real sky: moving the date moves the Moon, and moving the Moon moves the date.
| The ◆ (solstice) and ◇ (equinox) marks above the date slider jump to those days. The small Moons under the Moon slider jump to each phase. These all work with the keyboard too (Tab, then Enter).

Quick start
-------------------

.. list-table::
   :widths: 28 42 30
   :header-rows: 1

   * - To ...
     - Use
     - See
   * - explore the seasons and the Moon
     - ``.. moonseasons::`` with no options
     - :ref:`Example 1 <moonseasons-ex1>`
   * - compare places and collect data
     - ``:view: seasons``, ``:places:`` and **📌 Pin this day**
     - :ref:`Example 2 <moonseasons-ex2>`
   * - print a Moon phases worksheet
     - ``:view: moon`` and ``:print: worksheet`` (or the 🖨 menu)
     - :ref:`Example 3 <moonseasons-ex3>`
   * - set problems with two conditions
     - ``combo`` and ``tide`` tasks, ``:tides:``
     - :ref:`Example 7 <moonseasons-ex7>`
   * - predict first, then check with the model
     - ``predict`` tasks, mixed with ordinary tasks
     - :ref:`Example 9 <moonseasons-ex9>`
   * - test whether the tilt causes the seasons
     - ``:tilt:`` with ``predict`` tasks using ``tilt=``
     - :ref:`Example 10 <moonseasons-ex10>`
   * - work out a secret place from clues
     - ``:mystery:``
     - :ref:`Example 12 <moonseasons-ex12>`
   * - show why the Moon can be seen in the daytime
     - ``:sky:`` with ``predict`` tasks using ``time=``
     - :ref:`Example 13 <moonseasons-ex13>`

Syntax
-------------------

.. code-block:: rst

    .. moonseasons:: Seasons and the Moon

The title can go after the directive name (or in ``:title:``). With no options the model shows Melbourne on today's date.

Options for the moonseasons directive
-------------------------------------------

.. list-table::
   :widths: 18 22 14 46
   :header-rows: 1

   * - Option
     - Type
     - Default
     - Description
   * - ``:title:``
     - string
     - None
     - Title shown above the model (or give it after ``.. moonseasons::``).
   * - ``:view:``
     - | ``all``, ``seasons``
       | or ``moon``
     - ``all``
     - Which parts are shown: everything, only the seasons, or only the Moon.
   * - ``:hemisphere:``
     - ``south`` or ``north``
     - ``south``
     - | Sets the default place: Melbourne (south) or London (north).
       | The seasons and the Moon always follow the place's latitude.
   * - ``:place:``
     - string
     - ``Melbourne``
     - | A place from the list below, or a name and latitude,
       | e.g. ``Bundoora, -37.7`` or ``Bundoora, 37.7 S``.
   * - ``:places:``
     - list or ``none``
     - all places
     - | The places in the menu, e.g. ``Melbourne, Darwin, Hobart, London``.
       | A custom place is written as for ``:place:``, e.g. ``Bundoora, -37.7, Darwin, London``.
       | ``;`` can separate the places instead of ``,``.
       | ``none`` hides the menu so the place can't be changed. The menu is always hidden when there are tasks.
   * - ``:seasons:``
     - | ``meteorological``
       | or ``astronomical``
     - ``meteorological``
     - | ``meteorological``: seasons start on 1 December, 1 March, 1 June and 1 September (as in Australia).
       | ``astronomical``: seasons start at the solstices and equinoxes.
   * - ``:day:``
     - string
     - ``today``
     - | The starting date: ``today``, an event (``winter solstice``), a day (``25 December``)
       | or a month (``July``).
   * - ``:moon:``
     - string or number
     - the Moon on that day
     - The starting Moon: a phase (``first quarter``) or the day of the lunar month (0–29.5).
   * - ``:linked:``
     - flag
     - Off
     - Ticks **Moon follows the calendar** from the start.
   * - ``:year:``
     - number
     - this year
     - The year the date slider covers.
   * - ``:hide:``
     - list
     - None
     - | Hides readouts so students must work them out: ``season``, ``phase``, ``daylight``,
       | ``sun`` (noon Sun height and where it is overhead), ``distance``, ``events`` (solstice and equinox labels),
       | ``moonview`` (the picture of the Moon from the place). ``daylight`` also hides the daylight graph.
   * - ``:tilt:``
     - flag
     - Off
     - | Adds an **Axis tilt** slider (0°–90°, with Reset to 23.4°) for experiments: at 0° there are
       | no seasons; at about 52° Melbourne has a midnight Sun in summer. Printed worksheets always use 23.4°.
   * - ``:sky:``
     - flag
     - Off
     - Adds the sky-clock panel: the Sun and Moon in the sky at any time of day.
   * - ``:mystery:``
     - flag
     - Off
     - | Mystery place: the place's name and latitude are hidden, and students collect clues
       | to work out where it is (see Example 12). The choices come from ``:places:``
       | (default Darwin, Hobart, London, Melbourne, Singapore and Tromsø, plus the secret place;
       | ``:places: none`` also gives the default list, since there would be nothing to choose from).
       | Use it with ``:view: all`` or ``seasons``: with ``:view: moon`` the only clue is the Moon, which
       | gives the hemisphere but not the latitude, so the docs build warns.
   * - ``:tides:``
     - flag
     - Off
     - | Shows the tidal bulge around the Earth in the Moon's orbit, and says whether it is
       | spring tides (Sun and Moon in line) or neap tides (at right angles).
   * - ``:theme:``
     - | ``light``, ``dark``
       | or ``auto``
     - ``light``
     - ``auto`` follows the computer's light or dark setting. The space diagrams are always dark.
   * - ``:no-reveal:``
     - flag
     - Off
     - Leaves out the Show answer button in tasks (for tests).
   * - ``:print:``
     - | ``view``, ``worksheet``
       | or ``answers``
     - ``view``
     - What is printed when the whole page is printed (Ctrl+P).
   * - ``:class:``
     - string
     - None
     - Extra CSS class(es) for the model.

Places in the menu: Melbourne, Sydney, Brisbane, Perth, Adelaide, Hobart, Canberra, Darwin, Cairns, Alice Springs, Mawson Station (Antarctica), Singapore, London, New York, Tokyo and Tromsø (Norway). Mawson Station and Tromsø are inside the polar circles, so they have days when the Sun doesn't rise or doesn't set.

Tasks
------------------------------

Lines inside the directive are tasks: students set the model to something and press **Check**. Each line is:

.. code-block:: rst

    kind | target | prompt

The prompt is optional; without one a prompt is written automatically (e.g. *Move the Earth to the winter solstice (the shortest day in Melbourne).*).

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Kind
     - Target
   * - ``date``
     - | An event: ``summer solstice``, ``winter solstice``, ``autumn equinox``, ``spring equinox``,
       | ``longest day``, ``shortest day``, ``highest noon sun``, ``lowest noon sun``,
       | or ``December solstice``, ``March equinox`` and so on. Correct within 3 days.
       | A day: ``25 December``, ``December 25`` or ``2027-12-25``. Correct within 3 days.
       | A month: ``July``. Any day in that month is correct.
   * - ``season``
     - ``summer``, ``autumn``, ``winter`` or ``spring``, for the place's hemisphere.
   * - ``phase``
     - | ``new``, ``waxing crescent``, ``first quarter``, ``waxing gibbous``, ``full``,
       | ``waning gibbous``, ``last quarter`` (or ``third quarter``), ``waning crescent``.
   * - ``moonpic``
     - | A phase, as for ``phase``, but the task shows a **picture** of the Moon as it looks from the place
       | instead of naming it. With ``:hide: moonview, phase`` students must use the orbit to match it.
   * - ``tide``
     - ``spring`` (new or full Moon) or ``neap`` (first or last quarter).
   * - ``sun``
     - | ``overhead``: a day when the noon Sun is directly overhead, so a pole has no shadow.
       | Only for places in the tropics (it happens on two days a year there). Correct within 1°.
   * - ``combo``
     - | Two or more targets joined by ``+``, which must all be true at once, e.g.
       | ``winter + new``, ``summer + spring tide``, ``July + full``, ``December + overhead``.
       | Any date, season, phase, tide or ``overhead`` target can be used. In a combo ``spring`` means
       | the season; write ``spring tide`` for the tide.
   * - ``predict``
     - | A prediction, written differently (see below). Students choose an answer, then the model
       | changes to show what really happens.

Predictions are written as:

.. code-block:: rst

    predict | question | choice | *right choice | choice | show: place=Tokyo; day=21 December; moon=full

| The ``*`` marks the right choice. The ``show:`` part (optional) is what the model changes to once a choice is made, with the settings separated by ``;`` in any order. Each setting must be something the model shows: ``moon`` isn't allowed with ``:view: seasons``, and ``day`` and ``tilt`` aren't allowed with ``:view: moon`` (the docs build warns and leaves the task out).

.. list-table::
   :widths: 14 86
   :header-rows: 1

   * - Setting
     - Value
   * - ``place``
     - A listed place or ``Name, latitude``. A ``day`` such as ``summer solstice`` is worked out for this place's hemisphere.
   * - ``day``
     - As for ``:day:``, e.g. ``21 June`` or ``winter solstice``.
   * - ``moon``
     - A phase, e.g. ``first quarter``.
   * - ``tilt``
     - The axis tilt in degrees (0–90), e.g. ``tilt=0``. Best with ``:tilt:`` so the slider shows it.
   * - ``time``
     - A time of day for the sky clock, e.g. ``6 am``, ``18:00`` or ``midday``. Needs ``:sky:``.

| A wrong prediction is marked ✗ but still counts as done, since seeing the result is the point.
| Predictions and ordinary tasks can be mixed in one model: predict, see the result, then use the sliders (see Example 9). The model goes back to ``:place:`` when the next ordinary task is checked; a ``tilt`` stays until it is changed.

| In the tropics (e.g. Darwin or Cairns) the noon Sun is highest on two days a year, not at the solstice, so ``highest noon sun`` gives a warning there when the docs are built; use ``sun | overhead`` instead.
| Wrong answers to a combo say how many parts are right and give a hint for the first part that isn't.
| Click a task to work on it. **Check** marks it, and a wrong answer gets a hint (for example, where to look on the daylight graph, or which side of the Moon should be lit from Australia).
| **Show answer** sets the model to the answer (shown in purple). **Start again** clears the tasks.
| In tasks the place menu is hidden, so the answers always match the place in ``:place:``.
| Inside an ``activitygroup``, finishing every task correctly (or with Show answer, if the group allows it) unlocks the questions.

Printing
------------------------------

| The 🖨 menu prints this model on its own, as one of:
| **This view**: pictures of every panel as they are now, with the readouts.
| **Worksheet (blank)**: the orbit with the Earth at the four solstices and equinoxes (lettered A–D) and a table to complete (month, season, which way the pole is tilted, daylight), and the Moon's orbit with eight numbered positions and eight blank Moons to shade and name, plus a short question for each.
| **Worksheet answers**: the same worksheet filled in, with the Moons shaded as they look from the place.
| ``:view: seasons`` or ``:view: moon`` prints only that half of the worksheet.

----

.. _moonseasons-ex1:

Example 1: The whole model
------------------------------------------

| Melbourne, today. Press **▶** beside the date to watch a year go by: the South Pole leans towards the Sun in December and away from it in June, but the axis never changes direction.

.. code-block:: rst

    .. moonseasons:: Seasons and the Moon from Melbourne

.. moonseasons:: Seasons and the Moon from Melbourne

----

.. _moonseasons-ex2:

Example 2: Why do we have seasons?
------------------------------------------

| Seasons only, starting at the winter solstice. Choose **Darwin** and then **Hobart** from the menu to compare the noon Sun and daylight. Try **London** to see that the northern hemisphere has the opposite season on the same date.
| A data problem with **📌 Pin this day**: choose Hobart and pin the winter solstice, then move to the summer solstice. The table gives the extra daylight. Do the same for Darwin. How many more hours does Hobart gain than Darwin?

.. code-block:: rst

    .. moonseasons:: Why do we have seasons?
       :view: seasons
       :day: winter solstice
       :places: Melbourne, Darwin, Hobart, Mawson Station, London

.. moonseasons:: Why do we have seasons?
   :view: seasons
   :day: winter solstice
   :places: Melbourne, Darwin, Hobart, Mawson Station, London

----

.. _moonseasons-ex3:

Example 3: Phases of the Moon
------------------------------------------

| The Moon only, starting at first quarter. From Melbourne the right-hand half is dark: a growing Moon is lit on the left.

.. code-block:: rst

    .. moonseasons:: Phases of the Moon
       :view: moon
       :moon: first quarter
       :print: worksheet

.. moonseasons:: Phases of the Moon
   :view: moon
   :moon: first quarter
   :print: worksheet

----

.. _moonseasons-ex4:

Example 4: Tasks with hidden readouts
------------------------------------------

| The season and phase names are hidden, so students have to use the tilt, the daylight graph and the shape of the Moon.

.. code-block:: rst

    .. moonseasons:: Show me ...
       :hide: season, phase, events

       date | shortest day
       season | summer | Move the Earth to a day when it is summer in Melbourne.
       date | spring equinox
       phase | full
       phase | waxing crescent | Show the Moon you might see low in the west just after sunset.
       phase | last quarter

.. moonseasons:: Show me ...
   :hide: season, phase, events

   date | shortest day
   season | summer | Move the Earth to a day when it is summer in Melbourne.
   date | spring equinox
   phase | full
   phase | waxing crescent | Show the Moon you might see low in the west just after sunset.
   phase | last quarter

----

.. _moonseasons-ex5:

Example 5: The northern hemisphere view
------------------------------------------

| ``:hemisphere: north`` starts in London. The seasons are swapped and a growing Moon is lit on the right, as in most textbooks.

.. code-block:: rst

    .. moonseasons:: Seasons and the Moon from London
       :hemisphere: north
       :linked:

.. moonseasons:: Seasons and the Moon from London
   :hemisphere: north
   :linked:

----

.. _moonseasons-ex6:

Example 6: Tides and the tropics
------------------------------------------

| Darwin, with tides. Press **▶** beside the Moon: the bulge of water is biggest at new and full Moon (spring tides) and smallest at the quarters (neap tides). The information card notes the two days a year when the noon Sun is directly overhead in Darwin.

.. code-block:: rst

    .. moonseasons:: Tides and the tropics
       :place: Darwin
       :tides:
       :moon: full

.. moonseasons:: Tides and the tropics
   :place: Darwin
   :tides:
   :moon: full

----

.. _moonseasons-ex7:

Example 7: Real-world problems (combined tasks)
------------------------------------------------

| Each problem needs two things to be true at once. Students have to work out what the problem needs (a dark sky means no Moon) before they move the sliders.

.. code-block:: rst

    .. moonseasons:: Planning with the Sun and the Moon
       :tides:

       combo | winter + new | Plan a winter stargazing night in Melbourne with the darkest possible sky.
       combo | summer + spring tide | A beach clean-up needs the lowest low tides of summer. Choose a good day.
       tide | neap | Find a Moon position when the difference between high and low tide is smallest.
       combo | December + full | Show a full Moon in December.

.. moonseasons:: Planning with the Sun and the Moon
   :tides:

   combo | winter + new | Plan a winter stargazing night in Melbourne with the darkest possible sky.
   combo | summer + spring tide | A beach clean-up needs the lowest low tides of summer. Choose a good day.
   tide | neap | Find a Moon position when the difference between high and low tide is smallest.
   combo | December + full | Show a full Moon in December.

----

.. _moonseasons-ex8:

Example 8: No shadow at noon
------------------------------------------

| In Darwin the noon Sun is directly overhead on two days a year. Students watch the noon Sun panel (and the shadow) to find them. The second task asks for the other day, in a different month.

.. code-block:: rst

    .. moonseasons:: No shadow at noon
       :view: seasons
       :place: Darwin

       sun | overhead | Find a day when a pole in Darwin casts no shadow at noon.
       combo | October + overhead | There is another day like this. Find the one in spring.

.. moonseasons:: No shadow at noon
   :view: seasons
   :place: Darwin

   sun | overhead | Find a day when a pole in Darwin casts no shadow at noon.
   combo | October + overhead | There is another day like this. Find the one in spring.

----

.. _moonseasons-ex9:

Example 9: Predict, then see
------------------------------------------

| Students commit to a prediction before the model shows the result, then use the sliders themselves: **predict → see → apply**. The last two lines are ordinary tasks, so the model goes back to Melbourne for them.

.. code-block:: rst

    .. moonseasons:: Predict, then see
       :day: 21 December
       :moon: full

       predict | It is 21 December in Melbourne. If we move to Tokyo (about the same distance from the equator), will the noon Sun be higher or lower? | Higher | *Lower | The same | show: place=Tokyo
       predict | Back in Melbourne, the Moon moves to first quarter. Which side will be lit? | *The left | The right | show: place=Melbourne; moon=first quarter
       predict | Six months later (21 June), will Melbourne's daylight be longer or shorter? | Longer | *Shorter | show: place=Melbourne; day=21 June
       date | shortest day | Now find Melbourne's shortest day yourself.
       phase | waning crescent | Set the Moon to a waning crescent. Which side is lit from Melbourne?

.. moonseasons:: Predict, then see
   :day: 21 December
   :moon: full

   predict | It is 21 December in Melbourne. If we move to Tokyo (about the same distance from the equator), will the noon Sun be higher or lower? | Higher | *Lower | The same | show: place=Tokyo
   predict | Back in Melbourne, the Moon moves to first quarter. Which side will be lit? | *The left | The right | show: place=Melbourne; moon=first quarter
   predict | Six months later (21 June), will Melbourne's daylight be longer or shorter? | Longer | *Shorter | show: place=Melbourne; day=21 June
   date | shortest day | Now find Melbourne's shortest day yourself.
   phase | waning crescent | Set the Moon to a waning crescent. Which side is lit from Melbourne?

----

.. _moonseasons-ex10:

Example 10: The tilt experiment
------------------------------------------

| ``:tilt:`` adds an **Axis tilt** slider, so students can test the idea that the tilt causes the seasons. The predictions move the slider for them; afterwards they can experiment freely.

| More to try:
| Does the Earth's distance from the Sun change when the tilt is 0°? So is distance the cause of the seasons?
| Pin 21 December at 23.4°, then set the tilt to 45°. How does the noon Sun height change?

.. code-block:: rst

    .. moonseasons:: What if the tilt were different?
       :view: seasons
       :tilt:
       :day: summer solstice

       predict | If the Earth had no tilt (0°), how long would daylight be in Melbourne on 21 December? | About 9 hours | *About 12 hours | About 15 hours | show: tilt=0; day=21 December
       predict | Melbourne gets about 14.8 hours of daylight on 21 December. With a tilt of 45°, would it get more or less? | *More | Less | The same | show: tilt=45; day=21 December
       predict | About what tilt would give Melbourne a midnight Sun (24 hours of daylight) on 21 December? | 30° | *52° | 75° | show: tilt=52; day=21 December

.. moonseasons:: What if the tilt were different?
   :view: seasons
   :tilt:
   :day: summer solstice

   predict | If the Earth had no tilt (0°), how long would daylight be in Melbourne on 21 December? | About 9 hours | *About 12 hours | About 15 hours | show: tilt=0; day=21 December
   predict | Melbourne gets about 14.8 hours of daylight on 21 December. With a tilt of 45°, would it get more or less? | *More | Less | The same | show: tilt=45; day=21 December
   predict | About what tilt would give Melbourne a midnight Sun (24 hours of daylight) on 21 December? | 30° | *52° | 75° | show: tilt=52; day=21 December

----

.. _moonseasons-ex11:

Example 11: Match the Moon (reverse challenge)
------------------------------------------------

| The picture of the Moon from Melbourne and the phase names are hidden. Each task shows how the Moon looks, and students move the Moon in its orbit to the right place.

.. code-block:: rst

    .. moonseasons:: Where is the Moon?
       :view: moon
       :hide: moonview, phase
       :moon: new

       moonpic | waxing gibbous
       moonpic | last quarter
       moonpic | waning crescent

.. moonseasons:: Where is the Moon?
   :view: moon
   :hide: moonview, phase
   :moon: new

   moonpic | waxing gibbous
   moonpic | last quarter
   moonpic | waning crescent

----

.. _moonseasons-ex12:

Example 12: Mystery place
------------------------------------------

| The place is secret. Students use the sliders to collect clues, then choose: daylight on the longest and shortest days, the noon Sun's height and whether it is north or south, which months are summer, and which side of a growing Moon is lit. A wrong guess tells them whether the mystery place is in the other hemisphere, or closer to or further from the equator.

.. code-block:: rst

    .. moonseasons:: Mystery place
       :place: Hobart
       :mystery:

.. moonseasons:: Mystery place
   :place: Hobart
   :mystery:

----

.. _moonseasons-ex13:

Example 13: Can you see the Moon in the daytime?
--------------------------------------------------

| ``:sky:`` adds a sky clock. Play the day, or drag the time, to watch the Sun and Moon cross the sky. The predictions set the Moon and the time for each question.

.. code-block:: rst

    .. moonseasons:: The Sun and Moon through the day
       :view: moon
       :sky:
       :moon: new

       predict | It is 6 am (sunrise) and the Moon is at last quarter. Where is the Moon? | Below the horizon | Low in the east | *High in the sky | show: moon=last quarter; time=6 am
       predict | At about what time is a first quarter Moon highest in the sky? | Midnight | Midday | *Sunset (about 6 pm) | show: moon=first quarter; time=6 pm
       predict | Can a full Moon be seen at midday? | Yes, high in the sky | *No, it is below the horizon | show: moon=full; time=midday

.. moonseasons:: The Sun and Moon through the day
   :view: moon
   :sky:
   :moon: new

   predict | It is 6 am (sunrise) and the Moon is at last quarter. Where is the Moon? | Below the horizon | Low in the east | *High in the sky | show: moon=last quarter; time=6 am
   predict | At about what time is a first quarter Moon highest in the sky? | Midnight | Midday | *Sunset (about 6 pm) | show: moon=first quarter; time=6 pm
   predict | Can a full Moon be seen at midday? | Yes, high in the sky | *No, it is below the horizon | show: moon=full; time=midday

----

Notes
------------------------------

| The positions use simple formulas that are accurate to within about a day, which is plenty for a model. Moon rise and set times are rough (to the nearest hour or so).
| The sky clock uses a simple model: the Moon follows the Sun across the sky, behind it by its angle from the Sun (about 50 minutes later each day), and its height ignores the Moon's own north–south movement.
| The diagrams are not to scale: the Sun is far bigger and further away, and the Moon's orbit is about 30 Earth widths across.
| The Moon is drawn as it looks from the southern hemisphere turned upside down from the northern view. The real tilt of the crescent also changes with the time of night and how close the place is to the equator.
