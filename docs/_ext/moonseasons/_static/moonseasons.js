/* moonseasons -- seasons and Moon phases, seen from Australia by default.
 *
 * A date slider moves the Earth around the Sun. The model draws:
 *   - the Earth's orbit (Earth's axis always leans the same way in space),
 *   - sunlight on the Earth seen from the side, with the place's latitude,
 *   - the noon Sun at the place (its height, the shadow and how spread out
 *     a beam of sunlight is),
 *   - daylight hours through the year, coloured by season.
 * A second slider moves the Moon around the Earth: the Moon's orbit from
 * above, and the Moon as it looks from the place. From the southern
 * hemisphere the Moon looks upside down compared with the north, so a
 * growing (waxing) Moon is lit on the LEFT.
 *
 * The config comes from moonseasons.py (base64 JSON in data-ms).
 */
(function () {
  'use strict';

  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var SYN = 29.530588853;            // days from new Moon to new Moon
  var AU_MKM = 149.598;              // million km in one astronomical unit
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var PHASES = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
                'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  var SEASON_ORDER = ['summer', 'autumn', 'winter', 'spring'];
  var SEASON_BAND = { summer: '#ffc078', autumn: '#e9c08a', winter: '#a5d8ff', spring: '#b2f2bb' };
  var SEASON_ICON = { summer: '☀️', autumn: '🍂', winter: '❄️', spring: '🌸' };
  var EVENT_LONS = [0, 90, 180, 270];

  /* ------------------------------------------------------------- helpers */
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function scl(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return scl(a, 1 / l); }
  function fmt1(x) { return (Math.round(x * 10) / 10).toFixed(1); }

  function decodeConfig(s) {
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder('utf-8').decode(bytes));
  }

  /* ----------------------------------------------------------- astronomy */
  // Low-precision formulas (good to a fraction of a degree), plenty for a model.
  function jd0(year) { return Date.UTC(year, 0, 1) / 864e5 + 2440587.5; }
  function daysInYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365; }
  function doyOf(y, m, d) {
    if (m === 2 && d === 29 && daysInYear(y) === 365) d = 28;
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5);
  }
  function dateOf(y, doy) { return new Date(Date.UTC(y, 0, 1) + Math.round(doy) * 864e5); }

  function sunAt(jd) {
    var d = jd - 2451545.0;
    var g = (357.529 + 0.98560028 * d) * D2R;
    var q = 280.459 + 0.98564736 * d;
    var L = mod(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g), 360);
    var r = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
    var eps = 23.439 - 0.00000036 * d;
    var dec = Math.asin(Math.sin(eps * D2R) * Math.sin(L * D2R)) * R2D;
    return { L: L, r: r, eps: eps, dec: dec };
  }
  function moonAge(jd) { return mod(jd - 2451550.26, SYN); }       // 2451550.26 = a new Moon (6 Jan 2000)
  function phaseIndex(age) { return Math.floor(age / SYN * 8 + 0.5) % 8; }
  function angDiff(L, T) { return mod(L - T + 180, 360) - 180; }

  function findEvents(y) {
    var n = daysInYear(y), j = jd0(y) + 0.5, out = {}, prev = sunAt(j - 1).L;
    for (var i = 0; i < n; i++) {
      var L = sunAt(j + i).L;
      for (var k = 0; k < 4; k++) {
        var T = EVENT_LONS[k], a = angDiff(prev, T), b = angDiff(L, T);
        if (a < 0 && b >= 0 && b - a < 10) out[T] = Math.max(0, Math.abs(a) < Math.abs(b) ? i - 1 : i);
      }
      prev = L;
    }
    return out;
  }

  // Hours of daylight (Sun's centre 0.833° below the horizon, for refraction).
  function daylight(lat, dec) {
    var c = (Math.sin(-0.833 * D2R) - Math.sin(lat * D2R) * Math.sin(dec * D2R)) /
            (Math.cos(lat * D2R) * Math.cos(dec * D2R));
    if (c >= 1) return 0;
    if (c <= -1) return 24;
    return 2 * Math.acos(c) * R2D / 15;
  }
  function noonAltitude(lat, dec) { return 90 - Math.abs(lat - dec); }

  function eventName(lon, south) {
    var summer = south ? 270 : 90, winter = south ? 90 : 270, autumn = south ? 0 : 180;
    if (lon === summer) return 'Summer solstice';
    if (lon === winter) return 'Winter solstice';
    return lon === autumn ? 'Autumn equinox' : 'Spring equinox';
  }
  function eventNote(lon, south) {
    var n = eventName(lon, south);
    if (n === 'Summer solstice') return 'the longest day of the year';
    if (n === 'Winter solstice') return 'the shortest day of the year';
    return 'day and night are about the same length';
  }

  function seasonRanges(y, south, mode, ev) {
    if (mode === 'astronomical') {
      return south
        ? { summer: [ev[270], ev[0]], autumn: [ev[0], ev[90]], winter: [ev[90], ev[180]], spring: [ev[180], ev[270]] }
        : { spring: [ev[0], ev[90]], summer: [ev[90], ev[180]], autumn: [ev[180], ev[270]], winter: [ev[270], ev[0]] };
    }
    var dec = doyOf(y, 12, 1), mar = doyOf(y, 3, 1), jun = doyOf(y, 6, 1), sep = doyOf(y, 9, 1);
    return south
      ? { summer: [dec, mar], autumn: [mar, jun], winter: [jun, sep], spring: [sep, dec] }
      : { winter: [dec, mar], spring: [mar, jun], summer: [jun, sep], autumn: [sep, dec] };
  }
  function inRange(x, rg) { return rg[0] <= rg[1] ? (x >= rg[0] && x < rg[1]) : (x >= rg[0] || x < rg[1]); }

  /* ----------------------------------------------------- sphere drawing */
  // Draws a lit sphere, pixel by pixel, into a small canvas. cam has three
  // unit vectors: r (screen right), u (screen up), t (towards the viewer).
  function sphereCanvas(rCss, dpr, cam, o) {
    var rp = Math.max(4, Math.round(rCss * dpr)), size = rp * 2;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(size, size), px = img.data;
    var sun = o.sun, axis = o.axis || [0, 0, 1], earth = o.kind === 'earth';
    var lw = Math.max(0.8, 1.1 / rp * R2D) * (o.lineScale || 1);
    var pl = o.lat, tilt = o.tilt == null ? 23.44 : o.tilt;
    for (var y = 0; y < size; y++) {
      var w = -(y + 0.5 - rp) / rp;
      for (var x = 0; x < size; x++) {
        var u = (x + 0.5 - rp) / rp, rr = u * u + w * w;
        if (rr > 1.0) continue;
        var z = Math.sqrt(1 - rr);
        var N = [cam.r[0] * u + cam.u[0] * w + cam.t[0] * z,
                 cam.r[1] * u + cam.u[1] * w + cam.t[1] * z,
                 cam.r[2] * u + cam.u[2] * w + cam.t[2] * z];
        var l = dot(N, sun), day = smooth(-0.07, 0.07, l), cr, cg, cb;
        if (earth) {
          var lat = Math.asin(clamp(dot(N, axis), -1, 1)) * R2D, al = Math.abs(lat);
          if (al > 71) { cr = 232; cg = 240; cb = 248; } else { cr = 38; cg = 104; cb = 178; }
          var mix = 0, lr = 0, lg = 0, lb = 0;
          if (o.lines !== false) {
            if (al < lw) { mix = 0.6; lr = 255; lg = 255; lb = 255; }
            else if (tilt > 0.5 && Math.abs(al - tilt) < lw * 0.75) { mix = 0.55; lr = 255; lg = 226; lb = 110; }
            else if (tilt > 0.5 && Math.abs(al - (90 - tilt)) < lw * 0.75) { mix = 0.55; lr = 170; lg = 220; lb = 255; }
            if (pl != null && Math.abs(lat - pl) < lw * 1.25) { mix = 1; lr = 255; lg = 146; lb = 28; }
          }
          if (mix) { cr += (lr - cr) * mix; cg += (lg - cg) * mix; cb += (lb - cb) * mix; }
          var b = 0.5 + 0.5 * Math.max(l, 0);
          var limb = 0.78 + 0.22 * z;
          cr = (cr * b * day + cr * 0.15 * (1 - day)) * limb;
          cg = (cg * b * day + cg * 0.17 * (1 - day)) * limb;
          cb = (cb * b * day + (cb * 0.22 + 8) * (1 - day)) * limb;
        } else {
          var v = (196 * (0.6 + 0.4 * Math.max(l, 0)) * day + 34 * (1 - day)) * (0.8 + 0.2 * z);
          cr = v; cg = v; cb = v + 4 * (1 - day);
        }
        var i = (y * size + x) * 4;
        px[i] = cr; px[i + 1] = cg; px[i + 2] = cb;
        px[i + 3] = 255 * clamp((1 - Math.sqrt(rr)) * rp + 0.5, 0, 1);
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  // The Moon as it looks from the Earth. Drawn as seen from the northern
  // hemisphere (a waxing Moon lit on the right); for the south the picture is
  // turned upside down when it is drawn.
  /* ---------------------------------------------------- the Moon's face
   * A map of the Moon's near side in selenographic coordinates (latitude,
   * longitude in degrees; east, towards Mare Crisium, is positive) drawn as
   * seen from the northern hemisphere: north up, east on the right.
   * Maria: [lat, lon, radius in degrees, darkness]. Big irregular maria are
   * made of several overlapping blobs. Sizes from their diameters in km
   * (1° on the Moon is about 30 km).
   */
  var MARIA = [
    // Oceanus Procellarum (huge and irregular, west side)
    [12, -57, 20, 1], [26, -52, 16, 1], [0, -48, 13, 1], [-10, -40, 9, 0.95], [38, -60, 12, 1], [18, -70, 10, 0.9],
    // Mare Imbrium and Sinus Iridum
    [33, -16, 18, 1], [39, -25, 11, 1], [44, -31, 5, 0.95],
    [28, 17, 11, 1],                                  // Mare Serenitatis
    [8.5, 31, 13, 1], [3, 24, 7, 1],                  // Mare Tranquillitatis
    [17, 59, 9, 1.05],                                // Mare Crisium
    [-8, 51, 10, 0.95], [-2, 54, 7, 0.95],            // Mare Fecunditatis
    [-15, 35, 5.5, 1],                                // Mare Nectaris
    [-21, -17, 11, 0.95], [-14, -12, 7, 0.9],         // Mare Nubium
    [-10, -23, 6, 0.95],                              // Mare Cognitum
    [-24, -39, 6.5, 1],                               // Mare Humorum
    [7, -31, 8, 0.85],                                // Mare Insularum
    [13, 3.6, 4, 0.9], [2, 1, 3, 0.75],               // Mare Vaporum, Sinus Medii
    // Mare Frigoris, a long thin band in the north
    [55, -45, 5, 0.75], [56, -35, 5, 0.8], [57, -25, 5, 0.8], [57, -15, 5, 0.8], [56, -5, 5, 0.8],
    [56, 5, 5, 0.8], [56, 15, 5, 0.75], [57, 25, 4.5, 0.7], [58, 35, 4, 0.65],
    [57, 81, 4, 0.6], [1, 87, 4.5, 0.6], [13, 86, 3.5, 0.55],                                         // limb maria
    [-38, -60, 4, 0.45]                                // Schickard / Palus region (faint)
  ];
  // Craters with ray systems: [lat, lon, crater radius, ray length, brightness, number of rays]
  var RAYED = [
    [-43.3, -11.2, 1.5, 55, 0.22, 22],    // Tycho
    [9.6, -20.1, 1.6, 22, 0.14, 16],      // Copernicus
    [8.1, -38.0, 0.9, 12, 0.10, 12],      // Kepler
    [23.7, -47.4, 0.7, 6, 0.28, 6],       // Aristarchus (the brightest spot)
    [-8.9, 61.1, 1.2, 10, 0.07, 10],      // Langrenus
    [-2.5, 103, 0, 0, 0, 0]               // (placeholder, beyond the limb)
  ];
  // Dark-floored craters: [lat, lon, radius, darkness]
  var DARK_FLOORS = [[51.6, -9.3, 1.7, 0.75], [-5.2, -68.3, 3.5, 0.8], [-25, 61, 2.6, 0.3]];

  function unitLL(lat, lon) {
    var a = lat * D2R, b = lon * D2R;
    return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
  }
  // Small smooth noise on the sphere (value noise), for ragged edges and texture.
  function hash3(x, y, z) {
    var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return h - Math.floor(h);
  }
  function noise3(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    function L(a, b, t) { return a + (b - a) * t; }
    return L(L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
             L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
  }
  function fbm(p, oct, f) {
    var s = 0, a = 0.5;
    for (var i = 0; i < oct; i++) { s += a * noise3(p[0] * f, p[1] * f, p[2] * f); f *= 2.1; a *= 0.5; }
    return s;
  }

  // Ray directions for each rayed crater (fixed, so the Moon always looks the same).
  var RAY_DIRS = RAYED.map(function (c, k) {
    var out = [];
    for (var i = 0; i < c[5]; i++) {
      var h = hash3(k + 1, i + 7, 3.3);
      out.push([(i + h * 0.8) / c[5] * 2 * Math.PI, 0.05 + hash3(k, i, 9.1) * 0.09, 0.4 + hash3(i, k, 5.7) * 0.8]);
    }
    return out;
  });
  // Random small craters for the highlands' speckled look.
  var SMALL_CRATERS = (function () {
    var out = [], s = 12345;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < 320; i++) {
      var lat = Math.asin(rnd() * 2 - 1) * R2D, lon = rnd() * 200 - 100;
      out.push([unitLL(lat, lon), 0.3 + Math.pow(rnd(), 3) * 2.6, rnd()]);
    }
    return out;
  })();

  // Albedo (0..1) of a point p on the near side.
  function moonAlbedo(p) {
    var tex = fbm(p, 4, 7);                                    // broad mottling
    var grain = noise3(p[0] * 60, p[1] * 60, p[2] * 60);       // fine grain
    // ragged mare edges (sampled on turned axes so the noise grid doesn't show)
    var q = [0.6 * p[0] + 0.64 * p[1] - 0.48 * p[2], -0.8 * p[0] + 0.48 * p[1] - 0.36 * p[2], 0.6 * p[1] + 0.8 * p[2]];
    var edge = (fbm(q, 4, 4.3) - 0.5) * 1.2 + (fbm([q[1], q[2], q[0]], 3, 11) - 0.5) * 0.7;
    // soft union of the mare blobs, so big maria join up smoothly
    var clear = 1;
    for (var k = 0; k < MARIA.length; k++) {
      var m = MARIA[k], c = m.c || (m.c = unitLL(m[0], m[1]));
      var d = Math.acos(clamp(dot(p, c), -1, 1)) * R2D;
      if (d > m[2] * 1.9) continue;
      var de = d + edge * m[2] * 0.9;
      clear *= 1 - m[3] * (1 - smooth(m[2] * 0.62, m[2] * 1.12, de));
    }
    var mare = clamp(1 - clear, 0, 1);
    var a = 0.70 + (tex - 0.5) * 0.16 + (grain - 0.5) * 0.06;                 // highlands
    var am = 0.48 + (tex - 0.5) * 0.10 + (fbm(p, 2, 2.5) - 0.5) * 0.10 + (grain - 0.5) * 0.03;   // maria
    a = a + (am - a) * mare;
    // small craters: bright speckles in the highlands, faint in the maria
    for (var j = 0; j < SMALL_CRATERS.length; j++) {
      var sc = SMALL_CRATERS[j], dd = Math.acos(clamp(dot(p, sc[0]), -1, 1)) * R2D;
      if (dd > sc[1] * 1.3) continue;
      var q = dd / sc[1], wgt = (1 - mare * 0.75) * (0.4 + sc[2] * 0.6);
      a += 0.06 * wgt * (1 - smooth(0.5, 1.3, q)) - 0.025 * wgt * (1 - smooth(0, 0.6, q));
    }
    for (var f = 0; f < DARK_FLOORS.length; f++) {
      var df = DARK_FLOORS[f], cf = df.c || (df.c = unitLL(df[0], df[1]));
      var dd2 = Math.acos(clamp(dot(p, cf), -1, 1)) * R2D;
      if (dd2 < df[2] * 1.4) a += (0.36 - a) * df[3] * (1 - smooth(df[2] * 0.7, df[2] * 1.2, dd2));
    }
    // bright young craters and their faint rays
    for (var r = 0; r < RAYED.length; r++) {
      var cr = RAYED[r];
      if (!cr[3]) continue;
      var cc = cr.c || (cr.c = unitLL(cr[0], cr[1]));
      var dr = Math.acos(clamp(dot(p, cc), -1, 1)) * R2D;
      if (dr > cr[3]) continue;
      a += cr[4] * 1.3 * (1 - smooth(cr[2] * 0.3, cr[2] * 2.6, dr));          // bright crater and halo
      if (dr > cr[2] * 0.8) {
        var e1 = norm(cross([0, 1, 0], cc)), e2 = cross(cc, e1);
        var az = Math.atan2(dot(p, e2), dot(p, e1)), ray = 0, dirs = RAY_DIRS[r];
        for (var i = 0; i < dirs.length; i++) {
          var dz = Math.abs(mod(az - dirs[i][0] + Math.PI, 2 * Math.PI) - Math.PI);
          var wdt = dirs[i][1] * (1 + 0.5 * dr / cr[3]) + 0.4 / Math.max(dr, 1);
          if (dr < cr[3] * dirs[i][2]) ray = Math.max(ray, Math.exp(-dz * dz / (wdt * wdt)) * (1 - dr / (cr[3] * dirs[i][2])));
        }
        a += cr[4] * ray * (0.4 + 0.6 * noise3(p[0] * 35, p[1] * 35, p[2] * 35));
      }
    }
    return clamp(a, 0.15, 1.1);
  }

  // The Moon's surface (albedo of each pixel) only depends on the size,
  // so it is worked out once per size and kept. Also keeps each pixel's
  // mare amount for a slightly bluer tint in the maria.
  var moonSurfaceCache = {};
  function moonSurface(rp) {
    if (moonSurfaceCache[rp]) return moonSurfaceCache[rp];
    var size = rp * 2, out = new Float32Array(size * size);
    for (var y = 0; y < size; y++) {
      var w = -(y + 0.5 - rp) / rp;
      for (var x = 0; x < size; x++) {
        var u = (x + 0.5 - rp) / rp, rr = u * u + w * w;
        if (rr > 1) continue;
        out[y * size + x] = moonAlbedo([u, w, Math.sqrt(1 - rr)]);
      }
    }
    var keys = Object.keys(moonSurfaceCache);
    if (keys.length > 12) delete moonSurfaceCache[keys[0]];
    moonSurfaceCache[rp] = out;
    return out;
  }

  function moonDiscCanvas(rCss, dpr, age) {
    var rp = Math.max(4, Math.round(rCss * dpr)), size = rp * 2;
    var cv = document.createElement('canvas');
    cv.width = cv.height = size;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(size, size), px = img.data;
    var lam = age / SYN * 2 * Math.PI, L = [Math.sin(lam), 0, -Math.cos(lam)];
    var surf = moonSurface(rp);
    for (var y = 0; y < size; y++) {
      var w = -(y + 0.5 - rp) / rp;
      for (var x = 0; x < size; x++) {
        var u = (x + 0.5 - rp) / rp, rr = u * u + w * w;
        if (rr > 1) continue;
        var z = Math.sqrt(1 - rr), mu0 = u * L[0] + z * L[2];
        var alb = surf[y * size + x];
        // Lommel-Seeliger lighting: the full Moon looks evenly bright right
        // to its edge, and the light fades gently towards the terminator.
        var ls = mu0 > 0 ? 2 * mu0 / (mu0 + z + 1e-6) : 0;
        var lit = smooth(-0.02, 0.06, mu0);
        var v = 240 * alb * Math.min(ls, 1.1) * lit;
        var shine = (7 + 11 * alb) * (1 - lit);                // faint earthshine on the dark part
        var blue = alb < 0.5 ? 6 : 0;
        var i = (y * size + x) * 4;
        px[i] = v * 1.0 + shine * 0.9;
        px[i + 1] = v * 0.98 + shine * 0.95;
        px[i + 2] = v * 0.93 + blue * (v / 255) + shine * 1.15;
        px[i + 3] = 255 * clamp((1 - Math.sqrt(rr)) * rp + 0.5, 0, 1);
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  function drawSprite(ctx, sprite, cx, cy, r, rotate) {
    ctx.save();
    ctx.translate(cx, cy);
    if (rotate) ctx.rotate(Math.PI);
    ctx.drawImage(sprite, -r, -r, 2 * r, 2 * r);
    ctx.restore();
  }

  function arrow(ctx, x1, y1, x2, y2, head) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var a = Math.atan2(y2 - y1, x2 - x1), h = head || 7;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
    ctx.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fill();
  }

  function label(ctx, text, x, y, opt) {
    opt = opt || {};
    ctx.font = (opt.bold ? '600 ' : '') + (opt.size || 12) + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = opt.align || 'center';
    ctx.textBaseline = opt.base || 'middle';
    if (opt.pill) {
      var wdt = ctx.measureText(text).width, pad = 4, h = (opt.size || 12) + 6;
      var x0 = opt.align === 'left' ? x - pad : opt.align === 'right' ? x - wdt - pad : x - wdt / 2 - pad;
      ctx.fillStyle = opt.pill;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x0, y - h / 2, wdt + 2 * pad, h, 4); else ctx.rect(x0, y - h / 2, wdt + 2 * pad, h);
      ctx.fill();
    }
    ctx.fillStyle = opt.colour || '#fff';
    ctx.fillText(text, x, y);
  }

  function stars(ctx, w, h, seed) {
    var s = seed || 7;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < w * h / 1400; i++) {
      ctx.globalAlpha = 0.25 + rnd() * 0.6;
      ctx.fillStyle = '#fff';
      var r = rnd() < 0.9 ? 0.7 : 1.3;
      ctx.fillRect(rnd() * w, rnd() * h, r, r);
    }
    ctx.globalAlpha = 1;
  }

  function sunDisc(ctx, x, y, r, print) {
    var g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.1);
    g.addColorStop(0, 'rgba(255,236,150,' + (print ? 0.5 : 0.9) + ')');
    g.addColorStop(0.45, 'rgba(255,190,60,' + (print ? 0.18 : 0.35) + ')');
    g.addColorStop(1, 'rgba(255,170,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, 2 * Math.PI); ctx.fill();
    var g2 = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g2.addColorStop(0, '#fffbe0'); g2.addColorStop(0.6, '#ffd43b'); g2.addColorStop(1, '#f59f00');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    if (print) { ctx.strokeStyle = '#c77700'; ctx.lineWidth = 1; ctx.stroke(); }
  }

  /* ======================================================== the widget */
  function MoonSeasons(root, cfg) {
    this.el = root;
    this.cfg = cfg;
    this.view = cfg.view || 'all';
    this.showSeasons = this.view !== 'moon';
    this.showMoon = this.view !== 'seasons';
    this.hide = {};
    (cfg.hide || []).forEach(function (h) { this.hide[h] = true; }, this);
    var now = new Date();
    this.year = cfg.year || now.getFullYear();
    this.n = daysInYear(this.year);
    this.events = findEvents(this.year);
    this.place = { name: cfg.place.name, lat: cfg.place.lat };
    this.linked = !!cfg.linked && this.showSeasons && this.showMoon;
    this.tasks = (cfg.tasks || []).map(function (t) { return { t: t, state: '' }; });
    this.current = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dirty = { day: true, moon: true, sky: true };
    this.visible = !window.IntersectionObserver;   // drawn when it comes into view
    this.needFull = true;
    this.tilt = 23.44;                     // the Earth's axial tilt (changeable with :tilt:)
    this.skyTime = 21;                     // sky clock: hours of Sun time
    this.mystery = cfg.mystery || null;
    this.solved = false;
    this.computeYear();

    // Starting day and Moon.
    var doy = cfg.startDay ? this.targetDay(cfg.startDay)
      : doyOf(this.year, now.getMonth() + 1, now.getDate());
    this.doy = clamp(Math.round(doy), 0, this.n - 1);
    if (cfg.startMoon && cfg.startMoon.age != null) this.age = cfg.startMoon.age;
    else if (cfg.startMoon && cfg.startMoon.phase != null) this.age = cfg.startMoon.phase * SYN / 8;
    else this.age = moonAge(this.jd(this.doy));

    this.build();
    this.update();
    root.classList.add('ms-ready');
  }

  var P = MoonSeasons.prototype;

  P.jd = function (doy) { return jd0(this.year) + doy + 0.5; };
  // Where the Sun is overhead (its declination) for a solar longitude L.
  P.decOf = function (L, tilt) {
    var t = tilt == null ? this.tilt : tilt;
    return Math.asin(Math.sin(t * D2R) * Math.sin(L * D2R)) * R2D;
  };
  // The place's name as shown to students (hidden in a mystery).
  P.placeLabel = function () { return this.mystery && !this.solved ? 'the mystery place' : this.place.name; };
  P.south = function () { return this.place.lat < 0 || (this.place.lat === 0 && this.cfg.south !== false); };

  // Season ranges and the yearly curves depend on the place and year.
  P.computeYear = function () {
    var south = this.south();
    this.seasons = seasonRanges(this.year, south, this.cfg.seasons, this.events);
    this.dayLen = [];
    this.Lday = [];
    var rMin = 9, rMax = 0;
    this.peri = 0; this.aph = 0;
    for (var i = 0; i < this.n; i++) {
      var s = sunAt(this.jd(i));
      this.dayLen.push(daylight(this.place.lat, this.decOf(s.L)));
      this.Lday.push(s.L);
      if (s.r < rMin) { rMin = s.r; this.peri = i; }
      if (s.r > rMax) { rMax = s.r; this.aph = i; }
    }
  };
  P.seasonOf = function (doy) {
    for (var k in this.seasons) if (inRange(doy, this.seasons[k])) return k;
    return 'summer';
  };
  P.seasonMiddle = function (name) {
    var rg = this.seasons[name], s = rg[0], e = rg[1];
    if (e <= s) e += this.n;
    return Math.round(mod((s + e) / 2, this.n));
  };

  // The day of the year a target refers to (for starting days and answers).
  P.targetDay = function (t) {
    if (t.kind === 'event') return this.events[t.lon];
    if (t.kind === 'date') return doyOf(this.year, t.m, t.d);
    if (t.kind === 'month') return doyOf(this.year, t.m, 15);
    if (t.kind === 'season') return this.seasonMiddle(t.season);
    return this.doy;
  };

  /* ---------------------------------------------------------- building */
  P.build = function () {
    var self = this, cfg = this.cfg, root = this.el;
    var screen = this.screen = el('div', 'ms-screen');

    if (cfg.title) screen.appendChild(el('div', 'ms-title', cfg.title));

    // Toolbar
    var bar = el('div', 'ms-toolbar');
    if (this.showSeasons) {
      this.btnToday = el('button', 'ms-btn', 'Today');
      this.btnToday.type = 'button';
      this.btnToday.title = 'Jump to today\'s date';
      this.btnToday.addEventListener('click', function () {
        var now = new Date();
        self.stopPlay();
        var d = doyOf(self.year, now.getMonth() + 1, now.getDate());
        self.setDay(d);
        // The Moon for the date shown (today, unless :year: is another year).
        if (!self.linked && self.showMoon) self.setAge(moonAge(self.jd(d)));
      });
      bar.appendChild(this.btnToday);
    }
    if ((cfg.places || []).length) {
      var lab = el('label', 'ms-place');
      lab.appendChild(el('span', null, 'Place '));
      var sel = this.placeSel = el('select', 'ms-select');
      cfg.places.forEach(function (p, i) {
        var o = el('option', null, p.name + ' (' + Math.abs(p.lat).toFixed(1) + '° ' + (p.lat < 0 ? 'S' : 'N') + ')');
        o.value = String(i);
        if (p.name === self.place.name) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        var p = cfg.places[+sel.value];
        self.place = { name: p.name, lat: p.lat };
        self.computeYear();
        self.renderTicks();
        self.dirty.day = self.dirty.moon = true;
        self.update();
      });
      lab.appendChild(sel);
      bar.appendChild(lab);
      var hasBoth = cfg.places.some(function (p) { return p.lat < 0; }) && cfg.places.some(function (p) { return p.lat > 0; });
      if (hasBoth) {
        var sw = el('button', 'ms-btn', '⇄ Other hemisphere');
        sw.type = 'button';
        sw.title = 'Same date, a place about the same distance from the equator in the other hemisphere';
        sw.addEventListener('click', function () {
          var cur = self.place, back = self.swapBack;
          var target;
          if (back && self.swapTo && self.swapTo.name === cur.name) target = back;
          else {
            var best = null, bd = 1e9;
            cfg.places.forEach(function (p) {
              if ((p.lat < 0) === (cur.lat < 0)) return;
              var d = Math.abs(Math.abs(p.lat) - Math.abs(cur.lat));
              if (d < bd) { bd = d; best = p; }
            });
            target = best;
            self.swapBack = { name: cur.name, lat: cur.lat };
            self.swapTo = best;
          }
          if (!target) return;
          cfg.places.forEach(function (p, i) { if (p.name === target.name) sel.value = String(i); });
          sel.dispatchEvent(new Event('change'));
        });
        bar.appendChild(sw);
      }
    }
    if (this.showSeasons && this.showMoon) {
      var lk = el('label', 'ms-check');
      var cb = this.linkBox = el('input');
      cb.type = 'checkbox';
      cb.checked = this.linked;
      cb.addEventListener('change', function () {
        self.linked = cb.checked;
        if (self.linked) self.age = moonAge(self.jd(self.doy));
        self.update();
      });
      lk.appendChild(cb);
      lk.appendChild(el('span', null, ' Moon follows the calendar'));
      lk.title = 'When ticked, moving the date also moves the Moon, as in the real sky';
      bar.appendChild(lk);
    }
    if (this.showSeasons) {
      var pin = this.btnPin = el('button', 'ms-btn', '📌 Pin this day');
      pin.type = 'button';
      pin.title = 'Keep this day and place to compare with another';
      pin.addEventListener('click', function () {
        if (self.pin) self.pin = null;
        else self.pin = { doy: self.doy, place: { name: self.place.name, lat: self.place.lat }, tilt: self.tilt,
                          label: self.placeLabel() };
        pin.textContent = self.pin ? '📌 Unpin' : '📌 Pin this day';
        pin.classList.toggle('ms-on', !!self.pin);
        self.dirty.day = true;
        self.update();
      });
      bar.appendChild(pin);
    }
    bar.appendChild(el('span', 'ms-spacer'));
    bar.appendChild(this.buildPrintMenu());
    var fs = el('button', 'ms-btn ms-icon', '⛶');
    fs.type = 'button';
    fs.title = 'Full screen';
    fs.setAttribute('aria-label', 'Full screen');
    fs.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (root.requestFullscreen) root.requestFullscreen();
    });
    bar.appendChild(fs);
    screen.appendChild(bar);

    // Seasons
    if (this.showSeasons) {
      var ds = el('div', 'ms-slider-block');
      var row = el('div', 'ms-slider-row');
      this.btnPlayDay = this.playButton(function () { self.togglePlay('day'); }, 'Play the year');
      row.appendChild(this.btnPlayDay);
      var lbl = el('label', 'ms-slider-label');
      row.appendChild(this.stepButtons('day', 'day'));
      lbl.appendChild(el('span', 'ms-slider-name', 'Date'));
      this.dayText = el('span', 'ms-slider-value');
      lbl.appendChild(this.dayText);
      row.appendChild(lbl);
      ds.appendChild(row);
      var wrap = el('div', 'ms-range-wrap');
      this.ticksDay = el('div', 'ms-ticks');
      wrap.appendChild(this.ticksDay);
      var r = this.rangeDay = el('input', 'ms-range ms-range-day');
      r.type = 'range'; r.min = 0; r.max = this.n - 1; r.step = 1;
      r.setAttribute('aria-label', 'Date (moves the Earth around the Sun)');
      r.addEventListener('input', function () { self.stopPlay(); self.setDay(+r.value); });
      wrap.appendChild(r);
      var months = el('div', 'ms-months');
      for (var m = 0; m < 12; m++) {
        var sp = el('span', null, MONTHS[m].slice(0, 3));
        sp.style.left = ((doyOf(this.year, m + 1, 15)) / (this.n - 1) * 100) + '%';
        months.appendChild(sp);
      }
      wrap.appendChild(months);
      ds.appendChild(wrap);
      if (cfg.tilt) ds.appendChild(this.buildTilt());
      screen.appendChild(ds);

      var g = el('div', 'ms-grid');
      this.cvOrbit = this.panel(g, 'Earth\'s orbit around the Sun', 'ms-wide',
        'Seen from above and to one side (not to scale). The Earth\'s axis always leans the same way in space. ' +
        'Drag the Earth around its orbit to change the date.');
      this.bindOrbit();
      this.cvSide = this.panel(g, 'Sunlight on the Earth', '', this.mystery
        ? 'Side view, with sunlight from the left. (The place\'s latitude is hidden until the mystery is solved.)'
        : 'Side view, with sunlight from the left. Orange line: ' + '<span class="ms-place-name"></span>' + '\'s latitude.');
      this.cvNoon = this.panel(g, 'The noon Sun in <span class="ms-place-name"></span>', '',
        'The higher the Sun, the shorter the shadow and the more concentrated the sunlight.');
      var info = el('div', 'ms-panel ms-info');
      this.infoBox = info;
      g.appendChild(info);
      if (!this.hide.daylight) {
        this.cvStrip = this.panel(g, 'Daylight in <span class="ms-place-name"></span> through the year', 'ms-wide',
          'Click or drag on the graph to change the date.');
        this.bindStrip();
      }
      screen.appendChild(g);
      this.renderTicks();
    }

    // Moon
    if (this.showMoon) {
      var ms = el('div', 'ms-slider-block');
      var row2 = el('div', 'ms-slider-row');
      this.btnPlayMoon = this.playButton(function () { self.togglePlay('moon'); }, 'Play a lunar month');
      row2.appendChild(this.btnPlayMoon);
      var lbl2 = el('label', 'ms-slider-label');
      row2.appendChild(this.stepButtons('moon', 'day'));
      lbl2.appendChild(el('span', 'ms-slider-name', 'Moon'));
      this.moonText = el('span', 'ms-slider-value');
      lbl2.appendChild(this.moonText);
      row2.appendChild(lbl2);
      ms.appendChild(row2);
      var wrap2 = el('div', 'ms-range-wrap');
      var r2 = this.rangeMoon = el('input', 'ms-range ms-range-moon');
      r2.type = 'range'; r2.min = 0; r2.max = SYN; r2.step = 0.1;
      r2.setAttribute('aria-label', 'Days since new Moon (moves the Moon around the Earth)');
      r2.addEventListener('input', function () { self.stopPlay(); self.setAge(+r2.value); });
      wrap2.appendChild(r2);
      this.moonIcons = el('div', 'ms-moon-icons');
      wrap2.appendChild(this.moonIcons);
      ms.appendChild(wrap2);
      screen.appendChild(ms);

      var g2 = el('div', 'ms-grid');
      this.cvMoonOrbit = this.panel(g2, 'The Moon\'s orbit', '',
        'Seen from far above the North Pole (not to scale). The Sun always lights the half of the Moon facing it. ' +
      'Drag the Moon (or click a position) to move it.');
      if (!this.hide.moonview) {
        this.cvMoonView = this.panel(g2, 'The Moon from <span class="ms-place-name"></span>', '', '');
        this.moonCaption = this.cvMoonView.parentNode.querySelector('.ms-caption');
      }
      this.bindMoonOrbit();
      if (cfg.sky) this.buildSky(g2);
      screen.appendChild(g2);
    }
    if (this.mystery) screen.appendChild(this.buildMystery());

    if (this.tasks.length) screen.appendChild(this.buildTasks());

    root.appendChild(screen);
    this.printBox = el('div', 'ms-print');
    root.appendChild(this.printBox);
    root.classList.add(cfg.print === 'worksheet' ? 'ms-print-default-ws'
      : cfg.print === 'answers' ? 'ms-print-default-ans' : 'ms-print-default-view');

    // Redraw when the size changes (window, sidebar, full screen).
    var lastW = 0;
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        var w = root.clientWidth;
        if (Math.abs(w - lastW) > 2) {
          lastW = w;
          self.renderMoonIcons();
          if (self.visible) self.draw(true); else { self.layoutCanvases(); self.needFull = true; }
        }
      }).observe(root);
    }
    // Only draw while the model is on (or near) the screen: a page with many
    // models then loads quickly. Readouts still update while it is off screen.
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var was = self.visible;
          self.visible = e.isIntersecting;
          if (self.visible && (!was || self.needFull)) { self.needFull = false; self.draw(true); }
        });
      }, { rootMargin: '300px 0px' }).observe(root);
    }
    document.addEventListener('fullscreenchange', function () { setTimeout(function () { self.draw(true); }, 50); });
  };

  P.playButton = function (fn, title) {
    var b = el('button', 'ms-btn ms-play', '▶');
    b.type = 'button';
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', fn);
    return b;
  };

  // The axial tilt experiment (:tilt:).
  P.buildTilt = function () {
    var self = this, row = el('div', 'ms-tilt-row');
    var lab = el('label', 'ms-slider-label');
    lab.appendChild(el('span', 'ms-slider-name', 'Axis tilt'));
    var val = this.tiltText = el('span', 'ms-slider-value');
    lab.appendChild(val);
    row.appendChild(lab);
    var r = this.rangeTilt = el('input', 'ms-range ms-range-tilt');
    r.type = 'range'; r.min = 0; r.max = 90; r.step = 0.1; r.value = this.tilt;
    r.setAttribute('aria-label', 'Tilt of the Earth\'s axis in degrees');
    function set(v) { self.setTilt(v); }
    r.addEventListener('input', function () { self.stopPlay(); set(+r.value); });
    var reset = el('button', 'ms-btn', 'Reset to 23.4°');
    reset.type = 'button';
    reset.addEventListener('click', function () { set(23.44); });
    row.appendChild(r);
    row.appendChild(reset);
    val.textContent = '23.4° (the real Earth)';
    return row;
  };

  P.setTilt = function (v) {
    this.tilt = v;
    if (this.rangeTilt) {
      this.rangeTilt.value = v;
      this.tiltText.textContent = fmt1(v) + '°' + (Math.abs(v - 23.44) < 0.05 ? ' (the real Earth)' : '');
    }
    this.computeYear();
    this.renderTicks();
    this.dirty.day = this.dirty.moon = true;
    this.update();
  };

  // ‹ › buttons: one day back or forward (handy on tablets).
  P.stepButtons = function (what) {
    var self = this, wrap = el('span', 'ms-steps');
    [[-1, '‹', 'back'], [1, '›', 'forward']].forEach(function (s) {
      var b = el('button', 'ms-btn ms-step', s[1]);
      b.type = 'button';
      var t = (what === 'day' ? 'Date' : 'Moon') + ': one day ' + s[2];
      b.title = t;
      b.setAttribute('aria-label', t);
      b.addEventListener('click', function () {
        self.stopPlay();
        if (what === 'day') self.setDay(clamp(self.doy + s[0], 0, self.n - 1));
        else self.setAge(self.linked ? self.age + s[0] : mod(self.age + s[0], SYN));
      });
      wrap.appendChild(b);
    });
    return wrap;
  };

  P.panel = function (grid, titleHtml, cls, captionHtml) {
    var p = el('div', 'ms-panel ' + (cls || ''));
    var h = el('div', 'ms-panel-title');
    h.innerHTML = titleHtml;
    p.appendChild(h);
    var cv = el('canvas', 'ms-canvas');
    p.appendChild(cv);
    var c = el('div', 'ms-caption');
    c.innerHTML = captionHtml || '';
    p.appendChild(c);
    grid.appendChild(p);
    return cv;
  };

  // Season colours on the date slider, and solstice/equinox marks above it.
  P.renderTicks = function () {
    if (!this.ticksDay) return;
    var self = this, n = this.n;
    if (this.hide.season || this.tilt < 1) {
      this.rangeDay.style.setProperty('--ms-track', '#ced4da');
    } else {
      // a stop at each change of season (four or five colour blocks)
      var stops = [], prev = this.seasonOf(0), start = 0;
      for (var i = 1; i <= n; i++) {
        var cur = i < n ? this.seasonOf(i) : null;
        if (cur !== prev) {
          var c = SEASON_BAND[prev];
          stops.push(c + ' ' + (start / n * 100).toFixed(2) + '%', c + ' ' + (i / n * 100).toFixed(2) + '%');
          start = i; prev = cur;
        }
      }
      this.rangeDay.style.setProperty('--ms-track', 'linear-gradient(to right,' + stops.join(',') + ')');
    }
    this.ticksDay.innerHTML = '';
    if (this.hide.events) return;
    EVENT_LONS.forEach(function (lon) {
      var d = self.events[lon], t = el('button', 'ms-tick');
      t.type = 'button';
      t.style.left = (d / (n - 1) * 100) + '%';
      var name = eventName(lon, self.south());
      t.title = name + ', ' + self.dateText(d, true);
      t.setAttribute('aria-label', 'Go to the ' + name.toLowerCase() + ', ' + self.dateText(d, true));
      t.textContent = name.split(' ')[0] === 'Summer' || name.split(' ')[0] === 'Winter' ? '◆' : '◇';
      t.addEventListener('click', function () { self.stopPlay(); self.setDay(d); });
      self.ticksDay.appendChild(t);
    });
  };

  P.renderMoonIcons = function () {
    if (!this.moonIcons) return;
    this.moonIcons.innerHTML = '';
    var self = this;
    for (var k = 0; k < 8; k++) {
      var age = k * SYN / 8;
      var cv = el('canvas', 'ms-moon-icon');
      var r = 9;
      cv.width = cv.height = Math.round(2 * r * this.dpr);
      cv.style.width = cv.style.height = 2 * r + 'px';
      cv.style.left = (age / SYN * 100) + '%';
      var ctx = cv.getContext('2d');
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      drawSprite(ctx, moonDiscCanvas(r, this.dpr, age), r, r, r, this.south());
      cv.title = this.hide.phase ? 'Moon' : PHASES[k];
      this.makeButton(cv, (this.hide.phase ? 'Moon position ' + (k + 1) : PHASES[k]), (function (a) {
        return function () { self.stopPlay(); self.setAge(a); };
      })(age));
      this.moonIcons.appendChild(cv);
    }
    var last = this.moonIcons.firstChild.cloneNode(false);
    last.getContext('2d').drawImage(this.moonIcons.firstChild, 0, 0);
    last.style.left = '100%';
    last.tabIndex = -1;
    last.setAttribute('aria-hidden', 'true');
    last.addEventListener('click', function () { self.stopPlay(); self.setAge(SYN); });
    this.moonIcons.appendChild(last);
  };

  // A canvas (or other element) that works like a button, with the keyboard too.
  P.makeButton = function (node, name, fn) {
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', name);
    node.addEventListener('click', fn);
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); }
    });
  };

  P.bindOrbit = function () {
    var self = this, cv = this.cvOrbit, down = false;
    function where(e) {
      var g = self.orbitGeom, b = cv.getBoundingClientRect();
      if (!g) return null;
      var X = (e.clientX - b.left - g.cx) / g.rx, Y = (g.cy - (e.clientY - b.top)) / (g.rx * Math.sin(ALPHA));
      return { r: Math.hypot(X, Y), L: mod(Math.atan2(Y, X) * R2D + 270, 360) };
    }
    function at(e) {
      var w = where(e);
      if (!w) return;
      var best = 0, bd = 1e9;
      for (var i = 0; i < self.n; i++) {
        var d = Math.abs(angDiff(self.Lday[i], w.L));
        if (d < bd) { bd = d; best = i; }
      }
      self.stopPlay();
      self.setDay(best);
    }
    cv.addEventListener('pointerdown', function (e) {
      var w = where(e);
      if (!w || w.r < 0.55 || w.r > 1.5) return;          // only near the orbit
      down = true; cv.setPointerCapture(e.pointerId); at(e);
    });
    cv.addEventListener('pointermove', function (e) { if (down) at(e); });
    cv.addEventListener('pointerup', function () { down = false; });
    cv.style.cursor = 'grab';
  };

  P.bindMoonOrbit = function () {
    var self = this, cv = this.cvMoonOrbit, down = false;
    function at(e) {
      var g = self.moonGeom;
      if (!g) return;
      var b = cv.getBoundingClientRect();
      var x = e.clientX - b.left - g.cx, y = e.clientY - b.top - g.cy;
      var ang = Math.atan2(-y, x);                       // maths angle, anticlockwise
      self.stopPlay();
      self.setAge(mod((ang - Math.PI) / (2 * Math.PI), 1) * SYN);
    }
    cv.addEventListener('pointerdown', function (e) {
      var g = self.moonGeom, b = cv.getBoundingClientRect();
      if (!g) return;
      var r = Math.hypot(e.clientX - b.left - g.cx, e.clientY - b.top - g.cy);
      if (r < g.R * 0.45 || r > g.R * 1.6) return;      // only near the orbit
      down = true; cv.setPointerCapture(e.pointerId); at(e);
    });
    cv.addEventListener('pointermove', function (e) { if (down) at(e); });
    cv.addEventListener('pointerup', function () { down = false; });
    cv.style.cursor = 'grab';
  };

  P.bindStrip = function () {
    var self = this, cv = this.cvStrip, down = false;
    function at(e) {
      var b = cv.getBoundingClientRect(), m = self.stripMargins;
      var x = (e.clientX - b.left - m.l) / (b.width - m.l - m.r);
      self.stopPlay();
      self.setDay(Math.round(clamp(x, 0, 1) * (self.n - 1)));
    }
    cv.addEventListener('pointerdown', function (e) { down = true; cv.setPointerCapture(e.pointerId); at(e); });
    cv.addEventListener('pointermove', function (e) { if (down) at(e); });
    cv.addEventListener('pointerup', function () { down = false; });
    cv.style.cursor = 'pointer';
  };

  /* ---------------------------------------------------------- state */
  P.setDay = function (doy, fromMoon) {
    var old = this.doy;
    this.doy = clamp(Math.round(doy), 0, this.n - 1);
    if (this.linked && !fromMoon) { this.age = moonAge(this.jd(this.doy)); this.dirty.moon = true; }
    if (this.doy !== old) this.dirty.day = true;
    this.update();
  };
  P.setAge = function (age) {
    this.dirty.moon = true;
    if (this.linked) {
      this.dirty.day = true;
      var delta = mod(age - this.age + SYN / 2, SYN) - SYN / 2;
      this.doy = clamp(Math.round(this.doy + delta), 0, this.n - 1);
      this.age = moonAge(this.jd(this.doy));
    } else {
      this.age = clamp(age, 0, SYN);
    }
    this.update();
  };

  P.togglePlay = function (what) {
    if (this.playing === what) { this.stopPlay(); return; }
    this.stopPlay();
    var self = this;
    this.playing = what;
    var btn = what === 'day' ? this.btnPlayDay : what === 'sky' ? this.btnPlaySky : this.btnPlayMoon;
    btn.textContent = '⏸';
    btn.classList.add('ms-on');
    this.timer = setInterval(function () {
      if (what === 'sky') self.setSkyTime(mod(self.skyTime + 0.1, 24));
      else if (what === 'day') self.setDay(self.doy >= self.n - 1 ? 0 : self.doy + 1);
      else if (self.linked) self.setAge(self.age + 1);
      else self.setAge(self.age + 0.1 >= SYN ? 0 : self.age + 0.1);
    }, what === 'day' ? 55 : what === 'sky' ? 40 : (this.linked ? 160 : 40));
  };
  P.stopPlay = function () {
    if (!this.playing) return;
    clearInterval(this.timer);
    [this.btnPlayDay, this.btnPlayMoon, this.btnPlaySky].forEach(function (b) {
      if (b) { b.textContent = '▶'; b.classList.remove('ms-on'); }
    });
    this.playing = null;
  };

  P.dateText = function (doy, short) {
    var d = dateOf(this.year, doy);
    if (short) return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
    return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + this.year;
  };

  P.update = function () {
    var self = this;
    if (this.rangeDay) { this.rangeDay.value = this.doy; this.dayText.textContent = this.dateText(this.doy); }
    if (this.rangeMoon) {
      this.rangeMoon.value = this.age;
      this.moonText.textContent = this.hide.phase ? '' :
        PHASES[phaseIndex(this.age)] + ' · day ' + fmt1(this.age) + ' of 29.5';
    }
    this.el.querySelectorAll('.ms-place-name').forEach(function (s) { s.textContent = self.placeLabel(); });
    if (!this.moonIcons || !this.moonIcons.firstChild || this.iconsSouth !== this.south()) {
      this.iconsSouth = this.south();
      this.renderMoonIcons();
    }
    if (this.infoBox) this.renderInfo();
    if (this.moonCaption) this.renderMoonCaption();
    if (!this.pending && this.visible) {
      this.pending = true;
      requestAnimationFrame(function () { self.pending = false; self.draw(); });
    }
  };

  /* ---------------------------------------------------------- readouts */
  P.facts = function (doy, lat, tilt) {
    var s = sunAt(this.jd(doy));
    if (lat == null) lat = this.place.lat;
    var dec = this.decOf(s.L, tilt);
    return {
      sun: s,
      dec: dec,
      len: daylight(lat, dec),
      alt: noonAltitude(lat, dec),
      season: this.seasonOf(doy),
      theta: (s.L - 270) * D2R      // Earth's position: 0 at the December solstice
    };
  };

  function hoursText(h) {
    if (h >= 24) return '24 hours (the Sun doesn\'t set)';
    if (h <= 0) return '0 hours (the Sun doesn\'t rise)';
    var m = Math.round(h * 60);
    return Math.floor(m / 60) + ' h ' + (m % 60) + ' min';
  }
  function latText(lat, tilt) {
    var a = Math.abs(lat);
    var s = fmt1(a) + '° ' + (lat < 0 ? 'S' : 'N');
    if (a < 0.4) return '0° (the equator)';
    if (a > 23.2 && (tilt == null || Math.abs(tilt - 23.44) < 0.3)) s += lat < 0 ? ' (Tropic of Capricorn)' : ' (Tropic of Cancer)';
    return s;
  }

  P.renderInfo = function () {
    var f = this.facts(this.doy), south = this.south(), box = this.infoBox, h = this.hide, self = this;
    box.innerHTML = '';
    var left = el('div', 'ms-info-main'), right = el('div', 'ms-info-facts');
    box.appendChild(left); box.appendChild(right);
    box = left;
    box.appendChild(el('div', 'ms-info-date', this.dateText(this.doy)));
    var noTilt = this.tilt < 1;
    var badge = el('div', 'ms-season ms-season-' + (h.season || noTilt ? 'hidden' : f.season));
    badge.textContent = h.season ? 'Season in ' + this.placeLabel() + ': ?'
      : noTilt ? 'No seasons: with no tilt, every day of the year is the same'
      : SEASON_ICON[f.season] + ' ' + f.season.charAt(0).toUpperCase() + f.season.slice(1) + ' in ' + this.placeLabel();
    box.appendChild(badge);

    if (!h.events) {
      var near = null, next = null, best = 1e9;
      EVENT_LONS.forEach(function (lon) {
        var d = self.events[lon], gap = mod(d - self.doy, self.n);
        if (gap === 0 || gap === self.n) near = lon;
        if (gap > 0 && gap < best) { best = gap; next = lon; }
      });
      var ev = el('div', 'ms-event');
      if (near != null) {
        ev.innerHTML = '<b>' + eventName(near, south) + '</b>: ' + eventNote(near, south) + '.';
        ev.classList.add('ms-event-now');
      } else {
        ev.textContent = 'Next: ' + eventName(next, south).toLowerCase() + ' in ' + best + ' day' +
          (best === 1 ? '' : 's') + ' (' + this.dateText(this.events[next], true) + ').';
      }
      box.appendChild(ev);
    }

    var dl = el('dl', 'ms-facts');
    function row(k, v) { dl.appendChild(el('dt', null, k)); dl.appendChild(el('dd', null, v)); }
    var pole = south ? 'South Pole' : 'North Pole';
    var towards = south ? f.dec < 0 : f.dec > 0;
    row('Tilt', Math.abs(f.dec) < 3 ? 'Neither pole is tilted towards the Sun.'
      : 'The ' + pole + ' is tilted ' + (towards ? 'towards' : 'away from') + ' the Sun.');
    row('Sun overhead at', h.sun ? '?' : latText(f.dec, this.tilt));
    if (Math.abs(this.tilt - 23.44) > 0.05) row('Axis tilt', fmt1(this.tilt) + '° (the real Earth: 23.4°)');
    row('Daylight', h.daylight ? '?' : hoursText(f.len));
    row('Noon Sun height', h.sun ? '?' : (f.alt > 0 ? fmt1(f.alt) + '° above the horizon' : 'below the horizon'));
    if (!h.distance) {
      var dist = fmt1(f.sun.r * AU_MKM) + ' million km';
      if (Math.abs(this.doy - this.peri) <= 3) dist += ' (closest all year)';
      else if (Math.abs(this.doy - this.aph) <= 3) dist += ' (farthest all year)';
      row('Distance from Sun', dist);
    }
    right.appendChild(dl);
    if (this.pin) right.appendChild(this.compareTable(f));
    var tropics = this.tropicsNote();
    if (tropics) box.appendChild(el('div', 'ms-note ms-tropics', tropics));
    if (!h.distance) {
      box.appendChild(el('div', 'ms-note',
        'The Earth is closest to the Sun in early January, during Australia\'s summer and the north\'s winter. ' +
        'Seasons come from the tilt, not the distance.'));
    }
  };

  // Pinned day against the current day.
  P.compareTable = function (f) {
    var p = this.pin, pf = this.facts(p.doy, p.place.lat, p.tilt), h = this.hide;
    var tbl = el('table', 'ms-compare');
    function tr(cells, head) {
      var r = el('tr');
      cells.forEach(function (c, i) { r.appendChild(el(head || i === 0 ? 'th' : 'td', null, c)); });
      tbl.appendChild(r);
    }
    function hm(x) { var m = Math.round(Math.abs(x) * 60); return (x < 0 ? '−' : '+') + Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; }
    function sp(a) { return a > 0 ? (1 / Math.sin(a * D2R)).toFixed(2) + '×' : '–'; }
    tr(['', '📌 Pinned', 'Now', 'Difference'], true);
    tr(['Day', this.dateText(p.doy, true) + ', ' + p.label, this.dateText(this.doy, true) + ', ' + this.placeLabel(), '']);
    tr(['Daylight', h.daylight ? '?' : hoursText(pf.len).replace(/ \(.*/, ''), h.daylight ? '?' : hoursText(f.len).replace(/ \(.*/, ''),
        h.daylight ? '?' : hm(f.len - pf.len)]);
    tr(['Noon Sun height', h.sun ? '?' : fmt1(Math.max(pf.alt, 0)) + '°', h.sun ? '?' : fmt1(Math.max(f.alt, 0)) + '°',
        h.sun ? '?' : (f.alt - pf.alt >= 0 ? '+' : '−') + fmt1(Math.abs(Math.max(f.alt, 0) - Math.max(pf.alt, 0))) + '°']);
    tr(['Sunlight spread', h.sun ? '?' : sp(pf.alt), h.sun ? '?' : sp(f.alt), '']);
    return tbl;
  };

  // In the tropics the noon Sun is overhead on two days a year.
  P.tropicsNote = function () {
    var lat = this.place.lat;
    if (this.mystery && !this.solved) return '';
    if (Math.abs(lat) >= this.tilt) return '';
    var days = [], prev = this.decOf(this.Lday[this.n - 1]) - lat;
    for (var i = 0; i < this.n; i++) {
      var cur = this.decOf(this.Lday[i]) - lat;
      if ((prev < 0) !== (cur < 0)) days.push(i);
      prev = cur;
    }
    var self = this, when = days.map(function (d) { return self.dateText(d, true); }).join(' and ');
    return this.place.name + ' is in the tropics (between ' + fmt1(this.tilt) + '° N and ' + fmt1(this.tilt) + '° S). Here the noon Sun is directly overhead on two days a year' +
      (when ? ' (about ' + when + ')' : '') + ', not at the solstice. Many places in the tropics have a wet season and ' +
      'a dry season rather than four seasons.';
  };

  var SEEN = [
    'Not seen: the Moon is in the same part of the sky as the Sun.',
    'Seen low in the west after sunset.',
    'Rises around midday, highest at sunset, sets around midnight.',
    'Rises in the afternoon and is seen for most of the evening.',
    'Rises at sunset, highest around midnight, sets at sunrise.',
    'Rises in the mid-evening and is seen late at night and in the morning.',
    'Rises around midnight, highest at sunrise, seen in the morning sky.',
    'Rises before dawn and is seen low in the east before sunrise.'
  ];
  function clock(h) {
    h = Math.round(mod(h, 24));
    var ap = h < 12 || h === 24 ? 'am' : 'pm', hh = h % 12 === 0 ? 12 : h % 12;
    if (h === 12) return 'midday';
    if (h === 0 || h === 24) return 'midnight';
    return hh + ' ' + ap;
  }

  P.renderMoonCaption = function () {
    var idx = phaseIndex(this.age), lit = (1 - Math.cos(this.age / SYN * 2 * Math.PI)) / 2;
    var cap = this.moonCaption, h = this.hide;
    var waxing = this.age < SYN / 2, side = this.south() === waxing ? 'left' : 'right';
    var rise = 6 + this.age * 24 / SYN;
    cap.innerHTML = '';
    var name = el('div', 'ms-phase-name', h.phase ? 'Phase: ?' : PHASES[idx]);
    cap.appendChild(name);
    var dl = el('dl', 'ms-facts');
    function row(k, v) { dl.appendChild(el('dt', null, k)); dl.appendChild(el('dd', null, v)); }
    row('Lit', h.phase ? '?' : Math.round(lit * 100) + '% of the face we see');
    if (!h.phase && idx !== 0 && idx !== 4) row('Lit side', 'the ' + side + ' (' + (waxing ? 'growing, waxing' : 'shrinking, waning') + ')');
    row('When to look', h.phase ? '?' : SEEN[idx]);
    if (!h.phase && idx !== 0) row('Rises / sets', 'about ' + clock(rise) + ' / about ' + clock(rise + 12.4));
    if (this.cfg.tides) {
      var c2 = Math.cos(2 * this.age / SYN * 2 * Math.PI);
      row('Tides', h.phase ? '?' : c2 > 0.6
        ? 'spring tides: the Sun and Moon are in line, so high tides are higher and low tides lower'
        : c2 < -0.6
          ? 'neap tides: the Sun and Moon pull at right angles, so the difference between high and low tide is smallest'
          : 'between spring and neap tides');
    }
    cap.appendChild(dl);
    if (!h.phase && (idx === 0 || idx === 4)) {
      cap.appendChild(el('div', 'ms-note',
        'Why isn\'t there an eclipse every ' + (idx === 0 ? 'new' : 'full') + ' Moon? The Moon\'s orbit is tilted about 5° ' +
        'to the Earth\'s, so most months the Moon passes just above or below the line between the Sun and the Earth. ' +
        'An eclipse only happens when they line up exactly.'));
    }
    if (this.cfg.tides) {
      cap.appendChild(el('div', 'ms-note', 'There are two high tides a day: one on the side of the Earth facing the Moon and one on the opposite side (the blue bulge in the orbit picture, not to scale).'));
    }
    if (!(this.mystery && !this.solved)) cap.appendChild(el('div', 'ms-note', this.south()
      ? 'From the southern hemisphere the Moon looks upside down compared with the northern hemisphere: a growing Moon is lit on the left.'
      : 'From the northern hemisphere a growing Moon is lit on the right.'));
  };

  /* ---------------------------------------------------------- drawing */
  // [height / width, smallest height, largest height] for each picture
  var CANVAS_SIZES = {
    cvOrbit: [0.55, 250, 460], cvSide: [0.86, 220, 380], cvNoon: [0.86, 220, 380], cvStrip: [0.16, 110, 150],
    cvMoonOrbit: [0.86, 230, 380], cvSky: [0.4, 200, 320], cvMoonView: [0.86, 230, 380]
  };
  // Gives each picture its height without drawing it (so the page doesn't
  // jump when a model further down is drawn later).
  P.layoutCanvases = function () {
    for (var name in CANVAS_SIZES) {
      var cv = this[name], sz = CANVAS_SIZES[name];
      if (!cv || !cv.clientWidth) continue;
      cv.style.height = Math.round(clamp(cv.clientWidth * sz[0], sz[1], sz[2])) + 'px';
    }
  };
  P.sizeCanvas = function (cv, sz) {
    var aspect = sz[0], minH = sz[1], maxH = sz[2];
    var w = cv.clientWidth || cv.parentNode.clientWidth || 300;
    var h = Math.round(clamp(w * aspect, minH || 0, maxH || 1e9));
    if (cv.width !== Math.round(w * this.dpr) || cv.height !== Math.round(h * this.dpr)) {
      cv.width = Math.round(w * this.dpr);
      cv.height = Math.round(h * this.dpr);
      cv.style.height = h + 'px';
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  };

  // all = true redraws every panel; otherwise only those whose slider moved.
  P.draw = function (all) {
    if (!this.el.isConnected) return;
    var day = all || this.dirty.day, moon = all || this.dirty.moon;
    this.dirty.day = this.dirty.moon = false;
    if (this.cvOrbit && this.cvOrbit.clientWidth && (day || moon)) {
      var o = this.sizeCanvas(this.cvOrbit, CANVAS_SIZES.cvOrbit);
      this.drawOrbit(o.ctx, o.w, o.h, { doy: this.doy, age: this.showMoon ? this.age : null });
    }
    if (this.cvSide && this.cvSide.clientWidth && day) {
      var s = this.sizeCanvas(this.cvSide, CANVAS_SIZES.cvSide);
      this.drawSide(s.ctx, s.w, s.h);
    }
    if (this.cvNoon && this.cvNoon.clientWidth && day) {
      var nn = this.sizeCanvas(this.cvNoon, CANVAS_SIZES.cvNoon);
      this.drawNoon(nn.ctx, nn.w, nn.h);
    }
    if (this.cvStrip && this.cvStrip.clientWidth && day) {
      var st = this.sizeCanvas(this.cvStrip, CANVAS_SIZES.cvStrip);
      this.drawStrip(st.ctx, st.w, st.h);
    }
    if (this.cvMoonOrbit && this.cvMoonOrbit.clientWidth && moon) {
      var mo = this.sizeCanvas(this.cvMoonOrbit, CANVAS_SIZES.cvMoonOrbit);
      this.drawMoonOrbit(mo.ctx, mo.w, mo.h, { age: this.age });
    }
    if (this.cvSky && this.cvSky.clientWidth && (day || moon || this.dirty.sky || all)) {
      var sk = this.sizeCanvas(this.cvSky, CANVAS_SIZES.cvSky);
      this.drawSky(sk.ctx, sk.w, sk.h);
    }
    this.dirty.sky = false;
    if (this.cvMoonView && this.cvMoonView.clientWidth && moon) {
      var mv = this.sizeCanvas(this.cvMoonView, CANVAS_SIZES.cvMoonView);
      this.drawMoonView(mv.ctx, mv.w, mv.h);
    }
  };

  // Orbit view. o: { doy, age (or null), print, ghosts:[{doy,label}] , dpr }
  var ALPHA = 26 * D2R;
  var ORBIT_CAM = { r: [1, 0, 0], u: [0, Math.sin(ALPHA), Math.cos(ALPHA)], t: [0, -Math.cos(ALPHA), Math.sin(ALPHA)] };
  P.drawOrbit = function (ctx, W, H, o) {
    var self = this, print = !!o.print, dpr = o.dpr || this.dpr;
    var eps = this.tilt * D2R, axis = [Math.sin(eps), 0, Math.cos(eps)];
    var south = this.south();
    if (!print) {
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#060b1d'); bg.addColorStop(1, '#101a36');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      stars(ctx, W, H, 11);
    } else { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }

    var pad = print ? 200 : 120;
    var rx = Math.min(W * 0.36, (H - pad) / (2 * Math.sin(ALPHA))), cx = W / 2, cy = H / 2 + (print ? 0 : 8);
    var re = clamp(W * 0.042, 13, 34), rs = clamp(W * 0.06, 20, 50);
    if (!print) this.orbitGeom = { cx: cx, cy: cy, rx: rx };
    var ink = print ? '#222' : 'rgba(255,255,255,0.8)';
    function proj(P3) { return { x: cx + dot(P3, ORBIT_CAM.r) * rx, y: cy - dot(P3, ORBIT_CAM.u) * rx, d: dot(P3, ORBIT_CAM.t) }; }
    function posOf(doy) { var th = (sunAt(self.jd(doy)).L - 270) * D2R; return [Math.cos(th), Math.sin(th), 0]; }

    // orbit path
    ctx.save();
    ctx.strokeStyle = print ? '#666' : 'rgba(170,190,255,0.35)';
    ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, rx * Math.sin(ALPHA), 0, 0, 2 * Math.PI); ctx.stroke();
    ctx.restore();
    // direction of travel (near side moves to the right)
    ctx.fillStyle = ctx.strokeStyle = print ? '#666' : 'rgba(170,190,255,0.6)';
    ctx.lineWidth = 1.2;
    var ay = cy + rx * Math.sin(ALPHA);
    arrow(ctx, cx + rx * 0.22, ay, cx + rx * 0.34, ay - 1.5, 7);

    var items = [];
    items.push({ d: 0, draw: function () { sunDisc(ctx, cx, cy, rs, print); } });

    function earthItem(P3, r, alpha, lbl, lblBelow, current) {
      var p = proj(P3), sun = norm(scl(P3, -1));
      items.push({
        d: p.d, draw: function () {
          ctx.save();
          ctx.globalAlpha = alpha;
          // axis behind the Earth
          var a = scl(axis, r * 1.45), tip = { x: p.x + dot(a, ORBIT_CAM.r), y: p.y - dot(a, ORBIT_CAM.u) };
          var tail = { x: p.x - dot(a, ORBIT_CAM.r), y: p.y + dot(a, ORBIT_CAM.u) };
          ctx.strokeStyle = print ? '#333' : '#e9ecef'; ctx.lineWidth = current ? 2 : 1.4;
          ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
          drawSprite(ctx, sphereCanvas(r, dpr, ORBIT_CAM, { kind: 'earth', sun: sun, axis: axis, tilt: self.tilt,
            lat: current && !(self.mystery && !self.solved) ? self.place.lat : null, lines: current }), p.x, p.y, r);
          // the stub of axis on the near side of the sphere
          var nearPole = dot(axis, ORBIT_CAM.t) > 0 ? 1 : -1;
          var pole = { x: p.x + nearPole * dot(axis, ORBIT_CAM.r) * r, y: p.y - nearPole * dot(axis, ORBIT_CAM.u) * r };
          var end = nearPole > 0 ? tip : tail;
          ctx.beginPath(); ctx.moveTo(pole.x, pole.y); ctx.lineTo(end.x, end.y); ctx.stroke();
          if (current || print) {
            label(ctx, 'N', tip.x + 2, tip.y - 7, { size: 10, bold: true, colour: ink });
            label(ctx, 'S', tail.x - 2, tail.y + 8, { size: 10, bold: true, colour: print ? '#000' : '#ffd43b' });
          }
          ctx.restore();
          if (lbl) {
            var ly = lblBelow ? p.y + r * 1.45 + 12 : p.y - r * 1.45 - 14;
            lbl.split('\n').forEach(function (t, i) {
              label(ctx, t, p.x, ly + (lblBelow ? i * 14 : (i - lbl.split('\n').length + 1) * 14),
                { size: i === 0 && print ? 16 : 11, bold: i === 0, colour: print ? '#000' : 'rgba(255,255,255,0.78)' });
            });
          }
        }
      });
      return p;
    }

    (o.ghosts || []).forEach(function (g) {
      var P3 = posOf(g.doy);
      earthItem(P3, g.big ? re * 0.9 : re * 0.62, g.big ? 1 : 0.6, g.label, P3[1] < 0.5, false);
    });

    if (o.doy != null) {
      var E = posOf(o.doy), ep = earthItem(E, re, 1, null, false, true);
      if (o.age != null) {
        var s = norm(scl(E, -1)), lam = o.age / SYN * 2 * Math.PI;
        var side = cross([0, 0, 1], s), mdir = add(scl(s, Math.cos(lam)), scl(side, Math.sin(lam)));
        var mr = re * 2.3 / rx, M = add(E, scl(mdir, mr)), mp = proj(M);
        items.push({ d: ep.d - 0.0001, draw: function () {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.setLineDash([2, 3]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(ep.x, ep.y, mr * rx, mr * rx * Math.sin(ALPHA), 0, 0, 2 * Math.PI); ctx.stroke();
          ctx.restore();
        } });
        items.push({ d: mp.d, draw: function () {
          drawSprite(ctx, sphereCanvas(re * 0.34, dpr, ORBIT_CAM, { kind: 'moon', sun: s }), mp.x, mp.y, re * 0.34);
        } });
      }
    }

    items.sort(function (a, b) { return a.d - b.d; });
    items.forEach(function (it) { it.draw(); });

    if (!print) {
      label(ctx, 'Sun', cx, cy + rs + 13, { size: 11, colour: 'rgba(255,240,200,0.9)' });
      if (o.doy != null) {
        var sp = this.events, f = this.facts(o.doy);
        var txt = this.hide.season || this.tilt < 1 ? this.dateText(o.doy, true)
          : this.dateText(o.doy, true) + ': ' + f.season + ' in ' + this.placeLabel();
        label(ctx, txt, 10, 14, { size: 12, bold: true, align: 'left', colour: '#fff', pill: 'rgba(0,0,0,0.35)' });
        if (!this.hide.events) {
          // faint marks where the solstices and equinoxes are
          EVENT_LONS.forEach(function (lon) {
            var p = proj(posOf(sp[lon]));
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 2 * Math.PI); ctx.fill();
            var P3 = posOf(sp[lon]), nm = eventName(lon, south), lx = p.x, ly1, ly2;
            if (Math.abs(P3[0]) > 0.7 && W < 480) return;   // no room beside the Sun
            if (Math.abs(P3[0]) > 0.7) {          // left or right: label inside the orbit
              lx = p.x - (P3[0] > 0 ? 1 : -1) * (re * 2.3 + 46);
              ly1 = p.y - 7; ly2 = p.y + 7;
            } else if (P3[1] > 0) {               // far side: above
              ly2 = p.y - re * 1.5 - 8; ly1 = ly2 - 12;
            } else {                              // near side: below
              ly1 = p.y + re * 1.5 + 8; ly2 = ly1 + 12;
            }
            label(ctx, self.dateText(sp[lon], true), lx, ly1, { size: 10, colour: 'rgba(255,255,255,0.6)' });
            label(ctx, nm, lx, ly2, { size: 10, colour: 'rgba(255,255,255,0.5)' });
          });
        }
      }
    }
  };

  P.drawSide = function (ctx, W, H) {
    var f = this.facts(this.doy), eps = this.tilt * D2R, axis = [Math.sin(eps), 0, Math.cos(eps)];
    var E = [Math.cos(f.theta), Math.sin(f.theta), 0], s = norm(scl(E, -1));
    var right = scl(s, -1), up = [0, 0, 1], cam = { r: right, u: up, t: cross(right, up) };
    var bg = ctx.createLinearGradient(0, 0, W, 0);
    bg.addColorStop(0, '#1b2140'); bg.addColorStop(1, '#070b1a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    stars(ctx, W, H, 5);
    var r = Math.min(W * 0.3, H * 0.34), cx = W * 0.58, cy = H * 0.5;

    // sunlight rays
    ctx.strokeStyle = 'rgba(255,212,59,0.75)'; ctx.fillStyle = 'rgba(255,212,59,0.85)'; ctx.lineWidth = 1.4;
    for (var k = -3; k <= 3; k++) {
      var y = cy + k * r * 0.36, dy = y - cy;
      var xe = Math.abs(dy) < r ? cx - Math.sqrt(r * r - dy * dy) - 3 : W - 12;
      arrow(ctx, 8, y, xe, y, 6);
    }
    label(ctx, 'Sunlight', 10, 12, { size: 11, align: 'left', colour: '#ffe066' });

    // axis line behind
    function sp(v) { return { x: cx + dot(v, cam.r) * r, y: cy - dot(v, cam.u) * r, d: dot(v, cam.t) }; }
    var tip = sp(scl(axis, 1.32)), tail = sp(scl(axis, -1.32));
    ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    var secret = this.mystery && !this.solved;
    drawSprite(ctx, sphereCanvas(r, this.dpr, cam, { kind: 'earth', sun: s, axis: axis, tilt: this.tilt,
      lat: secret ? null : this.place.lat, lineScale: 1.3 }), cx, cy, r);
    var nearSign = dot(axis, cam.t) >= 0 ? 1 : -1;
    var pole = sp(scl(axis, nearSign)), end = nearSign > 0 ? tip : tail;
    ctx.beginPath(); ctx.moveTo(pole.x, pole.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    label(ctx, 'N', tip.x, tip.y - 9, { size: 12, bold: true });
    label(ctx, 'S', tail.x, tail.y + 10, { size: 12, bold: true, colour: '#ffd43b' });

    // where the Sun is overhead (the point facing the Sun)
    var sub = sp(s);
    ctx.fillStyle = '#fff3bf';
    ctx.beginPath(); ctx.arc(sub.x, sub.y, 3.5, 0, 2 * Math.PI); ctx.fill();


    // the place at noon
    var n = axis, m = norm(add(s, scl(n, -dot(s, n)))), phi = this.place.lat * D2R;
    var Pp = add(scl(m, Math.cos(phi)), scl(n, Math.sin(phi))), pp = sp(Pp);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ff922b'; ctx.fillStyle = pp.d >= -0.02 ? '#ff922b' : 'rgba(0,0,0,0)';
    if (!secret) { ctx.beginPath(); ctx.arc(pp.x, pp.y, 4.5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); }
    var placeY = pp.y + (this.place.lat < 0 ? 12 : -12);
    if (!secret) {
      ctx.font = '600 11px system-ui, -apple-system, "Segoe UI", sans-serif';
      var lw2 = ctx.measureText(this.place.name).width;
      label(ctx, this.place.name, Math.max(pp.x - 9, lw2 + 8), placeY,
        { size: 11, bold: true, align: 'right', colour: '#ffd8a8', pill: 'rgba(0,0,0,0.55)' });
    } else placeY = -100;
    if (!this.hide.sun) {
      // keep clear of the place's label
      var subY = sub.y - 11;
      if (Math.abs(subY - placeY) < 16) subY = sub.y + 13;
      if (Math.abs(subY - placeY) < 16) subY = placeY + (placeY < sub.y ? 17 : -17);
      label(ctx, 'Sun overhead', sub.x - 8, subY,
        { size: 10, align: 'right', colour: '#fff3bf', pill: 'rgba(0,0,0,0.55)' });
    }

    label(ctx, 'Day', cx - r * 0.5, cy - r * 0.12, { size: 11, bold: true, colour: '#fff', pill: 'rgba(0,0,0,0.35)' });
    label(ctx, 'Night', cx + r * 0.5, cy - r * 0.12, { size: 11, bold: true, colour: 'rgba(255,255,255,0.75)', pill: 'rgba(0,0,0,0.35)' });
  };

  P.drawNoon = function (ctx, W, H) {
    var f = this.facts(this.doy), alt = f.alt;
    var sunNorth = f.dec > this.place.lat;       // is the noon Sun in the northern sky?
    var gy = H * 0.74, x0 = W * 0.5, stick = H * 0.2;
    var a = clamp(alt, -10, 90) * D2R;
    // sky
    var sky = ctx.createLinearGradient(0, 0, 0, gy);
    var t = clamp(alt / 80, 0, 1);
    sky.addColorStop(0, alt > 0 ? 'rgb(' + Math.round(80 - 40 * t) + ',' + Math.round(130 + 30 * t) + ',' + Math.round(200 + 40 * t) + ')' : '#1c2340');
    sky.addColorStop(1, alt > 0 ? '#d7ecff' : '#3b4266');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, gy);
    ctx.fillStyle = '#8ab86a'; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = '#6f9a52'; ctx.fillRect(0, gy, W, 3);
    // compass letters: north on the left
    label(ctx, 'N', 12, gy + 14, { bold: true, colour: '#1e3a14' });
    label(ctx, 'S', W - 12, gy + 14, { bold: true, colour: '#1e3a14' });
    label(ctx, '(looking east)', W / 2, H - 9, { size: 10, colour: '#1e3a14' });

    var dir = sunNorth ? -1 : 1;
    if (this.pin) {
      // the pinned day, drawn faintly
      var pf = this.facts(this.pin.doy, this.pin.place.lat, this.pin.tilt);
      if (pf.alt > 0) {
        var pa = pf.alt * D2R, pdir = pf.dec > this.pin.place.lat ? -1 : 1;
        var PR = Math.min(W * 0.42, gy * 0.85);
        var px = x0 + pdir * Math.cos(pa) * PR, py = gy - Math.sin(pa) * PR;
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.setLineDash([3, 4]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(px, py); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(px, py, 11, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = 'rgba(20,30,20,0.6)'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
        var psh = stick / Math.tan(pa);
        ctx.beginPath(); ctx.moveTo(x0, gy + 6); ctx.lineTo(clamp(x0 - pdir * psh, 2, W - 2), gy + 6); ctx.stroke();
        ctx.restore();
        label(ctx, '📌', px, py, { size: 11 });
      }
    }
    if (alt > 0) {
      var R = Math.min(W * 0.42, gy * 0.85);
      var sx = x0 + dir * Math.cos(a) * R, sy = gy - Math.sin(a) * R;
      // a beam of sunlight of fixed width, and the ground it covers
      var bw = stick * 0.55, ux = -dir * Math.cos(a), uy = Math.sin(a);       // direction the light travels
      var half = bw / 2 / Math.sin(a);
      var g1 = x0 - half, g2 = x0 + half;
      ctx.fillStyle = 'rgba(255,224,102,0.38)';
      ctx.beginPath();
      ctx.moveTo(g1, gy); ctx.lineTo(g2, gy);
      ctx.lineTo(g2 - ux * 2000, gy - uy * 2000); ctx.lineTo(g1 - ux * 2000, gy - uy * 2000);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#f59f00'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(clamp(g1, 0, W), gy + 1); ctx.lineTo(clamp(g2, 0, W), gy + 1); ctx.stroke();
      // shadow
      var shadow = stick / Math.tan(a);
      ctx.strokeStyle = 'rgba(20,30,20,0.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x0, gy - 1); ctx.lineTo(clamp(x0 - dir * shadow, 2, W - 2), gy - 1); ctx.stroke();
      // angle arc
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (dir < 0) ctx.arc(x0, gy, 30, Math.PI, Math.PI + a);
      else ctx.arc(x0, gy, 30, -a, 0);
      ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(sx, sy); ctx.stroke(); ctx.setLineDash([]);
      sunDisc(ctx, sx, sy, 13, false);
      if (!this.hide.sun) {
        var ta = a / 2;
        label(ctx, fmt1(alt) + '°', x0 + dir * Math.cos(ta) * 48, gy - Math.sin(ta) * 48 - 2,
          { size: 12, bold: true, colour: '#102a43', pill: 'rgba(255,255,255,0.8)' });
      }
    } else {
      label(ctx, 'The Sun does not rise today', W / 2, gy * 0.45, { size: 13, bold: true, colour: '#fff' });
    }
    // stick (a person-height pole)
    ctx.strokeStyle = '#5c3d1e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0, gy - stick); ctx.stroke();
    if (alt > 0 && !this.hide.sun) {
      var spread = 1 / Math.sin(a);
      label(ctx, 'Sunlight spread over ' + spread.toFixed(2) + '× the area of overhead Sun', W / 2, 12,
        { size: 10.5, colour: '#102a43', pill: 'rgba(255,255,255,0.7)' });
    }
  };

  P.drawStrip = function (ctx, W, H) {
    var m = this.stripMargins = { l: 34, r: 10, t: 8, b: 20 }, n = this.n, self = this;
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    var lo = Math.max(0, Math.floor(Math.min.apply(null, this.dayLen)) - 1);
    var hi = Math.min(24, Math.ceil(Math.max.apply(null, this.dayLen)) + 1);
    if (hi - lo < 4) { lo = Math.max(0, lo - 2); hi = Math.min(24, hi + 2); }
    function X(d) { return m.l + d / (n - 1) * pw; }
    function Y(hr) { return m.t + (1 - (hr - lo) / (hi - lo)) * ph; }
    var dark = this.el.classList.contains('ms-theme-dark') ||
      (this.el.classList.contains('ms-theme-auto') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    var ink = dark ? '#e6e8eb' : '#24292f', mute = dark ? '#a3acb6' : '#57606a';
    // season bands
    for (var i = 0; i < n; i++) {
      ctx.fillStyle = this.hide.season || this.tilt < 1 ? (dark ? '#2b3139' : '#f1f3f5') : SEASON_BAND[this.seasonOf(i)];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(X(i), m.t, pw / (n - 1) + 0.6, ph);
    }
    ctx.globalAlpha = 1;
    if (!this.hide.season && this.tilt >= 1) {
      SEASON_ORDER.forEach(function (sname) {
        var mid = self.seasonMiddle(sname);
        label(ctx, sname, X(mid), m.t + 9, { size: 10, colour: mute });
      });
    }
    // 12 h line
    if (12 > lo && 12 < hi) {
      ctx.strokeStyle = mute; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(m.l, Y(12)); ctx.lineTo(W - m.r, Y(12)); ctx.stroke(); ctx.setLineDash([]);
    }
    // axis labels
    [lo, 12, hi].forEach(function (hr) {
      if (hr < lo || hr > hi) return;
      label(ctx, hr + ' h', m.l - 4, Y(hr), { size: 10, align: 'right', colour: mute });
    });
    for (var mo = 0; mo < 12; mo++) {
      label(ctx, MONTHS[mo].charAt(0), X(doyOf(this.year, mo + 1, 15)), H - 8, { size: 10, colour: mute });
    }
    // curve
    ctx.strokeStyle = dark ? '#ffd43b' : '#e8590c'; ctx.lineWidth = 2;
    ctx.beginPath();
    this.dayLen.forEach(function (v, d) { if (d === 0) ctx.moveTo(X(d), Y(v)); else ctx.lineTo(X(d), Y(v)); });
    ctx.stroke();
    // events
    if (!this.hide.events) {
      EVENT_LONS.forEach(function (lon) {
        var d = self.events[lon];
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(X(d), Y(self.dayLen[d]), 2.6, 0, 2 * Math.PI); ctx.fill();
      });
    }
    if (this.pin && this.pin.place.name === this.place.name && this.pin.tilt === this.tilt) {
      ctx.save();
      ctx.strokeStyle = mute; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(X(this.pin.doy), m.t); ctx.lineTo(X(this.pin.doy), m.t + ph); ctx.stroke();
      ctx.restore();
      label(ctx, '📌', X(this.pin.doy), m.t + ph - 8, { size: 10 });
    }
    // marker
    var x = X(this.doy), v = this.dayLen[this.doy];
    ctx.strokeStyle = dark ? '#4dabf7' : '#1c7ed6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, m.t); ctx.lineTo(x, m.t + ph); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath(); ctx.arc(x, Y(v), 4.5, 0, 2 * Math.PI); ctx.fill();
    var t = hoursText(v).replace(/ \(.*/, '');
    label(ctx, t, clamp(x + 8, m.l + 2, W - m.r - 70), clamp(Y(v) - 12, m.t + 8, m.t + ph - 8),
      { size: 11, bold: true, align: 'left', colour: ink, pill: dark ? 'rgba(30,34,40,0.85)' : 'rgba(255,255,255,0.85)' });
  };

  // Moon orbit from above. o: { age (or null), print, numbers, dpr }
  var TOP_CAM = { r: [1, 0, 0], u: [0, 1, 0], t: [0, 0, 1] };
  P.drawMoonOrbit = function (ctx, W, H, o) {
    var print = !!o.print, dpr = o.dpr || this.dpr;
    if (!print) {
      ctx.fillStyle = '#070b1a'; ctx.fillRect(0, 0, W, H);
      stars(ctx, W, H, 3);
    } else { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
    var cx = W * 0.56, cy = H * 0.5, R = Math.min(W * 0.31, H * 0.34), re = R * 0.2, rm = R * 0.14;
    if (!print) this.moonGeom = { cx: cx, cy: cy, R: R };
    var sun = [-1, 0, 0];
    // sunlight
    ctx.strokeStyle = print ? '#e0a800' : 'rgba(255,212,59,0.6)';
    ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.3;
    for (var k = -3; k <= 3; k++) {
      var y = cy + k * H * 0.12;
      arrow(ctx, 6, y, Math.min(W * 0.16, cx - R - rm - 8), y, 6);
    }
    label(ctx, 'Sunlight', 8, 12, { size: 11, align: 'left', colour: print ? '#7a5b00' : '#ffe066' });
    // orbit
    ctx.save();
    ctx.strokeStyle = print ? '#888' : 'rgba(255,255,255,0.3)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 2 * Math.PI); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = ctx.strokeStyle = print ? '#888' : 'rgba(255,255,255,0.45)';
    arrow(ctx, cx + R * Math.cos(-2.2), cy - R * Math.sin(-2.2), cx + R * Math.cos(-2.0), cy - R * Math.sin(-2.0), 7);

    function pos(age) {
      var ang = Math.PI + age / SYN * 2 * Math.PI;      // new Moon on the Sun's side, moving anticlockwise
      return { x: cx + R * Math.cos(ang), y: cy - R * Math.sin(ang) };
    }
    // the eight phases as faint markers (or numbered positions for print)
    var ghost = sphereCanvas(rm * (print ? 1 : 0.6), dpr, TOP_CAM, { kind: 'moon', sun: sun });
    for (var i = 0; i < 8; i++) {
      var p = pos(i * SYN / 8);
      if (print) {
        drawSprite(ctx, ghost, p.x, p.y, rm);
        ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, rm, 0, 2 * Math.PI); ctx.stroke();
        var ang = Math.PI + i / 8 * 2 * Math.PI;
        label(ctx, String(i + 1), cx + (R + rm + 14) * Math.cos(ang), cy - (R + rm + 14) * Math.sin(ang),
          { size: 15, bold: true, colour: '#000' });
      } else {
        ctx.globalAlpha = 0.45;
        drawSprite(ctx, ghost, p.x, p.y, rm * 0.6);
        ctx.globalAlpha = 1;
      }
    }
    if (this.cfg.tides && o.age != null && !print) {
      // Water piles up on the side facing the Moon and the far side. The Sun
      // adds to it when it is in line (spring tides) and works against it at
      // right angles (neap tides).
      var lamT = o.age / SYN * 2 * Math.PI, k = (1 + 0.46 * Math.cos(2 * lamT)) / 1.46;
      var angT = Math.PI + lamT;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-angT);
      ctx.fillStyle = 'rgba(77,171,247,0.45)';
      ctx.strokeStyle = 'rgba(165,216,255,0.8)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, re * (1.12 + 0.4 * k), re * 1.04, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    drawSprite(ctx, sphereCanvas(re, dpr, TOP_CAM, { kind: 'earth', sun: sun, axis: [0, 0, 1], lines: false }), cx, cy, re);
    if (o.age != null) {
      var mp = pos(o.age);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(mp.x, mp.y); ctx.stroke();
      ctx.restore();
      drawSprite(ctx, sphereCanvas(rm, dpr, TOP_CAM, { kind: 'moon', sun: sun }), mp.x, mp.y, rm);
      ctx.strokeStyle = '#ffd43b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mp.x, mp.y, rm + 3, 0, 2 * Math.PI); ctx.stroke();
      if (!this.hide.phase) {
        label(ctx, PHASES[phaseIndex(o.age)], mp.x + (cx - mp.x) * 0.38, mp.y + (cy - mp.y) * 0.38 + (mp.y > cy ? -4 : 4),
          { size: 11, bold: true, colour: '#fff', pill: 'rgba(0,0,0,0.5)' });
      }
    }
    label(ctx, 'Earth', cx, cy + re + 12, { size: 11, colour: print ? '#000' : 'rgba(255,255,255,0.8)' });
  };

  P.drawMoonView = function (ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#050817'); g.addColorStop(1, '#141c3a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    stars(ctx, W, H, 9);
    var r = Math.min(W, H) * 0.36;
    drawSprite(ctx, moonDiscCanvas(r, this.dpr, this.age), W / 2, H / 2, r, this.south());
    label(ctx, 'as seen from ' + this.placeLabel(), W / 2, H - 12, { size: 11, colour: 'rgba(255,255,255,0.7)' });
  };

  /* ---------------------------------------------------------- sky clock */
  P.buildSky = function (grid) {
    var self = this;
    this.cvSky = this.panel(grid, 'The sky from <span class="ms-place-name"></span> through the day', 'ms-wide', '');
    var panel = this.cvSky.parentNode, row = el('div', 'ms-slider-row ms-sky-row');
    this.btnPlaySky = this.playButton(function () { self.togglePlay('sky'); }, 'Play a day');
    row.appendChild(this.btnPlaySky);
    var lab = el('label', 'ms-slider-label');
    lab.appendChild(el('span', 'ms-slider-name', 'Time'));
    this.skyText = el('span', 'ms-slider-value');
    lab.appendChild(this.skyText);
    row.appendChild(lab);
    var r = this.rangeSky = el('input', 'ms-range ms-range-sky');
    r.type = 'range'; r.min = 0; r.max = 24; r.step = 0.25;
    r.setAttribute('aria-label', 'Time of day');
    r.addEventListener('input', function () { self.stopPlay(); self.setSkyTime(+r.value); });
    panel.insertBefore(row, this.cvSky);
    panel.insertBefore(r, this.cvSky);
    this.skyCaption = panel.querySelector('.ms-caption');
    this.setSkyTime(this.skyTime);
  };
  function timeText(t) {
    var m = Math.round(mod(t, 24) * 60), h = Math.floor(m / 60) % 24, mm = m % 60;
    var ap = h < 12 ? 'am' : 'pm', hh = h % 12 === 0 ? 12 : h % 12;
    return hh + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  P.setSkyTime = function (t) {
    this.skyTime = t;
    this.rangeSky.value = t;
    this.skyText.textContent = timeText(t) + ' (Sun time: the Sun is highest at 12:00)';
    this.dirty.sky = true;
    this.update();
  };
  // Where the Sun and the Moon are in the sky at the sky-clock time (simple model:
  // the Moon is behind the Sun by its angle from the Sun, about 50 min a day).
  P.skyState = function () {
    var f = this.facts(this.doy), lat = this.place.lat;
    var H0 = f.len >= 24 ? 180 : f.len * 7.5;
    var sunHA = mod((this.skyTime - 12) * 15 + 180, 360) - 180;
    var lam = this.age / SYN * 360, moonHA = mod(sunHA - lam + 180, 360) - 180;
    var moonMax = Math.max(12, 90 - Math.abs(lat));
    function pos(HA, h0, maxAlt) {
      var up = h0 > 0 && Math.abs(HA) < h0;
      var a = Math.PI / 2 + (HA / (h0 || 1)) * Math.PI / 2;
      return { up: up, a: a, height: up ? Math.sin(a) * maxAlt : -Math.min(30, (Math.abs(HA) - h0) * 0.5), maxAlt: maxAlt };
    }
    return { sun: pos(sunHA, H0, Math.max(f.alt, 1)), moon: pos(moonHA, 90, moonMax), f: f };
  };
  P.drawSky = function (ctx, W, H) {
    var st = this.skyState(), south = this.south();
    var hy = H * 0.8, cx = W / 2, R = Math.min(W * 0.44, hy * 1.6);
    var flip = south ? 1 : -1;                          // looking north: east on the right
    var sh = st.sun.height;
    var day = smooth(-6, 8, sh), dusk = Math.max(0, 1 - Math.abs(sh) / 10) * (sh < 12 ? 1 : 0);
    var g = ctx.createLinearGradient(0, 0, 0, hy);
    function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
    var top = mix([8, 12, 32], [70, 140, 220], day), bot = mix([20, 28, 60], [190, 225, 250], day);
    bot = mix(bot, [250, 160, 90], dusk * 0.7);
    g.addColorStop(0, 'rgb(' + top + ')'); g.addColorStop(1, 'rgb(' + bot + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, hy);
    if (day < 0.5) { ctx.globalAlpha = 1 - day * 2; stars(ctx, W, hy, 21); ctx.globalAlpha = 1; }
    // paths across the sky
    function xy(p, a) { return { x: cx + flip * R * Math.cos(a), y: hy - Math.sin(a) * (hy - 22) * p.maxAlt / 90 }; }
    [[st.sun, 'rgba(255,212,59,0.55)'], [st.moon, 'rgba(255,255,255,0.4)']].forEach(function (pr) {
      ctx.save();
      ctx.strokeStyle = pr[1]; ctx.setLineDash([3, 5]); ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var k = 0; k <= 40; k++) { var q = xy(pr[0], Math.PI * k / 40); if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }
      ctx.stroke(); ctx.restore();
    });
    if (st.moon.up) {
      var mp = xy(st.moon, st.moon.a), mr = clamp(H * 0.06, 9, 16);
      drawSprite(ctx, moonDiscCanvas(mr, this.dpr, this.age), mp.x, mp.y, mr, south);
    }
    if (st.sun.up) { var sp = xy(st.sun, st.sun.a); sunDisc(ctx, sp.x, sp.y, clamp(H * 0.06, 9, 16), false); }
    // ground
    ctx.fillStyle = day > 0.5 ? '#5f8f45' : '#1f2e1a'; ctx.fillRect(0, hy, W, H - hy);
    var tx = day > 0.5 ? '#14260e' : '#c9d6c0';
    label(ctx, south ? 'E' : 'W', W - 12, hy + 12, { bold: true, colour: tx });
    label(ctx, south ? 'W' : 'E', 12, hy + 12, { bold: true, colour: tx });
    label(ctx, south ? 'Looking north' : 'Looking south', cx, H - 9, { size: 11, colour: tx });
    label(ctx, timeText(this.skyTime), 10, 14, { size: 12, bold: true, align: 'left', colour: '#fff', pill: 'rgba(0,0,0,0.35)' });
    this.renderSkyCaption(st);
  };
  P.renderSkyCaption = function (st) {
    if (!this.skyCaption) return;
    function where(p) {
      if (!p.up) return 'below the horizon';
      var low = Math.sin(p.a) < 0.45, east = Math.cos(p.a) > 0;
      return low ? 'low in the ' + (east ? 'east' : 'west') : 'high in the sky';
    }
    var txt = 'Sun: ' + where(st.sun) + ' · Moon: ' + where(st.moon) + '.';
    if (st.sun.up && st.moon.up && st.sun.height > 4) txt += ' The Moon is in the sky in the daytime!';
    if (!st.sun.up && !st.moon.up) txt += ' Neither is in the sky now.';
    this.skyCaption.textContent = txt + ' Each day the Moon rises about 50 minutes later than the day before.';
  };

  /* ---------------------------------------------------------- tasks */
  P.buildTasks = function () {
    var self = this, box = el('div', 'ms-tasks');
    var head = el('div', 'ms-task-head');
    head.appendChild(el('span', 'ms-task-heading', 'Tasks'));
    this.scoreEl = el('span', 'ms-score');
    head.appendChild(this.scoreEl);
    box.appendChild(head);
    var list = this.taskList = el('ol', 'ms-task-list');
    this.tasks.forEach(function (tk, i) {
      var t = tk.t.target;
      var li = el('li', 'ms-task');
      li.tabIndex = 0;
      li.appendChild(el('span', 'ms-task-mark'));
      var body = el('div', 'ms-task-body');
      body.appendChild(el('span', 'ms-task-text', tk.t.prompt));
      if (t.kind === 'phase' && t.picture) {
        // the Moon to match, as it looks from the place
        var cv = el('canvas', 'ms-task-moon'), r = 22;
        cv.width = cv.height = Math.round(2 * r * self.dpr);
        cv.style.width = cv.style.height = 2 * r + 'px';
        var ctx = cv.getContext('2d');
        ctx.setTransform(self.dpr, 0, 0, self.dpr, 0, 0);
        ctx.fillStyle = '#0b1230';
        ctx.beginPath(); ctx.arc(r, r, r, 0, 2 * Math.PI); ctx.fill();
        drawSprite(ctx, moonDiscCanvas(r - 2, self.dpr, t.idx * SYN / 8), r, r, r - 2, self.homeSouth());
        cv.setAttribute('role', 'img');
        cv.setAttribute('aria-label', 'The Moon to match');
        body.appendChild(cv);
      }
      if (t.kind === 'predict') {
        var ch = el('div', 'ms-choices');
        t.choices.forEach(function (c, j) {
          var b = el('button', 'ms-btn ms-choice', c);
          b.type = 'button';
          b.addEventListener('click', function (e) { e.stopPropagation(); self.current = i; self.answerPredict(j); });
          ch.appendChild(b);
        });
        tk.choiceBox = ch;
        body.appendChild(ch);
      }
      li.appendChild(body);
      li.addEventListener('click', function () { self.current = i; self.homePlace(); self.renderTasks(); });
      li.addEventListener('keydown', function (e) {
        if (e.target !== li) return;
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.current = i; self.homePlace(); self.renderTasks(); }
      });
      tk.li = li;
      list.appendChild(li);
    });
    box.appendChild(list);
    this.feedback = el('div', 'ms-feedback');
    this.feedback.setAttribute('aria-live', 'polite');
    box.appendChild(this.feedback);
    var btns = el('div', 'ms-task-buttons');
    function b(text, cls, fn) {
      var x = el('button', 'ms-btn ' + cls, text);
      x.type = 'button';
      x.addEventListener('click', fn);
      btns.appendChild(x);
      return x;
    }
    this.btnCheck = b('Check', 'ms-primary', function () { self.checkTask(); });
    if (this.cfg.reveal) this.btnReveal = b('Show answer', '', function () { self.revealTask(); });
    b('Start again', '', function () {
      self.tasks.forEach(function (t) { t.state = ''; t.choice = null; });
      self.current = 0;
      self.completed = false;
      self.feedback.textContent = '';
      self.feedback.className = 'ms-feedback';
      self.homePlace();
      self.renderTasks();
    });
    box.appendChild(btns);
    this.renderTasks();
    return box;
  };

  P.homeSouth = function () { return this.cfg.place.lat < 0 || (this.cfg.place.lat === 0 && this.cfg.south !== false); };

  // Changes the place (from a predict task, the menu or a mystery).
  P.setPlace = function (p) {
    this.place = { name: p.name, lat: p.lat };
    var self = this;
    if (this.placeSel) {
      (this.cfg.places || []).forEach(function (q, i) { if (q.name === p.name) self.placeSel.value = String(i); });
    }
    this.computeYear();
    this.renderTicks();
    this.dirty.day = this.dirty.moon = true;
    this.update();
  };
  // Tasks other than predictions are about the directive's own place.
  P.homePlace = function () {
    var cur = this.tasks[this.current];
    if (cur && cur.t.target.kind !== 'predict' && this.place.name !== this.cfg.place.name) {
      this.setPlace(this.cfg.place);
      return true;
    }
    return false;
  };

  P.renderTasks = function () {
    var self = this, done = 0;
    this.tasks.forEach(function (tk, i) {
      tk.li.className = 'ms-task' + (i === self.current ? ' ms-current' : '') + (tk.state ? ' ms-' + tk.state : '');
      tk.li.querySelector('.ms-task-mark').textContent = tk.state === 'right' ? '✓' : tk.state === 'revealed' ? '👁'
        : tk.state === 'predicted' ? '✗' : (i + 1) + '.';
      if (tk.state === 'right') done++;
      if (tk.choiceBox) {
        var t = tk.t.target;
        Array.prototype.forEach.call(tk.choiceBox.children, function (b, j) {
          b.disabled = !!tk.state;
          b.classList.toggle('ms-chosen', tk.choice === j);
          b.classList.toggle('ms-answer', !!tk.state && j === t.answer);
        });
      }
    });
    this.scoreEl.textContent = done + ' / ' + this.tasks.length + ' correct';
    var cur = this.tasks[this.current];
    var locked = !cur || cur.state;
    this.btnCheck.disabled = !!locked || (cur && cur.t.target.kind === 'predict');
    if (this.btnReveal) this.btnReveal.disabled = !!locked;
  };

  // Is target t true for this day of the year and Moon age?
  P.isRightAt = function (t, doy, age) {
    var n = this.n, self = this;
    function near(target, tol) { var g = Math.abs(doy - target); return Math.min(g, n - g) <= tol; }
    if (t.kind === 'event') return near(this.events[t.lon], t.tol);
    if (t.kind === 'date') return near(doyOf(this.year, t.m, t.d), t.tol);
    if (t.kind === 'month') return dateOf(this.year, doy).getUTCMonth() + 1 === t.m;
    if (t.kind === 'season') return this.seasonOf(doy) === t.season;
    if (t.kind === 'overhead') return this.facts(doy).alt >= 90 - t.tol;
    if (t.kind === 'phase') return phaseIndex(age) === t.idx;
    if (t.kind === 'tide') {
      var c2 = Math.cos(2 * age / SYN * 2 * Math.PI);
      return t.tide === 'spring' ? c2 > 0.6 : c2 < -0.6;
    }
    if (t.kind === 'all') return t.parts.every(function (p) { return self.isRightAt(p, doy, age); });
    return false;
  };
  P.isRight = function (t) { return this.isRightAt(t, this.doy, this.age); };
  function isMoonTarget(t) { return t.kind === 'phase' || t.kind === 'tide'; }

  P.hintFor = function (t) {
    var south = this.south(), place = this.placeLabel(), self = this;
    var steps = 'Use the ‹ › buttons (or the arrow keys) to move one day at a time.';
    if (t.kind === 'all') {
      var bad = t.parts.filter(function (p) { return !self.isRight(p); });
      var good = t.parts.length - bad.length;
      var h = this.hintFor(bad[0]).replace(/^Not yet[.:]? ?/, '');
      return 'Not all yet (' + good + ' of ' + t.parts.length + ' right). ' + h.charAt(0).toUpperCase() + h.slice(1);
    }
    if (t.kind === 'event') {
      var name = eventName(t.lon, south), gap = Math.abs(this.doy - this.events[t.lon]);
      gap = Math.min(gap, this.n - gap);
      if (gap <= 12) return 'Close! ' + steps;
      if (name === 'Winter solstice') return 'The winter solstice is the shortest day: find the lowest point on the daylight graph.';
      if (name === 'Summer solstice') return 'The summer solstice is the longest day: find the highest point on the daylight graph.';
      return 'At an equinox day and night are each about 12 hours, and neither pole is tilted towards the Sun.';
    }
    if (t.kind === 'date') return 'Not yet: the date is ' + this.dateText(this.doy, true) + '. ' + steps;
    if (t.kind === 'month') return 'Not yet: the date is in ' + MONTHS[dateOf(this.year, this.doy).getUTCMonth()] + '.';
    if (t.kind === 'season') return this.hide.season
      ? 'Not yet. Think about the tilt: in summer your pole is tilted towards the Sun and the days are long.'
      : 'Not yet: that is ' + this.seasonOf(this.doy) + ' in ' + place + '.';
    if (t.kind === 'overhead') {
      var alt = this.facts(this.doy).alt;
      return 'Not yet: the noon Sun is ' + fmt1(alt) + '° high. A pole has no shadow when the noon Sun is 90° high ' +
        '(straight up). Watch the noon Sun panel as you move the date; it happens on two days a year in the tropics.';
    }
    if (t.kind === 'tide') {
      return t.tide === 'spring'
        ? 'Not yet. Spring tides happen when the Sun, the Earth and the Moon are in a line (at new Moon and at full Moon).'
        : 'Not yet. Neap tides happen when the Moon is at right angles to the line from the Sun to the Earth (at first quarter and last quarter).';
    }
    var lit = { 0: 'At new Moon the Moon is between the Earth and the Sun, so its lit half faces away from us.',
                4: 'At full Moon the Earth is between the Sun and the Moon, so we see the whole lit half.' }[t.idx];
    if (lit) return 'Not yet. ' + lit;
    var waxing = t.idx < 4, side = south === waxing ? 'left' : 'right';
    var shape = (t.idx === 1 || t.idx === 7) ? 'less than half lit' : (t.idx === 2 || t.idx === 6) ? 'half lit' : 'more than half lit';
    return 'Not yet. A ' + PHASES[t.idx].toLowerCase() + ' Moon is ' + shape + ' and ' +
      (waxing ? 'growing' : 'shrinking') + '; from ' + place + ' the lit part is on the ' + side + '.';
  };

  P.checkTask = function () {
    var tk = this.tasks[this.current];
    if (!tk || tk.state || tk.t.target.kind === 'predict') return;
    var moved = this.homePlace();
    if (this.isRight(tk.t.target)) {
      tk.state = 'right';
      this.feedback.textContent = '✓ Correct!';
      this.feedback.className = 'ms-feedback ms-ok';
      this.nextTask();
    } else {
      this.feedback.textContent = '✗ ' + (moved ? '(The model is back in ' + this.placeLabel() + '.) ' : '') + this.hintFor(tk.t.target);
      this.feedback.className = 'ms-feedback ms-bad';
    }
    this.renderTasks();
  };

  // Sets the model to show target t (Show answer).
  P.showTarget = function (t) {
    var self = this;
    var parts = t.kind === 'all' ? t.parts : [t];
    var dayParts = parts.filter(function (p) { return !isMoonTarget(p); });
    var moonParts = parts.filter(isMoonTarget);
    if (this.linked && moonParts.length) { this.linked = false; if (this.linkBox) this.linkBox.checked = false; }
    if (dayParts.length) {
      var first = dayParts[0], d = first.kind === 'overhead' ? this.overheadDay() : this.targetDay(first);
      var ok = function (x) { return dayParts.every(function (p) { return self.isRightAt(p, x, self.age); }); };
      var wantsOverhead = dayParts.some(function (p) { return p.kind === 'overhead'; });
      if (!ok(d) || wantsOverhead) {
        // the best day that fits every part (the highest noon Sun if overhead is asked for)
        var best = null, bs = -1e9;
        for (var k = 0; k < this.n; k++) {
          if (!ok(k)) continue;
          var g = Math.abs(k - d), score = wantsOverhead ? this.facts(k).alt : -Math.min(g, this.n - g);
          if (score > bs) { bs = score; best = k; }
        }
        if (best != null) d = best;
      }
      this.setDay(d);
    }
    if (moonParts.length) {
      var prefs = [];
      moonParts.forEach(function (p) {
        if (p.kind === 'phase') prefs.push(p.idx * SYN / 8);
        else if (p.tide === 'spring') prefs.push(0, SYN / 2);
        else prefs.push(SYN / 4, 3 * SYN / 4);
      });
      var okm = function (a) { return moonParts.every(function (p) { return self.isRightAt(p, self.doy, a); }); };
      var age = prefs.filter(okm)[0];
      if (age == null) { for (var a = 0; a < SYN; a += 0.1) { if (okm(a)) { age = a; break; } } }
      if (age != null) this.setAge(age);
    }
  };
  // The day nearest the current one when the noon Sun is highest (overhead in the tropics).
  P.overheadDay = function () {
    var best = this.doy, bd = 1e9;
    for (var i = 0; i < this.n; i++) {
      var miss = 90 - this.facts(i).alt, g = Math.abs(i - this.doy);
      var score = miss * 100 + Math.min(g, this.n - g) * 0.01;
      if (score < bd) { bd = score; best = i; }
    }
    return best;
  };

  P.revealTask = function () {
    var tk = this.tasks[this.current];
    if (!tk || tk.state) return;
    var t = tk.t.target;
    this.stopPlay();
    if (t.kind === 'predict') {
      tk.state = 'revealed';
      this.applyShow(t.show);
      this.feedback.textContent = 'Answer: “' + t.choices[t.answer] + '”. The model now shows it.';
    } else {
      this.homePlace();
      this.showTarget(t);
      tk.state = 'revealed';
      this.feedback.textContent = 'The model now shows the answer.';
    }
    this.feedback.className = 'ms-feedback ms-revealed';
    this.nextTask();
    this.renderTasks();
  };

  // A prediction: answer first, then the model shows what happens.
  P.answerPredict = function (j) {
    var tk = this.tasks[this.current], t = tk.t.target;
    if (tk.state) return;
    this.stopPlay();
    tk.choice = j;
    tk.state = j === t.answer ? 'right' : 'predicted';
    this.applyShow(t.show);
    this.feedback.textContent = j === t.answer
      ? '✓ Good prediction! Look at the model to see why.'
      : '✗ You predicted “' + t.choices[j] + '”, but the answer is “' + t.choices[t.answer] + '”. Look at the model to see why.';
    this.feedback.className = 'ms-feedback ' + (j === t.answer ? 'ms-ok' : 'ms-bad');
    this.nextTask();
    this.renderTasks();
  };
  P.applyShow = function (show) {
    if (!show) return;
    if (show.place) this.setPlace(show.place);
    if (show.tilt != null) this.setTilt(show.tilt);
    if (show.time != null && this.cvSky) this.setSkyTime(show.time);
    if (show.day) this.setDay(this.targetDay(show.day));
    if (show.moon != null) {
      if (this.linked) { this.linked = false; if (this.linkBox) this.linkBox.checked = false; }
      this.setAge(show.moon * SYN / 8);
    }
    this.dirty.day = this.dirty.moon = true;
    this.update();
  };

  P.nextTask = function () {
    var n = this.tasks.length;
    for (var k = 1; k <= n; k++) {
      var i = (this.current + k) % n;
      if (!this.tasks[i].state) { this.current = i; return; }
    }
    if (!this.completed) {
      this.completed = true;
      var anyRevealed = this.tasks.some(function (t) { return t.state === 'revealed'; });
      this.feedback.textContent += anyRevealed ? ' All tasks done.' : ' 🎉 All tasks done!';
      this.maybeComplete();
    }
  };

  // Tells an activitygroup the activity is finished (tasks and mystery).
  P.maybeComplete = function () {
    if (this.announced) return;
    var tasksDone = !this.tasks.length || this.completed;
    var mysteryDone = !this.mystery || this.solved;
    if (!tasksDone || !mysteryDone) return;
    this.announced = true;
    var revealed = this.tasks.some(function (t) { return t.state === 'revealed'; }) || this.mysteryRevealed;
    this.el.dispatchEvent(new CustomEvent('activitygroup:complete',
      { bubbles: true, detail: { how: revealed ? 'answer' : 'check' } }));
  };

  /* ---------------------------------------------------------- mystery */
  P.buildMystery = function () {
    var self = this, box = el('div', 'ms-mystery');
    box.appendChild(el('div', 'ms-task-heading', '🕵 Where is this?'));
    box.appendChild(el('div', 'ms-mystery-text',
      'This model is set in a secret place. Collect clues with the sliders: the daylight hours through the year, ' +
      'how high the noon Sun gets and whether it is in the north or the south, which months are summer, and how the Moon looks. ' +
      'Then choose the place.'));
    var ch = el('div', 'ms-choices');
    this.mystery.choices.forEach(function (p) {
      var b = el('button', 'ms-btn ms-choice', p.name);
      b.type = 'button';
      b.addEventListener('click', function () { self.guessMystery(p, b); });
      ch.appendChild(b);
    });
    box.appendChild(ch);
    this.mysteryFeedback = el('div', 'ms-feedback');
    this.mysteryFeedback.setAttribute('aria-live', 'polite');
    box.appendChild(this.mysteryFeedback);
    if (this.cfg.reveal) {
      var rv = el('button', 'ms-btn', 'Show answer');
      rv.type = 'button';
      rv.addEventListener('click', function () { self.mysteryRevealed = true; self.solveMystery(true); });
      box.appendChild(rv);
      this.btnMysteryReveal = rv;
    }
    this.mysteryChoices = ch;
    return box;
  };
  P.guessMystery = function (p, btn) {
    if (this.solved) return;
    var secret = this.cfg.place;
    if (p.name === secret.name) { btn.classList.add('ms-answer'); this.solveMystery(false); return; }
    btn.classList.add('ms-wrong');
    btn.disabled = true;
    var msg;
    if ((p.lat < 0) !== (secret.lat < 0)) {
      msg = 'Not ' + p.name + ': it is in the other hemisphere. Check which months have the longest days, ' +
        'or which side of a growing Moon is lit.';
    } else if (Math.abs(secret.lat) < Math.abs(p.lat)) {
      msg = 'Not ' + p.name + ': the mystery place is closer to the equator. Compare the noon Sun height and ' +
        'how much the daylight hours change through the year.';
    } else {
      msg = 'Not ' + p.name + ': the mystery place is further from the equator. Compare the noon Sun height and ' +
        'how much the daylight hours change through the year.';
    }
    this.mysteryFeedback.textContent = '✗ ' + msg;
    this.mysteryFeedback.className = 'ms-feedback ms-bad';
  };
  P.solveMystery = function (revealed) {
    this.solved = true;
    var p = this.cfg.place;
    this.mysteryFeedback.textContent = (revealed ? 'It was ' : '✓ Yes! It is ') + p.name + ' (' +
      fmt1(Math.abs(p.lat)) + '° ' + (p.lat < 0 ? 'S' : 'N') + '). The model now shows its name and latitude.';
    this.mysteryFeedback.className = 'ms-feedback ' + (revealed ? 'ms-revealed' : 'ms-ok');
    Array.prototype.forEach.call(this.mysteryChoices.children, function (b) {
      b.disabled = true;
      if (b.textContent === p.name) b.classList.add('ms-answer');
    });
    if (this.btnMysteryReveal) this.btnMysteryReveal.disabled = true;
    this.dirty.day = this.dirty.moon = true;
    this.update();
    this.maybeComplete();
  };

  /* ---------------------------------------------------------- printing */
  P.buildPrintMenu = function () {
    var self = this, wrap = el('div', 'ms-print-wrap');
    var btn = el('button', 'ms-btn ms-icon', '🖨');
    btn.type = 'button';
    btn.title = 'Print';
    btn.setAttribute('aria-label', 'Print');
    btn.setAttribute('aria-haspopup', 'true');
    var menu = el('div', 'ms-print-menu');
    [['view', 'This view (with readouts)'], ['ws', 'Worksheet (blank)'], ['ans', 'Worksheet answers']].forEach(function (pair) {
      var it = el('button', 'ms-print-item', pair[1]);
      it.type = 'button';
      it.addEventListener('click', function () { menu.classList.remove('ms-open'); self.print(pair[0]); });
      menu.appendChild(it);
    });
    btn.addEventListener('click', function (e) { e.stopPropagation(); menu.classList.toggle('ms-open'); });
    document.addEventListener('click', function () { menu.classList.remove('ms-open'); });
    wrap.appendChild(btn);
    wrap.appendChild(menu);
    return wrap;
  };

  P.printCanvas = function (w, h, fn) {
    var cv = document.createElement('canvas'), k = 2;
    cv.width = w * k; cv.height = h * k;
    var ctx = cv.getContext('2d');
    ctx.setTransform(k, 0, 0, k, 0, 0);
    fn(ctx, w, h, k);
    var img = el('img', 'ms-p-img');
    img.src = cv.toDataURL('image/png');
    img.alt = '';
    return img;
  };

  // Builds the printed content: 'view' (a snapshot) or 'ws' / 'ans'.
  P.buildPrint = function (which) {
    var self = this, p = this.printBox, cfg = this.cfg;
    p.innerHTML = '';
    p.appendChild(el('div', 'ms-p-title', cfg.title || (which === 'view' ? 'Seasons and the Moon' : 'Seasons and Moon phases')));
    if (which === 'view') {
      this.draw(true);                       // in case it hasn't been on screen yet
      p.appendChild(el('div', 'ms-p-sub', this.dateText(this.doy) + ' · ' + this.placeLabel()));
      var row = el('div', 'ms-p-row');
      [this.cvOrbit, this.cvSide, this.cvNoon, this.cvStrip, this.cvMoonOrbit, this.cvMoonView].forEach(function (cv) {
        if (!cv || !cv.width) return;
        var fig = el('figure', 'ms-p-fig' + (cv === self.cvOrbit || cv === self.cvStrip ? ' ms-p-wide' : ''));
        var img = el('img', 'ms-p-img');
        img.src = cv.toDataURL('image/png');
        img.alt = '';
        fig.appendChild(img);
        fig.appendChild(el('figcaption', null, cv.parentNode.querySelector('.ms-panel-title').textContent));
        row.appendChild(fig);
      });
      p.appendChild(row);
      if (this.infoBox) { var ib = this.infoBox.cloneNode(true); ib.className = 'ms-p-info'; p.appendChild(ib); }
      if (this.moonCaption) { var mc = this.moonCaption.cloneNode(true); mc.className = 'ms-p-info'; p.appendChild(mc); }
      return;
    }

    var answers = which === 'ans', south = this.south(), place = this.placeLabel();
    // worksheets always use the real Earth's tilt
    var savedTilt = this.tilt;
    if (savedTilt !== 23.44) { this.tilt = 23.44; this.computeYear(); }
    p.appendChild(el('div', 'ms-p-name', answers ? 'Answers' : 'Name: ______________________________   Date: ______________'));

    if (this.showSeasons) {
      p.appendChild(el('div', 'ms-p-h', 'A. The Earth\'s orbit and the seasons in ' + place));
      // Four positions, lettered around the orbit.
      var order = [[90, 'A'], [180, 'B'], [270, 'C'], [0, 'D']];
      var ghosts = order.map(function (pr) {
        var d = self.events[pr[0]];
        return { doy: d, big: true, label: pr[1] + (answers ? '\n' + self.dateText(d, true) : '') };
      });
      p.appendChild(this.printCanvas(720, 400, function (ctx, w, h, k) {
        self.drawOrbit(ctx, w, h, { print: true, ghosts: ghosts, dpr: k });
      }));
      p.appendChild(el('div', 'ms-p-instr', 'The diagram shows the Earth at four places in its orbit. ' +
        'Complete the table for ' + place + ' (' + Math.abs(this.place.lat).toFixed(1) + '° ' + (south ? 'S' : 'N') + ').'));
      var pole = south ? 'South' : 'North';
      var tbl = el('table', 'ms-p-table');
      var hr = el('tr');
      ['Position', 'Month', 'Season in ' + place, pole + ' Pole tilted towards or away from the Sun?',
       'Daylight: longest, shortest or about 12 hours?'].forEach(function (t) { hr.appendChild(el('th', null, t)); });
      tbl.appendChild(hr);
      order.forEach(function (pr) {
        var d = self.events[pr[0]], f = self.facts(d), tr = el('tr');
        var mon = MONTHS[dateOf(self.year, d).getUTCMonth()];
        var sea = self.seasonOf(d);
        var towards = south ? f.dec < 0 : f.dec > 0;
        var tilt = Math.abs(f.dec) < 3 ? 'neither' : towards ? 'towards' : 'away from';
        var name = eventName(pr[0], south);
        var dl = name === 'Summer solstice' ? 'longest' : name === 'Winter solstice' ? 'shortest' : 'about 12 hours';
        [pr[1], mon, sea.charAt(0).toUpperCase() + sea.slice(1) + (name.indexOf('equinox') > 0 && self.cfg.seasons !== 'astronomical' ? ' (' + name.toLowerCase() + ')' : ''),
         tilt, dl].forEach(function (t, i) {
          var td = el('td', i === 0 ? 'ms-p-key' : null, i === 0 || answers ? t : '');
          tr.appendChild(td);
        });
        tbl.appendChild(tr);
      });
      p.appendChild(tbl);
      p.appendChild(el('div', 'ms-p-q', '1. Why is it warmer in ' + place + ' in ' + (south ? 'December' : 'June') + ' than in ' + (south ? 'June' : 'December') + '?'));
      p.appendChild(el('div', answers ? 'ms-p-ans' : 'ms-p-lines',
        answers ? 'The ' + pole + ' Pole is tilted towards the Sun, so the noon Sun is higher in the sky, sunlight is more concentrated ' +
          '(spread over a smaller area) and the days are longer. It is not because the Earth is closer to the Sun: the Earth is closest in January.' : ''));
    }

    if (this.showMoon) {
      p.appendChild(el('div', 'ms-p-h', 'B. Phases of the Moon from ' + place));
      p.appendChild(this.printCanvas(520, 330, function (ctx, w, h, k) {
        self.drawMoonOrbit(ctx, w, h, { print: true, age: null, dpr: k });
      }));
      p.appendChild(el('div', 'ms-p-instr', answers
        ? 'How the Moon looks from ' + place + ' at each numbered position:'
        : 'The diagram shows the Moon at eight places in its orbit (seen from above the North Pole). ' +
          'Shade the dark part of each Moon below to show how it looks from ' + place + ', and name the phase.'));
      p.appendChild(this.printCanvas(720, 120, function (ctx, w, h, k) {
        for (var i = 0; i < 8; i++) {
          var x = w / 16 + i * w / 8, y = 52, r = 30;
          if (answers) drawSprite(ctx, moonDiscCanvas(r, k, i * SYN / 8), x, y, r, south);
          ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.stroke();
          label(ctx, String(i + 1), x, y + r + 14, { size: 14, bold: true, colour: '#000' });
        }
      }));
      var names = el('div', 'ms-p-names');
      for (var i = 0; i < 8; i++) names.appendChild(el('div', 'ms-p-namebox', answers ? PHASES[i] : ''));
      p.appendChild(names);
      p.appendChild(el('div', 'ms-p-q', '2. Why does a growing Moon look lit on the ' + (south ? 'left' : 'right') +
        ' from ' + place + ' but on the ' + (south ? 'right' : 'left') + ' from the ' + (south ? 'northern' : 'southern') + ' hemisphere?'));
      p.appendChild(el('div', answers ? 'ms-p-ans' : 'ms-p-lines', answers
        ? 'People in the two hemispheres stand "upside down" compared with each other, so they see the Moon upside down. ' +
          'The Sun lights the same half of the Moon for everyone.' : ''));
    }
    if (savedTilt !== 23.44) { this.tilt = savedTilt; this.computeYear(); }
  };

  P.print = function (which) {
    var w = this.el, root = window;
    if (document.body.classList.contains('ms-printing')) return;
    this.stopPlay();
    this.buildPrint(which);
    var marker = document.createComment('moonseasons');
    w.parentNode.insertBefore(marker, w);
    var host = el('div', 'ms-print-host');
    document.body.appendChild(host);
    host.appendChild(w);
    document.body.classList.add('ms-printing');
    w.classList.add('ms-print-now');
    var self = this;
    function done() {
      marker.parentNode.insertBefore(w, marker);
      marker.remove();
      host.remove();
      document.body.classList.remove('ms-printing');
      w.classList.remove('ms-print-now');
      root.removeEventListener('afterprint', done);
      self.printBuiltFor = null;
      self.draw(true);
    }
    root.addEventListener('afterprint', done);
    this.printBuiltFor = which;
    setTimeout(function () { root.print(); }, 60);      // let the images decode
  };

  /* ---------------------------------------------------------- start */
  var widgets = [];
  function init() {
    document.querySelectorAll('.ms-widget[data-ms]').forEach(function (node) {
      if (node.dataset.msReady) return;
      node.dataset.msReady = '1';
      try {
        widgets.push(new MoonSeasons(node, decodeConfig(node.getAttribute('data-ms'))));
      } catch (err) {
        console.error('moonseasons:', err);
      }
    });
  }
  // Printing the whole page (Ctrl+P): each model prints its default version.
  window.addEventListener('beforeprint', function () {
    if (document.body.classList.contains('ms-printing')) return;
    widgets.forEach(function (w) {
      w.buildPrint(w.cfg.print === 'worksheet' ? 'ws' : w.cfg.print === 'answers' ? 'ans' : 'view');
    });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.MoonSeasons = { widgets: widgets, _astro: { sunAt: sunAt, findEvents: findEvents, daylight: daylight, moonAge: moonAge } };
})();
