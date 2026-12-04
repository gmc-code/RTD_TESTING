/* changeevidence - icons for the evidence of a chemical change, and scenario
   pictures (a reaction in a test tube, beaker or dish) where students choose
   the evidence they can see.

   Part of the chemchange extension: chemchange-common.js must be loaded
   first (chemchange.py loads the files in the right order). */
(function () {
  "use strict";

  const {
    LETTERS, FONT, svgEl, htmlEl, button, listWords,
    makeRandom, hashText, wrapText, svgImage, downloadCanvas, printBlock,
    announceComplete, makeFeedback, nextBlockId, COLOURS, colourOf, vesselGeometry,
    drawVessel,
  } = window.ChemChange;

  /* =====================================================================
     changeevidence: evidence of a chemical change
     Must match EVIDENCE in chemchange.py
     ===================================================================== */

  const EVIDENCE = {
    bubbles: { label: "Bubbles of gas", word: "bubbles of gas (fizzing)",
      about: "Bubbles or fizzing show that a new gas is being made." },
    colour: { label: "Colour change", word: "a colour change",
      about: "A new colour shows that a new substance has been made." },
    precipitate: { label: "Precipitate", word: "a precipitate (a solid forms)",
      about: "A cloudy solid forms when two clear solutions are mixed." },
    light: { label: "Light", word: "light is given off",
      about: "A flame, glow or spark is given off." },
    sound: { label: "Sound", word: "a sound (pop or bang)",
      about: "A pop, bang or crackle is heard." },
    temperature: { label: "Temperature change", word: "a temperature change",
      about: "It gets hotter or colder without being heated or cooled." },
    odour: { label: "Smell", word: "a new smell (odour)",
      about: "A new smell shows that a new substance has been made." },
    none: { label: "No evidence", word: "no evidence of a chemical change",
      about: "Nothing new is made, so it is a physical change." },
  };
  const EVIDENCE_ORDER = ["bubbles", "colour", "precipitate", "light", "sound", "temperature", "odour"];


  /* ----- icons (64 x 64) ----- */
  const ICONS = {
    bubbles: '<g fill="#dbeafe" stroke="#2563eb" stroke-width="2.6">' +
      '<circle cx="22" cy="44" r="10"/><circle cx="42" cy="34" r="7.5"/>' +
      '<circle cx="25" cy="20" r="5.5"/><circle cx="46" cy="13" r="3.8"/><circle cx="46" cy="53" r="5"/></g>' +
      '<g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round">' +
      '<path d="M16 41a7 7 0 0 1 5-5"/><path d="M38 31a4 4 0 0 1 3-3"/></g>',
    colour: '<path d="M17 10C26 22 29 30 29 37a12 12 0 0 1-24 0c0-7 3-15 12-27z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2"/>' +
      '<path d="M47 22C56 34 59 42 59 49a12 12 0 0 1-24 0c0-7 3-15 12-27z" fill="#22c55e" stroke="#14532d" stroke-width="2"/>' +
      '<path d="M26 14q10-6 18 2" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M40 10l5 6-7 2" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    precipitate: '<path d="M22 4v44a10 10 0 0 0 20 0V4" fill="#e0f2fe" stroke="#334155" stroke-width="2.6"/>' +
      '<path d="M22.5 24h19v24a9.5 9.5 0 0 1-19 0z" fill="#bae6fd"/>' +
      '<g fill="#f8fafc" stroke="#475569" stroke-width="1"><circle cx="27" cy="50" r="2.4"/><circle cx="32" cy="54" r="2.4"/>' +
      '<circle cx="37" cy="50" r="2.4"/><circle cx="31" cy="47" r="2.2"/><circle cx="35" cy="44" r="1.8"/>' +
      '<circle cx="28" cy="40" r="1.6"/><circle cx="36" cy="35" r="1.4"/><circle cx="30" cy="31" r="1.3"/></g>' +
      '<path d="M18 4h28" stroke="#334155" stroke-width="2.6" stroke-linecap="round"/>',
    light: '<g stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round">' +
      '<path d="M32 3v9M32 52v9M3 32h9M52 32h9M11.5 11.5l6.4 6.4M46.1 46.1l6.4 6.4M11.5 52.5l6.4-6.4M46.1 17.9l6.4-6.4"/></g>' +
      '<circle cx="32" cy="32" r="13" fill="#fde047" stroke="#f59e0b" stroke-width="2.6"/>',
    sound: '<path d="M8 25h10l13-11v36L18 39H8z" fill="#cbd5e1" stroke="#334155" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<g fill="none" stroke="#7c3aed" stroke-width="3" stroke-linecap="round">' +
      '<path d="M38 24a11 11 0 0 1 0 16"/><path d="M44 18a19 19 0 0 1 0 28"/><path d="M50 12a27 27 0 0 1 0 40"/></g>',
    temperature: '<path d="M24 8a6 6 0 0 1 12 0v30a11 11 0 1 1-12 0z" fill="#fff" stroke="#334155" stroke-width="2.6"/>' +
      '<rect x="27.5" y="18" width="5" height="24" fill="#ef4444"/><circle cx="30" cy="47" r="7" fill="#ef4444"/>' +
      '<path d="M48 22l6-9 6 9z" fill="#ef4444"/><path d="M48 44l6 9 6-9z" fill="#3b82f6"/>' +
      '<rect x="52.5" y="20" width="3" height="8" fill="#ef4444"/><rect x="52.5" y="38" width="3" height="8" fill="#3b82f6"/>',
    odour: '<g fill="none" stroke="#65a30d" stroke-width="3.2" stroke-linecap="round">' +
      '<path d="M18 58c-7-7 7-12 0-19s7-12 0-19 4-11 0-15"/>' +
      '<path d="M32 58c-7-7 7-12 0-19s7-12 0-19 4-11 0-15"/>' +
      '<path d="M46 58c-7-7 7-12 0-19s7-12 0-19 4-11 0-15"/></g>',
    none: '<circle cx="32" cy="32" r="22" fill="#f1f5f9" stroke="#64748b" stroke-width="3"/>' +
      '<path d="M18 46L46 18" stroke="#64748b" stroke-width="3.2" stroke-linecap="round"/>',
  };

  function iconSvg(kind, className) {
    const svg = svgEl("svg", { "class": className || "cc-icon", viewBox: "0 0 64 64",
      "aria-hidden": "true" });
    svg.innerHTML = ICONS[kind] || "";
    return svg;
  }

  /* ----- built-in scenarios (Must match SCENARIO_NAMES in chemchange.py) ----- */
  const S = (name, evidence, extra, explain) =>
    Object.assign({ name: name, evidence: evidence, temp: null, from: null, to: null,
      precipitate: null, liquid: null, vessel: "tube", explain: explain || "" }, extra || {});
  const SCENARIOS = {
    "magnesium-acid": S("Magnesium ribbon in hydrochloric acid", ["bubbles", "temperature"],
      { temp: "up" }, "Hydrogen gas bubbles off and the test tube gets warm."),
    "bicarb-vinegar": S("Bicarb soda added to vinegar", ["bubbles", "temperature"],
      { temp: "down", vessel: "beaker" }, "Carbon dioxide gas fizzes and the mixture gets colder."),
    "magnesium-burning": S("Magnesium ribbon burning", ["light", "temperature"],
      { temp: "up", vessel: "dish", liquid: "silver" }, "A very bright white light and heat are given off."),
    "silver-nitrate": S("Silver nitrate solution added to salt water", ["precipitate"],
      { precipitate: "white" }, "A white solid (precipitate) forms in the clear solutions."),
    "lead-iodide": S("Lead nitrate solution added to potassium iodide solution", ["precipitate"],
      { precipitate: "yellow" }, "A bright yellow solid (precipitate) forms."),
    "copper-hydroxide": S("Sodium hydroxide added to copper sulfate solution", ["precipitate"],
      { precipitate: "blue", liquid: "pale blue" }, "A blue solid (precipitate) forms."),
    "iron-copper-sulfate": S("Iron nail left in copper sulfate solution", ["colour"],
      { from: "blue", to: "pale green" }, "The blue solution turns pale green."),
    "hydrogen-pop": S("Lit splint held at the mouth of a tube of hydrogen", ["sound"],
      { liquid: "none" }, "Hydrogen burns with a squeaky pop."),
    "rotten-egg": S("An egg left to go rotten", ["odour"],
      { vessel: "dish", liquid: "pale yellow" }, "A new, bad smell is made."),
    "yeast-peroxide": S("Yeast added to hydrogen peroxide", ["bubbles", "temperature"],
      { temp: "up", vessel: "beaker" }, "Oxygen gas froths up and the beaker gets warm."),
    "starch-iodine": S("Iodine solution dropped onto starch", ["colour"],
      { from: "yellow-brown", to: "blue-black" }, "The yellow-brown iodine turns blue-black."),
    "burning-sugar": S("Sugar heated strongly", ["colour", "odour"],
      { from: "white", to: "black", vessel: "dish" }, "The white sugar turns black and a burnt smell is made."),
    "glow-stick": S("A glow stick being snapped", ["light"],
      { liquid: "green" }, "Light is given off without the stick getting hot."),
    "indicator-acid": S("Acid added to universal indicator", ["colour"],
      { from: "green", to: "red" }, "The green indicator turns red."),
    "hand-warmer": S("A chemical hand warmer being activated", ["temperature"],
      { temp: "up", vessel: "beaker", liquid: "clear" }, "The mixture gets hot."),
    "ice-melting": S("Ice melting in a beaker", [],
      { vessel: "beaker", liquid: "clear" }, "Melting is a physical change: it is still water, so no new substance is made."),
    "salt-dissolving": S("Salt dissolving in water", [],
      { vessel: "beaker", liquid: "clear" }, "Dissolving is a physical change: the salt is still there, spread through the water."),
  };

  function evidenceText(sc) {
    if (!sc.evidence.length) return "No evidence of a chemical change.";
    const parts = sc.evidence.map(k => {
      if (k === "temperature") return sc.temp === "down" ? "a temperature change (it gets colder)"
        : "a temperature change (it gets hotter)";
      if (k === "colour" && sc.from && sc.to) return "a colour change (" + sc.from + " to " + sc.to + ")";
      if (k === "precipitate" && sc.precipitate) return "a " + sc.precipitate + " precipitate (a solid forms)";
      return EVIDENCE[k].word;
    });
    return "Evidence: " + listWords(parts) + ".";
  }

  /* ----- scenario picture ----- */

  function drawScenario(sc, uid) {
    const rnd = makeRandom(hashText(sc.name + "|" + sc.evidence.join(",")));
    const ev = new Set(sc.evidence);
    const vessel = sc.vessel || "tube";
    const half = vessel === "beaker" ? 45 : vessel === "dish" ? 50 : 23;
    const therm = ev.has("temperature");
    const two = ev.has("colour");
    const H = 196;
    let centres, W;
    if (two) {
      const a = 14 + half;
      const b = a + 2 * half + 50;
      W = b + half + (therm ? 44 : 14);
      centres = [a, b];
    } else {
      W = 200;
      centres = [W / 2 - (therm ? 14 : 0)];
    }
    if (W < 200) {
      const shift = (200 - W) / 2;
      centres = centres.map(c => c + shift);
      W = 200;
    }
    const svg = svgEl("svg", { "class": "cc-scene-svg", role: "img", "aria-label": sc.name });
    svgEl("rect", { x: 0, y: 0, width: W, height: H, fill: "#ffffff" }, svg);

    const baseLiquid = colourOf(sc.liquid, vessel === "dish" ? "#f5f5f4" : COLOURS.clear);
    const afterCx = centres[centres.length - 1];
    const g = vesselGeometry(vessel, afterCx);
    let minY = g.top - 12;          // the picture is cropped to what is drawn

    if (two) {
      const gb = vesselGeometry(vessel, centres[0]);
      drawVessel(svg, gb, colourOf(sc.from, baseLiquid), uid + "-b");
      const mid = (gb.liquidTop + gb.bottom) / 2;
      const x0 = centres[0] + half + 6, x1 = afterCx - half - 6;
      svgEl("line", { x1: x0, y1: mid, x2: x1 - 8, y2: mid, stroke: "#334155", "stroke-width": 3 }, svg);
      svgEl("polygon", { points: x1 + "," + mid + " " + (x1 - 12) + "," + (mid - 7) + " " +
        (x1 - 12) + "," + (mid + 7), fill: "#334155" }, svg);
      [["Before", centres[0]], ["After", afterCx]].forEach(([word, x]) => {
        const t = svgEl("text", { x: x, y: 188, "text-anchor": "middle", "font-family": FONT,
          "font-size": 13, "font-weight": 700, fill: "#334155" }, svg);
        t.textContent = word;
      });
    }
    const afterLiquid = two ? colourOf(sc.to, baseLiquid) : baseLiquid;
    const inner = drawVessel(svg, g, afterLiquid, uid + "-a");

    // precipitate: cloudy, with specks settling at the bottom
    if (ev.has("precipitate")) {
      const p = colourOf(sc.precipitate, "#ffffff");
      if (g.type !== "dish") {
        svgEl("rect", { x: g.cx - g.half, y: g.liquidTop, width: 2 * g.half,
          height: g.bottom - g.liquidTop, fill: p, opacity: 0.35 }, inner);
      }
      const n = g.type === "beaker" ? 70 : 40;
      for (let k = 0; k < n; k++) {
        const depth = Math.pow(rnd(), 0.45);     // most near the bottom
        const y = g.liquidTop + 6 + depth * (g.bottom - g.liquidTop - 8);
        const x = rnd.between(g.cx - g.half + 3, g.cx + g.half - 3);
        svgEl("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: rnd.between(1.3, 2.6).toFixed(1),
          fill: p, stroke: "#475569", "stroke-width": 0.6 }, inner);
      }
    }
    // bubbles: in the liquid and rising above it
    if (ev.has("bubbles")) {
      const n = g.type === "beaker" ? 22 : 14;
      for (let k = 0; k < n; k++) {
        const above = k < 4;
        const y = above ? rnd.between(g.top + 14, g.liquidTop - 4)
          : rnd.between(g.liquidTop + 6, g.bottom - 8);
        const x = rnd.between(g.cx - g.half + 5, g.cx + g.half - 5);
        svgEl("circle", { cx: x.toFixed(1), cy: y.toFixed(1),
          r: (above ? rnd.between(1.8, 3) : rnd.between(2.2, 4.8)).toFixed(1),
          fill: "#ffffff", "fill-opacity": 0.75, stroke: "#1d4ed8", "stroke-width": 1.2 }, inner);
      }
      if (g.type === "beaker") {
        // froth on top
        for (let k = 0; k < 9; k++) {
          svgEl("circle", { cx: (g.cx - g.half + 6 + k * (2 * g.half - 12) / 8).toFixed(1),
            cy: (g.liquidTop - 2).toFixed(1), r: rnd.between(3, 5).toFixed(1), fill: "#ffffff",
            stroke: "#1d4ed8", "stroke-width": 1 }, inner);
        }
      }
    }
    // light: a burst above the mouth
    if (ev.has("light")) {
      const ly = g.type === "dish" ? g.top - 28 : g.top - 4;
      const lx = g.cx;
      minY = Math.min(minY, ly - 36);
      const rays = svgEl("g", { stroke: "#f59e0b", "stroke-width": 3, "stroke-linecap": "round" }, svg);
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6;
        const r0 = 16, r1 = k % 2 ? 26 : 32;
        svgEl("line", { x1: (lx + r0 * Math.cos(a)).toFixed(1), y1: (ly + r0 * Math.sin(a)).toFixed(1),
          x2: (lx + r1 * Math.cos(a)).toFixed(1), y2: (ly + r1 * Math.sin(a)).toFixed(1) }, rays);
      }
      svgEl("circle", { cx: lx, cy: ly, r: 13, fill: "#fef08a", stroke: "#f59e0b", "stroke-width": 2.5 }, svg);
      svgEl("circle", { cx: lx, cy: ly, r: 6, fill: "#ffffff" }, svg);
    }
    // smell: wavy lines above the mouth
    if (ev.has("odour")) {
      const oy = g.type === "dish" ? g.top - 6 : g.top - 6;
      minY = Math.min(minY, oy - 36);
      const offs = ev.has("light") ? [-34, -24] : (g.type === "tube" ? [-10, 0, 10] : [-18, -4, 10]);
      offs.forEach(dx => {
        const x = g.cx + dx;
        svgEl("path", { d: "M" + x + " " + oy + "c-6-6 6-10 0-16s6-10 0-16", fill: "none",
          stroke: "#65a30d", "stroke-width": 3, "stroke-linecap": "round" }, svg);
      });
    }
    // sound: POP! by the mouth, with short lines coming out of it
    if (ev.has("sound")) {
      const right = !therm;
      const dir = right ? 1 : -1;
      const bx = right ? g.cx + g.half + 4 : g.cx - g.half - 4;
      const by = g.type === "dish" ? g.top - 10 : g.top + 2;
      [-55, -25, 5].forEach(deg => {
        const a = deg * Math.PI / 180;
        svgEl("line", { x1: (bx + dir * 3 * Math.cos(a)).toFixed(1), y1: (by + 3 * Math.sin(a)).toFixed(1),
          x2: (bx + dir * 11 * Math.cos(a)).toFixed(1), y2: (by + 11 * Math.sin(a)).toFixed(1),
          stroke: "#7c3aed", "stroke-width": 2.4, "stroke-linecap": "round" }, svg);
      });
      const sx = bx + dir * 15, sy = by - 8;
      const t = svgEl("text", { x: sx, y: sy, "text-anchor": right ? "start" : "end",
        "font-family": FONT, "font-size": 18, "font-weight": 900, fill: "#7c3aed",
        transform: "rotate(" + (right ? -12 : 12) + " " + sx + " " + sy + ")" }, svg);
      t.textContent = "POP!";
      minY = Math.min(minY, sy - 22);
    }
    // temperature: a thermometer beside the vessel
    if (therm) {
      const tx = g.cx + half + 16;
      const ty0 = 64, ty1 = 160;
      const up = sc.temp !== "down";
      const colour = up ? "#ef4444" : "#3b82f6";
      svgEl("rect", { x: tx - 5, y: ty0, width: 10, height: ty1 - ty0, rx: 5, fill: "#ffffff",
        stroke: "#334155", "stroke-width": 2 }, svg);
      const level = up ? ty0 + 12 : ty1 - 30;
      svgEl("rect", { x: tx - 2.5, y: level, width: 5, height: ty1 - level, fill: colour }, svg);
      svgEl("circle", { cx: tx, cy: ty1 + 4, r: 8, fill: colour, stroke: "#334155", "stroke-width": 2 }, svg);
      for (let k = 0; k < 5; k++) {
        const y = ty0 + 12 + k * 18;
        svgEl("line", { x1: tx + 5, y1: y, x2: tx + 9, y2: y, stroke: "#334155", "stroke-width": 1.2 }, svg);
      }
      const ay = up ? ty0 - 4 : ty0 - 14;
      minY = Math.min(minY, ay - 18);
      svgEl("polygon", { points: up ? (tx - 8) + "," + ay + " " + (tx + 8) + "," + ay + " " + tx + "," + (ay - 14)
        : (tx - 8) + "," + (ay - 12) + " " + (tx + 8) + "," + (ay - 12) + " " + tx + "," + (ay + 2),
        fill: colour }, svg);
    }
    minY = Math.max(0, Math.floor(minY));
    svg.setAttribute("viewBox", "0 " + minY + " " + W + " " + (H - minY));
    return svg;
  }

  function makeScenarios(config, rnd) {
    let keys = config.chooseFrom && config.chooseFrom.length ? config.chooseFrom.slice()
      : Object.keys(SCENARIOS).filter(k => config.noneOption || SCENARIOS[k].evidence.length);
    keys = rnd.shuffle(keys);
    const out = keys.slice(0, Math.min(config.count, keys.length));
    if (config.noneOption && !out.some(k => !SCENARIOS[k].evidence.length) && out.length > 1 &&
        !(config.chooseFrom && config.chooseFrom.length)) {
      // make sure there is one with no evidence when that choice is offered
      out[out.length - 1] = rnd.pick(["ice-melting", "salt-dissolving"]);
    }
    return rnd.shuffle(out).map(k => Object.assign({}, SCENARIOS[k],
      { evidence: SCENARIOS[k].evidence.slice() }));
  }

  /* =====================================================================
     changeevidence block
     ===================================================================== */

  function initEvidence(root, config) {
    const blockId = nextBlockId();
    if (config.title) root.appendChild(htmlEl("div", "cc-title", config.title));

    if (config.task === "icons") {
      initIcons(root, config);
      return;
    }

    const generated = !config.scenarios;
    const kinds = EVIDENCE_ORDER.concat(config.noneOption ? ["none"] : []);
    const state = { seed: config.seed >>> 0, scenarios: [], choices: [], answerShown: false };

    const question = htmlEl("div", "cc-question",
      "What evidence of a chemical change can be seen in each picture?");
    root.appendChild(question);
    const grid = htmlEl("div", "cc-scenes");
    grid.style.setProperty("--cc-columns", config.columns);
    root.appendChild(grid);

    const controls = htmlEl("div", "cc-controls cc-noprint");
    const btnCheck = button("Check", "cc-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Start again");
    const btnNew = button("New set");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    controls.append(btnCheck);
    if (!config.noSolution) controls.append(btnAnswer);
    controls.append(btnReset);
    if (config.dynamic && generated) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    const feedback = makeFeedback(root);
    root.append(controls, feedback);
    root.appendChild(htmlEl("div", "cc-instructions cc-noprint",
      "Choose all the evidence you can see under each picture, then press Check." +
      (config.dynamic && generated ? " Press New set for different pictures." : "")));

    const cells = [];

    function build() {
      const rnd = makeRandom(state.seed);
      state.scenarios = generated ? makeScenarios(config, rnd)
        : config.scenarios.map(s => Object.assign({}, s, { evidence: s.evidence.slice() }));
      state.choices = state.scenarios.map(() => new Set());
      state.answerShown = false;
      grid.textContent = "";
      cells.length = 0;
      state.scenarios.forEach((sc, i) => {
        const letter = config.noLabels ? "" : (LETTERS[i] || String(i + 1));
        const cell = htmlEl("div", "cc-scene");
        const head = htmlEl("div", "cc-scene-name");
        if (letter) head.appendChild(htmlEl("span", "cc-scene-letter", letter));
        head.appendChild(document.createTextNode(sc.name));
        cell.appendChild(head);
        cell.appendChild(drawScenario(sc, blockId + "-s" + i));
        const chips = htmlEl("div", "cc-chips");
        const entry = { cell: cell, chips: [], mark: null, explain: null, letter: letter };
        kinds.forEach(kind => {
          const chip = button("", "cc-chip");
          chip.dataset.value = kind;
          chip.setAttribute("aria-pressed", "false");
          chip.appendChild(iconSvg(kind, "cc-chip-icon"));
          chip.appendChild(htmlEl("span", "cc-chip-text", EVIDENCE[kind].label));
          chip.addEventListener("click", () => toggle(i, kind));
          chips.appendChild(chip);
          entry.chips.push(chip);
        });
        cell.appendChild(chips);
        entry.mark = htmlEl("div", "cc-mark cc-noprint");
        entry.mark.setAttribute("aria-live", "polite");
        cell.appendChild(entry.mark);
        entry.explain = htmlEl("div", "cc-explain");
        cell.appendChild(entry.explain);
        grid.appendChild(cell);
        cells.push(entry);
      });
      feedback.set("", "");
      refresh();
    }

    function refresh() {
      cells.forEach((entry, i) => {
        entry.chips.forEach(chip => {
          const on = state.choices[i].has(chip.dataset.value);
          chip.classList.toggle("cc-chip-on", on);
          chip.setAttribute("aria-pressed", on ? "true" : "false");
          chip.disabled = state.answerShown;
        });
      });
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown;
    }

    function toggle(i, kind) {
      if (state.answerShown) return;
      const set = state.choices[i];
      if (set.has(kind)) set.delete(kind);
      else {
        if (kind === "none") set.clear();
        else set.delete("none");
        set.add(kind);
      }
      cells[i].cell.classList.remove("cc-right", "cc-wrong");
      cells[i].mark.textContent = "";
      refresh();
    }

    function answerSet(sc) {
      return new Set(sc.evidence.length ? sc.evidence : (config.noneOption ? ["none"] : []));
    }

    function check() {
      let right = 0, blank = 0;
      state.scenarios.forEach((sc, i) => {
        const entry = cells[i];
        const chosen = state.choices[i];
        const want = answerSet(sc);
        entry.cell.classList.remove("cc-right", "cc-wrong");
        if (!chosen.size) { blank++; entry.mark.textContent = ""; return; }
        const extra = [...chosen].filter(k => !want.has(k));
        const missing = [...want].filter(k => !chosen.has(k));
        const ok = !extra.length && !missing.length;
        if (ok) right++;
        entry.cell.classList.add(ok ? "cc-right" : "cc-wrong");
        entry.mark.textContent = ok ? "✓ Correct" : extra.length ? "✗ Try again"
          : "✗ There is more evidence to find";
      });
      const total = state.scenarios.length;
      if (right === total) {
        feedback.set("All " + total + " correct.", "good");
        announceComplete(root, "check", "changeevidence");
      } else {
        feedback.set(right + " out of " + total + " correct." +
          (blank ? " " + blank + " picture" + (blank > 1 ? "s have" : " has") + " no answer yet." : ""),
          right ? "info" : "bad");
      }
    }

    function showAnswer() {
      state.scenarios.forEach((sc, i) => {
        state.choices[i] = answerSet(sc);
        cells[i].cell.classList.remove("cc-right", "cc-wrong");
        cells[i].mark.textContent = "";
        cells[i].explain.textContent = evidenceText(sc) + (sc.explain ? " " + sc.explain : "");
      });
      state.answerShown = true;
      feedback.set("The answers are shown. Press Start again to have another go" +
        (config.dynamic && generated ? ", or New set for different pictures." : "."), "info");
      refresh();
      announceComplete(root, "answer", "changeevidence");
    }

    function startAgain() {
      state.choices = state.scenarios.map(() => new Set());
      state.answerShown = false;
      cells.forEach(entry => {
        entry.cell.classList.remove("cc-right", "cc-wrong");
        entry.mark.textContent = "";
        entry.explain.textContent = "";
      });
      feedback.set("", "");
      refresh();
    }

    async function savePng() {
      const SCALE = 2, M = 30, PICW = 260, GAP = 36;
      const n = state.scenarios.length;
      const cols = Math.max(1, Math.min(config.columns, n));
      const rows = Math.ceil(n / cols);
      const contentW = cols * PICW + (cols - 1) * GAP;
      const ctx0 = document.createElement("canvas").getContext("2d");
      const info = state.scenarios.map((sc, i) => {
        const svg = cells[i].cell.querySelector("svg.cc-scene-svg");
        const vb = svg.getAttribute("viewBox").split(" ").map(Number);
        const picH = PICW * vb[3] / vb[2];
        ctx0.font = "bold 16px " + FONT;
        const name = wrapText(ctx0, (cells[i].letter ? cells[i].letter + "  " : "") + sc.name, PICW);
        ctx0.font = "15px " + FONT;
        const chosen = EVIDENCE_ORDER.concat(["none"]).filter(k => state.choices[i].has(k))
          .map(k => EVIDENCE[k].label);
        const answer = wrapText(ctx0, "Evidence: " + chosen.join(", "), PICW);
        const explain = state.answerShown ? wrapText(ctx0, cells[i].explain.textContent, PICW) : [];
        return { svg: svg, picH: picH, name: name, answer: answer, chosen: chosen.length, explain: explain };
      });
      const rowH = [];
      for (let r = 0; r < rows; r++) {
        const part = info.slice(r * cols, r * cols + cols);
        rowH.push(Math.max(...part.map(p =>
          p.name.length * 20 + 6 + p.picH + 12 + Math.max(2, p.answer.length) * 26 +
          (p.explain.length ? p.explain.length * 19 + 8 : 0))));
      }
      ctx0.font = "bold 18px " + FONT;
      const qLines = wrapText(ctx0, question.textContent, contentW);
      const titleH = config.title ? 38 : 0;
      const qH = qLines.length * 24 + 10;
      const width = contentW + 2 * M;
      const height = M + titleH + qH + rowH.reduce((a, b) => a + b, 0) + (rows - 1) * GAP + M;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * SCALE);
      canvas.height = Math.round(height * SCALE);
      const ctx = canvas.getContext("2d");
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.textBaseline = "middle";
      let y = M;
      if (config.title) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 22px " + FONT;
        ctx.fillText(config.title, M, y + 14);
        y += titleH;
      }
      ctx.fillStyle = "#111827";
      ctx.font = "bold 18px " + FONT;
      qLines.forEach((t, k) => ctx.fillText(t, M, y + 11 + k * 24));
      y += qH;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (i >= n) break;
          const p = info[i];
          const x = M + c * (PICW + GAP);
          let py = y;
          ctx.fillStyle = "#111827";
          ctx.font = "bold 16px " + FONT;
          p.name.forEach((t, k) => ctx.fillText(t, x, py + 10 + k * 20));
          py += p.name.length * 20 + 6;
          ctx.drawImage(await svgImage(p.svg, PICW, p.picH), x, py, PICW, p.picH);
          ctx.strokeStyle = "#e2e8f0";
          ctx.lineWidth = 1;
          ctx.strokeRect(x, py, PICW, p.picH);
          py += p.picH + 12;
          ctx.font = "15px " + FONT;
          if (p.chosen) {
            ctx.fillStyle = "#111827";
            p.answer.forEach((t, k) => ctx.fillText(t, x, py + 12 + k * 26));
            py += p.answer.length * 26;
          } else {
            ctx.fillStyle = "#111827";
            ctx.fillText("Evidence:", x, py + 12);
            ctx.strokeStyle = "#111827";
            ctx.beginPath(); ctx.moveTo(x + 72, py + 20); ctx.lineTo(x + PICW, py + 20); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, py + 46); ctx.lineTo(x + PICW, py + 46); ctx.stroke();
            py += 52;
          }
          ctx.fillStyle = "#1e3a8a";
          p.explain.forEach((t, k) => ctx.fillText(t, x, py + 12 + k * 19));
        }
        y += rowH[r] + GAP;
      }
      downloadCanvas(canvas, config.title, "evidence of chemical change");
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      build();
    });
    btnPrint.addEventListener("click", () => printBlock(root));
    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      savePng().catch(error => {
        console.error("changeevidence: could not save the picture", error);
        feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });
    root._ccState = state;          // used by tests
    build();
  }

  // reference set of icons, e.g. for a revision sheet
  function initIcons(root, config) {
    const grid = htmlEl("div", "cc-icons");
    grid.style.setProperty("--cc-columns", config.columns);
    config.icons.forEach(kind => {
      const card = htmlEl("div", "cc-icon-card");
      card.appendChild(iconSvg(kind, "cc-icon-big"));
      card.appendChild(htmlEl("div", "cc-icon-name", EVIDENCE[kind].label));
      if (!config.noDescriptions) card.appendChild(htmlEl("div", "cc-icon-about", EVIDENCE[kind].about));
      grid.appendChild(card);
    });
    root.appendChild(grid);
    const controls = htmlEl("div", "cc-controls cc-noprint");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    root.appendChild(controls);
    const feedback = makeFeedback(root);
    root.appendChild(feedback);

    async function savePng() {
      const SCALE = 2, M = 30, CARD = 190, GAP = 22, ICON = 90;
      const n = config.icons.length;
      const cols = Math.max(1, Math.min(config.columns, n));
      const rows = Math.ceil(n / cols);
      const contentW = cols * CARD + (cols - 1) * GAP;
      const ctx0 = document.createElement("canvas").getContext("2d");
      ctx0.font = "14px " + FONT;
      const about = config.icons.map(k => config.noDescriptions ? [] : wrapText(ctx0, EVIDENCE[k].about, CARD - 20));
      const rowH = [];
      for (let r = 0; r < rows; r++) {
        const most = Math.max(0, ...about.slice(r * cols, r * cols + cols).map(a => a.length));
        rowH.push(16 + ICON + 34 + most * 18 + 14);
      }
      const titleH = config.title ? 40 : 0;
      const width = contentW + 2 * M;
      const height = M + titleH + rowH.reduce((a, b) => a + b, 0) + (rows - 1) * GAP + M;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * SCALE);
      canvas.height = Math.round(height * SCALE);
      const ctx = canvas.getContext("2d");
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.textBaseline = "middle";
      let y = M;
      if (config.title) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 22px " + FONT;
        ctx.fillText(config.title, M, y + 14);
        y += titleH;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (i >= n) break;
          const kind = config.icons[i];
          const x = M + c * (CARD + GAP);
          ctx.strokeStyle = "#cbd5e1";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x, y, CARD, rowH[r]);
          ctx.drawImage(await svgImage(iconSvg(kind), ICON, ICON), x + (CARD - ICON) / 2, y + 16, ICON, ICON);
          ctx.textAlign = "center";
          ctx.fillStyle = "#111827";
          ctx.font = "bold 17px " + FONT;
          ctx.fillText(EVIDENCE[kind].label, x + CARD / 2, y + 16 + ICON + 18);
          ctx.fillStyle = "#334155";
          ctx.font = "14px " + FONT;
          about[i].forEach((t, k) => ctx.fillText(t, x + CARD / 2, y + 16 + ICON + 42 + k * 18));
          ctx.textAlign = "left";
        }
        y += rowH[r] + GAP;
      }
      downloadCanvas(canvas, config.title, "evidence of chemical change");
    }

    btnPrint.addEventListener("click", () => printBlock(root));
    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      savePng().catch(error => {
        console.error("changeevidence: could not save the picture", error);
        feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });
  }

  window.ChemChange.register(root => root.classList.contains("cc-evidence"), initEvidence);
})();
