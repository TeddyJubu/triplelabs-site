/* The troupe: a director for the hero. One character holds the centre spot while the rest of the cast wander in from
   either side: some pass through, some stop a while, one now and then takes over the centre. When two meet they turn
   to each other and do something. Each character is still its own bot (heroBot.js); the director only moves their
   hosts across the page and gives them stage directions. */

// what the one who walks up does, when it is not a plain hello or a high five
const MOVES = {
  dot: (a, b, cue) => { a.bot.cheer(1.4); a.bot.hop(5); cue(0.5, () => { b.bot.emote(['happy', 1.2]); b.bot.cheer(); }); },
  ada: (a, b, cue) => { a.bot.emote(['focus', 1.7]); cue(0.6, () => b.bot.emote(['wow', 0.5])); },
  newt: (a, b, cue, side) => { a.bot.emote(['sparkle', 1.9]); a.bot.sparkle(side, 6); cue(0.5, () => { b.bot.nudge(6); b.bot.emote(['poke', 0.8]); }); },
  socks: (a, b, cue) => { a.bot.emote(['think', 2.1]); cue(0.7, () => b.bot.emote(['think', 1.4])); },
  scout: (a, b, cue) => { a.bot.hop(7); a.bot.cheer(1.2); cue(0.6, () => { b.bot.hop(5); b.bot.emote(['wow', 0.3], ['happy', 0.9]); }); },
  doodle: (a, b, cue, side) => { a.bot.emote(['wink', 1.6]); a.bot.sparkle(side, 9); cue(0.45, () => { b.bot.nudge(3); b.bot.emote(['happy', 1.2]); }); }
};

