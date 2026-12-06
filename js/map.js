// Mission route (v0.8): one road with N waypoints and the objective at the top. What waits at
// each waypoint is unknown ("?") until the route wheel is spun; then the squad leader drives
// there by itself. Drawn as a tactical holo-map: terrain, contour lines, grid, fog of war and a
// radar sweep around the squad. The leader token is the machine's own 3D portrait.
import { drawText, measure } from './pixfont.js';
import { hash } from './data.js';
import { BIOME, disc } from './battle.js';
// v0.9: the map fills the whole stage (its size follows the screen), W/H set per view
let W = 280, H = 220;
import { NODE } from './rules.js';

const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 2 ** 32; };
const ICON = {
  fight: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '##...##', '##...##'],
  elite: ['.#####.', '#######', '#..#..#', '#######', '.##.##.', '.#.#.#.', '.......'],
  crate: ['#######', '#.....#', '#######', '#..#..#', '#.###.#', '#..#..#', '#######'],
  repair: ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'],
  mini: ['.#####.', '#.###.#', '#######', '##.#.##', '.#####.', '.#.#.#.', '.......'],
  boss: ['#.###.#', '#######', '##.#.##', '#######', '.#####.', '.#.#.#.', '#.....#'],
  goal: ['##.....', '#####..', '#######', '#####..', '##.....', '#......', '#......'],
  done: ['.......', '......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  ask: ['.###...', '#...#..', '....#..', '...#...', '..#....', '.......', '..#....'],
};
function icon(c, k, x, y, col, s = 1) { c.fillStyle = col; ICON[k].forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') c.fillRect(x + i * s, y + j * s, s, s); }); }

// Waypoints snake across the map in rows (left-right, then right-left), bottom to top;
// the final boss is the last point at the top.
export function routeLayout(n, seed = 1) {
  const r = rnd(seed);
  const P = n + 1;
  const C = Math.max(2, Math.min(4, Math.round(W / 80)));
  const R = Math.ceil(P / C);
  const top = 34, bot = H - 40;
  const pts = [];
  for (let i = 0; i < P; i++) {
    const row = Math.floor(i / C), k = i % C;
    const col = row % 2 ? C - 1 - k : k;
    const x = Math.round(W * (0.14 + (0.72 * col) / Math.max(1, C - 1)) + (r() - 0.5) * 14);
    const y = Math.round(R > 1 ? bot - ((bot - top) * row) / (R - 1) + (k - (C - 1) / 2) * 6 * (row % 2 ? -1 : 1) : (top + bot) / 2);
    pts.push({ x, y });
  }
  const goal = pts.pop();
  const start = { x: Math.round(W * 0.08), y: H - 14 };
  return { start, steps: pts, goal };
}

export function createMapView(canvas, run, { portrait = '' } = {}) {
  const ctx = canvas.getContext('2d');
  const n = run.route.length;
  let L = null;
  const bg = document.createElement('canvas');
  const me = { x: 0, y: 0, walking: false, dir: 1 };
  // the map follows the canvas' on-screen size (1.6 CSS px per map pixel); re-laid out when it changes
  const fit = () => {
    const w = Math.max(180, Math.round((canvas.clientWidth || 560) / 1.6)), h = Math.max(150, Math.round((canvas.clientHeight || 440) / 1.6));
    if (L && w === W && h === H) return;
    const kx = L ? w / W : 1, ky = L ? h / H : 1;
    W = w; H = h;
    canvas.width = W; canvas.height = H;
    bg.width = W; bg.height = H;
    const first = !L;
    L = routeLayout(n, hash(run.m.id));
    drawGround(bg.getContext('2d'), run.m, L);
    if (first) { me.x = L.start.x; me.y = L.start.y; } else { me.x *= kx; me.y *= ky; }
  };
  fit();
  let raf = 0, parts = [], floats = [], banner = null;
  const reveals = {};
  const img = new Image();
  if (portrait) img.src = portrait;
  const nodeAt = (i) => (i >= n ? L.goal : L.steps[i]);
  const blips = Array.from({ length: 12 }, (_, i) => { const r = rnd(hash(run.m.id) + i * 31); return { x: 14 + r() * (W - 28), y: 26 + r() * (H * 0.6), ph: r() * 6 }; });

  function frame(t) {
    raf = requestAnimationFrame(frame);
    fit();
    const c = ctx;
    c.drawImage(bg, 0, 0);
    // route line: travelled part bright, the rest dashed
    const pts = [L.start, ...L.steps, L.goal];
    for (let i = 0; i < pts.length - 1; i++) {
      const done = i < run.step || (i === run.step && run.atGoal && i === n);
      road(c, pts[i], pts[i + 1], done ? '#45e3ff' : '#45e3ff55', done ? 0 : t);
    }
    // enemy blips in the fog ahead (radar contacts)
    for (const b of blips) {
      if (b.y > me.y - 20) continue;
      const k = (Math.sin(t / 400 + b.ph) + 1) / 2;
      c.fillStyle = `rgba(255,70,60,${0.15 + 0.45 * k})`;
      c.fillRect(Math.round(b.x), Math.round(b.y), 2, 2);
    }
    // waypoints
    L.steps.forEach((p, i) => {
      const k = run.route[i];
      const done = i < run.step;
      const next = i === run.step && !run.atGoal;
      const col = k ? NODE[k].col : next ? '#ffd34a' : '#4a5f72';
      const rv = reveals[i];
      const pop = rv ? Math.max(0, 1 - (t - rv) / 400) : 0;
      hexBadge(c, p.x, p.y, 11 + Math.round(pop * 4), done ? '#45e3ff' : col, next && !k && Math.floor(t / 300) % 2);
      icon(c, done ? 'done' : k || 'ask', p.x - 7, p.y - 7, done ? '#45e3ff' : col, 2);
      const lab = k ? NODE[k].short : `TITIK ${i + 1}`;
      drawText(c, lab, Math.round(Math.max(2, Math.min(W - measure(lab) - 2, p.x - measure(lab) / 2))), p.y + 14, 1, done ? '#45e3ff' : col, '#000');
      if (next && !k) { const bob = Math.floor(t / 220) % 2; c.fillStyle = '#ffd34a'; c.fillRect(p.x - 3, p.y - 21 - bob, 7, 2); c.fillRect(p.x - 2, p.y - 19 - bob, 5, 1); c.fillRect(p.x - 1, p.y - 18 - bob, 3, 1); }
    });
    // objective
    const g = L.goal;
    const blink = Math.floor(t / 350) % 2;
    hexBadge(c, g.x, g.y, 13, blink ? '#ff4d6a' : '#ff3a2a', false);
    icon(c, 'boss', g.x - 7, g.y - 7, '#ff4d6a', 2);
    drawText(c, 'FINAL BOSS', Math.round(Math.max(2, Math.min(W - measure('FINAL BOSS') - 2, g.x - measure('FINAL BOSS') / 2))), g.y + 16, 1, '#ff4d6a', '#000');
    // radar sweep around the squad
    const sw = (t / 900) % (Math.PI * 2);
    c.fillStyle = '#45e3ff18';
    for (let r = 4; r < 34; r += 2) c.fillRect(Math.round(me.x + Math.cos(sw) * r), Math.round(me.y + Math.sin(sw) * r), 2, 2);
    c.fillStyle = '#45e3ff22'; ringPx(c, me.x, me.y, 34);
    // dust behind the leader
    if (me.walking && Math.random() < 0.5) parts.push({ x: me.x + (Math.random() - 0.5) * 10, y: me.y + 10, vx: (Math.random() - 0.5) * 0.4, vy: 0.25, life: 0.6, max: 0.6, col: '#c9b38a66', s: 2 });
    parts = parts.filter((p) => (p.life -= 1 / 60) > 0);
    for (const p of parts) { p.x += p.vx; p.y += p.vy; c.globalAlpha = Math.min(1, p.life / p.max + 0.2); c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), p.s || 1, p.s || 1); }
    c.globalAlpha = 1;
    // leader token: 3D portrait in a holo ring
    const bob = me.walking ? Math.round(Math.sin(t / 90)) : 0;
    c.fillStyle = '#00000088'; disc(c, me.x + 1, me.y + 3, 13);
    c.fillStyle = '#0b1016'; disc(c, me.x, me.y, 13);
    c.fillStyle = '#45e3ff'; ringPx(c, me.x, me.y, 13);
    if (img.complete && img.naturalWidth) {
      c.save(); c.beginPath(); c.arc(me.x, me.y, 12, 0, Math.PI * 2); c.clip();
      c.imageSmoothingEnabled = false;
      c.save(); c.translate(me.x, me.y - 2 + bob); if (me.dir < 0) c.scale(-1, 1);
      c.drawImage(img, -15, -15, 30, 30); c.restore();
      c.restore();
    }
    floats = floats.filter((f) => t < f.t1);
    for (const f of floats) { const k = (t - f.t0) / (f.t1 - f.t0); drawText(c, f.text, Math.round(f.x - measure(f.text) / 2), Math.round(f.y - k * 14), 1, f.col, '#000'); }
    // scanlines
    c.fillStyle = '#00000022';
    for (let y = (Math.floor(t / 60) % 3); y < H; y += 3) c.fillRect(0, y, W, 1);
    if (banner) {
      const k = (t - banner.t0) / 1200;
      if (k >= 1) banner = null;
      else {
        const h = Math.round(34 * Math.min(1, k * 8, (1 - k) * 8));
        const cy = Math.round(H / 2);
        c.fillStyle = '#000000d0'; c.fillRect(0, cy - h / 2, W, h);
        c.fillStyle = banner.col; c.fillRect(0, cy - h / 2, W, 2); c.fillRect(0, cy + h / 2 - 2, W, 2);
        if (h > 20) drawText(c, banner.text, Math.round(W / 2 - measure(banner.text)), cy - 7, 2, Math.floor(t / 120) % 2 ? '#ffffff' : banner.col, '#000');
      }
    }
  }
  raf = requestAnimationFrame(frame);

  return {
    reveal(i) { reveals[i] = performance.now(); },
    // Drive to waypoint i, or to the objective when i == route length.
    walkTo(i, speed = 1) {
      const to = nodeAt(i);
      const from = { x: me.x, y: me.y };
      me.dir = to.x >= from.x ? 1 : -1;
      const dur = (Math.hypot(to.x - from.x, to.y - from.y) * 14) / speed;
      me.walking = true;
      return new Promise((res) => {
        const t0 = performance.now();
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / dur);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          me.x = from.x + (to.x - from.x) * e; me.y = from.y + (to.y - from.y) * e;
          if (k < 1) requestAnimationFrame(step); else { me.walking = false; res(); }
        };
        step();
      });
    },
    float(text, col) { const t0 = performance.now(); floats.push({ x: me.x, y: me.y - 22, text, col, t0, t1: t0 + 1300 }); },
    banner(text, col) { banner = { text, col, t0: performance.now() }; return new Promise((r) => setTimeout(r, 1200)); },
    destroy() { cancelAnimationFrame(raf); },
  };
}

