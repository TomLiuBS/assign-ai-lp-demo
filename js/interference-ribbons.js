/* Interference Ribbons — an original vanilla-WebGL take on the "ribbon of fine glowing wires"
   idea. Credit: visual reference — "Interference Ribbons" by React Bits Pro
   (https://pro.reactbits.dev, © David Haz). No React Bits source code is used here; see THIRD_PARTY_NOTICES.md.
   A ribbon of N strands runs across the frame, swings on a few layered sines and turns over
   along its length. Where it turns edge-on the strands stack into bright knots; strands on the
   far side of a turn thin and fade. Pointer sweeps send light along the strands they cross,
   a click sends a pulse through every strand.

   Drawn as geometry (one screen-space quad strip per strand), not a per-pixel loop, so 160 wires
   cost about the same as 16. Two passes: a sparse wide "haze" pass and the crisp "core" pass.
   Glow mode (dark grounds) blends additively; ink mode (light grounds) blends normally with
   premultiplied alpha, so light pages get clean coloured lines instead of a grey wash.

   Driven by the W-set Theme panel (js/wv.js, LP.addWaves) through:
   o.speedMul / densityMul / lineMul / hoverMul / paused / hoverGlowIntensity,
   setColors(colors, bg, ink, inkMix), render(now, still), dyn, plus pulse(x 0..1). */
