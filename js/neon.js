/* Neon border: a light segment with a bright head and a fading tail chases a path
   (エースくん = the ASSIGN "A", or a rounded rect), with layered bloom.
   Canvas 2D: dashed strokes in several layers that all end at the head, each with its own blur.
   Original implementation (inspired by the "neon border" idea, not copied). */
(function () {
  const A_D = 'M26.8276 11.3988L42.2502 51.3795H30.8277L21.133 26.2047L11.4066 51.3795H0L15.421 11.3988V0H26.8276V11.3988Z';
  const A_W = 42.2502, A_H = 51.3795;
  let A_LEN = 0;
  function aLen() {
    if (A_LEN) return A_LEN;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', A_D); s.appendChild(p); document.body.appendChild(s);
    A_LEN = p.getTotalLength(); s.remove();
    return A_LEN;
  }
  const rrect = (w, h, r) => `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

  const DARK = [
    { len: 1.0, w: 8, blur: 38, c: [215, 12, 24], a: 0.5 },
    { len: 0.74, w: 4.5, blur: 18, c: [255, 44, 44], a: 0.85 },
    { len: 0.46, w: 2.4, blur: 7, c: [255, 120, 120], a: 1 },
    { len: 0.28, w: 1.4, blur: 2, c: [255, 238, 238], a: 1 }
  ];
  const LIGHT = [
    { len: 1.0, w: 7, blur: 26, c: [255, 96, 100], a: 0.32 },
    { len: 0.72, w: 3.4, blur: 10, c: [232, 22, 32], a: 0.7 },
    { len: 0.44, w: 2, blur: 3, c: [205, 8, 20], a: 1 },
    { len: 0.26, w: 1.3, blur: 0, c: [150, 0, 10], a: 1 }
  ];

  class Neon {
    constructor(canvas, opts) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ shape: 'a', radius: 18, inset: 0, segs: 2, size: 0.5, speed: 0.06, light: false,
        base: 0.1, glow: 1, fit: 0.9, dx: 0, dy: 0, always: true, fill: null, host: null }, opts);
      this.t = this.o.t0 || 0; this.boost = 0; this.boostT = 0; this.flash = 0;
      this.vis = this.o.always ? 1 : 0; this.visT = this.vis;
      this.loop = this.loop.bind(this);
      window.addEventListener('resize', () => this.layout());
      this.layout();
      const host = this.o.host;
      if (host) {
        host.addEventListener('pointerenter', () => { this.boostT = 1; if (!this.o.always) this.visT = 1; this.start(); });
        host.addEventListener('pointerleave', () => { this.boostT = 0; if (!this.o.always) this.visT = 0; });
        if (this.o.clickFlash) host.addEventListener('click', () => { this.flash = 1; });
      }
      new IntersectionObserver((es) => es.forEach((e) => { this.inView = e.isIntersecting; if (this.inView) this.start(); })).observe(canvas);
      this.draw();
    }
    layout() {
      const r = this.c.getBoundingClientRect(), o = this.o;
      this.W = r.width; this.H = r.height; this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      if (o.shape === 'a') {
        this.len = aLen();
        const sc = Math.min((this.W * o.fit) / A_W, (this.H * o.fit) / A_H);
        this.sc = sc; this.ox = (this.W - A_W * sc) / 2 + o.dx; this.oy = (this.H - A_H * sc) / 2 + o.dy;
        this.path = new Path2D(A_D);
      } else {
        const p = o.inset, w = this.W - p * 2, h = this.H - p * 2, rr = Math.min(o.radius, w / 2, h / 2);
        this.len = 2 * (w + h) - (8 - 2 * Math.PI) * rr;
        this.sc = 1; this.ox = p; this.oy = p; this.path = new Path2D(rrect(w, h, rr));
      }
      this.draw();
    }
    start() { if (this.running) return; this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
    loop(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const reduced = window.LP && LP.reduced;
      this.boost += (this.boostT - this.boost) * Math.min(1, dt * 5);
      this.vis += (this.visT - this.vis) * Math.min(1, dt * 6);
      this.flash = Math.max(0, this.flash - dt * 0.9);
      if (!reduced) this.t += dt * (1 + this.boost * 1.4);
      this.draw();
      const idle = !this.o.always && this.visT === 0 && this.vis < 0.01;
      if (!this.inView || idle || reduced) { this.running = false; if (idle) this.draw(); return; }
      requestAnimationFrame(this.loop);
    }
    draw() {
      const ctx = this.ctx, o = this.o, dpr = this.dpr;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.c.width, this.c.height);
      if (!this.path) return;
      ctx.setTransform(dpr * this.sc, 0, 0, dpr * this.sc, dpr * this.ox, dpr * this.oy);
      const u = 1 / this.sc;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(this.path); }
      if (o.base) {
        ctx.setLineDash([]); ctx.shadowBlur = 0; ctx.lineWidth = 1 * u;
        ctx.strokeStyle = o.light ? `rgba(18,19,22,${o.base})` : `rgba(255,255,255,${o.base})`;
        ctx.stroke(this.path);
      }
      if (this.vis < 0.01) return;
      const P = this.len, per = P / o.segs;
      const size = Math.min(0.995, o.size + this.flash * (1 - o.size));
      const seg = per * size;
      const head = ((this.t * o.speed * P) % P + P) % P;
      const g = o.glow * (1 + this.boost * 0.55 + this.flash * 0.6) * this.vis;
      ctx.globalCompositeOperation = o.light ? 'source-over' : 'lighter';
      for (const L of (o.light ? LIGHT : DARK)) {
        const len = Math.max(0.001, seg * L.len);
        ctx.setLineDash([len, Math.max(0.001, per - len)]);
        ctx.lineDashOffset = -(head - len);
        ctx.lineWidth = L.w * u * (o.wScale || 1) * (1 + this.boost * 0.2);
        ctx.shadowBlur = L.blur * g * dpr * (o.blurScale || 1);
        ctx.shadowColor = rgba(L.c, L.a * Math.min(1, g));
        ctx.strokeStyle = rgba(L.c, L.a * Math.min(1, g));
        ctx.stroke(this.path);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.setLineDash([]);
    }
  }
  Neon.A_D = A_D; Neon.A_W = A_W; Neon.A_H = A_H;
  window.Neon = Neon;
})();
