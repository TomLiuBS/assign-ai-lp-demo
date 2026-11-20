/* W7 Bloom — Concept (keyword chips on an elliptical orbit), Features (radial selector + three
   coded visuals: sprint board / meeting notes / AI assistant chat), Data (blade capsules bloom open).
   Everything animates on time, not per frame, so it keeps pace at low frame rates.
   ?static (LP.reduced) renders every finished frame synchronously and starts no loops. */
(function () {
  const LP = window.LP; if (!LP) return;
  const qs = LP.qs, qsa = LP.qsa, TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeO = (k) => 1 - Math.pow(1 - k, 3);
  const easeIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- a cancellable, pausable sequence (waits poll, so pausing freezes them) ---------- */
  const STOP = { stop: true };
  function Seq(isPaused) { this.gen = 0; this.isPaused = isPaused; }
  Seq.prototype.wait = function (ms) {
    const g = this.gen;
    return new Promise((res, rej) => {
      let left = ms, last = performance.now();
      const t = () => { if (g !== this.gen) return rej(STOP); const n = performance.now(); if (!this.isPaused()) left -= n - last; last = n; if (left <= 0) res(); else setTimeout(t, Math.min(left + 1, 50)); };
      t();
    });
  };
  Seq.prototype.tween = function (ms, fn) {
    const g = this.gen;
    return new Promise((res, rej) => {
      let e = 0, last = performance.now();
      const t = () => { if (g !== this.gen) return rej(STOP); const n = performance.now(); if (!this.isPaused()) e += n - last; last = n; const k = Math.min(1, e / ms); fn(k); if (k >= 1) res(); else setTimeout(t, 30); };
      t();
    });
  };
  Seq.prototype.every = function (ms, fn) { const g = this.gen; const t = () => { if (g !== this.gen) return; if (!this.isPaused()) fn(); setTimeout(t, ms); }; t(); };
  Seq.prototype.run = function (loop) { this.gen++; loop(this).catch((e) => { if (e !== STOP) console.error(e); }); };
  Seq.prototype.stop = function () { this.gen++; };

  /* FLIP inside a scaled .stage: deltas are divided by the stage scale */
  function flip(stage, els, mutate, moving) {
    const sc = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
    const first = els.map((e) => e.getBoundingClientRect());
    mutate();
    els.forEach((e, i) => {
      const a = first[i], b = e.getBoundingClientRect(), dx = (a.left - b.left) / sc, dy = (a.top - b.top) / sc;
      if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
      if (e === moving) { e.style.zIndex = 3; setTimeout(() => (e.style.zIndex = ''), 760); }
      e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 740, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }

  /* =========================================================
     CONCEPT — chips orbit the statement
     ========================================================= */
  function concept() {
    const root = qs('#concept'); if (!root) return;
    const stage = qs('.w7orbit', root), ring = qs('.w7orbit__ring', root), chips = qsa('.w7chip', root);
    /* 人 back-left, 技術 back-right, 価値の向上 front-centre at rest */
    const BASE = -5 * Math.PI / 6, SPD = 0.12;
    let G = null, a = 0, f = 1, hover = false, vis = false, raf = 0, last = 0;
    function measure() {
      const s = stage.getBoundingClientRect(), r = ring.getBoundingClientRect();
      G = { cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2, rx: r.width * 560 / 1200, ry: r.height * 170 / 420 };
      draw();
    }
    function draw() {
      if (!G) return;
      chips.forEach((c, i) => {
        const t = BASE + i * TAU / 3 + a, d = (Math.sin(t) + 1) / 2;
        c.style.setProperty('--x', (G.cx + G.rx * Math.cos(t)).toFixed(1) + 'px');
        c.style.setProperty('--y', (G.cy + G.ry * Math.sin(t)).toFixed(1) + 'px');
        c.style.setProperty('--k', (0.84 + 0.16 * d).toFixed(3));
        c.style.setProperty('--o', (0.62 + 0.38 * d).toFixed(3));
        c.style.zIndex = d > 0.5 ? 3 : 1;
      });
    }
    function tick(now) {
      raf = 0; const dt = Math.min(0.5, (now - last) / 1000); last = now;
      f += ((hover ? 0 : 1) - f) * Math.min(1, dt * 3.5);
      a += SPD * f * dt; draw();
      if (vis) raf = requestAnimationFrame(tick);
    }
    measure();
    addEventListener('resize', measure);
    if (document.fonts) document.fonts.ready.then(measure);
    if (LP.reduced) return;
    stage.addEventListener('pointerenter', () => (hover = true));
    stage.addEventListener('pointerleave', () => (hover = false));
    LP.onVisible(stage, (on) => { vis = on; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, { threshold: 0 });
  }

  /* =========================================================
     FEATURE VISUALS
     ========================================================= */
  /* 01 — sprint board: tickets flow To do → Doing → Done, then release */
  function board(stage) {
    const T = [['RULES', 'rules.md 整備'], ['DESIGN', 'Figma to Code'], ['CODE', 'API 実装'], ['TEST', 'テストケース自動生成'], ['REVIEW', 'UIレビュー'], ['RELEASE', 'リリース']];
    stage.innerHTML = `<div class="w7v w7b">
      <div class="w7v__hd"><span class="w7v__ttl">SPRINT BOARD</span><span class="w7live">LIVE</span><span class="w7b__ctr"><small>UPDATES</small>年間<b>70</b>回以上</span></div>
      <div class="w7b__cols">${['TO DO', 'DOING', 'DONE'].map((n, c) => `<div class="w7b__col" data-c="${c}"><p class="w7b__ch"><i></i>${n}<u>0</u></p><div class="w7b__list"></div></div>`).join('')}</div>
      <div class="w7b__toast" role="status"><span class="w7ai">AI</span>本番リリース完了<small>DEPLOYED</small></div></div>`;
    const lists = qsa('.w7b__list', stage), counts = qsa('.w7b__ch u', stage), ctr = qs('.w7b__ctr b', stage), toast = qs('.w7b__toast', stage);
    const tk = T.map(([tag, n], i) => el('div', 'w7t', `<p class="w7t__m"><span class="w7t__tag" style="--tk:${i % 3}">${tag}</span><span class="w7t__id">AS-${201 + i}</span><span class="w7ok"></span></p><p class="w7t__n">${n}</p><span class="w7t__bar"></span>`));
    const col = tk.map(() => 0);
    let counted = false;
    const put = () => { tk.forEach((t, i) => lists[col[i]].appendChild(t)); counts.forEach((u, c) => (u.textContent = col.filter((x) => x === c).length)); };
    const move = (i, c) => flip(stage, tk, () => { col[i] = c; put(); }, tk[i]);
    const reset = () => { col.fill(0); tk.forEach((t) => t.style.setProperty('--tp', 0)); toast.classList.remove('is-on'); put(); };
    const final = () => { [2, 2, 2, 1, 0, 0].forEach((c, i) => (col[i] = c)); tk[3].style.setProperty('--tp', 0.62); ctr.textContent = 70; put(); };
    async function loop(s) {
      if (!counted) { counted = true; await s.tween(1300, (k) => (ctr.textContent = Math.round(70 * easeO(k)))); }
      for (;;) {
        await s.wait(600);
        for (let i = 0; i < tk.length; i++) {
          move(i, 1); await s.wait(460);
          await s.tween(1000, (k) => tk[i].style.setProperty('--tp', k.toFixed(3)));
          move(i, 2); await s.wait(400);
        }
        toast.classList.add('is-on'); ctr.classList.remove('is-bump'); void ctr.offsetWidth; ctr.classList.add('is-bump');
        await s.wait(2400); toast.classList.remove('is-on'); await s.wait(500);
        tk.forEach((t) => t.style.setProperty('--tp', 0));
        flip(stage, tk, () => { col.fill(0); put(); });
        await s.wait(900);
      }
    }
    return { reset, final, loop };
  }

  /* 02 — meeting notes: recording plays, the AI writes structured notes with tags */
  function notes(stage) {
    const D = [
      { q: '年収は、今より上げたいと考えています。', t: '現年収からの年収アップを希望', tag: '年収アップ' },
      { q: 'リモートで働ける環境だと嬉しいです。', t: 'リモート勤務が可能な環境', tag: 'リモート可' },
      { q: '将来はマネジメントにも挑戦したいです。', t: '将来的にマネジメントへ挑戦', tag: 'マネジメント志向' }
    ];
    const NB = 22;
    stage.innerHTML = `<div class="w7v w7n">
      <div class="w7n__rec"><div class="w7n__rech"><span class="w7rec">REC</span><span class="w7n__time">12:40</span></div>
        <div class="w7n__wave" aria-hidden="true">${'<i></i>'.repeat(NB)}</div>
        <div class="w7n__tr">${D.map((d) => `<p class="w7n__q"><small>求職者</small>「${d.q}」</p>`).join('')}</div></div>
      <div class="w7n__doc"><p class="w7n__dh"><span class="w7ai">AI</span>AI 面談メモ<span class="w7n__st">ANALYZING</span></p>
        <p class="w7n__sec">要望</p>
        <div class="w7n__rows">${D.map((d, i) => `<div class="w7n__row"><u>0${i + 1}</u><span class="w7n__txt"></span><span class="w7tag">${d.tag}</span></div>`).join('')}</div>
        <p class="w7n__ft"><span class="w7ok"></span>支援方針に反映<small>3 TAGS</small></p></div></div>`;
    const root = qs('.w7n', stage), bars = qsa('.w7n__wave i', stage), qs_ = qsa('.w7n__q', stage), rows = qsa('.w7n__row', stage), txts = qsa('.w7n__txt', stage), tags = qsa('.w7tag', stage);
    const st = qs('.w7n__st', stage), ft = qs('.w7n__ft', stage), time = qs('.w7n__time', stage);
    let amp = 0.3, sec = 760;
    rows.forEach((r, i) => {
      r.addEventListener('pointerenter', () => qs_[i].classList.add('is-hl'));
      r.addEventListener('pointerleave', () => qs_[i].classList.remove('is-hl'));
    });
    const wave = () => { const t = performance.now() / 1000; bars.forEach((b, i) => {
      const n = Math.abs(Math.sin(t * (5.1 + (i % 5) * 0.9) + i * 1.7)) * 0.6 + Math.abs(Math.sin(t * 2.3 + i * 0.45)) * 0.4;
      b.style.setProperty('--h', (0.12 + amp * n * 0.88).toFixed(3)); }); };
    const clock = () => { sec++; time.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
    const reset = () => {
      root.classList.remove('is-fade');
      qs_.forEach((q) => q.classList.add('is-off')); rows.forEach((r) => { r.classList.add('is-off'); r.classList.remove('is-typing'); }); tags.forEach((t) => t.classList.add('is-off'));
      txts.forEach((t) => (t.textContent = '')); ft.classList.add('is-off'); st.textContent = 'ANALYZING'; st.classList.remove('is-done');
    };
    const final = () => {
      qs_.forEach((q) => q.classList.remove('is-off')); rows.forEach((r) => r.classList.remove('is-off', 'is-typing')); tags.forEach((t) => t.classList.remove('is-off'));
      txts.forEach((t, i) => (t.textContent = D[i].t)); ft.classList.remove('is-off'); st.textContent = 'DONE'; st.classList.add('is-done');
      bars.forEach((b, i) => b.style.setProperty('--h', (0.2 + 0.7 * Math.abs(Math.sin(i * 1.3) * Math.cos(i * 0.37))).toFixed(3)));
      time.textContent = '12:48';
    };
    async function loop(s) {
      s.every(90, wave); s.every(1000, clock);
      for (;;) {
        await s.wait(500);
        for (let i = 0; i < D.length; i++) {
          amp = 1; qs_[i].classList.remove('is-off'); await s.wait(1100); amp = 0.3;
          rows[i].classList.remove('is-off'); rows[i].classList.add('is-typing');
          for (const ch of D[i].t) { txts[i].textContent += ch; await s.wait(44); }
          rows[i].classList.remove('is-typing'); await s.wait(180);
          tags[i].classList.remove('is-off'); await s.wait(650);
        }
        st.textContent = 'DONE'; st.classList.add('is-done'); ft.classList.remove('is-off');
        await s.wait(3600);
        root.classList.add('is-fade'); await s.wait(600); reset();
      }
    }
    return { reset, final, loop };
  }

  /* 03 — AI assistant chat: request → streamed reply → three job cards (click to see the reason) */
  function chat(stage, ctl) {
    const J = [
      { role: '事業企画', pick: true, good: '年収・リモート', warn: '業界未経験', why: '希望の3条件すべてに合致。企画経験を活かせるポジションです。' },
      { role: 'プロダクト企画', good: 'リモート可', warn: '年収レンジ', why: '職種・リモートは合致。年収は現状維持の可能性があります。' },
      { role: 'マーケティング', good: '年収アップ', warn: '出社あり', why: '年収アップは見込めますが、週数日の出社が必要です。' }
    ];
    const SAY = '条件に合う求人を3件見つけました。';
    stage.innerHTML = `<div class="w7v"><div class="w7ch">
      <div class="w7ch__hd"><span class="w7ai">AI</span>AI アシスタント<small>JOB MATCHING</small><span class="w7live">LIVE</span></div>
      <div class="w7ch__body">
        <p class="w7ch__me">希望: 事業企画 × リモート × 年収アップ</p>
        <p class="w7ch__ai"><span class="w7ai">AI</span><span class="w7typing" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="w7ch__say"></span></p>
        <div class="w7ch__cards">${J.map((j) => `<button type="button" class="w7job" aria-expanded="false">
          <span class="w7job__co">株式会社〇〇${j.pick ? '<span class="w7job__pick">提案</span>' : ''}</span>
          <span class="w7job__role">${j.role}</span>
          <span class="w7job__f"><span class="flag flag--good">魅力</span>${j.good}</span>
          <span class="w7job__f"><span class="flag flag--warn">懸念</span>${j.warn}</span>
          <span class="w7job__why"><span><span class="w7job__wt"><b>提案理由</b>${j.why}</span></span></span>
          <span class="w7job__more">理由を見る</span></button>`).join('')}</div></div></div></div>`;
    const body = qs('.w7ch__body', stage), me = qs('.w7ch__me', stage), ai = qs('.w7ch__ai', stage), say = qs('.w7ch__say', stage), cards = qsa('.w7job', stage);
    let touched = false;
    const open = (k) => cards.forEach((c, j) => { c.classList.toggle('is-open', j === k); c.setAttribute('aria-expanded', j === k); });
    cards.forEach((c, i) => c.addEventListener('click', () => { touched = true; open(c.classList.contains('is-open') ? -1 : i); ctl.hold(8000); }));
    const reset = () => {
      body.classList.remove('is-fade'); me.classList.add('is-off'); ai.classList.add('is-off'); ai.classList.remove('is-typing');
      say.textContent = ''; cards.forEach((c) => c.classList.add('is-off')); open(-1); touched = false;
    };
    const final = () => { me.classList.remove('is-off'); ai.classList.remove('is-off', 'is-typing'); say.textContent = SAY; cards.forEach((c) => c.classList.remove('is-off')); open(0); };
    async function loop(s) {
      for (;;) {
        await s.wait(450); me.classList.remove('is-off'); await s.wait(700);
        ai.classList.remove('is-off'); ai.classList.add('is-typing'); await s.wait(1200); ai.classList.remove('is-typing');
        for (const ch of SAY) { say.textContent += ch; await s.wait(40); }
        await s.wait(300);
        for (const c of cards) { c.classList.remove('is-off'); await s.wait(170); }
        await s.wait(1100); if (!touched) open(0);
        await s.wait(4600);
        body.classList.add('is-fade'); await s.wait(600); reset();
      }
    }
    return { reset, final, loop };
  }

  const KINDS = { board, notes, chat };
  function visual(stage) {
    const st = { hover: false, hold: 0 };
    const live = qs.bind(null, '.w7live');
    const sync = () => { const p = st.hover || performance.now() < st.hold; stage.classList.toggle('is-paused', p); const l = live(stage); if (l) l.textContent = p ? 'PAUSED' : 'LIVE'; };
    const ctl = { hold: (ms) => { st.hold = performance.now() + ms; sync(); setTimeout(sync, ms + 60); } };
    const api = KINDS[stage.dataset.w7v](stage, ctl);
    const seq = new Seq(() => st.hover || performance.now() < st.hold);
    stage.addEventListener('pointerenter', () => { st.hover = true; sync(); });
    stage.addEventListener('pointerleave', () => { st.hover = false; sync(); });
    if (LP.reduced) api.final(); else api.reset();
    return {
      start() { if (LP.reduced) return; api.reset(); seq.run(api.loop); },
      stop() { seq.stop(); }
    };
  }

  /* =========================================================
     FEATURES — radial selector; the selected node turns to face the panel
     ========================================================= */
  function features() {
    const root = qs('#features'); if (!root) return;
    const grid = qs('.w7f__grid', root), core = qs('.w7sel__core', root), list = qs('.w7sel__nodes', root), panel = qs('.w7panel', root);
    const nodes = qsa('.w7node', root), panes = qsa('.w7pane', root);
    const N = nodes.length, STEP = TAU / N, R = 156, C = 220, DWELL = 9000, DUR = 1100;
    const num = el('div', 'w7sel__num', '<b>01</b><span>/ 0' + N + '</span>'); num.setAttribute('aria-hidden', 'true'); core.after(num);
    const vis = panes.map((p) => visual(qs('.stage', p)));
    let cur = 0, phi = 0, from = 0, to = 0, t0 = 0, elapsed = 0, lastUser = -1e9, hoverGrid = false, secVis = false, raf = 0, lastT = 0;

    function draw() {
      nodes.forEach((n, i) => {
        const t = i * STEP + phi, d = (Math.cos(t) + 1) / 2;
        n.style.setProperty('--x', (C + R * Math.cos(t)).toFixed(1) + 'px');
        n.style.setProperty('--y', (C + R * Math.sin(t)).toFixed(1) + 'px');
        n.style.setProperty('--k', (0.82 + 0.18 * d).toFixed(3));
      });
      core.style.setProperty('--spin', (phi * 90 / Math.PI).toFixed(2) + 'deg');
    }
    function select(k, user) {
      k = (k + N) % N; if (user) lastUser = performance.now();
      elapsed = 0; nodes.forEach((n) => n.style.setProperty('--p', 0));
      if (k === cur) return;
      nodes.forEach((n, i) => { const on = i === k; n.setAttribute('aria-selected', on); n.tabIndex = on ? 0 : -1; });
      panes.forEach((p, i) => { p.classList.toggle('is-on', i === k); p.setAttribute('aria-hidden', i !== k); });
      num.firstChild.textContent = String(k + 1).padStart(2, '0');
      let d = (((-k * STEP - phi) % TAU) + TAU) % TAU; if (d > Math.PI) d -= TAU;
      from = phi; to = phi + d; t0 = performance.now();
      if (LP.reduced) { phi = to; draw(); }
      vis[cur].stop(); cur = k; if (secVis) vis[cur].start();
      kick();
    }
    function kick() { if (!raf && !LP.reduced) { lastT = performance.now(); raf = requestAnimationFrame(tick); } }
    function tick(now) {
      raf = 0; const dt = Math.min(500, now - lastT); lastT = now;
      let moving = false;
      if (phi !== to) { const k = clamp((now - t0) / DUR); phi = k >= 1 ? to : from + (to - from) * easeIO(k); moving = k < 1; draw(); }
      if (secVis && !hoverGrid && now - lastUser > 4000 && !document.hidden) {
        elapsed += dt; nodes[cur].style.setProperty('--p', clamp(elapsed / DWELL).toFixed(4));
        if (elapsed >= DWELL) select(cur + 1, false);
      }
      if (secVis || moving) raf = requestAnimationFrame(tick);
    }

    nodes.forEach((n, i) => {
      n.id = 'w7tab' + (i + 1); n.setAttribute('aria-controls', panes[i].id); n.tabIndex = i === 0 ? 0 : -1;
      n.addEventListener('click', () => select(i, true));
    });
    panes.forEach((p, i) => { p.setAttribute('aria-labelledby', nodes[i].id); p.removeAttribute('aria-label'); if (i) p.setAttribute('aria-hidden', 'true'); });
    list.addEventListener('keydown', (e) => {
      const m = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let k = m != null ? cur + m : e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : null;
      if (k == null) return; e.preventDefault(); select(k, true); nodes[cur].focus();
    });
    draw();
    /* ?f=2 opens on feature 02 (review links / captures) */
    const pre = parseInt(new URLSearchParams(location.search).get('f'), 10);
    if (pre > 1 && pre <= N) { select(pre - 1, false); if (!LP.reduced) { phi = to; draw(); } }
    LP.borderGlow(panel, { sweepOnView: true, pad: 44 });
    if (LP.reduced) return;
    grid.addEventListener('pointerenter', () => (hoverGrid = true));
    grid.addEventListener('pointerleave', () => (hoverGrid = false));
    LP.onVisible(grid, (on) => {
      if (on === secVis) return; secVis = on;
      if (on) { vis[cur].start(); kick(); } else vis[cur].stop();
    }, { threshold: 0.25 });
  }

  /* =========================================================
     DATA — capsules bloom open on view
     ========================================================= */
  function data() {
    qsa('#data .w7cap').forEach((c) => {
      if (LP.reduced) return c.classList.add('is-open');
      let done = false;
      LP.onVisible(c, (on) => { if (on && !done) { done = true; c.classList.add('is-open'); } }, { threshold: 0.45 });
    });
  }

  concept(); features(); data();
})();
