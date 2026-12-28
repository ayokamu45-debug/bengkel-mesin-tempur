// MECHA class drawing (v8.8): BODY, HEAD, LEGS and both arms are pre-cut pixel sprites joined at
// each body's own joints (tools/build_mecha_game.py). A whole pose is composed and painted once,
// then reused, so a unit costs one drawImage per frame.
import { ART } from './mecha_art_data.js';
import { artOf } from './data.js?v=11';

// Wait for the sheets: portraits are cached as images, so they must never be made without them.
const load = (dir, name, sizes, v) => Promise.all(sizes.map((k) => new Promise((ok) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => ok(null);
  im.src = new URL(`../assets/${dir}/${name}-${Math.round(k * 100)}.webp?v=${v}`, import.meta.url).href;
})));
export const loadSheets = async (dir, name, sizes, v) => (typeof Image === 'undefined' ? [[], []] : Promise.all([load(dir, name, sizes, v), load(dir, 'zone', sizes, v)]));
const [SHEETS, ZONES] = await loadSheets('mecha/game', 'mecha', ART.sizes, 1);
// Paint zones (0 main, 100 second, 200 trim), cut to the outline of the sprites they belong to.
const zoneOf = (sh, zone) => {
  if (!sh || !zone) return null;
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }); // kept in plain memory: every pose reads it back, from the graphics card that froze a battle for up to a second
  cv.width = sh.naturalWidth; cv.height = sh.naturalHeight;
  g.drawImage(sh, 0, 0); g.globalCompositeOperation = 'source-atop'; g.drawImage(zone, 0, 0);
  return cv;
};
// made the first time a machine of that class and size is drawn: all of them at once took some 50 MB
export const zoned = (sheets, zones) => { const out = []; sheets.forEach((sh, i) => { let cv; Object.defineProperty(out, i, { get: () => (cv === undefined ? (cv = zoneOf(sh, zones[i])) : cv) }); }); return out; };
const ZONED = zoned(SHEETS, ZONES);
export const artReady = SHEETS.length > 0 && SHEETS.every(Boolean);

// Older RIGHT ARM parts kanan-0..31 and LEFT ARM parts kiri-0..31; the MECHA arms name their own art.
const GUNS = ['origin-prism-cannon', 'void-halo-rail', 'nebula-arc-blade', 'astral-vortex', 'siege-howitzer', 'titan-rail-lance', 'lunar-rail', 'prism-mortar',
  'kinetic-pile', 'aegis-halberd', 'storm-gatling', 'scrap-auger', 'barrage-quad', 'rail-carbine', 'vise-talon', 'piston-hammer',
  'volt-scatter', 'vulcan-twin', 'vise-talon', 'salvage-pod', 'iron-longbarrel', 'scrap-cleaver', 'scrap-autocannon', 'volt-scatter',
  'scrap-autocannon', 'vanguard-rifle', 'salvage-pod', 'scrap-cleaver', 'piston-hammer', 'vise-talon', 'iron-longbarrel', 'salvage-pod'];
const SHIELDS = ['genesis-crown', 'void-halo', 'hydra-veil', 'celestial-crest', 'sunbreaker', 'leviathan-fang', 'golden-oath', 'crimson-crescent',
  'thunder-veil', 'phantom-crest', 'glacier-prism', 'frost-talon', 'storm-coil', 'obsidian-fang', 'silver-crest', 'ember-arc',
  'aurora-crown', 'rustfang', 'iron-echo', 'copper-warden', 'slate-edge', 'iron-patch', 'rustfang', 'iron-echo',
  'copper-warden', 'slate-edge', 'iron-patch', 'rustfang', 'iron-echo', 'copper-warden', 'slate-edge', 'iron-patch'];
export const PER_SCALE = 0.214;                                  // stage unit -> pixels at drawMecha2D scale 1
const ORDER = ['legR', 'weapon', 'body', 'legL', 'head', 'side'], TONE = [0.8, 0.94, 1, 0.96, 1.06, 1.04];
const SLOT_OF = { legR: 'rangka', legL: 'rangka', body: 'lambung', head: 'kepala', weapon: 'kanan', side: 'kiri' };
const SWINGS = [0, -0.7, -0.35, 0.22, 0.45];              // the weapon frames, in radians

