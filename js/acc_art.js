// v13: accessories you can see on the machine. The six slots sit at fixed spots found from the body's own
// silhouette (head top, back, flank...), so the same crown fits a mecha, a tank or an event machine.
import { R, METAL, DARK, INK, BRASS, hx } from './foe_art.js?v=4';
import { BONE, forgeAt } from './event_art.js?v=2';
import { icoRows } from './item_ico.js?v=2';
import { TIER } from './data.js?v=10';

const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const ramps = {};
const rampOf = (tier) => (ramps[tier] ||= (() => { const c = TIER[tier].color; return R(mix(c, '#06040c', 0.86), mix(c, '#0a0814', 0.66), mix(c, '#10101c', 0.4), mix(c, '#101018', 0.14), mix(c, '#ffffff', 0.26), mix(c, '#ffffff', 0.7)); })());
const RED = R('#2a0508', '#5c0d14', '#9a1c22', '#d63a34', '#ff7a5a', '#ffd0b0'), CLOTH = 0.5;
const W = hx('#ffffff'), HOT = hx('#ffb03a'), SAND = R('#3b2f22', '#5e4c35', '#836c4b', '#a98f66', '#cdb488', '#efe0ba');

// drawn in units of 1% body height around the slot's anchor; T = rarity ramp, a = 0..2pi phase
const TOP = {
  halo(F, T, a) { const y = -11 + Math.sin(a) * 1; for (let i = 0; i < 26; i++) { const q = i * 0.2417; if (Math.sin(q) < 0) F.ball(Math.cos(q) * 15, y + Math.sin(q) * 4.4, 1.7, T, 0.5); } for (let i = 0; i < 26; i++) { const q = i * 0.2417; if (Math.sin(q) >= 0) F.ball(Math.cos(q) * 15, y + Math.sin(q) * 4.4, 2, T, 0.78); } },
  crown(F, T) { F.poly([[-13, 2], [-16, -15], [-8, -7], [0, -20], [8, -7], [16, -15], [13, 2]], T, { b: 3, v: 0.6 }); F.poly([[-13, -2], [13, -2], [13, 3], [-13, 3]], T, { b: 1.5, v: 0.42 }); for (const [x, y] of [[-16, -16], [0, -21], [16, -16]]) F.ball(x, y, 2.2, BONE, 0.7); F.ball(0, -5, 2.4, RED, 0.7); },
  radar(F, T) { F.limb(0, 2, 0, -13, 3, 2.4, METAL); F.poly([[-14, -13], [-9, -28], [9, -14], [0, -8]], T, { b: 4, v: 0.6 }); F.limb(-3, -17, 8, -27, 1.6, 1.4, METAL, 0.7); F.ball(9, -28, 2, RED, 0.8); },
  crest(F, T) { for (let i = 0; i < 6; i++) F.poly([[8 - i * 4, 2], [13 - i * 4, 0], [4 - i * 5.4, -23 + i * 2.2], [-1 - i * 5, -17 + i * 2.4]], i & 1 ? RED : T, { b: 2, v: 0.62 - i * 0.03 }); F.poly([[-14, 0], [13, 0], [10, 4], [-12, 4]], METAL, { b: 1.5 }); },
  siren(F, T, a) { const on = Math.sin(a) > 0; for (const s of [-1, 1]) { const c = (s > 0) === on; F.poly([[s * 8 - 6, 1], [s * 8 - 5, -8], [s * 8, -12], [s * 8 + 5, -8], [s * 8 + 6, 1]], c ? [T[4], T[5]] : T, { b: 3, v: c ? 0.8 : 0.42 }); if (c) for (const [x, y] of [[0, -18], [-9, -14], [9, -14]]) F.px(s * 8 + x - 1, y, 2, 2, T[5]); } F.poly([[-16, 0], [16, 0], [16, 4], [-16, 4]], DARK, { b: 1.5, v: 0.6 }); },
  lamp(F, T) { F.poly([[-16, 0], [16, 0], [16, 3], [-16, 3]], METAL, { b: 1 }); for (const x of [-10, 0, 10]) { F.ball(x, -5, 5, T, 0.5); F.ball(x + 1.6, -5, 3, [W, HOT], 0.3); } },
  antenna(F, T, a) { const s = Math.sin(a) * 2; F.limb(-3, 2, -8 + s, -34, 2, 1.2, METAL, 0.7); F.limb(5, 2, 7 + s, -22, 2, 1.2, METAL, 0.6); F.limb(-10, -16, 0, -17, 1.4, 1.4, T, 0.7); F.limb(-11, -23, -2, -24, 1.2, 1.2, T, 0.7); F.ball(-8 + s, -35, 2, RED, 0.9); F.ball(7 + s, -23, 1.8, T, 0.8); },
  flag(F, T, a) { F.limb(-2, 3, -2, -36, 2, 1.6, METAL, 0.7); for (let i = 0; i < 9; i++) { const y = -34 + Math.sin(a - i * 0.7) * 1.7; F.poly([[-1 - i * 2.8, y], [-4.6 - i * 2.8, y], [-4.6 - i * 2.8, y + 7], [-1 - i * 2.8, y + 7]], T, { b: 1, v: 0.66 - (i & 1) * 0.07 }); F.poly([[-1 - i * 2.8, y + 7], [-4.6 - i * 2.8, y + 7], [-4.6 - i * 2.8, y + 14], [-1 - i * 2.8, y + 14]], BONE, { b: 1, v: 0.7 }); } },
  horn(F, T) { for (const [y, l] of [[-4, 19], [-12, 14]]) { F.limb(-9, y, 3, y, 4, 5, METAL, 0.6); F.poly([[1, y - 2.4], [l, y - 7], [l, y + 6], [1, y + 2.4]], T, { b: 2.5, v: 0.6 }); F.limb(l, y - 6, l, y + 5, 2, 2, DARK, 0.4); } F.limb(-4, 3, -4, -12, 2.4, 2, DARK); },
  cone(F) { const O = R('#3a1402', '#7a2c06', '#c04c0c', '#f0721c', '#ffa04a', '#ffe0b0'); F.poly([[-10, 3], [-2, -25], [2, -25], [10, 3]], O, { b: 4, v: 0.56 }); F.poly([[-7.6, -5], [-5.6, -12], [5.6, -12], [7.6, -5]], BONE, { b: 2, v: 0.72 }); F.poly([[-14, 1], [14, 1], [14, 5], [-14, 5]], O, { b: 1.5, v: 0.4 }); },
  // CELESTIAL (relik.js)
  xcrown(F, T, a) { const y = Math.sin(a) * 0.9, L = [T[4], T[5]]; F.poly([[-15, 2], [-20, -19], [-9, -9], [-6, -23], [0, -13], [6, -23], [9, -9], [20, -19], [15, 2]], T, { b: 3, v: 0.62 }); F.poly([[-15, -2], [15, -2], [15, 3], [-15, 3]], T, { b: 1.5, v: 0.4 }); for (const x of [-9, 0, 9]) F.ball(x, 0.4, 1.9, [W, T[5]], 0.4); F.poly([[0, -40 + y], [2.6, -32 + y], [10, -30 + y], [2.6, -28 + y], [0, -20 + y], [-2.6, -28 + y], [-10, -30 + y], [-2.6, -32 + y]], L, { b: 2, v: 0.8 }); F.ball(0, -30 + y, 2.2, [W, W], 0.5); for (let i = 0; i < 3; i++) { const q = a + i * 2.09; F.ball(Math.cos(q) * 20, -28 + Math.sin(q) * 5, 1.5, [T[5], W], 0.5); } },
};
const BACK = {
  xwings(F, T, a) { const s = Math.sin(a) * 0.08; for (const [n, l0, q0, d] of [[7, 58, -1.75, 0.2], [5, 36, -2.9, 0.2]]) for (let i = 0; i < n; i++) { const q = q0 - i * d + s * (1 + i * 0.2), l = l0 - i * 4.6, c = Math.cos(q), r = Math.sin(q); F.poly([[1 - r * 3.4, c * 3.4], [c * l * 0.6 - r * 4.6, r * l * 0.6 + c * 4.6], [c * l, r * l], [c * l * 0.55 + r * 2, r * l * 0.55 - c * 2], [1 + r * 2, -c * 2]], i & 1 ? T : [T[2], T[3], T[4], T[5]], { b: 2, v: 0.68 - i * 0.03 }); } F.ball(0, 0, 5.4, T, 0.6); F.ball(0, 0, 2.6, [W, T[5]], 0.4); },
  wings(F, T, a) { const s = Math.sin(a) * 0.09; for (let i = 0; i < 6; i++) { const q = -2.0 - i * 0.27 + s * (1 + i * 0.3), l = 52 - i * 5.5, c = Math.cos(q), d = Math.sin(q); F.poly([[2 - d * 3.6, c * 3.6], [c * l * 0.6 - d * 4.4, d * l * 0.6 + c * 4.4], [c * l, d * l], [c * l * 0.6 + d * 3, d * l * 0.6 - c * 3], [2 + d * 3.6, -c * 3.6]], i & 1 ? DARK : T, { b: 2.2, v: 0.62 - i * 0.03 }); } F.ball(0, 0, 5, METAL, 0.55); },
  cape(F, T, a) { const s = Math.sin(a) * 2.4; F.poly([[6, -14], [-6, -13], [-19 + s * 0.4, 14], [-29 + s, 47], [-20 + s, 42], [-14 + s, 50], [-7 + s, 43], [2 + s * 0.6, 49], [8, 16]], T, { b: 5, v: CLOTH }); for (const [x, e] of [[-4, -18], [1, -8]]) F.line(x, -6, e + s, 40, 1, T[1]); F.poly([[-9, -16], [8, -17], [8, -11], [-8, -10]], BRASS, { b: 2, v: 0.62 }); },
  jetpack(F, T, a) { for (const [x, v] of [[-2, 0.4], [-12, 0.58]]) { F.poly([[x - 5, -16], [x, -22], [x + 5, -16], [x + 5, 14], [x - 5, 14]], T, { b: 4, v }); F.poly([[x - 4, 14], [x + 4, 14], [x + 6, 20], [x - 6, 20]], DARK, { b: 1.5, v: 0.6 }); const l = 9 + Math.sin(a + x) * 4; F.poly([[x - 4, 20], [x + 4, 20], [x, 20 + l]], [hx('#ff7a1a'), HOT, W], { b: 3, v: 0.6 }); F.px(x - 3, -6, 6, 1.6, INK); } },
  banner(F, T, a) { const s = Math.sin(a) * 1.2; F.limb(-4, 16, -8, -52, 2.6, 2, METAL, 0.65); F.limb(-26, -49, 2, -50, 2, 2, BRASS, 0.7); F.poly([[-25, -48], [0, -49], [-1 + s, -14], [-12 + s, -4], [-24 + s, -13]], T, { b: 3, v: 0.54 }); F.ball(-12 + s * 0.5, -32, 6, BONE, 0.6); F.ball(-10 + s * 0.5, -33, 4.6, T, 0.4); F.ball(-8, -54, 2.6, BRASS, 0.8); },
  tanks(F, T) { for (const [x, v] of [[-1, 0.42], [-11, 0.58]]) { F.limb(x, -14, x, 14, 11, 11, T, v); F.limb(x - 5, -6, x + 5, -6, 2, 2, DARK, 0.4); F.limb(x - 5, 7, x + 5, 7, 2, 2, DARK, 0.4); F.limb(x, -20, x, -23, 4, 4, METAL, 0.7); } F.limb(-11, -23, -1, -23, 1.6, 1.6, BRASS); },
  stacks(F, T, a) { for (const [x, h, v] of [[0, 30, 0.42], [-8, 38, 0.58]]) { F.limb(x, 12, x - 2, -h, 6.4, 6, METAL, v); F.limb(x - 1, -4, x - 1.4, -10, 8, 8, T, v + 0.06); F.limb(x - 2, -h, x - 4, -h - 4, 7, 7, DARK, 0.5); const s = (a / 6.283 + x) % 1; F.ball(x - 5 - s * 6, -h - 8 - s * 8, 2.4 + s * 2, R('#2a2c34', '#4c505c', '#7a808c'), 0.6); } },
  drum(F, T) { F.ball(-8, 0, 16, METAL, 0.42); F.ball(-8, 0, 13, T, 0.56); for (let i = 0; i < 8; i++) F.ball(-8 + Math.cos(i * 0.785) * 8.6, Math.sin(i * 0.785) * 8.6, 2.4, BRASS, 0.66); F.ball(-8, 0, 3.4, DARK, 0.6); F.limb(2, 10, 12, 14, 5, 5, BRASS, 0.5); },
  tire(F, T) { F.ball(-7, 2, 17, DARK, 0.42); for (let i = 0; i < 12; i++) F.px(-7 + Math.cos(i * 0.52) * 15 - 1, 2 + Math.sin(i * 0.52) * 15 - 1, 2.4, 2.4, INK); F.ball(-7, 2, 9.4, T, 0.6); F.ball(-7, 2, 3.4, METAL, 0.4); for (let i = 0; i < 5; i++) F.px(-7.6 + Math.cos(i * 1.257) * 6, 1.4 + Math.sin(i * 1.257) * 6, 1.4, 1.4, INK); },
};
const SIDE = {
  xsun(F, T, a) { for (let i = 0; i < 12; i++) { const q = i * 0.5236 + a * 0.083, l = i & 1 ? 15 : 21, c = Math.cos(q), r = Math.sin(q); F.poly([[c * 9 - r * 2.8, r * 9 + c * 2.8], [c * l, r * l], [c * 9 + r * 2.8, r * 9 - c * 2.8]], i & 1 ? T : [T[3], T[4], T[5]], { b: 1.5, v: 0.64 }); } F.ball(0, 0, 11, T, 0.5); F.ball(0, 0, 7.4, [T[3], T[4], T[5]], 0.6); F.ball(0, 0, 3.6, [W, T[5]], 0.4); },
  emblem(F, T) { F.poly([[-9, -11], [0, -13], [9, -11], [8, 3], [0, 12], [-8, 3]], T, { b: 3, v: 0.56 }); F.poly([[0, -9], [2.2, -3], [7, -3], [3, 1], [5, 7], [0, 3.4], [-5, 7], [-3, 1], [-7, -3], [-2.2, -3]], BONE, { b: 1, v: 0.8 }); },
  lights(F, T, a) { const n = Math.floor((a / 6.283) * 4); F.poly([[-20, -3], [20, -3], [20, 4], [-20, 4]], DARK, { b: 1.5, v: 0.4 }); for (let i = 0; i < 7; i++) F.px(-18 + i * 5.4, -1.4, 3.6, 3.6, (i + n) % 4 ? T[4] : W); },
  spikes(F, T) { F.poly([[-18, 2], [18, 2], [17, 8], [-17, 8]], METAL, { b: 2 }); for (const [x, h] of [[-13, 13], [-4, 17], [5, 17], [14, 13]]) F.poly([[x - 4, 3], [x + 4, 3], [x + 2, 3 - h]], T, { b: 2, v: 0.62 }); },
  skirt(F, T) { F.poly([[-22, -5], [22, -5], [22, 0], [-22, 0]], METAL, { b: 1.5 }); for (let i = 0; i < 4; i++) { const x = -21 + i * 10.8; F.poly([[x, 0], [x + 9.6, 0], [x + 9, 15], [x + 1, 15]], T, { b: 2.4, v: 0.58 - i * 0.03 }); F.px(x + 4, 3, 1.6, 1.6, INK); } },
  chain(F, T) { for (let i = 0; i < 11; i++) { const x = -20 + i * 4, y = -4 + 10 * (1 - ((i - 5) / 5) ** 2); F.ball(x, y, 2.9, i & 1 ? METAL : T, 0.62); F.px(x - 0.6, y - 0.6, 1.4, 1.4, INK); } },
  sandbag(F) { for (const [x, y] of [[-14, 8], [0, 9], [14, 8], [-7, 0], [7, 0]]) { F.limb(x - 4, y, x + 4, y, 9, 9, SAND, 0.52); F.line(x - 5, y + 1, x + 5, y + 1, 0.8, SAND[1]); } },
  net(F, T) { const G = R('#141c0e', '#26351a', '#3f5628', '#5f7d3c', '#8aa65c'); for (let i = -3; i <= 3; i++) { F.limb(i * 6 - 5, -9, i * 6 + 5, 11, 1.6, 1.6, G, 0.5); F.limb(i * 6 + 5, -9, i * 6 - 5, 11, 1.6, 1.6, G, 0.6); } for (const [x, y] of [[-13, -3], [-3, 5], [7, -4], [14, 5], [2, -7]]) F.ball(x, y, 3.2, T, 0.5); },
};

