// Still pictures of the battlefield for the OPERASI, INFINITE and WORLD BOSS screens: the same ground and
// enemies as in a fight, one frame.
import { drawArena } from './arena.js?v=3';
import { drawFoe } from './foe_art.js?v=3';
import { drawEvent } from './event_art.js?v=1';

const FIELD = Math.ceil(4400 / 1.78);              // same field width as rtsview, so both share the cached layers

// foes: [kind, x 0..1, depth 0..1]; ground = where the horizon sits, 0..1
export function drawScene(canvas, { w = 420, h = 220, biome = 'concrete', foes = [], ground = 0.62, cam = 420 }) {
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d'), top = Math.round(h * ground);
  g.imageSmoothingEnabled = false;
  drawArena(g, { biome, VW: w, VH: h, gTop: top, lip: 108, lane: 51, camX: cam, k: 1, W: FIELD, t: 1.2 });
  for (const [k, x, d] of [...foes].sort((a, b) => a[2] - b[2])) {
    const y = Math.round(top + 10 + d * (h - top - 16));
    if (k.startsWith('ev:')) { drawEvent(g, k.slice(3), Math.round(x * w), y, { k: 1.35, dir: -1, t: 0.4 }); continue; }
    drawFoe(g, { t: 0.3, dir: -1, state: 'idle' }, k, biome, Math.round(x * w), y, y);
  }
}
