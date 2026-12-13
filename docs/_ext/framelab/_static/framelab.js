/* framelab - frames, timing and spacing, drawn on a canvas. */
(function () {
  "use strict";

  const W = 480;
  const H = 270;
  const FLOOR = H - 30;

  const EASE = {
    "linear": t => t,
    "ease-in": t => t * t,
    "ease-out": t => 1 - (1 - t) * (1 - t),
    "ease-in-out": t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  };

  const MOTION_NAMES = {
    across: "Slide across",
    bounce: "Bouncing ball",
    drop: "Drop and land",
    grow: "Grow",
    fade: "Fade in",
    spin: "Spin",
  };

  // Cyclic motions end where they start, so the last frame must not repeat
  // the first (that would make a hiccup in the loop).
  const CYCLIC = { bounce: true, spin: true };

  const DELAYS = [0, 0.03, 0.05, 0.1, 0.2, 0.5, 1, 2];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Where the object is at progress t (0 to 1).
  function pose(motion, easing, t) {
    const ease = EASE[easing] || EASE.linear;
    const p = { x: W / 2, y: H / 2, r: 26, alpha: 1, angle: 0, square: false };
    switch (motion) {
      case "across":
        p.x = lerp(50, W - 50, ease(t));
        p.y = FLOOR - 26;
        break;
      case "bounce": {
        // Down for the first half, up for the second half.
        const half = t < 0.5 ? t * 2 : 2 - t * 2;
        p.y = lerp(40, FLOOR - 26, ease(half));
        break;
      }
      case "drop":
        p.y = lerp(40, FLOOR - 26, ease(t));
        break;
      case "grow":
        p.r = lerp(6, 95, ease(t));
        break;
      case "fade":
        p.alpha = ease(t);
        p.r = 50;
        break;
      case "spin":
        p.square = true;
        p.r = 60;
        p.angle = ease(t) * Math.PI / 2;
        break;
    }
    return p;
  }

  function progressOf(state, frame) {
    const n = state.frames;
    if (CYCLIC[state.motion]) return frame / n;
    return n > 1 ? frame / (n - 1) : 0;
  }

  function scaleFor(state, frame) {
    if (!state.squash) return [1, 1];
    const t = progressOf(state, frame);
    const step = 1 / Math.max(2, state.frames);
    const a = pose(state.motion, state.easing, Math.max(0, t - step / 2));
    const b = pose(state.motion, state.easing, Math.min(1, t + step / 2));
    const now = pose(state.motion, state.easing, t);
    const speed = Math.hypot(b.x - a.x, b.y - a.y);
    const stretch = Math.min(0.45, speed / 220);
    const vertical = Math.abs(b.y - a.y) >= Math.abs(b.x - a.x);
    if ((state.motion === "bounce" || state.motion === "drop") && now.y >= FLOOR - 30) {
      return [1.35, 0.68];             // squash on the floor
    }
    if (speed < 1) return [1, 1];
    return vertical ? [1 - stretch / 2, 1 + stretch] : [1 + stretch, 1 - stretch / 2];
  }

  function drawObject(ctx, p, scale, colour, alphaMul) {
    ctx.save();
    ctx.globalAlpha = p.alpha * alphaMul;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    // Squash at the bottom of the ball, so it stays on the floor.
    const [sx, sy] = scale;
    ctx.translate(0, p.r * (1 - sy));
    ctx.scale(sx, sy);
    ctx.fillStyle = colour;
    if (p.square) {
      ctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(-p.r, -p.r, p.r, p.r);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.arc(-p.r * 0.35, -p.r * 0.35, p.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(ctx, w, h, small) {
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, (FLOOR / H) * h, w, h - (FLOOR / H) * h);
    if (!small) {
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let x = 40; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, (FLOOR / H) * h);
        ctx.stroke();
      }
    }
  }

  function drawFrame(ctx, state, frame, opts) {
    const options = opts || {};
    const scaleW = ctx.canvas.width / W;
    ctx.save();
    ctx.setTransform(scaleW, 0, 0, scaleW, 0, 0);
    drawBackground(ctx, W, H, options.small);
    if (options.onion) {
      const n = state.frames;
      for (const [back, alpha] of [[2, 0.12], [1, 0.25]]) {
        const f = frame - back;
        const usable = CYCLIC[state.motion] ? true : f >= 0;
        if (!usable || n < 3) continue;
        const ff = (f + n) % n;
        drawObject(ctx, pose(state.motion, state.easing, progressOf(state, ff)), scaleFor(state, ff), "#f97316", alpha);
      }
    }
    drawObject(ctx, pose(state.motion, state.easing, progressOf(state, frame)), scaleFor(state, frame), "#dc2626", 1);
    ctx.restore();
  }

  // ---- UI helpers
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v === null || v === undefined) continue;
      if (k === "text") node.textContent = v;
      else if (k === "class") node.className = v;
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children || []) if (c) node.append(c);
    return node;
  }

  function select(label, options, value) {
    const s = el("select", { class: "fl-select" });
    for (const [v, text] of options) {
      const o = el("option", { value: String(v), text: text });
      if (String(v) === String(value)) o.selected = true;
      s.append(o);
    }
    return { field: el("label", { class: "fl-field" }, [el("span", { text: label }), s]), input: s };
  }

  function seconds(x) {
    return (Math.round(x * 100) / 100).toString();
  }

  let uid = 0;

  function initBlock(block) {
    if (block.dataset.flReady) return;
    block.dataset.flReady = "true";
    let config;
    try {
      config = JSON.parse(block.dataset.config);
    } catch (e) {
      return;
    }
    const locked = new Set(config.lock || []);
    const state = {
      motion: config.motion,
      frames: config.frames,
      delay: config.delay,
      easing: config.easing,
      loop: config.loop,
      onion: !!config.onion,
      squash: !!config.squash,
      current: 0,
      direction: 1,
      playing: false,
      finished: false,
    };
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- stage
    // Canvases are drawn at their real on-screen size times the screen's
    // pixel ratio. A canvas drawn small and stretched by CSS looks blurry.
    const pixelRatio = () => Math.min(3, window.devicePixelRatio || 1);
    let dpr = pixelRatio();
    function setCanvasSize(c, w, h) {
      w = Math.max(1, Math.round(w));
      h = Math.max(1, Math.round(h));
      if (c.width === w && c.height === h) return false;
      c.width = w;
      c.height = h;
      return true;
    }
    const stage = el("canvas", { class: "fl-stage", width: String(W * dpr), height: String(H * dpr),
      role: "img", tabindex: "0", "aria-label": "Animation preview. Use the left and right arrow keys to step through frames." });
    const ctx = stage.getContext("2d");
    const frameLabel = el("span", { class: "fl-frame-label" });

    const playBtn = el("button", { type: "button", class: "fl-btn fl-play" });
    const prevBtn = el("button", { type: "button", class: "fl-btn", text: "◀", title: "Previous frame", "aria-label": "Previous frame" });
    const nextBtn = el("button", { type: "button", class: "fl-btn", text: "▶", title: "Next frame", "aria-label": "Next frame" });
    const transport = el("div", { class: "fl-transport" }, [prevBtn, playBtn, nextBtn, frameLabel]);

    // ---- controls
    const controls = el("div", { class: "fl-controls" });
    const id = "fl" + (++uid);

    const motionSel = select("Movement", Object.entries(MOTION_NAMES), state.motion);
    const framesInput = el("input", { type: "range", min: "2", max: "30", step: "1", value: String(state.frames), id: id + "-frames" });
    const framesValue = el("output", { for: id + "-frames", class: "fl-out" });
    const framesField = el("label", { class: "fl-field fl-range" }, [el("span", { text: "Frames" }), framesInput, framesValue]);

    const delayList = DELAYS.indexOf(state.delay) >= 0 ? DELAYS : DELAYS.concat([state.delay]).sort((a, b) => a - b);
    const delaySel = select("Delay on each frame", delayList.map(d => [d, d === 0 ? "No delay (0 sec)" : seconds(d) + " sec"]), state.delay);
    const easingSel = select("Easing (spacing)", [
      ["linear", "Linear: same speed"],
      ["ease-in", "Ease in: slow, then fast"],
      ["ease-out", "Ease out: fast, then slow"],
      ["ease-in-out", "Ease in and out: slow, fast, slow"],
    ], state.easing);
    const loopSel = select("Looping", [
      ["forever", "Forever"], ["once", "Once"], ["ping-pong", "Ping-pong (there and back)"],
    ], state.loop);
    const onionBox = el("input", { type: "checkbox" });
    onionBox.checked = state.onion;
    const onionField = el("label", { class: "fl-check" }, [onionBox, el("span", { text: "Onion skin" })]);
    const squashBox = el("input", { type: "checkbox" });
    squashBox.checked = state.squash;
    const squashField = el("label", { class: "fl-check" }, [squashBox, el("span", { text: "Squash and stretch" })]);

    const fields = {
      motion: motionSel.field, frames: framesField, delay: delaySel.field, easing: easingSel.field,
      loop: loopSel.field, onion: onionField, squash: squashField,
    };
    for (const [name, field] of Object.entries(fields)) {
      if (!locked.has(name)) controls.append(field);
    }

    // ---- readouts
    const facts = el("dl", { class: "fl-facts" });
    const warn = el("p", { class: "fl-warn" });

    // ---- filmstrip and spacing chart
    const strip = el("div", { class: "fl-strip", role: "group", "aria-label": "Frames" });
    const SPACING_H = 56;
    const spacing = el("canvas", { class: "fl-spacing", width: String(W * dpr), height: String(SPACING_H * dpr), "aria-hidden": "true" });
    const spacingCtx = spacing.getContext("2d");
    const spacingNote = el("p", { class: "fl-spacing-note" });
    function updateSpacingNote() {
      spacingNote.textContent = "Spacing chart: each dot is one frame. Dots close together = slow. Dots far apart = fast." +
        (state.motion === "bounce" ? " Numbers above the line are on the way down; numbers below are on the way back up. Left is the top of the bounce; right is the ground." : "");
    }

    const mount = block.querySelector(".fl-mount");
    mount.textContent = "";
    mount.append(
      el("div", { class: "fl-main" }, [
        el("div", { class: "fl-stage-wrap" }, [stage, transport]),
        el("div", { class: "fl-side" }, [controls, facts, warn]),
      ]),
      el("div", { class: "fl-label", text: "Filmstrip (click a frame)" }),
      strip,
      el("div", { class: "fl-label", text: "Spacing" }),
      spacing,
      spacingNote
    );

    let thumbs = [];

    function buildStrip() {
      strip.textContent = "";
      thumbs = [];
      for (let i = 0; i < state.frames; i++) {
        // Thumbnails show at 72 px wide (see framelab.css).
        const tw = Math.round(72 * dpr);
        const c = el("canvas", { width: String(tw), height: String(Math.round(tw * H / W)) });
        const b = el("button", { type: "button", class: "fl-thumb", "aria-label": "Frame " + (i + 1) }, [c, el("span", { text: String(i + 1) })]);
        b.addEventListener("click", () => {
          pause();
          state.current = i;
          render();
        });
        drawFrame(c.getContext("2d"), state, i, { small: true });
        thumbs.push(b);
        strip.append(b);
      }
    }

    function drawSpacing() {
      const c = spacingCtx;
      // Draw in CSS pixels across the chart's real width.
      const cssW = spacing.width / dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, cssW, SPACING_H);
      c.strokeStyle = "#94a3b8";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(20, 28);
      c.lineTo(cssW - 20, 28);
      c.stroke();
      const ease = EASE[state.easing] || EASE.linear;
      const n = state.frames;
      for (let i = 0; i < n; i++) {
        let t = progressOf(state, i);
        // The bounce goes down then back up over the same places: label the
        // way down above the line and the way up below it.
        let above = i % 2 === 0;
        if (state.motion === "bounce") {
          above = t < 0.5;
          t = t < 0.5 ? t * 2 : 2 - t * 2;
        }
        const x = lerp(20, cssW - 20, ease(Math.min(1, t)));
        const isNow = i === state.current;
        c.fillStyle = isNow ? "#dc2626" : "#1e293b";
        c.beginPath();
        c.arc(x, 28, isNow ? 7 : 5, 0, Math.PI * 2);
        c.fill();
        if (n <= 16) {
          c.font = "12px system-ui, sans-serif";
          c.textAlign = "center";
          c.fillStyle = "#475569";
          c.fillText(String(i + 1), x, above ? 14 : 52);
        }
      }
    }

    function frameCountInGif() {
      return state.loop === "ping-pong" ? Math.max(2, state.frames * 2 - 2) : state.frames;
    }

    function effectiveDelay() {
      // Browsers play a GIF delay of 0 or 0.01 seconds at about 0.1 seconds.
      return state.delay <= 0.01 ? 0.1 : state.delay;
    }

    function updateFacts() {
      const gifFrames = frameCountInGif();
      const d = effectiveDelay();
      const loopLength = gifFrames * d;
      const fps = 1 / d;
      facts.textContent = "";
      const rows = [
        ["Frames in the GIF", String(gifFrames) + (state.loop === "ping-pong" ? " (" + state.frames + " there, " + (gifFrames - state.frames) + " back)" : "")],
        ["One play lasts", gifFrames + " × " + seconds(d) + " sec = " + seconds(loopLength) + " sec"],
        ["Speed", "about " + (Math.round(fps * 10) / 10) + " frames per second"],
      ];
      for (const [k, v] of rows) facts.append(el("dt", { text: k }), el("dd", { text: v }));

      let note = "";
      if (state.delay <= 0.01) {
        note = "Watch out: most browsers play a GIF frame with no delay (0 sec) at 0.1 sec, so it is slower than you expect. Choose 0.03 or 0.05 for fast movement.";
      } else if (fps < 5 && state.motion !== "fade") {
        note = "At under 5 frames per second the movement looks jerky. That can be a style choice, or add more frames.";
      } else if (state.loop === "forever" && !CYCLIC[state.motion] && state.motion !== "fade") {
        note = "The object jumps back to the start each loop. Try ping-pong, or make the last frame lead back to the first.";
      }
      warn.textContent = note;
      warn.hidden = !note;
    }

    function render() {
      drawFrame(ctx, state, state.current, { onion: state.onion });
      frameLabel.textContent = "Frame " + (state.current + 1) + " of " + state.frames;
      thumbs.forEach((t, i) => t.classList.toggle("fl-thumb-now", i === state.current));
      drawSpacing();
    }

    // ---- playback
    let timer = null;

    function tick() {
      const n = state.frames;
      if (state.loop === "ping-pong") {
        if (state.current + state.direction >= n || state.current + state.direction < 0) state.direction *= -1;
        state.current += state.direction;
      } else if (state.current + 1 >= n) {
        if (state.loop === "once") {
          state.finished = true;
          pause();
          return;
        }
        state.current = 0;
      } else {
        state.current += 1;
      }
      render();
      timer = setTimeout(tick, effectiveDelay() * 1000);
    }

    function play() {
      if (state.playing) return;
      if (state.finished || (state.loop === "once" && state.current >= state.frames - 1)) {
        state.current = 0;
        state.finished = false;
        render();
      }
      state.playing = true;
      playBtn.textContent = "❚❚ Pause";
      playBtn.setAttribute("aria-pressed", "true");
      timer = setTimeout(tick, effectiveDelay() * 1000);
    }

    function pause() {
      state.playing = false;
      clearTimeout(timer);
      playBtn.textContent = "► Play";
      playBtn.setAttribute("aria-pressed", "false");
    }

    function step(by) {
      pause();
      state.current = (state.current + by + state.frames) % state.frames;
      render();
    }

    playBtn.addEventListener("click", () => (state.playing ? pause() : play()));
    prevBtn.addEventListener("click", () => step(-1));
    nextBtn.addEventListener("click", () => step(1));
    stage.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === " ") { e.preventDefault(); state.playing ? pause() : play(); }
    });
    stage.addEventListener("click", () => (state.playing ? pause() : play()));

    function changed(rebuild) {
      if (state.current >= state.frames) state.current = state.frames - 1;
      state.direction = 1;
      framesValue.textContent = String(state.frames);
      if (rebuild) buildStrip();
      updateSpacingNote();
      updateFacts();
      render();
    }

    motionSel.input.addEventListener("change", () => { state.motion = motionSel.input.value; changed(true); });
    framesInput.addEventListener("input", () => { state.frames = parseInt(framesInput.value, 10); changed(true); });
    delaySel.input.addEventListener("change", () => { state.delay = parseFloat(delaySel.input.value); changed(false); });
    easingSel.input.addEventListener("change", () => { state.easing = easingSel.input.value; changed(true); });
    loopSel.input.addEventListener("change", () => { state.loop = loopSel.input.value; state.finished = false; changed(false); });
    onionBox.addEventListener("change", () => { state.onion = onionBox.checked; render(); });
    squashBox.addEventListener("change", () => { state.squash = squashBox.checked; changed(true); });

    // Match each canvas to its size on screen, and redraw when the page is
    // resized or zoomed (zooming changes the pixel ratio).
    function fitCanvases() {
      const ratioChanged = pixelRatio() !== dpr;
      dpr = pixelRatio();
      const stageW = stage.clientWidth || W;
      const sw = Math.round(stageW * dpr);
      let resized = setCanvasSize(stage, sw, sw * H / W);
      resized = setCanvasSize(spacing, (spacing.clientWidth || W) * dpr, SPACING_H * dpr) || resized;
      if (ratioChanged) buildStrip();
      if (resized || ratioChanged) render();
    }

    pause();
    changed(true);
    fitCanvases();
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(fitCanvases);
      ro.observe(stage);
      ro.observe(spacing);
    }
    window.addEventListener("resize", fitCanvases);

    // Play only while the lab is on screen, and never by itself for people
    // who have asked their device to reduce motion.
    if (!reduceMotion && "IntersectionObserver" in window) {
      let userPaused = false;
      playBtn.addEventListener("click", () => { userPaused = !state.playing; });
      const io = new IntersectionObserver(entries => {
        const visible = entries.some(e => e.isIntersecting);
        if (visible && !userPaused && !state.finished) play();
        else if (!visible) pause();
      }, { threshold: 0.3 });
      io.observe(stage);
    }
  }

  function initAll() {
    document.querySelectorAll(".framelab-block").forEach(initBlock);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
  else initAll();
})();
