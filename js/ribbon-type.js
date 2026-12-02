/* Ribbon Type — an original vanilla-WebGL take on "text printed on satin ribbons that twist and
   wave through 3D space". Credit: visual reference — "Ribbon Type" by React Bits Pro
   (https://pro.reactbits.dev, © David Haz). No React Bits source code is used here; see THIRD_PARTY_NOTICES.md.

   Each ribbon is a strip mesh in a perspective camera. Its centre line waves (amplitude / frequency),
   swings toward and away from you (depth), and the strip rocks around its own length (twist).
   Clicks, auto-twists and the intro send a full 360° turn rolling along the ribbon.
   Shading: diffuse + satin sheen + rim light; the back of the ribbon shows a darker face with the
   print faintly through it. Text is drawn once into a mask texture (any page font, JP or EN) and
   coloured in the shader, so theme changes are only uniform updates.

   new RibbonType(canvas, { ribbons: [{ text: [...segments], ribbon: css colour, color: css colour }], ... })
   segments: 'string' | { t, font: 'en'|'jp', w: weight, a: alpha } | { slash: true }   */
(function () {
  const SEG = 420, NT = 6;
  const VS = `
precision highp float;
attribute float a_u; attribute float a_v;
uniform vec2 uSize; uniform float uLen; uniform float uAmp; uniform float uK; uniform float uDepth;
uniform float uFlow; uniform float uPhase; uniform float uOffY; uniform float uWidth;
uniform float uTwist; uniform float uTwistPh; uniform float uTilt; uniform float uD;
uniform vec4 uTw[${NT}]; uniform float uTwSpeed; uniform float uTwSpan;
uniform float uScroll; uniform float uRepeat;
varying vec2 vUV; varying vec3 vN; varying vec3 vPos; varying float vEdge;
vec3 center(float x) {
  float y = uAmp * sin(x * uK + uFlow + uPhase) + uOffY;
  float z = uDepth * sin(x * uK * 0.55 + uFlow * 0.8 + uPhase * 1.7);
  return vec3(x, y, z);
}
float twist(float x) {
  float a = 6.2831853 * uTwist * sin(x * uK * 0.7 - uTwistPh + uPhase);
  for (int i = 0; i < ${NT}; i++) {
    vec4 t = uTw[i];
    if (t.w <= 0.0) continue;
    float f = abs(x - t.x) + uTwSpan * 1.5 - t.y * uTwSpeed;
    a += 6.2831853 * t.z * (1.0 - smoothstep(-uTwSpan, uTwSpan, f)) * t.w;
  }
  return a;
}
void main() {
  float x = (a_u * 2.0 - 1.0) * uLen;
  vec3 C = center(x), C2 = center(x + 1.0);
  vec3 T = normalize(C2 - C);
  vec3 W0 = normalize(cross(vec3(0.0, 0.0, 1.0), T));
  vec3 N0 = cross(T, W0);
  float th = twist(x), c = cos(th), s = sin(th);
  vec3 W = W0 * c + N0 * s;
  vec3 N = -W0 * s + N0 * c;
  vec3 P = C + W * (a_v * uWidth);
  float ct = cos(uTilt), st = sin(uTilt);
  P = vec3(P.x, P.y * ct - P.z * st, P.y * st + P.z * ct);
  N = vec3(N.x, N.y * ct - N.z * st, N.y * st + N.z * ct);
  vPos = P; vN = N; vEdge = a_v;
  float w = uD - P.z;
  gl_Position = vec4(P.x * uD / (uSize.x * 0.5), P.y * uD / (uSize.y * 0.5), (-P.z / 4000.0) * w, w);
  vUV = vec2((x + uScroll) / uRepeat, a_v + 0.5);
}`;
  const FS = `
precision highp float;
uniform sampler2D uTex; uniform vec3 uRib; uniform vec3 uTxt; uniform float uShade; uniform float uSheen;
uniform float uAlpha; uniform float uD; uniform vec3 uL; uniform float uLight;
varying vec2 vUV; varying vec3 vN; varying vec3 vPos; varying float vEdge;
void main() {
  vec3 V = normalize(vec3(0.0, 0.0, uD) - vPos);
  vec3 N = normalize(vN);
  float facing = dot(N, V);
  vec3 Nf = facing >= 0.0 ? N : -N;
  float m = texture2D(uTex, vec2(fract(vUV.x), 1.0 - vUV.y)).a;
  vec3 back = uRib * (uLight > 0.5 ? 0.78 : 0.62);
  vec3 base = facing >= 0.0 ? mix(uRib, uTxt, m) : mix(back, uTxt, m * 0.1);
  float dif = max(dot(Nf, uL), 0.0);
  float lit = mix(1.0, uLight > 0.5 ? 0.76 + 0.34 * dif : 0.58 + 0.55 * dif, uShade);   /* light pages: shallower shadows, no grey cast */
  vec3 H = normalize(uL + V);
  float nh = max(dot(Nf, H), 0.0);
  float spec = pow(nh, 46.0) * 0.5 + pow(nh, 7.0) * 0.1;
  float rim = pow(1.0 - abs(facing), 3.0);
  vec3 col = base * lit + vec3(1.0) * (spec + rim * 0.3) * uSheen;
  col *= 0.95 + 0.05 * (1.0 - pow(abs(vEdge) * 2.0, 6.0));
  gl_FragColor = vec4(col * uAlpha, uAlpha);
}`;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  /* resolve any CSS colour (var(), color-mix(), hex …) against an element → [r,g,b] 0..1 */
  function cssRGB(el, value) {
    const p = document.createElement('i'); p.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;color:' + value;
    el.appendChild(p); const c = getComputedStyle(p).color; p.remove();
    const m = c.match(/[\d.]+/g) || [0, 0, 0];
    if (/^color\(srgb/.test(c)) return [+m[0], +m[1], +m[2]];
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  }

  class RibbonType {
    constructor(canvas, opts) {
      this.c = canvas;
      this.o = Object.assign({
        ribbons: [], gap: 120, ribbonWidth: 76, textScale: 0.5, letterSpacing: 0.06,
        amplitude: 70, frequency: 1.1, depth: 120, twist: 0.12, twistSpeed: 0.12, speed: 90, flow: 0.35,
        tilt: -6, perspective: 32, shading: 0.6, sheen: 0.4, hoverSpeed: 0.3, draggable: true, clickTwist: true,
        autoTwist: 0, intro: true, paused: false, offsetY: 0, fontEN: '', fontJP: '', dprCap: 2, host: null
      }, opts);
      this.t = 0; this.scroll = 0; this.vel = 0; this.hov = 0; this.hovT = 0; this.alpha = this.o.intro ? 0 : 1;
      this.tw = []; this.nextAuto = 0; this.t0 = null; this.dirty = true;
      const gl = (this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true }));
      if (!gl) { this.fallback = true; canvas.classList.add('no-gl'); this.ready().then(() => this.draw2D()); window.addEventListener('resize', () => this.draw2D()); return; }
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('RibbonType shader:', gl.getShaderInfoLog(s)); return null; } return s; };
      const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
      if (!vs || !fs) return;
      const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error('RibbonType link:', gl.getProgramInfoLog(prog)); return; }
      gl.useProgram(prog); this.prog = prog; this.locs = {};
      const data = new Float32Array((SEG + 1) * 4); let k = 0;
      for (let j = 0; j <= SEG; j++) { data[k++] = j / SEG; data[k++] = -0.5; data[k++] = j / SEG; data[k++] = 0.5; }
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const lu = gl.getAttribLocation(prog, 'a_u'), lv = gl.getAttribLocation(prog, 'a_v');
      gl.enableVertexAttribArray(lu); gl.vertexAttribPointer(lu, 1, gl.FLOAT, false, 8, 0);
      gl.enableVertexAttribArray(lv); gl.vertexAttribPointer(lv, 1, gl.FLOAT, false, 8, 4);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.twBuf = new Float32Array(NT * 4);
      this.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      this.bind();
      this.loop = this.loop.bind(this);
      this.ready().then(() => {
        this.buildTextures(); this.setColors();
        new IntersectionObserver((es) => es.forEach((e) => {
          this.vis = e.isIntersecting;
          if (this.vis && this.t0 == null) this.startIntro();
          if (this.vis && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
        }), { rootMargin: '80px' }).observe(canvas);
        this.render(performance.now(), true);
      });
      window.addEventListener('resize', () => { this.buildTextures(); this.render(performance.now(), true); });
    }
    ready() { const f = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(); return Promise.race([f, new Promise((r) => setTimeout(r, 1500))]).then(() => new Promise((r) => setTimeout(r, 30))); }
    u(n) { if (!(n in this.locs)) this.locs[n] = this.gl.getUniformLocation(this.prog, n); return this.locs[n]; }
    reduced() { return (window.LP && LP.reduced) || document.documentElement.classList.contains('is-static'); }
    width() { return typeof this.o.ribbonWidth === 'function' ? this.o.ribbonWidth() : this.o.ribbonWidth; }
    fonts() {
      const cs = getComputedStyle(this.c);
      return { en: this.o.fontEN || cs.getPropertyValue('--ff-en').trim() || 'Heebo, sans-serif', jp: this.o.fontJP || cs.getPropertyValue('--ff-jp').trim() || cs.fontFamily };
    }
    /* lay one repeat of the ribbon's text out on a 2D context (measure when draw=false) */
    layout(ctx, segs, fs, draw, x0, cy) {
      const F = this.fonts(); let x = x0 || 0;
      const ls = this.o.letterSpacing * fs;
      segs.forEach((sg) => {
        if (typeof sg === 'string') sg = { t: sg };
        if (sg.slash) {
          const w = fs * 0.2, h = fs * 0.62, sk = h * Math.tan(21 * Math.PI / 180);
          if (draw) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x + fs * 0.5 + sk, cy - h / 2); ctx.lineTo(x + fs * 0.5 + sk + w, cy - h / 2); ctx.lineTo(x + fs * 0.5 + w, cy + h / 2); ctx.lineTo(x + fs * 0.5, cy + h / 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
          x += fs * 1.0 + sk + w; return;
        }
        const jp = sg.font ? sg.font === 'jp' : /[^\x00-\x7F×·]/.test(sg.t);
        ctx.font = `${sg.w || 700} ${fs * (jp ? 1 : 0.92)}px ${jp ? F.jp : F.en}`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = ls.toFixed(1) + 'px';
        if (draw) { ctx.globalAlpha = sg.a != null ? sg.a : 1; ctx.fillText(sg.t, x, cy); ctx.globalAlpha = 1; }
        x += ctx.measureText(sg.t).width;
      });
      return x - (x0 || 0);
    }
    buildTextures() {
      if (!this.gl || !this.prog) return;
      const gl = this.gl, H = 192, fs = this.o.textScale * H * 1.28;
      this.ribs = (this.ribs || []);
      this.o.ribbons.forEach((r, i) => {
        const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
        let w = Math.ceil(this.layout(ctx, r.text, fs, false) + fs * 0.4);
        w = Math.min(w, this.maxTex);
        cv.width = w; cv.height = H;
        ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
        this.layout(ctx, r.text, fs, true, fs * 0.2, H * 0.53);
        const R = this.ribs[i] || (this.ribs[i] = { tex: gl.createTexture() });
        gl.bindTexture(gl.TEXTURE_2D, R.tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        R.texW = w; R.texH = H;
      });
    }
    /* colours come from CSS (theme tokens); call again after a theme change */
    setColors() {
      const el = this.o.host || this.c.parentElement;
      this.cols = this.o.ribbons.map((r) => ({ rib: cssRGB(el, r.ribbon), txt: cssRGB(el, r.color) }));
      const bg = cssRGB(el, 'var(--bg)'); this.lightBg = 0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2] > 0.5;
      if (this.fallback) this.draw2D(); else this.render(performance.now(), true);
    }
    bind() {
      const host = this.o.host || this.c;
      let down = null;
      host.addEventListener('pointerenter', () => { this.hovT = 1; this.kick(); });
      host.addEventListener('pointerleave', () => { this.hovT = 0; });
      host.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        down = { x: e.clientX, y: e.clientY, lx: e.clientX, lt: performance.now(), moved: false, id: e.pointerId };
      });
      host.addEventListener('pointermove', (e) => {
        if (!down || e.pointerId !== down.id || !this.o.draggable) return;
        const dx = e.clientX - down.lx, now = performance.now();
        if (!down.moved && Math.abs(e.clientX - down.x) > 6 && Math.abs(e.clientX - down.x) > Math.abs(e.clientY - down.y)) { down.moved = true; try { host.setPointerCapture(e.pointerId); } catch (er) {} host.classList.add('is-drag'); }
        if (down.moved) { this.scroll -= dx; this.vel = -dx / Math.max(1, now - down.lt) * 1000 * 0.9 + this.vel * 0.1; this.kick(); }
        down.lx = e.clientX; down.lt = now;
      });
      const up = (e) => {
        if (!down) return;
        if (!down.moved && this.o.clickTwist && e.type === 'pointerup') this.clickAt(e);
        if (!down.moved) this.vel = 0;
        host.classList.remove('is-drag'); down = null;
      };
      host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
    }
    /* twist the ribbon nearest the pointer, rolling outward from that point */
    clickAt(e) {
      const r = this.c.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.height / 2 - (e.clientY - r.top);
      let best = 0, bd = 1e9;
      this.o.ribbons.forEach((rb, i) => { const g = this.geo(i); const cy = g.amp * Math.sin(x * g.k + this.flowPh() + g.ph) + g.off; const d = Math.abs(cy - y); if (d < bd) { bd = d; best = i; } });
      this.twistAt(best, x, 1);
    }
    twistAt(i, x, dir) { if (this.tw.length >= NT) this.tw.shift(); this.tw.push({ i, x, age: 0, dir: dir || 1 }); this.kick(); }
    /* public: twist(position 0..1 along the first ribbon) and replay() */
    twist(p) { const W = this.c.clientWidth; this.twistAt(0, ((p == null ? 0.5 : p) - 0.5) * W, 1); }
    replay() { this.startIntro(); }
    startIntro() {
      this.t0 = performance.now();
      if (!this.o.intro || this.reduced()) { this.alpha = 1; return; }
      this.alpha = 0; this._intro = [0, 1];
    }
    kick() { if (this.vis && !this.running && !this.fallback) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); } }
    flowPh() { return this.t * this.o.flow; }
    geo(i) {
      const n = this.o.ribbons.length, W = this.c.clientWidth || 1200;
      return { amp: this.o.amplitude, k: (Math.PI * 2 * this.o.frequency) / W, ph: i * 2.1, off: (i - (n - 1) / 2) * -this.o.gap + this.o.offsetY };
    }
    loop(now) {
      if (!this.vis) { this.running = false; return; }
      this.render(now);
      if (this.reduced() && !this.tw.length && Math.abs(this.vel) < 1) { this.running = false; return; }
      requestAnimationFrame(this.loop);
    }
    render(now, still) {
      const gl = this.gl; if (!gl || !this.prog || !this.ribs || !this.cols) return;
      const o = this.o, red = this.reduced();
      const dt = still ? 0 : clamp((now - (this.last || now)) / 1000, 0, 0.1); this.last = now;
      this.hov += (this.hovT - this.hov) * (1 - Math.exp(-dt * 4));
      const run = o.paused || red ? 0 : 1;
      const spMul = 1 - (1 - o.hoverSpeed) * this.hov;
      this.t += dt * run * (1 - 0.5 * this.hov);
      this.scroll += dt * (o.speed * spMul * run + this.vel);
      this.vel *= Math.exp(-dt * 2.6); if (Math.abs(this.vel) < 0.5) this.vel = 0;
      /* intro: fade in while a twist rolls along each ribbon */
      if (this._intro && this.t0 != null) {
        const e = (now - this.t0) / 1000;
        this.alpha = easeOut(clamp(e / 1.1, 0, 1));
        const W = this.c.clientWidth || 1200;
        if (this._intro[0] === 0 && e > 0.15) { this._intro[0] = 1; this.twistAt(0, -W * 0.55, 1); }
        if (this._intro[1] === 1 && e > 0.55 && o.ribbons.length > 1) { this._intro[1] = 2; this.twistAt(1, W * 0.55, -1); }
        if (e > 1.2) this._intro = null;
      } else if (this.t0 == null) this.alpha = o.intro && !red ? 0 : 1;
      if (o.autoTwist > 0 && !red && run) {
        this.nextAuto -= dt;
        if (this.nextAuto <= 0) { this.nextAuto = o.autoTwist; const W = this.c.clientWidth || 1200; this.twistAt(Math.floor(Math.random() * o.ribbons.length), (Math.random() - 0.5) * W * 0.8, 1); }
      }
      const twSpeed = 520, span = 150;
      this.tw.forEach((t) => (t.age += dt));
      const Wc = this.c.clientWidth || 1200;
      this.tw = this.tw.filter((t) => t.age * twSpeed < Wc * 1.6 + span * 4);
      const c = this.c, dpr = Math.min(window.devicePixelRatio || 1, o.dprCap);
      const W = Math.max(1, c.clientWidth), H = Math.max(1, c.clientHeight);
      const bw = Math.round(W * dpr), bh = Math.round(H * dpr);
      if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
      gl.viewport(0, 0, bw, bh);
      gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const D = (H / 2) / Math.tan((o.perspective * Math.PI) / 360);
      const rw = this.width();
      gl.uniform2f(this.u('uSize'), W, H);
      gl.uniform1f(this.u('uLen'), W * 0.5 + 260);
      gl.uniform1f(this.u('uAmp'), o.amplitude);
      gl.uniform1f(this.u('uK'), (Math.PI * 2 * o.frequency) / W);
      gl.uniform1f(this.u('uDepth'), o.depth);
      gl.uniform1f(this.u('uFlow'), this.flowPh());
      gl.uniform1f(this.u('uTwist'), o.twist);
      gl.uniform1f(this.u('uTwistPh'), this.t * o.twistSpeed * 6.2832);
      gl.uniform1f(this.u('uTilt'), (o.tilt * Math.PI) / 180);
      gl.uniform1f(this.u('uD'), D);
      gl.uniform1f(this.u('uTwSpeed'), twSpeed);
      gl.uniform1f(this.u('uTwSpan'), span);
      gl.uniform1f(this.u('uWidth'), rw);
      gl.uniform1f(this.u('uShade'), o.shading);
      gl.uniform1f(this.u('uSheen'), o.sheen * (this.lightBg ? 0.8 : 1));
      gl.uniform1f(this.u('uLight'), this.lightBg ? 1 : 0);
      gl.uniform1f(this.u('uAlpha'), this.alpha);
      const L = [-0.35, 0.55, 1], ll = Math.hypot(...L); gl.uniform3f(this.u('uL'), L[0] / ll, L[1] / ll, L[2] / ll);
      o.ribbons.forEach((r, i) => {
        const R = this.ribs[i], col = this.cols[i], g = this.geo(i); if (!R) return;
        const dir = r.dir != null ? r.dir : (i % 2 ? -1 : 1);
        this.twBuf.fill(0);
        let n = 0; this.tw.forEach((t) => { if (t.i === i && n < NT) { this.twBuf.set([t.x, t.age, t.dir, 1], n * 4); n++; } });
        gl.uniform4fv(this.u('uTw'), this.twBuf);
        gl.uniform1f(this.u('uPhase'), g.ph);
        gl.uniform1f(this.u('uOffY'), g.off);
        gl.uniform1f(this.u('uScroll'), this.scroll * dir + i * 333);
        gl.uniform1f(this.u('uRepeat'), R.texW * (rw / R.texH));
        gl.uniform3fv(this.u('uRib'), col.rib); gl.uniform3fv(this.u('uTxt'), col.txt);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.uniform1i(this.u('uTex'), 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2);
      });
    }
    /* no-WebGL fallback (headless captures): flat waving bands with the text set along them */
    draw2D() {
      const c = this.c, o = this.o, ctx = c.getContext('2d'); if (!ctx || !this.o.ribbons.length) return;
      if (!this.cols) { const el = o.host || c.parentElement; this.cols = o.ribbons.map((r) => ({ rib: cssRGB(el, r.ribbon), txt: cssRGB(el, r.color) })); }
      const W = c.clientWidth || 1200, H = c.clientHeight || 340, dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const rgb = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join(',')})`;
      const rw = this.width(), fs = rw * o.textScale * 1.28 * 0.75;
      o.ribbons.slice().reverse().forEach((r, ri) => {
        const i = o.ribbons.length - 1 - ri, g = this.geo(i), col = this.cols[i];
        const yAt = (x) => H / 2 - (g.amp * Math.sin((x - W / 2) * g.k + g.ph) + g.off);
        ctx.beginPath();
        for (let x = -10; x <= W + 10; x += 8) ctx.lineTo(x, yAt(x) - rw / 2);
        for (let x = W + 10; x >= -10; x -= 8) ctx.lineTo(x, yAt(x) + rw / 2);
        ctx.closePath(); ctx.fillStyle = rgb(col.rib); ctx.fill();
        /* text along the centre line, glyph by glyph */
        ctx.fillStyle = rgb(col.txt); ctx.textBaseline = 'middle';
        const tmp = document.createElement('canvas').getContext('2d');
        const glyphs = []; const F = this.fonts();
        r.text.forEach((sg) => { if (typeof sg === 'string') sg = { t: sg }; if (sg.slash) { glyphs.push({ t: '/', f: `300 ${fs}px ${F.en}`, a: 0.5 }); return; }
          const jp = sg.font ? sg.font === 'jp' : /[^\x00-\x7F×·]/.test(sg.t);
          [...sg.t].forEach((ch) => glyphs.push({ t: ch, f: `${sg.w || 700} ${fs * (jp ? 1 : 0.92)}px ${jp ? F.jp : F.en}`, a: sg.a != null ? sg.a : 1 })); });
        glyphs.forEach((gq) => { tmp.font = gq.f; gq.w = tmp.measureText(gq.t).width + o.letterSpacing * fs; });
        let x = 12 + i * 90;
        while (x < W + 40) {
          for (const gq of glyphs) {
            const xm = x + gq.w / 2, a = Math.atan2(yAt(xm + 1) - yAt(xm - 1), 2);
            ctx.save(); ctx.translate(xm, yAt(xm)); ctx.rotate(a); ctx.font = gq.f; ctx.globalAlpha = gq.a; ctx.textAlign = 'center'; ctx.fillText(gq.t, 0, fs * 0.04); ctx.restore();
            x += gq.w; if (x > W + 40) break;
          }
          x += fs * 0.6;
        }
      });
    }
  }
  window.RibbonType = RibbonType;
})();
