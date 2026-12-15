/* W11 scroll-transition versions, round 2 (2026-12-15). Loaded by v3-w11-tx.html after w11.js; ?tx=flip|chapter|warp|ribbon|line|cascade|none.
   Every section boundary FV→concept→features→data→outreach→news becomes a scene change: the outgoing section is pinned (sticky),
   a runway spacer adds scroll length, and the incoming section is held at the top of the screen (counter-translated) while the
   version's effect plays with progress p 0→1. Before each scene the outgoing section stays pinned for a reading pause (HOLD). At p = 1 the incoming section is exactly where normal scrolling puts it, so the page
   simply continues. X3 uses three.js (same CDN as W7–W10); X4 reuses the FV's Interference Ribbons. w11.js and this file measure with html.tx-measure (no sticky,
   transforms or clips). ?static and prefers-reduced-motion show the page without transitions. */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa, html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const eo = (t) => 1 - Math.pow(1 - t, 3);
  const ei = (t) => t * t * t;
  const f = (v, d = 2) => v.toFixed(d);
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  const SLANT = 0.387, RAD21 = (21 * Math.PI) / 180;   /* brand diagonal: the slash of the A, 21° from vertical */

  const MODES = {
    none:    ['X0', 'Off', 'W11 のまま（通常のスクロール）', 0],
    flip:    ['X1', 'Flip', 'セクションがページのようにめくれ上がって奥へ倒れ、その下から次のセクションが現れる（最初だけ、次のページが下から起き上がる）', 0.35],
    chapter: ['X2', 'Chapter', '章扉が 21° で画面を横切る。数字のアウトラインが描かれ、英字が1文字ずつ起き上がり、下の線で5つの章のどこにいるかを示す', 0.95],
    warp:    ['X3', 'Warp 3D', 'three.js：セクションごとの立体空間を飛び抜ける（キャリアの線／3つのAI活用／データのタワー／発信の波／ニュースの螺旋）。カメラの動きも章ごとに変わる', 0.7],
    ribbon:  ['X4', 'Ribbon', 'FV と同じリボンが 21° に立って画面を横切り、通ったあとに次のセクションが現れる', 0.45],
    line:    ['X5', 'Line', 'カメラが上空へ引き、章が並ぶ地図が奥へ傾く。赤いキャリアの線を次の章までたどって降りる（キャリアを点ではなく線で支える）', 0.95],
    cascade: ['X6', 'Cascade', '前のセクションの要素が順に奥へ抜け、次のセクションの要素が下から順に組み上がる', 0.5]
  };
  const q = new URLSearchParams(location.search);
  const mode = MODES[q.get('tx')] ? q.get('tx') : window.W11_TX || 'flip';
  html.dataset.tx = mode;

  /* demo bar: the X links keep the current theme params and mark the open version; a caption names it */
  qsa('.vsw a').forEach((a) => {
    const u = new URL(a.getAttribute('href'), location.href), t = u.searchParams.get('tx');
    if (!t) return;
    const p = new URLSearchParams(location.search); p.set('tx', t);
    a.setAttribute('href', u.pathname.split('/').pop() + '?' + p.toString());
    a.classList.toggle('is-on', t === mode);
    if (MODES[t]) a.title = MODES[t][2];
  });
  const cap = document.createElement('p');
  cap.className = 'txcap';
  cap.innerHTML = `<b>${MODES[mode][0]} ${MODES[mode][1]}</b>${MODES[mode][2]}`;
  document.body.appendChild(cap);
  setTimeout(() => cap.classList.add('is-hide'), 6000);   /* out of the way once read; back while the demo bar is hovered */

  if (LP.reduced || mode === 'none') return;

  /* ---------- scene chain ---------- */
  const chain = ['fv', 'concept', 'features', 'data', 'outreach', 'news'].map((id) => document.getElementById(id)).filter(Boolean);
  const hdrEl = qs('.hdr');
  const S = { vh: innerHeight, vw: innerWidth, hdr: 80, docH: 1 };
  const B = [];
  chain.forEach((s, n) => {
    s.classList.add('tx-sec');
    s.style.setProperty('--txg', n % 2 ? 'var(--bg)' : 'color-mix(in srgb, var(--acc) 5%, var(--bg-2))');   /* alternating grounds */
    s.dataset.txz = 2 + n * 2; s.style.zIndex = s.dataset.txz;
    const v = document.createElement('i'); v.className = 'tx-veil'; v.setAttribute('aria-hidden', 'true'); s.appendChild(v);
    if (n) {
      const run = document.createElement('div'); run.className = 'tx-run'; run.setAttribute('aria-hidden', 'true');
      s.before(run);
      chain[n - 1].classList.add('tx-pin');
      B.push({ o: chain[n - 1], i: s, run, k: n - 1, st: 0 });
    }
  });
  const RUN = MODES[mode][3];
  const HOLD = 0.45;   /* reading pause: a section that has arrived stays pinned for this many screen heights of scroll before the next change starts */
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;
  const PROPS = ['transform', 'transformOrigin', 'opacity', 'clipPath', 'backgroundColor', 'filter', 'borderRadius', 'boxShadow', 'pointerEvents', 'backfaceVisibility'];
  function reset(el) {
    PROPS.forEach((k) => { el.style[k] = ''; });
    el.style.setProperty('--veil', '0'); el.style.zIndex = el.dataset.txz || '';
    el.classList.remove('tx-o', 'tx-i');
  }

  let impl = null, dirty = true, lastY = -1;
  function measure() {
    html.classList.add('tx-measure');
    S.vh = innerHeight; S.vw = innerWidth; S.hdr = hdrEl ? hdrEl.offsetHeight : 0;
    const sp = LP.sp() ? 0.8 : 1, r = Math.round(RUN * S.vh * sp), h = Math.round(HOLD * S.vh * sp);
    B.forEach((b) => { b.run.style.height = r + h + 'px'; });
    B.forEach((b) => {
      b.oh = b.o.offsetHeight; b.ot = docTop(b.o); b.it = docTop(b.i); b.ih = b.i.offsetHeight;
      b.topS = Math.min(S.hdr, S.vh - b.oh);   /* the outgoing section pins when its bottom meets the screen (or under the header) */
      b.y0 = b.ot - b.topS + h; b.y1 = b.it - S.hdr; b.D = Math.max(1, b.y1 - b.y0);   /* the pause comes first, the scene keeps its own length */
      b.o.style.top = b.topS + 'px';
    });
    S.docH = html.scrollHeight;
    if (impl && impl.measure) impl.measure();
    html.classList.remove('tx-measure');
    B.forEach((b) => { if (b.st === 1) b.st = -1; });   /* re-run active scenes with the new numbers */
    dirty = true;
  }

  function update(y, t) {
    const next = B.map((b) => { const p = (y - b.y0) / b.D; return { b, p, st: p <= 0 ? 0 : p >= 1 ? 2 : 1 }; });
    /* first close scenes that stopped running (a scene shares a section with its neighbour), then run the active ones */
    next.forEach(({ b, st }) => {
      if (b.st !== st && (b.st === 1 || b.st === -1)) { reset(b.o); reset(b.i); if (impl.end) impl.end(b); }
    });
    next.forEach(({ b, p, st }) => {
      if (st !== 1) { b.st = st; return; }
      if (b.st !== 1) { reset(b.o); reset(b.i); b.hideI = false; b.o.classList.add('tx-o'); b.i.classList.add('tx-i'); if (impl.start) impl.start(b, y); b.st = 1; }
      b.pin = S.hdr - (b.it - y);   /* holds the incoming section with its top under the header */
      b.p = p;
      impl.run(b, p, t);
    });
    /* sections that have been covered are not painted; a version can also keep the incoming one hidden for a while (b.hideI).
       One pass for all, since a section is the incoming one of a scene and the outgoing one of the next */
    const hide = new Set();
    B.forEach((b) => { if (b.st === 2) hide.add(b.o); if (b.st === 1 && b.hideI) hide.add(b.i); });
    chain.forEach((s) => { s.style.visibility = hide.has(s) ? 'hidden' : ''; });
    if (impl.frame) impl.frame(y, t, B.find((b) => b.st === 1) || null);
  }
  function loop(t) {
    /* late layout (images, fonts) changed the page: measure again (only between scenes, at most twice a second) */
    if (S.re && t - (S.reT || 0) > 500 && !B.some((b) => b.st === 1) && Math.abs(html.scrollHeight - S.docH) > 40) { S.reT = t; S.docH = html.scrollHeight; S.re(); }
    const y = scrollY;
    if (impl && (y !== lastY || dirty || (impl.always && impl.always()))) { lastY = y; dirty = false; update(y, t); }
    requestAnimationFrame(loop);
  }
  function start(m) {
    impl = m;
    let rq = 0; const re = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(measure); }; S.re = re;
    addEventListener('resize', re); addEventListener('load', re);
    if (document.fonts) document.fonts.ready.then(re);
    measure();
    dispatchEvent(new Event('resize'));   /* the runways changed the page: let w11.js measure again */
    requestAnimationFrame(loop);
  }
  const cssVar = (k) => getComputedStyle(html).getPropertyValue(k).trim();
  const veil = (el, v) => el.style.setProperty('--veil', f(v, 3));
  /* transform-origin at the centre of the content area (under the header), for the pinned outgoing / held incoming section */
  const oMid = (b) => `50% ${f((S.vh + S.hdr) / 2 - b.topS, 1)}px`;
  const iMid = () => `50% ${f((S.vh - S.hdr) / 2, 1)}px`;
  const hold = (b) => `translateY(${f(b.pin, 1)}px)`;

  /* ======================= X1 Flip: the page flips up toward you like a calendar sheet ======================= */
  function flip() {
    return {
      run(b, p) {
        const o = b.o, i = b.i;
        if (o.id === 'fv') {   /* the FV has no sheet of its own (the ribbon is behind it): the next page stands up over it instead */
          const r = io(seg(p, 0, 0.9));
          i.style.transformOrigin = `50% ${f(S.vh - S.hdr, 1)}px`;   /* hinge = bottom of the screen */
          i.style.transform = `${hold(b)} perspective(${f(S.vh * 1.6, 0)}px) rotateX(${f((1 - r) * 84)}deg)`;
          i.style.borderRadius = f(28 * (1 - r), 1) + 'px';
          veil(i, (1 - r) * 0.8);
          o.style.transformOrigin = oMid(b);
          o.style.transform = `scale(${f(1 - 0.08 * r, 4)})`;
          veil(o, r);
          return;
        }
        const a = io(seg(p, 0, 0.8)), u = io(seg(p, 0.08, 1));
        o.style.zIndex = +i.dataset.txz + 1;   /* the sheet that flips is on top */
        o.style.backfaceVisibility = 'hidden';
        o.style.transformOrigin = `50% ${f(S.hdr - b.topS, 1)}px`;   /* hinge = top of the content area */
        o.style.transform = `perspective(${f(S.vh * 1.6, 0)}px) rotateX(${f(-a * 100)}deg)`;   /* the free edge swings up and away, like a garage door */
        veil(o, a);
        const s = 0.9 + 0.1 * u;
        i.style.transformOrigin = iMid();
        i.style.transform = `${hold(b)} scale(${f(s, 4)})`;
        i.style.borderRadius = f(28 * (1 - u), 1) + 'px';
        veil(i, 1 - u);
      }
    };
  }

  /* ======================= X2 Chapter: a chapter screen crosses the screen on 21° between sections =======================
     References: React Bits Staggered Menu (a pale pre-layer leads the panel in and trails it out), Split Text / Blur Text
     (letters and characters enter one by one), and Originkit Vector Wordmark (the big numeral is drawn as an outline with its
     construction boxes, anchor squares and sizes), 3D Stagger Flip and Dynamic Weight (a heavier weight rolls across the
     EN title). A rail at the bottom shows the five chapters on one line: the career as a line, not a point. */
  function chapter() {
    const IDS = ['concept', 'features', 'data', 'outreach', 'news'];
    const CH = { concept: 'Service Concept', features: 'Service Feature', data: 'Our Data', outreach: 'Outreach', news: 'News' };
    const lk = document.createElement('link'); lk.rel = 'stylesheet';
    lk.href = 'https://fonts.googleapis.com/css2?family=Heebo:wght@100..900&display=swap';   /* variable Heebo for the weight wave */
    document.head.appendChild(lk);
    const NS = 'http://www.w3.org/2000/svg';
    const pre = document.createElement('div'); pre.className = 'tx-ch-pre'; pre.setAttribute('aria-hidden', 'true');
    const ch = document.createElement('div'); ch.className = 'tx-ch'; ch.setAttribute('aria-hidden', 'true');
    ch.innerHTML = `<svg class="tx-ch__edge"><line></line></svg>
      <svg class="tx-ch__num"><g class="tx-ch__guides"></g><text class="tx-ch__digits"></text></svg>
      <div class="tx-ch__in"><p class="tx-ch__meta"><i></i><span>Chapter</span><b></b></p><p class="tx-ch__en"></p><i class="tx-ch__bar"></i><p class="tx-ch__jp"></p></div>
      <ol class="tx-ch__rail"><em class="tx-ch__prog"></em>${IDS.map((id, k) => `<li><i></i><b>0${k + 1}</b><span>${CH[id]}</span></li>`).join('')}</ol>`;
    document.body.append(pre, ch);
    const $ = (c) => qs(c, ch);
    const meta = $('.tx-ch__meta'), metaNo = $('.tx-ch__meta b'), en = $('.tx-ch__en'), jp = $('.tx-ch__jp'), bar = $('.tx-ch__bar'), inner = $('.tx-ch__in');
    const edge = $('.tx-ch__edge line'), num = $('.tx-ch__num'), digits = $('.tx-ch__digits'), guides = $('.tx-ch__guides');
    const rail = $('.tx-ch__rail'), prog = $('.tx-ch__prog'), stops = qsa('li', rail);
    let cur = null, L = [], J = [], G = { rects: [], sq: [], lbl: [] }, idx = 0, DL = 3000;

    /* the numeral, drawn by its outline; guides = tight glyph boxes from canvas metrics */
    function buildNumeral(txt) {
      const vw = S.vw, H = S.vh - S.hdr, sp = vw <= 720;
      const fs = Math.round(sp ? Math.min(vw * 0.62, H * 0.42) : Math.min(H * 0.74, vw * 0.34));
      const pad = Math.round(fs * 0.08), W = Math.round(fs * 1.28) + pad, Hs = Math.round(fs * 1.08);
      num.setAttribute('width', W); num.setAttribute('height', Hs); num.setAttribute('viewBox', `0 0 ${W} ${Hs}`);
      const base = Math.round(Hs * 0.86);
      digits.textContent = txt;
      digits.setAttribute('x', W - pad); digits.setAttribute('y', base); digits.style.fontSize = fs + 'px';
      DL = Math.round(fs * 7); digits.style.strokeDasharray = DL;
      const cx = document.createElement('canvas').getContext('2d');
      cx.font = `500 ${fs}px "Shippori Mincho B1"`;
      const chars = [...txt], ws = chars.map((c) => cx.measureText(c).width);
      let x = W - pad - ws.reduce((a, b) => a + b, 0);
      guides.textContent = ''; G = { rects: [], sq: [], lbl: [] };
      const mk = (tag, at) => { const e = document.createElementNS(NS, tag); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); guides.appendChild(e); return e; };
      mk('line', { x1: 0, y1: base, x2: W, y2: base, class: 'g-base' });
      chars.forEach((c, k) => {
        const m = cx.measureText(c), x0 = x - m.actualBoundingBoxLeft, x1 = x + m.actualBoundingBoxRight, y0 = base - m.actualBoundingBoxAscent, y1 = base + m.actualBoundingBoxDescent;
        const r = mk('rect', { x: f(x0, 1), y: f(y0, 1), width: f(x1 - x0, 1), height: f(y1 - y0, 1), class: 'g-box' });
        r.dataset.len = 2 * (x1 - x0 + y1 - y0); G.rects.push(r);
        [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([a, b2], q) => G.sq.push(mk('rect', { x: f(a - 3.5, 1), y: f(b2 - 3.5, 1), width: 7, height: 7, class: q === 3 && k === 0 ? 'g-sq is-red' : 'g-sq' })));
        const t = mk('text', { x: f(x0, 1), y: f(y0 - 12, 1), class: 'g-lbl' }); t.textContent = `W ${Math.round(x1 - x0)}  H ${Math.round(y1 - y0)}`; G.lbl.push(t);
        x += ws[k];
      });
    }
    function split(b) {
      const id = b.i.id; idx = Math.max(0, IDS.indexOf(id));
      metaNo.textContent = `0${idx + 1} / 05`;
      en.innerHTML = CH[id].split(' ').map((w) => `<span class="w">${[...w].map((c) => `<span class="l">${c}</span>`).join('')}</span>`).join('');
      L = qsa('.l', en);
      /* JP: the section's own heading, one line per span / text run, then one span per character */
      const h = qs('.sh__h, .w3c__h', b.i), lines = [];
      let run = null;
      (h ? [...h.childNodes] : []).forEach((n) => {
        if (n.nodeType === 3) { if (!n.textContent.trim()) return; if (!run) { run = { cls: '', t: '' }; lines.push(run); } run.t += n.textContent.trim(); }
        else if (n.nodeName === 'SPAN') { run = null; lines.push({ cls: n.className, t: n.textContent.trim() }); }
      });
      jp.innerHTML = lines.map((r) => `<span class="ln ${r.cls}">${[...r.t].map((c) => `<span class="c">${c}</span>`).join('')}</span>`).join('');
      J = qsa('.c', jp);
      stops.forEach((li, k) => { li.classList.toggle('is-past', k < idx); li.classList.toggle('is-on', k === idx); });
      buildNumeral(`0${idx + 1}`);
    }
    const panel = (el, xl, xr, sk, H) => { el.style.clipPath = `polygon(${f(xl + sk, 1)}px 0, ${f(xr + sk + 1, 1)}px 0, ${f(xr + 1, 1)}px ${f(H, 0)}px, ${f(xl, 1)}px ${f(H, 0)}px)`; };
    return {
      measure() { if (cur) buildNumeral(digits.textContent); },
      start(b) { if (cur === b) return; cur = b; split(b); },
      end() { ch.style.display = 'none'; pre.style.display = 'none'; },
      run(b, p) {
        const vw = S.vw, H = S.vh - S.hdr, sk = H * SLANT, X0 = vw + 2, X1 = -sk - 2;
        /* panels: the pale pre-layer leads in and trails out */
        const aP = io(seg(p, 0, 0.24)), a = io(seg(p, 0.05, 0.3)), c = io(seg(p, 0.68, 0.94)), cP = io(seg(p, 0.74, 1));
        pre.style.display = ch.style.display = 'block';
        panel(pre, lerp(X0, X1, aP), lerp(X0, X1, cP), sk, H);
        const xL = lerp(X0, X1, a), xR = lerp(X0, X1, c);
        panel(ch, xL, xR, sk, H);
        /* red hairline on the moving edge */
        const ex = a < 1 ? xL : xR, eo2 = a < 1 ? (a > 0 ? 1 : 0) : (c > 0 && c < 1 ? 1 : 0);
        edge.setAttribute('x1', f(ex + sk, 1)); edge.setAttribute('y1', 0); edge.setAttribute('x2', f(ex, 1)); edge.setAttribute('y2', f(H, 0));
        edge.style.opacity = eo2;
        /* content leaves with the panel, in layers */
        const out = -c * vw * 0.6, dr = seg(p, 0.3, 0.72);
        inner.style.transform = `translate(${f(out * 1.15 - dr * 18, 1)}px, -50%)`;
        num.style.transform = `translate(${f(out * 0.8 + dr * 26, 1)}px, -52%)`;
        rail.style.transform = `translateX(${f(out, 1)}px)`;
        /* meta + bar */
        const tm = eo(seg(p, 0.14, 0.3));
        meta.style.opacity = f(tm, 3); meta.style.transform = `translateY(${f((1 - tm) * 14, 1)}px)`;
        bar.style.transform = `scaleX(${f(eo(seg(p, 0.3, 0.48)), 3)})`;
        /* EN: 3D stagger flip, then a heavier weight rolls across (Dynamic Weight) */
        const n = L.length, wc = lerp(-0.35, 1.35, seg(p, 0.36, 0.74));
        L.forEach((l, k) => {
          const t = eo(seg(p, 0.15 + (0.16 * k) / Math.max(1, n - 1), 0.29 + (0.16 * k) / Math.max(1, n - 1)));
          const pos = (k + 0.5) / n, bump = Math.exp(-((pos - wc) ** 2) / (2 * 0.075 * 0.075));
          l.style.transform = `perspective(700px) translateY(${f((1 - t) * 0.35, 3)}em) rotateX(${f((1 - t) * -96, 1)}deg)`;
          l.style.opacity = f(Math.min(1, t * 1.6), 3);
          l.style.fontWeight = Math.round(lerp(120, 300, t) + 560 * bump);
        });
        /* JP: characters de-blur in turn */
        const m = J.length;
        J.forEach((cEl, k) => {
          const t = eo(seg(p, 0.3 + (0.14 * k) / Math.max(1, m - 1), 0.4 + (0.14 * k) / Math.max(1, m - 1)));
          cEl.style.opacity = f(t, 3); cEl.style.filter = t < 1 ? `blur(${f((1 - t) * 10, 1)}px)` : '';
          cEl.style.transform = `translateY(${f((1 - t) * 0.45, 3)}em)`;
        });
        /* numeral: guides draw, the outline traces, a faint fill comes in, the guides go */
        const tg = seg(p, 0.16, 0.34), tq = seg(p, 0.22, 0.36), gOut = 1 - seg(p, 0.52, 0.64);
        G.rects.forEach((r) => { const len = +r.dataset.len; r.style.strokeDasharray = len; r.style.strokeDashoffset = f(len * (1 - eo(tg)), 1); });
        G.sq.forEach((q, k) => { const t = seg(tq, k / G.sq.length * 0.7, k / G.sq.length * 0.7 + 0.3); q.style.opacity = f(t, 3); });
        G.lbl.forEach((t) => { t.style.opacity = f(seg(p, 0.26, 0.36), 3); });
        guides.style.opacity = f(gOut, 3);
        const td = io(seg(p, 0.18, 0.5));
        digits.style.strokeDashoffset = f(DL * (1 - td), 0);
        digits.style.fillOpacity = f(0.08 * seg(p, 0.42, 0.6), 3);
        digits.style.strokeOpacity = f(lerp(0.8, 0.34, seg(p, 0.46, 0.62)), 3);
        /* rail: in, then the red line runs from the last chapter to this one */
        const tr = eo(seg(p, 0.2, 0.34));
        rail.style.opacity = f(tr, 3);
        const w0 = Math.max(0, idx - 1) * 20, w1 = idx * 20;
        prog.style.width = f(lerp(w0, w1, io(seg(p, 0.32, 0.56))), 2) + '%';
        stops[idx].style.setProperty('--on', f(seg(p, 0.5, 0.58), 3));
        /* sections: the old one is pushed left and pales as the panel covers it; the new one is under the panel when it opens */
        b.o.style.transform = `translateX(${f(-a * 70, 1)}px)`; veil(b.o, a * 0.8);
        b.hideI = p < 0.3;
        b.i.style.transformOrigin = iMid();
        b.i.style.transform = `${hold(b)} scale(${f(1.06 - 0.06 * cP, 4)})`;
      }
    };
  }

  /* ======================= X5 Line: the camera rises over a map of the chapters and travels the red career line =======================
     Sections become cards on a navy field. The map tilts back like a crawl (passed chapters recede, the next one comes up toward
     you), the red line runs through every chapter stop, its head travels to the next chapter, and the camera dives in.
     One camera for everything: every layer gets perspective(P) rotateX(tilt) scale(s) translate(world − target), with its
     transform-origin on the same screen point, so the separate elements share one 3D space. */
  function line() {
    const CH = { concept: ['01', 'Service Concept'], features: ['02', 'Service Feature'], data: ['03', 'Our Data'], outreach: ['04', 'Outreach'], news: ['05', 'News'] };
    const NS = 'http://www.w3.org/2000/svg';
    const field = document.createElement('i'); field.className = 'tx-field'; field.setAttribute('aria-hidden', 'true');
    const back = document.createElement('div'); back.className = 'tx-world tx-world--back'; back.setAttribute('aria-hidden', 'true');
    const top = document.createElement('div'); top.className = 'tx-world tx-world--top'; top.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tx-path');
    const ahead = document.createElementNS(NS, 'line'), walked = document.createElementNS(NS, 'line'), head = document.createElement('i');
    ahead.setAttribute('class', 'is-ahead'); walked.setAttribute('class', 'is-walked'); head.className = 'tx-head';
    svg.append(ahead, walked); top.append(svg);
    const bg = qs('.w6bg');
    if (bg) bg.after(field); else document.body.prepend(field);
    field.after(back); document.body.appendChild(top);
    let stops = [], ghosts = [];   /* per scene: chapter stops on the line (marker + label) and cover cards for the other chapters */
    const jpOf = (sec) => { const h = qs('.sh__h, .w3c__h', sec); if (!h) return ''; const sp = qs('span:not(.dim)', h); return (sp ? sp.textContent : h.textContent).trim(); };
    function build(b) {
      [...top.querySelectorAll('.tx-stop')].forEach((e) => e.remove()); back.textContent = ''; top.append(head);
      const vh = S.vh, hdr = S.hdr, G = vh * 0.36, cardH = vh - hdr, CAP = vh * 1.3;
      /* world = the screen at p = 0. The outgoing card ends where it ends on screen; the next waits G below, on the slash */
      const oBot = b.topS + b.oh, oTop = oBot - Math.min(b.oh, CAP);
      const yI = oBot + G, iBot = yI + Math.min(b.ih, CAP);
      const xAt = (y) => -(y - hdr) * SLANT;   /* a card whose top is at y sits here, so its own view is on the line */
      b.w = { G, oTop, oBot, yI, iBot, Dx: xAt(yI) };
      const cards = [];   /* [section, top] in order down the line */
      const prev = chain[b.k - 1], next = chain[b.k + 2];
      if (prev && CH[prev.id]) cards.push([prev, oTop - G - cardH, true]);
      cards.push([b.o, oTop, false], [b.i, yI, false]);
      if (next) cards.push([next, iBot + G, true]);
      stops = cards.filter(([sec]) => CH[sec.id]).map(([sec, y, ghost]) => {
        const st = document.createElement('div'); st.className = 'tx-stop';
        st.innerHTML = `<i></i><b>${CH[sec.id][0]}</b><span>${CH[sec.id][1]}</span>`;
        const ym = y - G * 0.5;
        st.style.left = f(S.vw / 2 - (ym - (S.vh + hdr) / 2) * SLANT, 1) + 'px'; st.style.top = f(ym, 1) + 'px';
        top.appendChild(st);
        if (ghost) {
          const g = document.createElement('div'); g.className = 'tx-ghost';
          g.style.cssText = `left:${f(xAt(y), 1)}px;top:${f(y, 1)}px;width:${S.vw}px;height:${f(cardH, 0)}px;background:${sec.style.getPropertyValue('--txg') || 'var(--bg)'}`;
          g.innerHTML = `<p class="tx-ghost__no">${CH[sec.id][0]}<span>/ 05</span></p><p class="tx-ghost__en">${CH[sec.id][1]}</p><p class="tx-ghost__jp">${jpOf(sec)}</p>`;
          back.appendChild(g);
        }
        return { st, y: ym };
      });
      b.w.yTop = cards[0][1] - G; b.w.yBot = cards[cards.length - 1][1] + cardH + G;
    }
    return {
      measure() { svg.setAttribute('width', S.vw); svg.setAttribute('height', S.vh); },
      start(b) { build(b); },
      end() { [field, back, top].forEach((e) => { e.style.opacity = 0; }); },
      run(b, p) {
        if (!b.w) build(b);
        const vw = S.vw, vh = S.vh, hdr = S.hdr, w = b.w, C = [vw / 2, (vh + hdr) / 2], P = Math.round(vh * 1.6);
        const zo = io(seg(p, 0, 0.28)), zi = io(seg(p, 0.72, 1)), z = zo - zi;
        const s = 1 - 0.52 * z, th = 42 * z, rz = -5 * z * Math.sin(Math.PI * seg(p, 0, 1));
        const q = io(seg(p, 0.14, 0.86)), Tx = w.Dx * q, Ty = (w.yI - hdr) * q;
        const cam = (el, wx, wy, top0) => {
          el.style.transformOrigin = `${f(C[0], 1)}px ${f(C[1] - top0, 1)}px`;
          el.style.transform = `perspective(${P}px) rotateX(${f(th)}deg) rotateZ(${f(rz)}deg) scale(${f(s, 4)}) translate(${f(wx - Tx, 1)}px, ${f(wy - top0 - Ty, 1)}px)`;
        };
        /* the two real sections, cut to card length with rounded corners */
        const R = f(44 * z, 1), cap = vh * 1.3;
        cam(b.o, 0, b.topS, b.topS);
        if (b.o.id === 'fv') b.o.style.setProperty('background-color', `color-mix(in srgb, var(--wv-bg) ${f(z * 100, 1)}%, transparent)`, 'important');   /* the FV has no ground of its own */
        b.o.style.clipPath = `inset(${f(Math.max(0, b.oh - cap), 0)}px 0 0 0 round ${R}px)`;
        cam(b.i, w.Dx, w.yI, b.it - scrollY);
        b.i.style.clipPath = `inset(0 0 ${f(Math.max(0, b.ih - cap), 0)}px 0 round ${R}px)`;
        cam(back, 0, 0, 0); cam(top, 0, 0, 0);
        field.style.opacity = back.style.opacity = f(z, 3);
        /* the career line: walked part in red up to the head, the way ahead as a hairline */
        const lx = (y) => C[0] - (y - C[1]) * SLANT, yh = C[1] + Ty + lerp(-0.12, 0.12, q) * vh;
        const set = (el, y1, y2) => { el.setAttribute('x1', f(lx(y1), 1)); el.setAttribute('y1', f(y1, 1)); el.setAttribute('x2', f(lx(y2), 1)); el.setAttribute('y2', f(y2, 1)); };
        set(walked, w.yTop, yh); set(ahead, yh, w.yBot);
        head.style.left = f(lx(yh), 1) + 'px'; head.style.top = f(yh, 1) + 'px';
        stops.forEach((o) => o.st.classList.toggle('is-past', o.y <= yh));
        top.style.opacity = f(seg(p, 0.06, 0.2) * (1 - seg(p, 0.8, 0.94)), 3);
      }
    };
  }

  /* ======================= X6 Cascade: blocks leave one by one into depth, the next section builds up from below ======================= */
  function cascade() {
    const SEL = ['.w3c__sticky', '.w3c__s', '.w6f__head', '.w6card__txt', '.w6card__vis', '.w11d__head', '.w11n__item', '.w11o .sh', '.w11o__side > *',
      '.w11o__h', '.w11o__conf', '.w11news__head', '.w11news__feat', '.w11news__list li'].join(',');   /* FV leaves as one piece (its copy has its own parallax) */
    const blk = new Map(chain.map((s) => [s, qsa(SEL, s)]));
    blk.forEach((l) => l.forEach((el) => el.setAttribute('data-txb', '')));
    const keepX = (el) => (el.classList.contains('w3c__s') ? ' translateX(calc((1 - var(--k)) * 10px))' : '');
    const clear = (l) => l.forEach((el) => { el.style.transform = ''; el.style.opacity = ''; });
    return {
      start(b) {
        const vh = S.vh, hdr = S.hdr;
        clear(blk.get(b.o)); clear(blk.get(b.i));
        b.ob = blk.get(b.o).filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > hdr && r.top < vh && r.height; })
          .sort((x, y) => x.getBoundingClientRect().top - y.getBoundingClientRect().top);
        const it = b.i.getBoundingClientRect().top;
        b.ib = blk.get(b.i).map((el) => [el, el.getBoundingClientRect().top - it]).filter(([el, ly]) => ly < vh - hdr - 10 && el.offsetHeight)
          .sort((x, y) => x[1] - y[1]).map(([el]) => el);
      },
      end(b) { clear(blk.get(b.o)); clear(blk.get(b.i)); },
      run(b, p) {
        b.ob.forEach((el, k) => {
          const d = Math.min(k, 7) * 0.035, e = ei(seg(p, d, d + 0.3));
          el.style.transform = `perspective(1200px) translate3d(0, ${f(-90 * e, 1)}px, ${f(-260 * e, 1)}px) rotateX(${f(24 * e)}deg)${keepX(el)}`;
          el.style.opacity = f(1 - e, 3);
        });
        if (b.ob.length) b.o.style.opacity = f(1 - seg(p, 0.36, 0.48), 3);
        else {
          const e = ei(seg(p, 0, 0.42));
          b.o.style.transformOrigin = oMid(b);
          b.o.style.transform = `perspective(1200px) translate3d(0, ${f(-90 * e, 1)}px, ${f(-260 * e, 1)}px) rotateX(${f(18 * e)}deg)`;
          b.o.style.opacity = f(1 - e, 3);
        }
        b.i.style.transform = hold(b);
        b.i.style.opacity = f(seg(p, 0.4, 0.5), 3);
        b.ib.forEach((el, k) => {
          const d = 0.42 + Math.min(k, 7) * 0.04, e = eo(seg(p, d, Math.min(1, d + 0.3)));
          el.style.transform = `perspective(1200px) translate3d(0, ${f(120 * (1 - e), 1)}px, ${f(-300 * (1 - e), 1)}px) rotateX(${f(-20 * (1 - e))}deg)${keepX(el)}`;
          el.style.opacity = f(e, 3);
        });
      }
    };
  }

  /* ---------- three.js ---------- */
  function hexOf(v, fb) { v = (v || '').trim(); if (/^#[0-9a-f]{6}$/i.test(v)) return v; if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).replace(/./g, (c) => c + c); return fb; }
  async function three() {
    try { return await import(THREE_URL); } catch (e) { cap.innerHTML += '<br>three.js を読み込めませんでした（オフライン？）'; cap.classList.remove('is-hide'); return null; }
  }
  function canvas3d(cls, after) {
    const c = document.createElement('canvas'); c.className = 'tx3d ' + cls; c.setAttribute('aria-hidden', 'true');
    if (after) after.after(c); else document.body.appendChild(c);
    return c;
  }
  function rectGeo(T, w, h, r) {   /* outline with small rounded corners (the DS radius) */
    const pts = [], n = 4;
    [[w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180], [w - r, -h + r, 270]].forEach(([cx, cy, a0]) => {
      for (let k = 0; k <= n; k++) { const a = ((a0 + (90 * k) / n) * Math.PI) / 180; pts.push(new T.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0)); }
    });
    pts.push(pts[0].clone());
    return new T.BufferGeometry().setFromPoints(pts);
  }

  /* ======================= X3 Warp: the camera flies through one 3D zone per section =======================
     Every scene change is a flight of G units into the next section's zone, each built from that section's own content and
     flown with its own camera move:
       01 Concept  — the career line: a red line grows ahead of the camera and joins square markers (points become a line),
                     with the three key phrases of the concept along it. Camera rises and banks.
       02 Features — the three AI uses: the pipeline (Figma → rules.md → コード生成 → #200), a ring waveform for the interview
                     audio (the camera passes through it), and a grid of job cards with one match. Camera does a barrel roll.
       03 Data     — a field of bars; three towers carry the real figures (100万人 / 4000+ / 10000+). Camera swoops up and
                     looks down over it.
       04 Outreach — signal rings sent out ahead, the co-host names on a turning ring, the sponsor years on stage screens.
                     Camera banks into a turn.
       05 News     — a helix of article cards with their date. Camera corkscrews.
     The chapter number + name flies past in the middle of each change. */
  async function warp() {
    const T = await three(); if (!T) return null;
    const cv = canvas3d('tx3d--back', qs('.w6bg'));
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, 0.1, 140);
    scene.fog = new T.Fog(0xffffff, 5, 44);
    const K = 0.004, G = 42;   /* units per px of reading scroll; units flown per scene change */
    const camZ = (y) => -(K * y + G * B.reduce((a, b) => a + io(clamp((y - b.y0) / b.D)), 0));
    const CH = [['01', 'Service Concept'], ['02', 'Service Feature'], ['03', 'Our Data'], ['04', 'Outreach'], ['05', 'News']];
    const TAU = Math.PI * 2;
    /* each scene's camera move: offset, roll, look offset and FOV kick for progress p (all back to rest at p = 0 and 1) */
    const kickOf = (p) => Math.sin(Math.PI * p);
    const MOVES = [
      (p) => { const k = kickOf(p); return { x: -0.6 * k, y: 1.3 * k, roll: -0.24 * k, lx: 0, ly: -0.8 * k, fov: 18 * k }; },
      (p) => { const k = kickOf(p); return { x: 0, y: 0, roll: TAU * io(seg(p, 0.12, 0.88)), lx: 0, ly: 0, fov: 24 * k }; },
      (p) => { const k = kickOf(p); return { x: 0.8 * k, y: 4.2 * k, roll: 0.1 * k, lx: 0, ly: -6.5 * k, fov: 14 * k }; },
      (p) => { const k = kickOf(p); return { x: 3 * k, y: 0.4 * k, roll: -0.42 * k, lx: 4.5 * k, ly: 0, fov: 16 * k }; },
      (p) => { const k = kickOf(p), a = TAU * p; return { x: 1.4 * Math.sin(a), y: 0.8 * (1 - Math.cos(a)), roll: -0.5 * Math.sin(a), lx: 0, ly: 0, fov: 20 * k }; }
    ];
    const moveOf = (b, p) => (MOVES[b.k] || MOVES[0])(p);

    let grp = null, anim = [], disposables = [];
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth - 0.5; ptr.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    function colours() {
      const light = html.classList.contains('mode-light');
      return { light, ink: light ? hexOf(cssVar('--acc'), '#0D267B') : '#C8D2F0', red: light ? '#D70C18' : '#FF6161', bg: hexOf(cssVar('--wv-bg'), light ? '#ffffff' : '#0b1220') };
    }
    /* text on a plane (canvas texture), height h in world units; lines = [{t, f (css font), c, gap}] */
    function label(lines, h, align = 'left') {
      const c = document.createElement('canvas'), x = c.getContext('2d'), sc = 2;
      let W = 0, H = 0;
      lines.forEach((l) => { x.font = l.f; l.w = x.measureText(l.t).width; l.h = parseFloat(l.f.match(/(\d+)px/)[1]) * 1.25 + (l.gap || 0); W = Math.max(W, l.w); H += l.h; });
      c.width = Math.ceil((W + 16) * sc); c.height = Math.ceil((H + 8) * sc);
      x.scale(sc, sc); x.textBaseline = 'top';
      let y = 4;
      lines.forEach((l) => { x.font = l.f; x.fillStyle = l.c; x.fillText(l.t, align === 'center' ? 8 + (W - l.w) / 2 : 8, y + (l.gap || 0)); y += l.h; });
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const w = (h * c.width) / c.height, geo = new T.PlaneGeometry(w, h);
      if (align === 'left') geo.translate(w / 2, 0, 0);
      disposables.push(tex, mat);
      return new T.Mesh(geo, mat);
    }
    const lineMat = (col, op) => { const m = new T.LineBasicMaterial({ color: col, transparent: true, opacity: op }); disposables.push(m); return m; };
    const flat = (col, op = 1) => { const m = new T.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op, side: T.DoubleSide }); disposables.push(m); return m; };
    const seg3 = (pts, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); return new T.LineSegments(g, mat); };
    const square = (sz, mat) => new T.Mesh(new T.PlaneGeometry(sz, sz), mat);

    function build() {
      if (grp) { scene.remove(grp); grp.traverse((o) => o.geometry && o.geometry.dispose()); disposables.forEach((d) => d.dispose()); }
      grp = new T.Group(); scene.add(grp); anim = []; disposables = []; seed = 7;
      const C = colours(), FF = { jp: cssVar('--ff-jp') || 'sans-serif', en: cssVar('--ff-en') || 'Heebo, sans-serif', mi: '"Shippori Mincho B1", serif' };
      const thin = lineMat(C.ink, 0.32), mid = lineMat(C.ink, 0.6), strong = lineMat(C.ink, 0.9), redL = lineMat(C.red, 0.95);
      const inkF = flat(C.ink), redF = flat(C.red);
      B.forEach((b, k) => {
        const zMid = camZ(b.y0 + b.D * 0.5), z0 = camZ(b.y0 + b.D * 0.3);
        const z1 = B[k + 1] ? camZ(B[k + 1].y0 + B[k + 1].D * 0.3) : camZ(S.docH) - 14;
        const L = z0 - z1, at = (t) => z0 - L * t;
        const zone = new T.Group(); grp.add(zone);
        /* the chapter title flies past mid-change */
        const tt = label([{ t: CH[k][0], f: `500 120px ${FF.mi}`, c: C.red }, { t: CH[k][1].toUpperCase(), f: `300 64px ${FF.en}`, c: C.ink, gap: 6 }], 2.2);
        tt.position.set(1.1, -0.2, zMid - 9); zone.add(tt);
        if (k === 0) {   /* ---------- 01 Concept: the career line ---------- */
          const pts = [];
          for (let t = 0; t <= 1.0001; t += 1 / 60) pts.push(new T.Vector3(-3.2 + 5.6 * t + 0.9 * Math.sin(t * 7), -2.3 + 3.6 * t + 0.5 * Math.sin(t * 11 + 1), at(-0.05 + 1.05 * t)));
          const curve = new T.CatmullRomCurve3(pts), tube = new T.TubeGeometry(curve, 420, 0.045, 6, false);
          const tm = new T.Mesh(tube, redF); zone.add(tm);
          const total = tube.index.count;
          for (let t = 0.02; t < 1; t += 0.035) { const q = square(0.2, inkF); q.position.copy(curve.getPoint(t)); zone.add(q); const tk = curve.getPoint(t); zone.add(seg3([tk.x, tk.y - 0.18, tk.z, tk.x, -3.4, tk.z], thin)); }
          [['中長期のキャリアプラン', 0.22], ['伴走型の支援', 0.48], ['「人」の力', 0.74]].forEach(([t, u], n) => {
            const pnt = curve.getPoint(u), m = label([{ t, f: `700 64px ${FF.jp}`, c: C.ink }], 0.62);
            m.position.set(pnt.x + (n % 2 ? -3.4 : 0.5), pnt.y + 0.7, pnt.z); zone.add(m);
          });
          zone.add(seg3([-7, -3.4, z0 + 4, -7, -3.4, z1, 7, -3.4, z0 + 4, 7, -3.4, z1], thin));
          anim.push((t, cz) => { tube.setDrawRange(0, Math.floor(clamp((z0 + 2 - cz + 10) / (L + 2)) * total / 6) * 6); });
        } else if (k === 1) {   /* ---------- 02 Features: pipeline / audio ring / matching ---------- */
          const zp = at(0.12);
          ['Figma', 'rules.md', 'コード生成', '#200'].forEach((t, n) => {
            const g = new T.Group(), last = n === 3;
            g.add(new T.Line(rectGeo(T, 0.75, 0.42, 0.08), last ? redL : strong));
            const m = label([{ t, f: `${last ? 600 : 500} 56px ${last ? FF.mi : FF.en}`, c: last ? C.red : C.ink }], 0.36, 'center');
            m.position.z = 0.01; g.add(m);
            g.position.set(-3.6 + n * 1.0, 1.2 - n * 0.55, zp - n * 2.6); zone.add(g);
            if (n) zone.add(seg3([-3.6 + (n - 1) * 1.0 + 0.75, 1.2 - (n - 1) * 0.55, zp - (n - 1) * 2.6, -3.6 + n * 1.0 - 0.75, 1.2 - n * 0.55, zp - n * 2.6], mid));
          });
          const zr = at(0.42), NB = 120, wp = new Float32Array(NB * 6), wg = new T.BufferGeometry();
          wg.setAttribute('position', new T.BufferAttribute(wp, 3));
          const ring = new T.LineSegments(wg, strong); ring.position.z = zr; zone.add(ring);
          const ring2 = new T.Line(rectGeo(T, 3.9, 3.9, 3.85), thin); ring2.position.z = zr; zone.add(ring2);
          const lb = label([{ t: '面談音声 04:30', f: `500 48px ${FF.jp}`, c: C.ink }, { t: 'NEEDS BOARD', f: `500 30px ${FF.en}`, c: C.red, gap: 4 }], 0.7);
          lb.position.set(-1.1, 3.3, zr); zone.add(lb);
          anim.push((t) => {
            for (let n = 0; n < NB; n++) {
              const a = (n / NB) * TAU, v = 0.25 + 0.75 * Math.abs(Math.sin(n * 0.37 + t * 0.004) * Math.sin(n * 0.11 - t * 0.0023));
              const r0 = 3.0, r1 = 3.0 - 1.1 * v;
              wp.set([Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0], n * 6);
            }
            wg.attributes.position.needsUpdate = true; ring.rotation.z = t * 0.0002;
          });
          const zm = at(0.7), me = square(0.34, inkF); me.position.set(-3.2, -0.8, zm); zone.add(me);
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const hit = r === 1 && c === 2, x = 1.2 + c * 1.6, y = 1.2 - r * 1.1, zc = zm - c * 0.8;
            const g = new T.Line(rectGeo(T, 0.68, 0.42, 0.06), hit ? redL : mid); g.position.set(x, y, zc); zone.add(g);
            zone.add(seg3([x - 0.5, y + 0.15, zc, x + 0.3, y + 0.15, zc, x - 0.5, y - 0.05, zc, x + 0.1, y - 0.05, zc], hit ? redL : thin));
            if (c === 0 || hit) zone.add(seg3([-3.2, -0.8, zm, x - 0.68, y, zc], hit ? redL : thin));
          }
          const ml = label([{ t: 'MATCHING', f: `500 30px ${FF.en}`, c: C.red }, { t: '求人票解析', f: `700 48px ${FF.jp}`, c: C.ink, gap: 4 }], 0.7);
          ml.position.set(1.0, 2.6, zm); zone.add(ml);
        } else if (k === 2) {   /* ---------- 03 Data: a field of bars, three towers with the figures ---------- */
          const box = new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), floor = -3.2, bars = [];
          for (let z = z0 + 2; z > z1; z -= 1.3) for (let x = -7; x <= 7.01; x += 1.4) {
            if (Math.abs(x) < 1.5) continue;
            const h = 0.3 + Math.pow(rnd(), 2) * 2.6, m = new T.LineSegments(box, thin);
            m.scale.set(0.7, h, 0.7); m.position.set(x, floor + h / 2, z); zone.add(m); bars.push([m, h]);
          }
          const figs = [['100', '万人', 'キャリア登録者数'], ['4000', '+', '1ヶ月の伴走連絡数'], ['10000', '+', '1ヶ月のキャリア診断数']];
          figs.forEach(([n, u, cap], i) => {
            const zt = at(0.2 + i * 0.25), x = i % 2 ? 3.4 : -3.4, h = 4.2 + i * 0.6;
            const tw = new T.LineSegments(box, strong); tw.scale.set(1.2, h, 1.2); tw.position.set(x, floor + h / 2, zt); zone.add(tw); bars.push([tw, h]);
            const cap2 = square(1.2, redF); cap2.rotation.x = -Math.PI / 2; cap2.position.set(x, floor + h + 0.001, zt); zone.add(cap2);
            const m = label([{ t: cap, f: `700 40px ${FF.jp}`, c: C.ink }, { t: n + u, f: `500 128px ${FF.mi}`, c: C.ink, gap: 6 }], 1.5, 'center');
            m.position.set(x, floor + h + 1.1, zt); zone.add(m);
          });
          anim.push((t, cz) => { bars.forEach(([m, h]) => { const g = clamp((m.position.z - cz + 26) / 14); const v = h * (0.05 + 0.95 * eo(g)); m.scale.y = v; m.position.y = floor + v / 2; }); });
        } else if (k === 3) {   /* ---------- 04 Outreach: signals out, co-hosts around, sponsor years on screens ---------- */
          const rings = [];
          for (let n = 0; n < 9; n++) { const r = new T.Line(rectGeo(T, 1, 1, 0.12), lineMat(n % 3 ? C.ink : C.red, 0.8)); r.position.z = at(0.1 + n * 0.1); zone.add(r); rings.push(r); }
          anim.push((t) => { rings.forEach((r, n) => { const u = (t * 0.00025 + n / 9) % 1; r.scale.setScalar(1.6 + 6 * eo(u)); r.material.opacity = 0.9 * (1 - u * u); }); });
          const names = ['LayerX', 'YOUTRUST', '出前館', "Linc'well", 'Sun Asterisk', 'エクスプラザ'], orbit = new T.Group();
          names.forEach((t, n) => { const m = label([{ t, f: `500 48px ${t.match(/[ぁ-んァ-ン一-龥]/) ? FF.jp : FF.en}`, c: C.ink }], 0.42, 'center'); const a = (n / names.length) * TAU; m.position.set(Math.cos(a) * 3.6, Math.sin(a) * 2.4, 0); orbit.add(m); });
          orbit.position.z = at(0.35); zone.add(orbit);
          anim.push((t) => { orbit.rotation.z = t * 0.00012; orbit.children.forEach((m) => { m.rotation.z = -orbit.rotation.z; }); });
          [['2025', -4.2], ['2026', 4.2], ['2026', -4.2]].forEach(([yr, x], n) => {
            const g = new T.Group(); g.add(new T.Line(rectGeo(T, 1.9, 1.1, 0.08), strong));
            const m = label([{ t: 'プラチナスポンサー', f: `500 40px ${FF.jp}`, c: C.ink }, { t: yr, f: `500 120px ${FF.mi}`, c: C.red, gap: 4 }], 1.5, 'center');
            m.position.z = 0.01; g.add(m); g.position.set(x, 0.6, at(0.55 + n * 0.17)); g.rotation.y = x < 0 ? 0.5 : -0.5; zone.add(g);
          });
        } else {   /* ---------- 05 News: a helix of article cards ---------- */
          const cards = [], date = () => label([{ t: 'ASSIGN AGENT', f: `500 30px ${FF.en}`, c: C.ink }, { t: '2026.09.09', f: `500 44px ${FF.en}`, c: C.ink, gap: 2 }], 0.5);
          for (let n = 0; n < 22; n++) {
            const g = new T.Group(), first = n === 0;
            g.add(new T.Line(rectGeo(T, 0.95, 0.62, 0.06), first ? redL : mid));
            const d = date(); d.position.set(-0.8, 0.28, 0.01); g.add(d);
            g.add(seg3([-0.8, -0.12, 0, 0.75, -0.12, 0, -0.8, -0.32, 0, 0.35, -0.32, 0], first ? redL : thin));
            const a = n * 0.62, z = at(0.06 + n * 0.042);
            g.position.set(Math.cos(a) * 3.1, Math.sin(a) * 2.2, z); g.lookAt(0, 0, z + 6); zone.add(g); cards.push(g);
          }
          anim.push((t) => { cards.forEach((g, n) => { g.rotation.z = Math.sin(t * 0.0006 + n) * 0.06; }); });
        }
      });
    }
    let cz = null;
    document.addEventListener('lp:theme', () => { if (grp) build(); });
    return {
      always: () => true,
      measure() { R.setSize(S.vw, S.vh, false); cam.aspect = S.vw / S.vh; cam.updateProjectionMatrix(); build(); cz = null; },
      run(b, p) {
        const P = 1100, mv = moveOf(b, p), rl = f(mv.roll, 4);
        b.o.style.transformOrigin = oMid(b);
        b.o.style.transform = `perspective(${P}px) translateZ(${f(820 * Math.pow(seg(p, 0, 0.5), 1.6), 1)}px) rotateZ(${rl}rad)`;
        b.o.style.opacity = f(1 - seg(p, 0.06, 0.34), 3);
        b.o.style.filter = `blur(${f(seg(p, 0.04, 0.34) * 9)}px)`;
        b.i.style.transformOrigin = iMid();
        b.i.style.transform = `${hold(b)} perspective(${P}px) translateZ(${f(-3400 * (1 - eo(seg(p, 0.42, 1))), 1)}px) rotateZ(${rl}rad)`;
        b.i.style.opacity = f(eo(seg(p, 0.46, 0.74)), 3);
        b.hideI = p < 0.46;   /* the zone has the screen to itself in between */
      },
      frame(y, t, act) {
        if (!grp) return;
        const C = colours(); scene.fog.color.set(C.bg);
        const tz = camZ(y);
        cz = cz == null ? tz : cz + (tz - cz) * 0.22;
        ptr.x += (ptr.tx - ptr.x) * 0.08; ptr.y += (ptr.ty - ptr.y) * 0.08;
        const mv = act ? moveOf(act, act.p) : { x: 0, y: 0, roll: 0, lx: 0, ly: 0, fov: 0 };
        const k = act ? kickOf(act.p) : 0;
        cam.fov = (S.vw < S.vh ? 70 : 52) + mv.fov; cam.updateProjectionMatrix();   /* wider lens on a portrait phone */
        cam.position.set(mv.x + ptr.x * 0.9, mv.y - ptr.y * 0.6, cz);
        cam.up.set(Math.sin(-mv.roll), Math.cos(mv.roll), 0);
        cam.lookAt(mv.x * 0.4 + mv.lx + ptr.x * 0.3, mv.y + mv.ly - ptr.y * 0.2, cz - 12);
        anim.forEach((fn) => fn(t, cz));
        /* quiet behind the text while reading, full during a change */
        cv.style.opacity = f(clamp((y - S.vh * 0.15) / (S.vh * 0.5)) * (0.38 + 0.62 * Math.min(1, k * 1.8)), 3);
        R.render(scene, cam);
      }
    };
  }

  /* ======================= X4 Ribbon: the FV ribbon (Interference Ribbons, 2D) returns and sweeps across on the 21° axis ======================= */
  function ribbon() {
    if (!window.InterferenceRibbons || !LP.addWaves) return null;
    const cv = document.createElement('canvas'); cv.className = 'tx-rib'; cv.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cv);
    /* the FV ribbon's look (js/w11.js S.fv + its options), stood up on the brand diagonal: angle 69° = 21° from vertical, "/" */
    const rib = LP.addWaves(cv, { transparent: true, interactive: false, clickPulse: false, hoverPulses: false, tapPulse: false, intro: false, introPulse: false,
      lineWidth: 1.4, curl: 0.3, depth: 0.7, stripes: 1.8, speed: 0.55, spin: 0.3, dprCap: 1.5,
      angle: 69, amplitude: 0.26, ribbonWidth: 0.3, twist: 1.4, waveLength: 1.25, wires: 96, glow: 0.5 }, 'fv');
    let on = false, lastP = -1, lastT = 0, boost = 0, pulsed = 0;
    const reach = () => (0.15 + 0.26 * 0.55) * S.vh;   /* half band + swing, px */
    return {
      always: () => on,
      start(b) { pulsed = 0; lastP = -1; },
      end() { on = false; cv.classList.remove('is-on'); rib.dyn.boost = 0; },
      run(b, p, t) {
        const vw = S.vw, vh = S.vh, hdr = S.hdr, my = (vh + hdr) / 2, sk = (vh - hdr) * 0.5 * SLANT, R = reach();
        const e = 0.75 * p + 0.25 * io(p);
        const X = lerp(vw + R + sk, -R - sk, e);   /* axis x at the middle of the content area */
        /* the ribbon: centre on the axis (height units from the canvas centre, y up) */
        rib.o.posXw = null; rib.o.posX = (X - vw / 2) / vh; rib.o.posY = (vh / 2 - my) / vh;
        /* a light pulse runs along the strands as the band enters and again halfway */
        if (pulsed === 0 && p > 0.02) { rib.spawn(-1.3, 0, 1.5, 0); pulsed = 1; }
        if (pulsed === 1 && p > 0.5) { rib.spawn(-1.3, 0, 1.3, 0); pulsed = 2; }
        /* scroll speed hurries the strands a little */
        if (lastP >= 0 && t > lastT) boost = lerp(boost, Math.min(2.5, (Math.abs(p - lastP) / (t - lastT)) * 1800), 0.2);
        lastP = p; lastT = t; rib.dyn.boost = boost;
        /* the next section shows to the right of the ribbon's centre line (the curve the strands follow), so the seam runs
           under the strands like one more wire */
        const i = b.i, g = rib.geo(), t0 = rib.drift, ext = 0.5 * Math.sqrt(g.aspect * g.aspect + 1) + Math.hypot(g.px, g.py) + g.A + 0.3;
        const pts = [];
        for (let k = 0; k <= 48; k++) {
          const sa = ext - (2 * ext * k) / 48;   /* top of the screen first ("/" rises to the right) */
          const cl = g.A * (0.62 * Math.sin(sa * g.K + t0 * 0.55) + 0.28 * Math.sin(sa * g.K * 1.83 - t0 * 0.37 + 1.7) + 0.1 * Math.sin(sa * g.K * 3.1 + t0 * 0.71 + 4.1));
          const ux = g.px + sa * g.cos - cl * g.sin, uy = g.py + sa * g.sin + cl * g.cos;
          pts.push([vw / 2 + ux * vh, vh / 2 - uy * vh - hdr]);   /* screen → the held section's box (its top is under the header) */
        }
        const R2 = vw + 60;
        i.style.clipPath = `polygon(${pts.map(([x, y]) => f(x, 1) + 'px ' + f(y, 1) + 'px').join(', ')}, ${R2}px ${f(pts[48][1], 0)}px, ${R2}px ${f(pts[0][1], 0)}px)`;
        i.style.transform = hold(b);
        b.o.style.transform = `translateX(${f(-e * 50, 1)}px)`; veil(b.o, e * 0.35);
        if (!on) { on = true; cv.classList.add('is-on'); }
      }
    };
  }

  const make = { flip, chapter, line, cascade, warp, ribbon }[mode];
  Promise.resolve(make()).then((m) => { if (m) start(m); });
})();