(function () {
  const MAXW = 160, SEG = 320, NP = 12;
  const PER = (SEG + 1) * 2 + 2;               /* vertices per strand incl. the 2 degenerate joints */

  const VS = `
precision highp float;
attribute float a_i; attribute float a_s; attribute float a_side;
uniform vec2 uRes; uniform float uWires; uniform float uIdxMul; uniform float uIdxOff;
uniform float uLen; uniform float uDrift; uniform float uSpin; uniform float uAmp; uniform float uK;
uniform float uTwist; uniform float uCurl; uniform float uHalfW; uniform float uDepth;
uniform vec2 uPos; uniform vec2 uDir; uniform float uLineW; uniform float uPad;
uniform float uStripes; uniform float uFlow; uniform float uPulseSpeed;
uniform vec4 uP[${NP}]; uniform float uPw[${NP}];
varying float vD; varying float vCore; varying float vPad; varying float vFade;
varying float vCol; varying float vAlt; varying float vPulse; varying float vNear; varying float vSq;
float gSq;

float cl(float s, float t) {
  return uAmp * (0.62 * sin(s * uK + t * 0.55) + 0.28 * sin(s * uK * 1.83 - t * 0.37 + 1.7) + 0.10 * sin(s * uK * 3.1 + t * 0.71 + 4.1));
}
float cld(float s, float t) {
  return uAmp * uK * (0.62 * cos(s * uK + t * 0.55) + 0.5124 * cos(s * uK * 1.83 - t * 0.37 + 1.7) + 0.31 * cos(s * uK * 3.1 + t * 0.71 + 4.1));
}
vec3 strand(float s, float v) {
  float t = uDrift;
  float c = cl(s, t);
  vec2 n = normalize(vec2(-cld(s, t), 1.0));
  float phi = s * uTwist + uSpin + 0.55 * sin(s * uK * 0.6 - t * 0.31);
  float xc = v * 2.0;
  float zc = uCurl * (xc * xc - 0.3333);
  float cp = cos(phi), sp = sin(phi);
  gSq = max(abs(cp), 0.1);
  float hw = uHalfW * (1.0 + 0.18 * sin(s * uK * 0.8 + t * 0.4));
  float lat = (xc * cp - zc * sp) * hw;
  float dep = xc * sp + zc * cp;
  vec2 l = vec2(s, c) + n * lat;
  return vec3(l.x * uDir.x - l.y * uDir.y + uPos.x, l.x * uDir.y + l.y * uDir.x + uPos.y, dep);
}
void main() {
  float idx = a_i * uIdxMul + uIdxOff;
  float v = (idx + 0.5) / uWires - 0.5;
  float s = (a_s * 2.0 - 1.0) * uLen;
  vec3 Q = strand(s + 0.004, v);
  vec3 P = strand(s, v);
  vSq = pow(gSq, 0.62);   /* strands stack where the ribbon turns edge-on: compress so knots glow instead of clipping */
  vec2 T = Q.xy - P.xy; float tl = length(T); T = tl > 1e-6 ? T / tl : vec2(1.0, 0.0);
  vec2 N = vec2(-T.y, T.x);
  float far = smoothstep(0.0, 1.0, -P.z), near = smoothstep(0.0, 1.0, P.z);
  float lw = uLineW * (1.0 - uDepth * 0.6 * far) * (1.0 + 0.3 * near * uDepth);
  float hw = lw * 0.5 + uPad + 1.0;
  vec2 pos = P.xy + N * (a_side * hw / uRes.y);
  gl_Position = vec4(pos.x * 2.0 * uRes.y / uRes.x, pos.y * 2.0, 0.0, 1.0);
  vD = a_side * hw; vCore = lw * 0.5; vPad = uPad;
  vFade = smoothstep(uLen, uLen * 0.8, abs(s)) * (1.0 - uDepth * 0.8 * far);
  vNear = near;
  vCol = v * uStripes + s * 0.16 + uFlow;
  vAlt = 0.5 + 0.5 * sin(idx * 2.39996);
  float pl = 0.0;
  for (int k = 0; k < ${NP}; k++) {
    vec4 p = uP[k];
    if (p.w <= 0.0) continue;
    float ds = abs(s - p.x) - p.z * uPulseSpeed;
    float g = ds > 0.0 ? exp(-ds * ds * 900.0) : exp(-ds * ds * 70.0);
    float m = uPw[k] > 0.0 ? exp(-pow((v - p.y) / uPw[k], 2.0)) : 1.0;
    pl += g * m * p.w * exp(-p.z * 0.6);
  }
  vPulse = pl;
}`;

  const FS = `
precision highp float;
uniform vec3 uA; uniform vec3 uB; uniform vec3 uE; uniform vec3 uDk;
uniform float uInk; uniform float uHaze; uniform float uGlow; uniform float uCoreA; uniform float uPulseStr;
uniform vec3 uGl; uniform float uHov;   /* ink mode: OKLCH-derived light, vivid glow colour + hover amount */
varying float vD; varying float vCore; varying float vPad; varying float vFade;
varying float vCol; varying float vAlt; varying float vPulse; varying float vNear; varying float vSq;
vec3 pal(float x) {
  x = fract(x) * 3.0;
  if (x < 1.0) return mix(uA, uB, smoothstep(0.0, 1.0, x));
  if (x < 2.0) return mix(uB, uE, smoothstep(0.0, 1.0, x - 1.0));
  return mix(uE, uA, smoothstep(0.0, 1.0, x - 2.0));
}
void main() {
  float d = abs(vD);
  float core = 1.0 - smoothstep(vCore - 0.55, vCore + 0.75, d);
  core *= min(1.0, vCore * 2.0);                       /* sub-pixel lines keep their energy, not their width */
  float halo = exp(-(d * d) / max(vPad * vPad * 0.32, 0.5));
  vec3 col = mix(pal(vCol), uDk, vAlt * 0.3 * (1.0 - vNear * 0.6));
  float pulse = vPulse * uPulseStr;
  if (uInk < 0.5) {
    float a = (uHaze > 0.5 ? halo * uGlow : core * uCoreA * (0.75 + 0.35 * vNear) + halo * uGlow * 0.5) * vSq;
    vec3 c = col * a * vFade + mix(col, vec3(1.0), 0.55) * pulse * (uHaze > 0.5 ? halo * 0.25 : core * 1.4 + halo * 0.35) * vFade;
    gl_FragColor = vec4(c, 1.0);
  } else {
    float a = (uHaze > 0.5 ? halo * uGlow : core * uCoreA * (0.7 + 0.4 * vNear) + halo * uGlow * 0.4) * mix(1.0, vSq, 0.6);
    /* light grounds: pulses and hover tint the wires toward a lighter, more saturated colour (never darker) */
    float pk = pulse * (uHaze > 0.5 ? halo * 0.3 : core * 0.45 + halo * 0.16);   /* colour carries the glow; only a little extra ink */
    float gm = clamp(pk / max(a + pk, 1e-3) + uHov * 0.4 * core, 0.0, 1.0);
    vec3 c = mix(col, uGl, gm);
    float aa = clamp((a + pk) * vFade, 0.0, 1.0);
    gl_FragColor = vec4(c * aa, aa);
  }
}`;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const rgb = (h) => { h = String(h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; };
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  /* OKLCH: keep the hue, set Lightness, lift Chroma, then pull chroma in until it fits sRGB */
  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function oklch(rgb) {
    const [r, g, b] = rgb.map(toLin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [L, Math.hypot(A, B), Math.atan2(B, A)];
  }
  function oklchLin(L, C, h) {
    const a = C * Math.cos(h), b = C * Math.sin(h);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  function vividOKLCH(rgb, Lt, cMul) {
    const [L, C, h] = oklch(rgb);
    let c = C < 0.03 ? C : Math.max(C * cMul, 0.14);           /* near-greys (Mono) stay neutral, just lighter */
    const lt = Math.max(Lt, Math.min(0.9, L + 0.1));
    for (let i = 0; i < 40; i++) { const v = oklchLin(lt, c, h); if (v.every((x) => x >= -0.0005 && x <= 1.0005)) return v.map((x) => toSrgb(clamp(x, 0, 1))); c *= 0.95; }
    return oklchLin(lt, 0, h).map((x) => toSrgb(clamp(x, 0, 1)));
  }

  class InterferenceRibbons {
    constructor(canvas, opts) {
      this.c = canvas;
      this.o = Object.assign({
        colors: ['#2A0A80', '#6B3CFF', '#D46BFF'], background: '#0A0A0A', mode: 'auto',
        wires: 64, lineWidth: 1.6, ribbonWidth: 0.24, amplitude: 0.6, waveLength: 1, angle: 42,
        twist: 1.6, curl: 0.25, depth: 0.65, stripes: 2.2, colorFlow: 0.04, glow: 0.45, intensity: 1,
        speed: 0.7, spin: 0.35, pulseSpeed: 1.1, pulseStrength: 1, hoverBoost: 1,
        hoverPulses: true, clickPulse: true, interactive: true, hoverReach: 0.035, hoverStrength: 1, tapPulse: false, paused: false, quality: 1,
        posX: 0, posXw: null, posY: 0, glowL: 0.68, glowC: 1.3, lightGlow: 0.22, lightCore: 0.62, intro: true, introPulse: true,
        hoverGlowIntensity: 100, dprCap: 1.75, host: null, transparent: false
      }, opts);
      this.dyn = { angle: 0, posX: 0, posY: 0, boost: 0, zoom: 1 };
      this.drift = 0; this.spinPh = 0; this.flow = 0;
      this.hov = 0; this.hovT = 0; this.lastV = 9; this.lastSpawn = 0;
      this.pulses = []; this.t0 = null;
      const gl = (this.gl = canvas.getContext('webgl', { antialias: false, alpha: !!this.o.transparent, depth: false, stencil: false, premultipliedAlpha: true }));
      if (!gl) { console.error('InterferenceRibbons: WebGL unavailable'); canvas.classList.add('no-gl'); return; }
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('InterferenceRibbons shader:', gl.getShaderInfoLog(s)); return null; } return s; };
      const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
      if (!vs || !fs) return;
      const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('InterferenceRibbons link:', gl.getProgramInfoLog(prog)); return; }
      gl.useProgram(prog); this.prog = prog;
      /* one strip per strand: dup-first, (SEG+1) × {-1,+1}, dup-last → degenerate joins */
      const data = new Float32Array(MAXW * PER * 3); let k = 0;
      const put = (i, s, side) => { data[k++] = i; data[k++] = s; data[k++] = side; };
      for (let i = 0; i < MAXW; i++) {
        put(i, 0, -1);
        for (let j = 0; j <= SEG; j++) { put(i, j / SEG, -1); put(i, j / SEG, 1); }
        put(i, 1, 1);
      }
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      [['a_i', 0], ['a_s', 4], ['a_side', 8]].forEach(([n, off]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 1, gl.FLOAT, false, 12, off); });
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND);
      this.locs = {};
      this.pBuf = new Float32Array(NP * 4); this.wBuf = new Float32Array(NP);
      this.setColors(this.o.colors, this.o.background, this.o.ink, this.o.inkMix);

      const host = (this.host = this.o.host || canvas.parentElement);
      host.addEventListener('pointermove', (e) => this.onMove(e));
      host.addEventListener('pointerleave', () => { this.hovT = 0; this.lastV = 9; });
      /* tapPulse: a touch anywhere near the ribbon sends one pulse through every strand (touch has no hover) */
      host.addEventListener('pointerdown', (e) => {
        if (!this.o.interactive || !this.o.tapPulse || e.pointerType === 'mouse' || e.target.closest('a, button, input, label, .wvt, .vsw')) return;
        const h = this.hit(e); if (h.over) this.spawn(h.s, 0, 1.5, 0);
      });
      host.addEventListener('click', (e) => {
        if (!this.o.interactive || !this.o.clickPulse || e.target.closest('a, button, input, label, .wvt')) return;
        const h = this.hit(e); this.spawn(h.s, 0, 1.7, 0);
      });
      this.loop = this.loop.bind(this);
      new IntersectionObserver((es) => es.forEach((e) => {
        this.vis = e.isIntersecting;
        if (this.vis && this.t0 == null) this.t0 = performance.now();
        if (this.vis && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
      })).observe(canvas);
      window.addEventListener('resize', () => this.render(performance.now(), true));
      this.last = performance.now();
      this.render(this.last, true);
    }
    u(n) { if (!(n in this.locs)) this.locs[n] = this.gl.getUniformLocation(this.prog, n); return this.locs[n]; }
    set(opts) { Object.assign(this.o, opts); }
    /* theme colours: dark grounds glow (A,B + derived deep shade), light grounds draw in ink */
    setColors(colors, background, ink, inkMix) {
      const c = (colors || []).map(rgb), bg = rgb(background);
      const light = this.o.mode === 'ink' || (this.o.mode !== 'glow' && lum(bg) > 0.5);
      this.light = light; this.bg = bg;
      if (!light) {
        this.A = c[1] || c[0]; this.B = c[2] || this.A; this.E = mixc(this.A, this.B, 0.5); this.Dk = c[0] ? mixc(c[0], [0, 0, 0], 0.15) : mixc(this.A, [0, 0, 0], 0.6);
      } else if (inkMix) {
        const k = rgb(ink || '#23262C'); this.A = k; this.B = c[0] || k; this.E = mixc(k, c[0] || k, 0.5); this.Dk = mixc(k, [0, 0, 0], 0.4);
      } else {
        this.A = c[0]; this.B = c[1] || c[0];
        this.E = c[2] && lum(c[2]) < 0.45 ? c[2] : mixc(this.A, this.B, 0.5);
        this.Dk = mixc(this.A, [0, 0, 0.06], 0.45);
      }
      this.Gl = light ? vividOKLCH(this.A, this.o.glowL, this.o.glowC) : mixc(this.B, [1, 1, 1], 0.4);
      /* transparent: an overlay over the page. Ink (light) clears to nothing; glow (dark) clears to black and screens onto the page */
      if (this.o.transparent) this.c.style.mixBlendMode = light ? '' : 'screen';
      if (this.prog) this.render(performance.now(), true);
    }
    /* the same centre line / turn the shader uses, for pointer hit-tests */
    geo() {
      const o = this.o, d = this.dyn, c = this.c;
      const K = (Math.PI * 2) / (1.9 * Math.max(0.2, o.waveLength));
      const ang = ((o.angle + d.angle) * Math.PI) / 180;
      const aspect = (c.clientWidth || 1) / Math.max(1, c.clientHeight || 1);
      return { K, A: o.amplitude * 0.55, TW: o.twist * Math.PI * 0.62, ang, cos: Math.cos(ang), sin: Math.sin(ang),
        px: (o.posXw != null ? o.posXw * aspect : o.posX) + d.posX, py: o.posY + d.posY, hw: o.ribbonWidth * 0.5, aspect };   /* posXw: offset as a fraction of the width */
    }
    hit(e) {
      const g = this.geo(), r = this.c.getBoundingClientRect(), t = this.drift;
      const x = (e.clientX - r.left - r.width / 2) / r.height - g.px, y = -(e.clientY - r.top - r.height / 2) / r.height - g.py;
      const s = x * g.cos + y * g.sin, ly = -x * g.sin + y * g.cos;
      const cl = g.A * (0.62 * Math.sin(s * g.K + t * 0.55) + 0.28 * Math.sin(s * g.K * 1.83 - t * 0.37 + 1.7) + 0.1 * Math.sin(s * g.K * 3.1 + t * 0.71 + 4.1));
      const dc = g.A * g.K * (0.62 * Math.cos(s * g.K + t * 0.55) + 0.5124 * Math.cos(s * g.K * 1.83 - t * 0.37 + 1.7) + 0.31 * Math.cos(s * g.K * 3.1 + t * 0.71 + 4.1));
      const lat = (ly - cl) / Math.sqrt(1 + dc * dc);
      const phi = s * g.TW + this.spinPh + 0.55 * Math.sin(s * g.K * 0.6 - t * 0.31), cp = Math.cos(phi);
      const span = g.hw * Math.max(Math.abs(cp), 0.12);
      return { s, over: Math.abs(lat) < span + this.o.hoverReach, v: clamp(lat / (2 * g.hw * (Math.abs(cp) < 0.12 ? 0.12 * Math.sign(cp || 1) : cp)), -0.5, 0.5) };
    }
    onMove(e) {
      if (!this.o.interactive) return;
      this.hovT = 1;
      if (!this.o.hoverPulses) return;
      const h = this.hit(e), now = performance.now();
      if (!h.over) { this.lastV = 9; return; }
      if (Math.abs(h.v - this.lastV) > 0.045 || now - this.lastSpawn > 220) {
        this.spawn(h.s, h.v, this.o.hoverStrength, 0.035); this.lastV = h.v; this.lastSpawn = now;
      }
    }
    spawn(s, v, str, w) {
      if (this.pulses.length >= NP) this.pulses.shift();
      this.pulses.push({ s, v, age: 0, str, w });
      if (this.vis && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
    }
    /* send a pulse through every strand from a horizontal position 0..1 (like the reference's ref.pulse) */
    pulse(x) { const g = this.geo(); const px = ((x == null ? 0.5 : x) - 0.5) * g.aspect - g.px; this.spawn(px * g.cos - g.py * g.sin, 0, 1.7, 0); }
    loop(now) {
      if (!this.vis || (window.LP && LP.reduced)) { this.running = false; this.render(now, true); return; }
      this.render(now); requestAnimationFrame(this.loop);
    }
    render(now, still) {
      const gl = this.gl; if (!gl || !this.prog) return;
      const o = this.o, d = this.dyn;
      const dt = still ? 0 : clamp((now - this.last) / 1000, 0, 0.1); this.last = now;
      const reduced = window.LP && LP.reduced;
      this.hov += (this.hovT - this.hov) * (1 - Math.exp(-dt * 5));
      const hScale = clamp(o.hoverGlowIntensity, 0, 100) / 100 * (o.hoverMul != null ? o.hoverMul : 1);
      const hb = (o.interactive ? this.hov : 0) * o.hoverBoost * hScale;
      const run = o.paused || reduced ? 0 : (o.speedMul != null ? o.speedMul : 1) * (1 + 0.55 * hb + d.boost);
      this.drift += dt * o.speed * run;
      this.spinPh += dt * o.spin * 1.4 * run;
      this.flow += dt * o.colorFlow * 6 * run;
      /* pulses keep running when paused */
      for (const p of this.pulses) p.age += dt;
      const g = this.geo();
      const len = 0.5 * Math.sqrt(g.aspect * g.aspect + 1) + Math.hypot(g.px, g.py) + g.A + 0.25;
      this.pulses = this.pulses.filter((p) => p.age * o.pulseSpeed < len * 2.2 && p.age < 6);
      /* intro: the ribbon opens from a single thread, then a pulse runs through it */
      let intro = 1;
      if (o.intro && !reduced && this.t0 != null && !document.documentElement.classList.contains('is-static')) {
        intro = easeOut(clamp((now - this.t0) / 1900, 0, 1));
        if (o.introPulse && !this._introPulsed && now - this.t0 > 700) { this._introPulsed = true; this.spawn(-len * 0.95, 0, 1.4, 0); }
      }
      const c = this.c, dpr = Math.min(window.devicePixelRatio || 1, o.dprCap) * clamp(o.quality, 0.25, 1);
      const bw = Math.max(1, Math.round((c.clientWidth || 1200) * dpr)), bh = Math.max(1, Math.round((c.clientHeight || 800) * dpr));
      if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
      gl.viewport(0, 0, bw, bh);
      if (o.transparent) gl.clearColor(0, 0, 0, this.light ? 0 : 1); else gl.clearColor(this.bg[0], this.bg[1], this.bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const wires = clamp(Math.round(o.wires * (o.densityMul != null ? o.densityMul : 1)), 4, MAXW);
      const lineW = clamp(o.lineWidth * (o.lineMul != null ? o.lineMul : 1), 0.3, 12) * dpr;
      const inten = o.intensity * (1 + (this.light ? 0 : 0.3) * hb) * (0.25 + 0.75 * intro);   /* light: hover tints (uHov), it doesn't add ink */
      /* light strands per wire scale down as the ribbon gets denser, so knots bloom instead of clipping to a slab */
      const dens = Math.sqrt(64 / wires);
      gl.uniform2f(this.u('uRes'), bw, bh);
      gl.uniform1f(this.u('uWires'), wires);
      gl.uniform1f(this.u('uLen'), len);
      gl.uniform1f(this.u('uDrift'), this.drift);
      gl.uniform1f(this.u('uSpin'), this.spinPh);
      gl.uniform1f(this.u('uAmp'), g.A);
      gl.uniform1f(this.u('uK'), g.K);
      gl.uniform1f(this.u('uTwist'), g.TW);
      gl.uniform1f(this.u('uCurl'), o.curl);
      gl.uniform1f(this.u('uHalfW'), g.hw * (0.06 + 0.94 * intro));
      gl.uniform1f(this.u('uDepth'), clamp(o.depth, 0, 1));
      gl.uniform2f(this.u('uPos'), g.px, g.py);
      gl.uniform2f(this.u('uDir'), g.cos, g.sin);
      gl.uniform1f(this.u('uStripes'), o.stripes);
      gl.uniform1f(this.u('uFlow'), this.flow);
      gl.uniform1f(this.u('uPulseSpeed'), o.pulseSpeed);
      this.pBuf.fill(0); this.wBuf.fill(0);
      this.pulses.forEach((p, i) => { this.pBuf.set([p.s, p.v, p.age, p.str], i * 4); this.wBuf[i] = p.w; });
      gl.uniform4fv(this.u('uP'), this.pBuf); gl.uniform1fv(this.u('uPw'), this.wBuf);
      gl.uniform3fv(this.u('uA'), this.A); gl.uniform3fv(this.u('uB'), this.B); gl.uniform3fv(this.u('uE'), this.E); gl.uniform3fv(this.u('uDk'), this.Dk);
      gl.uniform1f(this.u('uInk'), this.light ? 1 : 0);
      gl.uniform3fv(this.u('uGl'), this.Gl); gl.uniform1f(this.u('uHov'), this.light ? clamp(hb, 0, 1.5) : 0);
      gl.uniform1f(this.u('uPulseStr'), o.pulseStrength * (this.light ? 1.1 : 1) * (0.5 + 0.5 * Math.min(1, hScale + 0.4)));
      if (this.light) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFunc(gl.ONE, gl.ONE);
      const glow = clamp(o.glow, 0, 3) * (this.light ? o.lightGlow : 1);
      /* haze pass: every 4th strand, wide soft halo */
      const stride = 4, hn = Math.ceil(wires / stride);
      gl.uniform1f(this.u('uIdxMul'), stride); gl.uniform1f(this.u('uIdxOff'), Math.floor(stride / 2) - 0.5 * ((wires - 1) % stride === 0 ? 0 : 0));
      gl.uniform1f(this.u('uLineW'), lineW);
      gl.uniform1f(this.u('uPad'), (10 + 30 * clamp(o.glow, 0, 3)) * dpr);
      gl.uniform1f(this.u('uHaze'), 1);
      gl.uniform1f(this.u('uGlow'), glow * (this.light ? 0.05 : 0.1) * inten * (24 / hn));   /* total haze independent of strand count */
      gl.uniform1f(this.u('uCoreA'), 0);
      if (glow > 0.001) gl.drawArrays(gl.TRIANGLE_STRIP, 0, Math.min(hn, MAXW) * PER);
      /* core pass: every strand, crisp line + a tight glow */
      gl.uniform1f(this.u('uIdxMul'), 1); gl.uniform1f(this.u('uIdxOff'), 0);
      gl.uniform1f(this.u('uPad'), (1.5 + 3 * clamp(o.glow, 0, 3)) * dpr);
      gl.uniform1f(this.u('uHaze'), 0);
      gl.uniform1f(this.u('uGlow'), glow * 0.18 * inten * dens);
      gl.uniform1f(this.u('uCoreA'), (this.light ? o.lightCore : 0.95) * inten * (this.light ? 1 : dens));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, wires * PER);
    }
  }
  window.InterferenceRibbons = InterferenceRibbons;
})();
