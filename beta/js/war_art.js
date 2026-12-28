// WARSHIP class drawing: lower hull, upper ship and turret are pre-cut pixel sprites joined at the deck and
// the turret ring (tools/build_warship.py). Same method as land_art.js, but the ship rocks on its own strip of water.
import { WAR } from './war_art_data.js';
import { warArtOf } from './data.js?v=11';
import { loadSheets, zoned, recolor, separate, sizeFor, shieldFx, blit, onShow, scan, PER_SCALE } from './mecha_art.js?v=15';

const [SHEETS, ZONES] = await loadSheets('warship', 'war', WAR.sizes, 1);
const ZONED = zoned(SHEETS, ZONES);
export const warReady = SHEETS.length > 0 && SHEETS.every(Boolean);

const looks = new WeakMap();
function lookOf(by) {
  let l = looks.get(by);
  if (l) return l;
  const seed = by.cat && !by.cat.id ? by.cat.color : '';  // enemies: same part kit, varied by paint
  const hull = by.lambung ? warArtOf(by.lambung, seed) : 'corvette';
  l = {
    hull, under: by.rangka ? warArtOf(by.rangka, seed) : hull, turret: by.turret ? warArtOf(by.turret, seed) : hull,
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
export const warFresh = () => poses.clear();      // new drawings arrived (kelas_pix.js)
function compose(look, s, { push = 0, kick = 0, glow = 0, show } = {}) {      // show = the slots to draw (RAKIT), all when left out
  const id = `${look.key}/${s}/${push},${kick},${glow}/${show ? [...show] : ''}`;
  let p = poses.get(id);
  if (p) return p;
  const k = WAR.sizes[s], P = WAR.parts[s], deck = -WAR.deck[look.under], ring = WAR.ring[look.hull];
  const at = (q, x, y, dx) => [q, Math.round(x * k) - q[4] + dx, Math.round(y * k) - q[5]];
  const on = (_, i) => !show || show.has(['rangka', 'lambung', 'turret'][i]);
  const cells = [at(P.under[look.under], 0, 0, 0), at(P.hull[look.hull], 0, deck, push), at(P.turret[look.turret], ring[0], deck + ring[1], push - kick)].filter(on);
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

// Water at the keel: two rows of short wave crests sliding backwards, and foam behind the stern.
function water(ctx, t, f, k, fast) {
  const w = Math.max(3, Math.round(36 * k)), h = Math.max(2, Math.round(9 * k));
  for (let row = 0; row < 2; row++) for (let i = -4; i <= 4; i++) {
    const x = Math.round((((i + 4 + row * 0.5 - t * (fast ? 2.2 : 0.7)) % 9 + 9) % 9 - 4.5) * 44 * k), y = -Math.round((row * 10 + Math.sin(t * 3 + i * 1.7) * 2) * k);
    ctx.globalAlpha = Math.min(0.95, 1.7 * (1 - Math.abs(x) / (225 * k))); ctx.fillStyle = row ? '#12687a' : '#34c8d4';
    ctx.fillRect((x - (w >> 1)) * f, (y - h) * f, w * f, h * f);
    if (!row) { ctx.fillStyle = '#b2fafa'; ctx.fillRect((x - (w >> 2)) * f, (y - h) * f, (w >> 1) * f, f); }
  }
  if (fast) for (let i = 0; i < 5; i++) {
    const q = (t * 2 + i / 5) % 1, d = Math.max(1, Math.round((12 - q * 8) * k));
    ctx.globalAlpha = 0.8 * (1 - q); ctx.fillStyle = '#b2fafa';
    ctx.fillRect(-Math.round((165 + q * 60) * k) * f, -Math.round((6 + (i % 3) * 8 + Math.sin(q * 3) * 14) * k) * f, d * f, d * f);
  }
  ctx.globalAlpha = 1;
}

// Top of the machine above the ground, in pixels, for bars and labels.
export function warTop(by, scale) {
  const [s, f] = sizeFor(PER_SCALE * scale);
  return -compose(lookOf(by), s).y * f;
}
// Biggest crisp scale whose whole body fits a w x h box, and the x that centres it.
export function warFit(by, w, h) {
  let best = null;
  for (const f of [1, 2, 3]) WAR.sizes.forEach((k, s) => {
    const p = compose(lookOf(by), s), pw = p.cv.width * f, ph = -p.y * f;
    if (!best || (pw <= w && ph <= h && k * f > best.k)) best = { k: k * f, x: Math.round(w / 2 - (p.x * f + pw / 2)) };
  });
  return { scale: best.k / PER_SCALE, x: best.x };
}

// Called by drawMecha2D with the context already moved to the ground point, scaled and flipped.
export function drawWarArt(ctx, by, { t, state, recoil, swing, guard, guardCol, hitFlash, show }) {
  const look = lookOf(by), m = ctx.getTransform(), [s, f] = sizeFor(PER_SCALE * Math.abs(m.a)), k = WAR.sizes[s], walk = state === 'walk';
  const up = Math.min(1, guard), hit = Math.max(0, guard - 1);
  const p = compose(look, s, { push: Math.round(Math.max(0, swing) * 3), kick: Math.round(recoil * 4) + (onShow(state) ? scan(t, k) : 0), glow: Math.floor(t * 2) & 1, show });
  ctx.save();
  ctx.setTransform(m.a < 0 ? -1 : 1, 0, 0, 1, Math.round(m.e), Math.round(m.f));
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(0, Math.round(Math.sin(t * (walk ? 4 : 2)) * 3 * k) * f);      // rocks on the water
  blit(ctx, p, f, hitFlash);
  if (up) {
    ctx.shadowBlur = 0;
    shieldFx(ctx, Math.round((p.x + p.cv.width) * 0.86) * f, Math.round(p.y * 0.48) * f, f, Math.round(-p.y * 0.5), guardCol || '#45e3ff', up, hit);
  }
  ctx.restore();
  if (!show) water(ctx, t, f, k, walk);
  ctx.restore();
}
