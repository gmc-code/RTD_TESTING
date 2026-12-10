================================================
Trace table
================================================

The tracetable directive shows a short algorithm (pseudocode or Python) beside a trace table. The table has a column for each variable, the condition and the output. The algorithm is run in the browser, so the answers are worked out from the code itself.

.. list-table::
   :widths: 18 82
   :header-rows: 1

   * - Mode
     - What students do
   * - ``fill``
     - | Fill in the table (the default). **Step** moves down the rows and lights up the
       | line of code each row comes from. **Check** marks each cell, **Next row** fills in
       | one row as a hint and **Reveal** fills in all the answers.
   * - ``demo``
     - | Watch the table fill itself in. Each press of **Step** runs the next line that does
       | something, lights it up, adds its row and says what happened, e.g.
       | *Line 4: "count <= n" is True, so the loop body runs.*

Syntax
-------------------

.. code-block:: rst

    .. tracetable::
        :title: Adding up to n
        :inputs: 3

        total ← 0
        count ← 1
        INPUT n
        WHILE count <= n
            total ← total + count
            count ← count + 1
        ENDWHILE
        PRINT total

The content is the algorithm. Whether it is pseudocode or Python is worked out from the code; ``:language:`` can set it.

How the table is made
------------------------------

.. list-table::
   :widths: 24 76
   :header-rows: 1

   * - Part
     - Description
   * - Rows
     - | One row each time a line does something: gives a variable a value, tests a
       | condition or prints. ``ELSE``, ``ENDIF``, ``ENDWHILE`` and similar lines make no row.
   * - Line
     - The line number the row comes from. Given, unless ``:lines: blank``.
   * - Variable columns
     - | One for each variable, in the order they first get a value (or set with ``:variables:``).
       | Only the value that changes is written in a row, so a blank cell means "no change".
       | Writing the same value again is also marked right. ``:fill: all`` asks for every
       | variable's value on every row.
   * - Condition
     - | ``True`` or ``False`` each time an ``IF``, ``ELSE IF``, ``WHILE`` or ``UNTIL`` condition is
       | tested (``if``, ``elif`` and ``while`` in Python). A ``FOR`` loop makes a row for each new
       | value of its counter instead. Left out if the code has no conditions.
   * - Output
     - What ``PRINT`` / ``OUTPUT`` / ``DISPLAY`` (``print()`` in Python) shows. Left out if nothing is printed.
   * - Inputs
     - | ``:inputs:`` gives the values typed in when ``INPUT`` (``input()``) runs, in order.
       | They are shown under the code.

Marking
------------------------------

| Answers are marked leniently by default: any letter case, quotes optional, ``3`` and ``3.0`` are the same, ``T``/``F`` are accepted for ``True``/``False``, and spaces in lists do not matter. ``:match: exact`` makes text and output case sensitive.
| Cells that should be blank are only marked if something has been written in them. The score counts the cells that need an answer plus any that should be blank but are not.
| Answers are kept in the browser, so refreshing the page does not lose them. **Clear** empties the table.

Options for the tracetable directive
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
     - Title shown above the widget.
   * - ``:mode:``
     - ``fill`` or ``demo``
     - ``fill``
     - What students do (see the table above).
   * - ``:language:``
     - | ``auto``, ``pseudocode``
       | or ``python``
     - ``auto``
     - The language of the code.
   * - ``:inputs:``
     - list
     - None
     - | The input values, separated by commas, e.g. ``5, 3`` or ``"Sam Lee", 12``.
       | Quotes are only needed for text with a comma in it.
   * - ``:change-inputs:``
     - flag
     - Off
     - | Adds a box under the code so the inputs can be changed on the page
       | (the table is worked out again for the new values).
   * - ``:variables:``
     - list of names
     - all variables
     - The variable columns, in order, e.g. ``total, count``. Other variables are left out.
   * - ``:hide:``
     - | any of ``line``,
       | ``condition``, ``output``
     - None
     - Columns to leave out, separated by commas. Rows that would then be empty are left out too.
   * - ``:lines:``
     - ``given`` or ``blank``
     - ``given``
     - | ``blank``: students also fill in the line numbers, and Step does not light up the
       | line (that would give the answer away).
   * - ``:fill:``
     - ``changes`` or ``all``
     - ``changes``
     - ``all``: every variable that has a value is written on every row.
   * - ``:prefill:``
     - number
     - ``0``
     - The first rows filled in at the start as a worked example.
   * - ``:extra-rows:``
     - number
     - ``0``
     - Blank rows added at the end, so the number of rows does not give the answer away.
   * - ``:match:``
     - ``lenient`` or ``exact``
     - ``lenient``
     - How answers are marked (see Marking above).
   * - ``:no-reveal:``
     - flag
     - Off
     - Leaves out the Next row and Reveal buttons (for tests).
   * - ``:layout:``
     - | ``auto``, ``side``
       | or ``stacked``
     - ``auto``
     - | ``auto``: the code beside the table, or above it on a narrow screen.
       | ``side`` keeps them side by side; ``stacked`` puts the code above the table.
   * - ``:max-steps:``
     - number
     - ``500``
     - Stops a loop that never ends after this many rows.
   * - ``:class:``
     - string
     - None
     - Extra CSS class(es) for the widget.

