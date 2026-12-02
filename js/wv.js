/* V3 wave set: theme controller + collapsible Theme panel.
   Colour (blue / mono / purple / custom hex) × mode (light / dark), plus wave tweaks
   (speed, density, line width, hover glow, pause). Loads after sections.js and before lp.js.
   Every setting lives in the URL (?c=custom&hex=2563eb&m=dark&ws=120 …) so a link reproduces the look. */
(function () {
  const LP = (window.LP = window.LP || {});
  const html = document.documentElement;
  const PAL = {
    blue: {
      dark: { bg: '#05070D', c: ['#0B2A8A', '#1F5BFF', '#7FB0FF'], acc: '#5B86FF', acc2: '#9DB6FF', tint: '#C9D7FF', on: '#FFFFFF', glow: '224 100% 70%' },
      light: { bg: '#F4F6FB', c: ['#2563EB', '#4F8BFF', '#A9C6FF'], acc: '#1F4FE0', acc2: '#5B83F2', tint: '#B5C8FF', on: '#FFFFFF', glow: '224 90% 58%' }
    },
    purple: {
      dark: { bg: '#07050D', c: ['#2A0A80', '#6E2BFF', '#C29BFF'], acc: '#9468FF', acc2: '#C1A6FF', tint: '#E0D3FF', on: '#FFFFFF', glow: '262 100% 74%' },
      light: { bg: '#F7F5FC', c: ['#7C3AED', '#A06BFF', '#D2BCFF'], acc: '#6D35E8', acc2: '#9C7CF2', tint: '#D6C6FF', on: '#FFFFFF', glow: '262 80% 60%' }
    },
    aurora: {
      dark: { bg: '#020106', c: ['#0E3A6E', '#30D6FF', '#E84BFF'], acc: '#4FDCFF', acc2: '#E58BFF', tint: '#C9F3FF', on: '#121316', glow: '190 100% 66%' },
      light: { bg: '#F6F5FB', c: ['#0BB5E8', '#7A6BFF', '#E84BFF'], acc: '#0A8FBF', acc2: '#B44BE0', tint: '#BDEBFA', on: '#FFFFFF', glow: '200 90% 50%' }
    },
    mono: {
      dark: { bg: '#07080A', c: ['#3A3F47', '#8A919B', '#F2F4F7'], acc: '#F2F4F7', acc2: '#A6ABB3', tint: '#5B6068', on: '#121316', glow: '220 12% 88%' },
      light: { bg: '#F6F7F9', c: ['#8A919B', '#C9CED6', '#FFFFFF'], ink: '#23262C', inkMix: 1, acc: '#121316', acc2: '#5B6068', tint: '#A9AEB5', on: '#FFFFFF', glow: '220 10% 30%' }
    }
  };
  const SWATCH = { blue: '#2563EB', mono: '#5B6068', purple: '#7C3AED', aurora: 'linear-gradient(135deg, #30D6FF, #E84BFF)' };
  const SECTION_BG = { dark: '#08090B', light: '#FFFFFF' };

  /* ---------- colour maths for the custom palette ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function hexToHsl(hex) {
    const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    return [h, s * 100, l * 100];
  }
  function hslToHex(h, s, l) {
    s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
    const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
    return ('#' + f(0) + f(8) + f(4)).toUpperCase();
  }
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  /* one picked colour → the whole palette (accent, wave colours, glow, ground), tuned per mode */
  function customPal(hex, mode) {
    const [h, s0] = hexToHsl(hex), s = Math.max(s0, 0);
    if (s < 10) return PAL.mono[mode];   /* near-grey picks behave like Mono */
    const S = clamp(s, 45, 95);
    if (mode === 'dark') {
      const acc = hslToHex(h, S, 64);
      return { bg: hslToHex(h, 30, 3.5), c: [hslToHex(h, S, 26), hslToHex(h, S, 54), hslToHex(h, S * 0.9, 80)],
        acc, acc2: hslToHex(h, S, 78), tint: hslToHex(h, S * 0.7, 88), on: lum(acc) > 0.33 ? '#121316' : '#FFFFFF', glow: `${h.toFixed(0)} ${S.toFixed(0)}% 72%` };
    }
    const acc = hslToHex(h, S, 46);
    return { bg: hslToHex(h, 35, 97), c: [hslToHex(h, S, 50), hslToHex(h, S, 64), hslToHex(h, S * 0.9, 82)],
      acc, acc2: hslToHex(h, S * 0.9, 62), tint: hslToHex(h, S * 0.8, 84), on: lum(acc) > 0.33 ? '#121316' : '#FFFFFF', glow: `${h.toFixed(0)} ${S.toFixed(0)}% 58%` };
  }

  /* ---------- state (page defaults ← URL) ---------- */
  const cfg = window.WV || {};
  const qp = new URLSearchParams(location.search);
  const num = (k, d, lo, hi) => { const v = parseFloat(qp.get(k)); return isFinite(v) ? clamp(v, lo, hi) : d; };
  const hexOk = (h) => /^#?[0-9a-f]{6}$/i.test(h || '');
  const DEF = { acc: cfg.acc || 'blue', mode: cfg.mode || 'dark', hex: '#2563EB', speed: 100, density: 100, line: 100, hover: 100, paused: false, wave: cfg.wave || 'striped' };
  const WSTYLES = ['striped', 'ribbons'];   /* pages opt in with window.WV.waveStyle = true (the page swaps its wave on lp:theme) */
  const c0 = qp.get('c');
  const state = {
    acc: PAL[c0] || c0 === 'custom' ? c0 : DEF.acc,
    mode: ['light', 'dark'].includes(qp.get('m')) ? qp.get('m') : DEF.mode,
    hex: hexOk(qp.get('hex')) ? '#' + qp.get('hex').replace('#', '').toUpperCase() : DEF.hex,
    speed: num('ws', 100, 0, 250), density: num('wd', 100, 40, 160), line: num('wl', 100, 40, 300), hover: num('wh', 100, 0, 200),
    paused: qp.get('wp') === '1',
    wave: WSTYLES.includes(qp.get('wave')) ? qp.get('wave') : DEF.wave
  };
  const waves = (LP.waves = []);
  LP.wvState = state;
  LP.pal = () => (state.acc === 'custom' ? customPal(state.hex, state.mode) : PAL[state.acc][state.mode]);
  /* light mode: a softer, paler glow (the full accent read too strong on white) */
  LP.glowTheme = () => { const p = LP.pal();
    return state.mode === 'light' ? { colors: [p.acc2, p.tint, '#FFFFFF'], glow: p.glow, intensity: 0.42, fill: 0.18 } : { colors: [p.acc, p.acc2, p.tint], glow: p.glow, intensity: 1, fill: 0.5 }; };

  document.querySelectorAll('.fv, .concept, .feat, .feat2, .data, .out, .news').forEach((s) => s.setAttribute('data-themable', ''));
  html.classList.add('wv-page');
  if (cfg.noFrame) html.classList.add('wv-noframe');

  /* ---------- panel ---------- */
  const I = {
    sun: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3.2"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3"/></svg>',
    moon: '<svg viewBox="0 0 16 16" class="fill"><path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1z"/></svg>',
    tune: '<svg viewBox="0 0 16 16"><path d="M2 4.5h7M12 4.5h2M2 11.5h2M7 11.5h7"/><circle cx="10.5" cy="4.5" r="1.6"/><circle cx="5.5" cy="11.5" r="1.6"/></svg>',
    chev: '<svg viewBox="0 0 16 16"><path d="M4 10l4-4 4 4"/></svg>',
    link: '<svg viewBox="0 0 16 16"><path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.8.8M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.3 9a2.6 2.6 0 0 0 3.7 3.7l.8-.8"/></svg>',
    reset: '<svg viewBox="0 0 16 16"><path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.5v2.8h2.8"/></svg>',
    stripes: '<svg viewBox="0 0 16 16"><path d="M1.5 5c2-2 3.5 2 6.5 0s4.5-2 6.5 0M1.5 8c2-2 3.5 2 6.5 0s4.5-2 6.5 0M1.5 11c2-2 3.5 2 6.5 0s4.5-2 6.5 0"/></svg>',
    ribbon: '<svg viewBox="0 0 16 16"><path d="M1.5 11.5C5 11.5 5 4.5 8 4.5s3 7 6.5 7M1.5 4.5C5 4.5 5 11.5 8 11.5s3-7 6.5-7"/></svg>'
  };
  const SLIDERS = [['speed', 'Speed', 0, 250, '%'], ['density', 'Density', 40, 160, '%'], ['line', 'Line width', 40, 300, '%'], ['hover', 'Hover glow', 0, 200, '%']];
  const ui = document.createElement('div');
  ui.className = 'wvt';
  ui.innerHTML = `
    <div class="wvt__panel" id="wvt-panel" role="dialog" aria-label="Theme settings">
      <div class="wvt__head" role="button" tabindex="0" aria-controls="wvt-panel" title="Fold"><b>Theme</b><span>アサインAI LP</span><i class="wvt__fold" aria-hidden="true">${I.chev}</i></div>
      <div class="wvt__sec">
        <p class="wvt__lbl">Mode</p>
        <div class="wvt__seg" role="group" aria-label="Mode">
          <button type="button" data-mode="light">${I.sun}Light</button><button type="button" data-mode="dark">${I.moon}Dark</button>
        </div>
      </div>
      ${cfg.waveStyle ? `<div class="wvt__sec">
        <p class="wvt__lbl">Wave style</p>
        <div class="wvt__seg" role="group" aria-label="Wave style">
          <button type="button" data-wstyle="striped">${I.stripes}Striped</button><button type="button" data-wstyle="ribbons">${I.ribbon}Ribbons</button>
        </div>
      </div>` : ''}
      <div class="wvt__sec">
        <p class="wvt__lbl">Color<span class="wvt__cur"></span></p>
        <div class="wvt__sws" role="group" aria-label="Color">
          ${Object.keys(SWATCH).map((k) => `<button type="button" class="wvt__swb" data-acc="${k}" style="--sw:${SWATCH[k]}" aria-label="${k}" title="${k[0].toUpperCase() + k.slice(1)}"></button>`).join('')}
          <label class="wvt__swb wvt__swb--custom" data-acc="custom" title="Custom"><input type="color" aria-label="Custom colour"></label>
          <input class="wvt__hex" type="text" inputmode="text" maxlength="7" spellcheck="false" aria-label="Custom colour hex">
        </div>
        <p class="wvt__note">The ASSIGN logo always stays brand red.</p>
      </div>
      <div class="wvt__sec">
        <p class="wvt__lbl">Wave</p>
        ${SLIDERS.map(([k, l, lo, hi]) => `<label class="wvt__row"><span>${l}</span><input type="range" min="${lo}" max="${hi}" step="5" data-k="${k}"><output data-o="${k}"></output></label>`).join('')}
        <label class="wvt__row wvt__row--tog"><span>Pause waves</span><input type="checkbox" class="wvt__tog" data-k="paused"></label>
      </div>
      <div class="wvt__foot">
        <button type="button" class="wvt__btn" data-act="reset">${I.reset}Reset</button>
        <button type="button" class="wvt__btn" data-act="copy">${I.link}<span>Copy link</span></button>
      </div>
    </div>
    <button type="button" class="wvt__fab" aria-expanded="false" aria-controls="wvt-panel"><i class="wvt__dot"></i>${I.tune}<span>Theme</span><span class="wvt__chev">${I.chev}</span></button>`;
  document.body.appendChild(ui);
  const $ = (s) => ui.querySelector(s), $$ = (s) => [...ui.querySelectorAll(s)];
  const fab = $('.wvt__fab'), picker = $('input[type="color"]'), hexIn = $('.wvt__hex');
  const open = (on) => { ui.classList.toggle('is-open', on); fab.setAttribute('aria-expanded', on); try { localStorage.setItem('wvt-open', on ? '1' : '0'); } catch (e) {} };
  fab.addEventListener('click', () => open(!ui.classList.contains('is-open')));
  /* the panel header folds it too (click / Enter / Space) */
  const head = $('.wvt__head'), fold = () => { open(false); fab.focus(); };
  head.addEventListener('click', fold);
  head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fold(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.classList.contains('is-open')) { open(false); fab.focus(); } });
  try { if (localStorage.getItem('wvt-open') === '1') open(true); } catch (e) {}

  ui.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b === fab) return;
    if (b.dataset.mode) { state.mode = b.dataset.mode; apply(true); }
    if (b.dataset.wstyle) { state.wave = b.dataset.wstyle; apply(true); }
    if (b.dataset.acc) { state.acc = b.dataset.acc; apply(true); }
    if (b.dataset.act === 'reset') { Object.assign(state, DEF); apply(true); }
    if (b.dataset.act === 'copy') {
      const t = b.querySelector('span'), done = () => { t.textContent = 'Copied'; setTimeout(() => (t.textContent = 'Copy link'), 1400); };
      (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(done, () => { const x = document.createElement('textarea'); x.value = location.href; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); done(); } catch (err) {} x.remove(); });
    }
  });
  const setCustom = (hex) => { state.acc = 'custom'; state.hex = hex.toUpperCase(); apply(true); };
  picker.addEventListener('input', () => setCustom(picker.value));
  picker.addEventListener('click', () => { if (state.acc !== 'custom') setCustom(state.hex); });
  hexIn.addEventListener('change', () => { const v = hexIn.value.trim(); if (hexOk(v)) setCustom('#' + v.replace('#', '')); else hexIn.value = state.hex; });
  hexIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') hexIn.blur(); });
  $$('input[type="range"]').forEach((r) => r.addEventListener('input', () => { state[r.dataset.k] = +r.value; tweakWaves(); syncUI(); pushURL(); }));
  $('.wvt__tog').addEventListener('change', (e) => { state.paused = e.target.checked; tweakWaves(); pushURL(); });

  function syncUI() {
    $$('[data-mode]').forEach((b) => b.classList.toggle('is-on', b.dataset.mode === state.mode));
    $$('[data-wstyle]').forEach((b) => b.classList.toggle('is-on', b.dataset.wstyle === state.wave));
    $$('[data-acc]').forEach((b) => b.classList.toggle('is-on', b.dataset.acc === state.acc));
    const p = LP.pal();
    ui.style.setProperty('--wvt-acc', state.acc === 'mono' ? '#E7E9EC' : p.acc);
    $('.wvt__swb--custom').style.setProperty('--sw', state.hex);
    picker.value = state.hex.toLowerCase();
    if (document.activeElement !== hexIn) hexIn.value = state.hex;
    $('.wvt__cur').textContent = state.acc === 'custom' ? state.hex : state.acc[0].toUpperCase() + state.acc.slice(1);
    $$('input[type="range"]').forEach((r) => { r.value = state[r.dataset.k]; r.style.setProperty('--v', ((r.value - r.min) / (r.max - r.min) * 100).toFixed(1) + '%'); });
    $$('output[data-o]').forEach((o) => (o.textContent = Math.round(state[o.dataset.o]) + '%'));
    $('.wvt__tog').checked = state.paused;
  }
  function tweakWaves() {
    waves.forEach((w) => { w.o.speedMul = state.speed / 100; w.o.densityMul = state.density / 100; w.o.lineMul = state.line / 100; w.o.hoverMul = state.hover / 100; w.o.paused = state.paused; w.render(performance.now(), true); });
  }
  let urlT = 0;
  function pushURL() {
    clearTimeout(urlT);
    urlT = setTimeout(() => {
      const u = new URLSearchParams(location.search);
      const put = (k, v, d) => (v === d ? u.delete(k) : u.set(k, v));
      u.set('c', state.acc); u.set('m', state.mode);
      if (state.acc === 'custom') u.set('hex', state.hex.replace('#', '')); else u.delete('hex');
      put('ws', String(state.speed), '100'); put('wd', String(state.density), '100'); put('wl', String(state.line), '100'); put('wh', String(state.hover), '100'); put('wp', state.paused ? '1' : '0', '0'); put('wave', state.wave, DEF.wave);
      history.replaceState(null, '', '?' + u.toString());
    }, 120);
  }

  function apply(push) {
    const p = LP.pal();
    ['acc-blue', 'acc-mono', 'acc-purple', 'acc-aurora', 'acc-custom', 'mode-dark', 'mode-light'].forEach((c) => html.classList.remove(c));
    html.classList.add('acc-' + state.acc, 'mode-' + state.mode);
    html.style.setProperty('--acc', p.acc); html.style.setProperty('--acc-2', p.acc2);
    html.style.setProperty('--acc-tint', p.tint); html.style.setProperty('--on-acc', p.on); html.style.setProperty('--wv-bg', p.bg);
    document.querySelectorAll('[data-themable]').forEach((s) => { s.classList.toggle('t-dark', state.mode === 'dark'); s.classList.toggle('t-light', state.mode === 'light'); });
    waves.forEach((w) => { w.setColors(p.c, w._kind === 'section' ? SECTION_BG[state.mode] : p.bg, p.ink, p.inkMix); w.o.hoverGlowIntensity = state.mode === 'light' ? (w._hoverLight != null ? w._hoverLight : 35) : (w._hoverDark != null ? w._hoverDark : 100); });
    tweakWaves(); syncUI();
    if (LP.refreshGlow) LP.refreshGlow();
    if (push) pushURL();
    document.dispatchEvent(new CustomEvent('lp:theme', { detail: state }));
  }
  /* create a wave canvas that follows the theme; kind 'fv' uses the FV ground, 'section' the section ground */
  LP.addWaves = function (canvas, opts, kind) {
    const p = LP.pal();
    const Ctor = opts && opts.renderer === 'ribbons' ? window.InterferenceRibbons : window.StripedWaves;   /* W2/W3 use Interference Ribbons */
    const w = new Ctor(canvas, Object.assign({ colors: p.c, background: kind === 'section' ? SECTION_BG[state.mode] : p.bg, ink: p.ink, inkMix: p.inkMix }, opts));
    w._kind = kind || 'fv'; w._hoverDark = opts && opts.hoverGlowIntensity != null ? opts.hoverGlowIntensity : 100; w.o.hoverGlowIntensity = state.mode === 'light' ? 35 : w._hoverDark;
    w.o.speedMul = state.speed / 100; w.o.densityMul = state.density / 100; w.o.lineMul = state.line / 100; w.o.hoverMul = state.hover / 100; w.o.paused = state.paused;
    waves.push(w); return w;
  };
  apply(false);
})();
