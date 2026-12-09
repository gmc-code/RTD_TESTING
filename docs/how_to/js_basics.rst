.. _js-basics:

=====================================================
JavaScript basics for reading the extensions
=====================================================

The how-to pages explain **what** each extension's code does. This page
explains the JavaScript **syntax** they use, one idea at a time. Each section
has a tiny example and, where it helps, the same thing in Python.

There's no need to read it all first. The how-to pages link here when a piece
of syntax first appears.


.. _js-console:

Running JavaScript yourself
===========================

Every browser can run JavaScript straight away:

#. Open any web page and press **F12** (or right-click → *Inspect*).
#. Choose the **Console** tab.
#. Type a line, such as ``2 + 3``, and press **Enter**.

The console is also where ``console.log(...)`` messages appear. It is the
quickest way to try out the examples on this page.


.. _js-statements:

Statements, brackets and comments
=================================

.. code-block:: javascript

    // A comment that runs to the end of the line
    /* A comment that
       can run over several lines */

    if (score > 5) {
      console.log("Well done");
    }

.. list-table::
   :widths: 30 35 35
   :header-rows: 1

   * - Idea
     - JavaScript
     - Python
   * - Comment
     - ``// ...`` or ``/* ... */``
     - ``# ...``
   * - A block of code
     - ``{ ... }``
     - indentation after ``:``
   * - Brackets round an ``if`` test
     - required: ``if (x > 5)``
     - not needed: ``if x > 5:``
   * - End of a statement
     - ``;`` (optional, but usual)
     - new line

In JavaScript the indentation is only for people reading the code. The
curly brackets are what group the lines.


.. _js-variables:

Variables: ``const`` and ``let``
================================

.. code-block:: javascript

    const name = "Sam";     // can never be given a new value
    let score = 0;          // can be changed
    score = score + 1;      // fine
    name = "Alex";          // ERROR: name is const

* Use ``const`` unless the value needs to change, then use ``let``.
* Python has no keyword for this: ``score = 0`` just works.
* Older code uses ``var``. It behaves like ``let`` with some surprises, and
  the extensions don't use it.

| The one rule: ``const`` stops the variable being pointed at a different value. Everything inside an array or object can still change.
| ``const`` stops the *variable* changing, not the thing it holds. A ``const`` list can still have items added:

.. code-block:: javascript

    const marks = [];
    marks.push(7);          // fine – the same list, with an item added


.. _js-values:

Kinds of value
==============

.. list-table::
   :widths: 25 35 40
   :header-rows: 1

   * - Kind
     - Example
     - Python equivalent
   * - String (text)
     - ``"hello"`` or ``'hello'``
     - ``"hello"``
   * - Number
     - ``42``, ``0.6``
     - ``42``, ``0.6`` (JavaScript has one number type)
   * - Boolean
     - ``true``, ``false``
     - ``True``, ``False`` (lower case in JS!)
   * - Nothing, on purpose
     - ``null``
     - ``None``
   * - Not set yet
     - ``undefined``
     - (no equivalent)
   * - Array (list)
     - ``[1, 2, 3]``
     - ``[1, 2, 3]``
   * - Object (dictionary)
     - ``{ name: "Sam", age: 12 }``
     - ``{"name": "Sam", "age": 12}``

Reading from them:

.. code-block:: javascript

    const marks = [4, 7, 9];
    marks[0];          // 4 – the first item
    marks.length;      // 3 – how many items

    const student = { name: "Sam", age: 12 };
    student.name;      // "Sam" – dot notation
    student["name"];   // "Sam" – square brackets work too

``.length`` has no brackets: it is a *property* (a stored value), not a
*method* (an action). ``len(marks)`` in Python.


.. _js-comparison:

Comparing and combining: ``===``, ``&&``, ``||``, ``!``
=======================================================

.. list-table::
   :widths: 25 35 40
   :header-rows: 1

   * - Meaning
     - JavaScript
     - Python
   * - equal
     - ``a === b``
     - ``a == b``
   * - not equal
     - ``a !== b``
     - ``a != b``
   * - and
     - ``a && b``
     - ``a and b``
   * - or
     - ``a || b``
     - ``a or b``
   * - not
     - ``!a``
     - ``not a``

**Always use three equals signs.** ``===`` checks that the value *and* the
kind of value match. The two-equals version ``==`` converts first, which
gives odd results:

.. code-block:: javascript

    "1" === 1     // false – text is not a number
    "1" == 1      // true  – surprising!


.. _js-truthy:

Truthy and falsy
================

An ``if`` doesn't need ``true`` or ``false`` exactly. Any value can be
tested.

These count as **false** (they are *falsy*):

