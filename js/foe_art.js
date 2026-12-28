// v11 GERHANA MACHINES (js/foe_art.js): every enemy type has its own body, drawn in code (no player parts).
// Shapes are lit per pixel (bevelled plates, round limbs, grime), baked once per pose and cached.
// Drawn facing right; origin = the point on the ground under the machine.
export const hx = (h) => { const n = parseInt(h.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };
export const R = (...a) => a.map(hx);
export const INK = hx('#0a080d');
export const METAL = R('#15121b', '#262230', '#3d3848', '#5b5566', '#807a8a', '#b3adb8', '#e4dfe4');
export const DARK = R('#0d0b11', '#17141d', '#24202b', '#353040', '#4a4455', '#67607a');
export const BRASS = R('#2a1708', '#55330f', '#8a5a1c', '#c08a32', '#ecc566', '#fff0b4');
// armour colour of the local Gerhana corps: picked to stand out against that battlefield
export const ARMOR = {
  concrete: R('#26070d', '#4d0f1a', '#7d1a27', '#b02b35', '#dc5048', '#ff9a7c'),
  ruins: R('#1d2024', '#363b40', '#5b6063', '#8c8d86', '#bfbaa8', '#f2ead2'),
  snow: R('#26070d', '#4d0f1a', '#7d1a27', '#b02b35', '#dc5048', '#ff9a7c'),
  desert: R('#140c1c', '#281a36', '#432d55', '#654a78', '#8f74a0', '#c9b0d2'),
  jungle: R('#2a0f06', '#54210c', '#853714', '#b95a22', '#e38a40', '#ffc988'),
  neon: R('#24202c', '#443e50', '#6e6779', '#9d96a4', '#cfc9d1', '#ffffff'),
  ash: R('#1f1f24', '#3a3a40', '#5e5d60', '#8b8883', '#bcb6aa', '#efe8d6'),
  toxic: R('#2a1a06', '#55380a', '#8a6010', '#c18f1c', '#edc542', '#fff2a0'),
  orbit: R('#0c0719', '#1f123a', '#381f63', '#5b3690', '#8d63c6', '#d3bdf8'),
};
// blackened steel under the painted plates
export const BLACK = R('#110d14', '#1f1923', '#322937', '#4a3e4f', '#6c5e70', '#a192a3');
// more colours for the KAMPANYE machines: weld light, jammer light, loose ground
const MEND = R('#06281a', '#0d5233', '#178a52', '#3fd07f', '#a8ffca'), HEX = R('#1b0a33', '#3d1a70', '#7a3fc4', '#c27dff', '#f0dcff');
const SOIL = { snow: R('#3c5266', '#6c8aa2', '#a3bfd2', '#d3e4ee', '#ffffff'), ash: R('#141215', '#2a262b', '#474149', '#6b636c', '#958b94'), neon: R('#0f0d18', '#231f35', '#3e3858', '#625a82', '#9289b4'), other: R('#1c120b', '#3a2718', '#5f432a', '#8b6541', '#bb9164') };
export const EYE = { concrete: ['#ff3a2a', '#ffd06a'], neon: ['#ff2ad0', '#ffd0ff'], toxic: ['#ff4a1a', '#ffe07a'] };
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const h2 = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const LX = 0.5, LY = -0.86;

export function forge(w, h, ox, oy) {
  const d = new Uint32Array(w * h);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = c; };
  const tone = (ramp, v, x, y) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((v + (h2(x >> 2, y >> 1) - 0.5) * 0.07 + BY[(y & 3) * 4 + (x & 3)] * 0.05) * ramp.length)))];
  const F = {
    // plate: bevel b px, base brightness v; tall painted plates are black steel below the paint line
    poly(p, ramp, { v = 0.5, b = 3, k = 0.5 } = {}) {
      const P = p.map(([x, y]) => [x + ox, y + oy]), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
      const y0 = Math.floor(Math.min(...ys)) - 1, y1 = Math.ceil(Math.max(...ys)) + 1, x0 = Math.floor(Math.min(...xs)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1;
      let area = 0; P.forEach((q, i) => { const n = P[(i + 1) % P.length]; area += q[0] * n[1] - n[0] * q[1]; });
      const sg = area > 0 ? 1 : -1, cut = F.paint === ramp && y1 - y0 > 15 ? y0 + (y1 - y0) * 0.6 : 1e9;
      for (let y = y0; y <= y1; y++) {
        let xl = 1e9, xr = -1e9; // only the part of this row the shape can reach
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [ax, ay] = P[j], [bx, by] = P[i], lo = Math.max(y - 0.5, Math.min(ay, by)), hi = Math.min(y + 1.5, Math.max(ay, by)); if (lo > hi) continue;
          const at = (q) => (ay === by ? ax : ax + ((bx - ax) * (q - ay)) / (by - ay)), u = at(lo), v = ay === by ? bx : at(hi); xl = Math.min(xl, u, v); xr = Math.max(xr, u, v);
        }
        for (let x = Math.max(x0, Math.floor(xl) - 2), xe = Math.min(x1, Math.ceil(xr) + 1); x <= xe; x++) {
        const X = x + 0.5, Y = y + 0.5; let ins = false, best = 1e9, nx = 0, ny = 0;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
          const [ax, ay] = P[j], [bx, by] = P[i], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1;
          if ((ay > Y) !== (by > Y) && X < ((bx - ax) * (Y - ay)) / (by - ay) + ax) ins = !ins;
          const t = Math.max(0, Math.min(1, ((X - ax) * ex + (Y - ay) * ey) / l2)), dd = Math.hypot(X - ax - ex * t, Y - ay - ey * t);
          if (dd < best) { best = dd; const l = Math.sqrt(l2); nx = (ey / l) * sg; ny = (-ex / l) * sg; }
        }
        if (!ins) { if (best < 0.95) put(x, y, INK); continue; }
        const e = Math.max(0, 1 - best / b), lum = v + e * (nx * LX + ny * LY) * k - ((y - y0) / (y1 - y0) - 0.5) * 0.26;
        const e2 = Math.round(cut + (x - x0) * 0.12 - (x1 - x0) * 0.06);
        put(x, y, y === e2 ? BLACK[0] : tone(y > e2 ? BLACK : ramp, y > e2 ? lum + 0.12 : lum - 0.03, x, y));
      }
      }
      return F;
    },
    box(x, y, ww, hh, ramp, o) { const c = Math.min(2, ww / 4, hh / 4); return F.poly([[x + c, y], [x + ww - c, y], [x + ww, y + c], [x + ww, y + hh - c], [x + ww - c, y + hh], [x + c, y + hh], [x, y + hh - c], [x, y + c]], ramp, o); },
    // round limb from a to b
    limb(ax, ay, bx, by, wa, wb, ramp, v = 0.5) {
      ax += ox; bx += ox; ay += oy; by += oy; const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1, m = Math.max(wa, wb) / 2 + 2;
      for (let y = Math.floor(Math.min(ay, by) - m); y <= Math.max(ay, by) + m; y++) for (let x = Math.floor(Math.min(ax, bx) - m); x <= Math.max(ax, bx) + m; x++) {
        const X = x + 0.5, Y = y + 0.5, t = Math.max(0, Math.min(1, ((X - ax) * ex + (Y - ay) * ey) / l2)), qx = X - ax - ex * t, qy = Y - ay - ey * t, r = (wa + (wb - wa) * t) / 2, q = Math.hypot(qx, qy);
        if (q <= r) put(x, y, tone(ramp, v + ((qx * LX + qy * LY) / r) * 0.42, x, y)); else if (q < r + 0.95) put(x, y, INK);
      }
      return F;
    },
    ball(x, y, r, ramp, v = 0.5) { return F.limb(x, y, x + 0.01, y, r * 2, r * 2, ramp, v); },
    joint(x, y, r) { F.ball(x, y, r, METAL, 0.42); F.ball(x, y, Math.max(1, r * 0.42), DARK, 0.4); return F; },
    px(x, y, ww, hh, c) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) put(Math.round(x + ox) + i, Math.round(y + oy) + j, c); return F; },
    seam(x0, y0, x1, y1, ramp) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; F.px(x, y, 1, 1, ramp[0]); if (Math.abs(x1 - x0) >= Math.abs(y1 - y0)) F.px(x, y + 1, 1, 1, ramp[4]); else F.px(x + 1, y, 1, 1, ramp[4]); } return F; },
    vent(x, y, ww, n, c) { for (let i = 0; i < n; i++) { F.px(x, y + i * 2, ww, 1, INK); if (c) F.px(x + 1, y + i * 2, ww - 2, 1, c); } return F; },
    // the eclipse: burning ring with a black disc over it
    eclipse(x, y, r, E) { for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) { const q = Math.hypot(i, j); if (q > r + 0.9) continue; const s = Math.hypot(i + r * 0.3, j + r * 0.12); F.px(x + i, y + j, 1, 1, q > r ? INK : s < r * 0.72 ? INK : q > r * 0.82 ? E[0] : E[1]); } return F; },
    gun(x, y, len, t, ramp = METAL) { F.box(x, y - t / 2, len, t, ramp, { b: t / 2, v: 0.5 }); F.box(x + len - 4, y - t / 2 - 1, 5, t + 2, DARK, { b: 2, v: 0.6 }); for (let i = 4; i < len - 7; i += 5) F.px(x + i, y - t / 2 + 1, 1, t - 2, ramp[1]); return F; },
    canvas() { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer), w, h), 0, 0); return c; },
  };
  return F;
}

