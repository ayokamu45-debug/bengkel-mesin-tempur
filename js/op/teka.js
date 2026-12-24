// OPERASI: the puzzle rooms, rules only (runs in node too). Cells of 60 px, 11 x 7, in the middle of the room.
//   dorong = push crates onto the plates, cermin = turn mirrors until the laser reaches the core,
//   saklar = every switch also flips its two neighbours, jejak = remember the safe path over the live floor.
export const G = 60, COLS = 11, ROWS = 7, X = (c) => 110 + G * (c + 0.5), Y = (r) => 40 + G * (r + 0.5);
const DIR = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] }, TURN = [{ e: 'n', w: 's', n: 'e', s: 'w' }, { e: 's', w: 'n', n: 'w', s: 'e' }]; // mirror / and \
export const TEKA = {
  dorong: { name: 'GUDANG PETI', tip: (q) => `Dorong 2 peti kayu ke kotak kuning TARUH SINI · ${q.goal.filter(([c, r]) => q.box.some((o) => o.c === c && o.r === r)).length}/2 · Mentok? Injek ULANG` },
  cermin: { name: 'LORONG CAHAYA', tip: () => 'Deketin cermin, terus PUTER sampai laser merah kena INTI', act: 'PUTER' },
  saklar: { name: 'RUANG SAKLAR', tip: (q) => `Nyalain semua saklar jadi hijau · ${q.node.filter((o) => o.on).length}/5 · Tiap dipencet, 2 di sebelahnya ikut berubah`, act: 'PENCET' },
  jejak: { name: 'LANTAI SETRUM', tip: (q) => `Hafalin jalur hijau, terus jalan dari panah kiri ke TUJUAN · ${q.at + 1}/${q.path.length}` },
};
const block = (c, r, s = 46) => [X(c) - s / 2, Y(r) - s / 2, s, s];