.. code-block:: javascript

    false   0   ""   null   undefined

**Everything else** counts as true (it is *truthy*), including ``"0"``,
``"false"`` and ``[]``.

This makes short tests possible:

.. code-block:: javascript

    if (!voices.length) { ... }    // "if there are no voices" (length is 0)
    if (btn) { ... }               // "if a button was found" (not null)

``||`` gives a default value
----------------------------

``a || b`` gives ``a`` if it is truthy, otherwise ``b``:

.. code-block:: javascript

    const name = typedName || "Anonymous";
    // if nothing was typed (""), name becomes "Anonymous"

Python's ``or`` works the same way.

.. warning::

   Values read from HTML attributes are always **text**. The text
   ``"false"`` is truthy! So code compares with ``=== "true"`` to get a real
   true or false.


.. _js-functions:

Functions
=========

There are three ways to write a function. They do the same job.

**1. A function declaration**

.. code-block:: javascript

    function add(a, b) {
      return a + b;
    }

Python: ``def add(a, b): return a + b``

**2. A function expression** (a function stored in a variable)

.. code-block:: javascript

    const add = function (a, b) {
      return a + b;
    };

**3. An arrow function** – see the next section.

All three are called the same way: ``add(2, 3)`` gives ``5``.

``return`` leaves the function straight away. Using it early to skip the rest
is called a **guard clause**:

.. code-block:: javascript

    function speak(text) {
      if (!text) {
        return;         // nothing to say, so stop here
      }
      // ... the rest only runs when there is text
    }


.. _js-arrow:

Arrow functions
===============

An arrow function is a short way to write a function:

.. code-block:: javascript

    // These are all the same function:
    function double(x) { return x * 2; }
    const double = (x) => { return x * 2; };
    const double = x => x * 2;

Reading the short form ``x => x * 2``:

* ``x`` – the parameter. With exactly one, the brackets can be left off.
* ``=>`` – "becomes" or "gives".
* ``x * 2`` – with no ``{ }``, this value is **returned automatically**.

With no parameters, empty brackets are needed: ``() => { ... }``. With two or
more, brackets are needed: ``(a, b) => a + b``.

Python has ``lambda x: x * 2``, which is similar.

