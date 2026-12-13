/* contrastchecker - WCAG 2 contrast ratio between two colours. */
(function () {
  "use strict";

  // ---- colour maths (WCAG 2.x relative luminance)
  function parseHex(value) {
    const m = String(value).trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return null;
    let d = m[1].toLowerCase();
    if (d.length === 3) d = d.split("").map(c => c + c).join("");
    return [0, 2, 4].map(i => parseInt(d.slice(i, i + 2), 16));
  }

  function toHex(rgb) {
    return "#" + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  }

  function luminance(rgb) {
    const [r, g, b] = rgb.map(v => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function ratio(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  // Ratios are rounded down, so 4.49 never shows as a passing 4.5.
  function shown(r) {
    return (Math.floor(r * 100) / 100).toFixed(2);
  }

  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToRgb([h, s, l]) {
    if (s === 0) return [l * 255, l * 255, l * 255];
    const hue = t => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    return [hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255];
  }

  // The closest text colour (same hue, lighter or darker) that reaches the
  // target ratio on this background, or null.
  function suggest(text, background, target) {
    const [h, s, l] = rgbToHsl(text);
    let best = null;
    for (const direction of [-1, 1]) {
      for (let step = 1; step <= 100; step++) {
        const nl = l + direction * step / 100;
        if (nl < 0 || nl > 1) break;
        const rgb = hslToRgb([h, s, nl]).map(Math.round);
        if (ratio(rgb, background) >= target + 0.01) {
          if (!best || step < best.step) best = { step: step, rgb: rgb };
          break;
        }
      }
    }
    return best ? toHex(best.rgb) : null;
  }

  // ---- UI
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "text") node.textContent = v;
      else if (k === "class") node.className = v;
      else node.setAttribute(k, v);
    }
    for (const c of children || []) if (c) node.append(c);
    return node;
  }

  let count = 0;

  function colourField(labelText, start) {
    const id = "cc-" + (++count);
    const picker = el("input", { type: "color", class: "cc-picker", value: start, "aria-label": labelText + " picker" });
    const hex = el("input", {
      type: "text", class: "cc-hex", id: id, value: start, maxlength: "7",
      spellcheck: "false", autocomplete: "off", "aria-describedby": id + "-err",
    });
    const err = el("span", { class: "cc-err", id: id + "-err" });
    const field = el("div", { class: "cc-field" }, [
      el("label", { for: id, text: labelText }),
      el("div", { class: "cc-inputs" }, [picker, hex]),
      err,
    ]);
    return { field, picker, hex, err };
  }

  function initBlock(block) {
    if (block.dataset.ccReady) return;
    block.dataset.ccReady = "true";
    let config;
    try {
      config = JSON.parse(block.dataset.config);
    } catch (e) {
      return;
    }
    const mount = block.querySelector(".cc-mount");
    const fg = colourField("Text colour", config.text);
    const bg = colourField("Background colour", config.background);
    const swap = el("button", { type: "button", class: "cc-btn cc-swap", text: "⇄ Swap", title: "Swap the two colours" });

    const sampleNormal = el("p", { class: "cc-sample-normal", text: config.sample });
    const sampleLarge = el("p", { class: "cc-sample-large", text: config.sample });
    const sampleUi = el("span", { class: "cc-sample-ui", text: "Button" });
    const preview = el("div", { class: "cc-preview", "aria-hidden": "true" }, [
      sampleLarge, sampleNormal, el("div", { class: "cc-ui-row" }, [sampleUi, el("span", { class: "cc-sample-small", text: "Small print looks like this." })]),
    ]);

    const ratioValue = el("span", { class: "cc-ratio-value" });
    const verdict = el("p", { class: "cc-verdict" });
    const results = el("table", { class: "cc-results" });
    const fix = el("div", { class: "cc-fix" });
    const live = el("div", { class: "cc-live", "aria-live": "polite" });

    const rows = [
      ["Normal text", "AA", 4.5, "Body text, captions and buttons"],
      ["Large text", "AA", 3, "Headings: 24 px, or 19 px bold, and bigger"],
      ["Normal text", "AAA", 7, "The best level, for the easiest reading"],
      ["Large text", "AAA", 4.5, "The best level for headings"],
      ["Icons and borders", "AA", 3, "Shapes people need to see, like input boxes"],
    ];
    const head = el("tr", null, [el("th", { text: "Use" }), el("th", { text: "Level" }), el("th", { text: "Needs" }), el("th", { text: "Result" })]);
    results.append(el("thead", null, [head]));
    const body = el("tbody");
    const resultCells = rows.map(([use, level, need, help]) => {
      const cell = el("td", { class: "cc-result" });
      body.append(el("tr", null, [
        el("td", null, [el("strong", { text: use }), el("br"), el("small", { text: help })]),
        el("td", { text: level }),
        el("td", { text: need + " : 1" }),
        cell,
      ]));
      return cell;
    });
    results.append(body);

    let presetRow = null;
    if (config.presets && config.presets.length) {
      presetRow = el("div", { class: "cc-presets" }, [el("span", { class: "cc-label", text: "Try these:" })]);
      for (const p of config.presets) {
        const b = el("button", { type: "button", class: "cc-chip" }, [
          el("span", { class: "cc-swatch", style: "background:" + p.background + ";color:" + p.text, text: "Aa" }),
          document.createTextNode(" " + p.label),
        ]);
        b.addEventListener("click", () => set(p.text, p.background));
        presetRow.append(b);
      }
    }

    mount.textContent = "";
    mount.append(
      el("div", { class: "cc-controls" }, [fg.field, swap, bg.field]),
      presetRow,
      preview,
      el("div", { class: "cc-ratio" }, [el("span", { class: "cc-label", text: "Contrast ratio" }), ratioValue]),
      verdict,
      fix,
      results,
      live
    );

    let state = { text: config.text, background: config.background };

    function set(text, background) {
      state = { text: text, background: background };
      fg.hex.value = text;
      bg.hex.value = background;
      fg.picker.value = text;
      bg.picker.value = background;
      fg.err.textContent = "";
      bg.err.textContent = "";
      render();
    }

    function render() {
      const t = parseHex(state.text);
      const b = parseHex(state.background);
      if (!t || !b) return;
      const r = ratio(t, b);
      preview.style.color = state.text;
      preview.style.background = state.background;
      sampleUi.style.borderColor = state.text;
      ratioValue.textContent = shown(r) + " : 1";

      rows.forEach(([, , need], i) => {
        const pass = r >= need;
        resultCells[i].textContent = pass ? "✓ Pass" : "✗ Fail";
        resultCells[i].className = "cc-result " + (pass ? "cc-pass" : "cc-fail");
      });

      let mood;
      let words;
      if (r >= 7) {
        mood = "great";
        words = "Excellent. This is easy to read for nearly everyone, even in bright sunlight.";
      } else if (r >= 4.5) {
        mood = "good";
        words = "Good. This passes for all text sizes.";
      } else if (r >= 3) {
        mood = "ok";
        words = "Only OK for large headings. It is too hard to read for normal body text.";
      } else {
        mood = "bad";
        words = "Too low. Many people will struggle to read this, especially people with low vision or colour blindness.";
      }
      verdict.textContent = words;
      block.dataset.mood = mood;

      fix.textContent = "";
      if (r < 4.5) {
        const better = suggest(t, b, 4.5);
        if (better) {
          const use = el("button", { type: "button", class: "cc-btn", text: "Use " + better });
          use.addEventListener("click", () => set(better, state.background));
          fix.append(
            el("span", { text: "Closest text colour that passes for normal text: " }),
            el("span", { class: "cc-swatch", style: "background:" + state.background + ";color:" + better, text: "Aa" }),
            document.createTextNode(" "),
            use
          );
        } else {
          fix.append(el("span", { text: "No shade of this text colour passes on this background. Try a darker or lighter background." }));
        }
      }
      live.textContent = "Contrast ratio " + shown(r) + " to 1. " + words;
    }

    function wireField(f, keyName) {
      f.picker.addEventListener("input", () => {
        f.hex.value = f.picker.value;
        f.err.textContent = "";
        state[keyName] = f.picker.value;
        render();
      });
      f.hex.addEventListener("input", () => {
        const value = f.hex.value.trim();
        const rgb = parseHex(value);
        if (!rgb) {
          f.err.textContent = value.length >= 4 ? "Type a hex code like #1e90ff" : "";
          return;
        }
        f.err.textContent = "";
        const hex = toHex(rgb);
        f.picker.value = hex;
        state[keyName] = hex;
        render();
      });
      f.hex.addEventListener("blur", () => {
        f.hex.value = state[keyName];
        f.err.textContent = "";
      });
    }
    wireField(fg, "text");
    wireField(bg, "background");
    swap.addEventListener("click", () => set(state.background, state.text));

    render();
  }

  function initAll() {
    document.querySelectorAll(".contrastchecker-block").forEach(initBlock);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
  else initAll();

  window.contrastchecker = { ratio: ratio, parseHex: parseHex, suggest: suggest };
})();
