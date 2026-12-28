// OPERASI: how every attack and skill looks. Each weapon has its own swing, stab or bullet.
// V = { pg, F, S, num(x, y, text, colour, size), quake(n) } from view.js. Melee follows the machine, so it is drawn around S.P.
import { TONE } from './light.js?v=4';
import { LIFT } from './sim.js?v=4';
import { drone } from './drone.js?v=3';
import { hemat } from '../perf.js?v=2';
const TAU = Math.PI * 2, { cos, sin, min, max, random, PI } = Math, ease = (p) => 1 - (1 - p) ** 3, fade = (p, from = 0.4) => (p < from ? 1 : 1 - (p - from) / (1 - from));

export function createAttacks({ pg, F, S, num, quake }) {
  let side = 1, rushD = 1, T = 0;
  const here = (a, fn) => { pg.save(); pg.translate(S.P.x, S.P.y - LIFT); pg.rotate(a); fn(); pg.restore(); };
  const rect = (x, y, w, h, c) => { pg.fillStyle = c; pg.fillRect(x, y, w, h); };
  const poly = (c, ...pts) => { pg.fillStyle = c; pg.beginPath(); pts.forEach(([x, y], i) => pg[i ? 'lineTo' : 'moveTo'](x, y)); pg.fill(); };
  // bits: chips of metal that bounce on the floor, embers that rise, shards of light
  const bits = [], add = (o) => { if (hemat() && random() < 0.6) return; if (bits.length > (hemat() ? 80 : 260)) bits.shift(); bits.push(o); };
  const chips = (x, y, n, tone, v = 120, dir = null) => { for (let i = 0; i < n; i++) { const a = dir == null ? random() * TAU : dir + (random() - 0.5) * 1.8, s = v * (0.4 + random()); add({ k: 'c', x, y: y + LIFT, z: LIFT, vx: cos(a) * s, vy: sin(a) * s * 0.7, vz: 60 + random() * 130, r: random() * 6, w: 3 + random() * 4, t: 0, d: 0.7 + random() * 0.5, c: random() < 0.4 ? tone[1] : i % 2 ? '#8b95a8' : '#4a5468' }); } };
  const embers = (x, y, n, tone, R = 20) => { for (let i = 0; i < n; i++) add({ k: 'e', x: x + (random() - 0.5) * R * 2, y: y + (random() - 0.5) * R, vx: (random() - 0.5) * 50, vy: -30 - random() * 70, t: 0, d: 0.5 + random() * 0.7, w: 2 + random() * 2, c: tone[1 + i % 2] }); };
  const shards = (x, y, n, tone, v = 190, dir = null) => { for (let i = 0; i < n; i++) { const a = dir == null ? i * TAU / n + random() * 0.5 : dir + (random() - 0.5) * 1.5, s = v * (0.5 + random() * 0.8); add({ k: 's', x, y, vx: cos(a) * s, vy: sin(a) * s, a, t: 0, d: 0.22 + random() * 0.2, w: 8 + random() * 11, c: tone[i % 3] }); } };
  function drawBits(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; if ((b.t += dt) > b.d) { bits.splice(i, 1); continue; } const p = b.t / b.d; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.k === 'c') { b.vz -= 520 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz *= -0.45; b.vx *= 0.6; b.vy *= 0.6; } b.r += dt * 14 * (b.z > 1 ? 1 : 0); pg.save(); pg.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; pg.translate(Math.round(b.x), Math.round(b.y - b.z)); pg.rotate(b.r); rect(-b.w / 2 - 1, -b.w / 2, b.w + 2, b.w, '#0a0c12'); rect(-b.w / 2, -b.w / 2 + 1, b.w, b.w - 2, b.c); pg.restore(); }
    }
    F.lit(() => { for (const b of bits) { const p = b.t / b.d; if (b.k === 'e') { pg.globalAlpha = 1 - p; rect(Math.round(b.x + sin(b.t * 9 + b.y * 0.1) * 3), Math.round(b.y), b.w, b.w, b.c); } else if (b.k === 's') { pg.save(); pg.globalAlpha = 1 - p; pg.translate(b.x, b.y); pg.rotate(b.a); const w = b.w * (1 - p * 0.5); poly(b.c, [-w, 0], [0, -2.6], [w, 0], [0, 2.6]); pg.restore(); } } });
    pg.globalAlpha = 1;
  }
  const spikes = (x, y, a, r, tone, d = 0.1, n = 5) => F.lights(d, (p) => { pg.save(); pg.translate(x, y); pg.rotate(a); pg.globalAlpha = 1 - p; for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * 0.42, L = r * (1.5 - Math.abs(q) * 0.75) * (0.8 + p * 0.5), w = r * 0.17; poly(i % 2 ? tone[1] : tone[0], [cos(q + 1.57) * w, sin(q + 1.57) * w], [cos(q) * L, sin(q) * L], [cos(q - 1.57) * w, sin(q - 1.57) * w]); } pg.restore(); F.glow(x, y, r * 1.6, tone[2], (1 - p) * 0.9); });
  // each kind of energy lands in its own way
  function impact(e, y, t) {
    if (e.dot) { embers(e.x, y, 1, t, 9); return; } const big = e.big || e.crit, n = big ? 2 : 1;
    if (e.crit) { F.lights(0.2, (p) => { pg.save(); pg.translate(e.x, y); pg.rotate(e.a + 0.6); pg.globalAlpha = 1 - p; for (const r of [0, 1.57]) { pg.rotate(r); const L = 62 * (0.6 + p * 0.6), w = 7 * (1 - p); poly('#ffffff', [-L, 0], [0, -w], [L, 0], [0, w]); } pg.restore(); }); quake(4); }
    if (e.tone === 'eng') { for (let i = 0; i < n; i++) { const a = random() * TAU, r = 18 + random() * 16; F.bolt([e.x + cos(a) * r, y + sin(a) * r], [e.x - cos(a) * r, y - sin(a) * r], t, 0.16, 7); } shards(e.x, y, 3 * n, t, 170, e.a); F.ring(e.x, y, big ? 34 : 18, t[1], { w: 3, d: 0.2 }); }
    else if (e.tone === 'ldk') { F.lights(0.2, (p) => { F.glow(e.x, y, (big ? 46 : 24) * (0.6 + p), t[2], 1 - p); F.glow(e.x, y, 14 * n * (1 - p), '#ffffff', 1 - p); }); embers(e.x, y, 3 * n, t, 14); chips(e.x, y, n, t, 130, e.a); }
    else if (e.tone === 'jam') { shards(e.x, y, 4 * n, t, 210); F.lights(0.2, (p) => { pg.globalAlpha = 1 - p; pg.strokeStyle = t[1]; pg.lineWidth = 3 * (1 - p) + 1; pg.save(); pg.translate(e.x, y); pg.rotate(p * 1.2); const r = (big ? 30 : 17) * (0.4 + p * 0.8); pg.strokeRect(-r, -r, r * 2, r * 2); pg.restore(); }); }
    else if (e.tone === 'shield') { F.ring(e.x, y, big ? 38 : 22, t[1], { w: 6, d: 0.28 }); embers(e.x, y, 4 * n, t, 18); F.lights(0.25, (p) => F.glow(e.x, y, 34 * (0.5 + p), t[2], 1 - p)); }
    else { spikes(e.x, y, e.a, big ? 24 : 13, t, 0.12, big ? 7 : 5); F.sparks(e.x, y, 3 * n, t, 210, { dir: e.a, spread: 1.4 }); chips(e.x, y, big ? 3 : random() < 0.4 ? 1 : 0, t, 150, e.a); }
    if (big) { F.ring(e.x, y, 40, '#ffffff', { w: 4, d: 0.18 }); quake(2); }
  }
  // blade of light between two angles, thickest near its leading end
  function crescent(R, w, a0, a1, c) {
    const n = 18; pg.fillStyle = c; pg.beginPath();
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pg.lineTo(cos(a) * R, sin(a) * R); }
    for (let i = n; i >= 0; i--) { const f = i / n, a = a0 + (a1 - a0) * f, q = R - w * sin(f ** 1.6 * PI); pg.lineTo(cos(a) * q, sin(a) * q); } pg.fill();
  }
  const sweep = (R, w, wide, tone, d, a, s = side) => {
    F.lights(d + 0.08, (p) => here(a, () => { // soft echo that keeps travelling outwards
      const q = ease(min(1, p * 1.7)), a0 = -wide * s; pg.globalAlpha = 0.5 * fade(p, 0.2); crescent(R + 8 + p * 22, w * 0.7, a0, a0 + 2 * wide * q * s, tone[2]); }));
    F.lights(d, (p) => here(a, () => {
      const q = ease(min(1, p * 2.2)), a0 = -wide * s, a1 = a0 + 2 * wide * q * s; pg.globalAlpha = fade(p); crescent(R + 5, w * 1.7, a0, a1, `${tone[2]}99`); crescent(R + 1, w * 1.05, a0, a1, tone[1]); crescent(R - 2, w * 0.42, a0, a1, '#ffffff');
      pg.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const r = R - w * (0.5 + i * 0.3), z = a0 + (a1 - a0) * (0.15 + (i * 0.37) % 0.5); pg.globalAlpha = fade(p) * (0.8 - i * 0.1); pg.strokeStyle = i % 2 ? '#ffffff' : tone[1]; pg.beginPath(); pg.arc(0, 0, max(4, r), min(z, a1), max(z, a1)); pg.stroke(); }
      F.glow(cos(a1) * R, sin(a1) * R, w * 1.3 * (1 - p), '#ffffff', 1 - p); F.glow(cos(a1) * R, sin(a1) * R, w * 2.4 * (1 - p), tone[2], 1 - p); }));
    for (let i = 0; i < 9; i++) { const z = a + s * wide * (-1 + 2 * i / 8), x = S.P.x + cos(z) * R, y = S.P.y - LIFT + sin(z) * R; add({ k: 's', x, y, vx: cos(z + s * 1.2) * 130, vy: sin(z + s * 1.2) * 130, a: z + s * 1.2, t: -i * 0.008, d: 0.3, w: 9, c: tone[i % 3] }); }
  };
  const crack = (x, y, a, L, d = 0.7) => { const pts = Array.from({ length: 6 }, (_, i) => [x + cos(a) * L * i / 5 + (i % 5 ? (random() - 0.5) * 10 : 0), y + sin(a) * L * i / 5 * 0.75 + (i % 5 ? (random() - 0.5) * 8 : 0)]), line = (w, c, q) => { pg.strokeStyle = c; pg.lineWidth = w; pg.beginPath(); const n = max(1, Math.ceil(q * 5)); for (let i = 0; i <= n; i++) pg[i ? 'lineTo' : 'moveTo'](...pts[i]); pg.stroke(); }; F.add(d, (p) => { const q = min(1, p * 5); pg.globalAlpha = fade(p, 0.5); line(6, '#1a0a08', q); line(2.5, p < 0.4 ? '#fff0b0' : '#ff8a2a', q); pg.globalAlpha = 1; }); };
  const tip = (a, R) => [S.P.x + cos(a) * R, S.P.y - LIFT + sin(a) * R];

  const SLASH = {
    blade(e, t) { sweep(e.reach, 24, e.wide, t, 0.2, e.a); },
    scythe(e, t) { F.lights(0.3, (p) => here(e.a + side * p * 5, () => { pg.globalAlpha = fade(p, 0.5); for (const o of [0, PI]) { crescent(e.reach + 3, 34, o - 2.2 * side, o, `${t[2]}88`); crescent(e.reach, 20, o - 1.9 * side, o, t[1]); crescent(e.reach - 1, 7, o - 1.4 * side, o, '#ffffff'); } })); },
    hammer(e, t) { sweep(e.reach, 40, e.wide * 0.9, TONE.ldk, 0.24, e.a); const [x, y] = tip(e.a, e.reach * 0.75); F.ring(x, y + LIFT, 54, t[1], { squash: 0.6, w: 9, d: 0.3, delay: 0.07 }); F.smoke(x, y + LIFT, 4, { r: 9, v: 40, c: '#8a7a68' }); for (let i = 0; i < 3; i++) crack(x, y + LIFT, e.a + i * 2.1, 26, 0.5); },
    axe(e, t) { F.lights(0.26, (p) => here(e.a, () => { const q = ease(min(1, p * 2.6)); pg.globalAlpha = fade(p); crescent(e.reach + 6, 46, -1.15 * side, (-1.15 + 1.6 * q) * side, `${t[2]}aa`); crescent(e.reach, 32, -1.15 * side, (-1.15 + 1.5 * q) * side, t[1]); if (p > 0.18) { const w = 9 * (1 - p); poly('#ffffff', [18, 0], [e.reach * 0.7, -w], [e.reach + 26, 0], [e.reach * 0.7, w]); } })); },
    saw(e) { F.lights(0.12, (p) => here(e.a + (random() - 0.5) * 0.3, () => { pg.globalAlpha = 0.9 * (1 - p * 0.6); rect(20, -7, e.reach - 22, 14, '#ff9a2a55'); rect(20, -4, e.reach - 24, 8, '#d3dae6'); for (let i = 0; i < 9; i++) { const x = 20 + ((i * 7 + T * 260) % (e.reach - 24)); rect(x, -8, 4, 4, '#ffffff'); rect(e.reach - 4 - (x - 20), 4, 4, 4, '#ffd34a'); } })); const [x, y] = tip(e.a, e.reach * 0.8); F.sparks(x, y, e.got ? 7 : 2, TONE.kin, e.got ? 230 : 120, { dir: e.a + PI * 0.75, spread: 1.2 }); },
    claw(e, t) { F.lights(0.24, (p) => here(e.a, () => { const q = ease(min(1, p * 2.4)); pg.globalAlpha = fade(p); for (const [i, r] of [0, 24, 48].entries()) { crescent(e.reach - r, 11, -0.8 * side, (-0.8 + 1.6 * q) * side, i % 2 ? '#ffffff' : t[1]); crescent(e.reach - r - 2, 4, -0.7 * side, (-0.8 + 1.5 * q) * side, '#ffffff'); } })); if (e.got) F.lights(0.2, (p) => here(e.a, () => { pg.globalAlpha = 1 - p; for (const y of [-14, 0, 14]) for (let x = e.reach; x > 24; x -= 12) rect(x - p * 40, y * (x / e.reach), 7, 2, t[2]); })); },
  };
  const THRUST = {
    trident(e, t) { F.lights(0.2, (p) => here(e.a, () => { const L = e.reach * ease(min(1, p * 3)); pg.globalAlpha = fade(p); rect(10, -3, L - 10, 6, `${t[2]}88`); for (const y of [-13, 0, 13]) { const l = L + (y ? -16 : 6); poly(t[1], [l - 60, y - 1], [l - 24, y - 5], [l, y], [l - 24, y + 5], [l - 60, y + 1]); poly('#ffffff', [l - 34, y], [l - 18, y - 2], [l, y], [l - 18, y + 2]); } rect(L - 62, -14, 5, 28, t[0]); })); },
    lance(e, t) { F.lights(0.22, (p) => here(e.a, () => { const L = e.reach * ease(min(1, p * 3.2)); pg.globalAlpha = fade(p); poly(`${t[2]}99`, [8, 0], [L * 0.55, -15], [L + 12, 0], [L * 0.55, 15]); poly(t[1], [14, 0], [L * 0.6, -8], [L + 10, 0], [L * 0.6, 8]); poly('#ffffff', [30, 0], [L * 0.7, -3], [L + 8, 0], [L * 0.7, 3]); pg.strokeStyle = t[0]; pg.lineWidth = 2; for (const q of [0.45, 0.72]) { pg.beginPath(); pg.ellipse(L * q, 0, 5, 14 + p * 16, 0, 0, TAU); pg.stroke(); } })); },
    pile(e, t) { F.lights(0.3, (p) => here(e.a, () => { const L = e.reach * (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) * 0.4); pg.globalAlpha = fade(p); rect(16, -8, L - 16, 16, t[2]); rect(16, -5, L - 14, 10, '#fff0c8'); poly('#ffffff', [L - 6, -11], [L + 16, 0], [L - 6, 11]); if (p > 0.1) for (const s of [-1, 1]) poly(`${t[1]}cc`, [L, 0], [L - 8 + p * 40, s * (14 + p * 50)], [L + 10 + p * 24, s * 8]); })); const [x, y] = tip(e.a, e.reach); F.ring(x, y, 44, t[1], { w: 9, d: 0.28, delay: 0.05 }); F.sparks(x, y, e.got ? 20 : 6, t, 260, { dir: e.a, spread: 1.3 }); if (e.got) F.smoke(x, y, 6, { r: 9 }); quake(3); },
    drill(e, t) { drillCone(e.a, e.reach, 0.14, t); const [x, y] = tip(e.a, e.reach * 0.92); F.sparks(x, y, e.got ? 6 : 1, e.got && S.P.heat > 1.7 ? TONE.ldk : t, 200, { dir: e.a + PI, spread: 2.2 }); },
  };
  const cone = (L, R, x0, t) => { poly('#5a6880', [x0, -R], [L, 0], [x0, R]); poly('#aebccd', [x0, -R], [L, 0], [x0, -R * 0.2]); pg.lineWidth = 3; for (let i = 0; i < 6; i++) { const q = (i / 6 + T * 5) % 1, x = x0 + (L - x0) * q, r = R * (1 - q); pg.strokeStyle = i % 2 ? '#ffffff' : t[1]; pg.beginPath(); pg.moveTo(x, -r); pg.lineTo(x + 9, r); pg.stroke(); } };
  const drillCone = (a, L, d, t) => { F.add(d, () => here(a, () => cone(L, 15, 20, t))); F.lights(d, (p) => here(a, () => { pg.globalAlpha = 0.6 * (1 - p); poly(t[2], [16, -20], [L + 10, 0], [16, 20]); })); };

  const MUZZLE = { fire: 0, wasp: 0, shotgun: 30, cannon: 34, rocket: 22, orb: 26, slug: 30, laser: 16, wave: 0, spear: 26, saw: 24 };
  const E = {
    hit(e, y, t) { impact(e, y, t); num(e.x, y - 22, e.crit ? `${e.n}!` : e.n, e.crit ? '#ff7a3a' : e.dot ? '#ffab6a' : e.big ? '#ffd34a' : '#ffffff', e.crit ? 2.2 : e.dot ? 0.9 : e.big ? 1.6 : 1.1); },
    zap(e, y) { const b = [e.X, e.Y - LIFT], c = [e.x, y - 14]; F.beam(c, b, 3.2, TONE.eng, 0.14); F.lights(0.1, () => F.glow(c[0], c[1], 20, '#6fe6ff', 1)); shards(b[0], b[1], 3, TONE.eng, 130); },
    turn(e, y) { F.ring(e.x, y + 6, 40, '#d0c0ff', { squash: 0.7, w: 5, d: 0.3 }); F.sparks(e.x, y, 8, TONE.eng, 120); },
    flip(e, y) { F.ring(e.x, e.y, 54, e.on ? '#5bff9b' : '#ff6bd6', { squash: 0.65, w: 7, d: 0.35 }); quake(2); },
    push(e) { F.smoke(e.x, e.y + 22, 5, { r: 12, v: 30, c: '#7a7468' }); if (e.on) { F.ring(e.x, e.y, 60, '#5bff9b', { squash: 0.7, w: 8 }); quake(3); } },
    stuck(e, y) { F.sparks(e.x, y, 5, TONE.kin, 90); }, reset(e) { F.ring(e.x, e.y, 60, '#ff8a8a', { squash: 0.7 }); },
    tile(e) { F.ring(e.x, e.y, 40, '#3fffc0', { squash: 0.8, w: 5, d: 0.3 }); embers(e.x, e.y, 4, TONE.heal, 18); },
    zapped(e, y) { for (let i = 0; i < 4; i++) F.bolt([e.x - 40 + i * 26, y - 50], [e.x + 20 - i * 12, e.y], ['#ffffff', '#ff9ab0', '#ff3a6a'], 0.3, 12); quake(8); },
    solved(e, y) { F.pillar(e.x, e.y, TONE.heal, 100); for (let i = 0; i < 3; i++) F.ring(e.x, e.y, 170 + i * 130, i % 2 ? '#ffffff' : '#5bff9b', { squash: 0.7, w: 12, d: 0.7, delay: i * 0.1 }); embers(e.x, y, 40, TONE.heal, 90); quake(5); },
    crash(e, y) { F.boom(e.x, y, 46, TONE.kin); chips(e.x, y, 34, TONE.kin, 280); F.smoke(e.x, e.y, 14, { r: 26, v: 60, c: '#6a6070' }); quake(13); },
    shot(e, y, t) { const r = MUZZLE[e.g] ?? (e.big ? 34 : 18); if (!r) return; F.lights(0.08, () => { F.glow(e.x, y, r, t[1], 0.9); F.glow(e.x, y, r * 0.4, '#ffffff', 1); }); if (e.big) quake(2);
      if (e.g === '' || e.g === 'rocket' || e.g === 'slug') { spikes(e.x, y, e.a, e.big ? 30 : 17, t, 0.09); if (e.tone === 'kin') add({ k: 'c', x: S.P.x, y: S.P.y, z: LIFT + 6, vx: -cos(e.a) * 50 + (random() - 0.5) * 40, vy: 20 + random() * 40, vz: 120 + random() * 60, r: 0, w: 4, t: 0, d: 0.8, c: '#ffc85a' }); } if (e.big) { F.smoke(e.x, y, 4, { r: 7, v: 26 }); embers(e.x, y, 6, t, 8); }
      if (e.g === 'shotgun') { F.lights(0.14, (p) => here(e.a, () => { pg.globalAlpha = 1 - p; poly(`${t[2]}aa`, [18, 0], [80 + p * 40, -34], [96 + p * 50, 0], [80 + p * 40, 34]); poly(t[0], [18, 0], [54, -14], [66, 0], [54, 14]); })); quake(3); }
      if (e.g === 'slug') { F.lights(0.12, (p) => here(e.a, () => { pg.globalAlpha = 1 - p; poly('#ffffff', [20, -3], [70, 0], [20, 3]); for (const s of [-1, 1]) poly(t[1], [24, 0], [18, s * 26], [32, s * 4]); })); F.smoke(e.x, y, 2, { r: 4 }); } },
    slash(e, y, t) { side = -side; (SLASH[e.g] || SLASH.blade)(e, t); if (['scythe', 'axe', 'claw'].includes(e.g)) { const [x, y] = tip(e.a, e.reach * 0.8); shards(x, y, 7, t, 220, e.a); if (e.g === 'axe') { embers(x, y, 7, t, 16); chips(x, y, 3, t, 130, e.a); } } if (e.got && e.g !== 'saw') quake(e.g === 'hammer' || e.g === 'axe' ? 5 : 2.5); },
    thrust(e, y, t) { (THRUST[e.g] || THRUST.trident)(e, t); if (e.g !== 'drill') { const [x, y] = tip(e.a, e.reach); shards(x, y, 6, t, 260, e.a); } if (e.got && e.g !== 'drill') quake(2.5); },
    parry(e, y) { F.hit(e.x, y, TONE.eng, false, 1); },
    ray(e, y, t) { const a = [e.x, y], b = [e.X, e.Y - LIFT]; if (e.soft) { F.beam(a, b, 4, t, 0.13); F.sparks(b[0], b[1], 2, t, 130); return; }
      F.beam(a, b, e.w * 0.6, t, e.w > 10 ? 0.5 : 0.28); quake(e.w > 10 ? 9 : 4); if (t === TONE.kin) return; const n = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]); // rings left along the rail
      F.lights(0.45, (p) => { pg.save(); pg.translate(...a); pg.rotate(g); pg.strokeStyle = t[1]; pg.lineWidth = 1.5; for (let x = 20; x < n; x += 34) { pg.globalAlpha = (1 - p) * 0.9; pg.beginPath(); pg.ellipse(x, 0, 3 + p * 3, e.w * 0.6 + 5 + p * 16, 0, 0, TAU); pg.stroke(); } pg.restore(); }); },
    laser(e, y) { F.beam([e.x, y], [e.X, e.Y - LIFT], e.w * 0.65, TONE.eng, 0.17); quake(5); },
    bolt(e, y) { F.bolt([e.x, y], [e.X, e.Y - LIFT], TONE.eng, 0.2, 9); },
    spin(e, y, t) { F.lights(0.24, (p) => here(0, () => { pg.scale(1, 0.8); pg.rotate(e.i * 1.9 + p * 3); pg.globalAlpha = 1 - p; for (const o of [0, PI]) { crescent(e.R + 6, 44, o, o + 2.4, `${t[2]}77`); crescent(e.R, 24, o, o + 2.2, t[1]); crescent(e.R - 2, 8, o + 0.4, o + 2, '#ffffff'); } })); quake(3); },
    rush(e, y) { rushD = e.d; const t = e.look === 'seruduk' ? TONE.kin : e.look === 'loncat' ? TONE.ldk : TONE.eng; F.ring(e.x, e.y, 60, t[1], { squash: 0.6, w: 9 }); F.smoke(e.x, e.y, 8, { r: 12, v: 40, c: '#8a94a8' }); if (e.look === 'kilat') { const x = e.x; F.lights(0.5, (p) => { const X = S.P.x - x, Y = S.P.y - e.y, L = Math.hypot(X, Y), g = Math.atan2(Y, X); pg.save(); pg.translate(x, y); pg.rotate(g); pg.globalAlpha = fade(p, 0.5); const w = 16 * (1 - p); poly(`${t[2]}aa`, [0, 0], [L * 0.7, -w * 1.8], [L + 20, 0], [L * 0.7, w * 1.8]); poly(t[1], [0, 0], [L * 0.7, -w], [L + 16, 0], [L * 0.7, w]); poly('#ffffff', [10, 0], [L * 0.7, -w * 0.35], [L + 12, 0], [L * 0.7, w * 0.35]); pg.restore(); }); } },
    shake(e) { quake(e.n); },
    quake(e) { const x = e.x, y = e.y; F.ring(x, y, e.R * 1.1, '#ffb03a', { squash: 0.72, w: 20, d: 0.5 }); F.ring(x, y, e.R * 0.7, '#ffffff', { squash: 0.72, w: 9, d: 0.35 }); for (let i = 0; i < 9; i++) crack(x + cos(i * 0.7) * 14, y + sin(i * 0.7) * 10, i * TAU / 9 + random() * 0.4, e.R * (0.7 + random() * 0.3), 0.9); for (let i = 0; i < 12; i++) F.smoke(x + cos(i * TAU / 12) * e.R * 0.7, y + sin(i * TAU / 12) * e.R * 0.5, 1, { r: 11, up: 40, c: '#8a7a68' }); F.sparks(x, y - 6, 24, TONE.ldk, 300, { g: 500 }); chips(x, y - 10, 20, TONE.ldk, 230); embers(x, y, 18, TONE.ldk, 60); quake(11); },
    crack(e) { const h = 26 + random() * 16, q = (random() - 0.5) * 8; crack(e.x - cos(e.a) * 22, e.y - sin(e.a) * 22, e.a, 46, 0.9); F.add(0.45, (p) => { const H = h * sin(min(1, p * 2.6 + 0.12) * PI * 0.5) * fade(p, 0.6); poly('#5a3a2a', [e.x - 12, e.y + 3], [e.x + q, e.y - H], [e.x + 12, e.y + 3]); poly('#ffb03a', [e.x - 5, e.y + 2], [e.x + q, e.y - H * 0.8], [e.x + 3, e.y + 2]); }); F.sparks(e.x, e.y, 5, TONE.ldk, 180); chips(e.x, e.y - 8, 3, TONE.ldk, 90); embers(e.x, e.y, 3, TONE.ldk, 12); quake(4); },
    pull(e) { for (let i = 0; i < 3; i++) F.ring(e.x, e.y, 24, i % 2 ? '#ffffff' : '#ffd34a', { from: e.R, squash: 0.75, w: 7, d: 0.42, delay: i * 0.08 }); F.lights(0.42, (p) => here(0, () => { for (let i = 0; i < 22; i++) { pg.save(); pg.rotate(i * TAU / 22); const x = e.R * (1 - ease(p)) * (0.7 + (i % 4) * 0.12); pg.globalAlpha = 0.9; rect(24 + x, -1, 26 * (1 - p), 2, i % 2 ? '#ffd34a' : '#ffffff'); pg.restore(); } })); },
    ring(e, y, t) { F.ring(e.x, e.y - 10, e.R * 1.1, t[1], { squash: 0.75, w: 16, d: 0.42 }); F.ring(e.x, e.y - 10, e.R * 0.7, '#ffffff', { squash: 0.75, w: 6, d: 0.32 }); quake(5); },
    charge(e) { F.lights(e.d, (p) => here(0, () => { F.glow(0, 0, 18 + p * 34, TONE.eng[2], p); F.glow(0, 0, 6 + p * 14, '#ffffff', p); for (let i = 0; i < 16; i++) { const a = i * 2.4, q = max(0, 1 - p * 1.2 + (i % 4) * 0.08) * 70; rect(cos(a) * q, sin(a) * q, 4, 2, TONE.eng[i % 3]); } })); },
    lock(e, y) { F.lock(e.x, y, 0.5); },
    strike(e, y) { F.bolt([e.x + (random() - 0.5) * 70, y - 230], [e.x, y + 8], TONE.eng, 0.28, 16); F.ring(e.x, e.y, 46, TONE.eng[1], { squash: 0.6, w: 8, d: 0.3 }); F.lights(0.14, (p) => { pg.globalAlpha = 1 - p; rect(e.x - 7 + p * 5, y - 230, 14 - p * 10, 240, '#d8fbff'); F.glow(e.x, y, 70, '#6fe6ff', 1 - p); }); embers(e.x, e.y, 5, TONE.eng, 14); quake(4); },
    guard(e) { const a = S.P.aim; F.lights(0.35, (p) => here(a, () => { pg.globalAlpha = 1 - p; crescent(46 + p * 70, 20, -1.3, 1.3, TONE.shield[1]); crescent(44 + p * 70, 7, -1.2, 1.2, '#ffffff'); })); quake(3); },
    block(e) { const a = Math.atan2(e.y - S.P.y, e.x - S.P.x), [x, y] = e.x === S.P.x && e.y === S.P.y ? [e.x, e.y - LIFT] : tip(a, 38); F.hit(x, y, TONE.shield, false, cos(a)); },
    dome(e, y) { F.dome(e.x, y, 40, 44, e.plate ? TONE.buff : TONE.shield); },
    scan(e, y) { for (let i = 0; i < 3; i++) F.ring(e.x, e.y, 380, '#ff8a3a', { squash: 0.75, w: 7, d: 0.7, delay: i * 0.12 }); F.lights(0.7, (p) => here(p * TAU, () => { pg.globalAlpha = 0.4 * (1 - p); poly('#ff8a3a', [0, 0], [330, -60], [330, 60]); })); num(e.x, y - 66, 'DAMAGE +40%', '#ffb36b', 1.5); },
    jam(e) { F.ring(e.x, e.y, 460, '#ff6bd6', { squash: 0.75, w: 22, d: 0.6 }); F.ring(e.x, e.y, 300, '#a01aff', { squash: 0.75, w: 12, d: 0.5 }); for (const f of S.rooms[S.at].foes) if (f.spawn <= 0) F.glitch(f.x, f.y - LIFT, 46); quake(4); },
    skill(e, y) { F.ring(e.x, e.y, 46, '#ffffff', { squash: 0.6, w: 5, d: 0.3 }); num(e.x, y - 50, e.name, '#9ff0ff', 1.4); },
    chip(e) { F.pillar(e.x, e.y, TONE.buff, 90, '^'); F.ring(e.x, e.y, 70, '#ffd34a', { squash: 0.6 }); num(e.x, e.y - 84, e.name, '#ffd36b', 1.5); },
  };

  // things that last: front shield, dome, damage buff, charge
  function aura(P, up) {
    const x = P.x, y = P.y - LIFT - up;
    if (P.guard > 0 && !(P.guard < 0.7 && Math.floor(T * 14) & 1)) here(P.aim, () => { pg.globalAlpha = 0.4; crescent(48, 26, -1.3, 1.3, '#2a8aff'); pg.globalAlpha = 1; F.lit(() => { crescent(48, 11, -1.3, 1.3, '#7fe6ff'); crescent(48, 4, -1.25, 1.25, '#ffffff'); for (let i = -3; i <= 3; i++) { pg.save(); pg.rotate(i * 0.38); rect(36, -1, 12, 2, '#ffffff'); pg.restore(); } }); });
    if (P.bar > 0) { const q = P.bar / P.barMax, on = !(P.barT < 0.8 && Math.floor(T * 14) & 1);
      if (!P.barHit) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + T * 1.6, X = Math.round(x + cos(a) * 38), Y = Math.round(y + 8 + sin(a) * 20); if (on && i < Math.ceil(q * 5)) { rect(X - 7, Y - 12, 14, 22, '#0a0c12'); rect(X - 6, Y - 11, 12, 20, '#8b95a8'); rect(X - 6, Y - 11, 12, 3, '#e6edf2'); rect(X - 3, Y - 4, 6, 6, '#e2ad2b'); } }
      else if (on) F.lit(() => { pg.globalAlpha = 0.14 + q * 0.2; pg.fillStyle = '#2a8aff'; pg.beginPath(); pg.ellipse(x, y, 42, 44, 0, 0, TAU); pg.fill(); pg.globalAlpha = 0.5 + q * 0.5; pg.strokeStyle = '#7fe6ff'; pg.lineWidth = 2; pg.stroke(); pg.strokeStyle = '#ffffff'; pg.beginPath(); pg.ellipse(x, y, 37, 39, 0, 3.6 + sin(T * 3) * 0.2, 4.6); pg.stroke(); }); }
    if (P.buff > 0 || P.rage > 0) F.lit(() => { for (let i = 0; i < 4; i++) { const q = (T * 1.4 + i / 4) % 1, X = x + (i - 1.5) * 15, Y = P.y - 4 - q * 56; pg.globalAlpha = 1 - q; poly('#ff8a3a', [X - 5, Y + 5], [X, Y], [X + 5, Y + 5], [X, Y + 2]); } });
    const u = P.rush; if (!u) return;
    if (u.look === 'seruduk') { here(u.a, () => F.lit(() => { crescent(52, 24, -1.1, 1.1, '#ff9a2acc'); crescent(50, 8, -1, 1, '#ffffff'); poly('#ffd34a', [30, -5], [104, 0], [30, 5]); for (let i = 0; i < 6; i++) rect(-30 - ((T * 400 + i * 27) % 70), (i - 2.5) * 10, 28, 2, '#ffd34a'); })); if (random() < 0.7) F.smoke(P.x, P.y, 1, { r: 7, c: '#8a7a68' }); }
    if (u.look === 'bor') { here(u.a, () => { cone(92, 26, 16, TONE.eng); F.lit(() => { pg.globalAlpha = 0.5; poly('#1f7dff', [6, -34], [112, 0], [6, 34]); }); }); F.sparks(x + cos(u.a) * 60, y + sin(u.a) * 60, 3, TONE.eng, 260, { dir: u.a + PI, spread: 2 }); }
  }
  const hop = (P) => (P.rush?.look === 'loncat' ? sin(max(0, min(1, P.rush.t / rushD)) * PI) * 70 : 0);

  // status of an enemy: burning, bleeding, slowed, stunned
  function status(f, x, y, top) {
    if (f.hot > 0) F.lit(() => { for (let i = 0; i < 3; i++) { const q = (T * 2 + i / 3 + f.x) % 1; F.glow(x + sin(i * 4 + T * 7) * f.r * 0.6, y - 8 - q * top * 0.6, 11 * (1 - q * 0.6), q < 0.4 ? '#ffd34a' : '#ff5a1a', 0.9 * (1 - q)); } });
    if (f.bleed > 0.5 && random() < 0.2) F.sparks(x, y - top * 0.4, 1, ['#ff3a4a', '#c4142a', '#ff7a7a'], 60);
    if (f.slow > 0) F.lit(() => { F.glow(x, y - top * 0.4, f.r * 1.7, '#8a3aff', 0.5); for (let i = 0; i < 3; i++) rect(x - f.r + sin(T * 9 + i * 5) * 5, y - top * (0.2 + i * 0.25), f.r * 1.6, 2, '#ff6bd6'); });
    if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = T * 5 + i * TAU / 3, X = Math.round(x + cos(a) * 15), Y = Math.round(y - top - 3 + sin(a) * 5); rect(X - 3, Y, 7, 1, '#ffd34a'); rect(X, Y - 3, 1, 7, '#ffd34a'); rect(X - 1, Y - 1, 3, 3, '#ffffff'); }
  }

  const rocket = (z) => { rect(-10 * z, -4 * z, 18 * z, 8 * z, '#0a0c12'); rect(-9 * z, -3 * z, 13 * z, 6 * z, '#d8dee8'); rect(4 * z, -3 * z, 4 * z, 6 * z, '#ff4a3a'); rect(-10 * z, -6 * z, 4 * z, 12 * z, '#7a8294'); F.lit(() => { F.glow(-13 * z, 0, 12 * z, '#ff8a2a', 1); F.glow(-12 * z, 0, 5 * z, '#ffffff', 1); }); };
  const BULLET = {
    wave(s, c) { F.lit(() => { pg.translate(-s.r, 0); pg.globalAlpha = min(1, s.life * 4); crescent(s.r * 1.5, 18, -1.2, 1.2, c[2]); crescent(s.r * 1.45, 11, -1.15, 1.15, c[1]); crescent(s.r * 1.4, 4, -1, 1, '#ffffff'); }); },
    spear(s, c) { F.lit(() => { rect(-70, -4, 60, 8, `${c[2]}77`); rect(-46, -2, 40, 4, c[1]); }); rect(-24, -2, 34, 4, '#3a4252'); rect(8, -9, 4, 18, '#d3dae6'); for (const y of [-9, -1, 6]) rect(12, y, y === -1 ? 18 : 12, 3, '#6fe6ff'); },
    saw(s) { pg.rotate(T * 26); const n = 10; pg.fillStyle = '#0a0c12'; pg.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n, r = i % 2 ? s.r - 3 : s.r + 4; pg.lineTo(cos(a) * r, sin(a) * r); } pg.fill(); pg.fillStyle = '#c4ced9'; pg.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * PI / n, r = i % 2 ? s.r - 5 : s.r + 2; pg.lineTo(cos(a) * r, sin(a) * r); } pg.fill(); pg.fillStyle = '#5a6880'; pg.beginPath(); pg.arc(0, 0, s.r * 0.45, 0, TAU); pg.fill(); rect(-3, -3, 6, 6, '#ff8a2a'); if (random() < 0.5) { const { x, y } = s; F.sparks(x, y - LIFT, 1, TONE.kin, 120); } },
    slug(s, c) { F.lit(() => { rect(-80, -2, 76, 4, `${c[2]}66`); rect(-46, -1, 50, 3, c[1]); rect(-16, -1, 22, 2, '#ffffff'); F.glow(0, 0, 14, c[1], 0.9); }); },
    laser(s, c) { F.lit(() => { rect(-20, -5, 40, 10, `${c[2]}66`); rect(-18, -3, 36, 6, c[1]); rect(-15, -1, 30, 2, '#ffffff'); }); },
    rocket(s) { rocket(s.big ? 1.35 : 0.85); },
    ball(s, c) { const r = s.big > 1 ? 10 : 6; F.lit(() => { poly(`${c[2]}99`, [-r * 5, 0], [0, -r], [0, r]); F.glow(0, 0, r * 3.2, c[2], 0.9); }); pg.fillStyle = '#2a1a14'; pg.beginPath(); pg.arc(0, 0, r, 0, TAU); pg.fill(); pg.fillStyle = c[1]; pg.beginPath(); pg.arc(0, 0, r - 2, 0, TAU); pg.fill(); rect(-1, -r + 2, r - 2, r - 3, '#fff6d0'); },
    '': (s, c) => F.lit(() => { rect(-20, -3, 20, 6, `${c[2]}99`); rect(-15, -2, 17, 4, c[1]); rect(-7, -1, 10, 2, '#ffffff'); if (!hemat()) F.glow(0, 0, 13, c[1], 0.7); }),
  };
  function bullet(s) {
    const c = TONE[s.tone] || TONE.kin, y = s.y - LIFT;
    if (s.look === 'wasp') { const h = sin(T * 5 + (s.ph || 0)) * 3 - 14; pg.fillStyle = '#00000055'; pg.beginPath(); pg.ellipse(s.x, s.y, 13, 5, 0, 0, TAU); pg.fill(); F.lit(() => { F.glow(s.x, y + h + 12, 16, '#ff8a2a', 0.8); F.glow(s.x, y + h, 26, '#3fb0ff', 0.4); }); drone(pg, s.x, y + h, 1, cos(s.a) * 2.5, T); return; }
    if (s.look !== 'fire') { const tr = (s.tr ||= []); tr.push([s.x, y]); if (tr.length > (s.look === 'rocket' || s.big ? 14 : 8)) tr.shift(); const w = s.look === 'orb' ? s.r * 0.9 : s.look === 'wave' || s.look === 'saw' ? s.r * 0.7 : s.big ? 9 : s.look === 'rocket' ? 6 : 4; if (tr.length > 2) F.lit(() => { for (const [k, col, al] of hemat() ? [[1.2, c[1], 0.6]] : [[1.7, c[2], 0.4], [0.9, c[1], 0.7]]) { pg.globalAlpha = al; pg.fillStyle = col; pg.beginPath(); const L = [], R = []; tr.forEach(([x, z], i) => { const [a, b] = tr[min(i + 1, tr.length - 1)], [m, n] = tr[max(0, i - 1)], g = Math.atan2(b - n, a - m) + 1.57, q = w * k * (i / (tr.length - 1)); L.push([x + cos(g) * q, z + sin(g) * q]); R.unshift([x - cos(g) * q, z - sin(g) * q]); }); [...L, ...R].forEach((q) => pg.lineTo(...q)); pg.fill(); } }); }
    if (s.look === 'fire') { const q = 1 - s.life / s.all; F.lit(() => { F.glow(s.x, y, 11 + q * 28, q < 0.4 ? '#ffd34a' : '#ff5a1a', 0.75 * (1 - q)); if (q < 0.35) F.glow(s.x, y, 9, '#ffffff', 0.8); }); return; }
    if (s.look === 'orb') { F.lit(() => { const r = s.r + sin(T * 18) * s.r * 0.12; F.glow(s.x, y, r * 3.4, c[2], 0.9); F.glow(s.x, y, r * 1.9, c[1], 1); F.glow(s.x, y, r, '#ffffff', 1); pg.strokeStyle = '#ffffff'; pg.lineWidth = 1.5; for (let i = 0; i < 3; i++) { pg.globalAlpha = 0.9; pg.beginPath(); pg.ellipse(s.x, y, r * 1.5, r * 0.5, T * 5 + i * 1.05, 0, 4); pg.stroke(); } }); return; }
    pg.save(); pg.translate(s.x, y); pg.rotate(s.a); if (!['wave', 'saw'].includes(s.look)) pg.scale(1.3, 1.3); (BULLET[s.look || (s.big ? 'ball' : '')] || BULLET[''])(s, c); pg.restore(); pg.globalAlpha = 1;
    if ((s.look === 'rocket' || s.big) && random() < 0.6) F.smoke(s.x - cos(s.a) * 12, y - sin(s.a) * 12, 1, { r: s.big ? 5 : 3, v: 5, up: 6, life: 0.4 });
  }
  // thrown shells arc over; sky = goes up and drops from above
  function lob(s) {
    const q = s.t / s.d; let x = s.x + (s.X - s.x) * q, y = s.y + (s.Y - s.y) * q - LIFT * (1 - q) - sin(q * PI) * 120, a = Math.atan2((s.Y - s.y) - cos(q * PI) * 340, s.X - s.x);
    if (s.sky) { if (q < 0.4) { x = s.x; y = s.y - 40 - q * 800; a = -PI / 2; } else { x = s.X; y = s.Y - (1 - q) * 560; a = PI / 2; } }
    if (s.foe) { F.lit(() => { F.glow(x, y, 18, '#ff4ad0', 1); F.glow(x, y, 7, '#ffffff', 1); }); return; }
    pg.save(); pg.translate(x, y); if (s.sky) { pg.rotate(a); rocket(0.9); } else { F.lit(() => F.glow(0, 0, s.pool ? 26 : 18, '#ff8a2a', 0.9)); pg.rotate(T * 14); const r = s.pool ? 8 : 5; rect(-r - 1, -r - 1, r * 2 + 2, r * 2 + 2, '#0a0c12'); rect(-r, -r, r * 2, r * 2, s.pool ? '#c9402e' : '#5a7a4a'); rect(-r, -r, r * 2, 3, '#ffd34a'); } pg.restore();
    if (random() < 0.5) F.smoke(x, y, 1, { r: 3, v: 4, up: 5, life: 0.4 });
  }
  return { bits: drawBits, debris(e, y, t) { const n = Math.round(e.r / 4); chips(e.x, y, n, t, e.r * 5); embers(e.x, y, n * 2, t, e.r * 0.8); F.lights(0.07, (p) => { pg.globalAlpha = 0.7 * (1 - p); pg.fillStyle = t[1]; pg.beginPath(); pg.ellipse(e.x, y + LIFT, e.r * 1.7 * (0.5 + p), e.r * (0.5 + p), 0, 0, TAU); pg.fill(); }); }, event(e, y, t) { if (!E[e.k]) return false; E[e.k](e, y, t); return true; }, aura, hop, status, bullet, lob, tick(t) { T = t; } };
}