const cache = new Map();
// one accessory, baked: { cv, ox, oy }
function sprite(it, k, fr) {
  const id = `${it.kind}/${it.tier}/${k}/${fr}`; let s = cache.get(id); if (s) return s;
  if (cache.size > 260) cache.clear();
  const D = TOP[it.kind] || BACK[it.kind] || SIDE[it.kind];
  if (D) { const F = forgeAt(120, 130, 72, 70, k); D(F, rampOf(it.tier), (fr / 4) * Math.PI * 2); s = { cv: F.canvas(), ox: Math.round(72 * k), oy: Math.round(70 * k) }; }
  else { // chip and charm: their own item picture with a dark outline
    const c = document.createElement('canvas'), g = c.getContext('2d'), col = TIER[it.tier].color, ink = { '#': col, o: mix(col, '#ffffff', 0.6), d: mix(col, '#0a0814', 0.55) }; c.width = c.height = 14;
    const rows = icoRows(it), px = (dx, dy, one) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { g.fillStyle = one || ink[ch]; g.fillRect(x + 1 + dx, y + 1 + dy, 1, 1); } }));
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(x, y, '#0a080d'); px(0, 0);
    s = { cv: c, ox: 7, oy: 7 };
  }
  cache.set(id, s); return s;
}
export const visibleAcc = (by) => !!(by.aks1 || by.aks2 || by.aks3 || by.aks4 || by.aks5 || by.aks6);

