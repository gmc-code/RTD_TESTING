document.addEventListener("DOMContentLoaded", () => {
  const containers = document.querySelectorAll(".ordering-container");

  containers.forEach(container => {
    const block = container.closest(".ordering-block");
    const completedCodeBlock = block.querySelector(".ordering-completed-code");

    const btnScore = block.querySelector(".ordering-btn-score");
    const btnContinue = block.querySelector(".ordering-btn-continue");
    const btnSolution = block.querySelector(".ordering-btn-solution");
    const btnReset = block.querySelector(".ordering-btn-reset");
    const feedbackBadge = block.querySelector(".ordering-feedback-badge");
    const initialHTML = container.innerHTML;

    const noReorder = container.dataset.noReorder === "true";

    const isFixed = line => line.classList.contains("ordering-fixed");
    const correctIdxOf = line => parseInt(line.dataset.correctIdx, 10);

    // Places the movable lines (in the order given) around the fixed lines,
    // which always stay in their correct slots. Only touches the DOM if the
    // resulting order differs from what is already displayed.
    function applyLayout(movableOrder) {
      const current = Array.from(container.querySelectorAll(".ordering-line"));
      const slots = new Array(current.length).fill(null);

      current.filter(isFixed).forEach(line => {
        const idx = correctIdxOf(line);
        if (idx >= 0 && idx < slots.length && !slots[idx]) slots[idx] = line;
      });

      let next = 0;
      for (let i = 0; i < slots.length; i++) {
        if (!slots[i]) slots[i] = movableOrder[next++];
      }

      const changed = slots.some((line, i) => line !== current[i]);
      if (changed) slots.forEach(line => container.appendChild(line));
    }

    // Helper to dynamically shuffle the movable lines and ensure the result
    // is not identical to the correct order (fixed lines stay where they are)
    function shuffleLines() {
      if (noReorder) return;

      const lines = Array.from(container.querySelectorAll(".ordering-line"))
        .filter(line => !isFixed(line));
      if (lines.length <= 1) return;

      let isIdentical = true;
      let attempts = 0;

      while (isIdentical && attempts < 50) {
        // Perform Fisher-Yates Shuffle
        for (let i = lines.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const temp = lines[i];
          lines[i] = lines[j];
          lines[j] = temp;
        }

        // Movable lines are in the correct order when their correct_idx ascends
        isIdentical = lines.every((line, index) => {
          return index === 0 || correctIdxOf(lines[index - 1]) < correctIdxOf(line);
        });

        attempts++;
      }

      applyLayout(lines);
    }

    // Helper to clear evaluation styles and feedback
    function clearFeedback() {
      feedbackBadge.style.display = "none";
      feedbackBadge.textContent = "";
      if (btnContinue) btnContinue.style.display = "none";
      const lines = container.querySelectorAll(".ordering-line");
      lines.forEach(line => {
        line.classList.remove("correct-line", "incorrect-line");
      });

      // Ensure completed code block is hidden during active user attempts
      if (completedCodeBlock) {
        completedCodeBlock.style.display = "none";
      }
    }

    // Initializes dragging mechanics and click-to-indent listeners on the lines
    function initPuzzleEvents() {
      const lines = container.querySelectorAll(".ordering-line");

      lines.forEach(line => {
        // Fixed lines cannot be dragged or re-indented
        if (isFixed(line)) return;

        // Drag Handling Events
        line.addEventListener("dragstart", (e) => {
          if (line.classList.contains("disabled")) return;
          clearFeedback();
          line.classList.add("dragging");
          e.dataTransfer.effectAllowed = "move";
        });

        line.addEventListener("dragend", () => {
          line.classList.remove("dragging");
        });

        // Indentation Control Events
        const btnIncrease = line.querySelector(".indent-btn.increase");
        const btnDecrease = line.querySelector(".indent-btn.decrease");

        if (btnIncrease) {
          btnIncrease.addEventListener("click", () => {
            if (line.classList.contains("disabled")) return;
            clearFeedback();
            let currentIndent = parseInt(line.dataset.currentIndent || "0", 10);
            currentIndent++;
            line.dataset.currentIndent = currentIndent;
            line.style.setProperty("--indent-level", currentIndent);
          });
        }

        if (btnDecrease) {
          btnDecrease.addEventListener("click", () => {
            if (line.classList.contains("disabled")) return;
            clearFeedback();
            let currentIndent = parseInt(line.dataset.currentIndent || "0", 10);
            if (currentIndent > 0) {
              currentIndent--;
              line.dataset.currentIndent = currentIndent;
              line.style.setProperty("--indent-level", currentIndent);
            }
          });
        }
      });
    }

    // Drag Sorting Over Container Area (registered once; survives Reset).
    // The dragged line is slotted among the other movable lines, then the
    // fixed lines are kept pinned to their own positions.
    container.addEventListener("dragover", (e) => {
      e.preventDefault();
      const draggingItem = container.querySelector(".dragging");
      if (!draggingItem) return;

      const movable = Array.from(
        container.querySelectorAll(".ordering-line:not(.dragging)")
      ).filter(line => !isFixed(line));

      const nextIndex = movable.findIndex(sibling => {
        const box = sibling.getBoundingClientRect();
        return e.clientY <= box.top + box.height / 2;
      });

      if (nextIndex === -1) {
        movable.push(draggingItem);
      } else {
        movable.splice(nextIndex, 0, draggingItem);
      }

      applyLayout(movable);
    });

    // 1. Scoring Engine Mechanics
    if (btnScore) {
      btnScore.addEventListener("click", () => {
        // Disable Check button immediately upon score calculation
        btnScore.disabled = true;

        const currentLines = Array.from(container.querySelectorAll(".ordering-line"));
        let totalLines = 0;
        let correctCount = 0;

        currentLines.forEach((line, index) => {
          // Fixed lines are given, so they are not marked or scored
          if (isFixed(line)) return;
          totalLines++;

          const correctIdx = parseInt(line.dataset.correctIdx, 10);
          const correctIndent = parseInt(line.dataset.correctIndent, 10);
          const currentIndent = parseInt(line.dataset.currentIndent, 10);

          line.classList.remove("correct-line", "incorrect-line");
          if (correctIdx === index && correctIndent === currentIndent) {
            line.classList.add("correct-line");
            correctCount++;
          } else {
            line.classList.add("incorrect-line");
          }
        });

        const finalPercentage = totalLines === 0
          ? 100
          : Math.round((correctCount / totalLines) * 100);
        feedbackBadge.style.display = "inline-flex";
        feedbackBadge.className = "ordering-feedback-badge";

        if (finalPercentage === 100) {
          feedbackBadge.textContent = `✓ Perfect! ${correctCount}/${totalLines} (${finalPercentage}%)`;
          feedbackBadge.classList.add("high");
          if (btnContinue) btnContinue.style.display = "none";

          // Show completed code block ONLY when student gets 100% on their own
          if (completedCodeBlock) {
            completedCodeBlock.style.display = "block";
          }
        } else {
          if (btnContinue) btnContinue.style.display = "inline-flex";

          if (completedCodeBlock) {
            completedCodeBlock.style.display = "none";
          }

          if (finalPercentage >= 50) {
            feedbackBadge.textContent = `⚠ Getting Close! ${correctCount}/${totalLines} (${finalPercentage}%)`;
            feedbackBadge.classList.add("medium");
          } else {
            feedbackBadge.textContent = `✕ Keep Trying! ${correctCount}/${totalLines} (${finalPercentage}%)`;
            feedbackBadge.classList.add("low");
          }
        }
      });
    }

    // 2. Continue Engine Mechanics
    if (btnContinue) {
      btnContinue.addEventListener("click", () => {
        clearFeedback();
        if (btnScore) btnScore.disabled = false;
        if (btnSolution) btnSolution.disabled = false; // Re-enable solution button on Continue
      });
    }

    // 3. Solution Engine Mechanics
    if (btnSolution) {
      btnSolution.addEventListener("click", () => {
        const currentLines = Array.from(container.querySelectorAll(".ordering-line"));

        currentLines.sort((a, b) => {
          return parseInt(a.dataset.correctIdx, 10) - parseInt(b.dataset.correctIdx, 10);
        });

        currentLines.forEach(line => {
          container.appendChild(line);

          const targetIndent = line.dataset.correctIndent;
          line.dataset.currentIndent = targetIndent;
          line.style.setProperty("--indent-level", targetIndent);

          line.classList.add("disabled");
          line.classList.remove("incorrect-line");
          // Fixed lines keep their own colour rather than turning green
          if (!isFixed(line)) line.classList.add("correct-line");
          line.setAttribute("draggable", "false");
        });

        // Disable Check and Solution buttons after displaying solution
        if (btnScore) btnScore.disabled = true;
        btnSolution.disabled = true;

        if (btnContinue) btnContinue.style.display = "none";

        feedbackBadge.style.display = "inline-flex";
        feedbackBadge.textContent = "ℹ Solution Displayed";
        feedbackBadge.className = "ordering-feedback-badge medium";

        if (completedCodeBlock) {
          completedCodeBlock.style.display = "none";
        }
      });
    }

    // 4. Reset Engine Mechanics
    if (btnReset) {
      btnReset.addEventListener("click", () => {
        container.innerHTML = initialHTML;
        feedbackBadge.style.display = "none";
        feedbackBadge.textContent = "";
        if (btnContinue) btnContinue.style.display = "none";

        // Re-enable Check and Solution buttons on Reset
        if (btnScore) btnScore.disabled = false;
        if (btnSolution) btnSolution.disabled = false;

        if (completedCodeBlock) {
          completedCodeBlock.style.display = "none";
        }

        shuffleLines();
        initPuzzleEvents();
      });
    }

    shuffleLines();
    initPuzzleEvents();
  });
});

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each ordering activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "ordering";
  const SKIP_INSIDE = "";
  const SELECTOR = ".ordering-container:not(.sentence-inline-container)";
  const ZOOM_STEP = 0.15, ZOOM_MIN = 0.8, ZOOM_MAX = 2.5, ZOOM_START = 1.25;

  const ICON_EXPAND = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 6V1.5H6M10 1.5h4.5V6M14.5 10v4.5H10M6 14.5H1.5V10"/></svg>';
  const ICON_SHRINK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 1.5V6H1.5M14.5 6H10V1.5M10 14.5V10h4.5M1.5 10H6v4.5"/></svg>';

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function button(className, html, title) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = PREFIX + "-fs-btn " + className;
    b.innerHTML = html;
    if (title) b.title = title;
    return b;
  }

  function addFullscreen(block) {
    if (block.dataset.fsReady) return;
    if (SKIP_INSIDE && block.parentElement && block.parentElement.closest(SKIP_INSIDE)) return;
    block.dataset.fsReady = "true";

    const state = { on: false, pseudo: false, zoom: ZOOM_START };

    const toolbar = document.createElement("div");
    toolbar.className = PREFIX + "-fs-toolbar";
    const btnSmaller = button(PREFIX + "-fs-zoom", "A−", "Smaller");
    const btnBigger = button(PREFIX + "-fs-zoom", "A+", "Bigger");
    const btnFull = button(PREFIX + "-fs-toggle", "");
    toolbar.append(btnSmaller, btnBigger, btnFull);
    block.prepend(toolbar);
    // some activities rebuild their contents (e.g. Reset): keep the toolbar first
    new MutationObserver(() => {
      if (block.firstElementChild !== toolbar) block.prepend(toolbar);
    }).observe(block, { childList: true });

    function applyZoom() {
      block.style.setProperty("--" + PREFIX + "-fs-zoom", state.zoom);
      btnSmaller.disabled = state.zoom <= ZOOM_MIN + 1e-9;
      btnBigger.disabled = state.zoom >= ZOOM_MAX - 1e-9;
    }

    function setOn(on) {
      state.on = on;
      if (!on) state.pseudo = false;
      block.classList.toggle(PREFIX + "-is-fullscreen", on);
      block.classList.toggle(PREFIX + "-is-pseudo", on && state.pseudo);
      document.documentElement.classList.toggle("rtd-fs-lock",
        !!document.querySelector("[class*='-is-pseudo']"));
      btnFull.innerHTML = on ? ICON_SHRINK + "<span>Exit full screen</span>"
        : ICON_EXPAND + "<span>Full screen</span>";
      btnFull.setAttribute("aria-pressed", on ? "true" : "false");
      btnFull.title = on ? "Back to the normal page (Esc)" : "Fill the screen with this activity";
      if (on) block.scrollTop = 0;
      applyZoom();
    }

    function enterPseudo() {
      state.pseudo = true;
      setOn(true);
    }

    function enter() {
      const request = block.requestFullscreen || block.webkitRequestFullscreen;
      if (!request) { enterPseudo(); return; }
      try {
        const result = request.call(block);
        if (result && result.catch) result.catch(enterPseudo);
      } catch (error) {
        enterPseudo();
      }
    }

    function exit() {
      if (fullscreenElement() === block) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      } else if (state.pseudo) {
        setOn(false);
      }
    }

    btnFull.addEventListener("click", () => (state.on ? exit() : enter()));
    btnSmaller.addEventListener("click", () => {
      state.zoom = Math.max(ZOOM_MIN, Math.round((state.zoom - ZOOM_STEP) * 100) / 100);
      applyZoom();
    });
    btnBigger.addEventListener("click", () => {
      state.zoom = Math.min(ZOOM_MAX, Math.round((state.zoom + ZOOM_STEP) * 100) / 100);
      applyZoom();
    });

    function onChange() {
      if (state.pseudo) return;
      const on = fullscreenElement() === block;
      if (on !== state.on) setOn(on);
    }
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && state.pseudo) exit();
    });

    // "Back to top" etc. scroll the page to the block; in full screen the
    // block itself is what scrolls, so go to its top instead.
    const nativeScrollIntoView = block.scrollIntoView;
    block.scrollIntoView = function (options) {
      if (state.on) block.scrollTo({ top: 0, behavior: "smooth" });
      else nativeScrollIntoView.call(block, options);
    };

    setOn(false);
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(addFullscreen);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

