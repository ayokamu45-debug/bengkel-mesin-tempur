// Pixel art for briefings and chapter headers: environment per biome/mission type, mecha + enemy
// sprites. BIOME palettes are shared with the 3D board (battle3d.js).
import { hash } from './data.js?v=10';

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
  // v2.2 chapters 4-10
  desert: { base: '#8a7350', tile: '#7f6a49', dark: '#5e4e36', speck: '#a08860', line: '#e2ad2b', light: '#ffb84a' },
  jungle: { base: '#3d4a32', tile: '#36422c', dark: '#262f20', speck: '#4f5e40', line: '#c8b040', light: '#7dff8a' },
  neon: { base: '#2c2f3e', tile: '#272a38', dark: '#1a1c26', speck: '#3c4054', line: '#ff3ad8', light: '#ff3ad8' },
  ash: { base: '#3a302c', tile: '#332a26', dark: '#221b18', speck: '#4e4038', line: '#ff6a2a', light: '#ff5a2a' },
  toxic: { base: '#35402e', tile: '#2f3829', dark: '#1f261b', speck: '#4a5a3a', line: '#c6ff3a', light: '#b4ff3a' },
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
  if (m.biome === 'desert') {
    // Wind-carved sand dunes, desert convoy tracks & sandstone rocks
    for (let y = 10; y < h; y += 22) { ctx.fillStyle = '#a88d64'; ctx.fillRect(0, y, w, 2); ctx.fillStyle = '#6e5a3d'; ctx.fillRect(0, y + 2, w, 2); }
    for (let i = 0; i < 6; i++) wall(ctx, 10 + Math.floor(r() * (w - 30)), Math.floor(r() * h), 14 + Math.floor(r() * 16), 8 + Math.floor(r() * 8), '#56432b', '#b09166');
  }
  if (m.biome === 'jungle') {
    // Overgrown jungle canopy borders + muddy trail + ancient stone slabs
    ctx.fillStyle = '#2d3724'; ctx.fillRect(58, 0, 64, h);
    for (let i = 0; i < 12; i++) {
      const side = i % 2;
      const tx = side ? w - 16 - Math.floor(r() * 20) : 6 + Math.floor(r() * 20), ty = Math.floor(r() * h);
      ctx.fillStyle = '#0e1a0e'; ctx.fillRect(tx - 8, ty - 8, 16, 16);
      ctx.fillStyle = '#224224'; ctx.fillRect(tx - 7, ty - 7, 14, 14);
      ctx.fillStyle = '#477a3e'; ctx.fillRect(tx - 5, ty - 6, 9, 8);
    }
  }
  if (m.biome === 'neon') {
    // Cyberpunk highway grid + glowing magenta/cyan lane strips!
    ctx.fillStyle = '#141724'; ctx.fillRect(44, 0, 92, h);
    for (let y = 0; y < h; y += 10) {
      ctx.fillStyle = '#45e3ff'; ctx.fillRect(44, y, 2, 6); ctx.fillRect(134, y, 2, 6);
      ctx.fillStyle = '#ff3ad8'; ctx.fillRect(89, y, 2, 5);
    }
    for (let i = 0; i < 6; i++) {
      const bx = i % 2 ? w - 26 : 6, by = 18 + i * 34;
      wall(ctx, bx, by, 20, 18, '#10121e', '#2f354f');
      ctx.fillStyle = i % 2 ? '#ff3ad8' : '#45e3ff'; ctx.fillRect(bx + 3, by + 4, 14, 3);
    }
  }
  if (m.biome === 'ash') {
    // Volcanic basalt crust + glowing molten lava fissures!
    for (let i = 0; i < 5; i++) {
      let lx = 20 + Math.floor(r() * (w - 40)), ly = Math.floor(r() * h);
      for (let k = 0; k < 18; k++) {
        ctx.fillStyle = '#7a1a0c'; ctx.fillRect(lx - 1, ly - 1, 5, 4);
        ctx.fillStyle = k % 3 ? '#ff5a2a' : '#ffd24a'; ctx.fillRect(lx, ly, 3, 2);
        lx += Math.floor(r() * 5) - 2; ly += 3;
      }
    }
  }
  if (m.biome === 'toxic') {
    // Industrial chemical floor + glowing green acid pools & hazard pipes!
    pipe(ctx, 0, 52, w); pipe(ctx, 0, 148, w);
    for (let i = 0; i < 5; i++) {
      const px = 16 + Math.floor(r() * (w - 44)), py = 16 + Math.floor(r() * (h - 32));
      ctx.fillStyle = '#182b0c'; ctx.fillRect(px - 2, py - 2, 22, 14);
      ctx.fillStyle = '#6db81f'; ctx.fillRect(px, py, 18, 10);
      ctx.fillStyle = '#c6ff3a'; ctx.fillRect(px + 3, py + 2, 10, 4);
    }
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