export function makeTeka(type, rnd) {
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), id = (c, r) => c + r * COLS;
  for (;;) {
    const q = { type, t: 0, done: false, walls: [], near: null, held: true };
    if (type === 'dorong') {
      const used = new Set(), take = (c0, c1, r0, r1) => { for (;;) { const c = int(c0, c1), r = int(r0, r1); if (!used.has(id(c, r)) && !(c === 5 && (r === 0 || r === 6))) { used.add(id(c, r)); return [c, r]; } } };
      q.goal = [take(2, 8, 1, 5), take(2, 8, 1, 5)]; q.box = [take(2, 8, 1, 5), take(2, 8, 1, 5)].map(([c, r]) => ({ c, r, c0: c, r0: r, x: X(c), y: Y(r), push: 0 })); q.cell = Array.from({ length: 6 }, () => take(1, 9, 0, 6)); q.walls = q.cell.map(([c, r]) => block(c, r)); q.reset = { x: 56, y: 430, on: false };
      const n = solveBoxes(q)?.length; if (n >= 4 && n <= 11) return q;
    } else if (type === 'cermin') {
      const used = new Set(); let c = 0, r = int(1, 5), d = 'e', ok = true; q.src = { c, r, d }; used.add(id(c, r)); q.mir = [];
      const go = (n) => { while (n-- && ok) { c += DIR[d][0]; r += DIR[d][1]; if (c < 0 || r < 0 || c >= COLS || r >= ROWS || used.has(id(c, r))) ok = false; used.add(id(c, r)); } };
      for (let i = 0; i < 4 && ok; i++) { go(int(2, d === 'e' || d === 'w' ? 4 : 3)); const want = int(0, 1); q.mir.push({ c, r, want, s: int(0, 1), spin: 0 }); d = TURN[want][d]; }
      go(int(2, 3)); if (!ok) continue; q.end = { c, r }; const far = (a, b) => q.mir.every((m) => Math.max(Math.abs(m.c - a), Math.abs(m.r - b)) > 1);
      for (let n = 0, k = 0; n < 60 && k < 5; n++) { const a = int(1, 9), b = int(1, 5); if (used.has(id(a, b)) || !far(a, b)) continue; used.add(id(a, b)); if (k++ < 2) q.mir.push({ c: a, r: b, want: null, s: int(0, 1), spin: 0 }); else q.walls.push(block(a, b)); }
      trace(q); if (!q.lit && q.mir.filter((m) => m.want != null && m.want !== m.s).length >= 2) return q;
    } else if (type === 'saklar') {
      q.node = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return { x: 440 + Math.cos(a) * 215, y: 255 + Math.sin(a) * 140, on: true, hop: 0 }; });
      const n = [0, 1, 2, 3, 4].sort(() => rnd() - 0.5).slice(0, int(2, 3)); for (const i of n) flip(q, i); if (q.node.some((o) => !o.on)) return q;
    } else {
      let r = int(2, 4); q.path = [[2, r]]; let turns = 0;
      for (let c = 3; c <= 8; c++) { q.path.push([c, r]); if (c < 8 && rnd() < 0.75) { const to = int(1, 5); if (to !== r) turns++; while (r !== to) { r += Math.sign(to - r); q.path.push([c, r]); } } }
      q.at = -1; q.show = 0; q.bad = 0; q.zap = null; if (turns >= 2 && q.path.length <= 15) return q;
    }
  }
}
const flip = (q, i) => { for (const k of [i, (i + 1) % 5, (i + 4) % 5]) { q.node[k].on = !q.node[k].on; q.node[k].hop = 1; } };
// presses still needed, for the hint
export function switchesLeft(q) { for (let m = 0; m < 32; m++) { const on = q.node.map((o) => o.on); for (let i = 0; i < 5; i++) if (m >> i & 1) for (const k of [i, (i + 1) % 5, (i + 4) % 5]) on[k] = !on[k]; if (on.every(Boolean)) return [0, 1, 2, 3, 4].filter((i) => m >> i & 1); } return []; }
function trace(q) {
  let { c, r, d } = q.src; q.beam = [[c, r]]; q.lit = false; const wall = new Set(q.walls.map(([x, y, w]) => `${x + w / 2},${y + w / 2}`));
  for (let n = 0; n < 200; n++) {
    c += DIR[d][0]; r += DIR[d][1]; if (c < 0 || r < 0 || c >= COLS || r >= ROWS || wall.has(`${X(c)},${Y(r)}`) || (c === q.src.c && r === q.src.r)) { q.beam.push([c - DIR[d][0] * 0.4, r - DIR[d][1] * 0.4]); return; }
    if (c === q.end.c && r === q.end.r) { q.beam.push([c, r]); q.lit = true; return; }
    const m = q.mir.find((o) => o.c === c && o.r === r); if (m) { q.beam.push([c, r]); d = TURN[m.s][d]; }
  }
}
// fewest pushes that put both crates on plates: list of [crate, direction], or null
export function solveBoxes(q) {
  const W = COLS + 4, at = (c, r) => (r + 1) * W + c + 2, open = new Uint8Array(W * (ROWS + 2)), aim = new Set(q.goal.map(([c, r]) => at(c, r))), move = { e: 1, w: -1, n: -W, s: W }, seen = new Set(), mark = new Uint32Array(open.length), todo = new Int32Array(open.length); let run = 0;
  for (let r = 0; r < ROWS; r++) for (let c = -1; c <= COLS; c++) open[at(c, r)] = c < 0 || c >= COLS ? 1 : 2; for (const [c, r] of q.cell) open[at(c, r)] = 0; // 1 = side aisle (no crates), 2 = floor
  let now = [{ a: at(q.box[0].c, q.box[0].r), b: at(q.box[1].c, q.box[1].r), p: at(-1, 3), way: [] }];
  for (let depth = 0; depth < 13 && now.length; depth++) {
    const next = [];
    for (const { a, b, p, way } of now) {
      if (aim.has(a) && aim.has(b)) return way;
      run++; let n = 1, low = p; todo[0] = p; mark[p] = run; while (n) { const z = todo[--n]; if (z < low) low = z; for (const k in move) { const m = z + move[k]; if (open[m] && m !== a && m !== b && mark[m] !== run) { mark[m] = run; todo[n++] = m; } } }
      const key = (Math.min(a, b) * 200 + Math.max(a, b)) * 200 + low; if (seen.has(key)) continue; seen.add(key);
      for (const i of [0, 1]) for (const k in move) { const o = i ? b : a, to = o + move[k]; if (open[to] === 2 && to !== a && to !== b && mark[o - move[k]] === run) next.push({ a: i ? a : to, b: i ? to : b, p: o, way: [...way, [i, k]] }); }
    }
    now = next;
  }
  return null;
}
// things to bump into, next to the walls
export const solids = (q) => (q.type === 'dorong' ? q.box.map((o) => [o.x - 26, o.y - 26, 52, 52]) : q.type === 'cermin' ? [...q.mir, q.src, q.end].map((o) => block(o.c, o.r, 34)) : q.type === 'saklar' ? q.node.map((o) => [o.x - 16, o.y - 12, 32, 24]) : []);

