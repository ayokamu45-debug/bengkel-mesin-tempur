// CONTOH TURNAMEN: battle effects. Light is added on top of the picture ('lighter'), smoke is painted normally.
// Every effect is { t: start, d: length, draw(progress 0..1) }; the caller owns the clock.
import { hemat } from '../perf.js?v=2';
const TAU = Math.PI * 2;
const ease = (p) => 1 - (1 - p) ** 3;
export const TONE = {
  kin: ['#fffbe6', '#ffd34a', '#ff9a2a'], eng: ['#ffffff', '#6fe6ff', '#1f7dff'], ldk: ['#fff6d0', '#ffb03a', '#ff4a1a'],
  heal: ['#f0fff4', '#5bff9b', '#14b860'], shield: ['#ffffff', '#7fe6ff', '#2a8aff'], buff: ['#fff6e0', '#ffb36b', '#ff6a1a'], jam: ['#ffe6fb', '#ff6bd6', '#a01aff'],
};

export function createFx(pg) {
  const L = [], P = [], glows = new Map(), few = (n) => (hemat() ? Math.ceil(n / 3) : n);
  let T = 0;
  const R = (x, y, w, h, c) => { pg.fillStyle = c; pg.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const lit = (fn) => { pg.globalCompositeOperation = 'lighter'; fn(); pg.globalCompositeOperation = 'source-over'; pg.globalAlpha = 1; };
  function glow(x, y, r, c, a = 1, squash = 1) {
    if (hemat()) { if (a < 0.2) return; r *= 0.75; }
    let s = glows.get(c);
    if (!s) { s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, c); q.addColorStop(0.35, `${c}88`); q.addColorStop(1, `${c}00`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); glows.set(c, s); }
    pg.globalAlpha = Math.max(0, Math.min(1, a)); pg.imageSmoothingEnabled = true; pg.drawImage(s, x - r, y - r * squash, r * 2, r * 2 * squash); pg.imageSmoothingEnabled = false; pg.globalAlpha = 1;
  }
  const add = (d, draw, delay = 0) => L.push({ t: T + delay, d, draw });
  const lights = (d, draw, delay = 0) => add(d, (p) => lit(() => draw(p)), delay);
  const ring = (x, y, r, c, { d = 0.45, w = 5, squash = 1, delay = 0, from = 0 } = {}) => lights(d, (p) => { pg.globalAlpha = 1 - p; pg.strokeStyle = c; pg.lineWidth = Math.max(1, w * (1 - p)); pg.beginPath(); pg.ellipse(x, y, from + (r - from) * ease(p), (from + (r - from) * ease(p)) * squash, 0, 0, TAU); pg.stroke(); }, delay);
  // streaks that fly out and shorten
  const sparks = (x, y, n, tone, v = 150, { dir = null, spread = 1, g = 260, life = 0.45 } = {}) => { n = few(n); for (let i = 0; i < n; i++) { const a = dir == null ? Math.random() * TAU : dir + (Math.random() - 0.5) * spread, s = v * (0.35 + Math.random() * 0.9); P.push({ k: 's', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, g, life, max: life * (0.6 + Math.random() * 0.6), c: tone[i % 3] }); } };
  const smoke = (x, y, n, { v = 22, r = 6, up = 26, c = '#3a3d48', life = 0.9 } = {}) => { n = few(n); for (let i = 0; i < n; i++) P.push({ k: 'm', x: x + (Math.random() - 0.5) * r * 2, y: y + (Math.random() - 0.5) * r, vx: (Math.random() - 0.5) * v * 2, vy: -Math.random() * up, g: 0, life, max: life * (0.6 + Math.random() * 0.6), r: r * (0.6 + Math.random() * 0.7), c }); };
  const motes = (x, y, n, tone, w = 26, h = 50) => { for (let i = 0; i < n; i++) P.push({ k: 'd', x: x + (Math.random() - 0.5) * w * 2, y: y - Math.random() * h * 0.5, vx: 0, vy: -h * (0.5 + Math.random()), g: 0, life: 0.9, max: 0.5 + Math.random() * 0.5, c: tone[i % 3] }); };

  function boom(x, y, r = 22, tone = TONE.ldk) {
    const puff = Array.from({ length: 11 }, (_, i) => { const a = Math.random() * TAU, q = i ? Math.random() * r * 0.75 : 0; return [Math.cos(a) * q, Math.sin(a) * q * 0.8, r * (0.35 + Math.random() * 0.35), Math.random() * 0.25]; });
    smoke(x, y, 7, { r: r * 0.42, v: r, up: r * 1.8 });
    add(0.55, (p) => { for (const [dx, dy, s, w] of puff) { const q = (p - w) / (1 - w); if (q <= 0) continue; const c = q < 0.07 ? '#ffffff' : q < 0.32 ? tone[0] : q < 0.62 ? tone[1] : q < 0.84 ? tone[2] : '#5a1a10', z = s * (q < 0.3 ? 0.5 + q * 2 : 1.1 - q * 0.7); pg.fillStyle = c; pg.beginPath(); pg.arc(Math.round(x + dx * (1 + q * 0.5)), Math.round(y + dy * (1 + q * 0.5) - q * r * 0.4), Math.max(0.6, z), 0, TAU); pg.fill(); } });
    lights(0.4, (p) => { glow(x, y, r * 3 * (0.6 + p * 0.5), tone[2], (1 - p) * 0.95); if (p < 0.2) glow(x, y, r * 1.4, '#ffffff', 0.8 - p * 4); });
    ring(x, y, r * 2.1, tone[1], { w: 6, d: 0.4 }); sparks(x, y, Math.round(r * 0.9), tone, r * 8);
  }
  // every blow lands with a star flash, a ring and sparks thrown away from the attacker
  function hit(x, y, tone, big, dir) {
    const r = big ? 30 : 18;
    lights(big ? 0.26 : 0.18, (p) => { glow(x, y, r * 2, tone[2], (1 - p) * 0.7); pg.globalAlpha = 1 - p; pg.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2, l = r * (i % 2 ? 0.7 : 1.5) * (0.5 + p); pg.beginPath(); pg.moveTo(x + Math.cos(a) * l, y + Math.sin(a) * l); pg.lineTo(x + Math.cos(a + 1.57) * r * 0.16 * (1 - p), y + Math.sin(a + 1.57) * r * 0.16 * (1 - p)); pg.lineTo(x - Math.cos(a + 1.57) * r * 0.16 * (1 - p), y - Math.sin(a + 1.57) * r * 0.16 * (1 - p)); pg.fill(); } });
    ring(x, y, r * 1.5, tone[1], { d: 0.3, w: big ? 6 : 3 }); sparks(x, y, big ? 26 : 12, tone, big ? 230 : 150, { dir: dir > 0 ? 0 : Math.PI, spread: 2.4 });
    if (big) smoke(x, y, 4);
  }
  // thick beam: soft halo, coloured body, white core, all shivering
  function beam(a, b, w, tone, d = 0.4) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
    lights(d, (p) => {
      const q = p < 0.12 ? p / 0.12 : 1 - ((p - 0.12) / 0.88) ** 2, h = w * q * (0.9 + Math.sin(p * 90) * 0.1);
      pg.save(); pg.translate(a[0], a[1]); pg.rotate(ang);
      for (const [m, c, o] of [[3, tone[2], 0.28], [1.7, tone[2], 0.6], [1, tone[1], 0.9], [0.42, '#ffffff', 1]]) { pg.globalAlpha = o * q; pg.fillStyle = c; pg.fillRect(0, -h * m, len, h * m * 2); }
      pg.globalAlpha = q; pg.fillStyle = '#ffffff'; for (let i = 0; i < 7; i++) { const x = ((p * 3 + i / 7) % 1) * len; pg.fillRect(x, Math.sin(i * 9 + p * 40) * h * 1.6, 12, 1); }
      pg.restore(); glow(a[0], a[1], w * 4 * q, tone[1], q); glow(b[0], b[1], w * 4 * q, tone[2], q);
    });
  }
  function bolt(a, b, tone, d = 0.32, amp = 10) {
    const path = (s) => { const n = 9; return Array.from({ length: n + 1 }, (_, i) => { const f = i / n, j = i && i < n ? amp : 0; return [a[0] + (b[0] - a[0]) * f + (Math.sin(s * 9.7 + i * 12.9) * j), a[1] + (b[1] - a[1]) * f + Math.sin(s * 5.3 + i * 7.3) * j]; }); };
    const line = (pts, w, c) => { pg.strokeStyle = c; pg.lineWidth = w; pg.beginPath(); pts.forEach(([x, y], i) => pg[i ? 'lineTo' : 'moveTo'](x, y)); pg.stroke(); };
    lights(d, (p) => { const s = Math.floor(p * 9) + a[0]; pg.globalAlpha = 1 - p * 0.6; const m = path(s); line(m, 7, `${tone[2]}66`); line(m, 3, tone[1]); line(m, 1, '#ffffff'); line(path(s + 40), 1, tone[1]); const c = m[4]; line([c, [c[0] + Math.sin(s) * 16, c[1] + 14], [c[0] + Math.sin(s * 3) * 22, c[1] + 26]], 1, tone[1]); glow(b[0], b[1], 24, tone[1], 1 - p); });
  }
  // one curved blade of light, thick in the middle
  function slash(x, y, dir, tone, size = 34, tilt = 0, d = 0.24, delay = 0) {
    lights(d, (p) => {
      const cut = ease(Math.min(1, p * 1.8)), fade = p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55; pg.save(); pg.translate(x, y); pg.scale(dir, 1); pg.rotate(tilt);
      for (const [w, c] of [[13, `${tone[2]}aa`], [8, tone[1]], [3.5, '#ffffff']]) { pg.globalAlpha = fade; pg.fillStyle = c; pg.beginPath(); const n = 14, A0 = -1.35, A1 = -1.35 + 2.7 * cut; for (let i = 0; i <= n; i++) { const a = A0 + (A1 - A0) * (i / n); pg.lineTo(Math.cos(a) * size - size * 0.45, Math.sin(a) * size); } for (let i = n; i >= 0; i--) { const f = i / n, a = A0 + (A1 - A0) * f, q = size - w * Math.sin(f * Math.PI) * (0.4 + fade * 0.6); pg.lineTo(Math.cos(a) * q - size * 0.45, Math.sin(a) * q); } pg.fill(); }
      pg.restore();
    }, delay);
  }
  function missile(a, b, d, { arc = 30, r = 1 } = {}) {
    const at = (p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p - Math.sin(p * Math.PI) * arc]; let next = 0;
    add(d, (p) => {
      const [x, y] = at(p), [X, Y] = at(Math.min(1, p + 0.03)), g = Math.atan2(Y - y, X - x);
      while (next < p) { const [q, z] = at(next); P.push({ k: 'm', x: q, y: z, vx: (Math.random() - 0.5) * 8, vy: -6, g: 0, life: 0.5, max: 0.35 + Math.random() * 0.25, r: 3 * r, c: '#777d8c' }); next += 0.045; }
      pg.save(); pg.translate(x, y); pg.rotate(g); pg.scale(r, r); pg.fillStyle = '#1a1d26'; pg.fillRect(-8, -3, 14, 6); pg.fillStyle = '#d8dee8'; pg.fillRect(-7, -2, 11, 3); pg.fillStyle = '#ff4a3a'; pg.fillRect(4, -2, 4, 4); pg.fillStyle = '#7a8294'; pg.fillRect(-9, -4, 3, 8); pg.restore();
      lit(() => { glow(x - Math.cos(g) * 11 * r, y - Math.sin(g) * 11 * r, 13 * r, '#ff8a2a', 1); glow(x - Math.cos(g) * 10 * r, y - Math.sin(g) * 10 * r, 5 * r, '#ffffff', 1); });
    });
  }
  function tracers(a, b, n, heavy) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const o = heavy ? 0 : (Math.random() - 0.5) * 10, wait = i * 0.045;
      lights(0.13, (p) => { const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] + o - a[1]) * p, l = heavy ? 46 : 22; pg.save(); pg.translate(x, y); pg.rotate(ang); pg.fillStyle = '#ff9a2a88'; pg.fillRect(-l * 1.4, heavy ? -4 : -2, l * 1.4, heavy ? 8 : 4); pg.fillStyle = '#ffd34a'; pg.fillRect(-l, heavy ? -2 : -1, l, heavy ? 4 : 2); pg.fillStyle = '#ffffff'; pg.fillRect(-l * 0.5, heavy ? -1 : 0, l * 0.5, heavy ? 3 : 1); pg.restore(); }, wait);
      lights(0.08, (p) => { const r = heavy ? 26 : 13; glow(a[0], a[1], r * 1.6, '#ff9a2a', 1 - p); pg.save(); pg.translate(a[0], a[1]); pg.rotate(ang); pg.fillStyle = '#fff3c0'; pg.beginPath(); pg.moveTo(-3, -4); pg.lineTo(r * 1.6, 0); pg.lineTo(-3, 4); pg.lineTo(r * 0.3, r * 0.7); pg.lineTo(4, 0); pg.lineTo(r * 0.3, -r * 0.7); pg.fill(); pg.restore(); }, wait);
      add(0.4, (p) => { const s = Math.cos(ang) > 0 ? -1 : 1; R(a[0] + s * (6 + p * 22), a[1] - 6 - Math.sin(p * 3) * 14 + p * 18, 2, 1, '#e0a840'); }, wait);
    }
  }
  // energy gathers before a skill
  const charge = (x, y, foot, tone, d = 0.34) => { ring(x, foot, 48, tone[1], { squash: 0.3, d, w: 5 }); lights(d, (p) => { glow(x, y, 16 + p * 26, tone[2], p * 0.9); glow(x, y, 6 + p * 10, '#ffffff', p); for (let i = 0; i < 14; i++) { const a = i * 2.4, q = Math.max(0, 1 - p * 1.3 + (i % 4) * 0.08) * 52; R(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, 3, 1, tone[i % 3]); } }); };
  // pillar of light: heal (green), damage up (orange)
  const pillar = (x, foot, tone, h = 84, sign = '+') => {
    lights(0.8, (p) => { const q = Math.sin(Math.min(1, p * 1.25) * Math.PI), w = 27 * (0.5 + q * 0.5), g = pg.createLinearGradient(0, foot, 0, foot - h); g.addColorStop(0, `${tone[1]}bb`); g.addColorStop(1, `${tone[2]}00`); pg.globalAlpha = q; pg.fillStyle = g; pg.fillRect(x - w, foot - h, w * 2, h); pg.fillStyle = `${tone[0]}44`; pg.fillRect(x - w * 0.4, foot - h, w * 0.8, h); pg.globalAlpha = 1; glow(x, foot, 44, tone[1], q, 0.35); });
    ring(x, foot, 40, tone[1], { squash: 0.3 }); motes(x, foot, 16, tone, 24, h);
    for (let i = 0; i < 5; i++) add(0.7, (p) => { const X = x + Math.sin(i * 9) * 24, Y = foot - 12 - p * (h - 20) - (i % 2) * 8; pg.globalAlpha = 1 - p; if (sign === '+') { R(X - 4, Y - 1, 9, 3, tone[1]); R(X - 1, Y - 4, 3, 9, tone[1]); R(X, Y - 1, 1, 3, '#ffffff'); } else for (let j = 0; j < 4; j++) { R(X - j, Y + j * 1.5, j * 2 + 1, 2, tone[1]); } pg.globalAlpha = 1; }, i * 0.07);
  };
  // hexagon dome that snaps shut around a machine
  const dome = (x, y, rx, ry, tone = TONE.shield) => {
    lights(0.75, (p) => {
      const q = ease(Math.min(1, p * 2.4)), f = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45, X = rx * (1.5 - q * 0.5), Y = ry * (1.5 - q * 0.5); pg.save(); pg.beginPath(); pg.ellipse(x, y, X, Y, 0, 0, TAU); pg.clip(); pg.globalAlpha = f * 0.3; pg.fillStyle = tone[2]; pg.fillRect(x - X, y - Y, X * 2, Y * 2); pg.globalAlpha = f * 0.8; pg.strokeStyle = tone[1]; pg.lineWidth = 1;
      for (let j = -5; j <= 5; j++) for (let i = -4; i <= 4; i++) { const cx = x + i * 15 + (j % 2 ? 7.5 : 0), cy = y + j * 13; pg.beginPath(); for (let n = 0; n < 6; n++) { const a = n * TAU / 6 + 0.524; pg[n ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); } pg.closePath(); pg.stroke(); }
      pg.globalAlpha = f; pg.fillStyle = '#ffffff55'; pg.fillRect(x - X, y - Y + p * 1.6 * Y * 2, X * 2, 5); pg.restore(); pg.globalAlpha = f; pg.strokeStyle = tone[0]; pg.lineWidth = 2; pg.beginPath(); pg.ellipse(x, y, X, Y, 0, 0, TAU); pg.stroke();
    });
    ring(x, y, rx * 1.7, tone[1], { delay: 0.25, d: 0.35, from: rx });
  };
  // glitch bars over a jammed machine
  const glitch = (x, y, h) => { lights(0.5, (p) => { const s = Math.floor(p * 12); for (let i = 0; i < 9; i++) { const q = Math.sin(s * 7 + i * 13); pg.globalAlpha = 1 - p; pg.fillStyle = i % 3 ? '#ff3ad0' : '#8a5cff'; pg.fillRect(Math.round(x - 26 + q * 9), Math.round(y - h / 2 + (i / 9) * h), 30 + Math.abs(q) * 24, 2 + (i % 2) * 2); } glow(x, y, 40, '#a01aff', (1 - p) * 0.8); }); };
  // sight that closes on a target
  const lock = (x, y, d = 0.6) => add(d, (p) => { const q = 1 - ease(Math.min(1, p * 1.5)), r = 17 + q * 60, c = p > 0.66 && Math.floor(p * 24) % 2 ? '#ffffff' : '#ff3a4a'; pg.save(); pg.translate(Math.round(x), Math.round(y)); pg.rotate(q * 1.6); pg.strokeStyle = c; pg.lineWidth = 2; for (let i = 0; i < 4; i++) { pg.rotate(Math.PI / 2); pg.beginPath(); pg.moveTo(r, r * 0.45); pg.lineTo(r, r); pg.lineTo(r * 0.45, r); pg.stroke(); pg.fillStyle = c; pg.fillRect(r * 0.55, -1, r * 0.7, 2); } pg.restore(); });

  return {
    add, lights, ring, sparks, smoke, boom, hit, beam, bolt, slash, missile, tracers, charge, pillar, dome, glitch, lock, glow, lit, R,
    draw(t, dt) {
      T = t;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; if ((p.max -= dt) <= 0) { P.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.min(1, p.max / (p.life * 0.6));
        p.f = f; if (p.k === 'm') { pg.globalAlpha = f * 0.55; pg.fillStyle = p.c; pg.beginPath(); pg.arc(Math.round(p.x), Math.round(p.y), p.r * (1.7 - f * 0.7), 0, TAU); pg.fill(); pg.globalAlpha = 1; }
      }
      lit(() => { for (const p of P) if (p.k === 's') { pg.strokeStyle = p.c; pg.globalAlpha = p.f; pg.lineWidth = 1.6; pg.beginPath(); pg.moveTo(p.x, p.y); pg.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); pg.stroke(); } else if (p.k === 'd') { pg.globalAlpha = p.f; R(p.x, p.y, 2, 3, p.c); } });
      for (let i = L.length - 1; i >= 0; i--) if ((T - L[i].t) / L[i].d >= 1) L.splice(i, 1);
      for (const f of [...L]) { const p = (T - f.t) / f.d; if (p >= 0) f.draw(p); }
    },
  };
}
