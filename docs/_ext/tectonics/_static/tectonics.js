/* tectonics - interactive Year 7-8 plate boundaries & geological activity.
   Modes:
     explorer  Boundary Explorer: divergent, oceanic-continental convergent,
               continental-continental convergent, and transform boundaries
               with a time/speed slider, quantitative plate displacement,
               clickable feature hotspots, animated cross-sections, landforms,
               and earthquake depth patterns.
     diagnose  Predict & Diagnose:
               - task: diagnose — inspect mystery sites (landform, volcano,
                 earthquake depth profile), choose plate motion arrows and
                 boundary type, then reveal the real-world site & diagram.
               - task: predict — given plate setup & motion arrows, predict
                 landforms, earthquake depth pattern, and volcanic activity.
*/
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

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
    const b = htmlEl("button", "tc-btn" + (cls ? " " + cls : ""), text);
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
      detail: { how: how, correct: !!correct, activity: "tectonics" }
    }));
  }

  function addFullscreen(root, bar) {
    if (!document.fullscreenEnabled || !root.requestFullscreen) return;
    const fsBtn = btn("⛶ Full screen", "tc-btn-ghost");
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement === root) {
        document.exitFullscreen().catch(() => {});
      } else if (root.requestFullscreen) {
        root.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === root;
      root.classList.toggle("tc-is-fullscreen", on);
      fsBtn.textContent = on ? "✕ Exit full screen" : "⛶ Full screen";
    });
    bar.appendChild(fsBtn);
  }

  function setFeedback(el, kind, text) {
    if (!el.hasAttribute("role")) {
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
    }
    el.className = "tc-feedback" + (kind ? " tc-fb-" + kind : "");
    el.textContent = text || "";
    el.style.display = text ? "" : "none";
  }

  function header(root, config) {
    if (config.title) root.appendChild(htmlEl("div", "tc-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "tc-text", config.text));
    if (config.goal) root.appendChild(htmlEl("div", "tc-goal", config.goal));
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
     Boundary metadata (keys must match BOUNDARIES in tectonics.py)
     ===================================================================== */

  const BOUNDARIES = {
    "divergent": {
      name: "Divergent",
      shortName: "Divergent",
      icon: "← →",
      motion: "apart",
      rateCmYr: 3.0,
      landformKey: "ridge",
      quakeKey: "shallow",
      volcanoKey: "fissure",
      motionDesc: "Two plates pull apart (~3 cm/yr) as hot mantle rises into the gap.",
      landforms: "Mid-ocean ridge, central rift valley, new basaltic seafloor (or continental rift valley on land).",
      quakes: "Shallow earthquakes (< 70 km) concentrated along the central ridge and rift faults.",
      quakeDepths: { shallow: true, inter: false, deep: false },
      volcanism: "Gentle (effusive) fissure eruptions creating new basaltic oceanic crust.",
      examples: "Mid-Atlantic Ridge, Iceland, East African Rift Valley.",
      predictPrompt: "Two oceanic plates are pulling apart over rising hot mantle.",
      predictHint: "When plates pull apart, magma rises into the gap to form new crust at the surface — no plate sinks deep into the mantle.",
      predictExplanation: "Divergent plates pull apart to build a mid-ocean ridge and rift valley, with effusive basaltic fissure eruptions and shallow earthquakes (< 70 km).",
      stages: [
        [4, "Early rifting: tensional stress cracks the oceanic crust as hot mantle wells up underneath."],
        [12, "Seafloor spreading: basaltic lava erupts along the rift, pushing symmetrical stripes of older crust outwards."],
        [21, "Mature mid-ocean ridge: hundreds of kilometres of new seafloor have formed, with ongoing shallow ridge earthquakes."]
      ]
    },
    "oceanic-continental": {
      name: "Convergent (oceanic–continental)",
      shortName: "Oceanic–Continental",
      icon: "→ ↘ ←",
      motion: "together",
      rateCmYr: 6.0,
      landformKey: "trench-arc",
      quakeKey: "shallow-to-deep",
      volcanoKey: "explosive",
      motionDesc: "Plates converge (~6 cm/yr); the denser oceanic plate subducts beneath the less dense continental plate.",
      landforms: "Deep ocean trench, accretionary sediment wedge, and coastal volcanic arc (mountain chain).",
      quakes: "Shallow near the trench, becoming intermediate (70–300 km) and deep (> 300 km) along the sinking slab (Wadati–Benioff zone).",
      quakeDepths: { shallow: true, inter: true, deep: true },
      volcanism: "Explosive stratovolcanoes fed by magma formed when water from the subducting plate triggers mantle melting.",
      examples: "Andes & Peru–Chile Trench, Cascade Range, Japan Trench.",
      predictPrompt: "A dense oceanic plate is colliding with a buoyant continental plate.",
      predictHint: "The denser oceanic plate bends down and sinks (subducts) deep into the mantle, releasing water that triggers melting.",
      predictExplanation: "Oceanic–continental subduction creates a deep ocean trench and coastal volcanic arc, explosive volcanism, and a sloping Wadati–Benioff zone of shallow-to-deep earthquakes.",
      stages: [
        [4, "Subduction begins: the denser oceanic plate bends downward, carving a deep ocean trench and triggering shallow megathrust quakes."],
        [12, "Partial melting & volcanism: water released from the sinking slab melts the mantle wedge above, feeding a rising volcanic arc."],
        [21, "Deep Wadati–Benioff zone: the slab reaches > 300 km depth with shallow, intermediate, and deep earthquakes under a mature volcanic mountain chain."]
      ]
    },
    "continental-continental": {
      name: "Convergent (continental–continental)",
      shortName: "Continental–Continental",
      icon: "→ ∧ ←",
      motion: "together",
      rateCmYr: 5.0,
      landformKey: "fold-mountains",
      quakeKey: "shallow-intermediate",
      volcanoKey: "none",
      motionDesc: "Two buoyant continental plates collide (~5 cm/yr); neither subducts deeply, so crust crumples and thickens.",
      landforms: "Towering fold mountains, uplifted marine fossils, crumpled rock strata, and a deep crustal root.",
      quakes: "Strong shallow and intermediate earthquakes spread across a wide mountain belt (no deep > 300 km subduction quakes).",
      quakeDepths: { shallow: true, inter: true, deep: false },
      volcanism: "Rare or none — no subducting oceanic slab to trigger a volcanic arc.",
      examples: "Himalayas (Indian & Eurasian plates), European Alps.",
      predictPrompt: "Two buoyant continental plates are colliding head-on.",
      predictHint: "Both plates are thick and buoyant, so neither sinks deep into the mantle — instead, the crust buckles upwards like a crashing car bonnet.",
      predictExplanation: "Continental collision crumples crust into fold mountains with a thick root, producing strong shallow-to-intermediate earthquakes and no volcanic arc.",
      stages: [
        [4, "Ocean basin closing: marine sediments between the approaching continents begin to compress and buckle."],
        [12, "Uplift & folding: rock strata fold sharply upwards into mountain ranges while a deep crustal root thickens below."],
        [21, "High fold mountains: ancient seabed rock sits kilometres above sea level, shaken by broad shallow–intermediate quakes with no volcanic arc."]
      ]
    },
    "transform": {
      name: "Transform",
      shortName: "Transform",
      icon: "⇅",
      motion: "sliding",
      rateCmYr: 4.0,
      landformKey: "offset-fault",
      quakeKey: "shallow",
      volcanoKey: "none",
      motionDesc: "Two plates slide horizontally past each other (~4 cm/yr) along a strike-slip fault; crust is neither created nor destroyed.",
      landforms: "Linear fault valleys, fault scarps, and horizontally offset rivers, ridges, and rock bands.",
      quakes: "Frequent, often destructive shallow earthquakes (< 70 km) when locked fault rock suddenly slips.",
      quakeDepths: { shallow: true, inter: false, deep: false },
      volcanism: "No volcanic arc and no deep ocean trench.",
      examples: "San Andreas Fault (USA), Alpine Fault (New Zealand).",
      predictPrompt: "Two plates are grinding horizontally past each other in opposite directions.",
      predictHint: "Crust is neither created nor destroyed here — look for sideways (horizontal) landscape offset and shallow friction earthquakes.",
      predictExplanation: "Transform boundaries offset rivers and rock layers sideways along a linear fault, producing frequent shallow earthquakes (< 70 km) without volcanoes or trenches.",
      stages: [
        [4, "Fault stress builds: friction locks the jagged plate edges until sudden slip triggers shallow earthquakes."],
        [12, "Visible horizontal offset: rivers and rock bands crossing the fault are shifted tens to hundreds of kilometres sideways."],
        [21, "Major displacement: matching rocks sit far apart on opposite sides of the linear fault valley, with no volcanoes or trenches."]
      ]
    }
  };

  const MOTIONS = [
    { key: "apart", label: "Moving apart" },
    { key: "together", label: "Moving together" },
    { key: "sliding", label: "Sliding past" }
  ];

  const PREDICT_LANDFORMS = [
    { key: "ridge", label: "Mid-ocean ridge & rift valley" },
    { key: "trench-arc", label: "Deep ocean trench & volcanic arc" },
    { key: "fold-mountains", label: "Fold mountains & thickened crust" },
    { key: "offset-fault", label: "Linear fault valley & offset rivers" }
  ];

  const PREDICT_QUAKES = [
    { key: "shallow", label: "Shallow only (< 70 km)" },
    { key: "shallow-intermediate", label: "Shallow & intermediate (broad belt)" },
    { key: "shallow-to-deep", label: "Shallow → intermediate → deep" }
  ];

  const PREDICT_VOLCANOES = [
    { key: "fissure", label: "Gentle basaltic fissures" },
    { key: "explosive", label: "Explosive volcanic arc" },
    { key: "none", label: "Rare or none" }
  ];

  /* =====================================================================
     Shared SVG helpers: arrow, quake dot, depth ruler, scale bar, hotspots
     ===================================================================== */

  function drawPlateArrow(parent, x1, y1, x2, y2, color) {
    const col = color || "#fef08a";
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const head = 11;
    const bx = x2 - ux * head, by = y2 - uy * head;
    const px = -uy * 6.5, py = ux * 6.5;

    const g = svgEl("g", {}, parent);
    svgEl("line", {
      x1, y1, x2: bx, y2: by,
      stroke: "#0f172a", "stroke-width": 7, "stroke-linecap": "round"
    }, g);
    svgEl("polygon", {
      points: `${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}`,
      fill: "#0f172a", stroke: "#0f172a", "stroke-width": 2, "stroke-linejoin": "round"
    }, g);
    svgEl("line", {
      x1, y1, x2: bx, y2: by,
      stroke: col, "stroke-width": 4, "stroke-linecap": "round"
    }, g);
    svgEl("polygon", {
      points: `${x2},${y2} ${bx + px * 0.72},${by + py * 0.72} ${bx - px * 0.72},${by - py * 0.72}`,
      fill: col
    }, g);
  }

  function quakeColor(depthBand) {
    if (depthBand === "deep") return { fill: "#dc2626", stroke: "#fef2f2" };
    if (depthBand === "inter") return { fill: "#f97316", stroke: "#fff7ed" };
    return { fill: "#eab308", stroke: "#fefce8" };
  }

  function drawQuake(parent, x, y, depthBand, age) {
    const col = quakeColor(depthBand);
    if (age >= 0 && age < 0.22) {
      const r = 6 + age * 65;
      const op = clamp(1 - age / 0.22, 0, 1) * 0.75;
      svgEl("circle", {
        cx: x, cy: y, r: r.toFixed(1),
        fill: "none", stroke: col.fill, "stroke-width": 2, opacity: op.toFixed(2)
      }, parent);
    }
    svgEl("circle", {
      cx: x, cy: y, r: 4.6,
      fill: col.fill, stroke: col.stroke, "stroke-width": 1.4
    }, parent);
  }

  function drawDepthScale(parent, y0, y70, y300, y600) {
    const g = svgEl("g", {}, parent);
    const ticks = [
      [y0, "0 km"],
      [y70, "70 km"],
      [y300, "300 km"],
      [y600, "600 km"]
    ];
    ticks.forEach(([y, txt]) => {
      svgEl("line", {
        x1: 0, y1: y, x2: 10, y2: y,
        stroke: "rgba(255,255,255,0.7)", "stroke-width": 1.2
      }, g);
      const t = svgEl("text", { x: 14, y: y + 3.5, class: "tc-svg-depth" }, g);
      t.textContent = txt;
    });
  }

  function drawScaleBar(parent, x, y, w, label) {
    const g = svgEl("g", {}, parent);
    svgEl("rect", {
      x: x - 6, y: y - 16, width: w + 12, height: 24, rx: 4,
      fill: "rgba(15, 23, 42, 0.55)"
    }, g);
    svgEl("path", {
      d: `M ${x} ${y - 3} L ${x} ${y + 2} L ${x + w} ${y + 2} L ${x + w} ${y - 3}`,
      fill: "none", stroke: "#f8fafc", "stroke-width": 1.8
    }, g);
    const t = svgEl("text", {
      x: x + w / 2, y: y - 4,
      fill: "#f8fafc", "font-size": "10", "font-weight": "700", "text-anchor": "middle"
    }, g);
    t.textContent = label;
  }

  function drawLabel(parent, x, y, text, opts) {
    const o = opts || {};
    const t = svgEl("text", {
      x, y,
      class: o.light ? "tc-svg-label-light" : "tc-svg-label",
      "text-anchor": o.anchor || "middle"
    }, parent);
    t.textContent = text;
    return t;
  }

  function drawHotspots(svg, spots, activeId, onSelect) {
    if (!onSelect || !spots || !spots.length) return;
    spots.forEach((sp, i) => {
      const g = svgEl("g", {
        class: "tc-hotspot" + (activeId === sp.id ? " is-active" : ""),
        transform: `translate(${sp.x.toFixed(1)}, ${sp.y.toFixed(1)})`,
        role: "button",
        tabindex: "0",
        "aria-label": "Inspect feature: " + sp.title
      }, svg);
      svgEl("circle", { r: 10.5, class: "tc-hs-bg" }, g);
      const t = svgEl("text", { y: 4, "text-anchor": "middle" }, g);
      t.textContent = String(i + 1);
      g.addEventListener("click", () => onSelect(sp));
      g.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(sp);
        }
      });
    });
  }

  function addDefs(svg, uid) {
    const defs = svgEl("defs", {}, svg);

    const sky = svgEl("linearGradient", { id: uid + "-sky", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#bae6fd" }, sky);
    svgEl("stop", { offset: "100%", "stop-color": "#f0f9ff" }, sky);

    const sea = svgEl("linearGradient", { id: uid + "-sea", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#38bdf8", "stop-opacity": 0.85 }, sea);
    svgEl("stop", { offset: "100%", "stop-color": "#0369a1", "stop-opacity": 0.95 }, sea);

    const mantle = svgEl("linearGradient", { id: uid + "-mantle", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#ea580c" }, mantle);
    svgEl("stop", { offset: "45%", "stop-color": "#c2410c" }, mantle);
    svgEl("stop", { offset: "100%", "stop-color": "#7c2d12" }, mantle);

    const magma = svgEl("radialGradient", { id: uid + "-magma", cx: "50%", cy: "50%", r: "50%" }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#fde047" }, magma);
    svgEl("stop", { offset: "55%", "stop-color": "#f97316" }, magma);
    svgEl("stop", { offset: "100%", "stop-color": "#dc2626" }, magma);

    const cont = svgEl("linearGradient", { id: uid + "-cont", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    svgEl("stop", { offset: "0%", "stop-color": "#d6b88c" }, cont);
    svgEl("stop", { offset: "100%", "stop-color": "#a88456" }, cont);

    return defs;
  }

  /* =====================================================================
     Cross-Section Renderers (viewBox 0 0 760 400)
     ===================================================================== */

  // 1. DIVERGENT (Mid-Ocean Ridge & Seafloor Spreading)
  function renderDivergent(svg, uid, timeMa, opts) {
    const p = clamp(timeMa / 20, 0, 1);
    const cx = 380;
    const defs = svg.querySelector("defs");

    svgEl("rect", { x: 0, y: 0, width: 760, height: 95, fill: `url(#${uid}-sky)` }, svg);
    svgEl("rect", { x: 0, y: 95, width: 760, height: 95, fill: `url(#${uid}-sea)` }, svg);
    svgEl("rect", { x: 0, y: 190, width: 760, height: 210, fill: `url(#${uid}-mantle)` }, svg);

    // Rising hot asthenosphere plume
    const plumeW = 75 + p * 22;
    svgEl("path", {
      d: `M ${cx - plumeW} 400 Q ${cx - plumeW * 0.5} 260, ${cx - 18} 182 L ${cx + 18} 182 Q ${cx + plumeW * 0.5} 260, ${cx + plumeW} 400 Z`,
      fill: `url(#${uid}-magma)`, opacity: 0.72
    }, svg);

    // Lithospheric mantle
    const ridgeY = 148 - p * 8;
    svgEl("path", {
      d: `M 0 190 L ${cx - 12} ${ridgeY + 26} L ${cx - 12} 225 Q ${cx - 140} 238, 0 250 Z`,
      fill: "#64748b"
    }, svg);
    svgEl("path", {
      d: `M 760 190 L ${cx + 12} ${ridgeY + 26} L ${cx + 12} 225 Q ${cx + 140} 238, 760 250 Z`,
      fill: "#64748b"
    }, svg);

    // Oceanic crust paths + clipPath for curved spreading stripes
    const leftCrustD = `M 0 170 Q ${cx - 160} 166, ${cx - 38} ${ridgeY} L ${cx - 14} ${ridgeY + 12} L ${cx - 14} ${ridgeY + 28} L ${cx - 38} ${ridgeY + 20} Q ${cx - 160} 186, 0 190 Z`;
    const rightCrustD = `M 760 170 Q ${cx + 160} 166, ${cx + 38} ${ridgeY} L ${cx + 14} ${ridgeY + 12} L ${cx + 14} ${ridgeY + 28} L ${cx + 38} ${ridgeY + 20} Q ${cx + 160} 186, 760 190 Z`;

    const clipId = uid + "-div-clip";
    const cp = svgEl("clipPath", { id: clipId }, defs);
    svgEl("path", { d: leftCrustD }, cp);
    svgEl("path", { d: rightCrustD }, cp);

    svgEl("path", { d: leftCrustD, fill: "#334155" }, svg);
    svgEl("path", { d: rightCrustD, fill: "#334155" }, svg);

    // Symmetrical spreading stripes clipped cleanly to the curved oceanic crust
    const stripeGroup = svgEl("g", { "clip-path": `url(#${clipId})` }, svg);
    const shift = timeMa * 15;
    const stripeW = 24;
    for (let i = 0; i < 16; i++) {
      const dist = ((i * stripeW * 2 + shift) % 384 + 384) % 384;
      const col = i % 2 === 0 ? "#475569" : "#1e293b";
      svgEl("rect", {
        x: (cx - dist - stripeW).toFixed(1), y: 125,
        width: stripeW, height: 80,
        fill: col, opacity: 0.85
      }, stripeGroup);
      svgEl("rect", {
        x: (cx + dist).toFixed(1), y: 125,
        width: stripeW, height: 80,
        fill: col, opacity: 0.85
      }, stripeGroup);
    }

    // Crisp crust outlines on top of stripes
    svgEl("path", { d: leftCrustD, fill: "none", stroke: "#1e293b", "stroke-width": 1.3 }, svg);
    svgEl("path", { d: rightCrustD, fill: "none", stroke: "#1e293b", "stroke-width": 1.3 }, svg);

    // Glowing magma fissure at ridge axis
    svgEl("path", {
      d: `M ${cx - 14} ${ridgeY + 28} L ${cx - 12} ${ridgeY + 11} L ${cx} ${ridgeY + 6} L ${cx + 12} ${ridgeY + 11} L ${cx + 14} ${ridgeY + 28} Z`,
      fill: "#f97316"
    }, svg);
    svgEl("ellipse", { cx, cy: ridgeY + 10, rx: 10, ry: 4, fill: "#fde047", opacity: 0.9 }, svg);

    if (opts.showConvection) {
      svgEl("path", {
        d: "M 345 360 C 345 270, 320 265, 220 265 C 120 265, 110 300, 110 345 C 110 375, 220 380, 345 360",
        fill: "none", stroke: "#fed7aa", "stroke-width": 2.4, opacity: 0.7, class: "tc-conv-flow"
      }, svg);
      svgEl("path", {
        d: "M 415 360 C 415 270, 440 265, 540 265 C 640 265, 650 300, 650 345 C 650 375, 540 380, 415 360",
        fill: "none", stroke: "#fed7aa", "stroke-width": 2.4, opacity: 0.7, class: "tc-conv-flow"
      }, svg);
      drawPlateArrow(svg, 270, 130, 175, 130);
      drawPlateArrow(svg, 490, 130, 585, 130);
    }

    if (opts.showQuakes) {
      const quakeSpecs = [
        [cx - 6, ridgeY + 14, 1],
        [cx + 8, ridgeY + 18, 4],
        [cx - 18, ridgeY + 20, 7],
        [cx + 2, ridgeY + 24, 10],
        [cx + 18, ridgeY + 16, 13],
        [cx - 10, ridgeY + 12, 16],
        [cx + 5, ridgeY + 20, 18.5]
      ];
      quakeSpecs.forEach(([qx, qy, t0]) => {
        if (timeMa >= t0) drawQuake(svg, qx, qy, "shallow", (timeMa - t0) / 20);
      });
    }

    drawDepthScale(svg, 165, 215, 295, 380);
    drawScaleBar(svg, 650, 382, 85, "~100 km");

    if (opts.showLabels) {
      drawLabel(svg, cx, ridgeY - 22, "Mid-ocean ridge & rift valley");
      drawLabel(svg, cx, ridgeY - 6, "(new basaltic crust)");
      drawLabel(svg, 145, 160, "Older oceanic crust");
      drawLabel(svg, 615, 160, "Older oceanic crust");
      drawLabel(svg, cx, 320, "Rising hot mantle", { light: true });
    }

    if (opts.showHotspots) {
      drawHotspots(svg, [
        { id: "div-ridge", x: cx, y: ridgeY + 12, title: "Mid-ocean ridge & rift", text: "As the two plates pull apart, magma rises through the rift and cools into fresh basaltic oceanic crust." },
        { id: "div-stripes", x: 185, y: 178, title: "Symmetrical seafloor stripes", text: "Rock age and magnetic stripes match on both sides of the ridge, getting steadily older further from the centre." },
        { id: "div-mantle", x: cx, y: 265, title: "Rising asthenosphere", text: "Hot, buoyant mantle rock rises under reduced pressure and partially melts to feed fissure eruptions." }
      ], opts.activeHotspot, opts.onHotspot);
    }
  }

  // 2. CONVERGENT (Oceanic–Continental Subduction)
  function renderOceanicContinental(svg, uid, timeMa, opts) {
    const p = clamp(timeMa / 20, 0, 1);

    svgEl("rect", { x: 0, y: 0, width: 760, height: 118, fill: `url(#${uid}-sky)` }, svg);
    svgEl("rect", { x: 0, y: 118, width: 410, height: 82, fill: `url(#${uid}-sea)` }, svg);
    svgEl("rect", { x: 0, y: 175, width: 760, height: 225, fill: `url(#${uid}-mantle)` }, svg);

    const slabLen = 0.25 + p * 0.75;
    const sxEnd = 300 + slabLen * 270;
    const syEnd = 175 + slabLen * 210;

    svgEl("path", {
      d: `M 0 164 L 245 164 Q 290 166, 320 192 L ${sxEnd.toFixed(1)} ${syEnd.toFixed(1)} ` +
         `L ${(sxEnd - 30).toFixed(1)} ${(syEnd + 24).toFixed(1)} L 290 218 Q 260 196, 230 196 L 0 196 Z`,
      fill: "#64748b"
    }, svg);

    svgEl("path", {
      d: `M 0 148 L 250 148 Q 296 150, 326 178 L ${(sxEnd + 10).toFixed(1)} ${(syEnd - 12).toFixed(1)} ` +
         `L ${sxEnd.toFixed(1)} ${syEnd.toFixed(1)} L 315 190 Q 288 166, 245 164 L 0 164 Z`,
      fill: "#334155", stroke: "#1e293b", "stroke-width": 1.2
    }, svg);

    svgEl("path", {
      d: "M 350 175 L 760 175 L 760 245 L 445 245 Q 395 215, 350 175 Z",
      fill: "#64748b"
    }, svg);

    const vH = 8 + p * 46;
    const vBaseY = 112;
    const contPath =
      `M 308 166 Q 345 130, 385 112 L 455 112 ` +
      `L 495 ${(vBaseY - vH).toFixed(1)} L 535 112 ` +
      `L 562 112 L 592 ${(vBaseY - vH * 0.78).toFixed(1)} L 624 112 ` +
      `L 760 112 L 760 182 L 420 182 Q 360 182, 308 166 Z`;
    svgEl("path", { d: contPath, fill: `url(#${uid}-cont)`, stroke: "#785a32", "stroke-width": 1.4 }, svg);

    svgEl("path", {
      d: "M 294 166 Q 318 148, 355 136 L 348 168 Z",
      fill: "#a8a29e", stroke: "#78716c", "stroke-width": 1
    }, svg);

    if (p > 0.12) {
      const mOp = clamp((p - 0.12) / 0.25, 0, 1);
      svgEl("ellipse", {
        cx: 488, cy: 252, rx: 32, ry: 15,
        fill: `url(#${uid}-magma)`, opacity: (mOp * 0.9).toFixed(2)
      }, svg);
      const conduitTop = vBaseY - vH + 4;
      svgEl("path", {
        d: `M 484 246 Q 492 185, 492 ${conduitTop.toFixed(1)} L 498 ${conduitTop.toFixed(1)} Q 500 185, 504 246 Z`,
        fill: "#ea580c", opacity: (mOp * 0.92).toFixed(2)
      }, svg);
      svgEl("ellipse", {
        cx: 495, cy: 175, rx: 24, ry: 11,
        fill: "#f97316", opacity: (mOp * 0.9).toFixed(2)
      }, svg);

      if (p > 0.4) {
        const m2 = clamp((p - 0.4) / 0.3, 0, 1);
        const c2Top = vBaseY - vH * 0.78 + 4;
        svgEl("path", {
          d: `M 510 248 Q 565 210, 590 ${c2Top.toFixed(1)} L 595 ${c2Top.toFixed(1)} Q 572 214, 520 250 Z`,
          fill: "#ea580c", opacity: (m2 * 0.85).toFixed(2)
        }, svg);
      }

      if (p > 0.3) {
        const puffOp = clamp((p - 0.3) / 0.3, 0, 0.75);
        const py = vBaseY - vH - 8;
        svgEl("ellipse", { cx: 498, cy: py, rx: 14, ry: 7, fill: "#94a3b8", opacity: puffOp.toFixed(2) }, svg);
        svgEl("ellipse", { cx: 516, cy: py - 9, rx: 20, ry: 9, fill: "#cbd5e1", opacity: (puffOp * 0.85).toFixed(2) }, svg);
      }
    }

    if (opts.showConvection) {
      svgEl("path", {
        d: "M 55 340 C 55 265, 190 250, 260 280 C 310 302, 315 365, 185 372 C 90 375, 55 365, 55 340",
        fill: "none", stroke: "#fed7aa", "stroke-width": 2.2, opacity: 0.65, class: "tc-conv-flow"
      }, svg);
      drawPlateArrow(svg, 95, 134, 195, 134);
      drawPlateArrow(svg, 710, 96, 625, 96);
    }

    if (opts.showQuakes) {
      const benioff = [
        [295, 166, "shallow", 0.5],
        [322, 184, "shallow", 2.0],
        [348, 204, "shallow", 3.5],
        [385, 232, "inter", 5.5],
        [418, 256, "inter", 7.5],
        [452, 282, "inter", 10.0],
        [492, 312, "deep", 12.5],
        [528, 340, "deep", 15.0],
        [558, 364, "deep", 17.5]
      ];
      benioff.forEach(([qx, qy, band, t0]) => {
        if (timeMa >= t0 && qx <= sxEnd + 12) {
          drawQuake(svg, qx, qy, band, (timeMa - t0) / 20);
        }
      });
    }

    drawDepthScale(svg, 148, 210, 295, 380);
    drawScaleBar(svg, 650, 382, 85, "~100 km");

    if (opts.showLabels) {
      drawLabel(svg, 125, 108, "Oceanic plate (denser)");
      drawLabel(svg, 675, 78, "Continental plate");
      drawLabel(svg, 298, 132, "Ocean trench");
      drawLabel(svg, 515, Math.max(24, vBaseY - vH - 22), "Volcanic arc");
      if (p > 0.2) drawLabel(svg, 488, 282, "Partial melting", { light: true });
      const slabMidX = (310 + sxEnd) / 2 - 42;
      const slabMidY = (195 + syEnd) / 2 + 28;
      drawLabel(svg, slabMidX, slabMidY, "Subducting slab", { light: true });
    }

    if (opts.showHotspots) {
      const spots = [
        { id: "oc-trench", x: 300, y: 158, title: "Deep ocean trench", text: "The deepest part of the ocean floor (up to ~11 km), formed where the dense oceanic plate bends down into the mantle." },
        { id: "oc-arc", x: 495, y: vBaseY - vH + 14, title: "Volcanic arc", text: "Water squeezed from the sinking oceanic crust lowers the mantle's melting point, creating buoyant magma that feeds explosive volcanoes." },
        { id: "oc-benioff", x: (320 + sxEnd) / 2, y: (190 + syEnd) / 2, title: "Wadati–Benioff earthquake zone", text: "Earthquakes get progressively deeper (shallow → intermediate → deep) along the sloping path of the subducting slab." }
      ];
      drawHotspots(svg, spots, opts.activeHotspot, opts.onHotspot);
    }
  }

  // 3. CONVERGENT (Continental–Continental Collision & Fold Mountains)
  function renderContinentalContinental(svg, uid, timeMa, opts) {
    const p = clamp(timeMa / 20, 0, 1);
    const cx = 380;

    svgEl("rect", { x: 0, y: 0, width: 760, height: 130, fill: `url(#${uid}-sky)` }, svg);
    svgEl("rect", { x: 0, y: 180, width: 760, height: 220, fill: `url(#${uid}-mantle)` }, svg);

    if (p < 0.35) {
      const seaW = (1 - p / 0.35) * 140;
      svgEl("rect", {
        x: (cx - seaW / 2).toFixed(1), y: 120,
        width: seaW.toFixed(1), height: 28,
        fill: `url(#${uid}-sea)`
      }, svg);
    }

    const rootDepth = 235 + p * 62;
    svgEl("path", {
      d: `M 0 185 L 760 185 L 760 245 Q 520 250, ${cx + 75} ${rootDepth.toFixed(1)} ` +
         `Q ${cx} ${(rootDepth + 16).toFixed(1)}, ${cx - 75} ${rootDepth.toFixed(1)} Q 240 250, 0 245 Z`,
      fill: "#64748b"
    }, svg);

    const mH = p * 82;
    const crustRoot = 186 + p * 68;
    const baseY = 122;

    const mtnD =
      `M 0 ${baseY} L 210 ${baseY} ` +
      `L 265 ${(baseY - mH * 0.42).toFixed(1)} ` +
      `L 305 ${(baseY - mH * 0.25).toFixed(1)} ` +
      `L 345 ${(baseY - mH * 0.82).toFixed(1)} ` +
      `L 372 ${(baseY - mH * 0.56).toFixed(1)} ` +
      `L 402 ${(baseY - mH).toFixed(1)} ` +
      `L 438 ${(baseY - mH * 0.48).toFixed(1)} ` +
      `L 470 ${(baseY - mH * 0.72).toFixed(1)} ` +
      `L 525 ${(baseY - mH * 0.28).toFixed(1)} ` +
      `L 565 ${baseY} L 760 ${baseY} ` +
      `L 760 186 L 520 186 Q ${cx} ${crustRoot.toFixed(1)}, 240 186 L 0 186 Z`;
    svgEl("path", { d: mtnD, fill: `url(#${uid}-cont)`, stroke: "#785a32", "stroke-width": 1.4 }, svg);

    if (p > 0.45) {
      const snowOp = clamp((p - 0.45) / 0.25, 0, 0.92);
      [[345, baseY - mH * 0.82], [402, baseY - mH], [470, baseY - mH * 0.72]].forEach(([px, py]) => {
        svgEl("polygon", {
          points: `${px},${py.toFixed(1)} ${(px - 14).toFixed(1)},${(py + 18).toFixed(1)} ${(px + 14).toFixed(1)},${(py + 18).toFixed(1)}`,
          fill: "#f8fafc", opacity: snowOp.toFixed(2)
        }, svg);
      });
    }

    ["#b45309", "#92400e", "#78350f"].forEach((col, idx) => {
      const sy = 142 + idx * 14;
      const amp = p * (24 - idx * 3);
      const d =
        `M 0 ${sy} L 230 ${sy} ` +
        `Q 285 ${(sy - amp * 0.8).toFixed(1)}, 320 ${(sy + amp * 0.4).toFixed(1)} ` +
        `Q 355 ${(sy - amp * 1.3).toFixed(1)}, 385 ${(sy + amp * 0.5).toFixed(1)} ` +
        `Q 420 ${(sy - amp * 1.4).toFixed(1)}, 455 ${(sy + amp * 0.4).toFixed(1)} ` +
        `Q 490 ${(sy - amp * 0.8).toFixed(1)}, 540 ${sy} L 760 ${sy}`;
      svgEl("path", { d, fill: "none", stroke: col, "stroke-width": 3, opacity: 0.7 }, svg);
    });

    if (p > 0.2) {
      const fOp = clamp((p - 0.2) / 0.3, 0, 0.65);
      svgEl("path", { d: "M 320 198 L 365 110", stroke: "#451a03", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: fOp.toFixed(2) }, svg);
      svgEl("path", { d: "M 445 198 L 395 106", stroke: "#451a03", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: fOp.toFixed(2) }, svg);
    }

    if (opts.showConvection) {
      svgEl("path", {
        d: "M 70 350 C 70 280, 175 275, 255 290 C 310 300, 325 355, 230 370 C 125 382, 70 370, 70 350",
        fill: "none", stroke: "#fed7aa", "stroke-width": 2.2, opacity: 0.62, class: "tc-conv-flow"
      }, svg);
      svgEl("path", {
        d: "M 690 350 C 690 280, 585 275, 505 290 C 450 300, 435 355, 530 370 C 635 382, 690 370, 690 350",
        fill: "none", stroke: "#fed7aa", "stroke-width": 2.2, opacity: 0.62, class: "tc-conv-flow"
      }, svg);
      drawPlateArrow(svg, 85, 102, 185, 102);
      drawPlateArrow(svg, 675, 102, 575, 102);
    }

    if (opts.showQuakes) {
      const quakes = [
        [330, 148, "shallow", 1.0],
        [425, 152, "shallow", 2.5],
        [380, 172, "shallow", 4.5],
        [300, 165, "shallow", 6.5],
        [465, 162, "shallow", 8.5],
        [355, 212, "inter", 10.5],
        [415, 224, "inter", 13.0],
        [382, 238, "inter", 15.5],
        [340, 158, "shallow", 18.0]
      ];
      quakes.forEach(([qx, qy, band, t0]) => {
        if (timeMa >= t0) drawQuake(svg, qx, qy, band, (timeMa - t0) / 20);
      });
    }

    drawDepthScale(svg, 122, 195, 295, 380);
    drawScaleBar(svg, 650, 382, 85, "~100 km");

    if (opts.showLabels) {
      drawLabel(svg, 125, 84, "Continental plate");
      drawLabel(svg, 635, 84, "Continental plate");
      drawLabel(svg, 402, Math.max(22, baseY - mH - 12), "Fold mountains (no volcanic arc)");
      drawLabel(svg, cx, crustRoot + 20, "Thickened crustal root", { light: true });
    }

    if (opts.showHotspots) {
      drawHotspots(svg, [
        { id: "cc-peaks", x: 402, y: Math.max(42, baseY - mH + 14), title: "Fold mountains", text: "Ancient seafloor sediments are crumpled and pushed kilometres upward — which is why marine fossils are found near the summit of Mount Everest." },
        { id: "cc-strata", x: 345, y: 150, title: "Folded rock strata", text: "Immense horizontal compression bends once-flat sedimentary layers into tight folds and thrust faults." },
        { id: "cc-root", x: cx, y: crustRoot - 8, title: "Thickened crustal root", text: "Like an iceberg floating in water, tall fold mountains are supported by a deep, buoyant root of continental crust extending downward." }
      ], opts.activeHotspot, opts.onHotspot);
    }
  }

  // 4. TRANSFORM (3D Isometric Cutaway Block showing horizontal offset)
  function renderTransform(svg, uid, timeMa, opts) {
    const p = clamp(timeMa / 20, 0, 1);

    svgEl("rect", { x: 0, y: 0, width: 760, height: 400, fill: `url(#${uid}-sky)` }, svg);

    const shift = p * 54;
    const ox = 380, oy = 175;
    function iso(u, v, z) {
      return [ox + u * 0.78 + v * 0.92, oy + u * 0.36 - v * 0.24 + z];
    }
    function polyPts(pts) {
      return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
    }

    // RIGHT plate
    const rU0 = -150 - shift * 0.55;
    const rU1 = 150 - shift * 0.55;
    const rV0 = 2, rV1 = 205;

    svgEl("polygon", {
      points: polyPts([iso(rU1, rV0, 105), iso(rU1, rV1, 105), iso(rU1, rV1, 165), iso(rU1, rV0, 165)]),
      fill: "#c2410c", stroke: "#9a3412", "stroke-width": 1
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(rU1, rV0, 42), iso(rU1, rV1, 42), iso(rU1, rV1, 105), iso(rU1, rV0, 105)]),
      fill: "#64748b", stroke: "#475569", "stroke-width": 1
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(rU1, rV0, 0), iso(rU1, rV1, 0), iso(rU1, rV1, 42), iso(rU1, rV0, 42)]),
      fill: "#b89262", stroke: "#785a32", "stroke-width": 1.2
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(rU0, rV0, 0), iso(rU0, rV1, 0), iso(rU1, rV1, 0), iso(rU1, rV0, 0)]),
      fill: "#a3c585", stroke: "#5c7a45", "stroke-width": 1.3
    }, svg);

    const rBandU = -shift * 0.55 - 28;
    svgEl("polygon", {
      points: polyPts([
        iso(rBandU - 14, rV0, 0), iso(rBandU - 14, rV1, 0),
        iso(rBandU + 14, rV1, 0), iso(rBandU + 14, rV0, 0)
      ]),
      fill: "#d97706", opacity: 0.55
    }, svg);
    const rRivU = -shift * 0.55 + 24;
    svgEl("polyline", {
      points: polyPts([
        iso(rRivU, rV0, 0), iso(rRivU + 6, 70, 0), iso(rRivU - 5, 135, 0), iso(rRivU + 4, rV1, 0)
      ]),
      fill: "none", stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round"
    }, svg);

    // LEFT plate
    const lU0 = -150 + shift * 0.55;
    const lU1 = 150 + shift * 0.55;
    const lV0 = -205, lV1 = -2;

    svgEl("polygon", {
      points: polyPts([iso(lU0, lV1, 0), iso(lU1, lV1, 0), iso(lU1, lV1, 165), iso(lU0, lV1, 165)]),
      fill: "#94a3b8", opacity: 0.25
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(lU1, lV0, 105), iso(lU1, lV1, 105), iso(lU1, lV1, 165), iso(lU1, lV0, 165)]),
      fill: "#ea580c", stroke: "#9a3412", "stroke-width": 1
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(lU1, lV0, 42), iso(lU1, lV1, 42), iso(lU1, lV1, 105), iso(lU1, lV0, 105)]),
      fill: "#64748b", stroke: "#475569", "stroke-width": 1
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(lU1, lV0, 0), iso(lU1, lV1, 0), iso(lU1, lV1, 42), iso(lU1, lV0, 42)]),
      fill: "#c8a373", stroke: "#785a32", "stroke-width": 1.2
    }, svg);
    svgEl("polygon", {
      points: polyPts([iso(lU0, lV0, 0), iso(lU0, lV1, 0), iso(lU1, lV1, 0), iso(lU1, lV0, 0)]),
      fill: "#86b86b", stroke: "#4d7438", "stroke-width": 1.3
    }, svg);

    const lBandU = shift * 0.55 - 28;
    svgEl("polygon", {
      points: polyPts([
        iso(lBandU - 14, lV0, 0), iso(lBandU - 14, lV1, 0),
        iso(lBandU + 14, lV1, 0), iso(lBandU + 14, lV0, 0)
      ]),
      fill: "#d97706", opacity: 0.55
    }, svg);
    const lRivU = shift * 0.55 + 24;
    svgEl("polyline", {
      points: polyPts([
        iso(lRivU - 4, lV0, 0), iso(lRivU + 5, -135, 0), iso(lRivU - 6, -65, 0), iso(lRivU, lV1, 0)
      ]),
      fill: "none", stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round"
    }, svg);

    const fStart = iso(-175, 0, 0);
    const fEnd = iso(175, 0, 0);
    svgEl("line", {
      x1: fStart[0], y1: fStart[1], x2: fEnd[0], y2: fEnd[1],
      stroke: "#7f1d1d", "stroke-width": 3, "stroke-dasharray": "7 4"
    }, svg);

    if (opts.showConvection) {
      const la1 = iso(-45, -105, 0), la2 = iso(55, -105, 0);
      const ra1 = iso(55, 105, 0), ra2 = iso(-45, 105, 0);
      drawPlateArrow(svg, la1[0], la1[1], la2[0], la2[1]);
      drawPlateArrow(svg, ra1[0], ra1[1], ra2[0], ra2[1]);
    }

    if (opts.showQuakes) {
      const fQuakes = [
        [-95, 10, 1.0], [-30, 16, 3.5], [45, 12, 6.0],
        [-60, 22, 9.0], [15, 24, 12.0], [85, 14, 15.0], [-5, 18, 17.5]
      ];
      fQuakes.forEach(([qu, qz, t0]) => {
        if (timeMa >= t0) {
          const [qx, qy] = iso(qu, 0, qz);
          drawQuake(svg, qx, qy, "shallow", (timeMa - t0) / 20);
        }
      });
    }

    drawScaleBar(svg, 24, 378, 85, "~100 km");

    if (opts.showLabels) {
      drawLabel(svg, 215, 58, "Transform fault (3D block view)");
      const rivPt = iso(lRivU, -110, 0);
      drawLabel(svg, rivPt[0] - 20, rivPt[1] - 12, "Offset river");
      const bandPt = iso(rBandU, 115, 0);
      drawLabel(svg, bandPt[0] + 15, bandPt[1] - 10, "Offset rock band");
      drawLabel(svg, 595, 345, "Shallow earthquakes only (< 70 km)");
      drawLabel(svg, 595, 364, "No volcanoes or ocean trench");
    }

    if (opts.showHotspots) {
      const fp = iso(20, 0, 0);
      const rp = iso(lRivU, -95, 0);
      const bp = iso(rBandU, 95, 0);
      drawHotspots(svg, [
        { id: "tr-fault", x: fp[0], y: fp[1], title: "Locked transform fault", text: "Rough plate edges snag and build elastic strain until the rock suddenly snaps, releasing energy as shallow earthquakes." },
        { id: "tr-river", x: rp[0], y: rp[1], title: "Offset river", text: "Streams and valleys crossing a transform fault develop sharp dog-leg bends as the plates creep past each other." },
        { id: "tr-band", x: bp[0], y: bp[1], title: "Displaced rock bands", text: "Geologists match identical rock layers across faults — New Zealand's Alpine Fault has shifted matching rocks by ~480 km." }
      ], opts.activeHotspot, opts.onHotspot);
    }
  }

  function renderBoundarySvg(svg, uid, boundaryKey, timeMa, opts) {
    svg.textContent = "";
    addDefs(svg, uid);
    if (boundaryKey === "divergent") renderDivergent(svg, uid, timeMa, opts);
    else if (boundaryKey === "oceanic-continental") renderOceanicContinental(svg, uid, timeMa, opts);
    else if (boundaryKey === "continental-continental") renderContinentalContinental(svg, uid, timeMa, opts);
    else renderTransform(svg, uid, timeMa, opts);
  }

  /* =====================================================================
     Reference Key helper (shared by Diagnose & Predict when hints enabled)
     ===================================================================== */

  function buildReferenceKey() {
    const wrap = htmlEl("div", "tc-ref-key");
    wrap.style.display = "none";
    wrap.appendChild(htmlEl("div", "tc-panel-head", "Plate boundary reference key"));
    const table = htmlEl("table", "tc-ref-table");
    const thead = htmlEl("thead", "");
    const hr = htmlEl("tr", "");
    ["Boundary", "Motion", "Main landforms", "Earthquakes", "Volcanoes"].forEach(h => {
      hr.appendChild(htmlEl("th", "", h));
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = htmlEl("tbody", "");
    [
      ["Divergent", "Apart (← →)", "Mid-ocean ridge, rift valley", "Shallow (< 70 km)", "Effusive fissures"],
      ["Convergent (oceanic–continental)", "Together (→ ←)", "Ocean trench, volcanic arc", "Shallow → intermediate → deep", "Explosive volcanic arc"],
      ["Convergent (continental–continental)", "Together (→ ←)", "Fold mountains, thick crust", "Shallow & intermediate", "Rare or none"],
      ["Transform", "Sliding past (⇅)", "Fault valley, offset rivers/rocks", "Shallow (< 70 km)", "None"]
    ].forEach(row => {
      const tr = htmlEl("tr", "");
      row.forEach(cell => tr.appendChild(htmlEl("td", "", cell)));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  /* =====================================================================
     MODE 1: Boundary Explorer
     ===================================================================== */

  let uidCounter = 0;

  function mountExplorer(root, config) {
    header(root, config);
    const uid = "tc-" + (++uidCounter);
    const boundaries = config.boundaries && config.boundaries.length
      ? config.boundaries
      : Object.keys(BOUNDARIES);

    let activeBoundary = BOUNDARIES[config.boundary] ? config.boundary : boundaries[0];
    let timeMa = typeof config.time === "number" ? clamp(config.time, 0, 20) : 8.0;
    let speed = typeof config.speed === "number" ? config.speed : 1.0;
    let playing = false;
    let rafId = null;
    let lastTs = null;
    let showLabels = config.showLabels !== false;
    let showQuakes = config.showQuakes !== false;
    let showConvection = config.showConvection !== false;
    let activeHotspot = null;
    const visited = new Set([activeBoundary]);
    let completed = false;

    function checkExplorerComplete() {
      if (completed) return;
      const done = boundaries.length > 1
        ? visited.size >= boundaries.length
        : timeMa >= 10;
      if (done) {
        completed = true;
        notifyGroup(root, "check", true);
      }
    }

    // Boundary switcher tabs
    const tabBtns = {};
    if (boundaries.length > 1) {
      const tabBar = htmlEl("div", "tc-tabs");
      tabBar.setAttribute("role", "tablist");
      boundaries.forEach(key => {
        const b = BOUNDARIES[key];
        const t = htmlEl("button", "tc-tab");
        t.type = "button";
        t.setAttribute("role", "tab");
        t.append(
          htmlEl("span", "tc-tab-dot"),
          htmlEl("span", "tc-tab-icon", b.icon),
          htmlEl("span", "", b.shortName)
        );
        t.addEventListener("click", () => {
          activeBoundary = key;
          activeHotspot = null;
          visited.add(key);
          updateTabs();
          updateInfo();
          updateSpotlight();
          drawScene();
          checkExplorerComplete();
        });
        tabBtns[key] = t;
        tabBar.appendChild(t);
      });
      root.appendChild(tabBar);
    }

    function updateTabs() {
      Object.keys(tabBtns).forEach(k => {
        const t = tabBtns[k];
        const isAct = k === activeBoundary;
        t.classList.toggle("is-active", isAct);
        t.classList.toggle("is-visited", visited.has(k));
        t.setAttribute("aria-selected", isAct ? "true" : "false");
      });
    }

    // Main layout: SVG stage + Info card
    const layout = htmlEl("div", "tc-exp-layout");
    root.appendChild(layout);

    const leftCol = htmlEl("div", "");
    layout.appendChild(leftCol);

    const stageWrap = htmlEl("div", "tc-stage-wrap");
    leftCol.appendChild(stageWrap);
    const svg = svgEl("svg", {
      viewBox: "0 0 760 400",
      class: "tc-svg",
      role: "img",
      "aria-label": "Interactive plate boundary cross-section"
    }, stageWrap);

    const stageCaption = htmlEl("div", "tc-stage-caption", "");
    leftCol.appendChild(stageCaption);

    const spotlightBox = htmlEl("div", "tc-spotlight");
    spotlightBox.style.display = "none";
    const spotlightBody = htmlEl("div", "");
    const spotlightClose = htmlEl("button", "tc-spotlight-close", "×");
    spotlightClose.type = "button";
    spotlightClose.setAttribute("aria-label", "Close feature note");
    spotlightClose.addEventListener("click", () => {
      activeHotspot = null;
      updateSpotlight();
      drawScene();
    });
    spotlightBox.append(spotlightBody, spotlightClose);
    leftCol.appendChild(spotlightBox);

    function updateSpotlight() {
      if (!activeHotspot) {
        spotlightBox.style.display = "none";
        return;
      }
      spotlightBody.textContent = "";
      const strong = htmlEl("strong", "", activeHotspot.title + ": ");
      spotlightBody.append(strong, document.createTextNode(activeHotspot.text));
      spotlightBox.style.display = "";
    }

    // Playback + slider + layer toggles
    const toolbar = htmlEl("div", "tc-toolbar");
    leftCol.appendChild(toolbar);

    const timeRow = htmlEl("div", "tc-time-row");
    const playBtn = btn("▶ Play", "tc-btn-primary");
    const slider = htmlEl("input", "tc-range");
    slider.type = "range";
    slider.min = "0";
    slider.max = "20";
    slider.step = "0.1";
    slider.value = String(timeMa);
    slider.setAttribute("aria-label", "Elapsed time in millions of years");
    const timeReadout = htmlEl("span", "tc-time-readout", "");
    timeRow.append(playBtn, slider, timeReadout);
    toolbar.appendChild(timeRow);

    const optRow = htmlEl("div", "tc-options-row");
    const speedGroup = htmlEl("div", "tc-speed-group");
    speedGroup.appendChild(htmlEl("span", "tc-speed-label", "Speed:"));
    const speedBtns = [];
    [0.5, 1, 2, 4].forEach(sp => {
      const sb = btn(sp + "×", "tc-speed-btn" + (sp === speed ? " is-active" : ""));
      sb.addEventListener("click", () => {
        speed = sp;
        speedBtns.forEach(x => x.btn.classList.toggle("is-active", x.val === speed));
      });
      speedBtns.push({ val: sp, btn: sb });
      speedGroup.appendChild(sb);
    });
    optRow.appendChild(speedGroup);

    function makeToggle(labelText, initial, onChange) {
      const lbl = htmlEl("label", "tc-toggle-chip");
      const cb = htmlEl("input", "");
      cb.type = "checkbox";
      cb.checked = initial;
      cb.addEventListener("change", () => onChange(cb.checked));
      lbl.append(cb, document.createTextNode(labelText));
      return lbl;
    }

    optRow.append(
      makeToggle("Labels", showLabels, v => { showLabels = v; drawScene(); }),
      makeToggle("Earthquakes", showQuakes, v => { showQuakes = v; drawScene(); }),
      makeToggle("Convection & motion", showConvection, v => { showConvection = v; drawScene(); })
    );
    toolbar.appendChild(optRow);

    // Side info panel
    const infoCard = htmlEl("div", "tc-info-card");
    layout.appendChild(infoCard);

    function updateInfo() {
      const b = BOUNDARIES[activeBoundary];
      infoCard.textContent = "";
      infoCard.appendChild(htmlEl("div", "tc-info-title", b.name));

      const rows = [
        ["Plate motion", b.motionDesc],
        ["Landforms", b.landforms],
        ["Earthquake pattern", b.quakes],
        ["Volcanism", b.volcanism],
        ["Real-world examples", b.examples]
      ];
      rows.forEach(([k, val]) => {
        const r = htmlEl("div", "tc-info-row");
        r.append(htmlEl("span", "tc-info-key", k), document.createTextNode(val));
        if (k === "Earthquake pattern") {
          const leg = htmlEl("div", "tc-depth-legend");
          [
            ["shallow", "Shallow (<70 km)", "tc-dot-shallow"],
            ["inter", "Intermediate (70–300 km)", "tc-dot-inter"],
            ["deep", "Deep (>300 km)", "tc-dot-deep"]
          ].forEach(([dk, txt, dotCls]) => {
            const pill = htmlEl("span", "tc-depth-pill" + (b.quakeDepths[dk] ? "" : " is-dim"));
            pill.append(htmlEl("span", "tc-dot " + dotCls), document.createTextNode(txt));
            leg.appendChild(pill);
          });
          r.appendChild(leg);
        }
        infoCard.appendChild(r);
      });
    }

    function stageNarrative(b, t) {
      for (let i = 0; i < b.stages.length; i++) {
        if (t <= b.stages[i][0]) return b.stages[i][1];
      }
      return b.stages[b.stages.length - 1][1];
    }

    function drawScene() {
      const b = BOUNDARIES[activeBoundary];
      renderBoundarySvg(svg, uid, activeBoundary, timeMa, {
        showLabels,
        showQuakes,
        showConvection,
        showHotspots: true,
        activeHotspot: activeHotspot ? activeHotspot.id : null,
        onHotspot: sp => {
          activeHotspot = activeHotspot && activeHotspot.id === sp.id ? null : sp;
          updateSpotlight();
          drawScene();
        }
      });

      slider.value = timeMa.toFixed(1);
      // 1 cm/yr * 1 Ma = 10 km
      const kmMoved = Math.round(timeMa * b.rateCmYr * 10);
      timeReadout.textContent = timeMa.toFixed(1) + " Ma · ~" + kmMoved + " km";
      stageCaption.textContent = stageNarrative(b, timeMa);
      svg.setAttribute(
        "aria-label",
        b.name + " boundary at " + timeMa.toFixed(1) + " million years (~" + kmMoved + " km moved)"
      );
    }

    function stopAnim() {
      playing = false;
      playBtn.textContent = "▶ Play";
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = null;
    }

    function tick(ts) {
      if (!playing) return;
      if (lastTs === null) lastTs = ts;
      const dt = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      timeMa += dt * 2.5 * speed;
      if (timeMa >= 20) {
        timeMa = 20;
        drawScene();
        checkExplorerComplete();
        stopAnim();
        return;
      }
      drawScene();
      checkExplorerComplete();
      rafId = requestAnimationFrame(tick);
    }

    playBtn.addEventListener("click", () => {
      if (playing) {
        stopAnim();
      } else {
        if (timeMa >= 19.8) timeMa = 0;
        playing = true;
        playBtn.textContent = "⏸ Pause";
        lastTs = null;
        rafId = requestAnimationFrame(tick);
      }
    });

    slider.addEventListener("input", () => {
      stopAnim();
      timeMa = parseFloat(slider.value);
      drawScene();
      checkExplorerComplete();
    });

    const ctrlBar = htmlEl("div", "tc-controls");
    const resetBtn = btn("Reset");
    resetBtn.addEventListener("click", () => {
      stopAnim();
      activeHotspot = null;
      timeMa = typeof config.time === "number" ? clamp(config.time, 0, 20) : 8.0;
      updateSpotlight();
      drawScene();
    });
    ctrlBar.appendChild(resetBtn);
    addFullscreen(root, ctrlBar);
    root.appendChild(ctrlBar);

    updateTabs();
    updateInfo();
    drawScene();
  }

  /* =====================================================================
     Shared Diagrams for Diagnose & Predict
     ===================================================================== */

  function buildMotionIconSvg(motionKey) {
    const svg = svgEl("svg", {
      viewBox: "0 0 110 46",
      width: "96",
      height: "40",
      "aria-hidden": "true"
    });
    if (motionKey === "apart") {
      svgEl("rect", { x: 4, y: 12, width: 42, height: 22, rx: 3, fill: "#94a3b8", stroke: "#475569" }, svg);
      svgEl("rect", { x: 64, y: 12, width: 42, height: 22, rx: 3, fill: "#94a3b8", stroke: "#475569" }, svg);
      svgEl("line", { x1: 55, y1: 6, x2: 55, y2: 40, stroke: "#ea580c", "stroke-width": 2, "stroke-dasharray": "3 3" }, svg);
      drawPlateArrow(svg, 40, 23, 12, 23, "#fde047");
      drawPlateArrow(svg, 70, 23, 98, 23, "#fde047");
    } else if (motionKey === "together") {
      svgEl("rect", { x: 4, y: 12, width: 46, height: 22, rx: 3, fill: "#94a3b8", stroke: "#475569" }, svg);
      svgEl("rect", { x: 60, y: 12, width: 46, height: 22, rx: 3, fill: "#94a3b8", stroke: "#475569" }, svg);
      svgEl("line", { x1: 55, y1: 6, x2: 55, y2: 40, stroke: "#475569", "stroke-width": 2, "stroke-dasharray": "3 3" }, svg);
      drawPlateArrow(svg, 12, 23, 44, 23, "#fde047");
      drawPlateArrow(svg, 98, 23, 66, 23, "#fde047");
    } else {
      svgEl("rect", { x: 8, y: 6, width: 43, height: 34, rx: 3, fill: "#94a3b8", stroke: "#475569" }, svg);
      svgEl("rect", { x: 59, y: 6, width: 43, height: 34, rx: 3, fill: "#94a3b8", stroke: "#475569" }, svg);
      svgEl("line", { x1: 55, y1: 4, x2: 55, y2: 42, stroke: "#dc2626", "stroke-width": 2, "stroke-dasharray": "4 3" }, svg);
      drawPlateArrow(svg, 30, 35, 30, 11, "#fde047");
      drawPlateArrow(svg, 80, 11, 80, 35, "#fde047");
    }
    return svg;
  }

  function buildQuakeProfileSvg(pattern) {
    const svg = svgEl("svg", {
      viewBox: "0 0 300 120",
      class: "tc-svg",
      role: "img",
      "aria-label": "Earthquake depth cross-section profile"
    });
    svgEl("rect", { x: 0, y: 0, width: 300, height: 36, fill: "#1e293b" }, svg);
    svgEl("rect", { x: 0, y: 36, width: 300, height: 42, fill: "#172033" }, svg);
    svgEl("rect", { x: 0, y: 78, width: 300, height: 42, fill: "#0f172a" }, svg);

    svgEl("line", { x1: 46, y1: 14, x2: 290, y2: 14, stroke: "#94a3b8", "stroke-width": 1.4 }, svg);
    svgEl("line", { x1: 46, y1: 36, x2: 290, y2: 36, stroke: "#334155", "stroke-dasharray": "3 3" }, svg);
    svgEl("line", { x1: 46, y1: 78, x2: 290, y2: 78, stroke: "#334155", "stroke-dasharray": "3 3" }, svg);

    [[16, "0 km"], [39, "70 km"], [81, "300 km"], [114, "600 km"]].forEach(([y, txt]) => {
      const t = svgEl("text", { x: 42, y, fill: "#cbd5e1", "font-size": "9.5", "text-anchor": "end" }, svg);
      t.textContent = txt;
    });

    svgEl("line", { x1: 155, y1: 8, x2: 155, y2: 116, stroke: "#64748b", "stroke-dasharray": "4 4", opacity: 0.5 }, svg);

    let pts = [];
    if (pattern === "shallow-to-deep") {
      pts = [
        [112, 22, "shallow"], [126, 28, "shallow"], [140, 33, "shallow"],
        [158, 45, "inter"], [174, 56, "inter"], [192, 68, "inter"],
        [214, 84, "deep"], [234, 96, "deep"], [252, 108, "deep"]
      ];
    } else if (pattern === "shallow-intermediate") {
      pts = [
        [98, 24, "shallow"], [124, 28, "shallow"], [152, 22, "shallow"],
        [178, 30, "shallow"], [210, 25, "shallow"],
        [128, 48, "inter"], [158, 56, "inter"], [186, 50, "inter"], [168, 66, "inter"]
      ];
    } else {
      pts = [
        [142, 21, "shallow"], [150, 27, "shallow"], [156, 19, "shallow"],
        [162, 25, "shallow"], [168, 22, "shallow"], [154, 31, "shallow"]
      ];
    }
    pts.forEach(([x, y, band]) => drawQuake(svg, x, y, band, 1));
    return svg;
  }

  function buildPredictPromptSvg(boundaryKey) {
    const svg = svgEl("svg", {
      viewBox: "0 0 360 155",
      class: "tc-svg",
      role: "img",
      "aria-label": "Plate setup diagram showing plate types and motion arrows"
    });
    svgEl("rect", { x: 0, y: 0, width: 360, height: 55, fill: "#e0f2fe" }, svg);
    svgEl("rect", { x: 0, y: 55, width: 360, height: 100, fill: "#c2410c" }, svg);

    if (boundaryKey === "divergent") {
      svgEl("rect", { x: 0, y: 40, width: 360, height: 22, fill: "#38bdf8" }, svg);
      svgEl("rect", { x: 0, y: 62, width: 170, height: 26, fill: "#334155", stroke: "#1e293b" }, svg);
      svgEl("rect", { x: 190, y: 62, width: 170, height: 26, fill: "#334155", stroke: "#1e293b" }, svg);
      drawPlateArrow(svg, 130, 75, 45, 75);
      drawPlateArrow(svg, 230, 75, 315, 75);
      drawLabel(svg, 85, 30, "Oceanic plate");
      drawLabel(svg, 275, 30, "Oceanic plate");
      drawLabel(svg, 180, 128, "Asthenosphere (hot mantle)", { light: true });
    } else if (boundaryKey === "oceanic-continental") {
      svgEl("rect", { x: 0, y: 40, width: 178, height: 22, fill: "#38bdf8" }, svg);
      svgEl("rect", { x: 0, y: 62, width: 176, height: 24, fill: "#334155", stroke: "#1e293b" }, svg);
      svgEl("rect", { x: 184, y: 42, width: 176, height: 54, fill: "#c8a373", stroke: "#785a32" }, svg);
      drawPlateArrow(svg, 40, 74, 135, 74);
      drawPlateArrow(svg, 320, 68, 225, 68);
      drawLabel(svg, 88, 30, "Oceanic plate (denser)");
      drawLabel(svg, 272, 30, "Continental plate (buoyant)");
      drawLabel(svg, 180, 132, "Asthenosphere", { light: true });
    } else if (boundaryKey === "continental-continental") {
      svgEl("rect", { x: 0, y: 42, width: 176, height: 54, fill: "#c8a373", stroke: "#785a32" }, svg);
      svgEl("rect", { x: 184, y: 42, width: 176, height: 54, fill: "#c8a373", stroke: "#785a32" }, svg);
      drawPlateArrow(svg, 40, 68, 135, 68);
      drawPlateArrow(svg, 320, 68, 225, 68);
      drawLabel(svg, 88, 30, "Continental plate");
      drawLabel(svg, 272, 30, "Continental plate");
      drawLabel(svg, 180, 132, "Asthenosphere", { light: true });
    } else {
      // Top-down view for transform
      svgEl("rect", { x: 0, y: 0, width: 360, height: 155, fill: "#f1f5f9" }, svg);
      svgEl("rect", { x: 24, y: 18, width: 150, height: 120, rx: 4, fill: "#86b86b", stroke: "#4d7438", "stroke-width": 1.5 }, svg);
      svgEl("rect", { x: 186, y: 18, width: 150, height: 120, rx: 4, fill: "#a3c585", stroke: "#5c7a45", "stroke-width": 1.5 }, svg);
      svgEl("line", { x1: 180, y1: 10, x2: 180, y2: 146, stroke: "#991b1b", "stroke-width": 3, "stroke-dasharray": "6 4" }, svg);
      drawPlateArrow(svg, 100, 118, 100, 40);
      drawPlateArrow(svg, 260, 40, 260, 118);
      drawLabel(svg, 100, 14, "Plate A (top-down view)");
      drawLabel(svg, 260, 14, "Plate B (top-down view)");
    }
    return svg;
  }

  function buildSolvedPreview(boundaryKey) {
    const uid = "tc-prev-" + (++uidCounter);
    const wrap = htmlEl("div", "tc-reveal-preview");
    wrap.appendChild(htmlEl("div", "tc-reveal-preview-head", "Boundary cross-section (16 Ma)"));
    const svg = svgEl("svg", {
      viewBox: "0 0 760 400",
      class: "tc-svg",
      role: "img",
      "aria-label": BOUNDARIES[boundaryKey].name + " cross-section"
    }, wrap);
    renderBoundarySvg(svg, uid, boundaryKey, 16, {
      showLabels: true,
      showQuakes: true,
      showConvection: true,
      showHotspots: false
    });
    return wrap;
  }

  /* =====================================================================
     MODE 2A: Diagnose (Evidence -> Motion Arrows + Boundary Type)
     ===================================================================== */

  function mountDiagnose(root, config) {
    header(root, config);
    let cases = config.cases || [];
    if (!cases.length) {
      root.appendChild(htmlEl("div", "tc-text", "No cases configured."));
      return;
    }
    if (config.shuffle && cases.length > 1) {
      cases = shuffleCopy(cases);
    }

    const LETTERS = "ABCDEFGH";
    const state = cases.map(() => ({
      motion: null,
      boundary: null,
      solved: false,
      shownAnswer: false,
      checked: false
    }));
    let idx = 0;
    let groupNotified = false;

    const caseBar = htmlEl("div", "tc-case-bar");
    const casePills = [];
    const progressEl = htmlEl("span", "tc-case-progress", "");

    if (cases.length > 1) {
      cases.forEach((c, i) => {
        const pill = htmlEl("button", "tc-case-pill", "Site " + (LETTERS[i] || (i + 1)));
        pill.type = "button";
        pill.addEventListener("click", () => {
          idx = i;
          renderCase();
        });
        casePills.push(pill);
        caseBar.appendChild(pill);
      });
      caseBar.appendChild(progressEl);
      root.appendChild(caseBar);
    }

    const layout = htmlEl("div", "tc-diag-layout");
    root.appendChild(layout);

    const evidenceCard = htmlEl("div", "tc-evidence-card");
    const answerCard = htmlEl("div", "tc-answer-card");
    layout.append(evidenceCard, answerCard);

    const ctrlBar = htmlEl("div", "tc-controls");
    const checkBtn = btn("Check", "tc-btn-primary");
    const hintBtn = config.hints ? btn("Hint") : null;
    const keyBtn = config.hints ? btn("Reference key") : null;
    const solBtn = !config.noSolution ? btn("Show answer") : null;
    const resetBtn = btn("Reset");
    const nextBtn = cases.length > 1 ? btn("Next site →") : null;

    ctrlBar.appendChild(checkBtn);
    if (hintBtn) ctrlBar.appendChild(hintBtn);
    if (keyBtn) ctrlBar.appendChild(keyBtn);
    if (solBtn) ctrlBar.appendChild(solBtn);
    ctrlBar.appendChild(resetBtn);
    if (nextBtn) ctrlBar.appendChild(nextBtn);
    addFullscreen(root, ctrlBar);
    root.appendChild(ctrlBar);

    const feedbackEl = htmlEl("div", "tc-feedback");
    feedbackEl.style.display = "none";
    root.appendChild(feedbackEl);

    const refKeyEl = config.hints ? buildReferenceKey() : null;
    if (refKeyEl) {
      root.appendChild(refKeyEl);
      keyBtn.addEventListener("click", () => {
        const open = refKeyEl.style.display === "none";
        refKeyEl.style.display = open ? "" : "none";
        keyBtn.textContent = open ? "Hide key" : "Reference key";
      });
    }

    function siteCode(i) {
      return "Site " + (LETTERS[i] || (i + 1));
    }

    function updateProgress() {
      const solvedCount = state.filter(s => s.solved).length;
      progressEl.textContent = solvedCount + " / " + cases.length + " diagnosed";
      casePills.forEach((pill, i) => {
        pill.classList.toggle("is-active", i === idx);
        pill.classList.toggle("is-solved", state[i].solved);
        pill.textContent = (state[i].solved ? "✓ " : "") + siteCode(i);
      });

      root.classList.remove("tc-right", "tc-wrong", "tc-answered");
      if (solvedCount === cases.length) {
        const anyShown = state.some(s => s.shownAnswer);
        root.classList.add(anyShown ? "tc-answered" : "tc-right");
        if (!groupNotified) {
          groupNotified = true;
          notifyGroup(root, anyShown ? "answer" : "check", !anyShown);
        }
      }
    }

    function renderCase() {
      const c = cases[idx];
      const st = state[idx];

      evidenceCard.textContent = "";
      evidenceCard.appendChild(htmlEl("div", "tc-panel-head", "Geological evidence"));

      const titleRow = htmlEl("div", "tc-evidence-title");
      const showRealName = config.showLocation || st.solved;
      titleRow.appendChild(document.createTextNode(
        cases.length > 1
          ? (showRealName ? siteCode(idx) + ": " + c.label : "Mystery " + siteCode(idx))
          : (showRealName ? c.label : "Mystery Field Site")
      ));
      if (st.solved && !config.showLocation) {
        titleRow.appendChild(htmlEl("span", "tc-reveal-badge", "Location revealed"));
      }
      evidenceCard.appendChild(titleRow);

      const lfBox = htmlEl("div", "tc-clue-box");
      lfBox.append(htmlEl("span", "tc-clue-label", "Landforms & observations"), document.createTextNode(c.landform));
      evidenceCard.appendChild(lfBox);

      const vBox = htmlEl("div", "tc-clue-box");
      vBox.append(htmlEl("span", "tc-clue-label", "Volcanic activity"), document.createTextNode(c.volcanoText));
      evidenceCard.appendChild(vBox);

      const qBox = htmlEl("div", "tc-clue-box");
      qBox.append(htmlEl("span", "tc-clue-label", "Earthquake depth pattern"), document.createTextNode(c.quakeText));
      const miniWrap = htmlEl("div", "tc-quake-mini-wrap");
      miniWrap.appendChild(buildQuakeProfileSvg(c.quakePattern));
      qBox.appendChild(miniWrap);
      evidenceCard.appendChild(qBox);

      if (st.solved) {
        evidenceCard.appendChild(buildSolvedPreview(c.boundary));
      }

      // Answer panel
      answerCard.textContent = "";
      answerCard.appendChild(htmlEl("div", "tc-panel-head", "Your diagnosis"));

      const step1 = htmlEl("div", "tc-step-block");
      step1.appendChild(htmlEl("div", "tc-step-title", "1. Select the plate motion arrows"));
      const arrowGrid = htmlEl("div", "tc-arrow-grid");
      MOTIONS.forEach(m => {
        const card = htmlEl("button", "tc-arrow-card");
        card.type = "button";
        card.append(buildMotionIconSvg(m.key), htmlEl("span", "tc-arrow-label", m.label));
        if (st.motion === m.key) {
          card.classList.add("is-selected");
          if (st.checked) card.classList.add(m.key === c.motion ? "is-correct" : "is-wrong");
        }
        card.addEventListener("click", () => {
          st.motion = m.key;
          st.checked = false;
          setFeedback(feedbackEl, "", "");
          renderCase();
        });
        arrowGrid.appendChild(card);
      });
      step1.appendChild(arrowGrid);
      answerCard.appendChild(step1);

      const step2 = htmlEl("div", "tc-step-block");
      step2.appendChild(htmlEl("div", "tc-step-title", "2. Select the plate boundary type"));
      const choiceGrid = htmlEl("div", "tc-choice-grid");
      Object.keys(BOUNDARIES).forEach(bKey => {
        const cb = htmlEl("button", "tc-choice-btn", BOUNDARIES[bKey].name);
        cb.type = "button";
        if (st.boundary === bKey) {
          cb.classList.add("is-selected");
          if (st.checked) cb.classList.add(bKey === c.boundary ? "is-correct" : "is-wrong");
        }
        cb.addEventListener("click", () => {
          st.boundary = bKey;
          st.checked = false;
          setFeedback(feedbackEl, "", "");
          renderCase();
        });
        choiceGrid.appendChild(cb);
      });
      step2.appendChild(choiceGrid);
      answerCard.appendChild(step2);

      if (nextBtn) nextBtn.disabled = idx >= cases.length - 1;

      if (st.solved) {
        setFeedback(
          feedbackEl,
          st.shownAnswer ? "hint" : "ok",
          (st.shownAnswer ? "Answer (" + c.label + "): " : "Correct — this is " + c.label + "! ") + c.explanation
        );
      } else if (!st.checked) {
        setFeedback(feedbackEl, "", "");
      }

      updateProgress();
    }

    checkBtn.addEventListener("click", () => {
      const c = cases[idx];
      const st = state[idx];
      if (!st.motion || !st.boundary) {
        setFeedback(feedbackEl, "err", "Select both the plate motion arrows and the boundary type before checking.");
        return;
      }
      st.checked = true;
      const motionOk = st.motion === c.motion;
      const boundaryOk = st.boundary === c.boundary;

      if (motionOk && boundaryOk) {
        st.solved = true;
        renderCase();
      } else if (motionOk && !boundaryOk) {
        renderCase();
        setFeedback(feedbackEl, "err", "Your plate motion arrows are right, but check the boundary type. Look closely at the volcanic activity and earthquake depth pattern.");
      } else if (!motionOk && boundaryOk) {
        renderCase();
        setFeedback(feedbackEl, "err", "Your boundary type is right, but check the plate motion arrows for that boundary.");
      } else {
        renderCase();
        setFeedback(feedbackEl, "err", "Not quite. Compare the landforms, earthquake depths, and volcanism to decide how the plates are moving.");
      }
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        setFeedback(feedbackEl, "hint", "Hint: " + cases[idx].hint);
      });
    }

    if (solBtn) {
      solBtn.addEventListener("click", () => {
        const c = cases[idx];
        const st = state[idx];
        st.motion = c.motion;
        st.boundary = c.boundary;
        st.checked = true;
        st.solved = true;
        st.shownAnswer = true;
        renderCase();
      });
    }

    resetBtn.addEventListener("click", () => {
      const st = state[idx];
      st.motion = null;
      st.boundary = null;
      st.checked = false;
      st.solved = false;
      st.shownAnswer = false;
      setFeedback(feedbackEl, "", "");
      renderCase();
    });

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (idx < cases.length - 1) {
          idx++;
          renderCase();
        }
      });
    }

    renderCase();
  }

  /* =====================================================================
     MODE 2B: Predict (Boundary & Motion -> Landform, Quakes, Volcanoes)
     ===================================================================== */

  function mountPredict(root, config) {
    header(root, config);
    let items = (config.boundaries && config.boundaries.length ? config.boundaries : Object.keys(BOUNDARIES)).slice();
    if (config.shuffle && items.length > 1) {
      items = shuffleCopy(items);
    }

    const state = items.map(() => ({
      landform: null,
      quake: null,
      volcano: null,
      solved: false,
      shownAnswer: false,
      checked: false
    }));
    let idx = 0;
    let groupNotified = false;

    const caseBar = htmlEl("div", "tc-case-bar");
    const casePills = [];
    const progressEl = htmlEl("span", "tc-case-progress", "");

    if (items.length > 1) {
      items.forEach((bKey, i) => {
        const pill = htmlEl("button", "tc-case-pill", "Boundary " + (i + 1));
        pill.type = "button";
        pill.addEventListener("click", () => {
          idx = i;
          renderItem();
        });
        casePills.push(pill);
        caseBar.appendChild(pill);
      });
      caseBar.appendChild(progressEl);
      root.appendChild(caseBar);
    }

    const layout = htmlEl("div", "tc-diag-layout");
    root.appendChild(layout);

    const promptCard = htmlEl("div", "tc-evidence-card");
    const answerCard = htmlEl("div", "tc-answer-card");
    layout.append(promptCard, answerCard);

    const ctrlBar = htmlEl("div", "tc-controls");
    const checkBtn = btn("Check", "tc-btn-primary");
    const hintBtn = config.hints ? btn("Hint") : null;
    const keyBtn = config.hints ? btn("Reference key") : null;
    const solBtn = !config.noSolution ? btn("Show answer") : null;
    const resetBtn = btn("Reset");
    const nextBtn = items.length > 1 ? btn("Next boundary →") : null;

    ctrlBar.appendChild(checkBtn);
    if (hintBtn) ctrlBar.appendChild(hintBtn);
    if (keyBtn) ctrlBar.appendChild(keyBtn);
    if (solBtn) ctrlBar.appendChild(solBtn);
    ctrlBar.appendChild(resetBtn);
    if (nextBtn) ctrlBar.appendChild(nextBtn);
    addFullscreen(root, ctrlBar);
    root.appendChild(ctrlBar);

    const feedbackEl = htmlEl("div", "tc-feedback");
    feedbackEl.style.display = "none";
    root.appendChild(feedbackEl);

    const refKeyEl = config.hints ? buildReferenceKey() : null;
    if (refKeyEl) {
      root.appendChild(refKeyEl);
      keyBtn.addEventListener("click", () => {
        const open = refKeyEl.style.display === "none";
        refKeyEl.style.display = open ? "" : "none";
        keyBtn.textContent = open ? "Hide key" : "Reference key";
      });
    }

    function updateProgress() {
      const solvedCount = state.filter(s => s.solved).length;
      progressEl.textContent = solvedCount + " / " + items.length + " predicted";
      casePills.forEach((pill, i) => {
        pill.classList.toggle("is-active", i === idx);
        pill.classList.toggle("is-solved", state[i].solved);
        pill.textContent = (state[i].solved ? "✓ " : "") + "Boundary " + (i + 1);
      });

      root.classList.remove("tc-right", "tc-wrong", "tc-answered");
      if (solvedCount === items.length) {
        const anyShown = state.some(s => s.shownAnswer);
        root.classList.add(anyShown ? "tc-answered" : "tc-right");
        if (!groupNotified) {
          groupNotified = true;
          notifyGroup(root, anyShown ? "answer" : "check", !anyShown);
        }
      }
    }

    function renderChoiceGroup(parent, title, options, selectedVal, correctVal, checked, onPick, compact) {
      const block = htmlEl("div", "tc-step-block");
      block.appendChild(htmlEl("div", "tc-step-title", title));
      const grid = htmlEl("div", "tc-choice-grid" + (compact ? " tc-choice-grid-compact" : ""));
      options.forEach(opt => {
        const cb = htmlEl("button", "tc-choice-btn", opt.label);
        cb.type = "button";
        if (selectedVal === opt.key) {
          cb.classList.add("is-selected");
          if (checked) cb.classList.add(opt.key === correctVal ? "is-correct" : "is-wrong");
        }
        cb.addEventListener("click", () => onPick(opt.key));
        grid.appendChild(cb);
      });
      block.appendChild(grid);
      parent.appendChild(block);
    }

    function renderItem() {
      const bKey = items[idx];
      const b = BOUNDARIES[bKey];
      const st = state[idx];

      promptCard.textContent = "";
      promptCard.appendChild(htmlEl("div", "tc-panel-head", "Plate setup"));
      promptCard.appendChild(htmlEl("div", "tc-evidence-title", b.name));

      const diagWrap = htmlEl("div", "tc-predict-diagram");
      diagWrap.appendChild(buildPredictPromptSvg(bKey));
      promptCard.appendChild(diagWrap);

      const descBox = htmlEl("div", "tc-clue-box");
      descBox.append(htmlEl("span", "tc-clue-label", "Scenario"), document.createTextNode(b.predictPrompt));
      promptCard.appendChild(descBox);

      if (st.solved) {
        promptCard.appendChild(buildSolvedPreview(bKey));
      }

      answerCard.textContent = "";
      answerCard.appendChild(htmlEl("div", "tc-panel-head", "Your predictions"));

      renderChoiceGroup(
        answerCard,
        "1. Main landform formed",
        PREDICT_LANDFORMS,
        st.landform,
        b.landformKey,
        st.checked,
        val => { st.landform = val; st.checked = false; setFeedback(feedbackEl, "", ""); renderItem(); },
        false
      );
      renderChoiceGroup(
        answerCard,
        "2. Earthquake depth pattern",
        PREDICT_QUAKES,
        st.quake,
        b.quakeKey,
        st.checked,
        val => { st.quake = val; st.checked = false; setFeedback(feedbackEl, "", ""); renderItem(); },
        false
      );
      renderChoiceGroup(
        answerCard,
        "3. Volcanic activity",
        PREDICT_VOLCANOES,
        st.volcano,
        b.volcanoKey,
        st.checked,
        val => { st.volcano = val; st.checked = false; setFeedback(feedbackEl, "", ""); renderItem(); },
        true
      );

      if (nextBtn) nextBtn.disabled = idx >= items.length - 1;

      if (st.solved) {
        setFeedback(
          feedbackEl,
          st.shownAnswer ? "hint" : "ok",
          (st.shownAnswer ? "Answer: " : "Correct! ") + b.predictExplanation
        );
      } else if (!st.checked) {
        setFeedback(feedbackEl, "", "");
      }

      updateProgress();
    }

    checkBtn.addEventListener("click", () => {
      const b = BOUNDARIES[items[idx]];
      const st = state[idx];
      if (!st.landform || !st.quake || !st.volcano) {
        setFeedback(feedbackEl, "err", "Make all three predictions (landform, earthquakes, and volcanoes) before checking.");
        return;
      }
      st.checked = true;
      const okCount =
        (st.landform === b.landformKey ? 1 : 0) +
        (st.quake === b.quakeKey ? 1 : 0) +
        (st.volcano === b.volcanoKey ? 1 : 0);

      if (okCount === 3) {
        st.solved = true;
        renderItem();
      } else {
        renderItem();
        setFeedback(
          feedbackEl,
          "err",
          okCount + " of 3 predictions are right (shown in green). Adjust the red choice" + (okCount === 2 ? "" : "s") + " and try again."
        );
      }
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        setFeedback(feedbackEl, "hint", "Hint: " + BOUNDARIES[items[idx]].predictHint);
      });
    }

    if (solBtn) {
      solBtn.addEventListener("click", () => {
        const b = BOUNDARIES[items[idx]];
        const st = state[idx];
        st.landform = b.landformKey;
        st.quake = b.quakeKey;
        st.volcano = b.volcanoKey;
        st.checked = true;
        st.solved = true;
        st.shownAnswer = true;
        renderItem();
      });
    }

    resetBtn.addEventListener("click", () => {
      const st = state[idx];
      st.landform = null;
      st.quake = null;
      st.volcano = null;
      st.checked = false;
      st.solved = false;
      st.shownAnswer = false;
      setFeedback(feedbackEl, "", "");
      renderItem();
    });

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (idx < items.length - 1) {
          idx++;
          renderItem();
        }
      });
    }

    renderItem();
  }

  /* =====================================================================
     Bootstrap all .tc-block widgets on the page
     ===================================================================== */

  function init() {
    document.querySelectorAll(".tc-block[data-tc]").forEach(root => {
      if (root.dataset.tcReady) return;
      root.dataset.tcReady = "1";
      try {
        const config = decodeConfig(root.dataset.tc);
        root.textContent = "";
        root.classList.add("tc-mode-" + config.mode);
        if (config.mode === "diagnose" && config.task === "predict") {
          mountPredict(root, config);
        } else if (config.mode === "diagnose") {
          mountDiagnose(root, config);
        } else {
          mountExplorer(root, config);
        }
      } catch (err) {
        root.textContent = "Error loading tectonics widget: " + err.message;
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
