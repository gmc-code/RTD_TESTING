/* checklist - a tick list saved in localStorage ("checklist:<id>"). */
(function () {
  "use strict";

  function load(key) {
    try {
      return JSON.parse(window.localStorage.getItem(key) || "[]");
    } catch (e) {
      return [];
    }
  }

  function save(key, ticked) {
    try {
      window.localStorage.setItem(key, JSON.stringify(ticked));
    } catch (e) { /* storage blocked: ticks last until the page closes */ }
  }

  function initBlock(block) {
    if (block.dataset.clReady) return;
    block.dataset.clReady = "true";

    const key = "checklist:" + block.dataset.checklistId;
    const boxes = Array.from(block.querySelectorAll(".cl-box"));
    const count = block.querySelector(".cl-count");
    const fill = block.querySelector(".cl-bar-fill");
    const message = block.querySelector(".cl-message");
    let wasDone = false;

    const ticked = new Set(load(key).map(String));
    for (const box of boxes) box.checked = ticked.has(box.dataset.index);

    function update(fromClick) {
      const n = boxes.filter(b => b.checked).length;
      const total = boxes.length;
      count.textContent = n + " of " + total;
      fill.style.width = total ? (100 * n / total) + "%" : "0";
      const done = total > 0 && n === total;
      block.classList.toggle("cl-all-done", done);
      for (const box of boxes) {
        box.closest(".cl-item").classList.toggle("cl-ticked", box.checked);
      }
      message.textContent = done ? block.dataset.done : "";
      if (done && !wasDone && fromClick) {
        block.dispatchEvent(new CustomEvent("activitygroup:complete", {
          bubbles: true, detail: { how: "check" },
        }));
      }
      wasDone = done;
    }

    block.addEventListener("change", event => {
      if (!event.target.classList.contains("cl-box")) return;
      save(key, boxes.filter(b => b.checked).map(b => b.dataset.index));
      update(true);
    });

    block.querySelector(".cl-clear").addEventListener("click", () => {
      if (!window.confirm("Untick every item in this list?")) return;
      for (const box of boxes) box.checked = false;
      save(key, []);
      update(false);
    });

    block.querySelector(".cl-print").addEventListener("click", () => {
      document.body.classList.add("cl-printing");
      block.classList.add("cl-print-me");
      const done = () => {
        document.body.classList.remove("cl-printing");
        block.classList.remove("cl-print-me");
        window.removeEventListener("afterprint", done);
      };
      window.addEventListener("afterprint", done);
      window.print();
    });

    update(false);
    // A list that is already complete counts as complete for an activitygroup.
    if (wasDone) {
      setTimeout(() => block.dispatchEvent(new CustomEvent("activitygroup:complete", {
        bubbles: true, detail: { how: "check" },
      })), 50);
    }
  }

  function initAll() {
    document.querySelectorAll(".checklist-block").forEach(initBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
