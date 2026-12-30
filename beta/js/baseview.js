// v10 MARKAS: the KRI-X, a battle carrier in high orbit (2:1 isometric) that grows from class 1 to 10. The ship and its buildings
// (tools/build_ships.py), the sky and the hangar interior (tools/build_base.py) are pre-rendered pixel art from one master palette;
// this file moves the camera and draws everything that lives on top: the squad, traffic, engines, lights, tags.

import { drawMecha2D, WIP_DOCK, artFor, GRADE_COL } from './mecha2d.js?v=101';
import { gradeTag } from './grade.js?v=1';
import { drawAura, drawSpirit } from './pad_aura.js?v=3';
import { drawText, measure } from './pixfont.js';
import { drawEvent, warmEvent } from './event_art.js?v=3';
import { frameDrawn, hemat, onHemat, skip } from './perf.js?v=2';
import { BASE, PARTS } from './base_art_data.js?v=7';
import { SHIPS } from './ship_art_data.js?v=1';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = Math.random;
const C = BASE.pal; // colour ramps, dark -> light: iv bone armour, sl gun steel, rd blood red, oc hazard amber, tl field drab, cy cold light, vi rift, dk deck; districts: nv command navy, ol field olive, mr honour maroon, bz old gold

const art = {};
const load = (n) => { const im = new Image(); im.src = new URL(`../assets/base/${n}.png?v=7`, import.meta.url).href; return im; };
for (const n of ['parts', 'sky', 'bay']) art[n] = load(n);
const artReady = Promise.all(Object.values(art).map((im) => im.decode())).then(() => true, () => false);

// world: u = along the ship (stern 0 -> bow), v = across (far edge 0 -> near edge 460), z = height above the deck
const MID = 230;
const isoAt = (ax, ay, k = 1) => (u, v, z = 0) => [Math.round(ax + (u + v) * k), Math.round(ay + (v * 0.5 - u * 0.5 - z) * k)];
const half = (o, u) => { for (let i = 1; i < o.length; i++) if (u <= o[i][0]) { const [a, b] = [o[i - 1], o[i]]; return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); } return 0; };

// h = height (the hit ellipse sits at mid-height); rx/ry = hit ellipse; tagZ = where the label points
const BUILD_DEF = [
  { id: 'comms', short: 'KOMANDO', label: 'MENARA KOMANDO', sub: 'NAIK KELAS · PROFIL', h: 110, tagZ: 150, rx: 72, ry: 76, col: C.cy[4], action: { type: 'comms' } },
  { id: 'armory', short: 'ARMORY', label: 'POS PERTAHANAN', sub: 'UPGRADE RTS', h: 34, tagZ: 64, rx: 54, ry: 40, col: C.rd[4], action: { type: 'armory' } },
  { id: 'foundry', short: 'RAKIT', label: 'BENGKEL RAKIT', sub: 'GACHA MESIN', h: 40, tagZ: 78, rx: 70, ry: 52, col: C.oc[4], action: { type: 'go', target: 'gacha' } },
  { id: 'bossbeacon', short: 'BOSS', label: 'RADAR BOSS', sub: 'WORLD BOSS', h: 72, tagZ: 106, rx: 42, ry: 60, col: C.rd[4], action: { type: 'go', target: 'boss' } },
  { id: 'infinite', short: 'INFINITE', label: 'PORTAL INFINITE', sub: 'GELOMBANG', h: 60, tagZ: 84, rx: 46, ry: 50, col: C.vi[4], action: { type: 'go', target: 'infinite' } },
  { id: 'sim', short: 'SIMULATOR', label: 'ARENA SIMULATOR', sub: 'LATIHAN · PART', h: 20, tagZ: 42, rx: 54, ry: 38, col: C.cy[4], action: { type: 'koleksi', tab: 'latihan' } },
  { id: 'depot', short: 'TOKO', label: 'GUDANG AMUNISI', sub: 'TOKO PERANG', h: 24, tagZ: 40, rx: 58, ry: 40, col: C.iv[4], action: { type: 'go', target: 'toko' } },
  { id: 'launch', short: 'OPERASI', label: 'GERBANG OPERASI', sub: 'KAMPANYE', h: 84, tagZ: 114, rx: 40, ry: 62, col: C.cy[4], action: { type: 'go', target: 'misi' } },
  { id: 'airship', short: 'SUPLAI', label: 'KAPAL SUPLAI', sub: 'OPS HARIAN', h: 40, tagZ: 54, rx: 52, ry: 30, col: C.iv[4], action: { type: 'ops' } },
];
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const LEAD_OK = new Set(['S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD', 'SOVEREIGN', 'EVENT']);
// how much ceremony a machine gets on the stage: 0 plain ring .. 5 prismatic
const RANK = { F: 0, E: 0, D: 0, C: 1, B: 1, A: 1, S: 2, SS: 2, SSS: 3, 'SSS+': 3, EX: 4, 'EX+': 4, GOD: 5, SOVEREIGN: 5, EVENT: 5 };
// SOVEREIGN: a golden machine would drown in its golden wheels, so it gets the crimson ones
const golden = (hex) => { if (!hex) return false; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r > 130 && g > r * 0.5 && b < r * 0.55 && g <= r * 1.05; };
const auraKey = (grade, by) => (grade === 'SOVEREIGN' && golden(by?.cat?.color) ? 'SOVEREIGN-R' : grade);
GRADE_COL.SSS = '#ff8a3a'; // the orange of its label (it was blue); set here because the tournament shares mecha2d.js
// how tall the aura stands: as tall as the machine, a little less for the low and wide ones
const isWide = (by) => ['LANDSHIP', 'HOVERCRAFT', 'WARSHIP', 'SUBMARINE', 'CARRIER', 'AIRCRAFT'].includes(by.kelas?.key);
const ghostArt = (by) => (g, x, y, scale) => drawMecha2D(g, by, { x, y, scale, state: 'idle', aura: false, shadow: false });
const auraH = (by, scale) => scale * (by.event ? 80 : 66);
const PAD_COL = [C.oc[4], C.oc[4], C.oc[4], C.oc[4], C.oc[4]];
const FLEET = Object.fromEntries(PARTS.filter((p) => p[1] === null).map((p) => [p[0], p]));
// everything whose place depends on the class of the ship. q = how much more world this ship needs than the class 5 one
function layout(n) {
  const S = SHIPS[n], iso = isoAt(S.ox, S.oy), [u0, k] = S.stage || [S.pads[0][0] - 129, 1];
  const pads = S.pads.map(([u, v, z]) => { const [x, y] = iso(u, v, z); return { u, v, z, x, y }; });
  const zones = BUILD_DEF.filter((b) => S.pos[b.id]).map((b) => {
    const [u, v, z, s] = S.pos[b.id], [x, y] = iso(u, v, z + b.h * (b.id === 'airship' ? 1 : 0.5) * s);
    return { ...b, u, v, z, x, y, tagZ: b.tagZ * s, rx: b.rx * s, ry: b.ry * s };
  });
  return {
    n, ...S, iso, pads, zones, k, u0, end: S.outline.at(-1)[0], q: Math.max(0.94, S.view[0] / 1236), // a small ship stays small on the screen: there is something to grow into
     cam: { x: S.cam[0], y: S.cam[1] },
    byId: Object.fromEntries(zones.map((z) => [z.id, z])),
    hit: zones.slice().sort((a, b) => (b.v - b.u) - (a.v - a.u)), // nearest building first, so overlapping hit areas pick the one in front
    drones: [['foundry', 2], ['depot', 2], ['depot', 4], ['launch', 1]].filter(([id]) => S.pos[id]).map(([id, p], i) => ({ a: S.pos[id], b: S.pads[p], ph: i * 0.21, spd: 0.045 + i * 0.006, cargo: i % 2 === 0 })),
    squads: (S.road ? [[175, 230, 46], [300, 229, 40], [408, 308, 0], [60, 330, 0]] : [[S.pads[0][0] - 130, 262, 34], [S.pads[0][0] - 190, 206, 24]]).map(([u, v, du], i) => ({ u, v, du, ph: i * 1.9, spd: 0.09 })),
  };
}

function mkPix(g) {
  const rect = (x, y, w, h, col) => {
    if (w <= 0 || h <= 0) return;
    g.fillStyle = col;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const poly = (pts, fill, stroke = null, lw = 1) => {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(Math.round(x), Math.round(y)) : g.moveTo(Math.round(x), Math.round(y))));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.lineJoin = 'miter'; g.stroke(); }
  };
  const disc = (cx, cy, r, col) => {
    cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy));
      g.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  };
  const ellipse = (cx, cy, rx, ry, col) => {
    cx = Math.round(cx); cy = Math.round(cy); rx = Math.round(rx); ry = Math.round(ry);
    g.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy++) {
      const dx = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.01))));
      g.fillRect(cx - dx, cy + dy, dx * 2 + 1, 1);
    }
  };
  const line = (x0, y0, x1, y1, col) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy;
    g.fillStyle = col;
    while (true) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x0 += sx; }
      if (e2 < dx) { err += dx; y0 += sy; }
    }
  };
  return { rect, px, poly, disc, ellipse, line };
}

// the floating arena, painted once: rock below, steel deck, a round stadium open to the sky. 130 x 130, deck centre at (65, 50)
function bakeIsle() {
  const c = document.createElement('canvas'); c.width = c.height = 130;
  const P = mkPix(c.getContext('2d')), X = 65, Y = 50, h = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
  for (let d = -57; d <= 57; d++) { // rock, one column at a time, in slanted facets
    const e = Math.sqrt(1 - (d / 58) ** 2), top = Y + Math.round(26 * e), dep = Math.round((50 * e ** 1.7 + 6) * (0.78 + 0.3 * h(Math.floor((d + 60) / 7))));
    for (let q = 0; q < dep; q++) { const f = h(Math.floor((d + q * 0.5 + 80) / 9) * 7 + Math.floor((q + d * 0.2 + 40) / 8)), k = (d < -18 ? 3 : d < 14 ? 2 : 1) + (f > 0.72 ? 1 : f < 0.25 ? -1 : 0); P.px(X + d, top + q, C.sl[Math.max(0, Math.min(4, k))]); }
    if (h(d * 3) > 0.9) P.rect(X + d, top + 6, 1, Math.min(dep - 8, 9), C.cy[3]); // ore veins
  }
  P.ellipse(X, Y + 5, 58, 26, C.sl[0]); P.ellipse(X, Y + 4, 58, 26, C.oc[2]); P.ellipse(X, Y + 1, 58, 26, C.oc[4]); P.ellipse(X, Y, 56, 25, C.dk[3]); P.ellipse(X, Y, 53, 23, C.dk[2]);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; P.rect(X + Math.cos(a) * 54 - 1, Y + Math.sin(a) * 24 - 1, 2, 2, i % 2 ? C.iv[5] : C.rd[4]); }
  const T = Y - 17; // rim of the stadium
  for (let d = -44; d <= 44; d++) { // outer wall with lit arches
    const e = Math.sqrt(1 - (d / 44.5) ** 2), y = T + Math.round(20 * e), col = C.iv[d < -20 ? 4 : d < 12 ? 3 : 2], arch = (((Math.round(Math.asin(d / 44.5) * 30) % 6) + 6) % 6);
    P.rect(X + d, y, 1, 18, col); P.rect(X + d, y + 16, 1, 2, C.sl[1]); P.rect(X + d, y + 5, 1, 1, C.iv[1]);
    if (arch > 1 && arch < 5) P.rect(X + d, y + (arch === 3 ? 7 : 8), 1, arch === 3 ? 9 : 8, d % 9 ? C.oc[3] : C.oc[4]);
  }
  P.ellipse(X, T, 44, 20, C.iv[5]); P.ellipse(X, T, 42, 19, C.sl[1]);
  for (let i = 0; i < 5; i++) P.ellipse(X, T + 1 + i * 2, 41 - i * 3, 18 - i * 1.6, i % 2 ? C.sl[2] : C.sl[3]);
  for (let i = 0; i < 260; i++) { const a = h(i) * Math.PI * 2, r = 0.72 + h(i * 7) * 0.24, x = X + Math.cos(a) * 40 * r; P.px(x, T + 5 + Math.sin(a) * 17 * r, [C.iv[4], C.sl[4], x < X ? C.cy[4] : C.rd[4]][i % 3]); }
  P.ellipse(X, T + 9, 27, 11, C.sl[0]); P.ellipse(X, T + 9, 26, 10, C.dk[4]); P.ellipse(X, T + 9, 23, 8, C.dk[3]);
  P.rect(X, T + 2, 1, 15, C.oc[4]); P.ellipse(X, T + 9, 6, 2, C.oc[4]); P.ellipse(X, T + 9, 4, 1, C.dk[3]);
  for (const s of [-1, 1]) { const x = X + s * 40; P.rect(x - 2, T - 14, 4, 22, C.sl[1]); P.rect(x - 1, T - 14, 2, 22, C.sl[4]); P.rect(x - 4, T - 18, 8, 5, C.sl[0]); P.rect(x - 3, T - 17, 6, 3, C.iv[5]); } // floodlight masts
  for (const s of [-1, 1]) { const x = X + s * 21; P.rect(x, T - 28, 1, 14, C.sl[4]); P.rect(x + 1, T - 28, 8, 6, s < 0 ? C.cy[3] : C.rd[3]); P.rect(x + 1, T - 28, 8, 1, s < 0 ? C.cy[5] : C.rd[4]); P.rect(x + 7, T - 26, 2, 2, C.sl[0]); }
  return c;
}