// Part set of a build. A part not drawn yet (RAKIT) shows as the plain BIASA one.
const looks = new WeakMap();
function lookOf(by) {
  let l = looks.get(by);
  if (l) return l;
  const seed = by.cat && !by.cat.id ? by.cat.color : '';  // enemies: same part kit, varied by paint
  const num = (it) => Number(it.id.split('-')[1]) || 0;
  const body = by.lambung ? artOf(by.lambung, seed) : 'salvage', legs = by.rangka ? artOf(by.rangka, seed) : 'salvage';
  l = {
    body, legL: legs, legR: legs,
    head: by.kepala ? artOf(by.kepala) : seed && by.lambung ? artOf(by.lambung, `${seed}h`) : ART.parts[0].head[body] ? body : 'salvage', // a pixel body has no head of its own name
    weapon: by.kanan ? by.kanan.art || GUNS[num(by.kanan)] : 'scrap-autocannon',
    side: by.kiri ? by.kiri.art || SHIELDS[num(by.kiri)] : 'iron-patch',
    main: by.cat?.color, dark: by.cat?.color2 || '#1d242e', trim: by.cat?.trim || (seed ? '#c8323e' : '#d9a438'),
  };
  l.key = [body, legs, l.head, l.weapon, l.side, l.main, l.dark, l.trim].join('|');
  looks.set(by, l);
  return l;
}

// Paint: every armour plate takes the main, second or trim colour of the scheme; outlines, red / gold / cyan / purple accents, chrome and rust stay.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// Near-black paints: brighten in their own hue, or the plate detail sinks into the outlines.
const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
const lift = (c) => { const l = lum(c); return l >= 84 ? c : mix(c.map((v) => Math.min(255, v * Math.min(2.2, 84 / Math.max(1, l)))), [96, 106, 122], (84 - l) / 200); };
// [shadow, base] per zone. Second colours are often near black: lift them so the plate detail still reads.
function ramps(look) {
  const main = lift(rgb(look.main)), dark = rgb(look.dark), trim = rgb(look.trim), l = 0.299 * dark[0] + 0.587 * dark[1] + 0.114 * dark[2];
  return [[mix(dark, mix([0, 0, 0], main, 0.3), 0.5), main], [mix([0, 0, 0], dark, 0.5), mix(dark, [150, 160, 176], Math.max(0, 0.34 - l / 260))], [mix([0, 0, 0], trim, 0.32), trim]];
}
export function recolor(g, w, h, look, zg) {
  const img = g.getImageData(0, 0, w, h), d = img.data, z = zg?.getImageData(0, 0, w, h).data, ramp = ramps(look), light = [235, 242, 248];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i], gr = d[i + 1], b = d[i + 2], luma = 0.299 * r + 0.587 * gr + 0.114 * b;
    if (luma < 32 || (r > 105 && r - gr > 38 && r - b > 38) || (gr - r > 45 && b - r > 50) || (r - gr > 25 && b - gr > 40) || (luma > 205 && Math.abs(r - b) < 20) || (r > b + 12 && gr > b + 8 && luma < 140)) continue;
    const t = Math.min(1, (luma - 32) / 155), [dark, main] = ramp[z ? Math.min(2, Math.round(z[i] / 100)) : 0];
    for (let c = 0; c < 3; c++) d[i + c] = t < 0.45 ? dark[c] + (main[c] - dark[c]) * t / 0.45 : main[c] + (light[c] - main[c]) * (t - 0.45);
  }
  g.putImageData(img, 0, 0);
}

