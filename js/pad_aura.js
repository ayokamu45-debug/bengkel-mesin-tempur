// The aura of a machine on show (home pads and garage). The higher the tier, the bigger the thing that wakes up behind it:
// a short circuit, a furnace, a magnet, a blueprint, a jungle, a sea, a spring night, a clockwork, a volcano, a dragon,
// broken space, a black hole and at last the machine's own spirit in front of a galaxy.
// One loop of 14 small pictures is painted pixel by pixel, each only once and then kept, so on screen an aura
// costs two drawImage calls however rich it is. Never used in a fight.
const N = 14, FPS = 9, TAU = Math.PI * 2;
// colours: 1 deep, 2 main, 3 light, 4 white, 5 accent, 6 light accent, 7 dark, 8 and 9 extra; glow = light on the floor
const T = {
  F: { p: ['#5a4646', '#b08a86', '#f0c8b8', '#ffffff', '#ff8a4a', '#ffe0a0', '#241c22', '#7a6a70', '#9a8a90'], glow: 0.14 },
  E: { p: ['#7a2410', '#e8642a', '#ffc070', '#fff6d0', '#ff8a2a', '#ffe890', '#2a1210', '#a83818', '#ffd890'], glow: 0.3 },
  D: { p: ['#5a4a34', '#c9b38a', '#fff0c8', '#ffffff', '#8a7a60', '#e0d0a8', '#2a241c', '#a89468', '#d8c8a0'], glow: 0.26, ring: 1 },
  C: { p: ['#24506e', '#8ccbee', '#e6f6ff', '#ffffff', '#4a90c0', '#c0e8ff', '#0c2438', '#143c58', '#6fb0d8'], glow: 0.3, ring: 2 },
  B: { p: ['#0c5030', '#2cc46a', '#a4ff8c', '#ffffff', '#ffe45a', '#fff8c0', '#062a1c', '#168a4c', '#5cf08c'], glow: 0.36 },
  A: { p: ['#0e3c90', '#2488e0', '#7cd4ff', '#ffffff', '#1a60b8', '#c8f2ff', '#081e50', '#48b0f4', '#a8e4ff'], glow: 0.42 },
  S: { p: ['#8a2468', '#ff7cc0', '#ffc4e4', '#ffffff', '#ffe8c8', '#fff8ec', '#3a1830', '#d84c98', '#7a4a52'], glow: 0.46, ring: 1 },
  SS: { p: ['#7a4408', '#d8921c', '#ffd45a', '#fffbe0', '#a8640c', '#fff0a0', '#34200a', '#c07c14', '#ffb42a'], glow: 0.5, ring: 2 },
  SSS: { p: ['#8a1c08', '#ff6a1c', '#ffc040', '#fff8d0', '#d83a0c', '#ffe27a', '#24121a', '#442028', '#6a3438'], glow: 0.6 },
  'SSS+': { p: ['#780820', '#ff2c4c', '#ffa090', '#fff4e0', '#ffb020', '#ffe89a', '#1c0612', '#3c0a1c', '#a81430'], glow: 0.58, ring: 1 },
  EX: { p: ['#066a78', '#20e8c8', '#c8fff4', '#ffffff', '#3a7cf0', '#a0d0ff', '#050c24', '#0c2a50', '#12707c'], glow: 0.6, ring: 1 },
  'EX+': { p: ['#4a1c9a', '#9a5cff', '#8afff0', '#ffffff', '#ff7ae0', '#e8d0ff', '#05040e', '#1c1040', '#5cc8ff'], glow: 0.62 },
  GOD: { p: ['#a86c14', '#ffc83a', '#fff0b0', '#ffffff', '#5a6cf0', '#c4d0ff', '#0a0c28', '#1c2470', '#8a5ce8'], glow: 0.72, ring: 3 },
  EVENT: { p: ['#6a1290', '#ff5cf0', '#ffd8ff', '#ffffff', '#5cf7ff', '#d0fdff', '#12041e', '#38105c', '#28a8c0'], glow: 0.6, ring: 2 },
  SOVEREIGN: { p: ['#8a4a12', '#e8a02c', '#ffe08c', '#ffffff', '#ff2444', '#dfe8ff', '#0c0a20', '#34437e', '#8ea4de'], glow: 0.85 },
  'SOVEREIGN-R': { p: ['#4a061c', '#a00f2c', '#f23a48', '#ffffff', '#ff2444', '#dfe8ff', '#0c0a20', '#34437e', '#8ea4de'], glow: 0.85 }, // the same for a golden machine: crimson wheels
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rnd = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
// smooth noise that repeats every `per` cells upward: a flame scrolled by `per` cells ends where it began
const LAT = Float32Array.from({ length: 4096 }, (_, i) => rnd(i, 7));
function noise(x, y, per) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const y0 = ((yi % per) + per) % per, y1 = (y0 + 1) % per, a = (xi + 32) & 63, b = (a + 1) & 63;
  const p = LAT[y0 * 64 + a], q = LAT[y0 * 64 + b], r = LAT[y1 * 64 + a], s = LAT[y1 * 64 + b];
  return p + (q - p) * u + (r - p + (p - q - r + s) * u) * v;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// One picture: `ink` holds solid pixels (palette above), `mist` see-through light. Lengths are parts of the machine's height H.
function paint(tier, H, wide, tilt, f, front) {
  const K = T[tier]; tier = tier.replace('-R', ''); const ph = f / N, X = Math.ceil(H * 1.3), up = Math.ceil(H * 1.55), dn = Math.ceil(H * (0.12 + tilt * 0.55)), w = X * 2 + 1, h = up + dn + 1;
  const ink = new Uint8Array(w * h), mist = new Float32Array(w * h), tint = new Uint8Array(w * h);
  const R = H * (wide ? 0.6 : 0.46), S = Math.max(1, H / 75), sin = (v) => Math.sin(v * TAU), cos = (v) => Math.cos(v * TAU);
  const set = (x, y, c) => { x = Math.round(x) + X; y = up - Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) ink[y * w + x] = c; };
  const fog = (x, y, v, c = 0) => { x = Math.round(x) + X; y = up - Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) { const i = y * w + x; mist[i] += v; if (c) tint[i] = c; } };
  const each = (x0, x1, y0, y1, fn) => { for (let y = Math.max(-dn, Math.floor(y0 * H)); y <= Math.min(up, y1 * H); y++) for (let x = Math.max(-X, Math.floor(x0 * H)); x <= Math.min(X, x1 * H); x++) fn(x / H, y / H, x, y); };
  const dot = (x, y, r, c) => { const q = Math.ceil(r); for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) if (a * a + b * b <= r * r + 0.3) set(x + a, y + b, c); };
  const glow = (x, y, r, v, c) => { const q = Math.ceil(r); for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const d = Math.hypot(a, b) / r; if (d < 1) fog(x + a, y + b, v * (1 - d), c); } };
  const line = (x0, y0, x1, y1, c, r0 = 0, r1 = r0) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const k = i / n, r = r0 + (r1 - r0) * k, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; if (r < 0.6) set(x, y, c); else dot(x, y, r, c); } };
  const fill = (pts, c) => { let a = 1e9, b = -1e9; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } for (let y = Math.ceil(a); y <= b; y++) { const xs = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if ((p[1] <= y) !== (q[1] <= y)) xs.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])); }); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) if (typeof c === 'function') c(x, y); else set(x, y, c); } };
  const edge = (pts, c, r = 0) => pts.forEach((p, i) => line(...p, ...pts[(i + 1) % pts.length], c, r));
  const at = (pts, s = 1) => pts.map(([x, y]) => [x * H * s, y * H]);
  const curve = (P, k) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(k * n)), u = k * n - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u)); };
  // things standing on the floor ellipse: behind the machine they go to the back picture, the others to the front one
  const mine = (a) => front === Math.sin(a) < 0;
  const spot = (a, r) => [Math.cos(a) * r, Math.sin(a) * r * tilt];
  const floor = (r, c, th = 1, dash = 0, turn = 0) => { const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (!mine(a) || (dash && (((i / n + turn) * dash) % 1 + 1) % 1 > 0.58)) continue; for (let q = 0; q < th; q++) set(...spot(a, r + q), typeof c === 'function' ? c(a) : c); } };
  const cracks = (n, r1, hot) => { for (let i = 0; i < n; i++) { let a = (i / n) * TAU + rnd(i, 1) * 0.4, r = R * 0.5; if (!mine(a)) continue; let [x, y] = spot(a, r); for (let s = 0; s < 6; s++) { a += (rnd(i, s + 3) - 0.5) * 0.34; r += (R * r1 - R * 0.5) / 6; const [q, z] = spot(a, r), g = (((s / 6 - ph * 2 + rnd(i)) % 1) + 1) % 1, c = g < 0.25 ? 4 : g < 0.55 ? 6 : hot; line(q, z - 1, x, y - 1, 7, S > 1.2 ? 1 : 0); line(x, y, q, z, c, S > 1.2 && s < 4 ? 0.9 : 0); glow((x + q) / 2, (y + z) / 2 + 1, H * 0.07, g < 0.55 ? 0.7 : 0.35); if (s === 3) { const [u, v] = spot(a + 0.3, r + R * 0.2); line(q, z, u, v, hot); } [x, y] = [q, z]; } } };
  const embers = (n, top, c1, c2, wd = 1) => { for (let i = 0; i < n; i++) { const g = (ph + rnd(i, 5)) % 1; if (front !== i % 4 < 1) continue; const s = i % 2 ? 1 : -1, x = s * R * (0.4 + rnd(i) * 1.3 * wd) + sin(g + rnd(i, 2)) * H * 0.05, y = g * H * top * (0.55 + rnd(i, 8) * 0.5) * (front ? 0.6 : 1), c = g > 0.72 ? c2 : c1; set(x, y, c); if (g < 0.72) { set(x, y + 1, c); if (S > 1.15) { set(x + 1, y, c); set(x + 1, y + 1, c); } } } };
  const tongues = (r, l0, inner, outer) => { const fq = 11 / H; for (let x = -Math.floor(r); x <= r; x++) { const e = x / r, y0 = -Math.sqrt(1 - e * e) * r * tilt, n = noise(x * fq + 20, -ph * 5, 5) * 0.7 + noise(x * fq * 2 + 7, -ph * 9, 9) * 0.3, l = H * l0 * (0.15 + 1.5 * Math.max(0, n - 0.28)) * (0.45 + 0.9 * e * e); for (let y = 0; y < l; y++) { const k = y / l; if (k > 0.72) set(x, y0 + y, outer); else if (k > 0.45) set(x, y0 + y, inner); else fog(x, y0 + y, 0.7); } } };

  // light on the floor: strong at the ring, fading outward
  each(-1.3, 1.3, -1, 1.7 * tilt, (_, v, x, y) => { if (front !== y < 0) return; const r = Math.hypot(x, y / tilt) / R; if (r < 1.8 && (!front || r > 0.9)) fog(x, y, K.glow * (r < 1 ? 0.5 + r * 0.5 : (1.8 - r) / 0.8)); });

  if (tier === 'F') { // KORSLET: a broken lamp ring, smoke, wires spitting sparks
    const on = [1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1][f];
    floor(R * 1.08, (a) => (on && Math.floor(a * 3) % 3 ? 5 : 8), Math.max(1, Math.round(S * 1.4)), 14);
    for (let i = 0; i < 12; i++) { const g = (ph + rnd(i, 3)) % 1, s = i % 2 ? 1 : -1; if (front === i % 4 < 1) for (let q = 0; q < 34; q++) { const a = q * 2.4, r = Math.sqrt(q / 34) * H * (0.04 + g * 0.1); fog(s * R * (0.4 + rnd(i) * 0.7) + sin(g * 0.8 + rnd(i)) * H * 0.05 + Math.cos(a) * r, g * H * 1.05 + Math.sin(a) * r, 0.5 * (1 - g), 9); } }
    for (let i = 0; i < 3; i++) { const g = (ph * 1 + i / 3) % 1; if (front !== (i !== 1) || g > 0.34) continue; const s = i % 2 ? 1 : -1, x = s * R * (0.72 + rnd(i) * 0.2), y = H * (0.42 + rnd(i, 6) * 0.3); if (g < 0.12) { dot(x, y, 1.6 * S, 4); glow(x, y, H * 0.14, 0.9, 5); } for (let q = 0; q < 8; q++) { const a = rnd(i, q) * TAU, v = 0.4 + rnd(q, i) * 0.6, u = [x + Math.cos(a) * g * v * H * 0.8, y + Math.sin(a) * g * v * H * 0.5 - g * g * H * 2]; set(...u, g < 0.2 ? 4 : 6); set(u[0], u[1] + 1, 5); } }
  }
  if (tier === 'E') { // TUNGKU: the floor glows through its cracks
    cracks(11, 1.75, 5); embers(20, 0.9, 6, 5); if (front) tongues(R * 0.95, 0.1, 6, 5);
    if (!front) each(-0.6, 0.6, 0, 0.7, (x, y, a, b) => { const v = noise(x * 9 + 9, y * 5 - ph * 5, 5) * (1 - y / 0.7) * (1 - Math.abs(x) / 0.6); if (v > 0.26) fog(a, b, (v - 0.2) * 1.3, 5); });
  }
  if (tier === 'D') { // MAGNET: field lines and all the loose nuts, bolts and gears of the workshop
    if (!front) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const rx = H * (0.24 + k * 0.17), ry = H * (0.42 + k * 0.05), n = Math.ceil(ry * 5); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI - Math.PI / 2, g = (((i / n) * 5 - ph * 2 + k * 0.4) % 1 + 1) % 1; if (g < 0.6) { const q = [s * (H * 0.08 + Math.cos(a) * rx), H * 0.52 + Math.sin(a) * ry]; set(...q, g > 0.42 ? 3 : k % 2 ? 5 : 2); fog(q[0] + 1, q[1], 0.4); fog(q[0] - 1, q[1], 0.4); } } }
    for (let i = 0; i < 13; i++) { const a = ((i + ph) / 13) * TAU; if (!mine(a)) continue; const r = R * (1.35 + (i % 3) * 0.2), x = Math.cos(a) * r, y = Math.sin(a) * r * tilt + H * (0.1 + ((i * 5) % 13) / 13 * 0.85) + sin(ph + i * 0.3) * H * 0.02, z = H * (0.04 + (i % 3) * 0.008), k = i % 3;
      if (k === 2) { const q = a * 3; line(x - Math.cos(q) * z * 1.4, y - Math.sin(q) * z * 1.4, x + Math.cos(q) * z * 1.4, y + Math.sin(q) * z * 1.4, 7, z * 0.55); line(x - Math.cos(q) * z * 1.2, y - Math.sin(q) * z * 1.2, x + Math.cos(q) * z * 1.2, y + Math.sin(q) * z * 1.2, 8, z * 0.3); dot(x + Math.cos(q) * z * 1.3, y + Math.sin(q) * z * 1.3, z * 0.62, 3); }
      else for (let b = -z * 1.7; b <= z * 1.7; b++) for (let c = -z * 1.7; c <= z * 1.7; c++) { const d = Math.hypot(b, c), m = k ? Math.cos((Math.atan2(b, c) + a * 2) * 7) > 0 ? 1.35 : 1.05 : 1.15 + 0.12 * Math.cos((Math.atan2(b, c) + a) * 6); if (d < z * m + 1 && d > z * 0.42 - 1) set(x + c, y + b, d > z * m || d < z * 0.42 ? 7 : b - c > z * 0.5 ? 3 : b - c > -z * 0.5 ? 2 : 8); } }
  }
  if (tier === 'C') { // BLUEPRINT: the machine stands in front of its own drawing
    if (!front) { const W = 1.02, Y = 1.34, sw = 0.67 - 0.67 * cos(ph);
      each(-W, W, 0.02, Y, (x, y, a, b) => { const g = Math.round(H / 9), hot = Math.max(0, 1 - Math.abs(y - sw) * 6), big = b % (g * 4) === 0 || a % (g * 4) === 0; if (a % g === 0 || b % g === 0) fog(a, b, (big ? 0.62 : 0.3) + hot * 0.5, hot > 0.4 ? 3 : 2); else fog(a, b, 0.62 + hot * 0.2, 8); });
      line(-W * H, sw * H, W * H, sw * H, 4); const L = H * 0.13; for (const s of [-1, 1]) for (const [y, v] of [[0.04, 1], [Y, -1]]) { line(s * W * H, y * H, s * W * H - s * L, y * H, 3, S * 0.8); line(s * W * H, y * H, s * W * H, y * H + v * L, 3, S * 0.8); }
      const cr = (r, y, dash, k) => { const n = Math.ceil(r * H * 7); for (let i = 0; i < n; i++) if (((i / n + (ph * k) / dash) * dash) % 1 < 0.6) set(cos(i / n) * r * H, y * H + sin(i / n) * r * H, 3); }; cr(0.6, 0.62, 30, 2); cr(0.24, 0.98, 12, 1); // construction circles, measures
      for (const s of [-1, 1]) { const x = s * 0.86 * H; line(x, H * 0.12, x, H * 1.12, 6); for (let i = 0; i <= 10; i++) line(x - (i % 5 ? 1 : 3) * S, H * (0.12 + i * 0.1), x + (i % 5 ? 1 : 3) * S, H * (0.12 + i * 0.1), 6); const m = H * (0.12 + ((ph * (s > 0 ? 1 : 1) + (s > 0 ? 0 : 0.5)) % 1)); fill([[x - s * 2 * S, m], [x - s * 6 * S, m + 3 * S], [x - s * 6 * S, m - 3 * S]], 4); }
      line(-0.7 * H, 1.22 * H, 0.7 * H, 1.22 * H, 6); for (const x of [-0.7, 0, 0.7]) line(x * H, 1.18 * H, x * H, 1.26 * H, 6);
    }
    for (let i = 0; i < 2; i++) { const g = (ph + i / 2) % 1; for (let q = 0; q < R * 7; q++) { const a = (q / (R * 7)) * TAU; if (mine(a) && q % 5 < 3) set(...spot(a, R * 1.05).map((v, k) => (k ? v + g * H * 0.5 : v)), g > 0.7 ? 5 : 3); } }
  }
  if (tier === 'B') { // HUTAN HIDUP: steel woken up by a jungle; stems, leaves and fireflies
    const leaf = (x, y, a, l, c) => { const n = [-Math.sin(a), Math.cos(a)], d = [Math.cos(a), Math.sin(a)], q = (b, e) => [x + d[0] * l * b + n[0] * l * e, y + d[1] * l * b + n[1] * l * e], o = [q(-0.04, 0), q(0.35, 0.34), q(0.75, 0.24), q(1.1, 0), q(0.75, -0.24), q(0.35, -0.34)]; fill(o, c); edge(o, 7); line(x, y, ...q(0.9, 0), 3); };
    const V = front ? [[-1.12, 0.3, -1], [1.16, 0.26, 1], [-0.8, 0.16, 1], [0.74, 0.17, -1]] : [[-0.5, 1.36, -1], [0.55, 1.42, 1], [-0.95, 1.05, -1], [1, 0.98, 1], [-0.15, 1.5, -1], [0.2, 1.46, 1]];
    V.forEach(([x0, l, s], i) => { const n = Math.ceil(l * H), sway = sin(ph + i * 0.23) * 0.03, y0 = front ? -Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(x0) / 1.3) ** 2)) * R * tilt * 1.1 : 0; let px, py; const P = (k) => [H * (x0 * (wide ? 0.72 : 0.6) + s * (0.42 * k + 0.1 * Math.sin(k * 7 + i)) * (front ? 0.3 : 1) + sway * k * k * 3), y0 + n * (k - 0.22 * k * k * k)];
      for (let j = 0; j <= n; j++) { const k = j / n, [x, y] = P(k); dot(x, y, S * (2.1 - k * 1.5) + 1, 7); } for (let j = 0; j <= n; j++) { const k = j / n, [x, y] = P(k), r = S * (2.1 - k * 1.5); if (r > 0.6) dot(x, y, r, 8); else set(x, y, 8); if (((k * 3 - ph + i * 0.3) % 1 + 1) % 1 < 0.16) set(x, y, 3); [px, py] = [x, y]; }
      const m = front ? 3 : 8; for (let j = 1; j <= m; j++) { const k = j / (m + 0.4), [x, y] = P(k), d = j % 2 ? 1 : -1; leaf(x, y, (d > 0 ? 0.35 : Math.PI - 0.35) + sway * 4 * d + (j % 3) * 0.14 * d, H * (front ? 0.13 : 0.24 - k * 0.09), j % 3 ? 2 : 8); }
      if (!front && i < 4) { for (let q = 0; q < 6; q++) dot(px + cos(q / 6 + ph / 6) * S * 4, py + sin(q / 6 + ph / 6) * S * 4, S * 2.1, 9); dot(px, py, S * 2.3, 5); glow(px, py, H * 0.16, 0.8, 5); } });
    for (let i = 0; i < 16; i++) { if (front !== i % 3 < 1) continue; const x = H * ((rnd(i) - 0.5) * 2 + 0.08 * sin(ph + rnd(i, 1))), y = H * (0.1 + rnd(i, 2) * 1.15 + 0.06 * cos(ph + rnd(i, 3))), b = 0.5 + 0.5 * sin(ph + rnd(i, 4)); if (Math.abs(x) < H * 0.3) continue; glow(x, y, H * 0.06, b, 5); if (b > 0.3) dot(x, y, S * 0.7, 6); }
  }
  if (tier === 'A') { // SAMUDRA: one great wave rises and folds over the machine
    if (!front) { const P = [[-1.28, -0.02], [-1.16, 0.5], [-0.92, 0.98], [-0.5, 1.32], [0.02, 1.42], [0.46, 1.3], [0.78, 1.04], [0.9, 0.78]], Q = [[1.28, -0.02], [0.5, 0.16], [-0.12, 0.2], [-0.48, 0.42], [-0.44, 0.84], [-0.06, 1.1], [0.42, 1.06], [0.86, 0.8]], n = Math.ceil(H * 3.4), m = Math.ceil(H * 0.95), br = 0.02 * sin(ph);
      for (let i = 0; i <= n; i++) { const s = i / n, a = curve(P, s), b = curve(Q, s); for (let j = 0; j <= m; j++) { const k = j / m, x = (a[0] + (b[0] - a[0]) * k) * H, y = (a[1] + (b[1] - a[1]) * k + br * s) * H, st = (((k * 5.5 + 0.5 * Math.sin(s * 9) * (1 - s) + noise(s * 6, k * 4, 64) * 0.5 - ph) % 1) + 1) % 1; set(x, y, k < 0.035 ? 3 : st < 0.12 ? 9 : st < 0.3 ? 8 : st < 0.62 ? 2 : st < 0.85 ? 5 : 1); } }
      for (let i = 0; i < 56; i++) { const s = 0.3 + (i / 56) * 0.7, [x, y] = curve(P, s), r = S * (1.4 + 3.4 * s * s * (0.5 + 0.5 * sin(ph + rnd(i)))) ; dot(x * H, (y + br * s) * H, r + 1, 6); dot(x * H, (y + br * s) * H, r, 4); if (s > 0.55 && i % 2) { const b = curve(Q, s), d = 0.1 + 0.1 * rnd(i) + 0.04 * sin(ph + rnd(i, 2)), u = [x + (b[0] - x) * 0.4 + 0.02, y + (b[1] - y) * 0.4 - d]; line(x * H, y * H, u[0] * H, u[1] * H, 4, S * 2, 0); } } // foam claws
      for (let i = 0; i < 26; i++) { const g = (ph + rnd(i)) % 1, x = 0.5 + rnd(i, 1) * 0.5 + g * 0.25, y = 1.32 - rnd(i, 2) * 0.3 + g * 0.2 - g * g * 1.25; if (y > 0) dot(x * H, y * H, S * (rnd(i, 3) > 0.6 ? 1.3 : 0.6), i % 3 ? 4 : 9); }
      for (let i = 0; i < 26; i++) dot((-1.24 + i * 0.033) * H, H * (0.015 + 0.025 * sin(ph + rnd(i))), S * (1.6 + rnd(i, 3) * 1.8) * Math.min(1, 0.3 + i / 6), i % 3 ? 4 : 6); // foam where it leaves the floor
      for (let i = 0; i < 40; i++) fog(curve(Q, 0.35 + rnd(i) * 0.5)[0] * H, (0.2 + rnd(i, 4)) * H, 0.7, 6); }
    for (let q = 0; q < 3; q++) for (let x = -Math.floor(R * (1.9 - q * 0.22)); x <= R * (1.9 - q * 0.22); x++) { const r = R * (1.9 - q * 0.22), e = x / r, s = front ? -1 : 1, y0 = s * Math.sqrt(1 - e * e) * r * tilt * 0.9, l = (0.5 + 0.5 * Math.sin((x / H) * 16 + s * ph * TAU + q * 2)) * H * 0.05 * (1 - e * e * 0.6); for (let y = -S; y < l; y++) if (y > l - 1.6 * S) set(x, y0 + y, q === 1 ? 4 : 3); else fog(x, y0 + y, 0.9, q % 2 ? 8 : 2); }
  }
  if (tier === 'S') { // MALAM SAKURA: a full moon, a blossoming branch, a storm of petals
    if (!front) { const mx = -0.12 * H, my = 0.86 * H, r = 0.6 * H; each(-1.2, 1.2, 0, 1.55, (_, v, x, y) => { const d = Math.hypot(x - mx, y - my) / r; if (d < 1) { const c = noise(x / H * 5 + 4, y / H * 5 + 2, 64) * 0.7 + noise(x / H * 11, y / H * 11, 64) * 0.3; set(x, y, d > 0.96 ? 4 : c > 0.62 ? 3 : (x - mx) / r + (y - my) / r < -0.7 ? 3 : 5); } else if (d < 1.5) fog(x, y, 0.95 * (1.5 - d) / 0.5, 2); });
      const B = [[1.28, 0.18], [1.02, 0.62], [0.92, 1.02], [0.62, 1.3], [0.12, 1.4], [-0.42, 1.34], [-0.86, 1.16]], sw = 0.012 * sin(ph), pt = (k) => { const [x, y] = curve(B, k); return [x * H, (y + sw * k * 3) * H]; }, n = Math.ceil(H * 3);
      for (const [c, o] of [[7, 1.4], [9, 0]]) { for (let i = 0; i <= n; i++) { const k = i / n; dot(...pt(k), S * (3.6 - 3 * k) + o, c); } for (const [k, a, l] of [[0.3, 2.6, 0.3], [0.45, 0.9, 0.24], [0.62, 4.2, 0.24], [0.78, 4.7, 0.2]]) { const [x, y] = pt(k); line(x, y, x + Math.cos(a) * l * H, y + Math.sin(a) * l * H, c, S * 1.3 + o, o * 0.6); } }
      const tufts = [[0.3, 0, 0], [0.42, 0, 0.03], [0.5, 0.05, 0.1], [0.55, 0, 0], [0.66, 0.02, 0.05], [0.76, 0, 0], [0.86, 0, 0.03], [0.95, 0, 0], [1, 0, 0], [0.3, -0.26, 0.16], [0.45, 0.15, 0.18], [0.62, -0.11, -0.2], [0.78, 0, -0.2]];
      tufts.forEach(([k, dx, dy], i) => { const [x, y] = pt(k); for (let q = 0; q < 15; q++) { const a = q * 2.4, r2 = Math.sqrt(q / 15) * H * 0.125; dot(x + dx * H + Math.cos(a) * r2, y + dy * H + Math.sin(a) * r2 * 0.8, S * (1.9 + rnd(i, q)), Math.sin(a) < -0.35 ? 8 : q % 4 ? 2 : 3); } for (let q = 0; q < 4; q++) dot(x + dx * H + (rnd(i, q) - 0.5) * H * 0.16, y + dy * H + (rnd(q, i) - 0.3) * H * 0.12, S * 0.8, 4); }); }
    for (let i = 0; i < 44; i++) { const g = (ph + rnd(i)) % 1, a = g * TAU * (i % 3 ? 1 : 0.5) + rnd(i, 1) * TAU, r = R * (1 + rnd(i, 2) * 1.2); if (!mine(a)) continue; const x = Math.cos(a) * r, y = Math.sin(a) * r * tilt + (1 - g) * H * (0.6 + rnd(i, 3) * 0.7), q = a * 3; line(x, y, x + Math.cos(q) * S * 2.4, y + Math.sin(q) * S * 1.6, i % 4 ? 2 : 3, S * 0.9, 0.4); }
  }
  if (tier === 'SS') { // JAM RAKSASA: the clockwork that drives everything, teeth really gripping each other
    if (!front) { const gear = (gx, gy, r, n, turn, core) => each(gx - r - 0.1, gx + r + 0.1, gy - r - 0.1, gy + r + 0.1, (x, y, a, b) => { const dx = x - gx, dy = y - gy, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx) / TAU + 1, k = ((an + turn) * n) % 1, tooth = Math.min(k, 1 - k) * 2, rim = r + 0.075 * Math.max(0, Math.min(1, (tooth - 0.38) * 5)); if (d > rim + 0.018) return; if (d > rim) return set(a, b, 7); const li = (dy - dx) / d, sp = (((an + turn) * core) % 1 + 1) % 1, arm = Math.abs(sp - 0.5) * d * TAU / core < 0.045;
        if (d > r * 0.76) set(a, b, d > rim - 0.022 ? (li > 0.2 ? 4 : 3) : d < r * 0.79 ? 1 : d > r * 0.94 ? (li > 0 ? 3 : 9) : li > 0.5 ? 9 : li > -0.5 ? 2 : 8); else if (d < r * 0.3) set(a, b, d < r * 0.09 ? 7 : d < r * 0.13 ? 4 : d > r * 0.26 ? 1 : li > 0 ? 3 : 2); else if (arm) set(a, b, li > 0 ? 9 : 5); else if (Math.abs(sp - 0.5) * d * TAU / core < 0.062) set(a, b, 7); else fog(a, b, 0.55, 1); });
      const r1 = 0.58, r2 = 0.29, D = r1 + r2 + 0.04, pos = [[2.62, 9], [0.52, 9], [1.62, 9]]; pos.forEach(([a, n], i) => { const gx = Math.cos(a) * D * (i === 2 ? 0.99 : 1), gy = 0.66 + Math.sin(a) * D * (i === 2 ? 0.8 : 1); if (i < 2) gear(gx, gy, r2, n, -ph / n + a / TAU + 0.5 / n - (a * 18) / TAU / n, 3); });
      gear(0, 0.66, r1, 18, ph / 18, 6); for (const s of [-1, 1]) gear(s * 0.74, 0.3, 0.17, 7, (s * ph) / 7, 3); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; if (mine(a)) { line(...spot(a, R * 1.3), ...spot(a, R * (i % 3 ? 1.4 : 1.55)), i % 3 ? 3 : 4, S * (i % 3 ? 0.6 : 1.1)); } } for (const [v, l] of [[1, 1.24], [2, 1.1]]) { const a = -ph * TAU * (v === 1 ? 1 : 1) / 1 + v; if (mine(a)) line(...spot(a, R * 0.5), ...spot(a, R * l), v === 1 ? 4 : 6, S); } floor(R * 1.62, 9, Math.ceil(S)); embers(18, 1.1, 6, 9);
  }
  if (tier === 'SSS') { // GUNUNG MELETUS
    if (!front) { const top = 0.98, crater = 0.2, side = (y) => crater + Math.pow(1 - y / top, 1.35) * 1.02;
      const puffs = Array.from({ length: 22 }, (_, i) => { const g = (ph + i * 0.618) % 1, s = rnd(i, 2) - 0.5; return [s * (0.3 + g * 1.9), 1.14 + g * 0.17 + 0.06 * Math.abs(s) * g, 0.07 + g * 0.11, g]; });
      each(-1.3, 1.3, 0.9, 1.55, (x, y, a, b) => { const d = Math.hypot(x * 0.75, y - 1.16); if (d < 0.8) fog(a, b, (0.8 - d) * 0.8, 5); });
      for (const [k, c] of [[0.03, 7], [0, 8]]) for (const [x, y, r] of puffs) dot(x * H, y * H, (r + k) * H, c); // ash cloud, lit from below
      for (const [x, y, r, g] of puffs) { dot(x * H - r * 0.12 * H, y * H + r * 0.2 * H, r * 0.68 * H, 9); if (g < 0.5) for (let q = 0; q < 12; q++) { const a = Math.PI * (1.2 + q * 0.05); set((x + Math.cos(a) * r * 0.86) * H, (y + Math.sin(a) * r * 0.86) * H, g < 0.25 ? 2 : 5); } }
      each(-1.3, 1.3, 0, top, (x, y, a, b) => { const e = side(y) + (noise(3 + (x > 0 ? 9 : 0), y * 14, 64) - 0.5) * 0.09, d = Math.abs(x); if (d > e) return; const lit = noise(x * 8 + y * 3 + 11, y * 7 - Math.abs(x) * 6, 64); set(a, b, d > e - 0.02 ? 5 : lit > 0.62 ? 9 : lit > 0.4 ? 8 : 7); for (let i = 0; i < 6; i++) { const w0 = 0.035 + 0.02 * rnd(i) + (1 - y) * 0.02, c = ((i - 2.5) / 2.5) * (side(y) - 0.07) + Math.sin(y * 13 + i * 2) * 0.035, q = Math.abs(x - c); if (q < w0) { const g = noise(i * 7, y * 9 + ph * 6, 6); set(a, b, q > w0 * 0.72 ? 1 : q > w0 * 0.42 ? 5 : g > 0.56 ? 4 : g > 0.36 ? 6 : 2); } else if (q < w0 * 2.4) fog(a, b, 0.4); } });
      for (let k = 0; k < 2; k++) for (let i = 0; i < 38; i++) { const g = (ph + rnd(i, 1)) % 1, vx = (rnd(i, 2) - 0.5) * 1.9, x = vx * g + (rnd(i, 3) - 0.5) * 0.2, y = top + (0.75 + rnd(i, 4) * 0.75) * g - 1.75 * g * g; if (y < 0.05) continue; const r = S * (2.6 - g * 1.6); if (!k) { dot(x * H, y * H, r + 1.2, 5); for (let q = 1; q < 6; q++) { const z = Math.max(0, g - q * 0.014); set((vx * z + (rnd(i, 3) - 0.5) * 0.2) * H, (top + (0.75 + rnd(i, 4) * 0.75) * z - 1.75 * z * z) * H, 2); } } else dot(x * H, y * H, r, g < 0.35 ? 4 : 6); }
      each(-0.26, 0.26, top - 0.08, top + 0.4, (x, y, a, b) => { const k = (y - top + 0.08) / 0.48, v = 0.2 * (1 - k * 0.75) * (0.65 + 0.7 * noise(3, y * 10 - ph * 10, 10)) - Math.abs(x + 0.05 * k * Math.sin(y * 20 - ph * TAU)); if (v > 0) set(a, b, v < 0.025 ? 5 : v < 0.055 ? 2 : v < 0.095 ? 6 : 4); }); }
    cracks(13, 1.9, 2); if (front) tongues(R * 1.2, 0.2, 6, 2); embers(26, 1.3, 6, 2, 1.3);
  }
  if (tier === 'SSS+') { // NAGA MERAH: a dragon has put its head behind the machine
    if (!front) { const br = 0.018 * sin(ph), Y = (p) => p.map(([x, y]) => [x, y + br]);
      each(-1.3, 1.3, 0, 1.55, (x, y, a, b) => { const v = noise(x * 4 + 20, y * 3.4 - ph * 4, 4), d = Math.hypot(x * 0.82, y - 0.7); if (d < 1.15) fog(a, b, Math.max(0, 1.15 - d) * v * 1.1, 9); });
      for (const s of [-1, 1]) { // horns, cheek spikes, half a skull, brow, eye
        const horn = Y([[0.3, 1.16], [0.5, 1.42], [0.82, 1.52], [1.2, 1.44], [0.98, 1.36], [0.82, 1.24], [0.72, 1.04]]), h2 = Y([[0.74, 0.98], [1.02, 1.12], [1.28, 1.08], [1.08, 0.96], [0.86, 0.8]]), h3 = Y([[0.8, 0.76], [1.04, 0.78], [1.22, 0.66], [1, 0.62], [0.78, 0.56]]);
        for (const q of [h3, h2, horn]) { const u = at(q, s); fill(u, (x, y) => set(x, y, ((Math.abs(x) + y * 0.4) / H * 11) % 1 < 0.22 ? 7 : 8)); edge(u, 9, S * 0.7); const c = at(q.slice(0, 4), s); c.forEach((p, i) => { if (i) line(...c[i - 1], ...p, 3); }); }
        const skull = at(Y([[0, 1.2], [0.2, 1.24], [0.46, 1.2], [0.74, 1.04], [0.86, 0.8], [0.8, 0.52], [0.62, 0.3], [0.46, 0.08], [0.2, 0.02], [0, 0.02]]), s);
        fill(skull, (x, y) => { const u = Math.abs(x) / H, v = y / H, row = Math.floor(v * 13), q = ((u * 11 + (row % 2) * 0.5) % 1) - 0.5, z = (v * 13) % 1; set(x, y, z < 0.2 + Math.abs(q) * 0.9 && z > Math.abs(q) * 0.9 - 0.06 ? (u + v * 0.3 > 0.7 ? 9 : 1) : u > 0.7 ? 8 : 7); }); skull.forEach((p, i) => { if (i && i < 9) line(...skull[i - 1], ...p, 2, S * 0.9); });
        const ey = 0.79 + br, ex = 0.56, open = 1 - 0.12 * (0.5 + 0.5 * sin(ph)); fill(at([[0.28, ey - 0.13], [0.5, ey + 0.14], [0.82, ey + 0.2], [0.8, ey - 0.02], [0.58, ey - 0.17]], s), 7);
        each(s > 0 ? 0.28 : -0.84, s > 0 ? 0.84 : -0.28, ey - 0.2, ey + 0.22, (x, y, a, b) => { const u = (Math.abs(x) - ex) / 0.25, v = (y - ey - u * 0.06) / (0.125 * open), d = u * u + Math.abs(v) ** 1.5; if (d > 1.12) { if (d < 2.6) fog(a, b, 0.5, 2); return; } const px = (Math.abs(x) - ex + 0.02 * s * sin(ph)) / 0.034, pu = px * px + (v * 0.92) ** 2; set(a, b, d > 0.94 ? 1 : pu < 1 ? 7 : pu < 2.6 ? 4 : (Math.atan2(v, u) * 7 + 20) % 1 < 0.35 ? 5 : d < 0.45 ? 6 : d < 0.72 ? 5 : 2); });
        const brow = at([[0.2, ey + 0.03], [0.5, ey + 0.24], [0.9, ey + 0.32], [0.86, ey + 0.2], [0.54, ey + 0.12], [0.26, ey - 0.06]], s); fill(brow, 8); edge(brow, 2, S * 0.6); glow(s * ex * H, ey * H, H * 0.34, 0.8, 2);
        for (let i = 0; i < 4; i++) { const x = 0.26 + i * 0.12, y = 0.17 + i * 0.075, l = 0.13 - i * 0.015; const u = at([[x, y + 0.04], [x + 0.075, y + 0.06], [x + 0.045, y - l]], s); fill(u, 3); edge(u, 7); line(u[0][0], u[0][1], u[2][0], u[2][1], 4); }
        for (let i = 0; i < 9; i++) { const g = (ph + i / 9) % 1; glow(s * (0.7 + g * 0.55) * H, (0.24 + g * 0.22 + 0.03 * sin(i * 0.3)) * H, H * (0.05 + g * 0.1), 0.9 * (1 - g), 5); } } } // hot breath
    if (front) tongues(R * 1.15, 0.2, 3, 2); embers(24, 1.2, 6, 2, 1.3);
  }
  if (tier === 'EX') { // RUANG RETAK: space breaks like glass and another sky shows
    const M = 15, cy = 0.72, rad = (i) => (i % 2 ? 0.98 : 0.66) * (0.86 + rnd(i % M, 3) * 0.3), P = Array.from({ length: M }, (_, i) => { const a = ((i + rnd(i, 1) * 0.5) / M) * TAU; return [Math.cos(a) * rad(i) * H, Math.max(0.03 * H, (cy + Math.sin(a) * rad(i) * 0.86) * H)]; });
    if (!front) { P.forEach((p, i) => { let [x, y] = p, a = Math.atan2(y - cy * H, x); for (let s = 0; s < 3; s++) { a += (rnd(i, s) - 0.5) * 0.7; const q = [x + Math.cos(a) * H * 0.14, y + Math.sin(a) * H * 0.14]; line(x, y, ...q, s < 1 ? 3 : 2, s < 1 ? S * 0.7 : 0); glow(...q, H * 0.05, 0.5); [x, y] = q; } });
      fill(P, (x, y) => { const u = x / H, v = y / H, r = Math.hypot(u, v - cy), an = Math.atan2(v - cy, u) / TAU + 1, sw = noise(an * 12 % 12 + r * 5, r * 6 - ph * 4, 4) * 0.7 + noise(u * 7 + 9, v * 7, 64) * 0.3, st = rnd(x, y); set(x, y, st > 0.988 ? 4 : st > 0.978 ? ((st * 9999 + ph * 2) % 1 < 0.5 ? 6 : 3) : sw > 0.68 ? 2 : sw > 0.58 ? 1 : sw > 0.5 ? 9 : sw > 0.4 ? 8 : 7); });
      edge(P, 2, S * 1.6); edge(P, 4, S * 0.5); P.forEach(([x, y]) => glow(x, y, H * 0.12, 0.6)); }
    for (let i = 0; i < 18; i++) { const g = (ph + rnd(i, 7)) % 1, a = (i / 18) * TAU + 0.2, near = i % 3 === 0; if (front !== near) continue; const r = (near ? 0.62 : 0.8) + g * 0.45, x = Math.cos(a) * r * H, y = near ? H * (0.12 + rnd(i) * 0.5 + g * 0.2) : (cy + Math.sin(a) * r * 0.8) * H, z = H * (0.05 + rnd(i, 2) * 0.05) * (1 - g * 0.6), q = rnd(i, 5) * TAU + ph * TAU * (i % 2 ? 1 : -1), p3 = [0, 2.3, 3.9].map((o, k) => [x + Math.cos(q + o) * z * (k ? 0.8 : 1.4), y + Math.sin(q + o) * z * (k ? 0.8 : 1.4)]); if (near && Math.abs(x) < H * 0.4) continue; fill(p3, i % 2 ? 2 : 9); edge(p3, 3); line(...p3[0], ...p3[1], 4); }
    floor(R * 1.35, 3, Math.ceil(S), 9, ph / 9);
  }
  if (tier === 'EX+') { // LUBANG HITAM: light itself is bent around it
    const cy = 0.84, r0 = 0.4; if (!front) {
      each(-1.3, 1.3, 0, 1.55, (x, y, a, b) => { const dy = y - cy, r = Math.hypot(x, dy), an = Math.atan2(dy, x) / TAU + 1; if (r < r0) return set(a, b, 7);
        const cd = Math.hypot(x, dy / 0.2 - x * 0.35), ca = Math.atan2(dy / 0.2 - x * 0.35, x) / TAU + 1; // the ring seen nearly edge-on
        const halo = r < 0.72 ? noise((r - r0) * 22, ((an + ph / 3) * 6) % 6 + 0, 2) * 0.5 + (1 - (r - r0) / 0.32) * 0.75 : 0;
        if (r < r0 + 0.028) return set(a, b, 4); if (halo > 0.86) set(a, b, 3); else if (halo > 0.72) set(a, b, 6); else if (halo > 0.58) set(a, b, 5); else if (halo > 0.42) set(a, b, 2); else if (halo > 0.3) set(a, b, 1); else if (r < 1.2) { const st = rnd(a, b); if (st > 0.994) set(a, b, st > 0.997 ? 4 : 6); else fog(a, b, (1.2 - r) * 0.75, 1); } });
      each(-1.28, 1.28, cy - 0.5, cy + 0.5, (x, y, a, b) => { const dy = y - cy + x * 0.1, d = Math.hypot(x, dy / 0.17); if (d < 0.46 || d > 1.26 || (dy > 0 && Math.hypot(x, dy) < r0 + 0.02)) return; const an = Math.atan2(dy / 0.17, x) / TAU + 1, v = noise(d * 17, ((an + ph / 2) * 8) % 8, 4) * 0.62 + (1.26 - d) * 0.62 + (x < 0 ? 0.08 : 0); if (v > 0.82) set(a, b, 4); else if (v > 0.68) set(a, b, 3); else if (v > 0.55) set(a, b, 9); else if (v > 0.43) set(a, b, 5); else if (v > 0.31) set(a, b, 2); else if (v > 0.2) set(a, b, 1); });
      for (let i = 0; i < 22; i++) { const g = (ph + rnd(i)) % 1, r = 1.25 - g * 0.8, a = rnd(i, 1) * TAU + g * 3.2; for (let q = 0; q < 6; q++) { const aa = a - q * 0.03, rr = r + q * 0.012; set(Math.cos(aa) * rr * H, (cy + Math.sin(aa) * rr * 0.62) * H, q < 2 ? 4 : q < 4 ? 6 : 2); } } }
    for (let k = 0; k < 5; k++) { const g = (k + 1 - ph) / 5; floor(R * (0.95 + g * 0.95), k % 2 ? 9 : 2, k < 2 ? Math.ceil(S) : 1); } // the floor is pulled inward
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; if (mine(a)) line(...spot(a, R * 1.02), ...spot(a + 0.22, R * 1.9), 1); }
    for (let i = 0; i < 12; i++) { const a = ((i + ph) / 12) * TAU; if (!mine(a)) continue; const r = R * (1.45 + (i % 3) * 0.16), x = Math.cos(a) * r, y = Math.sin(a) * r * tilt + H * (0.12 + ((i * 5) % 12) / 12 * 0.5), z = H * (0.022 + rnd(i) * 0.03); dot(x, y, z + 1, 7); dot(x, y, z, 1); dot(x - z * 0.3, y + z * 0.4, z * 0.55, i % 2 ? 2 : 3); }
  }
  if (tier === 'GOD') { // KELAHIRAN GALAKSI: behind it, the spirit of the machine itself stands up (drawn by the game, see drawSpirit)
    const cy = 0.82; if (!front) { each(-1.3, 1.3, 0, 1.55, (x, y, a, b) => { const X1 = x * 0.93 + (y - cy) * 0.36, Y1 = ((y - cy) * 0.93 - x * 0.36) / 0.72, r = Math.hypot(X1, Y1), an = Math.atan2(Y1, X1) / TAU, arm = Math.cos((an * 2 + Math.log(r + 0.06) * 0.72 + ph) * TAU), v = (arm * 0.5 + 0.5) * (1.28 - r) + noise(x * 9 + 20, y * 9 + 3, 64) * 0.42 - 0.22 + Math.max(0, 0.34 - r) * 2.4, st = rnd(a, b); if (r > 1.3) return; if (st > 0.985 && r < 1.1) return set(a, b, (st * 7777 + ph) % 1 < 0.6 ? 4 : 3); if (v > 1.02) set(a, b, 4); else if (v > 0.84) set(a, b, 3); else if (v > 0.68) set(a, b, 2); else if (v > 0.56) set(a, b, 9); else if (v > 0.42) set(a, b, 5); else if (v > 0.27) set(a, b, 8); else if (r < 1.12) fog(a, b, (1.12 - r) * 1.3, 7); });
      const C = [[-1.05, 0.55], [-0.9, 0.98], [-1.12, 1.3], [-0.62, 1.42]], C2 = [[1.08, 0.42], [0.92, 0.86], [1.16, 1.14], [0.8, 1.4], [0.5, 1.48]]; for (const q of [at(C), at(C2)]) q.forEach((p, i) => { if (i) line(...q[i - 1], ...p, 6); }); [...at(C), ...at(C2)].forEach(([x, y], i) => { const l = S * (3 + 2 * (0.5 + 0.5 * sin(ph + i * 0.21))); glow(x, y, H * 0.11, 0.9, 3); line(x - l, y, x + l, y, 3); line(x, y - l, x, y + l, 3); dot(x, y, S * 1.2, 4); }); } // two star signs
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.1; if (!mine(a)) continue; const [x, y] = spot(a, R * 1.5), l = H * (0.16 + 0.2 * (0.5 + 0.5 * sin(ph + i * 0.37))); for (let q = 0; q < l; q++) { const k = 1 - q / l; for (let e = -Math.round(2 * S * k); e <= 2 * S * k; e++) fog(x + e, y + q, 0.95 * k, 3); } line(x, y, x, y + l * 0.5, 4); }
    floor(R * 1.5, 4, Math.ceil(S)); embers(30, 1.4, 4, 2, 1.4);
  }
  if (tier === 'SOVEREIGN') { // SERAFIM BAJA: six wings of steel blades open behind it, and great wheels full of eyes turn around it, behind and in front
    // behind the machine's body everything lies in shadow, so the machine stands free of it whatever its colour
    const shade = (x, y) => { const d = Math.hypot(x / (wide ? 0.58 : 0.36), (y - 0.42) / 0.5); return d > 1 ? 1 : 0.3 + 0.7 * d * d; };
    const STEEL = [7, 8, 9, 6, 4], GOLD = [7, 1, 2, 3, 4], ink2 = (x, y, v, ramp) => { x = Math.round(x); y = Math.round(y); if (!front) v *= shade(x / H, y / H); const k = Math.max(0, Math.min(0.999, v)) * (ramp.length - 1), i = Math.floor(k); set(x, y, ramp[i + (k - i > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0)]); };
    // one blade: bent, pointed, with a bright spine, fine cuts and a dark lower edge
    const blade = (x0, y0, a, l, w, bend, lit, hot) => { const n = Math.ceil(l * H * 1.15), m = Math.ceil(w * H * 1.3), c = Math.cos(a), s = Math.sin(a);
      for (let i = 0; i <= n; i++) { const u = i / n, hw = w * Math.min(1, 0.4 + u * 1.7) * Math.pow(1 - u, 0.7) * 1.22 + 0.002, bx = x0 + c * l * u - s * bend * u * u, by = y0 + s * l * u + c * bend * u * u;
        for (let j = -m; j <= m; j++) { const v = j / m, x = (bx - s * v * hw) * H, y = (by + c * v * hw) * H; if (y < 0) continue; const cut = ((u * 13 - Math.abs(v) * 1.6) % 1 + 1) % 1 < 0.14 && Math.abs(v) > 0.3;
          ink2(x, y, Math.abs(v) > 0.86 ? (v * c > 0 ? 0.95 : 0.04) : Math.abs(v) < 0.1 ? 1 : lit * (0.42 + 0.5 * u) + (v * c > 0 ? 0.24 : -0.1) - (cut ? 0.22 : 0) + hot * (0.3 + 0.5 * u), STEEL); } } };
    // a wing: blades along an arm, long ones first, two rows of short ones over them, then the golden arm itself
    const wing = (s, A, a0, a1, l0, l1, n, w, lit, ofs) => { const beat = sin(ph + ofs) * 0.045, arm = (k) => { const [x, y] = curve(A, Math.min(0.999, k)); return [x * s, y + beat * k * 0.7]; }, ang = (k) => { const a = a0 + (a1 - a0) * Math.pow(k, 0.85) + beat * (1 + k); return s > 0 ? a : Math.PI - a; };
      for (const [row, L, W] of [[0, 1, 1], [1, 0.56, 0.95], [2, 0.3, 0.85]]) for (let i = 0; i < n; i++) { const k = (i + row * 0.33) / (n - 0.2); if (k > 1) continue; const [x, y] = arm(0.12 + k * 0.88), g = (((k * 0.8 + row * 0.12 - ph + ofs) % 1) + 1) % 1; blade(x, y, ang(k), (l0 + (l1 - l0) * Math.sin(k * 1.9) / 0.95) * L, w * W, s * -0.07 * L, lit + row * 0.07, g < 0.16 ? 1 - g / 0.16 : 0); }
      const q = Math.ceil(H * 0.8); for (const rim of [1, 0]) for (let i = 0; i <= q; i++) { const k = i / q, [x, y] = arm(k), r = H * 0.028 * (1.15 - k * 0.6); for (let b = -r - 1; b <= r + 1; b++) for (let a = -r - 1; a <= r + 1; a++) { const d = Math.hypot(a, b); if (d <= r + rim) ink2(x * H + a, y * H + b, rim ? 0 : 0.55 + (b / r) * 0.4 - (((k * 9) % 1) < 0.12 ? 0.4 : 0), GOLD); } } };
    // an eye that looks out of the wheel
    const eye = (x, y, r, sq, rot) => { const c = Math.cos(rot), s = Math.sin(rot), q = Math.ceil(r * 1.9); glow(x, y, r * 2.4, 0.3, 5); for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const u = (a * c + b * s) / (r * 1.6 * Math.max(0.25, sq)), v = (b * c - a * s) / r, d = Math.abs(v) + u * u * 0.95; if (d > 1.12) continue; const p = Math.hypot(u * 1.6 * Math.max(0.25, sq), v); set(x + a, y + b, d > 0.86 ? 7 : p < 0.2 ? 7 : p < 0.5 ? 5 : p < 0.6 ? 1 : 4); } if (r > 3) set(x - r * 0.2, y + r * 0.3, 4); };
    // a wheel in real space: `inc` how far it lies down, `roll` how it leans; the near half belongs to the front picture
    const wheel = (cy, r, inc, roll, bw, eyes, turn) => { const n = Math.ceil(r * H * 7.4), m = Math.ceil(bw * H * 1.3), ci = Math.cos(inc), si = Math.sin(inc), c = Math.cos(roll), s = Math.sin(roll), pt = (a, q) => { const X0 = Math.cos(a) * r, Y0 = Math.sin(a) * r * ci + q * si, z = -Math.sin(a) * r * si; return [(X0 * c - Y0 * s) * H, (cy + X0 * s + Y0 * c) * H, z]; };
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (front !== Math.sin(a) < 0) continue; const e = (((i / n - turn / eyes) * eyes * 3) % 1 + 1) % 1; for (let j = -m; j <= m; j++) { const v = j / m, [x, y] = pt(a, v * bw), out = Math.abs(v) > 0.72; ink2(x, y, Math.abs(v) > 0.93 ? 0 : (front ? 0.5 : 0.24) + 0.32 * Math.cos(a - 2.1) * (front ? -1 : 1) + v * 0.2 + (out ? 0.22 : e < 0.08 ? -0.4 : 0), GOLD); } }
      for (let i = 0; i < eyes; i++) { const a = ((i + turn) / eyes) * TAU; if (front !== Math.sin(a) < 0) continue; const [x, y] = pt(a, 0); eye(x, y, bw * H * 0.98, Math.abs(Math.sin(a)), roll); } };
    const sw = 0.05 * sin(ph);
    if (!front) { const cy = 0.8;
      each(-1.3, 1.3, 0, 1.55, (x, y, a, b) => { const d = Math.hypot(x / 1.26, (y - cy) / (y > cy ? 0.74 : 0.95)); if (d >= 1) return; const an = Math.atan2(y - cy, x) / TAU + 1, ray = noise(an * 40 % 40, 3 + ph * 4, 4); fog(a, b, (1 - d) * (0.6 + ray * 1.1) * shade(x, y), 2); });
      for (const s of [-1, 1]) wing(s, [[0.06, 0.62], [0.2, 0.56], [0.36, 0.5], [0.46, 0.4]], -1.45, -0.28, 0.34, 0.62, 8, 0.045, 0.46, 0.3); // low pair
      for (const s of [-1, 1]) wing(s, [[0.04, 0.9], [0.1, 1.02], [0.17, 1.1], [0.2, 1.16]], 0.35, 1.36, 0.28, 0.36, 6, 0.036, 0.56, 0.6); // the pair over its head
      // the sun wheel behind the head
      const R0 = 0.47; for (let i = 0; i < 24; i++) { const a = ((i + ph * 2) / 24) * TAU, l = i % 2 ? 0.1 : 0.17, c = Math.cos(a), s = Math.sin(a), P = (r, e) => [(c * r - s * e) * H, (cy + s * r + c * e) * H]; fill([P(R0, 0.026), P(R0 + l, 0), P(R0, -0.026)], 2); fill([P(R0, 0.026), P(R0 + l, 0), P(R0, 0)], 3); line(...P(R0, -0.026), ...P(R0 + l, 0), 1); }
      each(-0.6, 0.6, cy - 0.6, cy + 0.6, (x, y, a, b) => { const r = Math.hypot(x, y - cy); if (r > R0 + 0.012 || r < R0 - 0.085) return; const an = Math.atan2(y - cy, x), v = (r - R0 + 0.036) / 0.048, k = ((an / TAU + 1 - ph / 36) * 36) % 1; ink2(a, b, Math.abs(v) > 0.86 ? 0 : 0.5 + 0.34 * Math.cos(an - 2.1) + (Math.abs(v) > 0.6 ? 0.2 : k < 0.3 ? -0.34 : 0), GOLD); });
      for (const s of [-1, 1]) wing(s, [[0.08, 0.72], [0.26, 0.9], [0.46, 1], [0.6, 0.98]], -1.05, 1.0, 0.46, 0.66, 12, 0.052, 0.6, 0); } // the great pair
    wheel(0.42, 0.86, 1.3 + sw, 0.2, 0.04, 10, ph); wheel(0.4, 0.7, 1.3 - sw, -0.24, 0.034, 8, -ph);
    for (let i = 0; i < 9; i++) { const g = (ph + rnd(i, 4)) % 1; if (front !== i % 3 < 1) continue; const s = i % 2 ? 1 : -1, x = s * (0.35 + rnd(i, 1) * 0.75) + 0.05 * sin(g * 1.5 + rnd(i)), y = (1 - g) * (0.5 + rnd(i, 2) * 0.6); blade(x, y + 0.02, 0.5 * sin(g * 2 + rnd(i)) + (s > 0 ? 0.4 : 2.7), 0.085, 0.014, 0.02, 0.6, 0.3); } // blades that came loose
    floor(R * 1.5, 3, Math.ceil(S * 1.3)); floor(R * 1.68, 2, Math.ceil(S * 0.8), 24, ph / 12); embers(34, 1.45, 4, 3, 1.4);
  }
  if (tier === 'EVENT') { // GLITCH: something that should not be in this game
    if (!front) { each(-1.15, 1.15, 0, 1.45, (x, y, a, b) => { const row = Math.floor(y * 22), k = rnd(row, f >> 1), sh = k > 0.72 ? (rnd(row, f) - 0.5) * 0.5 : 0, d = Math.hypot((x - sh) / 0.95, (y - 0.7) / 0.75); if (d > 1) return; const c = rnd(Math.floor((x - sh) * 9), row); if (d > 0.955) set(a, b, k > 0.5 ? 5 : 2); else if (c > 0.93) set(a, b, k > 0.6 ? 5 : 2); else if (c > 0.86) fog(a, b, 0.7, 5); else fog(a, b, b % 3 ? 0.4 : 0.8, c > 0.4 ? 2 : 8); });
      for (let i = 0; i < 14; i++) { const s = rnd(i, f >> 1), x = (rnd(i, 3) - 0.5) * 2.3 * H, y = (0.1 + rnd(i, 4) * 1.2) * H, l = H * 0.24 * s; for (let q = 0; q < Math.ceil(2 * S); q++) { line(x, y + q, x + l, y + q, 2); line(x + 3 * S, y + q - 2 * S, x + 3 * S + l, y + q - 2 * S, 5); } } }
    embers(22, 1.3, 6, 2, 1.3);
  }
  if (K.ring) { const c = tier === 'S' ? 3 : 2; floor(R * 1.08, c, Math.max(1, Math.round(S * 1.5))); if (K.ring > 1) floor(R * 1.26, 3, Math.max(1, Math.round(S)), 12, ph / 6); if (K.ring > 2) floor(R * 1.38, 2, Math.max(1, Math.round(S))); }

  const d = new Uint8ClampedArray(w * h * 4), pal = [null, ...K.p.map(rgb)], [m, lt] = [pal[2], pal[3]];
  for (let i = 0; i < ink.length; i++) {
    let c = pal[ink[i]], a = 255;
    if (!c) { const v = Math.min(0.95, mist[i]) * 6, q = Math.floor(v) + (v % 1 > BAYER[(((i / w) | 0) & 3) * 4 + ((i % w) & 3)] ? 1 : 0); if (!q) continue; a = q * 30; c = tint[i] ? pal[tint[i]] : q > 4 ? lt : m; }
    d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = a;
  }
  return { d, w, h, x: X, y: up };
}

