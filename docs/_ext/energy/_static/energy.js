/* energy - interactive Year 8-10 energy diagrams & conservation simulations.
   Modes:
     sankey   Proportional Sankey diagrams (tasks: build, analyse, missing)
     chain    Multi-step energy transformation chains
     coaster  Animated roller-coaster conservation of energy simulator
*/
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const FONT = "Arial, Helvetica, sans-serif";

  function htmlEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function btn(text, cls) {
    const b = htmlEl("button", "eng-btn" + (cls ? " " + cls : ""), text);
    b.type = "button";
    return b;
  }

  function fmt(n) {
    return String(Math.round(n * 100) / 100);
  }

  function parseNum(s) {
    const clean = String(s || "").replace(",", ".").replace(/[^0-9.\-]/g, "");
    if (!clean || clean === "." || clean === "-") return NaN;
    return parseFloat(clean);
  }

  function decodeConfig(b64) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder("utf-8").decode(bytes));
  }

  // Tells an enclosing activitygroup that the activity is finished, so it can
  // unlock its questions. how = "check" (all correct) or "answer" (shown).
  function notifyGroup(root, how, correct) {
    root.dispatchEvent(new CustomEvent("activitygroup:complete",
      { bubbles: true, detail: { how: how, correct: !!correct, activity: "energy" } }));
  }

  function addFullscreen(root, bar) {
    const fsBtn = btn("⛶ Full screen", "eng-btn-ghost");
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement === root) {
        document.exitFullscreen().catch(() => {});
      } else if (root.requestFullscreen) {
        root.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === root;
      root.classList.toggle("eng-is-fullscreen", on);
      fsBtn.textContent = on ? "✕ Exit full screen" : "⛶ Full screen";
    });
    bar.appendChild(fsBtn);
  }

  /* =====================================================================
     MODE 1: SANKEY DIAGRAM (build / analyse / missing)
     ===================================================================== */

  function mountSankey(root, config) {
    const task = config.task || "build";
    const unit = config.unit || "J";
    const inp = config.input;
    const ansUseful = (config.useful || []).map(x => Object.assign({}, x));
    const ansWasted = (config.wasted || []).map(x => Object.assign({}, x));
    const totalAnsUseful = ansUseful.reduce((s, x) => s + x.value, 0);
    const totalAnsWasted = ansWasted.reduce((s, x) => s + x.value, 0);
    const ansEff = inp && inp.value > 0 ? Math.round((totalAnsUseful / inp.value) * 1000) / 10 : 0;

    let nextId = 1;
    let state = {
      flows: [],
      addKind: "useful",
      answered: false,
      wrongIds: [],
    };

    function initialFlows() {
      const out = [];
      if (task === "analyse") {
        ansUseful.forEach(x => out.push(Object.assign({ id: nextId++, kind: "useful", locked: true }, x)));
        ansWasted.forEach(x => out.push(Object.assign({ id: nextId++, kind: "wasted", locked: true }, x)));
      } else if (task === "missing") {
        ansUseful.forEach(x => {
          if (!x.missing) out.push(Object.assign({ id: nextId++, kind: "useful", locked: true }, x));
        });
        ansWasted.forEach(x => {
          if (!x.missing) out.push(Object.assign({ id: nextId++, kind: "wasted", locked: true }, x));
        });
      }
      return out;
    }

    function stepSize() {
      if (!inp) return 10;
      if (inp.value >= 1000) return 50;
      if (inp.value >= 400) return 20;
      if (inp.value >= 100) return 10;
      return 5;
    }

    // Header
    if (config.title) root.appendChild(htmlEl("div", "eng-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "eng-text", config.text));
    if (config.goal) root.appendChild(htmlEl("div", "eng-goal", "Goal: " + config.goal));

    // Palette (build / missing)
    const paletteWrap = htmlEl("div", "eng-palette");
    if (task !== "analyse") {
      const kindToggle = htmlEl("div", "eng-kind-toggle");
      const btnU = btn("→ Add as Useful", "eng-kind-btn eng-kind-active");
      const btnW = btn("↓ Add as Wasted", "eng-kind-btn");
      btnU.addEventListener("click", () => {
        state.addKind = "useful";
        btnU.classList.add("eng-kind-active");
        btnW.classList.remove("eng-kind-active");
      });
      btnW.addEventListener("click", () => {
        state.addKind = "wasted";
        btnW.classList.add("eng-kind-active");
        btnU.classList.remove("eng-kind-active");
      });
      kindToggle.append(btnU, btnW);
      paletteWrap.appendChild(kindToggle);

      const chips = htmlEl("div", "eng-chips");
      (config.palette || []).forEach(p => {
        const c = btn("", "eng-chip");
        const dot = htmlEl("span", "eng-dot");
        dot.style.background = p.colour;
        c.append(dot, document.createTextNode(p.label));
        c.addEventListener("click", () => {
          if (state.answered) return;
          const used = state.flows.reduce((s, f) => s + f.value, 0);
          const rem = inp ? Math.max(stepSize(), inp.value - used) : stepSize();
          state.flows.push({
            id: nextId++,
            kind: state.addKind,
            type: p.type,
            label: p.label,
            colour: p.colour,
            value: Math.min(rem, inp ? inp.value : rem),
            locked: false,
          });
          clearMarks();
          render();
        });
        chips.appendChild(c);
      });
      paletteWrap.appendChild(chips);
      root.appendChild(paletteWrap);
    }

    // SVG Stage
    const stageWrap = htmlEl("div", "eng-stage-wrap");
    const svg = svgEl("svg", { viewBox: "0 0 780 380", class: "eng-svg", role: "img", "font-family": FONT });
    stageWrap.appendChild(svg);
    root.appendChild(stageWrap);

    // Live conservation strip (hidden in analyse mode)
    const readout = htmlEl("div", "eng-readout");
    if (task !== "analyse") root.appendChild(readout);

    // Editable table (build / missing)
    const tableWrap = htmlEl("div", "eng-table-wrap");
    const table = htmlEl("table", "eng-table");
    const thead = htmlEl("thead");
    const hr = htmlEl("tr");
    ["Energy type", "Category", "Amount (" + unit + ")", ""].forEach(t => hr.appendChild(htmlEl("th", "", t)));
    thead.appendChild(hr);
    const tbody = htmlEl("tbody");
    table.append(thead, tbody);
    tableWrap.appendChild(table);
    if (task !== "analyse") root.appendChild(tableWrap);

    // Questions panel
    const qWrap = htmlEl("div", "eng-questions");
    let inpUsefulEl = null, inpWastedEl = null, inpEffEl = null;

    if (task === "analyse") {
      const q1 = htmlEl("label", "eng-q-item");
      q1.append(document.createTextNode("Total useful energy (" + unit + "): "));
      inpUsefulEl = htmlEl("input", "eng-input");
      inpUsefulEl.type = "number";
      inpUsefulEl.step = "any";
      q1.appendChild(inpUsefulEl);
      qWrap.appendChild(q1);

      const q2 = htmlEl("label", "eng-q-item");
      q2.append(document.createTextNode("Total wasted energy (" + unit + "): "));
      inpWastedEl = htmlEl("input", "eng-input");
      inpWastedEl.type = "number";
      inpWastedEl.step = "any";
      q2.appendChild(inpWastedEl);
      qWrap.appendChild(q2);
    }

    if (config.efficiency) {
      const q3 = htmlEl("label", "eng-q-item");
      q3.append(document.createTextNode("Efficiency (%): "));
      inpEffEl = htmlEl("input", "eng-input");
      inpEffEl.type = "number";
      inpEffEl.step = "0.1";
      q3.appendChild(inpEffEl);
      q3.append(document.createTextNode(" %"));
      qWrap.appendChild(q3);
    }
    if (qWrap.children.length) root.appendChild(qWrap);

    // Controls + Feedback
    const controls = htmlEl("div", "eng-controls");
    const btnCheck = btn("Check", "eng-btn-primary");
    const btnHint = btn("Hint");
    const btnShow = btn("Show answer");
    const btnReset = btn("Reset");
    controls.appendChild(btnCheck);
    if (config.hints) controls.appendChild(btnHint);
    if (!config.noSolution) controls.appendChild(btnShow);
    controls.appendChild(btnReset);
    addFullscreen(root, controls);
    root.appendChild(controls);

    const feedback = htmlEl("div", "eng-feedback");
    feedback.hidden = true;
    root.appendChild(feedback);

    function clearMarks() {
      state.wrongIds = [];
      root.classList.remove("eng-right", "eng-wrong", "eng-answered");
      feedback.hidden = true;
      [inpUsefulEl, inpWastedEl, inpEffEl].forEach(el => {
        if (el) el.classList.remove("eng-in-right", "eng-in-wrong");
      });
    }

    function drawSankey() {
      svg.textContent = "";
      svgEl("rect", { x: 0, y: 0, width: 780, height: 380, fill: "#ffffff" }, svg);
      if (!inp) return;

      const useful = state.flows.filter(f => f.kind === "useful" && f.value > 0);
      const wasted = state.flows.filter(f => f.kind === "wasted" && f.value > 0);
      const sumU = useful.reduce((s, f) => s + f.value, 0);
      const sumW = wasted.reduce((s, f) => s + f.value, 0);
      const sumOut = sumU + sumW;
      const scaleVal = Math.max(inp.value, sumOut, 1);

      const H_MAX = 148;
      const inH = (inp.value / scaleVal) * H_MAX;
      const topY = 58;
      const xIn0 = 40;
      const xSplit = 270;
      const xOutEnd = 560;

      // Subtle legend headers
      svgEl("text", { x: xIn0, y: 30, "font-size": 13, "font-weight": 700, fill: "#64748b" }, svg).textContent = "INPUT ENERGY";
      svgEl("text", { x: xOutEnd + 16, y: 30, "font-size": 13, "font-weight": 700, fill: "#16a34a" }, svg).textContent = "USEFUL OUTPUT →";

      // Input ribbon
      svgEl("rect", {
        x: xIn0, y: topY, width: xSplit - xIn0, height: inH,
        fill: inp.colour, opacity: 0.88, stroke: "#1f2937", "stroke-width": 1.5,
      }, svg);
      svgEl("text", {
        x: (xIn0 + xSplit) / 2, y: topY + inH / 2 - 4,
        "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "#ffffff",
        stroke: "#1f2937", "stroke-width": 3, "paint-order": "stroke",
      }, svg).textContent = inp.label;
      svgEl("text", {
        x: (xIn0 + xSplit) / 2, y: topY + inH / 2 + 16,
        "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "#ffffff",
        stroke: "#1f2937", "stroke-width": 3, "paint-order": "stroke",
      }, svg).textContent = fmt(inp.value) + " " + unit;

      // Exact proportional heights so outputs sum to exactly (sumOut / scaleVal) * H_MAX
      const allOuts = useful.concat(wasted);
      const targetOutH = (sumOut / scaleVal) * H_MAX;
      const heightMap = new Map();
      const clampedSum = allOuts.reduce((s, f) => s + Math.max(4, (f.value / scaleVal) * H_MAX), 0);
      const useMin = clampedSum <= targetOutH + 0.5;
      allOuts.forEach(f => {
        const raw = (f.value / scaleVal) * H_MAX;
        heightMap.set(f, useMin ? Math.max(4, raw) : raw);
      });
      const actualSum = allOuts.reduce((s, f) => s + heightMap.get(f), 0);
      if (actualSum > 0 && Math.abs(actualSum - targetOutH) > 1e-6) {
        const k = targetOutH / actualSum;
        allOuts.forEach(f => heightMap.set(f, heightMap.get(f) * k));
      }

      // Useful arrows straight right (flush chevron tips, never overhanging 100%)
      let yCur = topY;
      useful.forEach(f => {
        const h = heightMap.get(f);
        const head = Math.min(24, Math.max(12, h * 0.45));
        const bodyEnd = xOutEnd - head;
        const d = [
          "M", xSplit, yCur,
          "L", bodyEnd, yCur,
          "L", xOutEnd, yCur + h / 2,
          "L", bodyEnd, yCur + h,
          "L", xSplit, yCur + h, "Z",
        ].join(" ");
        svgEl("path", {
          d: d, fill: f.colour, opacity: 0.9,
          stroke: state.wrongIds.includes(f.id) ? "#dc2626" : "#1f2937",
          "stroke-width": state.wrongIds.includes(f.id) ? 3 : 1.4,
        }, svg);
        svgEl("text", {
          x: xOutEnd + 14, y: yCur + h / 2 + 5,
          "font-size": 15, "font-weight": 700, fill: f.colour,
          stroke: "#ffffff", "stroke-width": 4, "paint-order": "stroke",
        }, svg).textContent = f.label + ": " + fmt(f.value) + " " + unit;
        yCur += h;
      });

      // Wasted arrows curving smoothly downwards with concentric 90° arcs
      // Lay out from bottom-most to top-most so multiple wasted arrows never cross.
      const wItems = wasted.map(f => {
        const h = heightMap.get(f);
        const item = { f: f, h: h, startY0: yCur, startY1: yCur + h };
        yCur += h;
        return item;
      });
      // Estimated half-width of each label block (bold 14px ≈ 8 px per character)
      // so neighbouring labels under the arrow tips never overlap.
      wItems.forEach(it => {
        const valText = fmt(it.f.value) + " " + unit + " (wasted)";
        it.labHalf = Math.max(it.f.label.length, valText.length) * 8 / 2;
      });
      let nextTailLeft = xSplit + 44;
      let prevLabRight = -Infinity;
      let maxBendBottom = topY + inH + 40;
      for (let i = wItems.length - 1; i >= 0; i--) {
        const it = wItems[i];
        // Push this tail right far enough that its label clears the previous one
        nextTailLeft = Math.max(nextTailLeft, prevLabRight + 10 + it.labHalf - it.h / 2);
        it.rIn = 34;
        it.rOut = it.rIn + it.h;
        it.xBend = Math.max(xSplit + 12, nextTailLeft - it.rIn);
        it.tailLeft = it.xBend + it.rIn;
        it.tailRight = it.xBend + it.rOut;
        it.cx = (it.tailLeft + it.tailRight) / 2;
        it.arcBottom = it.startY1 + it.rIn;
        if (it.arcBottom > maxBendBottom) maxBendBottom = it.arcBottom;
        nextTailLeft = it.tailRight + 38;
        prevLabRight = it.cx + it.labHalf;
      }
      const wBodyY = maxBendBottom + 22;
      let maxTipY = wBodyY + 24;
      wItems.forEach(it => {
        const f = it.f, h = it.h;
        const head = Math.min(24, Math.max(15, h * 0.35));
        const tipY = wBodyY + head;
        if (tipY > maxTipY) maxTipY = tipY;
        const flare = Math.min(11, Math.max(5, h * 0.18));
        const d = [
          "M", xSplit, it.startY0,
          "L", it.xBend, it.startY0,
          "A", it.rOut, it.rOut, 0, 0, 1, it.tailRight, it.arcBottom,
          "L", it.tailRight, wBodyY,
          "L", it.tailRight + flare, wBodyY,
          "L", it.cx, tipY,
          "L", it.tailLeft - flare, wBodyY,
          "L", it.tailLeft, wBodyY,
          "L", it.tailLeft, it.arcBottom,
          "A", it.rIn, it.rIn, 0, 0, 0, it.xBend, it.startY1,
          "L", xSplit, it.startY1,
          "Z",
        ].join(" ");
        svgEl("path", {
          d: d, fill: f.colour, opacity: 0.88,
          stroke: state.wrongIds.includes(f.id) ? "#dc2626" : "#1f2937",
          "stroke-width": state.wrongIds.includes(f.id) ? 3 : 1.4,
        }, svg);
        svgEl("text", {
          x: it.cx, y: tipY + 20, "text-anchor": "middle",
          "font-size": 14, "font-weight": 700, fill: f.colour,
          stroke: "#ffffff", "stroke-width": 4, "paint-order": "stroke",
        }, svg).textContent = f.label;
        svgEl("text", {
          x: it.cx, y: tipY + 38, "text-anchor": "middle",
          "font-size": 14, "font-weight": 700, fill: "#334155",
        }, svg).textContent = fmt(f.value) + " " + unit + " (wasted)";
      });
      const svgH = Math.max(380, Math.ceil(maxTipY + 56));
      svg.setAttribute("viewBox", "0 0 780 " + svgH);
      svg.firstChild.setAttribute("height", String(svgH));

      // Unaccounted ghost band if outputs < input
      if (sumOut < inp.value - 1e-6) {
        const rem = inp.value - sumOut;
        const rh = (rem / scaleVal) * H_MAX;
        svgEl("rect", {
          x: xSplit, y: yCur, width: 140, height: rh,
          fill: "#f1f5f9", stroke: "#94a3b8", "stroke-width": 1.5, "stroke-dasharray": "6 4",
        }, svg);
        svgEl("text", {
          x: xSplit + 148, y: yCur + rh / 2 + 5,
          "font-size": 13, "font-weight": 700, fill: "#64748b",
        }, svg).textContent = "? " + fmt(rem) + " " + unit + " unaccounted";
      }

      // Device pill at junction
      const pillW = Math.max(96, config.device.length * 8.5 + 24);
      svgEl("rect", {
        x: xSplit - pillW / 2, y: topY - 22, width: pillW, height: 24, rx: 12,
        fill: "#1e293b", stroke: "#ffffff", "stroke-width": 2,
      }, svg);
      svgEl("text", {
        x: xSplit, y: topY - 6, "text-anchor": "middle",
        "font-size": 12, "font-weight": 700, fill: "#ffffff",
      }, svg).textContent = config.device;
    }

    function renderTable() {
      tbody.textContent = "";
      tableWrap.hidden = !state.flows.length;
      state.flows.forEach(f => {
        const tr = htmlEl("tr", state.wrongIds.includes(f.id) ? "eng-row-wrong" : "");
        const tdName = htmlEl("td");
        const dot = htmlEl("span", "eng-dot");
        dot.style.background = f.colour;
        tdName.append(dot, document.createTextNode(f.label));

        const tdKind = htmlEl("td");
        if (f.locked || state.answered) {
          tdKind.textContent = f.kind === "useful" ? "→ Useful" : "↓ Wasted";
        } else {
          const sel = htmlEl("select", "eng-select");
          [["useful", "→ Useful"], ["wasted", "↓ Wasted"]].forEach(([v, lbl]) => {
            const o = htmlEl("option", "", lbl);
            o.value = v;
            if (f.kind === v) o.selected = true;
            sel.appendChild(o);
          });
          sel.addEventListener("change", () => {
            f.kind = sel.value;
            clearMarks();
            render();
          });
          tdKind.appendChild(sel);
        }

        const tdVal = htmlEl("td");
        if (f.locked || state.answered) {
          tdVal.textContent = fmt(f.value) + " " + unit;
        } else {
          const step = stepSize();
          const bMinus = btn("−", "eng-step");
          const numIn = htmlEl("input", "eng-val-in");
          numIn.type = "number";
          numIn.value = fmt(f.value);
          numIn.min = "0";
          numIn.step = "any";
          const bPlus = btn("+", "eng-step");
          bMinus.addEventListener("click", () => {
            f.value = Math.max(0, f.value - step);
            clearMarks();
            render();
          });
          bPlus.addEventListener("click", () => {
            f.value = f.value + step;
            clearMarks();
            render();
          });
          numIn.addEventListener("change", () => {
            const v = parseNum(numIn.value);
            f.value = isNaN(v) || v < 0 ? 0 : v;
            clearMarks();
            render();
          });
          tdVal.append(bMinus, numIn, bPlus);
        }

        const tdDel = htmlEl("td");
        if (!f.locked && !state.answered) {
          const bDel = btn("×", "eng-del");
          bDel.title = "Remove";
          bDel.addEventListener("click", () => {
            state.flows = state.flows.filter(x => x.id !== f.id);
            clearMarks();
            render();
          });
          tdDel.appendChild(bDel);
        }
        tr.append(tdName, tdKind, tdVal, tdDel);
        tbody.appendChild(tr);
      });
    }

    function renderReadout() {
      if (!inp || task === "analyse") return;
      const sumU = state.flows.filter(f => f.kind === "useful").reduce((s, f) => s + f.value, 0);
      const sumW = state.flows.filter(f => f.kind === "wasted").reduce((s, f) => s + f.value, 0);
      const diff = (sumU + sumW) - inp.value;
      const bal = Math.abs(diff) < 1e-6 ? "Balanced (conserved!)"
        : diff < 0 ? fmt(-diff) + " " + unit + " missing"
        : fmt(diff) + " " + unit + " over input";
      readout.innerHTML =
        "<span><b>Input:</b> " + fmt(inp.value) + " " + unit + "</span>" +
        "<span><b>Useful:</b> " + fmt(sumU) + " " + unit + "</span>" +
        "<span><b>Wasted:</b> " + fmt(sumW) + " " + unit + "</span>" +
        '<span class="' + (Math.abs(diff) < 1e-6 ? "eng-bal-ok" : "eng-bal-warn") + '"><b>Conservation:</b> ' + bal + "</span>";
    }

    function render() {
      drawSankey();
      renderTable();
      renderReadout();
    }

    function evaluate() {
      const issues = [];
      state.wrongIds = [];
      if (task !== "analyse") {
        const expected = [
          ...ansUseful.map(x => ({ kind: "useful", type: x.type, value: x.value, label: x.label })),
          ...ansWasted.map(x => ({ kind: "wasted", type: x.type, value: x.value, label: x.label })),
        ];
        const sumOut = state.flows.reduce((s, f) => s + f.value, 0);
        if (inp && Math.abs(sumOut - inp.value) > 0.01) {
          issues.push("Conservation of energy: your outputs add up to " + fmt(sumOut) + " " + unit +
            ", which does not equal the " + fmt(inp.value) + " " + unit + " input.");
        }
        const matched = new Set();
        expected.forEach(exp => {
          const hit = state.flows.find((f, idx) =>
            !matched.has(idx) && f.kind === exp.kind && f.type === exp.type && Math.abs(f.value - exp.value) <= 0.1);
          if (hit) {
            matched.add(state.flows.indexOf(hit));
          } else {
            issues.push("Missing or incorrect " + exp.kind + " output: check " + exp.label + ".");
          }
        });
        state.flows.forEach((f, idx) => {
          if (!matched.has(idx)) state.wrongIds.push(f.id);
        });
        if (state.wrongIds.length && !issues.length) {
          issues.push("There is an extra output arrow that does not belong.");
        }
      }

      if (inpUsefulEl) {
        const v = parseNum(inpUsefulEl.value);
        const ok = !isNaN(v) && Math.abs(v - totalAnsUseful) <= 0.1;
        inpUsefulEl.classList.toggle("eng-in-right", ok);
        inpUsefulEl.classList.toggle("eng-in-wrong", !ok);
        if (!ok) issues.push("Check the total useful energy (add all horizontal arrows pointing right).");
      }
      if (inpWastedEl) {
        const v = parseNum(inpWastedEl.value);
        const ok = !isNaN(v) && Math.abs(v - totalAnsWasted) <= 0.1;
        inpWastedEl.classList.toggle("eng-in-right", ok);
        inpWastedEl.classList.toggle("eng-in-wrong", !ok);
        if (!ok) issues.push("Check the total wasted energy (add all downward curved arrows).");
      }
      if (inpEffEl) {
        const v = parseNum(inpEffEl.value);
        const ok = !isNaN(v) && Math.abs(v - ansEff) <= 0.6;
        inpEffEl.classList.toggle("eng-in-right", ok);
        inpEffEl.classList.toggle("eng-in-wrong", !ok);
        if (!ok) {
          const wastedPct = inp && inp.value > 0 ? Math.round((totalAnsWasted / inp.value) * 1000) / 10 : -1;
          if (!isNaN(v) && Math.abs(v - wastedPct) <= 0.6) {
            issues.push("Efficiency uses USEFUL energy, not wasted energy: Efficiency = (Useful ÷ Input) × 100%.");
          } else {
            issues.push("Check the efficiency calculation: Efficiency = (Useful energy ÷ Input energy) × 100%.");
          }
        }
      }
      return issues;
    }

    btnCheck.addEventListener("click", () => {
      const issues = evaluate();
      render();
      feedback.hidden = false;
      if (!issues.length) {
        root.classList.add("eng-right");
        root.classList.remove("eng-wrong");
        feedback.className = "eng-feedback eng-fb-ok";
        feedback.textContent = "✓ Correct! Energy is conserved (" + fmt(inp.value) + " " + unit +
          " in = " + fmt(totalAnsUseful) + " " + unit + " useful + " + fmt(totalAnsWasted) + " " + unit +
          " wasted; efficiency = " + fmt(ansEff) + "%).";
        notifyGroup(root, "check", true);
      } else {
        root.classList.add("eng-wrong");
        root.classList.remove("eng-right");
        feedback.className = "eng-feedback eng-fb-err";
        feedback.textContent = "✗ " + issues[0];
      }
    });

    btnHint.addEventListener("click", () => {
      const issues = evaluate();
      feedback.hidden = false;
      feedback.className = "eng-feedback eng-fb-hint";
      feedback.textContent = issues.length ? "💡 Hint: " + issues[0] : "Everything looks right — press Check!";
    });

    btnShow.addEventListener("click", () => {
      state.answered = true;
      state.wrongIds = [];
      state.flows = [
        ...ansUseful.map(x => Object.assign({ id: nextId++, kind: "useful", locked: true }, x)),
        ...ansWasted.map(x => Object.assign({ id: nextId++, kind: "wasted", locked: true }, x)),
      ];
      if (inpUsefulEl) inpUsefulEl.value = fmt(totalAnsUseful);
      if (inpWastedEl) inpWastedEl.value = fmt(totalAnsWasted);
      if (inpEffEl) inpEffEl.value = fmt(ansEff);
      root.classList.add("eng-answered");
      root.classList.remove("eng-wrong", "eng-right");
      feedback.hidden = false;
      feedback.className = "eng-feedback eng-fb-hint";
      feedback.textContent = "Answer shown: Useful = " + fmt(totalAnsUseful) + " " + unit +
        ", Wasted = " + fmt(totalAnsWasted) + " " + unit + ", Efficiency = " + fmt(ansEff) + "%.";
      render();
      notifyGroup(root, "answer", true);
    });

    btnReset.addEventListener("click", () => {
      state.answered = false;
      state.flows = initialFlows();
      if (inpUsefulEl) inpUsefulEl.value = "";
      if (inpWastedEl) inpWastedEl.value = "";
      if (inpEffEl) inpEffEl.value = "";
      clearMarks();
      render();
    });

    state.flows = initialFlows();
    render();
  }

  /* =====================================================================
     MODE 2: ENERGY TRANSFORMATION CHAIN
     ===================================================================== */

  function mountChain(root, config) {
    const task = config.task || "build";
    const steps = config.steps || [];
    const wastedAns = config.chainWasted || null;
    let armed = null;
    let picks = steps.map(() => (task === "analyse" ? null : null));
    let wastedPick = null;
    if (task === "analyse") {
      picks = steps.map(s => ({ type: s.type, label: s.label, colour: s.colour }));
      wastedPick = wastedAns ? Object.assign({}, wastedAns) : null;
    }

    if (config.title) root.appendChild(htmlEl("div", "eng-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "eng-text", config.text));

    const paletteWrap = htmlEl("div", "eng-palette");
    const chipEls = [];
    if (task !== "analyse") {
      paletteWrap.appendChild(htmlEl("div", "eng-hint-line", "Click an energy form, then click a stage box below:"));
      const chips = htmlEl("div", "eng-chips");
      (config.palette || []).forEach(p => {
        const c = btn("", "eng-chip");
        const dot = htmlEl("span", "eng-dot");
        dot.style.background = p.colour;
        c.append(dot, document.createTextNode(p.label));
        c.addEventListener("click", () => {
          armed = p;
          chipEls.forEach(x => x.classList.remove("eng-chip-armed"));
          c.classList.add("eng-chip-armed");
        });
        chipEls.push(c);
        chips.appendChild(c);
      });
      paletteWrap.appendChild(chips);
      root.appendChild(paletteWrap);
    }

    const chainWrap = htmlEl("div", "eng-chain-wrap");
    root.appendChild(chainWrap);

    const controls = htmlEl("div", "eng-controls");
    const btnCheck = btn("Check", "eng-btn-primary");
    const btnShow = btn("Show answer");
    const btnReset = btn("Reset");
    if (task !== "analyse") {
      controls.appendChild(btnCheck);
      if (!config.noSolution) controls.appendChild(btnShow);
      controls.appendChild(btnReset);
    }
    addFullscreen(root, controls);
    root.appendChild(controls);

    const feedback = htmlEl("div", "eng-feedback");
    feedback.hidden = true;
    root.appendChild(feedback);

    function renderChain(marks) {
      chainWrap.textContent = "";
      const row = htmlEl("div", "eng-chain-row");
      steps.forEach((st, idx) => {
        if (idx > 0) row.appendChild(htmlEl("div", "eng-chain-arrow", "→"));
        const box = htmlEl("div", "eng-chain-box");
        box.appendChild(htmlEl("div", "eng-chain-cap", st.caption));
        const slot = btn(picks[idx] ? picks[idx].label : "Choose energy…", "eng-chain-slot");
        if (picks[idx]) {
          slot.style.borderColor = picks[idx].colour;
          slot.style.color = picks[idx].colour;
          slot.style.background = "#ffffff";
        }
        if (marks) {
          slot.classList.add(marks[idx] ? "eng-in-right" : "eng-in-wrong");
        }
        if (task !== "analyse") {
          slot.addEventListener("click", () => {
            if (armed) {
              picks[idx] = armed;
            } else {
              picks[idx] = null;
            }
            feedback.hidden = true;
            renderChain();
          });
        }
        box.appendChild(slot);
        row.appendChild(box);
      });
      chainWrap.appendChild(row);

      if (wastedAns) {
        const wRow = htmlEl("div", "eng-chain-wasted");
        wRow.appendChild(htmlEl("span", "eng-chain-wlabel", "↓ Main wasted energy: "));
        const wSlot = btn(wastedPick ? wastedPick.label : "Choose wasted energy…", "eng-chain-slot");
        if (wastedPick) {
          wSlot.style.borderColor = wastedPick.colour;
          wSlot.style.color = wastedPick.colour;
        }
        if (marks) {
          wSlot.classList.add(marks.wasted ? "eng-in-right" : "eng-in-wrong");
        }
        if (task !== "analyse") {
          wSlot.addEventListener("click", () => {
            wastedPick = armed || null;
            feedback.hidden = true;
            renderChain();
          });
        }
        wRow.appendChild(wSlot);
        chainWrap.appendChild(wRow);
      }
    }

    btnCheck.addEventListener("click", () => {
      const marks = steps.map((st, idx) => !!(picks[idx] && picks[idx].type === st.type));
      marks.wasted = wastedAns ? !!(wastedPick && wastedPick.type === wastedAns.type) : true;
      const allOk = marks.every(Boolean) && marks.wasted;
      renderChain(marks);
      feedback.hidden = false;
      if (allOk) {
        root.classList.add("eng-right");
        root.classList.remove("eng-wrong");
        feedback.className = "eng-feedback eng-fb-ok";
        feedback.textContent = "✓ Correct energy transformation chain!";
        notifyGroup(root, "check", true);
      } else {
        root.classList.add("eng-wrong");
        root.classList.remove("eng-right");
        feedback.className = "eng-feedback eng-fb-err";
        feedback.textContent = "✗ Check the highlighted stage(s) and try again.";
      }
    });

    btnShow.addEventListener("click", () => {
      picks = steps.map(s => ({ type: s.type, label: s.label, colour: s.colour }));
      wastedPick = wastedAns ? Object.assign({}, wastedAns) : null;
      renderChain();
      feedback.hidden = false;
      feedback.className = "eng-feedback eng-fb-hint";
      feedback.textContent = "Answer shown.";
      notifyGroup(root, "answer", true);
    });

    btnReset.addEventListener("click", () => {
      picks = steps.map(() => null);
      wastedPick = null;
      feedback.hidden = true;
      root.classList.remove("eng-right", "eng-wrong");
      renderChain();
    });

    renderChain();
  }

  /* =====================================================================
     MODE 3: ROLLER COASTER CONSERVATION SIMULATOR
     ===================================================================== */

  function mountCoaster(root, config) {
    const G = 10;
    let startH = config.height || 20;
    let mass = config.mass || 500;
    let friction = config.friction || 0;

    // Parametric track: x in [0..1] -> height h in [0..startH]
    // Starts at startH (x=0.06), dips to valley (x=0.35, h=0), medium hill (x=0.62, h=0.65*startH),
    // second dip (x=0.82, h=0.15*startH), final rise (x=0.96, h=startH).
    function trackHeight(u) {
      const h0 = startH;
      if (u <= 0.35) {
        const t = (u - 0.06) / 0.29;
        return h0 * 0.5 * (1 + Math.cos(Math.PI * Math.max(0, Math.min(1, t))));
      }
      if (u <= 0.62) {
        const t = (u - 0.35) / 0.27;
        return h0 * 0.65 * 0.5 * (1 - Math.cos(Math.PI * t));
      }
      if (u <= 0.80) {
        const t = (u - 0.62) / 0.18;
        return h0 * (0.15 + 0.50 * 0.5 * (1 + Math.cos(Math.PI * t)));
      }
      const t = (u - 0.80) / 0.16;
      return h0 * (0.15 + 0.85 * 0.5 * (1 - Math.cos(Math.PI * Math.min(1, t))));
    }

    let u = 0.08;
    let dir = 1;
    let thermal = 0;
    let playing = false;
    let rafId = null;
    let lastTs = null;

    if (config.title) root.appendChild(htmlEl("div", "eng-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "eng-text", config.text));

    // Sliders
    const sliderBar = htmlEl("div", "eng-sliders");
    function addSlider(label, min, max, step, val, unitStr, onChange) {
      const wrap = htmlEl("label", "eng-slider-item");
      const span = htmlEl("span", "eng-slider-lbl");
      const inp = htmlEl("input");
      inp.type = "range";
      inp.min = min;
      inp.max = max;
      inp.step = step;
      inp.value = val;
      const update = () => { span.textContent = label + ": " + inp.value + unitStr; };
      update();
      inp.addEventListener("input", () => {
        update();
        onChange(parseFloat(inp.value));
      });
      wrap.append(span, inp);
      sliderBar.appendChild(wrap);
      return inp;
    }

    addSlider("Start height", 10, 30, 2, startH, " m", v => { startH = v; resetSim(); });
    addSlider("Car mass", 200, 1000, 100, mass, " kg", v => { mass = v; resetSim(); });
    const fricIn = addSlider("Friction", 0, 0.30, 0.03, friction, "", v => { friction = v; resetSim(); });
    root.appendChild(sliderBar);

    // Stage: track SVG + live bar chart SVG side by side
    const stageWrap = htmlEl("div", "eng-stage-wrap");
    const svg = svgEl("svg", { viewBox: "0 0 780 340", class: "eng-svg", role: "img", "font-family": FONT });
    stageWrap.appendChild(svg);
    root.appendChild(stageWrap);

    const readout = htmlEl("div", "eng-readout");
    root.appendChild(readout);

    const controls = htmlEl("div", "eng-controls");
    const btnPlay = btn("▶ Play", "eng-btn-primary");
    const btnReset = btn("↺ Reset");
    const btnNoFric = btn("Preset: Frictionless");
    const btnWithFric = btn("Preset: With friction");
    controls.append(btnPlay, btnReset, btnNoFric, btnWithFric);
    addFullscreen(root, controls);
    root.appendChild(controls);

    function resetSim() {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      lastTs = null;
      u = 0.08;
      dir = 1;
      thermal = 0;
      btnPlay.textContent = "▶ Play";
      drawCoaster();
    }

    function drawCoaster() {
      svg.textContent = "";
      svgEl("rect", { x: 0, y: 0, width: 780, height: 340, fill: "#f8fafc" }, svg);

      // Left panel: roller coaster track (x: 20..500, y: 30..290)
      const tx0 = 24, tw = 468, baseY = 290, maxHpx = 230;
      const toX = p => tx0 + p * tw;
      const toY = h => baseY - (h / 32) * maxHpx;

      // Height grid lines
      [0, 10, 20, 30].forEach(hm => {
        const y = toY(hm);
        svgEl("line", { x1: tx0, y1: y, x2: tx0 + tw, y2: y, stroke: "#e2e8f0", "stroke-width": 1 }, svg);
        svgEl("text", { x: tx0 - 4, y: y + 4, "text-anchor": "end", "font-size": 11, fill: "#64748b" }, svg).textContent = hm + "m";
      });

      // Support struts
      for (let p = 0.06; p <= 0.96; p += 0.15) {
        const x = toX(p), y = toY(trackHeight(p));
        svgEl("line", { x1: x, y1: y, x2: x, y2: baseY, stroke: "#cbd5e1", "stroke-width": 3 }, svg);
      }

      // Ground
      svgEl("line", { x1: tx0, y1: baseY, x2: tx0 + tw, y2: baseY, stroke: "#64748b", "stroke-width": 3 }, svg);

      // Track path
      let d = "";
      for (let i = 0; i <= 120; i++) {
        const p = 0.04 + (i / 120) * 0.92;
        const x = toX(p), y = toY(trackHeight(p));
        d += (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1) + " ";
      }
      svgEl("path", { d: d, fill: "none", stroke: "#334155", "stroke-width": 5, "stroke-linecap": "round" }, svg);

      // Current energies
      const h = trackHeight(u);
      const totalE = mass * G * trackHeight(0.08);
      const gpe = mass * G * h;
      const ke = Math.max(0, totalE - gpe - thermal);
      const speed = Math.sqrt((2 * ke) / mass);

      // Car
      const cx = toX(u), cy = toY(h);
      const du = 0.004;
      const slope = (toY(trackHeight(Math.min(0.96, u + du))) - toY(trackHeight(Math.max(0.04, u - du)))) /
        (toX(Math.min(0.96, u + du)) - toX(Math.max(0.04, u - du)));
      const deg = (Math.atan(slope) * 180) / Math.PI;
      const carG = svgEl("g", { transform: "translate(" + cx.toFixed(1) + "," + (cy - 10).toFixed(1) + ") rotate(" + deg.toFixed(1) + ")" }, svg);
      svgEl("rect", { x: -16, y: -10, width: 32, height: 14, rx: 4, fill: "#2563eb", stroke: "#1e3a8a", "stroke-width": 2 }, carG);
      svgEl("circle", { cx: -9, cy: 6, r: 4, fill: "#1e293b" }, carG);
      svgEl("circle", { cx: 9, cy: 6, r: 4, fill: "#1e293b" }, carG);

      // Right panel: live bar chart (x: 520..765)
      svgEl("rect", { x: 515, y: 20, width: 250, height: 295, rx: 8, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 1.5 }, svg);
      svgEl("text", { x: 640, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "#1e293b" }, svg).textContent = "Live Energy (kJ)";

      const barBase = 268, barMax = 195;
      const bars = [
        { label: "GPE", val: gpe, colour: "#7c3aed" },
        { label: "KE", val: ke, colour: "#2563eb" },
        { label: "Thermal", val: thermal, colour: "#dc2626" },
      ];
      bars.forEach((b, i) => {
        const bx = 532 + i * 54;
        const bh = totalE > 0 ? (b.val / totalE) * barMax : 0;
        svgEl("rect", { x: bx, y: barBase - bh, width: 36, height: bh, rx: 3, fill: b.colour }, svg);
        svgEl("text", { x: bx + 18, y: barBase + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: b.colour }, svg).textContent = b.label;
        svgEl("text", { x: bx + 18, y: barBase - bh - 6, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#334155" }, svg).textContent = (b.val / 1000).toFixed(1);
      });

      // Stacked Total Energy bar
      const tx = 532 + 3 * 54 + 6;
      let sy = barBase;
      bars.forEach(b => {
        const bh = totalE > 0 ? (b.val / totalE) * barMax : 0;
        svgEl("rect", { x: tx, y: sy - bh, width: 36, height: bh, fill: b.colour, opacity: 0.9 }, svg);
        sy -= bh;
      });
      svgEl("rect", { x: tx, y: barBase - barMax, width: 36, height: barMax, fill: "none", stroke: "#1e293b", "stroke-width": 1.5 }, svg);
      svgEl("text", { x: tx + 18, y: barBase + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#1e293b" }, svg).textContent = "Total";
      svgEl("text", { x: tx + 18, y: barBase - barMax - 6, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#1e293b" }, svg).textContent = (totalE / 1000).toFixed(1);

      readout.innerHTML =
        "<span><b>Height:</b> " + h.toFixed(1) + " m</span>" +
        "<span><b>Speed:</b> " + speed.toFixed(1) + " m/s</span>" +
        '<span style="color:#7c3aed"><b>GPE:</b> ' + (gpe / 1000).toFixed(1) + " kJ</span>" +
        '<span style="color:#2563eb"><b>KE:</b> ' + (ke / 1000).toFixed(1) + " kJ</span>" +
        '<span style="color:#dc2626"><b>Thermal:</b> ' + (thermal / 1000).toFixed(1) + " kJ</span>" +
        "<span><b>Total:</b> " + (totalE / 1000).toFixed(1) + " kJ (constant)</span>";
    }

    function step(ts) {
      if (!playing) return;
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;

      const totalE = mass * G * trackHeight(0.08);
      const h = trackHeight(u);
      let ke = totalE - mass * G * h - thermal;
      if (ke < 0) ke = 0;
      const v = Math.max(1.2, Math.sqrt((2 * ke) / mass));
      const du = dir * (v * dt) / 62;
      const nextU = u + du;

      if (nextU < 0.08 || nextU > 0.96) {
        dir = -dir;
      } else {
        const nextH = trackHeight(nextU);
        const rawThermal = friction * mass * G * Math.abs(du) * 28;
        const goingDown = nextH <= h;
        const avail = totalE - mass * G * nextH - thermal;
        if (!goingDown && avail < rawThermal) {
          dir = -dir;
          if (ke < 80 && Math.abs(nextH - h) < 0.15) {
            playing = false;
            btnPlay.textContent = "▶ Play";
          }
        } else {
          const dThermal = goingDown ? Math.min(rawThermal, Math.max(0, avail * 0.6)) : rawThermal;
          u = nextU;
          thermal = Math.min(totalE, thermal + dThermal);
        }
      }
      drawCoaster();
      if (playing) rafId = requestAnimationFrame(step);
    }

    btnPlay.addEventListener("click", () => {
      playing = !playing;
      btnPlay.textContent = playing ? "⏸ Pause" : "▶ Play";
      if (playing) {
        lastTs = null;
        rafId = requestAnimationFrame(step);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
      }
    });

    btnReset.addEventListener("click", resetSim);
    btnNoFric.addEventListener("click", () => {
      friction = 0;
      fricIn.value = "0";
      fricIn.dispatchEvent(new Event("input"));
    });
    btnWithFric.addEventListener("click", () => {
      friction = 0.18;
      fricIn.value = "0.18";
      fricIn.dispatchEvent(new Event("input"));
    });

    drawCoaster();
  }

  /* =====================================================================
     Bootstrap all .eng-block widgets on the page
     ===================================================================== */

  function init() {
    document.querySelectorAll(".eng-block[data-eng]").forEach(root => {
      if (root.dataset.engReady) return;
      root.dataset.engReady = "1";
      try {
        const config = decodeConfig(root.dataset.eng);
        root.textContent = "";
        if (config.mode === "chain") mountChain(root, config);
        else if (config.mode === "coaster") mountCoaster(root, config);
        else mountSankey(root, config);
      } catch (err) {
        root.textContent = "Error loading energy widget: " + err.message;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
