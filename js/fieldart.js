// BATTLEFIELD PROPS (js/fieldart.js): centre relay, infinite-mode rift gate, and the small paint helpers they share
// with js/bases.js. The two bases live in js/bases.js, the scenery in js/arena.js.
export const box = (pg, x, y, w, h, c) => { pg.fillStyle = c; pg.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

export function flame(pg, cx, base, t, sd) {
  const H = 14, f = Math.floor(t * 12 + sd * 3);
  for (let r = 0; r < H; r++) {
    const k = 1 - r / H, wob = ((f + r) % 3) - 1, hw = Math.max(1, Math.round(7 * k * k + ((f + r * sd) % 2)));
    const y = base - r, x0 = cx + wob * (r > 4 ? 1 : 0);
    box(pg, x0 - hw, y, hw * 2, 1, '#c42420');
    if (hw > 2) box(pg, x0 - hw + 1, y, hw * 2 - 2, 1, '#ff6a2a');
    if (hw > 4 && r < H * 0.6) box(pg, x0 - hw + 3, y, hw * 2 - 6, 1, '#ffb703');
    if (r < 3 && hw > 5) box(pg, x0 - 2, y, 4, 1, '#fff5b0');
  }
  if (f % 4 === 0) box(pg, cx + (sd % 2 ? 3 : -4), base - H - 3, 1, 1, '#ffb703');
}

const STEEL = { ink: '#0a0e16', top: '#7f9ab3', hi: '#b4c8d9', front: '#4b6682', lo: '#344a62', side: '#2c3d52', sideLo: '#1f2c3d' };
const CONC = { ink: '#0a0e16', top: '#5b6673', hi: '#7d8996', front: '#3c4550', lo: '#2c333c', side: '#2a3139', sideLo: '#20262d' };
// 3/4 prism: front face w x h standing on y=base, top + right side faces recede d px up-right
function blk(pg, x, base, w, h, d, R) {
  for (let j = 0; j <= d; j++) box(pg, x - 1 + j, base - h - 1 - j, w + 2, h + 2, R.ink);
  for (let j = d; j >= 1; j--) { box(pg, x + j, base - h - j, w, h, j > d / 2 ? R.sideLo : R.side); box(pg, x + j, base - h - j, w, 1, R.top); }
  box(pg, x + d, base - h - d, w, 1, R.hi); box(pg, x + 1, base - h - 1, 1, 1, R.hi);
  box(pg, x, base - h, w, h, R.front); box(pg, x, base - h, w, 1, R.hi); box(pg, x, base - h, 1, h, R.hi);
  box(pg, x, base - 1, w, 1, R.lo);
}
// a line across the side face, k px back from the front edge
function sideLine(pg, x, base, h, d, k, c) { if (k < d) box(pg, x + k, base - h - k, 1, h, c); }
function wear(pg, x, y, w, seed, hiC = '#d9e4ee', loC = '#2a3a4c') { for (let i = 0; i < w; i += 3) { const h = (i * 37 + seed * 11) % 7; if (h < 2) box(pg, x + i, y + (h ? 1 : 0), 1, 1, hiC); else if (h === 3) box(pg, x + i, y + 1, 2, 1, loC); } }
export function dither(pg, x, y, w, h, c) { pg.fillStyle = c; for (let yy = 0; yy < h; yy++) for (let xx = (yy + h) % 2; xx < w; xx += 2 + (yy < h / 2 ? 2 : 0)) pg.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1); }

export function hpBar(pg, cx, y, ratio, col) {
  box(pg, cx - 41, y, 82, 8, '#080b12'); box(pg, cx - 40, y + 1, 80, 6, '#18222e');
  box(pg, cx - 40, y + 1, Math.round(80 * ratio), 6, col); box(pg, cx - 40, y + 1, Math.round(80 * ratio), 1, '#ffffff');
}

