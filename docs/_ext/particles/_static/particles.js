/* particles directive - particle diagrams in boxes.

   Atoms are drawn as coloured circles; atoms in a molecule overlap.  The
   particles are spread out (gas), jumbled together at the bottom (liquid) or
   packed in rows at the bottom (solid).

   Everything random comes from a seeded generator, so the same seed always
   draws the same picture.  "New set" picks a new seed.

   With no boxes in the directive, a set is made from box types (element made
   of atoms, compound, mixture of elements ...) and students classify each
   box.  The answer for every box is worked out from the particles in it, so
   any new set can be checked. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const BOX = 200;            // box size in SVG units
  const PAD = 5;              // space between particles and the box edge
  const LETTERS = "ABCDEFGHIJKL";
  const ATOM_SIZE = { small: 8, medium: 10.5, large: 13, "x-large": 16 };
  // sizes the − and + buttons step through
  const SIZE_STEPS = [6, 7, 8, 9, 10.5, 12, 13, 14.5, 16, 18, 20, 22, 24];

  /* ---------- atoms ---------- */

  // r is relative to the atom size; colours roughly follow the usual
  // model-kit colours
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
  };

  /* ---------- particles ----------
     centre atom + outer atoms at angles (degrees, 90 = straight down) */

  function mono(el, states) {
    return { centre: el, outer: [], states: states };
  }
  function molecule(centre, outer, states, bond) {
    return { centre: centre, outer: outer, states: states, bond: bond || 0.7 };
  }
  function bent(angle) {
    return [90 - angle / 2 - 180, 90 + angle / 2 - 180];   // apex at the bottom
  }

  // Must match KNOWN_SPECIES in particles.py
  const SPECIES = {
    He: mono("He", ["gas"]), Ne: mono("Ne", ["gas"]), Ar: mono("Ar", ["gas"]),
    Kr: mono("Kr", ["gas"]), Hg: mono("Hg", ["liquid"]),
    Cu: mono("Cu", ["solid"]), Fe: mono("Fe", ["solid"]), Mg: mono("Mg", ["solid"]),
    Al: mono("Al", ["solid"]), Na: mono("Na", ["solid"]), C: mono("C", ["solid"]),

    H2: molecule("H", [["H", 0]], ["gas"]),
    O2: molecule("O", [["O", 0]], ["gas"]),
    N2: molecule("N", [["N", 0]], ["gas"]),
    Cl2: molecule("Cl", [["Cl", 0]], ["gas"]),
    F2: molecule("F", [["F", 0]], ["gas"]),
    Br2: molecule("Br", [["Br", 0]], ["liquid"]),
    I2: molecule("I", [["I", 0]], ["solid"]),
    O3: molecule("O", bent(117).map(a => ["O", a]), ["gas"]),

    H2O: molecule("O", bent(104.5).map(a => ["H", a]), ["gas", "liquid", "solid"]),
    H2S: molecule("S", bent(92).map(a => ["H", a]), ["gas"]),
    SO2: molecule("S", bent(119).map(a => ["O", a]), ["gas"]),
    NO2: molecule("N", bent(134).map(a => ["O", a]), ["gas"]),
    CO2: molecule("C", [["O", 0], ["O", 180]], ["gas", "solid"]),
    CO: molecule("C", [["O", 0]], ["gas"]),
    NO: molecule("N", [["O", 0]], ["gas"]),
    HCl: molecule("Cl", [["H", 0]], ["gas"]),
    HF: molecule("F", [["H", 0]], ["gas"]),
    NH3: molecule("N", [90, 210, 330].map(a => ["H", a]), ["gas"]),
    CH4: molecule("C", [45, 135, 225, 315].map(a => ["H", a]), ["gas"]),
    CCl4: molecule("C", [45, 135, 225, 315].map(a => ["Cl", a]), ["liquid"], 0.8),
  };

  function elementsIn(formula) {
    const s = SPECIES[formula];
    return [s.centre].concat(s.outer.map(o => o[0]));
  }

  function isElement(formula) {
    return new Set(elementsIn(formula)).size === 1;
  }

  function atomCount(formula) {
    return elementsIn(formula).length;
  }

  // atom positions for one particle, centred on the middle of its outline
  const shapeCache = {};
  // sizing = {unit: atom size, equal: all atoms the same size,
  //           minRel: smallest relative size (so symbols fit on H atoms)}
  function radiusOf(el, sizing) {
    const rel = sizing.equal ? 1 : Math.max(ELEMENTS[el].r, sizing.minRel);
    return rel * sizing.unit;
  }

  function shapeOf(formula, sizing) {
    const key = [formula, sizing.unit, sizing.equal, sizing.minRel, sizing.spread].join("@");
    if (shapeCache[key]) return shapeCache[key];
    const s = SPECIES[formula];
    const rc = radiusOf(s.centre, sizing);
    const atoms = [];
    s.outer.forEach(([el, angle]) => {
      const ro = radiusOf(el, sizing);
      // with symbols the atoms overlap less, so the letters are not covered
      const d = (rc + ro) * (sizing.spread ? Math.max(s.bond, 0.86) : s.bond);
      const a = angle * Math.PI / 180;
      atoms.push({ el: el, x: d * Math.cos(a), y: d * Math.sin(a), r: ro });
    });
    atoms.push({ el: s.centre, x: 0, y: 0, r: rc });    // centre drawn on top

    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    atoms.forEach(a => {
      x0 = Math.min(x0, a.x - a.r); x1 = Math.max(x1, a.x + a.r);
      y0 = Math.min(y0, a.y - a.r); y1 = Math.max(y1, a.y + a.r);
    });
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    atoms.forEach(a => { a.x -= cx; a.y -= cy; });
    const reach = Math.max(...atoms.map(a => Math.hypot(a.x, a.y) + a.r));
    const area = atoms.reduce((sum, a) => sum + Math.PI * a.r * a.r, 0);
    const shape = { formula: formula, atoms: atoms, reach: reach,
      w: x1 - x0, h: y1 - y0, area: area };
    shapeCache[key] = shape;
    return shape;
  }

  /* ---------- seeded random numbers ---------- */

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

  /* ---------- placing particles in a box ---------- */

  function placeAtoms(shape, x, y, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    return shape.atoms.map(a => ({
      el: a.el, r: a.r,
      x: x + a.x * c - a.y * s,
      y: y + a.x * s + a.y * c,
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
  function layoutGas(shapes, rnd) {
    const placed = [], groups = [];
    const order = shapes.map((s, i) => i).sort((a, b) => shapes[b].reach - shapes[a].reach);
    order.forEach(i => {
      const shape = shapes[i];
      for (const [tries, gap] of [[500, 7], [400, 3], [300, 0.5]]) {
        let done = false;
        for (let t = 0; t < tries; t++) {
          const x = rnd.between(PAD + shape.reach * 0.5, BOX - PAD - shape.reach * 0.5);
          const y = rnd.between(PAD + shape.reach * 0.5, BOX - PAD - shape.reach * 0.5);
          const atoms = placeAtoms(shape, x, y, rnd() * Math.PI * 2);
          if (fits(atoms, placed, gap)) {
            placed.push(...atoms);
            groups.push({ index: i, atoms: atoms });
            done = true;
            break;
          }
        }
        if (done) return;
      }
    });
    return groups;
  }

  // liquid: dropped in one at a time so they settle, jumbled, at the bottom
  function layoutLiquid(shapes, rnd) {
    const placed = [], groups = [];
    rnd.shuffle(shapes.map((s, i) => i)).forEach(i => {
      const shape = shapes[i];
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
        groups.push({ index: i, atoms: best.atoms });
      }
    });
    return groups;
  }

  // solid: rows from the bottom; single atoms are packed in offset rows
  function solidGrid(shapes) {
    const allSingle = shapes.every(s => s.atoms.length === 1);
    const w = Math.max(...shapes.map(s => s.w)) + (allSingle ? 0.6 : 2.5);
    const h = Math.max(...shapes.map(s => s.h)) + (allSingle ? 0.6 : 2.5);
    const rowH = allSingle ? h * 0.87 : h;
    const inner = BOX - 2 * PAD;
    const cols = Math.max(1, Math.floor((inner - (allSingle ? w / 2 : 0)) / w));
    const rows = Math.max(1, Math.floor((inner - h) / rowH) + 1);
    return { w: w, h: h, rowH: rowH, cols: cols, rows: rows, offset: allSingle };
  }

  function layoutSolid(shapes, rnd) {
    const grid = solidGrid(shapes);
    const order = rnd.shuffle(shapes.map((s, i) => i));
    const groups = [];
    const totalRows = Math.min(grid.rows, Math.ceil(order.length / grid.cols));
    const used = totalRows * grid.cols;
    order.slice(0, Math.min(order.length, used)).forEach((i, n) => {
      const row = Math.floor(n / grid.cols);
      const col = n % grid.cols;
      const inRow = Math.min(grid.cols, order.length - row * grid.cols);
      const rowWidth = inRow * grid.w + (grid.offset ? grid.w / 2 : 0);
      const left = (BOX - rowWidth) / 2 + grid.w / 2 + (grid.offset && row % 2 ? grid.w / 2 : 0);
      const x = left + col * grid.w;
      const y = BOX - PAD - grid.h / 2 - row * grid.rowH;
      groups.push({ index: i, atoms: placeAtoms(shapes[i], x, y, 0) });
    });
    return groups;
  }

  function layoutBox(box, sizing, rnd) {
    const shapes = [];
    box.items.forEach(item => {
      for (let n = 0; n < item.n; n++) shapes.push(shapeOf(item.f, sizing));
    });
    if (!shapes.length) return { groups: [], missing: 0 };
    const layout = box.state === "solid" ? layoutSolid
      : box.state === "liquid" ? layoutLiquid : layoutGas;
    const groups = layout(shapes, rnd);
    groups.forEach(g => { g.formula = shapes[g.index].formula; });
    return { groups: groups, missing: shapes.length - groups.length };
  }

  /* ---------- making a set of boxes to classify ---------- */

  function pool(kind, state, avoid) {
    const test = {
      atom: f => isElement(f) && atomCount(f) === 1,
      molecule: f => isElement(f) && atomCount(f) > 1,
      compound: f => !isElement(f),
    }[kind];
    const all = Object.keys(SPECIES).filter(test);
    let list = all.filter(f => SPECIES[f].states.includes(state));
    const fresh = list.filter(f => !avoid.has(f));
    if (fresh.length) return fresh;
    if (list.length) return list;
    return all;
  }

  // roughly how many particles of this kind fill a box nicely
  function niceCount(formulas, state, sizing, rnd, kinds) {
    const shapes = formulas.map(f => shapeOf(f, sizing));
    if (state === "solid") {
      const grid = solidGrid(shapes);
      const rows = Math.max(2, Math.min(grid.rows, Math.round(grid.rows * 0.55)));
      return grid.cols * rows;
    }
    const area = shapes.reduce((s, sh) => s + sh.area, 0) / shapes.length;
    const fraction = state === "liquid" ? 0.30 : 0.10;
    // a mixture needs at least 3 of each kind of particle
    const low = Math.max(state === "liquid" ? 8 : 4, 3 * kinds);
    const high = state === "liquid" ? 24 : 12;
    const n = Math.round(fraction * BOX * BOX / area) + rnd.int(-1, 1);
    return Math.max(low, Math.min(high, n));
  }

  function split(total, parts, rnd) {
    const out = [];
    let left = total;
    for (let p = parts; p > 1; p--) {
      const share = Math.max(3, Math.round(left / p) + rnd.int(-1, 1));
      out.push(share);
      left -= share;
    }
    out.push(Math.max(3, left));
    return out;
  }

  function makeBox(type, state, sizing, rnd, used) {
    // a formula of this kind, not already in this box and if possible not
    // used in another box of the set
    const take = (kind, notThis) => {
      let list = pool(kind, state, used).filter(f => !notThis.includes(f));
      if (!list.length) list = pool(kind, state, new Set()).filter(f => !notThis.includes(f));
      if (!list.length) list = pool(kind, "any", new Set()).filter(f => !notThis.includes(f));
      const f = rnd.pick(list);
      used.add(f);
      return f;
    };
    const formulas = [];
    const add = kind => formulas.push(take(kind, formulas));
    switch (type) {
      case "atoms": add("atom"); break;
      case "molecules": add("molecule"); break;
      case "compound": add("compound"); break;
      case "mix-elements":
        rnd.pick([["atom", "molecule"], ["molecule", "molecule"], ["atom", "atom"]]).forEach(add);
        break;
      case "mix-compounds": add("compound"); add("compound"); break;
      default:   // mix-element-compound
        add(rnd() < 0.5 ? "atom" : "molecule");
        add("compound");
    }
    const total = niceCount(formulas, state, sizing, rnd, formulas.length);
    const counts = formulas.length > 1 ? split(total, formulas.length, rnd) : [total];
    return { label: "", state: state, items: formulas.map((f, i) => ({ f: f, n: counts[i] })) };
  }

  function makeSet(config, sizing, rnd) {
    const types = config.types;
    let chosen;
    if (config.boxCount >= types.length) {
      chosen = types.slice();
      while (chosen.length < config.boxCount) chosen.push(rnd.pick(types));
    } else {
      chosen = rnd.shuffle(types).slice(0, config.boxCount);
    }
    const used = new Set();
    return rnd.shuffle(chosen).map(type => makeBox(type, config.state, sizing, rnd, used));
  }

  /* ---------- answers ---------- */

  const DETAILED = [
    ["atoms", "Element (atoms)"],
    ["molecules", "Element (molecules)"],
    ["compound", "Compound"],
    ["mix-elements", "Mixture of elements"],
    ["mix-compounds", "Mixture of compounds"],
    ["mix-element-compound", "Mixture of an element and a compound"],
  ];
  const SIMPLE = [["element", "Element"], ["compound", "Compound"], ["mixture", "Mixture"]];
  const SIMPLE_OF = {
    atoms: "element", molecules: "element", compound: "compound",
    "mix-elements": "mixture", "mix-compounds": "mixture", "mix-element-compound": "mixture",
  };
  const EXPLAIN = {
    atoms: "Element: every particle is a single atom, and the atoms are all the same kind.",
    molecules: "Element: every particle is a molecule made of only one kind of atom.",
    compound: "Compound: the particles are all the same, and each one has two or more different kinds of atom joined together.",
    "mix-elements": "Mixture: there are different kinds of particle that are not joined to each other. Each kind is an element.",
    "mix-compounds": "Mixture: there are different kinds of particle that are not joined to each other. Each kind is a compound.",
    "mix-element-compound": "Mixture: there are different kinds of particle that are not joined to each other. One kind is an element and one is a compound.",
  };

  function classify(box) {
    const kinds = Array.from(new Set(box.items.map(i => i.f)));
    if (!kinds.length) return null;
    if (kinds.length === 1) {
      const f = kinds[0];
      if (!isElement(f)) return "compound";
      return atomCount(f) === 1 ? "atoms" : "molecules";
    }
    const elements = kinds.filter(isElement).length;
    if (elements === kinds.length) return "mix-elements";
    if (elements === 0) return "mix-compounds";
    return "mix-element-compound";
  }

  /* ---------- small helpers ---------- */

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

  function capitalise(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // ":arrow: melting, boiling" -> one label per arrow; one label is used for
  // every arrow.  null when the option is not used.
  function arrowLabels(text, count) {
    if (text === null || text === undefined) return null;
    const parts = String(text).split(",").map(t => t.trim());
    const out = [];
    for (let i = 0; i < count; i++) out.push(parts.length === 1 ? parts[0] : (parts[i] || ""));
    return out;
  }

  // a small SVG arrow for between boxes; left = pointing back
  function arrowSvg(left) {
    const svg = svgEl("svg", { "class": "particles-arrow-svg", viewBox: "0 0 80 14",
      preserveAspectRatio: "none", "aria-hidden": "true" });
    if (left) {
      svgEl("line", { x1: 78, y1: 7, x2: 12, y2: 7 }, svg);
      svgEl("polygon", { points: "0,7 14,0 14,14" }, svg);
    } else {
      svgEl("line", { x1: 2, y1: 7, x2: 68, y2: 7 }, svg);
      svgEl("polygon", { points: "80,7 66,0 66,14" }, svg);
    }
    return svg;
  }

  /* cycle layout: three boxes in a triangle (first bottom left, second
     bottom right, third at the top) with arrows both ways between each pair */
  const CYCLE = {
    W: 760, H: 690, B: 200,
    centres: [[140, 535], [620, 535], [380, 155]],
    pairs: [[0, 1], [1, 2], [0, 2]],
  };

  function cycleArrows(forward, back) {
    const out = [];
    const gx = (CYCLE.centres[0][0] + CYCLE.centres[1][0] + CYCLE.centres[2][0]) / 3;
    const gy = (CYCLE.centres[0][1] + CYCLE.centres[1][1] + CYCLE.centres[2][1]) / 3;
    CYCLE.pairs.forEach(([a, b], k) => {
      const [ax, ay] = CYCLE.centres[a], [bx, by] = CYCLE.centres[b];
      const len = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / len, uy = (by - ay) / len;
      const t = CYCLE.B / 2 / Math.max(Math.abs(ux), Math.abs(uy)) + 16;
      let nx = -uy, ny = ux;
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (nx * (mx - gx) + ny * (my - gy) < 0) { nx = -nx; ny = -ny; }   // outwards
      let angle = Math.atan2(uy, ux) * 180 / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      const two = !!back;
      const off = two ? 11 : 0;
      const sx = ax + ux * t, sy = ay + uy * t, ex = bx - ux * t, ey = by - uy * t;
      out.push({ x1: sx + nx * off, y1: sy + ny * off, x2: ex + nx * off, y2: ey + ny * off,
        label: forward ? forward[k] : "", lx: mx + nx * (off + 17), ly: my + ny * (off + 17), angle: angle });
      if (two) {
        out.push({ x1: ex - nx * off, y1: ey - ny * off, x2: sx - nx * off, y2: sy - ny * off,
          label: back[k], lx: mx - nx * (off + 17), ly: my - ny * (off + 17), angle: angle });
      }
    });
    return out;
  }

  // grey shades (and two patterns) for printing without colour
  const GREYS = ["#ffffff", "#111827", "#9ca3af", "url(#P-dots)", "#4b5563",
    "url(#P-stripes)", "#d1d5db", "url(#P-cross)"];
  let blockCounter = 0;

  /* ---------- one particles block ---------- */

  function initBlock(root) {
    let config;
    try {
      config = JSON.parse(root.dataset.config);
    } catch (error) {
      root.textContent = "particles: could not read the directive settings.";
      return;
    }
    root.textContent = "";
    const blockId = "pt" + (++blockCounter);
    const startUnit = typeof config.size === "number" ? config.size
      : (ATOM_SIZE[config.size] || ATOM_SIZE.medium);
    const sizing = {
      unit: startUnit,
      equal: config.atomSizes === "equal",
      // with symbols, small atoms such as hydrogen are made bigger so the
      // letters can be read
      minRel: config.symbols ? 0.8 : 0,
      spread: !!config.symbols,
    };
    const generated = !config.boxes;
    const classifying = config.task === "classify";
    const options = config.answers === "detailed" ? DETAILED : SIMPLE;
    const labelOf = {};
    options.forEach(([value, label]) => { labelOf[value] = label; });

    const state = {
      seed: config.seed >>> 0,
      boxes: [],          // {label, state, items, answer}
      choices: [],
      checked: false,
      answerShown: false,
    };

    /* ----- page structure ----- */

    if (config.title) root.appendChild(htmlEl("div", "particles-title", config.title));

    const keyRow = htmlEl("div", "particles-key");
    if (config.key !== "none") root.appendChild(keyRow);

    const grid = htmlEl("div", "particles-grid");
    root.appendChild(grid);

    const feedback = htmlEl("div", "particles-feedback particles-noprint");
    feedback.setAttribute("aria-live", "polite");

    const controls = htmlEl("div", "particles-controls particles-noprint");
    const button = (text, extra) => {
      const b = htmlEl("button", "particles-btn" + (extra ? " " + extra : ""), text);
      b.type = "button";
      return b;
    };
    const btnCheck = button("Check", "particles-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Start again");
    const btnNew = button(generated ? "New set" : "Redraw");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    btnPng.title = "Save the boxes and key as a picture";
    const sizeGroup = htmlEl("span", "particles-size");
    sizeGroup.appendChild(htmlEl("span", "particles-size-label", "Size"));
    const btnSmaller = button("−", "particles-size-btn");
    const btnBigger = button("+", "particles-size-btn");
    btnSmaller.title = "Smaller particles";
    btnBigger.title = "Bigger particles";
    btnSmaller.setAttribute("aria-label", "Smaller particles");
    btnBigger.setAttribute("aria-label", "Bigger particles");
    sizeGroup.append(btnSmaller, btnBigger);
    if (classifying) {
      controls.append(btnCheck);
      if (!config.noSolution) controls.append(btnAnswer);
      controls.append(btnReset);
    }
    if (config.dynamic) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    if (!config.noSizeButtons) controls.append(sizeGroup);
    root.append(controls, feedback);

    if (classifying) {
      const words = options.map(o => o[1]);
      const list = config.answers === "detailed"
        ? "Choose what each box shows from the list under it"
        : "Choose " + words.slice(0, -1).join(", ") + " or " + words[words.length - 1] + " for each box";
      root.appendChild(htmlEl("div", "particles-instructions particles-noprint",
        list + ", then press Check." + (config.dynamic ? " Press New set for different boxes." : "")));
    }

    /* ----- drawing ----- */

    let fills = {};

    function chooseFills() {
      fills = {};
      const seen = [];
      state.boxes.forEach(box => box.items.forEach(item => {
        elementsIn(item.f).forEach(el => { if (!seen.includes(el)) seen.push(el); });
      }));
      if (config.palette === "grey") {
        // hydrogen is white if it is there; the rest take the shades in turn
        const hasH = seen.includes("H");
        let next = hasH ? 1 : 0;
        seen.forEach(el => {
          if (el === "H") { fills[el] = GREYS[0]; return; }
          fills[el] = GREYS[next % GREYS.length];
          next++;
        });
      } else {
        seen.forEach(el => { fills[el] = ELEMENTS[el].fill; });
      }
      return seen;
    }

    function isDark(fill) {
      return ["#111827", "#4b5563", "#3f3f46", "#7c3aed", "#9f1239", "#a16207",
        "#3b82f6", "#ef4444", "#ea580c"].includes(fill);
    }

    function addPatterns(svg) {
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
    }

    function fillFor(el) {
      return (fills[el] || "#ffffff").replace("url(#P-", "url(#" + blockId + "-");
    }

    function drawAtom(g, atom) {
      const fill = fillFor(atom.el);
      svgEl("circle", { "class": "particles-atom", cx: atom.x.toFixed(2), cy: atom.y.toFixed(2),
        r: atom.r.toFixed(2), fill: fill }, g);
      if (config.palette !== "grey" && atom.r > 4) {
        svgEl("circle", { "class": "particles-shine", cx: (atom.x - atom.r * 0.35).toFixed(2),
          cy: (atom.y - atom.r * 0.35).toFixed(2), r: (atom.r * 0.28).toFixed(2) }, g);
      }
      if (config.symbols) {
        const text = svgEl("text", { "class": "particles-symbol", x: atom.x.toFixed(2),
          y: atom.y.toFixed(2), "font-size": Math.max(4, atom.r * (atom.el.length > 1 ? 1.0 : 1.25)).toFixed(1) }, g);
        text.textContent = atom.el;
        if (isDark(fills[atom.el]) || fills[atom.el].startsWith("url")) {
          text.classList.add(fills[atom.el].startsWith("url") ? "particles-symbol-boxed" : "particles-symbol-light");
        }
      }
    }

    function drawBox(box, rnd) {
      const svg = svgEl("svg", { "class": "particles-svg", viewBox: "0 0 " + BOX + " " + BOX,
        role: "img", "aria-label": describe(box) });
      if (config.palette === "grey") addPatterns(svg);
      svgEl("rect", { "class": "particles-frame", x: 1.5, y: 1.5, width: BOX - 3, height: BOX - 3 }, svg);
      const result = layoutBox(box, sizing, rnd);
      if (result.missing && generated) {
        // keep the counts the same as the picture
        box.items.forEach(item => {
          item.n = result.groups.filter(g => g.formula === item.f).length;
        });
        box.items = box.items.filter(item => item.n > 0);
      } else if (result.missing) {
        console.warn("particles: " + result.missing + " particle(s) did not fit in box " + (box.label || ""));
      }
      result.groups.forEach(group => {
        const g = svgEl("g", { "class": "particles-particle" }, svg);
        group.atoms.forEach(atom => drawAtom(g, atom));
      });
      return svg;
    }

    function describe(box) {
      if (!box.items.length) return "Empty box";
      return "Box containing " + box.items.map(i => i.n + " " + i.f).join(", ");
    }

    function keyText(el) {
      return "= " + (config.key === "symbols" ? el : capitalise(ELEMENTS[el].name) + " atom");
    }

    function drawKey(elements) {
      keyRow.textContent = "";
      if (!elements.length) return;
      keyRow.appendChild(htmlEl("span", "particles-key-title", "Key:"));
      elements.forEach(el => {
        const item = htmlEl("span", "particles-key-item");
        const svg = svgEl("svg", { "class": "particles-key-svg", viewBox: "0 0 24 24",
          "aria-hidden": "true" }, item);
        if (config.palette === "grey") addPatterns(svg);
        drawAtom(svg, { el: el, x: 12, y: 12, r: 9.5 });
        item.appendChild(htmlEl("span", "particles-key-text", keyText(el)));
        keyRow.appendChild(item);
      });
    }

    /* ----- one cell per box ----- */

    const cells = [];
    let keyElements = [];

    // keep: keep the student's answers (used when only the size changes,
    // because the same seed gives the same boxes)
    function buildCells(keep) {
      const saved = keep ? { choices: state.choices.slice(), shown: state.answerShown } : null;
      const setRnd = makeRandom(state.seed);
      const rnd = makeRandom((state.seed ^ 0x5bd1e995) >>> 0);
      if (generated) {
        state.boxes = makeSet(config, sizing, setRnd);
      } else {
        state.boxes = config.boxes.map(b => ({ label: b.label, state: b.state, items: b.items }));
      }
      const cycle = config.layout === "cycle" && state.boxes.length === 3;
      state.boxes.forEach((box, i) => {
        box.answer = cycle ? null : classify(box);
        if (!box.label && !config.noLabels) box.label = LETTERS[i] || String(i + 1);
      });
      state.choices = state.boxes.map(() => null);
      state.checked = false;
      state.answerShown = false;

      keyElements = chooseFills();
      drawKey(keyElements);
      grid.textContent = "";
      cells.length = 0;
      const withArrows = !cycle && hasArrows();
      const forward = arrowLabels(config.arrow, cycle ? 3 : state.boxes.length - 1);
      const back = arrowLabels(config.backArrow, cycle ? 3 : state.boxes.length - 1);
      grid.classList.toggle("particles-row", withArrows);
      grid.classList.toggle("particles-cycle", cycle);
      grid.style.setProperty("--particles-columns", config.columns);

      if (cycle) {
        buildCycle(rnd, forward, back);
        setFeedback("", "");
        refresh();
        return;
      }

      state.boxes.forEach((box, i) => {
        if (withArrows && i > 0) {
          const arrow = htmlEl("div", "particles-arrow");
          arrow.appendChild(htmlEl("span", "particles-arrow-text", forward ? forward[i - 1] : ""));
          arrow.appendChild(arrowSvg(false));
          if (back) {
            arrow.appendChild(arrowSvg(true));
            arrow.appendChild(htmlEl("span", "particles-arrow-text", back[i - 1]));
          }
          grid.appendChild(arrow);
        }
        const cell = htmlEl("div", "particles-cell");
        if (box.label) cell.appendChild(htmlEl("div", "particles-label", box.label));
        cell.appendChild(drawBox(box, rnd));
        const entry = { cell: cell, buttons: [], select: null, mark: null, explain: null, line: null };
        if (classifying && box.answer) {
          const row = htmlEl("div", "particles-choices particles-noprint");
          if (config.answers === "detailed") {
            const select = htmlEl("select", "particles-select");
            select.appendChild(new Option("Choose…", ""));
            options.forEach(([value, label]) => select.appendChild(new Option(label, value)));
            select.addEventListener("change", () => choose(i, select.value || null));
            select.setAttribute("aria-label", "What box " + (box.label || i + 1) + " shows");
            row.appendChild(select);
            entry.select = select;
          } else {
            options.forEach(([value, label]) => {
              const b = button(label, "particles-choice");
              b.dataset.value = value;
              b.setAttribute("aria-pressed", "false");
              b.addEventListener("click", () => choose(i, state.choices[i] === value ? null : value));
              row.appendChild(b);
              entry.buttons.push(b);
            });
          }
          cell.appendChild(row);
          entry.mark = htmlEl("div", "particles-mark particles-noprint");
          entry.mark.setAttribute("aria-live", "polite");
          cell.appendChild(entry.mark);
          entry.line = htmlEl("div", "particles-answer-line");
          cell.appendChild(entry.line);
          entry.explain = htmlEl("div", "particles-explain");
          cell.appendChild(entry.explain);
        }
        grid.appendChild(cell);
        cells.push(entry);
      });
      setFeedback("", "");
      if (saved && saved.choices.length === state.choices.length) {
        state.choices = saved.choices;
        state.answerShown = saved.shown;
        if (saved.shown) {
          state.boxes.forEach((box, i) => {
            if (box.answer && cells[i].explain) cells[i].explain.textContent = EXPLAIN[box.answer];
          });
        }
      }
      refresh();
    }

    function hasArrows() {
      return (config.arrow !== null && config.arrow !== undefined) ||
        (config.backArrow !== null && config.backArrow !== undefined);
    }

    // the whole cycle is one SVG, with the three boxes drawn inside it
    function buildCycle(rnd, forward, back) {
      const big = svgEl("svg", { "class": "particles-cycle-svg",
        viewBox: "0 0 " + CYCLE.W + " " + CYCLE.H, role: "img",
        "aria-label": "Cycle of " + state.boxes.map(b => b.label || "box").join(", ") });
      const defs = svgEl("defs", {}, big);
      const head = svgEl("marker", { id: blockId + "-head", viewBox: "0 0 10 10", refX: 8, refY: 5,
        markerWidth: 5, markerHeight: 5, orient: "auto-start-reverse" }, defs);
      svgEl("path", { d: "M0 0L10 5L0 10z", fill: "#334155" }, head);

      state.boxes.forEach((box, i) => {
        const [cx, cy] = CYCLE.centres[i];
        const x = cx - CYCLE.B / 2, y = cy - CYCLE.B / 2;
        if (box.label) {
          // the top box has its name above; the bottom two below, out of the arrows' way
          const ty = i === 2 ? y - 14 : y + CYCLE.B + 30;
          const t = svgEl("text", { "class": "particles-cycle-label", x: cx, y: ty }, big);
          t.textContent = box.label;
        }
        const inner = drawBox(box, rnd);
        inner.setAttribute("class", "particles-cycle-box");
        inner.setAttribute("x", x);
        inner.setAttribute("y", y);
        inner.setAttribute("width", CYCLE.B);
        inner.setAttribute("height", CYCLE.B);
        big.appendChild(inner);
        cells.push({ cell: htmlEl("div"), buttons: [], select: null, mark: null, explain: null, line: null });
      });

      cycleArrows(forward, back).forEach(a => {
        svgEl("line", { "class": "particles-cycle-arrow", x1: a.x1.toFixed(1), y1: a.y1.toFixed(1),
          x2: a.x2.toFixed(1), y2: a.y2.toFixed(1), "marker-end": "url(#" + blockId + "-head)" }, big);
        if (a.label) {
          const t = svgEl("text", { "class": "particles-cycle-text", x: a.lx.toFixed(1), y: a.ly.toFixed(1),
            transform: "rotate(" + a.angle.toFixed(1) + " " + a.lx.toFixed(1) + " " + a.ly.toFixed(1) + ")" }, big);
          t.textContent = a.label;
        }
      });
      grid.appendChild(big);
    }

    /* ----- particle size buttons ----- */

    function setSizeButtons() {
      btnSmaller.disabled = sizing.unit <= SIZE_STEPS[0];
      btnBigger.disabled = sizing.unit >= SIZE_STEPS[SIZE_STEPS.length - 1];
    }

    function changeSize(direction) {
      const steps = direction > 0 ? SIZE_STEPS.filter(v => v > sizing.unit + 0.01)
        : SIZE_STEPS.filter(v => v < sizing.unit - 0.01).reverse();
      if (!steps.length) return;
      sizing.unit = steps[0];
      buildCells(true);
      setSizeButtons();
    }

    /* ----- answering ----- */

    function correctValue(box) {
      return config.answers === "detailed" ? box.answer : SIMPLE_OF[box.answer];
    }

    function choose(i, value) {
      if (state.answerShown) return;
      state.choices[i] = value;
      const entry = cells[i];
      entry.cell.classList.remove("particles-right", "particles-wrong");
      if (entry.mark) entry.mark.textContent = "";
      refresh();
    }

    function refresh() {
      cells.forEach((entry, i) => {
        const value = state.choices[i];
        entry.buttons.forEach(b => {
          const on = b.dataset.value === value;
          b.classList.toggle("particles-choice-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
          b.disabled = state.answerShown;
        });
        if (entry.select) {
          entry.select.value = value || "";
          entry.select.disabled = state.answerShown;
        }
        if (entry.line) entry.line.textContent = value ? labelOf[value] : "";
      });
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown;
    }

    function setFeedback(text, kind) {
      feedback.textContent = text;
      feedback.className = "particles-feedback particles-noprint" + (kind ? " particles-feedback-" + kind : "");
    }

    function announceComplete(how) {
      root.dispatchEvent(new CustomEvent("activitygroup:complete",
        { bubbles: true, detail: { how: how, activity: "particles" } }));
    }

    function check() {
      let right = 0, total = 0, blank = 0;
      state.boxes.forEach((box, i) => {
        if (!box.answer) return;
        total++;
        const entry = cells[i];
        const value = state.choices[i];
        entry.cell.classList.remove("particles-right", "particles-wrong");
        if (!value) { blank++; entry.mark.textContent = ""; return; }
        const ok = value === correctValue(box);
        if (ok) right++;
        entry.cell.classList.add(ok ? "particles-right" : "particles-wrong");
        entry.mark.textContent = ok ? "✓ Correct" : "✗ Try again";
      });
      state.checked = true;
      if (right === total) {
        setFeedback("All " + total + " correct. Well done!", "good");
        announceComplete("check");
      } else {
        setFeedback(right + " out of " + total + " correct." +
          (blank ? " " + blank + " box" + (blank > 1 ? "es have" : " has") + " no answer yet." : ""),
          right ? "info" : "bad");
      }
    }

    function showAnswer() {
      state.boxes.forEach((box, i) => {
        if (!box.answer) return;
        state.choices[i] = correctValue(box);
        const entry = cells[i];
        entry.cell.classList.remove("particles-right", "particles-wrong");
        entry.mark.textContent = "";
        entry.explain.textContent = EXPLAIN[box.answer];
      });
      state.answerShown = true;
      setFeedback("The answers are shown. Press Start again to have another go" +
        (config.dynamic ? ", or New set for different boxes." : "."), "info");
      refresh();
      announceComplete("answer");
    }

    function startAgain() {
      state.choices = state.choices.map(() => null);
      state.answerShown = false;
      state.checked = false;
      cells.forEach(entry => {
        entry.cell.classList.remove("particles-right", "particles-wrong");
        if (entry.mark) entry.mark.textContent = "";
        if (entry.explain) entry.explain.textContent = "";
      });
      setFeedback("", "");
      refresh();
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      buildCells();
    });

    /* ----- Save PNG ----- */

    // the page's CSS does not reach an SVG drawn as a picture, so the rules
    // the atoms need go inside each copy
    const SVG_STYLE = ".particles-frame{fill:#fff;stroke:#334155;stroke-width:2.5}" +
      ".particles-cycle-label{font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:20px;" +
      "fill:#111827;text-anchor:middle}" +
      ".particles-cycle-text{font-family:Arial,Helvetica,sans-serif;font-weight:600;font-size:16px;" +
      "fill:#334155;text-anchor:middle;dominant-baseline:central}" +
      ".particles-cycle-arrow{stroke:#334155;stroke-width:2.5}" +
      ".particles-atom{stroke:#1f2937;stroke-width:0.9}" +
      ".particles-shine{fill:#fff;opacity:.35}" +
      ".particles-symbol{font-family:Arial,Helvetica,sans-serif;font-weight:700;fill:#111827;" +
      "text-anchor:middle;dominant-baseline:central}" +
      ".particles-symbol-light{fill:#fff}" +
      ".particles-symbol-boxed{paint-order:stroke;stroke:#fff;stroke-width:2.4px}";

    function svgPicture(svg, size, height) {
      const copy = svg.cloneNode(true);
      copy.setAttribute("xmlns", SVG_NS);
      copy.setAttribute("width", size);
      copy.setAttribute("height", height || size);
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

    function wrapText(ctx, text, width) {
      const lines = [];
      let line = "";
      text.split(" ").forEach(word => {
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

    async function savePng() {
      const SCALE = 2, M = 30, BOXPX = 280, GAP = 36, ARROW = 100;
      const FONT = "Arial, Helvetica, sans-serif";
      const n = state.boxes.length;
      const cycleSvg = grid.querySelector("svg.particles-cycle-svg");
      const withArrows = !cycleSvg && hasArrows();
      const forward = arrowLabels(config.arrow, n - 1);
      const back = arrowLabels(config.backArrow, n - 1);
      const cols = withArrows ? n : Math.max(1, Math.min(config.columns, n));
      const rows = Math.ceil(n / cols);
      const ctx0 = document.createElement("canvas").getContext("2d");

      const labelH = state.boxes.some(b => b.label) ? 32 : 0;
      const lineH = classifying ? 44 : 0;
      ctx0.font = "15px " + FONT;
      const explain = state.boxes.map(box =>
        state.answerShown && box.answer ? wrapText(ctx0, EXPLAIN[box.answer], BOXPX) : []);
      const rowH = [];
      for (let r = 0; r < rows; r++) {
        const most = Math.max(0, ...explain.slice(r * cols, r * cols + cols).map(l => l.length));
        rowH.push(labelH + BOXPX + lineH + (most ? most * 19 + 8 : 0));
      }
      let contentW = withArrows ? n * BOXPX + (n - 1) * ARROW : cols * BOXPX + (cols - 1) * GAP;
      const CYCLE_SCALE = 1.35;
      if (cycleSvg) {
        contentW = CYCLE.W * CYCLE_SCALE;
        rowH.length = 0;
        rowH.push(CYCLE.H * CYCLE_SCALE);
      }

      // key: "Key:" then items, wrapped onto more lines if needed
      const showKey = config.key !== "none" && keyElements.length;
      ctx0.font = "17px " + FONT;
      const keyLines = [];
      if (showKey) {
        ctx0.font = "bold 17px " + FONT;
        let x = ctx0.measureText("Key:").width + 14;
        ctx0.font = "17px " + FONT;
        let line = [];
        keyElements.forEach(el => {
          const w = 26 + 6 + ctx0.measureText(keyText(el)).width + 22;
          if (line.length && x + w > contentW) { keyLines.push(line); line = []; x = 0; }
          line.push({ el: el, x: x });
          x += w;
        });
        keyLines.push(line);
      }
      const titleH = config.title ? 38 : 0;
      const keyH = showKey ? keyLines.length * 32 + 14 : 0;
      const width = contentW + 2 * M;
      const height = M + titleH + keyH + rowH.reduce((a, b) => a + b, 0) +
        (cycleSvg ? 0 : (rows - 1) * GAP) + M;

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

      if (showKey) {
        for (let li = 0; li < keyLines.length; li++) {
          const ly = y + li * 32 + 13;
          if (li === 0) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 17px " + FONT;
            ctx.fillText("Key:", M, ly);
          }
          for (const item of keyLines[li]) {
            const svg = svgEl("svg", { viewBox: "0 0 24 24" });
            if (config.palette === "grey") addPatterns(svg);
            drawAtom(svg, { el: item.el, x: 12, y: 12, r: 10.5 });
            const img = await svgPicture(svg, 26);
            ctx.drawImage(img, M + item.x, ly - 13, 26, 26);
            ctx.fillStyle = "#334155";
            ctx.font = "17px " + FONT;
            ctx.fillText(keyText(item.el), M + item.x + 32, ly);
          }
        }
        y += keyH;
      }

      if (cycleSvg) {
        const img = await svgPicture(cycleSvg, contentW, rowH[0]);
        ctx.drawImage(img, M, y, contentW, rowH[0]);
      }

      for (let r = 0; r < (cycleSvg ? 0 : rows); r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          if (i >= n) break;
          const box = state.boxes[i];
          const x = M + (withArrows ? i * (BOXPX + ARROW) : c * (BOXPX + GAP));
          ctx.textAlign = "center";
          if (box.label) {
            ctx.fillStyle = "#111827";
            ctx.font = "bold 19px " + FONT;
            ctx.fillText(box.label, x + BOXPX / 2, y + 13);
          }
          const svg = cells[i].cell.querySelector("svg.particles-svg");
          ctx.drawImage(await svgPicture(svg, BOXPX), x, y + labelH, BOXPX, BOXPX);

          if (withArrows && i > 0) {
            const mid = y + labelH + BOXPX / 2;
            const x0 = x - ARROW + 14, x1 = x - 14;
            const arrow = (ay, left) => {
              const tip = left ? x0 : x1, tail = left ? x1 : x0, dir = left ? 1 : -1;
              ctx.beginPath(); ctx.moveTo(tail, ay); ctx.lineTo(tip + dir * 10, ay); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(tip, ay); ctx.lineTo(tip + dir * 14, ay - 8);
              ctx.lineTo(tip + dir * 14, ay + 8); ctx.closePath(); ctx.fill();
            };
            ctx.strokeStyle = "#334155";
            ctx.fillStyle = "#334155";
            ctx.lineWidth = 3;
            ctx.font = "bold 15px " + FONT;
            const fy = back ? mid - 12 : mid;
            arrow(fy, false);
            if (forward && forward[i - 1]) {
              wrapText(ctx, forward[i - 1], ARROW - 4).reverse()
                .forEach((t, k) => ctx.fillText(t, (x0 + x1) / 2, fy - 18 - k * 18));
            }
            if (back) {
              arrow(mid + 12, true);
              wrapText(ctx, back[i - 1], ARROW - 4)
                .forEach((t, k) => ctx.fillText(t, (x0 + x1) / 2, mid + 30 + k * 18));
            }
          }

          if (classifying && box.answer) {
            const ly = y + labelH + BOXPX + 36;
            ctx.strokeStyle = "#111827";
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(x + 24, ly); ctx.lineTo(x + BOXPX - 24, ly); ctx.stroke();
            const value = state.choices[i];
            if (value) {
              ctx.fillStyle = "#111827";
              ctx.font = "bold 16px " + FONT;
              ctx.fillText(labelOf[value], x + BOXPX / 2, ly - 12);
            }
            ctx.textAlign = "left";
            ctx.fillStyle = "#1e3a8a";
            ctx.font = "15px " + FONT;
            explain[i].forEach((text, k) => ctx.fillText(text, x, ly + 18 + k * 19));
          }
          ctx.textAlign = "left";
        }
        y += rowH[r] + GAP;
      }

      const name = (config.title || "particle diagram").toLowerCase()
        .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "particle_diagram";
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

    btnPng.addEventListener("click", () => {
      btnPng.disabled = true;
      savePng().catch(error => {
        console.error("particles: could not save the picture", error);
        setFeedback("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });

    // Print just this block: it is moved into a temporary host at the top of
    // <body> (everything else is hidden by CSS) and moved back afterwards.
    function startPrintMode() {
      if (document.body.classList.contains("particles-printing")) return;
      const marker = document.createComment("particles");
      root.parentNode.insertBefore(marker, root);
      const host = htmlEl("div", "particles-print-host");
      document.body.appendChild(host);
      host.appendChild(root);
      document.body.classList.add("particles-printing");
      root._particlesEndPrint = () => {
        marker.parentNode.insertBefore(root, marker);
        marker.remove();
        host.remove();
        document.body.classList.remove("particles-printing");
        window.removeEventListener("afterprint", root._particlesEndPrint);
      };
      window.addEventListener("afterprint", root._particlesEndPrint);
    }

    btnSmaller.addEventListener("click", () => changeSize(-1));
    btnBigger.addEventListener("click", () => changeSize(1));

    btnPrint.addEventListener("click", () => {
      startPrintMode();
      window.print();
    });
    root._particlesStartPrint = startPrintMode;   // used by tests
    root._particlesState = state;                 // used by tests

    buildCells();
    setSizeButtons();
  }

  function initAll() {
    document.querySelectorAll(".particles-block").forEach(root => {
      if (root.dataset.particlesReady) return;
      root.dataset.particlesReady = "true";
      initBlock(root);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each particles block. In full screen the
   block fills the screen and the A− / A+ buttons make everything bigger for
   the board. */
(function () {
  "use strict";
  const PREFIX = "particles";
  const SELECTOR = ".particles-block";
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