// spots: { h, top:[x,y], back:[x,y], side:[x,y], x0, x1 } in pixels from the ground point (see spotsOf in mecha2d.js)
export function drawAcc(g, by, S, layer, t) {
  const f = S.h > 210 ? 2 : 1, k = Math.round((S.h / 100 / f) * 0.92 * 20) / 20, fr = Math.floor(t * 5) & 3;
  const put = (it, [x, y], kk = k, z = f) => { const s = sprite(it, kk, fr); g.drawImage(s.cv, Math.round(x) - s.ox * z, Math.round(y) - s.oy * z, s.cv.width * z, s.cv.height * z); };
  if (layer === 'back') { if (by.aks2) put(by.aks2, S.back, Math.round(k * 1.25 * 20) / 20); return; }
  if (by.aks3) put(by.aks3, S.side);
  if (by.aks1) put(by.aks1, S.top);
  const z = Math.max(1, Math.round(S.h / 90));
  if (by.aks4) { // chip: a hologram hovering behind the head
    const x = S.x0 + S.h * 0.06, y = -S.h * 1.02 + Math.sin(t * 2.2) * 2 * f; g.save(); g.globalAlpha *= 0.2; g.fillStyle = TIER[by.aks4.tier].color; for (let i = 0; i < 5; i++) g.fillRect(Math.round(x - (3 + i) * z), Math.round(y + (8 + i * 2) * z), (6 + i * 2) * z, z); g.restore(); put(by.aks4, [x, y], 1, z);
  }
  if (by.aks5) { // coating: glints running over the plates
    g.fillStyle = TIER[by.aks5.tier].color; for (let i = 0; i < 4; i++) { const p = (t * 0.45 + i * 0.25) % 1, x = Math.round(S.side[0] + (((i * 37) % 11) / 11 - 0.5) * S.h * 0.5), y = Math.round(-S.h * (0.25 + (((i * 53) % 13) / 13) * 0.5)), q = Math.round(Math.sin(p * Math.PI) * 3) * f; if (q > 0) { g.fillRect(x - q, y, q * 2 + f, f); g.fillRect(x, y - q, f, q * 2 + f); g.save(); g.fillStyle = '#fff'; g.fillRect(x, y, f, f); g.restore(); } }
  }
  if (by.aks6) { // charm: swings on a cord from the front
    const a = Math.sin(t * 2.4) * 0.22, x0 = S.side[0] + S.h * 0.2, y0 = S.side[1] - S.h * 0.02, l = S.h * 0.13; g.fillStyle = '#d9b26a'; for (let i = 0; i < l; i += f) g.fillRect(Math.round(x0 + Math.sin(a) * i), Math.round(y0 + i), f, f); put(by.aks6, [x0 + Math.sin(a) * (l + 6 * z), y0 + l + 5 * z], 1, z);
  }
}
