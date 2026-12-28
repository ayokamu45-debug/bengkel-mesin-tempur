// v11 ARENA (js/arena.js): the battlefield backdrop, painted pixel by pixel once per biome, then only slid.
// sky (dithered glow) -> cloud banks -> 3 skylines fading into haze -> props along the back curb -> ground.
// Ground and props are painted for the whole field (no repeats): our side is a base, the far side is Gerhana land.
const TW = 1024, SW = 1240, SH = 330, GH = 250, PH = 92;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const pack = (c) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
const mixc = (a, b, k) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k));
const lerpRamp = (stops, n) => Array.from({ length: n }, (_, i) => { const f = (i / (n - 1)) * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(f)); return mixc(hex(stops[j]), hex(stops[j + 1]), f - j); });
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const by4 = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const hash2 = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 144269); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// g: ground tones dark -> light. st: structure tones dark -> light. lit: window / lamp colours.
export const BIO = {
  concrete: { sky: ['#050811', '#0a1220', '#122036', '#1e3550', '#34536e', '#5f8299'], sun: { x: 0.72, y: 0.3, r: 15, c: '#e6eef5', d: '#a9bccb', moon: 1, g: 0.16 }, stars: 1, cl: ['#0f1a2a', '#1a2b40', '#2c4660', '#4a6a85'],
    st: ['#0b121c', '#16212f', '#263547', '#3a4d62', '#5d748b'], lit: ['#ffd37a', '#45e3ff'], far: ['city', 'cityhall', 'base'], g: ['#14181e', '#20262e', '#2c343d', '#39424c', '#48535e', '#5e6b77'], gk: 'plate', line: '#e2ad2b' },
  ruins: { sky: ['#0e0809', '#1f1012', '#3a1a17', '#66301f', '#a35330', '#e39a55'], sun: { x: 0.7, y: 0.72, r: 21, c: '#ffe0a0', d: '#ffae5a', g: 0.36 }, cl: ['#24100f', '#43201a', '#7c3d26', '#c9743f'],
    st: ['#120b0b', '#221614', '#38251f', '#54392d', '#7f5a42'], lit: ['#ff8a3a', '#ffd06a'], far: ['broken', 'brokenhi', 'port'], g: ['#191412', '#28201c', '#382e28', '#483c33', '#5a4c40', '#756453'], gk: 'asphalt', line: '#c88a4a' },
  snow: { sky: ['#13233c', '#223c5c', '#3b5f82', '#648aaa', '#9bbacf', '#d8e8f1'], sun: { x: 0.24, y: 0.46, r: 13, c: '#ffffff', d: '#e6f3fb', g: 0.3 }, cl: ['#46688a', '#7597b3', '#abc6d8', '#e6f1f7'],
    st: ['#22344a', '#38516b', '#587590', '#8aa5bb', '#e2eef5'], lit: ['#ffd37a', '#9ff0ff'], far: ['peaks', 'peakslo', 'pines'], g: ['#5b7389', '#7c93a7', '#9db1c1', '#b9c9d5', '#d1dee7', '#eef6fa'], gk: 'snow', line: '#45a9d6' },
  desert: { sky: ['#2a1420', '#542322', '#8c4025', '#c46c33', '#eba556', '#fbdb98'], sun: { x: 0.76, y: 0.56, r: 22, c: '#fff8dc', d: '#ffe0a0', g: 0.34 }, cl: ['#7c3a26', '#b25f33', '#e29a57', '#fbd595'],
    st: ['#2e1a16', '#4c2c20', '#73462d', '#a16a40', '#d49a60'], lit: ['#ffd06a', '#fff0c0'], far: ['mesa', 'dunes', 'factory'], g: ['#3d2c20', '#5b4430', '#7a5e42', '#967652', '#b18f64', '#cfb07f'], gk: 'sand', line: '#ffd34a' },
  jungle: { sky: ['#06110f', '#0c1f1a', '#173528', '#2c5639', '#558152', '#a3bd7c'], sun: { x: 0.3, y: 0.42, r: 15, c: '#f4f6cf', d: '#d0dba0', moon: 1, g: 0.28 }, stars: 1, cl: ['#122a20', '#22452f', '#406a45', '#7a9c64'],
    st: ['#07110c', '#10211a', '#1d3727', '#325636', '#55804a'], lit: ['#7dff8a', '#ffd37a'], far: ['hills', 'canopy', 'trunks'], g: ['#18160f', '#282417', '#3a3320', '#4d442b', '#625638', '#7d6f4a'], gk: 'mud', line: '#c8b040' },
  neon: { sky: ['#050310', '#0d0820', '#1c0f3c', '#38185f', '#682a86', '#b0509c'], sun: { x: 0.8, y: 0.3, r: 18, c: '#f0c8ff', d: '#b478e0', moon: 1, ring: 1, g: 0.2 }, stars: 1, cl: ['#180c34', '#2c1652', '#542878', '#9240a0'],
    st: ['#08060f', '#12101f', '#201b36', '#352e54', '#564b80'], lit: ['#ff3ad8', '#45e3ff'], far: ['tall', 'tallneon', 'highway'], g: ['#0c0d14', '#151722', '#1f2230', '#2b2f41', '#3a3f55', '#515873'], gk: 'wet', line: '#ff3ad8' },
  ash: { sky: ['#0b0404', '#1d0806', '#3d0f09', '#73200d', '#b8431a', '#f48a35'], sun: { x: 0.22, y: 0.62, r: 16, c: '#ffd08a', d: '#ff8a3a', g: 0.26 }, cl: ['#180706', '#33100b', '#642012', '#ad431d'],
    st: ['#0c0605', '#1a0d0a', '#2e1712', '#48261c', '#6e3b29'], lit: ['#ff5a1a', '#ffb02a'], far: ['volcano', 'spires', 'plant'], g: ['#120d0c', '#1e1715', '#2c2320', '#3b302b', '#4c3f39', '#63544c'], gk: 'lava', line: '#ff6a2a' },
  toxic: { sky: ['#080d07', '#121c0b', '#223312', '#3c541b', '#6a8528', '#b4c653'], sun: { x: 0.66, y: 0.48, r: 16, c: '#f6ffc0', d: '#d8ee7a', g: 0.28 }, cl: ['#1a290f', '#304818', '#557325', '#93ad44'],
    st: ['#0c120a', '#182213', '#29371e', '#40532b', '#66793f'], lit: ['#b4ff3a', '#ffd34a'], far: ['cooling', 'refinery', 'drums'], g: ['#12160f', '#1e2418', '#2c3423', '#3b452e', '#4c573b', '#66724e'], gk: 'toxic', line: '#c6ff3a' },
  // v13 EVENT BOSS: a broken moon drifting beside our ship
  orbit: { sky: ['#03020a', '#070515', '#0e0a26', '#1a123f', '#33205f', '#6a3f94'], sun: { x: 0.74, y: 0.2, r: 27, c: '#bfe6ff', d: '#5f8fd0', moon: 1, ring: 1, g: 0.2 }, stars: 1, cl: ['#0c0822', '#160f38', '#291b58', '#4a2f80'],
    st: ['#0a0714', '#161024', '#271d3a', '#443459', '#7a6590'], lit: ['#8afff0', '#ff5cf0'], far: ['mesa', 'spires', 'dunes'], g: ['#14101d', '#221b2f', '#342a44', '#493c5b', '#625377', '#85759a'], gk: 'moon', line: '#ff5cf0' },
};

// ---- a wrapping pixel buffer ----
function buffer(w, h, wrap = true) {
  const d = new Uint32Array(w * h);
  const B = {
    w, h, d,
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= h) return; if (wrap) x = ((x % w) + w) % w; else if (x < 0 || x >= w) return; d[y * w + x] = c; },
    get(x, y) { x = wrap ? ((x % w) + w) % w : x; return x < 0 || x >= w || y < 0 || y >= h ? 0 : d[y * w + x]; },
    rect(x, y, ww, hh, c) { x = Math.round(x); y = Math.round(y); ww = Math.round(ww); hh = Math.round(hh); for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) B.set(x + i, y + j, c); },
    line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) B.rect(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, t, t, c); },
    // lit ball: tones dark -> light, light from lx,-1
    ball(cx, cy, r, tones, lx = -0.6, sq = 1) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const q = (i * i + j * j) / (r * r); if (q > 1) continue;
        const v = ((i / r) * lx - (j / r) * 0.8) * 0.5 + 0.5 + by4(Math.round(cx + i) & 3, Math.round(cy + j) & 3) * 0.16;
        B.set(cx + i, cy + j * sq, tones[clamp(Math.floor(v * tones.length), 0, tones.length - 1)]);
      }
    },
    canvas() { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.putImageData(new ImageData(new Uint8ClampedArray(d.buffer), w, h), 0, 0); return c; },
  };
  return B;
}