function road(c, a, b, col, t) {
  const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  c.fillStyle = col;
  for (let i = 0; i <= n; i += 2) {
    if (t && ((i + Math.floor(t / 70) * 2) / 2) % 4 < 1) continue;
    c.fillRect(Math.round(a.x + ((b.x - a.x) * i) / n) - 1, Math.round(a.y + ((b.y - a.y) * i) / n) - 1, 2, 2);
  }
}
function ringPx(c, x, y, r) { const k = Math.max(16, Math.round(r * 2.4)); for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 1, 1); } }
function hexBadge(c, x, y, r, col, flash) {
  const pts = Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3 + Math.PI / 6) * r, y + Math.sin(i * Math.PI / 3 + Math.PI / 6) * r]);
  const path = (dx = 0, dy = 0) => { c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px + dx, py + dy) : c.moveTo(px + dx, py + dy))); c.closePath(); };
  c.fillStyle = '#00000099'; path(2, 3); c.fill();
  c.fillStyle = flash ? '#ffffff' : col; path(); c.fill();
  const inner = pts.map(([px, py]) => [x + (px - x) * 0.82, y + (py - y) * 0.82]);
  c.fillStyle = '#0b1016'; c.beginPath(); inner.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill();
}

// Tactical map ground: biome base, terrain blocks, contour lines, grid, fog toward the front.
function drawGround(c, m, L) {
  const B = BIOME[m.biome] || BIOME.concrete;
  const r = rnd(hash(m.id) + 91);
  c.fillStyle = '#081016'; c.fillRect(0, 0, W, H);
  // terrain tint patches
  for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) {
    const v = Math.sin(x * 0.045 + hash(m.id) % 7) + Math.cos(y * 0.05) + Math.sin((x + y) * 0.03);
    c.fillStyle = v > 0.6 ? B.tile : v > -0.4 ? B.base : B.dark;
    c.globalAlpha = 0.45; c.fillRect(x, y, 6, 6); c.globalAlpha = 1;
  }
  // contour lines
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const v = Math.sin(x * 0.045 + hash(m.id) % 7) + Math.cos(y * 0.05) + Math.sin((x + y) * 0.03);
    if (Math.abs((v * 4) % 1) < 0.06) { c.fillStyle = '#45e3ff1c'; c.fillRect(x, y, 1, 1); }
  }
  // river / canal on water maps
  const wx = hash(`w${m.id}`) % 2 === 0 ? 14 : W - 22;
  for (let y = 0; y < H; y++) { const xx = Math.round(wx + Math.sin(y / 18) * 5); c.fillStyle = '#1b4a66aa'; c.fillRect(xx, y, 9, 1); c.fillStyle = '#5fb8d855'; if (y % 7 === 0) c.fillRect(xx + 2, y, 3, 1); }
  // buildings / rubble / trees
  for (let i = 0; i < Math.round((W * H) / 1800); i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * H), w = 6 + Math.floor(r() * 14), h = 5 + Math.floor(r() * 10);
    if (m.biome === 'snow') { c.fillStyle = '#e9f1f622'; disc(c, x, y, 3 + Math.floor(r() * 3)); c.fillStyle = '#2d4a3a'; c.fillRect(x - 1, y - 2, 3, 4); }
    else { c.fillStyle = '#00000066'; c.fillRect(x + 2, y + 2, w, h); c.fillStyle = '#121a22'; c.fillRect(x, y, w, h); c.fillStyle = '#45e3ff30'; c.fillRect(x, y, w, 1); c.fillRect(x, y, 1, h); if (m.biome === 'ruins' && r() < 0.4) { c.fillStyle = '#ff6a2a'; c.fillRect(x + 2, y + 2, 1, 1); } }
  }
  // map grid + coordinates
  for (let x = 0; x < W; x += 20) { c.fillStyle = '#45e3ff14'; c.fillRect(x, 0, 1, H); }
  for (let y = 0; y < H; y += 20) { c.fillStyle = '#45e3ff14'; c.fillRect(0, y, W, 1); }
  for (let i = 0; i < W / 20; i++) drawText(c, String.fromCharCode(65 + (i % 26)), i * 20 + 2, 2, 1, '#45e3ff44', null);
  // fog of war toward the front line
  for (let y = 0; y < 60; y += 2) { c.fillStyle = `rgba(4,7,10,${(0.45 * (60 - y)) / 60})`; c.fillRect(0, y, W, 2); }
  // frame corners
  c.fillStyle = '#45e3ff88';
  for (const [x, y, sx, sy] of [[1, 1, 1, 1], [W - 2, 1, -1, 1], [1, H - 2, 1, -1], [W - 2, H - 2, -1, -1]]) { c.fillRect(Math.min(x, x + sx * 9), y, 10, 1); c.fillRect(x, Math.min(y, y + sy * 9), 1, 10); }
  void L;
}
