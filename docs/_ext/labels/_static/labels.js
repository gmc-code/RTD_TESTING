/* labels - drag the labels onto a diagram (or tap a label, then tap a box).
   Everything is kept inside this function so nothing clashes with other
   scripts on the page; the four button actions are also put on window for
   pages built before the buttons were wired up here. */
(function () {
"use strict";


function initLabelDiagrams() {
    const containers = document.querySelectorAll('.label-activity-container');

    containers.forEach(container => {
        const draggables = container.querySelectorAll('.label-draggable');
        const dropzones = container.querySelectorAll('.label-dropzone');
        const bank = container.querySelector('.label-wordbank-tray');

        let activeSelection = null;

        function clearSelection() {
            if (activeSelection) {
                activeSelection.classList.remove('selected');
                activeSelection = null;
            }
        }

        function clearRevealedState() {
            container.dataset.answersRevealed = "false";
        }

        function placeInZone(targetZone, item) {
            clearRevealedState();
            if (targetZone.querySelector('.label-draggable')) {
                const oldItem = targetZone.querySelector('.label-draggable');
                restoreOriginalText(oldItem);
                bank.appendChild(oldItem);
            }

            // Format item with prefix badge if needed
            restoreOriginalText(item);
            targetZone.appendChild(item);
            targetZone.classList.remove('correct', 'incorrect');
            clearSelection();
        }

        function returnToBank(item) {
            clearRevealedState();
            // Note the box the label is leaving before moving it, so that
            // box's correct/incorrect colour can be cleared.
            const oldZone = item.parentElement;
            if (oldZone && oldZone.classList.contains('label-dropzone')) {
                oldZone.classList.remove('correct', 'incorrect');
            }
            restoreOriginalText(item);
            bank.appendChild(item);
            clearSelection();
        }

        function restoreOriginalText(item) {
            if (item.dataset.word) {
                item.textContent = item.dataset.word;
            }
        }

        draggables.forEach(draggable => {
            draggable.addEventListener('dragstart', (e) => {
                clearSelection();
                draggable.classList.add('dragging');
                e.dataTransfer.setData('text/plain', draggable.id);
            });

            draggable.addEventListener('dragend', () => {
                draggable.classList.remove('dragging');
            });

            draggable.addEventListener('click', (e) => {
                e.stopPropagation();
                if (activeSelection === draggable) {
                    clearSelection();
                    return;
                }
                clearSelection();
                activeSelection = draggable;
                draggable.classList.add('selected');
            });
        });

        dropzones.forEach(zone => {
            zone.addEventListener('dragover', (e) => {
                e.preventDefault();
                zone.classList.add('hovered');
            });

            zone.addEventListener('dragleave', () => {
                zone.classList.remove('hovered');
            });

            zone.addEventListener('drop', (e) => {
                e.preventDefault();
                zone.classList.remove('hovered');
                const dragId = e.dataTransfer.getData('text/plain');
                const draggable = document.getElementById(dragId);

                // Only accept labels from this diagram, not from another
                // diagram on the same page.
                if (draggable && container.contains(draggable)) {
                    placeInZone(zone, draggable);
                }
            });

            zone.addEventListener('click', (e) => {
                if (activeSelection) {
                    e.stopPropagation();
                    placeInZone(zone, activeSelection);
                }
            });

            zone.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                const child = zone.querySelector('.label-draggable');
                if (child) {
                    returnToBank(child);
                }
            });
        });

        if (bank) {
            bank.addEventListener('dragover', (e) => e.preventDefault());
            bank.addEventListener('drop', (e) => {
                e.preventDefault();
                const dragId = e.dataTransfer.getData('text/plain');
                const draggable = document.getElementById(dragId);
                if (draggable && container.contains(draggable)) {
                    returnToBank(draggable);
                }
            });

            bank.addEventListener('click', () => {
                if (activeSelection) {
                    returnToBank(activeSelection);
                }
            });
        }

        container.addEventListener('click', () => {
            clearSelection();
        });
    });
}

// Toggle A, B, C Reference Mode for Student Book Writing
function toggleReferenceMode(btn) {
    const container = btn.closest('.label-activity-container');
    const isRef = container.classList.toggle('reference-mode-active');

    btn.classList.toggle('active', isRef);
    btn.textContent = isRef ? 'Hide A,B,C' : 'A,B,C Mode';
}

function scoreLabels(btn) {
    const container = btn.closest('.label-activity-container');
    const scoreDisplay = container.querySelector('.label-score-display');

    if (container.dataset.answersRevealed === "true") {
        if (scoreDisplay) {
            scoreDisplay.textContent = 'Reset to score!';
            scoreDisplay.classList.remove('high', 'medium', 'low');
            scoreDisplay.classList.add('medium');
        }
        return;
    }

    const dropzones = container.querySelectorAll('.label-dropzone');
    let correctCount = 0;
    const total = dropzones.length;

    dropzones.forEach(zone => {
        zone.classList.remove('correct', 'incorrect');
        const correctText = zone.getAttribute('data-correct');
        const child = zone.querySelector('.label-draggable');

        if (child && child.getAttribute('data-word') === correctText) {
            correctCount++;
            zone.classList.add('correct');
        } else {
            zone.classList.add('incorrect');
        }
    });

    if (scoreDisplay) {
        const percentage = total > 0 ? (correctCount / total) * 100 : 0;
        const roundedPct = Math.round(percentage);

        // Remove previous tier badges
        scoreDisplay.classList.remove('high', 'medium', 'low');

        // Apply score tier variant matching cloze activity styles
        if (percentage >= 80) {
            scoreDisplay.classList.add('high');
        } else if (percentage >= 50) {
            scoreDisplay.classList.add('medium');
        } else {
            scoreDisplay.classList.add('low');
        }

        scoreDisplay.textContent = `Score: ${correctCount} / ${total} (${roundedPct}%)`;
    }
}