function paintSky(P, r) {
  const b = buffer(SW, SH, false), N = 26, ramp = lerpRamp(P.sky, N).map(pack), S = P.sun;
  const sx = SW / 2 + (S.x - 0.5) * 620, sy = SH - 190 + S.y * 170;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const dx = (x - sx) / 300, dy = (y - sy) / 150, base = Math.pow(y / SH, 1.55);
    const v = base + S.g * Math.exp(-(dx * dx + dy * dy) * 1.6);
    b.d[y * SW + x] = ramp[clamp(Math.floor(v * N + by4(x, y) * 1.1), 0, N - 1)];
  }
  if (P.stars) for (let i = 0; i < 260; i++) {
    const x = Math.floor(r() * SW), y = Math.floor(Math.pow(r(), 1.5) * SH * 0.6), k = r(), c = pack(k < 0.15 ? [255, 255, 255] : k < 0.5 ? [165, 186, 210] : [92, 110, 135]);
    b.set(x, y, c); if (k < 0.04) { b.set(x - 1, y, c); b.set(x + 1, y, c); b.set(x, y - 1, c); b.set(x, y + 1, c); }
  }
  const C = pack(hex(S.c)), D = pack(hex(S.d)), M = pack(mixc(hex(S.d), hex(P.sky[3]), 0.35));
  if (S.ring) for (let i = -34; i < 0; i++) b.rect(sx + i, sy + i * 0.24, 1, 2, D);
  b.ball(sx, sy, S.r, S.moon ? [M, D, D, C, C] : [D, C, C, C], -0.4);
  if (S.moon) for (const [cx, cy, cr] of [[-4, -3, 3], [5, 2, 4], [-2, 7, 2], [3, -8, 2], [-9, 3, 2]]) b.ball(sx + cx, sy + cy, cr, [D, M], 0.6);
  if (S.ring) for (let i = -34; i <= 34; i++) { if (i < -S.r + 2 || i > -6) b.rect(sx + i, sy + i * 0.24 + (i > -S.r && i < S.r ? 4 : 0), 1, 2, i % 3 ? D : C); }
  return b.canvas();
}

function paintClouds(P, r) {
  const b = buffer(TW, 150), T = P.cl.map((c) => pack(hex(c))), lx = P.sun.x > 0.5 ? 0.6 : -0.6;
  for (let n = 0; n < 11; n++) {
    const y = 26 + (n / 10) * 108, far = n / 10, L = (150 - far * 60) * (0.6 + r() * 0.8), cx = r() * TW, hh = 15 - far * 8;
    for (let k = 0; k < 16; k++) { const f = r() * 2 - 1, R = Math.max(2, Math.round(hh * (1 - f * f) * (0.55 + r() * 0.6))); b.ball(cx + (f * L) / 2, y - R * 0.3, R, T, lx); }
    // flat, ragged underside
    for (let i = -L / 2; i < L / 2; i++) { const e = Math.round(noise((cx + i) * 0.09, n, 9) * 4); for (let j = 0; j < 16; j++) if (j > e - 1) b.set(cx + i, y + j, 0); b.set(cx + i, y + e - 1, T[0]); }
  }
  return b.canvas();
}

