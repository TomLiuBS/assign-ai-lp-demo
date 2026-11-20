/* W3 Stream — vertical scrollytelling: concept sentences light up on scroll, features swap
   in a sticky stage (stacked on SP / ?static), data columns fill upward.
   Demos: 01 git log (branches merge, CI runs, release tags), 02 topic timeline
   (playhead lights topics → 要望 bars), 03 AI-sorted job table (filters re-rank rows). */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- concept: sentences + rail ---------- */
  const concept = qs('.w3c'), sents = qsa('.w3c__s'), cflow = qs('.w3c__flow');
  function conceptScroll() {
    const vh = innerHeight;
    sents.forEach((el) => {
      const r = el.getBoundingClientRect(), c = r.top + r.height / 2;
      const k = clamp((vh * 0.82 - c) / (vh * 0.28), 0, 1);
      el.style.setProperty('--k', k.toFixed(3)); el.classList.toggle('is-on', k > 0.6);
    });
    const fr = cflow.getBoundingClientRect();
    cflow.style.setProperty('--cp', clamp((vh * 0.62 - fr.top) / fr.height, 0, 1).toFixed(3));
  }

  /* ---------- features: sticky stage or stacked ---------- */
  const feat = qs('.w3f'), steps = qsa('.w3f__step'), frame = qs('.w3f__frame'), count = qs('.w3f__count b'), fsteps = qs('.w3f__steps');
  const visEls = steps.map((s) => qs('.w3f__vis', s));
  let mode = '', active = -1;
  const demos = [];
  function layout() {
    const want = LP.reduced || LP.sp() ? 'stack' : 'sticky';
    if (want === mode) return;
    mode = want;
    feat.classList.toggle('is-sticky', mode === 'sticky'); feat.classList.toggle('is-stack', mode === 'stack');
    visEls.forEach((v, i) => { if (mode === 'sticky') frame.appendChild(v); else steps[i].appendChild(v); v.classList.toggle('is-on', mode === 'stack'); });
    active = -1;
    window.dispatchEvent(new Event('resize'));   // re-scale the moved stages (lp.js)
    featScroll();
  }
  function setActive(i) {
    if (i === active) return; active = i;
    steps.forEach((s, j) => s.classList.toggle('is-on', j === i));
    if (mode === 'sticky') visEls.forEach((v, j) => v.classList.toggle('is-on', j === i));
    if (count) count.textContent = '0' + (i + 1);
    if (mode === 'sticky' && demos[i]) demos[i].restart();
  }
  function featScroll() {
    const vh = innerHeight, mid = vh * 0.5;
    let best = 0, bd = Infinity;
    steps.forEach((s, i) => { const r = s.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
    if (mode === 'sticky') setActive(best); else steps.forEach((s) => s.classList.add('is-on'));
    const fr = fsteps.getBoundingClientRect();
    fsteps.style.setProperty('--fp', clamp((mid - fr.top) / fr.height, 0, 1).toFixed(3));
  }

  /* ---------- 01 git log ---------- */
  function git(root) {
    const rows = qsa('.git__row', root), mks = qsa('.git__mk', root);
    const prog = qs('.git__prog', root), pass = qs('[data-pass]', root), ci = qs('.git__ci em', root);
    const vis = { on: false }; LP.onVisible(root, (on) => { vis.on = on; });
    let gen = 0, tests = 0;
    const reset = () => { root.classList.remove('is-drawn'); rows.forEach((r) => r.classList.remove('is-in', 'is-run', 'is-ok')); mks.forEach((m) => m.classList.remove('is-in')); prog.style.setProperty('--p', 0); ci.textContent = '実行中'; };
    async function run() {
      const g = ++gen; reset(); await sleep(60); if (g !== gen) return;
      root.classList.add('is-drawn');
      for (let i = rows.length - 1; i >= 0; i--) {
        while (!vis.on) { await sleep(250); if (g !== gen) return; }
        await sleep(i === rows.length - 1 ? 200 : 460); if (g !== gen) return;
        rows[i].classList.add('is-in'); mks[i].classList.add('is-in');
        if (rows[i].classList.contains('git__row--ci')) {
          rows[i].classList.add('is-run'); prog.style.setProperty('--p', 0.35); await sleep(520); prog.style.setProperty('--p', 0.8); await sleep(520); if (g !== gen) return;
          rows[i].classList.remove('is-run'); rows[i].classList.add('is-ok'); ci.textContent = '成功'; prog.style.setProperty('--p', 1); tests += 24; pass.textContent = tests;
        }
      }
      await sleep(3200); if (g !== gen) return; run();
    }
    rows.forEach((r) => { r.addEventListener('pointerenter', () => { root.dataset.hl = r.dataset.lane; }); r.addEventListener('pointerleave', () => { delete root.dataset.hl; }); });
    if (LP.reduced) { root.classList.add('is-drawn'); rows.forEach((r) => r.classList.add('is-in')); mks.forEach((m) => m.classList.add('is-in')); qs('.git__row--ci', root).classList.add('is-ok'); ci.textContent = '成功'; prog.style.setProperty('--p', 1); pass.textContent = 24; return { restart() {} }; }
    let started = false;
    LP.onVisible(root, (on) => { if (on && !started) { started = true; run(); } });
    return { restart() { started = true; run(); } };
  }

  /* ---------- 02 topic timeline ---------- */
  function topic(root) {
    const segs = qsa('.tl__seg', root), lanes = qsa('.tl__lane', root), needs = qsa('.tl__need', root), lanesEl = qs('.tl__lanes', root), stamp = qs('.tl__head em', root);
    const target = [0.86, 0.72, 0.6];
    const T = 11, PLAY = 8.4;
    let t = 0, vis = false, last = 0, running = false;
    function apply() {
      const p = clamp(t / PLAY, 0, 1);
      lanesEl.style.setProperty('--p', p.toFixed(4));
      const sec = Math.round(p * 270); stamp.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
      lanes.forEach((ln, li) => {
        const ss = qsa('.tl__seg', ln); let lit = 0;
        ss.forEach((s) => { const on = p * 100 >= +s.dataset.a; s.classList.toggle('is-on', on); if (on) lit++; });
        const f = ss.length ? (lit / ss.length) * target[li] : 0;
        needs[li].style.setProperty('--f', f.toFixed(3)); needs[li].classList.toggle('is-on', lit > 0);
        qs('em', needs[li]).textContent = lit === 0 ? '待機' : lit < ss.length ? '解析中' : '抽出';
      });
    }
    function loop(now) {
      if (!vis) { running = false; last = 0; return; }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      t += dt; if (t > T) t = 0;
      apply(); requestAnimationFrame(loop);
    }
    lanes.forEach((ln, i) => {
      ln.addEventListener('pointerenter', () => { root.dataset.hl = i; ln.classList.add('is-hl'); needs[i].classList.add('is-hl'); });
      ln.addEventListener('pointerleave', () => { delete root.dataset.hl; ln.classList.remove('is-hl'); needs[i].classList.remove('is-hl'); });
    });
    if (LP.reduced) { t = PLAY; apply(); return { restart() {} }; }
    LP.onVisible(root, (on) => { vis = on; if (on && !running) { running = true; requestAnimationFrame(loop); } });
    apply();
    return { restart() { t = 0; } };
  }

  /* ---------- 03 AI-sorted table ---------- */
  function table(root) {
    const chips = qsa('.tb__chip', root), heads = qsa('.tb__head span[data-f]', root), rows = qsa('.tb__row', root), ans = qs('.tb__ans', root);
    const vals = rows.map((r) => r.dataset.v.split(',').map(Number));
    const on = [false, false, false];
    let gen = 0, manualUntil = 0;
    const vis = { on: false }; LP.onVisible(root, (v) => { vis.on = v; });
    function sort(final) {
      chips.forEach((c, k) => c.classList.toggle('is-on', on[k]));
      heads.forEach((h) => h.classList.toggle('is-on', on[+h.dataset.f]));
      const n = on.filter(Boolean).length;
      const score = vals.map((v) => v.reduce((a, x, k) => a + (on[k] ? x : 0), 0));
      const order = rows.map((_, i) => i).sort((a, b) => (n ? score[b] - score[a] : a - b));
      order.forEach((ri, pos) => rows[ri].style.setProperty('--y', pos));
      rows.forEach((r, i) => {
        qsa('.tb__c', r).forEach((c, k) => c.classList.toggle('is-on', on[k]));
        r.style.setProperty('--fit', n ? (score[i] / n).toFixed(3) : 0);
        r.classList.toggle('is-top', !!final && order[0] === i);
      });
      ans.classList.toggle('is-on', !!final);
    }
    async function run() {
      const g = ++gen; on.fill(false); sort(false);
      for (let k = 0; k < 3; k++) {
        await sleep(1300);
        while (!vis.on || Date.now() < manualUntil) { await sleep(300); if (g !== gen) return; }
        if (g !== gen) return; on[k] = true; sort(false);
      }
      await sleep(900); if (g !== gen) return; sort(true);
      await sleep(3400); if (g !== gen) return; run();
    }
    chips.forEach((c, k) => c.addEventListener('click', () => {
      gen++; manualUntil = Date.now() + 9000; on[k] = !on[k];
      const all = on.every(Boolean); sort(all);
      setTimeout(() => { if (Date.now() >= manualUntil) run(); }, 9200);
    }));
    if (LP.reduced) { on.fill(true); sort(true); return { restart() {} }; }
    let started = false;
    LP.onVisible(root, (v) => { if (v && !started) { started = true; run(); } });
    return { restart() { started = true; if (Date.now() >= manualUntil) run(); } };
  }

  /* ---------- wire up ---------- */
  const map = { git, topic, table };
  visEls.forEach((v) => { const d = qs('[data-demo3]', v); demos.push(map[d.dataset.demo3](d)); });
  qsa('.w3vis').forEach((el) => LP.borderGlow(el, { sweepOnView: true, pad: 44 }));

  /* data columns fill when they enter */
  qsa('.w3d__col').forEach((c) => { if (LP.reduced) c.classList.add('is-in'); else LP.onVisible(c, (on) => { if (on) c.classList.add('is-in'); }, { threshold: 0.35 }); });

  function onScroll() { conceptScroll(); featScroll(); }
  layout();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { layout(); onScroll(); });
  if (LP.reduced) concept.classList.add('is-flat');
  onScroll();
})();
