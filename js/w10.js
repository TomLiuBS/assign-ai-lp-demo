/* W10 Vortex — cinematic Concept / Features / Data.
   The section markup lives in v3-w10-vortex.html. This file builds the type ring, the chapter rail,
   the three chapter visuals (01 code rain → component, 02 voice ring → persona, 03 match reels)
   and the odometer figures. Visuals run only while their chapter is on screen; ?static and
   reduced motion get the finished frame. */
(function () {
  const LP = window.LP;
  if (!LP) return;
  const { qs, qsa } = LP;
  const STILL = LP.reduced;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const lerp = (a, b, k) => a + (b - a) * k;
  const out3 = (x) => 1 - (1 - x) ** 3;
  const io3 = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const back = (x, s = 0.9) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
  const rnd = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  if (STILL) document.documentElement.classList.add('w10-still');

  /* ---------- colours: section tokens → canvas rgba ---------- */
  const probe = document.createElement('canvas').getContext('2d');
  function rgb(v) {
    probe.fillStyle = '#000'; probe.fillStyle = (v || '').trim() || '#000';
    const s = probe.fillStyle;
    if (s[0] === '#') return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
    const m = s.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]];
  }
  function colors(el) {
    const cs = getComputedStyle(el), g = (k) => rgb(cs.getPropertyValue(k));
    return { acc: g('--acc'), acc2: g('--acc-2'), tint: g('--acc-tint'), txt: g('--txt'), txt2: g('--txt-2'), txt3: g('--txt-3'), light: !!el.closest('.t-light') };
  }
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${(c[3] * a).toFixed(3)})`;
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
  function canvas(el, w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
    const ctx = el.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return ctx;
  }

  /* ---------- one shared rAF loop; time-based so a throttled tab keeps real speed ---------- */
  const loops = new Set(); let raf = 0, last = 0;
  function frame() {
    const now = performance.now(), dt = Math.min(0.5, Math.max(0, (now - last) / 1000)); last = now;
    loops.forEach((f) => f(dt));
    raf = loops.size ? requestAnimationFrame(frame) : 0;
  }
  const play = (f) => { if (loops.has(f)) return; loops.add(f); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const halt = (f) => loops.delete(f);
  /* class toggles that only touch the DOM when the state changes */
  const flagger = (el) => { const st = {}; return (c, on) => { if (st[c] !== on) { st[c] = on; el.classList.toggle(c, on); } }; };

  /* =========================================================
     Concept — type ring
     ========================================================= */
  function concept() {
    const sec = qs('#concept'), host = sec && qs('.w10ring', sec);
    if (!host) return;
    const JP = '人 × 技術 × 価値の向上 × ', EN = 'HUMAN × TECHNOLOGY × VALUE × ';
    const path = (id, r) => `<path id="${id}" d="M${500 - r},500a${r},${r} 0 1,1 ${2 * r},0a${r},${r} 0 1,1 ${-2 * r},0"/>`;
    const text = (id, r, s, n, cls) => `<text class="${cls}"><textPath href="#${id}" textLength="${(2 * Math.PI * r - 3).toFixed(1)}" lengthAdjust="spacing">${s.repeat(n)}</textPath></text>`;
    host.innerHTML = `
      <div class="w10ring__spin">
        <div class="w10ring__rot">
          <svg viewBox="0 0 1000 1000"><defs>${path('w10-p1', 440)}</defs>
            <circle class="w10ring__ln" cx="500" cy="500" r="400"/><circle class="w10ring__ln" cx="500" cy="500" r="488"/>
            ${text('w10-p1', 440, JP, 6, 'w10ring__t')}</svg>
          <div class="w10ring__hi"><svg viewBox="0 0 1000 1000"><defs>${path('w10-p2', 440)}</defs>${text('w10-p2', 440, JP, 6, 'w10ring__t')}</svg></div>
        </div>
        <div class="w10ring__rot2"><svg viewBox="0 0 1000 1000"><defs>${path('w10-p3', 352)}</defs>${text('w10-p3', 352, EN, 5, 'w10ring__en')}</svg></div>
        <i class="w10ring__comet w10ring__comet--a"></i><i class="w10ring__comet w10ring__comet--b"></i>
      </div>`;
    if (STILL) return;
    let top = 0, h = 1, w = 1, vh = innerHeight, on = false, sr = '';
    const measure = () => { const r = sec.getBoundingClientRect(); top = r.top + scrollY; h = r.height; w = r.width; vh = innerHeight; };
    measure(); addEventListener('resize', measure); addEventListener('load', measure);
    const spin = qs('.w10ring__spin', host);
    function onScroll() {
      if (!on) return;
      const p = clamp((scrollY + vh - top) / (vh + h), 0, 1), v = ((p - 0.5) * 70).toFixed(1);
      if (v !== sr) { sr = v; spin.style.setProperty('--sr', v + 'deg'); }
    }
    addEventListener('scroll', onScroll, { passive: true });
    LP.onVisible(sec, (v) => { on = v; sec.classList.toggle('is-live', v); if (v) onScroll(); }, { threshold: 0 });
    sec.addEventListener('pointermove', (e) => {
      if (LP.sp()) return;
      const x = e.clientX / w - 0.5, y = (e.clientY - (top - scrollY)) / h - 0.5;
      host.style.setProperty('--tx', (x * 14).toFixed(2) + 'deg'); host.style.setProperty('--ty', (-y * 10).toFixed(2) + 'deg');
    });
    sec.addEventListener('pointerleave', () => { host.style.setProperty('--tx', '0deg'); host.style.setProperty('--ty', '0deg'); });
  }

  /* =========================================================
     01 — code rain condenses into a component
     ========================================================= */
  function rainVis(root) {
    const W = 720, H = 540, ctx = canvas(qs('canvas', root), W, H), flag = flagger(root);
    const cmp = qs('.w10cmp', root), card = qs('.w10cmp__card', root), cnt = qs('[data-n]', root);
    const TOK = ['<Card>', 'props', '=>', 'test()', '{ }', 'map()', 'rules', 'figma', 'const', 'type', 'expect', '</>', 'job.id', 'chip', 'render', 'token', 'diff', 'lint', 'ci', 'merge', 'ui.btn', 'snap', '✓', 'fix:'];
    const FONT = '500 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', ROW = 22, N = 15;
    const r = rnd(11), cols = [];
    for (let i = 0; i < N; i++) cols.push({ x: 30 + i * (660 / (N - 1)), y: r() * (H + 120), v: 70 + r() * 80, len: 7 + Math.floor(r() * 7), o: Math.floor(r() * 64), tok: Array.from({ length: 16 }, () => Math.floor(r() * TOK.length)) });
    let C = colors(root), t = 0, kk = 0, al = 1, n = -1, CX = 360, TOP = 192;
    const measure = () => { CX = cmp.offsetLeft + card.offsetWidth / 2; TOP = cmp.offsetTop; };
    function draw(dt) {
      const k = io3(seg(t, 1.3, 2.7)), a = 1 - 0.5 * seg(t, 2.8, 3.8);
      kk += (k - kk) * (1 - Math.exp(-dt * 5)); al += (a - al) * (1 - Math.exp(-dt * 4));
      ctx.clearRect(0, 0, W, H); ctx.font = FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const c of cols) {
        c.y += c.v * dt * (1 + kk * 0.5);
        if (c.y - c.len * ROW > H) { c.y = -10 - r() * 90; c.len = 7 + Math.floor(r() * 7); c.o = (c.o + 5) % 64; }
        for (let j = 0; j < c.len; j++) {
          const y = c.y - j * ROW; if (y < -12 || y > H + 12) continue;
          const f = clamp(y / TOP, 0, 1) ** 1.6;                         /* streams bend in as they near the card */
          const x = lerp(c.x, CX + (c.x - CX) * 0.16, kk * f);
          let A = (j === 0 ? 1 : 0.62 * (1 - j / c.len)) * al;
          if (y > TOP - 4) A *= 1 - kk * clamp((y - TOP + 4) / 24, 0, 1); /* swallowed by the component */
          if (A < 0.02) continue;
          const hot = j === 0 || (kk > 0.25 && y > TOP - 72);
          ctx.fillStyle = rgba(hot ? C.acc : C.txt3, A * (C.light && !hot ? 0.9 : 1));
          ctx.fillText(TOK[c.tok[(j + c.o) % 16]], x, y);
        }
      }
    }
    function stage() {
      flag('is-edge', t >= 1.9); flag('is-built', t >= 2.6); flag('is-test', t >= 3.3);
      const v = Math.round(70 * out3(seg(t, 3.3, 4.6))); if (v !== n) { n = v; cnt.textContent = v; }
    }
    root.addEventListener('pointerenter', () => { if (!STILL && t > 3.4) t = 0.6; });   /* hover: the stream re-forms */
    return {
      step(dt) { t += dt; stage(); draw(dt); },
      replay() { measure(); t = 0; kk = 0; al = 1; stage(); },
      still() { measure(); t = 9; kk = 1; al = 0.62; stage(); draw(0); },
      theme() { C = colors(root); if (STILL) draw(0); }
    };
  }

  /* =========================================================
     02 — a voice ring listens, then folds into a persona card
     ========================================================= */
  function voiceVis(root) {
    const W = 720, H = 540, ctx = canvas(qs('canvas', root), W, H), flag = flagger(root);
    const per = qs('.w10per', root), av = qs('.w10per__av', root), clock = qs('.w10voice__state b', root), line = qs('.w10voice__tx span', root);
    const SEGS = [['年収', 0], ['は上げたいです。'], ['リモート', 1], ['で働けると嬉しいですし、将来は'], ['マネジメント', 2], ['にも挑戦したいです。']];
    line.innerHTML = SEGS.map(([s, k]) => { const cs = [...s].map((ch) => `<i>${ch}</i>`).join(''); return k == null ? cs : `<mark data-k="${k}">${cs}</mark>`; }).join('');
    const chars = qsa('i', line), marks = qsa('mark', line), tags = qsa('.w10tag', per);
    const A = { x: 360, y: 206, r: 104 }, NB = 120, T0 = 0.5, CPS = 0.052;
    let P = { x: 238, y: 148 }, CR = { x: 190, y: 100, w: 340, h: 330 }, G = { x: 360, y: 265, r: 215 };
    let C = colors(root), cols = [], t = 0, rot = 0, env = 0.2, typed = 0, sec = -1, flown = false;
    const measure = () => {
      CR = { x: per.offsetLeft, y: per.offsetTop, w: per.offsetWidth, h: per.offsetHeight };
      P = { x: CR.x + av.offsetLeft + av.offsetWidth / 2, y: CR.y + av.offsetTop + av.offsetHeight / 2 };
      G = { x: CR.x + CR.w / 2, y: CR.y + CR.h / 2, r: Math.max(CR.w, CR.h) / 2 + 48 };
    };
    function paint() {
      C = colors(root);
      cols = Array.from({ length: NB }, (_, i) => {
        const u = (Math.cos((i / NB) * Math.PI * 2) + 1) / 2, w = (Math.sin((i / NB) * Math.PI * 4) + 1) / 2;
        return rgba(mix(mix(C.acc, C.acc2, u), C.tint, w * 0.3), 1);
      });
    }
    function ring(x, y, R, amp, alpha, a0, time, lw, step) {
      ctx.lineCap = 'round'; ctx.lineWidth = lw;
      for (let i = 0; i < NB; i += step) {
        const m = Math.min(i, NB - i);                                   /* mirrored, like a voice print */
        const nz = 0.5 + 0.5 * Math.sin(m * 0.41 + time * 4.6) * Math.sin(m * 0.13 - time * 2.7 + 1.3);
        const v = amp * (0.22 + 0.78 * nz), ang = a0 + (i / NB) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
        const r0 = R - v * R * 0.16, r1 = R + 3 + v * R * 0.44;
        ctx.globalAlpha = alpha * (0.45 + 0.55 * nz); ctx.strokeStyle = cols[i];
        ctx.beginPath(); ctx.moveTo(x + c * r0, y + s * r0); ctx.lineTo(x + c * r1, y + s * r1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    function draw(dt) {
      const speaking = t > T0 && t < T0 + chars.length * CPS + 0.2;
      const e = speaking ? 0.5 + 0.5 * Math.abs(Math.sin(t * 7.3)) * (0.65 + 0.35 * Math.sin(t * 2.1)) : 0.2;
      env += (e - env) * (1 - Math.exp(-dt * 9)); rot += dt * 0.22;
      ctx.clearRect(0, 0, W, H);
      const intro = out3(seg(t, 0, 0.6)), m = io3(seg(t, 3.5, 4.5)), g = out3(seg(t, 3.6, 5.1));
      if (g > 0) {                                                       /* the echo that stays behind as a halo */
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.roundRect(CR.x + 2, CR.y + 2, CR.w - 4, CR.h - 4, 16); ctx.clip('evenodd');
        ring(lerp(A.x, G.x, g), lerp(A.y, G.y, g), lerp(A.r, G.r, g), 0.34, (C.light ? 0.3 : 0.24) * g, -rot * 0.5, t * 0.6, 1.5, 1);
        ctx.restore();
      }
      const R = lerp(A.r * (0.72 + 0.28 * intro), 17, m);
      ring(lerp(A.x, P.x, m), lerp(A.y, P.y, m), R, lerp(env, 0.3, m), intro, rot, t, lerp(2.6, 1.5, m), R < 40 ? 3 : 1);
    }
    function fly() {                                                    /* each highlighted word flies into its tag */
      const s = root.getBoundingClientRect().width / W || 1;
      tags.forEach((tg, k) => {
        const mk = marks[k].getBoundingClientRect(), tr = tg.getBoundingClientRect();
        tg.style.transition = 'none';
        tg.style.transform = `translate(${((mk.left - tr.left) / s).toFixed(1)}px, ${((mk.top - tr.top) / s).toFixed(1)}px) scale(.6)`;
        tg.style.opacity = '0';
        void tg.offsetWidth;
        tg.style.transition = `transform .9s cubic-bezier(.22,1,.36,1) ${k * 0.16}s, opacity .5s ease ${k * 0.16}s`;
        tg.style.transform = ''; tg.style.opacity = '';
        tg.classList.add('is-on');
      });
    }
    function stage() {
      const nt = clamp(Math.floor((t - T0) / CPS) + 1, 0, chars.length);
      if (nt !== typed) {
        if (nt < typed) chars.forEach((c, i) => i >= nt && c.classList.remove('is-on'));
        else for (let i = typed; i < nt; i++) chars[i].classList.add('is-on');
        typed = nt;
        marks.forEach((mk) => { const cs = qsa('i', mk); mk.classList.toggle('is-on', cs[cs.length - 1].classList.contains('is-on')); });
      }
      const sc = Math.floor(Math.min(t, 3.5)); if (sc !== sec) { sec = sc; clock.textContent = '00:0' + sc; }
      flag('is-morph', t >= 3.4); flag('is-card', t >= 3.75); flag('is-done', t >= 5.3);
      if (t >= 4.55 && !flown) { flown = true; fly(); }
    }
    function reset() {
      flown = false; typed = chars.length; t = 0;
      tags.forEach((tg) => { tg.classList.remove('is-on'); tg.style.cssText = ''; });
    }
    root.addEventListener('click', () => { if (!STILL && t > 1) { reset(); measure(); stage(); } });
    paint();
    return {
      step(dt) { t += dt; stage(); draw(dt); },
      replay() { reset(); measure(); stage(); },
      still() { measure(); t = 9; env = 0.2; stage(); tags.forEach((tg) => { tg.style.cssText = ''; tg.classList.add('is-on'); }); draw(0); },
      theme() { paint(); if (STILL) draw(0); }
    };
  }

  /* =========================================================
     03 — four slot reels lock into the best match
     ========================================================= */
  function reelVis(root) {
    const VALS = [
      ['エンジニア', 'マーケティング', '人事', 'プロダクト', '営業', '事業企画'],
      ['大阪', '名古屋', '福岡', '札幌', '東京'],
      ['出社', 'フレックス', 'ハイブリッド', 'リモート可'],
      ['維持', '応相談', 'アップ']
    ];
    const ROWH = 56, REP = 9, flag = flagger(root);
    const reels = qsa('.w10rl', root).map((el, i) => {
      const vals = VALS[i], strip = qs('.w10rl__strip', el);
      strip.innerHTML = Array.from({ length: REP }, () => vals.map((v) => `<li>${v}</li>`).join('')).join('');
      const n = vals.length;
      return { el, strip, n, lis: qsa('li', strip), from: n + 1 + (i % 2), to: n - 1 + n * (3 + i), t0: 0.25 + i * 0.1, t1: 1.35 + i * 0.5, y: null, fast: null, lock: null };
    });
    const END = reels[reels.length - 1].t1;
    let t = 0;
    function place(rl, pos) {
      const y = Math.round(-(pos - 1) * ROWH * 10) / 10;
      if (y !== rl.y) { rl.y = y; rl.strip.style.transform = `translate3d(0,${y}px,0)`; }
    }
    function stage() {
      reels.forEach((rl) => {
        const p = seg(t, rl.t0, rl.t1);
        place(rl, lerp(rl.from, rl.to, back(p)));
        const fast = p > 0.02 && p < 0.7, lock = p >= 1;
        if (fast !== rl.fast) { rl.fast = fast; rl.el.classList.toggle('is-fast', fast); }
        if (lock !== rl.lock) { rl.lock = lock; rl.el.classList.toggle('is-lock', lock); rl.lis[rl.to].classList.toggle('is-hit', lock); }
      });
      flag('is-match', t >= END + 0.2); flag('is-prop', t >= END + 0.65);
    }
    let spun = false;
    function respin() {                                                 /* a re-spin starts from the last match */
      reels.forEach((rl) => { if (spun) rl.from = (rl.to % rl.n) + rl.n; rl.lock = null; rl.fast = null; rl.lis.forEach((li) => li.classList.remove('is-hit')); });
      spun = true; t = 0; stage();
    }
    qs('.w10reel__spin', root).addEventListener('click', (e) => { e.stopPropagation(); if (!STILL) respin(); });
    stage();
    return {
      step(dt) { if (t > END + 2) return; t += dt; stage(); },
      replay() { respin(); },
      still() { t = END + 5; stage(); },
      theme() {}
    };
  }

  /* =========================================================
     Features — chapters, rail, parallax numerals
     ========================================================= */
  function features() {
    const f = qs('#features'); if (!f) return;
    const chs = qsa('.w10ch', f), items = qsa('.w10nav__i', f), wrap = qs('.w10f__chs', f);
    const make = { rain: rainVis, voice: voiceVis, reels: reelVis };
    const vis = [];
    chs.forEach((ch) => {
      const el = qs('[data-w10]', ch); if (!el) return;
      const v = make[el.dataset.w10](el); vis.push(v);
      const step = (dt) => v.step(dt);
      if (STILL) { ch.classList.add('is-on'); v.still(); return; }
      LP.onVisible(ch, (on) => {
        if (on) { if (!ch.classList.contains('is-on')) { ch.classList.add('is-on'); v.replay(); } play(step); }
        else halt(step);
      }, { threshold: 0.3 });
    });
    document.addEventListener('lp:theme', () => vis.forEach((v) => v.theme()));
    addEventListener('load', () => { if (STILL) vis.forEach((v) => v.still()); });
    if (STILL) return;

    /* rail: which chapter holds the middle of the viewport, and how far through it we are */
    let cur = -1;
    const ioc = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; cur = chs.indexOf(e.target);
      items.forEach((b, j) => b.classList.toggle('is-on', j === cur));
    }), { rootMargin: '-50% 0px -50% 0px' });
    chs.forEach((c) => ioc.observe(c));
    let inside = false;
    new IntersectionObserver(([e]) => { inside = e.isIntersecting; f.classList.toggle('is-chs', inside); if (inside) tick(); }, { rootMargin: '-50% 0px -50% 0px' }).observe(wrap);

    let tops = [], hs = [], vh = innerHeight, pending = false;
    const ps = chs.map(() => ''), cps = items.map(() => '');
    const measure = () => { vh = innerHeight; tops = chs.map((c) => c.getBoundingClientRect().top + scrollY); hs = chs.map((c) => c.offsetHeight); tick(); };
    function tick() {
      pending = false;
      const mid = scrollY + vh / 2;
      chs.forEach((c, i) => {
        const p = clamp((mid - (tops[i] + hs[i] / 2)) / ((hs[i] + vh) / 2), -1, 1).toFixed(3);
        if (p !== ps[i]) { ps[i] = p; c.style.setProperty('--p', p); }
        if (items[i]) {
          const cp = clamp((mid - tops[i]) / hs[i], 0, 1).toFixed(3);
          if (cp !== cps[i]) { cps[i] = cp; items[i].style.setProperty('--cp', cp); }
        }
      });
    }
    addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(tick); } }, { passive: true });
    addEventListener('resize', measure); addEventListener('load', measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(wrap); else measure();
  }

  /* =========================================================
     Data — odometer digit reels
     ========================================================= */
  function data() {
    const sec = qs('#data'); if (!sec) return;
    const STRIP = Array.from({ length: 40 }, (_, i) => i % 10).join('\n');
    qsa('.w10od', sec).forEach((row, ri) => {
      const num = qs('.w10od__num', row), val = num.dataset.v || num.textContent.trim(), ds = [...val], n = ds.length;
      num.setAttribute('aria-label', val); num.setAttribute('role', 'img');
      num.innerHTML = ds.map((d, i) => {
        const turns = 3 - Math.min(2, n - 1 - i);                        /* the right-hand digits spin furthest */
        return `<span class="w10od__d" aria-hidden="true"><span class="w10od__s" style="--to:${turns * 10 + +d};--dur:${(1.25 + turns * 0.32).toFixed(2)}s;--dl:${(i * 0.07 + ri * 0.05).toFixed(2)}s">${STRIP}</span></span>`;
      }).join('');
      if (STILL) { row.classList.add('is-on'); return; }
      let at = 0;
      LP.onVisible(row, (on) => { if (on && !at) { at = performance.now(); row.classList.add('is-on'); } }, { threshold: 0.5 });
      row.addEventListener('pointerenter', () => {                        /* hover re-rolls the figure */
        if (!at || performance.now() - at < 2600) return;
        at = performance.now(); row.classList.remove('is-on'); void row.offsetWidth; row.classList.add('is-on');
      });
    });
    if (!STILL) LP.onVisible(sec, (v) => sec.classList.toggle('is-live', v), { threshold: 0 });
  }

  concept(); features(); data();
  qsa('.w10per, .w10prop').forEach((el) => LP.borderGlow(el, { sweepOnView: true, pad: 36 }));
})();
