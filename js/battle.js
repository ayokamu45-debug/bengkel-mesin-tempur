// Top-down pixel battlefield: environment per biome/mission type, mecha + enemy sprites,
// projectiles, explosions and floating damage numbers. Purely visual; rules live in combat.js.
import { drawText, measure } from './pixfont.js';
import { hash } from './data.js';
import { step, DT } from './combat.js';
import { ROLES, skillCost, canStand } from './rules.js';

export const W = 180, H = 240;
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 2 ** 32; };
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

export const BIOME = {
  concrete: { base: '#3a424a', tile: '#343b43', dark: '#262c32', speck: '#4a535c', line: '#e2ad2b', light: '#45e3ff' },
  ruins: { base: '#4a4038', tile: '#423830', dark: '#2e2722', speck: '#5e5246', line: '#8a6a4a', light: '#ff8a3a' },
  snow: { base: '#b9c7d2', tile: '#adbcc8', dark: '#93a4b2', speck: '#d8e2ea', line: '#5d7a90', light: '#9ff0ff' },
};

// ---- environment (static, cached per mission) -----------------------------------------
export function drawEnvironment(ctx, m, { w = W, h = H } = {}) {
  const B = BIOME[m.biome] || BIOME.concrete;
  const r = rnd(hash(m.id) + 7);
  ctx.fillStyle = B.base;
  ctx.fillRect(0, 0, w, h);
  // floor tiles / slabs
  for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? -6 : 0; x < w; x += 12) {
    ctx.fillStyle = r() < 0.5 ? B.tile : B.base;
    ctx.fillRect(x + 1, y + 1, 11, 11);
  }
  for (let i = 0; i < 260; i++) { ctx.fillStyle = r() < 0.5 ? B.speck : B.dark; ctx.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1); }
  // cracks
  ctx.fillStyle = B.dark;
  for (let i = 0; i < 7; i++) { let x = r() * w, y = r() * h; for (let k = 0; k < 14; k++) { ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1); x += r() * 2 - 0.5; y += r() * 2 - 1; } }

  if (m.biome === 'concrete') {
    // road with hazard stripes down the middle, walls left/right
    ctx.fillStyle = '#262c32'; ctx.fillRect(52, 0, 76, h);
    for (let y = 4; y < h; y += 14) { ctx.fillStyle = B.line; ctx.fillRect(89, y, 2, 7); }
    for (let y = 0; y < h; y += 8) { ctx.fillStyle = (y / 8) % 2 ? '#e2ad2b' : '#1b1f23'; ctx.fillRect(50, y, 2, 8); ctx.fillRect(128, y, 2, 8); }
    wall(ctx, 0, 0, 10, h, '#1c2228', '#2c343c');
    wall(ctx, w - 10, 0, 10, h, '#1c2228', '#2c343c');
  }
  if (m.biome === 'ruins') {
    for (let i = 0; i < 6; i++) wall(ctx, Math.floor(r() * (w - 30)), Math.floor(r() * h), 10 + Math.floor(r() * 22), 6 + Math.floor(r() * 10), '#241e19', '#4d4239');
    for (let i = 0; i < 40; i++) { ctx.fillStyle = r() < 0.5 ? '#5a4c40' : '#211b17'; ctx.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2 + Math.floor(r() * 3), 2); }
  }
  if (m.biome === 'snow') {
    // tank tracks and pine trees at the edges
    for (let y = 0; y < h; y += 3) { ctx.fillStyle = '#a2b2bf'; ctx.fillRect(70 + Math.round(Math.sin(y / 20) * 6), y, 3, 2); ctx.fillRect(104 + Math.round(Math.sin(y / 20) * 6), y, 3, 2); }
    for (let i = 0; i < 9; i++) { const side = i % 2; pine(ctx, side ? w - 12 - Math.floor(r() * 16) : 4 + Math.floor(r() * 16), 10 + Math.floor(r() * (h - 20))); }
  }
  // mission-type props (story flavour)
  const t = m.type;
  if (t === 'BERTAHAN') for (let x = 30; x < w - 30; x += 10) sandbag(ctx, x, 158);
  if (t === 'SERBU') for (let i = 0; i < 5; i++) { crater(ctx, 20 + Math.floor(r() * (w - 40)), 30 + Math.floor(r() * 140)); }
  if (t === 'SERBU') for (let i = 0; i < 4; i++) hedgehog(ctx, 14 + i * 46 + Math.floor(r() * 8), 130 + Math.floor(r() * 12));
  if (t === 'INTAI') for (let i = 0; i < 5; i++) crate(ctx, 12 + Math.floor(r() * (w - 30)), 18 + Math.floor(r() * 120));
  if (t === 'SABOTASE') { pipe(ctx, 0, 34, w); pipe(ctx, 0, 112, w); for (let x = 20; x < w; x += 50) pylon(ctx, x, 20); }
  return B;
}
function wall(c, x, y, w, h, dark, top) { c.fillStyle = '#00000055'; c.fillRect(x + 2, y + 2, w, h); c.fillStyle = dark; c.fillRect(x, y, w, h); c.fillStyle = top; c.fillRect(x, y, w, 2); c.fillRect(x, y, 1, h); }
function pine(c, x, y) { c.fillStyle = '#0006'; c.fillRect(x - 3, y + 2, 10, 8); for (const [r, col] of [[6, '#2d4a3a'], [4, '#3d6450'], [2, '#e9f1f6']]) { c.fillStyle = col; c.fillRect(x - r + 3, y - r + 4, r * 2, r * 2); } }
function sandbag(c, x, y) { c.fillStyle = '#00000066'; c.fillRect(x + 1, y + 2, 9, 6); c.fillStyle = '#8a7a56'; c.fillRect(x, y, 9, 5); c.fillStyle = '#a8966a'; c.fillRect(x + 1, y, 7, 2); }
function crater(c, x, y) { c.fillStyle = '#00000044'; c.fillRect(x - 6, y - 4, 13, 9); c.fillStyle = '#00000066'; c.fillRect(x - 4, y - 2, 9, 5); c.fillStyle = '#ffffff10'; c.fillRect(x - 6, y - 4, 13, 1); }
function hedgehog(c, x, y) { c.fillStyle = '#15191d'; for (let i = 0; i < 7; i++) { c.fillRect(x + i, y + i, 2, 1); c.fillRect(x + 6 - i, y + i, 2, 1); } }
function crate(c, x, y) { c.fillStyle = '#0006'; c.fillRect(x + 2, y + 2, 10, 10); c.fillStyle = '#6b5232'; c.fillRect(x, y, 10, 10); c.fillStyle = '#8a6a40'; c.fillRect(x + 1, y + 1, 8, 2); c.fillRect(x + 4, y, 2, 10); }
function pipe(c, x, y, w) { c.fillStyle = '#0005'; c.fillRect(x, y + 3, w, 3); c.fillStyle = '#4f5a63'; c.fillRect(x, y, w, 4); c.fillStyle = '#7c8a96'; c.fillRect(x, y, w, 1); for (let i = x + 8; i < w; i += 24) { c.fillStyle = '#2b3238'; c.fillRect(i, y - 1, 3, 6); } }
function pylon(c, x, y) { c.fillStyle = '#0005'; c.fillRect(x - 3, y + 2, 9, 9); c.fillStyle = '#3a434b'; c.fillRect(x - 4, y - 4, 9, 9); c.fillStyle = '#ffd34a'; c.fillRect(x, y - 1, 1, 3); }