// Keep stacked parts apart whatever the paint: each part gets a lit upper rim and drops a shadow on the part behind it.
// cells = [sheet cut, x, y] in drawing order; tone[i] = overall brightness of that part.
const masks = new WeakMap();
function maskOf(sheet, q) {
  let m = masks.get(q);
  if (!m) {
    const cv = document.createElement('canvas'); cv.width = q[2]; cv.height = q[3];
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(q.sheet || sheet, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]);
    const d = c.getImageData(0, 0, q[2], q[3]).data;
    m = new Uint8Array(q[2] * q[3]);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    masks.set(q, m);
  }
  return m;
}
// a cell can come from a sheet of its own (mecha_pix.js): then its paint zones are cut one by one, when first needed
const cuts = new WeakMap();
function zoneCut(q) {
  let cv = cuts.get(q);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = q[2]; cv.height = q[3];
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(q.sheet, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]);
    if (q.zone) { g.globalCompositeOperation = 'source-atop'; g.drawImage(q.zone, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); }
    cuts.set(q, cv);
  }
  return cv;
}
export function separate(g, w, h, sheet, cells, tone, k) {
  const own = new Int8Array(w * h).fill(-1), img = g.getImageData(0, 0, w, h), d = img.data, reach = Math.max(2, Math.round(k * 11)), rim = k > 0.3 ? 3 : 2;
  cells.forEach(([q, cx, cy], n) => { const m = maskOf(sheet, q); for (let y = 0; y < q[3]; y++) for (let x = 0; x < q[2]; x++) if (m[y * q[2] + x]) own[(cy + y) * w + cx + x] = n; });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, o = own[p], i = p * 4;
    if (o < 0) continue;
    let f = tone[o], light = 0;
    for (let r = 1; r <= reach; r++) if (y >= r && own[p - r * w] > o) { f *= 0.42 + (0.45 * (r - 1)) / reach; break; }
    for (let r = 1; r <= rim; r++) if (y < r || own[p - r * w] < o) { light = r > 1 ? 0.42 : 0; break; }
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (l < 24) light *= 0.3;
    for (let c = 0; c < 3; c++) { const v = d[i + c] * f; d[i + c] = v + ([214, 226, 238][c] - v) * light; }
  }
  g.putImageData(img, 0, 0);
}

// Sheet + whole-number zoom closest to the wanted size.
export function sizeFor(want) {
  let best = [0, 1], gap = Infinity;
  for (const f of [1, 2, 3, 4]) ART.sizes.forEach((k, s) => { const d = Math.abs(k * f - want); if (d < gap - 1e-6) { gap = d; best = [s, f]; } });
  return best;
}

// One finished pose: { cv, x, y } with x, y = its corner measured from the ground point between the feet.
const poses = new Map();
function compose(look, s, pose, key, show) {      // show = the slots to draw (RAKIT), all when left out
  const id = `${look.key}/${s}/${key}/${show ? [...show] : ''}`;
  let p = poses.get(id);
  if (p) return p;
  const k = ART.sizes[s], J = ART.joint[look.body];
  const order = show ? ORDER.filter((slot) => show.has(SLOT_OF[slot])) : ORDER;
  const cells = order.map((slot) => {
    const [dx, dy, want] = pose[slot], list = ART.parts[s][slot][look[slot]], q = list[want] || list[0], [jx, jy] = J[slot] || [0, 0];
    return [q, Math.round(jx * k) - q[4] + dx, Math.round((jy - ART.leg) * k) - q[5] + dy];
  });
  const x = Math.min(...cells.map((c) => c[1])), y = Math.min(...cells.map((c) => c[2]));
  const cv = document.createElement('canvas');
  cv.width = Math.max(...cells.map(([q, cx]) => cx + q[2])) - x;
  cv.height = Math.max(...cells.map(([q, , cy]) => cy + q[3])) - y;
  const g = cv.getContext('2d', { willReadFrequently: true });
  for (const [q, cx, cy] of cells) g.drawImage(q.sheet || SHEETS[s], q[0], q[1], q[2], q[3], cx - x, cy - y, q[2], q[3]);
  if (look.main) {
    let zg = null;
    if (ZONED[s]) {
      const zc = document.createElement('canvas');
      zc.width = cv.width; zc.height = cv.height; zg = zc.getContext('2d', { willReadFrequently: true });
      for (const [q, cx, cy] of cells) { if (q.sheet) zg.drawImage(zoneCut(q), cx - x, cy - y); else zg.drawImage(ZONED[s], q[0], q[1], q[2], q[3], cx - x, cy - y, q[2], q[3]); }
    }
    recolor(g, cv.width, cv.height, look, zg);
  }
  separate(g, cv.width, cv.height, SHEETS[s], cells.map(([q, cx, cy]) => [q, cx - x, cy - y]), order.map((slot) => TONE[ORDER.indexOf(slot)]), k);
  p = { cv, x, y };
  if (poses.size > 900) poses.delete(poses.keys().next().value);
  poses.set(id, p);
  return p;
}

