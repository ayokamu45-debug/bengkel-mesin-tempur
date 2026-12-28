// v13: TOKO chests, forged like the machines (js/foe_art.js) and baked once per state.
import { forgeAt, BONE } from './event_art.js?v=3';
import { R, METAL, DARK, BRASS, INK, hx } from './foe_art.js?v=5';

const VIO = R('#13062b', '#2b1159', '#4a2190', '#6d3bc4', '#9a6cec', '#d9c2ff'), GOLD = R('#3a1f04', '#74480c', '#b57a18', '#e8ae32', '#ffd968', '#fff7cf');
const ICE = R('#04202c', '#0a4256', '#13728a', '#2ba7bd', '#6fdfe8', '#e2ffff'), OLIVE = R('#17180c', '#2f3118', '#4c4f27', '#6d7139', '#959a55', '#ccd08c');
const W = hx('#ffffff');
const rays = (F, x, y, n, len, c1, c2) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (0.14 + (0.72 * i) / (n - 1)), l = len * (i % 2 ? 0.72 : 1), dx = Math.cos(a), dy = Math.sin(a); for (let q = 14; q < l; q += 1.6) if ((Math.floor(q) + i) % 3) F.px(x + dx * q, y + dy * q, q < l * 0.5 ? 1.6 : 1, q < l * 0.5 ? 1.6 : 1, q < l * 0.45 ? c2 : c1); } };

