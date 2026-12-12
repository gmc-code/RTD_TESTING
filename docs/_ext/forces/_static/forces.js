/* forces - force diagrams for Year 7 (balanced / unbalanced, contact and
   non-contact) and Year 10 (net force, F = ma, ramps and pulleys).

   Objects are drawn on an SVG stage.  Force arrows start at the edge of
   an object and their length is in proportion to the size of the force.

     build    students add arrows from the palette and size them
     analyse  the arrows are drawn; students work out the net force,
              whether it is balanced, the change in motion (and a = F/m)
     missing  some arrows are drawn; students add the missing force

   forces.py has read the content and passes the answer (and the
   palette, scale and options) as base64 JSON in data-frc.

   Directions are angles (degrees, anticlockwise from "right"): up, down,
   left and right, and on a ramp that rises to the right at angle theta
   also up-slope, down-slope, away (out of the slope) and into.

   Each object ("body") has a frame for working out the net force: the
   world (x right, y up) or, on a ramp, the slope (x up the slope, y out
   of it).  Most scenes have one body, "main"; the pulley scenes have two,
   "A" and "B".  In the SVG the y axis points down, so screen vectors
   flip y. */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const FONT = "Arial, Helvetica, sans-serif";
  const MAX_LEN = 140;            // length of an arrow for the biggest force (:max:)
  const MIN_LEN = 28;             // shortest arrow drawn for a force that is not 0 (head + a bit of shaft)
  const HEAD = 11;                // arrow head length
  const WORLD_DIRS = ["up", "down", "left", "right"];
  const SLOPE_DIRS = ["up-slope", "down-slope", "away", "into"];
  const ARROW = { up: "↑", down: "↓", left: "←", right: "→",
    "up-slope": "↗", "down-slope": "↙", away: "↖", into: "↘" };
  const DIR_NAME = { up: "up", down: "down", left: "left", right: "right",
    "up-slope": "up the slope", "down-slope": "down the slope",
    away: "out of the slope", into: "into the slope" };
  const WAY = { up: "upwards", down: "downwards", left: "to the left", right: "to the right",
    "up-slope": "up the slope", "down-slope": "down the slope",
    away: "away from the slope", into: "into the slope" };
  const OPPOSITE = { up: "down", down: "up", left: "right", right: "left",
    "up-slope": "down-slope", "down-slope": "up-slope", away: "into", into: "away" };
  const WORLD_ANGLE = { right: 0, up: 90, left: 180, down: 270 };
  const FRAMES = {
    world: {
      x: { name: "horizontal", pos: "right", neg: "left" },
      y: { name: "vertical", pos: "up", neg: "down" },
    },
    slope: {
      x: { name: "along the slope", pos: "up-slope", neg: "down-slope" },
      y: { name: "at right angles to the slope", pos: "away", neg: "into" },
    },
  };
  const RESISTIVE = ["friction", "drag"];
  let blockCounter = 0;

  /* =====================================================================
     helpers
     ===================================================================== */

  function htmlEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function button(text, extra) {
    const b = htmlEl("button", "frc-btn" + (extra ? " " + extra : ""), text);
    b.type = "button";
    return b;
  }

  function fmt(n) {
    return String(Math.round(n * 100) / 100);
  }

  function parseNum(text) {
    const clean = String(text || "").replace(",", ".").replace(/[^0-9.\-]/g, "");
    if (!clean || clean === "." || clean === "-") return NaN;
    return parseFloat(clean);
  }

  function sgn(v, tol) {
    const t = tol || 1e-9;
    return v > t ? 1 : v < -t ? -1 : 0;
  }

  function capitalise(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  function decodeConfig(text) {
    const bytes = Uint8Array.from(atob(text), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder("utf-8").decode(bytes));
  }

  function rad(deg) {
    return deg * Math.PI / 180;
  }

  // rotate a screen vector by a physics angle (anticlockwise on the screen)
  function rotS(v, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1];
  }

  /* =====================================================================
     scenes: the object (drawn round 0,0), its box (where the arrows start)
     and its surroundings
     ===================================================================== */

  const INK = "#1f2937";

  const SCENES = {
    box: {
      box: [-60, -40, 120, 80], env: "floor", ground: 40, surface: "floor",
      draw(g) {
        svgEl("rect", { x: -60, y: -40, width: 120, height: 80, rx: 3, fill: "#e0b07a",
          stroke: "#8a5a2b", "stroke-width": 2.5 }, g);
        [-13, 13].forEach(y => svgEl("line", { x1: -60, y1: y, x2: 60, y2: y, stroke: "#b07f4a",
          "stroke-width": 2 }, g));
        svgEl("line", { x1: -60, y1: -40, x2: 60, y2: 40, stroke: "#b07f4a", "stroke-width": 2 }, g);
      },
    },
    "push-box": {
      box: [-60, -40, 120, 80], env: "floor", ground: 40, surface: "floor",
      extent: [-130, -80, 70, 40],
      draw(g) {
        SCENES.box.draw(g);
        const p = svgEl("g", { opacity: 0.55, stroke: "#334155", "stroke-width": 5,
          "stroke-linecap": "round", fill: "none" }, g);
        svgEl("circle", { cx: -108, cy: -64, r: 11, fill: "#94a3b8", stroke: "none" }, p);
        svgEl("path", { d: "M-104,-52 L-96,-6 M-96,-6 L-112,40 M-96,-6 L-78,40 " +
          "M-101,-40 L-62,-22 M-101,-36 L-62,-6" }, p);
      },
    },
    book: {
      box: [-55, -14, 110, 28], env: "table", ground: 14, surface: "table",
      draw(g) {
        svgEl("rect", { x: -55, y: -14, width: 110, height: 28, rx: 3, fill: "#475569",
          stroke: INK, "stroke-width": 2 }, g);
        svgEl("rect", { x: 40, y: -10, width: 12, height: 20, fill: "#f8fafc" }, g);
        svgEl("rect", { x: -38, y: -6, width: 50, height: 7, rx: 1, fill: "#cbd5e1" }, g);
      },
    },
    car: {
      box: [-82, -38, 164, 74], env: "floor", ground: 36, surface: "road",
      draw(g) {
        svgEl("path", { d: "M-80,22 L-80,-4 Q-78,-14 -62,-16 L-42,-18 L-24,-38 L28,-38 " +
          "L50,-18 L72,-14 Q82,-10 82,4 L82,22 Z", fill: "#94a3b8", stroke: INK,
          "stroke-width": 2.5, "stroke-linejoin": "round" }, g);
        svgEl("path", { d: "M-34,-18 L-20,-33 L0,-33 L0,-18 Z M6,-18 L6,-33 L25,-33 L40,-18 Z",
          fill: "#e0f2fe", stroke: INK, "stroke-width": 1.5 }, g);
        [-50, 52].forEach(x => {
          svgEl("circle", { cx: x, cy: 22, r: 14, fill: INK }, g);
          svgEl("circle", { cx: x, cy: 22, r: 5, fill: "#cbd5e1" }, g);
        });
        svgEl("rect", { x: 70, y: -8, width: 9, height: 6, rx: 2, fill: "#fde68a" }, g);
      },
    },
    skydiver: {
      box: [-34, -40, 68, 52], extent: [-40, -42, 40, 40], env: "sky",
      draw(g) {
        const p = svgEl("g", { stroke: "#4338ca", "stroke-width": 7, "stroke-linecap": "round",
          fill: "none" }, g);
        svgEl("path", { d: "M0,-20 L0,10 M0,-12 L-32,-30 M0,-12 L32,-30 M0,10 L-22,34 M0,10 L22,34" }, p);
        svgEl("circle", { cx: 0, cy: -31, r: 9, fill: "#fcd34d", stroke: INK, "stroke-width": 1.5 }, g);
      },
    },
    parachutist: {
      box: [-60, -100, 120, 118], extent: [-62, -102, 62, 42], env: "sky",
      draw(g) {
        svgEl("path", { d: "M-60,-70 Q0,-130 60,-70 Q45,-78 30,-72 Q15,-80 0,-72 Q-15,-80 -30,-72 " +
          "Q-45,-78 -60,-70 Z", fill: "#facc15", stroke: INK, "stroke-width": 2 }, g);
        svgEl("path", { d: "M-20,-98 Q-15,-80 -15,-76 M20,-98 Q15,-80 15,-76", stroke: "#ca8a04",
          "stroke-width": 2, fill: "none" }, g);
        svgEl("path", { d: "M-60,-70 L-4,-8 M-30,-72 L-3,-8 M30,-72 L3,-8 M60,-70 L4,-8",
          stroke: "#64748b", "stroke-width": 1.2, fill: "none" }, g);
        const p = svgEl("g", { stroke: "#4338ca", "stroke-width": 6, "stroke-linecap": "round",
          fill: "none" }, g);
        svgEl("path", { d: "M0,-6 L0,18 M0,-2 L-6,-12 M0,-2 L6,-12 M0,18 L-7,38 M0,18 L7,38" }, p);
        svgEl("circle", { cx: 0, cy: -14, r: 7, fill: "#fcd34d", stroke: INK, "stroke-width": 1.5 }, g);
      },
    },
    rocket: {
      box: [-30, -72, 60, 122], env: "sky",
      draw(g, config) {
        const thrust = config.forces.some(f => f.group === "applied" && f.dir === "up");
        if (thrust) {
          svgEl("path", { d: "M-11,46 Q-6,64 0,84 Q6,64 11,46 Z", fill: "#fb923c" }, g);
          svgEl("path", { d: "M-6,46 Q0,60 0,70 Q0,60 6,46 Z", fill: "#fde047" }, g);
        }
        svgEl("path", { d: "M-16,22 L-30,48 L-16,42 Z M16,22 L30,48 L16,42 Z", fill: "#475569",
          stroke: INK, "stroke-width": 1.5 }, g);
        svgEl("path", { d: "M-16,-46 Q-14,-62 0,-72 Q14,-62 16,-46 L16,46 L-16,46 Z",
          fill: "#e5e7eb", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }, g);
        svgEl("path", { d: "M-16,-46 Q-14,-62 0,-72 Q14,-62 16,-46 Z", fill: "#475569" }, g);
        svgEl("circle", { cx: 0, cy: -22, r: 7, fill: "#93c5fd", stroke: INK, "stroke-width": 1.5 }, g);
      },
    },
    ball: {
      box: [-26, -26, 52, 52], env: "sky",
      draw(g) {
        svgEl("circle", { cx: 0, cy: 0, r: 26, fill: "#fde047", stroke: INK, "stroke-width": 2.5 }, g);
        svgEl("path", { d: "M-24,-8 Q0,6 24,-8 M-20,14 Q0,26 20,14", stroke: "#a16207",
          "stroke-width": 2, fill: "none" }, g);
      },
    },
    boat: {
      box: [-85, -40, 170, 65], env: "water", water: 8, surface: "water",
      draw(g) {
        svgEl("rect", { x: -28, y: -40, width: 46, height: 36, rx: 3, fill: "#f1f5f9",
          stroke: INK, "stroke-width": 2 }, g);
        svgEl("rect", { x: -20, y: -32, width: 12, height: 10, fill: "#bae6fd" }, g);
        svgEl("rect", { x: 0, y: -32, width: 12, height: 10, fill: "#bae6fd" }, g);
        svgEl("path", { d: "M-85,-5 L85,-5 L64,25 L-64,25 Z", fill: "#a16207", stroke: INK,
          "stroke-width": 2.5, "stroke-linejoin": "round" }, g);
        svgEl("line", { x1: -80, y1: 3, x2: 80, y2: 3, stroke: "#fef3c7", "stroke-width": 3 }, g);
      },
    },
    stone: {
      box: [-27, -23, 54, 46], env: "underwater", surface: "water",
      draw(g) {
        svgEl("path", { d: "M-26,4 Q-27,-16 -10,-22 Q8,-25 20,-14 Q28,-4 25,10 Q20,22 2,22 " +
          "Q-20,23 -26,4 Z", fill: "#78716c", stroke: INK, "stroke-width": 2.5 }, g);
        svgEl("path", { d: "M-12,-10 Q-4,-14 4,-12", stroke: "#a8a29e", "stroke-width": 3,
          fill: "none", "stroke-linecap": "round" }, g);
      },
    },
    cyclist: {
      box: [-60, -70, 120, 110], env: "floor", ground: 40, surface: "road",
      draw(g) {
        [-36, 38].forEach(x => {
          svgEl("circle", { cx: x, cy: 20, r: 20, fill: "none", stroke: INK, "stroke-width": 3.5 }, g);
          svgEl("circle", { cx: x, cy: 20, r: 3, fill: INK }, g);
        });
        svgEl("path", { d: "M-36,20 L-8,20 L18,-8 L-14,-8 Z M-8,20 L-18,-16 M38,20 L24,-16 L30,-20 " +
          "M-24,-16 L-12,-16", stroke: "#0f766e", "stroke-width": 4, fill: "none",
          "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
        const p = svgEl("g", { stroke: "#4338ca", "stroke-width": 7, "stroke-linecap": "round",
          "stroke-linejoin": "round", fill: "none" }, g);
        svgEl("path", { d: "M-16,-18 L4,-50 L26,-20 M-16,-18 L4,0 L-6,18 M4,-50 L20,-36" }, p);
        svgEl("circle", { cx: 10, cy: -60, r: 9, fill: "#fcd34d", stroke: INK, "stroke-width": 1.5 }, g);
      },
    },
    plane: {
      box: [-90, -15, 180, 30], extent: [-95, -40, 95, 32], env: "sky",
      draw(g) {
        svgEl("path", { d: "M-78,-6 L-92,-38 L-72,-38 L-54,-8 Z", fill: "#94a3b8", stroke: INK,
          "stroke-width": 2 }, g);
        svgEl("ellipse", { cx: 0, cy: 0, rx: 90, ry: 15, fill: "#e2e8f0", stroke: INK,
          "stroke-width": 2.5 }, g);
        svgEl("path", { d: "M70,-6 Q86,-4 90,0 L70,0 Z", fill: "#93c5fd" }, g);
        for (let x = -50; x <= 50; x += 14) {
          svgEl("circle", { cx: x, cy: -4, r: 3, fill: "#60a5fa" }, g);
        }
        svgEl("path", { d: "M-12,4 L22,4 L-4,28 L-30,28 Z", fill: "#94a3b8", stroke: INK,
          "stroke-width": 2 }, g);
      },
    },
    hanging: {
      box: [-35, -28, 70, 56], env: "ceiling",
      draw(g, config) {
        svgEl("rect", { x: -35, y: -28, width: 70, height: 56, rx: 4, fill: "#9ca3af",
          stroke: "#374151", "stroke-width": 2.5 }, g);
        const kg = bodyMass(config, "main");
        svgEl("text", { x: 0, y: 6, "text-anchor": "middle", "font-family": FONT,
          "font-weight": 700, "font-size": kg && kg >= 100 ? 15 : 17, fill: "#1f2937" }, g).textContent =
          kg ? kg + " kg" : "kg";
        svgEl("path", { d: "M-8,-28 Q0,-40 8,-28", stroke: "#374151", "stroke-width": 3,
          fill: "none" }, g);
      },
    },
  };


  /* ---------- the new scenes: a ramp and two pulleys ----------
     These have a build(config) that returns the whole layout: the bodies
     (where each object is, its rotation, its box and its picture), any
     ropes and the parts that do not move (drawStatic). */

  function crate(g, hw, hh, kg, labelX) {
    svgEl("rect", { x: -hw, y: -hh, width: hw * 2, height: hh * 2, rx: 3, fill: "#e0b07a",
      stroke: "#8a5a2b", "stroke-width": 2.5 }, g);
    [-hh / 3, hh / 3].forEach(y => svgEl("line", { x1: -hw, y1: y, x2: hw, y2: y, stroke: "#b07f4a",
      "stroke-width": 2 }, g));
    if (kg) {
      svgEl("text", { x: labelX || 0, y: 6, "text-anchor": "middle", "font-family": FONT,
        "font-weight": 700, "font-size": 16, fill: "#451a03", stroke: "#e0b07a", "stroke-width": 3.5,
        "paint-order": "stroke", "stroke-linejoin": "round" }, g).textContent = kg + " kg";
    }
  }

  function massBlock(g, letter, hw, hh, kg, labelX) {
    const lx = labelX || 0;
    svgEl("rect", { x: -hw, y: -hh, width: hw * 2, height: hh * 2, rx: 4, fill: "#9ca3af",
      stroke: "#374151", "stroke-width": 2.5 }, g);
    svgEl("text", { x: lx, y: kg ? -6 : 7, "text-anchor": "middle", "font-family": FONT,
      "font-weight": 700, "font-size": 20, fill: "#111827" }, g).textContent = letter;
    if (kg) {
      svgEl("text", { x: lx, y: 17, "text-anchor": "middle", "font-family": FONT,
        "font-weight": 700, "font-size": 16, fill: "#1f2937" }, g).textContent = kg + " kg";
    }
  }

  function pulleyWheel(g, cx, cy, r) {
    svgEl("circle", { cx: cx, cy: cy, r: r, fill: "#e5e7eb", stroke: "#374151", "stroke-width": 3 }, g);
    svgEl("circle", { cx: cx, cy: cy, r: r * 0.55, fill: "none", stroke: "#9ca3af", "stroke-width": 2 }, g);
    svgEl("circle", { cx: cx, cy: cy, r: 4, fill: "#374151" }, g);
  }

  function bodyMass(config, id) {
    const b = (config.bodies || []).find(x => x.id === id);
    return b && b.mass ? b.mass : null;
  }

  SCENES.ramp = {
    build(config) {
      const th = config.angle || 30;
      const hw = 56, hh = 34;
      const geo = rampGeometry(th, hh, 170);
      return {
        env: "plain", surface: "ramp",
        bodies: [{ id: "main", at: [0, 0], rot: th, box: [-hw, -hh, hw * 2, hh * 2], onSurface: true,
          surface: "ramp", draw: g => crate(g, hw, hh, bodyMass(config, "main"), -hw * 0.5) }],
        ropes: [],
        rampPoly: [geo.bottom, geo.top, [geo.top[0], geo.gy]], floorY: geo.gy,
        drawStatic(bg, vb, s) { drawRamp(bg, vb, geo, th, s); },
      };
    },
  };

  SCENES.pulley = {
    build(config) {
      const W = [0, -120], R = 70, half = 28;
      return {
        env: "plain", extent: [-110, -210, 110, 240],
        bodies: [
          { id: "A", at: [-R, 120], rot: 0, box: [-half, -half, half * 2, half * 2], onSurface: false,
            draw: g => massBlock(g, "A", half, half, bodyMass(config, "A")) },
          { id: "B", at: [R, 200], rot: 0, box: [-half, -half, half * 2, half * 2], onSurface: false,
            draw: g => massBlock(g, "B", half, half, bodyMass(config, "B")) },
        ],
        ropes: [{ from: [-R, W[1]], body: "A", attach: [0, -half] },
          { from: [R, W[1]], body: "B", attach: [0, -half] }],
        drawStatic(bg, vb) {
          svgEl("rect", { x: vb[0], y: vb[1], width: vb[2], height: 14, fill: "#cbd5e1" }, bg);
          svgEl("line", { x1: vb[0], y1: vb[1] + 14, x2: vb[0] + vb[2], y2: vb[1] + 14, stroke: "#64748b",
            "stroke-width": 3 }, bg);
          svgEl("line", { x1: 0, y1: vb[1] + 14, x2: 0, y2: W[1], stroke: "#64748b", "stroke-width": 5 }, bg);
          svgEl("path", { d: "M" + (-R) + "," + W[1] + " A" + R + "," + R + " 0 0 1 " + R + "," + W[1],
            fill: "none", stroke: "#78350f", "stroke-width": 3 }, bg);
          pulleyWheel(bg, W[0], W[1], R - 2);
        },
      };
    },
  };

  SCENES["table-pulley"] = {
    build(config) {
      const ahw = 50, ahh = 32, bh = 28;
      const wheel = [172, -14], wr = 18;
      return {
        env: "plain", surface: "table",
        bodies: [
          { id: "A", at: [-90, -ahh], rot: 0, box: [-ahw, -ahh, ahw * 2, ahh * 2], onSurface: true,
            surface: "table", draw: g => massBlock(g, "A", ahw, ahh, bodyMass(config, "A")) },
          { id: "B", at: [wheel[0] + wr, 150], rot: 0, box: [-bh, -bh, bh * 2, bh * 2], onSurface: false,
            draw: g => massBlock(g, "B", bh, bh, bodyMass(config, "B")) },
        ],
        ropes: [{ from: [wheel[0], wheel[1] - wr], body: "A", attach: [ahw, 0] },
          { from: [wheel[0] + wr, wheel[1]], body: "B", attach: [0, -bh] }],
        drawStatic(bg, vb, s) {
          const floor = vb[1] + vb[3] - 22;
          if (s && s.baselines) s.baselines.push(floor, 0);
          svgEl("rect", { x: vb[0], y: floor, width: vb[2], height: 22, fill: "#f1f5f9" }, bg);
          svgEl("line", { x1: vb[0], y1: floor, x2: vb[0] + vb[2], y2: floor, stroke: "#64748b",
            "stroke-width": 3 }, bg);
          svgEl("rect", { x: vb[0] - 10, y: 0, width: 170 - vb[0], height: 12, fill: "#b45309",
            stroke: "#78350f", "stroke-width": 2 }, bg);
          [vb[0] + 40, 120].forEach(x => svgEl("rect", { x: x, y: 12, width: 14, height: floor - 12,
            fill: "#b45309", stroke: "#78350f", "stroke-width": 2 }, bg));
          svgEl("path", { d: "M150,0 L" + wheel[0] + "," + wheel[1], stroke: "#64748b", "stroke-width": 5 }, bg);
          svgEl("path", { d: "M" + wheel[0] + "," + (wheel[1] - wr) + " A" + wr + "," + wr + " 0 0 1 " +
            (wheel[0] + wr) + "," + wheel[1], fill: "none", stroke: "#78350f", "stroke-width": 3 }, bg);
          pulleyWheel(bg, wheel[0], wheel[1], wr);
        },
      };
    },
  };

  // the ramp and slope line, shared by "ramp" and "ramp-pulley"
  function rampGeometry(th, hh, s2) {
    const t = rad(th);
    const P = [hh * Math.sin(t), hh * Math.cos(t)];          // under the middle of the box
    const e = [Math.cos(t), -Math.sin(t)];                   // up the slope (screen)
    const gy = P[1] + 120;
    const s1 = (gy - P[1]) / Math.sin(t);
    return { t: t, P: P, e: e, gy: gy, bottom: [P[0] - e[0] * s1, gy],
      top: [P[0] + e[0] * s2, P[1] + e[1] * s2] };
  }

  function drawRamp(bg, vb, geo, th, s) {
    const { gy, bottom, top, t } = geo;
    if (s && s.baselines) s.baselines.push(gy);
    const right = vb[0] + vb[2];
    svgEl("rect", { x: vb[0], y: gy, width: vb[2], height: vb[1] + vb[3] - gy, fill: "#f1f5f9" }, bg);
    svgEl("line", { x1: vb[0], y1: gy, x2: right, y2: gy, stroke: "#64748b", "stroke-width": 3 }, bg);
    svgEl("path", { d: "M" + bottom.join(",") + " L" + top.join(",") + " L" + top[0] + "," + gy + " Z",
      fill: "#ecd9b9", stroke: "#8a5a2b", "stroke-width": 2.5, "stroke-linejoin": "round" }, bg);
    const r = Math.min(44, Math.max(22, (geo.P[0] - bottom[0]) * 0.38));
    if (bottom[0] > vb[0]) {
      svgEl("path", { d: "M" + (bottom[0] + r) + "," + gy + " A" + r + "," + r + " 0 0 0 " +
        (bottom[0] + r * Math.cos(t)) + "," + (gy - r * Math.sin(t)), fill: "none",
        stroke: "#8a5a2b", "stroke-width": 1.5 }, bg);
      const tight = bottom[0] + r + 76 > geo.P[0];
      svgEl("text", { x: tight ? bottom[0] - 8 : bottom[0] + r + 8, y: gy - 8,
        "text-anchor": tight ? "end" : "start", "font-family": FONT, "font-size": 15,
        "font-weight": 700, fill: "#78350f" }, bg).textContent = fmt(th) + "°";
    } else {
      svgEl("text", { x: top[0] - 12, y: gy - 12, "text-anchor": "end", "font-family": FONT,
        "font-size": 15, "font-weight": 700, fill: "#78350f" }, bg).textContent = "slope " + fmt(th) + "°";
    }
  }

  // a block on a ramp, pulled up the slope by a string over a pulley at the
  // top to a mass hanging down the far side
  SCENES["ramp-pulley"] = {
    build(config) {
      const th = config.angle || 30;
      const hw = 56, hh = 34, bh = 30, wr = 26;
      const geo = rampGeometry(th, hh, 150);
      const n = [-Math.sin(geo.t), -Math.cos(geo.t)];        // out of the slope (screen)
      // the wheel, on a bracket just past the top of the ramp; the string from
      // the middle of A's face runs parallel to the slope onto the top of the wheel
      const W = [geo.top[0] + geo.e[0] * 32 + n[0] * (hh - wr), geo.top[1] + geo.e[1] * 32 + n[1] * (hh - wr)];
      const T1 = [W[0] + n[0] * wr, W[1] + n[1] * wr];
      const T2 = [W[0] + wr, W[1]];
      return {
        env: "plain", surface: "ramp", extent: [geo.top[0] - 40, W[1] - wr - 30, W[0] + wr + 60, geo.gy],
        bodies: [
          { id: "A", at: [0, 0], rot: th, box: [-hw, -hh, hw * 2, hh * 2], onSurface: true, surface: "ramp",
            draw: g => massBlock(g, "A", hw, hh, bodyMass(config, "A"), -hw * 0.52) },
          { id: "B", at: [T2[0], W[1] + 150], rot: 0, box: [-bh, -bh, bh * 2, bh * 2], onSurface: false,
            draw: g => massBlock(g, "B", bh, bh, bodyMass(config, "B")) },
        ],
        ropes: [{ from: T1, body: "A", attach: [hw, 0] }, { from: T2, body: "B", attach: [0, -bh] }],
        rampPoly: [geo.bottom, geo.top, [geo.top[0], geo.gy]], floorY: geo.gy,
        obstacles: [[W[0] - wr - 4, W[1] - wr - 4, W[0] + wr + 4, W[1] + wr + 4]],
        drawStatic(bg, vb, s) {
          drawRamp(bg, vb, geo, th, s);
          svgEl("path", { d: "M" + geo.top.join(",") + " L" + W.join(","), stroke: "#64748b",
            "stroke-width": 6, "stroke-linecap": "round" }, bg);
          svgEl("path", { d: "M" + T1.join(",") + " A" + wr + "," + wr + " 0 0 1 " + T2.join(","),
            fill: "none", stroke: "#78350f", "stroke-width": 3 }, bg);
          pulleyWheel(bg, W[0], W[1], wr - 2);
        },
      };
    },
  };

  // a load hanging from a moving pulley block, held up by n sections of one
  // rope that run between it and a fixed block on the ceiling (block and tackle).
  // One continuous rope, pulled down at its free end:
  //   even n: tied to the fixed block at section 0; moving wheels join sections
  //           (0,1), (2,3) ...; fixed wheels join (1,2), (3,4) ...
  //   odd n:  tied to the moving block at section 0; fixed wheels join (0,1),
  //           (2,3) ...; moving wheels join (1,2), (3,4) ...
  // and a last fixed wheel turns the rope from section n-1 down to the free end.
  SCENES["block-and-tackle"] = {
    build(config) {
      const strands = Math.max(2, Math.min(6, config.strands || 2));
      const even = strands % 2 === 0;
      const hw = Math.max(58, 16 * (strands - 1) + 24), hh = 36;
      const at = [0, 120];
      const top = at[1] - hh;
      const fixedBottom = top - 200;
      // the rope sections line up with where the tension arrows start
      const span = Math.min(2 * hw - 16, 32 * (strands - 1));
      const xs = [];
      for (let k = 0; k < strands; k++) xs.push(-span / 2 + k * span / (strands - 1));
      const r = (xs[1] - xs[0]) / 2;
      const pairs = first => {
        const out = [];
        for (let k = first; k + 1 < strands; k += 2) out.push((xs[k] + xs[k + 1]) / 2);
        return out;
      };
      const movingWheels = pairs(even ? 0 : 1);
      const fixedWheels = pairs(even ? 1 : 0).concat([xs[strands - 1] + r]);
      const last = fixedWheels[fixedWheels.length - 1];
      const freeX = last + r;                       // the free end drops off the last wheel
      const knot = (g, x, y) => {
        svgEl("circle", { cx: x, cy: y, r: 5, fill: "#78350f", stroke: "#ffffff", "stroke-width": 1.5 }, g);
      };
      return {
        env: "plain", extent: [-hw - 30, fixedBottom - 60, freeX + 120, at[1] + hh],
        bodies: [{ id: "main", at: at, rot: 0, box: [-hw, -hh, hw * 2, hh * 2], onSurface: false,
          draw: g => {
            svgEl("rect", { x: -hw, y: -hh + 14, width: hw * 2, height: hh * 2 - 14, rx: 4, fill: "#9ca3af",
              stroke: "#374151", "stroke-width": 2.5 }, g);
            svgEl("text", { x: 0, y: 20, "text-anchor": "middle", "font-family": FONT, "font-weight": 700,
              "font-size": 15, fill: "#111827" }, g).textContent = "load";
            // the moving pulley block on top of the load
            svgEl("rect", { x: -span / 2 - 12, y: -hh, width: span + 24, height: 14, rx: 6, fill: "#cbd5e1",
              stroke: "#374151", "stroke-width": 2 }, g);
            movingWheels.forEach(cx => svgEl("circle", { cx: cx, cy: -hh, r: r, fill: "#e5e7eb",
              stroke: "#374151", "stroke-width": 2 }, g));
            if (!even) knot(g, xs[0], -hh);         // odd: the rope is tied to the moving block
          } }],
        ropes: xs.map(x => ({ from: [x, fixedBottom], body: "main", attach: [x, -hh] })),
        drawStatic(bg, vb) {
          svgEl("rect", { x: vb[0], y: vb[1], width: vb[2], height: 14, fill: "#cbd5e1" }, bg);
          svgEl("line", { x1: vb[0], y1: vb[1] + 14, x2: vb[0] + vb[2], y2: vb[1] + 14, stroke: "#64748b",
            "stroke-width": 3 }, bg);
          svgEl("line", { x1: 0, y1: vb[1] + 14, x2: 0, y2: fixedBottom - r - 14, stroke: "#64748b",
            "stroke-width": 5 }, bg);
          // the fixed pulley block
          const fl = Math.min(xs[0], ...fixedWheels) - r - 6, fr = Math.max(...fixedWheels) + r + 6;
          svgEl("rect", { x: fl, y: fixedBottom - r - 14, width: fr - fl, height: r + 14, rx: 6, fill: "#cbd5e1",
            stroke: "#374151", "stroke-width": 2 }, bg);
          fixedWheels.forEach(cx => svgEl("circle", { cx: cx, cy: fixedBottom, r: r, fill: "#e5e7eb",
            stroke: "#374151", "stroke-width": 2 }, bg));
          if (even) knot(bg, xs[0], fixedBottom);   // even: the rope is tied to the fixed block
          // the free end, straight down off the right of the last wheel
          const pullY = fixedBottom + 70;
          svgEl("line", { x1: freeX, y1: fixedBottom, x2: freeX, y2: pullY, stroke: "#78350f",
            "stroke-width": 3 }, bg);
          svgEl("circle", { cx: freeX, cy: pullY + 8, r: 8, fill: "#fcd34d", stroke: "#78350f",
            "stroke-width": 2 }, bg);
          svgEl("text", { x: freeX + 14, y: pullY + 13, "font-family": FONT, "font-size": 13, "font-weight": 600,
            fill: "#475569" }, bg).textContent = "pulled here";
          svgEl("text", { x: fl - 10, y: fixedBottom - 4, "text-anchor": "end", "font-family": FONT,
            "font-size": 13, "font-weight": 600, fill: "#475569" }, bg).textContent =
            strands + " rope sections hold up the load";
          svgEl("text", { x: fl - 10, y: fixedBottom + 13, "text-anchor": "end", "font-family": FONT,
            "font-size": 12, fill: "#64748b" }, bg).textContent =
            "● = where the rope is tied";
        },
      };
    },
  };

  /* ---------- non-contact scenes: magnets, electromagnets, electrostatics ---------- */

  function barMagnet(g, x, y, w, h, leftPole) {
    const hw = w / 2;
    const lc = leftPole === "N" ? "#dc2626" : "#2563eb";
    const rc = leftPole === "N" ? "#2563eb" : "#dc2626";
    const rp = leftPole === "N" ? "S" : "N";
    svgEl("rect", { x: x, y: y, width: hw, height: h, fill: lc, stroke: INK, "stroke-width": 2 }, g);
    svgEl("rect", { x: x + hw, y: y, width: hw, height: h, fill: rc, stroke: INK, "stroke-width": 2 }, g);
    svgEl("text", { x: x + hw / 2, y: y + h / 2 + 6, "text-anchor": "middle", "font-family": FONT,
      "font-weight": 700, "font-size": 16, fill: "#ffffff" }, g).textContent = leftPole;
    svgEl("text", { x: x + hw * 1.5, y: y + h / 2 + 6, "text-anchor": "middle", "font-family": FONT,
      "font-weight": 700, "font-size": 16, fill: "#ffffff" }, g).textContent = rp;
  }

  SCENES.electromagnet = {
    build() {
      const hw = 44, hh = 26;
      return {
        env: "plain", extent: [-140, -245, 140, 120],
        bodies: [{ id: "main", at: [0, 0], rot: 0, box: [-hw, -hh, hw * 2, hh * 2], onSurface: false,
          draw: g => {
            svgEl("rect", { x: -hw, y: -hh, width: hw * 2, height: hh * 2, rx: 4, fill: "#94a3b8",
              stroke: "#334155", "stroke-width": 2.5 }, g);
            svgEl("line", { x1: -hw + 8, y1: -hh + 7, x2: hw - 8, y2: -hh + 7, stroke: "#e2e8f0",
              "stroke-width": 2.5, "stroke-linecap": "round" }, g);
            svgEl("text", { x: 0, y: 6, "text-anchor": "middle", "font-family": FONT,
              "font-weight": 700, "font-size": 14, fill: "#0f172a" }, g).textContent = "Steel";
          } }],
        ropes: [],
        drawStatic(bg, vb) {
          svgEl("rect", { x: vb[0], y: vb[1], width: vb[2], height: 14, fill: "#cbd5e1" }, bg);
          svgEl("line", { x1: vb[0], y1: vb[1] + 14, x2: vb[0] + vb[2], y2: vb[1] + 14,
            stroke: "#64748b", "stroke-width": 3 }, bg);
          svgEl("line", { x1: 0, y1: vb[1] + 14, x2: 0, y2: -215, stroke: "#64748b",
            "stroke-width": 6 }, bg);
          // iron core
          svgEl("rect", { x: -34, y: -215, width: 68, height: 46, rx: 4, fill: "#475569",
            stroke: INK, "stroke-width": 2 }, bg);
          // copper coil windings
          for (let y = -209; y <= -179; y += 7) {
            svgEl("rect", { x: -42, y: y, width: 84, height: 5, rx: 2.5, fill: "#d97706",
              stroke: "#92400e", "stroke-width": 1 }, bg);
          }
          // pole face
          svgEl("rect", { x: -38, y: -171, width: 76, height: 8, rx: 2, fill: "#dc2626",
            stroke: INK, "stroke-width": 1.5 }, bg);
          // subtle magnetic field arcs
          [-24, 0, 24].forEach(x => {
            svgEl("path", { d: "M" + x + ",-161 Q" + (x * 1.15) + ",-144 " + x + ",-130",
              fill: "none", stroke: "#db2777", "stroke-width": 1.5, "stroke-dasharray": "4,4",
              opacity: 0.45 }, bg);
          });
          svgEl("text", { x: 52, y: -188, "font-family": FONT, "font-size": 13,
            "font-weight": 600, fill: "#475569" }, bg).textContent = "Electromagnet";
        },
      };
    },
  };

  SCENES["van-de-graaff"] = {
    build() {
      const hw = 38, hh = 14;
      return {
        env: "plain", extent: [-140, -155, 140, 295],
        bodies: [{ id: "main", at: [0, -10], rot: 0, box: [-hw, -hh, hw * 2, hh * 2], onSurface: false,
          draw: g => {
            svgEl("path", { d: "M-38,-8 L38,-8 L30,10 L-30,10 Z", fill: "#e2e8f0",
              stroke: "#475569", "stroke-width": 2, "stroke-linejoin": "round" }, g);
            svgEl("line", { x1: -41, y1: -8, x2: 41, y2: -8, stroke: "#64748b",
              "stroke-width": 3, "stroke-linecap": "round" }, g);
            [-20, 0, 20].forEach(x => {
              svgEl("text", { x: x, y: 5, "text-anchor": "middle", "font-family": FONT,
                "font-weight": 700, "font-size": 13, fill: "#ca8a04" }, g).textContent = "+";
            });
          } }],
        ropes: [],
        drawStatic(bg) {
          const cy = 196, r = 44;
          // base and insulating column
          svgEl("rect", { x: -16, y: cy + r - 6, width: 32, height: 44, fill: "#e2e8f0",
            stroke: "#64748b", "stroke-width": 2 }, bg);
          svgEl("rect", { x: -54, y: cy + r + 34, width: 108, height: 18, rx: 4, fill: "#475569",
            stroke: INK, "stroke-width": 2 }, bg);
          // metallic dome
          svgEl("circle", { cx: 0, cy: cy, r: r, fill: "#cbd5e1", stroke: "#334155",
            "stroke-width": 2.5 }, bg);
          svgEl("ellipse", { cx: -14, cy: cy - 16, rx: 12, ry: 7, fill: "#f8fafc",
            opacity: 0.85, transform: "rotate(-28 -14 " + (cy - 16) + ")" }, bg);
          // + charges on dome
          [[-24, -18], [0, -28], [24, -18], [-28, 8], [28, 8]].forEach(([dx, dy]) => {
            svgEl("text", { x: dx, y: cy + dy + 5, "text-anchor": "middle", "font-family": FONT,
              "font-weight": 700, "font-size": 15, fill: "#ca8a04" }, bg).textContent = "+";
          });
          // subtle electric field lines
          [-26, 0, 26].forEach(x => {
            svgEl("path", { d: "M" + x + "," + (cy - r - 4) + " L" + (x * 1.15) + "," + (cy - r - 28),
              stroke: "#ca8a04", "stroke-width": 1.5, "stroke-dasharray": "4,4",
              opacity: 0.45 }, bg);
          });
          svgEl("text", { x: 56, y: cy + 4, "font-family": FONT, "font-size": 13,
            "font-weight": 600, fill: "#475569" }, bg).textContent = "Van de Graaff (+)";
        },
      };
    },
  };

  SCENES["charged-rod"] = {
    build() {
      const r = 24;
      return {
        env: "plain", extent: [-150, -230, 150, 120],
        bodies: [{ id: "main", at: [0, 0], rot: 0, box: [-r, -r, r * 2, r * 2], onSurface: false,
          draw: g => {
            svgEl("circle", { cx: 0, cy: 0, r: r, fill: "#fef9c3", stroke: "#a16207",
              "stroke-width": 2.5 }, g);
            svgEl("text", { x: 0, y: 7, "text-anchor": "middle", "font-family": FONT,
              "font-weight": 700, "font-size": 20, fill: "#ca8a04" }, g).textContent = "+";
          } }],
        ropes: [],
        drawStatic(bg) {
          svgEl("rect", { x: -105, y: -198, width: 210, height: 22, rx: 11, fill: "#312e81",
            stroke: INK, "stroke-width": 2 }, bg);
          [-72, -36, 0, 36, 72].forEach(x => {
            svgEl("text", { x: x, y: -182, "text-anchor": "middle", "font-family": FONT,
              "font-weight": 700, "font-size": 17, fill: "#fde047" }, bg).textContent = "−";
          });
          [-24, 0, 24].forEach(x => {
            svgEl("path", { d: "M" + x + ",-173 L" + x + ",-144", stroke: "#ca8a04",
              "stroke-width": 1.5, "stroke-dasharray": "4,4", opacity: 0.45 }, bg);
          });
          svgEl("text", { x: 0, y: -208, "text-anchor": "middle", "font-family": FONT,
            "font-size": 13, "font-weight": 600, fill: "#475569" }, bg).textContent = "Charged rod (−)";
        },
      };
    },
  };

  SCENES.maglev = {
    build() {
      const hw = 86, hh = 26;
      return {
        env: "plain", extent: [-160, -150, 160, 130],
        bodies: [{ id: "main", at: [0, 0], rot: 0, box: [-hw, -hh, hw * 2, hh * 2], onSurface: false,
          draw: g => {
            svgEl("path", { d: "M-86,18 L-86,-14 Q-86,-26 -72,-26 L44,-26 Q76,-26 86,6 L86,18 Z",
              fill: "#f8fafc", stroke: INK, "stroke-width": 2.5, "stroke-linejoin": "round" }, g);
            svgEl("path", { d: "M42,-20 L62,-20 Q74,-12 78,0 L42,0 Z", fill: "#7dd3fc",
              stroke: INK, "stroke-width": 1.5 }, g);
            [-68, -42, -16, 10].forEach(x => {
              svgEl("rect", { x: x, y: -16, width: 18, height: 12, rx: 2, fill: "#bae6fd",
                stroke: INK, "stroke-width": 1.2 }, g);
            });
            svgEl("line", { x1: -84, y1: 6, x2: 84, y2: 6, stroke: "#2563eb", "stroke-width": 3 }, g);
            // underside N magnet strip
            svgEl("rect", { x: -66, y: 18, width: 132, height: 8, rx: 2, fill: "#dc2626",
              stroke: INK, "stroke-width": 1.5 }, g);
            [-42, 0, 42].forEach(x => {
              svgEl("text", { x: x, y: 25, "text-anchor": "middle", "font-family": FONT,
                "font-weight": 700, "font-size": 8, fill: "#ffffff" }, g).textContent = "N";
            });
          } }],
        ropes: [],
        drawStatic(bg, vb) {
          const ty = 64;
          // guideway track
          svgEl("rect", { x: vb[0], y: ty + 10, width: vb[2], height: 22, fill: "#cbd5e1",
            stroke: "#64748b", "stroke-width": 2 }, bg);
          svgEl("rect", { x: vb[0], y: ty, width: vb[2], height: 10, fill: "#dc2626",
            stroke: INK, "stroke-width": 1.5 }, bg);
          for (let x = -220; x <= 220; x += 60) {
            svgEl("text", { x: x, y: ty + 8, "text-anchor": "middle", "font-family": FONT,
              "font-weight": 700, "font-size": 9, fill: "#ffffff" }, bg).textContent = "N";
          }
          // subtle repulsion arcs in air gap
          [-48, 0, 48].forEach(x => {
            svgEl("path", { d: "M" + (x - 10) + ",42 Q" + x + ",34 " + (x + 10) + ",42 " +
              "M" + (x - 10) + ",52 Q" + x + ",60 " + (x + 10) + ",52", fill: "none",
              stroke: "#db2777", "stroke-width": 1.5, opacity: 0.5 }, bg);
          });
          svgEl("text", { x: vb[0] + vb[2] - 16, y: ty + 26, "text-anchor": "end", "font-family": FONT,
            "font-size": 12, "font-weight": 600, fill: "#475569" }, bg).textContent = "Magnetic track (N)";
        },
      };
    },
  };

  SCENES["bar-magnets"] = {
    build(config) {
      const hw = 58, hh = 22;
      const mag = (config.forces || []).find(f => f.group === "magnetic");
      const repel = config.poles ? config.poles === "repel" : (!mag || mag.dir === "right");
      return {
        env: "floor", ground: hh, surface: "table", extent: [-310, -145, 240, 130],
        bodies: [{ id: "main", at: [80, 0], rot: 0, box: [-hw, -hh, hw * 2, hh * 2], onSurface: true,
          surface: "table", draw: g => barMagnet(g, -hw, -hh, hw * 2, hh * 2, "N") }],
        ropes: [],
        drawStatic(bg) {
          const fx = -285, fw = 116;
          barMagnet(bg, fx, -hh, fw, hh * 2, repel ? "S" : "N");
          // clamp holding the fixed magnet
          svgEl("rect", { x: fx - 12, y: -hh - 6, width: 12, height: hh * 2 + 6, rx: 2,
            fill: "#64748b", stroke: INK, "stroke-width": 1.5 }, bg);
          svgEl("text", { x: fx + fw / 2, y: -hh - 10, "text-anchor": "middle", "font-family": FONT,
            "font-size": 13, "font-weight": 600, fill: "#475569" }, bg).textContent = "Fixed magnet";
        },
      };
    },
  };

  // the layout of a scene: the single-object scenes are made into one body
  function buildScene(config) {
    const s = SCENES[config.scene] || SCENES.box;
    const layout = s.build ? s.build(config) : {
      env: s.env, ground: s.ground, surface: s.surface, water: s.water, extent: s.extent,
      bodies: [{ id: "main", at: [0, 0], rot: 0, box: s.box, onSurface: s.ground !== undefined,
        surface: s.surface, draw: g => s.draw(g, config) }],
      ropes: [],
    };
    if (config.env) {
      layout.env = config.env;
      const onFloor = config.env === "floor" || config.env === "table";
      if (onFloor) {
        if (layout.ground === undefined && layout.bodies.length === 1) {
          const b = layout.bodies[0];
          layout.ground = b.at[1] + b.box[1] + b.box[3];
        }
        layout.surface = config.env === "table" ? "table" : "floor";
      } else {
        layout.ground = undefined;
        layout.surface = config.env === "water" || config.env === "underwater" ? "water" : undefined;
      }
      layout.bodies.forEach(b => {
        b.onSurface = onFloor;
        b.surface = layout.surface;
      });
    }
    return layout;
  }

  function drawEnvironment(bg, fg, s, vb) {
    const [vx, vy, vw, vh] = vb;
    const right = vx + vw, bottom = vy + vh;
    s.baselines = [];
    const bgFill = s.env === "sky" ? "#eff6ff" : s.env === "space" ? "#e0e7ff" : "#ffffff";
    svgEl("rect", { x: vx, y: vy, width: vw, height: vh, fill: bgFill }, bg);
    if (s.env === "space") {
      [[0.12, 0.16], [0.28, 0.09], [0.46, 0.2], [0.72, 0.12], [0.88, 0.22],
        [0.16, 0.78], [0.34, 0.86], [0.68, 0.82], [0.86, 0.74], [0.92, 0.48]].forEach(([fx, fy], i) => {
        svgEl("circle", { cx: vx + vw * fx, cy: vy + vh * fy, r: i % 3 === 0 ? 2.6 : 1.7,
          fill: "#6366f1", opacity: 0.45 }, bg);
      });
    }
    if (s.env === "sky") {
      [[vx + vw * 0.15, vy + 50], [right - vw * 0.18, vy + 90], [vx + vw * 0.22, bottom - 70]].forEach(([x, y]) => {
        const c = svgEl("g", { fill: "#ffffff", opacity: 0.95 }, bg);
        svgEl("ellipse", { cx: x, cy: y, rx: 40, ry: 13 }, c);
        svgEl("ellipse", { cx: x + 18, cy: y - 9, rx: 22, ry: 13 }, c);
      });
    }
    if (s.env === "floor" || s.env === "table") {
      const gy = s.env === "floor" ? s.ground : bottom - 24;
      s.baselines.push(gy);
      if (s.env === "table") s.baselines.push(14);
      svgEl("rect", { x: vx, y: gy, width: vw, height: bottom - gy, fill: "#f1f5f9" }, bg);
      svgEl("line", { x1: vx, y1: gy, x2: right, y2: gy, stroke: "#64748b", "stroke-width": 3 }, bg);
      for (let x = vx + 6; x < right; x += 18) {
        svgEl("line", { x1: x, y1: gy + 3, x2: x - 12, y2: gy + 15, stroke: "#94a3b8",
          "stroke-width": 1.5 }, bg);
      }
      if (s.env === "table") {
        svgEl("rect", { x: -150, y: 14, width: 300, height: 11, rx: 2, fill: "#b45309",
          stroke: "#78350f", "stroke-width": 2 }, bg);
        [-135, 121].forEach(x => svgEl("rect", { x: x, y: 25, width: 14, height: gy - 25,
          fill: "#b45309", stroke: "#78350f", "stroke-width": 2 }, bg));
      }
    }
    if (s.env === "water") {
      svgEl("rect", { x: vx, y: vy, width: vw, height: vh, fill: "#f8fafc" }, bg);
      svgEl("rect", { x: vx, y: s.water, width: vw, height: bottom - s.water, fill: "#bfdbfe" }, bg);
      // the water in front of the hull, so it looks partly under water
      svgEl("rect", { x: vx, y: s.water, width: vw, height: bottom - s.water, fill: "#3b82f6",
        opacity: 0.18 }, fg);
      svgEl("path", { d: wave(vx, right, s.water), stroke: "#2563eb", "stroke-width": 2.5, fill: "none" }, fg);
    }
    if (s.env === "underwater") {
      svgEl("rect", { x: vx, y: vy, width: vw, height: vh, fill: "#dbeafe" }, bg);
      svgEl("path", { d: wave(vx, right, vy + 14), stroke: "#2563eb", "stroke-width": 2.5, fill: "none" }, bg);
      svgEl("rect", { x: vx, y: bottom - 16, width: vw, height: 16, fill: "#d6d3d1" }, bg);
    }
    if (s.env === "ceiling") {
      svgEl("rect", { x: vx, y: vy, width: vw, height: 14, fill: "#cbd5e1" }, bg);
      svgEl("line", { x1: vx, y1: vy + 14, x2: right, y2: vy + 14, stroke: "#64748b", "stroke-width": 3 }, bg);
      svgEl("line", { x1: 0, y1: vy + 14, x2: 0, y2: -36, stroke: "#78350f", "stroke-width": 3 }, bg);
    }
    if (s.drawStatic) s.drawStatic(bg, vb, s);
  }

  function wave(x0, x1, y) {
    let d = "M" + x0 + "," + y;
    for (let x = x0; x < x1; x += 30) d += " q7.5,-5 15,0 t15,0";
    return d;
  }

  /* ---------- body geometry ---------- */

  // the middle of a body's box, on the screen
  function boxCentre(b) {
    const [x, y, w, h] = b.box;
    const c = rotS([x + w / 2, y + h / 2], b.rot);
    return [b.at[0] + c[0], b.at[1] + c[1]];
  }

  // half the width and height the (turned) box takes up on the screen
  function screenExtent(b) {
    const hw = b.box[2] / 2, hh = b.box[3] / 2;
    const c = Math.abs(Math.cos(rad(b.rot))), s = Math.abs(Math.sin(rad(b.rot)));
    return [hw * c + hh * s, hw * s + hh * c];
  }

  // the body's own x axis and (downward) y axis on the screen
  function bodyAxes(b) {
    return [rotS([1, 0], b.rot), rotS([0, 1], b.rot)];
  }

  // how far a ray from a point inside the box (local coordinates) goes
  // before it leaves the box
  function exitDistance(b, startLocal, dirLocal) {
    const hw = b.box[2] / 2, hh = b.box[3] / 2;
    let t = Infinity;
    [[0, hw], [1, hh]].forEach(([k, h]) => {
      if (Math.abs(dirLocal[k]) > 1e-9) {
        const edge = dirLocal[k] > 0 ? h : -h;
        t = Math.min(t, (edge - startLocal[k]) / dirLocal[k]);
      }
    });
    return isFinite(t) ? Math.max(0, t) : 0;
  }

  // the stage round all the bodies
  function viewBoxFor(s) {
    let x0 = -270, x1 = 270, y0 = Infinity, y1 = -Infinity;
    s.bodies.forEach(b => {
      const c = boxCentre(b), e = screenExtent(b);
      x0 = Math.min(x0, c[0] - e[0] - MAX_LEN - 135);
      x1 = Math.max(x1, c[0] + e[0] + MAX_LEN + 135);
      y0 = Math.min(y0, c[1] - e[1] - MAX_LEN - 52);
      y1 = Math.max(y1, c[1] + e[1] + MAX_LEN + 52);
    });
    if (s.extent) {
      x0 = Math.min(x0, s.extent[0] - 28);
      y0 = Math.min(y0, s.extent[1] - 24);
      x1 = Math.max(x1, s.extent[2] + 28);
      y1 = Math.max(y1, s.extent[3] + 24);
    }
    return [x0, y0, x1 - x0, y1 - y0];
  }

  /* =====================================================================
     words for hints and marking
     ===================================================================== */

  function groupWords(group, ctx) {
    const noun = ctx.noun, surface = ctx.surface || "surface";
    const ramp = surface === "ramp";
    const W = {
      gravity: {
        name: "gravity (weight)",
        missing: "Gravity (weight) always pulls down on an object near the Earth - even when it is not moving.",
        extra: "Gravity is already there - check which way it acts.",
        dir: ramp ? "Gravity always pulls straight down, even on a slope (not into the slope or along it)."
          : "Gravity always pulls downwards, towards the centre of the Earth.",
      },
      normal: {
        name: "the normal (support) force",
        missing: ramp ? "The ramp pushes on the " + noun + " at right angles to its surface: that is the normal " +
          "force. It points straight out of the slope, not straight up."
          : "The " + surface + " pushes up on the " + noun + ": that is the normal (support) force. " +
          "Without it, the " + noun + " would fall through the " + surface + ".",
        extra: "Nothing solid is underneath pushing on the " + noun + ", so there is no normal force.",
        dir: ramp ? "The normal force acts at right angles to the surface (straight out of the slope), not " +
          "straight up."
          : "A surface pushes away from itself, so the normal force points up from the " + surface + ".",
      },
      friction: {
        name: "friction",
        missing: ramp ? "Friction acts along the slope, against the way the " + noun + " slides (or would " +
          "slide if there were no friction)."
          : "Where the " + noun + " rubs on the " + surface + ", friction acts against the motion.",
        extra: ramp ? "The ramp is smooth (no friction) here." :
          "Friction needs two surfaces rubbing together, or something trying to slide. Is that happening here?",
        dir: ramp ? "Friction acts along the slope, against the way the " + noun + " slides (or would slide)."
          : "Friction always acts against the motion (the opposite way to the way it moves).",
      },
      applied: {
        name: "a push, thrust or driving force",
        missing: "Something is pushing or driving the " + noun + " - add that force.",
        extra: "Nothing is pushing or driving the " + noun + " in that direction. A moving object does not " +
          "need a force to keep it moving: it only slows down because of friction and air resistance.",
        dir: "A push or thrust acts in the direction the " + noun + " is being pushed or driven.",
      },
      drag: {
        name: "air (or water) resistance",
        missing: "The " + noun + " is moving through the air (or water), so there is resistance against the motion.",
        extra: "Air and water resistance only act on something moving through the air or water.",
        dir: "Air and water resistance always act against the motion.",
      },
      tension: {
        name: "tension",
        missing: "A string, rope or cable is pulling on the " + noun + ": that is tension.",
        extra: "There is no string, rope or cable pulling here, so there is no tension.",
        dir: "A string can only pull: tension acts along the string, away from the " + noun + ".",
      },
      buoyancy: {
        name: "buoyancy (upthrust)",
        missing: "The water pushes up on anything in it: that is buoyancy (upthrust).",
        extra: "The " + noun + " is not in water, so there is no buoyancy force to add.",
        dir: "Buoyancy (upthrust) always pushes upwards.",
      },
      lift: {
        name: "lift",
        missing: "The air flowing over the wings gives an upward force: lift.",
        extra: "Only wings (or something like them) make lift.",
        dir: "Lift acts upwards on the wings.",
      },
      magnetic: {
        name: "the magnetic force",
        missing: "A magnet is pulling or pushing on the " + noun + ".",
        extra: "There is no magnet here.",
        dir: "Check which way the magnet pulls or pushes.",
      },
      electrostatic: {
        name: "the electrostatic force",
        missing: "A charged object is pulling or pushing on the " + noun + ".",
        extra: "Nothing charged is near the " + noun + ".",
        dir: "Check which way the charges pull or push.",
      },
    };
    return W[group] || { name: group, missing: "A force is missing.", extra: "That force is not acting here.",
      dir: "That force acts the other way." };
  }

  function travelOf(m) {
    return m && m.travel && m.change !== "start" ? m.travel : null;
  }

  function motionBadge(m) {
    if (!m) return "";
    if (m.key === "terminal" || m.key === "terminal-velocity") return "Falling at terminal velocity " + ARROW.down;
    if (!m.travel) return "At rest";
    const a = " " + ARROW[m.travel];
    return {
      none: "Constant speed" + a, speed: "Speeding up" + a, slow: "Slowing down" + a,
      start: "Starting to move" + a, unknown: "Moving" + a,
    }[m.change];
  }

  /* =====================================================================
     printing one block
     ===================================================================== */

  function printBlock(root, onEnd) {
    if (!document.body.classList.contains("frc-printing")) {
      const marker = document.createComment("forces");
      root.parentNode.insertBefore(marker, root);
      const host = htmlEl("div", "frc-print-host");
      document.body.appendChild(host);
      host.appendChild(root);
      document.body.classList.add("frc-printing");
      const end = () => {
        marker.parentNode.insertBefore(root, marker);
        marker.remove();
        host.remove();
        document.body.classList.remove("frc-printing");
        window.removeEventListener("afterprint", end);
        if (onEnd) onEnd();
      };
      window.addEventListener("afterprint", end);
      root._frcEndPrint = end;            // used by tests
    }
    window.print();
  }

  /* =====================================================================
     one block
     ===================================================================== */

  function initBlock(root, config) {
    const blockId = "frc" + (++blockCounter);
    const theta = config.angle || 0;
    const isRamp = config.scene === "ramp" || config.scene === "ramp-pulley";
    const spec = buildScene(config);
    const vb = viewBoxFor(spec);
    const mode = config.mode;
    const answerForces = config.forces || [];
    const tol = Math.max(config.tol || 0, 1e-6);
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const multi = (config.bodies || []).length > 1;
    let nextId = 1;

    // the bodies: the layout (from the scene) joined to the settings (from forces.py)
    const bodies = spec.bodies.map(lay => {
      const set = (config.bodies || []).find(b => b.id === lay.id) ||
        { id: lay.id, name: "", noun: "object", frame: "world", mass: null, motion: null, net: [0, 0] };
      return Object.assign({}, lay, set, {
        net: { x: set.net[0], y: set.net[1] },
        ctx: { noun: set.noun, surface: lay.surface, motion: set.motion },
        dirs: set.frame === "slope" ? WORLD_DIRS.concat(SLOPE_DIRS) : WORLD_DIRS.slice(),
      });
    });
    const bodyById = {};
    bodies.forEach(b => { bodyById[b.id] = b; });

    /* ---------- directions ---------- */
    function dirAngle(dir) {
      if (dir in WORLD_ANGLE) return WORLD_ANGLE[dir];
      return { "up-slope": theta, "down-slope": theta + 180, away: theta + 90, into: theta + 270 }[dir];
    }
    // physics unit vector (y up) and screen unit vector (y down)
    function unitP(dir) { const a = rad(dirAngle(dir)); return [Math.cos(a), Math.sin(a)]; }
    function unitS(dir) { const u = unitP(dir); return [u[0], -u[1]]; }

    // a force as components in a body's frame
    function comps(dir, value, frame) {
      const u = unitP(dir);
      let x = u[0] * value, y = u[1] * value;
      if (frame === "slope") {
        const c = Math.cos(rad(theta)), s = Math.sin(rad(theta));
        [x, y] = [x * c + y * s, -x * s + y * c];
      }
      return [x, y];
    }

    // which axis of the frame a direction lies along ("x", "y", or null)
    function axisOf(dir, frame) {
      const [x, y] = comps(dir, 1, frame);
      if (Math.abs(y) < 1e-6) return "x";
      if (Math.abs(x) < 1e-6) return "y";
      return null;
    }

    function axisDirName(frame, axis, value) {
      const f = FRAMES[frame][axis];
      return value > 0 ? f.pos : f.neg;
    }

    // each world axis has its own scale (and stepper step); a ramp uses one
    function scaleKey(dir) {
      if (isRamp) return "x";
      return dir === "left" || dir === "right" ? "x" : "y";
    }
    const scaleOf = dir => config.max[scaleKey(dir)];
    const stepOf = dir => config.step[scaleKey(dir)];

    // net force on one body, in its frame
    function netOf(arrows, b) {
      let x = 0, y = 0;
      arrows.forEach(a => {
        if (a.body !== b.id) return;
        const [cx, cy] = comps(a.dir, a.value, b.frame);
        x += cx;
        y += cy;
      });
      return { x: Math.round(x * 1e6) / 1e6, y: Math.round(y * 1e6) / 1e6 };
    }

    function netText(v, b, axis) {
      if (Math.abs(v) <= tol) return "0 N";
      return fmt(Math.abs(v)) + " N " + ARROW[axisDirName(b.frame, axis, v)];
    }

    function bodyBalanced(b) {
      return !sgn(b.net.x, tol) && !sgn(b.net.y, tol);
    }
    const allBalanced = () => bodies.every(bodyBalanced);

    function onWhat(b) {
      return multi ? " on " + b.id : "";
    }

    /* ---------- the motion choices for one body ---------- */
    function motionChoices(b, net) {
      const m = b.motion;
      const travel = travelOf(m);
      const fr = FRAMES[b.frame];
      if (!travel) {
        const starts = b.frame === "slope" ? ["up-slope", "down-slope"] : WORLD_DIRS;
        const list = [["rest", "Stays at rest"]];
        starts.forEach(d => list.push(["start-" + d, "Starts to move " + ARROW[d]]));
        let right = "rest";
        const sx = sgn(net.x, tol), sy = sgn(net.y, tol);
        if (sx && !sy) right = "start-" + (sx > 0 ? fr.x.pos : fr.x.neg);
        else if (sy && !sx) right = "start-" + (sy > 0 ? fr.y.pos : fr.y.neg);
        else if (sx && sy) right = null;
        return { list: list, right: right };
      }
      const [tx, ty] = comps(travel, 1, b.frame);
      const along = tx * net.x + ty * net.y;
      const across = Math.abs(tx) > 0.5 ? net.y : net.x;
      const list = [["steady", "Keeps moving " + ARROW[travel] + " at a steady speed"],
        ["faster", "Speeds up"], ["slower", "Slows down"], ["turn", "Changes direction"]];
      const right = sgn(across, tol) ? "turn" : sgn(along, tol) > 0 ? "faster" : sgn(along, tol) < 0 ? "slower" : "steady";
      return { list: list, right: right };
    }

    // why the net force on one axis is wrong for the motion
    function netAdvice(b, axis, need, got) {
      const m = b.motion, noun = b.noun;
      const travel = m && m.travel ? m.travel : null;
      const motionAxis = travel ? axisOf(travel, b.frame) : null;
      const who = multi ? " (" + b.id + ")" : "";
      if (need === 0 && axis !== motionAxis) {
        if (b.frame === "slope" && axis === "y") {
          return "Check the forces at right angles to the slope: the " + noun + " does not sink into the ramp " +
            "or lift off it, so the normal force must balance the part of the weight pushing into the slope.";
        }
        if (b.frame === "slope") {
          return "Check the forces along the slope: the " + noun + " is not moving, so the forces up the slope " +
            "must balance the part of the weight pulling it down the slope.";
        }
        if (axis === "y") return "Check the vertical forces" + who + " too: the " + noun + " is not moving up or " +
          "down, so the upward and downward forces must be the same size.";
        return "Check the horizontal forces" + who + " too: the " + noun + " is not moving sideways, so the " +
          "forces to the left and right must be the same size.";
      }
      if (!m) return "The forces" + who + " do not match the motion yet.";
      const way = travel ? WAY[travel] : "";
      if (m.change === "none") {
        if (m.key === "terminal" || m.key === "terminal-velocity") {
          return "At terminal velocity the speed is steady, so the forces are balanced: air resistance " +
            "must be the same size as gravity.";
        }
        if (!travel) return "The " + noun + " is not moving, so the forces must be balanced: forces in " +
          "opposite directions must be the same size.";
        if (b.frame === "slope") return "A steady speed means balanced forces: along the slope, the forces " +
          "up the slope must equal the forces down the slope.";
        return "Constant speed means balanced forces: the forces forwards and backwards must be the same " +
          "size. (It does not need a bigger force forwards to keep moving.)";
      }
      if (m.change === "speed" || m.change === "start") {
        if (got === 0) return "To " + (m.change === "start" ? "start moving" : "speed up") +
          ", the forces" + who + " must be unbalanced: the force acting " + way + " must be bigger.";
        return "The " + noun + " is " + (m.change === "start" ? "starting to move " : "speeding up ") + way +
          ", so the bigger force must act " + way + ".";
      }
      if (m.change === "slow") {
        if (travel === "down") return "It is still moving downwards, but slowing down, so the upward force " +
          "must be bigger than the downward force.";
        if (travel === "up") return "It is still moving upwards, but slowing down, so the downward forces " +
          "must be bigger than any upward force.";
        if (got === 0) return "To slow down, the forces must be unbalanced: the force against the motion " +
          "must be bigger.";
        return "It is slowing down, so the forces against the motion must be bigger than any force forwards.";
      }
      return "The forces do not match the motion yet.";
    }

    const state = {
      arrows: [],
      q: {},
      contact: {},          // arrow id -> "contact" | "non"
      armed: null,          // palette entry waiting for a direction
      revealNet: config.counts === "live",
      showComponents: config.components === "show",
      marks: null,          // results of the last Check
      answered: false,
      testing: false,
    };

    function makeArrow(f, locked) {
      return { id: nextId++, type: f.type, label: f.label, group: f.group, contact: f.contact,
        colour: f.colour, dir: f.dir, value: f.value, body: f.body || bodies[0].id,
        locked: !!locked, missing: !!f.missing };
    }

    function startingArrows() {
      if (mode === "analyse" || mode === "show") return answerForces.map(f => makeArrow(f, true));
      if (mode === "missing") return answerForces.filter(f => !f.missing).map(f => makeArrow(f, true));
      return answerForces.filter(f => f.given).map(f => makeArrow(f, true))
        .concat((config.start || []).map(f => makeArrow(f, false)));
    }

    function answerArrows() {
      if (mode === "analyse" || mode === "show") return startingArrows();
      if (mode === "missing") return answerForces.map(f => makeArrow(f, !f.missing));
      return answerForces.map(f => makeArrow(f, !!f.given));
    }

    /* ---------- questions: keys ---------- */
    const qNet = (b, axis) => "n:" + b.id + ":" + axis;
    const qDir = (b, axis) => "d:" + b.id + ":" + axis;
    const qBal = b => "bal:" + b.id;
    const qMot = b => "mot:" + b.id;

    function accelBody() {
      return bodies[0];
    }

    function accelAnswer() {
      const b = accelBody();
      const n = Math.hypot(Math.abs(b.net.x) > tol ? b.net.x : 0, Math.abs(b.net.y) > tol ? b.net.y : 0);
      const a = b.mass ? n / b.mass : 0;
      let dir = "";
      const sx = sgn(b.net.x, tol), sy = sgn(b.net.y, tol);
      if (sx && !sy) dir = axisDirName(b.frame, "x", b.net.x);
      else if (sy && !sx) dir = axisDirName(b.frame, "y", b.net.y);
      return { value: a, dir: dir };
    }

    function emptyQuestions() {
      return {};
    }

    function answerQuestions() {
      const q = {};
      bodies.forEach(b => {
        ["x", "y"].forEach(axis => {
          const v = b.net[axis];
          q[qNet(b, axis)] = fmt(Math.abs(v) <= tol ? 0 : Math.abs(v));
          q[qDir(b, axis)] = sgn(v, tol) ? axisDirName(b.frame, axis, v) : "";
        });
        q[qBal(b)] = bodyBalanced(b) ? "balanced" : "unbalanced";
        q[qMot(b)] = motionChoices(b, b.net).right;
      });
      const acc = accelAnswer();
      q.acc = fmt(acc.value);
      q.accd = acc.dir;
      return q;
    }

    /* ---------------- layout ---------------- */
    if (config.title) root.appendChild(htmlEl("div", "frc-title", config.title));
    const head = htmlEl("div", "frc-head");
    if (config.badge) {
      bodies.forEach(b => {
        const m = b.motion;
        if (!m) return;
        let text;
        if (mode !== "analyse") text = motionBadge(m);
        else if (travelOf(m)) text = "Moving " + ARROW[m.travel];
        else text = "Starts at rest";
        head.appendChild(htmlEl("span", "frc-badge", (multi ? b.id + ": " : "") + text));
      });
    }
    if (config.text) head.appendChild(htmlEl("span", "frc-text", config.text));
    root.appendChild(head);
    if (config.goal) root.appendChild(htmlEl("div", "frc-goal", "Goal: " + config.goal));
    const massBodies = bodies.filter(b => b.mass);
    if (massBodies.length) {
      const massLine = htmlEl("div", "frc-mass");
      massLine.innerHTML = "Mass: " + massBodies.map(b => (multi ? b.id + " = " : "") +
        "<b>" + fmt(b.mass) + " kg</b>").join(", ");
      root.appendChild(massLine);
    }

    const instructions = htmlEl("div", "frc-instructions frc-noprint");
    instructions.textContent = {
      build: "Click a force below, then click the direction it acts" + (multi ? " (round A or B)" : "") +
        ". Change its size by dragging the arrow tip, with − and +, or by typing. Longer arrows mean " +
        "bigger forces.",
      analyse: "The forces are drawn for you. Work out the net (resultant) force and what happens to " +
        "the motion.",
      missing: "Some forces are drawn. Add the missing force so that it does what the goal says.",
      show: "All the forces are drawn. Press ▶ Test to see what they do.",
    }[mode];
    if (isRamp && mode === "build") {
      instructions.textContent += " On the ramp, the slanted buttons point along the slope and at right " +
        "angles to it.";
    }
    root.appendChild(instructions);

    // palette
    const palette = htmlEl("div", "frc-palette frc-noprint");
    if (mode === "build" || mode === "missing") {
      palette.appendChild(htmlEl("span", "frc-palette-label", "Add a force:"));
      (config.palette || []).forEach(p => {
        const chip = button("", "frc-chip");
        chip.dataset.type = p.type;
        const dot = htmlEl("span", "frc-dot");
        dot.style.background = p.colour;
        chip.append(dot, document.createTextNode(p.label));
        chip.title = "Add " + p.label;
        chip.addEventListener("click", () => arm(state.armed && state.armed.type === p.type ? null : p));
        palette.appendChild(chip);
      });
      root.appendChild(palette);
    }

    // stage
    const stageWrap = htmlEl("div", "frc-stage-wrap");
    const svg = svgEl("svg", { viewBox: vb.join(" "), class: "frc-svg", role: "img",
      "font-family": FONT });
    const bg = svgEl("g", { class: "frc-bg" }, svg);
    const ropeLayer = svgEl("g", { class: "frc-ropes" }, svg);
    const objLayer = svgEl("g", {}, svg);
    const fg = svgEl("g", { class: "frc-fg", "pointer-events": "none" }, svg);
    const arrowLayer = svgEl("g", {}, svg);
    drawEnvironment(bg, fg, spec, vb);
    bodies.forEach(b => {
      b.objMove = svgEl("g", { class: "frc-move" }, objLayer);
      const g = svgEl("g", { transform: "translate(" + b.at[0] + "," + b.at[1] + ") rotate(" + (-b.rot) + ")" },
        b.objMove);
      b.draw(g);
      b.arrowMove = svgEl("g", { class: "frc-move" }, arrowLayer);
      b.arrowsG = svgEl("g", {}, b.arrowMove);
      b.labelsG = svgEl("g", { class: "frc-labels" }, b.arrowMove);
    });
    const ropes = (spec.ropes || []).map(r => {
      const b = bodyById[r.body];
      const att = rotS(r.attach, b.rot);
      const end = [b.at[0] + att[0], b.at[1] + att[1]];
      const el = svgEl("line", { x1: r.from[0], y1: r.from[1], x2: end[0], y2: end[1], stroke: "#78350f",
        "stroke-width": 3 }, ropeLayer);
      return { el: el, body: b, end: end };
    });
    stageWrap.appendChild(svg);

    // direction buttons round each body (a turned arrow on each)
    const picker = htmlEl("div", "frc-picker frc-noprint");
    picker.hidden = true;
    const pickButtons = [];
    bodies.forEach(b => {
      const c = boxCentre(b);
      const [ex, ey] = bodyAxes(b);
      b.dirs.forEach(d => {
        const u = unitS(d);
        const lu = [dot(u, ex), dot(u, ey)];
        // on a ramp the eight buttons go on a ring, so neighbours 30° apart do not overlap
        const t = b.frame === "slope" ? Math.hypot(b.box[2], b.box[3]) / 2 + 52
          : exitDistance(b, [0, 0], lu) + 32;
        const pos = [c[0] + u[0] * t, c[1] + u[1] * t];
        const btn = button("", "frc-pick");
        const glyph = htmlEl("span", "frc-pick-glyph", "➜");
        glyph.style.transform = "rotate(" + (-dirAngle(d)) + "deg)";
        btn.appendChild(glyph);
        btn.style.left = ((pos[0] - vb[0]) / vb[2] * 100) + "%";
        btn.style.top = ((pos[1] - vb[1]) / vb[3] * 100) + "%";
        btn.dataset.body = b.id;
        btn.dataset.dir = d;
        btn.addEventListener("click", () => { if (state.armed) addArrow(state.armed, b.id, d); });
        pickButtons.push(btn);
        picker.appendChild(btn);
      });
    });
    const pickCancel = button("Cancel", "frc-pick-cancel");
    pickCancel.addEventListener("click", () => arm(null));
    picker.appendChild(pickCancel);
    stageWrap.appendChild(picker);
    const testNote = htmlEl("div", "frc-test-note frc-noprint");
    testNote.setAttribute("aria-live", "polite");
    stageWrap.appendChild(testNote);
    root.appendChild(stageWrap);
    if (!isRamp && config.max.x !== config.max.y) {
      const r = config.max.y / config.max.x;
      if (r > 2.5 || r < 0.4) {
        root.appendChild(htmlEl("div", "frc-scale-note",
          "The " + (r > 1 ? "up and down" : "sideways") + " arrows are drawn to a smaller scale than the " +
          (r > 1 ? "sideways" : "up and down") + " arrows, so compare arrows on the same line."));
      }
    }

    // force table
    const tableWrap = htmlEl("div", "frc-table-wrap");
    const table = htmlEl("table", "frc-table");
    const tbody = htmlEl("tbody");
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    root.appendChild(tableWrap);

    // a blank table, printed on the worksheet for drawing by hand
    const printTable = htmlEl("table", "frc-print-table");
    (function buildPrintTable() {
      const headRow = htmlEl("tr");
      (multi ? ["Object"] : []).concat(["Force", "Direction", "Size (N)"])
        .concat(config.contact ? ["Contact or non-contact?"] : [])
        .forEach(t => headRow.appendChild(htmlEl("th", "", t)));
      printTable.appendChild(headRow);
      const rows = Math.max(4, answerForces.length + 1);
      for (let i = 0; i < rows; i++) {
        const tr = htmlEl("tr");
        for (let k = 0; k < headRow.children.length; k++) tr.appendChild(htmlEl("td", "", " "));
        printTable.appendChild(tr);
      }
    })();
    root.appendChild(printTable);

    // net force read-out
    const netPanel = htmlEl("div", "frc-net");
    netPanel.setAttribute("aria-live", "polite");
    root.appendChild(netPanel);

    // questions
    const qPanel = htmlEl("div", "frc-questions");
    root.appendChild(qPanel);
    const qEls = {};

    // hint
    const hintBox = htmlEl("div", "frc-hint frc-noprint");
    root.appendChild(hintBox);

    // controls
    const controls = htmlEl("div", "frc-controls frc-noprint");
    const btnCheck = button("Check", "frc-btn-primary");
    const btnHint = button("Hint", "frc-hint-btn");
    const btnAnswer = button("Show answer");
    const btnReset = button("Reset");
    const btnTest = button("▶ Test", "frc-test-btn");
    btnTest.title = "Watch what your forces would do";
    const btnComp = button("Show components");
    btnComp.title = "Split each slanted or upright force into parts along and at right angles to the slope";
    const btnPrint = button("Print ▾", "frc-print-btn");
    btnPrint.setAttribute("aria-haspopup", "true");
    btnPrint.setAttribute("aria-expanded", "false");
    const printWrap = htmlEl("span", "frc-print-wrap");
    const printMenu = htmlEl("div", "frc-print-menu");
    printMenu.hidden = true;
    [
      ["blank", "Worksheet (blank)", "The object with space to draw the arrows, and empty answers"],
      ["current", "Current work", "The diagram and answers as they are now"],
      ["answers", "Answer key", "The correct diagram and answers"],
    ].filter(c => !(c[0] === "answers" && config.noSolution)).forEach(([pm, label, about]) => {
      const item = button(label, "frc-print-choice");
      item.title = about;
      item.dataset.mode = pm;
      item.addEventListener("click", () => { closePrintMenu(); printAs(pm); });
      printMenu.appendChild(item);
    });
    printWrap.append(btnPrint, printMenu);
    const btnPng = button("Save PNG");
    if (mode !== "show") {
      controls.appendChild(btnCheck);
      if (config.hints) controls.appendChild(btnHint);
      if (!config.noSolution) controls.appendChild(btnAnswer);
      controls.appendChild(btnReset);
    }
    if (config.testMotion) controls.appendChild(btnTest);
    if (config.components === "button") controls.appendChild(btnComp);
    controls.appendChild(printWrap);
    if (!config.noPng) controls.appendChild(btnPng);
    root.appendChild(controls);
    const feedback = htmlEl("div", "frc-feedback frc-noprint");
    feedback.setAttribute("aria-live", "polite");
    root.appendChild(feedback);

    function setFeedback(content, kind) {
      feedback.textContent = "";
      if (Array.isArray(content)) {
        if (content.length === 1) feedback.textContent = content[0];
        else {
          const ul = htmlEl("ul");
          content.forEach(t => ul.appendChild(htmlEl("li", "", t)));
          feedback.appendChild(ul);
        }
      } else if (content) {
        feedback.textContent = content;
      }
      feedback.className = "frc-feedback frc-noprint" + (kind ? " frc-feedback-" + kind : "");
    }

    /* ---------------- arming the palette ---------------- */
    function arm(p) {
      state.armed = p;
      palette.querySelectorAll(".frc-chip").forEach(chip => {
        const on = !!p && chip.dataset.type === p.type;
        chip.classList.toggle("frc-chip-armed", on);
        chip.setAttribute("aria-pressed", on ? "true" : "false");
      });
      picker.hidden = !p;
      stageWrap.classList.toggle("frc-picking", !!p);
      if (p) {
        pickButtons.forEach(btn => {
          const d = btn.dataset.dir, b = bodyById[btn.dataset.body];
          btn.title = p.label + (multi ? " on " + b.id : "") + " " + ARROW[d] + " (" + DIR_NAME[d] + ")";
          btn.setAttribute("aria-label", "Add " + p.label + (multi ? " on " + b.id : "") + " acting " + DIR_NAME[d]);
          btn.style.borderColor = p.colour;
          btn.style.color = p.colour;
        });
        if (pickButtons[0]) pickButtons[0].focus({ preventScroll: true });
      }
    }

    function defaultValue(dir) {
      const v = Math.round(scaleOf(dir) * 0.4 / stepOf(dir)) * stepOf(dir);
      return Math.max(stepOf(dir), Math.round(v * 100) / 100);
    }

    function addArrow(p, bodyId, dir) {
      if (state.arrows.length >= 16) {
        setFeedback("That is a lot of forces! Remove one before adding another.", "bad");
        arm(null);
        return;
      }
      const a = makeArrow({ type: p.type, label: p.label, group: p.group, contact: p.contact,
        colour: p.colour, dir: dir, value: defaultValue(dir), body: bodyId }, false);
      state.arrows.push(a);
      arm(null);
      changed();
      renderTable();
      const input = tbody.querySelector('tr[data-id="' + a.id + '"] .frc-value');
      if (input) input.focus({ preventScroll: true });
    }

    function removeArrow(id) {
      state.arrows = state.arrows.filter(a => a.id !== id);
      delete state.contact[id];
      changed();
      renderTable();
    }

    function clampValue(v, dir) {
      if (!isFinite(v)) return 0;
      return Math.max(0, Math.min(scaleOf(dir), Math.round(v * 100) / 100));
    }

    function setValue(id, value, fromInput) {
      const a = state.arrows.find(x => x.id === id);
      if (!a || a.locked) return;
      a.value = clampValue(value, a.dir);
      const input = tbody.querySelector('tr[data-id="' + id + '"] .frc-value');
      if (input && !fromInput) input.value = fmt(a.value);
      changed();
    }

    function setDir(id, dir) {
      const a = state.arrows.find(x => x.id === id);
      if (!a || a.locked) return;
      a.dir = dir;
      a.value = clampValue(a.value, dir);
      const input = tbody.querySelector('tr[data-id="' + id + '"] .frc-value');
      if (input) input.value = fmt(a.value);
      changed();
    }

    /* ---------------- drawing the arrows ---------------- */
    function layoutArrows(arrows) {
      const out = [];
      bodies.forEach(b => {
        const c = boxCentre(b);
        const [ex, ey] = bodyAxes(b);
        const hw = b.box[2] / 2, hh = b.box[3] / 2;
        b.dirs.forEach(dir => {
          const list = arrows.filter(a => a.body === b.id && a.dir === dir);
          if (!list.length) return;
          // friction goes nearest the surface
          list.sort((p, q) => (p.group === "friction") - (q.group === "friction"));
          const u = unitS(dir);
          const p = [-u[1], u[0]];                     // across the arrow
          const lu = [dot(u, ex), dot(u, ey)], lp = [dot(p, ex), dot(p, ey)];
          const room = 2 * (Math.abs(lp[0]) * hw + Math.abs(lp[1]) * hh) - 16;
          const n = list.length;
          const alongSurface = Math.abs(lu[1]) < 0.3;
          // friction goes at the end of the group nearest the surface: offsets grow along
          // p, so if p points away from the surface (e.g. for arrows to the left) flip the order
          if (dot(p, ey) < 0) list.reverse();
          const hasFriction = list.some(x => x.group === "friction");
          list.forEach((a, k) => {
            let off = 0;
            if (b.frame !== "slope" && hasFriction && b.onSurface && alongSurface && Math.abs(lp[1]) > 0.3) {
              // anchor friction just above the ground/road, stacking air resistance etc. cleanly above it
              const rank = lp[1] < 0 ? k : (n - 1 - k);
              const stepY = n > 1 ? Math.min(28, (2 * hh - 16) / (n - 1)) : 0;
              off = (hh - 7 - rank * stepY) / lp[1];
            } else if (n > 1) {
              const span = Math.min(room, 32 * (n - 1));
              off = -span / 2 + k * span / (n - 1);
            }
            let x0, y0;
            if (b.frame === "slope" && a.group === "tension" && alongSurface) {
              // a string along the slope pulls on the face it is tied to, in line with the string
              const sl = [lp[0] * off, lp[1] * off];
              const t = exitDistance(b, sl, lu);
              x0 = c[0] + ex[0] * sl[0] + ey[0] * sl[1] + u[0] * t;
              y0 = c[1] + ex[1] * sl[0] + ey[1] * sl[1] + u[1] * t;
            } else if (b.frame === "slope" && a.group === "friction") {
              // friction sits just above the slope, so the dashed "along" part of the
              // weight (drawn along the surface) can still be seen
              x0 = c[0] + ey[0] * (hh - 6) + p[0] * off;
              y0 = c[1] + ey[1] * (hh - 6) + p[1] * off;
            } else if (b.frame === "slope") {
              // on an inclined plane, arrows start at the middle of the bottom edge of the box
              x0 = c[0] + ey[0] * hh + p[0] * off;
              y0 = c[1] + ey[1] * hh + p[1] * off;
            } else {
              const sl = [lp[0] * off, lp[1] * off];
              const t = exitDistance(b, sl, lu);
              x0 = c[0] + ex[0] * sl[0] + ey[0] * sl[1] + u[0] * t;
              y0 = c[1] + ex[1] * sl[0] + ey[1] * sl[1] + u[1] * t;
            }
            const len = a.value <= 0 ? 0 : Math.max(MIN_LEN, a.value / scaleOf(dir) * MAX_LEN);
            // where the arrow sits across the group on the screen (for placing labels)
            const span = n > 1 ? Math.min(room, 32 * (n - 1)) : 0;
            const sx = p[0] * off, ends = [p[0] * -span / 2, p[0] * span / 2];
            out.push({ a: a, b: b, x0: x0, y0: y0, u: u, len: len, off: off, n: n, k: k,
              sx: sx, sxMin: Math.min(...ends), sxMax: Math.max(...ends),
              same: list.every(z => z.type === list[0].type) });
          });
        });
      });
      return out;
    }

    function arrowShape(g, x0, y0, u, len, colour, dashed) {
      const x1 = x0 + u[0] * len, y1 = y0 + u[1] * len;
      const lx = x1 - u[0] * (HEAD - 2), ly = y1 - u[1] * (HEAD - 2);
      svgEl("line", { x1: x0, y1: y0, x2: lx, y2: ly, stroke: "#ffffff", "stroke-width": dashed ? 4.6 : 5.5,
        "stroke-linecap": "round" }, g);
      svgEl("line", { x1: x0, y1: y0, x2: lx, y2: ly, stroke: colour, "stroke-width": dashed ? 1.8 : 2.8,
        "stroke-linecap": dashed ? "butt" : "round", "stroke-dasharray": dashed ? "6 4" : "none",
        opacity: dashed ? 0.85 : 1 }, g);
      const px = -u[1], py = u[0];
      const hx = x1 - u[0] * HEAD, hy = y1 - u[1] * HEAD;
      const w = dashed ? 4 : 5.5;
      svgEl("polygon", { points: [x1, y1, hx + px * w, hy + py * w, hx - px * w, hy - py * w].join(","),
        fill: colour, stroke: "#ffffff", "stroke-width": dashed ? 0.8 : 1, "stroke-linejoin": "round",
        opacity: dashed ? 0.85 : 1 }, g);
      return [x1, y1];
    }

    function labelAt(g, it, x1, y1, gap, text, colour, size) {
      const u = it.u;
      let tx, ty, anchor;
      const sx = it.sx || 0, sxMin = it.sxMin || 0, sxMax = it.sxMax || 0;
      if (Math.abs(u[0]) < 0.35 && it.n > 2 && sx > sxMin + 1e-6 && sx < sxMax - 1e-6) {
        // a middle arrow of 3 or more: its label goes above (or below) its tip,
        // staggered, so it does not run into the arrows on either side
        anchor = "middle";
        tx = x1;
        const row = (it.k - 1) % 2;
        ty = u[1] < 0 ? y1 - 14 - gap - row * 18 : y1 + 24 + gap + row * 18;
      } else if (Math.abs(u[0]) < 0.35 && it.n > 1) {
        // the outside arrows: the left one labelled on the left, the right one on the right
        const left = sx < (sxMin + sxMax) / 2;
        anchor = left ? "end" : "start";
        tx = x1 + (left ? -16 : 16);
        ty = y1 + (u[1] < 0 ? 10 : 4);
      } else {
        tx = x1 + u[0] * (gap + 15);
        ty = y1 + u[1] * (gap + 15);
        anchor = u[0] > 0.35 ? "start" : u[0] < -0.35 ? "end" : "middle";
        if (Math.abs(u[1]) <= 0.35) ty += 5;
        else if (u[1] < 0) ty -= 3;
        else {
          ty += 14;
          // avoid placing a downward label directly over a table/floor/ramp baseline
          const hit = (spec.baselines || []).find(by => ty - 16 <= by && by <= ty + 6);
          if (hit !== undefined && anchor === "middle") {
            tx = x1 + 16;
            anchor = "start";
            ty = hit - 10;
          }
        }
      }
      const label = svgEl("text", { x: tx, y: ty, "text-anchor": anchor, "font-size": size || 17,
        "font-weight": 700, fill: colour, class: "frc-label" }, g);
      label.textContent = text;
      return label;
    }

    /* ---------- labels placed round obstacles ----------
       Friction on a slope and the "along the slope" part of the weight are labelled
       last.  Positions round the arrow tip are tried, nearest first, and the first
       one that misses the boxes, the ramp, the floor, the arrows, the ropes and the
       other labels is used; a thin leader line joins a label that ends up further away. */
    let deferredLabels = [], extraSegs = [];

    function pointInPoly(pt, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }

    function inRect(pt, r) {
      return pt[0] >= r[0] && pt[0] <= r[2] && pt[1] >= r[1] && pt[1] <= r[3];
    }

    function segHitsRect(a, b, r) {
      const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let i = 0; i <= n; i++) {
        if (inRect([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], r)) return true;
      }
      return false;
    }

    function rectHitsPoly(r, poly) {
      for (let i = 0; i <= 6; i++) {
        for (let j = 0; j <= 3; j++) {
          if (pointInPoly([r[0] + (r[2] - r[0]) * i / 6, r[1] + (r[3] - r[1]) * j / 3], poly)) return true;
        }
      }
      return poly.some((p, i) => segHitsRect(p, poly[(i + 1) % poly.length], r));
    }

    function placeDeferred(items) {
      if (!deferredLabels.length) return;
      const polys = bodies.map(b => {
        const c = boxCentre(b), [ex, ey] = bodyAxes(b), hw = b.box[2] / 2 + 3, hh = b.box[3] / 2 + 3;
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) =>
          [c[0] + ex[0] * hw * i + ey[0] * hh * j, c[1] + ex[1] * hw * i + ey[1] * hh * j]);
      });
      if (spec.rampPoly) polys.push(spec.rampPoly);
      const rects = [];
      if (spec.floorY !== undefined) rects.push([vb[0], spec.floorY - 2, vb[0] + vb[2], vb[1] + vb[3]]);
      (spec.obstacles || []).forEach(r => rects.push(r));
      bodies.forEach(b => b.labelsG.querySelectorAll("text").forEach(t => {
        try {
          const bb = t.getBBox();
          if (bb.width) rects.push([bb.x - 3, bb.y - 2, bb.x + bb.width + 3, bb.y + bb.height + 2]);
        } catch (e) { /* not drawn yet */ }
      }));
      const segs = items.filter(it => it.len > 0)
        .map(it => [[it.x0, it.y0], [it.x0 + it.u[0] * it.len, it.y0 + it.u[1] * it.len]]).concat(extraSegs);
      ropes.forEach(r => segs.push([[+r.el.getAttribute("x1"), +r.el.getAttribute("y1")],
        [+r.el.getAttribute("x2"), +r.el.getAttribute("y2")]]));

      deferredLabels.forEach(d => {
        const W = d.text.length * d.size * 0.6, H = d.size;
        const pref = Math.atan2(d.pref[1], d.pref[0]);
        let chosen = null, first = null;
        for (const r of [10, 18, 28, 40, 54, 70, 88, 108, 130, 155]) {
          for (let k = 0; k < 24 && !chosen; k++) {
            const ang = pref + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 12;
            const ux = Math.cos(ang), uy = Math.sin(ang);
            const off = r + Math.abs(ux) * W / 2 + Math.abs(uy) * H / 2;
            const cx = d.x + ux * off, cy = d.y + uy * off;
            const rect = [cx - W / 2 - 3, cy - H / 2 - 3, cx + W / 2 + 3, cy + H / 2 + 3];
            if (!first) first = { cx: cx, cy: cy, r: r, rect: rect };
            if (rect[0] < vb[0] + 2 || rect[2] > vb[0] + vb[2] - 2 || rect[1] < vb[1] + 2 ||
              rect[3] > vb[1] + vb[3] - 2) continue;
            if (polys.some(p => rectHitsPoly(rect, p))) continue;
            if (rects.some(q => rect[0] < q[2] && rect[2] > q[0] && rect[1] < q[3] && rect[3] > q[1])) continue;
            if (segs.some(sg => segHitsRect(sg[0], sg[1], rect))) continue;
            chosen = { cx: cx, cy: cy, r: r, rect: rect };
          }
          if (chosen) break;
        }
        const pos = chosen || first;
        rects.push(pos.rect);
        if (pos.r >= 28) {
          // a thin leader line from the arrow tip to the nearest edge of the label
          const ex = Math.max(pos.rect[0] + 3, Math.min(d.x, pos.rect[2] - 3));
          const ey = Math.max(pos.rect[1] + 3, Math.min(d.y, pos.rect[3] - 3));
          svgEl("line", { x1: d.x, y1: d.y, x2: ex, y2: ey, stroke: d.colour, "stroke-width": 1.2,
            opacity: 0.7, class: "frc-leader" }, d.g);
        }
        const t = svgEl("text", { x: pos.cx, y: pos.cy + H * 0.35, "text-anchor": "middle", "font-size": d.size,
          "font-weight": 700, fill: d.colour, class: "frc-label" }, d.g);
        t.textContent = d.text;
      });
    }

    function drawComponents(it) {
      // only on a ramp, and only for forces that are not along the slope axes
      if (it.b.frame !== "slope" || axisOf(it.a.dir, "slope") || it.a.value <= 0) return;
      const g = svgEl("g", { class: "frc-components", "pointer-events": "none" }, it.b.arrowsG);
      const lg = svgEl("g", { class: "frc-components", "pointer-events": "none" }, it.b.labelsG);
      const [cx, cy] = comps(it.a.dir, it.a.value, "slope");
      [["x", cx, "∥"], ["y", cy, "⊥"]].forEach(([axis, v]) => {
        if (Math.abs(v) < 1e-6) return;
        const d = axisDirName("slope", axis, v);
        const u = unitS(d);
        const len = Math.max(MIN_LEN, Math.abs(v) / scaleOf(d) * MAX_LEN);
        arrowShape(g, it.x0, it.y0, u, len, it.a.colour, true);
        extraSegs.push([[it.x0, it.y0], [it.x0 + u[0] * len, it.y0 + u[1] * len]]);
        // the label goes beside the middle of the dashed arrow, on the side away from
        // the force itself, so it does not land on the labels at the arrow tips
        let px = -u[1], py = u[0];
        let mx, my, anchor;
        if (axis === "x") {
          // the part along the slope: placed later, clear of everything (see placeDeferred)
          const away = unitS("away");
          deferredLabels.push({ g: lg, text: "along " + String(Math.round(Math.abs(v) * 10) / 10) + " N",
            colour: it.a.colour, size: 15, x: it.x0 + u[0] * len, y: it.y0 + u[1] * len,
            pref: [u[0] + away[0] * 0.9, u[1] + away[1] * 0.9] });
          return;
        } else {
          if (px * it.u[0] + py * it.u[1] > 0) { px = -px; py = -py; }
          mx = it.x0 + u[0] * len / 2 + px * 22;
          my = it.y0 + u[1] * len / 2 + py * 22;
          anchor = px > 0.35 ? "start" : px < -0.35 ? "end" : "middle";
        }
        const lab = svgEl("text", { x: mx, y: my + 5, "text-anchor": anchor,
          "font-size": 15, "font-weight": 700, fill: it.a.colour, class: "frc-label" }, lg);
        lab.textContent = (axis === "x" ? "along " : "⊥ ") + String(Math.round(Math.abs(v) * 10) / 10) + " N";
      });
    }

    function drawArrows() {
      deferredLabels = [];
      extraSegs = [];
      bodies.forEach(b => {
        b.arrowsG.textContent = "";
        b.labelsG.textContent = "";
      });
      const items = layoutArrows(state.arrows);
      const wrongIds = state.marks ? state.marks.wrongIds : [];
      items.forEach(it => {
        const a = it.a;
        const u = it.u;
        const wrong = wrongIds.includes(a.id);
        const g = svgEl("g", { class: "frc-arrow" + (wrong ? " frc-arrow-wrong" : ""),
          "data-id": a.id }, it.b.arrowsG);
        const lg = svgEl("g", { class: "frc-arrow" + (wrong ? " frc-arrow-wrong" : ""),
          "data-id": a.id }, it.b.labelsG);
        let x1 = it.x0, y1 = it.y0;
        if (it.len <= 0) {
          svgEl("circle", { cx: it.x0, cy: it.y0, r: 4.5, fill: a.colour, stroke: "#ffffff",
            "stroke-width": 1.5 }, g);
        } else {
          [x1, y1] = arrowShape(g, it.x0, it.y0, u, it.len, a.colour, false);
          svgEl("circle", { cx: it.x0, cy: it.y0, r: 2.5, fill: a.colour }, g);
        }
        // the drag handle sits just past the tip, so the head stays visible
        const editable = !a.locked && !state.answered;
        const hx1 = x1 + u[0] * (editable ? 13 : 0), hy1 = y1 + u[1] * (editable ? 13 : 0);
        if (it.n > 2 && it.same && Math.abs(u[0]) < 0.35) {
          // 3 or more of the same force side by side (rope sections): just the
          // size on each, in two staggered rows, and the name once
          const row = it.k % 2;
          const ty = u[1] < 0 ? y1 - 14 - (editable ? 14 : 0) - row * 19 : y1 + 26 + (editable ? 14 : 0) + row * 19;
          const lab = svgEl("text", { x: x1, y: ty, "text-anchor": "middle", "font-size": 16, "font-weight": 700,
            fill: a.colour, class: "frc-label" }, lg);
          lab.textContent = fmt(a.value) + " N";
          if (it.k === 0) {
            const name = svgEl("text", { x: x1 - 22, y: (it.y0 + y1) / 2, "text-anchor": "end", "font-size": 17,
              "font-weight": 700, fill: a.colour, class: "frc-label" }, lg);
            name.textContent = a.label + " ×" + it.n;
          }
        } else if (a.group === "tension" && it.len > 0 && it.n === 1 && it.b.frame === "slope" &&
            axisOf(a.dir, "slope") === "x") {
          // a string along a slope: above the string - over its middle when it runs on
          // to a pulley (so the label misses the wheel), otherwise just past the tip
          const toPulley = ropes.some(r => r.body === it.b);
          const away = unitS("away");
          const lab = toPulley
            ? svgEl("text", { x: (it.x0 + x1) / 2 + away[0] * 24, y: (it.y0 + y1) / 2 + away[1] * 24 - 2,
              "text-anchor": "middle", "font-size": 17, "font-weight": 700, fill: a.colour, class: "frc-label" }, lg)
            : svgEl("text", { x: x1 + u[0] * (editable ? 28 : 15), y: y1 + u[1] * (editable ? 28 : 15) - 16,
              "text-anchor": u[0] >= 0 ? "start" : "end", "font-size": 17, "font-weight": 700, fill: a.colour,
              class: "frc-label" }, lg);
          lab.textContent = a.label + " " + fmt(a.value) + " N";
        } else if (a.group === "friction" && it.len > 0 && it.n === 1 && it.b.frame === "slope" &&
            axisOf(a.dir, "slope") === "x") {
          // friction on a slope: placed later, clear of the box, the ramp and the other labels
          const away = unitS("away");
          deferredLabels.push({ g: lg, text: a.label + " " + fmt(a.value) + " N", colour: a.colour, size: 17,
            x: x1 + u[0] * (editable ? 13 : 0), y: y1 + u[1] * (editable ? 13 : 0),
            pref: [away[0] + u[0] * 0.6, away[1] + u[1] * 0.6] });
        } else if (a.group === "tension" && it.len > 0 && it.n === 1) {
          // a string: the label goes beside the middle of the arrow, off the string -
          // to the right of an upright string, above a sideways or sloping one
          let px = -u[1], py = u[0];
          if (Math.abs(u[1]) > 0.7 ? px < 0 : py > 0) { px = -px; py = -py; }
          const mx = (it.x0 + x1) / 2 + px * 20, my = (it.y0 + y1) / 2 + py * 20;
          const lab = svgEl("text", { x: mx, y: Math.abs(py) > 0.6 ? my - 4 : my + 6,
            "text-anchor": px > 0.6 ? "start" : px < -0.6 ? "end" : "middle", "font-size": 17,
            "font-weight": 700, fill: a.colour, class: "frc-label" }, lg);
          lab.textContent = a.label + " " + fmt(a.value) + " N";
        } else {
          labelAt(lg, it, x1, y1, editable ? 14 : 0, a.label + " " + fmt(a.value) + " N", a.colour);
        }
        if (editable) {
          const handle = svgEl("g", { class: "frc-handle", tabindex: -1 }, lg);
          svgEl("circle", { cx: hx1, cy: hy1, r: 20, fill: "transparent" }, handle);
          svgEl("circle", { cx: hx1, cy: hy1, r: 6, fill: "#ffffff", stroke: a.colour,
            "stroke-width": 2.5, class: "frc-handle-dot" }, handle);
          handle.addEventListener("pointerdown", ev => startDrag(ev, it));
        }
        if (state.showComponents) drawComponents(it);
      });
      placeDeferred(items);
      svg.setAttribute("aria-label", "Force diagram: " +
        (state.arrows.length ? state.arrows.map(a => (multi ? a.body + " " : "") + a.label + " " + fmt(a.value) +
          " newtons " + DIR_NAME[a.dir]).join(", ") : "no forces yet") + ".");
    }

    function svgPoint(ev) {
      const pt = svg.createSVGPoint();
      pt.x = ev.clientX;
      pt.y = ev.clientY;
      const m = svg.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : pt;
    }

    function startDrag(ev, it) {
      ev.preventDefault();
      const a = it.a;
      const u = it.u;
      const target = ev.currentTarget;
      try { target.setPointerCapture(ev.pointerId); } catch (e) { /* not needed */ }
      svg.classList.add("frc-dragging");
      const move = e => {
        const p = svgPoint(e);
        const along = (p.x - it.x0) * u[0] + (p.y - it.y0) * u[1];
        const raw = along / MAX_LEN * scaleOf(a.dir);
        setValue(a.id, Math.round(raw / stepOf(a.dir)) * stepOf(a.dir));
      };
      const up = () => {
        svg.classList.remove("frc-dragging");
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    }

    /* ---------------- the force table ---------------- */
    function renderTable() {
      tbody.textContent = "";
      tableWrap.classList.toggle("frc-empty", !state.arrows.length);
      const wrongIds = state.marks ? state.marks.wrongIds : [];
      const contactWrong = state.marks ? state.marks.contactWrong : [];
      const ordered = multi ? bodies.flatMap(b => state.arrows.filter(a => a.body === b.id)) : state.arrows;
      ordered.forEach(a => {
        const b = bodyById[a.body];
        const tr = htmlEl("tr", wrongIds.includes(a.id) ? "frc-row-wrong" : "");
        tr.dataset.id = a.id;
        if (multi) tr.appendChild(htmlEl("td", "frc-c-body", a.body));
        const nameCell = htmlEl("td", "frc-c-name");
        const dot = htmlEl("span", "frc-dot");
        dot.style.background = a.colour;
        nameCell.append(dot, document.createTextNode(a.label));
        tr.appendChild(nameCell);

        const dirCell = htmlEl("td", "frc-c-dir");
        if (a.locked || state.answered) {
          dirCell.textContent = ARROW[a.dir] + " " + DIR_NAME[a.dir];
        } else {
          const sel = htmlEl("select", "frc-dir-select");
          sel.setAttribute("aria-label", a.label + " direction");
          b.dirs.forEach(d => {
            const o = htmlEl("option", "", ARROW[d] + " " + DIR_NAME[d]);
            o.value = d;
            if (d === a.dir) o.selected = true;
            sel.appendChild(o);
          });
          sel.addEventListener("change", () => setDir(a.id, sel.value));
          dirCell.appendChild(sel);
        }
        tr.appendChild(dirCell);

        const valCell = htmlEl("td", "frc-c-value");
        if (a.locked || state.answered) {
          valCell.appendChild(htmlEl("span", "frc-value-fixed", fmt(a.value) + " N"));
          if (a.locked && (mode === "build" || mode === "missing")) {
            valCell.appendChild(htmlEl("span", "frc-given", "given"));
          }
        } else {
          const minus = button("−", "frc-step");
          const input = htmlEl("input", "frc-value");
          input.type = "text";
          input.inputMode = "decimal";
          input.value = fmt(a.value);
          input.setAttribute("aria-label", a.label + " size in newtons");
          const plus = button("+", "frc-step");
          minus.setAttribute("aria-label", "Smaller " + a.label);
          plus.setAttribute("aria-label", "Bigger " + a.label);
          minus.addEventListener("click", () => setValue(a.id, a.value - stepOf(a.dir)));
          plus.addEventListener("click", () => setValue(a.id, a.value + stepOf(a.dir)));
          input.addEventListener("input", () => {
            const v = parseNum(input.value);
            if (isFinite(v)) setValue(a.id, v, true);
          });
          input.addEventListener("change", () => { input.value = fmt(a.value); });
          input.addEventListener("keydown", ev => {
            if (ev.key === "ArrowUp") { ev.preventDefault(); setValue(a.id, a.value + stepOf(a.dir)); }
            if (ev.key === "ArrowDown") { ev.preventDefault(); setValue(a.id, a.value - stepOf(a.dir)); }
          });
          valCell.append(minus, input, htmlEl("span", "frc-unit", "N"), plus);
        }
        tr.appendChild(valCell);

        if (config.contact) {
          const checked = !!state.marks && !state.answered;
          const cWrong = contactWrong.includes(a.id);
          const cCell = htmlEl("td", "frc-c-contact" + (checked ? (cWrong ? " frc-cell-wrong" : " frc-cell-right") : ""));
          [["contact", "Contact"], ["non", "Non-contact"]].forEach(([v, t]) => {
            const pill = button(t, "frc-pill frc-pill-small");
            pill.setAttribute("aria-pressed", state.contact[a.id] === v ? "true" : "false");
            pill.disabled = state.answered;
            pill.addEventListener("click", () => {
              if (state.answered) return;
              state.contact[a.id] = state.contact[a.id] === v ? undefined : v;
              clearMarks();
              renderTable();
            });
            cCell.appendChild(pill);
          });
          if (checked) {
            const mark = htmlEl("span", "frc-c-mark " + (cWrong ? "frc-c-mark-wrong" : "frc-c-mark-right"),
              cWrong ? "✗" : "✓");
            mark.setAttribute("aria-label", cWrong ? (state.contact[a.id] ? "wrong" : "not chosen") : "correct");
            cCell.appendChild(mark);
          }
          tr.appendChild(cCell);
        }

        const rmCell = htmlEl("td", "frc-c-remove frc-noprint");
        if (!a.locked && !state.answered) {
          const rm = button("✕", "frc-remove");
          rm.title = "Remove " + a.label;
          rm.setAttribute("aria-label", "Remove " + a.label);
          rm.addEventListener("click", () => removeArrow(a.id));
          rmCell.appendChild(rm);
        }
        tr.appendChild(rmCell);
        tbody.appendChild(tr);
      });
    }

    /* ---------------- net force read-out ---------------- */
    // the axes of a body that have (or should have) forces along them
    function axesOf(b, arrows) {
      const list = answerForces.filter(f => (f.body || bodies[0].id) === b.id)
        .concat((arrows || []).filter(a => a.body === b.id));
      const out = [];
      ["x", "y"].forEach(axis => {
        if (list.some(f => Math.abs(comps(f.dir, 1, b.frame)[axis === "x" ? 0 : 1]) > 1e-6)) out.push(axis);
      });
      return out;
    }

    function axisLabel(b, axis) {
      return capitalise(FRAMES[b.frame][axis].name);
    }

    function renderNet() {
      netPanel.textContent = "";
      const show = state.revealNet || state.answered;
      netPanel.hidden = !show || config.counts === "none" && !state.answered;
      if (netPanel.hidden) return;
      netPanel.appendChild(htmlEl("span", "frc-net-title", "Net force:"));
      bodies.forEach(b => {
        const net = netOf(state.arrows, b);
        let axes = axesOf(b, state.arrows);
        if (!axes.length) axes = ["y"];
        axes.forEach(axis => {
          const v = net[axis];
          const item = htmlEl("span", "frc-net-item" + (sgn(v, tol) ? " frc-net-unbalanced" : " frc-net-zero"));
          item.appendChild(htmlEl("span", "frc-net-axis", (multi ? b.id + " " : "") +
            (multi ? FRAMES[b.frame][axis].name : axisLabel(b, axis))));
          item.appendChild(htmlEl("b", "", netText(v, b, axis)));
          netPanel.appendChild(item);
        });
      });
    }

    /* ---------------- questions ---------------- */
    function pillGroup(label, choices, key, extraClass) {
      const wrap = htmlEl("div", "frc-q" + (extraClass ? " " + extraClass : ""));
      wrap.appendChild(htmlEl("div", "frc-q-label", label));
      const row = htmlEl("div", "frc-pills");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", label);
      choices.forEach(([value, text]) => {
        const p = button(text, "frc-pill");
        p.dataset.value = value;
        p.addEventListener("click", () => {
          if (state.answered) return;
          state.q[key] = state.q[key] === value ? null : value;
          clearMarks();
          syncQuestions();
        });
        row.appendChild(p);
      });
      wrap.appendChild(row);
      wrap.appendChild(htmlEl("span", "frc-q-mark"));
      qPanel.appendChild(wrap);
      qEls[key] = wrap;
    }

    function numberQuestion(labelHtml, key, unit, dirKey, dirs) {
      const wrap = htmlEl("div", "frc-q frc-q-number");
      const lab = htmlEl("div", "frc-q-label");
      lab.innerHTML = labelHtml;
      wrap.appendChild(lab);
      const row = htmlEl("div", "frc-q-row");
      const input = htmlEl("input", "frc-q-input");
      input.type = "text";
      input.inputMode = "decimal";
      input.setAttribute("aria-label", lab.textContent);
      input.addEventListener("input", () => {
        state.q[key] = input.value;
        if (wrap._dir) syncZeroDir(key);
        clearMarks();
      });
      row.append(input, htmlEl("span", "frc-unit", unit));
      if (dirKey) {
        const sel = htmlEl("select", "frc-q-dir");
        sel.setAttribute("aria-label", lab.textContent + " direction");
        [["", "direction…"]].concat(dirs.map(d => [d, ARROW[d] + " " + DIR_NAME[d]])).forEach(([v, t]) => {
          const o = htmlEl("option", "", t);
          o.value = v;
          sel.appendChild(o);
        });
        sel.addEventListener("change", () => { state.q[dirKey] = sel.value; clearMarks(); });
        row.appendChild(sel);
        wrap._dir = sel;
        wrap._dirKey = dirKey;
      }
      wrap.appendChild(row);
      wrap.appendChild(htmlEl("span", "frc-q-mark"));
      wrap._input = input;
      qPanel.appendChild(wrap);
      qEls[key] = wrap;
    }

    function buildQuestions() {
      qPanel.textContent = "";
      bodies.forEach(b => {
        if (mode === "analyse") {
          axesOf(b, []).forEach(axis => {
            const f = FRAMES[b.frame][axis];
            const label = multi ? "Net force on <b>" + b.id + "</b> (" + f.name + ")"
              : b.frame === "slope" ? "Net force <b>" + f.name + "</b>"
                : "Net <b>" + f.name + "</b> force";
            numberQuestion(label, qNet(b, axis), "N", qDir(b, axis), [f.pos, f.neg]);
          });
        }
        if (config.questions && mode !== "missing") {
          pillGroup("Are the forces" + onWhat(b) + " balanced or unbalanced?",
            [["balanced", "Balanced"], ["unbalanced", "Unbalanced"]], qBal(b));
        }
        if (config.questions && mode === "analyse") {
          const mc = motionChoices(b, b.net);
          pillGroup("What happens to the " + (multi ? b.noun : b.noun + "'s") + (multi ? "" : " motion") + "?",
            mc.list, qMot(b), "frc-q-motion");
        }
      });
      if (config.accel) {
        const b = accelBody();
        const dirs = multi ? null : b.frame === "slope" ? ["up-slope", "down-slope"] : WORLD_DIRS;
        numberQuestion((multi ? "Acceleration of A and B: " : "Acceleration: ") +
          "<i>a</i> = <i>F</i><sub>net</sub> ÷ <i>m</i>", "acc", "m/s²", dirs ? "accd" : null, dirs);
      }
      qPanel.hidden = !qPanel.children.length;
    }

    // 0 has no direction, so the direction box is cleared and switched off
    function syncZeroDir(key) {
      const wrap = qEls[key];
      const isZero = parseNum(state.q[key]) === 0;
      if (isZero) state.q[wrap._dirKey] = "";
      wrap._dir.disabled = state.answered || isZero;
      wrap._dir.value = state.q[wrap._dirKey] || "";
      wrap._dir.title = isZero ? "0 has no direction" : "";
    }

    function syncQuestions() {
      Object.keys(qEls).forEach(key => {
        const wrap = qEls[key];
        wrap.querySelectorAll(".frc-pill").forEach(p => {
          p.setAttribute("aria-pressed", state.q[key] === p.dataset.value ? "true" : "false");
          p.disabled = state.answered;
        });
        if (wrap._input) {
          if (document.activeElement !== wrap._input) wrap._input.value = state.q[key] || "";
          wrap._input.readOnly = state.answered;
        }
        if (wrap._dir) {
          wrap._dir.value = state.q[wrap._dirKey] || "";
          wrap._dir.disabled = state.answered || parseNum(state.q[key]) === 0;
        }
        const res = state.marks && state.marks.q[key];
        wrap.classList.toggle("frc-q-right", res === true);
        wrap.classList.toggle("frc-q-wrong", res === false);
        wrap.querySelector(".frc-q-mark").textContent = res === true ? "✓" : res === false ? "✗" : "";
      });
    }

    /* ---------------- marking ---------------- */
    function sums(list) {
      const map = new Map();
      list.forEach(a => {
        const key = a.body + "|" + a.group + "|" + a.dir;
        if (!map.has(key)) map.set(key, { body: a.body, group: a.group, dir: a.dir, sum: 0, ids: [] });
        const e = map.get(key);
        e.sum += a.value;
        e.ids.push(a.id);
      });
      return map;
    }

    function wrongWayText(group, b) {
      return groupWords(group, b.ctx).dir;
    }

    // compare student arrows with the answer forces: missing, extra and
    // wrong-way forces (by group, so weight = gravity and push = thrust)
    function compareForces(studentArrows, answerList) {
      const issues = [];
      const wrongIds = [];
      const want = sums(answerList.map((f, i) => Object.assign({ id: -1 - i }, f,
        { body: f.body || bodies[0].id })));
      const got = sums(studentArrows);
      const reported = new Set();
      want.forEach((w, key) => {
        if (got.has(key)) return;
        const b = bodyById[w.body];
        const words = groupWords(w.group, b.ctx);
        const where = multi ? " on " + w.body : "";
        // the same force drawn another way (that the answer does not have)
        let other = null;
        got.forEach(g => {
          if (!other && g.body === w.body && g.group === w.group && !want.has(g.body + "|" + g.group + "|" + g.dir)) {
            other = g;
          }
        });
        if (other) {
          if (!reported.has(w.body + "|" + w.group)) {
            issues.push({ kind: "dir", check: capitalise(words.name) + where + " is pointing the wrong way.",
              hint: wrongWayText(w.group, b) });
            reported.add(w.body + "|" + w.group);
          }
          wrongIds.push(...other.ids);
        } else {
          const ax = axisOf(w.dir, b.frame);
          const look = b.frame === "slope" ? (ax === "x" ? " (look along the slope)." :
            ax === "y" ? " (look at right angles to the slope)." : " (look at the up and down forces).")
            : ax === "y" ? " (look at the up and down forces)." : " (look at the forces across).";
          issues.push({ kind: "missing", check: "A force is missing" + where + look, hint: words.missing });
        }
      });
      got.forEach((g, key) => {
        if (want.has(key)) return;
        if (reported.has(g.body + "|" + g.group)) return;
        const b = bodyById[g.body];
        const words = groupWords(g.group, b.ctx);
        const groupWanted = [...want.values()].some(w => w.body === g.body && w.group === g.group);
        const label = studentArrows.find(a => a.id === g.ids[0]).label;
        issues.push({ kind: "extra", check: label + (multi ? " on " + g.body : "") + " (" + ARROW[g.dir] +
          ") should not be there.", hint: groupWanted ? words.dir : words.extra });
        wrongIds.push(...g.ids);
      });
      return { issues: issues, wrongIds: wrongIds, want: want, got: got };
    }

    function sizeIssues(cmp, studentArrows) {
      const issues = [];
      const wrongIds = [];
      cmp.want.forEach((w, key) => {
        const g = cmp.got.get(key);
        if (!g || Math.abs(g.sum - w.sum) <= tol) return;
        const label = studentArrows.find(a => a.id === g.ids[0]).label;
        issues.push({ kind: "size", check: "The " + label + " arrow" + (multi ? " on " + w.body : "") +
          " is the wrong size.",
        hint: "Read the description again for the size of " + groupWords(w.group, bodyById[w.body].ctx).name +
            (g.sum > w.sum ? " - your arrow is too big." : " - your arrow is too small.") });
        wrongIds.push(...g.ids);
      });
      return { issues: issues, wrongIds: wrongIds };
    }

    function netIssues() {
      const out = [];
      bodies.forEach(b => {
        const net = netOf(state.arrows, b);
        const list = [];
        ["y", "x"].forEach(axis => {
          const need = sgn(b.net[axis], tol);
          const got = sgn(net[axis], tol);
          if (need !== got) {
            const text = netAdvice(b, axis, need, got);
            list.push({ kind: "net", check: text, hint: text });
          }
        });
        // the motion's own axis first ("check the ... forces too" last): it is the main idea
        list.sort((p, q) => (p.check.indexOf("too:") >= 0) - (q.check.indexOf("too:") >= 0));
        out.push(...list);
      });
      return out;
    }

    function tolNum(want) {
      return isRamp ? Math.max(0.5, Math.abs(want) * 0.02) : Math.max(0.01, Math.abs(want) * 0.005);
    }

    function questionIssues(q) {
      const issues = [];
      const marks = {};
      bodies.forEach(b => {
        const where = multi ? " on " + b.id : "";
        ["x", "y"].forEach(axis => {
          const k = qNet(b, axis), dk = qDir(b, axis);
          if (!qEls[k]) return;
          const v = b.net[axis];
          const want = Math.abs(v) <= tol ? 0 : Math.abs(v);
          const wantDir = want ? axisDirName(b.frame, axis, v) : "";
          const name = FRAMES[b.frame][axis].name;
          const got = parseNum(q[k]);
          if (!isFinite(got)) {
            marks[k] = false;
            issues.push({ kind: "q", check: "Work out the net force" + where + " (" + name + ").",
              hint: b.frame === "slope" ? "Add the parts of the forces acting " + name + ": take away the ones " +
                "acting the opposite way. The weight has a part along the slope (W × sin θ) and a part into " +
                "the slope (W × cos θ)."
                : "Add the forces acting the same way; take away forces acting the opposite way." });
            return;
          }
          const onAxis = state.arrows.filter(a => a.body === b.id && axisOf(a.dir, b.frame) === axis);
          const total = onAxis.reduce((s, a) => s + a.value, 0);
          if (Math.abs(got - want) > tolNum(want)) {
            marks[k] = false;
            const added = onAxis.length > 1 && Math.abs(got - total) < 1e-6 && Math.abs(total - want) > 1e-6;
            issues.push({ kind: "q", check: "The net force" + where + " (" + name + ") is not right.",
              hint: added ? "You added all the forces. Forces in opposite directions work against each other, " +
                "so take the smaller from the bigger."
                : b.frame === "slope" ? "Along the slope, the part of the weight is W × sin θ; at right angles " +
                  "it is W × cos θ. Add the parts acting one way and take away the parts acting the other way."
                  : "Add the forces acting the same way, then take away the forces acting the opposite way." });
          } else if (want > 0 && q[dk] !== wantDir) {
            marks[k] = false;
            issues.push({ kind: "q", check: "Give the direction of the net force" + where + " (" + name + ").",
              hint: "The net force acts in the same direction as the bigger force(s)." });
          } else {
            marks[k] = true;
          }
        });
        if (qEls[qBal(b)]) {
          const want = bodyBalanced(b) ? "balanced" : "unbalanced";
          const k = qBal(b);
          if (q[k] !== want) {
            marks[k] = false;
            issues.push({ kind: "q", check: q[k] ? "Balanced or unbalanced" + where + ": look again." :
              "Choose balanced or unbalanced" + where + ".",
            hint: "Forces are balanced when the net force is 0 in every direction. Otherwise they are " +
              "unbalanced." });
          } else marks[k] = true;
        }
        if (qEls[qMot(b)]) {
          const k = qMot(b);
          const right = motionChoices(b, b.net).right;
          if (q[k] !== right) {
            marks[k] = false;
            issues.push({ kind: "q", check: q[k] ? "The change in motion" + where + " is not right." :
              "Choose what happens to the motion" + where + ".",
            hint: "Balanced forces: no change (it stays still, or keeps the same speed). Unbalanced: it speeds " +
              "up, slows down or changes direction, towards the net force." });
          } else marks[k] = true;
        }
      });
      if (qEls.acc) {
        const acc = accelAnswer();
        const b = accelBody();
        const got = parseNum(q.acc);
        if (!isFinite(got) || Math.abs(got - acc.value) > Math.max(0.01, acc.value * 0.01) * (isRamp ? 3 : 1)) {
          marks.acc = false;
          issues.push({ kind: "q", check: isFinite(got) ? "The acceleration is not right." : "Work out the acceleration.",
            hint: "a = F_net ÷ m: divide the net force" + (multi ? " on " + b.id : "") + " (in N) by the mass (" +
              fmt(b.mass) + " kg). Use the net force, not just one of the forces." +
              (multi ? " A and B are joined, so they have the same size of acceleration." : "") });
        } else if (qEls.acc._dir && acc.value > 0 && q.accd !== acc.dir) {
          marks.acc = false;
          issues.push({ kind: "q", check: "Give the direction of the acceleration.",
            hint: "The acceleration is in the same direction as the net force." });
        } else marks.acc = true;
      }
      return { issues: issues, marks: marks };
    }

    function contactIssues() {
      const wrong = [];
      let unanswered = 0;
      if (!config.contact) return { issues: [], wrong: wrong };
      state.arrows.forEach(a => {
        const c = state.contact[a.id];
        if (!c) { unanswered++; wrong.push(a.id); }
        else if ((c === "contact") !== a.contact) wrong.push(a.id);
      });
      const issues = [];
      if (wrong.length) {
        issues.push({ kind: "contact", check: unanswered === wrong.length ?
          "Choose contact or non-contact for every force." : "Some forces are not sorted correctly into contact " +
          "and non-contact.",
        hint: "A contact force needs things to touch (pushes, friction, air resistance, tension, normal force, " +
          "buoyancy). Gravity, magnetic and electrostatic forces act without touching: they are non-contact." });
      }
      return { issues: issues, wrong: wrong };
    }

    // block and tackle: one arrow for each rope section, all the same size
    // (it is one rope, so every section has the same tension)
    function strandIssue() {
      if (!config.strands) return null;
      const ups = state.arrows.filter(a => a.group === "tension" && a.dir === "up");
      const ids = ups.filter(a => !a.locked).map(a => a.id);
      if (ups.length !== config.strands) {
        return { ids: ids, issue: { kind: "strands", check: "There should be one tension arrow for each rope " +
          "section holding up the load (" + config.strands + ").",
        hint: "Count the rope sections that go up from the moving pulley: each one pulls up on the load with " +
          "the same tension, so draw " + config.strands + " tension arrows, all the same size." } };
      }
      const sizes = ups.map(a => a.value);
      if (Math.max(...sizes) - Math.min(...sizes) > tol) {
        return { ids: ids, issue: { kind: "strands", check: "The rope sections must all pull with the same tension.",
          hint: "It is one rope, so every section pulls with the same tension: make all " + config.strands +
            " tension arrows the same size." } };
      }
      return null;
    }

    // two objects joined by one string: the tension on A and on B is the same
    const joined = multi && ["A", "B"].every(id => answerForces.some(f => f.body === id && f.group === "tension"));
    function joinedIssue() {
      if (!joined) return null;
      const t = id => state.arrows.filter(a => a.body === id && a.group === "tension").reduce((s, a) => s + a.value, 0);
      const tA = t("A"), tB = t("B");
      if (tA > 0 && tB > 0 && Math.abs(tA - tB) > tol) {
        return { ids: state.arrows.filter(a => a.group === "tension" && !a.locked).map(a => a.id),
          issue: { kind: "joined", check: "The tension on A and on B should be the same size.",
            hint: "A and B are joined by the same string, so the string pulls on each of them with the same " +
              "size of tension." } };
      }
      return null;
    }

    // everything that is wrong, most important first
    function findIssues() {
      let issues = [];
      let wrongIds = [];
      if (mode === "build") {
        if (!state.arrows.length) {
          issues.push({ kind: "empty", check: "Add the forces acting on the " + (multi ? "masses" : bodies[0].noun) + ".",
            hint: "Start with gravity: it acts on every object. Then think about everything touching the " +
              (multi ? "masses (the string!)" : bodies[0].noun) + "." });
        } else {
          const cmp = compareForces(state.arrows, answerForces);
          issues = issues.concat(cmp.issues);
          wrongIds = wrongIds.concat(cmp.wrongIds);
          if (!cmp.issues.length) {
            [strandIssue(), joinedIssue()].forEach(r => {
              if (!r) return;
              cmp.issues.push(r.issue);
              issues.push(r.issue);
              wrongIds = wrongIds.concat(r.ids);
            });
          }
          if (!cmp.issues.length) {
            if (config.values === "exact") {
              const s = sizeIssues(cmp, state.arrows);
              issues = issues.concat(s.issues);
              wrongIds = wrongIds.concat(s.wrongIds);
            } else {
              issues = issues.concat(netIssues());
            }
          }
        }
      } else if (mode === "missing") {
        const added = state.arrows.filter(a => !a.locked);
        const missing = answerForces.filter(f => f.missing);
        if (!added.length) {
          const m = missing[0];
          issues.push({ kind: "empty", check: "Add the missing force.",
            hint: m ? "Compare the forces that are drawn with the goal. The missing force acts " + WAY[m.dir] +
              (multi ? " on " + m.body : "") + "." : "Compare the forces with the goal." });
        } else {
          const cmp = compareForces(added, missing);
          if (!cmp.issues.length) {
            [strandIssue(), joinedIssue()].forEach(r => {
              if (!r) return;
              cmp.issues.push(r.issue);
              cmp.wrongIds.push(...r.ids);
            });
          }
          issues = issues.concat(cmp.issues);
          wrongIds = wrongIds.concat(cmp.wrongIds);
          if (!cmp.issues.length) {
            cmp.want.forEach((w, key) => {
              const g = cmp.got.get(key);
              if (g && Math.abs(g.sum - w.sum) > tol) {
                const b = bodyById[w.body];
                const axis = axisOf(w.dir, b.frame) || "y";
                const net = netOf(state.arrows, b);
                const label = added.find(a => a.id === g.ids[0]).label;
                issues.push({ kind: "size", check: "Right force, but the size of the " + label + " is not right.",
                  hint: "The net force" + onWhat(b) + " (" + FRAMES[b.frame][axis].name + ") needs to be " +
                    netText(b.net[axis], b, axis) + ". Your forces give " + netText(net[axis], b, axis) +
                    ". Change the size until they match." });
                wrongIds.push(...g.ids);
              }
            });
          }
        }
      }
      // a 0 N arrow is no force at all, so it must not count towards a balance
      const zero = state.arrows.filter(a => !a.locked && a.value <= 0);
      if (zero.length) {
        issues.unshift({ kind: "zero", check: "Give every force a size bigger than 0 N, or remove it with ✕.",
          hint: "An arrow of 0 N means there is no force. If a force is not acting, remove it with ✕; " +
            "if it is, give it a size." });
        wrongIds = wrongIds.concat(zero.map(a => a.id));
      }
      const qi = questionIssues(state.q);
      const ci = contactIssues();
      issues = issues.concat(qi.issues, ci.issues);
      return { issues: issues, wrongIds: wrongIds, q: qi.marks, contactWrong: ci.wrong };
    }

    /* ---------------- updates ---------------- */
    function clearMarks() {
      if (!state.marks) {
        hintBox.textContent = "";
        return;
      }
      state.marks = null;
      root.classList.remove("frc-right", "frc-wrong");
      hintBox.textContent = "";
      setFeedback("");
      drawArrows();
      renderTable();
      syncQuestions();
    }

    function changed() {
      if (state.marks || feedback.textContent) setFeedback("");
      state.marks = null;
      root.classList.remove("frc-right", "frc-wrong");
      hintBox.textContent = "";
      testNote.textContent = "";
      drawArrows();
      renderNet();
      tbody.querySelectorAll(".frc-row-wrong").forEach(r => r.classList.remove("frc-row-wrong"));
      syncQuestions();
    }

    function renderAll() {
      drawArrows();
      renderTable();
      renderNet();
      syncQuestions();
    }

    /* ---------------- buttons ---------------- */
    function check() {
      arm(null);
      if (config.counts === "check") state.revealNet = true;
      const result = findIssues();
      state.marks = result;
      renderAll();
      if (!result.issues.length) {
        root.classList.add("frc-right");
        root.classList.remove("frc-wrong");
        setFeedback({
          build: "Well done - your force diagram matches the motion!",
          analyse: "Well done - all correct!",
          missing: "Well done - that is the missing force!",
        }[mode], "good");
        root.dispatchEvent(new CustomEvent("activitygroup:complete",
          { bubbles: true, detail: { how: "check", activity: "forces" } }));
      } else {
        root.classList.add("frc-wrong");
        root.classList.remove("frc-right");
        const lines = result.issues.slice(0, 4).map(i => i.check);
        if (result.issues.length > 4) lines.push("... and " + (result.issues.length - 4) + " more.");
        setFeedback(lines, "bad");
      }
    }

    function giveHint() {
      const result = findIssues();
      hintBox.textContent = "";
      const label = htmlEl("span", "frc-hint-label", "Hint: ");
      hintBox.appendChild(label);
      hintBox.appendChild(document.createTextNode(result.issues.length ? result.issues[0].hint :
        "Everything looks right - press Check."));
    }

    function showAnswer() {
      arm(null);
      state.answered = true;
      state.arrows = answerArrows();
      state.q = answerQuestions();
      state.contact = {};
      state.arrows.forEach(a => { state.contact[a.id] = a.contact ? "contact" : "non"; });
      state.marks = null;
      root.classList.remove("frc-right", "frc-wrong");
      root.classList.add("frc-answered");
      hintBox.textContent = "";
      renderAll();
      setFeedback(allBalanced() ? "This is the answer: the forces are balanced, so the motion does not change." :
        "This is the answer: unbalanced forces change the motion, in the direction of the net force.", "info");
      root.dispatchEvent(new CustomEvent("activitygroup:complete",
        { bubbles: true, detail: { how: "answer", activity: "forces" } }));
    }

    function reset() {
      arm(null);
      stopTest();
      state.answered = false;
      state.arrows = startingArrows();
      state.q = emptyQuestions();
      state.contact = {};
      state.marks = null;
      state.revealNet = config.counts === "live";
      root.classList.remove("frc-right", "frc-wrong", "frc-answered");
      hintBox.textContent = "";
      testNote.textContent = "";
      setFeedback("");
      renderAll();
    }

    function setComponents(on) {
      state.showComponents = on;
      btnComp.textContent = on ? "Hide components" : "Show components";
      btnComp.setAttribute("aria-pressed", on ? "true" : "false");
      drawArrows();
    }

    /* ---------------- ▶ Test: animate with the student's forces ---------------- */
    let animFrame = null, animTimer = null;

    function moveBody(b, pos) {
      const tr = "translate(" + pos[0].toFixed(1) + "," + pos[1].toFixed(1) + ")";
      b.objMove.setAttribute("transform", tr);
      b.arrowMove.setAttribute("transform", tr);
      ropes.forEach(r => {
        if (r.body !== b) return;
        r.el.setAttribute("x2", r.end[0] + pos[0]);
        r.el.setAttribute("y2", r.end[1] + pos[1]);
      });
    }

    function stopTest() {
      if (animFrame) cancelAnimationFrame(animFrame);
      if (animTimer) clearTimeout(animTimer);
      animFrame = animTimer = null;
      state.testing = false;
      btnTest.disabled = false;
      bodies.forEach(b => {
        b.objMove.removeAttribute("transform");
        b.arrowMove.removeAttribute("transform");
      });
      ropes.forEach(r => { r.el.setAttribute("x2", r.end[0]); r.el.setAttribute("y2", r.end[1]); });
    }

    function describeBody(b) {
      const net = netOf(state.arrows, b);
      const m = b.motion;
      const travel = travelOf(m);
      const probe = Object.assign({}, b, { motion: travel ? { travel: travel, change: "unknown" } : null });
      const mc = motionChoices(probe, net);
      const noun = b.noun;
      let said;
      if (mc.right === "rest") said = "stays where it is";
      else if (mc.right && mc.right.indexOf("start-") === 0) said = "starts to move " + WAY[mc.right.slice(6)];
      else if (mc.right === "steady") said = "keeps moving " + WAY[travel] + " at a steady speed";
      else if (mc.right === "faster") said = "speeds up";
      else if (mc.right === "slower") said = "slows down";
      else said = "changes direction";
      let text = (multi ? capitalise(noun) : "With your forces, the " + noun) + " " + said + ".";
      if (b.onSurface && sgn(net.y, tol) < 0) {
        text += " (It would sink into the " + (b.surface || "ground") + "!)";
      }
      let matches = null;
      if (m && m.change !== "unknown") {
        const want = motionChoices(probe, b.net).right;
        matches = want === mc.right;
      }
      return { text: text, matches: matches };
    }

    // is the student's diagram finished? (build and missing modes)
    function diagramProblems() {
      if (mode === "build") {
        if (!state.arrows.some(a => !a.locked) && !answerForces.every(f => f.given)) return "empty";
        const cmp = compareForces(state.arrows, answerForces);
        const strand = cmp.issues.length ? null : strandIssue();
        const join = cmp.issues.length ? null : joinedIssue();
        return cmp.issues.length || strand || join || state.arrows.some(a => !a.locked && a.value <= 0)
          ? "unfinished" : null;
      }
      if (mode === "missing") {
        const added = state.arrows.filter(a => !a.locked);
        if (!added.length) return "empty";
        const cmp = compareForces(added, answerForces.filter(f => f.missing));
        return cmp.issues.length || added.some(a => a.value <= 0) ? "unfinished" : null;
      }
      return null;
    }

    function runTest() {
      if (state.testing) return;
      arm(null);
      const problem = diagramProblems();
      if (problem === "empty" && mode === "build") {
        testNote.textContent = "There are no forces on the diagram yet. Add the forces acting on the " +
          (multi ? "objects" : bodies[0].noun) + ", then test again.";
        return;
      }
      const results = bodies.map(describeBody);
      let text = (multi ? "With your forces: " : "") + results.map(r => r.text).join(" ");
      const known = results.filter(r => r.matches !== null);
      if (problem === "empty") {
        text += " Add the missing force, then test again.";
      } else if (known.length) {
        const all = known.every(r => r.matches);
        if (!all) text += " That does not match the description yet.";
        else if (problem) text += " That is the right motion, but the diagram is not finished: a force is " +
          "missing, extra, the wrong way or 0 N. Press Check to find out.";
        else text += " That matches the description.";
      }
      testNote.textContent = text;
      if (reduceMotion) return;
      state.testing = true;
      btnTest.disabled = true;
      const T = 2600, D = 150;
      const aFull = 2 * D / (T * T);
      const plans = bodies.map(b => {
        // the net force on the screen (world), from all the student's arrows on this body
        let nx = 0, ny = 0;
        state.arrows.filter(a => a.body === b.id).forEach(a => {
          const u = unitS(a.dir);
          nx += u[0] * a.value;
          ny += u[1] * a.value;
        });
        const big = Math.max(config.max.x, config.max.y);
        const travel = travelOf(b.motion);
        const v0 = travel ? unitS(travel).map(c => c * D / T * 0.9) : [0, 0];
        const accel = [nx, ny].map(n => {
          if (Math.abs(n) <= tol) return 0;
          const f = Math.min(1, Math.abs(n) / (big * 0.4));
          return Math.sign(n) * aFull * Math.max(0.45, f) * 1.6;
        });
        // only friction and resistance against the motion: it stops, it does not go backwards
        let stopAt = Infinity;
        if (travel) {
          const ut = unitS(travel);
          const aAlong = dot(accel, ut);
          const backs = state.arrows.filter(a => a.body === b.id && dot(unitS(a.dir), ut) < -1e-6);
          if (aAlong < 0 && backs.length && backs.every(a => RESISTIVE.includes(a.group))) {
            stopAt = Math.abs(dot(v0, ut) / aAlong);
          }
        }
        const c = boxCentre(b), e = screenExtent(b);
        const lim = [[vb[0] + 10 - (c[0] - e[0]), vb[0] + vb[2] - 10 - (c[0] + e[0])],
          [vb[1] + 10 - (c[1] - e[1]), vb[1] + vb[3] - 10 - (c[1] + e[1])]];
        return { b: b, v0: v0, accel: accel, stopAt: stopAt, lim: lim };
      });
      const start = performance.now();
      function frame(now) {
        const t = Math.min(T, now - start);
        plans.forEach(pl => {
          const tt = Math.min(t, pl.stopAt);
          const pos = [0, 1].map(k => Math.max(pl.lim[k][0], Math.min(pl.lim[k][1],
            pl.v0[k] * tt + 0.5 * pl.accel[k] * tt * tt)));
          moveBody(pl.b, pos);
        });
        if (t < T) animFrame = requestAnimationFrame(frame);
        else { animFrame = null; animTimer = setTimeout(stopTest, 900); }
      }
      animFrame = requestAnimationFrame(frame);
    }

    /* ---------------- printing and pictures ---------------- */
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

    function snapshot() {
      return JSON.parse(JSON.stringify({ arrows: state.arrows, q: state.q, contact: state.contact,
        answered: state.answered, revealNet: state.revealNet, marks: state.marks,
        cls: root.className, fb: feedback.innerHTML, fbc: feedback.className, hint: hintBox.innerHTML }));
    }

    function restore(s) {
      state.arrows = s.arrows;
      state.q = s.q;
      state.contact = s.contact;
      state.answered = s.answered;
      state.revealNet = s.revealNet;
      state.marks = s.marks;
      root.className = s.cls;
      feedback.innerHTML = s.fb;
      feedback.className = s.fbc;
      hintBox.innerHTML = s.hint;
      renderAll();
    }

    function printAs(pm) {
      arm(null);
      stopTest();
      const saved = pm === "current" ? null : snapshot();
      if (pm === "blank") {
        state.arrows = startingArrows();
        state.q = emptyQuestions();
        state.contact = {};
        state.marks = null;
        state.answered = false;
        state.revealNet = false;
        root.classList.remove("frc-right", "frc-wrong", "frc-answered");
        renderAll();
      } else if (pm === "answers") {
        state.arrows = answerArrows();
        state.q = answerQuestions();
        state.contact = {};
        state.arrows.forEach(a => { state.contact[a.id] = a.contact ? "contact" : "non"; });
        state.marks = null;
        state.answered = true;
        root.classList.remove("frc-right", "frc-wrong");
        renderAll();
      }
      root.classList.add("frc-print-" + pm);
      printBlock(root, () => {
        root.classList.remove("frc-print-" + pm);
        if (saved) restore(saved);
      });
    }

    function savePng() {
      const copy = svg.cloneNode(true);
      copy.setAttribute("xmlns", SVG_NS);
      copy.querySelectorAll(".frc-handle").forEach(h => h.remove());
      const scale = 2;
      const w = vb[2] * scale, h = vb[3] * scale;
      copy.setAttribute("width", w);
      copy.setAttribute("height", h);
      const url = "data:image/svg+xml;charset=utf-8," +
        encodeURIComponent(new XMLSerializer().serializeToString(copy));
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const c2 = canvas.getContext("2d");
          c2.fillStyle = "#ffffff";
          c2.fillRect(0, 0, w, h);
          c2.drawImage(img, 0, 0, w, h);
          const name = (config.title || "force diagram").toLowerCase()
            .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "force_diagram";
          canvas.toBlob(blob => {
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = name + ".png";
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            resolve();
          }, "image/png");
        };
        img.onerror = reject;
        img.src = url;
      });
    }

    btnCheck.addEventListener("click", check);
    btnHint.addEventListener("click", giveHint);
    btnAnswer.addEventListener("click", showAnswer);
    btnReset.addEventListener("click", reset);
    btnTest.addEventListener("click", runTest);
    btnComp.addEventListener("click", () => setComponents(!state.showComponents));
    btnPng.addEventListener("click", () => savePng().catch(error => {
      console.error("forces: could not make the picture", error);
      setFeedback("Sorry - the picture could not be made.", "bad");
    }));
    root.addEventListener("keydown", ev => {
      if (ev.key === "Escape" && state.armed) { arm(null); }
    });

    buildQuestions();
    state.arrows = startingArrows();
    state.q = emptyQuestions();
    renderAll();
    root.dataset.block = blockId;

    root._frc = { state: state, config: config, check: check, showAnswer: showAnswer, reset: reset,
      hint: giveHint, printAs: printAs, test: runTest, findIssues: findIssues,
      components: setComponents,
      add: (type, dir, body) => {
        const p = (config.palette || []).find(x => x.type === type);
        if (p) addArrow(p, body || bodies[0].id, dir);
        return state.arrows[state.arrows.length - 1];
      },
      setValue: setValue, remove: removeArrow,
      answer: (key, value) => { state.q[key] = value; syncQuestions(); },
      classify: (id, value) => { state.contact[id] = value; renderTable(); } };
  }

  /* =====================================================================
     start
     ===================================================================== */

  function startBlock(root) {
    if (root.dataset.frcReady) return;
    root.dataset.frcReady = "true";
    let config;
    try {
      config = decodeConfig(root.dataset.frc);
    } catch (error) {
      root.textContent = "forces: could not read the directive settings.";
      return;
    }
    root.textContent = "";
    initBlock(root, config);
  }

  function startAll() {
    document.querySelectorAll(".frc-block").forEach(startBlock);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startAll);
  } else {
    startAll();
  }
})();

;/* ---------- Full screen button ----------
   Adds a "Full screen" button to each forces block. In full screen the
   block fills the screen and the A− / A+ buttons make everything bigger for
   the board. */
(function () {
  "use strict";
  const PREFIX = "frc";
  const SELECTOR = ".frc-block";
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
