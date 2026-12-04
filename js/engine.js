/* ============================================================
   engine.js — builds playable questions & checks answers
   ============================================================ */
(function (G) {
  'use strict';
  const MQ = G.MQ;
  const { Q, parse } = MQ;

  const showVal = (v, dec) => (dec ? v.htmlDec() : v.html());

  /* Independent cross-check: does the stored answer really satisfy the problem?
     (chk is written separately from the solution, using the original numbers) */
  function verify(raw) {
    try {
      const a = raw.ans;
      if (a.type === 'num') return typeof raw.chk !== 'function' || raw.chk([a.value.toNumber()]);
      if (a.type === 'fields') return typeof raw.chk !== 'function' || raw.chk(a.values.map((x) => x.toNumber()));
      if (a.type === 'choice') return new Set(a.choices).size === a.choices.length && (typeof raw.chkChoice !== 'function' || raw.chkChoice(0));
    } catch (e) { return false; }
    return false;
  }
  MQ.rejected = 0;   // how many generated questions failed the cross-check (should stay 0)

  /* Turn a raw generator output into a playable question */
  function build(skillId, d, R, opts) {
    opts = opts || {};
    const skill = MQ.skillById[skillId];
    let raw = null;
    for (let t = 0; t < 30; t++) {
      let r;
      try { r = skill.gen(R, d); } catch (e) { MQ.rejected++; continue; }
      if (verify(r)) { raw = r; break; }
      MQ.rejected++;
      if (typeof console !== 'undefined') console.warn('cross-check rejected a question', skillId, d, r.text, r.math);
    }
    if (!raw) raw = skill.gen(R, 1);
    const qn = Object.assign({ skill: skillId, d }, raw);
    const a = raw.ans;

    if (a.type === 'num') {
      // maybe present as multiple choice (mixing input & choice)
      const pChoice = opts.forceChoice ? 1 : opts.noChoice ? 0 : 0.3;
      if (raw.wrong && R.next() < pChoice) {
        const uniq = [];
        for (const w0 of raw.wrong) {
          let w; try { w = Q.of(w0); } catch (e) { continue; }
          if (w.eq(a.value) || uniq.some((u) => u.eq(w))) continue;
          uniq.push(w);
        }
        if (uniq.length >= 2) {
          const vals = [a.value].concat(uniq.slice(0, 3));
          const order = R.shuffle(vals.map((_, i) => i));
          qn.view = {
            type: 'choice',
            choices: order.map((i) => MQ.M(showVal(vals[i], raw.dec))),
            correct: order.indexOf(0)
          };
        }
      }
      if (!qn.view) qn.view = { type: 'num' };
    } else if (a.type === 'choice') {
      const order = R.shuffle(a.choices.map((_, i) => i));
      qn.view = { type: 'choice', choices: order.map((i) => a.choices[i]), correct: order.indexOf(a.correct), order };
    } else {
      qn.view = { type: 'fields', template: a.template, n: a.values.length };
    }
    qn.id = skillId + ':' + (raw.math || '') + raw.text + (a.choices ? a.choices.slice().sort().join('|') : '');
    return qn;
  }

  /* Re-shuffle a question's choices (used when a missed question comes back) */
  function reshuffle(qn, R) {
    if (qn.view.type !== 'choice') return qn;
    const order = R.shuffle(qn.view.choices.map((_, i) => i));
    const c2 = Object.assign({}, qn);
    c2.view = { type: 'choice', choices: order.map((i) => qn.view.choices[i]), correct: order.indexOf(qn.view.correct) };
    return c2;
  }

  /* Check an answer.
     input: number index (choice) | string (num) | array of strings (fields)
     returns {ok:true} | {ok:false} | {retry:true, msg} (input not understood — not a mistake) */
  function check(qn, input) {
    const v = qn.view;
    if (v.type === 'choice') {
      if (typeof input !== 'number') return { retry: true, msg: 'בחרו תשובה' };
      return { ok: input === v.correct };
    }
    if (v.type === 'num') {
      const p = parse(input);
      if (!p) return { retry: true, msg: 'לא הצלחתי לקרוא את התשובה. כתבו מספר כמו 12, ‎-3, ‎2.5 או שבר כמו 3/4' };
      const ok = p.value.eq(qn.ans.value);
      // typed a rounded decimal (0.33) for a fraction that has no exact decimal (1/3)?
      if (!ok && p.form === 'dec' && !qn.ans.value.isTerminating() && Math.abs(p.value.toNumber() - qn.ans.value.toNumber()) < 0.01) {
        return { retry: true, msg: 'קרוב מאוד! 👌 אבל התשובה היא שבר שאין לו מספר עשרוני מדויק — כתבו אותה כשבר (עם /)' };
      }
      if (ok && qn.ans.mode === 'simplest') {
        if (p.form === 'dec') return { retry: true, msg: 'הערך נכון 👍 אבל צריך לכתוב אותו כשבר מצומצם (עם /)' };
        if (p.form === 'frac' && !p.simplest) return { retry: true, msg: 'אפשר לצמצם עוד! נסו לצמצם עד הסוף' };
      }
      return { ok };
    }
    // fields
    const arr = Array.isArray(input) ? input : [];
    const vals = [];
    for (let i = 0; i < qn.ans.values.length; i++) {
      const p = parse(arr[i] === undefined ? '' : arr[i]);
      if (!p) return { retry: true, msg: 'צריך למלא את כל התיבות במספרים' };
      vals.push(p.value);
    }
    const target = qn.ans.values;
    if (!qn.ans.unordered) return { ok: vals.every((x, i) => x.eq(target[i])) };
    const left = target.slice();
    for (const x of vals) {
      const k = left.findIndex((t) => t.eq(x));
      if (k < 0) return { ok: false };
      left.splice(k, 1);
    }
    return { ok: true };
  }

  /* html of the correct answer */
  function answerHtml(qn) {
    const v = qn.view;
    if (v.type === 'choice') return v.choices[v.correct];
    if (v.type === 'num') return MQ.M(showVal(qn.ans.value, qn.dec));
    // fill the template, tidying "+ −6" → "− 6" and "1i"/"1x" → "i"/"x"
    let t = qn.ans.template;
    qn.ans.values.forEach((x, i) => {
      const ph = '[' + i + ']';
      const at = t.indexOf(ph);
      const after = t.charAt(at + ph.length);
      const letter = /[a-zA-Z]/.test(after);
      const plusBefore = t.slice(Math.max(0, at - 2), at) === '+ ';
      let body = x.abs().html();
      if (letter && x.abs().eq(1)) body = '';
      if (plusBefore) {
        t = t.slice(0, at - 2) + (x.sign() < 0 ? '− ' : '+ ') + '<b>' + body + '</b>' + t.slice(at + ph.length);
      } else {
        const lead = (x.sign() < 0 ? '−' : '') + body;
        t = t.replace(ph, '<b>' + (letter && x.abs().eq(1) ? lead : x.html()) + '</b>');
      }
    });
    return MQ.M(t);
  }

  MQ.build = build;
  MQ.verify = verify;
  MQ.check = check;
  MQ.reshuffle = reshuffle;
  MQ.answerHtml = answerHtml;
  MQ.diffForLevel = (lvl) => (lvl <= 1 ? 1 : lvl <= 3 ? 2 : 3);
})(typeof globalThis !== 'undefined' ? globalThis : window);
