/* ============================================================
   game.js — player state, progression, rewards (saved locally)
   ============================================================ */
(function (G) {
  'use strict';
  const MQ = G.MQ;
  const KEY = 'mathquest_save_v1';
  const MAX_LVL = 5, LESSONS_PER_LVL = 2, LESSON_LEN = 8, GOAL_GEMS = 100;

  const today = (t) => { const d = t ? new Date(t) : new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

  function fresh() {
    return {
      v: 1, name: '', created: Date.now(), onboarded: false, placementDone: false,
      xp: 0, gems: 50, streak: 0, bestStreak: 0, lastDay: null, freezes: 0, dailyGoal: 50,
      history: {}, skills: {}, unlockedWorlds: ['w1'], startWorld: 'w1', curV: 2,
      stats: { lessons: 0, perfect: 0, correct: 0, answered: 0, bestCombo: 0, lightningBest: 0, lightningRuns: 0, golds: 0, reviews: 0, chests: 0 },
      mistakes: [], quests: null, ach: {}, owned: ['hat_none', 'theme_light'], hat: 'hat_none', theme: 'theme_light',
      boostUntil: 0, sound: true, lastFreezeUsed: null, reports: [], combo: 0, skin: 'skin_classic', goalDay: null
    };
  }

  let S = load();
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return Object.assign(fresh(), migrate(JSON.parse(raw))); } catch (e) { /* ignore */ }
    return fresh();
  }
  // saves from before grades א'–ד' existed: keep the player where they were (from כיתה ה'), and open the new early grades
  function migrate(o) {
    if (o && !o.curV) {
      const was = Array.isArray(o.unlockedWorlds) ? o.unlockedWorlds : ['w5'];
      o.unlockedWorlds = ['w1', 'w2', 'w3', 'w4'].concat(was.filter((w) => !/^w[1-4]$/.test(w)));
      o.startWorld = o.startWorld || 'w5';
      o.curV = 2;
    }
    return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }

  /* ---------- levels ---------- */
  const lvlStart = (L) => 50 * L * (L - 1);       // L1:0, L2:100, L3:300, L4:600 ...
  function playerLevel(xp) { let L = 1; while (lvlStart(L + 1) <= xp) L++; return L; }

  /* ---------- skills / worlds ---------- */
  const sk = (id) => (S.skills[id] = S.skills[id] || { lvl: 0, prog: 0, correct: 0, total: 0 });
  const skillsOf = (w) => MQ.SKILLS.filter((s) => s.world === w);
  function worldUnlocked(w) {
    const i = MQ.WORLDS.findIndex((x) => x.id === w);
    if (i === 0 || S.unlockedWorlds.includes(w)) return true;
    // a world already started stays open (players from before the end-of-world test)
    if (skillsOf(w).some((s) => sk(s.id).lvl >= 1)) return true;
    // otherwise: pass the end-of-world test of the world before
    return gatePassed(MQ.WORLDS[i - 1].id);
  }
  /* 🚪 end-of-world test: 10 questions, 90+ opens the next world */
  const GATE_N = 10, GATE_PASS = 90, GATE_PRIZE = 100;
  const gateReady = (w) => skillsOf(w).every((s) => sk(s.id).lvl >= 1);
  const gatePassed = (w) => !!(S.gates && S.gates[w] && S.gates[w].pass);
  function gateResult(w, score) {
    S.gates = S.gates || {};
    const old = S.gates[w] || {}, pass = score >= GATE_PASS, first = pass && !old.pass;
    S.gates[w] = { pass: !!(old.pass || pass), best: Math.max(old.best || 0, score), tries: (old.tries || 0) + 1, date: today() };
    const i = MQ.WORLDS.findIndex((x) => x.id === w), next = MQ.WORLDS[i + 1];
    if (pass && next && !S.unlockedWorlds.includes(next.id)) S.unlockedWorlds.push(next.id);
    if (first) S.gems += GATE_PRIZE;
    save();
    return { pass, first, gems: first ? GATE_PRIZE : 0, next };
  }
  function skillUnlocked(id) {
    const s = MQ.skillById[id];
    if (!worldUnlocked(s.world)) return false;
    const list = skillsOf(s.world); const i = list.findIndex((x) => x.id === id);
    if (sk(id).lvl > 0) return true;
    // grades before the one the player started from: every topic is open for free practice
    const wi = MQ.WORLDS.findIndex((x) => x.id === s.world), from = MQ.WORLDS.findIndex((x) => x.id === S.startWorld);
    if (from > 0 && wi < from) return true;
    return i === 0 || sk(list[i - 1].id).lvl >= 1;
  }
  function worldProgress(w) { const l = skillsOf(w); return l.reduce((a, s) => a + Math.min(sk(s.id).lvl, MAX_LVL), 0) / (l.length * MAX_LVL); }
  function currentSkill() {
    // start from the grade the player chose; earlier grades stay open for practice
    const from = Math.max(0, MQ.WORLDS.findIndex((w) => w.id === S.startWorld));
    const mine = MQ.SKILLS.filter((s) => MQ.WORLDS.findIndex((w) => w.id === s.world) >= from);
    for (const s of mine) if (skillUnlocked(s.id) && sk(s.id).lvl === 0) return s.id;
    for (const s of mine) if (skillUnlocked(s.id) && sk(s.id).lvl < MAX_LVL) return s.id;
    for (const s of MQ.SKILLS) if (skillUnlocked(s.id) && sk(s.id).lvl === 0) return s.id;
    for (const s of MQ.SKILLS) if (skillUnlocked(s.id) && sk(s.id).lvl < MAX_LVL) return s.id;
    return null;
  }

  /* ---------- streak ---------- */
  function refreshStreak() {
    const t = today();
    if (!S.lastDay || S.streak === 0) return;
    const gap = dayDiff(S.lastDay, t);
    if (gap <= 1) return;
    const missed = gap - 1;
    if (S.freezes >= missed) { S.freezes -= missed; S.lastDay = today(Date.now() - 86400000); S.lastFreezeUsed = t; }
    else S.streak = 0;
    save();
  }
  function touchStreak() {
    const t = today();
    if (S.lastDay === t) return false;
    const gap = S.lastDay ? dayDiff(S.lastDay, t) : 99;
    S.streak = gap === 1 ? S.streak + 1 : 1;
    S.lastDay = t;
    S.bestStreak = Math.max(S.bestStreak, S.streak);
    return true;
  }

  /* ---------- quests ---------- */
  const QUEST_POOL = [
    { id: 'correct', e: '✅', t: (n) => 'ענו נכון על ' + n + ' שאלות', n: [15, 25, 35], g: 15 },
    { id: 'lessons', e: '📚', t: (n) => 'סיימו ' + n + ' שיעורים', n: [2, 3], g: 20 },
    { id: 'combo', e: '🔥', t: (n) => 'הגיעו לקומבו של ' + n, n: [6, 8, 10], g: 20 },
    { id: 'perfect', e: '💯', t: () => 'סיימו שיעור בלי אף טעות', n: [1], g: 20 },
    { id: 'xp', e: '⭐', t: (n) => 'צברו ' + n + ' XP', n: [60, 100, 150], g: 15 },
    { id: 'lightning', e: '⚡', t: (n) => 'השיגו ' + n + ' נקודות בריצת בזק', n: [8, 12], g: 25 },
    { id: 'levelup', e: '🆙', t: () => 'העלו נושא אחד ברמה', n: [1], g: 20 }
  ];
  function ensureQuests() {
    const t = today();
    if (S.quests && S.quests.date === t) return;
    const R = MQ.makeRng(parseInt(t.replace(/-/g, ''), 10));
    const pick = R.shuffle(QUEST_POOL).slice(0, 3);
    S.quests = { date: t, chest: false, list: pick.map((q) => { const n = R.pick(q.n); return { id: q.id, n, p: 0, done: false }; }) };
    save();
  }
  function questInfo(q) { const d = QUEST_POOL.find((x) => x.id === q.id); return { e: d.e, text: d.t(q.n), gems: d.g }; }
  function bumpQuest(id, amount, isMax) {
    ensureQuests();
    const out = [];
    for (const q of S.quests.list) {
      if (q.id !== id || q.done) continue;
      q.p = isMax ? Math.max(q.p, amount) : q.p + amount;
      if (q.p >= q.n) { q.p = q.n; q.done = true; const g = questInfo(q).gems; S.gems += g; out.push({ type: 'quest', text: questInfo(q).text, gems: g }); }
    }
    if (!S.quests.chest && S.quests.list.every((q) => q.done)) { S.quests.chest = true; S.gems += 40; S.stats.chests++; out.push({ type: 'chest', gems: 40 }); }
    return out;
  }

  /* ---------- achievements ---------- */
  const ACH = [
    { id: 'first', e: '🐣', n: 'צעד ראשון', d: 'סיימו שיעור ראשון', ok: () => S.stats.lessons >= 1, g: 10 },
    { id: 'l10', e: '📘', n: 'תלמיד חרוץ', d: '10 שיעורים', ok: () => S.stats.lessons >= 10, g: 30 },
    { id: 'l50', e: '📚', n: 'תולעת ספרים', d: '50 שיעורים', ok: () => S.stats.lessons >= 50, g: 80 },
    { id: 'l150', e: '🏛️', n: 'פרופסור', d: '150 שיעורים', ok: () => S.stats.lessons >= 150, g: 200 },
    { id: 's3', e: '🔥', n: 'מתחמם', d: 'רצף של 3 ימים', ok: () => S.bestStreak >= 3, g: 20 },
    { id: 's7', e: '🌋', n: 'שבוע בוער', d: 'רצף של 7 ימים', ok: () => S.bestStreak >= 7, g: 50 },
    { id: 's30', e: '☄️', n: 'בלתי ניתן לעצירה', d: 'רצף של 30 ימים', ok: () => S.bestStreak >= 30, g: 200 },
    { id: 'c10', e: '⚡', n: 'קומבו 10', d: '10 נכונות ברצף', ok: () => S.stats.bestCombo >= 10, g: 20 },
    { id: 'c25', e: '🌪️', n: 'סופת קומבו', d: '25 נכונות ברצף', ok: () => S.stats.bestCombo >= 25, g: 60 },
    { id: 'c50', e: '🚀', n: 'מכונת דיוק', d: '50 נכונות ברצף', ok: () => S.stats.bestCombo >= 50, g: 150 },
    { id: 'p1', e: '💯', n: 'מושלם', d: 'שיעור בלי טעויות', ok: () => S.stats.perfect >= 1, g: 15 },
    { id: 'p20', e: '🎯', n: 'צלף', d: '20 שיעורים מושלמים', ok: () => S.stats.perfect >= 20, g: 80 },
    { id: 'x1k', e: '⭐', n: '1,000 XP', d: 'צברו 1,000 נקודות', ok: () => S.xp >= 1000, g: 30 },
    { id: 'x5k', e: '🌟', n: '5,000 XP', d: 'צברו 5,000 נקודות', ok: () => S.xp >= 5000, g: 100 },
    { id: 'x20k', e: '💫', n: '20,000 XP', d: 'צברו 20,000 נקודות', ok: () => S.xp >= 20000, g: 300 },
    { id: 'g1', e: '👑', n: 'נושא זהב', d: 'נושא ברמה 5', ok: () => S.stats.golds >= 1, g: 40 },
    { id: 'g10', e: '🏆', n: 'אוסף זהב', d: '10 נושאים בזהב', ok: () => S.stats.golds >= 10, g: 150 },
    { id: 'z10', e: '⚡', n: 'ברק', d: '10 נקודות בריצת בזק', ok: () => S.stats.lightningBest >= 10, g: 25 },
    { id: 'z20', e: '🌩️', n: 'סערה', d: '20 נקודות בריצת בזק', ok: () => S.stats.lightningBest >= 20, g: 80 },
    { id: 'a500', e: '🧠', n: '500 תשובות נכונות', d: 'ענו נכון 500 פעמים', ok: () => S.stats.correct >= 500, g: 60 },
    { id: 'rev', e: '💪', n: 'לומד מטעויות', d: 'סיימו 5 תרגולי חיזוק', ok: () => S.stats.reviews >= 5, g: 40 }
  ].concat(MQ.WORLDS.map((w) => ({ id: 'w_' + w.id, e: w.emoji, n: 'סיימתי את ' + w.name, d: 'כל הנושאים בעולם ברמה 1+', ok: () => skillsOf(w.id).every((s) => sk(s.id).lvl >= 1), g: 50 })));
  function checkAch() {
    const out = [];
    for (const a of ACH) if (!S.ach[a.id] && a.ok()) { S.ach[a.id] = Date.now(); S.gems += a.g; out.push({ type: 'ach', a }); }
    return out.concat(checkStreakSkins());
  }

  /* ---------- shop ---------- */
  const SHOP = [
    { id: 'freeze', e: '🧊', n: 'הקפאת רצף', d: 'שומרת על הרצף ביום שלא תרגלת (עד 2)', price: 50, kind: 'consumable' },
    { id: 'boost', e: '⏫', n: 'בוסט XP כפול', d: '15 דקות של נקודות כפולות', price: 80, kind: 'consumable' },
    { id: 'hat_party', e: '🥳', n: 'כובע מסיבה', d: 'לפאי', price: 60, kind: 'hat' },
    { id: 'hat_glasses', e: '😎', n: 'משקפי שמש', d: 'לפאי', price: 90, kind: 'hat' },
    { id: 'hat_cap', e: '🧢', n: 'כובע מצחייה', d: 'לפאי', price: 120, kind: 'hat' },
    { id: 'hat_grad', e: '🎓', n: 'כובע סיום', d: 'לפאי', price: 200, kind: 'hat' },
    { id: 'hat_wizard', e: '🧙', n: 'כובע קוסם', d: 'לפאי', price: 300, kind: 'hat' },
    { id: 'hat_crown', e: '👑', n: 'כתר מלכותי', d: 'לפאי', price: 500, kind: 'hat' },
    { id: 'theme_dark', e: '🌙', n: 'מצב לילה', d: 'ערכת צבעים כהה', price: 100, kind: 'theme' },
    { id: 'theme_ocean', e: '🌊', n: 'אוקיינוס', d: 'עולם תת־ימי חי: דגים, בועות ואצות 🐠', price: 100, kind: 'theme' },
    { id: 'theme_sunset', e: '🌅', n: 'שקיעה', d: 'שקיעה בוערת: שמש, כוכבים, עננים וציפורים 🌅', price: 100, kind: 'theme' },
    { id: 'theme_forest', e: '🌲', n: 'יער', d: 'יער קסום: עלים נושרים, גחליליות ופרפרים 🌲', price: 100, kind: 'theme' },
    { id: 'theme_winter', e: '❄️', n: 'חורף', d: 'שלג יורד, איש שלג ופינגווין מחליק ⛄', price: 150, kind: 'theme' },
    { id: 'theme_spring', e: '🌸', n: 'אביב', d: 'פריחה, פרפרים, דבורים וקשת בענן 🌈', price: 150, kind: 'theme' },
    { id: 'theme_summer', e: '☀️', n: 'קיץ', d: 'שמש, ים, גלים, שחפים וגלידה 🍦', price: 150, kind: 'theme' },
    { id: 'theme_autumn', e: '🍂', n: 'סתיו', d: 'עלים כתומים נושרים, דלעות וסנאי קופץ 🐿️', price: 150, kind: 'theme' },
    { id: 'dance_spin', e: '🌀', n: 'סיבוב סופה', d: 'פאי מסתובב כמו סביבון', price: 120, kind: 'dance' },
    { id: 'dance_jump', e: '🦘', n: 'קפיצות שמחה', d: 'קפיצות גבוהות עם סלטה', price: 120, kind: 'dance' },
    { id: 'dance_moon', e: '🕺', n: 'מונווק', d: 'החלקה אחורה מגניבה', price: 180, kind: 'dance' },
    { id: 'dance_robot', e: '🤖', n: 'ריקוד רובוט', d: 'תנועות קטועות של רובוט', price: 180, kind: 'dance' },
    { id: 'dance_disco', e: '🌟', n: 'דיסקו', d: 'כדור דיסקו ואורות צבעוניים', price: 250, kind: 'dance' },
    { id: 'dance_floss', e: '💃', n: 'פלוס', d: 'הריקוד הכי מפורסם', price: 250, kind: 'dance' }
  ];

  /* ---------- skins: from chests, or earned with a streak ---------- */
  const RARITY = {
    common: { n: 'רגיל', c: '#64748b' }, rare: { n: 'נדיר', c: '#2563eb' },
    epic: { n: 'אפי', c: '#9333ea' }, legendary: { n: 'אגדי', c: '#ea580c' }, mythic: { n: 'מיתי', c: '#ca8a04' },
    creator: { n: 'יוצר', c: 'linear-gradient(90deg,#16a34a,#0ea5e9,#a855f7)' },
    family: { n: 'משפחת היוצר', c: 'linear-gradient(90deg,#ef4444,#f59e0b,#2563eb)' },
    event: { n: 'אירוע חורף', c: 'linear-gradient(90deg,#38bdf8,#6366f1)' },
    event_purim: { n: 'אירוע פורים', c: 'linear-gradient(90deg,#ec4899,#f59e0b)' },   // skins with event:'purim'
    invite: { n: 'מזמין חברים', c: 'linear-gradient(90deg,#2563eb,#f59e0b)' }        // only by inviting friends
  };
  /* secret skins: never in chests, never shown to anyone who doesn't own them.
     Only a hash of the code is kept here (FNV-1a of the code in capitals, no spaces). */
  const SECRET_CODES = { d3293b78: 'skin_creator', '624d551e': 'skin_hero', bb452332: 'skin_hero', f3c4b7ad: 'skin_hero' };
  function codeHash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, '0');
  }
  /* gift codes: gems, once per device, only until a set time */
  const GIFT_CODES = {
    '63ba794f': { gems: 1000, until: Date.parse('2026-12-07T14:15:00+02:00') },   // Ari's gift to friends, for one hour
    'e662ebcb': { gems: 1000, pick: true, until: Date.parse('2026-12-19T12:35:00+02:00') }   // 1000 gems + one skin you choose, for one hour
  };
  // skins a gift code may let you choose from (the chest skins — not the secret, streak, event or invite ones)
  const giftSkins = () => SKIN_INFO.filter((x) => !x.secret && !x.streak && !x.invite && !x.event);
  function giftPickSkin(id) {
    if (!S.giftPick || !giftSkins().some((x) => x.id === id) || S.owned.includes(id)) return false;
    S.giftPick = 0; S.owned.push(id); S.skin = id; save(); return true;
  }
  function redeemCode(code) {
    const hash = codeHash(String(code || '').toUpperCase().replace(/\s+/g, ''));
    const gift = GIFT_CODES[hash];
    if (gift) {
      S.usedGifts = S.usedGifts || [];
      if (S.usedGifts.includes(hash)) return { ok: false, msg: 'כבר השתמשת בקוד הזה 🎁' };
      if (Date.now() > gift.until) return { ok: false, msg: 'הזמן של הקוד הזה נגמר ⏰' };
      S.usedGifts.push(hash); S.gems += gift.gems;
      if (gift.pick && giftSkins().some((x) => !S.owned.includes(x.id))) S.giftPick = 1;   // the choice waits until it is made
      save();
      return { ok: true, gems: gift.gems, pick: !!S.giftPick };
    }
    const id = SECRET_CODES[hash];
    if (!id) return { ok: false, msg: 'הקוד לא נכון 🤔' };
    if (S.owned.includes(id)) return { ok: false, msg: 'כבר יש לך אותו בתיק 🎒', skin: id };
    S.owned.push(id); S.skin = id; save();
    return { ok: true, skin: id };
  }
  const SKIN_INFO = [
    { id: 'skin_mint', n: 'פאי מנטה', d: 'ירוק רענן', r: 'common', value: 60 },
    { id: 'skin_sky', n: 'פאי תכלת', d: 'כחול שמיים', r: 'common', value: 60 },
    { id: 'skin_pink', n: 'פאי ורוד', d: 'ורוד מתוק', r: 'common', value: 60 },
    { id: 'skin_orange', n: 'פאי כתום', d: 'כתום אנרגטי', r: 'common', value: 60 },
    { id: 'skin_red', n: 'פאי אדום', d: 'אדום לוהט', r: 'rare', value: 120 },
    { id: 'skin_ninja', n: 'פאי נינג׳ה', d: 'שחור עם סרט אדום ⚔️', r: 'rare', value: 160 },
    { id: 'skin_ghost', n: 'פאי רוח רפאים', d: 'שקוף ומרחף 👻', r: 'epic', value: 300 },
    { id: 'skin_ice', n: 'פאי קרח', d: 'קפוא ונוצץ ❄️', r: 'epic', value: 300 },
    { id: 'skin_robot', n: 'פאי רובוט', d: 'מתכת, ברגים ואנטנה מהבהבת 🤖', r: 'legendary', value: 600 },
    { id: 'skin_fire', n: 'פאי אש', d: 'עם להבה בוערת על הראש 🔥', r: 'legendary', value: 600 },
    // 🐱 animals
    { id: 'skin_cat', n: 'פאי חתול', d: 'אוזניים מחודדות ושפם 🐱', r: 'common', value: 60 },
    { id: 'skin_panda', n: 'פאי פנדה', d: 'שחור־לבן וחמוד 🐼', r: 'common', value: 60 },
    { id: 'skin_frog', n: 'פאי צפרדע', d: 'ירוק עם נקודות 🐸', r: 'common', value: 60 },
    { id: 'skin_bunny', n: 'פאי ארנב', d: 'אוזניים ארוכות ושיני ארנב 🐰', r: 'rare', value: 120 },
    { id: 'skin_dino', n: 'פאי דינוזאור', d: 'קוצים על הגב וזנב 🦖', r: 'rare', value: 160 },
    { id: 'skin_lion', n: 'פאי אריה', d: 'רעמה זהובה של מלך 🦁', r: 'epic', value: 300 },
    { id: 'skin_unicorn', n: 'פאי חד־קרן', d: 'קרן זהב ורעמת קשת 🦄', r: 'legendary', value: 600 },
    // 🦸 heroes & characters
    { id: 'skin_chef', n: 'פאי שף', d: 'כובע טבחים לבן 👨‍🍳', r: 'common', value: 60 },
    { id: 'skin_pirate', n: 'פאי פיראט', d: 'רטייה ובנדנה אדומה 🏴‍☠️', r: 'rare', value: 120 },
    { id: 'skin_detective', n: 'פאי בלש', d: 'כובע בלשים וזכוכית מגדלת 🔍', r: 'rare', value: 160 },
    { id: 'skin_wizard', n: 'פאי מכשף', d: 'זקן לבן ושרביט קסמים 🪄', r: 'epic', value: 300 },
    { id: 'skin_knight', n: 'פאי אביר', d: 'קסדה, מגן וחרב ⚔️', r: 'epic', value: 300 },
    { id: 'skin_rockstar', n: 'פאי כוכב רוק', d: 'מיקרופון ותווים מעופפים 🎤', r: 'epic', value: 300 },
    { id: 'skin_astro', n: 'פאי אסטרונאוט', d: 'קסדת חלל וכוכבים 🚀', r: 'legendary', value: 600 },
    // 🍕 food
    { id: 'skin_melon', n: 'פאי אבטיח', d: 'אדום עם גרעינים 🍉', r: 'common', value: 60 },
    { id: 'skin_cupcake', n: 'פאי קאפקייק', d: 'קצפת ודובדבן 🧁', r: 'common', value: 60 },
    { id: 'skin_pizza', n: 'פאי פיצה', d: 'עם פפרוני וזיתים 🍕', r: 'rare', value: 120 },
    { id: 'skin_donut', n: 'פאי דונאט', d: 'ציפוי ורוד וסוכריות 🍩', r: 'rare', value: 120 },
    { id: 'skin_burger', n: 'פאי המבורגר', d: 'לחמנייה, חסה וקציצה 🍔', r: 'rare', value: 160 },
    { id: 'skin_icecream', n: 'פאי גלידה', d: 'כדור גלידה ודובדבן 🍦', r: 'epic', value: 300 },
    { id: 'skin_sushi', n: 'פאי סושי', d: 'אורז, סלמון ואצה 🍣', r: 'epic', value: 300 },
    // streak-only (never in chests)
    { id: 'skin_galaxy', n: 'פאי גלקסיה', d: 'חלל עם כוכבים מנצנצים 🌌', r: 'mythic', streak: 50 },
    { id: 'skin_rainbow', n: 'פאי קשת', d: 'צבעי הקשת מסתובבים 🌈', r: 'mythic', streak: 75 },
    { id: 'skin_gold', n: 'פאי זהב', d: 'זהב טהור עם ברק — הכי נדיר! ✨', r: 'mythic', streak: 100 },
    // 📮 invite-only: when 5 friends joined the game through your link (never in chests)
    { id: 'skin_postman', n: 'פאי הדוור', d: 'כובע דוור, תיק מכתבים ומעטפות מעופפות 📮', r: 'invite', invite: 5 },
    // secret: only with the creator's code (see SECRET_CODES)
    { id: 'skin_creator', n: 'פאי היוצר', d: 'המתכנת שבנה את המשחק 💻', r: 'creator', secret: true },
    { id: 'skin_hero', n: 'פאי גיבור-על', d: 'האחים של היוצר 🦸', r: 'family', secret: true },
    // season events: only from the winter chest, only in winter (never in the other chests)
    { id: 'skin_snow', n: 'פאי שלגיה', d: 'כובע צמר, צעיף ופתיתי שלג ❄️', r: 'event', secret: true, event: 'winter', value: 250 },
    { id: 'skin_penguin', n: 'פאי פינגווין', d: 'בטן לבנה ומקור כתום 🐧', r: 'event', secret: true, event: 'winter', value: 250 },
    { id: 'skin_snowman', n: 'פאי איש שלג', d: 'כובע צילינדר ואף גזר ⛄', r: 'event', secret: true, event: 'winter', value: 250 },
    { id: 'skin_polar', n: 'פאי דוב קוטב', d: 'לבן ורך מהקוטב הצפוני 🐻‍❄️', r: 'event', secret: true, event: 'winter', value: 250 },
    { id: 'skin_skater', n: 'פאי מחליק', d: 'מחממי אוזניים ומחליקי קרח ⛸️', r: 'event', secret: true, event: 'winter', value: 250 },
    // 🎭 Purim: only from the Purim chest, only around Purim
    { id: 'skin_clown', n: 'פאי ליצן', d: 'אף אדום, שיער כתום וכובע מצחיק 🤡', r: 'event', secret: true, event: 'purim', value: 250 },
    { id: 'skin_king', n: 'פאי המלך', d: 'כתר זהב, גלימה אדומה וזקן מלכותי 👑', r: 'event', secret: true, event: 'purim', value: 250 },
    { id: 'skin_queen', n: 'פאי המלכה', d: 'נזר כסף ועגילי זהב 👸', r: 'event', secret: true, event: 'purim', value: 250 },
    { id: 'skin_mask', n: 'פאי במסכה', d: 'מסכת נשף מזהב עם נוצות 🎭', r: 'event', secret: true, event: 'purim', value: 250 },
    { id: 'skin_hamantash', n: 'פאי אוזן המן', d: 'בצק זהוב עם מילוי פרג 🥟', r: 'event', secret: true, event: 'purim', value: 250 }
  ];
  // Purim dates (14 Adar); the event runs from 3 weeks before until 3 days after
  const PURIM = ['2027-03-23', '2028-03-12', '2029-03-01', '2030-03-19', '2031-03-09', '2032-02-26'];
  function purimWindow(d) {
    for (const p of PURIM) {
      const day = new Date(p + 'T00:00:00'), start = new Date(day - 21 * 86400000), end = new Date(+day + 4 * 86400000);
      if (d < end) return { start, end, day };
    }
    return null;
  }
  // which season event is on right now (Purim first, otherwise winter = December–February)
  function seasonEvent(d) {
    d = d || new Date(); const m = d.getMonth();
    const pw = purimWindow(d);
    if (pw && d >= pw.start) return { id: 'purim', e: '🎭', n: 'אירוע פורים', end: pw.end, daysLeft: Math.ceil((pw.end - d) / 86400000), what: 'סקיני פורים', when: 'בפורים' };
    if (m === 11 || m <= 1) { const end = new Date(m === 11 ? d.getFullYear() + 1 : d.getFullYear(), 2, 1); return { id: 'winter', e: '❄️', n: 'אירוע החורף', end, daysLeft: Math.ceil((end - d) / 86400000), what: 'סקיני החורף', when: 'בחורף' }; }
    return null;
  }
  // the next event that hasn't started yet (for a "coming soon" card)
  function nextEvent(d) {
    d = d || new Date(); const pw = purimWindow(d);
    if (pw && d < pw.start) return { id: 'purim', e: '🎭', n: 'אירוע פורים', start: pw.start, daysTo: Math.ceil((pw.start - d) / 86400000) };
    return null;
  }
  function buyEventSkin(id) {
    const x = SKIN_INFO.find((k) => k.id === id); const ev = seasonEvent();
    if (!x || !x.event || !ev || ev.id !== x.event) return 'האירוע הסתיים 😢';
    if (S.owned.includes(id)) return 'כבר יש לך אותו 🎒';
    if (S.gems < x.price) return 'אין מספיק יהלומים 💎';
    S.gems -= x.price; S.owned.push(id); save(); return null;
  }
  /* 🎡 daily lucky wheel */
  const WHEEL = [
    { k: 'gems', v: 20, t: '20 💎', c: '#38bdf8' }, { k: 'hint', v: 1, t: '💡 רמז', c: '#facc15' },
    { k: 'gems', v: 50, t: '50 💎', c: '#a78bfa' }, { k: 'chest', v: 'chest_wood', t: '🎁 תיבה', c: '#fb923c' },
    { k: 'gems', v: 30, t: '30 💎', c: '#34d399' }, { k: 'hint', v: 2, t: '💡💡 2 רמזים', c: '#f472b6' },
    { k: 'gems', v: 100, t: '100 💎', c: '#f43f5e' }, { k: 'gems', v: 40, t: '40 💎', c: '#60a5fa' }
  ];
  const wheelReady = () => S.wheelDay !== today();
  function spinWheel(rand) {
    if (!wheelReady()) return null;
    const i = Math.floor((rand || Math.random)() * WHEEL.length), p = WHEEL[i];
    S.wheelDay = today();
    if (p.k === 'gems') S.gems += p.v;
    if (p.k === 'hint') S.freeHints = (S.freeHints || 0) + p.v;
    save(); return { i, p };
  }
  /* 👹 a boss at the end of every world */
  const BOSSES = {
    w1: ['🐛', 'תולעת הספירה'], w2: ['🦎', 'לטאת המספרים'], w3: ['🐊', 'תנין הכפל'], w4: ['🦖', 'דינו השברים'],
    w5: ['👾', 'חייזר החשבון'], w6: ['🤖', 'רובוט האחוזים'], w7: ['👻', 'רוח המינוס'], w8: ['🦑', 'תמנון המשוואות'],
    w9: ['🐉', 'דרקון הריבועים'], w10: ['🧙', 'מכשף הפונקציות'], w11: ['🦂', 'עקרב הגבולות'], w12: ['🌋', 'הר הגעש של החדו״א']
  };
  const BOSS_HITS = 10, BOSS_HEARTS = 3, BOSS_PRIZE = 300, BOSS_AGAIN = 50;
  const bossReady = (w) => skillsOf(w).every((s) => sk(s.id).lvl >= 1);
  const bossBeaten = (w) => !!(S.bosses && S.bosses[w]);
  function bossWin(w) {
    S.bosses = S.bosses || {};
    const first = !S.bosses[w];
    if (first) S.bosses[w] = Date.now();
    const g = first ? BOSS_PRIZE : BOSS_AGAIN; S.gems += g; save();
    return { first, gems: g };
  }

  /* 🥚 Pi's pet: an egg that hatches after a 7-day streak, then grows from correct answers */
  const PET_HATCH = 7;
  const PET_STAGES = [
    { e: '🥚', n: 'ביצה', need: 0 }, { e: '🐣', n: 'גוזל בוקע', need: 0 }, { e: '🐥', n: 'אפרוח', need: 60 },
    { e: '🦎', n: 'לטאון', need: 180 }, { e: '🐲', n: 'דרקונון', need: 400 }, { e: '🐉', n: 'דרקון אגדי', need: 800 }
  ];
  function pet() {
    S.pet = S.pet || { food: 0, hatched: 0 };
    const p = S.pet;
    if (!p.hatched && Math.max(S.streak || 0, S.bestStreak || 0) >= PET_HATCH) { p.hatched = Date.now(); p.justHatched = true; save(); }
    let st = 0;
    if (p.hatched) { st = 1; for (let i = 2; i < PET_STAGES.length; i++) if (p.food >= PET_STAGES[i].need) st = i; }
    const look = (i) => (PET_STAGES[i] ? Object.assign({}, PET_STAGES[i], { e: petEmoji(i), n: petStageName(i) }) : undefined);
    const next = look(st + 1);
    return { p, stage: st, info: look(st), next, daysLeft: Math.max(0, PET_HATCH - Math.max(S.streak || 0, S.bestStreak || 0)) };
  }
  function feedPet(n) {
    const before = pet(); if (!before.p.hatched) return [];
    before.p.food += petHappy() >= 70 ? n * 2 : n;   // a happy pet grows twice as fast
    const after = pet();
    return after.stage > before.stage ? [{ type: 'pet', stage: after.stage }] : [];
  }
  /* 🐾 pet care: pick the animal, give treats for gems, buy and wear accessories */
  const PET_KINDS = [
    { id: 'dragon', n: 'דרקון', e: ['🥚', '🐣', '🐥', '🦎', '🐲', '🐉'], names: ['ביצה', 'גוזל בוקע', 'אפרוח', 'לטאון', 'דרקונון', 'דרקון אגדי'] },
    { id: 'cat', n: 'חתול', e: ['🥚', '🐣', '🐱', '🐈', '🐯', '🦁'], names: ['ביצה', 'גוזל בוקע', 'חתלתול', 'חתול', 'נמר', 'מלך האריות'] },
    { id: 'dog', n: 'כלב', e: ['🥚', '🐣', '🐶', '🐕', '🦮', '🐺'], names: ['ביצה', 'גוזל בוקע', 'גור', 'כלב', 'כלב גיבור', 'זאב אגדי'] },
    { id: 'sea', n: 'ים', e: ['🥚', '🐣', '🐟', '🐠', '🐬', '🐳'], names: ['ביצה', 'גוזל בוקע', 'דגיג', 'דג צבעוני', 'דולפין', 'לוויתן ענק'] },
    { id: 'bird', n: 'ציפור', e: ['🥚', '🐣', '🐤', '🐦', '🦜', '🦅'], names: ['ביצה', 'גוזל בוקע', 'אפרוחון', 'ציפור', 'תוכי', 'נשר אגדי'] },
    { id: 'unicorn', n: 'חד-קרן', e: ['🥚', '🐣', '🐴', '🐎', '🦄', '🦄'], names: ['ביצה', 'גוזל בוקע', 'סייח', 'סוס', 'חד-קרן', 'חד-קרן אגדי'] }
  ];
  const PET_FOOD = [
    { id: 'apple', e: '🍎', n: 'תפוח', price: 5, happy: 15 },
    { id: 'cookie', e: '🍪', n: 'עוגייה', price: 10, happy: 35 },
    { id: 'cake', e: '🍰', n: 'עוגה', price: 25, happy: 100, grow: 10 }
  ];
  const PET_ACC = [
    { id: 'bow', e: '🎀', n: 'פפיון', price: 30 }, { id: 'tophat', e: '🎩', n: 'כובע קוסם', price: 40 },
    { id: 'cap', e: '🧢', n: 'כובע מצחייה', price: 40 }, { id: 'shades', e: '🕶️', n: 'משקפי שמש', price: 50 },
    { id: 'flower', e: '🌸', n: 'פרח', price: 25 }, { id: 'party', e: '🥳', n: 'כובע מסיבה', price: 60 },
    { id: 'star', e: '⭐', n: 'כוכב', price: 70 }, { id: 'crown', e: '👑', n: 'כתר', price: 150 }
  ];
  const petKind = () => PET_KINDS.find((k) => k.id === (S.pet && S.pet.kind)) || PET_KINDS[0];
  const petEmoji = (stage) => petKind().e[stage];
  const petStageName = (stage) => petKind().names[stage];
  // happiness drops ~25 points a day since the last treat
  function petHappy() {
    const p = S.pet || {}; if (!p.hatched) return 100;
    const base = p.happy == null ? 80 : p.happy, at = p.happyAt || p.hatched;
    return Math.max(0, Math.min(100, Math.round(base - ((Date.now() - at) / 86400000) * 25)));
  }
  function setHappy(v) { S.pet.happy = Math.max(0, Math.min(100, v)); S.pet.happyAt = Date.now(); }
  function petTreat(id) {
    const f = PET_FOOD.find((x) => x.id === id), P = pet();
    if (!f || !P.p.hatched) return { ok: false };
    if (S.gems < f.price) return { ok: false, msg: 'חסרים יהלומים 💎' };
    if (petHappy() >= 100) return { ok: false, msg: 'הוא שבע ומאושר! 😊' };
    S.gems -= f.price; setHappy(petHappy() + f.happy);
    let ev = [];
    if (f.grow) ev = feedPet(f.grow);
    save(); return { ok: true, ev };
  }
  function petPat() {
    const p = pet().p; if (!p.hatched) return false;
    const t = today(); if (p.patDay !== t) { p.patDay = t; p.pats = 0; }
    if (p.pats >= 3) return false;
    p.pats++; setHappy(petHappy() + 5); save(); return true;
  }
  function petBuyAcc(id) {
    const a = PET_ACC.find((x) => x.id === id), p = pet().p;
    if (!a) return { ok: false };
    p.acc = p.acc || [];
    if (p.acc.includes(id)) { p.wear = p.wear === id ? '' : id; save(); return { ok: true, wore: true }; }
    if (S.gems < a.price) return { ok: false, msg: 'חסרים יהלומים 💎' };
    S.gems -= a.price; p.acc.push(id); p.wear = id; save(); return { ok: true, bought: true };
  }
  function petSetKind(id) { if (!PET_KINDS.some((k) => k.id === id)) return; pet().p.kind = id; save(); }

  /* 🧠 puzzle of the day */
  const PUZZLES = [
    ['אני מספר דו־ספרתי. סכום הספרות שלי הוא 10, וספרת העשרות גדולה ב־4 מספרת האחדות. מי אני?', 73, 'אם האחדות הן x, העשרות הן x+4. ביחד: 2x+4 = 10, אז x = 3 → 73.'],
    ['בחווה יש תרנגולות ופרות. סופרים 10 ראשים ו־28 רגליים. כמה פרות יש?', 4, 'אם כולן היו תרנגולות היו 20 רגליים. יש עוד 8, וכל פרה מוסיפה 2 רגליים → 4 פרות.'],
    ['מה המספר הבא בסדרה: 2, 6, 12, 20, 30, ?', 42, 'ההפרשים הם 4, 6, 8, 10 — הבא הוא 12, אז 30 + 12 = 42.'],
    ['מה המספר הבא בסדרה: 1, 1, 2, 3, 5, 8, 13, ?', 21, 'כל מספר הוא סכום שני הקודמים: 8 + 13 = 21 (סדרת פיבונאצ׳י!).'],
    ['6 חברים נפגשים, וכל אחד לוחץ יד לכל אחד אחר פעם אחת. כמה לחיצות ידיים יש?', 15, '5 + 4 + 3 + 2 + 1 = 15.'],
    ['חשבתי על מספר, כפלתי אותו ב־3, הוספתי 7 וקיבלתי 34. על איזה מספר חשבתי?', 9, 'הולכים אחורה: 34 − 7 = 27, ואז 27 ÷ 3 = 9.'],
    ['אחותי גדולה ממני ב־4 שנים. בעוד 3 שנים סכום הגילים שלנו יהיה 30. בן כמה אני היום?', 10, 'בעוד 3 שנים כל אחד גדל ב־3, אז היום הסכום הוא 24. x + (x+4) = 24 → x = 10.'],
    ['כמה ריבועים (מכל הגדלים) יש בלוח של 3 על 3 משבצות?', 14, '9 קטנים + 4 של 2×2 + 1 גדול = 14.'],
    ['שעון מצלצל פעם אחת ב־1:00, פעמיים ב־2:00, וכן הלאה עד 12 פעמים ב־12:00. כמה צלצולים יש ב־12 שעות?', 78, '1 + 2 + ... + 12 = 78.'],
    ['מה המספר הקטן ביותר שמתחלק גם ב־4, גם ב־6 וגם ב־9?', 36, 'מחפשים כפולה משותפת: 36 = 4×9 = 6×6.'],
    ['סכום של שלושה מספרים עוקבים הוא 48. מה הגדול מביניהם?', 17, 'האמצעי הוא 48 ÷ 3 = 16, אז המספרים הם 15, 16, 17.'],
    ['חילזון מטפס על קיר בגובה 10 מטר. כל יום הוא עולה 3 מטר, וכל לילה מחליק 2 מטר. באיזה יום הוא יגיע למעלה?', 8, 'אחרי 7 ימים ולילות הוא בגובה 7 מטר. ביום ה־8 הוא עולה 3 ומגיע ל־10!'],
    ['בכיתה 30 תלמידים. 18 אוהבים כדורגל, 15 אוהבים כדורסל, ו־5 לא אוהבים אף אחד מהם. כמה אוהבים את שניהם?', 8, '25 אוהבים לפחות אחד. 18 + 15 = 33, אז 33 − 25 = 8 נספרו פעמיים.'],
    ['כמה מספרים מ־1 עד 100 מתחלקים ב־3 או ב־5?', 47, '33 מתחלקים ב־3, 20 ב־5, ו־6 בשניהם (ב־15): 33 + 20 − 6 = 47.'],
    ['דני קנה 3 עטים ו־2 מחברות ב־21 ש״ח. מחברת עולה פי 2 מעט. כמה עולה עט?', 3, 'כל מחברת = 2 עטים, אז זה כמו 7 עטים ב־21 ש״ח → עט = 3.'],
    ['בכמה אפסים מסתיים המספר 1 × 2 × 3 × ... × 20?', 4, 'כל אפס בא מ־5 × 2. יש ארבעה כפולות של 5: 5, 10, 15, 20 → 4 אפסים.'],
    ['מה הספרה האחרונה של 2 בחזקת 10?', 4, '2¹⁰ = 1024, אז הספרה האחרונה היא 4.'],
    ['רכבת באורך 100 מטר נוסעת 10 מטר בשנייה. כמה שניות לוקח לה לעבור לגמרי מנהרה באורך 200 מטר?', 30, 'הקטר צריך לעבור 200 + 100 = 300 מטר עד שהקרון האחרון יוצא. 300 ÷ 10 = 30.'],
    ['3 חתולים תופסים 3 עכברים ב־3 דקות. כמה חתולים צריך כדי לתפוס 100 עכברים ב־100 דקות?', 3, 'ביחד 3 החתולים תופסים עכבר אחד בכל דקה. אז ב־100 דקות הם תופסים 100 עכברים — אותם 3 חתולים!'],
    ['בשקית 5 כדורים אדומים ו־5 כחולים. בלי להסתכל — כמה כדורים צריך להוציא כדי להיות בטוחים שיש 2 באותו צבע?', 3, 'עם 2 כדורים יכול לצאת אחד מכל צבע. השלישי חייב להתאים לאחד מהם!'],
    ['מה סכום כל המספרים מ־1 עד 50?', 1275, 'מחברים בזוגות: 1+50, 2+49 ... יש 25 זוגות של 51 → 1275.'],
    ['מה המספר הבא: 1, 4, 9, 16, 25, ?', 36, 'אלה מספרים ריבועיים: 1², 2², 3²... הבא הוא 6² = 36.'],
    ['חצי מחצי של מספר הוא 12. מה המספר?', 48, 'רבע מהמספר הוא 12, אז המספר הוא 12 × 4 = 48.'],
    ['לאבא יש 4 בנות, ולכל בת יש אח אחד. כמה ילדים יש לאבא?', 5, 'כל הבנות חולקות את אותו אח: 4 בנות + 1 בן = 5.'],
    ['כמה ספרות צריך כדי למספר את העמודים של ספר מעמוד 1 עד עמוד 50?', 91, 'עמודים 1–9: 9 ספרות. עמודים 10–50: 41 עמודים × 2 = 82. סה״כ 91.'],
    ['למלבן יש היקף של 20 ס״מ ואורך של 6 ס״מ. מה השטח שלו?', 24, 'אורך + רוחב = 10, אז הרוחב 4. שטח = 6 × 4 = 24.'],
    ['כמה דקות יש ב־3 שעות ורבע?', 195, '3 × 60 = 180, ועוד רבע שעה = 15 → 195.'],
    ['מספר דו־ספרתי עם סכום ספרות 7. כשהופכים את סדר הספרות הוא גדל ב־27. מה המספר?', 25, 'הפיכה משנה פי 9 מהפרש הספרות: 27 ÷ 9 = 3. ספרות שסכומן 7 והפרשן 3: 2 ו־5 → 25.'],
    ['מה המספר הבא: 3, 6, 12, 24, ?', 48, 'כל פעם כופלים ב־2: 24 × 2 = 48.'],
    ['יש לי 12 מטבעות של 5 ו־10 שקלים, ובסך הכול 85 שקלים. כמה מטבעות של 10 יש לי?', 5, 'אם כולם היו של 5 היו 60 ש״ח. חסרים 25, וכל מטבע של 10 מוסיף 5 → 5 מטבעות.']
  ];
  function puzzleToday() {
    const t = today(); const n = Math.round(new Date(t + 'T12:00:00').getTime() / 86400000);
    const [q, a, why] = PUZZLES[((n % PUZZLES.length) + PUZZLES.length) % PUZZLES.length];
    S.puzzle = S.puzzle && S.puzzle.day === t ? S.puzzle : { day: t, tries: 0, solved: false };
    return { q, a, why, st: S.puzzle };
  }
  function answerPuzzle(v) {
    const P = puzzleToday(); if (P.st.solved) return { done: true };
    P.st.tries++;
    const ok = Number(String(v).replace(/[^\d.-]/g, '')) === P.a && String(v).trim() !== '';
    let gems = 0;
    if (ok) { P.st.solved = true; gems = P.st.tries === 1 ? 80 : P.st.tries <= 3 ? 50 : 30; S.gems += gems; S.stats.puzzles = (S.stats.puzzles || 0) + 1; }
    save(); return { ok, gems, tries: P.st.tries };
  }
  const skinInfo = (id) => SKIN_INFO.find((x) => x.id === id);
  // gems = chance of a gem prize; odds = chance of each rarity when a skin comes out
  const CHESTS = [
    { id: 'chest_wood', n: 'תיבת עץ', price: 100, gems: 0.55, gemRange: [40, 160], odds: { common: 75, rare: 20, epic: 5, legendary: 0 } },
    { id: 'chest_silver', n: 'תיבת כסף', price: 400, gems: 0.35, gemRange: [200, 650], odds: { common: 30, rare: 40, epic: 25, legendary: 5 } },
    { id: 'chest_legend', n: 'תיבת אגדה', price: 1000, gems: 0.2, gemRange: [700, 1800], odds: { common: 0, rare: 25, epic: 45, legendary: 30 } },
    // ❄️ the ONLY way to get the winter skins — sold only in winter
    { id: 'chest_winter', n: 'תיבת חורף', price: 350, gems: 0.25, gemRange: [100, 300], odds: { event: 100 }, event: 'winter' },
    // 🎭 the ONLY way to get the Purim skins — sold only around Purim
    { id: 'chest_purim', n: 'תיבת פורים', price: 350, gems: 0.25, gemRange: [100, 300], odds: { event: 100 }, event: 'purim' }
  ];
  function pickWeighted(obj, r) {
    const total = Object.values(obj).reduce((a, b) => a + b, 0);
    let x = r * total;
    for (const k in obj) { if ((x -= obj[k]) < 0) return k; }
    return Object.keys(obj).filter((k) => obj[k] > 0).pop();
  }
  /* open a chest: returns {kind:'gems', gems} or {kind:'skin', skin, rarity, dup, gems} — or an error string */
  function openChest(id, rand, free) {
    rand = rand || Math.random;
    const ch = CHESTS.find((c) => c.id === id);
    if (!ch) return 'אין תיבה כזאת';
    if (ch.event) { const ev = seasonEvent(); if (!ev || ev.id !== ch.event) return 'האירוע הסתיים 😢 התיבה תחזור ' + (ch.event === 'purim' ? 'בפורים הבא' : 'בחורף הבא'); }
    if (!free && S.gems < ch.price) return 'אין מספיק יהלומים';
    if (!free) S.gems -= ch.price;
    S.stats.chestsOpened = (S.stats.chestsOpened || 0) + 1;
    let res;
    if (rand() < ch.gems) {
      const [a, b] = ch.gemRange; const g = Math.round((a + rand() * (b - a)) / 5) * 5;
      S.gems += g; res = { kind: 'gems', gems: g };
    } else {
      const rarity = pickWeighted(ch.odds, rand());
      const pool = ch.event ? SKIN_INFO.filter((x) => x.event === ch.event) : SKIN_INFO.filter((x) => x.r === rarity && !x.streak && !x.secret && !x.invite);
      const sk = pool[Math.floor(rand() * pool.length)];
      if (S.owned.includes(sk.id)) { const g = Math.round(sk.value / 2); S.gems += g; res = { kind: 'skin', skin: sk.id, rarity, dup: true, gems: g }; }
      else { S.owned.push(sk.id); res = { kind: 'skin', skin: sk.id, rarity, dup: false, gems: 0 }; }
    }
    save(); return res;
  }
  /* streak skins unlock forever when your BEST streak reaches the target */
  function checkStreakSkins() {
    const out = [];
    for (const x of SKIN_INFO) if (x.streak && S.bestStreak >= x.streak && !S.owned.includes(x.id)) { S.owned.push(x.id); out.push({ type: 'skinUnlock', skin: x.id }); }
    return out;
  }
  function buy(id) {
    const it = SHOP.find((x) => x.id === id);
    if (!it || S.gems < it.price) return 'אין מספיק יהלומים';
    if (id === 'freeze') { if (S.freezes >= 2) return 'כבר יש לך 2 הקפאות'; S.freezes++; }
    else if (id === 'boost') { S.boostUntil = Math.max(Date.now(), S.boostUntil) + 15 * 60000; }
    else { if (S.owned.includes(id)) return 'כבר שלך'; S.owned.push(id); if (it.kind === 'hat') S.hat = id; else if (it.kind === 'skin') S.skin = id; else if (it.kind === 'dance') S.dance = id; else S.theme = id; }
    S.gems -= it.price; save(); return null;
  }
  const boostOn = () => S.boostUntil > Date.now();

  /* ---------- XP ---------- */
  function multFor(combo) { return combo >= 10 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1; }
  function addXp(n) {
    const before = playerLevel(S.xp);
    const gain = boostOn() ? n * 2 : n;
    S.xp += gain;
    const t = today(); S.history[t] = (S.history[t] || 0) + gain;
    const out = bumpQuest('xp', gain);
    // daily goal reached → 100 gems, once a day
    if (S.goalDay !== t && S.history[t] >= S.dailyGoal) { S.goalDay = t; S.gems += GOAL_GEMS; out.push({ type: 'goal', gems: GOAL_GEMS, goal: S.dailyGoal }); }
    const after = playerLevel(S.xp);
    if (after > before) { S.gems += 20; out.push({ type: 'level', level: after }); }
    return { gain, events: out };
  }
  const todayXp = () => S.history[today()] || 0;

  /* ---------- answering ---------- */
  function recordAnswer(skillId, ok, combo, isReview) {
    S.stats.answered++;
    const s = sk(skillId); s.total++;
    let ev = [];
    if (ok) {
      S.stats.correct++; s.correct++;
      S.stats.bestCombo = Math.max(S.stats.bestCombo, combo);
      ev = ev.concat(bumpQuest('correct', 1), bumpQuest('combo', combo, true));
      // in review mode, a correct answer clears one old mistake of that skill
      const i = S.mistakes.indexOf(skillId); if (i >= 0 && isReview) S.mistakes.splice(i, 1);
      ev = ev.concat(feedPet(1));
      // per-day answers for the weekly report
      const d = today(); S.week = S.week || {}; const w = S.week[d] = S.week[d] || { c: 0, a: 0 }; w.c++; w.a++;
    } else {
      const d = today(); S.week = S.week || {}; const w = S.week[d] = S.week[d] || { c: 0, a: 0 }; w.a++;
      if (!isReview) { S.mistakes.push(skillId); if (S.mistakes.length > 40) S.mistakes.shift(); }
    }
    return ev;
  }

  /* ---------- anonymous stats (GoatCounter, only on the real website) ----------
     no names, no answers, nothing personal: only "something happened" counters */
  const pending = [];
  const onSite = () => typeof location !== 'undefined' && /\.github\.io$/.test(location.hostname);
  function track(path, title) { if (!onSite()) return; pending.push({ path: path, title: title, event: true }); flushStats(); }
  function flushStats() {
    const gc = G.goatcounter;
    if (!gc || !gc.count) { if (!flushStats.t && (flushStats.n = (flushStats.n || 0) + 1) < 30) flushStats.t = setTimeout(() => { flushStats.t = 0; flushStats(); }, 1000); return; }
    while (pending.length) { try { gc.count(pending.shift()); } catch (e) { /* ignore */ } }
  }
  const worldName = (id) => { const w = MQ.WORLDS.find((x) => x.id === id); return w ? w.name : id; };
  // once a day: "played today", and whether the player came back after a day / week / month
  function statsPing() {
    if (!S.onboarded) return;
    const t = today(); S.ev = S.ev || {};
    if (S.ev.day === t) return;
    S.ev.day = t;
    track('play/today', 'שיחק היום');
    const days = dayDiff(today(S.created), t);
    [[1, 'd1', 'חזר אחרי יום או יותר'], [7, 'd7', 'חזר אחרי שבוע או יותר'], [30, 'd30', 'חזר אחרי חודש או יותר']].forEach(([n, k, h]) => {
      if (days >= n && !S.ev[k]) { S.ev[k] = 1; track('return/' + k, h); }
    });
    save();
  }
  function statsNewPlayer(placement) {
    track('new-player', 'שחקן חדש');
    track('start-grade/' + (S.startWorld || 'w1'), 'התחיל מ' + worldName(S.startWorld || 'w1'));
    if (placement) track('placement-test', 'עשה מבחן מיקום');
  }

  /* lesson finished. returns rewards summary */
  function finishLesson(opts) {
    // opts: {skillId|null, kind:'lesson'|'review'|'practice'|'test', mistakes, xpEarned}
    const ev = [];
    S.stats.lessons++;
    const perfect = opts.mistakes === 0;
    let bonus = 10, gems = 5;
    if (perfect) { S.stats.perfect++; bonus += 15; gems += 5; ev.push.apply(ev, bumpQuest('perfect', 1)); }
    const x = addXp(bonus); ev.push.apply(ev, x.events);
    S.gems += gems;
    let levelUp = null;
    if (opts.kind === 'lesson' && opts.skillId) {
      const s = sk(opts.skillId);
      if (s.lvl < MAX_LVL) {
        s.prog++;
        if (s.lvl === 0 || s.prog >= LESSONS_PER_LVL) {
          s.lvl++; s.prog = 0; S.gems += 10; gems += 10; levelUp = s.lvl;
          if (s.lvl === MAX_LVL) S.stats.golds++;
          ev.push.apply(ev, bumpQuest('levelup', 1));
        }
      }
    }
    if (opts.kind === 'review') S.stats.reviews++;
    if (opts.kind === 'lesson' && opts.skillId) { const w = MQ.skillById[opts.skillId].world; track('lesson/' + w, 'סיים שיעור ב' + worldName(w)); }
    else track('lesson/' + (opts.kind || 'other'), 'סיים ' + ({ review: 'חזרה על טעויות', practice: 'תרגול', test: 'מבחן קפיצה' }[opts.kind] || 'שיעור'));
    if (levelUp === MAX_LVL) track('gold-skill', 'הגיע לזהב בנושא');
    ev.push.apply(ev, bumpQuest('lessons', 1));
    const newDay = touchStreak();
    ev.push.apply(ev, checkAch());
    save();
    return { bonusXp: x.gain, gems, perfect, levelUp, newDay, events: ev };
  }

  function finishLightning(score) {
    S.stats.lightningRuns++;
    track('lightning', 'שיחק סבב ברק');
    const record = score > S.stats.lightningBest;
    S.stats.lightningBest = Math.max(S.stats.lightningBest, score);
    const x = addXp(score * 3);
    const ev = x.events.concat(bumpQuest('lightning', score, true));
    if (score > 0) touchStreak();
    ev.push.apply(ev, checkAch());
    save();
    return { xp: x.gain, record, events: ev };
  }

  function applyPlacement(passedWorlds) {
    for (const w of passedWorlds) {
      for (const s of skillsOf(w)) { const st = sk(s.id); if (st.lvl < 1) { st.lvl = 1; st.prog = 0; } }
      const i = MQ.WORLDS.findIndex((x) => x.id === w);
      const next = MQ.WORLDS[i + 1]; if (next && !S.unlockedWorlds.includes(next.id)) S.unlockedWorlds.push(next.id);
    }
    S.placementDone = true;
    const ev = checkAch();
    save();
    return ev;
  }

  function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
  function importCode(code) {
    try { const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!obj || obj.v !== 1) return false; S = Object.assign(fresh(), migrate(obj)); save(); return true; } catch (e) { return false; }
  }
  function reset() { S = fresh(); save(); }
  // the grade the player starts from: that grade and all the ones before it are open
  function setStartWorld(w) {
    const i = MQ.WORLDS.findIndex((x) => x.id === w); if (i < 0) return;
    S.startWorld = w;
    for (let k = 0; k <= i; k++) if (!S.unlockedWorlds.includes(MQ.WORLDS[k].id)) S.unlockedWorlds.push(MQ.WORLDS[k].id);
    save();
  }

  MQ.game = {
    get S() { return S; }, save, today, dayDiff, playerLevel, lvlStart, sk, skillsOf, worldUnlocked, GATE_N, GATE_PASS, GATE_PRIZE, gateReady, gatePassed, gateResult, skillUnlocked, worldProgress, currentSkill, setStartWorld, statsPing, statsNewPlayer, track,
    refreshStreak, ensureQuests, questInfo, ACH, SHOP, buy, boostOn, multFor, addXp, todayXp, recordAnswer, finishLesson, finishLightning,
    applyPlacement, exportCode, importCode, reset, checkAch, MAX_LVL, LESSONS_PER_LVL, LESSON_LEN, GOAL_GEMS,
    RARITY, SKIN_INFO, skinInfo, CHESTS, openChest, redeemCode, codeHash, giftSkins, giftPickSkin,
    seasonEvent, nextEvent, buyEventSkin, WHEEL, wheelReady, spinWheel, BOSSES, BOSS_HITS, BOSS_HEARTS, BOSS_PRIZE, BOSS_AGAIN, bossReady, bossBeaten, bossWin,
    PET_HATCH, PET_STAGES, pet, feedPet, PET_KINDS, PET_FOOD, PET_ACC, petKind, petEmoji, petStageName, petHappy, petTreat, petPat, petBuyAcc, petSetKind, puzzleToday, answerPuzzle
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
