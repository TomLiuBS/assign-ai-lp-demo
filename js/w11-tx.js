/* W11 scroll-transition versions (2026-12-15), loaded by v3-w11-tx.html after w11.js.
   ?tx=none|stack|drum|slash|focus|field|shutter. The W11 layout is untouched: a version only changes how each
   section arrives and leaves while scrolling. T5 / T6 load three.js from the same CDN as W7–W10.
   w11.js adds html.tx-measure around its own measuring, and so does this file, so transforms / sticky never
   leak into the measured layout. ?static and prefers-reduced-motion show the page without transitions. */
(function () {
  const LP = window.LP, qs = LP.qs, qsa = LP.qsa, html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  const SLANT = 0.387, RAD21 = (21 * Math.PI) / 180;   /* brand diagonal: the slash of the A, 21° from vertical */

  const MODES = {
    none:    ['T0', 'Off', 'W11 のまま（通常のスクロール）'],
    stack:   ['T1', 'Stack', '次のセクションが前のセクションの上に重なり、前のセクションは奥へ沈む'],
    drum:    ['T2', 'Drum', 'ページが大きな円筒に巻かれたように、画面の上下で内容が奥へ傾く'],
    slash:   ['T3', 'Slash', '次のセクションが 21° のスラッシュの窓から開き、前のセクションはゆっくり残る'],
    focus:   ['T4', 'Focus', '画面の中央だけにピントが合い、上下の端の内容はぼけて奥へ下がる'],
    field:   ['T5', 'Depth field 3D', 'three.js：背景の細い 21° の線の空間をスクロールで前進し、セクションの境目でフレームをくぐる'],
    shutter: ['T6', 'Shutter 3D', 'three.js：セクションの境目で 21° の羽根が回転し、ルーバーのように一度閉じて開く']
  };
  const q = new URLSearchParams(location.search);
  const mode = MODES[q.get('tx')] ? q.get('tx') : window.W11_TX || 'stack';
  html.dataset.tx = mode;

  /* demo bar: the T links keep the current theme params and mark the open version; a caption names it */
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

  const secs = qsa('body > section, body > footer');
  const S = { vh: innerHeight, vw: innerWidth, tops: [], hs: [], docH: 1 };
  let impl = null, dirty = true, lastY = -1;

  function measure() {
    html.classList.add('tx-measure');
    S.vh = innerHeight; S.vw = innerWidth;
    S.tops = secs.map((s) => s.getBoundingClientRect().top + scrollY);
    S.hs = secs.map((s) => s.offsetHeight);
    S.docH = document.documentElement.scrollHeight;
    if (impl && impl.measure) impl.measure();
    html.classList.remove('tx-measure');
    dirty = true;
  }
  function loop(t) {
    const y = scrollY;
    if (impl && (y !== lastY || dirty || impl.always)) { lastY = y; dirty = false; impl.update(y, t); }
    requestAnimationFrame(loop);
  }
  function start(m) {
    impl = m;
    let rq = 0; const re = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(measure); };
    addEventListener('resize', re); addEventListener('load', re);
    if (document.fonts) document.fonts.ready.then(re);
    if ('ResizeObserver' in window) new ResizeObserver(re).observe(document.body);
    measure(); requestAnimationFrame(loop);
  }
  const cssVar = (k) => getComputedStyle(html).getPropertyValue(k).trim();

  /* content blocks for the per-block versions (drum, focus). Wrappers only: elements with [data-rv] keep their own
     reveal transform, so their parents / children are used instead. The desktop feature deck keeps its own motion. */
  function blocks() {
    const sel = ['.w3c__sticky', '.w3c__s', '.w6f__head', '.w11d__head', '.w11n__item', '.w11o .sh', '.w11o__side > *', '.w11o__h', '.w11o__conf',
      '.w11news__head', '.w11news__feat', '.w11news__list li', '.lapp__ph', '.lapp__in > div:not([class])', '.lapp__dl', '.ftr__in > *'];
    if (LP.sp()) sel.push('.w6card');
    const B = qsa(sel.join(','));
    B.forEach((b) => b.setAttribute('data-txb', ''));
    return B;
  }
  const keepX = (b) => (b.classList.contains('w3c__s') ? ' translateX(calc((1 - var(--k)) * 10px))' : '');   /* the sentence's own slide-in */

  /* ---------- T1 Stack: sections are sheets; each sticks when its end reaches the screen and the next slides over it ---------- */
  function stack() {
    secs.forEach((s, i) => {
      s.style.zIndex = i + 1;
      if (i) s.classList.add('tx-sheet');
      const v = document.createElement('i'); v.className = 'tx-veil'; v.setAttribute('aria-hidden', 'true'); s.appendChild(v);
    });
    return {
      measure() {
        secs.forEach((s, i) => {
          const top = Math.min(0, S.vh - S.hs[i]);   /* sticks once its bottom meets the bottom of the screen */
          s.style.top = top + 'px';
          s.style.transformOrigin = `50% ${Math.round(S.vh / 2 - top)}px`;   /* recede around the part that is on screen */
        });
      },
      update(y) {
        secs.forEach((s, i) => {
          const nx = i + 1 < secs.length ? S.tops[i + 1] - y : Infinity;   /* the next sheet's top on screen */
          const e = ease(clamp(1 - nx / S.vh));
          s.style.transform = e > 0 ? `scale(${(1 - 0.075 * e).toFixed(4)})` : '';
          s.style.setProperty('--veil', (0.62 * e).toFixed(3));
          s.style.visibility = nx < -2 ? 'hidden' : '';   /* fully covered: skip painting it */
        });
      }
    };
  }

  /* ---------- T2 Drum: the page is wrapped on a large cylinder; content tilts away near the top and bottom ---------- */
  function drum() {
    const B = blocks();
    return {
      update() {
        const vh = S.vh;
        B.forEach((b) => {
          const r = b.getBoundingClientRect();
          if (r.bottom < -300 || r.top > vh + 300) { if (b._tx) { b.style.transform = ''; b.style.opacity = ''; b._tx = 0; } return; }
          const d = (r.top + r.height / 2 - vh / 2) / (vh * 0.62), a = Math.min(Math.abs(d), 1.6);
          b.style.transform = `perspective(1400px) translateZ(${(-Math.pow(a, 1.7) * 190).toFixed(1)}px) rotateX(${(-d * 26).toFixed(2)}deg)${keepX(b)}`;
          b.style.opacity = (1 - clamp((a - 0.72) * 1.1, 0, 0.75)).toFixed(3);
          b._tx = 1;
        });
      }
    };
  }

  /* ---------- T4 Focus: depth of field; only the middle of the screen is sharp ---------- */
  function focus() {
    const B = blocks();
    return {
      update() {
        const vh = S.vh;
        B.forEach((b) => {
          const r = b.getBoundingClientRect();
          if (r.bottom < -300 || r.top > vh + 300) { if (b._tx) { b.style.transform = ''; b.style.opacity = ''; b.style.filter = ''; b._tx = 0; } return; }
          const d = (r.top + r.height / 2 - vh / 2) / (vh / 2), f = ease(clamp((Math.abs(d) - 0.42) / 0.62));
          b.style.transform = f > 0.001 ? `translateY(${(Math.sign(d) * f * 18).toFixed(1)}px) scale(${(1 - 0.06 * f).toFixed(4)})${keepX(b)}` : keepX(b).trim();
          b.style.filter = f > 0.02 ? `blur(${(f * 5).toFixed(2)}px)` : '';
          b.style.opacity = (1 - 0.55 * f).toFixed(3);
          b._tx = 1;
        });
      }
    };
  }

  /* ---------- T3 Slash: the next section opens through a widening 21° slash; the one before lingers (slower) ---------- */
  function slash() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'tx-slash'); svg.setAttribute('aria-hidden', 'true');
    const lines = Array.from({ length: 4 }, () => { const l = document.createElementNS(NS, 'line'); svg.appendChild(l); return l; });
    document.body.appendChild(svg);
    secs.forEach((s, i) => {
      s.style.zIndex = i + 1; if (i) s.classList.add('tx-sl');
      const v = document.createElement('i'); v.className = 'tx-veil'; v.setAttribute('aria-hidden', 'true'); s.appendChild(v);   /* outside the window the old section pales */
    });
    return {
      measure() { svg.setAttribute('viewBox', `0 0 ${S.vw} ${S.vh}`); },
      update(y) {
        const vh = S.vh, vw = S.vw, n = secs.length;
        const lin = (i) => clamp(vh - (S.tops[i] - y), 0, vh);   /* how far section i has come in from the bottom */
        const off = secs.map((_, i) => (i + 1 < n ? lin(i + 1) * 0.42 : 0));   /* the previous one moves at 58% speed */
        let k = 0;
        secs.forEach((s, i) => {
          s.style.transform = off[i] > 0.5 ? `translate3d(0, ${off[i].toFixed(1)}px, 0)` : '';
          s.style.setProperty('--veil', (0.6 * ease(off[i] / (0.42 * vh))).toFixed(3));
          if (!i) return;
          const top = S.tops[i] - y + off[i];
          const p = clamp((vh - top) / (vh * 0.88));
          if (p >= 1 || top >= vh) { s.style.clipPath = top >= vh ? 'polygon(0 0, 0 0, 0 0)' : ''; return; }
          const w = ease(p) * (vw * 0.5 + vh * SLANT * 0.5 + 80), cx = vw * 0.5;
          const x = (vy) => cx + (vh / 2 - vy) * SLANT, v0 = -60, v1 = vh + 60;
          const pt = (xx, vy) => `${xx.toFixed(1)}px ${(vy - top).toFixed(1)}px`;
          s.style.clipPath = `polygon(${pt(x(v0) - w, v0)}, ${pt(x(v0) + w, v0)}, ${pt(x(v1) + w, v1)}, ${pt(x(v1) - w, v1)})`;
          if (k < 4 && p > 0.001) {
            const a = (0.75 * (1 - p)).toFixed(3);
            [-w, w].forEach((dw) => { const l = lines[k++]; l.setAttribute('x1', x(v0) + dw); l.setAttribute('y1', v0); l.setAttribute('x2', x(v1) + dw); l.setAttribute('y2', v1); l.style.opacity = a; });
          }
        });
        for (; k < 4; k++) lines[k].style.opacity = 0;
      }
    };
  }

  /* ---------- three.js versions ---------- */
  function hexOf(v, fb) { v = (v || '').trim(); if (/^#[0-9a-f]{6}$/i.test(v)) return v; if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v.slice(1).replace(/./g, (c) => c + c); return fb; }
  async function three() {
    try { return await import(THREE_URL); } catch (e) { cap.innerHTML += '<br>three.js を読み込めませんでした（オフライン？）'; return null; }
  }
  function canvas3d(cls, before) {
    const c = document.createElement('canvas'); c.className = 'tx3d ' + cls; c.setAttribute('aria-hidden', 'true');
    if (before) before.after(c); else document.body.appendChild(c);
    return c;
  }

  /* T5 Depth field: a quiet wireframe corridor behind the page (four corner rails, outlined panels drifting at the sides);
     scrolling moves the camera forward, and each section starts at a frame the camera passes through */
  async function field() {
    const T = await three(); if (!T) return null;
    secs.forEach((s) => s.classList.add('tx-over'));
    const cv = canvas3d('tx3d--back', qs('.w6bg'));
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, 0.1, 90);
    scene.fog = new T.Fog(0xffffff, 4, 34);
    const K = 0.011;   /* scene units per scrolled pixel */
    const mat = new T.LineBasicMaterial({ color: 0x0d267b, transparent: true, opacity: 0.32 });
    const gmat = new T.LineBasicMaterial({ color: 0x0d267b, transparent: true, opacity: 0.8 });
    const smat = new T.MeshBasicMaterial({ color: 0x0d267b });
    let grp = null;
    let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const W = 5.6, H = 3.3;   /* corridor half width / height */
    function rect(w, h, r) {   /* outline with small rounded corners (the DS radius) */
      const pts = [], seg = 4;
      [[w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180], [w - r, -h + r, 270]].forEach(([cx, cy, a0]) => {
        for (let k = 0; k <= seg; k++) { const a = ((a0 + (90 * k) / seg) * Math.PI) / 180; pts.push(new T.Vector3(cx + r * Math.cos(a), cy + r * Math.sin(a), 0)); }
      });
      pts.push(pts[0].clone());
      return new T.BufferGeometry().setFromPoints(pts);
    }
    function build() {
      if (grp) { scene.remove(grp); grp.traverse((o) => o.geometry && o.geometry.dispose()); }
      grp = new T.Group(); scene.add(grp); seed = 5;
      const L = S.docH * K + 40;
      const rails = [];
      [[-W, -H], [W, -H], [W, H], [-W, H]].forEach(([x, y]) => rails.push(x, y, 6, x, y, -L));
      [-W / 3, W / 3].forEach((x) => rails.push(x, -H, 6, x, -H, -L));   /* two more on the floor */
      const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rails, 3));
      grp.add(new T.LineSegments(rg, mat));
      /* outlined panels (ghost cards) on the side walls and the floor, never in the middle */
      const n = Math.round(L / 2.4);
      for (let k = 0; k < n; k++) {
        const side = k % 3, z = 2 - rnd() * L, w = 0.55 + rnd() * 0.7, h = w * (0.6 + rnd() * 0.5);
        const m = new T.Line(rect(w, h, 0.06), mat);
        if (side < 2) { m.position.set((side ? 1 : -1) * W, (rnd() * 2 - 1) * (H - h - 0.3), z); m.rotation.y = (side ? -1 : 1) * Math.PI / 2; }
        else { m.position.set((rnd() * 2 - 1) * (W - w - 0.3), -H, z); m.rotation.x = -Math.PI / 2; }
        grp.add(m);
      }
      /* a frame at each section start, met when that section's top reaches the middle of the screen */
      S.tops.slice(1).forEach((top) => {
        const z = -(top - S.vh / 2) * K - 2.2, f = new T.Group();
        f.add(new T.Line(rect(W, H, 0.12), gmat));
        [[-W, -H], [W, -H], [W, H], [-W, H]].forEach(([x, y]) => { const m = new T.Mesh(new T.PlaneGeometry(0.1, 0.1), smat); m.position.set(x, y, 0); f.add(m); });
        f.position.z = z; grp.add(f);
      });
    }
    function colors() {
      const acc = hexOf(cssVar('--acc'), '#0D267B'), bg = hexOf(cssVar('--wv-bg'), '#ffffff');
      mat.color.set(acc); gmat.color.set(acc); smat.color.set(acc); scene.fog.color.set(bg);
    }
    document.addEventListener('lp:theme', () => { colors(); dirty = true; });
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth - 0.5; ptr.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
    let cz = null;
    return {
      always: true,
      measure() { R.setSize(S.vw, S.vh, false); cam.aspect = S.vw / S.vh; cam.updateProjectionMatrix(); build(); colors(); },
      update(y) {
        const tz = -y * K;
        cz = cz == null ? tz : cz + (tz - cz) * 0.16;
        ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
        cam.position.set(ptr.x * 0.9, -ptr.y * 0.6, cz);
        cam.lookAt(ptr.x * 0.3, -ptr.y * 0.2, cz - 10);
        scene.fog.color.set(hexOf(cssVar('--wv-bg'), '#ffffff'));
        cv.style.opacity = clamp((y - S.vh * 0.25) / (S.vh * 0.55)).toFixed(3);   /* comes in as the FV ribbon goes */
        R.render(scene, cam);
      }
    };
  }

  /* T6 Shutter: at each section boundary a row of 21° blades turns from edge-on to almost closed and back,
     like louvres; the page scrolls on behind them */
  async function shutter() {
    const T = await three(); if (!T) return null;
    const cv = canvas3d('tx3d--top');
    const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
    cam.position.set(0, 0, 12);
    scene.add(new T.HemisphereLight(0xffffff, 0xe8edf4, 0.9));
    const sun = new T.DirectionalLight(0xffffff, 0.9); sun.position.set(-5, 7, 9); scene.add(sun);
    /* near-white faces (emissive keeps them clean; the lights only add a soft turn), hairline accent edges */
    const fmat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf6f8fb, emissiveIntensity: 0.78, roughness: 0.6, metalness: 0, side: T.DoubleSide });
    const emat = new T.LineBasicMaterial({ color: 0x0d267b, transparent: true, opacity: 0.45 });
    const grp = new T.Group(); grp.rotation.z = -RAD21; scene.add(grp);
    const NB = 5; let blades = [];   /* a few wide blades: panels turning, not a stripe pattern */
    function build() {
      blades.forEach((b) => { grp.remove(b); b.traverse((o) => o.geometry && o.geometry.dispose()); });
      const H = 2 * 12 * Math.tan((15 * Math.PI) / 180), W = H * (S.vw / S.vh);
      const span = (W * Math.cos(RAD21) + H * Math.sin(RAD21)) * 1.08, sp = span / NB, len = (H / Math.cos(RAD21) + W * Math.sin(RAD21)) * 1.12;
      const geo = new T.BoxGeometry(sp * 1.02, len, 0.05), eg = new T.EdgesGeometry(geo);
      blades = Array.from({ length: NB }, (_, j) => {
        const b = new T.Group(); b.add(new T.Mesh(geo, fmat)); b.add(new T.LineSegments(eg, emat));
        b.position.x = -span / 2 + sp * (j + 0.5); grp.add(b); return b;
      });
    }
    function colors() {
      const acc = hexOf(cssVar('--acc'), '#0D267B'), bg = new T.Color(hexOf(cssVar('--wv-bg'), '#ffffff'));
      emat.color.set(acc); fmat.emissive.copy(bg.lerp(new T.Color('#ffffff'), 0.5));
    }
    document.addEventListener('lp:theme', () => { colors(); dirty = true; });
    const ptr = { x: 0, y: 0 };
    addEventListener('pointermove', (e) => { ptr.x = e.clientX / innerWidth - 0.5; ptr.y = e.clientY / innerHeight - 0.5; }, { passive: true });
    let shown = false;
    return {
      measure() { R.setSize(S.vw, S.vh, false); cam.aspect = S.vw / S.vh; cam.updateProjectionMatrix(); build(); colors(); },
      update(y) {
        const vh = S.vh;
        let t = -1;
        for (let i = 1; i < secs.length; i++) {   /* the boundary crossing the screen: 0 entering at the bottom … 1 near the top */
          const u = (vh * 0.92 - (S.tops[i] - y)) / (vh * 0.84);
          if (u > 0 && u < 1 && (t < 0 || Math.abs(u - 0.5) < Math.abs(t - 0.5))) t = u;
        }
        if (t < 0) { if (shown) { shown = false; cv.style.visibility = 'hidden'; } return; }
        if (!shown) { shown = true; cv.style.visibility = 'visible'; }
        blades.forEach((b, j) => {
          const tj = clamp(t * 1.3 - (j / (NB - 1)) * 0.3), c = Math.pow(Math.sin(Math.PI * tj), 2);
          b.rotation.y = (1 - 0.8 * c) * (Math.PI / 2);   /* 90° = edge-on (open) … 18° = mostly closed, gaps stay */
        });
        grp.rotation.x = ptr.y * 0.12; grp.rotation.y = ptr.x * 0.16;
        R.render(scene, cam);
      }
    };
  }

  const make = { stack, drum, focus, slash, field, shutter }[mode];
  Promise.resolve(make()).then((m) => { if (m) start(m); });
})();
