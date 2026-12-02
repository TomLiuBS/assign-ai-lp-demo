/* Mount a blade orb (v4-orb/blades.js) in a W-set page FV and keep it in step with the Theme panel:
   palette → blade gradient + ground, light/dark → rebuild (already formed) with the right material. */
import { createBlades } from '../v4-orb/blades.js?v=20261202212136';

export function mountOrb({ host, fv, opts, onMake }) {
  const LP = window.LP;
  let api = null, mode = LP.wvState.mode;
  const stopsFor = () => { const p = LP.pal(); return LP.wvState.mode === 'light' ? [p.c[0], p.acc2] : [p.c[1], p.c[2]]; };
  function make(formed) {
    if (api) api.dispose();
    api = createBlades(host, Object.assign({}, opts, { light: LP.wvState.mode === 'light', stops: stopsFor(), bg: LP.pal().bg, dragTarget: fv, formed }));
    if (onMake) onMake(api, formed);
  }
  make(false);
  document.addEventListener('lp:theme', () => {
    if (LP.wvState.mode !== mode) { mode = LP.wvState.mode; make(true); }
    else { api.setStops(stopsFor()); api.setBg(LP.pal().bg); }
  });
  return { get api() { return api; } };
}
