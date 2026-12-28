// BORDER PROFIL: 9 frames earned by the highest squad power ever reached. Everything is painted by code on a
// 128 x 128 grid; the middle 40 x 40 stays open for the picture behind it, so horns, wings and tentacles have room around it.
import { BORDERS } from './border-list.js?v=1';
import { hemat } from './perf.js?v=2';

const N = 128, C = 64, TAU = Math.PI * 2;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function disc(g, x, y, r, c) {
  g.fillStyle = c; x = Math.round(x); y = Math.round(y);
  if (r < 0.8) { g.fillRect(x, y, 1, 1); return; }
  const n = Math.round(r);
  for (let j = -n; j <= n; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); g.fillRect(x - w, y + j, w * 2 + 1, 1); }
}
const mirror = (g, fn) => { fn(g, 1); g.save(); g.translate(N, 0); g.scale(-1, 1); fn(g, -1); g.restore(); };
const bez = (a, b, c, n = 26) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), q = 1 - t; return [q * q * a[0] + 2 * q * t * b[0] + t * t * c[0], q * q * a[1] + 2 * q * t * b[1] + t * t * c[1]]; });
// a tapering limb (horn, claw, tentacle): dark outline, body, light edge. ramp = [outline, dark, mid, light]
function limb(g, pts, w0, w1, ramp) {
  const n = pts.length, w = (i) => w0 + (w1 - w0) * (i / (n - 1));
  pts.forEach(([x, y], i) => disc(g, x, y, w(i) + 1, ramp[0]));
  pts.forEach(([x, y], i) => disc(g, x, y, w(i), ramp[1]));
  pts.forEach(([x, y], i) => { if (w(i) > 0.9) disc(g, x - w(i) * 0.25, y - w(i) * 0.25, w(i) * 0.66, ramp[2]); });
  pts.forEach(([x, y], i) => { if (w(i) > 1.6) disc(g, x - w(i) * 0.45, y - w(i) * 0.45, w(i) * 0.24, ramp[3]); });
}
function poly(g, pts, c) {
  g.fillStyle = c;
  const ys = pts.map((p) => p[1]);
  for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; if (y1 <= y !== y2 <= y) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1] - xs[i])), 1);
  }
}
function map(g, rows, x, y, pal) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) R(g, x + i, y + j, 1, 1, pal[ch]); })); }
const plate = (g, h, c, n = 3) => { R(g, C - h + n, C - h, 2 * (h - n), 2 * h, c); R(g, C - h, C - h + n, 2 * h, 2 * (h - n), c); };
// the square frame itself: outline, bevelled metal, inner shadow. The middle is filled with the picture later.
function frame(g, o, ramp, n = 3) {
  plate(g, o + 1, ramp[0], n); plate(g, o, ramp[1], n); plate(g, o - 1, ramp[2], n);
  R(g, C - o + n, C - o, 2 * (o - n), 1, ramp[3]); R(g, C - o, C - o + n, 1, 2 * (o - n), ramp[3]);
  plate(g, 22, ramp[1], 1); plate(g, 21, ramp[0], 1);
}
const picture = (g) => g.clearRect(44, 44, 40, 40); // the photo is its own element behind the canvas, so it stays sharp
// walk around the frame: p 0..1 -> point on a square of half size h
function edge(p, h) { p = ((p % 1) + 1) % 1; const s = p * 4, k = Math.floor(s), f = (s - k) * 2 * h; return k === 0 ? [C - h + f, C - h] : k === 1 ? [C + h, C - h + f] : k === 2 ? [C + h - f, C + h] : [C - h, C + h - f]; }

