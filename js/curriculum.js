/* ============================================================
   curriculum.js — worlds, skills and question generators
   Each generator: (R, d) => question   (d = difficulty 1..3)
   question = {
     text:  Hebrew html (instruction),
     math:  optional big LTR math line,
     ans:   {type:'num', value:Q, mode:'any'|'simplest'}
          | {type:'choice', choices:[html...], correct:0}   (correct listed first; engine shuffles)
          | {type:'fields', template:'html with [0] [1]', values:[Q...], unordered:bool}
     wrong: [Q...]   optional plausible mistakes (for num → multiple choice)
     dec:   true if answers should be shown as decimals
     sol:   [html lines]   step-by-step explanation
     chk:   function(answerNumbers) -> bool   independent float check (for tests)
   }
   ============================================================ */
(function (G) {
  'use strict';
  const MQ = G.MQ;
  const { Q, gcd, lcm, N, F, M, sup, P, expr, poly, isPrime, fact, nCr, nPr } = MQ;

  const near = (a, b) => Math.abs(a - b) < 1e-6 * (1 + Math.abs(b));
  const q = (n, d) => new Q(n, d === undefined ? 1 : d);
  const num = (value, extra) => Object.assign({ ans: { type: 'num', value: Q.of(value), mode: 'any' } }, extra || {});
  const choice = (correct, others) => ({ type: 'choice', choices: [correct].concat(others), correct: 0 });
  const fields = (template, values, unordered) => ({ type: 'fields', template, values: values.map(Q.of), unordered: !!unordered });
  const SQ = (x) => '√<span class="rad">' + x + '</span>';
  const LOG = (b) => 'log<sub>' + b + '</sub>';
  const INT = (a, b) => '<span class="intg">∫<span class="lim"><sup>' + b + '</sup><sub>' + a + '</sub></span></span>';
  const dec = (n, p) => q(n, Math.pow(10, p));            // n / 10^p
  const D = (x) => Q.of(x).toDecimal();                   // decimal string
  const pt = (x, y) => '(' + Q.of(x).html() + ', ' + Q.of(y).html() + ')';
  const coefX = (a, v) => (a === 1 ? v : a === -1 ? '−' + v : N(a) + v); // a·v as leading term
  const pre = (a) => (a === 1 ? '' : a === -1 ? '−' : N(a));             // coefficient before (
  const tail = (s) => (s === '0' ? '' : s[0] === '−' ? ' − ' + s.slice(1) : ' + ' + s);
  const mixed = (w, a, b) => N(w) + F(a, b);

  /* ===================== כיתה ה' ===================== */

  function g5_mult(R, d) {
    const div = R.chance(0.45);
    if (!div) {
      let a, b;
      if (d === 1) { a = R.int(12, 99); b = R.int(3, 9); if (R.chance(0.4)) a = R.int(101, 499); }
      else if (d === 2) { a = R.int(12, 99); b = R.int(12, 49); }
      else { a = R.int(102, 899); b = R.int(12, 79); }
      const ans = a * b;
      const sol = [];
      if (b >= 10) {
        const t = Math.floor(b / 10) * 10, o = b % 10;
        sol.push('מפרקים את ' + M(N(b)) + ' לעשרות ויחידות: ' + M(b + ' = ' + t + (o ? ' + ' + o : '')));
        sol.push(M(a + ' × ' + t + ' = ' + a * t) + (o ? ' ,   ' + M(a + ' × ' + o + ' = ' + a * o) : ''));
        if (o) sol.push('מחברים: ' + M(a * t + ' + ' + a * o + ' = ' + ans));
      } else {
        const h = Math.floor(a / 10) * 10, o = a % 10;
        sol.push('מפרקים: ' + M(a + ' × ' + b + ' = ' + h + ' × ' + b + (o ? ' + ' + o + ' × ' + b : '')));
        sol.push(M(h * b + (o ? ' + ' + o * b : '') + ' = ' + ans));
      }
      return num(ans, { text: 'חשבו:', math: M(a + ' × ' + b), wrong: [ans + 10, ans - b, a * (b + 1), ans + 100].filter((x) => x > 0), sol, chk: (v) => v[0] === a * b });
    }
    let b, qq;
    if (d === 1) { b = R.int(2, 9); qq = R.int(11, 99); }
    else if (d === 2) { b = R.int(3, 9); qq = R.int(102, 999); }
    else { b = R.int(12, 25); qq = R.int(11, 89); }
    const a = b * qq;
    return num(qq, {
      text: 'חשבו:', math: M(a + ' ÷ ' + b),
      wrong: [qq + 1, qq - 1, qq + 10, qq * 10].filter((x) => x > 0),
      sol: ['מחפשים מספר שכשכופלים אותו ב-' + M(N(b)) + ' מקבלים ' + M(N(a)) + '.', 'בדיקה: ' + M(qq + ' × ' + b + ' = ' + a) + ' ✓'],
      chk: (v) => v[0] * b === a
    });
  }

  function g5_order(R, d) {
    const T = d === 1 ? R.pick([1, 2, 3]) : d === 2 ? R.pick([2, 3, 4, 5]) : R.pick([4, 5, 6, 7]);
    let txt, ans, ltr, sol;
    if (T === 1) {
      const a = R.int(2, 30), b = R.int(2, 9), c = R.int(2, 9);
      txt = a + ' + ' + b + ' × ' + c; ans = a + b * c; ltr = (a + b) * c;
      sol = ['קודם כפל: ' + M(b + ' × ' + c + ' = ' + b * c), 'אחר כך חיבור: ' + M(a + ' + ' + b * c + ' = ' + ans)];
    } else if (T === 2) {
      const a = R.int(3, 12), b = R.int(3, 12); const c = R.int(1, a * b - 1);
      txt = a + ' × ' + b + ' − ' + c; ans = a * b - c; ltr = ans;
      const w = a * (b - c); ltr = w;
      sol = ['קודם כפל: ' + M(a + ' × ' + b + ' = ' + a * b), 'אחר כך חיסור: ' + M(a * b + ' − ' + c + ' = ' + ans)];
    } else if (T === 3) {
      const c = R.int(2, 9), k = R.int(2, 12), b = c * k, a = R.int(k + 1, 60);
      txt = a + ' − ' + b + ' ÷ ' + c; ans = a - k; ltr = (a - b) / c;
      sol = ['קודם חילוק: ' + M(b + ' ÷ ' + c + ' = ' + k), 'אחר כך חיסור: ' + M(a + ' − ' + k + ' = ' + ans)];
    } else if (T === 4) {
      const a = R.int(2, 15), b = R.int(2, 15), c = R.int(2, 9);
      txt = '(' + a + ' + ' + b + ') × ' + c; ans = (a + b) * c; ltr = a + b * c;
      sol = ['קודם מה שבסוגריים: ' + M(a + ' + ' + b + ' = ' + (a + b)), 'אחר כך: ' + M((a + b) + ' × ' + c + ' = ' + ans)];
    } else if (T === 5) {
      const a = R.int(2, 9), c = R.int(1, 15), b = c + R.int(1, 12);
      txt = a + ' × (' + b + ' − ' + c + ')'; ans = a * (b - c); ltr = a * b - c;
      sol = ['קודם הסוגריים: ' + M(b + ' − ' + c + ' = ' + (b - c)), 'אחר כך: ' + M(a + ' × ' + (b - c) + ' = ' + ans)];
    } else if (T === 6) {
      const a = R.int(2, 20), b = R.int(2, 9), c = R.int(2, 9), e = R.int(2, 9), k = R.int(1, Math.min(9, a + b * c - 1)), dd = e * k;
      txt = a + ' + ' + b + ' × ' + c + ' − ' + dd + ' ÷ ' + e; ans = a + b * c - k; ltr = ((a + b) * c - dd) / e;
      sol = ['כפל וחילוק קודם: ' + M(b + ' × ' + c + ' = ' + b * c) + ' ,  ' + M(dd + ' ÷ ' + e + ' = ' + k), 'עכשיו משמאל לימין: ' + M(a + ' + ' + b * c + ' − ' + k + ' = ' + ans)];
    } else {
      const b = R.int(1, 10), a = b + R.int(1, 9), c = R.int(2, 9), dd = R.int(2, 9), e = R.int(2, 9);
      txt = '(' + a + ' − ' + b + ') × ' + c + ' + ' + dd + ' × ' + e; ans = (a - b) * c + dd * e; ltr = ((a - b) * c + dd) * e;
      sol = ['סוגריים: ' + M(a + ' − ' + b + ' = ' + (a - b)), 'כפל: ' + M((a - b) + ' × ' + c + ' = ' + (a - b) * c) + ' ,  ' + M(dd + ' × ' + e + ' = ' + dd * e), 'חיבור: ' + M((a - b) * c + ' + ' + dd * e + ' = ' + ans)];
    }
    const wrong = [ans + 1, ans - 1, ans + 10];
    if (Number.isInteger(ltr) && ltr >= 0 && ltr !== ans) wrong.unshift(ltr);
    sol.unshift('סדר פעולות: סוגריים ← כפל וחילוק ← חיבור וחיסור.');
    return num(ans, { text: 'חשבו לפי סדר פעולות החשבון:', math: M(txt), wrong, sol, chk: (v) => v[0] === ans });
  }

  const DIV_RULE = {
    2: 'מספר מתחלק ב-2 אם ספרת האחדות זוגית (0, 2, 4, 6, 8).',
    3: 'מספר מתחלק ב-3 אם סכום הספרות שלו מתחלק ב-3.',
    4: 'מספר מתחלק ב-4 אם המספר שנוצר משתי הספרות האחרונות מתחלק ב-4.',
    5: 'מספר מתחלק ב-5 אם ספרת האחדות היא 0 או 5.',
    6: 'מספר מתחלק ב-6 אם הוא מתחלק גם ב-2 וגם ב-3.',
    9: 'מספר מתחלק ב-9 אם סכום הספרות שלו מתחלק ב-9.',
    10: 'מספר מתחלק ב-10 אם ספרת האחדות היא 0.'
  };
  const digitSum = (n) => String(n).split('').reduce((s, c) => s + +c, 0);
  function smallestFactor(n) { for (let i = 2; i * i <= n; i++) if (n % i === 0) return i; return n; }

  function g5_div(R, d) {
    const T = d === 1 ? R.pick(['div', 'prime']) : d === 2 ? R.pick(['div', 'prime', 'gcd', 'lcm']) : R.pick(['gcd', 'lcm', 'prime', 'div']);
    if (T === 'div') {
      const k = d === 1 ? R.pick([2, 5, 10, 3]) : R.pick([3, 4, 6, 9]);
      const lo = d === 1 ? 100 : 1000, hi = d === 1 ? 999 : 9999;
      const good = k * R.int(Math.ceil(lo / k), Math.floor(hi / k));
      const bad = [];
      while (bad.length < 3) { const x = R.int(lo, hi); if (x % k !== 0 && !bad.includes(x)) bad.push(x); }
      const sol = [DIV_RULE[k]];
      if (k === 3 || k === 9 || k === 6) sol.push('סכום הספרות של ' + M(N(good)) + ' הוא ' + M(N(digitSum(good))) + '.');
      sol.push(M(good + ' ÷ ' + k + ' = ' + good / k) + ' ✓');
      return { text: 'איזה מהמספרים מתחלק ב-' + M(N(k)) + ' בלי שארית?', ans: choice(M(N(good)), bad.map((x) => M(N(x)))), sol, chkChoice: (i, list) => [good].concat(bad)[i] % k === 0 };
    }
    if (T === 'prime') {
      const primes = []; for (let i = d === 1 ? 11 : 23; i < (d === 1 ? 60 : 110); i++) if (isPrime(i)) primes.push(i);
      const p = R.pick(primes);
      const traps = d === 1 ? [15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57] : [51, 57, 63, 69, 77, 81, 87, 91, 93, 99, 111, 117, 119, 133];
      const bad = R.shuffle(traps).slice(0, 3);
      const sol = ['מספר ראשוני מתחלק רק ב-1 ובעצמו.', M(N(p)) + ' לא מתחלק באף מספר אחר, ולכן הוא ראשוני.'];
      bad.forEach((x) => { const f = smallestFactor(x); sol.push(M(x + ' = ' + f + ' × ' + x / f) + ' ולכן הוא לא ראשוני.'); });
      return { text: 'איזה מהמספרים הוא <b>מספר ראשוני</b>?', ans: choice(M(N(p)), bad.map((x) => M(N(x)))), sol, chkChoice: (i) => isPrime([p].concat(bad)[i]) };
    }
    if (T === 'gcd') {
      let g, x, y;
      do { g = R.int(2, d === 3 ? 18 : 12); x = R.int(2, 9); y = R.int(2, 9); } while (x === y || gcd(x, y) !== 1);
      const a = g * x, b = g * y;
      return num(g, {
        text: 'מהו <b>המחלק המשותף הגדול ביותר</b> (ממ״ג) של המספרים?', math: M(a + ' , ' + b),
        wrong: [g * 2, Math.max(1, g / 2 | 0), x * y, g + 1].filter((v) => v !== g && v > 0),
        sol: [M(a + ' = ' + g + ' × ' + x) + ' ,  ' + M(b + ' = ' + g + ' × ' + y), 'ל-' + M(N(x)) + ' ול-' + M(N(y)) + ' אין מחלק משותף חוץ מ-1, לכן הממ״ג הוא ' + M(N(g)) + '.'],
        chk: (v) => a % v[0] === 0 && b % v[0] === 0 && gcd(a / v[0], b / v[0]) === 1
      });
    }
    let a, b, L;
    do { a = R.int(3, d === 3 ? 24 : 15); b = R.int(3, d === 3 ? 24 : 15); L = lcm(a, b); } while (a === b || L > 180 || L === Math.max(a, b) && R.chance(0.7));
    const big = Math.max(a, b), small = Math.min(a, b);
    const mults = []; for (let m = big; m <= L; m += big) mults.push(m);
    return num(L, {
      text: 'מהי <b>הכפולה המשותפת הקטנה ביותר</b> (כמ״ק) של המספרים?', math: M(a + ' , ' + b),
      wrong: [a * b, L + big, L / 2 | 0, big].filter((v) => v !== L && v > 0),
      sol: ['כותבים כפולות של ' + M(N(big)) + ': ' + M(mults.join(', ')), 'הראשונה שמתחלקת גם ב-' + M(N(small)) + ' היא ' + M(N(L)) + '.'],
      chk: (v) => { const x = v[0]; if (x % a || x % b) return false; for (let t = 1; t < x; t++) if (t % a === 0 && t % b === 0) return false; return true; }
    });
  }

  function coprimePair(R, maxDen) {
    let a, b; do { b = R.int(2, maxDen); a = R.int(1, b - 1); } while (gcd(a, b) !== 1); return [a, b];
  }

  function g5_fracbasic(R, d) {
    const T = d === 1 ? R.pick(['simp', 'expand', 'cmp']) : d === 2 ? R.pick(['simp', 'cmp', 'mixed', 'expand']) : R.pick(['simp', 'cmp', 'mixed', 'whole']);
    if (T === 'simp') {
      const [a, b] = coprimePair(R, d === 1 ? 9 : 12); const k = d === 1 ? R.int(2, 5) : R.int(3, 12);
      return {
        text: 'צמצמו את השבר עד הסוף:', math: M(F(a * k, b * k)),
        ans: { type: 'num', value: q(a, b), mode: 'simplest' },
        wrong: [q(a + 1, b), q(a, b + 1), q(a * k, b)],
        sol: ['מחלקים את המונה ואת המכנה במחלק המשותף הגדול ביותר: ' + M(N(k)), M(F(a * k, b * k) + ' = ' + F(a * k + ' ÷ ' + k, b * k + ' ÷ ' + k) + ' = ' + F(a, b))],
        chk: (v) => near(v[0], a / b)
      };
    }
    if (T === 'expand') {
      const [a, b] = coprimePair(R, 9); const k = R.int(2, 9);
      return num(a * k, {
        text: 'מה המונה החסר?', math: M(F(a, b) + ' = ' + F('?', b * k)),
        wrong: [a + k, a * k + 1, b * k - a],
        sol: ['המכנה גדל פי ' + M(N(k)) + ' ' + M('(' + b + ' × ' + k + ' = ' + b * k + ')'), 'לכן גם המונה גדל פי ' + M(N(k)) + ': ' + M(a + ' × ' + k + ' = ' + a * k)],
        chk: (v) => near(v[0] / (b * k), a / b)
      });
    }
    if (T === 'cmp') {
      let a, b, c, e;
      do { [a, b] = coprimePair(R, d === 1 ? 8 : 12); [c, e] = coprimePair(R, d === 1 ? 8 : 12); } while (b === e || a * e === c * b || (d > 1 && Math.abs(a / b - c / e) > 0.25));
      const cmp = a * e > c * b ? '&gt;' : '&lt;';
      const other = cmp === '&gt;' ? '&lt;' : '&gt;';
      const L = lcm(b, e);
      return {
        text: 'איזה משפט נכון?',
        ans: choice(M(F(a, b) + ' ' + cmp + ' ' + F(c, e)), [M(F(a, b) + ' ' + other + ' ' + F(c, e)), M(F(a, b) + ' = ' + F(c, e))]),
        sol: ['מביאים למכנה משותף ' + M(N(L)) + ':', M(F(a, b) + ' = ' + F(a * L / b, L)) + ' ,  ' + M(F(c, e) + ' = ' + F(c * L / e, L)), 'משווים מונים: ' + M((a * L / b) + ' ' + cmp + ' ' + (c * L / e))],
        chkChoice: (i) => i === 0
      };
    }
    if (T === 'mixed') {
      const [a, b] = coprimePair(R, 9); const w = R.int(1, 9);
      return num(w * b + a, {
        text: 'הפכו את המספר המעורב לשבר. מה המונה?', math: M(mixed(w, a, b) + ' = ' + F('?', b)),
        wrong: [w * a + b, w + a, w * b],
        sol: ['כופלים את השלמים במכנה ומוסיפים את המונה:', M(w + ' × ' + b + ' + ' + a + ' = ' + (w * b + a))],
        chk: (v) => near(v[0] / b, w + a / b)
      });
    }
    const [a, b] = coprimePair(R, 9); const w = R.int(1, 9); const n = w * b + a;
    return num(w, {
      text: 'כמה שלמים יש בשבר?', math: M(F(n, b)),
      wrong: [w + 1, w - 1, a].filter((x) => x >= 0 && x !== w),
      sol: [M(n + ' ÷ ' + b + ' = ' + w) + ' ושארית ' + M(N(a)), 'לכן ' + M(F(n, b) + ' = ' + mixed(w, a, b))],
      chk: (v) => v[0] === Math.floor(n / b)
    });
  }

  function g5_fracadd(R, d) {
    const minus = R.chance(0.45);
    let A, B, show;
    if (d === 1) {
      const b = R.int(3, 12); let a = R.int(1, b - 1), c = R.int(1, b - 1);
      if (minus && a < c) [a, c] = [c, a];
      if (minus && a === c) a = Math.min(b - 1, c + 1), c = a - 1 || 1;
      A = q(a, b); B = q(c, b); show = F(a, b) + (minus ? ' − ' : ' + ') + F(c, b);
      const res = minus ? A.sub(B) : A.add(B);
      if (res.sign() < 0) return g5_fracadd(R, d);
      return num(res, {
        text: 'חשבו (אפשר לענות בשבר מצומצם או לא):', math: M(show),
        wrong: [q(minus ? a - c : a + c, b + b), q(a * c, b), res.add(q(1, b))].filter((x) => x.sign() > 0),
        sol: ['המכנים שווים, לכן ' + (minus ? 'מחסרים' : 'מחברים') + ' רק את המונים:', M(show + ' = ' + F(minus ? a - c : a + c, b) + (res.d === b ? '' : ' = ' + res.html())) + (res.d === b ? '' : ' (מצמצמים)')],
        chk: (v) => near(v[0], minus ? a / b - c / b : a / b + c / b)
      });
    }
    let w1 = 0, w2 = 0, a, b, c, e;
    do { [a, b] = coprimePair(R, 10); [c, e] = coprimePair(R, 10); } while (b === e || lcm(b, e) > 60);
    if (d === 3) { w1 = R.int(2, 6); w2 = R.int(1, w1 - 1); }
    A = q(w1 * b + a, b); B = q(w2 * e + c, e);
    if (minus && A.cmp(B) < 0) { [A, B] = [B, A]; [a, b, c, e, w1, w2] = [c, e, a, b, w2, w1]; }
    const res = minus ? A.sub(B) : A.add(B);
    const L = lcm(b, e);
    show = (w1 ? mixed(w1, a, b) : F(a, b)) + (minus ? ' − ' : ' + ') + (w2 ? mixed(w2, c, e) : F(c, e));
    const sol = ['מכנה משותף: ' + M(N(L))];
    if (d === 3) sol.push('הופכים לשברים: ' + M(A.html() + (minus ? ' − ' : ' + ') + B.html()));
    sol.push('מרחיבים: ' + M(F(A.n * (L / A.d), L) + (minus ? ' − ' : ' + ') + F(B.n * (L / B.d), L)));
    const top = minus ? A.n * (L / A.d) - B.n * (L / B.d) : A.n * (L / A.d) + B.n * (L / B.d);
    sol.push('ומקבלים: ' + M(F(top, L) + (q(top, L).d === L ? '' : ' = ' + res.html())));
    if (!res.isInt() && res.n > res.d) sol.push('כמספר מעורב: ' + M(mixed(Math.floor(res.n / res.d), res.n % res.d, res.d)));
    return num(res, {
      text: 'חשבו:', math: M(show),
      wrong: [q(minus ? Math.abs(a - c) || 1 : a + c, b + e), res.add(q(1, L)), res.add(1), q(minus ? Math.abs(a - c) || 1 : a + c, b * e)].filter((x) => x.sign() > 0),
      sol,
      chk: (v) => near(v[0], minus ? (w1 + a / b) - (w2 + c / e) : (w1 + a / b) + (w2 + c / e))
    });
  }

  function g5_dec(R, d) {
    const T = d === 1 ? R.pick(['add', 'sub', 'mul10']) : d === 2 ? R.pick(['add', 'sub', 'max', 'mul10']) : R.pick(['sub', 'round', 'max', 'add']);
    if (T === 'add' || T === 'sub') {
      const p1 = d === 1 ? 1 : R.int(1, 2), p2 = d === 1 ? 1 : R.int(1, d === 3 ? 3 : 2);
      let x = dec(R.int(11, d === 1 ? 99 : 999), p1), y = dec(R.int(11, d === 1 ? 99 : 999), p2);
      if (d === 3 && T === 'sub' && R.chance(0.5)) x = q(R.int(2, 15));
      if (T === 'sub' && x.cmp(y) < 0) [x, y] = [y, x];
      if (T === 'sub' && x.eq(y)) return g5_dec(R, d);
      const res = T === 'add' ? x.add(y) : x.sub(y);
      const op = T === 'add' ? ' + ' : ' − ';
      return num(res, {
        dec: true, text: 'חשבו:', math: M(D(x) + op + D(y)),
        wrong: [res.add(dec(1, 1)), res.sub(dec(1, 1)), res.add(1), res.mul(10)].filter((v) => v.sign() > 0),
        sol: ['מסדרים את המספרים כך שהנקודות העשרוניות אחת מתחת לשנייה, ו' + (T === 'add' ? 'מחברים' : 'מחסרים') + ' כמו מספרים שלמים.', M(D(x) + op + D(y) + ' = ' + D(res))],
        chk: (v) => near(v[0], T === 'add' ? x.toNumber() + y.toNumber() : x.toNumber() - y.toNumber())
      });
    }
    if (T === 'mul10') {
      const x = dec(R.int(1, 9999), R.int(1, 3)); const k = R.pick([10, 100, 1000]); const isDiv = R.chance(0.4);
      const res = isDiv ? x.div(k) : x.mul(k);
      const zeros = String(k).length - 1;
      return num(res, {
        dec: true, text: 'חשבו:', math: M(D(x) + (isDiv ? ' ÷ ' : ' × ') + k),
        wrong: [isDiv ? x.mul(k) : x.div(k), isDiv ? res.mul(10) : res.div(10), isDiv ? res.div(10) : res.mul(10)],
        sol: [(isDiv ? 'חילוק' : 'כפל') + ' ב-' + M(N(k)) + ' מזיז את הנקודה העשרונית ' + M(N(zeros)) + ' מקומות ' + (isDiv ? 'שמאלה' : 'ימינה') + '.', M(D(x) + (isDiv ? ' ÷ ' : ' × ') + k + ' = ' + D(res))],
        chk: (v) => near(v[0], isDiv ? x.toNumber() / k : x.toNumber() * k)
      });
    }
    if (T === 'max') {
      const w = R.int(0, 9); const a = R.int(1, 9), b = R.int(0, 9), c = R.int(1, 9);
      const set = [dec(w * 10 + a, 1), dec(w * 100 + b * 10 + c, 2), dec(w * 1000 + a * 100 + c, 3), dec(w * 100 + c * 10 + a, 2), dec(w * 1000 + b * 100 + a * 10 + c, 3)];
      const uniq = [];
      set.forEach((x) => { if (!uniq.some((u) => u.eq(x))) uniq.push(x); });
      if (uniq.length < 4) return g5_dec(R, d);
      const four = R.shuffle(uniq).slice(0, 4);
      four.sort((x, y) => y.cmp(x));
      const best = four[0];
      return {
        text: 'איזה מספר הוא <b>הגדול ביותר</b>?', dec: true,
        ans: choice(M(D(best)), four.slice(1).map((x) => M(D(x)))),
        sol: ['משווים ספרה אחר ספרה משמאל: קודם השלמים, אחר כך העשיריות, אחר כך המאיות.', 'מהגדול לקטן: ' + M(four.map(D).join(' > '))],
        chkChoice: (i) => i === 0
      };
    }
    const x = dec(R.int(1001, 99999), 3); const p = R.int(1, 2);
    const scaled = x.mul(Math.pow(10, p)); const fl = Math.floor(scaled.toNumber());
    const rem = scaled.sub(fl);
    if (rem.eq(q(1, 2)) || rem.eq(0)) return g5_dec(R, d);
    const r = q(rem.cmp(q(1, 2)) > 0 ? fl + 1 : fl, Math.pow(10, p));
    const truncd = q(fl, Math.pow(10, p));
    return num(r, {
      dec: true, text: 'עגלו את המספר ל-' + (p === 1 ? 'ספרה אחת' : 'שתי ספרות') + ' אחרי הנקודה:', math: M(D(x)),
      wrong: [truncd.eq(r) ? r.add(q(1, Math.pow(10, p))) : truncd, r.add(q(1, Math.pow(10, p))), x.mul(1)],
      sol: ['מסתכלים על הספרה שאחרי המקום שאליו מעגלים: אם היא 5 ומעלה מעגלים למעלה, אחרת למטה.', M(D(x) + ' ≈ ' + D(r))],
      chk: (v) => near(v[0], Math.round(x.toNumber() * Math.pow(10, p)) / Math.pow(10, p))
    });
  }

  /* ===================== כיתה ו' ===================== */

  function g6_fracmul(R, d) {
    const isDiv = d === 1 ? R.chance(0.2) : R.chance(0.55);
    let A, B, show;
    if (d === 3) {
      const [a, b] = coprimePair(R, 6), [c, e] = coprimePair(R, 6); const w1 = R.int(1, 4), w2 = R.chance(0.5) ? R.int(1, 3) : 0;
      A = q(w1 * b + a, b); B = q(w2 * e + c, e);
      show = mixed(w1, a, b) + (isDiv ? ' ÷ ' : ' × ') + (w2 ? mixed(w2, c, e) : F(c, e));
    } else if (d === 1 && R.chance(0.35)) {
      const [a, b] = coprimePair(R, 9); const w = R.int(2, 12);
      A = q(w); B = q(a, b); show = w + ' × ' + F(a, b);
    } else {
      const [a, b] = coprimePair(R, 10), [c, e] = coprimePair(R, 10);
      A = q(a, b); B = q(c, e); show = F(a, b) + (isDiv ? ' ÷ ' : ' × ') + F(c, e);
    }
    const div = isDiv && !(d === 1 && A.isInt());
    if (div !== isDiv) show = show.replace(' ÷ ', ' × ');
    const res = div ? A.div(B) : A.mul(B);
    const sol = [];
    if (d === 3) sol.push('הופכים מספרים מעורבים לשברים: ' + M(A.html() + (div ? ' ÷ ' : ' × ') + B.html()));
    if (div) sol.push('חילוק בשבר = כפל בשבר ההפוך: ' + M(A.html() + ' × ' + F(B.d, B.n)));
    const B2 = div ? q(B.d, B.n) : B;
    sol.push('כופלים מונה במונה ומכנה במכנה: ' + M(F(A.n + ' × ' + B2.n, A.d + ' × ' + B2.d) + ' = ' + F(A.n * B2.n, A.d * B2.d)));
    if (!q(A.n * B2.n, A.d * B2.d).eq(q(A.n * B2.n, A.d * B2.d)) || A.n * B2.n !== res.n) sol.push('מצמצמים: ' + M(res.html()));
    return num(res, {
      text: 'חשבו:', math: M(show),
      wrong: [div ? A.mul(B) : A.add(B), div ? B.div(A) : q(A.n * B.n, A.d + B.d), res.add(1)].filter((x) => x.sign() > 0),
      sol,
      chk: (v) => near(v[0], div ? A.toNumber() / B.toNumber() : A.toNumber() * B.toNumber())
    });
  }

  function g6_decmul(R, d) {
    const T = d === 1 ? R.pick(['m1', 'm1', 'dInt']) : d === 2 ? R.pick(['m2', 'dInt', 'm1']) : R.pick(['dDec', 'm2', 'dDec']);
    if (T === 'm1' || T === 'm2') {
      const x = T === 'm1' ? dec(R.int(1, 9), 1) : dec(R.int(11, 99), 1);
      const y = T === 'm1' ? (R.chance(0.5) ? dec(R.int(1, 9), 1) : q(R.int(2, 9))) : dec(R.int(11, 59), R.int(1, 2));
      const res = x.mul(y);
      const places = (D(x).split('.')[1] || '').length + (D(y).split('.')[1] || '').length;
      return num(res, {
        dec: true, text: 'חשבו:', math: M(D(x) + ' × ' + D(y)),
        wrong: [res.mul(10), res.div(10), res.add(dec(1, 1))],
        sol: ['כופלים כאילו אין נקודה עשרונית, ואז סופרים כמה ספרות יש אחרי הנקודה בשני המספרים ביחד (' + M(N(places)) + ').', M(D(x) + ' × ' + D(y) + ' = ' + D(res))],
        chk: (v) => near(v[0], x.toNumber() * y.toNumber())
      });
    }
    const y = T === 'dInt' ? q(R.int(2, 9)) : dec(R.int(2, 9), 1);
    const res = T === 'dInt' ? dec(R.int(11, 99), 1) : (R.chance(0.5) ? q(R.int(2, 15)) : dec(R.int(11, 99), 1));
    const x = res.mul(y);
    const sol = T === 'dInt'
      ? ['מחלקים כרגיל, והנקודה העשרונית בתוצאה נשארת מעל הנקודה במספר המחולק.', M(D(x) + ' ÷ ' + D(y) + ' = ' + D(res))]
      : ['מכפילים את שני המספרים ב-10 כדי שהמחלק יהיה שלם: ' + M(D(x.mul(10)) + ' ÷ ' + D(y.mul(10))), M(D(x) + ' ÷ ' + D(y) + ' = ' + D(res))];
    return num(res, {
      dec: true, text: 'חשבו:', math: M(D(x) + ' ÷ ' + D(y)),
      wrong: [res.mul(10), res.div(10), res.add(1)],
      sol, chk: (v) => near(v[0], x.toNumber() / y.toNumber())
    });
  }

  function g6_percent(R, d) {
    const T = d === 1 ? R.pick(['of', 'of', 'what']) : d === 2 ? R.pick(['of', 'what', 'disc']) : R.pick(['disc', 'orig', 'incr', 'what']);
    const P1 = [10, 20, 25, 50, 75], P2 = P1.concat([5, 15, 30, 40, 60, 80]), P3 = P2.concat([35, 45, 65, 12, 120, 150]);
    const pool = d === 1 ? P1 : d === 2 ? P2 : P3;
    const mulFor = (p) => 100 / gcd(p, 100);
    if (T === 'of') {
      const p = R.pick(pool); const base = mulFor(p); const Nn = base * R.int(1, Math.max(1, Math.floor(600 / base)));
      const ans = (Nn * p) / 100;
      return num(ans, {
        text: 'כמה הם ' + M(p + '%') + ' מתוך ' + M(N(Nn)) + '?',
        wrong: [ans * 10, ans + base, Nn - ans, Nn / p | 0].filter((x) => x > 0 && x !== ans),
        sol: [M(p + '%') + ' זה ' + M(F(p, 100)), M(F(p, 100) + ' × ' + Nn + ' = ' + ans)],
        chk: (v) => near(v[0], (Nn * p) / 100)
      });
    }
    if (T === 'what') {
      const b = R.pick([20, 25, 40, 50, 80, 200, 400, 500, 250]); const step = mulFor(b) === 1 ? 1 : 100 / gcd(b, 100);
      const choices = []; for (let p = step; p < 100; p += step) choices.push(p);
      const p = R.pick(choices.filter((x) => x % 5 === 0).length ? choices.filter((x) => x % 5 === 0) : choices); const a = (b * p) / 100;
      return num(p, {
        text: M(N(a)) + ' הם כמה אחוזים מתוך ' + M(N(b)) + '?',
        wrong: [100 - p, a, p / 2 | 0, p * 2].filter((x) => x > 0 && x !== p),
        sol: ['מחלקים את החלק בשלם ומכפילים ב-100:', M(F(a, b) + ' × 100 = ' + p + '%')],
        chk: (v) => near(v[0], (a / b) * 100)
      });
    }
    if (T === 'disc') {
      const p = R.pick(pool.filter((x) => x < 100)); const base = mulFor(p); const Nn = base * R.int(1, Math.max(1, Math.floor(800 / base)));
      const off = (Nn * p) / 100, ans = Nn - off;
      return num(ans, {
        text: 'חולצה עולה ' + M(Nn + ' ₪') + '. יש עליה הנחה של ' + M(p + '%') + '. כמה תעלה אחרי ההנחה (ב-₪)?',
        wrong: [off, Nn - p, ans + base].filter((x) => x > 0 && x !== ans),
        sol: ['ההנחה: ' + M(p + '% × ' + Nn + ' = ' + off), 'המחיר: ' + M(Nn + ' − ' + off + ' = ' + ans)],
        chk: (v) => near(v[0], Nn * (1 - p / 100))
      });
    }
    if (T === 'incr') {
      const p = R.pick([10, 20, 25, 50, 5, 15, 30]); const base = mulFor(p); const Nn = base * R.int(1, Math.max(1, Math.floor(800 / base)));
      const ans = Nn + (Nn * p) / 100;
      return num(ans, {
        text: 'מחיר של משחק היה ' + M(Nn + ' ₪') + ' והתייקר ב-' + M(p + '%') + '. מה המחיר החדש (ב-₪)?',
        wrong: [Nn + p, (Nn * p) / 100, Nn - (Nn * p) / 100].filter((x) => x > 0 && x !== ans),
        sol: ['ההתייקרות: ' + M(p + '% × ' + Nn + ' = ' + (Nn * p) / 100), 'המחיר החדש: ' + M(Nn + ' + ' + (Nn * p) / 100 + ' = ' + ans), 'או בקיצור: ' + M(Nn + ' × ' + D(q(100 + p, 100)) + ' = ' + ans)],
        chk: (v) => near(v[0], Nn * (1 + p / 100))
      });
    }
    const p = R.pick([10, 20, 25, 50, 40, 30, 60, 75]); const rem = 100 - p; const base = 100 / gcd(rem, 100);
    const O = base * R.int(1, Math.max(1, Math.floor(800 / base))); const X = (O * rem) / 100;
    return num(O, {
      text: 'אחרי הנחה של ' + M(p + '%') + ' אופניים עולים ' + M(X + ' ₪') + '. מה היה המחיר המקורי (ב-₪)?',
      wrong: [X + (X * p) / 100, X + p].filter((x) => Number.isInteger(x) && x !== O),
      sol: ['אחרי ההנחה נשארו ' + M(rem + '%') + ' מהמחיר המקורי.', M(rem + '%') + ' ← ' + M(N(X)) + ' ,  לכן ' + M('1%') + ' ← ' + M(D(q(X, rem))), M('100%') + ' ← ' + M(N(O))],
      chk: (v) => near(v[0] * (1 - p / 100), X)
    });
  }

  function g6_ratio(R, d) {
    const T = d === 1 ? R.pick(['split', 'unit']) : d === 2 ? R.pick(['split', 'prop', 'unit']) : R.pick(['prop', 'scale', 'split']);
    if (T === 'split') {
      let a, b; do { a = R.int(1, 7); b = R.int(1, 7); } while (a === b || gcd(a, b) !== 1);
      const k = R.int(2, d === 1 ? 10 : 30); const total = (a + b) * k;
      return num(b * k, {
        text: 'נועה ועומר חילקו ביניהם ' + M(N(total)) + ' קלפים ביחס ' + M(a + ' : ' + b) + ' (נועה : עומר). כמה קלפים קיבל עומר?',
        wrong: [a * k, total / 2, b * k + k].filter((x) => Number.isInteger(x) && x !== b * k),
        sol: ['יש בסך הכול ' + M(a + ' + ' + b + ' = ' + (a + b)) + ' חלקים.', 'כל חלק שווה ' + M(total + ' ÷ ' + (a + b) + ' = ' + k), 'עומר מקבל ' + M(b + ' × ' + k + ' = ' + b * k)],
        chk: (v) => near(v[0], (total * b) / (a + b))
      });
    }
    if (T === 'unit') {
      const n = R.int(2, 6), price = R.int(2, 15), m = R.int(2, 12); if (m === n) return g6_ratio(R, d);
      return num(price * m, {
        text: M(N(n)) + ' מחברות עולות ' + M(n * price + ' ₪') + '. כמה יעלו ' + M(N(m)) + ' מחברות (ב-₪)?',
        wrong: [n * price + m, price * (m + 1), price * m + price].filter((x) => x !== price * m),
        sol: ['מחיר מחברת אחת: ' + M(n * price + ' ÷ ' + n + ' = ' + price), M(m + ' × ' + price + ' = ' + price * m)],
        chk: (v) => near(v[0], ((n * price) / n) * m)
      });
    }
    if (T === 'prop') {
      let a, b; do { a = R.int(2, 9); b = R.int(2, 12); } while (a === b);
      const k = R.int(2, 9); const c = a * k, x = b * k;
      return num(x, {
        text: 'מצאו את ' + M('x') + ':', math: M(F(a, b) + ' = ' + F(c, 'x')),
        wrong: [b + k, c * b, x + b].filter((y) => y !== x),
        sol: ['המונה גדל פי ' + M(N(k)) + ' ' + M('(' + c + ' ÷ ' + a + ')') + ', ולכן גם המכנה:', M('x = ' + b + ' × ' + k + ' = ' + x)],
        chk: (v) => near(a / b, c / v[0])
      });
    }
    const k = R.pick([100, 200, 500, 1000, 2000, 5000]); const L = R.int(2, 15);
    const meters = (L * k) / 100;
    return num(meters, {
      text: 'במפה בקנה מידה ' + M('1 : ' + k) + ', המרחק בין שני בתים הוא ' + M(L + ' ס״מ') + '. מה המרחק במציאות <b>במטרים</b>?',
      wrong: [L * k, meters * 10, meters / 10].filter((y) => y !== meters && Number.isInteger(y)),
      sol: ['כל ס״מ במפה הוא ' + M(k + ' ס״מ') + ' במציאות.', M(L + ' × ' + k + ' = ' + L * k + ' ס״מ'), 'ב-1 מטר יש 100 ס״מ: ' + M(L * k + ' ÷ 100 = ' + meters + ' מ׳')],
      chk: (v) => near(v[0], (L * k) / 100)
    });
  }

  function g6_geo(R, d) {
    const T = d === 1 ? R.pick(['rectA', 'rectP', 'angle', 'triA']) : d === 2 ? R.pick(['triA', 'trap', 'angle', 'box', 'side']) : R.pick(['circA', 'circC', 'trap', 'box', 'para']);
    if (T === 'rectA' || T === 'rectP') {
      const a = R.int(2, 20), b = R.int(2, 20); const A = T === 'rectA';
      return num(A ? a * b : 2 * (a + b), {
        text: 'מלבן שאורכו ' + M(a + ' ס״מ') + ' ורוחבו ' + M(b + ' ס״מ') + '. מה ' + (A ? '<b>השטח</b> (בסמ״ר)' : '<b>ההיקף</b> (בס״מ)') + '?',
        wrong: A ? [2 * (a + b), a + b, a * b + a] : [a * b, a + b, 2 * a + b],
        sol: A ? ['שטח מלבן = אורך × רוחב', M(a + ' × ' + b + ' = ' + a * b)] : ['היקף מלבן = סכום כל הצלעות', M('2 × (' + a + ' + ' + b + ') = ' + 2 * (a + b))],
        chk: (v) => near(v[0], A ? a * b : a + b + a + b)
      });
    }
    if (T === 'triA') {
      let a = R.int(2, 20), h = R.int(2, 20); if (d === 1 && (a * h) % 2) a += 1;
      const ans = q(a * h, 2);
      return num(ans, {
        dec: true, text: 'במשולש, הבסיס הוא ' + M(a + ' ס״מ') + ' והגובה לבסיס הוא ' + M(h + ' ס״מ') + '. מה שטח המשולש (בסמ״ר)?',
        wrong: [q(a * h), q(a + h), ans.add(1)],
        sol: ['שטח משולש = בסיס × גובה ÷ 2', M(a + ' × ' + h + ' ÷ 2 = ' + ans.htmlDec())],
        chk: (v) => near(v[0], (a * h) / 2)
      });
    }
    if (T === 'trap') {
      const a = R.int(3, 15), b = R.int(3, 15), h = R.int(2, 12); if (a === b) return g6_geo(R, d);
      const ans = q((a + b) * h, 2);
      return num(ans, {
        dec: true, text: 'בטרפז, הבסיסים הם ' + M(a + ' ס״מ') + ' ו-' + M(b + ' ס״מ') + ', והגובה ' + M(h + ' ס״מ') + '. מה שטח הטרפז?',
        wrong: [q((a + b) * h), q(a * b * h, 2), ans.add(h)],
        sol: ['שטח טרפז = (בסיס + בסיס) × גובה ÷ 2', M('(' + a + ' + ' + b + ') × ' + h + ' ÷ 2 = ' + ans.htmlDec())],
        chk: (v) => near(v[0], ((a + b) / 2) * h)
      });
    }
    if (T === 'para') {
      const a = R.int(3, 20), h = R.int(2, 15), side = h + R.int(1, 6);
      return num(a * h, {
        text: 'במקבילית, צלע אחת ' + M(a + ' ס״מ') + ', הצלע השנייה ' + M(side + ' ס״מ') + ' והגובה לצלע של ' + M(N(a)) + ' הוא ' + M(h + ' ס״מ') + '. מה השטח?',
        wrong: [a * side, (a * h) / 2, a * h + side].filter((x) => Number.isInteger(x) && x !== a * h),
        sol: ['שטח מקבילית = צלע × הגובה לאותה צלע (הצלע השנייה לא משנה!)', M(a + ' × ' + h + ' = ' + a * h)],
        chk: (v) => near(v[0], a * h)
      });
    }
    if (T === 'angle') {
      const a = R.int(20, 100), b = R.int(20, 150 - a); const c = 180 - a - b;
      return num(c, {
        text: 'במשולש יש זווית של ' + M(a + '°') + ' וזווית של ' + M(b + '°') + '. מה הזווית השלישית (במעלות)?',
        wrong: [360 - a - b, 90 - c > 0 ? 90 - c : c + 10, c + 10].filter((x) => x > 0 && x !== c),
        sol: ['סכום הזוויות במשולש הוא ' + M('180°'), M('180 − ' + a + ' − ' + b + ' = ' + c + '°')],
        chk: (v) => near(v[0] + a + b, 180)
      });
    }
    if (T === 'box') {
      const a = R.int(2, 12), b = R.int(2, 12), c = R.int(2, 12);
      return num(a * b * c, {
        text: 'תיבה שמידותיה ' + M(a + ' × ' + b + ' × ' + c) + ' ס״מ. מה הנפח שלה (בסמ״ק)?',
        wrong: [2 * (a * b + b * c + a * c), a + b + c, a * b * c + a * b],
        sol: ['נפח תיבה = אורך × רוחב × גובה', M(a + ' × ' + b + ' × ' + c + ' = ' + a * b * c)],
        chk: (v) => near(v[0], a * b * c)
      });
    }
    if (T === 'side') {
      const a = R.int(2, 15), b = R.int(2, 15);
      return num(b, {
        text: 'שטח מלבן הוא ' + M(a * b + ' סמ״ר') + ' ואורכו ' + M(a + ' ס״מ') + '. מה הרוחב שלו (בס״מ)?',
        wrong: [a * b - a, a * b / 2, b + 1].filter((x) => Number.isInteger(x) && x > 0 && x !== b),
        sol: ['רוחב = שטח ÷ אורך', M(a * b + ' ÷ ' + a + ' = ' + b)],
        chk: (v) => near(v[0] * a, a * b)
      });
    }
    const r = R.int(2, 12);
    if (T === 'circA') {
      return {
        text: 'רדיוס של עיגול הוא ' + M(r + ' ס״מ') + '. השטח הוא ' + M('?π') + ' סמ״ר. מה המספר החסר?',
        ans: { type: 'num', value: q(r * r), mode: 'any' }, wrong: [q(2 * r), q(r), q(4 * r * r)].filter((x) => !x.eq(r * r)),
        sol: ['שטח עיגול = ' + M('π × r' + sup(2)), M('π × ' + r + sup(2) + ' = ' + r * r + 'π')],
        chk: (v) => near(v[0] * Math.PI, Math.PI * r * r)
      };
    }
    return {
      text: 'רדיוס של מעגל הוא ' + M(r + ' ס״מ') + '. ההיקף הוא ' + M('?π') + ' ס״מ. מה המספר החסר?',
      ans: { type: 'num', value: q(2 * r), mode: 'any' }, wrong: [q(r * r), q(r), q(4 * r)].filter((x) => !x.eq(2 * r)),
      sol: ['היקף מעגל = ' + M('2πr'), M('2 × π × ' + r + ' = ' + 2 * r + 'π')],
      chk: (v) => near(v[0] * Math.PI, 2 * Math.PI * r)
    };
  }

  function g6_avg(R, d) {
    const n = d === 1 ? R.int(3, 4) : R.int(4, 6); const m = R.int(5, d === 3 ? 90 : 40);
    const nums = []; let s = 0;
    for (let i = 0; i < n - 1; i++) { const x = Math.max(0, m + R.int(-m + 1, m)); nums.push(x); s += x; }
    const last = n * m - s; if (last < 0 || last > 3 * m + 10) return g6_avg(R, d);
    nums.push(last);
    const list = R.shuffle(nums);
    if (d === 1 || R.chance(0.5)) {
      return num(m, {
        text: 'מה הממוצע של המספרים?', math: M(list.join(' , ')),
        wrong: [m + 1, n * m, m - 1, Math.round((Math.max(...list) + Math.min(...list)) / 2)].filter((x) => x !== m && x >= 0),
        sol: ['ממוצע = סכום ÷ כמות', 'סכום: ' + M(list.join(' + ') + ' = ' + n * m), M(n * m + ' ÷ ' + n + ' = ' + m)],
        chk: (v) => near(v[0], list.reduce((a, b) => a + b, 0) / n)
      });
    }
    const missing = list[list.length - 1]; const known = list.slice(0, -1);
    const ks = known.reduce((a, b) => a + b, 0);
    return num(missing, {
      text: 'הממוצע של ' + M(N(n)) + ' מספרים הוא ' + M(N(m)) + '. ידועים ' + M(N(n - 1)) + ' מהם: ' + M(known.join(' , ')) + '. מה המספר החסר?',
      wrong: [m, missing + n, n * m - ks + m].filter((x) => x !== missing && x >= 0),
      sol: ['סכום כל המספרים = ממוצע × כמות = ' + M(m + ' × ' + n + ' = ' + n * m), 'סכום הידועים: ' + M(N(ks)), 'החסר: ' + M(n * m + ' − ' + ks + ' = ' + missing)],
      chk: (v) => near((ks + v[0]) / n, m)
    });
  }

  /* ===================== כיתה ז' ===================== */

  function g7_neg(R, d) {
    if (d === 1) {
      const a = R.nz(-20, 20), b = R.nz(-20, 20); const minus = R.chance(0.5);
      const ans = minus ? a - b : a + b;
      return num(ans, {
        text: 'חשבו:', math: M(N(a) + (minus ? ' − ' : ' + ') + P(b)),
        wrong: [-ans, minus ? a + b : a - b, ans + 1].filter((x) => x !== ans),
        sol: minus ? ['חיסור = חיבור של הנגדי: ' + M(N(a) + ' − ' + P(b) + ' = ' + N(a) + ' + ' + P(-b)), '= ' + M(N(ans))] : ['מחברים על ציר המספרים: ' + M(N(a) + ' + ' + P(b) + ' = ' + N(ans))],
        chk: (v) => v[0] === (minus ? a - b : a + b)
      });
    }
    if (d === 2) {
      const a = R.nz(-12, 12), b = R.nz(-12, 12); const isDiv = R.chance(0.45);
      if (isDiv) {
        const prod = a * b;
        return num(a, {
          text: 'חשבו:', math: M(N(prod) + ' ÷ ' + P(b)),
          wrong: [-a, a + 1, b].filter((x) => x !== a),
          sol: ['סימנים: ' + (prod * b > 0 ? 'שווים ← התוצאה חיובית' : 'שונים ← התוצאה שלילית'), M(N(prod) + ' ÷ ' + P(b) + ' = ' + N(a))],
          chk: (v) => v[0] * b === prod
        });
      }
      return num(a * b, {
        text: 'חשבו:', math: M(P(a) + ' × ' + P(b)),
        wrong: [-a * b, a + b, a * b + 1].filter((x) => x !== a * b),
        sol: ['סימנים: ' + (a * b > 0 ? 'שווים ← התוצאה חיובית' : 'שונים ← התוצאה שלילית'), M(P(a) + ' × ' + P(b) + ' = ' + N(a * b))],
        chk: (v) => v[0] === a * b
      });
    }
    const a = R.nz(-9, 9), b = R.nz(-9, 9), c = R.nz(-9, 9), e = R.nz(-9, 9);
    const T = R.int(0, 2);
    let show, ans, sol;
    if (T === 0) { show = P(a) + ' × ' + P(b) + ' − ' + P(c) + ' × ' + P(e); ans = a * b - c * e; sol = [M(P(a) + ' × ' + P(b) + ' = ' + N(a * b)) + ' ,  ' + M(P(c) + ' × ' + P(e) + ' = ' + N(c * e)), M(N(a * b) + ' − ' + P(c * e) + ' = ' + N(ans))]; }
    else if (T === 1) { show = '(' + N(a) + ' − ' + P(b) + ') × ' + P(c); ans = (a - b) * c; sol = ['סוגריים: ' + M(N(a) + ' − ' + P(b) + ' = ' + N(a - b)), M(P(a - b) + ' × ' + P(c) + ' = ' + N(ans))]; }
    else { show = N(a) + ' − (' + N(b) + ' − ' + P(c) + ')'; ans = a - (b - c); sol = ['סוגריים: ' + M(N(b) + ' − ' + P(c) + ' = ' + N(b - c)), M(N(a) + ' − ' + P(b - c) + ' = ' + N(ans))]; }
    return num(ans, { text: 'חשבו:', math: M(show), wrong: [-ans, ans + 2, ans - 2].filter((x) => x !== ans), sol, chk: (v) => v[0] === ans });
  }

  function g7_expr(R, d) {
    const T = d === 1 ? R.pick(['eval', 'simp']) : d === 2 ? R.pick(['eval', 'simp', 'dist']) : R.pick(['eval2', 'simp2', 'dist']);
    if (T === 'eval' || T === 'eval2') {
      const x = R.nz(-6, 6);
      let coefs = T === 'eval' ? [R.nz(-9, 9), R.int(-15, 15)] : [R.nz(-3, 3), R.int(-6, 6), R.int(-9, 9)];
      const val = coefs.reduce((s, c) => s * x + c, 0);
      const deg = coefs.length - 1;
      const sub = coefs.map((c, i) => [c, deg - i]).filter(([c]) => c !== 0).map(([c, p], i) => {
        const t = p === 0 ? N(Math.abs(c)) : (Math.abs(c) === 1 ? '' : Math.abs(c) + ' × ') + P(x) + (p === 2 ? sup(2) : '');
        return (i === 0 ? (c < 0 ? '−' : '') : c < 0 ? ' − ' : ' + ') + t;
      }).join('');
      return num(val, {
        text: 'מה ערך הביטוי כאשר ' + M('x = ' + N(x)) + '?', math: M(poly(coefs)),
        wrong: [coefs.reduce((s, c) => s * -x + c, 0), val + 2, -val].filter((y) => y !== val),
        sol: ['מציבים ' + M(N(x)) + ' במקום ' + M('x') + ' (עם סוגריים!):', M(sub + ' = ' + N(val))],
        chk: (v) => v[0] === coefs.reduce((s, c) => s * x + c, 0)
      });
    }
    if (T === 'simp' || T === 'simp2') {
      const two = T === 'simp2';
      const p = R.nz(-9, 9), r = R.nz(-9, 9), s1 = R.nz(-12, 12), s2 = two ? R.nz(-9, 9) : R.nz(-12, 12);
      const v2 = two ? 'b' : '';
      const terms = R.shuffle([[p, 'a'], [s1, v2], [r, 'a'], [s2, v2]]);
      const shown = expr(terms);
      const correct = expr([[p + r, 'a'], [s1 + s2, v2]]);
      const cands = [expr([[p - r, 'a'], [s1 + s2, v2]]), expr([[p + r, 'a'], [s1 - s2, v2]]), expr([[-(p + r), 'a'], [s1 + s2, v2]]), expr([[p + r, 'a'], [-(s1 + s2), v2]]), expr([[p + r + 1, 'a'], [s1 + s2, v2]])];
      const others = [...new Set(cands.filter((c) => c !== correct))].slice(0, 3).map(M);
      return {
        text: 'פשטו את הביטוי:', math: M(shown), ans: choice(M(correct), others),
        sol: ['מקבצים איברים דומים: ' + M(expr([[p, 'a'], [r, 'a']]) + ' = ' + expr([[p + r, 'a']])) + ' ,  ' + M(expr([[s1, v2], [s2, v2]]) + ' = ' + expr([[s1 + s2, v2]])), 'התוצאה: ' + M(correct)],
        chkChoice: (i) => i === 0
      };
    }
    const k = R.nz(-6, 6), m = R.nz(-9, 9); if (k === 1) return g7_expr(R, d);
    const inner = expr([[1, 'x'], [m, '']]);
    const correct = expr([[k, 'x'], [k * m, '']]);
    const cands = [expr([[k, 'x'], [m, '']]), expr([[k, 'x'], [-k * m, '']]), expr([[1, 'x'], [k * m, '']]), expr([[-k, 'x'], [k * m, '']])];
    const others = [...new Set(cands.filter((c) => c !== correct))].slice(0, 3).map(M);
    return {
      text: 'פתחו סוגריים:', math: M(pre(k) + '(' + inner + ')'), ans: choice(M(correct), others),
      sol: ['כופלים את ' + M(N(k)) + ' בכל איבר בסוגריים:', M(P(k) + ' × x = ' + coefX(k, 'x')) + ' ,  ' + M(P(k) + ' × ' + P(m) + ' = ' + N(k * m)), 'התוצאה: ' + M(correct)],
      chkChoice: (i) => i === 0
    };
  }

  function g7_eq1(R, d) {
    let a, b, c, e, x0;
    if (d === 1) { a = R.nz(-9, 9); if (Math.abs(a) === 1) a = 2 * R.sign() * R.int(1, 4); x0 = R.int(-10, 10); b = R.int(-20, 20); c = 0; e = a * x0 + b; }
    else if (d === 2) { do { a = R.nz(-9, 9); c = R.nz(-9, 9); } while (a === c); x0 = R.int(-10, 10); b = R.int(-20, 20); e = a * x0 + b - c * x0; }
    else { do { a = R.nz(-9, 9); c = R.nz(-9, 9); b = R.int(-20, 20); e = R.int(-20, 20); } while (a === c || (e - b) % (a - c) === 0 && R.chance(0.6)); x0 = null; }
    const sol = q(e - b, a - c);
    const L = expr([[a, 'x'], [b, '']]), Rr = c === 0 ? N(e) : expr([[c, 'x'], [e, '']]);
    const steps = [];
    if (c !== 0) {
      steps.push((c > 0 ? 'מחסרים ' + M(coefX(c, 'x')) + ' משני הצדדים:' : 'מוסיפים ' + M(coefX(-c, 'x')) + ' לשני הצדדים:') + ' ' + M(expr([[a - c, 'x'], [b, '']]) + ' = ' + N(e)));
    }
    if (b !== 0) {
      steps.push((b < 0 ? 'מוסיפים ' + M(N(-b)) + ' לשני הצדדים:' : 'מחסרים ' + M(N(b)) + ' משני הצדדים:') + ' ' + M(expr([[a - c, 'x']]) + ' = ' + N(e) + (b < 0 ? ' + ' + -b : ' − ' + b) + ' = ' + N(e - b)));
    }
    steps.push('מחלקים ב-' + M(N(a - c)) + ': ' + M('x = ' + F(N(e - b), N(a - c)) + ' = ' + sol.html()));
    if (sol.isInt()) steps.push('בדיקה: ' + M(N(a) + ' × ' + P(sol.n) + tail(N(b)) + ' = ' + N(a * sol.n + b)) + (c === 0 ? ' ✓' : ' ,  ' + M(N(c) + ' × ' + P(sol.n) + tail(N(e)) + ' = ' + N(c * sol.n + e)) + ' ✓'));
    else steps.push('בדיקה: מציבים את ' + M('x') + ' בשני הצדדים ומקבלים אותו מספר ✓');
    return num(sol, {
      text: 'פתרו את המשוואה:', math: M(L + ' = ' + Rr),
      wrong: [q(e + b, a - c), q(e - b, a + c === 0 ? a - c + 1 : a + c), sol.neg(), q(a - c, e - b === 0 ? 1 : e - b)].filter((x) => !x.eq(sol)),
      sol: steps,
      chk: (v) => near(a * v[0] + b, c * v[0] + e)
    });
  }

  function g7_pow(R, d) {
    const T = d === 1 ? R.pick(['val', 'val', 'law']) : d === 2 ? R.pick(['val', 'neg', 'law', 'law2']) : R.pick(['trap', 'law2', 'neg', 'law3']);
    if (T === 'val') {
      const b = R.int(2, d === 1 ? 5 : 9); const e = R.int(2, b <= 3 ? 6 : b <= 5 ? 4 : 3); const v = Math.pow(b, e);
      return num(v, {
        text: 'חשבו:', math: M(b + sup(e)), wrong: [b * e, v * b, Math.pow(e, b)].filter((x) => x !== v),
        sol: [M(b + sup(e)) + ' = ' + M(Array(e).fill(b).join(' × ') + ' = ' + v)],
        chk: (x) => x[0] === Math.pow(b, e)
      });
    }
    if (T === 'neg') {
      const b = -R.int(2, 5); const e = R.int(2, 5); const v = Math.pow(b, e);
      return num(v, {
        text: 'חשבו:', math: M('(' + N(b) + ')' + sup(e)), wrong: [-v, b * e].filter((x) => x !== v),
        sol: ['מספר שלילי בחזקה ' + (e % 2 ? 'אי-זוגית נשאר שלילי' : 'זוגית הופך לחיובי') + '.', M('(' + N(b) + ')' + sup(e) + ' = ' + N(v))],
        chk: (x) => x[0] === Math.pow(b, e)
      });
    }
    if (T === 'trap') {
      const b = R.int(2, 6); const e = R.pick([2, 4]); const v = -Math.pow(b, e);
      return num(v, {
        text: 'זהירות, מלכודת! חשבו:', math: M('−' + b + sup(e)), wrong: [-v, -b * e],
        sol: ['החזקה חלה רק על ' + M(N(b)) + ', לא על המינוס!', M('−' + b + sup(e) + ' = −(' + b + sup(e) + ') = ' + N(v)), 'לעומת זאת ' + M('(−' + b + ')' + sup(e) + ' = ' + N(-v))],
        chk: (x) => x[0] === -Math.pow(b, e)
      });
    }
    const m = R.int(2, 9), n = R.int(2, 9); const v = R.pick(['a', 'x', '2', '5']);
    const kind = T === 'law' ? 'mul' : T === 'law2' ? R.pick(['div', 'pow']) : R.pick(['mix', 'div']);
    let show, ans, rule; const k = R.int(2, 4);
    if (kind === 'mul') { show = v + sup(m) + ' · ' + v + sup(n); ans = m + n; rule = 'בכפל חזקות עם אותו בסיס מחברים מעריכים: ' + M(m + ' + ' + n + ' = ' + (m + n)); }
    else if (kind === 'div') { const big = m + n; show = v + sup(big) + ' ÷ ' + v + sup(n); ans = m; rule = 'בחילוק חזקות עם אותו בסיס מחסרים מעריכים: ' + M(big + ' − ' + n + ' = ' + m); }
    else if (kind === 'pow') { show = '(' + v + sup(m) + ')' + sup(n); ans = m * n; rule = 'חזקה של חזקה, כופלים מעריכים: ' + M(m + ' × ' + n + ' = ' + m * n); }
    else { show = '(' + v + sup(m) + ')' + sup(k) + ' · ' + v + sup(n); ans = m * k + n; rule = 'קודם חזקה של חזקה (כפל), אחר כך כפל חזקות (חיבור): ' + M(m + ' × ' + k + ' + ' + n + ' = ' + ans); }
    return num(ans, {
      text: 'כתבו כחזקה אחת. מה המעריך?', math: M(show + ' = ' + v + sup('?')),
      wrong: [kind === 'mul' ? m * n : m + n, ans + 1, ans - 1].filter((x) => x !== ans && x > 0),
      sol: [rule, M(show + ' = ' + v + sup(ans))],
      chk: (x) => { const B = 1.5; let lhs; if (kind === 'mul') lhs = Math.pow(B, m) * Math.pow(B, n); else if (kind === 'div') lhs = Math.pow(B, m + n) / Math.pow(B, n); else if (kind === 'pow') lhs = Math.pow(Math.pow(B, m), n); else lhs = Math.pow(Math.pow(B, m), k) * Math.pow(B, n); return near(lhs, Math.pow(B, x[0])); }
    });
  }

  function g7_word(R, d) {
    const T = d === 1 ? R.pick(['times', 'cons2']) : d === 2 ? R.pick(['cons2', 'cons3', 'money', 'times']) : R.pick(['cons3', 'age', 'money']);
    if (T === 'times') {
      const x = R.int(2, 30), k = R.int(2, 9), m = R.int(1, 40); const r = k * x + m;
      return num(x, {
        text: 'חשבתי על מספר. כפלתי אותו ב-' + M(N(k)) + ' והוספתי ' + M(N(m)) + ', וקיבלתי ' + M(N(r)) + '. על איזה מספר חשבתי?',
        wrong: [(r + m) / k, r - m, x + 1].filter((y) => Number.isInteger(y) && y !== x),
        sol: ['משוואה: ' + M(k + 'x + ' + m + ' = ' + r), M(k + 'x = ' + (r - m)), M('x = ' + x)],
        chk: (v) => k * v[0] + m === r
      });
    }
    if (T === 'cons2' || T === 'cons3') {
      const cnt = T === 'cons2' ? 2 : 3; const n = R.int(5, 80); const S = cnt === 2 ? 2 * n + 1 : 3 * n + 3;
      return num(n, {
        text: 'סכום של ' + (cnt === 2 ? 'שני' : 'שלושה') + ' מספרים עוקבים (שבאים זה אחרי זה) הוא ' + M(N(S)) + '. מה המספר הקטן מביניהם?',
        wrong: [n + 1, Math.round(S / cnt), n - 1].filter((y) => y !== n),
        sol: [cnt === 2 ? 'המספרים: ' + M('x , x + 1') : 'המספרים: ' + M('x , x + 1 , x + 2'), cnt === 2 ? M('2x + 1 = ' + S) : M('3x + 3 = ' + S), M('x = ' + n)],
        chk: (v) => (cnt === 2 ? 2 * v[0] + 1 : 3 * v[0] + 3) === S
      });
    }
    if (T === 'money') {
      const y = R.int(5, 60), k = R.int(2, 5); const T2 = (k + 1) * y;
      return num(y, {
        text: 'לדני יש פי ' + M(N(k)) + ' יותר כסף מאשר לרון. ביחד יש להם ' + M(T2 + ' ₪') + '. כמה כסף יש לרון?',
        wrong: [k * y, T2 / k, y + k].filter((z) => Number.isInteger(z) && z !== y),
        sol: ['לרון: ' + M('x') + ' ,  לדני: ' + M(k + 'x'), M('x + ' + k + 'x = ' + T2) + ' ← ' + M((k + 1) + 'x = ' + T2), M('x = ' + y)],
        chk: (v) => v[0] + k * v[0] === T2
      });
    }
    const son = R.int(5, 20), diff = R.int(20, 40); const s = 2 * son + diff;
    return num(son, {
      text: 'אבא מבוגר מהבן שלו ב-' + M(N(diff)) + ' שנים. סכום הגילים שלהם הוא ' + M(N(s)) + '. בן כמה הבן?',
      wrong: [son + diff, s / 2, son + 1].filter((z) => Number.isInteger(z) && z !== son),
      sol: ['גיל הבן: ' + M('x') + ' ,  גיל האבא: ' + M('x + ' + diff), M('2x + ' + diff + ' = ' + s), M('x = ' + son)],
      chk: (v) => v[0] + v[0] + diff === s
    });
  }

  /* ===================== כיתה ח' ===================== */

  function g8_eqpar(R, d) {
    const T = d === 1 ? R.pick(['par', 'over']) : d === 2 ? R.pick(['par', 'frac2', 'over']) : R.pick(['par2', 'frac2', 'par2']);
    if (T === 'over') {
      const x0 = R.int(-12, 12), bb = R.int(2, 9), a = R.nz(-9, 9); const c = (x0 + a) / bb;
      if (!Number.isInteger(c)) { const b2 = bb; const c2 = R.int(-6, 6); const xx = c2 * b2 - a; return num(xx, { text: 'פתרו את המשוואה:', math: M(F(expr([[1, 'x'], [a, '']]), b2) + ' = ' + N(c2)), wrong: [c2 * b2 + a, c2 - a, -xx].filter((z) => z !== xx), sol: ['כופלים את שני הצדדים ב-' + M(N(b2)) + ': ' + M(expr([[1, 'x'], [a, '']]) + ' = ' + N(c2 * b2)), M('x = ' + N(c2 * b2) + ' − ' + P(a) + ' = ' + N(xx))], chk: (v) => near((v[0] + a) / b2, c2) }); }
      return num(x0, { text: 'פתרו את המשוואה:', math: M(F(expr([[1, 'x'], [a, '']]), bb) + ' = ' + N(c)), wrong: [c * bb + a, -x0].filter((z) => z !== x0), sol: ['כופלים ב-' + M(N(bb)) + ': ' + M(expr([[1, 'x'], [a, '']]) + ' = ' + N(c * bb)), M('x = ' + N(x0))], chk: (v) => near((v[0] + a) / bb, c) });
    }
    if (T === 'frac2') {
      let a, b; do { a = R.int(2, 6); b = R.int(2, 6); } while (a === b);
      const L = lcm(a, b); const m = R.nz(-4, 4); const x0 = L * m; const c = x0 / a + x0 / b;
      return num(x0, {
        text: 'פתרו את המשוואה:', math: M(F('x', a) + ' + ' + F('x', b) + ' = ' + N(c)),
        wrong: [c * (a + b), c * a * b, x0 / 2].filter((z) => Number.isInteger(z) && z !== x0),
        sol: ['כופלים את שני הצדדים במכנה המשותף ' + M(N(L)) + ':', M((L / a === 1 ? '' : L / a) + 'x + ' + (L / b === 1 ? '' : L / b) + 'x = ' + N(c * L)), M((L / a + L / b) + 'x = ' + N(c * L)) + ' ← ' + M('x = ' + N(x0))],
        chk: (v) => near(v[0] / a + v[0] / b, c)
      });
    }
    let a, c; do { a = R.nz(-6, 6); c = R.nz(-6, 6); } while (a === c || Math.abs(a) < 2 || Math.abs(c) < 2);
    const b = R.nz(-9, 9), e = R.nz(-9, 9);
    const x0 = d === 3 && R.chance(0.4) ? null : R.int(-8, 8);
    let f;
    if (x0 === null) f = R.int(-15, 15); else f = a * (x0 + b) - c * (x0 + e);
    const lhs = pre(a) + '(' + expr([[1, 'x'], [b, '']]) + ')';
    const rhs = T === 'par' && d === 1 ? N(a * (x0 + b)) : pre(c) + '(' + expr([[1, 'x'], [e, '']]) + ')' + tail(N(f));
    const simple = T === 'par' && d === 1;
    const sol = simple ? q(a * (x0 + b) - a * b, a) : q(c * e + f - a * b, a - c);
    const steps = simple
      ? ['פותחים סוגריים: ' + M(expr([[a, 'x'], [a * b, '']]) + ' = ' + N(a * (x0 + b))), 'מעבירים אגפים: ' + M(expr([[a, 'x']]) + ' = ' + N(a * (x0 + b) - a * b)), 'מחלקים ב-' + M(N(a)) + ': ' + M('x = ' + sol.html())]
      : ['פותחים סוגריים: ' + M(expr([[a, 'x'], [a * b, '']]) + ' = ' + expr([[c, 'x'], [c * e + f, '']])), 'מעבירים אגפים: ' + M(expr([[a - c, 'x']]) + ' = ' + N(c * e + f - a * b)), M('x = ' + sol.html())];
    return num(sol, {
      text: 'פתרו את המשוואה:', math: M(lhs + ' = ' + rhs),
      wrong: [sol.neg(), sol.add(1), simple ? q(a * (x0 + b) - b, a) : q(c * e + f + a * b, a - c)].filter((z) => !z.eq(sol)),
      sol: steps,
      chk: (v) => simple ? near(a * (v[0] + b), a * (x0 + b)) : near(a * (v[0] + b), c * (v[0] + e) + f)
    });
  }

  function g8_lin(R, d) {
    const T = d === 1 ? R.pick(['val', 'slope', 'yint']) : d === 2 ? R.pick(['slope', 'xint', 'findb']) : R.pick(['inter', 'xint', 'slope', 'findb']);
    if (T === 'val') {
      const m = R.nz(-6, 6), b = R.int(-10, 10), x = R.int(-6, 6);
      return num(m * x + b, {
        text: 'נתונה הפונקציה ' + M('f(x) = ' + expr([[m, 'x'], [b, '']])) + '. חשבו:', math: M('f(' + N(x) + ')'),
        wrong: [m * x - b, -m * x + b, m + x + b].filter((z) => z !== m * x + b),
        sol: ['מציבים ' + M('x = ' + N(x)) + ':', M(N(m) + ' × ' + P(x) + tail(N(b)) + ' = ' + N(m * x + b))],
        chk: (v) => v[0] === m * x + b
      });
    }
    if (T === 'yint') {
      const m = R.nz(-6, 6), b = R.nz(-10, 10);
      return num(b, {
        text: 'בנקודה ' + M('(0, ?)') + ' הישר חותך את ציר ' + M('y') + '. מה המספר החסר?', math: M('y = ' + expr([[m, 'x'], [b, '']])),
        wrong: [m, -b, -b / m].filter((z) => Number.isInteger(z) && z !== b),
        sol: ['על ציר ' + M('y') + ' מתקיים ' + M('x = 0') + ', לכן ' + M('y = ' + N(b))],
        chk: (v) => v[0] === b
      });
    }
    if (T === 'slope') {
      let x1, x2, y1, y2; do { x1 = R.int(-6, 6); x2 = R.int(-6, 6); y1 = R.int(-9, 9); y2 = R.int(-9, 9); } while (x1 === x2 || (d === 1 && (y2 - y1) % (x2 - x1) !== 0));
      const m = q(y2 - y1, x2 - x1);
      return num(m, {
        text: 'מה השיפוע של הישר שעובר דרך הנקודות?', math: M(pt(x1, y1) + ' , ' + pt(x2, y2)),
        wrong: [q(x2 - x1, y2 - y1 || 1), m.neg(), q(y2 + y1, x2 - x1)].filter((z) => !z.eq(m)),
        sol: ['שיפוע = הפרש ה-' + M('y') + ' חלקי הפרש ה-' + M('x') + ':', M('m = ' + F(N(y2) + ' − ' + P(y1), N(x2) + ' − ' + P(x1)) + ' = ' + F(N(y2 - y1), N(x2 - x1)) + ' = ' + m.html())],
        chk: (v) => near(v[0], (y2 - y1) / (x2 - x1))
      });
    }
    if (T === 'xint') {
      const m = R.nz(-6, 6), b = R.nz(-12, 12); const x0 = q(-b, m);
      return num(x0, {
        text: 'בנקודה ' + M('(?, 0)') + ' הישר חותך את ציר ' + M('x') + '. מה המספר החסר?', math: M('y = ' + expr([[m, 'x'], [b, '']])),
        wrong: [q(b, m), q(-m, b), q(b)].filter((z) => !z.eq(x0)),
        sol: ['על ציר ' + M('x') + ' מתקיים ' + M('y = 0') + ':', M(expr([[m, 'x'], [b, '']]) + ' = 0') + ' ← ' + M(coefX(m, 'x') + ' = ' + N(-b)), M('x = ' + x0.html())],
        chk: (v) => near(m * v[0] + b, 0)
      });
    }
    if (T === 'findb') {
      const m = R.nz(-5, 5), x0 = R.int(-5, 5), y0 = R.int(-10, 10); const b = y0 - m * x0;
      return num(b, {
        text: 'ישר ששיפועו ' + M(N(m)) + ' עובר דרך הנקודה ' + M(pt(x0, y0)) + '. הישר הוא ' + M('y = ' + coefX(m, 'x') + ' + b') + '. מה ' + M('b') + '?',
        wrong: [y0 + m * x0, y0 - m, -b].filter((z) => z !== b),
        sol: ['מציבים את הנקודה: ' + M(N(y0) + ' = ' + N(m) + ' × ' + P(x0) + ' + b'), M(N(y0) + ' = ' + N(m * x0) + ' + b') + ' ← ' + M('b = ' + N(b))],
        chk: (v) => y0 === m * x0 + v[0]
      });
    }
    let m1, m2; do { m1 = R.nz(-5, 5); m2 = R.nz(-5, 5); } while (m1 === m2);
    const x0 = R.int(-6, 6), b1 = R.int(-10, 10); const y0 = m1 * x0 + b1; const b2 = y0 - m2 * x0;
    return {
      text: 'מצאו את נקודת החיתוך של שני הישרים:', math: M('y = ' + expr([[m1, 'x'], [b1, '']])) + '<br>' + M('y = ' + expr([[m2, 'x'], [b2, '']])),
      ans: fields('( [0] , [1] )', [x0, y0]),
      sol: ['משווים: ' + M(expr([[m1, 'x'], [b1, '']]) + ' = ' + expr([[m2, 'x'], [b2, '']])), M(expr([[m1 - m2, 'x']]) + ' = ' + N(b2 - b1)) + ' ← ' + M('x = ' + N(x0)), 'מציבים: ' + M('y = ' + N(y0)) + ' ,  נקודת החיתוך ' + M(pt(x0, y0))],
      chk: (v) => near(v[1], m1 * v[0] + b1) && near(v[1], m2 * v[0] + b2)
    };
  }

  function g8_sys(R, d) {
    let a1, b1, a2, b2;
    if (d === 1) { a1 = 1; b1 = 1; a2 = 1; b2 = -1; if (R.chance(0.5)) { b1 = R.int(2, 3); } }
    else { do { a1 = R.nz(-6, 6); b1 = R.nz(-6, 6); a2 = R.nz(-6, 6); b2 = R.nz(-6, 6); } while (a1 * b2 - a2 * b1 === 0 || (d === 2 && Math.abs(a1) > 3 && Math.abs(a2) > 3)); }
    const x0 = R.int(-8, 8), y0 = R.int(-8, 8);
    const c1 = a1 * x0 + b1 * y0, c2 = a2 * x0 + b2 * y0;
    const e1 = expr([[a1, 'x'], [b1, 'y']]) + ' = ' + N(c1), e2 = expr([[a2, 'x'], [b2, 'y']]) + ' = ' + N(c2);
    const k = b1 * a2 - a1 * b2;
    const sol = [
      a1 === a2 ? 'מבטלים את ' + M('x') + ': מחסרים את המשוואה השנייה מהראשונה:' : 'מבטלים את ' + M('x') + ': כופלים את המשוואה הראשונה ב-' + M(N(a2)) + ' ואת השנייה ב-' + M(N(a1)) + ' ומחסרים:',
      M(expr([[k, 'y']]) + ' = ' + N(c1 * a2 - c2 * a1)) + ' ← ' + M('y = ' + N(y0)),
      'מציבים במשוואה הראשונה: ' + M(expr([[a1, 'x']]) + tail(N(b1 * y0)) + ' = ' + N(c1)) + ' ← ' + M('x = ' + N(x0))
    ];
    return {
      text: 'פתרו את מערכת המשוואות:', math: M(e1) + '<br>' + M(e2),
      ans: fields('x = [0] &nbsp;&nbsp; y = [1]', [x0, y0]),
      sol, chk: (v) => near(a1 * v[0] + b1 * v[1], c1) && near(a2 * v[0] + b2 * v[1], c2)
    };
  }

  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15], [12, 16, 20], [20, 21, 29], [9, 40, 41], [15, 20, 25], [10, 24, 26]];

  function g8_pyth(R, d) {
    const [a0, b0, c0] = R.pick(d === 1 ? TRIPLES.slice(0, 4) : TRIPLES);
    const sc = c0 <= 13 ? R.int(1, 3) : 1;
    const swap = R.chance(0.5);
    const a = (swap ? b0 : a0) * sc, b = (swap ? a0 : b0) * sc, c = c0 * sc;
    const T = d === 1 ? R.pick(['hyp', 'hyp', 'diag']) : d === 2 ? R.pick(['hyp', 'leg']) : R.pick(['leg', 'diag', 'iso']);
    if (T === 'hyp') return num(c, {
      text: 'במשולש ישר-זווית, הניצבים הם ' + M(N(a)) + ' ו-' + M(N(b)) + '. מה אורך היתר?',
      wrong: [a + b, c + 1, Math.round(Math.sqrt(a * a + b * b)) === c ? c - 1 : c + 2].filter((z) => z !== c),
      sol: ['משפט פיתגורס: ' + M('a' + sup(2) + ' + b' + sup(2) + ' = c' + sup(2)), M(a + sup(2) + ' + ' + b + sup(2) + ' = ' + a * a + ' + ' + b * b + ' = ' + c * c), M('c = ' + SQ(c * c) + ' = ' + c)],
      chk: (v) => near(v[0] * v[0], a * a + b * b)
    });
    if (T === 'leg' || T === 'diag') {
      const leg = T === 'diag' ? c : b;
      if (T === 'diag') return num(c, {
        text: 'מלבן שצלעותיו ' + M(N(a)) + ' ו-' + M(N(b)) + '. מה אורך האלכסון?',
        wrong: [a + b, c + 1, c - 1], sol: ['האלכסון יוצר משולש ישר-זווית עם הצלעות.', M(SQ(a * a + ' + ' + b * b) + ' = ' + SQ(c * c) + ' = ' + c)],
        chk: (v) => near(v[0] * v[0], a * a + b * b)
      });
      return num(leg, {
        text: 'במשולש ישר-זווית, היתר הוא ' + M(N(c)) + ' וניצב אחד הוא ' + M(N(a)) + '. מה אורך הניצב השני?',
        wrong: [c - a, b + 1, c + a].filter((z) => z !== b),
        sol: [M('b' + sup(2) + ' = c' + sup(2) + ' − a' + sup(2) + ' = ' + c * c + ' − ' + a * a + ' = ' + b * b), M('b = ' + SQ(b * b) + ' = ' + b)],
        chk: (v) => near(v[0] * v[0] + a * a, c * c)
      });
    }
    return num(b, {
      text: 'במשולש שווה-שוקיים, הבסיס ' + M(N(2 * a)) + ' וכל שוק ' + M(N(c)) + '. מה הגובה לבסיס?',
      wrong: [c - a, 2 * a, b + 1].filter((z) => z !== b),
      sol: ['הגובה חוצה את הבסיס: חצי בסיס = ' + M(N(a)), M('h = ' + SQ(c * c + ' − ' + a * a) + ' = ' + SQ(b * b) + ' = ' + b)],
      chk: (v) => near(v[0] * v[0] + a * a, c * c)
    });
  }

  function g8_sqrt(R, d) {
    const T = d === 1 ? R.pick(['sq', 'sq', 'between']) : d === 2 ? R.pick(['sq', 'frac', 'prod', 'between']) : R.pick(['simp', 'prod', 'frac']);
    if (T === 'sq') {
      const n = R.int(2, d === 1 ? 15 : 25);
      return num(n, { text: 'חשבו:', math: M(SQ(n * n)), wrong: [n * n / 2, n + 1, n - 1].filter((z) => Number.isInteger(z) && z !== n), sol: [M(n + sup(2) + ' = ' + n * n) + ' ולכן ' + M(SQ(n * n) + ' = ' + n)], chk: (v) => v[0] * v[0] === n * n && v[0] > 0 });
    }
    if (T === 'frac') {
      let a, b; do { a = R.int(1, 12); b = R.int(2, 13); } while (gcd(a, b) !== 1);
      return num(q(a, b), { text: 'חשבו:', math: M(SQ(F(a * a, b * b))), wrong: [q(a * a, b), q(b, a), q(a, b * b)].filter((z) => !z.eq(q(a, b))), sol: ['שורש של שבר = שורש המונה חלקי שורש המכנה', M(SQ(F(a * a, b * b)) + ' = ' + F(SQ(a * a), SQ(b * b)) + ' = ' + F(a, b))], chk: (v) => near(v[0] * v[0], (a * a) / (b * b)) });
    }
    if (T === 'prod') {
      const p = R.pick([2, 3, 5, 6, 7]); let u, w; do { u = R.int(1, 5); w = R.int(1, 5); } while (u === w);
      const A = p * u * u, B = p * w * w, ans = p * u * w;
      return num(ans, { text: 'חשבו:', math: M(SQ(A) + ' × ' + SQ(B)), wrong: [A * B, ans + p, Math.sqrt(A + B) | 0].filter((z) => z > 0 && z !== ans), sol: [M(SQ(A) + ' × ' + SQ(B) + ' = ' + SQ(A + ' × ' + B) + ' = ' + SQ(A * B) + ' = ' + ans)], chk: (v) => near(v[0], Math.sqrt(A) * Math.sqrt(B)) });
    }
    if (T === 'between') {
      let n; do { n = R.int(5, d === 1 ? 99 : 400); } while (Number.isInteger(Math.sqrt(n)));
      const lo = Math.floor(Math.sqrt(n));
      const ch = (k) => M(k + ' ' + 'ל-' + (k + 1));
      return {
        text: 'בין אילו שני מספרים שלמים נמצא ' + M(SQ(n)) + '?', ans: choice('בין ' + ch(lo), ['בין ' + ch(lo + 1), 'בין ' + ch(lo - 1 >= 0 ? lo - 1 : lo + 2), 'בין ' + ch(lo + 2 === lo + 1 ? lo + 3 : lo - 2 >= 0 ? lo - 2 : lo + 3)]),
        sol: [M(lo + sup(2) + ' = ' + lo * lo) + ' ,  ' + M((lo + 1) + sup(2) + ' = ' + (lo + 1) * (lo + 1)), M(lo * lo + ' < ' + n + ' < ' + (lo + 1) * (lo + 1)) + ' ולכן ' + M(lo + ' < ' + SQ(n) + ' < ' + (lo + 1))],
        chkChoice: (i) => i === 0
      };
    }
    const m = R.pick([2, 3, 5, 6, 7, 10, 11]), k = R.int(2, 6); const n = k * k * m;
    const opts = [k + SQ(m), m + SQ(k), k * k + SQ(m), k + SQ(m * k), (k + 1) + SQ(m)];
    return {
      text: 'פשטו:', math: M(SQ(n)), ans: choice(M(opts[0]), [...new Set(opts.slice(1))].filter((o) => o !== opts[0]).slice(0, 3).map(M)),
      sol: ['מפרקים לגורם שהוא ריבוע: ' + M(n + ' = ' + k * k + ' × ' + m), M(SQ(n) + ' = ' + SQ(k * k) + ' × ' + SQ(m) + ' = ' + k + SQ(m))],
      chkChoice: (i) => i === 0
    };
  }

  function g8_ineq(R, d) {
    const ops = d === 1 ? ['<', '>'] : ['<', '>', '≤', '≥'];
    const flip = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
    let a = d === 1 ? R.int(2, 9) : R.nz(-9, 9); if (Math.abs(a) === 1) a = 2 * Math.sign(a);
    const b = R.int(-15, 15); const op = R.pick(ops);
    let v; let c;
    if (d === 3) { c = R.int(-20, 20); v = q(c - b, a); } else { const x0 = R.int(-8, 8); c = a * x0 + b; v = q(x0); }
    const finalOp = a < 0 ? flip[op] : op;
    const ESC = { '<': '&lt;', '>': '&gt;', '≤': '≤', '≥': '≥' };
    const S = (o, val) => M('x ' + ESC[o] + ' ' + val.html());
    const correct = S(finalOp, v);
    const cands = [S(flip[finalOp], v), S(finalOp, v.neg()), S(flip[finalOp], v.neg()), S(finalOp, q(c + b, a)), S(flip[finalOp], q(c + b, a)), S(finalOp, v.add(1))];
    const others = [...new Set(cands.filter((s) => s !== correct))].slice(0, 3);
    return {
      text: 'פתרו את אי-השוויון:', math: M(expr([[a, 'x'], [b, '']]) + ' ' + ESC[op] + ' ' + N(c)), ans: choice(correct, others),
      sol: [M(expr([[a, 'x']]) + ' ' + ESC[op] + ' ' + N(c) + ' − ' + P(b) + ' = ' + N(c - b)), a < 0 ? 'מחלקים ב-' + M(N(a)) + ' — <b>מספר שלילי, ולכן הופכים את כיוון הסימן!</b>' : 'מחלקים ב-' + M(N(a)) + ' (חיובי — הסימן נשאר).', correct],
      chkChoice: (i) => i === 0,
      chkIneq: { a, b, c, op, v: v.toNumber(), finalOp }
    };
  }

  /* ===================== כיתה ט' ===================== */

  function g9_expand(R, d) {
    const T = d === 1 ? R.pick(['sq', 'diff']) : d === 2 ? R.pick(['sq', 'gen', 'sq2']) : R.pick(['sq2', 'mental', 'gen']);
    if (T === 'sq') {
      const a = R.nz(-9, 9);
      return { text: 'פתחו לפי נוסחת הכפל המקוצר:', math: M('(' + expr([[1, 'x'], [a, '']]) + ')' + sup(2)), ans: fields('x' + sup(2) + ' + [0]x + [1]', [2 * a, a * a]), sol: [M('(a + b)' + sup(2) + ' = a' + sup(2) + ' + 2ab + b' + sup(2)), M('2 × x × ' + P(a) + ' = ' + coefX(2 * a, 'x')) + ' ,  ' + M(P(a) + sup(2) + ' = ' + a * a), 'התוצאה: ' + M(poly([1, 2 * a, a * a]))], chk: (v) => near(v[0], 2 * a) && near(v[1], a * a) };
    }
    if (T === 'diff') {
      const a = R.int(1, 12);
      return { text: 'פתחו:', math: M('(x + ' + a + ')(x − ' + a + ')'), ans: fields('x' + sup(2) + ' − [0]', [a * a]), sol: ['הפרש ריבועים: ' + M('(a + b)(a − b) = a' + sup(2) + ' − b' + sup(2)), 'התוצאה: ' + M('x' + sup(2) + ' − ' + a * a)], chk: (v) => near(v[0], a * a) };
    }
    if (T === 'gen') {
      const a = R.nz(-9, 9), b = R.nz(-9, 9);
      return { text: 'פתחו את הסוגריים:', math: M('(' + expr([[1, 'x'], [a, '']]) + ')(' + expr([[1, 'x'], [b, '']]) + ')'), ans: fields('x' + sup(2) + ' + [0]x + [1]', [a + b, a * b]), sol: ['כל איבר בכל איבר: ' + M('x' + sup(2) + tail(expr([[b, 'x']])) + tail(expr([[a, 'x']])) + tail(N(a * b))), 'מכנסים: ' + M(poly([1, a + b, a * b]))], chk: (v) => near(v[0], a + b) && near(v[1], a * b) };
    }
    if (T === 'sq2') {
      const p = R.int(2, 5), qq = R.nz(-7, 7);
      return { text: 'פתחו:', math: M('(' + expr([[p, 'x'], [qq, '']]) + ')' + sup(2)), ans: fields('[0]x' + sup(2) + ' + [1]x + [2]', [p * p, 2 * p * qq, qq * qq]), sol: [M('(' + p + 'x)' + sup(2) + ' = ' + p * p + 'x' + sup(2)) + ' ,  ' + M('2 × ' + p + 'x × ' + P(qq) + ' = ' + coefX(2 * p * qq, 'x')) + ' ,  ' + M(P(qq) + sup(2) + ' = ' + qq * qq), 'התוצאה: ' + M(poly([p * p, 2 * p * qq, qq * qq]))], chk: (v) => near(v[0], p * p) && near(v[1], 2 * p * qq) && near(v[2], qq * qq) };
    }
    const base = R.pick([20, 30, 40, 50, 60, 70, 80, 100]); const k = R.int(1, 3);
    if (R.chance(0.5)) {
      const x = base - k, y = base + k;
      return num(x * y, { text: 'חשבו בראש בעזרת הפרש ריבועים:', math: M(x + ' × ' + y), wrong: [base * base, x * y + 1, base * base + k * k], sol: [M(x + ' × ' + y + ' = (' + base + ' − ' + k + ')(' + base + ' + ' + k + ')'), M('= ' + base + sup(2) + ' − ' + k + sup(2) + ' = ' + base * base + ' − ' + k * k + ' = ' + x * y)], chk: (v) => v[0] === x * y });
    }
    const s = R.chance(0.5) ? 1 : -1; const x = base + s * k;
    return num(x * x, { text: 'חשבו בראש בעזרת ריבוע של סכום/הפרש:', math: M(x + sup(2)), wrong: [base * base + k * k, x * x + 2 * base * k, x * x - 1], sol: [M(x + sup(2) + ' = (' + base + (s > 0 ? ' + ' : ' − ') + k + ')' + sup(2)), M('= ' + base * base + (s > 0 ? ' + ' : ' − ') + 2 * base * k + ' + ' + k * k + ' = ' + x * x)], chk: (v) => v[0] === x * x });
  }

  function g9_factor(R, d) {
    const T = d === 1 ? R.pick(['trin', 'common']) : d === 2 ? R.pick(['trin', 'diff', 'common']) : R.pick(['trin', 'diff', 'trin']);
    if (T === 'common') {
      const g = R.int(2, 7), m = R.nz(-9, 9);
      return { text: 'פרקו לגורמים (הוצאת גורם משותף):', math: M(poly([g, g * m, 0])), ans: fields('[0]x(x + [1])', [g, m]), sol: ['הגורם המשותף הוא ' + M(g + 'x'), M(poly([g, g * m, 0]) + ' = ' + g + 'x(' + expr([[1, 'x'], [m, '']]) + ')')], chk: (v) => near(v[0], g) && near(v[0] * v[1], g * m) };
    }
    if (T === 'diff') {
      const a = R.int(2, 12);
      return { text: 'פרקו לגורמים:', math: M('x' + sup(2) + ' − ' + a * a), ans: fields('(x + [0])(x − [1])', [a, a]), sol: ['הפרש ריבועים: ' + M('x' + sup(2) + ' − ' + a + sup(2) + ' = (x + ' + a + ')(x − ' + a + ')')], chk: (v) => near(v[0], a) && near(v[1], a) };
    }
    let p, r; do { p = R.nz(-9, 9); r = R.nz(-9, 9); } while (p === -r);
    const b = p + r, c = p * r;
    return { text: 'פרקו לגורמים. (המספרים יכולים להיות שליליים)', math: M(poly([1, b, c])), ans: fields('(x + [0])(x + [1])', [p, r], true), sol: ['מחפשים שני מספרים שמכפלתם ' + M(N(c)) + ' וסכומם ' + M(N(b)) + ':', M(P(p) + ' × ' + P(r) + ' = ' + N(c)) + ' ,  ' + M(P(p) + ' + ' + P(r) + ' = ' + N(b)), 'לכן: ' + M('(' + expr([[1, 'x'], [p, '']]) + ')(' + expr([[1, 'x'], [r, '']]) + ')')], chk: (v) => near(v[0] + v[1], b) && near(v[0] * v[1], c) };
  }

  function g9_quad(R, d) {
    const T = d === 1 ? R.pick(['monic', 'incomplete']) : d === 2 ? R.pick(['monic', 'lead', 'count']) : R.pick(['rational', 'lead', 'count']);
    if (T === 'count') {
      const kind = R.int(0, 2); let a = R.pick([1, 1, 2, -1]), b, c;
      if (kind === 0) { let r1, r2; do { r1 = R.int(-6, 6); r2 = R.int(-6, 6); } while (r1 === r2); b = -a * (r1 + r2); c = a * r1 * r2; }
      else if (kind === 1) { const r = R.int(-6, 6); b = -2 * a * r; c = a * r * r; }
      else { b = R.int(-6, 6); c = Math.floor((b * b) / (4 * a)) + (a > 0 ? R.int(1, 8) : -R.int(1, 8)); if (b * b - 4 * a * c >= 0) return g9_quad(R, d); }
      const D2 = b * b - 4 * a * c; const labels = ['שני פתרונות', 'פתרון אחד', 'אין פתרון'];
      return {
        text: 'כמה פתרונות יש למשוואה?', math: M(poly([a, b, c]) + ' = 0'), ans: choice(labels[kind], labels.filter((_, i) => i !== kind)),
        sol: ['מחשבים את הדיסקרימיננטה: ' + M('Δ = b' + sup(2) + ' − 4ac = ' + P(b) + sup(2) + ' − 4 × ' + P(a) + ' × ' + P(c) + ' = ' + N(D2)), D2 > 0 ? M('Δ > 0') + ' ← שני פתרונות' : D2 === 0 ? M('Δ = 0') + ' ← פתרון אחד' : M('Δ < 0') + ' ← אין פתרון'],
        chkChoice: (i) => i === 0, chkDisc: { a, b, c, kind }
      };
    }
    let a, b, c, r1, r2;
    if (T === 'incomplete') {
      if (R.chance(0.5)) { const r = R.int(1, 12); a = 1; b = 0; c = -r * r; r1 = q(r); r2 = q(-r); }
      else { const r = R.nz(-9, 9); a = 1; b = -r; c = 0; r1 = q(0); r2 = q(r); }
    } else if (T === 'monic' || T === 'lead') {
      let x1, x2; do { x1 = R.int(-9, 9); x2 = R.int(-9, 9); } while (x1 === x2);
      a = T === 'monic' ? 1 : R.pick([2, 3, -1, -2]); b = -a * (x1 + x2); c = a * x1 * x2; r1 = q(x1); r2 = q(x2);
    } else {
      const p = R.pick([2, 3]); let qq; do { qq = R.nz(-7, 7); } while (gcd(Math.abs(qq), p) !== 1);
      const r = R.int(-5, 5); a = p; b = -(p * r + qq); c = qq * r; r1 = q(qq, p); r2 = q(r);
      if (r1.eq(r2)) return g9_quad(R, d);
    }
    const D2 = b * b - 4 * a * c; const sd = Math.round(Math.sqrt(D2));
    const sol = [];
    if (T === 'incomplete' && b === 0) sol.push(M('x' + sup(2) + ' = ' + -c) + ' ← ' + M('x = ±' + Math.sqrt(-c)));
    else if (T === 'incomplete') sol.push('מוציאים גורם משותף: ' + M('x(' + expr([[1, 'x'], [b, '']]) + ') = 0') + ' ← ' + M('x = 0') + ' או ' + M('x = ' + N(-b)));
    else {
      sol.push('נוסחת השורשים: ' + M('x = ' + F('−b ± ' + SQ('Δ'), '2a')));
      sol.push(M('Δ = ' + P(b) + sup(2) + ' − 4 × ' + P(a) + ' × ' + P(c) + ' = ' + D2) + ' ,  ' + M(SQ(D2) + ' = ' + sd));
      sol.push(M('x = ' + F(N(-b) + ' ± ' + sd, N(2 * a))) + ' ← ' + M('x' + '<sub>1</sub> = ' + r1.html()) + ' ,  ' + M('x<sub>2</sub> = ' + r2.html()));
    }
    return {
      text: 'פתרו את המשוואה (סדר הפתרונות לא משנה):', math: M(poly([a, b, c]) + ' = 0'),
      ans: fields('x<sub>1</sub> = [0] &nbsp;&nbsp; x<sub>2</sub> = [1]', [r1, r2], true), sol,
      chk: (v) => near(a * v[0] * v[0] + b * v[0] + c, 0) && near(a * v[1] * v[1] + b * v[1] + c, 0) && !near(v[0], v[1])
    };
  }

  function g9_parab(R, d) {
    const T = d === 1 ? R.pick(['vform', 'minmax', 'yint']) : d === 2 ? R.pick(['vform', 'vstd']) : R.pick(['vgen', 'vstd']);
    if (T === 'minmax') {
      const a = R.nz(-5, 5), b = R.int(-8, 8), c = R.int(-9, 9);
      const lbl = a > 0 ? 'מינימום (נקודת שפל)' : 'מקסימום (נקודת שיא)';
      return { text: 'האם לפרבולה יש נקודת מינימום או מקסימום?', math: M('y = ' + poly([a, b, c])), ans: choice(lbl, [a > 0 ? 'מקסימום (נקודת שיא)' : 'מינימום (נקודת שפל)']), sol: ['המקדם של ' + M('x' + sup(2)) + ' הוא ' + M(N(a)) + (a > 0 ? ' (חיובי) ← הפרבולה "מחייכת" ∪ ויש לה מינימום.' : ' (שלילי) ← הפרבולה "עצובה" ∩ ויש לה מקסימום.')], chkChoice: (i) => i === 0 };
    }
    if (T === 'yint') {
      const a = R.nz(-5, 5), b = R.int(-8, 8), c = R.nz(-12, 12);
      return num(c, { text: 'בנקודה ' + M('(0, ?)') + ' הפרבולה חותכת את ציר ' + M('y') + '. מה המספר החסר?', math: M('y = ' + poly([a, b, c])), wrong: [a, b, -c].filter((z) => z !== c), sol: ['מציבים ' + M('x = 0') + ': ' + M('y = ' + N(c))], chk: (v) => v[0] === c });
    }
    if (T === 'vform') {
      const a = R.nz(-3, 3), h = R.nz(-8, 8), k = R.int(-9, 9);
      const show = 'y = ' + pre(a) + '(' + expr([[1, 'x'], [-h, '']]) + ')' + sup(2) + tail(N(k));
      return { text: 'מה הקודקוד של הפרבולה?', math: M(show), ans: fields('( [0] , [1] )', [h, k]), sol: ['בצורה ' + M('y = a(x − h)' + sup(2) + ' + k') + ' הקודקוד הוא ' + M('(h, k)'), 'שימו לב לסימן: ' + M('(' + expr([[1, 'x'], [-h, '']]) + ')') + ' ← ' + M('h = ' + N(h)), 'הקודקוד: ' + M(pt(h, k))], chk: (v) => near(a * (v[0] - h) * (v[0] - h) + k, v[1]) && near(v[0], h) };
    }
    let a = T === 'vstd' ? 1 : R.pick([2, -1, -2, 3, 1]); let b = T === 'vstd' ? 2 * R.nz(-6, 6) : R.nz(-9, 9); const c = R.int(-10, 10);
    const xv = q(-b, 2 * a); const yv = xv.mul(xv).mul(a).add(xv.mul(b)).add(c);
    return {
      text: 'מה הקודקוד של הפרבולה?', math: M('y = ' + poly([a, b, c])), ans: fields('( [0] , [1] )', [xv, yv]),
      sol: [M('x = ' + F('−b', '2a') + ' = ' + F(N(-b), N(2 * a)) + ' = ' + xv.html()), 'מציבים: ' + M('y = ' + yv.html()), 'הקודקוד: ' + M(pt(xv, yv))],
      chk: (v) => { const fx = (x) => a * x * x + b * x + c; return near(fx(v[0]), v[1]) && fx(v[0] + 0.01) * Math.sign(a) > v[1] * Math.sign(a) && fx(v[0] - 0.01) * Math.sign(a) > v[1] * Math.sign(a); }
    };
  }

  function g9_powlaws(R, d) {
    const T = d === 1 ? R.pick(['negexp', 'zero', 'negexp']) : d === 2 ? R.pick(['negexp', 'fracneg', 'mix', 'dec']) : R.pick(['root', 'root', 'fracneg', 'mix']);
    if (T === 'zero') { const b = R.pick(['7', '125', '(−3)', F(2, 5), 'a']); return num(1, { text: 'חשבו:', math: M(b + sup(0)), wrong: [0, -1, 7].filter((z) => z !== 1), sol: ['כל מספר (חוץ מ-0) בחזקת 0 שווה 1.'], chk: (v) => v[0] === 1 }); }
    if (T === 'negexp') {
      const b = R.int(2, 6), e = R.int(1, b <= 3 ? 4 : 3); const val = q(1, Math.pow(b, e));
      return num(val, { text: 'חשבו:', math: M(b + sup('−' + e)), wrong: [q(-Math.pow(b, e)), q(-b * e), q(1, b * e)].filter((z) => !z.eq(val)), sol: ['מעריך שלילי = הופכי: ' + M(b + sup('−' + e) + ' = ' + F(1, b + sup(e)) + ' = ' + val.html())], chk: (v) => near(v[0], Math.pow(b, -e)) });
    }
    if (T === 'dec') {
      const e = R.int(1, 4); const val = q(1, Math.pow(10, e));
      return num(val, { dec: true, text: 'חשבו (אפשר כמספר עשרוני):', math: M('10' + sup('−' + e)), wrong: [q(-Math.pow(10, e)), q(1, Math.pow(10, e + 1)), q(1, Math.pow(10, e - 1 || 2))].filter((z) => !z.eq(val)), sol: [M('10' + sup('−' + e) + ' = ' + F(1, Math.pow(10, e)) + ' = ' + D(val))], chk: (v) => near(v[0], Math.pow(10, -e)) });
    }
    if (T === 'fracneg') {
      let a, b; do { a = R.int(1, 5); b = R.int(2, 6); } while (gcd(a, b) !== 1 || a === b); const e = R.int(1, 3);
      const val = q(Math.pow(b, e), Math.pow(a, e));
      return num(val, { text: 'חשבו:', math: M('(' + F(a, b) + ')' + sup('−' + e)), wrong: [q(Math.pow(a, e), Math.pow(b, e)), val.neg(), q(b * e, a)].filter((z) => !z.eq(val)), sol: ['מעריך שלילי הופך את השבר: ' + M('(' + F(a, b) + ')' + sup('−' + e) + ' = (' + F(b, a) + ')' + sup(e) + ' = ' + val.html())], chk: (v) => near(v[0], Math.pow(a / b, -e)) });
    }
    if (T === 'mix') {
      const m = R.int(2, 9), n = R.int(1, 9); const ans = m - n;
      const isMul = R.chance(0.5);
      const show = isMul ? 'a' + sup(m) + ' · a' + sup('−' + n) : F('a' + sup(m), 'a' + sup(n));
      return num(ans, { text: 'כתבו כחזקה אחת של ' + M('a') + '. מה המעריך?', math: M(show + ' = a' + sup('?')), wrong: [m + n, -ans, m * n].filter((z) => z !== ans), sol: [M(N(m) + ' − ' + N(n) + ' = ' + N(ans)) + ' ולכן ' + M(show + ' = a' + sup(N(ans)))], chk: (v) => near(Math.pow(1.7, m) * Math.pow(1.7, -n), Math.pow(1.7, v[0])) });
    }
    const opts = [[8, 1, 3, 2], [27, 1, 3, 3], [16, 1, 2, 4], [16, 3, 4, 8], [27, 2, 3, 9], [32, 3, 5, 8], [8, 2, 3, 4], [125, 2, 3, 25], [4, 3, 2, 8], [9, 3, 2, 27], [64, 2, 3, 16], [81, 3, 4, 27]];
    const [b, p, r, val] = R.pick(opts); const neg = R.chance(0.3);
    const V = neg ? q(1, val) : q(val);
    return num(V, { text: 'חשבו:', math: M(b + sup((neg ? '−' : '') + p + '/' + r)), wrong: [q(b * p, r), V.add(1), neg ? q(val) : q(1, val)].filter((z) => !z.eq(V)), sol: ['מעריך שבור: מכנה = שורש, מונה = חזקה.', M(b + sup(p + '/' + r) + ' = (' + (r === 2 ? '' : '<sup>' + r + '</sup>') + SQ(b) + ')' + sup(p) + ' = ' + Math.round(Math.pow(b, 1 / r)) + sup(p) + ' = ' + val) + (neg ? ' ← עם המינוס: ' + M(V.html()) : '')], chk: (v) => near(v[0], Math.pow(b, (neg ? -p : p) / r)) });
  }

  /* ===================== 5 יח' — שלב א' ===================== */

  function u5_seqA(R, d) {
    const T = d === 1 ? R.pick(['an', 'd']) : d === 2 ? R.pick(['an', 'Sn', 'd']) : R.pick(['Sn', 'formula', 'n']);
    const a1 = R.int(-20, 20), dd = R.nz(-7, 7);
    if (T === 'an') { const n = R.int(5, 40); const an = a1 + (n - 1) * dd; return num(an, { text: 'בסדרה חשבונית ' + M('a<sub>1</sub> = ' + N(a1)) + ' וההפרש ' + M('d = ' + N(dd)) + '. מהו ' + M('a<sub>' + n + '</sub>') + '?', wrong: [a1 + n * dd, an + dd, a1 * n].filter((z) => z !== an), sol: [M('a<sub>n</sub> = a<sub>1</sub> + (n − 1)d'), M('a<sub>' + n + '</sub> = ' + N(a1) + ' + ' + (n - 1) + ' × ' + P(dd) + ' = ' + N(an))], chk: (v) => { let t = a1; for (let i = 1; i < n; i++) t += dd; return v[0] === t; } }); }
    if (T === 'd') { const m = R.int(2, 6), k = m + R.int(2, 8); const am = a1 + (m - 1) * dd, ak = a1 + (k - 1) * dd; return num(dd, { text: 'בסדרה חשבונית ' + M('a<sub>' + m + '</sub> = ' + N(am)) + ' ו-' + M('a<sub>' + k + '</sub> = ' + N(ak)) + '. מהו ההפרש ' + M('d') + '?', wrong: [ak - am, -dd, dd + 1].filter((z) => z !== dd), sol: ['בין האיבר ה-' + m + ' לאיבר ה-' + k + ' יש ' + M(N(k - m)) + ' הפרשים.', M('d = ' + F(N(ak) + ' − ' + P(am), N(k - m)) + ' = ' + N(dd))], chk: (v) => am + (k - m) * v[0] === ak }); }
    if (T === 'Sn' || T === 'formula') {
      const n = R.int(5, 30); let A = a1, Dd = dd; let intro;
      if (T === 'formula') { const p = R.nz(-6, 6), c = R.int(-10, 10); A = p + c; Dd = p; intro = 'נתונה הסדרה ' + M('a<sub>n</sub> = ' + expr([[p, 'n'], [c, '']])) + '. מהו סכום ' + M(N(n)) + ' האיברים הראשונים?'; }
      else intro = 'בסדרה חשבונית ' + M('a<sub>1</sub> = ' + N(A)) + ' ו-' + M('d = ' + N(Dd)) + '. מהו סכום ' + M(N(n)) + ' האיברים הראשונים?';
      const an = A + (n - 1) * Dd; const S = (n * (A + an)) / 2;
      return num(S, { text: intro, wrong: [n * (A + an), S + an, n * an].filter((z) => z !== S), sol: [T === 'formula' ? M('a<sub>1</sub> = ' + N(A)) + ' ,  ' + M('d = ' + N(Dd)) : '', M('a<sub>' + n + '</sub> = ' + N(an)), M('S<sub>n</sub> = ' + F('n(a<sub>1</sub> + a<sub>n</sub>)', 2) + ' = ' + F(n + '(' + N(A) + ' + ' + P(an) + ')', 2) + ' = ' + N(S))].filter(Boolean), chk: (v) => { let s = 0, t = A; for (let i = 0; i < n; i++) { s += t; t += Dd; } return v[0] === s; } });
    }
    const dpos = R.int(2, 7); const st = R.int(-10, 20); const n = R.int(8, 40); const an = st + (n - 1) * dpos;
    return num(n, { text: 'בסדרה חשבונית ' + M('a<sub>1</sub> = ' + N(st)) + ' ו-' + M('d = ' + dpos) + '. איזה מקום בסדרה תופס המספר ' + M(N(an)) + '?', wrong: [n - 1, n + 1, (an - st) / dpos].filter((z) => z !== n), sol: [M(N(st) + ' + (n − 1) × ' + dpos + ' = ' + N(an)), M('n − 1 = ' + (n - 1)) + ' ← ' + M('n = ' + n)], chk: (v) => st + (v[0] - 1) * dpos === an });
  }

  function u5_seqG(R, d) {
    const T = d === 1 ? R.pick(['an', 'q']) : d === 2 ? R.pick(['an', 'Sn', 'q']) : R.pick(['inf', 'Sn', 'inf']);
    if (T === 'inf') {
      const qv = R.pick([q(1, 2), q(-1, 2), q(1, 3), q(-1, 3), q(2, 3), q(1, 4), q(3, 4), q(-1, 4)]); const a1 = R.nz(-12, 12);
      const S = q(a1).div(q(1).sub(qv));
      return num(S, { text: 'בסדרה הנדסית אינסופית ' + M('a<sub>1</sub> = ' + N(a1)) + ' והמנה ' + M('q = ' + qv.html()) + '. מהו סכום הסדרה?', wrong: [q(a1).div(q(1).add(qv)), S.neg(), q(a1).mul(qv)].filter((z) => !z.eq(S)), sol: ['כי ' + M('|q| < 1') + ', הסכום מתכנס: ' + M('S = ' + F('a<sub>1</sub>', '1 − q')), M('S = ' + F(N(a1), '1 − ' + P(qv)) + ' = ' + S.html())], chk: (v) => { let s = 0, t = a1, qq = qv.toNumber(); for (let i = 0; i < 400; i++) { s += t; t *= qq; } return near(v[0], s); } });
    }
    const a1 = R.nz(-5, 5) || 1; const qq = R.pick([2, 3, -2, -3, 2]); const n = R.int(3, qq === 3 || qq === -3 ? 6 : 8);
    if (T === 'an') { const an = a1 * Math.pow(qq, n - 1); return num(an, { text: 'בסדרה הנדסית ' + M('a<sub>1</sub> = ' + N(a1)) + ' והמנה ' + M('q = ' + N(qq)) + '. מהו ' + M('a<sub>' + n + '</sub>') + '?', wrong: [a1 * Math.pow(qq, n), -an, a1 * qq * (n - 1)].filter((z) => z !== an), sol: [M('a<sub>n</sub> = a<sub>1</sub> · q' + sup('n−1')), M('a<sub>' + n + '</sub> = ' + N(a1) + ' · ' + P(qq) + sup(n - 1) + ' = ' + N(an))], chk: (v) => { let t = a1; for (let i = 1; i < n; i++) t *= qq; return v[0] === t; } }); }
    if (T === 'q') { const k = R.int(2, 5); const ak = a1 * Math.pow(qq, k - 1), ak1 = ak * qq; return num(qq, { text: 'בסדרה הנדסית ' + M('a<sub>' + k + '</sub> = ' + N(ak)) + ' ו-' + M('a<sub>' + (k + 1) + '</sub> = ' + N(ak1)) + '. מהי המנה ' + M('q') + '?', wrong: [ak1 - ak, -qq, q(ak, ak1)].map(Q.of).filter((z) => !z.eq(qq)), sol: ['המנה = איבר חלקי האיבר שלפניו:', M('q = ' + F(N(ak1), N(ak)) + ' = ' + N(qq))], chk: (v) => near(ak * v[0], ak1) }); }
    const S = (a1 * (Math.pow(qq, n) - 1)) / (qq - 1);
    return num(S, { text: 'בסדרה הנדסית ' + M('a<sub>1</sub> = ' + N(a1)) + ' ו-' + M('q = ' + N(qq)) + '. מהו סכום ' + M(N(n)) + ' האיברים הראשונים?', wrong: [a1 * Math.pow(qq, n - 1), S + a1, -S].filter((z) => z !== S), sol: [M('S<sub>n</sub> = ' + F('a<sub>1</sub>(q' + sup('n') + ' − 1)', 'q − 1')), M('S<sub>' + n + '</sub> = ' + F(N(a1) + '(' + P(qq) + sup(n) + ' − 1)', N(qq) + ' − 1') + ' = ' + F(N(a1) + ' × ' + N(Math.pow(qq, n) - 1), N(qq - 1)) + ' = ' + N(S))], chk: (v) => { let s = 0, t = a1; for (let i = 0; i < n; i++) { s += t; t *= qq; } return v[0] === s; } });
  }

  function u5_exp(R, d) {
    const T = d === 1 ? R.pick(['simple', 'shift']) : d === 2 ? R.pick(['shift', 'recip', 'coef']) : R.pick(['diffbase', 'diffbase', 'recip2']);
    if (T === 'simple' || T === 'shift' || T === 'recip') {
      const b = R.pick([2, 3, 5]); const k = R.int(b === 2 ? 2 : 1, b === 2 ? 9 : b === 3 ? 6 : 4); const m = T === 'shift' ? R.nz(-3, 3) : 0;
      const target = Math.pow(b, k);
      if (T === 'recip') {
        return num(-k, { text: 'פתרו:', math: M('(' + F(1, b) + ')' + sup('x') + ' = ' + target), wrong: [k, q(1, k), -k + 1].map(Q.of).filter((z) => !z.eq(-k)), sol: [M(F(1, b) + ' = ' + b + sup('−1')) + ' ,  ' + M(target + ' = ' + b + sup(k)), M(b + sup('−x') + ' = ' + b + sup(k)) + ' ← ' + M('x = ' + N(-k))], chk: (v) => near(Math.pow(1 / b, v[0]), target) });
      }
      const ex = m === 0 ? 'x' : expr([[1, 'x'], [m, '']]); const x = k - m;
      return num(x, { text: 'פתרו:', math: M(b + sup(ex) + ' = ' + target), wrong: [k + m, k, x + 1].filter((z) => z !== x), sol: ['כותבים את ' + M(N(target)) + ' כחזקה של ' + M(N(b)) + ': ' + M(target + ' = ' + b + sup(k)), 'משווים מעריכים: ' + M(ex + ' = ' + k) + (m === 0 ? '' : ' ← ' + M('x = ' + N(x)))], chk: (v) => near(Math.pow(b, v[0] + m), target) });
    }
    if (T === 'coef') {
      const b = R.pick([2, 3]); const c = R.pick([2, 3, 4, 5]); const k = R.int(1, b === 2 ? 6 : 4);
      return num(k, { text: 'פתרו:', math: M(c + ' · ' + b + sup('x') + ' = ' + c * Math.pow(b, k)), wrong: [k + 1, c * k, k - 1].filter((z) => z !== k), sol: ['מחלקים ב-' + M(N(c)) + ': ' + M(b + sup('x') + ' = ' + Math.pow(b, k) + ' = ' + b + sup(k)), M('x = ' + k)], chk: (v) => near(c * Math.pow(b, v[0]), c * Math.pow(b, k)) });
    }
    const pairs = [[4, 8, 2, 2, 3], [8, 4, 2, 3, 2], [9, 27, 3, 2, 3], [27, 9, 3, 3, 2], [25, 125, 5, 2, 3], [4, 32, 2, 2, 5], [8, 16, 2, 3, 4], [16, 8, 2, 4, 3], [32, 8, 2, 5, 3]];
    const [A, B, c, m, n] = R.pick(pairs); const neg = T === 'recip2';
    const x = q(neg ? -n : n, m);
    const rhs = neg ? F(1, B) : String(B);
    return num(x, { text: 'פתרו:', math: M(A + sup('x') + ' = ' + rhs), wrong: [q(m, neg ? -n : n), x.neg(), q(B, A)].filter((z) => !z.eq(x)), sol: ['כותבים הכול כחזקות של ' + M(N(c)) + ': ' + M(A + ' = ' + c + sup(m)) + ' ,  ' + M(rhs + ' = ' + c + sup((neg ? '−' : '') + n)), M('(' + c + sup(m) + ')' + sup('x') + ' = ' + c + sup((neg ? '−' : '') + n)) + ' ← ' + M(m + 'x = ' + N(neg ? -n : n)), M('x = ' + x.html())], chk: (v) => near(Math.pow(A, v[0]), neg ? 1 / B : B) });
  }

  function u5_log(R, d) {
    const T = d === 1 ? R.pick(['basic', 'basic', 'neg']) : d === 2 ? R.pick(['neg', 'sum', 'frac']) : R.pick(['sum', 'diff', 'eq', 'frac']);
    if (T === 'basic' || T === 'neg') {
      const b = R.pick([2, 3, 5, 10]); const k = T === 'basic' ? R.int(0, b === 2 ? 7 : b === 10 ? 4 : 4) : -R.int(1, 3);
      const arg = k >= 0 ? String(Math.pow(b, k)) : F(1, Math.pow(b, -k));
      return num(k, { text: 'חשבו:', math: M(LOG(b) + ' ' + arg), wrong: [-k || 1, k + 1, Math.pow(b, Math.abs(k)) / b].filter((z) => Number.isInteger(z) && z !== k), sol: ['שואלים: בחזקת כמה צריך להעלות את ' + M(N(b)) + ' כדי לקבל ' + M(arg) + '?', M(b + sup(N(k)) + ' = ' + arg) + ' ← ' + M(LOG(b) + ' ' + arg + ' = ' + N(k))], chk: (v) => near(Math.pow(b, v[0]), Math.pow(b, k)) });
    }
    if (T === 'frac') {
      const [A, B, c, m, n] = R.pick([[4, 8, 2, 2, 3], [8, 4, 2, 3, 2], [9, 27, 3, 2, 3], [27, 9, 3, 3, 2], [8, 2, 2, 3, 1], [4, 2, 2, 2, 1], [9, 3, 3, 2, 1], [16, 8, 2, 4, 3], [25, 125, 5, 2, 3]]);
      const ans = q(n, m);
      return num(ans, { text: 'חשבו:', math: M(LOG(A) + ' ' + B), wrong: [q(m, n), q(B, A), ans.add(1)].filter((z) => !z.eq(ans)), sol: [M(A + ' = ' + c + sup(m)) + ' ,  ' + M(B + ' = ' + c + sup(n)), 'מחפשים ' + M('x') + ' כך ש-' + M(c + sup(m + 'x') + ' = ' + c + sup(n)) + ' ← ' + M('x = ' + ans.html())], chk: (v) => near(Math.log(B) / Math.log(A), v[0]) });
    }
    if (T === 'sum') {
      const [b, k] = R.pick([[2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [6, 2], [10, 2], [10, 3], [5, 2], [12, 1], [4, 2]]);
      const tot = Math.pow(b, k); const divs = []; for (let i = 2; i < tot; i++) if (tot % i === 0 && i !== b && tot / i !== b) divs.push(i);
      if (!divs.length) return u5_log(R, d);
      const x = R.pick(divs), y = tot / x;
      return num(k, { text: 'חשבו:', math: M(LOG(b) + ' ' + x + ' + ' + LOG(b) + ' ' + y), wrong: [k + 1, x + y, k * 2].filter((z) => z !== k), sol: ['סכום לוגים = לוג של מכפלה: ' + M(LOG(b) + '(' + x + ' × ' + y + ') = ' + LOG(b) + ' ' + tot), M(b + sup(k) + ' = ' + tot) + ' ← התשובה ' + M(N(k))], chk: (v) => near((Math.log(x) + Math.log(y)) / Math.log(b), v[0]) });
    }
    if (T === 'diff') {
      const b = R.pick([2, 3, 5]); const k = R.int(1, 4); const x = R.pick([3, 5, 6, 7, 10, 11].filter((t) => t % b !== 0)); const big = x * Math.pow(b, k);
      return num(k, { text: 'חשבו:', math: M(LOG(b) + ' ' + big + ' − ' + LOG(b) + ' ' + x), wrong: [k + 1, big - x, -k].filter((z) => z !== k), sol: ['הפרש לוגים = לוג של מנה: ' + M(LOG(b) + ' ' + F(big, x) + ' = ' + LOG(b) + ' ' + Math.pow(b, k) + ' = ' + k)], chk: (v) => near((Math.log(big) - Math.log(x)) / Math.log(b), v[0]) });
    }
    const b = R.pick([2, 3, 5]); const k = R.int(1, b === 2 ? 5 : 3); const m = R.nz(-6, 6); const x = Math.pow(b, k) - m;
    return num(x, { text: 'פתרו את המשוואה:', math: M(LOG(b) + '(' + expr([[1, 'x'], [m, '']]) + ') = ' + k), wrong: [Math.pow(b, k) + m, b * k - m, k - m].filter((z) => z !== x), sol: ['לפי הגדרת הלוג: ' + M(expr([[1, 'x'], [m, '']]) + ' = ' + b + sup(k) + ' = ' + Math.pow(b, k)), M('x = ' + N(x)), 'בדיקה: הביטוי בתוך הלוג חיובי ✓'], chk: (v) => v[0] + m > 0 && near(Math.log(v[0] + m) / Math.log(b), k) });
  }

  /* trig exact values: index into list of 'nice' values */
  const TRIG_HTML = {
    '0': '0', '1/2': F(1, 2), '-1/2': '−' + F(1, 2), 'r2/2': F(SQ(2), 2), '-r2/2': '−' + F(SQ(2), 2), 'r3/2': F(SQ(3), 2), '-r3/2': '−' + F(SQ(3), 2),
    '1': '1', '-1': '−1', 'r3': SQ(3), '-r3': '−' + SQ(3), 'r3/3': F(SQ(3), 3), '-r3/3': '−' + F(SQ(3), 3)
  };
  const TRIG_NUM = { '0': 0, '1/2': 0.5, '-1/2': -0.5, 'r2/2': Math.SQRT2 / 2, '-r2/2': -Math.SQRT2 / 2, 'r3/2': Math.sqrt(3) / 2, '-r3/2': -Math.sqrt(3) / 2, '1': 1, '-1': -1, 'r3': Math.sqrt(3), '-r3': -Math.sqrt(3), 'r3/3': Math.sqrt(3) / 3, '-r3/3': -Math.sqrt(3) / 3 };
  function trigKey(fn, deg) {
    const ref = { 0: 0, 30: 30, 45: 45, 60: 60, 90: 90 };
    let a = ((deg % 360) + 360) % 360;
    let r, sS = 1, sC = 1;
    if (a <= 90) r = a; else if (a <= 180) { r = 180 - a; sC = -1; } else if (a <= 270) { r = a - 180; sS = -1; sC = -1; } else { r = 360 - a; sS = -1; }
    const sinT = { 0: '0', 30: '1/2', 45: 'r2/2', 60: 'r3/2', 90: '1' }[ref[r]];
    const cosT = { 0: '1', 30: 'r3/2', 45: 'r2/2', 60: '1/2', 90: '0' }[ref[r]];
    const tanT = { 0: '0', 30: 'r3/3', 45: '1', 60: 'r3', 90: null }[ref[r]];
    const neg = (k, s) => (k === '0' || s > 0 ? k : '-' + k);
    if (fn === 'sin') return neg(sinT, sS);
    if (fn === 'cos') return neg(cosT, sC);
    return tanT === null ? null : neg(tanT, sS * sC);
  }

  function u5_trig(R, d) {
    const T = d === 1 ? R.pick(['val1', 'rad', 'val1']) : d === 2 ? R.pick(['val2', 'rad', 'tri']) : R.pick(['val2', 'tri', 'rad2', 'val2']);
    if (T === 'val1' || T === 'val2') {
      const angles = T === 'val1' ? [0, 30, 45, 60, 90] : [120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
      let fn, deg, key; do { fn = R.pick(['sin', 'cos', 'tan']); deg = R.pick(angles); key = trigKey(fn, deg); } while (key === null);
      const pool = Object.keys(TRIG_HTML).filter((k) => k !== key && (fn === 'tan' ? true : !['r3', '-r3', 'r3/3', '-r3/3'].includes(k)));
      const neighbors = [key[0] === '-' ? key.slice(1) : '-' + key].filter((k) => k !== '-0' && TRIG_HTML[k] && k !== key);
      const others = [...new Set(neighbors.concat(R.shuffle(pool)))].filter((k) => k !== key).slice(0, 3);
      return {
        text: 'מה הערך המדויק?', math: M(fn + ' ' + deg + '°'), ans: choice(M(TRIG_HTML[key]), others.map((k) => M(TRIG_HTML[k]))),
        sol: T === 'val1' ? ['ערכים שכדאי לזכור: ' + M('sin 30° = ' + F(1, 2) + ' ,  sin 45° = ' + F(SQ(2), 2) + ' ,  sin 60° = ' + F(SQ(3), 2)), M(fn + ' ' + deg + '° = ' + TRIG_HTML[key])] : ['זווית ייחוס ורביע: מוצאים את הזווית החדה המתאימה, ואת הסימן לפי הרביע.', M(fn + ' ' + deg + '° = ' + TRIG_HTML[key])],
        chkChoice: (i) => i === 0, chkTrig: { fn, deg, keys: [key].concat(others) }
      };
    }
    if (T === 'rad' || T === 'rad2') {
      const deg = R.pick(T === 'rad' ? [30, 45, 60, 90, 180, 360] : [120, 135, 150, 210, 225, 240, 270, 300, 315, 330]);
      const rq = q(deg, 180);
      const H = (x) => (x.n === 1 ? '' : x.n) + 'π' + (x.d === 1 ? '' : '/' + x.d);
      const wrongs = [q(deg, 90), q(deg, 360), q(180, deg), rq.add(q(1, 6)), rq.add(q(1, 4))].filter((x) => !x.eq(rq)).map(H);
      return {
        text: 'המירו לרדיאנים:', math: M(deg + '°'), ans: choice(M(H(rq)), [...new Set(wrongs)].filter((w) => w !== H(rq)).slice(0, 3).map(M)),
        sol: [M('180° = π') + ' ,  לכן כופלים ב-' + M(F('π', 180)), M(deg + ' × ' + F('π', 180) + ' = ' + H(rq))], chkChoice: (i) => i === 0, chkRad: { deg, ans: rq.toNumber() }
      };
    }
    const [a, b, c] = R.pick(TRIPLES.slice(0, 5)); const which = R.pick(['cos', 'tan']);
    const ans = which === 'cos' ? q(b, c) : q(a, b);
    return num(ans, { text: 'הזווית ' + M('α') + ' חדה ו-' + M('sin α = ' + F(a, c)) + '. מהו ' + M(which + ' α') + '?', wrong: [q(a, c), q(c, b), which === 'cos' ? q(a, b) : q(b, c)].filter((z) => !z.eq(ans)), sol: [M('sin' + sup(2) + 'α + cos' + sup(2) + 'α = 1') + ' ← ' + M('cos α = ' + SQ('1 − ' + F(a * a, c * c)) + ' = ' + F(b, c / gcd(b, c) * gcd(b, c))), which === 'tan' ? M('tan α = ' + F('sin α', 'cos α') + ' = ' + ans.html()) : 'התשובה: ' + M(ans.html())], chk: (v) => { const al = Math.asin(a / c); return near(v[0], which === 'cos' ? Math.cos(al) : Math.tan(al)); } });
  }

  function u5_anal(R, d) {
    const T = d === 1 ? R.pick(['mid', 'dist']) : d === 2 ? R.pick(['dist', 'circ', 'perp', 'mid']) : R.pick(['circGen', 'perp', 'dist']);
    if (T === 'mid') { const x1 = R.int(-9, 9), y1 = R.int(-9, 9), x2 = R.int(-9, 9), y2 = R.int(-9, 9); const mx = q(x1 + x2, 2), my = q(y1 + y2, 2); return { text: 'מהי נקודת האמצע של הקטע?', math: M('A' + pt(x1, y1) + ' ,  B' + pt(x2, y2)), ans: fields('( [0] , [1] )', [mx, my]), sol: ['ממוצע של ה-' + M('x') + ' וממוצע של ה-' + M('y') + ':', M('x = ' + F(N(x1) + ' + ' + P(x2), 2) + ' = ' + mx.html()) + ' ,  ' + M('y = ' + F(N(y1) + ' + ' + P(y2), 2) + ' = ' + my.html())], chk: (v) => near(v[0], (x1 + x2) / 2) && near(v[1], (y1 + y2) / 2) }; }
    if (T === 'dist') { const [a, b, c] = R.pick(TRIPLES.slice(0, 6)); const x1 = R.int(-8, 8), y1 = R.int(-8, 8); const sx = R.sign(), sy = R.sign(); const sw = R.chance(0.5); const dx = sw ? b : a, dy = sw ? a : b; const x2 = x1 + sx * dx, y2 = y1 + sy * dy; return num(c, { text: 'מהו המרחק בין הנקודות?', math: M('A' + pt(x1, y1) + ' ,  B' + pt(x2, y2)), wrong: [dx + dy, c * c, c + 1], sol: [M('d = ' + SQ('(x<sub>2</sub> − x<sub>1</sub>)' + sup(2) + ' + (y<sub>2</sub> − y<sub>1</sub>)' + sup(2))), M('d = ' + SQ(dx + sup(2) + ' + ' + dy + sup(2)) + ' = ' + SQ(c * c) + ' = ' + c)], chk: (v) => near(v[0], Math.hypot(x2 - x1, y2 - y1)) }); }
    if (T === 'perp') { const m = R.pick([q(2), q(-3), q(1, 2), q(-2, 3), q(3, 4), q(4), q(-1, 5), q(5, 2)]); const b = R.int(-9, 9); const ans = q(-1).div(m); return num(ans, { text: 'מה השיפוע של ישר <b>מאונך</b> לישר?', math: M('y = ' + expr([[m, 'x'], [b, '']])), wrong: [m, m.neg(), q(1).div(m)].filter((z) => !z.eq(ans)), sol: ['ישרים מאונכים: ' + M('m<sub>1</sub> · m<sub>2</sub> = −1'), M('m<sub>2</sub> = ' + F('−1', m.html()) + ' = ' + ans.html())], chk: (v) => near(v[0] * m.toNumber(), -1) }); }
    const a = R.int(-6, 6), b = R.int(-6, 6), r = R.int(1, 9);
    if (T === 'circ') { const show = '(' + expr([[1, 'x'], [-a, '']]) + ')' + sup(2) + ' + (' + expr([[1, 'y'], [-b, '']]) + ')' + sup(2) + ' = ' + r * r; return { text: 'מהם המרכז והרדיוס של המעגל?', math: M(show.replace('(x)' + sup(2), 'x' + sup(2)).replace('(y)' + sup(2), 'y' + sup(2))), ans: fields('מרכז ( [0] , [1] ) &nbsp; רדיוס [2]', [a, b, r]), sol: ['משוואת מעגל: ' + M('(x − a)' + sup(2) + ' + (y − b)' + sup(2) + ' = R' + sup(2)), 'המרכז ' + M(pt(a, b)) + ' (שימו לב להיפוך הסימן!) והרדיוס ' + M(SQ(r * r) + ' = ' + r)], chk: (v) => near(v[0], a) && near(v[1], b) && near(v[2] * v[2], r * r) && v[2] > 0 }; }
    const cst = a * a + b * b - r * r;
    const show = 'x' + sup(2) + ' + y' + sup(2) + tail(expr([[-2 * a, 'x'], [-2 * b, 'y'], [cst, '']])) + ' = 0';
    const sqx = a === 0 ? 'x' + sup(2) : '(' + expr([[1, 'x'], [-a, '']]) + ')' + sup(2);
    const sqy = b === 0 ? 'y' + sup(2) : '(' + expr([[1, 'y'], [-b, '']]) + ')' + sup(2);
    return { text: 'מהם המרכז והרדיוס של המעגל?', math: M(show), ans: fields('מרכז ( [0] , [1] ) &nbsp; רדיוס [2]', [a, b, r]), sol: ['משלימים לריבוע:', M(sqx + ' + ' + sqy + ' = ' + (a * a + b * b - cst)), 'המרכז ' + M(pt(a, b)) + ' והרדיוס ' + M(SQ(r * r) + ' = ' + r)], chk: (v) => { const [x, y, rr] = v; return rr > 0 && near(x * x + y * y - 2 * a * x - 2 * b * y + cst, -(rr * rr)) && near(x, a) && near(y, b); } };
  }

  /* ===================== 5 יח' — שלב ב' ===================== */

  const evalPoly = (c, x) => c.reduce((s, k) => s * x + k, 0);
  const dPoly = (c) => { const n = c.length - 1; return c.slice(0, -1).map((k, i) => k * (n - i)); };
  const numDeriv = (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;
  const nearD = (a, b) => Math.abs(a - b) < 1e-4 * (1 + Math.abs(b));

  function u5_deriv(R, d) {
    const T = d === 1 ? R.pick(['poly', 'poly', 'ext']) : d === 2 ? R.pick(['recip', 'sqrt', 'prod', 'ext']) : R.pick(['exp', 'ln', 'trig', 'ext3']);
    if (T === 'poly') {
      const c = [R.int(-3, 3), R.int(-5, 5), R.int(-9, 9), R.int(-9, 9)]; if (c[0] === 0 && c[1] === 0) c[1] = 2;
      const x0 = R.int(-3, 3); const dc = dPoly(c); const ans = evalPoly(dc, x0);
      return num(ans, { text: 'מהו ' + M("f'(" + N(x0) + ')') + '?', math: M('f(x) = ' + poly(c)), wrong: [evalPoly(c, x0), ans + 1, -ans].filter((z) => z !== ans), sol: ['גוזרים: ' + M('(x' + sup('n') + ")' = nx" + sup('n−1')), M("f'(x) = " + poly(dc)), M("f'(" + N(x0) + ') = ' + N(ans))], chk: (v) => nearD(v[0], numDeriv((x) => evalPoly(c, x), x0)) });
    }
    if (T === 'recip') {
      const a = R.nz(-8, 8), b = R.int(-4, 4), x0 = R.nz(-4, 4); const ans = q(-a, x0 * x0).add(2 * b * x0);
      return num(ans, { text: 'מהו ' + M("f'(" + N(x0) + ')') + '?', math: M('f(x) = ' + (a < 0 ? '−' : '') + F(Math.abs(a), 'x') + tail(expr([[b, 'x' + sup(2)]]))), wrong: [q(a, x0 * x0).add(2 * b * x0), ans.neg(), q(-a, x0).add(2 * b * x0)].filter((z) => !z.eq(ans)), sol: [M('(' + F(1, 'x') + ")' = −" + F(1, 'x' + sup(2))), M("f'(x) = " + (a > 0 ? '−' : '') + F(Math.abs(a), 'x' + sup(2)) + tail(expr([[2 * b, 'x']]))), M("f'(" + N(x0) + ') = ' + ans.html())], chk: (v) => nearD(v[0], numDeriv((x) => a / x + b * x * x, x0)) });
    }
    if (T === 'sqrt') {
      const a = R.nz(-6, 6), s = R.int(1, 6), x0 = s * s; const ans = q(a, 2 * s);
      return num(ans, { text: 'מהו ' + M("f'(" + x0 + ')') + '?', math: M('f(x) = ' + pre(a) + SQ('x')), wrong: [q(a, s), q(a * s, 2), q(a, 2 * x0)].filter((z) => !z.eq(ans)), sol: [M('(' + SQ('x') + ")' = " + F(1, '2' + SQ('x'))), M("f'(" + x0 + ') = ' + F(N(a), '2' + SQ(x0)) + ' = ' + F(N(a), 2 * s) + ' = ' + ans.html())], chk: (v) => nearD(v[0], numDeriv((x) => a * Math.sqrt(x), x0)) });
    }
    if (T === 'prod') {
      const a = R.nz(-5, 5), b = R.nz(-5, 5), x0 = R.int(-3, 3); const ans = 2 * x0 * (x0 + b) + (x0 * x0 + a);
      return num(ans, { text: 'מהו ' + M("f'(" + N(x0) + ')') + '? (נגזרת של מכפלה)', math: M('f(x) = (' + expr([[1, 'x' + sup(2)], [a, '']]) + ')(' + expr([[1, 'x'], [b, '']]) + ')'), wrong: [2 * x0, ans + 1, 2 * x0 * (x0 + b)].filter((z) => z !== ans), sol: [M("(uv)' = u'v + uv'"), M("f'(x) = 2x(" + expr([[1, 'x'], [b, '']]) + ') + (' + expr([[1, 'x' + sup(2)], [a, '']]) + ')'), M("f'(" + N(x0) + ') = ' + N(2 * x0 * (x0 + b)) + ' + ' + P(x0 * x0 + a) + ' = ' + N(ans))], chk: (v) => nearD(v[0], numDeriv((x) => (x * x + a) * (x + b), x0)) });
    }
    if (T === 'exp') {
      const k = R.nz(-5, 5), c = R.int(-4, 4);
      return num(k + 2 * c * 0, { text: 'מהו ' + M("f'(0)") + '?', math: M('f(x) = e' + sup(coefX(k, 'x')) + tail(expr([[c, 'x' + sup(2)]]))), wrong: [1, k * k, -k].filter((z) => z !== k), sol: [M('(e' + sup('kx') + ")' = k · e" + sup('kx')), M("f'(x) = " + N(k) + 'e' + sup(coefX(k, 'x')) + tail(expr([[2 * c, 'x']]))), M("f'(0) = " + N(k) + ' · e' + sup(0) + ' + 0 = ' + N(k))], chk: (v) => nearD(v[0], numDeriv((x) => Math.exp(k * x) + c * x * x, 0)) });
    }
    if (T === 'ln') {
      const which = R.int(0, 2);
      if (which === 0) { const k = R.int(2, 9), x0 = R.int(1, 9); const ans = q(1, x0); return num(ans, { text: 'מהו ' + M("f'(" + x0 + ')') + '?', math: M('f(x) = ln(' + k + 'x)'), wrong: [q(k, x0), q(1, k * x0), q(k)].filter((z) => !z.eq(ans)), sol: [M('(ln(kx))\' = ' + F('k', 'kx') + ' = ' + F(1, 'x')) + ' — ה-' + M('k') + ' מצטמצם!', M("f'(" + x0 + ') = ' + ans.html())], chk: (v) => nearD(v[0], numDeriv((x) => Math.log(k * x), x0)) }); }
      if (which === 1) { return num(1, { text: 'מהו ' + M("f'(1)") + '?', math: M('f(x) = x · ln x'), wrong: [0, 2, -1], sol: [M("f'(x) = 1 · ln x + x · " + F(1, 'x') + ' = ln x + 1'), M("f'(1) = ln 1 + 1 = 0 + 1 = 1")], chk: (v) => nearD(v[0], numDeriv((x) => x * Math.log(x), 1)) }); }
      const x0 = R.int(1, 6); const ans = q(2 * x0).add(q(1, x0));
      return num(ans, { text: 'מהו ' + M("f'(" + x0 + ')') + '?', math: M('f(x) = x' + sup(2) + ' + ln x'), wrong: [q(2 * x0), ans.add(1), q(x0 * x0)].filter((z) => !z.eq(ans)), sol: [M("f'(x) = 2x + " + F(1, 'x')), M("f'(" + x0 + ') = ' + 2 * x0 + ' + ' + F(1, x0) + ' = ' + ans.html())], chk: (v) => nearD(v[0], numDeriv((x) => x * x + Math.log(x), x0)) });
    }
    if (T === 'trig') {
      const k = R.nz(-4, 4); const isSin = R.chance(0.6);
      if (isSin) return num(k, { text: 'מהו ' + M("f'(0)") + '?', math: M('f(x) = sin(' + coefX(k, 'x') + ')'), wrong: [1, 0, -k].filter((z) => z !== k), sol: [M("(sin(kx))' = k · cos(kx)"), M("f'(0) = " + N(k) + ' · cos 0 = ' + N(k))], chk: (v) => nearD(v[0], numDeriv((x) => Math.sin(k * x), 0)) });
      return num(0, { text: 'מהו ' + M("f'(0)") + '?', math: M('f(x) = cos(' + coefX(k, 'x') + ')'), wrong: [k, -k, 1], sol: [M("(cos(kx))' = −k · sin(kx)"), M("f'(0) = −" + P(k) + ' · sin 0 = 0')], chk: (v) => nearD(v[0], numDeriv((x) => Math.cos(k * x), 0)) });
    }
    if (T === 'ext') {
      const a = R.pick([1, 1, -1, 2, -2]); const b = R.nz(-9, 9) * (a === 1 || a === -1 ? 2 : 1); const c = R.int(-9, 9);
      const x0 = q(-b, 2 * a); const kind = a > 0 ? 'מינימום' : 'מקסימום';
      return num(x0, { text: 'בעבור איזה ' + M('x') + ' יש לפונקציה ' + kind + '?', math: M('f(x) = ' + poly([a, b, c])), wrong: [q(b, 2 * a), q(-b, a), q(c)].filter((z) => !z.eq(x0)), sol: ['משווים את הנגזרת ל-0: ' + M("f'(x) = " + poly([2 * a, b]) + ' = 0'), M('x = ' + x0.html())], chk: (v) => nearD(numDeriv((x) => a * x * x + b * x + c, v[0]), 0) });
    }
    const a = R.int(1, 5); const wantMax = R.chance(0.5); const ans = wantMax ? -a : a;
    return num(ans, { text: 'לפונקציה יש נקודת ' + (wantMax ? '<b>מקסימום</b>' : '<b>מינימום</b>') + '. מהו ה-' + M('x') + ' שלה?', math: M('f(x) = ' + poly([1, 0, -3 * a * a, R.int(-5, 5)])), wrong: [-ans, a * a, 3 * a].filter((z) => z !== ans), sol: [M("f'(x) = 3x" + sup(2) + ' − ' + 3 * a * a + ' = 0') + ' ← ' + M('x = ±' + a), M("f''(x) = 6x") + ' :  ' + M("f''(" + N(-a) + ') < 0') + ' ← מקסימום ,  ' + M("f''(" + a + ') > 0') + ' ← מינימום', 'התשובה: ' + M('x = ' + N(ans))], chk: (v) => { const f = (x) => x * x * x - 3 * a * a * x; const dd = f(v[0] + 0.01) + f(v[0] - 0.01) - 2 * f(v[0]); return nearD(numDeriv(f, v[0]), 0) && (wantMax ? dd < 0 : dd > 0); } });
  }

  function u5_tangent(R, d) {
    const c = d === 1 ? [R.nz(-3, 3), R.int(-6, 6), R.int(-9, 9)] : [R.int(-2, 2) || 1, R.int(-4, 4), R.int(-6, 6), R.int(-9, 9)];
    const x0 = R.int(-3, 3); const m = evalPoly(dPoly(c), x0); const y0 = evalPoly(c, x0); const n = y0 - m * x0;
    return {
      text: 'מצאו את משוואת המשיק לגרף הפונקציה בנקודה שבה ' + M('x = ' + N(x0)) + ':', math: M('f(x) = ' + poly(c)),
      ans: fields('y = [0]x + [1]', [m, n]),
      sol: [M("f'(x) = " + poly(dPoly(c))) + ' ← השיפוע ' + M("m = f'(" + N(x0) + ') = ' + N(m)), 'נקודת ההשקה: ' + M('f(' + N(x0) + ') = ' + N(y0)) + ' ← ' + M(pt(x0, y0)), M('y − ' + P(y0) + ' = ' + N(m) + '(x − ' + P(x0) + ')') + ' ← ' + M('y = ' + expr([[m, 'x'], [n, '']]))],
      chk: (v) => nearD(v[0], numDeriv((x) => evalPoly(c, x), x0)) && nearD(v[0] * x0 + v[1], evalPoly(c, x0))
    };
  }

  function simpson(f, a, b) { const n = 2000, h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return (s * h) / 3; }

  function u5_integral(R, d) {
    const T = d === 1 ? R.pick(['def', 'def']) : d === 2 ? R.pick(['def', 'area', 'recip']) : R.pick(['def3', 'between', 'area', 'recip']);
    if (T === 'def' || T === 'def3') {
      const c = T === 'def' ? [0, R.int(-3, 3) * 3, R.int(-6, 6) * 2, R.int(-9, 9)] : [R.int(-2, 2) * 4, R.int(-3, 3) * 3, R.int(-4, 4) * 2, R.int(-6, 6)];
      if (c.every((k) => k === 0)) c[3] = 2;
      let a = R.int(-2, 2), b = a + R.int(1, 3);
      const Fq = (x) => q(c[0]).mul(q(x).pow(4)).div(4).add(q(c[1]).mul(q(x).pow(3)).div(3)).add(q(c[2]).mul(q(x).pow(2)).div(2)).add(q(c[3]).mul(x));
      const ans = Fq(b).sub(Fq(a));
      const Fh = expr([[q(c[0], 4), 'x' + sup(4)], [q(c[1], 3), 'x' + sup(3)], [q(c[2], 2), 'x' + sup(2)], [c[3], 'x']]);
      return num(ans, { text: 'חשבו את האינטגרל:', math: M(INT(a, b) + '(' + poly(c.slice(c[0] === 0 ? 1 : 0)) + ') dx'), wrong: [ans.neg(), Fq(b), ans.add(1)].filter((z) => !z.eq(ans)), sol: ['פונקציה קדומה: ' + M('F(x) = ' + Fh), M('F(' + N(b) + ') − F(' + N(a) + ') = ' + Fq(b).html() + ' − ' + P(Fq(a)) + ' = ' + ans.html())], chk: (v) => near(v[0], simpson((x) => evalPoly(c, x), a, b)) });
    }
    if (T === 'area') {
      const k = R.int(1, 6); const ans = q(k * k * k, 6);
      return num(ans, { text: 'מהו השטח הכלוא בין גרף הפונקציה לבין ציר ' + M('x') + '?', math: M('y = ' + poly([-1, k, 0])), wrong: [q(k * k * k, 3), q(k * k * k, 2), ans.add(1)].filter((z) => !z.eq(ans)), sol: ['נקודות חיתוך עם ציר ' + M('x') + ': ' + M('x = 0 , x = ' + k), M(INT(0, k) + '(' + poly([-1, k, 0]) + ') dx = [' + expr([[q(k, 2), 'x' + sup(2)], [q(-1, 3), 'x' + sup(3)]]) + ']'), M('= ' + q(k * k * k, 2).html() + ' − ' + q(k * k * k, 3).html() + ' = ' + ans.html())], chk: (v) => near(v[0], simpson((x) => k * x - x * x, 0, k)) });
    }
    if (T === 'recip') {
      const b = R.int(2, 6); const ans = q(1).sub(q(1, b));
      return num(ans, { text: 'חשבו את האינטגרל:', math: M(INT(1, b) + F(1, 'x' + sup(2)) + ' dx'), wrong: [q(1, b), q(b - 1), q(1, b * b)].filter((z) => !z.eq(ans)), sol: ['פונקציה קדומה של ' + M(F(1, 'x' + sup(2))) + ' היא ' + M('−' + F(1, 'x')), M('[−' + F(1, 'x') + '] = −' + F(1, b) + ' − (−1) = ' + ans.html())], chk: (v) => near(v[0], simpson((x) => 1 / (x * x), 1, b)) });
    }
    const k = R.int(1, 4); const ans = q(k * k * k, 6);
    return num(ans, { text: 'מהו השטח הכלוא בין שני הגרפים?', math: M('y = ' + coefX(k, 'x')) + ' ,  ' + M('y = x' + sup(2)), wrong: [q(k * k, 2), q(k * k * k, 3), ans.add(q(1, 6))].filter((z) => !z.eq(ans)), sol: ['נקודות חיתוך: ' + M('x' + sup(2) + ' = ' + coefX(k, 'x')) + ' ← ' + M('x = 0 , x = ' + k), M(INT(0, k) + '(' + expr([[k, 'x'], [-1, 'x' + sup(2)]]) + ') dx = ' + q(k * k * k, 2).html() + ' − ' + q(k * k * k, 3).html() + ' = ' + ans.html())], chk: (v) => near(v[0], simpson((x) => k * x - x * x, 0, k)) });
  }

  function u5_prob(R, d) {
    const T = d === 1 ? R.pick(['die', 'dice2', 'coins']) : d === 2 ? R.pick(['dice2', 'coins', 'urn']) : R.pick(['binom', 'urn', 'urnMix']);
    if (T === 'die') {
      const k = R.int(1, 5); const ans = q(6 - k, 6);
      return num(ans, { text: 'מטילים קובייה הוגנת. מה ההסתברות לקבל מספר <b>גדול מ-' + M(N(k)) + '</b>?', wrong: [q(k, 6), q(7 - k, 6), q(1, 6)].filter((z) => !z.eq(ans)), sol: ['תוצאות מתאימות: ' + M(Array.from({ length: 6 - k }, (_, i) => k + 1 + i).join(', ')) + ' — ' + M(N(6 - k)) + ' מתוך 6', M('P = ' + F(6 - k, 6) + (ans.d !== 6 ? ' = ' + ans.html() : ''))], chk: (v) => { let c = 0; for (let i = 1; i <= 6; i++) if (i > k) c++; return near(v[0], c / 6); } });
    }
    if (T === 'dice2') {
      const s = R.int(2, 12); const cnt = 6 - Math.abs(s - 7); const ans = q(cnt, 36);
      return num(ans, { text: 'מטילים שתי קוביות הוגנות. מה ההסתברות שסכום התוצאות יהיה ' + M(N(s)) + '?', wrong: [q(1, 11), q(cnt, 12), q(cnt + 1, 36)].filter((z) => !z.eq(ans)), sol: ['יש ' + M('6 × 6 = 36') + ' תוצאות אפשריות.', 'זוגות עם סכום ' + M(N(s)) + ': ' + M(Array.from({ length: 6 }, (_, i) => i + 1).filter((a) => s - a >= 1 && s - a <= 6).map((a) => '(' + a + ',' + (s - a) + ')').join(' ')), M('P = ' + F(cnt, 36) + (ans.d !== 36 ? ' = ' + ans.html() : ''))], chk: (v) => { let c = 0; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === s) c++; return near(v[0], c / 36); } });
    }
    if (T === 'coins') {
      const n = R.int(2, d === 1 ? 3 : 5), k = R.int(0, n); const ans = q(nCr(n, k), Math.pow(2, n));
      return num(ans, { text: 'מטילים ' + M(N(n)) + ' מטבעות הוגנים. מה ההסתברות לקבל <b>בדיוק</b> ' + M(N(k)) + ' פעמים "עץ"?', wrong: [q(1, Math.pow(2, n)), q(k, n), q(1, n + 1)].filter((z) => !z.eq(ans)), sol: ['יש ' + M('2' + sup(n) + ' = ' + Math.pow(2, n)) + ' תוצאות שוות-הסתברות.', 'מספר הדרכים לבחור איפה יופיע "עץ": ' + M('C(' + n + ',' + k + ') = ' + nCr(n, k)), M('P = ' + F(nCr(n, k), Math.pow(2, n)) + (ans.d !== Math.pow(2, n) ? ' = ' + ans.html() : ''))], chk: (v) => { let c = 0; for (let m = 0; m < 1 << n; m++) { let b = 0; for (let t = 0; t < n; t++) if (m >> t & 1) b++; if (b === k) c++; } return near(v[0], c / (1 << n)); } });
    }
    if (T === 'urn' || T === 'urnMix') {
      const r = R.int(2, 7), b = R.int(2, 7), t = r + b; const mix = T === 'urnMix';
      const ans = mix ? q(2 * r * b, t * (t - 1)) : q(r * (r - 1), t * (t - 1));
      return num(ans, { text: 'בקופסה ' + M(N(r)) + ' כדורים אדומים ו-' + M(N(b)) + ' כחולים. מוציאים שני כדורים <b>בלי החזרה</b>. מה ההסתברות ' + (mix ? 'שיצא כדור אחד מכל צבע' : 'ששניהם אדומים') + '?', wrong: mix ? [q(r * b, t * (t - 1)), q(2 * r * b, t * t), q(1, 2)].filter((z) => !z.eq(ans)) : [q(r * r, t * t), q(r, t), q(r * (r - 1), t * t)].filter((z) => !z.eq(ans)), sol: mix ? ['שתי אפשרויות: אדום ואז כחול, או כחול ואז אדום.', M(F(r, t) + ' · ' + F(b, t - 1) + ' + ' + F(b, t) + ' · ' + F(r, t - 1) + ' = ' + F(2 * r * b, t * (t - 1)) + ' = ' + ans.html())] : ['ראשון אדום: ' + M(F(r, t)) + ' ,  אחר כך נשארו ' + M(N(r - 1)) + ' אדומים מתוך ' + M(N(t - 1)), M(F(r, t) + ' · ' + F(r - 1, t - 1) + ' = ' + ans.html())], chk: (v) => { let c = 0, all = 0; for (let i = 0; i < t; i++) for (let j = 0; j < t; j++) { if (i === j) continue; all++; const ri = i < r, rj = j < r; if (mix ? ri !== rj : ri && rj) c++; } return near(v[0], c / all); } });
    }
    const n = R.int(3, 5), k = R.int(1, n - 1); const p = R.pick([q(1, 3), q(1, 4), q(2, 3), q(1, 5)]);
    const ans = q(nCr(n, k)).mul(p.pow(k)).mul(q(1).sub(p).pow(n - k));
    return num(ans, { text: 'ההסתברות שקלע יפגע במטרה היא ' + M(p.html()) + '. הוא יורה ' + M(N(n)) + ' פעמים. מה ההסתברות שיפגע <b>בדיוק</b> ' + M(N(k)) + ' פעמים?', wrong: [p.pow(k), q(nCr(n, k)).mul(p.pow(k)), p.pow(k).mul(q(1).sub(p).pow(n - k))].filter((z) => !z.eq(ans)), sol: ['נוסחת ברנולי: ' + M('P = C(n,k) · p' + sup('k') + ' · (1−p)' + sup('n−k')), M('C(' + n + ',' + k + ') · (' + p.html() + ')' + sup(k) + ' · (' + q(1).sub(p).html() + ')' + sup(n - k)), M('= ' + nCr(n, k) + ' · ' + p.pow(k).html() + ' · ' + q(1).sub(p).pow(n - k).html() + ' = ' + ans.html())], chk: (v) => { const pp = p.toNumber(); let s = 0; for (let m = 0; m < 1 << n; m++) { let b = 0; for (let t = 0; t < n; t++) if (m >> t & 1) b++; if (b === k) s += Math.pow(pp, k) * Math.pow(1 - pp, n - k); } return near(v[0], s); } });
  }

  function countPerms(n, k) { let c = 0; const used = Array(n).fill(false); (function go(depth) { if (depth === k) { c++; return; } for (let i = 0; i < n; i++) if (!used[i]) { used[i] = true; go(depth + 1); used[i] = false; } })(0); return c; }
  function countSubsets(n, k) { let c = 0; for (let m = 0; m < 1 << n; m++) { let b = 0; for (let t = 0; t < n; t++) if (m >> t & 1) b++; if (b === k) c++; } return c; }

  function u5_comb(R, d) {
    const T = d === 1 ? R.pick(['fact', 'perm', 'code']) : d === 2 ? R.pick(['perm', 'choose', 'digits']) : R.pick(['choose', 'committee', 'digits']);
    if (T === 'fact') { const n = R.int(3, 7); return num(fact(n), { text: 'בכמה דרכים אפשר לסדר ' + M(N(n)) + ' ספרים שונים על מדף?', wrong: [n * n, fact(n - 1), n * (n - 1)].filter((z) => z !== fact(n)), sol: ['למקום הראשון ' + M(N(n)) + ' אפשרויות, לשני ' + M(N(n - 1)) + ', וכן הלאה:', M(n + '! = ' + Array.from({ length: n }, (_, i) => n - i).join(' × ') + ' = ' + fact(n))], chk: (v) => v[0] === countPerms(n, n) }); }
    if (T === 'perm') { const n = R.int(5, 10), k = R.int(2, 3); const ans = nPr(n, k); return num(ans, { text: 'ב-' + M(N(n)) + ' רצים מתחרים. בכמה דרכים אפשר לחלק מדליות ל-' + M(N(k)) + ' המקומות הראשונים?', wrong: [nCr(n, k), Math.pow(n, k), ans + n].filter((z) => z !== ans), sol: ['הסדר חשוב (זהב ≠ כסף):', M(Array.from({ length: k }, (_, i) => n - i).join(' × ') + ' = ' + ans)], chk: (v) => v[0] === countPerms(n, k) }); }
    if (T === 'code') { const k = R.int(2, 4), base = R.pick([2, 3, 10]); const ans = Math.pow(base, k); const what = base === 10 ? 'ספרות (0–9), וספרות יכולות לחזור' : base === 2 ? 'אפשרויות: 0 או 1' : 'אותיות מתוך A, B, C, ואותיות יכולות לחזור'; return num(ans, { text: 'קוד באורך ' + M(N(k)) + ' בנוי מ' + what + '. כמה קודים שונים יש?', wrong: [base * k, nPr(base, Math.min(k, base)), ans - 1].filter((z) => z !== ans), sol: ['לכל מקום יש ' + M(N(base)) + ' אפשרויות:', M(base + sup(k) + ' = ' + ans)], chk: (v) => v[0] === Math.pow(base, k) }); }
    if (T === 'choose') { const n = R.int(5, 12), k = R.int(2, 4); const ans = nCr(n, k); return num(ans, { text: 'בכיתה ' + M(N(n)) + ' תלמידים. בכמה דרכים אפשר לבחור ' + M(N(k)) + ' נציגים (הסדר לא חשוב)?', wrong: [nPr(n, k), n * k, ans + 1].filter((z) => z !== ans), sol: ['הסדר לא חשוב ← צירופים:', M('C(' + n + ',' + k + ') = ' + F(n + '!', k + '! · ' + (n - k) + '!') + ' = ' + F(nPr(n, k), fact(k)) + ' = ' + ans)], chk: (v) => v[0] === countSubsets(n, k) }); }
    if (T === 'digits') { const n = R.int(4, 7), k = 3; const ans = nPr(n, k); return num(ans, { text: 'כמה מספרים בני ' + M('3') + ' ספרות <b>שונות</b> אפשר ליצור מהספרות ' + M(Array.from({ length: n }, (_, i) => i + 1).join(', ')) + '?', wrong: [Math.pow(n, 3), nCr(n, 3), ans - n].filter((z) => z !== ans), sol: ['למאות ' + M(N(n)) + ' אפשרויות, לעשרות ' + M(N(n - 1)) + ', ליחידות ' + M(N(n - 2)) + ':', M(n + ' × ' + (n - 1) + ' × ' + (n - 2) + ' = ' + ans)], chk: (v) => v[0] === countPerms(n, 3) }); }
    const a = R.int(4, 7), b = R.int(3, 6); const ans = nCr(a, 2) * nCr(b, 2);
    return num(ans, { text: 'בחוג ' + M(N(a)) + ' בנות ו-' + M(N(b)) + ' בנים. בוחרים ועדה של ' + M('2') + ' בנות ו-' + M('2') + ' בנים. כמה ועדות שונות אפשר לבחור?', wrong: [nCr(a + b, 4), nCr(a, 2) + nCr(b, 2), nPr(a, 2) * nPr(b, 2)].filter((z) => z !== ans), sol: ['בוחרים בנפרד וכופלים:', M('C(' + a + ',2) × C(' + b + ',2) = ' + nCr(a, 2) + ' × ' + nCr(b, 2) + ' = ' + ans)], chk: (v) => v[0] === countSubsets(a, 2) * countSubsets(b, 2) });
  }

  function u5_complex(R, d) {
    const T = d === 1 ? R.pick(['add', 'ipow', 'mul']) : d === 2 ? R.pick(['mul', 'abs', 'conj', 'ipow']) : R.pick(['div', 'div', 'mul', 'abs']);
    const z = (a, b) => expr([[a, ''], [b, 'i']]);
    if (T === 'add') {
      const a = R.nz(-9, 9), b = R.nz(-9, 9), c = R.nz(-9, 9), e = R.nz(-9, 9); const minus = R.chance(0.5);
      const re = minus ? a - c : a + c, im = minus ? b - e : b + e;
      return { text: 'חשבו:', math: M('(' + z(a, b) + ')' + (minus ? ' − ' : ' + ') + '(' + z(c, e) + ')'), ans: fields('[0] + [1]i', [re, im]), sol: ['ממשי עם ממשי, מדומה עם מדומה:', M('(' + N(a) + (minus ? ' − ' : ' + ') + P(c) + ') + (' + N(b) + (minus ? ' − ' : ' + ') + P(e) + ')i = ' + z(re, im))], chk: (v) => near(v[0], minus ? a - c : a + c) && near(v[1], minus ? b - e : b + e) };
    }
    if (T === 'ipow') {
      const n = R.int(5, 60); const r = n % 4; const labels = ['1', 'i', '−1', '−i'];
      return { text: 'חשבו:', math: M('i' + sup(n)), ans: choice(M(labels[r]), labels.filter((_, k) => k !== r).map(M)), sol: ['החזקות של ' + M('i') + ' חוזרות כל 4: ' + M('i, −1, −i, 1'), M(n + ' = 4 × ' + Math.floor(n / 4) + ' + ' + r) + ' ← ' + M('i' + sup(n) + ' = i' + sup(r) + ' = ' + labels[r])], chkChoice: (k) => k === 0, chkI: { n, r } };
    }
    if (T === 'mul') {
      const a = R.nz(-6, 6), b = R.nz(-6, 6), c = R.nz(-6, 6), e = R.nz(-6, 6);
      const re = a * c - b * e, im = a * e + b * c;
      return { text: 'חשבו:', math: M('(' + z(a, b) + ')(' + z(c, e) + ')'), ans: fields('[0] + [1]i', [re, im]), sol: ['פותחים סוגריים וזוכרים ש-' + M('i' + sup(2) + ' = −1') + ':', M(N(a * c) + tail(expr([[a * e, 'i']])) + tail(expr([[b * c, 'i']])) + tail(expr([[b * e, 'i' + sup(2)]]))), M('= ' + z(re, im))], chk: (v) => near(v[0], a * c - b * e) && near(v[1], a * e + b * c) };
    }
    if (T === 'abs') {
      const [a, b, c] = R.pick(TRIPLES.slice(0, 6)); const sa = R.sign(), sb = R.sign(); const sw = R.chance(0.5);
      const A = (sw ? b : a) * sa, B = (sw ? a : b) * sb;
      return num(c, { text: 'מהו הערך המוחלט (המודול) של המספר?', math: M('z = ' + z(A, B)), wrong: [Math.abs(A) + Math.abs(B), c * c, c + 1], sol: [M('|z| = ' + SQ('a' + sup(2) + ' + b' + sup(2))), M(SQ(A * A + ' + ' + B * B) + ' = ' + SQ(c * c) + ' = ' + c)], chk: (v) => near(v[0], Math.hypot(A, B)) });
    }
    if (T === 'conj') {
      const a = R.nz(-9, 9), b = R.nz(-9, 9);
      return num(a * a + b * b, { text: 'נתון ' + M('z = ' + z(a, b)) + '. חשבו את ' + M('z · z̄') + ' (z כפול הצמוד שלו):', wrong: [a * a - b * b, a + b, 2 * a].filter((x) => x !== a * a + b * b), sol: ['הצמוד: ' + M('z̄ = ' + z(a, -b)), M('z · z̄ = a' + sup(2) + ' + b' + sup(2) + ' = ' + a * a + ' + ' + b * b + ' = ' + (a * a + b * b))], chk: (v) => near(v[0], (a * a) - (b * -b)) });
    }
    const p = R.nz(-5, 5), s = R.nz(-5, 5), c = R.nz(-4, 4), e = R.nz(-4, 4);
    const a = p * c - s * e, b = p * e + s * c; const den = c * c + e * e;
    return { text: 'חשבו:', math: M(F(z(a, b), z(c, e))), ans: fields('[0] + [1]i', [p, s]), sol: ['כופלים מונה ומכנה בצמוד של המכנה ' + M(z(c, -e)) + ':', 'המכנה: ' + M(c * c + ' + ' + e * e + ' = ' + den), 'המונה: ' + M(z(p * den, s * den)), M('= ' + z(p, s))], chk: (v) => { const re = (a * c + b * e) / den, im = (b * c - a * e) / den; return near(v[0], re) && near(v[1], im); } };
  }

  /* ===================== worlds & skills ===================== */

  /* ===================== כיתות א'–ד' ===================== */
  const range = (a, b) => { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; };
  const EMO = [['🍎', 'תפוחים'], ['🐶', 'כלבלבים'], ['⭐', 'כוכבים'], ['🎈', 'בלונים'], ['🍪', 'עוגיות'], ['🐟', 'דגים'], ['🌸', 'פרחים'], ['🚗', 'מכוניות'], ['⚽', 'כדורים'], ['🍓', 'תותים'], ['🐥', 'אפרוחים'], ['🦋', 'פרפרים']];
  // a row of emoji, split into groups (easier to count)
  function emo(e, n, group) {
    let s = '';
    for (let i = 0; i < n; i++) { s += e; if (group && (i + 1) % group === 0 && i + 1 < n) s += ' '; }
    return '<span class="emo">' + s + '</span>';
  }
  const th = (n) => (n < 0 ? '−' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');  // 12,345
  const KIDS = [['נועה', 'f'], ['איתי', 'm'], ['מאיה', 'f'], ['יונתן', 'm'], ['תמר', 'f'], ['דניאל', 'm'], ['ליה', 'f'], ['עומר', 'm'], ['שירה', 'f'], ['אורי', 'm']];
  const gv = (g, m, f) => (g === 'f' ? f : m);
  const ok0 = (arr, ans) => arr.filter((x) => Number.isInteger(x) && x >= 0 && x !== ans);

  /* ---------- כיתה א' ---------- */
  function g1_count(R, d) {
    const [e, nm] = R.pick(EMO);
    if (d === 3 && R.chance(0.5)) {
      const n = R.int(1, 9), ans = 10 - n;
      return num(ans, {
        text: 'יש ' + M(N(n)) + ' ' + nm + '. כמה עוד צריך כדי שיהיו ' + M('10') + '?<br>' + emo(e, n, 5),
        wrong: ok0([ans + 1, ans - 1, n], ans),
        sol: ['סופרים מ-' + M(N(n)) + ' עד ' + M('10') + ': ' + M(range(n + 1, 10).join(', ')), 'ספרנו ' + M(N(ans)) + ' צעדים, לכן חסרים ' + M(N(ans)) + '.', 'בדיקה: ' + M(n + ' + ' + ans + ' = 10') + ' ✓'],
        chk: (v) => v[0] + n === 10
      });
    }
    const n = d === 1 ? R.int(1, 10) : d === 2 ? R.int(8, 20) : R.int(12, 30);
    const fives = range(1, Math.floor(n / 5)).map((k) => 5 * k);
    const sol = d === 1
      ? ['סופרים אחד-אחד: ' + M(range(1, n).join(', ')), 'יש ' + M(N(n)) + ' ' + nm + '.']
      : ['סופרים בקבוצות של 5: ' + M(fives.join(', ')) + (n % 5 ? ', ועוד ' + M(N(n % 5)) + ' ← ' + M(N(n)) : ''), 'יש ' + M(N(n)) + ' ' + nm + '.'];
    return num(n, { text: 'כמה ' + nm + ' יש?<br>' + emo(e, n, d === 1 ? 0 : 5), wrong: ok0([n + 1, n - 1, n + 2], n), sol, chk: (v) => v[0] === n });
  }

  function g1_add(R, d) {
    if (d === 1) {
      const [e, nm] = R.pick(EMO), a = R.int(1, 5), b = R.int(1, 5), s = a + b;
      return num(s, {
        text: 'כמה ' + nm + ' יש ביחד?<br>' + emo(e, a) + ' <b>+</b> ' + emo(e, b), math: M(a + ' + ' + b),
        wrong: ok0([s + 1, s - 1, s + 2], s),
        sol: ['סופרים את כולם ביחד: ' + M(range(1, s).join(', ')), M(a + ' + ' + b + ' = ' + s)],
        chk: (v) => v[0] === a + b
      });
    }
    let a, b;
    if (d === 2) { a = R.int(1, 9); b = R.int(1, 10 - a); } else { a = R.int(2, 15); b = R.int(Math.max(1, 11 - a), 20 - a); }
    const s = a + b, miss = R.chance(d === 2 ? 0.25 : 0.4);
    const sol = [];
    if (a < 10 && s > 10) sol.push('משלימים ל-' + M('10') + ': ' + M(a + ' + ' + (10 - a) + ' = 10') + ', ונשאר להוסיף עוד ' + M(N(b - (10 - a))), M('10 + ' + (b - (10 - a)) + ' = ' + s));
    else sol.push('מתחילים מ-' + M(N(a)) + ' וסופרים עוד ' + M(N(b)) + (b <= 6 ? ': ' + M(range(a + 1, s).join(', ')) : ''), M(a + ' + ' + b + ' = ' + s));
    if (miss) {
      sol.unshift('מה צריך להוסיף ל-' + M(N(a)) + ' כדי להגיע ל-' + M(N(s)) + '?  ' + M(s + ' − ' + a + ' = ' + b));
      return num(b, { text: 'איזה מספר חסר?', math: M(a + ' + ? = ' + s), wrong: ok0([b + 1, b - 1, s], b), sol, chk: (v) => a + v[0] === s });
    }
    return num(s, { text: 'חשבו:', math: M(a + ' + ' + b), wrong: ok0([s + 1, s - 1, s > 10 ? s - 10 : s + 10], s), sol, chk: (v) => v[0] === a + b });
  }

  const GONE = [['🎈', 'בלונים', 'עפו'], ['🍪', 'עוגיות', 'נאכלו'], ['🐟', 'דגים', 'שחו משם'], ['🍓', 'תותים', 'נאכלו'], ['🐥', 'אפרוחים', 'הלכו לישון'], ['🦋', 'פרפרים', 'עפו'], ['🚗', 'מכוניות', 'נסעו'], ['🌸', 'פרחים', 'נקטפו']];
  function g1_sub(R, d) {
    if (d === 1) {
      const [e, nm, verb] = R.pick(GONE), a = R.int(3, 10), b = R.int(1, a - 1), r = a - b;
      return num(r, {
        text: 'היו ' + M(N(a)) + ' ' + nm + '. ' + M(N(b)) + ' ' + verb + '. כמה נשארו?<br>' + emo(e, a), math: M(a + ' − ' + b),
        wrong: ok0([r + 1, r - 1, a + b], r),
        sol: ['מורידים ' + M(N(b)) + ' וסופרים כמה נשארו: ' + M(range(1, r).join(', ')), M(a + ' − ' + b + ' = ' + r)],
        chk: (v) => v[0] + b === a
      });
    }
    const a = d === 2 ? R.int(2, 10) : R.int(11, 20), b = R.int(1, d === 2 ? a : a - 1), r = a - b;
    const sol = [];
    if (a > 10 && r < 10) sol.push('יורדים קודם עד ' + M('10') + ': ' + M(a + ' − ' + (a - 10) + ' = 10'), 'ומורידים עוד ' + M(N(b - (a - 10))) + ': ' + M('10 − ' + (b - (a - 10)) + ' = ' + r));
    else sol.push('סופרים אחורה ' + M(N(b)) + ' צעדים מ-' + M(N(a)) + ':', M(a + ' − ' + b + ' = ' + r));
    if (R.chance(0.3)) {
      sol.unshift('כמה צריך להוריד מ-' + M(N(a)) + ' כדי להגיע ל-' + M(N(r)) + '?  ' + M(a + ' − ' + r + ' = ' + b));
      return num(b, { text: 'איזה מספר חסר?', math: M(a + ' − ? = ' + r), wrong: ok0([b + 1, b - 1, a + r], b), sol, chk: (v) => a - v[0] === r });
    }
    return num(r, { text: 'חשבו:', math: M(a + ' − ' + b), wrong: ok0([r + 1, r - 1, a + b], r), sol, chk: (v) => v[0] + b === a });
  }

  const REL = (x, y) => (x > y ? '>' : x < y ? '<' : '=');
  const RELH = { '>': '&gt;', '<': '&lt;', '=': '=' };
  function g1_compare(R, d) {
    if (d === 2 && R.chance(0.4)) {
      const vals = []; while (vals.length < 4) { const x = R.int(10, 99); if (!vals.includes(x)) vals.push(x); }
      const big = Math.max.apply(null, vals), others = vals.filter((x) => x !== big), list = [big].concat(others);
      return {
        text: 'איזה מספר הכי גדול?', ans: choice(M(N(big)), others.map((x) => M(N(x)))),
        sol: ['משווים קודם את העשרות. אם הן שוות — משווים את האחדות.', 'הכי גדול: ' + M(N(big))],
        chkChoice: (i) => list[i] === Math.max.apply(null, vals)
      };
    }
    let a, b, c = null;
    if (d === 1) { a = R.int(0, 10); b = R.chance(0.2) ? a : R.int(0, 10); }
    else if (d === 2) { a = R.int(10, 99); b = R.chance(0.15) ? a : R.chance(0.5) ? 10 * R.int(1, 9) + (a % 10) : R.int(10, 99); }
    else { a = R.int(1, 10); c = R.int(1, 10); b = R.chance(0.3) ? a + c : R.int(2, 20); }
    const left = c === null ? a : a + c, rel = REL(left, b);
    const order = [rel].concat(['>', '<', '='].filter((x) => x !== rel));
    const lhs = c === null ? N(a) : a + ' + ' + c;
    const sol = [];
    if (c !== null) sol.push('קודם מחשבים: ' + M(a + ' + ' + c + ' = ' + left));
    sol.push('הפה של התנין 🐊 תמיד פתוח לכיוון המספר הגדול יותר.');
    sol.push(rel === '=' ? 'המספרים שווים: ' + M(lhs + ' = ' + b) : M(lhs + ' ' + RELH[rel] + ' ' + b));
    return {
      text: 'איזה סימן מתאים במקום ה-◯?', math: M(lhs + ' ◯ ' + b),
      ans: choice(M(RELH[rel]), order.slice(1).map((x) => M(RELH[x]))), sol,
      chkChoice: (i) => order[i] === REL(c === null ? a : a + c, b)
    };
  }

  function g1_pattern(R, d) {
    const step = d === 1 ? R.pick([1, 1, 2]) : d === 2 ? R.pick([2, 5, 10, -1, -2]) : R.pick([2, 3, 4, 5, 10, -2, -5, -10]);
    const len = d === 1 ? 4 : 5;
    const start = step > 0 ? R.int(0, Math.min(d === 1 ? 15 : 60, 100 - step * (len - 1))) : R.int(-step * (len - 1), d === 2 ? 40 : 100);
    const idx = d === 1 ? (R.chance(0.7) ? len - 1 : R.int(1, len - 1)) : R.int(0, len - 1);
    const terms = range(0, len - 1).map((i) => start + i * step), ans = terms[idx];
    return num(ans, {
      text: 'איזה מספר חסר בסדרה?', math: M(terms.map((t, i) => (i === idx ? '?' : N(t))).join(', ')),
      wrong: ok0([ans + 1, ans - 1, ans + 2 * step], ans),
      sol: [(step > 0 ? 'בכל צעד מוסיפים ' + M(N(step)) : 'בכל צעד מורידים ' + M(N(-step))) + '.', M(terms.map((t, i) => (i === idx ? '<b>' + t + '</b>' : t)).join(', '))],
      chk: (v) => v[0] === start + idx * step
    });
  }

  /* ---------- כיתה ב' ---------- */
  function g2_addsub(R, d) {
    const plus = R.chance(0.5);
    let a = 40, b = 20, found = false;
    for (let t = 0; t < 300 && !found; t++) {
      if (d === 1) {
        if (R.chance(0.5)) { a = 10 * R.int(1, 9); b = 10 * R.int(1, plus ? 10 - a / 10 : a / 10); }
        else { a = R.int(11, 98); b = R.int(1, 9); }
      } else { a = R.int(11, 99); b = R.int(11, 98); }
      if (plus ? a + b > 100 : b > a) continue;
      const carry = plus ? (a % 10) + (b % 10) >= 10 : a % 10 < b % 10;
      if (d < 3 && carry) continue;
      if (d === 3 && !carry) continue;
      found = true;
    }
    if (!found) { a = 40; b = 20; }
    const ans = plus ? a + b : a - b;
    const at = a - (a % 10), au = a % 10, bt = b - (b % 10), bu = b % 10;
    const sol = plus
      ? ['מחברים עשרות לחוד ואחדות לחוד:', M(at + ' + ' + bt + ' = ' + (at + bt)) + ' ,  ' + M(au + ' + ' + bu + ' = ' + (au + bu)), M(at + bt + ' + ' + (au + bu) + ' = ' + ans)]
      : ['מחסרים בשלבים — קודם עשרות, אחר כך אחדות:'].concat(bt ? [M(a + ' − ' + bt + ' = ' + (a - bt))] : [], bu ? [M(a - bt + ' − ' + bu + ' = ' + ans)] : []);
    return num(ans, { text: 'חשבו:', math: M(a + (plus ? ' + ' : ' − ') + b), wrong: ok0([ans + 10, ans - 10, ans + 1], ans), sol, chk: (v) => (plus ? v[0] === a + b : v[0] + b === a) });
  }

  function g2_place(R, d) {
    const NZ = () => R.int(2, 9);
    if (d === 1) {
      const n = R.int(10, 99), tens = R.chance(0.5), t = Math.floor(n / 10), u = n % 10, ans = tens ? t : u;
      return num(ans, {
        text: 'כמה <b>' + (tens ? 'עשרות' : 'אחדות') + '</b> יש במספר ' + M(N(n)) + '?',
        wrong: ok0([tens ? u : t, ans + 1, n], ans),
        sol: [M(n + ' = ' + t * 10 + ' + ' + u), 'יש ' + M(N(t)) + ' עשרות ו-' + M(N(u)) + ' אחדות.'],
        chk: (v) => v[0] === (tens ? Math.floor(n / 10) : n % 10)
      });
    }
    if (d === 2) {
      const t = NZ(), u = R.int(0, 9), ans = 10 * t + u;
      if (R.chance(0.3)) return num(10 * t, { text: 'כמה אחדות יש ב-' + M(N(t)) + ' עשרות?', wrong: ok0([t, t + 10, 10 * t + 10], 10 * t), sol: ['כל עשרת = ' + M('10') + ' אחדות.', M(t + ' × 10 = ' + 10 * t)], chk: (v) => v[0] === t * 10 });
      return num(ans, {
        text: 'איזה מספר יש בו ' + M(N(t)) + ' עשרות ו-' + M(N(u)) + ' אחדות?',
        wrong: ok0([10 * u + t, t + u, ans + 10], ans),
        sol: [M(t + ' × 10 + ' + u + ' = ' + ans)], chk: (v) => v[0] === t * 10 + u
      });
    }
    if (R.chance(0.5)) {
      const h = NZ(), t = R.int(0, 9), u = R.int(0, 9), ans = 100 * h + 10 * t + u;
      return num(ans, {
        text: 'איזה מספר יש בו ' + M(N(h)) + ' מאות, ' + M(N(t)) + ' עשרות ו-' + M(N(u)) + ' אחדות?',
        wrong: ok0([100 * h + 10 * u + t, h + t + u, ans + 100], ans),
        sol: [M(h + ' × 100 + ' + t + ' × 10 + ' + u + ' = ' + ans)], chk: (v) => v[0] === h * 100 + t * 10 + u
      });
    }
    const t = R.int(2, 8), u = R.int(11, 19), ans = 10 * t + u;
    return num(ans, {
      text: 'איזה מספר יש בו ' + M(N(t)) + ' עשרות ו-' + M(N(u)) + ' אחדות? (זהירות!)',
      wrong: ok0([Number(String(t) + String(u)), 10 * t + u - 10, t + u], ans),
      sol: [M(u + ' = 10 + ' + (u - 10)) + ' — כלומר ' + M(N(u)) + ' אחדות הן עוד עשרת אחת ו-' + M(N(u - 10)) + ' אחדות.', M(t + ' × 10 + ' + u + ' = ' + 10 * t + ' + ' + u + ' = ' + ans)],
      chk: (v) => v[0] === t * 10 + u
    });
  }

  function g2_mult(R, d) {
    if (d === 1) {
      const [e, nm] = R.pick(EMO), g = R.int(2, 5), k = R.int(2, 5), ans = g * k;
      const groups = range(1, g).map(() => '<span class="emo-g">' + e.repeat(k) + '</span>').join(' ');
      return num(ans, {
        text: 'יש ' + M(N(g)) + ' קבוצות, ובכל קבוצה ' + M(N(k)) + ' ' + nm + '. כמה ' + nm + ' יש בסך הכול?<br>' + groups, math: M(g + ' × ' + k),
        wrong: ok0([ans + k, ans - k, g + k], ans),
        sol: ['כפל הוא חיבור חוזר — מחברים ' + M(N(k)) + ' בדיוק ' + M(N(g)) + ' פעמים:', M(range(1, g).map(() => k).join(' + ') + ' = ' + ans)],
        chk: (v) => v[0] === g * k
      });
    }
    const a = d === 2 ? R.pick([2, 5, 10]) : R.pick([3, 4, 2, 5, 10]), b = R.int(1, 10), p = a * b;
    const sol = [b <= 6 ? M(range(1, b).map(() => a).join(' + ') + ' = ' + p) : M(a + ' × ' + b + ' = ' + p)];
    if (a === 10) sol.unshift('כפול 10 — מוסיפים אפס בסוף.');
    if (a === 5) sol.unshift('כפול 5 — זה חצי מכפול 10: ' + M(b + ' × 10 = ' + b * 10) + ', והחצי: ' + M(N(p)));
    if (R.chance(d === 2 ? 0.25 : 0.5)) {
      sol.unshift('איזה מספר כפול ' + M(N(a)) + ' נותן ' + M(N(p)) + '?');
      return num(b, { text: 'איזה מספר חסר?', math: M('? × ' + a + ' = ' + p), wrong: ok0([b + 1, b - 1, p - a], b), sol, chk: (v) => v[0] * a === p });
    }
    return num(p, { text: 'חשבו:', math: M(a + ' × ' + b), wrong: ok0([p + a, p - a, a + b], p), sol, chk: (v) => v[0] === a * b });
  }

  const coinsHtml = (list) => '<span class="coins">' + list.map((v) => (v >= 20 ? '<span class="bill">' + v + ' ₪</span>' : '<span class="coin">' + v + '</span>')).join('') + '</span>';
  const SHOPPING = [['מחברת', 'מחברות'], ['עיפרון', 'עפרונות'], ['כדור', 'כדורים'], ['ארטיק', 'ארטיקים'], ['בלון', 'בלונים'], ['ספר', 'ספרים']];
  function g2_money(R, d) {
    if (d === 1) {
      const c = R.pick([1, 2, 5, 10]), n = R.int(2, 5), ans = n * c;
      return num(ans, { text: 'כמה כסף יש כאן (ב-₪)?<br>' + coinsHtml(range(1, n).map(() => c)), wrong: ok0([n, c, ans + c], ans), sol: ['יש ' + M(N(n)) + ' מטבעות של ' + M(c + ' ₪') + ':', M(n + ' × ' + c + ' = ' + ans + ' ₪')], chk: (v) => v[0] === n * c });
    }
    if (d === 2) {
      const pair = R.pick([[10, 5], [10, 2], [5, 2], [5, 1], [10, 1], [2, 1]]), n1 = R.int(1, 4), n2 = R.int(1, 5), ans = n1 * pair[0] + n2 * pair[1];
      return num(ans, {
        text: 'כמה כסף יש כאן (ב-₪)?<br>' + coinsHtml(range(1, n1).map(() => pair[0]).concat(range(1, n2).map(() => pair[1]))),
        wrong: ok0([n1 + n2, ans + pair[1], ans - pair[1]], ans),
        sol: [M(n1 + ' × ' + pair[0] + ' = ' + n1 * pair[0]) + ' ,  ' + M(n2 + ' × ' + pair[1] + ' = ' + n2 * pair[1]), 'ביחד: ' + M(n1 * pair[0] + ' + ' + n2 * pair[1] + ' = ' + ans + ' ₪')],
        chk: (v) => v[0] === n1 * pair[0] + n2 * pair[1]
      });
    }
    if (R.chance(0.5)) {
      const bill = R.pick([20, 50, 100]), price = R.int(Math.max(3, bill - 45), bill - 1), ch = bill - price;
      return num(ch, { text: 'קניתי משהו שעולה ' + M(price + ' ₪') + ' ושילמתי בשטר של ' + M(bill + ' ₪') + '. כמה עודף אקבל (ב-₪)?', wrong: ok0([ch + 10, ch - 1, ch + 1], ch), sol: ['עודף = כמה ששילמתי פחות המחיר:', M(bill + ' − ' + price + ' = ' + ch + ' ₪')], chk: (v) => v[0] + price === bill });
    }
    const [one, many] = R.pick(SHOPPING), p = R.int(2, 15), n = R.int(2, 6), ans = n * p;
    return num(ans, { text: one + ' עולה ' + M(p + ' ₪') + '. כמה עולים ' + M(N(n)) + ' ' + many + ' (ב-₪)?', wrong: ok0([ans + p, ans - p, n + p], ans), sol: [M(n + ' × ' + p + ' = ' + ans + ' ₪')], chk: (v) => v[0] === n * p });
  }

  const PART_NAME = { '1/2': 'חצי', '1/3': 'שליש', '2/3': 'שני שלישים', '1/4': 'רבע', '3/4': 'שלושה רבעים', '1/5': 'חמישית' };
  function g2_half(R, d) {
    let part = 1, den = 2, n;
    if (d === 1) n = 2 * R.int(1, 10);
    else if (d === 2) { if (R.chance(0.5)) n = 2 * R.int(11, 50); else { den = 4; n = 4 * R.int(1, 10); } }
    else { [part, den] = R.pick([[1, 3], [2, 3], [3, 4], [1, 4], [1, 5]]); n = den * R.int(2, 10); }
    const ans = (n / den) * part, name = PART_NAME[part + '/' + den];
    const pic = d === 1 && n <= 12 ? '<br>' + emo(R.pick(EMO)[0], n, n / 2) : '';
    return num(ans, {
      text: 'כמה זה <b>' + name + '</b> מ-' + M(N(n)) + '?' + pic,
      wrong: ok0([n / den, n * part, ans + 1, n - ans], ans),
      sol: [name + ' — מחלקים ל-' + M(N(den)) + ' חלקים שווים' + (part > 1 ? ' ולוקחים ' + M(N(part)) + ' מהם' : '') + ':', M(n + ' ÷ ' + den + ' = ' + n / den) + (part > 1 ? ' ,  ' + M(n / den + ' × ' + part + ' = ' + ans) : '')],
      chk: (v) => v[0] * den === n * part
    });
  }

  /* ---------- כיתה ג' ---------- */
  function g3_table(R, d) {
    if (d === 3) {
      const a = R.int(2, 10), b = R.int(2, 10), p = a * b, T = R.pick(['miss', 'div']);
      const sol = ['חילוק הוא ההפך של כפל: ' + M(a + ' × ' + b + ' = ' + p)];
      if (T === 'miss') return num(b, { text: 'איזה מספר חסר?', math: M(a + ' × ? = ' + p), wrong: ok0([b + 1, b - 1, p - a], b), sol, chk: (v) => a * v[0] === p });
      return num(b, { text: 'חשבו:', math: M(p + ' ÷ ' + a), wrong: ok0([b + 1, b - 1, a], b), sol, chk: (v) => v[0] * a === p });
    }
    let a = d === 1 ? R.int(1, 5) : R.int(6, 10), b = R.int(2, 10);
    if (R.chance(0.5)) { const t = a; a = b; b = t; }
    const p = a * b, big = Math.max(a, b), small = Math.min(a, b);
    let sol;
    if (small === 1) sol = ['כל מספר כפול ' + M('1') + ' שווה לעצמו: ' + M(a + ' × ' + b + ' = ' + p)];
    else if (big > 5) sol = ['מפרקים: ' + M(small + ' × ' + big + ' = ' + small + ' × 5 + ' + small + ' × ' + (big - 5)), M(small * 5 + ' + ' + small * (big - 5) + ' = ' + p)];
    else sol = [M(range(1, small).map(() => big).join(' + ') + ' = ' + p)];
    return num(p, { text: 'חשבו:', math: M(a + ' × ' + b), wrong: ok0([p + a, p - b, a + b, p + 1], p), sol, chk: (v) => v[0] === a * b });
  }

  function g3_add(R, d) {
    const plus = R.chance(0.5);
    let a = 456, b = 123, found = false;
    for (let t = 0; t < 400 && !found; t++) {
      if (d === 1) { if (R.chance(0.6)) { a = 100 * R.int(1, 9); b = 100 * R.int(1, 9); } else { a = 10 * R.int(10, 99); b = 10 * R.int(1, 9); } }
      else { a = R.int(101, 999); b = R.int(d === 2 ? 11 : 101, 899); }
      if (plus ? a + b > 1000 : b > a) continue;
      const u1 = a % 10, u2 = b % 10, t1 = Math.floor(a / 10) % 10, t2 = Math.floor(b / 10) % 10;
      const carry = plus ? u1 + u2 >= 10 || t1 + t2 >= 10 : u1 < u2 || t1 < t2;
      if (d === 2 && carry) continue;
      if (d === 3 && !carry) continue;
      found = true;
    }
    if (!found) { a = 456; b = 123; }
    const ans = plus ? a + b : a - b;
    const H = (x) => x - (x % 100), T = (x) => (x % 100) - (x % 10), U = (x) => x % 10;
    let sol;
    if (plus) {
      const parts = [[H(a), H(b)], [T(a), T(b)], [U(a), U(b)]].filter(([x, y]) => x || y);
      sol = ['מחברים לפי מקומות — מאות, עשרות ואחדות:'].concat(parts.map(([x, y]) => M(x + ' + ' + y + ' = ' + (x + y))), [M(parts.map(([x, y]) => x + y).join(' + ') + ' = ' + ans)]);
    } else {
      sol = ['מחסרים בשלבים:']; let cur = a;
      [H(b), T(b), U(b)].forEach((x) => { if (x) { sol.push(M(cur + ' − ' + x + ' = ' + (cur - x))); cur -= x; } });
    }
    return num(ans, { text: 'חשבו:', math: M(a + (plus ? ' + ' : ' − ') + b), wrong: ok0([ans + 10, ans - 10, ans + 100, ans - 1], ans), sol, chk: (v) => (plus ? v[0] === a + b : v[0] + b === a) });
  }

  const SHARE = [['סוכריות', 'f'], ['מדבקות', 'f'], ['גולות', 'f'], ['קלפים', 'm'], ['עפרונות', 'm'], ['בלונים', 'm']];
  function g3_div(R, d) {
    if (d === 1) {
      const b = R.int(2, 10), qq = R.int(2, 10), a = b * qq;
      return num(qq, {
        text: 'חשבו:', math: M(a + ' ÷ ' + b), wrong: ok0([qq + 1, qq - 1, a - b], qq),
        sol: ['חילוק הוא ההפך של כפל: איזה מספר כפול ' + M(N(b)) + ' שווה ' + M(N(a)) + '?', M(b + ' × ' + qq + ' = ' + a) + ' ← ' + M(a + ' ÷ ' + b + ' = ' + qq)],
        chk: (v) => v[0] * b === a
      });
    }
    const b = d === 2 ? R.int(2, 6) : R.int(3, 9), qq = d === 2 ? R.int(2, 9) : R.int(6, 15), r = R.int(1, b - 1), a = b * qq + r;
    const [it, g] = R.pick(SHARE);
    return {
      text: 'יש ' + M(N(a)) + ' ' + it + '. מחלקים ' + gv(g, 'אותם', 'אותן') + ' שווה בשווה ל-' + M(N(b)) + ' ילדים. כמה מקבל כל ילד (תיבה ראשונה), וכמה ' + gv(g, 'נשארים', 'נשארות') + ' (תיבה שנייה)?',
      math: M(a + ' ÷ ' + b), ans: fields(a + ' = ' + b + ' × [0] + [1]', [qq, r]),
      sol: ['מחפשים את המספר הכי גדול שכפול ' + M(N(b)) + ' לא עובר את ' + M(N(a)) + ':', M(b + ' × ' + qq + ' = ' + b * qq) + ' ✓ ,  ' + M(b + ' × ' + (qq + 1) + ' = ' + b * (qq + 1)) + ' — כבר יותר מדי', 'כל ילד מקבל ' + M(N(qq)) + ', ו' + gv(g, 'נשארים', 'נשארות') + ' ' + M(a + ' − ' + b * qq + ' = ' + r)],
      chk: (v) => v[1] >= 0 && v[1] < b && b * v[0] + v[1] === a
    };
  }

  const STUFF = ['מדבקות', 'גולות', 'קלפים', 'בולים', 'סוכריות'];
  function g3_word(R, d) {
    const [nm, g] = R.pick(KIDS), it = R.pick(STUFF);
    const T = d === 1 ? R.pick(['add', 'sub']) : d === 2 ? R.pick(['mul', 'div', 'add', 'sub']) : R.pick(['two', 'mul2', 'div']);
    const big = d > 1;
    if (T === 'add') {
      const a = R.int(big ? 20 : 5, big ? 300 : 50), b = R.int(big ? 15 : 3, big ? 200 : 40), ans = a + b;
      return num(ans, { text: 'ל' + nm + ' יש ' + M(N(a)) + ' ' + it + '. ' + gv(g, 'הוא קיבל', 'היא קיבלה') + ' עוד ' + M(N(b)) + '. כמה ' + it + ' יש ל' + nm + ' עכשיו?', wrong: ok0([Math.abs(a - b), ans + 10, ans - 1], ans), sol: [gv(g, 'קיבל', 'קיבלה') + ' עוד ← מחברים:', M(a + ' + ' + b + ' = ' + ans)], chk: (v) => v[0] === a + b });
    }
    if (T === 'sub') {
      const a = R.int(big ? 50 : 10, big ? 500 : 90), b = R.int(2, a - 1), ans = a - b;
      return num(ans, { text: 'ל' + nm + ' היו ' + M(N(a)) + ' ' + it + '. ' + gv(g, 'הוא נתן', 'היא נתנה') + ' לחברים ' + M(N(b)) + '. כמה ' + it + ' נשארו ל' + nm + '?', wrong: ok0([a + b, ans + 10, ans - 1], ans), sol: [gv(g, 'נתן', 'נתנה') + ' ← מחסרים:', M(a + ' − ' + b + ' = ' + ans)], chk: (v) => v[0] + b === a });
    }
    if (T === 'mul' || T === 'mul2') {
      const p = T === 'mul' ? R.int(2, 10) : R.int(11, 25), k = R.int(3, 9), ans = p * k;
      return num(ans, { text: nm + ' ' + gv(g, 'קנה', 'קנתה') + ' ' + M(N(p)) + ' חבילות של ' + it + '. בכל חבילה יש ' + M(N(k)) + '. כמה ' + it + ' יש בכל החבילות ביחד?', wrong: ok0([p + k, ans + k, ans - p], ans), sol: ['חבילות שוות ← כופלים:', M(p + ' × ' + k + ' = ' + ans)], chk: (v) => v[0] === p * k });
    }
    if (T === 'div') {
      const k = R.int(2, 9), each = R.int(2, d === 3 ? 25 : 10), p = k * each;
      return num(each, { text: nm + ' ' + gv(g, 'חילק', 'חילקה') + ' ' + M(N(p)) + ' ' + it + ' שווה בשווה בין ' + M(N(k)) + ' חברים. כמה קיבל כל חבר?', wrong: ok0([each + 1, p - k, each * 2], each), sol: ['מחלקים שווה בשווה ← חילוק:', M(p + ' ÷ ' + k + ' = ' + each)], chk: (v) => v[0] * k === p });
    }
    const a = R.int(10, 60), p = R.int(2, 6), k = R.int(3, 10), c = R.int(5, a + p * k - 1), ans = a + p * k - c;
    return num(ans, {
      text: 'ל' + nm + ' היו ' + M(N(a)) + ' ' + it + '. ' + gv(g, 'הוא קנה', 'היא קנתה') + ' עוד ' + M(N(p)) + ' חבילות, ובכל חבילה ' + M(N(k)) + '. אחר כך ' + gv(g, 'נתן לאחותו', 'נתנה לאחותה') + ' ' + M(N(c)) + '. כמה ' + it + ' יש ל' + nm + ' עכשיו?',
      wrong: ok0([a + p * k + c, a + p + k - c, ans + 10], ans),
      sol: ['קנה/קנתה: ' + M(p + ' × ' + k + ' = ' + p * k), 'ביחד: ' + M(a + ' + ' + p * k + ' = ' + (a + p * k)), 'נתן/נתנה: ' + M(a + p * k + ' − ' + c + ' = ' + ans)],
      chk: (v) => v[0] === a + p * k - c
    });
  }

  function fbar(n, k) { let s = '<span class="fbar">'; for (let i = 0; i < n; i++) s += '<i' + (i < k ? ' class="on"' : '') + '></i>'; return s + '</span>'; }
  function g3_frac(R, d) {
    if (d === 1) {
      let n, k; do { n = R.int(3, 10); k = R.int(1, n - 1); } while (gcd(n, k) !== 1);
      const pizza = R.chance(0.4);
      return num(q(k, n), {
        text: pizza ? 'פיצה חולקה ל-' + M(N(n)) + ' משולשים שווים 🍕, ואכלו ' + M(N(k)) + ' מהם. איזה חלק מהפיצה אכלו?' : 'איזה חלק מהפס צבוע?<br>' + fbar(n, k),
        wrong: [q(n - k, n), q(k, n - k), q(1, n), q(k + 1 < n ? k + 1 : k - 1 || 1, n)],
        sol: ['השלם חולק ל-' + M(N(n)) + ' חלקים שווים — זה המכנה (המספר למטה).', (pizza ? 'אכלו' : 'צבועים') + ' ' + M(N(k)) + ' חלקים — זה המונה (המספר למעלה).', 'לכן: ' + M(F(k, n))],
        chk: (v) => near(v[0], k / n)
      });
    }
    const k = R.int(2, 10), m = R.int(2, 10), n = k * m;
    const p = d === 2 ? 1 : R.int(2, k - 1 || 1) || 1, ans = m * p;
    return num(ans, {
      text: 'כמה זה ' + M(F(p, k)) + ' מ-' + M(N(n)) + '?',
      wrong: ok0([m, ans + 1, n - ans, n * p], ans),
      sol: ['מחלקים ל-' + M(N(k)) + ' חלקים שווים: ' + M(n + ' ÷ ' + k + ' = ' + m)].concat(p > 1 ? ['ולוקחים ' + M(N(p)) + ' חלקים: ' + M(m + ' × ' + p + ' = ' + ans)] : []),
      chk: (v) => v[0] * k === n * p
    });
  }

  function g3_perim(R, d) {
    const u = 'ס״מ';
    if (d === 1) {
      if (R.chance(0.5)) { const s = R.int(2, 15); return num(4 * s, { text: 'לריבוע יש צלע של ' + M(s + ' ' + u) + '. מה ההיקף שלו (ב' + u + ')?', wrong: ok0([2 * s, s * s, 4 * s + 4], 4 * s), sol: ['היקף = סכום כל הצלעות. לריבוע יש 4 צלעות שוות:', M(s + ' + ' + s + ' + ' + s + ' + ' + s + ' = ' + 4 * s)], chk: (v) => v[0] === 4 * s }); }
      const a = R.int(3, 15), b = R.int(2, a - 1), P2 = 2 * (a + b);
      return num(P2, { text: 'למלבן יש צלעות של ' + M(a + ' ' + u) + ' ו-' + M(b + ' ' + u) + '. מה ההיקף שלו (ב' + u + ')?', wrong: ok0([a + b, a * b, P2 + 2], P2), sol: ['במלבן יש 2 צלעות ארוכות ו-2 קצרות:', M(a + ' + ' + b + ' + ' + a + ' + ' + b + ' = ' + P2)], chk: (v) => v[0] === 2 * (a + b) });
    }
    if (d === 2) {
      if (R.chance(0.5)) {
        const a = R.int(3, 20), b = R.int(3, 20), c = R.int(Math.abs(a - b) + 1, a + b - 1), P3 = a + b + c;
        return num(P3, { text: 'למשולש יש צלעות של ' + M(a + ', ' + b + ', ' + c + ' ' + u) + '. מה ההיקף שלו?', wrong: ok0([P3 + 1, a * b, P3 - c], P3), sol: ['מחברים את שלוש הצלעות:', M(a + ' + ' + b + ' + ' + c + ' = ' + P3)], chk: (v) => v[0] === a + b + c });
      }
      const a = R.int(10, 50), b = R.int(5, a - 1), P2 = 2 * (a + b);
      return num(P2, { text: 'מגרש בצורת מלבן, באורך ' + M(a + ' מטר') + ' וברוחב ' + M(b + ' מטר') + '. כמה מטר גדר צריך מסביב?', wrong: ok0([a + b, P2 + 10, a * 2 + b], P2), sol: ['גדר מסביב = היקף:', M('2 × (' + a + ' + ' + b + ') = ' + P2)], chk: (v) => v[0] === 2 * (a + b) });
    }
    if (R.chance(0.4)) { const s = R.int(3, 25); return num(s, { text: 'ההיקף של ריבוע הוא ' + M(4 * s + ' ' + u) + '. מה אורך הצלע שלו?', wrong: ok0([2 * s, s + 1, 4 * s - 4], s), sol: ['לריבוע 4 צלעות שוות:', M(4 * s + ' ÷ 4 = ' + s)], chk: (v) => v[0] * 4 === 4 * s }); }
    const a = R.int(4, 30), b = R.int(2, 30), P2 = 2 * (a + b);
    return num(b, { text: 'ההיקף של מלבן הוא ' + M(P2 + ' ' + u) + ', ואחת הצלעות היא ' + M(a + ' ' + u) + '. מה אורך הצלע השנייה?', wrong: ok0([P2 - a, P2 / 2, P2 - 2 * a], b), sol: ['חצי היקף = צלע אחת + צלע שנייה: ' + M(P2 + ' ÷ 2 = ' + (a + b)), M(a + b + ' − ' + a + ' = ' + b)], chk: (v) => 2 * (a + v[0]) === P2 });
  }

  /* ---------- כיתה ד' ---------- */
  const PLACE = ['האחדות', 'העשרות', 'המאות', 'האלפים', 'עשרות האלפים', 'מאות האלפים'];
  function g4_big(R, d) {
    if (d === 1) {
      const pk = () => R.pick([0, 2, 3, 4, 5, 6, 7, 8, 9]);
      const a = R.int(2, 9), b = pk(), c = pk(), e = R.int(2, 9), n = 1000 * a + 100 * b + 10 * c + e;
      const parts = [M(N(a)) + ' אלפים'].concat(b ? [M(N(b)) + ' מאות'] : [], c ? [M(N(c)) + ' עשרות'] : [], [M(N(e)) + ' אחדות']);
      return num(n, {
        text: 'איזה מספר יש בו ' + parts.slice(0, -1).join(', ') + ' ו-' + parts[parts.length - 1] + '?',
        wrong: ok0([Number('' + a + (b || '') + (c || '') + e), n + 1000, n + 90], n),
        sol: [M(a + ' × 1000 + ' + b + ' × 100 + ' + c + ' × 10 + ' + e + ' = ' + th(n)), 'במקום שאין בו כלום כותבים ' + M('0') + '.'],
        chk: (v) => v[0] === a * 1000 + b * 100 + c * 10 + e
      });
    }
    if (d === 2) {
      let n, s, pos, dig;
      do { n = R.int(10000, 999999); s = String(n); pos = R.int(0, s.length - 1); dig = +s[s.length - 1 - pos]; } while (dig === 0 || s.split('').filter((ch) => +ch === dig).length !== 1);
      const ans = dig * Math.pow(10, pos);
      return num(ans, {
        text: 'מה <b>הערך</b> של הספרה ' + M(N(dig)) + ' במספר ' + M(th(n)) + '?',
        wrong: ok0([dig, dig * Math.pow(10, pos + 1), pos ? dig * Math.pow(10, pos - 1) : dig + 10], ans),
        sol: ['הספרה ' + M(N(dig)) + ' נמצאת במקום של ' + PLACE[pos] + '.', 'לכן הערך שלה: ' + M(dig + ' × ' + th(Math.pow(10, pos)) + ' = ' + th(ans))],
        chk: (v) => v[0] === +String(n)[String(n).length - 1 - pos] * Math.pow(10, pos)
      });
    }
    const k = R.pick([1, 2, 3]), unit = Math.pow(10, k);
    let n; do { n = R.int(1000, 99999); } while (Math.floor(n / (unit / 10)) % 10 === 5 || n % unit === 0);
    const ans = Math.round(n / unit) * unit, look = Math.floor(n / (unit / 10)) % 10;
    return num(ans, {
      text: 'עגלו את ' + M(th(n)) + ' ' + ['', 'לעשרת הקרובה', 'למאה הקרובה', 'לאלף הקרוב'][k] + '.',
      wrong: ok0([ans + unit, ans - unit, n - (n % unit) === ans ? ans + unit : n - (n % unit)], ans),
      sol: ['מסתכלים על הספרה שאחרי מקום העיגול: ' + M(N(look)) + '.', look >= 5 ? '5 ומעלה ← מעגלים למעלה.' : 'פחות מ-5 ← מעגלים למטה.', M(th(n) + ' ≈ ' + th(ans))],
      chk: (v) => v[0] % unit === 0 && Math.abs(v[0] - n) < unit / 2
    });
  }

  function g4_mult(R, d) {
    let a, b;
    if (d === 1) { if (R.chance(0.5)) { a = R.int(2, 99); b = R.pick([10, 100, 1000]); } else { a = 10 * R.int(2, 9); b = R.int(2, 9); } }
    else if (d === 2) { a = R.int(12, 99); b = R.int(3, 9); }
    else if (R.chance(0.5)) { a = R.int(102, 999); b = R.int(3, 9); }
    else { a = R.int(12, 49); b = R.int(11, 29); }
    const ans = a * b;
    let sol;
    if (b === 10 || b === 100 || b === 1000) sol = ['כפול ' + M(th(b)) + ' — מוסיפים ' + M(N(String(b).length - 1)) + ' אפסים בסוף:', M(a + ' × ' + th(b) + ' = ' + th(ans))];
    else if (b >= 10) { const bt = b - (b % 10), bu = b % 10; sol = ['מפרקים את ' + M(N(b)) + ': ' + M(a + ' × ' + b + ' = ' + a + ' × ' + bt + (bu ? ' + ' + a + ' × ' + bu : '')), M(a * bt + (bu ? ' + ' + a * bu : '') + ' = ' + th(ans))]; }
    else if (a % 10 === 0 && a < 100) sol = ['קודם ' + M(a / 10 + ' × ' + b + ' = ' + (a / 10) * b) + ', ואז מוסיפים אפס:', M(a + ' × ' + b + ' = ' + ans)];
    else {
      const parts = String(a).split('').map((ch, i, arr) => +ch * Math.pow(10, arr.length - 1 - i)).filter((x) => x > 0);
      sol = ['מפרקים לפי מקומות: ' + M(a + ' × ' + b + ' = ' + parts.map((p) => p + ' × ' + b).join(' + ')), M(parts.map((p) => p * b).join(' + ') + ' = ' + th(ans))];
    }
    return num(ans, { text: 'חשבו:', math: M(a + ' × ' + b), wrong: ok0([ans + a, ans - b, ans + 10, ans + 100], ans), sol, chk: (v) => v[0] === a * b });
  }

  function g4_div(R, d) {
    const b = d === 3 ? R.int(3, 9) : R.int(2, 9);
    const qq = d === 1 ? R.int(2, 9) * R.pick([10, 100]) : d === 2 ? R.int(11, 99) : R.int(101, 999), a = b * qq;
    const places = String(qq).split('').map((ch, i, arr) => +ch * Math.pow(10, arr.length - 1 - i)).filter((x) => x > 0);
    const sol = places.length > 1
      ? ['מפרקים את ' + M(th(a)) + ' לחלקים שקל לחלק ב-' + M(N(b)) + ': ' + M(places.map((p) => b * p).join(' + '))].concat(places.map((p) => M(b * p + ' ÷ ' + b + ' = ' + p)), ['מחברים: ' + M(places.join(' + ') + ' = ' + qq)])
      : ['חושבים: ' + M(b + ' × ' + qq + ' = ' + a) + ', לכן ' + M(a + ' ÷ ' + b + ' = ' + qq)];
    return num(qq, { text: 'חשבו:', math: M(a + ' ÷ ' + b), wrong: ok0([qq + 1, qq - 1, qq * 10, qq + 10], qq), sol, chk: (v) => v[0] * b === a });
  }

  function g4_frac(R, d) {
    const T = d === 1 ? R.pick(['eq', 'cmpD']) : d === 2 ? R.pick(['eq', 'mix', 'whole', 'cmpN']) : R.pick(['add', 'sub', 'mix', 'cmpN']);
    if (T === 'eq') {
      let a, b; do { b = R.int(2, 9); a = R.int(1, b - 1); } while (gcd(a, b) !== 1);
      const k = R.int(2, d === 1 ? 5 : 9), top = R.chance(0.5), ans = top ? a * k : b * k;
      return num(ans, {
        text: 'השלימו את המספר החסר כדי שהשברים יהיו שווים:', math: M(F(a, b) + ' = ' + (top ? F('?', b * k) : F(a * k, '?'))),
        wrong: ok0([ans + 1, top ? a + k : b + k, top ? b * k : a * k], ans),
        sol: ['כדי לקבל שבר שווה, כופלים את המונה ואת המכנה באותו מספר.', (top ? 'המכנה ' + M(N(b)) + ' הפך ל-' + M(N(b * k)) : 'המונה ' + M(N(a)) + ' הפך ל-' + M(N(a * k))) + ' — כפול ' + M(N(k)) + '.', M(F(a, b) + ' = ' + F(a * k, b * k))],
        chk: (v) => (top ? v[0] * b === a * b * k : v[0] * a === a * b * k)
      });
    }
    if (T === 'mix') {
      const w = R.int(1, 5); let a, b; do { b = R.int(2, 9); a = R.int(1, b - 1); } while (gcd(a, b) !== 1);
      const ans = w * b + a;
      return num(ans, { text: 'הפכו את המספר המעורב לשבר. מה המונה?', math: M(mixed(w, a, b) + ' = ' + F('?', b)), wrong: ok0([w + a, w * a + b, ans + b], ans), sol: ['כל שלם = ' + M(F(b, b)) + ', לכן ' + M(N(w)) + ' שלמים = ' + M(F(w * b, b)), M(F(w * b, b) + ' + ' + F(a, b) + ' = ' + F(ans, b))], chk: (v) => v[0] === w * b + a });
    }
    if (T === 'whole') {
      let b, p; do { b = R.int(2, 9); p = R.int(b + 1, 9 * b); } while (p % b === 0);
      const w = Math.floor(p / b);
      return num(w, { text: 'כמה <b>שלמים</b> יש בשבר ' + M(F(p, b)) + '?', wrong: ok0([w + 1, p % b, w - 1], w), sol: ['בכל שלם יש ' + M(N(b)) + ' חלקים. כמה פעמים ' + M(N(b)) + ' נכנס ב-' + M(N(p)) + '?', M(p + ' = ' + b + ' × ' + w + ' + ' + (p % b)) + ' ← ' + M(F(p, b) + ' = ' + mixed(w, p % b, b))], chk: (v) => v[0] === Math.floor(p / b) });
    }
    if (T === 'add' || T === 'sub') {
      const n = R.int(5, 12); let a = R.int(1, n - 2), b = R.int(1, n - 1 - a);
      if (T === 'sub' && a < b) { const t = a; a = b; b = t; }
      if (T === 'sub' && a === b) a++;
      const ans = T === 'add' ? q(a + b, n) : q(a - b, n);
      return num(ans, { text: 'חשבו:', math: M(F(a, n) + (T === 'add' ? ' + ' : ' − ') + F(b, n)), wrong: [T === 'add' ? q(a + b, 2 * n) : q(a - b, 1), ans.add(q(1, n)), q(a * b, n)], sol: ['כשהמכנים שווים — ' + (T === 'add' ? 'מחברים' : 'מחסרים') + ' רק את המונים, והמכנה נשאר:', M(F(a, n) + (T === 'add' ? ' + ' : ' − ') + F(b, n) + ' = ' + F(T === 'add' ? a + b : a - b, n))], chk: (v) => near(v[0], T === 'add' ? (a + b) / n : (a - b) / n) });
    }
    // which fraction is the biggest?
    const sameDen = T === 'cmpD', list = [];
    if (sameDen) { const n = R.int(5, 12); while (list.length < 4) { const a = R.int(1, n - 1); if (!list.some((x) => x[0] === a)) list.push([a, n]); } }
    else { const a = R.int(1, 4); while (list.length < 4) { const n = R.int(a + 1, 12); if (!list.some((x) => x[1] === n)) list.push([a, n]); } }
    const val = (x) => x[0] / x[1];
    list.sort((x, y) => val(y) - val(x));
    return {
      text: 'איזה שבר הכי גדול?', ans: choice(M(F(list[0][0], list[0][1])), list.slice(1).map((x) => M(F(x[0], x[1])))),
      sol: [sameDen ? 'המכנים שווים ← השבר עם המונה הגדול יותר הוא הגדול.' : 'המונים שווים ← השבר עם המכנה הקטן יותר הוא הגדול (החלקים שלו גדולים יותר).', 'הכי גדול: ' + M(F(list[0][0], list[0][1]))],
      chkChoice: (i) => list.every((x) => val(list[i]) >= val(x))
    };
  }

  function g4_area(R, d) {
    const u = 'סמ״ר';
    if (d === 1) {
      if (R.chance(0.4)) { const s = R.int(2, 12); return num(s * s, { text: 'לריבוע יש צלע של ' + M(s + ' ס״מ') + '. מה השטח שלו (ב' + u + ')?', wrong: ok0([4 * s, 2 * s, s * s + s], s * s), sol: ['שטח ריבוע = צלע × צלע:', M(s + ' × ' + s + ' = ' + s * s)], chk: (v) => v[0] === s * s }); }
      const a = R.int(3, 12), b = R.int(2, 9);
      return num(a * b, { text: 'למלבן יש צלעות של ' + M(a + ' ס״מ') + ' ו-' + M(b + ' ס״מ') + '. מה השטח שלו (ב' + u + ')?', wrong: ok0([2 * (a + b), a + b, a * b + a], a * b), sol: ['שטח מלבן = אורך × רוחב:', M(a + ' × ' + b + ' = ' + a * b)], chk: (v) => v[0] === a * b });
    }
    if (d === 2) {
      if (R.chance(0.35)) { const s = R.int(3, 12); return num(s, { text: 'השטח של ריבוע הוא ' + M(s * s + ' ' + u) + '. מה אורך הצלע שלו (בס״מ)?', wrong: ok0([s * s / 2, s + 1, 4 * s], s), sol: ['איזה מספר כפול עצמו נותן ' + M(N(s * s)) + '?', M(s + ' × ' + s + ' = ' + s * s)], chk: (v) => v[0] * v[0] === s * s && v[0] > 0 }); }
      const a = R.int(3, 15), b = R.int(2, 12);
      return num(b, { text: 'השטח של מלבן הוא ' + M(a * b + ' ' + u) + ', והאורך שלו ' + M(a + ' ס״מ') + '. מה הרוחב שלו (בס״מ)?', wrong: ok0([a * b - a, b + 1, a], b), sol: ['אורך × רוחב = שטח, לכן רוחב = שטח ÷ אורך:', M(a * b + ' ÷ ' + a + ' = ' + b)], chk: (v) => v[0] * a === a * b });
    }
    if (R.chance(0.5)) {
      const W = R.int(6, 15), H = R.int(5, 12), c = R.int(1, W - 2), e = R.int(1, H - 2), ans = W * H - c * e;
      return num(ans, { text: 'ממלבן בגודל ' + M(W + ' × ' + H + ' ס״מ') + ' גזרו פינה מלבנית בגודל ' + M(c + ' × ' + e + ' ס״מ') + '. מה השטח שנשאר (ב' + u + ')?', wrong: ok0([W * H, ans - c * e, 2 * (W + H)], ans), sol: ['שטח המלבן הגדול: ' + M(W + ' × ' + H + ' = ' + W * H), 'שטח הפינה: ' + M(c + ' × ' + e + ' = ' + c * e), 'נשאר: ' + M(W * H + ' − ' + c * e + ' = ' + ans)], chk: (v) => v[0] === W * H - c * e });
    }
    const a = R.int(3, 20), b = R.int(2, 20), P2 = 2 * (a + b), ans = a * b;
    return num(ans, { text: 'ההיקף של מלבן הוא ' + M(P2 + ' ס״מ') + ', ואחת הצלעות ' + M(a + ' ס״מ') + '. מה השטח שלו (ב' + u + ')?', wrong: ok0([P2, a * (P2 - a), a + b], ans), sol: ['קודם מוצאים את הצלע השנייה: ' + M(P2 + ' ÷ 2 − ' + a + ' = ' + b), 'שטח: ' + M(a + ' × ' + b + ' = ' + ans)], chk: (v) => v[0] === a * (P2 / 2 - a) });
  }

  const ANG_KIND = (x) => (x < 90 ? 'חדה' : x === 90 ? 'ישרה' : x < 180 ? 'קהה' : 'שטוחה');
  function g4_angle(R, d) {
    if (d === 1) {
      const x = R.pick([R.int(2, 17) * 5, 90, R.int(19, 35) * 5, 180, R.int(2, 17) * 5, R.int(19, 35) * 5]);
      const k = ANG_KIND(x), order = [k].concat(['חדה', 'ישרה', 'קהה', 'שטוחה'].filter((y) => y !== k));
      return {
        text: 'זווית של ' + M(x + '°') + ' היא זווית:', ans: choice(order[0], order.slice(1)),
        sol: ['חדה — פחות מ-' + M('90°') + ' · ישרה — בדיוק ' + M('90°') + ' · קהה — בין ' + M('90°') + ' ל-' + M('180°') + ' · שטוחה — בדיוק ' + M('180°'), M(x + '°') + ' ← זווית ' + k],
        chkChoice: (i) => order[i] === ANG_KIND(x)
      };
    }
    if (d === 2) {
      if (R.chance(0.3)) { const a = R.int(10, 80), ans = 90 - a; return num(ans, { text: 'במשולש ישר-זווית, אחת הזוויות החדות היא ' + M(a + '°') + '. מה גודל הזווית החדה השנייה (במעלות)?', wrong: ok0([180 - a, ans + 10, a], ans), sol: ['סכום הזוויות במשולש ' + M('180°') + ', ואחת מהן ישרה (' + M('90°') + '):', M('180 − 90 − ' + a + ' = ' + ans)], chk: (v) => v[0] + a + 90 === 180 }); }
      const a = R.int(20, 100), b = R.int(20, 160 - a), ans = 180 - a - b;
      return num(ans, { text: 'במשולש יש זוויות של ' + M(a + '°') + ' ו-' + M(b + '°') + '. מה גודל הזווית השלישית (במעלות)?', wrong: ok0([360 - a - b, ans + 10, a + b], ans), sol: ['סכום הזוויות במשולש הוא ' + M('180°') + ':', M('180 − ' + a + ' − ' + b + ' = ' + ans)], chk: (v) => v[0] + a + b === 180 });
    }
    const T = R.pick(['line', 'point', 'iso', 'isoTop']);
    if (T === 'line') { const a = R.int(15, 165), ans = 180 - a; return num(ans, { text: 'שתי זוויות צמודות יוצרות יחד קו ישר. אחת מהן ' + M(a + '°') + '. מה גודל השנייה (במעלות)?', wrong: ok0([90 - a, 360 - a, ans + 10], ans), sol: ['זוויות צמודות משלימות ל-' + M('180°') + ':', M('180 − ' + a + ' = ' + ans)], chk: (v) => v[0] + a === 180 }); }
    if (T === 'point') { const a = R.int(40, 140), b = R.int(40, 140), c = R.int(30, 330 - a - b > 30 ? 330 - a - b : 31), ans = 360 - a - b - c; if (ans <= 0) return g4_angle(R, 2); return num(ans, { text: 'ארבע זוויות מסביב לנקודה אחת. שלוש מהן: ' + M(a + '°, ' + b + '°, ' + c + '°') + '. מה גודל הרביעית (במעלות)?', wrong: ok0([180 - (ans % 180), ans + 10, a + b + c], ans), sol: ['סכום הזוויות מסביב לנקודה הוא ' + M('360°') + ':', M('360 − ' + a + ' − ' + b + ' − ' + c + ' = ' + ans)], chk: (v) => v[0] + a + b + c === 360 }); }
    if (T === 'iso') { const top = 2 * R.int(10, 70), ans = (180 - top) / 2; return num(ans, { text: 'במשולש שווה-שוקיים, זווית הראש היא ' + M(top + '°') + '. מה גודל כל אחת מזוויות הבסיס (במעלות)?', wrong: ok0([180 - top, ans + 10, top], ans), sol: ['זוויות הבסיס שוות, וביחד עם זווית הראש הן ' + M('180°') + ':', M('(180 − ' + top + ') ÷ 2 = ' + ans)], chk: (v) => 2 * v[0] + top === 180 }); }
    const base = R.int(20, 80), ans = 180 - 2 * base;
    return num(ans, { text: 'במשולש שווה-שוקיים, כל זווית בסיס היא ' + M(base + '°') + '. מה גודל זווית הראש (במעלות)?', wrong: ok0([180 - base, base, ans + 10], ans), sol: ['שתי זוויות הבסיס שוות:', M('180 − 2 × ' + base + ' = ' + ans)], chk: (v) => v[0] + 2 * base === 180 });
  }

  /* ===================== תיכון — נושאים חדשים ===================== */
  function u10_func(R, d) {
    if (d === 1) {
      const a = R.nz(-6, 6), b = R.int(-10, 10), k = R.int(-5, 6), ans = a * k + b;
      return num(ans, { text: 'נתונה הפונקציה. חשבו את ' + M('f(' + N(k) + ')') + ':', math: M('f(x) = ' + expr([[a, 'x'], [b, '']])), wrong: [ans + 1, a + k + b, ans - 2 * b].filter((x) => x !== ans), sol: ['מציבים ' + M('x = ' + N(k)) + ':', M('f(' + N(k) + ') = ' + N(a) + ' · ' + P(k) + ' + ' + P(b) + ' = ' + N(ans))], chk: (v) => near(v[0], a * k + b) });
    }
    if (d === 2) {
      const a = R.nz(-3, 3), b = R.int(-6, 6), c = R.int(-9, 9), k = R.int(-4, 4), ans = a * k * k + b * k + c;
      return num(ans, { text: 'נתונה הפונקציה. חשבו את ' + M('f(' + N(k) + ')') + ':', math: M('f(x) = ' + poly([a, b, c])), wrong: [ans + 1, a * 2 * k + b * k + c, -a * k * k + b * k + c].filter((x) => x !== ans), sol: ['מציבים ' + M('x = ' + N(k)) + ' (זהירות עם הריבוע של מספר שלילי!):', M(N(a) + ' · ' + P(k) + sup(2) + ' + ' + P(b) + ' · ' + P(k) + ' + ' + P(c) + ' = ' + N(ans))], chk: (v) => near(v[0], a * k * k + b * k + c) });
    }
    if (R.chance(0.5)) {
      const a = R.nz(-4, 4), b = R.int(-6, 6), c = R.int(-5, 5), k = R.int(-3, 3), gk = k * k + c, ans = a * gk + b;
      return num(ans, { text: 'נתונות שתי פונקציות. חשבו את ' + M('f(g(' + N(k) + '))') + ':', math: M('f(x) = ' + expr([[a, 'x'], [b, '']])) + '<br>' + M('g(x) = ' + poly([1, 0, c])), wrong: [ans + 1, (a * k + b) * (a * k + b) + c, a * k + b + gk].filter((x) => x !== ans), sol: ['קודם הפנימית: ' + M('g(' + N(k) + ') = ' + P(k) + sup(2) + ' + ' + P(c) + ' = ' + N(gk)), 'ואז: ' + M('f(' + N(gk) + ') = ' + N(a) + ' · ' + P(gk) + ' + ' + P(b) + ' = ' + N(ans))], chk: (v) => near(v[0], a * (k * k + c) + b) });
    }
    const a = R.nz(-6, 6), b = R.int(-12, 12), x0 = R.int(-8, 8), m = a * x0 + b;
    return num(x0, { text: 'לאיזה ' + M('x') + ' מתקיים ' + M('f(x) = ' + N(m)) + '?', math: M('f(x) = ' + expr([[a, 'x'], [b, '']])), wrong: [x0 + 1, -x0, m].filter((x) => x !== x0), sol: ['פותרים את המשוואה ' + M(expr([[a, 'x'], [b, '']]) + ' = ' + N(m)), M(coefX(a, 'x') + ' = ' + N(m - b)), M('x = ' + N(x0))], chk: (v) => near(a * v[0] + b, m) });
  }

  const RT_PRIM = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]];
  const TRI_HEAD = (s) => 'במשולש ישר-זווית ' + M('ABC') + ' הזווית ' + M('C') + ' ישרה. ' + s;
  function u10_righttrig(R, d) {
    if (d === 1) {
      const [p, r0, h] = R.pick(RT_PRIM.concat([[6, 8, 10]])), sw = R.chance(0.5), a = sw ? r0 : p, b = sw ? p : r0; // a = BC, b = AC
      const fn = R.pick(['sin', 'cos', 'tan']), ang = R.pick(['A', 'B']);
      const opp = ang === 'A' ? a : b, adj = ang === 'A' ? b : a, oppN = ang === 'A' ? 'BC' : 'AC', adjN = ang === 'A' ? 'AC' : 'BC';
      const top = fn === 'cos' ? adj : opp, bot = fn === 'tan' ? adj : h, val = q(top, bot);
      const rule = fn === 'sin' ? 'sin = הניצב שמול הזווית ÷ היתר' : fn === 'cos' ? 'cos = הניצב שליד הזווית ÷ היתר' : 'tan = הניצב שמול הזווית ÷ הניצב שליד הזווית';
      return num(val, {
        text: TRI_HEAD(M('BC = ' + a) + ', ' + M('AC = ' + b) + ', ' + M('AB = ' + h) + '.') + ' חשבו:', math: M(fn + ' ' + ang),
        wrong: [q(opp, h), q(adj, h), q(opp, adj), q(adj, opp)].filter((x) => !x.eq(val)),
        sol: [rule, M(fn + ' ' + ang + ' = ' + F(fn === 'cos' ? adjN : oppN, fn === 'tan' ? adjN : 'AB') + ' = ' + F(top, bot) + (val.d !== bot ? ' = ' + val.html() : ''))],
        chk: (v) => near(v[0], Math[fn](ang === 'A' ? Math.atan2(a, b) : Math.atan2(b, a)))
      });
    }
    if (d === 2) {
      const T = R.pick(['30', '60', '45']);
      if (T === '45') { const L = R.int(3, 30); return num(L, { text: TRI_HEAD('הזווית ' + M('A = 45°') + ' ו-' + M('AC = ' + L) + '. מה אורך ' + M('BC') + '?'), wrong: ok0([2 * L, L + 1, Math.round(L / 2)], L), sol: [M('tan 45° = 1'), M('BC = AC · tan 45° = ' + L + ' · 1 = ' + L)], chk: (v) => near(v[0], L * Math.tan(Math.PI / 4)) }); }
      const m = R.int(2, 20), h = 2 * m, is30 = T === '30';
      return num(m, {
        text: TRI_HEAD('הזווית ' + M('A = ' + T + '°') + ' ו-' + M('AB = ' + h) + '. מה אורך ' + M(is30 ? 'BC' : 'AC') + '?'),
        wrong: ok0([h, m + 1, 2 * h], m),
        sol: [M((is30 ? 'sin 30°' : 'cos 60°') + ' = ' + F(1, 2)), M((is30 ? 'BC = AB · sin 30°' : 'AC = AB · cos 60°') + ' = ' + h + ' · ' + F(1, 2) + ' = ' + m)],
        chk: (v) => near(v[0], h * (is30 ? Math.sin(Math.PI / 6) : Math.cos(Math.PI / 3)))
      });
    }
    const [p, r0, h] = R.pick(RT_PRIM), k = R.int(1, 4), fn = R.pick(['sin', 'tan']), askOther = R.chance(0.5);
    if (fn === 'sin') {
      const AB = h * k, ans = askOther ? r0 * k : p * k;
      return num(ans, {
        text: TRI_HEAD(M('sin A = ' + F(p, h)) + ' ו-' + M('AB = ' + AB) + '. מה אורך ' + M(askOther ? 'AC' : 'BC') + '?'),
        wrong: ok0([askOther ? p * k : r0 * k, AB - p * k, p * h], ans),
        sol: [M('BC = AB · sin A = ' + AB + ' · ' + F(p, h) + ' = ' + p * k)].concat(askOther ? ['לפי פיתגורס: ' + M('AC = ' + SQ('AB' + sup(2) + ' − BC' + sup(2)) + ' = ' + SQ(AB * AB + ' − ' + p * p * k * k) + ' = ' + r0 * k)] : []),
        chk: (v) => (askOther ? near(v[0] * v[0] + p * p * k * k, AB * AB) : near(v[0] / AB, p / h))
      });
    }
    const AC = r0 * k, ans = askOther ? h * k : p * k;
    return num(ans, {
      text: TRI_HEAD(M('tan A = ' + F(p, r0)) + ' ו-' + M('AC = ' + AC) + '. מה אורך ' + M(askOther ? 'AB' : 'BC') + '?'),
      wrong: ok0([askOther ? p * k : h * k, AC + p * k, p + r0], ans),
      sol: [M('BC = AC · tan A = ' + AC + ' · ' + F(p, r0) + ' = ' + p * k)].concat(askOther ? ['לפי פיתגורס: ' + M('AB = ' + SQ(AC * AC + ' + ' + p * p * k * k) + ' = ' + h * k)] : []),
      chk: (v) => (askOther ? near(v[0] * v[0], AC * AC + p * p * k * k) : near(v[0] / AC, p / r0))
    });
  }

  // integer triangles: 60° → c² = a² + b² − ab,  120° → c² = a² + b² + ab
  const EIS60 = [[3, 8, 7], [5, 8, 7], [7, 15, 13], [8, 15, 13], [5, 21, 19], [16, 21, 19], [11, 35, 31], [24, 35, 31]];
  const EIS120 = [[3, 5, 7], [7, 8, 13], [5, 16, 19], [11, 24, 31], [7, 33, 37]];
  function u10_cos(R, d) {
    let a, b, c, ang;
    if (d === 1) { [a, b, c] = R.pick(RT_PRIM.concat([[6, 8, 10]])); ang = 90; }
    else if (d === 2 || R.chance(0.5)) { [a, b, c] = R.pick(EIS60); ang = 60; }
    else { [a, b, c] = R.pick(EIS120); ang = 120; }
    const k = R.int(1, d === 1 ? 4 : 3); a *= k; b *= k; c *= k;
    if (R.chance(0.5)) { const t = a; a = b; b = t; }
    const cosT = ang === 60 ? F(1, 2) : ang === 120 ? '−' + F(1, 2) : '0';
    const law = 'משפט הקוסינוסים: ' + M('BC' + sup(2) + ' = AB' + sup(2) + ' + AC' + sup(2) + ' − 2 · AB · AC · cos A');
    if (d === 3 && R.chance(0.4)) {
      return num(ang, {
        text: 'במשולש ' + M('ABC') + ': ' + M('AB = ' + a) + ', ' + M('AC = ' + b) + ', ' + M('BC = ' + c) + '. מה גודל הזווית ' + M('A') + ' (במעלות)?',
        wrong: ok0([180 - ang, 90, 30, 45], ang),
        sol: [law, M(c * c + ' = ' + a * a + ' + ' + b * b + ' − ' + 2 * a * b + ' · cos A'), M('cos A = ' + F(N(a * a + b * b - c * c), 2 * a * b) + ' = ' + cosT), 'לכן ' + M('A = ' + ang + '°')],
        chk: (v) => near(Math.cos((v[0] * Math.PI) / 180), (a * a + b * b - c * c) / (2 * a * b))
      });
    }
    const mid = ang === 90 ? '' : (ang === 60 ? ' − ' : ' + ') + a * b;
    return num(c, {
      text: 'במשולש ' + M('ABC') + ': ' + M('AB = ' + a) + ', ' + M('AC = ' + b) + ' והזווית ' + M('A = ' + ang + '°') + '. מה אורך הצלע ' + M('BC') + '?',
      wrong: ok0([a + b, c + 1, Math.abs(a - b) + 1], c),
      sol: [law, M('cos ' + ang + '° = ' + cosT), M('BC' + sup(2) + ' = ' + a * a + ' + ' + b * b + mid + ' = ' + c * c), M('BC = ' + SQ(c * c) + ' = ' + c)],
      chk: (v) => near(v[0] * v[0], a * a + b * b - 2 * a * b * Math.cos((ang * Math.PI) / 180)) && v[0] > 0
    });
  }

  const LIM = (to) => 'lim<sub>x→' + to + '</sub> ';
  function u11_limit(R, d) {
    const T = d === 1 ? 'inf11' : d === 2 ? R.pick(['zero', 'zero', 'inf11']) : R.pick(['inf22', 'inf12', 'zeroK']);
    const lead = 'כש-' + M('x') + ' שואף לאינסוף, קובעים רק האיברים עם החזקה הכי גבוהה.';
    if (T === 'inf11' || T === 'inf22') {
      const sq = T === 'inf22', a = R.nz(-9, 9), b = R.int(-9, 9), c = R.nz(-9, 9), e = R.int(-9, 9), f = R.int(-9, 9), ans = q(a, c);
      const top = sq ? poly([a, b, e]) : expr([[a, 'x'], [b, '']]), bot = sq ? poly([c, 0, f]) : expr([[c, 'x'], [e, '']]);
      const fx = (x) => (sq ? (a * x * x + b * x + e) / (c * x * x + f) : (a * x + b) / (c * x + e));
      return num(ans, {
        text: 'חשבו את הגבול:', math: M(LIM('∞') + F(top, bot)),
        wrong: [ans.neg(), ans.add(1), q(c, a)].filter((x) => !x.eq(ans)),
        sol: [lead, M(LIM('∞') + F(sq ? coefX(a, 'x' + sup(2)) : coefX(a, 'x'), sq ? coefX(c, 'x' + sup(2)) : coefX(c, 'x')) + ' = ' + F(N(a), N(c)) + ' = ' + ans.html())],
        chk: (v) => Math.abs(v[0] - fx(1e7)) < 1e-3
      });
    }
    if (T === 'inf12') {
      const a = R.nz(-9, 9), b = R.int(-9, 9), c = R.nz(-9, 9), e = R.int(1, 9);
      return num(0, {
        text: 'חשבו את הגבול:', math: M(LIM('∞') + F(expr([[a, 'x'], [b, '']]), poly([c, 0, e]))),
        wrong: [q(a, c), 1, -1],
        sol: [lead, 'החזקה במכנה (' + M('x' + sup(2)) + ') גדולה מהחזקה במונה (' + M('x') + ') ← המכנה גדל הרבה יותר מהר.', M(LIM('∞') + F(coefX(a, 'x'), coefX(c, 'x' + sup(2))) + ' = ' + LIM('∞') + F(N(a), coefX(c, 'x')) + ' = 0')],
        chk: (v) => Math.abs(v[0] - (a * 1e7 + b) / (c * 1e14 + e)) < 1e-3
      });
    }
    const k = T === 'zeroK' ? R.nz(-4, 4) : 1;
    let r, s; do { r = R.int(-6, 6); s = R.int(-6, 6); } while (r === s);
    const ans = k * (r - s);
    const fx = (x) => (k * x * x - k * (r + s) * x + k * r * s) / (x - r);
    return num(ans, {
      text: 'חשבו את הגבול:', math: M(LIM(N(r)) + F(poly([k, -k * (r + s), k * r * s]), expr([[1, 'x'], [-r, '']]))),
      wrong: [r + s, s - r, k * (r + s), 0].filter((x) => x !== ans),
      sol: ['הצבה ישירה של ' + M('x = ' + N(r)) + ' נותנת ' + M(F(0, 0)) + ' ← מפרקים לגורמים:', M(poly([k, -k * (r + s), k * r * s]) + ' = ' + pre(k) + '(' + expr([[1, 'x'], [-r, '']]) + ')(' + expr([[1, 'x'], [-s, '']]) + ')'), 'מצמצמים ומציבים: ' + M(pre(k) + '(' + N(r) + tail(N(-s)) + ') = ' + N(ans))],
      chk: (v) => Math.abs(v[0] - fx(r + 1e-5)) < 1e-3
    });
  }

  const V2 = (x, y) => '(' + N(x) + ', ' + N(y) + ')';
  const V3 = (x, y, z) => '(' + x + ', ' + y + ', ' + z + ')';
  const vb = (n) => '<b>' + n + '</b>';
  function u12_vec(R, d) {
    if (d === 1) {
      const a = R.int(-6, 6), b = R.int(-6, 6), c = R.int(-6, 6), e = R.int(-6, 6), T = R.pick(['add', 'sub', 'mul']);
      if (T === 'mul') {
        const k = R.pick([-3, -2, 2, 3, 4]);
        return { text: 'נתון ' + M(vb('u') + ' = ' + V2(a, b)) + '. חשבו:', math: M(N(k) + vb('u')), ans: fields('( [0] , [1] )', [k * a, k * b]), sol: ['כופלים כל רכיב ב-' + M(N(k)) + ':', M(N(k) + ' · ' + V2(a, b) + ' = ' + V2(k * a, k * b))], chk: (v) => near(v[0], k * a) && near(v[1], k * b) };
      }
      const s = T === 'add' ? 1 : -1;
      return { text: 'נתונים ' + M(vb('u') + ' = ' + V2(a, b)) + ' ו-' + M(vb('v') + ' = ' + V2(c, e)) + '. חשבו:', math: M(vb('u') + (s > 0 ? ' + ' : ' − ') + vb('v')), ans: fields('( [0] , [1] )', [a + s * c, b + s * e]), sol: [(s > 0 ? 'מחברים' : 'מחסרים') + ' רכיב-רכיב:', M('(' + N(a) + (s > 0 ? ' + ' : ' − ') + P(c) + ', ' + N(b) + (s > 0 ? ' + ' : ' − ') + P(e) + ') = ' + V2(a + s * c, b + s * e))], chk: (v) => near(v[0], a + s * c) && near(v[1], b + s * e) };
    }
    if (d === 2) {
      if (R.chance(0.5)) {
        let [x, y, h] = R.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
        if (R.chance(0.5)) { const t = x; x = y; y = t; }
        x *= R.sign(); y *= R.sign();
        return num(h, { text: 'מה האורך של הווקטור ' + M(vb('u') + ' = ' + V2(x, y)) + '?', wrong: ok0([Math.abs(x) + Math.abs(y), h * h, h + 1], h), sol: [M('|' + vb('u') + '| = ' + SQ('x' + sup(2) + ' + y' + sup(2))), M(SQ(P(x) + sup(2) + ' + ' + P(y) + sup(2)) + ' = ' + SQ(x * x + y * y) + ' = ' + h)], chk: (v) => near(v[0] * v[0], x * x + y * y) && v[0] > 0 });
      }
      const a = R.int(-6, 6), b = R.int(-6, 6), c = R.int(-6, 6), e = R.int(-6, 6), ans = a * c + b * e;
      return num(ans, { text: 'נתונים ' + M(vb('u') + ' = ' + V2(a, b)) + ' ו-' + M(vb('v') + ' = ' + V2(c, e)) + '. חשבו את המכפלה הסקלרית:', math: M(vb('u') + ' · ' + vb('v')), wrong: [ans + 1, a * e + b * c, a * c - b * e].filter((x) => x !== ans), sol: ['מכפילים רכיב ברכיב ומחברים:', M(N(a) + ' · ' + P(c) + ' + ' + P(b) + ' · ' + P(e) + ' = ' + N(ans))], chk: (v) => near(v[0], a * c + b * e) });
    }
    if (R.chance(0.5)) {
      const u = [R.int(-5, 5), R.int(-5, 5), R.int(-5, 5)], w = [R.int(-5, 5), R.int(-5, 5), R.int(-5, 5)], ans = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
      return num(ans, { text: 'נתונים ' + M(vb('u') + ' = ' + V3(N(u[0]), N(u[1]), N(u[2]))) + ' ו-' + M(vb('v') + ' = ' + V3(N(w[0]), N(w[1]), N(w[2]))) + '. חשבו את המכפלה הסקלרית:', math: M(vb('u') + ' · ' + vb('v')), wrong: [ans + 1, ans - 2 * u[2] * w[2], u[0] * w[0]].filter((x) => x !== ans), sol: ['מכפילים רכיב ברכיב ומחברים:', M(N(u[0]) + ' · ' + P(w[0]) + ' + ' + P(u[1]) + ' · ' + P(w[1]) + ' + ' + P(u[2]) + ' · ' + P(w[2]) + ' = ' + N(ans))], chk: (v) => near(v[0], u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) });
    }
    let a, b, c, e, f, t;
    do { a = R.int(-5, 5); b = R.int(-5, 5); c = R.int(-5, 5); e = R.int(-5, 5); f = R.nz(-4, 4); t = -(a * c + b * e) / f; } while (!Number.isInteger(t) || t === 0 || Math.abs(t) > 20);
    return num(t, {
      text: 'נתונים ' + M(vb('u') + ' = ' + V3(N(a), N(b), 't')) + ' ו-' + M(vb('v') + ' = ' + V3(N(c), N(e), N(f))) + '. לאיזה ערך של ' + M('t') + ' הווקטורים מאונכים זה לזה?',
      wrong: [-t, t + 1, a * c + b * e].filter((x) => x !== t),
      sol: ['וקטורים מאונכים ← המכפלה הסקלרית שלהם שווה ' + M('0') + ':', M(N(a) + ' · ' + P(c) + ' + ' + P(b) + ' · ' + P(e) + ' + t · ' + P(f) + ' = 0'), M(N(a * c + b * e) + ' + ' + P(f) + 't = 0') + ' ← ' + M('t = ' + N(t))],
      chk: (v) => near(a * c + b * e + v[0] * f, 0)
    });
  }

  const WORLDS = [
    { id: 'w1', name: "כיתה א'", sub: 'סופרים, מחברים ומחסרים', color: '#f59e0b', dark: '#b45309', emoji: '🐣' },
    { id: 'w2', name: "כיתה ב'", sub: 'עד 100, כפל ראשון וכסף', color: '#84cc16', dark: '#4d7c0f', emoji: '🐝' },
    { id: 'w3', name: "כיתה ג'", sub: 'לוח הכפל, חילוק ושברים', color: '#f43f5e', dark: '#be123c', emoji: '🦊' },
    { id: 'w4', name: "כיתה ד'", sub: 'מספרים גדולים, שטח וזוויות', color: '#06b6d4', dark: '#0e7490', emoji: '🦉' },
    { id: 'w5', name: "כיתה ה'", sub: 'יסודות החשבון', color: '#22c55e', dark: '#15803d', emoji: '🌱' },
    { id: 'w6', name: "כיתה ו'", sub: 'שברים, אחוזים ויחס', color: '#3b82f6', dark: '#1d4ed8', emoji: '🚀' },
    { id: 'w7', name: "כיתה ז'", sub: 'אלגברה ראשונה', color: '#a855f7', dark: '#7e22ce', emoji: '🔮' },
    { id: 'w8', name: "כיתה ח'", sub: 'משוואות ופונקציות', color: '#f97316', dark: '#c2410c', emoji: '🔥' },
    { id: 'w9', name: "כיתה ט'", sub: 'ריבועים ופרבולות', color: '#ec4899', dark: '#be185d', emoji: '💎' },
    { id: 'w10', name: 'כיתה י׳ — 5 יח׳', sub: 'פונקציות, טריגו במשולש, סדרות', color: '#14b8a6', dark: '#0f766e', emoji: '⚡' },
    { id: 'w11', name: 'כיתה י״א — 5 יח׳', sub: 'לוגים, גבולות ונגזרות', color: '#6366f1', dark: '#4338ca', emoji: '🧠' },
    { id: 'w12', name: 'כיתה י״ב — 5 יח׳', sub: 'אינטגרלים, וקטורים, מרוכבים', color: '#eab308', dark: '#a16207', emoji: '👑' }
  ];

  const SKILLS = [
    ['w1', 'g1_count', 'סופרים', '🔢', g1_count],
    ['w1', 'g1_add', 'חיבור עד 20', '➕', g1_add],
    ['w1', 'g1_sub', 'חיסור עד 20', '➖', g1_sub],
    ['w1', 'g1_compare', 'גדול, קטן, שווה', '🐊', g1_compare],
    ['w1', 'g1_pattern', 'סדרות וחוקיות', '🧩', g1_pattern],
    ['w2', 'g2_addsub', 'חיבור וחיסור עד 100', '🧮', g2_addsub],
    ['w2', 'g2_place', 'עשרות ואחדות', '🏗️', g2_place],
    ['w2', 'g2_mult', 'כפל ראשון', '✖️', g2_mult],
    ['w2', 'g2_money', 'כסף', '🪙', g2_money],
    ['w2', 'g2_half', 'חצי, רבע ושליש', '🍰', g2_half],
    ['w3', 'g3_table', 'לוח הכפל', '📋', g3_table],
    ['w3', 'g3_add', 'חיבור וחיסור עד 1,000', '🏰', g3_add],
    ['w3', 'g3_div', 'חילוק עם שארית', '🍬', g3_div],
    ['w3', 'g3_word', 'בעיות מילוליות', '📖', g3_word],
    ['w3', 'g3_frac', 'שברים ראשונים', '🍕', g3_frac],
    ['w3', 'g3_perim', 'היקף', '📏', g3_perim],
    ['w4', 'g4_big', 'מספרים גדולים ועיגול', '🔭', g4_big],
    ['w4', 'g4_mult', 'כפל במספרים גדולים', '💪', g4_mult],
    ['w4', 'g4_div', 'חילוק ארוך', '➗', g4_div],
    ['w4', 'g4_frac', 'שברים שווים ומעורבים', '🥧', g4_frac],
    ['w4', 'g4_area', 'שטח', '🟩', g4_area],
    ['w4', 'g4_angle', 'זוויות ומשולשים', '📐', g4_angle],    ['w5', 'g5_mult', 'כפל וחילוק', '✖️', g5_mult],
    ['w5', 'g5_order', 'סדר פעולות', '🧮', g5_order],
    ['w5', 'g5_div', 'התחלקות וראשוניים', '🔍', g5_div],
    ['w5', 'g5_fracbasic', 'שברים: צמצום והשוואה', '🍕', g5_fracbasic],
    ['w5', 'g5_fracadd', 'חיבור וחיסור שברים', '➕', g5_fracadd],
    ['w5', 'g5_dec', 'מספרים עשרוניים', '🔢', g5_dec],
    ['w6', 'g6_fracmul', 'כפל וחילוק שברים', '🥧', g6_fracmul],
    ['w6', 'g6_decmul', 'כפל וחילוק עשרוניים', '💰', g6_decmul],
    ['w6', 'g6_percent', 'אחוזים', '💯', g6_percent],
    ['w6', 'g6_ratio', 'יחס ופרופורציה', '⚖️', g6_ratio],
    ['w6', 'g6_geo', 'שטחים, היקפים וזוויות', '📐', g6_geo],
    ['w6', 'g6_avg', 'ממוצע', '📊', g6_avg],
    ['w7', 'g7_neg', 'מספרים מכוונים', '🌡️', g7_neg],
    ['w7', 'g7_expr', 'ביטויים אלגבריים', '🔤', g7_expr],
    ['w7', 'g7_eq1', 'משוואות ממעלה ראשונה', '🎯', g7_eq1],
    ['w7', 'g7_pow', 'חזקות', '⚡', g7_pow],
    ['w7', 'g7_word', 'בעיות מילוליות', '📝', g7_word],
    ['w8', 'g8_eqpar', 'משוואות עם סוגריים ושברים', '🧩', g8_eqpar],
    ['w8', 'g8_lin', 'הפונקציה הקווית', '📈', g8_lin],
    ['w8', 'g8_sys', 'מערכת משוואות', '🔗', g8_sys],
    ['w8', 'g8_pyth', 'משפט פיתגורס', '📏', g8_pyth],
    ['w8', 'g8_sqrt', 'שורשים', '🌳', g8_sqrt],
    ['w8', 'g8_ineq', 'אי-שוויונים', '↔️', g8_ineq],
    ['w9', 'g9_expand', 'כפל מקוצר', '🔁', g9_expand],
    ['w9', 'g9_factor', 'פירוק לגורמים', '🔨', g9_factor],
    ['w9', 'g9_quad', 'משוואה ריבועית', '✌️', g9_quad],
    ['w9', 'g9_parab', 'הפרבולה', '🌈', g9_parab],
    ['w9', 'g9_powlaws', 'חוקי חזקות ושורשים', '🧬', g9_powlaws],
    ['w10', 'u10_func', 'פונקציות', '🎛️', u10_func],
    ['w10', 'u5_seqA', 'סדרה חשבונית', '📶', u5_seqA],
    ['w10', 'u10_righttrig', 'טריגונומטריה במשולש', '📐', u10_righttrig],
    ['w10', 'u10_cos', 'משפט הקוסינוסים', '🔺', u10_cos],
    ['w10', 'u5_anal', 'גאומטריה אנליטית', '🗺️', u5_anal],
    ['w11', 'u5_seqG', 'סדרה הנדסית', '🌀', u5_seqG],
    ['w11', 'u5_exp', 'משוואות מעריכיות', '🚀', u5_exp],
    ['w11', 'u5_log', 'לוגריתמים', '🌲', u5_log],
    ['w11', 'u5_trig', 'טריגונומטריה', '📡', u5_trig],
    ['w11', 'u11_limit', 'גבולות', '♾️', u11_limit],
    ['w11', 'u5_deriv', 'נגזרות וקיצון', '🎢', u5_deriv],
    ['w12', 'u5_tangent', 'משיק לגרף', '📍', u5_tangent],
    ['w12', 'u5_integral', 'אינטגרלים ושטחים', '🏔️', u5_integral],
    ['w12', 'u12_vec', 'וקטורים', '🧭', u12_vec],
    ['w12', 'u5_prob', 'הסתברות', '🎲', u5_prob],
    ['w12', 'u5_comb', 'קומבינטוריקה', '🃏', u5_comb],
    ['w12', 'u5_complex', 'מספרים מרוכבים', '🌌', u5_complex]
  ].map(([world, id, name, icon, gen]) => ({ world, id, name, icon, gen }));

  /* 💡 "rule to remember" — Pi shows one of these after a mistake */
  const TIPS = {
    g1_count: ['סופרים כל דבר פעם אחת בדיוק — אפשר להצביע עם האצבע על כל אחד.', 'קל יותר לספור בקבוצות של 5: 5, 10, 15, 20...'],
    g1_add: ['בחיבור מתחילים מהמספר הגדול וסופרים קדימה — זה מהיר יותר.', 'כשעוברים את 10: קודם משלימים ל-10, ואז מוסיפים את מה שנשאר. למשל 8 + 5 = 8 + 2 + 3 = 13.'],
    g1_sub: ['בחיסור סופרים אחורה. אפשר גם לשאול: "כמה חסר מהקטן עד הגדול?"', 'כשיורדים מתחת ל-10: קודם יורדים עד 10, ואז ממשיכים. למשל 13 − 5 = 13 − 3 − 2 = 8.'],
    g1_compare: ['הפה של התנין 🐊 תמיד פתוח לכיוון המספר הגדול. 7 &gt; 3 , 3 &lt; 7', 'במספרים דו-ספרתיים משווים קודם את העשרות. רק אם הן שוות — משווים את האחדות.'],
    g1_pattern: ['מחפשים כמה מוסיפים (או מורידים) בכל צעד — ובודקים שזה אותו מספר לאורך כל הסדרה.'],
    g2_addsub: ['מחברים עשרות עם עשרות ואחדות עם אחדות.', 'אם האחדות עוברות 10 — מעבירים עשרת אחת הלאה ("פורטים"). למשל 38 + 25: 8 + 5 = 13, אז 50 + 13 = 63.'],
    g2_place: ['במספר דו-ספרתי: הספרה השמאלית היא העשרות, הימנית היא האחדות. 47 = 4 עשרות ו-7 אחדות.', '10 אחדות = עשרת אחת. 10 עשרות = מאה אחת.'],
    g2_mult: ['כפל הוא חיבור חוזר: 4 × 3 = 3 + 3 + 3 + 3.', 'בכפל אפשר להחליף את הסדר: 3 × 7 = 7 × 3. בוחרים מה שקל יותר.'],
    g2_money: ['סופרים קודם את המטבעות הגדולים, ואחר כך מוסיפים את הקטנים.', 'עודף = כמה ששילמתי פחות כמה שזה עלה.'],
    g2_half: ['חצי = מחלקים ל-2 חלקים שווים. רבע = ל-4. שליש = ל-3.', 'שלושה רבעים = מוצאים רבע אחד, ואז כופלים ב-3.'],
    g3_table: ['טריק לכפול 9: 9 × 7 = 70 − 7 = 63 (כפול 10 פחות פעם אחת).', 'כפול 5 זה חצי מכפול 10: 5 × 8 = 80 ÷ 2 = 40.', 'אם שוכחים תרגיל — מפרקים: 7 × 8 = 7 × 5 + 7 × 3 = 35 + 21 = 56.'],
    g3_add: ['מחברים לפי מקומות: מאות עם מאות, עשרות עם עשרות, אחדות עם אחדות.', 'בדיקה מהירה לחיסור: התוצאה + מה שהורדנו = המספר שהתחלנו ממנו.'],
    g3_div: ['שארית תמיד קטנה ממה שמחלקים בו. אם השארית גדולה מדי — אפשר לתת לכל אחד עוד אחד!', 'בדיקה: (תוצאה × המחלק) + שארית = המספר המקורי.'],
    g3_word: ['קוראים את השאלה פעמיים ומחפשים מילות מפתח: "ביחד" = חיבור, "נשארו" = חיסור, "בכל אחד" = כפל, "שווה בשווה" = חילוק.', 'בשאלה עם כמה שלבים — פותרים שלב אחד בכל פעם ורושמים את התוצאה.'],
    g3_frac: ['המכנה (למטה) = לכמה חלקים שווים חילקנו. המונה (למעלה) = כמה חלקים לקחנו.', 'כדי למצוא ¾ ממספר: מחלקים ב-4 (המכנה), ואז כופלים ב-3 (המונה).'],
    g3_perim: ['היקף = הדרך מסביב לצורה. מחברים את כל הצלעות.', 'במלבן: היקף = 2 × (אורך + רוחב). בריבוע: היקף = 4 × צלע.'],
    g4_big: ['ערך הספרה תלוי במקום שלה: ב-3,500 הספרה 3 שווה 3,000.', 'בעיגול מסתכלים על הספרה שאחרי מקום העיגול: 5 ומעלה — מעגלים למעלה, פחות מ-5 — למטה.'],
    g4_mult: ['מפרקים את המספר הגדול: 23 × 4 = 20 × 4 + 3 × 4 = 80 + 12 = 92.', 'כפול 10 מוסיף אפס אחד, כפול 100 — שני אפסים.'],
    g4_div: ['מפרקים את המספר לחלקים שקל לחלק: 84 ÷ 4 = 80 ÷ 4 + 4 ÷ 4 = 20 + 1 = 21.', 'בדיקה: התוצאה × המחלק = המספר המקורי.'],
    g4_frac: ['שבר שווה: כופלים (או מחלקים) את המונה ואת המכנה באותו מספר. ½ = 2/4 = 3/6.', 'מספר מעורב לשבר: שלמים × מכנה + מונה. 2⅓ = (2 × 3 + 1)/3 = 7/3.', 'כשהמכנים שווים — מחברים רק את המונים, והמכנה נשאר!'],
    g4_area: ['שטח = כמה ריבועים קטנים נכנסים בפנים. מלבן: אורך × רוחב.', 'אל תבלבל: היקף = מסביב (מחברים), שטח = בפנים (כופלים).'],
    g4_angle: ['סכום הזוויות במשולש תמיד 180°.', 'זוויות על קו ישר: 180°. מסביב לנקודה: 360°.', 'חדה &lt; 90°, ישרה = 90°, קהה בין 90° ל-180°.'],
    g5_mult: ['בכפל במספר דו-ספרתי מפרקים: 36 × 12 = 36 × 10 + 36 × 2.', 'בחילוק ארוך: מחלקים, כופלים, מחסרים, מורידים את הספרה הבאה — וחוזר חלילה.'],
    g5_order: ['סדר פעולות: סוגריים ← חזקות ← כפל וחילוק (משמאל לימין) ← חיבור וחיסור (משמאל לימין).', 'כפל וחילוק "חזקים" יותר מחיבור וחיסור: 2 + 3 × 4 = 2 + 12 = 14 (לא 20!).'],
    g5_div: ['מתחלק ב-3 אם סכום הספרות מתחלק ב-3. מתחלק ב-9 אם סכום הספרות מתחלק ב-9.', 'מתחלק ב-2: ספרה אחרונה זוגית. ב-5: מסתיים ב-0 או 5. ב-4: שתי הספרות האחרונות מתחלקות ב-4.', 'מספר ראשוני מתחלק רק ב-1 ובעצמו. 1 הוא לא ראשוני!'],
    g5_fracbasic: ['לצמצם = לחלק את המונה ואת המכנה באותו מספר, עד שאי אפשר יותר.', 'להשוואת שברים: מביאים למכנה משותף, ואז משווים את המונים.'],
    g5_fracadd: ['בחיבור וחיסור שברים חייבים מכנה משותף! אף פעם לא מחברים את המכנים.', 'אחרי החישוב — לא לשכוח לצמצם.'],
    g5_dec: ['בחיבור וחיסור עשרוניים: מסדרים נקודה מתחת לנקודה.', '0.5 = ½, 0.25 = ¼, 0.75 = ¾ — כדאי לזכור בעל פה.'],
    g6_fracmul: ['כפל שברים: מונה כפול מונה, מכנה כפול מכנה. כדאי לצמצם לפני שכופלים.', 'חילוק בשבר = כפל בשבר ההפוך. ÷ ⅔ זה כמו × 3/2.'],
    g6_decmul: ['בכפל עשרוניים: כופלים בלי הנקודות, ואז סופרים כמה ספרות יש אחרי הנקודה בשני המספרים ביחד.', 'כפול 10 מזיז את הנקודה מקום אחד ימינה, חלקי 10 — מקום אחד שמאלה.'],
    g6_percent: ['אחוז = חלק מ-100. 25% = 25/100 = ¼.', 'כדי למצוא 20% ממספר: מוצאים 10% (מחלקים ב-10) וכופלים ב-2.'],
    g6_ratio: ['יחס 2:3 אומר: על כל 2 מהראשון יש 3 מהשני. ביחד זה 5 חלקים.', 'בפרופורציה: כופלים בהצלבה. אם a/b = c/d אז a × d = b × c.'],
    g6_geo: ['שטח משולש = (בסיס × גובה) ÷ 2. הגובה תמיד מאונך לבסיס!', 'שטח מקבילית = בסיס × גובה. שטח טרפז = (בסיס + בסיס) × גובה ÷ 2.'],
    g6_avg: ['ממוצע = סכום כל המספרים ÷ כמה מספרים יש.', 'אם יודעים את הממוצע ואת הכמות: הסכום = ממוצע × כמות.'],
    g7_neg: ['מינוס כפול מינוס = פלוס. מינוס כפול פלוס = מינוס.', 'חיסור של מספר שלילי = חיבור: 5 − (−3) = 5 + 3 = 8.'],
    g7_expr: ['מחברים רק איברים דומים: 3x + 2x = 5x, אבל 3x + 2 נשאר כמו שהוא.', 'פתיחת סוגריים: כופלים את מה שבחוץ בכל אחד מהאיברים בפנים. מינוס לפני סוגריים הופך את כל הסימנים!'],
    g7_eq1: ['משוואה היא כמו מאזניים ⚖️ — מה שעושים לצד אחד, עושים גם לצד השני.', 'כשמעבירים איבר לצד השני — הסימן שלו מתהפך.', 'בסוף תמיד בודקים: מציבים את התשובה במשוואה המקורית.'],
    g7_pow: ['חזקה = כפל חוזר: 2³ = 2 × 2 × 2 = 8 (לא 6!).', 'כל מספר (חוץ מ-0) בחזקת 0 שווה 1. ו-(−2)² = 4 אבל −2² = −4.'],
    g7_word: ['מסמנים את מה שלא יודעים ב-x, כותבים משוואה לפי הסיפור, ופותרים.', 'בסוף בודקים שהתשובה הגיונית בסיפור (למשל, אין −3 ילדים).'],
    g8_eqpar: ['קודם פותחים סוגריים, אחר כך מכנסים איברים דומים, ורק אז מבודדים את x.', 'במשוואה עם שברים: כופלים את כל המשוואה במכנה המשותף — והשברים נעלמים!'],
    g8_lin: ['בפונקציה y = mx + b: m הוא השיפוע (כמה עולים בכל צעד ימינה), b הוא נקודת החיתוך עם ציר y.', 'שיפוע בין שתי נקודות: m = (y₂ − y₁) ÷ (x₂ − x₁).'],
    g8_sys: ['שיטת ההצבה: מבודדים משתנה באחת המשוואות ומציבים בשנייה.', 'שיטת החיסור: מסדרים כך שמקדם של משתנה אחד יהיה שווה, ומחסרים את המשוואות.'],
    g8_pyth: ['פיתגורס עובד רק במשולש ישר-זווית: a² + b² = c², כש-c הוא היתר (מול הזווית הישרה).', 'היתר הוא תמיד הצלע הכי ארוכה. מחפשים ניצב? c² − a² = b².'],
    g8_sqrt: ['√ שואל: איזה מספר כפול עצמו נותן את זה? √49 = 7 כי 7 × 7 = 49.', 'כדאי לזכור ריבועים: 11² = 121, 12² = 144, 13² = 169, 15² = 225.'],
    g8_ineq: ['באי-שוויון פותרים כמו במשוואה — אבל כשכופלים או מחלקים במספר שלילי, הופכים את כיוון הסימן!'],
    g9_expand: ['(a + b)² = a² + 2ab + b² — לא לשכוח את האיבר האמצעי 2ab!', '(a + b)(a − b) = a² − b².'],
    g9_factor: ['קודם מחפשים גורם משותף להוציא מחוץ לסוגריים.', 'ל-x² + bx + c מחפשים שני מספרים שהמכפלה שלהם c והסכום שלהם b.'],
    g9_quad: ['נוסחת השורשים: x = (−b ± √(b² − 4ac)) ÷ 2a. קודם מסדרים את המשוואה כך שבצד אחד יהיה 0.', 'הדיסקרימיננטה b² − 4ac: חיובית — 2 פתרונות, אפס — פתרון אחד, שלילית — אין פתרון.'],
    g9_parab: ['קודקוד הפרבולה: x = −b ÷ 2a. מציבים כדי למצוא את y.', 'a חיובי — הפרבולה "מחייכת" 🙂 (מינימום). a שלילי — "עצובה" 🙁 (מקסימום).'],
    g9_powlaws: ['בכפל חזקות עם אותו בסיס — מחברים מעריכים: a³ · a⁴ = a⁷.', 'בחילוק — מחסרים מעריכים. חזקה של חזקה — כופלים: (a²)³ = a⁶.', 'חזקה שלילית = אחד חלקי: 2⁻³ = 1/8.'],
    u10_func: ['f(3) אומר: מציבים 3 במקום כל x. עם מספרים שליליים — תמיד בסוגריים!', 'בהרכבה f(g(x)) מחשבים קודם את הפנימית g, ואת התוצאה מכניסים ל-f.'],
    u5_seqA: ['בסדרה חשבונית: aₙ = a₁ + (n − 1)d.', 'סכום: Sₙ = n(a₁ + aₙ) ÷ 2 — ממוצע של הראשון והאחרון, כפול כמות האיברים.'],
    u10_righttrig: ['SOH-CAH-TOA: sin = מול ÷ יתר, cos = ליד ÷ יתר, tan = מול ÷ ליד.', 'כדאי לזכור: sin 30° = ½, cos 60° = ½, tan 45° = 1.'],
    u10_cos: ['משפט הקוסינוסים: a² = b² + c² − 2bc · cos α. כש-α = 90° זה בדיוק פיתגורס!', 'cos 60° = ½ ו-cos 120° = −½ — בזווית קהה המינוס הופך לפלוס.'],
    u5_anal: ['מרחק בין נקודות: √((x₂ − x₁)² + (y₂ − y₁)²). אמצע קטע: ממוצע ה-x-ים וממוצע ה-y-ים.', 'ישרים מקבילים — אותו שיפוע. ישרים מאונכים — מכפלת השיפועים היא −1.'],
    u5_seqG: ['בסדרה הנדסית: aₙ = a₁ · qⁿ⁻¹ — כופלים במנה q בכל צעד.', 'סכום: Sₙ = a₁(qⁿ − 1) ÷ (q − 1).'],
    u5_exp: ['במשוואה מעריכית מביאים את שני הצדדים לאותו בסיס, ואז משווים את המעריכים: 2ˣ = 8 = 2³ ← x = 3.'],
    u5_log: ['log_a(b) = c אומר בדיוק: a בחזקת c = b. log₂ 8 = 3 כי 2³ = 8.', 'log(xy) = log x + log y, ו-log(xⁿ) = n · log x.'],
    u5_trig: ['sin²x + cos²x = 1 תמיד!', 'במעגל היחידה: cos הוא שיעור ה-x ו-sin הוא שיעור ה-y.'],
    u11_limit: ['גבול באינסוף של מנה: מסתכלים רק על החזקות הגבוהות ביותר. חזקה שווה — מנת המקדמים. במכנה גבוהה יותר — 0.', 'קיבלת 0/0? מפרקים לגורמים, מצמצמים את הגורם הבעייתי, ורק אז מציבים.'],
    u5_deriv: ['נגזרת של xⁿ היא n · xⁿ⁻¹. נגזרת של מספר קבוע היא 0.', 'בנקודת קיצון הנגזרת שווה 0.'],
    u5_tangent: ['שיפוע המשיק = הנגזרת בנקודה. משוואת המשיק: y − y₀ = m(x − x₀).'],
    u5_integral: ['אינטגרל של xⁿ הוא xⁿ⁺¹ ÷ (n + 1). זה ההפך מנגזרת!', 'אינטגרל מסוים: F(b) − F(a) — הפונקציה הקדומה בגבול העליון פחות בגבול התחתון.'],
    u12_vec: ['חיבור וקטורים: מחברים רכיב-רכיב. כפל בסקלר: כופלים כל רכיב.', 'מכפלה סקלרית: x₁x₂ + y₁y₂ (+ z₁z₂). אם היא 0 — הווקטורים מאונכים!', 'אורך וקטור: √(x² + y²) — זה פיתגורס!'],
    u5_prob: ['הסתברות = מספר המקרים הרצויים ÷ מספר כל המקרים האפשריים.', 'הסתברות של "לא קרה" = 1 פחות ההסתברות שקרה.'],
    u5_comb: ['כשהסדר חשוב — תמורות (nPr). כשהסדר לא חשוב — צירופים (nCr).', 'n! = n × (n − 1) × ... × 1. ו-0! = 1.'],
    u5_complex: ['i² = −1. בכפל מרוכבים פותחים סוגריים כרגיל, ובסוף מחליפים i² ב-(−1).', 'הצמוד של a + bi הוא a − bi. מרוכב כפול הצמוד שלו = a² + b² (מספר ממשי).']
  };
  MQ.TIPS = TIPS;

  MQ.WORLDS = WORLDS;
  MQ.SKILLS = SKILLS;
  MQ.skillById = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
  MQ._internal = { trigKey, TRIG_NUM, TRIG_HTML };
})(typeof globalThis !== 'undefined' ? globalThis : window);