// ---- SKYLINES. Each painter fills a wrapping tile; haze is mixed in afterwards. ----
const T5 = (P) => P.st.map((c) => pack(hex(c)));
function building(b, x, w, h, S, P, r, o = {}) {
  const base = b.h, lit = P.lit.map((c) => pack(hex(c))), right = P.sun.x > 0.5, sd = Math.max(3, Math.round(w * 0.24)), seed = Math.floor(r() * 9999);
  const top = (i) => base - h + (o.broken ? Math.round(noise(i * 0.22, 3, seed) * h * 0.34 + (hash2(i >> 1, 1, seed) * 5)) : 0);
  const face = (i) => (right ? i >= w - sd : i < sd);
  const floor = o.floor || 7, wx = o.wx || 5, litP = o.lit ?? 0.16, band = r() < 0.4;
  for (let i = 0; i < w; i++) {
    const t = top(i), L = face(i);
    for (let y = t; y < base; y++) {
      const q = y - (base - h), fl = q % floor, col = i % wx;
      let c = L ? S[3] : S[2];
      if (fl === 0) c = L ? S[4] : S[3];
      if (fl >= 2 && fl <= 4 && col >= 1 && col <= wx - 3 && i > 1 && i < w - 2 && q > 5) {
        const on = hash2(Math.floor(i / wx), Math.floor(q / floor), seed), row = hash2(3, Math.floor(q / floor), seed);
        c = on < litP + (row < 0.1 && !o.broken ? 0.45 : 0) ? lit[on < 0.05 ? 1 : 0] : L ? S[1] : S[0];
      }
      if (band && !o.broken && (i === (w >> 1) || i === (w >> 1) + 1)) c = S[1];
      if (i === 0 || i === w - 1) c = right === (i > 0) ? S[4] : S[1];
      if (y === t) c = S[4]; else if (y === t + 1 && !o.broken) c = S[3];
      b.set(x + i, y, c);
    }
    if (o.broken && hash2(i, 5, seed) < 0.1) b.rect(x + i, t - 3 - hash2(i, 6, seed) * 6, 1, 7, S[1]);
  }
  if (o.broken) {
    for (let k = 0; k < 2; k++) if (r() < 0.75) { // blown-out floors with the inside showing
      const hx = x + w * (0.15 + r() * 0.5), hy = base - h * (0.2 + r() * 0.4), hw = 5 + r() * w * 0.3, hh = 8 + r() * 12;
      for (let j = -hh / 2; j < hh / 2; j++) { const e = (hw / 2) * Math.sqrt(1 - (4 * j * j) / (hh * hh)) + hash2(Math.floor(j), 2, seed) * 2; b.rect(hx - e, hy + j, e * 2, 1, Math.round(j) % 6 === 0 ? S[3] : S[0]); }
      if (r() < 0.4) { b.rect(hx - 3, hy + hh / 2 - 4, 6, 3, lit[0]); b.rect(hx - 1, hy + hh / 2 - 6, 3, 4, lit[1]); }
    }
    return;
  }
  const t = base - h;
  if (r() < 0.55) { const k = 4 + r() * w * 0.3, u = 4 + r() * 6, xx = x + 2 + r() * (w - k - 4); b.rect(xx, t - u, k, u, S[2]); b.rect(xx, t - u, k, 1, S[4]); b.rect(right ? xx + k - 2 : xx, t - u, 2, u, S[3]); }
  if (r() < 0.45) { const ax = x + w * (0.25 + r() * 0.5), ah = 8 + r() * 14; b.rect(ax, t - ah, 1, ah, S[3]); b.rect(ax - 2, t - ah * 0.6, 5, 1, S[3]); b.rect(ax, t - ah - 1, 1, 2, pack([255, 77, 106])); }
}
function ridge(b, P, r, S, o) { // faceted mountains
  const base = b.h, seed = Math.floor(r() * 999), right = P.sun.x > 0.5;
  for (let n = 0; n < o.n; n++) {
    const cx = ((n + 0.5 + (r() - 0.5) * 0.7) * b.w) / o.n, ph = o.h * (0.6 + r() * 0.5), pw = ph * (o.k || 1.5);
    for (let y = 0; y < ph; y++) {
      const f = y / ph, hw = (o.mesa ? pw * (f < 0.16 ? 0.5 : f < 0.5 ? 0.56 + (f - 0.16) * 0.2 : 0.62 + (f - 0.5) * 1.1) : pw * f) * (0.9 + noise(y * 0.13, n, seed) * 0.3), mid = (noise(y * 0.09, n + 40, seed) - 0.5) * hw * 0.9;
      const e0 = Math.round(-hw + noise(y * 0.3, n + 9, seed) * 4), e1 = Math.round(hw - noise(y * 0.3, n + 19, seed) * 4);
      for (let i = e0; i <= e1; i++) {
        const L = right ? i > mid : i < mid;
        let v = (L ? 0.72 : 0.3) + (noise((cx + i) * 0.16, y * (o.mesa ? 0.5 : 0.12), seed) - 0.5) * 0.5 + by4(Math.round(cx + i), y) * 0.18;
        if (o.mesa && (y % 9 < 2)) v -= 0.18;
        let c = S[clamp(Math.floor(v * 4), 0, 3)];
        if (o.snow && y < ph * (0.42 + noise((cx + i) * 0.12, n, seed) * 0.35)) c = v > 0.42 ? S[4] : S[3];
        if (i === e0 || i === e1 || (o.mesa && y === 0)) c = L || o.mesa ? S[4] : S[2];
        b.set(cx + i, base - ph + y, c);
      }
    }
    if (o.after) o.after(cx, base - ph, ph);
  }
}
function foliage(b, cx, cy, rad, S, r, n = 9, lx = -0.6) { for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad; b.ball(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.6, Math.max(2, Math.round(rad * (0.3 + r() * 0.25))), S, lx); } }
function pipeRun(b, y, S, t = 4) { b.rect(0, y, b.w, t, S[2]); b.rect(0, y, b.w, 1, S[4]); b.rect(0, y + t - 1, b.w, 1, S[0]); for (let x = 0; x < b.w; x += 32) { b.rect(x, y - 1, 3, t + 2, S[3]); b.rect(x + 1, y + t, 2, b.h - y - t, S[1]); } }
function tank(b, x, w, h, S) { // cylinder
  const base = b.h, t = [S[1], S[2], S[3], S[4], S[3], S[2], S[1], S[0]];
  for (let i = 0; i < w; i++) { const cap = Math.round(Math.sqrt(1 - ((i / w) * 2 - 1) ** 2) * w * 0.12); for (let y = base - h - cap; y < base; y++) b.set(x + i, y, (y - base + h) % 11 === 0 ? S[1] : t[clamp(Math.floor((i / w) * 8 + by4(x + i, y) * 0.8), 0, 7)]); }
}
const FAR = {
  city(b, P, r, S) { for (let x = 0; x < b.w - 8;) { const w = 18 + r() * 30; building(b, Math.round(x), Math.round(w), Math.round(38 + r() * 76), S, P, r, { floor: 6, wx: 4, lit: 0.2 }); x += w + (r() < 0.25 ? r() * 8 : -2); } },
  cityhall(b, P, r, S) {
    for (let x = 0; x < b.w - 20;) { const w = 26 + r() * 40; if (r() < 0.2) { const R = Math.round(w * 0.55); b.ball(x + R, b.h, R, S); for (let i = 0; i < R * 2; i += 7) b.rect(x + i, b.h - 6, 3, 6, S[0]); x += R * 2 + 6; continue; } building(b, Math.round(x), Math.round(w), Math.round(24 + r() * 58), S, P, r, { lit: 0.14 }); x += w + r() * 14; }
    for (const cx of [230, 720]) { b.rect(cx, b.h - 118, 4, 118, S[2]); b.rect(cx, b.h - 118, 1, 118, S[4]); for (let y = 0; y < 118; y += 6) b.line(cx, b.h - y, cx + 3, b.h - y - 5, S[1]); b.rect(cx - 52, b.h - 116, 82, 3, S[3]); b.rect(cx - 52, b.h - 116, 82, 1, S[4]); b.line(cx - 50, b.h - 116, cx + 2, b.h - 130, S[2]); b.line(cx + 28, b.h - 116, cx + 2, b.h - 130, S[2]); b.rect(cx - 40, b.h - 113, 1, 34, S[2]); b.rect(cx - 44, b.h - 79, 9, 6, S[3]); }
  },
  base(b, P, r, S) {
    const lit = P.lit.map((c) => pack(hex(c)));
    for (let x = 0; x < b.w - 30;) {
      const w = Math.round(40 + r() * 54), h = Math.round(16 + r() * 20), k = r(), xx = Math.round(x);
      if (k < 0.25) { b.rect(xx + 8, b.h - 60, 3, 60, S[2]); b.rect(xx + 22, b.h - 60, 3, 60, S[1]); for (let y = 6; y < 54; y += 12) { b.line(xx + 9, b.h - y, xx + 23, b.h - y - 11, S[1]); b.rect(xx + 8, b.h - y, 16, 1, S[2]); } b.rect(xx + 2, b.h - 74, 29, 15, S[2]); b.rect(xx + 2, b.h - 74, 29, 1, S[4]); b.rect(xx + 5, b.h - 70, 23, 5, lit[1]); b.rect(xx, b.h - 77, 33, 3, S[3]); x += 40; continue; }
      b.rect(xx, b.h - h, w, h, S[2]); b.rect(xx, b.h - h, w, 2, S[4]); b.rect(xx, b.h - 5, w, 5, S[1]); for (let i = 8; i < w; i += 12) b.rect(xx + i, b.h - h + 2, 1, h - 4, S[1]);
      if (k < 0.6) { const n = Math.floor(w / 24); for (let i = 0; i < n; i++) { const dx = xx + 6 + i * 24; b.rect(dx, b.h - 13, 17, 13, S[0]); for (let y = 0; y < 13; y += 3) b.rect(dx, b.h - 13 + y, 17, 1, S[1]); b.rect(dx + 6, b.h - 16, 5, 2, lit[0]); } }
      else { for (let i = 5; i < w - 6; i += 9) b.rect(xx + i, b.h - h + 6, 5, 3, r() < 0.6 ? lit[0] : S[0]); const dx = xx + w * 0.6; b.rect(dx, b.h - h - 12, 2, 12, S[2]); for (let j = -8; j <= 8; j++) b.rect(dx - 7 + (j * j) / 14, b.h - h - 14 + j, 3, 1, j < 0 ? S[4] : S[2]); }
      x += w + 6 + r() * 26;
    }
    for (let x = 0; x < b.w; x++) { if (x % 16 < 2) b.rect(x, b.h - 14, 1, 14, S[1]); if (x % 4 === 0) { b.set(x, b.h - 11, S[1]); b.set(x + 2, b.h - 8, S[1]); } b.set(x, b.h - 14, S[2]); }
  },
  broken(b, P, r, S) { for (let x = 0; x < b.w - 10;) { const w = 18 + r() * 34; building(b, Math.round(x), Math.round(w), Math.round(40 + r() * 74), S, P, r, { broken: 1, floor: 6, wx: 4, lit: 0.03 }); x += w + (r() < 0.4 ? r() * 14 : -2); } },
  brokenhi(b, P, r, S) { for (let x = 0; x < b.w - 20;) { const w = 28 + r() * 44; building(b, Math.round(x), Math.round(w), Math.round(30 + r() * 66), S, P, r, { broken: 1, floor: 8, wx: 6, lit: 0.02 }); x += w + 8 + r() * 34; } heaps(b, r, S, 16); },
  port(b, P, r, S) {
    heaps(b, r, S, 22);
    for (const gx of [120, 610]) { for (const o of [0, 44]) { b.rect(gx + o, b.h - 84, 5, 84, S[2]); b.rect(gx + o, b.h - 84, 1, 84, S[4]); } b.line(gx + 2, b.h - 40, gx + 46, b.h - 80, S[2], 2); b.rect(gx - 48, b.h - 90, 136, 6, S[3]); b.rect(gx - 48, b.h - 90, 136, 1, S[4]); for (let i = 0; i < 136; i += 8) b.line(gx - 48 + i, b.h - 90, gx - 44 + i, b.h - 85, S[1]); b.rect(gx + 10, b.h - 100, 18, 10, S[2]); b.rect(gx - 30, b.h - 84, 1, 30, S[1]); b.rect(gx - 38, b.h - 54, 17, 9, S[3]); }
    for (let i = 0; i < 20; i++) { const x = r() * b.w, lv = Math.floor(r() * 2), c = [['#5a2c22', '#87462f'], ['#2a4450', '#44697a'], ['#5c4a22', '#8c7338']][i % 3].map((q) => pack(mixc(hex(q), hex(P.st[1]), 0.25))); const y = b.h - 12 - lv * 12; b.rect(x, y, 30, 12, c[0]); b.rect(x, y, 30, 1, c[1]); for (let k = 2; k < 30; k += 3) b.rect(x + k, y + 2, 1, 9, S[1]); }
  },
  peaks(b, P, r, S) { ridge(b, P, r, S, { n: 6, h: 118, k: 1.15, snow: 1 }); },
  peakslo(b, P, r, S) { ridge(b, P, r, S, { n: 8, h: 74, k: 1.4, snow: 1, after: (cx, y) => { if (r() < 0.35) { b.rect(cx, y - 20, 2, 22, S[1]); b.ball(cx - 1, y - 22, 5, [S[1], S[3], S[4]]); b.rect(cx, y - 29, 1, 2, pack([255, 77, 106])); } } }); },
  pines(b, P, r, S) {
    for (let i = 0; i < 74; i++) { const cx = r() * b.w, h = 26 + r() * 40, w = h * 0.4; for (let y = 0; y < h; y++) { const f = y / h, tier = (f * 5) % 1, hw = Math.max(1, (w / 2) * (f * 0.75 + tier * 0.3)); for (let q = -hw; q <= hw; q++) b.set(cx + q, b.h - h + y - 3, tier < 0.3 && q < hw * 0.5 ? S[4] : q < -hw * 0.2 ? S[2] : S[q > hw * 0.5 ? 0 : 1]); } }
    for (let x = 0; x < b.w; x++) { const y = 7 + noise(x * 0.03, 1, 4) * 9; b.rect(x, b.h - y, 1, y, S[4]); b.rect(x, b.h - y + 3, 1, y, S[3]); }
  },
  mesa(b, P, r, S) { ridge(b, P, r, S, { n: 5, h: 92, k: 1.0, mesa: 1 }); },
  dunes(b, P, r, S) {
    for (let k = 0; k < 3; k++) for (let x = 0; x < b.w; x++) { const f = (x / b.w) * 6.283, y = 46 - k * 14 + Math.sin(f * (2 + k) + k * 2) * 13 + Math.sin(f * 5 + k) * 4, sl = Math.cos(f * (2 + k) + k * 2); for (let j = 0; j < y; j++) { const v = 0.55 - sl * 0.3 * (P.sun.x > 0.5 ? -1 : 1) - (j / y) * 0.0 + (noise(x * 0.05, (y - j) * 0.4, k) - 0.5) * 0.25 + by4(x, j) * 0.2; b.set(x, b.h - y + j, j < 1 ? S[4] : S[clamp(Math.floor(v * 4.6), 1, 4)]); } }
    for (const x of [200, 640, 860]) { tank(b, x, 24, 30, S); b.rect(x + 28, b.h - 74, 5, 74, S[2]); b.rect(x + 28, b.h - 74, 1, 74, S[4]); b.rect(x + 27, b.h - 75, 7, 2, S[4]); b.rect(x + 29, b.h - 80, 3, 5, pack(hex(P.lit[0]))); }
  },
  factory(b, P, r, S) {
    const lit = pack(hex(P.lit[0]));
    for (let x = 0; x < b.w - 40;) { const w = Math.round(52 + r() * 54), h = Math.round(20 + r() * 20), xx = Math.round(x); b.rect(xx, b.h - h, w, h, S[2]); for (let i = 0; i < w; i++) { const s = i % 16, u = Math.round(8 - s * 0.5); b.rect(xx + i, b.h - h - u, 1, u, s < 2 ? S[4] : S[3]); if (i % 5 === 0) b.rect(xx + i, b.h - h + 1, 1, h, S[1]); } for (let i = 6; i < w - 8; i += 12) { b.rect(xx + i, b.h - h + 6, 7, 5, r() < 0.5 ? lit : S[0]); } const c = xx + w * 0.7; tank(b, c, 9, h + 34, S); b.rect(c - 1, b.h - h - 36, 11, 3, S[4]); x += w + 18 + r() * 40; }
    pipeRun(b, b.h - 16, S);
  },
  hills(b, P, r, S) { for (let k = 0; k < 3; k++) for (let x = 0; x < b.w; x++) { const f = (x / b.w) * 6.283, y = 88 - k * 24 + Math.sin(f * (2 + k) + k) * 16 + Math.sin(f * 7 + k * 3) * 5 + noise(x * 0.2, k, 6) * 6; for (let j = 0; j < y; j++) b.set(x, b.h - y + j, S[clamp(Math.floor((0.75 - k * 0.12 - j / 160 + (noise(x * 0.14, j * 0.14, k) - 0.5) * 0.5) * 5), 0, 4)]); } },
  canopy(b, P, r, S) { for (let i = 0; i < 40; i++) { const x = r() * b.w, h = 40 + r() * 38; b.rect(x, b.h - h, 3, h, S[0]); foliage(b, x, b.h - h, 13 + r() * 9, S, r, 9); } for (let i = 0; i < 60; i++) b.ball(r() * b.w, b.h - 4 - r() * 14, 5 + Math.round(r() * 5), S.slice(0, 4)); },
  trunks(b, P, r, S) {
    const sx = 520; // overgrown step temple
    for (let k = 0; k < 6; k++) { const w = 110 - k * 17, y = b.h - 10 - k * 9; b.rect(sx - w / 2, y, w, 10, S[2]); b.rect(sx - w / 2, y, w, 1, S[4]); for (let i = 4; i < w; i += 9) b.rect(sx - w / 2 + i, y + 2, 1, 7, S[1]); } b.rect(sx - 7, b.h - 52, 14, 10, S[0]); b.rect(sx - 3, b.h - 48, 6, 6, pack(hex(P.lit[0])));
    for (let i = 0; i < 13; i++) { const x = r() * b.w, h = 74 + r() * 26, w = 7 + r() * 8; for (let y = 0; y < h; y++) { const f = y / h, ww = w * (1 + Math.max(0, f - 0.8) * 3.4), o = Math.sin(y * 0.06 + i) * 2; for (let q = 0; q < ww; q++) b.set(x - ww / 2 + q + o, b.h - h + y, S[clamp(Math.floor((1 - q / ww) * 3 + noise(q * 0.7, y * 0.12, i) * 1.4 - 0.4), 0, 3)]); } foliage(b, x, b.h - h - 2, 22, S, r, 13); for (let v = 0; v < 4; v++) { const vx = x + (r() - 0.5) * 40, vl = 14 + r() * 34; b.rect(vx, b.h - h, 1, vl, S[2]); b.rect(vx - 1, b.h - h + vl, 3, 2, S[3]); } }
    for (let i = 0; i < 70; i++) b.ball(r() * b.w, b.h - 2 - r() * 6, 3 + Math.round(r() * 4), S);
  },
  tall(b, P, r, S) { for (let x = 0; x < b.w - 6;) { const w = 14 + r() * 22; building(b, Math.round(x), Math.round(w), Math.round(56 + r() * 82), S, P, r, { floor: 5, wx: 4, lit: 0.3 }); x += w - 1; } },
  tallneon(b, P, r, S) {
    const lit = P.lit.map((c) => pack(hex(c))), W = pack([255, 255, 255]);
    for (let x = 0; x < b.w - 20;) { const w = Math.round(24 + r() * 32), h = Math.round(44 + r() * 66), xx = Math.round(x), c = lit[r() < 0.5 ? 0 : 1]; building(b, xx, w, h, S, P, r, { floor: 6, wx: 5, lit: 0.22 }); const k = r(); if (k < 0.4) { b.rect(xx + 3, b.h - h + 8, 8, h * 0.55, S[0]); for (let y = 0; y < h * 0.55 - 6; y += 8) { b.rect(xx + 5, b.h - h + 10 + y, 4, 1, c); b.rect(xx + 5, b.h - h + 13 + y, 4, 1, c); b.rect(xx + 5 + (y % 3), b.h - h + 10 + y, 1, 5, W); } } else if (k < 0.7) { b.rect(xx + 4, b.h - h - 13, w - 8, 12, S[0]); b.rect(xx + 4, b.h - h - 13, w - 8, 1, c); b.rect(xx + 4, b.h - h - 2, w - 8, 1, c); for (let i = 7; i < w - 8; i += 4) b.rect(xx + i, b.h - h - 10, 2, 6, i % 8 ? c : W); } else { b.rect(xx, b.h - h, 1, h, c); b.rect(xx + w - 1, b.h - h, 1, h, c); b.rect(xx, b.h - h, w, 1, c); } x += w + 4 + r() * 18; }
  },
  highway(b, P, r, S) {
    const lit = P.lit.map((c) => pack(hex(c)));
    for (let x = 0; x < b.w - 20;) { const w = Math.round(28 + r() * 36), h = Math.round(14 + r() * 16), xx = Math.round(x); b.rect(xx, b.h - h, w, h, S[1]); b.rect(xx, b.h - h, w, 1, S[3]); const c = lit[r() < 0.5 ? 0 : 1]; b.rect(xx + 3, b.h - h + 3, w - 6, 4, c); b.rect(xx + 5, b.h - h + 4, w - 12, 1, pack([255, 255, 255])); for (let i = 3; i < w - 6; i += 8) b.rect(xx + i, b.h - 6, 5, 6, S[0]); x += w + 6; }
    const y = b.h - 46; for (let x = 8; x < b.w; x += 128) { b.rect(x, y + 10, 11, 36, S[2]); b.rect(x, y + 10, 2, 36, S[4]); b.rect(x - 6, y + 9, 23, 5, S[2]); }
    b.rect(0, y, b.w, 10, S[2]); b.rect(0, y, b.w, 1, S[4]); b.rect(0, y + 8, b.w, 2, S[0]); for (let x = 0; x < b.w; x += 8) b.rect(x, y - 3, 1, 3, S[3]); b.rect(0, y - 3, b.w, 1, lit[1]); for (let x = 20; x < b.w; x += 64) { b.rect(x, y - 18, 1, 15, S[3]); b.rect(x, y - 18, 6, 1, S[3]); b.rect(x + 4, y - 17, 3, 2, lit[0]); }
  },
  volcano(b, P, r, S) {
    const L = P.lit.map((c) => pack(hex(c))); ridge(b, P, r, S, { n: 7, h: 54, k: 1.8 });
    for (const [vx, vh] of [[300, 122], [820, 92]]) { for (let y = 0; y < vh; y++) { const hw = 12 + Math.pow(y / vh, 1.35) * vh * 0.95; for (let i = -hw; i <= hw; i++) { const v = 0.5 + (i / hw) * (P.sun.x > 0.5 ? 0.3 : -0.3) + (noise((vx + i) * 0.12, y * 0.05, 7) - 0.5) * 0.6; b.set(vx + i, b.h - vh + y, Math.abs(i) >= hw - 1 ? S[4] : S[clamp(Math.floor(v * 4), 0, 3)]); } } for (const [o, sl, n] of [[-5, -0.35, 0.8], [3, 0.12, 1], [9, 0.5, 0.6]]) for (let y = 0; y < vh * n; y++) { const x = vx + o + y * sl + Math.sin(y * 0.17 + o) * 3; b.rect(x, b.h - vh + y, y < 20 ? 3 : 2, 1, y % 9 < 5 ? L[1] : L[0]); } b.rect(vx - 11, b.h - vh - 1, 23, 3, L[1]); }
  },
  spires(b, P, r, S) { const L = P.lit.map((c) => pack(hex(c))); for (let i = 0; i < 34; i++) { const cx = r() * b.w, h = 24 + r() * 56, w = 7 + r() * 14, lean = (r() - 0.5) * 14; for (let y = 0; y < h; y++) { const f = y / h, hw = (w / 2) * (0.12 + f) * (0.85 + noise(y * 0.3, i, 3) * 0.4); for (let q = -hw; q <= hw; q++) b.set(cx + q + lean * (1 - f), b.h - h + y, q < -hw * 0.25 ? S[3] : q < hw * 0.35 ? S[2] : S[1]); } if (i % 3 === 0) for (let y = h * 0.4; y < h; y++) b.set(cx + Math.sin(y * 0.5) * 2, b.h - h + y, L[y % 4 < 2 ? 0 : 1]); } heaps(b, r, S, 12); },
  plant(b, P, r, S) { const L = P.lit.map((c) => pack(hex(c))); heaps(b, r, S, 16); for (let i = 0; i < 6; i++) { const x = Math.round((i + 0.2 + r() * 0.4) * (b.w / 6)), h = Math.round(38 + r() * 20); b.rect(x, b.h - h, 40, h, S[2]); b.rect(x, b.h - h, 40, 2, S[4]); b.rect(x, b.h - h, 3, h, S[3]); for (let y = 8; y < h - 4; y += 9) { b.rect(x + 7, b.h - h + y, 26, 4, S[0]); b.rect(x + 8, b.h - h + y + 1, 24, 2, L[(y / 9) & 1 ? 0 : 1]); } tank(b, x + 26, 10, h + 26, S); b.rect(x + 25, b.h - h - 28, 12, 3, S[4]); } pipeRun(b, b.h - 14, S, 5); },
  cooling(b, P, r, S) { for (let i = 0; i < 7; i++) { const cx = (i + 0.4) * (b.w / 7) + r() * 40, h = 74 + r() * 34, w = 44 + r() * 14; for (let y = 0; y < h; y++) { const t = y / h, hw = (w / 2) * (0.68 + 0.5 * Math.pow(Math.abs(t - 0.36) / 0.64, 1.7)); for (let q = -hw; q <= hw; q++) b.set(cx + q, b.h - h + y, y < 2 ? S[4] : S[clamp(Math.floor((1 - (q / hw + 1) / 2) * 4 + by4(Math.round(cx + q), y) * 0.9 + (P.sun.x > 0.5 ? -0.2 : 0.3)), 0, 4)]); } b.rect(cx - w * 0.3, b.h - h + 8, w * 0.6, 3, pack([200, 60, 60])); } },
  refinery(b, P, r, S) { const L = P.lit.map((c) => pack(hex(c))); for (let x = 0; x < b.w - 30;) { const k = r(); if (k < 0.45) { const w = Math.round(20 + r() * 18); tank(b, Math.round(x), w, Math.round(20 + r() * 24), S); x += w + 6; } else { const h = Math.round(54 + r() * 46), xx = Math.round(x); tank(b, xx + 4, 9, h, S); for (let y = 8; y < h; y += 12) { b.rect(xx, b.h - y, 20, 2, S[3]); b.rect(xx + 17, b.h - y - 10, 1, 11, S[1]); if (r() < 0.5) b.rect(xx + 15, b.h - y - 3, 2, 2, L[1]); } b.rect(xx + 7, b.h - h - 9, 2, 8, S[3]); b.rect(xx + 6, b.h - h - 15, 4, 6, L[0]); x += 30; } } pipeRun(b, b.h - 22, S); },
  drums(b, P, r, S) { const L = P.lit.map((c) => pack(hex(c))); for (let x = 0; x < b.w - 30;) { const w = Math.round(28 + r() * 24), h = Math.round(20 + r() * 20), xx = Math.round(x); tank(b, xx, w, h, S); if (r() < 0.6) { b.rect(xx + w / 2 - 5, b.h - h + 6, 11, 9, L[1]); b.rect(xx + w / 2 - 3, b.h - h + 8, 2, 2, S[0]); b.rect(xx + w / 2 + 2, b.h - h + 8, 2, 2, S[0]); b.rect(xx + w / 2, b.h - h + 11, 2, 2, S[0]); } if (r() < 0.4) for (let j = 0; j < h - 8; j++) b.set(xx + 6 + Math.round(noise(j * 0.3, x, 2) * 2), b.h - h + 8 + j, L[0]); x += w + 10 + r() * 26; } pipeRun(b, b.h - 13, S, 5); },
};
function heaps(b, r, S, n) { for (let i = 0; i < n; i++) { const cx = r() * b.w, w = 30 + r() * 60, h = 8 + r() * 16; for (let q = -w / 2; q < w / 2; q++) { const y = h * (1 - (2 * q / w) ** 2) + noise((cx + q) * 0.4, i, 5) * 5; for (let j = 0; j < y; j++) b.set(cx + q, b.h - y + j, j < 1 ? S[4] : S[clamp(Math.floor(noise((cx + q) * 0.35, j * 0.35, i) * 3.6), 0, 3)]); } if (i % 2) b.line(cx, b.h - h, cx + 8, b.h - h - 14, S[1], 2); } }

