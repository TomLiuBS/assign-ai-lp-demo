/* W8 Glass — Concept parallax, fanned feature deck, three feature visuals, data tiles.
   Uses LP helpers from js/lp.js (reduced / sp / borderGlow). ?static → finished frames. */
(function () {
  const LP = window.LP || {};
  const qs = (s, r = document) => r.querySelector(s);
  const qsa = (s, r = document) => [...r.querySelectorAll(s)];
  const RED = !!LP.reduced;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const onVisible = (el, cb, th) => new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold: th || 0.2 }).observe(el);

  /* ---------- Concept: glass layers drift with the pointer ---------- */
  const cStage = qs('.w8c__stage');
  if (cStage && !RED) {
    const sec = cStage.closest('section');
    let tx = 0, ty = 0;
    sec.addEventListener('pointermove', (e) => {
      if (LP.sp && LP.sp()) return;
      const r = cStage.getBoundingClientRect();
      tx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1.4, 1.4);
      ty = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1.4, 1.4);
      cStage.style.setProperty('--mx', tx.toFixed(3)); cStage.style.setProperty('--my', ty.toFixed(3));
    });
    sec.addEventListener('pointerleave', () => { cStage.style.setProperty('--mx', 0); cStage.style.setProperty('--my', 0); });
  }
  const front = qs('.w8g--front');
  if (front && LP.borderGlow) LP.borderGlow(front, { sweepOnView: true, pad: 40, sweepDelay: 900 });

  /* ---------- Features: a hand of glass cards ---------- */
  const deck = qs('.w8deck');
  if (deck) {
    const cards = qsa('.w8card', deck);
    const cur = qs('[data-w8-cur]');
    let order = cards.map((_, i) => i), busy = false;
    cards.forEach((c) => {
      const no = qs('.w8card__no b', c), cat = qs('.w8card__no em', c);
      c.dataset.peek = `${no ? no.textContent : ''}  ${cat ? cat.textContent : ''}`.trim();
      if (LP.borderGlow) LP.borderGlow(c, { sweepOnView: c.dataset.i === '0', pad: 44, sweepDelay: 1200 });
    });
    const paint = () => {
      order.forEach((k, pos) => { cards[k].dataset.pos = pos; cards[k].setAttribute('aria-hidden', pos ? 'true' : 'false'); });
      if (cur) cur.textContent = String(order[0] + 1).padStart(2, '0');
    };
    const go = (k) => {
      if (k === order[0] || busy) return;
      const prev = cards[order[0]], next = cards[k];
      order = [0, 1, 2].map((j) => (k + j) % cards.length);
      if (!RED && !(LP.sp && LP.sp())) {
        busy = true;
        next.classList.add('is-lift'); prev.classList.add('is-drop');
        /* swap the stacking once the lifted card has cleared the front one */
        setTimeout(paint, 300);
        setTimeout(() => { next.classList.remove('is-lift'); prev.classList.remove('is-drop'); busy = false; }, 920);
      } else paint();
    };
    deck._go = go;
    /* deep link: #f2 / #f3 opens the deck on that card */
    const hk = cards.findIndex((c) => '#' + c.id === location.hash);
    if (hk > 0) order = [0, 1, 2].map((j) => (hk + j) % cards.length);
    paint();
    cards.forEach((c, k) => c.addEventListener('click', (e) => { if (+c.dataset.pos !== 0) { e.preventDefault(); go(k); } }));
    const step = (d) => go((order[0] + d + cards.length) % cards.length);
    const prevB = qs('.w8f__arw--prev'), nextB = qsa('.w8f__arw').find((b) => b !== prevB);
    prevB && prevB.addEventListener('click', () => step(-1));
    nextB && nextB.addEventListener('click', () => step(1));
    deck.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    document.addEventListener('click', (e) => { const t = e.target.closest('[data-go]'); if (t) setTimeout(() => go(+t.dataset.go), RED ? 0 : 500); });
    if (RED) deck.classList.add('is-fan');
    else onVisible(deck, (on) => { if (on) setTimeout(() => deck.classList.add('is-fan'), 500); }, 0.35);
  }

  /* ---------- 01 BEFORE / AFTER compare slider ---------- */
  qsa('[data-w8="ba"]').forEach((root) => {
    const h = qs('.w8ba__handle', root);
    let x = 50, drag = false, auto = 0;
    const set = (v) => { x = clamp(v, 0, 100); root.style.setProperty('--x', x.toFixed(2)); h.setAttribute('aria-valuenow', Math.round(x)); };
    const fromEvent = (e) => { const r = root.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    root.addEventListener('pointerdown', (e) => {
      if (+root.closest('.w8card').dataset.pos !== 0 && !(LP.sp && LP.sp())) return;
      drag = true; cancelAnimationFrame(auto); root.setPointerCapture(e.pointerId); fromEvent(e); e.stopPropagation();
    });
    root.addEventListener('pointermove', (e) => { if (drag) fromEvent(e); });
    root.addEventListener('pointerup', () => { drag = false; });
    root.addEventListener('pointercancel', () => { drag = false; });
    h.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { set(x - 5); e.preventDefault(); e.stopPropagation(); } if (e.key === 'ArrowRight') { set(x + 5); e.preventDefault(); e.stopPropagation(); } });
    set(50);
    if (RED) return;
    /* one slow sweep on view: reveal the design, then the code, settle in the middle */
    const keys = [[0, 50], [0.32, 14], [0.72, 86], [1, 50]], dur = 3600;
    let done = false;
    onVisible(root, (on) => {
      if (!on || done) return; done = true;
      setTimeout(() => {
        const t0 = performance.now();
        (function tick(now) {
          if (drag) return;
          const k = Math.min((now - t0) / dur, 1);
          let i = 0; while (i < keys.length - 2 && k > keys[i + 1][0]) i++;
          const [a0, v0] = keys[i], [a1, v1] = keys[i + 1], f = (k - a0) / (a1 - a0);
          const e = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
          set(v0 + (v1 - v0) * e);
          if (k < 1) auto = requestAnimationFrame(tick);
        })(performance.now());
      }, 900);
    }, 0.5);
  });

  /* ---------- 02 VOICE → CHECKLIST ---------- */
  const KW = ['年収', 'リモート', 'マネジメント'];
  qsa('[data-w8="voice"]').forEach((root) => {
    const bars = qsa('.w8vm__wave i', root), wave = qs('.w8vm__wave', root), tEl = qs('[data-w8-t]', root);
    const line = qs('.w8vm__line', root), items = qsa('.w8vm__list li', root), play = qs('.w8vm__play', root);
    const TOTAL = 64, RUN = 9000, HOLD = 2600;
    let p = 0, playing = !RED, vis = false, last = 0, hover = null, snip = null, holdT = 0;
    const quote = (li) => { const q = qs('small', li).textContent, k = KW[+li.dataset.k]; return q.replace(k, `<mark>${k}</mark>`); };
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const draw = () => {
      const hp = snip ? snip.p : p;
      wave.style.setProperty('--p', hp.toFixed(4));
      tEl.textContent = fmt(hp * TOTAL);
      bars.forEach((b, i) => {
        const f = i / bars.length;
        b.classList.toggle('is-on', !snip && f < p);
        b.classList.toggle('is-hl', !!snip && f >= snip.a && f < snip.p);
      });
      let said = null;
      items.forEach((li) => { const on = p >= +li.dataset.at; li.classList.toggle('is-on', on || li === hover); if (on) said = li; });
      const show = hover || said;
      const html = show ? quote(show) : '…';
      if (line._h !== html) { line._h = html; line.innerHTML = html; }
      root.classList.toggle('is-play', playing && !hover);
    };
    let running = false;
    const loop = (now) => {
      if (!vis) { running = false; return; }
      const dt = Math.min(now - (last || now), 64); last = now;
      if (snip) { snip.p = Math.min(snip.b, snip.p + dt / 1400 * (snip.b - snip.a) * 1.6); }
      else if (playing && !hover) {
        if (p < 1) p = Math.min(1, p + dt / RUN);
        else if ((holdT += dt) > HOLD) { p = 0; holdT = 0; }
      }
      draw(); requestAnimationFrame(loop);
    };
    play.addEventListener('click', (e) => { e.stopPropagation(); playing = !playing; if (playing && p >= 1) { p = 0; holdT = 0; } draw(); });
    items.forEach((li) => {
      li.addEventListener('pointerenter', () => { hover = li; const at = +li.dataset.at; snip = RED ? null : { a: Math.max(0, at - 0.1), b: Math.min(1, at + 0.06), p: Math.max(0, at - 0.1) }; if (RED) draw(); });
      li.addEventListener('pointerleave', () => { hover = null; snip = null; if (RED) draw(); });
    });
    if (RED) { p = 1; playing = false; draw(); return; }
    draw();
    onVisible(root, (on) => { vis = on; last = 0; if (on && !running) { running = true; requestAnimationFrame(loop); } });
  });

  /* ---------- 03 FUNNEL ---------- */
  qsa('[data-w8="funnel"]').forEach((root) => {
    const st = qsa('.w8fn__stages li', root), out = qs('.w8fn__out', root), note = qs('[data-w8-note]', root);
    const txt = (li) => qs('span', li).textContent;
    let s = -1, timer = 0, vis = false, hov = false;
    const show = (k) => {
      st.forEach((li, j) => { li.classList.toggle('is-lit', j <= k); li.classList.remove('is-scan'); });
      if (st[k]) { void st[k].offsetWidth; st[k].classList.add('is-scan'); note.textContent = txt(st[k]); }
      out.classList.toggle('is-on', k >= st.length - 1);
    };
    const tick = () => {
      clearTimeout(timer); if (!vis || hov) return;
      s = s >= st.length - 1 ? -1 : s + 1;
      if (s === -1) { st.forEach((li) => li.classList.remove('is-lit')); out.classList.remove('is-on'); note.textContent = txt(st[0]); timer = setTimeout(tick, 700); return; }
      show(s); timer = setTimeout(tick, s === st.length - 1 ? 3600 : 950);
    };
    st.forEach((li) => {
      li.addEventListener('pointerenter', () => { hov = true; clearTimeout(timer); note.textContent = txt(li); li.classList.add('is-scan'); });
      li.addEventListener('pointerleave', () => { hov = false; li.classList.remove('is-scan'); if (!RED) timer = setTimeout(tick, 600); else note.textContent = txt(st[st.length - 1]); });
    });
    if (RED) { st.forEach((li) => li.classList.add('is-lit')); out.classList.add('is-on'); note.textContent = txt(st[st.length - 1]); return; }
    onVisible(root, (on) => { vis = on; clearTimeout(timer); if (on) timer = setTimeout(tick, 500); }, 0.4);
  });

  /* ---------- Data: refraction sheen + glow on each glass tile ---------- */
  qsa('.w8tile').forEach((t, i) => {
    const sh = document.createElement('span'); sh.className = 'w8tile__sheen'; sh.setAttribute('aria-hidden', 'true');
    sh.style.setProperty('--sd', `${-i * 1.6}s`); t.prepend(sh);
    if (LP.borderGlow) LP.borderGlow(t, { sweepOnView: i === 1, pad: 40, sweepDelay: 700 });
  });
})();
