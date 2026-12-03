/* chemchange - physical and chemical change.

   changetype: pairs of before and after particle diagrams.  In a physical
   change the same particles are there before and after; they have only
   moved (melting, boiling, dissolving ...).  In a chemical change the atoms
   regroup into new molecules.  The answer for every pair is worked out from
   the particles, so any generated set can be checked.

   changeevidence: icons for the evidence of a chemical change, and scenario
   pictures (a reaction in a test tube, beaker or dish) where students choose
   the evidence they can see.

   reactiontype: types of reactions (combination, decomposition, combustion,
   precipitation).  Each reaction is shown as a particle diagram, coloured
   blocks or a picture (a flame, or test tubes), or as its word equation.
   Students choose the type and/or build the word equation from word tiles.

   massconservation: a reaction on a balance, before and after, in an open
   or a sealed container, with particle diagrams that count the atoms on
   the balance and in the air.  Students predict and/or explain the reading.

   Everything random comes from a seeded generator, so the same seed always
   draws the same picture.  "New set" picks a new seed. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const BOX = 200;            // particle box size in SVG units
  const PAD = 5;
  const LETTERS = "ABCDEFGHIJKL";
  const ATOM_SIZE = { small: 8, medium: 10.5, large: 13, "x-large": 16 };
  const SIZE_STEPS = [6, 7, 8, 9, 10.5, 12, 13, 14.5, 16, 18, 20, 22, 24];
  const FONT = "Arial, Helvetica, sans-serif";
  let blockCounter = 0;

  /* =====================================================================
     small helpers
     ===================================================================== */

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function htmlEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(text, extra) {
    const b = htmlEl("button", "cc-btn" + (extra ? " " + extra : ""), text);
    b.type = "button";
    return b;
  }

  function capitalise(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function listWords(words) {
    if (words.length <= 1) return words.join("");
    return words.slice(0, -1).join(", ") + " and " + words[words.length - 1];
  }

  function makeRandom(seed) {
    let t = seed >>> 0;
    const next = function () {            // mulberry32
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
    next.between = (a, b) => a + (b - a) * next();
    next.int = (a, b) => a + Math.floor(next() * (b - a + 1));
    next.pick = list => list[Math.floor(next() * list.length)];
    next.shuffle = list => {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    };
    return next;
  }

  function hashText(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function wrapText(ctx, text, width) {
    const lines = [];
    let line = "";
    String(text).split(" ").forEach(word => {
      const test = line ? line + " " + word : word;
      if (line && ctx.measureText(test).width > width) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  // an SVG drawn as a picture does not get the page's CSS, so the rules
  // it needs are put inside each copy
  const SVG_STYLE = ".cc-frame{fill:#fff;stroke:#334155;stroke-width:2.5}" +
    ".cc-atom{stroke:#1f2937;stroke-width:0.9}" +
    ".cc-shine{fill:#fff;opacity:.35}" +
    ".cc-symbol{font-family:Arial,Helvetica,sans-serif;font-weight:700;fill:#111827;" +
    "text-anchor:middle;dominant-baseline:central}" +
    ".cc-symbol-light{fill:#fff}" +
    ".cc-symbol-boxed{paint-order:stroke;stroke:#fff;stroke-width:2.4px}";

  function svgImage(svg, width, height) {
    const copy = svg.cloneNode(true);
    copy.setAttribute("xmlns", SVG_NS);
    copy.setAttribute("width", width);
    copy.setAttribute("height", height);
    const style = document.createElementNS(SVG_NS, "style");
    style.textContent = SVG_STYLE;
    copy.insertBefore(style, copy.firstChild);
    const url = "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(copy));
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  }

  function downloadCanvas(canvas, title, fallback) {
    const name = (title || fallback).toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || fallback.replace(/ /g, "_");
    canvas.toBlob(blob => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = name + ".png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, "image/png");
  }

  // Print just one block: it is moved into a temporary host at the top of
  // <body> (everything else is hidden by CSS) and moved back afterwards.
  function printBlock(root) {
    if (!document.body.classList.contains("cc-printing")) {
      const marker = document.createComment("chemchange");
      root.parentNode.insertBefore(marker, root);
      const host = htmlEl("div", "cc-print-host");
      document.body.appendChild(host);
      host.appendChild(root);
      document.body.classList.add("cc-printing");
      const end = () => {
        marker.parentNode.insertBefore(root, marker);
        marker.remove();
        host.remove();
        document.body.classList.remove("cc-printing");
        window.removeEventListener("afterprint", end);
      };
      window.addEventListener("afterprint", end);
      root._ccEndPrint = end;           // used by tests
    }
    window.print();
  }

  function announceComplete(root, how, activity) {
    root.dispatchEvent(new CustomEvent("activitygroup:complete",
      { bubbles: true, detail: { how: how, activity: activity } }));
  }

  function makeFeedback(root) {
    const feedback = htmlEl("div", "cc-feedback cc-noprint");
    feedback.setAttribute("aria-live", "polite");
    feedback.set = (text, kind) => {
      feedback.textContent = text;
      feedback.className = "cc-feedback cc-noprint" + (kind ? " cc-feedback-" + kind : "");
    };
    return feedback;
  }

  /* =====================================================================
     atoms and particles (the same drawing as the particles directive)
     ===================================================================== */

  const ELEMENTS = {
    H:  { name: "hydrogen", r: 0.60, fill: "#ffffff" },
    He: { name: "helium",   r: 0.62, fill: "#67e8f9" },
    C:  { name: "carbon",   r: 0.95, fill: "#3f3f46" },
    N:  { name: "nitrogen", r: 0.90, fill: "#3b82f6" },
    O:  { name: "oxygen",   r: 0.88, fill: "#ef4444" },
    F:  { name: "fluorine", r: 0.82, fill: "#bef264" },
    Ne: { name: "neon",     r: 0.70, fill: "#fb923c" },
    Na: { name: "sodium",   r: 1.15, fill: "#a78bfa" },
    Mg: { name: "magnesium", r: 1.10, fill: "#d4d4d8" },
    Al: { name: "aluminium", r: 1.05, fill: "#94a3b8" },
    S:  { name: "sulfur",   r: 1.12, fill: "#facc15" },
    Cl: { name: "chlorine", r: 1.10, fill: "#22c55e" },
    Ar: { name: "argon",    r: 0.90, fill: "#f0abfc" },
    Fe: { name: "iron",     r: 1.00, fill: "#a16207" },
    Cu: { name: "copper",   r: 1.00, fill: "#ea580c" },
    Br: { name: "bromine",  r: 1.20, fill: "#9f1239" },
    Kr: { name: "krypton",  r: 1.00, fill: "#5eead4" },
    I:  { name: "iodine",   r: 1.32, fill: "#7c3aed" },
    Hg: { name: "mercury",  r: 1.05, fill: "#cbd5e1" },
    // a whole sugar particle, drawn as one circle (for dissolving)
    sugar: { name: "sugar", r: 1.3, fill: "#f9a8d4", particle: true },
  };

  function mono(el, states) {
    return { centre: el, outer: [], states: states };
  }
  function molecule(centre, outer, states, bond) {
    return { centre: centre, outer: outer, states: states, bond: bond || 0.7 };
  }
  function bent(angle) {
    return [90 - angle / 2 - 180, 90 + angle / 2 - 180];
  }
  // a particle built as a tree of atoms: [element, parent index, angle]
  // (the first atom has no parent).  Used for the bigger particles in
  // massconservation, e.g. CaCO3 and Pb(NO3)2.
  function tree(atoms, bond) {
    return { tree: atoms, bond: bond || 0.72 };
  }
  const NITRATE_WITH = metal => tree([["N"], ["O", 0, 90], ["O", 0, 210], ["O", 0, 330], [metal, 1, 90]]);

  // Must match KNOWN_SPECIES in chemchange.py
  const SPECIES = {
    He: mono("He"), Ne: mono("Ne"), Ar: mono("Ar"), Kr: mono("Kr"), Hg: mono("Hg"),
    Cu: mono("Cu"), Fe: mono("Fe"), Mg: mono("Mg"), Al: mono("Al"), Na: mono("Na"),
    C: mono("C"), sugar: mono("sugar"),
    H2: molecule("H", [["H", 0]]),
    O2: molecule("O", [["O", 0]]),
    N2: molecule("N", [["N", 0]]),
    Cl2: molecule("Cl", [["Cl", 0]]),
    F2: molecule("F", [["F", 0]]),
    Br2: molecule("Br", [["Br", 0]]),
    I2: molecule("I", [["I", 0]]),
    O3: molecule("O", bent(117).map(a => ["O", a])),
    H2O: molecule("O", bent(104.5).map(a => ["H", a])),
    H2S: molecule("S", bent(92).map(a => ["H", a])),
    SO2: molecule("S", bent(119).map(a => ["O", a])),
    NO2: molecule("N", bent(134).map(a => ["O", a])),
    CO2: molecule("C", [["O", 0], ["O", 180]]),
    CO: molecule("C", [["O", 0]]),
    NO: molecule("N", [["O", 0]]),
    HCl: molecule("Cl", [["H", 0]]),
    HF: molecule("F", [["H", 0]]),
    NH3: molecule("N", [90, 210, 330].map(a => ["H", a])),
    CH4: molecule("C", [45, 135, 225, 315].map(a => ["H", a])),
    CCl4: molecule("C", [45, 135, 225, 315].map(a => ["Cl", a]), null, 0.8),
    // massconservation (calcium, potassium, silver and lead, and CaCO3, MgO
    // and NaCl, are added with the reactiontype particles further down)
    CaCl2: tree([["Ca"], ["Cl", 0, 0], ["Cl", 0, 180]]),
    MgCl2: tree([["Mg"], ["Cl", 0, 0], ["Cl", 0, 180]]),
    Fe2O3: tree([["O"], ["Fe", 0, 200], ["Fe", 0, 340], ["O", 1, 140], ["O", 2, 40]]),
    H2O2: tree([["O"], ["O", 0, 0], ["H", 0, 130], ["H", 1, 310]]),
    AgCl: tree([["Ag"], ["Cl", 0, 0]]),
    KI: tree([["K"], ["I", 0, 0]]),
    PbI2: tree([["Pb"], ["I", 0, 0], ["I", 0, 180]]),
    AgNO3: NITRATE_WITH("Ag"),
    NaNO3: NITRATE_WITH("Na"),
    KNO3: NITRATE_WITH("K"),
    "Pb(NO3)2": tree([["Pb"], ["O", 0, 0], ["O", 0, 180], ["N", 1, 0], ["N", 2, 180],
      ["O", 3, 300], ["O", 3, 60], ["O", 4, 240], ["O", 4, 120]]),
  };

  function elementsIn(formula) {
    const s = SPECIES[formula];
    if (s.tree) return s.tree.map(a => a[0]);
    return [s.centre].concat(s.outer.map(o => o[0]));
  }

  // H2O -> H₂O
  function pretty(formula) {
    if (formula === "sugar") return "sugar";
    return formula.replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]);
  }

  function particleWord(formula, plural) {
    const s = plural === false ? "" : "s";
    if (formula === "sugar") return "sugar particle" + s;
    if (formula === "H2O") return "water molecule" + s;
    return pretty(formula) + (elementsIn(formula).length === 1 ? " atom" : " molecule") + s;
  }

  const shapeCache = {};
  function radiusOf(el, sizing) {
    const rel = sizing.equal && !ELEMENTS[el].particle ? 1 : Math.max(ELEMENTS[el].r, sizing.minRel);
    return rel * sizing.unit;
  }

  function shapeOf(formula, sizing) {
    const key = [formula, sizing.unit, sizing.equal, sizing.minRel, sizing.spread].join("@");
    if (shapeCache[key]) return shapeCache[key];
    const s = SPECIES[formula];
    const atoms = [];
    const bond = sizing.spread ? Math.max(s.bond, 0.86) : s.bond;
    if (s.tree) {
      s.tree.forEach(([el, parent, angle], i) => {
        const r = radiusOf(el, sizing);
        if (i === 0) { atoms.push({ el: el, x: 0, y: 0, r: r }); return; }
        const p = atoms[parent];
        const d = (p.r + r) * bond;
        const a = angle * Math.PI / 180;
        atoms.push({ el: el, x: p.x + d * Math.cos(a), y: p.y + d * Math.sin(a), r: r });
      });
    } else {
      const rc = radiusOf(s.centre, sizing);
      s.outer.forEach(([el, angle]) => {
        const ro = radiusOf(el, sizing);
        const d = (rc + ro) * bond;
        const a = angle * Math.PI / 180;
        atoms.push({ el: el, x: d * Math.cos(a), y: d * Math.sin(a), r: ro });
      });
      atoms.push({ el: s.centre, x: 0, y: 0, r: rc });
    }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    atoms.forEach(a => {
      x0 = Math.min(x0, a.x - a.r); x1 = Math.max(x1, a.x + a.r);
      y0 = Math.min(y0, a.y - a.r); y1 = Math.max(y1, a.y + a.r);
    });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    atoms.forEach(a => { a.x -= cx; a.y -= cy; });
    const reach = Math.max(...atoms.map(a => Math.hypot(a.x, a.y) + a.r));
    const shape = { formula: formula, atoms: atoms, reach: reach, w: x1 - x0, h: y1 - y0 };
    shapeCache[key] = shape;
    return shape;
  }

  function placeAtoms(shape, x, y, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    return shape.atoms.map(a => ({
      el: a.el, r: a.r, x: x + a.x * c - a.y * s, y: y + a.x * s + a.y * c,
    }));
  }

  function fits(atoms, placed, gap) {
    for (const a of atoms) {
      if (a.x - a.r < PAD || a.x + a.r > BOX - PAD ||
          a.y - a.r < PAD || a.y + a.r > BOX - PAD) return false;
      for (const b of placed) {
        const need = a.r + b.r + gap;
        const dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy < need * need) return false;
      }
    }
    return true;
  }

  // gas: spread out at random, not touching
  function layoutGas(shapes, rnd, placed) {
    const groups = [];
    shapes.slice().sort((a, b) => b.reach - a.reach).forEach(shape => {
      for (const [tries, gap] of [[500, 7], [400, 3], [300, 0.5]]) {
        for (let t = 0; t < tries; t++) {
          const x = rnd.between(PAD + shape.reach * 0.5, BOX - PAD - shape.reach * 0.5);
          const y = rnd.between(PAD + shape.reach * 0.5, BOX - PAD - shape.reach * 0.5);
          const atoms = placeAtoms(shape, x, y, rnd() * Math.PI * 2);
          if (fits(atoms, placed, gap)) {
            placed.push(...atoms);
            groups.push({ formula: shape.formula, atoms: atoms });
            return;
          }
        }
      }
    });
    return groups;
  }

  // liquid: dropped in one at a time so they settle, jumbled, at the bottom
  function layoutLiquid(shapes, rnd, placed) {
    const groups = [];
    rnd.shuffle(shapes).forEach(shape => {
      let best = null;
      for (let t = 0; t < 16; t++) {
        const x = rnd.between(PAD + shape.reach * 0.4, BOX - PAD - shape.reach * 0.4);
        const rot = rnd() * Math.PI * 2;
        for (let y = BOX - PAD - 1; y > PAD; y -= 1) {
          const atoms = placeAtoms(shape, x, y, rot);
          if (fits(atoms, placed, 1.2)) {
            if (!best || y > best.y) best = { y: y, atoms: atoms };
            break;
          }
        }
      }
      if (best) {
        placed.push(...best.atoms);
        groups.push({ formula: shape.formula, atoms: best.atoms });
      }
    });
    return groups;
  }

  // solid: rows from the bottom.  lump = only part of the box is solid
  // (e.g. sugar before it dissolves), so the rows are kept narrow.
  function layoutSolid(shapes, rnd, placed, lump) {
    const allSingle = shapes.every(s => s.atoms.length === 1);
    const w = Math.max(...shapes.map(s => s.w)) + (allSingle ? 0.6 : 2.5);
    const h = Math.max(...shapes.map(s => s.h)) + (allSingle ? 0.6 : 2.5);
    const rowH = allSingle ? h * 0.87 : h;
    const inner = BOX - 2 * PAD;
    let cols = Math.max(1, Math.floor((inner - (allSingle ? w / 2 : 0)) / w));
    if (lump) cols = Math.min(cols, Math.max(2, Math.ceil(Math.sqrt(shapes.length * 1.6))));
    const maxRows = Math.max(1, Math.floor((inner - h) / rowH) + 1);
    const order = rnd.shuffle(shapes);
    const groups = [];
    const used = Math.min(order.length, maxRows * cols);
    order.slice(0, used).forEach((shape, n) => {
      const row = Math.floor(n / cols);
      const col = n % cols;
      const inRow = Math.min(cols, used - row * cols);
      const rowWidth = inRow * w + (allSingle ? w / 2 : 0);
      const left = (BOX - rowWidth) / 2 + w / 2 + (allSingle && row % 2 ? w / 2 : 0);
      const atoms = placeAtoms(shape, left + col * w, BOX - PAD - h / 2 - row * rowH, 0);
      placed.push(...atoms);
      groups.push({ formula: shape.formula, atoms: atoms });
    });
    return groups;
  }

  // items: [{f, n, s}] - each kind of particle can have its own state
  function layoutBox(items, defaultState, sizing, rnd) {
    const by = { solid: [], liquid: [], gas: [] };
    let total = 0;
    items.forEach(item => {
      const st = by[item.s] ? item.s : (by[defaultState] ? defaultState : "gas");
      for (let n = 0; n < item.n; n++) by[st].push(shapeOf(item.f, sizing));
      total += item.n;
    });
    const placed = [], groups = [];
    if (by.solid.length) {
      const lump = by.liquid.length + by.gas.length > 0;
      groups.push(...layoutSolid(by.solid, rnd, placed, lump));
    }
    if (by.liquid.length) groups.push(...layoutLiquid(by.liquid, rnd, placed));
    if (by.gas.length) groups.push(...layoutGas(by.gas, rnd, placed));
    return { groups: groups, missing: total - groups.length };
  }

  // grey shades (and patterns) for printing without colour
  const GREYS = ["#ffffff", "#111827", "#9ca3af", "url(#P-dots)", "#4b5563",
    "url(#P-stripes)", "#d1d5db", "url(#P-cross)"];
  const DARK = ["#111827", "#4b5563", "#3f3f46", "#7c3aed", "#9f1239", "#a16207",
    "#3b82f6", "#ef4444", "#ea580c"];

  function isDarkFill(fill) {
    if (DARK.includes(fill)) return true;
    const m = /^#([0-9a-f]{6})$/i.exec(fill || "");
    if (!m) return false;
    const c = [0, 2, 4].map(k => {
      const v = parseInt(m[1].substr(k, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 0.3;
  }

  // draws atoms, boxes and the key for one block
  function makePainter(config, blockId) {
    let fills = {};
    const painter = {};

    painter.chooseFills = function (itemLists, overrides) {
      fills = {};
      const seen = [];
      itemLists.forEach(items => items.forEach(item => {
        elementsIn(item.f).forEach(el => { if (!seen.includes(el)) seen.push(el); });
      }));
      if (config.palette === "grey") {
        let next = seen.includes("H") ? 1 : 0;
        seen.forEach(el => {
          if (el === "H") { fills[el] = GREYS[0]; return; }
          fills[el] = GREYS[next % GREYS.length];
          next++;
        });
      } else {
        seen.forEach(el => { fills[el] = (overrides && overrides[el]) || ELEMENTS[el].fill; });
      }
      return seen;
    };

    painter.addPatterns = function (svg) {
      if (config.palette !== "grey") return;
      const defs = svgEl("defs", {}, svg);
      const dots = svgEl("pattern", { id: blockId + "-dots", width: 4, height: 4,
        patternUnits: "userSpaceOnUse" }, defs);
      svgEl("rect", { width: 4, height: 4, fill: "#ffffff" }, dots);
      svgEl("circle", { cx: 2, cy: 2, r: 1, fill: "#111827" }, dots);
      const stripes = svgEl("pattern", { id: blockId + "-stripes", width: 4, height: 4,
        patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
      svgEl("rect", { width: 4, height: 4, fill: "#ffffff" }, stripes);
      svgEl("rect", { width: 2, height: 4, fill: "#111827" }, stripes);
      const cross = svgEl("pattern", { id: blockId + "-cross", width: 5, height: 5,
        patternUnits: "userSpaceOnUse" }, defs);
      svgEl("rect", { width: 5, height: 5, fill: "#e5e7eb" }, cross);
      svgEl("path", { d: "M0 0L5 5M5 0L0 5", stroke: "#111827", "stroke-width": 0.8 }, cross);
    };

    function fillFor(el) {
      return (fills[el] || "#ffffff").replace("url(#P-", "url(#" + blockId + "-");
    }

    painter.drawAtom = function (g, atom) {
      const fill = fillFor(atom.el);
      svgEl("circle", { "class": "cc-atom", cx: atom.x.toFixed(2), cy: atom.y.toFixed(2),
        r: atom.r.toFixed(2), fill: fill }, g);
      if (config.palette !== "grey" && atom.r > 4) {
        svgEl("circle", { "class": "cc-shine", cx: (atom.x - atom.r * 0.35).toFixed(2),
          cy: (atom.y - atom.r * 0.35).toFixed(2), r: (atom.r * 0.28).toFixed(2) }, g);
      }
      if (config.symbols && !ELEMENTS[atom.el].particle) {
        const text = svgEl("text", { "class": "cc-symbol", x: atom.x.toFixed(2),
          y: atom.y.toFixed(2),
          "font-size": Math.max(4, atom.r * (atom.el.length > 1 ? 1.0 : 1.25)).toFixed(1) }, g);
        text.textContent = atom.el;
        const f = fills[atom.el] || "";
        if (isDarkFill(f) || f.startsWith("url")) {
          text.classList.add(f.startsWith("url") ? "cc-symbol-boxed" : "cc-symbol-light");
        }
      }
    };

    painter.drawBox = function (items, defaultState, sizing, rnd, label) {
      const svg = svgEl("svg", { "class": "cc-svg", viewBox: "0 0 " + BOX + " " + BOX,
        role: "img", "aria-label": (label ? label + ": " : "") +
          items.map(i => i.n + " " + particleWord(i.f) + " (" + (i.s || defaultState) + ")").join(", ") });
      painter.addPatterns(svg);
      svgEl("rect", { "class": "cc-frame", x: 1.5, y: 1.5, width: BOX - 3, height: BOX - 3 }, svg);
      const result = layoutBox(items, defaultState, sizing, rnd);
      if (result.missing) {
        console.warn("chemchange: " + result.missing + " particle(s) did not fit in a box");
      }
      result.groups.forEach(group => {
        const g = svgEl("g", { "class": "cc-particle" }, svg);
        group.atoms.forEach(atom => painter.drawAtom(g, atom));
      });
      return svg;
    };

    painter.keyText = function (el) {
      if (ELEMENTS[el].particle) return "= " + capitalise(ELEMENTS[el].name) + " particle";
      return "= " + (config.key === "symbols" ? el : capitalise(ELEMENTS[el].name) + " atom");
    };

    painter.drawKey = function (keyRow, elements) {
      keyRow.textContent = "";
      if (!elements.length) return;
      keyRow.appendChild(htmlEl("span", "cc-key-title", "Key:"));
      elements.forEach(el => {
        const item = htmlEl("span", "cc-key-item");
        const svg = svgEl("svg", { "class": "cc-key-svg", viewBox: "0 0 24 24",
          "aria-hidden": "true" }, item);
        painter.addPatterns(svg);
        painter.drawAtom(svg, { el: el, x: 12, y: 12, r: 9.5 });
        item.appendChild(htmlEl("span", "cc-key-text", painter.keyText(el)));
        keyRow.appendChild(item);
      });
    };

    painter.keySvg = function (el) {
      const svg = svgEl("svg", { viewBox: "0 0 24 24" });
      painter.addPatterns(svg);
      painter.drawAtom(svg, { el: el, x: 12, y: 12, r: 10.5 });
      return svg;
    };

    return painter;
  }

  function arrowSvg() {
    const svg = svgEl("svg", { "class": "cc-arrow-svg", viewBox: "0 0 80 14",
      preserveAspectRatio: "none", "aria-hidden": "true" });
    svgEl("line", { x1: 2, y1: 7, x2: 68, y2: 7 }, svg);
    svgEl("polygon", { points: "80,7 66,0 66,14" }, svg);
    return svg;
  }

  /* =====================================================================
     changetype: the changes that can be generated
     Must match PHYSICAL_CHANGES and CHEMICAL_CHANGES in chemchange.py
     ===================================================================== */

  const I = (f, n, s) => ({ f: f, n: n, s: s || "gas" });
  const CHANGES = {
    // physical
    melting: { name: "Ice melting", before: [I("H2O", 12, "solid")], after: [I("H2O", 12, "liquid")] },
    freezing: { name: "Water freezing", before: [I("H2O", 12, "liquid")], after: [I("H2O", 12, "solid")] },
    boiling: { name: "Water boiling", before: [I("H2O", 12, "liquid")], after: [I("H2O", 12, "gas")] },
    condensing: { name: "Steam condensing", before: [I("H2O", 12, "gas")], after: [I("H2O", 12, "liquid")] },
    "dry-ice": { name: "Dry ice (solid carbon dioxide) subliming",
      before: [I("CO2", 10, "solid")], after: [I("CO2", 10, "gas")] },
    iodine: { name: "Iodine subliming", before: [I("I2", 8, "solid")], after: [I("I2", 8, "gas")] },
    bromine: { name: "Bromine evaporating", before: [I("Br2", 8, "liquid")], after: [I("Br2", 8, "gas")] },
    dissolving: { name: "Sugar dissolving in water",
      before: [I("H2O", 16, "liquid"), I("sugar", 6, "solid")],
      after: [I("H2O", 16, "liquid"), I("sugar", 6, "liquid")] },
    // chemical
    "hydrogen-burning": { name: "Hydrogen burning in oxygen",
      before: [I("H2", 6), I("O2", 3)], after: [I("H2O", 6)] },
    "methane-burning": { name: "Methane (natural gas) burning",
      before: [I("CH4", 2), I("O2", 4)], after: [I("CO2", 2), I("H2O", 4)] },
    ammonia: { name: "Nitrogen and hydrogen making ammonia",
      before: [I("N2", 2), I("H2", 6)], after: [I("NH3", 4)] },
    "hydrogen-chloride": { name: "Hydrogen reacting with chlorine",
      before: [I("H2", 4), I("Cl2", 4)], after: [I("HCl", 8)] },
    "carbon-monoxide-burning": { name: "Carbon monoxide burning",
      before: [I("CO", 4), I("O2", 2)], after: [I("CO2", 4)] },
    "carbon-burning": { name: "Carbon burning in oxygen",
      before: [I("C", 5, "solid"), I("O2", 5)], after: [I("CO2", 5)] },
    "nitrogen-dioxide": { name: "Nitrogen monoxide reacting with oxygen",
      before: [I("NO", 4), I("O2", 2)], after: [I("NO2", 4)] },
    "hydrogen-fluoride": { name: "Hydrogen reacting with fluorine",
      before: [I("H2", 4), I("F2", 4)], after: [I("HF", 8)] },
    "nitrogen-monoxide": { name: "Nitrogen reacting with oxygen (in lightning)",
      before: [I("N2", 3), I("O2", 3)], after: [I("NO", 6)] },
    electrolysis: { name: "Splitting water with electricity (electrolysis)",
      before: [I("H2O", 6, "liquid")], after: [I("H2", 6), I("O2", 3)] },
    ozone: { name: "Ozone breaking down into oxygen",
      before: [I("O3", 4)], after: [I("O2", 6)] },
    "hydrogen-sulfide-burning": { name: "Hydrogen sulfide burning",
      before: [I("H2S", 2), I("O2", 3)], after: [I("H2O", 2), I("SO2", 2)] },
  };
  const PHYSICAL_KEYS = ["melting", "freezing", "boiling", "condensing", "dry-ice",
    "iodine", "bromine", "dissolving"];

  function kindsOf(items) {
    return Array.from(new Set(items.map(i => i.f))).sort();
  }

  function changeKind(pair) {
    return kindsOf(pair.before).join(" ") === kindsOf(pair.after).join(" ")
      ? "physical" : "chemical";
  }

  const MOVES = {
    "solid>liquid": ["melting", "have moved out of their rows and can now slide past each other"],
    "liquid>solid": ["freezing", "have stopped sliding past each other and are packed in rows"],
    "liquid>gas": ["evaporation", "have spread far apart and move about freely"],
    "gas>liquid": ["condensation", "have come close together"],
    "solid>gas": ["sublimation", "have left their rows and spread far apart"],
    "gas>solid": ["deposition", "have come together and are packed in rows"],
  };

  function stateOf(items, f, fallback) {
    const item = items.find(i => i.f === f);
    return (item && item.s) || fallback;
  }

  function explainPair(pair, defaultState) {
    if (pair.explain) return pair.explain;
    if (changeKind(pair) === "physical") {
      const kinds = kindsOf(pair.before);
      const states = kinds.map(f => [f, stateOf(pair.before, f, defaultState),
        stateOf(pair.after, f, defaultState)]);
      const same = "the same " + listWords(kinds.map(f => particleWord(f))) +
        " are there before and after.";
      // dissolving: a solid that ends up spread through a liquid
      const solute = states.find(([, a, b]) => a === "solid" && b === "liquid");
      const solvent = states.find(([f, a, b]) => a === "liquid" && b === "liquid");
      if (solute && solvent && kinds.length > 1) {
        return "Physical change (dissolving): " + same + " The " + particleWord(solute[0]) +
          " have spread out between the " + particleWord(solvent[0]) +
          ". No atoms have regrouped, so no new substance is made.";
      }
      const changed = states.find(([, a, b]) => a !== b);
      if (changed) {
        const move = MOVES[changed[1] + ">" + changed[2]];
        if (move) {
          return "Physical change (" + move[0] + "): " + same + " They " + move[1] +
            ". No atoms have regrouped, so no new substance is made.";
        }
      }
      return "Physical change: " + same + " They have only moved. No new substance is made.";
    }
    const before = kindsOf(pair.before), after = kindsOf(pair.after);
    const made = after.filter(f => !before.includes(f));
    return "Chemical change: the atoms have regrouped into new particles. Before: " +
      listWords(before.map(pretty)) + ". After: " + listWords(after.map(pretty)) + ". " +
      listWords(made.map(pretty)) + (made.length > 1 ? " are new substances" : " is a new substance") +
      ". The same atoms are there before and after; they are only joined differently.";
  }

  function makePairs(config, rnd) {
    const keys = config.changes && config.changes.length ? config.changes : Object.keys(CHANGES);
    const phys = keys.filter(k => PHYSICAL_KEYS.includes(k));
    const chem = keys.filter(k => !PHYSICAL_KEYS.includes(k));
    const n = config.pairCount;
    const take = (list, count) => {
      const out = [];
      let bag = rnd.shuffle(list);
      while (out.length < count && list.length) {
        if (!bag.length) bag = rnd.shuffle(list);
        out.push(bag.pop());
      }
      return out;
    };
    let chosen;
    if (config.task === "which") {
      const findList = config.find === "physical" ? phys : chem;
      const otherList = config.find === "physical" ? chem : phys;
      chosen = take(findList.length ? findList : keys, 1)
        .concat(take(otherList.length ? otherList : keys, n - 1));
    } else if (n >= 2 && phys.length && chem.length) {
      // at least one of each, then others not already used, if possible
      chosen = take(phys, 1).concat(take(chem, 1));
      const rest = rnd.shuffle(keys.filter(k => !chosen.includes(k)));
      while (chosen.length < n && rest.length) chosen.push(rest.pop());
      while (chosen.length < n) chosen.push(rnd.pick(keys));
    } else {
      chosen = take(keys, n);
    }
    return rnd.shuffle(chosen).map(key => {
      const c = CHANGES[key];
      const copy = items => items.map(i => ({ f: i.f, n: i.n, s: i.s }));
      return { name: c.name, before: copy(c.before), after: copy(c.after), explain: "", key: key };
    });
  }

  /* =====================================================================
     changetype block
     ===================================================================== */

  function initChangeType(root, config) {
    const blockId = "cc" + (++blockCounter);
    const sizing = {
      unit: typeof config.size === "number" ? config.size : (ATOM_SIZE[config.size] || ATOM_SIZE.medium),
      equal: config.atomSizes === "equal",
      minRel: config.symbols ? 0.8 : 0,
      spread: !!config.symbols,
    };
    const painter = makePainter(config, blockId);
    const generated = !config.pairs;
    const task = config.task;
    const find = config.find;
    const keywords = config.keywords || [];
    const state = { seed: config.seed >>> 0, pairs: [], choices: [], answerShown: false };

    /* ----- page structure ----- */
    if (config.title) root.appendChild(htmlEl("div", "cc-title", config.title));
    const question = htmlEl("div", "cc-question");
    if (task === "which") {
      question.textContent = "Which diagram shows a " + find + " change?";
    } else if (task === "classify") {
      question.textContent = "Does each diagram show a physical change or a chemical change?";
    }
    if (task !== "none") root.appendChild(question);
    const keyRow = htmlEl("div", "cc-key");
    if (config.key !== "none") root.appendChild(keyRow);
    const grid = htmlEl("div", "cc-pairs");
    grid.style.setProperty("--cc-columns", config.columns);
    root.appendChild(grid);

    // written explanation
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
    btnPng.title = "Save the diagrams as a picture";
    const sizeGroup = htmlEl("span", "cc-size");
    sizeGroup.appendChild(htmlEl("span", "cc-size-label", "Size"));
    const btnSmaller = button("−", "cc-size-btn");
    const btnBigger = button("+", "cc-size-btn");
    btnSmaller.setAttribute("aria-label", "Smaller particles");
    btnBigger.setAttribute("aria-label", "Bigger particles");
    sizeGroup.append(btnSmaller, btnBigger);
    if (task !== "none") {
      controls.append(btnCheck);
      if (!config.noSolution) controls.append(btnAnswer);
      controls.append(btnReset);
    }
    if (config.dynamic) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    if (!config.noSizeButtons) controls.append(sizeGroup);
    const feedback = makeFeedback(root);
    root.append(controls, feedback);

    const instructions = htmlEl("div", "cc-instructions cc-noprint");
    root.appendChild(instructions);

    /* ----- building the pairs ----- */
    const cells = [];

    function correctCount() {
      return state.pairs.filter(p => p.kind === find).length;
    }

    function setInstructions() {
      let text = "";
      if (task === "classify") {
        text = "Choose Physical or Chemical under each diagram";
      } else if (task === "which") {
        text = correctCount() > 1
          ? "Choose every diagram that shows a " + find + " change"
          : "Choose the diagram that shows a " + find + " change";
      }
      if (text) {
        if (explainBox) text += ", write your explanation";
        text += ", then press Check.";
      }
      if (config.dynamic) text += (text ? " " : "") + "Press " + btnNew.textContent + " for " +
        (generated ? "different changes." : "a new drawing.");
      instructions.textContent = text;
    }

    function build(keep) {
      const saved = keep ? { choices: state.choices.slice(), shown: state.answerShown } : null;
      const setRnd = makeRandom(state.seed);
      const rnd = makeRandom((state.seed ^ 0x5bd1e995) >>> 0);
      state.pairs = generated ? makePairs(config, setRnd)
        : config.pairs.map(p => ({ name: p.name, before: p.before, after: p.after, explain: p.explain }));
      state.pairs.forEach((p, i) => {
        p.kind = changeKind(p);
        p.letter = config.noLabels ? "" : (LETTERS[i] || String(i + 1));
      });
      state.choices = state.pairs.map(() => null);
      state.answerShown = false;

      const all = [];
      state.pairs.forEach(p => { all.push(p.before, p.after); });
      const elements = painter.chooseFills(all);
      painter.drawKey(keyRow, elements);
      root._ccKeyElements = elements;
      grid.textContent = "";
      cells.length = 0;

      state.pairs.forEach((pair, i) => {
        const cell = htmlEl("div", "cc-pair");
        if (pair.letter) cell.appendChild(htmlEl("div", "cc-pair-letter", pair.letter));
        const row = htmlEl("div", "cc-pair-row");
        const side = (word, items) => {
          const s = htmlEl("div", "cc-side");
          s.appendChild(htmlEl("div", "cc-side-label", word));
          s.appendChild(painter.drawBox(items, config.state, sizing, rnd, word));
          return s;
        };
        const arrow = htmlEl("div", "cc-arrow");
        const name = htmlEl("span", "cc-arrow-text");
        arrow.append(name, arrowSvg());
        row.append(side("Before", pair.before), arrow, side("After", pair.after));
        cell.appendChild(row);
        const entry = { cell: cell, name: name, buttons: [], mark: null, explain: null, line: null };
        if (task !== "none") {
          const choices = htmlEl("div", "cc-choices cc-noprint");
          const opts = task === "classify"
            ? [["physical", "Physical change"], ["chemical", "Chemical change"]]
            : [["yes", "Choose " + (pair.letter || "this one")]];
          opts.forEach(([value, label]) => {
            const b = button(label, "cc-choice");
            b.dataset.value = value;
            b.setAttribute("aria-pressed", "false");
            b.addEventListener("click", () => choose(i, state.choices[i] === value ? null : value));
            choices.appendChild(b);
            entry.buttons.push(b);
          });
          cell.appendChild(choices);
          entry.mark = htmlEl("div", "cc-mark cc-noprint");
          entry.mark.setAttribute("aria-live", "polite");
          cell.appendChild(entry.mark);
          if (task === "classify") {
            entry.line = htmlEl("div", "cc-answer-line");
            cell.appendChild(entry.line);
          }
        }
        entry.explain = htmlEl("div", "cc-explain");
        cell.appendChild(entry.explain);
        grid.appendChild(cell);
        cells.push(entry);
      });

      feedback.set("", "");
      if (model) model.textContent = "";
      if (saved && saved.choices.length === state.choices.length) {
        state.choices = saved.choices;
        if (saved.shown) fillAnswers();
      }
      setInstructions();
      refresh();
    }

    function refresh() {
      cells.forEach((entry, i) => {
        const value = state.choices[i];
        entry.buttons.forEach(b => {
          const on = b.dataset.value === value;
          b.classList.toggle("cc-choice-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.disabled = state.answerShown;
        });
        if (entry.line) entry.line.textContent =
          value ? capitalise(value) + " change" : "";
        entry.cell.classList.toggle("cc-chosen", task === "which" && value === "yes");
        entry.name.textContent = (config.names || state.answerShown) ? (state.pairs[i].name || "") : "";
      });
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown;
      if (textarea) textarea.disabled = state.answerShown;
    }

    function choose(i, value) {
      if (state.answerShown) return;
      if (task === "which" && value && correctCount() === 1) {
        // only one can be right, so choosing one clears the others
        state.choices = state.choices.map(() => null);
      }
      state.choices[i] = value;
      cells.forEach(entry => {
        entry.cell.classList.remove("cc-right", "cc-wrong");
        if (entry.mark) entry.mark.textContent = "";
      });
      refresh();
    }

    function keywordsMissing() {
      const text = (textarea ? textarea.value : "").toLowerCase();
      return keywords.filter(word => {
        const stem = word.toLowerCase().replace(/s$/, "");
        return !new RegExp("\\b" + stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(text);
      });
    }

    function checkExplanation() {
      if (!textarea) return true;
      const text = textarea.value.trim();
      let ok = false;
      if (!text) {
        wordMark.textContent = "Write your explanation in the box.";
        wordMark.className = "cc-word-mark cc-noprint cc-word-bad";
      } else {
        const missing = keywordsMissing();
        if (missing.length) {
          wordMark.textContent = "Use the word" + (missing.length > 1 ? "s " : " ") +
            listWords(missing.map(w => "“" + w + "”")) + " in your explanation.";
          wordMark.className = "cc-word-mark cc-noprint cc-word-bad";
        } else {
          wordMark.textContent = keywords.length
            ? "✓ Your explanation uses the word" + (keywords.length > 1 ? "s " : " ") +
              listWords(keywords.map(w => "“" + w + "”")) + ". Compare it with the answer when it is shown."
            : "✓ Explanation written. Compare it with the answer when it is shown.";
          wordMark.className = "cc-word-mark cc-noprint cc-word-good";
          ok = true;
        }
      }
      return ok;
    }

    function check() {
      let allRight = false;
      cells.forEach(entry => entry.cell.classList.remove("cc-right", "cc-wrong"));
      if (task === "classify") {
        let right = 0, blank = 0;
        state.pairs.forEach((pair, i) => {
          const entry = cells[i];
          const value = state.choices[i];
          if (!value) { blank++; entry.mark.textContent = ""; return; }
          const ok = value === pair.kind;
          if (ok) right++;
          entry.cell.classList.add(ok ? "cc-right" : "cc-wrong");
          entry.mark.textContent = ok ? "✓ Correct" : "✗ Try again";
        });
        const total = state.pairs.length;
        allRight = right === total;
        feedback.set(allRight ? "All " + total + " correct." :
          right + " out of " + total + " correct." +
          (blank ? " " + blank + " diagram" + (blank > 1 ? "s have" : " has") + " no answer yet." : ""),
          allRight ? "good" : (right ? "info" : "bad"));
      } else {
        const want = correctCount();
        let right = 0, wrong = 0;
        state.pairs.forEach((pair, i) => {
          const entry = cells[i];
          entry.mark.textContent = "";
          if (state.choices[i] !== "yes") return;
          const ok = pair.kind === find;
          if (ok) right++; else wrong++;
          entry.cell.classList.add(ok ? "cc-right" : "cc-wrong");
          entry.mark.textContent = ok ? "✓ Correct" : "✗ This is a " + pair.kind + " change";
        });
        allRight = right === want && wrong === 0;
        if (right + wrong === 0) feedback.set("Choose a diagram first.", "bad");
        else if (allRight) feedback.set(want > 1 ? "Correct. You found all " + want + "." : "Correct.", "good");
        else if (wrong) feedback.set("Not quite. Look for diagrams where the " +
          (find === "chemical" ? "atoms have regrouped into new particles." :
            "same particles are there before and after."), "bad");
        else feedback.set("Correct so far. There " + (want - right > 1 ? "are " + (want - right) + " more." :
          "is one more."), "info");
      }
      const wordsOk = checkExplanation();
      if (allRight && wordsOk) announceComplete(root, "check", "changetype");
      else if (allRight && textarea) {
        feedback.set(feedback.textContent + " Now finish your explanation.", "info");
      }
    }

    function modelAnswer() {
      const chemLetters = state.pairs.filter(p => p.kind === "chemical");
      const physLetters = state.pairs.filter(p => p.kind === "physical");
      const letters = list => listWords(list.map(p => p.letter || p.name || "?"));
      const parts = [];
      if (task === "which") {
        const found = find === "chemical" ? chemLetters : physLetters;
        parts.push((found.length > 1 ? "Diagrams " : "Diagram ") + letters(found) +
          (found.length > 1 ? " show" : " shows") + " a " + find + " change.");
      }
      parts.push("In a chemical change the atoms regroup (rearrange) to make new molecules, so a new substance is made. " +
        "In a physical change the same particles are there before and after; they are only rearranged or spread out, so no new substance is made.");
      if (task === "which" && find === "chemical" && chemLetters.length) {
        const p = chemLetters[0];
        const before = kindsOf(p.before), after = kindsOf(p.after);
        parts.push("In " + (p.letter || "it") + " the atoms in " + listWords(before.map(pretty)) +
          " have regrouped to make " + listWords(after.filter(f => !before.includes(f)).map(pretty)) + ".");
      }
      return "Answer: " + parts.join(" ");
    }

    function fillAnswers() {
      state.pairs.forEach((pair, i) => {
        if (task === "classify") state.choices[i] = pair.kind;
        if (task === "which") state.choices[i] = pair.kind === find ? "yes" : null;
        cells[i].cell.classList.remove("cc-right", "cc-wrong");
        if (cells[i].mark) cells[i].mark.textContent = "";
        cells[i].explain.textContent = explainPair(pair, config.state);
      });
      state.answerShown = true;
      if (model) model.textContent = modelAnswer();
    }

    function showAnswer() {
      fillAnswers();
      feedback.set("The answers are shown. Press Start again to have another go" +
        (config.dynamic && generated ? ", or New set for different changes." : "."), "info");
      refresh();
      announceComplete(root, "answer", "changetype");
    }

    function startAgain() {
      state.choices = state.choices.map(() => null);
      state.answerShown = false;
      cells.forEach(entry => {
        entry.cell.classList.remove("cc-right", "cc-wrong");
        if (entry.mark) entry.mark.textContent = "";
        entry.explain.textContent = "";
      });
      if (textarea) {
        textarea.value = "";
        printText.textContent = "";
        wordMark.textContent = "";
        model.textContent = "";
      }
      feedback.set("", "");
      refresh();
    }

    function changeSize(direction) {
      const steps = direction > 0 ? SIZE_STEPS.filter(v => v > sizing.unit + 0.01)
        : SIZE_STEPS.filter(v => v < sizing.unit - 0.01).reverse();
      if (!steps.length) return;
      sizing.unit = steps[0];
      build(true);
      btnSmaller.disabled = sizing.unit <= SIZE_STEPS[0];
      btnBigger.disabled = sizing.unit >= SIZE_STEPS[SIZE_STEPS.length - 1];
    }

    /* ----- Save PNG ----- */
    async function savePng() {
      const SCALE = 2, M = 30, BOXPX = 220, ARROW = 90, GAP = 44;
      const n = state.pairs.length;
      const cols = Math.max(1, Math.min(config.columns, n));
      const rows = Math.ceil(n / cols);
      const pairW = 2 * BOXPX + ARROW;
      const contentW = cols * pairW + (cols - 1) * GAP;
      const ctx0 = document.createElement("canvas").getContext("2d");
      ctx0.font = "15px " + FONT;
      const explains = state.pairs.map((p, i) =>
        state.answerShown ? wrapText(ctx0, cells[i].explain.textContent, pairW) : []);
      const letterH = state.pairs.some(p => p.letter) ? 30 : 0;
      const lineH = task === "classify" ? 46 : (task === "which" ? 30 : 0);
      const rowH = [];
      for (let r = 0; r < rows; r++) {
        const most = Math.max(0, ...explains.slice(r * cols, r * cols + cols).map(l => l.length));
        rowH.push(letterH + 26 + BOXPX + lineH + (most ? most * 19 + 10 : 0));
      }
      const elements = root._ccKeyElements || [];
      const showKey = config.key !== "none" && elements.length;
      ctx0.font = "17px " + FONT;
      const keyLines = [];
      if (showKey) {
        ctx0.font = "bold 17px " + FONT;
        let x = ctx0.measureText("Key:").width + 14;
        ctx0.font = "17px " + FONT;
        let line = [];
        elements.forEach(el => {
          const w = 26 + 6 + ctx0.measureText(painter.keyText(el)).width + 22;
          if (line.length && x + w > contentW) { keyLines.push(line); line = []; x = 0; }
          line.push({ el: el, x: x });
          x += w;
        });
        keyLines.push(line);
      }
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
      const keyH = showKey ? keyLines.length * 32 + 14 : 0;
      const width = contentW + 2 * M;
      const height = M + titleH + qH + keyH + rowH.reduce((a, b) => a + b, 0) +
        (rows - 1) * GAP + explainH + M;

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
      if (qH) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 18px " + FONT;
        questionLines.forEach((t, k) => ctx.fillText(t, M, y + 11 + k * 24));
        y += qH;
      }
      if (showKey) {
        for (let li = 0; li < keyLines.length; li++) {
          const ly = y + li * 32 + 13;
          if (li === 0) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 17px " + FONT;
            ctx.fillText("Key:", M, ly);
          }
          for (const item of keyLines[li]) {
            const img = await svgImage(painter.keySvg(item.el), 26, 26);
            ctx.drawImage(img, M + item.x, ly - 13, 26, 26);
            ctx.fillStyle = "#334155";
            ctx.font = "17px " + FONT;
            ctx.fillText(painter.keyText(item.el), M + item.x + 32, ly);
          }
        }
        y += keyH;
      }
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (i >= n) break;
          const pair = state.pairs[i];
          const x = M + c * (pairW + GAP);
          let py = y;
          ctx.textAlign = "left";
          if (pair.letter) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 20px " + FONT;
            ctx.fillText(pair.letter, x, py + 13);
            py += letterH;
          }
          ctx.textAlign = "center";
          ctx.fillStyle = "#334155";
          ctx.font = "bold 16px " + FONT;
          ctx.fillText("Before", x + BOXPX / 2, py + 10);
          ctx.fillText("After", x + BOXPX + ARROW + BOXPX / 2, py + 10);
          py += 26;
          const svgs = cells[i].cell.querySelectorAll("svg.cc-svg");
          ctx.drawImage(await svgImage(svgs[0], BOXPX, BOXPX), x, py, BOXPX, BOXPX);
          ctx.drawImage(await svgImage(svgs[1], BOXPX, BOXPX), x + BOXPX + ARROW, py, BOXPX, BOXPX);
          // arrow
          const mid = py + BOXPX / 2, x0 = x + BOXPX + 12, x1 = x + BOXPX + ARROW - 12;
          ctx.strokeStyle = "#334155";
          ctx.fillStyle = "#334155";
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1 - 10, mid); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x1, mid); ctx.lineTo(x1 - 14, mid - 8);
          ctx.lineTo(x1 - 14, mid + 8); ctx.closePath(); ctx.fill();
          const name = cells[i].name.textContent;
          if (name) {
            ctx.font = "bold 13px " + FONT;
            wrapText(ctx, name, ARROW - 4).reverse()
              .forEach((t, k) => ctx.fillText(t, (x0 + x1) / 2, mid - 16 - k * 16));
          }
          py += BOXPX;
          if (task === "classify") {
            const ly = py + 36;
            ctx.strokeStyle = "#111827";
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(x + 60, ly); ctx.lineTo(x + pairW - 60, ly); ctx.stroke();
            if (state.choices[i]) {
              ctx.fillStyle = "#111827";
              ctx.font = "bold 16px " + FONT;
              ctx.fillText(capitalise(state.choices[i]) + " change", x + pairW / 2, ly - 12);
            }
            py += lineH;
          } else if (task === "which") {
            if (state.choices[i] === "yes") {
              ctx.fillStyle = "#1e3a8a";
              ctx.font = "bold 16px " + FONT;
              ctx.fillText("✓ Chosen", x + pairW / 2, py + 16);
            }
            py += lineH;
          }
          ctx.textAlign = "left";
          ctx.fillStyle = "#1e3a8a";
          ctx.font = "15px " + FONT;
          explains[i].forEach((t, k) => ctx.fillText(t, x, py + 12 + k * 19));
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
      downloadCanvas(canvas, config.title, "physical or chemical change");
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      build();
      if (textarea) startAgain();
    });
    btnPrint.addEventListener("click", () => printBlock(root));
    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      savePng().catch(error => {
        console.error("changetype: could not save the picture", error);
        feedback.set("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });
    btnSmaller.addEventListener("click", () => changeSize(-1));
    btnBigger.addEventListener("click", () => changeSize(1));
    root._ccState = state;          // used by tests

    build();
    btnSmaller.disabled = sizing.unit <= SIZE_STEPS[0];
    btnBigger.disabled = sizing.unit >= SIZE_STEPS[SIZE_STEPS.length - 1];
  }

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

  // Must match COLOUR_NAMES in chemchange.py
  const COLOURS = {
    clear: "#e0f2fe", colourless: "#e0f2fe", colorless: "#e0f2fe",
    "pale blue": "#bfdbfe", "light blue": "#bfdbfe", blue: "#3b82f6", "dark blue": "#1e40af",
    "pale green": "#bbf7d0", "light green": "#bbf7d0", green: "#22c55e", "dark green": "#166534",
    "pale yellow": "#fef9c3", yellow: "#facc15", "yellow-brown": "#ca8a04",
    orange: "#fb923c", "orange-brown": "#c2410c", red: "#ef4444", pink: "#f9a8d4",
    purple: "#a855f7", brown: "#92400e", "blue-black": "#1e1b4b", black: "#111827",
    white: "#ffffff", milky: "#f1f5f9", grey: "#9ca3af", gray: "#9ca3af", silver: "#cbd5e1",
  };

  function colourOf(name, fallback) {
    if (!name) return fallback;
    if (name === "none") return null;
    if (name.charAt(0) === "#") return name;
    return COLOURS[name] || fallback;
  }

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
  function vesselGeometry(type, cx) {
    if (type === "beaker") {
      return { type: type, cx: cx, half: 40, top: 62, bottom: 166, liquidTop: 108,
        outline: "M" + (cx - 45) + " 58L" + (cx - 40) + " 64V166H" + (cx + 40) + "V64L" + (cx + 45) + " 58",
        inside: "M" + (cx - 40) + " 64V166H" + (cx + 40) + "V64Z" };
    }
    if (type === "dish") {
      return { type: type, cx: cx, half: 50, top: 118, bottom: 158, liquidTop: 134,
        outline: "M" + (cx - 50) + " 118C" + (cx - 46) + " 164 " + (cx + 46) + " 164 " + (cx + 50) + " 118",
        inside: "M" + (cx - 50) + " 118C" + (cx - 46) + " 164 " + (cx + 46) + " 164 " + (cx + 50) + " 118Z" };
    }
    return { type: "tube", cx: cx, half: 18, top: 38, bottom: 168, liquidTop: 100,
      outline: "M" + (cx - 18) + " 38V150A18 18 0 0 0 " + (cx + 18) + " 150V38",
      inside: "M" + (cx - 18) + " 38V150A18 18 0 0 0 " + (cx + 18) + " 150V38Z" };
  }

  function drawVessel(svg, g, liquid, uid) {
    const clipId = uid + "-clip";
    const defs = svgEl("defs", {}, svg);
    const clip = svgEl("clipPath", { id: clipId }, defs);
    svgEl("path", { d: g.inside }, clip);
    const inner = svgEl("g", { "clip-path": "url(#" + clipId + ")" }, svg);
    svgEl("path", { d: g.inside, fill: "#f8fafc", opacity: 0.6 }, inner);
    if (liquid) {
      if (g.type === "dish") {
        // contents of a dish: a low mound
        svgEl("path", { d: "M" + (g.cx - 46) + " 150Q" + g.cx + " " + (g.liquidTop - 10) + " " +
          (g.cx + 46) + " 150Z", fill: liquid, stroke: "#64748b", "stroke-width": 1 }, inner);
      } else {
        svgEl("rect", { x: g.cx - g.half - 2, y: g.liquidTop, width: 2 * g.half + 4,
          height: g.bottom - g.liquidTop + 4, fill: liquid, opacity: 0.85 }, inner);
        svgEl("line", { x1: g.cx - g.half, y1: g.liquidTop, x2: g.cx + g.half, y2: g.liquidTop,
          stroke: "#64748b", "stroke-width": 1.2, opacity: 0.7 }, inner);
      }
    }
    if (g.type === "tube" || g.type === "beaker") {
      // glass shine
      svgEl("rect", { x: g.cx - g.half + 5, y: g.top + 8, width: 4,
        height: (g.bottom - g.top) * 0.6, rx: 2, fill: "#ffffff", opacity: 0.7 }, svg);
    }
    svgEl("path", { d: g.outline, fill: "none", stroke: "#334155", "stroke-width": 3,
      "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    if (g.type === "tube") {
      svgEl("path", { d: "M" + (g.cx - 23) + " 38H" + (g.cx + 23), stroke: "#334155",
        "stroke-width": 3, "stroke-linecap": "round" }, svg);
    }
    return inner;
  }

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
    const blockId = "cc" + (++blockCounter);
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
    const blockId = "cc" + (++blockCounter);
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
    const blockId = "cc" + (++blockCounter);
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

  /* =====================================================================
     start
     ===================================================================== */

  function initAll() {
    document.querySelectorAll(".cc-block").forEach(root => {
      if (root.dataset.ccReady) return;
      root.dataset.ccReady = "true";
      let config;
      try {
        config = JSON.parse(root.dataset.config);
      } catch (error) {
        root.textContent = "chemchange: could not read the directive settings.";
        return;
      }
      root.textContent = "";
      if (root.classList.contains("cc-evidence")) initEvidence(root, config);
      else if (root.classList.contains("cc-reaction")) initReaction(root, config);
      else if (root.classList.contains("cc-mass")) initMass(root, config);
      else initChangeType(root, config);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each chemchange block. In full screen the
   block fills the screen and the A− / A+ buttons make everything bigger for
   the board. */
(function () {
  "use strict";
  const PREFIX = "cc";
  const SELECTOR = ".cc-block";
  const ZOOM_STEP = 0.15, ZOOM_MIN = 0.8, ZOOM_MAX = 2.5, ZOOM_START = 1;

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
    block.dataset.fsReady = "true";
    const state = { on: false, pseudo: false, zoom: ZOOM_START };
    const toolbar = document.createElement("div");
    toolbar.className = PREFIX + "-fs-toolbar";
    const btnSmaller = button(PREFIX + "-fs-zoom", "A−", "Smaller");
    const btnBigger = button(PREFIX + "-fs-zoom", "A+", "Bigger");
    const btnFull = button(PREFIX + "-fs-toggle", "");
    toolbar.append(btnSmaller, btnBigger, btnFull);
    block.prepend(toolbar);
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
