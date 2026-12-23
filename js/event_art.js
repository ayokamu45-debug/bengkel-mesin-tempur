// v13 LIMITED EVENT machines: living war machines that fell from outer space. One drawing serves both the
// floating EVENT BOSS and the player's own copy (built from 10 fragments), baked at any size.
// Drawn facing right; origin = the ground point below the machine, one drawing unit = 1% of its height.
import { forge, R, INK, METAL, DARK, hx } from './foe_art.js?v=3';

export const BONE = R('#2b2433', '#574c5e', '#8b7e8c', '#bdb0b4', '#e6dcd6', '#ffffff');
const ROCK = R('#120d14', '#2a2230', '#493c48', '#705e66', '#a08a84', '#dcc4ae');
const TEAL = R('#03121b', '#08293a', '#0f4b5e', '#1c7a88', '#45b8b6', '#c0fae8');
const VOID = R('#0c0719', '#1f123a', '#381f63', '#5b3690', '#8d63c6', '#d3bdf8');
const EMBER = R('#190508', '#3d0c10', '#6e1a16', '#a8361d', '#e26a2c', '#ffc27a');
const GOLD = R('#2c1706', '#5a360c', '#94611a', '#cf9630', '#f6cf62', '#fff6c4');

// the shared pixel forge, scaled: every coordinate below is in drawing units
export function forgeAt(w, h, ox, oy, k) {
  const F = forge(Math.ceil(w * k), Math.ceil(h * k), Math.round(ox * k), Math.round(oy * k));
  const G = {
    poly(p, r, o = {}) { F.poly(p.map(([x, y]) => [x * k, y * k]), r, { ...o, b: Math.max(1.2, (o.b || 3) * k) }); return G; },
    limb(ax, ay, bx, by, a, b, r, v) { F.limb(ax * k, ay * k, bx * k, by * k, Math.max(1.4, a * k), Math.max(1.2, b * k), r, v); return G; },
    ball(x, y, q, r, v) { return G.limb(x, y, x + 0.01, y, q * 2, q * 2, r, v); },
    px(x, y, ww, hh, c) { F.px(x * k, y * k, Math.max(1, Math.round(ww * k)), Math.max(1, Math.round(hh * k)), c); return G; },
    line(ax, ay, bx, by, t, c) { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * k) || 1; for (let i = 0; i <= n; i++) G.px(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, t, t, c); return G; },
    glow(x, y, q, E) { G.ball(x, y, q, [E[0], E[0], E[1], E[1]], 0.45); return G; },
    canvas: () => F.canvas(),
  };
  return G;
}
const spline = (P, u) => { // Catmull-Rom through the points, u 0..1
  const n = P.length - 1, f = Math.min(n - 1e-6, u * n), i = Math.floor(f), t = f - i, p = (j) => P[Math.max(0, Math.min(n, j))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t));
};
const rock = (F, x, y, q, hot) => {
  F.ball(x, y, q, ROCK, 0.5); F.ball(x - q * 0.35, y + q * 0.3, q * 0.36, ROCK, 0.2);
  if (hot) { F.line(x - q * 0.5, y - q * 0.1, x + q * 0.25, y + q * 0.45, 1, hot[0]); F.px(x + q * 0.1, y + q * 0.3, 1.2, 1.2, hot[1]); }
};
// meteors circling the machine: half the ring behind it, half in front
const ring = (F, a, front, hot) => { for (let i = 0; i < 6; i++) { const q = a + i * 1.047, z = Math.sin(q); if (z > 0 === front) rock(F, Math.cos(q) * 62, -46 + z * 13, 2.6 + (i % 3) * 1.1, i % 2 ? hot : null); } };

