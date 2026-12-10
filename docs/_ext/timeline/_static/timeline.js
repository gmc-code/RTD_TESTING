/* timeline directive: event timelines.
 *
 * Modes
 *   explore  study timeline: cards on an axis, click for details, ◀ ▶,
 *            switch between even spacing and true scale, show time gaps.
 *   order    drag shuffled events into order (dates hidden), Check.
 *   match    drag events onto their dates on the axis (or into eras).
 *
 * One layout engine (TL.layout) places boxes along the axis for the explore
 * view, the match slots and the printed sheets, so they all look alike.
 */
(function (root) {
  'use strict';

  /* =====================================================================
   * Helpers
   * ===================================================================== */

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // A little inline markup in titles and descriptions:
  // **bold**, *italic*, `code`, H~2~O (subscript), x^2^ (superscript).
  function richText(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/~(.+?)~/g, '<sub>$1</sub>')
      .replace(/\^(.+?)\^/g, '<sup>$1</sup>');
  }
  function plainText(s) {
    return String(s).replace(/\*\*|`|\*/g, '').replace(/[~^]/g, '');
  }

  // 12000 -> "12 000" (digits grouped with a space from five digits up, as in science)
  function group(n) {
    var s = String(n), neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var parts = s.split('.');
    if (parts[0].length >= 5) parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (neg ? '-' : '') + parts.join('.');
  }

  function sig(n, digits) {
    if (n === 0) return 0;
    return Number(n.toPrecision(digits));
  }

  function trimNum(n) { return String(Number(n.toFixed(2))); }

  // Years ago, short (axis ticks): 4 billion, 500 million, 66 million, 10 000
  function fmtAgo(a) {
    a = Math.abs(a);
    if (a >= 1e9) return trimNum(sig(a / 1e9, 3)) + ' billion';
    if (a >= 1e6) return trimNum(sig(a / 1e6, 3)) + ' million';
    return group(Math.round(a));
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtYear(y, step, bce) {
    if (step !== undefined && step < 1) {
      var yr = Math.floor(y + 1e-9), mo = Math.round((y - yr) * 12);
      if (mo >= 12) { yr += 1; mo = 0; }
      return MONTHS[mo] + ' ' + yr;
    }
    var r = Math.round(y);
    if (r < 0) return group(-r) + ' ' + bce;
    return group(r);
  }

  // The time between two events, in words.
  function fmtGap(d, approx) {
    d = Math.abs(d);
    var a = approx ? '≈ ' : '';
    if (d >= 1e9) return '≈ ' + trimNum(sig(d / 1e9, 2)) + ' billion years';
    if (d >= 1e6) return '≈ ' + trimNum(sig(d / 1e6, 2)) + ' million years';
    if (d >= 1e4) return '≈ ' + group(sig(Math.round(d), 2)) + ' years';
    if (d >= 1) {
      // an approximate date: round to two figures (c. 400 BCE to 1803 is ≈ 2200 years)
      var r = approx && d >= 100 ? sig(Math.round(d), 2) : Math.round(d);
      return a + group(r) + (r === 1 ? ' year' : ' years');
    }
    var m = Math.round(d * 12);
    if (m >= 1) return a + m + (m === 1 ? ' month' : ' months');
    var days = Math.max(1, Math.round(d * 365));
    return a + days + (days === 1 ? ' day' : ' days');
  }

  function niceStep(raw) {
    if (!(raw > 0)) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededRandom(seed) {
    var a = seed || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    rand = rand || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // Shuffled, but never left in the right order (when that is possible).
  function shuffleOut(list, inOrder, rand) {
    var a = list;
    for (var k = 0; k < 30; k++) {
      a = shuffle(list, rand);
      if (a.length < 2 || !inOrder(a)) break;
    }
    return a;
  }

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function letter(i) { return i < 26 ? LETTERS[i] : LETTERS[Math.floor(i / 26) - 1] + LETTERS[i % 26]; }

  var SCALE_NAMES = { even: 'Even spacing', proportional: 'To scale', log: 'Log scale', era: 'Eras' };
  var SCALE_TIPS = {
    even: 'Events evenly spaced (not to scale)',
    proportional: 'Spaced by how much time passed between them',
    log: 'Logarithmic: each step back is ten times further',
    era: 'Each era the same width'
  };

  var reduceMotion = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =====================================================================
   * The widget
   * ===================================================================== */

  function Timeline(elm, index) {
    this.el = elm;
    this.index = index;
    this.cfg = JSON.parse(elm.getAttribute('data-tl'));
    var cfg = this.cfg;
    this.events = cfg.events;
    this.eras = cfg.eras || [];
    this.cw = cfg.cardWidth || 150;
    this.ch = 78;                       // card height (px), matches the CSS
    this.mode = cfg.mode;
    this.scale = cfg.scale;
    this.showGaps = !!cfg.gaps;
    this.selected = null;               // card picked up by clicking
    this.finished = false;
    this.seed = hashStr(cfg.title + '|' + this.events.map(function (e) { return e.title; }).join('|'));

    var self = this;
    this.catColour = {};
    (cfg.categories || []).forEach(function (c) { self.catColour[c.name] = c.colour; });
    this.events.forEach(function (ev) {
      var holder = elm.querySelector('.tl-img-' + ev.id + ' img');
      ev.src = holder ? holder.getAttribute('src') : '';
      ev.end = (ev.endYear !== undefined);
    });
    // rank: position among the distinct dates (even spacing)
    var years = [];
    this.events.forEach(function (ev) { if (years.indexOf(ev.year) < 0) years.push(ev.year); });
    years.sort(function (a, b) { return a - b; });
    this.nRanks = years.length;
    this.events.forEach(function (ev) { ev.rank = years.indexOf(ev.year); });

    elm.classList.add('tl-ready', 'tl-mode-' + this.mode);
    if (this.mode === 'match') elm.classList.add('tl-targets-' + cfg.targets);
    elm.classList.add(cfg.print === 'answers' ? 'tl-print-default-ans' : 'tl-print-default-ws');
    elm.style.setProperty('--tl-cw', this.cw + 'px');
    elm.style.setProperty('--tl-ch', this.ch + 'px');
    elm.setAttribute('role', 'group');
    elm.setAttribute('aria-label', (cfg.title ? cfg.title + ': ' : '') + 'timeline');

    this.screen = el('div', 'tl-screen');
    elm.appendChild(this.screen);
    this.build();
    this.buildPrint();

    if (root.ResizeObserver) {
      var last = 0;
      this.ro = new ResizeObserver(function () {
        var w = self.screen.clientWidth;
        if (Math.abs(w - last) > 2) { last = w; self.relayout(); }
      });
      this.ro.observe(this.screen);
    } else {
      root.addEventListener('resize', function () { self.relayout(); });
    }
  }

  /* ------------------------------------------------------------- scales */

  // A scale: pos(year, ago) -> 0..1 along the axis, plus tick marks.
  Timeline.prototype.makeScale = function (name) {
    var self = this, evs = this.events, eras = this.eras, cfg = this.cfg;
    var ref = cfg.refYear;
    var sc = { name: name, caption: '' };

    if (name === 'even') {
      var n = this.nRanks;
      sc.posEv = function (ev) { return n < 2 ? 0.5 : ev.rank / (n - 1); };
      sc.posEnd = sc.posEv;
      sc.ticks = function () { return []; };
      sc.caption = 'Evenly spaced – not to scale';
      return sc;
    }

    var lo = Infinity, hi = -Infinity;
    evs.forEach(function (ev) {
      lo = Math.min(lo, ev.year); hi = Math.max(hi, ev.end ? ev.endYear : ev.year);
    });
    eras.forEach(function (er) { lo = Math.min(lo, er.start); hi = Math.max(hi, er.end); });
    if (!(hi > lo)) { hi = lo + 1; lo -= 1; }

    if (name === 'proportional') {
      sc.pos = function (y) { return (y - lo) / (hi - lo); };
      if (cfg.deep) {
        sc.caption = 'years ago';
        sc.ticks = function (px) {
          var aLo = ref - hi, aHi = ref - lo, out = [];
          var step = niceStep((aHi - aLo) / Math.max(2, Math.floor(px / 110)));
          for (var a = Math.ceil(aLo / step) * step; a <= aHi + 1e-6; a += step) {
            out.push({ f: sc.pos(ref - a), label: a === 0 ? 'now' : fmtAgo(a) });
          }
          return out;
        };
      } else {
        sc.ticks = function (px) {
          var out = [], step = niceStep((hi - lo) / Math.max(2, Math.floor(px / 100)));
          for (var y = Math.ceil(lo / step) * step; y <= hi + 1e-9; y += step) {
            out.push({ f: sc.pos(y), label: fmtYear(y, step, cfg.bce) });
          }
          return out;
        };
      }
    } else if (name === 'log') {
      var aMin = Infinity, aMax = -Infinity;
      // the events set the range (an era running to "0 Ma" would otherwise
      // stretch the axis to 1 year ago)
      evs.forEach(function (ev) {
        aMax = Math.max(aMax, ev.ago); aMin = Math.min(aMin, ev.end ? ev.endAgo : ev.ago);
      });
      aMin = Math.max(aMin, 1); aMax = Math.max(aMax, aMin * 10);
      var L0 = Math.log10(aMin), L1 = Math.log10(aMax);
      // a little room either side of the extreme events
      var padL = (L1 - L0) * 0.02;
      L0 -= padL; L1 += padL;
      sc.posAgo = function (a) { return (L1 - Math.log10(Math.max(a, 1))) / (L1 - L0); };
      sc.pos = function (y) { return sc.posAgo(ref - y); };
      sc.caption = 'years ago – log scale';
      sc.ticks = function (px) {
        var out = [], k0 = Math.ceil(L0), k1 = Math.floor(L1);
        var every = Math.max(1, Math.ceil((k1 - k0 + 1) * 70 / Math.max(px, 1)));
        for (var k = k0; k <= k1; k++) {
          if ((k - k0) % every) continue;
          out.push({ f: sc.posAgo(Math.pow(10, k)), label: fmtAgo(Math.pow(10, k)) });
        }
        return out;
      };
      sc.posEv = function (ev) { return sc.posAgo(ev.ago); };
      sc.posEnd = function (ev) { return ev.end ? sc.posAgo(ev.endAgo) : sc.posAgo(ev.ago); };
      return sc;
    } else if (name === 'era') {
      var k = eras.length;
      sc.pos = function (y) {
        for (var i = 0; i < k; i++) {
          var er = eras[i];
          if (y < er.start) return i / k;                    // before / in a gap
          if (y <= er.end) return (i + (er.end > er.start ? (y - er.start) / (er.end - er.start) : 0.5)) / k;
        }
        return 1;
      };
      sc.ticks = function () {
        var out = [];
        eras.forEach(function (er, i) {
          var prev = eras[i - 1];
          if (!prev || prev.end !== er.start) out.push({ f: i / k, label: er.startLabel });
          else out.push({ f: i / k, label: er.startLabel });
          if (i === k - 1 || eras[i + 1].start !== er.end) out.push({ f: (i + 1) / k, label: er.endLabel });
        });
        return out;
      };
      sc.caption = 'Each era drawn the same width – not to scale';
    }
    sc.posEv = function (ev) { return sc.pos(ev.year); };
    sc.posEnd = function (ev) { return sc.pos(ev.end ? ev.endYear : ev.year); };
    return sc;
  };

  /* -------------------------------------------------------------- layout */

  /* Places a box (card or slot) for each event above or below the axis (or
   * in its category's track), so that boxes never overlap.
   *   o.width   canvas width (px)
   *   o.scale   scale name
   *   o.boxH    box height
   *   o.tracks  one lane per category
   *   o.gaps    room for the time-gap labels
   */
  Timeline.prototype.layout = function (o) {
    var self = this, cw = this.cw, boxH = o.boxH, pitch = boxH + 14;
    var sc = this.makeScale(o.scale);
    var m = cw / 2 + 14, W = o.width, span = W - 2 * m;
    var X = function (f) { return m + f * span; };
    var res = { width: W, items: {}, scale: sc, ticks: [], gaps: [], eras: [], tracks: [] };
    var evs = this.events.slice().sort(function (a, b) {
      return sc.posEv(a) - sc.posEv(b) || a.id - b.id;
    });

    evs.forEach(function (ev) {
      var x1 = X(sc.posEv(ev)), x2 = X(sc.posEnd(ev));
      res.items[ev.id] = { x1: x1, x2: x2, x: (x1 + x2) / 2 };
    });

    // Greedy rows: each row remembers its right-hand edge.
    function place(list, rowOrder) {
      var rowsRight = {};
      list.forEach(function (ev) {
        var it = res.items[ev.id], left = it.x - cw / 2;
        for (var k = 0; ; k++) {
          var r = rowOrder(k);
          if (rowsRight[r] === undefined || rowsRight[r] + 10 <= left) {
            rowsRight[r] = left + cw; it.row = r; it.left = left; break;
          }
        }
      });
      return rowsRight;
    }

    var decoH = 34 + (o.gaps ? 20 : 0);     // era band + tick labels (+ gap labels)
    var eraPad = (this.eras.length && o.scale !== 'even') ? 20 : 0;   // era band above the axis
    if (o.tracks) {
      var names = (this.cfg.categories || []).map(function (c) { return c.name; });
      var anyPlain = evs.some(function (ev) { return !ev.cat; });
      if (anyPlain) names.push('');
      var y = 4;
      names.forEach(function (name) {
        var list = evs.filter(function (ev) { return (ev.cat || '') === name; });
        if (!list.length) return;
        var rows = place(list, function (k) { return k; });
        var nRows = Object.keys(rows).length;
        var tr = { name: name || 'Other', colour: self.catColour[name] || '#868e96', top: y };
        var base = y + 22 + nRows * pitch + 10;
        list.forEach(function (ev) {
          var it = res.items[ev.id];
          it.top = base - 10 - (it.row + 1) * pitch + 14 - 4;
          it.lineFrom = it.top + boxH; it.lineTo = base; it.dotY = base;
        });
        tr.base = base; tr.height = base - y + 8;
        res.tracks.push(tr);
        y += tr.height + 4;
      });
      res.axisY = y + 14 + eraPad;
    } else {
      // A0, B0, A1, B1, ... (above / below, nearest rows first)
      var rows = place(evs, function (k) { return (k % 2 ? 'B' : 'A') + Math.floor(k / 2); });
      var nA = 0, nB = 0;
      Object.keys(rows).forEach(function (r) {
        var n = Number(r.slice(1)) + 1;
        if (r.charAt(0) === 'A') nA = Math.max(nA, n); else nB = Math.max(nB, n);
      });
      res.axisY = 6 + nA * pitch + 12 + eraPad;
      var belowTop = res.axisY + decoH + 14;
      evs.forEach(function (ev) {
        var it = res.items[ev.id], r = Number(it.row.slice(1));
        if (it.row.charAt(0) === 'A') {
          it.top = res.axisY - 12 - eraPad - (r + 1) * pitch + 14;
          it.lineFrom = it.top + boxH; it.lineTo = res.axisY;
        } else {
          it.top = belowTop + r * pitch;
          it.lineFrom = res.axisY; it.lineTo = it.top;
        }
        it.dotY = res.axisY;
      });
      res.height = nB ? belowTop + nB * pitch - 6 : res.axisY + decoH + 6;
    }
    if (o.tracks) res.height = res.axisY + decoH + 6;

    // Ticks, gap labels, era bands.
    res.ticks = sc.ticks(span).map(function (t) { return { x: X(t.f), label: t.label }; });
    if (o.gaps) {
      var byYear = this.events.slice().sort(function (a, b) { return a.year - b.year || a.id - b.id; });
      for (var i = 1; i < byYear.length; i++) {
        var a = byYear[i - 1], b = byYear[i];
        if (b.year === a.year) continue;
        var xa = res.items[a.id].x1, xb = res.items[b.id].x1;
        var text = fmtGap(b.year - a.year, a.approx || b.approx);
        res.gaps.push({ x: (xa + xb) / 2, room: Math.abs(xb - xa), text: text, from: a, to: b });
      }
    }
    this.eras.forEach(function (er) {
      if (!sc.pos) return;                                  // even scale: no bands
      var clip = function (f) { return Math.max(-0.02, Math.min(1.02, f)); };
      var f1 = clip(sc.pos(er.start)), f2 = clip(sc.pos(er.end));
      if (f2 <= f1) return;
      res.eras.push({ x1: X(f1), x2: X(f2), er: er });
    });
    res.X = X;
    return res;
  };

  /* Draws the axis, ticks, era bands, dots, lines and gap labels into
   * deco (a layer behind the boxes). */
  Timeline.prototype.drawDeco = function (deco, L, opts) {
    opts = opts || {};
    var self = this;
    deco.innerHTML = '';
    var y = L.axisY;
    // vertical grid lines at the ticks (tracks)
    if (L.tracks.length) {
      L.tracks.forEach(function (tr) {
        var band = el('div', 'tl-track');
        band.style.top = tr.top + 'px'; band.style.height = tr.height + 'px';
        band.style.setProperty('--tl-cat', tr.colour);
        var lab = el('div', 'tl-track-label', tr.name);
        band.appendChild(lab);
        deco.appendChild(band);
        var bl = el('div', 'tl-track-line');
        bl.style.top = tr.base + 'px';
        deco.appendChild(bl);
      });
      L.ticks.forEach(function (t) {
        var g = el('div', 'tl-grid');
        g.style.left = t.x + 'px'; g.style.top = '0px'; g.style.height = y + 'px';
        deco.appendChild(g);
      });
    }
    L.eras.forEach(function (b) {
      var band = el('div', 'tl-era');
      band.style.left = b.x1 + 'px'; band.style.width = Math.max(2, b.x2 - b.x1) + 'px';
      band.style.top = (y - 19) + 'px';
      band.style.background = b.er.colour;
      band.title = b.er.name + ' (' + b.er.startLabel + ' – ' + b.er.endLabel + ')';
      var name = el('span', 'tl-era-name', b.er.name);
      band.appendChild(name);
      deco.appendChild(band);
    });
    var axis = el('div', 'tl-axis');
    axis.style.top = y + 'px';
    deco.appendChild(axis);
    var tickY = y + 12;
    L.ticks.forEach(function (t) {
      var tk = el('div', 'tl-tick');
      tk.style.left = t.x + 'px'; tk.style.top = (y - 4) + 'px';
      deco.appendChild(tk);
      var lb = el('div', 'tl-tick-label', t.label);
      lb.style.left = t.x + 'px'; lb.style.top = tickY + 'px';
      deco.appendChild(lb);
    });
    if (L.scale.caption) {
      var cap = el('div', 'tl-caption', L.scale.caption);
      cap.style.top = (tickY + (L.ticks.length ? 15 : 0)) + 'px';
      deco.appendChild(cap);
    }
    var gapY = y + (L.ticks.length || L.scale.caption ? 46 : 14);
    L.gaps.forEach(function (g) {
      var width = g.text.length * 6.4 + 12;
      if (g.room < width) return;
      var gl = el('div', 'tl-gap', g.text);
      gl.style.left = g.x + 'px'; gl.style.top = gapY + 'px';
      gl.style.maxWidth = (g.room - 4) + 'px';
      deco.appendChild(gl);
      var br = el('div', 'tl-gap-bracket');
      br.style.left = (g.x - g.room / 2 + 7) + 'px';
      br.style.width = Math.max(0, g.room - 14) + 'px';
      br.style.top = (gapY - 4) + 'px';
      deco.appendChild(br);
    });

    // events: span bars, lines and dots
    this.events.forEach(function (ev) {
      var it = L.items[ev.id];
      if (!it) return;
      var colour = self.catColour[ev.cat] || '';
      if (it.x2 - it.x1 > 1) {
        var bar = el('div', 'tl-span');
        bar.style.left = it.x1 + 'px'; bar.style.width = (it.x2 - it.x1) + 'px';
        bar.style.top = (it.dotY - 3) + 'px';
        if (colour) bar.style.background = colour;
        deco.appendChild(bar);
      }
      var line = el('div', 'tl-leader');
      line.setAttribute('data-id', ev.id);
      line.style.left = it.x + 'px';
      line.style.top = Math.min(it.lineFrom, it.lineTo) + 'px';
      line.style.height = Math.abs(it.lineTo - it.lineFrom) + 'px';
      deco.appendChild(line);
      var dot = el('div', 'tl-dot');
      dot.setAttribute('data-id', ev.id);
      dot.style.left = it.x + 'px'; dot.style.top = it.dotY + 'px';
      if (colour) dot.style.setProperty('--tl-cat', colour);
      if (opts.hideDots) dot.classList.add('tl-dot-plain');
      deco.appendChild(dot);
    });
  };

  /* ------------------------------------------------------------ building */

  Timeline.prototype.build = function () {
    var self = this, cfg = this.cfg, s = this.screen;
    if (cfg.title) s.appendChild(el('div', 'tl-title', cfg.title));

    // toolbar
    var bar = this.toolbar = el('div', 'tl-toolbar');
    s.appendChild(bar);
    var usesAxis = this.mode === 'explore' || (this.mode === 'match' && cfg.targets === 'dates');
    if (usesAxis) this.addScaleButtons(bar, this);
    if (usesAxis) {
      var lab = el('label', 'tl-check-label');
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = this.showGaps;
      lab.appendChild(cb); lab.appendChild(document.createTextNode(' Time gaps'));
      lab.title = 'Show how much time passed between events';
      cb.addEventListener('change', function () { self.showGaps = cb.checked; self.relayout(); });
      bar.appendChild(lab);
      this.gapBox = cb;
    }
    bar.appendChild(el('span', 'tl-spacer'));
    if (this.mode === 'explore') {
      var nav = el('span', 'tl-nav');
      bar.appendChild(nav);
      this.bPrev = this.btn(nav, '◀', 'Previous event', function () { self.step(-1); });
      this.bNext = this.btn(nav, '▶', 'Next event', function () { self.step(1); });
    } else {
      this.score = el('span', 'tl-score');
      bar.appendChild(this.score);
      this.bCheck = this.btn(bar, 'Check', 'Check the answers', function () { self.check(); }, 'tl-primary');
      if (cfg.reveal) this.bAnswer = this.btn(bar, 'Show answer', 'Show the right answer', function () { self.showAnswer(); });
      this.bReset = this.btn(bar, 'Start again', 'Shuffle and start again', function () { self.reset(); });
    }
    this.addPrintButton(bar);
    if (document.fullscreenEnabled) {
      this.btn(bar, '⛶', 'Full screen', function () { self.toggleFullscreen(); }, 'tl-fs-btn');
    }

    // category legend
    if ((cfg.categories || []).length) {
      var leg = el('div', 'tl-legend');
      cfg.categories.forEach(function (c) {
        var it = el('span', 'tl-legend-item');
        var sw = el('span', 'tl-swatch'); sw.style.background = c.colour;
        it.appendChild(sw); it.appendChild(document.createTextNode(c.name));
        leg.appendChild(it);
      });
      s.appendChild(leg);
    }

    var instr = cfg.instructions || ({
      explore: 'Click an event to read about it. Compare "Even spacing" with "To scale" to see how far apart the events really are.',
      order: 'Drag the events into order, from ' + cfg.startLabel.toLowerCase() + ' to ' + cfg.endLabel.toLowerCase() +
        ', then press Check. (Or click an event, then click a box.)',
      match: cfg.targets === 'eras'
        ? 'Drag each event into the era when it happened, then press Check. (Or click an event, then click an era.)'
        : 'Drag each event to its date on the timeline, then press Check. (Or click an event, then click a date.)'
    })[this.mode];
    s.appendChild(el('div', 'tl-instructions', instr));

    if (this.mode === 'explore') this.buildExplore(s);
    else if (this.mode === 'order') this.buildOrder(s);
    else if (cfg.targets === 'eras') this.buildEras(s);
    else this.buildMatch(s);

    this.status = el('div', 'tl-status');
    this.status.setAttribute('aria-live', 'polite');
    s.appendChild(this.status);

    if (this.mode !== 'explore') {
      // revealed after a correct Check or Show answer: the events to scale
      this.revealWrap = el('div', 'tl-reveal-wrap');
      this.revealWrap.hidden = true;
      s.appendChild(this.revealWrap);
      this.bTimeline = this.btn(this.toolbar, '📏 See it to scale', 'Show these events on a timeline, spaced to scale', function () {
        self.toggleRevealTimeline();
      }, 'tl-reveal-btn');
      this.bTimeline.hidden = true;
      this.toolbar.insertBefore(this.bTimeline, this.score);
      this.dragSetup();
      this.reset(true);
    }
  };

  Timeline.prototype.btn = function (parent, text, title, fn, cls) {
    var b = el('button', 'tl-btn' + (cls ? ' ' + cls : ''), text);
    b.type = 'button';
    if (title) { b.title = title; b.setAttribute('aria-label', title); }
    b.addEventListener('click', fn);
    parent.appendChild(b);
    return b;
  };

  // owner: the object whose .scale the buttons change (the widget or the
  // to-scale view shown after order/match)
  Timeline.prototype.addScaleButtons = function (parent, owner) {
    var self = this, scales = this.cfg.scales || [];
    if (scales.length < 2) return;
    var grp = el('div', 'tl-seg');
    grp.setAttribute('role', 'radiogroup');
    grp.setAttribute('aria-label', 'Spacing');
    owner.scaleBtns = {};
    scales.forEach(function (name) {
      var b = el('button', 'tl-seg-btn', SCALE_NAMES[name]);
      b.type = 'button'; b.title = SCALE_TIPS[name];
      b.setAttribute('role', 'radio');
      b.addEventListener('click', function () {
        owner.scale = name;
        self.markScale(owner);
        if (owner === self) self.relayout(); else self.layoutReveal();
      });
      owner.scaleBtns[name] = b;
      grp.appendChild(b);
    });
    parent.appendChild(grp);
    this.markScale(owner);
  };

  Timeline.prototype.markScale = function (owner) {
    for (var k in owner.scaleBtns) {
      var on = k === owner.scale;
      owner.scaleBtns[k].classList.toggle('tl-on', on);
      owner.scaleBtns[k].setAttribute('aria-checked', on ? 'true' : 'false');
    }
  };

  Timeline.prototype.makeCard = function (ev, opts) {
    opts = opts || {};
    var c = el('div', 'tl-card');
    c.setAttribute('data-id', ev.id);
    var colour = this.catColour[ev.cat];
    if (colour) c.style.setProperty('--tl-cat', colour);
    if (ev.cat) c.classList.add('tl-has-cat');
    if (ev.src) {
      var im = el('img', 'tl-thumb');
      im.src = ev.src; im.alt = ''; im.draggable = false;
      c.appendChild(im);
      c.classList.add('tl-has-img');
    }
    var body = el('div', 'tl-card-body');
    var d = el('div', 'tl-card-date', ev.label);
    body.appendChild(d);
    var t = el('div', 'tl-card-title'); t.innerHTML = richText(ev.title);
    body.appendChild(t);
    if (ev.desc) {
      var ds = el('div', 'tl-card-desc'); ds.innerHTML = richText(ev.desc);
      body.appendChild(ds);
    }
    c.appendChild(body);
    c.title = plainText(ev.title + (ev.desc ? ' – ' + ev.desc : '')) + (opts.hideDate ? '' : ' (' + ev.label + ')');
    if (opts.hideDate) c.classList.add('tl-date-hidden');
    return c;
  };

  /* ------------------------------------------------------------- explore */

  Timeline.prototype.buildExplore = function (s) {
    var self = this;
    this.stage = el('div', 'tl-stage');
    this.canvas = el('div', 'tl-canvas');
    this.deco = el('div', 'tl-deco');
    this.canvas.appendChild(this.deco);
    this.stage.appendChild(this.canvas);
    s.appendChild(this.stage);
    this.cards = {};
    this.events.forEach(function (ev) {
      var c = self.makeCard(ev);
      c.tabIndex = 0;
      c.setAttribute('role', 'button');
      c.addEventListener('click', function () { self.select(ev.id); });
      c.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.select(ev.id); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); self.step(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); self.step(-1); }
      });
      self.cards[ev.id] = c;
      self.canvas.appendChild(c);
    });
    this.detail = el('div', 'tl-detail');
    this.detail.setAttribute('aria-live', 'polite');
    s.appendChild(this.detail);
    this.current = -1;
    this.showDetail(null);
    this.relayout();
  };

  Timeline.prototype.canvasWidth = function (stage) {
    var avail = Math.max(stage.clientWidth - 2, 300);
    var n = this.events.length;
    var need = Math.max(480, Math.ceil(n / 2) * (this.cw + 12) + this.cw);
    return Math.max(avail, need);
  };

  Timeline.prototype.relayout = function () {
    if (this.mode === 'explore') this.layoutBoxes(this.stage, this.canvas, this.deco, this.cards, this.ch, this.scale, this.cfg.tracks);
    else if (this.mode === 'match' && this.cfg.targets === 'dates') this.layoutBoxes(this.stage, this.canvas, this.deco, this.slots, this.ch + 20, this.scale, false);
    if (this.revealView && !this.revealWrap.hidden) this.layoutReveal();
  };

  Timeline.prototype.layoutBoxes = function (stage, canvas, deco, boxes, boxH, scale, tracks) {
    if (!stage || !stage.clientWidth) return;
    var L = this.layout({ width: this.canvasWidth(stage), scale: scale, boxH: boxH, tracks: tracks, gaps: this.showGaps });
    canvas.style.width = L.width + 'px';
    canvas.style.height = L.height + 'px';
    this.drawDeco(deco, L);
    for (var id in boxes) {
      var it = L.items[id], b = boxes[id];
      b.style.left = it.left + 'px';
      b.style.top = it.top + 'px';
    }
    canvas.classList.toggle('tl-animate', !reduceMotion && !!canvas._laidOut);
    canvas._laidOut = true;
    this.lastLayout = L;
    if (this.mode === 'explore' && this.current >= 0) this.markCurrent();
  };

  Timeline.prototype.select = function (id) {
    this.current = id;
    this.markCurrent();
    this.showDetail(this.events[id]);
  };

  Timeline.prototype.step = function (d) {
    var n = this.events.length;
    var next = this.current < 0 ? (d > 0 ? 0 : n - 1) : Math.max(0, Math.min(n - 1, this.current + d));
    this.select(next);
    var c = this.cards[next];
    if (c) {
      c.focus({ preventScroll: true });
      var st = this.stage, left = c.offsetLeft, w = c.offsetWidth;
      if (left < st.scrollLeft || left + w > st.scrollLeft + st.clientWidth) {
        st.scrollTo({ left: left - st.clientWidth / 2 + w / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
  };

  Timeline.prototype.markCurrent = function () {
    var cur = this.current;
    for (var id in this.cards) this.cards[id].classList.toggle('tl-sel', Number(id) === cur);
    var marks = this.deco.querySelectorAll('.tl-dot, .tl-leader');
    for (var i = 0; i < marks.length; i++) {
      marks[i].classList.toggle('tl-sel', Number(marks[i].getAttribute('data-id')) === cur);
    }
    if (this.bPrev) {
      this.bPrev.disabled = cur <= 0;
      this.bNext.disabled = cur >= this.events.length - 1;
    }
  };

  Timeline.prototype.showDetail = function (ev) {
    var d = this.detail;
    d.innerHTML = '';
    if (!ev) {
      d.appendChild(el('div', 'tl-detail-hint',
        this.events.length + ' events from ' + this.events[0].label + ' to ' +
        this.events[this.events.length - 1].label + ', a span of ' +
        fmtGap(this.spanYears(), this.events[0].approx) + '. Click an event or press ▶.'));
      return;
    }
    var colour = this.catColour[ev.cat];
    if (colour) d.style.setProperty('--tl-cat', colour); else d.style.removeProperty('--tl-cat');
    if (ev.src) {
      var im = el('img', 'tl-detail-img');
      im.src = ev.src; im.alt = ev.alt || plainText(ev.title);
      d.appendChild(im);
    }
    var body = el('div', 'tl-detail-body');
    var head = el('div', 'tl-detail-head');
    head.appendChild(el('span', 'tl-detail-date', ev.label));
    if (ev.cat) {
      var chip = el('span', 'tl-chip', ev.cat);
      if (colour) chip.style.background = colour;
      head.appendChild(chip);
    }
    head.appendChild(el('span', 'tl-detail-count', (ev.id + 1) + ' of ' + this.events.length));
    body.appendChild(head);
    var t = el('div', 'tl-detail-title'); t.innerHTML = richText(ev.title);
    body.appendChild(t);
    if (ev.desc) { var p = el('div', 'tl-detail-desc'); p.innerHTML = richText(ev.desc); body.appendChild(p); }
    var gaps = el('div', 'tl-detail-gaps');
    var prev = this.events[ev.id - 1], next = this.events[ev.id + 1];
    if (ev.end) gaps.appendChild(el('span', '', 'Lasted ' + fmtGap(ev.endYear - ev.year, ev.approx) + '.'));
    if (prev) gaps.appendChild(el('span', '', '⟵ ' + fmtGap(ev.year - prev.year, ev.approx || prev.approx) + ' after ' + plainText(prev.title) + '.'));
    if (next) gaps.appendChild(el('span', '', fmtGap(next.year - ev.year, ev.approx || next.approx) + ' before ' + plainText(next.title) + ' ⟶'));
    body.appendChild(gaps);
    d.appendChild(body);
  };

  Timeline.prototype.spanYears = function () {
    var lo = Infinity, hi = -Infinity;
    this.events.forEach(function (ev) { lo = Math.min(lo, ev.year); hi = Math.max(hi, ev.end ? ev.endYear : ev.year); });
    return hi - lo;
  };

  /* --------------------------------------------------------------- order */

  Timeline.prototype.buildOrder = function (s) {
    var self = this, cfg = this.cfg;
    var seq = this.seq = el('div', 'tl-seq');
    seq.appendChild(el('div', 'tl-end-label', cfg.startLabel));
    this.slotList = [];
    this.events.forEach(function (ev, i) {
      if (i) seq.appendChild(el('div', 'tl-arrow', '→'));
      var slot = self.makeSlot('slot', i);
      slot.appendChild(el('div', 'tl-slot-num', String(i + 1)));
      slot.setAttribute('aria-label', 'Box ' + (i + 1));
      self.slotList.push(slot);
      seq.appendChild(slot);
    });
    seq.appendChild(el('div', 'tl-end-label', cfg.endLabel));
    s.appendChild(seq);
    this.buildBank(s);
  };

  Timeline.prototype.makeSlot = function (kind, index) {
    var slot = el('div', 'tl-slot');
    slot.setAttribute('data-drop', kind);
    slot.setAttribute('data-index', index);
    slot.tabIndex = 0;
    return slot;
  };

  Timeline.prototype.buildBank = function (s) {
    var self = this;
    var wrap = el('div', 'tl-bank-wrap');
    wrap.appendChild(el('div', 'tl-bank-label', 'Events'));
    this.bank = el('div', 'tl-bank');
    this.bank.setAttribute('data-drop', 'bank');
    this.bank.tabIndex = -1;
    wrap.appendChild(this.bank);
    s.appendChild(wrap);
    this.cards = {};
    this.events.forEach(function (ev) {
      var c = self.makeCard(ev, { hideDate: !ev.given });
      c.tabIndex = 0;
      c.setAttribute('role', 'button');
      self.cards[ev.id] = c;
    });
  };

  /* --------------------------------------------------------------- match */

  Timeline.prototype.buildMatch = function (s) {
    var self = this;
    this.stage = el('div', 'tl-stage');
    this.canvas = el('div', 'tl-canvas');
    this.deco = el('div', 'tl-deco');
    this.canvas.appendChild(this.deco);
    this.stage.appendChild(this.canvas);
    s.appendChild(this.stage);
    this.slots = {};
    this.slotList = [];
    this.events.forEach(function (ev, i) {
      var slot = self.makeSlot('slot', i);
      slot.classList.add('tl-date-slot');
      slot.appendChild(el('div', 'tl-slot-date', ev.label));
      slot.setAttribute('aria-label', 'Date ' + ev.label);
      self.slots[ev.id] = slot;
      self.slotList.push(slot);
      self.canvas.appendChild(slot);
    });
    this.buildBank(s);
    this.relayout();
  };

  Timeline.prototype.buildEras = function (s) {
    var self = this;
    var row = this.eraRow = el('div', 'tl-era-zones');
    this.zones = [];
    this.eras.forEach(function (er, i) {
      var z = el('div', 'tl-zone');
      z.setAttribute('data-drop', 'zone');
      z.setAttribute('data-index', i);
      z.tabIndex = 0;
      var h = el('div', 'tl-zone-head');
      h.style.background = er.colour;
      h.appendChild(el('div', 'tl-zone-name', er.name));
      h.appendChild(el('div', 'tl-zone-dates', er.startLabel + ' – ' + er.endLabel));
      z.appendChild(h);
      var body = el('div', 'tl-zone-body');
      z.appendChild(body);
      z._body = body;
      z.setAttribute('aria-label', er.name);
      self.zones.push(z);
      row.appendChild(z);
    });
    s.appendChild(row);
    this.buildBank(s);
  };

  /* ------------------------------------------------- answers for each mode */

  // The right home for an event: slot index (order / match) or era indexes.
  Timeline.prototype.homeOf = function (ev) {
    if (this.mode === 'order') return ev.id;                // events are sorted
    if (this.cfg.targets === 'eras') {
      var out = [];
      this.eras.forEach(function (er, i) { if (ev.year >= er.start && ev.year <= er.end) out.push(i); });
      return out;
    }
    return ev.id;
  };

  Timeline.prototype.containerOf = function (card) {
    var p = card.parentNode;
    while (p && p !== this.el && !p.hasAttribute('data-drop')) p = p.parentNode;
    return p && p !== this.el ? p : null;
  };

  Timeline.prototype.cardIn = function (slot) {
    return slot.querySelector('.tl-card');
  };

  Timeline.prototype.isRight = function (card, target) {
    var ev = this.events[Number(card.getAttribute('data-id'))];
    var kind = target.getAttribute('data-drop'), idx = Number(target.getAttribute('data-index'));
    if (kind === 'zone') return this.homeOf(ev).indexOf(idx) >= 0;
    if (kind === 'slot') return this.events[idx].year === ev.year;     // equal dates either way round
    return false;
  };

  Timeline.prototype.put = function (card, target) {
    if (target.getAttribute('data-drop') === 'zone') target._body.appendChild(card);
    else target.appendChild(card);
  };

  /* ----------------------------------------------------- reset and check */

  Timeline.prototype.reset = function (first) {
    var self = this;
    this.finished = false;
    this.el.classList.remove('tl-finished');
    this.answerShown = false;
    this.clearSelection();
    var cards = this.events.map(function (ev) { return self.cards[ev.id]; });
    cards.forEach(function (c) {
      c.classList.remove('tl-ok', 'tl-bad', 'tl-revealed', 'tl-locked');
      var ev = self.events[Number(c.getAttribute('data-id'))];
      c.classList.toggle('tl-date-hidden', !ev.given);
    });
    if (this.slotList) this.slotList.forEach(function (sl) { sl.classList.remove('tl-ok', 'tl-bad', 'tl-given'); });
    if (this.zones) this.zones.forEach(function (z) { z.classList.remove('tl-ok', 'tl-bad'); });

    var loose = [];
    this.events.forEach(function (ev) {
      var c = self.cards[ev.id];
      if (ev.given) {
        c.classList.add('tl-locked');
        c.tabIndex = -1;
        c.setAttribute('aria-disabled', 'true');
        if (self.mode === 'match' && self.cfg.targets === 'eras') self.put(c, self.zones[self.homeOf(ev)[0]]);
        else { self.put(c, self.slotList[ev.id]); self.slotList[ev.id].classList.add('tl-given'); }
      } else {
        loose.push(c);
      }
    });
    var ordered = function (list) {
      for (var i = 1; i < list.length; i++) {
        if (self.events[Number(list[i].getAttribute('data-id'))].year <
            self.events[Number(list[i - 1].getAttribute('data-id'))].year) return false;
      }
      return true;
    };
    shuffleOut(loose, ordered).forEach(function (c) { self.bank.appendChild(c); });
    this.setScore('', '');
    this.setStatus('', '');
    if (this.bCheck) this.bCheck.disabled = false;
    if (this.bAnswer) this.bAnswer.disabled = false;
    if (this.bTimeline) { this.bTimeline.hidden = true; this.revealWrap.hidden = true; }
    this.updateButtons();
  };

  Timeline.prototype.targets = function () {
    return this.mode === 'match' && this.cfg.targets === 'eras' ? this.zones : this.slotList;
  };

  Timeline.prototype.check = function () {
    var self = this, right = 0, total = 0, empty = 0;
    var loose = this.events.filter(function (ev) { return !ev.given; });
    loose.forEach(function (ev) {
      var c = self.cards[ev.id], t = self.containerOf(c);
      total++;
      c.classList.remove('tl-ok', 'tl-bad');
      if (!t || t === self.bank) { empty++; return; }
      if (self.isRight(c, t)) {
        right++;
        c.classList.add('tl-ok');
        c.classList.remove('tl-date-hidden');
      } else {
        c.classList.add('tl-bad');
      }
    });
    if (this.slotList && this.mode === 'order' || (this.mode === 'match' && this.cfg.targets === 'dates')) {
      this.slotList.forEach(function (sl) {
        var c = self.cardIn(sl);
        sl.classList.toggle('tl-ok', !!c && !sl.classList.contains('tl-given') && self.isRight(c, sl));
        sl.classList.toggle('tl-bad', !!c && !sl.classList.contains('tl-given') && !self.isRight(c, sl));
      });
    }
    var word = this.mode === 'order' ? 'in the right place' : 'right';
    this.setScore(right + ' / ' + total + ' ' + word, right === total ? 'tl-good' : right ? 'tl-part' : '');
    if (right === total) {
      this.finish('check');
      this.setStatus(this.mode === 'order'
        ? 'All in order! 🎉 Press "See it to scale" to see how far apart they really are.'
        : 'All correct! 🎉', 'good');
    } else if (empty) {
      this.setStatus(empty + (empty === 1 ? ' event has' : ' events have') + ' not been placed yet.', '');
    } else {
      this.setStatus('Move the events marked in red, then check again.', '');
    }
  };

  Timeline.prototype.showAnswer = function () {
    var self = this;
    this.clearSelection();
    this.events.forEach(function (ev) {
      if (ev.given) return;
      var c = self.cards[ev.id];
      var t = (self.mode === 'match' && self.cfg.targets === 'eras') ? self.zones[self.homeOf(ev)[0]] : self.slotList[ev.id];
      if (!t) return;
      self.put(c, t);
      c.classList.remove('tl-ok', 'tl-bad', 'tl-date-hidden');
      c.classList.add('tl-revealed');
    });
    this.targets().forEach(function (t) { t.classList.remove('tl-ok', 'tl-bad'); });
    this.answerShown = true;
    this.setScore('', '');
    this.setStatus('This is the right answer. Press Start again to have another go.', '');
    this.finish('answer');
  };

  Timeline.prototype.finish = function (how) {
    this.finished = true;
    this.el.classList.add('tl-finished');
    if (this.bCheck) this.bCheck.disabled = true;
    if (this.bAnswer) this.bAnswer.disabled = true;
    if (this.bTimeline) this.bTimeline.hidden = false;
    var self = this;
    this.events.forEach(function (ev) { self.cards[ev.id].classList.add('tl-locked'); });
    try {
      this.el.dispatchEvent(new CustomEvent('activitygroup:complete', { bubbles: true, detail: { how: how } }));
    } catch (e) { /* old browsers */ }
  };

  Timeline.prototype.updateButtons = function () {
    if (this.finished || !this.bCheck) return;
    var placed = 0, self = this;
    this.events.forEach(function (ev) {
      var t = self.containerOf(self.cards[ev.id]);
      if (!ev.given && t && t !== self.bank) placed++;
    });
    this.bCheck.disabled = placed === 0;
  };

  Timeline.prototype.setScore = function (text, cls) {
    if (!this.score) return;
    this.score.textContent = text;
    this.score.className = 'tl-score' + (cls ? ' ' + cls : '');
  };

  Timeline.prototype.setStatus = function (text, kind) {
    this.status.textContent = text;
    this.status.className = 'tl-status' + (kind ? ' tl-status-' + kind : '');
  };

  /* ------------------------------------------------- the to-scale reveal */

  Timeline.prototype.toggleRevealTimeline = function () {
    var w = this.revealWrap;
    if (!this.revealView) {
      var self = this;
      var v = this.revealView = { scale: this.cfg.deep && this.cfg.scales.indexOf('log') >= 0 ? 'log' : 'proportional' };
      var bar = el('div', 'tl-toolbar tl-reveal-bar');
      bar.appendChild(el('span', 'tl-reveal-title', 'The same events on a timeline'));
      bar.appendChild(el('span', 'tl-spacer'));
      this.addScaleButtons(bar, v);
      w.appendChild(bar);
      v.stage = el('div', 'tl-stage');
      v.canvas = el('div', 'tl-canvas');
      v.deco = el('div', 'tl-deco');
      v.canvas.appendChild(v.deco);
      v.stage.appendChild(v.canvas);
      w.appendChild(v.stage);
      v.cards = {};
      this.events.forEach(function (ev) {
        var c = self.makeCard(ev);
        v.cards[ev.id] = c;
        v.canvas.appendChild(c);
      });
    }
    w.hidden = !w.hidden;
    this.bTimeline.textContent = w.hidden ? '📏 See it to scale' : '📏 Hide timeline';
    if (!w.hidden) {
      this.layoutReveal();
      w.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  };

  Timeline.prototype.layoutReveal = function () {
    var v = this.revealView;
    var save = this.showGaps;
    this.showGaps = true;
    this.layoutBoxes(v.stage, v.canvas, v.deco, v.cards, this.ch, v.scale, false);
    this.showGaps = save;
  };

  /* ------------------------------------------------------- drag and drop */

  Timeline.prototype.dragSetup = function () {
    var self = this, root_ = this.el;
    var drag = null;

    function findTarget(x, y) {
      var hit = document.elementFromPoint(x, y);
      while (hit && hit !== root_ && !(hit.hasAttribute && hit.hasAttribute('data-drop'))) hit = hit.parentNode;
      return hit && hit !== root_ && root_.contains(hit) ? hit : null;
    }
    function clearOver() {
      var o = root_.querySelectorAll('.tl-over');
      for (var i = 0; i < o.length; i++) o[i].classList.remove('tl-over');
    }

    root_.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      var card = e.target.closest && e.target.closest('.tl-card');
      if (!card || !root_.contains(card) || card.classList.contains('tl-locked')) return;
      if (self.revealWrap && self.revealWrap.contains(card)) return;
      drag = { card: card, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    });
    root_.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (dx * dx + dy * dy < 36) return;
        drag.moved = true;
        self.clearSelection();
        var r = drag.card.getBoundingClientRect();
        drag.offX = drag.x - r.left; drag.offY = drag.y - r.top;
        var g = drag.ghost = drag.card.cloneNode(true);
        g.classList.add('tl-ghost');
        g.classList.remove('tl-ok', 'tl-bad');
        g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
        root_.appendChild(g);
        drag.card.classList.add('tl-dragging');
        try { root_.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      e.preventDefault();
      drag.ghost.style.left = (e.clientX - drag.offX) + 'px';
      drag.ghost.style.top = (e.clientY - drag.offY) + 'px';
      clearOver();
      var t = findTarget(e.clientX, e.clientY);
      if (t && self.canDrop(drag.card, t)) t.classList.add('tl-over');
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag;
      drag = null;
      clearOver();
      if (!d.moved) return;                    // a click: handled below
      d.ghost.remove();
      d.card.classList.remove('tl-dragging');
      if (e.type === 'pointercancel') return;
      var t = findTarget(e.clientX, e.clientY);
      if (t && self.canDrop(d.card, t)) self.moveCard(d.card, t);
      d.card._justDragged = true;
      setTimeout(function () { d.card._justDragged = false; }, 0);
    }
    root_.addEventListener('pointerup', end);
    root_.addEventListener('pointercancel', end);

    // Click / keyboard: pick a card up, then click where it should go.
    root_.addEventListener('click', function (e) {
      if (self.revealWrap && self.revealWrap.contains(e.target)) return;
      var card = e.target.closest && e.target.closest('.tl-card');
      if (card && root_.contains(card)) {
        if (card._justDragged) return;
        if (card.classList.contains('tl-locked')) return;
        var sel = self.selected;
        if (sel && sel !== card) {
          var t = self.containerOf(card);
          if (t && t !== self.bank && self.canDrop(sel, t)) { self.moveCard(sel, t); return; }
        }
        self.toggleSelect(card);
        return;
      }
      var target = e.target.closest && e.target.closest('[data-drop]');
      if (target && root_.contains(target) && self.selected && self.canDrop(self.selected, target)) {
        self.moveCard(self.selected, target);
      }
    });
    root_.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (t.classList && (t.classList.contains('tl-card') || t.hasAttribute('data-drop'))) {
        e.preventDefault();
        t.click();
      }
    });
  };

  Timeline.prototype.canDrop = function (card, target) {
    if (this.finished) return false;
    if (target.getAttribute('data-drop') === 'slot') {
      var occ = this.cardIn(target);
      if (occ && occ !== card && occ.classList.contains('tl-locked')) return false;
    }
    return true;
  };

  Timeline.prototype.moveCard = function (card, target) {
    var from = this.containerOf(card);
    if (from === target) { this.clearSelection(); return; }
    if (target.getAttribute('data-drop') === 'slot') {
      var occ = this.cardIn(target);
      if (occ && occ !== card) {
        // swap: the card already there goes where this one came from
        if (from && from.getAttribute('data-drop') === 'slot') this.put(occ, from);
        else this.bank.appendChild(occ);
        this.unmark(occ);
      }
    }
    this.put(card, target);
    this.unmark(card);
    if (from) from.classList.remove('tl-ok', 'tl-bad');
    target.classList.remove('tl-ok', 'tl-bad');
    this.clearSelection();
    this.setScore('', '');
    this.setStatus('', '');
    this.updateButtons();
  };

  Timeline.prototype.unmark = function (card) {
    card.classList.remove('tl-ok', 'tl-bad');
    var ev = this.events[Number(card.getAttribute('data-id'))];
    if (!ev.given) card.classList.add('tl-date-hidden');
  };

  Timeline.prototype.toggleSelect = function (card) {
    if (this.selected === card) { this.clearSelection(); return; }
    this.clearSelection();
    this.selected = card;
    card.classList.add('tl-picked');
    this.el.classList.add('tl-has-picked');
  };

  Timeline.prototype.clearSelection = function () {
    if (this.selected) this.selected.classList.remove('tl-picked');
    this.selected = null;
    this.el.classList.remove('tl-has-picked');
  };

  /* ------------------------------------------------------- full screen */

  Timeline.prototype.toggleFullscreen = function () {
    if (document.fullscreenElement === this.el) document.exitFullscreen();
    else if (this.el.requestFullscreen) this.el.requestFullscreen();
  };

  /* ============================================================= printing
   * Two printed versions are built: a worksheet (blank axis or boxes and a
   * lettered, shuffled event bank) and an answer sheet (the timeline with
   * the events in place, and the answers).
   * ===================================================================== */

  var PRINT_WIDTH = 680;

  Timeline.prototype.buildPrint = function () {
    var p = this.printBox = el('div', 'tl-print');
    p.setAttribute('aria-hidden', 'true');
    this.el.appendChild(p);
    var cfg = this.cfg, self = this;

    // The event bank: lettered, in a fixed shuffled order, so every printout
    // of this worksheet has the same letters.
    var rand = seededRandom(this.seed);
    var loose = this.events.filter(function (ev) { return !ev.given; });
    var ordered = function (list) {
      for (var i = 1; i < list.length; i++) if (list[i].year < list[i - 1].year) return false;
      return true;
    };
    var bankOrder = shuffleOut(loose, ordered, rand);
    this.letters = {};
    bankOrder.forEach(function (ev, i) { self.letters[ev.id] = letter(i); });

    var ws = el('div', 'tl-print-ws');
    var ans = el('div', 'tl-print-ans');
    p.appendChild(ws);
    p.appendChild(ans);

    var kind = cfg.worksheet;
    if (kind === 'match' && this.mode === 'match' && cfg.targets === 'eras') kind = 'eras';

    // worksheet
    ws.appendChild(el('div', 'tl-p-title', cfg.title || 'Timeline'));
    ws.appendChild(el('div', 'tl-p-name', 'Name: ______________________________   Date: ____________'));
    var instr = {
      order: 'Write the letter of each event in the boxes, in order from ' + cfg.startLabel.toLowerCase() +
        ' to ' + cfg.endLabel.toLowerCase() + '.',
      match: 'Write the letter of each event in the box under its date.',
      eras: 'Write the letter of each event in the era when it happened.'
    }[kind];
    ws.appendChild(el('div', 'tl-p-instr', instr));
    if (kind === 'order') ws.appendChild(this.printOrderBoxes(false));
    else if (kind === 'eras') ws.appendChild(this.printEraTable(false));
    else ws.appendChild(this.printAxis(function (ev) {
      return ev.given ? self.printCell(ev, true) : el('div', 'tl-p-blank');
    }, true, cfg.scale === 'even' ? 'even' : cfg.scale));
    ws.appendChild(this.printBank(bankOrder));

    // answers
    ans.appendChild(el('div', 'tl-p-title', (cfg.title || 'Timeline') + (this.mode === 'explore' ? '' : ' – answers')));
    ans.appendChild(this.printAxis(function (ev) { return self.printCell(ev, true); }, false,
      this.mode === 'explore' ? cfg.scale : (cfg.deep && cfg.scales.indexOf('log') >= 0 ? 'log' : 'proportional')));
    {
      var key = el('div', 'tl-p-key');
      var parts = this.events.filter(function (ev) { return !ev.given; }).map(function (ev, i) {
        return (kind === 'order' ? (ev.id + 1) + ': ' : '') + self.letters[ev.id] + ' – ' + plainText(ev.title) + ' (' + ev.label + ')';
      });
      key.appendChild(el('strong', '', 'Worksheet answers: '));
      key.appendChild(document.createTextNode(parts.join(';  ')));
      ans.appendChild(key);
    }
    var list = el('ol', 'tl-p-list');
    this.events.forEach(function (ev) {
      var li = el('li');
      li.appendChild(el('strong', '', ev.label + ' – '));
      var t = el('span'); t.innerHTML = richText(ev.title) + (ev.desc ? ': ' + richText(ev.desc) : '');
      li.appendChild(t);
      list.appendChild(li);
    });
    ans.appendChild(list);
  };

  Timeline.prototype.printCell = function (ev, withDate) {
    var c = el('div', 'tl-p-cell');
    if (withDate) c.appendChild(el('div', 'tl-p-cell-date', ev.label));
    var t = el('div', 'tl-p-cell-title'); t.innerHTML = richText(ev.title);
    c.appendChild(t);
    return c;
  };

  // The axis at a fixed print width, with a box per event made by cellFn.
  Timeline.prototype.printAxis = function (cellFn, dateHeads, scale) {
    var self = this, boxH = dateHeads ? 64 : 50;
    var save = this.cw;
    this.cw = Math.min(this.cw, 120);
    var L = this.layout({ width: PRINT_WIDTH, scale: scale || 'proportional', boxH: boxH, tracks: false, gaps: false });
    var canvas = el('div', 'tl-p-axis');
    canvas.style.width = L.width + 'px';
    canvas.style.height = L.height + 'px';
    var deco = el('div', 'tl-deco');
    canvas.appendChild(deco);
    this.drawDeco(deco, L, { hideDots: true });
    this.events.forEach(function (ev) {
      var it = L.items[ev.id];
      var box = el('div', 'tl-p-box');
      box.style.left = it.left + 'px'; box.style.top = it.top + 'px';
      box.style.width = self.cw + 'px'; box.style.height = boxH + 'px';
      if (dateHeads) box.appendChild(el('div', 'tl-p-box-date', ev.label));
      box.appendChild(cellFn(ev));
      canvas.appendChild(box);
    });
    this.cw = save;
    return canvas;
  };

  Timeline.prototype.printOrderBoxes = function (answers) {
    var self = this, cfg = this.cfg;
    var row = el('div', 'tl-p-seq');
    row.appendChild(el('div', 'tl-p-end', cfg.startLabel));
    this.events.forEach(function (ev, i) {
      if (i) row.appendChild(el('div', 'tl-p-arrow', '→'));
      var b = el('div', 'tl-p-obox');
      b.appendChild(el('div', 'tl-p-onum', String(i + 1)));
      if (ev.given || answers) b.appendChild(self.printCell(ev, true));
      row.appendChild(b);
    });
    row.appendChild(el('div', 'tl-p-end', cfg.endLabel));
    return row;
  };

  Timeline.prototype.printEraTable = function () {
    var self = this;
    var t = el('div', 'tl-p-eras');
    this.eras.forEach(function (er) {
      var col = el('div', 'tl-p-era');
      var h = el('div', 'tl-p-era-head');
      h.style.background = er.colour;
      h.appendChild(el('div', 'tl-p-era-name', er.name));
      h.appendChild(el('div', 'tl-p-era-dates', er.startLabel + ' – ' + er.endLabel));
      col.appendChild(h);
      var body = el('div', 'tl-p-era-body');
      self.events.forEach(function (ev) {
        if (ev.given && self.homeOf(ev)[0] === self.eras.indexOf(er)) body.appendChild(self.printCell(ev, true));
      });
      col.appendChild(body);
      t.appendChild(col);
    });
    return t;
  };

  Timeline.prototype.printBank = function (order) {
    var self = this;
    var wrap = el('div', 'tl-p-bank');
    wrap.appendChild(el('div', 'tl-p-bank-title', 'Events'));
    var grid = el('div', 'tl-p-bank-grid');
    order.forEach(function (ev) {
      var it = el('div', 'tl-p-bank-item');
      it.appendChild(el('span', 'tl-p-letter', self.letters[ev.id]));
      var t = el('span', 'tl-p-bank-text');
      t.innerHTML = '<strong>' + richText(ev.title) + '</strong>' + (ev.desc ? ' – ' + richText(ev.desc) : '');
      it.appendChild(t);
      if (ev.src) {
        var im = el('img', 'tl-p-bank-img'); im.src = ev.src; im.alt = '';
        it.appendChild(im);
      }
      grid.appendChild(it);
    });
    wrap.appendChild(grid);
    return wrap;
  };

  Timeline.prototype.addPrintButton = function (bar) {
    var self = this;
    var wrap = el('div', 'tl-print-menu-wrap');
    var b = this.btn(wrap, '🖨 ▾', 'Print', function (e) {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
    }, 'tl-print-btn');
    var menu = el('div', 'tl-print-menu');
    menu.hidden = true;
    [['ws', '🖨 Worksheet (blank)'], ['ans', '🖨 Timeline with answers']].forEach(function (pair) {
      var item = el('button', 'tl-print-item', pair[1]);
      item.type = 'button';
      item.addEventListener('click', function (e) {
        e.stopPropagation();
        menu.hidden = true;
        self.print(pair[0]);
      });
      menu.appendChild(item);
    });
    wrap.appendChild(menu);
    document.addEventListener('click', function () { menu.hidden = true; });
    bar.appendChild(wrap);
    this.bPrint = b;
  };

  // Print just this widget: it is moved into a host at the top of <body>
  // (everything else is hidden by CSS) and moved back afterwards.
  Timeline.prototype.print = function (which) {
    var w = this.el;
    if (document.body.classList.contains('tl-printing')) return;
    if (document.fullscreenElement) document.exitFullscreen();
    var marker = document.createComment('timeline');
    w.parentNode.insertBefore(marker, w);
    var host = el('div', 'tl-print-host');
    document.body.appendChild(host);
    host.appendChild(w);
    document.body.classList.add('tl-printing');
    w.classList.add(which === 'ans' ? 'tl-print-ans-now' : 'tl-print-ws-now');
    var done = function () {
      marker.parentNode.insertBefore(w, marker);
      marker.remove();
      host.remove();
      document.body.classList.remove('tl-printing');
      w.classList.remove('tl-print-ans-now', 'tl-print-ws-now');
      root.removeEventListener('afterprint', done);
    };
    root.addEventListener('afterprint', done);
    root.print();
  };

  /* ================================================================ start */

  function init() {
    var els = document.querySelectorAll('.tl-widget:not(.tl-ready)');
    for (var i = 0; i < els.length; i++) {
      try { els[i]._timeline = new Timeline(els[i], i); }
      catch (err) { if (root.console) console.error('timeline:', err); }
    }
  }

  root.TimelineWidget = { Timeline: Timeline, fmtGap: fmtGap, fmtAgo: fmtAgo, fmtYear: fmtYear, init: init };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