// Light pools drawn on top of everything (fires, lamps). Stepped rings for the pixel look.
function lights(ctx, m, B, t) {
  ctx.fillStyle = '#05080b';
  ctx.globalAlpha = m.biome === 'snow' ? 0.12 : 0.22;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
  const r = rnd(hash(m.id) + 3);
  const spots = [[20 + r() * 40, 20 + r() * 60, B.light], [W - 20 - r() * 40, 60 + r() * 60, m.biome === 'snow' ? '#ffd34a' : '#ff5a2a'], [W / 2, H - 30, '#45e3ff']];
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, col] of spots) {
    const flick = 1 + Math.sin(t / 120 + x) * 0.06;
    for (const [rad, a] of [[30, 0.05], [20, 0.06], [11, 0.08]]) { ctx.globalAlpha = a; ctx.fillStyle = col; disc(ctx, x, y, rad * flick); }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  // fires flicker in ruins
  if (m.biome === 'ruins') { const [x, y] = spots[1]; for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#ffd34a' : '#ff6a2a'; ctx.fillRect(Math.floor(x - 3 + ((t / 70 + i * 3) % 6)), Math.floor(y - (i * 1.3 + (t / 50) % 3)), 2, 2); } }
}
export function disc(c, cx, cy, r) { for (let y = -r; y <= r; y += 1) { const w = Math.floor(Math.sqrt(r * r - y * y)); c.fillRect(Math.floor(cx - w), Math.floor(cy + y), w * 2, 1); } }

// ---- sprites ----------------------------------------------------------------------------
// Top-down player machines facing up. `look` = lookOf(by): class, locomotion, hull, both arms.
export const lookOf = (by = {}) => ({ paint: by.cat?.color, cls: by.kelas?.key || 'MECHA', legs: by.rangka?.kind, body: by.lambung?.kind, l: by.kiri?.kind, r: by.kanan?.kind });
const R = (c, x, y, w, h) => c.fillRect(Math.round(x), Math.round(y), w, h);
export function drawMech(c, x, y, look = {}, { flash = false, dir = -1, t = 0 } = {}) {
  const paint = flash ? '#ffffff' : look.paint || '#7d858c';
  const dk = flash ? '#ffffff' : shade(paint, 0.6);
  const hi = flash ? '#ffffff' : shade(paint, 1.35);
  const ink = flash ? '#fff' : '#20262c';
  const P = { paint, dk, hi, ink, flash, t };
  const cls = look.cls || 'MECHA';
  if (cls === 'LANDSHIP') return landship(c, x, y, look, P);
  if (cls === 'HOVERCRAFT') return hovercraft(c, x, y, look, P);
  if (cls === 'AIRCRAFT') return aircraft(c, x, y, look, P);
  if (cls === 'WARSHIP') return warship(c, x, y, look, P);
  if (cls === 'CARRIER') return carrier(c, x, y, look, P);
  const legs = look.legs || 'biped';
  c.fillStyle = '#00000066'; c.fillRect(x - 7, y - 3, 15, 11);
  c.fillStyle = ink;
  if (legs === 'spider') { for (let i = 0; i < 3; i++) { c.fillRect(x - 10, y - 5 + i * 5, 5, 1); c.fillRect(x + 6, y - 5 + i * 5, 5, 1); c.fillRect(x - 11, y - 5 + i * 5, 1, 3); c.fillRect(x + 11, y - 5 + i * 5, 1, 3); } }
  else if (legs === 'quad') { for (const [dx, dy] of [[-9, -7], [7, -7], [-9, 5], [7, 5]]) c.fillRect(x + dx, y + dy, 3, 3); }
  else if (legs === 'mono') { c.fillRect(x - 1, y + 5, 3, 4); }
  else if (legs === 'digi') { c.fillRect(x - 6, y + 2, 3, 4); c.fillRect(x + 4, y + 2, 3, 4); c.fillRect(x - 7, y + 6, 3, 2); c.fillRect(x + 5, y + 6, 3, 2); }
  else { c.fillRect(x - 6, y + 3 + (dir > 0 ? 0 : 1), 4, 5); c.fillRect(x + 3, y + 3, 4, 5); }
  // arms
  c.fillStyle = dk; c.fillRect(x - 8, y - 3, 3, 7); c.fillRect(x + 6, y - 3, 3, 7);
  // body
  c.fillStyle = dk; c.fillRect(x - 5, y - 5, 11, 10);
  c.fillStyle = paint; c.fillRect(x - 4, y - 5, 9, 8);
  c.fillStyle = hi; c.fillRect(x - 4, y - 5, 9, 1);
  c.fillStyle = dk; c.fillRect(x - 2, y - 3, 5, 4);
  c.fillStyle = flash ? '#fff' : '#45e3ff'; c.fillRect(x - 1, y + 1, 3, 1);
  arm(c, look.l, x - 7, y - 3, -1, P);
  arm(c, look.r, x + 7, y - 3, 1, P);
}
function landship(c, x, y, look, P) {
  c.fillStyle = '#00000066'; R(c, x - 9, y - 9, 20, 23);
  c.fillStyle = P.ink;
  if (look.legs === 'siege' || look.legs === 'half') { for (let i = 0; i < 4; i++) { R(c, x - 11, y - 8 + i * 5, 3, 4); R(c, x + 9, y - 8 + i * 5, 3, 4); } }
  else if (look.legs === 'crawl4') { for (const [dx, dy] of [[-12, -10], [9, -10], [-12, 3], [9, 3]]) { R(c, x + dx, y + dy, 4, 8); } }
  else { R(c, x - 11, y - 10, 4, 21); R(c, x + 8, y - 10, 4, 21); c.fillStyle = '#3a434b'; for (let i = -9; i < 11; i += 3) { R(c, x - 11, y + i, 4, 1); R(c, x + 8, y + i, 4, 1); } }
  c.fillStyle = P.dk; R(c, x - 8, y - 10, 17, 21);
  c.fillStyle = P.paint; R(c, x - 7, y - 9, 15, 18);
  c.fillStyle = P.hi; R(c, x - 7, y - 9, 15, 1);
  if (look.body === 'fortress') { c.fillStyle = P.dk; for (const [dx, dy] of [[-7, -9], [6, -9], [-7, 6], [6, 6]]) R(c, x + dx, y + dy, 3, 3); }
  if (look.body === 'wedgeh') { c.fillStyle = P.dk; R(c, x - 5, y - 12, 11, 2); }
  c.fillStyle = P.dk; R(c, x - 3, y - 3, 7, 7);
  c.fillStyle = P.flash ? '#fff' : '#45e3ff'; R(c, x - 2, y - 9, 5, 1);
  arm(c, look.l, x - 9, y - 5, -1, P);
  arm(c, look.r, x + 9, y - 5, 1, P);
}
function hovercraft(c, x, y, look, P) {
  const glowC = P.flash ? '#fff' : Math.floor(P.t / 150) % 2 ? '#45e3ff' : '#9ff0ff';
  c.fillStyle = '#00000044'; disc(c, x + 1, y + 4, 9);
  c.fillStyle = look.legs === 'skirt' ? '#15191d' : glowC + '55'; disc(c, x, y + 1, 10);
  c.fillStyle = P.dk; disc(c, x, y, 8);
  c.fillStyle = P.paint; disc(c, x, y - 1, 7);
  if (look.body === 'ringh') { c.fillStyle = P.dk; disc(c, x, y - 1, 4); c.fillStyle = P.paint; disc(c, x, y - 1, 2); }
  else { c.fillStyle = P.hi; disc(c, x, y - 2, 3); c.fillStyle = P.flash ? '#fff' : '#45e3ff'; R(c, x - 1, y - 3, 3, 1); }
  if (look.legs === 'fans') { c.fillStyle = P.ink; for (const [dx, dy] of [[-8, -7], [6, -7], [-8, 5], [6, 5]]) R(c, x + dx, y + dy, 3, 3); }
  if (look.legs === 'ring' || look.legs === 'disc') { c.fillStyle = glowC; for (let i = 0; i < 8; i++) { const a = i * 0.785 + P.t / 400; R(c, x + Math.cos(a) * 10, y + Math.sin(a) * 10, 1, 1); } }
  arm(c, look.l, x - 9, y - 2, -1, P);
  arm(c, look.r, x + 9, y - 2, 1, P);
}
function aircraft(c, x, y, look, P) {
  // shadow on the ground far below: it flies
  c.fillStyle = '#00000040'; R(c, x - 8, y + 9, 17, 3); R(c, x - 2, y + 6, 5, 8);
  const lift = -4;
  const yy = y + lift;
  const body = look.body || 'fighter';
  c.fillStyle = P.dk;
  if (body === 'bomber') { for (let i = 0; i < 7; i++) R(c, x - 12 + i, yy + 2 - i, 25 - i * 2, 2); }
  else if (body === 'gunship') { R(c, x - 9, yy - 1, 19, 3); }
  else { for (let i = 0; i < 6; i++) R(c, x - 2 - i * 2, yy + i, 5 + i * 4, 1); }
  c.fillStyle = P.paint;
  R(c, x - 2, yy - 10, 5, body === 'gunship' ? 15 : 18);
  if (body === 'gunship') R(c, x - 3, yy - 6, 7, 9);
  c.fillStyle = P.hi; R(c, x - 1, yy - 10, 3, 1);
  c.fillStyle = P.flash ? '#fff' : '#9ff0ff'; R(c, x - 1, yy - 7, 3, 3);
  c.fillStyle = P.dk; R(c, x - 4, yy + 6, 9, 2);
  if (look.legs === 'rotor' || look.legs === 'vtol') {
    const a = P.t / 40;
    c.fillStyle = '#c9d3d8';
    const r0 = look.legs === 'rotor' ? 11 : 6;
    const cxs = look.legs === 'rotor' ? [x] : [x - 11, x + 11];
    for (const cx of cxs) for (let k = 0; k < 2; k++) { const aa = a + k * 1.57; for (let i = -r0; i <= r0; i += 2) R(c, cx + Math.cos(aa) * i, yy - 2 + Math.sin(aa) * i * 0.6, 1, 1); }
  } else { c.fillStyle = P.flash ? '#fff' : Math.floor(P.t / 60) % 2 ? '#ffb36b' : '#ffd34a'; R(c, x - 1, yy + 8, 3, 2); }
  arm(c, look.l, x - 7, yy - 1, -1, P);
  arm(c, look.r, x + 7, yy - 1, 1, P);
}
function warship(c, x, y, look, P) {
  // wake
  c.fillStyle = '#ffffff55'; for (let i = 0; i < 4; i++) { const k = (P.t / 90 + i * 3) % 12; R(c, x - 3 - k / 2, y + 11 + k, 1, 1); R(c, x + 3 + k / 2, y + 11 + k, 1, 1); }
  const wide = look.body === 'dread' ? 6 : 5;
  c.fillStyle = P.dk;
  for (let j = -13; j <= 11; j++) { const w = j < -6 ? Math.max(1, wide + Math.round((j + 6) * 0.7)) : wide; R(c, x - w, y + j, w * 2 + 1, 1); }
  c.fillStyle = P.paint;
  for (let j = -12; j <= 10; j++) { const w = (j < -6 ? Math.max(0, wide - 1 + Math.round((j + 6) * 0.7)) : wide - 1); R(c, x - w, y + j, w * 2 + 1, 1); }
  if (look.body === 'cata') { c.fillStyle = '#1f6a8a'; R(c, x, y - 4, 1, 14); }
  c.fillStyle = P.hi; R(c, x - 2, y - 2, 5, 6);
  c.fillStyle = P.dk; R(c, x - 1, y + 5, 3, 3);
  c.fillStyle = P.flash ? '#fff' : '#45e3ff'; R(c, x - 1, y - 1, 3, 1);
  arm(c, look.l, x - wide - 1, y + 1, -1, P);
  arm(c, look.r, x + wide + 1, y + 1, 1, P);
}
function carrier(c, x, y, look, P) {
  const air = look.legs === 'airc' || look.legs === 'hoverc';
  if (air) { c.fillStyle = '#00000040'; R(c, x - 8, y + 2, 18, 16); }
  else { c.fillStyle = '#00000066'; R(c, x - 8, y - 9, 19, 24); }
  const yy = y + (look.legs === 'airc' ? -3 : 0);
  if (look.body === 'mother') {
    c.fillStyle = P.dk; disc(c, x, yy, 11); c.fillStyle = P.paint; disc(c, x, yy - 1, 10);
    c.fillStyle = '#ffd34a'; for (let i = 0; i < 6; i++) { const a = i * 1.047; R(c, x + Math.cos(a) * 9, yy - 1 + Math.sin(a) * 9, 2, 2); }
    c.fillStyle = P.hi; disc(c, x, yy - 1, 3);
  } else {
    c.fillStyle = P.dk; R(c, x - 8, yy - 12, 17, 24);
    c.fillStyle = P.paint; R(c, x - 7, yy - 12, 15, 23);
    c.fillStyle = '#2b3238'; R(c, x - 4, yy - 12, 7, 23);
    c.fillStyle = '#e6edf2'; for (let i = 0; i < 5; i++) R(c, x - 1 + 0, yy - 11 + i * 5, 1, 2);
    c.fillStyle = P.dk; R(c, x + 4, yy - 3, 3, 7);
    if (look.body === 'hive') { c.fillStyle = '#ffd34a'; for (let i = 0; i < 3; i++) { R(c, x - 8, yy - 8 + i * 7, 1, 3); R(c, x + 8, yy - 8 + i * 7, 1, 3); } }
  }
  c.fillStyle = P.flash ? '#fff' : '#45e3ff'; R(c, x - 2, yy + 6, 2, 2); R(c, x - 2, yy - 6, 2, 2);
  if (look.legs === 'crawlc') { c.fillStyle = P.ink; for (const [dx, dy] of [[-11, -11], [9, -11], [-11, 4], [9, 4]]) R(c, x + dx, y + dy, 3, 8); }
  arm(c, look.l, x - 9, yy - 6, -1, P);
  arm(c, look.r, x + 9, yy - 6, 1, P);
}
// Weapon on a hardpoint, pointing up (towards the enemy). x,y = mount point, s = side.
const STEEL = '#c9d3d8';
function arm(c, k, x, y, s, P) {
  if (!k) return;
  const f = P.flash;
  const col = (v) => (f ? '#fff' : v);
  switch (k) {
    case 'scythe': c.fillStyle = col('#5a4a3a'); R(c, x, y - 8, 1, 10); c.fillStyle = col(STEEL); R(c, x - s * 4, y - 9, 5, 1); R(c, x - s * 4, y - 8, 1, 2); break;
    case 'trident': c.fillStyle = col('#5a4a3a'); R(c, x, y - 9, 1, 10); c.fillStyle = col('#ffd34a'); R(c, x - 2, y - 11, 1, 3); R(c, x + 2, y - 11, 1, 3); R(c, x, y - 12, 1, 3); R(c, x - 2, y - 9, 5, 1); break;
    case 'lance': c.fillStyle = col(STEEL); R(c, x, y - 12, 1, 12); c.fillStyle = col(P.dk); R(c, x - 1, y - 3, 3, 3); break;
    case 'pile': c.fillStyle = col(P.dk); R(c, x - 1, y - 5, 3, 6); c.fillStyle = col(STEEL); R(c, x, y - 8, 1, 3); break;
    case 'hammer': c.fillStyle = col('#3a434b'); R(c, x, y - 7, 1, 7); c.fillStyle = col(P.dk); R(c, x - 2, y - 10, 5, 3); break;
    case 'axe': c.fillStyle = col('#5a4a3a'); R(c, x, y - 8, 1, 8); c.fillStyle = col(STEEL); R(c, x + s, y - 10, 2, 4); break;
    case 'chainsaw': c.fillStyle = col('#ffb36b'); R(c, x - 1, y - 4, 3, 3); c.fillStyle = col(STEEL); R(c, x, y - 10, 2, 6); c.fillStyle = col('#20262c'); for (let i = 0; i < 3; i++) R(c, x + (i % 2 ? 2 : -1), y - 9 + i * 2, 1, 1); break;
    case 'blade': c.fillStyle = col(P.dk); R(c, x - 1, y - 2, 3, 2); c.fillStyle = col('#9ff0ff'); R(c, x, y - 11, 1, 9); break;
    case 'drill': c.fillStyle = col(STEEL); R(c, x - 1, y - 6, 3, 3); R(c, x, y - 8, 1, 2); break;
    case 'claw': c.fillStyle = col(STEEL); R(c, x - 2, y - 6, 1, 3); R(c, x + 2, y - 6, 1, 3); R(c, x - 1, y - 4, 3, 1); break;
    case 'shield': c.fillStyle = col(P.dk); R(c, x - 3, y - 6, 7, 2); c.fillStyle = col(P.hi); R(c, x - 3, y - 6, 7, 1); break;
    case 'eshield': c.fillStyle = col('#45e3ff'); R(c, x - 3, y - 7, 7, 1); R(c, x - 4, y - 6, 1, 1); R(c, x + 4, y - 6, 1, 1); break;
    case 'gatling': c.fillStyle = col('#15191d'); R(c, x - 1, y - 7, 1, 6); R(c, x + 1, y - 7, 1, 6); break;
    case 'cannon': c.fillStyle = col('#15191d'); R(c, x - 1, y - 8, 2, 7); R(c, x - 1, y - 9, 3, 1); break;
    case 'shotgun': c.fillStyle = col('#15191d'); R(c, x - 1, y - 5, 1, 4); R(c, x + 1, y - 5, 1, 4); break;
    case 'rail': c.fillStyle = col('#15191d'); R(c, x - 1, y - 10, 1, 9); R(c, x + 1, y - 10, 1, 9); c.fillStyle = col('#45e3ff'); R(c, x, y - 9, 1, 7); break;
    case 'sniper': c.fillStyle = col('#15191d'); R(c, x, y - 12, 1, 11); R(c, x - 1, y - 4, 3, 1); break;
    case 'grenade': c.fillStyle = col('#3d4a34'); R(c, x - 1, y - 5, 3, 4); c.fillStyle = col('#15191d'); R(c, x, y - 6, 1, 1); break;
    case 'rocket': c.fillStyle = col(P.dk); R(c, x - 2, y - 5, 5, 4); c.fillStyle = col('#ff6b6b'); R(c, x - 1, y - 5, 1, 1); R(c, x + 1, y - 5, 1, 1); break;
    case 'missile': c.fillStyle = col(P.dk); R(c, x - 2, y - 4, 5, 3); c.fillStyle = col('#e6edf2'); for (let i = -2; i <= 2; i += 2) R(c, x + i, y - 7, 1, 3); c.fillStyle = col('#ff3a2a'); for (let i = -2; i <= 2; i += 2) R(c, x + i, y - 8, 1, 1); break;
    case 'flamer': c.fillStyle = col('#15191d'); R(c, x - 1, y - 6, 2, 5); c.fillStyle = col('#ff8a3a'); R(c, x - 1, y - 7, 2, 1); break;
    case 'beam': c.fillStyle = col(P.dk); R(c, x - 2, y - 5, 5, 5); c.fillStyle = col(Math.floor(P.t / 120) % 2 ? '#ff4df0' : '#ffb3f5'); R(c, x - 1, y - 6, 3, 2); break;
    case 'pulse': c.fillStyle = col('#15191d'); R(c, x, y - 7, 1, 6); c.fillStyle = col('#45e3ff'); R(c, x, y - 8, 1, 1); break;
    case 'plasma': c.fillStyle = col('#15191d'); R(c, x - 1, y - 5, 3, 4); c.fillStyle = col('#45e3ff'); R(c, x, y - 7, 1, 2); break;
    case 'arc': c.fillStyle = col('#15191d'); R(c, x - 1, y - 4, 3, 3); c.fillStyle = col('#ffd34a'); R(c, x - 2, y - 6, 1, 2); R(c, x + 2, y - 6, 1, 2); break;
    default: c.fillStyle = col('#8a7a66'); R(c, x, y - 5, 1, 5);
  }
}

export function drawFoe(c, f, x, y, t, { flash = false } = {}) {
  const red = flash ? '#fff' : '#a33a32', dk = flash ? '#fff' : '#5a1f1c', mid = flash ? '#fff' : '#3a3f36', eye = flash ? '#fff' : '#ff4040';
  const blink = Math.floor(t / 300) % 2;
  c.fillStyle = '#00000066';
  if (f.k === 'drone') {
    const hov = Math.round(Math.sin(t / 160 + x) * 1);
    c.fillRect(x - 4, y + 4, 9, 3);
    c.fillStyle = mid; for (let i = -4; i <= 4; i++) { c.fillRect(x + i, y + i + hov, 1, 1); c.fillRect(x + i, y - i + hov, 1, 1); }
    c.fillStyle = '#8a949c'; for (const [dx, dy] of [[-5, -5], [4, -5], [-5, 4], [4, 4]]) c.fillRect(x + dx, y + dy + hov, 2, 2);
    c.fillStyle = red; c.fillRect(x - 1, y - 1 + hov, 3, 3); c.fillStyle = blink ? eye : dk; c.fillRect(x, y + hov, 1, 1);
  } else if (f.k === 'tank' || f.k === 'arty') {
    c.fillRect(x - 8, y - 5, 17, 14);
    c.fillStyle = '#1b1f23'; c.fillRect(x - 8, y - 7, 4, 14); c.fillRect(x + 5, y - 7, 4, 14);
    c.fillStyle = f.k === 'arty' ? mid : red; c.fillRect(x - 4, y - 6, 9, 12);
    c.fillStyle = dk; c.fillRect(x - 2, y - 2, 5, 5);
    c.fillStyle = '#15191d'; c.fillRect(x, y + 2, 1, f.k === 'arty' ? 13 : 9);
    if (f.k === 'arty') { c.fillRect(x - 1, y + 14, 3, 2); }
  } else if (f.k === 'gen') {
    c.fillRect(x - 9, y - 6, 20, 16);
    c.fillStyle = '#2b3238'; c.fillRect(x - 10, y - 8, 20, 16);
    c.fillStyle = '#4f5a63'; c.fillRect(x - 10, y - 8, 20, 2);
    c.fillStyle = blink ? '#ffd34a' : '#ff8a3a'; c.fillRect(x - 3, y - 3, 6, 6);
    c.fillStyle = '#15191d'; for (let i = -8; i < 10; i += 4) c.fillRect(x + i, y + 6, 2, 2);
  } else if (f.k === 'boss') {
    c.fillRect(x - 14, y - 8, 29, 22);
    c.fillStyle = '#15191d'; c.fillRect(x - 16, y - 10, 6, 20); c.fillRect(x + 11, y - 10, 6, 20);
    c.fillStyle = dk; c.fillRect(x - 11, y - 12, 23, 22);
    c.fillStyle = red; c.fillRect(x - 9, y - 11, 19, 17);
    c.fillStyle = shade('#a33a32', 1.4); c.fillRect(x - 9, y - 11, 19, 2);
    c.fillStyle = '#15191d'; c.fillRect(x - 6, y + 4, 2, 12); c.fillRect(x + 5, y + 4, 2, 12);
    c.fillStyle = eye; c.fillRect(x - 4, y - 4, 3, 2); c.fillRect(x + 2, y - 4, 3, 2);
    if (blink) { c.fillStyle = '#ff404055'; c.fillRect(x - 6, y - 6, 13, 6); }
  } else {
    // trooper / commander: small enemy mecha facing down
    c.fillRect(x - 6, y - 3, 13, 10);
    c.fillStyle = '#1b1f23'; c.fillRect(x - 5, y - 8, 4, 4); c.fillRect(x + 2, y - 8, 4, 4);
    c.fillStyle = dk; c.fillRect(x - 7, y - 3, 3, 6); c.fillRect(x + 5, y - 3, 3, 6);
    c.fillStyle = f.k === 'cmdr' ? (flash ? '#fff' : '#7a2a6a') : red; c.fillRect(x - 4, y - 5, 9, 9);
    c.fillStyle = '#15191d'; c.fillRect(x + 6, y + 2, 1, 6);
    c.fillStyle = eye; c.fillRect(x - 1, y + 1, 3, 1);
    if (f.k === 'cmdr') { c.fillStyle = '#ffd34a'; c.fillRect(x - 1, y - 4, 3, 3); }
  }
}

function bar(c, x, y, w, v, col) {
  c.fillStyle = '#0b1016'; c.fillRect(x - 1, y - 1, w + 2, 4);
  c.fillStyle = '#3a1a1a'; c.fillRect(x, y, w, 2);
  c.fillStyle = col; c.fillRect(x, y, Math.max(0, Math.round(w * v)), 2);
}

// ---- board view (v0.6 auto-battle) -------------------------------------------------------
// 6x8 board, 40 px cells (logical 240x320). Placement mode lets the player drag (or tap, then
// tap a cell) their machines inside the three deploy rows. Fight mode runs the combat engine
// on a fixed tick, interpolates positions and turns engine events into effects.
export const CELL = 40, BW = 240, BH = 320;
const DMG_COL = { kin: '#ffd34a', eng: '#45e3ff', ldk: '#ff8a3a' };
const WEAK_OF = { ringan: 'kin', lapis: 'ldk', berat: 'eng' };

const WATER = { concrete: ['#14364a', '#183f55', '#2a6a8a'], ruins: ['#163a48', '#1a4352', '#2f6f86'], snow: ['#1f4a5c', '#24566a', '#9fd8e8'] };
function drawBoard(c, m, B, water = []) {
  const r = rnd(hash(m.id) + 17);
  c.fillStyle = B.dark; c.fillRect(0, 0, BW, BH);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
    const px = x * CELL, py = y * CELL;
    if (water.includes(x)) {
      const Wc = WATER[m.biome] || WATER.concrete;
      c.fillStyle = Wc[(x + y) % 2]; c.fillRect(px, py, CELL, CELL);
      for (let i = 0; i < 5; i++) { c.fillStyle = Wc[2] + '66'; c.fillRect(px + 3 + Math.floor(r() * 30), py + 4 + Math.floor(r() * 32), 4 + Math.floor(r() * 5), 1); }
      if (m.biome === 'snow' && r() < 0.35) { c.fillStyle = '#e9f1f6'; c.fillRect(px + 4 + Math.floor(r() * 24), py + 4 + Math.floor(r() * 26), 6, 3); }
      continue;
    }
    c.fillStyle = (x + y) % 2 ? B.tile : B.base;
    c.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
    c.fillStyle = '#ffffff10'; c.fillRect(px + 1, py + 1, CELL - 2, 1); c.fillRect(px + 1, py + 1, 1, CELL - 2);
    c.fillStyle = '#00000030'; c.fillRect(px + 1, py + CELL - 2, CELL - 2, 1); c.fillRect(px + CELL - 2, py + 1, 1, CELL - 2);
    for (let i = 0; i < 6; i++) { c.fillStyle = r() < 0.5 ? B.speck : B.dark; c.fillRect(px + 2 + Math.floor(r() * 36), py + 2 + Math.floor(r() * 36), 1, 1); }
    if (r() < 0.08) { c.fillStyle = '#0000003a'; disc(c, px + 20, py + 20, 6 + Math.floor(r() * 6)); }
  }
  // banks: a stone edge where land meets water
  for (const x of water) for (const side of [-1, 1]) {
    const nx = x + side;
    if (nx < 0 || nx > 5 || water.includes(nx)) continue;
    const ex = side < 0 ? x * CELL : (x + 1) * CELL - 3;
    for (let y = 0; y < BH; y += 4) { c.fillStyle = (y / 4) % 2 ? '#5a636b' : '#3a434b'; c.fillRect(ex, y, 3, 4); }
  }
  // middle line between the two halves
  for (let x = 0; x < BW; x += 8) { if (water.includes(Math.floor(x / CELL))) continue; c.fillStyle = B.line; c.fillRect(x, 4 * CELL - 1, 4, 2); }
}
function drawDrone(c, x, y, t, col = '#45e3ff') {
  const hov = Math.round(Math.sin(t / 120 + x) * 1);
  c.fillStyle = '#00000055'; c.fillRect(x - 3, y + 4, 7, 2);
  c.fillStyle = '#3a434b'; c.fillRect(x - 4, y - 1 + hov, 9, 3); c.fillRect(x - 1, y - 4 + hov, 3, 9);
  c.fillStyle = col; c.fillRect(x - 1, y + hov, 3, 1);
}