const DRAW = {
  // a serpent of armoured rings, jaws wide open
  leviathan(F, a) {
    const E = R('#ff3fd0', '#ffd6ff'), W = (i) => Math.sin(a + i) * 2.4;
    ring(F, a / 6, false, E);
    const P = [[-60, -30 + W(0)], [-50, -13 + W(1)], [-22, -7], [8, -11 + W(2)], [27, -25], [17, -42 + W(3)], [-9, -50], [-23, -64 + W(4)], [-15, -82], [6, -88 + W(5) * 0.6]];
    const N = 34, at = (i) => spline(P, i / N), wid = (i) => 3 + 19 * Math.pow(Math.sin(Math.min(1, (i / N) * 1.12 + 0.06) * 2.5), 0.9);
    // tail blades
    const [tx, ty] = at(0); F.poly([[tx + 5, ty + 4], [tx - 4, ty - 17], [tx - 8, ty - 3]], TEAL, { b: 2, v: 0.6 }); F.poly([[tx + 5, ty + 2], [tx - 13, ty + 6], [tx - 1, ty + 10]], TEAL, { b: 2, v: 0.4 });
    for (let i = 0; i <= N; i++) {
      const [x, y] = at(i), [x2, y2] = at(Math.min(N, i + 0.8)), [x0, y0] = at(Math.max(0, i - 0.8)), l = Math.hypot(x2 - x0, y2 - y0) || 1, nx = (y2 - y0) / l, ny = -(x2 - x0) / l, w = wid(i) / 2;
      if (i % 3 === 1 && i > 2) { // dorsal fin on the outer side of the curl
        const h = w * 0.9 + 4; F.poly([[x + nx * w * 0.6 - (x2 - x0) * 0.8, y + ny * w * 0.6 - (y2 - y0) * 0.8], [x + nx * w * 0.6 + (x2 - x0) * 0.8, y + ny * w * 0.6 + (y2 - y0) * 0.8], [x + nx * (w + h) - (x2 - x0) * 1.1, y + ny * (w + h) - (y2 - y0) * 1.1]], i % 6 === 1 ? BONE : TEAL, { b: 2, v: 0.62 });
      }
      F.ball(x, y, w * (i % 3 === 2 ? 0.86 : 1), i % 3 === 2 ? DARK : TEAL, i % 3 === 2 ? 0.42 : 0.5);
      if (i % 3 !== 2) F.ball(x - nx * w * 0.5, y - ny * w * 0.5, w * 0.42, BONE, 0.44);
      if (i % 3 === 0 && i > 4) { F.glow(x + nx * w * 0.12, y + ny * w * 0.12, Math.max(0.9, w * 0.2), E); }
    }
    const [hx0, hy] = at(N), gape = 2.2 + Math.sin(a * 2) * 1.6, x = hx0 + 2, y = hy;
    // mane of swept horns
    for (const [q, l, v] of [[-13, 27, 0.4], [-7, 32, 0.56], [0, 26, 0.66]]) F.poly([[x - 5, y + q], [x + 3, y + q - 4], [x - l, y + q - 14]], BONE, { b: 2, v });
    F.poly([[x - 7, y + 4], [x + 14, y + 5], [x + 34, y + 13 + gape], [x + 30, y + 18 + gape], [x + 6, y + 16 + gape], [x - 8, y + 11]], TEAL, { b: 3, v: 0.36 });          // lower jaw
    F.poly([[x, y + 4], [x + 24, y + 3], [x + 29, y + 13 + gape], [x + 8, y + 12 + gape]], R('#1a0218', '#4a0a40', '#8a1a74', '#d040b0'), { b: 5, v: 0.5 }); F.glow(x + 9, y + 8 + gape / 2, 3.6, E);
    for (let i = 0; i < 4; i++) F.poly([[x + 12 + i * 5, y + 13 + gape + i * 0.5], [x + 16 + i * 5, y + 14 + gape + i * 0.5], [x + 15 + i * 5, y + 7 + gape + i * 0.3]], BONE, { b: 1, v: 0.7 });
    F.poly([[x - 12, y - 1], [x - 5, y - 13], [x + 10, y - 15], [x + 27, y - 7], [x + 41, y + 1], [x + 38, y + 6], [x + 14, y + 6], [x - 8, y + 8]], TEAL, { b: 5, v: 0.56 }); // skull
    F.poly([[x - 4, y - 12], [x + 11, y - 15], [x + 28, y - 7], [x + 12, y - 6]], BONE, { b: 3, v: 0.6 });
    for (let i = 0; i < 5; i++) F.poly([[x + 15 + i * 5, y + 5], [x + 19 + i * 5, y + 5], [x + 18 + i * 5, y + 11 - (i % 2) * 2]], BONE, { b: 1, v: 0.74 });
    F.poly([[x + 6, y - 5], [x + 20, y - 3], [x + 9, y + 1]], [INK, INK], { b: 1 }); F.px(x + 9, y - 4, 7, 2.2, E[0]); F.px(x + 12, y - 4, 3, 1.2, E[1]); F.px(x + 34, y, 2, 1.4, INK);
    ring(F, a / 6, true, E);
  },
  // an eye that crossed the void, carried by eight arms
  kraken(F, a) {
    const E = R('#8dff3a', '#f2ffc8'), arm = (i, x0, y0, reach, drop, w, v, up) => {
      const s = Math.sin(a + i * 1.3) * 4, d = Math.sign(reach) || 1, P = [[x0, y0], [x0 + reach * 0.5, y0 + drop * 0.25 - (up || 0) * 0.4], [x0 + reach, y0 + drop * 0.6 - (up || 0)], [x0 + reach * 0.86 + s * 0.5, y0 + drop - (up || 0) * 1.4], [x0 + reach * 1.15 + s, y0 + drop * 1.08 - (up || 0) * 1.7]];
      for (let j = 0; j <= 13; j++) { const [x, y] = spline(P, j / 13), q = (w * (1 - j / 15)) / 2 + 0.7; F.ball(x, y, q, j % 3 === 2 ? DARK : VOID, v); if (j % 3 === 1 && j < 12) F.px(x - d * q * 0.4, y, 1.4, 1.4, E[0]); }
      const [x, y] = P[4]; F.poly([[x - 3, y - 2], [x + 2, y - 3], [x + d * 5, y + (up ? -9 : 8)], [x - d * 1, y + 3]], BONE, { b: 1.5, v: 0.6 });
    };
    ring(F, a / 6, false, E);
    arm(0, -10, -42, -22, 34, 9, 0.3); arm(1, 10, -42, 24, 35, 9, 0.3); arm(2, -4, -40, -7, 36, 9, 0.32); arm(3, 5, -40, 10, 37, 9, 0.32);
    F.poly([[-17, -50], [-9, -36], [11, -36], [19, -50]], DARK, { b: 4, v: 0.4 });
    // mantle
    F.poly([[-22, -52], [-28, -68], [-26, -84], [-13, -98], [4, -101], [19, -93], [28, -77], [26, -61], [20, -51]], VOID, { b: 11, v: 0.52 });
    for (const [x, y, x2, y2, l] of [[-24, -86, -15, -95, 15], [-9, -98, 1, -100, 17], [12, -97, 20, -91, 14]]) F.poly([[x, y], [x2, y2], [(x + x2) / 2 + (x - 2) * 0.42, (y + y2) / 2 - l]], BONE, { b: 2, v: 0.62 });
    F.poly([[-26, -70], [-17, -90], [-12, -88], [-19, -56], [-23, -54]], VOID, { b: 3, v: 0.72 }); F.line(-10, -96, -15, -56, 1, VOID[0]); F.line(14, -95, 24, -62, 1, VOID[0]);
    for (const [x, y] of [[-21, -66], [-19, -74], [-15, -82]]) F.glow(x, y, 1.5, E);
    // the eye
    F.ball(5, -70, 15.5, METAL, 0.5); F.ball(5, -70, 13, DARK, 0.3); F.glow(6, -70, 9.5, E); F.ball(6, -70, 9.5, R('#0d3a08', '#247a14', '#59c824', '#a6ff4a', '#efffc0'), 0.5);
    F.poly([[7, -79], [10, -70], [7, -61], [4, -70]], [INK, INK], { b: 1 }); F.px(9, -76, 2.4, 2.4, hx('#ffffff')); F.poly([[-9, -80], [5, -88], [20, -79], [6, -81]], VOID, { b: 2, v: 0.66 }); F.poly([[-8, -60], [5, -52], [19, -61], [6, -59]], VOID, { b: 2, v: 0.4 });
    // beak under the eye
    F.poly([[-3, -51], [13, -51], [10, -43], [16, -38], [4, -38]], BONE, { b: 2, v: 0.58 });
    // near arms, two of them raised to strike
    arm(4, -16, -46, -32, 28, 11, 0.52); arm(5, 14, -45, 21, 34, 11, 0.52); arm(6, -13, -44, -13, 38, 10, 0.56); arm(7, 18, -50, 32, 8, 11, 0.56, 22);
    ring(F, a / 6, true, E);
  },
  // a bird of burning iron
  garuda(F, a) {
    const E = R('#ffb020', '#fff6c8'), fl = Math.sin(a) * 0.16;
    ring(F, a / 6, false, E);
    const wing = (x, y, s, dim) => { // fan of blade feathers, longest on top
      for (let i = 7; i >= 0; i--) {
        const q = -2.2 - i * 0.2 + fl * (1 + i * 0.08), l = (dim ? 62 : 74) - i * 5.4, c = Math.cos(q) * (s < 0 ? 1 : -1), d = Math.sin(q), px = -d, py = c, w = 5.2;
        F.poly([[x + px * w, y + py * w], [x + c * l * 0.6 + px * w * 1.35, y + d * l * 0.6 + py * w * 1.35], [x + c * l, y + d * l], [x + c * l * 0.66 - px * w * 1.1, y + d * l * 0.66 - py * w * 1.1], [x - px * w, y - py * w]], EMBER, { b: 3, v: 0.6 - dim - i * 0.022 });
        F.line(x + c * l * 0.3, y + d * l * 0.3, x + c * l * 0.9, y + d * l * 0.9, 0.8, EMBER[1]);
        F.line(x + c * l * 0.78, y + d * l * 0.78, x + c * l * 0.97, y + d * l * 0.97, 1.4, E[i & 1]);
      }
      for (let i = 5; i >= 0; i--) { // short golden coverts over the roots
        const q = -2.15 - i * 0.27 + fl * 0.7, l = (dim ? 27 : 33) - i * 2.2, c = Math.cos(q) * (s < 0 ? 1 : -1), d = Math.sin(q);
        F.poly([[x - d * 4, y + c * 4], [x + c * l * 0.7 - d * 5, y + d * l * 0.7 + c * 5], [x + c * l, y + d * l], [x + c * l * 0.7 + d * 4, y + d * l * 0.7 - c * 4], [x + d * 4, y - c * 4]], GOLD, { b: 2.4, v: 0.6 - dim - i * 0.03 });
      }
      F.ball(x, y, 7, GOLD, 0.5 - dim); F.ball(x, y, 3, DARK, 0.4);
    };
    wing(5, -60, 1, 0.16);
    for (const [i, x] of [[0, -30], [1, -22], [2, -12]]) F.poly([[-9, -38], [0, -32], [x + 4, -4 - i * 2 + fl * 14], [x - 5, -10 - i + fl * 14]], i === 1 ? GOLD : EMBER, { b: 2.5, v: 0.4 + i * 0.06 }); // tail
    for (const [x, v] of [[1, 0.34], [9, 0.54]]) { F.limb(x, -33, x + 5, -20, 6, 4, METAL, v); F.limb(x + 5, -20, x + 3, -11, 4, 3, GOLD, v); for (const q of [-4, 1, 6]) F.poly([[x + 1, -12], [x + 5, -12], [x + 3 + q, -3]], BONE, { b: 1, v }); }
    F.poly([[-15, -58], [-3, -72], [13, -70], [20, -56], [13, -38], [-1, -29], [-12, -40]], EMBER, { b: 7, v: 0.5 });       // chest
    F.poly([[2, -66], [15, -65], [19, -55], [11, -42], [3, -46]], GOLD, { b: 4, v: 0.56 }); F.ball(10, -55, 6.4, DARK, 0.4); F.glow(10, -55, 4.6, E);
    for (let i = 0; i < 3; i++) F.line(-9 + i * 2, -50 + i * 6, 3 + i, -46 + i * 5, 1, EMBER[0]);
    F.limb(4, -68, 12, -80, 13, 10, EMBER, 0.5); F.limb(8, -70, 15, -79, 4, 4, GOLD, 0.5);
    for (const [l, u, r] of [[25, 15, EMBER], [24, 7, GOLD], [20, 0, EMBER]]) F.poly([[8, -84 - u * 0.2], [15, -89], [14 - l, -88 - u + fl * 8]], r, { b: 2, v: 0.62 }); // crest
    F.poly([[5, -80], [9, -92], [20, -95], [29, -89], [28, -80], [17, -74]], EMBER, { b: 4, v: 0.58 });
    F.poly([[25, -90], [36, -89], [46, -80], [44, -75], [37, -80], [27, -80]], GOLD, { b: 3, v: 0.62 }); F.poly([[26, -80], [36, -79], [38, -75], [27, -75]], GOLD, { b: 2, v: 0.34 });
    F.poly([[15, -88], [27, -86], [18, -82]], [INK, INK], { b: 1 }); F.px(18, -87, 6, 2, E[0]); F.px(21, -87, 2.4, 1.2, E[1]);
    wing(-7, -60, -1, 0);
    ring(F, a / 6, true, E);
  },
};
const BOX = { w: 164, h: 134, ox: 80, oy: 124 };
const cache = new Map();
function bake(key, k, fr) {
  const id = `${key}/${k}/${fr}`; let c = cache.get(id); if (c) return c;
  if (cache.size > 160) cache.clear();
  const F = forgeAt(BOX.w, BOX.h, BOX.ox, BOX.oy, k); DRAW[key](F, (fr / 8) * Math.PI * 2);
  cache.set(id, c = F.canvas()); return c;
}
const flash = new WeakMap();
const white = (c) => { let w = flash.get(c); if (!w) { w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w.width, w.height); flash.set(c, w); } return w; };

