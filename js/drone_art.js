// Player drones in battle, forged like the enemy machines (js/foe_art.js): the scrap drone and the Carrier's little fighters.
// Drawn facing right; origin = the middle of the drone. Baked once per pose.
import { forge, hx, R, INK, METAL, DARK, BLACK } from './foe_art.js?v=3';

const YEL = R('#3a2204', '#6e4408', '#a86c10', '#dc9a1e', '#ffc83c', '#fff0a0'), BLUE = R('#0c2434', '#17445e', '#24708f', '#35a0c4', '#6fdcf2', '#d6fbff');
const CY = ['#1c8fc0', '#45e3ff', '#eaffff'].map(hx), RED = hx('#ff4d4a'), GOLD = R('#5a3606', '#94600c', '#cf9418', '#ffc62e', '#ffe27a', '#fffbd0');

function scrap(F, an, cargo) {
  if (cargo) { // full net under the belly
    F.limb(-8, 5, -8, 10, 2, 2, DARK); F.limb(7, 5, 7, 10, 2, 2, DARK);
    F.box(-10, 8, 20, 10, GOLD, { b: 2.5, v: 0.52 }); F.px(-4, 9, 1, 8, INK); F.px(3, 9, 1, 8, INK); F.px(-8, 10, 3, 1, GOLD[5]); F.px(5, 13, 3, 1, GOLD[5]);
  }
  F.limb(-9, -7, -17, -11, 4, 3, METAL); F.limb(9, -7, 17, -11, 4, 3, METAL);
  F.poly([[-14, -7], [-9, -12], [7, -12], [15, -5], [15, 2], [10, 6], [-11, 6], [-15, 1]], YEL, { b: 4, v: 0.56 }); // hull
  F.poly([[-14, 1], [14, 1], [10, 6], [-11, 6]], BLACK, { b: 2, v: 0.5 });
  for (let i = 0; i < 4; i++) { F.px(-10 + i * 5, 3, 2, 1, YEL[4]); F.px(-11 + i * 5, 4, 2, 1, YEL[3]); }               // hazard stripes
  F.poly([[3, -9], [8, -9], [13, -4], [12, -1], [3, -1]], DARK, { b: 1.5, v: 0.25 }); F.px(5, -6, 6, 3, CY[1]); F.px(8, -6, 2, 1, CY[2]); // visor
  F.seam(-3, -11, -3, 0, YEL); F.vent(-11, -7, 6, 3, METAL[2]); F.px(-1, -8, 2, 2, METAL[5]);
  F.limb(-7, -12, -8, -18, 1.4, 1.4, METAL); F.px(-9, -20, 2, 2, an & 2 ? RED : METAL[2]);                               // antenna light
  F.limb(9, 4, 17, 8, 4, 3, METAL); F.joint(10, 4, 3); F.box(15, 5, 7, 5, DARK, { b: 1.5, v: 0.5 }); F.px(21, 6, 2, 3, CY[1]); // cutter arm
  for (const s of [-1, 1]) { // lift pods: spinning blade on top, blue jet below
    const x = s * 18, w = [9, 6, 2, 6][(an + (s > 0 ? 1 : 0)) & 3];
    F.box(x - 7, -14, 14, 6, YEL, { b: 2, v: 0.6 }); F.px(x - 1, -16, 2, 2, METAL[3]); F.px(x - w, -17, w * 2, 1, METAL[5]);
    for (let i = 0; i < 10; i++) F.px(x - 5 + i, -7, 1, 2 + ((i * 5 + an * 3) % 4), i % 3 ? CY[1] : CY[2]);
  }
}
function wasp(F, an) {
  for (let i = 0; i < 3; i++) F.px(-14 - ((an + i) & 1) * 2, -1 + i, 5, 1, i === 1 ? CY[2] : CY[1]);                    // engine flame
  F.poly([[-7, -2], [2, -2], [-5, -9], [-10, -9]], BLUE, { b: 2, v: 0.42 });                                           // far wing
  F.poly([[-10, -3], [2, -5], [12, 0], [4, 4], [-9, 3]], BLUE, { b: 3, v: 0.56 });
  F.poly([[2, -4], [7, -2], [9, 0], [2, 0]], DARK, { b: 1, v: 0.3 }); F.px(4, -2, 3, 1, CY[2]);
  F.poly([[-6, 1], [4, 1], [-3, 8], [-9, 8]], BLUE, { b: 2, v: 0.68 }); F.limb(2, 4, 11, 4, 2, 2, METAL); F.px(-10, 7, 2, 1, an & 2 ? RED : METAL[3]);
}

const cache = new Map();
function bake(k, an, cargo) {
  const key = `${k}${an}${cargo ? 1 : 0}`; let c = cache.get(key); if (c) return c;
  const F = k === 'scrap' ? forge(60, 46, 30, 24) : forge(36, 24, 20, 12);
  if (k === 'scrap') scrap(F, an, cargo); else wasp(F, an);
  c = F.canvas(); cache.set(key, c); return c;
}
function stamp(pg, c, ox, oy, x, y, dir) {
  pg.save(); pg.translate(x, y); if (dir < 0) pg.scale(-1, 1); pg.drawImage(c, -ox, -oy); pg.restore();
}
export const drawScrapDrone = (pg, x, y, { dir = 1, t = 0, cargo = false }) => stamp(pg, bake('scrap', Math.floor(t * 14) & 3, cargo), 30, 24, x, y, dir);
export const drawWasp = (pg, x, y, { dir = 1, t = 0 }) => stamp(pg, bake('wasp', Math.floor(t * 14) & 3), 20, 12, x, y, dir);
export const droneIcon = () => bake('scrap', 0, false).toDataURL();
