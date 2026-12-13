/* ==========================================================================
   thermal.js - Animated Particle Model, Heating/Cooling Curves & Heat Transfer
   Reuses window.AtomCore for atom/molecule geometry and styling.
   ========================================================================== */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  let NEXT_UID = 1;

  function el(tag, attrs, parent) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        if (k === "text") node.textContent = attrs[k];
        else if (k === "class") node.className = attrs[k];
        else node.setAttribute(k, attrs[k]);
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k in attrs) node.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Colour ramp from cool blue (0) -> teal/amber (0.5) -> hot red (1)
  function heatColor(t) {
    const u = clamp(t, 0, 1);
    let r, g, b;
    if (u < 0.5) {
      const k = u * 2;
      r = Math.round(lerp(59, 245, k));
      g = Math.round(lerp(130, 158, k));
      b = Math.round(lerp(246, 11, k));
    } else {
      const k = (u - 0.5) * 2;
      r = Math.round(lerp(245, 220, k));
      g = Math.round(lerp(158, 38, k));
      b = Math.round(lerp(11, 38, k));
    }
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function formatTemp(t) {
    const rounded = Math.abs(t) >= 200 ? Math.round(t) : Math.round(t);
    const sign = rounded < 0 ? "\u2212" : "";
    return sign + Math.abs(rounded) + " \u00B0C";
  }

  function formatFormula(raw) {
    // Convert digits to Unicode subscripts for clean display (H2O -> H₂O)
    const subs = "₀₁₂₃₄₅₆₇₈₉";
    return String(raw || "").replace(/[0-9]/g, function (d) {
      return subs[Number(d)];
    });
  }

  function decodeConfig(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const text = new TextDecoder("utf-8").decode(bytes);
    return JSON.parse(text);
  }

  // ---------- AtomCore kit with thermal extras ----------

  function makeThermalKit() {
    const AC = window.AtomCore;
    if (!AC) return null;
    const extraElements = {
      Custom: { name: "particle", r: 0.92, fill: "#8b5cf6", particle: true },
      Wood:   { name: "wood",     r: 0.95, fill: "#b45309", particle: true },
      Glass:  { name: "glass",    r: 0.92, fill: "#64748b", particle: true },
      Plastic:{ name: "plastic",  r: 0.92, fill: "#0d9488", particle: true },
    };
    const extraSpecies = {
      // Compact ethanol molecule (C-C-O-H backbone with H caps)
      C2H5OH: AC.tree([
        ["C"],
        ["C", 0, 0],
        ["O", 1, -32],
        ["H", 2, 18],
        ["H", 0, 180],
        ["H", 0, -90],
        ["H", 1, 90],
      ], 0.68),
      // Paraffin wax hydrocarbon chain segment
      Wax: AC.tree([
        ["C"],
        ["C", 0, 25],
        ["C", 1, -25],
        ["H", 0, 180],
        ["H", 2, 0],
      ], 0.7),
      Custom: AC.mono("Custom", ["solid", "liquid", "gas"]),
    };
    return AC.kit(extraElements, extraSpecies);
  }

  // ==========================================================================
  // Heating / Cooling Curve math
  // ==========================================================================
  // Progress p in [0, 100]:
  //   0..20   Solid (minTemp -> mp)
  //   20..38  Melting/Freezing plateau (constant mp)
  //   38..62  Liquid (mp -> bp)
  //   62..82  Boiling/Condensing plateau (constant bp)
  //   82..100 Gas (bp -> maxTemp)
  const SEG = {
    SOLID_END: 20,
    MELT_END: 38,
    LIQ_END: 62,
    BOIL_END: 82,
  };

  function evaluateCurve(sub, p, direction) {
    const pr = clamp(p, 0, 100);
    let temp, phase, meltFrac, boilFrac, kePct, pePct, isPlateau;

    if (pr <= SEG.SOLID_END) {
      const f = pr / SEG.SOLID_END;
      temp = lerp(sub.minTemp, sub.mp, f);
      phase = "solid";
      meltFrac = 0;
      boilFrac = 0;
      kePct = lerp(8, 28, f);
      pePct = 10;
      isPlateau = false;
    } else if (pr < SEG.MELT_END) {
      const f = (pr - SEG.SOLID_END) / (SEG.MELT_END - SEG.SOLID_END);
      temp = sub.mp;
      phase = "melting";
      meltFrac = f;
      boilFrac = 0;
      kePct = 28;
      pePct = lerp(10, 46, f);
      isPlateau = true;
    } else if (pr <= SEG.LIQ_END) {
      const f = (pr - SEG.MELT_END) / (SEG.LIQ_END - SEG.MELT_END);
      temp = lerp(sub.mp, sub.bp, f);
      phase = "liquid";
      meltFrac = 1;
      boilFrac = 0;
      kePct = lerp(28, 66, f);
      pePct = 46;
      isPlateau = false;
    } else if (pr < SEG.BOIL_END) {
      const f = (pr - SEG.LIQ_END) / (SEG.BOIL_END - SEG.LIQ_END);
      temp = sub.bp;
      phase = "boiling";
      meltFrac = 1;
      boilFrac = f;
      kePct = 66;
      pePct = lerp(46, 95, f);
      isPlateau = true;
    } else {
      const f = (pr - SEG.BOIL_END) / (100 - SEG.BOIL_END);
      temp = lerp(sub.bp, sub.maxTemp, f);
      phase = "gas";
      meltFrac = 1;
      boilFrac = 1;
      kePct = lerp(66, 98, f);
      pePct = 95;
      isPlateau = false;
    }

    const cooling = direction === "cooling";
    let phaseLabel;
    if (phase === "solid") phaseLabel = "Solid";
    else if (phase === "melting") phaseLabel = cooling ? "Freezing (Liquid + Solid)" : "Melting (Solid + Liquid)";
    else if (phase === "liquid") phaseLabel = "Liquid";
    else if (phase === "boiling") phaseLabel = cooling ? "Condensing (Gas + Liquid)" : "Boiling (Liquid + Gas)";
    else phaseLabel = "Gas";

    return {
      progress: pr,
      temp: temp,
      phase: phase,
      phaseLabel: phaseLabel,
      meltFrac: meltFrac,
      boilFrac: boilFrac,
      kePct: kePct,
      pePct: pePct,
      isPlateau: isPlateau,
    };
  }

  function phaseExplanation(sub, st, direction, heat) {
    const cooling = direction === "cooling" || heat < 0;
    const name = sub.name;
    const mpStr = formatTemp(sub.mp);
    const bpStr = formatTemp(sub.bp);

    if (st.phase === "solid") {
      return {
        title: "Solid State — Vibrating in a Fixed Lattice",
        body: cooling
          ? name + " particles are locked in an ordered solid lattice. Removing heat slows their vibrations, lowering kinetic energy and temperature."
          : name + " particles are held tightly in a fixed crystal lattice. Adding heat increases their kinetic energy, so they vibrate faster and the temperature rises toward " + mpStr + ".",
      };
    }
    if (st.phase === "melting") {
      return {
        title: (cooling ? "Freezing" : "Melting") + " Plateau at " + mpStr + " — Constant Temperature!",
        body: cooling
          ? "Temperature stays flat at " + mpStr + " even though heat is leaving! As particles lock back into the solid lattice, potential energy drops while average kinetic energy (temperature) stays constant."
          : "Why is the graph flat at " + mpStr + "? Heat energy is still entering, but it is used to break the attractions holding " + name + " in a rigid lattice (increasing potential energy), NOT to speed particles up — so temperature stays constant until all solid melts.",
      };
    }
    if (st.phase === "liquid") {
      return {
        title: "Liquid State — Close Together, Sliding Past Each Other",
        body: cooling
          ? name + " particles still touch closely but can flow past one another. Removing heat slows them down, lowering kinetic energy and temperature toward " + mpStr + "."
          : "All solid has melted! Now added heat increases the kinetic energy of the flowing " + name + " particles, making them slide and tumble faster as temperature rises toward " + bpStr + ".",
      };
    }
    if (st.phase === "boiling") {
      return {
        title: (cooling ? "Condensing" : "Boiling") + " Plateau at " + bpStr + " — Constant Temperature!",
        body: cooling
          ? "Temperature stays flat at " + bpStr + "! Fast gas particles lose potential energy as attractions pull them back into a liquid; average kinetic energy stays steady until condensation finishes."
          : "Temperature pauses flat at " + bpStr + " even with the burner on! All incoming thermal energy goes into overcoming attractions between liquid particles so they can escape far apart as a gas (potential energy rises, kinetic energy stays steady).",
      };
    }
    return {
      title: "Gas State — Fast, Far Apart & Colliding",
      body: cooling
        ? name + " gas particles zoom across the entire chamber. Removing heat reduces their speed (kinetic energy), dropping temperature toward " + bpStr + "."
        : "Every " + name + " particle has escaped into the gas state. Added heat boosts their kinetic energy, so they zip faster and hit the chamber walls harder as temperature climbs above " + bpStr + ".",
    };
  }

  // ==========================================================================
  // Curve Mode Controller
  // ==========================================================================

  function buildCurveView(container, config, kit, uid) {
    const root = el("div", { class: "th-curve-root" }, container);

    const state = {
      subIndex: Math.max(0, config.substances.findIndex(function (s) { return s.key === config.substance; })),
      direction: config.direction || "heating",
      progress: clamp(Number(config.progress != null ? config.progress : 8), 0, 100),
      heat: clamp(Number(config.heat != null ? config.heat : 1), -3, 3),
      playing: Boolean(config.autoplay),
      showSymbols: Boolean(config.showSymbols),
      showEnergy: config.showEnergy !== false,
      showLabels: config.showLabels !== false,
      showCallout: config.showCallout !== false,
      particles: [],
      bubbles: [],
      phaseTime: 0,
    };

    function currentSub() {
      return config.substances[state.subIndex] || config.substances[0];
    }

    // ---------- Top Toolbar (Substances + Direction + Options) ----------
    const toolbar = el("div", { class: "th-toolbar" }, root);

    const subGroup = el("div", { class: "th-toolbar-group" }, toolbar);
    if (config.substances.length > 1) {
      el("span", { class: "th-label-sm", text: "Substance" }, subGroup);
      const subPills = el("div", { class: "th-pill-row" }, subGroup);
      config.substances.forEach(function (sub, idx) {
        const btn = el("button", {
          type: "button",
          class: "th-pill" + (idx === state.subIndex ? " th-active" : ""),
          text: sub.name + " (" + formatFormula(sub.formula) + ")",
        }, subPills);
        btn.addEventListener("click", function () {
          state.subIndex = idx;
          Array.from(subPills.children).forEach(function (b, i) {
            b.classList.toggle("th-active", i === idx);
          });
          rebuildParticles();
          rebuildGraphStatic();
          syncUI();
        });
      });
    } else {
      el("span", {
        class: "th-label-sm",
        text: currentSub().name + " (" + formatFormula(currentSub().formula) + ")",
      }, subGroup);
    }

    const dirGroup = el("div", { class: "th-toolbar-group" }, toolbar);
    const btnHeatDir = el("button", {
      type: "button",
      class: "th-btn" + (state.direction === "heating" ? " th-btn-active" : ""),
      text: "Heating \u2191",
    }, dirGroup);
    const btnCoolDir = el("button", {
      type: "button",
      class: "th-btn" + (state.direction === "cooling" ? " th-btn-active" : ""),
      text: "Cooling \u2193",
    }, dirGroup);

    function setDirection(dir) {
      state.direction = dir;
      btnHeatDir.classList.toggle("th-btn-active", dir === "heating");
      btnCoolDir.classList.toggle("th-btn-active", dir === "cooling");
      if (dir === "heating" && state.heat <= 0) {
        state.heat = 1;
        heatSlider.value = "1";
      } else if (dir === "cooling" && state.heat >= 0) {
        state.heat = -1;
        heatSlider.value = "-1";
      }
      if (dir === "heating" && state.progress > 95) state.progress = 6;
      if (dir === "cooling" && state.progress < 5) state.progress = 94;
      rebuildGraphStatic();
      syncUI();
    }

    btnHeatDir.addEventListener("click", function () { setDirection("heating"); });
    btnCoolDir.addEventListener("click", function () { setDirection("cooling"); });

    // Checkboxes
    const optGroup = el("div", { class: "th-toolbar-group" }, toolbar);
    const chkSymWrap = el("label", { class: "th-check" }, optGroup);
    const chkSym = el("input", { type: "checkbox" }, chkSymWrap);
    chkSym.checked = state.showSymbols;
    chkSymWrap.appendChild(document.createTextNode("Symbols"));
    chkSym.addEventListener("change", function () {
      state.showSymbols = chkSym.checked;
      rebuildParticles();
    });

    const chkLblWrap = el("label", { class: "th-check" }, optGroup);
    const chkLbl = el("input", { type: "checkbox" }, chkLblWrap);
    chkLbl.checked = state.showLabels;
    chkLblWrap.appendChild(document.createTextNode("Labels"));
    chkLbl.addEventListener("change", function () {
      state.showLabels = chkLbl.checked;
      rebuildGraphStatic();
      syncUI();
    });

    // ---------- Main 2-column grid: Particle Chamber + Graph ----------
    const grid = el("div", { class: "th-curve-grid" }, root);

    // Left Card: Live Particle Chamber
    const chamberCard = el("div", { class: "th-card" }, grid);
    const chamberHead = el("div", { class: "th-card-head" }, chamberCard);
    el("span", { class: "th-panel-title", text: "Live Particle Chamber" }, chamberHead);
    const chamberReadouts = el("div", { class: "th-readouts" }, chamberHead);
    const stateBadge = el("span", { class: "th-badge" }, chamberReadouts);
    const tempPill = el("span", { class: "th-temp-pill" }, chamberReadouts);

    const CH_W = 260, CH_H = 228;
    const BOX_L = 16, BOX_T = 14, BOX_R = 244, BOX_B = 186;
    const chamberSvg = svgEl("svg", {
      class: "th-svg",
      viewBox: "0 0 " + CH_W + " " + CH_H,
      role: "img",
      "aria-label": "Animated particle chamber",
    }, chamberCard);

    // Chamber background & walls
    const chamberBg = svgEl("rect", {
      x: BOX_L, y: BOX_T, width: BOX_R - BOX_L, height: BOX_B - BOX_T,
      rx: 6, fill: "#f8fafc", stroke: "#334155", "stroke-width": 2.4,
    }, chamberSvg);
    const liquidTint = svgEl("rect", {
      x: BOX_L + 1.5, y: 112, width: BOX_R - BOX_L - 3, height: BOX_B - 113.5,
      rx: 4, fill: "#dbeafe", opacity: "0",
    }, chamberSvg);
    const bondsLayer = svgEl("g", {}, chamberSvg);
    const bubblesLayer = svgEl("g", {}, chamberSvg);
    const particlesLayer = svgEl("g", {}, chamberSvg);

    // Thermometer strip on right edge of chamber
    const thermGroup = svgEl("g", {}, chamberSvg);
    svgEl("rect", { x: 249, y: 18, width: 7, height: 150, rx: 3.5, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 1 }, thermGroup);
    const thermFill = svgEl("rect", { x: 250.5, y: 120, width: 4, height: 48, rx: 2, fill: "#3b82f6" }, thermGroup);
    const thermBulb = svgEl("circle", { cx: 252.5, cy: 173, r: 6.5, fill: "#3b82f6", stroke: "#475569", "stroke-width": 1 }, thermGroup);

    // Burner / Cooler visual base beneath chamber
    const burnerGroup = svgEl("g", {}, chamberSvg);
    svgEl("rect", { x: 56, y: 210, width: 148, height: 12, rx: 4, fill: "#475569" }, burnerGroup);
    const flameOuter = svgEl("path", { d: "", fill: "#f97316", opacity: "0" }, burnerGroup);
    const flameInner = svgEl("path", { d: "", fill: "#fde047", opacity: "0" }, burnerGroup);
    const iceGlow = svgEl("rect", { x: 52, y: 192, width: 156, height: 16, rx: 5, fill: "#38bdf8", opacity: "0" }, burnerGroup);
    const burnerLabel = svgEl("text", {
      x: 130, y: 219, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", fill: "#f8fafc",
    }, burnerGroup);
    burnerLabel.textContent = "HEAT SOURCE";

    // Right Card: Temperature vs Time Graph
    const graphCard = el("div", { class: "th-card" }, grid);
    const graphHead = el("div", { class: "th-card-head" }, graphCard);
    const graphTitle = el("span", { class: "th-panel-title", text: "Temperature vs Time (Thermal Energy)" }, graphHead);
    const graphHint = el("span", { class: "th-label-sm", text: "Click or drag graph" }, graphHead);

    const G_W = 420, G_H = 228;
    const GP_L = 54, GP_R = 16, GP_T = 18, GP_B = 34;
    const graphSvg = svgEl("svg", {
      class: "th-svg th-graph-svg",
      viewBox: "0 0 " + G_W + " " + G_H,
      role: "img",
      "aria-label": "Temperature versus time heating and cooling curve",
    }, graphCard);

    const gBands = svgEl("g", {}, graphSvg);
    const gAxes = svgEl("g", {}, graphSvg);
    const gCurve = svgEl("g", {}, graphSvg);
    const gLabels = svgEl("g", {}, graphSvg);
    const gMarker = svgEl("g", {}, graphSvg);

    const markerVLine = svgEl("line", { stroke: "#6366f1", "stroke-width": 1.2, "stroke-dasharray": "3,3" }, gMarker);
    const markerHLine = svgEl("line", { stroke: "#6366f1", "stroke-width": 1.2, "stroke-dasharray": "3,3" }, gMarker);
    const markerHalo = svgEl("circle", { r: 9, fill: "#4f46e5", opacity: "0.22" }, gMarker);
    const markerDot = svgEl("circle", { r: 5, fill: "#4f46e5", stroke: "#ffffff", "stroke-width": 2 }, gMarker);

    function progressToGraphX(p) {
      const xFrac = state.direction === "cooling" ? (100 - p) / 100 : p / 100;
      return GP_L + xFrac * (G_W - GP_L - GP_R);
    }

    function graphXToProgress(gx) {
      const frac = clamp((gx - GP_L) / (G_W - GP_L - GP_R), 0, 1);
      return state.direction === "cooling" ? (1 - frac) * 100 : frac * 100;
    }

    function tempToGraphY(sub, temp) {
      const frac = clamp((temp - sub.minTemp) / (sub.maxTemp - sub.minTemp), 0, 1);
      return (G_H - GP_B) - frac * (G_H - GP_T - GP_B);
    }

    // Interactive click/drag scrubbing on the graph
    let scrubbing = false;
    function scrubFromEvent(evt) {
      const rect = graphSvg.getBoundingClientRect();
      if (!rect.width) return;
      const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
      const gx = ((clientX - rect.left) / rect.width) * G_W;
      state.progress = graphXToProgress(gx);
      progSlider.value = String(Math.round(state.progress));
      syncUI();
    }
    graphSvg.addEventListener("pointerdown", function (evt) {
      scrubbing = true;
      state.playing = false;
      updatePlayBtn();
      if (graphSvg.setPointerCapture) {
        try { graphSvg.setPointerCapture(evt.pointerId); } catch (e) {}
      }
      scrubFromEvent(evt);
    });
    graphSvg.addEventListener("pointermove", function (evt) {
      if (scrubbing) scrubFromEvent(evt);
    });
    graphSvg.addEventListener("pointerup", function () { scrubbing = false; });
    graphSvg.addEventListener("pointercancel", function () { scrubbing = false; });

    // ---------- Controls Bar ----------
    const ctrlBar = el("div", { class: "th-controls-bar" }, root);
    const sliderRow = el("div", { class: "th-slider-row" }, ctrlBar);

    const btnGroup = el("div", { class: "th-btn-group" }, sliderRow);
    const playBtn = el("button", { type: "button", class: "th-btn th-btn-primary" }, btnGroup);
    const resetBtn = el("button", { type: "button", class: "th-btn", text: "Reset" }, btnGroup);

    function updatePlayBtn() {
      playBtn.textContent = state.playing ? "Pause" : "Play";
    }
    updatePlayBtn();

    playBtn.addEventListener("click", function () {
      state.playing = !state.playing;
      if (state.playing && state.heat === 0) {
        state.heat = state.direction === "cooling" ? -1 : 1;
        heatSlider.value = String(state.heat);
      }
      updatePlayBtn();
      syncUI();
    });

    resetBtn.addEventListener("click", function () {
      state.playing = false;
      state.progress = state.direction === "cooling" ? 94 : 6;
      state.heat = state.direction === "cooling" ? -1 : 1;
      heatSlider.value = String(state.heat);
      progSlider.value = String(Math.round(state.progress));
      updatePlayBtn();
      rebuildParticles();
      syncUI();
    });

    // Heat Input Slider (-3 to +3)
    const heatWrap = el("div", { class: "th-slider-wrap" }, sliderRow);
    el("label", { class: "th-slider-label", for: "th-heat-" + uid, text: "Heat Input" }, heatWrap);
    const heatSlider = el("input", {
      type: "range", id: "th-heat-" + uid, class: "th-range",
      min: "-3", max: "3", step: "0.5", value: String(state.heat),
    }, heatWrap);
    const heatVal = el("span", { class: "th-slider-val" }, heatWrap);

    heatSlider.addEventListener("input", function () {
      state.heat = parseFloat(heatSlider.value);
      if (state.heat !== 0 && !state.playing) {
        state.playing = true;
        updatePlayBtn();
      }
      syncUI();
    });

    // Thermal Energy / Time Progress Scrubber
    const progWrap = el("div", { class: "th-slider-wrap" }, sliderRow);
    el("label", { class: "th-slider-label", for: "th-prog-" + uid, text: "Curve Position" }, progWrap);
    const progSlider = el("input", {
      type: "range", id: "th-prog-" + uid, class: "th-range",
      min: "0", max: "100", step: "0.5", value: String(state.progress),
    }, progWrap);

    progSlider.addEventListener("input", function () {
      state.playing = false;
      updatePlayBtn();
      state.progress = parseFloat(progSlider.value);
      syncUI();
    });

    // Phase quick-jump pills
    const phaseRow = el("div", { class: "th-pill-row" }, ctrlBar);
    el("span", { class: "th-label-sm", text: "Jump to phase:" }, phaseRow);
    const phaseDefs = [
      { key: "solid",   heatLbl: "Solid",            coolLbl: "Solid",            p: 8 },
      { key: "melting", heatLbl: "Melting Plateau",  coolLbl: "Freezing Plateau", p: 29 },
      { key: "liquid",  heatLbl: "Liquid",           coolLbl: "Liquid",           p: 50 },
      { key: "boiling", heatLbl: "Boiling Plateau",  coolLbl: "Condensing Plateau", p: 72 },
      { key: "gas",     heatLbl: "Gas",              coolLbl: "Gas",              p: 92 },
    ];
    const phaseButtons = phaseDefs.map(function (pd) {
      const b = el("button", {
        type: "button",
        class: "th-pill",
        "data-phase": pd.key,
        text: pd.heatLbl,
      }, phaseRow);
      b.addEventListener("click", function () {
        state.progress = pd.p;
        progSlider.value = String(pd.p);
        syncUI();
      });
      return { def: pd, btn: b };
    });

    // ---------- Energy Bars (KE vs PE) ----------
    let energyBox = null, keFill, peFill, keTrend, peTrend;
    if (state.showEnergy) {
      energyBox = el("div", { class: "th-energy-box" }, root);

      const keWrap = el("div", {}, energyBox);
      const keHead = el("div", { class: "th-meter-head" }, keWrap);
      el("span", { text: "Kinetic Energy (Particle Speed \u2192 Temp)" }, keHead);
      keTrend = el("span", { class: "th-meter-trend" }, keHead);
      const keTrack = el("div", { class: "th-meter-track" }, keWrap);
      keFill = el("div", { class: "th-meter-fill th-meter-ke" }, keTrack);

      const peWrap = el("div", {}, energyBox);
      const peHead = el("div", { class: "th-meter-head" }, peWrap);
      el("span", { text: "Potential Energy (Breaking / Forming Bonds)" }, peHead);
      peTrend = el("span", { class: "th-meter-trend" }, peHead);
      const peTrack = el("div", { class: "th-meter-track" }, peWrap);
      peFill = el("div", { class: "th-meter-fill th-meter-pe" }, peTrack);
    }

    // ---------- Callout Box ----------
    let calloutBox = null, calloutTitle, calloutBody, subNote;
    if (state.showCallout) {
      calloutBox = el("div", { class: "th-callout" }, root);
      calloutTitle = el("div", { class: "th-callout-title" }, calloutBox);
      calloutBody = el("div", {}, calloutBox);
      subNote = el("div", { class: "th-substance-note" }, calloutBox);
    }

    // ---------- Build Particles using AtomCore ----------
    function rebuildParticles() {
      while (particlesLayer.firstChild) particlesLayer.removeChild(particlesLayer.firstChild);
      while (bondsLayer.firstChild) bondsLayer.removeChild(bondsLayer.firstChild);
      while (bubblesLayer.firstChild) bubblesLayer.removeChild(bubblesLayer.firstChild);

      const sub = currentSub();
      const speciesKey = (kit && kit.SPECIES[sub.species]) ? sub.species : "Custom";
      const isMono = kit && kit.atomCount(speciesKey) === 1;
      const isBig = speciesKey === "C2H5OH" || speciesKey === "Wax";
      const count = isMono ? 24 : (isBig ? 14 : 18);
      const cols = isMono ? 6 : (isBig ? 5 : 6);
      const rows = Math.ceil(count / cols);

      const unit = isMono ? 8.8 : (isBig ? 6.2 : 7.6);
      const sizing = { unit: unit, equal: false, minRel: 0.62, spread: state.showSymbols };
      const shape = kit ? kit.shapeOf(speciesKey, sizing) : { atoms: [{ el: "X", x: 0, y: 0, r: 8 }], reach: 8 };
      const spacingX = Math.max(shape.reach * 2.02, isBig ? 34 : 26);
      const spacingY = Math.max(shape.reach * 1.85, isBig ? 26 : 22);

      const rnd = window.AtomCore ? window.AtomCore.makeRandom(42 + state.subIndex * 17) : Math.random;
      state.particles = [];

      // Order in which particles detach during melting/boiling (top rows first!)
      const indices = [];
      for (let i = 0; i < count; i++) indices.push(i);
      const meltOrderMap = indices.slice().sort(function (a, b) {
        const ra = Math.floor(a / cols), rb = Math.floor(b / cols);
        if (ra !== rb) return rb - ra; // top row melts first
        return (a % cols) - (b % cols);
      });
      const meltRank = new Array(count);
      meltOrderMap.forEach(function (idx, rank) { meltRank[idx] = (rank + 0.5) / count; });

      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const inRow = Math.min(cols, count - row * cols);
        const rowW = (inRow - 1) * spacingX;
        const offset = (isMono && row % 2 === 1) ? spacingX * 0.45 : 0;
        const hx = clamp((BOX_L + BOX_R) / 2 - rowW / 2 + col * spacingX + offset, BOX_L + 16, BOX_R - 16);
        const hy = BOX_B - 15 - row * spacingY;

        const g = svgEl("g", {}, particlesLayer);
        shape.atoms.forEach(function (atom) {
          const elInfo = kit ? kit.ELEMENTS[atom.el] : { fill: "#6366f1", particle: true };
          if (window.AtomCore) {
            window.AtomCore.paintAtom(g, atom, {
              prefix: "th",
              fill: elInfo.fill,
              rawFill: elInfo.fill,
              grey: false,
              symbols: state.showSymbols,
              particle: Boolean(elInfo.particle),
              isDark: kit.isDarkFill,
            });
          } else {
            svgEl("circle", { class: "th-atom", cx: atom.x, cy: atom.y, r: atom.r, fill: "#6366f1" }, g);
          }
        });

        const angle = (typeof rnd === "function" ? rnd() : Math.random()) * Math.PI * 2;
        state.particles.push({
          g: g,
          hx: hx,
          hy: hy,
          x: hx,
          y: hy,
          vx: Math.cos(angle) * 40,
          vy: Math.sin(angle) * 40,
          rot: 0,
          vrot: ((typeof rnd === "function" ? rnd() : Math.random()) - 0.5) * 120,
          phaseOff: (typeof rnd === "function" ? rnd() : Math.random()) * Math.PI * 2,
          radius: Math.max(7, shape.reach * 0.85),
          meltThresh: meltRank[i],
          boilThresh: ((i * 7 + 3) % count + 0.5) / count,
          row: row,
          col: col,
        });
      }

      // Faint lattice bond lines for solid state
      state.bondLines = [];
      for (let i = 0; i < state.particles.length; i++) {
        for (let j = i + 1; j < state.particles.length; j++) {
          const a = state.particles[i], b = state.particles[j];
          const dist = Math.hypot(a.hx - b.hx, a.hy - b.hy);
          if (dist < Math.max(spacingX, spacingY) * 1.32) {
            const ln = svgEl("line", {
              x1: a.hx, y1: a.hy, x2: b.hx, y2: b.hy,
              stroke: "#94a3b8", "stroke-width": 1.1, "stroke-dasharray": "2,2", opacity: "0.65",
            }, bondsLayer);
            state.bondLines.push({ el: ln, a: a, b: b });
          }
        }
      }

      // Rising vapour bubbles for boiling plateau
      state.bubbles = [];
      for (let b = 0; b < 7; b++) {
        const c = svgEl("circle", {
          cx: BOX_L + 24 + b * 31, cy: BOX_B - 12 - (b % 3) * 16,
          r: 2.5 + (b % 3) * 1.1,
          fill: "none", stroke: "#38bdf8", "stroke-width": 1.3, opacity: "0",
        }, bubblesLayer);
        state.bubbles.push({ el: c, x: BOX_L + 24 + b * 31, y: BOX_B - 10 - b * 11, speed: 24 + (b % 3) * 10 });
      }
    }

    // ---------- Build Graph Static Elements ----------
    let bandRects = {};
    function rebuildGraphStatic() {
      [gBands, gAxes, gCurve, gLabels].forEach(function (grp) {
        while (grp.firstChild) grp.removeChild(grp.firstChild);
      });

      const sub = currentSub();
      const cooling = state.direction === "cooling";
      const plotW = G_W - GP_L - GP_R;
      const plotH = G_H - GP_T - GP_B;

      // Shaded phase regions
      const segs = [
        { key: "solid",   p0: 0,             p1: SEG.SOLID_END, fill: "#eff6ff", lbl: "Solid" },
        { key: "melting", p0: SEG.SOLID_END, p1: SEG.MELT_END,  fill: "#ecfeff", lbl: cooling ? "Freezing" : "Melting" },
        { key: "liquid",  p0: SEG.MELT_END,  p1: SEG.LIQ_END,   fill: "#ecfdf5", lbl: "Liquid" },
        { key: "boiling", p0: SEG.LIQ_END,   p1: SEG.BOIL_END,  fill: "#fffbeb", lbl: cooling ? "Condensing" : "Boiling" },
        { key: "gas",     p0: SEG.BOIL_END,  p1: 100,           fill: "#fef2f2", lbl: "Gas" },
      ];
      bandRects = {};
      segs.forEach(function (s) {
        const xA = progressToGraphX(s.p0);
        const xB = progressToGraphX(s.p1);
        const x0 = Math.min(xA, xB);
        const w = Math.abs(xB - xA);
        const r = svgEl("rect", {
          x: x0.toFixed(1), y: GP_T, width: w.toFixed(1), height: plotH,
          fill: s.fill, opacity: "0.75",
        }, gBands);
        bandRects[s.key] = r;

        if (state.showLabels) {
          const t = svgEl("text", {
            x: (x0 + w / 2).toFixed(1), y: GP_T + 11,
            "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", fill: "#475569",
          }, gLabels);
          t.textContent = s.lbl;
        }
      });

      // Axes
      svgEl("line", { x1: GP_L, y1: GP_T, x2: GP_L, y2: G_H - GP_B, stroke: "#334155", "stroke-width": 1.8 }, gAxes);
      svgEl("line", { x1: GP_L, y1: G_H - GP_B, x2: G_W - GP_R, y2: G_H - GP_B, stroke: "#334155", "stroke-width": 1.8 }, gAxes);

      // Axis titles
      const xTitle = svgEl("text", {
        x: GP_L + plotW / 2, y: G_H - 9,
        "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#334155",
      }, gAxes);
      xTitle.textContent = cooling ? "Thermal Energy Removed / Time \u2192" : "Thermal Energy Added / Time \u2192";

      const yTitle = svgEl("text", {
        x: 13, y: GP_T + plotH / 2,
        "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#334155",
        transform: "rotate(-90 13 " + (GP_T + plotH / 2) + ")",
      }, gAxes);
      yTitle.textContent = "Temp (\u00B0C)";

      // Horizontal reference lines for MP and BP
      [
        { temp: sub.mp, label: "MP " + formatTemp(sub.mp), color: "#0891b2" },
        { temp: sub.bp, label: "BP " + formatTemp(sub.bp), color: "#d97706" },
      ].forEach(function (ref) {
        const y = tempToGraphY(sub, ref.temp);
        svgEl("line", {
          x1: GP_L, y1: y.toFixed(1), x2: G_W - GP_R, y2: y.toFixed(1),
          stroke: ref.color, "stroke-width": 1.1, "stroke-dasharray": "4,3", opacity: "0.7",
        }, gAxes);
        const tick = svgEl("text", {
          x: GP_L - 5, y: (y + 3).toFixed(1),
          "text-anchor": "end", "font-size": "8.5", "font-weight": "700", fill: ref.color,
        }, gAxes);
        tick.textContent = formatTemp(ref.temp);
      });

      // Min & Max ticks
      [sub.minTemp, sub.maxTemp].forEach(function (tVal) {
        const y = tempToGraphY(sub, tVal);
        const tick = svgEl("text", {
          x: GP_L - 5, y: (y + 3).toFixed(1),
          "text-anchor": "end", "font-size": "8", fill: "#64748b",
        }, gAxes);
        tick.textContent = formatTemp(tVal);
      });

      // Piecewise polyline for the heating/cooling curve
      const pts = [
        [0, sub.minTemp],
        [SEG.SOLID_END, sub.mp],
        [SEG.MELT_END, sub.mp],
        [SEG.LIQ_END, sub.bp],
        [SEG.BOIL_END, sub.bp],
        [100, sub.maxTemp],
      ];
      if (cooling) pts.reverse();
      const d = pts.map(function (pt, idx) {
        const gx = progressToGraphX(pt[0]);
        const gy = tempToGraphY(sub, pt[1]);
        return (idx === 0 ? "M" : "L") + gx.toFixed(1) + " " + gy.toFixed(1);
      }).join(" ");
      svgEl("path", {
        d: d, fill: "none", stroke: "#1e293b", "stroke-width": 2.8,
        "stroke-linecap": "round", "stroke-linejoin": "round",
      }, gCurve);

      // Highlight the two flat plateaus with thicker coloured segments
      [
        { p0: SEG.SOLID_END, p1: SEG.MELT_END, color: "#0891b2", txt: "Plateau (const. T)" },
        { p0: SEG.LIQ_END,   p1: SEG.BOIL_END, color: "#d97706", txt: "Plateau (const. T)" },
      ].forEach(function (pl) {
        const x1 = progressToGraphX(pl.p0);
        const x2 = progressToGraphX(pl.p1);
        const y = tempToGraphY(sub, pl.p0 === SEG.SOLID_END ? sub.mp : sub.bp);
        svgEl("line", {
          x1: x1.toFixed(1), y1: y.toFixed(1), x2: x2.toFixed(1), y2: y.toFixed(1),
          stroke: pl.color, "stroke-width": 4.2, "stroke-linecap": "round",
        }, gCurve);
        if (state.showLabels) {
          const lb = svgEl("text", {
            x: ((x1 + x2) / 2).toFixed(1), y: (y - 6).toFixed(1),
            "text-anchor": "middle", "font-size": "7.8", "font-weight": "700", fill: pl.color,
          }, gLabels);
          lb.textContent = pl.txt;
        }
      });

      graphTitle.textContent = cooling
        ? "Cooling Curve — Temperature vs Time"
        : "Heating Curve — Temperature vs Time";
    }

    // ---------- Sync DOM Readouts & Graph Marker ----------
    function syncUI() {
      const sub = currentSub();
      const st = evaluateCurve(sub, state.progress, state.direction);
      const tNorm = clamp((st.temp - sub.minTemp) / (sub.maxTemp - sub.minTemp), 0, 1);
      const col = heatColor(tNorm);

      // Badges & thermometer
      stateBadge.textContent = st.phaseLabel;
      stateBadge.className = "th-badge th-badge-" + st.phase;
      tempPill.textContent = formatTemp(st.temp);
      tempPill.style.borderColor = col;

      const thH = Math.max(8, tNorm * 144);
      thermFill.setAttribute("y", (166 - thH).toFixed(1));
      thermFill.setAttribute("height", thH.toFixed(1));
      thermFill.setAttribute("fill", col);
      thermBulb.setAttribute("fill", col);

      // Heat slider text & burner/ice visual
      if (state.heat > 0) {
        heatVal.textContent = "Heat +" + state.heat + "\u00D7";
        heatVal.className = "th-slider-val th-val-heat";
      } else if (state.heat < 0) {
        heatVal.textContent = "Cool \u2212" + Math.abs(state.heat) + "\u00D7";
        heatVal.className = "th-slider-val th-val-cool";
      } else {
        heatVal.textContent = "Hold (0)";
        heatVal.className = "th-slider-val th-val-hold";
      }

      if (state.heat > 0 && state.playing) {
        const fh = 12 + state.heat * 5.5;
        flameOuter.setAttribute("d", "M95 210 Q112 " + (210 - fh * 1.15) + " 130 " + (210 - fh) + " Q148 " + (210 - fh * 1.15) + " 165 210 Z");
        flameInner.setAttribute("d", "M110 210 Q122 " + (210 - fh * 0.65) + " 130 " + (210 - fh * 0.72) + " Q138 " + (210 - fh * 0.65) + " 150 210 Z");
        flameOuter.setAttribute("opacity", "0.9");
        flameInner.setAttribute("opacity", "0.95");
        iceGlow.setAttribute("opacity", "0");
        burnerLabel.textContent = "HEATING (+" + state.heat + "\u00D7)";
      } else if (state.heat < 0 && state.playing) {
        flameOuter.setAttribute("opacity", "0");
        flameInner.setAttribute("opacity", "0");
        iceGlow.setAttribute("opacity", String(0.35 + Math.abs(state.heat) * 0.18));
        burnerLabel.textContent = "COOLING (" + state.heat + "\u00D7)";
      } else {
        flameOuter.setAttribute("opacity", "0");
        flameInner.setAttribute("opacity", "0");
        iceGlow.setAttribute("opacity", "0");
        burnerLabel.textContent = state.playing ? "THERMAL HOLD" : "PAUSED / SCRUB";
      }

      // Graph marker & active band highlight
      const gx = progressToGraphX(st.progress);
      const gy = tempToGraphY(sub, st.temp);
      markerDot.setAttribute("cx", gx.toFixed(1));
      markerDot.setAttribute("cy", gy.toFixed(1));
      markerDot.setAttribute("fill", col);
      markerHalo.setAttribute("cx", gx.toFixed(1));
      markerHalo.setAttribute("cy", gy.toFixed(1));
      markerHalo.setAttribute("fill", col);
      markerVLine.setAttribute("x1", gx.toFixed(1));
      markerVLine.setAttribute("y1", gy.toFixed(1));
      markerVLine.setAttribute("x2", gx.toFixed(1));
      markerVLine.setAttribute("y2", G_H - GP_B);
      markerHLine.setAttribute("x1", GP_L);
      markerHLine.setAttribute("y1", gy.toFixed(1));
      markerHLine.setAttribute("x2", gx.toFixed(1));
      markerHLine.setAttribute("y2", gy.toFixed(1));

      Object.keys(bandRects).forEach(function (k) {
        bandRects[k].setAttribute("opacity", k === st.phase ? "1" : "0.42");
      });

      // Phase buttons active state & labels
      const cooling = state.direction === "cooling";
      phaseButtons.forEach(function (item) {
        item.btn.textContent = cooling ? item.def.coolLbl : item.def.heatLbl;
        item.btn.classList.toggle("th-active", item.def.key === st.phase);
      });

      // Liquid background tint inside chamber
      const liqVis = st.phase === "liquid" ? 0.42
        : st.phase === "melting" ? st.meltFrac * 0.35
        : st.phase === "boiling" ? (1 - st.boilFrac) * 0.38
        : 0;
      liquidTint.setAttribute("opacity", liqVis.toFixed(2));
      chamberBg.setAttribute("fill", st.phase === "gas" ? "#fff7ed" : "#f8fafc");

      // Energy bars
      if (energyBox) {
        keFill.style.width = st.kePct.toFixed(1) + "%";
        peFill.style.width = st.pePct.toFixed(1) + "%";
        const moving = state.playing && state.heat !== 0;
        const heatingNow = state.heat > 0 || (state.heat === 0 && state.direction === "heating");
        if (st.isPlateau) {
          keTrend.textContent = "Constant (flat T)";
          keTrend.className = "th-meter-trend th-trend-flat";
          peTrend.textContent = moving ? (heatingNow ? "Rising \u2191" : "Falling \u2193") : "Changing on plateau";
          peTrend.className = "th-meter-trend " + (heatingNow ? "th-trend-up" : "th-trend-down");
        } else {
          keTrend.textContent = moving ? (heatingNow ? "Rising \u2191" : "Falling \u2193") : "Tracks temperature";
          keTrend.className = "th-meter-trend " + (heatingNow ? "th-trend-up" : "th-trend-down");
          peTrend.textContent = "Steady";
          peTrend.className = "th-meter-trend th-trend-flat";
        }
      }

      // Callout
      if (calloutBox) {
        const exp = phaseExplanation(sub, st, state.direction, state.heat);
        calloutTitle.textContent = exp.title;
        calloutBody.textContent = exp.body;
        calloutBox.classList.toggle("th-callout-plateau", st.isPlateau);
        subNote.textContent = sub.note || "";
      }
    }

    // ---------- Animation Step ----------
    function step(dt) {
      state.phaseTime += dt;
      const sub = currentSub();

      // Advance curve progress when playing
      if (state.playing && state.heat !== 0) {
        state.progress = clamp(state.progress + state.heat * dt * 4.8, 0, 100);
        progSlider.value = String(Math.round(state.progress * 2) / 2);
        if ((state.heat > 0 && state.progress >= 100) || (state.heat < 0 && state.progress <= 0)) {
          state.playing = false;
          updatePlayBtn();
        }
        syncUI();
      }

      const st = evaluateCurve(sub, state.progress, state.direction);
      const speedScale = 0.35 + (st.kePct / 100) * 1.9;
      const vibAmp = 1.0 + (st.kePct / 100) * 4.2;
      const vibFreq = 11 + (st.kePct / 100) * 18;
      const liqTop = BOX_T + 86;

      // Update each particle based on whether it is solid, liquid, or gas
      state.particles.forEach(function (p) {
        const isSolid = st.phase === "solid" || (st.phase === "melting" && p.meltThresh > st.meltFrac);
        const isGas = st.phase === "gas" || (st.phase === "boiling" && p.boilThresh < st.boilFrac);

        if (isSolid) {
          // Spring back to crystal lattice home + vibrate in place
          p.x = lerp(p.x, p.hx, Math.min(1, dt * 10));
          p.y = lerp(p.y, p.hy, Math.min(1, dt * 10));
          const jx = Math.sin(state.phaseTime * vibFreq + p.phaseOff) * vibAmp;
          const jy = Math.cos(state.phaseTime * vibFreq * 1.13 + p.phaseOff * 1.7) * vibAmp;
          p.rot = lerp(p.rot, 0, Math.min(1, dt * 8));
          p.g.setAttribute("transform", "translate(" + (p.x + jx).toFixed(1) + "," + (p.y + jy).toFixed(1) + ") rotate(" + (p.rot + jx * 2).toFixed(1) + ")");
        } else if (isGas) {
          // Fast free motion across the whole chamber
          const targetSpd = 75 * speedScale;
          const curSpd = Math.hypot(p.vx, p.vy) || 1;
          p.vx = (p.vx / curSpd) * lerp(curSpd, targetSpd, dt * 4);
          p.vy = (p.vy / curSpd) * lerp(curSpd, targetSpd, dt * 4);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt * speedScale;

          if (p.x < BOX_L + p.radius) { p.x = BOX_L + p.radius; p.vx = Math.abs(p.vx); }
          if (p.x > BOX_R - p.radius) { p.x = BOX_R - p.radius; p.vx = -Math.abs(p.vx); }
          if (p.y < BOX_T + p.radius) { p.y = BOX_T + p.radius; p.vy = Math.abs(p.vy); }
          if (p.y > BOX_B - p.radius) { p.y = BOX_B - p.radius; p.vy = -Math.abs(p.vy); }

          p.g.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ") rotate(" + (p.rot % 360).toFixed(1) + ")");
        } else {
          // Liquid: flow and slide in the lower half with gentle gravity
          const targetSpd = 34 * speedScale;
          p.vy += 42 * dt; // gentle gravity keeps liquid pooled at bottom
          const curSpd = Math.hypot(p.vx, p.vy) || 1;
          if (curSpd > targetSpd * 1.5) {
            p.vx *= 0.94;
            p.vy *= 0.94;
          } else if (curSpd < targetSpd * 0.5) {
            p.vx += Math.cos(state.phaseTime * 3 + p.phaseOff) * 28 * dt;
            p.vy += Math.sin(state.phaseTime * 2.7 + p.phaseOff) * 22 * dt;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt * 0.45 * speedScale;

          if (p.x < BOX_L + p.radius) { p.x = BOX_L + p.radius; p.vx = Math.abs(p.vx) * 0.9; }
          if (p.x > BOX_R - p.radius) { p.x = BOX_R - p.radius; p.vx = -Math.abs(p.vx) * 0.9; }
          if (p.y < liqTop + p.radius) { p.y = liqTop + p.radius; p.vy = Math.abs(p.vy) * 0.7; }
          if (p.y > BOX_B - p.radius) { p.y = BOX_B - p.radius; p.vy = -Math.abs(p.vy) * 0.65 - 8; }

          p.g.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ") rotate(" + (p.rot % 360).toFixed(1) + ")");
        }
      });

      // Soft pairwise repulsion among liquid/gas particles so they don't stack
      if (st.phase !== "solid") {
        for (let i = 0; i < state.particles.length; i++) {
          const a = state.particles[i];
          const aSolid = st.phase === "melting" && a.meltThresh > st.meltFrac;
          if (aSolid) continue;
          for (let j = i + 1; j < state.particles.length; j++) {
            const b = state.particles[j];
            const bSolid = st.phase === "melting" && b.meltThresh > st.meltFrac;
            if (bSolid) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const minD = (a.radius + b.radius) * 0.92;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0.01 && d2 < minD * minD) {
              const d = Math.sqrt(d2);
              const push = (minD - d) * 0.35;
              const nx = dx / d, ny = dy / d;
              a.x -= nx * push; a.y -= ny * push;
              b.x += nx * push; b.y += ny * push;
            }
          }
        }
      }

      // Lattice bond lines visibility
      state.bondLines.forEach(function (bl) {
        const aSolid = st.phase === "solid" || (st.phase === "melting" && bl.a.meltThresh > st.meltFrac);
        const bSolid = st.phase === "solid" || (st.phase === "melting" && bl.b.meltThresh > st.meltFrac);
        bl.el.setAttribute("opacity", (aSolid && bSolid) ? "0.55" : "0");
      });

      // Boiling bubbles
      const showBubbles = st.phase === "boiling";
      state.bubbles.forEach(function (bub) {
        if (!showBubbles) {
          bub.el.setAttribute("opacity", "0");
          return;
        }
        bub.y -= bub.speed * dt;
        if (bub.y < liqTop + 6) bub.y = BOX_B - 8;
        bub.el.setAttribute("cy", bub.y.toFixed(1));
        bub.el.setAttribute("opacity", "0.75");
      });
    }

    rebuildParticles();
    rebuildGraphStatic();
    syncUI();

    return { root: root, step: step };
  }

  // ==========================================================================
  // Heat Transfer Mode Controller (Conduction, Convection, Radiation)
  // ==========================================================================

  const CONDUCTION_PAIR_META = {
    "metal-wood":   { left: "Copper (Conductor)", leftFill: "#ea580c", right: "Wood (Insulator)",    rightFill: "#a16207", alphaA: 0.42, alphaB: 0.035 },
    "copper-glass": { left: "Copper (Conductor)", leftFill: "#ea580c", right: "Glass (Insulator)",   rightFill: "#64748b", alphaA: 0.42, alphaB: 0.06 },
    "iron-plastic": { left: "Iron (Conductor)",   leftFill: "#78716c", right: "Plastic (Insulator)", rightFill: "#0d9488", alphaA: 0.28, alphaB: 0.03 },
  };

  const CONVECTION_PRESET_META = {
    beaker:    { title: "Water in Beaker",  heatLbl: "Bunsen Burner", coolLbl: "Cool Surface",  bg: "#eff6ff", fluidFill: "#3b82f6" },
    room:      { title: "Room Air & Heater",heatLbl: "Floor Heater",  coolLbl: "Cool Ceiling",  bg: "#f8fafc", fluidFill: "#60a5fa" },
    seabreeze: { title: "Coastal Sea Breeze",heatLbl: "Warm Land",    coolLbl: "Cool Sea",      bg: "#f0f9ff", fluidFill: "#38bdf8" },
  };

  function buildTransferView(container, config, kit, uid) {
    const root = el("div", { class: "th-transfer-root" }, container);

    const state = {
      heat: clamp(Number(config.heat != null ? config.heat : 2), 0, 3),
      playing: config.autoplay !== false,
      conductionPair: config.conductionPair || "metal-wood",
      convectionPreset: config.convectionPreset || "beaker",
      radiationMode: config.radiationMode || "absorption",
      showElectrons: config.showElectrons !== false,
      showArrows: config.showArrows !== false,
      showLabels: config.showLabels !== false,
      t: 0,
    };

    // ---------- Shared Transfer Toolbar ----------
    const toolbar = el("div", { class: "th-toolbar" }, root);
    const leftGrp = el("div", { class: "th-toolbar-group" }, toolbar);
    const playBtn = el("button", { type: "button", class: "th-btn th-btn-primary", text: state.playing ? "Pause" : "Play" }, leftGrp);
    const resetBtn = el("button", { type: "button", class: "th-btn", text: "Reset Temps" }, leftGrp);

    const heatWrap = el("div", { class: "th-slider-wrap" }, toolbar);
    el("label", { class: "th-slider-label", for: "th-theat-" + uid, text: "Heat Source" }, heatWrap);
    const heatSlider = el("input", {
      type: "range", id: "th-theat-" + uid, class: "th-range",
      min: "0", max: "3", step: "0.5", value: String(state.heat),
    }, heatWrap);
    const heatVal = el("span", {
      class: "th-slider-val " + (state.heat === 0 ? "th-val-hold" : "th-val-heat"),
      text: state.heat === 0 ? "Off" : "Power " + state.heat + "\u00D7",
    }, heatWrap);

    heatSlider.addEventListener("input", function () {
      state.heat = parseFloat(heatSlider.value);
      heatVal.textContent = state.heat === 0 ? "Off" : "Power " + state.heat + "\u00D7";
      heatVal.className = "th-slider-val " + (state.heat === 0 ? "th-val-hold" : "th-val-heat");
    });

    playBtn.addEventListener("click", function () {
      state.playing = !state.playing;
      playBtn.textContent = state.playing ? "Pause" : "Play";
    });

    const mechanisms = config.mechanisms && config.mechanisms.length ? config.mechanisms : ["conduction", "convection", "radiation"];
    const grid = el("div", { class: "th-transfer-grid th-transfer-cols-" + Math.min(3, mechanisms.length) }, root);

    const steppers = [];
    const resetters = [];

    // ========================================================================
    // 1. CONDUCTION CARD
    // ========================================================================
    if (mechanisms.indexOf("conduction") !== -1) {
      const card = el("div", { class: "th-tcard" }, grid);
      const head = el("div", { class: "th-tcard-head" }, card);
      el("span", { class: "th-tcard-title", text: "1. Conduction" }, head);
      el("span", { class: "th-tcard-sub", text: "Solids (touching particles)" }, head);

      const ctrl = el("div", { class: "th-tcard-controls" }, card);
      const pairSel = el("select", { class: "th-select", "aria-label": "Conduction material pair" }, ctrl);
      Object.keys(CONDUCTION_PAIR_META).forEach(function (k) {
        const opt = el("option", { value: k, text: CONDUCTION_PAIR_META[k].left.split(" ")[0] + " vs " + CONDUCTION_PAIR_META[k].right.split(" ")[0] }, pairSel);
        if (k === state.conductionPair) opt.selected = true;
      });
      const elChkWrap = el("label", { class: "th-check" }, ctrl);
      const elChk = el("input", { type: "checkbox" }, elChkWrap);
      elChk.checked = state.showElectrons;
      elChkWrap.appendChild(document.createTextNode("Free e\u207B"));

      const svg = svgEl("svg", { class: "th-svg", viewBox: "0 0 300 205", role: "img", "aria-label": "Conduction in metal versus insulator" }, card);

      // Flame on left
      const condFlame = svgEl("path", { d: "M12 104 Q24 72 34 104 Q24 136 12 104 Z", fill: "#f97316", opacity: "0.9" }, svg);
      svgEl("text", { x: 22, y: 152, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", fill: "#c2410c" }, svg).textContent = "HOT";

      // Rod frames
      const rodALabel = svgEl("text", { x: 46, y: 20, "font-size": "10", "font-weight": "700", fill: "#1e293b" }, svg);
      svgEl("rect", { x: 44, y: 26, width: 244, height: 64, rx: 8, fill: "#fff7ed", stroke: "#cbd5e1", "stroke-width": 1.5 }, svg);
      const rodBLabel = svgEl("text", { x: 46, y: 112, "font-size": "10", "font-weight": "700", fill: "#1e293b" }, svg);
      svgEl("rect", { x: 44, y: 118, width: 244, height: 64, rx: 8, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": 1.5 }, svg);

      const NCOLS = 10, NROWS = 2;
      const tempsA = new Array(NCOLS).fill(22);
      const tempsB = new Array(NCOLS).fill(22);
      const atomsA = [], atomsB = [];
      const electrons = [];

      const atomsLayerA = svgEl("g", {}, svg);
      const electronsLayer = svgEl("g", {}, svg);
      const atomsLayerB = svgEl("g", {}, svg);

      function buildRodAtoms(layer, arr, yTop) {
        for (let c = 0; c < NCOLS; c++) {
          for (let r = 0; r < NROWS; r++) {
            const hx = 58 + c * 24;
            const hy = yTop + 18 + r * 28;
            const g = svgEl("g", {}, layer);
            const circ = svgEl("circle", { class: "th-atom", cx: 0, cy: 0, r: 8.5, fill: "#3b82f6" }, g);
            svgEl("circle", { class: "th-shine", cx: -2.8, cy: -2.8, r: 2.4 }, g);
            arr.push({ g: g, circ: circ, hx: hx, hy: hy, col: c, phase: (c * 1.3 + r * 2.1) });
          }
        }
      }
      buildRodAtoms(atomsLayerA, atomsA, 26);
      buildRodAtoms(atomsLayerB, atomsB, 118);

      // Free delocalised electrons in the metal rod
      for (let e = 0; e < 12; e++) {
        const dot = svgEl("circle", { r: 2.7, fill: "#06b6d4", stroke: "#0e7490", "stroke-width": 0.7 }, electronsLayer);
        electrons.push({
          el: dot,
          x: 52 + (e * 21) % 230,
          y: 36 + (e % 3) * 20,
          vx: 55 + (e % 4) * 18,
          vy: ((e % 2 === 0) ? 1 : -1) * 18,
        });
      }

      const metrics = el("div", { class: "th-tcard-metrics" }, card);
      const mMetal = el("span", { class: "th-metric-chip" }, metrics);
      const mInsul = el("span", { class: "th-metric-chip" }, metrics);

      const caption = el("div", {
        class: "th-tcard-caption",
        text: "Particles vibrate and collide with neighbours. Metals also have free-moving electrons that carry kinetic energy rapidly to the cool end.",
      }, card);

      function updatePairLabels() {
        const meta = CONDUCTION_PAIR_META[state.conductionPair] || CONDUCTION_PAIR_META["metal-wood"];
        rodALabel.textContent = meta.left;
        rodBLabel.textContent = meta.right;
      }
      updatePairLabels();

      function resetConduction() {
        tempsA.fill(22);
        tempsB.fill(22);
      }

      pairSel.addEventListener("change", function () {
        state.conductionPair = pairSel.value;
        updatePairLabels();
        resetConduction();
      });
      elChk.addEventListener("change", function () {
        state.showElectrons = elChk.checked;
        electronsLayer.setAttribute("opacity", state.showElectrons ? "1" : "0");
      });
      electronsLayer.setAttribute("opacity", state.showElectrons ? "1" : "0");

      resetters.push(resetConduction);
      steppers.push(function (dt) {
        const meta = CONDUCTION_PAIR_META[state.conductionPair] || CONDUCTION_PAIR_META["metal-wood"];
        const targetHot = 22 + state.heat * 56;
        condFlame.setAttribute("opacity", state.heat > 0 ? String(0.35 + state.heat * 0.2) : "0.08");

        if (state.playing) {
          // 1D thermal diffusion along both rods
          tempsA[0] = lerp(tempsA[0], targetHot, dt * 1.4);
          tempsB[0] = lerp(tempsB[0], targetHot, dt * 1.1);
          const nextA = tempsA.slice(), nextB = tempsB.slice();
          for (let c = 1; c < NCOLS; c++) {
            const rightA = c < NCOLS - 1 ? tempsA[c + 1] : tempsA[c];
            const rightB = c < NCOLS - 1 ? tempsB[c + 1] : tempsB[c];
            nextA[c] += meta.alphaA * (tempsA[c - 1] + rightA - 2 * tempsA[c]) * dt * 6.5 - (tempsA[c] - 22) * 0.015 * dt;
            nextB[c] += meta.alphaB * (tempsB[c - 1] + rightB - 2 * tempsB[c]) * dt * 6.5 - (tempsB[c] - 22) * 0.015 * dt;
          }
          for (let c = 1; c < NCOLS; c++) {
            tempsA[c] = clamp(nextA[c], 20, 200);
            tempsB[c] = clamp(nextB[c], 20, 200);
          }
        }

        function animateRod(arr, temps) {
          arr.forEach(function (a) {
            const norm = clamp((temps[a.col] - 20) / 160, 0, 1);
            const amp = 0.5 + norm * 4.2;
            const freq = 9 + norm * 22;
            const dx = Math.sin(state.t * freq + a.phase) * amp;
            const dy = Math.cos(state.t * freq * 1.15 + a.phase) * amp;
            a.g.setAttribute("transform", "translate(" + (a.hx + dx).toFixed(1) + "," + (a.hy + dy).toFixed(1) + ")");
            a.circ.setAttribute("fill", heatColor(norm));
          });
        }
        animateRod(atomsA, tempsA);
        animateRod(atomsB, tempsB);

        if (state.playing && state.showElectrons) {
          const eBoost = 0.4 + state.heat * 0.65;
          electrons.forEach(function (e) {
            e.x += e.vx * dt * eBoost;
            e.y += e.vy * dt * eBoost;
            if (e.x > 282) e.x = 50;
            if (e.y < 32 || e.y > 84) e.vy *= -1;
            e.el.setAttribute("cx", e.x.toFixed(1));
            e.el.setAttribute("cy", e.y.toFixed(1));
          });
        }

        mMetal.textContent = meta.left.split(" ")[0] + " far end: " + Math.round(tempsA[NCOLS - 1]) + " \u00B0C";
        mInsul.textContent = meta.right.split(" ")[0] + " far end: " + Math.round(tempsB[NCOLS - 1]) + " \u00B0C";
      });
    }

    // ========================================================================
    // 2. CONVECTION CARD
    // ========================================================================
    if (mechanisms.indexOf("convection") !== -1) {
      const card = el("div", { class: "th-tcard" }, grid);
      const head = el("div", { class: "th-tcard-head" }, card);
      el("span", { class: "th-tcard-title", text: "2. Convection" }, head);
      el("span", { class: "th-tcard-sub", text: "Fluids (liquids & gases)" }, head);

      const ctrl = el("div", { class: "th-tcard-controls" }, card);
      const preSel = el("select", { class: "th-select", "aria-label": "Convection preset" }, ctrl);
      Object.keys(CONVECTION_PRESET_META).forEach(function (k) {
        const opt = el("option", { value: k, text: CONVECTION_PRESET_META[k].title }, preSel);
        if (k === state.convectionPreset) opt.selected = true;
      });
      const arrChkWrap = el("label", { class: "th-check" }, ctrl);
      const arrChk = el("input", { type: "checkbox" }, arrChkWrap);
      arrChk.checked = state.showArrows;
      arrChkWrap.appendChild(document.createTextNode("Flow arrows"));

      const svg = svgEl("svg", { class: "th-svg", viewBox: "0 0 300 205", role: "img", "aria-label": "Convection current density loop" }, card);

      // Marker arrowhead for convection loop
      const defs = svgEl("defs", {}, svg);
      const mId = "th-arr-" + uid;
      const mk = svgEl("marker", { id: mId, viewBox: "0 0 10 10", refX: "6", refY: "5", markerWidth: "5", markerHeight: "5", orient: "auto-start-reverse" }, defs);
      svgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "#475569" }, mk);

      const chamberRect = svgEl("rect", { x: 18, y: 16, width: 264, height: 156, rx: 8, fill: "#eff6ff", stroke: "#334155", "stroke-width": 2 }, svg);
      const arrowsLayer = svgEl("g", {}, svg);
      // Rising warm arrow (left), top rightward, sinking cool arrow (right), bottom leftward
      svgEl("path", { d: "M 64 146 L 64 46", fill: "none", stroke: "#ef4444", "stroke-width": 2.4, "stroke-dasharray": "5,4", "marker-end": "url(#" + mId + ")" }, arrowsLayer);
      svgEl("path", { d: "M 86 36 L 214 36", fill: "none", stroke: "#f59e0b", "stroke-width": 2.2, "stroke-dasharray": "5,4", "marker-end": "url(#" + mId + ")" }, arrowsLayer);
      svgEl("path", { d: "M 236 46 L 236 146", fill: "none", stroke: "#2563eb", "stroke-width": 2.4, "stroke-dasharray": "5,4", "marker-end": "url(#" + mId + ")" }, arrowsLayer);
      svgEl("path", { d: "M 214 156 L 86 156", fill: "none", stroke: "#3b82f6", "stroke-width": 2.2, "stroke-dasharray": "5,4", "marker-end": "url(#" + mId + ")" }, arrowsLayer);

      // Callout badges inside chamber
      const lblWarm = svgEl("text", { x: 76, y: 98, "font-size": "8.5", "font-weight": "700", fill: "#b91c1c" }, arrowsLayer);
      lblWarm.textContent = "Warm rises";
      const lblWarm2 = svgEl("text", { x: 76, y: 109, "font-size": "7.8", fill: "#b91c1c" }, arrowsLayer);
      lblWarm2.textContent = "(less dense)";
      const lblCool = svgEl("text", { x: 224, y: 98, "text-anchor": "end", "font-size": "8.5", "font-weight": "700", fill: "#1d4ed8" }, arrowsLayer);
      lblCool.textContent = "Cool sinks";
      const lblCool2 = svgEl("text", { x: 224, y: 109, "text-anchor": "end", "font-size": "7.8", fill: "#1d4ed8" }, arrowsLayer);
      lblCool2.textContent = "(more dense)";

      // Heat source under bottom-left
      const convHeater = svgEl("rect", { x: 34, y: 175, width: 78, height: 14, rx: 4, fill: "#ef4444" }, svg);
      const convHeatText = svgEl("text", { x: 73, y: 199, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", fill: "#b91c1c" }, svg);
      const convCoolText = svgEl("text", { x: 230, y: 12, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", fill: "#1d4ed8" }, svg);

      const fluidLayer = svgEl("g", {}, svg);
      const fluidParticles = [];
      const N_FLUID = 30;
      for (let i = 0; i < N_FLUID; i++) {
        // Parameterize particles around a rounded convection loop
        const g = svgEl("g", {}, fluidLayer);
        const circ = svgEl("circle", { class: "th-atom", cx: 0, cy: 0, r: 5.5, fill: "#3b82f6" }, g);
        svgEl("circle", { class: "th-shine", cx: -1.8, cy: -1.8, r: 1.6 }, g);
        fluidParticles.push({
          g: g,
          circ: circ,
          u: i / N_FLUID, // loop progress 0..1
          lane: ((i % 3) - 1) * 12, // inner/middle/outer streamline
          jitter: i * 1.7,
        });
      }

      const metrics = el("div", { class: "th-tcard-metrics" }, card);
      const mWarm = el("span", { class: "th-metric-chip" }, metrics);
      const mCool = el("span", { class: "th-metric-chip" }, metrics);

      el("div", {
        class: "th-tcard-caption",
        text: "Heated fluid expands and becomes less dense, so it rises. Near the cool top it slows, packs closer (more dense), and sinks — driving a convection current.",
      }, card);

      function updateConvPreset() {
        const meta = CONVECTION_PRESET_META[state.convectionPreset] || CONVECTION_PRESET_META.beaker;
        chamberRect.setAttribute("fill", meta.bg);
        convHeatText.textContent = meta.heatLbl;
        convCoolText.textContent = meta.coolLbl;
      }
      updateConvPreset();

      preSel.addEventListener("change", function () {
        state.convectionPreset = preSel.value;
        updateConvPreset();
      });
      arrChk.addEventListener("change", function () {
        state.showArrows = arrChk.checked;
        arrowsLayer.setAttribute("opacity", state.showArrows ? "1" : "0");
      });
      arrowsLayer.setAttribute("opacity", state.showArrows ? "1" : "0");

      // Map loop parameter u in [0, 1) to (x, y, tempNorm)
      function loopPos(u, lane) {
        const w = (u % 1 + 1) % 1;
        const cx = 150, cy = 94;
        const rx = 96 + lane * 0.9;
        const ry = 54 + lane * 0.65;
        // Start bottom-left (rising clockwise: left up -> top right -> right down -> bottom left)
        const ang = Math.PI - w * Math.PI * 2;
        const x = cx + Math.cos(ang) * rx;
        const y = cy - Math.sin(ang) * ry;
        // Warmest on left-rising side (x small), coolest on right-sinking side
        const tempNorm = clamp(0.5 - Math.cos(ang) * 0.45 + Math.sin(ang) * 0.08, 0.05, 0.98);
        return { x: x, y: y, tempNorm: tempNorm };
      }

      resetters.push(function () {
        fluidParticles.forEach(function (fp, i) { fp.u = i / N_FLUID; });
      });

      steppers.push(function (dt) {
        const flowSpeed = state.heat * 0.11;
        convHeater.setAttribute("opacity", state.heat > 0 ? String(0.35 + state.heat * 0.22) : "0.18");

        fluidParticles.forEach(function (fp) {
          if (state.playing && state.heat > 0) {
            fp.u = (fp.u + dt * flowSpeed) % 1;
          }
          const pos = loopPos(fp.u, fp.lane);
          const thermalNorm = pos.tempNorm * (state.heat / 3);
          const jAmp = 0.6 + thermalNorm * 2.4;
          const jx = Math.sin(state.t * 10 + fp.jitter) * jAmp;
          const jy = Math.cos(state.t * 11 + fp.jitter) * jAmp;
          fp.g.setAttribute("transform", "translate(" + (pos.x + jx).toFixed(1) + "," + (pos.y + jy).toFixed(1) + ")");
          fp.circ.setAttribute("fill", heatColor(thermalNorm));
        });

        const warmT = Math.round(22 + state.heat * 24);
        const coolT = Math.round(20 + state.heat * 6);
        mWarm.textContent = "Rising column: " + warmT + " \u00B0C";
        mCool.textContent = "Sinking column: " + coolT + " \u00B0C";
      });
    }

    // ========================================================================
    // 3. RADIATION CARD
    // ========================================================================
    if (mechanisms.indexOf("radiation") !== -1) {
      const card = el("div", { class: "th-tcard" }, grid);
      const head = el("div", { class: "th-tcard-head" }, card);
      el("span", { class: "th-tcard-title", text: "3. Radiation" }, head);
      el("span", { class: "th-tcard-sub", text: "Infrared waves (no particles needed!)" }, head);

      const ctrl = el("div", { class: "th-tcard-controls" }, card);
      const btnAbs = el("button", { type: "button", class: "th-btn" + (state.radiationMode === "absorption" ? " th-btn-active" : ""), text: "Absorption" }, ctrl);
      const btnEmit = el("button", { type: "button", class: "th-btn" + (state.radiationMode === "emission" ? " th-btn-active" : ""), text: "Emission" }, ctrl);

      const svg = svgEl("svg", { class: "th-svg", viewBox: "0 0 300 205", role: "img", "aria-label": "Thermal radiation on dark versus shiny surfaces" }, card);

      // Vacuum space background
      svgEl("rect", { x: 8, y: 12, width: 284, height: 182, rx: 8, fill: "#0f172a" }, svg);
      svgEl("text", { x: 150, y: 27, "text-anchor": "middle", "font-size": "8.5", "font-weight": "700", fill: "#94a3b8" }, svg).textContent = "EMPTY SPACE / VACUUM (IR WAVES)";

      // Infrared Heat Lamp at top center (shown in absorption mode)
      const lampGroup = svgEl("g", {}, svg);
      svgEl("circle", { cx: 150, cy: 52, r: 15, fill: "#f97316", opacity: "0.28" }, lampGroup);
      const lampCore = svgEl("circle", { cx: 150, cy: 52, r: 9.5, fill: "#fb923c", stroke: "#fde047", "stroke-width": 1.8 }, lampGroup);
      svgEl("text", { x: 150, y: 55, "text-anchor": "middle", "font-size": "7.5", "font-weight": "700", fill: "#ffffff" }, lampGroup).textContent = "IR";

      // Matte Black surface (left) & Shiny Silver surface (right)
      const darkPlate = svgEl("rect", { x: 28, y: 122, width: 96, height: 52, rx: 6, fill: "#1e293b", stroke: "#64748b", "stroke-width": 1.8 }, svg);
      svgEl("text", { x: 76, y: 145, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#f8fafc" }, svg).textContent = "Matte Black";
      const darkSub = svgEl("text", { x: 76, y: 159, "text-anchor": "middle", "font-size": "8", fill: "#fca5a5" }, svg);

      // Shiny metallic gradient
      const rDefs = svgEl("defs", {}, svg);
      const gradId = "th-shiny-" + uid;
      const lg = svgEl("linearGradient", { id: gradId, x1: "0%", y1: "0%", x2: "100%", y2: "100%" }, rDefs);
      svgEl("stop", { offset: "0%", "stop-color": "#f8fafc" }, lg);
      svgEl("stop", { offset: "50%", "stop-color": "#cbd5e1" }, lg);
      svgEl("stop", { offset: "100%", "stop-color": "#94a3b8" }, lg);

      const shinyPlate = svgEl("rect", { x: 176, y: 122, width: 96, height: 52, rx: 6, fill: "url(#" + gradId + ")", stroke: "#e2e8f0", "stroke-width": 1.8 }, svg);
      svgEl("text", { x: 224, y: 145, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#0f172a" }, svg).textContent = "Shiny Silver";
      const shinySub = svgEl("text", { x: 224, y: 159, "text-anchor": "middle", "font-size": "8", fill: "#334155" }, svg);

      // Animated IR wave paths
      const wavesLayer = svgEl("g", {}, svg);
      const wavePaths = [];
      for (let w = 0; w < 6; w++) {
        wavePaths.push(svgEl("path", { fill: "none", "stroke-width": 2, "stroke-linecap": "round" }, wavesLayer));
      }

      let darkTemp = state.radiationMode === "emission" ? 90 : 22;
      let shinyTemp = state.radiationMode === "emission" ? 90 : 22;

      const metrics = el("div", { class: "th-tcard-metrics" }, card);
      const mDark = el("span", { class: "th-metric-chip" }, metrics);
      const mShiny = el("span", { class: "th-metric-chip" }, metrics);

      const radCaption = el("div", { class: "th-tcard-caption" }, card);

      function setRadMode(mode) {
        state.radiationMode = mode;
        btnAbs.classList.toggle("th-btn-active", mode === "absorption");
        btnEmit.classList.toggle("th-btn-active", mode === "emission");
        lampGroup.setAttribute("opacity", mode === "absorption" ? "1" : "0");
        if (mode === "absorption") {
          darkTemp = 22; shinyTemp = 22;
          darkSub.textContent = "Absorbs most IR";
          shinySub.textContent = "Reflects most IR";
          radCaption.textContent = "Infrared waves travel through empty space. Matte dark surfaces absorb IR rapidly, while shiny surfaces reflect most waves away.";
        } else {
          darkTemp = 90; shinyTemp = 90;
          darkSub.textContent = "Strong IR emitter";
          shinySub.textContent = "Weak IR emitter";
          radCaption.textContent = "Both canisters start at 90 \u00B0C. Matte dark surfaces are also the best emitters of infrared radiation, so they cool down much faster than shiny silver.";
        }
      }
      setRadMode(state.radiationMode);

      btnAbs.addEventListener("click", function () { setRadMode("absorption"); });
      btnEmit.addEventListener("click", function () { setRadMode("emission"); });

      function makeWavePath(x0, y0, x1, y1, phase, amp) {
        const steps = 18;
        const dx = x1 - x0, dy = y1 - y0;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        let d = "";
        for (let i = 0; i <= steps; i++) {
          const f = i / steps;
          const env = Math.sin(f * Math.PI);
          const s = Math.sin(f * Math.PI * 5 - phase) * amp * env;
          const px = x0 + dx * f + nx * s;
          const py = y0 + dy * f + ny * s;
          d += (i === 0 ? "M" : "L") + px.toFixed(1) + " " + py.toFixed(1);
        }
        return d;
      }

      resetters.push(function () {
        if (state.radiationMode === "absorption") { darkTemp = 22; shinyTemp = 22; }
        else { darkTemp = 90; shinyTemp = 90; }
      });

      steppers.push(function (dt) {
        const phase = state.t * (3.5 + state.heat * 2.2);
        const active = state.heat > 0 || state.radiationMode === "emission";

        if (state.playing) {
          if (state.radiationMode === "absorption") {
            const targetD = 22 + state.heat * 24;
            const targetS = 22 + state.heat * 7;
            darkTemp = lerp(darkTemp, targetD, dt * 0.45);
            shinyTemp = lerp(shinyTemp, targetS, dt * 0.25);
          } else {
            // Cooling by emission toward 22 C
            darkTemp = lerp(darkTemp, 22, dt * 0.32);
            shinyTemp = lerp(shinyTemp, 22, dt * 0.08);
          }
        }

        lampCore.setAttribute("opacity", state.heat > 0 ? String(0.4 + state.heat * 0.2) : "0.18");

        // Update wave rays
        if (state.radiationMode === "absorption") {
          const op = state.heat > 0 ? String(0.4 + state.heat * 0.2) : "0.1";
          // 2 rays from lamp into dark plate (absorbed)
          wavePaths[0].setAttribute("d", makeWavePath(142, 60, 62, 120, phase, 4.5));
          wavePaths[0].setAttribute("stroke", "#fb923c"); wavePaths[0].setAttribute("opacity", op);
          wavePaths[1].setAttribute("d", makeWavePath(146, 62, 92, 120, phase + 1.5, 4.5));
          wavePaths[1].setAttribute("stroke", "#ef4444"); wavePaths[1].setAttribute("opacity", op);
          // 2 rays from lamp to shiny plate
          wavePaths[2].setAttribute("d", makeWavePath(154, 62, 208, 120, phase, 4.5));
          wavePaths[2].setAttribute("stroke", "#fb923c"); wavePaths[2].setAttribute("opacity", op);
          wavePaths[3].setAttribute("d", makeWavePath(158, 60, 238, 120, phase + 1.5, 4.5));
          wavePaths[3].setAttribute("stroke", "#ef4444"); wavePaths[3].setAttribute("opacity", op);
          // 2 reflected rays bouncing off shiny plate!
          wavePaths[4].setAttribute("d", makeWavePath(208, 120, 268, 56, phase, 3.8));
          wavePaths[4].setAttribute("stroke", "#fde047"); wavePaths[4].setAttribute("opacity", op);
          wavePaths[5].setAttribute("d", makeWavePath(238, 120, 286, 72, phase + 1.5, 3.8));
          wavePaths[5].setAttribute("stroke", "#fde047"); wavePaths[5].setAttribute("opacity", op);
        } else {
          // Emission mode: strong rays leaving dark plate, faint ray leaving shiny plate
          const darkOp = clamp((darkTemp - 22) / 68, 0.1, 1).toFixed(2);
          const shinyOp = (clamp((shinyTemp - 22) / 68, 0.1, 1) * 0.45).toFixed(2);
          wavePaths[0].setAttribute("d", makeWavePath(54, 120, 34, 48, phase, 4.5));
          wavePaths[0].setAttribute("stroke", "#ef4444"); wavePaths[0].setAttribute("opacity", darkOp);
          wavePaths[1].setAttribute("d", makeWavePath(76, 120, 76, 44, phase + 1.1, 4.5));
          wavePaths[1].setAttribute("stroke", "#f97316"); wavePaths[1].setAttribute("opacity", darkOp);
          wavePaths[2].setAttribute("d", makeWavePath(98, 120, 118, 48, phase + 2.2, 4.5));
          wavePaths[2].setAttribute("stroke", "#ef4444"); wavePaths[2].setAttribute("opacity", darkOp);
          wavePaths[3].setAttribute("d", makeWavePath(224, 120, 224, 58, phase, 3.2));
          wavePaths[3].setAttribute("stroke", "#94a3b8"); wavePaths[3].setAttribute("opacity", shinyOp);
          wavePaths[4].setAttribute("opacity", "0");
          wavePaths[5].setAttribute("opacity", "0");
        }

        // Glow border on dark plate as it heats
        const dNorm = clamp((darkTemp - 22) / 72, 0, 1);
        darkPlate.setAttribute("stroke", active ? heatColor(dNorm) : "#64748b");
        shinyPlate.setAttribute("stroke", "#e2e8f0");

        mDark.textContent = "Matte Black: " + Math.round(darkTemp) + " \u00B0C";
        mShiny.textContent = "Shiny Silver: " + Math.round(shinyTemp) + " \u00B0C";
      });
    }

    resetBtn.addEventListener("click", function () {
      resetters.forEach(function (fn) { fn(); });
    });

    function step(dt) {
      if (state.playing) state.t += dt;
      steppers.forEach(function (fn) { fn(dt); });
    }

    return { root: root, step: step };
  }

  // ==========================================================================
  // Student Activity Helpers & 5 Challenge Tasks
  // ==========================================================================

  function notifyGroup(root, how, correct) {
    root.dispatchEvent(new CustomEvent("activitygroup:complete", {
      bubbles: true,
      detail: { how: how, correct: Boolean(correct), activity: "thermal" },
    }));
  }

  function shuffleCopy(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  // Reusable compact animated AtomCore particle chamber for challenge tasks
  function createMiniChamber(parent, kit) {
    const W = 240, H = 172;
    const BL = 12, BT = 10, BR = 228, BB = 160;
    const svg = svgEl("svg", {
      class: "th-svg",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": "Animated particle chamber",
    }, parent);
    const bg = svgEl("rect", {
      x: BL, y: BT, width: BR - BL, height: BB - BT,
      rx: 6, fill: "#f8fafc", stroke: "#334155", "stroke-width": 2.2,
    }, svg);
    const liqTint = svgEl("rect", {
      x: BL + 1.5, y: 90, width: BR - BL - 3, height: BB - 91.5,
      rx: 4, fill: "#dbeafe", opacity: "0",
    }, svg);
    const layer = svgEl("g", {}, svg);

    let particles = [];
    let phaseTime = 0;

    function loadSpecies(speciesKey) {
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      const sp = (kit && kit.SPECIES[speciesKey]) ? speciesKey : "Custom";
      const isMono = kit && kit.atomCount(sp) === 1;
      const isBig = sp === "C2H5OH" || sp === "Wax";
      const count = isMono ? 18 : (isBig ? 12 : 15);
      const cols = isMono ? 6 : (isBig ? 4 : 5);
      const unit = isMono ? 7.8 : (isBig ? 5.6 : 6.8);
      const shape = kit ? kit.shapeOf(sp, { unit: unit, equal: false, minRel: 0.62, spread: false }) : { atoms: [{ el: "X", x: 0, y: 0, r: 7 }], reach: 7 };
      const sx = Math.max(shape.reach * 2.0, isBig ? 34 : 26);
      const sy = Math.max(shape.reach * 1.8, isBig ? 24 : 20);
      const rnd = window.AtomCore ? window.AtomCore.makeRandom(77) : Math.random;
      particles = [];

      for (let i = 0; i < count; i++) {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const inRow = Math.min(cols, count - row * cols);
        const rowW = (inRow - 1) * sx;
        const hx = clamp((BL + BR) / 2 - rowW / 2 + col * sx, BL + 14, BR - 14);
        const hy = BB - 14 - row * sy;
        const g = svgEl("g", {}, layer);
        shape.atoms.forEach(function (atom) {
          const info = kit ? kit.ELEMENTS[atom.el] : { fill: "#6366f1", particle: true };
          if (window.AtomCore) {
            window.AtomCore.paintAtom(g, atom, {
              prefix: "th", fill: info.fill, rawFill: info.fill, grey: false,
              symbols: false, particle: Boolean(info.particle), isDark: kit.isDarkFill,
            });
          } else {
            svgEl("circle", { class: "th-atom", cx: atom.x, cy: atom.y, r: atom.r, fill: "#6366f1" }, g);
          }
        });
        const ang = (typeof rnd === "function" ? rnd() : Math.random()) * Math.PI * 2;
        particles.push({
          g: g, hx: hx, hy: hy, x: hx, y: hy,
          vx: Math.cos(ang) * 42, vy: Math.sin(ang) * 42,
          rot: 0, vrot: ((typeof rnd === "function" ? rnd() : Math.random()) - 0.5) * 110,
          off: i * 1.37,
          radius: Math.max(6, shape.reach * 0.85),
          meltThresh: 1 - ((row * cols + col + 0.5) / count),
          boilThresh: ((i * 5 + 2) % count + 0.5) / count,
        });
      }
    }

    function step(dt, st) {
      phaseTime += dt;
      const spdScale = 0.4 + (st.kePct / 100) * 1.8;
      const vibAmp = 0.9 + (st.kePct / 100) * 3.8;
      const vibFreq = 11 + (st.kePct / 100) * 17;
      const liqTop = BT + 72;

      const liqVis = st.phase === "liquid" ? 0.4 : st.phase === "melting" ? st.meltFrac * 0.35 : st.phase === "boiling" ? (1 - st.boilFrac) * 0.35 : 0;
      liqTint.setAttribute("opacity", liqVis.toFixed(2));
      bg.setAttribute("fill", st.phase === "gas" ? "#fff7ed" : "#f8fafc");

      particles.forEach(function (p) {
        const isSolid = st.phase === "solid" || (st.phase === "melting" && p.meltThresh > st.meltFrac);
        const isGas = st.phase === "gas" || (st.phase === "boiling" && p.boilThresh < st.boilFrac);
        if (isSolid) {
          p.x = lerp(p.x, p.hx, Math.min(1, dt * 10));
          p.y = lerp(p.y, p.hy, Math.min(1, dt * 10));
          const jx = Math.sin(phaseTime * vibFreq + p.off) * vibAmp;
          const jy = Math.cos(phaseTime * vibFreq * 1.13 + p.off) * vibAmp;
          p.g.setAttribute("transform", "translate(" + (p.x + jx).toFixed(1) + "," + (p.y + jy).toFixed(1) + ")");
        } else if (isGas) {
          const tspd = 70 * spdScale;
          const cspd = Math.hypot(p.vx, p.vy) || 1;
          p.vx = (p.vx / cspd) * lerp(cspd, tspd, dt * 4);
          p.vy = (p.vy / cspd) * lerp(cspd, tspd, dt * 4);
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt * spdScale;
          if (p.x < BL + p.radius) { p.x = BL + p.radius; p.vx = Math.abs(p.vx); }
          if (p.x > BR - p.radius) { p.x = BR - p.radius; p.vx = -Math.abs(p.vx); }
          if (p.y < BT + p.radius) { p.y = BT + p.radius; p.vy = Math.abs(p.vy); }
          if (p.y > BB - p.radius) { p.y = BB - p.radius; p.vy = -Math.abs(p.vy); }
          p.g.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ") rotate(" + (p.rot % 360).toFixed(1) + ")");
        } else {
          p.vy += 38 * dt;
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vrot * dt * 0.45 * spdScale;
          if (p.x < BL + p.radius) { p.x = BL + p.radius; p.vx = Math.abs(p.vx) * 0.9; }
          if (p.x > BR - p.radius) { p.x = BR - p.radius; p.vx = -Math.abs(p.vx) * 0.9; }
          if (p.y < liqTop + p.radius) { p.y = liqTop + p.radius; p.vy = Math.abs(p.vy) * 0.7; }
          if (p.y > BB - p.radius) { p.y = BB - p.radius; p.vy = -Math.abs(p.vy) * 0.65 - 7; }
          p.g.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ") rotate(" + (p.rot % 360).toFixed(1) + ")");
        }
      });
    }

    return { svg: svg, loadSpecies: loadSpecies, step: step };
  }

  // --------------------------------------------------------------------------
  // Task 1: Predict-Observe-Explain (POE) on Slopes & Plateaus
  // --------------------------------------------------------------------------
  function buildPredictChallenge(container, block, config, kit) {
    const root = el("div", {}, container);
    const cases = config.shuffle ? shuffleCopy(config.cases || []) : (config.cases || []).slice();
    const solved = new Set();
    let idx = 0;
    let curProgress = 21;
    let testing = false;
    let revealed = false;
    const picks = { temp: null, ke: null, pe: null };

    const caseBar = el("div", { class: "th-case-bar" }, root);
    const casePills = cases.map(function (c, i) {
      const b = el("button", { type: "button", class: "th-case-pill", text: (i + 1) + ". " + c.label }, caseBar);
      b.addEventListener("click", function () { loadCase(i); });
      return b;
    });

    const promptBox = el("div", { class: "th-prompt-box" }, root);
    const grid = el("div", { class: "th-activity-grid" }, root);

    // Left: Live particle chamber + mini thermometer & KE/PE readout
    const leftCard = el("div", { class: "th-card" }, grid);
    const leftHead = el("div", { class: "th-card-head" }, leftCard);
    el("span", { class: "th-panel-title", text: "Chamber Observation" }, leftHead);
    const tempBadge = el("span", { class: "th-temp-pill" }, leftHead);
    const chamber = createMiniChamber(leftCard, kit);

    // Mini KE / PE bars (shown during/after test)
    const meterWrap = el("div", { class: "th-energy-box", style: "grid-template-columns:1fr;margin-top:0.45rem;" }, leftCard);
    const keHead = el("div", { class: "th-meter-head" }, meterWrap);
    el("span", { text: "Kinetic Energy (Speed)" }, keHead);
    const keVal = el("span", { class: "th-meter-trend", text: "Predict first" }, keHead);
    const keFill = el("div", { class: "th-meter-fill th-meter-ke", style: "width:28%" }, el("div", { class: "th-meter-track" }, meterWrap));

    const peHead = el("div", { class: "th-meter-head", style: "margin-top:0.25rem;" }, meterWrap);
    el("span", { text: "Potential Energy (Bonds)" }, peHead);
    const peVal = el("span", { class: "th-meter-trend", text: "Predict first" }, peHead);
    const peFill = el("div", { class: "th-meter-fill th-meter-pe", style: "width:15%" }, el("div", { class: "th-meter-track" }, meterWrap));

    // Right: Prediction controls
    const rightCard = el("div", { class: "th-card" }, grid);
    el("div", { class: "th-panel-title", text: "Step 1: Lock In Your Prediction", style: "margin-bottom:0.45rem;" }, rightCard);

    const qDefs = [
      { key: "temp", label: "Temperature on thermometer:", opts: [["dropping", "Drops \u2193"], ["constant", "Stays constant \u2192"], ["rising", "Rises \u2191"]] },
      { key: "ke",   label: "Average Particle Speed (Kinetic Energy):", opts: [["decreasing", "Decreases \u2193"], ["constant", "Stays constant \u2192"], ["increasing", "Increases \u2191"]] },
      { key: "pe",   label: "Bonds / Spacing (Potential Energy):", opts: [["decreasing", "Decreases (bonds form)"], ["constant", "Stays steady"], ["increasing", "Increases (bonds break)"]] },
    ];

    const btnMap = {};
    qDefs.forEach(function (q) {
      const grp = el("div", { class: "th-q-group" }, rightCard);
      el("div", { class: "th-q-label", text: q.label }, grp);
      const row = el("div", { class: "th-choice-row" }, grp);
      btnMap[q.key] = q.opts.map(function (o) {
        const b = el("button", { type: "button", class: "th-choice-btn", text: o[1] }, row);
        b.dataset.val = o[0];
        b.addEventListener("click", function () {
          if (testing) return;
          picks[q.key] = o[0];
          btnMap[q.key].forEach(function (x) {
            x.classList.remove("th-correct", "th-incorrect");
            x.classList.toggle("th-selected", x === b);
          });
        });
        return b;
      });
    });

    const actBar = el("div", { class: "th-action-bar" }, rightCard);
    const testBtn = el("button", { type: "button", class: "th-btn th-btn-primary", text: "Test Prediction \u25B6" }, actBar);
    const hintBtn = !config.noHints ? el("button", { type: "button", class: "th-btn", text: "Hint" }, actBar) : null;
    const solBtn = !config.noSolution ? el("button", { type: "button", class: "th-btn", text: "Show Answer" }, actBar) : null;
    const nextBtn = el("button", { type: "button", class: "th-btn", text: "Next \u2192", style: "display:none" }, actBar);

    const fb = el("div", { class: "th-feedback" }, rightCard);

    function currentCase() { return cases[idx]; }
    function currentSub() {
      const c = currentCase();
      return (config.caseSubstances && config.caseSubstances[c.substance]) || config.substances[0];
    }

    function updateCasePills() {
      casePills.forEach(function (p, i) {
        p.classList.toggle("th-active", i === idx);
        p.classList.toggle("th-solved", solved.has(i));
        p.textContent = (solved.has(i) ? "\u2713 " : (i + 1) + ". ") + cases[i].label;
      });
    }

    function loadCase(i) {
      idx = i;
      const c = currentCase();
      curProgress = c.startProgress;
      testing = false;
      revealed = false;
      picks.temp = null; picks.ke = null; picks.pe = null;
      promptBox.textContent = c.prompt;
      chamber.loadSpecies(currentSub().species);
      Object.keys(btnMap).forEach(function (k) {
        btnMap[k].forEach(function (b) { b.classList.remove("th-selected", "th-correct", "th-incorrect"); });
      });
      fb.textContent = ""; fb.className = "th-feedback";
      keVal.textContent = "Predict first"; keVal.className = "th-meter-trend";
      peVal.textContent = "Predict first"; peVal.className = "th-meter-trend";
      nextBtn.style.display = "none";
      testBtn.disabled = false;
      updateCasePills();
    }

    function evaluatePrediction(showAsSolution) {
      const c = currentCase();
      revealed = true;
      let allRight = true;
      ["temp", "ke", "pe"].forEach(function (k) {
        const expected = c[k];
        const chosen = picks[k];
        if (chosen !== expected) allRight = false;
        btnMap[k].forEach(function (b) {
          b.classList.remove("th-selected", "th-correct", "th-incorrect");
          if (showAsSolution && b.dataset.val === expected) b.classList.add("th-correct");
          else if (b.dataset.val === chosen) b.classList.add(chosen === expected ? "th-correct" : "th-incorrect");
        });
      });

      if (showAsSolution) {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Answer: " + c.explanation;
      } else if (allRight) {
        solved.add(idx);
        fb.className = "th-feedback th-fb-right";
        fb.textContent = "Spot on! " + c.explanation;
        if (idx < cases.length - 1) nextBtn.style.display = "";
        if (solved.size === cases.length) {
          block.classList.add("th-right");
          notifyGroup(block, "check", true);
        }
      } else {
        fb.className = "th-feedback th-fb-wrong";
        fb.textContent = "Compare your prediction with what just happened in the chamber! " + c.explanation;
      }
      updateCasePills();
    }

    testBtn.addEventListener("click", function () {
      if (!picks.temp || !picks.ke || !picks.pe) {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Choose an answer for all three rows (Temperature, Kinetic Energy, and Potential Energy) before testing.";
        return;
      }
      const c = currentCase();
      curProgress = c.startProgress;
      testing = true;
      testBtn.disabled = true;
      fb.className = "th-feedback";
      fb.textContent = "Running chamber... watch the thermometer and energy bars!";
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Hint: " + currentCase().hint;
      });
    }
    if (solBtn) {
      solBtn.addEventListener("click", function () {
        testing = false;
        curProgress = currentCase().endProgress;
        evaluatePrediction(true);
        notifyGroup(block, "answer", false);
      });
    }
    nextBtn.addEventListener("click", function () {
      if (idx < cases.length - 1) loadCase(idx + 1);
    });

    loadCase(0);

    return {
      step: function (dt) {
        const c = currentCase();
        const sub = currentSub();
        if (testing) {
          const dir = c.endProgress >= c.startProgress ? 1 : -1;
          curProgress += dir * dt * 6.5;
          if ((dir > 0 && curProgress >= c.endProgress) || (dir < 0 && curProgress <= c.endProgress)) {
            curProgress = c.endProgress;
            testing = false;
            testBtn.disabled = false;
            evaluatePrediction(false);
          }
        }
        const st = evaluateCurve(sub, curProgress, c.direction);
        tempBadge.textContent = formatTemp(st.temp);
        keFill.style.width = st.kePct.toFixed(1) + "%";
        peFill.style.width = st.pePct.toFixed(1) + "%";
        if (testing || revealed) {
          keVal.textContent = st.isPlateau ? "Constant" : (c.heat > 0 ? "Rising \u2191" : "Falling \u2193");
          peVal.textContent = st.isPlateau ? (c.heat > 0 ? "Rising \u2191" : "Falling \u2193") : "Steady";
        }
        chamber.step(dt, st);
      },
    };
  }

  // --------------------------------------------------------------------------
  // Task 2: Mystery Substance Detective (Unlabelled Curve + Data Table)
  // --------------------------------------------------------------------------
  function buildIdentifyChallenge(container, block, config, kit, uid) {
    const root = el("div", {}, container);
    const mysteries = config.shuffle ? shuffleCopy(config.substances || []) : (config.substances || []).slice();
    const refTable = config.referenceTable || mysteries;
    const solved = new Set();
    let idx = 0;
    let progress = 12;
    let pickedKey = null;

    const letters = "ABCDEFGH";
    const caseBar = el("div", { class: "th-case-bar" }, root);
    const pills = mysteries.map(function (m, i) {
      const b = el("button", { type: "button", class: "th-case-pill", text: "Mystery " + letters[i] }, caseBar);
      b.addEventListener("click", function () { loadMystery(i); });
      return b;
    });

    const grid = el("div", { class: "th-activity-grid" }, root);

    // Left: Unlabelled curve + scrubber + live particle chamber
    const leftCard = el("div", { class: "th-card" }, grid);
    const lHead = el("div", { class: "th-card-head" }, leftCard);
    const mTitle = el("span", { class: "th-panel-title", text: "Mystery Substance A" }, lHead);
    const readouts = el("div", { class: "th-readouts" }, lHead);
    const phasePill = el("span", { class: "th-badge" }, readouts);
    const tempPill = el("span", { class: "th-temp-pill" }, readouts);

    const GW = 340, GH = 165, GL = 48, GR = 12, GT = 14, GB = 26;
    const gSvg = svgEl("svg", { class: "th-svg th-graph-svg", viewBox: "0 0 " + GW + " " + GH, role: "img", "aria-label": "Unlabelled heating curve" }, leftCard);
    const gStatic = svgEl("g", {}, gSvg);
    const gMark = svgEl("g", {}, gSvg);
    const mDot = svgEl("circle", { r: 5, fill: "#4f46e5", stroke: "#ffffff", "stroke-width": 2 }, gMark);

    const scrubWrap = el("div", { class: "th-slider-wrap", style: "margin:0.45rem 0;" }, leftCard);
    el("label", { class: "th-slider-label", for: "th-id-scrub-" + uid, text: "Scrub Curve" }, scrubWrap);
    const scrub = el("input", { type: "range", id: "th-id-scrub-" + uid, class: "th-range", min: "0", max: "100", step: "0.5", value: "12" }, scrubWrap);
    scrub.addEventListener("input", function () { progress = parseFloat(scrub.value); syncMarker(); });

    const chamber = createMiniChamber(leftCard, kit);

    // Right: Reference data table + choice buttons
    const rightCard = el("div", { class: "th-card" }, grid);
    el("div", { class: "th-panel-title", text: "Reference Data Table", style: "margin-bottom:0.35rem;" }, rightCard);

    const tbl = el("table", { class: "th-ref-table" }, rightCard);
    const thead = el("thead", {}, tbl);
    const trH = el("tr", {}, thead);
    ["Substance", "Melting Pt", "Boiling Pt"].forEach(function (h) { el("th", { text: h }, trH); });
    const tbody = el("tbody", {}, tbl);
    const refRows = {};
    refTable.forEach(function (s) {
      const tr = el("tr", {}, tbody);
      el("td", { text: s.name + " (" + formatFormula(s.formula) + ")" }, tr);
      el("td", { text: formatTemp(s.mp) }, tr);
      el("td", { text: formatTemp(s.bp) }, tr);
      refRows[s.key] = tr;
    });

    el("div", { class: "th-q-label", text: "Which substance matches this curve?" }, rightCard);
    const choiceRow = el("div", { class: "th-choice-row" }, rightCard);
    const choiceBtns = refTable.map(function (s) {
      const b = el("button", { type: "button", class: "th-choice-btn", text: s.name }, choiceRow);
      b.dataset.key = s.key;
      b.addEventListener("click", function () {
        pickedKey = s.key;
        choiceBtns.forEach(function (x) {
          x.classList.remove("th-correct", "th-incorrect");
          x.classList.toggle("th-selected", x === b);
        });
      });
      return b;
    });

    const actBar = el("div", { class: "th-action-bar" }, rightCard);
    const checkBtn = el("button", { type: "button", class: "th-btn th-btn-primary", text: "Check Identity" }, actBar);
    const hintBtn = !config.noHints ? el("button", { type: "button", class: "th-btn", text: "Hint" }, actBar) : null;
    const solBtn = !config.noSolution ? el("button", { type: "button", class: "th-btn", text: "Show Answer" }, actBar) : null;
    const nextBtn = el("button", { type: "button", class: "th-btn", text: "Next \u2192", style: "display:none" }, actBar);
    const fb = el("div", { class: "th-feedback" }, rightCard);

    function gx(p) { return GL + (p / 100) * (GW - GL - GR); }
    function gy(sub, t) { return (GH - GB) - clamp((t - sub.minTemp) / (sub.maxTemp - sub.minTemp), 0, 1) * (GH - GT - GB); }

    function drawMysteryGraph() {
      while (gStatic.firstChild) gStatic.removeChild(gStatic.firstChild);
      const sub = mysteries[idx];
      svgEl("line", { x1: GL, y1: GT, x2: GL, y2: GH - GB, stroke: "#334155", "stroke-width": 1.6 }, gStatic);
      svgEl("line", { x1: GL, y1: GH - GB, x2: GW - GR, y2: GH - GB, stroke: "#334155", "stroke-width": 1.6 }, gStatic);
      [sub.minTemp, sub.mp, sub.bp, sub.maxTemp].forEach(function (t) {
        const y = gy(sub, t);
        if (t === sub.mp || t === sub.bp) {
          svgEl("line", { x1: GL, y1: y.toFixed(1), x2: GW - GR, y2: y.toFixed(1), stroke: "#94a3b8", "stroke-width": 1, "stroke-dasharray": "3,3" }, gStatic);
        }
        const lb = svgEl("text", { x: GL - 5, y: (y + 3).toFixed(1), "text-anchor": "end", "font-size": "8", "font-weight": "700", fill: "#475569" }, gStatic);
        lb.textContent = formatTemp(t);
      });
      const pts = [[0, sub.minTemp], [SEG.SOLID_END, sub.mp], [SEG.MELT_END, sub.mp], [SEG.LIQ_END, sub.bp], [SEG.BOIL_END, sub.bp], [100, sub.maxTemp]];
      const d = pts.map(function (pt, k) { return (k === 0 ? "M" : "L") + gx(pt[0]).toFixed(1) + " " + gy(sub, pt[1]).toFixed(1); }).join(" ");
      svgEl("path", { d: d, fill: "none", stroke: "#1e293b", "stroke-width": 2.6 }, gStatic);
    }

    function syncMarker() {
      const sub = mysteries[idx];
      const st = evaluateCurve(sub, progress, "heating");
      mDot.setAttribute("cx", gx(progress).toFixed(1));
      mDot.setAttribute("cy", gy(sub, st.temp).toFixed(1));
      phasePill.textContent = st.phaseLabel;
      phasePill.className = "th-badge th-badge-" + st.phase;
      tempPill.textContent = formatTemp(st.temp);
    }

    function updatePills() {
      pills.forEach(function (p, i) {
        p.classList.toggle("th-active", i === idx);
        p.classList.toggle("th-solved", solved.has(i));
        p.textContent = solved.has(i) ? "\u2713 " + mysteries[i].name : "Mystery " + letters[i];
      });
    }

    function loadMystery(i) {
      idx = i;
      pickedKey = null;
      progress = 12;
      scrub.value = "12";
      mTitle.textContent = solved.has(i) ? mysteries[i].name + " (" + formatFormula(mysteries[i].formula) + ")" : "Mystery Substance " + letters[i];
      chamber.loadSpecies(mysteries[i].species);
      choiceBtns.forEach(function (b) { b.classList.remove("th-selected", "th-correct", "th-incorrect"); });
      Object.keys(refRows).forEach(function (k) { refRows[k].classList.remove("th-ref-match"); });
      fb.textContent = ""; fb.className = "th-feedback";
      nextBtn.style.display = "none";
      drawMysteryGraph();
      syncMarker();
      updatePills();
    }

    checkBtn.addEventListener("click", function () {
      const sub = mysteries[idx];
      if (!pickedKey) {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Scrub onto the two flat plateaus to read the melting & boiling points, then select a substance.";
        return;
      }
      const ok = pickedKey === sub.key;
      choiceBtns.forEach(function (b) {
        b.classList.remove("th-selected", "th-correct", "th-incorrect");
        if (b.dataset.key === pickedKey) b.classList.add(ok ? "th-correct" : "th-incorrect");
      });
      if (ok) {
        solved.add(idx);
        mTitle.textContent = sub.name + " (" + formatFormula(sub.formula) + ")";
        if (refRows[sub.key]) refRows[sub.key].classList.add("th-ref-match");
        fb.className = "th-feedback th-fb-right";
        fb.textContent = "Correct! Melting point " + formatTemp(sub.mp) + " and boiling point " + formatTemp(sub.bp) + " uniquely identify " + sub.name + ". " + sub.note;
        if (idx < mysteries.length - 1) nextBtn.style.display = "";
        if (solved.size === mysteries.length) {
          block.classList.add("th-right");
          notifyGroup(block, "check", true);
        }
        updatePills();
      } else {
        fb.className = "th-feedback th-fb-wrong";
        fb.textContent = "Not quite — scrub onto the lower plateau (melting point) and upper plateau (boiling point) and compare with the data table.";
      }
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        const sub = mysteries[idx];
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Hint: Look at the lower flat plateau (" + formatTemp(sub.mp) + ") — that's the melting point!";
      });
    }
    if (solBtn) {
      solBtn.addEventListener("click", function () {
        const sub = mysteries[idx];
        choiceBtns.forEach(function (b) {
          b.classList.remove("th-selected", "th-incorrect");
          if (b.dataset.key === sub.key) b.classList.add("th-correct");
        });
        if (refRows[sub.key]) refRows[sub.key].classList.add("th-ref-match");
        mTitle.textContent = sub.name + " (" + formatFormula(sub.formula) + ")";
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Answer: " + sub.name + " (MP " + formatTemp(sub.mp) + ", BP " + formatTemp(sub.bp) + "). " + sub.note;
        notifyGroup(block, "answer", false);
      });
    }
    nextBtn.addEventListener("click", function () { if (idx < mysteries.length - 1) loadMystery(idx + 1); });

    loadMystery(0);

    return {
      step: function (dt) {
        const st = evaluateCurve(mysteries[idx], progress, "heating");
        chamber.step(dt, st);
      },
    };
  }

  // --------------------------------------------------------------------------
  // Task 3: Label the Curve (States/Processes OR KE vs PE)
  // --------------------------------------------------------------------------
  function buildLabelChallenge(container, block, config, kit) {
    const root = el("div", {}, container);
    const sub = config.substances[0];
    const cooling = config.direction === "cooling";
    const focus = config.labelFocus || "states"; // "states" or "energy"

    const segDefs = cooling
      ? [
          { letter: "A", p: 92, state: "gas",     energy: "ke" },
          { letter: "B", p: 72, state: "boiling", energy: "pe" },
          { letter: "C", p: 50, state: "liquid",  energy: "ke" },
          { letter: "D", p: 29, state: "melting", energy: "pe" },
          { letter: "E", p: 8,  state: "solid",   energy: "ke" },
        ]
      : [
          { letter: "A", p: 8,  state: "solid",   energy: "ke" },
          { letter: "B", p: 29, state: "melting", energy: "pe" },
          { letter: "C", p: 50, state: "liquid",  energy: "ke" },
          { letter: "D", p: 72, state: "boiling", energy: "pe" },
          { letter: "E", p: 92, state: "gas",     energy: "ke" },
        ];

    const options = focus === "energy"
      ? [
          { val: "ke", label: cooling ? "KE decreasing (Temp drops)" : "KE increasing (Temp rises)" },
          { val: "pe", label: cooling ? "PE decreasing (Bonds form)" : "PE increasing (Bonds break)" },
        ]
      : [
          { val: "solid",   label: "Solid" },
          { val: "melting", label: cooling ? "Freezing (Plateau)" : "Melting (Plateau)" },
          { val: "liquid",  label: "Liquid" },
          { val: "boiling", label: cooling ? "Condensing (Plateau)" : "Boiling (Plateau)" },
          { val: "gas",     label: "Gas" },
        ];

    let activeSeg = 0;

    const grid = el("div", { class: "th-curve-grid" }, root);

    // Left: Live particle chamber for the selected segment
    const leftCard = el("div", { class: "th-card" }, grid);
    const lHead = el("div", { class: "th-card-head" }, leftCard);
    const segHeading = el("span", { class: "th-panel-title", text: "Particles in Region A" }, lHead);
    const tempPill = el("span", { class: "th-temp-pill" }, lHead);
    const chamber = createMiniChamber(leftCard, kit);
    chamber.loadSpecies(sub.species);

    // Right: Clickable A-E curve SVG
    const rightCard = el("div", { class: "th-card" }, grid);
    el("div", { class: "th-panel-title", text: (cooling ? "Cooling" : "Heating") + " Curve — Click A–E to Inspect", style: "margin-bottom:0.35rem;" }, rightCard);

    const GW = 400, GH = 185, GL = 48, GR = 14, GT = 18, GB = 28;
    const gSvg = svgEl("svg", { class: "th-svg", viewBox: "0 0 " + GW + " " + GH, role: "img", "aria-label": "Label the curve diagram" }, rightCard);

    function gx(p) {
      const f = cooling ? (100 - p) / 100 : p / 100;
      return GL + f * (GW - GL - GR);
    }
    function gy(t) { return (GH - GB) - clamp((t - sub.minTemp) / (sub.maxTemp - sub.minTemp), 0, 1) * (GH - GT - GB); }

    svgEl("line", { x1: GL, y1: GT, x2: GL, y2: GH - GB, stroke: "#334155", "stroke-width": 1.6 }, gSvg);
    svgEl("line", { x1: GL, y1: GH - GB, x2: GW - GR, y2: GH - GB, stroke: "#334155", "stroke-width": 1.6 }, gSvg);
    const pts = [[0, sub.minTemp], [SEG.SOLID_END, sub.mp], [SEG.MELT_END, sub.mp], [SEG.LIQ_END, sub.bp], [SEG.BOIL_END, sub.bp], [100, sub.maxTemp]];
    if (cooling) pts.reverse();
    const d = pts.map(function (pt, k) { return (k === 0 ? "M" : "L") + gx(pt[0]).toFixed(1) + " " + gy(pt[1]).toFixed(1); }).join(" ");
    svgEl("path", { d: d, fill: "none", stroke: "#1e293b", "stroke-width": 2.8 }, gSvg);

    const badgeCircles = [];
    segDefs.forEach(function (sd, i) {
      const st = evaluateCurve(sub, sd.p, config.direction);
      const cx = gx(sd.p), cy = gy(st.temp);
      const grp = svgEl("g", { style: "cursor:pointer" }, gSvg);
      const c = svgEl("circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 12, fill: i === 0 ? "#4f46e5" : "#64748b", stroke: "#ffffff", "stroke-width": 2 }, grp);
      const tx = svgEl("text", { x: cx.toFixed(1), y: (cy + 3.5).toFixed(1), "text-anchor": "middle", "font-size": "10", "font-weight": "700", fill: "#ffffff" }, grp);
      tx.textContent = sd.letter;
      grp.addEventListener("click", function () { selectSeg(i); });
      badgeCircles.push(c);
    });

    // 5 label cards below
    const cardsRow = el("div", { class: "th-label-cards" }, root);
    const segCards = [];
    const segSelects = [];
    segDefs.forEach(function (sd, i) {
      const card = el("div", { class: "th-seg-card" + (i === 0 ? " th-active" : "") }, cardsRow);
      const hd = el("div", { class: "th-seg-head" }, card);
      el("span", { class: "th-seg-badge", text: sd.letter }, hd);
      el("span", { text: "Region " + sd.letter }, hd);
      const sel = el("select", { class: "th-seg-select", "aria-label": "Label for region " + sd.letter }, card);
      el("option", { value: "", text: "Choose..." }, sel);
      options.forEach(function (o) { el("option", { value: o.val, text: o.label }, sel); });
      card.addEventListener("click", function () { selectSeg(i); });
      sel.addEventListener("focus", function () { selectSeg(i); });
      sel.addEventListener("change", function () { card.classList.remove("th-correct", "th-incorrect"); });
      segCards.push(card);
      segSelects.push(sel);
    });

    const actBar = el("div", { class: "th-action-bar" }, root);
    const checkBtn = el("button", { type: "button", class: "th-btn th-btn-primary", text: "Check Labels" }, actBar);
    const hintBtn = !config.noHints ? el("button", { type: "button", class: "th-btn", text: "Hint" }, actBar) : null;
    const solBtn = !config.noSolution ? el("button", { type: "button", class: "th-btn", text: "Show Answer" }, actBar) : null;
    const fb = el("div", { class: "th-feedback" }, root);

    function selectSeg(i) {
      activeSeg = i;
      segHeading.textContent = "Particles in Region " + segDefs[i].letter;
      const st = evaluateCurve(sub, segDefs[i].p, config.direction);
      tempPill.textContent = formatTemp(st.temp);
      segCards.forEach(function (c, k) { c.classList.toggle("th-active", k === i); });
      badgeCircles.forEach(function (c, k) { c.setAttribute("fill", k === i ? "#4f46e5" : "#64748b"); });
    }

    checkBtn.addEventListener("click", function () {
      let rightCount = 0;
      segDefs.forEach(function (sd, i) {
        const expected = focus === "energy" ? sd.energy : sd.state;
        const ok = segSelects[i].value === expected;
        if (ok) rightCount++;
        segCards[i].classList.remove("th-correct", "th-incorrect");
        segCards[i].classList.add(ok ? "th-correct" : "th-incorrect");
      });
      if (rightCount === segDefs.length) {
        fb.className = "th-feedback th-fb-right";
        fb.textContent = "All 5 regions labelled correctly! Sloping segments change temperature (kinetic energy), while flat plateaus change state (potential energy).";
        block.classList.add("th-right");
        notifyGroup(block, "check", true);
      } else {
        fb.className = "th-feedback th-fb-wrong";
        fb.textContent = rightCount + " / 5 correct. Click each red region to watch how the particles behave, then try again!";
      }
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = focus === "energy"
          ? "Hint: Whenever the graph slopes up or down, Kinetic Energy (temperature) is changing. Whenever the graph is FLAT (regions B and D), Potential Energy is changing!"
          : "Hint: Click each letter on the graph — flat plateaus (B and D) are phase changes where two states coexist!";
      });
    }
    if (solBtn) {
      solBtn.addEventListener("click", function () {
        segDefs.forEach(function (sd, i) {
          segSelects[i].value = focus === "energy" ? sd.energy : sd.state;
          segCards[i].classList.remove("th-incorrect");
          segCards[i].classList.add("th-correct");
        });
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "All 5 correct labels filled in. Click any region A–E to inspect its particles.";
        notifyGroup(block, "answer", false);
      });
    }

    selectSeg(0);

    return {
      step: function (dt) {
        const st = evaluateCurve(sub, segDefs[activeSeg].p, config.direction);
        chamber.step(dt, st);
      },
    };
  }

  // --------------------------------------------------------------------------
  // Task 4: Heat Transfer Real-World Diagnose + Animated Verification
  // --------------------------------------------------------------------------
  function buildDiagnoseChallenge(container, block, config, kit, uid) {
    const root = el("div", {}, container);
    const cases = config.shuffle ? shuffleCopy(config.cases || []) : (config.cases || []).slice();
    const solved = new Set();
    let idx = 0;
    let pickMech = null;
    let pickReason = null;
    let verifyView = null;

    const caseBar = el("div", { class: "th-case-bar" }, root);
    const pills = cases.map(function (c, i) {
      const b = el("button", { type: "button", class: "th-case-pill", text: (i + 1) + ". " + c.label }, caseBar);
      b.addEventListener("click", function () { loadCase(i); });
      return b;
    });

    const promptBox = el("div", { class: "th-prompt-box" }, root);

    const card = el("div", { class: "th-card" }, root);
    const g1 = el("div", { class: "th-q-group" }, card);
    el("div", { class: "th-q-label", text: "1. Dominant heat transfer mechanism:" }, g1);
    const mechRow = el("div", { class: "th-choice-row" }, g1);
    const mechBtns = [
      ["conduction", "Conduction (touching particles)"],
      ["convection", "Convection (rising/sinking fluid)"],
      ["radiation",  "Radiation (infrared waves)"],
    ].map(function (m) {
      const b = el("button", { type: "button", class: "th-choice-btn", text: m[1] }, mechRow);
      b.dataset.val = m[0];
      b.addEventListener("click", function () {
        pickMech = m[0];
        mechBtns.forEach(function (x) { x.classList.remove("th-correct", "th-incorrect"); x.classList.toggle("th-selected", x === b); });
      });
      return b;
    });

    const g2 = el("div", { class: "th-q-group" }, card);
    el("div", { class: "th-q-label", text: "2. Best particle-level explanation:" }, g2);
    const reasonCol = el("div", { class: "th-choice-col" }, g2);
    let reasonBtns = [];

    const actBar = el("div", { class: "th-action-bar" }, card);
    const checkBtn = el("button", { type: "button", class: "th-btn th-btn-primary", text: "Check Diagnosis" }, actBar);
    const hintBtn = !config.noHints ? el("button", { type: "button", class: "th-btn", text: "Hint" }, actBar) : null;
    const solBtn = !config.noSolution ? el("button", { type: "button", class: "th-btn", text: "Show Answer" }, actBar) : null;
    const nextBtn = el("button", { type: "button", class: "th-btn", text: "Next \u2192", style: "display:none" }, actBar);
    const fb = el("div", { class: "th-feedback" }, card);
    const revealBox = el("div", { class: "th-reveal-box", style: "display:none" }, card);

    function updatePills() {
      pills.forEach(function (p, i) {
        p.classList.toggle("th-active", i === idx);
        p.classList.toggle("th-solved", solved.has(i));
        p.textContent = (solved.has(i) ? "\u2713 " : (i + 1) + ". ") + cases[i].label;
      });
    }

    function showLiveModel(c) {
      revealBox.innerHTML = "";
      revealBox.style.display = "";
      el("div", { class: "th-panel-title", text: "Live Verification Model", style: "margin-bottom:0.4rem;" }, revealBox);
      verifyView = buildTransferView(revealBox, {
        mechanisms: [c.mechanism],
        heat: 2,
        conductionPair: c.conductionPair || "metal-wood",
        convectionPreset: c.convectionPreset || "beaker",
        radiationMode: c.radiationMode || "absorption",
        showElectrons: true,
        showArrows: true,
        showLabels: true,
        autoplay: true,
      }, kit, uid + "-diag-" + idx);
    }

    function loadCase(i) {
      idx = i;
      const c = cases[i];
      pickMech = null; pickReason = null;
      verifyView = null;
      revealBox.innerHTML = ""; revealBox.style.display = "none";
      promptBox.textContent = c.scenario;
      mechBtns.forEach(function (b) { b.classList.remove("th-selected", "th-correct", "th-incorrect"); });

      reasonCol.innerHTML = "";
      const opts = shuffleCopy([
        { text: c.reason, ok: true },
        { text: c.distractors[0], ok: false },
        { text: c.distractors[1], ok: false },
      ]);
      reasonBtns = opts.map(function (o) {
        const b = el("button", { type: "button", class: "th-choice-btn", text: o.text }, reasonCol);
        b.dataset.ok = o.ok ? "1" : "0";
        b.addEventListener("click", function () {
          pickReason = b;
          reasonBtns.forEach(function (x) { x.classList.remove("th-correct", "th-incorrect"); x.classList.toggle("th-selected", x === b); });
        });
        return b;
      });

      fb.textContent = ""; fb.className = "th-feedback";
      nextBtn.style.display = "none";
      updatePills();
    }

    checkBtn.addEventListener("click", function () {
      const c = cases[idx];
      if (!pickMech || !pickReason) {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Select both a heat transfer mechanism and a particle-level explanation.";
        return;
      }
      const mechOk = pickMech === c.mechanism;
      const reasonOk = pickReason.dataset.ok === "1";
      mechBtns.forEach(function (b) {
        b.classList.remove("th-selected", "th-correct", "th-incorrect");
        if (b.dataset.val === pickMech) b.classList.add(mechOk ? "th-correct" : "th-incorrect");
      });
      reasonBtns.forEach(function (b) {
        b.classList.remove("th-selected", "th-correct", "th-incorrect");
        if (b === pickReason) b.classList.add(reasonOk ? "th-correct" : "th-incorrect");
      });
      if (mechOk && reasonOk) {
        solved.add(idx);
        fb.className = "th-feedback th-fb-right";
        fb.textContent = "Correct! " + c.explanation;
        showLiveModel(c);
        if (idx < cases.length - 1) nextBtn.style.display = "";
        if (solved.size === cases.length) {
          block.classList.add("th-right");
          notifyGroup(block, "check", true);
        }
        updatePills();
      } else {
        fb.className = "th-feedback th-fb-wrong";
        fb.textContent = !mechOk
          ? "Check the mechanism first — is heat moving through a solid, a circulating fluid, or empty space?"
          : "Good mechanism! Now re-read the particle explanations carefully.";
      }
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Hint: " + cases[idx].hint;
      });
    }
    if (solBtn) {
      solBtn.addEventListener("click", function () {
        const c = cases[idx];
        mechBtns.forEach(function (b) { b.classList.remove("th-selected", "th-incorrect"); if (b.dataset.val === c.mechanism) b.classList.add("th-correct"); });
        reasonBtns.forEach(function (b) { b.classList.remove("th-selected", "th-incorrect"); if (b.dataset.ok === "1") b.classList.add("th-correct"); });
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Answer: " + c.explanation;
        showLiveModel(c);
        notifyGroup(block, "answer", false);
      });
    }
    nextBtn.addEventListener("click", function () { if (idx < cases.length - 1) loadCase(idx + 1); });

    loadCase(0);

    return {
      step: function (dt) {
        if (verifyView) verifyView.step(dt);
      },
    };
  }

  // --------------------------------------------------------------------------
  // Task 5: Design a Thermos / Solar Water Heater Lab (Live Race!)
  // --------------------------------------------------------------------------
  function buildDesignChallenge(container, block, config) {
    const root = el("div", {}, container);
    const cases = config.cases || [];
    const solved = new Set();
    let idx = 0;
    let picks = {};
    let running = false;
    let raceT = 0; // 0..60 minutes
    const RACE_DUR = 60;

    const caseBar = el("div", { class: "th-case-bar" }, root);
    const pills = cases.map(function (c, i) {
      const b = el("button", { type: "button", class: "th-case-pill", text: (i + 1) + ". " + c.label }, caseBar);
      b.addEventListener("click", function () { loadDesign(i); });
      return b;
    });

    const promptBox = el("div", { class: "th-prompt-box" }, root);
    const grid = el("div", { class: "th-activity-grid" }, root);

    // Left: 3 engineering choice slots + Run button
    const leftCard = el("div", { class: "th-card" }, grid);
    el("div", { class: "th-panel-title", text: "Choose Your Design Features", style: "margin-bottom:0.4rem;" }, leftCard);
    const slotsWrap = el("div", {}, leftCard);
    const actBar = el("div", { class: "th-action-bar" }, leftCard);
    const runBtn = el("button", { type: "button", class: "th-btn th-btn-primary", text: "Run 60-Min Test \u25B6" }, actBar);
    const hintBtn = !config.noHints ? el("button", { type: "button", class: "th-btn", text: "Hint" }, actBar) : null;
    const solBtn = !config.noSolution ? el("button", { type: "button", class: "th-btn", text: "Show Best Design" }, actBar) : null;
    const fb = el("div", { class: "th-feedback" }, leftCard);

    // Right: Live Temperature Race Graph + Live Cross-Section preview
    const rightCard = el("div", { class: "th-card" }, grid);
    const rHead = el("div", { class: "th-card-head" }, rightCard);
    el("span", { class: "th-panel-title", text: "60-Minute Live Temperature Race" }, rHead);
    const rMetrics = el("div", { class: "th-readouts" }, rHead);
    const yourTempPill = el("span", { class: "th-temp-pill", text: "Yours: --" }, rMetrics);
    const ctrlTempPill = el("span", { class: "th-badge", text: "Control: --" }, rMetrics);

    const GW = 380, GH = 210, GL = 46, GR = 14, GT = 18, GB = 30;
    const gSvg = svgEl("svg", { class: "th-svg", viewBox: "0 0 " + GW + " " + GH, role: "img", "aria-label": "Temperature race graph" }, rightCard);
    const gStatic = svgEl("g", {}, gSvg);
    const ctrlPath = svgEl("path", { fill: "none", stroke: "#94a3b8", "stroke-width": 2.2, "stroke-dasharray": "5,4" }, gSvg);
    const yourPath = svgEl("path", { fill: "none", stroke: "#4f46e5", "stroke-width": 3.2, "stroke-linecap": "round" }, gSvg);
    const yourDot = svgEl("circle", { r: 5, fill: "#4f46e5", stroke: "#ffffff", "stroke-width": 2 }, gSvg);

    function currentCase() { return cases[idx]; }

    function scoreDesign(c) {
      let score = 0;
      c.slots.forEach(function (sl) {
        if (picks[sl.id] === sl.best) score++;
      });
      return score; // 0..3
    }

    function tempAt(c, mins, isControl) {
      const f = clamp(mins / RACE_DUR, 0, 1);
      if (c.mode === "keep-hot") {
        // Exponential cooling from 90 C toward 20 C
        const k = isControl ? 1.55 : (1.35 - scoreDesign(c) * 0.39); // score 3 -> k=0.18 (~79 C at 60m!)
        return c.ambientTemp + (c.startTemp - c.ambientTemp) * Math.exp(-k * f);
      } else {
        // Solar heating from 20 C upward
        const gain = isControl ? 16 : (14 + scoreDesign(c) * 18); // score 3 -> +68 C -> ~70 C!
        return c.startTemp + gain * (1 - Math.exp(-1.9 * f));
      }
    }

    function gx(m) { return GL + (m / RACE_DUR) * (GW - GL - GR); }
    function gy(t) { return (GH - GB) - clamp((t - 10) / 90, 0, 1) * (GH - GT - GB); }

    function drawRaceAxes() {
      while (gStatic.firstChild) gStatic.removeChild(gStatic.firstChild);
      const c = currentCase();
      svgEl("line", { x1: GL, y1: GT, x2: GL, y2: GH - GB, stroke: "#334155", "stroke-width": 1.6 }, gStatic);
      svgEl("line", { x1: GL, y1: GH - GB, x2: GW - GR, y2: GH - GB, stroke: "#334155", "stroke-width": 1.6 }, gStatic);
      [20, 40, 60, 80, 100].forEach(function (t) {
        const y = gy(t);
        svgEl("line", { x1: GL, y1: y.toFixed(1), x2: GW - GR, y2: y.toFixed(1), stroke: "#e2e8f0", "stroke-width": 1 }, gStatic);
        svgEl("text", { x: GL - 5, y: (y + 3).toFixed(1), "text-anchor": "end", "font-size": "8", fill: "#64748b" }, gStatic).textContent = t + "\u00B0C";
      });
      // Target threshold line
      const ty = gy(c.targetTemp);
      svgEl("line", { x1: GL, y1: ty.toFixed(1), x2: GW - GR, y2: ty.toFixed(1), stroke: "#16a34a", "stroke-width": 1.4, "stroke-dasharray": "4,3" }, gStatic);
      svgEl("text", { x: GW - GR - 2, y: (ty - 4).toFixed(1), "text-anchor": "end", "font-size": "8.5", "font-weight": "700", fill: "#15803d" }, gStatic).textContent = "Target: " + c.targetTemp + " \u00B0C";

      [0, 15, 30, 45, 60].forEach(function (m) {
        svgEl("text", { x: gx(m).toFixed(1), y: GH - 10, "text-anchor": "middle", "font-size": "8", fill: "#64748b" }, gStatic).textContent = m + "m";
      });
    }

    function renderRaceCurves() {
      const c = currentCase();
      const steps = 30;
      let dCtrl = "", dYour = "";
      for (let s = 0; s <= steps; s++) {
        const m = (s / steps) * raceT;
        const x = gx(m).toFixed(1);
        dCtrl += (s === 0 ? "M" : "L") + x + " " + gy(tempAt(c, m, true)).toFixed(1);
        dYour += (s === 0 ? "M" : "L") + x + " " + gy(tempAt(c, m, false)).toFixed(1);
      }
      ctrlPath.setAttribute("d", dCtrl);
      yourPath.setAttribute("d", dYour);
      const yNow = tempAt(c, raceT, false);
      const cNow = tempAt(c, raceT, true);
      yourDot.setAttribute("cx", gx(raceT).toFixed(1));
      yourDot.setAttribute("cy", gy(yNow).toFixed(1));
      yourTempPill.textContent = "Yours: " + Math.round(yNow) + " \u00B0C";
      ctrlTempPill.textContent = "Control: " + Math.round(cNow) + " \u00B0C";
    }

    function updatePills() {
      pills.forEach(function (p, i) {
        p.classList.toggle("th-active", i === idx);
        p.classList.toggle("th-solved", solved.has(i));
        p.textContent = (solved.has(i) ? "\u2713 " : (i + 1) + ". ") + cases[i].label;
      });
    }

    function loadDesign(i) {
      idx = i;
      const c = currentCase();
      picks = {};
      running = false;
      raceT = 0;
      promptBox.textContent = c.goal;
      slotsWrap.innerHTML = "";
      c.slots.forEach(function (sl) {
        // Default to suboptimal option so students actively improve the design!
        const defOpt = sl.options.find(function (o) { return o.value !== sl.best; }) || sl.options[0];
        picks[sl.id] = defOpt.value;

        const box = el("div", { class: "th-design-slot" }, slotsWrap);
        el("div", { class: "th-q-label", text: sl.label }, box);
        const row = el("div", { class: "th-choice-row" }, box);
        const btns = sl.options.map(function (o) {
          const b = el("button", { type: "button", class: "th-choice-btn" + (o.value === picks[sl.id] ? " th-selected" : "") }, row);
          b.appendChild(document.createTextNode(o.label));
          el("span", { class: "th-design-opt-note", text: o.note }, b);
          b.dataset.val = o.value;
          b.addEventListener("click", function () {
            picks[sl.id] = o.value;
            running = false; raceT = 0;
            btns.forEach(function (x) { x.classList.toggle("th-selected", x === b); });
            renderRaceCurves();
          });
          return b;
        });
        sl._btns = btns;
      });

      fb.textContent = ""; fb.className = "th-feedback";
      drawRaceAxes();
      renderRaceCurves();
      updatePills();
    }

    function finishRace() {
      const c = currentCase();
      const finalY = tempAt(c, RACE_DUR, false);
      const passed = c.mode === "keep-hot" ? finalY >= c.targetTemp : finalY >= c.targetTemp;
      if (passed) {
        solved.add(idx);
        fb.className = "th-feedback th-fb-right";
        fb.textContent = "Target beaten (" + Math.round(finalY) + " \u00B0C)! " + c.explanation;
        if (solved.size === cases.length) {
          block.classList.add("th-right");
          notifyGroup(block, "check", true);
        }
        updatePills();
      } else {
        const missed = c.slots.filter(function (sl) { return picks[sl.id] !== sl.best; }).map(function (sl) { return sl.label.split("(")[0].trim(); });
        fb.className = "th-feedback th-fb-wrong";
        fb.textContent = "Finished at " + Math.round(finalY) + " \u00B0C (target: " + c.targetTemp + " \u00B0C). Re-check: " + missed.join(", ") + " and test again!";
      }
    }

    runBtn.addEventListener("click", function () {
      raceT = 0;
      running = true;
      fb.className = "th-feedback";
      fb.textContent = "Running 60-minute thermal race...";
    });

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Hint: " + currentCase().hint;
      });
    }
    if (solBtn) {
      solBtn.addEventListener("click", function () {
        const c = currentCase();
        c.slots.forEach(function (sl) {
          picks[sl.id] = sl.best;
          if (sl._btns) sl._btns.forEach(function (b) { b.classList.toggle("th-selected", b.dataset.val === sl.best); });
        });
        raceT = RACE_DUR;
        running = false;
        renderRaceCurves();
        fb.className = "th-feedback th-fb-hint";
        fb.textContent = "Optimal design applied! " + c.explanation;
        notifyGroup(block, "answer", false);
      });
    }

    loadDesign(0);

    return {
      step: function (dt) {
        if (running) {
          raceT = Math.min(RACE_DUR, raceT + dt * 22);
          renderRaceCurves();
          if (raceT >= RACE_DUR) {
            running = false;
            finishRace();
          }
        }
      },
    };
  }

  // ==========================================================================
  // Widget Bootstrapper
  // ==========================================================================

  function mountBlock(block) {
    if (block.dataset.thMounted) return;
    block.dataset.thMounted = "1";

    let config;
    try {
      config = decodeConfig(block.getAttribute("data-th-config") || "");
    } catch (err) {
      block.textContent = "Thermal simulation configuration error.";
      return;
    }

    const uid = NEXT_UID++;
    const kit = makeThermalKit();
    block.innerHTML = "";

    // Header (Title + Fullscreen)
    const header = el("div", { class: "th-header" }, block);
    if (config.title) {
      el("div", { class: "th-title", text: config.title }, header);
    }
    if (!config.noFullscreen && document.fullscreenEnabled) {
      const fsBtn = el("button", { type: "button", class: "th-btn", text: "Fullscreen" }, header);
      fsBtn.addEventListener("click", function () {
        if (document.fullscreenElement === block) {
          document.exitFullscreen();
        } else {
          block.requestFullscreen();
        }
      });
      document.addEventListener("fullscreenchange", function () {
        const isFs = document.fullscreenElement === block;
        block.classList.toggle("th-is-fullscreen", isFs);
        fsBtn.textContent = isFs ? "Exit Fullscreen" : "Fullscreen";
      });
    }

    if (config.text) {
      el("div", { class: "th-text", text: config.text }, block);
    }
    if (config.goal) {
      el("div", { class: "th-goal", text: "Goal: " + config.goal }, block);
    }

    let curveView = null;
    let transferView = null;
    let challengeView = null;
    let activeTab = config.mode === "transfer" ? "transfer" : "curve";

    if (config.mode === "challenge") {
      if (config.task === "identify") challengeView = buildIdentifyChallenge(block, block, config, kit, uid);
      else if (config.task === "label") challengeView = buildLabelChallenge(block, block, config, kit);
      else if (config.task === "diagnose") challengeView = buildDiagnoseChallenge(block, block, config, kit, uid);
      else if (config.task === "design") challengeView = buildDesignChallenge(block, block, config);
      else challengeView = buildPredictChallenge(block, block, config, kit);
    } else if (config.mode === "all") {
      const tabs = el("div", { class: "th-mode-tabs", role: "tablist" }, block);
      const tCurve = el("button", { type: "button", class: "th-tab th-active", role: "tab", text: "Heating / Cooling Curve & Particles" }, tabs);
      const tTrans = el("button", { type: "button", class: "th-tab", role: "tab", text: "Heat Transfer (Conduction, Convection, Radiation)" }, tabs);

      const paneCurve = el("div", {}, block);
      const paneTrans = el("div", { style: "display:none" }, block);
      curveView = buildCurveView(paneCurve, config, kit, uid);
      transferView = buildTransferView(paneTrans, config, kit, uid);

      function showTab(which) {
        activeTab = which;
        tCurve.classList.toggle("th-active", which === "curve");
        tTrans.classList.toggle("th-active", which === "transfer");
        paneCurve.style.display = which === "curve" ? "" : "none";
        paneTrans.style.display = which === "transfer" ? "" : "none";
      }
      tCurve.addEventListener("click", function () { showTab("curve"); });
      tTrans.addEventListener("click", function () { showTab("transfer"); });
    } else if (config.mode === "transfer") {
      transferView = buildTransferView(block, config, kit, uid);
    } else {
      curveView = buildCurveView(block, config, kit, uid);
    }

    // Animation loop paused automatically when off-screen or tab hidden
    let visible = true;
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(function (entries) {
        visible = entries[0] ? entries[0].isIntersecting : true;
      }, { threshold: 0.05 });
      io.observe(block);
    }

    let lastTs = 0;
    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      if (visible && !document.hidden) {
        if (challengeView) {
          challengeView.step(dt);
        }
        if (curveView && (config.mode === "curve" || activeTab === "curve")) {
          curveView.step(dt);
        }
        if (transferView && (config.mode === "transfer" || activeTab === "transfer")) {
          transferView.step(dt);
        }
      }
      window.requestAnimationFrame(tick);
    }
    window.requestAnimationFrame(tick);
  }

  function initAll() {
    const blocks = document.querySelectorAll(".th-block[data-th-config]");
    for (let i = 0; i < blocks.length; i++) {
      mountBlock(blocks[i]);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