function skyline(P, kind, h, haze, seed) {
  const b = buffer(TW, h); FAR[kind](b, P, rng(seed), T5(P));
  const H = hex(P.sky[4]), D = pack(hex(P.lit[0])), E = pack(hex(P.lit[1])), memo = new Map();
  for (let y = 0; y < h; y++) for (let x = 0; x < TW; x++) {
    const i = y * TW + x, c = b.d[i]; if (!c) continue;
    let k = haze + Math.pow(y / h, 2.4) * 0.3; if (c === D || c === E) k *= 0.45;
    const q = clamp(Math.round(k * 12 + by4(x, y)), 0, 12), key = c * 13 + q;
    let m = memo.get(key); if (m === undefined) memo.set(key, (m = pack(mixc([c & 255, (c >> 8) & 255, (c >> 16) & 255], H, q / 12))));
    b.d[i] = m;
  }
  return b.canvas();
}

// ---- GROUND: the whole field, lit from the sky side, back rows lighter ----
function paintGround(P, W, lane, lip, seed) {
  const b = buffer(W, GH, false), n = P.g.length, G = P.g.map((c) => pack(hex(c))), r = rng(seed), k = P.gk, L = P.lit.map((c) => pack(hex(c)));
  const sky = pack(mixc(hex(P.sky[3]), hex(P.g[2]), 0.45)), foe0 = W * 0.62, line = pack(mixc(hex(P.line), hex(P.g[3]), 0.25)), road = k === 'plate' || k === 'asphalt' || k === 'wet' || k === 'toxic';
  const val = new Float32Array(W * lip), over = new Uint32Array(W * lip);
  const bump = (cx, cy, rx, ry, f) => { for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) { const x = Math.round(cx + i), y = Math.round(cy + j), d = Math.hypot(i / rx, j / ry); if (d <= 1 && x >= 0 && x < W && y >= 0 && y < lip) f(y * W + x, d, i / rx, j / ry, x, y); } };
  for (let y = 0; y < lip; y++) for (let x = 0; x < W; x++) {
    const big = noise(x * 0.013, y * 0.05, seed) - 0.5, mid = noise(x * 0.07, y * 0.2, seed + 1) - 0.5, fine = hash2(x, y, seed) - 0.5;
    let v = 0.56 - (y / lip) * 0.12 + big * 0.3 + mid * 0.2 + fine * 0.1;
    if (k === 'sand' || k === 'snow') { const w = Math.sin(y * 0.75 + Math.sin(x * 0.03) * 2.2 + noise(x * 0.03, y * 0.1, seed) * 5); v += w * (k === 'sand' ? 0.09 : 0.04); }
    if (road && Math.abs(y - lane) < 21) v -= 0.07;
    if (k === 'mud' && (y < 13 || y > lip - 15 + noise(x * 0.1, 1, 3) * 6)) v -= 0.1;
    val[y * W + x] = v;
  }
  if (k === 'plate') for (let x0 = 0, i = 0; x0 < W; x0 += 58, i++) for (const [y0, hh] of [[3, 24], [27, 42], [69, lip - 69]]) { // bevelled deck plates, each a slightly different tone
    const o = (hash2(i, y0, seed) - 0.5) * 0.13, sh = y0 === 27 ? 29 : 0;
    for (let y = y0; y < y0 + hh; y++) for (let x = x0 + sh; x < Math.min(W, x0 + sh + 58); x++) { const q = x - x0 - sh, t = y - y0; val[y * W + x] += o + (t === 0 || q === 0 ? -0.34 : t === 1 || q === 1 ? 0.15 : 0) + ((q === 5 || q === 53) && (t === 5 || t === hh - 5) ? 0.3 : 0); }
  }
  if (road && k !== 'plate') for (let i = 0; i < W / 46; i++) { let x = r() * W, y = 5 + r() * (lip - 10), a = r() * 6.28; for (let s = 0; s < 34; s++) { const q = Math.round(y) * W + Math.round(x); if (x > 1 && x < W - 1 && y > 1 && y < lip - 2) { val[q] -= 0.4; val[q + W] += 0.12; } a += (r() - 0.5) * 0.9; x += Math.cos(a) * 1.3; y += Math.sin(a) * 0.6; } }
  // tyre / tread tracks along the lane
  for (const ty of [lane - 13, lane - 7, lane + 8, lane + 14]) for (let x = 0; x < W; x++) { const y = Math.round(ty + (noise(x * 0.008, ty, 5) - 0.5) * 9), f = noise(x * 0.012, ty, 8); if (f > 0.42) for (let j = 0; j < 4; j++) val[(y + j) * W + x] += (x % 4 < 2 ? -0.16 : 0.03) * (f - 0.2); }
  // craters: dark bowl, bright far rim, thrown dirt
  const crater = (cx, cy, R) => { bump(cx, cy, R * 1.5, R * 0.62, (q, d, i, j, x, y) => { const a = noise(x * 0.3, y * 0.6, 4) * 0.25, e = d * 1.5 + a; if (e < 1) val[q] += -0.36 + (j > 0 ? 0.2 * j : 0); else if (e < 1.22) val[q] += j > 0 ? 0.24 : -0.05; else if (hash2(x, y, 2) < 0.2) val[q] -= 0.14; }); };
  for (let i = 0; i < 30; i++) { const m = 0.12 + r() * 0.78; crater(m * W, 14 + r() * (lip - 28), 6 + r() * r() * 15); }
  // stones
  if (!road || k === 'asphalt') for (let i = 0; i < W / 9; i++) { const R = 1 + r() * 2.6; bump(r() * W, 5 + r() * (lip - 10), R + 1, R, (q, d, a, j) => { val[q] = j < -0.1 ? 0.92 : 0.2; }); }
  if (k === 'mud') for (let i = 0; i < W * 1.1; i++) { const x = Math.round(r() * W), e = r() < 0.5, y = Math.round(e ? r() * 14 : lip - 3 - r() * 13), h = 2 + r() * 4; for (let j = 0; j < h && y - j > 0; j++) over[(y - j) * W + x] = pack(hex(['#1d3a1e', '#335a2a', '#58843c', '#82a94f'][Math.min(3, Math.floor(r() * 2 + (j / h) * 2.4))])); }
  // puddles that mirror the sky
  if (k === 'wet' || k === 'mud' || k === 'toxic' || k === 'asphalt' || k === 'plate') for (let i = 0; i < (k === 'wet' ? 40 : 16); i++) { const w = 12 + r() * 26, c = k === 'toxic' ? 0 : k === 'wet' ? i & 1 : -1; bump(r() * W, 9 + r() * (lip - 18), w, 2.4 + w * 0.09, (q, d, a, j, x, y) => { if (d + noise(x * 0.2, y * 0.6, 7) * 0.5 > 1.05) return; over[q] = d > 0.78 ? G[0] : c >= 0 && Math.abs(a) < 0.55 && (y & 1) && hash2(x >> 2, y, 3) < 0.7 ? L[c] : k === 'toxic' ? pack([62, 92, 24]) : sky; if (hash2(x >> 3, y, 9) < 0.08) over[q] = pack(hex(P.sky[5])); }); }
  // glowing fissures: lava everywhere, and red Gerhana veins creeping in from the enemy side
  const crack = (x, y, len, a, b2) => { let t = r() * 6.28; for (let s = 0; s < len; s++) { const X = Math.round(x), Y = Math.round(y), q = Y * W + X; if (X > 1 && X < W - 2 && Y > 2 && Y < lip - 3) { over[q] = s % 5 < 3 ? b2 : a; over[q + 1] = a; val[q + W] -= 0.3; val[q - W] -= 0.24; if (!over[q + W]) val[q + W + 1] -= 0.18; } t += (r() - 0.5) * 1.1; x += Math.cos(t) * 1.2; y += Math.sin(t) * 0.55; } };
  if (k === 'lava') for (let i = 0; i < 44; i++) crack(r() * W, 6 + r() * (lip - 12), 26 + r() * 40, L[0], L[1]);
  for (let i = 0; i < 46; i++) { const x = foe0 + Math.pow(r(), 0.6) * (W - foe0); crack(x, 5 + r() * (lip - 10), 14 + r() * 34, pack([150, 26, 40]), pack([255, 84, 70])); }
  if (road) for (let x = 0; x < W; x++) { if (x % 58 < 24 && hash2(x >> 1, 4, seed) > 0.12) for (const j of [0, 1]) if (!over[(lane + j) * W + x] && hash2(x, j, 5) > 0.14) over[(lane + j) * W + x] = line; if (k !== 'plate' && hash2(x >> 2, 8, seed) > 0.25) for (const e of [lane - 22, lane + 22]) over[e * W + x] = G[4]; }
  // our apron: hazard stripes in front of the workshop gate
  for (let y = 6; y < lip - 6; y++) for (let x = 172; x < 182; x++) if (hash2(x, y, 6) > 0.1) over[y * W + x] = (x + y) % 10 < 5 ? pack([214, 160, 34]) : pack([28, 30, 34]);
  for (let y = 0; y < lip; y++) for (let x = 0; x < W; x++) { const q = y * W + x, dk = x > foe0 ? ((x - foe0) / (W - foe0)) * 0.13 : 0; b.d[q] = over[q] || G[clamp(Math.floor((val[q] - dk) * n + by4(x, y) * 0.8), 0, n - 1)]; if (y < 2) b.d[q] = G[y ? 1 : 0]; }
  // the cut edge below the field: lip, then wall or rock fading to black
  const S = [mixc(hex(P.g[0]), [4, 6, 9], 0.55), hex(P.g[0]), hex(P.g[1]), hex(P.g[2])].map(pack), dark = pack(mixc(hex(P.g[0]), [4, 6, 9], 0.8));
  for (let y = lip; y < GH; y++) for (let x = 0; x < W; x++) {
    const d = y - lip; let c;
    if (d < 2) c = d ? G[3] : G[5];
    else if (road) { const p = x % 74; c = d < 5 ? S[3] : p < 7 ? (p < 2 ? S[3] : S[2]) : d % 22 === 6 ? S[0] : d % 22 === 7 ? S[2] : S[1]; if (p > 30 && p < 52 && d > 11 && d < 17) c = p === 31 || d === 12 ? S[0] : (x & 3) ? dark : S[2]; }
    else { const v = noise(x * 0.06, d * 0.16 + noise(x * 0.02, 1, 2) * 5, seed) + noise(x * 0.3, d * 0.3, 3) * 0.3; c = S[clamp(Math.floor(v * 3.6), 0, 3)]; }
    if (d / 60 + by4(x, y) * 0.5 > 0.75) c = dark;
    b.d[y * W + x] = c;
  }
  return b.canvas();
}

