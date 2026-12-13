/* layoutlab - arrange text and shapes on a social media post and get feedback.

   Each .layoutlab-block holds its settings in a <script class="ll-config">
   JSON element. The script builds:

     * an SVG canvas the real size of the post (1080 px wide), where students
       drag, resize and restyle text, shapes, a picture and a logo
     * a side panel with layers, "add" buttons and the selected item's
       properties
     * live feedback on hierarchy, alignment, contrast, safe zones, readable
       text, overlaps and brand colours, with "Show me" buttons

   Work is saved in localStorage under "layoutlab:<id>". When every check
   passes in every format (after the student has changed something) the block
   sends a bubbling "activitygroup:complete" event.
*/
(function () {
  "use strict";

  const SVGNS = "http://www.w3.org/2000/svg";
  const LINE = 1.2;            // line height, as a multiple of the text size
  const MARGIN = 60;           // the 60 px margin from the tutorial
  const STORY_TOP = 250;       // Story safe zones from the tutorial
  const STORY_BOTTOM = 340;
  const MIN_TEXT = 28;         // smallest readable text on a 1080 px post
  const ALIGN_TOL = 6;         // px: "lined up"
  const NEAR_MISS = 40;        // px: "nearly lined up"
  const SNAP_SCREEN_PX = 7;    // snap distance on screen

  const FONT_STACKS = {
    sans: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
    serif: 'Georgia, "Times New Roman", Times, serif',
    display: 'Impact, "Arial Black", "Franklin Gothic Heavy", sans-serif',
    rounded: '"Arial Rounded MT Bold", "Nunito", "Varela Round", "Trebuchet MS", sans-serif',
    script: '"Brush Script MT", "Segoe Script", "Lucida Handwriting", cursive',
    mono: '"Courier New", Courier, monospace',
  };
  const FONT_LABELS = {
    sans: "Sans serif (Arial)",
    serif: "Serif (Georgia)",
    display: "Display (Impact)",
    rounded: "Rounded (Arial Rounded)",
    script: "Script (Brush Script)",
    mono: "Monospace (Courier)",
  };
  const FORMAT_LABELS = { square: "Square", portrait: "Portrait", story: "Story" };

  const CHECK_INFO = {
    hierarchy: {
      label: "Hierarchy",
      tip: "The most important words should be the biggest, so people see them first.",
    },
    alignment: {
      label: "Alignment",
      tip: "Line things up with each other, the centre or the margin so the design looks planned.",
    },
    contrast: {
      label: "Contrast",
      tip: "Text must stand out from what is behind it: 4.5 : 1, or 3 : 1 for big text (72 px, or 56 px bold).",
    },
    safezone: {
      label: "Safe zones",
      tip: "Keep text and logos inside the 60 px margin. On a Story, also keep them out of the top 250 px and bottom 340 px.",
    },
    readable: {
      label: "Readable text",
      tip: "Use text of 28 px or more, no more than two or three fonts, and capitals only for short headings.",
    },
    overlap: {
      label: "No crashes",
      tip: "Text should not overlap other text, sit half on and half off a shape, or hide under one.",
    },
    brand: {
      label: "Brand",
      tip: "Use only the colours and fonts in the brand guide.",
    },
  };

  const DEFAULT_SWATCHES = [
    { color: "#000000", name: "Black" },
    { color: "#ffffff", name: "White" },
    { color: "#1e293b", name: "Navy" },
    { color: "#64748b", name: "Grey" },
    { color: "#cbd5e1", name: "Light grey" },
    { color: "#dc2626", name: "Red" },
    { color: "#f97316", name: "Orange" },
    { color: "#facc15", name: "Yellow" },
    { color: "#16a34a", name: "Green" },
    { color: "#0ea5e9", name: "Sky blue" },
    { color: "#7c3aed", name: "Purple" },
    { color: "#ec4899", name: "Pink" },
  ];

  const GARDEN =
    '<rect width="400" height="300" fill="#bfe6f7"/>' +
    '<ellipse cx="90" cy="62" rx="52" ry="18" fill="#ffffff"/>' +
    '<ellipse cx="200" cy="40" rx="40" ry="14" fill="#ffffff"/>' +
    '<circle cx="320" cy="70" r="38" fill="#f9c80e"/>' +
    '<ellipse cx="110" cy="250" rx="230" ry="110" fill="#7cb342"/>' +
    '<ellipse cx="330" cy="270" rx="200" ry="100" fill="#558b2f"/>' +
    '<rect y="255" width="400" height="45" fill="#6d4c41"/>' +
    [[70, "#e53935"], [150, "#f9c80e"], [230, "#ffffff"], [310, "#ec407a"]].map(function (f) {
      return '<line x1="' + f[0] + '" y1="258" x2="' + f[0] + '" y2="190" stroke="#2e7d32" stroke-width="6"/>' +
        '<ellipse cx="' + (f[0] + 14) + '" cy="225" rx="14" ry="6" fill="#2e7d32"/>' +
        '<circle cx="' + f[0] + '" cy="185" r="17" fill="' + f[1] + '"/>' +
        '<circle cx="' + f[0] + '" cy="185" r="6" fill="#5d4037"/>';
    }).join("");

  // ------------------------------------------------------------ helpers
  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVGNS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function h(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "text") node.textContent = v;
        else if (k === "className") node.className = v;
        else if (k.slice(0, 2) === "on") node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? "" : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  function escapeXml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round1(v) { return Math.round(v * 10) / 10; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function storageGet(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* blocked */ }
  }

  let measureCtx = null;
  const measureCache = new Map();
  function measure(text, font) {
    const k = font + "|" + text;
    if (measureCache.has(k)) return measureCache.get(k);
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
    measureCtx.font = font;
    const w = measureCtx.measureText(text).width;
    if (measureCache.size > 2000) measureCache.clear();
    measureCache.set(k, w);
    return w;
  }

  // ------------------------------------------------------------ colour
  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return [0, 0, 0];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function luminance(hex) {
    const c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    const la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  // Round down, so 4.47 shows as 4.4 and never looks like a pass.
  function fmtRatio(r) { return (Math.floor(r * 10) / 10).toFixed(1) + " : 1"; }

  // ------------------------------------------------------------ elements
  function normalise(raw, id, cfg) {
    const el = Object.assign({}, raw);
    el.id = id;
    const firstFont = cfg.fonts[0] || "sans";
    const defaults = {
      text: { x: 100, y: 100, size: 40, weight: "regular", font: firstFont, color: "#222222", align: "left", text: "Text" },
      rect: { x: 100, y: 100, w: 300, h: 200, color: "#cccccc", radius: 0 },
      circle: { x: 100, y: 100, w: 200, h: 200, color: "#cccccc" },
      picture: { x: 100, y: 100, w: 400, h: 300, shape: "rect", radius: 0 },
      logo: { x: 100, y: 100, w: 140, color: "#333333", text: "Logo" },
    }[el.kind];
    if (!defaults) return null;
    Object.keys(defaults).forEach(function (k) {
      if (el[k] === undefined || el[k] === null || el[k] === "") el[k] = defaults[k];
    });
    if (el.kind === "logo") el.h = el.w;
    if (!FONT_STACKS[el.font]) el.font = firstFont;
    return el;
  }

  function fontCss(el) {
    return (el.weight === "bold" ? "700 " : "400 ") + el.size + "px " + FONT_STACKS[el.font];
  }

  function textLayout(el) {
    const font = fontCss(el);
    const lineH = el.size * LINE;
    const lines = String(el.text).split("\n").map(function (t, i) {
      const w = measure(t, font);
      const x = el.align === "centre" ? el.x - w / 2 : el.align === "right" ? el.x - w : el.x;
      return { text: t, w: w, x: x, y: el.y + i * lineH, h: lineH };
    });
    const w = Math.max(1, Math.max.apply(null, lines.map(function (l) { return l.w; })));
    const x = el.align === "centre" ? el.x - w / 2 : el.align === "right" ? el.x - w : el.x;
    return { x: x, y: el.y, w: w, h: lines.length * lineH, lines: lines };
  }

  function boxOf(el) {
    if (el.kind === "text") return textLayout(el);
    if (el.kind === "logo") return { x: el.x, y: el.y, w: el.w, h: el.w };
    return { x: el.x, y: el.y, w: el.w, h: el.h };
  }

  function isRound(el) {
    return el.kind === "circle" || el.kind === "logo" || (el.kind === "picture" && el.shape === "circle");
  }

  function containsPoint(el, px, py) {
    const b = boxOf(el);
    if (isRound(el)) {
      const rx = b.w / 2, ry = b.h / 2;
      if (rx <= 0 || ry <= 0) return false;
      const dx = (px - (b.x + rx)) / rx, dy = (py - (b.y + ry)) / ry;
      return dx * dx + dy * dy <= 1;
    }
    return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
  }

  function containsBox(el, b) {
    return [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].every(function (p) {
      return containsPoint(el, p[0], p[1]);
    });
  }

  function intersects(a, b, inset) {
    const i = inset || 0;
    return a.x + i < b.x + b.w - i && b.x + i < a.x + a.w - i &&
      a.y + i < b.y + b.h - i && b.y + i < a.y + a.h - i;
  }

  function hasText(el) { return el.kind === "text" && String(el.text).trim() !== ""; }

  function colourName(hex, cfg) {
    const match = cfg.palette.concat(DEFAULT_SWATCHES).find(function (s) {
      return s.color.toLowerCase() === String(hex).toLowerCase();
    });
    return match ? match.name.toLowerCase() : hex;
  }

  function elName(el, cfg, plain) {
    if (el.kind === "text") {
      let t = String(el.text).split("\n")[0].trim() || "(empty text)";
      if (t.length > 24) t = t.slice(0, 22).trim() + "…";
      return "“" + t + "”";
    }
    if (el.kind === "picture") return "the garden picture";
    if (el.kind === "logo") return "the logo";
    const shape = el.kind === "circle" ? (el.w === el.h ? "circle" : "oval") : "rectangle";
    return plain ? "the " + shape : "the " + colourName(el.color, cfg) + " " + shape;
  }

  function listWords(items) {
    if (items.length <= 1) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  // ------------------------------------------------------------ checks
  // Each check returns a list of problems: { text, ids }.
  const CHECKS = {
    hierarchy: function (els, ctx) {
      const out = [];
      const texts = els.filter(hasText);
      if (texts.length < 2) return out;
      const sorted = texts.slice().sort(function (a, b) { return b.size - a.size; });
      const heading = texts.find(function (t) { return t.role === "heading"; });
      const rival = heading && texts.find(function (t) { return t !== heading && t.size >= heading.size; });
      if (rival) {
        out.push({
          text: elName(heading, ctx.cfg) + " is the heading, but " + elName(rival, ctx.cfg) +
            " is just as big or bigger. Make the heading the biggest text.",
          ids: [heading.id, rival.id],
        });
      } else if (sorted[0].size < sorted[1].size * 1.5) {
        out.push({
          text: "The biggest text, " + elName(sorted[0], ctx.cfg) + " (" + round1(sorted[0].size) +
            " px), is not much bigger than " + elName(sorted[1], ctx.cfg) + " (" + round1(sorted[1].size) +
            " px). Make the most important text at least 1.5 times bigger (" +
            Math.ceil(sorted[1].size * 1.5) + " px or more).",
          ids: [sorted[0].id, sorted[1].id],
        });
      }
      const sizes = [];
      texts.forEach(function (t) {
        const s = Math.round(t.size);
        if (sizes.indexOf(s) < 0) sizes.push(s);
      });
      if (sizes.length > 3) {
        sizes.sort(function (a, b) { return b - a; });
        out.push({
          text: "You are using " + sizes.length + " different text sizes (" + sizes.join(", ") +
            " px). Use 2 or 3 sizes: heading, subheading and details.",
          ids: texts.map(function (t) { return t.id; }),
        });
      }
      return out;
    },

    alignment: function (els, ctx) {
      const out = [];
      els.forEach(function (t) {
        if (!(hasText(t) || t.kind === "logo")) return;
        const b = boxOf(t);
        const anchors = [b.x, b.x + b.w / 2, b.x + b.w];
        const cands = [
          { v: ctx.W / 2, src: "the centre of the post" },
          { v: MARGIN, src: "the left margin" },
          { v: ctx.W - MARGIN, src: "the right margin" },
        ];
        els.forEach(function (o) {
          if (o === t || (o.kind === "text" && !hasText(o))) return;
          const ob = boxOf(o);
          [ob.x, ob.x + ob.w / 2, ob.x + ob.w].forEach(function (v) {
            cands.push({ v: v, src: elName(o, ctx.cfg) });
          });
        });
        let best = null;
        anchors.forEach(function (a) {
          cands.forEach(function (c) {
            const d = Math.abs(a - c.v);
            if (!best || d < best.d) best = { d: d, src: c.src };
          });
        });
        if (best.d <= ALIGN_TOL) return;
        if (best.d <= NEAR_MISS) {
          out.push({
            text: elName(t, ctx.cfg) + " is nearly lined up with " + best.src + ", but it is " +
              Math.round(best.d) + " px out. Nudge it with the arrow keys, or drag it until a pink guide appears.",
            ids: [t.id],
          });
        } else {
          out.push({
            text: elName(t, ctx.cfg) + " does not line up with anything. Line up its left edge, centre " +
              "or right edge with something else, the centre of the post or the margin.",
            ids: [t.id],
          });
        }
      });
      return out;
    },

    contrast: function (els, ctx) {
      const out = [];
      els.forEach(function (t, idx) {
        if (!hasText(t)) return;
        const large = t.size >= 72 || (t.weight === "bold" && t.size >= 56);
        const need = large ? 3 : 4.5;
        const below = els.slice(0, idx).reverse().filter(function (o) { return o.kind !== "text"; });
        let worst = Infinity, worstBg = null, worstOnBg = false, busy = null;
        textLayout(t).lines.forEach(function (line) {
          if (!line.text.trim()) return;
          [0.08, 0.5, 0.92].forEach(function (fx) {
            [0.35, 0.7].forEach(function (fy) {
              const px = line.x + line.w * fx, py = line.y + line.h * fy;
              const under = below.find(function (o) { return containsPoint(o, px, py); });
              if (under && under.kind === "picture") { busy = under; return; }
              const bg = under ? under.color : ctx.background;
              const r = contrast(t.color, bg);
              if (r < worst) { worst = r; worstBg = bg; worstOnBg = !under; }
            });
          });
        });
        if (busy) {
          out.push({
            text: elName(t, ctx.cfg) + " is on top of the busy garden picture, so it is hard to read. " +
              "Move it off the picture, or put a solid shape behind it.",
            ids: [t.id, busy.id],
          });
        } else if (worst < need) {
          const swatches = ctx.swatches.filter(function (s) {
            return contrast(s.color, worstBg) >= need;
          }).sort(function (a, b) { return contrast(b.color, worstBg) - contrast(a.color, worstBg); });
          const tip = swatches.length
            ? " Try " + swatches[0].name.toLowerCase() + " text (" + fmtRatio(contrast(swatches[0].color, worstBg)) + ")."
            : " Try a much darker or lighter colour.";
          out.push({
            text: elName(t, ctx.cfg) + " is " + fmtRatio(worst) + " on " +
              (worstOnBg ? "the background (" + colourName(worstBg, ctx.cfg) + ")" : colourName(worstBg, ctx.cfg)) +
              ". " + (large ? "Big text" : "Text this size") + " needs at least " + need + " : 1." + tip,
            ids: [t.id],
          });
        }
      });
      return out;
    },

    safezone: function (els, ctx) {
      const out = [];
      const story = ctx.format === "story";
      els.forEach(function (t) {
        if (!(hasText(t) || t.kind === "logo")) return;
        const b = boxOf(t);
        const name = elName(t, ctx.cfg);
        if (b.x + b.w < 0 || b.x > ctx.W || b.y + b.h < 0 || b.y > ctx.H) {
          out.push({ text: name + " is off the post. Drag it back on.", ids: [t.id] });
          return;
        }
        if (story && b.y < STORY_TOP - 0.5) {
          out.push({
            text: name + " is in the top " + STORY_TOP + " px. On a Story the app's profile picture and name cover this area.",
            ids: [t.id],
          });
        }
        if (story && b.y + b.h > ctx.H - STORY_BOTTOM + 0.5) {
          out.push({
            text: name + " is in the bottom " + STORY_BOTTOM + " px. On a Story the reply box and buttons cover this area.",
            ids: [t.id],
          });
        }
        const edges = [];
        if (b.x < MARGIN - 0.5) edges.push("left");
        if (b.x + b.w > ctx.W - MARGIN + 0.5) edges.push("right");
        if (!story && b.y < MARGIN - 0.5) edges.push("top");
        if (!story && b.y + b.h > ctx.H - MARGIN + 0.5) edges.push("bottom");
        if (edges.length) {
          const off = b.x < 0 || b.y < 0 || b.x + b.w > ctx.W || b.y + b.h > ctx.H;
          out.push({
            text: name + (off ? " goes off the " : " is closer than " + MARGIN + " px to the ") +
              listWords(edges) + " edge" + (edges.length > 1 ? "s" : "") +
              ". Keep it inside the margin so it is not cut off or crowded.",
            ids: [t.id],
          });
        }
      });
      return out;
    },

    readable: function (els, ctx) {
      const out = [];
      const texts = els.filter(hasText);
      texts.forEach(function (t) {
        const name = elName(t, ctx.cfg);
        if (t.size < MIN_TEXT) {
          out.push({
            text: name + " is only " + round1(t.size) + " px. On a phone that is tiny. Use " + MIN_TEXT + " px or more.",
            ids: [t.id],
          });
        }
        if (t.font === "script" && t.size < 60) {
          out.push({
            text: name + " uses a script font at " + round1(t.size) + " px. Script fonts are hard to read " +
              "when small, so use them only for big headings.",
            ids: [t.id],
          });
        }
        const words = String(t.text).split(/\s+/).filter(Boolean);
        const letters = String(t.text).replace(/[^A-Za-z]/g, "");
        if (words.length >= 5 && letters && letters === letters.toUpperCase()) {
          out.push({
            text: name + " is " + words.length + " words in ALL CAPITALS, which is harder to read. " +
              "Use capitals only for short headings.",
            ids: [t.id],
          });
        }
      });
      const fonts = [];
      texts.forEach(function (t) { if (fonts.indexOf(t.font) < 0) fonts.push(t.font); });
      if (fonts.length > 3) {
        out.push({
          text: "You are using " + fonts.length + " fonts. Use no more than two or three. One font for " +
            "headings and one for the details is usually best.",
          ids: texts.map(function (t) { return t.id; }),
        });
      }
      return out;
    },

    overlap: function (els, ctx) {
      const out = [];
      const texts = els.filter(hasText);
      for (let i = 0; i < texts.length; i++) {
        for (let j = i + 1; j < texts.length; j++) {
          if (intersects(boxOf(texts[i]), boxOf(texts[j]), 2)) {
            out.push({
              text: elName(texts[i], ctx.cfg) + " and " + elName(texts[j], ctx.cfg) + " overlap. Move them apart.",
              ids: [texts[i].id, texts[j].id],
            });
          }
        }
      }
      texts.forEach(function (t) {
        const tb = boxOf(t);
        const ti = els.indexOf(t);
        els.forEach(function (o, oi) {
          if (o.kind === "text") return;
          const ob = boxOf(o);
          if (ob.w >= ctx.W * 0.95 && ob.h >= ctx.H * 0.95) return;   // a full background
          if (!intersects(tb, ob, 2)) return;
          if (oi > ti) {
            out.push({
              text: elName(o, ctx.cfg) + " is covering part of " + elName(t, ctx.cfg) +
                ". Move it, or use Send backward so it sits behind the text.",
              ids: [o.id, t.id],
            });
          } else if (!containsBox(o, tb)) {
            out.push({
              text: elName(t, ctx.cfg) + " is half on and half off " + elName(o, ctx.cfg) +
                ". Put it fully on the shape, or move it right off.",
              ids: [t.id, o.id],
            });
          }
        });
      });
      return out;
    },

    brand: function (els, ctx) {
      const out = [];
      if (!ctx.cfg.palette.length) return out;
      const allowed = ctx.cfg.palette.map(function (s) { return s.color.toLowerCase(); });
      if (allowed.indexOf(ctx.background.toLowerCase()) < 0) {
        out.push({
          text: "The background colour " + ctx.background + " is not in the brand guide. Click an empty " +
            "part of the post and pick a brand swatch.",
          ids: [],
        });
      }
      els.forEach(function (el) {
        if (el.kind === "picture") return;
        if (allowed.indexOf(String(el.color).toLowerCase()) < 0) {
          out.push({
            text: elName(el, ctx.cfg, true) + " is " + el.color + ", which is not a brand colour. Pick one of the swatches.",
            ids: [el.id],
          });
        }
        if (el.kind === "text" && ctx.cfg.fonts.indexOf(el.font) < 0) {
          out.push({
            text: elName(el, ctx.cfg) + " uses " + FONT_LABELS[el.font] + ", which is not a brand font.",
            ids: [el.id],
          });
        }
      });
      return out;
    },
  };

  function runChecks(els, format, dims, background, cfg, swatches) {
    const ctx = { W: dims.w, H: dims.h, format: format, background: background, cfg: cfg, swatches: swatches };
    const results = cfg.checks.map(function (key) {
      const problems = CHECKS[key](els, ctx);
      return { key: key, ok: problems.length === 0, problems: problems };
    });
    const bad = new Set();
    results.forEach(function (r) {
      r.problems.forEach(function (p) { p.ids.forEach(function (id) { bad.add(id); }); });
    });
    return { results: results, allOk: results.every(function (r) { return r.ok; }), bad: bad };
  }

  // ------------------------------------------------------------ drawing
  function drawElements(group, defs, els, idPrefix, marks) {
    els.forEach(function (el) {
      const g = svgEl("g", { "data-el": el.id, class: "ll-el ll-el-" + el.kind }, group);
      if (marks && marks.has(el.id)) g.classList.add("ll-el-bad");
      if (el.kind === "text") {
        const lay = textLayout(el);
        svgEl("rect", { x: lay.x, y: lay.y, width: lay.w, height: lay.h, fill: "transparent", class: "ll-hit" }, g);
        const anchor = el.align === "centre" ? "middle" : el.align === "right" ? "end" : "start";
        const t = svgEl("text", {
          "font-family": FONT_STACKS[el.font],
          "font-size": el.size,
          "font-weight": el.weight === "bold" ? 700 : 400,
          fill: el.color,
          "text-anchor": anchor,
          style: "white-space:pre",
        }, g);
        lay.lines.forEach(function (line, i) {
          const span = svgEl("tspan", { x: el.x, y: el.y + el.size * 0.92 + i * el.size * LINE }, t);
          span.textContent = line.text || " ";
        });
      } else if (el.kind === "rect") {
        const r = clamp(el.radius || 0, 0, Math.min(el.w, el.h) / 2);
        svgEl("rect", { x: el.x, y: el.y, width: el.w, height: el.h, rx: r, ry: r, fill: el.color }, g);
      } else if (el.kind === "circle") {
        svgEl("ellipse", { cx: el.x + el.w / 2, cy: el.y + el.h / 2, rx: el.w / 2, ry: el.h / 2, fill: el.color }, g);
      } else if (el.kind === "picture") {
        const clipId = idPrefix + "clip-" + el.id;
        const cp = svgEl("clipPath", { id: clipId }, defs);
        if (el.shape === "circle") {
          svgEl("ellipse", { cx: el.x + el.w / 2, cy: el.y + el.h / 2, rx: el.w / 2, ry: el.h / 2 }, cp);
        } else {
          const r = clamp(el.radius || 0, 0, Math.min(el.w, el.h) / 2);
          svgEl("rect", { x: el.x, y: el.y, width: el.w, height: el.h, rx: r, ry: r }, cp);
        }
        const clipG = svgEl("g", { "clip-path": "url(#" + clipId + ")" }, g);
        const inner = svgEl("svg", {
          x: el.x, y: el.y, width: Math.max(1, el.w), height: Math.max(1, el.h),
          viewBox: "0 0 400 300", preserveAspectRatio: "xMidYMid slice",
        }, clipG);
        inner.innerHTML = GARDEN;
      } else if (el.kind === "logo") {
        const inner = svgEl("svg", {
          x: el.x, y: el.y, width: Math.max(1, el.w), height: Math.max(1, el.w), viewBox: "0 0 100 100",
        }, g);
        inner.innerHTML =
          '<circle cx="50" cy="50" r="50" fill="' + escapeXml(el.color) + '"/>' +
          '<path d="M50 14 C74 24 78 52 50 70 C22 52 26 24 50 14 Z" fill="#ffffff"/>' +
          '<path d="M50 24 L50 68" stroke="' + escapeXml(el.color) + '" stroke-width="3" stroke-linecap="round"/>' +
          '<text x="50" y="86" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" ' +
          'font-size="12" fill="#ffffff">' + escapeXml(String(el.text).slice(0, 14)) + "</text>";
      }
    });
  }

  // ------------------------------------------------------------ one block
  function initBlock(block, blockIndex) {
    const configEl = block.querySelector(".ll-config");
    const mount = block.querySelector(".ll-mount");
    if (!configEl || !mount || block.dataset.llReady) return;
    block.dataset.llReady = "1";

    let cfg;
    try {
      cfg = JSON.parse(configEl.textContent);
    } catch (e) {
      mount.textContent = "This layout lab could not load.";
      return;
    }
    const swatches = cfg.palette.length ? cfg.palette : DEFAULT_SWATCHES;
    const storeKey = "layoutlab:" + cfg.id;
    const prefix = "ll" + blockIndex + "-";

    let nextId = 1;
    function fresh(list) {
      return list.map(function (raw) { return normalise(raw, "e" + (nextId++), cfg); }).filter(Boolean);
    }
    function dimsOf(f) { const s = cfg.sizes[f]; return { w: s[0], h: s[1] }; }
    function startState(view) {
      const layouts = {};
      layouts[cfg.format] = fresh(cfg.elements);
      return {
        v: 1, format: cfg.format, background: cfg.background, layouts: layouts, touched: false, done: false,
        view: view || { margins: true, thirds: false, safe: true, app: false, phone: false, snap: true },
      };
    }
    function loadState() {
      const s = storageGet(storeKey);
      if (!s || s.v !== 1 || !s.layouts || typeof s.layouts !== "object") return null;
      const layouts = {};
      let maxId = 0;
      Object.keys(s.layouts).forEach(function (f) {
        if (cfg.formats.indexOf(f) < 0 || !Array.isArray(s.layouts[f])) return;
        layouts[f] = s.layouts[f].map(function (el) {
          if (!el || typeof el.id !== "string") return null;
          const n = parseInt(el.id.slice(1), 10);
          if (n > maxId) maxId = n;
          return normalise(el, el.id, cfg);
        }).filter(Boolean);
      });
      if (!layouts[cfg.format]) return null;
      nextId = maxId + 1;
      return {
        v: 1,
        format: layouts[s.format] ? s.format : cfg.format,
        background: /^#[0-9a-f]{6}$/i.test(s.background || "") ? s.background : cfg.background,
        layouts: layouts,
        touched: !!s.touched,
        done: !!s.done,
        view: Object.assign({ margins: true, thirds: false, safe: true, app: false, phone: false, snap: true }, s.view || {}),
      };
    }

    let state = loadState() || startState();
    let selectedId = null;
    let guides = [];
    let flashIds = new Set();
    let flashTimer = null;
    let lastChecks = null;
    let allBefore = false;
    let feedbackSig = "";
    const history = [];
    let lastPush = { key: null, t: 0 };

    function current() { return state.layouts[state.format]; }
    function dims() { return dimsOf(state.format); }
    function sel() {
      return current().find(function (e) { return e.id === selectedId; }) || null;
    }

    let saveTimer = null;
    function save() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { storageSet(storeKey, state); }, 250);
    }

    function snapshot() {
      return JSON.stringify({ format: state.format, background: state.background, layouts: state.layouts });
    }
    function pushHistory(key) {
      const now = Date.now();
      if (key && lastPush.key === key && now - lastPush.t < 1200) {
        lastPush.t = now;
        return;
      }
      history.push(snapshot());
      if (history.length > 60) history.shift();
      lastPush = { key: key || null, t: now };
      undoBtn.disabled = false;
    }
    function undo() {
      const s = history.pop();
      undoBtn.disabled = history.length === 0;
      if (!s) return;
      const o = JSON.parse(s);
      state.format = o.format;
      state.background = o.background;
      state.layouts = o.layouts;
      if (!sel()) selectedId = null;
      lastPush = { key: null, t: 0 };
      edited("full");
    }

    // ---------------------------------------------------------- build DOM
    mount.innerHTML = "";

    let formatBar = null;
    if (cfg.formats.length > 1) {
      formatBar = h("div", { className: "ll-formats", role: "group", "aria-label": "Post size" });
      cfg.formats.forEach(function (f) {
        const d = dimsOf(f);
        formatBar.appendChild(h("button", {
          type: "button", className: "ll-format", "data-format": f,
          onclick: function () { switchFormat(f); },
        }, [
          h("span", { className: "ll-format-name", text: FORMAT_LABELS[f] }),
          h("span", { className: "ll-format-size", text: d.w + " × " + d.h }),
          h("span", { className: "ll-format-state", "aria-hidden": "true" }),
        ]));
      });
      mount.appendChild(formatBar);
    }

    const viewBar = h("div", { className: "ll-view", role: "group", "aria-label": "Show on the canvas" });
    const VIEW_TOGGLES = [
      ["margins", "Margins"],
      ["thirds", "Thirds grid"],
      ["safe", "Safe zones"],
      ["app", "App buttons"],
      ["phone", "Phone size"],
      ["snap", "Snap"],
    ];
    const viewButtons = {};
    VIEW_TOGGLES.forEach(function (pair) {
      const b = h("button", {
        type: "button", className: "ll-toggle", text: pair[1],
        onclick: function () {
          state.view[pair[0]] = !state.view[pair[0]];
          save();
          renderView();
          renderCanvas();
        },
      });
      viewButtons[pair[0]] = b;
      viewBar.appendChild(b);
    });
    mount.appendChild(viewBar);

    const work = h("div", { className: "ll-work" });
    mount.appendChild(work);

    const stage = h("div", { className: "ll-stage" });
    const wrap = h("div", { className: "ll-canvas-wrap" });
    const svg = svgEl("svg", {
      class: "ll-svg", tabindex: "0", role: "img",
      "aria-label": "Design canvas. Choose a layer in the Layers list, then use the arrow keys to move it.",
    });
    const defs = svgEl("defs", null, svg);
    const bgRect = svgEl("rect", { x: 0, y: 0, class: "ll-bg" }, svg);
    const elGroup = svgEl("g", { class: "ll-els" }, svg);
    const overlay = svgEl("g", { class: "ll-ui ll-overlay" }, svg);
    const selGroup = svgEl("g", { class: "ll-ui ll-selection" }, svg);
    wrap.appendChild(svg);
    stage.appendChild(wrap);
    stage.appendChild(h("p", {
      className: "ll-hint",
      text: "Drag things to move them. Drag the round handle to resize. Arrow keys nudge the selected item (hold Shift for 10 px).",
    }));

    const undoBtn = h("button", { type: "button", className: "ll-btn", text: "↶ Undo", disabled: true, onclick: undo });
    const resetBtn = h("button", {
      type: "button", className: "ll-btn", text: "Reset",
      onclick: function () {
        if (!window.confirm("Start again? This puts the design back how it started.")) return;
        pushHistory();
        const view = state.view;
        nextId = 1;
        state = startState(view);
        selectedId = null;
        storageSet(storeKey, state);
        refresh("full");
      },
    });
    const pngBtn = h("button", { type: "button", className: "ll-btn", text: "⬇ Download PNG", onclick: downloadPng });
    stage.appendChild(h("div", { className: "ll-actions" }, [undoBtn, resetBtn, pngBtn]));
    work.appendChild(stage);

    const side = h("div", { className: "ll-side" });
    const addRow = h("div", { className: "ll-add" }, [
      h("span", { className: "ll-side-label", text: "Add" }),
      h("button", { type: "button", className: "ll-btn ll-btn-small", text: "+ Text", onclick: function () { addElement("text"); } }),
      h("button", { type: "button", className: "ll-btn ll-btn-small", text: "+ Rectangle", onclick: function () { addElement("rect"); } }),
      h("button", { type: "button", className: "ll-btn ll-btn-small", text: "+ Circle", onclick: function () { addElement("circle"); } }),
    ]);
    side.appendChild(addRow);
    side.appendChild(h("div", { className: "ll-side-label", text: "Layers (top first)" }));
    const layerList = h("ul", { className: "ll-layers" });
    side.appendChild(layerList);
    const panel = h("div", { className: "ll-props" });
    side.appendChild(panel);
    work.appendChild(side);

    const feedback = h("div", { className: "ll-feedback" });
    const summary = h("p", { className: "ll-summary", role: "status", "aria-live": "polite" });
    const checkList = h("ul", { className: "ll-checks" });
    feedback.appendChild(h("div", { className: "ll-feedback-head" }, [
      h("span", { className: "ll-feedback-title", text: "Design feedback" }), summary,
    ]));
    feedback.appendChild(checkList);
    mount.appendChild(feedback);

    if (cfg.example && cfg.example.length) {
      const exDims = dimsOf(cfg.format);
      const exSvg = svgEl("svg", {
        class: "ll-example-svg", viewBox: "0 0 " + exDims.w + " " + exDims.h, role: "img",
        "aria-label": "An example answer",
      });
      const exDefs = svgEl("defs", null, exSvg);
      svgEl("rect", { width: exDims.w, height: exDims.h, fill: cfg.background }, exSvg);
      const exEls = cfg.example.map(function (raw, i) { return normalise(raw, "x" + i, cfg); }).filter(Boolean);
      drawElements(svgEl("g", null, exSvg), exDefs, exEls, prefix + "ex-", null);
      const details = h("details", { className: "ll-example" }, [
        h("summary", { text: "See an example answer" }),
        h("p", { text: "This is one good answer. Yours can look different. What matters is that every check is green." }),
      ]);
      details.appendChild(exSvg);
      mount.appendChild(details);
    }

    // ---------------------------------------------------------- rendering
    function unit() {
      const w = svg.getBoundingClientRect().width;
      return w > 0 ? dims().w / w : 2;
    }

    function renderView() {
      VIEW_TOGGLES.forEach(function (pair) {
        const b = viewButtons[pair[0]];
        b.setAttribute("aria-pressed", state.view[pair[0]] ? "true" : "false");
      });
      viewButtons.app.hidden = state.format !== "story";
      block.classList.toggle("ll-phone", !!state.view.phone);
    }

    function renderFormats() {
      if (!formatBar) return;
      formatBar.querySelectorAll(".ll-format").forEach(function (b) {
        const f = b.getAttribute("data-format");
        b.setAttribute("aria-pressed", f === state.format ? "true" : "false");
        const res = lastChecks && lastChecks[f];
        const mark = b.querySelector(".ll-format-state");
        mark.textContent = res ? (res.allOk ? "✓" : "") : "new";
        b.classList.toggle("ll-format-ok", !!(res && res.allOk));
      });
    }

    function renderCanvas() {
      const d = dims();
      const W = d.w, H = d.h;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.style.aspectRatio = W + " / " + H;
      wrap.style.maxWidth = state.view.phone ? "360px" : "min(100%, calc(70vh * " + (W / H).toFixed(4) + "))";
      bgRect.setAttribute("width", W);
      bgRect.setAttribute("height", H);
      bgRect.setAttribute("fill", state.background);
      while (defs.firstChild) defs.removeChild(defs.firstChild);
      while (elGroup.firstChild) elGroup.removeChild(elGroup.firstChild);
      drawElements(elGroup, defs, current(), prefix, null);
      renderOverlay(W, H);
      renderSelection();
    }

    function renderOverlay(W, H) {
      while (overlay.firstChild) overlay.removeChild(overlay.firstChild);
      const story = state.format === "story";
      const v = state.view;
      if (v.safe) {
        if (story) {
          svgEl("rect", { x: 0, y: 0, width: W, height: STORY_TOP, class: "ll-zone" }, overlay);
          svgEl("rect", { x: 0, y: H - STORY_BOTTOM, width: W, height: STORY_BOTTOM, class: "ll-zone" }, overlay);
          const t1 = svgEl("text", { x: W / 2, y: STORY_TOP - 16, class: "ll-zone-label", "text-anchor": "middle" }, overlay);
          t1.textContent = "Top " + STORY_TOP + " px: the app covers this";
          const t2 = svgEl("text", { x: W / 2, y: H - STORY_BOTTOM + 44, class: "ll-zone-label", "text-anchor": "middle" }, overlay);
          t2.textContent = "Bottom " + STORY_BOTTOM + " px: the app covers this";
        }
        svgEl("path", {
          d: "M0 0H" + W + "V" + H + "H0Z M" + MARGIN + " " + MARGIN + "V" + (H - MARGIN) + "H" + (W - MARGIN) + "V" + MARGIN + "Z",
          "fill-rule": "evenodd", class: "ll-zone ll-zone-margin",
        }, overlay);
      }
      if (v.margins) {
        svgEl("rect", {
          x: MARGIN, y: MARGIN, width: W - 2 * MARGIN, height: H - 2 * MARGIN,
          class: "ll-guide-margin", "vector-effect": "non-scaling-stroke",
        }, overlay);
      }
      if (v.thirds) {
        [W / 3, 2 * W / 3].forEach(function (x) {
          svgEl("line", { x1: x, y1: 0, x2: x, y2: H, class: "ll-guide-thirds", "vector-effect": "non-scaling-stroke" }, overlay);
        });
        [H / 3, 2 * H / 3].forEach(function (y) {
          svgEl("line", { x1: 0, y1: y, x2: W, y2: y, class: "ll-guide-thirds", "vector-effect": "non-scaling-stroke" }, overlay);
        });
      }
      if (v.app && story) {
        const app = svgEl("g", { class: "ll-app" }, overlay);
        svgEl("rect", { x: 0, y: 0, width: W, height: 210, fill: "rgba(0,0,0,0.35)" }, app);
        svgEl("rect", { x: 30, y: 28, width: W - 60, height: 8, rx: 4, fill: "rgba(255,255,255,0.75)" }, app);
        svgEl("circle", { cx: 95, cy: 112, r: 42, fill: "#ffffff" }, app);
        const name = svgEl("text", { x: 155, y: 124, "font-size": 34, "font-weight": 700, fill: "#ffffff", "font-family": "Arial, sans-serif" }, app);
        name.textContent = "your.account  · 2h";
        const close = svgEl("text", { x: W - 70, y: 128, "font-size": 56, fill: "#ffffff", "font-family": "Arial, sans-serif", "text-anchor": "middle" }, app);
        close.textContent = "×";
        svgEl("rect", { x: 0, y: H - 300, width: W, height: 300, fill: "rgba(0,0,0,0.35)" }, app);
        svgEl("rect", { x: 40, y: H - 220, width: W - 300, height: 110, rx: 55, fill: "none", stroke: "#ffffff", "stroke-width": 4 }, app);
        const msg = svgEl("text", { x: 95, y: H - 152, "font-size": 36, fill: "#ffffff", "font-family": "Arial, sans-serif" }, app);
        msg.textContent = "Send message";
        const icons = svgEl("text", { x: W - 140, y: H - 145, "font-size": 60, fill: "#ffffff", "font-family": "Arial, sans-serif", "text-anchor": "middle" }, app);
        icons.textContent = "♡  ➤";
      }
      guides.forEach(function (g) {
        if (g.x !== undefined) {
          svgEl("line", { x1: g.x, y1: 0, x2: g.x, y2: H, class: "ll-snap", "vector-effect": "non-scaling-stroke" }, overlay);
        } else {
          svgEl("line", { x1: 0, y1: g.y, x2: W, y2: g.y, class: "ll-snap", "vector-effect": "non-scaling-stroke" }, overlay);
        }
      });
      const u = unit();
      current().forEach(function (el) {
        if (!flashIds.has(el.id)) return;
        const b = boxOf(el);
        svgEl("rect", {
          x: b.x - 6 * u, y: b.y - 6 * u, width: b.w + 12 * u, height: b.h + 12 * u, rx: 6 * u,
          class: "ll-flash", "vector-effect": "non-scaling-stroke",
        }, overlay);
      });
    }

    function renderSelection() {
      while (selGroup.firstChild) selGroup.removeChild(selGroup.firstChild);
      const el = sel();
      if (!el) return;
      const u = unit();
      const b = boxOf(el);
      const pad = 6 * u;
      svgEl("rect", {
        x: b.x - pad, y: b.y - pad, width: b.w + 2 * pad, height: b.h + 2 * pad,
        class: "ll-sel-box", "vector-effect": "non-scaling-stroke",
      }, selGroup);
      svgEl("circle", {
        cx: b.x + b.w + pad, cy: b.y + b.h + pad, r: 11 * u,
        class: "ll-handle", "data-handle": "1", "vector-effect": "non-scaling-stroke",
      }, selGroup);
    }

    // Re-rendering a list or the panel replaces its buttons. Put focus back on
    // the matching new control, so keyboard users do not lose their place.
    function keepFocus(render) {
      const a = document.activeElement;
      const key = a && block.contains(a) ? a.getAttribute("data-fk") : null;
      render();
      if (!key) return;
      const n = [...block.querySelectorAll("[data-fk]")].find(function (x) { return x.getAttribute("data-fk") === key; });
      if (n && n !== document.activeElement) n.focus({ preventScroll: true });
    }

    const KIND_ICONS = { text: "T", rect: "▭", circle: "◯", picture: "▣", logo: "✿" };
    function renderLayers() { keepFocus(drawLayers); }
    function drawLayers() {
      layerList.innerHTML = "";
      const bad = lastChecks && lastChecks[state.format] ? lastChecks[state.format].bad : new Set();
      current().slice().reverse().forEach(function (el) {
        const btn = h("button", {
          type: "button", className: "ll-layer", "aria-pressed": el.id === selectedId ? "true" : "false", "data-fk": "layer-" + el.id,
          onclick: function () { select(el.id); },
        }, [
          h("span", { className: "ll-layer-icon", text: KIND_ICONS[el.kind], "aria-hidden": "true" }),
          h("span", { className: "ll-layer-name", text: el.kind === "text" ? elName(el, cfg) : elName(el, cfg).replace(/^the /, "") }),
          bad.has(el.id) ? h("span", { className: "ll-layer-warn", text: "⚠", title: "This has a problem" }) : null,
        ]);
        btn.dataset.el = el.id;
        layerList.appendChild(h("li", null, [btn]));
      });
    }

    // ---------------------------------------------------------- properties
    let refs = {};
    function field(labelText, control) {
      return h("label", { className: "ll-field" }, [h("span", { text: labelText }), control]);
    }
    function numberInput(name, get, set, min, max) {
      const input = h("input", { type: "number", min: min, max: max, step: "1", inputmode: "numeric", "data-fk": "num-" + name });
      input.value = Math.round(get());
      input.addEventListener("input", function () {
        const v = parseFloat(input.value);
        if (isNaN(v)) return;
        const el = sel();
        if (!el) return;
        pushHistory(name + el.id);
        set(el, clamp(v, min, max));
        edited("sync");
      });
      refs[name] = { input: input, get: get };
      return input;
    }
    function swatchRow(getColour, setColour, historyKey) {
      const row = h("div", { className: "ll-swatches" });
      swatches.forEach(function (s) {
        const b = h("button", {
          type: "button", className: "ll-swatch", title: s.name + " " + s.color, "data-fk": "swatch-" + s.color,
          "aria-label": s.name + " " + s.color, style: "background:" + s.color,
          onclick: function () {
            pushHistory();
            setColour(s.color);
            edited("full");
          },
        });
        if (getColour().toLowerCase() === s.color.toLowerCase()) b.setAttribute("aria-pressed", "true");
        row.appendChild(b);
      });
      const custom = h("input", { type: "color", className: "ll-custom", "data-fk": "custom", "aria-label": "Any colour", title: "Any colour" });
      custom.value = getColour();
      custom.addEventListener("input", function () {
        pushHistory(historyKey);
        setColour(custom.value);
        edited("sync");
      });
      custom.addEventListener("change", function () { renderPanel(); });
      row.appendChild(custom);
      row.appendChild(h("code", { className: "ll-hex", text: getColour() }));
      return row;
    }

    function renderPanel() { keepFocus(drawPanel); }
    function drawPanel() {
      refs = {};
      panel.innerHTML = "";
      const el = sel();
      if (!el) {
        panel.appendChild(h("p", { className: "ll-props-empty", text: "Click something on the canvas, or pick a layer, to change it." }));
        panel.appendChild(h("div", { className: "ll-side-label", text: "Background colour" }));
        panel.appendChild(swatchRow(
          function () { return state.background; },
          function (c) { state.background = c; },
          "background"
        ));
        return;
      }
      panel.appendChild(h("div", { className: "ll-props-title", text: el.kind === "text" ? "Text" : elName(el, cfg).replace(/^the /, "") }));

      if (el.kind === "text") {
        const ta = h("textarea", { rows: "3", className: "ll-textarea", "aria-label": "Words", "data-fk": "words" });
        ta.value = el.text;
        ta.addEventListener("input", function () {
          pushHistory("text" + el.id);
          el.text = ta.value;
          edited("sync");
        });
        panel.appendChild(field("Words", ta));
        const bold = h("input", { type: "checkbox", "data-fk": "bold" });
        bold.checked = el.weight === "bold";
        bold.addEventListener("change", function () {
          pushHistory();
          el.weight = bold.checked ? "bold" : "regular";
          edited("sync");
        });
        panel.appendChild(h("div", { className: "ll-row" }, [
          field("Size (px)", numberInput("size", function () { return sel().size; }, function (e, v) { e.size = v; }, 8, 400)),
          h("label", { className: "ll-check-field" }, [bold, " Bold"]),
        ]));
        const fontSel = h("select", { "data-fk": "font" });
        const fontList = cfg.fonts.slice();
        if (fontList.indexOf(el.font) < 0) fontList.push(el.font);
        fontList.forEach(function (f) {
          const label = FONT_LABELS[f] + (cfg.fonts.indexOf(f) < 0 ? " (not in the list)" : "");
          const opt = h("option", { value: f, text: label });
          if (f === el.font) opt.selected = true;
          fontSel.appendChild(opt);
        });
        fontSel.addEventListener("change", function () {
          pushHistory();
          el.font = fontSel.value;
          edited("full");
        });
        panel.appendChild(field("Font", fontSel));
        const alignRow = h("div", { className: "ll-seg", role: "group", "aria-label": "Align text" });
        [["left", "Left"], ["centre", "Centre"], ["right", "Right"]].forEach(function (a) {
          alignRow.appendChild(h("button", {
            type: "button", className: "ll-seg-btn", text: a[1], "aria-pressed": el.align === a[0] ? "true" : "false", "data-fk": "align-" + a[0],
            onclick: function () {
              if (el.align === a[0]) return;
              pushHistory();
              const b = boxOf(el);
              el.align = a[0];
              el.x = round1(a[0] === "left" ? b.x : a[0] === "centre" ? b.x + b.w / 2 : b.x + b.w);
              edited("full");
            },
          }));
        });
        panel.appendChild(field("Align text", alignRow));
      }

      if (el.kind === "rect" || el.kind === "circle" || el.kind === "picture") {
        panel.appendChild(h("div", { className: "ll-row" }, [
          field("Width", numberInput("w", function () { return sel().w; }, function (e, v) { e.w = v; }, 10, 4000)),
          field("Height", numberInput("h", function () { return sel().h; }, function (e, v) { e.h = v; }, 10, 4000)),
        ]));
      }
      if (el.kind === "rect" || (el.kind === "picture" && el.shape !== "circle")) {
        panel.appendChild(field("Corner radius", numberInput("radius", function () { return sel().radius || 0; }, function (e, v) { e.radius = v; }, 0, 2000)));
      }
      if (el.kind === "picture") {
        const shapeSel = h("select", { "data-fk": "shape" });
        [["rect", "Rectangle"], ["circle", "Circle"]].forEach(function (s) {
          const opt = h("option", { value: s[0], text: s[1] });
          if (el.shape === s[0]) opt.selected = true;
          shapeSel.appendChild(opt);
        });
        shapeSel.addEventListener("change", function () {
          pushHistory();
          el.shape = shapeSel.value;
          edited("full");
        });
        panel.appendChild(field("Mask shape", shapeSel));
      }
      if (el.kind === "logo") {
        panel.appendChild(field("Size (keeps its shape)", numberInput("w", function () { return sel().w; }, function (e, v) { e.w = v; e.h = v; }, 30, 1000)));
      }

      panel.appendChild(h("div", { className: "ll-row" }, [
        field("X", numberInput("x", function () { return sel().x; }, function (e, v) { e.x = v; }, -2000, 4000)),
        field("Y", numberInput("y", function () { return sel().y; }, function (e, v) { e.y = v; }, -2000, 4000)),
      ]));
      if (el.kind === "text") {
        panel.appendChild(h("p", { className: "ll-props-note", text: "X is the text's " + (el.align === "centre" ? "centre" : el.align + " edge") + ". Y is its top." }));
      }

      if (el.kind !== "picture") {
        panel.appendChild(h("div", { className: "ll-side-label", text: "Colour" }));
        panel.appendChild(swatchRow(
          function () { return el.color; },
          function (c) { el.color = c; },
          "colour" + el.id
        ));
      }

      panel.appendChild(h("div", { className: "ll-props-actions" }, [
        h("button", { type: "button", className: "ll-btn ll-btn-small", text: "Centre on post", "data-fk": "act-centre", onclick: centreSelected }),
        h("button", { type: "button", className: "ll-btn ll-btn-small", text: "Bring forward", "data-fk": "act-forward", onclick: function () { moveLayer(1); } }),
        h("button", { type: "button", className: "ll-btn ll-btn-small", text: "Send backward", "data-fk": "act-backward", onclick: function () { moveLayer(-1); } }),
        h("button", { type: "button", className: "ll-btn ll-btn-small", text: "Duplicate", "data-fk": "act-duplicate", onclick: duplicateSelected }),
        h("button", { type: "button", className: "ll-btn ll-btn-small ll-btn-danger", text: "Delete", onclick: deleteSelected }),
      ]));
    }

    function syncPanel() {
      Object.keys(refs).forEach(function (k) {
        const r = refs[k];
        if (document.activeElement === r.input || !sel()) return;
        r.input.value = Math.round(r.get());
      });
      const hex = panel.querySelector(".ll-hex");
      const el = sel();
      if (hex) hex.textContent = el ? (el.color || "") : state.background;
    }

    // ---------------------------------------------------------- feedback
    function evaluate() {
      const per = {};
      cfg.formats.forEach(function (f) {
        if (state.layouts[f]) per[f] = runChecks(state.layouts[f], f, dimsOf(f), state.background, cfg, swatches);
      });
      lastChecks = per;
      renderFeedback(per);
      const all = cfg.formats.every(function (f) { return per[f] && per[f].allOk; });
      const finished = all && state.touched;
      if (finished && !allBefore) {
        state.done = true;
        save();
        block.dispatchEvent(new CustomEvent("activitygroup:complete", { bubbles: true, detail: { how: "check" } }));
      }
      allBefore = finished;
    }

    function renderFeedback(per) {
      const res = per[state.format];
      const passed = res.results.filter(function (r) { return r.ok; }).length;
      const total = res.results.length;
      const missing = cfg.formats.filter(function (f) { return !per[f]; });
      const failing = cfg.formats.filter(function (f) { return per[f] && !per[f].allOk && f !== state.format; });
      let text;
      let all = false;
      if (res.allOk) {
        if (missing.length || failing.length) {
          const next = missing.concat(failing).map(function (f) { return FORMAT_LABELS[f]; });
          text = "This size passes every check. Now make the " + listWords(next) + " version" +
            (next.length > 1 ? "s" : "") + " (use the buttons above).";
        } else if (state.touched) {
          all = true;
          text = "All done! ✓ Every check passes" + (cfg.formats.length > 1 ? " in every size." : ".");
        } else {
          text = "Every check passes.";
        }
      } else {
        text = passed + " of " + total + " checks pass" + (cfg.formats.length > 1 ? " on the " + FORMAT_LABELS[state.format] + " post." : ".");
      }
      const sig = text + "|" + JSON.stringify(res.results.map(function (r) {
        return [r.key, r.problems.map(function (p) { return p.text; })];
      }));
      if (sig === feedbackSig) return;
      feedbackSig = sig;
      summary.textContent = text;
      feedback.classList.toggle("ll-all", all);
      checkList.innerHTML = "";
      res.results.forEach(function (r) {
        const info = CHECK_INFO[r.key];
        const li = h("li", { className: "ll-check " + (r.ok ? "ll-ok" : "ll-bad") }, [
          h("span", { className: "ll-check-icon", "aria-hidden": "true", text: r.ok ? "✓" : "!" }),
          h("div", { className: "ll-check-body" }, [
            h("div", { className: "ll-check-name" }, [
              h("strong", { text: info.label }),
              h("span", { className: "ll-check-state", text: r.ok ? " passes" : " needs work" }),
            ]),
            h("div", { className: "ll-check-tip", text: info.tip }),
          ]),
        ]);
        if (!r.ok) {
          const ul = h("ul", { className: "ll-problems" });
          r.problems.slice(0, 3).forEach(function (p) {
            const item = h("li", null, [h("span", { text: p.text.charAt(0).toUpperCase() + p.text.slice(1) })]);
            if (p.ids.length) {
              item.appendChild(h("button", {
                type: "button", className: "ll-show", text: "Show me",
                onclick: function () { showProblem(p.ids); },
              }));
            }
            ul.appendChild(item);
          });
          if (r.problems.length > 3) {
            ul.appendChild(h("li", { className: "ll-more", text: "…and " + (r.problems.length - 3) + " more. Fix these first." }));
          }
          li.querySelector(".ll-check-body").appendChild(ul);
        }
        checkList.appendChild(li);
      });
    }

    function showProblem(ids) {
      const live = ids.filter(function (id) { return current().some(function (e) { return e.id === id; }); });
      if (!live.length) return;
      flashIds = new Set(live);
      clearTimeout(flashTimer);
      select(live[0]);
      wrap.scrollIntoView({ block: "nearest", behavior: "smooth" });
      flashTimer = setTimeout(function () {
        flashIds = new Set();
        renderCanvas();
      }, 2000);
    }

    // ---------------------------------------------------------- actions
    function refresh(panelMode) {
      evaluate();
      renderView();
      renderCanvas();
      renderLayers();
      renderFormats();
      if (panelMode === "full") renderPanel();
      else syncPanel();
    }

    function edited(panelMode) {
      state.touched = true;
      save();
      refresh(panelMode);
    }

    function select(id) {
      selectedId = id;
      renderCanvas();
      renderLayers();
      renderPanel();
    }

    function addElement(kind) {
      const d = dims();
      pushHistory();
      const raw = kind === "text"
        ? { kind: "text", text: "New text", x: d.w / 2, y: d.h / 2 - 30, size: 48, align: "centre", color: swatches[0].color }
        : { kind: kind, x: d.w / 2 - 150, y: d.h / 2 - 100, w: 300, h: kind === "circle" ? 300 : 200, color: (swatches[1] || swatches[0]).color };
      const el = normalise(raw, "e" + (nextId++), cfg);
      current().push(el);
      selectedId = el.id;
      edited("full");
    }

    function deleteSelected() {
      const el = sel();
      if (!el) return;
      pushHistory();
      state.layouts[state.format] = current().filter(function (e) { return e !== el; });
      selectedId = null;
      edited("full");
    }

    function duplicateSelected() {
      const el = sel();
      if (!el) return;
      pushHistory();
      const copy = clone(el);
      copy.id = "e" + (nextId++);
      copy.x += 30;
      copy.y += 30;
      delete copy.role;
      const list = current();
      list.splice(list.indexOf(el) + 1, 0, copy);
      selectedId = copy.id;
      edited("full");
    }

    function moveLayer(step) {
      const el = sel();
      if (!el) return;
      const list = current();
      const i = list.indexOf(el);
      const j = clamp(i + step, 0, list.length - 1);
      if (i === j) return;
      pushHistory();
      list.splice(i, 1);
      list.splice(j, 0, el);
      edited("sync");
    }

    function centreSelected() {
      const el = sel();
      if (!el) return;
      pushHistory();
      const b = boxOf(el);
      el.x = round1(el.x + (dims().w / 2 - (b.x + b.w / 2)));
      edited("sync");
    }

    function adapt(list, from, to) {
      return list.map(function (el) {
        const c = clone(el);
        const b = boxOf(el);
        const k = to.h / from.h;
        if (el.kind !== "text" && el.kind !== "logo" && b.h >= from.h * 0.9) {
          c.y = round1(el.y * k);
          c.h = round1(el.h * k);
        } else {
          c.y = round1((b.y + b.h / 2) * k - b.h / 2);
        }
        return c;
      });
    }

    function switchFormat(f) {
      if (f === state.format) return;
      if (!state.layouts[f]) state.layouts[f] = adapt(current(), dims(), dimsOf(f));
      state.format = f;
      selectedId = null;
      guides = [];
      save();
      refresh("full");
    }

    function downloadPng() {
      const d = dims();
      const copy = svg.cloneNode(true);
      copy.querySelectorAll(".ll-ui").forEach(function (n) { n.parentNode.removeChild(n); });
      copy.querySelectorAll(".ll-hit").forEach(function (n) { n.parentNode.removeChild(n); });
      copy.setAttribute("xmlns", SVGNS);
      copy.setAttribute("width", d.w);
      copy.setAttribute("height", d.h);
      ["class", "tabindex", "role", "aria-label", "style"].forEach(function (a) { copy.removeAttribute(a); });
      const data = new XMLSerializer().serializeToString(copy);
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement("canvas");
        canvas.width = d.w;
        canvas.height = d.h;
        canvas.getContext("2d").drawImage(img, 0, 0);
        canvas.toBlob(function (blob) {
          if (!blob) return;
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "my-post-" + state.format + "-" + d.w + "x" + d.h + ".png";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        }, "image/png");
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data);
    }

    // ---------------------------------------------------------- pointer
    let drag = null;
    function toSvg(e) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const m = svg.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    }

    function snapMove(el) {
      const d = dims();
      const tol = SNAP_SCREEN_PX * unit();
      const b = boxOf(el);
      const xs = [d.w / 2, MARGIN, d.w - MARGIN];
      const ys = [d.h / 2, MARGIN, d.h - MARGIN];
      if (state.format === "story") ys.push(STORY_TOP, d.h - STORY_BOTTOM);
      current().forEach(function (o) {
        if (o === el) return;
        const ob = boxOf(o);
        xs.push(ob.x, ob.x + ob.w / 2, ob.x + ob.w);
        ys.push(ob.y, ob.y + ob.h / 2, ob.y + ob.h);
      });
      function best(anchors, lines) {
        let found = null;
        anchors.forEach(function (a) {
          lines.forEach(function (c) {
            const dd = c - a;
            if (Math.abs(dd) <= tol && (!found || Math.abs(dd) < Math.abs(found.d))) found = { d: dd, line: c };
          });
        });
        return found;
      }
      const bx = best([b.x, b.x + b.w / 2, b.x + b.w], xs);
      const by = best([b.y, b.y + b.h / 2, b.y + b.h], ys);
      guides = [];
      if (bx) { el.x += bx.d; guides.push({ x: bx.line }); }
      if (by) { el.y += by.d; guides.push({ y: by.line }); }
    }

    svg.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      const p = toSvg(e);
      if (e.target.closest("[data-handle]")) {
        const el = sel();
        if (!el) return;
        drag = { mode: "resize", start: p, orig: clone(el), box: boxOf(el), moved: false };
      } else {
        const g = e.target.closest("[data-el]");
        if (!g) {
          if (selectedId) select(null);
          return;
        }
        if (g.getAttribute("data-el") !== selectedId) select(g.getAttribute("data-el"));
        const el = sel();
        drag = { mode: "move", start: p, orig: { x: el.x, y: el.y }, moved: false };
      }
      try { svg.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
      svg.focus({ preventScroll: true });
      e.preventDefault();
    });

    svg.addEventListener("pointermove", function (e) {
      if (!drag) return;
      const el = sel();
      if (!el) { drag = null; return; }
      const p = toSvg(e);
      const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3 * unit()) return;
      if (!drag.moved) { pushHistory(); drag.moved = true; }
      const d = dims();
      if (drag.mode === "move") {
        el.x = Math.round(drag.orig.x + dx);
        el.y = Math.round(drag.orig.y + dy);
        if (state.view.snap && !e.altKey) snapMove(el);
        else guides = [];
        el.x = round1(el.x);
        el.y = round1(el.y);
      } else {
        const o = drag.orig;
        if (el.kind === "text") {
          el.size = clamp(Math.round(o.size * (drag.box.h + dy) / drag.box.h), 12, 300);
        } else if (el.kind === "logo") {
          el.w = el.h = clamp(Math.round(o.w + (dx + dy) / 2), 30, d.w);
        } else {
          let w = clamp(Math.round(o.w + dx), 10, 3 * d.w);
          let hh = clamp(Math.round(o.h + dy), 10, 3 * d.h);
          if (e.shiftKey) {
            const k = Math.max(w / o.w, hh / o.h);
            w = Math.round(o.w * k);
            hh = Math.round(o.h * k);
          }
          el.w = w;
          el.h = hh;
        }
      }
      state.touched = true;
      refresh("sync");
    });

    function endDrag() {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      guides = [];
      if (moved) edited("sync");
    }
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);
    svg.addEventListener("dblclick", function (e) {
      const g = e.target.closest("[data-el]");
      if (!g) return;
      const ta = panel.querySelector("textarea");
      if (ta) { ta.focus(); ta.select(); }
    });

    block.addEventListener("keydown", function (e) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        undo();
        return;
      }
      const el = sel();
      if (!el) return;
      const step = e.shiftKey ? 10 : 1;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        pushHistory("nudge" + el.id);
        el.x = round1(el.x + moves[e.key][0]);
        el.y = round1(el.y + moves[e.key][1]);
        edited("sync");
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && !e.target.closest(".ll-feedback")) {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (e.key === "Escape") select(null);
    });

    if (window.ResizeObserver) {
      new ResizeObserver(function () { renderCanvas(); }).observe(wrap);
    }

    refresh("full");
  }

  function initAll() {
    document.querySelectorAll(".layoutlab-block").forEach(initBlock);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
  else initAll();
})();