// reverse-jointed walker leg (the Gerhana gait); ph 0..1, still = standing
function leg(F, C, hipX, hipY, ph, o) {
  const { l = 15, w = 7, stride = 8, lift = 6, foot = 13, dim = 0, spread = 0 } = o, a = ph * Math.PI * 2, mv = o.still ? 0 : 1;
  const ax = hipX + spread + Math.cos(a) * stride * mv, ay = -4 - Math.max(0, Math.sin(a)) * lift * mv, dx = ax - hipX, dy = ay - hipY, D = Math.min(l * 2 - 0.5, Math.hypot(dx, dy)) || 1, q = Math.sqrt(Math.max(0, l * l - (D * D) / 4));
  const kx = hipX + dx / 2 - (dy / D) * -q, ky = hipY + dy / 2 + (dx / D) * -q, V = 0.5 - dim * 0.2;
  F.limb(hipX, hipY, kx, ky, w, w * 0.8, METAL, V - 0.05); F.limb(kx, ky, ax, ay, w * 0.75, w * 0.6, DARK, V + 0.1); F.limb(kx + 1.5, ky + 3, ax + 1.5, ay - 2, 2, 2, BRASS, V);
  F.poly([[hipX - w * 0.6, hipY - 3], [hipX + w * 0.8, hipY - 3], [(hipX + kx) / 2 + w * 0.7, (hipY + ky) / 2 + 3], [(hipX + kx) / 2 - w * 0.5, (hipY + ky) / 2 + 3]], C.A, { v: V, b: 2.5 });
  F.poly([[kx - w * 0.65, ky - w * 0.55], [kx + w * 0.45, ky - w * 0.6], [kx + w * 0.55, ky + w * 0.5], [kx - w * 0.2, ky + w * 0.85]], C.A, { v: V + 0.05, b: 2 });
  F.poly([[ax - foot * 0.42, ay], [ax + foot * 0.25, ay - 2], [ax + foot * 0.68, ay + 2], [ax + foot * 0.68, ay + 4], [ax - foot * 0.42, ay + 4]], BLACK, { v: V, b: 2 }); F.px(ax + foot * 0.4, ay + 3, 3, 1, INK);
}
const legs2 = (F, C, x, y, ph, o, front) => (front ? leg(F, C, x + (o.gap || 3), y, ph, o) : leg(F, C, x - (o.gap || 3), y - 1, ph + 0.5, { ...o, dim: 1 }));
function head(F, C, x, y, s = 1, horn = 0) { // crescent-visored helmet
  F.poly([[x - 6 * s, y + 4 * s], [x - 7 * s, y - 4 * s], [x - 2 * s, y - 8 * s], [x + 5 * s, y - 6 * s], [x + 8 * s, y], [x + 5 * s, y + 5 * s]], C.A, { b: 3 * s, v: 0.52 });
  F.poly([[x, y - 2 * s], [x + 8 * s, y - 2 * s], [x + 6 * s, y + 3 * s], [x + 1 * s, y + 2 * s]], DARK, { b: 1, v: 0.2 });
  const n = Math.max(3, Math.round(6 * s)); F.px(x + 2 * s, y - Math.round(s) + 1, n, Math.max(1, Math.round(1.5 * s)), C.E[0]); F.px(x + 2 * s + n - Math.ceil(2 * s), y - Math.round(s) + 1, Math.ceil(1.5 * s), 1, C.E[1]);
  if (horn) { F.poly([[x - 3 * s, y - 6 * s], [x + 2 * s, y - 7 * s], [x - 1 * s, y - (7 + horn) * s], [x - 8 * s, y - (10 + horn) * s]], BRASS, { b: 2, v: 0.6 }); F.poly([[x + 3 * s, y - 6 * s], [x + 6 * s, y - 5 * s], [x + 9 * s, y - (6 + horn * 0.7) * s]], BRASS, { b: 2, v: 0.5 }); }
}
function tracks(F, C, x0, x1, hh, ph, n) { // running gear
  F.poly([[x0 + 5, -hh], [x1 - 5, -hh], [x1, -hh * 0.55], [x1 - 6, 0], [x0 + 6, 0], [x0, -hh * 0.55]], DARK, { b: 3, v: 0.42 });
  const L = x1 - x0 - 14; for (let i = 0; i < L; i += 4) { const o = (i + ph * 4) % L; F.px(x0 + 7 + o, -1, 2, 1, METAL[4]); F.px(x1 - 7 - o, -hh, 2, 1, METAL[3]); }
  for (let i = 0; i < n; i++) { const x = x0 + 9 + (i * (x1 - x0 - 18)) / (n - 1), r = hh * 0.33; F.ball(x, -hh * 0.42, r, METAL, 0.4); F.ball(x, -hh * 0.42, r * 0.45, C.A, 0.6); const a = ph * 1.57 + i; F.px(x + Math.cos(a) * r * 0.7, -hh * 0.42 + Math.sin(a) * r * 0.7, 1, 1, METAL[6]); }
}
const thrust = (F, C, x, w, y, ph) => { F.box(x, y - 5, w, 5, DARK, { b: 2 }); for (let i = 0; i < w - 2; i++) { const l = 3 + ((i * 7 + ph * 5) % 4); F.px(x + 1 + i, y, 1, l, i % 3 ? C.E[0] : C.E[1]); } };