;/* ---------- Tap, keyboard and touch moving ----------
   The lines can be dragged with a mouse (above). This adds three more ways,
   so the activity also works on tablets, phones and from the keyboard:
     tap        tap a line, then tap the line whose place it should take
     keyboard   Tab to a line; the arrow keys move it, Enter or Space picks it
     touch drag drag with a finger or pen (from the ☰ handle on code lines)
   Each move is made by sending the activity's own drag events, so the
   checking, fixed lines and feedback all behave exactly as for a mouse drag. */
(function () {
  "use strict";
  const SELECTOR = ".ordering-container:not(.sentence-inline-container)";
  const FLOW = false;               // true: words in rows; false: lines in a column
  const HANDLE = ".ordering-handle";         // where a finger drag may start ("" = anywhere on the line)
  const HINT = "Drag the lines into order, or tap a line and then tap the line whose place it should take.";

  function movable(line) {
    return line && line.getAttribute("draggable") === "true" && !line.classList.contains("disabled");
  }

  function drag(container, line, x, y) {
    let data = null;
    try { data = new DataTransfer(); } catch (error) { data = null; }
    line.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
    line.classList.add("dragging");
    container.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: data }));
    line.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: data }));
    line.classList.remove("dragging");
  }

  // put `line` where `target` is now
  function moveOnto(container, line, target) {
    if (!target || target === line) return;
    const lines = Array.from(container.querySelectorAll(".ordering-line"));
    const forward = lines.indexOf(line) < lines.indexOf(target);
    const box = target.getBoundingClientRect();
    let x, y;
    if (FLOW) {
      y = box.top + box.height / 2;
      x = forward ? box.right - 1 : box.left + 1;
    } else {
      x = box.left + box.width / 2;
      y = forward ? box.bottom - 1 : box.top + 1;
    }
    drag(container, line, x, y);
  }

  function initContainer(container) {
    if (container.dataset.tapReady) return;
    container.dataset.tapReady = "true";
    let picked = null, dragged = false;

    if (HINT && container.parentElement && container.dataset.noReorder !== "true") {
      const hint = document.createElement("div");
      hint.className = "ordering-tap-hint";
      hint.textContent = HINT;
      container.parentElement.insertBefore(hint, container);
    }

    function prepare() {
      container.querySelectorAll(".ordering-line").forEach(line => {
        if (movable(line)) {
          line.tabIndex = 0;
          line.setAttribute("aria-roledescription", "movable line");
        } else {
          line.removeAttribute("tabindex");
        }
      });
      if (picked && !container.contains(picked)) picked = null;
    }
    prepare();
    new MutationObserver(prepare).observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "draggable"] });

    function pick(line) {
      if (picked) picked.classList.remove("ordering-picked");
      picked = line;
      if (line) line.classList.add("ordering-picked");
    }

    container.addEventListener("click", event => {
      if (dragged) { dragged = false; return; }
      if (event.target.closest("button, a, input, select, textarea")) return;
      const line = event.target.closest(".ordering-line");
      if (!line || !container.contains(line)) return;
      if (!picked) {
        if (movable(line)) pick(line);
      } else if (line === picked) {
        pick(null);
      } else if (movable(picked)) {
        const moving = picked;
        pick(null);
        moveOnto(container, moving, line);
        moving.focus({ preventScroll: true });
      } else {
        pick(null);
      }
      event.stopPropagation();
    });

    container.addEventListener("keydown", event => {
      const line = event.target.closest && event.target.closest(".ordering-line");
      if (!line || !movable(line)) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        line.click();
        return;
      }
      const back = FLOW ? ["ArrowLeft", "ArrowUp"] : ["ArrowUp"];
      const ahead = FLOW ? ["ArrowRight", "ArrowDown"] : ["ArrowDown"];
      if (!back.includes(event.key) && !ahead.includes(event.key)) return;
      event.preventDefault();
      const others = Array.from(container.querySelectorAll(".ordering-line")).filter(l => l === line || movable(l));
      const i = others.indexOf(line);
      const target = back.includes(event.key) ? others[i - 1] : others[i + 1];
      if (target) {
        pick(null);
        moveOnto(container, line, target);
        line.focus({ preventScroll: true });
      }
    });

    // finger and pen dragging (a mouse uses the browser's own dragging)
    let touch = null;
    container.addEventListener("pointerdown", event => {
      if (event.pointerType === "mouse" || event.button > 0) return;
      const line = event.target.closest(".ordering-line");
      if (!movable(line)) return;
      if (HANDLE && !event.target.closest(HANDLE)) return;
      touch = { line: line, id: event.pointerId, x: event.clientX, y: event.clientY, on: false, data: null };
    });
    container.addEventListener("pointermove", event => {
      if (!touch || event.pointerId !== touch.id) return;
      if (!touch.on) {
        if (Math.hypot(event.clientX - touch.x, event.clientY - touch.y) < 8) return;
        touch.on = true;
        pick(null);
        try { touch.data = new DataTransfer(); } catch (error) { touch.data = null; }
        touch.line.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: touch.data }));
        touch.line.classList.add("dragging");
        try { container.setPointerCapture(event.pointerId); } catch (error) { /* not needed */ }
      }
      event.preventDefault();
      container.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true,
        clientX: event.clientX, clientY: event.clientY, dataTransfer: touch.data }));
    });
    function endTouch(event) {
      if (!touch || event.pointerId !== touch.id) return;
      if (touch.on) {
        touch.line.dispatchEvent(new DragEvent("dragend", { bubbles: true, dataTransfer: touch.data }));
        touch.line.classList.remove("dragging");
        dragged = true;
        setTimeout(() => { dragged = false; }, 400);
      }
      touch = null;
    }
    container.addEventListener("pointerup", endTouch);
    container.addEventListener("pointercancel", endTouch);

    // tapping outside the lines drops the picked line
    document.addEventListener("click", event => {
      if (picked && !container.contains(event.target)) pick(null);
    });
  }

  function init() {
    document.querySelectorAll(SELECTOR).forEach(initContainer);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

;/* ---------- Print button and activitygroup completion ----------
   Print: a "Print" button under each activity prints just that activity (it
   is moved into a temporary host at the top of <body>, everything else is
   hidden by CSS, and it is moved back after printing). Not added inside an
   activitygroup, which prints the activity and its questions together.
   activitygroup: when this activity is the first part of an activitygroup,
   the group can keep its questions locked until the activity is finished.
   After Check, full marks send "activitygroup:complete" with how = "check";
   showing the answers sends how = "answer". */
(function () {
  "use strict";
  const PREFIX = "ordering";
  const SELECTOR = ".ordering-block";
  const HAS = ".ordering-container:not(.sentence-inline-container)";          // the block must contain this ("" = no test)
  const HAS_NOT = "";   // and must not contain this

  const CHECK = /btn-(score|check)\b/;
  const ANSWER = /btn-(solution|answers?)\b/;

  function blocks() {
    return Array.from(document.querySelectorAll(SELECTOR)).filter(b =>
      (!HAS || b.querySelector(HAS)) && (!HAS_NOT || !b.querySelector(HAS_NOT)));
  }

  // full marks? read the score message(s) the activity shows after Check
  function fullMarks(block) {
    const outs = Array.from(block.querySelectorAll(
      "[class*='output'], [class*='badge'], [class*='score-display']"))
      .filter(e => e.tagName !== "BUTTON" && e.offsetParent !== null && e.textContent.trim());
    if (!outs.length) return false;
    return outs.every(e => {
      const t = e.textContent.replace(/\s+/g, " ").trim();
      let m;
      if ((m = t.match(/Score:\s*(\d+)\s*\/\s*(\d+)/))) return m[1] === m[2] && +m[2] > 0;
      if ((m = t.match(/Found:\s*(\d+)\s*\/\s*(\d+)\s*\(Extra\/Wrong:\s*(\d+)\)/))) return m[1] === m[2] && m[3] === "0";
      if (/Perfect!/.test(t) || /^All \d+ correct/.test(t) || /^✓?\s*Correct!$/.test(t)) return true;
      return false;
    });
  }

  function announce(block, how) {
    block.dispatchEvent(new CustomEvent("activitygroup:complete",
      { bubbles: true, detail: { how: how, activity: PREFIX } }));
  }

  function startPrint(block) {
    if (document.body.classList.contains(PREFIX + "-printing")) return;
    const marker = document.createComment(PREFIX);
    block.parentNode.insertBefore(marker, block);
    const host = document.createElement("div");
    host.className = PREFIX + "-print-host";
    document.body.appendChild(host);
    host.appendChild(block);
    document.body.classList.add(PREFIX + "-printing");
    const done = () => {
      window.removeEventListener("afterprint", done);
      if (!marker.parentNode) return;
      marker.parentNode.insertBefore(block, marker);
      marker.remove();
      host.remove();
      document.body.classList.remove(PREFIX + "-printing");
    };
    window.addEventListener("afterprint", done);
    block._quizEndPrint = done;   // used by tests
  }

  function initBlock(block) {
    if (block.dataset.quizExtras) return;
    block.dataset.quizExtras = "true";
    block.setAttribute("data-activitygroup-events", "check answer");

    block.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || !block.contains(button)) return;
      const name = button.className || "";
      if (CHECK.test(name)) {
        setTimeout(() => { if (fullMarks(block)) announce(block, "check"); }, 60);
      } else if (ANSWER.test(name)) {
        setTimeout(() => announce(block, "answer"), 60);
      }
    });

    if (block.closest(".activitygroup-block")) return;
    const buttons = Array.from(block.querySelectorAll("button"))
      .filter(b => !/-fs-/.test(b.className) && !b.closest("[class*='fs-toolbar']"));
    const row = buttons.length ? buttons[buttons.length - 1].parentElement : block;
    const print = document.createElement("button");
    print.type = "button";
    print.className = "quiz-btn-print " + PREFIX + "-btn-print";
    print.textContent = "Print";
    print.title = "Print this activity on its own";
    const after = row.querySelector("[class*='output'], [class*='badge'], [class*='score-display']");
    if (after && after.parentElement === row) row.insertBefore(print, after);
    else row.appendChild(print);
    print.addEventListener("click", () => {
      startPrint(block);
      window.print();
    });
  }

  function init() {
    blocks().forEach(initBlock);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
