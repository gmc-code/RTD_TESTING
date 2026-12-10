/* balanceeq - balancing chemical equations.

   Each formula has a coefficient with - and + buttons (or arrow keys, or
   typing a number).  A table counts the atoms of each element on each side
   and updates as the coefficients change.  Molecule diagrams show the right
   number of each molecule, drawn with the shared atomcore extension
   (window.AtomCore), which balanceeq.py loads before this file.

   balanceeq.py has already read the equations and worked out the answers,
   so nothing here balances an equation: it only counts.  A generated set
   is chosen from the built-in equations with a seeded random number
   generator, so the same page always shows the same set until "New set"
   is pressed. */
(function () {
  "use strict";

  const AC = window.AtomCore;
  const LETTERS = "ABCDEFGHIJKL";
  const SIZE = { small: 7, medium: 10, large: 13, "x-large": 16 };
  const MAX_DRAWN = 16;          // more molecules than this are drawn as one "× n"
  const FONT = "Arial, Helvetica, sans-serif";
  const SUB = "₀₁₂₃₄₅₆₇₈₉";
  let blockCounter = 0;

  /* =====================================================================
     elements and particles (added to the atomcore ones)
     ===================================================================== */

  function elementList() {
    if (!AC) return {};
    const E = (name, r, fill) => ({ name: name, r: r, fill: fill });
    return {
      Li: E("lithium", 1.05, "#f472b6"), Be: E("beryllium", 0.85, "#bef264"),
      B: E("boron", 0.85, "#fca5a5"), Si: E("silicon", 1.05, "#d6a35c"),
      K: E("potassium", 1.3, "#7e22ce"), Ca: E("calcium", 1.2, "#0d9488"),
      Ti: E("titanium", 1.1, "#a3a3a3"), Cr: E("chromium", 1.05, "#0ea5e9"),
      Mn: E("manganese", 1.05, "#c084fc"), Co: E("cobalt", 1.0, "#f43f5e"),
      Ni: E("nickel", 1.0, "#4ade80"), Zn: E("zinc", 1.0, "#64748b"),
      Sr: E("strontium", 1.25, "#fde047"), Ag: E("silver", 1.05, "#e5e7eb"),
      Sn: E("tin", 1.1, "#9ca3af"), Ba: E("barium", 1.3, "#84cc16"),
      Pt: E("platinum", 1.05, "#d1d5db"), Au: E("gold", 1.05, "#eab308"),
      Pb: E("lead", 1.15, "#334155"),
    };
  }

  function speciesList() {
    if (!AC) return {};
    const { mono, molecule, tree } = AC;
    const out = {};
    ["Li", "K", "Ca", "Zn", "Ag", "Pb", "Ba", "Si", "Sn", "Au", "Pt", "Cr", "Mn",
      "Ni", "Co", "Ti", "B", "Be", "Sr", "S", "P", "I"].forEach(el => { out[el] = mono(el); });
    const pair = (a, b) => tree([[a], [b, 0, 0]]);
    out.NaCl = pair("Na", "Cl"); out.KCl = pair("K", "Cl"); out.MgO = pair("Mg", "O");
    out.CuO = pair("Cu", "O"); out.CaO = pair("Ca", "O"); out.ZnO = pair("Zn", "O");
    const line3 = (mid, end) => tree([[mid], [end, 0, 0], [end, 0, 180]]);
    out.ZnCl2 = line3("Zn", "Cl"); out.MgCl2 = line3("Mg", "Cl"); out.CaCl2 = line3("Ca", "Cl");
    out.AlCl3 = molecule("Al", [90, 210, 330].map(a => ["Cl", a]), [], 0.8);
    out.H2O2 = tree([["O"], ["O", 0, 0], ["H", 0, 130], ["H", 1, 310]]);
    out.NaOH = tree([["O"], ["Na", 0, 180], ["H", 0, 330]]);
    out.KClO3 = tree([["Cl"], ["O", 0, 270], ["O", 0, 30], ["O", 0, 150], ["K", 1, 270]]);
    out.CaCO3 = tree([["C"], ["O", 0, 270], ["O", 0, 30], ["O", 0, 150], ["Ca", 1, 270]]);
    out.Fe2O3 = tree([["O"], ["Fe", 0, 200], ["Fe", 0, 340], ["O", 1, 140], ["O", 2, 40]]);
    out.Al2O3 = tree([["O"], ["Al", 0, 200], ["Al", 0, 340], ["O", 1, 140], ["O", 2, 40]]);
    const sulfate = (x) => tree([["S"], ["O", 0, 45], ["O", 0, 135], ["O", 0, 225], ["O", 0, 315],
      [x, 3, 225], [x, 4, 315]]);
    out.H2SO4 = sulfate("H"); out.Na2SO4 = sulfate("Na");
    // carbon chains: carbons in a row, hydrogens above, below and at the ends
    const alkane = (n) => {
      const atoms = [["C"]];
      for (let i = 1; i < n; i++) atoms.push(["C", i - 1, 0]);
      atoms.push(["H", 0, 180]);
      for (let i = 0; i < n; i++) atoms.push(["H", i, 270], ["H", i, 90]);
      atoms.push(["H", n - 1, 0]);
      return tree(atoms);
    };
    out.C2H6 = alkane(2); out.C3H8 = alkane(3); out.C4H10 = alkane(4);
    out.C2H5OH = tree([["C"], ["C", 0, 0], ["O", 1, 0], ["H", 2, 315], ["H", 0, 180],
      ["H", 0, 270], ["H", 0, 90], ["H", 1, 270], ["H", 1, 90]]);
    out["Ca(OH)2"] = tree([["Ca"], ["O", 0, 0], ["O", 0, 180], ["H", 1, 330], ["H", 2, 150]]);
    out["Al(OH)3"] = tree([["Al"], ["O", 0, 90], ["O", 0, 210], ["O", 0, 330],
      ["H", 1, 90], ["H", 2, 210], ["H", 3, 330]]);
    return out;
  }

  const KIT = AC ? AC.kit(elementList(), speciesList()) : null;
  const UNKNOWN_FILL = "#e2e8f0";

  // polyatomic ions counted as groups with :ions: (must match IONS in
  // balanceeq.py)
  const ION_NAMES = {
    SO4: "sulfate", SO3: "sulfite", NO3: "nitrate", NO2: "nitrite", CO3: "carbonate",
    HCO3: "hydrogen carbonate", PO4: "phosphate", NH4: "ammonium", OH: "hydroxide",
    ClO3: "chlorate", MnO4: "permanganate",
  };

  function elementInfo(el) {
    if (ION_NAMES[el]) return { name: ION_NAMES[el], r: 1, fill: UNKNOWN_FILL, ion: true };
    return (KIT && KIT.ELEMENTS[el]) || { name: "", r: 1, fill: UNKNOWN_FILL };
  }

  // what a row of the count table counts: atoms of an element, or groups
  function things(key, n) {
    const word = ION_NAMES[key] ? "group" : "atom";
    return n === 1 ? word : word + "s";
  }

  // the equation as the count table sees it: with :ions: each term's atoms
  // can be replaced by its ions and leftover atoms (eq.groups from Python)
  function viewOf(eq, grouped) {
    if (!grouped || !eq.groups) return eq;
    return Object.assign({}, eq, {
      elements: eq.groups.order,
      terms: eq.terms.map((t, i) => Object.assign({}, t, { atoms: eq.groups.units[i] })),
    });
  }

  const METALS = new Set(("Li Be Na Mg Al K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Rb Sr Y Zr " +
    "Nb Mo Ag Cd In Sn Cs Ba Pt Au Hg Pb Bi U").split(" "));

  // atoms, molecules or particles (for an ionic compound or a metal compound)
  function particleWord(term) {
    const keys = Object.keys(term.atoms);
    if (keys.length === 1 && term.atoms[keys[0]] === 1) return "atoms";
    return keys.some(el => METALS.has(el)) ? "particles" : "molecules";
  }

  function hashText(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* =====================================================================
     small helpers
     ===================================================================== */

  function htmlEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function button(text, extra) {
    const b = htmlEl("button", "beq-btn" + (extra ? " " + extra : ""), text);
    b.type = "button";
    return b;
  }

  function capitalise(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function listWords(words) {
    if (words.length <= 1) return words.join("");
    return words.slice(0, -1).join(", ") + " and " + words[words.length - 1];
  }

  function gcd(a, b) {
    while (b) [a, b] = [b, a % b];
    return a;
  }

  function lcm(a, b) {
    return a / gcd(a, b) * b;
  }

  // the numbers an equation starts with (and goes back to on Reset):
  // start: from the content, else the given number, else 1
  function startOf(eq) {
    return eq.terms.map((t, i) => (eq.start ? eq.start[i] : (t.given || 1)));
  }

  function massText(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function seededRandom(seed) {
    if (AC) return AC.makeRandom(seed);
    let t = seed >>> 0;                       // used only if atomcore is missing
    const next = () => ((t = (t * 1664525 + 1013904223) >>> 0) / 4294967296);
    next.shuffle = list => list.map(v => [next(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
    return next;
  }

  // the formula split into pieces: {text, sub} (digits after an element or
  // a bracket are subscripts; the number in front of a hydrate is not)
  function formulaPieces(formula) {
    const pieces = [];
    let prev = "";
    for (const ch of formula.replace(/[.*•]/g, "·")) {
      const isDigit = /\d/.test(ch);
      const sub = isDigit && (/[A-Za-z)\]]/.test(prev) || (prev === "sub"));
      const last = pieces[pieces.length - 1];
      if (last && last.sub === sub) last.text += ch;
      else pieces.push({ text: ch, sub: sub });
      prev = sub ? "sub" : ch;
    }
    return pieces;
  }

  function formulaNode(formula, state) {
    const span = htmlEl("span", "beq-chem");
    formulaPieces(formula).forEach(p => {
      if (p.sub) span.appendChild(htmlEl("sub", "", p.text));
      else span.appendChild(document.createTextNode(p.text));
    });
    if (state) span.appendChild(htmlEl("span", "beq-state", "(" + state + ")"));
    return span;
  }

  // plain text with subscript characters, for labels and the PNG
  function formulaText(formula) {
    return formulaPieces(formula).map(p =>
      p.sub ? p.text.replace(/\d/g, d => SUB[d]) : p.text).join("");
  }

  function equationText(eq, coeffs, withOnes) {
    const side = s => eq.terms.map((t, i) => [t, i]).filter(([t]) => t.side === s)
      .map(([t, i]) => (coeffs[i] === 1 && !withOnes ? "" : String(coeffs[i])) + formulaText(t.formula) +
        (t.state ? "(" + t.state + ")" : ""))
      .join(" + ");
    return side("left") + " → " + side("right");
  }

  // an element symbol, or an ion with its subscripts (SO₄)
  function label(key) {
    return ION_NAMES[key] ? formulaText(key) : key;
  }

  function wordEquation(text) {
    return text.replace(/\s*(->|=>|→)\s*/g, " → ");
  }

  /* =====================================================================
     counting atoms
     ===================================================================== */

  function countAtoms(eq, coeffs) {
    const rows = eq.elements.map(el => ({ el: el, left: 0, right: 0, leftParts: [], rightParts: [] }));
    eq.terms.forEach((term, i) => {
      rows.forEach(row => {
        const k = term.atoms[row.el] || 0;
        if (!k) return;
        const n = coeffs[i] * k;
        if (term.side === "left") { row.left += n; row.leftParts.push(coeffs[i] + "×" + k); }
        else { row.right += n; row.rightParts.push(coeffs[i] + "×" + k); }
      });
    });
    const off = rows.filter(r => r.left !== r.right).map(r => r.el);
    const common = coeffs.reduce((g, c) => gcd(g, c), 0);
    let mass = null;
    if (eq.masses) {
      mass = { left: 0, right: 0, leftParts: [], rightParts: [] };
      eq.terms.forEach((t, i) => {
        const side = t.side === "left" ? "left" : "right";
        mass[side] += coeffs[i] * eq.masses[i];
        mass[side + "Parts"].push(coeffs[i] + "×" + massText(eq.masses[i]));
      });
      mass.left = Math.round(mass.left * 10) / 10;
      mass.right = Math.round(mass.right * 10) / 10;
      mass.same = Math.abs(mass.left - mass.right) < 1e-6;
    }
    return {
      mass: mass,
      rows: rows, off: off, balanced: off.length === 0, common: common,
      totalLeft: rows.reduce((s, r) => s + r.left, 0),
      totalRight: rows.reduce((s, r) => s + r.right, 0),
    };
  }

  /* =====================================================================
     hints: one next step, worked out from the numbers as they are now
     ===================================================================== */

  // The usual method: balance elements that are in only one compound on
  // each side first; fix an odd number of atoms when the element comes in
  // pairs (O2, H2, Cl2); leave elements written on their own (O2, Fe) until
  // last, as changing them upsets nothing else.
  function hintFor(eq, coeffs, config) {
    const r = countAtoms(eq, coeffs);
    if (r.balanced) {
      if (r.common > 1 && !config.allowMultiples) {
        return "It is balanced, but every number can be divided by " + r.common +
          ". Divide them all by " + r.common + " to get the lowest whole numbers.";
      }
      return "It is balanced already - press Check.";
    }
    const name = el => (ION_NAMES[el] ? ION_NAMES[el] + " (" + formulaText(el) + ")"
      : elementInfo(el).name || el);
    const f = i => formulaText(eq.terms[i].formula);
    const alone = i => Object.keys(eq.terms[i].atoms).length === 1;
    const free = i => !eq.terms[i].given;
    const fits = n => Number.isInteger(n) && n >= 1 && n <= config.max;
    const where = el => {
      const out = { left: [], right: [] };
      eq.terms.forEach((t, i) => { if (t.atoms[el]) out[t.side].push(i); });
      return out;
    };
    const row = el => r.rows.find(x => x.el === el);
    // "Start with ..." for the first step, "Next, ..." after that
    const fresh = coeffs.join() === startOf(eq).join();
    const opener = el => (fresh ? "Start with " : "Next, ") + name(el);
    const counts = el => " There " + (row(el).left === 1 ? "is " : "are ") + row(el).left +
      " on the left and " + row(el).right + " on the right.";

    // true if these changes would unbalance an element that matches now.
    // Only elements in one formula on each side count: an element spread
    // over several formulas (often O or H) may match by chance at first,
    // and is sorted out at the end anyway.
    const simple = el => {
      const w = where(el);
      return w.left.length === 1 && w.right.length === 1;
    };
    const balancedNow = r.rows.filter(x => x.left === x.right && simple(x.el)).map(x => x.el);
    function breaks(changes) {
      const next = coeffs.slice();
      changes.forEach(([i, n]) => { next[i] = n; });
      const after = countAtoms(eq, next);
      return balancedNow.some(el => after.off.includes(el));
    }

    // a change to one or both of the two formulas that makes el match
    // (without unbalancing anything that already matches)
    function suggestion(el, a, b, preferA, allowBreak) {
      const L = row(el).left, R = row(el).right;
      const ka = eq.terms[a].atoms[el], kb = eq.terms[b].atoms[el];
      const tries = [];
      const tryA = () => { if (free(a) && R % ka === 0 && fits(R / ka)) tries.push([[a, R / ka]]); };
      const tryB = () => { if (free(b) && L % kb === 0 && fits(L / kb)) tries.push([[b, L / kb]]); };
      if (preferA) { tryA(); tryB(); } else { tryB(); tryA(); }
      if (free(a) && free(b)) {
        const T = lcm(L, R);
        if (fits(T / ka) && fits(T / kb)) tries.push([[a, T / ka], [b, T / kb]]);
      }
      const good = tries.find(changes => allowBreak || !breaks(changes));
      if (!good) return null;
      return "Try " + good.map(([i, n]) => n + " in front of " + f(i)).join(" and ") + ".";
    }

    // 1. an element in only one compound on each side
    for (const el of r.off) {
      const w = where(el);
      if (w.left.length !== 1 || w.right.length !== 1) continue;
      const a = w.left[0], b = w.right[0];
      if (alone(a) || alone(b)) continue;
      const lowerIsLeft = row(el).left < row(el).right;
      const tip = suggestion(el, a, b, lowerIsLeft);
      if (tip) {
        return opener(el) + ": it is only in " + f(a) + " on the left and " +
          f(b) + " on the right." + counts(el) + " " + tip;
      }
    }

    const hasAlone = el => eq.terms.some((t, i) => t.atoms[el] && alone(i));

    // 2. in one compound on one side, several on the other (no element on
    //    its own): that one formula has to make up the other side's total
    for (const el of r.off) {
      if (hasAlone(el)) continue;
      const w = where(el);
      for (const side of ["left", "right"]) {
        const other = side === "left" ? "right" : "left";
        if (w[side].length !== 1 || w[other].length < 2) continue;
        const i = w[side][0];
        const need = row(el)[other] / eq.terms[i].atoms[el];
        if (!free(i) || !fits(need) || need === coeffs[i] || breaks([[i, need]])) continue;
        return capitalise(name(el)) + " is only in " + f(i) + " on the " + side + ", so " + f(i) +
          " has to make up all the " + name(el) + " " + things(el) + " on the " + other + "." + counts(el) +
          " Try " + need + " in front of " + f(i) + ".";
      }
    }

    // 3. one formula on each side, and one of them is the element on its own
    for (const el of r.off) {
      const w = where(el);
      if (w.left.length !== 1 || w.right.length !== 1) continue;
      const a = w.left[0], b = w.right[0];
      if (alone(a) === alone(b)) continue;          // exactly one of them on its own
      // only the element on its own is changed (changing the compound
      // would upset its other elements); if that does not work, step 4
      // doubles the rest first
      const i = alone(a) ? a : b;
      const target = row(el)[alone(a) ? "right" : "left"] / eq.terms[i].atoms[el];
      const tip = free(i) && fits(target) ? "Try " + target + " in front of " + f(i) + "." : null;
      if (tip) {
        return capitalise(name(el)) + " is on its own in " + f(alone(a) ? a : b) +
          ", so changing that number does not upset any other element." + counts(el) + " " + tip;
      }
    }

    // 4. the element on its own (O2, H2, Fe): left until last, it makes up
    //    whatever the other formulas leave over.  If that is not a whole
    //    number of molecules (e.g. 3 O atoms from O2), double the rest first.
    const others = r.off.filter(el => !hasAlone(el));
    if (!others.length) {
      for (const el of r.off) {
        const w = where(el);
        for (const side of ["left", "right"]) {
          const other = side === "left" ? "right" : "left";
          const i = w[side].find(j => alone(j) && free(j));
          if (i === undefined) continue;
          const k = eq.terms[i].atoms[el];
          const rest = w[side].filter(j => j !== i)
            .reduce((sum, j) => sum + coeffs[j] * eq.terms[j].atoms[el], 0);
          const left = row(el)[other] - rest;
          if (left <= 0) continue;
          const inFormula = k === 2 ? "comes in pairs in " + f(i) : "comes in groups of " + k + " in " + f(i);
          if (left % k === 0 && !fits(left / k)) continue;     // too big for :max:
          if (left % k === 0) {
            return "Now " + name(el) + ": it is on its own in " + f(i) +
              ", so it can be balanced last without upsetting anything else." + counts(el) +
              " Try " + left / k + " in front of " + f(i) + ".";
          }
          const factor = k / gcd(left, k);
          const rest2 = eq.terms.map((t, j) => j).filter(j => j !== i);
          if (rest2.some(j => !free(j) || !fits(coeffs[j] * factor))) continue;
          return capitalise(name(el)) + " " + inFormula + ", but the other formulas need " + left +
            " " + name(el) + " " + things(el, left) + " from it, which cannot be made from " + f(i) + ". " +
            (factor === 2 ? "Double" : "Multiply by " + factor) + " all the other numbers first (" +
            rest2.map(j => coeffs[j] * factor + " in front of " + f(j)).join(", ") +
            "), then come back to " + name(el) + ".";
        }
      }
    }

    // 5. as step 1, but allowing a change that unbalances another element
    //    (that element is then fixed in the next step)
    for (const el of r.off) {
      const w = where(el);
      if (w.left.length !== 1 || w.right.length !== 1) continue;
      const a = w.left[0], b = w.right[0];
      if (alone(a) || alone(b)) continue;
      const tip = suggestion(el, a, b, row(el).left < row(el).right, true);
      if (tip) {
        return opener(el) + ": it is only in " + f(a) + " on the left and " +
          f(b) + " on the right." + counts(el) + " " + tip + " (Something else may stop " +
          "matching - fix that next.)";
      }
    }

    // 6. a tricky one: give one number from the answer, scaled to match
    //    the numbers the student already has (so 2 x the answer stays 2 x)
    const votes = {};
    eq.terms.forEach((t, i) => {
      const m = coeffs[i] / t.answer;
      if (Number.isInteger(m)) votes[m] = (votes[m] || 0) + 1;
    });
    let scale = 1, best = 0;
    Object.keys(votes).forEach(m => {
      if (votes[m] > best || (votes[m] === best && +m < scale)) { best = votes[m]; scale = +m; }
    });
    if (eq.terms.some(t => !fits(t.answer * scale))) scale = 1;
    const pick = eq.terms.map((t, i) => i)
      .filter(i => free(i) && coeffs[i] !== eq.terms[i].answer * scale)
      .sort((x, y) => alone(x) - alone(y))[0];
    if (pick !== undefined) {
      const el = r.off[0];
      return "This one is tricky. " + capitalise(name(el)) + " does not match yet:" +
        counts(el).replace(/^ There/, " there") + " Try " + eq.terms[pick].answer * scale +
        " in front of " + f(pick) + ", then count again.";
    }

    // 5. nothing simple: say what does not match
    const el = r.off[0];
    const w = where(el);
    if (w.left.length > 1 || w.right.length > 1) {
      return capitalise(name(el)) + " is in more than one formula on one side, so add up the " +
        name(el) + " " + things(el) + " in all of them." + counts(el) +
        (r.off.length > 1 ? " It can help to balance " + listWords(r.off.slice(1).map(name)) +
          " first." : "");
    }
    return capitalise(name(el)) + " does not match yet." + counts(el);
  }

  /* =====================================================================
     drawing molecules
     ===================================================================== */

  function sizingFor(config) {
    const unit = typeof config.size === "number" ? config.size : (SIZE[config.size] || SIZE.medium);
    return { unit: unit, equal: false, minRel: 0.75, spread: !!config.symbols };
  }

  function radiusOf(el, sizing) {
    if (KIT && KIT.ELEMENTS[el]) return KIT.radiusOf(el, sizing);
    return sizing.unit;
  }

  // a formula with no drawing of its own: the atoms packed into a tidy
  // cluster, biggest groups first, hydrogen last (so it sits round the edge)
  const packCache = {};
  function packShape(formula, atoms, sizing) {
    const key = [formula, sizing.unit, sizing.spread].join("@");
    if (packCache[key]) return packCache[key];
    const order = Object.keys(atoms).sort((a, b) =>
      (a === "H") - (b === "H") || atoms[a] - atoms[b]);
    const list = [];
    order.forEach(el => { for (let n = 0; n < atoms[el]; n++) list.push(el); });
    const bond = sizing.spread ? 0.9 : 0.8;
    const placed = [];
    list.forEach(el => {
      const r = radiusOf(el, sizing);
      if (!placed.length) { placed.push({ el: el, x: 0, y: 0, r: r }); return; }
      const cx = placed.reduce((s, p) => s + p.x, 0) / placed.length;
      const cy = placed.reduce((s, p) => s + p.y, 0) / placed.length;
      let best = null;
      placed.forEach(p => {
        for (let a = 0; a < 360; a += 15) {
          const d = (p.r + r) * bond;
          const x = p.x + d * Math.cos(a * Math.PI / 180);
          const y = p.y + d * Math.sin(a * Math.PI / 180);
          const clear = placed.every(q => q === p ||
            Math.hypot(x - q.x, y - q.y) >= (q.r + r) * (bond + 0.02));
          if (!clear) continue;
          const score = Math.hypot(x - cx, (y - cy) * 1.15);
          if (!best || score < best.score - 1e-6) best = { x: x, y: y, score: score };
        }
      });
      if (!best) best = { x: placed.length * r * 2, y: 0 };
      placed.push({ el: el, x: best.x, y: best.y, r: r });
    });
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    placed.forEach(a => {
      x0 = Math.min(x0, a.x - a.r); x1 = Math.max(x1, a.x + a.r);
      y0 = Math.min(y0, a.y - a.r); y1 = Math.max(y1, a.y + a.r);
    });
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    placed.forEach(a => { a.x -= mx; a.y -= my; });
    const shape = { formula: formula, atoms: placed, w: x1 - x0, h: y1 - y0 };
    packCache[key] = shape;
    return shape;
  }

  function shapeFor(term, sizing) {
    if (KIT && KIT.SPECIES[term.formula]) return KIT.shapeOf(term.formula, sizing);
    return packShape(term.formula, term.atoms, sizing);
  }

  function drawAtom(g, atom, config) {
    if (!AC || !KIT) return;              // no atomcore: the icons stay empty
    const info = elementInfo(atom.el);
    AC.paintAtom(g, atom, {
      prefix: "beq", fill: info.fill, rawFill: info.fill, grey: false,
      symbols: config.symbols, particle: !!info.particle, isDark: KIT.isDarkFill,
    });
  }

  // n copies of one molecule in a grid, all at the same scale
  function moleculeSvg(term, n, config) {
    const sizing = sizingFor(config);
    const shape = shapeFor(term, sizing);
    const gap = Math.max(4, sizing.unit * 0.7);
    const many = n > MAX_DRAWN;
    const show = many ? 1 : n;
    const cols = show <= 3 ? show : Math.ceil(Math.sqrt(show));
    const rows = Math.ceil(show / cols);
    const cellW = shape.w + gap, cellH = shape.h + gap;
    const extra = many ? sizing.unit * 4.5 : 0;
    const w = cols * cellW + extra, h = rows * cellH;
    const svg = svgEl("svg", {
      "class": "beq-mol-svg", viewBox: "0 0 " + w.toFixed(1) + " " + h.toFixed(1),
      width: w.toFixed(1), height: h.toFixed(1), role: "img",
      "aria-label": n + " " + formulaText(term.formula) + (n === 1 ? " particle" : " particles"),
    });
    for (let k = 0; k < show; k++) {
      const cx = (k % cols) * cellW + cellW / 2;
      const cy = Math.floor(k / cols) * cellH + cellH / 2;
      const g = svgEl("g", { "class": "beq-mol" }, svg);
      svgEl("rect", { "class": "beq-mol-bg", x: (cx - cellW / 2 + 1).toFixed(1),
        y: (cy - cellH / 2 + 1).toFixed(1), width: (cellW - 2).toFixed(1),
        height: (cellH - 2).toFixed(1), rx: 5 }, g);
      shape.atoms.forEach(a => drawAtom(g, { el: a.el, r: a.r, x: cx + a.x, y: cy + a.y }, config));
    }
    if (many) {
      const t = svgEl("text", { "class": "beq-times", x: (cellW + extra / 2).toFixed(1),
        y: (h / 2).toFixed(1), "font-size": (sizing.unit * 1.8).toFixed(1) }, svg);
      t.textContent = "× " + n;
    }
    return svg;
  }

  function atomIcon(el, config, r) {
    const svg = svgEl("svg", { "class": "beq-atom-icon", viewBox: "0 0 24 24", "aria-hidden": "true" });
    drawAtom(svg, { el: el, x: 12, y: 12, r: r || 10 }, { symbols: config.symbols && !r });
    return svg;
  }

  /* =====================================================================
     pictures (PNG) and printing
     ===================================================================== */

  const SVG_STYLE = ".beq-atom{stroke:#1f2937;stroke-width:0.8}" +
    ".beq-shine{fill:#fff;opacity:.35}" +
    ".beq-symbol{font-family:Arial,Helvetica,sans-serif;font-weight:700;fill:#111827;" +
    "text-anchor:middle;dominant-baseline:central}" +
    ".beq-symbol-light{fill:#fff}" +
    ".beq-symbol-boxed{paint-order:stroke;stroke:#fff;stroke-width:2.4px}" +
    ".beq-mol-bg{fill:#f8fafc;stroke:#e2e8f0;stroke-width:1}" +
    ".beq-times{font-family:Arial,Helvetica,sans-serif;font-weight:700;fill:#334155;" +
    "text-anchor:middle;dominant-baseline:central}";

  function svgImage(svg) {
    const copy = svg.cloneNode(true);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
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

  function downloadCanvas(canvas, title) {
    const name = (title || "balancing equations").toLowerCase()
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "balancing_equations";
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
  // onEnd (if given) runs once printing has finished.
  function printBlock(root, onEnd) {
    if (!document.body.classList.contains("beq-printing")) {
      const marker = document.createComment("balanceeq");
      root.parentNode.insertBefore(marker, root);
      const host = htmlEl("div", "beq-print-host");
      document.body.appendChild(host);
      host.appendChild(root);
      document.body.classList.add("beq-printing");
      const end = () => {
        marker.parentNode.insertBefore(root, marker);
        marker.remove();
        host.remove();
        document.body.classList.remove("beq-printing");
        window.removeEventListener("afterprint", end);
        if (onEnd) onEnd();
      };
      window.addEventListener("afterprint", end);
      root._beqEndPrint = end;            // used by tests
    }
    window.print();
  }

  /* =====================================================================
     one block
     ===================================================================== */

  function initBlock(root, config) {
    const blockId = "beq" + (++blockCounter);
    root.style.setProperty("--beq-columns", config.columns || 1);
    if (!AC && config.diagrams !== "none") {
      console.warn("balanceeq: atomcore.js is not loaded, so there are no molecule diagrams.");
      config.diagrams = "none";
    }

    const state = {
      seed: config.seed >>> 0,
      equations: [],
      cards: [],
      showDiagrams: config.diagrams === "show",
      answered: false,
    };

    if (config.title) root.appendChild(htmlEl("div", "beq-title", config.title));
    const instructions = htmlEl("div", "beq-instructions beq-noprint",
      "Use − and + to change the number in front of each formula until there are " +
      "the same number of atoms of each element on both sides. (Or click a number " +
      "and type, or use the arrow keys.)");
    root.appendChild(instructions);
    const keyRow = htmlEl("div", "beq-key");
    root.appendChild(keyRow);
    const list = htmlEl("div", "beq-list");
    root.appendChild(list);

    // ---- controls ----
    const controls = htmlEl("div", "beq-controls beq-noprint");
    const btnCheck = button("Check", "beq-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Reset");
    const btnDiagrams = button("Show molecules");
    const btnNew = button("New set");
    const btnPrint = button("Print ▾", "beq-print-btn");
    btnPrint.setAttribute("aria-haspopup", "true");
    btnPrint.setAttribute("aria-expanded", "false");
    const printWrap = htmlEl("span", "beq-print-wrap");
    const printMenu = htmlEl("div", "beq-print-menu");
    printMenu.hidden = true;
    const PRINT_CHOICES = [
      ["blank", "Worksheet (blank)", "The starting numbers, with empty boxes to fill in"],
      ["current", "Current work", "The numbers as they are now"],
      ["answers", "Answer key", "The balanced equations"],
    ].filter(choice => !(choice[0] === "answers" && config.noSolution));
    PRINT_CHOICES.forEach(([mode, label, about]) => {
      const item = button(label, "beq-print-choice");
      item.title = about;
      item.dataset.mode = mode;
      item.addEventListener("click", () => { closePrintMenu(); printAs(mode); });
      printMenu.appendChild(item);
    });
    printWrap.append(btnPrint, printMenu);
    const btnPng = button("Save PNG");
    controls.appendChild(btnCheck);
    if (!config.noSolution) controls.appendChild(btnAnswer);
    controls.appendChild(btnReset);
    if (config.diagrams === "button") controls.appendChild(btnDiagrams);
    if (config.dynamic) controls.appendChild(btnNew);
    controls.appendChild(printWrap);
    if (!config.noPng) controls.appendChild(btnPng);
    root.appendChild(controls);
    const feedback = htmlEl("div", "beq-feedback beq-noprint");
    feedback.setAttribute("aria-live", "polite");
    root.appendChild(feedback);

    function setFeedback(text, kind) {
      feedback.textContent = text;
      feedback.className = "beq-feedback beq-noprint" + (kind ? " beq-feedback-" + kind : "");
    }

    function chooseEquations() {
      if (config.equations) return config.equations;
      const rnd = seededRandom(state.seed);
      const bank = config.bank || [];
      return rnd.shuffle(bank).slice(0, Math.min(config.count || 3, bank.length));
    }

    // ---- the key (colours of the atoms in the diagrams) ----
    function drawKey() {
      keyRow.textContent = "";
      if (!state.showDiagrams || config.key === "none") return;
      const seen = [];
      state.equations.forEach(eq => eq.elements.forEach(el => { if (!seen.includes(el)) seen.push(el); }));
      keyRow.appendChild(htmlEl("span", "beq-key-title", "Key:"));
      seen.forEach(el => {
        const item = htmlEl("span", "beq-key-item");
        item.appendChild(atomIcon(el, config));
        const name = elementInfo(el).name;
        item.appendChild(htmlEl("span", "", "= " + (config.key === "symbols" || !name ? el
          : capitalise(name) + " atom")));
        keyRow.appendChild(item);
      });
    }

    // ---- one equation ----
    function buildCard(eq, index) {
      const card = htmlEl("div", "beq-eq beq-untouched");
      const coeffs = startOf(eq);
      const c = { eq: eq, card: card, coeffs: coeffs, touched: false, checked: false,
        terms: [], countRows: {}, index: index,
        groupView: !!(config.ions && eq.groups),
        stage: config.counts === "input" ? "count" : "balance" };
      c.view = viewOf(eq, c.groupView);

      const head = htmlEl("div", "beq-head");
      if (!config.noLabels) head.appendChild(htmlEl("span", "beq-letter", LETTERS[index] || ""));
      if (eq.name) head.appendChild(htmlEl("span", "beq-name", eq.name));
      card.appendChild(head);
      if (config.word && eq.word) card.appendChild(htmlEl("div", "beq-word", wordEquation(eq.word)));

      // the equation: steppers, formulas and diagrams
      const row = htmlEl("div", "beq-row");
      // each "+" or arrow is kept with the formula after it, so a long
      // equation never wraps with a "+" left at the end of a line
      eq.terms.forEach((term, i) => {
        const unit = htmlEl("div", "beq-unit");
        if (i > 0) {
          const op = htmlEl("div", "beq-op");
          const arrow = term.side === "right" && eq.terms[i - 1].side === "left";
          op.appendChild(htmlEl("div", "beq-op-sign" + (arrow ? " beq-arrow" : ""), arrow ? "→" : "+"));
          unit.appendChild(op);
        }
        unit.appendChild(buildTerm(c, term, i));
        row.appendChild(unit);
      });
      card.appendChild(row);

      // the atom count table (built by buildTable, and built again when
      // the view changes between atoms and ion groups)
      if (config.counts !== "none") {
        const wrap = htmlEl("div", "beq-counts-wrap");
        if (config.counts === "check") wrap.classList.add("beq-hidden");
        c.countsWrap = wrap;
        if (config.ions && eq.groups) {
          const ions = eq.groups.order.filter(k => ION_NAMES[k]).map(formulaText);
          const toggle = htmlEl("div", "beq-view-toggle beq-noprint");
          toggle.setAttribute("role", "group");
          toggle.setAttribute("aria-label", "What to count");
          toggle.appendChild(htmlEl("span", "beq-view-label", "Count:"));
          const btnAtoms = button("Atoms", "beq-view-btn");
          const btnGroups = button("Groups (" + ions.join(", ") + ")", "beq-view-btn");
          const show = grouped => {
            c.groupView = grouped;
            c.view = viewOf(eq, grouped);
            btnAtoms.setAttribute("aria-pressed", grouped ? "false" : "true");
            btnGroups.setAttribute("aria-pressed", grouped ? "true" : "false");
            if (c.table) { buildTable(c); update(c, false); }
            if (c.hint) c.hint.textContent = "";
          };
          btnAtoms.addEventListener("click", () => show(false));
          btnGroups.addEventListener("click", () => show(true));
          toggle.append(btnAtoms, btnGroups);
          wrap.appendChild(toggle);
          show(c.groupView);
        }
        card.appendChild(wrap);
        buildTable(c);
      }

      c.status = htmlEl("div", "beq-status beq-noprint");
      c.status.setAttribute("aria-live", "polite");
      card.appendChild(c.status);
      const tools = htmlEl("div", "beq-tools beq-noprint");
      if (config.counts === "input") {
        c.btnCounts = button("Check counts", "beq-counts-btn");
        c.btnCounts.addEventListener("click", () => checkCounts(c));
        tools.appendChild(c.btnCounts);
      }
      if (tools.firstChild) card.appendChild(tools);
      if (config.hints) {
        const btnHint = button("Hint", "beq-hint-btn");
        btnHint.setAttribute("aria-label", "Hint" + (eq.name ? " for " + eq.name : ""));
        btnHint.addEventListener("click", () => {
          c.hint.textContent = "";
          c.hint.appendChild(htmlEl("span", "beq-hint-label", "Hint: "));
          c.hint.appendChild(document.createTextNode(giveHint(c)));
        });
        tools.appendChild(btnHint);
        if (!tools.parentNode) card.appendChild(tools);
        c.hint = htmlEl("div", "beq-hint beq-noprint");
        c.hint.setAttribute("aria-live", "polite");
        card.appendChild(c.hint);
      }
      c.mark = htmlEl("div", "beq-mark");
      card.appendChild(c.mark);
      c.answerLine = htmlEl("div", "beq-answer");
      card.appendChild(c.answerLine);
      c.printLine = htmlEl("div", "beq-print-line", "Balanced equation:");
      card.appendChild(c.printLine);
      if (config.ratio) buildRatio(c);
      if (c.stage === "count") setLocked(c, true);
      return c;
    }

    function buildTerm(c, term, i) {
      const col = htmlEl("div", "beq-term");
      const stepper = htmlEl("div", "beq-stepper");
      const label = "Number of " + formulaText(term.formula);
      const minus = button("−", "beq-step beq-noprint");
      minus.setAttribute("aria-label", "Fewer " + formulaText(term.formula));
      const plus = button("+", "beq-step beq-noprint");
      plus.setAttribute("aria-label", "More " + formulaText(term.formula));
      const num = htmlEl("span", "beq-coef");
      num.setAttribute("role", "spinbutton");
      num.setAttribute("aria-label", label);
      num.setAttribute("aria-valuemin", "1");
      num.setAttribute("aria-valuemax", String(config.max));
      if (term.given) {
        num.classList.add("beq-given");
        num.title = "This number is given";
        num.setAttribute("aria-readonly", "true");
        minus.disabled = plus.disabled = true;
        minus.classList.add("beq-step-hidden");
        plus.classList.add("beq-step-hidden");
      } else {
        num.tabIndex = 0;
        if (c.eq.start) num.classList.add("beq-start");
      }
      // the number sits straight in front of the formula (like "2 H₂O"),
      // with + above it and − below it
      stepper.append(plus, num, minus);
      const main = htmlEl("div", "beq-term-main");
      const formula = htmlEl("div", "beq-formula");
      formula.appendChild(formulaNode(term.formula, term.state));
      main.append(stepper, formula);
      col.appendChild(main);
      const diagram = htmlEl("div", "beq-diagram");
      col.appendChild(diagram);

      const t = { term: term, num: num, minus: minus, plus: plus, diagram: diagram, col: col };
      c.terms.push(t);

      if (!term.given) {
        minus.addEventListener("click", () => setCoeff(c, i, c.coeffs[i] - 1));
        plus.addEventListener("click", () => setCoeff(c, i, c.coeffs[i] + 1));
        let typed = "", typedAt = 0;
        num.addEventListener("keydown", event => {
          const key = event.key;
          if (key === "ArrowUp" || key === "ArrowRight" || key === "+") setCoeff(c, i, c.coeffs[i] + 1);
          else if (key === "ArrowDown" || key === "ArrowLeft" || key === "-") setCoeff(c, i, c.coeffs[i] - 1);
          else if (key === "Home") setCoeff(c, i, 1);
          else if (key === "End") setCoeff(c, i, config.max);
          else if (/^\d$/.test(key)) {
            const now = Date.now();
            typed = (now - typedAt < 900 ? typed : "") + key;
            typedAt = now;
            let value = parseInt(typed, 10);
            if (value > config.max) { typed = key; value = parseInt(key, 10); }
            if (value >= 1) setCoeff(c, i, value);
          } else return;
          event.preventDefault();
        });
      }
      return col;
    }

    function setCoeff(c, i, value) {
      if (c.stage === "count") return;               // count the atoms first
      value = Math.max(1, Math.min(config.max, value));
      if (value === c.coeffs[i]) return;
      c.coeffs[i] = value;
      c.touched = true;
      c.card.classList.remove("beq-untouched");
      const t = c.terms[i];
      t.num.classList.remove("beq-bump");
      void t.num.offsetWidth;                 // restart the animation
      t.num.classList.add("beq-bump");
      clearMark(c);
      if (state.answered) {
        state.answered = false;
      }
      setFeedback("");
      update(c, true);
    }

    // a hint for one card; if the numbers are back to ones a hint was
    // already given for, the student is going round in circles
    function giveHint(c) {
      if (c.stage === "count") {
        return "For each formula, multiply the number in front by the small number after " +
          "the symbol (no small number means 1). A small number after a bracket multiplies " +
          "everything inside it: Ca(OH)₂ has 2 O and 2 H. Add up all the formulas on one side.";
      }
      const key = c.coeffs.join(",");
      c.hintSeen = c.hintSeen || [];
      const result = countAtoms(c.eq, c.coeffs);
      if (!result.balanced && c.hintSeen.includes(key)) {
        c.hintSeen = [];
        return "These numbers have been tried before, so it is going round in circles. " +
          "Press Reset to go back to the start, then balance one element at a time " +
          "(press Hint after each change).";
      }
      c.hintSeen.push(key);
      return hintFor(c.view, c.coeffs, config);
    }

    // the count table for the current view; in the counting stage
    // (:counts: input) the number cells are boxes to type into
    function buildTable(c) {
      const view = c.view;
      const counting = c.stage === "count";
      if (c.table) c.table.remove();
      c.countRows = {};
      c.totalRow = null;
      c.massRow = null;
      c.inputs = [];
      const table = htmlEl("table", "beq-counts" + (counting ? " beq-counting" : ""));
      const thead = htmlEl("thead");
      const hr = htmlEl("tr");
      [view === c.eq ? "Element" : "Element or group", "Reactants", "Products", ""].forEach((t, k) => {
        const th = htmlEl("th", k === 3 ? "beq-c-mark" : "", t);
        th.scope = "col";
        hr.appendChild(th);
      });
      thead.appendChild(hr);
      table.appendChild(thead);
      const tbody = htmlEl("tbody");
      view.elements.forEach(key => {
        const tr = htmlEl("tr");
        const th = htmlEl("th", "beq-c-el");
        th.scope = "row";
        if (ION_NAMES[key]) {
          const badge = htmlEl("span", "beq-ion-badge");
          badge.appendChild(formulaNode(key));
          th.appendChild(badge);
          th.appendChild(htmlEl("span", "beq-c-name", ION_NAMES[key]));
        } else {
          th.appendChild(atomIcon(key, config, 7));
          th.appendChild(htmlEl("span", "beq-c-sym", key));
          const name = elementInfo(key).name;
          if (name) th.appendChild(htmlEl("span", "beq-c-name", name));
        }
        tr.appendChild(th);
        const left = htmlEl("td", "beq-c-num");
        const right = htmlEl("td", "beq-c-num");
        const mark = htmlEl("td", "beq-c-mark");
        if (counting) {
          [["left", left, "reactant"], ["right", right, "product"]].forEach(([side, cell, word]) => {
            const input = document.createElement("input");
            input.type = "text";
            input.inputMode = "numeric";
            input.autocomplete = "off";
            input.maxLength = 3;
            input.className = "beq-count-input";
            input.setAttribute("aria-label", label(key) + " " + things(key) + " on the " + word + " side");
            input.addEventListener("keydown", event => {
              if (event.key === "Enter") { event.preventDefault(); checkCounts(c); }
            });
            input.addEventListener("input", () => input.classList.remove("beq-input-right", "beq-input-wrong"));
            cell.appendChild(input);
            c.inputs.push({ key: key, side: side, input: input });
          });
        }
        tr.append(left, right, mark);
        tbody.appendChild(tr);
        c.countRows[key] = { tr: tr, left: left, right: right, mark: mark };
      });
      if (!counting && view === c.eq) {
        const total = htmlEl("tr", "beq-c-total");
        const tth = htmlEl("th", "beq-c-el", "Total atoms");
        tth.scope = "row";
        const tl = htmlEl("td", "beq-c-num"), tr2 = htmlEl("td", "beq-c-num"), tm = htmlEl("td", "beq-c-mark");
        total.append(tth, tl, tr2, tm);
        tbody.appendChild(total);
        c.totalRow = { left: tl, right: tr2 };
      }
      if (!counting && config.mass && c.eq.masses) {
        const mrow = htmlEl("tr", "beq-c-mass");
        const mth = htmlEl("th", "beq-c-el", "Relative mass");
        mth.scope = "row";
        mth.title = "Number × relative formula mass of each formula";
        const ml = htmlEl("td", "beq-c-num"), mr = htmlEl("td", "beq-c-num"), mm = htmlEl("td", "beq-c-mark");
        mrow.append(mth, ml, mr, mm);
        tbody.appendChild(mrow);
        c.massRow = { tr: mrow, left: ml, right: mr, mark: mm };
      }
      table.appendChild(tbody);
      c.countsWrap.appendChild(table);
      c.table = table;
    }

    // the steppers are locked while the atoms are being counted
    function setLocked(c, locked) {
      c.card.classList.toggle("beq-locked", locked);
      c.terms.forEach(t => {
        if (t.term.given) return;
        t.num.tabIndex = locked ? -1 : 0;
        t.num.setAttribute("aria-disabled", locked ? "true" : "false");
      });
      if (c.btnCounts) c.btnCounts.hidden = !locked;
      update(c, false);
    }

    // :counts: input - mark the typed counts; all right unlocks the steppers
    function checkCounts(c) {
      if (c.stage !== "count") return true;
      const result = countAtoms(c.view, c.coeffs);
      let wrong = 0, empty = 0;
      c.inputs.forEach(({ key, side, input }) => {
        const want = result.rows.find(r => r.el === key)[side];
        const text = input.value.trim();
        if (!text) empty++;
        const ok = text === String(want);
        input.classList.toggle("beq-input-right", ok);
        input.classList.toggle("beq-input-wrong", !ok);
        if (!ok) wrong++;
      });
      if (wrong) {
        c.mark.className = "beq-mark beq-mark-bad";
        c.mark.textContent = "✗ " + wrong + " of the " + c.inputs.length + " counts " +
          (wrong === 1 ? "is" : "are") + " not right yet" + (empty ? " (or still empty)" : "") +
          ". For each formula, multiply the number in front by the small number.";
        return false;
      }
      c.stage = "balance";
      buildTable(c);
      setLocked(c, false);
      c.mark.className = "beq-mark beq-mark-good";
      c.mark.textContent = "✓ All the counts are right. Now balance the equation.";
      return true;
    }

    // :ratio: - one question about the amounts, once the equation is balanced
    function buildRatio(c) {
      const eq = c.eq;
      const rnd = seededRandom((state.seed + c.index * 7919 +
        hashText(eq.terms.map(t => t.formula).join("+"))) >>> 0);
      const left = eq.terms.map((t, i) => i).filter(i => eq.terms[i].side === "left");
      const right = eq.terms.map((t, i) => i).filter(i => eq.terms[i].side === "right");
      const a = left[Math.floor(rnd() * left.length)];
      const b = right[Math.floor(rnd() * right.length)];
      const k = 2 + Math.floor(rnd() * 4);
      const A = eq.terms[a], B = eq.terms[b];
      const q = { a: a, b: b, given: A.answer * k, answer: B.answer * k };
      const others = left.filter(i => i !== a).map(i => formulaText(eq.terms[i].formula));
      const text = "If " + q.given + " " + particleWord(A) + " of " + formulaText(A.formula) +
        " react" + (others.length ? " with plenty of " + listWords(others) : "") +
        ", how many " + particleWord(B) + " of " + formulaText(B.formula) + " are made?";
      const box = htmlEl("div", "beq-ratio");
      box.hidden = true;
      const ask = htmlEl("div", "beq-ratio-q");
      ask.appendChild(htmlEl("span", "beq-ratio-label", "Then: "));
      ask.appendChild(document.createTextNode(text));
      box.appendChild(ask);
      const row = htmlEl("div", "beq-ratio-row");
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.maxLength = 4;
      input.className = "beq-ratio-input";
      input.setAttribute("aria-label", "Answer: how many " + particleWord(B) + " of " +
        formulaText(B.formula));
      const btn = button("Check", "beq-ratio-btn beq-noprint");
      const fb = htmlEl("span", "beq-ratio-fb beq-noprint");
      fb.setAttribute("aria-live", "polite");
      row.append(input, btn, fb);
      box.appendChild(row);
      c.card.appendChild(box);
      const fA = formulaText(A.formula), fB = formulaText(B.formula);
      const makes = A.answer === 1 ? " makes " : " make ";
      const sum = q.given + (A.answer === 1 ? "" : " ÷ " + A.answer) +
        (B.answer === 1 ? "" : " × " + B.answer);
      q.working = A.answer + " " + fA + makes + B.answer + " " + fB + ", so " + q.given + " " +
        fA + " make " + (sum === String(q.given) ? "" : sum + " = ") + q.answer + " " + fB + ".";
      const mark = () => {
        const raw = input.value.trim();
        const ok = /^\d+$/.test(raw) && Number(raw) === q.answer;
        fb.className = "beq-ratio-fb beq-noprint " + (ok ? "beq-ratio-good" : "beq-ratio-bad");
        fb.textContent = ok ? "✓ Right: " + q.working
          : "✗ Not quite. In the balanced equation " + A.answer + " " + fA + makes + B.answer +
            " " + fB + ". How many times bigger than " + A.answer + " is " + q.given + "?";
      };
      btn.addEventListener("click", mark);
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") { event.preventDefault(); mark(); }
      });
      c.ratio = { box: box, input: input, fb: fb, q: q, mark: mark };
    }

    function openRatio(c, withAnswer) {
      if (!c.ratio) return;
      c.ratio.box.hidden = false;
      if (withAnswer) {
        c.ratio.input.value = c.ratio.q.answer;
        c.ratio.fb.className = "beq-ratio-fb beq-noprint beq-ratio-good";
        c.ratio.fb.textContent = c.ratio.q.working;
      }
    }

    function closeRatio(c) {
      if (!c.ratio) return;
      c.ratio.box.hidden = true;
      c.ratio.input.value = "";
      c.ratio.fb.textContent = "";
    }

    function clearMark(c) {
      c.checked = false;
      c.card.classList.remove("beq-right", "beq-wrong", "beq-answered");
      c.mark.textContent = "";
      c.mark.className = "beq-mark";
      c.answerLine.textContent = "";
      if (c.hint) c.hint.textContent = "";
      closeRatio(c);
    }

    // shows the coefficients, the diagrams and the atom counts
    function update(c, flash) {
      const result = countAtoms(c.view, c.coeffs);
      const counting = c.stage === "count";
      c.terms.forEach((t, i) => {
        t.num.textContent = c.coeffs[i];
        t.num.setAttribute("aria-valuenow", String(c.coeffs[i]));
        if (!t.term.given) {
          t.minus.disabled = counting || c.coeffs[i] <= 1;
          t.plus.disabled = counting || c.coeffs[i] >= config.max;
        }
        t.diagram.textContent = "";
        if (state.showDiagrams) t.diagram.appendChild(moleculeSvg(t.term, c.coeffs[i], config));
      });
      if (c.countsWrap && !counting) {
        result.rows.forEach(row => {
          const cells = c.countRows[row.el];
          setCount(cells.left, row.left, row.leftParts, flash);
          setCount(cells.right, row.right, row.rightParts, flash);
          const same = row.left === row.right;
          cells.tr.classList.toggle("beq-same", same);
          cells.tr.classList.toggle("beq-diff", !same);
          cells.mark.textContent = same ? "✓" : "✗";
          cells.mark.setAttribute("aria-label", same ? "the same" : "not the same");
        });
        if (c.totalRow) {
          setCount(c.totalRow.left, result.totalLeft, [], flash);
          setCount(c.totalRow.right, result.totalRight, [], flash);
        }
        if (c.massRow && result.mass) {
          const m = result.mass;
          setCount(c.massRow.left, massText(m.left), m.leftParts, flash);
          setCount(c.massRow.right, massText(m.right), m.rightParts, flash);
          c.massRow.tr.classList.toggle("beq-same", m.same);
          c.massRow.tr.classList.toggle("beq-diff", !m.same);
          c.massRow.mark.textContent = m.same ? "✓" : "✗";
        }
      }
      const showStatus = config.counts === "live" || config.counts === "input" ||
        (config.counts === "check" && !c.countsWrap.classList.contains("beq-hidden"));
      if (counting) {
        c.status.textContent = "First count the " + (c.view === c.eq ? "atoms" : "atoms and groups") +
          " on each side, then press Check counts.";
        c.status.className = "beq-status beq-noprint beq-status-info";
      } else if (showStatus) {
        if (result.balanced && result.common > 1 && !config.allowMultiples) {
          c.status.textContent = "Balanced - but can the numbers be smaller?";
          c.status.className = "beq-status beq-noprint beq-status-almost";
        } else if (result.balanced) {
          c.status.textContent = "Balanced ✓";
          c.status.className = "beq-status beq-noprint beq-status-good";
        } else {
          c.status.textContent = "Not balanced yet: " + listWords(result.off.map(label)) +
            (result.off.length === 1 ? " does" : " do") + " not match.";
          c.status.className = "beq-status beq-noprint beq-status-bad";
        }
      } else {
        c.status.textContent = "";
        c.status.className = "beq-status beq-noprint";
      }
      return result;
    }

    function setCount(cell, value, parts, flash) {
      const old = cell.dataset.value;
      cell.textContent = "";
      cell.appendChild(htmlEl("span", "beq-c-value", String(value)));
      if (parts.length) cell.appendChild(htmlEl("span", "beq-c-parts", parts.join(" + ")));
      cell.dataset.value = value;
      if (flash && old !== undefined && old !== String(value)) {
        cell.classList.remove("beq-flash");
        void cell.offsetWidth;
        cell.classList.add("beq-flash");
      }
    }

    // coeffs: the numbers to show (the student's own when they are a
    // balanced multiple accepted by :allow-multiples:), else the answer
    function showAnswerLine(c, extra, coeffs) {
      coeffs = coeffs || answerOf(c.eq);
      c.answerLine.textContent = "";
      c.answerLine.appendChild(htmlEl("span", "beq-answer-label", "Balanced equation: "));
      c.answerLine.appendChild(htmlEl("span", "beq-answer-eq", equationText(c.eq, coeffs, false)));
      if (extra) c.answerLine.appendChild(htmlEl("div", "beq-answer-note", extra));
      if (config.mass && c.eq.masses && !c.massRow) {
        const m = countAtoms(c.eq, coeffs).mass;
        c.answerLine.appendChild(htmlEl("div", "beq-answer-note", "Relative mass: " +
          m.leftParts.join(" + ") + " = " + massText(m.left) + " on the left, and " +
          m.rightParts.join(" + ") + " = " + massText(m.right) + " on the right."));
      }
      if (c.eq.note) c.answerLine.appendChild(htmlEl("div", "beq-answer-note", c.eq.note));
    }

    function answerOf(eq) {
      return eq.terms.map(t => t.answer);
    }

    function revealCounts(c) {
      if (c.countsWrap) c.countsWrap.classList.remove("beq-hidden");
    }

    // ---- buttons ----
    function check() {
      let right = 0;
      state.cards.forEach(c => {
        if (config.counts === "check") revealCounts(c);
        c.card.classList.remove("beq-right", "beq-wrong", "beq-answered");
        // still counting: Check only marks the counts (checkCounts says
        // what is wrong, or unlocks the steppers); the card is not balanced yet
        if (c.stage === "count") {
          if (!checkCounts(c)) c.card.classList.add("beq-wrong");
          return;
        }
        const result = update(c, false);
        const atoms = countAtoms(c.eq, c.coeffs);
        c.checked = true;
        c.mark.className = "beq-mark";
        const multiple = result.balanced && result.common > 1;
        if (result.balanced && (!multiple || config.allowMultiples)) {
          right++;
          c.card.classList.add("beq-right");
          c.mark.textContent = "✓ Balanced: " + atoms.totalLeft + " atoms on each side.";
          showAnswerLine(c, "", c.coeffs.slice());
          openRatio(c, false);
        } else {
          c.card.classList.add("beq-wrong");
          c.answerLine.textContent = "";
          if (multiple) {
            c.mark.textContent = "✗ It is balanced, but every number can be divided by " + result.common +
              ". Use the lowest whole numbers.";
          } else if (config.counts === "none") {
            c.mark.textContent = "✗ Not balanced yet. Count the atoms of each element on both sides.";
          } else {
            c.mark.textContent = "✗ Not balanced yet: " + listWords(result.off.map(label)) +
              (result.off.length === 1 ? " does" : " do") + " not match.";
          }
        }
      });
      const total = state.cards.length;
      if (right === total) {
        setFeedback(total === 1 ? "Well done - the equation is balanced!"
          : "Well done - all " + total + " equations are balanced!", "good");
        root.dispatchEvent(new CustomEvent("activitygroup:complete",
          { bubbles: true, detail: { how: "check", activity: "balanceeq" } }));
      } else {
        setFeedback(right + " out of " + total + " equations balanced. " +
          "Change only the big numbers in front - never the small numbers in a formula.", "bad");
      }
    }

    function showAnswer() {
      state.answered = true;
      state.cards.forEach(c => {
        c.eq.terms.forEach((t, i) => { c.coeffs[i] = t.answer; });
        c.touched = true;
        c.card.classList.remove("beq-untouched", "beq-right", "beq-wrong");
        c.card.classList.add("beq-answered");
        revealCounts(c);
        if (c.stage === "count") {
          c.stage = "balance";
          buildTable(c);
          setLocked(c, false);
        }
        update(c, false);
        c.mark.className = "beq-mark";
        c.mark.textContent = countAtoms(c.eq, c.coeffs).totalLeft + " atoms on each side.";
        showAnswerLine(c, "");
        openRatio(c, true);
      });
      setFeedback("These are the balanced equations, with the lowest whole numbers. " +
        "A 1 is not written in a balanced equation.", "info");
      root.dispatchEvent(new CustomEvent("activitygroup:complete",
        { bubbles: true, detail: { how: "answer", activity: "balanceeq" } }));
    }

    function reset() {
      state.answered = false;
      state.cards.forEach(c => {
        startOf(c.eq).forEach((n, i) => { c.coeffs[i] = n; });
        c.hintSeen = [];
        c.touched = false;
        c.card.classList.add("beq-untouched");
        clearMark(c);
        if (config.counts === "check" && c.countsWrap) c.countsWrap.classList.add("beq-hidden");
        if (config.counts === "input" && c.stage !== "count") {
          c.stage = "count";
          buildTable(c);
          setLocked(c, true);
        }
        update(c, false);
      });
      setFeedback("");
    }

    function render() {
      state.equations = chooseEquations();
      list.textContent = "";
      state.cards = state.equations.map((eq, k) => buildCard(eq, k));
      state.cards.forEach(c => { list.appendChild(c.card); update(c, false); });
      drawKey();
      setFeedback("");
    }

    function setDiagrams(on) {
      state.showDiagrams = on;
      btnDiagrams.textContent = on ? "Hide molecules" : "Show molecules";
      btnDiagrams.setAttribute("aria-pressed", on ? "true" : "false");
      state.cards.forEach(c => update(c, false));
      drawKey();
    }

    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", reset);
    btnDiagrams.addEventListener("click", () => setDiagrams(!state.showDiagrams));
    btnNew.addEventListener("click", () => {
      state.seed = (Math.random() * 4294967296) >>> 0;
      state.answered = false;
      render();
    });
    function closePrintMenu() {
      printMenu.hidden = true;
      btnPrint.setAttribute("aria-expanded", "false");
    }
    btnPrint.addEventListener("click", () => {
      printMenu.hidden = !printMenu.hidden;
      btnPrint.setAttribute("aria-expanded", printMenu.hidden ? "false" : "true");
      if (!printMenu.hidden) printMenu.querySelector("button").focus();
    });
    document.addEventListener("click", event => {
      if (!printWrap.contains(event.target)) closePrintMenu();
    });
    printWrap.addEventListener("keydown", event => {
      if (event.key === "Escape" && !printMenu.hidden) { closePrintMenu(); btnPrint.focus(); }
    });

    // ---- printing: a blank worksheet, the work as it is, or the answers ----
    // The cards are changed for printing and put back as they were afterwards.
    function snapshot() {
      return state.cards.map(c => ({
        coeffs: c.coeffs.slice(), touched: c.touched, checked: c.checked,
        cls: c.card.className, mark: c.mark.textContent,
        answer: Array.from(c.answerLine.childNodes, n => n.cloneNode(true)),
        hint: c.hint ? Array.from(c.hint.childNodes, n => n.cloneNode(true)) : null,
        counts: c.countsWrap ? c.countsWrap.className : null,
        stage: c.stage,
        inputs: (c.inputs || []).map(x => [x.input.value, x.input.className]),
        markClass: c.mark.className,
        ratio: c.ratio ? [c.ratio.box.hidden, c.ratio.input.value, c.ratio.fb.textContent,
          c.ratio.fb.className] : null,
      }));
    }

    function restore(saved) {
      state.cards.forEach((c, k) => {
        const s = saved[k];
        s.coeffs.forEach((n, i) => { c.coeffs[i] = n; });
        c.touched = s.touched;
        c.checked = s.checked;
        if (s.counts !== null) c.countsWrap.className = s.counts;
        if (c.countsWrap && (s.stage !== c.stage || c.stage === "count")) {
          c.stage = s.stage;
          buildTable(c);
          setLocked(c, c.stage === "count");
          (c.inputs || []).forEach((x, k) => {
            if (s.inputs[k]) { x.input.value = s.inputs[k][0]; x.input.className = s.inputs[k][1]; }
          });
        }
        c.stage = s.stage;
        update(c, false);
        c.card.className = s.cls;
        c.mark.textContent = s.mark;
        c.mark.className = s.markClass;
        if (c.ratio) {
          [c.ratio.box.hidden, c.ratio.input.value, c.ratio.fb.textContent, c.ratio.fb.className] = s.ratio;
        }
        c.answerLine.replaceChildren(...s.answer);
        if (c.hint) c.hint.replaceChildren(...s.hint);
      });
    }

    function printAs(mode) {
      const saved = mode === "current" ? null : snapshot();
      state.cards.forEach(c => {
        if (mode === "blank") {
          startOf(c.eq).forEach((n, i) => { c.coeffs[i] = n; });
          clearMark(c);
          if (config.counts === "input" && c.countsWrap) {
            c.stage = "count";
            buildTable(c);
            setLocked(c, true);
          }
          update(c, false);
        } else if (mode === "answers") {
          answerOf(c.eq).forEach((n, i) => { c.coeffs[i] = n; });
          c.card.classList.remove("beq-right", "beq-wrong");
          c.card.classList.add("beq-answered");
          revealCounts(c);
          if (c.stage === "count" && c.countsWrap) {
            c.stage = "balance";
            buildTable(c);
            setLocked(c, false);
          }
          openRatio(c, true);
          const result = update(c, false);
          c.mark.textContent = result.totalLeft + " atoms on each side.";
          showAnswerLine(c, "");
          if (c.hint) c.hint.textContent = "";
        }
      });
      root.classList.add("beq-print-" + mode);
      printBlock(root, () => {
        root.classList.remove("beq-print-" + mode);
        if (saved) restore(saved);
      });
    }
    btnPng.addEventListener("click", () => savePng().catch(error => {
      console.error("balanceeq: could not make the picture", error);
      setFeedback("Sorry - the picture could not be made.", "bad");
    }));

    // ---- Save PNG: the equations with their numbers (and molecules) ----
    async function savePng() {
      const scale = 2, width = 1000, margin = 30;
      const measure = document.createElement("canvas").getContext("2d");
      const big = 26, small = 18;
      const blocks = [];
      for (const c of state.cards) {
        const terms = [];
        for (let i = 0; i < c.eq.terms.length; i++) {
          const t = c.eq.terms[i];
          const svg = state.showDiagrams ? moleculeSvg(t, c.coeffs[i], config) : null;
          const img = svg ? await svgImage(svg) : null;
          terms.push({ t: t, n: c.coeffs[i], img: img,
            iw: svg ? parseFloat(svg.getAttribute("width")) * 1.4 : 0,
            ih: svg ? parseFloat(svg.getAttribute("height")) * 1.4 : 0 });
        }
        blocks.push({ c: c, terms: terms });
      }

      function formulaWidth(text, size, state) {
        let w = 0;
        formulaPieces(text).forEach(p => {
          measure.font = "bold " + (p.sub ? size * 0.65 : size) + "px " + FONT;
          w += measure.measureText(p.text).width;
        });
        if (state) {
          measure.font = (size * 0.6) + "px " + FONT;
          w += measure.measureText("(" + state + ")").width + 2;
        }
        return w;
      }

      // work out the height
      const rowsOf = b => {
        const rows = [];
        let row = [], x = 0;
        b.terms.forEach((item, i) => {
          measure.font = "bold " + big + "px " + FONT;
          const textW = measure.measureText(item.n + " ").width +
            formulaWidth(item.t.formula, big, item.t.state);
          item.w = Math.max(textW, item.iw) + (i > 0 ? 50 : 0);
          if (row.length && x + item.w > width - 2 * margin) { rows.push(row); row = []; x = 0; }
          row.push(item);
          x += item.w;
        });
        if (row.length) rows.push(row);
        return rows;
      };
      let height = margin;
      if (config.title) height += 40;
      blocks.forEach(b => {
        b.rows = rowsOf(b);
        height += 34;                             // name
        if (config.word && b.c.eq.word) height += 28;
        b.rows.forEach(row => { height += 44 + Math.max(0, ...row.map(i => i.ih + 8)); });
        height += 18;
      });
      height += margin;

      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.textBaseline = "alphabetic";
      let y = margin;
      if (config.title) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 26px " + FONT;
        ctx.fillText(config.title, margin, y + 24);
        y += 40;
      }
      blocks.forEach((b, k) => {
        const c = b.c;
        ctx.fillStyle = "#111827";
        ctx.font = "bold 20px " + FONT;
        let name = (config.noLabels ? "" : (LETTERS[k] + "  ")) + (c.eq.name || "");
        if (c.checked || c.card.classList.contains("beq-answered")) {
          const r = countAtoms(c.eq, c.coeffs);
          name += r.balanced && (r.common === 1 || config.allowMultiples) ? "   ✓" : "   ✗";
        }
        ctx.fillText(name, margin, y + 22);
        y += 34;
        if (config.word && c.eq.word) {
          ctx.font = "italic " + small + "px " + FONT;
          ctx.fillStyle = "#475569";
          ctx.fillText(wordEquation(c.eq.word), margin, y + 18);
          y += 28;
        }
        b.rows.forEach(row => {
          let x = margin;
          const imgH = Math.max(0, ...row.map(i => i.ih + 8));
          row.forEach(item => {
            const i = c.eq.terms.indexOf(item.t);
            if (i > 0) {
              ctx.fillStyle = "#334155";
              ctx.font = "bold " + big + "px " + FONT;
              const sign = item.t.side === "right" && c.eq.terms[i - 1].side === "left" ? "→" : "+";
              ctx.fillText(sign, x + 12, y + 30);
              x += 50;
            }
            const colW = item.w - (i > 0 ? 50 : 0);
            measure.font = "bold " + big + "px " + FONT;
            const textW = measure.measureText(item.n + " ").width +
              formulaWidth(item.t.formula, big, item.t.state);
            let tx = x + (colW - textW) / 2;
            ctx.font = "bold " + big + "px " + FONT;
            ctx.fillStyle = item.t.given ? "#475569" : "#4338ca";
            ctx.fillText(item.n + " ", tx, y + 30);
            tx += ctx.measureText(item.n + " ").width;
            ctx.fillStyle = "#111827";
            formulaPieces(item.t.formula).forEach(p => {
              ctx.font = "bold " + (p.sub ? big * 0.65 : big) + "px " + FONT;
              ctx.fillText(p.text, tx, y + 30 + (p.sub ? 6 : 0));
              tx += ctx.measureText(p.text).width;
            });
            if (item.t.state) {
              ctx.font = (big * 0.6) + "px " + FONT;
              ctx.fillStyle = "#64748b";
              ctx.fillText("(" + item.t.state + ")", tx + 2, y + 30 + 4);
            }
            if (item.img) {
              ctx.drawImage(item.img, x + (colW - item.iw) / 2, y + 44, item.iw, item.ih);
            }
            x += colW;
          });
          y += 44 + imgH;
        });
        y += 18;
      });
      downloadCanvas(canvas, config.title);
    }

    if (config.diagrams === "button") setDiagrams(false);
    render();
    root._beq = { state: state, check: check, showAnswer: showAnswer, reset: reset, printAs: printAs,
      hint: (eqIndex) => giveHint(state.cards[eqIndex]),
      card: (eqIndex) => state.cards[eqIndex],
      setCoeff: (eqIndex, termIndex, value) => setCoeff(state.cards[eqIndex], termIndex, value) };
  }

  /* =====================================================================
     start
     ===================================================================== */

  function startBlock(root) {
    if (root.dataset.beqReady) return;
    root.dataset.beqReady = "true";
    let config;
    try {
      config = JSON.parse(root.dataset.config);
    } catch (error) {
      root.textContent = "balanceeq: could not read the directive settings.";
      return;
    }
    root.textContent = "";
    initBlock(root, config);
  }

  function startAll() {
    document.querySelectorAll(".beq-block").forEach(startBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAll);
  } else {
    startAll();
  }
})();

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each balanceeq block. In full screen the
   block fills the screen and the A− / A+ buttons make everything bigger for
   the board. */
(function () {
  "use strict";
  const PREFIX = "beq";
  const SELECTOR = ".beq-block";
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
