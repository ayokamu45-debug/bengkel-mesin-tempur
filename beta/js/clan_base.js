// CLAN BASES (js/clan_base.js): the four fortresses of SERBU MARKAS, drawn in the fight and on the MARKAS screen.
// Forged once per look like the other bases (js/bases.js); lights, fire and damage are drawn over it every frame.
// Origin = the base point on the ground, up is negative. They look to the left, where the attackers come from.
import { forge, R, hx, METAL, DARK, BLACK } from './foe_art.js?v=5';
import { box, disc, flame } from './fieldart.js?v=12';

const c = hx, W = 270, H = 210, OX = 135, OY = 194;
const RUST = R('#1a0d08', '#34190e', '#5a2a14', '#8a421b', '#b9622a', '#e08a45', '#ffc182');
const IRON = R('#0d0c0e', '#1b191c', '#2c2a2e', '#413e42', '#5b575a', '#7d7776', '#a69e98');
const SKY = R('#0a1a2c', '#12324f', '#1d5378', '#2f7ea8', '#5bb0d4', '#a3ddf0', '#eafaff');
const PEARL = R('#26323f', '#42566a', '#657e94', '#90a9bc', '#bacedb', '#dfebf2', '#ffffff');
const VIOLET = R('#120822', '#241040', '#3c1c66', '#5b2f92', '#8450c0', '#b487e6', '#e6d0ff');
const OBSID = R('#08070d', '#12101c', '#1e1a2e', '#2d2743', '#42395f', '#615680', '#8f84ad');
const SLAB = R('#10161d', '#1e2832', '#303e4b', '#475967', '#627786', '#8699a7', '#b4c4cf');
const GOLD = R('#4a2f0a', '#80540f', '#bd8420', '#e8b43c', '#ffdc7a', '#fff6cc');
const LIT = { ember: ['#ff7a1a', '#ffd27a'], valkyrie: ['#3cc4ff', '#e2f8ff'], void: ['#b26bff', '#ecd6ff'], nexus: ['#4ff0d8', '#eafffb'] };
const rows = (F, x, y, n, m, dx, dy, a, w = 3, h = 2) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) F.px(x + i * dx, y + j * dy, w, h, (i * 7 + j * 5 + n) % 4 ? c(a) : c('#121820')); };
const slab = (F, ramp, x0, x1, lit) => { F.poly([[x0 - 6, 3], [x0 + 3, -10], [x1 - 3, -10], [x1 + 6, 3]], ramp, { v: 0.5, b: 3 }); for (let x = x0 + 8; x < x1 - 8; x += 14) F.px(x, -5, 6, 2, c(lit)); };

