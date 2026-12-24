// OPERASI: how the puzzle rooms look. floor() = under everybody, items() = things that stand up (sorted with the machines), light() = on top.
import { G, X, Y, switchesLeft } from './teka.js?v=1';
const TAU = Math.PI * 2, HINT = 35; // seconds before the room starts to help
export function createTekaView({ pg, F, box, tag }) {
  let T = 0; const near = (q, o) => q.near === o;
  const plate = (x, y, w, c, hi, lo) => { box(pg, x - w / 2, y - w / 2, w, w, lo); box(pg, x - w / 2 + 1, y - w / 2 + 1, w - 2, w - 4, c); box(pg, x - w / 2 + 1, y - w / 2 + 1, w - 2, 2, hi); };
  const shadow = (x, y, w) => { pg.fillStyle = '#00000066'; pg.beginPath(); pg.ellipse(x, y, w, w * 0.5, 0, 0, TAU); pg.fill(); };
  function floor(q, t) {
    T = t; const pulse = 0.6 + Math.sin(T * 5) * 0.3;
    if (q.type === 'dorong') {
      for (const [c, r] of q.goal) { const x = X(c), y = Y(r), on = q.box.some((o) => o.c === c && o.r === r), col = on ? '#5bff9b' : '#ffd34a'; plate(x, y, 56, on ? '#1c5a40' : '#5a4312', col, '#120d06'); pg.strokeStyle = col; pg.lineWidth = 3; pg.strokeRect(x - 19, y - 19, 38, 38); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(pg, x + a * 14 - 3, y + b * 14 - 3, 6, 6, col); F.lit(() => F.glow(x, y, 46, col, on ? 0.7 : 0.45 * pulse)); if (!q.done) tag(x, y + 40, on ? 'PAS' : 'TARUH SINI', col, 1.3); }
      const { x, y, on } = q.reset; if (!q.done) { plate(x, y + (on ? 2 : 0), 46, on ? '#ff8a8a' : '#8a2438', '#ffb0b0', '#1c060c'); pg.strokeStyle = '#ffffff'; pg.lineWidth = 3; pg.beginPath(); pg.arc(x, y, 10, 0.6, 5.4); pg.stroke(); box(pg, x + 5, y - 11, 8, 3, '#ffffff'); tag(x, y - 28, 'ULANG', '#ffb0b0', 1.1); }
    }
    if (q.type === 'jejak') {
      const n = q.path.length, cyc = q.show % (n * 0.17 + 3), at = (c, r) => q.path.findIndex((w) => w[0] === c && w[1] === r), help = q.t > HINT;
      for (let r = 1; r <= 5; r++) for (let c = 2; c <= 8; c++) {
        const i = at(c, r), x = X(c), y = Y(r), step = i >= 0 && i <= q.at, seen = q.at < 0 && i >= 0 && cyc > i * 0.17 && cyc < n * 0.17 + 1.5, z = q.zap && q.zap.c === c && q.zap.r === r, on = q.done ? i >= 0 : step || seen;
        plate(x, y, 57, z ? '#ff3a4a' : on ? '#1f9a7a' : help && i >= 0 ? '#2c4a52' : '#24304c', z ? '#ffd0d0' : on ? '#9affd8' : '#4a6088', '#0a0f1e'); if (on) F.lit(() => F.glow(x, y, 40, '#3fffc0', 0.55)); if (!on && !z) for (const [a, b] of [[-18, -18], [14, -18], [-18, 12], [14, 12]]) box(pg, x + a, y + b, 4, 4, '#ff5a7a');
        if (i === n - 1) { pg.strokeStyle = '#ffd34a'; pg.lineWidth = 3; pg.beginPath(); pg.arc(x, y, 15, 0, TAU); pg.stroke(); F.lit(() => F.glow(x, y, 44, '#ffd34a', 0.7 * pulse)); } if (z) for (let k = 0; k < 3; k++) F.bolt([x - 26 + k * 20, y - 40], [x + 20 - k * 18, y + 20], ['#ffffff', '#ff9ab0', '#ff3a6a'], 0.08, 8);
      }
      const [c, r] = q.path[0], x = X(c) - G / 2 - 18 + Math.sin(T * 6) * 4, y = Y(r); if (!q.done) F.lit(() => { pg.fillStyle = '#3fffc0'; pg.beginPath(); pg.moveTo(x - 16, y - 13); pg.lineTo(x + 8, y); pg.lineTo(x - 16, y + 13); pg.lineTo(x - 9, y); pg.fill(); }); tag(X(8), Y(q.path[n - 1][1]) - 20, 'TUJUAN', '#ffd34a', 1);
    }
    if (q.type === 'saklar') { q.node.forEach((o, i) => { const p = q.node[(i + 1) % 5], c = o.on && p.on ? '#5bff9b' : '#5a3a78'; pg.lineCap = 'round'; for (const [w, k] of [[11, '#0c0818'], [6, c]]) { pg.strokeStyle = k; pg.lineWidth = w; pg.beginPath(); pg.moveTo(o.x, o.y); pg.lineTo(p.x, p.y); pg.stroke(); } if (o.on && p.on) { const z = (T * 0.8 + i * 0.2) % 1; F.lit(() => F.glow(o.x + (p.x - o.x) * z, o.y + (p.y - o.y) * z, 14, '#d0ffe0', 1)); } pg.lineCap = 'butt'; }); if (q.near) { const i = q.node.indexOf(q.near); for (const k of [i, (i + 1) % 5, (i + 4) % 5]) { pg.strokeStyle = '#ffffff'; pg.lineWidth = 2; pg.globalAlpha = pulse; pg.beginPath(); pg.ellipse(q.node[k].x, q.node[k].y, 34, 24, 0, 0, TAU); pg.stroke(); pg.globalAlpha = 1; } } }
    if (q.type === 'cermin') for (const o of [...q.mir, q.src, q.end]) plate(X(o.c), Y(o.r), 50, '#2c2350', '#7a5cc0', '#0e0a20');
  }
  function crate(o, on) {
    const x = Math.round(o.x), y = Math.round(o.y), c = on ? ['#0c2a1c', '#2f9a62', '#8affb8', '#1c6a44'] : ['#1a0e06', '#b8742a', '#ffcf7a', '#7a4616']; shadow(x, y + 24, 32); box(pg, x - 27, y - 45, 54, 72, c[0]); box(pg, x - 25, y - 43, 50, 46, c[1]); box(pg, x - 25, y - 43, 50, 3, c[2]); box(pg, x - 25, y + 3, 50, 22, c[3]); box(pg, x - 25, y + 3, 50, 2, c[0]);
    for (const a of [-25, 18]) { box(pg, x + a, y - 43, 7, 68, '#8b9bb0'); box(pg, x + a, y - 43, 7, 3, '#e4ebf2'); } box(pg, x - 9, y - 29, 18, 18, c[0]); box(pg, x - 6, y - 26, 12, 12, c[2]); F.lit(() => F.glow(x, y - 20, 26, c[2], 0.5));
  }
  function mirror(q, o) {
    const x = X(o.c), y = Y(o.r), a = (o.s ? 0.785 : -0.785) + o.spin * 1.57 * (o.s ? -1 : 1), used = q.beam.some(([c, r]) => c === o.c && r === o.r), hint = q.t > HINT && o.want != null && o.want !== o.s && !q.done; shadow(x, y + 7, 22); box(pg, x - 9, y - 8, 18, 18, '#0a0c16'); box(pg, x - 7, y - 7, 14, 14, '#6a7a94');
    for (const [z, w, c] of [[0, 13, '#0a0c16'], [0, 9, '#8b9bb0'], [-14, 13, '#0a0c16'], [-14, 9, used ? '#e8fcff' : '#9ab8dc'], [-14, 3, '#ffffff']]) { pg.strokeStyle = c; pg.lineWidth = w; pg.lineCap = 'round'; pg.beginPath(); pg.moveTo(x - Math.cos(a) * 21, y + z - Math.sin(a) * 21); pg.lineTo(x + Math.cos(a) * 21, y + z + Math.sin(a) * 21); pg.stroke(); pg.lineCap = 'butt'; }
    if (hint) F.lit(() => F.glow(x, y - 12, 48, '#ffd34a', 0.5 + Math.sin(T * 6) * 0.3)); if (near(q, o)) mark(x, y - 50);
  }
  const mark = (x, y) => { const z = Math.sin(T * 7) * 3; pg.fillStyle = '#05070c'; pg.beginPath(); pg.moveTo(x - 12, y - 11 + z); pg.lineTo(x + 12, y - 11 + z); pg.lineTo(x, y + 6 + z); pg.fill(); pg.fillStyle = '#ffd34a'; pg.beginPath(); pg.moveTo(x - 8, y - 9 + z); pg.lineTo(x + 8, y - 9 + z); pg.lineTo(x, y + 2 + z); pg.fill(); };
  const core = (x, y, on, c) => { shadow(x, y + 9, 24); box(pg, x - 18, y - 6, 36, 20, '#0a0c16'); box(pg, x - 16, y - 5, 32, 17, '#54409a'); const r = 14 + (on ? Math.sin(T * 9) * 2 : 0); pg.fillStyle = '#0a0c16'; pg.beginPath(); pg.arc(x, y - 18, r + 3, 0, TAU); pg.fill(); pg.fillStyle = on ? c : '#4a4460'; pg.beginPath(); pg.arc(x, y - 18, r, 0, TAU); pg.fill(); pg.fillStyle = on ? '#ffffff' : '#7a7294'; pg.beginPath(); pg.arc(x - 4, y - 22, r * 0.4, 0, TAU); pg.fill(); if (on) F.lit(() => F.glow(x, y - 18, 60, c, 0.8)); };
  function items(q) {
    if (q.type === 'dorong') return q.box.map((o) => ({ y: o.y + 22, d: () => crate(o, q.goal.some((w) => w[0] === o.c && w[1] === o.r)) }));
    if (q.type === 'cermin') return [...q.mir.map((o) => ({ y: Y(o.r) + 6, d: () => mirror(q, o) })), { y: Y(q.end.r) + 6, d: () => { core(X(q.end.c), Y(q.end.r), q.lit, '#5bff9b'); if (!q.lit) tag(X(q.end.c), Y(q.end.r) - 42, 'INTI', '#d0c0ff', 1.1); } }, { y: Y(q.src.r) + 6, d: () => core(X(q.src.c), Y(q.src.r), true, '#ff4a6a') }];
    if (q.type === 'saklar') { const left = q.t > HINT && !q.done ? switchesLeft(q) : []; return q.node.map((o, i) => ({ y: o.y + 6, d: () => { const h = o.hop * 7; if (left.includes(i)) F.lit(() => F.glow(o.x, o.y - 10, 60, '#ffd34a', 0.5 + Math.sin(T * 6) * 0.3)); core(o.x, o.y - h, o.on, '#5bff9b'); if (near(q, o)) mark(o.x, o.y - 50); } })); }
    return [];
  }
  function light(q) {
    if (q.type !== 'cermin') return; const c = q.lit ? '#5bff9b' : '#ff4a6a', p = q.beam.map(([a, b]) => [X(a), Y(b) - 16]);
    F.lit(() => { pg.lineJoin = 'round'; for (const [w, k, a] of [[15, c, 0.25], [7, c, 0.8], [2.5, '#ffffff', 1]]) { pg.globalAlpha = a; pg.strokeStyle = k; pg.lineWidth = w * (1 + Math.sin(T * 30) * 0.1); pg.beginPath(); p.forEach(([x, y], i) => pg[i ? 'lineTo' : 'moveTo'](x, y)); pg.stroke(); } pg.lineJoin = 'miter'; for (const [x, y] of p) F.glow(x, y, 22, c, 0.9); }); const [x, y] = p.at(-1); if (Math.random() < 0.5) F.sparks(x, y, 1, ['#ffffff', c, c], 90);
  }
  return { floor, items, light };
}