.. note::

    To return an object from the short form, wrap it in round brackets:
    ``x => ({ value: x })``. Without them, ``{`` would be read as the start of
    a function body.

    .. code-block:: javascript

        const wrap = x => ({ value: x });
        wrap(5);    // { value: 5 }  ✓


.. _js-callbacks:

Passing a function to another function
======================================

In JavaScript a function can be passed around like any other value. A
function passed in to be called later is called a **callback**.

.. code-block:: javascript

    button.addEventListener("click", sayHello);    // passes the function
    button.addEventListener("click", sayHello());  // WRONG: calls it now

* **Without** brackets, ``sayHello`` is the function itself, to be called
  later.
* **With** brackets, ``sayHello()`` calls it **straight away** and passes
  whatever it returns.

Very often the callback is written right there, as an arrow function:

.. code-block:: javascript

    button.addEventListener("click", () => {
      console.log("Hello");
    });


.. _js-array-methods:

Array methods
=============

Arrays have built-in methods that take a callback and run it on each item.

.. list-table::
   :widths: 22 43 35
   :header-rows: 1

   * - Method
     - What it gives back
     - Python equivalent
   * - ``.forEach(fn)``
     - nothing – just runs ``fn`` on each item
     - ``for x in list: fn(x)``
   * - ``.find(fn)``
     - the **first** item where ``fn`` is true, or ``undefined``
     - ``next((x for x in list if fn(x)), None)``
   * - ``.filter(fn)``
     - a new array of **all** items where ``fn`` is true
     - ``[x for x in list if fn(x)]``
   * - ``.map(fn)``
     - a new array of ``fn``'s results
     - ``[fn(x) for x in list]``
   * - ``.every(fn)``
     - ``true`` if ``fn`` is true for every item
     - ``all(...)``
   * - ``.some(fn)``
     - ``true`` if ``fn`` is true for at least one item
     - ``any(...)``
   * - ``.reduce(fn, start)``
     - one value, built up item by item
     - ``sum(...)`` and similar

Examples:

.. code-block:: javascript

    const marks = [4, 7, 9];

    marks.find(m => m > 5);          // 7
    marks.filter(m => m > 5);        // [7, 9]
    marks.map(m => m * 10);          // [40, 70, 90]
    marks.every(m => m > 3);         // true
    marks.reduce((total, m) => total + m, 0);   // 20

    marks.forEach(m => console.log(m));   // prints 4, then 7, then 9

Other useful array methods: ``.push(x)`` adds an item to the end,
``.slice()`` makes a copy, ``.join(", ")`` glues the items into one string.


.. _js-strings:

Strings
=======

.. code-block:: javascript

    const word = "  Photosynthesis ";

    word.trim();                     // "Photosynthesis" – spaces removed from the ends
    word.toLowerCase();              // "  photosynthesis "
    "en-AU".startsWith("en");        // true
    "Hello " + "Sam";                // "Hello Sam" – + joins strings

Methods can be **chained**. Each one gives back a new string for the next
one to work on:

.. code-block:: javascript

    word.trim().toLowerCase();       // "photosynthesis"

Template literals
-----------------

Text in **backticks** (`````) can hold values inside ``${ }``:

.. code-block:: javascript

    const score = 3, total = 5;
    `Score: ${score} / ${total}`     // "Score: 3 / 5"

This is JavaScript's version of a Python f-string:
``f"Score: {score} / {total}"``.


.. _js-ternary:

The ternary operator: a one-line if/else
========================================

.. code-block:: javascript

    const result = mark >= 50 ? "Pass" : "Fail";

Read it as: is ``mark >= 50``? If so, ``"Pass"``, otherwise ``"Fail"``.

Python: ``result = "Pass" if mark >= 50 else "Fail"``


.. _js-dom:

The page: ``document`` and elements
===================================

The browser turns the page's HTML into a tree of objects called the **DOM**
(Document Object Model). JavaScript reads and changes the page through it.

In the table below, ``el`` is a **placeholder name**, short for *element*.
It stands for any single element already stored in a variable, much like
``x`` in maths. It isn't a special JavaScript word. In real code the variable
has a descriptive name, such as ``btn`` in ``speak.js`` or ``block`` in
``fillin.js``.

.. code-block:: javascript

    const el = document.querySelector("#q1");   // el is now one element
    el.querySelectorAll(".box");                // only the .box elements inside it

.. list-table::
   :widths: 40 60
   :header-rows: 1

   * - Code
     - What it does
   * - ``document``
     - the whole page
   * - ``document.body``
     - the ``<body>`` element
   * - ``document.querySelector(".quiz")``
     - the **first** element matching the CSS selector, or ``null``
   * - ``document.querySelectorAll(".quiz")``
     - **all** matching elements (use ``.forEach`` on them)
   * - ``el.querySelectorAll(".box")``
     - matching elements **inside** ``el`` only
   * - ``el.closest(".quiz")``
     - ``el`` itself or the nearest parent that matches, climbing **up**
   * - ``el.textContent = "Hi"``
     - sets the text inside the element
   * - ``el.getAttribute("data-x")``
     - reads an attribute's value (always text)
   * - ``el.dataset.x``
     - another way to read ``data-x``
   * - ``el.classList.add("on")``
     - adds a class (``.remove``, ``.contains`` and ``.toggle`` too)
   * - ``document.createElement("button")``
     - makes a new element (not on the page yet)
   * - ``parent.appendChild(el)``
     - puts ``el`` inside ``parent``, at the end
   * - ``el.style.display = "none"``
     - sets one CSS value on the element

Selectors are the same as in CSS: ``.name`` for a class, ``#name`` for an
id, ``.a.b`` (no space) for "has both classes", and ``.a .b`` (space) for
"``.b`` inside ``.a``".

How Python and JavaScript pass information
------------------------------------------

The Python in the extensions can't talk to the JavaScript directly. Python runs
when the site is built, and JavaScript runs later in the browser. So Python
writes information into the HTML as ``data-`` attributes, and JavaScript
reads it back.

.. _js-data-attributes:

Step 1 – Python writes the HTML
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

.. code-block:: html

    <button class="speak-btn" data-speak-text="water">🔊</button>

This is the 🔊 button the speak extension's Python writes into the page. The
parts written as ``name="value"`` inside the opening tag are **attributes**,
extra information attached to the element.

* ``class="speak-btn"`` – a class name. CSS uses it for styling, and
  JavaScript uses it to find the button.
* ``data-speak-text="water"`` – a **data attribute**. Any attribute whose
  name starts with ``data-`` is a place to store custom information on an
  element. The browser doesn't show it or do anything with it. It simply
  keeps it there for JavaScript to read. Here it stores the word to say.
* ``🔊`` – what appears on the button.

Step 2 – JavaScript reads it back
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

There are two ways to read a data attribute. Both give the same result.

**Way 1: getAttribute**

.. code-block:: javascript

    btn.getAttribute("data-speak-text");   // "water"

``btn`` is a variable holding the button. ``getAttribute`` takes the
attribute's name, **written exactly as in the HTML**, and gives back its
value. The ``// "water"`` part is a comment showing the result.

**Way 2: dataset**

.. code-block:: javascript

    btn.dataset.speakText;                 // "water"

``btn.dataset`` is an object holding all of the element's data attributes.
The browser renames each one to suit JavaScript:

#. It takes ``data-`` off the front: ``data-speak-text`` → ``speak-text``.
#. It removes each hyphen and capitalises the next letter:
   ``speak-text`` → ``speakText``.

That style, with words joined and each new word starting with a capital, is
called **camelCase** (the capitals stick up like a camel's humps). The
renaming is needed because a name after a dot can't contain a hyphen:
``btn.dataset.speak-text`` would be read as ``btn.dataset.speak`` *minus*
``text``.

.. list-table::
   :widths: 40 30 30
   :header-rows: 1

   * - In the HTML
     - With ``getAttribute``
     - With ``dataset``
   * - ``data-speak-text``
     - ``getAttribute("data-speak-text")``
     - ``dataset.speakText``
   * - ``data-correct``
     - ``getAttribute("data-correct")``
     - ``dataset.correct``
   * - ``data-case-sensitive``
     - ``getAttribute("data-case-sensitive")``
     - ``dataset.caseSensitive``

**Which way is used?** It's only a matter of taste. ``speak.js`` uses
``getAttribute`` (line 137), and ``fillin.js`` uses ``dataset``
(``input.dataset.correct``).

.. warning::

   Either way, the value always comes back as **text**. ``data-count="5"``
   gives the string ``"5"``, not the number 5, and ``data-case-sensitive="false"``
   gives the string ``"false"``, which is truthy (see :ref:`js-truthy`). To
   get a real number, use ``Number(btn.dataset.count)``. To get a real
   true or false, compare: ``btn.dataset.caseSensitive === "true"``.


.. _js-events:

Events
======

An **event** is something that happens: a click, a key press, the page
finishing loading. ``addEventListener`` says what to do when it happens:

.. code-block:: javascript

    button.addEventListener("click", (e) => {
      console.log("Clicked!");
    });

* ``"click"`` – which event to listen for.
* ``(e) => { ... }`` – the function to run. The browser passes it an **event
  object** (here called ``e``) describing what happened.
* ``e.target`` – the exact element that was clicked.
* ``e.key`` – for key events, the key's name, such as ``"Enter"``.
* ``e.preventDefault()`` – stops the browser's usual action, for example a
  link opening or a form submitting.

Waiting for the page
--------------------

.. code-block:: javascript

    document.addEventListener("DOMContentLoaded", () => {
      // all the code goes here
    });

Scripts can run before the page's HTML has been read. ``DOMContentLoaded``
fires once it has, so every element exists. Most extensions put all their
code inside this.

.. _js-delegation:

One listener for many buttons (event delegation)
------------------------------------------------

A click doesn't only happen on the button: it **bubbles up** to the button's
parent, then its parent, and so on to ``<body>``. So one listener on
``document.body`` hears every click on the page:

.. code-block:: javascript

    document.body.addEventListener("click", (e) => {
      const btn = e.target.closest(".speak-btn");
      if (!btn) return;          // the click wasn't on a speak button
      // ... handle the button
    });

This is called **event delegation**. One listener handles any number of
buttons, including ones added later. ``.closest()`` is used because the
click might land on something *inside* the button, such as an emoji.


.. _js-closures:

Closures: functions remember where they were made
=================================================

A function can use variables from the place where it was **written**, even
when it runs much later:

.. code-block:: javascript

    function makeCounter() {
      let count = 0;
      return () => {
        count = count + 1;
        return count;
      };
    }

    const next = makeCounter();
    next();   // 1
    next();   // 2 – it remembered count

**What a closure is.** Normally, when a function finishes, its variables
are thrown away. But if it gives back an inner function that still uses one
of them, JavaScript keeps that variable alive for the inner function. The
inner function together with the variables it keeps is called a
**closure**. Think of it as a backpack the function carries everywhere.

**How the example works:**

#. ``makeCounter()`` creates ``count`` (0) and gives back the arrow
   function, **without running it**. So ``next`` holds a function, not a
   number.
#. ``makeCounter`` has finished, but ``count`` is not thrown away, because
   the arrow function still uses it.
#. Each ``next()`` adds 1 to that same ``count`` and gives it back: 1, then
   2, and so on.

Each call to ``makeCounter`` creates a **new** ``count``, so two counters
never interfere:

.. code-block:: javascript

    const a = makeCounter();
    const b = makeCounter();
    a();   // 1
    a();   // 2
    b();   // 1  ← b has its own count

Nothing outside can reach ``count`` directly. The only way to change it is
to call the function, which keeps the value private.

The arrow function "closes over" ``count``. This is how a click handler can
remember *which* button it belongs to:

.. code-block:: javascript

    buttons.forEach(btn => {
      btn.addEventListener("click", () => {
        btn.classList.add("clicked");    // remembers its own btn
      });
    });


.. _js-objects-new:

Objects and ``new``
===================

``new`` makes an object from a built-in or custom *class*:

.. code-block:: javascript

    const today = new Date();
    const utterance = new SpeechSynthesisUtterance("Hello");
    utterance.rate = 0.6;        // set a property

Python: ``utterance = SpeechSynthesisUtterance("Hello")``, with no ``new``.

A property can hold a function, and the browser calls it later:

.. code-block:: javascript

    utterance.onend = () => {
      console.log("Finished speaking");
    };


.. _js-async:

Things that happen later
========================

Some code doesn't finish straight away. Speaking a sentence, waiting for a
timer, or loading a file takes time. JavaScript doesn't stop and wait.
It carries on and calls a function when the job is done:

.. code-block:: javascript

    console.log("A");
    setTimeout(() => console.log("B"), 1000);   // in 1000 ms = 1 second
    console.log("C");
    // prints A, C, then B a second later

This is called **asynchronous** code.


.. _js-iife:

Wrapping a whole file: the IIFE
===============================

.. code-block:: javascript

    (function () {
      const secret = 42;      // only visible inside
      window.MyTool = { ... };   // deliberately shared
    })();

A function that is made and called straight away. Everything inside stays
private, so names can't clash with other scripts. Only what is put on
``window`` can be seen from outside. The name stands for *Immediately Invoked
Function Expression*.

**Why it's needed.** Every script on a page shares the same space for
names. If two extensions both had a top-level ``const BOX = 200;``, the
second would cause an error. Variables made inside a function belong only to
that function, so wrapping the whole file in one keeps its names to itself.

**Reading the brackets, from the inside out:**

.. list-table::
   :widths: 35 65
   :header-rows: 1

   * - Part
     - What it does
   * - ``function () { ... }``
     - a function with no name, holding all the file's code
   * - ``( ... )`` round it
     - turns it into a value that can be used straight away
   * - ``()`` at the end
     - calls it, so the code inside runs immediately
   * - ``;``
     - ends the statement

It's the same as giving the function a name and calling it on the next line,
but without leaving a name behind:

.. code-block:: javascript

    function setUpTool() {
      const secret = 42;
    }
    setUpTool();         // works, but "setUpTool" is now a name in the shared space

**Sharing on purpose.** ``window`` is the browser window, and anything put
on it can be seen by every script. So the file chooses exactly what to
share. ``atomcore.js`` shares one object, ``window.AtomCore``, and keeps all
its helpers private.

You'll sometimes see a ``;`` in front, as in ``;(function () { ... })();``.
That stops the bracket being joined onto the end of the code before it. The
second and third sections of ``fillin.js`` do this: each one starts with
``;``, then a comment, then ``(function () {``.


.. _js-destructuring:

Unpacking: destructuring and spread
===================================

**Destructuring** unpacks an array or object into separate variables:

.. code-block:: javascript

    const [first, second] = ["H", 90];        // first = "H", second = 90
    const { name, age } = student;             // name = student.name ...
    [a, b] = [b, a];                           // swap

Python: ``first, second = ("H", 90)``.

**Spread** (``...``) unpacks an array into separate values:

.. code-block:: javascript

    Math.max(...[4, 7, 9]);     // same as Math.max(4, 7, 9) → 9
    list.push(...moreItems);    // adds each item separately

Python: ``max(*[4, 7, 9])``.


Glossary
========

**Arrow function**
    A short way to write a function: ``x => x * 2``.

**Asynchronous**
    Code that finishes later, calling a function when it is done.

**Callback**
    A function passed to another function, to be called later.

**Closure**
    A function that remembers the variables from where it was written.

**DOM**
    The browser's tree of the page's elements, which JavaScript can read and
    change.

**Event**
    Something that happens on the page, such as a click.

**Event delegation**
    One listener on a parent that handles events from all its children.

**Falsy / truthy**
    Values that act like false (``false``, ``0``, ``""``, ``null``,
    ``undefined``) or true (everything else) in an ``if``.

**Guard clause**
    An early ``return`` that skips the rest of a function when there is
    nothing to do.

**Method**
    A function that belongs to an object: ``word.trim()``.

**Property**
    A value stored on an object: ``marks.length``.