export function mountTroupe(slot, mount, cast) {
  const hero = slot.closest('.hero') || document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const signal = new AbortController();
  const stage = slot.appendChild(Object.assign(document.createElement('div'), { className: 'hero-troupe' }));
  const now = () => performance.now() / 1000;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  const actors = cast.map((member) => ({ member, id: member.id, el: null, bot: null, stop: null, on: false, x: 0, depth: 1, depthTo: 1, dir: 0, goal: 0, state: 'off', until: 0, plan: null, mark: 0, met: new Set(), lastOn: -99 }));
  let resident = null, residentSince = 0, nextEntrance = now() + 2.5;
  const cues = [];
  const cue = (delay, fn) => { cues.push({ at: now() + delay, fn }); cues.sort((p, q) => p.at - q.at); };

  // distances all follow the size of the artwork slot, so the show scales with the hero
  let size = 360, left = 720, right = 720;
  function measure() {
    const r = slot.getBoundingClientRect(), centre = r.left + r.width / 2;
    size = r.width || size; left = centre; right = document.documentElement.clientWidth - centre;
  }
  const off = (side) => side * ((side < 0 ? left : right) + size * 0.5);    // just out of sight on that side
  const wide = () => Math.min(left, right) >= size * 1.55;                  // room for someone to stand either side of the centre
  const sideMark = () => Math.min(size * 0.98, Math.min(left, right) - size * 0.5);
  const meetGap = () => Math.min(size * 0.8, Math.min(left, right) * 0.7);

  function ready(a) {
    if (a.el) return;
    a.el = stage.appendChild(Object.assign(document.createElement('div'), { className: 'troupe-actor' }));
    a.el.dataset.botStage = '';
    const host = a.el.appendChild(Object.assign(document.createElement('div'), { className: 'hero-bot' }));
    const bot = a.member.bot || {};
    a.stop = mount(host, { ...bot, directed: true, lines: bot.lines || {} });
    a.bot = a.stop.actor;
  }

  // the rest of the cast is built off stage, one at a time in idle moments, so nobody's first entrance costs a frame
  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
  function warmUp() {
    const a = actors.find((o) => !o.el);
    if (!a || signal.signal.aborted || quiet) return;
    idle(() => {
      if (signal.signal.aborted || a.el) return warmUp();
      ready(a); a.el.hidden = true;
      a.bot.warm().then(() => setTimeout(warmUp, 400));
    }, { timeout: 2000 });
  }

  // the guard: if the page cannot keep a steady frame rate with company on stage, the visitors go home and stay there
  let quiet = false, slowFor = 0, window0 = now(), frames = 0;
  function guard(t, raw) {
    if (quiet || raw > 0.25) { window0 = t; frames = 0; return; }       // a pause or a hidden tab is not a slow frame rate
    frames++;
    if (t - window0 < 2) return;
    const fps = frames / (t - window0);
    window0 = t; frames = 0;
    slowFor = fps < 40 && actors.filter((a) => a.on).length > 1 ? slowFor + 1 : 0;
    if (slowFor < 3) return;
    quiet = true; stage.dataset.guard = 'on';
    for (const a of actors) if (a.on && a !== resident && a.state === 'stand') leave(a);
  }
  function place(a) {
    a.el.style.transform = `translate3d(${a.x.toFixed(1)}px, ${(-a.depth * size * 0.05).toFixed(1)}px, 0) scale(${(1 - a.depth * 0.1).toFixed(3)})`;
    a.el.style.zIndex = a.depth > 0.5 ? '1' : '2';
  }
  function walkTo(a, x, leaving = false) {
    a.goal = x; a.leaving = leaving; a.state = 'walk'; a.dir = x < a.x ? -1 : 1;
    a.bot.wake(); a.bot.walk(a.dir);
  }
  function enter(a, plan) {
    measure(); ready(a);
    a.on = true; a.plan = plan; a.mark = 0; a.lastOn = now();
    a.met.clear(); actors.forEach((o) => o.met.delete(a.id));
    a.x = off(plan.from); a.depth = a.depthTo = 1;
    a.el.hidden = false; place(a);
    walkTo(a, plan.to, plan.type === 'pass');
  }
  function arrive(a, t) {
    a.bot.walk(0); a.dir = 0;
    if (a.leaving) { a.on = false; a.state = 'off'; a.el.hidden = true; return; }
    a.state = 'stand'; a.depthTo = 0;
    if (a.plan.type === 'relieve' && resident) a.until = 0;                 // the guard cut the handover short: it leaves again
    else if (a.plan.type === 'relieve') { resident = a; residentSince = t; a.until = Infinity; }
    else { a.mark = a.plan.mark; a.until = t + rand(14, 30); }
  }
  function leave(a, side = a.mark && Math.random() < 0.65 ? a.mark : Math.random() < 0.5 ? -1 : 1) {
    measure();
    a.mark = 0; a.depthTo = 1; a.plan = { type: 'exit' };
    walkTo(a, off(side), true);
  }

  /* ---------- meetings ---------- */
  const lines = (a, kind) => a.member.meet[kind];
  function highFive(a, b, side) {
    for (const o of [a, b]) o.bot.emote(['wow', 0.25], ['happy', 1]);
    cue(0.25, () => { for (const o of [a, b]) { o.bot.hop(7); o.bot.cheer(1.2); } });
    cue(0.5, () => a.bot.sparkle(side, 7));
  }
  function meet(a, b) {
    const side = b.x < a.x ? -1 : 1;                                 // which side of a its company is on
    const before = [a, b].map((o) => ({ o, state: o.state, dir: o.dir }));
    const relieving = a.plan.type === 'relieve' && b === resident;
    a.met.add(b.id); b.met.add(a.id);
    for (const o of [a, b]) { o.state = 'meet'; o.bot.walk(0); }
    a.bot.face(side, 3);
    let length = 2.7;
    if (b.bot.asleep) {                                              // found it napping
      a.bot.tell(pick(['Psst.', 'Wake up!', 'Anyone home?']), -side);
      cue(0.7, () => { b.bot.wake(); b.bot.face(-side, 2.2); });
      cue(1.5, () => b.bot.tell(pick(lines(b, 'woken')), side));
      length = 3.1;
    } else {
      b.bot.face(-side, 3);
      const roll = Math.random();
      if (relieving) {
        a.bot.tell(pick(lines(a, 'relieve')), -side);
        cue(0.6, () => highFive(a, b, side));
        cue(1.2, () => b.bot.tell(pick(lines(b, 'handover')), side));
      } else if (roll < 0.4) {
        a.bot.tell(pick(lines(a, 'move')), -side);
        MOVES[a.id]?.(a, b, cue, side);
        cue(1.3, () => b.bot.tell(pick(lines(b, 'reply')), side));
        length = 3;
      } else if (roll < 0.62) {
        highFive(a, b, side);
        length = 1.9;
      } else {
        a.bot.tell(pick(lines(a, 'greet')), -side); a.bot.cheer(0.9);
        cue(0.9, () => { b.bot.tell(pick(lines(b, 'reply')), side); b.bot.cheer(0.9); b.bot.emote(['happy', 1]); });
      }
    }
    cue(length, () => {
      for (const { o, state, dir } of before) {
        if (!o.on) continue;
        o.state = state; o.dir = dir;
        if (state === 'walk') o.bot.walk(dir);
      }
      if (relieving) { resident = null; leave(b, side); }             // the one relieved walks on, away from its relief
    });
  }

  /* ---------- who comes on next, and to do what ---------- */
  function direct(t) {
    const on = actors.filter((a) => a.on);
    if (quiet && !resident && !on.length) {                               // the guard emptied the stage mid-handover: the first bot returns
      const a = actors[0];
      a.on = true; a.el.hidden = false; a.x = 0; a.depth = a.depthTo = 0; a.state = 'stand'; a.until = Infinity; a.plan = { type: 'relieve' };
      resident = a; place(a);
    }
    if (quiet || t < nextEntrance || on.length >= (wide() ? 3 : 2) || on.some((a) => a.state === 'meet')) return;
    nextEntrance = t + rand(5, 10);
    measure();
    const a = pick(actors.filter((o) => !o.on).sort((p, q) => p.lastOn - q.lastOn).slice(0, 3));   // one of those away longest
    const from = Math.random() < 0.5 ? -1 : 1, roll = Math.random();
    const free = wide() ? [-1, 1].filter((s) => !on.some((o) => o.mark === s || (o.plan.mark === s && !o.leaving))) : [];
    if (!resident ? !on.some((o) => o.plan.type === 'relieve') : t - residentSince > 26 && roll < 0.3) enter(a, { type: 'relieve', from, to: 0 });
    else if (free.length && roll < 0.72) { const mark = pick(free); enter(a, { type: 'visit', from: Math.random() < 0.7 ? mark : -mark, to: mark * sideMark(), mark }); }
    else enter(a, { type: 'pass', from, to: off(-from) });
  }

  /* ---------- the show ---------- */
  let raf = 0, last = now(), onScreen = true, viewObs = null;
  function frame() {
    raf = requestAnimationFrame(frame);
    const t = now(), raw = t - last, dt = Math.min(0.05, raw);
    last = t;
    guard(t, raw);
    while (cues.length && cues[0].at <= t) cues.shift().fn();
    direct(t);
    const speed = size * 0.42, gap = meetGap();
    for (const a of actors) {
      if (!a.on) continue;
      if (a.state === 'walk') {
        const b = actors.find((o) => o !== a && o.on && o.state !== 'meet' && !a.met.has(o.id) && (o.x - a.x) * a.dir > 0 && Math.abs(o.x - a.x) < gap && !(o.state === 'walk' && o.dir === a.dir));
        if (b && !quiet) meet(a, b);
        else {
          a.x += a.dir * speed * dt;
          if ((a.goal - a.x) * a.dir <= 0) { a.x = a.goal; arrive(a, t); }
        }
      } else if (a.state === 'stand' && a !== resident && (quiet || t > a.until)) leave(a);
      if (a.on) { a.depth += (a.depthTo - a.depth) * Math.min(1, dt * 5); place(a); }
    }
    hero.classList.toggle('bot-hover', actors.some((a) => a.on && a.bot.hovered));
    hero.classList.toggle('bot-asleep', !!resident && resident.bot.asleep);
  }

  // the first on is the bot the page has always had, already in the centre
  measure();
  resident = actors[0]; ready(resident);
  Object.assign(resident, { on: true, state: 'stand', depth: 0, depthTo: 0, plan: { type: 'relieve' }, until: Infinity, lastOn: now() });
  residentSince = now(); place(resident);

  if (!calm) {
    // a click on open ground calls whoever stands nearest
    addEventListener('pointerdown', (e) => {
      if (e.button > 0 || !(e.target instanceof Element) || !hero.contains(e.target) || e.target.closest('a, button, input, textarea, select, label, summary, [role="button"]')) return;
      if (actors.some((a) => a.on && a.bot.hovered)) return;
      measure();
      const x = e.clientX - left;
      const near = actors.filter((a) => a.on && a.state === 'stand' && !a.bot.asleep).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
      if (near) near.bot.call();
    }, { passive: true, signal: signal.signal });
    addEventListener('resize', measure, { passive: true, signal: signal.signal });
    // the show only runs while the hero is on screen and the tab is visible; time away is skipped, so it picks up where it left off
    const sync = () => {
      const run = onScreen && !document.hidden;
      if (run && !raf) {
        const away = now() - last;
        cues.forEach((c) => (c.at += away)); nextEntrance += away; residentSince += away;
        actors.forEach((a) => (a.until += away));
        last = now(); raf = requestAnimationFrame(frame);
      } else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    document.addEventListener('visibilitychange', sync, { signal: signal.signal });
    viewObs = new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; sync(); }, { rootMargin: '120px' });
    viewObs.observe(hero);
    raf = requestAnimationFrame(frame);
    setTimeout(warmUp, 1200);
  }

  return () => {
    signal.abort();
    viewObs?.disconnect();
    cancelAnimationFrame(raf);
    actors.forEach((a) => a.stop?.());
    stage.remove();
    hero.classList.remove('bot-hover', 'bot-asleep');
  };
}