// EXPEDITION: a dungeon tower on its own floating island, and the small islands around it. Painted once.
const ST = ['#0f0f1a', '#25243a', '#403f58', '#625f7a', '#8e8aa3', '#cbc6d8'], GR = ['#2a2738', '#474358', '#686380', '#928da8'], EM = ['#5c2c0a', '#cf7a1c', '#ffc64c', '#fff4d0'], RF = ['#111c33', '#1f365c', '#335a8c', '#6290bd']; // basalt, moon dust, lamp light, roof slate
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
function rock(P, X, Y, rx, ry, deep, seed = 0) { // a slab of asteroid: hanging rock, dusty cratered top
  for (let d = -rx + 1; d < rx; d++) {
    const e = Math.sqrt(1 - (d / rx) ** 2), top = Y + Math.round(ry * e), w = Math.max(4, Math.round(rx / 8)), dep = Math.round((deep * e ** 1.6 + 3) * (0.72 + 0.4 * hash(Math.floor((d + 200) / w) + seed)));
    for (let q = 0; q < dep; q++) { const f = hash(Math.floor((d + q * 0.5 + 300) / 9) * 7 + Math.floor((q + d * 0.2 + 90) / 8) + seed), k = (d < -rx * 0.3 ? 3 : d < rx * 0.25 ? 2 : 1) + (f > 0.72 ? 1 : f < 0.25 ? -1 : 0) - (q > dep * 0.7 ? 1 : 0); P.px(X + d, top + q, ST[Math.max(0, Math.min(4, k))]); }
    P.rect(X + d, top, 1, 2, GR[d < 0 ? 3 : 1]);
    if (rx > 30 && hash(d * 3 + seed) > 0.93) P.rect(X + d, top + 10, 1, Math.min(Math.max(0, dep - 14), 10), EM[1]);
  }
  P.ellipse(X, Y, rx - 1, ry, GR[1]); P.ellipse(X, Y - 1, rx - 2, ry - 1, GR[2]);
  for (let i = 0; i < rx * 3; i++) { const a = hash(i + seed) * 6.283, r = Math.sqrt(hash(i * 7 + seed)) * 0.93; P.rect(X + Math.cos(a) * (rx - 3) * r, Y - 1 + Math.sin(a) * (ry - 2) * r, 2, 1, GR[hash(i * 3) > 0.6 ? 3 : 1]); }
  for (let i = 0; i < Math.min(9, rx / 8); i++) { const a = hash(i * 11 + seed) * 6.283, q = 0.45 + hash(i * 5 + seed) * 0.35, w = Math.max(2, rx * (0.05 + hash(i + seed) * 0.07)), x = X + Math.cos(a) * rx * q, y = Y + Math.sin(a) * ry * q; P.ellipse(x, y, w + 1, w * 0.4 + 1, GR[3]); P.ellipse(x, y, w, w * 0.4, GR[0]); P.ellipse(x + 1, y + 1, w - 1, w * 0.3, GR[1]); }
}
const TW = { w: 210, h: 440, x: 105, y: 330, top: 38 }; // canvas, ground centre, tip of the spire
function bakeTower() {
  const c = document.createElement('canvas'); c.width = TW.w; c.height = TW.h;
  const P = mkPix(c.getContext('2d')), X = TW.x, Y = TW.y, lights = [];
  rock(P, X, Y, 96, 34, 78);
  for (let i = 0; i < 7; i++) P.ellipse(X - 6 + i * 2, Y + 30 - i * 4, 13 - i, 3, i % 2 ? ST[4] : ST[3]); // path to the gate
  for (const [x, y, h] of [[-76, 2, 22], [-62, 14, 13], [66, 12, 26], [80, 0, 12], [50, 22, 9]]) { P.rect(X + x - 4, Y + y - h, 9, h + 2, ST[0]); P.rect(X + x - 3, Y + y - h + 1, 7, h, ST[3]); P.rect(X + x - 3, Y + y - h + 1, 2, h, ST[4]); P.rect(X + x + 2, Y + y - h + 1, 2, h, ST[2]); P.rect(X + x - 5, Y + y - h - 1, 11, 3, ST[4]); P.rect(X + x - 3, Y + y - 2, 7, 2, GR[2]); } // broken pillars
  // one round storey: curved brick wall, windows, and a ledge on top
  const storey = (y, r, h, n) => {
    const ry = r * 0.36;
    for (let d = -r; d <= r; d++) {
      const e = Math.sqrt(1 - (d / (r + 0.5)) ** 2), top = Math.round(y - h + ry * e), a = Math.asin(d / (r + 0.5)), lit = d < -r * 0.45 ? 4 : d < r * 0.15 ? 3 : d < r * 0.65 ? 2 : 1;
      for (let q = 0; q < h; q++) { const row = Math.floor(q / 5), br = Math.floor((a * r) / 6 + (row % 2) * 0.5), f = hash(row * 17 + br * 5 + n * 31), seam = q % 5 === 0 || Math.abs(((a * r) / 6 + (row % 2) * 0.5) % 1) < 0.13; P.px(X + d, top + q, ST[Math.max(0, Math.min(5, lit + (seam ? -1 : f > 0.8 ? 1 : f < 0.12 ? -1 : 0)))]); }
    }
    for (const w of n ? [-0.85, -0.05, 0.75] : [-0.95, 0.95]) { // windows
      const x = Math.round(X + Math.sin(w + n * 0.13) * r), b = Math.round(y - h * 0.32 + ry * Math.cos(w)), hw = Math.max(1, Math.round(2.4 * Math.cos(w)));
      P.rect(x - hw - 1, b - 13, hw * 2 + 3, 14, ST[0]); P.rect(x - hw, b - 11, hw * 2 + 1, 11, EM[1]); P.rect(x - hw, b - 7, hw * 2 + 1, 7, EM[2]); P.rect(x - hw + 1, b - 13, Math.max(1, hw * 2 - 1), 2, EM[1]); P.rect(x - hw - 2, b + 1, hw * 2 + 5, 1, ST[5]); lights.push([x, b - 6]);
    }
    for (let d = -r - 4; d <= r + 4; d++) { const e = Math.sqrt(1 - (d / (r + 4.5)) ** 2), y0 = Math.round(y - h + 6 + (r + 4) * 0.36 * e); for (let q = 0; q < 8; q++) P.px(X + d, y0 + q, RF[q > 6 ? 0 : Math.max(0, Math.min(3, (d < -r * 0.4 ? 3 : d < r * 0.4 ? 2 : 1) - ((d + 90 + (q >> 2) * 2) % 5 === 0 ? 1 : 0)))]); } // slate roof under the ledge
    const R2 = r + 5, r2 = Math.round(R2 * 0.36); // ledge with teeth
    P.ellipse(X, y - h + 4, R2, r2, ST[0]); P.ellipse(X, y - h + 2, R2, r2, ST[2]); P.ellipse(X, y - h, R2, r2, ST[5]); P.ellipse(X, y - h, R2 - 2, r2 - 1, ST[2]); P.ellipse(X, y - h + 1, R2 - 4, r2 - 2, ST[1]);
    for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI, x = X + Math.cos(a) * (R2 - 1), yy = y - h + Math.sin(a) * r2; P.rect(x - 2, yy - 5, 4, 7, ST[0]); P.rect(x - 1, yy - 4, 3, 5, ST[k > 6 ? 5 : 3]); }
  };
  let y = Y + 2; const R0 = [47, 40, 34, 28, 22, 16], HH = [54, 46, 42, 38, 34, 28];
  R0.forEach((r, n) => { if (n) for (const g of [-1, 1]) { const x = X + g * (r + 3); P.poly([[x - 3, y - 22], [x + 3, y - 22], [x + g * 5 + 2, y + 2], [x + g * 5 - 4, y + 2]], ST[g < 0 ? 4 : 1], ST[0]); P.poly([[x - 5, y - 21], [x + 5, y - 21], [x, y - 36]], RF[g < 0 ? 2 : 1], RF[0]); P.rect(x - 2, y - 24, 1, 3, RF[3]); } storey(y, r, HH[n], n); y -= HH[n]; }); // buttresses and little spires on every step
  P.rect(X - 13, Y - 15, 27, 34, ST[0]); P.ellipse(X, Y - 15, 13, 12, ST[0]); P.rect(X - 11, Y - 14, 23, 32, ST[5]); P.ellipse(X, Y - 15, 11, 10, ST[5]); P.rect(X - 8, Y - 12, 17, 30, EM[0]); P.ellipse(X, Y - 13, 8, 8, EM[0]); P.rect(X - 5, Y - 8, 11, 26, EM[1]); P.ellipse(X, Y - 8, 5, 6, EM[1]); P.rect(X - 2, Y - 3, 5, 21, EM[2]); // the gate
  for (const g of [-1, 1]) { P.rect(X + g * 19 - 1, Y - 2, 3, 18, ST[1]); lights.push([X + g * 19, Y - 5]); }
  for (let k = 0; k < 5; k++) { const a = Math.PI + (k / 4) * Math.PI, x = Math.round(X + Math.cos(a) * 15), b = Math.round(y - Math.sin(a) * -5), h = k === 2 ? 0 : 26 - (k % 2) * 8; if (h) P.poly([[x - 3, b + 4], [x + 3, b + 4], [x + Math.sign(X - x) * 4, b - h]], ST[k < 2 ? 4 : 2], ST[0]); } // claws round the crystal
  return { c, lights, cap: y };
}
function bakeIslet(r, kind) {
  const c = document.createElement('canvas'); c.width = r * 2 + 6; c.height = r * 4 + 12;
  const P = mkPix(c.getContext('2d')), X = r + 3, Y = r * 2 + 4; rock(P, X, Y, r, Math.round(r * 0.38), r * 1.15, r * 13 + kind);
  if (kind === 0) for (const [x, h] of [[-0.35, 1.1], [0.1, 1.6], [0.45, 0.8]]) { const w = Math.max(2, Math.round(r * 0.16)), q = Math.round(X + x * r), t = Math.round(h * r * 0.8); P.poly([[q - w, Y], [q - w, Y - t + w], [q, Y - t - w], [q + w, Y - t + w], [q + w, Y]], EM[1], EM[0]); P.rect(q - w + 1, Y - t + w, 1, t - w, EM[3]); }
  if (kind === 1) { // a dead listening post: mast, dish, one lamp still on
    const q = Math.round(X - r * 0.15), t = Math.round(r * 1.25); P.rect(q - 1, Y - t, 3, t + 1, ST[0]); P.rect(q, Y - t, 1, t, ST[4]); for (const g of [-1, 1]) P.line(q, Y - t * 0.4, q + g * r * 0.3, Y, ST[3]);
    P.ellipse(q + r * 0.12, Y - t, r * 0.42, r * 0.3, ST[0]); P.ellipse(q + r * 0.12, Y - t, r * 0.34, r * 0.23, ST[4]); P.ellipse(q + r * 0.2, Y - t + 1, r * 0.22, r * 0.15, ST[2]); P.rect(q + r * 0.12, Y - t - 1, 3, 2, EM[2]);
    P.poly([[X + r * 0.3, Y + 2], [X + r * 0.45, Y - r * 0.5], [X + r * 0.7, Y + 1]], ST[3], ST[0]);
  }
  if (kind === 2) { const w = Math.round(r * 0.34), t = Math.round(r * 1.35); P.rect(X - w - 1, Y - t, w * 2 + 3, t + 2, ST[0]); P.rect(X - w, Y - t + 1, w * 2 + 1, t, ST[3]); P.rect(X - w, Y - t + 1, w, t, ST[4]); for (let i = 0; i < t; i += 4) P.rect(X - w, Y - i, w * 2 + 1, 1, ST[2]); P.rect(X - w - 2, Y - t - 2, w * 2 + 5, 3, ST[5]); P.rect(X - 1, Y - t * 0.6, 3, 5, EM[2]); }
  return { c, r, Y };
}
// [from the tower, size, what stands on it, chained to the big island]
const ISLETS = [[-104, -118, 21, 2, 1], [96, -84, 27, 0, 1], [92, -206, 19, 1], [-78, -262, 15, 0], [-132, 40, 14, 1, 1], [106, 78, 13, 0, 1], [58, -300, 12, 2], [-196, -352, 17, 1], [-1206, -110, 13, 2], [-1010, -40, 12, 0]];

