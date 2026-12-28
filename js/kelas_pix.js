// The pixel parts of LANDSHIP, HOVERCRAFT, WARSHIP and AIRCRAFT (tools/build_kelas_pixel.py). parts_pixel.js loads this after the home screen stands and has
// already put a standIn() drawing under every name; here the real ones take their place, one class after the other. The tournament page never loads it.
import { LAND } from './land_art_data.js';
import { HOVER } from './hover_art_data.js';
import { WAR } from './war_art_data.js';
import { AIR } from './air_art_data.js';
import { loadSheets } from './mecha_art.js?v=16';
import { landFresh } from './land_art.js?v=13';
import { hoverFresh } from './hover_art.js?v=7';
import { warFresh } from './war_art.js?v=6';
import { airFresh } from './air_art.js?v=5';
import { freshArt } from './mecha2d.js?v=101';
import { artId } from './parts_pixel.js?v=2';
import { PIX } from './kelas_pix_data.js?v=1';

// Each part gets two small pictures of its own, drawing and paint zones, cut from the sheets the first time it is drawn.
function cellOf(sheet, zone, [x, y, w, h, ax, ay]) {
  const cut = (paint) => { let cv; return { get() {
    if (cv) return cv;
    cv = Object.assign(document.createElement('canvas'), { width: w, height: h }); const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(sheet, x, y, w, h, 0, 0, w, h);
    if (paint && zone) { g.globalCompositeOperation = 'source-atop'; g.drawImage(zone, x, y, w, h, 0, 0, w, h); }
    return cv;
  } }; };
  return Object.defineProperties([0, 0, w, h, ax, ay], { sheet: cut(false), zone: cut(true) });
}
for (const [cls, A, fresh] of [['LANDSHIP', LAND, landFresh], ['HOVERCRAFT', HOVER, hoverFresh], ['WARSHIP', WAR, warFresh], ['AIRCRAFT', AIR, airFresh]]) {
  const [S, Z] = await loadSheets(`${cls.toLowerCase()}/pixel`, 'pix', A.sizes, 1);
  if (!S.every(Boolean)) continue;                       // no internet: the older drawings stay until the next visit
  for (const [key, table] of Object.entries(PIX[cls])) for (const [n, v] of Object.entries(table)) {
    if (A[key]) A[key][artId(n)] = v; else A.parts.forEach((p, s) => { p[key][artId(n)] = cellOf(S[s], Z[s], v.slice(s * 6, s * 6 + 6)); });
  }
  fresh(); freshArt(cls);
}
