/* ============================================================
   core.js — exact rational arithmetic, parsing, formatting, RNG
   Everything is exact (integers / fractions) — no floating point
   ============================================================ */
(function (G) {
  'use strict';
  const MQ = (G.MQ = G.MQ || {});

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  }
  function lcm(a, b) { return Math.abs((a / gcd(a, b)) * b); }

  /* ---------- Rational number ---------- */
  class Q {
    constructor(n, d) {
      if (d === undefined) d = 1;
      if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) throw new Error('Q: non-integer ' + n + '/' + d);
      if (d === 0) throw new Error('Q: division by zero');
      if (d < 0) { n = -n; d = -d; }
      const g = gcd(n, d) || 1;
      this.n = n / g; this.d = d / g;
      if (this.n === 0) { this.n = 0; this.d = 1; }
    }
    static of(x) {
      if (x instanceof Q) return x;
      if (Number.isInteger(x)) return new Q(x, 1);
      throw new Error('Q.of: not exact ' + x);
    }
    add(o) { o = Q.of(o); return new Q(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { o = Q.of(o); return new Q(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { o = Q.of(o); return new Q(this.n * o.n, this.d * o.d); }
    div(o) { o = Q.of(o); if (o.n === 0) throw new Error('Q: div by 0'); return new Q(this.n * o.d, this.d * o.n); }
    neg() { return new Q(-this.n, this.d); }
    abs() { return new Q(Math.abs(this.n), this.d); }
    pow(k) { let r = new Q(1); for (let i = 0; i < Math.abs(k); i++) r = r.mul(this); return k < 0 ? new Q(1).div(r) : r; }
    eq(o) { o = Q.of(o); return this.n === o.n && this.d === o.d; }
    cmp(o) { o = Q.of(o); const l = this.n * o.d, r = o.n * this.d; return l < r ? -1 : l > r ? 1 : 0; }
    isInt() { return this.d === 1; }
    sign() { return Math.sign(this.n); }
    toNumber() { return this.n / this.d; }
    /* terminating decimal? (denominator only 2s and 5s) */
    isTerminating() { let d = this.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; return d === 1; }
    toDecimal() {
      if (!this.isTerminating()) return null;
      let k = 0, p = 1;
      while (p % this.d !== 0) { p *= 10; k++; }
      const scaled = Math.abs(this.n) * (p / this.d);
      let s = String(scaled);
      if (k > 0) { s = s.padStart(k + 1, '0'); s = s.slice(0, s.length - k) + '.' + s.slice(s.length - k); }
      return (this.n < 0 ? '−' : '') + s;
    }
    /* plain text: −3/4 */
    toText() { return this.d === 1 ? N(this.n) : N(this.n) + '/' + this.d; }
    /* html with stacked fraction */
    html() {
      if (this.d === 1) return N(this.n);
      return (this.n < 0 ? '−' : '') + F(Math.abs(this.n), this.d);
    }
    /* html, prefer decimal when short */
    htmlDec() { const s = this.toDecimal(); return s !== null && s.length <= 8 ? s : this.html(); }
  }

  /* ---------- formatting helpers ---------- */
  function N(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function F(a, b) {
    return '<span class="fr"><span class="nu">' + a + '</span><span class="de">' + b + '</span></span>';
  }
  /* wrap math in an LTR isolate so it renders correctly inside Hebrew */
  function M(s) { return '<span class="m" dir="ltr">' + s + '</span>'; }
  function sup(s) { return '<sup>' + s + '</sup>'; }
  /* a number with parentheses if negative: (−3) */
  function P(x) {
    if (x instanceof Q) return x.sign() < 0 || !x.isInt() ? '(' + x.html() + ')' : x.html();
    return x < 0 ? '(' + N(x) + ')' : N(x);
  }
  function qh(x) { return Q.of(x).html(); }

  /* Polynomial / linear expression formatter.
     terms: array of [coef, varHtml]  (varHtml '' = constant)
     coef: integer or Q. Skips zero terms. */
  function expr(terms) {
    let out = '';
    for (const [c0, v] of terms) {
      const c = Q.of(c0);
      if (c.n === 0) continue;
      const neg = c.sign() < 0;
      const a = c.abs();
      let body;
      if (v === '') body = a.html();
      else if (a.eq(1)) body = v;
      else body = a.html() + v;
      if (out === '') out = (neg ? '−' : '') + body;
      else out += (neg ? ' − ' : ' + ') + body;
    }
    return out === '' ? '0' : out;
  }
  /* polynomial from coefficients high → low degree in variable x */
  function poly(coefs, x) {
    x = x || 'x';
    const deg = coefs.length - 1;
    const terms = coefs.map((c, i) => {
      const p = deg - i;
      return [c, p === 0 ? '' : p === 1 ? x : x + sup(p)];
    });
    return expr(terms);
  }

  /* ---------- parsing user input ---------- */
  function normalize(s) {
    return String(s).replace(/[−–—]/g, '-').replace(/,/g, '.').replace(/\s+/g, ' ').trim();
  }
  /* returns {value:Q, form:'int'|'dec'|'frac', simplest:bool} or null */
  function parse(raw) {
    // thousands separators: "12,000" → 12000 (but "0,5" stays a decimal)
    const r0 = String(raw).trim();
    if (/^[-−–]?[1-9]\d{0,2}(,\d{3})+$/.test(r0)) raw = r0.replace(/,/g, '');
    const s = normalize(raw);
    let m;
    if ((m = s.match(/^(-?)(\d{1,9})$/))) {
      return { value: new Q((m[1] ? -1 : 1) * parseInt(m[2], 10)), form: 'int', simplest: true };
    }
    if ((m = s.match(/^(-?)(\d{0,9})\.(\d{1,12})$/))) {
      const whole = m[2] === '' ? 0 : parseInt(m[2], 10);
      const frac = parseInt(m[3], 10);
      const p = Math.pow(10, m[3].length);
      const top = whole * p + frac;
      if (!Number.isSafeInteger(top)) return null;
      return { value: new Q((m[1] ? -1 : 1) * top, p), form: 'dec', simplest: true };
    }
    if ((m = s.match(/^(-?)(\d{1,9}) ?\/ ?(-?)(\d{1,9})$/))) {
      const a = parseInt(m[2], 10), b = parseInt(m[4], 10);
      if (b === 0) return null;
      const sign = (m[1] ? -1 : 1) * (m[3] ? -1 : 1);
      return { value: new Q(sign * a, b), form: 'frac', simplest: gcd(a, b) === 1 && b !== 1 };
    }
    return null;
  }

  /* ---------- seeded RNG ---------- */
  function makeRng(seed) {
    let a = (seed >>> 0) || 1;
    const next = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const R = {
      next,
      int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      nz(lo, hi) { let v; do { v = R.int(lo, hi); } while (v === 0); return v; },
      pick(arr) { return arr[Math.floor(next() * arr.length)]; },
      chance(p) { return next() < p; },
      sign() { return next() < 0.5 ? -1 : 1; },
      shuffle(arr) {
        const a2 = arr.slice();
        for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); const t = a2[i]; a2[i] = a2[j]; a2[j] = t; }
        return a2;
      }
    };
    return R;
  }

  function isPrime(n) {
    if (n < 2) return false;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  }
  function fact(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
  function nCr(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); }
  function nPr(n, k) { let r = 1; for (let i = 0; i < k; i++) r *= n - i; return r; }

  Object.assign(MQ, { Q, gcd, lcm, N, F, M, sup, P, qh, expr, poly, parse, normalize, makeRng, isPrime, fact, nCr, nPr });
})(typeof globalThis !== 'undefined' ? globalThis : window);
