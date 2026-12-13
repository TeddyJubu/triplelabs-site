/* Triple Labs hero: the jobs the bot takes off your hands, written out in pen (Reenie Beanie) from behind
   the bot, ticked off as done and drifting outward, with the odd equation scribbled in for fun.
   Every letter is inked stroke by stroke along the font's own outlines. */
import GLYPHS from './penGlyphs.js';

// edit freely: any letters, digits, punctuation and the maths symbols in penGlyphs.js are drawable (regenerate it with scripts/build-pen-glyphs.mjs for new ones)
const TASKS = [
  'triage support tickets', 'qualify new leads', 'reconcile invoices', 'draft email replies', 'sync Shopify orders',
  'update the CRM', 'book meetings', 'chase late payments', 'summarize sales calls', 'categorize receipts',
  'write product listings', 'track inventory', 'onboard new clients', 'route inbound emails', 'weekly KPI report',
  'process refunds', 'watch competitor prices', 'transcribe voicemails', 'schedule social posts', 'answer FAQs',
  'fill in forms', 'clean up spreadsheets', 'enrich lead lists', 'match bank statements', 'send follow-ups',
  'plan staff shifts', 'generate quotes', 'flag churn risks', 'file expense reports', 'data entry', 'invoices',
  'payroll', 'timesheets', 'research prospects', 'translate docs', 'approve time off', 'log calls', 'tag tickets',
  'renew contracts', 'collect reviews', 'update order status', 'prep board decks', 'sort the inbox', 'book travel',
];
// ^{...} raises and _{...} lowers a smaller run of text
const MATHS = [
  'E = mc²', 'a² + b² = c²', 'e^{iπ} + 1 = 0', '∫_{0}^{∞} e^{-x²} dx = √π/2', '∑ tasks ≈ 0', '∂work/∂t < 0',
  'π ≈ 3.14159', 'x = (-b ± √∆)/2a', 'f(x) = x² + 2x + 1', 'i² = -1', '1 + 1 + 1 = triple labs',
  'hours saved ≈ ∞', 'busywork × AI ≈ 0', 'F = ma', 'e^{x} ≥ 1 + x', '√2 ≈ 1.414', 'x^{n} + y^{n} ≠ z^{n}',
];

// lay a line of text out from the glyph outlines: one path per pen stroke, plus the whole shape for clipping
const glyphPaths = new Map();
function build(text) {
  const parts = [], whole = new Path2D(), box = [Infinity, Infinity, -Infinity, -Infinity];
  let x = 0, g = 0, groupX = null, groupEnd = 0;
  const gap = MATHS.includes(text) ? 0.5 : 0.75;   // the font's word space is wide for short phrases
  const put = (ch, sc, dy) => {
    const G = GLYPHS[ch];
    if (!G) return;
    if (ch === ' ' || !G[2]) { x += G[0] * sc * gap; return; }
    if (!glyphPaths.has(ch)) glyphPaths.set(ch, G[2].map(([d]) => new Path2D(d)));
    const m = new DOMMatrix([sc, 0, 0, sc, x, dy]);
    glyphPaths.get(ch).forEach((src, i) => {
      const p = new Path2D(); p.addPath(src, m); whole.addPath(src, m);
      parts.push({ p, len: G[2][i][1] * sc, g });
    });
    const [a, b, c, d] = G[1];
    box[0] = Math.min(box[0], x + a * sc); box[1] = Math.min(box[1], dy + b * sc);
    box[2] = Math.max(box[2], x + c * sc); box[3] = Math.max(box[3], dy + d * sc);
    x += G[0] * sc; g++;
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ((ch === '^' || ch === '_') && text[i + 1] === '{') {
      const end = text.indexOf('}', i);
      if (groupX === null) groupX = x; else x = groupX;
      for (const c of text.slice(i + 2, end)) put(c, 0.66, ch === '^' ? -34 : 14);
      groupEnd = Math.max(groupEnd, x); x = groupEnd;
      i = end;
      continue;
    }
    groupX = null; groupEnd = 0;
    put(ch, 1, 0);
  }
  return { t: text, parts, whole, total: parts.reduce((a, p) => a + p.len, 0), x1: box[0], y1: box[1], x2: box[2], y2: box[3] };
}

