/* アサインAI LP — interactions shared by V1–V4 */
(function () {
  const qs = (s, r = document) => r.querySelector(s);
  const qsa = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const LP = (window.LP = window.LP || {});
  const html = document.documentElement;
  const isStatic = /[?&]static/.test(location.search);
  if (isStatic) html.classList.add('is-static');
  if (/[?&]embed/.test(location.search)) html.classList.add('is-embed');
  LP.reduced = isStatic || matchMedia('(prefers-reduced-motion: reduce)').matches;
  LP.sp = () => matchMedia('(max-width: 960px)').matches;

  function onVisible(el, cb, opts) {
    new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), opts || { threshold: 0.15 }).observe(el);
  }

  /* ---------- reveal ---------- */
  const rio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  qsa('[data-rv], .stat').forEach((el) => (isStatic ? el.classList.add('is-in') : rio.observe(el)));
  const loaded = () => html.classList.add('is-loaded');
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(700)]).then(() => setTimeout(loaded, 60));

  /* ---------- fixed-size stages scale to their wrapper ---------- */
  function scaleStages() {
    qsa('.stage-wrap').forEach((w) => {
      const sw = parseFloat(getComputedStyle(w).getPropertyValue('--sw')) || 600;
      w.style.setProperty('--s', Math.min(1, w.clientWidth / sw).toFixed(4));
    });
    qsa('.fvc-wrap').forEach((w) => {
      const s = Math.min(1, w.clientWidth / 600);
      w.style.setProperty('--s', s.toFixed(4));
    });
  }
  scaleStages(); window.addEventListener('resize', scaleStages);

  /* ---------- code highlighter ---------- */
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const RE = /(\/\/.*$)|('[^']*'|"[^"]*")|(\b(?:import|export|const|from|return|describe|test)\b)|(<\/?[A-Za-z]+|\/?>)|(✓)/g;
  function hl(s) {
    let out = '', last = 0;
    s.replace(RE, (m, cm, st, kw, tg, ok, off) => {
      out += esc(s.slice(last, off)); last = off + m.length;
      out += ok ? '<span class="ok">✓</span>' : `<span class="${cm ? 'cm' : st ? 'st' : kw ? 'kw' : 'tg'}">${esc(m)}</span>`;
      return m;
    });
    return out + esc(s.slice(last));
  }

  /* ---------- 01 dev demo ---------- */
  const SRC = [
    { name: 'Button / Primary', file: 'ApplyButton', code: [
      "import { Button } from '@assign/ds';", '',
      'export const ApplyButton = () => (',
      '  <Button variant="primary">',
      '    応募する',
      '  </Button>',
      ');'], test: [
      '// rules.md から自動生成',
      "describe('ApplyButton', () => {",
      "  test('応募するを表示', …) ✓",
      "  test('primary色を使用', …) ✓",
      "  test('クリックで遷移', …) ✓",
      '});'] },
    { name: 'Chip', file: 'JobTags', code: [
      "import { Chip } from '@assign/ds';", '',
      'export const JobTags = () => (',
      '  <Stack gap={6}>',
      '    <Chip tone="ink">リモート可</Chip>',
      '    <Chip tone="line">正社員</Chip>',
      '  </Stack>',
      ');'], test: [
      '// rules.md から自動生成',
      "describe('JobTags', () => {",
      "  test('タグを2件表示', …) ✓",
      "  test('ink と line を出し分け', …) ✓",
      '});'] },
    { name: 'Card / Job', file: 'JobCard', code: [
      'export const JobCard = ({ job }) => (',
      '  <Card>',
      '    <Logo src={job.logo} />',
      '    <Title>{job.company}</Title>',
      '    <Meta>{job.role}｜{job.area}</Meta>',
      '    <Chip tone="ink">新着</Chip>',
      '    <Link href={job.url}>詳しく見る</Link>',
      '  </Card>',
      ');'], test: [
      '// rules.md から自動生成',
      "describe('JobCard', () => {",
      "  test('会社名を表示', …) ✓",
      "  test('新着バッジを表示', …) ✓",
      "  test('詳細へ遷移', …) ✓",
      '});'] },
    { name: 'Input / Search', file: 'JobSearch', code: [
      'export const JobSearch = () => (',
      '  <Field icon={<SearchIcon />}>',
      '    <Input hint="職種・キーワードで検索" />',
      '  </Field>',
      ');'], test: [
      '// rules.md から自動生成',
      "describe('JobSearch', () => {",
      "  test('ヒントを表示', …) ✓",
      "  test('入力で検索を実行', …) ✓",
      '});'] }
  ];
  function devDemo(root) {
    const comps = qsa('.cmp', root), sel = qs('.sel', root), tag = qs('.sel__tag', root);
    const tabs = qsa('.dev__tab', root), ln = qs('.code__ln', root), tx = qs('.code__tx', root);
    const prog = qs('.dev__prog', root), okN = qs('.dev__ok em', root);
    let gen = 0, vis = false, started = false, passed = 0;
    const place = (i) => {
      const c = comps[i];
      sel.style.transform = `translate(${c.offsetLeft - 5}px, ${c.offsetTop - 5}px)`;
      sel.style.width = c.offsetWidth + 10 + 'px'; sel.style.height = c.offsetHeight + 10 + 'px';
      sel.classList.add('is-on'); tag.textContent = SRC[i].name;
    };
    const setTab = (k, f) => { tabs[0].textContent = f + '.tsx'; tabs[1].textContent = f + '.test.ts'; tabs.forEach((t, j) => t.classList.toggle('is-on', j === k)); };
    const render = (out, cur) => {
      ln.textContent = out.map((_, i) => i + 1).join('\n');
      tx.innerHTML = out.map((s, i) => hl(s) + (cur && i === out.length - 1 ? '<span class="code__cur"></span>' : '')).join('\n');
    };
    const waitVis = async () => { while (!vis) await sleep(200); };
    async function type(lines, g, onLine) {
      const out = [];
      for (let li = 0; li < lines.length; li++) {
        const s = lines[li];
        for (let n = 0; n <= s.length; n += 2) {
          if (g !== gen) return false;
          await waitVis();
          out[li] = s.slice(0, n); render(out, true);
          await sleep(18);
        }
        out[li] = s; render(out, true); onLine && onLine(li, s);
        await sleep(50);
      }
      render(out, false); return true;
    }
    async function run(i) {
      const g = ++gen;
      place(i); sel.classList.remove('is-scan'); void sel.offsetWidth; sel.classList.add('is-scan');
      setTab(0, SRC[i].file); prog.style.setProperty('--p', 0); render([], true);
      await sleep(650); if (g !== gen) return;
      if (!(await type(SRC[i].code, g))) return;
      await sleep(700); if (g !== gen) return;
      setTab(1, SRC[i].file); render([], true);
      const L = SRC[i].test.length;
      if (!(await type(SRC[i].test, g, (li, s) => {
        prog.style.setProperty('--p', ((li + 1) / L).toFixed(2));
        if (s.includes('✓')) { passed++; okN.textContent = passed; }
      }))) return;
      await sleep(1800); if (g !== gen) return;
      run((i + 1) % comps.length);
    }
    comps.forEach((c, k) => c.addEventListener('click', () => { started = true; run(k); }));
    window.addEventListener('resize', () => { const k = comps.findIndex((c) => tag.textContent === SRC[comps.indexOf(c)].name); if (k >= 0) place(k); });
    if (LP.reduced) { place(2); setTab(0, SRC[2].file); render(SRC[2].code, false); okN.textContent = 12; prog.style.setProperty('--p', 1); return; }
    onVisible(root, (on) => { vis = on; if (on && !started) { started = true; run(0); } });
  }

  /* ---------- 02 voice demo ---------- */
  function voiceDemo(root) {
    const cv = qs('.voice__wave canvas', root), ctx = cv.getContext('2d');
    const lines = qsa('.tx__l', root), marks = qsa('.tx mark', root), needs = qsa('.need', root);
    const now = qs('[data-now]', root), btn = qs('.voice__play', root);
    const N = 76, env = [];
    for (let i = 0; i < N; i++) {
      const s = Math.sin(i * 0.33) * 0.5 + 0.5, b = Math.abs(Math.sin(i * 0.92 + Math.sin(i * 0.13) * 3));
      env.push((0.16 + 0.84 * Math.pow(s * 0.55 + b * 0.45, 1.35)) * (i % 19 < 2 ? 0.22 : 1));
    }
    const T = 11.5, END = 10.6;
    const markAt = [4.3, 4.9, 5.5], needAt = [4.6, 5.2, 5.8];
    let t = 0, playing = true, vis = false, last = 0;
    const css = getComputedStyle(root);
    const off = css.getPropertyValue('--bar-off').trim() || '#CDD3DA';
    let W = 0, H = 0, dpr = 1;
    const size = () => { W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * 2; cv.height = H * 2; };
    size(); window.addEventListener('resize', () => { size(); draw(performance.now()); });
    function draw(time) {
      const p = Math.min(1, t / 9.6);
      ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, W, H);
      const gap = W / N, bw = Math.max(2, gap * 0.48);
      for (let i = 0; i < N; i++) {
        const x = i * gap + (gap - bw) / 2, f = i / N;
        const near = Math.exp(-Math.pow((f - p) * N / 3, 2));
        const jig = playing ? (Math.sin(time * 0.018 + i * 1.7) * 0.5 + 0.5) * 0.35 * near : 0;
        const h = Math.max(3, env[i] * H * (0.86 + jig));
        ctx.fillStyle = f < p ? '#D70C18' : off;
        const y = (H - h) / 2;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, bw, h, bw / 2) : ctx.rect(x, y, bw, h); ctx.fill();
      }
      const px = Math.round(p * W) + 0.5;
      ctx.fillStyle = '#D70C18'; ctx.fillRect(px - 0.5, 0, 1, H);
      ctx.beginPath(); ctx.moveTo(px - 4, 0); ctx.lineTo(px + 4, 0); ctx.lineTo(px, 5); ctx.fill();
      const sec = Math.round(p * 270);
      now.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
    }
    function apply() {
      const live = t < END;
      lines.forEach((l) => l.classList.toggle('is-on', live && t >= +l.dataset.at));
      marks.forEach((m, k) => m.classList.toggle('is-on', live && t >= markAt[k]));
      needs.forEach((n, k) => n.classList.toggle('is-on', live && t >= needAt[k]));
    }
    function loop(time) {
      if (!vis) { last = 0; return; }
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0; last = time;
      if (playing) { t += dt; if (t > T) t = 0; }
      apply(); draw(time);
      requestAnimationFrame(loop);
    }
    btn.addEventListener('click', () => {
      playing = !playing; root.classList.toggle('is-paused', !playing);
      qs('span', btn).textContent = playing ? '一時停止' : '再生';
      btn.querySelector('svg').innerHTML = playing ? '<rect x="1.5" y="1" width="2.4" height="8"/><rect x="6.1" y="1" width="2.4" height="8"/>' : '<path d="M2 1l7 4-7 4z"/>';
    });
    needs.forEach((n) => {
      n.addEventListener('pointerenter', () => marks[+n.dataset.k].classList.add('is-hl'));
      n.addEventListener('pointerleave', () => marks[+n.dataset.k].classList.remove('is-hl'));
    });
    if (LP.reduced) { t = 7.6; playing = false; apply(); draw(0); return; }
    onVisible(root, (on) => { vis = on; if (on) requestAnimationFrame(loop); });
  }

  /* ---------- 03 match demo ---------- */
  function matchDemo(root) {
    const rows = qsa('.row', root), props = qsa('.prop', root), core = qs('.core', root), svg = qs('.match__wires', root);
    const map = [[0, 3, 6], [1, 4, 7], [2, 5]];
    const pos = (el) => { let x = 0, y = 0, e = el; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; };
    const c = pos(core), cl = [c.x - 9, c.y + c.h / 2], cr = [c.x + c.w + 9, c.y + c.h / 2];
    const NS = 'http://www.w3.org/2000/svg';
    const inW = rows.map((r) => { const p = pos(r), a = [p.x + p.w, p.y + p.h / 2]; const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', `M${a[0]} ${a[1]} C${a[0] + 60} ${a[1]}, ${cl[0] - 50} ${cl[1]}, ${cl[0]} ${cl[1]}`); svg.appendChild(el); return el; });
    const outW = props.map((pr) => { const p = pos(pr), b = [p.x, p.y + p.h / 2]; const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', `M${cr[0]} ${cr[1]} C${cr[0] + 40} ${cr[1]}, ${b[0] - 40} ${b[1]}, ${b[0]} ${b[1]}`); svg.appendChild(el); return el; });
    const fits = [0.88, 0.74, 0.63];
    let k = -1, hover = -1, timers = [];
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    function show(i, instant) {
      rows.forEach((r) => r.classList.remove('is-scan'));
      inW.forEach((w) => w.classList.remove('is-on'));
      outW.forEach((w, j) => { w.classList.toggle('is-on', j === i && instant); w.classList.toggle('is-dim', j !== i); });
      props.forEach((p, j) => { p.classList.toggle('is-on', j === i && instant); });
      map[i].forEach((ri, n) => {
        const f = () => { rows[ri].classList.add('is-scan'); inW[ri].classList.add('is-on'); };
        instant ? f() : timers.push(setTimeout(f, 140 * n));
      });
      const done = () => {
        core.classList.remove('is-pulse'); void core.offsetWidth; core.classList.add('is-pulse');
        outW[i].classList.add('is-on'); props[i].classList.add('is-on');
        props.forEach((p, j) => p.style.setProperty('--m', j === i ? fits[j] : Math.max(0.2, fits[j] - 0.35)));
      };
      instant ? done() : timers.push(setTimeout(done, 650));
    }
    let vis = false;
    function cycle() { if (!vis || hover >= 0) return; k = (k + 1) % 3; clear(); show(k); }
    props.forEach((p, j) => {
      p.addEventListener('pointerenter', () => { hover = j; clear(); show(j, true); });
      p.addEventListener('pointerleave', () => { hover = -1; });
    });
    if (LP.reduced) { show(0, true); return; }
    let iv = null;
    onVisible(root, (on) => { vis = on; if (on && !iv) { cycle(); iv = setInterval(cycle, 3200); } if (!on && iv) { clearInterval(iv); iv = null; } });
  }

  /* ---------- counters ---------- */
  function counters() {
    qsa('[data-count]').forEach((el) => {
      const to = +el.dataset.count;
      if (LP.reduced) { el.textContent = to; return; }
      el.textContent = '0';
      let done = false;
      onVisible(el, (on) => {
        if (!on || done) return; done = true;
        const t0 = performance.now(), D = 2000;
        (function f(n) { const k = Math.min(1, (n - t0) / D), e = k === 1 ? 1 : 1 - Math.pow(2, -10 * k); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(f); })(t0);
      }, { threshold: 0.6 });
    });
    qsa('[data-upd]').forEach((el) => {
      if (LP.reduced) return; let done = false;
      onVisible(el, (on) => { if (!on || done) return; done = true; const t0 = performance.now();
        (function f(n) { const k = Math.min(1, (n - t0) / 1600); el.textContent = Math.round(70 * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); });
    });
  }

  /* ---------- news carousel ---------- */
  function newsCarousel() {
    const root = qs('.news'); if (!root) return;
    const track = qs('.news__track', root), cards = [...track.children], pg = qs('[data-pg]', root);
    const prev = qs('.arw--prev', root), next = qs('.arw--next', root);
    let i = 0;
    const per = () => { const vw = qs('.news__vp', root).clientWidth; const cw = cards[0].offsetWidth + 20; return Math.max(1, Math.round((vw - (LP.sp() ? 40 : 144)) / cw)); };
    const max = () => Math.max(0, cards.length - per());
    const go = (n) => { i = Math.max(0, Math.min(max(), n)); track.style.transform = `translateX(${-i * (cards[0].offsetWidth + 20)}px)`;
      pg.textContent = String(i + 1).padStart(2, '0'); prev.disabled = i === 0; next.disabled = i === max(); };
    prev.addEventListener('click', () => go(i - 1)); next.addEventListener('click', () => go(i + 1));
    window.addEventListener('resize', () => go(i)); go(0);
  }

  /* ---------- feature nav + FV tiles ---------- */
  function featureNav() {
    const rows = qsa('[data-feature]').length ? qsa('[data-feature]') : qsa('.frow, .f2card'); if (!rows.length) return;
    const btns = qsa('.fnav button');
    const goto = (k) => rows[k] && rows[k].scrollIntoView({ behavior: LP.reduced ? 'auto' : 'smooth', block: 'center' });
    btns.forEach((b, k) => b.addEventListener('click', () => goto(k)));
    qsa('[data-go]').forEach((t) => t.addEventListener('click', () => goto(+t.dataset.go)));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; const k = rows.indexOf(e.target);
      btns.forEach((b, j) => b.classList.toggle('is-on', j === k));
    }), { rootMargin: '-45% 0px -45% 0px' });
    rows.forEach((r) => io.observe(r));
  }

  /* FV card: impact → next tile, log line types out */
  const LOG = ['デザインシステムから、コードとテストを自動生成', '面談音声から、一人ひとりの要望を抽出', '求人案件データを解析し、条件提案を作成'];
  LP.fvCard = function (card) {
    const tiles = qsa('.tile', card), msg = qs('.fvc__msg', card);
    let typing = 0;
    const setTile = (k) => {
      tiles.forEach((t, j) => t.classList.toggle('is-on', j === k));
      const g = ++typing, s = LOG[k]; let n = 0;
      if (LP.reduced) { msg.textContent = s; return; }
      (function f() { if (g !== typing) return; msg.textContent = s.slice(0, n++); if (n <= s.length) setTimeout(f, 34); })();
    };
    if (LP.reduced) setTile(0);
    return (n) => setTile(((n + 1) % 3 + 3) % 3);
  };


  /* ---------- border glow ----------
     Ported to vanilla JS from "Border Glow" by React Bits — https://reactbits.dev
     Copyright (c) 2026 David Haz. MIT + Commons Clause License Condition v1.0.
     Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
     associated documentation files (the "Software"), to deal in the Software without restriction,
     including without limitation the rights to use, copy, modify, merge, publish, and distribute the
     Software as part of an application, website, or product, subject to the following conditions:
     The above copyright notice and this permission notice shall be included in all copies or
     substantial portions of the Software. Commons Clause: the components themselves may not be sold,
     sublicensed or redistributed, alone, in a bundle or as a ported version.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND. Full text: THIRD_PARTY_NOTICES.md */
  const GPOS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'], CMAP = [0, 1, 2, 0, 1, 2, 1];
  const easeOutC = (x) => 1 - Math.pow(1 - x, 3), easeInC = (x) => x * x * x;
  function tween({ start = 0, end = 100, duration = 1000, delay = 0, ease = easeOutC, onUpdate, onEnd }) {
    setTimeout(() => { const t0 = performance.now();
      (function tick() { const k = Math.min((performance.now() - t0) / duration, 1); onUpdate(start + (end - start) * ease(k)); if (k < 1) requestAnimationFrame(tick); else onEnd && onEnd(); })(); }, delay);
  }
  function paintGlow(el, o) {
    const bg = o.bg || getComputedStyle(el).backgroundColor;
    const m = bg.match(/\d+(\.\d+)?/g) || [0, 0, 0];
    const light = o.light != null ? o.light : (+m[0] * 0.2126 + +m[1] * 0.7152 + +m[2] * 0.0722 > 180);
    el.classList.toggle('bglow--light', light);
    const [h, sat, l] = o.glow.split(' ').map(parseFloat);
    [[100, ''], [60, '-60'], [50, '-50'], [40, '-40'], [30, '-30'], [20, '-20'], [10, '-10']].forEach(([a, k]) =>
      el.style.setProperty('--glow-color' + k, `hsl(${h}deg ${sat}% ${l}% / ${Math.min(a * o.intensity, 100)}%)`));
    for (let i = 0; i < 7; i++) el.style.setProperty('--g' + (i + 1), `radial-gradient(at ${GPOS[i]}, ${o.colors[Math.min(CMAP[i], o.colors.length - 1)]} 0px, transparent 50%)`);
    el.style.setProperty('--gb', `linear-gradient(${o.colors[0]} 0 100%)`);
    el.style.setProperty('--card-bg', bg); el.style.setProperty('--edge-sensitivity', o.edge); el.style.setProperty('--cone-spread', o.cone);
    el.style.setProperty('--glow-padding', o.pad + 'px'); el.style.setProperty('--fill-opacity', o.fill);
  }
  /* re-tint every glow after a colour / light-dark switch */
  LP.refreshGlow = function () {
    qsa('.bglow').forEach((el) => { el.style.removeProperty('--card-bg'); Object.assign(el._bgo, LP.glowTheme ? LP.glowTheme() : {}); paintGlow(el, el._bgo); });
  };
  LP.borderGlow = function (el, opts) {
    if (!el || el.classList.contains('bglow')) return;
    const o = Object.assign({ colors: ['#D70C18', '#FF4A4A', '#FFB4B4'], glow: '357 100% 64%', intensity: 1, edge: 30, cone: 25, pad: 40, fill: 0.5 }, LP.glowTheme ? LP.glowTheme() : {}, opts);
    el._bgo = o;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.classList.add('bglow');
    const mk = (c) => { const s = document.createElement('span'); s.className = c; s.setAttribute('aria-hidden', 'true'); return s; };
    el.prepend(mk('bg-fill')); el.prepend(mk('bg-border')); el.append(mk('edge-light'));
    paintGlow(el, o);
    /* angle → also the point on the card edge it points at (--ex / --ey), for edge-anchored glow variants */
    const setAng = (deg) => {
      el.style.setProperty('--cursor-angle', deg.toFixed(3) + 'deg');
      const a = (deg * Math.PI) / 180, sx = Math.sin(a), sy = -Math.cos(a), w = el.clientWidth || 1, h = el.clientHeight || 1;
      const t = Math.min(w / 2 / Math.max(1e-6, Math.abs(sx)), h / 2 / Math.max(1e-6, Math.abs(sy)));
      el.style.setProperty('--ex', (50 + (sx * t * 100) / w).toFixed(2) + '%'); el.style.setProperty('--ey', (50 + (sy * t * 100) / h).toFixed(2) + '%');
    };
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, cx = r.width / 2, cy = r.height / 2, dx = x - cx, dy = y - cy;
      const kx = dx ? cx / Math.abs(dx) : Infinity, ky = dy ? cy / Math.abs(dy) : Infinity;
      const edge = Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
      let deg = dx || dy ? Math.atan2(dy, dx) * 180 / Math.PI + 90 : 0; if (deg < 0) deg += 360;
      el.style.setProperty('--edge-proximity', (edge * 100).toFixed(3)); setAng(deg);
    });
    el._sweep = () => {
      if (LP.reduced) return;
      const a0 = 110, a1 = 465; el.classList.add('sweep-active'); setAng(a0);
      tween({ duration: 500, onUpdate: (v) => el.style.setProperty('--edge-proximity', v) });
      tween({ ease: easeInC, duration: 1500, end: 50, onUpdate: (v) => setAng((a1 - a0) * (v / 100) + a0) });
      tween({ ease: easeOutC, delay: 1500, duration: 2250, start: 50, end: 100, onUpdate: (v) => setAng((a1 - a0) * (v / 100) + a0) });
      tween({ ease: easeInC, delay: 2500, duration: 1500, start: 100, end: 0, onUpdate: (v) => el.style.setProperty('--edge-proximity', v), onEnd: () => el.classList.remove('sweep-active') });
    };
    if (o.sweepOnView) { let done = false; onVisible(el, (on) => { if (on && !done) { done = true; setTimeout(el._sweep, o.sweepDelay || 400); } }, { threshold: 0.45 }); }
  };
  qsa('.fvis, .f2card').forEach((el) => LP.borderGlow(el, { sweepOnView: true, pad: 44 }));
  qsa('.oc, .fvc, .rider__card, .stats--box').forEach((el) => LP.borderGlow(el, { sweepOnView: el.classList.contains('stats--box') }));

  /* ---------- ignite ---------- */
  qsa('[data-demo="dev"]').forEach(devDemo);
  qsa('[data-demo="voice"]').forEach(voiceDemo);
  qsa('[data-demo="match"]').forEach(matchDemo);
  counters(); newsCarousel(); featureNav();
  LP.qs = qs; LP.qsa = qsa; LP.onVisible = onVisible;
})();