// ---- PROPS on the back curb, placed by whose land it is ----
function paintProps(P, W, seed) {
  const b = buffer(W, PH, false), r = rng(seed), S = T5(P), base = PH - 3, INK = pack([9, 11, 16]);
  const steel = ['#1b2430', '#33445a', '#51697f', '#7f9ab3', '#b9cddd'].map((c) => pack(hex(c))), iron = ['#160b10', '#2c161d', '#47242e', '#6d3844', '#a35a62'].map((c) => pack(hex(c)));
  const sand = ['#3b2f22', '#5e4c35', '#836c4b', '#a98f66'].map((c) => pack(hex(c))), cy = pack([69, 227, 255]), red = pack([255, 58, 74]), yel = pack([255, 183, 3]), wh = pack([255, 255, 255]);
  const lamps = [];
  const bags = (x, n) => { for (let row = 0; row < 3; row++) for (let i = 0; i < n - row; i++) b.ball(x + i * 8 + row * 4, base - 2 - row * 4, 4, sand, -0.6, 0.6); };
  const flood = (x) => { b.rect(x - 1, base - 50, 4, 50, INK); b.rect(x, base - 50, 2, 50, steel[2]); b.rect(x - 7, base - 58, 17, 9, INK); b.rect(x - 6, base - 57, 15, 7, steel[1]); for (const o of [-5, 0, 5]) { b.rect(x + o, base - 56, 4, 5, pack([255, 243, 192])); } b.rect(x - 5, base - 2, 12, 2, steel[1]); };
  const barrier = (x) => { for (let y = 0; y < 13; y++) { const h = y < 7 ? 9 : 9 + (y - 6) * 1.2; b.rect(x - h, base - 13 + y, h * 2, 1, y === 0 ? steel[4] : y < 7 ? steel[2] : steel[1]); } for (let i = -7; i < 7; i++) b.rect(x + i, base - 10, 1, 3, (i + 20) % 6 < 3 ? yel : INK); };
  const crate = (x, y, w = 14, h = 10) => { b.rect(x - 1, y - h - 1, w + 2, h + 2, INK); b.rect(x, y - h, w, h, steel[1]); b.rect(x, y - h, w, 1, steel[3]); b.rect(x + 2, y - h + 3, w - 4, 1, cy); b.rect(x + w / 2, y - h + 1, 1, h - 1, steel[0]); };
  const flag = (x, foe) => { const h = 44; b.rect(x - 1, base - h, 3, h, INK); b.rect(x, base - h, 1, h, foe ? iron[4] : steel[4]); for (let i = 0; i < 20; i++) { const w = Math.round(Math.sin(i * 0.5) * 1.4), tall = foe ? 22 - Math.floor(i / 3) * 2 : 14; for (let j = 0; j < tall; j++) b.set(x + 2 + i, base - h + 2 + j + w, foe ? (Math.hypot(i - 8, j - 8) < 4 ? (Math.hypot(i - 10, j - 7) < 3.4 ? iron[0] : yel) : i % 6 < 3 ? pack([150, 26, 40]) : pack([118, 18, 32])) : j < 7 ? pack(i % 6 < 3 ? [224, 38, 46] : [190, 30, 38]) : pack(i % 6 < 3 ? [242, 242, 242] : [205, 210, 216])); } };
  const wreck = (x, big) => { // burnt-out hull
    const w = big ? 56 : 38, h = big ? 22 : 15; for (let i = 0; i < w; i++) { const t = h * (0.55 + 0.45 * Math.sin((i / w) * 3.1)) + noise(i * 0.3, x, 3) * 5; for (let j = 0; j < t; j++) b.set(x + i, base - t + j, j < 1 ? S[4] : S[clamp(Math.floor(noise(i * 0.22, j * 0.3, x) * 4), 0, 3)]); } b.line(x + w * 0.6, base - h - 2, x + w + 14, base - h - 12, INK, 4); b.line(x + w * 0.6, base - h - 1, x + w + 14, base - h - 11, S[2], 2); for (let i = 0; i < 4; i++) { b.ball(x + 6 + (i * w) / 4.4, base - 4, 4, [INK, S[1], S[2]]); } b.rect(x + w * 0.3, base - h + 4, 4, 3, pack(hex(P.lit[0]))); };
  const skull = (x) => { // fallen giant mecha: head, ribs and a reaching hand
    b.ball(x, base - 13, 16, steel, -0.5); b.rect(x - 18, base - 14, 36, 6, INK); b.rect(x - 11, base - 13, 8, 3, S[1]); b.rect(x + 3, base - 13, 8, 3, S[1]); b.rect(x - 15, base - 5, 30, 5, steel[1]); for (let i = -13; i < 14; i += 4) b.rect(x + i, base - 5, 1, 5, INK); b.line(x + 8, base - 29, x + 22, base - 42, steel[2], 3); b.line(x - 6, base - 28, x + 4, base - 20, INK);
    for (let i = 0; i < 5; i++) { const rx = x + 32 + i * 11; for (let a = 0; a < 3.1; a += 0.05) { const X = rx + Math.cos(a) * 6, Y = base - Math.sin(a) * (32 - i * 4); b.rect(X, Y, 3, 2, a > 1.6 ? steel[3] : steel[1]); } }
    b.line(x + 92, base, x + 100, base - 22, steel[2], 5); b.ball(x + 101, base - 24, 5, steel); for (const f of [-5, 0, 5]) b.line(x + 101 + f, base - 27, x + 100 + f * 1.7, base - 38, steel[3], 2); };
  const spike = (x, h, w) => { for (let y = 0; y < h; y++) { const hw = Math.max(0.5, (w / 2) * (y / h)), l = Math.round((1 - y / h) * h * 0.12); b.rect(x - hw - 1 + l, base - h + y, hw * 2 + 2, 1, INK); b.rect(x - hw + l, base - h + y, hw * 2, 1, iron[2]); b.rect(x - hw + l, base - h + y, Math.max(1, hw * 0.7), 1, iron[4]); if (y > h * 0.3 && y % 7 < 4) b.rect(x + l, base - h + y, 1, 1, red); } };
  const pylon = (x) => { b.rect(x - 5, base - 46, 11, 46, INK); b.rect(x - 4, base - 45, 9, 45, iron[1]); b.rect(x - 4, base - 45, 3, 45, iron[3]); for (let y = 8; y < 44; y += 9) b.rect(x - 1, base - y, 4, 4, red); b.rect(x - 8, base - 50, 17, 5, iron[2]); b.rect(x - 8, base - 50, 17, 1, iron[4]); b.ball(x, base - 58, 7, [iron[0], iron[2], iron[3]]); b.ball(x + 1, base - 58, 4, [red, yel]); lamps.push([x, 58, 1]); };
  const tangle = (x, w) => { for (let i = 0; i < w; i++) { b.set(x + i, base - 5 + Math.sin(i * 0.7) * 4, S[4]); b.set(x + i, base - 5 - Math.sin(i * 0.7) * 4, S[3]); if (i % 14 === 0) { b.line(x + i - 3, base, x + i + 3, base - 12, S[2]); b.line(x + i + 3, base, x + i - 3, base - 12, S[2]); } } };
  const local = (x) => { // something that belongs to the biome
    const k = P.gk, w = 14 + r() * 20;
    if (k === 'mud') foliage(b, x, base - 5, 9 + r() * 5, S.slice(1), r, 9);
    else if (k === 'snow') { b.ball(x, base + 3, Math.round(w * 0.6), S.slice(2), -0.6, 0.7); }
    else if (k === 'toxic') for (let i = 0; i < 3; i++) { const c = i === 1 ? [pack([120, 96, 20]), pack([214, 172, 40]), pack([255, 226, 110])] : S.slice(1, 4); b.rect(x + i * 10 - 1, base - 14, 10, 14, INK); for (let q = 0; q < 8; q++) b.rect(x + i * 10 + q, base - 13, 1, 13, c[q < 2 ? 1 : q < 4 ? 2 : q < 6 ? 1 : 0]); b.rect(x + i * 10, base - 8, 8, 1, INK); }
    else if (k === 'wet') { b.rect(x - 1, base - 30, 22, 14, INK); b.rect(x, base - 29, 20, 12, S[1]); b.rect(x, base - 29, 20, 1, pack(hex(P.lit[0]))); for (let i = 2; i < 18; i += 4) b.rect(x + i, base - 26, 2, 6, pack(hex(P.lit[i % 8 ? 0 : 1]))); b.rect(x + 9, base - 16, 2, 16, S[3]); }
    else for (let i = 0; i < 4; i++) { const R = 3 + Math.round(r() * 6); b.ball(x + i * 8, base - R * 0.5, R, S.slice(1), -0.6, 0.85); }
  };
  // our half
  for (const x of [230, 420, 640]) { flood(x); lamps.push([x + 1, 53, 0]); }
  for (const x of [262, 520, 740]) flag(x, 0);
  for (const [x, n] of [[284, 6], [452, 5], [566, 7], [700, 5]]) bags(x, n);
  for (const x of [350, 372, 394, 610, 810, 834]) barrier(x);
  crate(480, base); crate(497, base); crate(488, base - 11); crate(662, base); crate(679, base); crate(768, base);
  // no man's land
  skull(1000); wreck(880, 1); wreck(1330, 0); wreck(1420, 1); tangle(930, 60); tangle(1150, 46); tangle(1290, 40); tangle(1500, 74); bags(1366, 5);
  // Gerhana's half
  for (const x of [1620, 1820, 2010, 2160]) pylon(x);
  for (const x of [1680, 1900, 2090, 2230]) flag(x, 1);
  for (let x = 1590; x < W - 60; x += 24 + r() * 46) spike(x, 12 + r() * 30, 7 + r() * 7);
  for (let x = 160; x < W; x += 40 + r() * 70) { let free = true; for (let q = -4; q < 26 && free; q += 3) if (b.get(Math.round(x + q), base - 3)) free = false; if (free) local(x); }
  for (let x = 0; x < W; x++) { const q = 1 + noise(x * 0.2, 1, seed) * 3; for (let j = 0; j < q; j++) if (!b.get(x, base + 1 - j)) b.set(x, base + 1 - j, S[2]); }
  void wh; return { c: b.canvas(), lamps };
}

