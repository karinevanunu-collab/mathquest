/* ============================================================
   scratch.js — scratchpad: draw (finger / mouse / pencil) or type (keyboard)
   MQScratch.open(questionHtml)   MQScratch.reset()   MQScratch.isOpen()
   ============================================================ */
(function () {
  'use strict';
  // items: strokes {color, width, erase, pts:[[x,y],...]}  or  text {text:true, color, x, y, str}
  let strokes = [];
  let tool = { color: 'ink', erase: false, type: false };
  let el = null, canvas = null, ctx = null, cur = null, kb = null;
  let caret = null;          // the text item being typed into
  let blinkOn = true, blinkTimer = null;

  const COLORS = { ink: null, red: '#ef4444', blue: '#2563eb' };
  const FONT_PX = 24, LINE = 36, MARGIN = 16;
  const inkColor = () => getComputedStyle(document.body).color || '#1f2937';
  const font = () => '600 ' + FONT_PX + 'px Rubik, Arial, sans-serif';

  function open(qHtml) {
    close();
    el = document.createElement('div');
    el.id = 'scratch';
    el.innerHTML =
      '<div class="sc-top"><div class="sc-q">' + qHtml + '</div><button class="x" data-sc="close" aria-label="סגירה">✕</button></div>' +
      '<div class="sc-paper"><canvas></canvas><div class="sc-hint">✍️ כתבו כאן חופשי — בעכבר, באצבע או במקלדת ⌨️</div></div>' +
      '<input class="sc-kb" type="text" dir="ltr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="הקלדה בטיוטה">' +
      '<div class="sc-tools">' +
      '<button class="sc-t" data-sc="pen" title="ציור בעכבר / באצבע">✏️</button>' +
      '<button class="sc-t" data-sc="type" title="הקלדה במקלדת">⌨️</button>' +
      '<button class="sc-t" data-sc="erase" title="מחק">🧽</button>' +
      '<span class="sc-sep"></span>' +
      '<button class="sc-t sc-c" data-sc="ink" title="שחור"><i style="background:var(--text)"></i></button>' +
      '<button class="sc-t sc-c" data-sc="red" title="אדום"><i style="background:#ef4444"></i></button>' +
      '<button class="sc-t sc-c" data-sc="blue" title="כחול"><i style="background:#2563eb"></i></button>' +
      '<span class="sc-sep"></span>' +
      '<button class="sc-t" data-sc="undo" title="ביטול">↶</button>' +
      '<button class="sc-t" data-sc="clear" title="נקה הכול">🗑️</button>' +
      '</div><div class="sc-foot"><button class="btn" data-sc="close">חזרה לתרגיל</button></div>';
    document.body.appendChild(el);
    canvas = el.querySelector('canvas'); ctx = canvas.getContext('2d');
    kb = el.querySelector('.sc-kb');
    el.addEventListener('click', onClick);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', up);
    kb.addEventListener('keydown', kbKey);
    kb.addEventListener('input', kbInput);
    window.addEventListener('resize', fit);
    blinkTimer = setInterval(() => { if (caret) { blinkOn = !blinkOn; redraw(); } }, 530);
    fit(); markTool();
  }

  function close() {
    if (!el) return;
    window.removeEventListener('resize', fit);
    clearInterval(blinkTimer); blinkTimer = null;
    dropEmptyCaret(); caret = null;
    el.remove(); el = null; canvas = null; ctx = null; cur = null; kb = null;
  }

  function fit() {
    if (!canvas) return;
    const r = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    canvas.style.width = r.width + 'px'; canvas.style.height = r.height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }

  /* ---------- drawing ---------- */
  function drawText(s) {
    ctx.save();
    ctx.font = font(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    ctx.fillStyle = COLORS[s.color] || inkColor();
    ctx.fillText(s.str, s.x, s.y);
    if (s === caret && blinkOn) {
      const w = ctx.measureText(s.str).width;
      ctx.fillRect(s.x + w + 2, s.y - FONT_PX * 0.6, 2.5, FONT_PX * 1.2);
    }
    ctx.restore();
  }
  function drawStroke(s) {
    if (s.text) return drawText(s);
    const p = s.pts; if (!p.length) return;
    ctx.save();
    ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = s.erase ? '#000' : (COLORS[s.color] || inkColor());
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = s.width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], s.width / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {        // smooth with midpoints
      const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
      ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
    }
    ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    ctx.stroke(); ctx.restore();
  }
  function redraw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(drawStroke);
    const h = el && el.querySelector('.sc-hint'); if (h) h.style.display = strokes.length ? 'none' : '';
  }

  /* ---------- pointer ---------- */
  function pos(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function textAt(p) {
    if (!ctx) return null;
    ctx.save(); ctx.font = font();
    let hit = null;
    for (let i = strokes.length - 1; i >= 0 && !hit; i--) {
      const s = strokes[i]; if (!s.text) continue;
      const w = ctx.measureText(s.str).width;
      if (p[0] >= s.x - 6 && p[0] <= s.x + w + 12 && Math.abs(p[1] - s.y) <= LINE / 2) hit = s;
    }
    ctx.restore(); return hit;
  }
  function down(e) {
    e.preventDefault();
    const p = pos(e);
    if (tool.type) {                       // keyboard mode: place the typing cursor
      const hit = textAt(p);
      dropEmptyCaret();
      if (hit) caret = hit;
      else { caret = { text: true, color: tool.color, x: Math.max(6, p[0]), y: p[1], str: '' }; strokes.push(caret); }
      blinkOn = true; redraw(); focusKb();
      return;
    }
    dropEmptyCaret(); caret = null;
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    cur = { color: tool.color, erase: tool.erase, width: tool.erase ? 26 : 3.2, pts: [p] };
    strokes.push(cur); redraw();
  }
  function move(e) {
    if (!cur) return; e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    evs.forEach((ev) => cur.pts.push(pos(ev)));
    redraw();
  }
  function up() { cur = null; }

  /* ---------- typing ---------- */
  function focusKb() { if (kb) { try { kb.focus({ preventScroll: true }); } catch (e) { kb.focus(); } } }
  function dropEmptyCaret() {
    if (caret && !caret.str) { const i = strokes.indexOf(caret); if (i >= 0) strokes.splice(i, 1); }
  }
  function nextLineY() {
    const texts = strokes.filter((s) => s.text && s !== caret);
    return texts.length ? Math.max.apply(null, texts.map((s) => s.y)) + LINE : MARGIN + LINE / 2;
  }
  function ensureCaret() {
    if (caret) return;
    if (!tool.type) { tool.type = true; tool.erase = false; markTool(); }
    caret = { text: true, color: tool.color, x: MARGIN, y: nextLineY(), str: '' };
    strokes.push(caret);
  }
  const NICE = { '*': '×' };
  function typeChar(ch) {
    ensureCaret();
    caret.str += NICE[ch] || ch;
    blinkOn = true; redraw();
  }
  function backspace() {
    if (!caret) return;
    if (caret.str) { caret.str = caret.str.slice(0, -1); }
    else {                                 // empty line: go back to the previous typed line
      const i = strokes.indexOf(caret); if (i >= 0) strokes.splice(i, 1);
      const texts = strokes.filter((s) => s.text);
      caret = texts.length ? texts[texts.length - 1] : null;
    }
    blinkOn = true; redraw();
  }
  function newLine() {
    ensureCaret();
    const x = caret.x, y = caret.y + LINE;
    dropEmptyCaret();
    caret = { text: true, color: tool.color, x, y, str: '' };
    strokes.push(caret); blinkOn = true; redraw();
  }
  function undo() {
    const s = strokes.pop();
    if (s && s === caret) caret = null;
    redraw();
  }
  // keys pressed while the hidden input has focus
  function kbKey(e) {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); }
    else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
    else if (e.key === 'Enter') { e.preventDefault(); newLine(); }
  }
  // characters (also from the iPhone on-screen keyboard)
  function kbInput() {
    const v = kb.value; kb.value = '';
    for (const ch of v) typeChar(ch);
  }

  function markTool() {
    if (!el) return;
    const mode = tool.erase ? 'erase' : tool.type ? 'type' : 'pen';
    el.querySelectorAll('.sc-t').forEach((b) => {
      const k = b.dataset.sc;
      b.classList.toggle('on', k === mode || k === tool.color);
    });
    el.classList.toggle('typing', tool.type);
  }
  function onClick(e) {
    const b = e.target.closest('[data-sc]'); if (!b) return;
    e.stopPropagation();
    const k = b.dataset.sc;
    if (k === 'close') return close();
    if (k === 'undo') return undo();
    if (k === 'clear') { strokes = []; caret = null; return redraw(); }
    if (k === 'pen') { tool.erase = false; tool.type = false; dropEmptyCaret(); caret = null; }
    else if (k === 'erase') { tool.erase = true; tool.type = false; dropEmptyCaret(); caret = null; }
    else if (k === 'type') { tool.type = true; tool.erase = false; ensureCaret(); focusKb(); }
    else {                                  // a color: keeps the current mode
      tool.color = k;
      if (tool.erase) tool.erase = false;
      if (caret && tool.type) { if (!caret.str) caret.color = k; else newColorSegment(); focusKb(); }
    }
    markTool(); redraw();
  }
  // switching color mid-line continues on the same line in the new color
  function newColorSegment() {
    ctx.save(); ctx.font = font(); const w = ctx.measureText(caret.str + ' ').width; ctx.restore();
    caret = { text: true, color: tool.color, x: caret.x + w, y: caret.y, str: '' };
    strokes.push(caret); focusKb();
  }

  // keys arriving while focus is elsewhere (called from ui.js)
  function onKey(e) {
    if (!el) return false;
    if (e.key === 'Escape') close();
    else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); }
    else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
    else if (e.key === 'Enter') { e.preventDefault(); newLine(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); typeChar(e.key); focusKb(); }
    return true; // swallow all keys while open
  }

  window.MQScratch = {
    open, close, onKey,
    reset() { strokes = []; caret = null; tool.erase = false; close(); },
    isOpen: () => !!el,
    hasInk: () => strokes.length > 0
  };
})();
