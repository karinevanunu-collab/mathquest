/* ============================================================
   ui.js — screens, lesson flow, effects
   ============================================================ */
(function () {
  'use strict';
  const MQ = window.MQ;
  const GM = MQ.game;
  const S = () => GM.S;
  const app = document.getElementById('app');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rng = MQ.makeRng((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  const worldOf = (id) => MQ.WORLDS.find((w) => w.id === id);

  let tab = 'home';
  let session = null;   // active lesson / test
  let keyHandler = null;

  /* ===================== sound ===================== */
  let actx = null;
  function tone(freqs, dur, type, vol) {
    if (!S().sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime;
      freqs.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        const st = t0 + i * dur * 0.8;
        g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(vol || 0.18, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
        o.connect(g); g.connect(actx.destination); o.start(st); o.stop(st + dur + 0.02);
      });
    } catch (e) { /* no audio */ }
  }
  const sfx = {
    ok: () => tone([660, 880], 0.12, 'triangle'),
    bad: () => tone([220, 180], 0.16, 'sawtooth', 0.08),
    tap: () => tone([520], 0.04, 'sine', 0.06),
    win: () => tone([523, 659, 784, 1046], 0.14, 'triangle'),
    combo: () => tone([784, 988, 1175], 0.09, 'square', 0.07)
  };

  /* ===================== effects ===================== */
  function confetti(n) {
    const colors = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#06b6d4'];
    for (let i = 0; i < (n || 70); i++) {
      const c = document.createElement('div'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % colors.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.8 + 's'; c.style.animationDelay = Math.random() * 0.4 + 's';
      c.style.transform = 'rotate(' + Math.random() * 360 + 'deg)';
      document.body.appendChild(c); setTimeout(() => c.remove(), 4000);
    }
  }
  function floatText(txt, el) {
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
    const f = document.createElement('div'); f.className = 'float-xp'; f.textContent = txt;
    f.style.left = r.left + r.width / 2 - 30 + 'px'; f.style.top = r.top - 10 + 'px';
    document.body.appendChild(f); setTimeout(() => f.remove(), 1000);
  }
  /* particles flying out from a point (sparkles / fireworks) */
  function burst(x, y, n, dist, emojis) {
    const colors = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#06b6d4', '#fde047'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('div');
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
      const d = dist * (0.55 + Math.random() * 0.6);
      p.className = 'spark' + (emojis ? ' emo' : '');
      if (emojis) p.textContent = emojis[i % emojis.length];
      else { p.style.background = colors[i % colors.length]; const sz = 6 + Math.random() * 6; p.style.width = p.style.height = sz + 'px'; }
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.setProperty('--dx', Math.cos(ang) * d + 'px'); p.style.setProperty('--dy', Math.sin(ang) * d + 'px');
      p.style.animationDuration = 0.7 + Math.random() * 0.5 + 's';
      document.body.appendChild(p); setTimeout(() => p.remove(), 1400);
    }
  }
  /* ocean theme: a rush of bubbles from the bottom */
  function bubbleUp(n) {
    for (let i = 0; i < n; i++) {
      const b = document.createElement('b'); b.className = 'oc-bub rush';
      const s = 8 + Math.random() * 22;
      b.style.left = Math.random() * 100 + 'vw'; b.style.width = b.style.height = s + 'px';
      b.style.animationDuration = 1.6 + Math.random() * 1.4 + 's, ' + (1 + Math.random()) + 's'; b.style.animationDelay = Math.random() * 0.4 + 's, 0s';
      document.body.appendChild(b); setTimeout(() => b.remove(), 3600);
    }
  }
  /* sunset: sparks rising · forest: leaves raining down */
  function themeRush(n, dir, emojis) {
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span'); e.className = 'th-rush ' + dir;
      e.textContent = emojis[i % emojis.length];
      e.style.left = Math.random() * 96 + 'vw'; e.style.fontSize = 18 + Math.random() * 18 + 'px';
      e.style.animationDuration = (dir === 'up' ? 1.6 : 2.6) + Math.random() * 1.4 + 's'; e.style.animationDelay = Math.random() * 0.5 + 's';
      document.body.appendChild(e); setTimeout(() => e.remove(), 5000);
    }
  }
  function fireworks(count) {
    for (let k = 0; k < count; k++) {
      setTimeout(() => {
        const x = innerWidth * (0.15 + Math.random() * 0.7), y = innerHeight * (0.12 + Math.random() * 0.3);
        burst(x, y, 26, 90 + Math.random() * 50);
        tone([1200 + Math.random() * 600], 0.05, 'sine', 0.05);
      }, k * 260);
    }
  }
  function banner(html, cls) {
    const old = document.querySelector('.combo-banner'); if (old) old.remove();
    const b = document.createElement('div'); b.className = 'combo-banner ' + (cls || ''); b.innerHTML = html;
    document.body.appendChild(b); setTimeout(() => b.remove(), 1700);
  }
  /* combo → celebration tier: 0 = correct, 1 = combo 3+, 2 = combo 6+, 3 = combo 10+ */
  const cheerTier = (c) => (c >= 10 ? 3 : c >= 6 ? 2 : c >= 3 ? 1 : 0);
  /* pick from a list without repeating the previous pick */
  const lastPick = {};
  function pickNew(key, list) {
    let i; do { i = Math.floor(Math.random() * list.length); } while (list.length > 1 && i === lastPick[key]);
    lastPick[key] = i; return list[i];
  }

  /* ---------- party sounds (synthesized, no files) ---------- */
  function audio() {
    if (!S().sound) return null;
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; } catch (e) { return null; }
  }
  function osc(a, f, t0, dur, type, vol, f2) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  /* ---------- 🎶 background music: a soft tune made on the fly, different for every season / world ---------- */
  const MUSIC_PRESETS = {
    light: { root: 262, scale: [0, 2, 4, 7, 9], beat: 0.42, wave: 'triangle' },
    dark: { root: 220, scale: [0, 3, 5, 7, 10], beat: 0.5, wave: 'sine' },
    ocean: { root: 196, scale: [0, 2, 4, 7, 9], beat: 0.55, wave: 'sine' },
    sunset: { root: 247, scale: [0, 2, 4, 7, 11], beat: 0.5, wave: 'sine' },
    forest: { root: 294, scale: [0, 2, 5, 7, 9], beat: 0.45, wave: 'triangle' },
    winter: { root: 330, scale: [0, 3, 5, 7, 10], beat: 0.5, wave: 'sine' },
    spring: { root: 349, scale: [0, 2, 4, 7, 9], beat: 0.36, wave: 'triangle' },
    summer: { root: 294, scale: [0, 2, 4, 5, 7, 9], beat: 0.32, wave: 'triangle' },
    autumn: { root: 220, scale: [0, 2, 3, 7, 8], beat: 0.5, wave: 'triangle' }
  };
  let music = null;
  const musicWanted = () => S().sound && S().music !== false;
  function musicPreset() {
    const th = (S().theme || 'theme_light').replace('theme_', '');
    const P = Object.assign({}, MUSIC_PRESETS[th] || MUSIC_PRESETS.light);
    if (th === 'light') { // the classic look: every world has its own key
      const cur = MQ.skillById[GM.currentSkill()]; const wi = cur ? Math.max(0, MQ.WORLDS.findIndex((w) => w.id === cur.world)) : 0;
      P.root = 220 * Math.pow(2, ((wi * 5) % 12) / 12);
    }
    return P;
  }
  function musicNote(f, t0, dur, vol, wave) {
    const a = music.a, o = a.createOscillator(), g = a.createGain();
    o.type = wave; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(music.g); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function musicTick() {
    if (!music) return;
    if (!musicWanted()) return musicStop();
    const a = music.a;
    music.g.gain.setTargetAtTime(document.hidden ? 0 : (session || L) ? 0.35 : 0.75, a.currentTime, 0.4);
    if (document.hidden) { music.next = a.currentTime + 0.2; return; }
    const P = musicPreset(), sc = P.scale;
    while (music.next < a.currentTime + 0.7) {
      const t = music.next, k = music.step;
      // a gentle random walk over the scale, resting now and then
      music.pos = Math.max(0, Math.min(sc.length * 2 - 1, (music.pos || 4) + [-1, 1, 1, -1, 2, -2, 0][Math.floor(Math.random() * 7)]));
      const deg = music.pos, f = P.root * Math.pow(2, (sc[deg % sc.length] + 12 * Math.floor(deg / sc.length)) / 12);
      if (k % 8 !== 7 && Math.random() > 0.12) musicNote(f, t, P.beat * 1.6, 0.03, P.wave);
      if (k % 4 === 0) musicNote(P.root / 2 * Math.pow(2, sc[[0, 3, 4, 0][(k / 4) % 4] % sc.length] / 12), t, P.beat * 3.8, 0.028, 'sine');
      music.next += P.beat; music.step++;
    }
  }
  function musicStart() {
    if (music || !musicWanted()) return;
    const a = audio(); if (!a) return;
    const g = a.createGain(); g.gain.value = 0; g.connect(a.destination);
    music = { a, g, next: a.currentTime + 0.3, step: 0, pos: 4, timer: setInterval(musicTick, 200) };
  }
  function musicStop() {
    if (!music) return;
    clearInterval(music.timer);
    const { a, g } = music; g.gain.setTargetAtTime(0, a.currentTime, 0.2); setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignore */ } }, 900);
    music = null;
  }
  // browsers only allow sound after the first tap
  document.addEventListener('pointerdown', () => { if (musicWanted()) musicStart(); }, { passive: true });

  function noise(a, t0, dur, vol, freq) {
    const len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 1800; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t0);
  }
  // each jingle: (audio, start time, pitch factor)
  const JINGLES = [
    (a, t, k) => [523, 659, 784, 1046].forEach((f, i) => osc(a, f * k, t + i * 0.065, 0.16, 'triangle', 0.2)),                 // arpeggio
    (a, t, k) => { osc(a, 988 * k, t, 0.08, 'square', 0.07); osc(a, 1319 * k, t + 0.08, 0.3, 'square', 0.07); },               // coin
    (a, t, k) => { osc(a, 300 * k, t, 0.3, 'square', 0.05, 1200 * k); osc(a, 600 * k, t, 0.3, 'triangle', 0.12, 2400 * k); },   // power-up
    (a, t, k) => { [523, 659, 784].forEach((f) => osc(a, f * k, t, 0.35, 'triangle', 0.12)); osc(a, 1046 * k, t + 0.12, 0.35, 'sine', 0.12); }, // chord
    (a, t, k) => [784, 659, 784, 1046, 1318].forEach((f, i) => osc(a, f * k, t + i * 0.055, 0.1, 'square', 0.05)),             // 8-bit trill
    (a, t, k) => { noise(a, t, 0.08, 0.5, 2500); [659, 831, 988].forEach((f) => osc(a, f * k, t + 0.04, 0.3, 'sawtooth', 0.035)); osc(a, 1318 * k, t + 0.16, 0.3, 'triangle', 0.12); }, // clap + stab
    (a, t, k) => { osc(a, 1568 * k, t, 0.12, 'sine', 0.15, 2093 * k); osc(a, 2093 * k, t + 0.1, 0.25, 'sine', 0.12, 3136 * k); }  // bloop-bling
  ];
  function partySound(combo, t) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + 0.01;
    const k = Math.pow(2, Math.min(combo - 1, 12) / 12);           // a little higher with every combo step
    pickNew('jingle', JINGLES)(a, t0, k);
    if (t >= 1) for (let i = 0; i < 5; i++) osc(a, 1800 + Math.random() * 1600, t0 + 0.3 + i * 0.045, 0.08, 'sine', 0.05);   // sparkle tail
    if (t >= 2) { noise(a, t0, 0.12, 0.6, 120); noise(a, t0 + 0.22, 0.12, 0.6, 120); [523, 659, 784, 1046].forEach((f) => osc(a, f * k, t0 + 0.32, 0.5, 'triangle', 0.09)); } // drum hits + chord
    if (t >= 3) { osc(a, 200, t0 + 0.45, 0.45, 'sawtooth', 0.04, 2400); [1046, 1318, 1568, 2093].forEach((f, i) => osc(a, f, t0 + 0.7 + i * 0.08, 0.25, 'square', 0.05)); }  // rocket + fanfare
  }

  /* ---------- the big combo pop ---------- */
  const PI_MOVES = ['mv-jump', 'mv-flip', 'mv-spin', 'mv-dance', 'mv-rocket', 'mv-boing', 'mv-wobble'];
  const PI_MOODS = [['happy', 'wink', 'laugh'], ['wow', 'star', 'laugh', 'wink'], ['star', 'love', 'cool', 'laugh'], ['cool', 'star', 'love']];
  const BOOM_WORDS = [['יש!', 'נכון!', 'בול!', 'מעולה!', 'בדיוק!', 'אחלה!'], ['על גל!', 'בתנופה!', 'קומבו!', 'אלוף!', 'וואו!'], ['בוער!', 'מטורף!', 'גאון!', 'פצצה!', 'אש!'], ['אגדה!', 'בלתי ניתן לעצירה!', 'היסטורי!', 'מלך המספרים!', 'סופר־נובה!']];
  const piMood = (t) => pickNew('mood' + t, PI_MOODS[t]);
  function boom(combo, mini) {
    const t = cheerTier(combo);
    const old = document.querySelector('.cboom'); if (old) old.remove();
    const b = document.createElement('div');
    b.className = 'cboom t' + t + (mini ? ' mini' : '');
    const milestone = [3, 6, 10, 15, 20, 25, 30].includes(combo) || (combo > 30 && combo % 5 === 0);
    const word = milestone ? ['', 'קומבו ' + combo + '!', 'קומבו ' + combo + '! אתה בוער!', 'קומבו ' + combo + '! בלתי ניתן לעצירה!'][t] : pickNew('word' + t, BOOM_WORDS[t]);
    b.innerHTML = '<div class="cb-rays"></div>' +
      (mini ? '' : '<div class="cb-pi ' + pickNew('move', PI_MOVES) + '">' + mascot(t >= 2 ? 120 : 100, piMood(t)) + '</div>') +
      '<div class="cb-num" dir="ltr">' + (t >= 3 ? '🚀' : '🔥') + ' x' + combo + '</div>' +
      '<div class="cb-txt">' + word + '</div>';
    document.body.appendChild(b);
    setTimeout(() => b.remove(), mini ? 1000 : 1500);
    return milestone;
  }

  function celebrate(combo, originEl) {
    const t = cheerTier(combo);
    partySound(combo, t);
    const milestone = boom(combo);
    const r = originEl ? originEl.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight * 0.6, width: 0, height: 0 };
    burst(r.left + r.width / 2, r.top + r.height / 2, 14 + t * 6, 70 + t * 20, t >= 2 ? ['⭐', '✨', '🔥'] : null);
    const th = (S().theme || '').replace('theme_', '');
    const THEME_EMO = {
      ocean: [['🐠', '🐟', '⭐'], ['🐬', '🐠'], ['🐡', '🐟', '🐚'], ['⭐', '🐠', '🐬']],
      sunset: [['☀️', '🧡', '✨'], ['🌟', '💛'], ['🌅', '⭐', '🧡'], ['✨', '💖']],
      forest: [['🍃', '🌸', '🦋'], ['🌼', '🍀'], ['🍄', '🍃', '🌷'], ['🦋', '✨', '🍀']],
      winter: [['❄️', '⛄', '✨'], ['❄️', '🧊'], ['☃️', '❄️', '⭐'], ['🐧', '❄️', '✨']],
      spring: [['🌸', '🌷', '🦋'], ['🌼', '🐝'], ['🌈', '🌸', '🌻'], ['🦋', '✨', '🌷']],
      summer: [['☀️', '🍦', '✨'], ['🌊', '🐚'], ['🏖️', '⭐', '🍉'], ['😎', '☀️', '🍦']],
      autumn: [['🍂', '🍁', '✨'], ['🎃', '🍂'], ['🍁', '🌰', '🍄'], ['🐿️', '🍂', '⭐']]
    };
    const SEASON_RUSH = { winter: ['❄️', '✨', '❄️', '⭐'], spring: ['🌸', '🌷', '🌼', '🦋'], summer: ['☀️', '✨', '🍦', '⭐'], autumn: ['🍂', '🍁', '🍂', '🌰'] };
    burst(innerWidth / 2, innerHeight * 0.3, 18 + t * 8, 120 + t * 30, THEME_EMO[th] ? pickNew('emo_' + th, THEME_EMO[th]) : pickNew('emo', [null, ['⭐', '✨'], ['🎉', '✨'], ['💥', '⭐'], null]));
    if (th === 'ocean') bubbleUp(10 + t * 8);
    else if (th === 'sunset') themeRush(8 + t * 6, 'up', ['✨', '🧡', '⭐', '💛', '🌟']);
    else if (th === 'forest') themeRush(10 + t * 7, 'down', ['🍃', '🍂', '🌸', '🍁', '🍀']);
    else if (SEASON_RUSH[th]) themeRush(10 + t * 7, th === 'summer' ? 'up' : 'down', SEASON_RUSH[th]);
    confetti(t === 0 ? 18 : t === 1 ? 45 : t === 2 ? 90 : 140);
    if (t >= 2 || milestone) { const sc = document.getElementById('lessonScreen'); if (sc) { sc.classList.remove('quake'); void sc.offsetWidth; sc.classList.add('quake'); } }
    if (t >= 3) fireworks(milestone ? 6 : 3);
    else if (milestone) fireworks(2);
  }
  /* what Pi says — gets more excited with the combo */
  const CHEERS = [
    ['נכון! כל הכבוד!', 'מצוין, ככה ממשיכים!', 'יפה מאוד!', 'בדיוק ככה!', 'מעולה! 👏', 'אחלה פתרון!', 'פתרת את זה בקלות!'],
    ['וואו, אתה בתנופה!', 'שלוש ברצף?! אלוף!', 'אתה על גל!', 'איזה ריכוז! ממשיכים!', 'אין עליך!', 'הראש שלך עובד מהר!'],
    ['אתה בוער! 🔥', 'מה זה הדבר הזה?! גאון!', 'אי אפשר לעצור אותך!', 'זה כבר ברמה של מקצוען!', 'פאי בהלם! 🤯', 'מטורף! עוד אחד!'],
    ['בלתי ניתן לעצירה!! 🚀', 'אגדה של מתמטיקה! 👑', 'זה קומבו היסטורי!', 'אני צריך משקפי שמש — אתה מסנוור! 😎', 'גאון על! איינשטיין מקנא!', 'מכונת פתרונות! 🤖']
  ];
  const cheerText = (combo) => { const t = cheerTier(combo); const list = CHEERS[t]; return list[Math.floor(Math.random() * list.length)]; };

  /* ===================== mascot "פאי" ===================== */
  /* Pi skins: same Pi, different look.  body/dark = colors or [gradient stops]; fx = extra decoration */
  const SKINS = {
    skin_classic: {},
    skin_mint: { body: '#10b981', dark: '#047857' },
    skin_sky: { body: '#38bdf8', dark: '#0369a1' },
    skin_pink: { body: '#f472b6', dark: '#be185d' },
    skin_orange: { body: '#fb923c', dark: '#c2410c' },
    skin_red: { body: '#ef4444', dark: '#991b1b' },
    skin_ninja: { body: '#1f2937', dark: '#030712', fx: 'ninja' },
    skin_ghost: { body: '#f1f5f9', dark: '#cbd5e1', fx: 'ghost', pi: '#94a3b8' },
    skin_ice: { body: ['#e0f2fe', '#7dd3fc', '#38bdf8'], dark: '#0284c7', fx: 'ice' },
    skin_snow: { body: ['#ffffff', '#e0f2fe', '#bae6fd'], dark: '#0369a1', fx: 'snow', pi: '#0284c7' },
    skin_robot: { body: ['#e5e7eb', '#9ca3af', '#6b7280'], dark: '#374151', fx: 'robot' },
    skin_fire: { body: ['#fde047', '#f97316', '#dc2626'], dark: '#991b1b', fx: 'fire' },
    skin_galaxy: { body: ['#7c3aed', '#312e81', '#0f172a'], dark: '#1e1b4b', fx: 'galaxy' },
    skin_rainbow: { body: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'], dark: '#6d28d9', fx: 'rainbow' },
    skin_gold: { body: ['#fef08a', '#facc15', '#ca8a04'], dark: '#a16207', fx: 'gold' },
    skin_creator: { body: ['#16a34a', '#14532d', '#052e16'], dark: '#022c22', fx: 'coder', pi: '#4ade80' },
    skin_hero: { body: ['#ef4444', '#dc2626', '#1d4ed8'], dark: '#1e3a8a', fx: 'hero', pi: '#1d4ed8' }
  };
  /* more skins, drawn with simple parts: back = behind the body, inside = clipped to the body, front = on the body, over = on top of the eyes */
  const twinkle = (x, y, s, c, ch, d) => '<text x="' + x + '" y="' + y + '" font-size="' + s + '" fill="' + c + '">' + ch + '<animate attributeName="opacity" values="0;1;0" dur="' + d + 's" repeatCount="indefinite"/></text>';
  const spikes = (cx, cy, R, r, n, fill) => { let p = ''; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n, rr = i % 2 ? r : R; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return '<path d="' + p + 'Z" fill="' + fill + '"/>'; };
  const flakes = (list, c) => list.map(([x, d, t]) => '<text x="' + x + '" y="0" font-size="9" fill="' + (c || '#fff') + '" stroke="#93c5fd" stroke-width=".4">❄<animate attributeName="y" values="-6;100" dur="' + t + 's" begin="-' + d + 's" repeatCount="indefinite"/></text>').join('');
  const sprinkles = (cols) => [[26, 30, 20], [38, 24, -30], [62, 24, 40], [74, 32, -10], [24, 62, 60], [76, 60, -50], [32, 78, 15], [68, 80, 80], [50, 30, 0], [44, 84, -60], [58, 86, 30]].map(([x, y, a], i) => '<rect x="' + (x - 3) + '" y="' + (y - 1) + '" width="6" height="2.4" rx="1.2" fill="' + cols[i % cols.length] + '" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>').join('');
  const PURIM_DOTS = [[4, 0, 2.6, '#facc15'], [90, 0.8, 3.1, '#22d3ee'], [14, 1.7, 2.9, '#f472b6'], [84, 2.2, 2.4, '#a3e635']].map(([x, d, t, c]) => '<rect x="' + x + '" y="0" width="5" height="3" rx="1" fill="' + c + '"><animate attributeName="y" values="-6;100" dur="' + t + 's" begin="-' + d + 's" repeatCount="indefinite"/></rect>').join('');
  Object.assign(SKINS, {
    // 🐱 animals
    skin_cat: { body: '#f59e0b', dark: '#b45309',
      back: '<path d="M20 36 L22 4 L46 22 Z" fill="#f59e0b"/><path d="M80 36 L78 4 L54 22 Z" fill="#f59e0b"/><path d="M26 28 L27 13 L39 22 Z" fill="#fda4af"/><path d="M74 28 L73 13 L61 22 Z" fill="#fda4af"/>',
      inside: '<path d="M30 20 L34 32 M42 20 L44 30 M58 20 L56 30 M70 20 L66 32" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>',
      front: '<path d="M46 56 L54 56 L50 61 Z" fill="#fb7185"/><path d="M12 56 L32 60 M12 65 L32 63 M88 56 L68 60 M88 65 L68 63" stroke="#78350f" stroke-width="1.5" stroke-linecap="round"/>' },
    skin_panda: { body: '#f8fafc', dark: '#111827', pi: '#111827',
      back: '<circle cx="25" cy="22" r="11" fill="#111827"/><circle cx="75" cy="22" r="11" fill="#111827"/>',
      front: '<ellipse cx="37" cy="47" rx="11" ry="13" fill="#111827" transform="rotate(-18 37 47)"/><ellipse cx="63" cy="47" rx="11" ry="13" fill="#111827" transform="rotate(18 63 47)"/><ellipse cx="50" cy="58" rx="4" ry="3" fill="#111827"/>' },
    skin_frog: { body: '#4ade80', dark: '#15803d',
      back: '<circle cx="33" cy="24" r="13" fill="#4ade80"/><circle cx="67" cy="24" r="13" fill="#4ade80"/>',
      inside: '<circle cx="24" cy="74" r="4" fill="#22c55e"/><circle cx="77" cy="70" r="5" fill="#22c55e"/><circle cx="70" cy="30" r="3" fill="#22c55e"/><circle cx="28" cy="30" r="2.5" fill="#22c55e"/>' },
    skin_bunny: { body: '#f5f5f4', dark: '#a8a29e', pi: '#f472b6',
      back: '<rect x="27" y="-14" width="15" height="44" rx="7.5" fill="#f5f5f4" stroke="#e7e5e4" stroke-width="2" transform="rotate(-8 34 20)"/><rect x="58" y="-14" width="15" height="44" rx="7.5" fill="#f5f5f4" stroke="#e7e5e4" stroke-width="2" transform="rotate(8 66 20)"/><rect x="31" y="-8" width="7" height="30" rx="3.5" fill="#fbcfe8" transform="rotate(-8 34 20)"/><rect x="62" y="-8" width="7" height="30" rx="3.5" fill="#fbcfe8" transform="rotate(8 66 20)"/>',
      front: '<ellipse cx="50" cy="58" rx="3.5" ry="2.5" fill="#f472b6"/>',
      over: '<rect x="45.5" y="68" width="9" height="8" rx="1.5" fill="#fff" stroke="#d6d3d1" stroke-width="1"/><path d="M50 68 L50 76" stroke="#d6d3d1" stroke-width="1"/>' },
    skin_dino: { body: '#22c55e', dark: '#166534',
      back: '<path d="M24 28 L30 10 L37 22 L43 4 L50 18 L57 4 L63 22 L70 10 L76 28 Z" fill="#facc15"/><path d="M78 78 Q100 82 99 64 Q92 76 80 70 Z" fill="#22c55e"/>',
      inside: '<circle cx="26" cy="72" r="3" fill="#16a34a"/><circle cx="34" cy="80" r="2" fill="#16a34a"/><circle cx="72" cy="30" r="2.5" fill="#16a34a"/>' },
    skin_lion: { body: '#fbbf24', dark: '#b45309',
      back: spikes(50, 52, 50, 38, 14, '#c2410c') + spikes(50, 52, 44, 34, 14, '#ea580c'),
      front: '<path d="M45 56 L55 56 L50 61 Z" fill="#7c2d12"/><path d="M14 58 L32 61 M14 65 L32 63 M86 58 L68 61 M86 65 L68 63" stroke="#7c2d12" stroke-width="1.3" stroke-linecap="round"/>' },
    skin_unicorn: { body: ['#fdf4ff', '#f5d0fe', '#e9d5ff'], dark: '#a855f7', pi: '#a855f7',
      back: '<path d="M76 22 Q98 34 86 58 Q99 70 84 90" stroke="#f472b6" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M72 20 Q92 32 82 56 Q92 66 80 84" stroke="#60a5fa" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M70 22 Q86 32 78 52" stroke="#facc15" stroke-width="4" fill="none" stroke-linecap="round"/>' + twinkle(4, 16, 10, '#f472b6', '✦', 1.7) + twinkle(6, 70, 8, '#a855f7', '✦', 2.1),
      front: '<path d="M43 22 L50 -12 L57 22 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5" stroke-linejoin="round"/><path d="M45 14 L55 10 M46.5 5 L53.5 2" stroke="#ca8a04" stroke-width="1.5"/>' },
    // 🦸 heroes & characters
    // 📮 the postman: only by inviting 5 friends
    skin_postman: { body: ['#60a5fa', '#3b82f6', '#1d4ed8'], dark: '#1e3a8a', pi: '#facc15',
      back: '<path d="M80 30 L83 70" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>' +
        '<g><rect x="-2" y="6" width="17" height="11" rx="1.5" fill="#fff" stroke="#93c5fd" stroke-width="1"/><path d="M-2 6 L6.5 13 L15 6" stroke="#ef4444" stroke-width="1.4" fill="none"/><animateTransform attributeName="transform" type="translate" values="0 6;3 -4;0 6" dur="2.4s" repeatCount="indefinite"/></g>' +
        '<g><rect x="86" y="-4" width="14" height="9" rx="1.5" fill="#fff" stroke="#93c5fd" stroke-width="1"/><path d="M86 -4 L93 2 L100 -4" stroke="#ef4444" stroke-width="1.2" fill="none"/><animateTransform attributeName="transform" type="translate" values="0 0;-3 8;0 0" dur="2.9s" repeatCount="indefinite"/></g>',
      front: '<path d="M24 27 Q24 5 50 5 Q76 5 76 27 Z" fill="#1e40af"/><rect x="24" y="21" width="52" height="6" fill="#facc15"/><path d="M22 27 Q50 34 78 27 L80 32 Q50 41 20 32 Z" fill="#172554"/>' +
        '<rect x="43" y="9" width="14" height="9" rx="1.2" fill="#fff"/><path d="M43 9 L50 15 L57 9" stroke="#1e40af" stroke-width="1.3" fill="none"/>' +
        '<rect x="64" y="70" width="30" height="22" rx="5" fill="#b45309" stroke="#78350f" stroke-width="2"/><path d="M64 78 Q79 84 94 78" stroke="#78350f" stroke-width="2" fill="none"/><circle cx="79" cy="82" r="2.2" fill="#facc15"/>' +
        '<rect x="68" y="62" width="17" height="11" rx="1" fill="#fff" stroke="#cbd5e1" stroke-width="1" transform="rotate(-12 76 67)"/><path d="M68 62 L76.5 68 L85 62" stroke="#ef4444" stroke-width="1.2" fill="none" transform="rotate(-12 76 67)"/>' },
    skin_chef: { body: '#f8fafc', dark: '#94a3b8', pi: '#ef4444',
      front: '<path d="M28 26 L28 12 Q18 4 30 -4 Q36 -14 50 -8 Q64 -14 70 -4 Q82 4 72 12 L72 26 Z" fill="#fff" stroke="#e2e8f0" stroke-width="2"/><rect x="28" y="20" width="44" height="7" fill="#f1f5f9"/>',
      over: '<path d="M36 61 Q43 56 50 61 Q57 56 64 61" stroke="#78350f" stroke-width="4" fill="none" stroke-linecap="round"/>' },
    skin_pirate: { body: '#d97706', dark: '#78350f',
      front: '<path d="M20 32 Q50 8 80 32 Z" fill="#dc2626"/><circle cx="32" cy="25" r="1.8" fill="#fff"/><circle cx="50" cy="18" r="1.8" fill="#fff"/><circle cx="67" cy="24" r="1.8" fill="#fff"/><path d="M79 30 L95 25 L91 37 Z" fill="#dc2626"/>',
      over: '<path d="M22 36 L78 56" stroke="#111827" stroke-width="2"/><ellipse cx="62" cy="47" rx="9" ry="9" fill="#111827"/>' },
    skin_detective: { body: '#b45309', dark: '#78350f',
      front: '<path d="M22 30 Q24 8 50 8 Q76 8 78 30 Z" fill="#a8a29e"/><path d="M30 14 L70 14 M26 22 L74 22" stroke="#78716c" stroke-width="2"/><path d="M14 30 L86 30 L82 35 L18 35 Z" fill="#78716c"/>' +
        '<circle cx="92" cy="26" r="8" fill="rgba(186,230,253,.55)" stroke="#44403c" stroke-width="3"/><path d="M88 33 L84 44" stroke="#44403c" stroke-width="4" stroke-linecap="round"/>' },
    skin_wizard: { body: ['#6366f1', '#4338ca', '#312e81'], dark: '#1e1b4b',
      back: '<path d="M90 42 L99 12" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>' + twinkle(92, 12, 13, '#fde047', '✦', 1.2),
      inside: '<text x="22" y="36" font-size="8" fill="#fde047">★</text><text x="72" y="32" font-size="7" fill="#fde047">★</text>',
      front: '<path d="M22 56 Q30 96 50 106 Q70 96 78 56 Q66 74 50 72 Q34 74 22 56 Z" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5"/>' },
    skin_knight: { body: ['#cbd5e1', '#94a3b8', '#64748b'], dark: '#334155',
      back: '<path d="M50 18 Q44 -8 66 -12 Q58 2 62 16 Z" fill="#dc2626"/><path d="M90 40 L97 0" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/><path d="M85 33 L97 35" stroke="#a16207" stroke-width="3.5" stroke-linecap="round"/>',
      front: '<path d="M18 40 Q18 16 50 15 Q82 16 82 40 L76 36 L24 36 Z" fill="#64748b"/><rect x="48" y="15" width="4" height="22" fill="#475569"/>' +
        '<path d="M37 70 L63 70 L63 80 Q63 91 50 96 Q37 91 37 80 Z" fill="#1d4ed8" stroke="#facc15" stroke-width="2"/><path d="M50 73 L50 92 M41 80 L59 80" stroke="#facc15" stroke-width="3"/>' },
    skin_rockstar: { body: ['#f472b6', '#db2777', '#831843'], dark: '#500724',
      back: '<text x="0" y="22" font-size="13" fill="#f472b6">♪<animate attributeName="y" values="24;2;24" dur="2s" repeatCount="indefinite"/></text><text x="86" y="14" font-size="13" fill="#a855f7">♫<animate attributeName="y" values="4;24;4" dur="2.4s" repeatCount="indefinite"/></text>',
      front: '<rect x="4" y="32" width="8" height="15" rx="4" fill="#374151"/><circle cx="8" cy="29" r="6.5" fill="#9ca3af"/><path d="M5 27 L11 27 M5 30 L11 30" stroke="#6b7280" stroke-width="1"/>' + '<path d="M24 22 L30 30 L22 30 Z" fill="#fde047"/>',
      over: '<path d="M26 40 L48 40 L46 50 Q44 54 36 54 Q28 54 27 48 Z M52 40 L74 40 L73 48 Q72 54 64 54 Q56 54 54 50 Z" fill="#111827"/><path d="M48 42 L52 42" stroke="#111827" stroke-width="2"/>' },
    skin_astro: { body: ['#f8fafc', '#e2e8f0', '#cbd5e1'], dark: '#64748b', pi: '#2563eb',
      back: '<circle cx="50" cy="52" r="47" fill="rgba(186,230,253,.28)" stroke="#e2e8f0" stroke-width="3"/>' + twinkle(2, 14, 9, '#facc15', '★', 1.5) + twinkle(88, 96, 8, '#facc15', '★', 2) + twinkle(90, 10, 7, '#38bdf8', '✦', 1.8),
      front: '<rect x="62" y="70" width="13" height="9" rx="1" fill="#ef4444"/><rect x="62" y="70" width="6" height="4.5" fill="#1d4ed8"/><path d="M62 74.5 L75 74.5" stroke="#fff" stroke-width="1"/>',
      over: '<path d="M14 36 Q22 12 44 6" stroke="#fff" stroke-width="4" fill="none" opacity=".75" stroke-linecap="round"/>' },
    // 🍕 food
    skin_melon: { body: ['#fb7185', '#f43f5e', '#e11d48'], dark: '#166534',
      back: '<rect x="12" y="16" width="76" height="80" rx="36" fill="#16a34a"/><rect x="14" y="18" width="72" height="76" rx="34" fill="#bbf7d0"/>',
      inside: [[28, 30], [44, 26], [60, 28], [74, 36], [24, 72], [34, 82], [66, 82], [78, 70]].map(([x, y]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="2" ry="3.2" fill="#1f2937"/>').join('') },
    skin_cupcake: { body: ['#fdf2f8', '#fbcfe8', '#f9a8d4'], dark: '#2563eb', pi: '#fff',
      back: '<circle cx="50" cy="12" r="8" fill="#dc2626"/><path d="M50 4 Q54 -6 60 -6" stroke="#166534" stroke-width="2" fill="none"/>',
      inside: '<rect x="0" y="72" width="100" height="30" fill="#60a5fa"/><path d="M24 72 L28 96 M36 72 L38 96 M50 72 L50 96 M64 72 L62 96 M76 72 L72 96" stroke="#3b82f6" stroke-width="2.5"/>' + sprinkles(['#facc15', '#38bdf8', '#a855f7']).replace(/y="(\d+(\.\d+)?)"/g, (m, y) => (+y > 66 ? 'y="-50"' : m)) },
    skin_pizza: { body: ['#fde68a', '#fbbf24', '#f59e0b'], dark: '#b45309',
      inside: '<path d="M16 32 Q24 18 50 18 Q76 18 84 32" stroke="#b45309" stroke-width="9" fill="none"/>' + [[28, 34, 5], [72, 32, 4.5], [24, 76, 4.5], [77, 72, 5], [62, 84, 4]].map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#dc2626"/><circle cx="' + (x - 1.5) + '" cy="' + (y - 1.5) + '" r="1" fill="#fca5a5"/>').join('') + '<circle cx="38" cy="82" r="2.5" fill="none" stroke="#1f2937" stroke-width="1.5"/><circle cx="80" cy="50" r="2.5" fill="none" stroke="#1f2937" stroke-width="1.5"/><path d="M20 50 L23 46 M76 86 L79 82" stroke="#16a34a" stroke-width="2"/>' },
    skin_donut: { body: ['#fbcfe8', '#f9a8d4', '#f472b6'], dark: '#92400e',
      inside: '<path d="M0 86 Q12 78 20 86 Q30 80 40 88 Q50 80 60 88 Q70 80 80 86 Q90 78 100 86 L100 100 L0 100 Z" fill="#d97706"/>' + sprinkles(['#facc15', '#38bdf8', '#fff', '#22c55e', '#a855f7']) },
    skin_burger: { body: ['#fcd34d', '#f59e0b', '#d97706'], dark: '#78350f',
      inside: '<path d="M0 70 Q10 64 20 70 Q30 64 40 70 Q50 64 60 70 Q70 64 80 70 Q90 64 100 70 L100 76 L0 76 Z" fill="#22c55e"/><rect x="0" y="76" width="100" height="9" fill="#78350f"/><rect x="0" y="85" width="100" height="4" fill="#facc15"/><rect x="0" y="89" width="100" height="10" fill="#fbbf24"/>' +
        [[32, 26, -20], [44, 22, 10], [58, 23, -10], [70, 28, 25], [38, 32, 40]].map(([x, y, a]) => '<ellipse cx="' + x + '" cy="' + y + '" rx="2.4" ry="1.3" fill="#fef3c7" transform="rotate(' + a + ' ' + x + ' ' + y + ')"/>').join('') },
    skin_icecream: { body: ['#fde68a', '#fbbf24', '#d97706'], dark: '#92400e', pi: '#fff',
      inside: '<path d="M10 64 L90 104 M10 84 L50 104 M30 64 L90 94 M50 64 L90 84 M70 64 L90 74 M90 64 L10 104 M70 64 L10 94 M50 64 L10 84 M30 64 L10 74" stroke="#b45309" stroke-width="1.5" opacity=".6"/>' +
        '<path d="M0 0 L100 0 L100 58 Q90 66 82 58 Q74 70 66 60 Q58 72 50 60 Q42 72 34 60 Q26 70 18 58 Q10 66 0 58 Z" fill="#a7f3d0"/>' + sprinkles(['#f472b6', '#facc15', '#38bdf8']).replace(/y="(\d+(\.\d+)?)"/g, (m, y) => (+y > 50 ? 'y="-50"' : m)),
      back: '<circle cx="50" cy="12" r="8" fill="#dc2626"/><path d="M50 4 Q54 -6 60 -6" stroke="#166534" stroke-width="2" fill="none"/>' },
    skin_sushi: { body: ['#ffffff', '#f8fafc', '#f1f5f9'], dark: '#111827', pi: '#f8fafc',
      inside: '<path d="M0 0 L100 0 L100 34 Q88 40 76 34 Q63 40 50 34 Q37 40 24 34 Q12 40 0 34 Z" fill="#fb923c"/><path d="M26 22 L32 34 M42 20 L46 34 M58 20 L56 34 M74 22 L68 34" stroke="#fff" stroke-width="2" opacity=".8"/><rect x="0" y="72" width="100" height="18" fill="#1f2937"/>',
      front: '<circle cx="26" cy="64" r="1.6" fill="#e2e8f0"/><circle cx="74" cy="62" r="1.6" fill="#e2e8f0"/>' },
    // ❄️ winter (only from the winter chest)
    skin_penguin: { body: '#1f2937', dark: '#f59e0b', pi: '#1f2937',
      back: flakes([[4, 0, 2.7], [88, 1.2, 3.2], [92, 2, 2.5]]),
      inside: '<ellipse cx="50" cy="66" rx="24" ry="30" fill="#f8fafc"/><ellipse cx="38" cy="46" rx="11" ry="12" fill="#f8fafc"/><ellipse cx="62" cy="46" rx="11" ry="12" fill="#f8fafc"/>',
      front: '<path d="M43 56 L57 56 L50 63 Z" fill="#f59e0b"/>' },
    skin_snowman: { body: ['#ffffff', '#f1f5f9', '#e2e8f0'], dark: '#94a3b8', pi: '#64748b',
      back: flakes([[4, 0, 2.6], [88, 0.9, 3], [14, 1.8, 2.8], [82, 2.4, 2.3]]),
      front: '<rect x="31" y="-6" width="38" height="28" rx="2" fill="#111827"/><rect x="31" y="12" width="38" height="5" fill="#dc2626"/><rect x="22" y="20" width="56" height="7" rx="3.5" fill="#111827"/>' +
        '<path d="M50 55 L68 58 L50 61 Z" fill="#f97316"/><circle cx="50" cy="78" r="2.6" fill="#111827"/><circle cx="50" cy="88" r="2.6" fill="#111827"/>' +
        '<path d="M18 58 L6 44 M10 50 L4 50 M10 50 L9 43 M82 58 L94 44 M90 50 L96 50 M90 50 L91 43" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>' },
    skin_polar: { body: ['#ffffff', '#f8fafc', '#e0f2fe'], dark: '#94a3b8', pi: '#38bdf8',
      back: '<circle cx="25" cy="23" r="10" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/><circle cx="75" cy="23" r="10" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/><circle cx="25" cy="23" r="5" fill="#bae6fd"/><circle cx="75" cy="23" r="5" fill="#bae6fd"/>' + flakes([[2, 0.4, 2.9], [90, 1.5, 2.6]]),
      front: '<ellipse cx="50" cy="61" rx="13" ry="10" fill="#fff" stroke="#e2e8f0" stroke-width="1.5"/><ellipse cx="50" cy="56" rx="4.5" ry="3.2" fill="#111827"/>' +
        '<path d="M20 74 Q50 84 80 74 L80 81 Q50 91 20 81 Z" fill="#0ea5e9"/><path d="M30 77 L30 86 M44 80 L44 88 M56 80 L56 88 M70 77 L70 86" stroke="#fff" stroke-width="2.5"/>' },
    skin_skater: { body: ['#a5f3fc', '#22d3ee', '#0891b2'], dark: '#0e7490', pi: '#fff',
      back: '<path d="M26 100 L46 100 M54 100 L74 100" stroke="#e2e8f0" stroke-width="3" stroke-linecap="round"/>' + twinkle(2, 96, 9, '#e0f2fe', '✦', 1.4) + twinkle(88, 94, 8, '#e0f2fe', '✦', 1.9) + flakes([[6, 0.6, 2.8], [86, 1.6, 3.1]]),
      front: '<path d="M17 44 Q15 10 50 10 Q85 10 83 44" stroke="#f472b6" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="16" cy="46" r="8" fill="#f9a8d4"/><circle cx="84" cy="46" r="8" fill="#f9a8d4"/><circle cx="14" cy="44" r="3" fill="#fff" opacity=".6"/><circle cx="82" cy="44" r="3" fill="#fff" opacity=".6"/>' },
    // 🎭 Purim (only from the Purim chest)
    skin_clown: { body: ['#fef9c3', '#fde68a', '#fcd34d'], dark: '#b45309', pi: '#dc2626',
      back: '<circle cx="12" cy="36" r="11" fill="#f97316"/><circle cx="8" cy="50" r="9" fill="#f97316"/><circle cx="88" cy="36" r="11" fill="#f97316"/><circle cx="92" cy="50" r="9" fill="#f97316"/>' + PURIM_DOTS,
      front: '<path d="M34 18 L50 -16 L66 18 Z" fill="#22d3ee"/><path d="M42 1 L58 1 L62 10 L38 10 Z" fill="#f472b6"/><circle cx="50" cy="-17" r="5" fill="#facc15"/>' +
        '<circle cx="50" cy="58" r="6.5" fill="#ef4444"/><circle cx="48" cy="56" r="2" fill="#fff" opacity=".7"/><circle cx="50" cy="84" r="3" fill="#ef4444"/><circle cx="50" cy="95" r="3" fill="#3b82f6"/>' },
    skin_king: { body: ['#a78bfa', '#7c3aed', '#5b21b6'], dark: '#4c1d95', pi: '#facc15',
      back: '<path d="M8 50 Q4 90 20 104 L80 104 Q96 90 92 50 Z" fill="#dc2626"/><path d="M10 52 Q50 64 90 52" stroke="#fff" stroke-width="6" stroke-dasharray="2 5" fill="none"/>' + PURIM_DOTS,
      front: '<path d="M26 20 L26 -4 L38 8 L50 -10 L62 8 L74 -4 L74 20 Z" fill="#facc15" stroke="#b45309" stroke-width="2"/><circle cx="50" cy="6" r="4" fill="#ef4444"/><circle cx="34" cy="13" r="2.6" fill="#22d3ee"/><circle cx="66" cy="13" r="2.6" fill="#22d3ee"/>' +
        '<path d="M34 76 Q50 98 66 76 Q58 84 50 84 Q42 84 34 76 Z" fill="#78350f"/>' },
    skin_queen: { body: ['#fbcfe8', '#f472b6', '#db2777'], dark: '#9d174d', pi: '#fff',
      back: '<path d="M12 40 Q4 80 14 100 L28 100 Q20 70 24 40 Z" fill="#78350f"/><path d="M88 40 Q96 80 86 100 L72 100 Q80 70 76 40 Z" fill="#78350f"/>' + PURIM_DOTS,
      front: '<path d="M30 20 Q30 6 36 12 L42 2 L50 12 L58 2 L64 12 Q70 6 70 20 Z" fill="#e5e7eb" stroke="#94a3b8" stroke-width="1.5"/><circle cx="50" cy="10" r="3.5" fill="#a855f7"/><circle cx="40" cy="15" r="2" fill="#38bdf8"/><circle cx="60" cy="15" r="2" fill="#38bdf8"/>' +
        '<circle cx="16" cy="62" r="3.2" fill="#facc15"/><circle cx="84" cy="62" r="3.2" fill="#facc15"/><circle cx="30" cy="64" r="5" fill="#fb7185" opacity=".55"/><circle cx="70" cy="64" r="5" fill="#fb7185" opacity=".55"/>' },
    skin_mask: { body: ['#67e8f9', '#3b82f6', '#4338ca'], dark: '#312e81', pi: '#fff',
      back: '<path d="M70 30 Q82 -6 98 -2 Q86 12 78 32 Z" fill="#f472b6"/><path d="M74 32 Q92 4 104 12 Q90 20 80 34 Z" fill="#a855f7"/>' + PURIM_DOTS,
      front: '<path d="M20 46 Q20 32 38 34 Q50 40 62 34 Q80 32 80 46 Q80 60 62 56 Q50 50 38 56 Q20 60 20 46 Z" fill="#facc15" stroke="#b45309" stroke-width="2"/><circle cx="22" cy="40" r="2" fill="#fff"/><circle cx="78" cy="40" r="2" fill="#fff"/><path d="M50 40 L50 50" stroke="#b45309" stroke-width="1.5"/>' },
    skin_hamantash: { body: ['#fde68a', '#f59e0b', '#d97706'], dark: '#92400e', pi: '#fff',
      inside: '<path d="M50 60 L76 104 L24 104 Z" fill="#4a1d3a"/><circle cx="46" cy="80" r="1.5" fill="#1f0a18"/><circle cx="54" cy="86" r="1.5" fill="#1f0a18"/><circle cx="50" cy="94" r="1.5" fill="#1f0a18"/><circle cx="42" cy="92" r="1.5" fill="#1f0a18"/><circle cx="58" cy="96" r="1.5" fill="#1f0a18"/>' +
        '<path d="M50 60 L24 104 M50 60 L76 104" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>',
      back: '<path d="M50 -8 L58 6 L42 6 Z" fill="#d97706"/>' + PURIM_DOTS }
  });
  let svgUid = 0;
  function mascot(size, mood, hat, skin) {
    hat = hat === undefined ? S().hat : hat; mood = mood || 'happy';
    const sk = SKINS[skin === undefined ? (S().skin || 'skin_classic') : skin] || {};
    const uid = 'pi' + (++svgUid);
    let defs = '';
    let bodyFill = 'var(--pri)', armColor = 'var(--pri)', darkColor = sk.dark || 'var(--pri-d)';
    if (Array.isArray(sk.body)) {
      const stops = sk.body.map((c, i) => '<stop offset="' + Math.round((i / (sk.body.length - 1)) * 100) + '%" stop-color="' + c + '"/>').join('');
      defs += '<linearGradient id="' + uid + 'g" x1="0" y1="0" x2="' + (sk.fx === 'rainbow' ? '1' : '0.3') + '" y2="1">' + stops +
        (sk.fx === 'rainbow' ? '<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="4s" repeatCount="indefinite"/>' : '') + '</linearGradient>';
      bodyFill = 'url(#' + uid + 'g)'; armColor = sk.body[Math.floor(sk.body.length / 2)];
    } else if (sk.body) { bodyFill = sk.body; armColor = sk.body; }
    // decorations drawn behind / on top of the body
    let back = '', front = '';
    if (sk.fx === 'fire') {
      back += '<g class="pi-flame"><path d="M30 26 C26 10 38 4 36 -8 C46 2 44 10 50 2 C52 -10 62 -6 60 4 C66 0 70 12 70 26 Z" fill="#f97316"/><path d="M38 26 C36 16 44 12 44 4 C50 12 52 8 54 4 C58 12 62 18 62 26 Z" fill="#fde047"/></g>';
    }
    if (sk.fx === 'robot') {
      back += '<path d="M50 20 L50 4" stroke="#6b7280" stroke-width="3"/><circle cx="50" cy="3" r="5" fill="#ef4444"><animate attributeName="opacity" values="1;.3;1" dur="1.2s" repeatCount="indefinite"/></circle>';
      front += '<circle cx="22" cy="40" r="2.5" fill="#374151"/><circle cx="78" cy="40" r="2.5" fill="#374151"/><rect x="34" y="24" width="32" height="5" rx="2.5" fill="#4b5563" opacity=".5"/>';
    }
    if (sk.fx === 'ninja') front += '<rect x="16" y="33" width="68" height="9" fill="#dc2626"/><path d="M84 36 L97 30 L94 38 L99 44 L84 41 Z" fill="#dc2626"/>';
    if (sk.fx === 'galaxy') {
      [[30, 32, 1.6], [66, 30, 1.2], [24, 70, 1.4], [74, 66, 1.8], [44, 28, 1], [58, 84, 1.2], [36, 84, 1], [80, 50, 1]].forEach(([x, y, r], i) => {
        front += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"><animate attributeName="opacity" values="1;.2;1" dur="' + (1.5 + (i % 3) * 0.6) + 's" repeatCount="indefinite"/></circle>';
      });
    }
    if (sk.fx === 'ice') front += '<path d="M24 34 L30 30 M27 28 L27 36" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/><path d="M72 76 L78 72 M75 70 L75 78" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".9"/><ellipse cx="32" cy="30" rx="9" ry="4" fill="#fff" opacity=".5" transform="rotate(-30 32 30)"/>';
    if (sk.fx === 'gold') {
      defs += '<linearGradient id="' + uid + 's" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<clipPath id="' + uid + 'c"><rect x="16" y="20" width="68" height="72" rx="32"/></clipPath>';
      front += '<g clip-path="url(#' + uid + 'c)"><rect x="-40" y="10" width="26" height="90" fill="url(#' + uid + 's)" transform="skewX(-20)"><animate attributeName="x" values="-40;130;130" keyTimes="0;.5;1" dur="2.6s" repeatCount="indefinite"/></rect></g>';
      back += '<text x="10" y="18" font-size="10" fill="#facc15">✦<animate attributeName="opacity" values="0;1;0" dur="1.8s" repeatCount="indefinite"/></text><text x="84" y="30" font-size="8" fill="#facc15">✦<animate attributeName="opacity" values="1;0;1" dur="1.4s" repeatCount="indefinite"/></text>';
    }
    let over = ''; // drawn on top of the eyes
    if (sk.fx === 'coder') {
      // falling 0/1 code rain inside the body
      defs += '<clipPath id="' + uid + 'c"><rect x="16" y="20" width="68" height="72" rx="32"/></clipPath>';
      const bits = '1011001110';
      let rain = '';
      [[24, 3.2, 0], [34, 2.4, 3], [46, 3.8, 6], [56, 2.8, 1], [68, 3.4, 4], [78, 2.6, 7]].forEach(([x, dur, sh]) => {
        let col = '';
        for (let k = -8; k <= 9; k++) col += '<text x="' + x + '" y="' + (k * 10) + '">' + bits[(k + 8 + sh) % 10] + '</text>';
        rain += '<g>' + col + '<animateTransform attributeName="transform" type="translate" values="0 0;0 100" dur="' + dur + 's" repeatCount="indefinite"/></g>';
      });
      front += '<g clip-path="url(#' + uid + 'c)" font-size="8" font-family="Consolas, monospace" font-weight="bold" fill="#4ade80" opacity=".45" text-anchor="middle">' + rain + '</g>';
      // floating code signs
      back += '<text x="2" y="14" font-size="11" font-weight="bold" fill="#22c55e" font-family="Consolas, monospace">&lt;/&gt;<animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite"/></text>' +
        '<text x="80" y="6" font-size="10" font-weight="bold" fill="#0ea5e9" font-family="Consolas, monospace">{ }<animate attributeName="opacity" values="1;0;1" dur="1.8s" repeatCount="indefinite"/></text>';
      // headphones
      front += '<path d="M17 44 Q15 8 50 8 Q85 8 83 44" stroke="#0f172a" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<rect x="8" y="36" width="13" height="20" rx="6" fill="#0f172a"/><rect x="79" y="36" width="13" height="20" rx="6" fill="#0f172a"/>' +
        '<circle cx="14.5" cy="46" r="3" fill="#4ade80"><animate attributeName="opacity" values="1;.3;1" dur="1s" repeatCount="indefinite"/></circle>' +
        '<circle cx="85.5" cy="46" r="3" fill="#4ade80"><animate attributeName="opacity" values=".3;1;.3" dur="1s" repeatCount="indefinite"/></circle>';
      // programmer glasses (see-through, so the eyes still show)
      if (hat !== 'hat_glasses' && mood !== 'cool') over += '<rect x="27" y="36" width="22" height="19" rx="6" fill="rgba(74,222,128,.18)" stroke="#e2e8f0" stroke-width="2.5"/>' +
        '<rect x="51" y="36" width="22" height="19" rx="6" fill="rgba(74,222,128,.18)" stroke="#e2e8f0" stroke-width="2.5"/><path d="M49 44 L51 44" stroke="#e2e8f0" stroke-width="2.5"/>';
    }
    if (sk.fx === 'snow') {
      // falling snowflakes, a wool beanie with a pom-pom and a striped scarf
      back += [[6, 0, 2.6], [86, 0.8, 3.1], [16, 1.6, 2.9], [78, 2.2, 2.4]].map(([x, d, t]) => '<text x="' + x + '" y="0" font-size="9" fill="#fff" stroke="#93c5fd" stroke-width=".4">❄<animate attributeName="y" values="-6;100" dur="' + t + 's" begin="-' + d + 's" repeatCount="indefinite"/></text>').join('');
      front += '<path d="M24 30 Q24 8 50 8 Q76 8 76 30 Z" fill="#ef4444"/><rect x="22" y="26" width="56" height="9" rx="4.5" fill="#fff"/>' +
        '<path d="M30 14 L30 26 M40 10 L40 26 M50 9 L50 26 M60 10 L60 26 M70 14 L70 26" stroke="#b91c1c" stroke-width="2" opacity=".5"/><circle cx="50" cy="6" r="6" fill="#fff"/>' +
        '<path d="M20 70 Q50 80 80 70 L80 78 Q50 88 20 78 Z" fill="#ef4444"/><path d="M30 73 L30 82 M42 76 L42 85 M58 76 L58 85 M70 73 L70 82" stroke="#fff" stroke-width="3"/>' +
        '<path d="M64 78 L70 96 L60 96 L58 80 Z" fill="#dc2626"/>';
    }
    if (sk.fx === 'hero') {
      // waving cape behind the body
      back += '<path fill="#b91c1c" d="M24 40 Q50 30 76 40 L94 98 Q72 92 50 98 Q28 92 6 98 Z"><animate attributeName="d" dur="1.6s" repeatCount="indefinite" values="M24 40 Q50 30 76 40 L94 98 Q72 92 50 98 Q28 92 6 98 Z;M24 40 Q50 30 76 40 L98 94 Q74 100 50 94 Q26 100 2 94 Z;M24 40 Q50 30 76 40 L94 98 Q72 92 50 98 Q28 92 6 98 Z"/></path>' +
        '<text x="0" y="16" font-size="12">⚡<animate attributeName="opacity" values="0;1;0" dur="1.6s" repeatCount="indefinite"/></text>' +
        '<text x="84" y="8" font-size="11">💥<animate attributeName="opacity" values="1;0;1" dur="1.9s" repeatCount="indefinite"/></text>';
      // hero mask (the eyes are drawn on top of it)
      front += '<rect x="22" y="35" width="56" height="21" rx="10" fill="#1e3a8a"/><path d="M22 42 L10 36 L13 44 L8 50 L22 48 Z" fill="#1e3a8a"/>';
      // yellow shield with π on the chest
      front += '<path d="M38 72 L62 72 L62 82 Q62 92 50 96 Q38 92 38 82 Z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>' +
        '<text x="50" y="89" text-anchor="middle" font-size="14" font-weight="bold" fill="#1d4ed8" font-family="Times New Roman, serif">π</text>';
    }
    // simple-part skins
    if (sk.back) back += sk.back;
    let ins = ''; // clipped to the body, drawn under the π and the face
    if (sk.inside) { defs += '<clipPath id="' + uid + 'k"><rect x="16" y="20" width="68" height="72" rx="32"/></clipPath>'; ins = '<g clip-path="url(#' + uid + 'k)">' + sk.inside + '</g>'; }
    if (sk.front) front += sk.front;
    if (sk.over) over += sk.over;
    const ghost = sk.fx === 'ghost';
    const bigGrin = '<path d="M36 62 Q50 82 64 62 Z" fill="#1f2937" stroke="#1f2937" stroke-width="2" stroke-linejoin="round"/><path d="M40 63 L60 63 L58 67 L42 67 Z" fill="#fff"/><ellipse cx="50" cy="74" rx="6" ry="3" fill="#fb7185"/>';
    const mouth = mood === 'sad' ? '<path d="M40 70 Q50 62 60 70" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : mood === 'wow' ? '<ellipse cx="50" cy="68" rx="6" ry="7" fill="#1f2937"/><ellipse cx="50" cy="71" rx="3.5" ry="3" fill="#fb7185"/>'
        : (mood === 'laugh' || mood === 'star' || mood === 'love' || mood === 'cool') ? bigGrin
          : '<path d="M38 64 Q50 77 62 64" stroke="#1f2937" stroke-width="3" fill="#fff" stroke-linecap="round"/>';
    const starAt = (cx, cy, r) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return '<path d="' + p + 'Z" fill="#fde047" stroke="#f59e0b" stroke-width="1.5" stroke-linejoin="round"/>'; };
    const heartAt = (cx, cy) => '<path d="M' + cx + ' ' + (cy + 7) + ' C' + (cx - 11) + ' ' + (cy - 1) + ' ' + (cx - 6) + ' ' + (cy - 10) + ' ' + cx + ' ' + (cy - 4) + ' C' + (cx + 6) + ' ' + (cy - 10) + ' ' + (cx + 11) + ' ' + (cy - 1) + ' ' + cx + ' ' + (cy + 7) + 'Z" fill="#f43f5e"/>';
    const moodEyes = mood === 'star' ? starAt(38, 46, 10) + starAt(62, 46, 10)
      : mood === 'love' ? heartAt(38, 46) + heartAt(62, 46)
        : mood === 'cool' ? '<path d="M24 40 L76 40 L74 46 Q72 55 62 55 Q54 55 52 46 L48 46 Q46 55 38 55 Q28 55 26 46 Z" fill="#111827"/><path d="M30 43 L38 43" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M56 43 L64 43" stroke="#fff" stroke-width="2" opacity=".7"/>'
          : mood === 'wink' ? '<ellipse cx="38" cy="46" rx="7" ry="8" fill="#fff"/><circle cx="39" cy="47" r="4" fill="#1f2937"/><circle cx="40.5" cy="45" r="1.5" fill="#fff"/><path d="M55 47 Q62 41 69 47" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'
            : mood === 'laugh' ? '<path d="M31 48 Q38 40 45 48" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M55 48 Q62 40 69 48" stroke="#1f2937" stroke-width="3" fill="none" stroke-linecap="round"/>'
              : null;
    const hats = {
      hat_party: '<path d="M38 22 L50 -6 L62 22 Z" fill="#f43f5e"/><circle cx="50" cy="-6" r="4" fill="#fde047"/><path d="M42 14 L58 14 M45 6 L55 6" stroke="#fde047" stroke-width="3"/>',
      hat_glasses: '<g><rect x="27" y="40" width="19" height="13" rx="5" fill="#111827"/><rect x="54" y="40" width="19" height="13" rx="5" fill="#111827"/><path d="M46 45 L54 45" stroke="#111827" stroke-width="3"/><path d="M30 43 L36 43" stroke="#fff" stroke-width="2" opacity=".6"/></g>',
      hat_cap: '<path d="M26 24 Q50 0 74 24 Z" fill="#2563eb"/><path d="M70 22 L90 26 L72 28 Z" fill="#1d4ed8"/><circle cx="50" cy="10" r="3" fill="#fff"/>',
      hat_grad: '<path d="M22 14 L50 2 L78 14 L50 26 Z" fill="#111827"/><rect x="38" y="16" width="24" height="10" fill="#111827"/><path d="M76 14 L78 30" stroke="#fbbf24" stroke-width="2.5"/><circle cx="78" cy="31" r="3" fill="#fbbf24"/>',
      hat_wizard: '<path d="M30 24 L54 -14 L70 24 Z" fill="#4c1d95"/><ellipse cx="50" cy="24" rx="26" ry="5" fill="#5b21b6"/><text x="47" y="12" font-size="10" fill="#fde047">★</text><text x="56" y="0" font-size="7" fill="#fde047">★</text>',
      hat_crown: '<path d="M30 22 L32 2 L41 13 L50 -2 L59 13 L68 2 L70 22 Z" fill="#fbbf24" stroke="#d97706" stroke-width="2"/><circle cx="50" cy="12" r="3" fill="#ef4444"/><circle cx="38" cy="16" r="2" fill="#3b82f6"/><circle cx="62" cy="16" r="2" fill="#22c55e"/>',
      // 🤓 Pi the teacher: round see-through glasses (the eyes still show) and a pencil behind the ear
      hat_teacher: '<g fill="rgba(255,255,255,.18)" stroke="#7c2d12" stroke-width="2.8"><circle cx="38" cy="46" r="11"/><circle cx="62" cy="46" r="11"/></g>' +
        '<path d="M49 44 Q50 41 51 44" stroke="#7c2d12" stroke-width="2.8" fill="none"/><path d="M27 44 L17 39 M73 44 L83 39" stroke="#7c2d12" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M31 40 L36 37" stroke="#fff" stroke-width="2" opacity=".7" stroke-linecap="round"/><path d="M55 40 L60 37" stroke="#fff" stroke-width="2" opacity=".7" stroke-linecap="round"/>' +
        '<g transform="rotate(-38 80 26)"><rect x="66" y="23" width="26" height="6" rx="1.5" fill="#facc15" stroke="#a16207" stroke-width="1"/><path d="M92 23 L99 26 L92 29 Z" fill="#fde68a"/><path d="M97 25.2 L99 26 L97 26.8 Z" fill="#1f2937"/><rect x="62" y="23" width="5" height="6" rx="1.5" fill="#f9a8d4"/></g>' +
        // 📏 an old-school wooden ruler in the hand — used only for pointing at the board
        '<g class="pi-ruler"><g transform="rotate(28 90 40)"><rect x="86.5" y="-10" width="8" height="54" rx="1.5" fill="#d97706" stroke="#92400e" stroke-width="1.2"/>' +
        '<path d="M86.5 -4 h3 M86.5 2 h4.5 M86.5 8 h3 M86.5 14 h4.5 M86.5 20 h3 M86.5 26 h4.5 M86.5 32 h3" stroke="#78350f" stroke-width="1"/></g></g>'
    };
    const eyes = hat === 'hat_glasses' ? '' : moodEyes ? moodEyes : '<ellipse cx="38" cy="46" rx="7" ry="8" fill="#fff"/><ellipse cx="62" cy="46" rx="7" ry="8" fill="#fff"/><circle cx="39" cy="47" r="4" fill="#1f2937"/><circle cx="63" cy="47" r="4" fill="#1f2937"/><circle cx="40.5" cy="45" r="1.5" fill="#fff"/><circle cx="64.5" cy="45" r="1.5" fill="#fff"/>';
    return '<span class="mascot' + (sk.fx ? ' fx-' + sk.fx : '') + '"><svg width="' + size + '" height="' + size + '" viewBox="0 -16 100 120" aria-label="פאי">' +
      (defs ? '<defs>' + defs + '</defs>' : '') +
      '<ellipse cx="50" cy="100" rx="28" ry="4" fill="rgba(0,0,0,.12)"/>' + back +
      '<g' + (ghost ? ' opacity=".82"' : '') + '>' +
      (ghost ? '<path d="M16 60 L16 96 L27 88 L38 96 L50 88 L62 96 L73 88 L84 96 L84 60 Z" style="fill:' + bodyFill + '"/>'
        : '<rect x="30" y="86" width="12" height="12" rx="6" style="fill:' + darkColor + '"/><rect x="58" y="86" width="12" height="12" rx="6" style="fill:' + darkColor + '"/>') +
      '<path d="M18 58 Q8 52 10 42" stroke-width="8" stroke-linecap="round" fill="none" style="stroke:' + armColor + '"/>' +
      '<path d="M82 58 Q94 50 90 38" stroke-width="8" stroke-linecap="round" fill="none" style="stroke:' + armColor + '"/>' +
      '<rect x="16" y="20" width="68" height="72" rx="32" style="fill:' + bodyFill + '"/></g>' + ins +
      (ins ? '' : '<ellipse cx="50" cy="78" rx="20" ry="11" fill="rgba(255,255,255,.28)"/>') +
      '<text x="50" y="86" text-anchor="middle" font-size="16" font-weight="bold" fill="' + (sk.pi || '#fff') + '" font-family="Times New Roman, serif">π</text>' + front +
      eyes + over + '<circle cx="28" cy="58" r="5" fill="#fb7185" opacity=".55"/><circle cx="72" cy="58" r="5" fill="#fb7185" opacity=".55"/>' + mouth +
      (hats[hat] || '') + '</svg></span>';
  }

  /* ===================== shell ===================== */
  function topbar() {
    const s = S(); const lvl = GM.playerLevel(s.xp);
    const active = s.lastDay === GM.today();
    return '<div class="topbar">' +
      '<div class="me-pi" data-a="tab" data-v="bag" title="הסקין שלי — לתיק הגב">' + mascot(46, 'happy') + '</div>' +
      '<div class="chip lvl" data-a="tab" data-v="profile" title="רמה">🎖️ ' + lvl + '</div>' +
      (GM.boostOn() ? '<div class="chip" style="color:var(--pri)">⏫ x2</div>' : '') +
      '<div class="chip gem" data-a="tab" data-v="shop">💎 ' + s.gems + '</div>' +
      '<div class="chip fire ' + (active ? '' : 'off') + '" data-a="streakInfo">🔥 ' + s.streak + '</div>' +
      '</div>';
  }
  function nav() {
    GM.ensureQuests();
    const qDot = S().quests.list.some((q) => !q.done) || GM.wheelReady();
    const items = [['home', '🏠', 'מסלול'], ['challenges', '⚡', 'אתגרים'], ['duo', '⚔️', 'קרב חברים'], ['ach', '🏆', 'הישגים'], ['shop', '🛒', 'חנות'], ['bag', '🎒', 'תיק גב'], ['profile', '👤', 'פרופיל']];
    return '<div class="nav">' + items.map(([id, e, t]) => '<button data-a="tab" data-v="' + id + '" class="' + (tab === id ? 'on' : '') + '">' + e + '<span>' + t + '</span>' + (id === 'challenges' && qDot ? '<i class="dot"></i>' : '') + '</button>').join('') + '</div>';
  }
  function applyTheme() {
    document.body.className = document.body.className.replace(/theme-\w+/g, '').trim();
    const t = S().theme.replace('theme_', ''); if (t !== 'light') document.body.classList.add('theme-' + t);
    themeScene(t);
  }

  /* ===================== living theme backgrounds ===================== */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const SCENES = {
    ocean() {
      let h = '<div class="oc-rays">' + [0, 1, 2, 3, 4].map((i) => '<i style="left:' + (8 + i * 21) + '%;animation-delay:-' + (i * 1.7).toFixed(1) + 's;width:' + (40 + (i % 3) * 25) + 'px"></i>').join('') + '</div>';
      h += '<svg class="oc-surface" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 30 Q150 0 300 30 T600 30 T900 30 T1200 30 V0 H0Z" fill="rgba(255,255,255,.55)"/></svg>';
      // bubbles
      for (let i = 0; i < 16; i++) {
        const s = rnd(6, 22).toFixed(0);
        h += '<b class="oc-bub" style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + s + 'px;height:' + s + 'px;animation-duration:' + rnd(7, 15).toFixed(1) + 's,' + rnd(2, 4).toFixed(1) + 's;animation-delay:-' + rnd(0, 15).toFixed(1) + 's,0s"></b>';
      }
      // fish (some swim left, some right)
      const fish = [['🐠', 12, 26, 0], ['🐟', 30, 34, 1], ['🐡', 55, 40, 0], ['🐬', 22, 46, 1], ['🐠', 70, 30, 1], ['🐢', 42, 60, 0], ['🐙', 82, 50, 1]];
      h += '<span class="oc-whale"><span>🐋</span></span>';
      fish.forEach(([e, top, dur, dir], i) => {
        h += '<span class="oc-fish ' + (dir ? 'to-r' : 'to-l') + '" style="top:' + top + '%;animation-duration:' + dur + 's;animation-delay:-' + (i * 7 % dur) + 's;font-size:' + (e === '🐬' || e === '🐢' ? 46 : 36) + 'px"><span>' + e + '</span></span>';
      });
      // sea floor: sand + swaying seaweed + friends
      h += '<svg class="oc-sand" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 30 Q60 10 130 26 T260 22 T400 28 V60 H0Z" fill="#fde68a"/><path d="M0 40 Q80 26 170 38 T400 36 V60 H0Z" fill="#fcd34d"/></svg>';
      [[3, 90, '#16a34a', 0], [9, 60, '#22c55e', 1], [88, 110, '#15803d', 2], [94, 70, '#4ade80', 0], [46, 55, '#16a34a', 1]].forEach(([x, hgt, c, k]) => {
        h += '<svg class="oc-weed" style="left:' + x + '%;height:' + hgt + 'px;animation-delay:-' + k + 's" viewBox="0 0 20 100" preserveAspectRatio="none"><path d="M10 100 C0 80 20 65 10 50 C0 35 20 20 10 0" stroke="' + c + '" stroke-width="6" fill="none" stroke-linecap="round"/></svg>';
      });
      h += '<span class="oc-floor" style="left:22%">🐚</span><span class="oc-floor" style="left:68%">⭐</span><span class="oc-crab">🦀</span>';
      return h;
    }
  };
  /* a row of pine trees that repeats every 600 units (so it can scroll seamlessly) */
  function pineRow(color, count, minH, maxH, seed) {
    let d = ''; let r = seed;
    const rand = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    const one = [];
    for (let i = 0; i < count; i++) { const x = (i + rand() * 0.6) * (600 / count), h = minH + rand() * (maxH - minH), w = h * 1.35; /* wide: the svg is stretched tall */ one.push([x, h, w]); }
    [0, 600].forEach((off) => one.forEach(([x, h, w]) => {
      const X = x + off, top = 100 - h;
      d += 'M' + (X - w / 2).toFixed(1) + ' 100 L' + X.toFixed(1) + ' ' + top.toFixed(1) + ' L' + (X + w / 2).toFixed(1) + ' 100 Z ';
      d += 'M' + (X - w * 0.38).toFixed(1) + ' ' + (top + h * 0.55).toFixed(1) + ' L' + X.toFixed(1) + ' ' + (top + h * 0.12).toFixed(1) + ' L' + (X + w * 0.38).toFixed(1) + ' ' + (top + h * 0.55).toFixed(1) + ' Z ';
    }));
    return '<path d="' + d + '" fill="' + color + '"/><rect x="0" y="96" width="1200" height="4" fill="' + color + '"/>';
  }
  SCENES.sunset = function () {
    let h = '';
    for (let i = 0; i < 26; i++) h += '<i class="ss-star" style="left:' + rnd(0, 100).toFixed(1) + '%;top:' + rnd(1, 30).toFixed(1) + '%;animation-delay:-' + rnd(0, 3).toFixed(1) + 's;animation-duration:' + rnd(2, 4).toFixed(1) + 's"></i>';
    h += '<i class="ss-shoot"></i><div class="ss-glow"></div><div class="ss-sun"></div>';
    [[14, 120, 60], [24, 80, 45], [36, 150, 75], [46, 100, 52], [8, 70, 38]].forEach(([top, w, dur], i) => {
      h += '<i class="ss-cloud" style="top:' + top + '%;width:' + w + 'px;animation-duration:' + dur + 's;animation-delay:-' + (i * 13) + 's"></i>';
    });
    h += '<div class="ss-reflect">' + [150, 120, 96, 130, 80, 104, 60, 84, 40].map((w, i) => '<i style="width:' + w + 'px;animation-delay:-' + (i * 0.3).toFixed(1) + 's"></i>').join('') + '</div>';
    [[18, 20], [26, 26], [22, 23], [33, 31]].forEach(([top, dur], i) => {
      h += '<svg class="ss-bird" style="top:' + top + '%;animation-duration:' + dur + 's;animation-delay:-' + (i * 6) + 's" viewBox="0 0 40 20"><path d="M2 12 Q10 2 20 12 Q30 2 38 12" stroke="#2e1065" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
    });
    const palm = (cls) => '<svg class="ss-palm ' + cls + '" viewBox="0 0 140 300" preserveAspectRatio="xMinYMax meet"><path d="M30 300 C40 220 50 120 72 44" stroke="#1a0420" stroke-width="12" fill="none" stroke-linecap="round"/>' +
      '<g class="leaves" fill="#1a0420"><path d="M72 40 C40 20 10 30 0 60 C25 40 50 40 72 44Z"/><path d="M72 40 C100 10 130 20 140 50 C115 32 95 36 72 44Z"/><path d="M72 40 C60 0 30 -6 14 10 C40 6 58 20 72 44Z"/><path d="M72 40 C90 0 120 -4 132 14 C106 8 88 22 72 44Z"/><path d="M72 42 C70 70 54 96 40 104 C52 80 60 64 72 44Z"/></g></svg>';
    h += palm('l') + palm('r');
    return h;
  };
  SCENES.forest = function () {
    let h = '<div class="fo-rays">' + [0, 1, 2, 3].map((i) => '<i style="left:' + (10 + i * 25) + '%;width:' + (50 + (i % 2) * 30) + 'px;animation-delay:-' + (i * 2) + 's;transform:rotate(-14deg)"></i>').join('') + '</div>';
    h += '<svg class="fo-trees far" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#5fbf7f', 14, 50, 90, 7) + '</svg>';
    h += '<svg class="fo-trees mid" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#1f8a4c', 9, 60, 98, 31) + '</svg>';
    for (let i = 0; i < 16; i++) h += '<i class="fo-fly" style="left:' + rnd(2, 96).toFixed(1) + '%;top:' + rnd(35, 92).toFixed(1) + '%;animation-duration:' + rnd(6, 11).toFixed(1) + 's,' + rnd(1.6, 3.2).toFixed(1) + 's;animation-delay:-' + rnd(0, 8).toFixed(1) + 's,-' + rnd(0, 3).toFixed(1) + 's"></i>';
    h += '<svg class="fo-trees near" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#0b3b20', 7, 55, 95, 59) + '</svg>';
    const leaves = ['🍃', '🍂', '🍁', '🍃', '🌸', '🍂', '🍃', '🍁', '🍃'];
    leaves.forEach((e, i) => { h += '<span class="fo-leaf" style="left:' + (4 + i * 11) + '%;animation-duration:' + rnd(11, 19).toFixed(1) + 's;animation-delay:-' + rnd(0, 18).toFixed(1) + 's">' + e + '</span>'; });
    [[30, 24], [52, 32]].forEach(([top, dur], i) => { h += '<span class="fo-bfly" style="top:' + top + '%;animation-duration:' + dur + 's;animation-delay:-' + (i * 11) + 's"><span>🦋</span></span>'; });
    h += '<span class="fo-ground" style="left:12%">🍄</span><span class="fo-ground" style="left:40%">🌼</span><span class="fo-ground" style="left:74%">🍄</span><span class="fo-ground" style="left:88%">🌷</span>';
    h += '<span class="fo-bunny"><span>🐇</span></span>';
    return h;
  };

  /* ---- the four seasons ---- */
  const fallers = (list, cls) => list.map((e, i) => '<span class="' + cls + '" style="left:' + (2 + (i * 97 / list.length)).toFixed(1) + '%;animation-duration:' + rnd(10, 18).toFixed(1) + 's;animation-delay:-' + rnd(0, 18).toFixed(1) + 's">' + e + '</span>').join('');
  const clouds = (rows) => rows.map(([top, w, dur], i) => '<i class="ss-cloud se-cloud" style="top:' + top + '%;width:' + w + 'px;animation-duration:' + dur + 's;animation-delay:-' + (i * 15) + 's"></i>').join('');
  const walker = (e, dur) => '<span class="se-walk" style="animation-duration:' + dur + 's"><span>' + e + '</span></span>';
  const ground = (items) => items.map(([e, x]) => '<span class="fo-ground" style="left:' + x + '%">' + e + '</span>').join('');
  SCENES.winter = function () {
    let h = '';
    for (let i = 0; i < 40; i++) { const s = rnd(3, 9).toFixed(1); h += '<i class="wi-snow" style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + s + 'px;height:' + s + 'px;animation-duration:' + rnd(7, 16).toFixed(1) + 's,' + rnd(2, 4).toFixed(1) + 's;animation-delay:-' + rnd(0, 16).toFixed(1) + 's,0s"></i>'; }
    h += '<svg class="fo-trees far" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#94b3d1', 14, 50, 90, 7) + '</svg>';
    h += '<svg class="fo-trees mid" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#2f5d7c', 9, 60, 98, 31) + '</svg>';
    h += '<svg class="se-hill" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 26 Q90 4 200 22 T400 18 V60 H0Z" fill="#ffffff"/><path d="M0 40 Q110 26 230 38 T400 34 V60 H0Z" fill="#e0f2fe"/></svg>';
    h += fallers(['❄️', '❄️', '❄️', '❄️', '❄️', '❄️', '❄️'], 'fo-leaf se-flake');
    h += ground([['⛄', 14], ['🎄', 74], ['🎁', 84]]) + walker('🐧', 30);
    return h;
  };
  SCENES.spring = function () {
    let h = '<div class="sp-rainbow"></div>' + clouds([[10, 120, 70], [22, 90, 55], [6, 70, 48]]);
    h += '<svg class="se-hill" style="height:26%" viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M0 40 Q100 0 210 30 T400 20 V100 H0Z" fill="#86efac"/><path d="M0 64 Q120 40 240 60 T400 54 V100 H0Z" fill="#4ade80"/></svg>';
    h += fallers(['🌸', '🌸', '🌸', '💮', '🌸', '🌸', '💮', '🌸'], 'fo-leaf se-petal');
    [[30, 24, '🦋'], [48, 30, '🐝'], [38, 36, '🦋']].forEach(([top, dur, e], i) => { h += '<span class="fo-bfly" style="top:' + top + '%;animation-duration:' + dur + 's;animation-delay:-' + (i * 9) + 's"><span>' + e + '</span></span>'; });
    h += ground([['🌷', 6], ['🌼', 20], ['🌻', 34], ['🌷', 52], ['🌸', 66], ['🌼', 80], ['🌷', 92]]) + walker('🐣', 34);
    return h;
  };
  SCENES.summer = function () {
    let h = '<div class="su-sun"><div class="su-rays"></div></div>' + clouds([[12, 110, 80], [26, 80, 60]]);
    [[16, 22], [24, 28]].forEach(([top, dur], i) => { h += '<svg class="ss-bird" style="top:' + top + '%;animation-duration:' + dur + 's;animation-delay:-' + (i * 8) + 's" viewBox="0 0 40 20"><path d="M2 12 Q10 2 20 12 Q30 2 38 12" stroke="#334155" stroke-width="3" fill="none" stroke-linecap="round"/></svg>'; });
    h += '<svg class="oc-surface su-wave" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 30 Q150 0 300 30 T600 30 T900 30 T1200 30 V60 H0Z" fill="#0ea5e9"/></svg>';
    h += '<svg class="oc-surface su-wave2" viewBox="0 0 1200 60" preserveAspectRatio="none"><path d="M0 30 Q150 10 300 30 T600 30 T900 30 T1200 30 V60 H0Z" fill="rgba(255,255,255,.55)"/></svg>';
    h += '<span class="su-boat">⛵</span>';
    h += ground([['⛱️', 10], ['🏖️', 30], ['🍦', 58], ['🐚', 72], ['🍉', 86]]) + walker('🦀', 26);
    return h;
  };
  SCENES.autumn = function () {
    let h = clouds([[10, 120, 75], [20, 90, 60]]);
    h += '<svg class="fo-trees far" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#f59e0b', 14, 50, 90, 7) + '</svg>';
    h += '<svg class="fo-trees mid" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#c2410c', 9, 60, 98, 31) + '</svg>';
    h += '<svg class="fo-trees near" viewBox="0 0 1200 100" preserveAspectRatio="none">' + pineRow('#7c2d12', 7, 55, 95, 59) + '</svg>';
    h += fallers(['🍂', '🍁', '🍂', '🍁', '🍂', '🍁', '🍂', '🍁', '🍂'], 'fo-leaf');
    h += ground([['🎃', 10], ['🍄', 30], ['🌰', 50], ['🎃', 78]]) + walker('🐿️', 22);
    return h;
  };

  function themeScene(t) {
    let fx = document.getElementById('fx');
    document.body.classList.toggle('living', !!SCENES[t]);
    if (!SCENES[t]) { if (fx) fx.remove(); return; }
    if (fx && fx.dataset.t === t) return;
    if (!fx) { fx = document.createElement('div'); fx.id = 'fx'; document.body.insertBefore(fx, document.body.firstChild); }
    fx.dataset.t = t; fx.className = 'fx-' + t; fx.innerHTML = SCENES[t]();
  }

  function render() {
    hushPi(); spokenQ = null;
    applyTheme();
    keyHandler = null;
    if (!S().onboarded) return renderOnboarding(1);
    GM.refreshStreak(); GM.ensureQuests();
    let body = '';
    if (tab === 'home') body = homeHtml();
    else if (tab === 'challenges') body = challengesHtml();
    else if (tab === 'ach') body = achHtml();
    else if (tab === 'shop') body = shopHtml();
    else if (tab === 'bag') body = bagHtml();
    else if (tab === 'duo') body = duoTabHtml();
    else body = profileHtml();
    app.innerHTML = '<div class="screen">' + topbar() + '<div class="scroll" id="scroller">' + body + '</div>' + nav() + '</div>';
    if (tab === 'home' && GM.pet().p.justHatched) { GM.pet().p.justHatched = false; GM.save(); setTimeout(petHatchParty, 400); }
    if (tab === 'duo') { const inp = document.getElementById('duoCode'); if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') act.duoJoin(); }); }
    if (tab === 'home') {
      const cur = document.querySelector('.node.current');
      if (cur && !render._scrolled) { render._scrolled = true; setTimeout(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); }
    }
  }

  /* ===================== onboarding ===================== */
  function renderOnboarding(step) {
    const s = S();
    let inner = '';
    if (step === 1) {
      inner = '<div style="text-align:center">' + mascot(150, 'happy') + '</div>' +
        '<h1 class="title" style="text-align:center">היי! אני פאי 👋</h1>' +
        '<p style="text-align:center;font-size:18px;line-height:1.6">אני אלווה אותך במסע במתמטיקה — מכיתה א\' ועד <b>5 יחידות</b>!<br>צוברים נקודות, שומרים על רצף, פותחים עולמות ואוספים פרסים.</p>' +
        '<label class="mini" style="display:block;margin:18px 0 6px;text-align:center">איך קוראים לך?</label>' +
        '<input class="input" id="nameIn" maxlength="20" value="' + esc(s.name || '') + '" placeholder="השם שלך">' +
        '<div style="height:16px"></div><button class="btn" data-a="ob2">יאללה, מתחילים!</button>';
    } else if (step === 2) {
      inner = '<div style="text-align:center">' + mascot(110, 'wow') + '</div><h1 class="title" style="text-align:center">כמה להתאמן כל יום?</h1>' +
        '<p class="mini" style="text-align:center">אפשר לשנות אחר כך בפרופיל</p>' +
        [[30, 'רגוע', '☕'], [50, 'רציני', '💪'], [100, 'אינטנסיבי', '🔥'], [200, 'מטורף', '🚀']].map(([g, t, e]) =>
          '<button class="btn ghost" style="margin-bottom:10px;display:flex;justify-content:space-between" data-a="obGoal" data-v="' + g + '"><span>' + e + ' ' + t + '</span><span>' + g + ' XP ביום</span></button>').join('');
    } else if (step === 3) {
      inner = '<div style="text-align:center">' + mascot(110, 'happy') + '</div><h1 class="title" style="text-align:center">באיזו כיתה אתה?</h1>' +
        '<p class="mini" style="text-align:center">נתחיל משם. כל הכיתות שלפני יישארו פתוחות לתרגול.</p>' +
        '<div class="grade-grid">' + MQ.WORLDS.map((w) => '<button class="btn ghost grade-btn" data-a="obGrade" data-v="' + w.id + '" style="--wc:' + w.color + '"><span>' + w.emoji + '</span>' + esc(w.name) + '</button>').join('') + '</div>';
    } else {
      const sw = worldOf(s.startWorld || 'w1') || MQ.WORLDS[0];
      inner = '<div style="text-align:center">' + mascot(120, 'happy') + '</div><h1 class="title" style="text-align:center">מאיפה מתחילים?</h1>' +
        '<p style="text-align:center;line-height:1.6">מבחן מיקום קצר יבדוק מה כבר יודעים, ויפתח את העולמות המתאימים — כדי שלא תשתעמם מדברים קלים.<br><span class="mini">5 שאלות בכל עולם. עוברים עם 4 נכונות. אפשר לעצור מתי שרוצים.</span></p>' +
        '<button class="btn" data-a="startPlacement">📝 מבחן מיקום</button><div style="height:12px"></div>' +
        '<button class="btn ghost" data-a="obSkip">' + sw.emoji + ' להתחיל מ' + esc(sw.name) + '</button>';
    }
    app.innerHTML = '<div class="screen"><div class="scroll" style="padding-bottom:30px;display:flex;flex-direction:column;justify-content:center">' + inner + '</div></div>';
    if (step === 1) {
      const inp = document.getElementById('nameIn');
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') act.ob2(); });
    }
  }

  /* ===================== home ===================== */
  const GREETINGS = ['מוכן לאתגר של היום?', 'כל תרגיל מקרב אותך ל-5 יחידות! 🚀', 'מתמטיקאים אמיתיים מתאמנים כל יום 💪', 'היום זה יום מצוין לפתור משוואות!', 'זוכר? קומבו מכפיל את הנקודות 🔥'];
  function homeHtml() {
    const s = S(); const tx = GM.todayXp(); const goal = s.dailyGoal;
    const name = s.name ? esc(s.name) : '';
    const greet = (name ? 'היי ' + name + '! ' : '') + GREETINGS[new Date().getDate() % GREETINGS.length];
    let h = '<div class="hero">' + mascot(74, 'happy') + '<div class="bubble">' + greet +
      '<div class="goal"><div class="row mini"><span class="grow">יעד יומי</span><span>' + Math.min(tx, goal) + ' / ' + goal + ' XP' + (tx >= goal ? ' ✅' : '') + '</span></div>' +
      '<div class="bar"><i style="width:' + Math.min(100, (tx / goal) * 100) + '%"></i></div></div></div></div>';
    // 🔑 a gift / secret code can be typed right here on the home screen (same box as in the profile)
    h += '<div class="card home-code"><div class="row"><span class="big-emoji">🔑</span><div class="grow"><b>יש לך קוד?</b><div class="mini">קוד מתנה או קוד סודי — כותבים כאן</div></div></div>' +
      '<div class="row" style="margin-top:8px"><input class="input grow" id="sc" maxlength="30" dir="auto" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="כתבו כאן את הקוד"><button class="btn small gold" data-a="secretOk">פתיחה</button></div>' +
      '<div class="mini" id="scMsg" style="min-height:0;margin-top:6px;color:var(--bad);font-weight:700"></div></div>';
    h += installCardHtml() + qodCardHtml() + petCardHtml() + inviteCardHtml();
    if (!s.placementDone) h += '<div class="card row"><span class="big-emoji">📝</span><div class="grow"><b>מבחן מיקום</b><div class="mini">דלג ישר לרמה שלך</div></div><button class="btn small" data-a="startPlacement">התחל</button></div>';
    const curId = GM.currentSkill();
    MQ.WORLDS.forEach((w) => {
      const open = GM.worldUnlocked(w.id);
      const prog = Math.round(GM.worldProgress(w.id) * 100);
      h += '<div class="world"><div class="world-head ' + (open ? '' : 'locked') + '" style="background:' + w.color + '" data-a="world" data-v="' + w.id + '">' +
        '<div><h2>' + w.name + '</h2><p>' + w.sub + ' · ' + prog + '%</p></div><span class="wemoji">' + (open ? w.emoji : '🔒') + '</span></div>';
      h += '<div class="path">';
      GM.skillsOf(w.id).forEach((sk, i) => {
        const st = GM.sk(sk.id); const un = GM.skillUnlocked(sk.id);
        const gold = st.lvl >= GM.MAX_LVL; const isCur = sk.id === curId;
        const p = gold ? 100 : Math.round(((st.lvl + st.prog / GM.LESSONS_PER_LVL) / GM.MAX_LVL) * 100);
        const off = Math.round(Math.sin(i * 1.15) * 70);
        h += '<div class="node-wrap" style="transform:translateX(' + off + 'px);--c:' + w.color + ';--cd:' + w.dark + ';--c2:' + w.dark + '">' +
          (isCur ? '<div class="start-tag">' + (st.lvl === 0 ? 'התחל!' : 'המשך') + '</div>' : '') +
          '<div class="nodebox ' + (isCur ? 'current' : '') + '">' + (un ? '<i class="ring ' + (gold ? 'g' : '') + '" style="--p:' + p + '%"></i>' : '') +
          '<button class="node ' + (un ? '' : 'locked ') + (gold ? 'gold ' : '') + '" data-a="skill" data-v="' + sk.id + '">' +
          (un ? sk.icon : '🔒') + (un && st.lvl > 0 ? '<span class="lvl">' + (gold ? '👑' : '⭐' + st.lvl) + '</span>' : '') + '</button></div>' +
          '<div class="node-label">' + sk.name + '</div></div>';
      });
      if (open) h += bossNodeHtml(w) + gateNodeHtml(w);
      if (open) { const P = pieInfo(w.id), full = P.done >= P.n; h += '<button class="pie-mini' + (full ? ' full' : '') + (full && !(s.pies || {})[w.id] ? ' new' : '') + '" data-a="pie" data-v="' + w.id + '">' + pieSvg(P.n, P.done, 54) + '<span>' + (full ? (((s.pies || {})[w.id]) ? '🥧 סוד π' : '🤫 סוד חדש!') : P.done + '/' + P.n) + '</span></button>'; }
      h += '</div></div>';
    });
    h += '<div style="text-align:center;padding:30px 0 10px">' + mascot(90, 'wow', 'hat_grad') + '<div class="mini">בסוף הדרך: 5 יחידות! 🎓</div></div>';
    return h;
  }

  function skillSheet(id) {
    const sk = MQ.skillById[id]; const st = GM.sk(id); const w = worldOf(sk.world); const un = GM.skillUnlocked(id);
    const gold = st.lvl >= GM.MAX_LVL;
    const acc = st.total ? Math.round((st.correct / st.total) * 100) + '%' : '—';
    let body = '<div class="row"><span style="font-size:46px">' + sk.icon + '</span><div class="grow"><h3>' + sk.name + '</h3><div class="mini">' + w.name + ' · ' + w.sub + '</div></div></div>';
    if (!un) {
      body += '<p style="margin:16px 0;line-height:1.6">🔒 הנושא נעול. ' + (GM.worldUnlocked(sk.world) ? 'סיימו את הנושא הקודם (רמה 1) כדי לפתוח אותו.' : 'העולם הזה נעול — עוברים את <b>מבחן סוף העולם</b> הקודם, או עושים <b>מבחן קפיצה</b>.') + '</p>';
      if (!GM.worldUnlocked(sk.world)) body += '<button class="btn gold" data-a="jump" data-v="' + sk.world + '">🚀 מבחן קפיצה</button>';
    } else {
      body += '<div style="margin:16px 0 6px;font-size:22px;letter-spacing:3px">' + Array.from({ length: GM.MAX_LVL }, (_, i) => (i < st.lvl ? (gold ? '👑' : '⭐') : '<span style="opacity:.25">⭐</span>')).join('') + '</div>';
      body += '<div class="mini" style="margin-bottom:6px">' + (gold ? 'רמת זהב! שולטים בנושא 🏆' : st.lvl === 0 ? 'שיעור ראשון פותח את הנושא הבא' : 'רמה ' + st.lvl + ' מתוך ' + GM.MAX_LVL + ' · עוד ' + (GM.LESSONS_PER_LVL - st.prog) + ' שיעורים לרמה הבאה') + '</div>';
      if (!gold) body += '<div class="bar purple" style="margin-bottom:12px"><i style="width:' + (st.lvl === 0 ? 0 : (st.prog / GM.LESSONS_PER_LVL) * 100) + '%"></i></div>';
      body += '<div class="grid2" style="margin-bottom:16px"><div class="stat"><span class="e">🎯</span><div><b>' + acc + '</b><small>דיוק</small></div></div><div class="stat"><span class="e">📊</span><div><b>' + ['קל', 'קל', 'בינוני', 'בינוני', 'קשה', 'קשה'][st.lvl] + '</b><small>רמת קושי</small></div></div></div>';
      body += '<button class="btn" style="background:' + w.color + ';box-shadow:0 4px 0 ' + w.dark + '" data-a="startLesson" data-v="' + id + '">' + (gold ? '🏆 תרגול זהב' : st.lvl === 0 ? '▶ התחל שיעור' : '▶ שיעור לרמה ' + (st.lvl + 1)) + '</button>';
      if (MQ.learnOf && MQ.learnOf(id)) body += '<button class="btn ghost" style="margin-top:8px" data-a="learn" data-v="' + id + '">📖 שיעור מאפס עם פאי המורה</button>';
    }
    sheet(body);
  }

  function sheet(html, center) {
    closeSheet();
    const o = document.createElement('div'); o.className = 'overlay' + (center ? ' center-modal' : ''); o.id = 'ovl';
    o.innerHTML = '<div class="sheet">' + html + '</div>';
    o.addEventListener('click', (e) => { if (e.target === o) closeSheet(); });
    document.body.appendChild(o);
  }
  function closeSheet() { const o = document.getElementById('ovl'); if (o) o.remove(); }

  /* ===================== challenges ===================== */
  function challengesHtml() {
    const s = S(); GM.ensureQuests();
    let h = '<h2 class="title">⚡ אתגרים</h2>' + examCardHtml() + leagueCardHtml() + mgCardHtml() + tmCardHtml() + qmCardHtml() + wheelCardHtml() + puzzleCardHtml();
    h += '<div class="card row"><span class="big-emoji">⚡</span><div class="grow"><h3 style="margin:0">ריצת בזק</h3><div class="mini">60 שניות · כמה שיותר תשובות נכונות<br>שיא: <b>' + s.stats.lightningBest + '</b></div></div><button class="btn small gold" data-a="lightning">יאללה!</button></div>';
    const mc = s.mistakes.length;
    h += '<div class="card row"><span class="big-emoji">💪</span><div class="grow"><h3 style="margin:0">חיזוק</h3><div class="mini">' + (mc ? 'תרגול על נושאים שטעית בהם (' + mc + ')' : 'אין טעויות לחזק — מעולה! 🎉') + '</div></div><button class="btn small" data-a="review" ' + (mc ? '' : 'disabled') + '>תרגול</button></div>';
    h += '<div class="card"><h3>🎯 משימות יומיות</h3>';
    s.quests.list.forEach((q) => {
      const info = GM.questInfo(q);
      h += '<div class="quest"><span class="e">' + (q.done ? '✅' : info.e) + '</span><div class="grow"><b style="font-size:15px">' + info.text + '</b><div class="bar ' + (q.done ? 'green' : '') + '" style="margin-top:6px"><i style="width:' + (q.p / q.n) * 100 + '%"></i></div><div class="mini" style="margin-top:3px">' + q.p + ' / ' + q.n + '</div></div><span class="price">+' + info.gems + '💎</span></div>';
    });
    h += '<div class="quest"><span class="e">' + (s.quests.chest ? '🎁' : '🧰') + '</span><div class="grow"><b>תיבת אוצר</b><div class="mini">' + (s.quests.chest ? 'נפתחה היום! חוזרים מחר למשימות חדשות' : 'השלימו את כל 3 המשימות') + '</div></div><span class="price">+40💎</span></div></div>';
    // weekly chart
    const days = []; const names = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
    for (let i = 6; i >= 0; i--) { const t = Date.now() - i * 86400000; const k = GM.today(t); days.push({ k, xp: s.history[k] || 0, n: names[new Date(t).getDay()], today: i === 0 }); }
    const mx = Math.max(s.dailyGoal, ...days.map((d) => d.xp));
    h += '<div class="card"><h3>📈 XP בשבוע האחרון</h3><div class="week">' + days.map((d) => '<div class="col ' + (d.today ? 'today' : '') + '"><b>' + (d.xp || '') + '</b><i style="height:' + Math.max(3, (d.xp / mx) * 80) + 'px"></i><span>' + d.n + '</span></div>').join('') + '</div></div>';
    return h;
  }

  /* ===================== achievements ===================== */
  function achHtml() {
    const s = S(); const got = GM.ACH.filter((a) => s.ach[a.id]).length;
    let h = '<h2 class="title">🏆 הישגים <span class="mini">' + got + ' / ' + GM.ACH.length + '</span></h2><div class="grid3">';
    GM.ACH.forEach((a) => { h += '<div class="badge ' + (s.ach[a.id] ? '' : 'no') + '"><span class="e">' + a.e + '</span><b>' + a.n + '</b><small>' + a.d + '</small><small class="price">+' + a.g + '💎</small></div>'; });
    return h + '</div>';
  }

  /* ===================== shop ===================== */
  function shopHtml() {
    const s = S();
    let h = '<h2 class="title">🛒 חנות <span class="price" style="font-size:18px">💎 ' + s.gems + '</span></h2>';
    h += '<div class="card row">' + mascot(80, 'happy') + '<div class="grow mini">מרוויחים יהלומים משיעורים, משימות יומיות, הישגים ועליית רמה. אין פה שום דבר בכסף אמיתי!</div></div>';
    const ev = GM.seasonEvent();
    if (ev) {
      const ch = GM.CHESTS.find((c) => c.event === ev.id);
      const list = GM.SKIN_INFO.filter((x) => x.event === ev.id), have = list.filter((x) => s.owned.includes(x.id)).length;
      if (ch) h += '<div class="card event-card"><div class="ev-head">' + ev.e + ' ' + ev.n + ' — לזמן מוגבל! <span class="ev-time">⏳ עוד ' + ev.daysLeft + ' ימים</span></div>' +
        '<div class="row"><span class="chest-pic">' + chestSvg(ch.id, 84) + '</span><div class="grow"><b style="font-size:18px">' + ch.n + '</b><div class="mini">הדרך <b>היחידה</b> להשיג את ' + ev.what + '! בכל תיבה יוצא סקין אחד (או יהלומים).<br>נמכרת רק ' + ev.when + ' — אחרי זה היא נעלמת!</div></div></div>' +
        '<p class="mini" style="margin:8px 0 4px">' + ev.e + ' אספת ' + have + ' מתוך ' + list.length + ' ' + ev.what + '</p><div class="skin-grid">' +
        list.map((x) => skinCard(x.id, x.n, 'רק מ' + ch.n, x.r, s.owned.includes(x.id), false)).join('') + '</div>' +
        '<button class="btn" style="margin-top:10px" data-a="openChest" data-v="' + ch.id + '" ' + (s.gems < ch.price ? 'disabled' : '') + '>' + ev.e + ' לפתוח ' + ch.n + ' (' + ch.price + '💎)</button></div>';
    }
    const soon = GM.nextEvent();
    if (soon && soon.daysTo <= 120) {
      const list = GM.SKIN_INFO.filter((x) => x.event === soon.id);
      h += '<div class="card event-card soon"><div class="ev-head">' + soon.e + ' בקרוב: ' + soon.n + '! <span class="ev-time">⏳ עוד ' + soon.daysTo + ' ימים</span></div>' +
        '<div class="mini">תיבת פורים עם ' + list.length + ' סקינים מיוחדים תגיע לחנות 3 שבועות לפני פורים 🎉 תתחיל לחסוך יהלומים!</div>' +
        '<div class="soon-row">' + list.map((x) => '<span class="soon-skin" title="' + x.n + '">' + mascot(52, 'happy', 'hat_none', x.id) + '</span>').join('') + '</div></div>';
    }
    const sections = [['consumable', 'שדרוגים'], ['chest', '🎁 תיבות הפתעה'], ['skin', '🎨 האוסף שלי — סקינים לפאי'], ['streak', '🔥 סקינים של רצף'], ['hat', 'אביזרים לפאי'], ['theme', 'ערכות צבע'], ['dance', '💃 ריקודי ניצחון (פאי רוקד אחרי שיעור מושלם)']];
    sections.forEach(([kind, title]) => {
      h += '<h3>' + title + '</h3>';
      if (kind === 'chest') { h += chestsHtml(); return; }
      if (kind === 'skin') { h += skinCollectionHtml(); return; }
      if (kind === 'streak') { h += streakSkinsHtml() + '<h3>📮 סקין של חברים</h3>' + inviteSkinHtml(); return; }
      GM.SHOP.filter((x) => x.kind === kind).forEach((x) => { h += item(x); });
    });
    function item(x) {
      let btn;
      const owned = s.owned.includes(x.id) || x.id === 'skin_classic';
      if (x.kind === 'consumable') {
        const extra = x.id === 'freeze' ? ' (יש לך ' + s.freezes + ')' : x.id === 'boost' && GM.boostOn() ? ' (פעיל עוד ' + Math.ceil((s.boostUntil - Date.now()) / 60000) + ' דק׳)' : '';
        x = Object.assign({}, x, { d: x.d + extra });
        btn = '<button class="btn small" data-a="buy" data-v="' + x.id + '" ' + (s.gems < x.price ? 'disabled' : '') + '>' + x.price + '💎</button>';
      } else if (owned) {
        btn = '<button class="in-bag" data-a="tab" data-v="bag">✔ בתיק</button>';
      } else btn = '<button class="btn small" data-a="buy" data-v="' + x.id + '" ' + (s.gems < x.price ? 'disabled' : '') + '>' + x.price + '💎</button>';
      const preview = x.kind === 'hat' ? mascot(48, 'happy', x.id) : x.kind === 'skin' ? mascot(56, 'happy', undefined, x.id) : '<span class="e">' + x.e + '</span>';
      return '<div class="shop-item">' + preview + '<div class="grow"><b>' + x.n + '</b><div class="mini">' + x.d + '</div></div>' + btn + '</div>';
    }
    return h;
  }

  /* ===================== chests & skins ===================== */
  const CHEST_LOOK = {
    chest_wood: { body: '#a16207', dark: '#713f12', band: '#78350f', lock: '#fbbf24', glow: 'rgba(251,191,36,.5)' },
    chest_silver: { body: '#94a3b8', dark: '#475569', band: '#e2e8f0', lock: '#38bdf8', glow: 'rgba(56,189,248,.6)' },
    chest_legend: { body: '#7c3aed', dark: '#4c1d95', band: '#facc15', lock: '#f43f5e', glow: 'rgba(250,204,21,.8)' },
    chest_winter: { body: '#38bdf8', dark: '#0369a1', band: '#f8fafc', lock: '#e0f2fe', glow: 'rgba(186,230,253,.8)' },
    chest_purim: { body: '#ec4899', dark: '#9d174d', band: '#facc15', lock: '#a855f7', glow: 'rgba(244,114,182,.8)' }
  };
  function chestSvg(id, size, open) {
    const c = CHEST_LOOK[id];
    const lid = open
      ? '<path d="M14 40 L86 40 L80 12 L20 12 Z" fill="' + c.dark + '" transform="rotate(-24 14 40)"/>'
      : '<path d="M12 46 Q12 22 50 20 Q88 22 88 46 Z" fill="' + c.body + '" stroke="' + c.dark + '" stroke-width="3"/><path d="M44 20 L56 20 L56 46 L44 46 Z" fill="' + c.band + '"/>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100" class="chest-svg">' +
      '<ellipse cx="50" cy="92" rx="38" ry="5" fill="rgba(0,0,0,.18)"/>' +
      '<rect x="12" y="44" width="76" height="44" rx="6" fill="' + c.body + '" stroke="' + c.dark + '" stroke-width="3"/>' +
      '<rect x="12" y="56" width="76" height="5" fill="' + c.dark + '" opacity=".35"/>' +
      '<rect x="44" y="44" width="12" height="44" fill="' + c.band + '"/>' + lid +
      (open ? '' : '<rect x="42" y="40" width="16" height="16" rx="4" fill="' + c.lock + '" stroke="' + c.dark + '" stroke-width="2"/><circle cx="50" cy="47" r="2.5" fill="' + c.dark + '"/>') +
      (id === 'chest_legend' ? '<text x="16" y="38" font-size="12">✨</text><text x="74" y="30" font-size="10">✨</text>' : '') +
      (id === 'chest_winter' ? (open ? '' : '<path d="M14 44 Q24 36 34 42 Q44 34 54 40 Q66 34 76 40 Q84 36 86 44 Z" fill="#fff"/>') + '<path d="M12 88 L18 96 M88 88 L82 96" stroke="#e0f2fe" stroke-width="3"/><text x="18" y="76" font-size="12" fill="#fff">❄</text><text x="66" y="80" font-size="10" fill="#fff">❄</text>' : '') +
      (id === 'chest_purim' ? '<circle cx="22" cy="70" r="3" fill="#facc15"/><circle cx="78" cy="78" r="3" fill="#22d3ee"/><circle cx="30" cy="82" r="2.5" fill="#a3e635"/><circle cx="70" cy="66" r="2.5" fill="#fff"/>' + (open ? '' : '<text x="8" y="36" font-size="14">🎭</text><text x="76" y="34" font-size="11">🎉</text>') : '') + '</svg>';
  }
  function oddsText(ch) {
    const total = Object.values(ch.odds).reduce((a, b) => a + b, 0);
    const chips = Object.entries(ch.odds).filter(([, v]) => v > 0).map(([r0, v]) => { const r = rarKey(r0, ch.event); return '<span class="rar" style="background:' + GM.RARITY[r].c + '">' + GM.RARITY[r].n + ' <span dir="ltr">' + Math.max(1, Math.round((v / total) * (1 - ch.gems) * 100)) + '%</span></span>'; });
    return '<div class="odds">' + chips.join('') + '<span class="rar" style="background:#06b6d4">💎 <span dir="ltr">' + Math.round(ch.gems * 100) + '%</span></span></div>' +
      'יהלומים: <span dir="ltr">' + ch.gemRange[0] + '–' + ch.gemRange[1] + '</span> 💎';
  }
  function chestsHtml() {
    const s = S();
    return GM.CHESTS.filter((ch) => !ch.event).map((ch) => '<div class="shop-item chest-item ' + ch.id + '"><span class="chest-pic">' + chestSvg(ch.id, 64) + '</span><div class="grow"><b>' + ch.n + '</b><div class="mini">' + oddsText(ch) + '</div></div>' +
      '<button class="btn small" data-a="openChest" data-v="' + ch.id + '" ' + (s.gems < ch.price ? 'disabled' : '') + '>' + ch.price + '💎</button></div>').join('') +
      '<p class="mini" style="text-align:center">סקין שכבר יש לך הופך לחצי מהערך שלו ביהלומים 💎</p>';
  }
  // event skins say which event they come from (winter / Purim)
  function rarKey(r, ev) { return r === 'event' && ev === 'purim' ? 'event_purim' : r; }
  function rarityTag(r, skinId) { const k = rarKey(r, skinId && (GM.skinInfo(skinId) || {}).event); return '<span class="rar" style="background:' + GM.RARITY[k].c + '">' + GM.RARITY[k].n + '</span>'; }
  /* skin card in the shop (bag=false): owned → "✔ בתיק"; in the backpack (bag=true): tap to wear */
  function skinCard(id, name, sub, r, owned, bag) {
    const cur = (S().skin || 'skin_classic') === id;
    const on = bag && cur;
    const act = bag ? (owned && !cur ? ' data-a="equip" data-v="' + id + '"' : '') : (owned ? ' data-a="tab" data-v="bag"' : '');
    const label = bag ? (cur ? '✓ לובש עכשיו' : 'לחצו ללבוש') : owned ? '✔ בתיק' : sub;
    return '<div class="skin-card ' + (owned ? '' : 'locked') + (on ? ' on' : '') + (!bag && owned ? ' got' : '') + '"' + act + '>' +
      '<div class="sc-pic">' + mascot(64, 'happy', bag ? undefined : 'hat_none', id) + (owned ? '' : '<span class="sc-lock">🔒</span>') + '</div>' +
      '<b>' + name + '</b>' + (r ? rarityTag(r, id) : '') + '<small>' + label + '</small></div>';
  }
  function skinCollectionHtml() {
    const s = S();
    const list = GM.SKIN_INFO.filter((x) => !x.streak && !x.secret && !x.invite);
    const have = list.filter((x) => s.owned.includes(x.id)).length;
    return '<p class="mini">אספת ' + have + ' מתוך ' + list.length + ' — הסקינים יוצאים מתיבות הפתעה! מה שיש לך מחכה ב🎒 תיק הגב.</p><div class="skin-grid">' +
      list.map((x) => skinCard(x.id, x.n, 'יוצא מתיבה', x.r, s.owned.includes(x.id), false)).join('') + '</div>';
  }
  function streakSkinsHtml() {
    const s = S();
    return '<p class="mini">אי אפשר לקנות אותם ואי אפשר לקבל אותם מתיבה — רק עם רצף ימים! (השיא שלך: ' + s.bestStreak + ' ימים)</p>' +
      GM.SKIN_INFO.filter((x) => x.streak).map((x) => {
        const owned = s.owned.includes(x.id);
        const p = Math.min(100, Math.round((s.bestStreak / x.streak) * 100));
        const btn = owned ? '<button class="in-bag" data-a="tab" data-v="bag">✔ בתיק</button>' : '<span class="mini">🔒</span>';
        return '<div class="shop-item streak-skin ' + (owned ? 'got' : '') + '">' + mascot(60, 'happy', owned ? undefined : 'hat_none', x.id) +
          '<div class="grow"><b>' + x.n + '</b> ' + rarityTag(x.r) + '<div class="mini">' + x.d + '</div>' +
          (owned ? '<div class="mini" style="color:var(--ok-d);font-weight:800">✅ הושג!</div>' : '<div class="mini">רצף של ' + x.streak + ' ימים · ' + Math.min(s.bestStreak, x.streak) + '/' + x.streak + '</div><div class="bar" style="height:10px;margin-top:4px"><i style="width:' + p + '%"></i></div>') +
          '</div>' + btn + '</div>';
      }).join('');
  }

  /* ===================== backpack ===================== */
  function bagHtml() {
    const s = S();
    const has = (id) => s.owned.includes(id);
    const curSkin = s.skin || 'skin_classic', curHat = s.hat || 'hat_none', curTheme = s.theme || 'theme_light';
    const skinName = (GM.SKIN_INFO.find((x) => x.id === curSkin) || { n: 'פאי קלאסי' }).n;
    const shopItem = (id) => GM.SHOP.find((x) => x.id === id);
    const hatName = curHat === 'hat_none' ? 'בלי אביזר' : (shopItem(curHat) || { n: '' }).n;
    const themeName = curTheme === 'theme_light' ? 'קלאסי' : (shopItem(curTheme) || { n: '' }).n;

    const skins = [{ id: 'skin_classic', n: 'פאי קלאסי', r: null }].concat(GM.SKIN_INFO.filter((x) => has(x.id)));
    const hats = [{ id: 'hat_none', n: 'בלי אביזר' }].concat(GM.SHOP.filter((x) => x.kind === 'hat' && has(x.id)));
    const themes = [{ id: 'theme_light', n: 'קלאסי', e: '☀️' }].concat(GM.SHOP.filter((x) => x.kind === 'theme' && has(x.id)));
    const allSkins = GM.SKIN_INFO.filter((x) => !x.secret || has(x.id)).length + 1, allHats = GM.SHOP.filter((x) => x.kind === 'hat').length + 1, allThemes = GM.SHOP.filter((x) => x.kind === 'theme').length + 1;

    const card = (id, cur, pic, name, extra) => '<div class="skin-card' + (cur ? ' on' : '') + '"' + (cur ? '' : ' data-a="equip" data-v="' + id + '"') + '>' +
      '<div class="sc-pic">' + pic + '</div><b>' + name + '</b>' + (extra || '') + '<small>' + (cur ? '✓ בשימוש' : 'לחצו לבחור') + '</small></div>';

    let h = '<h2 class="title">🎒 תיק הגב שלי</h2>';
    h += '<div class="card bag-hero">' + mascot(110, 'happy') +
      '<div class="grow"><b style="font-size:18px">ככה פאי נראה עכשיו</b>' +
      '<div class="mini">🎨 סקין: <b>' + skinName + '</b></div>' +
      '<div class="mini">🎩 אביזר: <b>' + hatName + '</b></div>' +
      '<div class="mini">🌈 ערכת צבע: <b>' + themeName + '</b></div></div></div>';

    h += '<h3>🎨 סקינים <span class="bag-count">' + skins.length + '/' + allSkins + '</span></h3><div class="skin-grid">' +
      skins.map((x) => skinCard(x.id, x.n, '', x.r, true, true)).join('') + '</div>';
    h += '<h3>🎩 אביזרים <span class="bag-count">' + hats.length + '/' + allHats + '</span></h3><div class="skin-grid">' +
      hats.map((x) => card(x.id, curHat === x.id, mascot(64, 'happy', x.id), x.n)).join('') + '</div>';
    h += '<h3>🌈 ערכות צבע <span class="bag-count">' + themes.length + '/' + allThemes + '</span></h3><div class="skin-grid">' +
      themes.map((x) => card(x.id, curTheme === x.id, '<span class="bag-emo">' + x.e + '</span>', x.n)).join('') + '</div>';

    const dances = [{ id: 'dance_wiggle', n: 'נענוע', e: '🎶' }].concat(GM.SHOP.filter((x) => x.kind === 'dance' && has(x.id)));
    const curDance = s.dance || 'dance_wiggle', allDances = GM.SHOP.filter((x) => x.kind === 'dance').length + 1;
    h += '<h3>💃 ריקודי ניצחון <span class="bag-count">' + dances.length + '/' + allDances + '</span></h3><p class="mini">פאי רוקד אותו אחרי שיעור מושלם 💯 · לחיצה = בחירה וצפייה</p><div class="skin-grid">' +
      dances.map((x) => '<div class="skin-card' + (curDance === x.id ? ' on' : '') + '" data-a="equip" data-v="' + x.id + '"><div class="sc-pic"><span class="bag-emo">' + x.e + '</span></div><b>' + x.n + '</b><small>' + (curDance === x.id ? '✓ בשימוש · צפייה' : 'לחצו לבחור') + '</small></div>').join('') + '</div>';
    const missing = (allSkins - skins.length) + (allHats - hats.length) + (allThemes - themes.length) + (allDances - dances.length);
    h += '<div class="card row">' + mascot(64, 'wink') + '<div class="grow mini">' +
      (missing ? 'עוד ' + missing + ' דברים מחכים לך! קונים ופותחים תיבות בחנות, וסקינים מיוחדים מקבלים מרצף ימים 🔥' : 'וואו! אספת הכל! אתה אלוף אמיתי 🏆') +
      '</div><button class="btn small" data-a="tab" data-v="shop">🛒 לחנות</button></div>';
    return h;
  }

  /* opening animation */
  function chestFx(t) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + 0.01;
    if (t === 'shake') { for (let i = 0; i < 8; i++) noise(a, t0 + i * 0.16, 0.06, 0.35 + i * 0.05, 900 + i * 120); return; }
    const big = { common: 0, rare: 1, epic: 2, legendary: 3, gems: 1, event: 2 }[t] || 0;
    noise(a, t0, 0.35, 0.5, 2500);
    [523, 659, 784, 1046, 1318, 1568].slice(0, 3 + big).forEach((f, i) => osc(a, f, t0 + 0.05 + i * 0.08, 0.35, 'triangle', 0.13));
    if (big >= 2) [1046, 1318, 1568, 2093].forEach((f) => osc(a, f, t0 + 0.6, 0.9, 'sine', 0.07));
    if (big >= 3) { noise(a, t0 + 0.55, 0.15, 0.6, 140); noise(a, t0 + 0.8, 0.15, 0.6, 140); }
  }
  function openChestFlow(id, free) {
    const ch = GM.CHESTS.find((c) => c.id === id);
    const res = GM.openChest(id, null, free);
    if (typeof res === 'string') { sheet('<h3>' + res + '</h3><button class="btn" data-a="closeSheet">אוקיי</button>', true); return; }
    const old = document.getElementById('chestOpen'); if (old) old.remove();
    const prevKey = keyHandler; keyHandler = () => {};
    const el = document.createElement('div'); el.id = 'chestOpen'; el.className = 'co ' + id;
    el.innerHTML = '<div class="gp-rays"></div><div class="co-box"><div class="co-title">' + ch.n + '</div><div class="co-chest shaking">' + chestSvg(id, 170) + '</div><div class="co-hint">פותחים... 🤞</div></div>';
    document.body.appendChild(el);
    chestFx('shake');
    setTimeout(() => {
      const r = res.kind === 'gems' ? 'gems' : res.rarity;
      const color = res.kind === 'gems' ? '#06b6d4' : res.rarity === 'event' ? (ch.event === 'purim' ? '#ec4899' : '#38bdf8') : GM.RARITY[res.rarity].c;
      el.classList.add('revealed'); el.style.setProperty('--rc', color);
      chestFx(r);
      let inner = '<div class="co-chest opened">' + chestSvg(id, 120, true) + '</div>';
      if (res.kind === 'gems') {
        inner += '<div class="co-prize gems">💎</div><div class="co-name">+' + res.gems + ' יהלומים!</div>';
      } else {
        const info = GM.skinInfo(res.skin);
        inner += '<div class="co-prize">' + mascot(150, 'star', 'hat_none', res.skin) + '</div>' + rarityTag(res.rarity, res.skin) +
          '<div class="co-name">' + info.n + '</div>' +
          (res.dup ? '<div class="co-sub">כבר יש לך אותו — קיבלת במקום <b>+' + res.gems + '💎</b></div>' : '<div class="co-sub">🆕 סקין חדש לאוסף!</div>');
      }
      const again = S().gems >= ch.price;
      inner += '<div class="co-btns">' + (res.kind === 'skin' && !res.dup ? '<button class="btn gold" data-a="chestWear" data-v="' + res.skin + '">לבוש עכשיו! 😎</button>' : '') +
        (again ? '<button class="btn" data-a="chestAgain" data-v="' + id + '">עוד אחת! (' + ch.price + '💎)</button>' : '') +
        '<button class="btn ghost" data-a="chestClose">סגירה</button></div>';
      el.querySelector('.co-box').innerHTML = inner;
      const big = { common: 25, rare: 60, epic: 110, legendary: 170, gems: 60, event: 130 }[r];
      if (r === 'event') themeRush(26, 'down', ch.event === 'purim' ? ['🎭', '🎉', '🍬', '✨'] : ['❄️', '❄️', '✨']);
      confetti(big);
      burst(innerWidth / 2, innerHeight * 0.42, 24, 160, res.kind === 'gems' ? ['💎', '✨'] : ['⭐', '✨']);
      if (r === 'epic' || r === 'legendary') fireworks(r === 'legendary' ? 6 : 3);
      if (res.kind === 'gems') themeRush(24, 'down', ['💎', '💎', '✨']);
      keyHandler = (e) => { if (e.key === 'Escape' || e.key === 'Enter') act.chestClose(); };
    }, 1500);
    act.chestClose = () => { el.remove(); keyHandler = prevKey; render(); };
    act.chestAgain = (v) => { el.remove(); keyHandler = prevKey; openChestFlow(v); };
    act.chestWear = (v) => { S().skin = v; GM.save(); el.remove(); keyHandler = prevKey; render(); };
  }

  /* ===================== profile ===================== */
  function profileHtml() {
    const s = S(); const L = GM.playerLevel(s.xp); const a = GM.lvlStart(L), b = GM.lvlStart(L + 1);
    const acc = s.stats.answered ? Math.round((s.stats.correct / s.stats.answered) * 100) : 0;
    const golds = MQ.SKILLS.filter((x) => GM.sk(x.id).lvl >= GM.MAX_LVL).length;
    let h = '<div style="text-align:center">' + mascot(120, 'happy') + '<h2 style="margin:6px 0">' + esc(s.name || 'מתמטיקאי') + '</h2><div class="mini">רמה ' + L + ' · ' + s.xp.toLocaleString() + ' XP</div>' +
      '<div class="bar purple" style="margin:10px auto;max-width:320px"><i style="width:' + ((s.xp - a) / (b - a)) * 100 + '%"></i></div><div class="mini">עוד ' + (b - s.xp) + ' XP לרמה ' + (L + 1) + '</div></div>';
    h += '<div class="grid2" style="margin:16px 0">' +
      st('🔥', s.streak, 'רצף נוכחי') + st('🏅', s.bestStreak, 'רצף שיא') + st('✅', s.stats.correct, 'תשובות נכונות') + st('🎯', acc + '%', 'דיוק') +
      st('⚡', s.stats.bestCombo, 'קומבו שיא') + st('📚', s.stats.lessons, 'שיעורים') + st('💯', s.stats.perfect, 'שיעורים מושלמים') + st('👑', golds, 'נושאים בזהב') + '</div>';
    function st(e, v, t) { return '<div class="stat"><span class="e">' + e + '</span><div><b>' + v + '</b><small>' + t + '</small></div></div>'; }
    h += '<div class="card"><h3>⚙️ הגדרות</h3>' +
      '<div class="row" style="margin-bottom:12px"><span class="grow">צלילים</span><button class="btn small ghost" data-a="sound">' + (s.sound ? '🔊 פועל' : '🔇 כבוי') + '</button></div>' +
      '<div class="row" style="margin-bottom:12px"><span class="grow">מוזיקת רקע 🎶<br><small class="mini">משתנה לפי העונה והעולם</small></span><button class="btn small ghost" data-a="musicToggle">' + (s.music !== false ? '🎶 פועלת' : '🔕 כבויה') + '</button></div>' +
      pushRowHtml() +
      '<div class="row" style="margin-bottom:12px"><span class="grow">פאי מדבר בשפת פאי 🐥</span><button class="btn small ghost" data-a="voiceToggle">' + (s.voice !== false ? '🗣️ פועל' : '🤐 כבוי') + '</button></div>' +
      '<div class="mini" style="margin-bottom:6px">יעד יומי</div><div class="seg" style="margin-bottom:12px">' + [30, 50, 100, 200].map((g) => '<button class="btn small ghost ' + (s.dailyGoal === g ? 'on' : '') + '" data-a="goal" data-v="' + g + '">' + g + '</button>').join('') + '</div>' +
      '<div class="row" style="margin-bottom:12px"><span class="grow">שם</span><button class="btn small ghost" data-a="rename">✏️ שינוי</button></div>' +
      '<div class="row"><span class="grow">מבחן מיקום</span><button class="btn small ghost" data-a="startPlacement">📝 שוב</button></div></div>';
    const reps = s.reports || [];
    if (reps.length) {
      h += '<div class="card"><h3>🚩 תרגילים שסימנתי (' + reps.length + ')</h3><p class="mini">אפשר להעתיק ולשלוח לבדיקה.</p>' +
        reps.map((r) => '<div style="border-bottom:2px solid var(--line);padding:8px 0;font-size:14px"><b>' + esc(r.skill) + '</b><div dir="auto">' + esc(r.q) + '</div><div class="mini">האפליקציה: <span dir="ltr">' + esc(r.app) + '</span> · אני: <span dir="ltr">' + esc(r.mine) + '</span></div></div>').join('') +
        '<div class="grid2" style="margin-top:10px"><button class="btn small ghost" data-a="copyReports">📋 העתקה</button><button class="btn small ghost" data-a="clearReports">🗑️ ניקוי</button></div></div>';
    }
    h += '<div class="card row"><span class="big-emoji">📊</span><div class="grow"><h3 style="margin:0">הדוח השבועי</h3><div class="mini">כמה תרגלת, במה אתה חזק ומה כדאי לחזק — אפשר להראות להורים או למורה</div></div><button class="btn small" data-a="weekReport">לדוח</button></div>';
    h += certsCardHtml();
    h += '<div class="grid2" style="margin:0 0 14px"><button class="btn ghost" data-a="news">🎁 מה חדש</button><button class="btn ghost" data-a="invite">📣 הזמן חבר</button></div>';
    h += '<div class="card"><h3>💾 גיבוי והעברה לאייפון</h3><p class="mini" style="line-height:1.6">ההתקדמות נשמרת על המכשיר הזה. כדי להעביר אותה למכשיר אחר: מעתיקים את קוד הגיבוי, ובמכשיר החדש לוחצים "שחזור" ומדביקים.</p>' +
      '<div class="grid2"><button class="btn small ghost" data-a="export">📤 קוד גיבוי</button><button class="btn small ghost" data-a="import">📥 שחזור</button></div></div>';
    h += '<div style="text-align:center;margin:20px 0"><button class="btn small ghost" style="color:var(--bad)" data-a="reset">איפוס כל ההתקדמות</button></div>';
    const sib = !s.owned.includes('skin_hero') ? '' : '<div class="sib-board"><div class="sib-pi">' + mascot(70, 'star', 'hat_none', 'skin_hero') + '</div><div class="grow"><div class="sib-title">🦸 <span class="sib-grad">אחים של היוצר</span></div><div class="sib-sub">חלק מהמשפחה שבנתה את מתמטיקוויסט 💙</div></div></div>';
    h += '<div class="card creator-code"><h3>🔑 קוד סודי</h3>' + sib +
      '<div class="row"><input class="input grow" id="sc" maxlength="30" dir="auto" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="כתבו כאן את הקוד">' +
      '<button class="btn small" data-a="secretOk">פתיחה</button></div>' +
      '<div class="mini" id="scMsg" style="min-height:18px;margin-top:6px;color:var(--bad);font-weight:700"></div></div>';
    return h;
  }

  /* ===================== lesson / test sessions ===================== */
  function genQuestions(list, avoid) {
    // list: [{skill, d}] → unique questions
    const out = []; const seen = new Set(avoid || []);
    for (const it of list) {
      let q = null;
      for (let t = 0; t < 40; t++) { const c = MQ.build(it.skill, it.d, rng, it.opts); if (!seen.has(c.id)) { q = c; break; } }
      if (!q) q = MQ.build(it.skill, it.d, rng, it.opts);
      seen.add(q.id); out.push(q);
    }
    return out;
  }

  function startSession(kind, cfg) {
    session = Object.assign({ kind, queue: [], idx: 0, combo: 0, mistakes: 0, xp: 0, solved: 0, answered: 0, correct: 0, start: Date.now(), cur: null, input: '', fields: [], focus: 0, sel: null, locked: false, msg: '' }, cfg);
    session.total = session.queue.length;
    session.freeHint = true;   // one free hint in every lesson
    // lessons & reviews continue the combo from the previous lesson (it only breaks on a mistake)
    const carried = (kind === 'lesson' || kind === 'review') ? (S().combo || 0) : 0;
    session.combo = carried;
    nextQuestion();
    if (carried >= 2) setTimeout(() => banner('🔥 ממשיכים מקומבו x' + carried + '!<small>אל תשבור את הרצף!</small>', 't1'), 250);
  }
  const carriesCombo = (s) => s.kind === 'lesson' || s.kind === 'review';

  function startLesson(id, skipLearn) {
    if (!skipLearn && needsLearn(id)) return learnRoom(id);   // 📖 a new topic starts with a lesson from zero
    closeSheet();
    const st = GM.sk(id);
    // difficulty follows the level being worked towards; first 2 questions are a warm-up one step easier
    const dl = st.lvl === 0 ? 1 : st.lvl >= GM.MAX_LVL ? 3 : MQ.diffForLevel(st.lvl + 1);
    const list = []; for (let i = 0; i < GM.LESSON_LEN; i++) list.push({ skill: id, d: i < 2 && dl > 1 ? dl - 1 : dl });
    startSession('lesson', { skillId: id, queue: genQuestions(list) });
  }

  function startReview() {
    const ms = S().mistakes.slice(-12); if (!ms.length) return;
    const list = []; for (let i = 0; i < GM.LESSON_LEN; i++) { const id = ms[(ms.length - 1 - i + ms.length * 10) % ms.length]; list.push({ skill: id, d: Math.max(1, MQ.diffForLevel(GM.sk(id).lvl)) }); }
    startSession('review', { queue: genQuestions(rng.shuffle(list)) });
  }

  function startPlacement() {
    closeSheet();
    const from = Math.max(0, MQ.WORLDS.findIndex((w) => w.id === (S().startWorld || 'w1')));
    startSession('placement', { worldIdx: from, fromIdx: from, worldCorrect: 0, worldAsked: 0, passed: [], queue: placementBlock(from), perWorld: 5 });
  }
  function placementBlock(wi) {
    const w = MQ.WORLDS[wi]; const sks = rng.shuffle(GM.skillsOf(w.id)).slice(0, 5);
    while (sks.length < 5) sks.push(rng.pick(GM.skillsOf(w.id)));
    return genQuestions(sks.map((s) => ({ skill: s.id, d: 2 })));
  }

  function startJump(worldId) {
    closeSheet();
    const wi = MQ.WORLDS.findIndex((w) => w.id === worldId);
    const prev = MQ.WORLDS[wi - 1];
    const sks = GM.skillsOf(prev.id);
    const list = []; for (let i = 0; i < 8; i++) list.push({ skill: sks[i % sks.length].id, d: 2 });
    startSession('jump', { target: worldId, prevWorld: prev.id, queue: genQuestions(rng.shuffle(list)) });
  }

  function nextQuestion() {
    const s = session;
    if (s.idx >= s.queue.length) return endSession();
    s.cur = s.queue[s.idx];
    if (window.MQScratch) MQScratch.reset();   // fresh scratch paper for every question
    s.input = ''; s.fields = Array(s.cur.view.n || 0).fill(''); s.focus = 0; s.sel = null; s.locked = false; s.msg = '';
    renderLesson();
  }

  function progressPct() {
    const s = session;
    if (s.kind === 'placement') return (s.worldAsked / s.perWorld) * 100;
    if (s.kind === 'boss') return (s.bossHit / GM.BOSS_HITS) * 100;
    return (s.solved / s.total) * 100;
  }

  /* ---------- Pi reads the question (speech bubble + voice) ---------- */
  let spokenQ = null;
  function piQuestionHtml(q) {
    const talker = '<div class="pi-talker" data-a="say" title="פאי יקריא שוב">' +
      '<span class="pt-closed">' + mascot(70, 'happy') + '</span><span class="pt-open">' + mascot(70, 'wow') + '</span></div>';
    return '<div class="pi-q">' + talker + '<div class="pi-bubble" data-a="talkSkip">' +
      '<div class="qtext">' + q.text + '</div>' + (q.math ? '<div class="qmath">' + q.math + '</div>' : '') +
      '<button class="say-btn" data-a="say" title="פאי יגיד שוב">🔊</button></div></div>';
  }
  function setTalking(on) {
    const t = document.querySelector('.pi-talker'); if (t) t.classList.toggle('talking', on);
    const b = document.querySelector('.say-btn'); if (b) b.classList.toggle('on', on);
  }
  /* "Pi language": cute chirps while the question is written into the bubble letter by letter */
  let talk = null; // { timer, nodes:[{n, full}], qm }
  function piBlip(ch, last, quest) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + 0.005;
    const code = ch.charCodeAt(0);
    const f = 560 + ((code * 37) % 9) * 48;             // each letter has its own little note
    if (last && quest) { osc(a, 620, t0, 0.16, 'sine', 0.11, 1150); return; } // "?" → rising "hmm?"
    if (last) { osc(a, 900, t0, 0.09, 'triangle', 0.09, 760); osc(a, 1200, t0 + 0.07, 0.12, 'sine', 0.07, 1350); return; }
    osc(a, f, t0, 0.05, 'triangle', 0.085, f * 1.28);
    osc(a, f * 2, t0, 0.035, 'sine', 0.025, f * 2.4);  // sparkle on top
  }
  function finishTalk() {
    if (!talk) return;
    clearInterval(talk.timer);
    talk.nodes.forEach((x) => { x.n.nodeValue = x.full; });
    if (talk.qm) talk.qm.classList.remove('hide');
    talk = null; setTalking(false);
  }
  function piTalk(fast) {
    finishTalk();
    const box = document.querySelector('.pi-bubble .qtext'); if (!box) return;
    const qm = document.querySelector('.pi-bubble .qmath');
    const nodes = []; const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) nodes.push({ n: w.currentNode, full: w.currentNode.nodeValue });
    const chars = nodes.reduce((s, x) => s + x.full.length, 0);
    const quest = /\?\s*$/.test(box.textContent) || /\?/.test(qm ? qm.textContent : '');
    if (!chars) return;
    nodes.forEach((x) => { x.n.nodeValue = ''; });
    if (qm) qm.classList.add('hide');
    talk = { nodes, qm, timer: 0 };
    setTalking(true);
    // ~2 seconds for a normal question (faster in the lightning race), never painfully slow
    const per = fast ? 9 : Math.max(14, Math.min(32, 2000 / chars));
    let ni = 0, ci = 0, k = 0;
    const me = talk;
    me.timer = setInterval(() => {
      if (talk !== me) return;
      const x = nodes[ni];
      if (!x) {
        clearInterval(me.timer);
        if (qm) { qm.classList.remove('hide'); qm.classList.add('pop-in'); }
        piBlip('!', true, quest);
        setTimeout(() => { if (talk === me) { talk = null; setTalking(false); } }, 220);
        return;
      }
      const ch = x.full[ci];
      ci++;
      // never cut an emoji in half (surrogate pairs, variation selectors, joiners)
      while (ci < x.full.length && /[\uDC00-\uDFFF\uFE0F\u200D\u20E3]/.test(x.full[ci])) ci++;
      x.n.nodeValue = x.full.slice(0, ci);
      if (ci >= x.full.length) { ni++; ci = 0; }
      if (ch && ch.trim() && (k++ % (fast ? 3 : 2) === 0)) piBlip(ch, false, false);
    }, per);
  }
  function sayQuestion(fast) { piTalk(fast); }
  // talk automatically once per new question (if the setting is on)
  function autoSay(q, fast) {
    if (spokenQ === q) return;
    spokenQ = q;
    if (S().voice === false) return;
    piTalk(fast);
  }
  // long equations: shrink the font until they fit inside the bubble
  function fitMath() {
    document.querySelectorAll('.pi-bubble .qmath').forEach((el) => {
      let fs = parseFloat(getComputedStyle(el).fontSize);
      for (let i = 0; i < 12 && el.scrollWidth > el.clientWidth + 1 && fs > 15; i++) { fs -= 1.5; el.style.fontSize = fs + 'px'; }
    });
  }
  function hushPi() { finishTalk(); setTalking(false); }

  /* ---------- 💡 hints: step by step, each one costs gems ---------- */
  const HINT_PRICE = 175;
  // first the "rule to remember", then the solution steps — but never the last step (that one gives the answer away)
  function hintList(q) {
    if (!q._hints) {
      const tips = (MQ.TIPS && MQ.TIPS[q.skill]) || [];
      const steps = (q.sol || []).slice(0, Math.max(0, (q.sol || []).length - 1));
      q._hints = (tips.length ? ['<b>כלל לזכור:</b> ' + tips[0]] : []).concat(steps.map((x, i) => '<b>צעד ' + (i + 1) + ':</b> ' + x));
      q._shown = 0;
    }
    return q._hints;
  }
  function hintBoxHtml(q) {
    const list = hintList(q); if (!q._shown) return '';
    return '<div class="hint-box"><div class="hint-head">💡 הרמזים של פאי</div><ol>' + list.slice(0, q._shown).map((x, i) => '<li class="' + (i === q._shown - 1 ? 'new' : '') + '">' + x + '</li>').join('') + '</ol>' +
      (q._shown >= list.length ? '<div class="mini hint-end">זה כל הרמזים — את הצעד האחרון תעשה לבד! 💪</div>' : '') + '</div>';
  }
  function hintLabel() {
    const s = session, free = (s && s.freeHint) || (S().freeHints || 0) > 0;
    return '💡 רמז <small>' + (s && s.freeHint ? 'חינם!' : free ? 'חינם (' + S().freeHints + ')' : HINT_PRICE + ' 💎') + '</small>';
  }
  function useHint() {
    const s = session; if (!s || !s.cur || s.locked) return;
    const q = s.cur, list = hintList(q);
    const say = (m) => { const f = document.querySelector('.lesson-foot'); if (!f) return; const old = f.querySelector('.toast-msg'); if (old) old.remove(); f.insertAdjacentHTML('afterbegin', '<div class="toast-msg">' + m + '</div>'); };
    if (q._shown >= list.length) return say('אין עוד רמזים לתרגיל הזה — אתה כבר יכול! 💪');
    if (s.freeHint) s.freeHint = false;                                     // the first hint of every lesson is free
    else if ((S().freeHints || 0) > 0) S().freeHints--;                    // hints won on the lucky wheel
    else if (S().gems < HINT_PRICE) return say('צריך ' + HINT_PRICE + ' 💎 לרמז. יש לך ' + S().gems + ' 💎 — תרוויח עוד בשיעורים!');
    else S().gems -= HINT_PRICE;
    GM.save(); q._shown++;
    const hb = document.getElementById('hintBtn'); if (hb) hb.innerHTML = hintLabel();
    const a = document.getElementById('hintArea'); if (a) a.innerHTML = hintBoxHtml(q);
    const g = document.querySelector('.chip.gem'); if (g) g.textContent = '💎 ' + S().gems;
    const box = document.querySelector('.hint-box'); if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    piBlip('!', true, false);
  }

  /* ===================== 🏅 printable certificate for a finished world ===================== */
  const worldDone = (wid) => !!S().ach['w_' + wid];
  function showCert(wid) {
    const w = worldOf(wid); if (!w || !worldDone(wid)) return;
    const s = S(), when = new Date(s.ach['w_' + wid]);
    const date = when.getDate() + '.' + (when.getMonth() + 1) + '.' + when.getFullYear();
    const boss = GM.bossBeaten(wid) ? '<div class="cert-boss">⚔️ וגם ניצח את הבוס ' + GM.BOSSES[wid][0] + ' ' + GM.BOSSES[wid][1] + '!</div>' : '';
    const old = document.getElementById('cert'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'cert';
    el.innerHTML = '<div class="cert-page" style="--c:' + w.color + '"><div class="cert-in">' +
      '<div class="cert-top">🏅 תעודת הצטיינות 🏅</div>' +
      '<div class="cert-pi">' + mascot(110, 'star', 'hat_grad') + '</div>' +
      '<div class="cert-line">מוענקת בגאווה ל</div><div class="cert-name">' + esc(s.name || 'מתמטיקאי/ת') + '</div>' +
      '<div class="cert-line">על סיום כל הנושאים ב</div><div class="cert-world">' + w.emoji + ' ' + esc(w.name) + '</div><div class="cert-sub">' + esc(w.sub) + ' · ' + GM.skillsOf(wid).length + ' נושאים</div>' + boss +
      '<div class="cert-foot"><div><b>' + date + '</b><small>תאריך</small></div><div class="cert-seal">π</div><div><b>פאי 🐥</b><small>המורה של מתמטיקוויסט</small></div></div>' +
      '<div class="cert-brand">מתמטיקוויסט</div></div></div>' +
      '<div class="cert-btns"><button class="btn gold" data-a="certPrint">🖨️ הדפסה</button><button class="btn ghost" data-a="certClose">סגירה</button></div>';
    document.body.appendChild(el);
    confetti(40);
  }
  function certsCardHtml() {
    const done = MQ.WORLDS.filter((w) => worldDone(w.id));
    return '<div class="card"><h3>🏅 התעודות שלי</h3>' + (done.length
      ? '<div class="cert-list">' + done.map((w) => '<button class="cert-chip" style="--c:' + w.color + '" data-a="cert" data-v="' + w.id + '">' + w.emoji + ' ' + esc(w.name) + '</button>').join('') + '</div><p class="mini">לוחצים על תעודה כדי לראות ולהדפיס אותה 🖨️</p>'
      : '<p class="mini">כשמסיימים את כל הנושאים בעולם (רמה 1 בכל נושא) מקבלים תעודה יפה עם השם שלך, שאפשר להדפיס! 🖨️</p>') + '</div>';
  }

  /* ===================== 🎡 daily lucky wheel ===================== */
  function wheelSvg() {
    const W = GM.WHEEL, n = W.length, R = 100;
    let g = '';
    W.forEach((p, i) => {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
      g += '<path d="M0 0 L' + (R * Math.cos(a0)).toFixed(1) + ' ' + (R * Math.sin(a0)).toFixed(1) + ' A' + R + ' ' + R + ' 0 0 1 ' + (R * Math.cos(a1)).toFixed(1) + ' ' + (R * Math.sin(a1)).toFixed(1) + ' Z" fill="' + p.c + '" stroke="#fff" stroke-width="2"/>';
      const tx = 64 * Math.cos(am), ty = 64 * Math.sin(am), rot = (am * 180) / Math.PI + 90;
      g += '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" transform="rotate(' + rot.toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ')" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="800" fill="#fff" style="paint-order:stroke" stroke="rgba(0,0,0,.25)" stroke-width="2">' + p.t + '</text>';
    });
    return '<svg viewBox="-108 -108 216 216" class="wheel-svg"><circle r="106" fill="#fff" stroke="#facc15" stroke-width="6"/><g id="wheelG">' + g + '</g><circle r="16" fill="#facc15" stroke="#fff" stroke-width="4"/><text y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#7c2d12">π</text></svg>';
  }
  function wheelCardHtml() {
    const ready = GM.wheelReady();
    return '<div class="card row wheel-card"><span class="big-emoji wheel-emo' + (ready ? ' spin' : '') + '">🎡</span><div class="grow"><h3 style="margin:0">גלגל המזל היומי</h3><div class="mini">' +
      (ready ? 'סיבוב אחד חינם כל יום: יהלומים, רמזים או תיבה!' : 'כבר סובבת היום — חוזרים מחר! 🌙') + (S().freeHints ? '<br>💡 רמזים חינם שמחכים לך: <b>' + S().freeHints + '</b>' : '') + '</div></div>' +
      '<button class="btn small gold" data-a="wheel" ' + (ready ? '' : 'disabled') + '>סובבו!</button></div>';
  }
  function wheelFlow() {
    if (!GM.wheelReady()) return;
    const prevKey = keyHandler; keyHandler = () => {};
    const el = document.createElement('div'); el.id = 'wheelOv'; el.className = 'co';
    el.innerHTML = '<div class="gp-rays"></div><div class="co-box"><div class="co-title">🎡 גלגל המזל</div><div class="wheel-wrap"><div class="wheel-ptr">▼</div>' + wheelSvg() + '</div><div class="co-hint">מסתובב... 🤞</div></div>';
    document.body.appendChild(el);
    const res = GM.spinWheel(); const n = GM.WHEEL.length;
    const g = el.querySelector('#wheelG');
    // land the middle of the prize slice under the pointer (top)
    const target = 360 * 6 - ((res.i + 0.5) / n) * 360 + (Math.random() - 0.5) * (300 / n);
    requestAnimationFrame(() => { g.style.transition = 'transform 4s cubic-bezier(.15,.85,.2,1)'; g.style.transform = 'rotate(' + target + 'deg)'; });
    const a = audio(); if (a) for (let i = 0; i < 24; i++) osc(a, 900 + (i % 2) * 200, a.currentTime + 0.05 + Math.pow(i / 24, 1.8) * 3.6, 0.04, 'square', 0.04);
    const done = () => { el.remove(); keyHandler = prevKey; render(); };
    setTimeout(() => {
      const p = res.p;
      let txt = p.k === 'gems' ? '+' + p.v + ' יהלומים! 💎' : p.k === 'hint' ? (p.v > 1 ? p.v + ' רמזים חינם! 💡💡' : 'רמז חינם! 💡') : 'תיבת הפתעה! 🎁';
      el.querySelector('.co-hint').innerHTML = '<div class="co-name">' + txt + '</div>' + (p.k === 'hint' ? '<div class="co-sub">הרמזים מחכים לך בשיעורים</div>' : '') +
        '<div class="co-btns">' + (p.k === 'chest' ? '<button class="btn gold" data-a="wheelChest">פתיחת התיבה! 🎁</button>' : '<button class="btn" data-a="wheelClose">יש! 🎉</button>') + '</div>';
      sfx.win(); confetti(70);
      if (p.k === 'gems') themeRush(20, 'down', ['💎', '✨']);
      keyHandler = (e) => { if (e.key === 'Enter' || e.key === 'Escape') (p.k === 'chest' ? act.wheelChest : act.wheelClose)(); };
    }, 4300);
    act.wheelClose = done;
    act.wheelChest = () => { el.remove(); keyHandler = prevKey; const ch = GM.CHESTS.find((c) => c.id === res.p.v); S().gems += ch.price; openChestFlow(ch.id); };
  }

  /* ===================== 🥚 Pi's pet ===================== */
  function petCardHtml() {
    const P = GM.pet();
    if (!P.p.hatched) {
      const have = GM.PET_HATCH - P.daysLeft;
      return '<div class="card row pet-card" data-a="pet"><span class="pet-big egg-wobble">🥚</span><div class="grow"><b>ביצה מסתורית!</b><div class="mini">שומרים על רצף ' + GM.PET_HATCH + ' ימים והיא בוקעת 🔥 (' + have + '/' + GM.PET_HATCH + ')</div>' +
        '<div class="bar" style="margin-top:6px"><i style="width:' + (have / GM.PET_HATCH) * 100 + '%"></i></div></div></div>';
    }
    const n = P.next, cur = P.info, h = GM.petHappy(), md = petMood(h);
    const pct = n ? Math.min(100, ((P.p.food - cur.need) / (n.need - cur.need)) * 100) : 100;
    return '<div class="card row pet-card" data-a="pet">' + petFace(P, 'pet-big pet-bounce') + '<div class="grow"><b>' + esc(S().petName || cur.n) + '</b> <span class="mini">· ' + cur.n + ' · ' + md.e + ' ' + md.n + '</span>' +
      '<div class="mini">' + (n ? 'עוד ' + Math.max(1, n.need - P.p.food) + ' ארוחות עד ' + n.e + ' ' + n.n : 'הגיע לשלב הכי גבוה! 👑') + '</div>' +
      '<div class="bar green" style="margin-top:6px"><i style="width:' + pct + '%"></i></div>' +
      '<div class="pet-happy-bar" title="שמחה"><i style="width:' + h + '%;background:' + md.c + '"></i></div></div></div>';
  }
  function petMood(h) {
    return h >= 70 ? { e: '😄', n: 'מאושר', c: '#22c55e' } : h >= 35 ? { e: '🙂', n: 'בסדר', c: '#f59e0b' } : { e: '😢', n: 'רעב', c: '#ef4444' };
  }
  // the pet's emoji with the accessory it's wearing
  function petFace(P, cls) {
    const w = P.p.hatched && P.p.wear && GM.PET_ACC.find((a) => a.id === P.p.wear);
    return '<span class="pet-wrap ' + cls + '">' + P.info.e + (w ? '<span class="pet-acc pa-' + w.id + '">' + w.e + '</span>' : '') + '</span>';
  }
  let petTab = 'food';
  function petSheet(msg) {
    const P = GM.pet();
    let body = '<div style="text-align:center">' + petFace(P, 'pet-huge ' + (P.p.hatched ? 'pet-bounce' : 'egg-wobble')) + '';
    if (!P.p.hatched) body += '<h3>ביצה מסתורית 🥚</h3><p>משהו זז בפנים... כשתגיע לרצף של ' + GM.PET_HATCH + ' ימים (עוד ' + P.daysLeft + '), היא תבקע!</p>';
    else {
      const h = GM.petHappy(), md = petMood(h), gems = S().gems, owned = P.p.acc || [];
      body += '<h3 style="margin:4px 0">' + esc(S().petName || P.info.n) + '</h3>' +
        '<div class="pet-mood">' + md.e + ' ' + md.n + ' <div class="pet-happy-bar big"><i style="width:' + h + '%;background:' + md.c + '"></i></div> ' + h + '%</div>' +
        '<p class="mini" style="margin:4px 0">' + (h >= 70 ? '✨ כשהוא מאושר, כל תשובה נכונה מגדלת אותו פי 2!' : 'תן לו פינוק כדי שיהיה מאושר — ואז הוא גדל פי 2 מהר יותר!') + '</p>' +
        (msg ? '<div class="pet-msg">' + msg + '</div>' : '') +
        '<div class="pet-tabs">' + [['food', '🍎 אוכל'], ['acc', '🎀 אביזרים'], ['kind', '🐾 החיה'], ['info', '📈 גדילה']].map(([k, t]) => '<button class="' + (petTab === k ? 'on' : '') + '" data-a="petTab" data-v="' + k + '">' + t + '</button>').join('') + '</div>' +
        '<div class="mini" style="margin-bottom:6px">💎 ' + gems.toLocaleString() + '</div>';
      if (petTab === 'food') {
        body += '<div class="pet-grid">' + GM.PET_FOOD.map((f) => '<button class="pet-item" data-a="petTreat" data-v="' + f.id + '" ' + (gems < f.price ? 'disabled' : '') + '><span class="e">' + f.e + '</span><b>' + f.n + '</b><small>+' + f.happy + ' שמחה' + (f.grow ? ' · +' + f.grow + ' גדילה' : '') + '</small><small class="pr">💎 ' + f.price + '</small></button>').join('') + '</div>' +
          '<button class="btn ghost small" style="margin-top:8px" data-a="petPat">🤚 ללטף (חינם, 3 פעמים ביום)</button>';
      } else if (petTab === 'acc') {
        body += '<div class="pet-grid four">' + GM.PET_ACC.map((a) => {
          const has = owned.includes(a.id), on = P.p.wear === a.id;
          return '<button class="pet-item' + (on ? ' on' : '') + '" data-a="petAcc" data-v="' + a.id + '" ' + (!has && gems < a.price ? 'disabled' : '') + '><span class="e">' + a.e + '</span><b>' + a.n + '</b><small class="pr">' + (on ? '✅ עליו' : has ? 'ללבוש' : '💎 ' + a.price) + '</small></button>';
        }).join('') + '</div><div class="mini" style="margin-top:6px">לוחצים על אביזר שקנית כדי ללבוש או להוריד</div>';
      } else if (petTab === 'kind') {
        const cur = GM.petKind().id;
        body += '<div class="pet-grid">' + GM.PET_KINDS.map((k) => '<button class="pet-item' + (k.id === cur ? ' on' : '') + '" data-a="petKind" data-v="' + k.id + '"><span class="e">' + k.e[Math.max(2, P.stage)] + '</span><b>' + k.n + '</b><small>' + k.e.slice(2).join('') + '</small></button>').join('') + '</div>' +
          '<div class="mini" style="margin-top:6px">אפשר להחליף חיה מתי שרוצים — הגדילה נשמרת</div>';
      } else {
        body += '<p class="mini">כל תשובה נכונה = ארוחה. האכלת אותו ' + P.p.food + ' פעמים.</p>' +
          '<div class="pet-path">' + GM.PET_STAGES.slice(1).map((x, i) => '<span class="' + (i + 1 <= P.stage ? 'got' : '') + '" title="' + GM.petStageName(i + 1) + '">' + (i + 1 <= P.stage ? GM.petEmoji(i + 1) : '❔') + '</span>').join('<i>→</i>') + '</div>' +
          '<div class="row" style="margin-top:10px"><input class="input grow" id="petName" maxlength="14" placeholder="תן לו שם" value="' + esc(S().petName || '') + '"><button class="btn small" data-a="petName">שמירה</button></div>';
      }
    }
    body += '<div style="height:10px"></div><button class="btn ghost" data-a="closeSheet">סגירה</button></div>';
    sheet(body, true);
  }
  function petHatchParty() {
    sfx.win(); confetti(120); fireworks(3);
    sheet('<div style="text-align:center"><div class="pet-huge hatch-pop">🐣</div><h2>הביצה בקעה! 🎉</h2><p>שמרת על רצף של ' + GM.PET_HATCH + ' ימים — ונולד לך חבר חדש!<br>כל תשובה נכונה מאכילה אותו, והוא יגדל עד ל🐉 דרקון אגדי!</p>' +
      '<div class="row"><input class="input grow" id="petName" maxlength="14" placeholder="איך תקרא לו?"><button class="btn small" data-a="petName">שמירה</button></div></div>', true);
  }

  /* ===================== 🧠 puzzle of the day ===================== */
  function puzzleCardHtml() {
    const P = GM.puzzleToday();
    return '<div class="card row"><span class="big-emoji">🧠</span><div class="grow"><h3 style="margin:0">חידת היום</h3><div class="mini">' +
      (P.st.solved ? 'פתרת היום! ✅ חידה חדשה מחר' : 'חידת היגיון קשה במיוחד · עד 80💎') + '</div></div><button class="btn small ' + (P.st.solved ? 'ghost' : 'gold') + '" data-a="puzzle">' + (P.st.solved ? 'לראות' : 'לנסות!') + '</button></div>';
  }
  function puzzleSheet(msg) {
    const P = GM.puzzleToday();
    let body = '<div class="puzzle"><div class="pz-head">🧠 חידת היום</div><div class="pz-q">' + P.q + '</div>';
    if (P.st.solved) body += '<div class="pt-box pt-ans"><b>✅ התשובה: ' + P.a + '</b><div>' + P.why + '</div></div><button class="btn" data-a="closeSheet">סגירה</button>';
    else {
      body += '<div class="row"><input class="input grow" id="pzIn" inputmode="numeric" dir="ltr" placeholder="התשובה שלך" autocomplete="off"><button class="btn small gold" data-a="puzzleOk">בדיקה</button></div>' +
        '<div class="mini" id="pzMsg" style="min-height:22px;margin-top:8px;font-weight:700">' + (msg || 'ניסיון ראשון = 80💎 · עד 3 ניסיונות = 50💎 · אחר כך 30💎') + '</div>' +
        (P.st.tries >= 3 ? '<div class="pt-box pt-tip"><b>💡 רמז:</b> ' + P.why.split(/[.:]/)[0] + '...</div>' : '') +
        '<button class="btn ghost" data-a="closeSheet">אחר כך</button>';
    }
    sheet(body + '</div>', true);
    const inp = document.getElementById('pzIn'); if (inp) { inp.focus(); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') puzzleCheck(); }); }
  }
  function puzzleCheck() {
    const v = (document.getElementById('pzIn') || {}).value || ''; if (!v.trim()) return;
    const r = GM.answerPuzzle(v);
    if (r.ok) { sfx.win(); confetti(100); themeRush(20, 'down', ['🧠', '💎', '✨']); puzzleSheet(); const h = document.querySelector('.pz-head'); if (h) h.innerHTML = '🎉 פתרת! +' + r.gems + '💎'; return; }
    sfx.bad(); puzzleSheet('לא בדיוק 🤔 נסה שוב! (ניסיון ' + r.tries + ')');
    const m = document.getElementById('pzMsg'); if (m) m.style.color = 'var(--bad)';
  }

  /* ===================== 📊 weekly report ===================== */
  function showReport() {
    const s = S(), days = [], names = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
    for (let i = 6; i >= 0; i--) { const t = Date.now() - i * 86400000, k = GM.today(t), w = (s.week || {})[k] || { c: 0, a: 0 }; days.push({ k, n: names[new Date(t).getDay()], xp: s.history[k] || 0, c: w.c, a: w.a }); }
    const tot = days.reduce((o, d) => ({ xp: o.xp + d.xp, c: o.c + d.c, a: o.a + d.a, act: o.act + (d.xp > 0 || d.a > 0 ? 1 : 0) }), { xp: 0, c: 0, a: 0, act: 0 });
    const mx = Math.max(10, ...days.map((d) => d.xp));
    const skills = MQ.SKILLS.map((x) => ({ x, st: GM.sk(x.id) })).filter((o) => o.st.total >= 4);
    const acc = (o) => o.st.correct / o.st.total;
    const strong = skills.filter((o) => acc(o) >= 0.85).sort((a, b) => acc(b) - acc(a) || b.st.total - a.st.total).slice(0, 5);
    const miss = {}; (s.mistakes || []).forEach((m) => { miss[m] = (miss[m] || 0) + 1; });
    const weak = MQ.SKILLS.map((x) => ({ x, st: GM.sk(x.id), m: miss[x.id] || 0 })).filter((o) => o.m >= 2 || (o.st.total >= 4 && acc(o) < 0.7)).sort((a, b) => b.m - a.m).slice(0, 5);
    const pct = (o) => Math.round(acc(o) * 100) + '%';
    const P = GM.pet();
    const from = days[0].k.split('-').reverse().slice(0, 2).join('.'), to = days[6].k.split('-').reverse().slice(0, 2).join('.');
    const el = document.createElement('div'); el.id = 'cert';
    el.innerHTML = '<div class="cert-page report"><div class="rep-head">📊 הדוח השבועי של ' + esc(s.name || 'מתמטיקאי/ת') + '<small>' + from + ' – ' + to + ' · מתמטיקוויסט</small></div>' +
      '<div class="rep-stats"><div><b>' + tot.act + '/7</b><small>ימים שתרגלת</small></div><div><b>' + tot.xp + '</b><small>XP השבוע</small></div><div><b>' + tot.a + '</b><small>תרגילים</small></div><div><b>' + (tot.a ? Math.round((tot.c / tot.a) * 100) + '%' : '—') + '</b><small>דיוק</small></div></div>' +
      '<div class="rep-chart">' + days.map((d) => '<div class="col"><b>' + (d.xp || '') + '</b><i style="height:' + Math.max(3, (d.xp / mx) * 90) + 'px"></i><span>' + d.n + '</span></div>').join('') + '</div>' +
      '<div class="rep-cols"><div class="rep-box good"><h4>💪 נושאים חזקים</h4>' + (strong.length ? '<ul>' + strong.map((o) => '<li>' + o.x.icon + ' ' + esc(o.x.name) + ' <span>' + pct(o) + '</span></li>').join('') + '</ul>' : '<p class="mini">עוד מעט יהיו כאן — צריך לתרגל קצת יותר 🙂</p>') + '</div>' +
      '<div class="rep-box weak"><h4>🎯 כדאי לחזק</h4>' + (weak.length ? '<ul>' + weak.map((o) => '<li>' + o.x.icon + ' ' + esc(o.x.name) + ' <span>' + (o.st.total ? pct(o) : '') + '</span></li>').join('') + '</ul><p class="mini">טיפ: ⚡ אתגרים ← 💪 חיזוק מתרגל בדיוק את אלה</p>' : '<p class="mini">אין נושאים חלשים — כל הכבוד! 🌟</p>') + '</div></div>' +
      '<div class="rep-more">🔥 רצף: <b>' + s.streak + '</b> ימים (שיא ' + s.bestStreak + ') · 🎖️ רמה ' + GM.playerLevel(s.xp) + ' · 👑 ' + MQ.SKILLS.filter((x) => GM.sk(x.id).lvl >= GM.MAX_LVL).length + ' נושאים בזהב · ' + P.info.e + ' ' + (P.p.hatched ? esc(s.petName || P.info.n) : 'ביצה') + '</div></div>' +
      '<div class="cert-btns"><button class="btn gold" data-a="certPrint">🖨️ הדפסה</button><button class="btn ghost" data-a="reportClose">סגירה</button></div>';
    const old = document.getElementById('cert'); if (old) old.remove();
    document.body.appendChild(el);
  }

  /* ===================== 🥧 the world's apple pie: a slice for every topic started, a π secret when it's full ===================== */
  const PI_SECRETS = {
    w1: ['🥧 מה זה π?', 'היי! קוראים לי פאי, כמו המספר π! רוצה לדעת מה הוא? 🤫', 'קח כל עיגול שבעולם: מטבע, צלחת, או גלגל של אוטובוס.', 'תמדוד את המסגרת שמסביב (היקף), ותחלק ברוחב שעובר דרך האמצע (קוטר).', 'תמיד, אבל תמיד, יוצא בערך 3.14. זה π! 🎉'],
    w2: ['♾️ מספר שלא נגמר', 'סוד חדש! π הוא לא סתם 3.14...', 'הוא ממשיך: 3.14159265358979... והספרות אחרי הנקודה לא נגמרות אף פעם!', 'והן גם לא חוזרות על עצמן בתבנית קבועה. מספר מסתורי! 🕵️'],
    w3: ['🧵 ניסוי בבית', 'בוא נעשה ניסוי! קח חוט וכוס עגולה.', 'תעטוף את הכוס בחוט פעם אחת מסביב, ותסמן איפה החוט נפגש.', 'עכשיו תמדוד את החוט מול הרוחב של הכוס: הוא יוצא קצת יותר מפי 3. זה π בידיים שלך! ✋'],
    w4: ['🎂 יום π', 'ידעת שיש ל־π יום הולדת?', 'ב־14 במרץ! באמריקה כותבים את התאריך 3/14, בדיוק כמו 3.14.', 'אנשים בכל העולם חוגגים בעוגות פאי 🥧, וזה גם יום ההולדת של אלברט איינשטיין!'],
    w5: ['🏛️ מאיפה השם?', 'למה קוראים לי π?', 'π היא אות באלפבית היווני. ככה כותבים שם את האות פ.', 'בחרו בה כי במילה היוונית להיקף, "פֶּרִימֶטֶר", האות הראשונה היא פ. היקף ← π! 🔤'],
    w6: ['📐 הגאון ארכימדס', 'לפני יותר מ־2,200 שנה חי ביוון מתמטיקאי גאון בשם ארכימדס.', 'הוא צייר בתוך עיגול צורה עם 96 צלעות, ועוד אחת כזאת מסביב לעיגול.', 'ככה הוא גילה ש־π נמצא בין 3.140 ל־3.143. בלי מחשב ובלי מחשבון! 🤯'],
    w7: ['🍕 π כשבר', 'רוצה טריק? השבר 22/7 שווה 3.1428..., כמעט π!', 'ויש אחד עוד יותר מדויק: 355/113 = 3.1415929...', 'אבל שבר מדויק ל־π לא קיים בכלל. אף שבר לא יוצא בדיוק π! 😮'],
    w8: ['⭕ הנוסחאות של π', 'עכשיו אתה כבר גדול, אז הנה הנוסחאות!', 'היקף של עיגול = π × קוטר.', 'שטח של עיגול = π × רדיוס × רדיוס.', 'פיצה ברדיוס 10 ס״מ? השטח שלה בערך 3.14 × 10 × 10 = 314 סמ״ר של פיצה! 🍕'],
    w9: ['💻 מחשבים מול π', 'מחשבי־על חישבו את π עד יותר מ־100 טריליון ספרות!', 'אבל הנה סוד: נאס״א משתמשת רק ב־15 ספרות אחרי הנקודה כדי לשלוח חלליות בין הכוכבים 🚀', 'כי גם ככה זה כבר מדויק מספיק בשביל כל מערכת השמש!'],
    w10: ['🧠 אלופי הזיכרון', 'יש אנשים שמשננים את הספרות של π בעל־פה!', 'שיא העולם הרשמי: 70,000 ספרות! לקח לו כמעט 10 שעות להגיד את כולן.', 'נסה אתה: 3.14159. אם תזכור את זה, אתה כבר יודע 6 ספרות של π! 🏅'],
    w11: ['📍 מחטים על הרצפה', 'רוצה לפגוש את π במקום הכי מוזר?', 'מציירים פסים על הרצפה וזורקים עליה הרבה מחטים (או גפרורים) באקראי.', 'סופרים כמה נפלו על קו... ומהחשבון הזה יוצא π! גם במזל מסתתר π 🎲'],
    w12: ['👑 הסוד האחרון', 'וואו, הגעת לסוד האחרון! 🎉', 'בשנת 1761 הוכיח מתמטיקאי בשם למברט ש־π הוא מספר "אי־רציונלי".', 'זאת אומרת שאי אפשר לכתוב אותו בדיוק כשבר, ולכן הספרות שלו ממשיכות לנצח.', 'עכשיו אתה יודע את כל הסודות שלי. אתה אלוף π אמיתי! 🥧👑']
  };
  function pieInfo(wid) {
    const sks = GM.skillsOf(wid);
    return { sks, n: sks.length, done: sks.filter((x) => GM.sk(x.id).lvl >= 1).length };
  }
  // an apple pie cut into n slices; `done` slices are baked, slice `fresh` pops in
  function pieSvg(n, done, size, fresh) {
    const r = 44, c = 50;
    let h = '<svg class="pie-svg" viewBox="0 0 100 100" width="' + size + '" height="' + size + '">' +
      '<defs><radialGradient id="pieFill" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#f7c873"/><stop offset=".7" stop-color="#e9a443"/><stop offset="1" stop-color="#c97c22"/></radialGradient>' +
      '<pattern id="pieLat" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="url(#pieFill)"/><rect width="3" height="9" fill="#f9dc9a" opacity=".85"/></pattern></defs>' +
      '<circle cx="50" cy="50" r="48" fill="#e5e7eb" stroke="#cbd5e1" stroke-width="2"/><circle cx="50" cy="50" r="' + r + '" fill="#f8fafc" stroke="#d1d5db" stroke-dasharray="3 3"/>';
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
      const p = (a) => (c + r * Math.cos(a)).toFixed(2) + ' ' + (c + r * Math.sin(a)).toFixed(2);
      const d = n === 1 ? 'M50 6 A44 44 0 1 1 49.99 6 Z' : 'M50 50 L' + p(a0) + ' A' + r + ' ' + r + ' 0 0 1 ' + p(a1) + ' Z';
      if (i < done) h += '<path class="slice' + (i === fresh ? ' fresh' : '') + '" d="' + d + '" fill="url(#pieLat)" stroke="#a8641a" stroke-width="1.4" style="--i:' + i + '"/>';
      else h += '<path d="' + d + '" fill="none" stroke="#d1d5db" stroke-width="1"/>';
    }
    if (done >= n) h += '<circle cx="50" cy="50" r="46" fill="none" stroke="#b86b1b" stroke-width="4" stroke-dasharray="5 3"/><text x="50" y="58" text-anchor="middle" font-size="22" font-weight="800" fill="#7c2d12" font-family="serif">π</text>';
    return h + '</svg>';
  }
  function pieCardHtml(wid, fresh) {
    const w = worldOf(wid), P = pieInfo(wid), full = P.done >= P.n;
    const seen = (S().pies || {})[wid];
    return '<div class="pie-card' + (full ? ' full' : '') + '"><div class="pie-wrap' + (full ? ' done' : '') + '">' + pieSvg(P.n, P.done, 96, fresh) + '</div><div class="grow"><b>🥧 עוגת הפאי של ' + esc(w.name) + '</b><div class="mini">' +
      (full ? (seen ? 'העוגה מלאה! אפשר לשמוע שוב את הסוד' : 'העוגה מלאה! פאי רוצה לספר לך סוד 🤫') : P.done + ' מתוך ' + P.n + ' פרוסות · כל נושא חדש שמתחילים = פרוסה חדשה') + '</div>' +
      (full ? '<button class="btn small gold" data-a="piSecret" data-v="' + wid + '" style="margin-top:6px">' + (seen ? '🔁 הסוד של פאי' : '🤫 לשמוע את הסוד!') + '</button>' : '') + '</div></div>';
  }
  function pieSheet(wid) {
    const P = pieInfo(wid);
    sheet('<div class="pie-sheet">' + pieCardHtml(wid) + '<div class="pie-list">' + P.sks.map((x) => '<div class="' + (GM.sk(x.id).lvl >= 1 ? 'on' : '') + '">' + (GM.sk(x.id).lvl >= 1 ? '🥧' : '⬜') + ' ' + x.icon + ' ' + esc(x.name) + '</div>').join('') + '</div><button class="btn ghost" data-a="closeSheet">סגירה</button></div>', true);
  }
  // Pi tells the world's secret: bubble after bubble, written with his chirps
  let secretState = null;
  function piSecret(wid) {
    closeSheet();
    const lines = PI_SECRETS[wid]; if (!lines) return;
    S().pies = S().pies || {}; S().pies[wid] = true; GM.save();
    secretState = { wid, i: 1, lines };
    const old = document.getElementById('piSecretOv'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'piSecretOv';
    document.body.appendChild(el);
    secretStep();
    confetti(60); sfx.win();
  }
  function secretStep() {
    const st = secretState, el = document.getElementById('piSecretOv'); if (!st || !el) return;
    const last = st.i >= st.lines.length - 1, P = pieInfo(st.wid);
    el.innerHTML = '<div class="ps-card"><div class="ps-title">' + st.lines[0] + '</div><div class="ps-pie">' + pieSvg(P.n, P.done, 84) + '</div>' +
      '<div class="pi-q ps-q"><div class="pi-talker" data-a="say" title="פאי יגיד שוב"><span class="pt-closed">' + mascot(70, 'happy') + '</span><span class="pt-open">' + mascot(70, 'wow') + '</span></div>' +
      '<div class="pi-bubble" data-a="talkSkip"><div class="qtext">' + st.lines[st.i] + '</div></div></div>' +
      '<div class="ps-dots">' + st.lines.slice(1).map((x, i) => '<i class="' + (i + 1 === st.i ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<button class="btn ' + (last ? 'gold' : '') + '" data-a="secretNext">' + (last ? 'וואו! סיימתי 🤩' : 'עוד ←') + '</button></div>';
    piTalk(false);
  }

  /* ===================== 📝 exam prep: pick topics → practice → mock exam with a grade ===================== */
  const EXAM_SIZES = [10, 20, 30];
  function examState() {
    const s = S();
    s.exam = s.exam || { skills: [], n: 20, timer: true, hist: [] };
    return s.exam;
  }
  function examCardHtml() {
    const E = examState(), last = E.hist[E.hist.length - 1];
    return '<div class="card row"><span class="big-emoji">📝</span><div class="grow"><h3 style="margin:0">מתכוננים למבחן</h3><div class="mini">' +
      (E.skills.length ? E.skills.length + ' נושאים נבחרו' + (last ? ' · ציון אחרון: <b>' + last.score + '</b>' : '') : 'בוחרים את החומר, מתרגלים, ואז עושים מבחן טיוטה עם ציון') +
      '</div></div><button class="btn small gold" data-a="exam">' + (E.skills.length ? 'להמשיך' : 'בואו נתחיל') + '</button></div>';
  }
  function examScreen(inner) {
    keyHandler = null; MQScratch.reset();
    app.innerHTML = '<div class="screen"><div class="scroll exam-wrap"><button class="x exam-x" data-a="examHome">✕</button>' + inner + '</div></div>';
    window.scrollTo(0, 0);
  }
  // step 1: pick the topics of the exam
  function examPick() {
    const E = examState(), on = new Set(E.skills);
    let h = '<div class="exam-head">📝 מה החומר למבחן?<small>מסמנים ✔️ את כל הנושאים שיהיו במבחן</small></div>';
    MQ.WORLDS.forEach((w) => {
      const sks = GM.skillsOf(w.id);
      const all = sks.every((x) => on.has(x.id));
      h += '<div class="exam-world"><div class="ew-title"><span>' + w.emoji + ' ' + esc(w.name) + '</span><button class="ew-all" data-a="examWorld" data-v="' + w.id + '">' + (all ? 'לבטל הכל' : 'לסמן הכל') + '</button></div>' +
        sks.map((x) => '<button class="exam-sk ' + (on.has(x.id) ? 'on' : '') + '" data-a="examSk" data-v="' + x.id + '"><span class="box">' + (on.has(x.id) ? '✔️' : '') + '</span>' + x.icon + ' ' + esc(x.name) + '</button>').join('') + '</div>';
    });
    h += '<div class="exam-foot"><button class="btn" data-a="examMenu" ' + (on.size ? '' : 'disabled') + '>סיימתי לבחור (' + on.size + ') ←</button></div>';
    const y = window.scrollY; examScreen(h); window.scrollTo(0, y);
  }
  // step 2: the exam's home: practice, or "I'm ready"
  function examMenu() {
    const E = examState();
    if (!E.skills.length) return examPick();
    const names = E.skills.map((id) => MQ.skillById[id]).filter(Boolean);
    let h = '<div class="exam-head">📝 ההכנה שלי למבחן</div>' +
      '<div class="card"><h3>📚 החומר (' + names.length + ')</h3><div class="exam-chips">' + names.map((x) => '<span>' + x.icon + ' ' + esc(x.name) + '</span>').join('') + '</div>' +
      '<button class="btn ghost small" data-a="examPickOpen">✏️ לשנות חומר</button></div>' +
      '<div class="card row"><span class="big-emoji">🏋️</span><div class="grow"><h3 style="margin:0">תרגול</h3><div class="mini">10 שאלות מהחומר, עם רמזים והסברים אחרי טעות</div></div><button class="btn small" data-a="examPractice">לתרגל</button></div>' +
      '<div class="card exam-ready"><h3>✅ אני מוכן!</h3><div class="mini">מבחן טיוטה: בלי רמזים, ורואים מה צדקת רק בסוף</div>' +
      '<div class="exam-opt"><b>כמה שאלות?</b><div class="seg">' + EXAM_SIZES.map((n) => '<button class="' + (E.n === n ? 'on' : '') + '" data-a="examN" data-v="' + n + '">' + n + '</button>').join('') + '</div></div>' +
      '<div class="exam-opt"><b>שעון?</b><div class="seg"><button class="' + (E.timer ? 'on' : '') + '" data-a="examTimer" data-v="1">⏱️ דקה לשאלה</button><button class="' + (E.timer ? '' : 'on') + '" data-a="examTimer" data-v="0">בלי שעון</button></div></div>' +
      '<button class="btn gold" data-a="examStart">📝 להתחיל מבחן (' + E.n + ' שאלות' + (E.timer ? ', ' + E.n + ' דקות' : '') + ')</button></div>';
    if (E.hist.length) h += '<div class="card"><h3>📈 הציונים שלי</h3><div class="exam-hist">' + E.hist.slice(-8).reverse().map((x) => '<div><b class="g' + gradeTier(x.score) + '">' + x.score + '</b><small>' + x.date.split('-').reverse().slice(0, 2).join('.') + ' · ' + x.n + ' שאלות</small></div>').join('') + '</div></div>';
    examScreen(h);
  }
  const gradeTier = (sc) => (sc >= 90 ? 1 : sc >= 75 ? 2 : sc >= 55 ? 3 : 4);
  const gradeWord = (sc) => (sc >= 95 ? 'מצוין מאוד! 🏆' : sc >= 85 ? 'מצוין! 🌟' : sc >= 75 ? 'טוב מאוד! 👍' : sc >= 65 ? 'טוב 🙂' : sc >= 55 ? 'מספיק — כדאי לתרגל עוד 💪' : 'צריך עוד תרגול — אתה תצליח! 💪');
  // questions spread evenly over the chosen topics
  function examQuestions(n, hard, from) {
    const ids = rng.shuffle((from || examState().skills).slice()), list = [];
    for (let i = 0; i < n; i++) {
      const id = ids[i % ids.length], lv = GM.sk(id).lvl;
      const d = hard === 'gate' ? Math.max(1, Math.min(3, MQ.diffForLevel(lv))) : hard ? Math.min(3, Math.max(2, MQ.diffForLevel(Math.max(lv, 2)))) : Math.max(1, Math.min(3, MQ.diffForLevel(lv + 1)));
      list.push({ skill: id, d });
    }
    return genQuestions(rng.shuffle(list));
  }
  function examPractice() {
    if (!examState().skills.length) return;
    startSession('practice', { exam: true, queue: examQuestions(10, false) });
  }
  function examStart() {
    const E = examState(); if (!E.skills.length) return;
    startSession('exam', { queue: examQuestions(E.n, true), log: [], limit: E.timer ? E.n * 60000 : 0 });
    if (E.timer) session.timer = setInterval(examTick, 1000);
    setTimeout(() => banner('📝 בהצלחה במבחן!<small>אין רמזים, ואת התוצאות רואים בסוף</small>', 't1'), 200);
  }
  function examLeft() { const s = session; return Math.max(0, Math.ceil((s.limit - (Date.now() - s.start)) / 1000)); }
  const mmss = (x) => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
  function examTick() {
    const s = session;
    if (!s || s.kind !== 'exam') return;
    const left = examLeft(), el = document.getElementById('examTime');
    if (el) { el.textContent = '⏱️ ' + mmss(left); el.classList.toggle('low', left <= 60); }
    if (left <= 0) { clearInterval(s.timer); closeSheet(); const fb = document.getElementById('fb'); if (fb) fb.remove(); banner('⏰ הזמן נגמר!', 't1'); examEnd(true); }
  }
  // in an exam: save the answer and move on, no feedback until the end
  function examAnswer(r) {
    const s = session, q = s.cur;
    s.log.push({ q, ok: !!r.ok, mine: s.lastInput });
    s.answered++; s.solved++; if (r.ok) s.correct++; else s.mistakes++;
    GM.recordAnswer(q.skill, !!r.ok, 0, false);
    GM.save();
    sfx.tap();
    s.idx++; nextQuestion();
  }
  function examEnd(timeUp) {
    const s = session; if (!s || s.kind !== 'exam') return;
    clearInterval(s.timer); MQScratch.reset();
    if (s.gate) return gateEnd(s);
    const n = s.queue.length, c = s.correct, used = Math.round((Date.now() - s.start) / 1000), secs = s.limit ? Math.min(used, s.limit / 1000) : used;
    const score = Math.round((c / n) * 100);
    // per topic
    const by = {};
    s.log.forEach((x) => { const o = by[x.q.skill] = by[x.q.skill] || { c: 0, n: 0 }; o.n++; if (x.ok) o.c++; });
    for (let i = s.log.length; i < n; i++) { const o = by[s.queue[i].skill] = by[s.queue[i].skill] || { c: 0, n: 0 }; o.n++; }
    const E = examState();
    E.hist.push({ date: GM.today(), score, n });
    if (E.hist.length > 30) E.hist = E.hist.slice(-30);
    const gems = c === 0 ? 0 : score >= 90 ? 60 : score >= 75 ? 40 : 20;
    S().gems += gems;
    const wrongIds = s.log.filter((x) => !x.ok).map((x) => x.q.skill);
    S().mistakes = (S().mistakes || []).concat(wrongIds).slice(-40);
    GM.save();
    const R = { score, n, c, secs, timeUp, by, gems, log: s.log, rest: s.queue.slice(s.log.length) };
    lastExam = R;
    session = null;
    const tier = gradeTier(score);
    let h = '<div class="screen"><div class="scroll" style="padding-bottom:30px"><div class="end exam-end">' + (tier === 1 ? danceHtml(S().dance || 'dance_wiggle', 110) : mascot(110, tier <= 2 ? 'happy' : 'sad')) +
      '<div class="exam-grade g' + tier + '"><b>' + score + '</b><small>' + gradeWord(score) + '</small></div>' +
      '<p class="mini">' + c + ' נכונות מתוך ' + n + ' · ⏱️ ' + mmss(secs) + (timeUp ? ' · ⏰ הזמן נגמר' : '') + '</p>' +
      (gems ? '<div class="reward-line">💎 +' + gems + ' יהלומים</div>' : '') + examDetailsHtml(R) +
      '<div class="grid2" style="margin-top:14px"><button class="btn" data-a="examMenuOpen">📝 לחזור להכנה</button><button class="btn ghost" data-a="examPrint">🖨️ להדפיס</button></div></div></div></div>';
    app.innerHTML = h; keyHandler = null; window.scrollTo(0, 0);
    if (tier <= 2) { sfx.win(); confetti(tier === 1 ? 140 : 70); if (tier === 1) danceTune(); }
  }
  let lastExam = null;
  function examDetailsHtml(R) {
    const topics = Object.keys(R.by).map((id) => ({ x: MQ.skillById[id], ...R.by[id] })).sort((a, b) => a.c / a.n - b.c / b.n);
    let h = '<div class="card exam-topics"><h3>📚 לפי נושא</h3>' + topics.map((t) => '<div class="et-row"><span>' + t.x.icon + ' ' + esc(t.x.name) + '</span><b class="' + (t.c === t.n ? 'ok' : t.c / t.n < 0.6 ? 'bad' : '') + '">' + t.c + '/' + t.n + '</b></div>').join('') + '</div>';
    h += '<div class="card exam-qs"><h3>🔍 כל השאלות</h3>' + R.log.map((x, i) => '<div class="eq ' + (x.ok ? 'ok' : 'bad') + '"><div class="eq-top"><span class="eq-n">' + (x.ok ? '✅' : '❌') + ' ' + (i + 1) + '</span><div class="eq-q">' + x.q.text + '</div></div>' +
      (x.ok ? '' : '<div class="eq-a">התשובה שלך: <b dir="ltr">' + esc(x.mine || '') + '</b> · הנכונה: <b>' + MQ.answerHtml(x.q) + '</b></div><details><summary class="mini">איך פותרים?</summary><div class="sol"><ol>' + x.q.sol.map((y) => '<li>' + y + '</li>').join('') + '</ol></div></details>') + '</div>').join('') +
      R.rest.map((q, j) => '<div class="eq bad"><div class="eq-top"><span class="eq-n">⏰ ' + (R.log.length + j + 1) + '</span><div class="eq-q">' + q.text + '</div></div><div class="eq-a">לא הספקת · התשובה: <b>' + MQ.answerHtml(q) + '</b></div></div>').join('') + '</div>';
    return h;
  }
  function examPrint() {
    const R = lastExam; if (!R) return;
    const el = document.createElement('div'); el.id = 'cert';
    el.innerHTML = '<div class="cert-page report exam-print"><div class="rep-head">📝 מבחן טיוטה — ' + esc(S().name || '') + '<small>' + GM.today().split('-').reverse().join('.') + ' · מתמטיקוויסט</small></div>' +
      '<div class="exam-grade g' + gradeTier(R.score) + '"><b>' + R.score + '</b><small>' + gradeWord(R.score) + ' · ' + R.c + '/' + R.n + ' · ⏱️ ' + mmss(R.secs) + '</small></div>' + examDetailsHtml(R) + '</div>' +
      '<div class="cert-btns"><button class="btn gold" data-a="certPrint">🖨️ הדפסה</button><button class="btn ghost" data-a="reportClose">סגירה</button></div>';
    const old = document.getElementById('cert'); if (old) old.remove();
    document.body.appendChild(el);
    el.querySelectorAll('details').forEach((d) => { d.open = true; });
  }

  /* ===================== 🚪 end-of-world test: 10 questions, 90+ opens the next world ===================== */
  function gateNodeHtml(w) {
    const ready = GM.gateReady(w.id), g = (S().gates || {})[w.id], passed = GM.gatePassed(w.id);
    const i = MQ.WORLDS.indexOf(w), next = MQ.WORLDS[i + 1];
    const label = passed ? '✅ עברת את המבחן · ' + g.best : ready ? (g ? '🚪 מבחן מעבר · שיא: ' + g.best : '🚪 מבחן מעבר' + (next ? ' ל' + next.name : ' סיום')) : '🚪 מבחן סוף עולם';
    return '<div class="gate-node ' + (ready ? '' : 'locked ') + (passed ? 'passed' : '') + '" style="--c:' + w.color + ';--cd:' + w.dark + '">' +
      '<button class="gate-btn" data-a="' + (ready ? 'gate' : 'gateLocked') + '" data-v="' + w.id + '"><span class="gate-e">' + (passed ? '🎓' : ready ? '📝' : '🔒') + '</span></button>' +
      '<div class="node-label">' + label + '</div></div>';
  }
  function gateSheet(wid) {
    const w = worldOf(wid), i = MQ.WORLDS.indexOf(w), next = MQ.WORLDS[i + 1], g = (S().gates || {})[wid];
    sheet('<div style="text-align:center"><div style="font-size:64px">📝</div><h3>מבחן סוף ' + esc(w.name) + '</h3>' +
      '<p style="line-height:1.7">' + GM.GATE_N + ' שאלות מכל הנושאים של העולם, בלי שעון ובלי רמזים.<br>צריך <b>' + GM.GATE_PASS + ' ומעלה</b> כדי לעבור' + (next ? ' ל<b>' + esc(next.name) + '</b>' : '') + '.<br>את התשובות רואים רק בסוף.</p>' +
      (g ? '<p class="mini">השיא שלך: <b>' + g.best + '</b> · ניסיונות: ' + g.tries + '</p>' : '<p class="mini">מעבר ראשון = 💎 ' + GM.GATE_PRIZE + ' יהלומים</p>') +
      '<button class="btn gold" data-a="gateGo" data-v="' + wid + '">📝 אני מוכן, להתחיל!</button><button class="btn ghost" data-a="closeSheet" style="margin-top:8px">עוד לא</button></div>', true);
  }
  function startGate(wid) {
    closeSheet();
    if (!GM.gateReady(wid)) return;
    const ids = GM.skillsOf(wid).map((x) => x.id);
    startSession('exam', { gate: wid, queue: examQuestions(GM.GATE_N, 'gate', ids), log: [], limit: 0 });
    setTimeout(() => banner('📝 מבחן סוף עולם — בהצלחה!<small>צריך ' + GM.GATE_PASS + ' כדי לעבור · את התשובות רואים בסוף</small>', 't1'), 200);
  }
  function gateEnd(s) {
    const wid = s.gate, w = worldOf(wid);
    const n = s.queue.length, c = s.correct, score = Math.round((c / n) * 100);
    const by = {};
    s.log.forEach((x) => { const o = by[x.q.skill] = by[x.q.skill] || { c: 0, n: 0 }; o.n++; if (x.ok) o.c++; });
    S().mistakes = (S().mistakes || []).concat(s.log.filter((x) => !x.ok).map((x) => x.q.skill)).slice(-40);
    const r = GM.gateResult(wid, score);
    const R = { score, n, c, secs: Math.round((Date.now() - s.start) / 1000), timeUp: false, by, gems: r.gems, log: s.log, rest: [] };
    lastExam = R;
    session = null;
    const tier = gradeTier(score);
    let h = '<div class="screen"><div class="scroll" style="padding-bottom:30px"><div class="end exam-end">';
    if (r.pass) {
      h += danceHtml(S().dance || 'dance_wiggle', 110) + '<div class="exam-grade g1"><b>' + score + '</b><small>עברת! 🎓</small></div>' +
        '<h2 style="margin:6px 0">' + (r.next ? 'העולם ' + esc(r.next.name) + ' פתוח בשבילך! ' + r.next.emoji : 'סיימת את כל העולמות! 👑') + '</h2>' +
        '<p class="mini">' + c + ' נכונות מתוך ' + n + '</p>' + (r.gems ? '<div class="reward-line">💎 +' + r.gems + ' יהלומים</div>' : '');
    } else {
      const weak = Object.keys(by).filter((id) => by[id].c < by[id].n).sort((a, b) => by[a].c / by[a].n - by[b].c / by[b].n);
      h += mascot(110, 'sad') + '<div class="exam-grade g' + tier + '"><b>' + score + '</b><small>עוד לא ' + GM.GATE_PASS + ' — כמעט! 💪</small></div>' +
        '<p class="mini">' + c + ' נכונות מתוך ' + n + ' · צריך ' + Math.ceil((GM.GATE_PASS / 100) * n) + ' כדי לעבור</p>' +
        '<div class="card gate-weak"><h3>🎯 כדאי לחזור על:</h3>' + weak.map((id) => { const x = MQ.skillById[id]; return '<button class="gw-row" data-a="skill" data-v="' + id + '"><span>' + x.icon + ' ' + esc(x.name) + '</span><b class="bad">' + by[id].c + '/' + by[id].n + '</b><span class="gw-go">לתרגל ←</span></button>'; }).join('') +
        '<div class="mini" style="margin-top:6px">מתרגלים, ואז מנסים שוב מתי שרוצים 🙂</div></div>';
    }
    h += examDetailsHtml(R) +
      '<div class="grid2" style="margin-top:14px">' + (r.pass ? '<button class="btn" data-a="home">🗺️ למסלול</button>' : '<button class="btn gold" data-a="gate" data-v="' + wid + '">🔁 לנסות שוב</button>') +
      '<button class="btn ghost" data-a="' + (r.pass ? 'examPrint' : 'home') + '">' + (r.pass ? '🖨️ להדפיס' : '🗺️ למסלול') + '</button></div></div></div></div>';
    app.innerHTML = h; keyHandler = null; window.scrollTo(0, 0);
    if (r.pass) { sfx.win(); confetti(150); fireworks(4); danceTune(); } else sfx.bad();
  }

  /* ===================== 🎮 mini games: number maze, falling numbers, fraction station ===================== */
  function mgState() {
    const s = S(); s.mg = s.mg || {};
    ['maze', 'fall', 'frac'].forEach((k) => { s.mg[k] = s.mg[k] || { plays: 0, best: 0, day: '', today: 0 }; });
    return s.mg;
  }
  // diamonds only for the first 5 games of each kind every day
  function mgReward(kind, gems) {
    const m = mgState()[kind], t = GM.today();
    if (m.day !== t) { m.day = t; m.today = 0; }
    m.today++; m.plays++;
    const g = m.today <= 5 ? Math.max(0, Math.round(gems)) : 0;
    S().gems += g; GM.save(); return g;
  }
  // how hard: the highest world the player has started (or the world they started from)
  function mgLevel() {
    let lv = Math.max(0, MQ.WORLDS.findIndex((w) => w.id === (S().startWorld || 'w1')));
    MQ.WORLDS.forEach((w, i) => { if (GM.skillsOf(w.id).some((x) => GM.sk(x.id).lvl >= 1)) lv = Math.max(lv, i); });
    return lv;
  }
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fmtN = (n) => (n < 0 ? '−' + -n : String(n));
  const askQ = (q) => (q.includes('=') ? q : q + ' = ?');
  const par = (n) => (n < 0 ? '(' + fmtN(n) + ')' : String(n));
  function mgQ(lv) {
    const t = Math.random();
    if (lv <= 0) { if (t < 0.55) { const a = rint(1, 10), b = rint(1, 10); return { q: a + ' + ' + b, a: a + b }; } const a = rint(5, 20), b = rint(1, a); return { q: a + ' − ' + b, a: a - b }; }
    if (lv === 1) {
      if (t < 0.4) { const a = rint(10, 60), b = rint(5, 39); return { q: a + ' + ' + b, a: a + b }; }
      if (t < 0.7) { const a = rint(20, 99), b = rint(5, a); return { q: a + ' − ' + b, a: a - b }; }
      const a = rint(2, 5), b = rint(2, 10); return { q: a + ' × ' + b, a: a * b };
    }
    if (lv <= 3) {
      if (t < 0.45) { const a = rint(2, 10), b = rint(2, 10); return { q: a + ' × ' + b, a: a * b }; }
      if (t < 0.75) { const b = rint(2, 10), c = rint(2, 10); return { q: b * c + ' ÷ ' + b, a: c }; }
      const a = rint(100, 500), b = rint(50, 400); return { q: a + ' + ' + b, a: a + b };
    }
    if (lv <= 5) {
      if (t < 0.3) { const a = rint(11, 25), b = rint(3, 9); return { q: a + ' × ' + b, a: a * b }; }
      if (t < 0.55) { const b = rint(3, 12), c = rint(6, 25); return { q: b * c + ' ÷ ' + b, a: c }; }
      if (t < 0.8) { const a = rint(2, 9), b = rint(2, 9), c = rint(2, 20); return { q: a + ' × ' + b + ' + ' + c, a: a * b + c }; }
      const a = rint(2, 9) * 10, b = rint(2, 9); return { q: a + ' × ' + b, a: a * b };
    }
    if (t < 0.3) { const a = rint(-12, 12), b = rint(-12, 12); return { q: par(a) + ' + ' + par(b), a: a + b }; }
    if (t < 0.5) { const a = rint(2, 13); return { q: a + '²', a: a * a }; }
    if (t < 0.75) { const x = rint(2, 12), a = rint(2, 9), b = rint(1, 30); return { q: a + 'x + ' + b + ' = ' + (a * x + b) + ',  x = ?', a: x }; }
    const a = rint(-9, -2), b = rint(2, 9); return { q: par(a) + ' × ' + b, a: a * b };
  }
  // wrong answers that look right
  function mgWrong(a, k) {
    const out = new Set();
    let guard = 0;
    while (out.size < k && guard++ < 100) { const w = a + rng.pick([-10, -2, -1, 1, 2, 10, -3, 3, 5, -5]); if (w !== a && (a < 0 || w >= 0)) out.add(w); }
    return [...out];
  }
  function mgTop(title, right) {
    return '<div class="lesson-top"><button class="x" data-a="mgQuit">✕</button><div class="grow mg-title">' + title + '</div>' + (right || '') + '</div>';
  }
  function mgToast(txt, bad) {
    const t = document.createElement('div'); t.className = 'mg-toast' + (bad ? ' bad' : ''); t.innerHTML = txt;
    document.body.appendChild(t); setTimeout(() => t.remove(), 1400);
  }
  function mgCardHtml() {
    const m = mgState();
    const g = (id, e, n, d, best) => '<button class="mg-pick" data-a="mg" data-v="' + id + '"><span class="e">' + e + '</span><b>' + n + '</b><small>' + d + '</small>' + (best ? '<small class="mg-best">🏅 ' + best + '</small>' : '') + '</button>';
    return '<div class="card"><h3 style="margin-top:0">🎮 משחקים</h3><div class="mg-picks">' +
      g('maze', '🧩', 'מבוך המספרים', 'פותרים ובוחרים לאן ללכת', m.maze.best ? mmss(m.maze.best) : '') +
      g('fall', '🌧️', 'נפילת מספרים', 'פותרים לפני שזה נוחת', m.fall.best) +
      g('frac', '🍕', 'תחנת שברים', 'חותכים פיצות ועוגות', m.frac.best ? m.frac.best + '/8' : '') + '</div></div>';
  }
  function mgEnd(e, title, lines, gems, again) {
    app.innerHTML = '<div class="screen"><div class="scroll"><div class="end">' + e + '<h1>' + title + '</h1>' + lines +
      (gems ? '<div class="reward-line">💎 +' + gems + ' יהלומים</div>' : '') +
      '<div class="grid2" style="margin-top:14px"><button class="btn gold" data-a="mg" data-v="' + again + '">🔁 עוד פעם</button><button class="btn ghost" data-a="tab" data-v="challenges">⚡ לאתגרים</button></div></div></div></div>';
    keyHandler = (ev) => { if (ev.key === 'Enter') act.mg(again); };
  }

  /* 🧩 number maze: every step, solve and pick the door with the right answer */
  let MZ = null;
  const MZ_N = 5;
  const DIRS = { up: [-1, 0, '⬆️'], down: [1, 0, '⬇️'], left: [0, -1, '⬅️'], right: [0, 1, '➡️'] };
  function mazeStart() {
    let r = MZ_N - 1, c = MZ_N - 1; const path = [[r, c]];
    while (r > 0 || c > 0) { if (r > 0 && (c === 0 || Math.random() < 0.5)) r--; else c--; path.push([r, c]); }
    MZ = { path, i: 0, hearts: 3, lv: mgLevel(), start: Date.now(), q: null, opts: [] };
    mazeStep();
  }
  function mazeStep() {
    const [r, c] = MZ.path[MZ.i], [nr, nc] = MZ.path[MZ.i + 1], prev = MZ.path[MZ.i - 1];
    const good = Object.keys(DIRS).find((k) => DIRS[k][0] === nr - r && DIRS[k][1] === nc - c);
    const others = rng.shuffle(Object.keys(DIRS).filter((k) => {
      if (k === good) return false;
      const rr = r + DIRS[k][0], cc = c + DIRS[k][1];
      return rr >= 0 && cc >= 0 && rr < MZ_N && cc < MZ_N && !(prev && prev[0] === rr && prev[1] === cc);
    })).slice(0, 2);
    MZ.q = mgQ(MZ.lv);
    const wrongs = mgWrong(MZ.q.a, others.length);
    MZ.opts = [{ d: good, v: MZ.q.a, ok: true }].concat(others.map((d, i) => ({ d, v: wrongs[i], ok: false })));
    mazeRender();
  }
  function mazeRender(anim) {
    const [r, c] = MZ.path[MZ.i];
    const seen = new Set(MZ.path.slice(0, MZ.i + 1).map(([a, b]) => a + ',' + b));
    let grid = '';
    for (let y = 0; y < MZ_N; y++) for (let x = 0; x < MZ_N; x++) {
      const here = y === r && x === c, exit = y === 0 && x === 0;
      grid += '<div class="mz-cell' + (seen.has(y + ',' + x) ? ' seen' : '') + (here ? ' here' : '') + (exit ? ' exit' : '') + '">' + (here ? mascot(38, anim ? 'sad' : 'happy') : exit ? '🚪' : '') + '</div>';
    }
    const pad = {};
    MZ.opts.forEach((o, i) => { pad[o.d] = '<button class="mz-dir" data-a="mzGo" data-v="' + i + '"><span>' + DIRS[o.d][2] + '</span><b dir="ltr">' + fmtN(o.v) + '</b></button>'; });
    const cell = (k) => pad[k] || '<div></div>';
    app.innerHTML = '<div class="screen mg-screen">' + mgTop('🧩 מבוך המספרים', '<div class="mg-hearts">' + '❤️'.repeat(MZ.hearts) + '🤍'.repeat(3 - MZ.hearts) + '</div>') +
      '<div class="mz-map' + (anim ? ' ' + anim : '') + '" dir="ltr">' + grid + '</div>' +
      '<div class="mg-q"><span class="mini">פותרים ובוחרים את הדלת עם התשובה הנכונה 🚪</span><b dir="ltr">' + askQ(MZ.q.q) + '</b></div>' +
      '<div class="mz-pad" dir="ltr"><div></div>' + cell('up') + '<div></div>' + cell('left') + '<div class="mz-mid"><b>' + (MZ.path.length - 1 - MZ.i) + '</b><small>צעדים</small></div>' + cell('right') + '<div></div>' + cell('down') + '<div></div></div></div>';
    keyHandler = (e) => {
      const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
      const i = MZ.opts.findIndex((o) => o.d === k); if (i >= 0) { e.preventDefault(); mazeGo(i); }
    };
  }
  function mazeGo(i) {
    if (!MZ) return;
    const o = MZ.opts[+i]; if (!o) return;
    if (o.ok) {
      MZ.i++; sfx.tap();
      if (MZ.i >= MZ.path.length - 1) return mazeEnd(true);
      mazeStep();
    } else {
      MZ.hearts--; sfx.bad();
      const right = fmtN(MZ.q.a);
      if (MZ.hearts <= 0) return mazeEnd(false);
      mazeStep(); mazeRender('bump');
      mgToast('🧱 קיר! התשובה הייתה <b dir="ltr">' + right + '</b>', true);
    }
  }
  function mazeEnd(win) {
    const secs = Math.round((Date.now() - MZ.start) / 1000), hearts = MZ.hearts; MZ = null;
    const m = mgState().maze;
    let rec = false;
    if (win && (!m.best || secs < m.best)) { m.best = secs; rec = true; }
    const gems = win ? mgReward('maze', 20 + hearts * 10) : (GM.save(), 0);
    if (win) { sfx.win(); confetti(rec ? 120 : 60); }
    mgEnd(win ? mascot(110, 'star') : mascot(110, 'sad'), win ? 'יצאת מהמבוך! 🚪' : 'נגמרו הלבבות 😅',
      '<p class="mini">' + (win ? '⏱️ ' + mmss(secs) + ' · ' + '❤️'.repeat(hearts) + (rec ? '<br>🏅 שיא חדש!' : '') : 'עוד קצת תרגול ואתה יוצא! 💪') + '</p>', gems, 'maze');
  }

  /* 🌧️ falling numbers: exercises fall from the sky, type the answer before they land */
  let FL = null;
  function fallStart() {
    FL = { lv: mgLevel(), items: [], score: 0, lives: 3, input: '', nextAt: 0, t0: Date.now(), timer: null, id: 0 };
    const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', FL.lv >= 6 ? '−' : '', '0', '⌫'];
    app.innerHTML = '<div class="screen mg-screen">' + mgTop('🌧️ נפילת מספרים', '<div class="mg-score" id="flScore">⭐ 0</div><div class="mg-hearts" id="flLives">❤️❤️❤️</div>') +
      '<div class="fl-sky" id="flSky"><div class="fl-ground"></div></div>' +
      '<div class="fl-input" id="flIn" dir="ltr">?</div>' +
      '<div class="fl-keys" dir="ltr">' + keys.map((k) => (k ? '<button data-a="flKey" data-v="' + k + '">' + k + '</button>' : '<span></span>')).join('') + '</div></div>';
    keyHandler = (e) => { if (/^[0-9]$/.test(e.key)) flKey(e.key); else if (e.key === 'Backspace') flKey('⌫'); else if (e.key === '-' && FL && FL.lv >= 6) flKey('−'); };
    FL.timer = setInterval(flTick, 50);
  }
  function flTick() {
    if (!FL) return;
    const sky = document.getElementById('flSky'); if (!sky) { clearInterval(FL.timer); FL = null; return; }
    const now = Date.now(), el = (now - FL.t0) / 1000;
    if (now >= FL.nextAt && FL.items.length < 5) {
      const q = mgQ(FL.lv), it = { id: ++FL.id, q, y: -8, x: 6 + Math.random() * 62 };
      FL.items.push(it);
      const d = document.createElement('div'); d.className = 'fl-drop'; d.id = 'fl' + it.id; d.style.left = it.x + '%'; d.style.top = it.y + '%';
      d.innerHTML = '<span dir="ltr">' + q.q + '</span>'; sky.appendChild(d);
      FL.nextAt = now + Math.max(1500, 3400 - el * 30);
    }
    const sp = 0.3 + el * 0.004;
    for (const it of FL.items.slice()) {
      it.y += sp;
      const d = document.getElementById('fl' + it.id); if (d) d.style.top = it.y + '%';
      if (it.y >= 84) flMiss(it);
    }
  }
  function flKey(k) {
    if (!FL) return;
    if (k === '⌫') FL.input = FL.input.slice(0, -1);
    else if (k === '−') FL.input = FL.input.startsWith('−') ? FL.input.slice(1) : '−' + FL.input;
    else if (FL.input.replace('−', '').length < 5) FL.input += k;
    sfx.tap();
    const v = FL.input === '' || FL.input === '−' ? null : (FL.input.startsWith('−') ? -1 : 1) * +FL.input.replace('−', '');
    const hit = v === null ? null : FL.items.filter((it) => it.q.a === v).sort((a, b) => b.y - a.y)[0];
    if (hit) {
      FL.items = FL.items.filter((x) => x !== hit); FL.score++; FL.input = '';
      const d = document.getElementById('fl' + hit.id);
      if (d) { const r = d.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 10, 60, ['⭐', '✨']); d.classList.add('pop'); setTimeout(() => d.remove(), 300); }
      sfx.win && partySound(Math.min(FL.score, 6), 0);
      const sc = document.getElementById('flScore'); if (sc) sc.textContent = '⭐ ' + FL.score;
    }
    const inp = document.getElementById('flIn'); if (inp) inp.textContent = FL.input || '?';
  }
  function flMiss(it) {
    FL.items = FL.items.filter((x) => x !== it); FL.lives--;
    const d = document.getElementById('fl' + it.id); if (d) { d.classList.add('splash'); setTimeout(() => d.remove(), 400); }
    sfx.bad();
    mgToast('💧 ' + '<span dir="ltr">' + it.q.q + ' = ' + fmtN(it.q.a) + '</span>', true);
    const l = document.getElementById('flLives'); if (l) l.textContent = '❤️'.repeat(Math.max(0, FL.lives)) + '🤍'.repeat(3 - Math.max(0, FL.lives));
    if (FL.lives <= 0) fallEnd();
  }
  function fallEnd() {
    clearInterval(FL.timer); const sc = FL.score; FL = null;
    const m = mgState().fall, rec = sc > m.best;
    if (rec) m.best = sc;
    const gems = mgReward('fall', Math.min(60, sc * 3));
    if (sc) { sfx.win(); confetti(rec ? 110 : 40); }
    mgEnd(mascot(110, rec ? 'wow' : 'happy'), '⭐ ' + sc + ' תרגילים', '<p class="mini">' + (rec ? '🏅 שיא חדש!' : 'השיא שלך: ' + m.best) + '</p>', gems, 'fall');
  }

  /* 🍕 fraction station: color slices, or name the colored part */
  let FR = null;
  const FR_ROUNDS = 8;
  const gcdN = (a, b) => (b ? gcdN(b, a % b) : a);
  function fracStart() { FR = { round: 0, score: 0, lv: mgLevel() }; fracNext(); }
  function fracNext() {
    if (FR.round >= FR_ROUNDS) return fracEnd();
    FR.round++;
    const lv = FR.lv;
    const d = rng.pick(lv <= 1 ? [2, 3, 4, 6, 8] : [3, 4, 5, 6, 8, 10, 12]);
    const n = rint(1, d - 1);
    const mult = lv >= 4 && d <= 6 && Math.random() < 0.5 ? rng.pick([2, 3].filter((m) => d * m <= 12)) : 1;
    const kind = lv >= 2 && Math.random() < 0.4 ? 'name' : 'color';
    const food = rng.pick(['pizza', 'cake']);
    FR.cur = { kind, n, d, slices: d * mult, need: n * mult, on: new Set(), food, done: false };
    if (kind === 'name') {
      for (let i = 0; i < n * mult; i++) FR.cur.on.add(i);
      const g = gcdN(n, d), right = (n / g) + '/' + (d / g);
      const cand = [(d - n) + '/' + d, n + '/' + (d + 1), (n + 1) + '/' + d, Math.max(1, n - 1) + '/' + d, d + '/' + n].filter((x) => { const [a, b] = x.split('/').map(Number); return b > 0 && a / b !== n / d; });
      FR.cur.opts = rng.shuffle([right].concat(rng.shuffle([...new Set(cand)]).slice(0, 2)));
      FR.cur.right = right;
    }
    fracRender();
  }
  function fracPie(c) {
    const N = c.slices, R = 92, cx = 100, cy = 100, pz = c.food === 'pizza';
    let s = '<circle cx="100" cy="100" r="98" fill="' + (pz ? '#d97706' : '#f9a8d4') + '"/>';
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / N) * 2 * Math.PI - Math.PI / 2;
      const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0), x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
      const on = c.on.has(i), am = (a0 + a1) / 2;
      const fill = pz ? (on ? '#f97316' : '#fde68a') : (on ? '#ec4899' : '#fef3c7');
      s += '<path class="fr-slice' + (on ? ' on' : '') + '" ' + (c.kind === 'color' && !c.done ? 'data-a="frSlice" data-v="' + i + '" ' : '') + 'd="M' + cx + ' ' + cy + ' L' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + R + ' ' + R + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Z" fill="' + fill + '" stroke="' + (pz ? '#b45309' : '#db2777') + '" stroke-width="2.5"/>';
      if (on) s += pz ? '<circle cx="' + (cx + R * 0.6 * Math.cos(am)).toFixed(1) + '" cy="' + (cy + R * 0.6 * Math.sin(am)).toFixed(1) + '" r="' + Math.max(4, 14 - N) + '" fill="#dc2626" pointer-events="none"/>'
        : '<text x="' + (cx + R * 0.62 * Math.cos(am)).toFixed(1) + '" y="' + (cy + R * 0.62 * Math.sin(am) + 6).toFixed(1) + '" text-anchor="middle" font-size="' + Math.max(10, 22 - N) + '" pointer-events="none">🍓</text>';
    }
    return '<svg class="fr-pie" viewBox="0 0 200 200" width="230" height="230">' + s + '</svg>';
  }
  function fracRender(msg) {
    const c = FR.cur, food = c.food === 'pizza' ? 'הפיצה' : 'העוגה';
    const ask = c.kind === 'color'
      ? 'צבעו <b class="fr-frac" dir="ltr">' + c.n + '/' + c.d + '</b> מ' + food + ' <small>(לוחצים על פרוסות)</small>'
      : 'איזה חלק מ' + food + ' צבוע?';
    const foot = c.done ? '<button class="btn" data-a="frNext">' + (FR.round >= FR_ROUNDS ? 'לתוצאה 🏁' : 'הבא ←') + '</button>'
      : c.kind === 'color' ? '<div class="mini">צבעת ' + c.on.size + ' מתוך ' + c.slices + ' פרוסות</div><button class="btn ok" data-a="frCheck" ' + (c.on.size ? '' : 'disabled') + '>בדיקה</button>'
        : '<div class="fr-opts">' + c.opts.map((o, i) => '<button class="btn ghost" data-a="frPick" data-v="' + i + '" dir="ltr">' + o + '</button>').join('') + '</div>';
    app.innerHTML = '<div class="screen mg-screen">' + mgTop('🍕 תחנת שברים', '<div class="mg-score">' + FR.round + '/' + FR_ROUNDS + ' · ⭐ ' + FR.score + '</div>') +
      '<div class="fr-ask">' + ask + '</div><div class="fr-wrap">' + fracPie(c) + '</div>' + (msg || '') + '<div class="fr-foot">' + foot + '</div></div>';
    keyHandler = (e) => { if (e.key === 'Enter') { if (c.done) act.frNext(); else if (c.kind === 'color' && c.on.size) act.frCheck(); } };
  }
  function fracResult(ok, why) {
    const c = FR.cur; c.done = true;
    if (ok) { FR.score++; sfx.win(); confetti(25); } else sfx.bad();
    fracRender('<div class="fr-msg ' + (ok ? 'ok' : 'bad') + '">' + (ok ? '✅ נכון! ' : '❌ ') + why + '</div>');
  }
  function fracEnd() {
    const sc = FR.score; FR = null;
    const m = mgState().frac, rec = sc > m.best; if (rec) m.best = sc;
    const gems = mgReward('frac', sc * 5);
    if (sc >= 6) { sfx.win(); confetti(80); }
    mgEnd(mascot(110, sc >= 6 ? 'star' : 'happy'), '🍕 ' + sc + ' מתוך ' + FR_ROUNDS, '<p class="mini">' + (rec ? '🏅 שיא חדש!' : 'השיא שלך: ' + m.best + '/' + FR_ROUNDS) + '</p>', gems, 'frac');
  }
  /* ❓ question of the day: one question a day, a streak of days, a bonus every 7 days */
  function qodState() {
    const s = S(), t = GM.today();
    s.qod = s.qod || { day: '', streak: 0, best: 0, last: '' };
    const Q = s.qod;
    if (Q.day !== t) {
      const q = mgQ(Math.min(mgLevel() + 1, 7));
      Q.day = t; Q.q = q.q; Q.a = q.a; Q.opts = rng.shuffle([q.a].concat(mgWrong(q.a, 3))); Q.done = false; Q.ok = false;
      const y = GM.today(Date.now() - 86400000);
      if (Q.last !== y && Q.last !== t) Q.streak = 0;   // missed a day
      GM.save();
    }
    return Q;
  }
  function qodCardHtml() {
    const Q = qodState();
    return '<div class="card row qod-card" data-a="qod"><span class="big-emoji">❓</span><div class="grow"><b>שאלת היום</b> <span class="mini">· 🔥 ' + Q.streak + ' ימים ברצף</span><div class="mini">' +
      (Q.done ? (Q.ok ? '✅ ענית נכון היום! שאלה חדשה מחר' : '❌ לא הפעם — שאלה חדשה מחר') : 'שאלה אחת ביום · 25💎 · כל 7 ימים ברצף בונוס 100💎!') + '</div></div>' +
      (Q.done ? '' : '<button class="btn small gold">לענות!</button>') + '</div>';
  }
  function qodSheet(msg) {
    const Q = qodState();
    let body = '<div style="text-align:center"><div style="font-size:46px">❓</div><h3 style="margin:2px 0">שאלת היום</h3><div class="mini">🔥 ' + Q.streak + ' ימים ברצף · השיא: ' + Q.best + '</div>' +
      '<div class="qod-q" dir="ltr">' + askQ(Q.q) + '</div>';
    if (Q.done) body += (msg || '<div class="fr-msg ' + (Q.ok ? 'ok' : 'bad') + '">' + (Q.ok ? '✅ נכון!' : '❌ התשובה: <b dir="ltr">' + fmtN(Q.a) + '</b>') + '</div>') + '<p class="mini">שאלה חדשה מחכה לך מחר 🌅</p>';
    else body += '<div class="qod-opts">' + Q.opts.map((o, i) => '<button class="btn ghost" data-a="qodPick" data-v="' + i + '" dir="ltr">' + fmtN(o) + '</button>').join('') + '</div><p class="mini">יש רק ניסיון אחד — תחשוב טוב! 🤔</p>';
    body += '<button class="btn ghost" data-a="closeSheet">סגירה</button></div>';
    sheet(body, true);
  }
  function qodPick(i) {
    const Q = qodState(); if (Q.done) return;
    Q.done = true; Q.ok = Q.opts[+i] === Q.a;
    let msg;
    if (Q.ok) {
      Q.streak++; Q.last = Q.day; Q.best = Math.max(Q.best, Q.streak);
      const bonus = Q.streak % 7 === 0 ? 100 : 0;
      S().gems += 25 + bonus; sfx.win(); confetti(bonus ? 140 : 60); if (bonus) fireworks(3);
      msg = '<div class="fr-msg ok">✅ נכון! +25💎' + (bonus ? '<br>🔥 ' + Q.streak + ' ימים ברצף — בונוס +100💎!' : '') + '</div>';
    } else {
      Q.streak = 0; Q.last = Q.day; sfx.bad();
      msg = '<div class="fr-msg bad">❌ התשובה הייתה <b dir="ltr">' + fmtN(Q.a) + '</b><br>הרצף מתחיל מחדש מחר 💪</div>';
    }
    GM.save(); qodSheet(msg); render();
  }
  function mgStop() {
    if (FL) { clearInterval(FL.timer); FL = null; }
    MZ = null; FR = null;
  }

  /* ===================== 💃 victory dances ===================== */
  function danceHtml(id, size) {
    const d = (id || 'dance_wiggle').replace('dance_', '');
    return '<div class="dance-stage d-' + d + '">' + (d === 'disco' ? '<div class="disco-ball">🌟</div><div class="disco-lights"></div>' : '') +
      '<div class="dance-pi">' + mascot(size || 120, 'star') + '</div>' + (d === 'floss' ? '' : '') + '</div>';
  }
  function danceShow(id) {
    const it = GM.SHOP.find((x) => x.id === id) || { n: 'נענוע', e: '🎶' };
    sheet('<div style="text-align:center">' + danceHtml(id, 120) + '<h3>' + it.e + ' ' + it.n + '</h3><p class="mini">זה הריקוד שפאי יעשה אחרי כל שיעור מושלם 💯</p><button class="btn" data-a="closeSheetRender">מגניב! 😎</button></div>', true);
    danceTune();
  }
  function danceTune() {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + 0.05;
    [523, 659, 784, 659, 523, 659, 784, 1046].forEach((f, i) => osc(a, f, t0 + i * 0.16, 0.14, 'square', 0.05));
  }

  /* ===================== 👹 boss battle at the end of every world ===================== */
  function bossNodeHtml(w) {
    const [e, n] = GM.BOSSES[w.id] || ['👹', 'הבוס'];
    const ready = GM.bossReady(w.id), beat = GM.bossBeaten(w.id);
    return '<div class="boss-node ' + (ready ? '' : 'locked ') + (beat ? 'beat' : '') + '" style="--c:' + w.color + ';--cd:' + w.dark + '">' +
      '<button class="boss-btn" data-a="' + (ready ? 'boss' : 'bossLocked') + '" data-v="' + w.id + '"><span class="boss-e">' + (ready ? e : '🔒') + '</span>' + (beat ? '<span class="boss-crown">👑</span>' : '') + '</button>' +
      '<div class="node-label">' + (beat ? '⚔️ ניצחת את ' : '👹 בוס: ') + n + '</div></div>';
  }
  function bossPanelHtml(s) {
    const [e, n] = GM.BOSSES[s.world];
    const hp = GM.BOSS_HITS - s.bossHit;
    return '<div class="boss-panel" id="bossPanel"><span class="bp-e" id="bossE">' + e + '</span><div class="grow"><div class="bp-name">' + n + '</div>' +
      '<div class="bp-hp"><i style="width:' + (hp / GM.BOSS_HITS) * 100 + '%"></i><span>❤️ ' + hp + '/' + GM.BOSS_HITS + '</span></div>' +
      '<div class="bp-me">הלבבות שלך: ' + '❤️'.repeat(s.hearts) + '🤍'.repeat(GM.BOSS_HEARTS - s.hearts) + '</div></div></div>';
  }
  function bossQuestions(wid, k) {
    const sks = GM.skillsOf(wid), list = [];
    for (let i = 0; i < k; i++) { const sk = rng.pick(sks); list.push({ skill: sk.id, d: Math.min(3, Math.max(2, MQ.diffForLevel(GM.sk(sk.id).lvl))) }); }
    return genQuestions(list);
  }
  function startBoss(wid) {
    closeSheet();
    if (!GM.bossReady(wid)) return;
    startSession('boss', { world: wid, bossHit: 0, hearts: GM.BOSS_HEARTS, queue: bossQuestions(wid, 14) });
    const [e, n] = GM.BOSSES[wid];
    setTimeout(() => banner(e + ' ' + n + ' הופיע!<small>10 תשובות נכונות ברצף מנצחות אותו. טעות = הוא מתרפא!</small>', 't1'), 200);
  }
  function bossAfterAnswer(ok) {
    const s = session;
    if (ok) s.bossHit++; else { s.bossHit = 0; s.hearts--; }
    const p = document.getElementById('bossPanel'); if (p) p.outerHTML = bossPanelHtml(s);
    const be = document.getElementById('bossE'); if (be) { be.classList.add(ok ? 'hit' : 'laugh'); }
  }
  function bossEnd() {
    const s = session; const wid = s.world; const [e, n] = GM.BOSSES[wid];
    const won = s.bossHit >= GM.BOSS_HITS;
    session = null;
    let h = '<div class="screen"><div class="end">';
    if (won) {
      const r = GM.bossWin(wid);
      const ach = GM.checkAch ? GM.checkAch() : [];
      h += '<div class="boss-defeat"><span class="bd-boss">' + e + '</span><span class="bd-pi">' + mascot(120, 'star') + '</span></div>' +
        '<h1>ניצחת את ' + n + '! ⚔️</h1>' +
        (r.first ? '<p style="font-size:18px">פרס מיוחד על הניצחון הראשון!</p>' : '<p>ניצחת אותו שוב — אלוף!</p>') +
        '<div class="reward-line">💎 +' + r.gems + ' יהלומים</div>' + (r.first ? '<div class="reward-line" style="animation-delay:.2s">👑 כתר ניצחון על המסלול</div>' : '') +
        (worldDone(wid) ? '<div class="reward-line" style="animation-delay:.35s">🏅 התעודה שלך עודכנה! <button class="btn small gold" data-a="cert" data-v="' + wid + '">לתעודה</button></div>' : '') + eventsHtml(ach);
      sfx.win(); confetti(150); fireworks(5);
    } else {
      h += '<div style="font-size:100px">' + e + '</div><h1>' + n + ' ניצח הפעם 😅</h1><p>הגעת עד ' + (s.bestHit || 0) + ' תשובות ברצף. תתאמן עוד קצת בנושאים — ונסה שוב!</p>';
      sfx.bad();
    }
    h += '<button class="btn" data-a="home">למסלול</button><div style="height:8px"></div><button class="btn ghost" data-a="bossAgain" data-v="' + wid + '">⚔️ עוד קרב</button></div></div>';
    app.innerHTML = h;
    keyHandler = (ev) => { if (ev.key === 'Enter') act.home(); };
  }

  /* ===================== 👫 online: play a level together with up to 5 friends (room code, peer to peer) ===================== */
  // PeerJS's free broker only introduces the devices; the game data then goes directly between them.
  // The one who opens the room is the "host": every friend connects to the host, and the host passes the news on to everyone.
  // Nothing is stored on any server. Only first names are exchanged between the friends in the room.
  const DUO_PREFIX = 'mathquest-ari-duo-', DUO_LEN = 10, DUO_MAX = 5;
  let DUO = null;
  function loadPeerJs() {
    if (window.Peer) return Promise.resolve();
    return new Promise((ok, bad) => {
      const sc = document.createElement('script'); sc.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
      sc.onload = () => ok(); sc.onerror = () => bad(new Error('load')); document.head.appendChild(sc);
    });
  }
  const myName = () => (S().name || 'שחקן').slice(0, 20);
  const newPlayer = (id, name) => ({ id, name: String(name || 'חבר').slice(0, 20), ans: [], done: null, lost: false });
  // everyone in the room but me, in the order they joined
  const duoOthers = () => (DUO ? DUO.players.filter((p) => p.id !== DUO.me) : []);
  const duoActive = () => duoOthers().filter((p) => !p.lost);
  const duoPlayer = (id) => (DUO ? DUO.players.find((p) => p.id === id) : null);
  const duoHostName = () => { const h = duoPlayer('h'); return h ? h.name : 'החבר'; };
  // "דנה", "דנה ויואב", "דנה, יואב ומיכל"
  function duoNames(list) {
    const n = list.map((p) => esc(p.name));
    return n.length <= 1 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' ו' + n[n.length - 1];
  }
  // a guest talks only to the host; the host talks to all the friends
  function duoSend(m) {
    if (!DUO) return;
    (DUO.host ? DUO.conns.map((x) => x.c) : [DUO.conn]).forEach((c) => duoSendTo(c, m));
  }
  function duoSendTo(c, m) { if (c && c.open) try { c.send(m); } catch (e) { /* ignore */ } }
  function duoReset() { DUO.players.forEach((p) => { p.ans = []; p.done = null; }); DUO.my = { done: null }; DUO.resulted = false; DUO.over = false; }
  function duoScreen(inner) {
    keyHandler = null;
    app.innerHTML = '<div class="screen"><div class="scroll duo-lobby"><div class="duo-card">' + inner + '</div></div></div>';
  }
  // the "⚔️ קרב חברים" tab in the bottom bar
  function duoTabHtml() {
    return '<h2 class="title">⚔️ קרב חברים <span class="rar" style="background:#22c55e;font-size:13px">און־ליין</span></h2>' +
      '<div class="card duo-card">' + mascot(90, 'wow') + '<p>משחקים עם <b>עד ' + DUO_MAX + ' חברים</b> על אותן ' + DUO_LEN + ' שאלות, כל אחד מהטלפון שלו, ורואים בזמן אמת איך כולם מתקדמים! מי שעונה נכון על יותר — מנצח 🏆</p>' +
      '<button class="btn" data-a="duoHost">🏠 פתיחת חדר</button><div class="duo-or">או</div>' +
      '<div class="duo-join"><input class="input" id="duoCode" inputmode="numeric" maxlength="4" placeholder="קוד חדר (4 ספרות)" dir="ltr"><button class="btn gold" data-a="duoJoin">הצטרפות</button></div>' +
      '<div class="mini" id="duoMsg" style="min-height:20px;margin-top:8px;font-weight:700"></div></div>' +
      '<div class="card mini" style="line-height:1.7">💎 3 יהלומים על כל תשובה נכונה · 🏆 +20 למקום הראשון · 🤝 +15 לכולם אם בממוצע עניתם נכון על 8 ומעלה<br>🔒 שומרים על פרטיות: רק השם הפרטי עובר בין החברים בחדר, ושום דבר לא נשמר בשרת.</div>';
  }
  function duoLobby() { duoLeave(true); session = null; tab = 'duo'; render(); }
  function duoMsg(t, bad) { const m = document.getElementById('duoMsg'); if (m) { m.textContent = t; m.style.color = bad ? 'var(--bad)' : 'var(--muted)'; } }

  /* ---------- opening a room: first choose how many friends ---------- */
  function duoSizeScreen() {
    duoScreen('<div class="duo-emo">👫</div><h2>עם כמה חברים משחקים?</h2><p class="mini">החדר ייפתח, וכל חבר יצטרף עם הקוד</p><div class="duo-sizes">' +
      Array.from({ length: DUO_MAX }, (_, i) => i + 1).map((n) => '<button class="duo-size" data-a="duoOpen" data-v="' + n + '"><span>' + '🙂'.repeat(n) + '</span><b>' + (n === 1 ? 'חבר אחד' : n + ' חברים') + '</b></button>').join('') +
      '</div><button class="btn ghost" data-a="duoLeave">חזרה</button>');
  }
  function duoHost(tries, want) {
    tries = tries || 0;
    duoScreen('<div class="duo-emo">⏳</div><h2>פותחים חדר...</h2>');
    loadPeerJs().then(() => {
      const code = String(1000 + Math.floor(Math.random() * 9000));
      const peer = new window.Peer(DUO_PREFIX + code, { debug: 0 });
      DUO = { host: true, peer, code, want, me: 'h', conns: [], nextId: 1, players: [newPlayer('h', myName())], my: { done: null }, mode: 'race', playing: false };
      peer.on('open', () => duoRoomScreen());
      peer.on('connection', (c) => {
        c.on('data', (m) => duoHostData(c, m));
        c.on('close', () => duoGone(c));
        c.on('error', () => duoGone(c));
      });
      peer.on('error', (e) => {
        if (e.type === 'unavailable-id' && tries < 5) { peer.destroy(); DUO = null; duoHost(tries + 1, want); return; }
        if (DUO && DUO.conns.length && e.type !== 'network' && e.type !== 'server-error') return;   // one friend's trouble — the room goes on
        duoProblem();
      });
    }).catch(duoProblem);
  }
  const duoFriendsIn = () => DUO.players.filter((p) => p.id !== 'h' && !p.lost).length;
  // the host's room: the code, who joined, and (once someone is in) the mode and the world
  function duoRoomScreen(quiet) {
    if (!DUO || !DUO.host) return;
    const n = duoFriendsIn(), full = n >= DUO.want;
    let h = '<div class="duo-emo">🏠</div><h2>החדר פתוח!</h2><p>תגיד לחברים את הקוד:</p><div class="duo-code" dir="ltr">' + DUO.code + '</div>' +
      '<div class="duo-count">' + n + ' / ' + DUO.want + ' חברים הצטרפו</div>' + duoPeopleHtml();
    if (!full) h += '<div class="duo-wait">מחכים ל' + (DUO.want - n === 1 ? 'חבר אחד' : (DUO.want - n) + ' חברים') + '<span class="dots"></span></div>' +
      '<p class="mini">החברים לוחצים למטה על ⚔️ קרב חברים ← מקלידים את הקוד ← הצטרפות</p>';
    if (n > 0) {
      h += (full ? '<p><b>כולם כאן! 🎉</b></p>' : '<p class="mini">אפשר להתחיל כבר עכשיו, או לחכות לכולם</p>') +
        '<p>איך משחקים?</p><div class="duo-modes">' +
        '<button class="duo-mode ' + (DUO.mode === 'race' ? 'on' : '') + '" data-a="duoMode" data-v="race"><span>⚔️</span><b>מרוץ</b><small>מי עונה נכון על יותר</small></button>' +
        '<button class="duo-mode ' + (DUO.mode === 'boss' ? 'on' : '') + '" data-a="duoMode" data-v="boss"><span>👹</span><b>בוס ביחד</b><small>כולם נלחמים יחד בבוס ענק</small></button></div>' +
        '<p>בחר עולם כדי להתחיל:</p><div class="duo-worlds">' +
        MQ.WORLDS.filter((w) => GM.worldUnlocked(w.id)).map((w) => '<button class="cert-chip" style="--c:' + w.color + '" data-a="duoGo" data-v="' + w.id + '">' + w.emoji + ' ' + esc(w.name) + '</button>').join('') + '</div>';
    }
    h += '<button class="btn ghost" data-a="duoLeave">סגירת החדר</button>';
    duoScreen(h);
    if (!quiet && n > 0) sfx.win();
  }
  function duoPeopleHtml() {
    return '<div class="duo-people">' + DUO.players.filter((p) => !p.lost).map((p) => '<span class="duo-person' + (p.id === DUO.me ? ' me' : '') + '">' + (p.id === 'h' ? '👑 ' : '🙂 ') + esc(p.name) + (p.id === DUO.me ? ' (אני)' : '') + '</span>').join('') + '</div>';
  }
  function duoRoster() { return { t: 'roster', want: DUO.want, players: DUO.players.map((p) => ({ id: p.id, name: p.name, lost: p.lost })) }; }
  // messages that reach the host from one friend
  function duoHostData(c, m) {
    if (!DUO || !m || typeof m !== 'object') return;
    const entry = DUO.conns.find((x) => x.c === c), p = entry && duoPlayer(entry.id);
    if (m.t === 'hello') {
      if (entry) return;
      if (DUO.playing) { duoSendTo(c, { t: 'busy' }); setTimeout(() => c.close(), 300); return; }
      if (duoFriendsIn() >= DUO.want) { duoSendTo(c, { t: 'full' }); setTimeout(() => c.close(), 300); return; }
      const id = 'g' + DUO.nextId++;
      DUO.conns.push({ c, id }); DUO.players.push(newPlayer(id, m.name));
      duoSendTo(c, { t: 'welcome', you: id });
      duoSend(duoRoster());
      return duoRoomScreen();
    }
    if (!p) return;
    if (m.t === 'ans') { p.ans[m.i | 0] = !!m.ok; duoSend({ t: 'ans', from: p.id, i: m.i | 0, ok: !!m.ok }); duoFriendUpdate(); if (DUO.mode === 'boss') duoBossCheck(); return; }
    if (m.t === 'done') { p.done = { correct: m.correct | 0, secs: m.secs | 0 }; duoSend({ t: 'done', from: p.id, correct: p.done.correct, secs: p.done.secs }); duoFriendUpdate(); return duoMaybeResult(); }
    if (m.t === 'again') { if (!DUO.playing) act.duoAgain(); return; }
    if (m.t === 'bye') return duoGone(c);
  }
  // a friend left the host's room
  function duoGone(c) {
    if (!DUO || !DUO.host) return;
    const k = DUO.conns.findIndex((x) => x.c === c); if (k < 0) return;
    const p = duoPlayer(DUO.conns[k].id); DUO.conns.splice(k, 1);
    if (!DUO.playing && !DUO.resulted && !DUO.over) { DUO.players = DUO.players.filter((x) => x !== p); duoSend(duoRoster()); return duoRoomScreen(true); }
    p.lost = true; duoSend(duoRoster()); duoLeftNews(p);
  }
  function duoLeftNews(p) {
    if (session && session.kind === 'duo') banner('📡 ' + esc(p.name) + ' התנתק<small>ממשיכים בלעדיו</small>', 't1');
    duoFriendUpdate();
    if (DUO.mode === 'boss') duoBossCheck();
    duoMaybeResult();
  }

  /* ---------- joining a friend's room ---------- */
  function duoJoin() {
    const code = ((document.getElementById('duoCode') || {}).value || '').replace(/\D/g, '');
    if (code.length !== 4) return duoMsg('צריך קוד של 4 ספרות 🔢', true);
    duoMsg('מתחברים... 🔌');
    loadPeerJs().then(() => {
      const peer = new window.Peer({ debug: 0 });
      DUO = { host: false, peer, code, conn: null, me: null, players: [], my: { done: null }, mode: 'race', playing: false };
      const timer = setTimeout(() => { if (DUO && !DUO.me) { duoMsg('לא מצאתי חדר עם הקוד הזה 🤔 בדוק את הקוד ונסה שוב', true); duoLeave(true); } }, 9000);
      peer.on('open', () => {
        const c = peer.connect(DUO_PREFIX + code, { reliable: true });
        DUO.conn = c;
        c.on('data', duoGuestData);
        c.on('close', () => duoLost());
        c.on('error', () => duoLost());
        c.on('open', () => { clearTimeout(timer); c.send({ t: 'hello', name: myName() }); });
      });
      peer.on('error', (e) => { clearTimeout(timer); if (e.type === 'peer-unavailable') { duoMsg('לא מצאתי חדר עם הקוד הזה 🤔 בדוק את הקוד ונסה שוב', true); duoLeave(true); } else duoProblem(); });
    }).catch(duoProblem);
  }
  // messages that reach a friend from the host
  function duoGuestData(m) {
    if (!DUO || !m || typeof m !== 'object') return;
    if (m.t === 'full') { duoMsg('החדר הזה כבר מלא 🙈', true); duoLeave(true); return; }
    if (m.t === 'busy') { duoMsg('בחדר הזה כבר באמצע משחק ⏳ נסה שוב עוד מעט', true); duoLeave(true); return; }
    if (m.t === 'welcome') { DUO.me = String(m.you); return; }
    if (m.t === 'roster') {
      const old = DUO.players, first = !old.length;
      DUO.want = m.want | 0;
      DUO.players = (m.players || []).slice(0, DUO_MAX + 1).map((x) => { const was = old.find((o) => o.id === x.id); const p = was || newPlayer(String(x.id), x.name); if (x.lost && !p.lost) { p.lost = true; if (DUO.playing) duoLeftNews(p); } return p; });
      if (!DUO.playing && !DUO.resulted && !DUO.over) { if (first) sfx.win(); duoGuestWait(); }
      return;
    }
    if (m.t === 'start') return duoStart(m.seed >>> 0, String(m.world), m.mode === 'boss' ? 'boss' : 'race');
    if (m.t === 'ans') { const p = duoPlayer(m.from); if (!p || p.id === DUO.me) return; p.ans[m.i | 0] = !!m.ok; duoFriendUpdate(); if (DUO.mode === 'boss') duoBossCheck(); return; }
    if (m.t === 'done') { const p = duoPlayer(m.from); if (!p || p.id === DUO.me) return; p.done = { correct: m.correct | 0, secs: m.secs | 0 }; duoFriendUpdate(); return duoMaybeResult(); }
    if (m.t === 'again') { duoReset(); DUO.playing = false; DUO.players = DUO.players.filter((p) => !p.lost); session = null; return duoGuestWait(); }
  }
  function duoGuestWait() {
    duoScreen('<div class="duo-emo">🤝</div><h2>התחברת לחדר של ' + esc(duoHostName()) + '!</h2>' + duoPeopleHtml() +
      '<div class="duo-wait">מחכים ש' + esc(duoHostName()) + ' יבחר שלב<span class="dots"></span></div><button class="btn ghost" data-a="duoLeave">יציאה</button>');
  }
  function duoProblem() {
    duoLeave(true);
    duoScreen('<div class="duo-emo">📡</div><h2>אין חיבור</h2><p>צריך אינטרנט כדי לשחק עם חברים. בדוק את החיבור ונסה שוב.</p><button class="btn" data-a="duo">נסה שוב</button><div style="height:8px"></div><button class="btn ghost" data-a="duoLeave">חזרה</button>');
  }
  // a friend lost the host: the room is gone, but a game in progress can be finished alone
  function duoLost() {
    if (!DUO || DUO.host || DUO.closed) return;
    DUO.closed = true;
    const name = duoHostName();
    duoOthers().forEach((p) => { p.lost = true; });
    if (session && session.kind === 'duo') { banner('📡 ' + esc(name) + ' סגר את החדר<small>אפשר להמשיך לבד</small>', 't1'); duoFriendUpdate(); return; }
    if (DUO.mode === 'boss' && DUO.playing && !DUO.over && DUO.lastSession) return duoBossEnd(false);
    if (DUO.my.done) return duoMaybeResult();
    duoLeave(true);
    duoScreen('<div class="duo-emo">📡</div><h2>החדר של ' + esc(name) + ' נסגר</h2><button class="btn" data-a="duo">חדר חדש</button><div style="height:8px"></div><button class="btn ghost" data-a="duoLeave">חזרה</button>');
  }
  function duoLeave(quiet) {
    if (DUO) {
      try { if (DUO.host) DUO.conns.forEach((x) => x.c.close()); else if (DUO.conn) DUO.conn.close(); } catch (e) { /* ignore */ }
      try { DUO.peer.destroy(); } catch (e) { /* ignore */ }
    }
    DUO = null;
    if (!quiet) { session = null; tab = 'duo'; render(); }
  }

  /* ---------- playing ---------- */
  // the same seed gives everyone exactly the same questions
  function duoQuestions(seed, wid, n) {
    const R = MQ.makeRng(seed), sks = GM.skillsOf(wid), out = [];
    for (let i = 0; i < (n || DUO_LEN); i++) out.push(MQ.build(R.pick(sks).id, i < 3 ? 1 : 2, R));
    return out;
  }
  function duoStart(seed, wid, mode) {
    if (!DUO || !worldOf(wid)) return;
    DUO.world = wid; DUO.mode = mode || 'race'; DUO.playing = true; DUO.lastSession = null; duoReset();
    startSession('duo', { queue: duoQuestions(seed, wid, DUO.mode === 'boss' ? 80 : DUO_LEN) });
    const who = duoNames(duoActive());
    if (DUO.mode === 'boss') { const [e, n] = GM.BOSSES[wid]; banner(e + ' ' + n + ' הענק הופיע!<small>אתה ו' + who + ' נלחמים ביחד 🤝</small>', 't1'); }
    else banner('👫 יאללה! ' + who + ' ' + (duoActive().length > 1 ? 'משחקים' : 'משחק') + ' איתך<small>' + worldOf(wid).emoji + ' ' + esc(worldOf(wid).name) + '</small>', 't1');
  }
  /* 👹 boss together: every correct answer of any player hits the giant boss, every mistake heals it a little */
  const COOP_HP_EACH = 10, COOP_HEARTS = 3;
  function coopState() {
    const s = session && session.kind === 'duo' ? session : DUO.lastSession || { correct: 0, answered: 0 };
    const myOk = s.correct, myBad = s.answered - s.correct;
    const others = duoOthers().map((p) => { const ok = p.ans.filter((x) => x === true).length, bad = p.ans.filter((x) => x === false).length; return { p, ok, bad, hearts: p.lost ? 0 : Math.max(0, COOP_HEARTS - bad) }; });
    const HP = COOP_HP_EACH * (1 + others.length);
    const okAll = myOk + others.reduce((a, o) => a + o.ok, 0), badAll = myBad + others.reduce((a, o) => a + o.bad, 0);
    return { HP, hp: Math.max(0, Math.min(HP, HP - okAll + badAll)), myOk, myHearts: Math.max(0, COOP_HEARTS - myBad), others };
  }
  function duoBossCheck() {
    if (!DUO || DUO.mode !== 'boss' || DUO.over || !DUO.playing) return;
    const c = coopState();
    if (c.hp <= 0) return duoBossEnd(true);
    if (c.myHearts <= 0 && c.others.every((o) => o.hearts <= 0)) return duoBossEnd(false);
  }
  function duoBossOut() {
    DUO.lastSession = { correct: session.correct, answered: session.answered };
    session = null;
    const still = coopState().others.filter((o) => o.hearts > 0).map((o) => o.p);
    duoScreen('<div class="duo-emo">💔</div><h2>נגמרו לך הלבבות!</h2><p>אבל ' + duoNames(still) + ' עדיין ' + (still.length > 1 ? 'נלחמים — תעודד אותם' : 'נלחם — תעודד אותו') + '! 📣</p>' + duoPanelHtml() + '<div class="duo-wait">מחכים לסוף הקרב<span class="dots"></span></div>');
  }
  function duoBossEnd(win) {
    DUO.over = true;
    if (session && session.kind === 'duo') DUO.lastSession = { correct: session.correct, answered: session.answered };
    const c = coopState();
    session = null; const fb = document.getElementById('fb'); if (fb) fb.remove();
    const [e, n] = GM.BOSSES[DUO.world];
    const gems = c.myOk * 2 + (win ? 40 : 0); S().gems += gems; GM.save();
    const rows = [{ name: myName(), ok: c.myOk, me: true }].concat(c.others.map((o) => ({ name: o.p.name, ok: o.ok, lost: o.p.lost }))).sort((a, b) => b.ok - a.ok);
    duoScreen((win ? '<div class="boss-defeat"><span class="bd-boss">' + e + '</span><span class="bd-pi">' + mascot(100, 'star') + '</span></div><h2>ניצחתם את ' + n + '! 🤝⚔️</h2>' : '<div class="duo-emo">' + e + '</div><h2>' + n + ' ניצח הפעם 😅</h2><p>בפעם הבאה ביחד תצליחו!</p>') +
      '<div class="duo-rank">' + rows.map((r) => '<div class="dr-row' + (r.me ? ' me' : '') + '"><b class="grow">' + esc(r.name) + (r.lost ? ' 📡' : '') + '</b><span>⚔️ ' + r.ok + ' מכות</span></div>').join('') + '</div>' +
      '<div class="reward-line">💎 +' + gems + ' יהלומים' + (win ? ' (כולל 40 על הניצחון!)' : '') + '</div>' + duoAfterButtons('עוד קרב ביחד'));
    DUO.playing = false;
    if (win) { sfx.win(); confetti(140); fireworks(4); } else sfx.bad();
  }
  function duoAfterButtons(again) {
    const room = DUO && !DUO.closed && (DUO.host ? DUO.conns.length > 0 : true);
    return (room ? '<button class="btn" data-a="duoAgain">🔁 ' + again + '</button><div style="height:8px"></div>' : '') + '<button class="btn ghost" data-a="duoLeave">יציאה</button>';
  }
  function duoPanelHtml() {
    if (!DUO) return '';
    if (DUO.mode === 'boss') {
      const c = coopState(), [e, n] = GM.BOSSES[DUO.world] || ['👹', 'הבוס'];
      const hearts = (k) => '❤️'.repeat(k) + '🤍'.repeat(COOP_HEARTS - k);
      return '<div class="boss-panel coop" id="duoPanel"><span class="bp-e">' + e + '</span><div class="grow"><div class="bp-name">' + n + ' הענק</div>' +
        '<div class="bp-hp"><i style="width:' + (c.hp / c.HP) * 100 + '%"></i><span>❤️ ' + c.hp + '/' + c.HP + '</span></div>' +
        '<div class="bp-me">אני: ' + hearts(c.myHearts) + c.others.map((o) => ' · ' + esc(o.p.name) + (o.p.lost ? ' 📡' : '') + ': ' + hearts(o.hearts)).join('') + '</div></div></div>';
    }
    return '<div class="duo-panels" id="duoPanel">' + duoOthers().map((p) => {
      const a = p.ans, n = a.filter((x) => x !== undefined).length, good = a.filter(Boolean).length;
      return '<div class="duo-panel"><span class="dp-who">👤 ' + esc(p.name) + (p.lost ? ' 📡' : '') + '</span>' +
        '<span class="dp-dots">' + Array.from({ length: DUO_LEN }, (_, i) => '<i class="' + (a[i] === true ? 'ok' : a[i] === false ? 'no' : '') + '"></i>').join('') + '</span>' +
        '<span class="dp-n">' + (p.done ? '🏁' : n + '/' + DUO_LEN) + ' · ✅' + good + '</span></div>';
    }).join('') + '</div>';
  }
  function duoFriendUpdate() { const p = document.getElementById('duoPanel'); if (p) p.outerHTML = duoPanelHtml(); }
  function duoEnd() {
    const s = session; const secs = Math.round((Date.now() - s.start) / 1000);
    DUO.my.done = { correct: s.correct, secs };
    const me = duoPlayer(DUO.me); if (me) me.done = DUO.my.done;
    duoSend({ t: 'done', from: DUO.me, correct: s.correct, secs });
    session = null;
    duoWaitEnd();
    duoMaybeResult();
  }
  function duoWaitEnd() {
    if (!DUO || DUO.resulted) return;
    const left = duoActive().filter((p) => !p.done);
    duoScreen('<div class="duo-emo">🏁</div><h2>סיימת! ' + DUO.my.done.correct + '/' + DUO_LEN + '</h2>' + duoPanelHtml() + '<div class="duo-wait">מחכים ש' + duoNames(left) + ' ' + (left.length > 1 ? 'יסיימו' : 'יסיים') + '<span class="dots"></span></div>');
    const keep = setInterval(() => { if (!DUO || DUO.resulted || !document.querySelector('.duo-lobby')) return clearInterval(keep); duoFriendUpdate(); }, 500);
  }
  // the results come once I finished and every friend still in the room finished too
  function duoMaybeResult() {
    if (!DUO || DUO.resulted || !DUO.my.done || DUO.mode === 'boss') return;
    if (duoActive().some((p) => !p.done)) return duoWaitEnd();
    duoResult();
  }
  function duoResult() {
    DUO.resulted = true; DUO.playing = false;
    const me = DUO.my.done;
    const rows = [{ name: myName(), d: me, me: true }].concat(duoOthers().filter((p) => p.done).map((p) => ({ name: p.name, d: p.done, lost: p.lost })))
      .sort((a, b) => b.d.correct - a.d.correct || a.d.secs - b.d.secs);
    const place = rows.findIndex((r) => r.me) + 1, top = rows[0];
    const tieTop = rows.length > 1 && rows[1].d.correct === top.d.correct && rows[1].d.secs === top.d.secs;
    let title;
    if (rows.length === 1) title = 'סיימת! 💪';
    else if (tieTop && (place === 1 || (rows[1].me))) title = 'תיקו במקום הראשון! 🤝';
    else if (place === 1) title = 'ניצחת! 🏆';
    else title = esc(top.name) + ' ניצח! 👏 הגעת למקום ' + place;
    const win = rows.length > 1 && place === 1 && !tieTop;
    const team = rows.reduce((a, r) => a + r.d.correct, 0), teamBonus = rows.length > 1 && team >= 8 * rows.length;
    const gems = me.correct * 3 + (win ? 20 : 0) + (teamBonus ? 15 : 0);
    S().gems += gems; GM.save();
    const t = (x) => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
    const medal = ['🥇', '🥈', '🥉'];
    duoScreen('<div class="duo-emo">' + (win ? '🏆' : '🤝') + '</div><h2>' + title + '</h2>' +
      '<div class="duo-rank">' + rows.map((r, i) => '<div class="dr-row' + (r.me ? ' me' : '') + '"><span class="dr-place">' + (medal[i] || i + 1) + '</span><b class="grow">' + esc(r.name) + (r.lost ? ' 📡' : '') + '</b><span>✅ ' + r.d.correct + '/' + DUO_LEN + '</span><small>⏱️ ' + t(r.d.secs) + '</small></div>').join('') + '</div>' +
      (rows.length > 1 ? '<div class="reward-line">🤝 ביחד צברתם ' + team + ' תשובות נכונות' + (teamBonus ? ' — צוות על! +15💎' : '') + '</div>' : '') +
      '<div class="reward-line">💎 +' + gems + ' יהלומים</div>' + duoAfterButtons('עוד שלב ביחד'));
    sfx.win(); confetti(win ? 120 : 60);
  }

  function renderLesson() {
    const s = session; const q = s.cur;
    const skill = MQ.skillById[q.skill];
    const mult = GM.multFor(s.combo);
    let tag = skill.icon + ' ' + skill.name;
    if (s.kind === 'placement') tag = '📝 מבחן מיקום · ' + MQ.WORLDS[s.worldIdx].name;
    if (s.kind === 'jump') tag = '🚀 מבחן קפיצה · ' + skill.name;
    if (s.kind === 'boss') tag = '⚔️ קרב בוס · ' + skill.name;
    if (s.kind === 'duo') tag = '⚔️ קרב חברים · ' + skill.name;
    if (s.kind === 'exam') tag = (s.gate ? '🚪 מבחן סוף ' + worldOf(s.gate).name : '📝 מבחן') + ' · שאלה ' + (s.idx + 1) + ' מתוך ' + s.queue.length;
    if (s.kind === 'practice' && s.exam) tag = '🏋️ תרגול למבחן · ' + skill.icon + ' ' + skill.name;
    let h = '<div class="screen" id="lessonScreen"><div class="lesson-top"><button class="x" data-a="quit">✕</button><div class="bar green"><i style="width:' + progressPct() + '%"></i></div>' +
      (s.kind === 'exam' && s.limit ? '<div class="timer exam-time" id="examTime">⏱️ ' + mmss(examLeft()) + '</div>' : '') +
      '<button class="sc-btn" data-a="scratch" title="טיוטה">✏️</button>' +
      '<div class="combo ' + (s.combo >= 3 ? '' : '') + '" id="comboEl">' + (s.combo >= 2 && s.kind !== 'exam' ? '🔥 ' + s.combo + (mult > 1 ? '<span class="mult">x' + mult + ' XP</span>' : '') : '') + '</div></div>';
    h += '<div class="qbox"><div class="qtag ' + (q.isRetry ? 'retry' : '') + '">' + (q.isRetry ? '🔁 תרגיל חוזר · ' : '') + tag + '</div>';
    if (s.kind === 'boss') h += bossPanelHtml(s);
    if (s.kind === 'duo') h += duoPanelHtml();
    h += piQuestionHtml(q);
    h += '<div id="hintArea">' + hintBoxHtml(q) + '</div>';
    h += answerArea();
    const canHint = s.kind !== 'placement' && s.kind !== 'jump' && s.kind !== 'boss' && s.kind !== 'duo' && s.kind !== 'exam';
    h += '</div><div class="lesson-foot">' + (s.msg ? '<div class="toast-msg">' + s.msg + '</div>' : '') +
      '<div class="foot-row">' + (canHint ? '<button class="btn hint-btn" id="hintBtn" data-a="hint">' + hintLabel() + '</button>' : '') +
      '<button class="btn ok grow" id="checkBtn" data-a="check" ' + (hasInput() ? '' : 'disabled') + '>בדיקה</button></div></div></div>';
    app.innerHTML = h;
    keyHandler = lessonKeys;
    fitMath();
    autoSay(q);
  }

  function answerArea() {
    const s = session; const v = s.cur.view;
    if (v.type === 'choice') {
      const long = v.choices.some((c) => c.replace(/<[^>]+>/g, '').length > 16);
      return '<div class="choices ' + (long ? 'single' : '') + '">' + v.choices.map((c, i) => '<button class="choice ' + (s.sel === i ? 'sel' : '') + '" data-a="pick" data-v="' + i + '">' + c + '</button>').join('') + '</div>';
    }
    let h = '';
    if (v.type === 'num') {
      h += '<div class="answer-line"><div class="ansbox focus">' + (s.input ? fmtInput(s.input) : '<span class="ph">התשובה שלך</span>') + '<span class="caret"></span></div></div>';
      h += '<div class="hint-line">שבר: <b dir="ltr">3/4</b> · עשרוני: <b dir="ltr">2.5</b> · שלילי: <b dir="ltr">−7</b></div>';
    } else {
      let t = v.template;
      for (let i = 0; i < v.n; i++) t = t.replace('[' + i + ']', '<span class="slot ' + (s.focus === i ? 'focus ' : '') + (s.fields[i] ? '' : 'empty') + '" data-a="slot" data-v="' + i + '">' + fmtInput(s.fields[i]) + (s.focus === i ? '<span class="caret"></span>' : '') + '</span>');
      h += '<div class="fields-line"><span class="m">' + t + '</span></div><div class="hint-line">לוחצים על תיבה כדי לבחור אותה · אפשר מספרים שליליים ושברים</div>';
    }
    const keys = ['7', '8', '9', 'del', '4', '5', '6', '/', '1', '2', '3', '-', '0', '.', v.type === 'fields' ? 'next' : ''];
    h += '<div class="keypad">' + keys.map((k) => {
      if (k === '') return '<span></span>';
      if (k === '0') return '<button class="key wide" data-a="key" data-v="0">0</button>';
      const lbl = { del: '⌫', '-': '−', next: '⇥' }[k] || k;
      return '<button class="key ' + (['del', '/', '-', '.', 'next'].includes(k) ? 'op' : '') + '" data-a="key" data-v="' + k + '">' + lbl + '</button>';
    }).join('') + '</div>';
    return h;
  }
  /* html → readable plain text (fractions as a/b, powers as ^) */
  function plain(html) {
    const d = document.createElement('div'); d.innerHTML = html || '';
    d.querySelectorAll('.fr').forEach((f) => f.replaceWith('(' + f.querySelector('.nu').textContent + ')/(' + f.querySelector('.de').textContent + ')'));
    d.querySelectorAll('sup').forEach((x) => x.replaceWith('^' + x.textContent));
    d.querySelectorAll('sub').forEach((x) => x.replaceWith('_' + x.textContent));
    return d.textContent.replace(/\s+/g, ' ').trim();
  }
  const fmtInput = (t) => esc(t || '').replace(/-/g, '−');

  function hasInput() {
    const s = session; const v = s.cur.view;
    if (v.type === 'choice') return s.sel !== null;
    if (v.type === 'num') return s.input.length > 0;
    return s.fields.every((f) => f.length > 0);
  }

  function typeKey(k) {
    const s = session; if (s.locked) return;
    const v = s.cur.view; if (v.type === 'choice') return;
    sfx.tap();
    let cur = v.type === 'num' ? s.input : s.fields[s.focus];
    if (k === 'next') { s.focus = (s.focus + 1) % v.n; return refreshAnswer(); }
    if (k === 'del') cur = cur.slice(0, -1);
    else if (k === '-') cur = cur.startsWith('-') ? cur.slice(1) : '-' + cur;
    else if (cur.length < 12) {
      if (k === '.' && /[./]/.test(cur.split('/').pop())) return;
      if (k === '/' && (cur.includes('/') || cur === '' || cur === '-')) return;
      cur += k;
    }
    if (v.type === 'num') s.input = cur; else s.fields[s.focus] = cur;
    s.msg = '';
    refreshAnswer();
  }
  function refreshAnswer() {
    // re-render only the answer region for snappy typing
    const qbox = document.querySelector('.qbox'); if (!qbox) return;
    const s = session;
    const area = document.createElement('div'); area.innerHTML = answerArea();
    const old = qbox.querySelector('.answer-line, .fields-line');
    if (s.cur.view.type === 'num') { const nb = area.querySelector('.answer-line'); if (old && nb) old.replaceWith(nb); }
    else { const nf = area.querySelector('.fields-line'); if (old && nf) old.replaceWith(nf); }
    const btn = document.getElementById('checkBtn'); if (btn) btn.disabled = !hasInput();
    const t = document.querySelector('.toast-msg'); if (t && !s.msg) t.remove();
  }

  function lessonKeys(e) {
    const s = session; if (!s) return;
    if (document.getElementById('fb')) { if (e.key === 'Enter') { e.preventDefault(); act.cont(); } return; }
    if (e.key === 'Enter') { e.preventDefault(); if (hasInput()) act.check(); return; }
    const v = s.cur.view;
    if (v.type === 'choice') { const n = parseInt(e.key, 10); if (n >= 1 && n <= v.choices.length) act.pick(String(n - 1)); return; }
    if (/^[0-9]$/.test(e.key)) typeKey(e.key);
    else if (e.key === 'Backspace') typeKey('del');
    else if (e.key === '-' || e.key === '−') typeKey('-');
    else if (e.key === '/' ) { e.preventDefault(); typeKey('/'); }
    else if (e.key === '.' || e.key === ',') typeKey('.');
    else if (e.key === 'Tab' && v.type === 'fields') { e.preventDefault(); typeKey('next'); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && v.type === 'fields') { s.focus = (s.focus + (e.key === 'ArrowRight' ? 1 : v.n - 1)) % v.n; refreshAnswer(); }
  }

  const PRAISE = ['מצוין!', 'מעולה!', 'אלוף!', 'בדיוק!', 'יפה מאוד!', 'גאוני!', 'נכון!', 'וואו!', 'מושלם!'];
  const COMFORT = ['לא נורא!', 'כמעט!', 'טעות זה חלק מהלמידה', 'בפעם הבאה זה יצליח!'];

  function doCheck() {
    const s = session; if (s.locked || !hasInput()) return;
    hushPi();
    const v = s.cur.view;
    const input = v.type === 'choice' ? s.sel : v.type === 'num' ? s.input : s.fields;
    const r = MQ.check(s.cur, input);
    s.lastInput = v.type === 'choice' ? plain(v.choices[s.sel]) : v.type === 'num' ? s.input.replace(/-/g, '−') : s.fields.join(' , ').replace(/-/g, '−');
    if (r.retry) { s.msg = r.msg; const f = document.querySelector('.lesson-foot'); if (f) { const old = f.querySelector('.toast-msg'); if (old) old.remove(); f.insertAdjacentHTML('afterbegin', '<div class="toast-msg">' + r.msg + '</div>'); } return; }
    if (s.kind === 'exam') { s.locked = true; return examAnswer(r); }
    s.locked = true; s.answered++;
    const isTest = s.kind === 'placement' || s.kind === 'jump' || s.kind === 'boss' || s.kind === 'duo';
    let xpGain = 0; const events = [];
    if (r.ok) {
      s.correct++; s.combo++;
      if (!isTest || true) { s.solved++; }
      const mult = GM.multFor(s.combo);
      const res = GM.addXp(10 * mult); xpGain = res.gain; s.xp += res.gain; events.push.apply(events, res.events);
      events.push.apply(events, GM.recordAnswer(s.cur.skill, true, s.combo, s.kind === 'review'));
      // sound + animation come from celebrate() in showFeedback
    } else {
      if (s.combo >= 5) events.push({ type: 'comboLost', n: s.combo });
      s.combo = 0; s.mistakes++;
      events.push.apply(events, GM.recordAnswer(s.cur.skill, false, 0, s.kind === 'review'));
      if (!isTest) { const again = MQ.reshuffle(Object.assign({}, s.cur, { isRetry: true }), rng); again.isRetry = true; s.queue.push(again); }
      else s.solved++;
      sfx.bad();
    }
    if (s.kind === 'placement') { s.worldAsked++; if (r.ok) s.worldCorrect++; }
    if (s.kind === 'boss') { bossAfterAnswer(r.ok); s.bestHit = Math.max(s.bestHit || 0, s.bossHit); }
    if (s.kind === 'duo') { duoSend({ t: 'ans', from: DUO && DUO.me, i: s.idx, ok: !!r.ok }); if (DUO && DUO.mode === 'boss') duoFriendUpdate(); }
    if (carriesCombo(s)) S().combo = s.combo;
    GM.save();
    // mark choices
    if (v.type === 'choice') document.querySelectorAll('.choice').forEach((b, i) => { if (i === v.correct) b.classList.add('right'); else if (i === s.sel) b.classList.add('wrong'); });
    if (!r.ok) { const qb = document.querySelector('.qbox'); if (qb) qb.classList.add('shake'); }
    const bar = document.querySelector('.lesson-top .bar i'); if (bar) bar.style.width = progressPct() + '%';
    const ce = document.getElementById('comboEl');
    if (ce) { const m = GM.multFor(s.combo); ce.innerHTML = s.combo >= 2 ? '🔥 ' + s.combo + (m > 1 ? '<span class="mult">x' + m + ' XP</span>' : '') : ''; if (r.ok && s.combo >= 3) { ce.classList.add('big'); setTimeout(() => ce.classList.remove('big'), 250); } }
    s.pendingEvents = (s.pendingEvents || []).concat(events);
    s.goalNow = events.some((e) => e.type === 'goal');
    showFeedback(r.ok, xpGain);
  }

  function showFeedback(ok, xpGain) {
    const s = session; const q = s.cur;
    const foot = document.querySelector('.lesson-foot'); if (foot) foot.style.visibility = 'hidden';
    let h = '<div class="feedback ' + (ok ? 'ok' : 'bad') + '" id="fb">';
    if (ok) {
      const m = GM.multFor(s.combo);
      const t = cheerTier(s.combo);
      let say = cheerText(s.combo);
      if (S().name && Math.random() < 0.35) say = S().name + ', ' + say;
      h += '<div class="cheer t' + t + '"><div class="cheer-pi"><div class="' + pickNew('move2', PI_MOVES) + '">' + mascot(t >= 2 ? 78 : 66, piMood(t)) + '</div></div>' +
        '<div class="cheer-bubble"><div class="cheer-txt">' + esc(say) + '</div>' +
        '<div class="cheer-sub">' + rng.pick(PRAISE) + ' <span class="xp-pop" dir="ltr">+' + xpGain + ' XP' + (m > 1 ? ' (x' + m + ')' : '') + '</span></div></div></div>';
      if (s.combo === 3 || s.combo === 6 || s.combo === 10) h += '<div class="mini" style="margin-bottom:8px;color:var(--fire);font-weight:800">🔥 קומבו ' + s.combo + '! מעכשיו כל תשובה שווה x' + m + '</div>';
      if (s.cur.isRetry) h += '<div class="mini" style="margin-bottom:8px">תיקנת את הטעות! 💪</div>';
      if (s.goalNow) h += '<div class="mini" style="margin-bottom:8px;color:var(--gold-d);font-weight:800;font-size:15px">🎯 הגעת ליעד היומי! +100💎 — חגיגה ענקית מחכה לך בסוף השיעור 🎉</div>';
      h += '<details style="margin-bottom:12px"><summary class="mini" style="cursor:pointer">הצגת הפתרון</summary><div class="sol"><ol>' + q.sol.map((x) => '<li>' + x + '</li>').join('') + '</ol></div></details>';
    } else {
      h += piTeachHtml(q, s);
      if (s.kind === 'lesson' || s.kind === 'review') h += '<div class="mini" style="margin-bottom:10px">🔁 תרגיל דומה יחזור בסוף השיעור — הזדמנות לתקן!</div>';
    }
    h += '<button class="btn ' + (ok ? 'ok' : 'bad') + '" data-a="cont">המשך</button>';
    h += '<div style="text-align:center;margin-top:10px"><button class="report-btn" data-a="report">🚩 נראה לי שיש פה טעות</button></div></div>';
    document.body.insertAdjacentHTML('beforeend', h);
    if (ok) celebrate(s.combo, document.querySelector('#fb .cheer-pi'));
    else teachTalk();
  }

  /* ===================== Pi the teacher: a detailed explanation after a mistake ===================== */
  const ORD = ['הראשונה', 'השנייה', 'השלישית', 'הרביעית', 'החמישית'];
  // look at the player's answer and say what probably went wrong
  function diagnose(q, s) {
    const v = q.view, c = q.ans, MM = MQ.M;
    if (v.type === 'choice') return typeof s.sel === 'number' ? 'בחרת ' + v.choices[s.sel] + ', אבל התשובה הנכונה היא ' + v.choices[v.correct] + '. בוא נראה למה 👇' : '';
    if (v.type === 'num') {
      const p = MQ.parse(s.input || ''); if (!p) return '';
      const u = p.value, t = c.value, un = u.toNumber(), tn = t.toNumber();
      const lead = 'ענית ' + MM(u.html()) + '. ';
      const bigger = Math.abs(un) > Math.abs(tn);
      if (!t.eq(0) && u.eq(t.neg())) return lead + 'המספר עצמו נכון — רק <b>הסימן הפוך</b> 🔄. בדוק שוב איפה צריך מינוס ואיפה פלוס.';
      if (u.isInt() && t.isInt() && Math.abs(un - tn) === 1) return lead + 'פספסת <b>ב-1 בלבד</b>! 🤏 כנראה טעות קטנה בחישוב או בספירה — כדאי לבדוק כל צעד שוב.';
      if (!t.eq(0)) for (const k of [10, 100, 1000]) if (u.eq(t.mul(k)) || u.eq(t.div(k))) return lead + 'הספרות נכונות, אבל המספר ' + (bigger ? 'גדול' : 'קטן') + ' <b>פי ' + k + '</b> 🔎 — בדוק את האפסים או את המקום של הנקודה העשרונית.';
      if (!t.eq(0) && !u.eq(0) && !t.isInt() && u.eq(new MQ.Q(1).div(t))) return lead + '<b>הפכת את השבר</b> 🙃 — המונה (למעלה) והמכנה (למטה) התחלפו.';
      if (!t.eq(0) && (u.eq(t.mul(2)) || u.eq(t.div(2)))) return lead + 'יצא לך בדיוק <b>' + (bigger ? 'פי 2' : 'חצי') + '</b> מהתשובה — אולי ' + (bigger ? 'שכחת לחלק ב-2?' : 'חילקת ב-2 פעם אחת יותר מדי?');
      if (Math.abs(un - tn) <= Math.max(2, Math.abs(tn) * 0.1)) return lead + 'זה <b>קרוב מאוד</b>! 👌 הדרך כנראה נכונה — רק טעות קטנה בחישוב.';
      return lead + 'התשובה שלך ' + (un > tn ? 'גדולה' : 'קטנה') + ' מדי. בוא נעבור על הפתרון ביחד ונמצא איפה הדרך התפצלה 🧭';
    }
    const vals = (s.fields || []).map((x) => { const p = MQ.parse(x || ''); return p ? p.value : null; });
    if (c.unordered) {
      const left = c.values.slice(); let good = 0;
      vals.forEach((x) => { const k = x ? left.findIndex((t) => t.eq(x)) : -1; if (k >= 0) { good++; left.splice(k, 1); } });
      return good ? 'צדקת ב-' + good + ' מתוך ' + c.values.length + ' — כמעט! 💪 בוא נמצא את מה שחסר 👇' : 'אף אחד מהמספרים לא יצא נכון — בוא נתחיל מההתחלה, צעד אחרי צעד 👇';
    }
    const parts = c.values.map((t, i) => {
      const x = vals[i];
      if (x && x.eq(t)) return '✅ התיבה ' + (ORD[i] || (i + 1)) + ' נכונה';
      return '❌ התיבה ' + (ORD[i] || (i + 1)) + ' לא' + (x && !t.eq(0) && x.eq(t.neg()) ? ' (רק הסימן הפוך! 🔄)' : '');
    });
    return parts.join('<br>');
  }
  const TEACH_HI = ['לא נורא! בוא נבין את זה ביחד 🧠', 'טעויות הן הדרך הכי טובה ללמוד! בוא נראה 🔍', 'הנה, אני אסביר לך צעד אחרי צעד 🐥', 'אל דאגה, זה קורה גם לגאונים! תסתכל 👀'];
  function piTeachHtml(q, s) {
    const diag = diagnose(q, s);
    const tips = (MQ.TIPS && MQ.TIPS[q.skill]) || [];
    const tip = tips.length ? rng.pick(tips) : '';
    TR = { q, diag, tip, i: 0, learn: MQ.learnOf ? MQ.learnOf(q.skill) : null, sk: MQ.skillById[q.skill] };
    return '<div class="pi-teach"><div class="pt-pi talking">' + mascot(64, 'happy', 'hat_teacher') + '</div>' +
      '<div class="pt-bubble"><div class="pt-hi">' + rng.pick(TEACH_HI) + '</div>' +
      '<button class="btn gold tr-open" data-a="teachRoom">🤓 פאי המורה: תסביר לי מאפס, צעד אחרי צעד</button>' +
      (diag ? '<div class="pt-box pt-diag"><b>🔍 מה קרה?</b><div>' + diag + '</div></div>' : '') +
      '<div class="pt-box pt-ans"><b>✅ התשובה הנכונה:</b> ' + MQ.answerHtml(q) + '</div>' +
      '<div class="pt-box pt-steps"><b>👣 צעד אחרי צעד:</b><ol>' + q.sol.map((x, i) => '<li style="--i:' + i + '">' + x + '</li>').join('') + '</ol></div>' +
      (tip ? '<div class="pt-box pt-tip" style="--i:' + q.sol.length + '"><b>💡 כלל לזכור:</b> ' + tip + '</div>' : '') +
      '</div></div>';
  }
  /* 🏫 the classroom: Pi the teacher explains on a chalkboard, one step at a time, and waits for "got it" */
  let TR = null;
  const TR_LEAD = ['קודם כול:', 'עכשיו הצעד הבא:', 'שים לב, עכשיו:', 'ממשיכים:', 'ועוד צעד:', 'כמעט שם:'];
  // the board for a worked exercise: the question, the steps shown so far (the last one is "now"), the answer, the rule
  function trBoard(qh, steps, k, ans, tip, mark) {
    let b = '<div class="tr-q">' + qh + '</div>';
    if (k) b += '<ol class="tr-steps">' + steps.slice(0, k).map((x, j) => '<li class="' + (j === k - 1 && mark ? 'now' : 'done') + '">' + x + '</li>').join('') + '</ol>';
    if (ans) b += '<div class="tr-ans">✅ ' + ans + '</div>';
    if (tip) b += '<div class="tr-tip">💡 ' + tip + '</div>';
    return b;
  }
  // 📖 the "from zero" part: what is it at all, words to know, one easy example step by step, the rule
  function learnSlides(L, sk, fix) {
    const out = [], e = L.ex, n = e.steps.length;
    const title = '<div class="tr-topic">' + sk.icon + ' ' + esc(sk.name) + '</div>';
    out.push({ zero: 1, say: fix ? 'בוא נתחיל ממש מההתחלה, כדי שזה יהיה ברור 🌱<br>מה זה בכלל <b>' + esc(sk.name) + '</b>?' : 'היום נלמד נושא חדש! 🎒<br>נתחיל ממש מאפס — לא צריך לדעת כלום מראש 😊', board: title + '<div class="tr-what">' + L.what + '</div>' });
    if (L.words.length) out.push({ zero: 1, say: 'כמה מילים שכדאי להכיר 📝', board: title + '<dl class="tr-words">' + L.words.map(([a, b]) => '<div><dt>' + a + '</dt><dd>' + b + '</dd></div>').join('') + '</dl>' });
    out.push({ zero: 1, say: 'עכשיו נראה <b>דוגמה קלה</b> 👀<br>קודם קוראים את השאלה:', board: trBoard(e.q, e.steps, 0) });
    e.steps.forEach((x, k) => out.push({ zero: 1, say: (k === 0 ? 'צעד ראשון 👇' : k === n - 1 && n > 1 ? 'והצעד האחרון 👇' : 'צעד ' + (k + 1) + ' 👇'), board: trBoard(e.q, e.steps, k + 1, '', '', true) }));
    out.push({ zero: 1, say: 'וזה הפתרון! ✅ ראית? כל צעד קטן וקל.', board: trBoard(e.q, e.steps, n, e.a) });
    if (L.rule) out.push({ zero: 1, say: '💡 ועכשיו הכלל הכי חשוב לזכור:', board: trBoard(e.q, e.steps, n, e.a, L.rule) });
    return out;
  }
  function trSlides() {
    if (TR.mode === 'learn') {
      const out = learnSlides(TR.learn, TR.sk, false);
      out.push({ say: 'זהו, למדת את הבסיס! 🎓<br>עכשיו תורך לתרגל. אם תטעה — אני כאן להסביר שוב 💪', board: out[out.length - 1].board, end: true, start: true });
      return out;
    }
    const q = TR.q, n = q.sol.length, out = [];
    const qh = q.text + (q.math ? '<div class="tr-qm">' + q.math + '</div>' : '');
    if (TR.learn) {
      out.push.apply(out, learnSlides(TR.learn, TR.sk, true));
      out.push({ say: 'עכשיו, כשאתה מכיר את הבסיס — בוא נחזור <b>לתרגיל שלך</b> 🎯', board: trBoard(qh, q.sol, 0), back: 1 });
    } else out.push({ say: 'בוא נפתור את זה ביחד, לאט לאט 🐢<br>קודם כול קוראים טוב: <b>מה שואלים אותנו?</b>', board: trBoard(qh, q.sol, 0), back: 1 });
    if (TR.diag) out.push({ say: 'בוא נבדוק מה קרה אצלך 🔍<br>' + TR.diag, board: trBoard(qh, q.sol, 0) });
    q.sol.forEach((x, i) => out.push({ say: (i === n - 1 && n > 1 ? 'והצעד האחרון:' : TR_LEAD[Math.min(i, TR_LEAD.length - 1)]) + ' 👇<br>' + x, board: trBoard(qh, q.sol, i + 1, '', '', true) }));
    out.push({ say: 'וזו התשובה! ✅ ראית? כל צעד קטן, וביחד פתרנו את כל התרגיל.', board: trBoard(qh, q.sol, n, MQ.answerHtml(q)) });
    if (TR.tip) out.push({ say: '💡 ועכשיו הכלל הכי חשוב, כדי שבפעם הבאה זה יהיה קל:', board: trBoard(qh, q.sol, n, MQ.answerHtml(q), TR.tip) });
    out.push({ say: 'הבנת? מעולה! 🎓<br>תרגיל דומה יחזור בהמשך — ואני בטוח שהפעם תצליח 💪', board: trBoard(qh, q.sol, n, MQ.answerHtml(q), TR.tip), end: true });
    return out;
  }
  function teachRoom() {
    if (!TR) return;
    const sl = trSlides(), i = Math.max(0, Math.min(TR.i, sl.length - 1)), cur = sl[i];
    TR.i = i;
    const skip = cur.zero && TR.mode !== 'learn' ? '<button class="btn ghost tr-skip" data-a="trSkip">⏭ ישר לתרגיל שלי</button>' : '';
    const endBtn = cur.start ? '<button class="btn ok grow" data-a="trStart">▶ יאללה, לתרגל!</button>' : '<button class="btn ok grow" data-a="trClose">👍 הבנתי!</button>';
    const h = '<div class="tr-top"><div class="tr-pi talking">' + mascot(84, cur.end ? 'star' : 'happy', 'hat_teacher') + '</div>' +
      '<div class="tr-say" key="' + i + '">' + cur.say + '</div></div>' +
      '<div class="tr-board' + (cur.zero ? ' zero' : '') + '"><div class="tr-chalk">' + cur.board + '</div><div class="tr-tray"><i></i><i></i></div></div>' +
      '<div class="tr-dots">' + sl.map((x, k) => '<i class="' + (k <= i ? 'on' : '') + (x.zero ? ' z' : '') + '"></i>').join('') + '</div>' +
      '<div class="tr-btns">' + (i > 0 ? '<button class="btn ghost" data-a="trBack">→ אחורה</button>' : '') +
      (cur.end ? endBtn : '<button class="btn gold grow" data-a="trNext">הבנתי, הלאה ←</button>') + '</div>' + skip;
    let room = document.getElementById('teachRoom');
    if (!room) {
      room = document.createElement('div'); room.id = 'teachRoom'; room.className = 'teach-room'; document.body.appendChild(room);
    }
    room.innerHTML = '<div class="tr-card"><button class="tr-x" data-a="trClose" title="סגירה">✕</button><div class="tr-title">' + (TR.mode === 'learn' ? '📖 שיעור מאפס עם פאי המורה' : '🏫 השיעור של פאי המורה') + '</div>' + h + '</div>';
    if (S().voice !== false) { piBlip('a', false, false); setTimeout(() => piBlip('o', false, false), 110); setTimeout(() => piBlip('e', true, false), 220); }
    const pi = room.querySelector('.tr-pi'); setTimeout(() => pi && pi.classList.remove('talking'), 900);
    const nb = room.querySelector('[data-a="trNext"],[data-a="trStart"],[data-a="trClose"].ok'); if (nb) nb.focus();
  }
  // 📖 before the first lesson of a topic: a short lesson from zero
  function needsLearn(id) {
    const st = GM.sk(id);
    return !!MQ.learnOf && !!MQ.learnOf(id) && !(S().learned || {})[id] && st.lvl === 0 && !st.total;
  }
  function learnRoom(id) {
    const L = MQ.learnOf && MQ.learnOf(id); if (!L) return startLesson(id, true);
    closeSheet();
    TR = { mode: 'learn', learn: L, sk: MQ.skillById[id], id, i: 0 };
    teachRoom();
  }

  // Pi "talks" (Pi language chirps) while the steps appear one by one
  function teachTalk() {
    const pi = document.querySelector('#fb .pt-pi'); if (!pi) return;
    const n = document.querySelectorAll('#fb .pt-steps li').length + (document.querySelector('#fb .pt-tip') ? 1 : 0);
    const talk = S().voice !== false;
    for (let i = 0; i < n; i++) setTimeout(() => { if (talk && document.getElementById('fb')) { piBlip('a', false, false); setTimeout(() => piBlip('o', i === n - 1, false), 90); } }, 250 + i * 600);
    setTimeout(() => pi.classList.remove('talking'), 250 + n * 600);
  }

  function cont() {
    const fb = document.getElementById('fb'); if (fb) fb.remove();
    const s = session; if (!s) return;
    // in-lesson level/quest popups are shown at the end
    if (s.kind === 'placement' && s.worldAsked >= s.perWorld) return placementStep();
    if (s.kind === 'duo' && DUO && DUO.mode === 'boss') {
      duoBossCheck(); if (DUO.over) return;
      if (coopState().myHearts <= 0) return duoBossOut();
    }
    if (s.kind === 'boss') {
      if (s.bossHit >= GM.BOSS_HITS || s.hearts <= 0) return bossEnd();
      if (s.idx + 2 >= s.queue.length) s.queue = s.queue.concat(bossQuestions(s.world, 8));
    }
    s.idx++;
    nextQuestion();
  }

  function placementStep() {
    const s = session; const w = MQ.WORLDS[s.worldIdx];
    const pass = s.worldCorrect >= 4;
    if (pass) s.passed.push(w.id);
    if (pass && s.worldIdx + 1 < MQ.WORLDS.length) {
      app.innerHTML = '<div class="screen"><div class="end">' + mascot(120, 'wow') + '<h1>' + w.emoji + ' עברת את ' + w.name + '!</h1><p>' + s.worldCorrect + ' מתוך ' + s.perWorld + ' נכונות. ממשיכים ל' + MQ.WORLDS[s.worldIdx + 1].name + '...</p><button class="btn" data-a="placeNext">המשך ←</button><button class="btn ghost" data-a="placeStop">לעצור כאן</button></div></div>';
      sfx.win(); confetti(40); keyHandler = (e) => { if (e.key === 'Enter') act.placeNext(); };
      return;
    }
    finishPlacement();
  }
  function finishPlacement() {
    const s = session; const ev = GM.applyPlacement(s.passed);
    const last = s.passed.length ? worldOf(s.passed[s.passed.length - 1]) : null;
    const start = MQ.WORLDS[Math.min((s.fromIdx || 0) + s.passed.length, MQ.WORLDS.length - 1)];
    GM.setStartWorld(start.id);
    session = null;
    if (!S().onboarded) { S().onboarded = true; GM.save(); GM.statsNewPlayer(true); GM.statsPing(); }
    app.innerHTML = '<div class="screen"><div class="end">' + mascot(130, 'happy', 'hat_grad') + '<h1>תוצאות מבחן המיקום</h1>' +
      (last ? '<p style="font-size:18px;line-height:1.6">עברת עד <b>' + last.name + '</b> כולל! 🎉<br>כל הנושאים שם נפתחו ברמה 1.<br>ממשיכים מהעולם: <b>' + start.name + '</b></p>' : '<p style="font-size:18px;line-height:1.6">מתחילים מ<b>' + start.name + '</b> — נבנה בסיס חזק! 💪<br>אפשר תמיד לעשות מבחן קפיצה לעולם הבא.</p>') +
      eventsHtml(ev) + '<button class="btn" data-a="home">למסלול שלי</button></div></div>';
    if (last) { sfx.win(); confetti(); }
    render._scrolled = false;
    keyHandler = (e) => { if (e.key === 'Enter') act.home(); };
  }

  function eventsHtml(ev) {
    return (ev || []).map((e, i) => {
      const st = 'style="animation-delay:' + (0.3 + i * 0.15) + 's"';
      if (e.type === 'quest') return '<div class="reward-line" ' + st + '>🎯 משימה הושלמה: ' + e.text + ' <span class="price">+' + e.gems + '💎</span></div>';
      if (e.type === 'chest') return '<div class="reward-line" ' + st + '>🎁 תיבת האוצר היומית נפתחה! <span class="price">+' + e.gems + '💎</span></div>';
      if (e.type === 'ach') return '<div class="reward-line" ' + st + '>🏆 הישג חדש: ' + e.a.e + ' ' + e.a.n + ' <span class="price">+' + e.a.g + '💎</span>' +
        (/^w_/.test(e.a.id) ? ' <button class="btn small gold" data-a="cert" data-v="' + e.a.id.slice(2) + '">🏅 התעודה שלי</button>' : '') + '</div>';
      if (e.type === 'skinUnlock') { const si = GM.skinInfo(e.skin); return '<div class="reward-line" ' + st + '>🔥 רצף מטורף! פתחת את <b>' + si.n + '</b> — לך לחנות ללבוש אותו!</div>'; }
      if (e.type === 'pet') { return '<div class="reward-line" ' + st + '>' + GM.petEmoji(e.stage) + ' ' + esc(S().petName || 'חיית המחמד שלך') + ' גדל והפך ל' + GM.petStageName(e.stage) + '!</div>'; }
      if (e.type === 'goal') return '<div class="reward-line" ' + st + '>🎯 היעד היומי הושלם! <span class="price">+' + e.gems + '💎</span></div>';
      if (e.type === 'level') return '<div class="reward-line" ' + st + '>🎖️ עלית לרמה ' + e.level + '! <span class="price">+20💎</span></div>';
      return '';
    }).join('');
  }

  function endSession() {
    const s = session;
    setTimeout(() => { leagueSync(false); refSend(); }, 1500);
    if (s.kind === 'placement') return finishPlacement();
    if (s.kind === 'boss') return bossEnd();
    if (s.kind === 'exam') return examEnd(false);
    if (s.kind === 'duo') return !DUO ? act.home() : DUO.mode === 'boss' ? duoBossOut() : duoEnd();
    const secs = Math.round((Date.now() - s.start) / 1000);
    const acc = Math.round((s.correct / Math.max(1, s.answered)) * 100);
    let res, title, extra = '';
    if (s.kind === 'jump') {
      const pass = s.mistakes <= 1;
      res = GM.finishLesson({ kind: 'test', mistakes: s.mistakes });
      if (pass) { res.events = res.events.concat(GM.applyPlacement([s.prevWorld])); title = '🚀 קפצת קדימה!'; extra = '<p style="font-size:18px">העולם <b>' + worldOf(s.target).name + '</b> נפתח בשבילך 🎉</p>'; }
      else { title = 'כמעט! 💪'; extra = '<p>צריך לכל היותר טעות אחת כדי לקפוץ. טעית ' + s.mistakes + ' פעמים — אפשר לנסות שוב מתי שרוצים, או להמשיך במסלול.</p>'; }
    } else {
      res = GM.finishLesson({ kind: s.kind, skillId: s.skillId, mistakes: s.mistakes });
      if (s.exam) extra = '<button class="btn ghost" data-a="examMenuOpen" style="margin:6px 0 10px">📝 חזרה להכנה למבחן</button>';
      title = res.perfect ? '💯 שיעור מושלם!' : rng.pick(['כל הכבוד!', 'שיעור הושלם!', 'עבודה מעולה!']);
    }
    const totalXp = s.xp + res.bonusXp;
    let h = '<div class="screen"><div class="end">' + (res.perfect ? danceHtml(S().dance || 'dance_wiggle', 130) : mascot(130, 'happy')) + '<h1>' + title + '</h1>' + extra +
      '<div class="end-stats">' +
      '<div class="s" style="border-color:var(--gold)"><div class="h" style="background:var(--gold)">XP</div><div class="v">⭐ ' + totalXp + '</div></div>' +
      '<div class="s" style="border-color:var(--ok);animation-delay:.12s"><div class="h" style="background:var(--ok)">דיוק</div><div class="v">🎯 ' + acc + '%</div></div>' +
      '<div class="s" style="border-color:var(--gem);animation-delay:.24s"><div class="h" style="background:var(--gem)">זמן</div><div class="v">⏱️ ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + '</div></div></div>';
    h += '<div class="reward-line">💎 +' + res.gems + ' יהלומים' + (res.perfect ? ' (כולל בונוס שיעור מושלם!)' : '') + '</div>';
    if (res.levelUp) { const sk = MQ.skillById[s.skillId]; h += '<div class="reward-line" style="animation-delay:.2s">' + (res.levelUp === GM.MAX_LVL ? '👑 רמת זהב בנושא: ' + sk.name + '!' : '⭐ עלית לרמה ' + res.levelUp + ' בנושא: ' + sk.name + '!') + '</div>'; }
    let pieNow = null;
    if (s.kind === 'lesson' && s.skillId) {
      const wid = MQ.skillById[s.skillId].world, P = pieInfo(wid), fresh = res.levelUp === 1 ? P.done - 1 : -1;
      if (fresh >= 0) h += '<div class="reward-line" style="animation-delay:.25s">🥧 פרוסה חדשה בעוגת הפאי!</div>';
      h += pieCardHtml(wid, fresh);
      if (fresh >= 0 && P.done >= P.n && !(S().pies || {})[wid]) pieNow = wid;
    }
    if (carriesCombo(s) && s.combo >= 2) h += '<div class="reward-line" style="animation-delay:.3s;color:var(--fire)">🔥 הקומבו שלך x' + s.combo + ' ממשיך לשיעור הבא — אל תשבור אותו!</div>';
    h += eventsHtml((s.pendingEvents || []).concat(res.events));
    h += '<button class="btn" data-a="' + (res.newDay ? 'streakShow' : 'home') + '">המשך</button></div></div>';
    const allEv = (s.pendingEvents || []).concat(res.events);
    session = null;
    app.innerHTML = h;
    sfx.win(); confetti(res.perfect ? 120 : 60);
    if (res.perfect) setTimeout(danceTune, 500);
    keyHandler = (e) => { if (e.key === 'Enter') (res.newDay ? act.streakShow : act.home)(); };
    const g = allEv.find((e) => e.type === 'goal'); if (g) setTimeout(() => goalParty(g), 700);
    else if (pieNow) setTimeout(() => { if (document.querySelector('.end .pie-card')) piSecret(pieNow); }, 2200);
  }

  function streakScreen() {
    const s = S();
    app.innerHTML = '<div class="screen"><div class="end"><div style="font-size:110px;animation:pop .6s">🔥</div><h1 style="color:var(--fire)">' + s.streak + ' ' + (s.streak === 1 ? 'יום' : 'ימים') + ' ברצף!</h1>' +
      '<p style="font-size:17px">' + (s.streak === 1 ? 'התחלת רצף חדש! חזור מחר כדי להגדיל אותו.' : 'אתה על גל! תמשיך מחר כדי לשמור על הרצף.') + '</p>' +
      (s.freezes ? '<p class="mini">🧊 יש לך ' + s.freezes + ' הקפאות רצף שמגינות עליך</p>' : '<p class="mini">טיפ: אפשר לקנות 🧊 הקפאת רצף בחנות ליום שלא יוצא לתרגל</p>') +
      '<button class="btn" data-a="home">המשך</button></div></div>';
    sfx.win(); confetti(50);
    keyHandler = (e) => { if (e.key === 'Enter') act.home(); };
  }

  /* ===================== lightning round ===================== */
  let L = null;
  function startLightning() {
    const pool = MQ.SKILLS.filter((s) => GM.skillUnlocked(s.id) && GM.sk(s.id).lvl >= 1);
    const use = pool.length ? pool : GM.skillsOf(S().startWorld || 'w1').slice(0, 2);
    L = { pool: use, score: 0, end: Date.now() + 60000, misses: [], cur: null, input: '', fields: [], focus: 0, sel: null, timer: null, combo: 0 };
    lightningNext();
    L.timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((L.end - Date.now()) / 1000));
      const el = document.getElementById('ltime'); if (el) { el.textContent = '⏱️ ' + left; el.classList.toggle('low', left <= 10); }
      if (left <= 0) lightningEnd();
    }, 250);
  }
  function lightningNext() {
    const sk = rng.pick(L.pool);
    const d = MQ.diffForLevel(GM.sk(sk.id).lvl);
    L.cur = MQ.build(sk.id, d, rng, { forceChoice: rng.chance(0.6) });
    if (window.MQScratch) MQScratch.reset();
    session = { kind: 'lightning', cur: L.cur, input: '', fields: Array(L.cur.view.n || 0).fill(''), focus: 0, sel: null, locked: false, msg: '', combo: L.combo };
    const left = Math.max(0, Math.ceil((L.end - Date.now()) / 1000));
    let h = '<div class="screen" id="lessonScreen"><div class="lesson-top"><button class="x" data-a="lquit">✕</button><div class="timer" id="ltime">⏱️ ' + left + '</div><div class="grow" style="text-align:center;font-weight:800;font-size:20px">⚡ ' + L.score + '</div><button class="sc-btn" data-a="scratch" title="טיוטה">✏️</button><div class="combo">' + (L.combo >= 2 ? '🔥 ' + L.combo : '') + '</div></div>';
    h += '<div class="qbox"><div class="qtag">' + sk.icon + ' ' + sk.name + '</div>' + piQuestionHtml(L.cur) + answerArea() + '</div>';
    h += '<div class="lesson-foot"><button class="btn ok" id="checkBtn" data-a="lcheck" disabled>בדיקה</button></div></div>';
    app.innerHTML = h;
    fitMath();
    autoSay(L.cur, true);
    keyHandler = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); if (hasInput()) act.lcheck(); return; }
      lessonKeys(e);
    };
  }
  function lightningCheck() {
    const s = session; const v = s.cur.view;
    const r = MQ.check(s.cur, v.type === 'choice' ? s.sel : v.type === 'num' ? s.input : s.fields);
    if (r.retry) { const f = document.querySelector('.lesson-foot'); if (f && !f.querySelector('.toast-msg')) f.insertAdjacentHTML('afterbegin', '<div class="toast-msg">' + r.msg + '</div>'); return; }
    const scr = document.getElementById('lessonScreen');
    GM.recordAnswer(s.cur.skill, r.ok, r.ok ? L.combo + 1 : 0, false);
    if (r.ok) {
      L.score++; L.combo++; scr.classList.add('flash-ok');
      // lightning is fast: a smaller pop that doesn't block the next question
      const tt = cheerTier(L.combo); partySound(L.combo, Math.min(tt, 1));
      const ms = boom(L.combo, true);
      burst(innerWidth / 2, innerHeight * 0.18, 10 + tt * 6, 60 + tt * 20, tt >= 2 ? ['⭐', '🔥'] : null);
      if (ms) confetti(25 + tt * 15);
    }
    else { L.combo = 0; L.misses.push(s.cur); sfx.bad(); scr.classList.add('flash-bad'); }
    setTimeout(() => { if (L && Date.now() < L.end) lightningNext(); }, 280);
  }
  function lightningEnd(quit) {
    if (!L) return;
    clearInterval(L.timer); MQScratch.reset();
    const sc = L.score, misses = L.misses; L = null; session = null;
    if (quit) return render();
    const res = GM.finishLightning(sc);
    let h = '<div class="screen"><div class="scroll" style="padding-bottom:30px"><div class="end" style="padding-top:10px">' + mascot(110, res.record ? 'wow' : 'happy') + '<h1>⚡ ' + sc + ' נקודות</h1>' + (res.record && sc > 0 ? '<div class="reward-line">🏅 שיא חדש!</div>' : '<p class="mini">השיא שלך: ' + S().stats.lightningBest + '</p>') +
      '<div class="reward-line">⭐ +' + res.xp + ' XP</div>' + eventsHtml(res.events) + '</div>';
    if (misses.length) {
      h += '<div class="card"><h3>📖 בוא נראה איפה טעית</h3>' + misses.slice(0, 6).map((q) => '<div style="border-bottom:2px solid var(--line);padding:8px 0"><div style="font-weight:600">' + q.text + ' ' + (q.math || '') + '</div><div class="mini" style="margin-top:4px">תשובה: ' + MQ.answerHtml(q) + '</div></div>').join('') + '</div>';
    }
    h += '<button class="btn" data-a="home">המשך</button></div></div>';
    app.innerHTML = h;
    if (sc > 0) { sfx.win(); confetti(res.record ? 100 : 40); }
    keyHandler = (e) => { if (e.key === 'Enter') act.home(); };
    const g = res.events.find((e) => e.type === 'goal'); if (g) setTimeout(() => goalParty(g), 700);
  }

  /* ===================== 🎯 daily goal — the BIG party ===================== */
  function goalFanfare() {
    const a = audio(); if (!a) return;
    const t = a.currentTime + 0.02;
    [523, 523, 523, 659, 784, 659, 784].forEach((f, i) => osc(a, f, t + [0, .12, .24, .36, .6, .84, .96][i], i === 4 ? 0.3 : 0.14, 'square', 0.07));
    [0, .36, .6, .96].forEach((d) => noise(a, t + d, 0.1, 0.6, 140));
    [523, 659, 784, 1046].forEach((f) => osc(a, f, t + 1.1, 1.2, 'triangle', 0.1));
    [1046, 1318, 1568, 2093].forEach((f, i) => osc(a, f, t + 1.15 + i * 0.07, 0.4, 'sine', 0.08));
    noise(a, t + 1.1, 0.5, 0.35, 3000);
  }
  function goalParty(g) {
    const old = document.getElementById('gparty'); if (old) old.remove();
    const prevKey = keyHandler;
    const el = document.createElement('div'); el.id = 'gparty';
    el.innerHTML = '<div class="gp-rays"></div><div class="gp-box">' +
      '<div class="gp-trophy">🏆</div>' +
      '<div class="gp-pi">' + mascot(130, 'star', 'hat_crown') + '</div>' +
      '<h1 class="gp-title">היעד היומי הושלם!</h1>' +
      '<div class="gp-sub">' + esc(S().name || 'אלוף') + ', צברת <span dir="ltr">' + g.goal + ' XP</span> היום! 🎯</div>' +
      '<div class="gp-gems">💎 <span id="gpCount">+0</span></div>' +
      '<button class="btn gold" data-a="goalClose">איזה כיף! ✨</button></div>';
    document.body.appendChild(el);
    goalFanfare();
    confetti(160);
    fireworks(6); setTimeout(() => fireworks(6), 1700); setTimeout(() => fireworks(4), 3400);
    themeRush(30, 'down', ['💎', '💎', '✨', '⭐']);
    setTimeout(() => themeRush(24, 'down', ['💎', '🎉', '💎']), 1500);
    // count the gems up to 100
    let n = 0; const target = g.gems;
    const cnt = setInterval(() => {
      n = Math.min(target, n + 3); const c = document.getElementById('gpCount'); if (c) c.textContent = '+' + n;
      if (n % 9 === 0) tone([1400 + n * 6], 0.03, 'sine', 0.04);
      if (n >= target) { clearInterval(cnt); const box = document.querySelector('.gp-gems'); if (box) box.classList.add('done'); }
    }, 40);
    keyHandler = (e) => { if (e.key === 'Enter' || e.key === 'Escape') act.goalClose(); };
    act.goalClose = () => { clearInterval(cnt); el.classList.add('out'); setTimeout(() => el.remove(), 300); keyHandler = prevKey; const chip = document.querySelector('.topbar .gem'); if (chip) chip.textContent = '💎 ' + S().gems; };
  }

  /* secret creator skin unlocked */
  const SECRET_PARTY = {
    skin_creator: { cls: 'creator', icon: '💻', title: 'פאי היוצר נפתח!', sub: ' הסקין הכי סודי במשחק — רק ליוצר שבנה אותו.', btn: 'אני היוצר! 😎', rush: ['0', '1', '💻', '</>', '✨'] },
    skin_hero: { cls: 'hero', icon: '🦸', title: 'פאי גיבור-על נפתח!', sub: ' הסקין הסודי של האחים של היוצר.', btn: 'אני גיבור-על! 🦸', rush: ['🦸', '⚡', '💥', 'π', '⭐'] }
  };
  function creatorParty(skin) {
    const P = SECRET_PARTY[skin] || SECRET_PARTY.skin_creator, sid = SECRET_PARTY[skin] ? skin : 'skin_creator';
    const old = document.getElementById('gparty'); if (old) old.remove();
    const prevKey = keyHandler;
    const el = document.createElement('div'); el.id = 'gparty'; el.className = P.cls;
    el.innerHTML = '<div class="gp-rays"></div><div class="gp-box">' +
      '<div class="gp-trophy">' + P.icon + '</div>' +
      '<div class="gp-pi">' + mascot(140, 'star', 'hat_none', sid) + '</div>' +
      '<h1 class="gp-title">' + P.title + '</h1>' +
      '<div class="gp-sub">' + rarityTag(GM.skinInfo(sid).r, sid) + P.sub + '<br>הוא כבר עליך, ומחכה ב🎒 תיק הגב.</div>' +
      '<button class="btn gold" data-a="goalClose">' + P.btn + '</button></div>';
    document.body.appendChild(el);
    goalFanfare();
    confetti(160);
    fireworks(6); setTimeout(() => fireworks(6), 1500);
    themeRush(30, 'down', P.rush);
    keyHandler = (e) => { if (e.key === 'Enter' || e.key === 'Escape') act.goalClose(); };
    act.goalClose = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); keyHandler = prevKey; render(); };
  }

  /* ===================== actions ===================== */
  const act = {
    secretOk() {
      const i = document.getElementById('sc'); if (!i) return;
      const r = GM.redeemCode(i.value);
      if (r.ok && r.gems && r.pick) { closeSheet(); render(); sfx.win(); confetti(120); giftPickSheet(r.gems); return; }
      if (r.ok && r.gems) {
        closeSheet(); render(); sfx.win(); confetti(120);
        sheet('<div style="text-align:center"><div style="font-size:64px">🎁</div><h2 style="margin:4px 0">קיבלת מתנה!</h2><div style="font-size:34px;font-weight:800;color:#0891b2">+' + r.gems + ' 💎</div><p class="mini">מתנה מהיוצר של מתמטיקוויסט 💙</p><button class="btn gold" data-a="closeSheet">תודה! 🎉</button></div>', true);
        return;
      }
      if (r.ok) { closeSheet(); render(); creatorParty(r.skin); return; }
      const m = document.getElementById('scMsg'); if (m) m.textContent = r.msg;
      sfx.bad(); i.select();
    },
    mg(v) { mgStop(); closeSheet(); if (v === 'maze') mazeStart(); else if (v === 'fall') fallStart(); else fracStart(); },
    mzGo(v) { mazeGo(v); },
    flKey(v) { flKey(v); },
    frSlice(v) { if (!FR || FR.cur.done) return; const s = FR.cur.on; s.has(+v) ? s.delete(+v) : s.add(+v); sfx.tap(); fracRender(); },
    frCheck() { if (!FR || FR.cur.done) return; const c = FR.cur; const ok = c.on.size === c.need; fracResult(ok, ok ? '' : 'צריך ' + c.need + ' פרוסות מתוך ' + c.slices); },
    frPick(v) { if (!FR || FR.cur.done) return; const c = FR.cur; const ok = c.opts[+v] === c.right; fracResult(ok, ok ? '' : 'התשובה: <b dir="ltr">' + c.right + '</b>'); },
    frNext() { if (FR) fracNext(); },
    mgQuit() { mgStop(); tab = 'challenges'; render(); },
    tab(v) { mgStop(); tab = v; closeSheet(); render(); const sc = document.getElementById('scroller'); if (sc && v !== 'home') sc.scrollTop = 0; },
    home() { mgStop(); tab = 'home'; session = null; render(); },
    ob2() { const n = (document.getElementById('nameIn') || {}).value || ''; S().name = n.trim().slice(0, 20); GM.save(); renderOnboarding(2); },
    obGoal(v) { S().dailyGoal = +v; GM.save(); renderOnboarding(3); },
    obGrade(v) { GM.setStartWorld(v); sfx.tap(); renderOnboarding(4); },
    obSkip() { S().onboarded = true; S().placementDone = true; GM.save(); GM.statsNewPlayer(false); GM.statsPing(); render(); },
    startPlacement() { startPlacement(); },
    placeNext() { const s = session; s.worldIdx++; s.worldCorrect = 0; s.worldAsked = 0; s.queue = placementBlock(s.worldIdx); s.idx = 0; s.total = 5; s.solved = 0; nextQuestion(); },
    placeStop() { finishPlacement(); },
    skill(v) { skillSheet(v); },
    world(v) {
      if (GM.worldUnlocked(v)) return;
      const w = worldOf(v); const i = MQ.WORLDS.indexOf(w); const prev = MQ.WORLDS[i - 1];
      sheet('<div style="font-size:60px">' + w.emoji + '</div><h3>' + w.name + ' נעול</h3><p style="line-height:1.6">כדי לפתוח: מסיימים את כל הנושאים ב' + prev.name + ' ועוברים את <b>מבחן סוף העולם</b> עם ' + GM.GATE_PASS + ' ומעלה, <b>או</b> עוברים מבחן קפיצה — 8 שאלות על ' + prev.name + ', מותר לטעות פעם אחת.</p><button class="btn gold" data-a="jump" data-v="' + v + '">🚀 מבחן קפיצה</button>', true);
    },
    jump(v) { startJump(v); },
    gate(v) { gateSheet(v); },
    gateGo(v) { startGate(v); },
    gateLocked(v) { sheet('<div style="text-align:center"><div style="font-size:64px">🔒</div><h3>מבחן סוף ' + esc(worldOf(v).name) + '</h3><p style="line-height:1.6">המבחן נפתח כשמסיימים את כל הנושאים בעולם (לפחות רמה 1 בכל נושא).<br>עוברים אותו עם ' + GM.GATE_PASS + ' ומעלה — והעולם הבא נפתח! 🚪</p><button class="btn" data-a="closeSheet">הבנתי! 💪</button></div>', true); },
    startLesson(v) { startLesson(v); },
    pick(v) { const s = session; if (!s || s.locked) return; s.sel = +v; sfx.tap(); document.querySelectorAll('.choice').forEach((b, i) => b.classList.toggle('sel', i === s.sel)); const b = document.getElementById('checkBtn'); if (b) b.disabled = false; },
    key(v) { typeKey(v); },
    slot(v) { session.focus = +v; refreshAnswer(); },
    check() { doCheck(); },
    hint() { useHint(); },
    buyEvent(v) {
      const err = GM.buyEventSkin(v);
      if (err) { sheet('<h3>' + err + '</h3><button class="btn" data-a="closeSheet">אוקיי</button>', true); return; }
      const purim = (GM.skinInfo(v) || {}).event === 'purim';
      sfx.win(); confetti(80); themeRush(26, 'down', purim ? ['🎭', '🎉', '🍬', '✨'] : ['❄️', '✨', '❄️']);
      sheet('<div style="text-align:center">' + mascot(130, 'star', 'hat_none', v) + '<h2>' + GM.skinInfo(v).n + ' שלך! ' + (purim ? '🎭' : '❄️') + '</h2><p class="mini">הוא נשאר אצלך לתמיד, גם אחרי ש' + (purim ? 'פורים נגמר' : 'החורף נגמר') + '.</p>' +
        '<button class="btn gold" data-a="chestWear" data-v="' + v + '">לבוש עכשיו! 😎</button><div style="height:8px"></div><button class="btn ghost" data-a="closeSheetRender">סגירה</button></div>', true);
      act.chestWear = (id) => { S().skin = id; GM.save(); closeSheet(); render(); };
    },
    closeSheetRender() { closeSheet(); render(); },
    cert(v) { showCert(v); },
    certClose() { const c = document.getElementById('cert'); if (c) c.remove(); },
    certPrint() { window.print(); },
    wheel() { wheelFlow(); },
    boss(v) { startBoss(v); },
    duo() { duoLobby(); },
    musicToggle() { S().music = S().music === false; GM.save(); if (S().music) { if (!S().sound) { S().sound = true; GM.save(); } musicStart(); } else musicStop(); render(); },
    pet() { petTab = GM.pet().p.kind ? 'food' : 'kind'; petSheet(); },
    qod() { qodSheet(); },
    qodPick(v) { qodPick(v); },
    petTab(v) { petTab = v; sfx.tap(); petSheet(); },
    petTreat(v) {
      const f = GM.PET_FOOD.find((x) => x.id === v), r = GM.petTreat(v);
      if (!r.ok) { sfx.bad(); return petSheet(r.msg || ''); }
      sfx.win(); const el = document.querySelector('.sheet .pet-huge'); if (el) { const b = el.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, 12, 80, [f.e, '💖', '✨']); }
      petSheet('יאמי! ' + f.e + ' הוא אוהב את זה!' + (r.ev && r.ev.length ? '<br>🎉 הוא גדל והפך ל' + GM.petStageName(r.ev[0].stage) + '!' : ''));
      if (r.ev && r.ev.length) { confetti(100); fireworks(2); }
      render();
    },
    petPat() { const ok = GM.petPat(); ok ? sfx.tap() : sfx.bad(); petSheet(ok ? '💖 הוא גרגר מרוב הנאה!' : 'כבר ליטפת 3 פעמים היום — תחזור מחר 😊'); if (ok) { const el = document.querySelector('.sheet .pet-huge'); if (el) { const b = el.getBoundingClientRect(); burst(b.left + b.width / 2, b.top + b.height / 2, 8, 60, ['💖', '💕']); } } },
    petAcc(v) { const r = GM.petBuyAcc(v); if (!r.ok) { sfx.bad(); return petSheet(r.msg || ''); } if (r.bought) { sfx.win(); confetti(40); } else sfx.tap(); petSheet(r.bought ? 'קנית ' + GM.PET_ACC.find((a) => a.id === v).e + ' — איזה יפה!' : ''); render(); },
    petKind(v) { GM.petSetKind(v); sfx.win(); petTab = 'food'; petSheet('עכשיו הוא ' + GM.petKind().n + '! ' + GM.pet().info.e); render(); },
    petName() { const v = ((document.getElementById('petName') || {}).value || '').trim().slice(0, 14); S().petName = v; GM.save(); closeSheet(); render(); },
    puzzle() { puzzleSheet(); },
    puzzleOk() { puzzleCheck(); },
    weekReport() { showReport(); },
    pie(v) { pieSheet(v); },
    piSecret(v) { piSecret(v); },
    secretNext() {
      finishTalk();
      const st = secretState; if (!st) return;
      if (st.i >= st.lines.length - 1) { secretState = null; const el = document.getElementById('piSecretOv'); if (el) el.remove(); if (!session && app.querySelector('.world')) render(); return; }
      st.i++; secretStep();
    },
    exam() { if (examState().skills.length) examMenu(); else examPick(); },
    examHome() { act.tab('challenges'); },
    examSk(v) { const E = examState(), i = E.skills.indexOf(v); if (i >= 0) E.skills.splice(i, 1); else E.skills.push(v); GM.save(); sfx.tap(); examPick(); },
    examWorld(v) { const E = examState(), ids = GM.skillsOf(v).map((x) => x.id), all = ids.every((id) => E.skills.includes(id)); E.skills = E.skills.filter((id) => !ids.includes(id)); if (!all) E.skills = E.skills.concat(ids); GM.save(); examPick(); },
    examPickOpen() { examPick(); },
    examMenu() { examMenu(); },
    examMenuOpen() { examMenu(); },
    examN(v) { examState().n = +v; GM.save(); examMenu(); },
    examTimer(v) { examState().timer = v === '1'; GM.save(); examMenu(); },
    examPractice() { examPractice(); },
    examStart() { examStart(); },
    examPrint() { examPrint(); },
    reportClose() { const r = document.getElementById('cert'); if (r) r.remove(); },
    duoHost() { duoLeave(true); duoSizeScreen(); },
    duoOpen(v) { duoHost(0, Math.min(DUO_MAX, Math.max(1, +v || 1))); },
    duoJoin() { duoJoin(); },
    duoLeave() { duoSend({ t: 'bye' }); duoLeave(false); },
    duoGo(v) { if (!DUO || !DUO.host || !DUO.conns.length || DUO.playing) return; const seed = (Math.random() * 4294967295) >>> 0, mode = DUO.mode || 'race'; duoSend({ t: 'start', seed, world: v, mode }); duoStart(seed, v, mode); },
    duoMode(v) { if (!DUO) return; DUO.mode = v === 'boss' ? 'boss' : 'race'; duoRoomScreen(true); },
    duoAgain() {
      if (!DUO) return;
      if (!DUO.host) { duoSend({ t: 'again' }); return; }
      DUO.players = DUO.players.filter((p) => !p.lost); duoReset(); DUO.playing = false; session = null;
      duoSend({ t: 'again' }); duoSend(duoRoster()); duoRoomScreen(true);
    },
    bossLocked(v) { const [e, n] = GM.BOSSES[v]; sheet('<div style="text-align:center"><div style="font-size:70px">' + e + '</div><h3>' + n + ' מחכה לך...</h3><p>כדי להילחם בבוס צריך לסיים את כל הנושאים בעולם הזה (לפחות רמה 1 בכל נושא).</p><button class="btn" data-a="closeSheet">הבנתי! 💪</button></div>', true); },
    bossAgain(v) { startBoss(v); },
    cont() { cont(); },
    quit() {
      const s = session;
      if (s && s.kind === 'placement') {
        sheet('<h3>לעצור את מבחן המיקום?</h3><p>העולמות שכבר עברת יישמרו.</p><div class="grid2"><button class="btn ghost" data-a="closeSheet">להמשיך</button><button class="btn bad" data-a="placeQuit">לעצור</button></div>', true);
        return;
      }
      if (s && s.kind === 'exam') { sheet('<h3 style="text-align:center">לצאת מהמבחן?</h3><p style="text-align:center">המבחן לא ייבדק ולא יקבל ציון.</p><div class="grid2"><button class="btn" data-a="closeSheet">להמשיך במבחן</button><button class="btn ghost" style="color:var(--bad)" data-a="quitYes">לצאת</button></div>', true); return; }
      sheet('<div style="text-align:center">' + mascot(90, 'sad') + '</div><h3 style="text-align:center">רגע, לצאת באמצע?</h3><p style="text-align:center">ההתקדמות בשיעור הזה לא תישמר.</p><div class="grid2"><button class="btn" data-a="closeSheet">להמשיך ללמוד</button><button class="btn ghost" style="color:var(--bad)" data-a="quitYes">לצאת</button></div>', true);
    },
    placeQuit() { closeSheet(); finishPlacement(); },
    quitYes() { closeSheet(); MQScratch.reset(); if (session && session.timer) clearInterval(session.timer); const fb = document.getElementById('fb'); if (fb) fb.remove(); session = null; render(); },
    closeSheet() { closeSheet(); },
    streakShow() { streakScreen(); },
    streakInfo() {
      const s = S(); const done = s.lastDay === GM.today();
      sheet('<div style="font-size:70px">🔥</div><h3>רצף של ' + s.streak + ' ימים</h3><p>' + (done ? 'כבר תרגלת היום ✅' : 'עוד לא תרגלת היום — שיעור אחד שומר על הרצף!') + '</p><p class="mini">🧊 הקפאות: ' + s.freezes + ' / 2 · רצף שיא: ' + s.bestStreak + '</p><button class="btn" data-a="closeSheet">סגור</button>', true);
    },
    lightning() { startLightning(); },
    report(v, el) {
      const s = session; if (!s || !s.cur) return;
      const q = s.cur; const st = S();
      st.reports = st.reports || [];
      st.reports.unshift({ t: Date.now(), skill: MQ.skillById[q.skill].name, q: plain(q.text) + ' ' + plain(q.math), app: plain(MQ.answerHtml(q)), mine: s.lastInput || '' });
      st.reports = st.reports.slice(0, 30); GM.save();
      el.textContent = '✅ נשמר! אפשר לראות בפרופיל'; el.disabled = true;
    },
    copyReports() {
      const txt = (S().reports || []).map((r, i) => (i + 1) + ') [' + r.skill + '] ' + r.q + '\n   תשובת האפליקציה: ' + r.app + '\n   התשובה שלי: ' + r.mine).join('\n\n');
      try { navigator.clipboard.writeText(txt); } catch (e) { /* ignore */ }
      const b = document.querySelector('[data-a="copyReports"]'); if (b) b.textContent = '✅ הועתק!';
    },
    clearReports() { S().reports = []; GM.save(); render(); },
    scratch() {
      const q = session && session.cur; if (!q) return;
      MQScratch.open('<div>' + q.text + '</div>' + (q.math ? '<div class="qmath">' + q.math + '</div>' : ''));
    },
    lcheck() { hushPi(); lightningCheck(); },
    say() { const s = session; if (!s || !s.cur) return; if (talk) { finishTalk(); return; } sayQuestion(s.kind === 'lightning'); },
    talkSkip() { finishTalk(); },
    voiceToggle() { S().voice = S().voice === false; GM.save(); render(); if (S().voice) [0, 1, 2, 3, 4, 5].forEach((i) => setTimeout(() => piBlip('פאי מדבר'[i], i === 5, false), i * 70)); },
    lquit() { lightningEnd(true); },
    review() { startReview(); },
    buy(v) { const err = GM.buy(v); if (err) { sheet('<h3>' + err + '</h3><button class="btn" data-a="closeSheet">אוקיי</button>', true); return; } sfx.win(); confetti(30); render(); },
    openChest(v) { openChestFlow(v); },
    equip(v) {
      if (!S().owned.includes(v) && !['skin_classic', 'hat_none', 'theme_light', 'dance_wiggle'].includes(v)) return;
      if (v.startsWith('hat_')) S().hat = v; else if (v.startsWith('skin_')) S().skin = v; else if (v.startsWith('dance_')) { S().dance = v; GM.save(); return danceShow(v); } else S().theme = v;
      GM.save(); sfx.tap();
      const sc = document.getElementById('scroller'); const y = sc ? sc.scrollTop : 0, wy = window.scrollY;
      render();
      const sc2 = document.getElementById('scroller'); if (sc2) sc2.scrollTop = y;
      window.scrollTo(0, wy);
    },
    sound() { S().sound = !S().sound; GM.save(); render(); },
    goal(v) { S().dailyGoal = +v; GM.save(); render(); },
    rename() { sheet('<h3>איך קוראים לך?</h3><input class="input" id="rn" maxlength="20" value="' + esc(S().name) + '"><div style="height:12px"></div><button class="btn" data-a="renameOk">שמירה</button>', true); setTimeout(() => { const i = document.getElementById('rn'); if (i) i.focus(); }, 50); },
    renameOk() { S().name = document.getElementById('rn').value.trim().slice(0, 20); GM.save(); closeSheet(); render(); },
    export() {
      const code = GM.exportCode();
      sheet('<h3>📤 קוד הגיבוי שלך</h3><p class="mini">העתיקו ושמרו (למשל בהודעה לעצמכם). במכשיר החדש: פרופיל ← שחזור.</p><textarea class="input" id="exp" rows="5" style="font-size:12px;direction:ltr;text-align:left" readonly>' + code + '</textarea><div style="height:10px"></div><button class="btn" data-a="copyExp">📋 העתקה</button>', true);
    },
    copyExp() { const t = document.getElementById('exp'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } const b = document.querySelector('[data-a="copyExp"]'); if (b) b.textContent = '✅ הועתק!'; },
    import() { sheet('<h3>📥 שחזור התקדמות</h3><p class="mini">הדביקו כאן את קוד הגיבוי. <b>זה יחליף את ההתקדמות הנוכחית במכשיר הזה.</b></p><textarea class="input" id="imp" rows="5" style="font-size:12px;direction:ltr;text-align:left"></textarea><div style="height:10px"></div><button class="btn" data-a="importOk">שחזור</button>', true); },
    importOk() { const ok = GM.importCode(document.getElementById('imp').value); closeSheet(); if (ok) { render._scrolled = false; tab = 'home'; render(); confetti(40); } else sheet('<h3>😕 הקוד לא תקין</h3><p>בדקו שהעתקתם את כולו.</p><button class="btn" data-a="closeSheet">אוקיי</button>', true); },
    reset() { sheet('<h3>⚠️ איפוס הכול?</h3><p>כל הנקודות, היהלומים, הרצף וההתקדמות יימחקו <b>לצמיתות</b>. אי אפשר לבטל.</p><div class="grid2"><button class="btn" data-a="closeSheet">ביטול</button><button class="btn bad" data-a="resetYes">למחוק הכול</button></div>', true); },
    resetYes() { GM.reset(); closeSheet(); tab = 'home'; render._scrolled = false; render(); }
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]'); if (!el) return;
    const fn = act[el.dataset.a]; if (fn) { e.preventDefault(); fn(el.dataset.v, el); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.id === 'sc') { e.preventDefault(); act.secretOk(); return; }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (window.MQScratch && MQScratch.onKey(e)) return;
    if (document.getElementById('ovl')) { if (e.key === 'Escape') closeSheet(); return; }
    if (keyHandler) keyHandler(e);
  });
  // keep streak/quests fresh when returning to the app
  document.addEventListener('visibilitychange', () => { if (!document.hidden) GM.statsPing(); if (!document.hidden && !session && !L && !DUO && !document.querySelector('.duo-lobby')) render(); });

  /* ===================== 📲 add the game to the phone's home screen ===================== */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (tab === 'home' && !session && !L && S().onboarded) render(); });
  window.addEventListener('appinstalled', () => { installEvt = null; S().installHide = true; GM.save(); });
  const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isPhone = () => isIOS() || /android/i.test(navigator.userAgent);
  function installCardHtml() {
    if (isStandalone() || S().installHide || (!isPhone() && !installEvt)) return '';
    return '<div class="card row install-card"><img src="icon-192.png" alt="" class="ic-icon"><div class="grow"><b>📲 מתמטיקוויסט על מסך הבית</b><div class="mini">פותחים בלחיצה אחת, כמו אפליקציה אמיתית — וזה עובד גם בלי אינטרנט!</div></div>' +
      '<div class="ic-btns"><button class="btn small" data-a="install">הוספה</button><button class="ic-x" data-a="installHide" title="לא עכשיו">✕</button></div></div>';
  }
  function installFlow() {
    if (isStandalone()) return;
    if (installEvt) {   // Android / Chrome: the real "install" window
      const ev = installEvt; installEvt = null;
      ev.prompt();
      ev.userChoice.then((c) => { if (c && c.outcome === 'accepted') { S().installHide = true; GM.save(); } render(); }).catch(() => {});
      return;
    }
    const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|Snapchat/i.test(navigator.userAgent);
    let body = '<div style="text-align:center"><img src="icon-192.png" alt="" style="width:72px;height:72px;border-radius:18px"><h3>📲 הוספה למסך הבית</h3></div>';
    if (isIOS()) {
      body += (inApp ? '<p class="install-warn">⚠️ קודם פותחים את הקישור ב־<b>Safari</b>: לוחצים על ⋯ או על 🧭 ובוחרים "פתיחה ב־Safari".</p>' : '') +
        '<ol class="install-steps"><li>לוחצים למטה על כפתור <b>השיתוף</b> <span class="ios-share">⬆️</span></li><li>גוללים ולוחצים על <b>"הוספה למסך הבית"</b> ➕</li><li>לוחצים <b>"הוסף"</b> למעלה — וזהו! 🎉</li></ol>';
    } else {
      body += (inApp ? '<p class="install-warn">⚠️ קודם פותחים את הקישור ב־<b>Chrome</b>: לוחצים על ⋮ ובוחרים "פתיחה בדפדפן".</p>' : '') +
        '<ol class="install-steps"><li>לוחצים על <b>⋮</b> (שלוש הנקודות) למעלה</li><li>בוחרים <b>"הוספה למסך הבית"</b> או <b>"התקנת אפליקציה"</b> 📲</li><li>לוחצים <b>"התקנה"</b> — וזהו! 🎉</li></ol>';
    }
    body += '<p class="mini" style="text-align:center">אחרי זה פאי יחכה לך על מסך הבית 🐥</p><button class="btn" data-a="closeSheet">הבנתי!</button>';
    sheet(body, true);
  }
  act.install = installFlow;
  act.installHide = () => { S().installHide = true; GM.save(); render(); };

  /* ===================== ⏳ time machine: puzzles from famous mathematicians ===================== */
  const TM = [
    { id: 'ahmes', y: '1650 לפנה״ס', who: 'אחמס', where: '🇪🇬 מצרים', e: '📜',
      story: 'הסופר אחמס כתב על מגילת פפירוס חידה עתיקה: יש 7 בתים. בכל בית 7 חתולים. כל חתול תפס 7 עכברים. כל עכבר אכל 7 שיבולי חיטה.',
      q: 'כמה שיבולים ניצלו בזכות החתולים?', a: 2401, hint: '7 × 7 × 7 × 7', why: '7 × 7 = 49 חתולים, × 7 = 343 עכברים, × 7 = 2,401 שיבולים!' },
    { id: 'pythagoras', y: '530 לפנה״ס', who: 'פיתגורס', where: '🇬🇷 יוון', e: '📐',
      story: 'פיתגורס גילה סוד על משולש ישר-זווית: אם מעלים בריבוע את שתי הצלעות הקצרות ומחברים — מקבלים את הצלע הארוכה בריבוע.',
      q: 'במשולש ישר-זווית הצלעות הקצרות הן 6 ו-8. כמה אורך הצלע הארוכה?', a: 10, hint: '6² + 8² = 36 + 64 = ?²', why: '36 + 64 = 100, ו-10 × 10 = 100. אז הצלע היא 10!' },
    { id: 'euclid', y: '300 לפנה״ס', who: 'אוקלידס', where: '🇬🇷 אלכסנדריה', e: '🏛️',
      story: 'אוקלידס המציא דרך חכמה למצוא את המחלק המשותף הגדול ביותר של שני מספרים — ומשתמשים בה עד היום במחשבים!',
      q: 'מה המספר הגדול ביותר שמחלק גם את 48 וגם את 18?', a: 6, hint: 'נסה: האם 9 מחלק את 48? ומה עם 6?', why: '48 = 6 × 8 ו-18 = 6 × 3. אין מספר גדול יותר שמחלק את שניהם.' },
    { id: 'eratosthenes', y: '240 לפנה״ס', who: 'ארטוסתנס', where: '🇬🇷 יוון', e: '🧮',
      story: 'ארטוסתנס המציא "נפה" שמסננת מספרים: מוחקים כפולות של 2, של 3, של 5... ומה שנשאר הם המספרים הראשוניים — שמתחלקים רק ב-1 ובעצמם.',
      q: 'כמה מספרים ראשוניים יש בין 1 ל-30?', a: 10, hint: 'מתחילים: 2, 3, 5, 7, 11...', why: '2, 3, 5, 7, 11, 13, 17, 19, 23, 29 — בדיוק 10!' },
    { id: 'diophantus', y: '250 לספירה', who: 'דיופנטוס', where: '🇬🇷 אלכסנדריה', e: '🪦',
      story: 'על המצבה של דיופנטוס כתבו חידה: שישית מחייו היה ילד, עוד שתים-עשרה נער, עוד שביעית רווק, 5 שנים אחרי החתונה נולד בנו, הבן חי חצי מחיי אביו, ואביו חי עוד 4 שנים אחריו.',
      q: 'בן כמה היה דיופנטוס כשנפטר?', a: 84, hint: 'המספר מתחלק ב-6, ב-12 וב-7...', why: '84: 14 ילד + 7 נער + 12 רווק + 5 + 42 (הבן) + 4 = 84!' },
    { id: 'brahmagupta', y: '628', who: 'ברהמגופטה', where: '🇮🇳 הודו', e: '0️⃣',
      story: 'ברהמגופטה היה מהראשונים שכתבו חוקים לאפס ולמספרים שליליים. הוא קרא למספרים חיוביים "רכוש" ולשליליים "חוב".',
      q: 'יש לך 5 מטבעות, ואתה חייב 8. כמה יש לך באמת? <span dir="ltr">5 − 8 = ?</span>', a: -3, hint: 'אחרי שתחזיר 5, עדיין תהיה חייב...', why: '5 − 8 = −3. אתה עדיין חייב 3 מטבעות!' },
    { id: 'khwarizmi', y: '820', who: 'אל-חוואריזמי', where: '🇮🇶 בגדד', e: '🔤',
      story: 'אל-חוואריזמי כתב ספר על פתרון משוואות. מהשם שלו באה המילה "אלגוריתם", ומהספר שלו — המילה "אלגברה"!',
      q: 'מספר ועוד אותו מספר ועוד 10 שווים 40. מה המספר? <span dir="ltr">x + x + 10 = 40</span>', a: 15, hint: 'קודם מורידים את ה-10: x + x = 30', why: 'x + x = 30, אז x = 15. בדיקה: 15 + 15 + 10 = 40 ✔' },
    { id: 'fibonacci', y: '1202', who: 'פיבונאצ׳י', where: '🇮🇹 איטליה', e: '🐇',
      story: 'פיבונאצ׳י שאל כמה זוגות ארנבים יהיו אם כל זוג מוליד זוג חדש כל חודש. יצאה סדרה מיוחדת: כל מספר הוא סכום שני הקודמים.',
      q: 'מה המספר הבא? <span dir="ltr">1, 1, 2, 3, 5, 8, 13, 21, ?</span>', a: 34, hint: 'מחברים את שני האחרונים', why: '13 + 21 = 34. הסדרה הזאת מופיעה גם בפרחים ובשבלולים! 🌻' },
    { id: 'gauss', y: '1787', who: 'גאוס', where: '🇩🇪 גרמניה', e: '👦',
      story: 'כשגאוס היה בן 10, המורה ביקש מהכיתה לחבר את כל המספרים מ-1 עד 100 — כדי שיהיה לו שקט. גאוס פתר תוך דקה!',
      q: 'כמה זה <span dir="ltr">1 + 2 + 3 + ... + 100</span>?', a: 5050, hint: '1 + 100 = 101, 2 + 99 = 101... כמה זוגות כאלה יש?', why: '50 זוגות שכל אחד שווה 101: 50 × 101 = 5,050!' },
    { id: 'ramanujan', y: '1918', who: 'רמנוג׳ן', where: '🇮🇳 הודו', e: '🚕',
      story: 'חבר של רמנוג׳ן הגיע אליו במונית מספר 1729 ואמר שזה מספר משעמם. רמנוג׳ן ענה: "לא! זה המספר הקטן ביותר שאפשר לכתוב כסכום של שתי חזקות שלישיות בשתי דרכים!"',
      q: 'כמה זה <span dir="ltr">12³ + 1³</span>? <span dir="ltr">(12 × 12 × 12 + 1)</span>', a: 1729, hint: '12 × 12 = 144, ו-144 × 12 = ?', why: '1,728 + 1 = 1,729. וגם 10³ + 9³ = 1,000 + 729 = 1,729! 🤯' }
  ];
  const TM_PRIZE = 40;
  function tmState() { const s = S(); s.tm = s.tm || { solved: [], tries: {} }; return s.tm; }
  function tmCardHtml() {
    const T = tmState();
    return '<div class="card row tm-card"><span class="big-emoji">⏳</span><div class="grow"><h3 style="margin:0">מכונת הזמן</h3><div class="mini">חידות של מתמטיקאים מפורסמים מההיסטוריה · ' + T.solved.length + '/' + TM.length + ' · ' + TM_PRIZE + '💎 לכל חידה</div></div><button class="btn small gold" data-a="tm">לטוס! 🚀</button></div>';
  }
  function tmScreen() {
    const T = tmState();
    let h = '<div class="screen"><div class="lesson-top"><button class="x" data-a="tab" data-v="challenges">✕</button><div class="grow mg-title">⏳ מכונת הזמן</div><div class="mg-score">' + T.solved.length + '/' + TM.length + '</div></div><div class="scroll"><div class="tm-line">';
    TM.forEach((x, i) => {
      const done = T.solved.includes(x.id), open = i === 0 || T.solved.includes(TM[i - 1].id);
      h += '<button class="tm-stop' + (done ? ' done' : open ? ' open' : ' locked') + '" ' + (open ? 'data-a="tmGo" data-v="' + x.id + '"' : 'data-a="tmLocked"') + '>' +
        '<span class="tm-e">' + (open ? x.e : '🔒') + '</span><div class="grow"><b>' + (open ? x.who : '???') + '</b><small>' + x.y + ' · ' + x.where + '</small></div><span>' + (done ? '✅' : open ? '▶️' : '') + '</span></button>';
    });
    h += '</div>' + (T.solved.length === TM.length ? '<div class="card" style="text-align:center">🏆 פתרת את כל החידות של ההיסטוריה! אתה מתמטיקאי אמיתי!</div>' : '') + '</div></div>';
    app.innerHTML = h; keyHandler = null;
  }
  function tmSheet(id, msg) {
    const x = TM.find((t) => t.id === id), T = tmState(), done = T.solved.includes(id), tries = T.tries[id] || 0;
    let b = '<div class="tm-sheet"><div class="tm-head"><span>' + x.e + '</span><div><b>' + x.who + '</b><small>' + x.y + ' · ' + x.where + '</small></div></div>' +
      '<p class="tm-story">' + x.story + '</p><div class="tm-q">❓ ' + x.q + '</div>';
    if (done) b += '<div class="fr-msg ok">✅ התשובה: <b dir="ltr">' + fmtN(x.a) + '</b></div><p class="mini">' + x.why + '</p>' + (msg || '');
    else b += '<div class="row"><input class="input grow" id="tmIn" inputmode="numeric" dir="ltr" placeholder="התשובה שלך" autocomplete="off"><button class="btn small gold" data-a="tmCheck" data-v="' + id + '">בדיקה</button></div>' +
      (msg || '') + (tries >= 2 ? '<div class="pt-box pt-tip"><b>💡 רמז:</b> <span dir="auto">' + x.hint + '</span></div>' : '');
    b += '<button class="btn ghost" style="margin-top:10px" data-a="closeSheet">סגירה</button></div>';
    sheet(b, true);
    const inp = document.getElementById('tmIn'); if (inp) { inp.focus(); inp.onkeydown = (e) => { if (e.key === 'Enter') act.tmCheck(id); }; }
  }
  act.tm = () => { mgStop(); tmScreen(); };
  act.tmLocked = () => { sfx.bad(); mgToast('🔒 קודם פותרים את החידה הקודמת', true); };
  act.tmGo = (id) => { const i = TM.findIndex((t) => t.id === id); if (i < 0 || (i > 0 && !tmState().solved.includes(TM[i - 1].id))) return act.tmLocked(); sfx.tap(); tmSheet(id); };
  act.tmCheck = (id) => {
    const x = TM.find((t) => t.id === id), T = tmState(), raw = ((document.getElementById('tmIn') || {}).value || '').trim();
    if (!raw) return;
    const v = Number(raw.replace(/[−–]/g, '-').replace(/[^\d.-]/g, ''));
    if (v === x.a) {
      T.solved.push(id); S().gems += TM_PRIZE; GM.save(); sfx.win(); confetti(90);
      tmSheet(id, '<div class="reward-line">💎 +' + TM_PRIZE + ' יהלומים!</div>'); tmScreen();
    } else {
      T.tries[id] = (T.tries[id] || 0) + 1; GM.save(); sfx.bad();
      tmSheet(id, '<div class="fr-msg bad">❌ לא בדיוק... נסה שוב!</div>');
    }
  };

  /* ===================== ✏️ question creator: write a question and share it as a link ===================== */
  const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))));
  function qmCardHtml() {
    return '<div class="card row"><span class="big-emoji">✏️</span><div class="grow"><h3 style="margin:0">יוצר השאלות</h3><div class="mini">ממציאים שאלה ושולחים לחברים בקישור — שינסו לפתור!</div></div><button class="btn small" data-a="qmMake">ליצור</button></div>';
  }
  function qmMakeSheet(msg) {
    sheet('<div class="qm"><div style="text-align:center;font-size:42px">✏️</div><h3 style="text-align:center;margin:2px 0 10px">יוצר השאלות</h3>' +
      '<label class="mini">השאלה שלך</label><textarea class="input" id="qmQ" maxlength="140" rows="3" placeholder="למשל: לדני יש 12 סוכריות והוא נתן חצי לחבר. כמה נשארו לו?"></textarea>' +
      '<label class="mini">התשובה (מספר)</label><input class="input" id="qmA" inputmode="numeric" dir="ltr" maxlength="9" placeholder="6" autocomplete="off">' +
      '<p class="mini">🔒 לא כותבים בשאלה שמות אמיתיים, כתובות או טלפונים.</p>' + (msg ? '<div class="fr-msg bad">' + msg + '</div>' : '') +
      '<button class="btn gold" data-a="qmLink">🔗 ליצור קישור</button><button class="btn ghost" style="margin-top:8px" data-a="closeSheet">ביטול</button></div>', true);
  }
  act.qmMake = () => qmMakeSheet();
  act.qmLink = () => {
    const q = ((document.getElementById('qmQ') || {}).value || '').trim().slice(0, 140);
    const raw = ((document.getElementById('qmA') || {}).value || '').trim().replace(/[−–]/g, '-');
    const a = Number(raw.replace(/[^\d.-]/g, ''));
    if (q.length < 5) return qmMakeSheet('צריך לכתוב שאלה 🙂');
    if (raw === '' || !isFinite(a)) return qmMakeSheet('התשובה צריכה להיות מספר');
    const url = location.origin + location.pathname + '#q=' + b64e({ q, a });
    S().stats.madeQ = (S().stats.madeQ || 0) + 1; GM.save();
    sheet('<div style="text-align:center"><div style="font-size:46px">🎉</div><h3>השאלה מוכנה!</h3><div class="qm-preview">' + esc(q) + '</div>' +
      '<input class="input" id="qmUrl" dir="ltr" readonly value="' + esc(url) + '">' +
      '<div class="grid2" style="margin-top:8px">' + (navigator.share ? '<button class="btn gold" data-a="qmShare">📤 לשתף</button>' : '') + '<button class="btn" data-a="qmCopy">📋 להעתיק</button></div>' +
      '<button class="btn ghost" style="margin-top:8px" data-a="closeSheet">סגירה</button></div>', true);
  };
  act.qmCopy = () => {
    const i = document.getElementById('qmUrl'); if (!i) return;
    i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).catch(() => document.execCommand('copy'));
    mgToast('📋 הקישור הועתק!');
  };
  act.qmShare = () => { const i = document.getElementById('qmUrl'); if (i && navigator.share) navigator.share({ title: 'חידה ממתמטיקוויסט', text: 'תצליח לפתור את השאלה שלי? 🤔', url: i.value }).catch(() => {}); };
  let QM = null;
  function qmSolveSheet(msg) {
    let b = '<div style="text-align:center"><div style="font-size:46px">📨</div><h3 style="margin:2px 0">קיבלת שאלה מחבר!</h3><div class="qm-preview">' + esc(QM.q) + '</div>';
    if (QM.done) b += '<div class="fr-msg ' + (QM.ok ? 'ok' : 'bad') + '">' + (QM.ok ? '✅ נכון! כל הכבוד!' : '🤔 התשובה: <b dir="ltr">' + fmtN(QM.a) + '</b>') + '</div><button class="btn gold" style="margin-top:10px" data-a="qmMake">✏️ ליצור שאלה משלי</button>';
    else b += '<div class="row"><input class="input grow" id="qmIn" inputmode="numeric" dir="ltr" placeholder="התשובה שלך" autocomplete="off"><button class="btn small gold" data-a="qmTry">בדיקה</button></div>' + (msg || '');
    b += '<button class="btn ghost" style="margin-top:8px" data-a="closeSheet">סגירה</button></div>';
    sheet(b, true);
    const inp = document.getElementById('qmIn'); if (inp) inp.onkeydown = (e) => { if (e.key === 'Enter') act.qmTry(); };
  }
  act.qmTry = () => {
    if (!QM) return;
    const raw = ((document.getElementById('qmIn') || {}).value || '').trim(); if (!raw) return;
    const v = Number(raw.replace(/[−–]/g, '-').replace(/[^\d.-]/g, ''));
    QM.tries++;
    if (v === QM.a) { QM.done = true; QM.ok = true; sfx.win(); confetti(70); return qmSolveSheet(); }
    sfx.bad();
    if (QM.tries >= 3) { QM.done = true; return qmSolveSheet(); }
    qmSolveSheet('<div class="fr-msg bad">❌ לא... עוד ' + (3 - QM.tries) + ' ניסיונות</div>');
  };
  /* ===================== 🏆 weekly league: nicknames only, nothing personal ever leaves the device =====================
     What is sent: a random player id, a nickname made from the lists below, and this week's XP. Nothing else. */
  // Firebase project "mathquest-league" (the web key is public by design; the security rules in firestore-rules.txt protect the data)
  const LEAGUE = window.MQ_LEAGUE_TEST || { project: 'mathquest-league', key: 'AIzaSyCqA5ReybzvA4d2rlfAaaug0p2soifmvdY' };
  const LG_ANIMALS = ['דרקון', 'נמר', 'פינגווין', 'ינשוף', 'דולפין', 'שועל', 'קוף', 'זאב', 'פנדה', 'כריש', 'נשר', 'צב', 'ארנב', 'לוויתן', 'תוכי', 'אריה', 'סנאי', 'קיפוד', 'רובוט', 'חד-קרן'];
  const LG_ADJ = ['כחול', 'אדום', 'ירוק', 'סגול', 'זהוב', 'כסוף', 'מהיר', 'חכם', 'אמיץ', 'שמח', 'מגניב', 'ענק', 'זריז', 'נוצץ', 'קסום', 'סקרן'];
  const LG_PRIZES = [300, 200, 100];   // 1st–3rd; places 4–10 get 50
  const LG_MAX = 5000;                 // the server refuses more XP than this in a week
  const leagueOn = () => !!(LEAGUE.project && LEAGUE.key);
  function lgState() { const s = S(); s.league = s.league || { id: '', nick: '', paid: {}, pushed: 0 }; s.league.paid = s.league.paid || {}; return s.league; }
  function lgNick() { return rng.pick(LG_ANIMALS) + ' ' + rng.pick(LG_ADJ) + ' ' + (1 + Math.floor(Math.random() * 99)); }
  function lgId() { const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < 12; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
  // the week starts on Sunday
  function lgWeek(offset) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - d.getDay() + (offset || 0) * 7); return GM.today(d.getTime()); }
  function lgWeekXp() {
    const h = S().history || {}, start = new Date(lgWeek() + 'T12:00:00'); let sum = 0;
    for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); sum += h[GM.today(d.getTime())] || 0; }
    return Math.min(LG_MAX, Math.round(sum));
  }
  const lgBase = () => 'https://firestore.googleapis.com/v1/projects/' + LEAGUE.project + '/databases/(default)/documents';
  function lgFetch(url, opt) {
    const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000);
    return fetch(url + (url.includes('?') ? '&' : '?') + 'key=' + LEAGUE.key, Object.assign({ signal: c.signal, headers: { 'Content-Type': 'application/json' } }, opt)).then((r) => { clearTimeout(t); if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  // anonymous sign-in: the server gives this device a random id, so only this device can change its own score
  function lgAuth() {
    const L = lgState();
    if (L.tok && L.tokExp > Date.now() + 60000) return Promise.resolve(L.tok);
    const c = new AbortController(); setTimeout(() => c.abort(), 8000);
    const req = L.refresh
      ? fetch('https://securetoken.googleapis.com/v1/token?key=' + LEAGUE.key, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(L.refresh) })
        .then((r) => { if (!r.ok) throw new Error('auth'); return r.json(); }).then((j) => ({ tok: j.id_token, refresh: j.refresh_token, exp: +j.expires_in, uid: j.user_id }))
      : fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + LEAGUE.key, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) })
        .then((r) => { if (!r.ok) throw new Error('auth'); return r.json(); }).then((j) => ({ tok: j.idToken, refresh: j.refreshToken, exp: +j.expiresIn, uid: j.localId }));
    return req.then((a) => { L.tok = a.tok; L.refresh = a.refresh; L.tokExp = Date.now() + a.exp * 1000; L.uid = a.uid; GM.save(); return a.tok; });
  }
  function lgPush() {
    const L = lgState();
    return lgAuth().then((tok) => lgFetch(lgBase() + '/weeks/' + lgWeek() + '/players/' + L.uid, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ fields: { nick: { stringValue: L.nick }, xp: { integerValue: String(lgWeekXp()) } } }) }))
      .then(() => { L.pushed = Date.now(); GM.save(); });
  }
  function lgTop(week) {
    return lgFetch(lgBase() + '/weeks/' + week + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'players' }], orderBy: [{ field: { fieldPath: 'xp' }, direction: 'DESCENDING' }], limit: 50 } }) })
      .then((rows) => rows.filter((r) => r.document).map((r) => ({ id: r.document.name.split('/').pop(), nick: r.document.fields.nick.stringValue, xp: +r.document.fields.xp.integerValue })));
  }
  // send this week's XP (at most every 2 minutes unless forced)
  function leagueSync(force) {
    const L = lgState();
    if (!leagueOn() || !L.id || !navigator.onLine) return Promise.resolve();
    if (!force && Date.now() - (L.pushed || 0) < 120000) return Promise.resolve();
    return lgPush().catch(() => {});
  }
  // last week's prize, once
  function lgPrize() {
    const L = lgState(), w = lgWeek(-1);
    if (!L.id || L.paid[w] || (L.joined && L.joined > new Date(lgWeek() + 'T00:00:00').getTime())) return Promise.resolve(null);
    return lgTop(w).then((rows) => {
      L.paid[w] = 1;
      const i = rows.findIndex((r) => r.id === L.uid);
      const gems = i < 0 ? 0 : i < 3 ? LG_PRIZES[i] : i < 10 ? 50 : 0;
      if (gems) S().gems += gems;
      GM.save(); return gems ? { place: i + 1, gems } : null;
    }).catch(() => null);
  }
  function leagueCardHtml() {
    const L = lgState();
    return '<div class="card row lg-card"><span class="big-emoji">🏆</span><div class="grow"><h3 style="margin:0">ליגה שבועית</h3><div class="mini">' +
      (!leagueOn() ? 'בקרוב! 🔧' : L.id ? esc(L.nick) + ' · ' + lgWeekXp() + ' XP השבוע' : 'מתחרים עם ילדים אחרים — רק עם כינוי!') + '</div></div><button class="btn small gold" data-a="league">' + (L.id ? 'לטבלה' : 'להצטרף') + '</button></div>';
  }
  function lgDaysLeft() { return 7 - new Date().getDay(); }
  function leagueJoinSheet() {
    const opts = [lgNick(), lgNick(), lgNick()];
    sheet('<div style="text-align:center"><div style="font-size:50px">🏆</div><h3 style="margin:2px 0">ליגה שבועית</h3>' +
      '<p class="mini" style="line-height:1.6">כל שבוע מתחרים מי צובר הכי הרבה XP.<br>🥇 300💎 · 🥈 200💎 · 🥉 100💎 · מקומות 4–10: 50💎</p>' +
      '<p style="font-weight:700;margin:10px 0 6px">בחר כינוי:</p><div class="lg-nicks">' + opts.map((n) => '<button class="btn ghost" data-a="lgJoin" data-v="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div>' +
      '<button class="btn ghost small" data-a="league" style="margin-top:6px">🎲 כינויים אחרים</button>' +
      '<p class="mini" style="margin-top:10px">🔒 בליגה רואים רק את הכינוי והניקוד. בלי שם, בלי תמונה ובלי שום פרט אישי.</p>' +
      '<button class="btn ghost" data-a="closeSheet">לא עכשיו</button></div>', true);
  }
  function leagueScreen(rows, err, prize) {
    const L = lgState();
    let h = '<div class="screen"><div class="lesson-top"><button class="x" data-a="tab" data-v="challenges">✕</button><div class="grow mg-title">🏆 ליגה שבועית</div><div class="mg-score">⏳ ' + lgDaysLeft() + ' ימים</div></div><div class="scroll">';
    if (prize) h += '<div class="card lg-prize">🎉 בשבוע שעבר הגעת למקום ' + prize.place + '! קיבלת ' + prize.gems + '💎</div>';
    h += '<div class="card lg-me"><b>' + esc(L.nick) + '</b><span>' + lgWeekXp() + ' XP השבוע</span></div>';
    if (err) h += '<div class="card" style="text-align:center">📡 אין חיבור לשרת כרגע. נסה שוב עוד מעט.<br><button class="btn small" style="margin-top:8px" data-a="league">נסה שוב</button></div>';
    else if (!rows) h += '<div class="card" style="text-align:center">טוען... ⏳</div>';
    else {
      h += '<div class="lg-table">' + (rows.length ? rows.map((r, i) => '<div class="lg-row' + (r.id === L.uid ? ' me' : '') + '"><span class="lg-place">' + (['🥇', '🥈', '🥉'][i] || i + 1) + '</span><span class="grow">' + esc(r.nick) + '</span><b>' + r.xp + '</b></div>').join('') : '<div class="mini" style="text-align:center;padding:16px">עדיין אין אף אחד השבוע — תהיה הראשון! 🚀</div>') + '</div>';
      h += '<p class="mini" style="text-align:center">הטבלה מתאפסת בכל יום ראשון. הפרסים מגיעים כשנכנסים לליגה בשבוע הבא.</p>';
    }
    h += '<div style="text-align:center;margin:10px 0 20px"><button class="btn ghost small" data-a="lgLeave">לצאת מהליגה</button></div></div></div>';
    app.innerHTML = h; keyHandler = null;
  }
  act.league = () => {
    mgStop();
    if (!leagueOn()) { sheet('<div style="text-align:center"><div style="font-size:50px">🔧</div><h3>הליגה תיפתח בקרוב!</h3><p>צריך שמבוגר יחבר את המשחק לשרת. אחרי זה אפשר יהיה להתחרות עם ילדים אחרים 🏆</p><button class="btn" data-a="closeSheet">הבנתי</button></div>', true); return; }
    const L = lgState();
    if (!L.id) return leagueJoinSheet();
    closeSheet(); leagueScreen(null);
    let prize = null;
    lgPrize().then((p) => { prize = p; if (p) { sfx.win(); confetti(120); } return leagueSync(true); })
      .then(() => lgTop(lgWeek())).then((rows) => { if (document.querySelector('.lg-me')) leagueScreen(rows, false, prize); })
      .catch(() => { if (document.querySelector('.lg-me')) leagueScreen(null, true, prize); });
  };
  act.lgJoin = (nick) => {
    if (!nick || !new RegExp('^(' + LG_ANIMALS.join('|') + ') (' + LG_ADJ.join('|') + ') [0-9]{1,2}$').test(nick)) return;
    const L = lgState(); L.id = lgId(); L.nick = nick; L.joined = Date.now(); L.pushed = 0; GM.save();
    sfx.win(); confetti(60); act.league();
  };
  act.lgLeave = () => {
    sheet('<div style="text-align:center"><h3>לצאת מהליגה?</h3><p class="mini">הכינוי יימחק מהמשחק שלך. אפשר להצטרף שוב מתי שרוצים.</p><div class="grid2"><button class="btn" data-a="lgLeaveOk">כן, לצאת</button><button class="btn ghost" data-a="closeSheet">ביטול</button></div></div>', true);
  };
  act.lgLeaveOk = () => {
    const L = lgState();
    // take the nickname off this week's table too
    if (leagueOn() && L.uid) lgAuth().then((tok) => lgFetch(lgBase() + '/weeks/' + lgWeek() + '/players/' + L.uid, { method: 'DELETE', headers: { Authorization: 'Bearer ' + tok } })).catch(() => {}); L.id = ''; L.nick = ''; L.pushed = 0; GM.save(); closeSheet(); tab = 'challenges'; render(); };

  // a link ending in #q=... opens a friend's question
  function qmFromHash() {
    const m = location.hash.match(/^#q=([A-Za-z0-9_-]+)$/); if (!m) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const o = b64d(m[1]);
      if (typeof o.q !== 'string' || typeof o.a !== 'number' || !isFinite(o.a)) return;
      QM = { q: o.q.slice(0, 140), a: o.a, tries: 0, done: false, ok: false };
      setTimeout(qmSolveSheet, 900);
    } catch (e) { /* broken link — ignore */ }
  }

  /* 🏫 the classroom buttons (see teachRoom) */
  act.teachRoom = () => { if (!TR) return; TR.i = 0; teachRoom(); };
  act.trNext = () => { if (TR) { TR.i++; sfx.tap(); teachRoom(); } };
  act.trBack = () => { if (TR) { TR.i = Math.max(0, TR.i - 1); sfx.tap(); teachRoom(); } };
  act.trClose = () => { const r = document.getElementById('teachRoom'); if (r) r.remove(); };
  act.trSkip = () => { if (!TR) return; const k = trSlides().findIndex((x) => x.back); if (k >= 0) { TR.i = k; sfx.tap(); teachRoom(); } };
  act.trStart = () => {
    if (!TR || TR.mode !== 'learn') return act.trClose();
    const id = TR.id; S().learned = S().learned || {}; S().learned[id] = 1; GM.save();
    act.trClose(); TR = null; startLesson(id, true);
  };
  act.learn = (v) => { if (MQ.skillById[v]) learnRoom(v); };
  /* 🎁 a gift code that lets you choose ONE skin */
  function giftPickSheet(gems) {
    const s = S(), list = GM.giftSkins().filter((x) => !s.owned.includes(x.id));
    sheet('<div style="text-align:center"><div style="font-size:54px">🎁</div><h2 style="margin:2px 0">קיבלת מתנה!</h2>' +
      (gems ? '<div style="font-size:30px;font-weight:800;color:#0891b2">+' + gems + ' 💎</div>' : '') +
      '<p><b>ועוד: בחר סקין אחד שאתה רוצה!</b> 😍<br><span class="mini">רק אחד — תבחר טוב</span></p></div>' +
      '<div class="skin-grid gift-grid">' + list.map((x) => '<div class="skin-card" data-a="giftSkin" data-v="' + x.id + '"><div class="sc-pic">' + mascot(64, 'happy', 'hat_none', x.id) + '</div><b>' + x.n + '</b>' + rarityTag(x.r, x.id) + '<small>לבחור</small></div>').join('') + '</div>', true);
  }
  act.giftSkin = (v) => {
    const x = GM.skinInfo(v); if (!x) return;
    sheet('<div style="text-align:center">' + mascot(120, 'star', 'hat_none', v) + '<h3 style="margin:6px 0">לבחור את ' + x.n + '?</h3>' + rarityTag(x.r, v) +
      '<p class="mini">אפשר לבחור רק סקין אחד</p><div class="grid2"><button class="btn ghost" data-a="giftBack">חזרה</button><button class="btn gold" data-a="giftTake" data-v="' + v + '">כן, אותו! ✨</button></div></div>', true);
  };
  act.giftBack = () => giftPickSheet(0);
  act.giftTake = (v) => {
    if (!GM.giftPickSkin(v)) return closeSheet();
    closeSheet(); render(); sfx.win(); confetti(140); fireworks(3);
    sheet('<div style="text-align:center">' + mascot(130, 'star', undefined, v) + '<h3>' + GM.skinInfo(v).n + ' שלך! 🎉</h3><p class="mini">פאי כבר לובש אותו. הוא מחכה לך ב🎒 תיק הגב</p><button class="btn gold" data-a="closeSheet">יש! 🎉</button></div>', true);
  };
  // a choice that was not made yet (the window was closed) is offered again after start
  if (S().giftPick) setTimeout(() => { if (!session && !document.getElementById('ovl') && S().giftPick) giftPickSheet(0); }, 2500);
  // keyboard: Enter / ← next, → back, Esc close (only while the classroom is open)
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('teachRoom')) return;
    if (e.key === 'Escape') act.trClose();
    else if (e.key === 'ArrowRight') act.trBack();
    else if (e.key === 'Enter' || e.key === 'ArrowLeft' || e.key === ' ') { const b = document.querySelector('#teachRoom [data-a="trNext"]'); b ? act.trNext() : document.querySelector('#teachRoom [data-a="trStart"]') ? act.trStart() : act.trClose(); }
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  /* ===================== 📣 what's new + invite a friend ===================== */
  // to announce new things: add a line at the top of NEWS and raise NEWS_VER by 1
  const NEWS_VER = 2;
  const NEWS = [
    ['🤓', 'פאי המורה!', 'טעית? פאי עם משקפיים וסרגל מסביר לך על הלוח, צעד אחרי צעד'],
    ['🏆', 'ליגה שבועית', 'מתחרים עם ילדים אחרים — רק עם כינוי! פרסים של עד 300💎'],
    ['🎮', 'משחקים חדשים', 'מבוך המספרים, מספרים נופלים ותחנת השברים'],
    ['🐉', 'טיפול בחיית המחמד', 'מאכילים, מלטפים, קונים אביזרים ובוחרים סוג חיה'],
    ['❓', 'שאלת היום', 'שאלה אחת כל יום — 25💎, ובונוס על רצף של שבוע'],
    ['⏳', 'מכונת הזמן', 'חידות של מתמטיקאים מפורסמים מההיסטוריה'],
    ['✏️', 'יוצר השאלות', 'כותבים שאלה ושולחים לחבר לפתור'],
    ['🎭', 'תיבת פורים', 'סקינים מיוחדים של פורים — רק לזמן מוגבל!'],
    ['🔔', 'התראות', 'אפשר לקבל הודעה כשיש משהו חדש במשחק'],
  ];
  const SITE_URL = 'https://karinevanunu-collab.github.io/mathquest/';
  function newsSheet() {
    S().seenNews = NEWS_VER; GM.save();
    sheet('<div style="text-align:center"><div style="font-size:50px">🎁</div><h3 style="margin:2px 0 10px">מה חדש במשחק?</h3></div>' +
      '<div class="news-list">' + NEWS.map(([e, t, d]) => '<div class="news-row"><span class="news-e">' + e + '</span><div><b>' + t + '</b><div class="mini">' + d + '</div></div></div>').join('') + '</div>' +
      '<button class="btn gold" style="margin-top:12px" data-a="closeSheet">יאללה, לשחק! 🚀</button>' +
      (pushIsOn() ? '' : '<button class="btn ghost" style="margin-top:8px" data-a="pushOn">🔔 לקבל התראות על דברים חדשים</button>') +
      '<button class="btn ghost" style="margin-top:8px" data-a="invite">📣 להזמין חבר</button>', true);
  }
  act.news = () => newsSheet();
  /* ===================== 📮 invite friends → the postman skin + a free legend chest =====================
     The invite link carries only this device's random league id (no name). A NEW player who arrives with it
     and plays once writes one empty row: invites/<inviter id>/friends/<their own random id>.
     The server rules (firestore-rules.txt) allow exactly one row per friend device, and the inviter only counts the rows. */
  const REF_GOAL = 5;
  const refOk = (x) => /^[A-Za-z0-9]{20,40}$/.test(x || '');
  const refN = () => Math.min(REF_GOAL, S().refN || 0);
  function refLink() { const u = lgState().uid; return SITE_URL + (refOk(u) ? '?ref=' + u : ''); }
  (function refFromUrl() {
    const m = /[?&]ref=([A-Za-z0-9]{20,40})(&|$)/.exec(location.search);
    if (!m) return;
    if (!S().onboarded && !S().refBy) { S().refBy = m[1]; GM.save(); }
    history.replaceState(null, '', location.pathname + location.hash);
  })();
  // the friend's side: after the first answers, tell the server "I came thanks to this friend" (once)
  function refSend() {
    const s = S();
    if (!s.refBy || s.refSent || !(s.xp > 0) || !leagueOn() || !navigator.onLine) return Promise.resolve();
    return lgAuth().then((tok) => {
      const me = lgState().uid;
      if (!refOk(me) || me === s.refBy) { s.refSent = true; GM.save(); return; }
      return fetch(lgBase() + '/invites/' + s.refBy + '/friends?documentId=' + me + '&key=' + LEAGUE.key, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: '{"fields":{}}' })
        .then((r) => { if (r.ok || r.status === 409) { s.refSent = true; GM.save(); } });
    }).catch(() => {});
  }
  // the inviter's side: how many friends joined through my link?
  function refCount() {
    const L = lgState();
    if (!leagueOn() || !navigator.onLine || !refOk(L.uid)) return Promise.resolve();
    return lgFetch(lgBase() + '/invites/' + L.uid + '/friends?pageSize=50&mask.fieldPaths=x').then((j) => {
      const n = (j.documents || []).length;
      if (n !== S().refN) { S().refN = n; GM.save(); refUpdate(); }
      if (n >= REF_GOAL) refPrize();
    }).catch(() => {});
  }
  function refPrize() {
    const s = S();
    if (s.owned.includes('skin_postman')) return;
    s.owned.push('skin_postman'); s.refChest = true; GM.save(); refUpdate();
    // the gift waits in the shop / on the home card — unless only the invite window is open
    if (session || (document.getElementById('ovl') && !document.querySelector('.inv-goal, #invPrep'))) return;
    sfx.win(); confetti(160); fireworks(5); themeRush(24, 'down', ['✉️', '📮', '✨']);
    sheet('<div style="text-align:center">' + mascot(130, 'star', 'hat_none', 'skin_postman') + '<h3 style="margin:4px 0">5 חברים הצטרפו בזכותך! 🎉</h3>' + rarityTag('invite', 'skin_postman') +
      '<p>קיבלת את <b>פאי הדוור</b> 📮 — סקין שאי אפשר לקנות!<br>ועוד מתנה: <b>תיבת אגדה</b> בחינם 🎁</p>' +
      '<button class="btn gold" data-a="refChest">🎁 לפתוח את תיבת האגדה</button></div>', true);
  }
  act.refChest = () => {
    closeSheet();
    if (!S().refChest) return;
    S().refChest = false; GM.save();
    openChestFlow('chest_legend', true);
  };
  // refresh the cards in place when the number changes
  function refUpdate() {
    const c = document.getElementById('inviteCard'); if (c) c.outerHTML = inviteCardHtml();
    const k = document.getElementById('inviteSkin'); if (k) k.outerHTML = inviteSkinHtml();
    const g = document.querySelector('.inv-goal'); if (g && !S().owned.includes('skin_postman')) inviteSheet();
  }
  function inviteSkinHtml() {
    const s = S(), owned = s.owned.includes('skin_postman'), n = refN();
    return '<div class="shop-item streak-skin invite-skin ' + (owned ? 'got' : '') + '" id="inviteSkin">' + mascot(60, 'happy', owned ? undefined : 'hat_none', 'skin_postman') +
      '<div class="grow"><b>פאי הדוור</b> ' + rarityTag('invite', 'skin_postman') +
      '<div class="mini">אי אפשר לקנות אותו! מקבלים רק כש-' + REF_GOAL + ' חברים מצטרפים למשחק דרך הקישור שלך — ועוד 🎁 תיבת אגדה במתנה.</div>' +
      (owned ? '<div class="mini" style="color:var(--ok-d);font-weight:800">✅ הושג!</div>' : '<div class="mini">📮 ' + n + '/' + REF_GOAL + ' חברים הצטרפו</div><div class="bar" style="height:10px;margin-top:4px"><i style="width:' + (n / REF_GOAL) * 100 + '%"></i></div>') + '</div>' +
      (s.refChest ? '<button class="btn small gold" data-a="refChest">🎁 לפתוח</button>' : owned ? '<button class="in-bag" data-a="tab" data-v="bag">✔ בתיק</button>' : '<button class="btn small gold" data-a="invite">📣 להזמין</button>') + '</div>';
  }
  function inviteCardHtml() {
    const s = S(), owned = s.owned.includes('skin_postman'), n = refN();
    const pic = owned ? '<span class="big-emoji">📣</span>' : '<span class="inv-pi">' + mascot(52, 'wink', 'hat_none', 'skin_postman') + '</span>';
    const txt = s.refChest ? '<b>מחכה לך מתנה! 🎁</b><div class="mini">תיבת אגדה בחינם על 5 החברים שהזמנת</div>'
      : owned ? '<b>הזמן חבר!</b><div class="mini">שלח לחבר את המשחק ותתחרו בליגה</div>'
      : '<b>📮 ' + n + '/' + REF_GOAL + ' חברים הצטרפו</b><div class="mini">עוד ' + (REF_GOAL - n) + ' — ותקבל את פאי הדוור + תיבת אגדה!</div>';
    return '<div class="card row invite-card" id="inviteCard">' + pic + '<div class="grow">' + txt + '</div>' +
      (s.refChest ? '<button class="btn small gold" data-a="refChest">לפתוח</button>' : '<button class="btn small gold" data-a="invite">לשלוח</button>') + '</div>';
  }
  const INVITE_TXT = 'בוא לשחק איתי במתמטיקוויסט! 🧮🚀 משחק מתמטיקה בעברית מכיתה א׳ עד י״ב, עם ליגה, חיית מחמד ומשחקים. בחינם:';
  function inviteSheet() {
    const url = refLink(), owned = S().owned.includes('skin_postman'), n = refN();
    sheet('<div style="text-align:center"><div style="font-size:50px">📣</div><h3 style="margin:2px 0">הזמן חברים</h3>' +
      (owned ? '<p class="mini">שולחים את הקישור לחבר, והוא יכול להתחיל לשחק מיד.</p>'
        : '<div class="inv-goal">' + mascot(70, 'happy', 'hat_none', 'skin_postman') + '<div><b>פאי הדוור + 🎁 תיבת אגדה</b><div class="mini">כש-' + REF_GOAL + ' חברים מתחילים לשחק דרך הקישור שלך</div><div class="bar" style="height:10px;margin-top:6px"><i style="width:' + (n / REF_GOAL) * 100 + '%"></i></div><div class="mini" style="font-weight:800">' + n + '/' + REF_GOAL + ' חברים</div></div></div>') +
      '<input class="input" id="qmUrl" dir="ltr" readonly value="' + url + '">' +
      (navigator.share ? '<button class="btn gold" style="margin-top:8px" data-a="inviteShare">📤 לשתף</button>' : '') +
      '<div class="grid2" style="margin-top:8px"><a class="btn ' + (navigator.share ? '' : 'gold') + '" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(INVITE_TXT + ' ' + url) + '">💬 וואטסאפ</a><button class="btn" data-a="qmCopy">📋 להעתיק</button></div>' +
      (owned ? '' : '<p class="mini" style="margin-top:8px">חבר נספר כשהוא נכנס בפעם הראשונה דרך הקישור שלך ועונה על שאלה 😉 (זה עובד רק עם אינטרנט)</p>') +
      '<button class="btn ghost" style="margin-top:8px" data-a="closeSheet">סגירה</button></div>', true);
  }
  act.invite = () => {
    if (refOk(lgState().uid) || !leagueOn() || !navigator.onLine) { inviteSheet(); refCount(); return; }
    sheet('<div style="text-align:center" id="invPrep"><div style="font-size:50px">⏳</div><h3>מכין לך קישור אישי...</h3></div>', true);
    lgAuth().then(() => refCount()).catch(() => {}).then(() => { if (document.getElementById('invPrep')) inviteSheet(); });
  };
  act.inviteShare = () => { if (navigator.share) navigator.share({ title: 'מתמטיקוויסט', text: INVITE_TXT, url: refLink() }).catch(() => {}); };
  // a few seconds after start: send my "thanks to" row if needed, and check how many friends I brought
  setTimeout(() => {
    if (!S().onboarded || !leagueOn() || !navigator.onLine) return;
    refSend();
    if (refOk(lgState().uid)) refCount();
  }, 5000);
  /* ===================== 🔔 notifications (Firebase Cloud Messaging) =====================
     Only after the player taps the button and the phone asks "allow?". Nothing personal is sent —
     the phone gets a random address that only lets us send it a notification. */
  const PUSH = { apiKey: LEAGUE.key, projectId: 'mathquest-league', messagingSenderId: '110000263659', appId: '1:110000263659:web:4707fe783d64fa00bfc9ae',
    vapid: 'BI1YMti3xZmvHaAVyXQ4Ym-NfhEjT9xL909sJZpt0oB12PHfGol5CxGJuOzrwlzMpo1x5MvjI-U3dZFeKHN0jC8' };
  const FB_JS = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const pushCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
  const pushIsOn = () => !!S().pushOn && pushCan() && Notification.permission === 'granted';
  function loadJs(src) { return new Promise((ok, bad) => { if (document.querySelector('script[src="' + src + '"]')) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }); }
  function pushToken() {
    return loadJs(FB_JS + 'firebase-app-compat.js').then(() => loadJs(FB_JS + 'firebase-messaging-compat.js')).then(() => navigator.serviceWorker.ready).then((reg) => {
      const fb = window.firebase; if (!fb.apps.length) fb.initializeApp({ apiKey: PUSH.apiKey, projectId: PUSH.projectId, messagingSenderId: PUSH.messagingSenderId, appId: PUSH.appId });
      return fb.messaging().getToken({ vapidKey: PUSH.vapid, serviceWorkerRegistration: reg });
    });
  }
  function pushHelpSheet() {
    const ios = isIOS();
    sheet('<div style="text-align:center"><div style="font-size:50px">🔔</div><h3 style="margin:2px 0">התראות</h3><p style="line-height:1.6">' +
      (ios && !isStandalone() ? 'באייפון אפשר לקבל התראות רק אחרי שמוסיפים את המשחק למסך הבית 📲<br>אחרי זה פותחים אותו משם ולוחצים שוב על הכפתור.' : 'הדפדפן הזה לא תומך בהתראות 😕 נסו בכרום או מהמשחק שעל מסך הבית.') + '</p>' +
      (ios && !isStandalone() ? '<button class="btn gold" data-a="install">📲 איך מוסיפים?</button>' : '') + '<button class="btn ghost" style="margin-top:8px" data-a="closeSheet">הבנתי</button></div>', true);
  }
  act.pushOn = () => {
    if (!pushCan()) return pushHelpSheet();
    if (Notification.permission === 'denied') { sheet('<div style="text-align:center"><div style="font-size:50px">🔕</div><h3>ההתראות חסומות</h3><p class="mini" style="line-height:1.6">פעם לחצו "לא לאפשר". כדי לפתוח: בהגדרות של הדפדפן או הטלפון → אתרים → התראות → לאפשר למתמטיקוויסט.</p><button class="btn" data-a="closeSheet">הבנתי</button></div>', true); return; }
    Notification.requestPermission().then((p) => {
      if (p !== 'granted') return mgToast('🔕 בסדר, בלי התראות', true);
      mgToast('⏳ מפעיל...');
      return pushToken().then((t) => { if (!t) throw new Error('no token'); S().pushOn = true; GM.save(); sfx.win(); confetti(50); closeSheet(); mgToast('🔔 ההתראות פועלות!'); if (!session) render(); });
    }).catch(() => mgToast('📡 לא הצלחתי להפעיל. נסו שוב עוד מעט', true));
  };
  act.pushOff = () => { S().pushOn = false; GM.save(); try { if (window.firebase && firebase.apps.length) firebase.messaging().deleteToken(); } catch (e) {} mgToast('🔕 ההתראות כבויות'); render(); };
  function pushRowHtml() {
    return '<div class="row" style="margin-bottom:12px"><span class="grow">התראות על דברים חדשים 🔔</span>' +
      (pushIsOn() ? '<button class="btn small ghost" data-a="pushOff">🔔 פועלות</button>' : '<button class="btn small ghost" data-a="pushOn">🔕 כבויות</button>') + '</div>';
  }
  // keep the address fresh (it can expire after a long time)
  if (pushIsOn()) setTimeout(() => { pushToken().catch(() => {}); }, 6000);

  // brand-new players don't need the "what's new" window
  if (!S().onboarded) { S().seenNews = NEWS_VER; GM.save(); }
  const newsDue = () => S().onboarded && (S().seenNews || 0) < NEWS_VER && !location.hash;

  window.MQUI = { render, act, get session() { return session; } };
  render();
  GM.statsPing();
  // a link ending in #install opens the "add to home screen" window right away
  if (/install/i.test(location.hash) && !isStandalone()) {
    history.replaceState(null, '', location.pathname + location.search);
    setTimeout(installFlow, 1200);
  }
  if (newsDue()) setTimeout(() => { if (!session && !document.getElementById('ovl')) newsSheet(); }, 1500);
  qmFromHash();
})();