const FIRE = ['#fff3c0', '#ffd34a', '#ff8a3a', '#d9372a', '#5a1410'];
const SOUL = ['#f4e8ff', '#d0a8ff', '#9a5cff', '#5a2ac0', '#241050'];
const HELL = ['#fff0d0', '#ffb04a', '#ff4a2a', '#b0142a', '#3a0614'];
// burning edge: n flames between x0 and x1 rising from y
function flames(g, t, x0, x1, y, n, H, pal, seed = 0, k = 4) {
  for (let i = 0; i < n; i++) {
    const p = (t * (0.7 + hash(i + seed) * 0.6) + hash(i * 3 + seed)) % 1, x = x0 + hash(i * 7 + seed) * (x1 - x0) + Math.sin(t * 5 + i) * 2 * p;
    disc(g, x, y - p * H, (1 - p) * k, pal[Math.min(4, Math.floor(p * 5))]);
  }
}
function embers(g, t, n, pal, seed = 0, spread = 34) {
  for (let i = 0; i < n; i++) { const p = (t * (0.25 + hash(i + seed) * 0.3) + hash(i * 5 + seed)) % 1, x = C + (hash(i * 11 + seed) - 0.5) * 2 * spread + Math.sin(t * 2 + i * 2) * 3; R(g, x, C + 30 - p * 84, p < 0.5 ? 2 : 1, p < 0.5 ? 2 : 1, pal[Math.min(3, Math.floor(p * 4))]); }
}
function bolt(g, a, b, seed, c, amp = 5) {
  const n = 7; let [x, y] = a;
  for (let i = 1; i <= n; i++) {
    const f = i / n, j = i === n ? 0 : amp, nx = a[0] + (b[0] - a[0]) * f + (hash(seed + i) - 0.5) * 2 * j, ny = a[1] + (b[1] - a[1]) * f + (hash(seed + i * 9) - 0.5) * 2 * j;
    const m = Math.max(Math.abs(nx - x), Math.abs(ny - y), 1);
    for (let k = 0; k <= m; k++) R(g, x + ((nx - x) * k) / m, y + ((ny - y) * k) / m, 1, 1, c);
    x = nx; y = ny;
  }
}
function eye(g, x, y, r, iris, t, seed, slit = false) {
  const look = Math.floor(t * 0.7 + hash(seed) * 5), lx = (hash(look + seed) - 0.5) * r * 0.9, ly = (hash(look * 3 + seed) - 0.5) * r * 0.5;
  const b = (t * 0.35 + hash(seed * 7)) % 1, open = b > 0.95 ? 0.15 : b > 0.9 ? 0.55 : 1, h = Math.max(1, Math.round(r * 0.72 * open));
  for (let j = -h - 1; j <= h + 1; j++) { const w = Math.round((r + 1) * Math.sqrt(Math.max(0, 1 - (j / (h + 1.4)) ** 2))); R(g, x - w, y + j, w * 2 + 1, 1, '#12040a'); }
  for (let j = -h; j <= h; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / (h + 0.6)) ** 2))); R(g, x - w, y + j, w * 2 + 1, 1, j < 0 ? '#ffe9d0' : '#e8b8a0'); }
  if (open < 0.5) return;
  const q = Math.min(h, Math.max(1, r * 0.55));
  disc(g, x + lx, y + ly, q, iris);
  if (slit) R(g, x + lx, y + ly - q, 1 + (r > 6 ? 1 : 0), q * 2 + 1, '#0a0004'); else disc(g, x + lx, y + ly, q * 0.45, '#0a0004');
  R(g, x + lx - q * 0.5, y + ly - q * 0.6, 1, 1, '#ffffff');
}

const SKULL = ['....###########....', '..##ooooooooooo##..', '.#ooooooooooooooo#.', '#ooooooooooooooooo#', '#ooooooooooooooooo#', '#oo####ooooo####oo#', '#o######ooo######o#', '#o##ee##ooo##ee##o#', '#o##ee##ooo##ee##o#', '#oo####oo#oo####oo#', '#dooooo#####oooood#', '.#ddoooo###oooodd#.', '..##dooooooooood##.', '...#o#o#o#o#o#o#...', '...#o#o#o#o#o#o#...'];
const JAW = ['...#o#o#o#o#o#o#...', '...#ooooooooooo#...', '....###########....'];
const DRAGON = ['....#########....', '..##mmmmmmmmm##..', '.#mmhhmmmmmhhmm#.', '#mmmmmhmmmhmmmmm#', '#m##mmmmmmmmm##m#', '#mee##mmmmm##eem#', '#mmeee#mmm#eeemm#', '.#mmmmmmhmmmmmm#.', '..#dmmmmhmmmmd#..', '..#dmm#mmm#mmd#..', '...#dmmmmmmmd#...', '...#w#w#w#w#w#...'];