export function stepTeka(q, P, I, dt, { say, hurt }) {
  if (q.done) return; q.t += dt; const press = I.fire && !q.held; q.held = !!I.fire; q.near = null;
  const items = q.type === 'cermin' ? q.mir : q.type === 'saklar' ? q.node : []; let best = 64;
  for (const o of items) { const x = o.x ?? X(o.c), y = o.y ?? Y(o.r), d = Math.hypot(x - P.x, y - P.y); if (o.spin) o.spin = Math.max(0, o.spin - dt * 5); if (o.hop) o.hop = Math.max(0, o.hop - dt * 4); if (d < best) { best = d; q.near = o; } }
  if (press && q.near) {
    const o = q.near; if (q.type === 'cermin') { o.s ^= 1; o.spin = 1; trace(q); say('turn', { x: X(o.c), y: Y(o.r) }); if (q.lit) q.done = true; } else { flip(q, q.node.indexOf(o)); say('flip', { x: o.x, y: o.y, on: o.on }); if (q.node.every((n) => n.on)) q.done = true; }
  }
  if (q.type === 'dorong') {
    for (const o of q.box) { // a crate moves one cell when it is leaned on for a moment
      const tx = X(o.c), ty = Y(o.r), v = 330 * dt; o.x += Math.max(-v, Math.min(v, tx - o.x)); o.y += Math.max(-v, Math.min(v, ty - o.y)); if (Math.abs(tx - o.x) + Math.abs(ty - o.y) > 1) continue;
      const dx = o.x - P.x, dy = o.y - P.y, flat = Math.abs(dx) > Math.abs(dy), k = flat ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n', [a, b] = DIR[k], lean = I.x * a + I.y * b > 0.55 && (flat ? Math.abs(dx) < 50 && Math.abs(dy) < 32 : Math.abs(dy) < 50 && Math.abs(dx) < 32);
      if (!lean) { o.push = 0; continue; } if ((o.push += dt) < 0.14) continue; o.push = 0; const c = o.c + a, r = o.r + b;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || q.cell.some((w) => w[0] === c && w[1] === r) || q.box.some((w) => w.c === c && w.r === r)) { say('stuck', { x: o.x, y: o.y }); o.push = -0.5; continue; }
      o.c = c; o.r = r; say('push', { x: o.x, y: o.y, on: q.goal.some((w) => w[0] === c && w[1] === r) });
    }
    const on = Math.hypot(P.x - q.reset.x, P.y - q.reset.y) < 32; if (on && !q.reset.on) { for (const o of q.box) { o.c = o.c0; o.r = o.r0; } say('reset', q.reset); } q.reset.on = on;
    if (q.box.every((o) => Math.abs(X(o.c) - o.x) + Math.abs(Y(o.r) - o.y) < 1 && q.goal.some((w) => w[0] === o.c && w[1] === o.r))) q.done = true;
  }
  if (q.type === 'jejak') {
    const c = Math.floor((P.x - 110) / G), r = Math.floor((P.y - 40) / G), on = c >= 2 && c <= 8 && r >= 1 && r <= 5; if (q.zap && (q.zap.t -= dt) <= 0) q.zap = null;
    if (!on) { q.at = -1; q.bad = 0; q.show += dt; return; } const i = q.path.findIndex((w) => w[0] === c && w[1] === r); q.show = 0;
    if (i >= 0 && i <= q.at + 1) { q.bad = 0; if (i > q.at) { q.at = i; say('tile', { x: X(c), y: Y(r), n: i }); if (i === q.path.length - 1) q.done = true; } }
    else if ((q.bad += dt) > 0.09) { q.bad = 0; q.zap = { c, r, t: 0.5 }; say('zapped', { x: X(c), y: Y(r) }); hurt(); P.x = X(1); P.y = Y(q.path[0][1]); P.vx = P.vy = 0; P.dash = 0; P.rush = null; q.at = -1; }
  }
}
