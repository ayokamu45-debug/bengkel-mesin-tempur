// LANDSHIP class drawing (v8.12): undercarriage, hull and turret are pre-cut pixel sprites joined at the
// deck and the turret ring (tools/build_landship.py). Same method as mecha_art.js: one pose = one image.
import { LAND } from './land_art_data.js';
import { landArtOf } from './data.js?v=11';
import { loadSheets, zoned, recolor, separate, sizeFor, shieldFx, blit, onShow, scan, PER_SCALE } from './mecha_art.js?v=15';

const [SHEETS, ZONES] = await loadSheets('landship', 'land', LAND.sizes, 1);
const ZONED = zoned(SHEETS, ZONES);
export const landReady = SHEETS.length > 0 && SHEETS.every(Boolean);

const looks = new WeakMap();
function lookOf(by) {
  let l = looks.get(by);
  if (l) return l;
  const seed = by.cat && !by.cat.id ? by.cat.color : '';  // enemies: same part kit, varied by paint
  const hull = by.lambung ? landArtOf(by.lambung, seed) : 'stormer';
  l = {
    hull, under: by.rangka ? landArtOf(by.rangka, seed) : hull, turret: by.turret ? landArtOf(by.turret, seed) : hull,
    main: by.cat?.color, dark: by.cat?.color2 || '#1d242e', trim: by.cat?.trim || (seed ? '#c8323e' : '#d9a438'),
  };
  l.key = [l.under, l.hull, l.turret, l.main, l.dark, l.trim].join('|');
  looks.set(by, l);
  return l;
}

// Rolling: the lowest pixel rows of the undercarriage alternate light and dark links.
function roll(g, w, h, step) {
  const img = g.getImageData(0, h - 4, w, 3), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const x = (i / 4) % w, y = Math.floor(i / 4 / w), lum = d[i] + d[i + 1] + d[i + 2];
    if (!d[i + 3] || lum < 40 || y === 0) continue;
    const c = (x + step * 2) % 6 < 3 ? [92, 104, 118] : [30, 36, 46];
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
  }
  g.putImageData(img, 0, h - 4);
}
// Energy pulse: the middle teal tone gets brighter.
function pulse(g, w, h) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) if (d[i] === 52 && d[i + 1] === 200 && d[i + 2] === 212) { d[i] = 112; d[i + 1] = 232; d[i + 2] = 236; }
  g.putImageData(img, 0, 0);
}

// One finished pose: { cv, x, y } with x, y = its corner measured from the ground point under the hull.
const poses = new Map();
export const landFresh = () => poses.clear();      // new drawings arrived (kelas_pix.js)
function compose(look, s, { step = -1, bob = 0, push = 0, kick = 0, glow = 0, show } = {}) {      // show = the slots to draw (RAKIT), all when left out
  const id = `${look.key}/${s}/${step},${bob},${push},${kick},${glow}/${show ? [...show] : ''}`;
  let p = poses.get(id);
  if (p) return p;
  const k = LAND.sizes[s], P = LAND.parts[s], deck = -LAND.deck[look.under], ring = LAND.ring[look.hull];
  const at = (q, x, y, dx, dy) => [q, Math.round(x * k) - q[4] + dx, Math.round(y * k) - q[5] + dy];
  const on = (_, i) => !show || show.has(['rangka', 'lambung', 'turret'][i]);
  const cells = [at(P.under[look.under], 0, 0, 0, 1), at(P.hull[look.hull], 0, deck, push, 1 + bob), at(P.turret[look.turret], ring[0], deck + ring[1], push - kick, 1 + bob)].filter(on);
  const x = Math.min(...cells.map((c) => c[1])), y = Math.min(...cells.map((c) => c[2]));
  const sheet = () => {
    const cv = document.createElement('canvas');
    cv.width = Math.max(...cells.map(([q, cx]) => cx + q[2])) - x;
    cv.height = Math.max(...cells.map(([q, , cy]) => cy + q[3])) - y;
    return cv;
  };
  const cv = sheet(), g = cv.getContext('2d', { willReadFrequently: true });
  cells.forEach(([q, cx, cy], i) => {
    g.drawImage(q.sheet || SHEETS[s], q[0], q[1], q[2], q[3], cx - x, cy - y, q[2], q[3]);
    if (step >= 0 && q === P.under[look.under]) roll(g, cv.width, cv.height, step);
  });
  if (look.main) {
    let zg = null;
    if (ZONED[s]) {
      zg = sheet().getContext('2d', { willReadFrequently: true });
      for (const [q, cx, cy] of cells) zg.drawImage(q.zone || ZONED[s], q[0], q[1], q[2], q[3], cx - x, cy - y, q[2], q[3]);
    }
    recolor(g, cv.width, cv.height, look, zg);
  }
  separate(g, cv.width, cv.height, SHEETS[s], cells.map(([q, cx, cy]) => [q, cx - x, cy - y]), [0.86, 1, 1.1].filter(on), k);
  if (glow) pulse(g, cv.width, cv.height);
  p = { cv, x, y };
  if (poses.size > 600) poses.delete(poses.keys().next().value);
  poses.set(id, p);
  return p;
}

// Top of the machine above the ground, in pixels, for bars and labels.
export function landTop(by, scale) {
  const [s, f] = sizeFor(PER_SCALE * scale);
  return -compose(lookOf(by), s).y * f;
}
// Biggest crisp scale whose whole body fits a w x h box, and the x that centres it.
export function landFit(by, w, h) {
  let best = null;
  for (const f of [1, 2, 3]) LAND.sizes.forEach((k, s) => {
    const p = compose(lookOf(by), s), pw = p.cv.width * f, ph = -p.y * f;
    if (!best || (pw <= w && ph <= h && k * f > best.k)) best = { k: k * f, x: Math.round(w / 2 - (p.x * f + pw / 2)) };
  });
  return { scale: best.k / PER_SCALE, x: best.x };
}

// Called by drawMecha2D with the context already moved to the ground point, scaled and flipped.
export function drawLandArt(ctx, by, { t, state, recoil, swing, guard, guardCol, hitFlash, show }) {
  const look = lookOf(by), m = ctx.getTransform(), [s, f] = sizeFor(PER_SCALE * Math.abs(m.a)), walk = state === 'walk';
  const up = Math.min(1, guard), hit = Math.max(0, guard - 1), step = walk ? Math.floor(t * 12) % 3 : -1;
  const p = compose(look, s, {
    step, bob: walk ? (Math.floor(t * 9) % 4 === 0 ? 1 : 0) : onShow(state) ? (Math.sin(t * 9) * Math.sin(t * 1.3) > 0.35 ? 1 : 0) : Math.floor(t * 1.5) & 1, // on show: the engine shakes the hull in bursts
    push: Math.round(Math.max(0, swing) * 3), kick: Math.round(recoil * 4) + (onShow(state) ? scan(t, LAND.sizes[s]) : 0), glow: Math.floor(t * 2) & 1, show,
  });
  ctx.save();
  ctx.setTransform(m.a < 0 ? -1 : 1, 0, 0, 1, Math.round(m.e), Math.round(m.f));
  ctx.imageSmoothingEnabled = false;
  blit(ctx, p, f, hitFlash);
  if (up) {
    ctx.shadowBlur = 0;
    shieldFx(ctx, Math.round((p.x + p.cv.width) * 0.86) * f, Math.round(p.y * 0.48) * f, f, Math.round(-p.y * 0.5), guardCol || '#45e3ff', up, hit);
  }
  ctx.restore();
}