const DRAW = [
  (g, t) => { plate(g, 22, '#2b3a48', 2); plate(g, 21, '#0b1016', 1); picture(g); },
  // 1 PLAT KARAT: bolted scrap iron
  (g, t) => {
    frame(g, 27, ['#1a0f0a', '#4a2a1a', '#7a4a2c', '#a8683c']);
    for (let i = 0; i < 70; i++) { const [x, y] = edge(hash(i), 23 + hash(i * 3) * 3); R(g, x, y, 1 + (i % 3 === 0), 1, i % 2 ? '#c8803e' : '#5a3320'); }
    R(g, 74, 36, 9, 5, '#8c8f92'); R(g, 74, 40, 9, 1, '#54585c'); R(g, 41, 80, 5, 9, '#8c8f92'); R(g, 45, 80, 1, 9, '#54585c'); // welded patches
    picture(g);
    for (const [x, y] of [[40, 40], [86, 40], [40, 86], [86, 86]]) { disc(g, x + 0.5, y + 0.5, 2.6, '#1a0f0a'); disc(g, x, y, 1.6, '#b98a5a'); R(g, x - 1, y - 1, 1, 1, '#f0c890'); }
  },
  // 2 BAJA TEMPUR: clean steel, hazard stripes, a light that sweeps
  (g, t) => {
    mirror(g, () => { poly(g, [[34, 40], [28, 46], [28, 82], [34, 88]], '#0c141c'); poly(g, [[35, 43], [30, 48], [30, 80], [35, 85]], '#3c5266'); R(g, 31, 50, 1, 28, '#8fb0c8'); });
    frame(g, 28, ['#0c141c', '#33485a', '#5c7a92', '#b8d4e6'], 5);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) R(g, 46 + i * 4 + j, 90 - j, 2, 1, '#ffc938');
    const s = ((t * 0.35) % 1.6) * 2; if (s < 1) { const [x, y] = edge(s * 0.5, 25); disc(g, x, y, 2.4, '#ffffff'); const [a, b] = edge(s * 0.5 - 0.02, 25); disc(g, a, b, 1.6, '#cfeaff'); }
    picture(g);
    mirror(g, () => { R(g, 36, 36, 8, 3, '#0c141c'); R(g, 36, 36, 3, 8, '#0c141c'); R(g, 37, 37, 6, 1, '#d8ecf8'); R(g, 37, 37, 1, 6, '#d8ecf8'); });
    R(g, 59, 34, 10, 5, '#0c141c'); for (let i = 0; i < 3; i++) R(g, 61 + i * 3, 36, 2, 1, Math.floor(t * 3) % 3 === i ? '#7df0ff' : '#1d4a5c');
  },
  // 3 BARA MESIN: cracked iron with fire inside
  (g, t) => {
    flames(g, t, 38, 90, 38, 34, 20, FIRE, 1, 4.5); mirror(g, () => flames(g, t, 33, 38, 84, 14, 42, FIRE, 40, 3));
    frame(g, 28, ['#0d0807', '#241a18', '#3e302c', '#6a544a'], 4);
    const glow = 0.5 + 0.5 * Math.sin(t * 3), hot = glow > 0.66 ? '#fff0a0' : glow > 0.33 ? '#ffb03a' : '#ff7a2a';
    for (let c = 0; c < 9; c++) { let [x, y] = edge(c / 9 + 0.04, 27); for (let i = 0; i < 9; i++) { R(g, x, y, 1, 1, i < 5 ? hot : '#c8401a'); x += Math.round((hash(c * 20 + i) - 0.5) * 2.4) + Math.sign(C - x) * (i % 2); y += Math.round((hash(c * 31 + i) - 0.5) * 2.4) + Math.sign(C - y) * ((i + 1) % 2); } }
    picture(g);
    mirror(g, () => { limb(g, bez([40, 40], [33, 36], [33, 27]), 3.4, 0.6, ['#0d0807', '#2c201c', '#54423a', '#8a7060']); });
    embers(g, t, 16, FIRE, 9);
  },
  // 4 SAYAP GUNTUR: two wings made of lightning blades, gold on storm blue
  (g, t) => {
    const k = Math.floor(t * 12), beat = Math.sin(t * 2.6) * 0.07;
    // one feather is a lightning bolt: [along, across] of its outline
    const blade = (x, y, a, len, w, c) => poly(g, [[-0.04, -1], [0.56, -0.62], [0.47, 0.02], [1, 0.1], [0.42, 1], [0.5, 0.38], [-0.04, 1]].map(([u, v]) => [x + Math.cos(a) * u * len - Math.sin(a) * v * w, y + Math.sin(a) * u * len + Math.cos(a) * v * w]), c);
    mirror(g, () => {
      for (let i = 4; i >= 0; i--) {
        const a = -1.12 + i * 0.42 + beat * (3 - i), len = [40, 41, 37, 31, 25][i], x = C + 23, y = C - 17 + i * 9, on = hash(k + i * 7) > 0.8;
        blade(x, y, a, len + 3, 8, '#0a1030'); blade(x, y, a, len, 6, on ? '#ffffff' : '#2458e0'); blade(x, y, a, len - 3, 4, on ? '#ffffff' : '#ffc21a'); blade(x + 1, y, a, len - 8, 1.8, '#fffbd0');
      }
    });
    frame(g, 27, ['#070a1c', '#18224e', '#2c3f86', '#7a9af0'], 6);
    for (let i = 0; i < 32; i++) { const [x, y] = edge(i / 32, 24.5); R(g, x - 1, y - 1, 2, 2, (i + k) % 8 < 2 ? '#fffbd0' : '#c08a14'); }
    picture(g);
    // crest: a bolt on a dark shield
    poly(g, [[C - 11, 30], [C + 11, 30], [C + 9, 43], [C, 50], [C - 9, 43]], '#070a1c'); poly(g, [[C - 9, 32], [C + 9, 32], [C + 7, 42], [C, 47], [C - 7, 42]], '#2c3f86');
    const hot = hash(k * 3) > 0.7 ? '#ffffff' : '#ffe14a'; poly(g, [[C + 4, 24], [C - 6, 38], [C - 1, 38], [C - 4, 50], [C + 7, 35], [C + 1, 35]], '#070a1c'); poly(g, [[C + 2, 27], [C - 4, 37], [C + 1, 37], [C - 2, 46], [C + 5, 36], [C, 36]], hot);
    mirror(g, () => { limb(g, bez([85, 85], [92, 90], [90, 99]), 3.4, 0.6, ['#070a1c', '#18224e', '#3a52a8', '#9ab4ff']); });
    if (hash(k) > 0.55) bolt(g, [C - 25, C + 28], [C + 25, C + 28], k * 3, '#fffbd0', 5);
    for (let i = 0; i < 6; i++) { const p = (t * 0.8 + hash(i * 5)) % 1, s = i % 2 ? 1 : -1; R(g, C + s * (32 + hash(i) * 26), C - 26 + p * 58, 1, p < 0.5 ? 3 : 2, i % 3 ? '#ffe14a' : '#8ab4ff'); }
  },
  // 5 RAHANG BESI: a steel trap that bites
  (g, t) => {
    const M = ['#0a0608', '#2a2228', '#584c56', '#a89aa6'], bite = Math.max(0, Math.sin(t * 1.7)) ** 6 * 5, pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.196, l = 40 + (i % 2) * 7 + pulse * 1.5; limb(g, bez([C + Math.cos(a) * 26, C + Math.sin(a) * 26], [C + Math.cos(a + 0.08) * 34, C + Math.sin(a + 0.08) * 34], [C + Math.cos(a) * l, C + Math.sin(a) * l], 14), 4, 0.5, M); }
    plate(g, 30, `rgb(${120 + pulse * 100},16,28)`, 5);
    frame(g, 28, M, 5);
    for (let i = 0; i < 12; i++) { const [x, y] = edge(i / 12 + 0.02, 25); R(g, x - 1, y - 1, 2, 2, '#ff4d5a'); }
    picture(g);
    for (let i = 0; i < 6; i++) { // teeth over the edge of the picture
      const x = 46 + i * 7, big = i === 0 || i === 5 ? 11 : 7 + (i % 2) * 2;
      for (const s of [1, -1]) { const y0 = s > 0 ? 42 : 86, tip = y0 + s * (big + bite); poly(g, [[x - 3, y0], [x + 4, y0], [x + 1, tip + s]], M[0]); poly(g, [[x - 2, y0], [x + 3, y0], [x + 1, tip - s]], '#d8ccd4'); R(g, x - 1, Math.min(y0, y0 + s * 4), 1, 4, '#ffffff'); if (big > 9) R(g, x, tip - (s > 0 ? 3 : 0), 1, 3, '#c01830'); }
    }
    mirror(g, () => { disc(g, 38, 64, 5, M[0]); disc(g, 38, 64, 4, M[2]); disc(g, 37, 63, 2, M[3]); R(g, 37, 63, 2, 2, '#ff4d5a'); });
  },
  // 6 NAGA WAJA: an armoured dragon coiled around the frame
  (g, t) => {
    const M = ['#04140c', '#0e4a2c', '#1f8a50', '#8affb0'], G = ['#1c1204', '#7a5414', '#d8a030', '#fff0a0'], flap = Math.sin(t * 2.2) * 4;
    mirror(g, () => { // wings
      const tip = [6, 22 + flap], a = [36, 56];
      poly(g, [a, tip, [10, 46 + flap * 0.6], [17, 50], [14, 68 + flap * 0.4], [23, 66], [24, 82], [36, 78]], '#04140c');
      poly(g, [[35, 57], [9, 26 + flap], [13, 44 + flap * 0.6], [19, 48], [17, 64 + flap * 0.4], [25, 62], [26, 77], [35, 74]], '#0c5a38');
      poly(g, [[35, 57], [12, 30 + flap], [16, 42 + flap * 0.6], [30, 58]], '#1a8a58');
      limb(g, bez([36, 56], [24, 34 + flap], tip), 2.6, 0.8, M); limb(g, bez([35, 60], [24, 56], [14, 66 + flap * 0.4], 16), 1.6, 0.6, M); limb(g, bez([35, 64], [28, 70], [24, 80], 16), 1.6, 0.6, M);
    });
    frame(g, 26, G, 4);
    picture(g);
    const n = 86;
    for (let i = n; i >= 0; i--) { // the body: one lap, scales crawl along it
      const p = 0.125 + (i / n) * 0.985, w = 28 + Math.sin(i * 0.35 - t * 2) * 1.6, [x, y] = edge(p, w), r = i > n - 22 ? 1 + ((n - i) / 22) * 4 : 5;
      disc(g, x, y, r + 1, M[0]); disc(g, x, y, r, M[1]);
      const s = (i + Math.floor(t * 9)) % 4; if (r > 2) { disc(g, x - 1, y - 1, r * 0.6, s < 2 ? M[2] : '#16683e'); if (s === 0) { R(g, x - 2, y - 2, 2, 1, M[3]); R(g, x + 1, y + 1, 2, 2, G[2]); } }
      if (i % 6 === 0 && r > 3) { const [ox, oy] = edge(p, w + 7); limb(g, [[x, y], [(x + ox) / 2, (y + oy) / 2], [ox, oy]], 1.8, 0.4, G); }
    }
    const hy = 22 + Math.sin(t * 1.6) * 1.2;
    mirror(g, () => { limb(g, bez([56, hy + 4], [44, hy + 2], [38, hy - 14]), 3.2, 0.5, G); limb(g, bez([57, hy + 10], [47, hy + 12], [41, hy + 5]), 2.2, 0.4, G); });
    g.save(); g.translate(64 - 17 * 0.8, hy); g.scale(1.6, 1.6); map(g, DRAGON, 0, 0, { '#': M[0], m: M[2], h: M[3], d: M[1], e: Math.sin(t * 5) > -0.9 ? '#ffe14a' : M[1], w: '#ffffff' }); g.restore();
    const pf = (t * 0.45) % 1; if (pf < 0.45) mirror(g, () => { for (let i = 0; i < 9; i++) { const q = pf / 0.45 - i * 0.06; if (q > 0) disc(g, 60 - q * 20 - i, hy + 17 + Math.sin(i + t * 9) * 2 - q * 3, 2.6 * (1 - q) + 0.8, ['#f0fff0', '#a0ffb8', '#3ae078'][i % 3]); } });
    embers(g, t, 10, ['#e8ffe8', '#8affb0', '#3ae078', '#0e4a2c'], 21, 50);
  },
  // 7 TENGKORAK API: a skull crown, bone hands, soul fire
  (g, t) => {
    const B = ['#120a1c', '#6a5a78', '#c8b8c8', '#fff8f0'], j = Math.max(0, Math.sin(t * 6)) * (Math.sin(t * 0.9) > 0.2 ? 3 : 0);
    flames(g, t, 26, 102, 42, 70, 38, SOUL, 3, 5); mirror(g, () => flames(g, t, 24, 36, 96, 34, 60, SOUL, 70, 5));
    mirror(g, () => { for (let i = 0; i < 4; i++) limb(g, bez([38, 50 + i * 11], [24, 48 + i * 11], [20 + i, 60 + i * 10 + Math.sin(t * 2 + i)], 18), 2.6, 0.7, B); }); // ribs
    frame(g, 28, ['#120a1c', '#3a2a4c', '#5c4872', '#a890c0'], 4);
    for (let i = 0; i < 28; i++) { const [x, y] = edge(i / 28, 25); R(g, x - 2, y - 2, 4, 4, B[0]); R(g, x - 1, y - 1, 3, 2, i % 2 ? B[2] : B[3]); }
    picture(g);
    mirror(g, () => { // hands
      limb(g, bez([20, 108], [26, 100], [34, 92], 14), 3.6, 3, B); disc(g, 36, 90, 6, B[0]); disc(g, 36, 90, 5, B[1]); disc(g, 35, 89, 3.4, B[2]);
      for (let f = 0; f < 4; f++) { const q = Math.sin(t * 2.4 + f * 0.7) * 1.2; limb(g, bez([35 + f * 3, 86 + f * 2], [36 + f * 5, 76 + f * 4 + q], [46 + f * 4, 76 + f * 3.4 + q], 14), 2.1, 0.7, B); }
    });
    const y = 12 + Math.sin(t * 1.5) * 1.2, e = Math.sin(t * 8) > 0 ? '#e8c8ff' : '#b070ff', pal = { '#': B[0], o: B[3], d: B[1], e };
    mirror(g, () => { limb(g, bez([50, y + 8], [34, y + 8], [30, y - 9]), 4, 0.6, ['#120a1c', '#2c1c3c', '#5a4070', '#a080c0']); });
    g.save(); g.translate(64 - 19, y); g.scale(2, 2); map(g, JAW, 0, 14 + Math.round(j) / 2, pal); map(g, SKULL, 0, 0, pal); g.restore();
    mirror(g, () => flames(g, t, 52, 57, y + 15, 7, 16, SOUL, 130, 2.4));
    embers(g, t, 18, SOUL, 33, 50);
  },
  // 8 IBLIS SERIBU MATA: living flesh, wings, horns, a mouth, and eyes everywhere
  (g, t) => {
    const F = ['#14030a', '#4a0a18', '#8a1a2a', '#e05a50'], H = ['#0a0406', '#241418', '#5a4044', '#c8a8a0'], flap = Math.sin(t * 1.9) * 5, br = Math.sin(t * 2.2);
    flames(g, t, 20, 108, 60, 60, 50, HELL, 5, 6);
    mirror(g, () => {
      poly(g, [[36, 58], [2, 14 + flap], [4, 38 + flap], [12, 42 + flap * 0.7], [6, 62 + flap * 0.5], [16, 62], [13, 84 + flap * 0.3], [25, 78], [28, 94], [38, 82]], '#0a0206');
      poly(g, [[36, 59], [5, 20 + flap], [7, 36 + flap], [15, 41 + flap * 0.7], [10, 58 + flap * 0.5], [19, 59], [17, 78 + flap * 0.3], [27, 74], [30, 88], [37, 79]], '#5a0c1c');
      poly(g, [[36, 59], [9, 25 + flap], [12, 36 + flap], [30, 60]], '#8a1a2c');
      limb(g, bez([37, 58], [22, 28 + flap], [3, 14 + flap]), 3, 0.8, H); limb(g, bez([36, 62], [22, 56], [7, 62 + flap * 0.5], 18), 2, 0.6, H); limb(g, bez([36, 66], [24, 68], [14, 83 + flap * 0.3], 18), 2, 0.6, H);
      limb(g, bez([48, 38], [24, 32], [34, 4], 34), 6.5, 0.6, H); // great horns
      for (let i = 0; i < 6; i++) { const [x, y] = bez([48, 38], [24, 32], [34, 4], 34)[5 + i * 4]; R(g, x - 4 + i * 0.4, y, 7 - i, 1, H[0]); }
      limb(g, bez([41, 46], [28, 42], [24, 34], 18), 3, 0.5, H);
    });
    for (let i = 0; i < 44; i++) { const [x, y] = edge(i / 44, 27 + Math.sin(i * 2.3 + t * 2) * 1.2); disc(g, x, y, 5.4 + br * 0.4, F[0]); }
    for (let i = 0; i < 44; i++) { const [x, y] = edge(i / 44, 27 + Math.sin(i * 2.3 + t * 2) * 1.2); disc(g, x, y, 4.6 + br * 0.4, i % 3 ? F[1] : F[2]); if (i % 4 === 0) disc(g, x - 1, y - 1, 1.6, F[3]); }
    plate(g, 22, F[0], 2); picture(g);
    for (let i = 0; i < 6; i++) { const y = 46 + i * 7; mirror(g, () => { poly(g, [[43, y - 2], [43, y + 3], [47 + (i % 2) * 2, y]], '#f0d8c0'); }); }
    [[38, 54, 4], [90, 54, 4], [36, 68, 5], [92, 68, 5], [38, 82, 4], [90, 82, 4], [47, 37, 3], [81, 37, 3], [44, 92, 3], [84, 92, 3], [27, 60, 2], [101, 60, 2], [24, 72, 2], [104, 72, 2]].forEach(([x, y, r], i) => eye(g, x, y, r, i % 3 ? '#ffb02a' : '#ff2f4a', t, i * 13 + 2));
    const o = 4 + Math.max(0, Math.sin(t * 1.3)) * 5; // the mouth
    poly(g, [[46, 90], [82, 90], [76, 94 + o], [64, 97 + o], [52, 94 + o]], F[0]); poly(g, [[49, 91], [79, 91], [73, 92 + o], [64, 95 + o], [55, 92 + o]], '#c0142a');
    poly(g, [[59, 92 + o * 0.5], [69, 92 + o * 0.5], [67, 100 + o * 1.6], [64, 103 + o * 1.6], [61, 100 + o * 1.6]], '#ff5a70'); R(g, 64, 94 + o * 0.5, 1, 6 + o, '#a01030');
    for (let i = 0; i < 7; i++) { poly(g, [[48 + i * 5, 90], [52 + i * 5, 90], [50 + i * 5, 95 + (i % 2)]], '#fff0e0'); }
    for (let i = 0; i < 4; i++) { const p = (t * 0.5 + i * 0.27) % 1; R(g, 52 + i * 8, 98 + p * 26, 1, 3, p < 0.8 ? '#ff2f4a' : '#7a0a1a'); }
    eye(g, C, 33, 8, '#ff2f4a', t, 99, true);
    embers(g, t, 22, HELL, 55, 56);
  },
  // 9 KIAMAT: a black hole, tentacles from the other side, one great eye
  (g, t) => {
    const V = ['#050008', '#1c0636', '#4a1280', '#d070ff'], X = ['#fff4ff', '#ff9af4', '#ff3ac8', '#8a1ae0', '#2a0660'], beat = Math.max(0, Math.sin(t * 2.4)) ** 8;
    disc(g, C, C, 60 + beat * 2, '#12021f'); disc(g, C, C, 52 + beat * 2, '#08000f');
    for (let i = 0; i < 260; i++) { // matter spiralling in
      const p = (hash(i) + t * (0.10 + hash(i * 3) * 0.10)) % 1, r = 62 - p * 34, a = hash(i * 7) * TAU + t * (0.7 + p * 2.2) + p * 5;
      R(g, C + Math.cos(a) * r, C + Math.sin(a) * r, p < 0.3 ? 2 : 1, 1, X[Math.min(4, Math.floor((1 - p) * 5))]);
    }
    for (let i = 0; i < 10; i++) { // tentacles
      const a = (i / 10) * TAU + 0.3 + Math.sin(t * 0.8 + i) * 0.12, L = 32 + hash(i) * 9, pts = Array.from({ length: 24 }, (_, k) => { const q = k / 23, b = a + Math.sin(t * 2.1 + i * 1.7 + q * 4) * 0.42 * q; return [C + Math.cos(b) * (24 + q * L), C + Math.sin(b) * (24 + q * L)]; });
      limb(g, pts, 5, 0.6, V); pts.forEach(([x, y], k) => { if (k % 4 === 2 && k < 19) R(g, x + 1, y + 1, 1, 1, '#ff9af4'); });
    }
    mirror(g, () => { limb(g, bez([46, 40], [20, 34], [26, 2], 34), 6, 0.6, ['#050008', '#120420', '#3a1a58', '#e0a0ff']); limb(g, bez([54, 36], [42, 22], [48, 3], 26), 4, 0.5, ['#050008', '#120420', '#3a1a58', '#e0a0ff']); limb(g, bez([42, 88], [22, 96], [18, 118], 26), 5, 0.6, ['#050008', '#120420', '#3a1a58', '#e0a0ff']); });
    frame(g, 28, ['#050008', '#16061f', '#2c1040', '#9a4ad0'], 5);
    const hot = beat > 0.4 ? '#ffffff' : Math.sin(t * 5) > 0 ? '#ff9af4' : '#ff3ac8';
    for (let c = 0; c < 14; c++) { let [x, y] = edge(c / 14 + 0.02, 28); for (let i = 0; i < 9; i++) { R(g, x, y, 1, 1, i < 6 ? hot : '#8a1ae0'); x += Math.round((hash(c * 20 + i) - 0.5) * 2.6) + Math.sign(C - x) * (i % 2); y += Math.round((hash(c * 31 + i) - 0.5) * 2.6) + Math.sign(C - y) * ((i + 1) % 2); } }
    picture(g);
    mirror(g, () => { for (let i = 0; i < 3; i++) limb(g, bez([40, 50 + i * 13], [44, 46 + i * 13], [50, 50 + i * 13 + Math.sin(t * 3 + i) * 1.5], 12), 2, 0.4, ['#050008', '#2c1040', '#9a4ad0', '#ffffff']); }); // claws
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t * 0.5, r = 47 + Math.sin(t * 1.4 + i) * 4, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r; poly(g, [[x, y - 4], [x + 3, y], [x, y + 4], [x - 3, y]], '#050008'); poly(g, [[x, y - 3], [x + 2, y], [x, y + 3], [x - 2, y]], i % 2 ? '#ff5cf0' : '#ffffff'); }
    for (const [i, x, y, r] of [[0, 36, 64, 4], [1, 92, 64, 4], [2, 46, 93, 3], [3, 82, 93, 3]]) eye(g, x, y, r, '#ff3ac8', t, i * 17 + 5, true);
    disc(g, C, 29, 15, V[0]); disc(g, C, 29, 13, V[1]); eye(g, C, 29, 12, beat > 0.4 ? '#ffffff' : '#ff3ac8', t, 7, true);
    const k = Math.floor(t * 9); for (let i = 0; i < 4; i++) if (hash(k + i * 31) > 0.45) { const a = hash(k * 3 + i) * TAU; bolt(g, [C + Math.cos(a) * 30, C + Math.sin(a) * 30], [C + Math.cos(a) * 60, C + Math.sin(a) * 60], k + i * 50, i % 2 ? '#ffffff' : '#ff9af4', 6); }
    if (hash(Math.floor(t * 7)) > 0.86) for (let i = 0; i < 4; i++) { const y = Math.floor(hash(k + i * 9) * 118), h = 2 + Math.floor(hash(k + i) * 5); g.drawImage(g.canvas, 0, y, N, h, Math.round((hash(k * 2 + i) - 0.5) * 14), y, N, h); } // reality slips
  },
];

