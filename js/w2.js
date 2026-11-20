/* W2 Horizon — pinned horizontal feature track, data ruler ticks, and the three feature demos
   (01 PR → checks → merge, 02 speaker lanes → 要望サマリー, 03 radar compare). Loads after feat2.js. */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeIO = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  const watch = (el) => { const st = { on: false }; LP.onVisible(el, (on) => { st.on = on; }); return st; };
  const until = async (st) => { while (!st.on) await sleep(250); };

  /* ---------- features: pinned horizontal track ---------- */
  const sec = qs('.w2f');
  if (sec) {
    const pin = qs('.w2f__pin', sec), view = qs('.w2f__view', sec), track = qs('.w2f__track', sec);
    const panels = qsa('.w2f__panel', sec), btns = qsa('.w2f__prog button', sec);
    let mode = '', dist = 0, dwell = 0, forced = null;
    const hdr = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h')) || 80;
    const setActive = (k) => { panels.forEach((p, j) => p.classList.toggle('is-on', j === k)); btns.forEach((b, j) => b.classList.toggle('is-on', j === k)); };
    function layout() {
      const stack = LP.reduced || LP.sp() || innerHeight < 620;
      const m = stack ? 'stack' : 'pin';
      if (m !== mode) { mode = m; sec.classList.toggle('w2f--stack', stack); sec.classList.toggle('w2f--pin', !stack); }
      if (mode === 'stack') { pin.style.height = ''; track.style.transform = ''; setActive(-1); return; }
      dist = Math.max(0, track.scrollWidth - view.clientWidth);
      dwell = innerHeight * 0.18;
      pin.style.height = (innerHeight - hdr()) + dist + dwell * 2 + 'px';
      onScroll();
    }
    function progress() { if (forced != null) return clamp(forced, 0, 1); const off = hdr() - pin.getBoundingClientRect().top; return clamp((off - dwell) / Math.max(1, dist), 0, 1); }
    function onScroll() {
      if (mode !== 'pin') return;
      const p = progress();
      track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      sec.style.setProperty('--p', p.toFixed(3));
      setActive(Math.round(p * (panels.length - 1)));
    }
    const goto = (k) => {
      const top = pin.getBoundingClientRect().top + scrollY - hdr() + dwell + (k / (panels.length - 1)) * dist + 2;
      scrollTo({ top, behavior: 'smooth' });
    };
    btns.forEach((b) => b.addEventListener('click', () => goto(+b.dataset.k)));
    /* FV cards ([data-go]): in pin mode, scroll to the panel's spot on the track instead of scrollIntoView */
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-go]'); if (!t || mode !== 'pin') return;
      e.stopPropagation(); e.preventDefault(); goto(+t.dataset.go);
    }, true);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', layout);
    layout();
    if (document.fonts) document.fonts.ready.then(layout);
    setTimeout(layout, 900);
    /* review hook: ?w2p=0..1 jumps to that point of the track (used for headless captures) */
    const dbg = new URLSearchParams(location.search).get('w2p');
    if (dbg != null) { forced = +dbg; document.querySelectorAll('#fv, .crumb, #concept').forEach((e) => { e.style.display = 'none'; }); setTimeout(layout, 300); }
  }

  /* ---------- glow on the visual cards ---------- */
  qsa('.w2f__vis').forEach((el) => LP.borderGlow(el, { sweepOnView: true, pad: 40 }));

  /* ---------- data ruler ticks ---------- */
  const ticks = qs('.w2d__ticks');
  if (ticks) { let h = ''; for (let i = 0; i <= 50; i++) h += `<i class="${i % 5 === 0 ? 'mj' : ''}" style="left:${i * 2}%"></i>`; ticks.innerHTML = h; }

  /* ---------- 01 PR: diff lines land, checks run, merge ---------- */
  function pr(root) {
    const lines = qsa('.pr__diff li', root), checks = qsa('.pr__checks li', root), state = qs('.pr__state em', root), btn = qs('.pr__merge span', root);
    const st = watch(root);
    let gen = 0;
    const reset = () => { root.classList.remove('is-ready', 'is-merged'); lines.forEach((l) => l.classList.remove('is-on')); checks.forEach((c) => c.classList.remove('is-run', 'is-ok')); state.textContent = 'Open'; btn.textContent = 'Merge'; };
    const merge = () => { root.classList.remove('is-ready'); root.classList.add('is-merged'); state.textContent = 'Merged'; btn.textContent = '✓ Merged'; };
    async function run() {
      const g = ++gen; reset(); await sleep(400);
      for (const l of lines) { await until(st); if (g !== gen) return; l.classList.add('is-on'); await sleep(230); }
      for (const c of checks) { if (g !== gen) return; c.classList.add('is-run'); await sleep(820); c.classList.remove('is-run'); c.classList.add('is-ok'); }
      if (g !== gen) return; root.classList.add('is-ready'); await sleep(1300);
      if (g !== gen) return; merge(); await sleep(3200);
      if (g !== gen) return; run();
    }
    qs('.pr__merge', root).addEventListener('click', () => { if (root.classList.contains('is-ready')) { gen++; merge(); setTimeout(() => run(), 3200); } else run(); });
    if (LP.reduced) { lines.forEach((l) => l.classList.add('is-on')); checks.forEach((c) => c.classList.add('is-ok')); merge(); return; }
    let started = false; LP.onVisible(root, (on) => { if (on && !started) { started = true; run(); } });
  }

  /* ---------- 02 speaker lanes: playhead sweeps, keywords drop, summary fills ---------- */
  function lanes(root) {
    const board = qs('.ln__board', root), head = qs('.ln__head', root), kws = qsa('.ln__kw', root), rows = qsa('.ln__sum li', root), stEl = qs('.ln__st', root);
    // speaking turns (fractions of the call): agent asks, candidate answers
    const turns = { a: [[0.02, 0.12], [0.3, 0.38], [0.56, 0.62], [0.84, 0.9]], c: [[0.14, 0.28], [0.4, 0.54], [0.64, 0.82], [0.92, 0.98]] };
    const segs = [];
    qsa('.ln__lane', root).forEach((lane) => turns[lane.dataset.lane].forEach(([a, b]) => {
      const i = document.createElement('i'); i.style.left = a * 100 + '%'; i.style.width = (b - a) * 100 + '%'; lane.appendChild(i); segs.push([a, i]);
    }));
    const xs = kws.map((k) => parseFloat(k.style.getPropertyValue('--x')));
    let h = 0, vis = false, last = 0, hold = 0;
    const apply = () => {
      head.style.setProperty('--h', h.toFixed(4));
      segs.forEach(([a, i]) => i.classList.toggle('is-on', h >= a));
      kws.forEach((k, j) => { const on = h >= xs[j]; k.classList.toggle('is-on', on); rows[j].classList.toggle('is-on', on); });
      root.classList.toggle('is-done', h >= 1); stEl.textContent = h >= 1 ? '解析完了' : '解析中';
    };
    function loop(t) {
      if (!vis) { last = 0; return; }
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      if (h < 1) h = Math.min(1, h + dt / 7.5); else { hold += dt; if (hold > 3) { hold = 0; h = 0; } }
      apply(); requestAnimationFrame(loop);
    }
    board.addEventListener('click', (e) => { const r = qs('.ln__lane', root).getBoundingClientRect(); h = clamp((e.clientX - r.left) / r.width, 0, 1); hold = 0; apply(); });
    const hl = (k, on) => { kws[k].classList.toggle('is-hl', on); rows[k].classList.toggle('is-hl', on); };
    kws.forEach((k, j) => { k.addEventListener('pointerenter', () => hl(j, true)); k.addEventListener('pointerleave', () => hl(j, false)); });
    rows.forEach((r, j) => { r.addEventListener('pointerenter', () => hl(j, true)); r.addEventListener('pointerleave', () => hl(j, false)); });
    if (LP.reduced) { h = 1; apply(); return; }
    LP.onVisible(root, (on) => { vis = on; if (on) requestAnimationFrame(loop); });
  }

  /* ---------- 03 radar: plan vs job polygons, cycle → pick the best ---------- */
  const AXES = ['年収', 'リモート', '成長環境', '職種', '業界'];
  const PLAN = [0.86, 0.8, 0.7, 0.78, 0.6];
  const JOBS = [[0.9, 0.84, 0.74, 0.82, 0.56], [0.58, 0.92, 0.5, 0.56, 0.74], [0.72, 0.42, 0.86, 0.62, 0.8]];
  function radar(root) {
    const svg = qs('.rd__svg', root), items = qsa('.rd__jobs li', root);
    const NS = 'http://www.w3.org/2000/svg', C = 158, CY = 150, R = 94, n = AXES.length;
    const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [C + Math.cos(a) * R * v, CY + Math.sin(a) * R * v]; };
    const poly = (vals) => vals.map((v, i) => pt(i, v).map((x) => x.toFixed(1)).join(',')).join(' ');
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
    [0.25, 0.5, 0.75, 1].forEach((v) => mk('polygon', { class: 'ring', points: poly(Array(n).fill(v)) }));
    AXES.forEach((name, i) => {
      const [x, y] = pt(i, 1); mk('line', { class: 'axis', x1: C, y1: CY, x2: x, y2: y });
      const [lx, ly] = pt(i, 1.17); const t = mk('text', { class: 'lbl', x: lx.toFixed(1), y: (ly + 4).toFixed(1), 'text-anchor': Math.abs(lx - C) < 6 ? 'middle' : lx > C ? 'start' : 'end' }); t.textContent = name;
    });
    mk('polygon', { class: 'plan', points: poly(PLAN) });
    const job = mk('polygon', { class: 'job', points: poly(PLAN.map(() => 0.2)) });
    const fit = (vals) => 1 - vals.reduce((a, v, i) => a + Math.abs(v - PLAN[i]), 0) / n * 2.2;
    items.forEach((li, j) => li.querySelector('.rd__fit i').style.setProperty('--f', 0));
    let cur = PLAN.map(() => 0.2), from = cur, to = cur, t0 = 0, active = -1, hover = -1, vis = false;
    const show = (j) => {
      active = j; from = cur.slice(); to = JOBS[j]; t0 = performance.now();
      items.forEach((li, k) => li.classList.toggle('is-on', k === j));
      items[j].querySelector('.rd__fit i').style.setProperty('--f', clamp(fit(JOBS[j]), 0.08, 1).toFixed(3));
      if (LP.reduced) { cur = to.slice(); job.setAttribute('points', poly(cur)); }
    };
    function tick(now) {
      const k = clamp((now - t0) / 700, 0, 1), e = easeIO(k);
      cur = from.map((v, i) => v + (to[i] - v) * e); job.setAttribute('points', poly(cur));
      if (vis) requestAnimationFrame(tick);
    }
    items.forEach((li, j) => {
      li.addEventListener('pointerenter', () => { hover = j; root.classList.remove('is-picked'); show(j); });
      li.addEventListener('pointerleave', () => { hover = -1; });
    });
    if (LP.reduced) { items.forEach((li, j) => li.querySelector('.rd__fit i').style.setProperty('--f', clamp(fit(JOBS[j]), 0.08, 1).toFixed(3))); show(0); root.classList.add('is-picked'); return; }
    const st = watch(root);
    let gen = 0;
    async function run() {
      const g = ++gen;
      for (let j = 0; j < JOBS.length; j++) { await until(st); while (hover >= 0) await sleep(300); if (g !== gen) return; root.classList.remove('is-picked'); show(j); await sleep(2000); }
      while (hover >= 0) await sleep(300);
      show(0); root.classList.add('is-picked'); await sleep(3600);
      if (g === gen) run();
    }
    LP.onVisible(root, (on) => { vis = on; if (on) requestAnimationFrame(tick); });
    run();
  }

  qsa('[data-w2="pr"]').forEach(pr);
  qsa('[data-w2="lanes"]').forEach(lanes);
  qsa('[data-w2="radar"]').forEach(radar);
})();