/** Draws the pen words into the bot's artwork slot and returns a function that removes them. */
export function mountPenWords(slot) {
  const hero = slot.closest('.hero') || document.body;
  const signal = new AbortController();
  const observers = [];
  const watch = (obs, el, opts) => { obs.observe(el, opts); observers.push(obs); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = ['#242723', '#242723', '#242723', '#b94628', '#b94628', '#71746a'];
  const CHALK = ['#71746a', '#5d7a57', '#242723'];
  const TICK = '#4f8a4b';
  const PEN = 12;          // width of the inking stroke in glyph units; the glyph outline clips it
  const LIFT = 0.04;       // pause between strokes, in seconds

  const cache = new Map();
  const shape = (text) => { if (!cache.has(text)) cache.set(text, build(text)); return cache.get(text); };

  const cvs = document.createElement('canvas');
  cvs.className = 'hero-pen';
  cvs.setAttribute('aria-hidden', 'true');
  slot.insertBefore(cvs, slot.firstChild);
  const ctx = cvs.getContext('2d');

  // layout, in CSS px relative to the canvas
  const L = { w: 0, h: 0, cx: 0, cy: 0, slot: 0, size: 40, dpr: 1, narrow: false };
  function layout() {
    const s = slot.getBoundingClientRect(), h = hero.getBoundingClientRect();
    if (!s.width) return;
    const top = -0.35 * s.height, height = s.height * 1.6;
    L.w = h.width; L.h = height; L.slot = s.width;
    L.cx = s.left - h.left + s.width / 2; L.cy = -top + s.height * 0.53;
    L.narrow = h.width < 700;
    L.size = L.narrow ? Math.max(18, Math.min(30, s.width * 0.095)) : Math.max(22, Math.min(48, s.width * 0.12));
    L.fadeAt = L.narrow ? 36 : 140;
    L.dpr = Math.min(devicePixelRatio || 1, 2);
    Object.assign(cvs.style, { left: h.left - s.left + 'px', top: top + 'px', width: h.width + 'px', height: height + 'px' });
    cvs.width = Math.round(h.width * L.dpr); cvs.height = Math.round(height * L.dpr);
    if (calm) still();
  }

  const live = [];
  const recent = [];
  let sinceMaths = 0;
  const lanes = [-0.1, 0.0, 0.1, 0.2, 0.3];
  const lastLane = { '-1': [], '1': [] };
  let side = Math.random() < 0.5 ? -1 : 1;
  const rand = (a, b) => a + Math.random() * (b - a);

  // mostly jobs, and every fourth or so an equation; long lines are skipped on narrow screens
  function pickWord(forceTask) {
    const maths = !forceTask && ++sinceMaths >= 3 && Math.random() < 0.45;
    if (maths) sinceMaths = 0;
    const list = maths ? MATHS : TASKS;
    let text, n = 0;
    do text = list[Math.floor(Math.random() * list.length)];
    while ((recent.includes(text) || (L.narrow && shape(text).x2 * L.size / 100 > (L.w / 2 - L.slot * 0.2) * 0.9)) && ++n < 40);
    recent.push(text); if (recent.length > 14) recent.shift();
    return { w: shape(text), maths };
  }

  function spawn(t, opts = {}) {
    const s = opts.side || side;
    if (!opts.side) side = Math.random() < 0.8 ? -side : side;
    const { w, maths } = pickWord(opts.fast);
    const k = (L.size * (maths ? rand(0.8, 1) : rand(0.86, 1.1))) / 100;
    // pick a lane where the last word on this side has moved far enough out for this one to fit
    const need = (w.x2 - w.x1 + 40) * k + 36;
    const laneY = (i) => L.cy + (lanes[i] - 0.08) * L.slot * 0.85;
    const room = (i) => live.reduce((c, o) => (o.s === s && Math.abs((o.yNow ?? o.y0) - laneY(i)) < L.size * 0.8 ? Math.min(c, o.dx || 0) : c), Infinity);
    const all = lanes.map((_, i) => i);
    let free = all.filter((i) => !lastLane[s].includes(i) && room(i) > need);
    if (!free.length) free = all.filter((i) => room(i) > need);
    if (!free.length) return false;
    const lane = free[Math.floor(Math.random() * free.length)];
    lastLane[s].push(lane); if (lastLane[s].length > 2) lastLane[s].shift();
    const fast = opts.fast ? 1.7 : 1;
    const r0 = L.slot * (L.narrow ? 0.2 : 0.24);
    const reach = s > 0 ? L.w - (L.cx + r0) : L.cx - r0;
    const life = (L.narrow ? 5.2 : 7.4) * rand(0.9, 1.12) / (opts.fast ? 1.25 : 1);
    const write = Math.min(2.3, Math.max(0.8, 0.4 + w.total / 1300)) / fast;
    // words on the left are drawn out of the bot letter by letter, last letter first
    const order = w.parts.map((p, i) => i);
    if (s < 0) order.sort((a, b) => w.parts[b].g - w.parts[a].g || a - b);
    let at = 0.12;
    const strokes = [];
    order.forEach((i) => { const d = (w.parts[i].len / w.total) * write; strokes[i] = { t0: at, d }; at += d + LIFT / fast; });
    live.push({
      w, k, s, born: t, life, strokes, written: at,
      color: maths ? CHALK[Math.floor(Math.random() * CHALK.length)] : INK[Math.floor(Math.random() * INK.length)],
      x0: L.cx + s * r0, y0: laneY(lane) + rand(-6, 6),
      slope: lanes[lane] * (L.narrow ? 0.6 : 1) + rand(-0.03, 0.03), reach: reach + (w.x2 - w.x1) * k * 0.4, span: w.x2 - w.x1 + (maths ? 0 : 40),
      rot: (maths ? rand(-0.12, 0.12) : rand(-0.07, 0.07)) + s * lanes[lane] * 0.25, wob: rand(0, 6.28),
      tick: maths ? 0 : at + 0.3 / fast, tickDur: 0.32 / fast,
      trail: [rand(0.55, 0.8), rand(0.3, 0.5)],
    });
    return true;
  }

  function drawWord(o, age, alpha) {
    const { w, k, s } = o;
    const u = Math.min(1, age / o.life);
    const dx = o.reach * u * (0.5 + 0.5 * u);
    const x = o.x0 + s * dx, y = o.y0 + o.slope * dx + Math.sin(age * 1.3 + o.wob) * 3;
    const sc = k * (0.94 + 0.12 * u);
    o.dx = dx; o.yNow = y;
    // fade out before the far end of the word reaches the edge of the hero
    const outer = x + s * o.span * sc;
    alpha *= Math.min(1, Math.max(0, (s > 0 ? L.w - outer : outer) / L.fadeAt));
    // once a job is ticked off it settles back a little
    const tp = o.tick ? Math.min(1, Math.max(0, (age - o.tick) / o.tickDur)) : 0;
    if (alpha <= 0.005) return false;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(o.rot + Math.sin(age * 0.9 + o.wob) * 0.015);
    ctx.scale(sc, sc);
    ctx.translate(-(s > 0 ? w.x1 : w.x2), -(w.y1 + w.y2) / 2);
    ctx.fillStyle = ctx.strokeStyle = o.color;
    ctx.lineCap = ctx.lineJoin = 'round';
    const wordAlpha = alpha * (1 - 0.3 * tp);
    ctx.globalAlpha = wordAlpha;

    // faint pencil trails back toward the bot, stretching as the word picks up speed
    const run = Math.min(dx / sc, 150);
    if (run > 6) {
      ctx.save();
      ctx.lineWidth = 1.8;
      const ex = s > 0 ? w.x1 - 8 : w.x2 + 8, hgt = w.y2 - w.y1;
      o.trail.forEach((f, i) => {
        const len = run * f, yy = w.y1 + hgt * (i ? 0.7 : 0.38);
        const grad = ctx.createLinearGradient(ex, 0, ex - s * len, 0);
        grad.addColorStop(0, o.color); grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.globalAlpha = alpha * (i ? 0.22 : 0.3) * Math.min(1, Math.max(0, (age - 0.35) / 0.5));
        ctx.beginPath(); ctx.moveTo(ex, yy); ctx.quadraticCurveTo(ex - s * len * 0.5, yy + o.slope * len * 0.3 - 1.5, ex - s * len, yy + o.slope * len);
        ctx.stroke();
      });
      ctx.restore();
    }

    ctx.globalAlpha = wordAlpha;
    if (age >= o.written) ctx.fill(w.whole);
    else {
      ctx.save();
      ctx.clip(w.whole);
      ctx.lineWidth = PEN;
      for (let i = 0; i < w.parts.length; i++) {
        const st = o.strokes[i], p = (age - st.t0) / st.d;
        if (p <= 0) continue;
        const part = w.parts[i];
        ctx.setLineDash(p >= 1 ? [] : [part.len * p, part.len + 50]);
        ctx.stroke(part.p);
      }
      ctx.restore();
    }

    // every job gets ticked off before it goes
    if (tp > 0) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = TICK;
      ctx.lineWidth = 4.2;
      const bx = w.x2 + 14, by = (w.y1 + w.y2) / 2 + 4;
      ctx.setLineDash([70 * tp, 99]);
      ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.quadraticCurveTo(bx + 5, by + 4, bx + 10, by + 12); ctx.quadraticCurveTo(bx + 18, by - 14, bx + 34, by - 32); ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  function still() {
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    ['invoices', 'book meetings', 'E = mc²', 'send follow-ups'].forEach((text, i) => {
      const w = shape(text), s = i % 2 ? 1 : -1, k = L.size / 100 * (i === 2 ? 0.9 : 1);
      const o = { w, k, s, life: 1, strokes: [], written: 0, color: i === 2 ? CHALK[0] : INK[i % INK.length], x0: L.cx + s * L.slot * 0.3, y0: L.cy + (i < 2 ? -0.08 : 0.16) * L.slot, slope: 0, reach: 0, span: w.x2 - w.x1 + 40, rot: s * 0.03, wob: 0, tick: i === 2 ? 0 : 0.01, tickDur: 0.01, trail: [] };
      drawWord(o, 9, 0.9);
    });
  }

  let raf = 0, visible = true, last = 0, next = 0, clock = 0;
  const asleep = () => hero.classList.contains('bot-asleep');
  function frame(ms) {
    raf = 0;
    const dt = Math.min(0.1, last ? (ms - last) / 1000 : 0); last = ms;
    clock += dt;
    const t = clock;
    if (!asleep() && t >= next) {
      next = spawn(t) ? t + (L.narrow ? rand(1.3, 2) : rand(0.8, 1.25)) : t + 0.25;
    }
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    for (let i = live.length - 1; i >= 0; i--) {
      const o = live[i], age = t - o.born, u = age / o.life;
      if (u >= 1) { live.splice(i, 1); continue; }
      const fade = Math.min(1, (1 - u) / 0.22) * Math.min(1, age / 0.1);
      if (!drawWord(o, age, fade * 0.92) && age > o.written) live.splice(i, 1);
    }
    if (visible && !document.hidden && (live.length || !asleep())) raf = requestAnimationFrame(frame);
    else { last = 0; if (!live.length) ctx.clearRect(0, 0, L.w, L.h); }
  }
  const kick = () => { if (!raf && !calm && visible && !document.hidden) raf = requestAnimationFrame(frame); };

  watch(new ResizeObserver(layout), hero);
  watch(new ResizeObserver(layout), slot);
  layout();
  const stop = () => { signal.abort(); observers.forEach((o) => o.disconnect()); if (raf) cancelAnimationFrame(raf); raf = 0; visible = false; cvs.remove(); };
  if (calm) return stop;

  watch(new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }), slot);
  document.addEventListener('visibilitychange', kick, { signal: signal.signal });
  watch(new MutationObserver(() => { if (!asleep()) { next = Math.min(next, clock + 0.2); kick(); } }), hero, { attributes: true, attributeFilter: ['class'] });

  // poking the bot sends a little flurry of jobs out of it
  let lastBurst = -1;
  addEventListener('pointerdown', (e) => {
    if (e.button > 0 || !visible || !hero.classList.contains('bot-hover') || clock - lastBurst < 0.35) return;
    lastBurst = clock;
    [-1, 1, Math.random() < 0.5 ? -1 : 1].forEach((s, i) => spawn(clock - i * 0.05, { side: s, fast: true }));
    next = clock + 1.4;
    kick();
  }, { passive: true, signal: signal.signal });

  next = 0.35;
  kick();
  return stop;
}