const GSLAB = { ink: '#0a0607', top: '#4a3236', hi: '#6a4a4e', front: '#2e1c20', lo: '#22141a', side: '#1e1216', sideLo: '#160c10' };
const OBS = { ink: '#0a0607', top: '#6a3a5e', hi: '#9a5a80', front: '#2e1628', lo: '#1e0e1a', side: '#1a0a16', sideLo: '#10060c' };
// 3/4 prism whose width changes per row (wf(y), y = 0 at the bottom); centred on cx
function tpz(pg, cx, base, h, d, wf, R) {
  const row = (y) => { const w = Math.round(wf(y)); return [Math.round(cx - w / 2), w]; };
  for (let y = -1; y <= h; y++) { const [x, w] = row(Math.min(h - 1, Math.max(0, y))); for (let j = 0; j <= d; j++) box(pg, x - 1 + j, base - 1 - y - j, w + 2, 1, R.ink); }
  for (let j = d; j >= 1; j--) for (let y = 0; y < h; y++) { const [x, w] = row(y); box(pg, x + j, base - 1 - y - j, w, 1, j > d / 2 ? R.sideLo : R.side); }
  { const [x, w] = row(h - 1); for (let j = d; j >= 1; j--) box(pg, x + j, base - h - j, w, 1, R.top); box(pg, x + d, base - h - d, w, 1, R.hi); }
  for (let y = 0; y < h; y++) { const [x, w] = row(y); box(pg, x, base - 1 - y, w, 1, R.front); box(pg, x, base - 1 - y, 2, 1, R.hi); }
  { const [x, w] = row(h - 1); box(pg, x, base - h, w, 1, R.hi); }
  box(pg, row(0)[0], base - 1, row(0)[1], 1, R.lo);
}
// a pyramid spike lit from the left
function spike(pg, cx, base, w, h, R) {
  for (let y = 0; y < h; y++) {
    const hw = Math.max(1, Math.round((w / 2) * ((y + 1) / h))), py = base - h + y;
    box(pg, cx - hw - 1, py, hw * 2 + 2, 1, R.ink); box(pg, cx - hw, py, hw, 1, R.top); box(pg, cx, py, hw, 1, R.side);
  }
  box(pg, cx - 1, base - h - 1, 2, 1, R.ink);
}
function oval(pg, cx, cy, rx, ry, c) { for (let dy = -ry; dy <= ry; dy++) { const hw = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry))); box(pg, cx - hw, cy + dy, hw * 2, 1, c); } }

export function disc(pg, cx, cy, r, c) { pg.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const hw = Math.round(Math.sqrt(r * r - dy * dy)); pg.fillRect(Math.round(cx - hw), Math.round(cy + dy), hw * 2, 1); } }

