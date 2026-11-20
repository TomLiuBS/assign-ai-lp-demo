/* W4 Bands — concept Ribbon Type (satin ribbons), tabbed feature showcase, data cards with satin mini ribbons.
   Tab visuals: 01 component factory / 02 needs board / 03 career timeline.
   Loads after lp.js / feat2.js (uses LP.qs, LP.qsa, LP.onVisible, LP.reduced, LP.borderGlow). */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduced = LP.reduced;

  /* ---------- Concept: Ribbon Type (js/ribbon-type.js) — two satin ribbons that interweave ---------- */
  const rtCv = qs('.w4rt');
  if (rtCv && window.RibbonType) {
    const host = qs('.w4c__bands'), spNow = () => innerWidth <= 960;
    const X = { t: ' × ', w: 300, a: 0.6 }, SL = { slash: true };
    const rt = new RibbonType(rtCv, {
      host,
      ribbons: [
        { text: ['PEOPLE', X, 'TECHNOLOGY', SL, '人', X, '技術', SL], ribbon: 'var(--acc)', color: 'var(--on-acc)', dir: 1 },
        { text: ['人の価値を高めるAI活用', SL, 'ASSIGN AI', SL], ribbon: 'var(--rt-b)', color: 'var(--rt-bt)', dir: -1 }
      ],
      ribbonWidth: () => (spNow() ? 54 : 86), gap: spNow() ? 70 : 104, amplitude: spNow() ? 32 : 54, offsetY: spNow() ? -4 : -10, frequency: spNow() ? 0.8 : 1.05,
      depth: 120, twist: 0.12, twistSpeed: 0.1, speed: 70, flow: 0.32, tilt: -6, perspective: 32,
      shading: 0.6, sheen: 0.45, hoverSpeed: 0.3, autoTwist: 7, textScale: 0.5, letterSpacing: 0.06
    });
    document.addEventListener('lp:theme', () => rt.setColors());
    LP.w4Ribbon = rt;
  }

  /* ---------- Data: a small satin ribbon twisting along the foot of each card (canvas 2D) ---------- */
  const rgbOf = (el, v) => { const p = document.createElement('i'); p.style.cssText = 'position:absolute;visibility:hidden;color:' + v; el.appendChild(p);
    const c = getComputedStyle(p).color; p.remove(); const m = (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    return /^color\(srgb/.test(c) ? m.slice(0, 3).map((x) => Math.round(x * 255)) : m.slice(0, 3); };
  const minis = qsa('.w4card').map((card, i) => {
    const cv = qs('.w4card__rib', card); if (!cv) return null;
    const m = { card, cv, ctx: cv.getContext('2d'), ph: i * 1.7, tw: i * 2.3, boost: 0, hov: 0 };
    card.addEventListener('pointerenter', () => { m.hov = 1; kickMini(); });
    card.addEventListener('pointerleave', () => { m.hov = 0; });
    return m;
  }).filter(Boolean);
  function miniColors() { minis.forEach((m) => { const fill = m.card.classList.contains('w4card--fill');
    m.col = rgbOf(m.card, fill ? 'var(--on-acc)' : 'var(--acc)'); m.fill = fill; }); }
  /* one polygon per front/back run (split where the ribbon is edge-on), shaded by a horizontal gradient: no seams */
  function drawMini(m) {
    const cv = m.cv, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = m.ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const N = 96, hw = Math.min(26, H * 0.16), cy = H * 0.56, A = H * 0.2, k = (Math.PI * 2 * 0.85) / W, kt = (Math.PI * 2 * 1.15) / W;
    const [r, gg, b] = m.col, base = m.fill ? 0.2 : 0.14, top = m.fill ? 0.46 : 0.5, shine = m.fill ? 0.35 : 0.55;
    const S = []; for (let j = 0; j <= N; j++) { const x = -4 + ((W + 8) * j) / N; S.push({ x, y: cy + A * Math.sin(x * k + m.ph), c: Math.cos(x * kt + m.tw) }); }
    const runs = []; let cur = [S[0]];
    for (let j = 1; j <= N; j++) {
      const p = S[j - 1], q = S[j];
      if ((p.c >= 0) !== (q.c >= 0)) { const t = p.c / (p.c - q.c), z = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, c: 0 }; cur.push(z); runs.push(cur); cur = [z]; }
      cur.push(q);
    }
    runs.push(cur);
    const shade = (c, front) => { const ac = Math.abs(c), sh = front ? Math.pow(Math.max(0, Math.cos(Math.acos(Math.min(1, ac)) - 0.5)), 20) : 0;
      const a = (front ? base + (top - base) * ac : base * 0.75) * (0.55 + 0.45 * ac) + sh * 0.12;
      const w = sh * shine; return `rgba(${Math.round(r + (255 - r) * w)},${Math.round(gg + (255 - gg) * w)},${Math.round(b + (255 - b) * w)},${a.toFixed(3)})`; };
    runs.forEach((run) => {
      if (run.length < 2) return;
      const front = run[Math.floor(run.length / 2)].c >= 0, x0 = run[0].x, x1 = run[run.length - 1].x; if (x1 - x0 < 0.5) return;
      g.beginPath();
      run.forEach((p, i) => (i ? g.lineTo(p.x, p.y - hw * p.c) : g.moveTo(p.x, p.y - hw * p.c)));
      for (let i = run.length - 1; i >= 0; i--) g.lineTo(run[i].x, run[i].y + hw * run[i].c);
      g.closePath();
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      run.forEach((p) => gr.addColorStop(Math.min(1, Math.max(0, (p.x - x0) / (x1 - x0))), shade(p.c, front)));
      g.fillStyle = gr; g.fill();
    });
  }
  let miniOn = false, miniRun = false, miniLast = 0;
  function miniLoop(t) {
    if (!miniOn) { miniRun = false; return; }
    const dt = miniLast ? Math.min(0.05, (t - miniLast) / 1000) : 0; miniLast = t;
    minis.forEach((m) => { m.boost += (m.hov - m.boost) * (1 - Math.exp(-dt * 4)); m.ph += dt * (0.5 + m.boost * 0.6); m.tw -= dt * (0.7 + m.boost * 2.2); drawMini(m); });
    requestAnimationFrame(miniLoop);
  }
  function kickMini() { if (miniOn && !miniRun && !reduced) { miniRun = true; miniLast = 0; requestAnimationFrame(miniLoop); } }
  if (minis.length) {
    miniColors(); minis.forEach(drawMini);
    addEventListener('resize', () => minis.forEach(drawMini));
    document.addEventListener('lp:theme', () => { miniColors(); minis.forEach(drawMini); });
    LP.onVisible(qs('.w4d'), (v) => { miniOn = v; kickMini(); }, { threshold: 0 });
  }

  /* ---------- demo wrapper: start / stop / finished frame ---------- */
  function demo(run, finish) {
    let gen = 0;
    return { start() { const g = ++gen; run(() => g !== gen); }, stop() { gen++; }, finish() { gen++; finish(); } };
  }
  const on = (el, v = true) => el && el.classList.toggle('is-on', v);

  /* 01 component factory: tokens flow into a job card that assembles itself */
  function factoryDemo(root) {
    const toks = qsa('.w4tk', root), lines = qsa('.w4fc__ln', root), card = qs('.w4jc', root);
    const P = (k) => qs(`[data-p="${k}"]`, root), T = (k) => qs(`.w4tk[data-t="${k}"]`, root), Ln = (k) => qs(`.w4fc__ln[data-t="${k}"]`, root);
    const parts = ['logo', 'title', 'meta', 'chips', 'btn', 'stamp', 'code'].map(P);
    const reset = () => { toks.forEach((t) => on(t, false)); lines.forEach((l) => on(l, false)); on(card, false); parts.forEach((p) => on(p, false)); card.classList.remove('is-pad'); };
    const finish = () => { toks.forEach((t) => on(t)); lines.forEach((l) => on(l)); on(card); parts.forEach((p) => on(p)); };
    // hover a token → highlight where it lands on the card
    toks.forEach((t) => {
      const k = t.dataset.t;
      const targets = () => [card, ...qsa('[data-tk]', root)].filter((el) => (el.dataset.tk || '').split(' ').includes(k));
      t.addEventListener('pointerenter', () => { t.classList.add('is-hl'); Ln(k).classList.add('is-hl'); targets().forEach((el) => el.classList.add('is-hl')); if (k === 'space') card.classList.add('is-pad'); });
      t.addEventListener('pointerleave', () => { t.classList.remove('is-hl'); Ln(k).classList.remove('is-hl'); targets().forEach((el) => el.classList.remove('is-hl')); card.classList.remove('is-pad'); });
    });
    const steps = [
      [0, () => toks.forEach((t, i) => setTimeout(() => on(t), i * 120))],
      [700, () => on(Ln('radius'))], [350, () => on(card)],
      [450, () => on(Ln('color'))], [300, () => on(P('logo'))],
      [400, () => on(Ln('type'))], [300, () => on(P('title'))], [250, () => on(P('meta'))],
      [400, () => { on(Ln('space')); card.classList.add('is-pad'); }], [300, () => on(P('chips'))], [500, () => card.classList.remove('is-pad')],
      [200, () => on(P('btn'))],
      [600, () => on(P('code'))], [450, () => on(P('stamp'))]
    ];
    return demo(async (dead) => {
      while (true) {
        reset(); await sleep(400); if (dead()) return;
        for (const [ms, fn] of steps) { await sleep(ms); if (dead()) return; fn(); }
        await sleep(3800); if (dead()) return;
      }
    }, finish);
  }

  /* 02 needs board: phrases in the conversation drop into a three-column board */
  function boardDemo(root) {
    const bubbles = qsa('.w4bub', root), marks = qsa('.w4bub mark', root), cards = qsa('.w4nc', root), cols = qsa('.w4col', root);
    const count = () => cols.forEach((c) => { const n = qsa('.w4nc.is-on', c).length; qs('.w4col__h em', c).textContent = n; c.classList.toggle('has', n > 0); });
    const drop = (n) => { on(cards[n]); count(); };
    const reset = () => { bubbles.forEach((b) => on(b, false)); marks.forEach((m) => on(m, false)); cards.forEach((c) => on(c, false)); count(); };
    const finish = () => { bubbles.forEach((b) => on(b)); marks.forEach((m) => on(m)); cards.forEach((c) => on(c)); count(); };
    // hover a card → its source phrase
    cards.forEach((c) => {
      const m = () => qs(`mark[data-k="${c.dataset.k}"]`, root);
      c.addEventListener('pointerenter', () => { c.classList.add('is-hl'); m().classList.add('is-hl'); });
      c.addEventListener('pointerleave', () => { c.classList.remove('is-hl'); m().classList.remove('is-hl'); });
    });
    return demo(async (dead) => {
      while (true) {
        reset(); await sleep(500); if (dead()) return;
        const seq = [[0, () => on(bubbles[0])], [900, () => on(bubbles[1])], [800, () => on(marks[0])], [450, () => drop(0)],
          [600, () => on(marks[1])], [450, () => drop(1)], [450, () => drop(2)],
          [700, () => on(bubbles[2])], [800, () => on(marks[2])], [450, () => drop(3)], [450, () => drop(4)]];
        for (const [ms, fn] of seq) { await sleep(ms); if (dead()) return; fn(); }
        await sleep(4000); if (dead()) return;
      }
    }, finish);
  }

  /* 03 career timeline: AI pins proposals at the milestones they fit */
  function timelineDemo(root) {
    const line = qs('.w4tl__line', root), ms = qsa('.w4ms', root), pins = qsa('.w4tl__pin', root), jobs = qsa('.w4job', root);
    const BEST = 1;
    const reset = () => { on(line, false); ms.forEach((m) => on(m, false)); pins.forEach((p) => { on(p, false); p.classList.remove('is-top'); }); jobs.forEach((j) => { on(j, false); j.classList.remove('is-top'); j.style.setProperty('--fit', 0); }); root.classList.remove('is-scan'); };
    const pin = (j) => { on(pins[j]); on(jobs[j]); jobs[j].style.setProperty('--fit', jobs[j].dataset.fit); };
    const best = () => { jobs[BEST].classList.add('is-top'); pins[BEST].classList.add('is-top'); };
    const finish = () => { on(line); ms.forEach((m) => on(m)); jobs.forEach((_, j) => pin(j)); best(); };
    // hover a milestone → focus its proposal
    ms.forEach((m) => {
      const j = jobs.find((x) => x.dataset.m === m.dataset.m);
      m.addEventListener('pointerenter', () => { m.classList.add('is-hl'); if (j) { root.classList.add('is-focus'); j.classList.add('is-focus'); } });
      m.addEventListener('pointerleave', () => { m.classList.remove('is-hl'); root.classList.remove('is-focus'); if (j) j.classList.remove('is-focus'); });
    });
    return demo(async (dead) => {
      while (true) {
        reset(); await sleep(400); if (dead()) return;
        on(line); for (let i = 0; i < ms.length; i++) { await sleep(260); if (dead()) return; on(ms[i]); }
        await sleep(300); if (dead()) return;
        root.classList.remove('is-scan'); void root.offsetWidth; root.classList.add('is-scan');
        for (let j = 0; j < jobs.length; j++) { await sleep(520); if (dead()) return; pin(j); }
        await sleep(900); if (dead()) return; best();
        await sleep(4200); if (dead()) return;
      }
    }, finish);
  }

  /* ---------- Features: tabbed showcase ---------- */
  const sec = qs('.w4f');
  if (sec) {
    const tabs = qsa('.w4tab', sec), panes = qsa('.w4pane', sec), panel = qs('.w4panel', sec);
    const demos = [factoryDemo(qs('[data-w4v="factory"]', sec)), boardDemo(qs('[data-w4v="board"]', sec)), timelineDemo(qs('[data-w4v="timeline"]', sec))];
    const DUR = 10000;
    let idx = 0, elapsed = 0, hover = false, vis = false, running = false, last = 0;
    function select(k) {
      idx = k; elapsed = 0;
      tabs.forEach((t, j) => { t.classList.toggle('is-on', j === k); t.setAttribute('aria-selected', j === k ? 'true' : 'false'); t.style.setProperty('--p', 0); });
      panes.forEach((p, j) => p.classList.toggle('is-on', j === k));
      demos.forEach((d, j) => (j === k && vis ? d.start() : d.stop()));
    }
    function loop(t) {
      if (!vis) { running = false; return; }
      const dt = last ? Math.min(100, t - last) : 0; last = t;
      if (!hover) elapsed += dt;
      tabs[idx].style.setProperty('--p', Math.min(1, elapsed / DUR).toFixed(4));
      if (elapsed >= DUR) select((idx + 1) % tabs.length);
      requestAnimationFrame(loop);
    }
    tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
    panel.addEventListener('pointerenter', () => { hover = true; });
    panel.addEventListener('pointerleave', () => { hover = false; });
    // FV feature cards: open that tab, then bring the whole showcase into view
    qsa('[data-go]').forEach((b) => b.addEventListener('click', () => {
      select(+b.dataset.go);
      setTimeout(() => sec.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), 0);
    }));
    if (reduced) {
      const q = Math.max(0, Math.min(2, +(new URLSearchParams(location.search).get('w4tab') || 0)));  // ?w4tab=1 shows tab 02 (review / Figma import)
      select(q); tabs[q].style.setProperty('--p', 1);
      demos.forEach((d) => d.finish());
    } else {
      LP.onVisible(panel, (v) => {
        vis = v;
        if (v) { demos[idx].start(); if (!running) { running = true; last = 0; requestAnimationFrame(loop); } }
        else demos.forEach((d) => d.stop());
      }, { threshold: 0.25 });
    }
    LP.borderGlow(panel, { sweepOnView: true, pad: 44 });
  }

  /* ---------- Data cards ---------- */
  qsa('.w4card').forEach((c) => LP.borderGlow(c, { sweepOnView: true }));
})();
