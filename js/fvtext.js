/* FV headline effects for the wave set. The page picks one with <h1 class="fv__h" data-fx="…">:
   vapor (W1) · decode (W2) · ink (W3) · slice (W4) · steer (W5) · focus (W6).
   ?static / reduced motion → plain final text. Loads after lp.js. */
(function () {
  const LP = window.LP;
  const h1 = document.querySelector('.fvw .fv__h[data-fx]');
  if (!h1) return;
  const fx = h1.dataset.fx, html = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const fine = matchMedia('(pointer: fine)').matches;
  h1.classList.add('fx', 'fx--' + fx);
  if (LP.reduced) { h1.classList.add('fx--done'); return; }
  const lines = [...h1.querySelectorAll('.ln > span')];
  const fontsReady = () => Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]);
  const cssVar = (n, el = html) => getComputedStyle(el).getPropertyValue(n).trim();

  /* wrap every character in a span (the hanging 「 span is kept as one unit) */
  function split(line) {
    const out = [];
    [...line.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        [...n.textContent].forEach((ch) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; f.appendChild(s); out.push(s); });
        n.replaceWith(f);
      } else if (n.nodeType === 1) { n.classList.add('ch'); out.push(n); }
    });
    return out;
  }

  /* =========================================================
     W1 · VAPOR — credit: visual reference "Vapor Type" by React Bits Pro (https://pro.reactbits.dev,
     © David Haz); original implementation, no React Bits source code used (THIRD_PARTY_NOTICES.md).
     The headline AND the ASSIGN AI lockup condense out of fine mist; the pointer
     breathes them back into vapour with a soft, ragged falloff.
     Every device pixel of the raster is one particle, so the settled frame IS the crisp raster
     (no dot grid). Only disturbed particles are simulated / redrawn on top of the raster.
     ========================================================= */
  function vapor() {
    const chars = lines.flatMap(split);
    const copy = h1.closest('.fvw__copy') || h1.parentElement;
    const lockup = copy.querySelector('.lockup');
    copy.classList.add('fx-vapor-on');
    const cv = document.createElement('canvas'); cv.className = 'fx-vapor'; cv.setAttribute('aria-hidden', 'true'); copy.appendChild(cv);
    const ctx = cv.getContext('2d');
    const host = h1.closest('.fvw') || h1;
    let cw = 0, ch = 0, dpr = 1, fs = 48, N = 0, ready = false, running = false, t0 = 0, introEnd = 0, intro = false;
    let HX, HY, OX, OY, VX, VY, HT, SD, CR, CG, CB, CA, DL, DU, SX, SY, ACT, LOGO;
    let base = null, img = null, grid = null, gStart = null, cell = 32, gw = 0, gh = 0, accRGB = [128, 128, 128], act = [];
    const ptr = { x: -1e5, y: -1e5, px: -1e5, py: -1e5, on: false, sp: 0 };
    /* flow field "roughly in harmony" with the FV wave: its angle is the base direction (screen space, y down),
       a slow noise field bends it ±60° by region, and every particle adds its own spread */
    const wave = () => (LP.waves || []).find((w) => w.c && w.c.closest && w.c.closest('.fvw')) || (LP.waves || [])[0] || null;   /* W6 / W11: the page-level ribbon */
    const flowBase = () => { const w = wave(); const a = w ? (w.o.angle || 0) + ((w.dyn && w.dyn.angle) || 0) : 38; return (-a * Math.PI) / 180; };
    const flowSpeed = () => { const w = wave(); if (!w) return 1; return w.o.paused ? 0.25 : clamp((w.o.speedMul != null ? w.o.speedMul : 1) * (w.o.speed || 50) / 50, 0.3, 2.2); };
    const flowAt = (x, y, t, base) => base + 0.62 * Math.sin(x * 0.0042 / dpr + t * 0.32) + 0.48 * Math.cos(y * 0.0065 / dpr - t * 0.27 + x * 0.0012 / dpr);
    const rgbOf = (c) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; const v = x.fillStyle; if (v[0] === '#') { const n = parseInt(v.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; } return v.match(/[\d.]+/g).slice(0, 3).map(Number); };
    /* smooth value noise 0..1 (for the intro timing field) */
    const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
    const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    /* an inline <svg> (with <use> resolved) → Image */
    function svgImage(svg, color) {
      const r = svg.getBoundingClientRect(); if (!r.width) return Promise.resolve(null);
      let body = svg.innerHTML, vb = svg.getAttribute('viewBox');
      const use = svg.querySelector('use');
      if (use) { const sym = document.querySelector((use.getAttribute('href') || use.getAttribute('xlink:href'))); if (sym) { body = sym.innerHTML; vb = sym.getAttribute('viewBox'); } }
      const src = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${r.width * dpr}" height="${r.height * dpr}" fill="${color}" color="${color}">${body.replace(/currentColor/g, color)}</svg>`;
      return new Promise((res) => { const im = new Image(); im.onload = () => res({ im, r }); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); });
    }
    async function build() {
      const cr0 = copy.getBoundingClientRect(), hr = h1.getBoundingClientRect(), lr = lockup ? lockup.getBoundingClientRect() : hr;
      fs = parseFloat(getComputedStyle(h1).fontSize); dpr = Math.min(2, devicePixelRatio || 1);
      const PADX = fs * 1.1, PADT = fs * 1.9, PADB = fs * 0.7;
      const L = Math.min(hr.left, lr.left) - PADX, T = Math.min(hr.top, lr.top) - PADT, R = Math.max(hr.right, lr.right) + PADX, B = Math.max(hr.bottom, lr.bottom) + PADB;
      const W = R - L, H = B - T;
      cv.style.left = (L - cr0.left) + 'px'; cv.style.top = (T - cr0.top) + 'px'; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      cw = cv.width = Math.round(W * dpr); ch = cv.height = Math.round(H * dpr);
      accRGB = rgbOf(cssVar('--acc') || '#888');
      /* raster: headline glyphs + lockup SVGs */
      const g = document.createElement('canvas'); g.width = cw; g.height = ch; const gx = g.getContext('2d');
      gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.fillStyle = getComputedStyle(h1).color; gx.textBaseline = 'middle';
      chars.forEach((c) => { const r = c.getBoundingClientRect(), cs = getComputedStyle(c);
        gx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        gx.fillText(c.textContent, r.left - L, r.top - T + r.height / 2); });
      let logoBox = null;
      if (lockup) {
        const imgs = await Promise.all([...lockup.querySelectorAll('svg')].map((sv) => svgImage(sv, getComputedStyle(sv).color)));
        gx.setTransform(1, 0, 0, 1, 0, 0);
        imgs.forEach((o) => { if (o) gx.drawImage(o.im, Math.round((o.r.left - L) * dpr), Math.round((o.r.top - T) * dpr)); });
        logoBox = (lr.bottom - T) * dpr;
      }
      base = gx.getImageData(0, 0, cw, ch); img = ctx.createImageData(cw, ch);
      /* particles = every pixel with ink */
      const d = base.data; let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 6) n++;
      N = n;
      HX = new Float32Array(n); HY = new Float32Array(n); OX = new Float32Array(n); OY = new Float32Array(n); VX = new Float32Array(n); VY = new Float32Array(n);
      HT = new Float32Array(n); SD = new Float32Array(n); DL = new Float32Array(n); DU = new Float32Array(n); SX = new Float32Array(n); SY = new Float32Array(n);
      CR = new Uint8Array(n); CG = new Uint8Array(n); CB = new Uint8Array(n); CA = new Uint8Array(n); ACT = new Uint8Array(n); LOGO = new Uint8Array(n);
      const F = fs * dpr, fb = flowBase(); let k = 0;
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const i = (y * cw + x) * 4; if (d[i + 3] <= 6) continue;
        HX[k] = x; HY[k] = y; CR[k] = d[i]; CG[k] = d[i + 1]; CB[k] = d[i + 2]; CA[k] = d[i + 3]; SD[k] = Math.random();
        LOGO[k] = logoBox != null && y < logoBox ? 1 : 0;
        /* intro: patchy timing from a noise field + per-particle randomness, mild left→right drift */
        const nf = vnoise(x / (F * 1.7), y / (F * 1.1)), nf2 = vnoise(x / (F * 0.6) + 31.7, y / (F * 0.6) + 7.3);
        DL[k] = 0.05 + nf * 0.95 + nf2 * 0.25 + Math.pow(Math.random(), 2) * 0.55 + (x / cw) * 0.3 - (LOGO[k] ? 0.12 : 0);
        DU[k] = 1.0 + Math.random() * 0.9 + nf2 * 0.4;
        const th = flowAt(x, y, 0, fb) + (Math.random() - 0.5) * 0.9, dist = F * (0.3 + 1.7 * Math.pow(Math.random(), 1.4)), side = (Math.random() - 0.5) * F * (0.3 + 0.9 * nf2);
        SX[k] = -Math.cos(th) * dist - Math.sin(th) * side; SY[k] = -Math.sin(th) * dist + Math.cos(th) * side;   /* comes in from upstream */
        k++;
      }
      /* spatial grid for pointer queries */
      cell = Math.max(16, Math.round(F * 0.5)); gw = Math.ceil(cw / cell); gh = Math.ceil(ch / cell);
      const cnt = new Int32Array(gw * gh + 1);
      for (let i = 0; i < N; i++) cnt[((HY[i] / cell) | 0) * gw + ((HX[i] / cell) | 0) + 1]++;
      for (let i = 1; i <= gw * gh; i++) cnt[i] += cnt[i - 1];
      gStart = cnt; grid = new Int32Array(N); const fill = cnt.slice();
      for (let i = 0; i < N; i++) { const c = ((HY[i] / cell) | 0) * gw + ((HX[i] / cell) | 0); grid[fill[c]++] = i; }
      act = []; ready = true;
    }
    function startIntro() {
      t0 = performance.now(); intro = true; introEnd = 0;
      for (let i = 0; i < N; i++) { const e = DL[i] + DU[i]; if (e > introEnd) introEnd = e; ACT[i] = 1; HT[i] = 1; }
      act = Array.from({ length: N }, (_, i) => i);
      wake();
    }
    const ease = (k) => 1 - Math.pow(1 - k, 3);
    function put(u8, x, y, r, g, b, a) {
      if (x < 0 || y < 0 || x >= cw || y >= ch) return;
      const i = (y * cw + x) * 4, da = u8[i + 3];
      if (!da) { u8[i] = r; u8[i + 1] = g; u8[i + 2] = b; u8[i + 3] = a; return; }
      const sa = a / 255, db = da / 255, oa = sa + db * (1 - sa), k = sa / oa;
      u8[i] = u8[i] + (r - u8[i]) * k; u8[i + 1] = u8[i + 1] + (g - u8[i + 1]) * k; u8[i + 2] = u8[i + 2] + (b - u8[i + 2]) * k; u8[i + 3] = oa * 255;
    }
    let last = 0;
    function tick(now) {
      if (!ready) { running = false; return; }
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const t = now / 1000, F = fs * dpr;
      /* pointer: soft Gaussian falloff, ragged edge (per-particle jitter), strength from pointer speed */
      if (ptr.on && !intro) {
        const sp = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py); ptr.px = ptr.x; ptr.py = ptr.y;
        ptr.sp += (sp - ptr.sp) * 0.35;
        const fbP = flowBase(), blow = clamp(ptr.sp / (9 * dpr), 0.06, 1.3), Rr = F * 1.35, sig = Rr * 0.4, inv = 1 / (2 * sig * sig);
        const c0 = Math.max(0, ((ptr.x - Rr) / cell) | 0), c1 = Math.min(gw - 1, ((ptr.x + Rr) / cell) | 0), r0 = Math.max(0, ((ptr.y - Rr) / cell) | 0), r1 = Math.min(gh - 1, ((ptr.y + Rr) / cell) | 0);
        for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
          const c = cy * gw + cx;
          for (let j = gStart[c]; j < gStart[c + 1]; j++) {
            const i = grid[j], dx = HX[i] + OX[i] - ptr.x, dy = HY[i] + OY[i] - ptr.y;
            const jit = 0.7 + 0.6 * SD[i], dd = (dx * dx + dy * dy) / (jit * jit);
            if (dd > Rr * Rr) continue;
            const f = Math.exp(-dd * inv) * blow; if (f < 0.01) continue;
            const dl = Math.sqrt(dx * dx + dy * dy) || 1;
            const fa = flowAt(HX[i], HY[i], t, fbP) + (SD[i] - 0.5) * 0.9;
            VX[i] += ((dx / dl) * 240 + Math.cos(fa) * 300) * f * dpr * dt; VY[i] += ((dy / dl) * 200 + Math.sin(fa) * 300) * f * dpr * dt;
            if (f > HT[i]) HT[i] = Math.min(1, f);
            if (!ACT[i]) { ACT[i] = 1; act.push(i); }
          }
        }
      }
      const u8 = img.data;
      if (intro) u8.fill(0); else u8.set(base.data);
      const T = (now - t0) / 1000, next = [], fb = flowBase(), fsp = flowSpeed();
      if (!intro) for (const i of act) { const o = (HY[i] * cw + HX[i]) * 4; u8[o + 3] = 0; }   /* lift disturbed pixels off the raster */
      const [ar, ag, ab] = accRGB, damp = Math.exp(-dt * 4.2);
      for (const i of act) {
        let a = 1, heat = HT[i];
        if (intro) {
          const k = clamp((T - DL[i]) / DU[i]);
          if (k <= 0) { next.push(i); continue; }
          const e = ease(k), w = 1 - e;
          const sw = Math.sin(t * 1.3 + SD[i] * 40) * F * 0.16 * w * w, fa = fb + 0.6 * Math.sin(HX[i] * 0.0042 / dpr + t * 0.32);
          OX[i] = SX[i] * w - Math.sin(fa) * sw; OY[i] = SY[i] * w + Math.cos(fa) * sw;
          heat = HT[i] = w; a = clamp(k / 0.35) * (0.3 + 0.7 * k * k);
          if (k < 1) next.push(i); else { OX[i] = OY[i] = 0; HT[i] = 0; ACT[i] = 0; }
        } else {
          const n = Math.sin((HX[i] + OX[i]) * 0.031 / dpr + t * 1.6 + SD[i] * 6) * Math.cos((HY[i] + OY[i]) * 0.037 / dpr - t * 1.2);
          const fa = flowAt(HX[i] + OX[i], HY[i] + OY[i], t, fb) + n * 0.55 + (SD[i] - 0.5) * 0.7, fm = 62 * dpr * heat * fsp * dt;
          VX[i] += Math.cos(fa) * fm; VY[i] += Math.sin(fa) * fm;
          const kS = 16 * (1 - heat * 0.82);
          VX[i] = (VX[i] - OX[i] * kS * dt) * damp; VY[i] = (VY[i] - OY[i] * kS * dt) * damp;
          OX[i] += VX[i] * dt; OY[i] += VY[i] * dt;
          HT[i] = heat = Math.max(0, heat - dt / (1.1 + SD[i] * 0.8));
          a = 1 - heat * 0.6;
          if (heat < 0.004 && Math.abs(OX[i]) + Math.abs(OY[i]) < 0.4 && Math.abs(VX[i]) + Math.abs(VY[i]) < 3) { OX[i] = OY[i] = VX[i] = VY[i] = 0; HT[i] = 0; ACT[i] = 0; put(u8, HX[i], HY[i], CR[i], CG[i], CB[i], CA[i]); continue; }
          next.push(i);
        }
        const m = heat * 0.85;
        put(u8, Math.round(HX[i] + OX[i]), Math.round(HY[i] + OY[i]), CR[i] + (ar - CR[i]) * m, CG[i] + (ag - CG[i]) * m, CB[i] + (ab - CB[i]) * m, CA[i] * a);
      }
      if (intro) {
        /* arrived particles stay drawn: raster pixels whose particle is done */
        if (T > introEnd) { intro = false; u8.set(base.data); act = []; }
        else for (let i = 0; i < N; i++) if (!ACT[i]) { const o = (HY[i] * cw + HX[i]) * 4; if (!u8[o + 3]) { u8[o] = CR[i]; u8[o + 1] = CG[i]; u8[o + 2] = CB[i]; u8[o + 3] = CA[i]; } }
      }
      if (!intro) act = next; else act = next;
      ctx.putImageData(img, 0, 0);
      if (!intro && !act.length && !ptr.on) { running = false; return; }
      requestAnimationFrame(tick);
    }
    function wake() { if (running || !ready) return; running = true; last = 0; requestAnimationFrame(tick); }
    host.addEventListener('pointermove', (e) => {
      if (!fine || !ready) return;
      const r = cv.getBoundingClientRect(); ptr.x = (e.clientX - r.left) * dpr; ptr.y = (e.clientY - r.top) * dpr;
      const m = fs * dpr; const near = ptr.x > -m && ptr.x < cw + m && ptr.y > -m && ptr.y < ch + m;
      if (near && !ptr.on) { ptr.px = ptr.x; ptr.py = ptr.y; ptr.sp = 0; }
      ptr.on = near; if (near) wake();
    });
    host.addEventListener('pointerleave', () => { ptr.on = false; });
    h1.addEventListener('click', () => { if (intro) return; for (let i = 0; i < N; i++) { const h = 0.5 + Math.random() * 0.5; HT[i] = Math.max(HT[i], h); VX[i] += (Math.random() - 0.5) * 120 * dpr; VY[i] -= Math.random() * 110 * dpr; if (!ACT[i]) { ACT[i] = 1; act.push(i); } } wake(); });
    const rebuild = () => build().then(() => { ctx.putImageData(base, 0, 0); });
    document.addEventListener('lp:theme', () => { if (ready && !intro) rebuild(); });
    let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!intro) rebuild(); }, 200); });
    LP.vaporFx = { tick: (now) => tick(now), ptr, replay: () => startIntro(), state: () => ({ N, act: act.length, intro, cw, ch }) };   /* debug / replay hook */
    fontsReady().then(() => build()).then(() => { h1.classList.add('fx--ready'); startIntro(); });
  }

  /* =========================================================
     W2 · DECODE — glyphs cycle and resolve left → right; hover re-scrambles a line
     ========================================================= */
  function decode() {
    const KANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン';
    const LAT = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
    const sets = lines.map(split);
    const all = sets.flat();
    all.forEach((c) => { c.dataset.f = c.textContent; c.dataset.set = /[A-Za-z0-9]/.test(c.textContent) ? 'L' : /[「」、。]/.test(c.textContent) ? '' : 'K'; });
    const rnd = (set) => { const s = set === 'L' ? LAT : KANA; return s[(Math.random() * s.length) | 0]; };
    function lockWidths() { all.forEach((c) => { c.style.width = ''; }); all.forEach((c) => { c.style.width = c.getBoundingClientRect().width + 'px'; }); }
    function run(list, delay, per) {
      const t0 = performance.now() + delay; let tick = 0;
      list.forEach((c, i) => { c._at = t0 + i * per + Math.random() * 60; if (c.dataset.set) c.classList.add('is-scr'); });
      (function step(now) {
        let left = 0; tick++;
        list.forEach((c) => {
          if (!c.dataset.set) return;
          if (now >= c._at) { if (c.classList.contains('is-scr')) { c.textContent = c.dataset.f; c.classList.remove('is-scr', 'is-ok'); void c.offsetWidth; c.classList.add('is-ok'); } }
          else { left++; if (tick % 2 === 0) c.textContent = rnd(c.dataset.set); }
        });
        if (left) requestAnimationFrame(step);
      })(performance.now());
    }
    fontsReady().then(() => { lockWidths(); h1.classList.add('fx--ready'); run(all, 350, 48); });
    let busy = false;
    sets.forEach((list, li) => lines[li].addEventListener('pointerenter', () => { if (!fine || busy) return; busy = true; run(list, 0, 26); setTimeout(() => (busy = false), 900); }));
    addEventListener('resize', () => { if (!all.some((c) => c.classList.contains('is-scr'))) lockWidths(); });
  }

  /* =========================================================
     W3 · INK — outlined text fills from the bottom with a liquid edge; hover ripples it
     ========================================================= */
  function ink() {
    lines.forEach((l) => {
      const hang = l.querySelector('.hang');
      if (hang) { hang.replaceWith(document.createTextNode(hang.textContent)); l.classList.add('fx-hangl'); }
      l.dataset.text = l.textContent;
    });
    let t0 = 0, hover = 0, hoverT = 0, last = 0, running = false;
    const DUR = 2.1;
    function clip(level, amp, t, ph) {
      const pts = [];
      for (let x = 0; x <= 100; x += 4) { const y = (1 - level) * 100 + Math.sin(x * 0.11 + t * 3.2 + ph) * amp + Math.sin(x * 0.27 - t * 2.1 + ph) * amp * 0.4; pts.push(`${x}% ${clamp(y, -5, 105).toFixed(2)}%`); }
      return `polygon(0% 105%, 100% 105%, ${pts.reverse().join(', ')})`;
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      const T = (now - t0) / 1000, t = now / 1000;
      hover += (hoverT - hover) * Math.min(1, dt * 4);
      let busy = hover > 0.01 || hoverT > 0;
      lines.forEach((l, i) => {
        const k = clamp((T - i * 0.35) / DUR), lv = easeOut(k);
        const amp = (1 - k) * 9 + hover * 5 + (k > 0 && k < 1 ? 2 : 0);
        if (k < 1) busy = true;
        l.style.setProperty('--clip', clip(lv, amp, t, i * 1.7));
        l.style.setProperty('--clip2', clip(Math.min(1.08, lv + 0.07 * (1 - k * 0.6)), amp * 1.1, t + 0.15, i * 1.7));
        l.style.setProperty('--edge', (1 - k).toFixed(3));
      });
      if (busy) requestAnimationFrame(frame); else { running = false; lines.forEach((l) => { l.style.setProperty('--clip', 'none'); l.style.setProperty('--clip2', 'polygon(0 0, 0 0, 0 0)'); }); }
    }
    const wake = () => { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } };
    h1.addEventListener('pointerenter', () => { if (fine) { hoverT = 1; wake(); } });
    h1.addEventListener('pointerleave', () => { hoverT = 0; });
    fontsReady().then(() => { h1.classList.add('fx--ready'); t0 = performance.now() + 300; wake(); });
  }

  /* =========================================================
     W4 · SLICE — each line is cut on a slant; halves slide in from opposite sides, the pointer shears them
     ========================================================= */
  function slice() {
    lines.forEach((l) => {
      const inner = l.innerHTML;
      l.innerHTML = `<span class="sl-base">${inner}</span><span class="sl sl-a" aria-hidden="true">${inner}</span><span class="sl sl-b" aria-hidden="true">${inner}</span><i class="sl-cut" aria-hidden="true"></i>`;
    });
    const host = h1.closest('.fvw') || h1;
    host.addEventListener('pointermove', (e) => {
      if (!fine) return; const r = host.getBoundingClientRect();
      h1.style.setProperty('--sx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    });
    host.addEventListener('pointerleave', () => h1.style.setProperty('--sx', 0));
    fontsReady().then(() => requestAnimationFrame(() => h1.classList.add('fx--ready', 'fx--in')));
  }

  /* =========================================================
     W5 · STEER — every character is an underdamped spring. Near the pointer the letters are
     pulled toward it, lean with its direction and speed, swell and light up in the accent, then
     wobble back. Intro: letters drop in with random tilt / timing and an elastic settle.
     Idle (or touch): a lean sweeps through the line every few seconds.
     ========================================================= */
  function steer() {
    const chars = lines.flatMap(split);
    const n = chars.length;
    const S = chars.map(() => ({ x: 0, y: 0, r: 0, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, k: 0, o: 0, cx: 0, cy: 0, d0: 0, rnd: Math.random() }));
    let running = false, last = 0, tIntro = -1, nextSweep = 0, sweep = -1, fs = 48, wMax = 1;
    const ptr = { x: -1e4, y: -1e4, px: -1e4, vx: 0, on: false, t: 0 };
    function measure() {
      const r = h1.getBoundingClientRect(); fs = parseFloat(getComputedStyle(h1).fontSize);
      chars.forEach((c, i) => { const prev = c.style.transform; c.style.transform = 'none'; const b = c.getBoundingClientRect(); S[i].cx = b.left - r.left + b.width / 2; S[i].cy = b.top - r.top + b.height * 0.55; c.style.transform = prev; });
      wMax = Math.max(1, ...S.map((q) => q.cx));
    }
    function frame(now) {
      let dt = Math.min(0.06, (now - (last || now)) / 1000); last = now;
      const T = (now - tIntro) / 1000, R = fs * 2.3, inv = 1 / (R * R);
      ptr.vx *= Math.exp(-dt * 6);
      /* idle sweep: a lean runs left → right */
      if (!ptr.on && T > 3 && now > nextSweep && sweep < 0) sweep = 0;
      if (sweep >= 0) { sweep += dt * 1.1; if (sweep > 1.4) { sweep = -1; nextSweep = now + 6500 + Math.random() * 2500; } }
      let busy = T < 3.2 || sweep >= 0 || ptr.on;
      const steps = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / steps;
      for (let i = 0; i < n; i++) {
        const q = S[i];
        /* targets */
        let tx = 0, ty = 0, tr = 0, ts = 1, tk = 0;
        if (ptr.on) {
          const dx = ptr.x - q.cx, dy = ptr.y - q.cy, f = Math.exp(-(dx * dx + dy * dy * 1.4) * inv);
          tx = dx * 0.12 * f; ty = dy * 0.17 * f - fs * 0.06 * f;
          tr = clamp(dx / R, -1, 1) * 10 * f + clamp(ptr.vx * 0.035, -12, 12) * f;
          ts = 1 + 0.14 * f; tk = f;
        }
        if (sweep >= 0) {
          const fr = sweep * (wMax + fs * 4) - fs * 2, g = Math.exp(-Math.pow((q.cx - fr) / (fs * 1.3), 2)) * (q.cy > fs ? 0.85 : 1);
          tr += 11 * g; ty -= fs * 0.12 * g; ts += 0.1 * g; tk = Math.max(tk, 0.75 * g);
        }
        /* intro: hold above with a random tilt, then release onto the spring */
        if (tIntro >= 0 && T < q.d0) { q.y = -fs * (0.7 + q.rnd * 0.9); q.r = (q.rnd - 0.5) * 50; q.s = 0.7; q.vx = q.vy = q.vr = q.vs = 0; q.o = 0; continue; }
        q.o = Math.min(1, q.o + dt / 0.35);
        for (let k = 0; k < steps; k++) {
          q.vx += ((tx - q.x) * 190 - q.vx * 13) * h; q.x += q.vx * h;
          q.vy += ((ty - q.y) * 190 - q.vy * 12) * h; q.y += q.vy * h;
          q.vr += ((tr - q.r) * 160 - q.vr * 10) * h; q.r += q.vr * h;
          q.vs += ((ts - q.s) * 210 - q.vs * 14) * h; q.s += q.vs * h;
        }
        q.k += (tk - q.k) * Math.min(1, dt * 9);
        if (Math.abs(q.x) + Math.abs(q.y) > 0.05 || Math.abs(q.r) > 0.05 || Math.abs(q.s - 1) > 0.002 || q.k > 0.003 || Math.abs(q.vy) + Math.abs(q.vr) > 0.05) busy = true;
      }
      for (let i = 0; i < n; i++) {
        const q = S[i], c = chars[i];
        c.style.transform = `translate3d(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px,0) rotate(${q.r.toFixed(2)}deg) scale(${q.s.toFixed(3)})`;
        c.style.setProperty('--k', q.k.toFixed(3)); c.style.opacity = q.o.toFixed(3);
      }
      if (busy) requestAnimationFrame(frame); else running = false;
    }
    const wake = () => { if (!running) { running = true; last = 0; requestAnimationFrame(frame); } };
    const host = h1.closest('.fvw') || h1;
    host.addEventListener('pointermove', (e) => {
      if (!fine) return;
      const r = h1.getBoundingClientRect(), x = e.clientX - r.left, now = performance.now();
      if (ptr.on && ptr.t) ptr.vx = ptr.vx * 0.5 + ((x - ptr.x) / Math.max(8, now - ptr.t)) * 1000 * 0.5;
      ptr.x = x; ptr.y = e.clientY - r.top; ptr.t = now; ptr.on = true; wake();
    });
    host.addEventListener('pointerleave', () => { ptr.on = false; wake(); });
    h1.addEventListener('click', () => { S.forEach((q) => { q.vr += (Math.random() - 0.5) * 900; q.vy -= 200 + Math.random() * 300; }); wake(); });
    addEventListener('resize', measure);
    fontsReady().then(() => {
      measure();
      /* staggered, randomised release (not a uniform sweep) */
      S.forEach((q, i) => { q.d0 = 0.15 + i * 0.035 + Math.random() * 0.28 + (q.cy > fs ? 0.12 : 0); });
      chars.forEach((c) => (c.style.opacity = '0'));
      h1.classList.add('fx--ready'); tIntro = performance.now(); nextSweep = tIntro + 5200; wake();
    });
  }

  /* =========================================================
     W6 · FOCUS — racks into focus on load; spreads, blurs and splits apart as you scroll
     ========================================================= */
  function focus() {
    const fv = h1.closest('.fvw');
    let p = -1, running = false;
    function frame() {
      const r = fv.getBoundingClientRect(), np = clamp(-r.top / (r.height * 0.75));
      if (Math.abs(np - p) > 0.0005) { p = np; h1.style.setProperty('--sp', p.toFixed(4)); }
      running = false;
    }
    addEventListener('scroll', () => { if (!running) { running = true; requestAnimationFrame(frame); } }, { passive: true });
    fv.addEventListener('pointermove', (e) => { if (!fine) return; const r = fv.getBoundingClientRect();
      h1.style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3)); h1.style.setProperty('--my', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3)); });
    fv.addEventListener('pointerleave', () => { h1.style.setProperty('--mx', 0); h1.style.setProperty('--my', 0); });
    frame();
    fontsReady().then(() => requestAnimationFrame(() => { h1.classList.add('fx--ready', 'fx--in'); setTimeout(() => h1.classList.add('fx--live'), 2100); }));
  }

  ({ vapor, decode, ink, slice, steer, proximity: steer, focus })[fx]();
})();