// Centre capture point: relay mast on a bunker. o: { t, owner ('ally'|'foe'|other), cap (-100..100), zW, zTop, zH }
export function drawRelay(pg, tx, ty, o) {
  const ink = '#090d14', t = o.t;
  const own = o.owner === 'ally' ? 1 : o.owner === 'foe' ? -1 : 0;
  const col = own > 0 ? '#45e3ff' : own < 0 ? '#ff4d6a' : '#ffd24a';
  // capture zone: tinted floor + marker posts at the 4 corners
  pg.fillStyle = own > 0 ? 'rgba(69,227,255,0.10)' : own < 0 ? 'rgba(255,77,106,0.10)' : 'rgba(255,210,74,0.07)';
  pg.fillRect(tx - o.zW, o.zTop, o.zW * 2, o.zH);
  for (let x = tx - o.zW + 10; x < tx + o.zW - 10; x += 12) { box(pg, x, o.zTop, 6, 1, col); box(pg, x, o.zTop + o.zH - 1, 6, 1, col); }
  for (const x of [tx - o.zW, tx + o.zW - 6]) for (const y of [o.zTop, o.zTop + o.zH]) {
    box(pg, x + 1, y, 6, 2, 'rgba(0,0,0,0.35)');
    blk(pg, x, y, 3, 11, 2, STEEL);
    box(pg, x, y - 11, 3, 2, Math.floor(t * 2) % 2 ? col : '#ffffff');
  }
  // bunker: concrete block with hazard edge and slit windows
  for (let i = 0; i < 5; i++) box(pg, tx - 32 + i * 3, ty + i, 72, 1, `rgba(0,0,0,${0.4 - i * 0.07})`);
  const bH = 15, D = 8;
  blk(pg, tx - 32, ty, 60, bH, D, CONC);
  for (let x = tx - 30; x < tx + 26; x += 6) { box(pg, x, ty - 5, 3, 2, '#ffb703'); box(pg, x + 1, ty - 3, 3, 2, '#ffb703'); }
  box(pg, tx - 24, ty - 12, 13, 5, ink); box(pg, tx - 23, ty - 11, 11, 3, col); box(pg, tx - 23, ty - 11, 2, 1, '#ffffff');
  box(pg, tx + 8, ty - 12, 11, 5, ink); box(pg, tx + 9, ty - 11, 9, 3, '#1a2430'); box(pg, tx + 9, ty - 11, 1, 1, '#4a6a8a');
  for (const k of [3, 6]) sideLine(pg, tx + 28, ty, bH, D, k, CONC.sideLo);
  wear(pg, tx - 32, ty - bH, 60, 3, '#9aa6b2', '#20262d');
  // tapered lattice mast: a rear frame (depth) behind the front frame
  const mh = 86, mb = ty - bH - 3, wB = 32, wT = 10, R = 6;
  const half = (y) => Math.round((wB + (wT - wB) * (y / mh)) / 2);
  const frame = (ox, oy, cL, cR, cB, cIn) => {
    for (let y = 0; y < mh; y++) {
      const h = half(y), py = mb - y + oy;
      box(pg, tx + ox - h - 1, py, 3, 1, ink); box(pg, tx + ox + h - 2, py, 3, 1, ink);
      box(pg, tx + ox - h, py, 1, 1, cL); box(pg, tx + ox + h - 1, py, 1, 1, cR);
    }
    for (let s = 0; s < mh - 12; s += 14) {
      for (let k = 0; k < 14; k++) {
        const y = s + k, h = half(y), f = k / 14, py = mb - y + oy;
        box(pg, tx + ox + Math.round(-h + 2 * h * f), py, 1, 1, cB); box(pg, tx + ox + Math.round(h - 2 * h * f), py, 1, 1, cIn);
      }
      box(pg, tx + ox - half(s), mb - s + oy, half(s) * 2, 1, cL);
    }
  };
  frame(R, -R, '#4a5d72', '#34465a', '#2c3b4c', '#26323f');
  // side rungs joining the two frames
  for (let s = 0; s < mh; s += 14) for (let k = 0; k < R; k++) {
    const h = half(s);
    box(pg, tx + h - 1 + k, mb - s - k, 1, 1, '#5a7188'); box(pg, tx - h + k, mb - s - k, 1, 1, '#3f5266');
  }
  frame(0, 0, '#9fb8ce', '#5a7188', '#6f879e', '#3f5266');
  // energy conduit with a travelling pulse
  box(pg, tx - 1, mb - mh + 6, 2, mh - 8, col); box(pg, tx + 1, mb - mh + 6, 1, mh - 8, ink);
  box(pg, tx - 1, mb - 8 - Math.round((t * 30) % (mh - 16)), 2, 5, '#ffffff');
  // dish on the left, sweeping, with a visible back shell
  const dy = mb - 58, sw = Math.round(Math.sin(t * 1.4) * 2);
  box(pg, tx - 18, dy - 1, 10, 3, ink); box(pg, tx - 18, dy, 10, 1, '#8aa3ba');
  for (let i = -9; i <= 9; i++) { const x = tx - 24 - Math.round((81 - i * i) / 14) + sw; box(pg, x + 2, dy + i - 2, 6, 1, ink); box(pg, x + 3, dy + i - 2, 4, 1, '#34465a'); }
  for (let i = -9; i <= 9; i++) {
    const x = tx - 24 - Math.round((81 - i * i) / 14) + sw;
    box(pg, x - 1, dy + i, 6, 1, ink); box(pg, x, dy + i, 4, 1, Math.abs(i) > 6 ? '#7d98b2' : i < -2 ? '#ffffff' : '#dfe8f0');
  }
  box(pg, tx - 32 + sw, dy - 1, 4, 3, ink); box(pg, tx - 31 + sw, dy, 2, 1, col);
  // crown pod (3/4 block) + beacon
  const cy = mb - mh;
  blk(pg, tx - 9, cy + 1, 16, 10, 5, STEEL);
  box(pg, tx - 6, cy - 7, 10, 5, ink); box(pg, tx - 5, cy - 6, 8, 3, col); box(pg, tx - 4, cy - 6, 3, 1, '#ffffff');
  box(pg, tx - 1, cy - 24, 3, 10, ink); box(pg, tx, cy - 23, 1, 9, '#c9d6e2');
  const blink = Math.floor(t * 3) % 2;
  box(pg, tx - 2, cy - 28, 5, 5, ink); box(pg, tx - 1, cy - 27, 3, 3, blink ? col : '#ffffff');
  // owner banner on the right side of the mast
  const fx = tx + 9, fy = mb - 44, wave = Math.floor(t * 4) % 2;
  box(pg, fx - 1, fy - 22, 3, 25, ink); box(pg, fx, fy - 21, 1, 23, '#c9d6e2'); box(pg, fx + 1, fy - 21, 16, 12, ink);
  if (own > 0) { box(pg, fx + 1, fy - 20, 15, 5, '#e0262e'); box(pg, fx + 1, fy - 15, 15, 5, '#f2f2f2'); if (wave) box(pg, fx + 14, fy - 20, 2, 10, 'rgba(0,0,0,0.25)'); }
  else if (own < 0) { box(pg, fx + 1, fy - 20, 15, 10, '#5a1a22'); disc(pg, fx + 8, fy - 15, 3, '#ff3a4a'); disc(pg, fx + 9, fy - 15, 2, '#1a0a0c'); if (wave) box(pg, fx + 14, fy - 20, 2, 10, 'rgba(0,0,0,0.3)'); }
  else { box(pg, fx + 1, fy - 20, 15, 10, '#ffd24a'); for (let i = 0; i < 4; i++) box(pg, fx + 2 + i * 4, fy - 20, 2, 10, '#1a1e26'); }
  // capture bar
  const bw = 56, by = cy - 40, c = Math.abs(o.cap || 0) / 100;
  box(pg, tx - bw / 2 - 1, by, bw + 2, 7, ink); box(pg, tx - bw / 2, by + 1, bw, 5, '#192330');
  box(pg, tx - bw / 2, by + 1, Math.round(bw * c), 5, (o.cap || 0) >= 0 ? '#45e3ff' : '#ff4d6a');
  box(pg, tx - bw / 2, by + 1, Math.round(bw * c), 1, '#ffffff');
  box(pg, tx - 1, by - 2, 2, 11, '#c9d6e2');
}