// The painting is done beside the game by a worker (this same file), so the screen never waits for it.
const inWorker = typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function';
if (inWorker) self.onmessage = ({ data: [id, f, ...a] }) => { const b = paint(...a, f, false), c = paint(...a, f, true); self.postMessage([id, f, b, c], [b.d.buffer, c.d.buffer]); };
let helper = null, asked = 0, busy = 0, empty = -999; // empty = when an aura without any picture last asked: those go first
function hire() {
  if (helper !== null) return helper;
  try {
    helper = new Worker(import.meta.url, { type: 'module' });
    helper.onmessage = ({ data: [id, f, b, c] }) => { asked--; const s = sets.get(id); if (s) keep(s, f, b, c); };
    helper.onerror = () => { helper = false; asked = 0; }; // old browser: paint here, one picture at a time
  } catch { helper = false; }
  return helper;
}
// Finished pictures per tier and size.
const sets = new Map();
const shelf = ({ d, w, h, x, y }) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(d, w, h), 0, 0); return { cv, x, y }; };
const keep = (s, f, b, c) => { s.back[f] = shelf(b); s.front[f] = shelf(c); };
// the player's own choice in MENU, kept on this device
const KEY = 'bmt-aura';
let shown = true;
try { shown = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode, or the helper thread */ }
export const auraOn = () => shown;
export function setAura(on) { shown = on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } }
export function drawAura(g, tier, x, y, { H, wide = false, tilt = 0.26, t = 0, front = false, still = false }) {
  if (!shown || !T[tier]) return;
  if (tier.startsWith('SOV')) H *= 1.24; // the top tier stands well clear of the machine, a broad MECHA too
  H = Math.max(40, Math.round(H / 6) * 6);
  const id = `${tier}|${H}|${wide ? 1 : 0}|${tilt}`; let s = sets.get(id);
  if (s) sets.delete(id); else s = { back: [], front: [], sent: [], at: -1 };
  sets.set(id, s); if (sets.size > 9) sets.delete(sets.keys().next().value);
  if (!front) {
    const f = Math.floor(t * FPS) % N, now = performance.now();
    if (!s.back[f]) { // until this one is there, the last one stays
      if (s.at < 0) empty = now;
      if (!still && hire()) { if (!s.sent[f] && asked < 2 && (s.at < 0 || now - empty > 60)) { s.sent[f] = 1; asked++; helper.postMessage([id, f, tier, H, wide, tilt]); } }
      else if (still ? s.at < 0 : now - busy > 90) { keep(s, f, paint(tier, H, wide, tilt, f, false), paint(tier, H, wide, tilt, f, true)); busy = performance.now(); }
    }
    if (s.back[f]) s.at = f;
  }
  const p = (front ? s.front : s.back)[s.at];
  if (p) g.drawImage(p.cv, Math.round(x) - p.x, Math.round(y) - p.y);
}

