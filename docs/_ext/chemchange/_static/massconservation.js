/* massconservation - a reaction on a balance, before and after, in an open
   or a sealed container, with particle diagrams that count the atoms on
   the balance and in the air.  Students predict and/or explain the reading.

   Part of the chemchange extension: chemchange-common.js must be loaded
   first (chemchange.py loads the files in the right order). */
(function () {
  "use strict";

  const {
    BOX, LETTERS, ATOM_SIZE, FONT, svgEl, htmlEl,
    button, capitalise, listWords, makeRandom, hashText, wrapText,
    svgImage, downloadCanvas, printBlock, announceComplete, makeFeedback, ELEMENTS,
    elementsIn, pretty, shapeOf, placeAtoms, makePainter, nextBlockId,
    I,
  } = window.ChemChange;

  /* =====================================================================
     massconservation: conservation of mass
     A reaction on a balance, before and after.  In an open container a gas
     that is made escapes (the mass goes down) or oxygen from the air joins
     on (the mass goes up).  In a sealed container nothing gets in or out,
     so the mass stays the same.  Particle diagrams count the atoms on the
     balance and in the air.
     Must match MASS_REACTIONS in chemchange.py
     ===================================================================== */

  const MASS_REACTIONS = {
    "marble-acid": {
      name: "Marble chips in hydrochloric acid",
      equation: "calcium carbonate + hydrochloric acid → calcium chloride + water + carbon dioxide",
      kind: "chemical", gas: "out", gasName: "carbon dioxide", gasFormula: "CO2",
      before: [I("CaCO3", 2, "solid"), I("HCl", 4, "liquid")],
      after: [I("CaCl2", 2, "liquid"), I("H2O", 2, "liquid"), I("CO2", 2, "gas")],
      vessel: "beaker", liquid: "#e0f2fe", extra: "chips", extraColour: "#e5e7eb",
      start: [130, 190], change: [0.6, 1.2], made: "calcium chloride, water and carbon dioxide",
    },
    "magnesium-acid": {
      name: "Magnesium ribbon in hydrochloric acid",
      equation: "magnesium + hydrochloric acid → magnesium chloride + hydrogen",
      kind: "chemical", gas: "out", gasName: "hydrogen", gasFormula: "H2",
      before: [I("Mg", 2, "solid"), I("HCl", 4, "liquid")],
      after: [I("MgCl2", 2, "liquid"), I("H2", 2, "gas")],
      vessel: "beaker", liquid: "#e0f2fe", extra: "ribbon", extraColour: "#a1a1aa",
      start: [120, 180], change: [0.04, 0.12], made: "magnesium chloride and hydrogen",
    },
    "peroxide": {
      name: "Hydrogen peroxide breaking down (with a catalyst)",
      equation: "hydrogen peroxide → water + oxygen",
      kind: "chemical", gas: "out", gasName: "oxygen", gasFormula: "O2",
      before: [I("H2O2", 4, "liquid")],
      after: [I("H2O", 4, "liquid"), I("O2", 2, "gas")],
      vessel: "beaker", liquid: "#e0f2fe", extra: "powder", extraColour: "#1f2937",
      start: [120, 180], change: [0.3, 0.8], made: "water and oxygen",
    },
    "silver-chloride": {
      name: "Silver nitrate solution added to salt water",
      equation: "silver nitrate + sodium chloride → silver chloride + sodium nitrate",
      kind: "chemical", gas: null,
      before: [I("AgNO3", 2, "liquid"), I("NaCl", 2, "liquid")],
      after: [I("AgCl", 2, "solid"), I("NaNO3", 2, "liquid")],
      vessel: "beaker", liquid: "#e0f2fe", extra: "liquid", extraColour: "#e0f2fe",
      ppt: "#f8fafc", pptName: "white",
      start: [130, 190], change: [0, 0], made: "silver chloride and sodium nitrate",
    },
    "lead-iodide": {
      name: "Lead nitrate solution added to potassium iodide solution",
      equation: "lead nitrate + potassium iodide → lead iodide + potassium nitrate",
      kind: "chemical", gas: null,
      before: [I("Pb(NO3)2", 1, "liquid"), I("KI", 2, "liquid")],
      after: [I("PbI2", 1, "solid"), I("KNO3", 2, "liquid")],
      vessel: "beaker", liquid: "#e0f2fe", extra: "liquid", extraColour: "#e0f2fe",
      ppt: "#facc15", pptName: "yellow",
      start: [130, 190], change: [0, 0], made: "lead iodide and potassium nitrate",
    },
    "magnesium-burning": {
      name: "Magnesium ribbon burning",
      equation: "magnesium + oxygen → magnesium oxide",
      kind: "chemical", gas: "in", gasName: "oxygen", gasFormula: "O2", gasItem: I("O2", 2, "gas"),
      metal: "magnesium", product: "magnesium oxide",
      before: [I("Mg", 4, "solid")], after: [I("MgO", 4, "solid")],
      vessel: "crucible", contents: "ribbon", contentsColour: "#a1a1aa", productColour: "#f8fafc",
      start: [25, 40], change: [0.15, 0.35], made: "magnesium oxide",
    },
    "steel-wool": {
      name: "Steel wool burning",
      equation: "iron + oxygen → iron oxide",
      kind: "chemical", gas: "in", gasName: "oxygen", gasFormula: "O2", gasItem: I("O2", 3, "gas"),
      metal: "iron", product: "iron oxide",
      before: [I("Fe", 4, "solid")], after: [I("Fe2O3", 2, "solid")],
      vessel: "mat", contents: "wool", contentsColour: "#a8a29e", productColour: "#44403c",
      start: [30, 60], change: [0.2, 0.5], made: "iron oxide",
    },
    "salt-dissolving": {
      name: "Salt dissolving in water",
      equation: "salt + water → salt water (a physical change)",
      kind: "physical", gas: null,
      before: [I("NaCl", 3, "solid"), I("H2O", 6, "liquid")],
      after: [I("NaCl", 3, "liquid"), I("H2O", 6, "liquid")],
      vessel: "beaker", liquid: "#e0f2fe", extra: "salt", extraColour: "#ffffff",
      start: [120, 180], change: [0, 0],
      physical: "The salt dissolved: the same particles are there, now spread through the water.",
    },
    "ice-melting": {
      name: "Ice melting",
      equation: "ice → liquid water (a physical change)",
      kind: "physical", gas: null,
      before: [I("H2O", 8, "solid")], after: [I("H2O", 8, "liquid")],
      vessel: "beaker", ice: true, liquid: "#e0f2fe",
      start: [110, 170], change: [0, 0],
      physical: "The ice melted: the same water molecules are there, just moving more freely.",
    },
  };
  const MASS_KEYS = Object.keys(MASS_REACTIONS);

  const MASS_REASONS = {
    escaped: "A gas was made and escaped into the air",
    joined: "Atoms from the air joined on",
    none: "No atoms got in or out",
    destroyed: "Atoms were destroyed in the reaction",
    made: "New atoms were made in the reaction",
  };
  const MASS_CHANGES = [["up", "Goes up"], ["same", "Stays the same"], ["down", "Goes down"]];
  const CHANGE_WORDS = { up: "went up", same: "stayed the same", down: "went down" };

  function fmtMass(value) {
    return value.toFixed(2) + " g";
  }

  function countAtoms(items) {
    const out = {};
    items.forEach(item => elementsIn(item.f).forEach(el => { out[el] = (out[el] || 0) + item.n; }));
    return out;
  }

  function totalAtoms(items) {
    return items.reduce((sum, item) => sum + elementsIn(item.f).length * item.n, 0);
  }

  function containerWords(card) {
    const r = card.r;
    if (card.container === "balloon") return { short: "Flask with a balloon", the: "the flask and balloon" };
    if (card.container === "sealed") return { short: "Sealed flask", the: "the sealed flask" };
    if (r.vessel === "crucible") return { short: "Open crucible", the: "the open crucible" };
    if (r.vessel === "mat") return { short: "Open heatproof mat", the: "the open mat" };
    return { short: "Open beaker", the: "the open beaker" };
  }

  // works out what happens for one reaction in one container
  function computeCard(card) {
    const r = card.r;
    const sealed = card.container !== "open";
    const copy = list => list.map(i => ({ f: i.f, n: i.n, s: i.s }));
    card.items = { bc: copy(r.before), ba: [], ac: copy(r.after), aa: [] };
    if (r.gas === "in") {
      if (sealed) card.items.bc.push(Object.assign({}, r.gasItem));
      else card.items.ba.push(Object.assign({}, r.gasItem));
    } else if (r.gas === "out" && !sealed) {
      card.items.aa = card.items.ac.filter(i => i.f === r.gasFormula);
      card.items.ac = card.items.ac.filter(i => i.f !== r.gasFormula);
    }
    card.air = !sealed && !!r.gas;
    card.change = card.air ? (r.gas === "out" ? "down" : "up") : "same";
    card.reason = card.change === "down" ? "escaped" : card.change === "up" ? "joined" : "none";
    const delta = card.change === "same" ? 0 : card.delta;
    card.mass1 = Math.round((card.mass0 + (card.change === "up" ? delta : -delta)) * 100) / 100;
    return card;
  }

  function makeMassCard(spec, rnd) {
    const r = MASS_REACTIONS[spec.key];
    const mass0 = spec.mass != null ? spec.mass
      : Math.round(rnd.between(r.start[0], r.start[1]) * 100) / 100;
    let delta = spec.change != null ? spec.change
      : Math.round(rnd.between(r.change[0], r.change[1]) * 100) / 100;
    if (r.gas && delta < 0.01) delta = 0.01;
    return computeCard({
      key: spec.key, r: r, name: spec.name || r.name, container: spec.container || "open",
      mass0: mass0, delta: delta, explain: spec.explain || "",
    });
  }

  // a mixed set: the same gas reaction open and sealed (side by side), a
  // reaction with no gas, and one where oxygen joins on, then random ones
  function makeMassSet(config, rnd) {
    const keys = config.reactionKeys && config.reactionKeys.length ? config.reactionKeys : MASS_KEYS;
    const containers = config.containers && config.containers.length ? config.containers : ["open", "sealed"];
    const R = MASS_REACTIONS;
    const outs = keys.filter(k => R[k].gas === "out");
    const ins = keys.filter(k => R[k].gas === "in");
    const nones = keys.filter(k => !R[k].gas);
    const chemNones = nones.filter(k => R[k].kind === "chemical");
    const hasOpen = containers.includes("open");
    const closed = containers.filter(c => c !== "open");
    const pickContainer = key => {
      const allowed = containers.filter(c => c !== "balloon" || R[key].gas === "out");
      return rnd.pick(allowed.length ? allowed : containers);
    };
    const units = [];
    if (outs.length) {
      const k = rnd.pick(outs);
      if (hasOpen && closed.length) units.push([[k, "open"], [k, rnd.pick(closed)]]);
      else units.push([[k, pickContainer(k)]]);
    }
    if (nones.length) {
      const k = rnd.pick(chemNones.length ? chemNones : nones);
      units.push([[k, hasOpen ? "open" : pickContainer(k)]]);
    }
    if (ins.length) {
      const k = rnd.pick(ins);
      units.push([[k, hasOpen ? "open" : pickContainer(k)]]);
    }
    const specs = [];
    rnd.shuffle(units).forEach(unit => unit.forEach(([k, c]) => specs.push({ key: k, container: c })));
    const used = new Set(specs.map(s => s.key + "|" + s.container));
    for (let tries = 0; specs.length < config.count && tries < 200; tries++) {
      const k = rnd.pick(keys);
      const c = pickContainer(k);
      if (used.has(k + "|" + c) && tries < 150) continue;
      used.add(k + "|" + c);
      specs.push({ key: k, container: c });
    }
    return specs.slice(0, config.count);
  }

  /* ----- the picture: the reaction on a balance, before and after ----- */

  const MASS_W = 470, MASS_H = 246, MASS_SIDE = 270;

  function massBalance(svg, x0, reading) {
    svgEl("rect", { x: x0 + 22, y: 186, width: 156, height: 7, rx: 2, fill: "#94a3b8",
      stroke: "#334155", "stroke-width": 1.5 }, svg);
    svgEl("rect", { x: x0 + 92, y: 193, width: 16, height: 6, fill: "#64748b" }, svg);
    svgEl("path", { d: "M" + (x0 + 14) + " 240L" + (x0 + 22) + " 199H" + (x0 + 178) + "L" + (x0 + 186) + " 240Z",
      fill: "#e2e8f0", stroke: "#334155", "stroke-width": 2, "stroke-linejoin": "round" }, svg);
    svgEl("rect", { x: x0 + 40, y: 205, width: 120, height: 29, rx: 3, fill: "#14532d",
      stroke: "#0f172a", "stroke-width": 1.5 }, svg);
    const text = svgEl("text", { x: x0 + 100, y: 220, fill: "#bbf7d0", "font-size": 19,
      "font-weight": 700, "font-family": "'Courier New', Courier, monospace",
      "text-anchor": "middle", "dominant-baseline": "central" }, svg);
    text.textContent = reading;
    return text;
  }

  function massClip(svg, uid, d) {
    const defs = svgEl("defs", {}, svg);
    const clip = svgEl("clipPath", { id: uid }, defs);
    svgEl("path", { d: d }, clip);
    return svgEl("g", { "clip-path": "url(#" + uid + ")" }, svg);
  }

  function massBubbles(g, rnd, x0, x1, y0, y1, n) {
    for (let k = 0; k < n; k++) {
      svgEl("circle", { cx: rnd.between(x0, x1).toFixed(1), cy: rnd.between(y0, y1).toFixed(1),
        r: rnd.between(1.6, 3.6).toFixed(1), fill: "#dbeafe", stroke: "#2563eb", "stroke-width": 1 }, g);
    }
  }

  function massPieces(g, kind, colour, cx, cy, rnd, spread) {
    const w = spread || 16;
    if (kind === "chips") {
      for (let k = 0; k < 5; k++) {
        svgEl("ellipse", { cx: (cx + rnd.between(-w, w)).toFixed(1), cy: (cy + rnd.between(-3, 2)).toFixed(1),
          rx: rnd.between(3.5, 5.5).toFixed(1), ry: rnd.between(2.6, 3.8).toFixed(1),
          fill: colour, stroke: "#64748b", "stroke-width": 1 }, g);
      }
    } else if (kind === "ribbon") {
      svgEl("path", { d: "M" + (cx - w) + " " + cy + "q4 -8 8 0t8 0t8 0t8 0", fill: "none",
        stroke: colour, "stroke-width": 3, "stroke-linecap": "round" }, g);
    } else if (kind === "powder") {
      svgEl("path", { d: "M" + (cx - w * 0.7) + " " + (cy + 2) + "Q" + cx + " " + (cy - 7) + " " +
        (cx + w * 0.7) + " " + (cy + 2) + "Z", fill: colour, stroke: "#111827", "stroke-width": 0.8 }, g);
    } else if (kind === "salt") {
      for (let k = 0; k < 14; k++) {
        const s = rnd.between(2.2, 3.4);
        svgEl("rect", { x: (cx + rnd.between(-w * 0.8, w * 0.8)).toFixed(1),
          y: (cy - rnd.between(0, 6)).toFixed(1), width: s.toFixed(1), height: s.toFixed(1),
          fill: colour, stroke: "#94a3b8", "stroke-width": 0.7 }, g);
      }
    } else if (kind === "wool") {
      for (let k = 0; k < 16; k++) {
        svgEl("ellipse", { cx: (cx + rnd.between(-w, w)).toFixed(1), cy: (cy + rnd.between(-w * 0.55, w * 0.4)).toFixed(1),
          rx: rnd.between(4, 9).toFixed(1), ry: rnd.between(2, 5).toFixed(1),
          transform: "rotate(" + rnd.int(0, 180) + " " + cx + " " + cy + ")",
          fill: "none", stroke: colour, "stroke-width": 1.3 }, g);
      }
    }
  }

  function massGasArrows(svg, cx, top, label, down) {
    const g = svgEl("g", { "class": down ? "cc-mass-wisp cc-mass-wisp-in" : "cc-mass-wisp" }, svg);
    [-18, 0, 18].forEach((dx, k) => {
      const x = cx + dx;
      const y0 = down ? top - 48 : top - 6, y1 = down ? top - 8 : top - 50;
      svgEl("path", { d: "M" + x + " " + y0 + "q-5 " + ((y1 - y0) / 4) + " 0 " + ((y1 - y0) / 2) +
        "t0 " + ((y1 - y0) / 2), fill: "none", stroke: "#64748b", "stroke-width": 2,
        "stroke-linecap": "round", opacity: 0.85, style: "animation-delay:" + (k * 0.35) + "s" }, g);
      const tip = down ? 1 : -1;
      svgEl("path", { d: "M" + (x - 4) + " " + (y1 - tip * 6) + "L" + x + " " + y1 + "L" + (x + 4) + " " + (y1 - tip * 6),
        fill: "none", stroke: "#64748b", "stroke-width": 2, "stroke-linecap": "round",
        "stroke-linejoin": "round", style: "animation-delay:" + (k * 0.35) + "s" }, g);
    });
    const text = svgEl("text", { x: cx, y: down ? top - 54 : top - 56, "font-size": 15, "font-weight": 700,
      fill: "#334155", "text-anchor": "middle", "font-family": FONT }, svg);
    text.textContent = label;
  }

  function massGlassShine(svg, x, y, h) {
    svgEl("rect", { x: x, y: y, width: 4, height: h, rx: 2, fill: "#ffffff", opacity: 0.7 }, svg);
  }

  // one side (before or after) of the picture
  function drawMassSide(svg, card, after, x0, uid, rnd) {
    const r = card.r;
    const sealed = card.container !== "open";
    const gasLabel = pretty(r.gasFormula || "");
    const stroke = { fill: "none", stroke: "#334155", "stroke-width": 3,
      "stroke-linejoin": "round", "stroke-linecap": "round" };

    if (r.vessel === "beaker" && !sealed) {
      const side = !!r.extra;
      const cx = x0 + (side ? 80 : 100);
      const inside = "M" + (cx - 42) + " 100V186H" + (cx + 42) + "V100Z";
      const g = massClip(svg, uid + "-in", inside);
      svgEl("path", { d: inside, fill: "#f8fafc", opacity: 0.6 }, g);
      const liquidTop = r.ice && !after ? null : 140;
      if (liquidTop) {
        svgEl("rect", { x: cx - 44, y: liquidTop, width: 88, height: 50,
          fill: (after && r.ppt) ? "#f1f5f9" : r.liquid, opacity: 0.85 }, g);
        svgEl("line", { x1: cx - 42, y1: liquidTop, x2: cx + 42, y2: liquidTop, stroke: "#64748b",
          "stroke-width": 1.2, opacity: 0.7 }, g);
      }
      if (r.ice && !after) {
        [[-24, 172], [2, 174], [24, 170], [-12, 154], [12, 155]].forEach(([dx, y]) =>
          svgEl("rect", { x: cx + dx - 11, y: y - 11, width: 22, height: 22, rx: 4,
            fill: "#e0f2fe", stroke: "#60a5fa", "stroke-width": 1.4, opacity: 0.95 }, g));
      }
      if (after) {
        if (r.ppt) {
          svgEl("path", { d: "M" + (cx - 42) + " 186V176Q" + cx + " 168 " + (cx + 42) + " 176V186Z",
            fill: r.ppt, stroke: "#94a3b8", "stroke-width": 1 }, g);
          for (let k = 0; k < 18; k++) {
            svgEl("circle", { cx: (cx + rnd.between(-38, 38)).toFixed(1), cy: rnd.between(146, 172).toFixed(1),
              r: rnd.between(0.9, 1.8).toFixed(1), fill: r.ppt, stroke: "#94a3b8", "stroke-width": 0.5 }, g);
          }
        }
        if (r.extra === "chips") massPieces(g, "chips", r.extraColour, cx, 182, rnd, 22);
        if (r.extra === "ribbon") massPieces(g, "ribbon", r.extraColour, cx - 8, 180, rnd, 10);
        if (r.extra === "powder") massPieces(g, "powder", r.extraColour, cx, 184, rnd, 14);
        if (r.gas === "out") massBubbles(g, rnd, cx - 36, cx + 36, 146, 182, 12);
      }
      massGlassShine(svg, cx - 37, 110, 54);
      svgEl("path", Object.assign({ d: "M" + (cx - 46) + " 96L" + (cx - 42) + " 100V186H" + (cx + 42) +
        "V100L" + (cx + 46) + " 96" }, stroke), svg);
      if (side) {
        const sx = x0 + 150;
        if (r.extra === "liquid") {
          const ins = "M" + (sx - 15) + " 146V186H" + (sx + 15) + "V146Z";
          const sg = massClip(svg, uid + "-side", ins);
          if (!after) svgEl("rect", { x: sx - 16, y: 158, width: 32, height: 30, fill: r.extraColour, opacity: 0.9 }, sg);
          svgEl("path", Object.assign({ d: "M" + (sx - 18) + " 143L" + (sx - 15) + " 146V186H" + (sx + 15) +
            "V146L" + (sx + 18) + " 143", "stroke-width": 2.4 }, stroke, { "stroke-width": 2.4 }), svg);
        } else {
          svgEl("path", { d: "M" + (sx - 22) + " 180Q" + sx + " 190 " + (sx + 22) + " 180", fill: "#f8fafc",
            stroke: "#334155", "stroke-width": 2.2, "stroke-linecap": "round" }, svg);
          if (!after) massPieces(svg, r.extra, r.extraColour, sx, 180, rnd, 12);
        }
      }
      if (after && card.air && r.gas === "out") massGasArrows(svg, cx, 96, gasLabel + " escapes");
      return;
    }

    if (!sealed && (r.vessel === "crucible" || r.vessel === "mat")) {
      const cx = x0 + 100;
      if (r.vessel === "crucible") {
        const inside = "M" + (cx - 30) + " 146L" + (cx - 20) + " 186H" + (cx + 20) + "L" + (cx + 30) + " 146Z";
        svgEl("path", { d: inside, fill: "#f1f5f9" }, svg);
        const g = massClip(svg, uid + "-in", inside);
        if (after) {
          svgEl("path", { d: "M" + (cx - 22) + " 186V176Q" + cx + " 160 " + (cx + 22) + " 176V186Z",
            fill: r.productColour, stroke: "#64748b", "stroke-width": 1.2 }, g);
          for (let k = 0; k < 8; k++) {
            svgEl("circle", { cx: (cx + rnd.between(-14, 14)).toFixed(1), cy: rnd.between(172, 183).toFixed(1),
              r: 0.9, fill: "#94a3b8" }, g);
          }
        } else {
          massPieces(g, "ribbon", r.contentsColour, cx - 16, 176, rnd, 16);
          massPieces(g, "ribbon", r.contentsColour, cx - 12, 168, rnd, 12);
        }
        svgEl("path", Object.assign({ d: inside }, stroke, { "stroke-width": 2.6 }), svg);
        if (after) massGasArrows(svg, cx, 142, gasLabel + " from the air", true);
      } else {
        svgEl("rect", { x: cx - 58, y: 178, width: 116, height: 8, rx: 2, fill: "#57534e",
          stroke: "#292524", "stroke-width": 1 }, svg);
        massPieces(svg, "wool", after ? r.productColour : r.contentsColour, cx, 160, rnd, 26);
        if (after) {
          for (let k = 0; k < 10; k++) {
            svgEl("circle", { cx: (cx + rnd.between(-22, 22)).toFixed(1), cy: rnd.between(148, 172).toFixed(1),
              r: 1.6, fill: "#7c2d12" }, svg);
          }
          massGasArrows(svg, cx, 134, gasLabel + " from the air", true);
        }
      }
      return;
    }

    // a sealed flask (with a stopper or a balloon)
    const cx = x0 + 100;
    const inside = "M" + (cx - 9) + " 84V116L" + (cx - 45) + " 180Q" + (cx - 47) + " 186 " + (cx - 40) +
      " 186H" + (cx + 40) + "Q" + (cx + 47) + " 186 " + (cx + 45) + " 180L" + (cx + 9) + " 116V84Z";
    const g = massClip(svg, uid + "-in", inside);
    svgEl("path", { d: inside, fill: "#f8fafc", opacity: 0.6 }, g);
    const liquidReaction = r.vessel === "beaker";
    if (liquidReaction && !(r.ice && !after)) {
      svgEl("rect", { x: cx - 50, y: 158, width: 100, height: 32,
        fill: (after && r.ppt) ? "#f1f5f9" : r.liquid, opacity: 0.85 }, g);
      svgEl("line", { x1: cx - 40, y1: 158, x2: cx + 40, y2: 158, stroke: "#64748b",
        "stroke-width": 1.2, opacity: 0.7 }, g);
    }
    if (r.ice && !after) {
      [[-22, 176], [2, 177], [24, 176], [-6, 158]].forEach(([dx, y]) =>
        svgEl("rect", { x: cx + dx - 9, y: y - 9, width: 18, height: 18, rx: 3,
          fill: "#e0f2fe", stroke: "#60a5fa", "stroke-width": 1.4 }, g));
    }
    if (!liquidReaction) {
      // burning in a sealed flask (heated from outside)
      if (after) {
        svgEl("path", { d: "M" + (cx - 24) + " 186V180Q" + cx + " 168 " + (cx + 24) + " 180V186Z",
          fill: r.productColour, stroke: "#94a3b8", "stroke-width": 1 }, g);
      } else if (r.contents === "wool") {
        massPieces(g, "wool", r.contentsColour, cx, 172, rnd, 16);
      } else {
        massPieces(g, "ribbon", r.contentsColour, cx - 16, 180, rnd, 16);
      }
    }
    if (after && liquidReaction) {
      if (r.ppt) {
        svgEl("path", { d: "M" + (cx - 44) + " 186V178Q" + cx + " 170 " + (cx + 44) + " 178V186Z",
          fill: r.ppt, stroke: "#94a3b8", "stroke-width": 1 }, g);
      }
      if (r.extra === "chips") massPieces(g, "chips", r.extraColour, cx - 14, 182, rnd, 10);
      if (r.extra === "ribbon") massPieces(g, "ribbon", r.extraColour, cx - 22, 181, rnd, 10);
      if (r.extra === "powder") massPieces(g, "powder", r.extraColour, cx - 14, 184, rnd, 12);
      if (r.gas === "out") {
        massBubbles(g, rnd, cx - 34, cx + 34, 162, 182, 9);
        // the gas is still in the flask
        for (let k = 0; k < 12; k++) {
          const y = rnd.between(92, 150);
          const half = y < 116 ? 6 : 6 + (y - 116) * 0.55;
          svgEl("circle", { cx: (cx + rnd.between(-half, half)).toFixed(1), cy: y.toFixed(1), r: 1.5,
            fill: "#64748b", opacity: 0.8 }, g);
        }
      }
    }
    // the small tube of the second reactant, tipped over to start the reaction
    if (liquidReaction && r.extra) {
      if (!after) {
        const tube = "M" + (cx + 14) + " 128V172A6 6 0 0 0 " + (cx + 26) + " 172V128";
        const tg = massClip(svg, uid + "-tube", tube + "Z");
        svgEl("rect", { x: cx + 12, y: 128, width: 16, height: 52, fill: "#ffffff" }, tg);
        if (r.extra === "liquid") svgEl("rect", { x: cx + 12, y: 150, width: 16, height: 30, fill: r.extraColour }, tg);
        else massPieces(tg, r.extra, r.extraColour, cx + 20, 174, rnd, 3);
        svgEl("path", Object.assign({ d: tube }, stroke, { "stroke-width": 1.8 }), svg);
      } else {
        svgEl("path", { d: "M" + (cx - 12) + " 168H" + (cx + 20) + "A6 6 0 0 1 " + (cx + 20) + " 180H" + (cx - 12),
          fill: "#ffffff", stroke: "#334155", "stroke-width": 1.8, "stroke-linejoin": "round" }, svg);
      }
    }
    massGlassShine(svg, cx - 6, 90, 22);
    svgEl("path", Object.assign({ d: "M" + (cx - 9) + " 84V116L" + (cx - 45) + " 180Q" + (cx - 47) + " 186 " +
      (cx - 40) + " 186H" + (cx + 40) + "Q" + (cx + 47) + " 186 " + (cx + 45) + " 180L" + (cx + 9) + " 116V84" }, stroke), svg);
    if (card.container === "balloon") {
      const inflated = after && r.gas === "out";
      if (inflated) {
        svgEl("path", { d: "M" + (cx - 8) + " 84L" + (cx - 10) + " 70Q" + cx + " 66 " + (cx + 10) + " 70L" + (cx + 8) + " 84Z",
          fill: "#f87171", stroke: "#7f1d1d", "stroke-width": 1.4 }, svg);
        svgEl("circle", { cx: cx, cy: 44, r: 27, fill: "#f87171", stroke: "#7f1d1d", "stroke-width": 1.6 }, svg);
        svgEl("ellipse", { cx: cx - 9, cy: 34, rx: 6, ry: 9, fill: "#ffffff", opacity: 0.35 }, svg);
      } else {
        svgEl("path", { d: "M" + (cx - 10) + " 86Q" + (cx - 12) + " 70 " + (cx + 4) + " 66Q" + (cx + 26) + " 62 " +
          (cx + 30) + " 76Q" + (cx + 26) + " 86 " + (cx + 10) + " 86Z",
          fill: "#f87171", stroke: "#7f1d1d", "stroke-width": 1.4 }, svg);
      }
      svgEl("rect", { x: cx - 11, y: 82, width: 22, height: 6, rx: 2, fill: "#b91c1c" }, svg);
    } else {
      svgEl("path", { d: "M" + (cx - 13) + " 72H" + (cx + 13) + "L" + (cx + 10) + " 92H" + (cx - 10) + "Z",
        fill: "#92400e", stroke: "#451a03", "stroke-width": 1.4, "stroke-linejoin": "round" }, svg);
    }
  }

  function drawMassScene(card, uid, afterReading) {
    const svg = svgEl("svg", { "class": "cc-mass-scene", viewBox: "0 0 " + MASS_W + " " + MASS_H,
      role: "img", "aria-label": card.name + ", " + containerWords(card).short.toLowerCase() +
        ", on a balance before and after the reaction" });
    const rnd = makeRandom(hashText(card.key + "|" + card.container));
    [["Before", 100], ["After", MASS_SIDE + 100]].forEach(([word, x]) => {
      const t = svgEl("text", { x: x, y: 15, "font-size": 18, "font-weight": 700, fill: "#334155",
        "text-anchor": "middle", "font-family": FONT }, svg);
      t.textContent = word;
    });
    drawMassSide(svg, card, false, 0, uid + "-b", rnd);
    drawMassSide(svg, card, true, MASS_SIDE, uid + "-a", rnd);
    svgEl("line", { x1: 208, y1: 140, x2: 252, y2: 140, stroke: "#334155", "stroke-width": 3 }, svg);
    svgEl("polygon", { points: "264,140 250,132 250,148", fill: "#334155" }, svg);
    const texts = {
      before: massBalance(svg, 0, fmtMass(card.mass0)),
      after: massBalance(svg, MASS_SIDE, afterReading),
    };
    return { svg: svg, texts: texts };
  }

  /* ----- particles: on the balance, and in the air ----- */

  const AIR_W = 192, AIR_H = 70;

  function layoutAir(items, sizing, rnd) {
    const placed = [], groups = [];
    const shapes = [];
    items.forEach(item => { for (let n = 0; n < item.n; n++) shapes.push(shapeOf(item.f, sizing)); });
    shapes.forEach(shape => {
      for (let t = 0; t < 600; t++) {
        const x = rnd.between(shape.reach, AIR_W - shape.reach);
        const y = rnd.between(Math.min(shape.reach, AIR_H / 2), Math.max(AIR_H - shape.reach, AIR_H / 2));
        const atoms = placeAtoms(shape, x, y, rnd() * Math.PI * 2);
        const inside = atoms.every(a => a.x - a.r >= 1 && a.x + a.r <= AIR_W - 1 &&
          a.y - a.r >= 1 && a.y + a.r <= AIR_H - 1);
        const free = atoms.every(a => placed.every(b => Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + 3));
        if (inside && free) {
          placed.push(...atoms);
          groups.push(atoms);
          return;
        }
      }
    });
    return groups;
  }

  function drawMassParticles(card, painter, sizing, rnd) {
    const top = 20;
    const airH = card.air ? 120 : 0;
    const H = top + airH + BOX;
    const svg = svgEl("svg", { "class": "cc-mass-psvg", viewBox: "0 0 " + MASS_W + " " + H,
      role: "img", "aria-label": "Particle diagrams before and after" });
    painter.addPatterns(svg);
    [["Before", 0, card.items.bc, card.items.ba], ["After", MASS_SIDE, card.items.ac, card.items.aa]]
      .forEach(([word, x0, onBalance, inAir]) => {
        const t = svgEl("text", { x: x0 + 100, y: 14, "font-size": 17, "font-weight": 700, fill: "#334155",
          "text-anchor": "middle", "font-family": FONT }, svg);
        t.textContent = word;
        if (card.air) {
          svgEl("rect", { x: x0 + 1.5, y: top + 1.5, width: 197, height: 98, rx: 8, fill: "#f8fafc",
            stroke: "#94a3b8", "stroke-width": 1.5, "stroke-dasharray": "6 4" }, svg);
          const label = svgEl("text", { x: x0 + 9, y: top + 14, "font-size": 13, "font-weight": 700,
            fill: "#64748b", "font-family": FONT }, svg);
          label.textContent = "In the air";
          if (!inAir.length) {
            const none = svgEl("text", { x: x0 + 100, y: top + 58, "font-size": 13, fill: "#94a3b8",
              "text-anchor": "middle", "font-family": FONT }, svg);
            none.textContent = "(none of these atoms)";
          }
          const g = svgEl("g", { transform: "translate(" + (x0 + 4) + "," + (top + 24) + ")" }, svg);
          layoutAir(inAir, sizing, rnd).forEach(atoms => {
            const pg = svgEl("g", { "class": "cc-particle" }, g);
            atoms.forEach(atom => painter.drawAtom(pg, atom));
          });
          // which way the atoms moved
          const leaving = word === "After" && card.r.gas === "out";
          const joining = word === "Before" && card.r.gas === "in";
          if (leaving || joining) {
            const ax = x0 + 100, y0 = top + 103, y1 = top + 118;
            const head = leaving ? y0 : y1;
            const tail = leaving ? y1 : y0;
            svgEl("line", { x1: ax, y1: tail, x2: ax, y2: head + (leaving ? 4 : -4), stroke: "#334155",
              "stroke-width": 2 }, svg);
            svgEl("polygon", { points: (ax - 5) + "," + (head + (leaving ? 6 : -6)) + " " + ax + "," + head + " " +
              (ax + 5) + "," + (head + (leaving ? 6 : -6)), fill: "#334155" }, svg);
            const note = svgEl("text", { x: ax + 9, y: top + 115, "font-size": 12.5, fill: "#334155",
              "font-family": FONT }, svg);
            note.textContent = leaving ? "escaped" : "will join on";
          }
        }
        const box = painter.drawBox(onBalance, "liquid", sizing, rnd, word + " on the balance");
        box.setAttribute("class", "cc-mass-box");
        box.setAttribute("x", x0);
        box.setAttribute("y", top + airH);
        box.setAttribute("width", BOX);
        box.setAttribute("height", BOX);
        svg.appendChild(box);
        if (card.air) {
          const label = svgEl("text", { x: x0 + 9, y: top + airH + 16, "font-size": 13, "font-weight": 700,
            fill: "#64748b", "font-family": FONT }, svg);
          label.textContent = "On the balance";
        }
      });
    const mid = top + airH + BOX / 2;
    svgEl("line", { x1: 210, y1: mid, x2: 250, y2: mid, stroke: "#334155", "stroke-width": 3 }, svg);
    svgEl("polygon", { points: "262," + mid + " 248," + (mid - 8) + " 248," + (mid + 8), fill: "#334155" }, svg);
    return svg;
  }

  function massTally(card) {
    const it = card.items;
    const counts = [countAtoms(it.bc), countAtoms(it.ba), countAtoms(it.ac), countAtoms(it.aa)];
    const elements = [];
    [it.bc, it.ba, it.ac, it.aa].forEach(list => list.forEach(item =>
      elementsIn(item.f).forEach(el => { if (!elements.includes(el)) elements.push(el); })));
    const cols = card.air ? [0, 1, 2, 3] : [0, 2];
    const heads = card.air
      ? ["Before: on the balance", "Before: in the air", "After: on the balance", "After: in the air"]
      : ["Before", "After"];
    const rows = elements.map(el => [capitalise(ELEMENTS[el].name)].concat(cols.map(c => counts[c][el] || 0)));
    const totals = ["Total"].concat(cols.map(c => Object.values(counts[c]).reduce((a, b) => a + b, 0)));
    const onB = totalAtoms(it.bc), onA = totalAtoms(it.ac);
    const allB = onB + totalAtoms(it.ba), allA = onA + totalAtoms(it.aa);
    const summary = card.air
      ? "On the balance: " + onB + " atoms before and " + onA + " after. Counting the air too: " +
        allB + " before and " + allA + " after."
      : "On the balance: " + onB + " atoms before and " + onA + " after.";
    return { heads: ["Atoms of"].concat(heads), rows: rows, totals: totals, summary: summary };
  }

  function massTallyTable(tally) {
    const wrap = htmlEl("div", "cc-mass-tally");
    const table = htmlEl("table", "cc-mass-table");
    const thead = htmlEl("thead");
    const hr = htmlEl("tr");
    tally.heads.forEach(h => hr.appendChild(htmlEl("th", "", h)));
    thead.appendChild(hr);
    const tbody = htmlEl("tbody");
    tally.rows.concat([tally.totals]).forEach((row, k) => {
      const tr = htmlEl("tr", k === tally.rows.length ? "cc-mass-total" : "");
      row.forEach((cell, c) => tr.appendChild(htmlEl(c ? "td" : "th", "", String(cell))));
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    wrap.append(table, htmlEl("div", "cc-mass-summary", tally.summary));
    return wrap;
  }

  function explainMass(card) {
    const r = card.r;
    const it = card.items;
    const onB = totalAtoms(it.bc), onA = totalAtoms(it.ac);
    const allB = onB + totalAtoms(it.ba), allA = onA + totalAtoms(it.aa);
    const where = containerWords(card).the;
    let text;
    if (card.change === "down") {
      text = "The mass went down by " + fmtMass(card.delta) + ". " + capitalise(r.gasName) +
        " gas was made and escaped from " + where + " into the air, so its atoms were no longer on the balance (" +
        onB + " atoms before, " + onA + " after). No atoms were destroyed: counting the atoms in the air too, there are " +
        allB + " before and " + allA + " after.";
    } else if (card.change === "up") {
      text = "The mass went up by " + fmtMass(card.delta) + ". Oxygen atoms from the air joined onto the " + r.metal +
        " to make " + r.product + ", so there are more atoms on the balance after (" + onA + ") than before (" + onB +
        "). No atoms were made: counting the oxygen from the air too, there are " + allB + " before and " + allA + " after.";
    } else if (r.gas === "out") {
      text = "The mass stayed the same. " + capitalise(r.gasName) + " gas was made, but it was trapped in " +
        (card.container === "balloon" ? "the balloon" : "the sealed flask") + ", so no atoms got out (" +
        onB + " atoms before and " + onA + " after).";
    } else if (r.gas === "in") {
      text = "The mass stayed the same. The oxygen that joined onto the " + r.metal +
        " was already inside the sealed flask, so no atoms got in or out (" + onB + " atoms before and " + onA + " after).";
    } else if (r.kind === "physical") {
      text = "The mass stayed the same. " + r.physical + " No atoms got in or out (" + onB +
        " atoms before and " + onA + " after).";
    } else {
      text = "The mass stayed the same. No gas was made, so no atoms got in or out. The atoms rearranged to make " +
        r.made + (r.ppt ? " (a " + r.pptName + " precipitate formed)" : "") + ", but there are " + onB +
        " atoms before and " + onA + " after.";
    }
    return text + (card.explain ? " " + card.explain : "");
  }

  function massHint(card, reason) {
    if (reason === "destroyed" || reason === "made") {
      return "✗ Atoms are never made or destroyed in a reaction. Count them before and after.";
    }
    const r = card.r;
    if (card.reason === "escaped") {
      return reason === "joined" ? "✗ Atoms joining on would make the mass go up."
        : "✗ The mass went down, so something left the beaker.";
    }
    if (card.reason === "joined") {
      return reason === "escaped" ? "✗ Atoms leaving would make the mass go down."
        : "✗ The mass went up, so something came in.";
    }
    if (reason === "escaped") {
      return r.gas === "out" ? "✗ A gas was made, but could it get out of " +
        (card.container === "balloon" ? "the balloon?" : "the sealed flask?")
        : "✗ Was a gas made in this " + (r.kind === "physical" ? "change?" : "reaction?");
    }
    return r.gas === "in" ? "✗ The oxygen was already inside the sealed flask." : "✗ Could anything get in from the air?";
  }

  function massQuestion(card) {
    return "Why did the mass " + { up: "go up", same: "stay the same", down: "go down" }[card.change] + "?";
  }

  function initMass(root, config) {
    const blockId = nextBlockId();
    const sizing = {
      unit: typeof config.size === "number" ? config.size : (ATOM_SIZE[config.size] || ATOM_SIZE.medium),
      equal: false,
      minRel: config.symbols ? 0.8 : 0,
      spread: !!config.symbols,
    };
    const painter = makePainter(config, blockId);
    const generated = !config.scenarios;
    const task = config.task;
    const keywords = config.keywords || [];
    const reasonKeys = config.noMisconceptions ? ["escaped", "joined", "none"]
      : ["escaped", "joined", "none", "destroyed", "made"];
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { seed: config.seed >>> 0, cards: [], answerShown: false };

    /* ----- page structure ----- */
    if (config.title) root.appendChild(htmlEl("div", "cc-title", config.title));
    const question = htmlEl("div", "cc-question");
    if (task === "predict") {
      question.textContent = "What will the balance show after the reaction, and why?";
    } else if (task === "explain") {
      question.textContent = "Each reaction was done on a balance. Why did the mass change, or stay the same?";
    }
    if (task !== "none") root.appendChild(question);
    const keyRow = htmlEl("div", "cc-key");
    if (config.key !== "none") root.appendChild(keyRow);
    const grid = htmlEl("div", "cc-mass-cards");
    grid.style.setProperty("--cc-columns", config.columns);
    root.appendChild(grid);

    let explainBox = null, textarea = null, printText = null, wordMark = null, model = null;
    if (config.explain && task !== "none") {
      explainBox = htmlEl("div", "cc-explainbox");
      const prompt = htmlEl("label", "cc-explain-prompt", config.explain);
      textarea = htmlEl("textarea", "cc-textarea cc-noprint");
      textarea.rows = 3;
      textarea.id = blockId + "-explain";
      prompt.htmlFor = textarea.id;
      printText = htmlEl("div", "cc-print-lines");
      wordMark = htmlEl("div", "cc-word-mark cc-noprint");
      wordMark.setAttribute("aria-live", "polite");
      model = htmlEl("div", "cc-model");
      textarea.addEventListener("input", () => {
        printText.textContent = textarea.value;
        wordMark.textContent = "";
        wordMark.className = "cc-word-mark cc-noprint";
      });
      explainBox.append(prompt, textarea, printText, wordMark, model);
      root.appendChild(explainBox);
    }

    const controls = htmlEl("div", "cc-controls cc-noprint");
    const btnCheck = button("Check", "cc-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Start again");
    const btnNew = button(generated ? "New set" : "Redraw");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    btnPng.title = "Save the reactions as a picture";
    if (task !== "none") {
      controls.append(btnCheck);
      if (!config.noSolution) controls.append(btnAnswer);
      controls.append(btnReset);
    } else if (config.particles === "answer" && !config.noSolution) {
      btnAnswer.textContent = "Show the atoms";
      controls.append(btnAnswer, btnReset);
    }
    if (config.dynamic) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    const feedback = makeFeedback(root);
    root.append(controls, feedback);
    const instructions = htmlEl("div", "cc-instructions cc-noprint");
    root.appendChild(instructions);

    const entries = [];

    function particlesVisible(entry) {
      if (config.particles === "none") return false;
      if (config.particles === "always") return true;
      return state.answerShown || entry.solved;
    }

    function setInstructions() {
      let text = "";
      if (task === "predict") {
        text = "For each reaction, choose what happens to the mass and the reason, then press Check to see the balance.";
      } else if (task === "explain") {
        text = "Choose the reason for each reading on the balance, then press Check.";
      }
      if (text && explainBox) text = text.replace(", then", ", write your explanation, then");
      if (config.toggle) text += (text ? " " : "") + "Use Seal it / Open it to change the container.";
      if (config.dynamic) text += (text ? " " : "") + "Press " + btnNew.textContent + " for " +
        (generated ? "different reactions." : "new readings.");
      instructions.textContent = text;
    }

    function updateKey() {
      const lists = [];
      entries.forEach(entry => {
        if (particlesVisible(entry)) {
          const it = entry.card.items;
          lists.push(it.bc, it.ba, it.ac, it.aa);
        }
      });
      const all = [];
      state.cards.forEach(card => { const it = card.items; all.push(it.bc, it.ba, it.ac, it.aa); });
      painter.chooseFills(all);       // the same colours whatever is showing
      const shown = [];
      lists.forEach(items => items.forEach(item => elementsIn(item.f).forEach(el => {
        if (!shown.includes(el)) shown.push(el);
      })));
      painter.drawKey(keyRow, shown);
      root._ccKeyElements = shown;
    }

    function renderCard(i) {
      const entry = entries[i];
      const card = entry.card;
      const cell = entry.cell;
      cell.textContent = "";
      cell.className = "cc-mass-card";
      const uid = blockId + "-" + i + "-" + (entry.version = (entry.version || 0) + 1);
      const head = htmlEl("div", "cc-rx-head");
      if (card.letter) head.appendChild(htmlEl("span", "cc-pair-letter", card.letter));
      head.appendChild(htmlEl("span", "cc-rx-name", card.name));
      head.appendChild(htmlEl("span", "cc-mass-container cc-mass-" + card.container, containerWords(card).short));
      cell.appendChild(head);
      if (!config.noEquation) cell.appendChild(htmlEl("div", "cc-mass-eq", card.r.equation));
      const hidden = task === "predict" && !entry.revealed && !state.answerShown;
      const scene = drawMassScene(card, uid, hidden ? "– – –" : fmtMass(card.mass1));
      entry.texts = scene.texts;
      cell.appendChild(scene.svg);

      entry.question = htmlEl("div", "cc-mass-q");
      entry.changeButtons = [];
      entry.reasonButtons = [];
      if (task !== "none") {
        cell.appendChild(entry.question);
        if (task === "predict") {
          const row = htmlEl("div", "cc-mass-changes");
          row.appendChild(htmlEl("span", "cc-mass-label", "The mass:"));
          MASS_CHANGES.forEach(([value, label]) => {
            const b = button(label, "cc-chip cc-mass-choice");
            b.dataset.value = value;
            b.addEventListener("click", () => {
              if (entry.locked || state.answerShown) return;
              entry.change = entry.change === value ? null : value;
              clearMark(entry);
              refresh();
            });
            row.appendChild(b);
            entry.changeButtons.push(b);
          });
          cell.appendChild(row);
        }
        const reasons = htmlEl("div", "cc-mass-reasons");
        reasons.appendChild(htmlEl("span", "cc-mass-label", "Reason:"));
        reasonKeys.forEach(key => {
          const b = button(MASS_REASONS[key], "cc-chip cc-mass-reason");
          b.dataset.value = key;
          b.addEventListener("click", () => {
            if (entry.solved || state.answerShown) return;
            entry.reason = entry.reason === key ? null : key;
            clearMark(entry);
            refresh();
          });
          reasons.appendChild(b);
          entry.reasonButtons.push(b);
        });
        cell.appendChild(reasons);
        entry.mark = htmlEl("div", "cc-mark cc-noprint");
        entry.mark.setAttribute("aria-live", "polite");
        cell.appendChild(entry.mark);
      } else {
        entry.mark = null;
      }
      entry.particles = htmlEl("div", "cc-mass-particles");
      cell.appendChild(entry.particles);
      entry.explainEl = htmlEl("div", "cc-explain");
      cell.appendChild(entry.explainEl);
      if (config.toggle) {
        const t = button(card.container === "open" ? "Seal it" : "Open it", "cc-mass-toggle cc-noprint");
        t.title = card.container === "open" ? "Do the same reaction in a sealed flask"
          : "Do the same reaction in an open container";
        t.addEventListener("click", () => {
          card.container = card.container === "open" ? (entry.sealedAs || "sealed") : "open";
          if (card.container !== "open") entry.sealedAs = card.container;
          computeCard(card);
          entry.change = entry.reason = null;
          entry.locked = entry.revealed = entry.solved = false;
          renderCard(i);
          updateKey();
          refresh();
          feedback.set("", "");
        });
        cell.appendChild(t);
      }
      drawParticles(entry);
    }

    function drawParticles(entry) {
      entry.particles.textContent = "";
      if (!particlesVisible(entry)) return;
      const rnd = makeRandom((state.seed ^ hashText(entry.card.key + entry.card.container)) >>> 0);
      entry.particles.appendChild(drawMassParticles(entry.card, painter, sizing, rnd));
      if (!config.noTally) entry.particles.appendChild(massTallyTable(massTally(entry.card)));
    }

    function build(keep) {
      const setRnd = makeRandom(state.seed);
      const massRnd = makeRandom((state.seed ^ 0x2545f491) >>> 0);
      const specs = generated ? makeMassSet(config, setRnd) : config.scenarios;
      state.cards = specs.map(spec => makeMassCard(spec, massRnd));
      state.cards.forEach((card, i) => { card.letter = config.noLabels ? "" : (LETTERS[i] || String(i + 1)); });
      state.answerShown = false;
      grid.textContent = "";
      entries.length = 0;
      state.cards.forEach((card, i) => {
        const cell = htmlEl("div", "cc-mass-card");
        grid.appendChild(cell);
        entries.push({ card: card, cell: cell, change: null, reason: null,
          locked: false, revealed: false, solved: false });
      });
      updateKey();
      entries.forEach((e, i) => renderCard(i));
      feedback.set("", "");
      if (model) model.textContent = "";
      setInstructions();
      refresh();
    }

    function clearMark(entry) {
      entry.cell.classList.remove("cc-right", "cc-wrong");
      if (entry.mark) entry.mark.textContent = "";
    }

    function refresh() {
      entries.forEach(entry => {
        const card = entry.card;
        entry.changeButtons.forEach(b => {
          const on = b.dataset.value === entry.change;
          b.classList.toggle("cc-chip-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.disabled = entry.locked || state.answerShown;
        });
        entry.reasonButtons.forEach(b => {
          const on = b.dataset.value === entry.reason;
          b.classList.toggle("cc-chip-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.disabled = entry.solved || state.answerShown;
        });
        const known = task === "explain" || entry.revealed || state.answerShown;
        entry.question.textContent = known ? massQuestion(card) : "What will happen to the mass?";
      });
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown;
      if (textarea) textarea.disabled = state.answerShown;
    }

    function showReading(entry, animate) {
      const node = entry.texts.after;
      const card = entry.card;
      if (!animate || reduceMotion || card.mass1 === card.mass0) {
        node.textContent = fmtMass(card.mass1);
        return;
      }
      const t0 = performance.now(), from = card.mass0, to = card.mass1, time = 1100;
      node.textContent = fmtMass(from);
      const step = now => {
        const k = Math.min(1, (now - t0) / time);
        const eased = 1 - Math.pow(1 - k, 3);
        node.textContent = fmtMass(from + (to - from) * eased);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    function checkExplanation() {
      if (!textarea) return true;
      const text = textarea.value.trim().toLowerCase();
      if (!text) {
        wordMark.textContent = "Write your explanation in the box.";
        wordMark.className = "cc-word-mark cc-noprint cc-word-bad";
        return false;
      }
      const missing = keywords.filter(word => {
        const stem = word.toLowerCase().replace(/s$/, "");
        return !new RegExp("\\b" + stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(text);
      });
      if (missing.length) {
        wordMark.textContent = "Use the word" + (missing.length > 1 ? "s " : " ") +
          listWords(missing.map(w => "“" + w + "”")) + " in your explanation.";
        wordMark.className = "cc-word-mark cc-noprint cc-word-bad";
        return false;
      }
      wordMark.textContent = (keywords.length
        ? "✓ Your explanation uses the word" + (keywords.length > 1 ? "s " : " ") +
          listWords(keywords.map(w => "“" + w + "”")) + "."
        : "✓ Explanation written.") + " Compare it with the answer when it is shown.";
      wordMark.className = "cc-word-mark cc-noprint cc-word-good";
      return true;
    }

    function check() {
      let solved = 0, predictedRight = 0, predicted = 0, missing = 0;
      entries.forEach(entry => {
        const card = entry.card;
        clearMark(entry);
        const marks = [];
        if (task === "predict" && !entry.locked) {
          if (!entry.change) {
            missing++;
            return;
          }
          entry.locked = true;
          entry.revealed = true;
          showReading(entry, true);
        }
        if (task === "predict") {
          predicted++;
          if (entry.change === card.change) {
            predictedRight++;
            marks.push("✓ Prediction right: the mass " + CHANGE_WORDS[card.change] + ".");
          } else {
            marks.push("✗ Prediction: the mass " + CHANGE_WORDS[card.change] + ".");
          }
        }
        if (entry.solved) {
          solved++;
          marks.push("✓ Reason correct.");
        } else if (!entry.reason) {
          marks.push("Now choose the reason.");
          if (task === "explain") missing++;
        } else if (entry.reason === card.reason) {
          entry.solved = true;
          solved++;
          marks.push("✓ Reason correct.");
          entry.explainEl.textContent = explainMass(card);
          drawParticles(entry);
        } else {
          marks.push(massHint(card, entry.reason));
        }
        if (entry.reason || entry.solved || task === "predict") {
          entry.cell.classList.add(entry.solved ? "cc-right" : "cc-wrong");
        }
        entry.mark.textContent = marks.join(" ");
      });
      updateKey();
      const total = entries.length;
      let text;
      if (task === "predict" && !predicted) {
        feedback.set("Choose what happens to the mass for at least one reaction first.", "bad");
        refresh();
        return;
      }
      if (solved === total) {
        text = task === "predict"
          ? "All " + total + " reasons are correct. Your predictions: " + predictedRight + " out of " + total + " right."
          : "All " + total + " correct.";
      } else {
        text = solved + " out of " + total + " reasons correct.";
        if (task === "predict") text += " Predictions so far: " + predictedRight + " out of " + predicted + " right.";
        if (missing) text += " " + missing + " reaction" + (missing > 1 ? "s have" : " has") + " no answer yet.";
      }
      feedback.set(text, solved === total ? "good" : (solved ? "info" : "bad"));
      const wordsOk = checkExplanation();
      if (solved === total && wordsOk) announceComplete(root, "check", "massconservation");
      else if (solved === total && textarea) feedback.set(text + " Now finish your explanation.", "info");
      refresh();
    }

    function modelAnswer() {
      return "Answer: Atoms are not made or destroyed in a reaction, so the total mass stays the same. " +
        "The mass on the balance only changes if atoms get out (a gas escapes from an open container, so the mass goes down) " +
        "or get in (oxygen from the air joins on, so the mass goes up). In a sealed container nothing can get in or out, " +
        "so the mass stays the same.";
    }

    function showAnswer() {
      state.answerShown = true;
      entries.forEach(entry => {
        const card = entry.card;
        clearMark(entry);
        if (task === "predict") {
          if (!entry.revealed) showReading(entry, true);
          entry.revealed = true;
          entry.change = card.change;
          entry.locked = true;
        }
        if (task !== "none") entry.reason = card.reason;
        entry.explainEl.textContent = explainMass(card);
        drawParticles(entry);
      });
      if (model) model.textContent = modelAnswer();
      updateKey();
      feedback.set(task === "none" ? "" : "The answers are shown. Press Start again to have another go" +
        (config.dynamic && generated ? ", or New set for different reactions." : "."), task === "none" ? "" : "info");
      refresh();
      if (task !== "none") announceComplete(root, "answer", "massconservation");
    }

    function startAgain() {
      state.answerShown = false;
      entries.forEach((entry, i) => {
        entry.change = entry.reason = null;
        entry.locked = entry.revealed = entry.solved = false;
        renderCard(i);
      });
      if (textarea) {
        textarea.value = "";
        printText.textContent = "";
        wordMark.textContent = "";
        model.textContent = "";
      }
      updateKey();
      feedback.set("", "");
      refresh();
    }

    /* ----- Save PNG ----- */
    async function savePng() {
      const SCALE = 2, M = 30, CW = MASS_W, GAP = 40;
      const n = entries.length;
      const cols = Math.max(1, Math.min(config.columns, n));
      const rows = Math.ceil(n / cols);
      const contentW = cols * CW + (cols - 1) * GAP;
      const ctx0 = document.createElement("canvas").getContext("2d");
      // work out each card's pieces and height
      const plans = entries.map(entry => {
        const card = entry.card;
        const p = { entry: entry, h: 0 };
        ctx0.font = "bold 17px " + FONT;
        p.nameLines = wrapText(ctx0, (card.letter ? card.letter + "  " : "") + card.name +
          " (" + containerWords(card).short.toLowerCase() + ")", CW);
        ctx0.font = "14px " + FONT;
        p.eqLines = config.noEquation ? [] : wrapText(ctx0, card.r.equation, CW);
        p.lines = [];
        if (task !== "none") {
          p.question = entry.question.textContent;
          if (task === "predict") {
            p.lines.push("The mass: " + (entry.change ? MASS_CHANGES.find(c => c[0] === entry.change)[1].toLowerCase()
              : "goes up  /  stays the same  /  goes down"));
          }
          p.lines.push("Reason: " + (entry.reason ? MASS_REASONS[entry.reason] : ""));
        }
        p.particles = entry.particles.querySelector("svg.cc-mass-psvg");
        p.tally = p.particles && !config.noTally ? massTally(card) : null;
        ctx0.font = "14px " + FONT;
        p.explain = entry.explainEl.textContent ? wrapText(ctx0, entry.explainEl.textContent, CW) : [];
        p.h = p.nameLines.length * 22 + p.eqLines.length * 18 + 6 + MASS_H + 8 +
          (p.question ? 24 : 0) + p.lines.length * 28 +
          (p.particles ? 8 + CW * p.particles.viewBox.baseVal.height / MASS_W : 0) +
          (p.tally ? 10 + (p.tally.rows.length + 2) * 20 + 20 : 0) +
          (p.explain.length ? 8 + p.explain.length * 18 : 0);
        return p;
      });
      const rowH = [];
      for (let r = 0; r < rows; r++) rowH.push(Math.max(...plans.slice(r * cols, r * cols + cols).map(p => p.h)));
      const keyEls = root._ccKeyElements || [];
      const showKey = config.key !== "none" && keyEls.length;
      ctx0.font = "bold 18px " + FONT;
      const questionLines = task !== "none" ? wrapText(ctx0, question.textContent, contentW) : [];
      ctx0.font = "16px " + FONT;
      const promptLines = explainBox ? wrapText(ctx0, config.explain, contentW) : [];
      const written = textarea && textarea.value.trim() ? wrapText(ctx0, textarea.value.trim(), contentW) : [];
      ctx0.font = "15px " + FONT;
      const modelLines = model && model.textContent ? wrapText(ctx0, model.textContent, contentW) : [];
      const explainH = explainBox ? 20 + promptLines.length * 22 + Math.max(3, written.length) * 30 +
        (modelLines.length ? modelLines.length * 19 + 10 : 0) : 0;
      const titleH = config.title ? 38 : 0;
      const qH = questionLines.length ? questionLines.length * 24 + 8 : 0;
      const keyH = showKey ? 40 * Math.ceil(keyEls.length / Math.max(1, Math.floor(contentW / 190))) : 0;
      const width = contentW + 2 * M;
      const height = M + titleH + qH + keyH + rowH.reduce((a, b) => a + b, 0) + (rows - 1) * GAP + explainH + M;

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * SCALE);
      canvas.height = Math.round(height * SCALE);
      const ctx = canvas.getContext("2d");
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      let y = M;
      if (config.title) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 22px " + FONT;
        ctx.fillText(config.title, M, y + 14);
        y += titleH;
      }
      if (qH) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 18px " + FONT;
        questionLines.forEach((t, k) => ctx.fillText(t, M, y + 11 + k * 24));
        y += qH;
      }
      if (showKey) {
        const per = Math.max(1, Math.floor(contentW / 190));
        for (let k = 0; k < keyEls.length; k++) {
          const kx = M + (k % per) * 190, ky = y + Math.floor(k / per) * 40 + 16;
          ctx.drawImage(await svgImage(painter.keySvg(keyEls[k]), 26, 26), kx, ky - 13, 26, 26);
          ctx.fillStyle = "#334155";
          ctx.font = "16px " + FONT;
          ctx.fillText(painter.keyText(keyEls[k]), kx + 32, ky);
        }
        y += keyH;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (i >= n) break;
          const p = plans[i];
          const x = M + c * (CW + GAP);
          let py = y;
          ctx.textAlign = "left";
          ctx.fillStyle = "#111827";
          ctx.font = "bold 17px " + FONT;
          p.nameLines.forEach(t => { ctx.fillText(t, x, py + 11); py += 22; });
          ctx.fillStyle = "#334155";
          ctx.font = "14px " + FONT;
          p.eqLines.forEach(t => { ctx.fillText(t, x, py + 9); py += 18; });
          py += 6;
          const sceneSvg = p.entry.cell.querySelector("svg.cc-mass-scene");
          ctx.drawImage(await svgImage(sceneSvg, CW, MASS_H), x, py, CW, MASS_H);
          py += MASS_H + 8;
          if (p.question) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 15px " + FONT;
            ctx.fillText(p.question, x, py + 11);
            py += 24;
          }
          p.lines.forEach(t => {
            ctx.fillStyle = "#111827";
            ctx.font = "15px " + FONT;
            ctx.fillText(t, x, py + 10);
            ctx.strokeStyle = "#94a3b8";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x, py + 22); ctx.lineTo(x + CW, py + 22); ctx.stroke();
            py += 28;
          });
          if (p.particles) {
            const ph = CW * p.particles.viewBox.baseVal.height / MASS_W;
            py += 8;
            ctx.drawImage(await svgImage(p.particles, CW, ph), x, py, CW, ph);
            py += ph;
          }
          if (p.tally) {
            py += 10;
            const cw = (CW - 110) / (p.tally.heads.length - 1);
            ctx.font = "bold 12px " + FONT;
            ctx.fillStyle = "#334155";
            p.tally.heads.forEach((h, k) => {
              const tx = k ? x + 110 + (k - 1) * cw + cw / 2 : x;
              ctx.textAlign = k ? "center" : "left";
              ctx.fillText(h.replace("Before: ", "B: ").replace("After: ", "A: "), tx, py + 10);
            });
            py += 20;
            p.tally.rows.concat([p.tally.totals]).forEach((row, ri) => {
              ctx.font = (ri === p.tally.rows.length ? "bold " : "") + "13px " + FONT;
              row.forEach((cell, k) => {
                const tx = k ? x + 110 + (k - 1) * cw + cw / 2 : x;
                ctx.textAlign = k ? "center" : "left";
                ctx.fillText(String(cell), tx, py + 10);
              });
              py += 20;
            });
            ctx.textAlign = "left";
            ctx.font = "13px " + FONT;
            ctx.fillText(p.tally.summary, x, py + 10);
            py += 20;
          }
          if (p.explain.length) {
            py += 8;
            ctx.textAlign = "left";
            ctx.fillStyle = "#1e3a8a";
            ctx.font = "14px " + FONT;
            p.explain.forEach(t => { ctx.fillText(t, x, py + 9); py += 18; });
          }
        }
        y += rowH[r] + GAP;
      }
      if (explainBox) {
        y -= GAP - 20;
        ctx.textAlign = "left";
        ctx.fillStyle = "#111827";
        ctx.font = "bold 16px " + FONT;
        promptLines.forEach((t, k) => ctx.fillText(t, M, y + 10 + k * 22));
        y += promptLines.length * 22;
        const lines = Math.max(3, written.length);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        for (let k = 0; k < lines; k++) {
          const ly = y + 30 + k * 30;
          ctx.beginPath(); ctx.moveTo(M, ly); ctx.lineTo(M + contentW, ly); ctx.stroke();
          if (written[k]) {
            ctx.fillStyle = "#111827";
            ctx.font = "16px " + FONT;
            ctx.fillText(written[k], M + 4, ly - 10);
          }
        }
        y += lines * 30 + 10;
        ctx.fillStyle = "#1e3a8a";
        ctx.font = "15px " + FONT;
        modelLines.forEach((t, k) => ctx.fillText(t, M, y + 12 + k * 19));
      }
      downloadCanvas(canvas, config.title, "conservation of mass");
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      build();
      if (textarea) {
        textarea.value = "";
        printText.textContent = "";
        wordMark.textContent = "";
        model.textContent = "";
      }
    });
    btnPrint.addEventListener("click", () => printBlock(root));
    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      savePng().catch(error => {
        console.error("massconservation: could not save the picture", error);
        feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });
    root._ccState = state;          // used by tests
    root._ccEntries = entries;      // used by tests

    build();
  }

  window.ChemChange.register(root => root.classList.contains("cc-mass"), initMass);
})();
