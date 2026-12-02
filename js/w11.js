/* W11 — client version (2026-12): white base, W6 overall feel.
   TOP = W6 FV over one fixed page wave that reshapes per section (marks .w6m[data-wave]).
   The wave is Striped Waves by default; Theme panel → Wave style → Ribbons (?wave=ribbons) swaps in
   Interference Ribbons with its own per-section poses.
   Concept = W3 sentence rail (sentences light up with scroll). Features = W6 stacked deck with
   ① W1 agent pipeline ② W4 needs board + data integration ③ W1 matching. Data = W1 stats with
   customer voices on hover / focus / tap. Loads after lp.js and feat2.js. */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa, html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (k) => k * k * (3 - 2 * k);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const flat = () => LP.reduced || LP.sp();
  const hdrH = () => parseFloat(getComputedStyle(html).getPropertyValue('--hdr-h')) || 80;
  html.classList.add('w6page', 'w11page');
  if (LP.reduced) html.classList.add('w6-flat');

  /* ---------- the page wave (from W6) ---------- */
  const cv = document.createElement('canvas');
  cv.className = 'w6bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const wave = LP.addWaves(cv, { preset: 2, angle: 0, density: 160, lineWidth: 14, dprCap: 1.25, host: document.body }, 'fv');
  const BASE = StripedWaves.PRESETS[2];
  /* angle: 38 ≈ diagonal, 84 ≈ horizontal, -6 ≈ upright */
  const S = {
    fv:   { angle: 38, zoom: 1.00, posX: 0.10, posY: 0.00, lineWidth: 14, density: 160, falloff: 2.9, waveAmount: 0.197, spread: 0.15, twist: 0.39, waveScale: 2.48, op: 1 },
    /* concept: a low, calm horizon under the sentence rail */
    cIn:  { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.47, lineWidth: 9, density: 120, falloff: 0.9, waveAmount: 0.08, spread: 0.10, twist: 0.39, waveScale: 2.0, op: 0.7 },
    cOut: { angle: 84, zoom: 0.92, posX: 0.00, posY: -0.42, lineWidth: 11, density: 150, falloff: 0.55, waveAmount: 0.12, spread: 0.30, twist: 0.2, waveScale: 1.8, op: 0.85 },
    f1:   { angle: -6, zoom: 1.00, posX: -0.80, posY: 0.00, lineWidth: 16, density: 120, falloff: 1.1, waveAmount: 0.08, spread: 0.06, twist: 0.6, waveScale: 2.6, op: 1 },
    f2:   { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.02, lineWidth: 12, density: 160, falloff: 0.6, waveAmount: 0.36, spread: 0.22, twist: 0.25, waveScale: 3.4, op: 1 },
    f3:   { angle: 58, zoom: 1.05, posX: 0.30, posY: 0.02, lineWidth: 12, density: 160, falloff: 1.4, waveAmount: 0.16, spread: 0.55, twist: 1.0, waveScale: 2.2, op: 1 },
    dIn:  { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.45, lineWidth: 8, density: 140, falloff: 0.25, waveAmount: 0.05, spread: 0.06, twist: 0.2, waveScale: 1.6, op: 0.9 },
    dOut: { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.36, lineWidth: 10, density: 160, falloff: 0.22, waveAmount: 0.07, spread: 0.12, twist: 0.2, waveScale: 1.6, op: 0.9 },
    rest: { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.42, lineWidth: 8, density: 110, falloff: 0.5, waveAmount: 0.10, spread: 0.10, twist: 0.3, waveScale: 2.0, op: 0.35 }
  };
  const KEYS = Object.keys(S.fv);
  const marks = () => qsa('.w6m').filter((m) => S[m.dataset.wave] && !(LP.sp() && m.dataset.sp === '0'));
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;
  const markY = (m) => docTop(m) + (+m.dataset.off || 0);
  const L = { ms: [], vh: innerHeight, hdr: 80, deck: null, px: [], imgs: [] };
  const pxEls = qsa('[data-px]'), imgs = qsa('.oc__img');
  const cards = qsa('.w6card');
  const sents = qsa('.w3c__s'), cflow = qs('.w3c__flow'), concept = qs('.w11c');
  function measure() {
    L.vh = innerHeight; L.hdr = hdrH();
    L.ms = marks().map((m) => ({ y: markY(m), n: m.dataset.wave })).sort((x, y) => x.y - y.y);
    if (cards.length) {
      const deckEl = qs('.w6f__deck'), cs = getComputedStyle(cards[0]);
      const H = cards[0].offsetHeight, M = parseFloat(cs.marginBottom) || 0;
      const first = docTop(deckEl) + (parseFloat(getComputedStyle(deckEl).paddingTop) || 0);
      L.deck = { H, nat: cards.map((_, j) => first + j * (H + M)) };
    }
    L.px = pxEls.map((el) => { const p = el.offsetParent || el.parentElement; return { el, k: +el.dataset.px, c: docTop(p) + p.offsetHeight / 2 }; });
    L.imgs = imgs.map((b) => ({ img: b.querySelector('img'), c: docTop(b) + b.offsetHeight / 2 }));
    dirty = true;
  }
  const memo = new WeakMap();
  const setVar = (el, k, v) => { let m = memo.get(el); if (!m) memo.set(el, (m = {})); if (m[k] !== v) { m[k] = v; el.style.setProperty(k, v); } };
  /* the state at a document y, interpolated between the two marks around it (T = state table) */
  function stateIn(T, K, y) {
    const ms = L.ms;
    if (!ms.length) return { s: T.fv, label: 'fv' };
    if (y <= ms[0].y) return { s: T[ms[0].n], label: ms[0].n };
    for (let i = 0; i < ms.length - 1; i++) {
      const a = ms[i], b = ms[i + 1];
      if (y < b.y) {
        const t = smooth(clamp((y - a.y) / Math.max(1, b.y - a.y))), s = {};
        K.forEach((k) => { s[k] = T[a.n][k] + (T[b.n][k] - T[a.n][k]) * t; });
        return { s, label: `${a.n}>${b.n} ${t.toFixed(2)}` };
      }
    }
    const l = ms[ms.length - 1]; return { s: T[l.n], label: l.n };
  }
  const stateAt = (y) => stateIn(S, KEYS, y);
  const cur = Object.assign({}, S.fv);
  const DENSITY = 0.78;
  function applyWave(s) {
    wave.dyn.angle = s.angle; wave.dyn.zoom = s.zoom;
    wave.dyn.posX = s.posX - BASE.posX; wave.dyn.posY = s.posY - BASE.posY;
    wave.o.lineWidth = s.lineWidth; wave.o.density = Math.round(s.density * DENSITY);
    wave.o.params = { falloff: s.falloff, waveAmount: s.waveAmount, sideSpread: s.spread, twist: s.twist, waveScale: s.waveScale };
    setVar(cv, 'opacity', s.op.toFixed(2));
  }
  function parallax(y) {
    const mid = y + L.vh / 2;
    L.px.forEach((p) => setVar(p.el, 'transform', `translate3d(0, ${(-(p.c - mid) * p.k).toFixed(1)}px, 0)`));
    L.imgs.forEach((p) => setVar(p.img, '--py', (-(p.c - mid) * 0.08).toFixed(1) + 'px'));
  }

  /* ---------- concept (W3): each sentence lights up as it reaches the reading line ---------- */
  function conceptScroll() {
    if (!cflow) return;
    if (LP.reduced) { sents.forEach((el) => { setVar(el, '--k', '1'); el.classList.add('is-on'); }); setVar(cflow, '--cp', '1'); return; }
    const vh = innerHeight;
    sents.forEach((el) => {
      const r = el.getBoundingClientRect(), c = r.top + r.height / 2;
      const k = clamp((vh * 0.78 - c) / (vh * 0.24));
      setVar(el, '--k', k.toFixed(3)); el.classList.toggle('is-on', k > 0.6);
    });
    const fr = cflow.getBoundingClientRect();
    setVar(cflow, '--cp', clamp((vh * 0.62 - fr.top) / fr.height).toFixed(3));
  }
  if (LP.reduced && concept) concept.classList.add('is-flat');

  /* ---------- feature deck (W6): earlier cards shrink and dim as the next covers them ---------- */
  function deck(y) {
    if (flat() || !L.deck) { cards.forEach((c) => { setVar(c, '--q', '0'); setVar(c, '--e', '1'); }); return; }
    const { H, nat } = L.deck, h = L.hdr, vh = L.vh;
    const stick = (j) => h + 28 + j * 20;
    const topOf = (j) => Math.max(stick(j), nat[j] - y);
    cards.forEach((c, i) => {
      let q = 0;
      for (let j = i + 1; j < cards.length; j++) {
        const start = stick(j) + H;
        q += clamp((start - topOf(j)) / (start - stick(j))) * (j === i + 1 ? 1 : 0.6);
      }
      setVar(c, '--q', q.toFixed(3));
      setVar(c, '--e', clamp((vh - topOf(i)) / (vh * 0.9)).toFixed(3));
    });
  }

  /* ---------- smooth wheel (W6) ---------- */
  const SS = { on: !LP.reduced && matchMedia('(pointer: fine)').matches, target: scrollY, cur: scrollY, moving: false };
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  if (SS.on) {
    html.classList.add('w6-smooth');
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('[data-native-scroll], textarea, select')) return;
      const px = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      if (Math.abs(px) < 12 && e.deltaMode === 0 && !SS.moving) return;
      e.preventDefault();
      if (!SS.moving) SS.target = SS.cur = scrollY;
      SS.target = clamp(SS.target + px, 0, maxY());
      SS.moving = true;
    }, { passive: false });
    addEventListener('scroll', () => { if (!SS.moving) SS.target = SS.cur = scrollY; }, { passive: true });
    addEventListener('pointerdown', () => { SS.moving = false; }, { passive: true });
  }
  LP.w6SS = SS;
  function stepScroll(dt) {
    if (!SS.moving) return;
    SS.cur += (SS.target - SS.cur) * (1 - Math.exp(-dt * 9));
    if (Math.abs(SS.target - SS.cur) < 0.4) { SS.cur = SS.target; SS.moving = false; }
    scrollTo(0, SS.cur);
  }

  /* ---------- optional ribbon page wave: Theme panel → Wave style: Ribbons (?wave=ribbons) ----------
     Interference Ribbons (js/interference-ribbons.js) with its own pose per section; the same marks drive it. */
  const R = {
    fv:   { angle: 28, posX: 0.04, posY: -0.04, amplitude: 0.34, ribbonWidth: 0.27, twist: 1.3, waveLength: 1.25, wires: 96, glow: 0.5, op: 1 },
    cIn:  { angle: -3, posX: 0.00, posY: -0.42, amplitude: 0.12, ribbonWidth: 0.15, twist: 1.0, waveLength: 1.6, wires: 72, glow: 0.4, op: 0.8 },
    cOut: { angle: -2, posX: 0.00, posY: -0.37, amplitude: 0.16, ribbonWidth: 0.20, twist: 1.3, waveLength: 1.4, wires: 84, glow: 0.45, op: 0.85 },
    f1:   { angle: 92, posX: -0.64, posY: 0.00, amplitude: 0.12, ribbonWidth: 0.20, twist: 1.6, waveLength: 1.0, wires: 88, glow: 0.5, op: 1 },
    f2:   { angle: 4, posX: 0.00, posY: -0.04, amplitude: 0.30, ribbonWidth: 0.30, twist: 1.8, waveLength: 1.1, wires: 100, glow: 0.5, op: 1 },
    f3:   { angle: 58, posX: 0.46, posY: 0.00, amplitude: 0.24, ribbonWidth: 0.26, twist: 1.4, waveLength: 1.0, wires: 96, glow: 0.5, op: 1 },
    dIn:  { angle: -2, posX: 0.00, posY: -0.43, amplitude: 0.10, ribbonWidth: 0.16, twist: 1.1, waveLength: 1.6, wires: 72, glow: 0.4, op: 0.9 },
    dOut: { angle: -2, posX: 0.00, posY: -0.36, amplitude: 0.14, ribbonWidth: 0.20, twist: 1.3, waveLength: 1.4, wires: 84, glow: 0.45, op: 0.9 },
    rest: { angle: -2, posX: 0.00, posY: -0.44, amplitude: 0.10, ribbonWidth: 0.14, twist: 1.0, waveLength: 1.6, wires: 64, glow: 0.35, op: 0.35 }
  };
  const RK = Object.keys(R.fv);
  const stateAtR = (y) => stateIn(R, RK, y);
  const curR = Object.assign({}, R.fv);
  let rib = null, rcv = null, style = 'striped';
  function ensureRibbons() {
    if (rib || !window.InterferenceRibbons) return;
    rcv = document.createElement('canvas'); rcv.className = 'w6bg w11rib'; rcv.setAttribute('aria-hidden', 'true'); rcv.style.display = 'none';
    document.body.prepend(rcv);
    rib = LP.addWaves(rcv, Object.assign({ renderer: 'ribbons', host: document.body, clickPulse: false, lineWidth: 1.4, curl: 0.3, depth: 0.7, stripes: 1.8, speed: 0.55, spin: 0.3, dprCap: 1.5 }, R.fv), 'fv');
  }
  function applyRibbon(s) {
    if (!rib) return;
    const o = rib.o;
    o.angle = s.angle; o.posX = s.posX; o.posY = s.posY; o.amplitude = s.amplitude; o.ribbonWidth = s.ribbonWidth;
    o.twist = s.twist; o.waveLength = s.waveLength; o.wires = Math.round(s.wires); o.glow = s.glow;
    setVar(rcv, 'opacity', s.op.toFixed(2));
  }
  function setStyle(next) {
    style = next === 'ribbons' && window.InterferenceRibbons ? 'ribbons' : 'striped';
    if (style === 'ribbons') ensureRibbons();
    cv.style.display = style === 'striped' ? '' : 'none';
    if (rcv) rcv.style.display = style === 'ribbons' ? '' : 'none';
    html.dataset.waveStyle = style;
    /* jump to the pose of the current section, so a switch mid-page doesn't fly in from the FV pose */
    const y = scrollY + L.vh * 0.5;
    if (style === 'ribbons') { Object.assign(curR, stateAtR(y).s); applyRibbon(curR); rib.render(performance.now(), true); }
    else { Object.assign(cur, stateAt(y).s); applyWave(cur); wave.render(performance.now(), true); }
  }
  document.addEventListener('lp:theme', (e) => { const w = e.detail && e.detail.wave; if (w && w !== style) setStyle(w); });

  /* ---------- frame loop ---------- */
  let label = '', lastY = -1, dirty = true, prevT = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - prevT) / 1000); prevT = t;
    stepScroll(dt);
    const y = scrollY, kk = 1 - Math.exp(-dt * 5.5);
    let st;
    if (style === 'ribbons') {
      st = stateAtR(y + L.vh * 0.5);
      let settling = false;
      RK.forEach((k) => { const d = st.s[k] - curR[k]; if (Math.abs(d) > 1e-4) settling = true; curR[k] += d * kk; });
      if (settling) applyRibbon(curR);
    } else {
      st = stateAt(y + L.vh * 0.5);
      let settling = false;
      KEYS.forEach((k) => { const d = st.s[k] - cur[k]; if (Math.abs(d) > 1e-4) settling = true; cur[k] += d * kk; });
      if (settling) applyWave(cur);
    }
    if (st.label !== label) { label = st.label; html.dataset.wave = label; }
    if (y !== lastY || dirty) { lastY = y; dirty = false; conceptScroll(); deck(y); parallax(y); }
    requestAnimationFrame(frame);
  }
  function still() {
    measure();
    if (style === 'ribbons' && rib) { Object.assign(curR, R.fv); applyRibbon(curR); rib.render(performance.now(), true); }
    else { Object.assign(cur, S.fv); applyWave(cur); wave.render(performance.now(), true); }
    conceptScroll(); deck(scrollY);
  }
  let mq = 0; const remeasure = () => { cancelAnimationFrame(mq); mq = requestAnimationFrame(measure); };
  addEventListener('resize', remeasure); addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  measure();
  setStyle((LP.wvState && LP.wvState.wave) || 'striped');
  if (LP.reduced) { still(); addEventListener('resize', still); } else requestAnimationFrame(frame);
  cards.forEach((c) => LP.borderGlow(c, { sweepOnView: true, pad: 44 }));

  /* =========================================================
     ② needs board (W4) + data integration: the interview is read, needs drop into columns,
     then the five data sources join one by one
     ========================================================= */
  const on = (el, v = true) => el && el.classList.toggle('is-on', v);
  function board(root) {
    const bubbles = qsa('.w4bub', root), marks = qsa('.w4bub mark', root), ncs = qsa('.w4nc', root), cols = qsa('.w4col', root);
    const srcs = qsa('.w11src li', root), srcN = qs('.w11src__h em', root), strip = qs('.w11src', root);
    const count = () => cols.forEach((c) => { const n = qsa('.w4nc.is-on', c).length; qs('.w4col__h em', c).textContent = n; c.classList.toggle('has', n > 0); });
    const srcCount = () => { srcN.textContent = qsa('.w11src li.is-on', root).length + ' / 5'; };
    const drop = (n) => { on(ncs[n]); count(); };
    const reset = () => { bubbles.forEach((b) => on(b, false)); marks.forEach((m) => on(m, false)); ncs.forEach((c) => on(c, false)); srcs.forEach((s) => on(s, false)); strip.classList.remove('is-done'); count(); srcCount(); };
    const finish = () => { bubbles.forEach((b) => on(b)); marks.forEach((m) => on(m)); ncs.forEach((c) => on(c)); srcs.forEach((s) => on(s)); strip.classList.add('is-done'); count(); srcCount(); };
    ncs.forEach((c) => {
      const m = () => qs(`mark[data-k="${c.dataset.k}"]`, root);
      c.addEventListener('pointerenter', () => { c.classList.add('is-hl'); m().classList.add('is-hl'); });
      c.addEventListener('pointerleave', () => { c.classList.remove('is-hl'); m().classList.remove('is-hl'); });
    });
    if (LP.reduced) { finish(); return; }
    let vis = false, gen = 0;
    const until = async () => { while (!vis) await sleep(250); };
    async function run() {
      const g = ++gen;
      while (g === gen) {
        reset(); await sleep(500);
        /* the interview: 求職者面談 joins first, the rest follow after the board fills */
        const seq = [[0, () => on(bubbles[0])], [700, () => { on(srcs[1]); srcCount(); }], [500, () => on(bubbles[1])], [800, () => on(marks[0])], [450, () => drop(0)],
          [600, () => on(marks[1])], [450, () => drop(1)], [450, () => drop(2)],
          [700, () => on(bubbles[2])], [800, () => on(marks[2])], [450, () => drop(3)], [450, () => drop(4)],
          [700, () => { on(srcs[2]); srcCount(); }], [420, () => { on(srcs[0]); srcCount(); }], [420, () => { on(srcs[3]); srcCount(); }], [420, () => { on(srcs[4]); srcCount(); }],
          [500, () => strip.classList.add('is-done')]];
        for (const [ms, fn] of seq) { await until(); await sleep(ms); if (g !== gen) return; fn(); }
        await sleep(4200);
      }
    }
    let started = false;
    LP.onVisible(root, (v) => { vis = v; if (v && !started) { started = true; run(); } });
  }
  qsa('[data-w4v="board"]').forEach(board);

  /* =========================================================
     Data: a customer voice appears on hover / keyboard focus / tap
     ========================================================= */
  const stats = qsa('.w11v');
  stats.forEach((s) => {
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') s.classList.add('is-voice'); });
    s.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') s.classList.remove('is-voice'); });
    s.addEventListener('focus', () => s.classList.add('is-voice'));
    s.addEventListener('blur', () => s.classList.remove('is-voice'));
    s.addEventListener('click', (e) => { if (e.pointerType !== 'mouse') { const v = !s.classList.contains('is-voice'); stats.forEach((o) => o.classList.remove('is-voice')); s.classList.toggle('is-voice', v); } });
  });
  /* stats reveal (W1 behaviour: the accent line draws in) */
  stats.forEach((s) => { if (LP.reduced) s.classList.add('is-in'); else LP.onVisible(s, (v) => { if (v) s.classList.add('is-in'); }, { threshold: 0.3 }); });
})();