const MAKE = {
  // EMBER FORGE: a foundry. Two smokestacks, a crucible that pours all day, and one gun that is far too big.
  ember(F) {
    for (const [x, w, h] of [[92, 22, 150], [64, 18, 132], [112, 16, 118]]) { F.poly([[x - w * 0.6, -20], [x - w * 0.42, -h], [x + w * 0.42, -h], [x + w * 0.6, -20]], IRON, { v: 0.46, b: 6 }); F.box(x - w * 0.62, -h - 4, w * 1.24, 9, RUST, { v: 0.55, b: 2 }); for (let y = 40; y < h - 14; y += 18) F.box(x - w * 0.56, -y, w * 1.12, 4, IRON, { v: 0.62, b: 1 }); }
    F.poly([[8, -8], [8, -86], [24, -98], [88, -98], [122, -76], [122, -8]], IRON, { v: 0.42, b: 6 });
    for (let i = 0; i < 5; i++) F.poly([[16 + i * 21, -96], [16 + i * 21, -114], [36 + i * 21, -98]], RUST, { v: 0.55, b: 2 }); // saw roof
    rows(F, 42, -84, 9, 2, 8, 9, '#ff9a3a', 5, 4);
    F.limb(14, -104, -40, -124, 9, 8, METAL, 0.5); F.limb(-40, -124, -62, -118, 8, 7, METAL, 0.45); // the crane that holds the crucible
    F.poly([[-88, -112], [-82, -78], [-70, -68], [-48, -68], [-36, -78], [-30, -112]], IRON, { v: 0.5, b: 7 }); F.poly([[-94, -120], [-90, -108], [-28, -108], [-24, -120]], RUST, { v: 0.62, b: 3 });
    for (const y of [-98, -86]) F.box(-85, y, 52, 4, RUST, { v: 0.5, b: 1 });
    F.poly([[-104, -8], [-98, -44], [-76, -56], [-10, -56], [10, -40], [14, -8]], RUST, { v: 0.46, b: 7 }); // furnace hall
    F.poly([[-72, -7], [-72, -30], [-60, -42], [-34, -42], [-22, -30], [-22, -7]], BLACK, { v: 0.35, b: 4 });
    for (const x of [-94, -14, 2]) { F.box(x, -40, 8, 32, IRON, { v: 0.5, b: 2 }); for (let y = -36; y < -12; y += 7) F.px(x + 3, y, 2, 2, RUST[5]); }
    F.poly([[-2, -64], [12, -76], [46, -76], [54, -64], [50, -52], [2, -52]], RUST, { v: 0.56, b: 4 }); // gun house
    slab(F, IRON, -108, 124, '#c2521a');
  },
  // VALKYRIE: the war helmet of the emblem as a citadel. The wings are the flight decks, the sword is the gate.
  valkyrie(F) {
    const wing = (s, ang, len, w, ramp, v) => { // one blade: root under the helmet, widest in the middle, sharp at the end
      const c0 = Math.cos(ang) * s, s0 = -Math.sin(ang), at = (d, o) => [4 + s * 20 + c0 * d - s0 * o * s, -70 + s0 * d + Math.abs(c0) * o * 1];
      F.poly([at(0, -w * 0.35), at(len * 0.55, -w * 0.62), at(len, 0), at(len * 0.6, w * 0.5), at(0, w * 0.4)], ramp, { v, b: w * 0.34 });
      const p = at(len * 0.3, 0), q = at(len * 0.82, -w * 0.04); F.seam(p[0], p[1], q[0], q[1], SKY);
    };
    for (const s of [-1, 1]) {
      [[1.2, 122], [0.98, 124], [0.76, 122], [0.54, 116], [0.32, 110], [0.12, 100]].forEach(([g, l]) => wing(s, g, l, 21, SKY, 0.62)); // far row
      [[1.08, 96], [0.84, 98], [0.62, 96], [0.4, 90], [0.2, 82], [0.02, 72]].forEach(([g, l]) => wing(s, g, l, 18, PEARL, 0.62)); // near row
      F.poly([[4 + s * 14, -98], [4 + s * 40, -94], [4 + s * 50, -72], [4 + s * 40, -52], [4 + s * 14, -46]], SKY, { v: 0.42, b: 6 }); // shoulder of the wing
      F.poly([[4 + s * 20, -88], [4 + s * 36, -86], [4 + s * 42, -72], [4 + s * 34, -60], [4 + s * 20, -58]], GOLD, { v: 0.45, b: 4 }); F.ball(4 + s * 30, -73, 5, SKY, 0.7);
    }
    // the hall it stands on: two steps with hangar mouths
    F.poly([[-92, -8], [-84, -34], [-62, -42], [70, -42], [92, -34], [100, -8]], PEARL, { v: 0.46, b: 7 }); F.poly([[-60, -36], [-50, -58], [58, -58], [68, -36]], PEARL, { v: 0.56, b: 6 });
    F.box(-82, -37, 172, 4, GOLD, { v: 0.52, b: 1 });
    for (const x of [-80, -56, 40, 64]) { F.poly([[x, -8], [x, -24], [x + 4, -29], [x + 16, -29], [x + 20, -24], [x + 20, -8]], DARK, { v: 0.16, b: 2 }); F.px(x + 3, -25, 14, 2, c('#7fdcff')); F.px(x + 5, -11, 10, 2, c('#2f7ea8')); }
    // helmet
    F.poly([[-34, -54], [-38, -92], [-34, -122], [-20, -146], [4, -156], [28, -146], [42, -122], [46, -92], [42, -54], [30, -46], [24, -72], [4, -80], [-16, -72], [-22, -46]], PEARL, { v: 0.6, b: 10 });
    for (const s of [-1, 1]) { F.seam(4 + s * 12, -148, 4 + s * 30, -112, SLAB); F.poly([[4 + s * 34, -112], [4 + s * 47, -122], [4 + s * 44, -98], [4 + s * 37, -92]], GOLD, { v: 0.55, b: 3 }); }
    F.poly([[-20, -72], [4, -82], [28, -72], [24, -46], [-16, -46]], DARK, { v: 0.1, b: 2 }); // the dark of the face
    F.poly([[-39, -104], [-34, -110], [4, -102], [42, -110], [47, -104], [42, -96], [4, -90], [-34, -96]], GOLD, { v: 0.56, b: 3 }); // brow
    for (const s of [-1, 1]) F.poly([[4 + s * 8, -86], [4 + s * 28, -92], [4 + s * 30, -84], [4 + s * 12, -78]], SKY, { v: 0.05, b: 1 });
    F.poly([[-3, -96], [-5, -150], [4, -186], [13, -150], [11, -96], [4, -84]], GOLD, { v: 0.58, b: 4 }); F.poly([[4, -146], [9, -132], [4, -116], [-1, -132]], SKY, { v: 0.72, b: 2 }); // crest
    // the sword: hilt under the brow, blade down to the ground
    F.poly([[-22, -62], [-18, -68], [26, -68], [30, -62], [26, -57], [-18, -57]], GOLD, { v: 0.56, b: 3 }); F.poly([[-7, -57], [15, -57], [14, -14], [4, 1], [-6, -14]], PEARL, { v: 0.62, b: 5 }); F.poly([[1, -54], [7, -54], [6, -14], [4, -8], [2, -14]], SKY, { v: 0.55, b: 1 });
    slab(F, SLAB, -108, 116, '#7fdcff');
  },
  // VOID: obelisks around a hole that swallows the light. The hole itself is drawn live at -8,-98.
  void(F) {
    for (const [x, h, w, l] of [[98, 158, 26, 6], [70, 124, 20, 4], [-92, 116, 22, -6]]) { F.poly([[x - w / 2, -8], [x - w * 0.36 + l, -h * 0.82], [x + l, -h], [x + w * 0.36 + l, -h * 0.8], [x + w / 2, -8]], OBSID, { v: 0.48, b: 5 }); for (let y = 26; y < h * 0.76; y += 13) F.px(x - 2 + l * (y / h), -y, 4, 7, c((y / 13 | 0) % 3 ? '#7a3fc4' : '#d9b0ff')); }
    for (const s of [-1, 1]) { // the claws of the gate
      const q = (x, y) => [-8 + s * x, y];
      F.poly([q(26, -30), q(50, -46), q(64, -84), q(60, -122), q(38, -152), q(14, -164), q(34, -140), q(46, -112), q(46, -84), q(34, -58), q(18, -44)], VIOLET, { v: 0.5, b: 7 });
      F.poly([q(56, -96), q(78, -110), q(60, -118)], OBSID, { v: 0.62, b: 2 }); F.poly([q(60, -72), q(80, -80), q(62, -90)], OBSID, { v: 0.6, b: 2 });
      F.poly([q(30, -48), q(44, -58), q(52, -80), q(46, -76), q(34, -56)], OBSID, { v: 0.7, b: 1 });
    }
    F.poly([[-84, -8], [-70, -36], [-44, -50], [30, -50], [56, -36], [70, -8]], OBSID, { v: 0.5, b: 8 });
    F.poly([[-36, -7], [-32, -30], [-8, -44], [16, -30], [20, -7]], BLACK, { v: 0.1, b: 2 });
    F.poly([[-8, -40], [-2, -30], [-8, -20], [-14, -30]], VIOLET, { v: 0.75, b: 2 });
    for (const [x, y] of [[-64, -26], [-52, -34], [34, -34], [46, -26]]) F.poly([[x, y - 7], [x + 5, y], [x, y + 7], [x - 5, y]], VIOLET, { v: 0.7, b: 2 });
    for (const x of [-78, -62, 44, 60]) F.poly([[x - 6, 2], [x + 1, -20], [x + 8, 2]], OBSID, { v: 0.64, b: 2 });
    slab(F, OBSID, -100, 116, '#8a4be0');
  },
  // NEXUS: the hexagon of the emblem as a vault, six metres of steel around one cube, wedged between two bunkers.
  nexus(F) {
    const cx = 4, cy = -98, hex = (r, k = 1) => [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3 - Math.PI / 2; return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r]; }), at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    // bunkers, plate over plate, lower towards the outside
    for (const s of [-1, 1]) {
      const q = (x, y) => [cx + s * x, y];
      F.poly([q(30, -8), q(30, -112), q(58, -124), q(82, -112), q(88, -8)], METAL, { v: 0.36, b: 6 });
      F.poly([q(52, -8), q(56, -88), q(74, -98), q(100, -86), q(108, -8)], SLAB, { v: 0.44, b: 8 });
      F.poly([q(74, -8), q(78, -54), q(94, -62), q(114, -50), q(121, -8)], SLAB, { v: 0.56, b: 8 });
      F.poly([q(80, -50), q(94, -57), q(110, -47), q(110, -40), q(94, -49), q(80, -42)], GOLD, { v: 0.5, b: 2 });
      F.poly([q(58, -84), q(74, -93), q(97, -82), q(97, -75), q(74, -85), q(58, -76)], GOLD, { v: 0.45, b: 2 });
      for (let i = 0; i < 3; i++) { F.box(cx + s * (84 + i * 10) - 3, -34, 6, 14, DARK, { v: 0.2, b: 1 }); F.px(cx + s * (84 + i * 10) - 1, -31, 2, 8, c('#4ff0d8')); }
      for (const y of [-68, -56]) F.px(cx + s * 70 - 6, y, 12, 3, c('#4ff0d8'));
      F.poly([q(56, -120), q(60, -134), q(80, -134), q(86, -120), q(82, -110), q(58, -110)], METAL, { v: 0.52, b: 4 }); // gun house
    }
    for (const [x, y] of [[-76, -128], [-76, -120], [62, -128], [62, -120]]) { F.box(x - 40, y, 42, 5, METAL, { v: 0.6, b: 2 }); F.box(x - 44, y - 1, 7, 7, DARK, { v: 0.6, b: 2 }); } // every gun points at the attackers
    // the six clamps and the ring they hold
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2, [x, y] = at(a, 76), u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], P = (d, o) => [x + u[0] * d + n[0] * o, y + u[1] * d + n[1] * o]; F.poly([P(-22, -13), P(4, -13), P(11, -7), P(11, 7), P(4, 13), P(-22, 13)], METAL, { v: 0.42, b: 4 }); F.poly([P(-8, -6), P(3, -6), P(3, 6), P(-8, 6)], DARK, { v: 0.2, b: 2 }); }
    F.poly(hex(69), SLAB, { v: 0.66, b: 9 }); F.poly(hex(56), METAL, { v: 0.3, b: 4 }); F.poly(hex(51), DARK, { v: 0.12, b: 3 });
    for (let i = 0; i < 3; i++) { // armour shutters around the cube
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], P = (d, o) => [cx + u[0] * d + n[0] * o, cy + u[1] * d + n[1] * o];
      F.poly([P(25, -14), P(30, 0), P(25, 14), P(33, 23), P(41, 19), P(44, 0), P(41, -19), P(33, -23)], SLAB, { v: 0.6, b: 4 }); F.limb(...P(36, -9), ...P(36, 9), 3, 3, DARK, 0.3);
      const b = a + Math.PI / 3; F.ball(...at(b, 45), 4, SLAB, 0.7);
    }
    // the gate below
    F.poly([[-44, -4], [-38, -34], [-26, -42], [34, -42], [46, -34], [52, -4]], SLAB, { v: 0.6, b: 7 }); F.poly([[-24, -5], [-24, -26], [-17, -33], [25, -33], [32, -26], [32, -5]], METAL, { v: 0.32, b: 4 });
    F.seam(4, -31, 4, -6, BLACK); for (const x of [-20, 9]) { F.box(x, -25, 19, 5, GOLD, { v: 0.5, b: 1 }); F.box(x, -14, 19, 4, METAL, { v: 0.6, b: 1 }); }
    for (let i = 0; i < 6; i++) F.px(-34 + i * 14, -39, 6, 2, c('#4ff0d8'));
    slab(F, SLAB, -118, 126, '#4ff0d8');
  },
};
const baked = {};
const bake = (k) => (baked[k] ||= (() => { const F = forge(W, H, OX, OY); MAKE[k](F); return F.canvas(); })());
const white = {}, ruins = {};
const flat = (k) => (white[k] ||= (() => { const s = bake(k), n = document.createElement('canvas'); n.width = W; n.height = H; const g = n.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); return n; })());
// a broken base: every few columns the wall ends at another height, what is left is burnt, and the rest lies in front of it
function ruin(k) {
  return (ruins[k] ||= (() => {
    const s = bake(k), n = document.createElement('canvas'); n.width = W; n.height = H; const g = n.getContext('2d'); g.imageSmoothingEnabled = false;
    const rnd = (i) => { const v = Math.sin(i * 127.1 + k.length * 31.7) * 43758.5; return v - Math.floor(v); };
    let cut = 0;
    for (let x = 0; x < W; x += 3) { if (x % 15 === 0) cut = 28 + rnd(x) * 48 + (Math.abs(x - 170) < 26 ? 34 : 0); const top = Math.round((OY - cut - rnd(x + 1) * 9) / 2) * 2; g.drawImage(s, x, top, 3, H - top, x, top, 3, H - top); }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,8,12,.52)'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(4,4,6,.55)'; g.fillRect(Math.round(rnd(i) * W), OY - Math.round(rnd(i + 50) * 60), 3 + Math.round(rnd(i + 9) * 12), 2); }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) { // rubble
      const w = 10 + Math.round(rnd(i + 80) * 16), h = 6 + Math.round(rnd(i + 90) * 9), x = 18 + Math.round(rnd(i + 70) * (W - 50));
      g.fillStyle = '#07090d'; g.fillRect(x - 1, OY + 4 - h - 1, w + 2, h + 1); g.drawImage(s, 70 + Math.round(rnd(i + 60) * 110), OY - 50 - Math.round(rnd(i + 61) * 30), w, h, x, OY + 4 - h, w, h); g.fillStyle = 'rgba(8,8,12,.45)'; g.fillRect(x, OY + 4 - h, w, h);
    }
    return n;
  })());
}
function smoke(pg, x, y, t, n, col) { pg.fillStyle = col; for (let i = 0; i < n; i++) { const q = (t * 0.22 + i / n) % 1, r = Math.round(3 + q * 9); pg.globalAlpha = 0.6 * (1 - q); disc(pg, Math.round(x + Math.sin(i * 2.1 + t * 0.6) * 4 + q * 14), Math.round(y - q * 46), r, col); } pg.globalAlpha = 1; }
const beat = (t, i = 0) => Math.floor(t * 2 + i) % 2;

