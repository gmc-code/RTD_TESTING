/* tracetable directive: algorithm trace tables.
 *
 * Part 1 runs the algorithm: a small interpreter for school pseudocode and a
 * subset of Python, which records a "step" each time a line changes a
 * variable, tests a condition or prints something.
 * Part 2 builds the widget: the code with line numbers beside the trace
 * table, with Step, Check, Next row and Reveal (fill mode) or a table that
 * fills itself in (demo mode).
 */
(function (root) {
  'use strict';

  /* =====================================================================
   * Part 1: the interpreter
   * ===================================================================== */

  function TraceError(msg, line) { this.message = msg; this.line = line; }
  TraceError.prototype = Object.create(Error.prototype);
  function fail(msg) { throw new TraceError(msg); }

  // Python floats are kept as PyFloat so that 6 / 2 shows as 3.0, as in Python.
  function PyFloat(v) { this.v = v; }
  function isF(x) { return x instanceof PyFloat; }
  function isNum(x) { return typeof x === 'number' || isF(x); }
  function nv(x) { return isF(x) ? x.v : x; }

  function numText(v) {
    if (!isFinite(v)) return v > 0 ? 'inf' : (v < 0 ? '-inf' : 'nan');
    return String(Number(v.toPrecision(12)));
  }

  // How a value is shown in the table / printed. inner: inside a list.
  function show(v, py, inner) {
    if (v === null || v === undefined) return py ? 'None' : 'NULL';
    if (typeof v === 'boolean') return py ? (v ? 'True' : 'False') : (v ? 'TRUE' : 'FALSE');
    if (isF(v)) { var t = numText(v.v); return (/^-?\d+$/.test(t) ? t + '.0' : t); }
    if (typeof v === 'number') return numText(v);
    if (typeof v === 'string') return inner ? (py ? "'" + v + "'" : '"' + v + '"') : v;
    if (Array.isArray(v)) return '[' + v.map(function (x) { return show(x, py, true); }).join(', ') + ']';
    return String(v);
  }

  function kindName(v) {
    if (typeof v === 'string') return 'text';
    if (typeof v === 'boolean') return 'True/False';
    if (Array.isArray(v)) return 'a list';
    if (v === null || v === undefined) return 'None';
    return 'a number';
  }

  /* ---------------------------------------------------------- tokenizer */

  var PY_OPS = ['**=', '//=', '**', '//', '<=', '>=', '!=', '==', '+=', '-=', '*=', '/=', '%=',
    '<', '>', '=', '+', '-', '*', '/', '%', '(', ')', '[', ']', ',', '.', ':'];
  var PS_OPS = ['←', '<-', '<=', '>=', '<>', '!=', '==', '≠', '≤', '≥', '+=', '-=',
    '<', '>', '=', '+', '-', '*', '/', '%', '^', '×', '÷', '(', ')', '[', ']', ',', '.', ':'];
  var PS_WORD_OPS = { AND: 'and', OR: 'or', NOT: 'not', MOD: '%', DIV: '//', IN: 'in' };
  var OP_ALIAS = { '<-': '←', '<>': '!=', '≠': '!=', '≤': '<=', '≥': '>=', '×': '*', '÷': '/', '^': '**' };

  function unescapeStr(s) {
    return s.replace(/\\(.)/g, function (m, c) {
      return c === 'n' ? '\n' : c === 't' ? '\t' : c;
    });
  }

  function tokenize(text, py) {
    var toks = [], i = 0, n = text.length, ops = py ? PY_OPS : PS_OPS;
    while (i < n) {
      var c = text.charAt(i);
      if (/\s/.test(c)) { i++; continue; }
      var rest = text.slice(i), m;
      if ((m = rest.match(/^\d+\.\d*|^\.\d+|^\d+/))) {
        var s = m[0];
        toks.push({ t: 'num', v: (py && s.indexOf('.') >= 0) ? new PyFloat(Number(s)) : Number(s) });
        i += s.length; continue;
      }
      if ((m = rest.match(/^([fF]?)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|“[^”]*”|‘[^’]*’)/))) {
        toks.push({ t: 'str', v: unescapeStr(m[2].slice(1, -1)), f: !!m[1] });
        i += m[0].length; continue;
      }
      if ((m = rest.match(/^[A-Za-z_]\w*/))) {
        var w = m[0], up = w.toUpperCase();
        if (py) {
          if (w === 'and' || w === 'or' || w === 'not' || w === 'in') toks.push({ t: 'op', v: w });
          else if (w === 'True' || w === 'False') toks.push({ t: 'bool', v: w === 'True' });
          else if (w === 'None') toks.push({ t: 'none' });
          else toks.push({ t: 'name', v: w });
        } else {
          if (PS_WORD_OPS[up]) toks.push({ t: 'op', v: PS_WORD_OPS[up] });
          else if (up === 'TRUE' || up === 'FALSE') toks.push({ t: 'bool', v: up === 'TRUE' });
          else toks.push({ t: 'name', v: w });
        }
        i += w.length; continue;
      }
      var op = null;
      for (var k = 0; k < ops.length; k++) {
        if (rest.slice(0, ops[k].length) === ops[k]) { op = ops[k]; break; }
      }
      if (!op) fail('cannot understand "' + c + '"');
      toks.push({ t: 'op', v: OP_ALIAS[op] || op });
      i += op.length;
    }
    return toks;
  }

  /* ------------------------------------------------------- expressions */

  var CMP_OPS = { '<': 1, '>': 1, '<=': 1, '>=': 1, '==': 1, '!=': 1, '=': 1, 'in': 1 };

  function parseTokens(toks, py) {
    var i = 0;
    function isOp(v, k) { var t = toks[i + (k || 0)]; return !!t && t.t === 'op' && t.v === v; }
    function eat(v) { if (!isOp(v)) fail('expected "' + v + '"'); i++; }

    function orE() { var a = andE(); while (isOp('or')) { i++; a = { k: 'or', a: a, b: andE() }; } return a; }
    function andE() { var a = notE(); while (isOp('and')) { i++; a = { k: 'and', a: a, b: notE() }; } return a; }
    function notE() { if (isOp('not')) { i++; return { k: 'not', a: notE() }; } return cmpE(); }
    function cmpE() {
      var items = [addE()], ops = [];
      for (;;) {
        var t = toks[i];
        if (t && t.t === 'op' && CMP_OPS[t.v]) {
          if (t.v === '=' && py) fail('use == to compare (= gives a variable a value)');
          i++; ops.push(t.v === '=' ? '==' : t.v);
        } else if (isOp('not') && isOp('in', 1)) { i += 2; ops.push('not in'); }
        else break;
        items.push(addE());
      }
      return ops.length ? { k: 'cmp', ops: ops, items: items } : items[0];
    }
    function addE() {
      var a = mulE();
      while (isOp('+') || isOp('-')) { var op = toks[i++].v; a = { k: 'bin', op: op, a: a, b: mulE() }; }
      return a;
    }
    function mulE() {
      var a = unE();
      while (isOp('*') || isOp('/') || isOp('//') || isOp('%')) { var op = toks[i++].v; a = { k: 'bin', op: op, a: a, b: unE() }; }
      return a;
    }
    function unE() {
      if (isOp('-')) { i++; return { k: 'neg', a: unE() }; }
      if (isOp('+')) { i++; return unE(); }
      return powE();
    }
    function powE() {
      var a = post();
      if (isOp('**')) { i++; a = { k: 'bin', op: '**', a: a, b: unE() }; }
      return a;
    }
    function args() {
      var list = [], kw = {};
      eat('(');
      while (!isOp(')')) {
        var t = toks[i];
        if (t && t.t === 'name' && isOp('=', 1)) { i += 2; kw[t.v] = orE(); }
        else list.push(orE());
        if (!isOp(')')) eat(',');
      }
      eat(')');
      return { list: list, kw: kw };
    }
    function post() {
      var a = prim();
      for (;;) {
        if (isOp('(') && a.k === 'name') { var ar = args(); a = { k: 'call', f: a.n, args: ar.list, kw: ar.kw }; }
        else if (isOp('[')) { i++; var ix = orE(); eat(']'); a = { k: 'idx', obj: a, i: ix }; }
        else if (isOp('.') && toks[i + 1] && toks[i + 1].t === 'name') {
          var m = toks[i + 1].v; i += 2;
          var ar2 = isOp('(') ? args() : fail('"' + m + '" must be followed by ( )');
          a = { k: 'meth', obj: a, m: m, args: ar2.list };
        } else break;
      }
      return a;
    }
    function prim() {
      var t = toks[i];
      if (!t) fail('something is missing at the end');
      i++;
      if (t.t === 'num') return { k: 'const', v: t.v };
      if (t.t === 'bool') return { k: 'const', v: t.v };
      if (t.t === 'none') return { k: 'const', v: null };
      if (t.t === 'str') return t.f ? parseFString(t.v, py) : { k: 'const', v: t.v };
      if (t.t === 'name') return { k: 'name', n: t.v };
      if (t.t === 'op' && t.v === '(') {
        var e = orE();
        if (isOp(',')) {
          var items = [e];
          while (isOp(',')) { i++; if (isOp(')')) break; items.push(orE()); }
          eat(')');
          return { k: 'list', items: items };
        }
        eat(')'); return e;
      }
      if (t.t === 'op' && t.v === '[') {
        var list = [];
        while (!isOp(']')) { list.push(orE()); if (!isOp(']')) eat(','); }
        eat(']');
        return { k: 'list', items: list };
      }
      fail('did not expect "' + (t.v === undefined ? t.t : t.v) + '"');
    }
    var e = orE();
    if (i < toks.length) fail('did not expect "' + (toks[i].v === undefined ? toks[i].t : show(toks[i].v, py)) + '"');
    return e;
  }

  function parseExpr(text, py) {
    var toks = tokenize(text, py);
    if (!toks.length) fail('something is missing');
    return parseTokens(toks, py);
  }

  function parseFString(body, py) {
    var parts = [], buf = '', i = 0;
    while (i < body.length) {
      var c = body.charAt(i);
      if (c === '{' && body.charAt(i + 1) === '{') { buf += '{'; i += 2; continue; }
      if (c === '}' && body.charAt(i + 1) === '}') { buf += '}'; i += 2; continue; }
      if (c === '{') {
        var j = body.indexOf('}', i);
        if (j < 0) fail('a { in the f-string has no }');
        var inner = body.slice(i + 1, j), spec = '';
        var colon = inner.search(/:(?=[^\]\)]*$)/);
        if (colon >= 0) { spec = inner.slice(colon + 1); inner = inner.slice(0, colon); }
        if (buf) parts.push(buf); buf = '';
        parts.push({ e: parseExpr(inner, py), spec: spec });
        i = j + 1; continue;
      }
      buf += c; i++;
    }
    if (buf) parts.push(buf);
    return { k: 'fstr', parts: parts };
  }

  /* --------------------------------------------------------- evaluation */

  function toNum(x, op) {
    if (typeof x === 'boolean') return x ? 1 : 0;
    if (isNum(x)) return x;
    fail('cannot use ' + op + ' with ' + kindName(x) + (typeof x === 'string' ? ' ("' + x + '")' : ''));
  }

  function arith(op, a, b, py) {
    if (op === '+') {
      if (typeof a === 'string' || typeof b === 'string') {
        if (py && !(typeof a === 'string' && typeof b === 'string')) {
          fail('+ cannot join text and a number (use str() to turn the number into text)');
        }
        return show(a, py) + show(b, py);
      }
      if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
    }
    if (op === '*' && (typeof a === 'string' || Array.isArray(a) || typeof b === 'string' || Array.isArray(b))) {
      var seq = (typeof a === 'string' || Array.isArray(a)) ? a : b;
      var times = nv(seq === a ? b : a);
      if (typeof times !== 'number') fail('* needs a whole number to repeat text');
      if (typeof seq === 'string') return new Array(Math.max(0, times) + 1).join(seq);
      var out = []; for (var r = 0; r < times; r++) out = out.concat(seq); return out;
    }
    var x = toNum(a, op), y = toNum(b, op);
    var fl = py && (isF(x) || isF(y));
    x = nv(x); y = nv(y);
    var res;
    switch (op) {
      case '+': res = x + y; break;
      case '-': res = x - y; break;
      case '*': res = x * y; break;
      case '/':
        if (y === 0) fail('division by zero');
        return py ? new PyFloat(x / y) : x / y;
      case '//':
        if (y === 0) fail('division by zero');
        res = Math.floor(x / y); break;
      case '%':
        if (y === 0) fail('division by zero (MOD 0)');
        res = x - y * Math.floor(x / y); break;
      case '**':
        res = Math.pow(x, y); if (y < 0) fl = py; break;
      default: fail('unknown operator ' + op);
    }
    return fl ? new PyFloat(res) : res;
  }

  function same(a, b) {
    if (isNum(a) || typeof a === 'boolean') {
      if (isNum(b) || typeof b === 'boolean') return Number(nv(a)) === Number(nv(b));
      return false;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every(function (x, k) { return same(x, b[k]); });
    }
    return a === b;
  }

  function compare(op, a, b) {
    if (op === '==') return same(a, b);
    if (op === '!=') return !same(a, b);
    if (op === 'in' || op === 'not in') {
      var found;
      if (typeof b === 'string') found = typeof a === 'string' && b.indexOf(a) >= 0;
      else if (Array.isArray(b)) found = b.some(function (x) { return same(x, a); });
      else fail('"in" needs text or a list after it');
      return op === 'in' ? found : !found;
    }
    var x = nv(a), y = nv(b);
    if (typeof x === 'boolean') x = +x;
    if (typeof y === 'boolean') y = +y;
    if (typeof x !== typeof y) fail('cannot compare ' + kindName(a) + ' with ' + kindName(b) + ' using ' + op);
    switch (op) {
      case '<': return x < y;
      case '>': return x > y;
      case '<=': return x <= y;
      case '>=': return x >= y;
    }
  }

  function truthy(v) {
    if (Array.isArray(v) || typeof v === 'string') return v.length > 0;
    if (v === null || v === undefined) return false;
    return !!nv(v);
  }

  function pyRound(x, d) {
    var p = Math.pow(10, d || 0), y = x * p, f = Math.floor(y), diff = y - f;
    var r = Math.abs(diff - 0.5) < 1e-9 ? (f % 2 === 0 ? f : f + 1) : Math.round(y);
    return r / p;
  }

  function toInt(v) {
    if (typeof v === 'string') {
      if (!/^\s*[-+]?\d+\s*$/.test(v)) fail('int() cannot turn "' + v + '" into a whole number');
      return parseInt(v, 10);
    }
    var n = Number(nv(v));
    if (isNaN(n)) fail('int() needs a number');
    return Math.trunc(n);
  }
  function toFloat(v) {
    var n = typeof v === 'string' ? (/^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?\s*$/i.test(v) ? Number(v) : NaN) : Number(nv(v));
    if (isNaN(n)) fail('float() cannot turn "' + show(v, true) + '" into a number');
    return n;
  }
  function rangeList(a) {
    var ns = a.map(function (x) { var v = nv(x); if (typeof v !== 'number' || v % 1) fail('range() needs whole numbers'); return v; });
    var start = 0, stop, step = 1;
    if (ns.length === 1) stop = ns[0];
    else { start = ns[0]; stop = ns[1]; if (ns.length > 2) step = ns[2]; }
    if (!step) fail('range() step cannot be 0');
    var out = [];
    for (var v = start; step > 0 ? v < stop : v > stop; v += step) {
      out.push(v);
      if (out.length > 100000) fail('range() is too big to trace');
    }
    return out;
  }
  function seqOf(v, what) {
    if (typeof v === 'string') return v.split('');
    if (Array.isArray(v)) return v.slice();
    fail(what + ' needs text or a list, not ' + kindName(v));
  }

  function callFunc(e, ctx) {
    var py = ctx.py, name = py ? e.f : e.f.toUpperCase();
    var a = function () { return e.args.map(function (x) { return ev(x, ctx); }); };
    if (py) {
      switch (name) {
        case 'print': {
          var vals = a();
          var sep = e.kw.sep ? show(ev(e.kw.sep, ctx), true) : ' ';
          ctx.print(vals.map(function (v) { return show(v, true); }).join(sep));
          return null;
        }
        case 'input': return ctx.input(true);
        case 'int': return toInt(a()[0]);
        case 'float': return new PyFloat(toFloat(a()[0]));
        case 'str': return show(a()[0], true);
        case 'bool': return truthy(a()[0]);
        case 'len': { var s = a()[0]; if (typeof s !== 'string' && !Array.isArray(s)) fail('len() needs text or a list'); return s.length; }
        case 'abs': { var v = toNum(a()[0], 'abs()'); return isF(v) ? new PyFloat(Math.abs(v.v)) : Math.abs(v); }
        case 'round': {
          var r = a(), x = toNum(r[0], 'round()');
          if (r.length > 1) return new PyFloat(pyRound(nv(x), nv(r[1])));
          return pyRound(nv(x), 0);
        }
        case 'max': case 'min': {
          var l = a(); if (l.length === 1 && Array.isArray(l[0])) l = l[0];
          if (!l.length) fail(name + '() needs at least one value');
          return l.reduce(function (p, q) { return compare(name === 'max' ? '>' : '<', q, p) ? q : p; });
        }
        case 'sum': {
          var sl = a()[0]; if (!Array.isArray(sl)) fail('sum() needs a list');
          return sl.reduce(function (p, q) { return arith('+', p, q, true); }, 0);
        }
        case 'range': return rangeList(a());
        case 'list': return e.args.length ? seqOf(a()[0], 'list()') : [];
        case 'sorted': return seqOf(a()[0], 'sorted()').sort(function (p, q) { return compare('<', p, q) ? -1 : compare('>', p, q) ? 1 : 0; });
      }
      fail(e.f + '() is not something this trace table can run');
    }
    switch (name) {
      case 'LEN': case 'LENGTH': { var t = a()[0]; if (typeof t !== 'string' && !Array.isArray(t)) fail(e.f + '() needs text or a list'); return t.length; }
      case 'INT': case 'INTEGER': case 'TRUNC': return toInt(a()[0]);
      case 'REAL': case 'FLOAT': return toFloat(a()[0]);
      case 'STR': case 'STRING': return show(a()[0], false);
      case 'ROUND': { var rr = a(); return pyRound(toNum(rr[0], 'ROUND'), rr.length > 1 ? nv(rr[1]) : 0); }
      case 'ABS': return Math.abs(toNum(a()[0], 'ABS'));
      case 'SQRT': return Math.sqrt(toNum(a()[0], 'SQRT'));
      case 'MAX': case 'MIN': {
        var ml = a(); if (ml.length === 1 && Array.isArray(ml[0])) ml = ml[0];
        return ml.reduce(function (p, q) { return compare(name === 'MAX' ? '>' : '<', q, p) ? q : p; });
      }
      case 'UPPER': case 'UPPERCASE': return String(a()[0]).toUpperCase();
      case 'LOWER': case 'LOWERCASE': return String(a()[0]).toLowerCase();
      case 'RANDOM': case 'RAND': case 'RANDINT':
        fail(e.f + '() gives a different answer each time, so it cannot be traced');
    }
    fail(e.f + '() is not something this trace table can run');
  }

  function callMethod(e, ctx) {
    var obj = ev(e.obj, ctx), args = e.args.map(function (x) { return ev(x, ctx); }), m = e.m;
    if (typeof obj === 'string') {
      switch (m) {
        case 'upper': return obj.toUpperCase();
        case 'lower': return obj.toLowerCase();
        case 'strip': return obj.trim();
        case 'title': return obj.replace(/\w\S*/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); });
        case 'count': return obj.split(args[0]).length - 1;
        case 'find': return obj.indexOf(args[0]);
        case 'replace': return obj.split(args[0]).join(args[1]);
        case 'isdigit': return /^\d+$/.test(obj);
        case 'split': return args.length ? obj.split(args[0]) : obj.trim().split(/\s+/);
      }
    }
    if (Array.isArray(obj)) {
      switch (m) {
        case 'append': obj.push(args[0]); return null;
        case 'insert': obj.splice(nv(args[0]), 0, args[1]); return null;
        case 'pop': {
          if (!obj.length) fail('pop() from an empty list');
          var k = args.length ? nv(args[0]) : obj.length - 1; if (k < 0) k += obj.length;
          return obj.splice(k, 1)[0];
        }
        case 'remove': {
          var at = -1; obj.some(function (x, j) { if (same(x, args[0])) { at = j; return true; } return false; });
          if (at < 0) fail(show(args[0], ctx.py, true) + ' is not in the list'); obj.splice(at, 1); return null;
        }
        case 'index': {
          var ix = -1; obj.some(function (x, j) { if (same(x, args[0])) { ix = j; return true; } return false; });
          if (ix < 0) fail(show(args[0], ctx.py, true) + ' is not in the list'); return ix;
        }
        case 'count': return obj.filter(function (x) { return same(x, args[0]); }).length;
        case 'sort': obj.sort(function (p, q) { return compare('<', p, q) ? -1 : compare('>', p, q) ? 1 : 0; }); return null;
        case 'reverse': obj.reverse(); return null;
      }
    }
    fail('.' + m + '() cannot be used on ' + kindName(obj));
  }

  function indexOf(obj, i) {
    if (typeof obj !== 'string' && !Array.isArray(obj)) fail('only text and lists can use [ ]');
    var k = nv(i);
    if (typeof k !== 'number' || k % 1) fail('the position in [ ] must be a whole number');
    if (k < 0) k += obj.length;
    if (k < 0 || k >= obj.length) fail('position ' + nv(i) + ' is past the end (length ' + obj.length + ')');
    return k;
  }

  function fmtSpec(v, spec, py) {
    var m = spec.match(/^\.(\d+)f$/);
    if (m) return Number(nv(v)).toFixed(+m[1]);
    return show(v, py);
  }

  function ev(e, ctx) {
    switch (e.k) {
      case 'const': return e.v;
      case 'name':
        if (!(e.n in ctx.vars)) fail(e.n + ' is used before it has a value');
        return ctx.vars[e.n];
      case 'list': return e.items.map(function (x) { return ev(x, ctx); });
      case 'fstr': return e.parts.map(function (p) {
        return typeof p === 'string' ? p : fmtSpec(ev(p.e, ctx), p.spec, ctx.py);
      }).join('');
      case 'neg': {
        var v = toNum(ev(e.a, ctx), '-');
        return isF(v) ? new PyFloat(-v.v) : -v;
      }
      case 'not': return !truthy(ev(e.a, ctx));
      case 'and': { var a = ev(e.a, ctx); return truthy(a) ? ev(e.b, ctx) : a; }
      case 'or': { var o = ev(e.a, ctx); return truthy(o) ? o : ev(e.b, ctx); }
      case 'bin': return arith(e.op, ev(e.a, ctx), ev(e.b, ctx), ctx.py);
      case 'cmp': {
        var left = ev(e.items[0], ctx);
        for (var k = 0; k < e.ops.length; k++) {
          var right = ev(e.items[k + 1], ctx);
          if (!compare(e.ops[k], left, right)) return false;
          left = right;
        }
        return true;
      }
      case 'idx': { var obj = ev(e.obj, ctx); return obj[indexOf(obj, ev(e.i, ctx))]; }
      case 'call': return callFunc(e, ctx);
      case 'meth': return callMethod(e, ctx);
    }
    fail('cannot work out this expression');
  }

  /* ---------------------------------------------------------- statements */

  // Removes a comment (# in Python, // in pseudocode) that is not inside a string.
  function splitComment(line, py) {
    var q = null;
    for (var i = 0; i < line.length; i++) {
      var c = line.charAt(i);
      if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === '“') { q = '”'; continue; }
      if (py ? c === '#' : (c === '/' && line.charAt(i + 1) === '/')) return line.slice(0, i);
    }
    return line;
  }

  // Splits a token list at top-level commas.
  function splitCommas(toks) {
    var parts = [[]], depth = 0;
    toks.forEach(function (t) {
      if (t.t === 'op' && (t.v === '(' || t.v === '[')) depth++;
      if (t.t === 'op' && (t.v === ')' || t.v === ']')) depth--;
      if (depth === 0 && t.t === 'op' && t.v === ',') parts.push([]);
      else parts[parts.length - 1].push(t);
    });
    return parts;
  }

  var ASSIGN_OPS = { '=': 1, '←': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '//=': 1, '%=': 1, '**=': 1 };

  // name = value / a, b = b, a / x += 1 / list[i] = v ; null if not an assignment.
  function parseAssign(text, py) {
    var toks = tokenize(text, py), depth = 0, at = -1;
    for (var k = 0; k < toks.length; k++) {
      var t = toks[k];
      if (t.t === 'op' && (t.v === '(' || t.v === '[')) depth++;
      else if (t.t === 'op' && (t.v === ')' || t.v === ']')) depth--;
      else if (depth === 0 && t.t === 'op' && ASSIGN_OPS[t.v]) { at = k; break; }
    }
    if (at <= 0) return null;
    var op = toks[at].v === '←' ? '=' : toks[at].v;
    var targets = splitCommas(toks.slice(0, at)).map(function (p) {
      if (!p.length) fail('a variable name is missing before ' + toks[at].v);
      var e = parseTokens(p, py);
      if (e.k !== 'name' && e.k !== 'idx') fail('only a variable can be given a value with ' + toks[at].v);
      return e;
    });
    var rhs = toks.slice(at + 1);
    if (!rhs.length) fail('a value is missing after ' + toks[at].v);
    var values = splitCommas(rhs).map(function (p) { return parseTokens(p, py); });
    if (op !== '=' && (targets.length > 1 || values.length > 1)) fail(op + ' works on one variable at a time');
    return { k: 'assign', targets: targets, op: op, values: values };
  }

  function prepLines(src, py) {
    var raw = src.replace(/\t/g, '    ').split('\n');
    return raw.map(function (text, idx) {
      var code = splitComment(text, py).replace(/\s+$/, '');
      return { n: idx + 1, text: text, code: code.trim(), indent: code.match(/^ */)[0].length };
    }).filter(function (l) { return l.code; });
  }

  /* --- Python: blocks by indentation */
  function parsePython(src) {
    var L = prepLines(src, true), p = 0;
    function block(indent) {
      var list = [];
      while (p < L.length && L[p].indent >= indent) {
        if (L[p].indent > indent) throw new TraceError('this line is indented more than the line before it', L[p].n);
        list.push(stmt(indent));
      }
      return list;
    }
    function body(header) {
      p++;
      if (p >= L.length || L[p].indent <= header.indent) throw new TraceError('the lines after this should be indented', header.n);
      return block(L[p].indent);
    }
    function guard(ln, fn) {
      try { return fn(); } catch (err) { if (err instanceof TraceError && !err.line) err.line = ln.n; throw err; }
    }
    function stmt(indent) {
      var ln = L[p], c = ln.code, m;
      return guard(ln, function () {
        if ((m = c.match(/^if\s+(.+):$/))) {
          var s = { k: 'if', branches: [], elseBody: null };
          s.branches.push({ line: ln.n, text: m[1], cond: parseExpr(m[1], true), body: body(ln) });
          while (p < L.length && L[p].indent === indent) {
            var l2 = L[p], m2 = l2.code.match(/^elif\s+(.+):$/);
            if (m2) { s.branches.push({ line: l2.n, text: m2[1], cond: guard(l2, function () { return parseExpr(m2[1], true); }), body: body(l2) }); continue; }
            if (/^else\s*:$/.test(l2.code)) { s.elseLine = l2.n; s.elseBody = body(l2); }
            break;
          }
          return s;
        }
        if ((m = c.match(/^while\s+(.+):$/))) {
          return { k: 'while', line: ln.n, text: m[1], cond: parseExpr(m[1], true), body: body(ln) };
        }
        if ((m = c.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/))) {
          return { k: 'foreach', line: ln.n, v: m[1], iter: parseExpr(m[2], true), body: body(ln) };
        }
        if (/^(elif|else)\b/.test(c)) fail(c.split(/[\s:]/)[0] + ' needs an if before it, at the same indent');
        if (/^def\s/.test(c)) fail('functions (def) are not supported in trace tables');
        if (/:$/.test(c)) fail('this kind of line is not supported in trace tables');
        p++;
        if (c === 'break') return { k: 'break', line: ln.n };
        if (c === 'continue') return { k: 'continue', line: ln.n };
        if (c === 'pass') return { k: 'pass', line: ln.n };
        var a = parseAssign(c, true);
        if (a) { a.line = ln.n; return a; }
        return { k: 'expr', line: ln.n, e: parseExpr(c, true) };
      });
    }
    var prog = block(L.length ? L[0].indent : 0);
    if (p < L.length) throw new TraceError('this line is indented less than the first line', L[p].n);
    return prog;
  }

  /* --- pseudocode: blocks by keywords */
  var PS = {
    ifs: /^IF\s+(.+?)(\s+THEN)?$/i,
    elseif: /^(?:ELSE\s*IF|ELSEIF|ELIF)\s+(.+?)(\s+THEN)?$/i,
    els: /^ELSE:?$/i,
    endif: /^END\s*IF$/i,
    whiles: /^WHILE\s+(.+?)(\s+DO)?$/i,
    endwhile: /^END\s*WHILE$/i,
    repeat: /^REPEAT$/i,
    until: /^UNTIL\s+(.+)$/i,
    foreach: /^FOR\s+EACH\s+([A-Za-z_]\w*)\s+IN\s+(.+?)(\s+DO)?$/i,
    fors: /^FOR\s+([A-Za-z_]\w*)\s*(?:←|<-|=)\s*(.+?)\s+TO\s+(.+?)(?:\s+STEP\s+(.+?))?(\s+DO)?$/i,
    endfor: /^(END\s*FOR|NEXT(\s+[A-Za-z_]\w*)?)$/i,
    print: /^(PRINT|OUTPUT|DISPLAY|WRITE)\b\s*(.*)$/i,
    input: /^(INPUT|GET|READ)\s+(.+)$/i,
    set: /^SET\s+(.+?)\s+TO\s+(.+)$/i,
    skip: /^(BEGIN|START|END|STOP)(\s+[A-Za-z_][\w ]*)?$/i
  };
  function parsePseudo(src) {
    var L = prepLines(src, false), p = 0;
    function isEnd(c) { return PS.endif.test(c) || PS.endwhile.test(c) || PS.endfor.test(c); }
    function guard(ln, fn) {
      try { return fn(); } catch (err) { if (err instanceof TraceError && !err.line) err.line = ln.n; throw err; }
    }
    function block(stop) {
      var list = [];
      while (p < L.length && !stop(L[p].code)) {
        var s = stmt();
        if (s) list.push(s);
      }
      return list;
    }
    function expect(re, what, opener) {
      if (p >= L.length || !re.test(L[p].code)) throw new TraceError('this has no matching ' + what, opener.n);
      return L[p++];
    }
    function stmt() {
      var ln = L[p], c = ln.code, m;
      return guard(ln, function () {
        if ((m = c.match(PS.elseif)) || PS.els.test(c)) fail(c.split(/\s/)[0] + ' needs an IF before it');
        if ((m = c.match(PS.ifs))) {
          p++;
          var s = { k: 'if', branches: [], elseBody: null };
          var stopIf = function (x) { return PS.elseif.test(x) || PS.els.test(x) || PS.endif.test(x); };
          s.branches.push({ line: ln.n, text: m[1], cond: parseExpr(m[1], false), body: block(stopIf) });
          while (p < L.length) {
            var l2 = L[p], m2 = l2.code.match(PS.elseif);
            if (m2) { p++; s.branches.push({ line: l2.n, text: m2[1], cond: guard(l2, function () { return parseExpr(m2[1], false); }), body: block(stopIf) }); continue; }
            if (PS.els.test(l2.code)) { p++; s.elseLine = l2.n; s.elseBody = block(stopIf); continue; }
            break;
          }
          expect(PS.endif, 'ENDIF', ln);
          return s;
        }
        if ((m = c.match(PS.whiles))) {
          p++;
          var w = { k: 'while', line: ln.n, text: m[1], cond: parseExpr(m[1], false) };
          w.body = block(function (x) { return PS.endwhile.test(x); });
          expect(PS.endwhile, 'ENDWHILE', ln);
          return w;
        }
        if (PS.repeat.test(c)) {
          p++;
          var r = { k: 'repeat', line: ln.n };
          r.body = block(function (x) { return PS.until.test(x); });
          var u = expect(PS.until, 'UNTIL', ln);
          var mu = u.code.match(PS.until);
          r.untilLine = u.n; r.text = mu[1]; r.cond = guard(u, function () { return parseExpr(mu[1], false); });
          return r;
        }
        if ((m = c.match(PS.foreach))) {
          p++;
          var fe = { k: 'foreach', line: ln.n, v: m[1], iter: parseExpr(m[2], false) };
          fe.body = block(function (x) { return PS.endfor.test(x); });
          expect(PS.endfor, 'ENDFOR or NEXT', ln);
          return fe;
        }
        if ((m = c.match(PS.fors))) {
          p++;
          var f = { k: 'for', line: ln.n, v: m[1], start: parseExpr(m[2], false), end: parseExpr(m[3], false),
            step: m[4] ? parseExpr(m[4], false) : null };
          f.body = block(function (x) { return PS.endfor.test(x); });
          expect(PS.endfor, 'ENDFOR or NEXT', ln);
          return f;
        }
        if (isEnd(c) || PS.until.test(c)) fail(c + ' has no matching start');
        p++;
        if (PS.skip.test(c) && !/^(END|STOP)\s+(IF|WHILE|FOR)$/i.test(c)) return null;
        if ((m = c.match(PS.print))) {
          var toks = m[2] ? tokenize(m[2], false) : [];
          return { k: 'print', line: ln.n, args: toks.length ? splitCommas(toks).map(function (pt) { return parseTokens(pt, false); }) : [] };
        }
        if ((m = c.match(PS.input))) {
          var parts = splitCommas(tokenize(m[2], false)), prompt = null;
          if (parts.length && parts[0].length === 1 && parts[0][0].t === 'str') prompt = parts.shift()[0].v;
          var targets = parts.map(function (pt) {
            var e = parseTokens(pt, false);
            if (e.k !== 'name' && e.k !== 'idx') fail('INPUT needs a variable name');
            return e;
          });
          if (!targets.length) fail('INPUT needs a variable name');
          return { k: 'input', line: ln.n, targets: targets, prompt: prompt };
        }
        if (/^(BREAK|EXIT(\s+(LOOP|WHILE|FOR))?)$/i.test(c)) return { k: 'break', line: ln.n };
        if ((m = c.match(PS.set))) c = m[1] + ' ← ' + m[2];
        var a = parseAssign(c, false);
        if (a) { a.line = ln.n; return a; }
        var e = parseExpr(c, false);
        if (e.k === 'call' || e.k === 'meth') return { k: 'expr', line: ln.n, e: e };
        fail('cannot understand this line');
      });
    }
    var prog = block(function () { return false; });
    return prog;
  }

  /* --------------------------------------------------------------- run */

  var BREAK = { brk: 1 }, CONTINUE = { cont: 1 };

  function parseInputs(text) {
    var out = [], re = /\s*("([^"]*)"|'([^']*)'|“([^”]*)”|([^,]*))\s*(,|$)/g, m;
    text = String(text || '');
    if (!text.trim()) return out;
    while ((m = re.exec(text))) {
      var quoted = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4];
      out.push(quoted !== undefined ? { s: quoted, q: true } : { s: m[5].trim(), q: false });
      if (!m[6]) break;
      if (re.lastIndex >= text.length) { if (m[6] === ',') out.push({ s: '', q: false }); break; }
    }
    return out;
  }

  /* Runs the program. Returns { steps, error } where each step is
   * { line, changes: [[name, shown]], cond: bool|null, condText, out, after: {name: shown}, note } */
  function trace(src, opts) {
    var py = opts.language === 'python';
    var result = { steps: [], error: null, order: [] };
    var prog;
    try { prog = py ? parsePython(src) : parsePseudo(src); }
    catch (err) {
      if (!(err instanceof TraceError)) throw err;
      result.error = { line: err.line, msg: err.message, parse: true };
      return result;
    }
    var inputs = parseInputs(opts.inputs), ip = 0;
    var vars = Object.create(null), steps = result.steps, seenOrder = {};
    var cur = null, line = 0, work = 0, maxSteps = opts.maxSteps || 500;

    function snap() { var s = {}; for (var k in vars) s[k] = show(vars[k], py); return s; }
    function begin(n) {
      line = n;
      if (++work > 50000) fail('the algorithm ran for too long (is there a loop that never ends?)');
      cur = { line: n, assigned: [], cond: null, condText: '', out: null, before: snap(), note: '', kind: '' };
    }
    function finish() {
      var after = snap(), changes = [], seen = {};
      cur.assigned.forEach(function (nm) { if (!seen[nm]) { seen[nm] = 1; changes.push([nm, after[nm]]); } });
      for (var k in after) if (!seen[k] && after[k] !== cur.before[k]) { seen[k] = 1; changes.push([k, after[k]]); }
      changes.forEach(function (ch) { if (!seenOrder[ch[0]]) { seenOrder[ch[0]] = 1; result.order.push(ch[0]); } });
      if (changes.length || cur.cond !== null || cur.out !== null) {
        steps.push({ line: cur.line, changes: changes, cond: cur.cond, condText: cur.condText,
          out: cur.out, after: after, kind: cur.kind });
        if (steps.length > maxSteps) fail('stopped after ' + maxSteps + ' rows (is there a loop that never ends?)');
      }
      cur = null;
    }
    var ctx = {
      vars: vars, py: py,
      input: function () {
        if (ip >= inputs.length) fail('needs another input value: add it to the inputs');
        var it = inputs[ip++];
        cur.kind = cur.kind || 'input';
        if (py || it.q) return it.s;
        if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(it.s)) return Number(it.s);
        if (/^(true|false)$/i.test(it.s)) return /^true$/i.test(it.s);
        return it.s;
      },
      print: function (text) {
        cur.out = cur.out === null ? text : cur.out + '\n' + text;
        cur.kind = cur.kind || 'print';
      }
    };
    function E(e) { return ev(e, ctx); }
    function store(t, v) {
      if (t.k === 'name') { vars[t.n] = v; cur.assigned.push(t.n); return; }
      var obj = E(t.obj);
      if (!Array.isArray(obj)) fail(typeof obj === 'string' ? 'text cannot be changed one letter at a time' : 'only lists can use [ ] =');
      obj[indexOf(obj, E(t.i))] = v;
      if (t.obj.k === 'name') cur.assigned.push(t.obj.n);
    }
    function assign(s) {
      var n = s.targets.length;
      if (n > 1) {
        var vals;
        if (s.values.length === n) vals = s.values.map(E);
        else if (s.values.length === 1) {
          var v = E(s.values[0]);
          if (!Array.isArray(v) || v.length !== n) fail('there should be ' + n + ' values after =');
          vals = v.slice();
        } else fail('there should be ' + n + ' values after =');
        s.targets.forEach(function (t, k) { store(t, vals[k]); });
        return;
      }
      var val = s.values.length > 1 ? s.values.map(E) : E(s.values[0]);
      if (s.op !== '=') val = arith(s.op.slice(0, -1), E(s.targets[0]), val, py);
      store(s.targets[0], val);
    }
    function loopBody(body) {
      try { block(body); }
      catch (sig) { if (sig === BREAK) return 'break'; if (sig === CONTINUE) return 'continue'; throw sig; }
      return '';
    }
    function test(n, text, condE, kind) {
      begin(n);
      var c = truthy(E(condE));
      cur.cond = c; cur.condText = text; cur.kind = kind;
      finish();
      return c;
    }
    function block(list) { list.forEach(exec); }
    function exec(s) {
      switch (s.k) {
        case 'assign': begin(s.line); assign(s); cur.kind = cur.kind || 'assign'; finish(); return;
        case 'expr': begin(s.line); E(s.e); finish(); return;
        case 'print':
          begin(s.line);
          ctx.print(s.args.map(function (a) { return show(E(a), false); }).join(' '));
          finish(); return;
        case 'input':
          begin(s.line);
          s.targets.forEach(function (t) { store(t, ctx.input()); });
          cur.kind = 'input'; finish(); return;
        case 'if':
          for (var b = 0; b < s.branches.length; b++) {
            var br = s.branches[b];
            if (test(br.line, br.text, br.cond, 'if')) { block(br.body); return; }
          }
          if (s.elseBody) block(s.elseBody);
          return;
        case 'while':
          while (test(s.line, s.text, s.cond, 'while')) {
            if (loopBody(s.body) === 'break') break;
          }
          return;
        case 'repeat':
          for (;;) {
            if (loopBody(s.body) === 'break') break;
            if (test(s.untilLine, s.text, s.cond, 'until')) break;
          }
          return;
        case 'for': {
          line = s.line;
          var a = nv(toNum(E(s.start), 'FOR')), z = nv(toNum(E(s.end), 'FOR')), st = s.step ? nv(toNum(E(s.step), 'STEP')) : 1;
          if (!st) fail('STEP cannot be 0');
          for (var i = a; st > 0 ? i <= z + 1e-9 : i >= z - 1e-9; i += st) {
            begin(s.line); vars[s.v] = Number(i.toPrecision(12)); cur.assigned.push(s.v); cur.kind = 'for'; finish();
            if (loopBody(s.body) === 'break') break;
          }
          return;
        }
        case 'foreach': {
          line = s.line;
          var items = seqOf(E(s.iter), 'FOR ... IN');
          for (var k = 0; k < items.length; k++) {
            begin(s.line); vars[s.v] = items[k]; cur.assigned.push(s.v); cur.kind = 'for'; finish();
            if (loopBody(s.body) === 'break') break;
          }
          return;
        }
        case 'break': throw BREAK;
        case 'continue': throw CONTINUE;
        case 'pass': return;
      }
    }
    try {
      block(prog);
    } catch (err) {
      if (err === BREAK || err === CONTINUE) err = new TraceError('break / continue must be inside a loop');
      if (!(err instanceof TraceError)) throw err;
      result.error = { line: err.line || line, msg: err.message };
    }
    result.unusedInputs = Math.max(0, inputs.length - ip);
    return result;
  }

  /* =====================================================================
   * Part 2: the widget
   * ===================================================================== */

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  var PY_KW = /^(if|elif|else|while|for|in|and|or|not|break|continue|pass|True|False|None|def|return)$/;
  var PY_FN = /^(print|input|int|float|str|len|range|round|abs|max|min|sum|list|bool|sorted)$/;
  var PS_KW = /^(BEGIN|END|START|STOP|IF|THEN|ELSE|ELSEIF|ELIF|ENDIF|WHILE|DO|ENDWHILE|REPEAT|UNTIL|FOR|EACH|IN|TO|STEP|NEXT|ENDFOR|PRINT|OUTPUT|DISPLAY|WRITE|INPUT|GET|READ|SET|AND|OR|NOT|MOD|DIV|TRUE|FALSE|BREAK)$/;

  function highlight(line, py) {
    var re = py
      ? /(#.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g
      : /(\/\/.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|“[^”]*”?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/g;
    var out = '', m;
    while ((m = re.exec(line))) {
      if (m[1]) out += '<span class="tt-com">' + esc(m[1]) + '</span>';
      else if (m[2]) out += '<span class="tt-str">' + esc(m[2]) + '</span>';
      else if (m[3]) out += '<span class="tt-num">' + esc(m[3]) + '</span>';
      else if (m[4]) {
        var w = m[4];
        if (py ? PY_KW.test(w) : PS_KW.test(w.toUpperCase()) && w === w.toUpperCase()) out += '<span class="tt-kw">' + w + '</span>';
        else if (py && PY_FN.test(w)) out += '<span class="tt-fn">' + w + '</span>';
        else out += w;
      } else out += esc(m[5]);
    }
    return out;
  }

  /* ---- answer matching */
  function canon(s, exact) {
    s = String(s === null || s === undefined ? '' : s).trim().replace(/\s+/g, ' ');
    var m = s.match(/^(["'“‘])([\s\S]*)(["'”’])$/);
    if (m) s = m[2];
    if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return 'n:' + Number(s);
    var low = s.toLowerCase();
    if (/^(true|t)$/.test(low)) return 'b:true';
    if (/^(false|f)$/.test(low)) return 'b:false';
    if (/^\[.*\]$/.test(s)) return 'l:' + (exact ? s : low).replace(/["'\s]/g, '');
    return 's:' + (exact ? s : low);
  }
  function matches(given, expected, exact) {
    if (expected === null) return String(given).trim() === '';
    return canon(given, exact) === canon(expected, exact);
  }

  function storageGet(key) { try { var v = root.localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function storageSet(key, val) { try { if (val === null) root.localStorage.removeItem(key); else root.localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ } }
  function hashStr(s) { var x = 5381; for (var i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); }

  function TraceTable(el, index) {
    this.el = el;
    this.index = index;
    try { this.cfg = JSON.parse(el.getAttribute('data-tt') || '{}'); } catch (e) { this.cfg = {}; }
    var pre = el.querySelector('.tt-source');
    this.src = pre ? pre.textContent : '';
    this.py = this.cfg.language === 'python';
    this.inputs = this.cfg.inputs || '';
    this.cur = -1;
    this.timer = null;
    this.build();
    this.compute();
  }

  TraceTable.prototype.build = function () {
    var self = this, cfg = this.cfg, el = this.el;
    el.classList.add('tt-ready', 'tt-mode-' + (cfg.mode || 'fill'));
    if (cfg.title) el.appendChild(h('div', 'tt-title', cfg.title));

    var bar = this.bar = h('div', 'tt-toolbar');
    el.appendChild(bar);
    function btn(label, title, fn, cls) {
      var b = h('button', 'tt-btn' + (cls ? ' ' + cls : ''), label);
      b.type = 'button'; b.title = title;
      b.addEventListener('click', fn);
      bar.appendChild(b);
      return b;
    }
    function sep() { bar.appendChild(h('span', 'tt-sep')); }

    if (cfg.mode === 'demo') {
      this.bReset = btn('⏮ Start', 'Back to the start', function () { self.stopRun(); self.showSteps(0); });
      this.bBack = btn('◀ Back', 'Back one row', function () { self.stopRun(); self.showSteps(self.shown - 1); });
      this.bStep = btn('Step ▶', 'Run the next line that does something', function () { self.stopRun(); self.showSteps(self.shown + 1); }, 'tt-primary');
      this.bRun = btn('Run all ⏩', 'Fill in the rest, one row at a time', function () { self.toggleRun(); });
    } else {
      this.bBack = btn('◀', 'Previous row', function () { self.moveRow(-1, true); });
      this.bStep = btn('Step ▶', 'Next row: lights up the line it comes from', function () { self.moveRow(1, true); }, 'tt-primary');
      sep();
      this.bCheck = btn('Check', 'Mark the table', function () { self.check(); });
      if (cfg.reveal) {
        this.bHint = btn('Next row', 'Fill in the next row that is wrong or empty', function () { self.hint(); });
        this.bReveal = btn('Reveal', 'Fill in all the answers', function () { self.reveal(); });
      }
      this.bClear = btn('Clear', 'Empty the table and start again', function () { self.clear(); });
    }
    bar.appendChild(h('span', 'tt-spacer'));
    this.score = h('span', 'tt-score');
    bar.appendChild(this.score);
    this.bPrint = btn('🖨', 'Print this trace table', function () { self.print(); }, 'tt-print-btn');

    var body = this.body = h('div', 'tt-body tt-layout-' + (cfg.layout || 'auto'));
    el.appendChild(body);

    var left = h('div', 'tt-left');
    left.appendChild(h('div', 'tt-panel-title', this.py ? 'Python' : 'Pseudocode'));
    var ol = this.codeList = h('ol', 'tt-code');
    this.lineEls = {};
    this.src.split('\n').forEach(function (text, k) {
      var li = h('li', 'tt-line');
      li.innerHTML = highlight(text.replace(/\t/g, '    '), self.py) || ' ';
      li.setAttribute('data-line', k + 1);
      ol.appendChild(li);
      self.lineEls[k + 1] = li;
    });
    left.appendChild(ol);

    var inBox = this.inBox = h('div', 'tt-inputs');
    left.appendChild(inBox);
    this.renderInputsBox();

    var right = h('div', 'tt-right');
    right.appendChild(h('div', 'tt-panel-title', 'Trace table'));
    this.tableWrap = h('div', 'tt-table-wrap');
    right.appendChild(this.tableWrap);
    body.appendChild(left);
    body.appendChild(right);

    this.status = h('div', 'tt-status');
    el.appendChild(this.status);
  };

  TraceTable.prototype.renderInputsBox = function () {
    var self = this, box = this.inBox;
    box.innerHTML = '';
    if (!this.cfg.changeInputs && !this.inputs.trim()) { box.style.display = 'none'; return; }
    box.style.display = '';
    box.appendChild(h('span', 'tt-inputs-label', 'Inputs:'));
    if (this.cfg.changeInputs) {
      var inp = h('input', 'tt-inputs-edit');
      inp.type = 'text'; inp.value = this.inputs; inp.setAttribute('aria-label', 'Input values, separated by commas');
      var go = h('button', 'tt-btn', 'Use these');
      go.type = 'button';
      var apply = function () {
        if (inp.value === self.inputs) return;
        self.inputs = inp.value; self.stopRun(); self.compute();
      };
      go.addEventListener('click', apply);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
      box.appendChild(inp); box.appendChild(go);
    } else {
      box.appendChild(h('span', 'tt-inputs-values', parseInputs(this.inputs).map(function (x) { return x.q ? '"' + x.s + '"' : x.s; }).join(', ')));
    }
  };

  TraceTable.prototype.compute = function () {
    var cfg = this.cfg;
    var res = this.result = trace(this.src, { language: cfg.language, inputs: this.inputs, maxSteps: cfg.maxSteps });
    this.clearHighlights();
    this.setStatus('');
    if (res.error && res.error.parse) {
      this.tableWrap.innerHTML = '';
      this.disableAll(true);
      this.setStatus('Line ' + res.error.line + ': ' + res.error.msg, 'error');
      if (this.lineEls[res.error.line]) this.lineEls[res.error.line].classList.add('tt-errline');
      return;
    }
    this.disableAll(false);

    // columns
    var hide = cfg.hide || [];
    var vars = cfg.variables && cfg.variables.length ? cfg.variables.slice() : res.order.slice();
    var hasCond = res.steps.some(function (s) { return s.cond !== null; });
    var hasOut = res.steps.some(function (s) { return s.out !== null; });
    var cols = [];
    if (hide.indexOf('line') < 0) cols.push({ t: 'line', head: 'Line' });
    vars.forEach(function (v) { cols.push({ t: 'var', name: v, head: v }); });
    if (hasCond && hide.indexOf('condition') < 0) cols.push({ t: 'cond', head: 'Condition' });
    if (hasOut && hide.indexOf('output') < 0) cols.push({ t: 'out', head: 'Output' });
    this.cols = cols;

    // rows: the steps that show something in the visible columns
    var py = this.py, fillAll = cfg.fill === 'all';
    var rows = [];
    res.steps.forEach(function (s) {
      var changed = {};
      s.changes.forEach(function (c) { changed[c[0]] = c[1]; });
      var cells = [], visible = false;
      cols.forEach(function (c) {
        var exp = null, alt = null, same = false;
        if (c.t === 'line') exp = String(s.line);
        else if (c.t === 'var') {
          if (c.name in changed) { exp = changed[c.name]; visible = true; }
          else if (fillAll) { exp = (c.name in s.after) ? s.after[c.name] : null; same = exp !== null; }
          else alt = (c.name in s.after) ? s.after[c.name] : null;
        } else if (c.t === 'cond') {
          if (s.cond !== null) { exp = s.cond ? 'True' : 'False'; visible = true; }
        } else if (c.t === 'out') {
          if (s.out !== null) { exp = s.out; visible = true; }
        }
        cells.push({ exp: exp, alt: alt, same: same });
      });
      if (visible) rows.push({ step: s, cells: cells });
    });
    this.rows = rows;
    this.nReal = rows.length;
    var extra = cfg.mode === 'demo' ? 0 : (cfg.extraRows || 0);
    for (var x = 0; x < extra; x++) {
      rows.push({ step: null, cells: cols.map(function () { return { exp: null, alt: null }; }) });
    }
    this.storeKey = 'tracetable|' + location.pathname + '|' + this.index + '|' + hashStr(this.src + '|' + this.inputs + '|' + JSON.stringify(cfg));
    this.renderTable();

    if (res.error) {
      this.setStatus('Line ' + res.error.line + ': ' + res.error.msg, 'error');
    } else if (res.unusedInputs) {
      this.setStatus('Note: ' + res.unusedInputs + ' input value' + (res.unusedInputs > 1 ? 's were' : ' was') + ' not used.', 'note');
    }
  };

  TraceTable.prototype.disableAll = function (off) {
    var bs = this.bar.querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) if (!bs[i].classList.contains('tt-print-btn')) bs[i].disabled = off;
  };

  TraceTable.prototype.renderTable = function () {
    var self = this, cfg = this.cfg, demo = cfg.mode === 'demo';
    var table = h('table', 'tt-table');
    var thead = h('thead'), tr = h('tr');
    this.cols.forEach(function (c) {
      var th = h('th', 'tt-col-' + c.t, c.head);
      if (c.t === 'var') th.classList.add('tt-varname');
      tr.appendChild(th);
    });
    thead.appendChild(tr); table.appendChild(thead);
    var tbody = h('tbody');
    var saved = demo ? null : storageGet(this.storeKey);
    this.rowEls = [];
    this.inputsGrid = [];
    var prefill = demo ? 0 : Math.min(cfg.prefill || 0, this.nReal);
    this.rows.forEach(function (row, r) {
      var tr2 = h('tr', 'tt-row');
      if (r >= self.nReal) tr2.classList.add('tt-extra');
      var gridRow = [];
      row.cells.forEach(function (cell, ci) {
        var col = self.cols[ci], td = h('td', 'tt-col-' + col.t);
        var given = col.t === 'line' && cfg.lines !== 'blank' && row.step;
        if (demo) {
          td.setAttribute('data-val', cell.exp === null ? '' : cell.exp);
        } else if (given || r < prefill) {
          td.textContent = cell.exp === null ? '' : cell.exp;
          td.classList.add('tt-given');
          gridRow.push(null);
        } else if (col.t === 'line' && cfg.lines !== 'blank' && !row.step) {
          td.classList.add('tt-given');
          gridRow.push(null);
        } else {
          var inp = h('input', 'tt-cell');
          inp.type = 'text';
          inp.setAttribute('autocomplete', 'off');
          inp.setAttribute('spellcheck', 'false');
          inp.setAttribute('aria-label', 'Row ' + (r + 1) + ', ' + col.head);
          if (saved && saved.cells && saved.cells[r + ':' + ci] !== undefined) inp.value = saved.cells[r + ':' + ci];
          inp.addEventListener('focus', function () { self.setRow(r, false); });
          inp.addEventListener('input', function () { inp.classList.remove('tt-ok', 'tt-bad', 'tt-revealed'); self.save(); });
          inp.addEventListener('keydown', function (e) { self.cellKey(e, r, ci); });
          td.appendChild(inp);
          gridRow.push(inp);
        }
        tr2.appendChild(td);
      });
      tr2.addEventListener('click', function (e) { if (e.target.tagName !== 'INPUT') self.setRow(r, false); });
      tbody.appendChild(tr2);
      self.rowEls.push(tr2);
      self.inputsGrid.push(gridRow);
    });
    table.appendChild(tbody);
    this.tableWrap.innerHTML = '';
    this.tableWrap.appendChild(table);
    this.score.textContent = '';
    this.score.className = 'tt-score';
    if (demo) this.showSteps(0);
    else this.updateButtons();
  };

  TraceTable.prototype.clearHighlights = function () {
    var cur = this.el.querySelectorAll('.tt-cur, .tt-errline');
    for (var i = 0; i < cur.length; i++) cur[i].classList.remove('tt-cur', 'tt-errline');
  };

  // With :lines: blank the line is not lit up, as that would give the answer away.
  TraceTable.prototype.lineKnown = function () {
    return this.cfg.mode === 'demo' || this.cfg.lines !== 'blank';
  };

  TraceTable.prototype.setRow = function (r, focus) {
    this.clearHighlights();
    this.cur = r;
    if (r >= 0 && r < this.rowEls.length) {
      this.rowEls[r].classList.add('tt-cur');
      var row = this.rows[r];
      if (row.step && this.lineKnown(r) && this.lineEls[row.step.line]) this.lineEls[row.step.line].classList.add('tt-cur');
      if (focus) {
        var first = this.inputsGrid[r].filter(function (x) { return x; })[0];
        if (first) first.focus({ preventScroll: true });
        this.rowEls[r].scrollIntoView({ block: 'nearest' });
      }
    }
    this.updateButtons();
  };

  TraceTable.prototype.moveRow = function (d, focus) {
    var r = Math.max(0, Math.min(this.rows.length - 1, this.cur + d));
    this.setRow(r, focus);
  };

  TraceTable.prototype.updateButtons = function () {
    if (this.cfg.mode === 'demo' || !this.bBack) return;
    this.bBack.disabled = this.cur <= 0;
    this.bStep.disabled = this.cur >= this.rows.length - 1;
  };

  TraceTable.prototype.cellKey = function (e, r, ci) {
    var grid = this.inputsGrid, target = null, k;
    if (e.key === 'Enter' || (e.key === 'ArrowDown' && !e.altKey)) {
      for (k = r + 1; k < grid.length && !target; k++) target = grid[k][ci];
    } else if (e.key === 'ArrowUp') {
      for (k = r - 1; k >= 0 && !target; k--) target = grid[k][ci];
    } else return;
    e.preventDefault();
    if (target) target.focus();
  };

  TraceTable.prototype.save = function () {
    var cells = {}, any = false;
    this.inputsGrid.forEach(function (row, r) {
      row.forEach(function (inp, ci) { if (inp && inp.value !== '') { cells[r + ':' + ci] = inp.value; any = true; } });
    });
    storageSet(this.storeKey, any ? { cells: cells } : null);
  };

  TraceTable.prototype.eachCell = function (fn) {
    var self = this;
    this.inputsGrid.forEach(function (row, r) {
      row.forEach(function (inp, ci) { if (inp) fn(inp, self.rows[r].cells[ci], r, ci); });
    });
  };

  TraceTable.prototype.cellRight = function (inp, cell) {
    var exact = this.cfg.match === 'exact', v = inp.value;
    if (matches(v, cell.exp, exact)) return true;
    // An unchanged variable may be left blank or have its current value written again.
    return cell.exp === null && cell.alt !== null && matches(v, cell.alt, exact);
  };

  TraceTable.prototype.check = function () {
    var self = this, right = 0, total = 0, firstBad = -1;
    this.eachCell(function (inp, cell, r) {
      inp.classList.remove('tt-ok', 'tt-bad');
      var filled = inp.value.trim() !== '';
      if (cell.exp === null && !filled) return;
      total++;
      if (self.cellRight(inp, cell)) {
        right++;
        if (filled) inp.classList.add('tt-ok');
      } else {
        inp.classList.add('tt-bad');
        if (firstBad < 0) firstBad = r;
      }
    });
    if (total === 0) { this.setScore('Nothing to check yet.', ''); return; }
    if (right === total) this.setScore('All correct! ✓', 'tt-good');
    else this.setScore(right + ' of ' + total + ' correct', 'tt-part');
    if (firstBad >= 0) this.setRow(firstBad, false);
  };

  TraceTable.prototype.fillRow = function (r) {
    var self = this;
    this.inputsGrid[r].forEach(function (inp, ci) {
      if (!inp) return;
      var cell = self.rows[r].cells[ci];
      if (!self.cellRight(inp, cell) || (cell.exp !== null && inp.value.trim() === '')) {
        inp.value = cell.exp === null ? '' : cell.exp;
        inp.classList.remove('tt-bad', 'tt-ok');
        if (cell.exp !== null) inp.classList.add('tt-revealed');
      }
    });
  };

  TraceTable.prototype.hint = function () {
    var self = this;
    for (var r = 0; r < this.rows.length; r++) {
      var needs = this.inputsGrid[r].some(function (inp, ci) {
        if (!inp) return false;
        var cell = self.rows[r].cells[ci];
        return !self.cellRight(inp, cell) || (cell.exp !== null && inp.value.trim() === '' );
      });
      if (needs) {
        this.fillRow(r);
        this.setRow(r, false);
        this.save();
        this.setScore('Row ' + (r + 1) + ' filled in.', '');
        return;
      }
    }
    this.setScore('All the rows are already right.', 'tt-good');
  };

  TraceTable.prototype.reveal = function () {
    for (var r = 0; r < this.rows.length; r++) this.fillRow(r);
    this.save();
    this.setScore('Answers shown.', '');
  };

  TraceTable.prototype.clear = function () {
    this.eachCell(function (inp) { inp.value = ''; inp.classList.remove('tt-ok', 'tt-bad', 'tt-revealed'); });
    storageSet(this.storeKey, null);
    this.setScore('', '');
    this.setRow(-1, false);
  };

  TraceTable.prototype.setScore = function (text, cls) {
    this.score.textContent = text;
    this.score.className = 'tt-score' + (cls ? ' ' + cls : '');
  };

  TraceTable.prototype.setStatus = function (text, kind) {
    this.status.textContent = text;
    this.status.className = 'tt-status' + (kind ? ' tt-status-' + kind : '');
  };

  /* ---- demo mode */
  TraceTable.prototype.describe = function (s) {
    var py = this.py, parts = [];
    if (s.cond !== null) {
      var txt = '"' + s.condText + '" is ' + (s.cond ? 'True' : 'False');
      var why = {
        'if': s.cond ? ', so this branch runs.' : ', so this branch is skipped.',
        'while': s.cond ? ', so the loop body runs.' : ', so the loop ends.',
        'until': s.cond ? ', so the loop stops.' : ', so the loop repeats.'
      }[s.kind] || '.';
      parts.push(txt + why);
    }
    s.changes.forEach(function (c) {
      var extra = s.kind === 'input' ? ' (typed in)' : s.kind === 'for' ? ' (next value in the loop)' : '';
      parts.push(c[0] + ' is now ' + (/^-?[\d.]+$|^\[|^(True|False|TRUE|FALSE)$/.test(c[1]) ? c[1] : '"' + c[1] + '"') + extra + '.');
    });
    if (s.out !== null) parts.push('Output: ' + s.out);
    return 'Line ' + s.line + ': ' + parts.join(' ');
  };

  TraceTable.prototype.showSteps = function (n) {
    var total = this.rows.length;
    n = Math.max(0, Math.min(total, n));
    this.shown = n;
    var self = this;
    this.rowEls.forEach(function (tr, r) {
      var on = r < n;
      tr.classList.toggle('tt-hidden-row', !on);
      var tds = tr.children;
      for (var k = 0; k < tds.length; k++) {
        var v = tds[k].getAttribute('data-val');
        tds[k].textContent = on ? v : '';
        var cell = self.rows[r].cells[k];
        tds[k].classList.toggle('tt-same', on && !!cell.same);
      }
    });
    this.clearHighlights();
    if (n > 0) {
      var row = this.rows[n - 1];
      this.rowEls[n - 1].classList.add('tt-cur');
      if (this.lineEls[row.step.line]) this.lineEls[row.step.line].classList.add('tt-cur');
      this.rowEls[n - 1].scrollIntoView({ block: 'nearest' });
      this.setStatus(this.describe(row.step), '');
    } else {
      this.setStatus(total ? 'Press Step to run the first line.' : '', '');
    }
    if (n === total && total) {
      var res = this.result;
      if (res.error) this.setStatus('Line ' + res.error.line + ': ' + res.error.msg, 'error');
      this.setScore('Finished: ' + total + ' row' + (total > 1 ? 's' : ''), 'tt-good');
    } else this.setScore('', '');
    this.bBack.disabled = n === 0;
    this.bReset.disabled = n === 0;
    this.bStep.disabled = n === total;
    this.bRun.disabled = n === total && !this.timer;
  };

  TraceTable.prototype.toggleRun = function () {
    var self = this;
    if (this.timer) { this.stopRun(); return; }
    if (this.shown >= this.rows.length) this.showSteps(0);
    this.bRun.textContent = 'Pause ⏸';
    this.timer = setInterval(function () {
      if (self.shown >= self.rows.length) { self.stopRun(); return; }
      self.showSteps(self.shown + 1);
    }, 700);
  };

  TraceTable.prototype.stopRun = function () {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    if (this.bRun) { this.bRun.textContent = 'Run all ⏩'; this.bRun.disabled = this.shown >= this.rows.length; }
  };

  TraceTable.prototype.print = function () {
    var els = document.querySelectorAll('.tt-widget');
    for (var i = 0; i < els.length; i++) els[i].classList.toggle('tt-print-this', els[i] === this.el);
    document.body.classList.add('tt-printing');
    var done = function () {
      document.body.classList.remove('tt-printing');
      root.removeEventListener('afterprint', done);
    };
    root.addEventListener('afterprint', done);
    root.print();
  };

  function init() {
    var els = document.querySelectorAll('.tt-widget:not(.tt-ready)');
    for (var i = 0; i < els.length; i++) {
      try { new TraceTable(els[i], i); }
      catch (err) { if (root.console) console.error('tracetable:', err); }
    }
  }

  root.TraceTableEngine = { trace: trace, show: show, canon: canon, matches: matches };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
