/* W11 scroll-transition versions, round 2 (2026-12-15). Loaded by v3-w11-tx.html after w11.js; ?tx=flip|chapter|warp|ribbon|line|cascade|none.
   Every section boundary FV→concept→features→data→outreach→news becomes a scene change: the outgoing section is pinned (sticky),
   a runway spacer adds scroll length, and the incoming section is held at the top of the screen (counter-translated) while the
   version's effect plays with progress p 0→1. At p = 1 the incoming section is exactly where normal scrolling puts it, so the page
   simply continues. X3 / X4 use three.js (same CDN as W7–W10). w11.js and this file measure with html.tx-measure (no sticky,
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
    chapter: ['X2', 'Chapter', 'ネイビーのパネルが 21° で画面を横切り、章扉（番号・英字・見出し）を見せてから次のセクションを開く', 0.95],
    warp:    ['X3', 'Warp 3D', 'three.js：奥行きのある通路を一気に進む。前のセクションは手前へ抜け、次のセクションが奥から近づく', 0.5],
    ribbon:  ['X4', 'Ribbon 3D', 'three.js：FV のリボンがねじれながら 21° で画面を横切り、通ったあとに次のセクションが現れる', 0.45],
    line:    ['X5', 'Line', 'カメラが引いてセクションがカードになり、21° の赤い線に沿って次のセクションへ進む（キャリアを点ではなく線で支える）', 0.65],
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
  const docTop = (el) => el.getBoundingClientRect().top + scrollY;
  const PROPS = ['transform', 'transformOrigin', 'opacity', 'clipPath', 'filter', 'borderRadius', 'boxShadow', 'pointerEvents', 'backfaceVisibility'];
  function reset(el) {
    PROPS.forEach((k) => { el.style[k] = ''; });
    el.style.setProperty('--veil', '0'); el.style.zIndex = el.dataset.txz || '';
    el.classList.remove('tx-o', 'tx-i');
  }

  let impl = null, dirty = true, lastY = -1;
  function measure() {
    html.classList.add('tx-measure');
    S.vh = innerHeight; S.vw = innerWidth; S.hdr = hdrEl ? hdrEl.offsetHeight : 0;
    const r = Math.round(RUN * S.vh * (LP.sp() ? 0.8 : 1));
    B.forEach((b) => { b.run.style.height = r + 'px'; });
    B.forEach((b) => {
      b.oh = b.o.offsetHeight; b.ot = docTop(b.o); b.it = docTop(b.i); b.ih = b.i.offsetHeight;
      b.topS = Math.min(S.hdr, S.vh - b.oh);   /* the outgoing section pins when its bottom meets the screen (or under the header) */
      b.y0 = b.ot - b.topS; b.y1 = b.it - S.hdr; b.D = Math.max(1, b.y1 - b.y0);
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
    const y = scrollY;
    if (impl && (y !== lastY || dirty || (impl.always && impl.always()))) { lastY = y; dirty = false; update(y, t); }
    requestAnimationFrame(loop);
  }
  function start(m) {
    impl = m;
    let rq = 0; const re = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(measure); };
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

  /* ======================= X2 Chapter: a navy 21° panel crosses the screen and shows a chapter title ======================= */
  function chapter() {
    const CH = { concept: ['01', 'Service Concept'], features: ['02', 'Service Feature'], data: ['03', 'Our Data'], outreach: ['04', 'Outreach'], news: ['05', 'News'] };
    const ch = document.createElement('div'); ch.className = 'tx-ch'; ch.setAttribute('aria-hidden', 'true');
    ch.innerHTML = '<div class="tx-ch__in"><p class="tx-ch__no"><b></b><span>/ 05</span></p><p class="tx-ch__en"></p><i class="tx-ch__bar"></i><p class="tx-ch__jp"></p></div>';
    document.body.appendChild(ch);
    const no = qs('.tx-ch__no b', ch), en = qs('.tx-ch__en', ch), jp = qs('.tx-ch__jp', ch), bar = qs('.tx-ch__bar', ch), noW = qs('.tx-ch__no', ch);
    let cur = null;
    return {
      start(b) {
        if (cur === b) return; cur = b;
        const c = CH[b.i.id] || ['', ''], h = qs('.sh__h, .w3c__h', b.i);
        no.textContent = c[0]; en.textContent = c[1];
        jp.innerHTML = h ? h.innerHTML.replace(/<br\s*\/?>/g, '') : '';
      },
      end() { ch.style.display = 'none'; },
      run(b, p) {
        const vw = S.vw, H = S.vh - S.hdr, sk = H * SLANT;
        const a = io(seg(p, 0, 0.3)), c = io(seg(p, 0.7, 1));
        const xL = lerp(vw + 2, -sk - 2, a), xR = lerp(vw + 2, -sk - 2, c);   /* bottom x of the left / right edge */
        ch.style.display = 'block';
        ch.style.clipPath = `polygon(${f(xL + sk, 1)}px 0, ${f(xR + sk + 1, 1)}px 0, ${f(xR + 1, 1)}px ${f(H, 0)}px, ${f(xL, 1)}px ${f(H, 0)}px)`;
        /* type: number rises, EN slides in from the right, JP follows; everything leaves faster than the panel */
        const tn = eo(seg(p, 0.12, 0.4)), te = eo(seg(p, 0.1, 0.48)), tj = eo(seg(p, 0.28, 0.52)), dr = seg(p, 0.3, 0.75);
        const out = -c * vw * 0.55;
        noW.style.transform = `translate(${f(out * 1.1 - dr * 14, 1)}px, ${f((1 - tn) * 70, 1)}px)`; noW.style.opacity = f(tn, 3);
        en.style.transform = `translateX(${f((1 - te) * vw * 0.3 - dr * 30 + out * 1.25, 1)}px)`; en.style.opacity = f(te, 3);
        jp.style.transform = `translate(${f(out * 0.9 - dr * 10, 1)}px, ${f((1 - tj) * 24, 1)}px)`; jp.style.opacity = f(tj, 3);
        bar.style.transform = `translateX(${f(out, 1)}px) scaleX(${f(eo(seg(p, 0.22, 0.5)), 3)})`;
        /* sections: the old one is pushed left and pales as the panel covers it; the new one is under the panel when it opens */
        b.o.style.transform = `translateX(${f(-a * 70, 1)}px)`; veil(b.o, a * 0.8);
        b.hideI = p < 0.3;
        b.i.style.transformOrigin = iMid();
        b.i.style.transform = `${hold(b)} scale(${f(1.06 - 0.06 * c, 4)})`;
      }
    };
  }

  /* ======================= X5 Line: camera pulls back, travels along a red 21° line to the next section, pushes in ======================= */
  function line() {
    const field = document.createElement('i'); field.className = 'tx-field'; field.setAttribute('aria-hidden', 'true');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tx-line'); svg.setAttribute('aria-hidden', 'true');
    const ln = document.createElementNS(NS, 'line'), hd = document.createElementNS(NS, 'rect');
    hd.setAttribute('width', 8); hd.setAttribute('height', 8);
    svg.append(ln, hd);
    const lbl = document.createElement('p'); lbl.className = 'tx-lbl'; lbl.setAttribute('aria-hidden', 'true');
    const bg = qs('.w6bg');
    if (bg) bg.after(field); else document.body.prepend(field);
    field.after(svg); svg.after(lbl);
    const CH = { concept: ['01', 'Service Concept'], features: ['02', 'Service Feature'], data: ['03', 'Our Data'], outreach: ['04', 'Outreach'], news: ['05', 'News'] };
    return {
      measure() { svg.setAttribute('viewBox', `0 0 ${S.vw} ${S.vh}`); },
      start(b) { const c = CH[b.i.id] || ['', '']; lbl.innerHTML = `<b>${c[0]}</b><span>${c[1]}</span>`; },
      end() { field.style.opacity = 0; svg.style.opacity = 0; lbl.style.opacity = 0; },
      run(b, p) {
        const vw = S.vw, vh = S.vh, hdr = S.hdr, G = vh * 0.32, Dy = vh + G - hdr, Dx = -Dy * SLANT;   /* the next section waits down-left, on the slash */
        const zo = io(seg(p, 0, 0.26)), zi = io(seg(p, 0.74, 1)), z = zo - zi;
        const s = 1 - 0.26 * z, qq = io(seg(p, 0.12, 0.88));
        const T = [-Dx * qq, -Dy * qq], C = [vw / 2, (vh + hdr) / 2];
        const scr = (x, y) => [C[0] + s * (x + T[0] - C[0]), C[1] + s * (y + T[1] - C[1])];
        const place = (el, wx, wy, top0) => {
          const [X, Y] = scr(wx, wy);
          el.style.transformOrigin = '0 0';
          el.style.transform = `translate(${f(X, 1)}px, ${f(Y - top0, 1)}px) scale(${f(s, 4)})`;
          el.style.borderRadius = f(30 * z, 1) + 'px';
          el.style.boxShadow = `0 ${f(40 * z, 0)}px ${f(90 * z, 0)}px rgba(26,35,45,${f(0.14 * z, 3)})`;
        };
        place(b.o, 0, b.topS, b.topS);
        place(b.i, Dx, vh + G, b.it - scrollY);
        field.style.opacity = f(z, 3);
        /* the line: the camera path through the content centre; it shows in the gap between the two cards */
        const yb = b.topS + b.oh, yt = vh + G, xAt = (y) => vw / 2 + (y - C[1]) * (Dx / Dy);
        const d = eo(seg(p, 0.06, 0.34)), fade = 1 - seg(p, 0.8, 0.94);
        const ya = yb - 30, yz = lerp(yb - 30, yt + 30, d);
        const A = scr(xAt(ya), ya), Z = scr(xAt(yz), yz);
        ln.setAttribute('x1', f(A[0], 1)); ln.setAttribute('y1', f(A[1], 1)); ln.setAttribute('x2', f(Z[0], 1)); ln.setAttribute('y2', f(Z[1], 1));
        hd.setAttribute('x', f(Z[0] - 4, 1)); hd.setAttribute('y', f(Z[1] - 4, 1));
        svg.style.opacity = f(fade * seg(p, 0.04, 0.1), 3);
        const ym = (yb + yt) / 2, M = scr(xAt(ym), ym);
        lbl.style.transform = `translate(${f(M[0] + 22, 1)}px, ${f(M[1] - 14, 1)}px)`;
        lbl.style.opacity = f(seg(p, 0.2, 0.34) * fade, 3);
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

  /* ======================= X3 Warp: the camera surges down a wireframe corridor; sections fly past / arrive from depth ======================= */
  async function warp() {
    const T = await three(); if (!T) return null;
    const cv = canvas3d('tx3d--back', qs('.w6bg'));
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, 0.1, 120);
    scene.fog = new T.Fog(0xffffff, 4, 40);
    const K = 0.004, G = 30;   /* units per px of reading scroll; units per scene change (one gate) */
    const mat = new T.LineBasicMaterial({ color: 0x0d267b, transparent: true, opacity: 0.34 });
    const gmat = new T.LineBasicMaterial({ color: 0x0d267b, transparent: true, opacity: 0.85 });
    const smat = new T.MeshBasicMaterial({ color: 0x0d267b });
    const W = 5.6, H = 3.3;
    let grp = null, seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const camZ = (y) => -(K * y + G * B.reduce((a, b) => a + io(clamp((y - b.y0) / b.D)), 0));
    function build() {
      if (grp) { scene.remove(grp); grp.traverse((o) => o.geometry && o.geometry.dispose()); }
      grp = new T.Group(); scene.add(grp); seed = 5;
      const L = -camZ(S.docH) + 50, rails = [];
      [[-W, -H], [W, -H], [W, H], [-W, H]].forEach(([x, y]) => rails.push(x, y, 8, x, y, -L));
      [-W / 3, W / 3].forEach((x) => rails.push(x, -H, 8, x, -H, -L));
      const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rails, 3));
      grp.add(new T.LineSegments(rg, mat));
      const n = Math.round(L / 1.6);
      for (let k = 0; k < n; k++) {
        const side = k % 3, z = 4 - rnd() * L, w = 0.5 + rnd() * 0.8, h = w * (0.6 + rnd() * 0.5);
        const m = new T.Line(rectGeo(T, w, h, 0.06), mat);
        if (side < 2) { m.position.set((side ? 1 : -1) * W, (rnd() * 2 - 1) * (H - h - 0.3), z); m.rotation.y = ((side ? -1 : 1) * Math.PI) / 2; }
        else { m.position.set((rnd() * 2 - 1) * (W - w - 0.3), -H, z); m.rotation.x = -Math.PI / 2; }
        grp.add(m);
      }
      B.forEach((b) => {   /* one gate per scene change, passed in the middle of it */
        const z = camZ(b.y0 + b.D * 0.5) - 1.5, fr = new T.Group();
        fr.add(new T.Line(rectGeo(T, W, H, 0.12), gmat));
        [[-W, -H], [W, -H], [W, H], [-W, H]].forEach(([x, y]) => { const m = new T.Mesh(new T.PlaneGeometry(0.12, 0.12), smat); m.position.set(x, y, 0); fr.add(m); });
        fr.position.z = z; grp.add(fr);
      });
    }
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth - 0.5; ptr.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
    let cz = null, settle = 0;
    return {
      always: () => settle > 0,
      measure() { R.setSize(S.vw, S.vh, false); cam.aspect = S.vw / S.vh; cam.updateProjectionMatrix(); build(); cz = null; },
      run(b, p) {
        const P = 1100;
        b.o.style.transformOrigin = oMid(b);
        b.o.style.transform = `perspective(${P}px) translateZ(${f(640 * Math.pow(seg(p, 0, 0.55), 1.7), 1)}px)`;
        b.o.style.opacity = f(1 - seg(p, 0.1, 0.46), 3);
        b.o.style.filter = `blur(${f(seg(p, 0.08, 0.46) * 7)}px)`;
        b.i.style.transformOrigin = iMid();
        b.i.style.transform = `${hold(b)} perspective(${P}px) translateZ(${f(-2800 * (1 - eo(seg(p, 0.22, 1))), 1)}px)`;
        b.i.style.opacity = f(eo(seg(p, 0.22, 0.55)), 3);
        b.hideI = p < 0.22;
      },
      frame(y, t, act) {
        const acc = hexOf(cssVar('--acc'), '#0D267B');
        mat.color.set(acc); gmat.color.set(acc); smat.color.set(acc); scene.fog.color.set(hexOf(cssVar('--wv-bg'), '#ffffff'));
        const tz = camZ(y);
        cz = cz == null ? tz : cz + (tz - cz) * 0.2;
        settle = Math.abs(tz - cz) > 0.005 || Math.abs(ptr.tx - ptr.x) > 0.002 ? 1 : 0;
        ptr.x += (ptr.tx - ptr.x) * 0.08; ptr.y += (ptr.ty - ptr.y) * 0.08;
        const kick = act ? Math.sin(Math.PI * act.p) : 0;
        cam.fov = 52 + 16 * kick; cam.updateProjectionMatrix();
        cam.position.set(ptr.x * 0.9, -ptr.y * 0.6, cz);
        cam.lookAt(ptr.x * 0.3, -ptr.y * 0.2, cz - 10);
        mat.opacity = 0.3 + 0.25 * kick;
        cv.style.opacity = f(clamp((y - S.vh * 0.15) / (S.vh * 0.5)), 3);   /* comes in as the FV ribbon goes */
        R.render(scene, cam);
      }
    };
  }

  /* ======================= X4 Ribbon: the FV ribbon returns as a twisting band that sweeps across at 21° and reveals the next section ======================= */
  async function ribbon() {
    const T = await three(); if (!T) return null;
    const cv = canvas3d('tx3d--top');
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new T.Scene(), cam = new T.OrthographicCamera(0, 1, 0, -1, -10, 10);
    const NS = 84, NP = 120;   /* strands × points */
    const pos = new Float32Array(NS * (NP - 1) * 2 * 3), col = new Float32Array(pos.length);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const mesh = new T.LineSegments(geo, new T.LineBasicMaterial({ vertexColors: true }));
    mesh.frustumCulled = false; mesh.renderOrder = 1; scene.add(mesh);
    /* a soft light core under the strands: it hides the seam where the two sections meet */
    const tc = document.createElement('canvas'); tc.width = 256; tc.height = 2;
    const g2 = tc.getContext('2d'), grd = g2.createLinearGradient(0, 0, 256, 0);
    [[0, 0], [0.28, 0.9], [0.5, 0.97], [0.72, 0.9], [1, 0]].forEach(([o, a]) => grd.addColorStop(o, `rgba(255,255,255,${a})`));
    g2.fillStyle = grd; g2.fillRect(0, 0, 256, 2);
    const core = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(tc), transparent: true, depthTest: false }));
    core.rotation.z = -RAD21; core.frustumCulled = false; scene.add(core);
    const ca = new T.Color(), cb = new T.Color(), cc = new T.Color();
    const sn = Math.sin(RAD21), cs = Math.cos(RAD21);
    const P = new Float32Array(NP * 3), Cl = new Float32Array(NP * 3);
    let X = -1e4, ph = 0, on = false;
    function draw(t) {
      const vw = S.vw, vh = S.vh, my = (vh + S.hdr) / 2, Lb = (vh / cs) * 1.3, Wd = Math.min(260, vw * 0.17) + 40;
      ca.set(hexOf(cssVar('--acc'), '#0D267B')); cb.set(hexOf(cssVar('--wv-bg'), '#ffffff'));
      const tau = t * 0.0006 + ph * 5;
      let v = 0;
      for (let j = 0; j < NS; j++) {
        const u = (j / (NS - 1)) * 2 - 1;
        for (let k = 0; k < NP; k++) {
          const s = (k / (NP - 1) - 0.5) * Lb, sl = s / Lb;
          const phi = sl * Math.PI * 2.6 + tau, cph = Math.cos(phi), sph = Math.sin(phi);
          const w = Wd * (0.8 + 0.2 * Math.sin(sl * 4.1 + tau * 0.7));
          const off = u * w * cph + 26 * Math.sin(sl * 5 + tau * 1.3) + 3 * Math.sin(sl * 31 + j * 0.37 + tau * 2.2);
          const ax = X + s * sn, ay = my - s * cs;   /* axis goes up and to the right ("/") */
          P[k * 3] = ax + off * cs; P[k * 3 + 1] = -(ay + off * sn); P[k * 3 + 2] = 0;
          const depth = 0.5 + 0.5 * sph * u;   /* the half of the band turned toward you is darker */
          cc.copy(cb).lerp(ca, 0.3 + 0.66 * depth);
          Cl[k * 3] = cc.r; Cl[k * 3 + 1] = cc.g; Cl[k * 3 + 2] = cc.b;
        }
        for (let k = 0; k < NP - 1; k++) {
          pos.set(P.subarray(k * 3, k * 3 + 6), v); col.set(Cl.subarray(k * 3, k * 3 + 6), v); v += 6;
        }
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
      core.position.set(X, -my, -1); core.scale.set(Wd * 1.5, Lb, 1);
      R.render(scene, cam);
    }
    return {
      always: () => on,
      measure() { R.setSize(S.vw, S.vh, false); cam.left = 0; cam.right = S.vw; cam.top = 0; cam.bottom = -S.vh; cam.updateProjectionMatrix(); },
      end() { on = false; cv.style.visibility = 'hidden'; },
      run(b, p) {
        const vw = S.vw, vh = S.vh, hdr = S.hdr, H = vh - hdr, my = (vh + hdr) / 2, Wd = Math.min(260, vw * 0.17) + 40, sk = vh * SLANT;
        const e = 0.8 * p + 0.2 * io(p);   /* nearly linear: the band is on screen for most of the scroll */
        X = lerp(vw + Wd + sk * 0.7, -Wd - sk * 0.7, e); ph = p;
        const xa = (sy) => X + (my - sy) * SLANT;   /* axis x at a screen y */
        b.i.style.transform = hold(b);
        b.i.style.clipPath = `polygon(${f(xa(hdr), 1)}px 0, ${f(vw + 40, 0)}px 0, ${f(vw + 40, 0)}px ${f(H, 0)}px, ${f(xa(vh), 1)}px ${f(H, 0)}px)`;
        b.o.style.transform = `translateX(${f(-e * 60, 1)}px)`; veil(b.o, e * 0.5);
        on = true; cv.style.visibility = 'visible';
      },
      frame(y, t, act) { if (act && on) draw(t); }
    };
  }

  const make = { flip, chapter, line, cascade, warp, ribbon }[mode];
  Promise.resolve(make()).then((m) => { if (m) start(m); });
})();