const cache = new Map();
function layers(biome, W, lane, lip) {
  const key = `${biome}|${W}`; let L = cache.get(key); if (L) return L;
  if (cache.size > 1) cache.clear();
  const P = BIO[biome] || BIO.concrete, s = [...biome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 100000;
  L = { P, sky: paintSky(P, rng(s + 1)), cl: paintClouds(P, rng(s + 2)), f1: skyline(P, P.far[0], 150, 0.62, s + 3), f2: skyline(P, P.far[1], 136, 0.34, s + 4), f3: skyline(P, P.far[2], 112, 0.1, s + 5), gr: paintGround(P, W, lane, lip, s + 6), pr: paintProps(P, W, s + 7) };
  cache.set(key, L); return L;
}
export const warmArena = (biome, W, lane, lip) => { layers(biome || 'concrete', W, lane, lip); };
const slide = (pg, img, off, y, VW) => { for (let x = -Math.round(((off % img.width) + img.width) % img.width); x < VW; x += img.width) pg.drawImage(img, x, Math.round(y)); };
const box = (pg, x, y, w, h, c) => { pg.fillStyle = c; pg.fillRect(Math.round(x), Math.round(y), w, h); };

const puff = (pg, x, y, r, c) => { pg.fillStyle = c; for (let j = -r; j <= r; j += 2) { const w = Math.round(Math.sqrt(r * r - j * j)); pg.fillRect(x - w, y + j, w * 2, 2); } };

// low = MODE HP KENTANG: only the layers that carry the picture
// o: { biome, VW, VH, gTop, lip (field height), lane, camX, k (world -> pixel), W (field width in px), t }
export function drawArena(pg, o) {
  const L = layers(o.biome, o.W, o.lane, o.lip), t = o.t, cam = o.camX * o.k, G = o.gTop, P = L.P;
  pg.drawImage(L.sky, Math.round((o.VW - SW) / 2), G - SH + 2);
  if (G > SH) box(pg, 0, 0, o.VW, G - SH + 2, P.sky[0]);
  if (!o.low) slide(pg, L.cl, cam * 0.05 + t * 2.2, G - 244, o.VW);
  // the war beyond the horizon: flashes, tracers, a smoke column
  if (!o.low) for (let i = 0; i < 3; i++) {
    const c = Math.floor(t / 2.3 + i * 0.37), f = (t / 2.3 + i * 0.37) % 1, hx = ((c * 197 + i * 331) % (o.VW + 80)) - 40, hy = G - 74 - ((c * 53) % 40);
    if (f < 0.09) { const q = f < 0.04 ? 5 : 3; box(pg, hx - q, hy - q, q * 2, q * 2, P.lit[1]); box(pg, hx - q - 3, hy - 1, q * 2 + 6, 2, '#fff3c0'); box(pg, hx - 1, hy - q - 3, 2, q * 2 + 6, '#fff3c0'); }
    if (f > 0.4 && f < 0.75) for (let k = 0; k < 4; k++) box(pg, hx + (f - 0.4) * 300 + k * 9, hy - 10 - (f - 0.4) * 90 - k * 3, 4, 1, i & 1 ? '#ff6a5a' : '#ffe07a');
  }
  if (!o.low) slide(pg, L.f1, cam * 0.07, G - L.f1.height + 2, o.VW);
  slide(pg, L.f2, cam * 0.14, G - L.f2.height + 2, o.VW);
  if (!o.low) for (let n = 0; n < 2; n++) { // burning wrecks far behind the line
    const sx = Math.round(260 + n * 620 - cam * 0.2);
    if (sx > -60 && sx < o.VW + 60) for (let i = 0; i < 9; i++) { const q = (t * 0.16 + i / 9) % 1, R = Math.round(3 + q * 10); pg.globalAlpha = 0.5 * (1 - q); puff(pg, Math.round(sx + q * 34 + Math.sin(i * 3 + t) * 2), Math.round(G - 24 - q * 120), R, P.st[i & 1]); }
    pg.globalAlpha = 1;
  }
  slide(pg, L.f3, cam * 0.28, G - L.f3.height + 3, o.VW);
  // the whole-field layers are cut to the visible slice
  const cx = Math.round(cam), w = Math.min(o.VW, o.W - cx);
  pg.drawImage(L.gr, cx, 0, w, GH, 0, G, w, GH);
  box(pg, 0, G + GH, o.VW, Math.max(0, o.VH - G - GH), '#07090d');
  pg.drawImage(L.pr.c, cx, 0, w, PH, 0, G - PH + 9, w, PH);
  if (!o.low) for (const [x, h, foe] of L.pr.lamps) {
    const sx = x - cx, y = G + 6 - h; if (sx < -90 || sx > o.VW + 90) continue;
    if (foe) { pg.globalAlpha = 0.16 + 0.1 * Math.sin(t * 4 + x); pg.fillStyle = '#ff3a4a'; for (const R of [18, 11]) puff(pg, sx, y, R, '#ff3a4a'); }
    else { pg.globalAlpha = 0.07; pg.fillStyle = '#fff3c0'; for (let k = 0; k < 2; k++) { pg.beginPath(); pg.moveTo(sx - 6, y); pg.lineTo(sx + 8, y); pg.lineTo(sx + 44 - k * 14, G + 52); pg.lineTo(sx - 36 + k * 14, G + 52); pg.fill(); } }
    pg.globalAlpha = 1;
  }
}