const PAINT = [R('#3a0710', '#7a1424', '#c0283c', '#f0525c', '#ff9a90', '#ffe0d8'), ICE, GOLD, VIO];
const DRAW = {
  // PAINT: a big can of colour between two small ones, the brush on top; open = the four colours jump out
  warna(F, open) {
    F.poly([[-46, -1], [46, -1], [50, 3], [-50, 3]], DARK, { b: 1.5, v: 0.4 });
    if (open) { rays(F, 0, -56, 11, 46, GOLD[4], W); PAINT.forEach((c, i) => { const x = -33 + i * 22, y = -78 - (i % 3) * 7; F.limb(x * 0.5, -56, x, y, 5, 3, c, 0.6); F.ball(x, y, 6.5, c, 0.62); F.ball(x + 9, y + 11, 2.6, c, 0.7); }); }
    const can = (x, w, h, c) => { F.poly([[x - w, -h], [x + w, -h], [x + w, -2], [x - w, -2]], METAL, { b: 4, v: 0.55 }); F.poly([[x - w, -h * 0.76], [x + w, -h * 0.76], [x + w, -h * 0.26], [x - w, -h * 0.26]], c, { b: 4, v: 0.55 }); F.poly([[x - w - 2, -h - 3], [x + w + 2, -h - 3], [x + w + 2, -h + 2], [x - w - 2, -h + 2]], METAL, { b: 1.5, v: 0.72 }); for (const [q, l] of [[-0.6, 9], [-0.15, 15], [0.4, 7]]) F.limb(x + w * q, -h, x + w * q, -h + l, 4, 3, c, 0.66); };
    can(-31, 13, 30, PAINT[1]); can(31, 13, 30, PAINT[3]); can(0, 21, 52, PAINT[0]);
    F.poly([[-9, -34], [0, -39], [9, -34], [9, -22], [0, -17], [-9, -22]], GOLD, { b: 3, v: 0.62 });
    if (!open) { F.limb(-22, -64, 14, -58, 5, 5, BRASS, 0.5); F.poly([[12, -64], [30, -60], [29, -52], [11, -54]], BONE, { b: 2, v: 0.6 }); F.poly([[28, -60], [35, -58], [34, -52], [28, -53]], PAINT[2], { b: 1.5, v: 0.6 }); }
  },
  // ACCESSORIES: a royal reactor chest, violet armour in gold
  aks(F, open) {
    F.poly([[-44, -2], [44, -2], [50, 3], [-50, 3]], DARK, { b: 2, v: 0.5 });
    if (open) {
      rays(F, 0, -36, 11, 62, VIO[4], W);
      F.poly([[-38, -40], [38, -40], [44, -72], [32, -82], [-32, -82], [-44, -72]], GOLD, { b: 3, v: 0.5 }); F.poly([[-33, -42], [33, -42], [38, -70], [28, -77], [-28, -77], [-38, -70]], VIO, { b: 6, v: 0.26 });
      for (const x of [-18, 0, 18]) F.line(x, -44, x * 1.12, -74, 1, VIO[1]);
      F.poly([[-34, -38], [34, -38], [26, -48], [-26, -48]], [VIO[4], VIO[5], W, W], { b: 5, v: 0.6 });
      // loot peeking out: crown, blade, gem
      F.poly([[-24, -40], [-27, -58], [-19, -49], [-12, -63], [-5, -49], [3, -58], [0, -40]], GOLD, { b: 3, v: 0.62 }); F.ball(-12, -47, 2.4, R('#5c0d14', '#d63a34', '#ffd0b0'), 0.6); for (const [x, y] of [[-27, -59], [-12, -64], [3, -59]]) F.ball(x, y, 2, BONE, 0.8);
      F.poly([[11, -40], [17, -40], [30, -66], [27, -69], [22, -66]], METAL, { b: 2, v: 0.7 }); F.limb(9, -46, 20, -41, 3, 3, GOLD, 0.6); F.poly([[4, -40], [1, -46], [5, -52], [11, -46], [9, -40]], ICE, { b: 2, v: 0.6 });
    } else {
      F.poly([[-46, -38], [-42, -58], [-30, -68], [30, -68], [42, -58], [46, -38]], VIO, { b: 9, v: 0.54 }); F.poly([[-46, -44], [46, -44], [46, -37], [-46, -37]], GOLD, { b: 2, v: 0.56 });
      for (const x of [-30, 30]) F.poly([[x - 6, -38], [x - 5.4, -58], [x - 4 + (x < 0 ? 2 : -2), -69], [x + 4 + (x < 0 ? 2 : -2), -69], [x + 5.4, -58], [x + 6, -38]], GOLD, { b: 2.4, v: 0.6 });
      F.poly([[-20, -66], [20, -66], [16, -60], [-16, -60]], VIO, { b: 2, v: 0.8 });
    }
    F.poly([[-44, -38], [44, -38], [40, -3], [-40, -3]], VIO, { b: 5, v: 0.5 }); F.poly([[-24, -30], [-15, -34], [-15, -10], [-24, -10]], VIO, { b: 2, v: 0.34 }); F.poly([[15, -34], [24, -30], [24, -10], [15, -10]], VIO, { b: 2, v: 0.34 });
    F.poly([[-46, -40], [46, -40], [45, -33], [-45, -33]], GOLD, { b: 2, v: 0.6 }); F.poly([[-41, -8], [41, -8], [40, -1], [-40, -1]], GOLD, { b: 2, v: 0.46 });
    for (const s of [-1, 1]) { F.poly([[s * 45, -40], [s * 31, -40], [s * 28, -1], [s * 41, -1]], GOLD, { b: 3, v: 0.56 }); for (const y of [-34, -20, -7]) F.ball(s * 37, y, 1.7, BONE, 0.7); F.poly([[s * 42, -4], [s * 26, -4], [s * 24, 4], [s * 46, 4]], GOLD, { b: 2, v: 0.4 }); }
    F.poly([[-11, -40], [0, -46], [11, -40], [11, -22], [0, -14], [-11, -22]], GOLD, { b: 3, v: 0.62 }); F.poly([[-7, -37], [0, -41], [7, -37], [7, -24], [0, -19], [-7, -24]], DARK, { b: 1.5, v: 0.4 }); F.poly([[0, -38], [5, -31], [0, -22], [-5, -31]], VIO, { b: 2, v: 0.84 }); F.px(-1.6, -34, 1.6, 4, W);
  },
  // PILOT: a cryo pod, the ace asleep behind the glass
  pilot(F, open) {
    F.poly([[-36, -6], [36, -6], [44, 3], [-44, 3]], METAL, { b: 3, v: 0.46 }); F.poly([[-30, -14], [30, -14], [36, -5], [-36, -5]], DARK, { b: 3, v: 0.5 });
    if (open) rays(F, 0, -40, 11, 60, ICE[4], W);
    for (const s of [-1, 1]) { F.limb(s * 35, -20, s * 35, -58, 11, 11, METAL, 0.5); for (const y of [-26, -38, -50]) F.limb(s * 35 - 5, y, s * 35 + 5, y, 3, 3, ICE, 0.7); F.limb(s * 35, -62, s * 22, -74, 4, 4, DARK, 0.6); F.limb(s * 31, -14, s * 22, -8, 5, 5, DARK, 0.6); }
    F.poly([[-26, -14], [-28, -62], [-19, -78], [19, -78], [28, -62], [26, -14]], METAL, { b: 4, v: 0.54 });
    F.poly([[-21, -17], [-22, -60], [-15, -72], [15, -72], [22, -60], [21, -17]], ICE, { b: 5, v: open ? 0.62 : 0.24 });
    // the pilot: suit, helmet, gold visor
    F.poly([[-17, -17], [-16, -32], [-7, -38], [7, -38], [16, -32], [17, -17]], BONE, { b: 4, v: 0.46 }); F.poly([[-4, -34], [4, -34], [3, -18], [-3, -18]], DARK, { b: 1, v: 0.5 }); F.px(-12, -28, 4, 2, ICE[4]); F.px(8, -28, 4, 2, hx('#ff5a4a'));
    F.ball(0, -49, 12.5, BONE, 0.52); F.poly([[-9, -52], [-5, -57], [6, -57], [10, -51], [6, -44], [-6, -44]], GOLD, { b: 3, v: 0.6 }); F.px(-4, -54, 5, 1.6, W); F.limb(-12, -49, -12, -46, 4, 4, METAL, 0.6);
    if (!open) { // glass glare and frost
      for (let i = 0; i < 26; i++) { F.px(-19 + i * 0.5, -58 + i * 1.5, 2.6, 1, ICE[5]); if (i < 18) F.px(-13 + i * 0.5, -62 + i * 1.5, 1.2, 1, ICE[5]); }
      for (const [x, y] of [[-19, -22], [-14, -19], [12, -20], [18, -25], [17, -60], [10, -68]]) F.ball(x, y, 2.6, ICE, 0.9);
    }
    F.poly([[-24, -76], [24, -76], [16, -88], [-16, -88]], METAL, { b: 4, v: 0.6 }); F.poly([[-9, -88], [9, -88], [6, -93], [-6, -93]], GOLD, { b: 2, v: 0.6 }); F.px(-12, -82, 24, 2.4, ICE[4]); for (let i = 0; i < 5; i++) F.px(-14 + i * 6.2, -11, 3.6, 3, i < 4 ? ICE[4] : hx('#ffb03a'));
  },
  // COIN CRATE: army ammo box, hazard stripes and a coin seal
  aksk(F, open) {
    F.poly([[-46, -1], [46, -1], [50, 3], [-50, 3]], DARK, { b: 1.5, v: 0.4 });
    if (open) {
      rays(F, 0, -34, 9, 50, GOLD[3], GOLD[5]);
      F.poly([[-40, -36], [40, -36], [43, -66], [-43, -66]], OLIVE, { b: 4, v: 0.42 }); F.poly([[-35, -38], [35, -38], [38, -62], [-38, -62]], OLIVE, { b: 4, v: 0.18 }); F.limb(-30, -38, -36, -58, 2, 2, METAL); F.limb(30, -38, 36, -58, 2, 2, METAL);
      F.poly([[-38, -34], [38, -34], [32, -43], [-32, -43]], [GOLD[3], GOLD[4], GOLD[5], W], { b: 5, v: 0.6 });
      for (const [x, y, q] of [[-22, -39, 7], [-9, -43, 8], [18, -40, 7], [28, -37, 5]]) { F.ball(x, y, q, GOLD, 0.56); F.ball(x, y, q * 0.55, GOLD, 0.34); }
      F.poly([[2, -36], [5, -55], [10, -58], [14, -54], [13, -36]], METAL, { b: 3, v: 0.62 }); F.poly([[4, -48], [14, -47], [14, -43], [4, -44]], BRASS, { b: 1, v: 0.7 });
    } else {
      F.poly([[-46, -33], [-44, -48], [-38, -52], [38, -52], [44, -48], [46, -33]], OLIVE, { b: 5, v: 0.58 }); F.limb(-16, -53, -12, -59, 3, 3, METAL); F.limb(16, -53, 12, -59, 3, 3, METAL); F.limb(-13, -60, 13, -60, 4.4, 4.4, DARK, 0.6);
    }
    F.poly([[-44, -36], [44, -36], [43, -2], [-43, -2]], OLIVE, { b: 4, v: 0.5 }); F.poly([[-46, -38], [46, -38], [46, -32], [-46, -32]], METAL, { b: 2, v: 0.56 });
    for (const x of [-29, 29]) { F.poly([[x - 5, -38], [x + 5, -38], [x + 5, -1], [x - 5, -1]], METAL, { b: 2, v: 0.46 }); F.poly([[x - 6, -34], [x + 6, -34], [x + 6, -25], [x - 6, -25]], BRASS, { b: 2, v: 0.64 }); F.px(x - 3, -30, 6, 1.4, INK); for (const y of [-19, -6]) F.ball(x, y, 1.5, METAL, 0.8); }
    for (let i = 0; i < 11; i++) F.poly([[-22 + i * 4, -9], [-20 + i * 4, -9], [-22 + i * 4, -4], [-24 + i * 4, -4]], i & 1 ? DARK : GOLD, { b: 0.6, v: 0.62 });
    F.ball(0, -21, 9.5, GOLD, 0.56); F.ball(0, -21, 6.8, GOLD, 0.36); F.poly([[0, -26], [1.8, -22.6], [5, -22], [2.6, -19.6], [3.2, -16], [0, -17.8], [-3.2, -16], [-2.6, -19.6], [-5, -22], [-1.8, -22.6]], GOLD, { b: 1, v: 0.9 });
  },
};
// SPELL: a rune reactor, the power swirling between two dark rings
DRAW.spell = (F, open) => {
  const FIRE = R('#3a0808', '#7a1a10', '#c43a1a', '#ff7a2a', '#ffc04a', '#fff3c0');
  F.poly([[-40, -4], [40, -4], [48, 3], [-48, 3]], DARK, { b: 2, v: 0.5 }); F.poly([[-34, -16], [34, -16], [40, -3], [-40, -3]], METAL, { b: 3, v: 0.44 });
  if (open) rays(F, 0, -46, 13, 58, FIRE[3], W);
  for (const s of [-1, 1]) { F.poly([[s * 18, -14], [s * 38, -14], [s * 44, -44], [s * 34, -80], [s * 26, -76], [s * 32, -46]], DARK, { b: 4, v: 0.5 }); F.poly([[s * 35, -72], [s * 40, -46], [s * 36, -20], [s * 33, -46]], FIRE, { b: 2, v: 0.6 }); F.ball(s * 30, -80, 4, GOLD, 0.6); }
  F.ball(0, -47, open ? 25 : 21, FIRE, open ? 0.66 : 0.46); F.ball(0, -47, open ? 16 : 12, FIRE, 0.82); F.ball(-4, -52, 4, [W, W, W], 0.9);
  for (let i = 0; i < 26; i++) { const a = i * 0.42, q = 14 + i * 0.5; F.px(Math.cos(a) * q - 1, -47 + Math.sin(a) * q * 0.9, 2.6, 2, i & 1 ? FIRE[4] : FIRE[5]); }
  F.poly([[-12, -18], [12, -18], [8, -6], [-8, -6]], GOLD, { b: 2, v: 0.6 }); F.px(-3, -14, 6, 4, FIRE[4]);
};
// TOP UP: a treasure per bundle, each one richer than the last
const coin = (F, x, y, q) => { F.ball(x, y, q, GOLD, 0.58); F.ball(x, y, q * 0.55, GOLD, 0.34); };
const gem = (F, x, y, q, c = ICE) => { F.poly([[x - q, y - q * 0.35], [x - q * 0.55, y - q], [x + q * 0.55, y - q], [x + q, y - q * 0.35], [x, y + q]], c, { b: q * 0.45, v: 0.62 }); F.poly([[x - q * 0.45, y - q * 0.35], [x + q * 0.45, y - q * 0.35], [x, y + q * 0.7]], c, { b: 1, v: 0.86 }); F.px(x - q * 0.5, y - q * 0.8, q * 0.5, 1.4, W); };
const stack = (F, x, n) => { for (let i = 0; i < n; i++) { const y = -3 - i * 5, d = i % 2; F.poly([[x - 9 + d, y - 4], [x + 9 + d, y - 4], [x + 9 + d, y], [x - 9 + d, y]], GOLD, { b: 1.4, v: i === n - 1 ? 0.72 : 0.5 }); } };
const card = (F, x, y, r, c) => { const k = Math.cos(r), s = Math.sin(r), P = (a) => a.map(([u, v]) => [x + u * k - v * s, y + u * s + v * k]); F.poly(P([[-9, -14], [9, -14], [9, 14], [-9, 14]]), c, { b: 2.4, v: 0.6 }); F.poly(P([[-5, -8], [5, -8], [5, 6], [-5, 6]]), DARK, { b: 1, v: 0.4 }); F.poly(P([[0, -6], [3, -1], [0, 4], [-3, -1]]), c, { b: 1, v: 0.95 }); };
DRAW.t_pemula = (F) => { // a tied bag
  const SACK = R('#1c1408', '#3e2c14', '#6b4d26', '#94703c', '#c09a5c', '#ecd09a'), MINT = R('#062417', '#0d4a2e', '#1c7d4e', '#3bb877', '#7ff0ae', '#e4fff0');
  rays(F, 0, -40, 9, 48, GOLD[3], GOLD[5]); card(F, 16, -62, 0.35, MINT);
  F.poly([[-14, -48], [14, -48], [28, -32], [32, -14], [24, 0], [-24, 0], [-32, -14], [-28, -32]], SACK, { b: 9, v: 0.54 }); F.poly([[-18, -62], [-6, -56], [6, -56], [18, -62], [13, -47], [-13, -47]], SACK, { b: 3, v: 0.62 }); F.limb(-13, -48, 13, -48, 4, 4, MINT, 0.7);
  gem(F, 0, -22, 11); stack(F, -39, 2); stack(F, 40, 3); coin(F, 27, -4, 5); gem(F, -24, -5, 6);
};
DRAW.t_komandan = (F) => { // an open strongbox, full to the brim
  rays(F, 0, -40, 13, 62, GOLD[4], W); card(F, -25, -68, -0.35, GOLD);
  F.poly([[-36, -38], [36, -38], [41, -66], [30, -74], [-30, -74], [-41, -66]], METAL, { b: 4, v: 0.5 }); F.poly([[-31, -40], [31, -40], [35, -63], [26, -69], [-26, -69], [-35, -63]], DARK, { b: 4, v: 0.24 });
  for (const [x, y, q] of [[-26, -42, 7], [-13, -47, 8], [14, -48, 8], [27, -42, 7], [1, -42, 8]]) coin(F, x, y, q); gem(F, 0, -58, 14); gem(F, -20, -52, 8); gem(F, 21, -54, 9);
  F.poly([[-42, -38], [42, -38], [39, -2], [-39, -2]], DARK, { b: 5, v: 0.56 }); F.poly([[-44, -40], [44, -40], [43, -33], [-43, -33]], GOLD, { b: 2, v: 0.6 }); F.poly([[-41, -7], [41, -7], [40, 0], [-40, 0]], GOLD, { b: 2, v: 0.46 });
  for (const s of [-1, 1]) F.poly([[s * 43, -39], [s * 31, -39], [s * 29, 0], [s * 40, 0]], GOLD, { b: 3, v: 0.56 });
  for (const y of [-29, -21]) F.poly([[-14, y], [0, y + 7], [14, y], [14, y + 5], [0, y + 12], [-14, y + 5]], GOLD, { b: 1.4, v: 0.72 }); stack(F, -48, 3); stack(F, 49, 4);
};
DRAW.t_sultan = (F) => { // a crowned mountain of it
  const ROSE = R('#2c0620', '#5e1046', '#9c2478', '#d94fac', '#ff94d4', '#ffe4f5');
  rays(F, 0, -46, 17, 72, ROSE[4], W); card(F, -36, -58, -0.5, GOLD); card(F, 36, -58, 0.5, GOLD); card(F, 0, -64, 0, ROSE);
  F.poly([[-52, 0], [-40, -18], [-24, -34], [0, -42], [24, -34], [40, -18], [52, 0]], GOLD, { b: 9, v: 0.42 });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r * 2; i++) coin(F, (i - (8 - r * 2) / 2) * 11 + (r % 2 ? 2 : 0), -5 - r * 9, 6);
  gem(F, -34, -17, 10); gem(F, 34, -16, 10, ROSE); gem(F, -14, -14, 9, ROSE); gem(F, 15, -13, 9); gem(F, 0, -32, 14);
  F.poly([[-22, -62], [-28, -88], [-14, -76], [0, -96], [14, -76], [28, -88], [22, -62]], GOLD, { b: 4, v: 0.64 }); F.poly([[-23, -66], [23, -66], [22, -58], [-22, -58]], GOLD, { b: 2, v: 0.5 }); for (const [x, y] of [[-28, -89], [0, -96], [28, -89]]) F.ball(x, y, 3.4, ROSE, 0.8); gem(F, 0, -73, 6, ROSE); F.ball(-13, -62, 2, ICE, 0.8); F.ball(13, -62, 2, ICE, 0.8);
};
const bot = (F, y) => { // AUTO: the machine that fights by itself
  for (const s of [-1, 1]) { F.poly([[s * 24, y - 22], [s * 34, y - 19], [s * 34, y + 3], [s * 24, y + 6]], GOLD, { b: 2, v: 0.56 }); F.limb(s * 14, y - 32, s * 19, y - 46, 3, 2, METAL, 0.6); F.ball(s * 19, y - 47, 3.4, ICE, 0.8); }
  F.poly([[-20, y - 34], [20, y - 34], [27, y - 24], [25, y + 8], [13, y + 16], [-13, y + 16], [-25, y + 8], [-27, y - 24]], METAL, { b: 6, v: 0.56 }); F.poly([[-21, y - 20], [21, y - 20], [18, y - 3], [-18, y - 3]], DARK, { b: 2, v: 0.3 });
  for (const s of [-1, 1]) { F.poly([[s * 4, y - 10], [s * 16, y - 16], [s * 15, y - 7], [s * 5, y - 6]], ICE, { b: 1, v: 0.9 }); F.px(s * 10 - 1, y - 12, 3, 2, W); } for (let i = -2; i < 3; i++) F.px(i * 4 - 1, y + 4, 2, 6, INK);
};
DRAW.t_auto1 = (F) => bot(F, -24);
DRAW.t_auto2 = (F) => { rays(F, 0, -30, 13, 64, ICE[4], W); bot(F, -20); F.poly([[-15, -53], [-19, -72], [-9, -63], [0, -78], [9, -63], [19, -72], [15, -53]], GOLD, { b: 3, v: 0.64 }); F.ball(0, -58, 3, VIO, 0.8); };
DRAW.t_gem1 = (F) => gem(F, 0, -34, 26);
DRAW.t_gem2 = (F) => { gem(F, -24, -24, 20); gem(F, 24, -24, 20); gem(F, 0, -44, 26); };
DRAW.t_gem3 = (F) => { rays(F, 0, -40, 11, 62, ICE[4], W); gem(F, -36, -18, 16); gem(F, 36, -18, 16); gem(F, -20, -42, 20); gem(F, 20, -42, 20); gem(F, 0, -34, 30); };
DRAW.t_koin1 = (F) => { stack(F, -12, 5); stack(F, 12, 8); };
DRAW.t_koin2 = (F) => { stack(F, -24, 6); stack(F, 24, 8); stack(F, 0, 11); };
DRAW.t_koin3 = (F) => { stack(F, -36, 6); stack(F, 36, 8); stack(F, -13, 12); stack(F, 13, 15); coin(F, -24, -8, 9); };
DRAW.t_koin4 = (F) => { rays(F, 0, -40, 11, 62, GOLD[3], GOLD[5]); stack(F, -44, 7); stack(F, 44, 8); stack(F, -22, 12); stack(F, 22, 13); stack(F, 0, 17); coin(F, -32, -9, 10); coin(F, 30, -9, 10); coin(F, 0, -10, 12); };
const baked = new Map();
export function drawChest(cv, key, open = false) {
  const id = key + open; let c = baked.get(id);
  if (!c) { const F = forgeAt(116, 106, 58, 100, 1.5); DRAW[key](F, open); baked.set(id, c = F.canvas()); }
  cv.width = c.width; cv.height = c.height; cv.getContext('2d').drawImage(c, 0, 0);
}
