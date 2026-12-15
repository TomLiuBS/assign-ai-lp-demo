/* Demos for the redesigned サービス特長 (W1 bento): agent pipeline, voice orb, retrieval.
   Each loops while visible; ?static shows a finished frame. The visuals tilt toward the cursor. */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const visible = (el) => { const st = { on: false }; LP.onVisible(el, (on) => { st.on = on; }); return st; };
  const until = async (st) => { while (!st.on) await sleep(250); };

  /* cursor tilt on every visual panel */
  qsa('.f2vis').forEach((box) => {
    const t = qs('.tiltable', box); if (!t || LP.reduced) return;
    box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect();
      t.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2) + 'deg');
      t.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 6).toFixed(2) + 'deg'); });
    box.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- 01 agent pipeline ---------- */
  function pipe(root) {
    const slabs = qsa('.slab', root), beams = qsa('.plink__beam', root), steps = qsa('.pstep', root);
    const no = qs('.pipe__no', root), pass = qs('[data-pass]', root), rel = qs('.pipe__rel', root), log = qsa('.pipe__log li', root);
    let release = +root.dataset.rel || 70, gen = 0;
    const st = visible(root);
    const set = (i, state) => {
      slabs[i].classList.remove('is-on', 'is-done'); steps[i].classList.remove('is-on', 'is-done');
      if (state) { slabs[i].classList.add('is-' + state); steps[i].classList.add('is-' + state); }
      if (state === 'on' && rel) rel.style.setProperty('--rk', (i / (slabs.length - 1)).toFixed(3));   /* release card turns toward the running step */
      const em = qs('em', steps[i]); em.textContent = state === 'on' ? '生成中' : state === 'done' ? '完了' : '待機';
      em.classList.toggle('shimmer', state === 'on');
      log.forEach((l) => { if (+l.dataset.l === i) l.classList.toggle('is-on', state === 'done'); });
    };
    const beam = (i, on) => { if (beams[i]) beams[i].classList.toggle('is-on', on); };
    const reset = () => { slabs.forEach((_, i) => set(i, null)); beams.forEach((b) => b.classList.remove('is-on')); rel.classList.remove('is-on'); rel.style.setProperty('--rk', 0); pass.textContent = 0; };
    async function run(from) {
      const g = ++gen; reset();
      for (let i = 0; i < from; i++) set(i, 'done');
      for (let i = from; i < slabs.length; i++) {
        await until(st); if (g !== gen) return;
        set(i, 'on'); await sleep(950); if (g !== gen) return;
        set(i, 'done');
        if (i === 3) { let n = 0; const t = setInterval(() => { n += 2; pass.textContent = Math.min(24, n); if (n >= 24) clearInterval(t); }, 30); }
        beam(i, true); await sleep(380); beam(i, false); if (g !== gen) return;
      }
      release++; no.textContent = '#' + String(release).padStart(3, '0'); rel.classList.add('is-on');
      await sleep(2800); if (g !== gen) return;
      run(0);
    }
    steps.forEach((s, i) => s.addEventListener('click', () => run(i)));
    if (LP.reduced) { slabs.forEach((_, i) => set(i, 'done')); set(2, 'on'); qs('em', steps[2]).classList.remove('shimmer'); log.forEach((l) => l.classList.add('is-on')); pass.textContent = 24; no.textContent = '#' + String(release + 1).padStart(3, '0'); rel.classList.add('is-on'); return; }
    run(0);
  }

  /* ---------- 02 voice orb ---------- */
  const TX = [['年収', 0], ['は上げたいです。', -1], ['リモート', 1], ['で働けて、将来は', -1], ['マネジメント', 2], ['にも挑戦したい。', -1]];
  function orb(root) {
    const state = qs('.orbv__state em', root), time = qs('.orbv__time', root), line = qs('.orbv__line', root);
    const chips = qsa('.ochip', root), links = qsa('.orbv__links path', root), bars = qsa('.orbv__ring line', root);
    const st = visible(root);
    const CX = 260, CY = 148, R0 = 66, N = bars.length;
    const geo = bars.map((_, i) => { const a = (i / N) * Math.PI * 2 - Math.PI / 2; return [Math.cos(a), Math.sin(a)]; });
    let level = 1, gen = 0, secs = 0;
    const drawRing = (t) => {
      bars.forEach((b, i) => {
        const n = (Math.sin(t * 0.006 + i * 0.9) * 0.5 + 0.5) * (Math.sin(t * 0.0031 + i * 0.37) * 0.5 + 0.5);
        const len = 4 + level * (6 + n * 20);
        const [c, s] = geo[i];
        b.setAttribute('x2', (CX + c * (R0 + len)).toFixed(1)); b.setAttribute('y2', (CY + s * (R0 + len)).toFixed(1));
        b.setAttribute('x1', (CX + c * R0).toFixed(1)); b.setAttribute('y1', (CY + s * R0).toFixed(1));
        b.style.opacity = (0.25 + 0.6 * n * level + 0.15).toFixed(2);
      });
    };
    (function loop(t) { if (st.on && !LP.reduced) { drawRing(t); } requestAnimationFrame(loop); })(0);
    setInterval(() => { if (st.on && root.dataset.stage !== 'done') { secs++; time.textContent = '00:' + String(secs % 60).padStart(2, '0'); } }, 1000);
    const render = (n) => {
      let left = n, html = '';
      for (const [t, k] of TX) { if (left <= 0) break; const part = t.slice(0, left); left -= t.length; html += k >= 0 ? `<mark data-k="${k}">${part}</mark>` : part; }
      line.innerHTML = html;
    };
    const total = TX.reduce((a, [t]) => a + t.length, 0);
    const setStage = (cls, label, lv) => { root.dataset.stage = cls; state.textContent = label; state.classList.toggle('shimmer', cls !== 'done'); level = lv; };
    const reset = () => { chips.forEach((c) => c.classList.remove('is-on')); links.forEach((l) => l.classList.remove('is-on')); render(0); secs = 0; time.textContent = '00:00'; };
    async function run() {
      const g = ++gen; reset();
      setStage('listen', '聞き取り中', 1); await sleep(1300);
      setStage('tx', '文字起こし中', 0.85);
      for (let n = 0; n <= total; n++) { await until(st); if (g !== gen) return; render(n); await sleep(55); }
      await sleep(400); setStage('extract', '要望を抽出中', 0.45);
      for (let k = 0; k < 3; k++) { await sleep(520); if (g !== gen) return; links[k].classList.add('is-on'); await sleep(260); chips[k].classList.add('is-on'); qsa(`mark[data-k="${k}"]`, line).forEach((m) => m.classList.add('is-on')); }
      await sleep(700); setStage('done', '支援方針に反映', 0.2);
      await sleep(3000); if (g !== gen) return; run();
    }
    chips.forEach((c) => {
      c.addEventListener('pointerenter', () => qsa(`mark[data-k="${c.dataset.k}"]`, line).forEach((m) => m.classList.add('is-hl')));
      c.addEventListener('pointerleave', () => qsa('mark', line).forEach((m) => m.classList.remove('is-hl')));
    });
    if (LP.reduced) { level = 0.7; drawRing(1200); render(total); chips.forEach((c) => c.classList.add('is-on')); links.forEach((l) => l.classList.add('is-on')); qsa('mark', line).forEach((m) => m.classList.add('is-on')); setStage('done', '支援方針に反映', 0.7); time.textContent = '04:12'; return; }
    run();
  }

  /* ---------- 03 retrieval ---------- */
  const Q = '事業企画 × リモート × 年収アップ';
  function ret(root) {
    const qt = qs('.ret__qt', root), up = qsa('.lk--up', root), dn = qsa('.lk--dn', root), cards = qsa('.rcard', root), ans = qs('.ret__ans', root);
    const st = visible(root);
    let gen = 0;
    const reset = () => { qt.textContent = ''; root.classList.remove('is-ranked'); [...up, ...dn].forEach((l) => l.classList.remove('is-on')); cards.forEach((c) => { c.classList.remove('is-on', 'is-top'); c.style.setProperty('--fit', 0); }); ans.classList.remove('is-on'); };
    async function run() {
      const g = ++gen; reset(); await sleep(400);
      for (let n = 0; n <= Q.length; n++) { await until(st); if (g !== gen) return; qt.textContent = Q.slice(0, n); await sleep(65); }
      await sleep(300);
      for (let i = 0; i < cards.length; i++) { if (g !== gen) return; up[i].classList.add('is-on'); await sleep(200); cards[i].classList.add('is-on'); cards[i].style.setProperty('--fit', cards[i].dataset.fit); await sleep(320); }
      await sleep(600); if (g !== gen) return;
      root.classList.add('is-ranked'); cards[0].classList.add('is-top');
      dn.forEach((l) => l.classList.add('is-on'));
      await sleep(550); ans.classList.add('is-on');
      await sleep(+root.dataset.hold || 3400); if (g !== gen) return; run();   /* data-hold: W11 keeps the proposal up longer (its AI draft) */
    }
    cards.forEach((c) => {
      c.addEventListener('pointerenter', () => root.classList.add('is-peek'));
      c.addEventListener('pointerleave', () => root.classList.remove('is-peek'));
    });
    if (LP.reduced) { qt.textContent = Q; [...up, ...dn].forEach((l) => l.classList.add('is-on')); cards.forEach((c) => { c.classList.add('is-on'); c.style.setProperty('--fit', c.dataset.fit); }); root.classList.add('is-ranked'); cards[0].classList.add('is-top'); ans.classList.add('is-on'); return; }
    let started = false;
    LP.onVisible(root, (on) => { if (on && !started) { started = true; run(); } });
  }

  qsa('[data-demo="pipe"]').forEach(pipe);
  qsa('[data-demo="orb"]').forEach(orb);
  qsa('[data-demo="ret"]').forEach(ret);
})();
