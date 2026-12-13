/* bodysystems - interactive Year 8 Multi-Cellular Organ Systems Simulator.
   Victorian Curriculum v2.0: Biological Sciences — how body systems
   (digestive, respiratory, circulatory, excretory) work together to sustain life.

   Modes:
     cardiorespiratory  Circulatory + Respiratory (Rest vs Exercise):
                        - Auto-Sync Explorer (activity slider + Low Glucose experiment)
                        - Control Challenge ("Be the Brainstem!": manually balance
                          Heart Rate & Breathing Rate across 4 activity missions)
     digestive          Interactive Digestive Journey:
                        - Hands-On Digestion Lab (chew, peristalsis, HCl/pepsin,
                          bile/enzymes/villi absorption, water reabsorption)
                        - Quick Tour mode
     systems            Four-Systems Integration Hub:
                        - Interactive Pathway Builder (click organ systems in order
                          to route O2, Glucose, CO2, and Urea)
                        - Watch Demo mode
     assess             Formative assessment with contextual mini-diagrams,
                        streak tracker, and activitygroup integration.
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
    const b = htmlEl("button", "bs-btn" + (cls ? " " + cls : ""), text);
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
      detail: { how: how, correct: !!correct, activity: "bodysystems" }
    }));
  }

  function addFullscreen(root, bar) {
    if (!document.fullscreenEnabled || !root.requestFullscreen) return;
    const fsBtn = btn("⛶ Full screen", "bs-btn-ghost");
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement === root) {
        document.exitFullscreen().catch(() => {});
      } else if (root.requestFullscreen) {
        root.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === root;
      root.classList.toggle("bs-is-fullscreen", on);
      fsBtn.textContent = on ? "✕ Exit full screen" : "⛶ Full screen";
    });
    bar.appendChild(fsBtn);
  }

  function setFeedback(el, kind, text) {
    if (!el.hasAttribute("role")) {
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
    }
    el.className = "bs-feedback" + (kind ? " bs-fb-" + kind : "");
    el.textContent = text || "";
    el.style.display = text ? "" : "none";
  }

  function header(root, config) {
    if (config.title) root.appendChild(htmlEl("div", "bs-title", config.title));
    if (config.text) root.appendChild(htmlEl("div", "bs-text", config.text));
    if (config.goal) root.appendChild(htmlEl("div", "bs-goal", config.goal));
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpColor(hexA, hexB, t) {
    const c = clamp(t, 0, 1);
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, c));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, c));
    const bl = Math.round(lerp(a & 255, b & 255, c));
    return "rgb(" + r + "," + g + "," + bl + ")";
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
     Shared Data: Cardiorespiratory Inspector & Control Missions
     ===================================================================== */

  const CARDIO_INSPECT = {
    lungs: {
      title: "Lungs & Alveoli",
      system: "Respiratory System",
      body: "Millions of microscopic air sacs (alveoli) provide a huge, moist, one-cell-thick surface surrounded by capillaries. Oxygen (O₂) diffuses from inhaled air into the blood, while waste carbon dioxide (CO₂) diffuses out of the blood to be exhaled."
    },
    heart: {
      title: "Four-Chambered Heart",
      system: "Circulatory System",
      body: "A double muscular pump. The right side (blue) pumps deoxygenated blood to the lungs (pulmonary loop). The thicker, stronger left side (red) pumps oxygenated blood to every organ and muscle cell in the body (systemic loop)."
    },
    pulmonary: {
      title: "Pulmonary Loop (Heart ↔ Lungs)",
      system: "Circulatory + Respiratory",
      body: "The Right Ventricle pumps deoxygenated blood (blue) through the pulmonary artery to the lung capillaries. After picking up O₂ and dropping off CO₂, bright red oxygenated blood returns via the pulmonary vein to the Left Atrium."
    },
    systemic: {
      title: "Systemic Loop (Heart ↔ Body)",
      system: "Circulatory System",
      body: "The Left Ventricle pumps oxygenated blood (red) under high pressure through the aorta and arteries to muscle and body cells. After delivering O₂ and glucose and collecting CO₂, deoxygenated blood (blue) returns via veins (vena cava) to the Right Atrium."
    },
    muscle: {
      title: "Muscle & Body Cells",
      system: "Cellular Respiration",
      body: "Cells combine delivered Glucose + O₂ inside mitochondria to release ATP energy for movement and life processes, producing CO₂ and water as waste. During exercise, muscle cells respire much faster, triggering higher heart and breathing rates."
    },
    digestiveLink: {
      title: "Digestive System Link (Glucose)",
      system: "Digestive → Circulatory",
      body: "Small intestine villi absorb digested glucose into the bloodstream. Try toggling 'Low Glucose (Skipped Breakfast)' to see how muscle ATP drops even when oxygen delivery is high!"
    },
    excretoryLink: {
      title: "Excretory System Link (Kidneys)",
      system: "Circulatory → Excretory",
      body: "While the lungs remove waste CO₂ gas, the kidneys filter liquid metabolic wastes (urea) and excess water/salts out of the blood to produce urine, keeping the internal environment balanced."
    }
  };

  const CARDIO_MISSIONS = [
    {
      name: "1. Sitting in Class (Rest)",
      activity: 0,
      hrMin: 58, hrMax: 84,
      brMin: 11, brMax: 18,
      desc: "Your athlete is sitting calmly. Set Heart Rate and Breathing Rate to steady resting levels without hyperventilating."
    },
    {
      name: "2. Brisk Walk to School",
      activity: 30,
      hrMin: 92, hrMax: 118,
      brMin: 20, brMax: 28,
      desc: "Leg muscles are working harder now. Raise both Heart Rate and Breathing Rate to match moderate O₂ demand."
    },
    {
      name: "3. 800 m Cross-Country Run",
      activity: 65,
      hrMin: 132, hrMax: 158,
      brMin: 30, brMax: 40,
      desc: "Cellular respiration is surging! Pump O₂-rich blood faster and breathe rapidly to clear rising CO₂."
    },
    {
      name: "4. Final 100 m Sprint!",
      activity: 96,
      hrMin: 168, hrMax: 195,
      brMin: 42, brMax: 55,
      desc: "Peak demand! Push both systems into high gear to supply muscles with maximum O₂ and prevent oxygen debt."
    }
  ];

  /* =====================================================================
     Shared Data: Digestive Journey Stages (keys mirrored in Python)
     ===================================================================== */

  const DIGESTIVE_STAGES = {
    "mouth": {
      order: 1,
      label: "Mouth",
      shortLabel: "1. Mouth",
      bolusPos: { x: 162, y: 58 },
      hasMech: true,
      hasChem: true,
      hasAbs: false,
      mech: "Teeth cut, tear, and grind food into smaller pieces (chewing), greatly increasing surface area. The tongue mixes food with saliva to form a soft ball called a bolus.",
      chem: "Salivary glands secrete saliva containing the enzyme salivary amylase, which begins breaking long starch chains into simpler sugars (maltose).",
      enzyme: "Salivary amylase: Starch → Maltose",
      absorption: "Minimal absorption; food is moistened and broken into smaller pieces for safe swallowing.",
      systemLink: "Prepares large insoluble food molecules so enzymes can finish breaking them down for entry into the circulatory system.",
      molecules: {
        starch:  { state: "Breaking into shorter chains", chains: [[4], [3]] },
        protein: { state: "Intact protein chains", chains: [[5]] },
        fat:     { state: "Large fat globule", chains: [[4]] },
        water:   { state: "Mixed with saliva", chains: [[1], [1], [1]] }
      }
    },
    "oesophagus": {
      order: 2,
      label: "Oesophagus",
      shortLabel: "2. Oesophagus",
      bolusPos: { x: 196, y: 125 },
      hasMech: true,
      hasChem: false,
      hasAbs: false,
      mech: "Wave-like contractions of smooth muscle (peristalsis) squeeze the food bolus downward toward the stomach — working even against gravity.",
      chem: "No new enzymes are secreted here, though salivary amylase continues acting briefly inside the bolus.",
      enzyme: "None secreted (muscular transport)",
      absorption: "No nutrient or water absorption takes place in the oesophagus.",
      systemLink: "Smooth muscle cells lining the oesophagus depend on O₂ and glucose delivered by the circulatory system.",
      molecules: {
        starch:  { state: "Partially shortened chains", chains: [[3], [3]] },
        protein: { state: "Intact protein chains", chains: [[5]] },
        fat:     { state: "Large fat globule", chains: [[4]] },
        water:   { state: "Moving with bolus", chains: [[1], [1], [1]] }
      }
    },
    "stomach": {
      order: 3,
      label: "Stomach",
      shortLabel: "3. Stomach",
      bolusPos: { x: 230, y: 200 },
      hasMech: true,
      hasChem: true,
      hasAbs: false,
      mech: "Thick muscular walls churn and mix the food bolus with gastric juice for 2–4 hours, turning it into a soupy acidic liquid called chyme.",
      chem: "Gastric glands release hydrochloric acid (HCl, pH ~2) to kill swallowed bacteria and activate the enzyme pepsin, which breaks proteins into shorter peptide chains.",
      enzyme: "Pepsin + HCl: Proteins → Peptides",
      absorption: "Very little absorption (only tiny amounts of water and some medicines).",
      systemLink: "Chemical breakdown of proteins prepares amino acids to be absorbed into the bloodstream next.",
      molecules: {
        starch:  { state: "Paused in acid (pH 2)", chains: [[3], [3]] },
        protein: { state: "Split into shorter peptides", chains: [[2], [2], [1]] },
        fat:     { state: "Churned globules", chains: [[3], [1]] },
        water:   { state: "Mixed into liquid chyme", chains: [[1], [1], [1]] }
      }
    },
    "small-intestine": {
      order: 4,
      label: "Small Intestine",
      shortLabel: "4. Small Intestine",
      bolusPos: { x: 196, y: 318 },
      hasMech: true,
      hasChem: true,
      hasAbs: true,
      mech: "Bile (made by the liver, stored in the gallbladder) emulsifies large fat globules into tiny droplets so enzymes have more surface area to attack.",
      chem: "Enzymes from the pancreas and intestinal wall complete chemical digestion: amylase → glucose, protease → amino acids, and lipase → fatty acids + glycerol.",
      enzyme: "Amylase, Protease, Lipase (+ Bile)",
      absorption: "Millions of finger-like villi create a massive, thin-walled surface packed with capillaries. Small soluble molecules (glucose, amino acids, fatty acids) diffuse into the blood!",
      systemLink: "BRIDGE TO CIRCULATORY SYSTEM: Absorbed glucose enters capillaries and is pumped by the heart to every cell for cellular respiration.",
      molecules: {
        starch:  { state: "Glucose → Absorbed into blood!", chains: [[1], [1], [1], [1]] },
        protein: { state: "Amino acids → Absorbed!", chains: [[1], [1], [1], [1]] },
        fat:     { state: "Fatty acids + glycerol → Absorbed!", chains: [[1], [1], [1]] },
        water:   { state: "Partially absorbed with nutrients", chains: [[1], [1]] }
      }
    },
    "large-intestine": {
      order: 5,
      label: "Large Intestine",
      shortLabel: "5. Large Intestine",
      bolusPos: { x: 266, y: 312 },
      hasMech: true,
      hasChem: false,
      hasAbs: true,
      mech: "Slow muscular waves compact the remaining undigested material (mostly plant fibre) and move it toward the rectum for egestion as faeces.",
      chem: "No digestive enzymes are secreted, though helpful gut bacteria ferment some fibre and produce useful vitamins (such as vitamin K).",
      enzyme: "None secreted (gut bacteria assist)",
      absorption: "Reabsorbs most remaining water and dissolved mineral salts back into the bloodstream, preventing dehydration.",
      systemLink: "Conserves water for the CIRCULATORY and EXCRETORY systems. Passing undigested faeces is egestion (not excretion).",
      molecules: {
        starch:  { state: "Already absorbed (fibre remains)", chains: [] },
        protein: { state: "Already absorbed", chains: [] },
        fat:     { state: "Already absorbed", chains: [] },
        water:   { state: "Reabsorbed into blood!", chains: [[1]] }
      }
    }
  };

  const STAGE_ORDER = [
    "mouth",
    "oesophagus",
    "stomach",
    "small-intestine",
    "large-intestine"
  ];

  /* =====================================================================
     Shared Data: Four-Systems Integration Hub (keys mirrored in Python)
     ===================================================================== */

  const SUBSTANCES = {
    oxygen: {
      label: "Oxygen (O₂)",
      color: "#dc2626",
      badge: "Input for Cellular Respiration",
      missionPrompt: "Click the 3 organ systems in order to deliver Oxygen (O₂) from inhaled air to active muscle cells.",
      route: ["resp", "circ", "cells"],
      summary: "Inhaled into the lungs and transported by red blood cells to every cell in the body.",
      steps: [
        "Respiratory System: Air is inhaled into the lungs; O₂ diffuses across thin alveolar walls into capillaries.",
        "Circulatory System: Oxygenated blood is pumped by the left side of the heart through arteries to body tissues.",
        "Body Cells: O₂ diffuses from capillaries into cells to react with glucose in mitochondria (cellular respiration)."
      ],
      takeaway: "Without the respiratory and circulatory systems cooperating, deep body cells could not obtain O₂ to release energy.",
      activeNodes: ["resp", "circ", "cells"],
      pathKey: "oxygen"
    },
    glucose: {
      label: "Glucose (Food Fuel)",
      color: "#d97706",
      badge: "Fuel for Cellular Respiration",
      missionPrompt: "Click the 3 organ systems in order to deliver digested Glucose from food to body cells.",
      route: ["dig", "circ", "cells"],
      summary: "Broken down from carbohydrates in food and carried by blood plasma to supply chemical energy.",
      steps: [
        "Digestive System: Enzymes break starch down into small soluble glucose molecules absorbed through small intestine villi.",
        "Circulatory System: Blood transports dissolved glucose around the body to every living cell.",
        "Body Cells: Cells combine Glucose + O₂ → CO₂ + H₂O + ATP Energy."
      ],
      takeaway: "The digestive system supplies the fuel, while the circulatory system delivers it to meet the O₂ from the lungs.",
      activeNodes: ["dig", "circ", "cells"],
      pathKey: "glucose"
    },
    co2: {
      label: "Carbon Dioxide (CO₂)",
      color: "#2563eb",
      badge: "Waste Gas from Respiration",
      missionPrompt: "Click the 3 organ systems in order to remove waste CO₂ gas produced by muscle cells out into exhaled air.",
      route: ["cells", "circ", "resp"],
      summary: "Produced continuously by cellular respiration and must be removed before it makes blood acidic.",
      steps: [
        "Body Cells: Cellular respiration releases CO₂ as a waste gas, which diffuses out of cells into capillaries.",
        "Circulatory System: Deoxygenated blood returns via veins to the right side of the heart and is pumped to the lungs.",
        "Respiratory System: CO₂ diffuses from lung capillaries into the alveoli and is exhaled into the air."
      ],
      takeaway: "During exercise, muscles produce CO₂ faster, so both heart rate and breathing rate rise to clear it.",
      activeNodes: ["cells", "circ", "resp"],
      pathKey: "co2"
    },
    urea: {
      label: "Urea & Excess Water",
      color: "#0d9488",
      badge: "Metabolic Waste (Excretion)",
      missionPrompt: "Click the 3 organ systems in order to filter metabolic waste Urea from cells out of the body as urine.",
      route: ["cells", "circ", "excr"],
      summary: "Nitrogen-containing waste from protein breakdown is filtered from blood by the kidneys.",
      steps: [
        "Body Cells & Liver: Breaking down excess amino acids produces waste converted to urea, which enters the blood.",
        "Circulatory System: Blood carries dissolved urea and excess salts/water to the kidneys.",
        "Excretory System: Kidneys filter urea and excess water out of blood to form urine, stored in the bladder and excreted."
      ],
      takeaway: "Excretion removes chemical wastes made inside cells (via kidneys & lungs), distinct from egestion of undigested food.",
      activeNodes: ["cells", "circ", "excr"],
      pathKey: "urea"
    }
  };

  /* =====================================================================
     MODE 1: Circulatory + Respiratory (Explorer + Brainstem Challenge)
     ===================================================================== */

  function buildCardioRespiratory(root, config) {
    header(root, config);

    let subMode = "challenge"; // "challenge" (hands-on default!) or "explore"
    let activity = clamp(Number(config.activity) || 0, 0, 100);
    let manualHR = 72;
    let manualBR = 15;
    let lowGlucose = false;
    let playing = config.autoPlay !== false;
    let showLabels = config.showLabels !== false;
    let showLinks = config.showLinks !== false;
    let missionIdx = 0;
    let missionsDone = [false, false, false, false];
    let holdSeconds = 0;
    let inspectedSet = new Set();

    // Top sub-mode switcher
    const modeSwitch = htmlEl("div", "bs-mode-switch");
    const chalBtn = htmlEl("button", "bs-mode-btn is-active", "🧠 Control Challenge (Be the Brainstem!)");
    const expBtn = htmlEl("button", "bs-mode-btn", "🔄 Auto-Sync Explorer");
    chalBtn.type = "button";
    expBtn.type = "button";
    modeSwitch.appendChild(chalBtn);
    modeSwitch.appendChild(expBtn);
    root.appendChild(modeSwitch);

    const grid = htmlEl("div", "bs-grid");
    const stageWrap = htmlEl("div", "bs-stage-wrap");
    const side = htmlEl("div", "bs-side");
    grid.appendChild(stageWrap);
    grid.appendChild(side);
    root.appendChild(grid);

    // --- SVG Double-Loop Stage ---
    const svg = svgEl("svg", {
      class: "bs-svg",
      viewBox: "0 0 620 460",
      role: "img",
      "aria-label": "Double-loop circulatory and respiratory system simulator"
    }, stageWrap);

    svgEl("rect", { x: 8, y: 8, width: 604, height: 444, rx: 12, fill: "#ffffff", stroke: "#e2e8f0" }, svg);

    // Pulmonary Loop
    const gPulm = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Pulmonary Loop" }, svg);
    const pulmPathD = "M 205 210 C 130 185, 118 115, 165 76 C 200 50, 260 50, 295 76 C 342 115, 330 185, 255 210";
    svgEl("path", {
      d: "M 205 210 C 130 185, 118 115, 165 76 C 188 58, 212 56, 230 56",
      fill: "none", stroke: "#93c5fd", "stroke-width": "14", "stroke-linecap": "round"
    }, gPulm);
    svgEl("path", {
      d: "M 230 56 C 248 56, 272 58, 295 76 C 342 115, 330 185, 255 210",
      fill: "none", stroke: "#fca5a5", "stroke-width": "14", "stroke-linecap": "round"
    }, gPulm);
    const pulmTrack = svgEl("path", { d: pulmPathD, fill: "none", stroke: "none" }, gPulm);

    // Systemic Loop
    const gSyst = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Systemic Loop" }, svg);
    const systPathD = "M 255 248 C 335 275, 345 348, 295 384 C 260 408, 200 408, 165 384 C 115 348, 125 275, 205 248";
    svgEl("path", {
      d: "M 255 248 C 335 275, 345 348, 295 384 C 272 400, 248 402, 230 402",
      fill: "none", stroke: "#fca5a5", "stroke-width": "14", "stroke-linecap": "round"
    }, gSyst);
    svgEl("path", {
      d: "M 230 402 C 212 402, 188 400, 165 384 C 115 348, 125 275, 205 248",
      fill: "none", stroke: "#93c5fd", "stroke-width": "14", "stroke-linecap": "round"
    }, gSyst);
    const systTrack = svgEl("path", { d: systPathD, fill: "none", stroke: "none" }, gSyst);

    // Blood particles
    const gBlood = svgEl("g", null, svg);
    const pulmDots = [];
    const systDots = [];
    for (let i = 0; i < 8; i++) {
      pulmDots.push(svgEl("circle", { r: 4.5, fill: "#2563eb", stroke: "#ffffff", "stroke-width": "1" }, gBlood));
      systDots.push(svgEl("circle", { r: 4.5, fill: "#dc2626", stroke: "#ffffff", "stroke-width": "1" }, gBlood));
    }

    // Lungs & Alveoli
    const gLungs = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Lungs and Alveoli" }, svg);
    svgEl("rect", { x: 223, y: 18, width: 14, height: 34, rx: 4, fill: "#cbd5e1", stroke: "#64748b", "stroke-width": "1.5" }, gLungs);
    const gLungLobes = svgEl("g", { transform: "translate(230,72)" }, gLungs);
    svgEl("path", {
      d: "M -6 -22 C -42 -24, -62 2, -54 24 C -48 36, -16 32, -6 20 Z",
      fill: "#fce7f3", stroke: "#db2777", "stroke-width": "2"
    }, gLungLobes);
    svgEl("path", {
      d: "M 6 -22 C 42 -24, 62 2, 54 24 C 48 36, 16 32, 6 20 Z",
      fill: "#fce7f3", stroke: "#db2777", "stroke-width": "2"
    }, gLungLobes);
    [[-30, 0], [-22, 10], [-36, 12], [30, 0], [22, 10], [36, 12]].forEach(([cx, cy]) => {
      svgEl("circle", { cx, cy, r: 5.5, fill: "#fbcfe8", stroke: "#ec4899", "stroke-width": "1.2" }, gLungLobes);
    });

    // Heart
    const gHeartOuter = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Heart" }, svg);
    const gHeartPulse = svgEl("g", { transform: "translate(230,230)" }, gHeartOuter);
    svgEl("path", {
      d: "M 0 -32 C -26 -36, -38 -14, -34 6 C -30 22, -14 34, 0 38 Z",
      fill: "#dbeafe", stroke: "#1d4ed8", "stroke-width": "2.2"
    }, gHeartPulse);
    svgEl("path", {
      d: "M 0 -32 C 26 -36, 38 -14, 34 6 C 30 22, 14 34, 0 38 Z",
      fill: "#fee2e2", stroke: "#b91c1c", "stroke-width": "2.8"
    }, gHeartPulse);
    svgEl("line", { x1: 0, y1: -32, x2: 0, y2: 38, stroke: "#475569", "stroke-width": "2" }, gHeartPulse);
    svgEl("line", { x1: -34, y1: -2, x2: 34, y2: -2, stroke: "#64748b", "stroke-width": "1.4", "stroke-dasharray": "3 2" }, gHeartPulse);
    svgEl("text", { x: -16, y: -9, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#1e3a8a" }, gHeartPulse).textContent = "RA";
    svgEl("text", { x: -16, y: 16, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#1e3a8a" }, gHeartPulse).textContent = "RV";
    svgEl("text", { x: 16, y: -9, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#991b1b" }, gHeartPulse).textContent = "LA";
    svgEl("text", { x: 16, y: 16, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#991b1b" }, gHeartPulse).textContent = "LV";

    // Muscle & Body Cells
    const gMuscle = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Muscle and Body Cells" }, svg);
    const muscleRect = svgEl("rect", {
      x: 166, y: 368, width: 128, height: 54, rx: 14,
      fill: "#fef3c7", stroke: "#d97706", "stroke-width": "2"
    }, gMuscle);
    [382, 395, 408].forEach(y => {
      svgEl("line", { x1: 180, y1: y, x2: 280, y2: y, stroke: "#f59e0b", "stroke-width": "1.6", "stroke-dasharray": "8 4" }, gMuscle);
    });
    svgEl("text", { x: 230, y: 399, "text-anchor": "middle", "font-size": "11.5", "font-weight": "700", fill: "#78350f" }, gMuscle).textContent = "Muscle & Body Cells";

    // Alveolus Inset
    const gAlvInset = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Alveolus gas exchange zoom" }, svg);
    svgEl("rect", { x: 396, y: 20, width: 204, height: 185, rx: 10, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": "1.5" }, gAlvInset);
    svgEl("text", { x: 498, y: 39, "text-anchor": "middle", "font-size": "11", "font-weight": "700", fill: "#0f172a" }, gAlvInset).textContent = "Alveolus Gas Exchange";
    svgEl("circle", { cx: 498, cy: 100, r: 42, fill: "#fdf2f8", stroke: "#ec4899", "stroke-width": "2" }, gAlvInset);
    svgEl("text", { x: 498, y: 97, "text-anchor": "middle", "font-size": "10", "font-weight": "700", fill: "#9d174d" }, gAlvInset).textContent = "Alveolus";
    svgEl("text", { x: 498, y: 110, "text-anchor": "middle", "font-size": "9", fill: "#be185d" }, gAlvInset).textContent = "(Inhaled Air)";
    svgEl("path", {
      d: "M 412 162 C 446 162, 466 150, 498 150 C 530 150, 550 162, 584 162",
      fill: "none", stroke: "#93c5fd", "stroke-width": "12", "stroke-linecap": "round"
    }, gAlvInset);
    svgEl("path", {
      d: "M 498 150 C 530 150, 550 162, 584 162",
      fill: "none", stroke: "#fca5a5", "stroke-width": "12", "stroke-linecap": "round"
    }, gAlvInset);
    svgEl("text", { x: 432, y: 184, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#1d4ed8" }, gAlvInset).textContent = "CO₂ out ↑";
    svgEl("text", { x: 562, y: 184, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#b91c1c" }, gAlvInset).textContent = "O₂ in ↓";

    const alvO2Dots = [];
    const alvCO2Dots = [];
    for (let i = 0; i < 3; i++) {
      alvO2Dots.push(svgEl("circle", { r: 3.8, fill: "#dc2626" }, gAlvInset));
      alvCO2Dots.push(svgEl("circle", { r: 3.8, fill: "#2563eb" }, gAlvInset));
    }

    // Muscle Cell Inset
    const gMusInset = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Muscle cell gas exchange zoom" }, svg);
    svgEl("rect", { x: 396, y: 245, width: 204, height: 195, rx: 10, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": "1.5" }, gMusInset);
    svgEl("text", { x: 498, y: 265, "text-anchor": "middle", "font-size": "11", "font-weight": "700", fill: "#0f172a" }, gMusInset).textContent = "Muscle Cell Exchange";
    svgEl("path", {
      d: "M 412 294 C 446 294, 466 304, 498 304",
      fill: "none", stroke: "#fca5a5", "stroke-width": "12", "stroke-linecap": "round"
    }, gMusInset);
    svgEl("path", {
      d: "M 498 304 C 530 304, 550 294, 584 294",
      fill: "none", stroke: "#93c5fd", "stroke-width": "12", "stroke-linecap": "round"
    }, gMusInset);
    const musCellBox = svgEl("rect", { x: 422, y: 342, width: 152, height: 74, rx: 12, fill: "#fef3c7", stroke: "#d97706", "stroke-width": "2" }, gMusInset);
    svgEl("text", { x: 498, y: 365, "text-anchor": "middle", "font-size": "10.5", "font-weight": "700", fill: "#78350f" }, gMusInset).textContent = "Muscle Cell";
    svgEl("text", { x: 498, y: 381, "text-anchor": "middle", "font-size": "9.2", fill: "#92400e" }, gMusInset).textContent = "Glucose + O₂ → CO₂ + H₂O";
    const atpText = svgEl("text", { x: 498, y: 398, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#c2410c" }, gMusInset);
    atpText.textContent = "+ ATP Energy";
    svgEl("text", { x: 444, y: 332, "text-anchor": "middle", "font-size": "8.8", "font-weight": "700", fill: "#b91c1c" }, gMusInset).textContent = "O₂ + Glucose ↓";
    svgEl("text", { x: 552, y: 332, "text-anchor": "middle", "font-size": "8.8", "font-weight": "700", fill: "#1d4ed8" }, gMusInset).textContent = "CO₂ out ↑";

    const musO2Dots = [];
    const musCO2Dots = [];
    for (let i = 0; i < 3; i++) {
      musO2Dots.push(svgEl("circle", { r: 3.8, fill: "#dc2626" }, gMusInset));
      musCO2Dots.push(svgEl("circle", { r: 3.8, fill: "#2563eb" }, gMusInset));
    }

    // System Links Overlay
    const gSysLinks = svgEl("g", null, svg);
    const gDigLink = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Digestive System Link" }, gSysLinks);
    const digLinkRect = svgEl("rect", { x: 16, y: 266, width: 92, height: 52, rx: 8, fill: "#fef3c7", stroke: "#f59e0b", "stroke-width": "1.5" }, gDigLink);
    svgEl("text", { x: 62, y: 285, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#92400e" }, gDigLink).textContent = "Digestive";
    const digLinkSub = svgEl("text", { x: 62, y: 299, "text-anchor": "middle", "font-size": "8.5", fill: "#b45309" }, gDigLink);
    digLinkSub.textContent = "+ Glucose in";
    svgEl("path", { d: "M 108 292 L 146 292", stroke: "#d97706", "stroke-width": "2", "stroke-dasharray": "4 2" }, gDigLink);

    const gExcrLink = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Inspect Excretory System Link" }, gSysLinks);
    svgEl("rect", { x: 16, y: 146, width: 92, height: 52, rx: 8, fill: "#ccfbf1", stroke: "#14b8a6", "stroke-width": "1.5" }, gExcrLink);
    svgEl("text", { x: 62, y: 165, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#115e59" }, gExcrLink).textContent = "Excretory";
    svgEl("text", { x: 62, y: 179, "text-anchor": "middle", "font-size": "8.5", fill: "#0f766e" }, gExcrLink).textContent = "Kidneys filter urea";
    svgEl("path", { d: "M 146 172 L 108 172", stroke: "#0d9488", "stroke-width": "2", "stroke-dasharray": "4 2" }, gExcrLink);

    // Labels Layer
    const gLabels = svgEl("g", { "pointer-events": "none" }, svg);
    function addLabel(x, y, text, color) {
      svgEl("text", { x, y, "text-anchor": "middle", "font-size": "10", "font-weight": "700", fill: color || "#334155" }, gLabels).textContent = text;
    }
    addLabel(230, 118, "Lungs & Alveoli", "#9d174d");
    addLabel(95, 112, "Pulmonary Artery", "#1d4ed8");
    addLabel(95, 124, "(Deoxygenated)", "#3b82f6");
    addLabel(344, 112, "Pulmonary Vein", "#b91c1c");
    addLabel(344, 124, "(Oxygenated)", "#ef4444");
    addLabel(230, 282, "Heart (4 Chambers)", "#0f172a");
    addLabel(352, 332, "Aorta / Arteries", "#b91c1c");
    addLabel(352, 344, "(O₂ + Glucose)", "#ef4444");
    addLabel(104, 342, "Vena Cava / Veins", "#1d4ed8");
    addLabel(104, 354, "(CO₂-rich)", "#3b82f6");

    // Legend
    const legend = htmlEl("div", "bs-legend");
    [
      ["#dc2626", "Oxygenated blood (O₂-rich)"],
      ["#2563eb", "Deoxygenated blood (CO₂-rich)"],
      ["#d97706", "Glucose / Muscle cells"],
      ["#0d9488", "Kidneys (Excretory)"]
    ].forEach(([col, txt]) => {
      const item = htmlEl("span", "bs-legend-item");
      const dot = htmlEl("span", "bs-dot");
      dot.style.background = col;
      item.appendChild(dot);
      item.appendChild(document.createTextNode(txt));
      legend.appendChild(item);
    });
    stageWrap.appendChild(legend);

    // --- RIGHT PANEL A: Control Challenge Panel ---
    const chalPanel = htmlEl("div", "bs-side");
    const missionBox = htmlEl("div", "bs-mission-box");
    const mTop = htmlEl("div", "bs-mission-top");
    const mTitle = htmlEl("div", "bs-mission-title");
    const mStars = htmlEl("div", "bs-stars");
    mTop.appendChild(mTitle);
    mTop.appendChild(mStars);
    const mDesc = htmlEl("div", "bs-mission-desc");
    const mStatus = htmlEl("div", "bs-status-pill bs-status-warn");
    const holdTrack = htmlEl("div", "bs-hold-track");
    const holdFill = htmlEl("div", "bs-hold-fill");
    holdTrack.appendChild(holdFill);
    missionBox.appendChild(mTop);
    missionBox.appendChild(mDesc);
    missionBox.appendChild(mStatus);
    missionBox.appendChild(holdTrack);
    chalPanel.appendChild(missionBox);

    const manCard = htmlEl("div", "bs-card");
    manCard.appendChild(htmlEl("div", "bs-panel-head", "Your Brainstem Controls"));

    // Manual HR slider
    const hrRow = htmlEl("div", "bs-ctrl-row");
    const hrLbl = htmlEl("div", "bs-ctrl-label");
    hrLbl.appendChild(htmlEl("span", "", "❤️ Heart Rate"));
    const manHrRead = htmlEl("span", "", "72 bpm");
    hrLbl.appendChild(manHrRead);
    const manHrSlider = htmlEl("input", "bs-range");
    manHrSlider.type = "range"; manHrSlider.min = "50"; manHrSlider.max = "195"; manHrSlider.value = String(manualHR);
    hrRow.appendChild(hrLbl);
    hrRow.appendChild(manHrSlider);
    manCard.appendChild(hrRow);

    // Manual BR slider
    const brRow = htmlEl("div", "bs-ctrl-row");
    const brLbl = htmlEl("div", "bs-ctrl-label");
    brLbl.appendChild(htmlEl("span", "", "🫁 Breathing Rate"));
    const manBrRead = htmlEl("span", "", "15 /min");
    brLbl.appendChild(manBrRead);
    const manBrSlider = htmlEl("input", "bs-range");
    manBrSlider.type = "range"; manBrSlider.min = "10"; manBrSlider.max = "55"; manBrSlider.value = String(manualBR);
    brRow.appendChild(brLbl);
    brRow.appendChild(manBrSlider);
    manCard.appendChild(brRow);

    const mNavRow = htmlEl("div", "bs-presets");
    mNavRow.style.marginTop = "0.5rem";
    const mBtns = CARDIO_MISSIONS.map((m, i) => {
      const b = htmlEl("button", "bs-pill", "M" + (i + 1));
      b.type = "button";
      b.title = m.name;
      b.addEventListener("click", () => selectMission(i));
      mNavRow.appendChild(b);
      return b;
    });
    manCard.appendChild(mNavRow);
    chalPanel.appendChild(manCard);

    // --- RIGHT PANEL B: Auto-Sync Explorer Panel ---
    const expPanel = htmlEl("div", "bs-side");
    const actCard = htmlEl("div", "bs-card");
    const actHead = htmlEl("div", "bs-slider-head");
    actHead.appendChild(htmlEl("div", "bs-panel-head", "Activity Level"));
    const actBadge = htmlEl("span", "bs-activity-badge", "Rest (0%)");
    actHead.appendChild(actBadge);
    actCard.appendChild(actHead);

    const slider = htmlEl("input", "bs-range");
    slider.type = "range"; slider.min = "0"; slider.max = "100"; slider.value = String(activity);
    slider.setAttribute("aria-label", "Activity level from Rest to Sprint");
    actCard.appendChild(slider);

    const presetsWrap = htmlEl("div", "bs-presets");
    const presetDefs = [
      { label: "Rest", val: 0 },
      { label: "Walking", val: 28 },
      { label: "Jogging", val: 60 },
      { label: "Sprinting", val: 100 }
    ];
    const presetBtns = presetDefs.map(p => {
      const b = htmlEl("button", "bs-pill", p.label);
      b.type = "button";
      b.addEventListener("click", () => setActivity(p.val));
      presetsWrap.appendChild(b);
      return { btn: b, val: p.val };
    });
    actCard.appendChild(presetsWrap);
    expPanel.appendChild(actCard);

    side.appendChild(chalPanel);
    side.appendChild(expPanel);

    // --- Shared Live Vitals & Demand Card ---
    const vitCard = htmlEl("div", "bs-card");
    vitCard.appendChild(htmlEl("div", "bs-panel-head", "Live Physiological Response"));
    const vitGrid = htmlEl("div", "bs-vitals");

    const hrBox = htmlEl("div", "bs-vital bs-vital-heart");
    hrBox.appendChild(htmlEl("div", "bs-vital-label", "Heart Rate"));
    const hrVal = htmlEl("div", "bs-vital-val");
    hrBox.appendChild(hrVal);
    vitGrid.appendChild(hrBox);

    const brBox = htmlEl("div", "bs-vital bs-vital-breath");
    brBox.appendChild(htmlEl("div", "bs-vital-label", "Breathing Rate"));
    const brVal = htmlEl("div", "bs-vital-val");
    brBox.appendChild(brVal);
    vitGrid.appendChild(brBox);
    vitCard.appendChild(vitGrid);

    function makeMeter(label, cls) {
      const row = htmlEl("div", "bs-meter-row");
      const top = htmlEl("div", "bs-meter-top");
      top.appendChild(htmlEl("span", "", label));
      const pct = htmlEl("span", "", "0%");
      top.appendChild(pct);
      const track = htmlEl("div", "bs-meter-track");
      const fill = htmlEl("div", "bs-meter-fill " + cls);
      track.appendChild(fill);
      row.appendChild(top);
      row.appendChild(track);
      vitCard.appendChild(row);
      return { pct, fill };
    }
    const mO2 = makeMeter("Blood O₂ Delivery", "bs-meter-o2");
    const mCO2 = makeMeter("CO₂ Clearance", "bs-meter-co2");
    const mATP = makeMeter("Muscle ATP Energy", "bs-meter-atp");
    side.appendChild(vitCard);

    // Inspector card
    const inspCard = htmlEl("div", "bs-card bs-card-white");
    const inspHead = htmlEl("div", "bs-panel-head", "Organ Inspector (Click diagram · 0/5 explored)");
    const inspSys = htmlEl("span", "bs-inspect-sys");
    const inspTitle = htmlEl("div", "bs-inspect-title");
    const inspBody = htmlEl("div", "bs-inspect-body");
    inspCard.appendChild(inspHead);
    inspCard.appendChild(inspSys);
    inspCard.appendChild(inspTitle);
    inspCard.appendChild(inspBody);
    side.appendChild(inspCard);

    function selectPart(key, fromUser) {
      if (fromUser && ["lungs", "heart", "pulmonary", "systemic", "muscle"].includes(key)) {
        inspectedSet.add(key);
        inspHead.textContent = "Organ Inspector (Click diagram · " + inspectedSet.size + "/5 explored)";
      }
      const info = CARDIO_INSPECT[key] || CARDIO_INSPECT.lungs;
      inspSys.textContent = info.system;
      inspTitle.textContent = info.title;
      inspBody.textContent = info.body;
    }

    function bindInspect(el, key) {
      el.addEventListener("click", () => selectPart(key, true));
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectPart(key, true); }
      });
    }
    bindInspect(gLungs, "lungs");
    bindInspect(gAlvInset, "lungs");
    bindInspect(gHeartOuter, "heart");
    bindInspect(gPulm, "pulmonary");
    bindInspect(gSyst, "systemic");
    bindInspect(gMuscle, "muscle");
    bindInspect(gMusInset, "muscle");
    bindInspect(gDigLink, "digestiveLink");
    bindInspect(gExcrLink, "excretoryLink");

    // --- Bottom Controls ---
    const bar = htmlEl("div", "bs-controls");
    const playBtn = btn(playing ? "⏸ Pause" : "▶ Play", "bs-btn-primary");
    const glucBtn = btn("🍽️ Low Glucose Test: Off");
    const lblBtn = btn(showLabels ? "Labels: On" : "Labels: Off", showLabels ? "bs-btn-active" : "");
    const linkBtn = btn(showLinks ? "System Links: On" : "System Links: Off", showLinks ? "bs-btn-active" : "");
    const resetBtn = btn("↺ Reset");

    playBtn.addEventListener("click", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
    });
    glucBtn.addEventListener("click", () => {
      lowGlucose = !lowGlucose;
      glucBtn.textContent = lowGlucose ? "🍽️ Low Glucose Test: ON" : "🍽️ Low Glucose Test: Off";
      glucBtn.classList.toggle("bs-btn-active", lowGlucose);
      digLinkRect.setAttribute("fill", lowGlucose ? "#fee2e2" : "#fef3c7");
      digLinkRect.setAttribute("stroke", lowGlucose ? "#dc2626" : "#f59e0b");
      digLinkSub.textContent = lowGlucose ? "LOW Glucose!" : "+ Glucose in";
      updateVitalsUI();
    });
    lblBtn.addEventListener("click", () => {
      showLabels = !showLabels;
      lblBtn.textContent = showLabels ? "Labels: On" : "Labels: Off";
      lblBtn.classList.toggle("bs-btn-active", showLabels);
      gLabels.style.display = showLabels ? "" : "none";
    });
    linkBtn.addEventListener("click", () => {
      showLinks = !showLinks;
      linkBtn.textContent = showLinks ? "System Links: On" : "System Links: Off";
      linkBtn.classList.toggle("bs-btn-active", showLinks);
      gSysLinks.style.display = showLinks ? "" : "none";
    });
    resetBtn.addEventListener("click", () => {
      lowGlucose = false;
      glucBtn.textContent = "🍽️ Low Glucose Test: Off";
      glucBtn.classList.remove("bs-btn-active");
      digLinkRect.setAttribute("fill", "#fef3c7");
      digLinkRect.setAttribute("stroke", "#f59e0b");
      digLinkSub.textContent = "+ Glucose in";
      missionsDone = [false, false, false, false];
      holdSeconds = 0;
      selectMission(0);
      setActivity(0);
      updateVitalsUI();
    });

    bar.appendChild(playBtn);
    bar.appendChild(glucBtn);
    bar.appendChild(lblBtn);
    bar.appendChild(linkBtn);
    bar.appendChild(resetBtn);
    addFullscreen(root, bar);
    root.appendChild(bar);

    function setSubMode(m) {
      subMode = m;
      chalBtn.classList.toggle("is-active", m === "challenge");
      expBtn.classList.toggle("is-active", m === "explore");
      chalPanel.style.display = m === "challenge" ? "" : "none";
      expPanel.style.display = m === "explore" ? "" : "none";
      updateVitalsUI();
    }
    chalBtn.addEventListener("click", () => setSubMode("challenge"));
    expBtn.addEventListener("click", () => setSubMode("explore"));

    function selectMission(i) {
      missionIdx = clamp(i, 0, CARDIO_MISSIONS.length - 1);
      holdSeconds = 0;
      const m = CARDIO_MISSIONS[missionIdx];
      mTitle.textContent = m.name;
      mDesc.textContent = m.desc;
      mBtns.forEach((b, idx) => {
        b.classList.toggle("is-active", idx === missionIdx);
        b.textContent = (missionsDone[idx] ? "★ " : "") + "M" + (idx + 1);
      });
      mStars.textContent = missionsDone.map(d => d ? "⭐" : "☆").join("");
      updateVitalsUI();
    }

    function getCurrentPhysiology() {
      if (subMode === "explore") {
        const hr = Math.round(68 + activity * 1.17);
        const br = Math.round(14 + activity * 0.34);
        const o2 = Math.round(22 + activity * 0.78);
        const co2 = Math.round(20 + activity * 0.80);
        const atp = lowGlucose ? Math.min(34, o2) : o2;
        return { hr, br, o2, co2, atp, act: activity, inZone: true };
      }
      const m = CARDIO_MISSIONS[missionIdx];
      const hr = manualHR;
      const br = manualBR;
      const hrNeed = (m.hrMin + m.hrMax) / 2;
      const brNeed = (m.brMin + m.brMax) / 2;
      const o2Supply = clamp(Math.round(Math.min(hr / hrNeed, br / brNeed) * 92), 15, 100);
      const co2Clear = clamp(Math.round((br / brNeed) * 90), 15, 100);
      const atp = lowGlucose ? Math.min(32, o2Supply) : o2Supply;
      const hrOk = hr >= m.hrMin && hr <= m.hrMax;
      const brOk = br >= m.brMin && br <= m.brMax;
      return { hr, br, o2: o2Supply, co2: co2Clear, atp, act: m.activity, inZone: hrOk && brOk, hrOk, brOk, m };
    }

    function updateVitalsUI() {
      const v = getCurrentPhysiology();
      hrVal.innerHTML = v.hr + " <small>bpm</small>";
      brVal.innerHTML = v.br + " <small>/min</small>";
      manHrRead.textContent = manualHR + " bpm";
      manBrRead.textContent = manualBR + " /min";

      mO2.pct.textContent = v.o2 + "%";
      mO2.fill.style.width = v.o2 + "%";
      mCO2.pct.textContent = v.co2 + "%";
      mCO2.fill.style.width = v.co2 + "%";
      mATP.pct.textContent = lowGlucose ? v.atp + "% (Low Glucose!)" : v.atp + "%";
      mATP.fill.style.width = v.atp + "%";

      if (lowGlucose) {
        atpText.textContent = "LOW ATP! Need Glucose!";
        musCellBox.setAttribute("fill", "#fee2e2");
        muscleRect.setAttribute("fill", "#fee2e2");
      } else {
        musCellBox.setAttribute("fill", "#fef3c7");
        muscleRect.setAttribute("fill", "#fef3c7");
        atpText.textContent =
          v.act >= 75 ? "+ ATP Energy (PEAK!)" :
          v.act >= 40 ? "+ ATP Energy (High)" :
          v.act >= 15 ? "+ ATP Energy (Moderate)" : "+ ATP Energy (Baseline)";
      }

      if (subMode === "challenge") {
        const m = v.m;
        const allDone = missionsDone.every(Boolean);
        if (allDone) {
          missionBox.className = "bs-mission-box is-success";
          mStatus.className = "bs-status-pill bs-status-ok";
          mStatus.textContent = "🏆 All 4 Homeostasis Missions Mastered! Try Low Glucose Test!";
          holdFill.style.width = "100%";
        } else if (lowGlucose) {
          missionBox.className = "bs-mission-box is-danger";
          mStatus.className = "bs-status-pill bs-status-err";
          mStatus.textContent = "Low Glucose! Turn off Low Glucose Test to restore fuel for ATP.";
          holdFill.style.width = "0%";
        } else if (v.inZone) {
          missionBox.className = "bs-mission-box is-success";
          mStatus.className = "bs-status-pill bs-status-ok";
          mStatus.textContent = "✓ Homeostasis Zone! Hold steady to stabilise athlete...";
        } else {
          let msg = "";
          if (v.hr < m.hrMin && v.br < m.brMin) msg = "⚠️ Oxygen Debt! Increase BOTH Heart Rate and Breathing Rate.";
          else if (v.hr < m.hrMin) msg = "❤️ Heart pumping too slowly — muscles need O₂ delivered faster!";
          else if (v.br < m.brMin) msg = "🫁 Breathing too slowly — alveoli need more O₂ and faster CO₂ removal!";
          else if (v.hr > m.hrMax) msg = "❤️ Heart rate is higher than needed for this activity — ease back.";
          else if (v.br > m.brMax) msg = "🫁 Hyperventilating! Breathing rate is too fast — slow down.";
          missionBox.className = "bs-mission-box is-danger";
          mStatus.className = "bs-status-pill bs-status-err";
          mStatus.textContent = msg;
        }
      }
    }

    function setActivity(val) {
      activity = clamp(Math.round(val), 0, 100);
      slider.value = String(activity);
      let label = "Rest", cls = "is-rest";
      if (activity >= 78) { label = "Sprinting"; cls = "is-sprint"; }
      else if (activity >= 45) { label = "Jogging"; cls = "is-jog"; }
      else if (activity >= 15) { label = "Walking"; cls = "is-walk"; }
      actBadge.textContent = label + " (" + activity + "%)";
      actBadge.className = "bs-activity-badge " + cls;
      presetBtns.forEach(p => p.btn.classList.toggle("is-active", Math.abs(p.val - activity) <= 6));
      updateVitalsUI();
    }

    slider.addEventListener("input", () => setActivity(Number(slider.value)));
    manHrSlider.addEventListener("input", () => { manualHR = Number(manHrSlider.value); updateVitalsUI(); });
    manBrSlider.addEventListener("input", () => { manualBR = Number(manBrSlider.value); updateVitalsUI(); });

    gLabels.style.display = showLabels ? "" : "none";
    gSysLinks.style.display = showLinks ? "" : "none";
    selectPart("lungs", false);
    selectMission(0);
    setActivity(activity);
    // If scenario specifically set high initial activity (e.g. cardio-sprint), start in Explore so they see it immediately
    setSubMode(activity > 0 ? "explore" : "challenge");

    // --- Animation loop ---
    let flowPhase = 0, heartPhase = 0, breathPhase = 0, gasPhase = 0, lastTs = 0;
    let isVisible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        isVisible = entries[0] ? entries[0].isIntersecting : true;
      }, { threshold: 0.05 }).observe(root);
    }

    const pulmLen = pulmTrack.getTotalLength();
    const systLen = systTrack.getTotalLength();

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (playing && isVisible && !document.hidden) {
        const v = getCurrentPhysiology();
        const speedMul = v.hr / 68;
        flowPhase = (flowPhase + dt * 0.17 * speedMul) % 1;
        heartPhase = (heartPhase + dt * (v.hr / 60)) % 1;
        breathPhase = (breathPhase + dt * (v.br / 60)) % 1;
        gasPhase = (gasPhase + dt * (0.45 + (v.br - 12) * 0.028)) % 1;

        // Challenge hold timer
        if (subMode === "challenge" && !missionsDone.every(Boolean)) {
          if (v.inZone && !lowGlucose) {
            holdSeconds = Math.min(2.2, holdSeconds + dt);
            holdFill.style.width = Math.round((holdSeconds / 2.2) * 100) + "%";
            if (holdSeconds >= 2.2) {
              missionsDone[missionIdx] = true;
              mStars.textContent = missionsDone.map(d => d ? "⭐" : "☆").join("");
              mBtns[missionIdx].textContent = "★ M" + (missionIdx + 1);
              holdSeconds = 0;
              if (missionsDone.every(Boolean)) {
                root.classList.add("bs-right");
                notifyGroup(root, "check", true);
                updateVitalsUI();
              } else {
                const nextIdx = missionsDone.findIndex(d => !d);
                selectMission(nextIdx >= 0 ? nextIdx : missionIdx);
              }
            }
          } else {
            holdSeconds = Math.max(0, holdSeconds - dt * 1.5);
            holdFill.style.width = Math.round((holdSeconds / 2.2) * 100) + "%";
          }
        }

        const beat = Math.pow(Math.max(0, Math.sin(heartPhase * Math.PI * 2)), 4);
        const hScale = 1 + beat * (0.075 + v.act * 0.0005);
        gHeartPulse.setAttribute("transform", "translate(230,230) scale(" + hScale.toFixed(3) + ")");

        const bWave = 0.5 - 0.5 * Math.cos(breathPhase * Math.PI * 2);
        const lScale = 0.96 + bWave * (0.07 + v.act * 0.0007);
        gLungLobes.setAttribute("transform", "translate(230,72) scale(" + lScale.toFixed(3) + ")");

        for (let i = 0; i < pulmDots.length; i++) {
          const t = (flowPhase + i / pulmDots.length) % 1;
          const pt = pulmTrack.getPointAtLength(t * pulmLen);
          pulmDots[i].setAttribute("cx", pt.x.toFixed(1));
          pulmDots[i].setAttribute("cy", pt.y.toFixed(1));
          const mix = clamp((t - 0.38) / 0.24, 0, 1);
          pulmDots[i].setAttribute("fill", lerpColor("#2563eb", "#dc2626", mix));
        }

        for (let i = 0; i < systDots.length; i++) {
          const t = (flowPhase + i / systDots.length) % 1;
          const pt = systTrack.getPointAtLength(t * systLen);
          systDots[i].setAttribute("cx", pt.x.toFixed(1));
          systDots[i].setAttribute("cy", pt.y.toFixed(1));
          const mix = clamp((t - 0.38) / 0.24, 0, 1);
          systDots[i].setAttribute("fill", lerpColor("#dc2626", "#2563eb", mix));
        }

        for (let i = 0; i < 3; i++) {
          const p = (gasPhase + i / 3) % 1;
          alvO2Dots[i].setAttribute("cx", lerp(514, 536, p).toFixed(1));
          alvO2Dots[i].setAttribute("cy", lerp(112, 155, p).toFixed(1));
          alvO2Dots[i].setAttribute("opacity", String(Math.sin(p * Math.PI).toFixed(2)));
          alvCO2Dots[i].setAttribute("cx", lerp(460, 482, p).toFixed(1));
          alvCO2Dots[i].setAttribute("cy", lerp(155, 112, p).toFixed(1));
          alvCO2Dots[i].setAttribute("opacity", String(Math.sin(p * Math.PI).toFixed(2)));

          musO2Dots[i].setAttribute("cx", (452 + i * 10).toFixed(1));
          musO2Dots[i].setAttribute("cy", lerp(300, 348, p).toFixed(1));
          musO2Dots[i].setAttribute("opacity", String(Math.sin(p * Math.PI).toFixed(2)));
          musCO2Dots[i].setAttribute("cx", (526 + i * 10).toFixed(1));
          musCO2Dots[i].setAttribute("cy", lerp(348, 300, p).toFixed(1));
          musCO2Dots[i].setAttribute("opacity", String(Math.sin(p * Math.PI).toFixed(2)));
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* =====================================================================
     MODE 2: Digestive Journey (Hands-On Lab + Quick Tour)
     ===================================================================== */

  function buildDigestive(root, config) {
    header(root, config);

    let currentIdx = Math.max(0, STAGE_ORDER.indexOf(config.stage || "mouth"));
    let showLabels = config.showLabels !== false;
    let tourTimer = null;

    // Hands-on lab state for every stage
    const lab = {
      chews: 0,
      amylase: false,
      peristalsis: 0,
      hcl: false,
      pepsin: false,
      churned: false,
      bile: false,
      pancEnz: false,
      absorbed: false,
      waterReabs: false,
      egestionCheck: false
    };

    function isStageDone(key) {
      if (key === "mouth") return lab.chews >= 3 && lab.amylase;
      if (key === "oesophagus") return lab.peristalsis >= 3;
      if (key === "stomach") return lab.hcl && lab.pepsin && lab.churned;
      if (key === "small-intestine") return lab.bile && lab.pancEnz && lab.absorbed;
      if (key === "large-intestine") return lab.waterReabs && lab.egestionCheck;
      return false;
    }

    // Step bar
    const stageBar = htmlEl("div", "bs-stage-bar");
    const stageBtns = STAGE_ORDER.map((key, idx) => {
      const st = DIGESTIVE_STAGES[key];
      const b = htmlEl("button", "bs-stage-btn");
      b.type = "button";
      const num = htmlEl("span", "bs-stage-num", String(st.order));
      b.appendChild(num);
      b.appendChild(document.createTextNode(st.label));
      b.addEventListener("click", () => { stopTour(); goTo(idx); });
      stageBar.appendChild(b);
      return { btn: b, num };
    });
    root.appendChild(stageBar);

    const grid = htmlEl("div", "bs-grid");
    const stageWrap = htmlEl("div", "bs-stage-wrap");
    const side = htmlEl("div", "bs-side");
    grid.appendChild(stageWrap);
    grid.appendChild(side);
    root.appendChild(grid);

    // --- SVG Digestive Tract ---
    const svg = svgEl("svg", {
      class: "bs-svg",
      viewBox: "0 0 560 460",
      role: "img",
      "aria-label": "Interactive human digestive tract"
    }, stageWrap);

    svgEl("rect", { x: 8, y: 8, width: 544, height: 444, rx: 12, fill: "#ffffff", stroke: "#e2e8f0" }, svg);
    svgEl("path", {
      d: "M 135 28 C 135 16, 255 16, 255 28 L 265 95 C 315 110, 325 170, 322 250 L 312 430 L 82 430 L 72 250 C 69 170, 79 110, 129 95 Z",
      fill: "#f8fafc", stroke: "#e2e8f0", "stroke-width": "1.5"
    }, svg);

    // Accessory organs
    const gAccessory = svgEl("g", { opacity: "0.9" }, svg);
    svgEl("path", {
      d: "M 110 175 C 120 154, 178 152, 186 172 C 188 188, 150 202, 114 202 C 102 202, 102 186, 110 175 Z",
      fill: "#fed7aa", stroke: "#c2410c", "stroke-width": "1.5"
    }, gAccessory);
    svgEl("ellipse", { cx: 158, cy: 204, rx: 10, ry: 6, fill: "#bbf7d0", stroke: "#15803d", "stroke-width": "1.3" }, gAccessory);
    svgEl("path", {
      d: "M 176 232 C 198 228, 240 232, 258 242 C 254 252, 200 250, 176 242 Z",
      fill: "#fef08a", stroke: "#ca8a04", "stroke-width": "1.3"
    }, gAccessory);

    const organEls = {};
    const gMouth = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Mouth" }, svg);
    svgEl("path", {
      d: "M 140 50 C 148 40, 186 40, 198 52 L 198 72 C 180 76, 150 74, 140 64 Z",
      fill: "#fecdd3", stroke: "#e11d48", "stroke-width": "2"
    }, gMouth);
    organEls["mouth"] = gMouth;

    const gOes = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Oesophagus" }, svg);
    svgEl("rect", {
      x: 187, y: 68, width: 18, height: 106, rx: 8,
      fill: "#fde68a", stroke: "#d97706", "stroke-width": "2"
    }, gOes);
    organEls["oesophagus"] = gOes;

    const gStom = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Stomach" }, svg);
    svgEl("path", {
      d: "M 196 170 C 232 162, 268 184, 260 218 C 252 246, 206 248, 194 232 C 186 220, 194 196, 196 170 Z",
      fill: "#fed7aa", stroke: "#ea580c", "stroke-width": "2.2"
    }, gStom);
    organEls["stomach"] = gStom;

    const gLarge = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Large Intestine" }, svg);
    svgEl("path", {
      d: "M 134 374 L 134 274 C 134 260, 146 254, 160 254 L 246 254 C 260 254, 270 262, 270 276 L 270 368 C 270 384, 252 392, 212 392 L 198 392 L 198 418",
      fill: "none", stroke: "#86efac", "stroke-width": "24", "stroke-linecap": "round", "stroke-linejoin": "round"
    }, gLarge);
    svgEl("path", {
      d: "M 134 374 L 134 274 C 134 260, 146 254, 160 254 L 246 254 C 260 254, 270 262, 270 276 L 270 368 C 270 384, 252 392, 212 392 L 198 392 L 198 418",
      fill: "none", stroke: "#16a34a", "stroke-width": "2.2", "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": "10 6"
    }, gLarge);
    organEls["large-intestine"] = gLarge;

    const gSmall = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": "Small Intestine" }, svg);
    svgEl("path", {
      d: "M 192 238 C 166 244, 158 274, 174 282 L 228 282 C 244 282, 244 304, 228 304 L 172 304 C 156 304, 156 326, 172 326 L 228 326 C 244 326, 244 348, 228 348 L 174 348 C 158 348, 156 368, 144 370",
      fill: "none", stroke: "#fbcfe8", "stroke-width": "15", "stroke-linecap": "round", "stroke-linejoin": "round"
    }, gSmall);
    svgEl("path", {
      d: "M 192 238 C 166 244, 158 274, 174 282 L 228 282 C 244 282, 244 304, 228 304 L 172 304 C 156 304, 156 326, 172 326 L 228 326 C 244 326, 244 348, 228 348 L 174 348 C 158 348, 156 368, 144 370",
      fill: "none", stroke: "#db2777", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round"
    }, gSmall);
    organEls["small-intestine"] = gSmall;

    STAGE_ORDER.forEach((key, idx) => {
      organEls[key].addEventListener("click", () => { stopTour(); goTo(idx); });
      organEls[key].addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); stopTour(); goTo(idx); }
      });
    });

    // Food bolus tracker
    const gBolus = svgEl("g", null, svg);
    svgEl("circle", { r: 13, fill: "rgba(79,70,229,0.22)" }, gBolus);
    svgEl("circle", { r: 7, fill: "#4f46e5", stroke: "#ffffff", "stroke-width": "2" }, gBolus);

    // Zoom Inset (dynamically reflects student actions!)
    const gInset = svgEl("g", null, svg);
    svgEl("rect", { x: 344, y: 26, width: 194, height: 224, rx: 10, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": "1.5" }, gInset);
    const insetTitle = svgEl("text", { x: 441, y: 48, "text-anchor": "middle", "font-size": "11.5", "font-weight": "700", fill: "#0f172a" }, gInset);
    const insetContent = svgEl("g", null, gInset);

    // Lab Progress Box in SVG
    svgEl("rect", { x: 344, y: 266, width: 194, height: 164, rx: 10, fill: "#fffbeb", stroke: "#fde68a", "stroke-width": "1.5" }, svg);
    const progTitle = svgEl("text", { x: 441, y: 288, "text-anchor": "middle", "font-size": "11", "font-weight": "700", fill: "#92400e" }, svg);
    progTitle.textContent = "Digestion Lab: 0/5 Done";
    const progSteps = STAGE_ORDER.map((k, i) => {
      const y = 312 + i * 24;
      const c = svgEl("circle", { cx: 366, cy: y - 4, r: 6, fill: "#e2e8f0", stroke: "#94a3b8", "stroke-width": "1.2" }, svg);
      const t = svgEl("text", { x: 382, y: y, "font-size": "10.5", "font-weight": "600", fill: "#475569" }, svg);
      t.textContent = DIGESTIVE_STAGES[k].shortLabel;
      return { c, t };
    });

    // Labels layer
    const gLabels = svgEl("g", { "pointer-events": "none" }, svg);
    function addDLabel(x, y, txt, anchor) {
      svgEl("text", { x, y, "text-anchor": anchor || "start", "font-size": "9.8", "font-weight": "700", fill: "#1e293b" }, gLabels).textContent = txt;
    }
    addDLabel(132, 60, "Mouth", "end");
    addDLabel(180, 126, "Oesophagus", "end");
    addDLabel(104, 188, "Liver", "end");
    addDLabel(268, 200, "Stomach", "start");
    addDLabel(264, 244, "Pancreas", "start");
    addDLabel(276, 314, "Large", "start");
    addDLabel(276, 326, "Intestine", "start");
    addDLabel(122, 318, "Small", "end");
    addDLabel(122, 330, "Intestine", "end");

    function renderInset(stageKey) {
      insetContent.innerHTML = "";
      if (stageKey === "mouth") {
        insetTitle.textContent = "Lab: Teeth & Saliva";
        // Teeth
        [374, 400, 458, 484].forEach(x => {
          svgEl("rect", { x, y: 64 + (lab.chews % 2) * 5, width: 22, height: 17, rx: 4, fill: "#ffffff", stroke: "#94a3b8", "stroke-width": "1.5" }, insetContent);
        });
        // Food pieces break apart with each chew!
        if (lab.chews === 0) {
          svgEl("rect", { x: 406, y: 100, width: 70, height: 34, rx: 8, fill: "#fcd34d", stroke: "#b45309", "stroke-width": "2" }, insetContent);
          svgEl("text", { x: 441, y: 121, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#78350f" }, insetContent).textContent = "Big Bite";
        } else if (lab.chews === 1) {
          [[412, 114, 15], [446, 112, 15], [468, 122, 12]].forEach(([cx, cy, r]) => {
            svgEl("circle", { cx, cy, r, fill: "#fcd34d", stroke: "#b45309", "stroke-width": "1.6" }, insetContent);
          });
        } else if (lab.chews === 2) {
          [[406, 110, 10], [428, 122, 10], [450, 108, 10], [470, 120, 10], [438, 102, 9]].forEach(([cx, cy, r]) => {
            svgEl("circle", { cx, cy, r, fill: "#fde68a", stroke: "#b45309", "stroke-width": "1.4" }, insetContent);
          });
        } else {
          [[402, 108], [418, 118], [434, 106], [448, 120], [464, 108], [478, 118], [426, 100], [456, 102]].forEach(([cx, cy]) => {
            svgEl("circle", { cx, cy, r: 6.5, fill: "#fde68a", stroke: "#d97706", "stroke-width": "1.2" }, insetContent);
          });
        }
        const sa = 25 + lab.chews * 25;
        svgEl("text", { x: 441, y: 158, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#92400e" }, insetContent).textContent = "Surface Area: " + sa + "%";
        svgEl("text", { x: 441, y: 180, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: lab.amylase ? "#16a34a" : "#64748b" }, insetContent).textContent =
          lab.amylase ? "✓ Salivary Amylase Active!" : "Salivary Amylase: Not added yet";
        svgEl("text", { x: 441, y: 198, "text-anchor": "middle", "font-size": "8.8", fill: "#475569" }, insetContent).textContent =
          lab.amylase ? "Starch → Maltose started" : "Add amylase to start chemical digestion";
      } else if (stageKey === "oesophagus") {
        insetTitle.textContent = "Lab: Peristalsis Wave";
        const by = 88 + lab.peristalsis * 34;
        svgEl("path", {
          d: "M 412 68 Q 424 " + (by - 18) + " 408 " + by + " L 408 212",
          fill: "none", stroke: "#d97706", "stroke-width": "4", "stroke-linecap": "round"
        }, insetContent);
        svgEl("path", {
          d: "M 470 68 Q 458 " + (by - 18) + " 474 " + by + " L 474 212",
          fill: "none", stroke: "#d97706", "stroke-width": "4", "stroke-linecap": "round"
        }, insetContent);
        svgEl("ellipse", { cx: 441, cy: by, rx: 19, ry: 14, fill: "#fde68a", stroke: "#b45309", "stroke-width": "2" }, insetContent);
        svgEl("text", { x: 441, y: by + 3, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#78350f" }, insetContent).textContent = "Bolus";
        svgEl("text", { x: 441, y: 232, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: lab.peristalsis >= 3 ? "#16a34a" : "#b45309" }, insetContent).textContent =
          lab.peristalsis >= 3 ? "✓ Reached the Stomach!" : "Waves triggered: " + lab.peristalsis + "/3";
      } else if (stageKey === "stomach") {
        insetTitle.textContent = "Lab: Stomach Acid & Pepsin";
        svgEl("rect", {
          x: 374, y: 72, width: 134, height: 100, rx: 16,
          fill: lab.hcl ? "#fed7aa" : "#f1f5f9", stroke: lab.churned ? "#ea580c" : "#94a3b8", "stroke-width": "2"
        }, insetContent);
        // Bacteria icons (disappear when HCl added!)
        if (!lab.hcl) {
          [[402, 102], [442, 94], [478, 108]].forEach(([x, y]) => {
            svgEl("circle", { cx: x, cy: y, r: 7, fill: "#84cc16", stroke: "#3f6212", "stroke-width": "1.2" }, insetContent);
          });
          svgEl("text", { x: 441, y: 130, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: "#4d7c0f" }, insetContent).textContent = "Bacteria present! (pH 7)";
        } else {
          svgEl("text", { x: 441, y: 104, "text-anchor": "middle", "font-size": "9.8", "font-weight": "700", fill: "#9a3412" }, insetContent).textContent = "✓ HCl (pH ~2): Bacteria killed!";
        }
        svgEl("text", { x: 441, y: 148, "text-anchor": "middle", "font-size": "9.3", "font-weight": "700", fill: lab.pepsin ? "#5b21b6" : "#64748b" }, insetContent).textContent =
          lab.pepsin ? "✓ Pepsin: Proteins → Peptides" : "Pepsin: Not active yet";
        svgEl("text", { x: 441, y: 204, "text-anchor": "middle", "font-size": "9", "font-weight": "700", fill: lab.churned ? "#16a34a" : "#64748b" }, insetContent).textContent =
          lab.churned ? "✓ Churned into liquid chyme!" : "Click Churn to mix mechanically";
      } else if (stageKey === "small-intestine") {
        insetTitle.textContent = "Lab: Villi Absorption";
        [388, 441, 494].forEach(cx => {
          svgEl("path", {
            d: "M " + (cx - 18) + " 188 L " + (cx - 14) + " 100 C " + (cx - 14) + " 78, " + (cx + 14) + " 78, " + (cx + 14) + " 100 L " + (cx + 18) + " 188",
            fill: "#fce7f3", stroke: "#db2777", "stroke-width": "2"
          }, insetContent);
          svgEl("path", {
            d: "M " + (cx - 5) + " 184 L " + (cx - 5) + " 102 C " + (cx - 5) + " 92, " + (cx + 5) + " 92, " + (cx + 5) + " 102 L " + (cx + 5) + " 184",
            fill: "none", stroke: "#dc2626", "stroke-width": "2.4"
          }, insetContent);
        });
        svgEl("line", { x1: 364, y1: 188, x2: 518, y2: 188, stroke: "#dc2626", "stroke-width": "5", "stroke-linecap": "round" }, insetContent);
        // Nutrients above vs inside blood
        const ny = lab.absorbed ? 186 : 70;
        [[388, ny], [441, ny], [494, ny]].forEach(([x, y]) => {
          svgEl("circle", { cx: x, cy: y, r: lab.pancEnz ? 4.2 : 8.5, fill: "#d97706", stroke: "#ffffff", "stroke-width": "1" }, insetContent);
        });
        svgEl("text", { x: 441, y: 212, "text-anchor": "middle", "font-size": "9.2", "font-weight": "700", fill: lab.absorbed ? "#16a34a" : "#b91c1c" }, insetContent).textContent =
          lab.absorbed ? "✓ Nutrients Absorbed into Blood!" :
          lab.pancEnz ? "Small monomers ready to absorb!" : "Polymers too big to cross villi!";
      } else {
        insetTitle.textContent = "Lab: Water Reabsorption";
        svgEl("rect", { x: 374, y: 78, width: 134, height: 68, rx: 12, fill: lab.waterReabs ? "#bbf7d0" : "#e0f2fe", stroke: "#16a34a", "stroke-width": "2" }, insetContent);
        svgEl("text", { x: 441, y: 108, "text-anchor": "middle", "font-size": "9.8", "font-weight": "700", fill: "#166534" }, insetContent).textContent =
          lab.waterReabs ? "Compacted Solid Waste" : "Watery Fibre Mixture";
        svgEl("text", { x: 441, y: 126, "text-anchor": "middle", "font-size": "8.8", fill: "#15803d" }, insetContent).textContent =
          lab.waterReabs ? "(Ready for Egestion)" : "Lots of water still inside";
        svgEl("text", { x: 441, y: 174, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: lab.waterReabs ? "#0284c7" : "#64748b" }, insetContent).textContent =
          lab.waterReabs ? "✓ H₂O & Salts Reabsorbed → Blood!" : "Click Reabsorb Water to recover H₂O";
      }
    }

    // --- RIGHT SIDE: Hands-On Action Lab Card ---
    const labCard = htmlEl("div", "bs-lab-card");
    const labHead = htmlEl("div", "bs-panel-head", "Hands-On Stage Actions");
    const labPrompt = htmlEl("div", "bs-inspect-body");
    const labActions = htmlEl("div", "bs-lab-actions");
    const labFb = htmlEl("div", "bs-lab-feedback");
    labFb.style.display = "none";
    labCard.appendChild(labHead);
    labCard.appendChild(labPrompt);
    labCard.appendChild(labActions);
    labCard.appendChild(labFb);
    side.appendChild(labCard);

    function setLabFb(kind, txt) {
      labFb.style.display = txt ? "" : "none";
      labFb.className = "bs-lab-feedback bs-fb-" + (kind || "hint");
      labFb.textContent = txt || "";
    }

    function renderLabActions(key) {
      labActions.innerHTML = "";
      setLabFb("", "");

      function addActBtn(text, done, onClick, disabled) {
        const b = htmlEl("button", "bs-action-btn" + (done ? " is-done" : ""), text);
        b.type = "button";
        if (done || disabled) b.disabled = true;
        b.addEventListener("click", () => {
          onClick();
          refreshStageUI();
        });
        labActions.appendChild(b);
      }

      if (key === "mouth") {
        labPrompt.textContent = "Perform BOTH mechanical and chemical digestion to prepare the cheese sandwich bolus:";
        addActBtn(
          lab.chews >= 3 ? "✓ Chewed (Surface Area 100%)" : "🦷 Chew with Teeth (" + lab.chews + "/3)",
          lab.chews >= 3,
          () => {
            lab.chews = Math.min(3, lab.chews + 1);
            setLabFb("ok", lab.chews >= 3
              ? "Great mechanical digestion! Chewing greatly increased surface area for enzymes."
              : "Chomp! Surface area is increasing (" + (25 + lab.chews * 25) + "%). Chew again!");
          }
        );
        addActBtn(
          lab.amylase ? "✓ Salivary Amylase Added" : "💧 Release Salivary Amylase",
          lab.amylase,
          () => {
            lab.amylase = true;
            setLabFb("ok", "Chemical digestion started! Salivary amylase begins breaking starch into maltose.");
          }
        );
      } else if (key === "oesophagus") {
        labPrompt.textContent = "Squeeze smooth muscles in waves (peristalsis) to move the bolus down to the stomach:";
        addActBtn(
          lab.peristalsis >= 3 ? "✓ Bolus Delivered to Stomach!" : "⬇️ Trigger Peristalsis Wave (" + lab.peristalsis + "/3)",
          lab.peristalsis >= 3,
          () => {
            lab.peristalsis = Math.min(3, lab.peristalsis + 1);
            setLabFb("ok", lab.peristalsis >= 3
              ? "Peristalsis complete! The bolus has entered the stomach."
              : "Smooth muscle wave squeezed the bolus further down the oesophagus!");
          }
        );
      } else if (key === "stomach") {
        labPrompt.textContent = "Kill bacteria, digest proteins chemically, and churn mechanically into chyme:";
        addActBtn(
          lab.hcl ? "✓ HCl Acid Secreted (pH 2)" : "🧪 Secrete HCl Acid",
          lab.hcl,
          () => { lab.hcl = true; setLabFb("ok", "HCl lowered pH to ~2, killing bacteria and activating pepsin!"); }
        );
        addActBtn(
          lab.pepsin ? "✓ Pepsin Active (Proteins → Peptides)" : "✂️ Release Pepsin Enzyme",
          lab.pepsin,
          () => {
            if (!lab.hcl) {
              setLabFb("warn", "Pepsin works best in strong acid! Secrete HCl Acid first.");
              return;
            }
            lab.pepsin = true;
            setLabFb("ok", "Pepsin is splitting long protein chains into shorter peptides!");
          }
        );
        addActBtn(
          lab.churned ? "✓ Churned into Chyme" : "🌀 Churn Muscular Walls",
          lab.churned,
          () => { lab.churned = true; setLabFb("ok", "Mechanical churning mixed food and gastric juice into acidic chyme."); }
        );
      } else if (key === "small-intestine") {
        labPrompt.textContent = "Finish breaking down all nutrients, then absorb them through the villi into the bloodstream:";
        addActBtn(
          lab.bile ? "✓ Bile Added (Fats Emulsified)" : "🟢 Add Bile (Liver/Gallbladder)",
          lab.bile,
          () => { lab.bile = true; setLabFb("ok", "Bile emulsified large fat globules into tiny droplets!"); }
        );
        addActBtn(
          lab.pancEnz ? "✓ Pancreatic Enzymes Added" : "✂️ Add Amylase, Protease & Lipase",
          lab.pancEnz,
          () => { lab.pancEnz = true; setLabFb("ok", "All polymers are now small soluble monomers (glucose, amino acids, fatty acids)!"); }
        );
        addActBtn(
          lab.absorbed ? "✓ Absorbed into Capillaries!" : "🩸 Absorb via Villi → Blood",
          lab.absorbed,
          () => {
            if (!lab.pancEnz || !lab.bile) {
              setLabFb("err", "Too big to cross the villi walls! Add Bile and Pancreatic Enzymes first to break down large molecules.");
              return;
            }
            lab.absorbed = true;
            setLabFb("ok", "Success! Glucose and amino acids diffused through villi into the circulatory system!");
          }
        );
      } else {
        labPrompt.textContent = "Reabsorb water back into the blood, then complete the final concept check:";
        addActBtn(
          lab.waterReabs ? "✓ Water & Salts Reabsorbed" : "💧 Reabsorb Water → Blood",
          lab.waterReabs,
          () => { lab.waterReabs = true; setLabFb("ok", "Water and mineral salts recovered into the bloodstream!"); }
        );
        if (!lab.egestionCheck) {
          addActBtn("Check: Passing faeces is EGESTION", false, () => {
            lab.egestionCheck = true;
            setLabFb("ok", "Correct! Passing undigested food is egestion (digestive), whereas kidneys filtering urea from blood is excretion!");
          });
          addActBtn("Check: Passing faeces is EXCRETION", false, () => {
            setLabFb("err", "Common trap! Excretion removes cellular metabolic wastes (like urea via kidneys). Undigested food leaving the gut is EGESTION.");
          });
        } else {
          addActBtn("✓ Concept Check Passed (Egestion)", true, () => {});
        }
      }
    }

    // --- Stage Details Card ---
    const detailCard = htmlEl("div", "bs-card bs-card-white");
    const stageTitle = htmlEl("div", "bs-inspect-title");
    const badgeRow = htmlEl("div", "bs-badge-row");
    const mechSec = htmlEl("div", "bs-detail-section");
    const chemSec = htmlEl("div", "bs-detail-section");
    const enzWrap = htmlEl("div", "bs-detail-section");
    const absSec = htmlEl("div", "bs-detail-section");
    const linkBox = htmlEl("div", "bs-syslink-box");
    detailCard.appendChild(stageTitle);
    detailCard.appendChild(badgeRow);
    detailCard.appendChild(mechSec);
    detailCard.appendChild(chemSec);
    detailCard.appendChild(enzWrap);
    detailCard.appendChild(absSec);
    detailCard.appendChild(linkBox);
    side.appendChild(detailCard);

    // --- Molecule Breakdown Card ---
    const molCard = htmlEl("div", "bs-card");
    molCard.appendChild(htmlEl("div", "bs-panel-head", "Meal Breakdown: Cheese Sandwich"));
    const molGrid = htmlEl("div", "bs-mol-grid");
    molCard.appendChild(molGrid);
    side.appendChild(molCard);

    const MOL_META = [
      { key: "starch",  name: "Carbohydrate (Starch)", color: "#d97706" },
      { key: "protein", name: "Protein",               color: "#7c3aed" },
      { key: "fat",     name: "Fats / Lipids",         color: "#eab308" },
      { key: "water",   name: "Water (H₂O)",           color: "#0ea5e9" }
    ];

    function renderMolecules(st) {
      molGrid.innerHTML = "";
      MOL_META.forEach(m => {
        const info = st.molecules[m.key];
        const card = htmlEl("div", "bs-mol-card");
        card.appendChild(htmlEl("div", "bs-mol-name", m.name));
        card.appendChild(htmlEl("div", "bs-mol-state", info.state));
        const dots = htmlEl("div", "bs-mol-dots");
        if (!info.chains.length) {
          dots.appendChild(htmlEl("span", "", "✓ Done"));
        } else {
          info.chains.forEach(lenArr => {
            const ch = htmlEl("span", "bs-mol-chain");
            for (let i = 0; i < lenArr[0]; i++) {
              const u = htmlEl("span", "bs-mol-unit");
              u.style.background = m.color;
              ch.appendChild(u);
            }
            dots.appendChild(ch);
          });
        }
        card.appendChild(dots);
        molGrid.appendChild(card);
      });
    }

    // --- Controls ---
    const bar = htmlEl("div", "bs-controls");
    const prevBtn = btn("← Previous");
    const nextBtn = btn("Next Stage →", "bs-btn-primary");
    const tourBtn = btn("▶ Auto-Play Tour");
    const lblBtn = btn(showLabels ? "Labels: On" : "Labels: Off", showLabels ? "bs-btn-active" : "");
    const resetLabBtn = btn("↺ Reset Lab");

    function stopTour() {
      if (tourTimer) { clearInterval(tourTimer); tourTimer = null; tourBtn.textContent = "▶ Auto-Play Tour"; }
    }

    prevBtn.addEventListener("click", () => { stopTour(); goTo(Math.max(0, currentIdx - 1)); });
    nextBtn.addEventListener("click", () => { stopTour(); goTo(Math.min(STAGE_ORDER.length - 1, currentIdx + 1)); });
    tourBtn.addEventListener("click", () => {
      if (tourTimer) { stopTour(); }
      else {
        if (currentIdx === STAGE_ORDER.length - 1) goTo(0);
        tourBtn.textContent = "⏸ Stop Tour";
        tourTimer = setInterval(() => {
          if (currentIdx < STAGE_ORDER.length - 1) goTo(currentIdx + 1);
          else stopTour();
        }, 2800);
      }
    });
    lblBtn.addEventListener("click", () => {
      showLabels = !showLabels;
      lblBtn.textContent = showLabels ? "Labels: On" : "Labels: Off";
      lblBtn.classList.toggle("bs-btn-active", showLabels);
      gLabels.style.display = showLabels ? "" : "none";
    });
    resetLabBtn.addEventListener("click", () => {
      stopTour();
      lab.chews = 0; lab.amylase = false; lab.peristalsis = 0;
      lab.hcl = false; lab.pepsin = false; lab.churned = false;
      lab.bile = false; lab.pancEnz = false; lab.absorbed = false;
      lab.waterReabs = false; lab.egestionCheck = false;
      root.classList.remove("bs-right");
      goTo(0);
    });

    bar.appendChild(prevBtn);
    bar.appendChild(nextBtn);
    bar.appendChild(tourBtn);
    bar.appendChild(lblBtn);
    bar.appendChild(resetLabBtn);
    addFullscreen(root, bar);
    root.appendChild(bar);

    function refreshStageUI() {
      const key = STAGE_ORDER[currentIdx];
      const st = DIGESTIVE_STAGES[key];
      const completedCount = STAGE_ORDER.filter(isStageDone).length;
      progTitle.textContent = "Digestion Lab: " + completedCount + "/5 Done";

      if (completedCount === 5) {
        root.classList.add("bs-right");
        notifyGroup(root, "check", true);
      }

      stageBtns.forEach((sb, i) => {
        const done = isStageDone(STAGE_ORDER[i]);
        sb.btn.classList.toggle("is-active", i === currentIdx);
        sb.btn.classList.toggle("is-completed", done);
        sb.num.textContent = done ? "✓" : String(i + 1);
      });

      progSteps.forEach((p, i) => {
        const done = isStageDone(STAGE_ORDER[i]);
        p.c.setAttribute("fill", done ? "#10b981" : i === currentIdx ? "#4f46e5" : "#e2e8f0");
        p.c.setAttribute("stroke", done ? "#059669" : i === currentIdx ? "#312e81" : "#94a3b8");
        p.t.setAttribute("fill", i === currentIdx ? "#1e1b4b" : "#475569");
        p.t.setAttribute("font-weight", i === currentIdx ? "800" : "600");
      });

      renderInset(key);
      renderLabActions(key);
      if (completedCount === 5) {
        setLabFb("ok", "🎉 Full Digestive Journey Completed! Nutrients absorbed into the bloodstream and water conserved.");
      }
    }

    function goTo(idx) {
      currentIdx = clamp(idx, 0, STAGE_ORDER.length - 1);
      const key = STAGE_ORDER[currentIdx];
      const st = DIGESTIVE_STAGES[key];

      prevBtn.disabled = currentIdx === 0;
      nextBtn.disabled = currentIdx === STAGE_ORDER.length - 1;

      STAGE_ORDER.forEach(k => { organEls[k].style.opacity = k === key ? "1" : "0.52"; });
      gBolus.setAttribute("transform", "translate(" + st.bolusPos.x + "," + st.bolusPos.y + ")");

      stageTitle.textContent = "Stage " + st.order + " of 5: " + st.label;
      badgeRow.innerHTML = "";
      badgeRow.appendChild(htmlEl("span", "bs-tag " + (st.hasMech ? "bs-tag-mech" : "bs-tag-none"),
        st.hasMech ? "✓ Mechanical Digestion" : "— No Mechanical"));
      badgeRow.appendChild(htmlEl("span", "bs-tag " + (st.hasChem ? "bs-tag-chem" : "bs-tag-none"),
        st.hasChem ? "✓ Chemical Digestion" : "— No New Enzymes"));
      badgeRow.appendChild(htmlEl("span", "bs-tag " + (st.hasAbs ? "bs-tag-abs" : "bs-tag-none"),
        st.hasAbs ? "✓ Absorption" : "— Minimal Absorption"));

      mechSec.innerHTML = "<span class='bs-detail-label'>Mechanical: </span>" + st.mech;
      chemSec.innerHTML = "<span class='bs-detail-label'>Chemical: </span>" + st.chem;
      enzWrap.innerHTML = "<span class='bs-detail-label'>Key Enzyme(s): </span>";
      enzWrap.appendChild(htmlEl("span", "bs-enzyme-pill", st.enzyme));
      absSec.innerHTML = "<span class='bs-detail-label'>Absorption: </span>" + st.absorption;
      linkBox.textContent = st.systemLink;

      renderMolecules(st);
      refreshStageUI();
    }

    gLabels.style.display = showLabels ? "" : "none";
    goTo(currentIdx);
  }

  /* =====================================================================
     MODE 3: Four-Systems Integration Hub (Pathway Builder + Watch Demo)
     ===================================================================== */

  function buildSystems(root, config) {
    header(root, config);

    const subKeys = ["oxygen", "glucose", "co2", "urea"];
    let activeKey = subKeys.includes(config.substance) ? config.substance : "oxygen";
    let subMode = "build"; // "build" (interactive pathway builder!) or "demo"
    let userRoute = [];
    const solved = { oxygen: false, glucose: false, co2: false, urea: false };

    const modeSwitch = htmlEl("div", "bs-mode-switch");
    const buildBtn = htmlEl("button", "bs-mode-btn is-active", "🧩 Build the Pathway (Challenge)");
    const demoBtn = htmlEl("button", "bs-mode-btn", "▶ Watch Demo");
    buildBtn.type = "button"; demoBtn.type = "button";
    modeSwitch.appendChild(buildBtn);
    modeSwitch.appendChild(demoBtn);
    root.appendChild(modeSwitch);

    const tabBar = htmlEl("div", "bs-tabs");
    const tabBtns = {};
    subKeys.forEach(k => {
      const b = htmlEl("button", "bs-tab", SUBSTANCES[k].label);
      b.type = "button";
      b.addEventListener("click", () => selectSubstance(k));
      tabBar.appendChild(b);
      tabBtns[k] = b;
    });
    root.appendChild(tabBar);

    const grid = htmlEl("div", "bs-grid");
    const stageWrap = htmlEl("div", "bs-stage-wrap");
    const side = htmlEl("div", "bs-side");
    grid.appendChild(stageWrap);
    grid.appendChild(side);
    root.appendChild(grid);

    const svg = svgEl("svg", {
      class: "bs-svg",
      viewBox: "0 0 600 390",
      role: "img",
      "aria-label": "Four body systems working together diagram"
    }, stageWrap);

    svgEl("rect", { x: 8, y: 8, width: 584, height: 374, rx: 12, fill: "#ffffff", stroke: "#e2e8f0" }, svg);

    const paths = {
      oxygen:  "M 118 96 L 296 195 L 486 195",
      glucose: "M 118 294 L 296 195 L 486 195",
      co2:     "M 486 195 L 296 195 L 118 96",
      urea:    "M 486 195 L 296 195 L 486 318"
    };

    [
      "M 118 96 L 296 195",
      "M 118 294 L 296 195",
      "M 296 195 L 486 195",
      "M 296 195 L 486 318"
    ].forEach(d => {
      svgEl("path", { d, fill: "none", stroke: "#e2e8f0", "stroke-width": "10", "stroke-linecap": "round" }, svg);
    });

    const activeTrack = svgEl("path", {
      d: paths[activeKey], fill: "none", stroke: "#dc2626", "stroke-width": "6", "stroke-linecap": "round", "stroke-dasharray": "8 6"
    }, svg);

    const subDots = [];
    for (let i = 0; i < 6; i++) {
      subDots.push(svgEl("circle", { r: 5.5, fill: "#dc2626", stroke: "#ffffff", "stroke-width": "1.5" }, svg));
    }

    const nodeDefs = {
      resp:  { x: 34,  y: 44,  w: 168, h: 92, fill: "#fce7f3", stroke: "#db2777", title: "Respiratory System", sub: "Lungs & Alveoli (O₂ / CO₂)" },
      dig:   { x: 34,  y: 252, w: 168, h: 92, fill: "#fef3c7", stroke: "#d97706", title: "Digestive System",   sub: "Small Intestine Villi (Glucose)" },
      circ:  { x: 222, y: 146, w: 150, h: 98, fill: "#fee2e2", stroke: "#dc2626", title: "Circulatory System", sub: "Heart & Blood (Transport)" },
      cells: { x: 422, y: 140, w: 152, h: 106, fill: "#eef2ff", stroke: "#4f46e5", title: "Body & Muscle Cells", sub: "Glucose + O₂ → CO₂ + ATP" },
      excr:  { x: 422, y: 274, w: 152, h: 86, fill: "#ccfbf1", stroke: "#0d9488", title: "Excretory System",   sub: "Kidneys (Filter Urea)" }
    };

    const nodeEls = {};
    Object.keys(nodeDefs).forEach(k => {
      const n = nodeDefs[k];
      const g = svgEl("g", { class: "bs-clickable", tabindex: "0", role: "button", "aria-label": n.title }, svg);
      svgEl("rect", { x: n.x, y: n.y, width: n.w, height: n.h, rx: 12, fill: n.fill, stroke: n.stroke, "stroke-width": "2.2" }, g);
      svgEl("text", { x: n.x + n.w / 2, y: n.y + 36, "text-anchor": "middle", "font-size": "11.5", "font-weight": "800", fill: "#0f172a" }, g).textContent = n.title;
      svgEl("text", { x: n.x + n.w / 2, y: n.y + 56, "text-anchor": "middle", "font-size": "9.2", "font-weight": "600", fill: "#334155" }, g).textContent = n.sub;
      g.addEventListener("click", () => handleNodeClick(k));
      g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleNodeClick(k); } });
      nodeEls[k] = g;
    });

    // Right-hand Card
    const missionCard = htmlEl("div", "bs-mission-box");
    const mTitle = htmlEl("div", "bs-mission-title");
    const mDesc = htmlEl("div", "bs-mission-desc");
    const chipsWrap = htmlEl("div", "bs-route-chips");
    const routeFb = htmlEl("div", "bs-lab-feedback");
    routeFb.style.display = "none";
    missionCard.appendChild(mTitle);
    missionCard.appendChild(mDesc);
    missionCard.appendChild(chipsWrap);
    missionCard.appendChild(routeFb);
    side.appendChild(missionCard);

    const card = htmlEl("div", "bs-card bs-card-white");
    const badge = htmlEl("span", "bs-inspect-sys");
    const title = htmlEl("div", "bs-inspect-title");
    const summary = htmlEl("div", "bs-inspect-body");
    const stepList = htmlEl("ol", "bs-step-list");
    const takeBox = htmlEl("div", "bs-syslink-box");
    card.appendChild(badge);
    card.appendChild(title);
    card.appendChild(summary);
    card.appendChild(stepList);
    card.appendChild(takeBox);
    side.appendChild(card);

    const bar = htmlEl("div", "bs-controls");
    const resetRouteBtn = btn("↺ Clear Pathway");
    resetRouteBtn.addEventListener("click", () => { userRoute = []; renderSystemsUI(); });
    bar.appendChild(resetRouteBtn);
    addFullscreen(root, bar);
    root.appendChild(bar);

    function setRouteFb(kind, txt) {
      routeFb.style.display = txt ? "" : "none";
      routeFb.className = "bs-lab-feedback bs-fb-" + (kind || "hint");
      routeFb.textContent = txt || "";
    }

    function handleNodeClick(nodeKey) {
      if (subMode !== "build") return;
      const s = SUBSTANCES[activeKey];
      if (solved[activeKey]) return;
      const expected = s.route[userRoute.length];
      if (nodeKey === expected) {
        userRoute.push(nodeKey);
        if (userRoute.length === s.route.length) {
          solved[activeKey] = true;
          const totalSolved = subKeys.filter(k => solved[k]).length;
          setRouteFb("ok", "✓ Pathway complete! (" + totalSolved + "/4 substances routed)");
          if (totalSolved === 4) {
            root.classList.add("bs-right");
            notifyGroup(root, "check", true);
          }
        } else {
          setRouteFb("ok", "✓ Correct step (" + nodeDefs[nodeKey].title + ")! Now click the next system in the pathway.");
        }
      } else {
        const hintMap = {
          resp: "Hint: Think about which system exchanges O₂ and CO₂ with the air.",
          dig: "Hint: Which system breaks down food and absorbs glucose?",
          circ: "Hint: Which system is the transport highway carrying substances in blood?",
          cells: "Hint: Where does cellular respiration happen (using O₂ + glucose and making CO₂)?",
          excr: "Hint: Which system filters urea from the blood to make urine?"
        };
        setRouteFb("err", "Not " + nodeDefs[nodeKey].title + " next. " + (hintMap[expected] || "Try another organ system."));
      }
      renderSystemsUI();
    }

    function renderSystemsUI() {
      const s = SUBSTANCES[activeKey];
      const showFlow = subMode === "demo" || solved[activeKey];

      subKeys.forEach(sk => {
        tabBtns[sk].classList.toggle("is-active", sk === activeKey);
        tabBtns[sk].textContent = (solved[sk] ? "✓ " : "") + SUBSTANCES[sk].label;
      });

      missionCard.style.display = subMode === "build" ? "" : "none";
      resetRouteBtn.style.display = subMode === "build" ? "" : "none";

      mTitle.textContent = "Mission: Route " + s.label;
      mDesc.textContent = s.missionPrompt;
      missionCard.className = "bs-mission-box" + (solved[activeKey] ? " is-success" : "");

      chipsWrap.innerHTML = "";
      s.route.forEach((rk, i) => {
        if (i > 0) chipsWrap.appendChild(htmlEl("span", "bs-route-arrow", "→"));
        const filled = solved[activeKey] || i < userRoute.length;
        const isNext = !solved[activeKey] && i === userRoute.length;
        const txt = filled ? nodeDefs[rk].title : ("Step " + (i + 1) + ": ?");
        chipsWrap.appendChild(htmlEl("span", "bs-route-chip" + (filled ? " is-filled" : isNext ? " is-next" : ""), txt));
      });

      activeTrack.setAttribute("d", paths[activeKey]);
      activeTrack.setAttribute("stroke", s.color);
      activeTrack.style.opacity = showFlow ? "1" : "0.18";
      subDots.forEach(d => {
        d.setAttribute("fill", s.color);
        d.style.display = showFlow ? "" : "none";
      });

      Object.keys(nodeEls).forEach(nk => {
        if (subMode === "build" && !solved[activeKey]) {
          nodeEls[nk].style.opacity = userRoute.includes(nk) ? "1" : "0.85";
        } else {
          nodeEls[nk].style.opacity = s.activeNodes.includes(nk) ? "1" : "0.38";
        }
      });

      badge.textContent = s.badge;
      title.textContent = showFlow ? ("Pathway: " + s.label) : "Complete the pathway to unlock full notes";
      summary.textContent = s.summary;
      stepList.innerHTML = "";
      if (showFlow) {
        s.steps.forEach(st => stepList.appendChild(htmlEl("li", "", st)));
      } else {
        stepList.appendChild(htmlEl("li", "", "Click the organ system boxes on the diagram in order to trace " + s.label + "."));
      }
      takeBox.textContent = "Key Idea: " + s.takeaway;
    }

    function selectSubstance(k) {
      activeKey = k;
      userRoute = [];
      setRouteFb("", "");
      renderSystemsUI();
    }

    buildBtn.addEventListener("click", () => {
      subMode = "build";
      buildBtn.classList.add("is-active");
      demoBtn.classList.remove("is-active");
      renderSystemsUI();
    });
    demoBtn.addEventListener("click", () => {
      subMode = "demo";
      demoBtn.classList.add("is-active");
      buildBtn.classList.remove("is-active");
      renderSystemsUI();
    });

    selectSubstance(activeKey);

    let phase = 0, lastTs = 0;
    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (!document.hidden && (subMode === "demo" || solved[activeKey])) {
        phase = (phase + dt * 0.28) % 1;
        const len = activeTrack.getTotalLength();
        for (let i = 0; i < subDots.length; i++) {
          const t = (phase + i / subDots.length) % 1;
          const pt = activeTrack.getPointAtLength(t * len);
          subDots[i].setAttribute("cx", pt.x.toFixed(1));
          subDots[i].setAttribute("cy", pt.y.toFixed(1));
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* =====================================================================
     MODE 4: Formative Assessment (with Visual Clues & Streak)
     ===================================================================== */

  function renderAssessVisual(container, visualKey) {
    container.innerHTML = "";
    const svg = svgEl("svg", { viewBox: "0 0 380 96", class: "bs-svg", role: "img", "aria-label": "Context diagram" }, container);
    svgEl("rect", { x: 2, y: 2, width: 376, height: 92, rx: 8, fill: "#ffffff", stroke: "#e2e8f0" }, svg);

    const vk = visualKey || "";
    if (vk.startsWith("cardio")) {
      svgEl("rect", { x: 18, y: 22, width: 96, height: 52, rx: 10, fill: "#fce7f3", stroke: "#db2777", "stroke-width": "1.8" }, svg);
      svgEl("text", { x: 66, y: 46, "text-anchor": "middle", "font-size": "10", "font-weight": "700", fill: "#9d174d" }, svg).textContent = "Lungs / Alveoli";
      svgEl("text", { x: 66, y: 60, "text-anchor": "middle", "font-size": "8.5", fill: "#be185d" }, svg).textContent = "O₂ in · CO₂ out";

      svgEl("rect", { x: 146, y: 22, width: 88, height: 52, rx: 10, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": "1.8" }, svg);
      svgEl("text", { x: 190, y: 46, "text-anchor": "middle", "font-size": "10", "font-weight": "700", fill: "#991b1b" }, svg).textContent = "Heart (Pump)";
      svgEl("text", { x: 190, y: 60, "text-anchor": "middle", "font-size": "8.5", fill: "#b91c1c" }, svg).textContent = "Double Loop";

      svgEl("rect", { x: 266, y: 22, width: 96, height: 52, rx: 10, fill: "#fef3c7", stroke: "#d97706", "stroke-width": "1.8" }, svg);
      svgEl("text", { x: 314, y: 46, "text-anchor": "middle", "font-size": "10", "font-weight": "700", fill: "#92400e" }, svg).textContent = "Muscle Cells";
      svgEl("text", { x: 314, y: 60, "text-anchor": "middle", "font-size": "8.5", fill: "#b45309" }, svg).textContent = "Respiration → ATP";

      svgEl("path", { d: "M 114 38 L 146 38", stroke: "#dc2626", "stroke-width": "2.5" }, svg);
      svgEl("path", { d: "M 146 58 L 114 58", stroke: "#2563eb", "stroke-width": "2.5" }, svg);
      svgEl("path", { d: "M 234 38 L 266 38", stroke: "#dc2626", "stroke-width": "2.5" }, svg);
      svgEl("path", { d: "M 266 58 L 234 58", stroke: "#2563eb", "stroke-width": "2.5" }, svg);
    } else if (vk.startsWith("digestive")) {
      const stages = ["Mouth", "Oesophagus", "Stomach", "Small Int.", "Large Int."];
      stages.forEach((lbl, i) => {
        const x = 12 + i * 73;
        const active =
          (vk.includes("mouth") && i === 0) ||
          (vk.includes("oesophagus") && i === 1) ||
          (vk.includes("stomach") && i === 2) ||
          (vk.includes("small") && i === 3) ||
          (vk.includes("large") && i === 4);
        svgEl("rect", {
          x, y: 26, width: 64, height: 42, rx: 8,
          fill: active ? "#4f46e5" : "#f1f5f9", stroke: active ? "#312e81" : "#94a3b8", "stroke-width": "1.6"
        }, svg);
        svgEl("text", {
          x: x + 32, y: 51, "text-anchor": "middle", "font-size": "9", "font-weight": "700",
          fill: active ? "#ffffff" : "#334155"
        }, svg).textContent = lbl;
      });
    } else {
      const boxes = [
        [14, "#fce7f3", "#db2777", "Respiratory"],
        [106, "#fef3c7", "#d97706", "Digestive"],
        [198, "#fee2e2", "#dc2626", "Circulatory"],
        [290, "#ccfbf1", "#0d9488", "Excretory"]
      ];
      boxes.forEach(([x, fill, stroke, lbl]) => {
        svgEl("rect", { x, y: 24, width: 78, height: 46, rx: 8, fill, stroke, "stroke-width": "1.8" }, svg);
        svgEl("text", { x: x + 39, y: 51, "text-anchor": "middle", "font-size": "9.5", "font-weight": "700", fill: "#0f172a" }, svg).textContent = lbl;
      });
    }
  }

  function buildAssess(root, config) {
    header(root, config);

    const rawItems = (config.items || []).slice();
    const items = (config.shuffle ? shuffleCopy(rawItems) : rawItems).map(it => ({
      ...it,
      options: config.shuffle ? shuffleCopy(it.options) : it.options.slice()
    }));

    if (!items.length) {
      root.appendChild(htmlEl("div", "bs-feedback bs-fb-warn", "No assessment items configured."));
      return;
    }

    let idx = 0;
    let streak = 0;
    const state = items.map(() => ({ selected: null, checked: false, correct: false, revealed: false }));

    const progBar = htmlEl("div", "bs-progress-bar");
    const progLeft = htmlEl("div", "");
    const progText = htmlEl("span");
    const streakBadge = htmlEl("span", "bs-streak-badge");
    streakBadge.style.marginLeft = "0.5rem";
    streakBadge.style.display = "none";
    progLeft.appendChild(progText);
    progLeft.appendChild(streakBadge);
    const pipsWrap = htmlEl("div", "bs-pips");
    progBar.appendChild(progLeft);
    progBar.appendChild(pipsWrap);
    root.appendChild(progBar);

    const qCard = htmlEl("div", "bs-card bs-card-white");
    const visualWrap = htmlEl("div", "bs-assess-visual");
    const qPrompt = htmlEl("div", "bs-q-prompt");
    const choicesWrap = htmlEl("div", "bs-choices");
    const feedbackEl = htmlEl("div", "bs-feedback");
    feedbackEl.style.display = "none";
    qCard.appendChild(visualWrap);
    qCard.appendChild(qPrompt);
    qCard.appendChild(choicesWrap);
    qCard.appendChild(feedbackEl);
    root.appendChild(qCard);

    const bar = htmlEl("div", "bs-controls");
    const checkBtn = btn("Check Answer", "bs-btn-primary");
    const hintBtn = btn("Hint");
    const showBtn = btn("Show Answer");
    const prevBtn = btn("← Previous");
    const nextBtn = btn("Next →");
    const resetBtn = btn("↺ Reset");

    bar.appendChild(checkBtn);
    if (config.hints !== false) bar.appendChild(hintBtn);
    if (!config.noSolution) bar.appendChild(showBtn);
    bar.appendChild(prevBtn);
    bar.appendChild(nextBtn);
    bar.appendChild(resetBtn);
    addFullscreen(root, bar);
    root.appendChild(bar);

    if (config.hints !== false) {
      const det = htmlEl("details", "bs-ref-details");
      det.appendChild(htmlEl("summary", "", "Reference Key: Four Body Systems"));
      const tbl = htmlEl("table", "bs-ref-table");
      tbl.innerHTML =
        "<thead><tr><th>System</th><th>Key Organs</th><th>Main Role</th></tr></thead>" +
        "<tbody>" +
        "<tr><td><strong>Respiratory</strong></td><td>Trachea, lungs, alveoli</td><td>Takes in O₂ and exhales waste CO₂ via gas exchange.</td></tr>" +
        "<tr><td><strong>Circulatory</strong></td><td>Heart, arteries, veins, capillaries</td><td>Double-loop transport of O₂, glucose, CO₂, and urea in blood.</td></tr>" +
        "<tr><td><strong>Digestive</strong></td><td>Mouth, oesophagus, stomach, small &amp; large intestines</td><td>Breaks down food (mechanical + enzymes) and absorbs nutrients &amp; water.</td></tr>" +
        "<tr><td><strong>Excretory</strong></td><td>Kidneys, ureters, bladder</td><td>Filters metabolic waste (urea) and excess water/salts from blood as urine.</td></tr>" +
        "</tbody>";
      det.appendChild(tbl);
      root.appendChild(det);
    }

    function updateBlockState() {
      const allDone = state.every(s => s.checked || s.revealed);
      const allRight = state.every(s => s.correct);
      root.classList.toggle("bs-right", allDone && allRight);
      root.classList.toggle("bs-wrong", allDone && !allRight);
      root.classList.toggle("bs-answered", !allDone && state.some(s => s.checked));
    }

    function renderPips() {
      pipsWrap.innerHTML = "";
      items.forEach((_, i) => {
        const st = state[i];
        const cls = "bs-pip" +
          (i === idx ? " is-current" : "") +
          (st.checked && st.correct ? " is-right" : "") +
          (st.checked && !st.correct ? " is-wrong" : "");
        const p = htmlEl("button", cls, String(i + 1));
        p.type = "button";
        p.setAttribute("aria-label", "Question " + (i + 1));
        p.addEventListener("click", () => { idx = i; render(); });
        pipsWrap.appendChild(p);
      });
    }

    function render() {
      const item = items[idx];
      const st = state[idx];
      const score = state.filter(s => s.correct).length;
      progText.textContent = "Question " + (idx + 1) + " of " + items.length + "  ·  Score: " + score + "/" + items.length;
      streakBadge.style.display = streak >= 2 ? "" : "none";
      streakBadge.textContent = "🔥 Streak: " + streak;
      renderPips();
      renderAssessVisual(visualWrap, item.visual);

      qPrompt.textContent = item.prompt;
      choicesWrap.innerHTML = "";

      item.options.forEach(opt => {
        const b = htmlEl("button", "bs-choice-btn", opt.label);
        b.type = "button";
        if (st.selected === opt.id) b.classList.add("is-selected");
        if (st.checked || st.revealed) {
          if (opt.correct) b.classList.add("is-correct");
          else if (st.selected === opt.id) b.classList.add("is-incorrect");
          b.disabled = true;
        }
        b.addEventListener("click", () => {
          if (st.checked || st.revealed) return;
          st.selected = opt.id;
          render();
        });
        choicesWrap.appendChild(b);
      });

      if (st.checked) {
        setFeedback(feedbackEl, st.correct ? "ok" : "err", (st.correct ? "Correct! " : "Not quite. ") + item.explanation);
      } else if (st.revealed) {
        setFeedback(feedbackEl, "hint", "Answer shown. " + item.explanation);
      } else {
        setFeedback(feedbackEl, "", "");
      }

      checkBtn.disabled = !st.selected || st.checked || st.revealed;
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === items.length - 1;
      updateBlockState();
    }

    checkBtn.addEventListener("click", () => {
      const item = items[idx];
      const st = state[idx];
      if (!st.selected) return;
      const chosen = item.options.find(o => o.id === st.selected);
      st.checked = true;
      st.correct = !!(chosen && chosen.correct);
      streak = st.correct ? streak + 1 : 0;
      render();
      if (state.every(s => s.checked || s.revealed)) {
        notifyGroup(root, "check", state.every(s => s.correct));
      }
    });

    hintBtn.addEventListener("click", () => setFeedback(feedbackEl, "hint", "Hint: " + items[idx].hint));
    showBtn.addEventListener("click", () => {
      state[idx].revealed = true;
      state[idx].checked = false;
      streak = 0;
      render();
      if (state.every(s => s.checked || s.revealed)) notifyGroup(root, "answer", false);
    });
    prevBtn.addEventListener("click", () => { if (idx > 0) { idx--; render(); } });
    nextBtn.addEventListener("click", () => { if (idx < items.length - 1) { idx++; render(); } });
    resetBtn.addEventListener("click", () => {
      state.forEach(s => { s.selected = null; s.checked = false; s.correct = false; s.revealed = false; });
      idx = 0; streak = 0;
      root.classList.remove("bs-right", "bs-wrong", "bs-answered");
      render();
    });

    render();
  }

  /* =====================================================================
     Bootstrap
     ===================================================================== */

  function initBlock(root) {
    const b64 = root.getAttribute("data-bs");
    if (!b64) return;
    let config;
    try {
      config = decodeConfig(b64);
    } catch (err) {
      return;
    }
    instanceSeq += 1;
    root.innerHTML = "";

    if (config.mode === "digestive") {
      buildDigestive(root, config);
    } else if (config.mode === "systems") {
      buildSystems(root, config);
    } else if (config.mode === "assess") {
      buildAssess(root, config);
    } else {
      buildCardioRespiratory(root, config);
    }
  }

  function initAll() {
    document.querySelectorAll(".bs-block[data-bs]").forEach(initBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