const LIVE = {
  ember(pg, x, y, t) {
    box(pg, x(-88), y(-116), 58, 5, '#ff8a2a'); for (let i = 0; i < 9; i++) box(pg, x(-86 + i * 6), y(-117 + ((i + Math.floor(t * 3)) % 3)), 4, 2, i % 2 ? '#ffe39a' : '#ffb347');
    const f = Math.floor(t * 9); for (let k = 0; k < 7; k++) box(pg, x(-62 + (k % 2)), y(-66 + k * 4), 4, 4, (k + f) % 3 ? '#ff9a2e' : '#ffe9a8'); // pouring into the hall
    for (let i = 0; i < 4; i++) box(pg, x(-66 + i * 3), y(-10 - i * 7), 40 - i * 6, 7, ['#ffcf6a', '#ff9a2e', '#d9521a', '#7a2412'][i]);
    for (let i = 0; i < 6; i++) { const q = (t * 0.9 + i * 0.17) % 1; box(pg, x(-52 + Math.sin(i * 9) * 26 * q), y(-34 - q * 30), 2, 2, q < 0.6 ? '#ffd27a' : '#ff6a1a'); }
    for (const [a, b] of [[92, -154], [64, -136], [112, -122]]) { flame(pg, x(a), y(b), t, a); smoke(pg, x(a), y(b - 10), t + a, 4, '#241a1a'); }
    box(pg, x(-72), y(-72), 88, 13, '#0d0c0e'); box(pg, x(-70), y(-70), 86, 9, '#5b575a'); box(pg, x(-70), y(-70), 86, 3, '#a69e98'); box(pg, x(-78), y(-74), 12, 17, '#0d0c0e'); box(pg, x(-76), y(-72), 9, 13, '#8a421b'); box(pg, x(-78), y(-68), 3, 6, '#ff9a2e'); // the gun
  },
  valkyrie(pg, x, y, t) {
    const p = 0.5 + 0.5 * Math.sin(t * 2.4);
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) box(pg, x(4 + s * (11 + i * 2)) - 1, y(-83 - i * 0.6), 2, i < 1 || i > 7 ? 2 : 4, i > 2 && i < 6 ? '#ffffff' : '#5fdcff'); pg.globalAlpha = 0.16 + p * 0.14; disc(pg, x(4 + s * 19), y(-83), 11, '#3cc4ff'); pg.globalAlpha = 1; } // eyes
    for (let i = 0; i < 9; i++) { const q = (i + Math.floor(t * 9)) % 12; box(pg, x(3), y(-52 + i * 4.6), 3, 3, q < 3 ? '#ffffff' : '#4cc9f5'); } // light runs down the blade
    for (const s of [-1, 1]) for (const [a, b, i] of [[50, -183, 0], [89, -170, 1], [111, -154, 2], [122, -130, 3], [123, -104, 4]]) box(pg, x(4 + s * a) - 1, y(b), 2, 2, (i + Math.floor(t * 5)) % 5 < 2 ? '#ffffff' : '#3cc4ff');
    for (let i = 0; i < 2; i++) { const q = (t * 0.5 + i * 0.5) % 1, X = x(-72 - q * 62), Y = y(-20 - q * q * 60); pg.globalAlpha = q > 0.85 ? (1 - q) * 6 : 1; box(pg, X - 7, Y, 12, 3, '#eafaff'); box(pg, X - 2, Y - 3, 5, 3, '#5bb0d4'); box(pg, X + 5, Y + 1, 5 + (Math.floor(t * 20) % 4), 1, '#3cc4ff'); } pg.globalAlpha = 1; // fighters leaving the hangar
  },
  void(pg, x, y, t) {
    const X = x(-8), Y = y(-98); pg.globalAlpha = 0.2; disc(pg, X, Y, 40, '#7a3fc4'); pg.globalAlpha = 1;
    for (let a = 0; a < 30; a++) { const q = (a / 30) * Math.PI * 2 + t * 1.1, r = 24 + (a * 7 % 11), s = 0.55 + 0.45 * Math.abs(Math.sin(q + 0.6)); box(pg, X + Math.cos(q) * r, Y + Math.sin(q) * r * s, a % 4 ? 2 : 3, 2, a % 3 ? '#b26bff' : '#ecd6ff'); }
    disc(pg, X, Y, 23, '#8450c0'); disc(pg, X, Y, 21, '#e6d0ff'); disc(pg, X, Y, 19, '#05030a');
    for (let i = 0; i < 8; i++) { const q = (t * 0.35 + i / 8) % 1, a = i * 2.4 + q * 4, r = 74 * (1 - q) + 18; pg.globalAlpha = q; box(pg, X + Math.cos(a) * r, Y + Math.sin(a) * r * 0.8, 3, 3, i % 2 ? '#8f84ad' : '#42395f'); } pg.globalAlpha = 1; // stones that fall in
    for (const [a, b, i] of [[104, -156, 0], [74, -122, 1], [-98, -114, 2]]) box(pg, x(a) - 1, y(b), 3, 4, beat(t, i) ? '#ecd6ff' : '#7a3fc4');
  },
  nexus(pg, x, y, t) {
    const X = x(4), Y = y(-98), p = 0.5 + 0.5 * Math.sin(t * 2), A = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3 - Math.PI / 2);
    A.forEach((a, i) => { const on = (i + Math.floor(t * 3)) % 6 < 2; box(pg, X + Math.cos(a) * 73 - 2, Y + Math.sin(a) * 73 - 2, 5, 5, on ? '#eafffb' : '#2fc4b0'); }); // clamps
    A.forEach((a, i) => { if (i % 2 === 0) return; for (let r = 18; r < 42; r += 2) { const q = (r / 24 - t * 1.4 + 9) % 1; box(pg, X + Math.cos(a) * r - 1, Y + Math.sin(a) * r - 1, 3, 3, q > 0.75 ? '#ffffff' : '#35e0c8'); } }); // power lines
    pg.globalAlpha = 0.16 + p * 0.14; disc(pg, X, Y, 29, '#35e0c8'); pg.globalAlpha = 1;
    for (let r = -17; r <= 17; r++) { const w = r < -8 ? (r + 17) * 1.7 : r > 8 ? (17 - r) * 1.7 : 15; if (w <= 0) continue; for (const s of [-1, 1]) { const top = r < -8 + Math.max(0, 0), hw = Math.round(w); box(pg, s < 0 ? X - hw : X, Y + r, hw, 1, top ? '#d8fff8' : s < 0 ? '#5ff2dc' : '#1fa894'); } } // the cube
    for (let i = 0; i <= 15; i++) { box(pg, X - 15 + i, Y - 8 + i * 0.55, 1, 1, '#ffffff'); box(pg, X + 15 - i, Y - 8 + i * 0.55, 1, 1, '#ffffff'); } box(pg, X, Y, 1, 17, '#ffffff');
  },
};
// o: { t, ratio (HP left 0..1), flash }
export function drawClanBase(pg, bx, gy, k, o) {
  const x = (v) => Math.round(bx + v), y = (v) => Math.round(gy + v), { t } = o, dead = o.ratio <= 0;
  if (dead) {
    pg.drawImage(ruin(k), x(-OX), y(-OY));
    for (const [a, b] of [[-60, -30], [6, -44], [62, -34]]) { flame(pg, x(a), y(b), t, a); smoke(pg, x(a), y(b - 8), t + a, 5, '#17171c'); }
    return;
  }
  pg.drawImage(bake(k), x(-OX), y(-OY));
  LIVE[k](pg, x, y, t);
  if (o.flash) { pg.globalAlpha = 0.45; pg.drawImage(flat(k), x(-OX), y(-OY)); pg.globalAlpha = 1; }
  const n = o.ratio > 0.75 ? 0 : o.ratio > 0.5 ? 1 : o.ratio > 0.25 ? 3 : 5;
  for (const [a, b] of [[-46, -46], [40, -72], [92, -52], [6, -28], [-84, -26]].slice(0, n)) { box(pg, x(a - 9), y(b), 20, 9, '#0a0a0d'); box(pg, x(a - 6), y(b + 2), 12, 4, '#3a1510'); flame(pg, x(a), y(b + 3), t, a); smoke(pg, x(a), y(b - 8), t + a, 4, '#1a1a20'); }
}
export const baseLit = (k) => LIT[k];
