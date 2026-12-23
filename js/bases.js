// v12 WAR BASES (js/bases.js): our citadel and the Gerhana skull fortress, up to 180 x 165 px each.
// The building is forged once per look (lit per pixel, like the enemy machines); gates, guns, lights, reactor
// and damage are drawn over it every frame. Origin = the base point on the ground, y up is negative.
import { forge, R, hx, INK, METAL, DARK, BRASS, BLACK, ARMOR, EYE } from './foe_art.js?v=3';
import { BIO } from './arena.js?v=3';
import { box, dither, disc, flame, hpBar } from './fieldart.js?v=12';

const STEEL = R('#0e1622', '#1d2c3e', '#31475f', '#4c6885', '#7a97b1', '#b7cbdb', '#eaf2f8');
const NAVY = R('#08121d', '#0f2236', '#193a56', '#28587c', '#4785ab', '#8fcbe6');
const RED = R('#3a0a12', '#6a1420', '#a02233', '#cf3a48', '#ee6d6a', '#ffb8a8');
const CONC = R('#12161c', '#20262e', '#303841', '#444e59', '#5d6975', '#808d99');
const GOLD = R('#4a2f0a', '#80540f', '#bd8420', '#e8b43c', '#ffdc7a', '#fff6cc');
const BASALT = R('#0d090c', '#1a1217', '#281c22', '#3a2a31', '#513c43', '#705860');
const CY = '#45e3ff', c = hx;
const W = 260, H = 200, OX = 130, OY = 184;

