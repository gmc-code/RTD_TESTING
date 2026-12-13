/* microscope - interactive Year 7-8 Virtual Light Microscope & Cell Explorer.
   Modes:
     explorer  Virtual Light Microscope & Cell Explorer:
               - Coarse & fine focus knobs (blur-to-sharp optics)
               - Objective lens turret (4x, 10x, 40x) with dynamic FOV & total mag
               - Diaphragm light control (1-5) & stage pan
               - 6 specimens (onion, cheek, palisade, rbc, roothair, neuron)
                 with toggleable biological stain and clickable organelles
     assess    Assessment tasks:
               - mystery: focus a mystery slide & identify cell type + specimen
               - magnification: calculate total magnification or missing lens
               - size: estimate cell size (um) from field of view diameter
               - mixed: combined lab practical
*/
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  let instanceSeq = 0;

  /* =====================================================================
     Helpers
     ===================================================================== */

  function htmlEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k in attrs) node.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function btn(text, cls) {
    const b = htmlEl("button", "ms-btn" + (cls ? " " + cls : ""), text);
    b.type = "button";
    return b;
  }

  function decodeConfig(b64) {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder("utf-8").decode(bytes));
  }

  function notifyGroup(root, how, correct) {
    root.dispatchEvent(new CustomEvent("activitygroup:complete", {
      bubbles: true,
      detail: { how: how, correct: !!correct, activity: "microscope" }
    }));
  }

  function addFullscreen(root, bar) {
    if (!document.fullscreenEnabled || !root.requestFullscreen) return;
    const fsBtn = btn("⛶ Full screen", "ms-btn-ghost");
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement === root) {
        document.exitFullscreen().catch(() => {});
      } else if (root.requestFullscreen) {
        root.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === root;
      root.classList.toggle("ms-is-fullscreen", on);
      fsBtn.textContent = on ? "✕ Exit full screen" : "⛶ Full screen";
    });
    bar.appendChild(fsBtn);
  }

  function setFeedback(el, kind, text) {
    if (!el.hasAttribute("role")) {
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
    }
    el.className = "ms-feedback" + (kind ? " ms-fb-" + kind : "");
    el.textContent = text || "";
    el.style.display = text ? "" : "none";
  }

  function header(root, config) {
    if (config.title) root.appendChild(htmlEl("div", "ms-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "ms-text", config.text));
    if (config.goal) root.appendChild(htmlEl("div", "ms-goal", config.goal));
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function shuffleCopy(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  /* =====================================================================
     Optical Model
     ===================================================================== */

  const OBJECTIVE_META = {
    4:  { name: "Scanning",   band: "red",    coarseOff: 0, fineOff: 0,  coarseSens: 0.15, fineSens: 0.08, barUm: 1000 },
    10: { name: "Low power",  band: "yellow", coarseOff: 2, fineOff: 1,  coarseSens: 0.28, fineSens: 0.24, barUm: 500  },
    40: { name: "High power", band: "blue",   coarseOff: 4, fineOff: -1, coarseSens: 0.62, fineSens: 0.55, barUm: 100  },
  };

  const DIAPHRAGM_LEVELS = {
    1: { label: "1 — Dim",        bg: "#bfc8d4", filter: "brightness(0.46) contrast(1.12)" },
    2: { label: "2 — Low-Med",    bg: "#e3eaf3", filter: "brightness(0.82) contrast(1.18)" },
    3: { label: "3 — Optimal",    bg: "#f7fafc", filter: "brightness(1.00) contrast(1.05)" },
    4: { label: "4 — Bright",     bg: "#ffffff", filter: "brightness(1.18) contrast(0.90)" },
    5: { label: "5 — Glare",      bg: "#ffffff", filter: "brightness(1.42) contrast(0.68)" },
  };

  function getOpticalMetrics(eyepiece, objective) {
    const totalMag = eyepiece * objective;
    // Standard 18 mm field number -> 18000 um / objective, scaled for eyepiece
    const fovUm = Math.round(180000 / totalMag);
    const fovText = fovUm >= 1000
      ? fovUm + " µm (" + (fovUm / 1000).toFixed(2).replace(/\.?0+$/, "") + " mm)"
      : fovUm + " µm";
    return {
      eyepiece: eyepiece,
      objective: objective,
      totalMag: totalMag,
      fovUm: fovUm,
      fovText: fovText,
      scale: totalMag / 400, // 1.0 at 400x (FOV 450 um -> 368 SVG units)
    };
  }

  function computeBlur(spec, objective, coarse, fine) {
    const om = OBJECTIVE_META[objective] || OBJECTIVE_META[10];
    const targetC = spec.focusTarget + om.coarseOff;
    const targetF = spec.fineTarget + om.fineOff;
    const dC = Math.abs(coarse - targetC);
    const dF = Math.abs(fine - targetF);
    const blur = clamp(dC * om.coarseSens + dF * om.fineSens, 0, 14);
    const sharpness = Math.round(clamp(100 - blur * 11, 0, 100));
    return { blur: blur, sharpness: sharpness, targetC: targetC, targetF: targetF };
  }

  /* =====================================================================
     Specimens Database (keys match microscope.py SPECIMENS)
     ===================================================================== */

  const SPECIMENS = {
    "onion": {
      label: "Onion Epidermis",
      shortLabel: "Onion",
      category: "plant",
      categoryLabel: "Plant cell",
      kingdom: "Plant",
      dotColor: "#d97706",
      stainName: "Iodine solution",
      stainNote: "Iodine binds to starch and proteins, turning the cell walls and nuclei golden-amber so transparent plant cells become clearly visible.",
      focusTarget: 62,
      fineTarget: 1,
      idealDiaphragm: 3,
      cellSizeUm: 150,
      summary: "Brick-like rectangular plant cells with rigid cell walls, large central vacuoles, and nuclei pushed to the side. Contains no chloroplasts because onion bulbs grow underground without sunlight.",
      organelles: [
        {
          id: "cell-wall",
          name: "Cell wall",
          tag: "Plant only",
          tagClass: "is-plant",
          x: -61, y: -23,
          structure: "Thick, rigid outer box-like layer made of cellulose surrounding each cell.",
          function: "Gives the plant cell a fixed rectangular shape and structural support so it does not burst when full of water.",
        },
        {
          id: "cell-membrane",
          name: "Cell membrane",
          tag: "Plant & Animal",
          tagClass: "",
          x: -24, y: -19,
          structure: "Very thin, flexible boundary pressed tightly against the inside of the cell wall.",
          function: "Controls which substances (such as water, nutrients, and wastes) enter and leave the cell.",
        },
        {
          id: "nucleus",
          name: "Nucleus",
          tag: "Plant & Animal",
          tagClass: "",
          x: 34, y: -8,
          structure: "Dense, rounded oval structure stained dark amber-brown and pushed near the cell wall.",
          function: "Contains DNA and controls all cell activities, growth, and reproduction.",
        },
        {
          id: "vacuole",
          name: "Large central vacuole",
          tag: "Plant only",
          tagClass: "is-plant",
          x: -8, y: 2,
          structure: "Huge fluid-filled sac occupying most of the interior of the cell.",
          function: "Stores water, sugars, and dissolved ions, and creates turgor pressure to keep plant tissues firm.",
        },
        {
          id: "cytoplasm",
          name: "Cytoplasm",
          tag: "Plant & Animal",
          tagClass: "",
          x: 46, y: 12,
          structure: "Thin jelly-like fluid layer lining the edge of the cell around the vacuole.",
          function: "Suspends organelles and is the site where most chemical reactions of the cell take place.",
        },
      ],
    },
    "cheek": {
      label: "Human Cheek Cell",
      shortLabel: "Cheek",
      category: "animal",
      categoryLabel: "Animal cell",
      kingdom: "Animal",
      dotColor: "#2563eb",
      stainName: "Methylene blue",
      stainNote: "Methylene blue binds to DNA in the nucleus, staining it deep royal blue against the pale blue cytoplasm.",
      focusTarget: 48,
      fineTarget: -2,
      idealDiaphragm: 2,
      cellSizeUm: 60,
      summary: "Flat, irregularly rounded animal cells bounded only by a flexible cell membrane (no rigid cell wall, no chloroplasts, and no large central vacuole).",
      organelles: [
        {
          id: "cell-membrane",
          name: "Cell membrane",
          tag: "Plant & Animal",
          tagClass: "",
          x: -22, y: -14,
          structure: "Thin, flexible outer boundary with an irregular rounded outline (no rigid cell wall).",
          function: "Holds the cell together and regulates the movement of materials in and out of the cell.",
        },
        {
          id: "nucleus",
          name: "Nucleus",
          tag: "Plant & Animal",
          tagClass: "",
          x: 2, y: -2,
          structure: "Prominent dark-blue oval near the centre of the cell.",
          function: "Stores genetic information (DNA) and directs cell functions and cell division.",
        },
        {
          id: "cytoplasm",
          name: "Cytoplasm",
          tag: "Plant & Animal",
          tagClass: "",
          x: 16, y: 11,
          structure: "Pale blue, faintly granular jelly-like fluid filling the cell interior.",
          function: "Supports cell organelles and provides the medium for cellular chemical reactions.",
        },
      ],
    },
    "palisade": {
      label: "Leaf Palisade Cell",
      shortLabel: "Palisade",
      category: "specialised",
      categoryLabel: "Specialised cell",
      kingdom: "Plant (specialised)",
      dotColor: "#16a34a",
      stainName: "Toluidine blue",
      stainNote: "Toluidine blue highlights the cellulose cell wall and nucleus while the natural green chlorophyll in chloroplasts stands out vividly.",
      focusTarget: 70,
      fineTarget: 2,
      idealDiaphragm: 3,
      cellSizeUm: 90,
      summary: "Specialised columnar plant cells found near the upper surface of leaves, packed with green chloroplasts to maximise light absorption for photosynthesis.",
      organelles: [
        {
          id: "chloroplasts",
          name: "Chloroplasts",
          tag: "Specialised plant",
          tagClass: "is-spec",
          x: -24, y: -11,
          structure: "Numerous green oval discs containing chlorophyll, arranged around the edge of the cell.",
          function: "Absorb sunlight energy to convert water and carbon dioxide into glucose and oxygen (photosynthesis).",
        },
        {
          id: "cell-wall",
          name: "Cell wall",
          tag: "Plant only",
          tagClass: "is-plant",
          x: -36, y: 0,
          structure: "Tall, rigid rectangular outer wall allowing cells to pack tightly upright in the leaf.",
          function: "Maintains the elongated columnar shape so maximum chloroplasts face incoming sunlight.",
        },
        {
          id: "vacuole",
          name: "Large central vacuole",
          tag: "Plant only",
          tagClass: "is-plant",
          x: 0, y: 0,
          structure: "Large clear central sac pushing the chloroplasts outward toward the cell edges.",
          function: "Keeps the cell turgid and pushes chloroplasts close to the light-receiving outer boundary.",
        },
        {
          id: "nucleus",
          name: "Nucleus",
          tag: "Plant & Animal",
          tagClass: "",
          x: 24, y: 6,
          structure: "Small oval structure tucked in the cytoplasm beside the vacuole.",
          function: "Controls cell metabolism and produces enzymes needed for photosynthesis.",
        },
        {
          id: "cell-membrane",
          name: "Cell membrane",
          tag: "Plant & Animal",
          tagClass: "",
          x: 12, y: -15,
          structure: "Thin semi-permeable layer lining the inside of the cell wall.",
          function: "Allows carbon dioxide, oxygen, and water to diffuse in and out of the cell.",
        },
      ],
    },
    "rbc": {
      label: "Red Blood Cell",
      shortLabel: "Red Blood",
      category: "specialised",
      categoryLabel: "Specialised cell",
      kingdom: "Animal (specialised)",
      dotColor: "#dc2626",
      stainName: "Giemsa stain",
      stainNote: "Giemsa stain colours haemoglobin-rich red blood cells pinkish-red, revealing their paler biconcave centre.",
      focusTarget: 38,
      fineTarget: -1,
      idealDiaphragm: 3,
      cellSizeUm: 8,
      summary: "Specialised animal cells (~7–8 µm) shaped like flexible biconcave discs with NO nucleus, maximising both surface-area-to-volume ratio and space for oxygen-carrying haemoglobin.",
      organelles: [
        {
          id: "biconcave-centre",
          name: "Biconcave shape (no nucleus)",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: 0, y: 0,
          structure: "Flattened disc indented on both sides (appears paler in the centre) and completely lacks a nucleus.",
          function: "Increases surface-area-to-volume ratio for faster oxygen diffusion and frees extra space for haemoglobin.",
        },
        {
          id: "haemoglobin",
          name: "Haemoglobin-rich cytoplasm",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: 10, y: -4,
          structure: "Red-tinted cytoplasm packed with millions of iron-containing haemoglobin protein molecules.",
          function: "Binds reversibly with oxygen in the lungs and releases it to respiring body tissues.",
        },
        {
          id: "cell-membrane",
          name: "Flexible cell membrane",
          tag: "Plant & Animal",
          tagClass: "",
          x: -14, y: 8,
          structure: "Thin, elastic outer membrane without a rigid cell wall.",
          function: "Allows the cell to bend and squeeze through microscopic capillaries.",
        },
        {
          id: "side-profile",
          name: "Dumbbell side profile",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: -54, y: -28,
          structure: "When viewed edge-on, the double-dimpled disc looks like a tiny dumbbell.",
          function: "Keeps every haemoglobin molecule close to the surface for rapid gas exchange.",
        },
      ],
    },
    "roothair": {
      label: "Root Hair Cell",
      shortLabel: "Root Hair",
      category: "specialised",
      categoryLabel: "Specialised cell",
      kingdom: "Plant (specialised)",
      dotColor: "#0d9488",
      stainName: "Toluidine blue",
      stainNote: "Toluidine blue outlines the cell wall, thin root hair extension, and nucleus of these transparent underground plant cells.",
      focusTarget: 55,
      fineTarget: 3,
      idealDiaphragm: 3,
      cellSizeUm: 225,
      summary: "Specialised underground plant cells with a long finger-like extension that dramatically increases surface area for absorbing water and dissolved minerals. No chloroplasts.",
      organelles: [
        {
          id: "hair-extension",
          name: "Root hair extension",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: 52, y: 0,
          structure: "Long, thin finger-like outgrowth extending far into the spaces between soil particles.",
          function: "Greatly increases surface area to absorb water by osmosis and dissolved minerals rapidly.",
        },
        {
          id: "cell-wall",
          name: "Thin cell wall",
          tag: "Plant only",
          tagClass: "is-plant",
          x: -66, y: -26,
          structure: "Rigid cellulose wall that becomes thinner along the root hair projection.",
          function: "Supports the cell while allowing water and dissolved mineral ions to pass through easily.",
        },
        {
          id: "vacuole",
          name: "Extended large vacuole",
          tag: "Plant only",
          tagClass: "is-plant",
          x: -10, y: 2,
          structure: "Large fluid-filled vacuole stretching from the main cell body right into the hair tip.",
          function: "Maintains a concentrated cell sap that draws water into the cell by osmosis.",
        },
        {
          id: "nucleus",
          name: "Nucleus",
          tag: "Plant & Animal",
          tagClass: "",
          x: -56, y: 12,
          structure: "Rounded nucleus positioned in the main body of the cell (no chloroplasts present).",
          function: "Controls cell growth and active transport proteins for mineral uptake.",
        },
      ],
    },
    "neuron": {
      label: "Motor Neuron",
      shortLabel: "Neuron",
      category: "specialised",
      categoryLabel: "Specialised cell",
      kingdom: "Animal (specialised)",
      dotColor: "#7c3aed",
      stainName: "Nissl / silver stain",
      stainNote: "Nissl and silver stains colour the cell body and branching dendrites deep violet-purple and highlight the long insulated axon.",
      focusTarget: 44,
      fineTarget: -3,
      idealDiaphragm: 3,
      cellSizeUm: 150,
      summary: "Specialised animal nerve cell with branching dendrites, a star-shaped cell body, and a long myelin-insulated axon that transmits rapid electrical impulses across the body.",
      organelles: [
        {
          id: "dendrites",
          name: "Dendrites",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: -112, y: -42,
          structure: "Tree-like branching extensions radiating from the cell body.",
          function: "Receive incoming chemical and electrical signals from many neighbouring neurons.",
        },
        {
          id: "soma",
          name: "Cell body (soma)",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: -68, y: 22,
          structure: "Star-shaped central region containing cytoplasm and organelles.",
          function: "Integrates incoming signals and maintains the health of the entire neuron.",
        },
        {
          id: "nucleus",
          name: "Nucleus",
          tag: "Plant & Animal",
          tagClass: "",
          x: -66, y: -2,
          structure: "Large rounded nucleus with a dark nucleolus inside the cell body.",
          function: "Stores DNA and directs the production of proteins and neurotransmitters.",
        },
        {
          id: "myelin",
          name: "Axon & Myelin sheath",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: 22, y: -2,
          structure: "Long cable-like fibre (axon) wrapped in fatty insulating myelin segments.",
          function: "Carries electrical nerve impulses over long distances at very high speed.",
        },
        {
          id: "terminals",
          name: "Axon terminals",
          tag: "Specialised adaptation",
          tagClass: "is-spec",
          x: 118, y: 4,
          structure: "Fine branched endings at the far tip of the axon.",
          function: "Release chemical neurotransmitters across synapses to stimulate muscles or other neurons.",
        },
      ],
    },
  };

  /* =====================================================================
     Specimen SVG Renderers (authored at 400x scale: 368 SVG units = 450 um)
     ===================================================================== */

  function drawOnion(parent, stained, uid) {
    const p = stained
      ? { wall: "#92400e", wallFill: "#fef3c7", mem: "#d97706", vac: "#fffbeb", nuc: "#78350f", cyto: "#fde68a" }
      : { wall: "#94a3b8", wallFill: "#f8fafc", mem: "#cbd5e1", vac: "#ffffff", nuc: "#cbd5e1", cyto: "#f1f5f9" };

    // Tiled brick-like onion epidermis cells (123 x 46 SVG units -> 3 cells across 368-unit FOV = 150 um)
    const cw = 123;
    const ch = 46;
    const patId = "ms-pat-onion-" + uid;
    const defs = svgEl("defs", {}, parent);
    const pat = svgEl("pattern", {
      id: patId, width: cw * 2, height: ch * 2,
      patternUnits: "userSpaceOnUse", x: -cw / 2, y: -ch / 2
    }, defs);

    const cells = [
      [0, 0], [cw, 0],
      [-cw / 2, ch], [cw / 2, ch], [cw * 1.5, ch]
    ];
    cells.forEach(([cx, cy], idx) => {
      svgEl("rect", {
        x: cx, y: cy, width: cw, height: ch, rx: 3,
        fill: p.wallFill, stroke: p.wall, "stroke-width": 2.6
      }, pat);
      svgEl("rect", {
        x: cx + 3.2, y: cy + 3.2, width: cw - 6.4, height: ch - 6.4, rx: 2,
        fill: p.cyto, stroke: p.mem, "stroke-width": 0.9, opacity: 0.75
      }, pat);
      // Large central vacuole
      svgEl("rect", {
        x: cx + 7, y: cy + 6.5, width: cw - 14, height: ch - 13, rx: 5,
        fill: p.vac, opacity: stained ? 0.78 : 0.88
      }, pat);
      // Nucleus pushed near edge
      const nx = cx + (idx % 2 === 0 ? cw * 0.78 : cw * 0.24);
      const ny = cy + (idx % 2 === 0 ? ch * 0.32 : ch * 0.68);
      svgEl("ellipse", {
        cx: nx, cy: ny, rx: 7.5, ry: 5,
        fill: p.nuc, opacity: stained ? 0.88 : 0.45
      }, pat);
      svgEl("circle", {
        cx: nx + 1.5, cy: ny - 0.5, r: 1.8,
        fill: stained ? "#451a03" : "#94a3b8", opacity: 0.75
      }, pat);
    });

    // Large slide backdrop filled with repeating onion tissue
    svgEl("rect", { x: -2200, y: -2200, width: 4400, height: 4400, fill: "url(#" + patId + ")" }, parent);

    // Hero central cell with crisp detail for organelle hotspots (centred at 0,0)
    const g = svgEl("g", {}, parent);
    svgEl("rect", {
      x: -cw / 2, y: -ch / 2, width: cw, height: ch, rx: 3.5,
      fill: p.wallFill, stroke: p.wall, "stroke-width": 3.2
    }, g);
    svgEl("rect", {
      x: -cw / 2 + 3.5, y: -ch / 2 + 3.5, width: cw - 7, height: ch - 7, rx: 2,
      fill: p.cyto, stroke: p.mem, "stroke-width": 1.1
    }, g);
    svgEl("rect", {
      x: -cw / 2 + 8, y: -ch / 2 + 7, width: cw - 16, height: ch - 14, rx: 6,
      fill: p.vac, stroke: p.mem, "stroke-width": 0.6, "stroke-dasharray": "3 2", opacity: 0.9
    }, g);
    svgEl("ellipse", {
      cx: 34, cy: -8, rx: 8.5, ry: 5.5,
      fill: p.nuc, opacity: stained ? 0.92 : 0.52
    }, g);
    svgEl("circle", { cx: 36, cy: -8.5, r: 2.1, fill: stained ? "#451a03" : "#64748b" }, g);
  }

  function drawCheek(parent, stained, uid) {
    const p = stained
      ? { mem: "#2563eb", cyto: "#bfdbfe", cyto2: "#93c5fd", nuc: "#1e3a8a", dot: "#3b82f6" }
      : { mem: "#94a3b8", cyto: "#f1f5f9", cyto2: "#e2e8f0", nuc: "#94a3b8", dot: "#cbd5e1" };

    // Repeating scatter pattern of irregular squamous cheek cells (~49 SVG units = 60 um -> ~7.5 across FOV)
    const patId = "ms-pat-cheek-" + uid;
    const defs = svgEl("defs", {}, parent);
    const pat = svgEl("pattern", {
      id: patId, width: 220, height: 220, patternUnits: "userSpaceOnUse"
    }, defs);

    const shapes = [
      { x: 35, y: 38, r: 0, s: 0.95 },
      { x: 105, y: 28, r: 45, s: 1.02 },
      { x: 175, y: 52, r: 120, s: 0.92 },
      { x: 60, y: 112, r: 200, s: 1.04 },
      { x: 140, y: 122, r: 75, s: 0.96 },
      { x: 25, y: 182, r: 150, s: 0.94 },
      { x: 102, y: 192, r: 290, s: 1.0 },
      { x: 182, y: 178, r: 35, s: 0.95 },
    ];
    const blobD = "M -24,-6 C -26,-19 -10,-25 4,-23 C 19,-21 26,-10 24,5 C 22,19 9,25 -6,23 C -20,21 -23,8 -24,-6 Z";

    shapes.forEach(sh => {
      const cg = svgEl("g", { transform: "translate(" + sh.x + "," + sh.y + ") rotate(" + sh.r + ") scale(" + sh.s + ")" }, pat);
      svgEl("path", {
        d: blobD, fill: p.cyto, stroke: p.mem, "stroke-width": 1.6, opacity: stained ? 0.72 : 0.55
      }, cg);
      svgEl("ellipse", { cx: 2, cy: -1, rx: 6.5, ry: 5, fill: p.nuc, opacity: stained ? 0.85 : 0.42 }, cg);
    });

    svgEl("rect", { x: -2200, y: -2200, width: 4400, height: 4400, fill: "url(#" + patId + ")" }, parent);

    // Clean central row & cluster of cheek cells (about 49 SVG units each) for clear FOV estimation + hotspots
    const cluster = [
      { x: -148, y: 4, r: 15 },
      { x: -98, y: -6, r: 80 },
      { x: -49, y: 3, r: 140 },
      { x: 0, y: 0, r: 0, hero: true },
      { x: 50, y: -4, r: 210 },
      { x: 99, y: 5, r: 50 },
      { x: 148, y: -3, r: 110 },
      { x: -24, y: -52, r: 30 },
      { x: 34, y: 54, r: 165 },
    ];
    cluster.forEach(c => {
      const cg = svgEl("g", { transform: "translate(" + c.x + "," + c.y + ") rotate(" + c.r + ")" }, parent);
      svgEl("path", {
        d: blobD,
        fill: c.hero ? p.cyto2 : p.cyto,
        stroke: p.mem,
        "stroke-width": c.hero ? 2.2 : 1.7,
        opacity: stained ? 0.84 : 0.65
      }, cg);
      // Cytoplasm granules
      [[-10, -8], [11, -10], [14, 9], [-12, 10], [-4, 14]].forEach(([gx, gy]) => {
        svgEl("circle", { cx: gx, cy: gy, r: 1.1, fill: p.dot, opacity: stained ? 0.5 : 0.35 }, cg);
      });
      // Nucleus
      svgEl("ellipse", {
        cx: 2, cy: -2, rx: 7.2, ry: 5.5,
        fill: p.nuc, opacity: stained ? 0.92 : 0.48
      }, cg);
      svgEl("circle", { cx: 3.5, cy: -2.5, r: 1.8, fill: stained ? "#172554" : "#64748b", opacity: 0.8 }, cg);
    });
  }

  function drawPalisade(parent, stained, uid) {
    const p = stained
      ? { wall: "#3730a3", wallFill: "#e0e7ff", mem: "#6366f1", vac: "#eef2ff", chloro: "#15803d", chloroStroke: "#14532d", nuc: "#4c1d95" }
      : { wall: "#64748b", wallFill: "#f8fafc", mem: "#94a3b8", vac: "#ffffff", chloro: "#16a34a", chloroStroke: "#15803d", nuc: "#94a3b8" };

    // Palisade cells: 74 x 34 SVG units (length 90 um -> 5 cells across 368-unit FOV)
    const cw = 74;
    const ch = 34;
    const patId = "ms-pat-pal-" + uid;
    const defs = svgEl("defs", {}, parent);
    const pat = svgEl("pattern", {
      id: patId, width: cw, height: ch, patternUnits: "userSpaceOnUse", x: -cw / 2, y: -ch / 2
    }, defs);

    svgEl("rect", {
      x: 0.5, y: 0.5, width: cw - 1, height: ch - 1, rx: 4,
      fill: p.wallFill, stroke: p.wall, "stroke-width": 2.2
    }, pat);
    svgEl("rect", {
      x: 4, y: 4, width: cw - 8, height: ch - 8, rx: 3,
      fill: p.vac, stroke: p.mem, "stroke-width": 0.7
    }, pat);

    // Chloroplasts lined along the periphery
    const cpos = [
      [11, 7], [22, 6.5], [34, 6.5], [46, 6.5], [58, 7], [65, 12],
      [65, 22], [56, 27], [44, 27.5], [32, 27.5], [20, 27], [10, 25], [8, 16]
    ];
    cpos.forEach(([x, y]) => {
      svgEl("ellipse", {
        cx: x, cy: y, rx: 4.1, ry: 2.3,
        fill: p.chloro, stroke: p.chloroStroke, "stroke-width": 0.6, opacity: 0.92
      }, pat);
    });
    svgEl("ellipse", { cx: 56, cy: 18, rx: 5.5, ry: 3.8, fill: p.nuc, opacity: stained ? 0.85 : 0.45 }, pat);

    svgEl("rect", { x: -2200, y: -2200, width: 4400, height: 4400, fill: "url(#" + patId + ")" }, parent);

    // Hero central palisade cell
    const g = svgEl("g", {}, parent);
    svgEl("rect", {
      x: -cw / 2, y: -ch / 2, width: cw, height: ch, rx: 4.5,
      fill: p.wallFill, stroke: p.wall, "stroke-width": 2.8
    }, g);
    svgEl("rect", {
      x: -cw / 2 + 4, y: -ch / 2 + 4, width: cw - 8, height: ch - 8, rx: 3.5,
      fill: p.vac, stroke: p.mem, "stroke-width": 0.9
    }, g);
    cpos.forEach(([x, y]) => {
      svgEl("ellipse", {
        cx: x - cw / 2, cy: y - ch / 2, rx: 4.3, ry: 2.4,
        fill: p.chloro, stroke: p.chloroStroke, "stroke-width": 0.7
      }, g);
    });
    svgEl("ellipse", {
      cx: 22, cy: 4, rx: 6, ry: 4.2,
      fill: p.nuc, opacity: stained ? 0.9 : 0.5
    }, g);
  }

  function drawRBC(parent, stained, uid) {
    const p = stained
      ? { rim: "#dc2626", fill: "#f87171", center: "#fee2e2", stroke: "#991b1b" }
      : { rim: "#e5a3a3", fill: "#f8d7da", center: "#fff5f5", stroke: "#c98a8a" };

    const gradId = "ms-rbc-grad-" + uid;
    const patId = "ms-pat-rbc-" + uid;
    const defs = svgEl("defs", {}, parent);

    const rg = svgEl("radialGradient", { id: gradId, cx: "50%", cy: "50%", r: "50%" }, defs);
    svgEl("stop", { offset: "0%", "stop-color": p.center }, rg);
    svgEl("stop", { offset: "45%", "stop-color": p.fill }, rg);
    svgEl("stop", { offset: "85%", "stop-color": p.rim }, rg);
    svgEl("stop", { offset: "100%", "stop-color": p.stroke }, rg);

    const pat = svgEl("pattern", {
      id: patId, width: 160, height: 160, patternUnits: "userSpaceOnUse"
    }, defs);

    const discs = [
      [22, 24, 12], [65, 18, 11.5], [118, 30, 12], [148, 72, 11.5],
      [32, 74, 12], [86, 68, 12.2], [54, 118, 11.8], [116, 114, 12],
      [18, 142, 11.5], [142, 142, 12]
    ];
    discs.forEach(([x, y, r]) => {
      svgEl("circle", {
        cx: x, cy: y, r: r,
        fill: "url(#" + gradId + ")", stroke: p.stroke, "stroke-width": 0.9, opacity: 0.92
      }, pat);
    });

    svgEl("rect", { x: -2200, y: -2200, width: 4400, height: 4400, fill: "url(#" + patId + ")" }, parent);

    // Hero central RBCs + edge-on biconcave dumbbell profile
    const heroDiscs = [
      [0, 0, 16], [42, -16, 14], [-38, 22, 14.5], [26, 36, 13.5], [-26, -34, 13.5]
    ];
    heroDiscs.forEach(([x, y, r]) => {
      svgEl("circle", {
        cx: x, cy: y, r: r,
        fill: "url(#" + gradId + ")", stroke: p.stroke, "stroke-width": 1.2
      }, parent);
    });

    // Edge-on dumbbell biconcave profile at (-54, -28)
    svgEl("path", {
      d: "M -68,-34 C -68,-40 -58,-40 -54,-35 C -50,-40 -40,-40 -40,-34 C -40,-27 -46,-23 -54,-26 C -62,-23 -68,-27 -68,-34 Z",
      fill: p.rim, stroke: p.stroke, "stroke-width": 1.2,
      transform: "rotate(-18 -54 -31)"
    }, parent);
  }

  function drawRootHair(parent, stained, uid) {
    const p = stained
      ? { wall: "#0f766e", wallFill: "#ccfbf1", mem: "#14b8a6", vac: "#f0fdfa", nuc: "#1e3a8a", soil: "#d6d3d1" }
      : { wall: "#94a3b8", wallFill: "#f8fafc", mem: "#cbd5e1", vac: "#ffffff", nuc: "#94a3b8", soil: "#e5e7eb" };

    // Repeating root epidermis along left with hairs extending right
    const patId = "ms-pat-rh-" + uid;
    const defs = svgEl("defs", {}, parent);
    const pat = svgEl("pattern", {
      id: patId, width: 320, height: 140, patternUnits: "userSpaceOnUse", x: -120, y: -70
    }, defs);

    // Background epidermal cells + faint soil particles
    svgEl("rect", {
      x: 0, y: 4, width: 64, height: 64, rx: 3,
      fill: p.wallFill, stroke: p.wall, "stroke-width": 1.8, opacity: 0.7
    }, pat);
    svgEl("rect", {
      x: 0, y: 72, width: 64, height: 64, rx: 3,
      fill: p.wallFill, stroke: p.wall, "stroke-width": 1.8, opacity: 0.7
    }, pat);
    // Faint soil grains
    [[140, 24, 5], [210, 48, 7], [260, 18, 4], [185, 118, 6], [275, 102, 5]].forEach(([sx, sy, sr]) => {
      svgEl("circle", { cx: sx, cy: sy, r: sr, fill: p.soil, opacity: 0.55 }, pat);
    });

    svgEl("rect", { x: -2200, y: -2200, width: 4400, height: 4400, fill: "url(#" + patId + ")" }, parent);

    // Two full root hair cells side-by-side horizontally (each ~184 SVG units long -> 2 across 368-unit FOV = 225 um!)
    function oneRootHair(ox, oy, hero) {
      const g = svgEl("g", { transform: "translate(" + ox + "," + oy + ")" }, parent);
      // Outer cell wall: rectangular base (-92..-28, -32..32) + long hair (-28..92, -10..10)
      const outerD = "M -92,-30 L -30,-30 L -30,-11 L 80,-10 C 93,-10 93,10 80,10 L -30,11 L -30,30 L -92,30 Z";
      const innerD = "M -88,-26 L -34,-26 L -34,-7.5 L 78,-6.8 C 87,-6.8 87,6.8 78,6.8 L -34,7.5 L -34,26 L -88,26 Z";
      const vacD = "M -82,-20 L -38,-20 L -38,-4.5 L 72,-4 C 79,-4 79,4 72,4 L -38,4.5 L -38,20 L -82,20 Z";

      svgEl("path", {
        d: outerD, fill: p.wallFill, stroke: p.wall, "stroke-width": hero ? 3 : 2.2
      }, g);
      svgEl("path", {
        d: innerD, fill: p.wallFill, stroke: p.mem, "stroke-width": 1.1
      }, g);
      svgEl("path", {
        d: vacD, fill: p.vac, stroke: p.mem, "stroke-width": 0.7, "stroke-dasharray": "3 2", opacity: 0.92
      }, g);
      svgEl("ellipse", {
        cx: -56, cy: 12, rx: 8.5, ry: 6,
        fill: p.nuc, opacity: stained ? 0.9 : 0.48
      }, g);
      svgEl("circle", { cx: -54, cy: 11.5, r: 2, fill: stained ? "#172554" : "#64748b" }, g);
    }

    // Secondary root hair cells above/below for realistic tissue context
    oneRootHair(-184, 0, false);
    oneRootHair(0, 0, true);
    oneRootHair(0, -76, false);
    oneRootHair(0, 76, false);
    oneRootHair(-184, -76, false);
    oneRootHair(-184, 76, false);
  }

  function drawNeuron(parent, stained, uid) {
    const p = stained
      ? { soma: "#6d28d9", somaFill: "#ddd6fe", nuc: "#4c1d95", nucFill: "#ede9fe", axon: "#5b21b6", myelin: "#f59e0b", myelinFill: "#fef3c7", bg: "#f5f3ff" }
      : { soma: "#64748b", somaFill: "#f1f5f9", nuc: "#475569", nucFill: "#ffffff", axon: "#64748b", myelin: "#94a3b8", myelinFill: "#f8fafc", bg: "#f8fafc" };

    // Faint neural network background
    const patId = "ms-pat-neu-" + uid;
    const defs = svgEl("defs", {}, parent);
    const pat = svgEl("pattern", {
      id: patId, width: 260, height: 260, patternUnits: "userSpaceOnUse"
    }, defs);
    svgEl("path", {
      d: "M 0,40 Q 130,10 260,65 M 0,190 Q 120,230 260,175 M 60,0 Q 95,130 40,260",
      fill: "none", stroke: p.soma, "stroke-width": 1.1, opacity: 0.16
    }, pat);
    svgEl("rect", { x: -2200, y: -2200, width: 4400, height: 4400, fill: "url(#" + patId + ")" }, parent);

    const g = svgEl("g", {}, parent);

    // Branching dendrites radiating from soma (-66, 0)
    const dendritePaths = [
      "M -88,-16 L -112,-42 L -134,-54 M -112,-42 L -108,-66",
      "M -92,-2 L -126,-10 L -148,-24 M -126,-10 L -146,8",
      "M -86,18 L -116,44 L -140,48 M -116,44 L -110,70",
      "M -64,-28 L -74,-58 L -90,-74 M -74,-58 L -54,-76",
      "M -60,28 L -66,58 L -84,74 M -66,58 L -46,72",
    ];
    dendritePaths.forEach(d => {
      svgEl("path", {
        d: d, fill: "none", stroke: p.soma, "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round"
      }, g);
    });

    // Long axon shaft from soma to terminals
    svgEl("path", {
      d: "M -36,0 L 104,0",
      fill: "none", stroke: p.axon, "stroke-width": 4.2, "stroke-linecap": "round"
    }, g);

    // Segmented Myelin Sheath (with Nodes of Ranvier gaps)
    [-22, 10, 42, 74].forEach(mx => {
      svgEl("rect", {
        x: mx, y: -11, width: 26, height: 22, rx: 9,
        fill: p.myelinFill, stroke: p.myelin, "stroke-width": 2
      }, g);
      svgEl("line", {
        x1: mx + 4, y1: 0, x2: mx + 22, y2: 0,
        stroke: p.axon, "stroke-width": 1.4, "stroke-dasharray": "3 2", opacity: 0.65
      }, g);
    });

    // Axon terminals at far right
    const termPaths = [
      "M 104,0 L 128,-22 L 146,-30 M 128,-22 L 144,-12",
      "M 104,0 L 134,2 L 152,0",
      "M 104,0 L 128,24 L 146,32 M 128,24 L 144,14",
    ];
    termPaths.forEach(d => {
      svgEl("path", {
        d: d, fill: "none", stroke: p.soma, "stroke-width": 2.6, "stroke-linecap": "round"
      }, g);
    });
    [[146, -30], [144, -12], [152, 0], [146, 32], [144, 14]].forEach(([tx, ty]) => {
      svgEl("circle", { cx: tx, cy: ty, r: 3.4, fill: p.soma }, g);
    });

    // Star-shaped Cell Body (Soma)
    svgEl("path", {
      d: "M -94,-10 Q -82,-22 -64,-30 Q -48,-18 -34,0 Q -48,18 -64,30 Q -82,22 -94,10 Q -88,0 -94,-10 Z",
      fill: p.somaFill, stroke: p.soma, "stroke-width": 2.6
    }, g);

    // Large nucleus + dark nucleolus
    svgEl("circle", { cx: -66, cy: -1, r: 12, fill: p.nucFill, stroke: p.nuc, "stroke-width": 2 }, g);
    svgEl("circle", { cx: -65, cy: -1, r: 4.5, fill: p.nuc }, g);
  }

  const SPECIMEN_DRAWERS = {
    "onion": drawOnion,
    "cheek": drawCheek,
    "palisade": drawPalisade,
    "rbc": drawRBC,
    "roothair": drawRootHair,
    "neuron": drawNeuron,
  };

  /* =====================================================================
     Reusable Interactive Eyepiece Viewport Component
     ===================================================================== */

  function createEyepiece(uid, opts) {
    const wrap = htmlEl("div", "ms-eyepiece-wrap");
    const svg = svgEl("svg", {
      class: "ms-eyepiece-svg",
      viewBox: "0 0 400 400",
      role: "img",
      "aria-label": "Microscope circular field of view"
    }, wrap);

    const clipId = "ms-fov-clip-" + uid;
    const vigId = "ms-fov-vig-" + uid;
    const defs = svgEl("defs", {}, svg);

    const clip = svgEl("clipPath", { id: clipId }, defs);
    svgEl("circle", { cx: 200, cy: 200, r: 184 }, clip);

    const vig = svgEl("radialGradient", { id: vigId, cx: "50%", cy: "50%", r: "50%" }, defs);
    svgEl("stop", { offset: "78%", "stop-color": "#000000", "stop-opacity": "0" }, vig);
    svgEl("stop", { offset: "95%", "stop-color": "#000000", "stop-opacity": "0.18" }, vig);
    svgEl("stop", { offset: "100%", "stop-color": "#000000", "stop-opacity": "0.52" }, vig);

    // Clipped optical field
    const fieldGroup = svgEl("g", { "clip-path": "url(#" + clipId + ")" }, svg);
    const bgCircle = svgEl("circle", { cx: 200, cy: 200, r: 186, fill: "#f7fafc" }, fieldGroup);

    // Filter wrapper (diaphragm brightness/contrast + optical focus blur)
    const opticsLayer = svgEl("g", {}, fieldGroup);
    const stageTransform = svgEl("g", { transform: "translate(200,200)" }, opticsLayer);
    const specimenLayer = svgEl("g", {}, stageTransform);

    // Subtle pointer / vignette overlay
    svgEl("circle", { cx: 200, cy: 200, r: 184, fill: "url(#" + vigId + ")", "pointer-events": "none" }, fieldGroup);

    // Optional FOV Diameter Ruler (for cell size estimation & measurement)
    const rulerLayer = svgEl("g", { "pointer-events": "none" }, fieldGroup);
    // Horizontal diameter line from x=16 to x=384 (368 units = full FOV)
    svgEl("line", {
      x1: 16, y1: 200, x2: 384, y2: 200,
      stroke: "#0f172a", "stroke-width": 1.3, "stroke-dasharray": "5 3", opacity: 0.72
    }, rulerLayer);
    // Tick marks (10 equal intervals across FOV)
    for (let i = 0; i <= 10; i++) {
      const tx = 16 + (368 * i) / 10;
      const tall = (i === 0 || i === 5 || i === 10) ? 9 : 5;
      svgEl("line", {
        x1: tx, y1: 200 - tall, x2: tx, y2: 200 + tall,
        stroke: "#0f172a", "stroke-width": i === 5 ? 1.8 : 1.1, opacity: 0.78
      }, rulerLayer);
    }
    const rulerLabelBg = svgEl("rect", {
      x: 132, y: 174, width: 136, height: 18, rx: 9,
      fill: "rgba(15, 23, 42, 0.82)"
    }, rulerLayer);
    const rulerLabel = svgEl("text", {
      x: 200, y: 186.5, fill: "#ffffff", "font-size": 10.5, "font-weight": 700,
      "text-anchor": "middle", "font-family": "system-ui, sans-serif"
    }, rulerLayer);

    // Scale bar at bottom of eyepiece
    const scaleLayer = svgEl("g", { "pointer-events": "none" }, fieldGroup);
    svgEl("rect", {
      x: 136, y: 342, width: 128, height: 26, rx: 6,
      fill: "rgba(15, 23, 42, 0.76)"
    }, scaleLayer);
    const scaleBarLine = svgEl("line", {
      x1: 160, y1: 353, x2: 240, y2: 353,
      stroke: "#ffffff", "stroke-width": 2.4, "stroke-linecap": "round"
    }, scaleLayer);
    const scaleBarText = svgEl("text", {
      x: 200, y: 364.5, fill: "#e2e8f0", "font-size": 9.5, "font-weight": 700,
      "text-anchor": "middle", "font-family": "system-ui, sans-serif"
    }, scaleLayer);

    // Clickable organelle pins layer (kept sharp in screen space above vignette)
    const pinLayer = svgEl("g", {}, fieldGroup);

    // Outer eyepiece ring
    svgEl("circle", {
      cx: 200, cy: 200, r: 185, fill: "none",
      stroke: "#0f172a", "stroke-width": 16, "pointer-events": "none"
    }, svg);

    // Pointer-drag stage panning
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let panX = 0;
    let panY = 0;
    let onPanChange = opts && opts.onPanChange ? opts.onPanChange : null;

    wrap.addEventListener("pointerdown", e => {
      if (e.target.closest(".ms-pin")) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      wrap.setPointerCapture(e.pointerId);
    });
    wrap.addEventListener("pointermove", e => {
      if (!dragging) return;
      const rect = wrap.getBoundingClientRect();
      const k = 400 / Math.max(rect.width, 1);
      const dx = (e.clientX - startX) * k;
      const dy = (e.clientY - startY) * k;
      startX = e.clientX;
      startY = e.clientY;
      panX = clamp(panX + dx, -180, 180);
      panY = clamp(panY + dy, -180, 180);
      if (onPanChange) onPanChange(panX, panY);
    });
    const endDrag = () => { dragging = false; };
    wrap.addEventListener("pointerup", endDrag);
    wrap.addEventListener("pointercancel", endDrag);

    let lastSpecimenKey = null;
    let lastStained = null;

    return {
      el: wrap,
      setPan(x, y) {
        panX = clamp(x, -180, 180);
        panY = clamp(y, -180, 180);
      },
      getPan() { return { x: panX, y: panY }; },
      render(state) {
        const spec = SPECIMENS[state.specimen];
        const metrics = getOpticalMetrics(state.eyepiece, state.objective);
        const diaph = DIAPHRAGM_LEVELS[state.diaphragm] || DIAPHRAGM_LEVELS[3];
        const focus = computeBlur(spec, state.objective, state.coarse, state.fine);

        // Redraw specimen vector only when specimen or stain changes
        if (lastSpecimenKey !== state.specimen || lastStained !== state.stain) {
          specimenLayer.innerHTML = "";
          const drawer = SPECIMEN_DRAWERS[state.specimen];
          if (drawer) drawer(specimenLayer, !!state.stain, uid + "-" + state.specimen + (state.stain ? "-s" : "-u"));
          lastSpecimenKey = state.specimen;
          lastStained = state.stain;
        }

        // Background illumination & CSS filter (blur + diaphragm brightness/contrast)
        bgCircle.setAttribute("fill", diaph.bg);
        const blurVal = state.forceSharp ? 0 : focus.blur;
        opticsLayer.style.filter = "blur(" + blurVal.toFixed(2) + "px) " + diaph.filter;

        // Stage transform (pan + magnification scaling)
        const s = metrics.scale;
        stageTransform.setAttribute(
          "transform",
          "translate(" + (200 + panX).toFixed(1) + "," + (200 + panY).toFixed(1) + ") scale(" + s.toFixed(4) + ")"
        );

        // Scale bar (368 SVG units = fovUm)
        scaleLayer.style.display = state.showScale ? "" : "none";
        if (state.showScale) {
          const om = OBJECTIVE_META[state.objective] || OBJECTIVE_META[10];
          const barUm = om.barUm;
          const barPx = clamp((barUm / metrics.fovUm) * 368, 36, 112);
          scaleBarLine.setAttribute("x1", (200 - barPx / 2).toFixed(1));
          scaleBarLine.setAttribute("x2", (200 + barPx / 2).toFixed(1));
          scaleBarText.textContent = barUm + " µm  •  FOV " + metrics.fovUm + " µm";
        }

        // FOV Diameter Ruler
        rulerLayer.style.display = state.showRuler ? "" : "none";
        if (state.showRuler) {
          rulerLabel.textContent = "FOV Diameter = " + metrics.fovUm + " µm";
          rulerLabelBg.setAttribute("width", "146");
          rulerLabelBg.setAttribute("x", "127");
        }

        // Organelle pins
        pinLayer.innerHTML = "";
        const canShowPins = state.showPins && (state.forceSharp || blurVal < 3.5) && state.objective >= 10;
        if (canShowPins) {
          spec.organelles.forEach((org, idx) => {
            const px = 200 + panX + org.x * s;
            const py = 200 + panY + org.y * s;
            // Only render pins inside the circular eyepiece
            const dist = Math.hypot(px - 200, py - 200);
            if (dist > 170) return;

            const isActive = state.selectedOrg === org.id;
            const pg = svgEl("g", {
              class: "ms-pin" + (isActive ? " is-active" : ""),
              transform: "translate(" + px.toFixed(1) + "," + py.toFixed(1) + ")",
              tabindex: "0",
              role: "button",
              "aria-label": "Inspect " + org.name
            }, pinLayer);

            if (isActive) {
              svgEl("circle", {
                cx: 0, cy: 0, r: 16, fill: "rgba(245, 158, 11, 0.22)",
                stroke: "#f59e0b", "stroke-width": 1.8
              }, pg);
            }
            svgEl("circle", { class: "ms-pin-bg", cx: 0, cy: 0, r: 10 }, pg);
            svgEl("text", { x: 0, y: 0.5 }, pg).textContent = String(idx + 1);

            const pick = e => {
              e.stopPropagation();
              if (state.onSelectOrg) state.onSelectOrg(org.id);
            };
            pg.addEventListener("click", pick);
            pg.addEventListener("keydown", e => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                pick(e);
              }
            });
          });
        }

        return { metrics: metrics, focus: focus, blurVal: blurVal };
      },
    };
  }

  /* =====================================================================
     Microscope Control Panel Builder (shared by Explorer & Mystery Mode)
     ===================================================================== */

  function createMicroscopeControls(state, onUpdate, opts) {
    opts = opts || {};
    const wrap = htmlEl("div", "ms-ctrl-col");

    // 1. Objective Lens Turret Card
    const turretCard = htmlEl("div", "ms-card");
    turretCard.appendChild(htmlEl("div", "ms-panel-head", "Objective Lens Turret"));
    const turretGrid = htmlEl("div", "ms-turret");
    const objBtns = {};
    [4, 10, 40].forEach(pow => {
      const meta = OBJECTIVE_META[pow];
      const b = htmlEl("button", "ms-obj-btn ms-obj-" + pow);
      b.type = "button";
      b.appendChild(htmlEl("span", "ms-obj-band"));
      b.appendChild(htmlEl("span", "ms-obj-power", pow + "×"));
      b.appendChild(htmlEl("span", "ms-obj-name", meta.name));
      b.addEventListener("click", () => {
        state.objective = pow;
        state.coarseWarn = false;
        onUpdate();
      });
      objBtns[pow] = b;
      turretGrid.appendChild(b);
    });
    turretCard.appendChild(turretGrid);
    wrap.appendChild(turretCard);

    // 2. Focus & Diaphragm Card
    const optCard = htmlEl("div", "ms-card");
    optCard.appendChild(htmlEl("div", "ms-panel-head", "Focus & Illumination"));

    // Coarse focus
    const coarseRow = htmlEl("div", "ms-knob-row");
    const coarseHead = htmlEl("div", "ms-knob-head");
    coarseHead.appendChild(htmlEl("span", "", "Coarse Focus Knob"));
    const coarseVal = htmlEl("span", "ms-knob-val", String(state.coarse));
    coarseHead.appendChild(coarseVal);
    coarseRow.appendChild(coarseHead);

    const coarseLine = htmlEl("div", "ms-slider-line");
    const cMinus = htmlEl("button", "ms-step-btn", "−");
    cMinus.type = "button";
    cMinus.setAttribute("aria-label", "Decrease coarse focus");
    const cSlider = htmlEl("input", "ms-range");
    cSlider.type = "range";
    cSlider.min = "0";
    cSlider.max = "100";
    cSlider.step = "1";
    cSlider.setAttribute("aria-label", "Coarse focus");
    const cPlus = htmlEl("button", "ms-step-btn", "+");
    cPlus.type = "button";
    cPlus.setAttribute("aria-label", "Increase coarse focus");

    const setCoarse = v => {
      state.coarse = clamp(Math.round(v), 0, 100);
      if (state.objective === 40) state.coarseWarn = true;
      onUpdate();
    };
    cSlider.addEventListener("input", () => setCoarse(Number(cSlider.value)));
    cMinus.addEventListener("click", () => setCoarse(state.coarse - 2));
    cPlus.addEventListener("click", () => setCoarse(state.coarse + 2));
    coarseLine.append(cMinus, cSlider, cPlus);
    coarseRow.appendChild(coarseLine);
    optCard.appendChild(coarseRow);

    // Fine focus
    const fineRow = htmlEl("div", "ms-knob-row");
    const fineHead = htmlEl("div", "ms-knob-head");
    fineHead.appendChild(htmlEl("span", "", "Fine Focus Knob"));
    const fineVal = htmlEl("span", "ms-knob-val", String(state.fine));
    fineHead.appendChild(fineVal);
    fineRow.appendChild(fineHead);

    const fineLine = htmlEl("div", "ms-slider-line");
    const fMinus = htmlEl("button", "ms-step-btn", "−");
    fMinus.type = "button";
    fMinus.setAttribute("aria-label", "Decrease fine focus");
    const fSlider = htmlEl("input", "ms-range");
    fSlider.type = "range";
    fSlider.min = "-6";
    fSlider.max = "6";
    fSlider.step = "0.5";
    fSlider.setAttribute("aria-label", "Fine focus");
    const fPlus = htmlEl("button", "ms-step-btn", "+");
    fPlus.type = "button";
    fPlus.setAttribute("aria-label", "Increase fine focus");

    const setFine = v => {
      state.fine = clamp(Math.round(v * 2) / 2, -6, 6);
      state.coarseWarn = false;
      onUpdate();
    };
    fSlider.addEventListener("input", () => setFine(Number(fSlider.value)));
    fMinus.addEventListener("click", () => setFine(state.fine - 0.5));
    fPlus.addEventListener("click", () => setFine(state.fine + 0.5));
    fineLine.append(fMinus, fSlider, fPlus);
    fineRow.appendChild(fineLine);
    optCard.appendChild(fineRow);

    // Sharpness meter
    const meterRow = htmlEl("div", "ms-focus-meter");
    meterRow.appendChild(htmlEl("span", "", "Focus:"));
    const meterTrack = htmlEl("div", "ms-meter-track");
    const meterFill = htmlEl("div", "ms-meter-fill");
    meterTrack.appendChild(meterFill);
    const focusBadge = htmlEl("span", "ms-focus-badge", "");
    meterRow.append(meterTrack, focusBadge);
    optCard.appendChild(meterRow);

    const safetyTip = htmlEl("div", "ms-safety-tip",
      "Lab tip: At 40× high power, use the Fine Focus knob for small adjustments so the objective lens does not crack the slide.");
    safetyTip.style.display = "none";
    optCard.appendChild(safetyTip);

    // Diaphragm light control
    const diaRow = htmlEl("div", "ms-knob-row");
    diaRow.style.marginTop = "0.6rem";
    const diaHead = htmlEl("div", "ms-knob-head");
    diaHead.appendChild(htmlEl("span", "", "Diaphragm (Light Control)"));
    const diaVal = htmlEl("span", "ms-knob-val", "");
    diaHead.appendChild(diaVal);
    diaRow.appendChild(diaHead);

    const diaLine = htmlEl("div", "ms-slider-line");
    const dSlider = htmlEl("input", "ms-range");
    dSlider.type = "range";
    dSlider.min = "1";
    dSlider.max = "5";
    dSlider.step = "1";
    dSlider.setAttribute("aria-label", "Diaphragm light intensity");
    dSlider.addEventListener("input", () => {
      state.diaphragm = clamp(parseInt(dSlider.value, 10), 1, 5);
      onUpdate();
    });
    diaLine.appendChild(dSlider);
    diaRow.appendChild(diaLine);
    optCard.appendChild(diaRow);

    // Toggles: Stain, Organelle Pins, FOV Ruler
    const toggleRow = htmlEl("div", "ms-toggle-row");
    toggleRow.style.marginTop = "0.55rem";

    const stainBtn = htmlEl("button", "ms-toggle-btn", "");
    stainBtn.type = "button";
    stainBtn.addEventListener("click", () => {
      state.stain = !state.stain;
      onUpdate();
    });
    toggleRow.appendChild(stainBtn);

    let pinBtn = null;
    if (!opts.hidePinToggle) {
      pinBtn = htmlEl("button", "ms-toggle-btn", "");
      pinBtn.type = "button";
      pinBtn.addEventListener("click", () => {
        state.showPins = !state.showPins;
        onUpdate();
      });
      toggleRow.appendChild(pinBtn);
    }

    const rulerBtn = htmlEl("button", "ms-toggle-btn", "");
    rulerBtn.type = "button";
    rulerBtn.addEventListener("click", () => {
      state.showRuler = !state.showRuler;
      onUpdate();
    });
    toggleRow.appendChild(rulerBtn);

    optCard.appendChild(toggleRow);
    wrap.appendChild(optCard);

    return {
      el: wrap,
      sync(focusInfo) {
        [4, 10, 40].forEach(pow => {
          objBtns[pow].classList.toggle("is-active", state.objective === pow);
          objBtns[pow].setAttribute("aria-pressed", state.objective === pow ? "true" : "false");
        });
        cSlider.value = String(state.coarse);
        coarseVal.textContent = String(state.coarse);
        fSlider.value = String(state.fine);
        fineVal.textContent = (state.fine > 0 ? "+" : "") + state.fine.toFixed(1);

        dSlider.value = String(state.diaphragm);
        diaVal.textContent = DIAPHRAGM_LEVELS[state.diaphragm].label;

        const sh = focusInfo.sharpness;
        meterFill.style.width = sh + "%";
        if (focusInfo.blur <= 0.9) {
          meterFill.style.background = "#16a34a";
          focusBadge.className = "ms-focus-badge ms-badge-sharp";
          focusBadge.textContent = "Sharp ✓";
        } else if (focusInfo.blur <= 3.0) {
          meterFill.style.background = "#d97706";
          focusBadge.className = "ms-focus-badge ms-badge-near";
          focusBadge.textContent = "Nearly sharp";
        } else {
          meterFill.style.background = "#dc2626";
          focusBadge.className = "ms-focus-badge ms-badge-blur";
          focusBadge.textContent = "Out of focus";
        }

        safetyTip.style.display = state.coarseWarn && state.objective === 40 ? "" : "none";

        const spec = SPECIMENS[state.specimen];
        stainBtn.classList.toggle("is-on", state.stain);
        stainBtn.setAttribute("aria-pressed", state.stain ? "true" : "false");
        stainBtn.textContent = state.stain
          ? (opts.hideStainName ? "💧 Stain: ON" : "💧 Stain: " + spec.stainName)
          : "💧 Stain: OFF";

        if (pinBtn) {
          pinBtn.classList.toggle("is-on", state.showPins);
          pinBtn.setAttribute("aria-pressed", state.showPins ? "true" : "false");
          pinBtn.textContent = state.showPins ? "📍 Organelles: ON" : "📍 Organelles: OFF";
        }

        rulerBtn.classList.toggle("is-on", state.showRuler);
        rulerBtn.setAttribute("aria-pressed", state.showRuler ? "true" : "false");
        rulerBtn.textContent = state.showRuler ? "📏 FOV Ruler: ON" : "📏 FOV Ruler: OFF";
      },
    };
  }

  /* =====================================================================
     Readout Bar Helper
     ===================================================================== */

  function createReadoutBar() {
    const bar = htmlEl("div", "ms-readout-bar");
    const c1 = htmlEl("div", "ms-readout-card");
    c1.appendChild(htmlEl("div", "ms-readout-lbl", "Total Mag"));
    const magVal = htmlEl("div", "ms-readout-val", "100×");
    const magSub = htmlEl("div", "ms-readout-sub", "10× × 10×");
    c1.append(magVal, magSub);

    const c2 = htmlEl("div", "ms-readout-card");
    c2.appendChild(htmlEl("div", "ms-readout-lbl", "Field of View"));
    const fovVal = htmlEl("div", "ms-readout-val", "1800 µm");
    const fovSub = htmlEl("div", "ms-readout-sub", "1.8 mm");
    c2.append(fovVal, fovSub);

    const c3 = htmlEl("div", "ms-readout-card");
    c3.appendChild(htmlEl("div", "ms-readout-lbl", "Specimen"));
    const spVal = htmlEl("div", "ms-readout-val", "");
    const spSub = htmlEl("div", "ms-readout-sub", "");
    c3.append(spVal, spSub);

    bar.append(c1, c2, c3);
    return {
      el: bar,
      update(metrics, spTitle, spSubText) {
        magVal.textContent = metrics.totalMag + "×";
        magSub.textContent = metrics.eyepiece + "× × " + metrics.objective + "×";
        fovVal.textContent = metrics.fovUm + " µm";
        fovSub.textContent = (metrics.fovUm / 1000).toFixed(2).replace(/\.?0+$/, "") + " mm";
        spVal.textContent = spTitle;
        spSub.textContent = spSubText;
      },
    };
  }

  /* =====================================================================
     Organelle Structure -> Function Inspector
     ===================================================================== */

  function createOrganelleInspector(onPick) {
    const card = htmlEl("div", "ms-card");
    card.appendChild(htmlEl("div", "ms-panel-head", "Organelles: Structure → Function"));
    const chips = htmlEl("div", "ms-org-chips");
    const detail = htmlEl("div", "ms-org-detail");
    const summary = htmlEl("div", "ms-spec-summary");
    card.append(chips, detail, summary);

    return {
      el: card,
      render(specKey, selectedOrgId, stained) {
        const spec = SPECIMENS[specKey];
        chips.innerHTML = "";
        let activeOrg = spec.organelles.find(o => o.id === selectedOrgId) || spec.organelles[0];

        spec.organelles.forEach((org, idx) => {
          const ch = htmlEl("button", "ms-org-chip" + (org.id === activeOrg.id ? " is-active" : ""));
          ch.type = "button";
          ch.appendChild(htmlEl("span", "ms-org-num", String(idx + 1)));
          ch.appendChild(htmlEl("span", "", org.name));
          ch.addEventListener("click", () => onPick(org.id));
          chips.appendChild(ch);
        });

        detail.innerHTML = "";
        const trow = htmlEl("div", "ms-org-title-row");
        trow.appendChild(htmlEl("span", "ms-org-name", activeOrg.name));
        trow.appendChild(htmlEl("span", "ms-org-tag" + (activeOrg.tagClass ? " " + activeOrg.tagClass : ""), activeOrg.tag));
        detail.appendChild(trow);

        const sLine = htmlEl("div", "ms-org-sf");
        sLine.appendChild(htmlEl("strong", "", "Structure: "));
        sLine.appendChild(document.createTextNode(activeOrg.structure));
        detail.appendChild(sLine);

        const fLine = htmlEl("div", "ms-org-sf");
        fLine.appendChild(htmlEl("strong", "", "Function: "));
        fLine.appendChild(document.createTextNode(activeOrg.function));
        detail.appendChild(fLine);

        summary.textContent = spec.summary + (stained ? " Stain effect: " + spec.stainNote : " Currently unstained — toggle Stain ON to increase contrast.");
      },
    };
  }

  /* =====================================================================
     MODE 1: Explorer
     ===================================================================== */

  function mountExplorer(root, config, uid) {
    header(root, config);

    const specimens = config.specimens || Object.keys(SPECIMENS);
    const startSpec = SPECIMENS[config.specimen] ? config.specimen : specimens[0];
    const startObj = config.objective || 10;
    const omStart = OBJECTIVE_META[startObj] || OBJECTIVE_META[10];

    const state = {
      specimen: startSpec,
      eyepiece: config.eyepiece || 10,
      objective: startObj,
      stain: config.stain !== false,
      diaphragm: config.diaphragm || 3,
      showPins: config.showLabels !== false,
      showScale: config.showScale !== false,
      showRuler: false,
      coarse: config.startBlurred
        ? clamp(SPECIMENS[startSpec].focusTarget - 24, 8, 92)
        : SPECIMENS[startSpec].focusTarget + omStart.coarseOff,
      fine: config.startBlurred
        ? 3.5
        : SPECIMENS[startSpec].fineTarget + omStart.fineOff,
      selectedOrg: SPECIMENS[startSpec].organelles[0].id,
      coarseWarn: false,
      onSelectOrg: null,
    };

    // Specimen switcher tabs
    const tabs = htmlEl("div", "ms-tabs");
    const tabBtns = {};
    specimens.forEach(sk => {
      const sp = SPECIMENS[sk];
      const tb = htmlEl("button", "ms-tab");
      tb.type = "button";
      const dot = htmlEl("span", "ms-tab-dot");
      dot.style.background = sp.dotColor;
      tb.append(dot, htmlEl("span", "", sp.label));
      tb.addEventListener("click", () => {
        state.specimen = sk;
        const om = OBJECTIVE_META[state.objective] || OBJECTIVE_META[10];
        if (!config.startBlurred) {
          state.coarse = sp.focusTarget + om.coarseOff;
          state.fine = sp.fineTarget + om.fineOff;
        } else {
          state.coarse = clamp(sp.focusTarget - 22, 10, 90);
          state.fine = 3;
        }
        state.selectedOrg = sp.organelles[0].id;
        state.coarseWarn = false;
        eyepiece.setPan(0, 0);
        update();
      });
      tabBtns[sk] = tb;
      tabs.appendChild(tb);
    });
    if (specimens.length > 1) root.appendChild(tabs);

    // Main two-column lab layout
    const grid = htmlEl("div", "ms-lab-grid");
    const stageCol = htmlEl("div", "ms-stage-col");

    const eyepiece = createEyepiece(uid, {
      onPanChange: () => update(),
    });
    const readout = createReadoutBar();

    const panBar = htmlEl("div", "ms-pan-bar");
    panBar.appendChild(htmlEl("span", "", "Drag inside eyepiece to pan stage"));
    const centreBtn = btn("⌖ Centre slide", "ms-btn-sm");
    centreBtn.addEventListener("click", () => {
      eyepiece.setPan(0, 0);
      update();
    });
    panBar.appendChild(centreBtn);

    stageCol.append(eyepiece.el, readout.el, panBar);

    const ctrl = createMicroscopeControls(state, () => update());
    const inspector = createOrganelleInspector(orgId => {
      state.selectedOrg = orgId;
      update();
    });
    ctrl.el.appendChild(inspector.el);

    state.onSelectOrg = orgId => {
      state.selectedOrg = orgId;
      update();
    };

    grid.append(stageCol, ctrl.el);
    root.appendChild(grid);

    // Bottom action bar
    const bar = htmlEl("div", "ms-controls");
    const autoFocusBtn = btn("✨ Auto-focus");
    autoFocusBtn.addEventListener("click", () => {
      const sp = SPECIMENS[state.specimen];
      const om = OBJECTIVE_META[state.objective] || OBJECTIVE_META[10];
      state.coarse = sp.focusTarget + om.coarseOff;
      state.fine = sp.fineTarget + om.fineOff;
      state.coarseWarn = false;
      update();
    });
    const resetBtn = btn("↺ Reset microscope");
    resetBtn.addEventListener("click", () => {
      state.specimen = startSpec;
      state.objective = startObj;
      state.stain = config.stain !== false;
      state.diaphragm = config.diaphragm || 3;
      state.showPins = config.showLabels !== false;
      state.showRuler = false;
      state.coarseWarn = false;
      const om = OBJECTIVE_META[startObj] || OBJECTIVE_META[10];
      state.coarse = config.startBlurred
        ? clamp(SPECIMENS[startSpec].focusTarget - 24, 8, 92)
        : SPECIMENS[startSpec].focusTarget + om.coarseOff;
      state.fine = config.startBlurred
        ? 3.5
        : SPECIMENS[startSpec].fineTarget + om.fineOff;
      state.selectedOrg = SPECIMENS[startSpec].organelles[0].id;
      eyepiece.setPan(0, 0);
      update();
    });
    bar.append(autoFocusBtn, resetBtn);
    addFullscreen(root, bar);
    root.appendChild(bar);

    function update() {
      specimens.forEach(sk => {
        tabBtns[sk].classList.toggle("is-active", sk === state.specimen);
        tabBtns[sk].setAttribute("aria-pressed", sk === state.specimen ? "true" : "false");
      });
      const res = eyepiece.render(state);
      const sp = SPECIMENS[state.specimen];
      readout.update(res.metrics, sp.shortLabel, sp.kingdom);
      ctrl.sync(res.focus);
      inspector.render(state.specimen, state.selectedOrg, state.stain);
    }

    update();
  }

  /* =====================================================================
     MODE 2: Assessment (mystery, magnification, size, mixed)
     ===================================================================== */

  function mountAssess(root, config, uid) {
    header(root, config);

    let items = (config.items || []).slice();
    if (config.shuffle && items.length > 1) items = shuffleCopy(items);
    if (!items.length) return;

    // Per-item state
    const itemStates = items.map((item, idx) => {
      const sp = SPECIMENS[item.specimen || "onion"];
      if (item.kind === "mystery") {
        // Start noticeably out of focus at 4x, unstained, dim
        const offsetDir = idx % 2 === 0 ? -26 : 24;
        return {
          status: null, // "ok" | "err" | null
          solved: false,
          revealed: false,
          specimen: item.specimen,
          eyepiece: 10,
          objective: 4,
          stain: false,
          diaphragm: 2,
          showPins: false,
          showScale: true,
          showRuler: false,
          coarse: clamp(sp.focusTarget + offsetDir, 8, 92),
          fine: idx % 2 === 0 ? 4 : -4,
          coarseWarn: false,
          selectedCategory: null,
          selectedSpecimen: null,
          selectedOrg: sp.organelles[0].id,
        };
      }
      if (item.kind === "magnification") {
        const om = OBJECTIVE_META[item.objective] || OBJECTIVE_META[10];
        return {
          status: null,
          solved: false,
          revealed: false,
          specimen: item.specimen || "onion",
          eyepiece: item.eyepiece || 10,
          objective: item.objective || 10,
          stain: true,
          diaphragm: 3,
          showPins: false,
          showScale: true,
          showRuler: false,
          coarse: sp.focusTarget + om.coarseOff,
          fine: sp.fineTarget + om.fineOff,
          inputVal: "",
        };
      }
      // size
      const om = OBJECTIVE_META[item.objective || 40] || OBJECTIVE_META[40];
      return {
        status: null,
        solved: false,
        revealed: false,
        specimen: item.specimen || "onion",
        eyepiece: item.eyepiece || 10,
        objective: item.objective || 40,
        stain: true,
        diaphragm: 3,
        showPins: false,
        showScale: true,
        showRuler: true,
        coarse: sp.focusTarget + om.coarseOff,
        fine: sp.fineTarget + om.fineOff,
        countVal: "",
        inputVal: "",
      };
    });

    let activeIdx = 0;

    // Stepper pills & score chip
    const pillBar = htmlEl("div", "ms-pills");
    const pillBtns = items.map((item, idx) => {
      const lbl = item.kind === "mystery"
        ? "Slide " + String.fromCharCode(65 + idx)
        : (item.kind === "magnification" ? "Mag " + (idx + 1) : "Size " + (idx + 1));
      const p = htmlEl("button", "ms-pill", lbl);
      p.type = "button";
      p.addEventListener("click", () => {
        activeIdx = idx;
        renderCurrent();
      });
      pillBar.appendChild(p);
      return p;
    });
    const scoreChip = htmlEl("span", "ms-score-chip", "0 / " + items.length + " solved");
    pillBar.appendChild(scoreChip);
    root.appendChild(pillBar);

    // Dynamic body container
    const body = htmlEl("div", "");
    root.appendChild(body);

    const feedback = htmlEl("div", "ms-feedback");
    feedback.style.display = "none";
    root.appendChild(feedback);

    // Action controls bar
    const bar = htmlEl("div", "ms-controls");
    const checkBtn = btn("Check answer", "ms-btn-primary");
    const hintBtn = btn("Hint");
    const showBtn = btn("Show answer");
    const nextBtn = btn("Next →");
    const resetAllBtn = btn("↺ Reset all");

    bar.appendChild(checkBtn);
    if (config.hints) bar.appendChild(hintBtn);
    if (!config.noSolution) bar.appendChild(showBtn);
    if (items.length > 1) bar.appendChild(nextBtn);
    bar.appendChild(resetAllBtn);
    addFullscreen(root, bar);
    root.appendChild(bar);

    // Optional collapsible reference guide (hidden when :no-hints:)
    if (config.hints) {
      const ref = htmlEl("details", "ms-ref");
      ref.appendChild(htmlEl("summary", "", "Reference key: Microscope skills & cell types"));
      const rb = htmlEl("div", "ms-ref-body");
      const ul = htmlEl("ul", "");
      [
        "Total Magnification = Eyepiece lens × Objective lens (e.g. 10× × 40× = 400×).",
        "Estimated Cell Size (µm) = Field of View diameter (µm) ÷ number of cells fitting across the diameter.",
        "Standard 10× eyepiece FOV: 4× objective = 4500 µm, 10× objective = 1800 µm, 40× objective = 450 µm.",
        "Typical Plant cell (onion epidermis): rigid rectangular cell wall, large central vacuole, nucleus.",
        "Typical Animal cell (cheek cell): flexible cell membrane, irregular rounded shape, central nucleus, no cell wall.",
        "Specialised cells: Leaf palisade (packed with chloroplasts), Red blood cell (biconcave, no nucleus), Root hair (long extension, no chloroplasts), Motor neuron (dendrites + long insulated axon).",
      ].forEach(t => ul.appendChild(htmlEl("li", "", t)));
      rb.appendChild(ul);
      ref.appendChild(rb);
      root.appendChild(ref);
    }

    function updatePillsAndScore() {
      let solvedCount = 0;
      itemStates.forEach((st, idx) => {
        if (st.solved) solvedCount++;
        const pb = pillBtns[idx];
        pb.classList.toggle("is-active", idx === activeIdx);
        pb.classList.toggle("is-done", st.status === "ok");
        pb.classList.toggle("is-wrong", st.status === "err");
        const base = items[idx].kind === "mystery"
          ? "Slide " + String.fromCharCode(65 + idx)
          : (items[idx].kind === "magnification" ? "Mag " + (idx + 1) : "Size " + (idx + 1));
        pb.textContent = st.status === "ok" ? base + " ✓" : base;
      });
      scoreChip.textContent = solvedCount + " / " + items.length + " solved";
      if (items.length > 1) {
        nextBtn.disabled = activeIdx >= items.length - 1;
      }
      root.classList.toggle("ms-right", solvedCount === items.length);
      if (solvedCount === items.length) {
        notifyGroup(root, "check", true);
      }
    }

    let currentCheck = null;
    let currentHint = null;
    let currentShow = null;

    checkBtn.addEventListener("click", () => { if (currentCheck) currentCheck(); });
    hintBtn.addEventListener("click", () => { if (currentHint) currentHint(); });
    showBtn.addEventListener("click", () => { if (currentShow) currentShow(); });
    nextBtn.addEventListener("click", () => {
      if (activeIdx < items.length - 1) {
        activeIdx++;
        renderCurrent();
      }
    });
    resetAllBtn.addEventListener("click", () => {
      itemStates.forEach((st, idx) => {
        const item = items[idx];
        const sp = SPECIMENS[item.specimen || "onion"];
        st.status = null;
        st.solved = false;
        st.revealed = false;
        if (item.kind === "mystery") {
          const offsetDir = idx % 2 === 0 ? -26 : 24;
          st.objective = 4;
          st.stain = false;
          st.diaphragm = 2;
          st.showPins = false;
          st.coarse = clamp(sp.focusTarget + offsetDir, 8, 92);
          st.fine = idx % 2 === 0 ? 4 : -4;
          st.selectedCategory = null;
          st.selectedSpecimen = null;
        } else {
          st.inputVal = "";
          if (item.kind === "size") st.countVal = "";
        }
      });
      activeIdx = 0;
      root.classList.remove("ms-right", "ms-wrong", "ms-answered");
      renderCurrent();
    });

    function renderCurrent() {
      body.innerHTML = "";
      setFeedback(feedback, "", "");
      const item = items[activeIdx];
      const st = itemStates[activeIdx];
      const itemUid = uid + "-q" + activeIdx;

      if (item.kind === "mystery") {
        renderMysteryItem(item, st, itemUid);
      } else if (item.kind === "magnification") {
        renderMagItem(item, st, itemUid);
      } else {
        renderSizeItem(item, st, itemUid);
      }
      updatePillsAndScore();
    }

    /* ---- Assessment Task A: Focus & Identify Mystery Slide ---- */
    function renderMysteryItem(item, st, itemUid) {
      const grid = htmlEl("div", "ms-lab-grid");
      const stageCol = htmlEl("div", "ms-stage-col");
      const eyepiece = createEyepiece(itemUid, { onPanChange: () => updateView() });
      const readout = createReadoutBar();

      const panBar = htmlEl("div", "ms-pan-bar");
      panBar.appendChild(htmlEl("span", "", "Drag inside eyepiece to pan slide"));
      const centreBtn = btn("⌖ Centre slide", "ms-btn-sm");
      centreBtn.addEventListener("click", () => {
        eyepiece.setPan(0, 0);
        updateView();
      });
      panBar.appendChild(centreBtn);
      stageCol.append(eyepiece.el, readout.el, panBar);

      const ctrl = createMicroscopeControls(st, () => updateView(), {
        hidePinToggle: !st.solved && !st.revealed,
        hideStainName: !st.solved && !st.revealed,
      });

      // Identification card
      const idCard = htmlEl("div", "ms-card");
      idCard.appendChild(htmlEl("div", "ms-panel-head", "Identify Mystery Slide " + String.fromCharCode(65 + activeIdx)));

      const focusGate = htmlEl("div", "ms-q-prompt", "");
      idCard.appendChild(focusGate);

      // Step 1: Cell type (plant / animal / specialised)
      idCard.appendChild(htmlEl("div", "ms-panel-head", "1. Cell type"));
      const catGrid = htmlEl("div", "ms-choice-grid");
      const catBtns = {};
      [
        ["plant", "Plant cell"],
        ["animal", "Animal cell"],
        ["specialised", "Specialised cell"],
      ].forEach(([ck, clabel]) => {
        const cb = htmlEl("button", "ms-choice-btn", clabel);
        cb.type = "button";
        cb.addEventListener("click", () => {
          st.selectedCategory = ck;
          syncChoices();
        });
        catBtns[ck] = cb;
        catGrid.appendChild(cb);
      });
      idCard.appendChild(catGrid);

      // Step 2: Specific specimen
      idCard.appendChild(htmlEl("div", "ms-panel-head", "2. Specimen identity"));
      const spGrid = htmlEl("div", "ms-choice-grid ms-choice-grid-2");
      const spBtns = {};
      Object.keys(SPECIMENS).forEach(sk => {
        const sb = htmlEl("button", "ms-choice-btn", SPECIMENS[sk].label);
        sb.type = "button";
        sb.addEventListener("click", () => {
          st.selectedSpecimen = sk;
          syncChoices();
        });
        spBtns[sk] = sb;
        spGrid.appendChild(sb);
      });
      idCard.appendChild(spGrid);

      ctrl.el.appendChild(idCard);

      // Organelle inspector revealed once solved
      let inspector = null;
      if (st.solved || st.revealed) {
        inspector = createOrganelleInspector(orgId => {
          st.selectedOrg = orgId;
          updateView();
        });
        st.onSelectOrg = orgId => {
          st.selectedOrg = orgId;
          updateView();
        };
        ctrl.el.appendChild(inspector.el);
      }

      grid.append(stageCol, ctrl.el);
      body.appendChild(grid);

      function syncChoices() {
        Object.keys(catBtns).forEach(ck => {
          const b = catBtns[ck];
          b.classList.toggle("is-selected", st.selectedCategory === ck);
          b.classList.toggle("is-correct", (st.solved || st.revealed) && ck === item.category);
          b.classList.toggle("is-incorrect", st.status === "err" && st.selectedCategory === ck && ck !== item.category);
        });
        Object.keys(spBtns).forEach(sk => {
          const b = spBtns[sk];
          b.classList.toggle("is-selected", st.selectedSpecimen === sk);
          b.classList.toggle("is-correct", (st.solved || st.revealed) && sk === item.specimen);
          b.classList.toggle("is-incorrect", st.status === "err" && st.selectedSpecimen === sk && sk !== item.specimen);
        });
      }

      function updateView() {
        const res = eyepiece.render(st);
        const sp = SPECIMENS[item.specimen];
        readout.update(
          res.metrics,
          st.solved || st.revealed ? sp.shortLabel : "Slide " + String.fromCharCode(65 + activeIdx),
          st.solved || st.revealed ? sp.kingdom : "Mystery slide"
        );
        ctrl.sync(res.focus);

        const isFocused = res.focus.blur <= 1.1 && st.objective >= 10;
        if (isFocused) {
          focusGate.textContent = "✓ Slide is clearly focused at " + res.metrics.totalMag + "×! Now classify the cell below.";
          focusGate.style.color = "#166534";
        } else if (st.objective < 10) {
          focusGate.textContent = "Step 0: Switch up to 10× or 40× objective and bring the slide into sharp focus (try toggling Stain ON!).";
          focusGate.style.color = "#92400e";
        } else {
          focusGate.textContent = "Step 0: Adjust the Coarse and Fine Focus knobs until the image is sharp.";
          focusGate.style.color = "#92400e";
        }

        if (inspector) inspector.render(item.specimen, st.selectedOrg, st.stain);
        syncChoices();
      }

      currentCheck = () => {
        const sp = SPECIMENS[item.specimen];
        const focus = computeBlur(sp, st.objective, st.coarse, st.fine);
        const isFocused = focus.blur <= 1.1 && st.objective >= 10;
        if (!isFocused) {
          setFeedback(feedback, "warn",
            st.objective < 10
              ? "Zoom in to the 10× or 40× objective and focus the slide cleanly before submitting."
              : "The slide is still out of focus. Use the Coarse and Fine Focus knobs until the image is sharp.");
          return;
        }
        if (!st.selectedCategory || !st.selectedSpecimen) {
          setFeedback(feedback, "warn", "Choose both a cell type (plant / animal / specialised) and the specimen identity.");
          return;
        }
        const catOk = st.selectedCategory === item.category;
        const spOk = st.selectedSpecimen === item.specimen;
        if (catOk && spOk) {
          st.status = "ok";
          st.solved = true;
          st.showPins = true;
          setFeedback(feedback, "ok", "Correct! This is " + item.label + " (" + item.kingdom + "). " + item.summary);
          renderCurrent();
          setFeedback(feedback, "ok", "Correct! This is " + item.label + " (" + item.kingdom + "). " + item.summary);
          updatePillsAndScore();
        } else {
          st.status = "err";
          let msg = "Not quite yet. ";
          if (catOk && !spOk) msg += "Your cell type is right, but look more closely at the specific structures to pick the specimen.";
          else if (!catOk && spOk) msg += "You identified the specimen correctly! Check whether it is a typical plant cell, typical animal cell, or a specialised cell.";
          else msg += "Check for a rigid cell wall, green chloroplasts, or specialised shape adaptations (try toggling Stain ON).";
          setFeedback(feedback, "err", msg);
          syncChoices();
          updatePillsAndScore();
        }
      };

      currentHint = () => {
        setFeedback(feedback, "hint", "Hint: " + item.hint);
      };

      currentShow = () => {
        const sp = SPECIMENS[item.specimen];
        const obj = item.idealObjective || 40;
        const om = OBJECTIVE_META[obj] || OBJECTIVE_META[40];
        st.objective = obj;
        st.coarse = sp.focusTarget + om.coarseOff;
        st.fine = sp.fineTarget + om.fineOff;
        st.stain = true;
        st.diaphragm = sp.idealDiaphragm || 3;
        st.selectedCategory = item.category;
        st.selectedSpecimen = item.specimen;
        st.showPins = true;
        st.revealed = true;
        st.solved = true;
        st.status = "ok";
        renderCurrent();
        setFeedback(feedback, "hint", "Answer: " + item.label + " (" + item.kingdom + "). " + item.summary);
        updatePillsAndScore();
      };

      updateView();
    }

    /* ---- Assessment Task B: Total Magnification Calculation ---- */
    function renderMagItem(item, st, itemUid) {
      const grid = htmlEl("div", "ms-lab-grid");
      const stageCol = htmlEl("div", "ms-stage-col");
      const eyepiece = createEyepiece(itemUid);
      const readout = createReadoutBar();
      stageCol.append(eyepiece.el, readout.el);

      const rightCol = htmlEl("div", "ms-ctrl-col");
      const card = htmlEl("div", "ms-card");
      card.appendChild(htmlEl("div", "ms-panel-head", "Magnification Calculation"));
      card.appendChild(htmlEl("div", "ms-q-prompt", item.prompt));

      // Visual equation boxes
      const eq = htmlEl("div", "ms-eq-card");
      const bEye = htmlEl("div", "ms-eq-box" + (item.ask === "eyepiece" ? " is-unknown" : ""));
      bEye.appendChild(htmlEl("div", "ms-eq-box-lbl", "Eyepiece"));
      bEye.appendChild(htmlEl("div", "ms-eq-box-val", item.ask === "eyepiece" ? "?" : item.eyepiece + "×"));

      const bObj = htmlEl("div", "ms-eq-box" + (item.ask === "objective" ? " is-unknown" : ""));
      bObj.appendChild(htmlEl("div", "ms-eq-box-lbl", "Objective"));
      bObj.appendChild(htmlEl("div", "ms-eq-box-val", item.ask === "objective" ? "?" : item.objective + "×"));

      const bTot = htmlEl("div", "ms-eq-box" + (item.ask === "total" ? " is-unknown" : ""));
      bTot.appendChild(htmlEl("div", "ms-eq-box-lbl", "Total Mag"));
      bTot.appendChild(htmlEl("div", "ms-eq-box-val", item.ask === "total" ? "?" : (item.targetTotal || item.eyepiece * item.objective) + "×"));

      eq.append(bEye, htmlEl("span", "ms-eq-op", "×"), bObj, htmlEl("span", "ms-eq-op", "="), bTot);
      card.appendChild(eq);

      // Numeric input
      const iRow = htmlEl("div", "ms-input-row");
      const lblText = item.ask === "total"
        ? "Total magnification:"
        : (item.ask === "objective" ? "Objective lens:" : "Eyepiece lens:");
      iRow.appendChild(htmlEl("label", "ms-input-lbl", lblText));
      const inp = htmlEl("input", "ms-input");
      inp.type = "number";
      inp.step = "any";
      inp.placeholder = "e.g. " + (item.ask === "total" ? "400" : "40");
      inp.value = st.inputVal || "";
      inp.addEventListener("input", () => { st.inputVal = inp.value; });
      inp.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (currentCheck) currentCheck();
        }
      });
      iRow.append(inp, htmlEl("span", "ms-unit", "×"));
      card.appendChild(iRow);

      rightCol.appendChild(card);
      grid.append(stageCol, rightCol);
      body.appendChild(grid);

      const res = eyepiece.render({ ...st, forceSharp: true });
      const sp = SPECIMENS[item.specimen || "onion"];
      readout.update(
        res.metrics,
        sp.shortLabel,
        item.ask === "total" ? "Calculate total mag" : "Find missing lens"
      );
      // Mask the readout value being asked so we don't give away the answer!
      const magValNode = readout.el.querySelector(".ms-readout-val");
      const magSubNode = readout.el.querySelector(".ms-readout-sub");
      if (item.ask === "total") {
        magValNode.textContent = "? ×";
      } else if (item.ask === "objective") {
        magSubNode.textContent = item.eyepiece + "× × ?×";
      } else if (item.ask === "eyepiece") {
        magSubNode.textContent = "?× × " + item.objective + "×";
      }

      currentCheck = () => {
        const v = parseFloat(String(inp.value).replace(/[×xX\s]/g, ""));
        if (isNaN(v)) {
          setFeedback(feedback, "warn", "Enter a number for the magnification.");
          return;
        }
        if (Math.abs(v - item.answer) < 0.01) {
          st.status = "ok";
          st.solved = true;
          setFeedback(feedback, "ok", "Correct! " + item.explanation);
        } else {
          st.status = "err";
          setFeedback(feedback, "err", "Not quite. Remember: Total magnification = Eyepiece × Objective. Try again!");
        }
        updatePillsAndScore();
      };

      currentHint = () => setFeedback(feedback, "hint", "Hint: " + item.hint);
      currentShow = () => {
        inp.value = String(item.answer);
        st.inputVal = String(item.answer);
        st.status = "ok";
        st.solved = true;
        st.revealed = true;
        setFeedback(feedback, "hint", "Answer: " + item.answer + "×. " + item.explanation);
        updatePillsAndScore();
      };
    }

    /* ---- Assessment Task C: Estimate Cell Size from Field of View ---- */
    function renderSizeItem(item, st, itemUid) {
      const grid = htmlEl("div", "ms-lab-grid");
      const stageCol = htmlEl("div", "ms-stage-col");
      const eyepiece = createEyepiece(itemUid, { onPanChange: () => renderEp() });
      const readout = createReadoutBar();

      const panBar = htmlEl("div", "ms-pan-bar");
      const rulerToggle = btn("📏 Toggle FOV Ruler", "ms-btn-sm");
      rulerToggle.addEventListener("click", () => {
        st.showRuler = !st.showRuler;
        renderEp();
      });
      const centreBtn = btn("⌖ Centre slide", "ms-btn-sm");
      centreBtn.addEventListener("click", () => {
        eyepiece.setPan(0, 0);
        renderEp();
      });
      panBar.append(rulerToggle, centreBtn);
      stageCol.append(eyepiece.el, readout.el, panBar);

      const rightCol = htmlEl("div", "ms-ctrl-col");
      const card = htmlEl("div", "ms-card");
      card.appendChild(htmlEl("div", "ms-panel-head", "Estimate Cell Size from Field of View"));
      card.appendChild(htmlEl("div", "ms-q-prompt", item.prompt));

      // Optional working step: cells across FOV
      const cRow = htmlEl("div", "ms-input-row");
      cRow.appendChild(htmlEl("label", "ms-input-lbl", "1. Approx. cells across FOV (optional):"));
      const countInp = htmlEl("input", "ms-input");
      countInp.type = "number";
      countInp.step = "any";
      countInp.placeholder = "e.g. 3";
      countInp.value = st.countVal || "";
      countInp.addEventListener("input", () => { st.countVal = countInp.value; });
      cRow.append(countInp, htmlEl("span", "ms-unit", "cells"));
      card.appendChild(cRow);

      // Main answer: estimated cell size in um
      const iRow = htmlEl("div", "ms-input-row");
      iRow.appendChild(htmlEl("label", "ms-input-lbl", "2. Estimated cell size:"));
      const inp = htmlEl("input", "ms-input");
      inp.type = "number";
      inp.step = "any";
      inp.placeholder = "e.g. 150";
      inp.value = st.inputVal || "";
      inp.addEventListener("input", () => { st.inputVal = inp.value; });
      inp.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (currentCheck) currentCheck();
        }
      });
      iRow.append(inp, htmlEl("span", "ms-unit", "µm"));
      card.appendChild(iRow);

      const formulaTip = htmlEl("div", "ms-spec-summary",
        "Formula: Estimated cell size (µm) = Field of View diameter (" + item.fovUm + " µm) ÷ number of cells across the diameter.");
      card.appendChild(formulaTip);

      rightCol.appendChild(card);
      grid.append(stageCol, rightCol);
      body.appendChild(grid);

      function renderEp() {
        const res = eyepiece.render({ ...st, forceSharp: true });
        const sp = SPECIMENS[item.specimen];
        readout.update(res.metrics, sp.shortLabel, "FOV = " + item.fovUm + " µm");
      }
      renderEp();

      currentCheck = () => {
        const v = parseFloat(String(inp.value).replace(/[µu]m/gi, "").trim());
        if (isNaN(v) || v <= 0) {
          setFeedback(feedback, "warn", "Enter a positive number in micrometres (µm).");
          return;
        }
        if (v >= item.minUm && v <= item.maxUm) {
          st.status = "ok";
          st.solved = true;
          setFeedback(feedback, "ok",
            "Great estimate (" + v + " µm)! " + item.explanation +
            " (Accepted range: " + item.minUm + "–" + item.maxUm + " µm.)");
        } else {
          st.status = "err";
          const dir = v < item.minUm ? "too small" : "too large";
          setFeedback(feedback, "err",
            "Your estimate (" + v + " µm) is " + dir +
            ". Recount how many cells fit along the dashed " + item.fovUm + " µm diameter line, then divide " + item.fovUm + " by your count.");
        }
        updatePillsAndScore();
      };

      currentHint = () => setFeedback(feedback, "hint", "Hint: " + item.hint);
      currentShow = () => {
        countInp.value = String(item.expectedCount);
        inp.value = String(item.expectedUm);
        st.countVal = String(item.expectedCount);
        st.inputVal = String(item.expectedUm);
        st.status = "ok";
        st.solved = true;
        st.revealed = true;
        setFeedback(feedback, "hint", "Estimated size: ~" + item.expectedUm + " µm. " + item.explanation);
        updatePillsAndScore();
      };
    }

    renderCurrent();
  }

  /* =====================================================================
     Bootstrap all .ms-block elements on the page
     ===================================================================== */

  function initAll() {
    const blocks = document.querySelectorAll(".ms-block[data-ms]");
    blocks.forEach(root => {
      if (root.dataset.msInit) return;
      root.dataset.msInit = "1";
      let config;
      try {
        config = decodeConfig(root.dataset.ms);
      } catch (err) {
        return;
      }
      root.innerHTML = "";
      const uid = "ms" + (++instanceSeq);
      if (config.mode === "assess") {
        mountAssess(root, config, uid);
      } else {
        mountExplorer(root, config, uid);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
