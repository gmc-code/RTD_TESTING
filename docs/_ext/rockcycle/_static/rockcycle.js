/* rockcycle - interactive Year 7-9 rock cycle, magma cooling and rock ID labs.
   Modes:
     sandbox  Rock Cycle Sandbox: apply geological processes and trace the pathway
     cooling  Magma Cooling Lab: cooling rate vs crystal size, live crystal growth
     rockid   Virtual Rock ID Lab: inspect and test unknown samples to classify them
*/
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* =====================================================================
     Small helpers
     ===================================================================== */

  function htmlEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function btn(text, cls) {
    const b = htmlEl("button", "rc-btn" + (cls ? " " + cls : ""), text);
    b.type = "button";
    return b;
  }

  function decodeConfig(b64) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder("utf-8").decode(bytes));
  }

  // Tells an enclosing activitygroup that the activity is finished, so it can
  // unlock its questions. how = "check" (all correct) or "answer" (shown).
  function notifyGroup(root, how, correct) {
    root.dispatchEvent(new CustomEvent("activitygroup:complete",
      { bubbles: true, detail: { how: how, correct: !!correct, activity: "rockcycle" } }));
  }

  function addFullscreen(root, bar) {
    if (!document.fullscreenEnabled || !root.requestFullscreen) return;
    const fsBtn = btn("⛶ Full screen", "rc-btn-ghost");
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement === root) {
        document.exitFullscreen().catch(() => {});
      } else if (root.requestFullscreen) {
        root.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === root;
      root.classList.toggle("rc-is-fullscreen", on);
      fsBtn.textContent = on ? "✕ Exit full screen" : "⛶ Full screen";
    });
    bar.appendChild(fsBtn);
  }

  function setFeedback(el, kind, text) {
    if (!el.hasAttribute("role")) {
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
    }
    el.className = "rc-feedback" + (kind ? " rc-fb-" + kind : "");
    el.textContent = text || "";
    el.style.display = text ? "" : "none";
  }

  function debounce(fn, wait) {
    let t = null;
    return function () {
      if (t) clearTimeout(t);
      t = setTimeout(() => { t = null; fn(); }, wait);
    };
  }

  function header(root, config) {
    if (config.title) root.appendChild(htmlEl("div", "rc-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "rc-text", config.text));
  }

  // Seeded random numbers, so a sample always looks the same.
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function hexRgb(hex) {
    const h = hex.replace("#", "");
    const f = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
    return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  }

  function shade(hex, f) {
    const c = hexRgb(hex).map(v => f >= 0 ? v + (255 - v) * f : v * (1 + f));
    return "rgb(" + c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(",") + ")";
  }

  function mixRgb(a, b, t) {
    return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
  }

  function pick(list, R) {
    let total = 0;
    list.forEach(x => { total += x[1]; });
    let r = R() * total;
    for (const x of list) {
      r -= x[1];
      if (r <= 0) return x[0];
    }
    return list[list.length - 1][0];
  }

  // Canvas at the device's pixel ratio, drawn in CSS pixels.
  function hiCanvas(canvas, w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  /* =====================================================================
     Rock data
     ===================================================================== */

  const TYPE_INFO = {
    igneous: { label: "Igneous", colour: "#b91c1c", fill: "#fef2f2" },
    sedimentary: { label: "Sedimentary", colour: "#b45309", fill: "#fffbeb" },
    metamorphic: { label: "Metamorphic", colour: "#6d28d9", fill: "#f5f3ff" },
    magma: { label: "Magma", colour: "#ea580c", fill: "#fff7ed" },
    sediment: { label: "Sediment", colour: "#a16207", fill: "#fefce8" },
  };

  const LAYERS = {
    none: "No layers or bands can be seen.",
    beds: "Layers (beds) of sand-sized grains can be seen.",
    thin: "Very thin, flat layers. It is soft and crumbles or flakes along the layers.",
    pebbles: "No clear layers. Rounded pebbles are stuck together in a sandy matrix.",
    cleavage: "No sediment layers, but it splits into flat, smooth, thin sheets (slaty cleavage).",
    foliation: "Wavy, shiny layers of flat, platy mineral crystals (foliation).",
    banding: "Alternating light and dark bands of minerals (banding).",
  };

  const FELSIC_MIN = [["#eab3a0", 0.35], ["#e7e5e4", 0.3], ["#a8a29e", 0.2], ["#1c1917", 0.15]];
  const MAFIC_MIN = [["#2b302a", 0.4], ["#e5e2da", 0.35], ["#4d5a3a", 0.15], ["#111111", 0.1]];

  const ROCKS = {
    granite: {
      name: "Granite", type: "igneous", setting: "intrusive", comp: "felsic",
      tex: "crystals", p: { base: "#b9b4ae", minerals: FELSIC_MIN, size: 9, aspect: 1.6 },
      desc: "Light-coloured, coarse-grained rock made of large interlocking crystals of quartz, feldspar and mica.",
      formed: "Felsic magma cooled slowly, deep underground.",
      lens: "Large interlocking crystals (2–10 mm) of pink, white, grey and black minerals.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Large interlocking crystals and no layers point to a slowly cooled igneous rock. It is light-coloured.",
    },
    microgranite: {
      name: "Microgranite", type: "igneous", setting: "intrusive", comp: "felsic",
      tex: "crystals", p: { base: "#b9b4ae", minerals: FELSIC_MIN, size: 4, aspect: 1.6 },
      desc: "Light-coloured, medium-grained rock with the same minerals as granite, but smaller crystals.",
      formed: "Felsic magma cooled in a dyke or sill a few hundred metres underground.",
      lens: "Small interlocking crystals (about 1 mm) of pink, white and black minerals.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Small interlocking crystals and no layers point to an igneous rock that cooled at a medium rate.",
    },
    rhyolite: {
      name: "Rhyolite", type: "igneous", setting: "extrusive", comp: "felsic",
      tex: "fine", p: { base: "#c7a99a", minerals: [["#e9d5c9", 0.4], ["#8d6e63", 0.3], ["#f5f5f4", 0.2], ["#3f3f46", 0.1]] },
      desc: "Pale pink or grey, fine-grained volcanic rock with the same minerals as granite.",
      formed: "Felsic lava cooled quickly at the Earth's surface.",
      lens: "Crystals too small to see clearly, even with a hand lens. Pale pinkish-grey.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Tiny crystals, a pale colour and no layers point to an igneous rock that cooled quickly at the surface.",
    },
    obsidian: {
      name: "Obsidian", type: "igneous", setting: "extrusive", comp: "felsic",
      tex: "glassy", p: {},
      desc: "Black, shiny volcanic glass with no crystals. It breaks with sharp, curved edges.",
      formed: "Felsic lava cooled so quickly that no crystals had time to form.",
      lens: "No crystals at all – smooth and glassy, with curved (conchoidal) ridges where it broke.",
      layers: "none", fossils: false, hardness: 5.5, fizz: false, floats: false,
      hint: "A glassy look with no crystals means the lava cooled almost instantly.",
    },
    pumice: {
      name: "Pumice", type: "igneous", setting: "extrusive", comp: "felsic",
      tex: "vesicular", p: { base: "#dcd7ce", hole: "#8a847a", elong: 2.2, holes: 22, hs: 0.45 },
      desc: "Very light, pale grey frothy volcanic glass full of gas holes (vesicles).",
      formed: "Gas-rich felsic lava frothed up and cooled almost instantly.",
      lens: "Thousands of small gas holes (vesicles) separated by thin walls of glass. No crystals.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: true,
      hint: "Gas holes and the float test point to a frothy volcanic rock.",
    },
    gabbro: {
      name: "Gabbro", type: "igneous", setting: "intrusive", comp: "mafic",
      tex: "crystals", p: { base: "#3f3f3a", minerals: MAFIC_MIN, size: 8, aspect: 2 },
      desc: "Dark, coarse-grained rock with large interlocking crystals of pyroxene and feldspar.",
      formed: "Mafic magma cooled slowly, deep underground.",
      lens: "Large interlocking crystals of black-green and white minerals.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Large interlocking crystals and no layers point to a slowly cooled igneous rock. It is dark-coloured.",
    },
    dolerite: {
      name: "Dolerite", type: "igneous", setting: "intrusive", comp: "mafic",
      tex: "crystals", p: { base: "#3f3f3a", minerals: MAFIC_MIN, size: 3.5, aspect: 2 },
      desc: "Dark, medium-grained rock with the same minerals as basalt. Tasmania's sea cliffs are made of it.",
      formed: "Mafic magma cooled in a dyke or sill underground.",
      lens: "Small interlocking crystals (about 1 mm) of dark green-black and white minerals.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Small interlocking dark and white crystals point to an igneous rock that cooled at a medium rate.",
    },
    basalt: {
      name: "Basalt", type: "igneous", setting: "extrusive", comp: "mafic",
      tex: "fine", p: { base: "#3a3b3d", minerals: [["#1f2022", 0.5], ["#5a5c60", 0.3], ["#8a8d91", 0.2]] },
      desc: "Dark grey to black, fine-grained volcanic rock. Most of the ocean floor is basalt.",
      formed: "Mafic lava cooled quickly at the Earth's surface.",
      lens: "Crystals too small to see clearly, even with a hand lens. Dark grey to black.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "A dark rock with tiny crystals, no layers, and too hard to scratch with a nail points to a quickly cooled igneous rock.",
    },
    scoria: {
      name: "Scoria", type: "igneous", setting: "extrusive", comp: "mafic",
      tex: "vesicular", p: { base: "#5a2a20", hole: "#160b08", elong: 1, holes: 140, hs: 1 },
      desc: "Dark red-brown to black volcanic rock full of large gas holes.",
      formed: "Gas-rich mafic lava cooled quickly at the surface, trapping bubbles.",
      lens: "Many large, round gas holes (vesicles) in dark red-black rock.",
      layers: "none", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Gas holes mean a volcanic rock, but this one is dark and sinks, unlike pumice.",
    },
    sandstone: {
      name: "Sandstone", type: "sedimentary", comp: "felsic",
      tex: "layered", p: { colours: [["#d9b77e", 0.4], ["#e3c896", 0.35], ["#c9a065", 0.25]], band: 14, grains: 0.12, grain: 1.3 },
      desc: "Sand-sized grains (mostly quartz) cemented together, often in visible layers.",
      formed: "Sand was deposited by rivers, beaches or wind, then compacted and cemented.",
      lens: "Rounded sand grains (about 0.5 mm) stuck together. Grains rub off on a finger.",
      layers: "beds", fossils: false, hardness: 4, fizz: false, floats: false,
      hint: "Rounded grains in layers point to rock made from compacted sediment.",
    },
    shale: {
      name: "Shale", type: "sedimentary", comp: "felsic",
      tex: "layered", p: { colours: [["#5f6367", 0.4], ["#6d7175", 0.35], ["#54585c", 0.25]], band: 4, grains: 0.03, grain: 0.6, lines: true },
      desc: "Soft, grey rock made of compacted mud and clay, splitting into thin layers.",
      formed: "Mud settled in calm water, then was compacted and cemented.",
      lens: "Grains far too small to see. Smells earthy when breathed on.",
      layers: "thin", fossils: false, hardness: 3, fizz: false, floats: false,
      hint: "Thin layers that crumble and a soft surface point to compacted mud.",
    },
    conglomerate: {
      name: "Conglomerate", type: "sedimentary", comp: "felsic",
      tex: "conglomerate", p: {},
      desc: "Rounded pebbles cemented together in a matrix of sand.",
      formed: "Pebbles were rounded and dumped by fast rivers, then buried and cemented.",
      lens: "Rounded pebbles (5–50 mm) of different rocks, with sand grains between them.",
      layers: "pebbles", fossils: false, hardness: 4, fizz: false, floats: false,
      hint: "Rounded pebbles stuck together are pieces of older rocks: rock made from sediment.",
    },
    limestone: {
      name: "Limestone", type: "sedimentary", comp: "felsic",
      tex: "limestone", p: {},
      desc: "Cream to grey rock made mostly of calcite (calcium carbonate), often with fossil shells.",
      formed: "Shells and skeletons of sea creatures built up in a warm, shallow sea and were cemented.",
      lens: "Dull, fine-grained surface with fragments of fossil shells.",
      layers: "beds", fossils: true, hardness: 3, fizz: true, floats: false,
      hint: "Fossils and fizzing with acid point to a rock made from shells.",
    },
    slate: {
      name: "Slate", type: "metamorphic", comp: "felsic",
      tex: "slate", p: {},
      desc: "Dark grey, fine-grained rock that splits into smooth, flat sheets. Used for roof tiles.",
      formed: "Shale was squeezed and heated (low-grade metamorphism).",
      lens: "Grains too small to see. Smooth, slightly shiny, flat surfaces.",
      layers: "cleavage", fossils: false, hardness: 4, fizz: false, floats: false,
      hint: "Like shale but harder, and it splits into smooth sheets: shale changed by heat and pressure.",
    },
    schist: {
      name: "Schist", type: "metamorphic", comp: "felsic",
      tex: "schist", p: {},
      desc: "Sparkly rock with wavy layers of flat mica crystals. It may contain red garnets.",
      formed: "Slate or other rocks were heated and squeezed further (medium-grade metamorphism).",
      lens: "Shiny, flat mica crystals lined up in wavy layers. A few small red garnet crystals.",
      layers: "foliation", fossils: false, hardness: 4, fizz: false, floats: false,
      hint: "Crystals lined up in shiny wavy layers show the rock was squeezed while hot.",
    },
    gneiss: {
      name: "Gneiss", type: "metamorphic", comp: "felsic",
      tex: "gneiss", p: {},
      desc: "Hard, coarse-grained rock with light and dark minerals in wavy bands.",
      formed: "Schist or granite was heated and squeezed even more (high-grade metamorphism).",
      lens: "Interlocking crystals sorted into separate light (pink, white) and dark (black) bands.",
      layers: "banding", fossils: false, hardness: 6, fizz: false, floats: false,
      hint: "Interlocking crystals like granite, but sorted into bands: changed by great heat and pressure.",
    },
    marble: {
      name: "Marble", type: "metamorphic", comp: "felsic",
      tex: "marble", p: {},
      desc: "White to grey rock of interlocking calcite crystals, often with coloured veins.",
      formed: "Limestone was heated and squeezed, so its calcite recrystallised.",
      lens: "Sugary, sparkling interlocking calcite crystals. No fossils left.",
      layers: "none", fossils: false, hardness: 3, fizz: true, floats: false,
      hint: "It fizzes like limestone, but has sparkling interlocking crystals and no fossils.",
    },
    quartzite: {
      name: "Quartzite", type: "metamorphic", comp: "felsic",
      tex: "quartzite", p: {},
      desc: "Very hard, pale rock of tightly interlocking quartz crystals.",
      formed: "Sandstone was heated and squeezed, so its quartz grains fused together.",
      lens: "Sugary, tightly interlocking quartz crystals. Grains do not rub off.",
      layers: "none", fossils: false, hardness: 7, fizz: false, floats: false,
      hint: "Like sandstone, but much harder, with interlocking crystals instead of loose grains.",
    },
  };

  const TYPE_ORDER = ["igneous", "sedimentary", "metamorphic"];

  /* =====================================================================
     Rock texture painter
     ===================================================================== */

  function polyPath(ctx, x, y, r, R, sides, aspect, rot) {
    ctx.beginPath();
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2 + (R() - 0.5) * 0.6;
      const rr = r * (0.7 + R() * 0.45);
      const lx = Math.cos(a) * rr * aspect, ly = Math.sin(a) * rr;
      const px = x + lx * c - ly * s, py = y + lx * s + ly * c;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function specks(ctx, w, h, R, s, colours, density, size) {
    const n = Math.round(w * h * density);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = pick(colours, R);
      const r = (0.4 + R() * 0.8) * size * s;
      ctx.beginPath();
      ctx.arc(R() * w, R() * h, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintCrystals(ctx, w, h, R, s, p) {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, w, h);
    const size = p.size * s;
    const n = Math.ceil((w * h) / (size * size) * 1.5);
    for (let i = 0; i < n; i++) {
      const col = pick(p.minerals, R);
      ctx.fillStyle = shade(col, (R() - 0.5) * 0.25);
      polyPath(ctx, R() * w, R() * h, size * (0.55 + R() * 0.6), R,
        5 + Math.floor(R() * 3), 1 + R() * ((p.aspect || 1.2) - 1), R() * Math.PI);
      ctx.fill();
      ctx.strokeStyle = p.stroke || "rgba(0,0,0,0.28)";
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
  }

  function paintFine(ctx, w, h, R, s, p) {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, w, h);
    specks(ctx, w, h, R, s, p.minerals, 0.35 / (s * s), 1.1);
  }

  function paintGlassy(ctx, w, h, R, s) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#26262c");
    g.addColorStop(0.5, "#0b0b0d");
    g.addColorStop(1, "#1b1b20");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let k = 0; k < 9; k++) {
      const cx = R() * w, cy = R() * h, r = (20 + R() * 60) * s;
      const a0 = R() * Math.PI * 2;
      for (let j = 0; j < 4; j++) {
        ctx.strokeStyle = "rgba(255,255,255," + (0.05 + R() * 0.1) + ")";
        ctx.lineWidth = (1 + R() * 1.5) * s;
        ctx.beginPath();
        ctx.arc(cx, cy, r + j * 6 * s, a0, a0 + 0.8 + R() * 1.2);
        ctx.stroke();
      }
    }
    const hl = ctx.createRadialGradient(w * 0.3, h * 0.3, 0, w * 0.3, h * 0.3, w * 0.35);
    hl.addColorStop(0, "rgba(255,255,255,0.22)");
    hl.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hl;
    ctx.fillRect(0, 0, w, h);
  }

  function paintVesicular(ctx, w, h, R, s, p) {
    ctx.fillStyle = p.base;
    ctx.fillRect(0, 0, w, h);
    specks(ctx, w, h, R, s, [[shade(p.base, 0.15), 1], [shade(p.base, -0.2), 1]], 0.08 / (s * s), 1);
    const n = Math.round((w * h) / (p.holes * s * s));
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h;
      const ry = (1.2 + R() * 3.5) * s * (p.hs || 1) * (p.elong > 1 ? 0.8 : 1.3);
      const rx = ry * (p.elong > 1 ? p.elong * (0.8 + R() * 0.8) : 0.8 + R() * 0.5);
      ctx.fillStyle = p.hole;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, p.elong > 1 ? 0.15 : R() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shade(p.base, 0.25);
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.ellipse(x, y + 0.6 * s, rx, ry, p.elong > 1 ? 0.15 : 0, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  function wavyBands(ctx, w, h, R, s, colours, band, amp) {
    const bounds = [];
    let y = -band * s;
    while (y < h + band * s) {
      bounds.push({ y: y, ph: R() * 6.28, f: (0.01 + R() * 0.02) / s, a: amp * s * (0.4 + R() * 0.8) });
      y += band * s * (0.5 + R());
    }
    const yAt = (b, x) => b.y + Math.sin(x * b.f + b.ph) * b.a;
    for (let i = 0; i < bounds.length - 1; i++) {
      ctx.fillStyle = shade(pick(colours, R), (R() - 0.5) * 0.12);
      ctx.beginPath();
      for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, yAt(bounds[i], x));
      for (let x = w + 8; x >= -8; x -= 8) ctx.lineTo(x, yAt(bounds[i + 1], x) + 1);
      ctx.closePath();
      ctx.fill();
    }
    return { bounds, yAt };
  }

  function paintLayered(ctx, w, h, R, s, p) {
    ctx.fillStyle = p.colours[0][0];
    ctx.fillRect(0, 0, w, h);
    const b = wavyBands(ctx, w, h, R, s, p.colours, p.band, p.band * 0.15);
    if (p.lines) {
      b.bounds.forEach(bd => {
        ctx.strokeStyle = "rgba(20,20,25,0.35)";
        ctx.lineWidth = 0.6 * s;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) ctx.lineTo(x, b.yAt(bd, x));
        ctx.stroke();
      });
    }
    const gcol = p.colours.map(c => [shade(c[0], 0.25), 1]).concat(p.colours.map(c => [shade(c[0], -0.25), 1]));
    specks(ctx, w, h, R, s, gcol, p.grains / (s * s), p.grain);
  }

  function paintConglomerate(ctx, w, h, R, s) {
    ctx.fillStyle = "#c9a46b";
    ctx.fillRect(0, 0, w, h);
    specks(ctx, w, h, R, s, [["#e0c391", 1], ["#a88550", 1], ["#efe3c8", 0.5]], 0.12 / (s * s), 1.1);
    const cols = ["#8b8f94", "#d6c3a5", "#6b4f3a", "#e8e2d6", "#a8a29e", "#5f6b73", "#9a5a43"];
    const n = Math.max(6, Math.round((w * h) / (600 * s * s)));
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, rx = (5 + R() * 12) * s, ry = rx * (0.55 + R() * 0.4);
      const c = cols[Math.floor(R() * cols.length)];
      const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 1, x, y, rx);
      g.addColorStop(0, shade(c, 0.35));
      g.addColorStop(1, shade(c, -0.25));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, R() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  function paintLimestone(ctx, w, h, R, s) {
    ctx.fillStyle = "#e5d9bd";
    ctx.fillRect(0, 0, w, h);
    wavyBands(ctx, w, h, R, s, [["#e5d9bd", 1], ["#ddd0b1", 1], ["#ebe1c9", 1]], 26, 2);
    specks(ctx, w, h, R, s, [["#cfc19f", 1], ["#f3ecdc", 1], ["#b8a98a", 0.4]], 0.18 / (s * s), 0.9);
    const n = Math.max(3, Math.round((w * h) / (2200 * s * s)));
    ctx.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, r = (6 + R() * 8) * s, rot = R() * Math.PI * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = "#8a7350";
      ctx.lineWidth = 0.9 * s;
      const kind = R();
      if (kind < 0.55) {
        // Fan-shaped shell with ribs
        ctx.fillStyle = "#f1e8d2";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, Math.PI * 1.1, Math.PI * 1.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        for (let k = 1; k < 7; k++) {
          const a = Math.PI * 1.1 + (k / 7) * Math.PI * 0.8;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.stroke();
        }
      } else if (kind < 0.8) {
        // Coiled shell
        ctx.beginPath();
        for (let t = 0; t < 14; t += 0.2) {
          const rr = (r / 14) * t;
          ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
        }
        ctx.stroke();
      } else {
        // Crinoid stem disc
        ctx.fillStyle = "#efe5cd";
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function paintMarble(ctx, w, h, R, s) {
    paintCrystals(ctx, w, h, R, s, {
      base: "#f1f1ef", size: 4, stroke: "rgba(120,120,130,0.18)",
      minerals: [["#fbfbfa", 0.5], ["#ecebe8", 0.3], ["#e2e3e5", 0.2]], aspect: 1.1,
    });
    ctx.lineCap = "round";
    for (let k = 0; k < 5; k++) {
      ctx.strokeStyle = "rgba(95,105,120," + (0.2 + R() * 0.3) + ")";
      ctx.lineWidth = (0.6 + R() * 2.2) * s;
      ctx.beginPath();
      let x = R() * w, y = 0;
      ctx.moveTo(x, y);
      while (y < h) {
        const nx = x + (R() - 0.5) * 40 * s, ny = y + (10 + R() * 25) * s;
        ctx.quadraticCurveTo(x + (R() - 0.5) * 30 * s, (y + ny) / 2, nx, ny);
        x = nx;
        y = ny;
      }
      ctx.stroke();
    }
    specks(ctx, w, h, R, s, [["rgba(255,255,255,0.9)", 1]], 0.02 / (s * s), 0.6);
  }

  function paintSlate(ctx, w, h, R, s) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#4b5563");
    g.addColorStop(1, "#353c48");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const slope = -0.12;
    for (let y = -w * 0.2; y < h + w * 0.2; y += (2 + R() * 5) * s) {
      ctx.strokeStyle = R() < 0.7 ? "rgba(255,255,255," + (0.04 + R() * 0.08) + ")" : "rgba(0,0,0,0.25)";
      ctx.lineWidth = (0.5 + R()) * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + w * slope);
      ctx.stroke();
    }
  }

  function paintSchist(ctx, w, h, R, s) {
    ctx.fillStyle = "#7b8087";
    ctx.fillRect(0, 0, w, h);
    for (let y = -10; y < h + 10; y += (1.5 + R() * 2.5) * s) {
      const ph = R() * 6.28, f = 0.03 / s, a = (3 + R() * 3) * s;
      ctx.strokeStyle = R() < 0.6 ? "rgba(226,229,234," + (0.35 + R() * 0.4) + ")" : "rgba(35,35,40,0.45)";
      ctx.lineWidth = (0.6 + R() * 1.2) * s;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 4) ctx.lineTo(x, y + Math.sin(x * f + ph) * a + Math.sin(x * f * 0.3) * a);
      ctx.stroke();
    }
    specks(ctx, w, h, R, s, [["rgba(255,255,255,0.95)", 1], ["rgba(230,230,200,0.8)", 0.5]], 0.05 / (s * s), 0.7);
    const n = Math.max(2, Math.round((w * h) / (3500 * s * s)));
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, r = (1.8 + R() * 2.5) * s;
      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,180,180,0.6)";
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function paintGneiss(ctx, w, h, R, s) {
    ctx.fillStyle = "#2a2f38";
    ctx.fillRect(0, 0, w, h);
    const light = [["#f2e3dc", 0.4], ["#e9b8a8", 0.3], ["#fafafa", 0.2], ["#d4d4d4", 0.1]];
    const dark = [["#1f2937", 0.5], ["#374151", 0.3], ["#111827", 0.2]];
    const band = 13 * s, ph = R() * 6.28;
    const size = 4.5 * s;
    const n = Math.ceil((w * h) / (size * size) * 1.6);
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h;
      const yy = y + Math.sin(x * 0.022 / s + ph) * 9 * s + Math.sin(x * 0.007 / s) * 6 * s;
      const isLight = (Math.floor(yy / band) % 2 === 0) !== (R() < 0.08);
      ctx.fillStyle = shade(pick(isLight ? light : dark, R), (R() - 0.5) * 0.2);
      polyPath(ctx, x, y, size * (0.6 + R() * 0.5), R, 5 + Math.floor(R() * 3), 1.3 + R() * 0.6, -0.1 + R() * 0.2);
      ctx.fill();
    }
  }

  function paintQuartzite(ctx, w, h, R, s) {
    paintCrystals(ctx, w, h, R, s, {
      base: "#e7dcd5", size: 3.5, aspect: 1.15, stroke: "rgba(120,90,80,0.2)",
      minerals: [["#f1e7e1", 0.5], ["#e9d6cf", 0.3], ["#fafafa", 0.2]],
    });
  }

  function paintMagma(ctx, w, h, R, s) {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 2, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    g.addColorStop(0, "#fff3b0");
    g.addColorStop(0.3, "#ffb020");
    g.addColorStop(0.65, "#f25c05");
    g.addColorStop(1, "#7a1d00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const n = Math.round((w * h) / (900 * s * s));
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h;
      const d = Math.hypot(x - w / 2, y - h / 2) / (Math.max(w, h) / 2);
      if (d < 0.35) continue;
      ctx.fillStyle = "rgba(45,12,2," + Math.min(0.85, d * 0.8) + ")";
      polyPath(ctx, x, y, (6 + R() * 10) * s, R, 6, 1.3, R() * 3);
      ctx.fill();
    }
  }

  function paintSediment(ctx, w, h, R, s) {
    ctx.fillStyle = "#e8d6ae";
    ctx.fillRect(0, 0, w, h);
    const cols = [["#d8b77a", 3], ["#b08d57", 2], ["#f4ead4", 2], ["#8b8f94", 1], ["#e3a98f", 1], ["#2d2d2d", 0.5]];
    const n = Math.round((w * h) / (9 * s * s));
    for (let i = 0; i < n; i++) {
      const c = pick(cols, R);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(R() * w, R() * h, (1.2 + R() * 2.8) * s, (1 + R() * 2.2) * s, R() * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.15)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
  }

  const PAINTERS = {
    crystals: paintCrystals, fine: paintFine, glassy: paintGlassy, vesicular: paintVesicular,
    layered: paintLayered, conglomerate: paintConglomerate, limestone: paintLimestone,
    marble: paintMarble, slate: paintSlate, schist: paintSchist, gneiss: paintGneiss,
    quartzite: paintQuartzite, magma: paintMagma, sediment: paintSediment,
  };

  function paintTexture(ctx, key, w, h, seed, scale) {
    const R = rng(seed);
    const rock = ROCKS[key];
    const tex = rock ? rock.tex : key;
    PAINTERS[tex](ctx, w, h, R, scale || 1, rock ? rock.p : {});
  }

  function blobPath(ctx, cx, cy, rx, ry, R) {
    const n = 13, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 0.84 + R() * 0.2;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const p0 = pts[i % n], p1 = pts[(i + 1) % n];
      const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.quadraticCurveTo(p0[0], p0[1], mx, my);
    }
    ctx.closePath();
  }

  function moundPath(ctx, w, h) {
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.86);
    ctx.bezierCurveTo(w * 0.25, h * 0.2, w * 0.75, h * 0.12, w * 0.94, h * 0.86);
    ctx.closePath();
  }

  // Draws a hand specimen (or a pile of sediment / pool of magma) in a w x h box.
  function drawSpecimen(ctx, key, w, h, seed, noBackground) {
    const R = rng(seed + 17);
    if (!noBackground) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(15,23,42,0.18)";
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.88, w * 0.38, h * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    if (key === "sediment") moundPath(ctx, w, h);
    else blobPath(ctx, w / 2, h * 0.47, w * 0.43, h * 0.4, R);
    if (key === "magma") {
      ctx.shadowColor = "rgba(255,120,0,0.8)";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#f25c05";
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.clip();
    paintTexture(ctx, key, w, h, seed, Math.max(0.6, w / 360));
    if (key !== "magma") {
      const g = ctx.createLinearGradient(0, 0, w * 0.8, h);
      g.addColorStop(0, "rgba(255,255,255,0.28)");
      g.addColorStop(0.5, "rgba(255,255,255,0)");
      g.addColorStop(1, "rgba(0,0,0,0.32)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
    ctx.save();
    if (key === "sediment") moundPath(ctx, w, h);
    else blobPath(ctx, w / 2, h * 0.47, w * 0.43, h * 0.4, rng(seed + 17));
    ctx.strokeStyle = "rgba(15,23,42,0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function typeOf(key) {
    if (key === "magma" || key === "sediment") return key;
    return ROCKS[key].type;
  }

  function typePill(type) {
    const info = TYPE_INFO[type];
    const pill = htmlEl("span", "rc-pill", info.label);
    pill.style.background = info.fill;
    pill.style.borderColor = info.colour;
    pill.style.color = info.colour;
    return pill;
  }

  /* =====================================================================
     MODE 1: ROCK CYCLE SANDBOX
     ===================================================================== */

  const PROCESSES = [
    { id: "weather", label: "Weathering & erosion", icon: "🌧️", colour: "#0284c7" },
    { id: "deposit", label: "Deposition, compaction & cementation", icon: "⬇️", colour: "#ca8a04" },
    { id: "heat", label: "Heat & pressure", icon: "🔥", colour: "#7c3aed" },
    { id: "melt", label: "Melting", icon: "🌋", colour: "#dc2626" },
    { id: "cool", label: "Cooling & crystallising", icon: "❄️", colour: "#0d9488" },
  ];
  const PROC = {};
  PROCESSES.forEach(p => { PROC[p.id] = p; });

  const DEPOSIT_CHOICES = [
    { id: "sand", label: "Sand settles in a river, on a beach or in desert dunes", rock: "sandstone" },
    { id: "mud", label: "Fine mud and clay settle slowly in calm, deep water", rock: "shale" },
    { id: "pebbles", label: "Rounded pebbles are dumped by a fast-flowing river", rock: "conglomerate" },
    { id: "shells", label: "Shells and skeletons of sea creatures pile up in a warm, shallow sea", rock: "limestone" },
  ];

  const COOL_CHOICES = {
    felsic: [
      { id: "glass", label: "Lava is chilled almost instantly (minutes)", rock: "obsidian", time: "minutes to an hour" },
      { id: "gas", label: "Gas-rich lava froths up and is chilled almost instantly", rock: "pumice", time: "minutes to an hour" },
      { id: "surface", label: "Lava cools quickly at the surface (hours to years)", rock: "rhyolite", time: "hours to a few years" },
      { id: "shallow", label: "Magma cools in a dyke or sill a few hundred metres down", rock: "microgranite", time: "tens to thousands of years" },
      { id: "deep", label: "Magma cools very slowly in a chamber kilometres underground", rock: "granite", time: "tens of thousands to a million years" },
    ],
    mafic: [
      { id: "gas", label: "Gas-rich lava cools quickly at the surface, trapping bubbles", rock: "scoria", time: "hours to days" },
      { id: "surface", label: "Lava cools quickly at the surface (hours to years)", rock: "basalt", time: "hours to a few years" },
      { id: "shallow", label: "Magma cools in a dyke or sill a few hundred metres down", rock: "dolerite", time: "tens to thousands of years" },
      { id: "deep", label: "Magma cools very slowly in a chamber kilometres underground", rock: "gabbro", time: "tens of thousands to a million years" },
    ],
  };

  // Metamorphic product of each rock under heat & pressure (null = no further change).
  const HEAT = {
    granite: "gneiss", microgranite: "gneiss", gabbro: "gneiss",
    rhyolite: "schist", obsidian: "schist", pumice: "schist",
    basalt: "schist", dolerite: "schist", scoria: "schist",
    sandstone: "quartzite", conglomerate: "quartzite", shale: "slate", limestone: "marble",
    slate: "schist", schist: "gneiss", gneiss: null, marble: "marble", quartzite: "quartzite",
  };

  const NODE_CODE = { magma: "m", igneous: "i", sediment: "s", sedimentary: "r", metamorphic: "t" };

  function stateName(st) {
    if (st.key === "magma") return (st.comp === "mafic" ? "Mafic" : "Felsic") + " magma";
    if (st.key === "sediment") return "Sediment";
    return ROCKS[st.key].name;
  }

  // Applies a process to a state. Returns {error} or {needChoice: [...]} or
  // {next, edge, time, note}.
  function applyProcess(st, procId, choiceId) {
    const cat = typeOf(st.key);
    const name = stateName(st);
    if (procId === "weather") {
      if (cat === "magma") return { error: "Magma is molten rock underground – it must cool and crystallise into solid rock before it can be weathered." };
      if (cat === "sediment") return { error: "It is already loose sediment. Weathering breaks solid rock into sediment." };
      const deep = cat === "metamorphic" || (ROCKS[st.key].setting === "intrusive");
      return {
        next: { key: "sediment", comp: "felsic", from: st.key },
        edge: NODE_CODE[cat] + "-s",
        time: "hundreds to millions of years",
        note: (deep ? "Uplift and erosion of the rocks above first brought the " + name.toLowerCase() + " to the surface. " : "")
          + "Wind, water and ice broke it into small pieces and carried them away.",
      };
    }
    if (procId === "deposit") {
      if (cat !== "sediment") {
        return { error: cat === "magma"
          ? "Magma is molten. Only loose sediment can be deposited, compacted and cemented."
          : name + " is already solid rock. It must be weathered and eroded into sediment first." };
      }
      if (!choiceId) return { needChoice: DEPOSIT_CHOICES, prompt: "Where does the sediment settle?" };
      const ch = DEPOSIT_CHOICES.find(c => c.id === choiceId);
      return {
        next: { key: ch.rock, comp: "felsic" },
        edge: "s-r",
        time: "thousands to millions of years",
        note: ch.label + ". Layers pile up and squeeze out the water; minerals cement the grains together.",
      };
    }
    if (procId === "heat") {
      if (cat === "magma") return { error: "Magma is already molten. It must cool into solid rock before heat and pressure can change it into metamorphic rock." };
      if (cat === "sediment") return { error: "Loose sediment must be compacted and cemented into sedimentary rock first." };
      const nextKey = HEAT[st.key];
      if (!nextKey) return { error: name + " is already the highest grade of metamorphic rock. Even more heat would melt it – try Melting." };
      const comp = cat === "igneous" ? ROCKS[st.key].comp : st.comp;
      const note = nextKey === st.key
        ? name + " stays " + name.toLowerCase() + " – its crystals just grow a little larger."
        : "Buried deep underground (for example where plates collide), the rock was heated and squeezed but did not melt. Its minerals recrystallised.";
      return { next: { key: nextKey, comp: comp }, edge: NODE_CODE[cat] + "-t", time: "millions of years", note: note };
    }
    if (procId === "melt") {
      if (cat === "magma") return { error: "It is already magma (molten rock)." };
      if (cat === "sediment") return { error: "Loose sediment must become solid rock before it is buried deep enough to melt." };
      const comp = cat === "igneous" ? ROCKS[st.key].comp : st.comp;
      return {
        next: { key: "magma", comp: comp },
        edge: NODE_CODE[cat] + "-m",
        time: "thousands to millions of years",
        note: "Deep underground the temperature rose above about 700–1200 °C and the rock melted into "
          + (comp === "mafic" ? "dark, mafic (iron- and magnesium-rich) magma." : "light, felsic (silica-rich) magma."),
      };
    }
    if (procId === "cool") {
      if (cat !== "magma") return { error: "Only magma (molten rock) can cool and crystallise. " + name + " is already solid." };
      const list = COOL_CHOICES[st.comp] || COOL_CHOICES.felsic;
      if (!choiceId) return { needChoice: list, prompt: "Where and how fast does the " + stateName(st).toLowerCase() + " cool?" };
      const ch = list.find(c => c.id === choiceId);
      const r = ROCKS[ch.rock];
      return {
        next: { key: ch.rock, comp: st.comp },
        edge: "m-i",
        time: ch.time,
        note: ch.label.replace(/ \(.*\)$/, "") + ". It formed " + r.setting + " igneous rock: "
          + (r.setting === "extrusive" ? "fast cooling gives tiny crystals or glass." : "slow cooling gives larger crystals."),
      };
    }
    return { error: "Unknown process." };
  }

  function stateId(st) { return st.key + "|" + (st.key === "magma" || st.key === "sediment" || typeOf(st.key) === "metamorphic" ? st.comp : ""); }

  // Shortest pathway (breadth-first search) from a state to a target rock.
  function shortestPath(start, target) {
    const queue = [{ st: start, path: [] }];
    const seen = new Set([stateId(start)]);
    while (queue.length) {
      const cur = queue.shift();
      if (cur.st.key === target) return cur.path;
      if (cur.path.length > 8) continue;
      for (const p of PROCESSES) {
        let res = applyProcess(cur.st, p.id);
        const tries = res.needChoice ? res.needChoice.map(c => ({ c: c.id, r: applyProcess(cur.st, p.id, c.id) })) : [{ c: null, r: res }];
        for (const t of tries) {
          if (!t.r.next) continue;
          const id = stateId(t.r.next);
          if (seen.has(id)) continue;
          seen.add(id);
          queue.push({ st: t.r.next, path: cur.path.concat([{ proc: p.id, choice: t.c, next: t.r.next }]) });
        }
      }
    }
    return null;
  }

  // Rock cycle diagram layout (viewBox 760 x 430)
  const NODES = {
    s: { x: 380, y: 52, type: "sediment" },
    r: { x: 645, y: 178, type: "sedimentary" },
    t: { x: 560, y: 372, type: "metamorphic" },
    m: { x: 200, y: 372, type: "magma" },
    i: { x: 115, y: 178, type: "igneous" },
  };
  const NODE_W = 150, NODE_H = 56;
  const EDGES = [
    { id: "i-s", from: "i", to: "s", proc: "weather", bend: 30 },
    { id: "s-r", from: "s", to: "r", proc: "deposit", bend: 30 },
    { id: "r-s", from: "r", to: "s", proc: "weather", bend: 30 },
    { id: "r-t", from: "r", to: "t", proc: "heat", bend: 25 },
    { id: "t-m", from: "t", to: "m", proc: "melt", bend: 28 },
    { id: "m-i", from: "m", to: "i", proc: "cool", bend: 28 },
    { id: "i-m", from: "i", to: "m", proc: "melt", bend: 28 },
    { id: "t-s", from: "t", to: "s", proc: "weather", bend: -40 },
    { id: "i-t", from: "i", to: "t", proc: "heat", bend: 40 },
    { id: "r-m", from: "r", to: "m", proc: "melt", bend: 40 },
    { id: "t-t", from: "t", to: "t", proc: "heat", loop: true },
  ];
  const EDGE_LABEL = {
    weather: "Weathering & erosion", deposit: "Compaction & cementation",
    heat: "Heat & pressure", melt: "Melting", cool: "Cooling",
  };

  function trimToBox(cx, cy, dx, dy) {
    const hw = NODE_W / 2 + 5, hh = NODE_H / 2 + 5;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const t = Math.min(Math.abs(ux) > 1e-6 ? hw / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? hh / Math.abs(uy) : 1e9);
    return [cx + ux * t, cy + uy * t];
  }

  function edgeGeometry(e) {
    const a = NODES[e.from], b = NODES[e.to];
    if (e.loop) {
      const x = a.x + NODE_W / 2, y = a.y;
      return {
        d: "M " + (x) + " " + (y - 14) + " C " + (x + 70) + " " + (y - 60) + ", " + (x + 80) + " " + (y + 50) + ", " + (x + 4) + " " + (y + 16),
        lx: x + 52, ly: y + 4,
      };
    }
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    const nx = -dy / len, ny = dx / len;
    const cx = mx + nx * e.bend, cy = my + ny * e.bend;
    const p0 = trimToBox(a.x, a.y, cx - a.x, cy - a.y);
    const p2 = trimToBox(b.x, b.y, cx - b.x, cy - b.y);
    const lx = 0.25 * p0[0] + 0.5 * cx + 0.25 * p2[0];
    const ly = 0.25 * p0[1] + 0.5 * cy + 0.25 * p2[1];
    return { d: "M " + p0[0] + " " + p0[1] + " Q " + cx + " " + cy + " " + p2[0] + " " + p2[1], lx: lx, ly: ly };
  }

  function mountSandbox(root, config) {
    header(root, config);
    const target = config.task === "goal" ? config.target : null;
    const start = { key: config.start || "granite", comp: config.startComp || "felsic" };
    if (target) {
      root.appendChild(htmlEl("div", "rc-goal",
        config.goal || ("Goal: turn the " + stateName(start).toLowerCase() + " into " + ROCKS[target].name.toLowerCase() + ".")));
    }

    let state = { cur: start, steps: [], showAll: false, answered: false, busy: false };
    let ansTimer = null;
    let hoverProc = null;
    function cancelAns() {
      if (ansTimer) { clearTimeout(ansTimer); ansTimer = null; }
      state.busy = false;
    }

    // --- Diagram
    const diagWrap = htmlEl("div", "rc-stage-wrap rc-sb-diagram");
    root.appendChild(diagWrap);
    const svg = svgEl("svg", { viewBox: "0 0 760 430", class: "rc-svg", role: "img", "aria-label": "Rock cycle diagram" }, diagWrap);
    const defs = svgEl("defs", {}, svg);
    const arrowIds = {};
    PROCESSES.concat([{ id: "idle", colour: "#cbd5e1" }]).forEach(p => {
      const id = "rc-arr-" + p.id + "-" + Math.random().toString(36).slice(2, 7);
      arrowIds[p.id] = id;
      const m = svgEl("marker", { id: id, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" }, defs);
      svgEl("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: p.colour }, m);
    });
    const edgeLayer = svgEl("g", {}, svg);
    const labelLayer = svgEl("g", {}, svg);
    const nodeLayer = svgEl("g", {}, svg);

    const edgeEls = {};
    EDGES.forEach(e => {
      const g = edgeGeometry(e);
      const path = svgEl("path", { d: g.d, class: "rc-edge", fill: "none" }, edgeLayer);
      svgEl("title", {}, path).textContent = EDGE_LABEL[e.proc];
      const hit = svgEl("path", { d: g.d, class: "rc-edge-hit", fill: "none" }, edgeLayer);
      const title = svgEl("title", {}, hit);
      title.textContent = EDGE_LABEL[e.proc];
      hit.addEventListener("click", () => {
        if (NODE_CODE[typeOf(state.cur.key)] === e.from) doProcess(e.proc);
      });
      const lg = svgEl("g", { class: "rc-edge-label" }, labelLayer);
      const txt = svgEl("text", { x: g.lx, y: g.ly, "text-anchor": "middle", "dominant-baseline": "middle" }, lg);
      txt.textContent = EDGE_LABEL[e.proc];
      const badge = svgEl("text", { x: g.lx, y: g.ly + 14, "text-anchor": "middle", class: "rc-edge-steps" }, lg);
      edgeEls[e.id] = { e, path, hit, lg, txt, badge };
    });

    const nodeEls = {};
    Object.keys(NODES).forEach(code => {
      const n = NODES[code], info = TYPE_INFO[n.type];
      const g = svgEl("g", { class: "rc-node" }, nodeLayer);
      const rect = svgEl("rect", {
        x: n.x - NODE_W / 2, y: n.y - NODE_H / 2, width: NODE_W, height: NODE_H, rx: 12,
        fill: info.fill, stroke: info.colour, "stroke-width": 2,
      }, g);
      const t1 = svgEl("text", { x: n.x, y: n.y - 6, "text-anchor": "middle", class: "rc-node-title", fill: info.colour }, g);
      t1.textContent = n.type === "sediment" || n.type === "magma" ? info.label : info.label + " rock";
      const t2 = svgEl("text", { x: n.x, y: n.y + 14, "text-anchor": "middle", class: "rc-node-sub" }, g);
      nodeEls[code] = { g, rect, t2, info };
    });

    // --- Process buttons (directly under the diagram)
    const procBar = htmlEl("div", "rc-proc-bar");
    root.appendChild(procBar);
    const choicePanel = htmlEl("div", "rc-choice-panel");
    choicePanel.style.display = "none";
    root.appendChild(choicePanel);

    const layout = htmlEl("div", "rc-sb-layout");
    root.appendChild(layout);

    // --- Specimen panel
    const side = htmlEl("div", "rc-sb-side");
    layout.appendChild(side);
    const specCanvas = htmlEl("canvas", "rc-spec-canvas");
    side.appendChild(specCanvas);
    const specName = htmlEl("div", "rc-spec-name");
    const specType = htmlEl("div", "rc-spec-type");
    const specDesc = htmlEl("div", "rc-spec-desc");
    const specFormed = htmlEl("div", "rc-spec-formed");
    side.append(specName, specType, specDesc, specFormed);

    const procBtns = {};
    PROCESSES.forEach(p => {
      const b = btn("", "rc-proc-btn");
      b.style.setProperty("--rc-proc", p.colour);
      b.append(htmlEl("span", "rc-proc-icon", p.icon), document.createTextNode(p.label));
      b.addEventListener("click", () => doProcess(p.id));
      b.addEventListener("mouseenter", () => { hoverProc = p.id; renderEdges(); });
      b.addEventListener("mouseleave", () => { if (hoverProc === p.id) { hoverProc = null; renderEdges(); } });
      b.addEventListener("focus", () => { hoverProc = p.id; renderEdges(); });
      b.addEventListener("blur", () => { if (hoverProc === p.id) { hoverProc = null; renderEdges(); } });
      procBtns[p.id] = b;
      procBar.appendChild(b);
    });
    // --- Pathway log
    const logWrap = htmlEl("div", "rc-log-wrap");
    layout.appendChild(logWrap);
    const logHead = htmlEl("div", "rc-log-head", "Pathway");
    const logList = htmlEl("ol", "rc-log");
    const logSummary = htmlEl("div", "rc-log-summary");
    logWrap.append(logHead, logList, logSummary);

    // --- Controls
    const controls = htmlEl("div", "rc-controls");
    root.appendChild(controls);
    const btnUndo = btn("↶ Undo");
    const btnReset = btn("↺ Reset");
    const btnLabels = btn("Show all processes");
    controls.append(btnUndo, btnReset, btnLabels);
    let btnCheck = null, btnHint = null, btnAns = null;
    if (target) {
      btnCheck = btn("✓ Check", "rc-btn-primary");
      controls.appendChild(btnCheck);
      if (config.hints) { btnHint = btn("💡 Hint"); controls.appendChild(btnHint); }
      if (!config.noSolution) { btnAns = btn("Show answer"); controls.appendChild(btnAns); }
    }
    addFullscreen(root, controls);
    const feedback = htmlEl("div", "rc-feedback");
    root.appendChild(feedback);
    setFeedback(feedback, null, "");

    function visitedTypes() {
      const set = new Set([typeOf(start.key)]);
      state.steps.forEach(s => set.add(typeOf(s.next.key)));
      return set;
    }

    function renderEdges() {
      const curCode = NODE_CODE[typeOf(state.cur.key)];
      const lastEdge = state.steps.length ? state.steps[state.steps.length - 1].edge : null;
      Object.values(edgeEls).forEach(el => {
        const nums = [];
        state.steps.forEach((s, i) => { if (s.edge === el.e.id) nums.push(i + 1); });
        const used = nums.length > 0;
        const canClick = el.e.from === curCode && !state.busy;
        const isHover = canClick && hoverProc === el.e.proc;
        const p = PROC[el.e.proc];
        el.path.setAttribute("class", "rc-edge" + (used ? " rc-edge-used" : "") + (el.e.id === lastEdge ? " rc-edge-last" : "") + (isHover ? " rc-edge-hover" : ""));
        el.path.setAttribute("stroke", used || isHover ? p.colour : "#cbd5e1");
        el.path.setAttribute("marker-end", "url(#" + (used || isHover ? arrowIds[p.id] : arrowIds.idle) + ")");
        el.hit.style.cursor = canClick ? "pointer" : "default";
        el.hit.style.pointerEvents = canClick ? "stroke" : "none";
        el.lg.style.display = used || state.showAll || isHover ? "" : "none";
        el.txt.setAttribute("fill", used || isHover ? p.colour : "#64748b");
        el.badge.textContent = used ? "step " + nums.join(", ") : "";
        el.badge.setAttribute("fill", p.colour);
      });
    }

    function render() {
      const cur = state.cur;
      const curCode = NODE_CODE[typeOf(cur.key)];
      renderEdges();
      // Nodes
      Object.keys(nodeEls).forEach(code => {
        const el = nodeEls[code];
        const isCur = code === curCode;
        const isTarget = target && code === NODE_CODE[ROCKS[target].type];
        el.rect.setAttribute("stroke-width", isCur ? 4 : 2);
        el.rect.setAttribute("stroke-dasharray", !isCur && isTarget ? "6 4" : "none");
        el.g.setAttribute("class", "rc-node" + (isCur ? " rc-node-current" : ""));
        el.t2.textContent = isCur ? "▶ " + stateName(cur) : (isTarget ? "🎯 " + ROCKS[target].name : "");
      });
      // Specimen
      const w = Math.max(180, Math.min(260, (side.clientWidth || 280) - 20)), h = Math.round(w * 0.68);
      specCanvas.style.width = w + "px";
      specCanvas.style.height = h + "px";
      const ctx = hiCanvas(specCanvas, w, h);
      drawSpecimen(ctx, cur.key, w, h, hashStr(cur.key + (cur.from || "")));
      specName.textContent = stateName(cur);
      specType.textContent = "";
      specType.appendChild(typePill(typeOf(cur.key)));
      if (ROCKS[cur.key] && ROCKS[cur.key].setting) {
        specType.appendChild(htmlEl("span", "rc-spec-setting", ROCKS[cur.key].setting));
      }
      const curType = typeOf(cur.key);
      if (curType === "igneous" || curType === "magma" || (curType === "metamorphic" && cur.comp === "mafic")) {
        const compVal = curType === "igneous" ? ROCKS[cur.key].comp : cur.comp;
        specType.appendChild(htmlEl("span", "rc-spec-comp rc-comp-" + compVal, compVal));
      }
      if (cur.key === "magma") {
        specDesc.textContent = "Molten rock deep underground. " + (cur.comp === "mafic"
          ? "Mafic magma is runny, very hot (about 1200 °C) and rich in iron and magnesium."
          : "Felsic magma is thick and sticky, cooler (about 800 °C) and rich in silica.");
        specFormed.textContent = "";
      } else if (cur.key === "sediment") {
        specDesc.textContent = "Loose grains, pebbles and mud" + (cur.from ? " – broken pieces of " + ROCKS[cur.from].name.toLowerCase() : "") + ".";
        specFormed.textContent = "Rocks at the surface were weathered and eroded.";
      } else {
        specDesc.textContent = ROCKS[cur.key].desc;
        specFormed.textContent = "Formed: " + ROCKS[cur.key].formed;
      }
      // Log
      logList.textContent = "";
      if (!state.steps.length) {
        const li = htmlEl("li", "rc-log-empty", "Start: " + stateName(start) + ". Choose a process above.");
        logList.appendChild(li);
      }
      state.steps.forEach(s => {
        const li = htmlEl("li");
        const p = PROC[s.proc];
        const line = htmlEl("div", "rc-log-line");
        line.append(htmlEl("b", null, stateName(s.prev)));
        const arrow = htmlEl("span", "rc-log-proc", " → " + p.label + " → ");
        arrow.style.color = p.colour;
        line.append(arrow, htmlEl("b", null, stateName(s.next)));
        li.appendChild(line);
        li.appendChild(htmlEl("div", "rc-log-note", s.note + " ⏱ Takes " + s.time + "."));
        logList.appendChild(li);
      });
      const vt = visitedTypes();
      logSummary.textContent = "Steps: " + state.steps.length + "  ·  Rock types visited: " +
        TYPE_ORDER.map(t => (vt.has(t) ? "✓ " : "○ ") + TYPE_INFO[t].label).join("   ");
      btnUndo.disabled = !state.steps.length || state.busy;
      if (btnCheck) btnCheck.disabled = state.busy;
      if (btnAns) btnAns.disabled = state.busy;
      btnLabels.textContent = state.showAll ? "Hide unused processes" : "Show all processes";
      Object.values(procBtns).forEach(b => { b.disabled = state.busy; });
    }

    function hideChoices() {
      choicePanel.style.display = "none";
      choicePanel.textContent = "";
    }

    function commit(procId, choiceId) {
      const res = applyProcess(state.cur, procId, choiceId);
      if (res.error) {
        setFeedback(feedback, "err", res.error);
        return false;
      }
      state.steps.push({ prev: state.cur, proc: procId, choice: choiceId, next: res.next, edge: res.edge, time: res.time, note: res.note });
      state.cur = res.next;
      hideChoices();
      setFeedback(feedback, null, "");
      root.classList.remove("rc-wrong");
      render();
      if (!target) {
        const vt = visitedTypes();
        if (TYPE_ORDER.every(t => vt.has(t)) && !state.allDone) {
          state.allDone = true;
          setFeedback(feedback, "ok", "You have made all three types of rock – igneous, sedimentary and metamorphic – in " + state.steps.length + " steps. Notice that the rock cycle has no fixed order.");
          notifyGroup(root, "check", true);
        }
      }
      return true;
    }

    function doProcess(procId) {
      if (state.busy) return;
      const res = applyProcess(state.cur, procId);
      if (res.error) {
        hideChoices();
        setFeedback(feedback, "err", res.error);
        root.classList.add("rc-wrong");
        return;
      }
      if (res.needChoice) {
        choicePanel.textContent = "";
        choicePanel.style.display = "";
        choicePanel.style.borderColor = PROC[procId].colour;
        choicePanel.appendChild(htmlEl("div", "rc-choice-prompt", PROC[procId].icon + " " + res.prompt));
        const list = htmlEl("div", "rc-choice-list");
        res.needChoice.forEach(c => {
          const b = btn(c.label, "rc-choice-btn");
          b.addEventListener("click", () => commit(procId, c.id));
          list.appendChild(b);
        });
        const cancel = btn("Cancel", "rc-btn-ghost-sm");
        cancel.addEventListener("click", hideChoices);
        list.appendChild(cancel);
        choicePanel.appendChild(list);
        return;
      }
      commit(procId, null);
    }

    btnUndo.addEventListener("click", () => {
      cancelAns();
      if (!state.steps.length) return;
      const last = state.steps.pop();
      state.cur = last.prev;
      hideChoices();
      setFeedback(feedback, null, "");
      render();
    });
    btnReset.addEventListener("click", () => {
      cancelAns();
      state = { cur: start, steps: [], showAll: state.showAll, answered: false, busy: false };
      hideChoices();
      root.classList.remove("rc-right", "rc-wrong", "rc-answered");
      setFeedback(feedback, null, "");
      render();
    });
    btnLabels.addEventListener("click", () => {
      state.showAll = !state.showAll;
      render();
    });

    if (btnCheck) {
      btnCheck.addEventListener("click", () => {
        if (state.cur.key === target) {
          const best = shortestPath(start, target);
          const n = state.steps.length;
          const k = best ? best.length : n;
          setFeedback(feedback, "ok", "Correct! You turned " + stateName(start).toLowerCase() + " into " + ROCKS[target].name.toLowerCase() +
            " in " + n + " step" + (n === 1 ? "" : "s") + (n > k ? " (the shortest pathway takes " + k + ")." : " – the shortest possible pathway."));
          root.classList.remove("rc-wrong");
          root.classList.add("rc-right");
          notifyGroup(root, "check", true);
        } else {
          setFeedback(feedback, "err", "Not yet – the sample is now " + stateName(state.cur).toLowerCase() + ", not " +
            ROCKS[target].name.toLowerCase() + ". " + ROCKS[target].name + " is " + TYPE_INFO[ROCKS[target].type].label.toLowerCase() +
            " rock: " + ROCKS[target].formed.charAt(0).toLowerCase() + ROCKS[target].formed.slice(1));
          root.classList.add("rc-wrong");
        }
      });
    }
    if (btnHint) {
      btnHint.addEventListener("click", () => {
        const path = shortestPath(state.cur, target);
        if (!path || !path.length) {
          setFeedback(feedback, "hint", path ? "You are already there – press Check." : "There is no pathway from here. Undo or reset.");
          return;
        }
        const step = path[0];
        setFeedback(feedback, "hint", "Hint: " + ROCKS[target].name + " is made when " + ROCKS[target].formed.charAt(0).toLowerCase() +
          ROCKS[target].formed.slice(1, -1) + ". From " + stateName(state.cur).toLowerCase() + ", try " + PROC[step.proc].label.toLowerCase() + ".");
      });
    }
    if (btnAns) {
      btnAns.addEventListener("click", () => {
        if (state.busy) return;
        const path = shortestPath(start, target);
        if (!path) return;
        cancelAns();
        state = { cur: start, steps: [], showAll: state.showAll, answered: true, busy: true };
        hideChoices();
        render();
        let i = 0;
        const next = () => {
          ansTimer = null;
          if (i >= path.length) {
            state.busy = false;
            render();
            setFeedback(feedback, "hint", "One shortest pathway: " + [stateName(start)].concat(path.map(p => PROC[p.proc].label.toLowerCase() + " → " + stateName(p.next))).join(" → ") + ".");
            root.classList.add("rc-answered");
            notifyGroup(root, "answer", true);
            return;
          }
          state.busy = false;
          commit(path[i].proc, path[i].choice);
          state.busy = true;
          render();
          i++;
          ansTimer = setTimeout(next, 700);
        };
        ansTimer = setTimeout(next, 300);
      });
    }

    render();
    window.addEventListener("resize", debounce(() => { if (!state.busy) render(); }, 150));
  }

  /* =====================================================================
     MODE 2: MAGMA COOLING LAB
     ===================================================================== */

  const FIELD_W = 400, FIELD_H = 260, MM_PER_PX = 0.05; // 20 mm field of view

  const CRYSTAL_MINERALS = {
    felsic: [
      { name: "quartz", colour: "#d6dae0", w: 0.3, asp: [1, 1.3] },
      { name: "K-feldspar", colour: "#eab09a", w: 0.3, asp: [1.3, 2.1] },
      { name: "plagioclase", colour: "#f3f1ea", w: 0.25, asp: [1.6, 2.6] },
      { name: "biotite mica", colour: "#2b2724", w: 0.15, asp: [1.2, 2] },
    ],
    mafic: [
      { name: "plagioclase", colour: "#e8e6df", w: 0.48, asp: [1.8, 3.2] },
      { name: "pyroxene", colour: "#2f3a2f", w: 0.37, asp: [1, 1.6] },
      { name: "olivine", colour: "#7d8f45", w: 0.07, asp: [1, 1.3] },
      { name: "magnetite", colour: "#121212", w: 0.08, asp: [1, 1.1] },
    ],
  };

  // Slider position -> cooling time (years). Piecewise on a log scale so each
  // band has a realistic time range:
  //   0 = 1 minute, 8 = 1 hour (chilled lava ends), 45 = 10 years (lava flows end),
  //   68 = 10 000 years (dykes and sills end), 100 = 1 million years (magma chamber).
  const COOL_KNOTS = [[0, Math.log10(1 / 525960)], [8, Math.log10(1 / 8766)], [45, 1], [68, 4], [100, 6]];
  function coolYears(s) {
    for (let i = 1; i < COOL_KNOTS.length; i++) {
      const a = COOL_KNOTS[i - 1], b = COOL_KNOTS[i];
      if (s <= b[0]) return Math.pow(10, a[1] + ((s - a[0]) / (b[0] - a[0])) * (b[1] - a[1]));
    }
    return 1e6;
  }

  function fmtTime(y) {
    const round = v => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString("en-AU");
    const mins = y * 525960;
    if (mins < 60) return "about " + round(mins) + " minute" + (mins < 1.5 ? "" : "s");
    const hrs = mins / 60;
    if (hrs < 24) return "about " + round(hrs) + " hours";
    const days = hrs / 24;
    if (days < 60) return "about " + round(days) + " days";
    if (y < 1) return "about " + round(y * 12) + " months";
    if (y < 1e6) return "about " + Number(y.toPrecision(2)).toLocaleString("en-AU") + " years";
    return "about " + round(y / 1e6) + " million years";
  }

  function coolSetting(s) {
    if (s < 8) return { place: "Lava chilled almost instantly (e.g. flowing into the sea)", setting: "extrusive", where: "surface" };
    if (s < 45) return { place: "Lava flow cooling at the surface", setting: "extrusive", where: "surface" };
    if (s < 68) return { place: "Magma cooling in a dyke or sill, a few hundred metres down", setting: "intrusive", where: "shallow" };
    return { place: "Magma cooling in a magma chamber, kilometres underground", setting: "intrusive", where: "deep" };
  }

  function classifyCooling(s, comp, gas) {
    const felsic = comp !== "mafic";
    if (gas && s < 45) return felsic ? "pumice" : "scoria";
    if (s < 8) return felsic ? "obsidian" : "basalt";
    if (s < 45) return felsic ? "rhyolite" : "basalt";
    if (s < 68) return felsic ? "microgranite" : "dolerite";
    return felsic ? "granite" : "gabbro";
  }

  function textureName(s, gas, comp) {
    let t;
    if (s < 8) t = "Glassy (no crystals)";
    else if (s < 45) t = "Fine-grained (crystals too small to see without a lens)";
    else if (s < 68) t = "Medium-grained";
    else t = "Coarse-grained (crystals easy to see)";
    if (gas && s < 45) t = "Vesicular (full of gas holes); " + (comp === "mafic" ? t.charAt(0).toLowerCase() + t.slice(1) : "glassy");
    return t;
  }

  // Crystal growth model: nuclei appear over time and grow until they meet.
  // Fast cooling = many nuclei, little time to grow (or no time at all: glass).
  // Slow cooling = few nuclei, lots of time to grow large crystals.
  function simulateCrystals(s, comp, gas, seed) {
    const W = FIELD_W, H = FIELD_H, cells = W * H;
    const R = rng(seed);
    const owner = new Int32Array(cells).fill(-1);
    const arrival = new Float32Array(cells).fill(2);
    let N, cap;
    if (s < 8 || (gas && comp !== "mafic" && s < 45)) {
      N = 30 + Math.round(Math.min(s, 8) * 6);
      cap = 0.8 + Math.min(s, 8) * 0.35;
    } else {
      const t = (s - 8) / 92;
      N = Math.round(Math.exp(Math.log(20000) * (1 - t) + Math.log(14) * t));
      cap = (1.2 + 2 * Math.min(1, (s - 8) / 22)) * Math.sqrt(cells / N) + 2;
    }
    // Gas holes (vesicles) only form near the surface, where pressure is low
    const useGas = gas && s < 45;
    if (useGas) {
      const felsic = comp !== "mafic";
      const nh = felsic ? 70 : 34;
      for (let i = 0; i < nh; i++) {
        const cx = R() * W, cy = R() * H;
        const ry = felsic ? 3 + R() * 7 : 6 + R() * 12;
        const rx = felsic ? ry * (1.8 + R() * 1.6) : ry * (0.85 + R() * 0.4);
        const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(W - 1, Math.ceil(cx + rx));
        const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(H - 1, Math.ceil(cy + ry));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const dx = (x - cx) / rx, dy = (y - cy) / ry;
            if (dx * dx + dy * dy <= 1) owner[y * W + x] = -2;
          }
        }
      }
    }
    const minerals = CRYSTAL_MINERALS[comp === "mafic" ? "mafic" : "felsic"];
    const seeds = [];
    for (let i = 0; i < N; i++) {
      const x = R() * W, y = R() * H;
      const idx = Math.floor(y) * W + Math.floor(x);
      if (owner[idx] === -2) continue;
      let r = R() * minerals.reduce((a, m) => a + m.w, 0), mi = 0;
      for (; mi < minerals.length - 1; mi++) { r -= minerals[mi].w; if (r <= 0) break; }
      const m = minerals[mi];
      const rgb = hexRgb(m.colour);
      const j = (R() - 0.5) * 0.18;
      const col = rgb.map(v => Math.max(0, Math.min(255, j >= 0 ? v + (255 - v) * j : v * (1 + j))));
      seeds.push({ x, y, birth: R(), th: R() * Math.PI, asp: m.asp[0] + R() * (m.asp[1] - m.asp[0]), col, mineral: m.name });
    }
    seeds.forEach((sd, si) => {
      const c = Math.cos(sd.th), sn = Math.sin(sd.th);
      const rad = Math.ceil(cap) + 1;
      const x0 = Math.max(0, Math.floor(sd.x - rad)), x1 = Math.min(W - 1, Math.ceil(sd.x + rad));
      const y0 = Math.max(0, Math.floor(sd.y - rad)), y1 = Math.min(H - 1, Math.ceil(sd.y + rad));
      const b = 0.55 * sd.birth;
      for (let y = y0; y <= y1; y++) {
        const dy = y - sd.y;
        let idx = y * W + x0;
        for (let x = x0; x <= x1; x++, idx++) {
          if (owner[idx] === -2) continue;
          const dx = x - sd.x;
          const u = dx * c + dy * sn, v = (-dx * sn + dy * c) * sd.asp;
          const d = Math.sqrt(u * u + v * v);
          if (d > cap) continue;
          const t = b + 0.45 * (d / cap);
          if (t < arrival[idx]) { arrival[idx] = t; owner[idx] = si; }
        }
      }
    });
    // Statistics
    const counts = new Int32Array(seeds.length);
    let glass = 0, solid = 0;
    for (let i = 0; i < cells; i++) {
      if (owner[i] >= 0) counts[owner[i]]++;
      else if (owner[i] === -1) glass++;
      if (owner[i] !== -2) solid++;
    }
    let total = 0, nC = 0;
    for (let i = 0; i < counts.length; i++) if (counts[i] > 6) { total += counts[i]; nC++; }
    const meanArea = nC ? total / nC : 0;
    const glassy = glass / Math.max(1, solid) > 0.6;
    const sizeMm = nC && !glassy ? 2 * Math.sqrt(meanArea / Math.PI) * MM_PER_PX : 0;
    // Grain boundaries
    const edge = new Uint8Array(cells);
    for (let y = 0; y < H - 1; y++) {
      for (let x = 0; x < W - 1; x++) {
        const i = y * W + x, o = owner[i];
        if (o < 0) continue;
        if ((owner[i + 1] >= 0 && owner[i + 1] !== o) || (owner[i + W] >= 0 && owner[i + W] !== o)) edge[i] = 1;
      }
    }
    return { owner, arrival, seeds, edge, sizeMm, glassFrac: glass / Math.max(1, solid), crystals: nC, useGas };
  }

  function mountCooling(root, config) {
    header(root, config);
    const target = config.task === "goal" ? config.target : null;
    if (target) root.appendChild(htmlEl("div", "rc-goal", config.goal || ("Goal: make " + ROCKS[target].name.toLowerCase() + ".")));

    let comp = config.composition === "mafic" ? "mafic" : "felsic";
    let gas = config.gas === "on";
    let sVal = config.rate !== null && config.rate !== undefined ? config.rate : 50;
    let sim = null, result = null, anim = null, seedN = 1;
    const kept = [];

    const layout = htmlEl("div", "rc-cl-layout");
    root.appendChild(layout);

    // --- Cross-section
    const xsWrap = htmlEl("div", "rc-stage-wrap rc-cl-xs");
    layout.appendChild(xsWrap);
    xsWrap.appendChild(htmlEl("div", "rc-panel-head", "Where the magma cools"));
    const xs = svgEl("svg", { viewBox: "0 0 360 300", class: "rc-svg", role: "img", "aria-label": "Volcanic cross-section showing magma cooling depth" }, xsWrap);
    svgEl("rect", { x: 0, y: 0, width: 360, height: 300, fill: "#a8875f" }, xs);
    svgEl("rect", { x: 0, y: 0, width: 360, height: 96, fill: "#dbeafe" }, xs);
    svgEl("path", { d: "M 300 96 L 360 96 L 360 120 L 312 120 Z", fill: "#60a5fa" }, xs);
    svgEl("rect", { x: 0, y: 96, width: 300, height: 30, fill: "#b89569" }, xs);
    svgEl("rect", { x: 0, y: 170, width: 360, height: 130, fill: "#8f6f4a" }, xs);
    svgEl("path", { d: "M 60 96 L 130 50 L 145 44 L 155 44 L 170 50 L 240 96 Z", fill: "#7c5a3c", stroke: "#5b4029" }, xs);
    svgEl("path", { d: "M 170 52 C 200 70, 240 86, 305 92 L 305 98 L 230 98 C 210 90, 185 78, 165 60 Z", fill: "#f97316", opacity: 0.85 }, xs);
    svgEl("path", { d: "M 146 46 L 154 46 L 156 245 L 144 245 Z", fill: "#ea580c" }, xs);
    svgEl("path", { d: "M 156 150 L 250 146 L 250 156 L 156 158 Z", fill: "#ea580c" }, xs);
    svgEl("ellipse", { cx: 150, cy: 262, rx: 90, ry: 28, fill: "#c2410c", stroke: "#7c2d12", "stroke-width": 2 }, xs);
    const labels = [["Sea", 330, 112], ["Lava flow", 250, 84], ["Volcano", 120, 82], ["Sill", 258, 140], ["Magma chamber", 150, 266]];
    labels.forEach(l => {
      const t = svgEl("text", { x: l[1], y: l[2], class: "rc-xs-label", "text-anchor": "middle" }, xs);
      t.textContent = l[0];
    });
    [["0 km", 104], ["~0.5 km", 152], ["5–10 km", 262]].forEach(d => {
      const t = svgEl("text", { x: 6, y: d[1], class: "rc-xs-depth" }, xs);
      t.textContent = d[0];
    });
    const marker = svgEl("g", {}, xs);
    svgEl("circle", { r: 13, fill: "rgba(255,255,255,0.35)", class: "rc-xs-pulse" }, marker);
    svgEl("circle", { r: 7, fill: "#fde047", stroke: "#111827", "stroke-width": 2 }, marker);
    const PATH = [[0, 328, 104], [8, 300, 96], [25, 250, 92], [42, 165, 56], [48, 150, 110], [54, 150, 152], [61, 235, 151], [67, 150, 155], [75, 150, 210], [88, 150, 245], [100, 150, 262]];
    function markerPos(s) {
      for (let i = 1; i < PATH.length; i++) {
        if (s <= PATH[i][0]) {
          const a = PATH[i - 1], b = PATH[i], t = (s - a[0]) / (b[0] - a[0] || 1);
          return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        }
      }
      return [PATH[PATH.length - 1][1], PATH[PATH.length - 1][2]];
    }

    // --- Crystal view
    const cvWrap = htmlEl("div", "rc-stage-wrap rc-cl-view");
    layout.appendChild(cvWrap);
    cvWrap.appendChild(htmlEl("div", "rc-panel-head", "Magnified view (20 mm across)"));
    const cv = htmlEl("canvas", "rc-crystal-canvas");
    cv.width = FIELD_W;
    cv.height = FIELD_H;
    cvWrap.appendChild(cv);
    const cctx = cv.getContext("2d");
    const img = cctx.createImageData(FIELD_W, FIELD_H);
    const legend = htmlEl("div", "rc-cl-legend");
    cvWrap.appendChild(legend);

    // --- Controls
    const ctrl = htmlEl("div", "rc-sliders");
    root.appendChild(ctrl);
    const sliderRow = htmlEl("div", "rc-slider-row");
    const sl = htmlEl("input", "rc-range");
    sl.type = "range";
    sl.min = "0";
    sl.max = "100";
    sl.step = "1";
    sl.value = String(sVal);
    sl.setAttribute("aria-label", "Cooling rate");
    sliderRow.append(htmlEl("span", "rc-sl-end", "Fast cooling\n(surface)"), sl, htmlEl("span", "rc-sl-end", "Slow cooling\n(deep)"));
    ctrl.appendChild(sliderRow);
    const placeLine = htmlEl("div", "rc-place-line");
    ctrl.appendChild(placeLine);

    const optRow = htmlEl("div", "rc-opt-row");
    ctrl.appendChild(optRow);
    let btnFel = null, btnMaf = null;
    if (config.composition === "choose" || !config.composition) {
      const g = htmlEl("div", "rc-toggle");
      btnFel = btn("Felsic magma (light, silica-rich)", "rc-toggle-btn");
      btnMaf = btn("Mafic magma (dark, iron-rich)", "rc-toggle-btn");
      g.append(htmlEl("span", "rc-opt-label", "Magma:"), btnFel, btnMaf);
      optRow.appendChild(g);
      btnFel.addEventListener("click", () => { comp = "felsic"; changed(); });
      btnMaf.addEventListener("click", () => { comp = "mafic"; changed(); });
    } else {
      optRow.appendChild(htmlEl("span", "rc-opt-label", "Magma: " + (comp === "mafic" ? "mafic (dark, iron-rich)" : "felsic (light, silica-rich)")));
    }
    let gasBox = null;
    if (config.gas !== "off" && config.gas !== "on") {
      const lab = htmlEl("label", "rc-check");
      gasBox = htmlEl("input");
      gasBox.type = "checkbox";
      gasBox.checked = gas;
      lab.append(gasBox, document.createTextNode(" Gas bubbles in the magma"));
      optRow.appendChild(lab);
      gasBox.addEventListener("change", () => { gas = gasBox.checked; changed(); });
    } else if (config.gas === "on") {
      optRow.appendChild(htmlEl("span", "rc-opt-label", "Gas-rich magma"));
    }

    const readout = htmlEl("div", "rc-readout");
    root.appendChild(readout);

    const controls = htmlEl("div", "rc-controls");
    root.appendChild(controls);
    const btnCool = btn("▶ Cool the magma", "rc-btn-primary");
    const btnKeep = btn("＋ Keep sample");
    const btnReset = btn("↺ Reset");
    controls.append(btnCool, btnKeep, btnReset);
    let btnCheck = null, btnHint = null, btnAns = null;
    if (target) {
      btnCheck = btn("✓ Check");
      controls.appendChild(btnCheck);
      if (config.hints) { btnHint = btn("💡 Hint"); controls.appendChild(btnHint); }
      if (!config.noSolution) { btnAns = btn("Show answer"); controls.appendChild(btnAns); }
    }
    addFullscreen(root, controls);
    const feedback = htmlEl("div", "rc-feedback");
    root.appendChild(feedback);
    setFeedback(feedback, null, "");

    // --- Kept samples tray + graph
    const trayWrap = htmlEl("div", "rc-cl-tray-wrap");
    root.appendChild(trayWrap);
    const tray = htmlEl("div", "rc-cl-tray");
    const graphWrap = htmlEl("div", "rc-stage-wrap rc-cl-graph");
    trayWrap.append(tray, graphWrap);
    graphWrap.appendChild(htmlEl("div", "rc-panel-head", "Cooling time vs crystal size (kept samples)"));
    const graph = svgEl("svg", { viewBox: "0 0 380 220", class: "rc-svg", role: "img", "aria-label": "Graph of cooling time versus crystal size" }, graphWrap);

    const GX0 = 52, GX1 = 368, GY0 = 182, GY1 = 14, LOGMIN = -5.75, LOGMAX = 6, YMAX = 8;
    const gx = lg => GX0 + ((lg - LOGMIN) / (LOGMAX - LOGMIN)) * (GX1 - GX0);
    const gy = mm => GY0 - (Math.min(mm, YMAX) / YMAX) * (GY0 - GY1);
    function drawGraph() {
      graph.textContent = "";
      svgEl("rect", { x: GX0, y: GY1, width: GX1 - GX0, height: GY0 - GY1, fill: "#f8fafc", stroke: "#cbd5e1" }, graph);
      [[-5.72, "1 min"], [-2.56, "1 day"], [0, "1 yr"], [3, "1000 yr"], [6, "1 My"]].forEach(t => {
        svgEl("line", { x1: gx(t[0]), x2: gx(t[0]), y1: GY1, y2: GY0, stroke: "#e2e8f0" }, graph);
        const tx = svgEl("text", { x: gx(t[0]), y: GY0 + 14, class: "rc-g-tick", "text-anchor": "middle" }, graph);
        tx.textContent = t[1];
      });
      for (let mm = 0; mm <= YMAX; mm += 2) {
        svgEl("line", { x1: GX0, x2: GX1, y1: gy(mm), y2: gy(mm), stroke: "#e2e8f0" }, graph);
        const ty = svgEl("text", { x: GX0 - 6, y: gy(mm) + 4, class: "rc-g-tick", "text-anchor": "end" }, graph);
        ty.textContent = mm;
      }
      const xl = svgEl("text", { x: (GX0 + GX1) / 2, y: 214, class: "rc-g-axis", "text-anchor": "middle" }, graph);
      xl.textContent = "Cooling time (log scale)";
      const yl = svgEl("text", { x: 14, y: (GY0 + GY1) / 2, class: "rc-g-axis", "text-anchor": "middle", transform: "rotate(-90 14 " + (GY0 + GY1) / 2 + ")" }, graph);
      yl.textContent = "Crystal size (mm)";
      kept.forEach((k, i) => {
        const x = gx(Math.log10(coolYears(k.s))), y = gy(k.sizeMm);
        svgEl("circle", { cx: x, cy: y, r: 6, fill: k.comp === "mafic" ? "#334155" : "#f9a8d4", stroke: "#111827", "stroke-width": 1.5 }, graph);
        const labelY = y > GY0 - 20 ? y - 10 : (y < GY1 + 20 ? y + 18 : (i % 2 ? y + 18 : y - 10));
        const labelX = Math.max(GX0 + 28, Math.min(GX1 - 28, x));
        const t = svgEl("text", { x: labelX, y: labelY, class: "rc-g-pt", "text-anchor": "middle" }, graph);
        t.textContent = (i + 1) + ". " + ROCKS[k.rock].name;
      });
      if (!kept.length) {
        const t = svgEl("text", { x: (GX0 + GX1) / 2, y: (GY0 + GY1) / 2, class: "rc-g-empty", "text-anchor": "middle" }, graph);
        t.textContent = "Cool some magma, then press ＋ Keep sample";
      }
    }

    function renderTray() {
      tray.textContent = "";
      tray.appendChild(htmlEl("div", "rc-panel-head", "Kept samples (" + kept.length + "/6)"));
      kept.forEach((k, i) => {
        const card = htmlEl("div", "rc-cl-card");
        card.title = "Click to reload these settings";
        const rm = btn("×", "rc-cl-rm");
        rm.setAttribute("aria-label", "Remove sample " + (i + 1));
        rm.addEventListener("click", ev => {
          ev.stopPropagation();
          kept.splice(i, 1);
          btnKeep.disabled = !result || result.kept || kept.length >= 6;
          renderTray();
          drawGraph();
        });
        const c = htmlEl("canvas");
        c.width = 120;
        c.height = 78;
        c.getContext("2d").drawImage(k.canvas, 0, 0, 120, 78);
        card.addEventListener("click", () => {
          if (config.composition === "choose" || !config.composition) comp = k.comp;
          if (config.gas !== "off" && config.gas !== "on") {
            gas = k.gas;
            if (gasBox) gasBox.checked = gas;
          }
          sl.value = String(k.s);
          changed();
        });
        card.append(rm, c, htmlEl("div", "rc-cl-card-name", (i + 1) + ". " + ROCKS[k.rock].name),
          htmlEl("div", "rc-cl-card-sub", k.sizeMm < 0.05 ? "glassy" : "≈ " + k.sizeMm.toFixed(k.sizeMm < 1 ? 2 : 1) + " mm crystals"));
        tray.appendChild(card);
      });
    }

    const MELT = { felsic: [255, 140, 40], mafic: [255, 110, 25] };
    function glassRgb() {
      if (sim && sim.useGas) return comp === "mafic" ? [70, 28, 20] : [212, 206, 198];
      return comp === "mafic" ? [28, 25, 23] : [22, 22, 26];
    }

    function paintField(tNow) {
      const d = img.data;
      const glass = glassRgb();
      const melt = MELT[comp];
      const k = Math.min(1, tNow);
      const bg = mixRgb(melt, glass, k * k * (3 - 2 * k));
      const hole = sim && sim.useGas ? (comp === "mafic" ? [14, 8, 6] : [96, 90, 84]) : [0, 0, 0];
      const N = FIELD_W * FIELD_H;
      for (let i = 0; i < N; i++) {
        const o = sim ? sim.owner[i] : -1;
        let c;
        if (o === -2) c = hole;
        else if (o >= 0 && sim.arrival[i] <= tNow) {
          c = sim.seeds[o].col;
          if (sim.edge[i]) c = [c[0] * 0.62, c[1] * 0.62, c[2] * 0.62];
        } else c = bg;
        const j = i * 4;
        d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
      }
      cctx.putImageData(img, 0, 0);
      // Scale bar
      cctx.fillStyle = "rgba(255,255,255,0.85)";
      cctx.fillRect(FIELD_W - 118, FIELD_H - 26, 110, 20);
      cctx.fillStyle = "#111827";
      cctx.fillRect(FIELD_W - 112, FIELD_H - 14, 100, 4);
      cctx.font = "11px Arial, sans-serif";
      cctx.fillText("5 mm", FIELD_W - 75, FIELD_H - 17);
    }

    function updateLegend() {
      legend.textContent = "";
      CRYSTAL_MINERALS[comp].forEach(m => {
        const it = htmlEl("span", "rc-legend-item");
        const sw = htmlEl("span", "rc-swatch");
        sw.style.background = m.colour;
        it.append(sw, document.createTextNode(m.name));
        legend.appendChild(it);
      });
      if (sVal < 45 || (sim && sim.glassFrac > 0.02)) {
        const it = htmlEl("span", "rc-legend-item");
        const sw = htmlEl("span", "rc-swatch");
        const g = glassRgb();
        sw.style.background = "rgb(" + g.join(",") + ")";
        it.append(sw, document.createTextNode("glass"));
        legend.appendChild(it);
      }
      if ((sim && sim.useGas) || (!sim && gas && sVal < 45)) {
        const it = htmlEl("span", "rc-legend-item");
        const sw = htmlEl("span", "rc-swatch");
        sw.style.background = comp === "mafic" ? "rgb(14,8,6)" : "rgb(96,90,84)";
        it.append(sw, document.createTextNode("gas holes"));
        legend.appendChild(it);
      }
    }

    function rowItem(label, value, cls) {
      const it = htmlEl("div", "rc-ro-item" + (cls ? " " + cls : ""));
      it.append(htmlEl("span", "rc-ro-label", label), htmlEl("span", "rc-ro-val", value));
      return it;
    }

    function renderReadout(progress) {
      readout.textContent = "";
      const yrs = coolYears(sVal);
      const startT = comp === "mafic" ? 1200 : 850, endT = comp === "mafic" ? 1000 : 650;
      const temp = progress === null ? startT : Math.round(startT - (startT - endT) * progress);
      readout.append(
        rowItem("Time to solidify", fmtTime(yrs)),
        rowItem("Temperature", temp + " °C" + (progress === 1 ? " (solid)" : progress === null ? " (molten)" : "")),
      );
      if (result && progress === 1) {
        const r = ROCKS[result.rock];
        const rockLabel = result.rock === "basalt" && result.s < 8
          ? "Glassy basalt (extrusive igneous)"
          : r.name + " (" + r.setting + " igneous)";
        readout.append(
          rowItem("Average crystal size", result.sizeMm < 0.05 ? "no crystals (glass)" : "≈ " + result.sizeMm.toFixed(result.sizeMm < 1 ? 2 : 1) + " mm"),
          rowItem("Texture", textureName(sVal, gas, comp)),
          rowItem("Rock formed", rockLabel, "rc-ro-strong"),
        );
      } else {
        readout.append(rowItem("Rock formed", progress === null ? "Press ▶ Cool the magma" : "Crystallising…"));
      }
    }

    function changed() {
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      sVal = parseFloat(sl.value);
      const set = coolSetting(sVal);
      let note = set.place + " – " + set.setting + ".";
      if (gas && sVal >= 45) note += " (At depth the high pressure keeps the gas dissolved, so no bubbles form.)";
      placeLine.textContent = note;
      const p = markerPos(sVal);
      marker.setAttribute("transform", "translate(" + p[0] + " " + p[1] + ")");
      if (btnFel) {
        btnFel.classList.toggle("rc-toggle-on", comp === "felsic");
        btnMaf.classList.toggle("rc-toggle-on", comp === "mafic");
        btnFel.setAttribute("aria-pressed", String(comp === "felsic"));
        btnMaf.setAttribute("aria-pressed", String(comp === "mafic"));
      }
      sim = null;
      result = null;
      btnCool.disabled = false;
      if (btnAns) btnAns.disabled = false;
      if (btnCheck) btnCheck.disabled = false;
      updateLegend();
      paintField(0);
      renderReadout(null);
      btnKeep.disabled = true;
    }

    function run(done) {
      if (anim) cancelAnimationFrame(anim);
      setFeedback(feedback, null, "");
      sim = simulateCrystals(sVal, comp, gas, 1000 + seedN++);
      result = { rock: classifyCooling(sVal, comp, gas), sizeMm: sim.sizeMm, s: sVal, comp: comp, gas: gas };
      updateLegend();
      const t0 = performance.now(), DUR = 2600;
      btnCool.disabled = true;
      if (btnAns) btnAns.disabled = true;
      if (btnCheck) btnCheck.disabled = true;
      const step = now => {
        const p = Math.min(1, (now - t0) / DUR);
        paintField(p * 1.0001);
        renderReadout(p);
        if (p < 1) anim = requestAnimationFrame(step);
        else {
          anim = null;
          btnCool.disabled = false;
          if (btnAns) btnAns.disabled = false;
          if (btnCheck) btnCheck.disabled = false;
          btnKeep.disabled = kept.length >= 6;
          if (done) done();
        }
      };
      anim = requestAnimationFrame(step);
    }

    sl.addEventListener("input", changed);
    btnCool.addEventListener("click", () => run());
    btnKeep.addEventListener("click", () => {
      if (!result || result.kept || kept.length >= 6) return;
      result.kept = true;
      const c = document.createElement("canvas");
      c.width = FIELD_W;
      c.height = FIELD_H;
      c.getContext("2d").drawImage(cv, 0, 0);
      kept.push(Object.assign({}, result, { canvas: c }));
      btnKeep.disabled = true;
      renderTray();
      drawGraph();
      if (!target) {
        const hasFast = kept.some(k => k.s < 45), hasSlow = kept.some(k => k.s >= 68);
        if (hasFast && hasSlow && !root.dataset.rcDone) {
          root.dataset.rcDone = "1";
          setFeedback(feedback, "ok", "Compare your samples: the slower the magma cools, the larger its crystals grow. Fast-cooled lava forms extrusive rock with tiny crystals (or glass); slowly cooled magma forms intrusive rock with large crystals.");
          notifyGroup(root, "check", true);
        }
      }
    });
    btnReset.addEventListener("click", () => {
      kept.length = 0;
      delete root.dataset.rcDone;
      comp = config.composition === "mafic" ? "mafic" : "felsic";
      gas = config.gas === "on";
      if (gasBox) gasBox.checked = gas;
      sl.value = String(config.rate !== null && config.rate !== undefined ? config.rate : 50);
      root.classList.remove("rc-right", "rc-wrong", "rc-answered");
      setFeedback(feedback, null, "");
      changed();
      renderTray();
      drawGraph();
    });

    const TARGET_S = { obsidian: 4, pumice: 20, scoria: 25, rhyolite: 28, basalt: 28, microgranite: 56, dolerite: 56, granite: 88, gabbro: 88 };
    if (btnCheck) {
      btnCheck.addEventListener("click", () => {
        if (!result) {
          setFeedback(feedback, "hint", "Choose the settings, then press ▶ Cool the magma first.");
          return;
        }
        const r = ROCKS[result.rock], t = ROCKS[target];
        if (target === "basalt" && result.rock === "basalt" && result.s < 8) {
          setFeedback(feedback, "err", "That cooled too fast and formed glassy basalt with no crystals. Move the slider right so fine crystals have time to grow.");
          root.classList.add("rc-wrong");
          return;
        }
        if (result.rock === target) {
          setFeedback(feedback, "ok", "Correct! " + t.name + ": " + t.formed + " " + textureName(sVal, gas, comp) + ".");
          root.classList.remove("rc-wrong");
          root.classList.add("rc-right");
          notifyGroup(root, "check", true);
          return;
        }
        let why = [];
        if (r.comp !== t.comp) why.push(t.name + " forms from " + t.comp + " magma, not " + r.comp + " magma");
        const ts = TARGET_S[target];
        const want = coolSetting(ts).where, got = coolSetting(sVal).where;
        if (want !== got || (target === "obsidian") !== (result.rock === "obsidian")) {
          why.push(ts > sVal ? "it needs to cool more slowly, deeper underground" : "it needs to cool faster, nearer the surface");
        }
        if ((target === "pumice" || target === "scoria") && !result.gas) why.push("it needs gas bubbles in the magma");
        if ((target !== "pumice" && target !== "scoria") && result.gas && sVal < 45) why.push("it should not be full of gas holes");
        setFeedback(feedback, "err", "That made " + r.name.toLowerCase() + ", not " + t.name.toLowerCase() + (why.length ? ": " + why.join("; ") + "." : "."));
        root.classList.add("rc-wrong");
      });
    }
    if (btnHint) {
      btnHint.addEventListener("click", () => {
        const t = ROCKS[target];
        const speed = t.setting === "intrusive" ? (target === "granite" || target === "gabbro" ? "very slowly, deep underground" : "at a medium rate, a little way underground")
          : (target === "obsidian" ? "almost instantly" : "quickly at the surface");
        setFeedback(feedback, "hint", "Hint: " + t.name + " is " + (t.comp === "felsic" ? "light-coloured, so it comes from felsic magma" : "dark-coloured, so it comes from mafic magma") +
          ". It cools " + speed + (target === "pumice" || target === "scoria" ? ", with lots of gas bubbles." : "."));
      });
    }
    if (btnAns) {
      btnAns.addEventListener("click", () => {
        const t = ROCKS[target];
        comp = t.comp;
        gas = target === "pumice" || target === "scoria";
        if (gasBox) gasBox.checked = gas;
        sl.value = String(TARGET_S[target]);
        changed();
        run(() => {
          setFeedback(feedback, "hint", "Answer: " + t.comp + " magma, " + coolSetting(sVal).place.toLowerCase() + (gas ? ", with gas bubbles" : "") + ". " + t.formed);
          root.classList.add("rc-answered");
          notifyGroup(root, "answer", true);
        });
      });
    }

    changed();
    renderTray();
    drawGraph();
  }

  /* =====================================================================
     MODE 3: VIRTUAL ROCK ID LAB
     ===================================================================== */

  const SCRATCH_TOOLS = [
    { id: "nail-finger", label: "Fingernail", h: 2.5 },
    { id: "coin", label: "Copper coin", h: 3.5 },
    { id: "steel", label: "Steel nail", h: 5.5 },
  ];

  const TEST_INFO = {
    lens: { label: "🔍 Hand lens" },
    layers: { label: "📏 Look for layers" },
    fossils: { label: "🐚 Look for fossils" },
    scratch: { label: "🪛 Scratch test" },
    acid: { label: "🧪 Dilute acid" },
    float: { label: "💧 Place in water" },
  };

  function mountRockId(root, config) {
    header(root, config);
    const task = config.task || "type";
    const tests = (config.tests && config.tests.length ? config.tests : Object.keys(TEST_INFO));
    const letters = "ABCDEFGHIJKL";
    const samples = (config.samples || []).filter(k => ROCKS[k]).map((k, i) => ({
      key: k, label: "Sample " + letters[i], seed: hashStr(k + "#" + i), obs: {}, scratches: {},
      ansType: null, ansName: "", mark: null,
    }));
    let sel = 0, effect = null, effectAnim = null, answered = false, compareIdx = null, showKey = false;

    root.appendChild(htmlEl("div", "rc-goal", config.goal || (task === "name"
      ? "Goal: test each sample, then classify it as igneous, sedimentary or metamorphic, and name the rock."
      : "Goal: test each sample, then classify it as igneous, sedimentary or metamorphic.")));

    const tray = htmlEl("div", "rc-id-tray");
    root.appendChild(tray);
    const cards = samples.map((smp, i) => {
      const card = btn("", "rc-id-card");
      const c = htmlEl("canvas");
      card.append(c, htmlEl("div", "rc-id-card-label", smp.label), htmlEl("div", "rc-id-card-mark"));
      card.addEventListener("click", () => {
        if (effectAnim) { cancelAnimationFrame(effectAnim); effectAnim = null; }
        sel = i;
        effect = null;
        if (compareIdx === sel) compareIdx = samples.length > 1 ? (sel === 0 ? 1 : 0) : null;
        render();
      });
      tray.appendChild(card);
      const ctx = hiCanvas(c, 110, 78);
      drawSpecimen(ctx, smp.key, 110, 78, smp.seed);
      return card;
    });

    const main = htmlEl("div", "rc-id-main");
    root.appendChild(main);
    const viewWrap = htmlEl("div", "rc-stage-wrap rc-id-view");
    main.appendChild(viewWrap);
    const view = htmlEl("canvas", "rc-id-canvas");
    viewWrap.appendChild(view);
    const viewCap = htmlEl("div", "rc-id-viewcap");
    viewWrap.appendChild(viewCap);

    const panel = htmlEl("div", "rc-id-panel");
    main.appendChild(panel);
    const testHead = htmlEl("div", "rc-panel-head", "Tests");
    const testGrid = htmlEl("div", "rc-id-tests");
    panel.append(testHead, testGrid);
    const scratchRow = htmlEl("div", "rc-id-scratch-row");
    scratchRow.style.display = "none";
    panel.appendChild(scratchRow);
    const testBtns = {};
    tests.forEach(t => {
      const b = btn(TEST_INFO[t].label, "rc-test-btn");
      b.addEventListener("click", () => runTest(t));
      testBtns[t] = b;
      testGrid.appendChild(b);
    });
    SCRATCH_TOOLS.forEach(tool => {
      const b = btn(tool.label + " (" + tool.h + ")", "rc-test-sub");
      b.addEventListener("click", () => scratch(tool));
      scratchRow.appendChild(b);
    });
    const obsHead = htmlEl("div", "rc-panel-head", "Observations");
    const obsTable = htmlEl("table", "rc-obs-table");
    panel.append(obsHead, obsTable);

    const classify = htmlEl("div", "rc-id-classify");
    panel.appendChild(classify);
    classify.appendChild(htmlEl("div", "rc-panel-head", "Classify"));
    const typeRow = htmlEl("div", "rc-toggle");
    classify.appendChild(typeRow);
    const typeBtns = {};
    TYPE_ORDER.forEach(t => {
      const b = btn(TYPE_INFO[t].label, "rc-toggle-btn rc-type-btn");
      b.style.setProperty("--rc-type", TYPE_INFO[t].colour);
      b.addEventListener("click", () => {
        if (answered) return;
        const smp = samples[sel];
        smp.ansType = smp.ansType === t ? null : t;
        if (smp.ansName && ROCKS[smp.ansName].type !== smp.ansType) smp.ansName = "";
        smp.mark = null;
        render();
      });
      typeBtns[t] = b;
      typeRow.appendChild(b);
    });
    let nameSel = null;
    if (task === "name") {
      nameSel = htmlEl("select", "rc-select");
      nameSel.setAttribute("aria-label", "Rock name");
      classify.appendChild(nameSel);
      nameSel.addEventListener("change", () => {
        const smp = samples[sel];
        smp.ansName = nameSel.value;
        if (smp.ansName) smp.ansType = ROCKS[smp.ansName].type;
        smp.mark = null;
        render();
      });
    }

    const compareWrap = htmlEl("div", "rc-id-compare");
    compareWrap.style.display = "none";
    root.appendChild(compareWrap);

    const keyWrap = htmlEl("div", "rc-id-key");
    keyWrap.style.display = "none";
    root.appendChild(keyWrap);
    if (config.hints) {
      keyWrap.appendChild(htmlEl("div", "rc-panel-head", "Rock identification key"));
      const tbl = htmlEl("table", "rc-key-table");
      // In the name task the key gives clues only, so it is not an answer key.
      const rows = task === "name" ? [
        ["Igneous", "Interlocking crystals or volcanic glass; no layers or fossils. Crystal size shows how fast it cooled: large = slowly underground, tiny = quickly at the surface, glass = almost instantly. Light colour = felsic magma, dark colour = mafic magma. Gas holes = frothy lava (does it float?)."],
        ["Sedimentary", "Rounded grains, pebbles, layers (beds) or fossils; often soft enough to scratch with a nail or coin. The size of the pieces (pebbles, sand or mud) tells you where it settled. Fossils that fizz with acid = made from shells."],
        ["Metamorphic", "Changed by heat and pressure, so any layers are squashed: flat smooth sheets (cleavage), shiny wavy layers (foliation) or light and dark bands. Some have sparkling interlocking crystals and no layers – the acid test and hardness tell calcite rocks from quartz rocks."],
      ] : [
        ["Igneous", "Interlocking crystals or volcanic glass, no layers or fossils. Large crystals = slow cooling (granite = light, gabbro = dark); medium = microgranite / dolerite; tiny = rhyolite (light) / basalt (dark); glassy = obsidian; gas holes = pumice (floats, light) / scoria (sinks, dark)."],
        ["Sedimentary", "Rounded grains, pebbles, beds/layers or fossils; often softer. Sand grains = sandstone (H 4); thin crumbling layers = shale (H 3); rounded pebbles = conglomerate (H 4); fossils & fizzes with acid = limestone (H 3)."],
        ["Metamorphic", "Changed by heat & pressure: slaty cleavage = slate (H 4); wavy shiny mica foliation = schist (H 4); light/dark bands = gneiss (H 6); sparkling crystals & fizzes, no fossils = marble (H 3); very hard interlocking quartz = quartzite (H 7)."],
      ];
      rows.forEach(r => {
        const tr = htmlEl("tr");
        tr.append(htmlEl("th", null, r[0]), htmlEl("td", null, r[1]));
        tbl.appendChild(tr);
      });
      keyWrap.appendChild(tbl);
    }

    const controls = htmlEl("div", "rc-controls");
    root.appendChild(controls);
    const btnCheck = btn("✓ Check all", "rc-btn-primary");
    controls.appendChild(btnCheck);
    let btnHint = null, btnKey = null, btnCompare = null, btnAns = null;
    if (config.hints) {
      btnHint = btn("💡 Hint");
      btnKey = btn("📖 Rock ID key");
      controls.append(btnHint, btnKey);
    }
    if (samples.length >= 2) {
      btnCompare = btn("⇄ Compare");
      controls.appendChild(btnCompare);
    }
    if (!config.noSolution) { btnAns = btn("Show answers"); controls.appendChild(btnAns); }
    const btnReset = btn("↺ Reset");
    controls.appendChild(btnReset);
    addFullscreen(root, controls);
    const feedback = htmlEl("div", "rc-feedback");
    root.appendChild(feedback);
    setFeedback(feedback, null, "");

    function scratchSummary(smp) {
      const done = SCRATCH_TOOLS.filter(t => t.id in smp.scratches);
      if (!done.length) return null;
      const yes = done.filter(t => smp.scratches[t.id]).map(t => t.label.toLowerCase());
      const no = done.filter(t => !smp.scratches[t.id]).map(t => t.label.toLowerCase());
      let txt = (yes.length ? "Scratched by: " + yes.join(", ") + ". " : "") + (no.length ? "Not scratched by: " + no.join(", ") + ". " : "");
      if (done.length === SCRATCH_TOOLS.length) {
        const h = ROCKS[smp.key].hardness;
        if (h < 2.5) txt += "Hardness less than 2.5.";
        else if (h < 3.5) txt += "Hardness between 2.5 and 3.5 (soft).";
        else if (h < 5.5) txt += "Hardness between 3.5 and 5.5.";
        else txt += "Hardness 5.5 or greater (hard).";
      }
      return txt;
    }

    function drawView() {
      const smp = samples[sel];
      const w = Math.max(240, Math.min(420, viewWrap.clientWidth - 2 || 380)), h = Math.round(w * 0.66);
      view.style.width = w + "px";
      view.style.height = h + "px";
      const ctx = hiCanvas(view, w, h);
      ctx.fillStyle = effect === "float" ? "#dbeafe" : "#f1f5f9";
      ctx.fillRect(0, 0, w, h);
      if (effect === "float") {
        const floats = ROCKS[smp.key].floats;
        ctx.fillStyle = "rgba(59,130,246,0.35)";
        ctx.fillRect(0, h * 0.4, w, h * 0.6);
        ctx.save();
        ctx.translate(w * 0.2, floats ? h * 0.12 : h * 0.47);
        ctx.scale(0.6, 0.6);
        drawSpecimen(ctx, smp.key, w, h, smp.seed, true);
        ctx.restore();
        ctx.fillStyle = "rgba(59,130,246,0.25)";
        ctx.fillRect(0, h * 0.4, w, h * 0.6);
        ctx.strokeStyle = "#2563eb";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.4);
        ctx.lineTo(w, h * 0.4);
        ctx.stroke();
        return;
      }
      drawSpecimen(ctx, smp.key, w, h, smp.seed);
      // Scratch marks so far
      SCRATCH_TOOLS.forEach((t, i) => {
        if (!(t.id in smp.scratches)) return;
        const x = w * (0.3 + i * 0.16), y = h * (0.35 + i * 0.08);
        ctx.strokeStyle = smp.scratches[t.id] ? "rgba(255,255,255,0.9)" : "rgba(120,120,120,0.35)";
        ctx.lineWidth = smp.scratches[t.id] ? 2.2 : 1;
        ctx.setLineDash(smp.scratches[t.id] ? [] : [3, 3]);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w * 0.12, y + h * 0.05);
        ctx.stroke();
        ctx.setLineDash([]);
      });
      if (effect === "lens") {
        const r = Math.min(w, h) * 0.36, cx = w * 0.56, cy = h * 0.46;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.translate(cx - r, cy - r);
        paintTexture(ctx, smp.key, r * 2, r * 2, smp.seed + 5, 2.6 * (w / 380));
        ctx.restore();
        ctx.strokeStyle = "#374151";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineCap = "round";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.75, cy + r * 0.75);
        ctx.lineTo(cx + r * 1.15, cy + r * 1.15);
        ctx.stroke();
        ctx.lineCap = "butt";
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 6, Math.PI * 1.1, Math.PI * 1.45);
        ctx.stroke();
      }
    }

    function acidAnim() {
      const smp = samples[sel];
      const fizz = ROCKS[smp.key].fizz;
      const t0 = performance.now();
      const R = rng(smp.seed + 99);
      const bubbles = [];
      if (effectAnim) cancelAnimationFrame(effectAnim);
      drawView();
      const baseCanvas = document.createElement("canvas");
      baseCanvas.width = view.width;
      baseCanvas.height = view.height;
      baseCanvas.getContext("2d").drawImage(view, 0, 0);
      const step = now => {
        if (effect !== "acid") return;
        const ctx = view.getContext("2d");
        const w = parseFloat(view.style.width), h = parseFloat(view.style.height);
        const dpr = view.width / w;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(baseCanvas, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cx = w * 0.5, cy = h * 0.42, el = (now - t0) / 1000;
        ctx.fillStyle = "rgba(186,230,253,0.55)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 34, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(14,116,144,0.6)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (el < 0.6) {
          ctx.fillStyle = "rgba(125,211,252,0.9)";
          ctx.beginPath();
          ctx.arc(cx, cy - 70 + el * 110, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (fizz && el > 0.5) {
          if (bubbles.length < 70) for (let k = 0; k < 3; k++) bubbles.push({ x: cx + (R() - 0.5) * 60, y: cy + (R() - 0.5) * 20, r: 1 + R() * 3, v: 10 + R() * 30, b: now });
          bubbles.forEach(b => {
            const a = (now - b.b) / 1000;
            const y = b.y - a * b.v;
            if (a > 1.6) { b.b = now; b.x = cx + (R() - 0.5) * 60; }
            ctx.strokeStyle = "rgba(255,255,255,0.95)";
            ctx.fillStyle = "rgba(224,242,254,0.6)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(b.x, y, b.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
        if (el < 6) effectAnim = requestAnimationFrame(step);
      };
      effectAnim = requestAnimationFrame(step);
    }

    function runTest(t) {
      const smp = samples[sel], rock = ROCKS[smp.key];
      scratchRow.style.display = t === "scratch" ? "" : "none";
      if (effectAnim) { cancelAnimationFrame(effectAnim); effectAnim = null; }
      effect = null;
      if (t === "lens") { smp.obs.lens = rock.lens; effect = "lens"; }
      else if (t === "layers") smp.obs.layers = LAYERS[rock.layers];
      else if (t === "fossils") smp.obs.fossils = rock.fossils ? "Yes – fossil shells and shell fragments can be seen." : "No fossils can be seen.";
      else if (t === "acid") {
        smp.obs.acid = rock.fizz ? "Fizzes! Bubbles of carbon dioxide gas – the rock contains calcium carbonate (calcite)." : "No fizzing.";
        effect = "acid";
      } else if (t === "float") {
        smp.obs.float = rock.floats ? "Floats! It is less dense than water because it is full of gas holes." : "Sinks.";
        effect = "float";
      } else if (t === "scratch") {
        setFeedback(feedback, "hint", "Choose a tool to scratch the sample with. Mohs hardness is shown in brackets.");
        render();
        return;
      }
      setFeedback(feedback, null, "");
      render();
      if (effect === "acid") acidAnim();
    }

    function scratch(tool) {
      const smp = samples[sel];
      smp.scratches[tool.id] = ROCKS[smp.key].hardness < tool.h;
      smp.obs.scratch = scratchSummary(smp);
      effect = null;
      setFeedback(feedback, null, "");
      render();
    }

    function renderCompare() {
      if (compareIdx === null || samples.length < 2) {
        compareWrap.style.display = "none";
        return;
      }
      compareWrap.style.display = "";
      compareWrap.textContent = "";
      const head = htmlEl("div", "rc-compare-head");
      head.appendChild(htmlEl("span", "rc-panel-head", "Side-by-side comparison"));
      const pickWrap = htmlEl("span", "rc-compare-pick");
      pickWrap.appendChild(htmlEl("span", "rc-opt-label", "Compare " + samples[sel].label + " with:"));
      const selEl = htmlEl("select", "rc-select rc-compare-select");
      selEl.setAttribute("aria-label", "Sample to compare with");
      samples.forEach((s, i) => {
        if (i === sel) return;
        const o = htmlEl("option", null, s.label + (answered ? " – " + ROCKS[s.key].name : ""));
        o.value = String(i);
        selEl.appendChild(o);
      });
      selEl.value = String(compareIdx);
      selEl.addEventListener("change", () => { compareIdx = parseInt(selEl.value, 10); renderCompare(); });
      const closeBtn = btn("✕ Close", "rc-btn-ghost-sm");
      closeBtn.addEventListener("click", () => { compareIdx = null; renderCompare(); if (btnCompare) btnCompare.classList.remove("rc-toggle-on"); });
      pickWrap.append(selEl, closeBtn);
      head.appendChild(pickWrap);
      compareWrap.appendChild(head);

      const grid = htmlEl("div", "rc-compare-grid");
      [samples[sel], samples[compareIdx]].forEach(s => {
        const col = htmlEl("div", "rc-compare-col");
        const c = htmlEl("canvas", "rc-compare-canvas");
        const ctx = hiCanvas(c, 190, 125);
        c.style.width = "190px";
        c.style.height = "125px";
        drawSpecimen(ctx, s.key, 190, 125, s.seed);
        col.append(c, htmlEl("div", "rc-compare-label", s.label + (answered ? " – " + ROCKS[s.key].name : "")));
        const obsList = htmlEl("ul", "rc-compare-obs");
        const order = ["lens", "layers", "fossils", "scratch", "acid", "float"];
        let anyObs = false;
        order.forEach(k => {
          if (!s.obs[k]) return;
          anyObs = true;
          const li = htmlEl("li");
          li.append(htmlEl("b", null, TEST_INFO[k].label.replace(/^\S+\s/, "") + ": "), document.createTextNode(s.obs[k]));
          obsList.appendChild(li);
        });
        if (!anyObs) obsList.appendChild(htmlEl("li", "rc-obs-empty", "No tests done yet."));
        col.appendChild(obsList);
        grid.appendChild(col);
      });
      compareWrap.appendChild(grid);
    }

    function render() {
      const smp = samples[sel];
      cards.forEach((c, i) => {
        const s = samples[i];
        c.classList.toggle("rc-id-card-sel", i === sel);
        c.setAttribute("aria-pressed", String(i === sel));
        const mark = c.querySelector(".rc-id-card-mark");
        mark.textContent = s.mark === true ? "✓" : s.mark === false ? "✗" : (s.ansType ? TYPE_INFO[s.ansType].label + (s.ansName ? ": " + ROCKS[s.ansName].name : "") : "");
        mark.className = "rc-id-card-mark" + (s.mark === true ? " rc-mark-ok" : s.mark === false ? " rc-mark-err" : "");
      });
      tests.forEach(t => {
        const done = t === "scratch" ? Object.keys(smp.scratches).length > 0 : !!smp.obs[t];
        testBtns[t].classList.toggle("rc-test-done", done);
      });
      viewCap.textContent = smp.label + (answered ? " – " + ROCKS[smp.key].name : "") +
        (effect === "lens" ? " (through a hand lens)" : effect === "float" ? " (in a beaker of water)" : effect === "acid" ? " (a drop of dilute hydrochloric acid)" : "");
      if (effect !== "acid") drawView();
      // Observations
      obsTable.textContent = "";
      const order = ["lens", "layers", "fossils", "scratch", "acid", "float"];
      let any = false;
      order.forEach(k => {
        if (!smp.obs[k]) return;
        any = true;
        const tr = htmlEl("tr");
        tr.append(htmlEl("th", null, TEST_INFO[k].label.replace(/^\S+\s/, "")), htmlEl("td", null, smp.obs[k]));
        obsTable.appendChild(tr);
      });
      if (!any) {
        const tr = htmlEl("tr");
        const td = htmlEl("td", "rc-obs-empty", "No tests done yet on " + smp.label + ".");
        tr.appendChild(td);
        obsTable.appendChild(tr);
      }
      TYPE_ORDER.forEach(t => {
        typeBtns[t].classList.toggle("rc-toggle-on", smp.ansType === t);
        typeBtns[t].setAttribute("aria-pressed", String(smp.ansType === t));
      });
      if (nameSel) {
        nameSel.textContent = "";
        const o0 = htmlEl("option", null, smp.ansType ? "Name the " + TYPE_INFO[smp.ansType].label.toLowerCase() + " rock…" : "Name the rock…");
        o0.value = "";
        nameSel.appendChild(o0);
        Object.keys(ROCKS).filter(k => !smp.ansType || ROCKS[k].type === smp.ansType)
          .sort((a, b) => ROCKS[a].name.localeCompare(ROCKS[b].name))
          .forEach(k => {
            const o = htmlEl("option", null, ROCKS[k].name);
            o.value = k;
            nameSel.appendChild(o);
          });
        nameSel.value = smp.ansName || "";
        nameSel.disabled = answered;
      }
      btnCheck.disabled = answered;
      renderCompare();
    }

    btnCheck.addEventListener("click", () => {
      const left = samples.filter(s => !s.ansType || (task === "name" && !s.ansName)).length;
      if (left) {
        setFeedback(feedback, "hint", "Classify every sample first – " + left + " still to go.");
        return;
      }
      let right = 0;
      samples.forEach(s => {
        const ok = s.ansType === ROCKS[s.key].type && (task !== "name" || s.ansName === s.key);
        s.mark = ok;
        if (ok) right++;
      });
      render();
      if (right === samples.length) {
        setFeedback(feedback, "ok", "All " + right + " samples correct! Excellent rock detective work.");
        root.classList.remove("rc-wrong");
        root.classList.add("rc-right");
        notifyGroup(root, "check", true);
      } else {
        setFeedback(feedback, "err", right + " of " + samples.length + " correct. Select a sample marked ✗, do more tests and try again.");
        root.classList.add("rc-wrong");
      }
    });
    if (btnHint) {
      btnHint.addEventListener("click", () => {
        const smp = samples[sel];
        const done = Object.keys(smp.obs).length;
        if (done < 2) {
          setFeedback(feedback, "hint", "Hint: start with the hand lens. Interlocking crystals or glass point to igneous or metamorphic rock; rounded grains, pebbles or fossils point to sedimentary rock. Then look for layers or bands.");
        } else {
          setFeedback(feedback, "hint", "Hint for " + smp.label + ": " + ROCKS[smp.key].hint);
        }
      });
    }
    if (btnKey) {
      btnKey.addEventListener("click", () => {
        showKey = !showKey;
        keyWrap.style.display = showKey ? "" : "none";
        btnKey.classList.toggle("rc-toggle-on", showKey);
        btnKey.setAttribute("aria-pressed", String(showKey));
      });
    }
    if (btnCompare) {
      btnCompare.addEventListener("click", () => {
        compareIdx = compareIdx === null ? (sel === 0 ? 1 : 0) : null;
        btnCompare.classList.toggle("rc-toggle-on", compareIdx !== null);
        btnCompare.setAttribute("aria-pressed", String(compareIdx !== null));
        renderCompare();
      });
    }
    if (btnAns) {
      btnAns.addEventListener("click", () => {
        answered = true;
        samples.forEach(s => {
          s.ansType = ROCKS[s.key].type;
          s.ansName = s.key;
          s.mark = true;
        });
        render();
        setFeedback(feedback, "hint", samples.map(s => s.label + ": " + ROCKS[s.key].name + " (" + TYPE_INFO[ROCKS[s.key].type].label.toLowerCase() + ")").join(" · "));
        root.classList.add("rc-answered");
        notifyGroup(root, "answer", true);
      });
    }
    btnReset.addEventListener("click", () => {
      if (effectAnim) { cancelAnimationFrame(effectAnim); effectAnim = null; }
      answered = false;
      samples.forEach(s => { s.obs = {}; s.scratches = {}; s.ansType = null; s.ansName = ""; s.mark = null; });
      sel = 0;
      effect = null;
      compareIdx = null;
      if (btnCompare) { btnCompare.classList.remove("rc-toggle-on"); btnCompare.setAttribute("aria-pressed", "false"); }
      scratchRow.style.display = "none";
      root.classList.remove("rc-right", "rc-wrong", "rc-answered");
      setFeedback(feedback, null, "");
      render();
    });

    if (!samples.length) {
      root.appendChild(htmlEl("div", "rc-text", "No samples given."));
      return;
    }
    render();
    window.addEventListener("resize", debounce(() => { if (effect !== "acid") drawView(); }, 150));
  }

  /* =====================================================================
     Bootstrap all .rc-block widgets on the page
     ===================================================================== */

  function init() {
    document.querySelectorAll(".rc-block[data-rc]").forEach(root => {
      if (root.dataset.rcReady) return;
      root.dataset.rcReady = "1";
      try {
        const config = decodeConfig(root.dataset.rc);
        root.textContent = "";
        root.classList.add("rc-mode-" + config.mode);
        if (config.mode === "cooling") mountCooling(root, config);
        else if (config.mode === "rockid") mountRockId(root, config);
        else mountSandbox(root, config);
      } catch (err) {
        root.textContent = "Error loading rock cycle widget: " + err.message;
        if (window.console) console.error(err);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
