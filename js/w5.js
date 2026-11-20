/* W5 Steer — interactive sections: balance instrument, expanding accordion with
   three coded visuals (PR → release, meeting → career sheet, job radar), radial gauges.
   Needs lp.js (LP.qs/qsa/onVisible/reduced/sp/borderGlow). ?static shows finished frames. */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };

  /* =========================================================
     Concept — 人 ↔ 技術 balance
     ========================================================= */
  function balance(root) {
    const svg = qs('.bal__svg', root), chart = qs('.bal__chart', root), track = qs('.bal__track', root);
    const X0 = 20, X1 = 440, YB = 206, YH = 144;
    const val = (x) => 0.18 + 0.82 * Math.exp(-Math.pow((x - 0.5) / 0.2, 2));
    const px = (x) => X0 + x * (X1 - X0), py = (v) => YB - v * YH;
    const grid = qs('.bal__grid', svg);
    [0.25, 0.5, 0.75].forEach((v) => el('line', { x1: X0, x2: X1, y1: py(v), y2: py(v) }, grid));
    el('line', { x1: X0, x2: X1, y1: YB, y2: YB, class: 'base' }, grid);
    el('line', { x1: px(0.5), x2: px(0.5), y1: py(1) - 4, y2: YB }, grid);
    let d = '', N = 80;
    for (let i = 0; i <= N; i++) { const x = i / N; d += (i ? 'L' : 'M') + px(x).toFixed(1) + ' ' + py(val(x)).toFixed(1); }
    qs('.bal__curve', svg).setAttribute('d', d);
    qs('.bal__area', svg).setAttribute('d', d + `L${X1} ${YB}L${X0} ${YB}Z`);
    qs('.bal__p', svg).setAttribute('d', `M${px(0)} ${py(0.62)}L${px(1)} ${py(0.08)}`);
    qs('.bal__t', svg).setAttribute('d', `M${px(0)} ${py(0.08)}L${px(1)} ${py(0.62)}`);
    const clip = qs('.bal__clip', svg), cur = qs('.bal__cur', svg), mk = qs('.bal__mk', svg);
    const state = qs('.bal__state', root), rp = qs('.r-p', root), rt = qs('.r-t', root), rv = qs('.r-v', root);
    let x = 0.5;
    function set(nx) {
      x = clamp(nx);
      const cx = px(x), v = val(x);
      clip.setAttribute('width', cx.toFixed(1));
      cur.setAttribute('x1', cx.toFixed(1)); cur.setAttribute('x2', cx.toFixed(1));
      mk.setAttribute('x', (cx - 5).toFixed(1)); mk.setAttribute('y', (py(v) - 11).toFixed(1));
      root.style.setProperty('--x', (x * 100).toFixed(2) + '%');
      track.setAttribute('aria-valuenow', Math.round(x * 100));
      rp.style.setProperty('--k', (1 - x).toFixed(3)); rt.style.setProperty('--k', x.toFixed(3)); rv.style.setProperty('--k', v.toFixed(3));
      const peak = Math.abs(x - 0.5) < 0.09;
      root.classList.toggle('is-peak', peak);
      state.textContent = peak ? '価値の向上' : x < 0.5 ? '「人」寄り' : '「技術」寄り';
    }
    set(0.5);
    if (LP.reduced) return;

    /* drag / keys */
    let lastUser = 0, dragging = false;
    const fromTrack = (e) => { const r = track.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
    const fromChart = (e) => { const m = svg.getScreenCTM(); if (!m) return x; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(m.inverse()); return (q.x - X0) / (X1 - X0); };
    const begin = (fn) => (e) => {
      const el = e.currentTarget;   /* e.currentTarget is null once the event finishes dispatching */
      dragging = true; lastUser = performance.now(); root.classList.add('is-drag'); anim = null;
      el.setPointerCapture(e.pointerId); set(fn(e));
      const mv = (ev) => { lastUser = performance.now(); set(fn(ev)); };
      const up = () => { dragging = false; root.classList.remove('is-drag'); lastUser = performance.now(); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    };
    track.addEventListener('pointerdown', begin(fromTrack));
    chart.addEventListener('pointerdown', begin(fromChart));
    track.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 0.1 : 0.04;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') set(x - step);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') set(x + step);
      else if (e.key === 'Home') set(0); else if (e.key === 'End') set(1); else return;
      e.preventDefault(); lastUser = performance.now(); anim = null;
    });

    /* idle auto-demo: 0.5 → 0.16 → 0.5 → 0.84 → … */
    const seq = [0.16, 0.5, 0.84, 0.5];
    let si = 0, anim = null, holdUntil = performance.now() + 1400, vis = false;
    LP.onVisible(root, (on) => { vis = on; });
    (function tick(now) {
      if (vis && !dragging && now - lastUser > 3500) {
        if (!anim && now > holdUntil) { anim = { from: x, to: seq[si], t0: now, dur: 1300 }; si = (si + 1) % seq.length; }
        if (anim) {
          const k = clamp((now - anim.t0) / anim.dur);
          set(anim.from + (anim.to - anim.from) * ease(k));
          if (k >= 1) { anim = null; holdUntil = now + (Math.abs(x - 0.5) < 0.01 ? 1700 : 1000); }
        }
      }
      requestAnimationFrame(tick);
    })(performance.now());
  }

  /* =========================================================
     Feature visuals
     ========================================================= */
  /* 01 — device: components slot into the ASSIGN app, version ticks, release notes slide up */
  function phDemo(root) {
    const cmps = qsa('.w5ph__cmp', root), links = qsa('.w5ph__links path', root), notes = qsa('.w5ph__note', root);
    const slots = [qs('.w5ph__card', root), qs('.w5ph__chips', root), qs('.w5ph__btnrow', root)];
    const ver = qs('.w5ph__ver', root), shv = qs('.w5ph__sh em', root), upd = qs('.w5ph__upd', root);
    let gen = 0, v = 70;
    const reset = () => {
      root.classList.remove('is-new', 'is-sheet'); root.classList.add('is-busy');
      cmps.forEach((c) => c.classList.remove('is-run', 'is-ok')); links.forEach((l) => l.classList.remove('is-on', 'is-done'));
      slots.forEach((s) => s.classList.remove('is-in', 'is-pop')); notes.forEach((n) => n.classList.remove('is-on'));
      ver.textContent = 'v' + v;
    };
    async function run() {
      const g = ++gen; reset(); await sleep(500);
      for (let i = 0; i < 3; i++) {
        if (g !== gen) return;
        cmps[i].classList.add('is-run'); links[i].classList.add('is-on'); await sleep(820);
        if (g !== gen) return;
        cmps[i].classList.remove('is-run'); cmps[i].classList.add('is-ok'); links[i].classList.remove('is-on'); links[i].classList.add('is-done');
        slots[i].classList.add('is-in', 'is-pop'); await sleep(380);
      }
      v++; ver.textContent = 'v' + v; shv.textContent = 'v' + v; root.classList.add('is-new'); root.classList.remove('is-busy');
      await sleep(500); if (g !== gen) return;
      root.classList.add('is-sheet');
      for (const n of notes) { await sleep(420); if (g !== gen) return; n.classList.add('is-on'); }
      await sleep(2600); if (g !== gen) return;
      root.classList.remove('is-sheet'); await sleep(900);
      if (g === gen) run();
    }
    upd.addEventListener('click', () => { if (!LP.reduced) run(); });
    return {
      start: run, stop() { gen++; },
      final() { gen++; root.classList.remove('is-busy'); cmps.forEach((c) => c.classList.add('is-ok')); links.forEach((l) => l.classList.add('is-done')); slots.forEach((s) => s.classList.add('is-in'));
        ver.textContent = 'v71'; shv.textContent = 'v71'; root.classList.add('is-new', 'is-sheet'); notes.forEach((n) => n.classList.add('is-on')); }
    };
  }

  /* 02 — live call: captions type, the speaker tile lights, the AI pins 要望 cards */
  const SCRIPT = [
    ['a', [['次のキャリアで、いちばん大切にしたいことは？', -1]]],
    ['c', [['年収', 0], ['は上げたいです。', -1]]],
    ['c', [['リモート', 1], ['で働けると嬉しいです。', -1]]],
    ['c', [['将来は', -1], ['マネジメント', 2], ['にも挑戦したい。', -1]]]
  ];
  function lcDemo(root) {
    const lines = qsa('.w5lc__ln', root), tiles = { a: qs('.w5lc__tile[data-who="a"]', root), c: qs('.w5lc__tile[data-who="c"]', root) };
    const needs = qsa('.w5lc__need', root), time = qs('.w5lc__time', root), mute = qs('.w5lc__mute', root), cc = qs('.w5lc__cc', root);
    let gen = 0, clock = null, sec = 0;
    root.classList.add('is-cc');
    const render = (li, n) => {
      let left = n, html = '';
      for (const [t, k] of SCRIPT[li][1]) { if (left <= 0) break; const part = t.slice(0, left); left -= t.length;
        html += k >= 0 ? `<mark data-k="${k}" class="${part.length === t.length ? 'is-on' : ''}">${part}</mark>` : part; }
      qs('span', lines[li]).innerHTML = html;
    };
    const talk = (who) => { tiles.a.classList.toggle('is-talk', who === 'a'); tiles.c.classList.toggle('is-talk', who === 'c'); };
    const reset = () => { root.classList.remove('is-done'); lines.forEach((l, i) => { l.classList.remove('is-on'); render(i, 0); }); needs.forEach((n) => n.classList.remove('is-on')); talk(null); sec = 0; time.textContent = '00:00'; };
    const tickClock = () => { clearInterval(clock); clock = setInterval(() => { sec += 3; time.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }, 220); };
    async function run() {
      const g = ++gen; reset(); tickClock(); await sleep(500);
      for (let li = 0; li < SCRIPT.length; li++) {
        if (g !== gen) return;
        const [who, parts] = SCRIPT[li], total = parts.reduce((a, [t]) => a + t.length, 0);
        talk(who); lines[li].classList.add('is-on');
        const pinned = new Set();
        for (let n = 1; n <= total; n++) {
          if (g !== gen) return; render(li, n);
          let acc = 0; for (const [t, k] of parts) { acc += t.length; if (k >= 0 && n >= acc && !pinned.has(k)) { pinned.add(k); needs[k].classList.add('is-on'); } }
          await sleep(62);
        }
        await sleep(520);
      }
      talk(null); clearInterval(clock); root.classList.add('is-done');
      await sleep(3000); if (g === gen) run();
    }
    needs.forEach((n) => {
      n.addEventListener('pointerenter', () => qsa(`mark[data-k="${n.dataset.k}"]`, root).forEach((m) => m.classList.add('is-hl')));
      n.addEventListener('pointerleave', () => qsa('mark', root).forEach((m) => m.classList.remove('is-hl')));
    });
    mute.addEventListener('click', () => { const on = mute.getAttribute('aria-pressed') !== 'true'; mute.setAttribute('aria-pressed', on); root.classList.toggle('is-muted', on); });
    cc.addEventListener('click', () => { const on = !cc.classList.contains('is-on'); cc.classList.toggle('is-on', on); cc.setAttribute('aria-pressed', on); root.classList.toggle('is-cc', on); });
    return {
      start: run, stop() { gen++; clearInterval(clock); },
      final() { gen++; clearInterval(clock); lines.forEach((l, i) => { l.classList.add('is-on'); render(i, 999); }); needs.forEach((n) => n.classList.add('is-on')); talk('c'); time.textContent = '12:48'; root.classList.add('is-done'); }
    };
  }

  /* 03 — swipe deck: the AI sorts cards into 提案 / 保留; the user can drag or use the buttons */
  function swDemo(root) {
    const cards = qsa('.w5sw__card', root), pileK = qs('.w5sw__pile--keep', root), pileP = qs('.w5sw__pile--prop', root);
    const DX = 170, MINI = 0.36;
    let order = [], piles = { keep: [], prop: [] }, gen = 0, userAt = 0, decided = null;
    const pos = (c, t) => { c.style.transform = t; };
    function restack() {
      order.forEach((c, i) => { c.style.zIndex = 20 - i; c.classList.toggle('is-top', i === 0); c.style.opacity = i > 3 ? 0 : 1;
        pos(c, `translate(0px, ${i * 9}px) scale(${1 - i * 0.045})`); });
      ['keep', 'prop'].forEach((d) => piles[d].forEach((c, i) => { c.classList.remove('is-top'); c.classList.add('is-mini'); c.style.zIndex = 2 + i;
        pos(c, `translate(${d === 'prop' ? DX : -DX}px, ${-26 + i * 6}px) rotate(${d === 'prop' ? 4 + i * 2 : -4 - i * 2}deg) scale(${MINI})`); }));
      qs('b', pileK).textContent = piles.keep.length; qs('b', pileP).textContent = piles.prop.length;
    }
    function stamp(c, dx) { const k = clamp(Math.abs(dx) / 110); c.style.setProperty('--op', dx > 0 ? k : 0); c.style.setProperty('--ok', dx < 0 ? k : 0);
      pileP.classList.toggle('is-hot', dx > 60); pileK.classList.toggle('is-hot', dx < -60); }
    function fly(dir) {
      const c = order.shift(); if (!c) return;
      c.classList.remove('is-drag'); stamp(c, 0); piles[dir].push(c); restack();
    }
    const reset = () => {
      order = cards.slice(); piles = { keep: [], prop: [] };
      cards.forEach((c) => { c.classList.remove('is-mini', 'is-final', 'is-drag'); c.style.setProperty('--fit', 0); stamp(c, 0); });
      restack();
    };
    const evaluate = (c) => c.style.setProperty('--fit', c.dataset.fit);
    function decide(dir) { if (!order.length) return; evaluate(order[0]); decided = dir; userAt = performance.now(); fly(dir); }
    async function finale() {
      const best = cards.reduce((a, b) => (+b.dataset.fit > +a.dataset.fit ? b : a));
      ['keep', 'prop'].forEach((d) => { piles[d] = piles[d].filter((c) => c !== best); });
      restack();
      best.classList.remove('is-mini'); best.classList.add('is-final'); best.style.zIndex = 40; evaluate(best); pos(best, 'translate(0px, 0px) scale(1)');
    }
    async function run() {
      const g = ++gen; reset(); await sleep(700);
      while (order.length) {
        if (g !== gen) return;
        const c = order[0]; decided = null;
        evaluate(c); await sleep(950); if (g !== gen) return;
        if (decided || order[0] !== c) continue;
        while (performance.now() - userAt < 2500) { await sleep(200); if (g !== gen) return; }
        if (order[0] !== c) continue;
        const dir = +c.dataset.fit >= 0.7 ? 'prop' : 'keep';
        stamp(c, dir === 'prop' ? 110 : -110); await sleep(500); if (g !== gen) return;
        if (order[0] === c) fly(dir);
        pileP.classList.remove('is-hot'); pileK.classList.remove('is-hot');
        await sleep(620);
      }
      await sleep(300); finale();
      await sleep(3400); if (g === gen) run();
    }
    /* drag the top card */
    cards.forEach((c) => {
      c.addEventListener('pointerdown', (e) => {
        if (!c.classList.contains('is-top')) return;
        const x0 = e.clientX, y0 = e.clientY, s = (root.getBoundingClientRect().width / root.offsetWidth) || 1; let dx = 0;
        c.setPointerCapture(e.pointerId); c.classList.add('is-drag'); userAt = performance.now(); evaluate(c);
        const mv = (ev) => { dx = (ev.clientX - x0) / s; const dy = (ev.clientY - y0) / s; userAt = performance.now(); pos(c, `translate(${dx}px, ${dy * 0.25}px) rotate(${dx * 0.06}deg)`); stamp(c, dx); };
        const up = () => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); c.classList.remove('is-drag');
          pileP.classList.remove('is-hot'); pileK.classList.remove('is-hot');
          if (Math.abs(dx) > 80) decide(dx > 0 ? 'prop' : 'keep'); else { stamp(c, 0); restack(); } };
        c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      });
    });
    qsa('.w5sw__b', root).forEach((b) => b.addEventListener('click', () => decide(b.dataset.dir)));
    return {
      start: run, stop() { gen++; },
      final() { gen++; order = []; piles = { keep: [], prop: [] };
        cards.forEach((c) => { evaluate(c); (+c.dataset.fit >= 0.7 ? piles.prop : piles.keep).push(c); });
        restack(); finale(); }
    };
  }

  /* =========================================================
     Features — expanding accordion
     ========================================================= */
  function accordion(sec) {
    const acc = qs('.w5acc', sec), panels = qsa('.w5p', acc), count = qs('.w5f__count b', sec);
    const demos = panels.map((p) => { const r = qs('[data-w5demo]', p); const t = r.dataset.w5demo; return t === 'ph' ? phDemo(r) : t === 'lc' ? lcDemo(r) : swDemo(r); });
    const STRIP = 116, GAP = 12, DUR = 7600;
    let cur = 0, vis = false, hover = false, tmo = null;
    function size() {
      if (LP.sp()) acc.style.removeProperty('--w5bw');
      else acc.style.setProperty('--w5bw', acc.clientWidth - (panels.length - 1) * (STRIP + GAP) + 'px');
      qsa('.stage-wrap', acc).forEach((w) => { const sw = parseFloat(getComputedStyle(w).getPropertyValue('--sw')) || 460; w.style.setProperty('--s', Math.min(1, w.clientWidth / sw).toFixed(4)); });
    }
    function arm() {
      clearTimeout(tmo); panels.forEach((p) => p.classList.remove('is-timing'));
      if (LP.reduced || !vis || hover) return;
      const p = panels[cur]; void p.offsetWidth; p.style.setProperty('--dur', DUR + 'ms'); p.classList.add('is-timing');
      tmo = setTimeout(() => activate((cur + 1) % panels.length), DUR);
    }
    function activate(i, opts = {}) {
      if (i === cur && !opts.force) { arm(); return; }
      demos[cur].stop();
      cur = i;
      panels.forEach((p, k) => { p.classList.toggle('is-on', k === i); qs('.w5p__strip', p).setAttribute('aria-expanded', k === i); });
      count.textContent = String(i + 1).padStart(2, '0');
      if (LP.reduced) demos[i].final(); else if (vis) demos[i].start();
      arm();
    }
    panels.forEach((p, i) => {
      qs('.w5p__strip', p).addEventListener('click', () => activate(i));
      let ht = null;
      p.addEventListener('pointerenter', () => { if (LP.sp() || p.classList.contains('is-on')) return; ht = setTimeout(() => activate(i), 140); });
      p.addEventListener('pointerleave', () => clearTimeout(ht));
    });
    acc.addEventListener('pointerenter', () => { if (LP.sp()) return; hover = true; acc.classList.add('is-paused'); clearTimeout(tmo); });
    acc.addEventListener('pointerleave', () => { hover = false; acc.classList.remove('is-paused'); arm(); });
    qs('.w5f__arw--prev', sec).addEventListener('click', () => activate((cur + panels.length - 1) % panels.length));
    qs('.w5f__arw:not(.w5f__arw--prev)', sec).addEventListener('click', () => activate((cur + 1) % panels.length));
    qsa('[data-go]').forEach((b) => b.addEventListener('click', () => activate(+b.dataset.go)));
    window.addEventListener('resize', size); size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    const q0 = +(new URLSearchParams(location.search).get('w5f') || 0);
    if (q0 > 0 && q0 < panels.length) { cur = q0; panels.forEach((p, k) => p.classList.toggle('is-on', k === q0)); count.textContent = String(q0 + 1).padStart(2, '0'); }
    if (LP.reduced) { demos[cur].final(); return; }
    let started = false;
    LP.onVisible(sec, (on) => {
      vis = on;
      if (on && !started) { started = true; demos[cur].start(); }
      arm();
    }, { threshold: 0.25 });
  }

  /* =========================================================
     Data — radial gauges
     ========================================================= */
  function gauges(sec) {
    qsa('.gauge', sec).forEach((gEl, gi) => {
      const ticks = qs('.gauge__ticks', gEl), val = qs('.gauge__val', gEl), num = qs('[data-w5n]', gEl);
      const T = 36, lines = [];
      for (let k = 0; k <= T; k++) {
        const a = (135 + 270 * k / T) * Math.PI / 180, mj = k % 6 === 0, r0 = mj ? 104 : 107, r1 = 114;
        lines.push(el('line', { x1: (120 + Math.cos(a) * r0).toFixed(1), y1: (120 + Math.sin(a) * r0).toFixed(1), x2: (120 + Math.cos(a) * r1).toFixed(1), y2: (120 + Math.sin(a) * r1).toFixed(1), class: mj ? 'mj' : '' }, ticks));
      }
      const N = +num.dataset.w5n;
      if (String(N).length >= 5) num.parentElement.classList.add('is-long');
      const paint = (e) => { val.style.setProperty('--off', (1 - e).toFixed(4)); num.textContent = Math.round(N * e); lines.forEach((l, k) => l.classList.toggle('on', k / T <= e + 0.001)); };
      if (LP.reduced) { paint(1); return; }
      paint(0);
      let done = false;
      LP.onVisible(gEl, (on) => {
        if (!on || done) return; done = true;
        const t0 = performance.now() + gi * 160, D = 2000;
        (function f(now) { const k = clamp((now - t0) / D); paint(k === 1 ? 1 : 1 - Math.pow(2, -10 * k)); if (k < 1) requestAnimationFrame(f); })(performance.now());
      }, { threshold: 0.5 });
    });
  }

  /* ---------- ignite ---------- */
  const bal = qs('.w5c .bal'); if (bal) { balance(bal); LP.borderGlow(bal, { sweepOnView: true, pad: 40 }); }
  const fs = qs('.w5f'); if (fs) accordion(fs);
  const ds = qs('.w5d'); if (ds) { gauges(ds); qsa('.gauge', ds).forEach((g, i) => LP.borderGlow(g, { sweepOnView: true, sweepDelay: 300 + i * 200 })); }
})();