export function drawBorder(g, tier, t) { g.clearRect(0, 0, N, N); DRAW[tier](g, t); }

// A live frame: a photo with a 128 x 128 canvas over it, shown at `scale` CSS px per pixel. One shared clock (~20 fps) paints only the frames
// on screen, paints frames that look the same once, and spends at most BUDGET ms per tick (the rest wait for the next one).
const BUDGET = 9, live = new Set(), still = matchMedia('(prefers-reduced-motion: reduce)');
const onScreen = new IntersectionObserver((es) => es.forEach((e) => { e.target.frame.vis = e.isIntersecting; }));
let raf = 0, last = 0;
function loop(now) {
  raf = live.size ? requestAnimationFrame(loop) : 0;
  if (now - last < (hemat() ? 300 : 48)) return;
  last = now;
  const done = new Map(), t0 = performance.now();
  for (const f of [...live]) {
    if (!f.el.isConnected) { if (now - f.born > 1500) { live.delete(f); onScreen.unobserve(f.el); } continue; }
    f.born = now; // it may be moved around while in use
    if (!f.vis || (still.matches && f.drawn === f.tier)) continue;
    const twin = done.get(f.tier);
    if (twin) { f.g.clearRect(0, 0, N, N); f.g.drawImage(twin, 0, 0); }
    else if (performance.now() - t0 > BUDGET) continue;
    else { drawBorder(f.g, f.tier, still.matches ? 1.3 : now / 1000 + f.off); done.set(f.tier, f.cv); live.delete(f); live.add(f); } // painted: back of the queue
    f.drawn = f.tier;
  }
}
// ava = { src, bg }: any picture, shown at full sharpness
export function borderEl(tier, ava, scale = 1, off = 0) {
  const el = document.createElement('span'), im = document.createElement('img'), cv = document.createElement('canvas');
  im.src = ava.src; im.alt = ''; if (ava.bg) im.style.background = ava.bg; cv.width = cv.height = N; el.append(im, cv); el.className = 'bd-cv'; el.style.width = el.style.height = `${N * scale}px`;
  el.setAttribute('role', 'img');
  const f = el.frame = { el, cv, g: cv.getContext('2d'), tier, off, born: performance.now(), vis: false };
  el.setTier = (n) => { f.tier = n; el.setAttribute('aria-label', `Border ${BORDERS[n].name}`); };
  el.setTier(tier); drawBorder(f.g, tier, 1.3); // never empty, not even for one frame
  live.add(f); onScreen.observe(el); raf ||= requestAnimationFrame(loop);
  return el;
}