const REST = { legR: [0, 0, 0], legL: [0, 0, 0], weapon: [0, 0, 0], body: [0, 0, 0], head: [0, 0, 0], side: [0, 0, 0] };
// Head top above the ground, in pixels, for bars and labels.
export function mechaTop(by, scale) {
  const look = lookOf(by), [s, f] = sizeFor(PER_SCALE * scale), k = ART.sizes[s];
  return f * (Math.round((ART.leg - ART.joint[look.body].head[1]) * k) + ART.parts[s].head[look.head][0][5]);
}
// Biggest crisp scale whose whole body fits a w x h box, and the x that centres it.
export function mechaFit(by, w, h) {
  const look = lookOf(by);
  let best = null;
  for (const f of [1, 2, 3]) ART.sizes.forEach((k, s) => {
    const p = compose(look, s, REST, 'rest'), pw = p.cv.width * f, ph = -p.y * f;
    if (!best || (pw <= w && ph <= h && k * f > best.k)) best = { k: k * f, x: Math.round(w / 2 - (p.x * f + pw / 2)) };
  });
  return { scale: best.k / PER_SCALE, x: best.x };
}

// Curved energy shield in front of the raised left arm. h = half height, hit = 0..1 impact flash.
export function shieldFx(g, x, y, c, h, col, up, hit) {
  if (up < 0.35) return;
  const n = Math.round(h * Math.min(1, up * 1.2)), bend = h * 0.42;
  g.save();
  for (let i = -n; i <= n; i++) {
    const k = i / h, dx = Math.round(Math.sqrt(Math.max(0, 1 - k * k)) * bend), px = x + dx * c, py = y + i * c, body = Math.round(h * 0.3) * c;
    g.globalAlpha = 0.10 + hit * 0.25; g.fillStyle = col; g.fillRect(px - body, py, body, c);
    g.globalAlpha = 0.55; g.fillRect(px - c, py, c, c);
    g.globalAlpha = 1; g.fillStyle = hit > 0.35 || i % 7 === 0 ? '#ffffff' : col; g.fillRect(px, py, Math.max(1, Math.round(h / 14)) * c, c);
  }
  g.restore();
}

// On show (state 'pajang': home and garage, never in a fight) every part moves on its own beat: the body breathes, the head
// follows a moment later, the arms swing after it, and it shifts its weight. Every pose is painted once and kept, so with
// five machines at home it is one short loop (few poses); alone in the garage (state 'garasi') it also looks around.
export function restPose(t, k, full) {
  const A = k > 0.29 ? 2 : 1, w = t * 1.9, up = (lag, a) => Math.round((0.5 + 0.5 * Math.sin(w - lag)) * a), lean = Math.round(Math.sin(full ? t * 0.7 : w / 2) * A * 0.75), look = full && t % 7.3 > 5.6 ? 1 : 0;
  return { body: [lean, up(0, A), 0], head: [lean + look, up(0.5, A), 0], weapon: [lean, up(1, A + 1), 0], side: [lean, up(0.8, A + 1), 0] };
}
// How far a machine on show has moved from its resting place, in screen pixels: what it wears moves along.
export function restShift(cls, t, want, full) {
  const [s, f] = sizeFor(want), k = ART.sizes[s];
  if (cls === 'MECHA') { const [x, y] = restPose(t, k, full).body; return [x * f, y * f]; }
  if (cls === 'HOVERCRAFT' || cls === 'AIRCRAFT') return [driftX(t, k) * f, -Math.round((0.5 + 0.5 * Math.sin(t * 2.4)) * 10 * k) * f];
  return cls === 'WARSHIP' || cls === 'SUBMARINE' || cls === 'CARRIER' ? [0, Math.round(Math.sin(t * 2) * 3 * k) * f] : [0, 0];
}
export const driftX = (t, k) => Math.round(Math.sin(t * 0.8) * 7 * k);       // flyers never hang quite still
export const scan = (t, k) => Math.round(Math.sin(t * 0.9) * Math.sin(t * 0.37) * 9 * k); // a turret searching left and right