// a heap of cloud, lit from the upper left: w x h px, one of the ramps below
const FAIR = ['#7d9dba', '#a0b9cd', '#c4d4dc', '#e6e8e2', '#fffbee'], STORM = ['#191a2c', '#2a2c47', '#414666', '#626a8e', '#8f9aba'];
function bakeCloud(w, h, ramp, seed) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const P = mkPix(c.getContext('2d')), balls = [];
  for (let i = 0; i < 46; i++) { const u = hash(seed + i * 3) * 2 - 1, top = (1 - u * u) * (0.55 + 0.45 * Math.sin(u * 5 + seed)), e = hash(seed + i * 5), r = h * (0.1 + 0.13 * hash(seed + i * 7) + 0.12 * top * (1 - e)); balls.push([w / 2 + u * (w / 2 - r - 1), h - r * 0.8 - e * top * (h - r * 2.2), r, e]); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let z = -1e9, l = 0; for (const [bx, by, r, e] of balls) { const dx = (x - bx) / r, dy = (y - by) / r, q = 1 - dx * dx - dy * dy; if (q <= 0) continue; const n = Math.sqrt(q), k = n * r - e * h * 0.3; if (k > z) { z = k; l = -dx * 0.4 - dy * 0.65 + n * 0.2; } }
    if (z > -1e8) P.px(x, y, ramp[clamp(Math.round(2.6 + l * 2 - (y / h) * 2 + (((x + y * 2) & 3) - 1.5) * 0.16), 0, 4)]);
  }
  return c;
}