// rows of small windows, some dark
function windows(F, x, y, n, rows, dx, dy, lit, off = c('#101a28')) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const on = (i * 7 + j * 5 + n) % 4; F.px(x + i * dx, y + j * dy, 3, 2, on ? lit : off); if (on) F.px(x + i * dx, y + j * dy, 1, 1, c('#ffffff')); }
}
const rivets = (F, x0, x1, y, step, col) => { for (let x = x0; x <= x1; x += step) F.px(x, y, 1, 1, col); };
const GLYPH = { K: ['1001', '1010', '1100', '1010', '1001'], R: ['1110', '1001', '1110', '1010', '1001'], I: ['111', '010', '010', '010', '111'] };
function sign(F, x, y, col) { for (const ch of 'KRI') { GLYPH[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') F.px(x + i * 2, y + j * 2, 2, 2, col); })); x += GLYPH[ch][0].length * 2 + 2; } }

function forgeAlly(lv) {
  const F = forge(W, H, OX, OY), warm = c('#ffd37a'), cy = c(CY), trim = lv >= 3 ? GOLD : RED;
  // cooling stacks behind the wall
  for (const [x, h] of [[-104, 116], [-86, 126]]) {
    F.limb(x, -60, x, -h, 17, 13, STEEL, 0.34); F.box(x - 8, -h - 4, 16, 6, DARK, { v: 0.5 });
    F.px(x - 6, -h + 10, 12, 2, cy); F.px(x - 6, -h + 16, 12, 1, c('#17749a')); F.box(x - 9, -h + 28, 18, 5, STEEL, { v: 0.5, b: 2 });
  }
  // rear rampart
  F.poly([[-118, -10], [-118, -78], [-72, -86], [-20, -86], [0, -76], [0, -10]], STEEL, { v: 0.3, b: 5 });
  windows(F, -112, -72, 5, 2, 8, 7, warm); F.seam(-118, -56, -20, -56, STEEL);
  for (const x of [-114, -92]) F.poly([[x - 5, -10], [x - 3, -80], [x + 5, -82], [x + 9, -10]], STEEL, { v: 0.4, b: 3 });
  // command spire: three tapering blocks and the overhanging bridge
  F.poly([[-74, -10], [-68, -98], [-32, -98], [-26, -10]], STEEL, { v: 0.46, b: 5 });
  F.poly([[-68, -46], [-64, -96], [-56, -96], [-58, -46]], STEEL, { v: 0.62, b: 2 });
  windows(F, -52, -90, 3, 5, 6, 8, warm); F.seam(-70, -64, -30, -64, STEEL);
  F.poly([[-64, -96], [-60, -126], [-40, -126], [-34, -96]], STEEL, { v: 0.52, b: 4 }); F.vent(-56, -118, 12, 6, c('#17749a'));
  F.poly([[-76, -127], [-72, -146], [-62, -152], [-30, -152], [-12, -138], [-16, -131], [-30, -124], [-68, -124]], STEEL, { v: 0.56, b: 4 });
  F.poly([[-66, -146], [-32, -146], [-17, -137], [-20, -134], [-66, -134]], NAVY, { v: 0.62, b: 3 });
  for (let x = -57; x < -24; x += 9) F.px(x, -146, 1, 12, INK); F.px(-65, -145, 32, 1, cy); F.px(-64, -143, 6, 1, c('#dff8ff'));
  F.poly([[-74, -130], [-22, -130], [-28, -126], [-70, -126]], trim, { v: 0.55, b: 2 });
  F.box(-58, -160, 20, 9, STEEL, { v: 0.46 }); F.limb(-54, -158, -54, -174, 2, 1, METAL, 0.6); F.limb(-42, -158, -42, -167, 2, 1, METAL, 0.6);
  if (lv >= 3) { F.poly([[-78, -132], [-92, -152], [-74, -146]], GOLD, { v: 0.6, b: 2 }); F.poly([[-60, -160], [-48, -172], [-36, -160]], GOLD, { v: 0.6, b: 2 }); }
  // landing deck with a parked gunship
  F.poly([[-118, -46], [-72, -46], [-66, -41], [-76, -37], [-118, -37]], CONC, { v: 0.62, b: 2 }); F.px(-118, -45, 46, 1, c('#ffb703'));
  F.limb(-108, -37, -98, -14, 4, 4, METAL, 0.42); F.limb(-80, -37, -90, -14, 4, 4, METAL, 0.42);
  F.poly([[-114, -50], [-110, -57], [-94, -60], [-82, -55], [-76, -50], [-84, -47], [-110, -47]], NAVY, { v: 0.55, b: 3 }); F.poly([[-112, -56], [-117, -67], [-106, -58]], RED, { v: 0.55, b: 2 });
  F.poly([[-92, -58], [-86, -57], [-81, -53], [-91, -53]], NAVY, { v: 0.9, b: 1 }); F.limb(-105, -50, -94, -50, 5, 4, METAL, 0.5);
  // fuel tanks under the deck
  F.limb(-112, -18, -90, -18, 14, 14, STEEL, 0.5); F.px(-103, -25, 4, 14, RED[3]); F.limb(-82, -16, -74, -16, 11, 11, CONC, 0.55);
  // the citadel block
  F.poly([[-34, -8], [-28, -60], [-14, -72], [46, -72], [60, -56], [66, -8]], STEEL, { v: 0.5, b: 6 });
  F.poly([[-22, -80], [44, -80], [54, -70], [50, -66], [-26, -66], [-28, -72]], STEEL, { v: 0.66, b: 3 }); rivets(F, -18, 44, -70, 7, STEEL[1]);
  F.poly([[-26, -65], [51, -65], [53, -61], [-28, -61]], trim, { v: 0.52, b: 2 });
  // sloped armour cheeks beside the gate
  F.poly([[-36, -6], [-31, -50], [-20, -58], [-14, -50], [-14, -6]], STEEL, { v: 0.6, b: 4 }); F.seam(-33, -28, -15, -28, STEEL); F.vent(-28, -46, 9, 4, cy);
  F.poly([[40, -6], [40, -50], [48, -58], [59, -48], [68, -6]], STEEL, { v: 0.64, b: 4 }); F.seam(41, -28, 63, -28, STEEL); F.vent(45, -46, 9, 4, cy);
  F.px(-30, -20, 10, 3, c('#ffb703')); F.px(48, -20, 12, 3, c('#ffb703')); for (const x of [-28, -23, 50, 55]) F.px(x, -20, 2, 3, INK);
  // gate frame (the doors are drawn live) and the sign
  F.poly([[-15, -6], [-15, -42], [-5, -53], [31, -53], [41, -42], [41, -6]], DARK, { v: 0.5, b: 4 });
  F.poly([[-9, -6], [-9, -39], [-1, -47], [27, -47], [35, -39], [35, -6]], BLACK, { v: 0.05, b: 1 });
  F.box(-4, -65, 34, 14, NAVY, { v: 0.34, b: 2 }); sign(F, -1, -63, c('#eef6fc'));
  // turret ring on the roof
  F.box(-6, -85, 34, 7, METAL, { v: 0.5, b: 2 }); rivets(F, -3, 25, -82, 4, METAL[6]);
  // concrete apron, hazard edge
  F.poly([[-118, -10], [64, -10], [74, 2], [-118, 2]], CONC, { v: 0.5, b: 3 });
  for (let x = -116; x < 64; x += 8) { F.px(x, -4, 4, 2, c('#ffb703')); F.px(x + 1, -2, 4, 2, c('#ffb703')); }
  for (const [x, y] of [[-62, -9], [-50, -9], [-56, -18]]) { F.box(x, y - 9, 11, 9, CONC, { v: 0.6, b: 2 }); F.px(x + 2, y - 5, 7, 1, c('#ffb703')); }
  if (lv >= 1) { F.poly([[44, 0], [48, -15], [66, -15], [74, 0]], STEEL, { v: 0.62, b: 3 }); F.px(51, -10, 12, 2, cy); F.poly([[-34, 0], [-30, -13], [-16, -13], [-12, 0]], STEEL, { v: 0.62, b: 3 }); }
  if (lv >= 2) {
    F.box(-30, -98, 22, 15, METAL, { v: 0.45 }); for (let i = 0; i < 6; i++) { F.ball(-25 + (i % 3) * 6, -94 + (i > 2 ? 6 : 0), 2.4, GOLD, 0.55); F.px(-26 + (i % 3) * 6, -95 + (i > 2 ? 6 : 0), 1, 1, INK); }
    F.poly([[58, -50], [62, -84], [66, -84], [68, -50]], STEEL, { v: 0.6, b: 2 }); F.ball(64, -87, 4, NAVY, 0.8);
  }
  if (lv >= 3) { F.box(38, -84, 20, 14, GOLD, { v: 0.34, b: 3 }); F.box(41, -88, 13, 6, METAL, { v: 0.5 }); }
  return F.canvas();
}

function forgeFoe(biome) {
  const F = forge(W, H, OX, OY), A = ARMOR[biome] || ARMOR.concrete, E = (EYE[biome] || EYE.concrete).map(c), ember = c('#ff8a3a');
  F.paint = A;
  // spires behind everything
  for (const [x, w, h] of [[14, 20, 142], [108, 22, 156], [92, 14, 120]]) {
    F.poly([[x - w / 2, -40], [x - w * 0.34, -h * 0.7], [x, -h], [x + w * 0.34, -h * 0.7], [x + w / 2, -40]], BLACK, { v: 0.42, b: 4 });
    for (let y = h * 0.66; y > 74; y -= 9) F.px(x - 1, -y, 3, 4, (y | 0) % 3 ? ember : E[1]);
  }
  // rear rampart with teeth
  F.poly([[0, -10], [0, -72], [22, -80], [84, -78], [118, -86], [118, -10]], DARK, { v: 0.5, b: 5 });
  for (let x = 82; x < 118; x += 11) F.poly([[x, -78], [x + 6, -95], [x + 10, -78]], A, { v: 0.5, b: 2 });
  for (let i = 0; i < 4; i++) F.px(74 + i * 11, -62, 5, 3, i % 3 ? ember : E[1]);
  F.seam(60, -48, 118, -48, BLACK);
  // reactor claws (the eclipse itself is drawn live at 62,-104)
  for (const s of [-1, 1]) {
    const q = (x, y) => [62 + s * x, y];
    F.poly([q(16, -62), q(34, -74), q(42, -100), q(34, -128), q(14, -146), q(24, -124), q(29, -102), q(23, -82), q(8, -72)], A, { v: 0.5, b: 5 });
    F.poly([q(20, -66), q(30, -74), q(36, -92), q(29, -88), q(22, -78)], METAL, { v: 0.5, b: 2 });
    F.poly([q(40, -108), q(52, -118), q(36, -122)], BRASS, { v: 0.6, b: 2 });
  }
  F.poly([[36, -58], [44, -74], [80, -74], [88, -58]], METAL, { v: 0.45, b: 3 }); F.vent(50, -70, 24, 4, E[0]);
  F.limb(96, -58, 100, -12, 8, 9, METAL, 0.4); F.limb(108, -58, 110, -12, 6, 7, DARK, 0.6); for (let y = -52; y < -14; y += 9) F.px(94, y, 10, 2, BRASS[3]);
  // the skull bastion
  F.poly([[-70, -8], [-62, -52], [-50, -70], [-34, -80], [30, -80], [46, -66], [56, -40], [64, -8]], A, { v: 0.5, b: 7 });
  F.poly([[-52, -72], [-34, -86], [30, -86], [46, -70], [40, -66], [-46, -66]], BLACK, { v: 0.56, b: 3 }); rivets(F, -42, 36, -71, 7, BLACK[1]);
  for (const [x, h] of [[-46, 13], [-32, 18], [16, 18], [30, 15], [42, 11]]) F.poly([[x - 5, -80], [x - 3 + (x < 0 ? -3 : 3), -84 - h], [x + 5, -80]], BRASS, { v: 0.55, b: 2 });
  // brow, eyes, nose slit
  F.poly([[-60, -58], [-48, -64], [-16, -54], [-14, -48], [-58, -50]], A, { v: 0.68, b: 3 }); F.poly([[42, -58], [30, -64], [2, -54], [0, -48], [44, -50]], A, { v: 0.62, b: 3 });
  F.poly([[-52, -50], [-20, -47], [-26, -39], [-46, -39]], BLACK, { v: 0.05, b: 1 }); F.poly([[38, -50], [6, -47], [12, -39], [32, -39]], BLACK, { v: 0.05, b: 1 });
  F.poly([[-10, -48], [-4, -48], [-3, -38], [-11, -38]], BLACK, { v: 0.1, b: 1 });
  // the maw is the gate
  F.poly([[-42, -6], [-42, -28], [-34, -37], [20, -37], [28, -28], [28, -6]], BLACK, { v: 0.45, b: 4 });
  F.poly([[-36, -6], [-36, -25], [-30, -32], [16, -32], [22, -25], [22, -6]], BLACK, { v: 0.03, b: 1 });
  // jaw guards
  F.poly([[-70, -4], [-64, -32], [-52, -36], [-43, -24], [-43, -4]], METAL, { v: 0.4, b: 4 }); F.poly([[29, -4], [29, -24], [38, -36], [54, -32], [64, -4]], METAL, { v: 0.4, b: 4 });
  F.vent(-61, -22, 13, 4, E[0]); F.vent(37, -22, 14, 4, E[0]);
  F.box(-40, -92, 32, 8, METAL, { v: 0.45, b: 2 });
  // slab with cracks, front stakes
  F.poly([[-74, 2], [-66, -10], [118, -10], [118, 2]], BASALT, { v: 0.5, b: 3 });
  for (let x = -62; x < 116; x += 13) { F.px(x, -5, 6, 1, E[0]); F.px(x + 5, -4, 4, 1, E[0]); }
  for (const x of [-72, -58, 40, 54]) F.poly([[x, 2], [x - 7, -17], [x + 7, 2]], BLACK, { v: 0.6, b: 2 });
  return F.canvas();
}

// the rest of the complex, standing behind the main building in the haze of the battlefield
function forgeBack(side, biome) {
  const F = forge(BW, BH, 10, 170), warm = c('#ffd37a'), A = ARMOR[biome] || ARMOR.concrete, e = c((EYE[biome] || EYE.concrete)[0]);
  if (side === 'ally') { // x grows away from the base: 0 = behind the gate
    F.poly([[0, 0], [0, -62], [44, -62], [50, -50], [118, -50], [122, -34], [168, -34], [174, 0]], STEEL, { v: 0.36, b: 4 }); windows(F, 52, -42, 7, 3, 9, 9, warm); windows(F, 126, -26, 5, 2, 8, 8, warm);
    for (const x of [48, 120]) F.poly([[x - 4, 0], [x - 2, -58], [x + 6, -58], [x + 10, 0]], STEEL, { v: 0.5, b: 2 });
    // launch tower and rocket
    F.poly([[84, -50], [84, -112], [88, -126], [92, -134], [96, -126], [100, -112], [100, -50]], STEEL, { v: 0.72, b: 4 }); F.px(85, -108, 15, 4, RED[3]); F.px(85, -76, 15, 3, RED[3]); F.poly([[78, -50], [84, -66], [84, -50]], RED, { v: 0.5, b: 2 }); F.poly([[106, -50], [100, -66], [100, -50]], RED, { v: 0.5, b: 2 });
    F.limb(72, -50, 72, -138, 3, 3, METAL, 0.5); F.limb(64, -50, 64, -138, 3, 3, METAL, 0.4); for (let y = -56; y > -136; y -= 12) { F.seam(64, y, 72, y - 11, METAL); F.px(64, y, 9, 1, METAL[4]); }
    for (const y of [-94, -118]) F.box(72, y, 13, 4, METAL, { v: 0.5, b: 1 }); F.box(60, -144, 17, 7, METAL, { v: 0.5, b: 2 }); F.px(67, -148, 2, 3, c('#ff4d6a'));
    // radar dish
    F.limb(146, -34, 146, -62, 6, 4, METAL, 0.5); F.poly([[128, -78], [134, -58], [150, -52], [164, -58], [158, -66], [140, -72]], STEEL, { v: 0.66, b: 3 }); F.limb(145, -62, 138, -80, 2, 2, METAL, 0.7); F.ball(138, -80, 2.4, RED, 0.7);
  } else {
    F.poly([[0, 0], [0, -64], [30, -58], [62, -64], [92, -48], [126, -52], [150, -30], [172, -34], [174, 0]], DARK, { v: 0.6, b: 4 });
    for (let x = 6; x < 168; x += 13) F.poly([[x, -30 - (174 - x) * 0.17], [x + 5, -48 - (174 - x) * 0.18], [x + 9, -28 - (174 - x) * 0.17]], A, { v: 0.45, b: 2 });
    for (let i = 0; i < 9; i++) F.px(14 + i * 14, -20 - ((i * 5) % 9), 4, 3, i % 3 ? e : c('#ffb060'));
    // obelisk split by a glowing seam, and two furnace stacks
    F.poly([[70, 0], [76, -98], [86, -130], [96, -98], [102, 0]], BLACK, { v: 0.6, b: 5 }); F.px(85, -116, 2, 84, e); for (const y of [-92, -66, -40]) F.poly([[72, y], [100, y], [96, y + 7], [76, y + 7]], A, { v: 0.55, b: 2 });
    for (const [x, h] of [[126, 92], [146, 74]]) { F.limb(x, 0, x, -h, 17, 12, DARK, 0.7); F.box(x - 9, -h - 4, 18, 7, A, { v: 0.55, b: 2 }); F.px(x - 5, -h + 10, 10, 2, e); }
  }
  const cv = F.canvas(), g = cv.getContext('2d');
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.38; g.fillStyle = (BIO[biome] || BIO.concrete).sky[3]; g.fillRect(0, 0, BW, BH);
  return cv;
}
const BW = 190, BH = 172, backs = new Map();
export function drawBaseBack(pg, bx, gy, side, biome, t) {
  const k = side + biome; let cv = backs.get(k);
  if (!cv) { if (backs.size > 3) backs.clear(); backs.set(k, cv = forgeBack(side, biome)); }
  const d = side === 'ally' ? 1 : -1;
  if (d < 0) for (const [x, h] of [[126, 96], [146, 78]]) flame(pg, bx - x, gy - h, t, x & 3);
  pg.save(); pg.translate(bx, gy); pg.scale(d, 1); pg.drawImage(cv, -10, -170); pg.restore();
}

const cache = new Map();
function bake(key, make) {
  let b = cache.get(key);
  if (!b) {
    const cv = make(), w = document.createElement('canvas'), g = w.getContext('2d');
    w.width = W; w.height = H; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    if (cache.size > 7) cache.delete(cache.keys().next().value);
    b = { cv, w }; cache.set(key, b);
  }
  return b;
}
const body = (pg, bx, gy, b, flash) => { pg.drawImage(b.cv, bx - OX, gy - OY); if (flash) { pg.save(); pg.globalAlpha = 0.55; pg.drawImage(b.w, bx - OX, gy - OY); pg.restore(); } };
const smoke = (pg, x, y, t, n, col) => { for (let k = 0; k < n; k++) { const s = (t * 9 + k * 13) % (n * 13); disc(pg, x + s * 0.35, y - s, 2 + Math.floor(s / 11), col); } };
const blink = (t, i = 0) => Math.floor(t * 2 + i) % 2;
// scorch, smoke and fire at the given points as the base loses health
function hurt(pg, bx, gy, ratio, t, pts) {
  if (ratio > 0.66) return;
  pts.forEach(([x, y], i) => { dither(pg, bx + x - 8, gy + y - 6, 18, 12, '#0c0a0c'); box(pg, bx + x - 1, gy + y - 5, 1, 9, '#050406'); box(pg, bx + x - 5, gy + y, 9, 1, '#050406'); if (i < 2) smoke(pg, bx + x, gy + y - 6, t + i * 2, 4, i ? 'rgba(38,40,48,0.7)' : 'rgba(26,28,34,0.75)'); });
  if (ratio <= 0.33) pts.forEach(([x, y], i) => flame(pg, bx + x, gy + y, t, i + 1));
}
function barrel(pg, x, y, len, h, dir, cols, kick) {
  const x0 = dir > 0 ? x - kick : x - len + kick;
  box(pg, x0 - 1, y - 1, len + 2, h + 2, '#0a0e16'); box(pg, x0, y, len, h, cols[1]); box(pg, x0, y, len, 1, cols[2]); box(pg, x0, y + h - 1, len, 1, cols[0]);
  for (let i = 6; i < len - 6; i += 7) box(pg, x0 + i, y - 1, 2, h + 2, cols[0]);
  box(pg, dir > 0 ? x0 + len - 5 : x0, y - 1, 5, h + 2, cols[0]); box(pg, dir > 0 ? x0 + len - 5 : x0, y - 1, 5, 1, cols[2]);
}
const muzzle = (pg, x, y, dir, a, b) => { disc(pg, x + dir * 4, y, 4, b); disc(pg, x + dir * 3, y, 2, a); box(pg, dir > 0 ? x + 6 : x - 13, y - 1, 8, 2, b); };
const barY = (o, y) => Math.max(o.minBar, y);

// o: { t, gar, ratio, flash, text, minBar, lv, turretCd, missCd, canCd }
export function drawAllyBase(pg, bx, gy, o) {
  const { t, lv, gar } = o, x = (v) => bx + v, y = (v) => gy + v;
  smoke(pg, x(-104), y(-122), t, 3, 'rgba(170,190,205,0.22)'); smoke(pg, x(-86), y(-132), t + 3, 3, 'rgba(170,190,205,0.22)');
  body(pg, bx, gy, bake(`ally${lv}`, () => forgeAlly(lv)), o.flash);
  // gate
  if (gar) {
    box(pg, x(-8), y(-39), 43, 33, '#4b6682'); box(pg, x(13), y(-39), 1, 33, '#0a0e16');
    for (let i = 0; i < 5; i++) { box(pg, x(-8), y(-35 + i * 7), 43, 2, i % 2 ? '#151a22' : '#ffb703'); box(pg, x(-8), y(-33 + i * 7), 43, 1, '#26384c'); }
  } else {
    box(pg, x(-3), y(-40), 33, 1, '#123248'); for (let i = 0; i < 4; i++) box(pg, x(-7 + i * 2), y(-34 + i * 7), 41 - i * 4, 1, i === Math.floor(t * 5) % 4 ? CY : '#17405a');
    box(pg, x(-4), y(-8), 34, 1, '#2c7ea0'); box(pg, x(-7), y(-38), 2, 30, '#1f6f90'); box(pg, x(32), y(-38), 2, 30, '#1f6f90');
  }
  // lights
  box(pg, x(-55), y(-176), 3, 3, blink(t) ? '#ff4d6a' : '#5a1a22'); box(pg, x(-43), y(-169), 3, 3, blink(t, 1) ? '#ff4d6a' : '#5a1a22');
  for (let i = 0; i < 4; i++) box(pg, x(-112 + i * 11), y(-40), 3, 1, Math.floor(t * 5) % 4 === i ? '#ffffff' : '#7a5a10');
  for (let i = 0; i < 3; i++) box(pg, x(-60 + ((t * 9 + i * 13) % 36)), y(-141 + i * 2), 3, 1, '#c8f4ff');
  { const w = Math.max(3, Math.round(Math.abs(Math.cos(t * 1.6)) * 20)); box(pg, x(-48) - w / 2 - 1, y(-168), w + 2, 5, '#0a0e16'); box(pg, x(-48) - w / 2, y(-167), w, 3, '#b7cbdb'); box(pg, x(-48), y(-163), 1, 4, '#7a97b1'); }
  // flag on the rampart
  box(pg, x(-22), y(-114), 2, 30, '#0a0e16'); for (let i = 0; i < 20; i++) { const w = Math.round(Math.sin(t * 5 - i * 0.45) * 1.4); box(pg, x(-23 - i), y(-113 + w), 1, 6, '#d2283c'); box(pg, x(-23 - i), y(-107 + w), 1, 6, '#f2f2f2'); }
  // rail turret on the roof
  const kick = (o.turretCd || 0) > (gar ? 0.42 : 0.9) ? 3 : 0, C3 = ['#3a4c60', '#8fa6ba', '#eaf2f8'];
  if (lv >= 1) { barrel(pg, x(20), y(-98), 40, 4, 1, C3, kick); barrel(pg, x(20), y(-91), 40, 4, 1, C3, kick); } else barrel(pg, x(20), y(-96), 40, 6, 1, C3, kick);
  box(pg, x(-3), y(-103), 28, 19, '#0a0e16'); box(pg, x(-2), y(-102), 26, 17, '#4c6885'); box(pg, x(-2), y(-102), 26, 2, '#b7cbdb'); box(pg, x(-2), y(-88), 26, 3, '#1d2c3e'); box(pg, x(-2), y(-102), 2, 17, '#7a97b1');
  box(pg, x(3), y(-97), 13, 4, gar || blink(t * 0.5) ? CY : '#2b6f8c'); box(pg, x(4), y(-97), 4, 1, '#ffffff'); box(pg, x(-2), y(-91), 26, 1, '#a02233');
  if (kick) for (const m of lv >= 1 ? [-96, -89] : [-93]) muzzle(pg, x(60), y(m), 1, '#ffffff', CY);
  if (lv >= 2) {
    if ((o.missCd || 0) > 2.2) { muzzle(pg, x(-12), y(-94), 1, '#fff3c0', '#ff9a3a'); smoke(pg, x(-20), y(-98), t * 3, 3, 'rgba(210,210,210,0.5)'); }
    disc(pg, x(64), y(-87), 2, blink(t * 2) ? '#ffffff' : CY);
    pg.fillStyle = CY; // energy dome over the block
    for (let a = 4; a < 96; a++) { if ((a + Math.floor(t * 10)) % 6 > 2) continue; const q = (a / 100) * Math.PI; pg.fillRect(Math.round(x(4) - Math.cos(q) * 76), Math.round(y(-8) - Math.sin(q) * 118), 2, 2); }
  }
  if (lv >= 3) { const k = (o.canCd || 0) > 2.9 ? 4 : 0; barrel(pg, x(52), y(-81), 34, 8, 1, ['#6b4a10', '#c98f28', '#ffe38a'], k); if (k) muzzle(pg, x(86), y(-77), 1, '#fff3c0', '#ff9a3a'); }
  hurt(pg, bx, gy, o.ratio, t, [[-50, -78], [46, -44], [-96, -58], [6, -70]]);
  const by = barY(o, gy - 190); hpBar(pg, bx - 48, by, o.ratio, CY);
  for (let i = 0; i < 3; i++) box(pg, bx - 58 + i * 8, by + 10, 6, 3, i < lv ? '#ffd34a' : '#24364b');
  if (gar && o.text) o.text(pg, 'TURRET x2', x(-12), y(-116), 1, CY, '#000');
}

export function drawFoeBase(pg, bx, gy, o) {
  const { t, gar, biome } = o, x = (v) => bx + v, y = (v) => gy + v, [e0, e1] = EYE[biome] || EYE.concrete, p = blink(t);
  // eclipse reactor: corona, burning ring, black sun
  const rx = x(62), ry = y(-104), R0 = 21 + p;
  pg.save(); pg.globalAlpha = 0.16; disc(pg, rx, ry, 40 + p * 2, e0); pg.globalAlpha = 0.24; disc(pg, rx, ry, 31, e0); pg.restore();
  for (let a = 0; a < 14; a++) { const q = (a / 14) * Math.PI * 2 + t * 0.35, l = 26 + ((a * 5 + Math.floor(t * 8)) % 7); for (let r = R0; r < l; r++) box(pg, rx + Math.cos(q) * r, ry + Math.sin(q) * r, r < 25 ? 2 : 1, r < 25 ? 2 : 1, r < 25 ? e1 : e0); }
  disc(pg, rx, ry, R0, e0); disc(pg, rx, ry, 19, e1); disc(pg, rx + 2, ry + 1, 17, '#0a0508');
  for (let i = 0; i < 5; i++) { const q = t * 0.8 + i * 1.26; box(pg, rx + 2 + Math.cos(q) * 10, ry + 1 + Math.sin(q) * 10, 2, 1, '#3a1018'); }
  body(pg, bx, gy, bake(`foe${biome}`, () => forgeFoe(biome)), o.flash);
  // eyes
  for (const [a, b] of [[-46, -24], [32, 10]]) for (let i = 0; i < 20; i++) { const h = Math.max(1, Math.round(6 * Math.sin(((i + 1) / 21) * Math.PI))), ex = x(a + (i * (b - a)) / 19); box(pg, ex, y(-44) - h / 2 + i * 0.05, 2, h, e0); if (h > 3) box(pg, ex, y(-44) - 1, 2, 2, e1); }
  box(pg, x(-36 + Math.round(Math.sin(t * 0.9) * 4)), y(-46), 3, 4, '#ffffff'); box(pg, x(20 + Math.round(Math.sin(t * 0.9) * 4)), y(-46), 3, 4, '#ffffff');
  // the maw: fangs, furnace light or closed teeth
  if (!gar) for (let i = 0; i < 4; i++) { const w = 54 - i * 7; box(pg, x(-7) - w / 2, y(-8 - i * 2), w, 2, ['#7a1c14', '#54130f', '#360d0c', '#1f0808'][i]); }
  for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) { const w = Math.max(1, Math.round((6 * (9 - j)) / 9)), cx = x(-31 + i * 8), jaw = gar ? 9 : 0; box(pg, cx - w / 2, y(-31 + j + jaw), w, 1, j ? '#cdbfa6' : '#8a7a66'); box(pg, cx - w / 2, y(-31 + j + jaw), 1, 1, '#fff6e0'); if (gar || j < 6) box(pg, cx + 4 - w / 2, y(-7 - j), w, 1, '#a89a84'); }
  // antenna lights and stack fire
  for (const [a, b, i] of [[14, -143, 0], [108, -157, 1], [92, -121, 0]]) box(pg, x(a) - 1, y(b), 3, 3, blink(t, i) ? e1 : e0);
  smoke(pg, x(100), y(-96), t, 4, 'rgba(30,18,22,0.55)');
  // main guns, aiming left
  const kick = (o.turretCd || 0) > 0.48 ? 3 : 0, C3 = gar ? ['#5a3a10', '#c08a32', '#fff0b4'] : ['#2e2833', '#6e6476', '#c9c0cc'];
  barrel(pg, x(-28), y(-102), 38, 4, -1, C3, kick); barrel(pg, x(-28), y(-95), 38, 4, -1, C3, kick);
  box(pg, x(-34), y(-106), 26, 16, '#0a080d'); box(pg, x(-33), y(-105), 24, 14, '#322937'); box(pg, x(-33), y(-105), 24, 2, '#a192a3'); box(pg, x(-33), y(-93), 24, 2, '#1f1923');
  box(pg, x(-30), y(-101), 11, 4, gar || p ? e0 : '#5a1a22'); box(pg, x(-29), y(-101), 3, 1, e1);
  if (kick) for (const m of [-100, -93]) muzzle(pg, x(-66), y(m), -1, '#ffffff', e0);
  hurt(pg, bx, gy, o.ratio, t, [[-44, -60], [38, -52], [88, -60], [0, -76]]);
  hpBar(pg, bx + 56, barY(o, gy - 176), o.ratio, '#ff4d6a');
  if (gar && o.text) o.text(pg, 'TURRET ON', x(-52), y(-120), 1, e0, '#000');
}