// GOD: the machine's own spirit, half again as tall, standing behind it. Made once from the machine's picture.
const ghosts = new WeakMap();
export function drawSpirit(g, by, x, y, { scale, t = 0, draw }) {
  if (!shown) return;
  let p = ghosts.get(by);
  if (!p || p.scale !== scale) {
    const k = scale * 1.5, W = Math.ceil(k * 130), H = Math.ceil(k * 110), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const q = cv.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = false; draw(q, W >> 1, H - 8, k);
    const im = q.getImageData(0, 0, W, H), d = im.data, on = Uint8Array.from({ length: W * H }, (_, i) => (d[i * 4 + 3] > 127 ? 1 : 0));
    for (let i = 0; i < on.length; i++) { const o = i * 4; if (!on[i]) { d[o + 3] = 0; continue; }
      const rim = !(on[i - 1] && on[i + 1] && on[i - W] && on[i + W]) || !(on[i - 2] && on[i + 2]), l = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2], c = rim ? [255, 255, 255, 255] : l > 150 ? [255, 250, 214, 235] : l > 95 ? [255, 218, 104, 215] : l > 45 ? [232, 160, 40, 195] : [120, 70, 20, 165];
      d.set(c, o); }
    q.putImageData(im, 0, 0); p = { cv, scale, x: W >> 1, y: H - 8 }; ghosts.set(by, p);
  }
  g.globalAlpha = 0.86 + 0.1 * Math.sin(t * 1.6); g.drawImage(p.cv, Math.round(x) - p.x, Math.round(y - 2 * scale - Math.sin(t * 1.1) * 2 * scale) - p.y); g.globalAlpha = 1;
}
