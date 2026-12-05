/* dichotomouskey - dichotomous (identification) keys for classroom use.

   Modes (config.mode):
     step      one question at a time, with buttons for the two branches and
               the path so far shown as chips
     tree      the whole key drawn as a branching diagram; the branches of the
               current question are clicked to follow the key
     numbered  the classic printed key (1a / 1b ... go to 2), with a box to
               choose each specimen's name
     complete  the tree with blank boxes; the questions (and/or results) are
               dragged, or tapped then placed, into the boxes

   Specimens (config.specimens) are optional.  With them, each specimen has
   its own walk through the key, and Check marks the identifications.

   The tree is an SVG with its colours and fonts set on the elements, so the
   same picture is used on the page, when printing and for Save PNG. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const FONT = "Arial, Helvetica, sans-serif";
  const COL = {
    text: "#1e293b", muted: "#475569", line: "#94a3b8", path: "#4f46e5",
    box: "#ffffff", border: "#94a3b8", pathFill: "#eef2ff", result: "#f1f5f9",
    done: "#dcfce7", good: "#16a34a", bad: "#dc2626", badFill: "#fee2e2",
    blank: "#ffffff", blankBorder: "#6366f1", target: "#e0e7ff",
  };
  // tree sizes (SVG units)
  const QW = 160, RW = 120, PILL_W = 40, LABEL_W = 150, LINE_H = 16, PAD = 9;
  const GAP_B = 14, CIRCLE = 30;

  /* ---------- small helpers ---------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function svgEl(tag, attrs, text) {
    const e = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k]));
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(label, extra) {
    const b = el("button", "dkey-btn" + (extra ? " " + extra : ""), label);
    b.type = "button";
    return b;
  }
  const isYesNo = label => /^(yes|no)$/i.test((label || "").trim());
  const norm = text => (text || "").trim().toLowerCase().replace(/\s+/g, " ");

  function makeRandom(seed) {
    let t = seed >>> 0;
    const next = function () {            // mulberry32
      t = (t + 0x6D2B79F5) >>> 0;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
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

  const measureCtx = document.createElement("canvas").getContext("2d");
  function wrap(text, width, font) {
    measureCtx.font = font || "13px " + FONT;
    const words = String(text || "").split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    words.forEach(w => {
      const test = line ? line + " " + w : w;
      if (line && measureCtx.measureText(test).width > width) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }
  function textWidth(text, font) {
    measureCtx.font = font || "13px " + FONT;
    return measureCtx.measureText(text).width;
  }

  /* ---------- the key as a tree ----------
     Each node: { key, kind: "step" | "result", sid / rid, children: [{label, node}] }
     The key is a path of branch numbers from the top, e.g. "0.1.0". */
  function buildTree(config) {
    function make(sid, key, depth) {
      const step = config.steps[sid];
      const node = { key: key, kind: "step", sid: sid, q: step.q, children: [], depth: depth };
      step.branches.forEach((b, i) => {
        const childKey = key + "." + i;
        const child = b.step !== undefined && depth < 40
          ? make(b.step, childKey, depth + 1)
          : { key: childKey, kind: "result", rid: b.result, children: [], depth: depth + 1 };
        node.children.push({ label: b.label, node: child, index: i });
      });
      return node;
    }
    return make(config.start, "0", 0);
  }

  function nodeAt(tree, path) {
    let node = tree;
    for (const i of path) {
      if (!node.children[i]) break;
      node = node.children[i].node;
    }
    return node;
  }

  // the branch numbers that lead to a result, or null
  function pathTo(node, rid) {
    if (node.kind === "result") return node.rid === rid ? [] : null;
    for (const c of node.children) {
      const rest = pathTo(c.node, rid);
      if (rest) return [c.index].concat(rest);
    }
    return null;
  }

  // every step node, top to bottom, left to right
  function allNodes(tree) {
    const out = [];
    const queue = [tree];
    while (queue.length) {
      const n = queue.shift();
      out.push(n);
      n.children.forEach(c => queue.push(c.node));
    }
    return out;
  }

  function initBlock(root) {
    let config;
    try {
      config = JSON.parse(root.dataset.config);
    } catch (error) {
      root.textContent = "dichotomouskey: the key could not be read.";
      return;
    }
    const pictures = Array.from(root.querySelectorAll(".dkey-images img")).map(img => img.getAttribute("src"));
    const mode = config.mode;
    const tree = buildTree(config);
    const results = config.results;
    const specimens = config.specimens || [];
    const hasAnswers = specimens.some(s => s.answer);
    const rnd = makeRandom(config.seed);

    // every step that has its question, numbered as in the key
    const stepNumbers = config.order;

    const state = {
      current: 0,                                     // specimen being identified
      walks: (specimens.length ? specimens : [null]).map(() => []),
      chosen: specimens.map(() => ""),                // numbered mode
      placed: {},                                     // complete mode: unit id -> chip id
      picked: null,                                   // complete mode: chip id
      checked: false,
      marks: null,
      answerShown: false,
    };

    /* ----- page structure ----- */
    if (config.title) root.appendChild(el("div", "dkey-title", config.title));
    const tabs = el("div", "dkey-tabs dkey-noprint");
    const body = el("div", "dkey-body dkey-noprint");
    const controls = el("div", "dkey-controls dkey-noprint");
    const feedback = el("div", "dkey-feedback dkey-noprint");
    feedback.setAttribute("aria-live", "polite");
    const instructions = el("div", "dkey-instructions dkey-noprint");
    const printSheet = el("div", "dkey-printsheet");
    root.append(tabs, body, controls, feedback, instructions, printSheet);

    const btnBack = button("Back a step");
    const btnCheck = button("Check", "dkey-btn-primary");
    const btnAnswer = button("Show answer");
    const btnReset = button("Start again");
    const btnPrint = button("Print");
    const btnPng = button("Save PNG");
    btnPng.title = "Save the key as a picture";
    if (mode === "step" || mode === "tree") controls.append(btnBack);
    const checkable = mode === "complete" || hasAnswers;
    if (checkable) controls.append(btnCheck);
    if (checkable && !config.noSolution) controls.append(btnAnswer);
    controls.append(btnReset);
    if (!config.noPrint) controls.append(btnPrint);
    if ((mode === "tree" || mode === "complete") && !config.noPng) controls.append(btnPng);

    function setFeedback(message, kind) {
      feedback.textContent = message;
      feedback.className = "dkey-feedback dkey-noprint" + (kind ? " dkey-feedback-" + kind : "");
    }
    function announceComplete(how) {
      root.dispatchEvent(new CustomEvent("activitygroup:complete",
        { bubbles: true, detail: { how: how, activity: "dichotomouskey" } }));
    }

    const INSTRUCTIONS = {
      step: "Answer each question by pressing a button. Use Back a step to change an answer." +
        (hasAnswers ? " When every specimen is identified, press Check." : ""),
      tree: "Click a branch under the highlighted box to follow the key. Click a box on the path to go back to it." +
        (hasAnswers ? " When every specimen is identified, press Check." : ""),
      numbered: hasAnswers ? "Start at 1. Choose the line that fits the specimen and go to the step it says. Choose each specimen's name, then press Check."
        : "Start at 1. Choose the line that fits and go to the step it says, until a name is reached.",
      complete: "Drag each card into a box, or tap a card and then tap a box. Tap a filled box to take its card back. Then press Check.",
    };
    instructions.textContent = INSTRUCTIONS[mode];

    /* ----- shared parts ----- */
    function walk() { return state.walks[specimens.length ? state.current : 0]; }
    function resultOf(i) {
      const n = nodeAt(tree, state.walks[i]);
      return n.kind === "result" ? n.rid : null;
    }

    function picture(index, cls, alt) {
      if (index === null || index === undefined || !pictures[index]) return null;
      const img = el("img", cls);
      img.src = pictures[index];
      img.alt = alt || "";
      if (cls !== "dkey-print-img") {
        img.classList.add("dkey-zoomable");
        img.tabIndex = 0;
        img.setAttribute("role", "button");
        img.title = "Click to see a larger picture";
      }
      return img;
    }

    function renderTabs() {
      tabs.textContent = "";
      if (specimens.length < 2 || mode === "numbered" || mode === "complete") return;
      specimens.forEach((sp, i) => {
        const b = button(sp.name, "dkey-tab" + (i === state.current ? " dkey-tab-on" : ""));
        b.setAttribute("aria-pressed", i === state.current ? "true" : "false");
        const rid = resultOf(i);
        let mark = rid ? "•" : "";
        if (state.marks && state.marks[i] !== undefined) mark = state.marks[i] ? "✓" : "✗";
        if (mark) {
          const m = el("span", "dkey-tab-mark" + (state.marks && state.marks[i] !== undefined
            ? (state.marks[i] ? " dkey-mark-right" : " dkey-mark-wrong") : ""), mark);
          b.appendChild(m);
        }
        b.addEventListener("click", () => { state.current = i; render(); });
        tabs.appendChild(b);
      });
    }

    function specimenPanel(sp, compact) {
      const box = el("div", "dkey-specimen" + (compact ? " dkey-specimen-compact" : ""));
      const img = picture(sp.img, "dkey-specimen-img", sp.name);
      if (img) box.appendChild(img);
      const text = el("div", "dkey-specimen-text");
      text.appendChild(el("div", "dkey-specimen-name", sp.name));
      if (sp.obs.length) {
        const table = el("table", "dkey-obs");
        sp.obs.forEach(([k, v]) => {
          const tr = el("tr");
          tr.append(el("th", "", k), el("td", "", v));
          table.appendChild(tr);
        });
        text.appendChild(table);
      }
      box.appendChild(text);
      return box;
    }

    function resultCard(rid, heading) {
      const r = results[rid];
      const card = el("div", "dkey-result");
      card.appendChild(el("div", "dkey-card-count", heading));
      const row = el("div", "dkey-result-row");
      const img = picture(r.img, "dkey-result-img", r.name);
      if (img) row.appendChild(img);
      const words = el("div");
      words.appendChild(el("div", "dkey-result-name", r.name));
      if (r.note) words.appendChild(el("div", "dkey-result-note", r.note));
      row.appendChild(words);
      card.appendChild(row);
      return card;
    }

    function markLine(i) {
      if (!state.marks || state.marks[i] === undefined) return null;
      const sp = specimens[i];
      return state.marks[i]
        ? el("div", "dkey-mark dkey-mark-right", "✓ Correct")
        : el("div", "dkey-mark dkey-mark-wrong", state.answerShown
          ? "The answer is " + results[sp.answer].name + "."
          : "✗ Not this one. Check the observations and go back a step.");
    }

    function go(index) {
      if (state.answerShown) return;
      const n = nodeAt(tree, walk());
      if (n.kind !== "step" || !n.children[index]) return;
      walk().push(index);
      clearMarks();
      render();
    }
    function backTo(length) {
      if (state.answerShown) return;
      walk().length = length;
      clearMarks();
      render();
    }
    function clearMarks() {
      if (state.marks) {
        state.marks = null;
        state.checked = false;
        setFeedback("", "");
      }
    }

    /* ----- step mode ----- */
    function renderStep() {
      const layout = el("div", "dkey-step-layout");
      if (specimens.length) layout.appendChild(specimenPanel(specimens[state.current]));
      const main = el("div", "dkey-main");
      const path = walk();
      const node = nodeAt(tree, path);
      if (node.kind === "step") {
        const card = el("div", "dkey-card");
        card.appendChild(el("div", "dkey-card-count", "Step " + node.sid));
        const yesNo = node.children.every(c => isYesNo(c.label));
        card.appendChild(el("div", "dkey-card-q", node.q || "Which describes it?"));
        const row = el("div", "dkey-choices" + (yesNo ? "" : " dkey-choices-couplet"));
        node.children.forEach((c, i) => {
          const b = button(c.label, "dkey-choice" + (yesNo && /^no$/i.test(c.label) ? " dkey-choice-no" : ""));
          b.disabled = state.answerShown;
          b.addEventListener("click", () => go(i));
          row.appendChild(b);
        });
        card.appendChild(row);
        main.appendChild(card);
      } else {
        const card = resultCard(node.rid, "The key says");
        const m = markLine(state.current);
        if (m) card.appendChild(m);
        main.appendChild(card);
      }
      main.appendChild(pathChips(path));
      layout.appendChild(main);
      body.appendChild(layout);
    }

    function pathChips(path) {
      const box = el("div", "dkey-path");
      box.appendChild(el("div", "dkey-path-title", "Path so far"));
      const row = el("div", "dkey-chips");
      if (!path.length) row.appendChild(el("span", "dkey-path-empty", "No answers yet."));
      let node = tree;
      path.forEach((i, k) => {
        const c = node.children[i];
        const chip = button("", "dkey-chip");
        chip.title = "Go back to step " + node.sid;
        chip.disabled = state.answerShown;
        chip.append(el("span", "dkey-chip-n", node.sid),
          el("span", "dkey-chip-q", node.q && isYesNo(c.label) ? shortQ(node.q) : ""),
          el("span", "dkey-chip-a", c.label));
        chip.addEventListener("click", () => backTo(k));
        row.appendChild(chip);
        node = c.node;
      });
      box.appendChild(row);
      return box;
    }
    function shortQ(q) {
      const words = q.replace(/\?$/, "").split(/\s+/);
      return words.length > 7 ? words.slice(0, 7).join(" ") + "…?" : q;
    }

    /* ----- tree drawing (tree and complete modes) ----- */

    // the blank units for complete mode: a step's question, a couplet
    // label, or a result
    function unitsOf() {
      const units = [];
      const blankQ = config.blank !== "results", blankR = config.blank !== "questions";
      allNodes(tree).forEach(n => {
        if (n.kind === "step") {
          if (n.q) {
            if (blankQ) units.push({ id: "q" + n.key, text: n.q, node: n.key });
          } else if (blankQ) {
            n.children.forEach(c => units.push({ id: "l" + c.node.key, text: c.label, edge: c.node.key }));
          }
        } else if (blankR) {
          units.push({ id: "r" + n.key, text: results[n.rid].name, node: n.key });
        }
      });
      return units;
    }
    const units = mode === "complete" ? unitsOf() : [];
    const unitById = {};
    units.forEach(u => { unitById[u.id] = u; });
    const chips = mode === "complete"
      ? rnd.shuffle(units.map(u => u.text).concat(config.distractors || []))
        .map((text, i) => ({ id: "c" + i, text: text }))
      : [];
    const chipById = {};
    chips.forEach(c => { chipById[c.id] = c; });

    function layoutTree() {
      const across = config.layout === "across";
      const nodes = [], edges = [];
      // sizes along the breadth (b) and depth (d) directions
      function sizeOf(n) {
        let w, h, lines = [], bold = false, circle = false;
        const blankUnit = mode === "complete" ? unitById[(n.kind === "step" ? "q" : "r") + n.key] : null;
        if (n.kind === "step" && !n.q) {
          circle = true;
          w = h = CIRCLE;
        } else {
          const width = n.kind === "step" ? QW : RW;
          let text = n.kind === "step" ? n.q : results[n.rid].name;
          if (blankUnit) {
            const chip = chipById[state.placed[blankUnit.id]];
            text = chip ? chip.text : "";
          }
          bold = n.kind === "result";
          lines = text ? wrap(text, width - 2 * PAD, (bold ? "bold " : "") + "13px " + FONT) : [];
          w = width;
          h = Math.max(lines.length, 1) * LINE_H + 2 * PAD + (n.kind === "result" && pictures[results[n.rid].img] && !blankUnit ? 72 : 0);
          if (blankUnit) h = Math.max(h, 40);
        }
        return { w: w, h: h, lines: lines, bold: bold, circle: circle, blank: blankUnit };
      }
      function labelSize(label, childKey) {
        let text = label;
        const blankUnit = mode === "complete" ? unitById["l" + childKey] : null;
        if (blankUnit) {
          const chip = chipById[state.placed[blankUnit.id]];
          text = chip ? chip.text : "";
        }
        if (isYesNo(label) && !blankUnit) return { w: PILL_W, h: 22, lines: [label], pill: true };
        const lines = text ? wrap(text, LABEL_W - 16, "12px " + FONT) : [];
        const w = blankUnit ? LABEL_W : Math.min(LABEL_W, Math.max(...lines.map(l => textWidth(l, "12px " + FONT))) + 16);
        return { w: w, h: Math.max(lines.length, 1) * 15 + 10 + (blankUnit ? 8 : 0), lines: lines, blank: blankUnit };
      }
      // first pass: sizes, depth bands and breadth slots
      const levelD = [], levelGap = [];
      let slot = 0;
      function measure(n, depth, inB) {
        n.size = sizeOf(n);
        const sd = across ? n.size.w : n.size.h;
        levelD[depth] = Math.max(levelD[depth] || 0, sd);
        n.children.forEach(c => {
          c.lab = labelSize(c.label, c.node.key);
          const ld = across ? c.lab.w : c.lab.h;
          levelGap[depth] = Math.max(levelGap[depth] || 0, ld + 30);
          measure(c.node, depth + 1, across ? c.lab.h : c.lab.w);
        });
        if (!n.children.length) {
          // a leaf's slot is wide enough for its box and the label above it
          const sb = Math.max(across ? n.size.h : n.size.w, inB || 0);
          n.b = slot + sb / 2;
          slot += sb + GAP_B;
        } else {
          n.b = (n.children[0].node.b + n.children[n.children.length - 1].node.b) / 2;
        }
      }
      measure(tree, 0);
      const dStart = [];
      let d = 14;
      levelD.forEach((size, k) => {
        dStart[k] = d;
        d += size + (levelGap[k] || 0);
      });
      const M = 14;
      function place(n, depth) {
        n.d = dStart[depth];
        const sd = across ? n.size.w : n.size.h;
        n.dEnd = n.d + sd;
        if (across) {
          n.x = M + n.d; n.y = M + n.b - n.size.h / 2;
        } else {
          n.x = M + n.b - n.size.w / 2; n.y = M + n.d;
        }
        nodes.push(n);
        n.children.forEach(c => {
          place(c.node, depth + 1);
          edges.push({ parent: n, child: c.node, lab: c.lab, label: c.label, index: c.index });
        });
      }
      place(tree, 0);
      const width = 2 * M + (across ? d - (levelGap[levelD.length - 1] || 0) : slot - GAP_B);
      const height = 2 * M + (across ? slot - GAP_B : d - (levelGap[levelD.length - 1] || 0));
      return { nodes: nodes, edges: edges, width: Math.max(width, 200), height: height, across: across };
    }

    // returns the svg; onPath(key) and handlers decide the look
    function drawTree(opts) {
      const L = layoutTree();
      const svg = svgEl("svg", { class: "dkey-svg", viewBox: "0 0 " + L.width + " " + L.height,
        role: "img", "aria-label": config.title || "Identification key", "font-family": FONT });
      // big enough to read: the picture scrolls sideways on a narrow page
      svg.style.maxWidth = Math.round(L.width * 1.25) + "px";
      svg.style.minWidth = Math.round(Math.min(L.width, 1400) * 0.85) + "px";
      svg.appendChild(svgEl("rect", { x: 0, y: 0, width: L.width, height: L.height, fill: "#ffffff" }));
      const gEdges = svgEl("g"), gLabels = svgEl("g"), gNodes = svgEl("g");
      svg.append(gEdges, gNodes, gLabels);

      L.edges.forEach(e => {
        const hot = opts.onPath(e.child.key);
        const colour = hot ? COL.path : COL.line, width = hot ? 3 : 1.6;
        let points, lx, ly;
        if (L.across) {
          const x1 = e.parent.x + e.parent.size.w, y1 = e.parent.y + e.parent.size.h / 2;
          const x2 = e.child.x, y2 = e.child.y + e.child.size.h / 2;
          const mid = x1 + 14;
          points = [[x1, y1], [mid, y1], [mid, y2], [x2, y2]];
          lx = mid + (x2 - mid) / 2 - e.lab.w / 2; ly = y2 - e.lab.h / 2;
        } else {
          const x1 = e.parent.x + e.parent.size.w / 2, y1 = e.parent.y + e.parent.size.h;
          const x2 = e.child.x + e.child.size.w / 2, y2 = e.child.y;
          const mid = y1 + 14;
          points = [[x1, y1], [x1, mid], [x2, mid], [x2, y2]];
          lx = x2 - e.lab.w / 2; ly = mid + (y2 - mid) / 2 - e.lab.h / 2;
        }
        gEdges.appendChild(svgEl("polyline", { points: points.map(p => p.join(",")).join(" "),
          fill: "none", stroke: colour, "stroke-width": width, "stroke-linejoin": "round" }));
        // the label on the branch
        const g = svgEl("g", { class: "dkey-branch" });
        const blank = e.lab.blank;
        const placedChip = blank ? chipById[state.placed[blank.id]] : null;
        const mark = blank && state.marks ? state.marks[blank.id] : undefined;
        let fill = hot ? COL.path : "#ffffff", stroke = hot ? COL.path : COL.border, tcol = hot ? "#ffffff" : COL.muted;
        if (blank) {
          fill = mark === true ? COL.done : mark === false ? COL.badFill : placedChip ? COL.pathFill : COL.blank;
          stroke = mark === true ? COL.good : mark === false ? COL.bad : COL.blankBorder;
          tcol = COL.text;
        }
        const rect = svgEl("rect", { x: lx, y: ly, width: e.lab.w, height: e.lab.h,
          rx: e.lab.pill ? e.lab.h / 2 : 6, fill: fill, stroke: stroke, "stroke-width": blank ? 1.5 : 1 });
        if (blank && !placedChip) rect.setAttribute("stroke-dasharray", "5 3");
        g.appendChild(rect);
        e.lab.lines.forEach((line, k) => {
          g.appendChild(svgEl("text", { x: lx + e.lab.w / 2, y: ly + (e.lab.pill ? 15 : 5 + (blank ? 4 : 0) + 12 + k * 15),
            "text-anchor": "middle", "font-size": e.lab.pill ? 12 : 12, "font-weight": e.lab.pill ? "bold" : "normal",
            fill: tcol }, line));
        });
        if (blank && !placedChip) {
          g.appendChild(svgEl("text", { x: lx + e.lab.w / 2, y: ly + e.lab.h / 2 + 4, "text-anchor": "middle",
            "font-size": 11, fill: "#6366f1" }, "drop here"));
        }
        if (opts.branchClick) opts.branchClick(g, e);
        if (blank && opts.blankClick) opts.blankClick(g, blank);
        gLabels.appendChild(g);
      });

      L.nodes.forEach(n => {
        const g = svgEl("g", { class: "dkey-node" });
        const hot = opts.onPath(n.key), here = opts.isHere(n.key);
        const s = n.size;
        if (s.circle) {
          g.appendChild(svgEl("circle", { cx: n.x + CIRCLE / 2, cy: n.y + CIRCLE / 2, r: CIRCLE / 2,
            fill: hot ? COL.path : "#ffffff", stroke: hot ? COL.path : COL.border, "stroke-width": 1.5 }));
          g.appendChild(svgEl("text", { x: n.x + CIRCLE / 2, y: n.y + CIRCLE / 2 + 5, "text-anchor": "middle",
            "font-size": 14, "font-weight": "bold", fill: hot ? "#ffffff" : COL.text }, n.sid));
        } else {
          const blank = s.blank;
          const placedChip = blank ? chipById[state.placed[blank.id]] : null;
          const mark = blank && state.marks ? state.marks[blank.id] : undefined;
          let fill = n.kind === "result" ? COL.result : "#ffffff", stroke = COL.border, sw = 1.2;
          if (hot) { fill = n.kind === "result" ? COL.done : COL.pathFill; stroke = n.kind === "result" ? COL.good : COL.path; sw = 2.5; }
          if (here && n.kind === "step") { sw = 3; }
          if (blank) {
            fill = mark === true ? COL.done : mark === false ? COL.badFill : placedChip ? COL.pathFill : COL.blank;
            stroke = mark === true ? COL.good : mark === false ? COL.bad : COL.blankBorder;
            sw = 1.5;
          }
          const rect = svgEl("rect", { x: n.x, y: n.y, width: s.w, height: s.h, rx: 7,
            fill: fill, stroke: stroke, "stroke-width": sw });
          if (blank && !placedChip) rect.setAttribute("stroke-dasharray", "6 4");
          g.appendChild(rect);
          let y = n.y + PAD + 12;
          const r = n.kind === "result" ? results[n.rid] : null;
          if (r && !blank && pictures[r.img]) {
            g.appendChild(svgEl("image", { href: pictures[r.img], x: n.x + s.w / 2 - 50, y: n.y + 6,
              width: 100, height: 68, preserveAspectRatio: "xMidYMid meet", class: "dkey-zoomable",
              "data-caption": r.name }));
            y += 72;
          }
          if (blank && !placedChip) {
            g.appendChild(svgEl("text", { x: n.x + s.w / 2, y: n.y + s.h / 2 + 4, "text-anchor": "middle",
              "font-size": 12, fill: "#6366f1" }, n.kind === "result" ? "drop a name here" : "drop a question here"));
          }
          s.lines.forEach(line => {
            g.appendChild(svgEl("text", { x: n.x + s.w / 2, y: y, "text-anchor": "middle", "font-size": 13,
              "font-weight": s.bold ? "bold" : "normal", fill: COL.text }, line));
            y += LINE_H;
          });
          if (n.kind === "step" && !blank) {
            g.appendChild(svgEl("text", { x: n.x + 5, y: n.y - 4, "font-size": 11, "font-weight": "bold",
              fill: hot ? COL.path : COL.muted }, n.sid));
          }
          if (r && r.note && !blank) {
            g.appendChild(svgEl("title", {}, r.name + " (" + r.note + ")"));
          }
          if (blank && opts.blankClick) opts.blankClick(g, blank);
        }
        if (opts.nodeClick) opts.nodeClick(g, n);
        gNodes.appendChild(g);
      });
      return svg;
    }

    function clickable(g, label, action) {
      g.classList.add("dkey-clickable");
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", label);
      g.addEventListener("click", action);
      g.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          action();
        }
      });
    }

    /* ----- tree mode ----- */
    function renderTreeMode() {
      if (specimens.length) body.appendChild(specimenPanel(specimens[state.current], true));
      const path = walk();
      const keys = new Set();
      let key = "0";
      keys.add(key);
      path.forEach(i => { key += "." + i; keys.add(key); });
      const here = key;
      const node = nodeAt(tree, path);
      const status = el("div", "dkey-status");
      if (node.kind === "step") {
        status.textContent = node.q ? "Step " + node.sid + ": " + node.q : "Step " + node.sid + ": choose the branch that fits.";
      } else {
        status.append("The key says: ", el("strong", "", results[node.rid].name));
        const m = markLine(state.current);
        if (m) status.appendChild(m);
      }
      body.appendChild(status);
      const svg = drawTree({
        onPath: k => keys.has(k),
        isHere: k => k === here,
        branchClick: (g, e) => {
          if (state.answerShown || e.parent.key !== here) return;
          clickable(g, e.label, () => go(e.index));
        },
        nodeClick: (g, n) => {
          if (state.answerShown) return;
          if (keys.has(n.key) && n.key !== here) {
            const depth = n.key.split(".").length - 1;
            clickable(g, "Go back to step " + (n.sid || ""), () => backTo(depth));
          } else if (n.key.lastIndexOf(".") > 0 && n.key.slice(0, n.key.lastIndexOf(".")) === here) {
            const index = Number(n.key.slice(n.key.lastIndexOf(".") + 1));
            clickable(g, n.kind === "result" ? results[n.rid].name : "Step " + n.sid, () => go(index));
          }
        },
      });
      const pic = el("div", "dkey-picture");
      pic.appendChild(svg);
      body.appendChild(pic);
    }

    /* ----- numbered mode ----- */
    // rows: [number, letter, text, goes-to text, is result]
    function numberedRows() {
      const rows = [];
      stepNumbers.forEach(sid => {
        const step = config.steps[sid];
        const yesNo = step.q && step.branches.every(b => isYesNo(b.label));
        step.branches.forEach((b, i) => {
          const to = b.step !== undefined ? "go to " + b.step : results[b.result].name;
          rows.push({ n: sid, letter: "abcdefgh"[i], first: i === 0,
            text: yesNo ? (i === 0 ? step.q : "") : b.label, answer: yesNo ? b.label : "",
            to: to, result: b.step === undefined });
        });
      });
      return rows;
    }
    function numberedTable() {
      const table = el("table", "dkey-numbered");
      numberedRows().forEach((row, k) => {
        const tr = el("tr", row.first && k ? "dkey-numbered-new" : "");
        const text = el("td", "dkey-numbered-text");
        text.appendChild(el("span", "dkey-numbered-words", row.text));
        if (row.answer) text.appendChild(el("span", "dkey-numbered-yn", row.answer));
        tr.append(el("td", "dkey-numbered-n", row.first ? row.n : ""),
          el("td", "dkey-numbered-l", row.letter), text,
          el("td", "dkey-numbered-to" + (row.result ? " dkey-numbered-result" : ""), row.to));
        table.appendChild(tr);
      });
      return table;
    }
    function resultNames() {
      return Object.keys(results).sort((a, b) => results[a].name.localeCompare(results[b].name));
    }
    function renderNumbered() {
      const wrapBox = el("div", "dkey-numbered-wrap");
      wrapBox.appendChild(numberedTable());
      body.appendChild(wrapBox);
      if (!specimens.length) return;
      const list = el("div", "dkey-answers");
      specimens.forEach((sp, i) => {
        const row = el("div", "dkey-answer-row");
        row.appendChild(specimenPanel(sp, true));
        const pick = el("div", "dkey-answer-pick");
        const label = el("label", "dkey-answer-label", "Identified as");
        const select = el("select", "dkey-select");
        const id = "dkey-" + config.seed + "-" + i;
        select.id = id;
        label.htmlFor = id;
        select.appendChild(el("option", "", "Choose…")).value = "";
        resultNames().forEach(rid => {
          const o = el("option", "", results[rid].name);
          o.value = rid;
          select.appendChild(o);
        });
        select.value = state.answerShown && sp.answer ? sp.answer : state.chosen[i];
        select.disabled = state.answerShown;
        select.addEventListener("change", () => {
          state.chosen[i] = select.value;
          clearMarks();
          render();
        });
        if (state.marks && state.marks[i] !== undefined) {
          select.classList.add(state.marks[i] ? "dkey-right" : "dkey-wrong");
        }
        pick.append(label, select);
        const m = markLine(i);
        if (m) pick.appendChild(m);
        row.appendChild(pick);
        list.appendChild(row);
      });
      body.appendChild(list);
    }

    /* ----- complete mode ----- */
    function placeChip(unitId, chipId) {
      if (state.answerShown) return;
      Object.keys(state.placed).forEach(u => { if (state.placed[u] === chipId) delete state.placed[u]; });
      state.placed[unitId] = chipId;
      state.picked = null;
      clearMarks();
      render();
    }
    function renderComplete() {
      const used = new Set(Object.values(state.placed));
      const bank = el("div", "dkey-bank");
      bank.appendChild(el("div", "dkey-bank-title", "Cards"));
      const row = el("div", "dkey-bank-cards");
      chips.forEach(c => {
        if (used.has(c.id)) return;
        const b = button(c.text, "dkey-card-chip" + (state.picked === c.id ? " dkey-card-chip-on" : ""));
        b.draggable = !state.answerShown;
        b.disabled = state.answerShown;
        b.setAttribute("aria-pressed", state.picked === c.id ? "true" : "false");
        b.addEventListener("click", () => { state.picked = state.picked === c.id ? null : c.id; render(); });
        b.addEventListener("dragstart", event => {
          event.dataTransfer.setData("text/plain", c.id);
          event.dataTransfer.effectAllowed = "move";
        });
        row.appendChild(b);
      });
      if (!row.children.length) row.appendChild(el("span", "dkey-path-empty", "All the cards are placed."));
      bank.appendChild(row);
      body.appendChild(bank);
      const svg = drawTree({
        onPath: () => false,
        isHere: () => false,
        blankClick: (g, unit) => {
          const chip = state.placed[unit.id];
          const label = chip ? "Take back " + chipById[chip].text : "Empty box";
          if (state.answerShown) return;
          clickable(g, label, () => {
            if (state.picked) placeChip(unit.id, state.picked);
            else if (chip) { delete state.placed[unit.id]; clearMarks(); render(); }
          });
          g.addEventListener("dragover", event => { event.preventDefault(); g.classList.add("dkey-drop-over"); });
          g.addEventListener("dragleave", () => g.classList.remove("dkey-drop-over"));
          g.addEventListener("drop", event => {
            event.preventDefault();
            const id = event.dataTransfer.getData("text/plain");
            if (chipById[id]) placeChip(unit.id, id);
          });
        },
      });
      if (state.picked) svg.classList.add("dkey-svg-picking");
      const pic = el("div", "dkey-picture");
      pic.appendChild(svg);
      body.appendChild(pic);
    }

    /* ----- printed sheet ----- */
    function renderPrint() {
      printSheet.textContent = "";
      if (mode === "tree" || mode === "complete") {
        const svg = body.querySelector("svg.dkey-svg");
        if (svg) {
          const copy = svg.cloneNode(true);
          copy.removeAttribute("style");
          copy.querySelectorAll(".dkey-clickable").forEach(g => {
            g.classList.remove("dkey-clickable");
            ["tabindex", "role", "aria-label"].forEach(a => g.removeAttribute(a));
          });
          printSheet.appendChild(copy);
        }
        if (mode === "complete") {
          const used = new Set(Object.values(state.placed));
          const left = chips.filter(c => !used.has(c.id) && !state.answerShown);
          if (left.length) {
            printSheet.appendChild(el("div", "dkey-print-heading", "Cards"));
            const box = el("div", "dkey-print-bank");
            left.forEach(c => box.appendChild(el("span", "dkey-print-card", c.text)));
            printSheet.appendChild(box);
          }
        }
      } else {
        printSheet.appendChild(numberedTable());
      }
      if (specimens.length && mode !== "complete") {
        const table = el("table", "dkey-print-specimens");
        const head = el("tr");
        head.append(el("th", "", "Specimen"), el("th", "", "Observations"), el("th", "", "Identified as"));
        table.appendChild(head);
        specimens.forEach((sp, i) => {
          const tr = el("tr");
          let name = "";
          if (state.answerShown && sp.answer) name = results[sp.answer].name;
          else if (mode === "numbered") name = state.chosen[i] ? results[state.chosen[i]].name : "";
          else name = resultOf(i) ? results[resultOf(i)].name : "";
          const who = el("td", "dkey-print-who", sp.name);
          const img = picture(sp.img, "dkey-print-img", sp.name);
          if (img) who.appendChild(img);
          tr.append(who, el("td", "", sp.obs.map(o => o[0] + ": " + o[1]).join("; ")),
            el("td", "dkey-print-line", name));
          table.appendChild(tr);
        });
        printSheet.appendChild(table);
      }
    }

    /* ----- check, answer, start again ----- */
    function check() {
      if (mode === "complete") {
        state.marks = {};
        let right = 0;
        units.forEach(u => {
          const chip = chipById[state.placed[u.id]];
          const ok = !!chip && norm(chip.text) === norm(u.text);
          if (chip) state.marks[u.id] = ok;
          if (ok) right++;
        });
        const empty = units.length - Object.keys(state.placed).filter(k => unitById[k]).length;
        state.checked = true;
        if (right === units.length) {
          setFeedback("All " + units.length + " boxes are right. The key is complete!", "good");
          announceComplete("check");
        } else {
          setFeedback(right + " of " + units.length + " right." + (empty ? " " + empty + " box" +
            (empty === 1 ? " is" : "es are") + " still empty." : " Move the red ones and check again."), "bad");
        }
        render();
        return;
      }
      const marks = {};
      let right = 0, total = 0, missing = 0;
      specimens.forEach((sp, i) => {
        if (!sp.answer) return;
        total++;
        const got = mode === "numbered" ? state.chosen[i] : resultOf(i);
        if (!got) { missing++; return; }
        marks[i] = got === sp.answer;
        if (marks[i]) right++;
      });
      state.marks = marks;
      state.checked = true;
      if (right === total) {
        setFeedback(total === 1 ? "Correct!" : "All " + total + " specimens are identified correctly!", "good");
        announceComplete("check");
      } else {
        setFeedback(right + " of " + total + " correct." + (missing ? " " + missing +
          (missing === 1 ? " specimen has" : " specimens have") + " not been identified yet." : ""), "bad");
      }
      render();
    }

    function showAnswer() {
      state.answerShown = true;
      if (mode === "complete") {
        state.placed = {};
        const free = chips.slice();
        units.forEach(u => {
          const k = free.findIndex(c => norm(c.text) === norm(u.text));
          if (k >= 0) { state.placed[u.id] = free[k].id; free.splice(k, 1); }
        });
        state.marks = null;
      } else {
        specimens.forEach((sp, i) => {
          if (!sp.answer) return;
          if (mode === "numbered") state.chosen[i] = sp.answer;
          else state.walks[i] = pathTo(tree, sp.answer) || [];
        });
        state.marks = null;
      }
      setFeedback("The answers are shown. Press Start again to have another go.", "info");
      render();
      announceComplete("answer");
    }

    function startAgain() {
      state.walks = state.walks.map(() => []);
      state.chosen = specimens.map(() => "");
      state.placed = {};
      state.picked = null;
      state.marks = null;
      state.checked = false;
      state.answerShown = false;
      state.current = 0;
      setFeedback("", "");
      render();
    }

    btnBack.addEventListener("click", () => {
      if (walk().length) backTo(walk().length - 1);
    });
    btnCheck.addEventListener("click", check);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", startAgain);

    /* ----- render ----- */
    function render() {
      body.textContent = "";
      body.className = "dkey-body dkey-noprint dkey-mode-" + mode;
      renderTabs();
      if (mode === "step") renderStep();
      else if (mode === "tree") renderTreeMode();
      else if (mode === "numbered") renderNumbered();
      else renderComplete();
      btnBack.disabled = state.answerShown || !walk().length;
      btnAnswer.disabled = state.answerShown;
      btnCheck.disabled = state.answerShown;
      renderPrint();
    }

    /* ----- Save PNG ----- */
    async function savePng() {
      const svg = body.querySelector("svg.dkey-svg");
      if (!svg) return;
      const vb = svg.viewBox.baseVal;
      const SCALE = 2, M = 20, titleH = config.title ? 34 : 0;
      const copy = svg.cloneNode(true);
      copy.setAttribute("xmlns", SVG_NS);
      copy.setAttribute("width", vb.width);
      copy.setAttribute("height", vb.height);
      copy.removeAttribute("style");
      // pictures inside the tree must be inlined to be drawn on a canvas
      for (const image of Array.from(copy.querySelectorAll("image"))) {
        // a page opened straight from the disk (file://) cannot read its pictures this way
        if (location.protocol === "file:") { image.remove(); continue; }
        try {
          const blob = await (await fetch(image.getAttribute("href"))).blob();
          const data = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(blob);
          });
          image.setAttribute("href", data);
        } catch (error) {
          image.remove();
        }
      }
      const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
      const img = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      const width = vb.width + 2 * M, height = vb.height + 2 * M + titleH;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * SCALE);
      canvas.height = Math.round(height * SCALE);
      const ctx = canvas.getContext("2d");
      ctx.scale(SCALE, SCALE);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      if (config.title) {
        ctx.fillStyle = "#111827";
        ctx.font = "bold 20px " + FONT;
        ctx.textBaseline = "middle";
        ctx.fillText(config.title, M, M + 12);
      }
      ctx.drawImage(img, M, M + titleH, vb.width, vb.height);
      const name = (config.title || "identification key").toLowerCase()
        .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "key";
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
        console.error("dichotomouskey: could not save the picture", error);
        setFeedback("Sorry, the picture could not be saved in this browser.", "bad");
      }).finally(() => { btnPng.disabled = false; });
    });

    /* ----- Print: just this block ----- */
    function startPrintMode() {
      if (document.body.classList.contains("dkey-printing")) return;
      const marker = document.createComment("dichotomouskey");
      root.parentNode.insertBefore(marker, root);
      const host = el("div", "dkey-print-host");
      document.body.appendChild(host);
      host.appendChild(root);
      document.body.classList.add("dkey-printing");
      root._dkeyEndPrint = () => {
        if (!marker.parentNode) return;
        marker.parentNode.insertBefore(root, marker);
        marker.remove();
        host.remove();
        document.body.classList.remove("dkey-printing");
        window.removeEventListener("afterprint", root._dkeyEndPrint);
      };
      window.addEventListener("afterprint", root._dkeyEndPrint);
    }
    btnPrint.addEventListener("click", () => {
      startPrintMode();
      window.print();
    });
    root._dkeyStartPrint = startPrintMode;   // used by tests
    root._dkeyState = state;                 // used by tests

    render();
  }

  function initAll() {
    document.querySelectorAll(".dkey-block").forEach(root => {
      if (root.dataset.dkeyReady) return;
      root.dataset.dkeyReady = "true";
      initBlock(root);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();

;/* ---------- Large picture view ----------
   Clicking (or pressing Enter on) any picture in a key opens it large in an
   overlay. Click anywhere, press Escape or press Close to shut it. Runs in
   the capture phase so a click on a picture in the tree does not also move
   along the key. */
(function () {
  "use strict";
  const PICTURES = ".dkey-block img.dkey-zoomable, .dkey-block image.dkey-zoomable";
  let overlay = null, lastFocus = null;

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    document.removeEventListener("keydown", onKey, true);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(event) {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
  }

  function open(picture) {
    close();
    const isSvg = picture.tagName.toLowerCase() === "image";
    const src = isSvg ? (picture.getAttribute("href") || picture.getAttribute("xlink:href")) : picture.currentSrc || picture.src;
    if (!src) return;
    const caption = isSvg ? picture.getAttribute("data-caption") || "" : picture.alt || "";
    lastFocus = document.activeElement;

    overlay = document.createElement("div");
    overlay.className = "dkey-lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", caption ? "Large picture: " + caption : "Large picture");
    const figure = document.createElement("figure");
    figure.className = "dkey-lightbox-figure";
    const img = document.createElement("img");
    img.src = src;
    img.alt = caption;
    figure.appendChild(img);
    if (caption) {
      const cap = document.createElement("figcaption");
      cap.textContent = caption;
      figure.appendChild(cap);
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dkey-lightbox-close";
    btn.textContent = "Close ✕";
    overlay.append(btn, figure);
    overlay.addEventListener("click", close);

    // in native full screen only the full-screen element is visible
    const host = document.fullscreenElement || document.webkitFullscreenElement || document.body;
    host.appendChild(overlay);
    document.addEventListener("keydown", onKey, true);
    btn.focus();
  }

  document.addEventListener("click", event => {
    const picture = event.target.closest && event.target.closest(PICTURES);
    if (!picture || picture.closest(".dkey-printsheet")) return;
    event.preventDefault();
    event.stopPropagation();
    open(picture);
  }, true);
  document.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const picture = event.target.closest && event.target.closest(PICTURES);
    if (!picture) return;
    event.preventDefault();
    event.stopPropagation();
    open(picture);
  }, true);
})();

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each dichotomouskey block. In full screen
   the block fills the screen and the A− / A+ buttons make everything bigger
   for the board. */
(function () {
  "use strict";
  const PREFIX = "dkey";
  const SELECTOR = ".dkey-block";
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
