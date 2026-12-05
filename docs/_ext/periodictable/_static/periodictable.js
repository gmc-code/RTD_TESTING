/* periodictable - a simplified periodic table for classroom questions.

   Tasks (config.task):
     none     a reference table: metals, non-metals and metalloids coloured,
              the staircase line, and an element's tile when it is clicked
     regions  colour the marked cells as metal, non-metal or metalloid
     locate   questions one at a time: click the element in Period 3,
              Group 2; click sodium; what period / group is chlorine in?
     fill     a part-blank table: type the missing symbols (or names, or
              atomic numbers) of the lettered cells
     tile     an enlarged element tile: name its parts, give the symbol and
              name from the numbers, or fill in the missing part

   Everything random comes from a seeded generator, so the same seed always
   gives the same questions.  "New set" picks a new seed.

   The colours and fonts are set on the SVG itself (not by CSS), so the
   same picture is used on the page, when printing and for Save PNG. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const FONT = "Arial, Helvetica, sans-serif";
  const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  /* ---------- elements 1 to 118 ----------
     [atomic number, symbol, name, mass number]
     The mass number is the relative atomic mass rounded to a whole number;
     for elements with no stable form (Tc, Pm, Po onwards) it is the mass
     number of the longest-lived kind of atom, as on most school tables.
     Must match PERIODS and F_BLOCK in periodictable.py */
  const RAW = [
    [1, "H", "hydrogen", 1], [2, "He", "helium", 4],
    [3, "Li", "lithium", 7], [4, "Be", "beryllium", 9], [5, "B", "boron", 11],
    [6, "C", "carbon", 12], [7, "N", "nitrogen", 14], [8, "O", "oxygen", 16],
    [9, "F", "fluorine", 19], [10, "Ne", "neon", 20],
    [11, "Na", "sodium", 23], [12, "Mg", "magnesium", 24], [13, "Al", "aluminium", 27],
    [14, "Si", "silicon", 28], [15, "P", "phosphorus", 31], [16, "S", "sulfur", 32],
    [17, "Cl", "chlorine", 35], [18, "Ar", "argon", 40],
    [19, "K", "potassium", 39], [20, "Ca", "calcium", 40], [21, "Sc", "scandium", 45],
    [22, "Ti", "titanium", 48], [23, "V", "vanadium", 51], [24, "Cr", "chromium", 52],
    [25, "Mn", "manganese", 55], [26, "Fe", "iron", 56], [27, "Co", "cobalt", 59],
    [28, "Ni", "nickel", 59], [29, "Cu", "copper", 64], [30, "Zn", "zinc", 65],
    [31, "Ga", "gallium", 70], [32, "Ge", "germanium", 73], [33, "As", "arsenic", 75],
    [34, "Se", "selenium", 79], [35, "Br", "bromine", 80], [36, "Kr", "krypton", 84],
    [37, "Rb", "rubidium", 85], [38, "Sr", "strontium", 88], [39, "Y", "yttrium", 89],
    [40, "Zr", "zirconium", 91], [41, "Nb", "niobium", 93], [42, "Mo", "molybdenum", 96],
    [43, "Tc", "technetium", 98], [44, "Ru", "ruthenium", 101], [45, "Rh", "rhodium", 103],
    [46, "Pd", "palladium", 106], [47, "Ag", "silver", 108], [48, "Cd", "cadmium", 112],
    [49, "In", "indium", 115], [50, "Sn", "tin", 119], [51, "Sb", "antimony", 122],
    [52, "Te", "tellurium", 128], [53, "I", "iodine", 127], [54, "Xe", "xenon", 131],
    [55, "Cs", "caesium", 133], [56, "Ba", "barium", 137],
    [57, "La", "lanthanum", 139], [58, "Ce", "cerium", 140], [59, "Pr", "praseodymium", 141],
    [60, "Nd", "neodymium", 144], [61, "Pm", "promethium", 145], [62, "Sm", "samarium", 150],
    [63, "Eu", "europium", 152], [64, "Gd", "gadolinium", 157], [65, "Tb", "terbium", 159],
    [66, "Dy", "dysprosium", 163], [67, "Ho", "holmium", 165], [68, "Er", "erbium", 167],
    [69, "Tm", "thulium", 169], [70, "Yb", "ytterbium", 173], [71, "Lu", "lutetium", 175],
    [72, "Hf", "hafnium", 178], [73, "Ta", "tantalum", 181], [74, "W", "tungsten", 184],
    [75, "Re", "rhenium", 186], [76, "Os", "osmium", 190], [77, "Ir", "iridium", 192],
    [78, "Pt", "platinum", 195], [79, "Au", "gold", 197], [80, "Hg", "mercury", 201],
    [81, "Tl", "thallium", 204], [82, "Pb", "lead", 207], [83, "Bi", "bismuth", 209],
    [84, "Po", "polonium", 209], [85, "At", "astatine", 210], [86, "Rn", "radon", 222],
    [87, "Fr", "francium", 223], [88, "Ra", "radium", 226], [89, "Ac", "actinium", 227],
    [90, "Th", "thorium", 232], [91, "Pa", "protactinium", 231], [92, "U", "uranium", 238],
    [93, "Np", "neptunium", 237], [94, "Pu", "plutonium", 244], [95, "Am", "americium", 243],
    [96, "Cm", "curium", 247], [97, "Bk", "berkelium", 247], [98, "Cf", "californium", 251],
    [99, "Es", "einsteinium", 252], [100, "Fm", "fermium", 257], [101, "Md", "mendelevium", 258],
    [102, "No", "nobelium", 259], [103, "Lr", "lawrencium", 266],
    [104, "Rf", "rutherfordium", 267], [105, "Db", "dubnium", 268], [106, "Sg", "seaborgium", 269],
    [107, "Bh", "bohrium", 270], [108, "Hs", "hassium", 269], [109, "Mt", "meitnerium", 278],
    [110, "Ds", "darmstadtium", 281], [111, "Rg", "roentgenium", 282], [112, "Cn", "copernicium", 285],
    [113, "Nh", "nihonium", 286], [114, "Fl", "flerovium", 289], [115, "Mc", "moscovium", 290],
    [116, "Lv", "livermorium", 293], [117, "Ts", "tennessine", 294], [118, "Og", "oganesson", 294],
  ];
  // everything else is a metal, including 104 to 117.  Only a few atoms of
  // 104 to 118 have ever been made; oganesson (118) is shown as "unknown
  // properties".
  const NON_METALS = new Set(["H", "He", "C", "N", "O", "F", "Ne", "P", "S", "Cl", "Ar",
    "Se", "Br", "Kr", "I", "Xe", "At", "Rn"]);
  const UNKNOWN = new Set(["Og"]);
  const METALLOIDS = new Set(["B", "Si", "Ge", "As", "Sb", "Te"]);
  // artificial elements (made in a laboratory): technetium, promethium and
  // neptunium onwards, as on most school tables
  const isArtificial = z => z === 43 || z === 61 || z >= 93;
  const ARTIFICIAL_COLOUR = "#7c3aed";   // purple
  // other accepted spellings of names
  const SPELLINGS = { aluminum: "aluminium", sulphur: "sulfur", cesium: "caesium" };
  // elements chosen for tiles when the page does not name them
  const TILE_POOL = new Set(["H", "He", "Li", "Be", "B", "C", "N", "O", "F", "Ne", "Na", "Mg",
    "Al", "Si", "P", "S", "Cl", "Ar", "K", "Ca", "Fe", "Cu", "Zn", "Br", "Ag", "Sn", "I",
    "Au", "Hg", "Pb"]);

  // [period, group, place in the lanthanide or actinide row (0 to 14)];
  // the lanthanides and actinides have no group number of their own
  function placeOf(z) {
    if (z <= 2) return [1, z === 1 ? 1 : 18, null];
    if (z <= 18) {
      const period = z <= 10 ? 2 : 3;
      const n = z - (period === 2 ? 2 : 10);       // 1 to 8 along the row
      return [period, n <= 2 ? n : n + 10, null];
    }
    if (z <= 36) return [4, z - 18, null];
    if (z <= 54) return [5, z - 36, null];
    if (z <= 56) return [6, z - 54, null];
    if (z <= 71) return [6, null, z - 57];          // lanthanides
    if (z <= 86) return [6, z - 68, null];          // hafnium is in group 4
    if (z <= 88) return [7, z - 86, null];
    if (z <= 103) return [7, null, z - 89];         // actinides
    return [7, z - 100, null];                      // rutherfordium is in group 4
  }

  const ELEMENTS = RAW.map(([z, symbol, name, mass]) => {
    const [period, group, f] = placeOf(z);
    const kind = UNKNOWN.has(symbol) ? "unknown" : METALLOIDS.has(symbol) ? "metalloid"
      : NON_METALS.has(symbol) ? "nonmetal" : "metal";
    return { z: z, symbol: symbol, name: name, mass: mass, period: period, group: group,
      f: f, kind: kind, artificial: isArtificial(z) };
  });
  const BY_SYMBOL = {};
  ELEMENTS.forEach(e => { BY_SYMBOL[e.symbol] = e; });

  const KIND_LABEL = { metal: "Metal", nonmetal: "Non-metal", metalloid: "Metalloid",
    unknown: "Unknown properties" };
  const KINDS = ["metal", "nonmetal", "metalloid"];
  const COLOURS = {
    colour: { metal: "#bfdbfe", nonmetal: "#fde68a", metalloid: "#bbf7d0", unknown: "#d6d3d1",
      blank: "#ffffff", lanth: "#e5e7eb" },
    grey: { metal: "#d1d5db", nonmetal: "#ffffff", metalloid: "url(#P-dots)", unknown: "url(#P-lines)",
      blank: "#ffffff", lanth: "#f3f4f6" },
  };
  const PART_NAMES = { number: "Atomic number", symbol: "Symbol", name: "Name", mass: "Mass number" };
  const PARTS = ["number", "symbol", "name", "mass"];

  /* ---------- table geometry (SVG units) ---------- */
  const CELL = 40, LEFT = 26, TOP = 22;
  const F_GAP = 14;           // space above the lanthanide and actinide rows

  /* ---------- seeded random numbers ---------- */
  function makeRandom(seed) {
    let t = seed >>> 0;
    const next = function () {            // mulberry32
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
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

  function text(parent, x, y, content, attrs) {
    const t = svgEl("text", Object.assign({ x: x, y: y, "font-family": FONT,
      "text-anchor": "middle", "dominant-baseline": "central", fill: "#111827" }, attrs || {}), parent);
    t.textContent = content;
    return t;
  }

  function capitalise(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function wrapText(ctx, words, width) {
    const lines = [];
    let line = "";
    words.split(" ").forEach(word => {
      const test = line ? line + " " + word : word;
      if (line && ctx.measureText(test).width > width) { lines.push(line); line = word; }
      else line = test;
    });
    if (line) lines.push(line);
    return lines;
  }

  let blockCounter = 0;

  /* ======================================================================
     one periodictable block
     ====================================================================== */

  function initBlock(root) {
    let config;
    try {
      config = JSON.parse(root.dataset.config);
    } catch (error) {
      root.textContent = "periodictable: could not read the directive settings.";
      return;
    }
    root.textContent = "";
    const blockId = "ptable" + (++blockCounter);
    const task = config.task;
    const rows = config.rows;
    const palette = COLOURS[config.palette] || COLOURS.colour;
    // the lanthanides and actinides are shown in rows under the table
    const fShown = config.fblock && rows >= 6;
    const fRows = fShown ? (rows >= 7 ? 2 : 1) : 0;
    const inTable = ELEMENTS.filter(e => e.period <= rows && (e.f === null || fShown));
    // the cells that can be coloured in regions (not oganesson)
    const colourable = inTable.filter(e => e.kind !== "unknown");
    const groupsUsed = Array.from(new Set(inTable.filter(e => e.group).map(e => e.group)))
      .sort((a, b) => a - b);
    const answering = task !== "none";
    const coloured = config.colours;     // show the regions in the cells
    const markArtificial = config.artificial;   // purple (or outlined) symbols

    // how an artificial element's symbol is drawn: purple, or outlined
    // letters for the grey palette (purple would print as dark grey)
    function symbolStyle(e, attrs) {
      if (!markArtificial || !e.artificial) return attrs;
      if (config.palette === "grey") {
        return Object.assign({}, attrs, { fill: "#ffffff", stroke: "#111827", "stroke-width": 0.9,
          "paint-order": "stroke" });
      }
      return Object.assign({}, attrs, { fill: ARTIFICIAL_COLOUR });
    }
    const staircaseMode = config.staircase;   // "show", "hide" or "answer"

    const state = {
      seed: config.seed >>> 0,
      // regions
      marked: [], choices: {}, brush: null,
      // locate
      questions: [], qi: 0, answered: false, results: [], clicked: null, result: null,
      // fill
      blanks: [], typed: {},
      // tile
      tiles: [],
      // none
      selected: null,
      checked: false,
      answerShown: false,
    };

    /* ----- page structure ----- */
    if (config.title) root.appendChild(htmlEl("div", "ptable-title", config.title));
    const legend = htmlEl("div", "ptable-legend");
    root.appendChild(legend);
    const brushRow = htmlEl("div", "ptable-brushes ptable-noprint");
    root.appendChild(brushRow);
    const questionBox = htmlEl("div", "ptable-question ptable-noprint");
    root.appendChild(questionBox);
    const picture = htmlEl("div", "ptable-picture");
    root.appendChild(picture);
    const below = htmlEl("div", "ptable-below");
    root.appendChild(below);
    const printList = htmlEl("ol", "ptable-printlist");
    root.appendChild(printList);

    const controls = htmlEl("div", "ptable-controls ptable-noprint");
    const button = (label, extra) => {
      const b = htmlEl("button", "ptable-btn" + (extra ? " " + extra : ""), label);
      b.type = "button";
      return b;
    };
    const btnCheck = button("Check", "ptable-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Start again");
    const btnNew = button("New set");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    btnPng.title = "Save the table as a picture";
    if (answering) {
      if (task !== "locate") controls.append(btnCheck);
      if (!config.noSolution) controls.append(btnAnswer);
      controls.append(btnReset);
    }
    if (config.dynamic && answering) controls.append(btnNew);
    controls.append(btnPrint);
    if (!config.noPng) controls.append(btnPng);
    const feedback = htmlEl("div", "ptable-feedback ptable-noprint");
    feedback.setAttribute("aria-live", "polite");
    const instructions = htmlEl("div", "ptable-instructions ptable-noprint");
    root.append(controls, feedback, instructions);

    function setFeedback(message, kind) {
      feedback.textContent = message;
      feedback.className = "ptable-feedback ptable-noprint" + (kind ? " ptable-feedback-" + kind : "");
    }

    function announceComplete(how) {
      root.dispatchEvent(new CustomEvent("activitygroup:complete",
        { bubbles: true, detail: { how: how, activity: "periodictable" } }));
    }

    /* ----- making a set ----- */

    // the elements named in :elements: (only those in the table, for tasks
    // on the table), or else the pool
    function chosenElements(pool, anywhere) {
      if (config.elements && config.elements.length) {
        return config.elements.map(s => BY_SYMBOL[s])
          .filter(e => e && (anywhere || inTable.includes(e)) &&
            (task !== "regions" || e.kind !== "unknown"));
      }
      return pool;
    }

    function makeSet() {
      const rnd = makeRandom(state.seed);
      state.choices = {};
      state.typed = {};
      state.checked = false;
      state.answerShown = false;
      state.qi = 0;
      state.answered = false;
      state.results = [];
      state.clicked = null;
      state.result = null;
      state.selected = null;

      if (task === "regions") {
        const named = config.elements && config.elements.length;
        if (named) {
          state.marked = chosenElements(colourable).map(e => e.z);
        } else if (config.count === "all") {
          state.marked = colourable.map(e => e.z);
        } else {
          // at least two of each kind (where there are that many), the rest at random
          const want = Math.min(config.count || 12, colourable.length);
          const picked = new Set();
          KINDS.forEach(kind => {
            rnd.shuffle(inTable.filter(e => e.kind === kind)).slice(0, 2)
              .forEach(e => picked.add(e.z));
          });
          rnd.shuffle(colourable).forEach(e => { if (picked.size < want) picked.add(e.z); });
          state.marked = Array.from(picked).slice(0, Math.max(want, 1));
        }
      }

      if (task === "locate") {
        const types = config.questions;
        const count = config.count || 5;
        const pool = chosenElements(inTable);
        let order = [];
        while (order.length < count) order = order.concat(rnd.shuffle(types));
        let elements = [];
        while (elements.length < count) elements = elements.concat(rnd.shuffle(pool));
        // the lanthanides and actinides have no group, so they are not used
        // for "find" (Period 6, Group 3) or "group" questions
        const grouped = pool.filter(e => e.group);
        state.questions = order.slice(0, count).map((type, i) => {
          let el = elements[i];
          if (!el.group && (type === "find" || type === "group")) {
            if (grouped.length) el = rnd.pick(grouped);
            else type = type === "find" ? "name" : "period";
          }
          return { type: type, el: el };
        });
      }

      if (task === "fill") {
        const named = config.elements && config.elements.length;
        const count = config.count === "all" ? inTable.length : (config.count || 8);
        const pool = named ? chosenElements(inTable) : rnd.shuffle(inTable).slice(0, count);
        state.blanks = pool.slice().sort((a, b) => a.z - b.z).map(e => e.z);
      }

      if (task === "tile") {
        const mode = config.tile;
        const named = config.elements && config.elements.length;
        const count = config.count || (mode === "label" ? 1 : 3);
        const pool = named ? chosenElements(ELEMENTS, true)
          : rnd.shuffle(ELEMENTS.filter(e => TILE_POOL.has(e.symbol))).slice(0, count);
        state.tiles = pool.map(e => {
          const tile = { el: e };
          if (mode === "label") {
            // letters A to D go on the parts in a new order each set
            tile.letters = {};
            rnd.shuffle(PARTS).forEach((part, k) => { tile.letters[part] = LETTERS[k]; });
          } else if (mode === "missing") {
            tile.blank = rnd.pick(PARTS);
          }
          return tile;
        });
      }
    }

    /* ----- the table ----- */

    function addPatterns(svg) {
      const defs = svgEl("defs", {}, svg);
      const dots = svgEl("pattern", { id: blockId + "-dots", width: 4, height: 4,
        patternUnits: "userSpaceOnUse" }, defs);
      svgEl("rect", { width: 4, height: 4, fill: "#ffffff" }, dots);
      svgEl("circle", { cx: 2, cy: 2, r: 0.75, fill: "#6b7280" }, dots);
      if (!inTable.some(e => e.kind === "unknown") && task !== "tile") return;
      // stripes for unknown properties
      const lines = svgEl("pattern", { id: blockId + "-lines", width: 5, height: 5,
        patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
      svgEl("rect", { width: 5, height: 5, fill: "#ffffff" }, lines);
      svgEl("rect", { width: 1, height: 5, fill: "#9ca3af" }, lines);
    }

    function fillOf(kind) {
      return palette[kind].replace("url(#P-", "url(#" + blockId + "-");
    }

    function whereText(e) {
      const name = `${capitalise(e.name)} (${e.symbol})`;
      if (!e.group) return `${name} is in Period ${e.period}: it is one of the ${e.period === 6 ? "lanthanides" : "actinides"}.`;
      return `${name} is in Period ${e.period}, Group ${e.group}.`;
    }

    function cellXY(e) {
      if (e.f !== null) {                 // the lanthanide and actinide rows
        return [LEFT + (2 + e.f) * CELL, TOP + rows * CELL + F_GAP + (e.period - 6) * CELL];
      }
      return [LEFT + (e.group - 1) * CELL, TOP + (e.period - 1) * CELL];
    }

    // the staircase line: every cell edge between a metal and a non-metal
    // or metalloid, below period 1
    function staircasePath() {
      const at = {};
      inTable.forEach(e => { if (e.group) at[e.period + "," + e.group] = e.kind; });
      if (rows >= 6) at["6,3"] = "metal";          // lanthanides
      if (rows >= 7) at["7,3"] = "metal";          // actinides
      const parts = [];
      inTable.forEach(e => {
        // not period 1, or the lanthanides and actinides
        // (and no line round oganesson, whose properties are unknown)
        if (e.period < 2 || !e.group || e.kind === "unknown") return;
        const [x, y] = cellXY(e);
        const known = k => (k === "unknown" ? undefined : k);
        const right = known(at[e.period + "," + (e.group + 1)]);
        const down = known(at[(e.period + 1) + "," + e.group]);
        const metal = e.kind === "metal";
        if (right && (right === "metal") !== metal) parts.push(`M${x + CELL} ${y}V${y + CELL}`);
        if (down && (down === "metal") !== metal) parts.push(`M${x} ${y + CELL}H${x + CELL}`);
        // school tables start the line down the left side of boron
        if (!metal && e.group === 13 && !at[e.period + ",12"] && e.period >= 2 &&
            at[(e.period + 1) + ",13"] === "metal") {
          parts.push(`M${x} ${y}V${y + CELL}`);
        }
      });
      return parts.join("");
    }

    function showStaircase() {
      if (staircaseMode === "show") return true;
      if (staircaseMode === "hide") return false;
      return state.answerShown;                       // "answer"
    }

    // the fill colour of one cell as it is shown now
    function cellFill(e) {
      if (task === "regions") {
        if (state.answerShown) return fillOf(e.kind);
        const chosen = state.choices[e.z];
        return chosen ? fillOf(chosen) : palette.blank;
      }
      return coloured ? fillOf(e.kind) : palette.blank;
    }

    function drawTable() {
      const width = LEFT + 18 * CELL + 2;
      const height = TOP + rows * CELL + (fRows ? F_GAP + fRows * CELL : 0) + 2;
      const svg = svgEl("svg", { "class": "ptable-svg", viewBox: `0 0 ${width} ${height}`,
        role: "group", "aria-label": "Periodic table, periods 1 to " + rows });
      if (config.palette === "grey") addPatterns(svg);
      svgEl("rect", { x: 0, y: 0, width: width, height: height, fill: "#ffffff" }, svg);

      // group numbers along the top, period numbers down the side
      groupsUsed.forEach(g => {
        text(svg, LEFT + (g - 0.5) * CELL, TOP / 2, String(g),
          { "font-size": 10, "font-weight": 700, fill: "#475569" });
      });
      for (let p = 1; p <= rows; p++) {
        text(svg, LEFT / 2, TOP + (p - 0.5) * CELL, String(p),
          { "font-size": 10, "font-weight": 700, fill: "#475569" });
      }
      // the lanthanides (57-71) and actinides (89-103) have one cell in the
      // table; with :f-block: show they are drawn in rows underneath
      [[6, "57–71", "Lanthanides"], [7, "89–103", "Actinides"]].forEach(([p, range, label]) => {
        if (rows < p) return;
        const x = LEFT + 2 * CELL, y = TOP + (p - 1) * CELL;
        svgEl("rect", { x: x + 0.5, y: y + 0.5, width: CELL - 1, height: CELL - 1,
          fill: palette.lanth, stroke: "#94a3b8", "stroke-width": 0.8 }, svg);
        text(svg, x + CELL / 2, y + CELL / 2, range, { "font-size": range.length > 5 ? 7 : 8, fill: "#475569" });
        if (fShown) {
          const fy = TOP + rows * CELL + F_GAP + (p - 6) * CELL;
          text(svg, LEFT + CELL, fy + CELL / 2, label, { "font-size": 8.5, "font-weight": 700, fill: "#475569" });
        }
      });

      const blankLetters = {};
      state.blanks.forEach((z, k) => { blankLetters[z] = LETTERS[k] || String(k + 1); });
      const q = task === "locate" ? state.questions[state.qi] : null;

      inTable.forEach(e => {
        const [x, y] = cellXY(e);
        const g = svgEl("g", { "class": "ptable-cell", "data-z": e.z }, svg);
        const clickable = task === "none" || (task === "regions" && state.marked.includes(e.z)) ||
          (task === "locate" && q && (q.type === "find" || q.type === "name"));
        let stroke = "#64748b", strokeWidth = 0.8;
        // marks that go round a cell
        let ring = null;
        if (task === "regions" && state.marked.includes(e.z)) {
          ring = "#4f46e5";
          if (state.checked && !state.answerShown && state.choices[e.z]) {
            ring = state.choices[e.z] === e.kind ? "#16a34a" : "#dc2626";
          }
        }
        if (task === "locate" && state.answered && q) {
          if (e.z === q.el.z) ring = "#16a34a";
          else if (e.z === state.clicked) ring = "#dc2626";
        }
        if (task === "none" && state.selected === e.z) ring = "#4f46e5";
        svgEl("rect", { x: x + 0.5, y: y + 0.5, width: CELL - 1, height: CELL - 1,
          fill: cellFill(e), stroke: stroke, "stroke-width": strokeWidth }, g);

        const blank = blankLetters[e.z];
        // a lettered box where a part is missing, so the letter is not
        // mistaken for a symbol
        const letterBox = (cx, cy, size) => {
          const w = size * 1.3 + (blank.length - 1) * size * 0.6, h = size * 1.3;
          svgEl("rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 3,
            fill: "#eef2ff", stroke: "#4f46e5", "stroke-width": 1 }, g);
          text(g, cx, cy + 0.5, blank, { "font-size": size, "font-weight": 700, fill: "#4f46e5" });
        };
        const hide = blank ? config.blank : null;     // the part left out
        const showNumber = config.show !== "symbol" || hide === "symbol";
        if (showNumber && hide !== "number") {
          text(g, x + 3, y + 7, String(e.z), { "font-size": 7.5, "text-anchor": "start", fill: "#334155" });
        }
        const symY = config.show === "full" ? y + 17 : y + CELL / 2 + 2;
        if (hide === "symbol") {
          letterBox(x + CELL / 2, symY, 13);
        } else {
          text(g, x + CELL / 2, symY, e.symbol, symbolStyle(e, { "font-size": config.show === "full" ? 13 : 15,
            "font-weight": 700 }));
        }
        if (config.show === "full") {
          if (hide === "name") {
            letterBox(x + CELL / 2, y + 28, 7.5);
          } else {
            text(g, x + CELL / 2, y + 28, e.name, { "font-size": e.name.length > 9 ? 5 : 5.8 });
          }
          text(g, x + CELL / 2, y + 35.5, String(e.mass), { "font-size": 6, fill: "#334155" });
        } else if (hide === "name") {
          letterBox(x + CELL - 8, y + 7, 8);
        }
        if (hide === "number") {
          letterBox(x + 8, y + 7.5, 8);
        }

        if (task === "regions" && state.marked.includes(e.z) && !state.choices[e.z] && !state.answerShown) {
          svgEl("circle", { cx: x + CELL - 6, cy: y + 6, r: 2.6, fill: "#4f46e5" }, g);
        }
        if (task === "regions" && state.checked && !state.answerShown && state.choices[e.z]) {
          text(g, x + CELL - 6, y + 7, state.choices[e.z] === e.kind ? "✓" : "✗",
            { "font-size": 8, "font-weight": 700,
              fill: state.choices[e.z] === e.kind ? "#15803d" : "#b91c1c" });
        }
        if (ring) {
          svgEl("rect", { x: x + 1.8, y: y + 1.8, width: CELL - 3.6, height: CELL - 3.6,
            fill: "none", stroke: ring, "stroke-width": 2.6, rx: 2 }, g);
        }

        if (clickable && !state.answerShown) {
          g.setAttribute("class", "ptable-cell ptable-clickable");
          g.setAttribute("tabindex", "0");
          g.setAttribute("role", "button");
          g.setAttribute("aria-label", cellLabel(e, hide));
          g.addEventListener("click", () => clickCell(e));
          g.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); clickCell(e); }
          });
        }
      });

      if (showStaircase()) {
        svgEl("path", { d: staircasePath(), fill: "none", stroke: "#111827", "stroke-width": 3.2,
          "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
      }
      return svg;
    }

    function cellLabel(e, hide) {
      if (task === "locate") {
        return "Period " + e.period + (e.group ? ", group " + e.group : e.period === 6 ? ", lanthanides" : ", actinides");
      }
      if (task === "regions") {
        const chosen = state.choices[e.z];
        return e.symbol + (chosen ? ", coloured as " + KIND_LABEL[chosen] : ", not coloured yet");
      }
      return hide ? "Cell " + e.z : capitalise(e.name) + " (" + e.symbol + ")";
    }

    /* ----- a tile ----- */

    // a big element tile; hide = parts to leave blank; letters = {part: "A"}
    function drawTile(e, hide, letters, small) {
      const W = small ? 120 : 150, H = small ? 140 : 170;
      const labelW = letters ? 70 : 0;
      const svg = svgEl("svg", { "class": "ptable-tile-svg", viewBox: `0 0 ${W + labelW} ${H}`,
        role: "img", "aria-label": letters ? "Element tile with lettered parts" : "Element tile" });
      svgEl("rect", { x: 0, y: 0, width: W + labelW, height: H, fill: "#ffffff" }, svg);
      const fill = coloured || task === "none" ? fillOf(e.kind) : "#ffffff";
      if (config.palette === "grey") addPatterns(svg);
      svgEl("rect", { x: 3, y: 3, width: W - 6, height: H - 6, rx: 6, fill: fill,
        stroke: "#334155", "stroke-width": 2 }, svg);
      const pos = {
        number: [W * 0.2, H * 0.17, small ? 16 : 19, 700],
        symbol: [W / 2, H * 0.45, small ? 40 : 50, 700],
        name: [W / 2, H * 0.68, small ? 13 : 16, 400],
        mass: [W / 2, H * 0.85, small ? 14 : 17, 400],
      };
      const value = { number: String(e.z), symbol: e.symbol, name: capitalise(e.name), mass: String(e.mass) };
      // the size of the dashed box left where a part is missing
      const boxSize = { number: [0.26, 0.12], symbol: [0.5, 0.26], name: [0.74, 0.12], mass: [0.3, 0.12] };
      PARTS.forEach(part => {
        const [x, y, size, weight] = pos[part];
        if (hide && hide.includes(part)) {
          const [bw, bh] = boxSize[part];
          svgEl("rect", { x: x - W * bw / 2, y: y - H * bh / 2, width: W * bw, height: H * bh,
            rx: 3, fill: "#ffffff", stroke: "#94a3b8", "stroke-dasharray": "3 2" }, svg);
          text(svg, x, y, "?", { "font-size": Math.min(size, H * bh * 0.8), fill: "#94a3b8", "font-weight": 700 });
        } else {
          const attrs = { "font-size": size, "font-weight": weight };
          text(svg, x, y, value[part], part === "symbol" ? symbolStyle(e, attrs) : attrs);
        }
        if (letters) {
          const lx = W + 28;
          // start the line just after the text (about 0.6 of the font size per letter)
          const half = value[part].length * size * (part === "name" ? 0.27 : 0.31);
          svgEl("line", { x1: Math.min(x + half + 4, W - 4), y1: y, x2: lx - 12, y2: y,
            stroke: "#4f46e5", "stroke-width": 1.4 }, svg);
          svgEl("circle", { cx: lx, cy: y, r: 10, fill: "#4f46e5" }, svg);
          text(svg, lx, y, letters[part], { "font-size": 12, "font-weight": 700, fill: "#ffffff" });
        }
      });
      return svg;
    }

    /* ----- building the page for each task ----- */

    function render() {
      picture.textContent = "";
      below.textContent = "";
      printList.textContent = "";
      renderLegend();
      renderBrushes();
      renderQuestion();
      if (task === "tile") renderTiles();
      else picture.appendChild(drawTable());
      if (task === "none") renderSelected();
      if (task === "fill") renderFill();
      btnCheck.disabled = state.answerShown;
      btnAnswer.disabled = state.answerShown ||
        (task === "locate" && (state.answered || state.qi >= state.questions.length));
      renderPrintList();
    }

    function swatch(fill, label) {
      const item = htmlEl("span", "ptable-legend-item");
      const svg = svgEl("svg", { viewBox: "0 0 18 18", "class": "ptable-swatch", "aria-hidden": "true" }, item);
      if (config.palette === "grey") addPatterns(svg);
      svgEl("rect", { x: 1, y: 1, width: 16, height: 16, fill: fill, stroke: "#64748b", "stroke-width": 1 }, svg);
      item.appendChild(htmlEl("span", "", label));
      return item;
    }

    function renderLegend() {
      legend.textContent = "";
      if (config.noLegend) return;
      const showColours = task === "regions" ? state.answerShown : (task !== "tile" && coloured);
      if (showColours) {
        KINDS.forEach(kind => legend.appendChild(swatch(fillOf(kind), KIND_LABEL[kind])));
        if (inTable.some(e => e.kind === "unknown")) {
          legend.appendChild(swatch(fillOf("unknown"), KIND_LABEL.unknown));
        }
      }
      // the artificial elements' symbols, if any are on show
      const shown = task === "tile" ? state.tiles.map(t => t.el) : inTable;
      if (markArtificial && shown.some(e => e.artificial)) {
        const item = htmlEl("span", "ptable-legend-item");
        const svg = svgEl("svg", { viewBox: "0 0 24 18", "class": "ptable-swatch-wide", "aria-hidden": "true" }, item);
        text(svg, 12, 9.5, "Xx", symbolStyle({ artificial: true }, { "font-size": 12, "font-weight": 700 }));
        item.appendChild(htmlEl("span", "", (config.palette === "grey" ? "Outlined" : "Purple") +
          " symbol: artificial (made in a laboratory)"));
        legend.appendChild(item);
      }
      if (showColours && showStaircase()) {
        const item = htmlEl("span", "ptable-legend-item");
        const svg = svgEl("svg", { viewBox: "0 0 24 18", "class": "ptable-swatch-wide", "aria-hidden": "true" }, item);
        svgEl("path", { d: "M2 4H10V14H22", fill: "none", stroke: "#111827", "stroke-width": 2.6 }, svg);
        item.appendChild(htmlEl("span", "", "Staircase line"));
        legend.appendChild(item);
      }
    }

    function renderBrushes() {
      brushRow.textContent = "";
      if (task !== "regions") return;
      brushRow.appendChild(htmlEl("span", "ptable-brush-label", "Colour:"));
      KINDS.forEach(kind => {
        const b = button("", "ptable-brush");
        const svg = svgEl("svg", { viewBox: "0 0 18 18", "class": "ptable-swatch", "aria-hidden": "true" }, b);
        if (config.palette === "grey") addPatterns(svg);
        svgEl("rect", { x: 1, y: 1, width: 16, height: 16, fill: fillOf(kind), stroke: "#64748b" }, svg);
        b.appendChild(htmlEl("span", "", KIND_LABEL[kind]));
        b.setAttribute("aria-pressed", state.brush === kind ? "true" : "false");
        b.classList.toggle("ptable-brush-on", state.brush === kind);
        b.disabled = state.answerShown;
        b.addEventListener("click", () => { state.brush = kind; render(); });
        brushRow.appendChild(b);
      });
    }

    function questionText(q, forPrint) {
      const name = q.el.name;
      if (q.type === "find") {
        return forPrint ? `Write the symbol of the element in Period ${q.el.period}, Group ${q.el.group}.`
          : `Click the element in Period ${q.el.period}, Group ${q.el.group}.`;
      }
      if (q.type === "name") {
        return forPrint ? `Write the symbol for ${name}.` : `Click ${name}.`;
      }
      if (q.type === "period") return `What period is ${name} in?`;
      return `What group is ${name} in?`;
    }

    function renderQuestion() {
      questionBox.textContent = "";
      if (task !== "locate") return;
      const total = state.questions.length;
      if (state.qi >= total) {
        const right = state.results.filter(Boolean).length;
        questionBox.appendChild(htmlEl("div", "ptable-q-text",
          `Finished: ${right} out of ${total} correct.`));
        return;
      }
      const q = state.questions[state.qi];
      questionBox.appendChild(htmlEl("div", "ptable-q-count", `Question ${state.qi + 1} of ${total}`));
      questionBox.appendChild(htmlEl("div", "ptable-q-text", questionText(q, false)));
      if (q.type === "period" || q.type === "group") {
        const row = htmlEl("div", "ptable-q-numbers");
        const numbers = q.type === "period" ? Array.from({ length: rows }, (v, i) => i + 1) : groupsUsed;
        const right = q.type === "period" ? q.el.period : q.el.group;
        numbers.forEach(n => {
          const b = button(String(n), "ptable-number");
          if (state.answered) {
            b.disabled = true;
            if (n === right) b.classList.add("ptable-number-right");
            else if (n === state.clicked) b.classList.add("ptable-number-wrong");
          }
          b.addEventListener("click", () => answerLocate(n === right, n));
          row.appendChild(b);
        });
        questionBox.appendChild(row);
      }
      if (state.answered && state.result) {
        questionBox.appendChild(htmlEl("div", "ptable-q-result ptable-q-result-" + state.result.kind,
          state.result.text));
      }
      if (state.answered) {
        const next = button(state.qi + 1 < total ? "Next question" : "See my score", "ptable-btn-primary");
        next.addEventListener("click", nextQuestion);
        questionBox.appendChild(next);
      }
    }

    function renderSelected() {
      const e = ELEMENTS.find(x => x.z === state.selected);
      if (!e) {
        below.appendChild(htmlEl("div", "ptable-hint ptable-noprint", "Click an element to see its tile."));
        return;
      }
      const box = htmlEl("div", "ptable-selected");
      box.appendChild(drawTile(e, null, null, true));
      const facts = htmlEl("div", "ptable-facts");
      [["Name", capitalise(e.name)], ["Symbol", e.symbol], ["Atomic number", e.z],
        ["Mass number", e.mass], ["Period", e.period],
        ["Group", e.group || (e.period === 6 ? "none (a lanthanide)" : "none (an actinide)")],
        ["Type", KIND_LABEL[e.kind]],
        ["Found", e.artificial ? "artificial (made in a laboratory)" : "in nature"]]
        .forEach(([k, v]) => {
          const line = htmlEl("div", "ptable-fact");
          line.appendChild(htmlEl("span", "ptable-fact-key", k + ": "));
          line.appendChild(htmlEl("span", "", String(v)));
          facts.appendChild(line);
        });
      box.appendChild(facts);
      below.appendChild(box);
    }

    function answerLine(labelText, key, width) {
      const wrap = htmlEl("label", "ptable-answer");
      wrap.appendChild(htmlEl("span", "ptable-answer-label", labelText));
      const input = htmlEl("input", "ptable-input");
      input.type = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      if (width) input.style.width = width;
      input.value = state.typed[key] || "";
      input.disabled = state.answerShown;
      input.addEventListener("input", () => {
        state.typed[key] = input.value;
        state.checked = false;
        const m = wrap.querySelector(".ptable-mark");
        if (m) { m.textContent = ""; m.className = "ptable-mark"; }
        wrap.classList.remove("ptable-right", "ptable-wrong");
      });
      input.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); check(); } });
      wrap.appendChild(input);
      const mark = htmlEl("span", "ptable-mark");
      wrap.appendChild(mark);
      return { wrap: wrap, input: input, mark: mark };
    }

    function blankWord() {
      return config.blank === "name" ? "name" : config.blank === "number" ? "atomic number" : "symbol";
    }

    function renderFill() {
      const grid = htmlEl("div", "ptable-answers");
      state.blanks.forEach((z, k) => {
        const letter = LETTERS[k] || String(k + 1);
        const entry = answerLine(letter + ":", "b" + z, config.blank === "name" ? "8rem" : "4.5rem");
        markEntry(entry, "b" + z, fillAnswer(z));
        grid.appendChild(entry.wrap);
      });
      below.appendChild(grid);
    }

    function renderTiles() {
      const row = htmlEl("div", "ptable-tiles");
      state.tiles.forEach((tile, i) => {
        const cell = htmlEl("div", "ptable-tile");
        const mode = config.tile;
        if (mode === "label") {
          cell.appendChild(drawTile(tile.el, null, tile.letters, false));
          const list = htmlEl("div", "ptable-label-list");
          PARTS.slice().sort((a, b) => tile.letters[a].localeCompare(tile.letters[b])).forEach(part => {
            const key = "t" + i + part;
            const wrap = htmlEl("label", "ptable-answer");
            wrap.appendChild(htmlEl("span", "ptable-answer-label", tile.letters[part] + ":"));
            const select = htmlEl("select", "ptable-select");
            select.appendChild(new Option("Choose…", ""));
            PARTS.forEach(p => select.appendChild(new Option(PART_NAMES[p], p)));
            select.value = state.answerShown ? part : (state.typed[key] || "");
            select.disabled = state.answerShown;
            select.addEventListener("change", () => {
              state.typed[key] = select.value;
              state.checked = false;
              wrap.classList.remove("ptable-right", "ptable-wrong");
              mark.textContent = "";
            });
            wrap.appendChild(select);
            const mark = htmlEl("span", "ptable-mark");
            wrap.appendChild(mark);
            markEntry({ wrap: wrap, input: null, mark: mark }, key, part);
            list.appendChild(wrap);
          });
          cell.appendChild(list);
        } else {
          const hide = mode === "numbers" ? ["symbol", "name"] : [tile.blank];
          cell.appendChild(drawTile(tile.el, hide, null, true));
          hide.forEach(part => {
            const key = "t" + i + part;
            const entry = answerLine(PART_NAMES[part] + ":", key, part === "name" ? "7rem" : "4rem");
            markEntry(entry, key, part === "number" ? String(tile.el.z) : part === "mass"
              ? String(tile.el.mass) : part === "name" ? tile.el.name : tile.el.symbol);
            cell.appendChild(entry.wrap);
          });
        }
        row.appendChild(cell);
      });
      picture.appendChild(row);
    }

    // after Check or Show answer: right / wrong marks on a typed answer
    function markEntry(entry, key, correct) {
      if (state.answerShown) {
        if (entry.input) entry.input.value = displayAnswer(correct);
        return;
      }
      if (!state.checked) return;
      const given = state.typed[key] || "";
      if (!given.trim()) return;
      const result = judge(given, correct);
      entry.wrap.classList.add(result.ok ? "ptable-right" : "ptable-wrong");
      entry.mark.textContent = result.ok ? "✓" : "✗" + (result.hint ? " " + result.hint : "");
      entry.mark.className = "ptable-mark " + (result.ok ? "ptable-mark-right" : "ptable-mark-wrong");
    }

    function displayAnswer(correct) {
      return BY_SYMBOL[correct] ? correct : (/^\d+$/.test(correct) ? correct : capitalise(correct));
    }

    function fillAnswer(z) {
      const e = ELEMENTS.find(x => x.z === z);
      return config.blank === "name" ? e.name : config.blank === "number" ? String(e.z) : e.symbol;
    }

    // is a typed answer right?  symbols must have the right capital letters;
    // names can be in any case and the usual other spellings are accepted
    function judge(given, correct) {
      const g = given.trim();
      if (PARTS.includes(correct)) return { ok: g === correct };          // tile labels
      if (/^\d+$/.test(correct)) return { ok: g.replace(/\s/g, "") === correct };
      if (BY_SYMBOL[correct]) {
        if (g === correct) return { ok: true };
        if (g.toLowerCase() === correct.toLowerCase()) return { ok: false, hint: "Check the capital letters" };
        return { ok: false };
      }
      let name = g.toLowerCase();
      name = SPELLINGS[name] || name;
      return { ok: name === correct.toLowerCase() };
    }

    /* ----- the printed list (questions and answer lines) ----- */

    function renderPrintList() {
      if (task === "locate") {
        state.questions.forEach(q => {
          const li = htmlEl("li", "", questionText(q, true) + " ");
          li.appendChild(htmlEl("span", "ptable-print-line", state.answerShown ? printAnswer(q) : ""));
          printList.appendChild(li);
        });
      }
      if (task === "fill") {
        printList.classList.add("ptable-printlist-letters");
        state.blanks.forEach((z, k) => {
          const li = htmlEl("li", "", (LETTERS[k] || k + 1) + ": ");
          li.appendChild(htmlEl("span", "ptable-print-line", state.answerShown || state.typed["b" + z]
            ? (state.answerShown ? displayAnswer(fillAnswer(z)) : state.typed["b" + z]) : ""));
          printList.appendChild(li);
        });
      }
    }

    function printAnswer(q) {
      if (q.type === "find" || q.type === "name") return q.el.symbol;
      return String(q.type === "period" ? q.el.period : q.el.group);
    }

    /* ----- answering ----- */

    function clickCell(e) {
      if (state.answerShown) return;
      if (task === "none") {
        state.selected = state.selected === e.z ? null : e.z;
        render();
        return;
      }
      if (task === "regions") {
        if (!state.brush) {
          setFeedback("Choose Metal, Non-metal or Metalloid first, then click the cells.", "info");
          return;
        }
        state.choices[e.z] = state.choices[e.z] === state.brush ? undefined : state.brush;
        if (!state.choices[e.z]) delete state.choices[e.z];
        state.checked = false;
        setFeedback("", "");
        render();
        return;
      }
      if (task === "locate") {
        const q = state.questions[state.qi];
        if (!q || state.answered || (q.type !== "find" && q.type !== "name")) return;
        answerLocate(e.z === q.el.z, e.z);
      }
    }

    function answerLocate(ok, clicked) {
      if (state.answered) return;
      const q = state.questions[state.qi];
      state.answered = true;
      state.clicked = clicked;
      state.results[state.qi] = ok;
      const where = whereText(q.el);
      state.result = ok ? { kind: "good", text: "✓ Correct. " + where }
        : { kind: "bad", text: "✗ Not quite. " + where };
      render();
    }

    function nextQuestion() {
      state.qi++;
      state.answered = false;
      state.clicked = null;
      state.result = null;
      setFeedback("", "");
      if (state.qi >= state.questions.length) {
        const right = state.results.filter(Boolean).length;
        const total = state.questions.length;
        setFeedback(right === total ? `All ${total} correct. Well done!`
          : `${right} out of ${total} correct. Press Start again to try them again.`,
        right === total ? "good" : "info");
        if (right === total) announceComplete("check");
      }
      render();
    }

    function check() {
      if (state.answerShown) return;
      state.checked = true;
      let right = 0, total = 0, blank = 0;
      if (task === "regions") {
        state.marked.forEach(z => {
          total++;
          const e = ELEMENTS.find(x => x.z === z);
          if (!state.choices[z]) blank++;
          else if (state.choices[z] === e.kind) right++;
        });
      } else if (task === "fill") {
        state.blanks.forEach(z => {
          total++;
          const given = state.typed["b" + z] || "";
          if (!given.trim()) blank++;
          else if (judge(given, fillAnswer(z)).ok) right++;
        });
      } else if (task === "tile") {
        state.tiles.forEach((tile, i) => {
          const parts = config.tile === "label" ? PARTS : config.tile === "numbers" ? ["symbol", "name"] : [tile.blank];
          parts.forEach(part => {
            total++;
            const given = state.typed["t" + i + part] || "";
            const correct = config.tile === "label" ? part : part === "number" ? String(tile.el.z)
              : part === "mass" ? String(tile.el.mass) : part === "name" ? tile.el.name : tile.el.symbol;
            if (!given.trim()) blank++;
            else if (judge(given, correct).ok) right++;
          });
        });
      }
      render();
      if (right === total) {
        setFeedback(`All ${total} correct. Well done!`, "good");
        announceComplete("check");
      } else {
        setFeedback(`${right} out of ${total} correct.` + (blank ? ` ${blank} still to answer.` : ""),
          right ? "info" : "bad");
      }
    }

    function showAnswer() {
      if (task === "locate") {
        const q = state.questions[state.qi];
        if (!q || state.answered) return;
        state.answered = true;
        state.results[state.qi] = false;
        state.clicked = null;
        state.result = { kind: "info",
          text: whereText(q.el) };
        render();
        return;
      }
      state.answerShown = true;
      state.checked = false;
      setFeedback("The answers are shown. Press Start again to have another go" +
        (config.dynamic ? ", or New set for different ones." : "."), "info");
      render();
      announceComplete("answer");
    }

    function startAgain() {
      const seed = state.seed;
      makeSet();
      state.seed = seed;
      state.brush = null;
      setFeedback("", "");
      render();
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      makeSet();
      setFeedback("", "");
      render();
    });

    /* ----- instructions ----- */
    const INSTRUCTIONS = {
      none: "",
      regions: "Choose Metal, Non-metal or Metalloid, then click each marked cell to colour it. Press Check when they are all coloured.",
      locate: "Answer each question by clicking the table or a number. Then press Next question.",
      fill: "Type the missing " + blankWord() + " for each lettered cell, then press Check." +
        (config.blank === "symbol" || !config.blank ? " Symbols start with a capital letter." : ""),
      tile: config.tile === "label" ? "Choose what each lettered part of the tile shows, then press Check."
        : config.tile === "numbers" ? "Use the atomic number and mass number to find each element. Type its symbol and name, then press Check."
          : "Type the missing part of each tile, then press Check.",
    };
    instructions.textContent = INSTRUCTIONS[task] + (config.dynamic && answering ? " Press New set for different ones." : "");

    /* ----- Save PNG ----- */

    function svgPicture(svg, width, height) {
      const copy = svg.cloneNode(true);
      copy.setAttribute("xmlns", SVG_NS);
      copy.setAttribute("width", width);
      copy.setAttribute("height", height);
      const url = "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(copy));
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
    }

    async function savePng() {
      const SCALE = 2, M = 24, W = 1000;
      const svgs = Array.from(picture.querySelectorAll("svg.ptable-svg, svg.ptable-tile-svg"));
      const ctx0 = document.createElement("canvas").getContext("2d");
      const sizes = svgs.map(svg => {
        const vb = svg.viewBox.baseVal;
        const scale = svgs.length === 1 ? Math.min((W - 2 * M) / vb.width, 3) : Math.min(260 / vb.height, 2);
        return [vb.width * scale, vb.height * scale];
      });
      // lines of text under the picture: the printed list, or tile answers
      ctx0.font = "16px " + FONT;
      const lines = [];
      Array.from(printList.children).forEach((li, k) => {
        const answer = li.querySelector(".ptable-print-line");
        const words = (task === "locate" ? (k + 1) + ". " : "") + li.firstChild.textContent +
          (answer && answer.textContent ? answer.textContent : "_______");
        lines.push(...wrapText(ctx0, words, W - 2 * M));
      });
      if (task === "tile") {
        state.tiles.forEach((tile, i) => {
          if (config.tile === "label") {
            PARTS.slice().sort((a, b) => tile.letters[a].localeCompare(tile.letters[b])).forEach(part => {
              const v = state.answerShown ? part : state.typed["t" + i + part];
              lines.push(tile.letters[part] + ": " + (v ? PART_NAMES[v] : "____________________"));
            });
          }
        });
      }
      const titleH = config.title ? 36 : 0;
      const legendItems = Array.from(legend.querySelectorAll(".ptable-legend-item"));
      const legendH = legendItems.length ? 30 : 0;
      const picW = svgs.length === 1 ? sizes[0][0] : sizes.reduce((a, s) => a + s[0] + 16, -16);
      const picH = Math.max(0, ...sizes.map(s => s[1]));
      const width = Math.max(W, picW + 2 * M);
      const height = M + titleH + legendH + picH + (lines.length ? 16 + lines.length * 24 : 0) + M;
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
        ctx.fillText(config.title, M, y + 12);
        y += titleH;
      }
      if (legendItems.length) {
        let x = M;
        for (const item of legendItems) {
          const svg = item.querySelector("svg");
          const vb = svg.viewBox.baseVal;
          const img = await svgPicture(svg, vb.width, vb.height);
          ctx.drawImage(img, x, y + 3, vb.width * 1.1, 18 * 1.1);
          x += vb.width * 1.1 + 6;
          ctx.fillStyle = "#334155";
          ctx.font = "15px " + FONT;
          const label = item.textContent;
          ctx.fillText(label, x, y + 13);
          x += ctx.measureText(label).width + 22;
        }
        y += legendH;
      }
      let x = (width - picW) / 2;
      for (let i = 0; i < svgs.length; i++) {
        const [w, h] = sizes[i];
        const img = await svgPicture(svgs[i], w, h);
        ctx.drawImage(img, x, y, w, h);
        x += w + 16;
      }
      y += picH + 16;
      ctx.fillStyle = "#111827";
      ctx.font = "16px " + FONT;
      lines.forEach(line => { ctx.fillText(line, M, y + 10); y += 24; });

      const name = (config.title || "periodic table").toLowerCase()
        .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "periodic_table";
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
        console.error("periodictable: could not save the picture", error);
        setFeedback("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });

    /* ----- Print: just this block ----- */
    function startPrintMode() {
      if (document.body.classList.contains("ptable-printing")) return;
      const marker = document.createComment("periodictable");
      root.parentNode.insertBefore(marker, root);
      const host = htmlEl("div", "ptable-print-host");
      document.body.appendChild(host);
      host.appendChild(root);
      document.body.classList.add("ptable-printing");
      root._ptableEndPrint = () => {
        marker.parentNode.insertBefore(root, marker);
        marker.remove();
        host.remove();
        document.body.classList.remove("ptable-printing");
        window.removeEventListener("afterprint", root._ptableEndPrint);
      };
      window.addEventListener("afterprint", root._ptableEndPrint);
    }
    btnPrint.addEventListener("click", () => {
      startPrintMode();
      window.print();
    });
    root._ptableStartPrint = startPrintMode;   // used by tests
    root._ptableState = state;                 // used by tests

    makeSet();
    render();
  }

  function initAll() {
    document.querySelectorAll(".ptable-block").forEach(root => {
      if (root.dataset.ptableReady) return;
      root.dataset.ptableReady = "true";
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
   Adds a "Full screen" button to each periodictable block. In full screen
   the block fills the screen and the A− / A+ buttons make everything bigger
   for the board. */
(function () {
  "use strict";
  const PREFIX = "ptable";
  const SELECTOR = ".ptable-block";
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
