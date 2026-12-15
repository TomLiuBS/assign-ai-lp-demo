/* W11 — client version (2026-12): white base, W6 overall feel.
   TOP = W6 FV over one fixed page wave that reshapes per section (marks .w6m[data-wave]).
   The page wave is Interference Ribbons, with its own pose per section.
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

  /* ---------- the page wave: Interference Ribbons (js/interference-ribbons.js) ----------
     One fixed ribbon behind the whole page; each mark (.w6m[data-wave]) pins a pose, and the pose is
     interpolated between marks as the viewport centre moves (eased frame by frame). */
  const cv = document.createElement('canvas');
  cv.className = 'w6bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  /* poses (height units, y up): fv diagonal · concept / data low horizon · ① upright left · ② horizontal band · ③ diagonal right */
  const S = {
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
  /* 2026-12-15: the ribbon belongs to the FV only. It fades out as the FV scrolls away (fv → cIn) and stays off
     for the rest of the page; the section poses above are kept so it can come back by restoring their op. */
  Object.keys(S).forEach((k) => { if (k !== 'fv') S[k].op = 0; });
  const KEYS = Object.keys(S.fv);
  const wave = LP.addWaves(cv, Object.assign({ host: document.body, clickPulse: false, hoverReach: 0.12, hoverStrength: 1.5, tapPulse: true, lineWidth: 1.4, curl: 0.3, depth: 0.7, stripes: 1.8, speed: 0.55, spin: 0.3, dprCap: 1.5 }, S.fv), 'fv');
  const marks = () => qsa('.w6m').filter((m) => S[m.dataset.wave] && !(LP.sp() && m.dataset.sp === '0'));
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;
  const markY = (m) => docTop(m) + (+m.dataset.off || 0);
  const L = { ms: [], vh: innerHeight, hdr: 80, deck: null, px: [], imgs: [] };
  const G = { base: null, t: -1 };   /* page ground fade (see ground()) */
  const pxEls = qsa('[data-px]'), imgs = qsa('.oc__img');
  const cards = qsa('.w6card');
  const sents = qsa('.w3c__s'), cflow = qs('.w3c__flow'), concept = qs('.w11c');
  function measure() {
    html.classList.add('tx-measure');   /* scroll-transition versions (w11-tx.js) move whole sections: measure the plain layout */
    L.vh = innerHeight; L.hdr = hdrH();
    L.ms = marks().map((m) => ({ y: markY(m), n: m.dataset.wave })).sort((x, y) => x.y - y.y);
    if (cards.length) {
      const deckEl = qs('.w6f__deck'), cs = getComputedStyle(cards[0]);
      /* card gap: margins collapse, so it is the larger of 01's bottom and 02's top margin (W11 desktop uses margin-top) */
      const H = cards[0].offsetHeight, M = Math.max(parseFloat(cs.marginBottom) || 0, cards[1] ? parseFloat(getComputedStyle(cards[1]).marginTop) || 0 : 0);
      const first = docTop(deckEl) + (parseFloat(getComputedStyle(deckEl).paddingTop) || 0);
      L.deck = { H, nat: cards.map((_, j) => first + j * (H + M)) };
    }
    L.px = pxEls.map((el) => { const p = el.offsetParent || el.parentElement; return { el, k: +el.dataset.px, c: docTop(p) + p.offsetHeight / 2 }; });
    L.imgs = imgs.map((b) => ({ img: b.querySelector('img'), c: docTop(b) + b.offsetHeight / 2 }));
    const news = qs('#news'); L.g1 = news ? Math.max(1, docTop(news) - L.vh * 0.7) : 1;   /* white once お知らせ is ~30% into view */
    html.classList.remove('tx-measure');
    G.t = -1; dirty = true;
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
  function applyWave(s) {
    const o = wave.o;
    o.angle = s.angle; o.posX = s.posX; o.posY = s.posY; o.amplitude = s.amplitude; o.ribbonWidth = s.ribbonWidth;
    o.twist = s.twist; o.waveLength = s.waveLength; o.wires = Math.round(s.wires); o.glow = s.glow;
    setVar(cv, 'opacity', s.op.toFixed(2));
    /* faded out: take the canvas out so its IntersectionObserver stops the render loop (the body shows the same ground) */
    setVar(cv, 'display', s.op < 0.005 ? 'none' : '');
  }
  function parallax(y) {
    const mid = y + L.vh / 2;
    L.px.forEach((p) => setVar(p.el, 'transform', `translate3d(0, ${(-(p.c - mid) * p.k).toFixed(1)}px, 0)`));
    L.imgs.forEach((p) => setVar(p.img, '--py', (-(p.c - mid) * 0.08).toFixed(1) + 'px'));
  }

  /* ---------- ground: the light theme tint fades to white on the way down, white from お知らせ ----------
     The page wave is an opaque fixed canvas that clears to the ground colour, so both its clear colour and --wv-bg
     (body, scrims, card dimmers) follow. Dark mode keeps its ground. */
  function groundBase() {
    const h = LP.pal().bg;
    G.base = html.classList.contains('mode-light') ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : null; G.t = -1;
  }
  function ground(y) {
    if (!G.base) return;
    const t = clamp(y / (L.g1 || 1));
    if (Math.abs(t - G.t) < 0.002) return; G.t = t;
    const c = G.base.map((v) => Math.round(v + (255 - v) * t));
    html.style.setProperty('--wv-bg', '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''));
    wave.bg = c.map((v) => v / 255);
    if (LP.reduced) wave.render(performance.now(), true);
  }
  document.addEventListener('lp:theme', () => { groundBase(); ground(scrollY); });
  groundBase();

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

  /* ---------- frame loop ---------- */
  let label = '', lastY = -1, dirty = true, prevT = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - prevT) / 1000); prevT = t;
    stepScroll(dt);
    const y = scrollY, kk = 1 - Math.exp(-dt * 5.5);
    const st = stateAt(y + L.vh * 0.5);
    let settling = false;
    KEYS.forEach((k) => { const d = st.s[k] - cur[k]; if (Math.abs(d) > 1e-4) settling = true; cur[k] += d * kk; });
    if (settling) applyWave(cur);
    if (st.label !== label) { label = st.label; html.dataset.wave = label; }
    if (y !== lastY || dirty) { lastY = y; dirty = false; conceptScroll(); deck(y); parallax(y); ground(y); }
    requestAnimationFrame(frame);
  }
  function still() { measure(); Object.assign(cur, S.fv); applyWave(cur); wave.render(performance.now(), true); conceptScroll(); deck(scrollY); ground(scrollY); }
  let mq = 0; const remeasure = () => { cancelAnimationFrame(mq); mq = requestAnimationFrame(measure); };
  addEventListener('resize', remeasure); addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  measure();
  /* ?static (full-page stills): the wave takes each section's pose at the current scroll, without animating */
  const stillPose = () => { if (html.classList.contains('is-static')) { applyWave(stateAt(scrollY + L.vh * 0.5).s); wave.render(performance.now(), true); } };
  if (LP.reduced) { still(); addEventListener('resize', still); addEventListener('scroll', () => { ground(scrollY); stillPose(); }, { passive: true }); } else requestAnimationFrame(frame);
  cards.forEach((c) => LP.borderGlow(c, { sweepOnView: true, pad: 44 }));

  /* =========================================================
     ② needs board (W4) + data integration: the interview is read, needs drop into columns,
     then the five data sources join one by one
     ========================================================= */
  const on = (el, v = true) => el && el.classList.toggle('is-on', v);
  /* the 面談音声 pill: a small waveform (agent question · pause · two answers) whose played part fills in the theme
     colour while the chat bubbles appear; the time counts up to 04:30 and 解析中 turns 解析済 when the data joins */
  function audioWave(pill) {
    const none = { play() {}, stop() {} };
    if (!pill) return none;
    const N = 28, segs = [[0, 0.27], [0.33, 0.66], [0.72, 1]], LEN = 270, DUR = 6000;
    let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const hs = Array.from({ length: N }, (_, i) => {
      const x = (i + 0.5) / N, sg = segs.find(([a, b]) => x >= a && x <= b);
      return sg ? 3 + (3 + rnd() * 8) * (0.4 + 0.6 * Math.sin(Math.PI * (x - sg[0]) / (sg[1] - sg[0]))) : 1.5;
    });
    const W = N * 3 - 1, svg = `<svg viewBox="0 0 ${W} 14" width="${W}" height="14" aria-hidden="true">${hs.map((h, i) => `<rect x="${i * 3}" y="${((14 - h) / 2).toFixed(2)}" width="2" height="${h.toFixed(2)}" rx="1"/>`).join('')}</svg>`;
    const el = document.createElement('span'); el.className = 'w11wave';
    el.innerHTML = `${svg}<span class="w11wave__on">${svg}</span><i class="w11wave__head"></i>`;
    const eq = qs('.eq', pill); if (eq) eq.remove();
    qs('b', pill).after(el);
    const time = qs('.w4rd__time', pill), st = qs('em', pill);
    const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    const set = (p) => { el.style.setProperty('--p', p.toFixed(4)); time.textContent = fmt(p * LEN); };
    let run = 0;
    const api = {
      play(visible, alive) {
        const id = ++run; let t = 0, last = performance.now();
        st.textContent = '解析中'; el.classList.add('is-live');
        const tick = (now) => {
          if (id !== run || !alive()) return;
          const dt = now - last; last = now; if (visible()) t += dt;
          const p = Math.min(1, t / DUR); set(p);
          if (p < 1) requestAnimationFrame(tick); else el.classList.remove('is-live');
        };
        requestAnimationFrame(tick);
      },
      stop(end) { run++; el.classList.remove('is-live'); set(end); st.textContent = end ? '解析済' : '解析中'; }
    };
    api.stop(0);
    return api;
  }
  function board(root) {
    const bubbles = qsa('.w4bub', root), marks = qsa('.w4bub mark', root), ncs = qsa('.w4nc', root), cols = qsa('.w4col', root);
    const srcs = qsa('.w11src li', root), srcN = qs('.w11src__h em', root), strip = qs('.w11src', root);
    const au = audioWave(qs('.w4rd__audio', root));
    const count = () => cols.forEach((c) => { const n = qsa('.w4nc.is-on', c).length; qs('.w4col__h em', c).textContent = n; c.classList.toggle('has', n > 0); });
    const srcCount = () => { srcN.textContent = qsa('.w11src li.is-on', root).length + ' / 5'; };
    const drop = (n) => { on(ncs[n]); count(); };
    const reset = () => { bubbles.forEach((b) => on(b, false)); marks.forEach((m) => on(m, false)); ncs.forEach((c) => on(c, false)); srcs.forEach((s) => on(s, false)); strip.classList.remove('is-done'); count(); srcCount(); au.stop(0); };
    const finish = () => { bubbles.forEach((b) => on(b)); marks.forEach((m) => on(m)); ncs.forEach((c) => on(c)); srcs.forEach((s) => on(s)); strip.classList.add('is-done'); count(); srcCount(); au.stop(1); };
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
        const seq = [[0, () => { on(bubbles[0]); au.play(() => vis, () => g === gen); }], [700, () => { on(srcs[1]); srcCount(); }], [500, () => on(bubbles[1])], [800, () => on(marks[0])], [450, () => drop(0)],
          [600, () => on(marks[1])], [450, () => drop(1)], [450, () => drop(2)],
          [700, () => on(bubbles[2])], [800, () => on(marks[2])], [450, () => drop(3)], [450, () => drop(4)],
          [700, () => { on(srcs[2]); srcCount(); }], [420, () => { on(srcs[0]); srcCount(); }], [420, () => { on(srcs[3]); srcCount(); }], [420, () => { on(srcs[4]); srcCount(); }],
          [500, () => { strip.classList.add('is-done'); au.stop(1); }]];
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

  /* ---------- feature visuals: fit each fixed-size stage to its card and centre it ----------
     lp.js only ever scales stages DOWN (max 1) and leaves them at the left of the box, so a narrow
     stage (③ is 520px wide) sat small and off to the left in the ~720×630 panel. On desktop, scale each
     stage to the panel (keeping a 36px margin, both axes, capped at 1.3×); the stage-wrap takes the
     scaled width so the panel's grid centres it. This listener is added after lp.js's, so it wins on resize. */
  const fitStages = () => {
    qsa('.w6card').forEach((card) => {
      const vis = qs('.w6card__vis', card), wrap = vis && qs('.stage-wrap', vis);
      if (!wrap) return;
      const cs = getComputedStyle(wrap), sw = parseFloat(cs.getPropertyValue('--sw')) || 600, sh = parseFloat(cs.getPropertyValue('--sh')) || 400;
      const sc = LP.sp() ? Math.min(1, (vis.clientWidth - 12) / sw) : Math.min((vis.clientWidth - 72) / sw, (vis.clientHeight - 72) / sh, 1.3);
      wrap.style.setProperty('--s', Math.max(0.3, sc).toFixed(4));
    });
  };
  fitStages(); addEventListener('resize', fitStages); addEventListener('load', fitStages);

  /* ---------- ③ proposal: the agent starts the sentence, ASSIGN AI suggests the rest in grey, Tab accepts it ----------
     (Ghost Type idea from React Bits Pro, rebuilt here). Runs each time feat2.js shows the proposal card. */
  qsa('#f3 .ret').forEach((r) => { r.dataset.hold = 6200; });   /* time to read the accepted draft before the loop restarts */
  qsa('#f3 .ret__ans').forEach((ans) => {
    const TYPED = '年収とリモートの希望を', GHOST = '満たし、マネジメントにも挑戦できる環境です。';
    const d = document.createElement('p'); d.className = 'ret__draft';
    d.innerHTML = `<span class="ret__typed"></span><i class="caret"></i><span class="ret__ghost">${GHOST}</span><kbd class="ret__tab">Tab</kbd>`;
    qs('.ret__at', ans).after(d);
    const typed = qs('.ret__typed', d);
    let gen = 0;
    const reset = () => { gen++; typed.textContent = ''; d.className = 'ret__draft'; };
    if (LP.reduced) { typed.textContent = TYPED; d.className = 'ret__draft is-ghost is-taken'; return; }
    async function run() {
      const g = ++gen; await sleep(380);
      for (let n = 1; n <= TYPED.length; n++) { if (g !== gen) return; typed.textContent = TYPED.slice(0, n); await sleep(75); }
      await sleep(260); if (g !== gen) return; d.classList.add('is-ghost');
      await sleep(1250); if (g !== gen) return; d.classList.add('is-press');
      await sleep(170); if (g !== gen) return; d.classList.replace('is-press', 'is-taken');
    }
    new MutationObserver(() => {
      const shown = ans.classList.contains('is-on');
      if (shown && !d.classList.contains('is-run')) { d.classList.add('is-run'); run(); } else if (!shown && d.classList.contains('is-run')) reset();
    }).observe(ans, { attributes: true, attributeFilter: ['class'] });
  });

  /* ---------- FV ribbon: hovering a header button sends one pulse through every strand, from the button's side ---------- */
  if (!LP.reduced) {
    let lastCta = 0;
    qsa('.hdr__cta .btn').forEach((b) => b.addEventListener('pointerenter', () => {
      const now = performance.now();
      if (now - lastCta < 700 || cur.op < 0.3) return; lastCta = now;
      const r = b.getBoundingClientRect(); wave.pulse((r.left + r.width / 2) / innerWidth);
    }));
  }
})();