| **Step** and **◀**: Move down (or up) the rows, lighting up the row and its line of code. Clicking a row or a cell does the same. Enter and the arrow keys move between rows.
| **Print** (🖨): Prints just the code and the table. Print before answering for a worksheet, or after Reveal for the answer sheet.
| **Errors**: If a line cannot be understood, the widget says which line and why, and lights it up in red.

What the code can use
------------------------------

.. list-table::
   :widths: 22 39 39
   :header-rows: 1

   * -
     - Pseudocode
     - Python
   * - Give a value
     - ``x ← 5`` (or ``<-``, ``=``, ``SET x TO 5``)
     - ``x = 5``, ``x += 1``, ``a, b = b, a``
   * - Input and output
     - ``INPUT x``, ``INPUT "Name?", name``, ``PRINT`` / ``OUTPUT`` / ``DISPLAY``
     - ``input()``, ``int(input("…"))``, ``print(a, b, sep="")``, f-strings
   * - Decisions
     - ``IF … THEN``, ``ELSE IF``, ``ELSE``, ``ENDIF`` (or ``END IF``)
     - ``if``, ``elif``, ``else``
   * - Loops
     - | ``WHILE … ENDWHILE``, ``REPEAT … UNTIL``,
       | ``FOR i ← 1 TO 10 STEP 2 … NEXT i`` (or ``ENDFOR``),
       | ``FOR EACH x IN list``
     - ``while``, ``for i in range(…)``, ``for x in list``, ``break``, ``continue``
   * - Operators
     - | ``+ - * /``, ``MOD``, ``DIV``, ``^``,
       | ``= ≠ <> < > ≤ ≥``, ``AND OR NOT``
     - ``+ - * / // % **``, ``== != < > <= >=``, ``and or not in``
   * - Functions
     - ``LEN``, ``INT``, ``STR``, ``ROUND``, ``ABS``, ``SQRT``, ``MAX``, ``MIN``
     - | ``len int float str round abs max min sum range``,
       | ``.append() .pop() .upper() .lower()``
   * - Lists
     - ``nums ← [4, 9, 2]``, ``nums[0]`` (counting from 0)
     - ``nums = [4, 9, 2]``, ``nums[0]``, ``nums[-1]``

