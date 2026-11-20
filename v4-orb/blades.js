/* V4 orb demos — shared blade engine.
   The blade look (bent, twisting elliptical membranes, additive glow, bloom, depth fog) is adapted
   from the user's "AI orb" study (/Documents/案件以外/AI/AI orb). On top of it: forming
   choreographies. Every blade has a living ORB pose (tumble, spin, breathe — as in the study) and a
   FORM pose per demo; each frame the drawn blade is blended between them.
   modes: bloom · ace · iris · vortex · glass (light) · scroll */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { AfterimagePass } from 'three/addons/postprocessing/AfterimagePass.js';

export const PALETTES = {
  aurora: ['#30d6ff', '#e84bff'],
  blue: ['#2f6bff', '#9fd0ff'],
  violet: ['#6a3bff', '#ff5bd8'],
  mono: ['#8d96a3', '#f4f6f9']
};

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sstep = (e0, e1, x) => { const u = clamp((x - e0) / (e1 - e0)); return u * u * (3 - 2 * u); };
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeBack = (k) => { const c = 1.4; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

/* ---------- shaders (from the study; + uFlat to relax the bends for flat "form" poses) ---------- */
const NOISE = `
vec4 permute(vec4 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g; vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z); vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy; vec4 y = y_ * ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0; vec4 s1 = floor(b1) * 2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x); vec3 p1 = vec3(a0.zw, h.y); vec3 p2 = vec3(a1.xy, h.z); vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}`;
const VERT = `
uniform float uSeed; uniform float uBendAmp; uniform float uTwist; uniform float uFlexAmp; uniform float uFlexT; uniform float uAspect; uniform float uFlat;
varying float vD; varying vec3 vView;
${NOISE}
void main() {
  vec2 p2 = position.xy; float d = length(p2); float a = atan(p2.y, p2.x);
  vec2 pos2 = vec2(cos(a), sin(a)) * d; pos2.y *= uAspect;
  float signX = mix(-1.0, 1.0, step(0.0, sin(uSeed * 12.9898 + 1.2)));
  float signY = mix(-1.0, 1.0, step(0.0, sin(uSeed * 78.2330 + 2.7)));
  float signZ = mix(-1.0, 1.0, step(0.0, sin(uSeed * 39.4250 + 4.1)));
  float keep = 1.0 - uFlat;
  float bendX = signX * uBendAmp * (0.55 + 0.75 * uFlexAmp * snoise(vec3(uSeed * 1.3, 7.7, uFlexT * 0.18))) * keep;
  float bendY = signY * uBendAmp * (0.50 + 0.70 * uFlexAmp * snoise(vec3(uSeed * 2.1, 3.1, uFlexT * 0.15))) * keep;
  float torsion = signZ * uBendAmp * (0.85 + 0.90 * uFlexAmp * snoise(vec3(uSeed * 3.7, 5.9, uFlexT * 0.12))) * keep;
  float bendFall = 1.0 - smoothstep(0.88, 1.0, d);
  float tw = torsion * uTwist * d * d * bendFall; float ct = cos(tw), st = sin(tw);
  pos2 = mat2(ct, -st, st, ct) * pos2;
  float kx = clamp(1.3 * bendX, -2.4, 2.4) * bendFall; float ky = clamp(1.3 * bendY, -2.4, 2.4) * bendFall; float z = 0.0;
  if (abs(kx) > 1e-4) { float th = pos2.x * kx; z += (1.0 - cos(th)) / kx; pos2.x = sin(th) / kx; }
  if (abs(ky) > 1e-4) { float th = pos2.y * ky; z += (1.0 - cos(th)) / ky; pos2.y = sin(th) / ky; }
  vD = d; vec4 mv = modelViewMatrix * vec4(pos2, z, 1.0); vView = mv.xyz; gl_Position = projectionMatrix * mv;
}`;
const FRAG_COMMON = `
precision highp float;
uniform vec3 uColor; uniform float uAlpha; uniform float uSeed; uniform float uEdgeSoftness;
uniform sampler2D uOpaLut; uniform sampler2D uFogLut; uniform float uFogNear; uniform float uFogFar; uniform float uFogAmount;
varying float vD; varying vec3 vView;
`;
const FRAG_DARK = FRAG_COMMON + `
void main() {
  vec3 nrm = normalize(cross(dFdx(vView), dFdy(vView)));
  vec3 L = normalize(vec3(sin(uSeed * 12.9), cos(uSeed * 7.7), 0.85));
  float diff = abs(dot(nrm, L)); float fres = pow(1.0 - abs(dot(nrm, normalize(-vView))), 3.0);
  const float RIM = 0.80; float aa = max(fwidth(vD) * 1.35, 0.0015);
  float w = clamp(max(uEdgeSoftness, aa), 0.0, 0.19);
  float edgeFade = 1.0 - smoothstep(RIM - w, RIM + w, vD);
  float grad = 0.92 * texture2D(uOpaLut, vec2(clamp(vD / RIM, 0.0, 1.0), 0.5)).r;
  float i = grad * (0.45 + 0.55 * diff) + fres * 0.12 * grad;
  vec3 tint = mix(uColor, uColor * uColor, 0.35) * 1.15;
  vec3 col = tint * i * uAlpha * edgeFade;
  float depth = clamp((-vView.z - uFogNear) / max(uFogFar - uFogNear, 1e-4), 0.0, 1.0);
  col *= mix(1.0, texture2D(uFogLut, vec2(depth, 0.5)).r, uFogAmount);
  float dith = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(col + dith * 0.00035 * edgeFade, 1.0);
}`;
/* light ground: frosted tinted membranes with a fine saturated rim, normal blending */
const FRAG_LIGHT = FRAG_COMMON + `
void main() {
  vec3 nrm = normalize(cross(dFdx(vView), dFdy(vView)));
  vec3 L = normalize(vec3(sin(uSeed * 12.9), cos(uSeed * 7.7), 0.85));
  float diff = abs(dot(nrm, L)); float fres = pow(1.0 - abs(dot(nrm, normalize(-vView))), 2.0);
  const float RIM = 0.80; float aa = max(fwidth(vD) * 1.35, 0.0015);
  float w = clamp(max(uEdgeSoftness * 0.6, aa), 0.0, 0.19);
  float edgeFade = 1.0 - smoothstep(RIM - w, RIM + w, vD);
  float grad = texture2D(uOpaLut, vec2(clamp(vD / RIM, 0.0, 1.0), 0.5)).r;
  float rimLine = smoothstep(RIM - 0.07, RIM - 0.01, vD) * edgeFade;
  float depth = clamp((-vView.z - uFogNear) / max(uFogFar - uFogNear, 1e-4), 0.0, 1.0);
  float vis = mix(1.0, texture2D(uFogLut, vec2(depth, 0.5)).r, uFogAmount * 0.7);
  vec3 c = mix(mix(uColor, vec3(1.0), 0.35), uColor, grad) * (0.82 + 0.25 * diff) + fres * 0.18;
  c = mix(c, uColor * 0.78, rimLine * 0.6);
  float a = (0.10 + grad * 0.55 + rimLine * 0.35) * edgeFade * uAlpha * vis;
  gl_FragColor = vec4(c, a);
}`;

/* opacity (centre → rim) and depth-fog curves as 1D lookup textures (Hermite, as in the study) */
function curve(stops) {
  const st = stops.slice().sort((a, b) => a.p - b.p), n = st.length, m = [], t = [];
  for (let i = 0; i < n - 1; i++) { const dx = st[i + 1].p - st[i].p; m.push(dx > 1e-6 ? (st[i + 1].v - st[i].v) / dx : 0); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) { if (m[i - 1] * m[i] <= 0) t[i] = 0; else { const avg = (m[i - 1] + m[i]) / 2, lim = 3 * Math.min(Math.abs(m[i - 1]), Math.abs(m[i])); t[i] = Math.sign(avg) * Math.min(Math.abs(avg), lim); } }
  return (x) => {
    if (x <= st[0].p) return st[0].v; if (x >= st[n - 1].p) return st[n - 1].v;
    let i = 0; while (st[i + 1].p < x) i++;
    const h = st[i + 1].p - st[i].p, u = (x - st[i].p) / h, u2 = u * u, u3 = u2 * u;
    return clamp((2 * u3 - 3 * u2 + 1) * st[i].v + (u3 - 2 * u2 + u) * h * t[i] + (-2 * u3 + 3 * u2) * st[i + 1].v + (u3 - u2) * h * t[i + 1]);
  };
}
function lut(stops) {
  const W = 256, data = new Uint8Array(W * 4), f = curve(stops);
  for (let i = 0; i < W; i++) { const v = Math.round(f(i / (W - 1)) * 255); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; }
  const tex = new THREE.DataTexture(data, W, 1, THREE.RGBAFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex;
}
function disc(rings, segs) {
  const pos = [0, 0, 0], idx = [], at = (r, s) => 1 + (r - 1) * segs + ((s % segs) + segs) % segs;
  for (let r = 1; r <= rings; r++) for (let s = 0; s < segs; s++) { const a = (s / segs) * Math.PI * 2, d = r / rings; pos.push(Math.cos(a) * d, Math.sin(a) * d, 0); }
  for (let s = 0; s < segs; s++) idx.push(0, at(1, s), at(1, s + 1));
  for (let r = 1; r < rings; r++) for (let s = 0; s < segs; s++) { idx.push(at(r, s), at(r + 1, s), at(r + 1, s + 1)); idx.push(at(r, s), at(r + 1, s + 1), at(r, s + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
function gradColor(stops, t) {
  const a = new THREE.Color(stops[0]), b = new THREE.Color(stops[stops.length - 1]);
  const ha = {}, hb = {}; a.getHSL(ha); b.getHSL(hb);
  let dh = hb.h - ha.h; if (dh > 0.5) dh -= 1; if (dh < -0.5) dh += 1;
  return new THREE.Color().setHSL((ha.h + dh * t + 1) % 1, ha.s + (hb.s - ha.s) * t, ha.l + (hb.l - ha.l) * t);
}

/* ASSIGN "A" strokes in A-units (height 51.38, y down): [x1,y1,x2,y2,thickness] */
const A_STROKES = [[17.9, 12.8, 6.4, 50.2, 8.4], [24.3, 12.8, 35.8, 50.2, 8.4], [21.13, 1.4, 21.13, 12.4, 9.6]];

/* =====================================================================
   createBlades(host, opts) → { setPalette, replay, toggle, setProgress, dispose }
   ===================================================================== */
export function createBlades(host, opts) {
  const o = Object.assign({
    mode: 'bloom', count: 6, palette: 'aurora', light: false,
    x: 0, y: 0, size: 1,               /* orb centre as a fraction of the half view (−1..1) and scale */
    bloom: 0.32, bloomRadius: 0.46, alpha: 0.5, bg: null, stops: null, formed: false,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static/.test(location.search)
  }, opts);
  const light = o.light;
  const V2 = o.mode === 'vortex2';
  const N = o.mode === 'vortex' ? 18 : V2 ? 24 : o.mode === 'ace' ? 6 : o.count;
  const tierOf = (i) => (!V2 ? 0 : i < 6 ? 0 : i < 14 ? 1 : 2);   /* vortex2: core / mid / outer shell */
  const TIER = [{ s: 1, a: 0.4, r: 0 }, { s: 0.68, a: 0.3, r: 0.16 }, { s: 0.44, a: 0.27, r: 0.34 }];

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  renderer.toneMapping = light ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const scene = new THREE.Scene();
  const BG = new THREE.Color(o.bg || (light ? '#F5F6F9' : '#020106'));
  scene.background = BG;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  const opa = lut(light ? [{ p: 0, v: 0.05 }, { p: 0.55, v: 0.35 }, { p: 1, v: 1 }] : [{ p: 0, v: 0 }, { p: 0.5, v: 0.25 }, { p: 1, v: 1 }]);
  const fog = lut([{ p: 0, v: 1 }, { p: 0.38, v: 1 }, { p: 0.82, v: 0 }, { p: 1, v: 0 }]);
  const geo = N > 8 ? disc(40, 160) : disc(56, 220);

  const root = new THREE.Group(); scene.add(root);          /* drawn blades live here (world space) */
  const logic = new THREE.Group();                          /* the living orb hierarchy (not drawn) */
  scene.add(logic); logic.visible = false;

  let stops = o.stops || PALETTES[o.palette] || PALETTES.aurora;
  const yaw0 = Math.random() * Math.PI * 2;
  const B = [];
  for (let i = 0; i < N; i++) {
    const small = o.mode === 'vortex';
    const tier = TIER[tierOf(i)];
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: light ? FRAG_LIGHT : FRAG_DARK,
      uniforms: {
        uSeed: { value: Math.random() * 100 }, uColor: { value: gradColor(stops, N > 1 ? i / (N - 1) : 0) },
        uAlpha: { value: light ? 0.95 : V2 ? tier.a : (small ? 0.26 : o.alpha) }, uBendAmp: { value: rand(0.95, 1.25) }, uTwist: { value: i % 2 === 0 ? 1 : 0 },
        uFlexAmp: { value: 1 }, uFlexT: { value: rand(1, 2) }, uAspect: { value: rand(0.6, 0.85) }, uFlat: { value: 0 },
        uOpaLut: { value: opa }, uFogLut: { value: fog }, uFogNear: { value: 5 }, uFogFar: { value: 6.5 }, uFogAmount: { value: 1 },
        uEdgeSoftness: { value: rand(0.018, 0.03) }
      },
      side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false,
      blending: light ? THREE.NormalBlending : THREE.AdditiveBlending
    });
    const draw = new THREE.Mesh(geo, mat); root.add(draw);
    const pivot = new THREE.Object3D(); pivot.rotation.order = 'YXZ';
    pivot.rotation.y = yaw0 + i * (Math.PI * 2 / N) + rand(-0.15, 0.15); pivot.rotation.x = 0.45 + rand(-1, 1);
    const mesh = new THREE.Object3D(); pivot.add(mesh); logic.add(pivot);
    const ax = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
    B.push({
      draw, mat, pivot, mesh, ax, i,
      baseAspect: mat.uniforms.uAspect.value, baseScale: small ? rand(0.5, 0.66) : V2 ? tier.s * rand(0.92, 1.08) : 1, tier: tierOf(i), baseA: V2 ? tier.a : null,
      shell: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-0.4, 0.4)).normalize().multiplyScalar(tier.r),
      speed: rand(0.14, 0.24), spin: rand(0.08, 0.18) * (Math.random() < 0.5 ? -1 : 1), spinAng: i * (Math.PI * 2 / N) + rand(-0.2, 0.2),
      rotSpd: rand(0.12, 0.28), pulseAmp: rand(0.035, 0.075), pulseF: rand(0.11, 0.23), pulseP: rand(0, 6.28),
      aspAmp: rand(0.018, 0.045), aspF: rand(0.07, 0.14), aspP: rand(0, 6.28),
      dAx: rand(0.035, 0.085), dAy: rand(0.035, 0.085), dFx: rand(0.07, 0.16), dFy: rand(0.07, 0.16), dPx: rand(0, 6.28), dPy: rand(0, 6.28),
      /* form-pose seeds */
      sx: rand(-1, 1), sy: rand(-1, 1), sz: rand(-1, 1), sq: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(-3, 3), rand(-3, 3), rand(-3, 3))),
      delay: 0, theta: (i / N) * Math.PI * 2 + rand(-0.2, 0.2)
    });
  }
  /* staggering per mode */
  B.forEach((b, i) => { b.delay = o.mode === 'vortex' ? i * 0.09 + rand(0, 0.15) : V2 ? i * 0.055 + rand(0, 0.12) : o.mode === 'glass' ? i * 0.16 : i * 0.13; });

  /* ---------- composer (bloom = the glow; skipped on the light ground) ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  /* vortex2: motion trails while the blades spiral in (dark only) */
  const after = V2 && !light ? new AfterimagePass(0) : null;
  if (after) composer.addPass(after);
  const bloom = new UnrealBloomPass(new THREE.Vector2(16, 16), light ? 0 : o.bloom, o.bloomRadius, 0);
  if (!light) composer.addPass(bloom);
  composer.addPass(new OutputPass());
  /* vortex2: a thin shockwave ring when the orb condenses */
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 192), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }));
  ring.visible = false; scene.add(ring);

  /* ---------- layout ---------- */
  let W = 1, H = 1, half = { w: 1, h: 1 };
  const centre = new THREE.Vector3();
  function layout() {
    const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
    const aspect = W / H; camera.aspect = aspect; camera.position.set(0, 0, 5.0 / Math.min(1, aspect)); camera.updateProjectionMatrix();
    renderer.setSize(W, H, false); composer.setSize(W, H); bloom.setSize(W, H);
    const hh = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z; half = { w: hh * aspect, h: hh };
    const sp = matchMedia('(max-width: 960px)').matches;
    centre.set((sp ? (o.spX ?? 0) : o.x) * half.w, (sp ? (o.spY ?? o.y) : o.y) * half.h, 0);
  }
  const L = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); L.push([el, ev, fn, opt]); };
  layout(); on(window, 'resize', layout);

  /* ---------- interaction (from the study): drag to rotate with inertia, click = pulse ---------- */
  let excite = 0, userYaw = 0, userPitch = 0, yawVel = 0, pitchVel = 0, dragging = false, lastX = 0, lastY = 0, moved = 0, lastMs = 0;
  const target = o.dragTarget || host;
  let swirl = 0, tiltX = 0, tiltY = 0, tX = 0, tY = 0, lastPX = null;
  on(target, 'pointermove', (e) => {
    if (dragging) return; const r = host.getBoundingClientRect(); tX = ((e.clientX - r.left) / r.width - 0.5) * 2; tY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (V2 && lastPX != null) swirl = clamp(swirl + (e.clientX - lastPX) * 0.004, -2.5, 2.5); lastPX = e.clientX;
  });
  on(target, 'pointerleave', () => { tX = tY = 0; lastPX = null; });
  on(target, 'pointerdown', (e) => { if (e.target.closest('a,button,input,label')) return; dragging = true; lastX = e.clientX; lastY = e.clientY; moved = 0; yawVel = pitchVel = 0; lastMs = performance.now(); });
  on(window, 'pointermove', (e) => {
    if (!dragging) return; const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    userYaw += dx * 0.005; userPitch = clamp(userPitch + dy * 0.005, -1.15, 1.15);
    const now = performance.now(), dtm = Math.max(now - lastMs, 1) / 1000; lastMs = now;
    yawVel = 0.75 * (dx * 0.005 / dtm) + 0.25 * yawVel; pitchVel = 0.75 * (dy * 0.005 / dtm) + 0.25 * pitchVel;
  });
  on(window, 'pointerup', () => { if (!dragging) return; dragging = false; if (moved < 6) { if (o.mode === 'ace') api.toggle(); else if (V2) api.replay(); else excite = 1; } });

  /* ---------- timeline ---------- */
  let t0 = performance.now() - (o.formed ? 60000 : 0), progress = o.formed ? 1 : 0, ringFired = o.formed, aceTarget = 1, aceM = 1, aceFrom = 1, aceT0 = -1e9;
  const api = {
    setPalette(name) { api.setStops(PALETTES[name] || PALETTES.aurora); },
    setBg(c) { scene.background = new THREE.Color(c); },
    setStops(arr) { stops = arr; B.forEach((b) => b.mat.uniforms.uColor.value.copy(gradColor(stops, N > 1 ? b.i / (N - 1) : 0))); },
    dispose() { renderer.setAnimationLoop(null); L.forEach(([el, ev, fn, opt]) => el.removeEventListener(ev, fn, opt)); io.disconnect();
      B.forEach((b) => b.mat.dispose()); geo.dispose(); opa.dispose(); fog.dispose(); ring.geometry.dispose(); ring.material.dispose(); composer.dispose && composer.dispose(); renderer.dispose(); renderer.domElement.remove(); },
    replay() { t0 = performance.now(); ringFired = false; aceTarget = 1; aceM = 1; aceFrom = 1; aceT0 = -1e9; excite = 0; },
    toggle() { aceFrom = aceM; aceTarget = aceTarget > 0.5 ? 0 : 1; aceT0 = performance.now(); excite = 0.6; },
    setProgress(p) { progress = clamp(p); },
    renderer, B, dbg: () => ({ T: (performance.now() - t0) / 1000, aceM, aceTarget })
  };

  const qO = new THREE.Quaternion(), pO = new THREE.Vector3(), sO = new THREE.Vector3();
  const qA = new THREE.Quaternion(), pA = new THREE.Vector3(), qStep = new THREE.Quaternion(), v = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const RIM = Array.from({ length: 8 }, (_, k) => [Math.cos((k / 8) * Math.PI * 2), Math.sin((k / 8) * Math.PI * 2)]);
  let warped = 0, orbT = 7.35, last = performance.now(), sp = 0;

  function frame(now) {
    const dt = o.reduced ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    const T = o.reduced ? 99 : (now - t0) / 1000;
    excite = Math.max(0, excite - dt * 0.8);
    const speedMul = 1 + excite * 1.6;
    warped += dt * speedMul; const t = o.reduced ? 7.35 : warped, dtw = dt * speedMul;

    /* ---- the living orb (study motion) ---- */
    for (const b of B) {
      b.mat.uniforms.uFlexT.value += dtw * b.speed * 6;
      b.spinAng += dtw * b.spin * 3; b.mesh.rotation.z = b.spinAng;
      qStep.setFromAxisAngle(b.ax, b.rotSpd * 3 * dtw); b.pivot.quaternion.premultiply(qStep);
      const pulse = 0.72 * Math.sin(t * b.pulseF + b.pulseP) + 0.28 * Math.sin(t * b.pulseF * 0.41 + b.pulseP * 1.9);
      b.mesh.scale.setScalar(b.baseScale * (1 + b.pulseAmp * pulse));
      b.orbAspect = b.baseAspect * (1 + b.aspAmp * Math.sin(t * b.aspF + b.aspP));
      b.mesh.position.set(b.dAx * (0.74 * Math.sin(t * b.dFx + b.dPx) + 0.26 * Math.sin(t * b.dFx * 0.39 + b.dPx * 1.8)),
        b.dAy * (0.70 * Math.sin(t * b.dFy + b.dPy) + 0.30 * Math.sin(t * b.dFy * 0.47 + b.dPy * 1.6)), 0);
      if (V2) { const ph = (T - 5) % 9, loosen = T > 5 ? sstep(0, 1.4, ph) * (1 - sstep(1.8, 3.6, ph)) * 0.55 : 0; b.mesh.position.addScaledVector(b.shell, 1 + loosen * (1 + b.tier)); }
    }
    if (!dragging) { userYaw += yawVel * dt; userPitch = clamp(userPitch + pitchVel * dt, -1.15, 1.15); const d = Math.exp(-2.5 * dt); yawVel *= d; pitchVel *= d; }
    orbT += dt * speedMul;
    swirl *= Math.exp(-1.6 * dt); tiltX += (tX - tiltX) * Math.min(1, dt * 2.5); tiltY += (tY - tiltY) * Math.min(1, dt * 2.5);
    logic.rotation.y = orbT * 0.10 + userYaw + tiltX * 0.25; logic.rotation.x = Math.sin(orbT * 0.07) * 0.10 + userPitch + tiltY * 0.18;
    if (V2) logic.rotation.z += (0.06 + swirl) * dt;
    logic.scale.setScalar(o.size * (1 + 0.03 * Math.sin(orbT * 0.5) + excite * 0.05));
    logic.position.copy(centre);
    logic.updateMatrixWorld(true);

    /* ---- per-mode form pose + blend ---- */
    if (o.mode === 'ace') aceM = aceFrom + (aceTarget - aceFrom) * easeInOut(clamp((now - aceT0) / 1300));   /* time-based: frame-rate independent */
    if (o.mode === 'scroll') sp += (progress - sp) * Math.min(1, dt * 6);
    for (const b of B) {
      b.mesh.matrixWorld.decompose(pO, qO, sO);
      let f = 1, scale = sO.x, flat = 0, aspect = b.orbAspect, alpha = 1;
      const ti = T - b.delay;
      const U = b.mat.uniforms;
      switch (o.mode) {
        case 'bloom': {                       /* unfurl from a point, spinning up */
          const k = clamp(ti / 1.5); f = easeBack(k);
          scale = sO.x * Math.max(0.001, f); flat = 1 - easeOut(k); alpha = clamp(k * 1.6);
          b.draw.position.copy(pO); b.draw.quaternion.copy(qO);
          if (k < 1) { qStep.setFromAxisAngle(zAxis, (1 - k) * 4.5); b.draw.quaternion.multiply(qStep); }
          break;
        }
        case 'iris': {                        /* flat flower grows, then unfolds into the orb */
          const g = easeOut(clamp(ti / 0.9)), u = easeInOut(clamp((T - 1.5 - b.i * 0.07) / 1.6));
          pA.copy(centre); qA.setFromAxisAngle(zAxis, (b.i / N) * Math.PI);
          b.draw.position.lerpVectors(pA, pO, u); b.draw.quaternion.slerpQuaternions(qA, qO, u);
          scale = (1 - u) * o.size * 1.05 * g + u * sO.x; flat = 1 - u; aspect = (1 - u) * 0.3 + u * b.orbAspect; alpha = clamp(g * 1.5);
          break;
        }
        case 'vortex': {                      /* spiral in from the edges */
          const k = clamp(ti / 2.4), u = easeInOut(k), rr = (1 - u);
          const ang = b.theta + rr * 5.2, R = Math.hypot(half.w, half.h) * 1.15 * Math.pow(rr, 1.25);
          pA.set(centre.x + Math.cos(ang) * R, centre.y + Math.sin(ang) * R * 0.7, centre.z - rr * 1.5);
          b.draw.position.lerpVectors(pA, pO, u * u);
          qA.setFromAxisAngle(zAxis, ang + Math.PI / 2); b.draw.quaternion.slerpQuaternions(qA, qO, u);
          scale = sO.x * (0.6 + 0.4 * u); flat = 1 - u; aspect = (1 - u) * 0.22 + u * b.orbAspect; alpha = clamp(k * 3);
          break;
        }
        case 'vortex2': {                     /* two-arm spiral inflow with trails, then the orb condenses */
          const k = clamp(ti / 2.5), u = easeInOut(k), rr = 1 - u, arm = b.i % 2;
          const ang = b.theta + arm * Math.PI + rr * 7.0, R = Math.hypot(half.w, half.h) * 1.1 * Math.pow(rr, 1.35);
          pA.set(centre.x + Math.cos(ang) * R, centre.y + Math.sin(ang) * R * 0.62, centre.z - rr * 2.2);
          b.draw.position.lerpVectors(pA, pO, u * u);
          qA.setFromAxisAngle(zAxis, ang + Math.PI / 2); b.draw.quaternion.slerpQuaternions(qA, qO, u);
          scale = sO.x * (0.5 + 0.5 * u); flat = rr; aspect = rr * 0.14 + u * b.orbAspect; alpha = clamp(k * 3);
          break;
        }
        case 'glass': {                       /* petals fall in and settle */
          const k = clamp(ti / 1.7), u = easeBack(k);
          pA.set(centre.x + b.sx * 0.6, centre.y + half.h * 1.3 + b.i * 0.25, centre.z + b.sz * 0.6);
          b.draw.position.lerpVectors(pA, pO, u); b.draw.quaternion.slerpQuaternions(b.sq, qO, clamp(k * 1.2));
          scale = sO.x; flat = 1 - easeOut(k); alpha = clamp(k * 2.2);
          break;
        }
        case 'scroll': {                      /* scattered across the FV; scrolling assembles it */
          const k = clamp((sp - b.i * 0.03) / 0.85), u = easeInOut(k);
          pA.set(centre.x + b.sx * half.w * 0.95, centre.y + b.sy * half.h * 0.8, centre.z + b.sz * 1.2);
          b.draw.position.lerpVectors(pA, pO, u); b.draw.quaternion.slerpQuaternions(b.sq, qO, u);
          scale = sO.x * (0.75 + 0.25 * u); flat = (1 - u) * 0.6; alpha = 0.55 + 0.45 * u;
          break;
        }
        case 'ace': {                         /* orb first, then the blades become the A's strokes */
          const k = clamp(ti / 1.5), born = easeBack(k);
          const s = A_STROKES[Math.floor(b.i / 2)], dup = b.i % 2;
          const A = (o.size * 2.55) / 51.38;                 /* A height in world units */
          const mx = (s[0] + s[2]) / 2, my = (s[1] + s[3]) / 2, dx = s[2] - s[0], dy = s[3] - s[1];
          const len = Math.hypot(dx, dy) * A, thick = s[4] * A, ang = Math.atan2(-dy, dx);
          pA.set(centre.x + (mx - 21.13) * A + (dup ? 0.012 : -0.012), centre.y - (my - 25.69) * A, dup ? 0.06 : -0.06);
          const sway = Math.sin(t * 0.6 + b.i) * 0.035;
          qA.setFromAxisAngle(zAxis, ang + (dup ? 0.025 : -0.025) + sway);
          const m = clamp((T - 2.3 - Math.floor(b.i / 2) * 0.18) / 1.3);
          const uu = T < 2.3 ? 0 : easeInOut(m) * aceM;
          b.draw.position.lerpVectors(pO, pA, uu); b.draw.quaternion.slerpQuaternions(qO, qA, uu);
          const strokeScale = (len / 2) / 0.8 * (dup ? 1.04 : 1);
          scale = (sO.x * (1 - uu) + strokeScale * uu) * Math.max(0.001, born);
          aspect = b.orbAspect * (1 - uu) + (thick / len) * uu; flat = (1 - easeOut(k)) * (1 - uu) + uu * 0.88; alpha = clamp(k * 1.6) * (1 + uu * 0.25);
          break;
        }
      }
      b.draw.scale.setScalar(scale);
      U.uFlat.value = clamp(flat); U.uAspect.value = aspect;
      U.uAlpha.value = (light ? 0.95 : b.baseA != null ? b.baseA : (N > 8 ? 0.26 : o.alpha)) * alpha;
    }

    /* ---- per-blade depth fog (view-locked, from the study) ---- */
    root.updateMatrixWorld(true);
    const camZ = camera.position.z;
    for (const b of B) {
      const mw = b.draw.matrixWorld, asp = b.mat.uniforms.uAspect.value;
      let zMax = -Infinity, zMin = Infinity;
      for (const s of RIM) { v.set(s[0] * 0.85, s[1] * 0.85 * asp, 0).applyMatrix4(mw); const dep = camZ - v.z; if (dep > zMax) zMax = dep; if (dep < zMin) zMin = dep; }
      b.mat.uniforms.uFogNear.value = zMin; b.mat.uniforms.uFogFar.value = zMax; b.mat.uniforms.uFogAmount.value = sstep(0.12, 0.4, zMax - zMin);
    }
    if (V2) {
      if (after) after.uniforms.damp.value = 0.9 * (1 - sstep(3.2, 4.6, T));
      const rk = (T - 2.75) / 1.25;
      if (!ringFired && rk >= 0) { ringFired = true; excite = Math.max(excite, 1); }
      ring.visible = rk >= 0 && rk <= 1;
      if (ring.visible) { ring.position.copy(centre); ring.scale.setScalar((0.35 + easeOut(rk) * 3.4) * o.size); ring.material.opacity = Math.pow(1 - rk, 2) * (light ? 0.5 : 0.85); ring.material.color.copy(gradColor(stops, 0.35)); }
    }
    bloom.strength = o.bloom * (1 + excite * (V2 ? 0.9 : 0.35));
    composer.render();
  }
  let vis = true;
  const io = new IntersectionObserver((es) => { vis = es[0].isIntersecting; }); io.observe(host);
  if (o.reduced) { frame(performance.now()); on(window, 'resize', () => frame(performance.now())); }
  else renderer.setAnimationLoop((now) => { if (vis) frame(now); else last = now; });
  return api;
}
