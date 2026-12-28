// HOVERCRAFT class drawing: lift system, hull and turret are pre-cut pixel sprites joined at the deck and
// the turret ring (tools/build_hovercraft.py). Same method as land_art.js, but the machine floats.
import { HOVER } from './hover_art_data.js';
import { hoverArtOf } from './data.js?v=11';
import { loadSheets, zoned, recolor, separate, sizeFor, shieldFx, blit, onShow, scan, driftX, PER_SCALE } from './mecha_art.js?v=16';

const [SHEETS, ZONES] = await loadSheets('hovercraft', 'hover', HOVER.sizes, 1);
const ZONED = zoned(SHEETS, ZONES);
export const hoverReady = SHEETS.length > 0 && SHEETS.every(Boolean);
const GAP = 24;                                          // air between the lift system and the ground, in art units

const looks = new WeakMap();
function lookOf(by) {
  let l = looks.get(by);
  if (l) return l;
  const seed = by.cat && !by.cat.id ? by.cat.color : '';  // enemies: same part kit, varied by paint
  const hull = by.lambung ? hoverArtOf(by.lambung, seed) : 'manta';
  l = {
    hull, under: by.rangka ? hoverArtOf(by.rangka, seed) : hull, turret: by.turret ? hoverArtOf(by.turret, seed) : hull,
    main: by.cat?.color, dark: by.cat?.color2 || '#1d242e', trim: by.cat?.trim || (seed ? '#c8323e' : '#d9a438'),
  };
  l.key = [l.under, l.hull, l.turret, l.main, l.dark, l.trim].join('|');
  looks.set(by, l);
  return l;
}

// Energy pulse: the middle teal tone gets brighter.
function pulse(g, w, h) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) if (d[i] === 52 && d[i + 1] === 200 && d[i + 2] === 212) { d[i] = 112; d[i + 1] = 232; d[i + 2] = 236; }
  g.putImageData(img, 0, 0);
}

// One finished pose: { cv, x, y } with x, y = its corner measured from the ground point under the hull.
const poses = new Map();
export const hoverFresh = () => poses.clear();      // new drawings arrived (kelas_pix.js)
function compose(look, s, { push = 0, kick = 0, glow = 0, show } = {}) {      // show = the slots to draw (RAKIT), all when left out
  const id = `${look.key}/${s}/${push},${kick},${glow}/${show ? [...show] : ''}`;
  let p = poses.get(id);
  if (p) return p;
  const k = HOVER.sizes[s], P = HOVER.parts[s], deck = -GAP - HOVER.deck[look.under], ring = HOVER.ring[look.hull];
  const at = (q, x, y, dx) => [q, Math.round(x * k) - q[4] + dx, Math.round(y * k) - q[5]];
  const on = (_, i) => !show || show.has(['rangka', 'lambung', 'turret'][i]);
  const cells = [at(P.under[look.under], 0, -GAP, 0), at(P.hull[look.hull], 0, deck, push), at(P.turret[look.turret], ring[0], deck + ring[1], push - kick)].filter(on);
  const x = Math.min(...cells.map((c) => c[1])), y = Math.min(...cells.map((c) => c[2]));
  const sheet = () => {
    const cv = document.createElement('canvas');
    cv.width = Math.max(...cells.map(([q, cx]) => cx + q[2])) - x;
    cv.height = Math.max(...cells.map(([q, , cy]) => cy + q[3])) - y;
    return cv;
  };
  const cv = sheet(), g = cv.getContext('2d', { willReadFrequently: true });
  for (const [q, cx, cy] of cells) g.drawImage(q.sheet || SHEETS[s], q[0], q[1], q[2], q[3], cx - x, cy - y, q[2], q[3]);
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

// Air cushion: short pixel streaks sliding outward under the hull.
function wind(ctx, t, f, k, fast) {
  for (let i = 0; i < 6; i++) {
    const q = (t * (fast ? 2.4 : 1.1) + i / 6) % 1, dir = i & 1 ? 1 : -1, w = Math.max(2, Math.round((14 + q * 26) * k));
    ctx.globalAlpha = 0.6 * (1 - q); ctx.fillStyle = i % 3 ? '#b2fafa' : '#34c8d4';
    ctx.fillRect((Math.round(dir * (50 + q * 110) * k) - (dir < 0 ? w : 0)) * f, -Math.round((3 + (i % 3) * 6) * k) * f, w * f, f);
  }
  ctx.globalAlpha = 1;
}

// Top of the machine above the ground, in pixels, for bars and labels.
export function hoverTop(by, scale) {
  const [s, f] = sizeFor(PER_SCALE * scale);
  return -compose(lookOf(by), s).y * f;
}
// Biggest crisp scale whose whole body fits a w x h box, and the x that centres it.
export function hoverFit(by, w, h) {
  let best = null;
  for (const f of [1, 2, 3]) HOVER.sizes.forEach((k, s) => {
    const p = compose(lookOf(by), s), pw = p.cv.width * f, ph = -p.y * f;
    if (!best || (pw <= w && ph <= h && k * f > best.k)) best = { k: k * f, x: Math.round(w / 2 - (p.x * f + pw / 2)) };
  });
  return { scale: best.k / PER_SCALE, x: best.x };
}

// Called by drawMecha2D with the context already moved to the ground point, scaled and flipped.
export function drawHoverArt(ctx, by, { t, state, recoil, swing, guard, guardCol, hitFlash, show }) {
  const look = lookOf(by), m = ctx.getTransform(), [s, f] = sizeFor(PER_SCALE * Math.abs(m.a)), k = HOVER.sizes[s], walk = state === 'walk';
  const up = Math.min(1, guard), hit = Math.max(0, guard - 1);
  const p = compose(look, s, { push: Math.round(Math.max(0, swing) * 3), kick: Math.round(recoil * 4) + (onShow(state) ? scan(t, k) : 0), glow: Math.floor(t * 2) & 1, show });
  ctx.save();
  ctx.setTransform(m.a < 0 ? -1 : 1, 0, 0, 1, Math.round(m.e), Math.round(m.f));
  ctx.imageSmoothingEnabled = false;
  if (!show) wind(ctx, t, f, k, walk);
  ctx.translate(onShow(state) ? driftX(t, k) * f : 0, -Math.round((0.5 + 0.5 * Math.sin(t * (walk ? 5 : 2.4))) * 10 * k) * f);      // float
  blit(ctx, p, f, hitFlash);
  if (up) {
    ctx.shadowBlur = 0;
    shieldFx(ctx, Math.round((p.x + p.cv.width) * 0.86) * f, Math.round(p.y * 0.48) * f, f, Math.round(-p.y * 0.5), guardCol || '#45e3ff', up, hit);
  }
  ctx.restore();
}