// k = pixels per drawing unit. It always floats, so the shadow is drawn apart from the body.
export function drawEvent(g, key, x, y, { k = 1, f = 1, t = 0, dir = 1, hit = 0, recoil = 0, swing = 0, still = false } = {}) {
  const q = Math.max(0.3, Math.round((k / f) * 20) / 20), c = bake(key, q, still ? 1 : Math.floor(t * 7) & 7), dx = Math.round((swing * 7 - recoil * 3) * q) * f, dy = Math.round(Math.sin(t * 1.9) * 2.5 * q) * f;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dir < 0) g.scale(-1, 1); g.imageSmoothingEnabled = false;
  const at = [dx - Math.round(BOX.ox * q) * f, dy - Math.round(BOX.oy * q) * f, c.width * f, c.height * f];
  g.drawImage(c, ...at);
  if (hit > 0.08) { g.globalAlpha *= Math.min(0.8, hit); g.drawImage(white(c), ...at); }
  g.restore();
}

// the player's copy, same contract as the class art in mecha2d.js
const K1 = 0.66;                                      // pixels per drawing unit at drawMecha2D scale 1
const zoom = (s) => (K1 * s > 2.6 ? 2 : 1);
export const EVENT_ART = {
  draw(ctx, by, { t, recoil, swing, hitFlash }) {
    const m = ctx.getTransform(), s = Math.abs(m.a);
    ctx.save(); ctx.setTransform(m.a < 0 ? -1 : 1, 0, 0, 1, Math.round(m.e), Math.round(m.f));
    drawEvent(ctx, by.event.key, 0, 0, { k: K1 * s, f: zoom(s), t, hit: hitFlash, recoil, swing });
    ctx.restore();
  },
  top: (by, s) => 106 * K1 * s,
  fit: (by, w, h) => ({ scale: Math.min(w / 142, h / 112) / K1, x: Math.round(w / 2) }),
};