// p: { ph 0..1 walk phase, still, rec 0..2 recoil, sw 0 rest / 1 raised / 2 struck, an anim frame }
const KIND = {
  trooper: { w: 84, h: 74, ox: 38, oy: 70, n: 8, top: 60, draw(F, C, p) {
    const b = p.bob; legs2(F, C, -1, -27 + b, p.ph, { still: p.still, spread: -3 });
    F.box(-19, -49 + b, 11, 18, METAL, { v: 0.4 }); F.poly([[-20, -50 + b], [-13, -50 + b], [-18, -62 + b], [-23, -58 + b]], C.A, { b: 2 }); F.vent(-18, -44 + b, 7, 4, C.E[0]);
    legs2(F, C, 1, -27 + b, p.ph, { still: p.still, spread: 3 }, 1);
    F.box(-6, -32 + b, 14, 8, METAL, { v: 0.42 });
    F.poly([[-11, -47 + b], [-3, -52 + b], [9, -49 + b], [13, -40 + b], [6, -30 + b], [-7, -30 + b]], C.A, { b: 4, v: 0.5 }); F.seam(-3, -44 + b, 5, -32 + b, C.A); F.eclipse(4, -40 + b, 3, C.E);
    head(F, C, 8, -51 + b, 0.8); F.limb(-3, -44 + b, 3, -34 + b, 6, 5, METAL, 0.5);
    const x = 4 - p.rec * 2; F.box(x - 5, -36 + b, 15, 8, DARK, { v: 0.5 }); F.gun(x + 10, -33 + b, 24, 5); F.box(x, -29 + b, 5, 6, BRASS, { b: 1 }); F.px(x - 1, -35 + b, 8, 1, C.E[0]);
    F.poly([[-13, -52 + b], [-2, -54 + b], [2, -45 + b], [-4, -37 + b], [-13, -41 + b]], C.A, { b: 3, v: 0.62 }); F.px(-9, -47 + b, 6, 1, C.E[0]); } },
  sniper: { w: 112, h: 82, ox: 38, oy: 78, n: 8, top: 66, draw(F, C, p) {
    const b = p.bob; const o = { still: p.still, l: 17, w: 5, foot: 11 }; legs2(F, C, -2, -31 + b, p.ph, { ...o, spread: -4 });
    F.poly([[-9, -54 + b], [-1, -54 + b], [-9, -22 + b], [-22, -13 + b], [-18, -26 + b]], DARK, { b: 4, v: 0.45 }); F.seam(-7, -48 + b, -15, -22 + b, DARK);
    F.limb(-9, -52 + b, -15, -75 + b, 2, 1, METAL); F.px(-16, -77 + b, 2, 2, C.E[0]);
    legs2(F, C, 1, -31 + b, p.ph, { ...o, spread: 3 }, 1);
    F.poly([[-7, -54 + b], [3, -57 + b], [9, -48 + b], [4, -32 + b], [-5, -31 + b]], C.A, { b: 4 }); F.vent(-1, -40 + b, 5, 3);
    F.poly([[0, -60 + b], [9, -65 + b], [16, -59 + b], [11, -53 + b], [2, -53 + b]], C.A, { b: 3, v: 0.55 }); F.ball(13, -59 + b, 3.4, DARK); F.ball(13.5, -59 + b, 1.8, [C.E[0], C.E[1]], 0.5);
    const x = 2 - p.rec * 3; F.box(x - 13, -46 + b, 17, 7, C.A, { v: 0.4 }); F.box(x + 2, -47 + b, 18, 9, DARK, { v: 0.5 }); F.gun(x + 20, -43 + b, 44, 4); F.box(x + 30, -40 + b, 12, 3, C.A, { b: 1 }); F.limb(x + 5, -51 + b, x + 17, -51 + b, 4, 4, METAL, 0.6); F.px(x + 18, -52 + b, 1, 2, C.E[1]); for (let i = 0; i < 5; i++) F.px(x + 24 + i * 6, -44 + b, 3, 1, C.E[0]);
    F.limb(-1, -47 + b, 5, -37 + b, 6, 4, METAL); F.poly([[-8, -58 + b], [2, -58 + b], [4, -49 + b], [-7, -46 + b]], C.A, { b: 3, v: 0.62 }); } },
  brute: { w: 116, h: 92, ox: 46, oy: 86, n: 8, top: 66, draw(F, C, p) {
    const b = p.bob; const o = { still: p.still, w: 11, l: 15, foot: 18, stride: 7, gap: 6 }; legs2(F, C, -4, -27 + b, p.ph, { ...o, spread: -5 });
    for (const x of [-24, -17]) { F.limb(x, -50 + b, x - 4, -68 + b, 6, 5, DARK, 0.5); F.px(x - 6, -72 + b, 4, 2, C.E[0]); F.px(x - 5, -72 + b, 2, 1, C.E[1]); }
    legs2(F, C, 2, -27 + b, p.ph, { ...o, spread: 4 }, 1); F.box(-12, -34 + b, 24, 10, METAL, { v: 0.4 });
    F.poly([[-24, -52 + b], [-10, -64 + b], [10, -61 + b], [21, -48 + b], [13, -32 + b], [-16, -31 + b]], C.A, { b: 6, v: 0.5 }); F.seam(-12, -60 + b, -10, -34 + b, C.A); F.seam(-8, -44 + b, 14, -42 + b, C.A); F.eclipse(5, -52 + b, 4, C.E); F.vent(-22, -47 + b, 8, 4, C.E[0]);
    head(F, C, 17, -55 + b, 0.75);
    const A = p.sw === 1 ? [22, -70, 36, -80] : p.sw === 2 ? [34, -34, 50, -16] : [24, -36, 38, -28]; // piston maul
    F.limb(4, -48 + b, A[0], A[1] + b, 12, 9, METAL); F.limb(A[0], A[1] + b, A[2], A[3] + b, 8, 8, DARK, 0.6); F.limb(A[0] + 1, A[1] - 3 + b, A[2], A[3] - 3 + b, 2, 2, BRASS);
    const [mx, my] = [A[2], A[3] + b]; F.poly([[mx - 5, my - 13], [mx + 8, my - 13], [mx + 13, my - 7], [mx + 13, my + 8], [mx + 8, my + 13], [mx - 5, my + 13]], C.A, { b: 4, v: 0.56 }); for (const q of [-9, 0, 9]) F.poly([[mx + 12, my + q - 3], [mx + 20, my + q], [mx + 12, my + q + 3]], BRASS, { b: 1.5, v: 0.6 }); F.px(mx - 2, my - 6, 2, 13, C.E[0]);
    F.poly([[-14, -66 + b], [4, -67 + b], [13, -56 + b], [6, -42 + b], [-10, -43 + b]], C.A, { b: 5, v: 0.62 }); for (const q of [-10, -2, 5]) F.poly([[q - 3, -65 + b], [q + 3, -65 + b], [q - 1, -74 + b]], BRASS, { b: 1.5, v: 0.6 }); } },
  cmdr: { w: 124, h: 108, ox: 52, oy: 102, n: 8, top: 88, draw(F, C, p) {
    const b = p.bob; const o = { still: p.still, w: 8, l: 18, foot: 15 };
    F.eclipse(-8, -62 + b, 23, C.E); F.ball(-8, -62 + b, 17, DARK, 0.3); for (let i = 0; i < 8; i++) { const a = i * 0.785; F.poly([[-8 + Math.cos(a) * 23, -62 + b + Math.sin(a) * 23], [-8 + Math.cos(a + 0.2) * 23, -62 + b + Math.sin(a + 0.2) * 23], [-8 + Math.cos(a + 0.1) * 30, -62 + b + Math.sin(a + 0.1) * 30]], BRASS, { b: 1.5, v: 0.6 }); }
    legs2(F, C, -2, -33 + b, p.ph, { ...o, spread: -4 }); F.poly([[-13, -57 + b], [-4, -54 + b], [-10, -10], [-26, -5 - b], [-22, -26 + b]], C.A, { b: 4, v: 0.32 }); legs2(F, C, 2, -33 + b, p.ph, { ...o, spread: 4 }, 1);
    F.poly([[-8, -38 + b], [10, -38 + b], [7, -20 + b], [1, -14 + b], [-5, -20 + b]], C.A, { b: 3 }); F.seam(1, -36 + b, 1, -17 + b, C.A);
    F.poly([[-13, -61 + b], [0, -66 + b], [13, -61 + b], [15, -48 + b], [8, -36 + b], [-8, -36 + b]], C.A, { b: 5, v: 0.54 }); F.poly([[-3, -62 + b], [6, -62 + b], [4, -46 + b], [1, -42 + b], [-2, -46 + b]], BRASS, { b: 2 }); F.eclipse(2, -54 + b, 3, C.E);
    head(F, C, 5, -72 + b, 1, 9);
    const x = 8 - p.rec * 2; F.limb(6, -56 + b, x + 8, -44 + b, 8, 6, METAL); F.box(x, -49 + b, 24, 12, DARK, { v: 0.5, b: 4 }); F.gun(x + 24, -43 + b, 18, 8, C.A); F.ball(x + 13, -43 + b, 4, [C.E[0], C.E[0], C.E[1]], 0.5); F.px(x + 38, -44 + b, 4, 3, C.E[1]);
    F.poly([[-19, -66 + b], [-5, -70 + b], [1, -59 + b], [-7, -49 + b], [-18, -53 + b]], C.A, { b: 4, v: 0.62 }); F.seam(-17, -56 + b, -4, -59 + b, BRASS); } },
  mini: { w: 164, h: 134, ox: 66, oy: 126, n: 8, top: 108, draw(F, C, p) {
    const b = p.bob; const o = { still: p.still, w: 12, l: 21, foot: 21, stride: 10, lift: 8, gap: 6 }; legs2(F, C, -4, -39 + b, p.ph, { ...o, spread: -6 });
    F.poly([[-20, -70 + b], [-8, -68 + b], [-18, -14], [-34, -7], [-40, -26 + b]], C.A, { b: 5, v: 0.28 }); F.seam(-18, -60 + b, -28, -14, C.A); legs2(F, C, 3, -39 + b, p.ph, { ...o, spread: 6 }, 1);
    F.box(-13, -48 + b, 28, 12, METAL, { v: 0.4 }); F.poly([[-7, -42 + b], [11, -42 + b], [6, -24 + b], [-2, -24 + b]], C.A, { b: 3 });
    F.poly([[-22, -74 + b], [-4, -82 + b], [17, -77 + b], [24, -62 + b], [14, -45 + b], [-13, -45 + b]], C.A, { b: 7, v: 0.52 }); F.poly([[-2, -74 + b], [16, -70 + b], [13, -56 + b], [1, -56 + b]], DARK, { b: 2, v: 0.4 }); F.eclipse(7, -64 + b, 5, C.E); F.vent(-16, -62 + b, 9, 5, C.E[0]);
    head(F, C, 11, -87 + b, 1.15, 13);
    const s = p.sw === 1 ? [30, -78, 6, -124, 22, -118] : p.sw === 2 ? [38, -46, 92, -30, 90, -14] : [32, -46, 74, -86, 82, -74]; // cleaver: hand, tip back, tip edge
    F.limb(2, -64 + b, s[0], s[1] + b, 13, 10, METAL); const hxx = s[0], hy = s[1] + b, dx = s[2] - s[0], dy = s[3] - s[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux, at = (a, q) => [hxx + ux * a + nx * q, hy + uy * a + ny * q];
    F.limb(...at(-12, 0), ...at(12, 0), 4, 4, BRASS); F.poly([at(11, -6), at(l * 0.94, -7), at(l * 1.08, 3), at(l * 0.98, 12), at(14, 10)], METAL, { b: 5, v: 0.62 }); for (let i = 0.24; i < 0.92; i += 0.07) { const q = at(l * i, 10); F.px(q[0], q[1], 2, 2, C.E[i * 100 % 2 > 1 ? 0 : 1]); } F.joint(hxx, hy, 5);
    F.poly([[-24, -88 + b], [-4, -93 + b], [8, -80 + b], [1, -62 + b], [-18, -64 + b], [-27, -74 + b]], C.A, { b: 6, v: 0.62 }); F.seam(-24, -72 + b, 4, -76 + b, BRASS); for (const q of [-20, -10, 0]) F.poly([[q - 4, -89 + b], [q + 4, -90 + b], [q - 3, -104 + b]], BRASS, { b: 2, v: 0.6 }); } },
  boss: { w: 216, h: 178, ox: 100, oy: 168, n: 8, top: 162, draw(F, C, p) {
    const b = p.bob; const o = { still: p.still, w: 18, l: 27, foot: 32, stride: 11, lift: 9, gap: 12 };
    F.eclipse(-12, -108 + b, 42, C.E); F.ball(-12, -108 + b, 33, DARK, 0.3); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + p.an * 0.13; F.poly([[-12 + Math.cos(a) * 42, -108 + b + Math.sin(a) * 42], [-12 + Math.cos(a + 0.18) * 42, -108 + b + Math.sin(a + 0.18) * 42], [-12 + Math.cos(a + 0.09) * 53, -108 + b + Math.sin(a + 0.09) * 53]], BRASS, { b: 2, v: 0.6 }); }
    legs2(F, C, -6, -52 + b, p.ph, { ...o, spread: -10 });
    F.limb(-24, -98 + b, -46, -76 + b, 18, 14, METAL, 0.32); F.box(-66, -84 + b, 34, 20, C.A, { b: 6, v: 0.36 }); // far arm swings back
    legs2(F, C, 5, -52 + b, p.ph, { ...o, spread: 10 }, 1);
    F.box(-24, -66 + b, 50, 18, METAL, { v: 0.42, b: 5 }); F.poly([[-13, -56 + b], [17, -56 + b], [11, -30 + b], [2, -22 + b], [-7, -30 + b]], C.A, { b: 5 }); F.eclipse(2, -44 + b, 5, C.E);
    F.poly([[-40, -112 + b], [-16, -128 + b], [18, -124 + b], [40, -106 + b], [34, -82 + b], [18, -62 + b], [-20, -62 + b], [-36, -84 + b]], C.A, { b: 11, v: 0.52 });
    F.seam(-16, -122 + b, -20, -66 + b, C.A); F.seam(20, -118 + b, 24, -68 + b, C.A); F.poly([[-12, -112 + b], [18, -110 + b], [23, -92 + b], [12, -76 + b], [-8, -76 + b], [-16, -92 + b]], DARK, { b: 4, v: 0.45 }); F.ball(4, -94 + b, 13, METAL, 0.45); F.eclipse(4, -94 + b, 10, C.E); F.vent(-34, -90 + b, 13, 7, C.E[0]); F.vent(24, -92 + b, 11, 5, C.E[0]);
    F.box(-6, -132 + b, 22, 10, DARK); head(F, C, 9, -138 + b, 1.6, 12);
    for (const [x, y] of [[-46, -122], [-34, -130]]) { F.limb(x, y + b + 14, x - 6, y + b - 18, 10, 8, DARK, 0.5); F.px(x - 9, y + b - 23, 7, 3, C.E[0]); F.px(x - 7, y + b - 23, 3, 1, C.E[1]); }
    const x = 30 - p.rec * 4; F.limb(18, -100 + b, x + 4, -72 + b, 20, 16, METAL); F.box(x - 14, -80 + b, 42, 27, C.A, { b: 8, v: 0.55 }); F.seam(x + 4, -78 + b, x + 4, -56 + b, C.A); for (const y of [-74, -61]) F.gun(x + 26, y + b, 30, 9); F.ball(x + 14, -67 + b, 6, [C.E[0], C.E[0], C.E[1]], 0.5); F.px(x - 10, -57 + b, 12, 2, C.E[0]);
    F.poly([[-46, -132 + b], [-16, -142 + b], [3, -124 + b], [-2, -98 + b], [-28, -90 + b], [-50, -106 + b]], C.A, { b: 9, v: 0.62 }); F.seam(-46, -108 + b, -3, -112 + b, BRASS); F.seam(-46, -118 + b, 0, -122 + b, C.A); for (const q of [-38, -24, -10]) F.poly([[q - 6, -134 + b], [q + 6, -138 + b], [q - 6, -160 + b]], BRASS, { b: 3, v: 0.6 }); } },
  tank: { w: 132, h: 76, ox: 58, oy: 72, n: 4, top: 60, draw(F, C, p) {
    const b = p.bob; tracks(F, C, -44, 40, 20, p.ph * 4, 6);
    F.poly([[-46, -20 + b], [-40, -33 + b], [22, -35 + b], [44, -22 + b], [40, -15 + b], [-44, -14 + b]], C.A, { b: 6, v: 0.5 }); for (const x of [-28, -10, 8]) F.seam(x, -32 + b, x - 2, -17 + b, C.A); F.px(-40, -19 + b, 78, 1, INK); F.vent(-42, -30 + b, 10, 4, C.E[0]);
    for (const y of [-24, -18, -12]) F.poly([[40, y - 3 + b], [40, y + 3 + b], [54, y + 1 + b]], BRASS, { b: 2, v: 0.6 }); F.poly([[36, -29 + b], [43, -25 + b], [43, -8 + b], [36, -6 + b]], METAL, { b: 3 });
    const x = 6 - p.rec * 3; for (const y of [-50, -44]) F.gun(x + 8, y + b, 46, 5);
    F.poly([[-28, -35 + b], [-24, -51 + b], [-6, -57 + b], [14, -54 + b], [21, -44 + b], [14, -35 + b]], C.A, { b: 7, v: 0.58 }); F.seam(-22, -46 + b, 15, -46 + b, C.A); F.eclipse(-8, -44 + b, 5, C.E); F.px(11, -50 + b, 6, 2, C.E[0]); F.px(15, -50 + b, 2, 1, C.E[1]);
    F.box(-20, -62 + b, 13, 7, METAL); F.limb(-24, -50 + b, -31, -68 + b, 2, 1, METAL); F.px(-32, -70 + b, 2, 2, C.E[0]); for (const q of [-38, -30, -22]) F.poly([[q - 3, -33 + b], [q + 3, -33 + b], [q - 2, -42 + b]], BRASS, { b: 1.5, v: 0.5 }); } },
  arty: { w: 136, h: 104, ox: 56, oy: 98, n: 4, top: 66, draw(F, C, p) {
    const b = p.bob, a = -0.72, x0 = -8 - p.rec * 3 * Math.cos(a), y0 = -40 + b - p.rec * 3 * Math.sin(a), at = (l, q = 0) => [x0 + Math.cos(a) * l - Math.sin(a) * q, y0 + Math.sin(a) * l + Math.cos(a) * q];
    tracks(F, C, -42, 34, 18, p.ph * 4, 5); F.poly([[-34, -14], [-48, 0], [-40, 0], [-26, -12]], METAL, { b: 2 });
    F.poly([[-44, -18 + b], [-42, -31 + b], [18, -30 + b], [36, -20 + b], [32, -13 + b], [-42, -12 + b]], C.A, { b: 5 }); for (const x of [-26, -6, 12]) F.seam(x, -29 + b, x, -15 + b, C.A);
    for (let i = 0; i < 4; i++) { F.box(-43 + i * 6, -43 + b, 5, 13, BRASS, { b: 2 }); F.px(-42 + i * 6, -45 + b, 3, 2, C.E[0]); }
    F.poly([at(-14, -11), at(30, -9), at(30, 9), at(-14, 11)], METAL, { b: 8, v: 0.48 }); F.poly([at(28, -7), at(66, -7), at(66, 7), at(28, 7)], METAL, { b: 7, v: 0.52 }); F.poly([at(62, -10), at(73, -10), at(73, 10), at(62, 10)], C.A, { b: 5, v: 0.6 }); F.poly([at(38, -8), at(43, -8), at(43, 8), at(38, 8)], BRASS, { b: 3 }); F.poly([at(52, -8), at(55, -8), at(55, 8), at(52, 8)], C.A, { b: 2 }); for (let i = 0; i < 4; i++) { const q = at(2 + i * 7, 0); F.px(q[0], q[1], 3, 3, C.E[i & 1]); }
    F.poly([[-20, -28 + b], [-15, -46 + b], [0, -47 + b], [8, -28 + b]], C.A, { b: 5, v: 0.6 }); F.eclipse(-6, -38 + b, 4, C.E); F.box(18, -37 + b, 13, 9, C.A); F.px(24, -34 + b, 6, 2, C.E[0]); } },
  gen: { w: 112, h: 100, ox: 54, oy: 94, n: 4, top: 84, draw(F, C, p) {
    const b = p.bob; tracks(F, C, -40, 38, 17, p.ph * 4, 5); F.poly([[-42, -17 + b], [-38, -31 + b], [36, -31 + b], [42, -17 + b], [38, -12 + b], [-40, -12 + b]], C.A, { b: 5 }); for (const x of [-24, 0, 24]) F.seam(x, -29 + b, x, -14 + b, C.A);
    for (const s of [-1, 1]) { F.limb(s * 26, -30 + b, s * 31, -66 + b, 9, 5, METAL); for (let i = 0; i < 4; i++) F.box(s * (26 + i) - 6, -40 - i * 8 + b, 12, 4, BRASS, { b: 2 }); F.ball(s * 31, -70 + b, 4, [C.E[0], C.E[1]], 0.5); }
    F.ball(0, -51 + b, 21, METAL, 0.42); F.ball(0, -51 + b, 16, DARK, 0.4); F.eclipse(0, -51 + b, 12, C.E); for (let i = 0; i < 6; i++) { const a = i * 1.047 + p.an * 0.26; F.px(Math.cos(a) * 14, -51 + b + Math.sin(a) * 14, 2, 2, C.E[1]); }
    F.poly([[-22, -34 + b], [22, -34 + b], [17, -26 + b], [-17, -26 + b]], C.A, { b: 3, v: 0.6 }); F.box(-7, -80 + b, 14, 10, C.A); F.px(-3, -84 + b, 6, 3, C.E[0]); } },
  hover: { w: 110, h: 58, ox: 50, oy: 54, n: 4, top: 44, draw(F, C, p) {
    const b = p.bob - 2; thrust(F, C, -32, 18, -8 + b, p.an); thrust(F, C, 8, 14, -8 + b, p.an + 2);
    F.poly([[-44, -22 + b], [-34, -36 + b], [-6, -40 + b], [22, -31 + b], [44, -19 + b], [26, -11 + b], [-36, -11 + b]], C.A, { b: 6, v: 0.54 }); F.seam(-30, -22 + b, 34, -19 + b, C.A); F.seam(-14, -37 + b, -18, -13 + b, C.A);
    F.poly([[-4, -39 + b], [14, -34 + b], [20, -28 + b], [-2, -29 + b]], DARK, { b: 2, v: 0.3 }); F.px(3, -33 + b, 11, 2, C.E[0]); F.px(10, -33 + b, 4, 1, C.E[1]); F.poly([[-44, -30 + b], [-32, -34 + b], [-38, -48 + b], [-48, -46 + b]], C.A, { b: 3, v: 0.6 }); F.px(-45, -25 + b, 3, 6, C.E[0]);
    const x = 10 - p.rec * 2; F.box(x - 6, -22 + b, 18, 9, DARK, { v: 0.55 }); F.gun(x + 12, -18 + b, 30, 5); F.poly([[36, -24 + b], [40, -20 + b], [54, -22 + b]], BRASS, { b: 1.5 }); } },
  gunboat: { w: 128, h: 72, ox: 60, oy: 68, n: 4, top: 58, draw(F, C, p) {
    const b = p.bob - 2; thrust(F, C, -40, 22, -8 + b, p.an); thrust(F, C, 6, 18, -8 + b, p.an + 2);
    F.box(-24, -44 + b, 24, 16, METAL, { v: 0.5, b: 4 }); F.poly([[-20, -44 + b], [-16, -53 + b], [-2, -53 + b], [4, -44 + b]], C.A, { b: 3, v: 0.6 }); F.px(-15, -50 + b, 15, 3, INK); F.px(-10, -49 + b, 9, 1, C.E[0]); F.limb(-18, -52 + b, -21, -64 + b, 2, 1, METAL); F.px(-27, -60 + b, 10, 1, METAL[4]);
    F.poly([[-50, -32 + b], [-20, -30 + b], [30, -31 + b], [60, -37 + b], [44, -13 + b], [-42, -11 + b]], C.A, { b: 6, v: 0.5 }); F.seam(-44, -22 + b, 48, -24 + b, C.A); for (const x of [-26, -6, 14]) F.seam(x, -20 + b, x, -13 + b, C.A); F.eclipse(34, -26 + b, 3, C.E); for (let i = 0; i < 5; i++) F.px(-38 + i * 9, -27 + b, 4, 2, i % 2 ? C.E[0] : INK);
    const x = 14 - p.rec * 2; F.gun(x + 8, -39 + b, 26, 5); F.poly([[x - 9, -31 + b], [x - 6, -43 + b], [x + 6, -44 + b], [x + 13, -36 + b], [x + 11, -31 + b]], C.A, { b: 4, v: 0.62 }); F.box(-46, -40 + b, 14, 9, DARK); for (let i = 0; i < 3; i++) F.px(-44 + i * 4, -38 + b, 2, 4, C.E[0]); } },
  frigate: { w: 168, h: 98, ox: 80, oy: 92, n: 4, top: 82, draw(F, C, p) {
    const b = p.bob - 2; for (const x of [-60, -22, 18]) thrust(F, C, x, 24, -9 + b, p.an + x);
    F.box(-34, -54 + b, 44, 18, METAL, { v: 0.46, b: 4 }); F.poly([[-24, -54 + b], [-20, -70 + b], [0, -70 + b], [8, -54 + b]], C.A, { b: 5, v: 0.6 }); F.px(-17, -65 + b, 19, 4, INK); F.px(-10, -64 + b, 12, 2, C.E[0]); F.limb(-12, -70 + b, -14, -86 + b, 4, 2, METAL); F.px(-24, -80 + b, 20, 1, METAL[5]); F.px(-20, -76 + b, 12, 1, METAL[4]); F.px(-15, -88 + b, 2, 2, C.E[0]);
    F.limb(-42, -44 + b, -46, -64 + b, 10, 8, DARK, 0.5); F.px(-50, -68 + b, 7, 2, C.E[0]);
    F.poly([[-68, -40 + b], [-30, -38 + b], [40, -39 + b], [82, -47 + b], [62, -15 + b], [-58, -13 + b]], C.A, { b: 8, v: 0.5 }); F.seam(-62, -28 + b, 68, -31 + b, C.A); F.seam(-60, -20 + b, 62, -21 + b, BRASS); for (const x of [-42, -20, 2, 24]) F.seam(x, -37 + b, x, -15 + b, C.A); F.eclipse(46, -34 + b, 5, C.E); for (let i = 0; i < 7; i++) F.px(-54 + i * 9, -33 + b, 4, 2, i % 3 ? C.E[0] : INK);
    F.box(-64, -52 + b, 26, 13, DARK, { b: 3, v: 0.5 }); for (let i = 0; i < 4; i++) for (const y of [-49, -44]) F.px(-61 + i * 6, y + b, 3, 3, C.E[0]);
    const x = 24 - p.rec * 3; for (const y of [-50, -45]) F.gun(x + 8, y + b, 32, 5); F.poly([[x - 12, -39 + b], [x - 9, -53 + b], [x + 7, -55 + b], [x + 16, -46 + b], [x + 13, -39 + b]], C.A, { b: 5, v: 0.62 }); F.poly([[72, -45 + b], [76, -36 + b], [90, -48 + b]], BRASS, { b: 2 }); } },
  jet: { w: 104, h: 54, ox: 50, oy: 38, n: 4, top: 22, draw(F, C, p) {
    const b = p.bob; for (let i = 0; i < 9; i++) F.px(-46 + (i % 2) - ((p.an + i) % 3), -9 + i, 6 + ((i * 3 + p.an) % 5), 1, i % 3 ? C.E[0] : C.E[1]);
    F.poly([[-22, -10 + b], [-2, -10 + b], [-20, -26 + b], [-32, -26 + b]], C.A, { b: 2, v: 0.4 });
    F.poly([[-40, -13 + b], [-14, -16 + b], [16, -14 + b], [46, -2 + b], [18, 4 + b], [-38, 3 + b]], C.A, { b: 6, v: 0.54 }); F.box(-44, -11 + b, 12, 13, DARK, { b: 3 }); F.poly([[-34, -13 + b], [-22, -15 + b], [-34, -30 + b], [-42, -30 + b]], C.A, { b: 2, v: 0.62 }); F.px(-39, -26 + b, 4, 2, C.E[0]);
    F.poly([[8, -13 + b], [20, -11 + b], [30, -6 + b], [10, -6 + b]], DARK, { b: 2, v: 0.3 }); F.px(17, -8 + b, 10, 1, C.E[0]); F.px(23, -8 + b, 4, 1, C.E[1]); F.seam(-28, -5 + b, 34, -2 + b, C.A);
    F.poly([[-24, -2 + b], [2, -2 + b], [24, 9 + b], [12, 10 + b], [-20, 5 + b]], C.A, { b: 3, v: 0.64 }); F.box(-8, 4 + b, 22, 5, METAL, { b: 2 }); F.poly([[14, 4 + b], [21, 6 + b], [14, 9 + b]], BRASS, { b: 1 }); F.gun(20 - p.rec * 2, 2 + b, 18, 3); } },
  heli: { w: 120, h: 72, ox: 54, oy: 50, n: 4, top: 38, draw(F, C, p) {
    const b = p.bob; F.poly([[-14, -10 + b], [-48, -13 + b], [-48, -8 + b], [-14, 2 + b]], C.A, { b: 3, v: 0.46 }); F.poly([[-44, -10 + b], [-38, -11 + b], [-44, -25 + b], [-52, -25 + b]], C.A, { b: 2, v: 0.6 }); F.ball(-47, -11 + b, 5, DARK); const a = p.an * 0.8; F.limb(-47 - Math.cos(a) * 7, -11 + b - Math.sin(a) * 7, -47 + Math.cos(a) * 7, -11 + b + Math.sin(a) * 7, 2, 2, METAL, 0.7);
    F.box(-8, -29 + b, 14, 11, METAL, { b: 3 }); F.poly([[-24, -9 + b], [-12, -20 + b], [16, -20 + b], [34, -7 + b], [30, 4 + b], [8, 10 + b], [-16, 8 + b]], C.A, { b: 7, v: 0.52 }); F.poly([[13, -17 + b], [20, -15 + b], [32, -5 + b], [28, 0 + b], [14, -3 + b]], DARK, { b: 2, v: 0.3 }); F.px(19, -8 + b, 10, 2, C.E[0]); F.px(25, -8 + b, 4, 1, C.E[1]); F.seam(-8, -18 + b, -6, 7 + b, C.A); F.eclipse(2, -6 + b, 4, C.E); F.vent(-20, -8 + b, 8, 4, C.E[0]);
    F.box(-12, 5 + b, 26, 8, METAL, { b: 3, v: 0.55 }); for (let i = 0; i < 3; i++) F.px(13, 6 + b + i * 2, 2, 1, C.E[i & 1]); F.gun(16 - p.rec * 2, 11 + b, 20, 4); F.limb(-14, 15 + b, 14, 16 + b, 2, 2, DARK, 0.7);
    F.limb(-1, -28 + b, -1, -34 + b, 3, 3, METAL); const rw = [52, 34, 14, 40][p.an & 3]; F.limb(-1 - rw, -35 + b, -1 + rw, -35 + b, 2, 2, METAL, 0.62); F.box(-4, -37 + b, 7, 4, DARK); } },
  drone: { w: 64, h: 48, ox: 32, oy: 32, n: 4, top: 22, draw(F, C, p) {
    const b = p.bob; for (const s of [-1, 1]) { F.limb(s * 8, -5 + b, s * 20, -10 + b, 4, 3, METAL); F.box(s * 20 - 8, -13 + b, 16, 5, C.A, { b: 2, v: 0.55 }); const w = [9, 5, 2, 6][(p.an + (s > 0 ? 1 : 0)) & 3]; F.px(s * 20 - w, -15 + b, w * 2, 1, METAL[5]); F.px(s * 20 - 4, -8 + b, 8, 1, C.E[0]); }
    F.ball(0, -4 + b, 11, C.A, 0.52); F.ball(4, -3 + b, 6, DARK, 0.3); F.eclipse(5, -3 + b, 4, C.E); F.poly([[-6, -13 + b], [2, -15 + b], [-6, -22 + b]], BRASS, { b: 1.5 }); F.gun(2 - p.rec * 2, 7 + b, 16, 4); F.box(-6, 5 + b, 9, 6, METAL); } },
  scav: { w: 56, h: 44, ox: 26, oy: 34, n: 4, top: 22, draw(F, C, p) { // enemy scrap collector
    const b = p.bob; F.box(-14, -12 + b, 28, 15, C.A, { b: 4, v: 0.52 }); F.seam(-5, -10 + b, -5, 1 + b, C.A); F.box(3, -9 + b, 12, 7, DARK, { b: 2, v: 0.3 }); F.px(7, -7 + b, 6, 2, C.E[0]); F.px(11, -7 + b, 2, 1, C.E[1]); F.poly([[-12, -12 + b], [-4, -12 + b], [-10, -20 + b]], BRASS, { b: 1.5 });
    for (const x of [-12, 2]) { F.box(x, 2 + b, 9, 3, DARK); F.px(x + 1, 5 + b, 7, 1 + (p.an & 1), C.E[0]); } F.limb(10, 1 + b, 18, 5 + b, 3, 3, METAL); F.poly([[17, 2 + b], [23, 4 + b], [17, 8 + b]], BRASS, { b: 1 }); } },
  // ---- KAMPANYE only (js/musuh.js). p.st: shield 0 whole / 1 cracked / 2 gone, bomb 1 = about to blow
  tameng: { w: 122, h: 104, ox: 48, oy: 98, n: 8, top: 88, draw(F, C, p) { // carries the torn-off blast door of a ship
    const b = p.bob, o = { still: p.still, w: 9, l: 14, foot: 16, stride: 6, lift: 4, gap: 5 }; legs2(F, C, -10, -25 + b, p.ph, { ...o, spread: -4 });
    F.box(-34, -58 + b, 15, 27, METAL, { v: 0.42, b: 4 }); F.vent(-32, -53 + b, 10, 5, C.E[0]); F.limb(-28, -58 + b, -31, -72 + b, 5, 4, DARK, 0.5); F.px(-34, -75 + b, 6, 2, C.E[0]);
    legs2(F, C, -6, -25 + b, p.ph, { ...o, spread: 3 }, 1); F.box(-18, -32 + b, 21, 9, METAL, { v: 0.42 });
    F.poly([[-24, -52 + b], [-12, -60 + b], [4, -57 + b], [11, -46 + b], [5, -30 + b], [-18, -30 + b]], C.A, { b: 5, v: 0.5 }); F.seam(-10, -56 + b, -9, -32 + b, C.A); head(F, C, 2, -61 + b, 0.72);
    const x = 15 + (p.sw === 1 ? -7 : p.sw === 2 ? 9 : 0);
    F.limb(-4, -46 + b, x + 6, -52 + b, 8, 6, METAL); F.limb(-2, -37 + b, x + 6, -28 + b, 8, 6, METAL); F.limb(-2, -48 + b, x + 6, -55 + b, 2, 2, BRASS);
    if (p.st < 2) {
      F.poly([[x + 1, -78 + b], [x + 15, -88 + b], ...(p.st ? [[x + 20, -86 + b], [x + 18, -75 + b], [x + 28, -73 + b], [x + 27, -62 + b], [x + 38, -57 + b]] : [[x + 32, -82 + b], [x + 38, -66 + b]]), [x + 38, -22 + b], [x + 30, -5 + b], [x + 14, -2 + b], [x + 1, -12 + b]], METAL, { b: 4, v: 0.5 });
      F.poly([[x + 6, -74 + b], [x + 13, -80 + b], ...(p.st ? [[x + 13, -71 + b], [x + 22, -68 + b], [x + 22, -58 + b], [x + 32, -52 + b]] : [[x + 16, -81 + b], [x + 28, -77 + b], [x + 32, -64 + b]]), [x + 32, -24 + b], [x + 26, -11 + b], [x + 15, -8 + b], [x + 6, -15 + b]], C.A, { b: 5, v: 0.6 });
      if (!p.st) { F.px(x + 11, -69 + b, 15, 4, INK); F.px(x + 13, -68 + b, 11, 2, C.E[0]); F.px(x + 20, -68 + b, 4, 1, C.E[1]); }
      F.eclipse(x + 19, -43 + b, 9, C.E); F.seam(x + 7, -28 + b, x + 31, -28 + b, C.A); for (const q of [-58, -24, -16]) for (const e of [8, 28]) F.px(x + e, q + b, 2, 2, BRASS[4]);
      F.px(x + 2, -60 + b, 3, 12, BRASS[3]); F.px(x + 2, -34 + b, 3, 12, BRASS[3]); // hinges
      if (p.st) { let cx = x + 24, cy = -60; for (const [dx, dy] of [[-6, 6], [4, 6], [-7, 7], [3, 9], [-6, 7], [5, 9], [-5, 6]]) { F.limb(cx, cy + b, cx + dx, cy + dy + b, 2, 1, DARK, 0.1); F.px(cx, cy + b, 1, 2, C.E[0]); cx += dx; cy += dy; } }
    } else { F.poly([[x + 2, -36 + b], [x + 8, -30 + b], [x + 13, -39 + b], [x + 20, -26 + b], [x + 28, -31 + b], [x + 29, -12 + b], [x + 15, -4 + b], [x + 2, -12 + b]], C.A, { b: 4, v: 0.45 }); for (const e of [3, 13, 23]) F.px(x + e, -30 + b, 2, 2, C.E[0]); } } },
  montir: { w: 124, h: 92, ox: 56, oy: 86, n: 4, top: 74, draw(F, C, p) { // field welder: two green bottles, a crane arm with the torch
    const b = p.bob; tracks(F, C, -34, 26, 15, p.ph * 4, 4);
    F.poly([[-36, -14 + b], [-33, -27 + b], [16, -29 + b], [30, -20 + b], [27, -11 + b], [-34, -10 + b]], C.A, { b: 5, v: 0.52 }); F.seam(-14, -26 + b, -14, -12 + b, C.A); F.box(-11, -24 + b, 18, 9, METAL, { b: 2, v: 0.4 }); for (let i = 0; i < 3; i++) F.px(-9 + i * 5, -22 + b, 3, 5, i === 1 ? BRASS[4] : DARK[1]); // open tool drawer
    for (const x of [-31, -21]) { F.limb(x, -30 + b, x, -50 + b, 9, 9, MEND, 0.5); F.box(x - 3, -59 + b, 6, 5, BRASS, { b: 1 }); F.px(x - 4, -42 + b, 8, 2, INK); F.px(x + 1, -51 + b, 2, 6, MEND[4]); }
    F.poly([[4, -28 + b], [6, -44 + b], [20, -46 + b], [28, -34 + b], [26, -26 + b]], C.A, { b: 4, v: 0.6 }); F.poly([[12, -42 + b], [20, -42 + b], [25, -34 + b], [12, -33 + b]], DARK, { b: 1, v: 0.25 }); F.px(14, -39 + b, 8, 2, C.E[0]); F.px(19, -39 + b, 2, 1, C.E[1]);
    F.joint(-8, -32 + b, 6); F.limb(-8, -34 + b, -14, -66 + b, 8, 6, METAL); F.limb(-10, -36 + b, -16, -64 + b, 2, 2, BRASS); F.joint(-14, -67 + b, 5); F.limb(-14, -68 + b, 22, -74 + b, 6, 5, C.A, 0.56); F.joint(22, -74 + b, 4); F.limb(22, -73 + b, 35, -61 + b, 5, 3, METAL, 0.6);
    F.limb(-26, -56 + b, -4, -61 + b, 2, 2, MEND, 0.4); F.limb(-4, -61 + b, 22, -68 + b, 2, 2, MEND, 0.4); F.ball(37, -59 + b, 4, MEND, 0.75); F.px(37, -60 + b, 2, 2, MEND[4]); } },
  bola: { w: 64, h: 62, ox: 32, oy: 56, n: 8, top: 50, draw(F, C, p) { // a sea mine on dry land
    const y = -22, a = p.still ? 0.2 : p.ph * Math.PI * 2, at = (q, r) => [Math.cos(a + q) * r, y + Math.sin(a + q) * r];
    if (p.still) for (const s of [-1, 1]) F.poly([[s * 7, -8], [s * 13, -8], [s * 17, 0], [s * 9, 0]], METAL, { b: 2 });
    for (let i = 0; i < 8; i++) { const q = i * 0.785, [x0, y0] = at(q, 15), [x1, y1] = at(q, 25); F.limb(x0, y0, x1, y1, 6, 3, BRASS, 0.55); F.px(x1 - 1, y1 - 1, 2, 2, p.st ? C.E[1] : BRASS[5]); }
    F.ball(0, y, 18, C.A, 0.5); for (let i = 0; i < 24; i++) { const [x, yy] = at(i * 0.262, 13); F.px(x, yy, 2, 2, i % 3 ? C.A[0] : BRASS[4]); }
    F.ball(0, y, 9, DARK, 0.35); const [ex, ey] = at(-0.6, 3); F.eclipse(Math.round(ex), Math.round(ey), p.st ? 8 : 6, C.E); if (p.st) { F.ball(0, y, 6, [C.E[0], C.E[1], hx('#ffffff')], 0.7); } } },
  pengacau: { w: 128, h: 122, ox: 58, oy: 116, n: 8, top: 104, draw(F, C, p) { // a thin walker under a cracked dish
    const b = p.bob, o = { still: p.still, w: 5, l: 24, foot: 11, stride: 8, gap: 7 }; legs2(F, C, -4, -45 + b, p.ph, { ...o, spread: -9 });
    for (const [x, l] of [[-24, 34], [-17, 26], [-10, 18]]) { F.limb(x, -62 + b, x - 4, -62 - l + b, 3, 2, METAL); F.box(x - 7, -66 - l + b, 6, 5, HEX, { b: 1, v: 0.7 }); }
    legs2(F, C, 2, -45 + b, p.ph, { ...o, spread: 7 }, 1);
    F.poly([[-26, -62 + b], [-14, -68 + b], [10, -66 + b], [16, -54 + b], [6, -42 + b], [-16, -42 + b]], C.A, { b: 5, v: 0.52 }); F.vent(-22, -58 + b, 9, 4, HEX[3]); F.seam(-9, -65 + b, -8, -44 + b, C.A); F.poly([[1, -61 + b], [12, -60 + b], [13, -53 + b], [2, -52 + b]], DARK, { b: 1, v: 0.2 }); F.px(5, -58 + b, 7, 2, C.E[0]); F.px(10, -58 + b, 2, 1, C.E[1]);
    F.limb(2, -66 + b, 14, -78 + b, 6, 5, METAL); const X = 22, Y = -84 + b; // the dish looks up and forward
    F.poly([[X - 20, Y - 10], [X - 8, Y - 22], [X + 24, Y + 8], [X + 16, Y + 18], [X, Y + 16], [X - 14, Y + 4]], C.A, { b: 4, v: 0.48 }); F.poly([[X - 14, Y - 13], [X - 7, Y - 19], [X + 21, Y + 7], [X + 15, Y + 13], [X + 2, Y + 7], [X - 10, Y - 5]], HEX, { b: 6, v: 0.32 }); F.seam(X - 6, Y - 12, X + 12, Y + 5, HEX);
    F.limb(X + 4, Y - 1, X + 19, Y - 15, 3, 2, METAL); F.ball(X + 20, Y - 16, 4 + (p.an & 1), HEX, 0.85); F.px(X + 20, Y - 18, 2, 2, HEX[4]); } },
  sarang: { w: 152, h: 122, ox: 74, oy: 116, n: 4, top: 104, draw(F, C, p) { // a crawling hive of launch tubes
    const b = p.bob; tracks(F, C, -46, 40, 18, p.ph * 4, 6); F.poly([[-50, -17 + b], [-44, -31 + b], [36, -31 + b], [46, -18 + b], [40, -11 + b], [-46, -11 + b]], C.A, { b: 5 }); for (const x of [-28, -6, 16]) F.seam(x, -29 + b, x, -13 + b, C.A);
    for (const x of [-34, -27]) { F.limb(x, -62 + b, x - 6, -92 + b, 7, 6, DARK, 0.5); F.px(x - 9, -96 + b, 5, 2, C.E[0]); }
    F.poly([[-36, -30 + b], [-42, -52 + b], [-32, -80 + b], [-10, -98 + b], [12, -98 + b], [32, -80 + b], [40, -52 + b], [32, -30 + b]], C.A, { b: 12, v: 0.52 });
    for (const y of [-46, -64, -81]) { const w = y === -46 ? 38 : y === -64 ? 36 : 27; F.limb(-w, y + b, w - 2, y + b, 3, 3, BRASS, 0.5); }
    const cell = (x, y, on) => { F.poly([[x - 7, y], [x - 4, y - 6], [x + 4, y - 6], [x + 7, y], [x + 4, y + 6], [x - 4, y + 6]], BRASS, { b: 1.5, v: 0.55 }); F.poly([[x - 5, y], [x - 3, y - 4], [x + 3, y - 4], [x + 5, y], [x + 3, y + 4], [x - 3, y + 4]], DARK, { b: 1, v: 0.1 }); if (on) { F.px(x - 2, y - 1, 5, 3, C.E[0]); F.px(x, y - 1, 2, 1, C.E[1]); } };
    [[-24, -38], [-7, -38], [10, -38], [26, -38], [-28, -55], [-11, -55], [6, -55], [23, -55], [-18, -73], [-1, -73], [16, -73], [-6, -89], [8, -89]].forEach(([x, y], i) => cell(x, y + b, (i * 5 + p.an) % 4 < 2));
    F.poly([[24, -48 + b], [50, -44 + b], [46, -39 + b], [28, -40 + b]], METAL, { b: 2, v: 0.55 }); F.poly([[-4, -99 + b], [6, -99 + b], [1, -112 + b]], BRASS, { b: 2, v: 0.6 }); } },
  bor: { w: 146, h: 78, ox: 58, oy: 72, n: 4, top: 60, draw(F, C, p) { // the drill is half of the machine
    const b = p.bob, f = p.pi >= 0 ? p.pi : p.an; tracks(F, C, -42, 24, 17, p.ph * 4, 5);
    F.poly([[-46, -16 + b], [-42, -34 + b], [-26, -44 + b], [12, -44 + b], [26, -34 + b], [26, -11 + b], [-44, -11 + b]], C.A, { b: 6, v: 0.5 }); F.seam(-28, -42 + b, -26, -13 + b, C.A); F.seam(2, -42 + b, 4, -13 + b, C.A); F.vent(-42, -29 + b, 11, 5, C.E[0]);
    F.poly([[-18, -43 + b], [-14, -54 + b], [2, -55 + b], [10, -44 + b]], C.A, { b: 4, v: 0.62 }); F.px(-9, -50 + b, 14, 4, INK); F.px(-4, -49 + b, 8, 2, C.E[0]); F.px(1, -49 + b, 3, 1, C.E[1]); F.eclipse(-9, -26 + b, 5, C.E);
    for (const [x, l] of [[-36, 14], [-30, 10]]) { F.limb(x, -38 + b, x - 4, -42 - l + b, 6, 5, DARK, 0.5); F.px(x - 7, -45 - l + b, 5, 2, C.E[0]); }
    F.box(20, -40 + b, 12, 32, METAL, { b: 4, v: 0.5 }); F.poly([[30, -44 + b], [40, -42 + b], [82, -22 + b], [40, -3 + b], [30, -2 + b]], METAL, { b: 9, v: 0.55 });
    for (let i = 0; i < 5; i++) { const q = (i + f / 4) / 5, x = 34 + q * 42, h = 19 * (1 - q) + 1; F.limb(x + 4, -23 - h + b, x - 3, -22 + h + b, 3, 3, i % 2 ? BRASS : DARK, 0.5); } F.px(79, -23 + b, 5, 2, METAL[6]); } },
  gundukan: { w: 112, h: 48, ox: 56, oy: 38, n: 4, top: 26, draw(F, C, p) { // BOR TANAH while it digs
    const S = C.S, f = p.an; F.poly([[-46, 2], [-34, -5], [-22, -8], [-8, -17 - (f & 1)], [10, -19 + (f & 1)], [24, -10], [38, -4], [46, 2]], S, { b: 6, v: 0.5 });
    F.poly([[-2, -14], [12, -30], [22, -10]], METAL, { b: 4, v: 0.55 }); for (let i = 0; i < 3; i++) { const q = (i + f / 4) / 3; F.limb(1 + q * 9, -13 - q * 12, 20 - q * 7, -11 - q * 13, 2, 2, BRASS, 0.55); }
    F.poly([[-12, 1], [-6, -12], [6, -9], [14, -13], [26, 1]], S, { b: 4, v: 0.6 }); for (let i = 0; i < 9; i++) { const x = -40 + ((i * 29 + f * 7) % 80), y = -6 - ((i * 13 + f * 5) % 18); F.box(x, y, 3 + (i % 3), 3 + (i & 1), S, { b: 1, v: 0.55 }); } } },
  tawon: { w: 52, h: 40, ox: 26, oy: 24, n: 4, top: 18, draw(F, C, p) { // what comes out of a hive
    const b = p.bob, w = p.an & 1; F.poly([[-2, -6 + b], [-9, (w ? -17 : -11) + b], [-16, (w ? -16 : -8) + b], [-7, -5 + b]], METAL, { b: 1, v: 0.75 }); F.poly([[3, -6 + b], [0, (w ? -19 : -12) + b], [-8, (w ? -19 : -13) + b], [-3, -5 + b]], METAL, { b: 1, v: 0.9 });
    F.ball(-10, 0 + b, 6, C.A, 0.5); F.px(-12, -5 + b, 2, 10, INK); F.px(-8, -5 + b, 2, 10, BRASS[4]); F.poly([[-15, -2 + b], [-15, 3 + b], [-22, 4 + b]], BRASS, { b: 1, v: 0.6 }); F.ball(1, -2 + b, 5, DARK, 0.5); F.ball(9, -1 + b, 6, C.A, 0.6); F.px(10, -4 + b, 5, 3, C.E[0]); F.px(13, -4 + b, 2, 1, C.E[1]); F.limb(8, 5 + b, 15, 7 + b, 2, 2, METAL, 0.6); } },
};