// Teacher Answers Button - Shows Answers prefixed with Letter Badges (A. eyepiece lens)
// Teacher Answers Button - Only prefixes labels if Ref Mode is active
function showAnswers(btn) {
    const container = btn.closest('.label-activity-container');
    const dropzones = container.querySelectorAll('.label-dropzone');
    const draggables = container.querySelectorAll('.label-draggable');

    // Check if the teacher reference mode is currently active
    const isRefMode = container.classList.contains('reference-mode-active');

    container.dataset.answersRevealed = "true";

    dropzones.forEach(zone => {
        zone.classList.remove('incorrect');
        const correctText = zone.getAttribute('data-correct');
        const prefix = zone.getAttribute('data-prefix');
        const match = Array.from(draggables).find(d => d.getAttribute('data-word') === correctText);

        if (match) {
            // Only prepend the letter prefix if Ref Mode is active
            if (isRefMode && prefix) {
                match.textContent = `${prefix} ${correctText}`;
            } else {
                match.textContent = correctText;
            }

            zone.appendChild(match);
            zone.classList.add('correct');
        }
    });

    const scoreDisplay = container.querySelector('.label-score-display');
    if (scoreDisplay) {
        scoreDisplay.textContent = 'Answers Revealed';
        scoreDisplay.classList.remove('high', 'medium', 'low');
        scoreDisplay.classList.add('high');
    }
}

function resetLabels(btn) {
    const container = btn.closest('.label-activity-container');
    const bank = container.querySelector('.label-wordbank-tray');
    const draggables = container.querySelectorAll('.label-draggable');
    const dropzones = container.querySelectorAll('.label-dropzone');

    container.dataset.answersRevealed = "false";
    container.classList.remove('reference-mode-active');

    const refBtn = container.querySelector('.label-btn-reference');
    if (refBtn) {
        refBtn.classList.remove('active');
        refBtn.textContent = 'A,B,C Mode';
    }

    draggables.forEach(d => {
        d.classList.remove('selected');
        d.textContent = d.getAttribute('data-word'); // Restore original text
        bank.appendChild(d);
    });

    dropzones.forEach(zone => zone.classList.remove('correct', 'incorrect', 'hovered'));

    const scoreDisplay = container.querySelector('.label-score-display');
    if (scoreDisplay) {
        scoreDisplay.textContent = '';
        scoreDisplay.classList.remove('high', 'medium', 'low');
    }
}

// the buttons under each diagram
const BUTTON_ACTIONS = {
    "label-btn-check": scoreLabels,
    "label-btn-reference": toggleReferenceMode,
    "label-btn-answers": showAnswers,
    "label-btn-reset": resetLabels,
};

function wireButtons() {
    document.querySelectorAll('.label-activity-container .label-controls button').forEach(btn => {
        if (btn.dataset.labelsWired) return;
        btn.dataset.labelsWired = "true";
        const name = Object.keys(BUTTON_ACTIONS).find(c => btn.classList.contains(c));
        if (!name) return;
        btn.removeAttribute('onclick');   // older pages call the functions from onclick
        btn.addEventListener('click', () => BUTTON_ACTIONS[name](btn));
    });
}

// Fit the diagram to narrow screens: the diagram keeps its own size in pixels
// (the boxes are placed in pixels), so on a screen narrower than the diagram it
// is scaled down as a whole, boxes and labels included.
function fitDiagrams() {
    document.querySelectorAll('.label-diagram-canvas').forEach(canvas => {
        let fit = canvas.parentElement;
        if (!fit.classList.contains('label-fit')) {
            fit = document.createElement('div');
            fit.className = 'label-fit';
            canvas.parentElement.insertBefore(fit, canvas);
            fit.appendChild(canvas);
        }
        const width = canvas.offsetWidth, height = canvas.offsetHeight;
        const room = fit.parentElement.clientWidth;
        const scale = width && room && room < width ? room / width : 1;
        canvas.style.transform = scale < 1 ? 'scale(' + scale + ')' : '';
        canvas.style.transformOrigin = 'top left';
        fit.style.height = scale < 1 ? Math.ceil(height * scale) + 'px' : '';
        fit.style.width = scale < 1 ? Math.floor(width * scale) + 'px' : '';
        fit.dataset.scale = scale;
    });
}

function start() {
    initLabelDiagrams();
    wireButtons();
    fitDiagrams();
    let timer = null;
    const refit = () => { clearTimeout(timer); timer = setTimeout(fitDiagrams, 80); };
    window.addEventListener('resize', refit);
    document.addEventListener('fullscreenchange', refit);
    if (window.ResizeObserver) {
        const watch = new ResizeObserver(refit);
        document.querySelectorAll('.label-activity-container').forEach(c => watch.observe(c));
    }
}

window.scoreLabels = scoreLabels;
window.toggleReferenceMode = toggleReferenceMode;
window.showAnswers = showAnswers;
window.resetLabels = resetLabels;

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
})();

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each labels activity (not to blocks inside a
   group, which gets its own button). In full screen the activity fills the
   screen and the A− / A+ buttons make everything bigger for the board. */
(function () {
  "use strict";
  const PREFIX = "labels";
  const SKIP_INSIDE = "";
  const SELECTOR = ".label-activity-container";
  const ZOOM_STEP = 0.15, ZOOM_MIN = 0.8, ZOOM_MAX = 2.5, ZOOM_START = 1.15;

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
  const PREFIX = "labels";
  const SELECTOR = ".label-activity-container";
  const HAS = "";          // the block must contain this ("" = no test)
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
