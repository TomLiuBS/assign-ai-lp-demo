/* Striped-wave wires: two braided bundles of thin lines (「人」 red × 「技術」 ink/white)
   drifting through a slow sine wave. Lines near the pointer brighten.
   Original implementation (inspired by the "striped waves" idea, not copied). */
(function () {
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  class Wires {
    constructor(canvas, opts) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = Object.assign({
        bundles: [], angle: -0.2, cx: 0.5, cy: 0.5, len: 1.15,
        amp: 70, amp2: 26, k1: 0.0036, k2: 0.0094, kb: 0.0052, braid: 46,
        radius: 54, radiusVar: 0.5, kr: 0.0041, twist: 0.0105, speed: 0.55, spread: 1,
        segs: 170, lw: 1, glowR: 70, timeScale: 1, t0: 0
      }, opts);
      this.mouse = { x: -1e4, y: -1e4, on: 0, a: 0 };
      this.t = this.o.t0;
      this.running = false;
      this.onFrame = null;
      this.loop = this.loop.bind(this);
      const host = this.o.host || canvas.parentElement;
      host.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top; this.mouse.on = 1;
      });
      host.addEventListener('pointerleave', () => { this.mouse.on = 0; });
      window.addEventListener('resize', () => this.resize());
      this.resize();
      new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? this.start() : this.stop()))).observe(canvas);
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      this.W = r.width; this.H = r.height;
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      this.draw();
    }
    start() { if (this.running) return; this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
    stop() { this.running = false; }
    loop(now) {
      if (!this.running) return;
      if (window.LP && LP.reduced) { this.running = false; this.draw(); return; }
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      if (!window.LP || !LP.reduced) this.t += dt * this.o.timeScale;
      this.mouse.a += (this.mouse.on - this.mouse.a) * Math.min(1, dt * 4);
      this.draw();
      requestAnimationFrame(this.loop);
    }
    centerY(x, t, b) {
      const o = this.o;
      return o.amp * Math.sin(x * o.k1 + t * 0.32) + o.amp2 * Math.sin(x * o.k2 - t * 0.21 + 1.3)
        + (b.side || 0) * o.braid * Math.sin(x * o.kb + t * 0.38 + (b.bphase || 0));
    }
    rad(x, t) { const o = this.o; return o.radius * (1 - o.radiusVar * 0.5 + o.radiusVar * 0.5 * Math.sin(x * o.kr + t * 0.27)); }
    toScreen(xl, yl) {
      const ca = Math.cos(this.o.angle), sa = Math.sin(this.o.angle);
      return { x: this.W * this.o.cx + xl * ca - yl * sa, y: this.H * this.o.cy + xl * sa + yl * ca };
    }
    /* point on a bundle's centre line; frac 0..1 runs along the drawn length */
    pointAt(frac, bi) {
      const L = this.L || 600, xl = -L + 2 * L * frac, t = this.t, bs = this.o.bundles;
      let y = 0;
      if (bi == null) { bs.forEach((b) => { y += this.centerY(xl, t, b); }); y /= bs.length; } else y = this.centerY(xl, t, bs[bi]);
      return this.toScreen(xl, y);
    }
    draw() {
      const { ctx, o } = this, W = this.W, H = this.H, t = this.t;
      if (!W || !H) return;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const ca = Math.cos(o.angle), sa = Math.sin(o.angle);
      const cx = W * o.cx, cy = H * o.cy;
      const L = this.L = ((Math.abs(W * ca) + Math.abs(H * sa)) / 2) * o.len + 60;
      const mx = this.mouse.x - cx, my = this.mouse.y - cy;
      const mxl = mx * ca + my * sa, myl = -mx * sa + my * ca;
      const S = o.segs, step = (2 * L) / S, ma = this.mouse.a;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const b of o.bundles) {
        const n = b.n;
        for (let i = 0; i < n; i++) {
          const u = n > 1 ? i / (n - 1) : 0.5;
          const ph = (b.phase || 0) + (u - 0.5) * Math.PI * o.spread;
          ctx.beginPath();
          let ym = null;
          for (let s = 0; s <= S; s++) {
            const xl = -L + s * step;
            const yl = this.centerY(xl, t, b) + this.rad(xl, t) * Math.sin(ph + xl * o.twist + t * o.speed);
            const X = cx + xl * ca - yl * sa, Y = cy + xl * sa + yl * ca;
            if (s) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
            if (ym === null && xl >= mxl) ym = yl;
          }
          const d = ym === null ? 1e9 : Math.abs(ym - myl);
          const g = ma * Math.exp(-(d * d) / (o.glowR * o.glowR));
          const base = b.alpha * (0.3 + 0.7 * Math.sin(Math.PI * u));
          const a = Math.min(1, base + g * (b.glow == null ? 0.6 : b.glow));
          const c = b.hot && g > 0.02 ? mix(b.rgb, b.hot, Math.min(1, g)) : b.rgb;
          ctx.strokeStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
          ctx.lineWidth = o.lw + g * 0.9;
          ctx.stroke();
        }
      }
      if (this.onFrame) this.onFrame(this);
    }
  }
  window.Wires = Wires;
})();
