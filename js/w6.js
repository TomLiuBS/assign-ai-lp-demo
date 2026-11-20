/* W6 — cinematic scroll page.
   One fixed Striped Waves canvas sits behind the whole page. Zero-height marks (.w6m[data-wave])
   pin a wave "state" to a point in the document; as the viewport centre moves between two marks the
   state is interpolated (and eased toward it frame by frame). Plus parallax, a pinned concept reveal,
   a stacked feature deck, a pinned counter scene and three coded visuals.
   ?wavelog logs the state at every mark to the console (headless has no WebGL). */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa, html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const smooth = (k) => k * k * (3 - 2 * k);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const flat = () => LP.reduced || LP.sp();
  const hdrH = () => parseFloat(getComputedStyle(html).getPropertyValue('--hdr-h')) || 80;
  html.classList.add('w6page');
  if (LP.reduced) html.classList.add('w6-flat');

  /* ---------- the page wave ---------- */
  const cv = document.createElement('canvas');
  cv.className = 'w6bg'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const wave = LP.addWaves(cv, { preset: 2, angle: 0, density: 160, lineWidth: 14, dprCap: 1.25, host: document.body }, 'fv');
  const BASE = StripedWaves.PRESETS[2];
  /* angle: 38 ≈ diagonal, 84 ≈ horizontal, -6 ≈ upright (preset 2 tilt + theta) */
  const S = {
    fv:   { angle: 38, zoom: 1.00, posX: 0.10, posY: 0.00, lineWidth: 14, density: 160, falloff: 2.9, waveAmount: 0.197, spread: 0.15, twist: 0.39, waveScale: 2.48, op: 1 },
    cIn:  { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.32, lineWidth: 10, density: 130, falloff: 0.9, waveAmount: 0.10, spread: 0.10, twist: 0.39, waveScale: 2.0, op: 1 },
    cOut: { angle: 84, zoom: 0.92, posX: 0.00, posY: -0.24, lineWidth: 12, density: 160, falloff: 0.55, waveAmount: 0.14, spread: 0.34, twist: 0.2, waveScale: 1.8, op: 1 },
    f1:   { angle: -6, zoom: 1.00, posX: -0.80, posY: 0.00, lineWidth: 16, density: 120, falloff: 1.1, waveAmount: 0.08, spread: 0.06, twist: 0.6, waveScale: 2.6, op: 1 },
    f2:   { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.02, lineWidth: 12, density: 160, falloff: 0.6, waveAmount: 0.36, spread: 0.22, twist: 0.25, waveScale: 3.4, op: 1 },
    f3:   { angle: 58, zoom: 1.05, posX: 0.30, posY: 0.02, lineWidth: 12, density: 160, falloff: 1.4, waveAmount: 0.16, spread: 0.55, twist: 1.0, waveScale: 2.2, op: 1 },
    dIn:  { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.30, lineWidth: 8, density: 140, falloff: 0.25, waveAmount: 0.05, spread: 0.06, twist: 0.2, waveScale: 1.6, op: 1 },
    dOut: { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.10, lineWidth: 10, density: 160, falloff: 0.22, waveAmount: 0.07, spread: 0.12, twist: 0.2, waveScale: 1.6, op: 1 },
    rest: { angle: 84, zoom: 1.00, posX: 0.00, posY: -0.42, lineWidth: 8, density: 110, falloff: 0.5, waveAmount: 0.10, spread: 0.10, twist: 0.3, waveScale: 2.0, op: 0.35 }
  };
  const KEYS = Object.keys(S.fv);
  /* ---------- layout cache: everything below is measured once (and on resize / font load / body
     resize), so the frame loop only reads scrollY and never forces a layout ---------- */
  const marks = () => qsa('.w6m').filter((m) => S[m.dataset.wave] && !(LP.sp() && m.dataset.sp === '0'));
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;
  const markY = (m) => docTop(m) + (+m.dataset.off || 0);
  const L = { ms: [], vh: innerHeight, hdr: 80, pins: {}, deck: null, px: [], imgs: [] };
  const pxEls = qsa('[data-px]'), imgs = qsa('.oc__img');
  const cpin = qs('.w6c__pin'), cstage = qs('.w6c__stage'), chars = qsa('.w6c__ch'), cmark = qs('.w6c__mark');
  const cards = qsa('.w6card');
  const dpin = qs('.w6d__pin'), dstage = qs('.w6d__stage'), figs = qsa('.w6d__fig'), bars = qsa('.w6d__bar'), segEl = qs('[data-w6seg]');
  function measure() {
    L.vh = innerHeight; L.hdr = hdrH();
    L.ms = marks().map((m) => ({ y: markY(m), n: m.dataset.wave })).sort((x, y) => x.y - y.y);
    const pin = (el) => el && { top: docTop(el), h: el.offsetHeight };
    L.pins.c = pin(cpin); L.pins.d = pin(dpin);
    if (cards.length) {
      const deckEl = qs('.w6f__deck'), cs = getComputedStyle(cards[0]);
      const H = cards[0].offsetHeight, M = parseFloat(cs.marginBottom) || 0;
      /* natural (un-stuck) document top of each card: sticky cards keep their flow slot, so it is
         the first card's slot plus (height + margin) per card; marks in between are zero-height */
      const first = docTop(deckEl) + (parseFloat(getComputedStyle(deckEl).paddingTop) || 0);
      L.deck = { H, nat: cards.map((_, j) => first + j * (H + M)) };
    }
    L.px = pxEls.map((el) => { const p = el.offsetParent || el.parentElement; return { el, k: +el.dataset.px, c: docTop(p) + p.offsetHeight / 2 }; });
    L.imgs = imgs.map((b) => ({ img: b.querySelector('img'), c: docTop(b) + b.offsetHeight / 2 }));
    dirty = true;
  }
  /* write a custom property / text only when it actually changes */
  const memo = new WeakMap();
  const setVar = (el, k, v) => { let m = memo.get(el); if (!m) memo.set(el, (m = {})); if (m[k] !== v) { m[k] = v; el.style.setProperty(k, v); } };
  const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };

  function stateAt(y) {
    const ms = L.ms;
    if (!ms.length) return { s: S.fv, label: 'fv' };
    if (y <= ms[0].y) return { s: S[ms[0].n], label: ms[0].n };
    for (let i = 0; i < ms.length - 1; i++) {
      const a = ms[i], b = ms[i + 1];
      if (y < b.y) {
        const t = smooth(clamp((y - a.y) / Math.max(1, b.y - a.y))), s = {};
        KEYS.forEach((k) => { s[k] = S[a.n][k] + (S[b.n][k] - S[a.n][k]) * t; });
        return { s, label: `${a.n}>${b.n} ${t.toFixed(2)}` };
      }
    }
    const l = ms[ms.length - 1]; return { s: S[l.n], label: l.n };
  }
  const cur = Object.assign({}, S.fv);
  const DENSITY = 0.78;   /* fewer lines than the hero pages: this canvas is on screen the whole time */
  function applyWave(s) {
    wave.dyn.angle = s.angle; wave.dyn.zoom = s.zoom;
    wave.dyn.posX = s.posX - BASE.posX; wave.dyn.posY = s.posY - BASE.posY;
    wave.o.lineWidth = s.lineWidth; wave.o.density = Math.round(s.density * DENSITY);
    wave.o.params = { falloff: s.falloff, waveAmount: s.waveAmount, sideSpread: s.spread, twist: s.twist, waveScale: s.waveScale };
    setVar(cv, 'opacity', s.op.toFixed(2));
  }

  /* ---------- parallax (cached centres) ---------- */
  function parallax(y) {
    const mid = y + L.vh / 2;
    L.px.forEach((p) => setVar(p.el, 'transform', `translate3d(0, ${(-(p.c - mid) * p.k).toFixed(1)}px, 0)`));
    L.imgs.forEach((p) => setVar(p.img, '--py', (-(p.c - mid) * 0.08).toFixed(1) + 'px'));
  }

  /* ---------- pinned concept: characters light up with scroll ---------- */
  const pinP = (pin, y) => { if (!pin) return 1; const range = pin.h - (L.vh - L.hdr); return clamp((y + L.hdr - pin.top) / Math.max(1, range)); };
  function concept(y) {
    const p = flat() ? 1 : pinP(L.pins.c, y), N = chars.length, cp = clamp(p / 0.58) * (N + 3);
    chars.forEach((c, i) => setVar(c, '--k', clamp((cp - i) / 3).toFixed(2)));
    const m0 = +cmark.dataset.from, m1 = +cmark.dataset.to;
    setVar(cmark, '--m', clamp((cp - m0 - 1) / (m1 - m0 + 2)).toFixed(3));
    setVar(cstage, '--af', smooth(clamp((p - 0.6) / 0.2)).toFixed(3));
    setVar(cstage, '--cp', p.toFixed(3));
  }

  /* ---------- feature deck: earlier cards shrink and dim as the next one covers them ---------- */
  function deck(y) {
    if (flat() || !L.deck) { cards.forEach((c) => { setVar(c, '--q', '0'); setVar(c, '--e', '1'); }); return; }
    const { H, nat } = L.deck, h = L.hdr, vh = L.vh;
    const stick = (j) => h + 28 + j * 20;
    const topOf = (j) => Math.max(stick(j), nat[j] - y);   /* viewport top of card j (stuck or not) */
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

  /* ---------- pinned counter scene ---------- */
  function data(y) {
    const p = flat() ? 1 : pinP(L.pins.d, y), Lp = 0.26, act = Math.min(2, Math.floor(p / Lp));
    figs.forEach((f, j) => {
      const t = clamp((p - j * Lp) / Lp);
      setText(f.querySelector('[data-w6n]'), String(Math.round(+f.dataset.to * ease(clamp(t / 0.8)))));
      f.classList.toggle('is-on', j === act && p < 0.8);
      setVar(bars[j], '--t', t.toFixed(3)); bars[j].classList.toggle('is-on', j === act && p < 0.8);
    });
    setVar(dstage, '--sum', smooth(clamp((p - 0.8) / 0.12)).toFixed(3));
    dstage.classList.toggle('is-sum', p >= 0.8);
    setText(segEl, '0' + (act + 1));
  }

  /* ---------- smooth wheel scrolling (desktop mouse wheels; trackpads, touch and keys stay native) ---------- */
  const SS = { on: !LP.reduced && matchMedia('(pointer: fine)').matches, target: scrollY, cur: scrollY, moving: false, last: 0 };
  const maxY = () => document.documentElement.scrollHeight - innerHeight;
  if (SS.on) {
    html.classList.add('w6-smooth');
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      /* leave inner scrollers and horizontal gestures alone */
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const inner = e.target.closest && e.target.closest('[data-native-scroll], textarea, select');
      if (inner) return;
      /* trackpads send many small, precise deltas: they are already smooth, so don't double-smooth them */
      const px = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
      if (Math.abs(px) < 12 && e.deltaMode === 0 && !SS.moving) return;
      e.preventDefault();
      if (!SS.moving) SS.target = SS.cur = scrollY;
      SS.target = clamp(SS.target + px, 0, maxY());
      SS.moving = true;
    }, { passive: false });
    /* any scroll we didn't cause (scrollbar drag, keys, anchor links) resets the target */
    addEventListener('scroll', () => { if (!SS.moving) SS.target = SS.cur = scrollY; }, { passive: true });
    addEventListener('pointerdown', () => { SS.moving = false; }, { passive: true });
  }
  LP.w6SS = SS;
  function stepScroll(dt) {
    if (!SS.moving) return;
    const k = 1 - Math.exp(-dt * 9);           /* frame-rate independent glide */
    SS.cur += (SS.target - SS.cur) * k;
    if (Math.abs(SS.target - SS.cur) < 0.4) { SS.cur = SS.target; SS.moving = false; }
    scrollTo(0, SS.cur);
  }

  /* ---------- frame loop ---------- */
  let label = '', lastY = -1, dirty = true, prevT = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - prevT) / 1000); prevT = t;
    stepScroll(dt);
    const y = scrollY;
    /* the wave eases toward the state at the viewport centre (frame-rate independent) */
    const st = stateAt(y + L.vh * 0.5);
    const kk = 1 - Math.exp(-dt * 5.5);
    let settling = false;
    KEYS.forEach((k) => { const d = st.s[k] - cur[k]; if (Math.abs(d) > 1e-4) settling = true; cur[k] += d * kk; });
    if (settling) applyWave(cur);
    if (st.label !== label) { label = st.label; html.dataset.wave = label; }
    if (y !== lastY || dirty) { lastY = y; dirty = false; concept(y); deck(y); data(y); parallax(y); }
    requestAnimationFrame(frame);
  }
  function still() {
    measure(); Object.assign(cur, S.fv); applyWave(cur); wave.render(performance.now(), true); html.dataset.wave = 'fv (static)';
    concept(scrollY); deck(scrollY); data(scrollY);
  }
  /* re-measure whenever layout can change */
  let mq = 0; const remeasure = () => { cancelAnimationFrame(mq); mq = requestAnimationFrame(measure); };
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  if (document.fonts) document.fonts.ready.then(remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  measure();
  if (LP.reduced) { still(); addEventListener('resize', still); } else requestAnimationFrame(frame);

  cards.forEach((c) => LP.borderGlow(c, { sweepOnView: true, pad: 44 }));
  LP.w6 = { S, stateAt, marks, SS: null };
  if (/[?&]wavelog/.test(location.search)) setTimeout(() => {
    const out = marks().map((m) => { const y = markY(m), a = stateAt(y), b = stateAt(y + 240);
      return { mark: m.dataset.wave, y: Math.round(y), at: a.label, angle: +a.s.angle.toFixed(1), posY: +a.s.posY.toFixed(2), below240: b.label, angle240: +b.s.angle.toFixed(1) }; });
    console.log('W6WAVE ' + JSON.stringify(out));
  }, 1500);

  /* =========================================================
     Feature visuals
     ========================================================= */
  const vis = (el) => { const st = { on: false }; LP.onVisible(el, (on) => { st.on = on; }); return st; };
  const until = async (st) => { while (!st.on) await sleep(250); };

  /* 01 agent terminal: the AI runs one command; steps stream in, files appear, a release ships (↻ reruns) */
  function term(root) {
    const tx = qs('.tx', root), steps = qsa('.w6tm__steps li', root), news = qsa('.w6tm__tree .new', root), done = qs('.w6tm__done', root), prog = qs('.w6tm__prog', root);
    const CMD = tx.dataset.cmd, st = vis(root); let gen = 0;
    const reset = () => { tx.textContent = ''; steps.forEach((l) => l.classList.remove('is-on', 'is-done')); news.forEach((n) => n.classList.remove('is-on')); done.classList.remove('is-on'); prog.style.setProperty('--p', 0); };
    async function run() {
      const g = ++gen; reset(); await sleep(500);
      for (let n = 1; n <= CMD.length; n++) { await until(st); if (g !== gen) return; tx.textContent = CMD.slice(0, n); await sleep(34); }
      await sleep(350);
      for (let i = 0; i < steps.length; i++) {
        await until(st); if (g !== gen) return;
        steps[i].classList.add('is-on'); await sleep(i === 2 || i === 3 ? 950 : 650); if (g !== gen) return;
        steps[i].classList.add('is-done'); prog.style.setProperty('--p', ((i + 1) / steps.length).toFixed(2));
        if (i === 2) news[0].classList.add('is-on'); if (i === 3) news[1].classList.add('is-on');
        await sleep(160);
      }
      done.classList.add('is-on');
      await sleep(3800); if (g !== gen) return; run();
    }
    qs('.w6tm__re', root).addEventListener('click', run);
    if (LP.reduced) { tx.textContent = CMD; steps.forEach((l) => l.classList.add('is-on', 'is-done')); news.forEach((n) => n.classList.add('is-on')); done.classList.add('is-on'); prog.style.setProperty('--p', 1); return; }
    let started = false; LP.onVisible(root, (v) => { if (v && !started) { started = true; run(); } });
  }

  /* 02 annotated transcript: phrases are highlighted as they are spoken; margin comments become needs */
  const SEG = [['年収は上げたい', 0], ['です。できれば', -1], ['リモートで働ける', 1], ['環境がよくて、将来は', -1], ['マネジメントにも挑戦したい', 2], ['と思っています。', -1]];
  function trans(root) {
    const aTxt = qs('[data-who="a"] .txt', root), cTxt = qs('.w6tr__c', root), cms = qsa('.w6tr__cm', root), svg = qs('.w6tr__lines', root);
    const split = (t) => [...t].map((ch) => `<span class="c">${ch}</span>`).join('');
    aTxt.innerHTML = split(aTxt.dataset.text);
    cTxt.innerHTML = SEG.map(([t, k]) => (k >= 0 ? `<mark data-k="${k}">${split(t)}</mark>` : split(t))).join('');
    const aC = qsa('.c', aTxt), cC = qsa('.c', cTxt), marks = qsa('mark', cTxt);
    const ends = []; let acc = 0; SEG.forEach(([t, k]) => { acc += t.length; if (k >= 0) ends[k] = acc; });
    const NS = 'http://www.w3.org/2000/svg';
    const paths = cms.map(() => { const el = document.createElementNS(NS, 'path'); el.setAttribute('pathLength', '1'); svg.appendChild(el); return el; });
    function layout() {
      const rr = root.getBoundingClientRect(), sc = rr.width / (root.offsetWidth || 1);
      let prev = -999;
      marks.forEach((m, k) => {
        const rects = m.getClientRects(); if (!rects.length) return;
        const last = rects[rects.length - 1], y = (last.top + last.height / 2 - rr.top) / sc;
        const top = Math.max(y - 27, prev + 64); prev = top;
        cms[k].style.setProperty('--top', top.toFixed(1) + 'px');
        const cy = top + 27;
        paths[k].setAttribute('d', `M400 ${y.toFixed(1)} C414 ${y.toFixed(1)}, 410 ${cy.toFixed(1)}, 424 ${cy.toFixed(1)}`);
      });
    }
    const show = (k) => { marks[k].classList.add('is-on'); setTimeout(() => { paths[k].classList.add('is-on'); cms[k].classList.add('is-on'); }, 250); };
    const st = vis(root); let gen = 0;
    const reset = () => { [...aC, ...cC].forEach((c) => c.classList.remove('v')); marks.forEach((m) => m.classList.remove('is-on')); paths.forEach((p) => p.classList.remove('is-on')); cms.forEach((c) => c.classList.remove('is-on')); };
    async function run() {
      const g = ++gen; reset(); layout(); await sleep(600);
      for (const c of aC) { await until(st); if (g !== gen) return; c.classList.add('v'); await sleep(40); }
      await sleep(500);
      for (let n = 0; n < cC.length; n++) {
        await until(st); if (g !== gen) return; cC[n].classList.add('v');
        ends.forEach((e, k) => { if (n + 1 === e) show(k); });
        await sleep(62);
      }
      await sleep(4200); if (g !== gen) return; run();
    }
    cms.forEach((c, k) => {
      c.addEventListener('pointerenter', () => { marks[k].classList.add('is-hl'); paths[k].classList.add('is-hl'); });
      c.addEventListener('pointerleave', () => { marks[k].classList.remove('is-hl'); paths[k].classList.remove('is-hl'); });
    });
    addEventListener('resize', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    if (LP.reduced) { layout(); [...aC, ...cC].forEach((c) => c.classList.add('v')); marks.forEach((m, k) => { m.classList.add('is-on'); paths[k].classList.add('is-on'); cms[k].classList.add('is-on'); }); return; }
    let started = false; LP.onVisible(root, (v) => { if (v && !started) { started = true; run(); } });
  }

  /* 03 fit map: jobs slide onto 年収 × 働き方の自由度; the career-plan zone lights the ones that fit (drag it) */
  function fit(root) {
    const zone = qs('.w6fm__zone', root), jobs = qsa('.w6fm__job', root), best = qs('[data-best]', root), ans = qs('.w6fm__ans', root);
    const W = 560, H = 340, JW = 116, JH = 38, Z0 = { x: 314, y: 14 }, Z1 = { x: 150, y: 84 }, ZW = 212, ZH = 130;
    let z = Object.assign({}, Z0), placed = false;
    const pos = jobs.map((j) => ({ cx: +j.dataset.x * W, cy: (1 - +j.dataset.y) * H }));
    const setZone = (p) => { z = p; zone.style.left = p.x + 'px'; zone.style.top = p.y + 'px'; };
    function evaluate() {
      if (!placed) return;
      const zx = z.x + ZW / 2, zy = z.y + ZH / 2;
      const r = pos.map((p) => ({ inside: p.cx >= z.x && p.cx <= z.x + ZW && p.cy >= z.y && p.cy <= z.y + ZH, d: Math.hypot(p.cx - zx, p.cy - zy) }));
      const pool = r.some((x) => x.inside) ? r.filter((x) => x.inside) : r;
      const bi = r.indexOf(pool.reduce((a, b) => (b.d < a.d ? b : a)));
      jobs.forEach((j, i) => {
        j.style.setProperty('--fit', Math.max(0.06, 1 - r[i].d / 320).toFixed(3));
        j.classList.toggle('is-in', r[i].inside); j.classList.toggle('is-out', !r[i].inside); j.classList.remove('is-best');
      });
      if (bi >= 0) { jobs[bi].classList.add('is-best'); best.textContent = qs('small', jobs[bi]).textContent; ans.classList.add('is-on'); }
    }
    const place = (on) => jobs.forEach((j, i) => {
      j.classList.toggle('is-placed', on);
      if (on) { j.style.setProperty('--jx', (pos[i].cx - JW / 2).toFixed(1) + 'px'); j.style.setProperty('--jy', (pos[i].cy - JH / 2).toFixed(1) + 'px'); }
      else { j.style.removeProperty('--jx'); j.style.removeProperty('--jy'); j.classList.remove('is-in', 'is-out', 'is-best'); }
    });
    const st = vis(root); let gen = 0;
    async function run() {
      const g = ++gen; placed = false; place(false); zone.classList.remove('is-on'); ans.classList.remove('is-on'); setZone(Z0);
      await sleep(600); await until(st); if (g !== gen) return;
      zone.classList.add('is-on'); await sleep(500);
      for (let i = 0; i < jobs.length; i++) { if (g !== gen) return; const j = jobs[i]; j.classList.add('is-placed'); j.style.setProperty('--jx', (pos[i].cx - JW / 2).toFixed(1) + 'px'); j.style.setProperty('--jy', (pos[i].cy - JH / 2).toFixed(1) + 'px'); await sleep(170); }
      await sleep(900); if (g !== gen) return; placed = true; evaluate();
      await sleep(2800); if (g !== gen) return; setZone(Z1); setTimeout(() => g === gen && evaluate(), 900);
      await sleep(3000); if (g !== gen) return; setZone(Z0); setTimeout(() => g === gen && evaluate(), 900);
      await sleep(3600); if (g !== gen) return; run();
    }
    /* drag the zone (pointer deltas are divided by the stage scale) */
    let drag = null, idle = 0;
    zone.addEventListener('pointerdown', (e) => {
      gen++; if (!placed) { place(true); placed = true; zone.classList.add('is-on'); }
      const sc = root.getBoundingClientRect().width / (root.offsetWidth || 1);
      drag = { sx: e.clientX, sy: e.clientY, x: z.x, y: z.y, sc }; zone.classList.add('is-drag'); zone.setPointerCapture(e.pointerId); clearTimeout(idle);
    });
    zone.addEventListener('pointermove', (e) => {
      if (!drag) return;
      setZone({ x: clamp(drag.x + (e.clientX - drag.sx) / drag.sc, -40, W - ZW + 40), y: clamp(drag.y + (e.clientY - drag.sy) / drag.sc, -10, H - ZH + 10) }); evaluate();
    });
    const end = () => { if (!drag) return; drag = null; zone.classList.remove('is-drag'); idle = setTimeout(run, 9000); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    if (LP.reduced) { setZone(Z0); zone.classList.add('is-on'); place(true); placed = true; evaluate(); return; }
    let started = false; LP.onVisible(root, (v) => { if (v && !started) { started = true; run(); } });
  }

  qsa('[data-w6="term"]').forEach(term);
  qsa('[data-w6="trans"]').forEach(trans);
  qsa('[data-w6="fit"]').forEach(fit);
})();
