/* reactiontype - types of reactions (combination, decomposition, combustion,
   precipitation).  Each reaction is shown as a particle diagram, coloured
   blocks or a picture (a flame, or test tubes), or as its word equation.
   Students choose the type and/or build the word equation from word tiles.

   It adds the extra elements and particles it needs (e.g. calcium, NaCl)
   to the shared lists when it loads, so it must load before
   massconservation.js, which uses some of them.

   Part of the chemchange extension: chemchange-common.js must be loaded
   first (chemchange.py loads the files in the right order). */
(function () {
  "use strict";

  const {
    LETTERS, ATOM_SIZE, FONT, svgEl, htmlEl,
    button, capitalise, listWords, makeRandom, hashText, wrapText,
    svgImage, downloadCanvas, printBlock, announceComplete, makeFeedback, ELEMENTS,
    mono, molecule, SPECIES, elementsIn, pretty, DARK,
    isDarkFill, makePainter, arrowSvg, nextBlockId, COLOURS, colourOf,
    vesselGeometry, drawVessel, I,
  } = window.ChemChange;

  /* =====================================================================
     reactiontype: types of reactions
     Must match REACTION_TYPES and BUILTIN_REACTIONS in chemchange.py
     ===================================================================== */

  // extra elements and particles for the reactions (the other directives
  // do not use them, so adding them changes nothing there)
  Object.assign(ELEMENTS, {
    Ca: { name: "calcium",   r: 1.25, fill: "#fecaca" },
    K:  { name: "potassium", r: 1.35, fill: "#c084fc" },
    Ag: { name: "silver",    r: 1.10, fill: "#e5e7eb" },
    Ba: { name: "barium",    r: 1.35, fill: "#0ea5e9" },
    Pb: { name: "lead",      r: 1.20, fill: "#475569" },
    Zn: { name: "zinc",      r: 1.05, fill: "#a5b4fc" },
  });
  DARK.push("#475569");
  Object.assign(SPECIES, {
    S: mono("S"),
    MgO: molecule("Mg", [["O", 0]], null, 0.8),
    CuO: molecule("Cu", [["O", 0]], null, 0.8),
    CaO: molecule("Ca", [["O", 0]], null, 0.8),
    HgO: molecule("Hg", [["O", 0]], null, 0.8),
    FeS: molecule("Fe", [["S", 0]], null, 0.8),
    NaCl: molecule("Na", [["Cl", 0]], null, 0.8),
    CuCO3: molecule("C", [["O", 90], ["O", 210], ["O", 330], ["Cu", 270]], null, 0.9),
    CaCO3: molecule("C", [["O", 90], ["O", 210], ["O", 330], ["Ca", 270]], null, 0.9),
  });

  const RX_TYPES = ["combination", "decomposition", "combustion", "precipitation"];
  const RX_LABEL = { combination: "Combination", decomposition: "Decomposition",
    combustion: "Combustion", precipitation: "Precipitation" };

  // groups of atoms that stay together in a precipitation reaction
  const GROUPS = {
    NO3: { name: "nitrate", fill: "#fb7185" },
    OH: { name: "hydroxide", fill: "#93c5fd" },
    SO4: { name: "sulfate", fill: "#fde047" },
    CO3: { name: "carbonate", fill: "#a8a29e" },
  };
  const LETTER_FILLS = { A: "#60a5fa", B: "#f87171", C: "#4ade80", D: "#facc15" };

  const RX = (type, name, reactants, products, extra) => Object.assign({
    type: type, name: name, reactants: reactants, products: products,
    parts: null, particles: null, colours: null, explain: "" }, extra || {});

  // Must match BUILTIN_REACTIONS in chemchange.py
  const REACTIONS = {
    // combination: A + B -> AB
    "magnesium-oxygen": RX("combination", "Magnesium ribbon heated in oxygen",
      ["magnesium", "oxygen"], ["magnesium oxide"], {
        parts: { r: [["Mg"], ["O"]], p: [["Mg", "O"]] },
        particles: { before: [I("Mg", 6, "solid"), I("O2", 3)], after: [I("MgO", 6, "solid")] },
        explain: "Magnesium burns with a bright light, but two reactants make only one product, so it is a combination reaction." }),
    "iron-sulfur": RX("combination", "Iron and sulfur heated together",
      ["iron", "sulfur"], ["iron sulfide"], {
        parts: { r: [["Fe"], ["S"]], p: [["Fe", "S"]] },
        particles: { before: [I("Fe", 6, "solid"), I("S", 6, "solid")], after: [I("FeS", 6, "solid")] } }),
    "sodium-chlorine": RX("combination", "Sodium metal in chlorine gas",
      ["sodium", "chlorine"], ["sodium chloride"], {
        parts: { r: [["Na"], ["Cl"]], p: [["Na", "Cl"]] },
        particles: { before: [I("Na", 6, "solid"), I("Cl2", 3)], after: [I("NaCl", 6, "solid")] } }),
    "copper-oxygen": RX("combination", "Copper heated in air",
      ["copper", "oxygen"], ["copper oxide"], {
        parts: { r: [["Cu"], ["O"]], p: [["Cu", "O"]] },
        particles: { before: [I("Cu", 6, "solid"), I("O2", 3)], after: [I("CuO", 6, "solid")] } }),
    "hydrogen-oxygen": RX("combination", "Hydrogen and oxygen react",
      ["hydrogen", "oxygen"], ["water"], {
        parts: { r: [["H"], ["O"]], p: [["H", "O"]] },
        particles: { before: [I("H2", 6), I("O2", 3)], after: [I("H2O", 6)] } }),
    "nitrogen-hydrogen": RX("combination", "Nitrogen and hydrogen react",
      ["nitrogen", "hydrogen"], ["ammonia"], {
        parts: { r: [["N"], ["H"]], p: [["N", "H"]] },
        particles: { before: [I("N2", 2), I("H2", 6)], after: [I("NH3", 4)] } }),
    "hydrogen-chlorine": RX("combination", "Hydrogen and chlorine react",
      ["hydrogen", "chlorine"], ["hydrogen chloride"], {
        parts: { r: [["H"], ["Cl"]], p: [["H", "Cl"]] },
        particles: { before: [I("H2", 3), I("Cl2", 3)], after: [I("HCl", 6)] } }),

    // decomposition: AB -> A + B
    "copper-carbonate": RX("decomposition", "Copper carbonate heated strongly",
      ["copper carbonate"], ["copper oxide", "carbon dioxide"], {
        parts: { r: [["Cu", "C", "O"]], p: [["Cu", "O"], ["C", "O"]] },
        particles: { before: [I("CuCO3", 5, "solid")], after: [I("CuO", 5, "solid"), I("CO2", 5)] },
        explain: "The green copper carbonate turns black (copper oxide) and carbon dioxide gas is given off." }),
    "calcium-carbonate": RX("decomposition", "Limestone (calcium carbonate) heated strongly",
      ["calcium carbonate"], ["calcium oxide", "carbon dioxide"], {
        parts: { r: [["Ca", "C", "O"]], p: [["Ca", "O"], ["C", "O"]] },
        particles: { before: [I("CaCO3", 5, "solid")], after: [I("CaO", 5, "solid"), I("CO2", 5)] } }),
    "water-electrolysis": RX("decomposition", "Electricity passed through water",
      ["water"], ["hydrogen", "oxygen"], {
        parts: { r: [["H", "O"]], p: [["H"], ["O"]] },
        particles: { before: [I("H2O", 6, "liquid")], after: [I("H2", 6), I("O2", 3)] } }),
    "mercury-oxide": RX("decomposition", "Mercury oxide heated",
      ["mercury oxide"], ["mercury", "oxygen"], {
        parts: { r: [["Hg", "O"]], p: [["Hg"], ["O"]] },
        particles: { before: [I("HgO", 6, "solid")], after: [I("Hg", 6, "liquid"), I("O2", 3)] } }),
    "sodium-chloride-electrolysis": RX("decomposition", "Electricity passed through melted salt",
      ["sodium chloride"], ["sodium", "chlorine"], {
        parts: { r: [["Na", "Cl"]], p: [["Na"], ["Cl"]] },
        particles: { before: [I("NaCl", 6, "liquid")], after: [I("Na", 6, "liquid"), I("Cl2", 3)] } }),

    // combustion: fuel + oxygen -> carbon dioxide + water
    methane: RX("combustion", "Natural gas (methane) burning in a Bunsen burner",
      ["methane", "oxygen"], ["carbon dioxide", "water"], {
        parts: { r: [["C", "H"], ["O"]], p: [["C", "O"], ["H", "O"]] },
        particles: { before: [I("CH4", 2), I("O2", 4)], after: [I("CO2", 2), I("H2O", 4)] } }),
    propane: RX("combustion", "Propane burning in a barbecue",
      ["propane", "oxygen"], ["carbon dioxide", "water"], {
        parts: { r: [["C", "H"], ["O"]], p: [["C", "O"], ["H", "O"]] } }),
    butane: RX("combustion", "Butane burning in a gas lighter",
      ["butane", "oxygen"], ["carbon dioxide", "water"], {
        parts: { r: [["C", "H"], ["O"]], p: [["C", "O"], ["H", "O"]] } }),
    ethanol: RX("combustion", "Ethanol burning in a spirit burner",
      ["ethanol", "oxygen"], ["carbon dioxide", "water"], {
        parts: { r: [["C", "H", "O"], ["O"]], p: [["C", "O"], ["H", "O"]] } }),
    octane: RX("combustion", "Petrol (octane) burning in a car engine",
      ["octane", "oxygen"], ["carbon dioxide", "water"], {
        parts: { r: [["C", "H"], ["O"]], p: [["C", "O"], ["H", "O"]] } }),
    wax: RX("combustion", "A candle burning",
      ["wax", "oxygen"], ["carbon dioxide", "water"], {
        parts: { r: [["C", "H"], ["O"]], p: [["C", "O"], ["H", "O"]] } }),

    // precipitation: AB + CD -> AD + CB (the first product is the solid)
    "silver-chloride": RX("precipitation", "Silver nitrate solution added to salt water",
      ["silver nitrate", "sodium chloride"], ["silver chloride", "sodium nitrate"], {
        parts: { r: [["Ag", "NO3"], ["Na", "Cl"]], p: [["Ag", "Cl"], ["Na", "NO3"]] },
        colours: { s1: "clear", s2: "clear", ppt: "white" } }),
    "lead-iodide": RX("precipitation", "Lead nitrate solution added to potassium iodide solution",
      ["lead nitrate", "potassium iodide"], ["lead iodide", "potassium nitrate"], {
        parts: { r: [["Pb", "NO3"], ["K", "I"]], p: [["Pb", "I"], ["K", "NO3"]] },
        colours: { s1: "clear", s2: "clear", ppt: "yellow" } }),
    "copper-hydroxide": RX("precipitation", "Sodium hydroxide added to copper sulfate solution",
      ["copper sulfate", "sodium hydroxide"], ["copper hydroxide", "sodium sulfate"], {
        parts: { r: [["Cu", "SO4"], ["Na", "OH"]], p: [["Cu", "OH"], ["Na", "SO4"]] },
        colours: { s1: "pale blue", s2: "clear", ppt: "blue" } }),
    "barium-sulfate": RX("precipitation", "Barium chloride solution added to sodium sulfate solution",
      ["barium chloride", "sodium sulfate"], ["barium sulfate", "sodium chloride"], {
        parts: { r: [["Ba", "Cl"], ["Na", "SO4"]], p: [["Ba", "SO4"], ["Na", "Cl"]] },
        colours: { s1: "clear", s2: "clear", ppt: "white" } }),
    "calcium-carbonate-precipitate": RX("precipitation", "Calcium chloride solution added to sodium carbonate solution",
      ["calcium chloride", "sodium carbonate"], ["calcium carbonate", "sodium chloride"], {
        parts: { r: [["Ca", "Cl"], ["Na", "CO3"]], p: [["Ca", "CO3"], ["Na", "Cl"]] },
        colours: { s1: "clear", s2: "clear", ppt: "white" } }),
    "iron-hydroxide": RX("precipitation", "Sodium hydroxide added to iron chloride solution",
      ["iron chloride", "sodium hydroxide"], ["iron hydroxide", "sodium chloride"], {
        parts: { r: [["Fe", "Cl"], ["Na", "OH"]], p: [["Fe", "OH"], ["Na", "Cl"]] },
        colours: { s1: "pale yellow", s2: "clear", ppt: "orange-brown" } }),
  };

  // other names that are marked as right when typed
  const ALT_NAMES = {
    "natural gas": "methane", petrol: "octane", gasoline: "octane", "candle wax": "wax",
    "paraffin wax": "wax", paraffin: "wax", limestone: "calcium carbonate",
    quicklime: "calcium oxide", lime: "calcium oxide", salt: "sodium chloride",
    "common salt": "sodium chloride", "dihydrogen monoxide": "water", steam: "water",
    "water vapour": "water", "water vapor": "water", "hydrochloric acid": "hydrogen chloride",
    "sulphur": "sulfur", "iron sulphide": "iron sulfide", "copper sulphate": "copper sulfate",
    "sodium sulphate": "sodium sulfate", "barium sulphate": "barium sulfate",
    "aluminum": "aluminium",
  };

  function normName(text) {
    let t = String(text || "").toLowerCase()
      .replace(/\((?:i|ii|iii|iv)\)/g, " ")
      .replace(/\b(?:gas|solution|solid|liquid|powder|metal|ribbon)\b/g, " ")
      .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    return ALT_NAMES[t] || t;
  }

  // given and wanted are lists of names; order does not matter
  function sameSide(given, wanted) {
    if (given.length !== wanted.length) return false;
    const left = wanted.map(normName);
    for (const g of given) {
      const k = left.indexOf(normName(g));
      if (k < 0) return false;
      left.splice(k, 1);
    }
    return true;
  }

  function wordEquation(item) {
    return item.reactants.join(" + ") + " → " + item.products.join(" + ");
  }

  function explainReaction(item) {
    const r = item.reactants, p = item.products;
    let text;
    if (item.type === "combination") {
      text = "Combination: " + listWords(r) + " join to make one new substance, " + p[0] + ". (A + B → AB)";
    } else if (item.type === "decomposition") {
      text = "Decomposition: one substance, " + r[0] + ", breaks down into " + listWords(p) + ". (AB → A + B)";
    } else if (item.type === "combustion") {
      const fuel = r.filter(s => normName(s) !== "oxygen")[0] || r[0];
      text = "Combustion: the fuel, " + fuel + ", burns in oxygen to make carbon dioxide and water. " +
        "(fuel + oxygen → carbon dioxide + water)";
    } else {
      text = "Precipitation: two solutions, " + listWords(r) + ", are mixed and a solid forms (the precipitate, " +
        p[0] + "). (AB + CD → AD + CB)";
    }
    return text + (item.explain ? " " + item.explain : "");
  }

  /* ----- coloured blocks ----- */

  function partInfo(part, fills) {
    if (typeof part !== "string") return part;
    const own = fills && fills[part];
    if (ELEMENTS[part]) return { key: part, name: ELEMENTS[part].name, fill: own || ELEMENTS[part].fill, label: part };
    if (GROUPS[part]) return { key: part, name: GROUPS[part].name, fill: own || GROUPS[part].fill, label: pretty(part) };
    if (LETTER_FILLS[part]) return { key: part, name: part, fill: LETTER_FILLS[part], label: part, always: true };
    return { key: part, name: part, fill: own || "#e5e7eb", label: pretty(part) };
  }

  /* ----- colours that are easy to tell apart ----- */

  // these keep their usual colours first (the others change if they clash)
  const COLOUR_FIRST = ["H", "O", "C", "N", "Cl", "S"];
  const SPARE_COLOURS = ["#f59e0b", "#3b82f6", "#22c55e", "#a855f7", "#14b8a6", "#ec4899",
    "#92400e", "#84cc16", "#0ea5e9", "#facc15", "#64748b", "#f9a8d4", "#6366f1", "#d946ef"];
  const MIN_COLOUR_GAP = 190;

  // how different two colours look ("redmean" distance, 0 to about 765)
  function colourGap(a, b) {
    const ca = [1, 3, 5].map(k => parseInt(a.substr(k, 2), 16));
    const cb = [1, 3, 5].map(k => parseInt(b.substr(k, 2), 16));
    const rm = (ca[0] + cb[0]) / 2, dr = ca[0] - cb[0], dg = ca[1] - cb[1], db = ca[2] - cb[2];
    return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
  }

  // one colour for each element or group in a set, no two too alike
  function distinctFills(keys) {
    const rank = k => { const i = COLOUR_FIRST.indexOf(k); return i < 0 ? COLOUR_FIRST.length : i; };
    const order = keys.slice().sort((a, b) => rank(a) - rank(b));
    const out = {}, used = [];
    const clear = c => used.every(u => colourGap(u, c) >= MIN_COLOUR_GAP);
    order.forEach(k => {
      let pick = partInfo(k).fill;
      if (!clear(pick)) {
        // the spare colour that is most different from all those used so far
        let best = -1;
        SPARE_COLOURS.forEach(c => {
          const gap = Math.min(...used.map(u => colourGap(u, c)));
          if (gap > best) { best = gap; pick = c; }
        });
      }
      out[k] = pick;
      used.push(pick);
    });
    return out;
  }

  // "AgNO3" -> Ag, N, O; "Cu(OH)2" -> Cu, OH  (each kind once, in order)
  function partsOfFormula(formula) {
    const out = [];
    const re = /\(([^)]+)\)\d*|([A-Z][a-z]?)\d*/g;
    let m;
    while ((m = re.exec(formula))) {
      const key = m[1] || m[2];
      if (key && !out.includes(key)) out.push(key);
    }
    return out.length ? out : [formula];
  }

  // the general pattern with letters, for a reaction with no formulas
  function letterParts(item) {
    const L = "ABCDEFGH";
    if (item.type === "decomposition") {
      return { r: [item.products.map((p, k) => L[k])], p: item.products.map((p, k) => [L[k]]) };
    }
    if (item.type === "precipitation") {
      return { r: [["A", "B"], ["C", "D"]], p: [["A", "D"], ["C", "B"]] };
    }
    if (item.type === "combustion") return COMBUSTION_PARTS;
    return { r: item.reactants.map((r, k) => [L[k]]), p: [item.reactants.map((r, k) => L[k])] };
  }

  const FUEL = { key: "fuel", label: "fuel", fill: "#fdba74", always: true, flame: true };
  const OX = { key: "O", label: "O", fill: ELEMENTS.O.fill, always: true };
  const CARBON = { key: "C", label: "C", fill: ELEMENTS.C.fill, always: true };
  const HYDRO = { key: "H", label: "H", fill: ELEMENTS.H.fill, always: true };
  const COMBUSTION_PARTS = { r: [[FUEL], [OX]], p: [[CARBON, OX], [HYDRO, OX]] };

  function partsFor(item) {
    if (item.parts) return item.parts;
    if (item.formulas) {
      return { r: item.formulas.r.map(partsOfFormula), p: item.formulas.p.map(partsOfFormula) };
    }
    return letterParts(item);
  }

  function blocksSvg(parts, showLabels, label, fills) {
    const B = 32, H = 52, TOP = 10;
    const items = [];
    const add = list => list.forEach((substance, k) => {
      if (k) items.push({ op: "+" });
      items.push({ parts: substance.map(p => partInfo(p, fills)) });
    });
    add(parts.r);
    items.push({ arrow: true });
    add(parts.p);
    let x = 6;
    items.forEach(it => {
      if (it.op) it.w = 20;
      else if (it.arrow) it.w = 44;
      else {
        it.widths = it.parts.map(p => (showLabels || p.always)
          ? Math.max(B, p.label.length * 9 + (p.flame ? 26 : 14)) : B);
        it.w = it.widths.reduce((a, b) => a + b, 0);
      }
      it.x = x;
      x += it.w + 8;
    });
    const W = x - 2;
    const svg = svgEl("svg", { "class": "cc-blocks-svg", viewBox: "0 0 " + W + " " + H,
      role: "img", "aria-label": label || "Block diagram" });
    svg.style.maxWidth = Math.round(W * 1.6) + "px";
    svg._ccSize = [W, H];
    svgEl("rect", { x: 0, y: 0, width: W, height: H, fill: "#ffffff" }, svg);
    const mid = TOP + B / 2;
    items.forEach(it => {
      if (it.op) {
        const t = svgEl("text", { x: it.x + it.w / 2, y: mid + 1, "text-anchor": "middle",
          "dominant-baseline": "central", "font-family": FONT, "font-size": 22, "font-weight": 700,
          fill: "#334155" }, svg);
        t.textContent = "+";
        return;
      }
      if (it.arrow) {
        svgEl("line", { x1: it.x + 2, y1: mid, x2: it.x + it.w - 12, y2: mid, stroke: "#334155",
          "stroke-width": 3 }, svg);
        svgEl("polygon", { points: (it.x + it.w) + "," + mid + " " + (it.x + it.w - 14) + "," + (mid - 7) +
          " " + (it.x + it.w - 14) + "," + (mid + 7), fill: "#334155" }, svg);
        return;
      }
      let px = it.x;
      it.parts.forEach((p, k) => {
        const w = it.widths[k];
        svgEl("rect", { x: px, y: TOP, width: w, height: B, fill: p.fill }, svg);
        if (k) svgEl("line", { x1: px, y1: TOP, x2: px, y2: TOP + B, stroke: "#334155", "stroke-width": 1.2 }, svg);
        if (showLabels || p.always) {
          const dark = isDarkFill(p.fill);
          const tx = p.flame ? px + (w - 14) / 2 : px + w / 2;
          const t = svgEl("text", { x: tx, y: mid + 1, "text-anchor": "middle", "dominant-baseline": "central",
            "font-family": FONT, "font-size": 15, "font-weight": 700, fill: dark ? "#ffffff" : "#111827" }, svg);
          t.textContent = p.label;
          if (p.flame) {
            const fx = px + w - 13, fy = mid + 7;
            svgEl("path", { d: "M" + fx + " " + (fy - 15) + "c5 6 7 9 7 12a7 7 0 0 1-14 0c0-3 2-6 7-12z",
              fill: "#f97316", stroke: "#9a3412", "stroke-width": 1 }, svg);
            svgEl("path", { d: "M" + fx + " " + (fy - 6) + "c2 3 3 4 3 5a3 3 0 0 1-6 0c0-1 1-2 3-5z",
              fill: "#fde047" }, svg);
          }
        }
        px += w;
      });
      // one outline round each substance: joined blocks are one compound
      svgEl("rect", { x: it.x, y: TOP, width: it.w, height: B, rx: 3, fill: "none",
        stroke: "#334155", "stroke-width": 2.4 }, svg);
    });
    return svg;
  }

  function blockKeySvg(part, fills) {
    const info = partInfo(part, fills);
    const svg = svgEl("svg", { "class": "cc-key-svg", viewBox: "0 0 24 24", "aria-hidden": "true" });
    svgEl("rect", { x: 2.5, y: 2.5, width: 19, height: 19, rx: 2, fill: info.fill, stroke: "#334155",
      "stroke-width": 1.8 }, svg);
    return svg;
  }

  /* ----- scene pictures ----- */

  function drawPrecipitate(inner, g, colour, rnd) {
    svgEl("rect", { x: g.cx - g.half, y: g.liquidTop, width: 2 * g.half,
      height: g.bottom - g.liquidTop, fill: colour, opacity: 0.4 }, inner);
    for (let k = 0; k < 40; k++) {
      const depth = Math.pow(rnd(), 0.45);
      const y = g.liquidTop + 6 + depth * (g.bottom - g.liquidTop - 8);
      const x = rnd.between(g.cx - g.half + 3, g.cx + g.half - 3);
      svgEl("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: rnd.between(1.3, 2.6).toFixed(1),
        fill: colour, stroke: "#475569", "stroke-width": 0.6 }, inner);
    }
  }

  // two clear solutions -> a cloudy solid forms
  function precipScene(colours, uid) {
    const c = colours || {};
    const W = 300, Y0 = 24, H = 182;
    const svg = svgEl("svg", { "class": "cc-scene-svg cc-rx-scene", viewBox: "0 " + Y0 + " " + W + " " + (H - Y0),
      role: "img", "aria-label": "Two solutions are mixed and a solid forms" });
    svg._ccSize = [W, H - Y0];
    svgEl("rect", { x: 0, y: Y0, width: W, height: H - Y0, fill: "#ffffff" }, svg);
    drawVessel(svg, vesselGeometry("tube", 34), colourOf(c.s1, COLOURS.clear), uid + "-s1");
    const plus = svgEl("text", { x: 73, y: 128, "text-anchor": "middle", "dominant-baseline": "central",
      "font-family": FONT, "font-size": 26, "font-weight": 700, fill: "#334155" }, svg);
    plus.textContent = "+";
    drawVessel(svg, vesselGeometry("tube", 112), colourOf(c.s2, COLOURS.clear), uid + "-s2");
    svgEl("line", { x1: 144, y1: 128, x2: 186, y2: 128, stroke: "#334155", "stroke-width": 3 }, svg);
    svgEl("polygon", { points: "198,128 184,121 184,135", fill: "#334155" }, svg);
    const g = vesselGeometry("tube", 248);
    const mixed = c.s1 && c.s1 !== "clear" && c.s1 !== "colourless" ? colourOf(c.s1, COLOURS.clear) : COLOURS.clear;
    const inner = drawVessel(svg, g, mixed, uid + "-m");
    drawPrecipitate(inner, g, colourOf(c.ppt, "#ffffff") || "#ffffff",
      makeRandom(hashText(String(c.ppt) + uid)));
    return svg;
  }

  // a fuel burning: burner, flame and smoke
  function flameScene(uid) {
    const W = 200, H = 190;
    const svg = svgEl("svg", { "class": "cc-scene-svg cc-rx-scene", viewBox: "0 0 " + W + " " + H,
      role: "img", "aria-label": "A fuel burning with a flame" });
    svg._ccSize = [W, H];
    svgEl("rect", { x: 0, y: 0, width: W, height: H, fill: "#ffffff" }, svg);
    // smoke (carbon dioxide and water vapour)
    [[78, 46], [100, 30], [122, 46]].forEach(([x, y]) => {
      svgEl("path", { d: "M" + x + " " + (y + 18) + "c-6-6 6-10 0-16s6-10 0-16", fill: "none",
        stroke: "#94a3b8", "stroke-width": 3, "stroke-linecap": "round" }, svg);
    });
    // flame
    svgEl("path", { d: "M100 62C122 92 128 116 114 138Q100 148 86 138C72 116 78 92 100 62Z",
      fill: "#fb923c", stroke: "#ea580c", "stroke-width": 2 }, svg);
    svgEl("path", { d: "M100 88C111 106 113 122 106 136Q100 141 94 136C87 122 89 106 100 88Z",
      fill: "#fde047" }, svg);
    svgEl("path", { d: "M100 112C104 120 105 128 102 135Q100 137 98 135C95 128 96 120 100 112Z",
      fill: "#60a5fa" }, svg);
    // burner
    svgEl("rect", { x: 91, y: 140, width: 18, height: 34, fill: "#94a3b8", stroke: "#334155", "stroke-width": 2 }, svg);
    svgEl("rect", { x: 88, y: 152, width: 24, height: 7, fill: "#64748b", stroke: "#334155", "stroke-width": 1.5 }, svg);
    svgEl("rect", { x: 66, y: 174, width: 68, height: 10, rx: 3, fill: "#64748b", stroke: "#334155", "stroke-width": 2 }, svg);
    return svg;
  }

  /* ----- general patterns (task: pattern) ----- */

  const PATTERNS = {
    combination: { word: "A + B → AB", parts: { r: [["A"], ["B"]], p: [["A", "B"]] },
      about: "Two or more substances join to make one new substance.",
      look: "Two or more reactants, and only one product.",
      example: "magnesium + oxygen → magnesium oxide" },
    decomposition: { word: "AB → A + B", parts: { r: [["A", "B"]], p: [["A"], ["B"]] },
      about: "One substance breaks down into two or more simpler substances, often when it is heated or electricity is passed through it.",
      look: "Only one reactant.",
      example: "copper carbonate → copper oxide + carbon dioxide" },
    combustion: { word: "fuel + oxygen → carbon dioxide + water", parts: COMBUSTION_PARTS,
      about: "A fuel burns in oxygen and gives out heat and light.",
      look: "Oxygen as a reactant, and carbon dioxide and water as the products.",
      example: "methane + oxygen → carbon dioxide + water", scene: "flame" },
    precipitation: { word: "AB + CD → AD + CB", parts: { r: [["A", "B"], ["C", "D"]], p: [["A", "D"], ["C", "B"]] },
      about: "Two clear solutions are mixed and a cloudy solid (a precipitate) forms. The parts swap partners.",
      look: "Two solutions as the reactants, and a solid that forms.",
      example: "silver nitrate + sodium chloride → silver chloride + sodium nitrate", scene: "precip" },
  };

  /* ----- PNG of a set of cards ----- */

  // each card is a list of pieces: {text, font, colour} or {svg} or {pair: [svg, svg, name]}
  async function cardsPng(head, cards, columns, keyItems, filename) {
    const SCALE = 2, M = 30, CARD = 470, GAP = 34, PAD = 12;
    const cols = Math.max(1, Math.min(columns, cards.length));
    const rows = Math.ceil(cards.length / cols);
    const ctx0 = document.createElement("canvas").getContext("2d");
    const lineH = font => { const m = /(\d+)px/.exec(font); return m ? Math.round(parseInt(m[1], 10) * 1.3) : 20; };
    const inner = CARD - 2 * PAD;
    const laid = cards.map(pieces => pieces.map(piece => {
      if (piece.text !== undefined) {
        ctx0.font = piece.font;
        const lines = piece.text ? wrapText(ctx0, piece.text, inner) : [];
        return Object.assign({ lines: lines, h: lines.length * lineH(piece.font) + 4 }, piece);
      }
      if (piece.pair) return Object.assign({ h: 205 }, piece);
      const size = piece.svg._ccSize || [200, 200];
      let w = Math.min(inner, size[0] * (piece.scale || 1.6));
      let h = w * size[1] / size[0];
      if (h > 200) { h = 200; w = h * size[0] / size[1]; }
      return Object.assign({ w: w, h: h + 8 }, piece);
    }));
    const cardH = laid.map(list => 2 * PAD + list.reduce((a, p) => a + p.h, 0));
    const rowH = [];
    for (let r = 0; r < rows; r++) rowH.push(Math.max(...cardH.slice(r * cols, r * cols + cols)));
    const contentW = cols * CARD + (cols - 1) * GAP;
    ctx0.font = "bold 18px " + FONT;
    const headLines = head.map(h => {
      ctx0.font = h.font;
      return { font: h.font, lines: wrapText(ctx0, h.text, contentW) };
    });
    const headH = headLines.reduce((a, h) => a + h.lines.length * lineH(h.font) + 6, 0);
    const keyH = keyItems.length ? Math.ceil(keyItems.length / Math.max(1, Math.floor(contentW / 170))) * 30 + 10 : 0;
    const width = contentW + 2 * M;
    const height = M + headH + keyH + rowH.reduce((a, b) => a + b, 0) + (rows - 1) * GAP + M;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * SCALE);
    canvas.height = Math.round(height * SCALE);
    const ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.textBaseline = "middle";
    let y = M;
    headLines.forEach(h => {
      ctx.font = h.font;
      ctx.fillStyle = "#111827";
      h.lines.forEach(t => { ctx.fillText(t, M, y + lineH(h.font) / 2); y += lineH(h.font); });
      y += 6;
    });
    if (keyItems.length) {
      const perRow = Math.max(1, Math.floor(contentW / 170));
      for (let k = 0; k < keyItems.length; k++) {
        const kx = M + (k % perRow) * 170, ky = y + Math.floor(k / perRow) * 30;
        ctx.drawImage(await svgImage(keyItems[k].svg, 24, 24), kx, ky, 24, 24);
        ctx.fillStyle = "#334155";
        ctx.font = "15px " + FONT;
        ctx.fillText(keyItems[k].text, kx + 30, ky + 12);
      }
      y += keyH;
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (i >= cards.length) break;
        const x = M + c * (CARD + GAP);
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, CARD, rowH[r]);
        let py = y + PAD;
        for (const piece of laid[i]) {
          if (piece.lines) {
            ctx.font = piece.font;
            ctx.fillStyle = piece.colour || "#111827";
            ctx.textAlign = piece.centre ? "center" : "left";
            piece.lines.forEach((t, k) => ctx.fillText(t, piece.centre ? x + CARD / 2 : x + PAD,
              py + 2 + lineH(piece.font) * (k + 0.5)));
            ctx.textAlign = "left";
          } else if (piece.pair) {
            const bw = 180, aw = inner - 2 * bw;
            ctx.font = "bold 14px " + FONT;
            ctx.fillStyle = "#334155";
            ctx.textAlign = "center";
            ctx.fillText("Reactants", x + PAD + bw / 2, py + 9);
            ctx.fillText("Products", x + PAD + bw + aw + bw / 2, py + 9);
            ctx.textAlign = "left";
            ctx.drawImage(await svgImage(piece.pair[0], bw, bw), x + PAD, py + 20, bw, bw);
            ctx.drawImage(await svgImage(piece.pair[1], bw, bw), x + PAD + bw + aw, py + 20, bw, bw);
            const mid = py + 20 + bw / 2, x0 = x + PAD + bw + 10, x1 = x + PAD + bw + aw - 10;
            ctx.strokeStyle = "#334155";
            ctx.fillStyle = "#334155";
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1 - 10, mid); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x1, mid); ctx.lineTo(x1 - 14, mid - 8);
            ctx.lineTo(x1 - 14, mid + 8); ctx.closePath(); ctx.fill();
          } else {
            const img = await svgImage(piece.svg, Math.round(piece.w), Math.round(piece.h - 8));
            ctx.drawImage(img, x + (CARD - piece.w) / 2, py + 4, piece.w, piece.h - 8);
          }
          py += piece.h;
        }
      }
      y += rowH[r] + GAP;
    }
    downloadCanvas(canvas, filename.title, filename.fallback);
  }

  /* ----- making a set ----- */

  // a line of content with the same word equation as a built-in reaction
  // uses that reaction's pictures
  function builtInMatch(r) {
    for (const k in REACTIONS) {
      const b = REACTIONS[k];
      if (b.type === r.type && sameSide(r.reactants, b.reactants) && sameSide(r.products, b.products)) return b;
    }
    return null;
  }

  function copyReaction(r, key) {
    if (!key && !r.formulas) {
      const b = builtInMatch(r);
      if (b) {
        r = Object.assign({}, r, { parts: b.parts, particles: b.particles,
          colours: r.colours || b.colours });
      }
    }
    return { key: key || "", name: r.name || "", type: r.type, reactants: r.reactants.slice(),
      products: r.products.slice(), parts: r.parts || null, particles: r.particles || null,
      colours: r.colours || null, formulas: r.formulas || null, explain: r.explain || "" };
  }

  function makeReactions(config, types, rnd) {
    let keys = config.reactionKeys && config.reactionKeys.length ? config.reactionKeys.slice()
      : Object.keys(REACTIONS);
    keys = keys.filter(k => REACTIONS[k] && types.includes(REACTIONS[k].type));
    if (!keys.length) keys = Object.keys(REACTIONS).filter(k => types.includes(REACTIONS[k].type));
    const byType = {};
    keys.forEach(k => { (byType[REACTIONS[k].type] = byType[REACTIONS[k].type] || []).push(k); });
    const order = rnd.shuffle(Object.keys(byType));
    const bags = {};
    order.forEach(t => { bags[t] = rnd.shuffle(byType[t]); });
    const chosen = [];
    let t = 0;
    // one of each type in turn, so every type comes up
    while (chosen.length < config.count && order.length) {
      const type = order[t % order.length];
      if (!bags[type].length) bags[type] = rnd.shuffle(byType[type].filter(k => !chosen.includes(k)));
      if (!bags[type].length) bags[type] = rnd.shuffle(byType[type]);
      chosen.push(bags[type].pop());
      t++;
    }
    return rnd.shuffle(chosen).map(k => copyReaction(REACTIONS[k], k));
  }

  function distractorsFor(item, pool, n, rnd) {
    const seen = new Set(item.reactants.concat(item.products).map(normName));
    const same = [], other = [];
    pool.forEach(r => r.reactants.concat(r.products).forEach(s => {
      const k = normName(s);
      if (seen.has(k)) return;
      seen.add(k);
      (r.type === item.type ? same : other).push(s);
    }));
    return rnd.shuffle(same).slice(0, Math.ceil(n / 2))
      .concat(rnd.shuffle(other)).concat(rnd.shuffle(same).slice(Math.ceil(n / 2)))
      .filter((s, k, list) => list.indexOf(s) === k).slice(0, n);
  }

  /* =====================================================================
     reactiontype block
     ===================================================================== */

  function initReaction(root, config) {
    const blockId = nextBlockId();
    if (config.title) root.appendChild(htmlEl("div", "cc-title", config.title));
    if (config.task === "pattern") {
      initPatterns(root, config, blockId);
      return;
    }
    const sizing = {
      unit: typeof config.size === "number" ? config.size : (ATOM_SIZE[config.size] || ATOM_SIZE.medium),
      equal: false,
      minRel: config.symbols ? 0.8 : 0,
      spread: !!config.symbols,
    };
    const painter = makePainter(Object.assign({}, config, { palette: "colour" }), blockId);
    const generated = !config.reactions;
    const task = config.task;
    const doClassify = task === "classify" || task === "both";
    const doEquation = task === "equation" || task === "both";
    const types = config.types && config.types.length ? config.types : RX_TYPES;
    const typing = config.entry === "type";
    const state = { seed: config.seed >>> 0, items: [], choices: [], answers: [], answerShown: false };

    /* ----- page structure ----- */
    const question = htmlEl("div", "cc-question");
    if (task === "both") question.textContent = "What type of reaction is each one? Then write its word equation.";
    else if (task === "equation") question.textContent = "Write the word equation for each reaction.";
    else if (task === "classify") {
      question.textContent = config.show === "equation" ? "What type of reaction is each word equation?"
        : config.show === "diagram" ? "What type of reaction does each diagram show?"
          : "What type of reaction is each one?";
    }
    if (task !== "none") root.appendChild(question);
    const keyRow = htmlEl("div", "cc-key");
    if (config.key !== "none") root.appendChild(keyRow);
    const grid = htmlEl("div", "cc-pairs cc-rx-cards");
    grid.style.setProperty("--cc-columns", config.columns);
    root.appendChild(grid);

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
    }
    if (config.dynamic) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    const feedback = makeFeedback(root);
    root.append(controls, feedback);
    const instructions = htmlEl("div", "cc-instructions cc-noprint");
    root.appendChild(instructions);

    const cells = [];

    function viewsFor(items, rnd) {
      if (doEquation) return items.map(() => "diagram");
      if (config.show === "mixed") {
        const half = items.map((it, k) => k % 2 ? "equation" : "diagram");
        return rnd.shuffle(half);
      }
      return items.map(() => config.show);
    }

    function pictureKind(item) {
      if (config.diagram === "blocks") return "blocks";
      if (config.diagram === "particles") return item.particles ? "particles" : "blocks";
      if ((item.type === "combination" || item.type === "decomposition") && item.particles) return "particles";
      if (item.type === "combustion") return "flame";
      if (item.type === "precipitation") return "precip";
      return "blocks";
    }

    function setInstructions() {
      let text = "";
      if (task === "classify") text = "Choose the type of reaction for each one, then press Check.";
      else if (task === "equation") {
        text = (typing ? "Type the reactants before the arrow and the products after it"
          : "Click the words to put them in the boxes (click a box first to choose it; click a word in a box to take it out)") +
          ", then press Check.";
      } else if (task === "both") {
        text = "Choose the type of reaction, " + (typing ? "type" : "build") + " the word equation, then press Check.";
      }
      if (config.dynamic) text += (text ? " " : "") + "Press " + btnNew.textContent + " for " +
        (generated ? "different reactions." : "a new drawing.");
      instructions.textContent = text;
    }

    function build(keep) {
      const saved = keep ? { choices: state.choices.slice(), answers: state.answers, shown: state.answerShown } : null;
      const setRnd = makeRandom(state.seed);
      const rnd = makeRandom((state.seed ^ 0x5bd1e995) >>> 0);
      state.items = generated ? makeReactions(config, types, setRnd) : config.reactions.map(r => copyReaction(r));
      const views = viewsFor(state.items, setRnd);
      const pool = Object.keys(REACTIONS).map(k => REACTIONS[k]).concat(config.reactions || []);
      state.items.forEach((item, i) => {
        item.letter = config.noLabels ? "" : (LETTERS[i] || String(i + 1));
        item.view = views[i];
        item.picture = pictureKind(item);
        if (doEquation) {
          item.bank = setRnd.shuffle(item.reactants.concat(item.products)
            .concat(distractorsFor(item, pool, config.distractors, setRnd)));
        }
      });
      state.choices = state.items.map(() => null);
      state.answers = state.items.map(item => ({ r: item.reactants.map(() => ""), p: item.products.map(() => ""),
        sel: null }));
      state.answerShown = false;

      // colours for the atoms, and the key
      const particleLists = [];
      const blockParts = [];
      state.items.forEach(item => {
        if (item.view === "equation") return;
        if (item.picture === "particles") particleLists.push(item.particles.before, item.particles.after);
        if (item.picture === "blocks") {
          const parts = partsFor(item);
          parts.r.concat(parts.p).forEach(list => list.forEach(p => {
            const info = partInfo(p);
            if (!info.always && !blockParts.includes(info.key)) blockParts.push(info.key);
          }));
        }
      });
      const keys = blockParts.slice();
      particleLists.forEach(items => items.forEach(it => elementsIn(it.f).forEach(el => {
        if (!keys.includes(el)) keys.push(el);
      })));
      state.fills = distinctFills(keys);
      const atoms = painter.chooseFills(particleLists, state.fills);
      drawKey(atoms, blockParts);
      grid.textContent = "";
      cells.length = 0;
      state.items.forEach((item, i) => cells.push(makeCard(item, i, rnd)));

      feedback.set("", "");
      if (saved && saved.choices.length === state.choices.length) {
        state.choices = saved.choices;
        state.answers = saved.answers;
        if (saved.shown) fillAnswers();
      }
      setInstructions();
      refresh();
    }

    function drawKey(atoms, parts) {
      keyRow.textContent = "";
      root._ccKey = [];
      if (!atoms.length && !parts.length) return;
      keyRow.appendChild(htmlEl("span", "cc-key-title", "Key:"));
      const add = (svg, text) => {
        const item = htmlEl("span", "cc-key-item");
        item.append(svg, htmlEl("span", "cc-key-text", text));
        keyRow.appendChild(item);
        root._ccKey.push({ svg: svg, text: text });
      };
      atoms.forEach(el => {
        const svg = svgEl("svg", { "class": "cc-key-svg", viewBox: "0 0 24 24", "aria-hidden": "true" });
        painter.drawAtom(svg, { el: el, x: 12, y: 12, r: 9.5 });
        add(svg, "= " + (config.key === "symbols" ? el : capitalise(ELEMENTS[el].name) + " atom"));
      });
      parts.forEach(p => {
        const info = partInfo(p);
        add(blockKeySvg(p, state.fills), "= " + (config.key === "symbols" ? info.label : capitalise(info.name)));
      });
    }

    function makeCard(item, i, rnd) {
      const cell = htmlEl("div", "cc-pair cc-rx-card");
      const head = htmlEl("div", "cc-rx-head");
      if (item.letter) head.appendChild(htmlEl("span", "cc-pair-letter", item.letter));
      const name = htmlEl("span", "cc-rx-name");
      head.appendChild(name);
      cell.appendChild(head);
      const entry = { cell: cell, name: name, buttons: [], slots: { r: [], p: [] }, tiles: [], mark: null,
        explain: null, line: null, pictures: [] };

      if (item.view !== "equation") {
        const pic = htmlEl("div", "cc-rx-picture");
        const uid = blockId + "-r" + i;
        if (item.picture === "particles") {
          const row = htmlEl("div", "cc-pair-row");
          const side = (word, items) => {
            const s = htmlEl("div", "cc-side");
            s.appendChild(htmlEl("div", "cc-side-label", word));
            const svg = painter.drawBox(items, "gas", sizing, rnd, word);
            s.appendChild(svg);
            entry.pictures.push(svg);
            return s;
          };
          const arrow = htmlEl("div", "cc-arrow");
          arrow.appendChild(arrowSvg());
          row.append(side("Reactants", item.particles.before), arrow, side("Products", item.particles.after));
          pic.appendChild(row);
          entry.pair = true;
        } else {
          const svg = item.picture === "flame" ? flameScene(uid)
            : item.picture === "precip" ? precipScene(item.colours, uid)
              : blocksSvg(partsFor(item), config.symbols, "Block diagram of the reaction", state.fills);
          pic.appendChild(svg);
          entry.pictures.push(svg);
        }
        cell.appendChild(pic);
      }
      if (item.view !== "diagram") {
        cell.appendChild(htmlEl("div", "cc-rx-eqtext", wordEquation(item)));
      }

      if (doClassify) {
        const choices = htmlEl("div", "cc-choices cc-noprint");
        types.forEach(type => {
          const b = button(RX_LABEL[type], "cc-choice");
          b.dataset.value = type;
          b.setAttribute("aria-pressed", "false");
          b.addEventListener("click", () => choose(i, state.choices[i] === type ? null : type));
          choices.appendChild(b);
          entry.buttons.push(b);
        });
        cell.appendChild(choices);
        entry.line = htmlEl("div", "cc-answer-line cc-rx-typeline");
        cell.appendChild(entry.line);
      }

      if (doEquation) {
        const eq = htmlEl("div", "cc-rx-equation");
        const addSlots = (side, list) => list.forEach((s, k) => {
          const group = side === "r" ? sideR : sideP;
          if (k) group.appendChild(htmlEl("span", "cc-rx-op", "+"));
          let slot;
          if (typing) {
            slot = htmlEl("input", "cc-rx-input");
            slot.type = "text";
            slot.setAttribute("aria-label", (side === "r" ? "Reactant " : "Product ") + (k + 1));
            slot.autocomplete = "off";
            slot.spellcheck = false;
            slot.addEventListener("input", () => {
              state.answers[i][side][k] = slot.value;
              clearMarks();
            });
          } else {
            slot = button("", "cc-rx-slot");
            slot.setAttribute("aria-label", (side === "r" ? "Reactant " : "Product ") + (k + 1));
            slot.addEventListener("click", () => slotClick(i, side, k));
          }
          group.appendChild(slot);
          entry.slots[side].push(slot);
        });
        // each side stays together, so a narrow card has reactants, arrow, products
        const sideR = htmlEl("span", "cc-rx-eqside");
        const sideP = htmlEl("span", "cc-rx-eqside");
        addSlots("r", item.reactants);
        sideP.appendChild(htmlEl("span", "cc-rx-op cc-rx-arrow", "→"));
        addSlots("p", item.products);
        eq.append(sideR, sideP);
        cell.appendChild(eq);
        if (!typing) {
          const bank = htmlEl("div", "cc-rx-bank cc-noprint");
          item.bank.forEach(word => {
            const t = button(word, "cc-rx-tile");
            t.addEventListener("click", () => tileClick(i, word));
            bank.appendChild(t);
            entry.tiles.push(t);
          });
          cell.appendChild(bank);
          cell.appendChild(htmlEl("div", "cc-rx-printbank", "Word bank: " + item.bank.join(", ")));
        }
      }

      if (task !== "none") {
        entry.mark = htmlEl("div", "cc-mark cc-noprint");
        entry.mark.setAttribute("aria-live", "polite");
        cell.appendChild(entry.mark);
      }
      entry.explain = htmlEl("div", "cc-explain");
      cell.appendChild(entry.explain);
      grid.appendChild(cell);
      return entry;
    }

    function clearMarks() {
      cells.forEach(entry => {
        entry.cell.classList.remove("cc-right", "cc-wrong");
        if (entry.mark) entry.mark.textContent = "";
      });
    }

    function refresh() {
      cells.forEach((entry, i) => {
        const item = state.items[i];
        const value = state.choices[i];
        entry.buttons.forEach(b => {
          const on = b.dataset.value === value;
          b.classList.toggle("cc-choice-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.disabled = state.answerShown;
        });
        if (entry.line) entry.line.textContent = value ? RX_LABEL[value] : "";
        const showName = config.names || doEquation || state.answerShown;
        entry.name.textContent = showName ? item.name : "";
        const ans = state.answers[i];
        ["r", "p"].forEach(side => entry.slots[side].forEach((slot, k) => {
          const word = ans[side][k];
          if (typing) {
            if (slot.value !== word) slot.value = word;
            slot.disabled = state.answerShown;
          } else {
            slot.textContent = word;
            slot.classList.toggle("cc-rx-slot-full", !!word);
            slot.classList.toggle("cc-rx-slot-sel", !word && ans.sel && ans.sel[0] === side && ans.sel[1] === k);
            slot.disabled = state.answerShown;
          }
        }));
        const used = ans.r.concat(ans.p);
        entry.tiles.forEach(t => {
          const placed = used.includes(t.textContent);
          t.classList.toggle("cc-rx-tile-used", placed);
          t.disabled = placed || state.answerShown;
        });
      });
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown;
    }

    function choose(i, value) {
      if (state.answerShown) return;
      state.choices[i] = value;
      clearMarks();
      refresh();
    }

    function slotClick(i, side, k) {
      if (state.answerShown) return;
      const ans = state.answers[i];
      if (ans[side][k]) {
        ans[side][k] = "";
        ans.sel = [side, k];
      } else {
        ans.sel = ans.sel && ans.sel[0] === side && ans.sel[1] === k ? null : [side, k];
      }
      clearMarks();
      refresh();
    }

    function tileClick(i, word) {
      if (state.answerShown) return;
      const ans = state.answers[i];
      let target = ans.sel && !ans[ans.sel[0]][ans.sel[1]] ? ans.sel : null;
      if (!target) {
        const r = ans.r.indexOf("");
        if (r >= 0) target = ["r", r];
        else {
          const p = ans.p.indexOf("");
          if (p >= 0) target = ["p", p];
        }
      }
      if (!target) {
        feedback.set("The boxes are full. Click a word in a box to take it out.", "info");
        return;
      }
      ans[target[0]][target[1]] = word;
      ans.sel = null;
      // the next empty box on the same side is chosen next
      const next = ans[target[0]].indexOf("");
      if (next >= 0) ans.sel = [target[0], next];
      feedback.set("", "");
      clearMarks();
      refresh();
    }

    function equationResult(i) {
      const item = state.items[i], ans = state.answers[i];
      const filled = ans.r.concat(ans.p).filter(w => w.trim()).length;
      if (!filled) return { blank: true };
      if (filled < ans.r.length + ans.p.length) return { ok: false, why: "Fill every box." };
      const rOk = sameSide(ans.r, item.reactants), pOk = sameSide(ans.p, item.products);
      if (rOk && pOk) return { ok: true };
      if (!rOk && !pOk && sameSide(ans.r, item.products) && sameSide(ans.p, item.reactants)) {
        return { ok: false, why: "The reactants go before the arrow and the products after it." };
      }
      if (!rOk && !pOk) return { ok: false, why: "Check the reactants and the products." };
      return { ok: false, why: rOk ? "The reactants are right. Check the products." :
        "The products are right. Check the reactants." };
    }

    function check() {
      let right = 0, blank = 0;
      const total = state.items.length;
      clearMarks();
      state.items.forEach((item, i) => {
        const entry = cells[i];
        const notes = [];
        let answered = false, ok = true;
        if (doClassify) {
          const value = state.choices[i];
          if (!value) ok = false;
          else {
            answered = true;
            if (value !== item.type) { ok = false; notes.push("✗ Type: try again"); }
            else if (doEquation) notes.push("✓ Type");
          }
        }
        if (doEquation) {
          const res = equationResult(i);
          if (res.blank) ok = false;
          else {
            answered = true;
            if (!res.ok) { ok = false; notes.push("✗ " + res.why); }
            else if (doClassify) notes.push("✓ Word equation");
          }
        }
        if (!answered) { blank++; return; }
        if (ok) right++;
        entry.cell.classList.add(ok ? "cc-right" : "cc-wrong");
        entry.mark.textContent = ok ? "✓ Correct" : notes.filter(n => n.charAt(0) === "✗").concat(
          notes.filter(n => n.charAt(0) === "✓")).join("   ") || "✗ Finish this one";
      });
      const allRight = right === total;
      feedback.set(allRight ? "All " + total + " correct." :
        right + " out of " + total + " correct." +
        (blank ? " " + blank + (blank > 1 ? " have" : " has") + " no answer yet." : ""),
        allRight ? "good" : (right ? "info" : "bad"));
      if (allRight) announceComplete(root, "check", "reactiontype");
    }

    function fillAnswers() {
      state.items.forEach((item, i) => {
        if (doClassify) state.choices[i] = item.type;
        if (doEquation) state.answers[i] = { r: item.reactants.slice(), p: item.products.slice(), sel: null };
        cells[i].explain.textContent = explainReaction(item) +
          (item.view === "diagram" && !doEquation ? " Word equation: " + wordEquation(item) + "." : "");
      });
      clearMarks();
      state.answerShown = true;
    }

    function showAnswer() {
      fillAnswers();
      feedback.set("The answers are shown. Press Start again to have another go" +
        (config.dynamic && generated ? ", or New set for different reactions." : "."), "info");
      refresh();
      announceComplete(root, "answer", "reactiontype");
    }

    function startAgain() {
      state.choices = state.choices.map(() => null);
      state.answers = state.items.map(item => ({ r: item.reactants.map(() => ""), p: item.products.map(() => ""),
        sel: null }));
      state.answerShown = false;
      cells.forEach(entry => { entry.explain.textContent = ""; });
      clearMarks();
      feedback.set("", "");
      refresh();
    }

    function pngCards() {
      return state.items.map((item, i) => {
        const entry = cells[i];
        const pieces = [];
        const title = (item.letter ? item.letter + "   " : "") + entry.name.textContent;
        if (title.trim()) pieces.push({ text: title, font: "bold 16px " + FONT });
        if (entry.pair) pieces.push({ pair: entry.pictures });
        else entry.pictures.forEach(svg => pieces.push({ svg: svg }));
        if (item.view !== "diagram") {
          pieces.push({ text: wordEquation(item), font: "bold 16px " + FONT, centre: true });
        }
        if (doClassify) {
          pieces.push({ text: "Type of reaction: " + (state.choices[i] ? RX_LABEL[state.choices[i]] : "____________________"),
            font: "16px " + FONT });
        }
        if (doEquation) {
          const ans = state.answers[i];
          const show = w => w || "__________";
          pieces.push({ text: ans.r.map(show).join(" + ") + "  →  " + ans.p.map(show).join(" + "),
            font: "16px " + FONT });
          if (!typing && !state.answerShown) {
            pieces.push({ text: "Word bank: " + item.bank.join(", "), font: "italic 14px " + FONT, colour: "#475569" });
          }
        }
        if (entry.explain.textContent) {
          pieces.push({ text: entry.explain.textContent, font: "14px " + FONT, colour: "#1e3a8a" });
        }
        return pieces;
      });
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
      const head = [];
      if (config.title) head.push({ text: config.title, font: "bold 22px " + FONT });
      if (task !== "none") head.push({ text: question.textContent, font: "bold 18px " + FONT });
      cardsPng(head, pngCards(), config.columns, config.key !== "none" ? (root._ccKey || []) : [],
        { title: config.title, fallback: "types of reactions" })
        .catch(error => {
          console.error("reactiontype: could not save the picture", error);
          feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
        }).finally(() => { btnPng.disabled = false; });
    });
    root._ccState = state;          // used by tests
    root._ccCheck = check;

    build();
  }

  function initPatterns(root, config, blockId) {
    const types = config.types && config.types.length ? config.types : RX_TYPES;
    const grid = htmlEl("div", "cc-rx-patterns");
    grid.style.setProperty("--cc-columns", config.columns);
    root.appendChild(grid);
    const cards = [];
    types.forEach((type, i) => {
      const pat = PATTERNS[type];
      const card = htmlEl("div", "cc-rx-pattern cc-rx-pattern-" + type);
      card.appendChild(htmlEl("div", "cc-rx-pattern-title", RX_LABEL[type]));
      const blocks = blocksSvg(pat.parts, true, RX_LABEL[type] + ": " + pat.word);
      card.appendChild(blocks);
      card.appendChild(htmlEl("div", "cc-rx-pattern-word", pat.word));
      let scene = null;
      if (pat.scene) {
        scene = pat.scene === "flame" ? flameScene(blockId + "-p" + i)
          : precipScene({ s1: "clear", s2: "clear", ppt: "white" }, blockId + "-p" + i);
        scene.classList.add("cc-rx-pattern-scene");
        card.appendChild(scene);
      }
      card.appendChild(htmlEl("div", "cc-rx-about", pat.about));
      const look = htmlEl("div", "cc-rx-look");
      look.appendChild(htmlEl("strong", "", "Look for: "));
      look.appendChild(document.createTextNode(pat.look));
      card.appendChild(look);
      if (!config.noExamples) {
        const ex = htmlEl("div", "cc-rx-example");
        ex.appendChild(htmlEl("strong", "", "Example: "));
        ex.appendChild(document.createTextNode(pat.example));
        card.appendChild(ex);
      }
      grid.appendChild(card);
      const pieces = [{ text: RX_LABEL[type], font: "bold 18px " + FONT }, { svg: blocks, scale: 1.4 },
        { text: pat.word, font: "bold 16px " + FONT, centre: true }];
      if (scene) pieces.push({ svg: scene, scale: 0.8 });
      pieces.push({ text: pat.about, font: "15px " + FONT });
      pieces.push({ text: "Look for: " + pat.look, font: "15px " + FONT });
      if (!config.noExamples) pieces.push({ text: "Example: " + pat.example, font: "italic 15px " + FONT, colour: "#1e3a8a" });
      cards.push(pieces);
    });

    const controls = htmlEl("div", "cc-controls cc-noprint");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    const feedback = makeFeedback(root);
    root.append(controls, feedback);
    btnPrint.addEventListener("click", () => printBlock(root));
    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      const head = config.title ? [{ text: config.title, font: "bold 22px " + FONT }] : [];
      cardsPng(head, cards, config.columns, [], { title: config.title, fallback: "types of reactions" })
        .catch(error => {
          console.error("reactiontype: could not save the picture", error);
          feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
        }).finally(() => { btnPng.disabled = false; });
    });
  }

  window.ChemChange.register(root => root.classList.contains("cc-reaction"), initReaction);
})();