const HOVERS = new Set(['hover', 'gunboat', 'frigate', 'jet', 'heli', 'drone', 'scav', 'tawon']), LIVE = new Set(['boss', 'gen', 'pengacau', 'sarang', 'bor', 'gundukan']); // LIVE: something on it moves while it stands
const cache = new Map();
function bake(k, biome, p) {
  const key = `${k}|${biome}|${p.pi}|${p.rec}|${p.sw}|${p.an}|${p.bob}|${p.st}`; let c = cache.get(key); if (c) return c;
  if (cache.size > 420) cache.delete(cache.keys().next().value);
  const K = KIND[k], F = forge(K.w, K.h, K.ox, K.oy);
  F.paint = ARMOR[biome] || ARMOR.concrete;
  K.draw(F, { A: ARMOR[biome] || ARMOR.concrete, E: (EYE[biome] || EYE.concrete).map(hx), S: SOIL[biome] || SOIL.other }, p);
  c = F.canvas(); cache.set(key, c); return c;
}
const white = new WeakMap();
function flashOf(c) { let w = white.get(c); if (w) return w; w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, w.width, w.height); white.set(c, w); return w; }

export const foeTop = (k) => (KIND[k] || KIND.trooper).top;
// u: the unit; biome picks the corps colours; ground = y of the shadow
export function drawFoe(pg, u, k, biome, x, y, ground) {
  const K = KIND[k] || KIND.trooper; if (!KIND[k]) k = 'trooper';
  const t = u.t || 0, hov = HOVERS.has(k), walk = !hov && u.state === 'walk', an = (LIVE.has(k) || hov) ? Math.floor(t * (hov ? 16 : 6)) & 3 : 0;
  const pi = walk ? Math.floor(t * (k === 'boss' ? 7 : k === 'mini' ? 8 : 10)) % K.n : -1;
  const bob = hov ? Math.round(Math.sin(t * 3)) : walk ? (K.n === 8 ? (pi % 4 < 2 ? 0 : -1) : pi & 1 ? -1 : 0) : Math.sin(t * 2.2) > 0.2 ? 0 : 1;
  const sw = u.swing || 0, p = { pi, ph: walk ? pi / K.n : 0.25, still: !walk, bob, an, rec: Math.min(2, Math.round((u.recoil || 0) * 2.4)), sw: sw > 0.5 ? 1 : sw > 0.08 ? 2 : 0, st: u.st || 0 };
  if (K.n === 4 && !walk) p.ph = 0;
  const c = bake(k, biome, p), sh = Math.round(K.w * 0.3);
  pg.fillStyle = 'rgba(0,0,0,0.42)'; for (let i = -3; i <= 3; i++) { const w = Math.round(sh * Math.sqrt(1 - (i * i) / 12)); pg.fillRect(x - w, ground + 1 + i, w * 2, 1); }
  const f = u.dir < 0;
  pg.save(); pg.translate(x, y); if (f) pg.scale(-1, 1);
  pg.drawImage(c, -K.ox, -K.oy);
  if ((u.flash || 0) > 0.12) { pg.globalAlpha *= Math.min(0.85, u.flash); pg.drawImage(flashOf(c), -K.ox, -K.oy); }
  pg.restore();
}
