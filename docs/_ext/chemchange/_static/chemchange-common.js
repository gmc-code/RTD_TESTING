/* chemchange-common - shared code for the chemchange extension.

   The chemchange extension has four directives, each in its own file:
     changetype.js        physical or chemical change (particle diagrams)
     changeevidence.js    evidence of a chemical change
     reactiontype.js      types of reactions
     massconservation.js  conservation of mass

   This file is loaded first.  It holds the helpers, the atom and particle
   drawing, the liquid colours and vessels (used by changeevidence and
   reactiontype) and the start-up code, and shares them with the other
   files as window.ChemChange.  Each directive file registers its start
   function, and every block on the page is started in page order once
   the page has loaded.

   Everything random comes from a seeded generator, so the same seed always
   draws the same picture.  "New set" picks a new seed. */
(function () {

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


  function nextBlockId() {
    return "cc" + (++blockCounter);
  }

  /* =====================================================================
     liquid colours and vessels (used by changeevidence and reactiontype)
     ===================================================================== */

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

  // one kind of particle in a change: formula, number and state
  const I = (f, n, s) => ({ f: f, n: n, s: s || "gas" });

  /* =====================================================================
     start
     ===================================================================== */

  // each directive file registers a test (is this block mine?) and its
  // start function
  const starters = [];
  let started = false;

  function startBlock(root, init) {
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
    init(root, config);
  }

  function register(test, init) {
    starters.push({ test: test, init: init });
    // registered after the page has loaded: start this directive's blocks now
    if (started) {
      document.querySelectorAll(".cc-block").forEach(root => { if (test(root)) startBlock(root, init); });
    }
  }

  function startAll() {
    started = true;
    document.querySelectorAll(".cc-block").forEach(root => {
      const starter = starters.find(s => s.test(root));
      if (starter) startBlock(root, starter.init);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAll);
  } else {
    startAll();
  }

  window.ChemChange = {
    SVG_NS, BOX, PAD, LETTERS, ATOM_SIZE, SIZE_STEPS,
    FONT, svgEl, htmlEl, button, capitalise, listWords,
    makeRandom, hashText, wrapText, SVG_STYLE, svgImage, downloadCanvas,
    printBlock, announceComplete, makeFeedback, ELEMENTS, mono, molecule,
    bent, tree, NITRATE_WITH, SPECIES, elementsIn, pretty,
    particleWord, shapeCache, radiusOf, shapeOf, placeAtoms, fits,
    layoutGas, layoutLiquid, layoutSolid, layoutBox, GREYS, DARK,
    isDarkFill, makePainter, arrowSvg, nextBlockId, COLOURS, colourOf,
    vesselGeometry, drawVessel, I, register,
  };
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
