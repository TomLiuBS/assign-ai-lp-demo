/* Laser beam FV (WebGL). A red beam falls from the top of the FV onto the top edge of the
   product card, splashes along it, pours over its corners and lifts a red fog.
   Energy pulses travel down the beam; each impact calls opts.onImpact(n).
   Pointer: the beam leans toward the cursor, the fog drifts with it.
   Original shader (inspired by the "laser flow" idea, not copied).
   Credit: visual reference — "Laser Flow" by React Bits (https://reactbits.dev, © David Haz).
   No React Bits source code is used here. See THIRD_PARTY_NOTICES.md. */
(function () {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 uRes; uniform float uDpr; uniform float uTime;
uniform vec2 uHit; uniform float uHalfW; uniform float uPulseY; uniform float uImpact;
uniform float uGrow; uniform vec2 uMouse; uniform float uLight; uniform float uCardX;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+vec2(1.,1.));
  return mix(mix(a,b,u.x), mix(c,d,u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; mat2 m=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<4;i++){ v+=a*noise(p); p=m*p; a*=.5; } return v; }

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 res = uRes / uDpr;
  float t = uTime;
  float dx = px.x - uHit.x;
  float y = px.y;
  float H = uHit.y;
  float k = clamp(y / H, 0., 1.);
  float above = 1. - smoothstep(H - 1., H + 1., y);
  float grown = 1. - smoothstep(uGrow*H - 40., uGrow*H, y);

  float wav = (noise(vec2(y*.006, t*.7)) - .5) * 4. * k;
  float bx = dx - wav;
  float wc = mix(.7, 1.8, k);
  float core = exp(-bx*bx/(wc*wc));
  float wg = mix(4., 14., k);
  float glow = exp(-bx*bx/(wg*wg));
  float hw = mix(26., 80., k);
  float halo = 1./(1. + (bx*bx)/(hw*hw));
  float flow = abs(bx) < 240. && above > 0. ? fbm(vec2(bx*.045, y*.010 - t*2.4)) : .5;
  float topFade = smoothstep(0., .22, k);
  float beam = (core*1.5 + glow*.55*(.55 + .9*flow) + halo*.16*(.4 + flow)) * topFade * above * grown;

  float pk = exp(-pow((y - uPulseY)/38., 2.)) * (glow*1.5 + core*1.2 + halo*.3) * above;

  float dy = y - H;
  float sp = smoothstep(.85, 1., uGrow);
  float edge = dy < 0. ? exp(-dy*dy/1400.) : exp(-dy*dy/9.);
  float spread = exp(-abs(dx)/(uHalfW*.5));
  float flare = edge*spread*(.9 + uImpact*1.6);
  float hot = exp(-dy*dy/2.) * exp(-abs(dx)/(uHalfW*.9)) * 1.2;
  float dxc = px.x - uCardX;
  float cd = abs(abs(dxc) - uHalfW);
  float pour = exp(-cd*cd/30.) * step(0., dy) * exp(-dy/110.) * .55 * (1. + uImpact) * step(abs(dxc), uHalfW + 12.);

  float up = H - y;
  float fogMask = exp(-pow(dx/(uHalfW*1.05), 2.)) * smoothstep(-6., 30., up) * exp(-max(up,0.)/230.);
  float fog = 0.;
  if (fogMask * above > .004) {
    vec2 fp = vec2(dx*.0065 - uMouse.x*.25, up*.009);
    float fn = fbm(fp*1.7 + vec2(t*.04, -t*.22));
    fog = fn*fn*1.8 * fogMask * (.8 + uImpact*.9) * above;
  }

  float bfm = exp(-abs(bx)/(70. + 90.*k)) * above * k * grown;
  float beamFog = 0.;
  if (bfm > .004) { float bf = fbm(vec2(bx*.012 + uMouse.x*.1, y*.005 - t*.35)); beamFog = bf*bf * bfm * .7; }

  float I = beam + pk + (flare + hot + pour)*sp + fog*sp + beamFog;
  float amb = exp(-length(vec2(dx, dy*1.6))/520.) * .25 * sp;

  vec3 col;
  if (uLight < .5) {
    vec3 bg = mix(vec3(.048,.051,.058), vec3(.012,.013,.016), clamp(px.y/res.y,0.,1.));
    bg += vec3(.30,.0,.02)*amb*.35;
    vec3 c = vec3(.55,.0,.04)*smoothstep(0.,.5,I) + vec3(1.,.13,.14)*smoothstep(.2,1.3,I)*.9 + vec3(1.,.88,.86)*smoothstep(1.1,2.8,I);
    col = 1. - exp(-(bg + c)*1.25);
  } else {
    vec3 bg = mix(vec3(.985,.988,.992), vec3(.918,.933,.952), clamp(px.y/res.y,0.,1.));
    bg = mix(bg, vec3(1.,.94,.94), amb*.55);
    col = mix(bg, vec3(1.,.82,.83), smoothstep(0.,1.,I)*.62);
    col = mix(col, vec3(.90,.05,.09), smoothstep(.55,1.7,I));
    col = mix(col, vec3(.62,0.,.04), smoothstep(1.5,3.2,I)*.7);
  }
  gl_FragColor = vec4(col, 1.);
}`;

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);

  class Laser {
    constructor(section, canvas, card, opts) {
      this.sec = section; this.c = canvas; this.card = card;
      this.o = Object.assign({ light: false, period: 4.6, onImpact: null }, opts);
      const gl = (this.gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false }));
      if (!gl) { section.classList.add('no-gl'); return; }
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      ['uRes', 'uDpr', 'uTime', 'uHit', 'uHalfW', 'uPulseY', 'uImpact', 'uGrow', 'uMouse', 'uLight', 'uCardX'].forEach((n) => { this.u[n] = gl.getUniformLocation(pr, n); });
      this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
      section.addEventListener('pointermove', (e) => {
        const r = section.getBoundingClientRect();
        this.mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2; this.mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      });
      section.addEventListener('pointerleave', () => { this.mouse.tx = 0; this.mouse.ty = 0; });
      this.t0 = performance.now(); this.last = this.t0; this.lastImpact = -1;
      this.core = document.createElement('i'); this.core.className = 'fv__beam'; canvas.after(this.core);
      this.loop = this.loop.bind(this);
      window.addEventListener('resize', () => this.resize());
      this.resize();
      new IntersectionObserver((es) => es.forEach((e) => { this.vis = e.isIntersecting; if (this.vis && !this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); } })).observe(section);
      this.frame(performance.now());
    }
    resize() {
      const r = this.sec.getBoundingClientRect();
      this.dpr = this.o.scale || 0.5;   // fog is soft: render at half res, the crisp core is a CSS line
      this.W = r.width; this.H = r.height;
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      this.gl.viewport(0, 0, this.c.width, this.c.height);
    }
    loop(now) {
      if (!this.vis || (window.LP && LP.reduced)) { this.running = false; this.frame(now); return; }
      this.frame(now);
      requestAnimationFrame(this.loop);
    }
    frame(now) {
      const gl = this.gl, u = this.u, o = this.o;
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const T = window.LP && LP.reduced ? 3.1 : (now - this.t0) / 1000;
      const s = this.sec.getBoundingClientRect(), c = this.card.getBoundingClientRect();
      const scale = c.width / (this.card.offsetWidth || c.width);
      const hx = c.left - s.left + c.width / 2, hy = c.top - s.top, hw = c.width / 2;
      this.mouse.x += (this.mouse.tx - this.mouse.x) * Math.min(1, dt * 2.5);
      this.mouse.y += (this.mouse.ty - this.mouse.y) * Math.min(1, dt * 2.5);
      const grow = easeOut(clamp01((T - 0.35) / 1.3));
      const off = this.mouse.x * hw * 0.2;
      let py = -1e4, imp = 0;
      const start = 2.4, P = o.period, travel = 0.85;
      if (T > 1.62 && !this.introFired) { this.introFired = true; o.onImpact && o.onImpact(-1); }
      if (T > 1.62) imp = Math.exp(-(T - 1.62) * 2.2);
      if (T > start && !(window.LP && LP.reduced)) {
        const tt = T - start, n = Math.floor(tt / P), p = tt - n * P;
        if (p < travel) { const q = p / travel; py = -80 + (hy + 80) * q * q; }
        else {
          imp = Math.max(imp, Math.exp(-(p - travel) * 2.6));
          if (n !== this.lastImpact) { this.lastImpact = n; o.onImpact && o.onImpact(n); }
        }
      }
      gl.uniform2f(u.uRes, this.c.width, this.c.height);
      gl.uniform1f(u.uDpr, this.dpr);
      gl.uniform1f(u.uTime, T);
      gl.uniform2f(u.uHit, hx + off, hy);
      gl.uniform1f(u.uHalfW, hw);
      gl.uniform1f(u.uPulseY, py);
      gl.uniform1f(u.uImpact, imp);
      gl.uniform1f(u.uGrow, grow);
      gl.uniform2f(u.uMouse, this.mouse.x, this.mouse.y);
      gl.uniform1f(u.uLight, o.light ? 1 : 0);
      gl.uniform1f(u.uCardX, hx);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.core.style.transform = `translateX(${(hx + off - 1).toFixed(1)}px)`;
      this.core.style.height = (hy * grow).toFixed(1) + 'px';
      this.core.style.setProperty('--pk', py > -1e3 ? ((py / Math.max(1, hy)) * 100).toFixed(1) + '%' : '-20%');
      this.card.style.setProperty('--bx', ((off + hw) / scale).toFixed(1) + 'px');
      this.card.style.setProperty('--imp', (imp * clamp01((T - 1.5) * 4)).toFixed(3));
    }
  }
  window.Laser = Laser;
})();
