/* W9 Assemble — Concept / Features / Data (css/w9.css)
   Scroll-linked assembly: layout is cached, each frame reads scrollY only and writes only changed values.
   ?static / reduced motion / SP show the assembled state. Visual demos are time-based loops that run only while visible. */
(function () {
  const LP = window.LP || {};
  const qs = LP.qs || ((s, r = document) => r.querySelector(s));
  const qsa = LP.qsa || ((s, r = document) => [...r.querySelectorAll(s)]);
  const onVisible = LP.onVisible || ((el, cb) => new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold: 0.15 }).observe(el));
  const reduced = () => !!LP.reduced;
  const flat = () => reduced() || (LP.sp ? LP.sp() : innerWidth <= 960);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const setK = (el, v) => { if (el._k === undefined || Math.abs(el._k - v) > 0.0005) { el._k = v; el.style.setProperty('--k', v.toFixed(4)); } };
  const setCls = (el, c, on) => { const key = '_c_' + c; if (el[key] !== on) { el[key] = on; el.classList.toggle(c, on); } };

  /* =========================================================
     Scroll assembly (concept tiles + feature cards)
     ========================================================= */
  const concept = qs('.w9c');
  const block = concept && qs('.w9c__block', concept);
  const tiles = block ? qsa('.w9c__tile', block) : [];
  const cards = qsa('.w9f__card').map((el) => ({ el, parts: qsa('.w9part', el), ticks: qsa('.w9f__ticks i', el), top: 0, lit: -1 }));
  let vh = innerHeight, blockTop = 0, raf = 0;

  function measure() {
    vh = innerHeight;
    const y = scrollY;
    if (block) blockTop = block.getBoundingClientRect().top + y;
    cards.forEach((c) => { c.top = c.el.getBoundingClientRect().top + y; });
    update();
  }
  function update() {
    raf = 0;
    const y = scrollY, F = flat();
    if (block) {
      const p = F ? 1 : clamp((y + vh * 0.88 - blockTop) / (vh * 0.5));
      tiles.forEach((t, i) => setK(t, ease(clamp((p - i * 0.1) / 0.8))));
      const locked = p >= 0.995;
      setCls(concept, 'is-locked', locked);
      if (locked) setCls(concept, 'is-after', true); /* latched: copy stays once revealed */
    }
    cards.forEach((c) => {
      const q = F ? 1 : clamp((y + vh * 0.92 - c.top) / (vh * 0.62));
      c.parts.forEach((pt, j) => setK(pt, ease(clamp((q - j * 0.09) / 0.73))));
      const lit = Math.round(q * 4);
      if (lit !== c.lit) { c.lit = lit; c.ticks.forEach((t, k) => t.classList.toggle('on', k < lit)); }
      setCls(c.el, 'is-built', q >= 0.999);
    });
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  if (block || cards.length) {
    measure();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if (window.ResizeObserver) { let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(measure, 80); }).observe(document.body); }
  }

  /* glow on the visual panels */
  if (LP.borderGlow) qsa('.w9f__vis').forEach((el) => LP.borderGlow(el, { sweepOnView: true, pad: 44 }));

  /* runs `cycle` repeatedly, only while the stage is visible */
  function loop(root, cycle) {
    let vis = false, running = false;
    const go = async () => { if (running) return; running = true; while (vis) { await cycle(); } running = false; };
    onVisible(root, (on) => { vis = on; if (on) go(); });
  }

  /* =========================================================
     01 · SCREEN ASSEMBLY — palette components snap into the phone
     ========================================================= */
  function screenAssembly(root) {
    root.classList.add('w9sa');
    const SLOT = { hd: [352, 40, 196, 26], se: [352, 76, 196, 28], ch: [352, 114, 196, 22], c1: [352, 146, 196, 76], c2: [352, 230, 196, 76], bt: [352, 318, 196, 34] };
    const srch = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="5" cy="5" r="3.6"/><path d="M7.8 7.8L11 11" stroke-linecap="round"/></svg>';
    const card = (co, ro, a, b) => `<span class="av"></span><span class="co">${co}</span><span class="ro">${ro}</span><span class="tg"><i style="width:${a}px"></i><i style="width:${b}px"></i><i style="width:22px"></i></span>`;
    const ITEMS = [
      { key: 'hd', nm: 'Header', jp: 'ヘッダー', slots: ['hd'], th: '<i class="a" style="left:6px;top:12px;width:12px;height:6px"></i><i style="left:22px;top:13px;width:24px;height:4px"></i><i style="left:52px;top:11px;width:8px;height:2px"></i><i style="left:52px;top:15px;width:8px;height:2px"></i>' },
      { key: 'se', nm: 'Search', jp: '検索フィールド', slots: ['se'], th: '<i style="left:6px;top:9px;width:54px;height:12px;border-radius:6px;background:var(--panel-3)"></i><i style="left:12px;top:13px;width:22px;height:4px"></i>' },
      { key: 'ch', nm: 'Chips', jp: 'フィルター', slots: ['ch'], th: '<i class="a" style="left:6px;top:10px;width:16px;height:10px;border-radius:5px"></i><i style="left:25px;top:10px;width:16px;height:10px;border-radius:5px"></i><i style="left:44px;top:10px;width:16px;height:10px;border-radius:5px"></i>' },
      { key: 'cd', nm: 'Job card', jp: '求人カード ×2', slots: ['c1', 'c2'], th: '<i class="a" style="left:6px;top:6px;width:12px;height:12px;border-radius:3px;opacity:.8"></i><i style="left:22px;top:7px;width:30px;height:3px"></i><i style="left:22px;top:13px;width:38px;height:4px"></i><i style="left:6px;top:22px;width:16px;height:3px"></i><i style="left:25px;top:22px;width:16px;height:3px"></i>' },
      { key: 'bt', nm: 'Button', jp: 'プライマリボタン', slots: ['bt'], th: '<i class="a" style="left:6px;top:8px;width:54px;height:14px;border-radius:4px"></i>' },
    ];
    const PIECE = {
      hd: ['w9sa__hd', '<i class="lg"></i><span>求人検索</span><span class="mn"><i></i><i></i><i></i></span>'],
      se: ['w9sa__se', srch + '<span>職種・キーワード</span>'],
      ch: ['w9sa__ch', '<span>リモート可</span><span>年収アップ</span><span>管理職</span>'],
      c1: ['w9sa__cd', card('株式会社〇〇', '事業企画', 34, 28)],
      c2: ['w9sa__cd', card('株式会社〇〇', 'プロダクトマネージャー', 26, 38)],
      bt: ['w9sa__bt', 'この条件で探す'],
    };
    const pal = h('div', 'w9sa__pal');
    pal.append(h('div', 'w9sa__ph', 'COMPONENTS<b>Figma</b>'));
    const build = h('div', 'w9sa__build', '<span class="w9sa__tag"><b>Figma</b>→<b>Code</b></span><span class="w9sa__cnt"><b>0</b><small>年間70回以上</small></span><span class="w9sa__prog"><i></i></span>');
    pal.append(build);
    const phone = h('div', 'w9sa__phone', '<div class="w9sa__screen"><span class="w9sa__notch"></span></div>');
    root.append(pal, phone);
    const slots = {}, pieces = {};
    Object.entries(SLOT).forEach(([k, [x, y, w, hh]]) => {
      const s = h('span', 'w9sa__slot'); Object.assign(s.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' }); root.append(s); slots[k] = s;
    });
    const rows = ITEMS.map((it, i) => {
      const r = h('div', 'w9sa__item', `<span class="w9sa__thumb">${it.th}</span><span class="w9sa__nm">${it.nm}<small>${it.jp}</small></span><span class="w9sa__ok"></span>`);
      r.style.top = 50 + i * 52 + 'px'; pal.append(r);
      it.slots.forEach((k) => {
        const [x, y, w, hh] = SLOT[k]; const [cls, inner] = PIECE[k];
        const p = h('div', 'w9sa__pc ' + cls, inner);
        /* fly from the palette row (stage coords: palette left 16 + row left 10, top 14 + row top) */
        const fx = 16 + 10 + 4 - x, fy = 14 + 50 + i * 52 + 8 - y;
        Object.assign(p.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
        p.style.setProperty('--fx', fx + 'px'); p.style.setProperty('--fy', fy + 'px');
        root.append(p); pieces[k] = p;
      });
      const hl = (on) => { r.classList.toggle('is-hl', on); it.slots.forEach((k) => { slots[k].classList.toggle('is-hl', on); pieces[k].classList.toggle('is-hl', on); }); };
      r.addEventListener('pointerenter', () => hl(true)); r.addEventListener('pointerleave', () => hl(false));
      return r;
    });
    const cnt = qs('.w9sa__cnt b', build), prog = qs('.w9sa__prog', build);
    const total = Object.keys(SLOT).length;
    let placed = 0;
    const place = (i, k) => { const p = pieces[k]; p.classList.add('is-in'); placed++; prog.style.setProperty('--p', (placed / total).toFixed(3));
      setTimeout(() => { p.classList.remove('is-snap'); void p.offsetWidth; p.classList.add('is-snap'); }, 520);
      if (ITEMS[i].slots.every((s) => pieces[s].classList.contains('is-in'))) setTimeout(() => rows[i].classList.add('is-placed'), 480); };
    const reset = () => { placed = 0; prog.style.setProperty('--p', 0); root.classList.remove('is-code'); cnt.textContent = '0';
      Object.values(pieces).forEach((p) => p.classList.remove('is-in', 'is-snap')); rows.forEach((r) => r.classList.remove('is-placed')); };
    const count = (ms) => new Promise((res) => { const t0 = performance.now();
      const f = (t) => { const k = clamp((t - t0) / ms); cnt.textContent = Math.round(ease(k) * 70); if (k < 1) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    const finish = () => { ITEMS.forEach((it, i) => it.slots.forEach((k) => place(i, k))); rows.forEach((r) => r.classList.add('is-placed')); root.classList.add('is-code'); cnt.textContent = '70'; };
    if (reduced()) { finish(); return; }
    loop(root, async () => {
      reset(); await wait(700);
      for (let i = 0; i < ITEMS.length; i++) for (const k of ITEMS[i].slots) { place(i, k); await wait(560); }
      await wait(300); root.classList.add('is-code'); await count(1400); await wait(2600);
      Object.values(pieces).forEach((p) => p.classList.remove('is-in')); await wait(700);
    });
  }

  /* =========================================================
     02 · FORM AUTOFILL — the clip plays, the sheet fills itself
     ========================================================= */
  function formAutofill(root) {
    root.classList.add('w9fa');
    const F = [
      ['希望年収', '年収アップ', '「年収は上げたいです。」'],
      ['働き方', 'リモート可', '「リモートで働けると嬉しいです。」'],
      ['キャリア志向', 'マネジメント志向', '「将来はマネジメントにも挑戦したいです。」'],
    ];
    const N = 30; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bars = Array.from({ length: N }, (_, i) => `<i style="--h:${(0.22 + 0.78 * Math.abs(Math.sin(i * 0.9 + 1) * 0.6 + rnd() * 0.4)).toFixed(2)}"></i>`).join('');
    const clip = h('div', 'w9fa__clip', `<span class="w9fa__play"></span><span class="w9fa__lbl">面談音声<small>VOICE CLIP</small></span><span class="w9fa__wave">${bars}</span><span class="w9fa__st">待機中</span>`);
    const form = h('div', 'w9fa__form', '<div class="w9fa__fh"><b>面談シート</b><span>AI AUTOFILL</span></div>');
    const rows = F.map(([k, v, q]) => {
      const r = h('div', 'w9fa__row', `<span class="w9fa__k">${k}</span><span class="w9fa__in"><span class="w9fa__v"></span><span class="w9fa__car"></span><span class="w9fa__ck"></span></span><span class="w9fa__q">${q}<em>SOURCE</em></span>`);
      r._v = qs('.w9fa__v', r); r._val = v; form.append(r); return r;
    });
    root.append(clip, form);
    const wave = qsa('.w9fa__wave i', clip), st = qs('.w9fa__st', clip);
    const srcRange = (i) => [3 + i * 9, 3 + i * 9 + 6];
    const markSrc = (i, on) => { const [a, b] = srcRange(i); wave.forEach((w, j) => { if (j >= a && j <= b) w.classList.toggle('src', on); }); };
    async function type(r, i, token) {
      r.classList.remove('is-done'); r.classList.add('is-typing'); r._v.textContent = ''; markSrc(i, true);
      for (const ch of r._val) { if (token.dead) return; r._v.textContent += ch; await wait(95); }
      r.classList.remove('is-typing'); r.classList.add('is-done'); setTimeout(() => markSrc(i, false), 900);
    }
    const done = (r) => { r._v.textContent = r._val; r.classList.add('is-done'); };
    if (reduced()) { rows.forEach(done); wave.forEach((w) => w.classList.add('on')); st.textContent = '解析完了'; return; }
    /* click a field to re-run it */
    rows.forEach((r, i) => r.addEventListener('click', () => { const t = { dead: false }; if (r._tok) r._tok.dead = true; r._tok = t; type(r, i, t); }));
    loop(root, async () => {
      rows.forEach((r) => { r.classList.remove('is-done', 'is-typing'); r._v.textContent = ''; });
      wave.forEach((w) => w.classList.remove('on', 'src')); st.textContent = '待機中'; await wait(600);
      root.classList.add('is-playing'); st.textContent = '解析中';
      const t0 = performance.now(), dur = 5200; let lit = 0;
      const tick = setInterval(() => { const k = clamp((performance.now() - t0) / dur), n = Math.round(k * N);
        while (lit < n) wave[lit++].classList.add('on'); if (k >= 1) clearInterval(tick); }, 80);
      const jobs = rows.map((r, i) => wait(800 + i * 1500).then(() => { const t = { dead: false }; r._tok = t; return type(r, i, t); }));
      await Promise.all([...jobs, wait(dur)]);
      root.classList.remove('is-playing'); st.textContent = '解析完了'; await wait(3600);
    });
  }

  /* =========================================================
     03 · SCORING RUBRIC — criterion bars stack, the top job is proposed
     ========================================================= */
  function rubric(root) {
    root.classList.add('w9rb');
    const C = ['条件一致', '将来性', '働き方', '年収'];
    const J = [
      ['プロダクト', [0.20, 0.16, 0.12, 0.14]],
      ['事業企画', [0.26, 0.20, 0.18, 0.16]],
      ['マーケティング', [0.14, 0.12, 0.17, 0.10]],
    ];
    const lg = h('div', 'w9rb__lg', '<b>CRITERIA</b>' + C.map((c, i) => `<button type="button" data-c="${i}" style="--cc:var(--c${i})"><i></i>${c}</button>`).join(''));
    root.append(lg);
    const rows = J.map(([ro, w], i) => {
      const r = h('div', 'w9rb__row', `<div><p class="w9rb__co">株式会社〇〇</p><p class="w9rb__ro">${ro}<span class="w9rb__pr">提案</span></p></div>
        <div><div class="w9rb__trk">${w.map((v, c) => `<i class="w9rb__seg" data-c="${c}" style="--w:${v};--cc:var(--c${c})"></i>`).join('')}</div>
        <p class="w9rb__fl"><span class="g">魅力 年収・リモート</span><span class="w">懸念 勤務地</span></p></div>`);
      r.style.setProperty('--slot', i); r._sum = w.reduce((a, b) => a + b, 0); root.append(r); return r;
    });
    /* hover a criterion: highlight it across every job */
    qsa('button', lg).forEach((b) => {
      b.addEventListener('pointerenter', () => { root.dataset.hl = b.dataset.c; b.classList.add('is-on'); });
      b.addEventListener('pointerleave', () => { delete root.dataset.hl; b.classList.remove('is-on'); });
    });
    const order = rows.map((r, i) => i).sort((a, b) => rows[b]._sum - rows[a]._sum);
    const rank = () => { order.forEach((ri, s) => rows[ri].style.setProperty('--slot', s)); rows[order[0]].classList.add('is-top'); };
    const segs = (c) => rows.map((r) => qs(`.w9rb__seg[data-c="${c}"]`, r));
    if (reduced()) { qsa('.w9rb__seg', root).forEach((s) => s.classList.add('is-on')); rank(); return; }
    loop(root, async () => {
      rows.forEach((r, i) => { r.classList.remove('is-top'); r.style.setProperty('--slot', i); });
      await wait(900); qsa('.w9rb__seg', root).forEach((s) => s.classList.remove('is-on')); await wait(500);
      for (let c = 0; c < C.length; c++) { const ss = segs(c); for (const s of ss) { s.classList.add('is-on'); await wait(110); } await wait(420); }
      await wait(400); rank(); await wait(4200);
    });
  }

  const DEMOS = { screen: screenAssembly, form: formAutofill, rubric };
  qsa('.w9v[data-w9]').forEach((el) => DEMOS[el.dataset.w9] && DEMOS[el.dataset.w9](el));

  /* =========================================================
     DATA — seven-segment numerals (bars only) assemble on view
     ========================================================= */
  const SEG = { a: [8, 1, 30, 7], b: [38, 9, 7, 32], c: [38, 43, 7, 32], d: [8, 76, 30, 7], e: [1, 43, 7, 32], f: [1, 9, 7, 32], g: [8, 38.5, 30, 7] };
  const DIG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  let sd = 0; let sseed = 11; const srnd = () => ((sseed = (sseed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const rect = ([x, y, w, hh], cls, i) => {
    const style = cls ? ` style="--tx:${(srnd() * 46).toFixed(1)}px;--ty:${(srnd() * 60 - 20).toFixed(1)}px;--tr:${(srnd() * 70).toFixed(0)}deg;--sd:${(i * 0.035).toFixed(3)}s"` : '';
    return `<rect class="seg${cls ? ' ' + cls : ''}" x="${x}" y="${y}" width="${w}" height="${hh}" rx="3.5"${style}/>`;
  };
  qsa('.w9d__num[data-seg]').forEach((el) => {
    let i = 0, out = '';
    [...el.dataset.seg].forEach((d) => {
      const on = DIG[d] || '';
      out += `<svg viewBox="0 0 46 84" aria-hidden="true">${Object.entries(SEG).map(([k, r]) => rect(r, on.includes(k) ? 'on' : '', on.includes(k) ? i++ : 0)).join('')}</svg>`;
    });
    if (el.dataset.plus) out += `<svg viewBox="0 0 34 84" aria-hidden="true">${rect([2, 38.5, 30, 7], 'on pl', i++)}${rect([13.5, 27, 7, 30], 'on pl', i++)}</svg>`;
    if (el.dataset.unit) out += `<span class="w9d__u">${el.dataset.unit}</span>`;
    el.innerHTML = out;
    const fig = el.closest('.w9d__fig');
    if (reduced()) { fig.classList.add('is-built'); return; }
    const delay = sd; sd += 0.18;
    onVisible(fig, (on) => { if (on && !fig._b) { fig._b = true; setTimeout(() => fig.classList.add('is-built'), delay * 1000); } }, { threshold: 0.4 });
  });
})();