export function createBaseView(canvas, shipClass = 5) {
  const ctx = canvas.getContext('2d');
  const newBuf = () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; };
  // buf = the visible slice of the world at 1:1; big = the same picture enlarged to whole pixels before the final fit
  const buf = newBuf(), big = newBuf(), bayBuf = newBuf(), dark = newBuf(), doll = newBuf();
  const bg = buf.getContext('2d'), bigG = big.getContext('2d'), bayG = bayBuf.getContext('2d');
  const D = mkPix(bg), S = mkPix(ctx);
  const BAY_H = 160;
  let BAY_W = 280;
  let ready = false;
  // the ship: where everything stands (at once) and its two pictures (once they are here)
  let ship = layout(shipClass), hull = null, stuff = null, asked = 0;
  const dim = (im, c) => { c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.62; g.fillStyle = C.sl[1]; g.fillRect(0, 0, c.width, c.height); return c; };
  function takeShip(n) {
    asked = n; const a = load(`kapal${n}`), b = load(`kapal${n}p`);
    return Promise.all([a.decode(), b.decode()]).then(() => {
      if (asked !== n) return; // a newer class was asked for meanwhile
      const moved = ship.n !== n; ship = layout(n); hull = a; stuff = b;
      dim(b, dark); // dimmed copy of the building sprites for locked buildings
      if (moved) { hovered = null; smoke.length = 0; rest(); cam.x = cam.tx; cam.y = cam.ty; cam.zoom = cam.tzoom; }
    });
  }
  const darkFleet = newBuf();
  Promise.all([artReady, takeShip(shipClass).then(() => true, () => false)]).then(([a, b]) => {
    ready = a && b;
    if (!ready) return;
    dim(art.parts, darkFleet);
    wake();
  });

  let W = 1, H = 1, dpr = 1;
  let viewName = 'hangar';
  let focus = null, fine = null;
  let paused = false, covered = false, still = false;
  let raf = 0, lastTs = 0, t = 0;

  const cam = { x: 0, y: 0, zoom: 0.5, tx: 0, ty: 0, tzoom: 0.5 };
  const bay = { by: null, grade: 'C', label: '', banner: C.rd[3], flare: 0, revealT: 0, revealCol: C.oc[4], wip: null };

  let squad = [];
  let parked = [];                                    // machines in the garage bays, each kept as a finished little picture
  const parkArt = new Map();
  let unlockedSlots = 5;
  let clan = null;
  let badges = { ops: false, boss: false, gacha: false };
  let locks = {};
  let hovered = null;
  let sky = art.sky, earth = false;                   // the backdrop the player picked: deep space, or the sea and sky of earth
  let photo = false;                                  // clean screen: no words, no tags, camera on the stage
  let event = null;                                   // this week's EVENT BOSS, in a storm of its own below the stern
  const EVZ = { id: 'event', x: 0, y: 0, foot: 0, k: 2, rx: 130, ry: 105, col: '#ff5cf0', action: { type: 'go', target: 'event' } };
  // the tournament arena on its own floating rock, left of the ship under the event strips
  const ISL = { id: 'arena', x: 0, y: 0, rx: 62, ry: 62, col: C.oc[4], action: { type: 'go', target: 'arena' } };
  const isle = bakeIsle();
  const TOW = { id: 'expo', x: 0, y: 0, rx: 74, ry: 190, short: 'EXPEDITION', label: 'MENARA EXPEDITION', sub: 'DUNGEON', col: EM[2], action: { type: 'go', target: 'expo' } };
  const tower = bakeTower(), islets = ISLETS.map(([x, y, r, k, chain], i) => ({ x, y, chain, ph: i * 1.7, ...bakeIslet(r, k) }));
  const clouds = [[190, 58, 60, 5], [130, 40, 330, 8], [240, 74, 700, 6], [110, 34, 150, 11]].map(([w, h, y, spd], i) => ({ c: bakeCloud(w, h, FAIR, 3 + i * 9), y, spd, ph: i * 430 })), storm = [0, 1, 2].map((i) => bakeCloud(96 + i * 14, 46 + i * 5, STORM, 5 + i * 11));
  let actionCb = null;
  const ripples = [];
  const smoke = [];
  const sparks = [];

  // traffic: squads marching along the runway, trucks on the service road, supply drones, an escort fleet
  const trucks = Array.from({ length: 7 }, (_, i) => ({ v: i % 2 ? 317 : 325, dir: i % 2 ? -1 : 1, ph: i / 7, spd: 0.022 + (i % 3) * 0.004, ramp: ['ol', 'nv', 'bz'][i % 3] }));
  const escorts = [
    { x: 150, y0: 250, spd: 6, kind: 'cruiser' }, { x: 900, y0: 520, spd: 9, kind: 'escort' },
    { x: 330, y0: 300, spd: 11, kind: 'corvette' }, { x: 372, y0: 318, spd: 11, kind: 'corvette' },
    { x: 260, y0: 960, spd: 8, kind: 'escort', near: true }, { x: 1080, y0: 1240, spd: 7, kind: 'cruiser', near: true },
  ];

  function resize() {
    // turned 90deg (body.forced): the on-screen rect has width and height swapped, so use the layout size
    const r = document.body.classList.contains('forced') ? { width: canvas.clientWidth, height: canvas.clientHeight } : canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width || window.innerWidth));
    H = Math.max(1, Math.round(r.height || window.innerHeight));
    dpr = hemat() ? 1 : Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    // the hangar close-up keeps square pixels: its width follows the screen shape
    BAY_W = clamp(Math.round((BAY_H * W) / H), 90, art.bay.naturalWidth || 440);
    bayBuf.width = BAY_W; bayBuf.height = BAY_H;
  }
  // resting camera; short phone screens slide over so the leader stands clear of the top-right buttons
  const homeX = () => ship.cam.x + (H < 500 ? 72 : 38) * ship.q - (ship.road ? 0 : 52), homeY = () => ship.cam.y - (H < 500 ? 62 : 14) * ship.q;
  const rest = () => { cam.tzoom = fitZoom(); cam.tx = homeX(); cam.ty = homeY(); };
  resize(); rest();
  cam.zoom = cam.tzoom; cam.x = cam.tx; cam.y = cam.ty;
  const ro = new ResizeObserver(() => { resize(); wake(); });
  ro.observe(canvas);
  onHemat(() => { resize(); wake(); });

  // zoom that frames the carrier, the tower beside it and the boss behind it (class 5: ~1370x800 world px); short phone screens stay closer
  function fitZoom() {
    const baseSc = Math.max(W / 468, H / 270);
    return clamp(Math.min(W / (baseSc * 1370), H / (baseSc * 800)), H < 500 ? 0.35 : 0.2, 0.75) / ship.q;
  }
  function mapTransform() {
    const sc = Math.max(W / 468, H / 270) * cam.zoom;
    return { sc, ox: W * 0.5 - cam.x * sc, oy: H * 0.5 - cam.y * sc };
  }
  function placeIsle() { // a fixed spot of the resting view, so it stands free on every screen shape
    const sc = Math.max(W / 468, H / 270) * fitZoom(), low = H < 500;
    EVZ.k = low ? 1.6 : 2.1; EVZ.x = Math.round(homeX() + ((low ? 112 : 172) - W / 2) / sc); EVZ.foot = Math.round(homeY() + (H - (low ? 46 : 92) - H / 2) / sc); EVZ.y = EVZ.foot - EVZ.k * 48;
    ISL.x = Math.round(homeX() + ((low ? 74 : W < H * 1.3 ? 94 : 132) - W / 2) / sc); ISL.y = Math.round(homeY() + ((low ? 206 : 390) - H / 2) / sc);
  }
  function screenToWorld(sx, sy) {
    const { sc, ox, oy } = mapTransform();
    return { x: (sx - ox) / sc, y: (sy - oy) / sc };
  }
  function clampCam() {
    const { sc } = mapTransform();
    const padX = Math.max(24, 600 * ship.q - (W * 0.5) / sc + 90);
    const padY = Math.max(18, 400 * ship.q - (H * 0.5) / sc + 22);
    cam.tx = clamp(cam.tx, ship.cam.x - padX, ship.cam.x + padX);
    cam.ty = clamp(cam.ty, ship.cam.y - padY, ship.cam.y + padY);
  }

  const isLocked = (id) => !!locks[id]?.locked;
  const bobY = () => Math.round(Math.sin(t * 1.25) * 2);
  const airY = () => Math.round(Math.sin(t * 2.0) * 3);

  function hitTest(sx, sy) {
    if (viewName !== 'hangar' || photo) return null;
    const p = screenToWorld(sx, sy), bob = bobY();
    const inside = (z, y) => ((p.x - z.x) / z.rx) ** 2 + ((p.y - y) / z.ry) ** 2 <= 1;
    if (inside(ISL, ISL.y - 12)) return { kind: 'zone', zone: ISL };
    if (event && inside(EVZ, EVZ.y)) return { kind: 'zone', zone: EVZ };
    if (inside(TOW, TOW.y - 120)) return { kind: 'zone', zone: TOW };
    if (inside(ship.byId.airship, ship.byId.airship.y + airY())) return { kind: 'zone', zone: ship.byId.airship };
    for (let i = 0; i < ship.pads.length; i++) {
      const pd = ship.pads[i], k = ship.k;
      if (((p.x - pd.x) / (i ? 30 * k : 38 * k)) ** 2 + ((p.y - (pd.y - (i ? 28 : 40) * k + bob)) / (i ? 40 * k : 54 * k)) ** 2 <= 1) return { kind: 'pad', idx: i, unit: squad[i] || null, locked: i >= unlockedSlots, x: pd.x, y: pd.y + bob };
    }
    for (const z of ship.hit) if (z.id !== 'airship' && inside(z, z.y + bob)) return { kind: 'zone', zone: z };
    return null;
  }

  // stern engine plume blowing aft (down-left along -u): turbulent layered flame (white core -> cyan -> blue),
  // shock diamonds, drifting embers and a heat glow round the bell; s scales it with the engine bell
  function drawExhaust(x, y, s = 1) {
    const len = (54 + Math.sin(t * 13 + y) * 6) * s;
    const H = 11 * s;
    bg.save();
    bg.globalCompositeOperation = 'lighter';
    const gr = bg.createRadialGradient(x, y, 1, x, y, 28 * s);
    gr.addColorStop(0, 'rgba(90, 200, 255, 0.42)');
    gr.addColorStop(1, 'rgba(40, 90, 255, 0)');
    bg.fillStyle = gr;
    bg.fillRect(x - 30 * s, y - 30 * s, 60 * s, 60 * s);
    bg.restore();
    const layers = [[1, 1, C.cy[0]], [0.88, 0.8, C.cy[2]], [0.7, 0.6, C.cy[3]], [0.48, 0.4, C.cy[4]], [0.26, 0.22, '#ffffff']];
    for (const [lk, wk, col] of layers) {
      const L = len * lk, N = 14, top = [], bot = [];
      for (let i = 0; i <= N; i++) {
        const f = i / N, d = L * f;
        const prof = Math.pow(1 - f, 0.75) * (0.8 + 0.4 * Math.sin(f * 3.1));
        const n = Math.sin(f * 11 - t * 34 + y * 0.3 + lk * 5) * 0.2 + Math.sin(f * 23 - t * 51 + lk * 9) * 0.12;
        const w = H * wk * prof * (1 + n);
        const cx = x - d, cy = y + d * 0.5;
        top.push([Math.round(cx), Math.round(cy - w)]);
        bot.push([Math.round(cx), Math.round(cy + w)]);
      }
      D.poly([...top, ...bot.reverse()], col);
    }
    // flame licks breaking off the tip
    for (let k = 0; k < 3; k++) {
      const f = (t * 2.3 + k / 3 + y * 0.013) % 1;
      const d = len * (0.85 + f * 0.35), w = Math.max(1, Math.round(H * 0.35 * (1 - f)));
      D.rect(Math.round(x - d), Math.round(y + d * 0.5 - w + Math.sin(k * 5 + t * 9) * 3), 2, w * 2, f < 0.4 ? C.cy[2] : C.cy[0]);
    }
    // shock diamonds riding the core
    for (let k = 1; k <= 3; k++) {
      const d = len * 0.08 * k + ((t * 50) % 3);
      D.rect(Math.round(x - d), Math.round(y + d * 0.5) - 1, 2, 2, '#ffffff');
    }
    // embers
    for (let k = 0; k < 7; k++) {
      const f = (t * 1.6 + k * 0.173 + y * 0.01) % 1;
      const d = len * (0.55 + f * 0.75);
      const off = Math.sin(k * 7.3 + t * 3) * H * (0.4 + f);
      D.rect(Math.round(x - d), Math.round(y + d * 0.5 + off), 1, 1, f < 0.5 ? C.cy[4] : C.cy[2]);
    }
  }

  const blink = (sp, ph = 0) => Math.sin(t * sp + ph) > 0;
  const lamp = (p, on, ramp, r = 1) => D.rect(p[0] - r, p[1] - r, r * 2, r * 2, on ? C[ramp][5] : C[ramp][2]);
  const ringAt = (p, r, col) => { bg.strokeStyle = col; bg.lineWidth = 1; bg.beginPath(); bg.ellipse(p[0] + 0.5, p[1] + 0.5, r, r * 0.5, 0, 0, Math.PI * 2); bg.stroke(); };

  function drawShip(e) {
    const [, , ox, oy, sx, sy, w, h] = FLEET[e.kind];
    const x = Math.round(e.x), y = Math.round(e.y0 * ship.q - e.x * 0.5);
    bg.drawImage(art.parts, sx, sy, w, h, x + ox, y + oy, w, h);
    const tl = 6 + Math.round((Math.sin(t * 15 + e.x) + 1) * 2); // short engine trail
    for (let k = 0; k < tl; k++) D.rect(x + ox - k * 2, y + oy + Math.round(h * 0.72) + k, 2, k < 3 ? 2 : 1, k < 3 ? C.cy[4] : C.cy[2]);
  }

  const isleY = () => Math.round(Math.sin(t * 1.1 + 2) * 3);
  function drawIsle() {
    const x = ISL.x, y = ISL.y + isleY();
    bg.save(); bg.globalCompositeOperation = 'lighter'; // its engine glow
    const gr = bg.createRadialGradient(x, y + 46, 2, x, y + 46, 46); gr.addColorStop(0, 'rgba(90, 200, 255, 0.5)'); gr.addColorStop(1, 'rgba(40, 90, 255, 0)'); bg.fillStyle = gr; bg.fillRect(x - 46, y, 92, 92); bg.restore();
    for (let i = 0; i < 5; i++) { const a = t * 0.3 + i * 1.26, rx = Math.round(x + Math.cos(a) * 62), ry = Math.round(y + 24 + Math.sin(a) * 12 + Math.sin(t + i) * 2), z = 2 + (i % 3); D.rect(rx - z, ry - z, z * 2, z * 2, C.sl[1]); D.rect(rx - z, ry - z, z * 2 - 1, z, C.sl[3]); }
    bg.drawImage(isle, x - 65, y - 50);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.8 + (i % 3) * 0.07; if (Math.sin(t * 5 + i * 9) > 0.6) D.rect(Math.round(x + Math.cos(a) * 40 * r), Math.round(y - 12 + Math.sin(a) * 18 * r), 1, 1, C.iv[5]); } // camera flashes in the stands
    for (const s of [-1, 1]) { // two machines at it on the arena floor
      const k = Math.max(0, Math.sin(t * 2.2 + s)), fx = x + s * (15 - Math.round(k * 4)), fy = y - 7, c = s < 0 ? C.cy : C.rd;
      D.rect(fx - 3, fy - 6, 6, 5, c[3]); D.rect(fx - 2, fy - 8, 4, 2, c[5]); D.rect(fx - 3, fy - 1, 2, 2, C.sl[4]); D.rect(fx + 1, fy - 1, 2, 2, C.sl[4]);
    }
    const q = (t * 1.6) % 1; if (q < 0.5) D.rect(Math.round(x - 10 + q * 40), y - 11, 4, 1, C.cy[5]); else D.rect(Math.round(x + 10 - (q - 0.5) * 40), y - 10, 4, 1, C.oc[5]);
    for (const s of [-1, 1]) { bg.fillStyle = s < 0 ? C.cy[4] : C.rd[4]; bg.globalAlpha = 0.16; const a = Math.sin(t * 0.6 + s) * 10; bg.beginPath(); bg.moveTo(x + s * 40 - 1, y - 30); bg.lineTo(x + s * 52 + a - 6, y - 78); bg.lineTo(x + s * 52 + a + 6, y - 78); bg.lineTo(x + s * 40 + 1, y - 30); bg.fill(); bg.globalAlpha = 1; }
  }

  const towY = () => Math.round(Math.sin(t * 0.8 + 1) * 3);
  function drawTower() {
    const x = TOW.x, y = TOW.y + towY(), lk = isLocked('expo'), tip = y - (TW.y - tower.cap) - 20;
    const glow = (gx, gy, r, a) => { const gr = bg.createRadialGradient(gx, gy, 1, gx, gy, r); gr.addColorStop(0, `rgba(255, 190, 80, ${a})`); gr.addColorStop(1, 'rgba(200, 90, 20, 0)'); bg.fillStyle = gr; bg.fillRect(gx - r, gy - r, r * 2, r * 2); };
    for (const q of islets) { // small islands, some chained to the big one
      const ix = x + q.x, iy = TOW.y + q.y + Math.round(Math.sin(t * 0.9 + q.ph) * 4);
      if (q.chain) { const ex = x + Math.sign(q.x) * 80, ey = y + 8; for (let i = 0; i <= 26; i++) { const k = i / 26, cx = ix + (ex - ix) * k, cy = iy + 4 + (ey - iy - 4) * k + Math.sin(k * Math.PI) * 16; D.rect(cx - 1, cy - 1, i % 2 ? 2 : 3, i % 2 ? 3 : 2, i % 2 ? ST[2] : ST[4]); } }
      bg.drawImage(q.c, ix - q.r - 3, iy - q.Y);
    }
    bg.save(); bg.globalCompositeOperation = 'lighter'; glow(x, y + 60, 90, 0.22); glow(x, tip, 60, lk ? 0.2 : 0.5 + Math.sin(t * 2) * 0.1);
    if (!lk) for (const [w, a] of [[9, 0.1], [4, 0.2], [1, 0.5]]) { bg.fillStyle = `rgba(255, 190, 80, ${a})`; bg.fillRect(x - w, tip - 420, w * 2 + 1, 420); } // light from the spire
    bg.restore();
    const rune = (front) => { for (let i = 0; i < 14; i++) { const a = t * 0.45 + (i / 14) * Math.PI * 2; if (Math.sin(a) > 0 === front) { const rx = Math.round(x + Math.cos(a) * 58), ry = Math.round(y - 150 + Math.sin(a) * 17); D.rect(rx - 1, ry - 2, 3, 5, i % 3 ? EM[2] : EM[3]); D.rect(rx, ry - 1, 1, 3, EM[1]); } } };
    rune(false);
    bg.drawImage(tower.c, x - TW.x, y - TW.y);
    const cy = tip + Math.round(Math.sin(t * 2.2) * 2); // the crystal
    D.poly([[x, cy - 15], [x + 7, cy], [x, cy + 13], [x - 7, cy]], lk ? ST[3] : EM[2], lk ? ST[1] : EM[0]); D.poly([[x, cy - 13], [x, cy + 11], [x - 5, cy]], lk ? ST[4] : EM[3]);
    tower.lights.forEach(([lx, ly], i) => { if (Math.sin(t * 7 + i * 5) > 0.55) D.rect(x - TW.x + lx - 1, y - TW.y + ly - 2, 3, 4, EM[3]); });
    for (let i = 0; i < 12; i++) { const k = (t * 0.12 + i / 12) % 1, a = i * 2.4 + t * 0.5; D.rect(Math.round(x + Math.cos(a) * (70 - k * 45)), Math.round(y + 10 - k * 260), 2, 2, k > 0.7 ? EM[1] : EM[2]); } // sparks climbing the tower
    for (const [fx, n] of [[-58, 5], [64, 4]]) for (let i = 0; i < 40; i++) { const f = (i * 3 + t * 46) % 60; if (i % 3) D.rect(x + fx + (i % n), y + 28 + f, 1, 3, f > 42 ? EM[0] : i % 2 ? EM[1] : EM[2]); } // glowing dust pouring off the edge
    rune(true);
  }

  // the EVENT BOSS holds a storm of its own: dark cloud turning round it, lit from inside by its colour
  function drawLair() {
    const low = H < 500, x = EVZ.x, y = EVZ.foot, k = EVZ.k;
    const gr = bg.createRadialGradient(x, y - 50, 8, x, y - 50, 190); gr.addColorStop(0, 'rgba(22, 20, 44, 0.85)'); gr.addColorStop(0.6, 'rgba(30, 32, 62, 0.45)'); gr.addColorStop(1, 'rgba(30, 40, 80, 0)'); bg.fillStyle = gr; bg.fillRect(x - 190, y - 240, 380, 380);
    const N = hemat() ? 7 : 15, puff = Array.from({ length: N }, (_, i) => { const a = t * 0.16 + (i / N) * Math.PI * 2; return { i, s: Math.sin(a), x: x + Math.cos(a) * 118 * (low ? 0.9 : 1) }; }).sort((a, b) => a.s - b.s);
    const put = (q) => { const c = storm[q.i % 3]; bg.drawImage(c, Math.round(q.x - c.width / 2), Math.round(y - 14 + q.s * 20 - c.height / 2 + Math.sin(t + q.i) * 2)); };
    const bolt = (n, dy) => { const q = t * 0.9 + n * 0.37, f = q % 1, h = Math.floor(q) * 13 + n * 7; if (f > 0.16 || (f > 0.05 && f < 0.09)) return; let bx = x + (hash(h) - 0.5) * 220, by = y + dy; for (let i = 0; i < 7; i++) { const nx = bx + (hash(h + i * 3) - 0.5) * 26, ny = by + 7 + hash(h + i) * 7; D.line(bx - 1, by, nx - 1, ny, event.col); D.line(bx, by, nx, ny, '#ffffff'); D.line(bx + 1, by, nx + 1, ny, event.col); bx = nx; by = ny; } };
    puff.filter((q) => q.s < 0).forEach(put); bolt(0, -90); bolt(1, -110);
    bg.save(); bg.globalCompositeOperation = 'lighter'; bg.globalAlpha = 0.34 + Math.sin(t * 2) * 0.08; const g2 = bg.createRadialGradient(x, y - 16, 4, x, y - 16, 110); g2.addColorStop(0, event.col); g2.addColorStop(1, 'rgba(0, 0, 0, 0)'); bg.fillStyle = g2; bg.fillRect(x - 110, y - 126, 220, 180); bg.restore();
    drawEvent(bg, event.key, x, y - 6, { k, t });
    puff.filter((q) => q.s >= 0).forEach(put); bolt(2, 6);
  }

  // what each structure does while you watch it: L = its own (u, v, z) projector
  const flash = (p, r) => { D.disc(p[0], p[1], r, C.oc[4]); D.disc(p[0], p[1], Math.ceil(r / 2), C.iv[5]); };
  const LIVE = {
    comms(L) {
      const [mx, my] = L(0, 2, 146), wf = Math.round(Math.sin(t * 5.2) * 1.4), b = bay.banner || C.rd[3];
      D.rect(mx + 1, my, 7, 7, b); D.rect(mx + 8, my + wf, 6, 7, b); D.rect(mx + 3, my + 2, 3, 3, C.iv[5]);
      lamp([mx, my - 2], blink(6), 'rd');
      const sh = ((t * 26) % 150) - 38; // glint sliding along the bridge slit
      if (sh < 38) { const g = L(sh, 18, 98.5); D.rect(g[0], g[1] - 1, 2, 3, C.cy[5]); }
    },
    armory(L) { const k = (t * 0.16) % 1; lamp(L(8, -10, 60), blink(4), 'rd'); if (k < 0.02) for (const u of [-7, 7]) flash(L(u, 68, 32), 7); },
    foundry(L) {
      for (let i = 0; i < 4; i++) if (Math.sin(t * (19 + i * 3) + i) > 0.1 && Math.sin(t * 0.9 + i * 1.7) > -0.2) { // welders on every cell
        const p = L(-42 + i * 28.2 + Math.sin(t * 1.3 + i) * 7, 8, 14 + ((i * 7) % 18)); D.rect(p[0] - 1, p[1] - 1, 2, 2, C.cy[5]);
        for (let k = 0; k < 3; k++) D.rect(p[0] + Math.round(Math.sin(k * 5 + t * 31) * 4), p[1] + ((t * 40 + k * 5) % 9), 1, 1, C.oc[5]);
      }
    },
    bossbeacon(L) {
      const p = L(-14, 4, 74), sw = Math.round(((t * 0.5) % 1) * 44) - 22; // scan line across the array
      for (let k = -20; k <= 20; k += 2) { const q = L(-9 + k * 0.38, 2 + k * 0.92, 74 + sw * 0.8); D.rect(q[0], q[1], 1, 1, C.rd[5]); }
      const f = (t * 0.5) % 1; bg.globalAlpha = 1 - f; ringAt(p, 10 + f * 30, C.rd[4]); bg.globalAlpha = 1;
    },
    infinite(L) {
      const ph = t * 4;
      for (let k = 0; k < 6; k++) {
        const rr = 27 - k * 4.6, pts = [];
        for (let i = 0; i < 18; i++) { const a = Math.PI / 6 + (i / 18) * Math.PI * 2, hex = 0.9 + 0.1 * Math.cos(a * 6 - Math.PI), w = rr * (k ? 1 + 0.08 * Math.sin(a * 3 + ph + k) : hex); pts.push(L(0, w * Math.cos(a), 40 + w * Math.sin(a))); }
        D.poly(pts, C.vi[[0, 1, 2, 3, 4, 5][k]]);
      }
      for (let i = 0; i < 7; i++) { const a = -t * 2.4 + i * 0.9, r = 24 - ((t * 9 + i * 5) % 22), p = L(0, r * Math.cos(a), 40 + r * Math.sin(a)); D.rect(p[0], p[1], 2, 1, C.iv[5]); }
    },
    sim(L) { // the drill: tracer fire between the two machines
      const k = (t * 1.8) % 1; if (Math.sin(t * 0.8) > -0.3) { const a = L(-10 + k * 14, 4 - k * 11, 20), b = L(-7 + k * 14, 2 - k * 11, 20); D.line(a[0], a[1], b[0], b[1], C.cy[5]); if (k > 0.88) flash(L(4, -7, 20), 3); }
    },
    depot(L) { for (let i = 0; i < 3; i++) { const p = L(-31 + i * 29, 3, 22); lamp(p, blink(3, i), 'rd'); } },
    launch(L) { lamp(L(0, 0, 111), blink(5), 'rd'); const v = ((t * 20) % 60) - 18; if (v < 18) { const g = L(-20, v, 80); D.rect(g[0], g[1] - 1, 2, 3, C.cy[5]); } },
    gun(L, n) { if (Math.sin(t * 0.9 + n * 1.7) > 0.992) flash(L(40, 0, 13), 5); },
    shield(L, n) { const f = (t * 0.4 + n * 0.3) % 1; bg.globalAlpha = 0.7 * (1 - f); ringAt(L(0, 0, 30 - f * 20), 6 + f * 20, C.cy[4]); bg.globalAlpha = 1; },
    mast(L) { lamp(L(0, 0, 36), blink(4), 'rd', 2); },
    post(L, n) { lamp(L(0, 0, 19), blink(2.5, n), 'cy'); },
  };

  // squad machine on the stage; the better its grade, the bigger the show
  const sized = (i) => (i ? 0.95 : 1.25) * ship.k; // machines grow with the stage they stand on
  const auraOf = (u, i) => ({ H: auraH(u.by, sized(i)), wide: isWide(u.by), tilt: 0.5, t: hemat() ? i * 0.37 : t + i * 0.37, still: still && !hemat() }); // MODE HP KENTANG: one picture of the loop
  // every aura goes down before the first machine, so no aura ever covers a neighbour
  function drawPadAura(i, bob) {
    const pd = ship.pads[i], x = pd.x, y = pd.y + bob, u = squad[i];
    if (i >= unlockedSlots || !u?.by) return;
    drawAura(bg, auraKey(u.grade, u.by), x, y, auraOf(u, i));
    if (u.grade === 'GOD') drawSpirit(bg, u.by, x, y, { scale: sized(i), t, draw: ghostArt(u.by) });
  }
  function drawPad(i, bob) {
    const pd = ship.pads[i], x = pd.x, y = pd.y + bob, u = squad[i] || null, lk = i >= unlockedSlots, r = (i ? 15 : 21) * ship.k;
    if (lk) return;
    const hov = hovered?.kind === 'pad' && hovered.idx === i, lv = u?.by ? RANK[u.grade] ?? 0 : -1, col = (lv >= 0 && GRADE_COL[u.grade]) || PAD_COL[i], H0 = (i ? 88 : 116) * (!u?.by || artFor(u.by) ? 1 : 0.66), cy = y - Math.round(H0 * 0.52);
    const f = (t * 0.7 + i * 0.2) % 1;
    bg.globalAlpha = 0.8 * (1 - f); ringAt([x, y], r * (0.5 + f) * 1.3, col); bg.globalAlpha = 1;
    if (hov) { ringAt([x, y], r * 1.9, C.iv[5]); ringAt([x, y], r * 1.9 - 1, C.iv[5]); }
    if (!u) for (let k = 0; k < 8; k++) { const a = t * 0.6 * (i % 2 ? -1 : 1) + (k / 8) * Math.PI * 2; D.rect(Math.round(x + Math.cos(a) * r * 1.42), Math.round(y + Math.sin(a) * r * 0.71), 2, 1, k % 2 ? C.iv[5] : col); }
    // MODE HP KENTANG shrinks the whole deck, but machines only come in a few ready sizes: painted at full size first, then shrunk with the rest
    const low = hemat(), body = (g, a, b) => drawMecha2D(g, u.by, { x: a, y: b, scale: sized(i), t: t + i * 1.7, state: low ? 'idle' : 'pajang', grade: u.grade, aura: false, shadow: true });
    if (u?.by) { if (low && !u.by.event) { doll.width = 440; doll.height = 340; body(doll.getContext('2d'), 220, 290); bg.drawImage(doll, x - 220, y + 1 - 290); } else body(bg, x, y + 1); drawAura(bg, auraKey(u.grade, u.by), x, y, { ...auraOf(u, i), front: true }); }
    else for (let k = 0; k < 9; k++) { const h = ((t * 14 + k * 5) % 45); D.rect(x - 14 + ((k * 13) % 29), y - Math.round(h), 1, 3, h > 32 ? C.cy[2] : col); } // empty: a call beam
    if (!i && u?.koin && !still) for (let q = 0; q < 3; q++) { // the leader earns: coins hopping off the throne
      const f = (t * 0.45 + q / 3) % 1, a = q * 2.1 + Math.floor(t * 0.45 + q / 3) * 1.7, cx = Math.round(x + Math.cos(a) * r * (0.9 + f * 0.7)), cy = Math.round(y + Math.sin(a) * r * 0.3 - Math.sin(f * Math.PI) * 30 * ship.k), w = [3, 2, 1, 2][Math.floor(t * 9 + q) % 4];
      bg.globalAlpha = f > 0.8 ? (1 - f) * 5 : 1; D.rect(cx - w - 1, cy - 4, w * 2 + 2, 8, C.oc[1]); D.rect(cx - w, cy - 3, w * 2, 6, C.oc[4]); D.rect(cx - w, cy - 3, Math.max(1, w - 1), 6, C.oc[5]); bg.globalAlpha = 1;
    }
  }
  // a machine waiting in the garage: drawn once, then only copied
  function parkPic(u) {
    const id = `${u.id}|${u.key}`; let c = parkArt.get(id); if (c) return c;
    if (parkArt.size > 60) parkArt.clear();
    c = newBuf(); c.width = 120; c.height = 96; drawMecha2D(c.getContext('2d'), u.by, { x: 60, y: 84, scale: 0.55, t: 0, state: 'idle', grade: u.grade, aura: false, shadow: false }); parkArt.set(id, c); return c;
  }

  // ---- labels: drawn on the display canvas at a whole-pixel scale, so they stay sharp at any zoom ----
  // words are kept as finished little pictures: letter by letter they were the most expensive thing on this screen
  const inked = new Map(), plates = new Map();
  function ink(s, z, c, edge) {
    const id = `${s}|${z}|${c}|${edge ? 1 : 0}`; let p = inked.get(id); if (p) return p;
    if (inked.size > 160) inked.clear();
    p = document.createElement('canvas'); p.width = Math.max(1, (measure(s) + 2) * z); p.height = 10 * z; const g = p.getContext('2d');
    if (edge) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2]]) drawText(g, s, (1 + a) * z, (1 + b) * z, z, C.sl[0]);
    drawText(g, s, z, z, z, c); inked.set(id, p); return p;
  }
  function plateTag(sx, sy, k, lines, col, { fill = C.sl[0], lockIcon = false, star = false, alert = false, up = false, point = 'down' } = {}) {
    const icon = lockIcon || star ? 8 : 0, w = Math.max(...lines.map(([s], i) => measure(s) + (i ? 0 : icon))) + (up ? 18 : 10), h = lines.length * 9 + 3;
    ctx.setTransform(k, 0, 0, k, Math.round(clamp(sx - (w * k) / 2, 2, canvas.width - w * k - 2)), Math.round(Math.max(2, sy - (point === 'down' ? (h + 4) * k : 0))));
    // a finished plate is kept as a picture (both states of its blinking light), it hardly ever changes
    const id = [lines, col, fill, lockIcon, star, alert && (blink(8) ? 2 : 1), up && (blink(6) ? 2 : 1), point].join('|'); let p = plates.get(id);
    if (!p) { if (plates.size > 160) plates.clear(); p = document.createElement('canvas'); p.width = w + 7; p.height = h + 9; const pg = p.getContext('2d'); pg.translate(1, 5); plateArt(pg, w, h, lines, col, fill, lockIcon, star, alert, up, point); plates.set(id, p); }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(p, -1, -5);
  }
  function plateArt(pg, w, h, lines, col, fill, lockIcon, star, alert, up, point) {
    const S = mkPix(pg);
    S.rect(-1, 1, w + 2, h - 2, C.sl[0]); S.rect(1, -1, w - 2, h + 2, C.sl[0]);
    S.rect(0, 1, w, h - 2, col); S.rect(1, 0, w - 2, h, col); S.rect(1, 1, w - 2, h - 2, fill); S.rect(1, 1, 2, h - 2, col);
    if (point === 'down') { S.rect(w / 2 - 3, h, 6, 1, col); S.rect(w / 2 - 2, h + 1, 4, 1, col); S.rect(w / 2 - 1, h + 2, 2, 1, col); }
    lines.forEach(([s, c], i) => {
      let x = 6;
      if (!i && lockIcon) { S.rect(x + 1, 2, 3, 2, C.oc[4]); S.rect(x + 2, 3, 1, 1, fill); S.rect(x, 4, 5, 4, C.oc[4]); S.rect(x + 2, 5, 1, 2, fill); x += 8; }
      if (!i && star) { S.rect(x + 2, 2, 1, 1, col); S.rect(x + 1, 3, 3, 1, col); S.rect(x, 4, 5, 1, col); S.rect(x + 1, 5, 3, 1, col); S.rect(x + 1, 6, 1, 1, col); S.rect(x + 3, 6, 1, 1, col); x += 8; }
      pg.imageSmoothingEnabled = false; pg.drawImage(ink(s, 1, c), x - 1, 1 + i * 9);
    });
    if (up) { const c = blink(6) ? C.oc[5] : C.oc[3], q = w - 9; S.rect(q + 2, 2, 1, 1, c); S.rect(q + 1, 3, 3, 1, c); S.rect(q, 4, 5, 1, c); S.rect(q + 1, 5, 3, 4, c); } // ready to rank up
    if (alert) { S.rect(w - 3, -5, 7, 9, C.iv[5]); S.rect(w - 2, -4, 5, 7, blink(8) ? C.rd[3] : C.rd[2]); S.rect(w, -3, 1, 3, C.iv[5]); S.rect(w, 1, 1, 1, C.iv[5]); }
  }

  function drawTags(sc, ox, oy, bob) {
    const s = sc * dpr, k = Math.round(clamp(s * 1.3, H < 500 ? dpr : 1.5, 5));
    const at = (x, y) => [(ox + x * sc) * dpr, (oy + y * sc) * dpr];
    ctx.save();
    for (let i = 0; i < ship.pads.length; i++) {
      const pd = ship.pads[i], u = squad[i], lk = i >= unlockedSlots, [x, y] = at(pd.x, pd.y + bob + (i ? 20 : 26) * ship.k);
      const lead = i === 0 && (!u || LEAD_OK.has(u.grade)); // leader seat needs grade S+ (matches rts.js canLead)
      if (lk) plateTag(x, y, k, [['', C.iv[3]]], C.dk[3], { lockIcon: true, point: '' });
      else plateTag(x, y, k, [[u ? `${gradeTag(u.grade)} ${u.lv}` : '+', C.iv[5]], ...(!i && u?.koin ? [[`+${u.koin}/JAM`, C.oc[4]]] : [])], u ? GRADE_COL[u.grade] || PAD_COL[i] : PAD_COL[i], { star: lead, point: '', up: u?.up });
    }
    const tag = (z, active) => {
      const lk = locks[z.id] || {}, air = z.id === 'airship', p = ship.iso(z.u, z.v, z.z + z.tagZ), [x, y] = at(p[0] - (ship.road ? { foundry: 40, comms: -34 }[z.id] || 0 : 0) * ship.q, p[1] + (air ? airY() - 10 : bob) + (ship.road && z.id === 'comms' ? 52 * ship.q : 0)); // two words that would touch their neighbour's
      const alert = !lk.locked && ((air && badges.ops) || (z.id === 'bossbeacon' && badges.boss) || (z.id === 'foundry' && badges.gacha) || (z.id === 'comms' && badges.kapal));
      const col = lk.locked ? C.oc[3] : z.col;
      plateTag(x, y, k, active ? [[z.label, C.iv[5]], [lk.locked ? lk.reqShort || 'TERKUNCI' : z.sub, col]] : [[z.id === 'comms' ? `KAPAL ${ROMAN[ship.n]}` : z.short, lk.locked ? C.iv[3] : C.iv[5]]], col, { lockIcon: !!lk.locked, alert, fill: active ? C.sl[1] : C.sl[0] });
    };
    const words = (s, wx, wy, z, col) => { // no plate, just words hanging in the air
      const [x, y] = at(wx, wy), X = Math.max(z * 3, Math.min(canvas.width - measure(s) * z - z * 3, Math.round(x - (measure(s) * z) / 2))), Y = Math.round(y - 9 * z);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(ink(s, z, col, true), X - z, Y - z);
    };
    const wz = Math.round(k) + (H < 500 ? 0 : 1), shine = Math.floor(t * 1.5) % 4;
    if (event) words(event.name, EVZ.x, EVZ.foot + 22, wz, shine ? event.col : C.iv[5]);
    words('TURNAMEN', ISL.x, ISL.y - 58 + isleY(), wz, shine ? C.oc[4] : C.iv[5]);
    words('EXPEDITION', TOW.x, TOW.y + (H < 500 ? 78 : 128) + towY(), wz, isLocked('expo') ? ST[4] : shine ? EM[2] : C.iv[5]);
    words(isLocked('expo') ? 'TERKUNCI' : `LANTAI ${locks.expo?.floor || 1}`, TOW.x, TOW.y + (H < 500 ? 78 : 128) + towY() + (11 * wz) / (sc * dpr), Math.max(1, wz - 1), C.iv[5]);
    const hot = hovered?.kind === 'zone' && hovered.zone !== EVZ && hovered.zone !== ISL && hovered.zone !== TOW ? hovered.zone : null;
    for (const z of ship.zones) if (z !== hot) tag(z, false);
    if (hot) tag(hot, true);
    ctx.restore();
  }

  // ---- DRAW MODE 1: THE CARRIER ----
  function drawWarshipScene() {
    const { sc, ox, oy } = mapTransform();
    const x0 = Math.floor(-ox / sc), y0 = Math.floor(-oy / sc), vw = Math.ceil(W / sc) + 2, vh = Math.ceil(H / sc) + 2;
    const low = hemat(), bw = low ? canvas.width : vw, bh = low ? canvas.height : vh; // MODE HP KENTANG paints straight at screen size: a sixth of the pixels, edges a little softer
    if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
    bg.setTransform(1, 0, 0, 1, 0, 0);
    bg.imageSmoothingEnabled = low;
    // sky: slower than the ship when the camera pans
    const SW = sky.naturalWidth, SH = sky.naturalHeight, ks = Math.max(1, Math.ceil(Math.max(vw / SW, vh / SH)));
    const pan = (c, c0, S0, v) => Math.round(clamp(S0 / 2 + (c - c0) * 0.2 - v / ks / 2, 0, S0 - v / ks));
    bg.drawImage(sky, pan(cam.x, ship.cam.x, SW, vw), pan(cam.y, ship.cam.y, SH, vh), vw / ks, vh / ks, 0, 0, bw, bh);
    if (low) bg.setTransform(sc * dpr, 0, 0, sc * dpr, ox * dpr, oy * dpr); else bg.setTransform(1, 0, 0, 1, -x0, -y0);
    if (low) { /* no far-off life */ } else if (earth) {
      for (const q of clouds) { const x = ((q.ph + t * q.spd) % 2000) - 420; bg.drawImage(q.c, Math.round(x * ship.q), Math.round(q.y * ship.q)); }
      for (let f = 0; f < 2; f++) { // birds in formation
        const x = ((t * (15 + f * 4) + f * 800) % 1900) - 300, y = (f ? 640 : 60) + Math.sin(t * 0.4 + f * 2) * 14;
        for (let i = 0; i < 7; i++) { const k = Math.ceil(i / 2), bx = Math.round(x - k * 11), by = Math.round(y + (i % 2 ? -k : k) * 6), w = Math.floor(t * 7 + i * 1.7) % 4, up = w === 0 ? -2 : w === 2 ? 1 : -1; D.rect(bx - 1, by, 3, 1, '#f4f1e4'); D.line(bx - 2, by, bx - 4, by + up, '#dfe4e2'); D.line(bx + 2, by, bx + 4, by + up, '#dfe4e2'); }
      }
    } else {
      // a battle far off: bolts crossing the dark and the odd explosion
      for (let i = 0; i < 9; i++) {
        const k = (t * (0.5 + (i % 3) * 0.16) + i * 0.37) % 1, n = Math.floor(t * (0.5 + (i % 3) * 0.16) + i * 0.37), hx = (a) => { const q = Math.sin((n + i * 31) * a) * 4375.5; return q - Math.floor(q); };
        const l = i % 2, x = (l ? 40 : 520) + hx(12.9) * 260 + (l ? 1 : -1) * k * 260, y = 20 + hx(78.2) * 190 + (hx(3.7) - 0.5) * 60 * k, col = l ? C.rd[4] : C.cy[4];
        if (k < 0.8) { D.line(x, y, x + (l ? 9 : -9), y + (hx(3.7) - 0.5) * 2, col); D.rect(Math.round(x), Math.round(y), 2, 1, C.iv[5]); }
        else if (hx(5.1) > 0.55) { const r = Math.round((k - 0.8) * 34); D.disc(x, y, r, k < 0.9 ? C.oc[4] : C.rd[2]); D.disc(x, y, Math.max(0, 3 - r), C.iv[5]); }
      }
    }
    for (const e of escorts) if (!e.near) drawShip(e);

    TOW.x = ship.tow[0]; TOW.y = ship.tow[1] + (H < 500 ? 0 : 22); drawTower();
    const bob = bobY(), P = isoAt(ship.ox, ship.oy + bob);
    bg.drawImage(hull, 0, bob);
    for (const [u, v, z, k] of ship.engines) { const [x, y] = P(u, v, z); drawExhaust(x, y, k); }

    // running lights: rim lamps chasing to the bow
    const chase = Math.floor(t * 9);
    for (let i = 0; i < 32; i++) for (const sg of [-1, 1]) if ((i + 32 - (chase % 32)) % 8 === 0) { const u = 30 + i * 30; if (u < ship.end - 38) { const p = P(u, MID + sg * (half(ship.outline, u) - 3), 6); D.rect(p[0] - 2, p[1] - 2, 4, 3, C.iv[5]); } }
    // stage of honour: energy running along the moat
    const su = (u) => ship.u0 + (u - 471) * ship.k; // along the stage
    if (ship.stage) for (const sg of [-1, 1]) for (let k = 0; k < 4; k++) { const p = P(su(462), MID + sg * (26 + ((t * 60 + k * 44) % 170)) * ship.k); D.rect(p[0] - 2, p[1] - 1, 5, 2, C.oc[5]); }
    if (!earth && !low && ship.stage) { // searchlights behind the gate, only against the dark
      bg.fillStyle = C.oc[5];
      for (const sg of [-1, 1]) {
        const p = P(su(690), MID + sg * 52 * ship.k, 4), a = Math.sin(t * 0.35 + sg) * 0.3 + sg * 0.16;
        for (const [w, al] of [[26, 0.07], [12, 0.09]]) { bg.globalAlpha = al; const ex = p[0] + Math.sin(a) * 330, ey = p[1] - Math.cos(a) * 330; bg.beginPath(); bg.moveTo(p[0] - 2, p[1]); bg.lineTo(ex - w, ey); bg.lineTo(ex + w, ey); bg.lineTo(p[0] + 2, p[1]); bg.fill(); }
      }
      bg.globalAlpha = 1;
    }
    // supply freighter on its tractor beam
    {
      const z = ship.byId.airship, ax = z.x + Math.round(Math.cos(t) * 2), ay = z.y + airY(), g = P(z.u - 20, ship.far + (ship.n > 5 ? 14 : 0), z.z), lk = isLocked('airship');
      bg.fillStyle = C.oc[4]; bg.globalAlpha = 0.2;
      bg.beginPath(); bg.moveTo(ax - 6, ay + 6); bg.lineTo(ax + 6, ay + 6); bg.lineTo(g[0] + 13, g[1]); bg.lineTo(g[0] - 13, g[1]); bg.fill();
      bg.globalAlpha = 1;
      const k = (t * 0.22) % 1, bx = Math.round(ax + (g[0] - ax) * k), by = Math.round(ay + 8 + (g[1] - ay - 12) * k);
      D.rect(bx - 5, by - 5, 10, 8, C.sl[0]); D.rect(bx - 4, by - 4, 8, 6, C.oc[2]); D.rect(bx - 4, by - 4, 8, 2, C.oc[4]);
      const [, , fx, fy, sx, sy, w, h] = FLEET.airship;
      bg.drawImage(lk ? darkFleet : art.parts, sx, sy, w, h, ax + fx, ay + fy, w, h);
      lamp([ax + 42, ay - 10], blink(4), 'rd');
    }

    // everything standing on the deck, far to near (depth = v - u)
    const items = [];
    const add = (d, fn) => items.push({ d, fn });
    ship.parts.forEach(([id, d, x, y, sx, sy, w, h, u0, v0, z0, k0], n) => add(d, () => {
      const z = ship.byId[id], lk = z && isLocked(id);
      bg.drawImage(lk ? dark : stuff, sx, sy, w, h, x, y + bob, w, h);
      if (clan && id === 'crest') { // the clan's emblem lit up in the halo gate; the gate stands along v, so the picture leans with it
        const [cx, cy] = P(u0 + 5 * k0, v0, z0 + 98 * k0), q = 0.75 + 0.25 * Math.sin(t * 1.6);
        bg.save(); bg.transform(k0, 0.5 * k0, 0, k0, cx, cy);
        bg.globalAlpha = 0.82; bg.fillStyle = '#070a12'; bg.beginPath(); bg.arc(0, 0, 49, 0, 7); bg.fill();
        bg.globalAlpha = 0.34 * q; bg.fillStyle = clan.col; bg.beginPath(); bg.arc(0, 0, 49, 0, 7); bg.fill(); bg.globalAlpha = 0.3 * q; bg.beginPath(); bg.arc(0, 0, 36, 0, 7); bg.fill();
        bg.globalAlpha = 0.9 * q; bg.strokeStyle = clan.col; bg.lineWidth = 2; bg.beginPath(); bg.arc(0, 0, 48, 0, 7); bg.stroke();
        bg.globalAlpha = 1; if (clan.img.complete && clan.img.naturalWidth) bg.drawImage(clan.img, -40, -40, 80, 80);
        bg.restore();
      }
      if (LIVE[id] && !lk) { const o = P(u0, v0, z0); LIVE[id](isoAt(o[0], o[1], k0), n); }
    }));
    const gate = Math.max(-1e4, ...ship.parts.filter((q) => q[0] === 'crest').map((q) => q[1])); // the halo gate behind the throne
    ship.pads.forEach((pd, i) => add(Math.max(gate + 1, pd.v - pd.u), () => drawPad(i, bob)));
    add(gate + 0.5, () => ship.pads.forEach((_, i) => drawPadAura(i, bob)));
    ship.bays.forEach(([u, v, z], i) => { const m = parked[i]; if (m) add(v - u + 400, () => { const [x, y] = P(u, v, z); bg.drawImage(parkPic(m), x - 60, y - 84); }); });
    if (!low && ship.road) for (const c of trucks) {
      const k = (c.ph + t * c.spd * c.dir + 10) % 1, u = 22 + k * 412;
      add(c.v - u, () => {
        const [x, y] = P(u, c.v), R0 = C[c.ramp], f = c.dir;
        for (let q = -6; q <= 6; q++) { const yy = y - Math.round(q / 2), cab = q * f > 3; D.rect(x + q, yy + 1, 1, 2, C.sl[0]); D.rect(x + q, yy - (cab ? 3 : 5), 1, cab ? 4 : 6, R0[2]); D.rect(x + q, yy - (cab ? 5 : 7), 1, 2, cab ? C.sl[4] : R0[3]); }
        D.rect(x + f * 6, y - Math.round((f * 6) / 2) - 2, 1, 2, f > 0 ? C.cy[5] : C.rd[4]);
      });
    }
    // squads in formation: marching ones pace the runway edge, the others stand guard
    if (!low) for (const q of ship.squads) {
      const cu = q.u + Math.sin(t * q.spd * Math.PI + q.ph) * q.du;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const u = cu + i * 5, v = q.v + j * 4;
        add(v - u, () => { const [x, y] = P(u, v), st = q.du ? Math.floor(t * 5 + i + j) & 1 : 0; D.rect(x - 1, y, 3, 1, C.sl[0]); D.rect(x - 1, y - 4 - st, 2, 4, i ? C.sl[4] : C.rd[3]); D.rect(x - 1, y - 5 - st, 2, 2, C.iv[5]); });
      }
    }
    // honour guard: two ranks at attention along the front terrace, rifles lit
    if (!low && ship.stage) for (const sg of [-1, 1]) for (let k = 0; k < 7; k++) {
      const v = MID + sg * (k < 4 ? 34 + k * 14 : 102 + k * 14) * ship.k, u = su(484); // gap where the front lifts stand
      add(v - u, () => { const [x, y] = P(u, v, 12.5 * ship.k); D.rect(x - 2, y, 5, 1, C.sl[0]); D.rect(x - 1, y - 6, 3, 6, k ? C.sl[4] : C.rd[3]); D.rect(x - 1, y - 8, 3, 2, C.iv[5]); D.rect(x + 2, y - 9, 1, 8, C.sl[2]); D.rect(x + 2, y - 10, 1, 1, Math.floor(t * 6) % 14 === k ? C.iv[5] : C.cy[3]); });
    }
    items.sort((a, b) => a.d - b.d);
    for (const it of items) it.fn();
    if (!low) for (const d of ship.drones) {
      const k = (Math.sin((t * d.spd + d.ph) * Math.PI * 2) + 1) / 2, [x, y] = P(d.a[0] + (d.b[0] - 60 - d.a[0]) * k, d.a[1] + (d.b[1] - d.a[1]) * k, 62 + Math.sin(t * 3 + d.ph * 9) * 2);
      D.rect(x - 6, y - 3, 12, 1, blink(40, d.ph) ? C.iv[4] : C.dk[4]); D.rect(x - 4, y - 2, 8, 4, C.sl[0]); D.rect(x - 3, y - 2, 6, 3, C.sl[4]); D.rect(x + 1, y - 1, 2, 1, C.rd[4]);
      if (d.cargo) { D.rect(x - 3, y + 2, 6, 4, C.sl[0]); D.rect(x - 2, y + 2, 4, 3, C.tl[3]); }
    }
    for (const sm of smoke) D.disc(sm.x, sm.y + bob, sm.r, sm.a > 0.4 ? C.sl[4] : sm.a > 0.2 ? C.sl[3] : C.sl[2]);
    // interceptor pair: rolls out of the rift gate, down the runway and up over the show gates
    if (!low && ship.road) {
      const k = (t % 11) / 3.2;
      if (k < 1) for (const o of [0, 1]) {
        const d = Math.max(0, k * k * 900 - o * 34), u = 66 + d, up = Math.max(0, d - 230), [x, y] = P(u, 256 + o * 16, 4 + up * 0.62);
        if (d <= 0) continue;
        if (!up) D.rect(x - 8, y + 6, 18, 1, C.sl[0]);
        for (let q = 1; q < 9; q++) D.rect(x - 6 - q * 4, y + 3 + q * 2, 4, q < 4 ? 2 : 1, q < 3 ? C.cy[5] : C.cy[3]);
        D.poly([[x + 12, y - 6], [x - 8, y - 5], [x - 10, y + 1], [x - 4, y + 6]], C.iv[4], C.sl[0]); D.line(x - 6, y + 1, x + 8, y - 5, C.sl[3]); D.rect(x - 7, y - 3, 3, 2, C.rd[3]);
      }
    }
    for (const e of escorts) if (e.near) drawShip(e);
    placeIsle(); if (event) drawLair(); drawIsle();
    // hovered building: corner brackets
    if (hovered?.kind === 'zone') {
      const z = hovered.zone, y = z.y + (z.id === 'airship' ? airY() : z === TOW ? towY() - 120 : bob), p = Math.round(Math.sin(t * 9) * 1.5), w = Math.round(z.rx * 0.85) + p, h = Math.round(z.ry * 0.85) + p, col = isLocked(z.id) ? C.oc[4] : C.iv[5];
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = z.x + a * w, cy = y + b * h; for (const [o, c] of [[1, C.sl[0]], [0, col]]) { D.rect(Math.min(cx, cx - a * 9) - o, cy - 1 - o, 9 + o * 2, 2 + o * 2, c); D.rect(cx - 1 - o, Math.min(cy, cy - b * 9) - o, 2 + o * 2, 9 + o * 2, c); } }
    }
    for (const rp of ripples) { ringAt([Math.round(rp.x), Math.round(rp.y)], 6 + rp.p * 26, rp.col || C.cy[4]); ringAt([Math.round(rp.x), Math.round(rp.y)], 4 + rp.p * 26, rp.col || C.cy[4]); }

    // enlarge by a whole factor first, then fit: every art pixel ends up the same size at any zoom
    const s = sc * dpr, dx = (ox + x0 * sc) * dpr, dy = (oy + y0 * sc) * dpr, n = Math.ceil(s - 0.02);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (low) ctx.drawImage(buf, 0, 0);
    else if (n === 1) { ctx.imageSmoothingEnabled = true; ctx.drawImage(buf, dx, dy, vw * s, vh * s); }
    else if (Math.abs(s - n) < 0.03 || n > 3) { ctx.imageSmoothingEnabled = false; ctx.drawImage(buf, dx, dy, vw * s, vh * s); }
    else {
      if (big.width !== vw * n || big.height !== vh * n) { big.width = vw * n; big.height = vh * n; }
      bigG.imageSmoothingEnabled = false; bigG.drawImage(buf, 0, 0, vw * n, vh * n);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(big, dx, dy, vw * s, vh * s);
    }
    if (!photo) drawTags(sc, ox, oy, bob);
  }

  // ---- RAKIT: two robot arms hang from the ceiling rail. One carries the fresh part in, the other welds it. ----
  const arms = [{ s: -1 }, { s: 1 }];
  const WELDED = new Set(['blok', 'role', 'reaktor', 'turret', 'cat', 'pilot', 'modul', 'misi', 'kiri', 'kanan', 'kepala']);   // no picture of their own on some classes: the arm brings a crate
  function drawArm(B, bx, x, y, s, shut) {
    const by = 9, d = Math.max(1, Math.hypot(x - bx, y - by)), L = Math.max(44, d / 2 + 2), h = Math.sqrt(L * L - (d * d) / 4);
    let nx = -(y - by) / d, ny = (x - bx) / d; if (nx * s < 0) { nx = -nx; ny = -ny; }
    const ex = Math.round((bx + x) / 2 + nx * h), ey = Math.max(12, Math.round((by + y) / 2 + ny * h));
    const link = (x0, y0, x1, y1, w0, w1, a, b) => {
      const l = Math.max(1, Math.hypot(x1 - x0, y1 - y0)), px = -(y1 - y0) / l, py = (x1 - x0) / l;
      const q = (k) => [[x0 + px * (w0 + k), y0 + py * (w0 + k)], [x1 + px * (w1 + k), y1 + py * (w1 + k)], [x1 - px * (w1 + k), y1 - py * (w1 + k)], [x0 - px * (w0 + k), y0 - py * (w0 + k)]];
      B.poly(q(1), C.sl[0]); B.poly(q(0), a); B.poly([[x0, y0], [x1, y1], [x1 - px * w1, y1 - py * w1], [x0 - px * w0, y0 - py * w0]], b);
    };
    B.rect(bx - 11, 0, 23, 8, C.sl[0]); B.rect(bx - 10, 1, 21, 6, C.sl[3]); B.rect(bx - 10, 1, 21, 1, C.sl[5]); for (let i = 0; i < 4; i++) B.rect(bx - 9 + i * 5, 5, 3, 2, C.oc[4]);
    link(bx, by, ex, ey, 4, 3, C.oc[4], C.oc[2]); link(ex, ey, x, y - 5, 3, 2, C.iv[4], C.iv[2]);
    for (const [q, w, r] of [[bx, by, 5], [ex, ey, 4]]) { B.disc(q, w, r, C.sl[0]); B.disc(q, w, r - 1, C.sl[4]); B.disc(q, w, 1, C.oc[5]); }
    const f = shut ? 3 : 5;
    B.rect(x - 4, y - 8, 9, 4, C.sl[0]); B.rect(x - 3, y - 7, 7, 2, C.sl[4]);
    for (const g of [-1, 1]) { B.rect(x + g * f - 1, y - 5, 3, 7, C.sl[0]); B.rect(x + g * f, y - 4, 1, 5, C.sl[5]); }
  }
  function drawArms(B, cx, cy, sc) {
    const w = bay.wip, k = w?.k || 0, crate = k > WIP_DOCK && !w.at && WELDED.has(w.fresh), busy = k > 0 && (w.at || WELDED.has(w.fresh));
    const mid = [cx, cy - Math.round(34 * sc)], q = Math.max(0, (k - WIP_DOCK) / (1 - WIP_DOCK)), e = q * q * (3 - 2 * q);
    for (const a of arms) {
      const bx = cx + a.s * 62, rest = [cx + a.s * 84, 44 + Math.round(Math.sin(t * 1.3 + a.s) * 2)], duty = busy && a.s === w.side;
      let to = rest;
      if (duty && k > WIP_DOCK) to = w.at || [w.from[0] + (mid[0] - w.from[0]) * (1 - e), w.from[1] + (mid[1] - w.from[1]) * (1 - e)];
      else if (busy && !duty && k < 0.62 && k > 0.06) to = [(w.at?.[0] ?? mid[0]) + a.s * (Math.round(w.box?.[2] || 10) + 4), (w.at?.[1] ?? mid[1]) + 12];
      if (a.x == null) [a.x, a.y] = rest;
      const v = duty && k > WIP_DOCK ? 1 : 0.16; a.x += (to[0] - a.x) * v; a.y += (to[1] - a.y) * v;
      const x = Math.round(a.x), y = Math.round(a.y);
      if (duty && crate) { B.rect(x - 7, y + 1, 15, 12, C.sl[0]); B.rect(x - 6, y + 2, 13, 10, C.sl[3]); B.rect(x - 6, y + 2, 13, 2, C.sl[5]); B.rect(x - 3, y + 5, 7, 5, C.sl[0]); B.rect(x - 2, y + 6, 5, 3, w.col); }
      drawArm(B, bx, x, y, a.s, duty && k > WIP_DOCK);
      if (busy && !duty && k < WIP_DOCK + 0.08 && k > 0.06) { // welding light
        const wx = x - a.s * 3, wy = y + 3; if (blink(18)) { B.rect(wx - 3, wy, 7, 1, C.iv[5]); B.rect(wx, wy - 3, 1, 7, C.iv[5]); B.rect(wx - 1, wy - 1, 3, 3, '#ffffff'); }
        for (let i = 0; i < 5; i++) B.rect(wx + Math.round(Math.sin(i * 5 + t * 31) * 6), wy + ((t * 60 + i * 7) % 14), 1, 1, i & 1 ? C.oc[5] : C.iv[5]);
      }
    }
  }

  // ---- DRAW MODE 2: HANGAR CLOSE-UP (card / gacha / reveal) ----
  function drawBayScene() {
    const B = mkPix(bayG), g = bayG, AW = art.bay.naturalWidth;
    g.imageSmoothingEnabled = false;
    const cx = focus ? Math.round((focus.x / W) * BAY_W) : Math.round(BAY_W * 0.5);
    const cy = focus ? Math.round(((focus.y + focus.h * 0.35) / H) * BAY_H) : Math.round(BAY_H * 0.8);
    const fitH = focus ? (focus.h / H) * BAY_H : BAY_H * 0.66;
    const bx = Math.round(clamp(cx - AW / 2, BAY_W - AW, 0)), door = bx + AW / 2; // the bay door stays behind the machine
    // sky through the open door, a patrol passing by, then the hangar itself
    g.drawImage(sky, 515 + Math.round(Math.sin(t * 0.05) * 14), earth ? 200 : 108, 110, 64, door - 55, 28, 110, 64);
    { const f = FLEET.corvette, k = (t * 0.06) % 1; g.drawImage(art.parts, f[4], f[5], f[6], f[7], Math.round(door - 80 + k * 160), Math.round(76 - k * 34), f[6], f[7]); }
    g.drawImage(art.bay, bx, 0);
    // warning lamps on the door posts, a welder on the catwalk
    for (const sg of [-1, 1]) B.rect(door + sg * 43 - 1, 33, 3, 2, blink(4, sg) ? C.oc[5] : C.oc[2]);
    if (Math.sin(t * 23) > 0.2 && Math.sin(t * 1.1) > 0) { const wx = door + 74, wy = 91; B.rect(wx, wy, 2, 2, C.iv[5]); for (let k = 0; k < 4; k++) B.rect(wx + Math.round(Math.sin(k * 5 + t * 31) * 5), wy + ((t * 40 + k * 7) % 9), 1, 1, C.oc[5]); }
    // fleet banners hanging either side
    for (const x of [door - 74, door + 62]) { const sw = Math.round(Math.sin(t * 1.4 + x) * 1); B.rect(x - 1, 21, 14, 2, C.oc[3]); B.rect(x, 23, 12, 26, bay.banner || C.rd[3]); B.rect(x, 23, 2, 26, 'rgba(255,255,255,0.25)'); B.rect(x + 3, 30, 6, 6, C.iv[5]); B.rect(x + 4, 31, 4, 4, bay.banner || C.rd[3]); B.rect(x + sw, 49, 12, 2, C.oc[4]); }

    // turntable: gilded steps, light ring in the machine's grade colour, soft light from above
    const wide = !!bay.by && isWide(bay.by), tall = wide ? 72 : 66, k0 = 0.76 * clamp(fitH / 64, 0.8, 1.9);
    const q = viewName === 'card' && bay.by && !bay.wip ? clamp(Math.min(fitH * (wide ? 0.5 : 0.57), (((focus?.w || W) / W) * BAY_W) * (wide ? 0.62 : 0.8)) / (k0 * tall * (bay.grade === 'SOVEREIGN' ? (wide ? 0.95 : 1.15) : 1)), 0.4, 1) : 1; // machine card: small enough that the whole aura fits between the item slots
    const pr = Math.round(q * (bay.wip ? 1 : 0.84) * clamp(fitH * 0.42, 26, 66)), ry = Math.round(pr * 0.24), gc = GRADE_COL[bay.grade] || C.cy[4];
    g.fillStyle = C.oc[5]; g.globalAlpha = 0.1;
    for (const k of [0.62, 1]) { g.beginPath(); g.moveTo(cx - 10 * k, 0); g.lineTo(cx + 10 * k, 0); g.lineTo(cx + pr * k, cy); g.lineTo(cx - pr * k, cy); g.fill(); }
    g.globalAlpha = 1;
    const disc = (y, r, h, top, rim) => { B.ellipse(cx, y + h, r + 1, ry * (r / pr) + 1, C.sl[0]); B.rect(cx - r - 1, y, r * 2 + 3, h, C.sl[0]); B.ellipse(cx, y + h, r, ry * (r / pr), rim); B.rect(cx - r, y, r * 2 + 1, h, rim); B.ellipse(cx, y, r, ry * (r / pr), top); };
    disc(cy + 4, pr, 5, C.iv[3], C.iv[2]); B.ellipse(cx, cy + 4, pr - 2, ry - 1, C.dk[3]);
    disc(cy, Math.round(pr * 0.84), 3, C.oc[4], C.oc[2]); B.ellipse(cx, cy, Math.round(pr * 0.84) - 2, Math.round(ry * 0.84) - 1, C.sl[1]);
    B.ellipse(cx, cy, Math.round(pr * 0.66), Math.round(ry * 0.66), gc); B.ellipse(cx, cy, Math.round(pr * 0.66) - 2, Math.round(ry * 0.66) - 1, C.sl[2]);
    for (let k = 0; k < 14; k++) { const a = t * 0.5 + (k / 14) * Math.PI * 2; B.rect(Math.round(cx + Math.cos(a) * pr * 0.75), Math.round(cy + Math.sin(a) * ry * 0.75), 2, 1, k % 2 ? gc : C.iv[5]); }

    let mech = (q < 1 ? q * (wide ? 0.82 : 0.9) : 1) * (bay.wip ? 1 : 0.76) * Math.min(clamp((fitH / 64), 0.8, 1.9), bay.wip ? Math.max(0.8, (cy - 18) / 80) : 9) * /* in RAKIT the head stays under the top bar */ (bay.by?.event ? 0.74 : ['LANDSHIP', 'HOVERCRAFT', 'WARSHIP', 'SUBMARINE', 'CARRIER'].includes(bay.by?.kelas?.key) ? 0.75 : bay.by?.kelas?.key === 'AIRCRAFT' ? 0.62 : 1);
    const au = bay.by && !bay.wip && bay.grade && { H: q * k0 * tall, wide, tilt: 0.26, t: hemat() ? 0 : t, still };
    // SOVEREIGN on its card: machine and aura on a layer of their own with pixels half as big, so the machine can be small enough to leave the aura free and stay sharp
    const top = au && viewName === 'card' && bay.grade === 'SOVEREIGN' && artFor(bay.by)?.top, z = top ? 2 : 1;
    if (top) {
      if (!fine) fine = document.createElement('canvas');
      if (fine.width !== BAY_W * 2 || fine.height !== BAY_H * 2) { fine.width = BAY_W * 2; fine.height = BAY_H * 2; }
      au.H *= 2; mech = 4; for (let i = 0; i < 40 && top(bay.by, mech) > au.H * (wide ? 1.55 : 1.35); i++) mech *= 0.95;
    }
    const L = top ? fine.getContext('2d') : g; if (top) { L.clearRect(0, 0, fine.width, fine.height); L.imageSmoothingEnabled = false; }
    if (au) { drawAura(L, auraKey(bay.grade, bay.by), cx * z, cy * z, au); if (bay.grade === 'GOD') drawSpirit(g, bay.by, cx, cy, { scale: mech, t, draw: ghostArt(bay.by) }); }
    if (bay.wip) bay.wip.from = [cx + bay.wip.side * 84, 44];
    if (bay.by && (!bay.wip || bay.by.kelas)) {      // RAKIT before the CLASS spin: an empty pad
      drawMecha2D(L, bay.by, {
        x: cx * z, y: (cy + 2) * z, scale: mech, t, state: bay.wip || hemat() ? 'idle' : 'garasi',
        grade: bay.grade || 'C', aura: !!bay.wip && !!bay.by.reaktor, minimalAura: false, flare: bay.flare, shadow: true, wip: bay.wip,
      });
    }
    if (au) drawAura(L, auraKey(bay.grade, bay.by), cx * z, cy * z, { ...au, front: true });
    if (bay.wip) drawArms(B, cx, cy, mech);
    for (let k = 0; k < 12; k++) { const f = (t * 0.07 + k * 0.083) % 1; B.rect(Math.round(cx + Math.sin(k * 7.1 + t * 0.4) * pr), Math.round(cy - 8 - f * (cy - 12)), 1, 1, C.oc[4]); } // dust in the light
    if (bay.revealT > 0) for (let k = 0; k < 48; k++) { const a = k * 0.1309, r = 12 + (1 - bay.revealT) * 70; B.rect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.3), 2, 2, bay.revealCol); }   // ring on the floor, never over the machine
    for (const sp of sparks) B.rect(sp.x, sp.y, 2, 2, sp.col);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bayBuf, 0, 0, canvas.width, canvas.height);
    if (top) ctx.drawImage(fine, 0, 0, canvas.width, canvas.height);
  }

  // the part is in place: ring on the floor, sparks off the joint
  function landed() {
    const w = bay.wip;
    bay.revealT = 1; bay.revealCol = w.col;
    const [x, y] = w.at || [w.from[0] - w.side * 84, 92];
    for (let i = 0; i < 18; i++) {
      const a = R() * Math.PI * 2, spd = 28 + R() * 70;
      sparks.push({ x, y: y + 8, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 20, life: 0.4 + R() * 0.3, col: i % 2 ? '#ffffff' : C.oc[4] });
    }
    w.done?.();
  }

  // ---- MAIN LOOP ----
  let smokeTimer = 0;
  function tick(ts) {
    raf = 0;
    if (paused || document.hidden || !ready) return;
    if (covered) {
      raf = setTimeout(() => { raf = requestAnimationFrame(tick); }, 500);
      return;
    }
    if (skip(ts, lastTs, 50)) { raf = requestAnimationFrame(tick); return; }
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    t += dt;

    cam.x += (cam.tx - cam.x) * Math.min(1, dt * 10);
    cam.y += (cam.ty - cam.y) * Math.min(1, dt * 10);
    cam.zoom += (cam.tzoom - cam.zoom) * Math.min(1, dt * 10);

    for (const e of escorts) {
      e.x += e.spd * dt;
      if (e.x > 1480 * ship.q) e.x = -240;
    }

    smokeTimer += dt;
    if (smokeTimer > 0.34 && viewName === 'hangar') {
      smokeTimer = 0;
      const f = ship.byId.foundry, s = ship.pos.foundry[3], p = ship.iso(f.u - (R() < 0.5 ? 46 : 34) * s, f.v - 30 * s, 78 * s); // the works' two stacks
      smoke.push({ x: p[0], y: p[1], vx: 5.5, vy: -8.5, r: 3, a: 0.65 });
      if (smoke.length > 20) smoke.splice(0, smoke.length - 20);
    }
    for (let i = smoke.length - 1; i >= 0; i--) {
      const s = smoke[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.r += dt * 1.5; s.a -= dt * 0.28;
      if (s.a <= 0) smoke.splice(i, 1);
    }

    if (bay.flare > 0) bay.flare = Math.max(0, bay.flare - dt * 1.8);
    if (bay.revealT > 0) bay.revealT = Math.max(0, bay.revealT - dt * 2.4);
    if (bay.wip?.k > 0) {
      const was = bay.wip.k;
      bay.wip.k = Math.max(0, was - dt * bay.wip.spd);
      if (was > WIP_DOCK && bay.wip.k <= WIP_DOCK) landed();
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].p += dt * 2.6;
      if (ripples[i].p >= 1) ripples.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt; s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    if (viewName === 'hangar') drawWarshipScene();
    else drawBayScene();
    if (!still) frameDrawn(); // single pictures behind a window say nothing about speed

    if (!still) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (paused || document.hidden) return;
    if (!raf) { lastTs = 0; raf = requestAnimationFrame(tick); }
  }
  wake();
  document.addEventListener('visibilitychange', wake);

  return {
    setPhoto() { // clean screen: straight to the stage of honour, words off
      photo = true; hovered = null; viewName = 'hangar'; cam.tx = ship.pads[0].x - 132 * ship.k; cam.ty = ship.pads[0].y + 35 * ship.k; cam.tzoom = clamp(Math.min(W / 640, H / 400) / ship.k / Math.max(W / 468, H / 270), 0.4, 2.1); wake();
    },
    setView(name, f) {
      photo = false;
      viewName = name || 'hangar';
      focus = f || null;
      if (viewName === 'hangar') {
        rest();
      }
      wake();
    },
    setFocus(f) { focus = f || null; wake(); },
    // draft = still being built (RAKIT); reveal = the slot just rolled, col = its rarity colour,
    // quick = short version (AUTO), done = called when the arm sets the part down
    setCenter(by, { label, reveal: key, aura, draft = false, col, quick = false, done } = {}) {
      bay.by = by || null;
      bay.wip = draft ? { fresh: key, k: key && !still ? 1 : 0, spd: quick ? 1.6 : 0.72, side: key === 'kiri' || key === 'lambung' ? -1 : 1, col: col || C.oc[4], done } : null;
      if (key && still) done?.();
      if (label != null) bay.label = label;
      if (aura?.grade) bay.grade = aura.grade;
      else if (by && !aura) bay.grade = bay.grade || 'C';
      wake();
    },
    setShip(n) { if (n !== asked) takeShip(n).then(() => wake(), () => { asked = 0; }); }, // the player's class; a picture that did not come is asked for again
    setSquad(units = [], unlocked = 5, b = {}, lockMap = null, bench = []) {
      squad = units;
      parked = bench;
      unlockedSlots = unlocked;
      badges = { ...badges, ...b };
      if (lockMap) locks = lockMap;
      wake();
    },
    setEvent(e) { event = e; if (e) warmEvent(e.key, [H < 500 ? 1.6 : 2.1, 1.55]); wake(); }, // here and in the fight
    setClan(c) { if (clan?.key !== c?.key) { clan = c && { ...c, img: Object.assign(new Image(), { src: c.src, onload: () => wake() }) }; wake(); } }, // { key, col, src } or null
    setSky(name) { // the second backdrop is only fetched when somebody picks it
      if (name !== 'bumi') { sky = art.sky; earth = false; wake(); return; }
      art.bumi ||= load('bumi'); art.bumi.decode().then(() => { sky = art.bumi; earth = true; wake(); }, () => {});
    },
    onAction(fn) { actionCb = fn; },
    spot(id) { // where a building stands on the canvas (parts of its width and height), for the guide's arrow; null when a tap there would not reach it
      const z = id === 'arena' ? ISL : ship.hit.find((q) => q.id === id); if (!z) return null;
      const { sc, ox, oy } = mapTransform(), x = ox + z.x * sc, y = oy + z.y * sc, w = z.rx * sc * 0.6, h = z.ry * sc * 0.6;
      if (x - w < 0 || y - h < 0 || x + w > W || y + h > H || hitTest(x, y)?.zone?.id !== id) return null;
      return { x: (x - w) / W, y: (y - h) / H, w: (w * 2) / W, h: (h * 2) / H };
    },
    hoverAt(sx, sy) {
      const h = hitTest(sx, sy);
      hovered = h;
      canvas.style.cursor = h ? 'pointer' : (viewName === 'hangar' ? 'grab' : 'default');
      return !!h;
    },
    tapAt(sx, sy) {
      const h = hitTest(sx, sy);
      if (!h) return false;
      const wp = screenToWorld(sx, sy);
      if (h.kind === 'zone') {
        const lk = locks[h.zone.id];
        ripples.push({ x: wp.x, y: wp.y, p: 0, col: lk?.locked ? C.oc[4] : h.zone.col });
        if (lk?.locked) actionCb?.({ type: 'locked', building: h.zone, lock: lk });
        else actionCb?.(h.zone.action);
        wake();
        return true;
      }
      if (h.kind === 'pad') {
        ripples.push({ x: h.x, y: h.y, p: 0, col: h.locked ? C.oc[4] : C.cy[4] });
        if (h.unit) actionCb?.({ type: 'card', id: h.unit.id });
        else actionCb?.({ type: 'go', target: 'koleksi' });
        wake();
        return true;
      }
      return false;
    },
    orbit(dx, dy) {
      if (viewName === 'hangar') {
        const { sc } = mapTransform();
        cam.tx -= dx / sc;
        cam.ty -= dy / sc;
        clampCam();
      }
      wake();
    },
    zoom(f) {
      if (viewName === 'hangar') {
        cam.tzoom = clamp(cam.tzoom / f, Math.min(0.34, fitZoom()), 2.1);
        clampCam();
      }
      wake();
    },
    setBanner(color) { bay.banner = color || C.rd[3]; wake(); },
    pause(on) { if (on === paused) return; paused = on; if (!paused) wake(); },
    cover(on) { if (on === covered) return; covered = on; if (!covered) wake(); },
    still(on) { still = on; if (!still) wake(); },
  };
}
