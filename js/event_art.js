// v13 LIMITED EVENT machines: living war machines that fell from outer space. One drawing serves both the
// floating EVENT BOSS and the player's own copy (built from 10 fragments), baked at any size.
// Drawn facing right; origin = the ground point below the machine, one drawing unit = 1% of its height.
import { forge, R, INK, METAL, DARK, hx } from './foe_art.js?v=5';
import { hemat } from './perf.js?v=2';

export const BONE = R('#2b2433', '#574c5e', '#8b7e8c', '#bdb0b4', '#e6dcd6', '#ffffff');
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
const MEAT = R('#1a0218', '#4a0a40', '#8a1a74', '#d040b0', '#ff9ae6');
const SAIL = R('#1c0a2e', '#3a1556', '#642684', '#9a44b4', '#d47ae0', '#ffd0ff');
const mix = (a, b, k) => a + (b - a) * k;
// embers, drops or sparks of the machine's own element circling it: half the ring behind, half in front
const motes = (F, a, front, E, rx = 66, y = -46) => { for (let i = 0; i < 9; i++) { const q = a / 8 + i * 0.698 + (i % 3) * 0.2, z = Math.sin(q); if (z > 0 !== front) continue; const X = Math.cos(q) * rx, Y = y + z * 14 + ((i * 37) % 50) - 25, s = 1 + (i % 3) * 0.7; F.glow(X, Y, s + 0.8, E); F.px(X - 0.5, Y - 0.5, s, s, E[1]); } };
// a tapering tentacle or neck built from overlapping plates. wid(k) = width at 0..1, top = plate ramp, under = belly ramp
const chain = (F, P, n, wid, top, under, { side = 1, v = 0.5, seam = null, every = 3, fin = null } = {}) => {
  for (let i = 0; i <= n; i++) {
    const k = i / n, [x, y] = spline(P, k), [x0, y0] = spline(P, Math.max(0, k - 0.5 / n)), [x1, y1] = spline(P, Math.min(1, k + 0.5 / n)), l = Math.hypot(x1 - x0, y1 - y0) || 1, tx = (x1 - x0) / l, ty = (y1 - y0) / l, nx = ty * side, ny = -tx * side, w = wid(k) / 2, L = l * 0.95 + w * 0.34;
    const at = (f, o) => [x + tx * f + nx * o, y + ty * f + ny * o];
    if (fin) fin(i, k, at, w, L);
    F.ball(x, y, w * 0.9, DARK, v - 0.12);
    F.poly([at(-L * 0.6, -w * 0.96), at(L * 0.55, -w * 0.9), at(L * 0.7, -w * 0.1), at(-L * 0.5, -w * 0.1)], under, { b: w * 0.35, v: v - 0.02 });     // belly rib
    F.poly([at(-L * 0.75, w * 0.1), at(-L * 0.55, w * 1.06), at(L * 0.5, w * 1.14), at(L * 1.0, w * 0.45), at(L * 0.6, -w * 0.28), at(-L * 0.4, -w * 0.28)], top, { b: Math.max(1.2, w * 0.42), v: v + 0.06 - (i % 2) * 0.05 }); // back plate
    if (seam && i % every === 1 && w > 2.4) { const [sx, sy] = at(0, w * 0.32); F.glow(sx, sy, Math.max(0.9, w * 0.17), seam); }
  }
};