| ``BEGIN`` and ``END`` lines are skipped. Comments (``//`` in pseudocode, ``#`` in Python) are shown but not run.
| In pseudocode, ``PRINT "Total", total`` puts a space between the parts, and ``+`` joins text and numbers. Python follows Python's rules, so ``6 / 2`` is ``3.0`` and ``"Total: " + 5`` is an error (use ``str()``).
| ``RANDOM`` and functions (``def``) cannot be used, as the answers must be the same every time.

----

Example 1: Adding up (fill in)
------------------------------------------

| With no options, students fill in the table. The line numbers are given.

.. code-block:: rst

    .. tracetable::
        :title: Adding up to n
        :inputs: 3

        total ← 0
        count ← 1
        INPUT n
        WHILE count <= n
            total ← total + count
            count ← count + 1
        ENDWHILE
        PRINT total

.. tracetable::
    :title: Adding up to n
    :inputs: 3

    total ← 0
    count ← 1
    INPUT n
    WHILE count <= n
        total ← total + count
        count ← count + 1
    ENDWHILE
    PRINT total

----

Example 2: Watching it run (demo)
------------------------------------------

| ``:mode: demo`` fills in the table one row at a time. **Run all** steps through by itself. ``:change-inputs:`` lets different inputs be tried in class.

.. code-block:: rst

    .. tracetable::
        :title: Biggest of three
        :mode: demo
        :inputs: 7, 12, 4
        :change-inputs:

        INPUT a, b, c
        biggest ← a
        IF b > biggest THEN
            biggest ← b
        ENDIF
        IF c > biggest THEN
            biggest ← c
        ENDIF
        OUTPUT "Biggest: " + biggest

.. tracetable::
    :title: Biggest of three
    :mode: demo
    :inputs: 7, 12, 4
    :change-inputs:

    INPUT a, b, c
    biggest ← a
    IF b > biggest THEN
        biggest ← b
    ENDIF
    IF c > biggest THEN
        biggest ← c
    ENDIF
    OUTPUT "Biggest: " + biggest

----

Example 3: A FOR loop with a decision
------------------------------------------

| A ``FOR`` loop makes a row for each value of the counter. ``:prefill: 3`` fills in the first three rows as a worked example.

.. code-block:: rst

    .. tracetable::
        :title: Odd or even
        :prefill: 3

        FOR i ← 1 TO 4
            IF i MOD 2 = 0 THEN
                OUTPUT i + " is even"
            ELSE
                OUTPUT i + " is odd"
            ENDIF
        NEXT i

.. tracetable::
    :title: Odd or even
    :prefill: 3

    FOR i ← 1 TO 4
        IF i MOD 2 = 0 THEN
            OUTPUT i + " is even"
        ELSE
            OUTPUT i + " is odd"
        ENDIF
    NEXT i

----

Example 4: Python
------------------------------------------

| Python is recognised from the code. ``range()``, ``+=``, ``/`` and f-strings work as in Python.

.. code-block:: rst

    .. tracetable::
        :title: Average of three marks

        total = 0
        for mark in [15, 18, 12]:
            total += mark
        average = total / 3
        print(f"Average: {average}")

.. tracetable::
    :title: Average of three marks

    total = 0
    for mark in [15, 18, 12]:
        total += mark
    average = total / 3
    print(f"Average: {average}")

----

Example 5: Input validation (Python)
------------------------------------------

| The ``while`` loop keeps asking until the input is in range. Each input value is used in turn.

.. code-block:: rst

    .. tracetable::
        :title: Getting a valid score
        :inputs: 12, -3, 7

        score = int(input("Score (0-10): "))
        while score < 0 or score > 10:
            print("Out of range")
            score = int(input("Score (0-10): "))
        print("Saved", score)

.. tracetable::
    :title: Getting a valid score
    :inputs: 12, -3, 7

    score = int(input("Score (0-10): "))
    while score < 0 or score > 10:
        print("Out of range")
        score = int(input("Score (0-10): "))
    print("Saved", score)

----

Example 6: Exam style (line numbers blank, extra rows)
-----------------------------------------------------------

| ``:lines: blank`` asks for the line numbers too, ``:extra-rows: 3`` hides how many rows are needed and ``:no-reveal:`` leaves out the answers, as in a test.

.. code-block:: rst

    .. tracetable::
        :title: Halving
        :lines: blank
        :extra-rows: 3
        :no-reveal:

        x ← 20
        steps ← 0
        REPEAT
            x ← x DIV 2
            steps ← steps + 1
        UNTIL x < 3
        DISPLAY steps

.. tracetable::
    :title: Halving
    :lines: blank
    :extra-rows: 3
    :no-reveal:

    x ← 20
    steps ← 0
    REPEAT
        x ← x DIV 2
        steps ← steps + 1
    UNTIL x < 3
    DISPLAY steps

----

Example 7: Every value on every row
------------------------------------------

| ``:fill: all`` asks for each variable's value on every row, as some textbooks and exams do. ``:hide: line`` leaves out the line column.

.. code-block:: rst

    .. tracetable::
        :title: Swapping
        :fill: all
        :hide: line

        a ← 3
        b ← 8
        temp ← a
        a ← b
        b ← temp

.. tracetable::
    :title: Swapping
    :fill: all
    :hide: line

    a ← 3
    b ← 8
    temp ← a
    a ← b
    b ← temp

----

Example 8: Finding the largest in a list
------------------------------------------

| ``:variables:`` chooses the columns: here the list itself is left out.

.. code-block:: rst

    .. tracetable::
        :title: Largest value
        :variables: largest, n
        :mode: demo

        nums ← [4, 9, 2, 11]
        largest ← nums[0]
        FOR EACH n IN nums
            IF n > largest THEN
                largest ← n
            ENDIF
        ENDFOR
        PRINT largest

.. tracetable::
    :title: Largest value
    :variables: largest, n
    :mode: demo

    nums ← [4, 9, 2, 11]
    largest ← nums[0]
    FOR EACH n IN nums
        IF n > largest THEN
            largest ← n
        ENDIF
    ENDFOR
    PRINT largest