// Infinite-mode spawn point: Gerhana rift gate. Faces left. o: { t, wave }
export function drawRift(pg, bx, gy, o) {
  const ink = '#0a0607', t = o.t, red = '#ff3a4a';
  for (let i = 0; i < 6; i++) box(pg, bx - 50 + i * 3, gy + i, 108, 1, `rgba(0,0,0,${0.42 - i * 0.06})`);
  blk(pg, bx - 54, gy, 104, 7, 10, GSLAB);
  for (let x = bx - 52; x < bx + 46; x += 6) { box(pg, x, gy - 6, 3, 2, '#7a1a22'); box(pg, x + 1, gy - 4, 3, 2, '#7a1a22'); }
  const base = gy - 9;
  // two obsidian shards framing the portal (the taller one stands behind)
  for (const s of [1, -1]) {
    const px = bx + s * 34, h = s < 0 ? 100 : 114;
    const wf = (y) => 16 - 9 * (y / h) + ((y >> 3) % 2) * 2;
    tpz(pg, px, base, h, 6, wf, OBS);
    spike(pg, px + 3, base - h - 2, 8, 14, OBS);
    for (let y = 8; y < h - 6; y++) { const vx = px - 2 + (((y >> 2) + s) % 3) - 1; if ((y >> 3) % 3 !== 2) box(pg, vx, base - y, 1, 1, '#7a1a2a'); }
    for (let y = base - 14; y > base - h + 6; y -= 13) { box(pg, px - 2, y - 1, 5, 7, ink); box(pg, px - 1, y, 3, 5, Math.floor(t * 3 + y) % 3 ? '#ff8a3a' : '#ffd06a'); }
    dither(pg, px - 7, base - 6, 14, 6, OBS.lo);
  }
  // portal ring: back rim for thickness, front rim, recessed void
  const ph = 46, pw = 18, pcy = base - ph - 2;
  oval(pg, bx + 5, pcy - 5, pw + 6, ph + 6, ink); oval(pg, bx + 5, pcy - 5, pw + 5, ph + 5, OBS.sideLo);
  oval(pg, bx, pcy, pw + 6, ph + 6, ink); oval(pg, bx, pcy, pw + 5, ph + 5, OBS.front);
  for (let dy = -ph - 4; dy <= 0; dy++) { const hw = Math.round((pw + 5) * Math.sqrt(1 - (dy * dy) / ((ph + 5) * (ph + 5)))); box(pg, bx - hw, pcy + dy, 2, 1, OBS.hi); }
  for (let a = 0; a < 360; a += 30) { const r = (a * Math.PI) / 180; box(pg, bx + Math.round(Math.cos(r) * (pw + 3)), pcy + Math.round(Math.sin(r) * (ph + 3)), 2, 2, (Math.floor(t * 2) + a / 30) % 4 ? '#7a1a2a' : red); }
  oval(pg, bx, pcy, pw, ph, ink); oval(pg, bx, pcy, pw - 1, ph - 1, OBS.lo);
  oval(pg, bx + 3, pcy - 3, pw - 3, ph - 3, '#1a060a');
  for (let k = 0; k < 3; k++) {
    const f = ((t * 0.7 + k / 3) % 1), rh = Math.round((ph - 4) * f), rw = Math.round((pw - 4) * f);
    const c = f > 0.66 ? red : f > 0.33 ? '#c42438' : '#6a1420';
    for (let a = 0; a < 40; a++) { const ang = (a / 40) * Math.PI * 2; box(pg, bx + 3 + Math.round(Math.cos(ang) * rw), pcy - 3 + Math.round(Math.sin(ang) * rh), 2, 1, c); }
  }
  disc(pg, bx + 3, pcy - 3, 4, Math.floor(t * 2) % 2 ? '#ffd06a' : red);
  // arc between shard tips
  for (let x = -30; x <= 30; x += 2) {
    const j = Math.round(Math.sin(x * 0.5 + t * 14) * 2);
    box(pg, bx + x + 2, base - 112 - Math.round((30 * 30 - x * x) / 70) + j, 2, 1, Math.floor(t * 10) % 3 ? red : '#ffd06a');
  }
  if (o.text && o.wave) o.text(pg, `GELOMBANG ${o.wave}`, bx - 34, gy - 160, 1, red, '#000');
}