const DRAW = {
  // a sea dragon of overlapping armour, coiled to strike: sail down the back, crown of horns, a furnace in the throat
  leviathan(F, a) {
    const E = R('#ff3fd0', '#ffd6ff'), W = (i) => Math.sin(a + i * 0.9) * 1.8;
    motes(F, a, false, E);
    const P = [[-70, -46 + W(0)], [-69, -24 + W(1)], [-50, -10], [-18, -8], [16, -10], [38, -22], [35, -42 + W(2) * 0.5], [10, -49], [-16, -54 + W(3) * 0.5], [-27, -70 + W(4) * 0.6], [-14, -87 + W(5) * 0.5]];
    // tail: three swept blades
    const [tx, ty] = P[0]; for (const [q, l, r, v] of [[-2.35, 20, SAIL, 0.4], [-1.75, 25, TEAL, 0.62], [-1.1, 18, SAIL, 0.5]]) { const c = Math.cos(q), s = Math.sin(q); F.poly([[tx - s * 4, ty + c * 4 + 3], [tx + c * l * 0.6 - s * 5, ty + s * l * 0.6 + c * 5], [tx + c * l, ty + s * l], [tx + s * 4, ty - c * 4 + 3]], r, { b: 2, v }); F.line(tx, ty, tx + c * l * 0.85, ty + s * l * 0.85, 0.8, TEAL[4]); }
    const wid = (k) => (k < 0.5 ? mix(5, 25, Math.sin((k / 0.5) * 1.57)) : mix(25, 17, (k - 0.5) / 0.5));
    chain(F, P, 32, wid, TEAL, BONE, { seam: E, v: 0.5, fin: (i, k, at, w, L) => {
      if (i < 3) return; const h = w * 0.7 + 7 * Math.sin(k * 3.1) + 2; // sail: membrane between bone spines
      F.poly([at(-L * 0.8, w * 0.7), at(L * 0.9, w * 0.7), at(L * 0.2, w + h * 0.8), at(-L * 1.3, w + h * 0.86)], SAIL, { b: 2.4, v: 0.46 });
      if (i % 2) F.poly([at(-L * 0.35, w * 0.8), at(L * 0.35, w * 0.8), at(-L * 1.1, w + h * 1.3)], BONE, { b: 1.2, v: 0.64 });
    } });
    // chest reactor on the front coil and a clawed fin on each side of it
    for (const [x, y, d, v] of [[24, -20, 1, 0.5], [-34, -13, -1, 0.46]]) { F.limb(x, y, x + d * 11, y + 5, 9, 6, METAL, v); F.ball(x, y, 6.2, TEAL, v + 0.1); F.ball(x, y, 2.6, DARK, 0.4); for (const q of [-5, 0, 5]) F.poly([[x + d * 8, y + 2 + q * 0.5], [x + d * 13, y + 3 + q * 0.6], [x + d * (22 - Math.abs(q)), y + 11 + q * 0.7], [x + d * 11, y + 8 + q * 0.5]], BONE, { b: 1.2, v: v + 0.12 }); }
    F.ball(-2, -13, 8.4, METAL, 0.5); F.ball(-2, -13, 6.4, DARK, 0.3); F.glow(-2, -13, 4.8 + Math.sin(a) * 0.5, E); for (let i = 0; i < 6; i++) { const q = i * 1.047 + a / 6; F.px(-2.6 + Math.cos(q) * 7.2, -13.6 + Math.sin(q) * 7.2, 1.4, 1.4, BONE[4]); }
    // ---- head ----
    const gape = 3 + Math.sin(a * 2) * 1.5, x = -9 + W(5) * 0.3, y = -88 + W(5) * 0.5;
    for (const [q, l, u, v] of [[-10, 34, 15, 0.36], [-5, 40, 9, 0.5], [2, 36, 1, 0.6], [8, 27, -7, 0.44]]) { F.poly([[x + 2, y + q - 4], [x + 8, y + q + 2], [x - 4, y + q + 4], [x - l * 0.62, y + q - u * 0.5 + 2], [x - l, y + q - u - 3], [x - l * 0.55, y + q - u * 0.5 - 4]], BONE, { b: 2.2, v }); F.line(x - 2, y + q, x - l * 0.6, y + q - u * 0.5 - 1, 0.7, BONE[1]); } // crown
    for (const [q, l] of [[0.5, 20], [0.95, 23], [1.4, 19]]) { const c = -Math.cos(q), s = Math.sin(q); F.poly([[x + 1, y + 6], [x + c * l - s * 4, y + 8 + s * l], [x + c * (l + 4), y + 8 + s * (l + 3)], [x + 9, y + 10]], SAIL, { b: 2, v: 0.56 }); F.line(x + 3, y + 8, x + c * l, y + 8 + s * l, 0.8, BONE[3]); } // gill fan
    F.poly([[x - 5, y + 8], [x + 13, y + 9], [x + 35, y + 17 + gape], [x + 44, y + 15 + gape], [x + 42, y + 21 + gape], [x + 30, y + 25 + gape], [x + 8, y + 22 + gape * 0.6], [x - 7, y + 16]], TEAL, { b: 3.4, v: 0.4 });   // lower jaw
    F.poly([[x + 6, y + 20 + gape * 0.6], [x + 28, y + 24 + gape], [x + 22, y + 32 + gape], [x + 18, y + 25 + gape]], BONE, { b: 1.4, v: 0.5 });                                         // chin spur
    F.poly([[x + 2, y + 6], [x + 38, y + 6], [x + 40, y + 16 + gape], [x + 14, y + 17 + gape]], MEAT, { b: 5, v: 0.42 }); F.glow(x + 9, y + 11 + gape * 0.5, 4.2, E); F.poly([[x + 10, y + 14 + gape], [x + 32, y + 15 + gape], [x + 26, y + 11 + gape + Math.sin(a * 2)], [x + 12, y + 11 + gape]], MEAT, { b: 2, v: 0.7 }); // throat and tongue
    for (let i = 0; i < 6; i++) { const h = i === 5 ? 10 : 5 + (i % 2) * 2.4; F.poly([[x + 13 + i * 4.8, y + 17 + gape + i * 0.2], [x + 16.6 + i * 4.8, y + 17.4 + gape + i * 0.2], [x + 15.6 + i * 4.8, y + 17 + gape - h]], BONE, { b: 1, v: 0.72 }); }
    F.poly([[x - 12, y + 1], [x - 8, y - 9], [x + 4, y - 15], [x + 18, y - 12], [x + 34, y - 5], [x + 47, y - 2], [x + 51, y + 4], [x + 47, y + 9], [x + 30, y + 8], [x + 14, y + 10], [x - 6, y + 12]], TEAL, { b: 5, v: 0.54 });   // skull
    F.poly([[x - 6, y - 9], [x + 5, y - 15], [x + 18, y - 12], [x + 33, y - 5], [x + 45, y - 2], [x + 28, y - 1], [x + 12, y - 6]], BONE, { b: 2.6, v: 0.6 });    // brow plate
    F.poly([[x + 30, y - 6], [x + 40, y - 13], [x + 38, y - 3]], BONE, { b: 1.4, v: 0.66 }); F.poly([[x + 17, y - 12], [x + 23, y - 21], [x + 25, y - 8]], BONE, { b: 1.4, v: 0.6 }); // nose horns
    F.poly([[x - 7, y + 3], [x + 5, y - 1], [x + 9, y + 9], [x - 3, y + 12]], METAL, { b: 2, v: 0.5 }); F.ball(x + 1, y + 6, 2.8, DARK, 0.4); F.glow(x + 1, y + 6, 1.5, E);          // jaw hinge
    for (let i = 0; i < 7; i++) { const h = i === 6 ? 11 : 5.5 + (i % 2) * 3; F.poly([[x + 13 + i * 5, y + 8], [x + 17 + i * 5, y + 8], [x + 16.4 + i * 5, y + 8 + h]], BONE, { b: 1, v: 0.78 }); }
    F.poly([[x + 8, y - 4], [x + 23, y - 1], [x + 20, y + 3], [x + 11, y + 3]], [INK, INK], { b: 1 }); F.px(x + 11, y - 1.6, 9, 2.8, E[0]); F.px(x + 15, y - 1.6, 3, 2, E[1]); F.line(x + 22, y, x + 30, y + 3, 0.8, E[0]); // eye, with a scar of light
    for (let i = 0; i < 3; i++) F.line(x + 31 + i * 4, y + 1 + i, x + 33 + i * 4, y + 4 + i * 0.7, 1, INK);
    for (const [i, l] of [[0, 25], [1, 20]]) { const s = Math.sin(a + i * 2) * 4; let bx = x + 43 - i * 6, by = y + 8; for (let j = 0; j < 9; j++) { const nx = bx + (i ? -1 : 1) * (2.4 - j * 0.3) + s * 0.12, ny = by + l / 9; F.line(bx, by, nx, ny, 1.2, j > 6 ? E[0] : BONE[3]); bx = nx; by = ny; } } // whiskers
    motes(F, a, true, E);
  },
  // the eye that crossed the void: armoured bell, a mouth that opens below it, eight plated arms
  kraken(F, a) {
    const E = R('#8dff3a', '#f2ffc8'), COP = R('#1c0f0c', '#452418', '#7a4526', '#b4743a', '#e2ab62', '#ffe6b0');
    const arm = (i, x0, y0, reach, drop, w, v, up = 0) => {
      const s = Math.sin(a + i * 1.3) * 3.5, d = Math.sign(reach) || 1, P = up ? [[x0, y0], [x0 + reach * 0.62, y0 + 14], [x0 + reach * 1.05, y0 - up * 0.25], [x0 + reach * 0.86 + s * 0.4, y0 - up * 0.72], [x0 + reach * 1.08 + s, y0 - up]] : [[x0, y0], [x0 + reach * 0.45, y0 + drop * 0.2], [x0 + reach * 0.95, y0 + drop * 0.6], [x0 + reach * 0.8 + s * 0.4, y0 + drop * 0.94], [x0 + reach * 1.25 + s, y0 + drop * 1.02]];
      chain(F, P, 15, (k) => w * (1 - k * 0.68), VOID, DARK, { side: d > 0 ? 1 : -1, v });
      for (let j = 2; j < 15; j += 2) { const [x, y] = spline(P, j / 15), q = w * (1 - (j / 15) * 0.68) * 0.32; F.px(x - d * q - 0.8, y + q * 0.4, 1.7, 1.7, E[j % 4 ? 0 : 1]); }
      const [x, y] = P[4]; if (up) { F.ball(x, y, 4.6, COP, 0.5); for (const [ax, ay] of [[-8, -9], [0, -14], [8, -9]]) F.poly([[x + ax * 0.35 - 2.4, y - 2], [x + ax * 0.35 + 2.4, y - 2], [x + ax * 1.15, y + ay * 0.5], [x + ax * 0.75, y + ay]], BONE, { b: 1.4, v: 0.62 }); F.glow(x, y, 1.9, E); }
      else F.poly([[x - 3, y - 2.4], [x + 2, y - 3], [x + d * 9, y + 1.5], [x - d, y + 3]], BONE, { b: 1.4, v: 0.6 });
    };
    motes(F, a, false, E);
    arm(0, -12, -42, -26, 34, 11, 0.3); arm(1, 14, -42, 27, 35, 11, 0.3); arm(2, -6, -38, -9, 34, 10, 0.32); arm(3, 8, -38, 13, 35, 10, 0.32);
    // the mouth: a ring of teeth round a burning throat
    F.poly([[-20, -50], [-13, -33], [0, -25], [15, -27], [24, -38], [25, -51]], DARK, { b: 5, v: 0.44 }); F.ball(5, -38, 10.5, COP, 0.44); F.ball(5, -38, 8.6, MEAT, 0.3); F.glow(5, -38, 4.6 + Math.sin(a * 2) * 0.7, E);
    for (let i = 0; i < 11; i++) { const q = i * 0.571 + 0.2, c = Math.cos(q), s = Math.sin(q), r = 4.4 + Math.sin(a * 2) * 0.7; F.poly([[5 + c * 9.6 - s * 2, -38 + s * 9.6 + c * 2], [5 + c * 9.6 + s * 2, -38 + s * 9.6 - c * 2], [5 + c * r, -38 + s * r]], BONE, { b: 1, v: 0.72 }); }
    // bell: a hood of ribs with copper bands
    F.poly([[-27, -50], [-34, -64], [-33, -80], [-24, -95], [-9, -105], [8, -106], [24, -99], [34, -85], [35, -68], [29, -51], [14, -46], [-10, -46]], VOID, { b: 13, v: 0.5 });
    for (const [x, y, x2, y2, l, lean] of [[-30, -84, -21, -95, 13, -9], [-19, -96, -8, -103, 17, -6], [-3, -104, 9, -104, 15, 1], [14, -102, 25, -96, 17, 7], [27, -92, 34, -80, 12, 9]]) { F.poly([[x, y], [x2, y2], [(x + x2) / 2 + lean, (y + y2) / 2 - l]], BONE, { b: 2, v: 0.62 }); F.line((x + x2) / 2, (y + y2) / 2, (x + x2) / 2 + lean * 0.8, (y + y2) / 2 - l * 0.7, 0.7, BONE[1]); }
    for (const [p, v] of [[[[-33, -66], [-29, -87], [-18, -99], [-14, -96], [-23, -82], [-26, -52], [-29, -54]], 0.66], [[[-11, -104], [-4, -106], [-9, -86], [-14, -84]], 0.62], [[[16, -103], [23, -99], [25, -86], [20, -87]], 0.44], [[[29, -92], [34, -82], [34, -66], [28, -54], [27, -70]], 0.36]]) F.poly(p, VOID, { b: 2.2, v });
    F.poly([[-31, -57], [-12, -47], [18, -47], [32, -57], [29, -49], [14, -42], [-9, -42], [-27, -49]], COP, { b: 2.4, v: 0.56 }); for (let i = 0; i < 8; i++) F.px(-23 + i * 6.8, -48.5 + Math.sin((i / 7) * 3.14) * 4, 1.6, 1.6, i % 2 ? E[0] : COP[0]); // collar
    for (const [x, y, q] of [[-26, -67, 2.6], [-24, -77, 2.1], [-19, -86, 1.7]]) { F.ball(x, y, q + 1.5, COP, 0.5); F.glow(x, y, q, E); F.px(x - 0.4, y - q * 0.7, 0.9, q * 1.4, INK); } // lesser eyes
    // the great eye, in a copper iris that turns
    F.ball(7, -73, 20, COP, 0.52); F.ball(7, -73, 17.4, DARK, 0.3); for (let i = 0; i < 10; i++) { const q = i * 0.628 + a / 10, c = Math.cos(q), s = Math.sin(q); F.poly([[7 + c * 17.6 - s * 3, -73 + s * 17.6 + c * 3], [7 + c * 17.6 + s * 3, -73 + s * 17.6 - c * 3], [7 + c * 12.4 + s * 2.4, -73 + s * 12.4 - c * 2.4]], METAL, { b: 1.2, v: 0.56 }); }
    F.glow(8, -73, 12.6, E); F.ball(8, -73, 12, R('#0d3a08', '#247a14', '#59c824', '#a6ff4a', '#efffc0'), 0.5); for (let i = 0; i < 14; i++) { const q = i * 0.449; F.line(8 + Math.cos(q) * 5.6, -73 + Math.sin(q) * 5.6, 8 + Math.cos(q) * 10.6, -73 + Math.sin(q) * 10.6, 0.7, hx('#1f6a12')); }
    const lx = Math.sin(a) * 1.4; F.poly([[9 + lx, -84], [13 + lx, -73], [9 + lx, -62], [5 + lx, -73]], [INK, INK], { b: 1 }); F.line(9 + lx, -79, 9 + lx, -67, 0.9, E[0]); F.px(12, -80, 3, 3, hx('#ffffff')); F.px(3, -68, 1.6, 1.6, hx('#ffffff'));
    F.poly([[-15, -84], [-4, -95], [12, -97], [26, -88], [29, -79], [18, -87], [6, -89], [-6, -85]], VOID, { b: 2.4, v: 0.68 }); F.poly([[-3, -94], [12, -97], [26, -88], [12, -92]], COP, { b: 1.4, v: 0.6 }); // brow
    arm(4, -20, -45, -34, 30, 13, 0.52); arm(5, 21, -44, 32, 33, 13, 0.52); arm(6, -13, -42, -17, 38, 12, 0.56); arm(7, 16, -41, 12, 38, 12, 0.56);
    arm(8, -24, -50, -37, 0, 12, 0.54, 34); arm(9, 28, -50, 34, 0, 12, 0.56, 42);
    motes(F, a, true, E);
  },
  // the burning king of birds: crown, breast shield, three rows of blades on each wing and a halo of flame behind
  garuda(F, a) {
    const E = R('#ffb020', '#fff6c8'), fl = Math.sin(a) * 0.13;
    for (let i = 0; i < 20; i++) { const q = i * 0.314 + a / 20, c = Math.cos(q), s = Math.sin(q), l = 41 + (i % 2) * 7 + Math.sin(a * 2 + i * 2) * 1.6; F.poly([[c * 32 - s * 3, -64 + s * 32 + c * 3], [c * 32 + s * 3, -64 + s * 32 - c * 3], [c * l, -64 + s * l]], i % 2 ? EMBER : GOLD, { b: 1.6, v: 0.44 }); } // halo
    F.ball(0, -64, 33.5, GOLD, 0.4); F.ball(0, -64, 31, EMBER, 0.2);
    motes(F, a, false, E, 70, -58);
    const wing = (x, y, s, dim) => { // s = side; long blades, then coverts, then gold scales
      const row = (n, q0, dq, l0, dl, w, ramp, v, edge) => { for (let i = n - 1; i >= 0; i--) { const q = q0 + i * dq - fl * (1 + i * 0.05), l = l0 - i * dl, c = Math.cos(q) * s, d = -Math.sin(q), px = -d, py = c;
        F.poly([[x + px * w * 0.6, y + py * w * 0.6], [x + c * l * 0.55 + px * w * 1.2, y + d * l * 0.55 + py * w * 1.2], [x + c * l * 0.88 + px * w * 0.8, y + d * l * 0.88 + py * w * 0.8], [x + c * l, y + d * l], [x + c * l * 0.7 - px * w, y + d * l * 0.7 - py * w], [x - px * w * 0.6, y - py * w * 0.6]], ramp, { b: 2.2, v: v - dim - i * 0.012 });
        F.line(x + c * l * 0.4, y + d * l * 0.4, x + c * l * 0.92, y + d * l * 0.92, 0.7, ramp[1]); if (edge) { F.line(x + c * l * 0.8 + px, y + d * l * 0.8 + py, x + c * l * 0.98, y + d * l * 0.98, 1.3, E[i & 1]); } } };
      row(10, 1.12, -0.19, 76, 3.4, 4.6, EMBER, 0.56, true); row(8, 1.16, -0.23, 50, 2.6, 4.4, R('#3a1206', '#702a0c', '#b04a14', '#e0782a', '#ffb45a', '#ffe9b0'), 0.54, false); row(6, 1.2, -0.3, 29, 1.8, 4.4, GOLD, 0.6, false);
      F.limb(x, y, x + s * 13, y - 19, 11, 7, GOLD, 0.52 - dim); F.ball(x + s * 13, y - 19, 4.6, METAL, 0.5 - dim); F.glow(x + s * 13, y - 19, 2, E); F.poly([[x + s * 11, y - 22], [x + s * 16, y - 21], [x + s * 17, y - 33]], BONE, { b: 1.2, v: 0.62 - dim });
    };
    wing(11, -62, 1, 0.1); wing(-11, -62, -1, 0);
    for (let i = 0; i < 7; i++) { const u = i - 3, sway = Math.sin(a + i) * 1.6, x = u * 9 + sway, l = 5 + Math.abs(u) * 2.6; F.poly([[-4 + u * 1.4, -34], [4 + u * 1.4, -34], [x + 5, -l - 7], [x, -l + 3], [x - 5, -l - 7]], i % 2 ? GOLD : EMBER, { b: 2, v: 0.4 + (i % 2) * 0.12 }); F.glow(x, -l - 4, 1.7, E); F.line(u * 1.4, -31, x, -l - 8, 0.7, EMBER[0]); } // tail fan
    for (const s of [-1, 1]) { const x = s * 9; F.limb(x, -34, x + s * 7, -22, 10, 7, EMBER, 0.5); F.limb(x + s * 7, -22, x + s * 5, -11, 5, 4, GOLD, 0.56); F.poly([[x + s * 4, -25], [x + s * 11, -25], [x + s * 8, -17]], GOLD, { b: 1.4, v: 0.66 }); for (const q of [-7, -1, 5]) F.poly([[x + s * 5 - 2, -12], [x + s * 5 + 2, -12], [x + s * 5 + q * 0.9 + 1, -6], [x + s * 5 + q, -1]], BONE, { b: 1, v: 0.66 }); } // legs and talons
    F.poly([[-15, -66], [-9, -75], [9, -75], [15, -66], [15, -48], [8, -33], [0, -28], [-8, -33], [-15, -48]], EMBER, { b: 6, v: 0.5 });                 // body
    for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) if (Math.abs(i) < 3 - r * 0.5) F.poly([[i * 5 - 2.6 + (r % 2) * 2.5, -44 + r * 4], [i * 5 + 2.6 + (r % 2) * 2.5, -44 + r * 4], [i * 5 + (r % 2) * 2.5, -38 + r * 4]], r % 2 ? GOLD : EMBER, { b: 1, v: 0.6 }); // breast feathers
    F.poly([[-12, -70], [12, -70], [12, -55], [0, -43], [-12, -55]], GOLD, { b: 2.6, v: 0.58 }); F.poly([[-9, -67], [9, -67], [9, -56], [0, -47], [-9, -56]], DARK, { b: 1.6, v: 0.42 }); F.ball(0, -59, 5.8, GOLD, 0.6); F.glow(0, -59, 4.4 + Math.sin(a) * 0.4, E); F.line(-9, -59, -6, -59, 1, GOLD[4]); F.line(6, -59, 9, -59, 1, GOLD[4]); // shield
    for (const s of [-1, 1]) F.poly([[s * 8, -75], [s * 18, -71], [s * 21, -62], [s * 12, -64]], GOLD, { b: 2, v: s < 0 ? 0.62 : 0.5 }); // shoulder guards
    F.limb(0, -73, 3, -82, 13, 12, EMBER, 0.5); for (let i = 0; i < 3; i++) F.line(-5 + i * 0.6, -74 - i * 3, 8 + i * 0.4, -74 - i * 3, 1.2, GOLD[3]);   // neck rings
    // head, turned to the enemy
    for (const [l, u, r] of [[21, 3, EMBER], [23, 11, GOLD], [20, 19, EMBER]]) F.poly([[2, -88 - u * 0.2], [7, -95 - u * 0.1], [3 - l * 0.6, -95 - u * 0.8 + fl * 8], [1 - l, -90 - u + fl * 14]], r, { b: 1.8, v: 0.58 }); // plume
    F.poly([[-6, -84], [-4, -95], [5, -100], [16, -98], [22, -91], [20, -82], [10, -77], [-1, -78]], EMBER, { b: 4, v: 0.58 });
    F.poly([[17, -96], [28, -95], [38, -87], [37, -79], [32, -84], [22, -84]], GOLD, { b: 2.6, v: 0.64 }); F.poly([[19, -84], [30, -83], [31, -78], [21, -78]], GOLD, { b: 1.8, v: 0.36 }); F.line(20, -84, 32, -83.4, 0.9, INK); F.px(25, -92, 2.2, 1.2, INK); // beak
    F.poly([[-5, -95], [18, -99], [19, -95], [-4, -90]], GOLD, { b: 1.4, v: 0.66 }); for (const [x, h] of [[-2, 8], [4, 13], [10, 10], [15, 6]]) F.poly([[x - 2.8, -96 - x * 0.15], [x + 2.8, -97 - x * 0.15], [x + 0.6, -97 - h]], GOLD, { b: 1.2, v: 0.68 }); F.glow(6, -99, 1.6, R('#4ad8ff', '#e8ffff')); // crown
    F.poly([[7, -93], [18, -92], [16, -87], [9, -88]], [INK, INK], { b: 1 }); F.px(10, -91.4, 6, 2.4, E[0]); F.px(13, -91.4, 2.4, 1.6, E[1]); F.line(9, -87, 6, -81, 1, GOLD[4]); F.poly([[-5, -88], [0, -90], [1, -80], [-4, -78]], GOLD, { b: 1.4, v: 0.56 }); // eye, cheek, ear guard
    motes(F, a, true, E, 70, -58);
  },
};
const BOX = { w: 172, h: 146, ox: 86, oy: 134 };
const cache = new Map();
function bake(key, k, fr) {
  const id = `${key}/${k}/${fr}`; let c = cache.get(id); if (c) return c;
  if (cache.size > 160) { cache.clear(); poses.clear(); }
  const F = forgeAt(BOX.w, BOX.h, BOX.ox, BOX.oy, k); DRAW[key](F, (fr / 8) * Math.PI * 2);
  cache.set(id, c = F.canvas()); return c;
}
// A pose takes a while to paint. The first one is painted at once; the others follow one by one with rests as long as the phone needs,
// and until they are all there it holds still. MODE HP KENTANG leaves it at one.
const poses = new Map(), todo = new Map(); // key/k -> how many are ready; the ones still to paint
let busy = 0;
const rest = (ms) => { if (!busy && todo.size) busy = setTimeout(work, ms); };
function work() {
  busy = 0; const [id, [key, q]] = todo.entries().next().value, n = poses.get(id) || 0, a = performance.now();
  bake(key, q, n); poses.set(id, n + 1); if (n > 6) todo.delete(id);
  rest(Math.max(90, (performance.now() - a) * 4));
}
const more = (key, q) => { const id = `${key}/${q}`; if (!hemat() && !todo.has(id) && !(poses.get(id) > 7)) { todo.set(id, [key, q]); rest(200); } };
function pose(key, q, t, still) {
  const id = `${key}/${q}`, n = poses.get(id) || 0;
  if (!n) { bake(key, q, 0); poses.set(id, 1); } else if (n < 8 && !still) more(key, q); // asked for twice: it is on screen, not just in a picture
  return bake(key, q, n > 7 ? Math.floor(t * 7) & 7 : 0);
}
// painted ahead of time, so the first seconds on screen do not stutter
export function warmEvent(key, ks) { for (const k of ks) more(key, Math.max(0.3, Math.round(k * 20) / 20)); }
const flash = new WeakMap();
const white = (c) => { let w = flash.get(c); if (!w) { w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w.width, w.height); flash.set(c, w); } return w; };

// k = pixels per drawing unit. It always floats, so the shadow is drawn apart from the body.
export function drawEvent(g, key, x, y, { k = 1, f = 1, t = 0, dir = 1, hit = 0, recoil = 0, swing = 0, still = false } = {}) {
  const q = Math.max(0.3, Math.round((k / f) * 20) / 20), c = pose(key, q, t, still), dx = Math.round((swing * 7 - recoil * 3) * q) * f, dy = Math.round(Math.sin(t * 1.9) * 2.5 * q) * f;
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