export function createBoardView(canvas, b, { place = null, onPlace, onEnd, onTick } = {}) {
  canvas.width = BW; canvas.height = BH;
  const ctx = canvas.getContext('2d');
  const scene = document.createElement('canvas');
  scene.width = BW; scene.height = BH;
  const sc = scene.getContext('2d');
  const bg = document.createElement('canvas');
  bg.width = BW; bg.height = BH;
  const B = BIOME[b.m.biome] || BIOME.concrete;
  drawBoard(bg.getContext('2d'), b.m, B, b.water || []);
  let mode = place ? 'place' : 'fight';
  let raf = 0, last = performance.now(), acc = 0, speed = 1, freeze = 0, shake = 0, cutin = null, ended = false, tickT = 0;
  let parts = [], floats = [], shots = [], rings = [], scorches = [], beams = [];
  const flashes = {}, lunges = {}, ripples = [], charges = {}, beamOn = {}, sweeps = [], chains = [];
  const cam = { z: 1, x: BW / 2, y: BH / 2 };
  let drag = null, sel = null;
  const all = () => [...b.allies, ...b.foes];
  const P = (u) => ({ x: (u.px ?? u.x) + ((u.x - (u.px ?? u.x)) * Math.min(1, acc / DT)), y: (u.py ?? u.y) + ((u.y - (u.py ?? u.y)) * Math.min(1, acc / DT)) });
  const S2 = (fn, x, y, s = 2) => { sc.save(); sc.translate(Math.round(x), Math.round(y)); sc.scale(s, s); fn(); sc.restore(); };

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'fight' && !b.over && now >= freeze) {
      acc += dt * speed;
      while (acc >= DT && !b.over) {
        for (const u of all()) { u.px = u.x; u.py = u.y; }
        step(b);
        acc -= DT;
        consume(now);
      }
      if ((tickT += dt) > 0.2) { tickT = 0; onTick?.(b); }
    }
    if (mode === 'fight' && b.over && !ended) { ended = true; consume(now); onTick?.(b); setTimeout(() => onEnd?.(b), 900 / speed); }
    draw(now, dt);
  }

  function draw(t, dt) {
    const c = sc;
    c.drawImage(bg, 0, 0);
    if (mode === 'place') {
      const focusU = b.allies.find((a) => a.uid === (drag?.uid || sel));
      for (let y = 5; y < 8; y++) for (let x = 0; x < 6; x++) {
        const ok = !focusU || canStand(focusU.domain, x, b.water || []);
        c.fillStyle = ok ? (Math.floor(t / 500) % 2 ? '#45e3ff18' : '#45e3ff10') : '#ff3a2a22';
        c.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
        c.fillStyle = ok ? '#45e3ff55' : '#ff3a2a55'; c.fillRect(x * CELL + 2, y * CELL + 2, 6, 1); c.fillRect(x * CELL + 2, y * CELL + 2, 1, 6);
        if (!ok && focusU) { c.fillStyle = '#ff3a2a88'; c.fillRect(x * CELL + 16, y * CELL + 19, 8, 2); }
      }
      for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { c.fillStyle = '#ff3a2a0c'; c.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4); }
      if (drag?.cell) { c.fillStyle = '#ffffff30'; c.fillRect(drag.cell[0] * CELL + 2, drag.cell[1] * CELL + 2, CELL - 4, CELL - 4); }
      if (sel) { const cl = place[sel]; c.fillStyle = Math.floor(t / 200) % 2 ? '#ffd34a' : '#ffffff'; brackets(c, cl[0] * CELL + 20, cl[1] * CELL + 20, 18); }
    }
    for (const x of b.water || []) for (let i = 0; i < 6; i++) { const yy = ((t / 30 + i * 53 + x * 17) % BH); c.fillStyle = '#9ff0ff30'; c.fillRect(x * CELL + 6 + ((i * 13) % 26), Math.round(yy), 5, 1); }
    for (const s of scorches) { c.fillStyle = '#00000070'; disc(c, s.x, s.y, s.r); }
    // artillery zones (telegraph)
    for (const z of b.zones || []) { const k = Math.floor(t / 120) % 2; c.fillStyle = k ? '#ff3a2a40' : '#ffd34a30'; disc(c, z.x * CELL, z.y * CELL, z.r * CELL); c.fillStyle = '#ff3a2a'; brackets(c, Math.round(z.x * CELL), Math.round(z.y * CELL), Math.round(z.r * CELL * 0.7)); }
    // units, sorted by y for overlap
    const list = all().filter((u) => u.alive || !u.summon).sort((a, z) => (a.domain === 'air') - (z.domain === 'air') || P(a).y - P(z).y);
    for (const u of list) {
      let { x, y } = mode === 'place' && u.side === 'ally' ? placePos(u) : P(u);
      const L = lunges[u.id];
      if (L && t < L.t1) {
        const q = (t - L.t0) / (L.t1 - L.t0);
        // wind-up (pull back), then the thrust into contact, then recoil
        const k = L.wind ? (q < 0.4 ? -0.18 * Math.sin((q / 0.4) * Math.PI / 2) : -0.18 + 0.63 * Math.sin(((q - 0.4) / 0.6) * Math.PI)) : Math.sin(q * Math.PI) * 0.35;
        x += L.dx * k; y += L.dy * k;
      }
      const X = x * CELL, Y = y * CELL;
      if (!u.alive) { wreck(c, Math.round(X), Math.round(Y), u.side === 'foe' ? u.size * 2 : 18); continue; }
      const fl = flashes[u.id] > t;
      if (u.side === 'ally') {
        if (u.aegis) { c.fillStyle = Math.floor(t / 150) % 2 ? '#45e3ff30' : '#45e3ff22'; disc(c, X, Y, 1.7 * CELL); c.fillStyle = '#45e3ff'; ringP(c, X, Y, 1.7 * CELL); }
        if (u.guard || u.barrier > 0) { c.fillStyle = u.taunt ? '#ffd34a30' : '#45e3ff30'; disc(c, X, Y, 20); }
        if (u.summon) { drawDrone(c, Math.round(X), Math.round(Y), t); bar(c, Math.round(X - 6), Math.round(Y - 9), 12, u.hp / u.hpMax, '#5bff9b'); continue; }
        if (u.camo) c.globalAlpha = 0.35;
        const moving = mode === 'fight' && u.moved;
        u.vis ??= lookOf(u.look);
        S2(() => drawMech(c, 0, moving && u.domain !== 'air' && Math.floor(t / 100) % 2 ? -1 : 0, u.vis, { flash: fl, t }), X, Y);
        c.globalAlpha = 1;
        if (u.shield && mode === 'fight') drawShield(c, u, X, Y, t);
        const ch = charges[u.id];
        if (ch && u.chan) {
          const k = Math.min(1, (t - ch.t0) / 700), mx = X + (u.fx || 0) * 14, my = Y + (u.fy ?? -1) * 14;
          c.fillStyle = Math.floor(t / 60) % 2 ? '#ff4df0' : '#ffffff'; disc(c, mx, my, 1 + k * 4);
          for (let i = 0; i < 3; i++) { const a = t / 90 + i * 2.1, rr = 14 * (1 - k) + 4; c.fillRect(Math.round(mx + Math.cos(a) * rr), Math.round(my + Math.sin(a) * rr), 2, 2); }
        }
        const hx = Math.round(X - 13), hy = Math.round(Y - 26);
        bar(c, hx, hy, 26, u.hp / u.hpMax, u.hp / u.hpMax > 0.35 ? '#5bff9b' : '#ff8a3a');
        if (u.skills?.length && mode === 'fight') { c.fillStyle = '#0b1016'; c.fillRect(hx, hy + 3, 26, 2); c.fillStyle = '#45e3ff'; c.fillRect(hx, hy + 3, Math.round(26 * Math.min(1, u.energy / skillCost(u.skills[u.next % u.skills.length]))), 2); }
        const rc = ROLES[u.role]?.col || '#fff';
        c.fillStyle = '#05080b'; c.fillRect(hx - 9, hy - 2, 8, 9); c.fillStyle = rc; c.fillRect(hx - 8, hy - 1, 6, 7);
        drawText(c, u.role[0], hx - 7, hy - 1, 1, '#05080b', null);
        if (u.aimT > 0) { const tg = b.foes.find((f) => f.id === u.aimAt); if (tg) { const q = P(tg); c.fillStyle = Math.floor(t / 60) % 2 ? '#5bff9b' : '#ffffff'; lineP(c, X, Y - 10, q.x * CELL, q.y * CELL, 1, 3); } }
      } else {
        if (u.k === 'drone') S2(() => drawFoe(c, u, 0, 0, t, { flash: fl }), X, Y, 2);
        else S2(() => drawFoe(c, u, 0, 0, t, { flash: fl }), X, Y, u.boss ? 2 : 2);
        const w = u.boss ? 40 : 24, hy = Math.round(Y - u.size * 2 - 7);
        bar(c, Math.round(X - w / 2), hy, w, u.hp / u.hpMax, u.obj ? '#ffd34a' : '#ff5a5a');
        c.fillStyle = DMG_COL[WEAK_OF[u.armor]] || '#fff'; c.fillRect(Math.round(X + w / 2 + 2), hy - 1, 2, 4);
        if (u.obj) { c.fillStyle = Math.floor(t / 250) % 2 ? '#ffd34a' : '#ff8a3a'; c.fillRect(Math.round(X - w / 2 - 5), hy - 1, 3, 3); }
        if (u.slow > 0) drawText(c, 'EMP', Math.round(X - 8), Math.round(Y + u.size * 2 - 2), 1, '#ff6bd6', '#000');
      }
      if (u.stun > 0) drawText(c, 'ZZ', Math.round(X + 10), Math.round(Y - 20), 1, '#ffd34a', '#000');
    }
    if (drag?.uid && drag.moved) { const u = b.allies.find((a) => a.uid === drag.uid); if (u) { c.globalAlpha = 0.85; S2(() => drawMech(c, 0, 0, u.vis ??= lookOf(u.look), { t }), drag.x, drag.y); c.globalAlpha = 1; } }
    // heavy beams being channelled: thick core, glow, impact sparks
    for (const [id, bm] of Object.entries(beamOn)) {
      const u = unitById(id);
      if (!u?.alive || t > bm.t1) { delete beamOn[id]; continue; }
      const a = px(u), x0 = a.x + (u.fx || 0) * 12, y0 = a.y + (u.fy ?? -1) * 12;
      const x1 = bm.x1 * CELL, y1 = bm.y1 * CELL;
      const w = 5 + (Math.floor(t / 40) % 2);
      c.globalAlpha = 0.35; c.fillStyle = '#ff4df0'; lineP(c, x0, y0, x1, y1, w + 4);
      c.globalAlpha = 0.8; c.fillStyle = '#ff4df0'; lineP(c, x0, y0, x1, y1, w);
      c.globalAlpha = 1; c.fillStyle = '#ffffff'; lineP(c, x0, y0, x1, y1, 2);
      c.fillStyle = '#ffffff'; disc(c, x0, y0, 4);
    }
    sweeps.forEach((w) => { const k = (t - w.t0) / 220; if (k > 1) return; c.globalAlpha = 1 - k; c.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const a = w.a0 + (i / 13) * 2.4 * Math.min(1, k * 2.5); for (const rr of [w.r, w.r - 2]) c.fillRect(Math.round(w.x + Math.cos(a) * rr), Math.round(w.y + Math.sin(a) * rr), 2, 2); } c.globalAlpha = 1; });
    chains.forEach((ch) => { if (t > ch.t1) return; c.fillStyle = Math.floor(t / 40) % 2 ? '#ffd34a' : '#ffffff'; for (let i = 0; i < ch.pts.length - 1; i++) zig(c, ch.pts[i], ch.pts[i + 1]); });
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i], k = (t - rp.t0) / 300;
      if (k > 1) { ripples.splice(i, 1); continue; }
      c.globalAlpha = 1 - k; c.fillStyle = rp.col;
      for (let j = -4; j <= 4; j++) { const a = rp.a + j * 0.22, rr = 14 + k * 8; c.fillRect(Math.round(rp.x + Math.cos(a) * rr), Math.round(rp.y + Math.sin(a) * rr), 2, 2); }
      c.globalAlpha = 1;
    }
    // effects
    shots = shots.filter((s) => t < s.t1);
    for (const s of shots) {
      const k = Math.max(0, Math.min(1, (t - s.t0) / (s.t1 - s.t0)));
      const x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k - (s.arc ? Math.sin(k * Math.PI) * s.arc : 0);
      c.fillStyle = s.col;
      if (s.kind === 'beam') lineP(c, s.x0, s.y0, s.x1, s.y1, s.w || 1);
      else if (s.kind === 'orb') { disc(c, x, y, 2); c.fillStyle = '#ffffff'; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
      else if (s.kind === 'missile') { c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); parts.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, col: '#8a949c' }); }
      else c.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
    beams = beams.filter((s) => t < s.t1);
    for (const s of beams) { c.fillStyle = Math.floor(t / 50) % 2 ? '#ffffff' : s.col; lineP(c, s.x0, s.y0, s.x1, s.y1, s.w); }
    rings = rings.filter((r) => t < r.t1);
    for (const r of rings) { const k = (t - r.t0) / (r.t1 - r.t0); c.globalAlpha = 1 - k; c.fillStyle = r.col; ringP(c, r.x, r.y, r.r * (0.4 + 0.6 * k)); c.globalAlpha = 1; }
    parts = parts.filter((p) => (p.life -= dt) > 0);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; c.globalAlpha = Math.min(1, p.life / p.max + 0.2); c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), p.s || 1, p.s || 1); }
    c.globalAlpha = 1;
    c.fillStyle = '#05080b'; c.globalAlpha = b.m.biome === 'snow' ? 0.08 : 0.16; c.fillRect(0, 0, BW, BH); c.globalAlpha = 1;
    floats = floats.filter((f) => t < f.t1);
    for (const f of floats) { const k = (t - f.t0) / (f.t1 - f.t0); const s = f.big ? 2 : 1; drawText(c, f.text, Math.round(f.x - (measure(f.text) * s) / 2), Math.round(f.y - k * 16), s, f.col, '#000'); }
    if (cutin) drawCutin(c, t);
    cam.z += (1 - cam.z) * 0.1;
    shake = Math.max(0, shake - 0.4);
    const sx = shake ? Math.round((Math.random() - 0.5) * shake) : 0, sy = shake ? Math.round((Math.random() - 0.5) * shake) : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, BW, BH);
    const vw = BW / cam.z, vh = BH / cam.z;
    const vx = Math.max(0, Math.min(BW - vw, cam.x - vw / 2)), vy = Math.max(0, Math.min(BH - vh, cam.y - vh / 2));
    ctx.drawImage(scene, vx, vy, vw, vh, sx, sy, BW, BH);
  }

  function drawCutin(c, t) {
    const k = (t - cutin.t0) / (cutin.t1 - cutin.t0);
    if (k >= 1) { cutin = null; return; }
    const open = Math.min(1, k * 6, (1 - k) * 6);
    const h = Math.round(48 * open), y = 150 - h / 2;
    c.fillStyle = '#000000d0'; c.fillRect(0, y, BW, h);
    c.fillStyle = cutin.col;
    for (let i = -2; i < 14; i++) { const x = Math.round(((i * 24 + t / 2) % (BW + 48)) - 24); c.fillRect(x, y, 6, h); }
    c.fillStyle = '#000000a0'; c.fillRect(0, y + 5, BW, Math.max(0, h - 10));
    if (open > 0.8) {
      const slide = Math.round(Math.max(0, 1 - k * 3) * 150);
      drawText(c, 'OVERDRIVE!', Math.round(BW / 2 - measure('OVERDRIVE!') + slide), 136, 2, '#ffffff', cutin.col);
      drawText(c, cutin.name, Math.round(BW / 2 - measure(cutin.name) / 2 - slide), 156, 1, cutin.col, '#000');
    }
  }

  const unitById = (id) => b.allies.find((x) => x.id === id) || b.foes.find((x) => x.id === id);
  const px = (u) => { const p = P(u); return { x: p.x * CELL, y: p.y * CELL }; };
  const float = (x, y, text, col, big = false, ms = 800) => { const t0 = performance.now(); if (floats.length > 40) floats.shift(); floats.push({ x, y, text, col, big, t0, t1: t0 + ms }); };
  function boom(x, y, n, cols, v = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 0.4 + Math.random() * v; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.4 + Math.random() * 0.5, max: 0.9, col: cols[i % cols.length], s: Math.random() < 0.4 ? 2 : 1 }); } }
  const kick = (x, y, z) => { cam.z = Math.max(cam.z, z); cam.x = x; cam.y = y; };

  function consume(now) {
    const ev = b.ev.splice(0);
    let hitsShown = 0;
    for (const e of ev) {
      if (e.t === 'shot') {
        const s = unitById(e.from), d = unitById(e.to);
        if (!s || !d) continue;
        const a = px(s), z = px(d);
        if (e.melee) { lunges[s.id] = { t0: now, t1: now + 280, dx: (d.x - s.x), dy: (d.y - s.y), wind: true }; continue; }
        const ally = s.side === 'ally';
        const kind = e.dmgType === 'eng' ? 'beam' : e.dmgType === 'ldk' || e.big ? 'missile' : 'bullet';
        const col = ally ? DMG_COL[e.dmgType] || '#ffe08a' : '#ff8a8a';
        const y0 = a.y - (ally ? 10 : -6);
        if (e.arm === 'shotgun') { for (const o of [-8, 0, 8]) shots.push({ x0: a.x, y0, x1: z.x + o, y1: z.y + (Math.random() - 0.5) * 6, t0: now, t1: now + 110, kind: 'bullet', col }); }
        else if (e.arm === 'gatling') { for (let i = 0; i < 3; i++) shots.push({ x0: a.x + (Math.random() - 0.5) * 3, y0, x1: z.x + (Math.random() - 0.5) * 8, y1: z.y + (Math.random() - 0.5) * 8, t0: now + i * 40, t1: now + 140 + i * 40, kind: 'bullet', col }); }
        else if (e.arm === 'flamer') { for (let i = 0; i < 10; i++) parts.push({ x: a.x, y: y0, vx: (z.x - a.x) / 18 + (Math.random() - 0.5), vy: (z.y - y0) / 18 + (Math.random() - 0.5), life: 0.35, max: 0.35, col: i % 2 ? '#ff8a3a' : '#ffd34a', s: 2 }); }
        else if (e.arm === 'pulse') { for (let i = 0; i < 2; i++) shots.push({ x0: a.x, y0, x1: z.x, y1: z.y, t0: now + i * 70, t1: now + 70 + i * 70, kind: 'beam', col: '#45e3ff' }); }
        else if (e.arm === 'plasma') shots.push({ x0: a.x, y0, x1: z.x, y1: z.y, t0: now, t1: now + 220, kind: 'orb', col: '#45e3ff' });
        else if (e.arm === 'arc' || e.arm === 'rail') { /* drawn by the chain / rail events */ }
        else shots.push({ x0: a.x, y0, x1: z.x, y1: z.y, t0: now, t1: now + (kind === 'beam' ? 90 : e.lob ? 320 : 160), kind, arc: e.lob ? 34 : kind === 'missile' ? 14 : 0, col });
      } else if (e.t === 'hit') {
        const d = unitById(e.to);
        if (!d) continue;
        const z = px(d);
        flashes[d.id] = now + 80;
        if (e.melee) {
          // contact: sparks off the armour, a short hit-stop
          const s = unitById(e.from);
          const ang = s ? Math.atan2(d.y - s.y, d.x - s.x) : -Math.PI / 2;
          for (let i = 0; i < 9; i++) { const a = ang + Math.PI + (Math.random() - 0.5) * 1.8, v = 1 + Math.random() * 2; parts.push({ x: z.x - Math.cos(ang) * 8, y: z.y - Math.sin(ang) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.3, max: 0.3, col: i % 3 ? '#ffd34a' : '#ffffff', s: 1 }); }
          shake = Math.max(shake, e.big ? 4 : 2); freeze = Math.max(freeze, now + (e.big ? 60 : 30));
        }
        if (e.beam) { for (let i = 0; i < 3; i++) parts.push({ x: z.x + (Math.random() - 0.5) * 8, y: z.y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 1.5, vy: -Math.random() * 1.5, life: 0.4, max: 0.4, col: i % 2 ? '#ff8a3a' : '#ff4df0', s: 2 }); if (Math.random() < 0.5) continue; }
        if (hitsShown++ < 8 || e.crit || e.ulti) {
          const col = e.soak && !e.dmg ? '#45e3ff' : e.crit ? '#ffd34a' : d.side === 'ally' ? '#ff6b6b' : e.eff === 'weak' ? '#5bff9b' : e.eff === 'tough' ? '#8b9aa7' : '#ffffff';
          float(z.x + (Math.random() - 0.5) * 10, z.y - 14, e.soak && !e.dmg ? 'SERAP' : `${e.dmg}${e.crit ? '!' : ''}`, col, e.crit || e.ulti);
        }
        boom(z.x, z.y, e.crit || e.big ? 10 : 4, e.dmgType === 'eng' ? ['#45e3ff', '#ffffff'] : ['#ffd34a', '#ff8a3a', '#ffffff'], 1.5);
        if (e.crit) { shake = Math.max(shake, 3); freeze = now + 50; }
      } else if (e.t === 'miss') {
        const d = unitById(e.to);
        if (d && Math.random() < 0.5) { const z = px(d); float(z.x, z.y - 12, 'MISS', '#8b9aa7'); }
      } else if (e.t === 'die') {
        const d = unitById(e.to);
        if (!d) continue;
        const z = px(d);
        if (e.quiet) { boom(z.x, z.y, 10, ['#45e3ff', '#8a949c']); continue; }
        boom(z.x, z.y, 40, ['#ffd34a', '#ff6a2a', '#ff3a2a', '#ffffff', '#8a949c'], 2.6);
        scorches.push({ x: z.x, y: z.y + 3, r: 13 });
        rings.push({ x: z.x, y: z.y, r: 26, col: '#ff8a3a', t0: now, t1: now + 400 });
        shake = Math.max(shake, d.boss ? 9 : 5);
        if (d.boss || d.obj) { kick(z.x, z.y, 1.15); freeze = now + 120; }
        float(z.x, z.y - 6, 'HANCUR', '#ff8a3a', true, 900);
        sfx.boom?.();
      } else if (e.t === 'skill' || e.t === 'role') {
        const s = unitById(e.from);
        if (!s) continue;
        const a = px(s);
        const col = e.t === 'role' ? ROLES[e.role].col : DMG_COL[e.dmgType] || '#9fffc4';
        float(a.x, a.y - 34, e.name, col, false, 1000);
        rings.push({ x: a.x, y: a.y, r: 22, col, t0: now, t1: now + 350 });
        sfx.skill?.(e);
      } else if (e.t === 'blast' || e.t === 'emp') {
        const col = e.t === 'emp' ? '#ff6bd6' : e.dmgType === 'eng' ? '#45e3ff' : '#ff8a3a';
        rings.push({ x: e.x * CELL, y: e.y * CELL, r: e.r * CELL, col, t0: now, t1: now + 380 });
        boom(e.x * CELL, e.y * CELL, e.big ? 26 : 12, e.t === 'emp' ? ['#ff6bd6', '#ffffff'] : ['#ffd34a', '#ff6a2a', '#ffffff']);
        if (e.big) { shake = Math.max(shake, 5); sfx.boom?.(); }
      } else if (e.t === 'beam') {
        const s = unitById(e.from);
        if (!s) continue;
        const a = px(s);
        beams.push({ x0: a.x, y0: a.y - 8, x1: e.x1 * CELL, y1: e.y1 * CELL, t0: now, t1: now + 260, col: '#5bff9b', w: 3 });
        shake = Math.max(shake, 5);
        sfx.beam?.();
      } else if (e.t === 'dash') {
        const s = unitById(e.to);
        if (!s) continue;
        s.px = e.from.x; s.py = e.from.y;
        for (let i = 0; i < 8; i++) parts.push({ x: e.from.x * CELL + (Math.random() - 0.5) * 12, y: e.from.y * CELL + (Math.random() - 0.5) * 12, vx: 0, vy: 0, life: 0.4, max: 0.4, col: e.blink ? '#c27dff' : '#ffffff', s: 2 });
      } else if (e.t === 'heal') {
        const d = unitById(e.to);
        if (d) { const z = px(d); float(z.x, z.y - 16, `+${e.amt}`, '#5bff9b'); }
      } else if (e.t === 'swarm' || e.t === 'spawn') {
        const d = unitById(e.to);
        if (d) { const z = px(d); boom(z.x, z.y, 12, ['#5bff9b', '#ffffff'], 1); }
      } else if (e.t === 'guard') {
        const d = unitById(e.to);
        if (d) { const z = px(d); float(z.x, z.y - 20, e.taunt ? 'PANCING!' : 'PERISAI', '#45e3ff'); }
      } else if (e.t === 'buff' || e.t === 'jam') {
        const s = unitById(e.from);
        if (s) { const a = px(s); rings.push({ x: a.x, y: a.y, r: 60, col: e.t === 'buff' ? '#ffd34a' : '#c27dff', t0: now, t1: now + 500 }); }
      } else if (e.t === 'stun') {
        const d = unitById(e.to);
        if (d) { const z = px(d); float(z.x, z.y - 22, 'SETRUM', '#ffd34a'); }
      } else if (e.t === 'ulti') {
        cutin = { t0: now, t1: now + 900, name: e.name, col: DMG_COL[e.dmgType] || '#45e3ff' };
        freeze = now + 900;
        const s = unitById(e.from);
        const a = s ? px(s) : { x: BW / 2, y: BH };
        for (const id of e.to) { const d = unitById(id); if (d) { const z = px(d); beams.push({ x0: a.x, y0: a.y - 10, x1: z.x, y1: z.y, t0: now + 900, t1: now + 1300, col: cutin.col, w: 3 }); } }
        setTimeout(() => { shake = 9; kick(BW / 2, 100, 1.12); }, 900);
        sfx.ulti?.();
      } else if (e.t === 'block') {
        const d = unitById(e.to), s = unitById(e.from);
        if (!d) continue;
        const z = px(d);
        const a = s ? Math.atan2(s.y - d.y, s.x - d.x) : -Math.PI / 2;
        ripples.push({ x: z.x, y: z.y, a, t0: now, col: d.shield?.fast ? '#45e3ff' : '#e6edf2' });
        for (let i = 0; i < 4; i++) parts.push({ x: z.x + Math.cos(a) * 15, y: z.y + Math.sin(a) * 15, vx: Math.cos(a) * 1.5 + (Math.random() - 0.5), vy: Math.sin(a) * 1.5 + (Math.random() - 0.5), life: 0.25, max: 0.25, col: '#ffffff', s: 1 });
        if (hitsShown++ < 8) float(z.x + Math.cos(a) * 14, z.y + Math.sin(a) * 14 - 6, `TANGKIS ${e.amt}`, '#9ff0ff');
        sfx.block?.();
      } else if (e.t === 'sbreak') {
        const d = unitById(e.to);
        if (!d) continue;
        const z = px(d);
        boom(z.x, z.y - 4, 18, ['#e6edf2', '#9ff0ff', '#8b9aa7'], 2.2);
        float(z.x, z.y - 24, 'PERISAI PECAH', '#ff8a8a', false, 1000);
        shake = Math.max(shake, 3);
      } else if (e.t === 'sup') {
        const d = unitById(e.to);
        if (d) { const z = px(d); float(z.x, z.y - 24, 'PERISAI PULIH', '#9ff0ff'); }
      } else if (e.t === 'sweep') {
        const s = unitById(e.from);
        if (!s) continue;
        const a = px(s);
        sweeps.push({ x: e.x * CELL, y: e.y * CELL, r: e.r * CELL, a0: Math.atan2(e.y * CELL - a.y, e.x * CELL - a.x) + Math.PI / 2 + 0.6, t0: now });
        if (sweeps.length > 10) sweeps.shift();
      } else if (e.t === 'rail') {
        const s = unitById(e.from);
        if (!s) continue;
        const a = px(s);
        beams.push({ x0: a.x, y0: a.y - 8, x1: e.x1 * CELL, y1: e.y1 * CELL, t0: now, t1: now + 140, col: '#45e3ff', w: 2 });
      } else if (e.t === 'chain') {
        const s = unitById(e.from);
        const pts = [s, ...e.ids.map(unitById)].filter(Boolean).map(px);
        if (pts.length > 1) { chains.push({ pts, t1: now + 180 }); if (chains.length > 8) chains.shift(); }
      } else if (e.t === 'pull') {
        const d = unitById(e.to);
        if (!d) continue;
        d.px = e.from.x; d.py = e.from.y;
        const by = unitById(e.by);
        if (by) { const a = px(by); beams.push({ x0: a.x, y0: a.y, x1: e.from.x * CELL, y1: e.from.y * CELL, t0: now, t1: now + 160, col: '#c9d3d8', w: 1 }); }
        float(e.from.x * CELL, e.from.y * CELL - 16, 'TARIK!', '#c9d3d8');
      } else if (e.t === 'knock') {
        const d = unitById(e.to);
        if (d) { const z = px(d); for (let i = 0; i < 5; i++) parts.push({ x: z.x + (Math.random() - 0.5) * 10, y: z.y + 8, vx: (Math.random() - 0.5), vy: -Math.random() * 0.5, life: 0.35, max: 0.35, col: '#8a7a66', s: 2 }); }
      } else if (e.t === 'charge') {
        charges[e.from] = { t0: now };
        const s = unitById(e.from);
        if (s) { const a = px(s); float(a.x, a.y - 34, 'MENGISI DAYA', '#ff4df0'); }
        sfx.charge?.();
      } else if (e.t === 'beamon') { delete charges[e.from]; shake = Math.max(shake, 4); sfx.beam?.(); }
      else if (e.t === 'beamtick') { beamOn[e.from] = { x1: e.x1, y1: e.y1, t1: now + 260 }; shake = Math.max(shake, 1.5); }
      else if (e.t === 'beamoff') { delete beamOn[e.from]; delete charges[e.from]; }
      else if (e.t === 'launch') {
        const s = unitById(e.from);
        if (s) { const a = px(s); rings.push({ x: a.x, y: a.y, r: 18, col: '#5bff9b', t0: now, t1: now + 300 }); float(a.x, a.y - 30, 'DRONE MELUNCUR', '#5bff9b'); }
      } else if (e.t === 'mark') sfx.skill?.(e);
    }
  }

  // ---- placement input ----
  function placePos(u) { const cl = place[u.uid]; if (drag?.uid === u.uid && drag.moved) return { x: -9, y: -9 }; return { x: cl[0] + 0.5, y: cl[1] + 0.5 }; }
  const toLogic = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * BW, y: ((e.clientY - r.top) / r.height) * BH }; };
  const cellAt = (p) => { const cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL); return cx >= 0 && cx < 6 && cy >= 5 && cy < 8 ? [cx, cy] : null; };
  const uidAtCell = (cl) => Object.keys(place).find((id) => place[id][0] === cl[0] && place[id][1] === cl[1]);
  const allyOf = (uid) => b.allies.find((a) => a.uid === uid);
  const legal = (uid, cl) => { const a = allyOf(uid); return !a || canStand(a.domain, cl[0], b.water || []); };
  function moveTo(uid, cl) {
    const other = uidAtCell(cl);
    if (!legal(uid, cl) || (other && other !== uid && !legal(other, place[uid]))) { onPlace?.(place, { bad: allyOf(uid)?.domain }); return; }
    if (other && other !== uid) place[other] = place[uid];
    place[uid] = cl;
    for (const a of b.allies) if (a.uid === uid || a.uid === other) { const c2 = place[a.uid]; a.x = c2[0] + 0.5; a.y = c2[1] + 0.5; a.row0 = c2[1]; }
    onPlace?.(place);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'place') return;
    const p = toLogic(e);
    const cl = cellAt(p);
    const uid = cl && uidAtCell(cl);
    if (uid) { drag = { uid, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, cell: cl }; canvas.setPointerCapture(e.pointerId); }
    else if (cl && sel) { moveTo(sel, cl); sel = null; }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = toLogic(e);
    drag.x = p.x; drag.y = p.y;
    if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true;
    drag.cell = cellAt(p) || drag.cell;
  });
  canvas.addEventListener('pointerup', () => {
    if (!drag) return;
    if (drag.moved) { if (drag.cell) moveTo(drag.uid, drag.cell); sel = null; }
    else sel = sel === drag.uid ? null : drag.uid;
    drag = null;
  });

  let sfx = {};
  raf = requestAnimationFrame(frame);
  return {
    start(fx) { sfx = fx || {}; mode = 'fight'; sel = null; drag = null; last = performance.now(); },
    setPlace(p) {
      for (const [uid, cl] of Object.entries(p)) place[uid] = cl;
      for (const a of b.allies) if (place[a.uid]) { a.x = place[a.uid][0] + 0.5; a.y = place[a.uid][1] + 0.5; a.row0 = place[a.uid][1]; }
      onPlace?.(place);
    },
    setSpeed(s) { speed = s; },
    destroy() { cancelAnimationFrame(raf); },
  };
}
// Directional shield arc in front of a unit: solid while healthy, cracked when low, gone when broken.
function drawShield(c, u, X, Y, t) {
  const sh = u.shield;
  if (sh.down > 0) return;
  const f = sh.cap / sh.max;
  if (f <= 0.02) return;
  const base = Math.atan2(u.fy ?? -1, u.fx || 0);
  c.globalAlpha = 0.35 + 0.5 * f;
  c.fillStyle = sh.fast ? '#45e3ff' : '#c9d3d8';
  for (let j = -6; j <= 6; j++) { const a = base + j * 0.2; c.fillRect(Math.round(X + Math.cos(a) * 15), Math.round(Y + Math.sin(a) * 15), 2, 2); }
  if (f < 0.4) { c.fillStyle = '#20262c'; for (const j of [-3, 1, 4]) { const a = base + j * 0.2; c.fillRect(Math.round(X + Math.cos(a) * 15), Math.round(Y + Math.sin(a) * 15), 1, 2); } }
  c.globalAlpha = 1;
}
function zig(c, a, b) { const n = 6; let px0 = a.x, py0 = a.y; for (let i = 1; i <= n; i++) { const k = i / n, x = a.x + (b.x - a.x) * k + (i < n ? (Math.random() - 0.5) * 8 : 0), y = a.y + (b.y - a.y) * k + (i < n ? (Math.random() - 0.5) * 8 : 0); lineP(c, px0, py0, x, y, 1); px0 = x; py0 = y; } }
function brackets(c, x, y, r) { for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.fillRect(x + sx * r - (sx > 0 ? 4 : 0), y + sy * r, 5, 1); c.fillRect(x + sx * r, y + sy * r - (sy > 0 ? 4 : 0), 1, 5); } }
function lineP(c, x0, y0, x1, y1, s, gap = 0) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { if (gap && i % gap === 0) continue; c.fillRect(Math.round(x0 + ((x1 - x0) * i) / n - (s - 1) / 2), Math.round(y0 + ((y1 - y0) * i) / n), s, s); } }
function ringP(c, x, y, r) { const n = Math.max(12, Math.round(r * 2)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); } }
function wreck(c, x, y, s) { c.fillStyle = '#1b1f23'; c.fillRect(x - s / 2, y - s / 3, s, (s * 2) / 3); c.fillStyle = '#3a3f44'; c.fillRect(x - s / 2 + 2, y - s / 3, 3, 3); c.fillStyle = '#ff6a2a'; if (Math.random() < 0.3) c.fillRect(x + ((Math.random() * s) | 0) - s / 2, y - 2, 1, 1); }

// Static illustration for mission briefings and chapter headers (environment + enemy line-up + squad).
export function drawIllustration(canvas, m, { squad = [], foes = [] } = {}) {
  canvas.width = W; canvas.height = 120;
  const c = canvas.getContext('2d');
  c.save();
  c.translate(0, -60);
  const B = drawEnvironment(c, m);
  foes.forEach((k, i) => drawFoe(c, { k }, Math.round(((i + 1) * W) / (foes.length + 1)), 116 + (i % 2) * 8, 0));
  squad.forEach((look, i) => drawMech(c, Math.round(((i + 1) * W) / (squad.length + 1)), 160, look));
  lights(c, m, B, 0);
  c.restore();
}
