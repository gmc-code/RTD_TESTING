/* atomcore - the shared atom and particle drawing for the particles and
   chemchange extensions.

   It has no directive of its own.  particles.py and chemchange.py load it
   (app.setup_extension), and it is loaded before their own JavaScript, so
   either extension works without the other.

   It holds:
     - the elements (name, size, colour) and particles (molecules) that both
       extensions use, with the states each particle is found in
     - the shape of each particle, from its atoms
     - placing particles in a box as a gas, a liquid or a solid
     - drawing an atom (colour, shine, symbol) and the grey patterns
     - a seeded random number generator, so the same seed always gives the
       same picture

   Each extension makes its own "kit" with AtomCore.kit(extraElements,
   extraSpecies).  The kit has its own copy of the element and particle
   lists with that extension's extras added, so two extensions on the same
   page can draw a particle differently (e.g. NaCl is a lattice in particles
   but a Na-Cl pair in reactiontype).

   Must match BASE_SPECIES in species.py */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const BOX = 200;            // box size in SVG units
  const PAD = 5;              // space between particles and the box edge

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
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

  /* ---------- elements ----------
     r is relative to the atom size; colours roughly follow the usual
     model-kit colours.  particle: true = not an atom (e.g. a whole sugar
     particle), so no symbol is written on it. */

  const BASE_ELEMENTS = {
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
    P:  { name: "phosphorus", r: 1.08, fill: "#f97316" },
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
     centre atom + outer atoms at angles (degrees, 90 = straight down), or a
     tree of atoms for bigger particles.  states = where the particle is
     found at room temperature (used when a set of boxes is made at random). */

  function mono(el, states) {
    return { centre: el, outer: [], states: states };
  }
  function molecule(centre, outer, states, bond) {
    return { centre: centre, outer: outer, states: states, bond: bond || 0.7 };
  }
  function bent(angle) {
    return [90 - angle / 2 - 180, 90 + angle / 2 - 180];   // apex at the bottom
  }
  // a particle built as a tree of atoms: [element, parent index, angle]
  // (the first atom has no parent), e.g. CaCO3 and Pb(NO3)2
  function tree(atoms, bond) {
    return { tree: atoms, bond: bond || 0.72 };
  }

  const BASE_SPECIES = {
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
    // sulfur: a ring of 8 atoms (the crown seen from above, an octagon);
    // each atom turns 45 degrees from the one before, so the ring closes
    S8: Object.assign(tree([["S"]].concat([0, 45, 90, 135, 180, 225, 270]
      .map((a, k) => ["S", k, a])), 0.75), { states: ["solid"] }),
    // white phosphorus: a tetrahedron of 4 atoms seen from above (three in
    // a triangle and the fourth on top in the middle)
    P4: molecule("P", [90, 210, 330].map(a => ["P", a]), ["solid"], 0.55),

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

  /* ---------- colours ---------- */

  // grey shades (and patterns) for printing without colour
  const GREYS = ["#ffffff", "#111827", "#9ca3af", "url(#P-dots)", "#4b5563",
    "url(#P-stripes)", "#d1d5db", "url(#P-cross)"];
  // fills that need a white symbol
  const BASE_DARK = ["#111827", "#4b5563", "#3f3f46", "#7c3aed", "#9f1239", "#a16207",
    "#3b82f6", "#ef4444", "#ea580c"];

  // the dot, stripe and cross patterns used by the grey palette
  function addPatterns(svg, blockId) {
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

  /* one atom: a circle with a shine, and its symbol if wanted.
     o = { prefix: "cc" or "particles" (for the CSS classes),
           fill: the fill to use, rawFill: the fill before the pattern ids
           were added (for choosing the symbol colour), grey: grey palette,
           symbols: write the symbol, particle: not an atom (no symbol),
           isDark: the kit's isDarkFill } */
  function paintAtom(g, atom, o) {
    svgEl("circle", { "class": o.prefix + "-atom", cx: atom.x.toFixed(2), cy: atom.y.toFixed(2),
      r: atom.r.toFixed(2), fill: o.fill }, g);
    if (!o.grey && atom.r > 4) {
      svgEl("circle", { "class": o.prefix + "-shine", cx: (atom.x - atom.r * 0.35).toFixed(2),
        cy: (atom.y - atom.r * 0.35).toFixed(2), r: (atom.r * 0.28).toFixed(2) }, g);
    }
    if (o.symbols && !o.particle) {
      const text = svgEl("text", { "class": o.prefix + "-symbol", x: atom.x.toFixed(2),
        y: atom.y.toFixed(2),
        "font-size": Math.max(4, atom.r * (atom.el.length > 1 ? 1.0 : 1.25)).toFixed(1) }, g);
      text.textContent = atom.el;
      const f = o.rawFill || "";
      if (o.isDark(f) || f.startsWith("url")) {
        text.classList.add(o.prefix + (f.startsWith("url") ? "-symbol-boxed" : "-symbol-light"));
      }
    }
  }

  /* ---------- placing particles in a box ---------- */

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

  // Each layout takes the particle shapes, the random generator and the
  // atoms already in the box (placed, which it adds to), and returns one
  // group per particle that fitted: {formula, atoms}.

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

  // the rows and columns a solid of these particles packs into; single
  // atoms are packed in offset rows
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

  // solid: rows from the bottom.  lump = only part of the box is solid
  // (e.g. sugar before it dissolves), so the rows are kept narrow.
  function layoutSolid(shapes, rnd, placed, lump) {
    const grid = solidGrid(shapes);
    let cols = grid.cols;
    if (lump) cols = Math.min(cols, Math.max(2, Math.ceil(Math.sqrt(shapes.length * 1.6))));
    const order = rnd.shuffle(shapes);
    const groups = [];
    const used = Math.min(order.length, grid.rows * cols);
    order.slice(0, used).forEach((shape, n) => {
      const row = Math.floor(n / cols);
      const col = n % cols;
      const inRow = Math.min(cols, used - row * cols);
      const rowWidth = inRow * grid.w + (grid.offset ? grid.w / 2 : 0);
      const left = (BOX - rowWidth) / 2 + grid.w / 2 + (grid.offset && row % 2 ? grid.w / 2 : 0);
      const atoms = placeAtoms(shape, left + col * grid.w, BOX - PAD - grid.h / 2 - row * grid.rowH, 0);
      placed.push(...atoms);
      groups.push({ formula: shape.formula, atoms: atoms });
    });
    return groups;
  }

  /* ---------- a kit for one extension ---------- */

  // extraElements / extraSpecies are added to (or replace) the base lists;
  // the kit's lists are its own, so adding to them later changes nothing
  // for any other extension
  function kit(extraElements, extraSpecies) {
    const ELEMENTS = Object.assign({}, BASE_ELEMENTS, extraElements || {});
    const SPECIES = Object.assign({}, BASE_SPECIES, extraSpecies || {});
    const DARK = BASE_DARK.slice();
    const shapeCache = {};

    function elementsIn(formula) {
      const s = SPECIES[formula];
      if (s.tree) return s.tree.map(a => a[0]);
      return [s.centre].concat(s.outer.map(o => o[0]));
    }
    function isElement(formula) {
      return new Set(elementsIn(formula)).size === 1;
    }
    function atomCount(formula) {
      return elementsIn(formula).length;
    }

    // sizing = {unit: atom size, equal: all atoms the same size,
    //           minRel: smallest relative size (so symbols fit on H atoms),
    //           spread: atoms overlap less (so symbols are not covered)}
    function radiusOf(el, sizing) {
      const rel = sizing.equal && !ELEMENTS[el].particle ? 1 : Math.max(ELEMENTS[el].r, sizing.minRel);
      return rel * sizing.unit;
    }

    // atom positions for one particle (from SPECIES or any spec), centred
    // on the middle of its outline
    function buildShape(s, sizing, formula) {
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
        atoms.push({ el: s.centre, x: 0, y: 0, r: rc });    // centre drawn on top
      }
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      atoms.forEach(a => {
        x0 = Math.min(x0, a.x - a.r); x1 = Math.max(x1, a.x + a.r);
        y0 = Math.min(y0, a.y - a.r); y1 = Math.max(y1, a.y + a.r);
      });
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      atoms.forEach(a => { a.x -= cx; a.y -= cy; });
      const reach = Math.max(...atoms.map(a => Math.hypot(a.x, a.y) + a.r));
      const area = atoms.reduce((sum, a) => sum + Math.PI * a.r * a.r, 0);
      return { formula: formula, atoms: atoms, reach: reach,
        w: x1 - x0, h: y1 - y0, area: area };
    }

    function shapeOf(formula, sizing) {
      const key = [formula, sizing.unit, sizing.equal, sizing.minRel, sizing.spread].join("@");
      if (shapeCache[key]) return shapeCache[key];
      const shape = buildShape(SPECIES[formula], sizing, formula);
      shapeCache[key] = shape;
      return shape;
    }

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

    return {
      ELEMENTS: ELEMENTS, SPECIES: SPECIES, DARK: DARK,
      elementsIn: elementsIn, isElement: isElement, atomCount: atomCount,
      radiusOf: radiusOf, buildShape: buildShape, shapeOf: shapeOf, isDarkFill: isDarkFill,
    };
  }

  window.AtomCore = {
    SVG_NS: SVG_NS, BOX: BOX, PAD: PAD, GREYS: GREYS,
    svgEl: svgEl, makeRandom: makeRandom,
    mono: mono, molecule: molecule, bent: bent, tree: tree,
    BASE_ELEMENTS: BASE_ELEMENTS, BASE_SPECIES: BASE_SPECIES,
    addPatterns: addPatterns, paintAtom: paintAtom,
    placeAtoms: placeAtoms, fits: fits,
    layoutGas: layoutGas, layoutLiquid: layoutLiquid, layoutSolid: layoutSolid, solidGrid: solidGrid,
    kit: kit,
  };
})();