// A pose seen for the first time costs a phone some milliseconds: at most eight new ones a second, until then the last one stays.
const lastRest = new WeakMap(); let painted = 0;
function restArt(look, s, r) {
  const key = `r${r.body},${r.head},${r.weapon},${r.side}`, now = performance.now(), had = lastRest.get(look);
  if (had?.s === s && now - painted < 125 && !poses.has(`${look.key}/${s}/${key}/`)) return had.p;
  if (!poses.has(`${look.key}/${s}/${key}/`)) painted = now;
  const p = compose(look, s, { ...REST, ...r }, key);
  lastRest.set(look, { s, p }); return p;
}
export const onShow = (state) => state === 'pajang' || state === 'garasi';
const flashCv = typeof document === 'undefined' ? null : document.createElement('canvas');
// Paint a finished pose at whole-number zoom, whitened while the unit is hit.
export function blit(ctx, p, f, hitFlash) {
  let img = p.cv;
  if (hitFlash > 0.05) {
    flashCv.width = img.width; flashCv.height = img.height;
    const g = flashCv.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,255,255,${Math.min(0.88, hitFlash)})`;
    g.fillRect(0, 0, img.width, img.height);
    img = flashCv;
  }
  ctx.drawImage(img, p.x * f, p.y * f, img.width * f, img.height * f);
}
// Called by drawMecha2D with the context already moved to the feet, scaled and flipped.
// guard: 0..1 arm raised, the part above 1 = just hit. Drawn 1:1 on whole pixels.
export function drawMechaArt(ctx, by, { t, state, recoil, swing, guard, guardCol, hitFlash, show }) {
  const look = lookOf(by), m = ctx.getTransform(), [s, f] = sizeFor(PER_SCALE * Math.abs(m.a));
  const up = Math.min(1, guard), hit = Math.max(0, guard - 1), walk = state === 'walk';
  const step = walk ? Math.floor(t * 8) & 3 : -1, bob = walk ? step & 1 : Math.floor(t * 1.5) & 1;
  const legL = [[1, 0], [0, 0], [2, 0], [0, 2]][step] || [0, 0], legR = [[2, 0], [0, 2], [1, 0], [0, 0]][step] || [0, 0];
  const a = swing * 0.85, near = SWINGS.reduce((b, v, i) => (Math.abs(v - a) < Math.abs(SWINGS[b] - a) ? i : b), 0);
  const kick = Math.round(recoil * 3), push = Math.round(up * 2 - hit * 2), arm = up > 0.7 ? 4 : up > 0.25 ? 3 : walk ? [1, 0, 2, 0][step] : 0;
  const rest = onShow(state) && !up && !recoil && !swing && !show ? restPose(t, ART.sizes[s], state === 'garasi') : null;
  const p = rest ? restArt(look, s, rest) : compose(look, s, {
    legR: [0, -legR[1], legR[0]], legL: [0, -legL[1], legL[0]], weapon: [-kick, bob, near], body: [0, bob, 0], head: [0, bob, 0], side: [push, bob, arm],
  }, `${step},${bob},${near},${kick},${push},${arm}`, show);
  ctx.save();
  ctx.setTransform(m.a < 0 ? -1 : 1, 0, 0, 1, Math.round(m.e), Math.round(m.f));
  ctx.imageSmoothingEnabled = false;
  blit(ctx, p, f, hitFlash);
  if (up) {
    const k = ART.sizes[s], [jx, jy] = ART.joint[look.body].side;
    ctx.shadowBlur = 0;
    shieldFx(ctx, (Math.round((jx + 136) * k) + push) * f, Math.round((jy - ART.leg + 26) * k) * f, f, Math.round(86 * k), guardCol || ART.shield[look.side], up, hit);
  }
  ctx.restore();
}

// Left arm in battle: up while blocking or for 0.9 s after a hit. Keeps two times on the unit.
export function guardOf(u, t) {
  if (u.flash > 0.8) { if (!(t - u.gHit < 0.9)) u.gUp = t; u.gHit = t; }
  const since = t - (u.gHit ?? -9);
  if (u.blocking || since < 0.9) return Math.min(1, u.blocking ? 1 : (t - u.gUp) / 0.12 + 0.3) + Math.max(0, 0.9 - since * 4);
  return Math.max(0, 1 - (since - 0.9) * 5);
}
