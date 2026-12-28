// OPERASI: the picture. Rooms are baked once per front; machines come from the game's own art.
import { drawMecha2D, artFor } from '../mecha2d.js?v=100';
import { drawFoe, foeTop } from '../foe_art.js?v=5';
import { drawEvent } from '../event_art.js?v=3';
import { createFx, TONE } from './light.js?v=4';
import { createAttacks } from './fx.js?v=4';
import { createTekaView } from './teka-view.js?v=3';
import { RW, RH, DOOR, LIFT } from './sim.js?v=4';
import { TIERS, TIER_COL } from './rank.js?v=4';
import { hemat } from '../perf.js?v=2';

const TAU = Math.PI * 2, M = 60, TOP = 96, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// floor plates (3 shades), seam, wall face, wall top, glowing vein, second light
const LOOK = {
  concrete: { f: ['#2c343c', '#343d46', '#3e4953'], seam: '#1b2127', face: '#4c5964', top: '#12171c', vein: '#ff5a4a', lamp: '#ffb13a', bits: ['#8d99a3', '#5b6771'] },
  ruins: { f: ['#38332c', '#423c33', '#4e473b'], seam: '#231f1a', face: '#6a5f4d', top: '#171411', vein: '#ff8a3a', lamp: '#ffd34a', bits: ['#a4967a', '#6f6451'] },
  snow: { f: ['#33475c', '#3d546b', '#4b6580'], seam: '#21303f', face: '#6f8ea9', top: '#141f2b', vein: '#7fe6ff', lamp: '#ff6a5a', bits: ['#f4fbff', '#bcd6ea'] },
  desert: { f: ['#5a4224', '#69502c', '#7a5f36'], seam: '#3a2914', face: '#a07a42', top: '#22180c', vein: '#ff9a2a', lamp: '#5be8ff', bits: ['#e2bd77', '#b48c4c'] },
  jungle: { f: ['#1c3a2a', '#234733', '#2c563e'], seam: '#10241a', face: '#3d7350', top: '#0b1a12', vein: '#9dff5a', lamp: '#ffb13a', bits: ['#5fbf4f', '#2f7a3a'] },
  neon: { f: ['#231d42', '#2b2450', '#372e64'], seam: '#151029', face: '#4a3a86', top: '#0d0a1c', vein: '#ff4ad8', lamp: '#3fe0ff', bits: ['#ff4ad8', '#3fe0ff'] },
  ash: { f: ['#2b2426', '#342b2d', '#403538'], seam: '#1a1517', face: '#5a4a4c', top: '#110d0e', vein: '#ff5a1a', lamp: '#ffb03a', bits: ['#ff7a2a', '#6d5a5a'] },
  toxic: { f: ['#2f3a1c', '#394622', '#46552b'], seam: '#1c2410', face: '#66793a', top: '#121809', vein: '#b6ff3d', lamp: '#ff5ad0', bits: ['#b6ff3d', '#7d9b2c'] },
  orbit: { f: ['#221c3e', '#2a234c', '#362d60'], seam: '#141028', face: '#51448c', top: '#0c0919', vein: '#b06bff', lamp: '#5be8ff', bits: ['#d3bdf8', '#7a5cc0'] },
  bengkel: { f: ['#4a3018', '#58391c', '#6b4722'], seam: '#2c1b0c', face: '#8a5a26', top: '#1e1209', vein: '#ffd34a', lamp: '#5be8ff', bits: ['#ffd34a', '#8a5a26'] },
  teka: { f: ['#1b2145', '#222a58', '#2b366e'], seam: '#0e1230', face: '#4a3a8a', top: '#0b0d22', vein: '#8a7aff', lamp: '#3fffc0', bits: [] },
};
const lookOf = (r) => LOOK[r.kind] || LOOK[r.look] || LOOK.concrete;
const h2 = (x, y, s = 0) => { let h = Math.imul(x + s * 31, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function bakeRoom(r) {
  const L = lookOf(r), c = mk(RW + M * 2, RH + TOP + M), g = c.getContext('2d'), s = r.i * 7 + 3; g.translate(M, TOP);
  box(g, -M, -TOP, RW + M * 2, RH + TOP + M, L.top);
  for (let y = -TOP; y < RH + M; y += 8) for (let x = -M; x < RW + M; x += 8) if (h2(x, y, s) > 0.86) box(g, x, y, 8, 8, `${L.face}22`);
  // floor: big plates, some split in four, dirt and scratches
  for (let j = 0; j * 40 < RH; j++) for (let i = 0; i * 40 < RW; i++) {
    const x = i * 40, y = j * 40, w = 40, h = Math.min(40, RH - y), v = h2(i >> 1, j >> 1, s) * 0.55 + h2(i, j, s) * 0.45, k = v < 0.36 ? 0 : v < 0.72 ? 1 : 2;
    box(g, x, y, w, h, L.f[k]); box(g, x, y, w, 1, `${L.f[2]}`); box(g, x, y, 1, h, `${L.f[2]}`); box(g, x, y + h - 1, w, 1, L.seam); box(g, x + w - 1, y, 1, h, L.seam);
    if (h2(i, j, s + 1) > 0.8) { box(g, x + 19, y, 1, h, L.seam); box(g, x, y + 19, w, 1, L.seam); }
    if (h2(i, j, s + 2) > 0.62) for (const [a, b] of [[4, 4], [34, 4], [4, 34], [34, 34]]) if (b < h) { box(g, x + a, y + b, 2, 2, L.seam); box(g, x + a, y + b, 1, 1, L.f[2]); }
    if (h2(i, j, s + 3) > 0.88) for (let q = 5; q < 34; q += 5) if (q < h - 3) { box(g, x + 7, y + q, 26, 2, L.seam); box(g, x + 7, y + q + 2, 26, 1, L.f[2]); }
    for (let q = 0; q < 7; q++) { const a = h2(i * 9 + q, j, s + 4) * 38, b = h2(i, j * 9 + q, s + 5) * (h - 2); box(g, x + a, y + b, 1 + (q & 1), 1, q & 1 ? '#00000040' : '#ffffff12'); }
  }
  // floor sign: the Gerhana eclipse
  if (r.kind !== 'teka') { g.save(); g.translate(RW / 2, RH / 2); g.scale(1, 0.78); for (const [R, w, q] of [[98, 5, '55'], [84, 2, '88'], [44, 3, '55']]) { g.strokeStyle = L.f[2] + 'ff'; g.lineWidth = w + 3; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.strokeStyle = L.vein + q; g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.fillStyle = L.vein + '66'; g.fillRect(88, -2, i % 3 ? 8 : 20, 4); g.restore(); } g.restore(); }
  // veins crawl out of the walls
  for (let i = 0; i < 9; i++) {
    let x = h2(i, 1, s) * RW, y = i & 1 ? 0 : RH, a = i & 1 ? 1.57 : -1.57; if (Math.abs(x - RW / 2) < 80) x += 140;
    for (let q = 0; q < 26; q++) { const w = Math.max(1, 6 - q * 0.22); box(g, x - w / 2 - 1, y - w / 2, w + 2, w + 2, L.seam); box(g, x - w / 2, y - w / 2, w, w, i % 3 ? L.face : `${L.vein}88`); a += (h2(i, q, s + 7) - 0.5) * 0.9; x += Math.cos(a) * 6; y += Math.sin(a) * 6; }
  }
  // north wall: ribs, pipes, plates and lamps
  const wy = -64; box(g, 0, wy, RW, 64, L.face); for (let x = 0; x < RW; x += 44) { const v = h2(x, 3, s); box(g, x, wy, 43, 64, v > 0.6 ? L.face : `${L.f[2]}`); box(g, x, wy, 43, 2, '#ffffff2a'); box(g, x + 42, wy, 2, 64, L.seam); if (v > 0.72) { box(g, x + 9, wy + 14, 25, 18, L.top); for (let q = 0; q < 3; q++) box(g, x + 11, wy + 17 + q * 5, 21, 2, `${L.lamp}aa`); } else if (v > 0.45) for (let q = 0; q < 4; q++) box(g, x + 8 + q * 7, wy + 12, 4, 24, L.seam); }
  box(g, 0, wy + 42, RW, 6, L.seam); box(g, 0, wy + 42, RW, 2, '#ffffff33'); for (let x = 12; x < RW; x += 60) box(g, x, wy + 40, 6, 10, L.f[2]);
  for (let x = 22; x < RW; x += 132) { if (Math.abs(x - RW / 2) < 80) continue; box(g, x - 2, wy - 6, 18, 66, L.seam); box(g, x, wy - 6, 14, 64, L.f[2]); box(g, x, wy - 6, 4, 64, L.face); box(g, x, wy - 6, 14, 3, '#ffffff40'); box(g, x + 5, wy + 8, 5, 12, L.vein); } // steel posts
  // what the front leaves behind: snow, sand, leaves, sparks... piled up along the walls
  if (L.bits.length) for (let i = 0; i < 210; i++) { const a = h2(i, 11, s), b = h2(i, 12, s), edge = b * b * 90, side = i & 3, x = side < 2 ? a * RW : side === 2 ? edge : RW - edge, y = side === 0 ? edge : side === 1 ? RH - edge : a * RH, w = 2 + h2(i, 13, s) * (r.look === 'snow' || r.look === 'desert' ? 13 : 5); if (Math.abs(x - RW / 2) < DOOR && edge < 30 && side < 2) continue; box(g, x, y, w, Math.max(1, w * 0.4), L.bits[i % 5 ? 1 : 0]); }
  box(g, -10, wy - 7, RW + 20, 8, L.f[2]); box(g, -10, wy - 7, RW + 20, 2, `${L.vein}aa`); box(g, 0, -3, RW, 5, '#00000066'); const q = g.createLinearGradient(0, 0, 0, 40); q.addColorStop(0, '#00000088'); q.addColorStop(1, '#00000000'); g.fillStyle = q; g.fillRect(0, 0, RW, 40);
  // side and south walls: thick rim
  for (const x of [-12, RW]) { box(g, x, wy - 7, 12, RH + 78, L.f[2]); box(g, x + (x < 0 ? 9 : 0), wy, 3, RH + 70, `${L.vein}77`); for (let y = 10; y < RH; y += 48) box(g, x + 3, y, 6, 20, L.seam); }
  box(g, -12, RH, RW + 24, 14, L.f[2]); box(g, -12, RH, RW + 24, 2, `${L.vein}88`); box(g, -12, RH + 14, RW + 24, 12, L.face); for (let x = 0; x < RW; x += 36) box(g, x, RH + 16, 20, 8, L.seam);
  // door gaps
  for (const d in r.doors) {
    if (d === 'n') { box(g, RW / 2 - DOOR - 10, wy - 7, DOOR * 2 + 20, 71, L.f[2]); box(g, RW / 2 - DOOR - 10, wy - 7, DOOR * 2 + 20, 3, L.lamp); box(g, RW / 2 - DOOR, wy, DOOR * 2, 64, '#05070c'); const k = g.createLinearGradient(0, wy, 0, 0); k.addColorStop(0, '#000000'); k.addColorStop(1, L.f[0]); g.fillStyle = k; g.fillRect(RW / 2 - DOOR, wy, DOOR * 2, 66); }
    if (d === 's') { box(g, RW / 2 - DOOR, RH, DOOR * 2, M, L.f[0]); for (const x of [RW / 2 - DOOR - 8, RW / 2 + DOOR]) { box(g, x, RH - 2, 8, 30, L.f[2]); box(g, x, RH - 2, 8, 3, L.lamp); } }
    if (d === 'w' || d === 'e') { const x = d === 'w' ? -M : RW; box(g, x, RH / 2 - DOOR, M, DOOR * 2, L.f[0]); box(g, d === 'w' ? -14 : RW - 2, RH / 2 - DOOR - 40, 16, 40, L.face); box(g, d === 'w' ? -14 : RW - 2, RH / 2 - DOOR - 40, 16, 3, L.lamp); box(g, d === 'w' ? -14 : RW - 2, RH / 2 + DOOR, 16, 6, L.f[2]); }
  }
  return c;
}
const BLOCK = 34; // height of the pillars
function bakeBlock(w, h, L, s) {
  const c = mk(w + 6, h + BLOCK + 8), g = c.getContext('2d'); g.translate(3, BLOCK);
  box(g, -3, h - 2, w + 6, 8, '#00000055'); box(g, 0, h - BLOCK, w, BLOCK, L.face); box(g, 0, h - BLOCK, w, 2, '#ffffff33'); box(g, 0, h - 5, w, 5, L.seam); for (let x = 5; x < w - 6; x += 13) { box(g, x, h - BLOCK + 8, 7, BLOCK - 17, L.seam); box(g, x + 1, h - BLOCK + 9, 5, 4, h2(x, 1, s) > 0.4 ? L.lamp : L.vein); }
  box(g, 0, -BLOCK, w, h, L.f[2]); box(g, 0, -BLOCK, w, 2, '#ffffff44'); box(g, 0, -BLOCK, 2, h, '#ffffff22'); box(g, w - 2, -BLOCK, 2, h, L.seam); box(g, 5, -BLOCK + 5, w - 10, h - 10, L.f[1]); box(g, 5, -BLOCK + 5, w - 10, 1, L.seam);
  for (let x = 9; x < w - 12; x += 12) for (let y = 9; y < h - 9; y += 12) box(g, x, y - BLOCK, 5, 5, h2(x, y, s) > 0.7 ? L.vein : L.seam); return c;
}

// Enemy poses come from a short fixed list, so all of them can be drawn before the run starts (each new pose costs a few ms).
const WALK = [8, 10, 2, 1.6], TRACK = [4, 10, 2, 1.6], HOV = [4, 16, 4, 16], POSES = { trooper: WALK, sniper: WALK, brute: WALK, cmdr: WALK, mini: [8, 8, 2, 1.6], boss: [8, 7, 4, 6], tank: TRACK, arty: TRACK, gen: [1, 6, 4, 6], hover: HOV, gunboat: HOV, frigate: HOV, jet: HOV, heli: HOV, drone: HOV }; // walk frames, fps, idle frames, fps
function pose(k, st, t, recoil) { const [w, wf, i, jf] = POSES[k], walk = st === 'walk', n = Math.floor(t * (walk ? wf : jf)) % (walk ? w : i); return { t: (n + 0.5) / (walk ? wf : jf), state: walk ? 'walk' : 'idle', recoil: recoil > 0.35 ? 1 : 0 }; }
// how big the player's machine is drawn
const scaleOf = (m) => Math.min(1.15, 62 / (artFor(m.u.by)?.top(m.u.by, 1) || 60));
export async function warm(S, tell) {
  // the player's own machine first: every step, recoil and swing it can show
  let at = performance.now(); const pg = mk(8, 8).getContext('2d'); for (const m of S.team) for (const state of ['walk', 'idle']) for (const q of [0, 0.2, 0.4, 0.6, 0.8, 1]) for (let i = 0; i < 48; i++) {
    drawMecha2D(pg, m.u.by, { x: 0, y: 0, scale: scaleOf(m), t: (i + 0.5) / 24, state, aura: false, shadow: false, recoil: m.arm.melee ? 0 : q, swing: m.arm.melee ? q : 0 }); if (performance.now() - at > 40) { await new Promise((r) => setTimeout(r)); at = performance.now(); }
  }
  const g = mk(8, 8).getContext('2d'), jobs = [], o = S.o, seen = new Set(); for (const r of S.rooms) { const b = r.look; for (const k of new Set([...r.waves.flat(), ...(o.mode === 'misi' ? [...o.more.flat(), ...o.minion] : o.mode === 'inf' ? ['drone', 'trooper', 'hover', 'sniper'] : [...o.raid.foes.filter((q) => q !== 'boss' || !o.raid.ev), 'drone', 'trooper'])])) { if (seen.has(k + b)) continue; seen.add(k + b); const [w, wf, i, jf] = POSES[k]; for (const rec of [0, 1]) for (const [st, n, f] of [['walk', w, wf], ['idle', i, jf]]) for (let q = 0; q < n; q++) jobs.push([k, b, pose(k, st, (q + 0.5) / f, rec)]); } }
  let last = performance.now(); for (const [i, [k, b, p]] of jobs.entries()) { drawFoe(g, { ...p, dir: 1 }, k, b, 0, 0, 0); if (performance.now() - last > 40) { tell(i / jobs.length); await new Promise((r) => setTimeout(r)); last = performance.now(); } }
}

export function createView(cv, S, sfx, touch = () => false) {
  const pg = cv.getContext('2d'), F = createFx(pg), rooms = new Map(), nums = [], ghosts = [], decals = new Map(); let VW = 640, VH = 340, k = 1, cx = 0, cy = 0, T = 0, shake = 0, fade = 0, flash = 0, stop = 0;
  const SCS = S.team.map(scaleOf), beams = [], art = (r) => { let a = rooms.get(r); if (!a) { const L = lookOf(r); rooms.set(r, a = { bg: bakeRoom(r), blocks: r.walls.map(([, , w, h], i) => bakeBlock(w, h, L, i + r.i)) }); } return a; };
  let w = 0, h = 0, vig = null; new ResizeObserver(() => { w = cv.clientWidth; h = cv.clientHeight; }).observe(cv); // asking the page for its size every frame is slow
  const shade = (col, a, r0, r1) => { const c = mk(VW, VH), g = c.getContext('2d'), q = g.createRadialGradient(VW / 2, VH / 2, VH * r0, VW / 2, VH / 2, VW * r1); q.addColorStop(0, `${col}00`); q.addColorStop(1, col + a); g.fillStyle = q; g.fillRect(0, 0, VW, VH); return c; };
  function size() { if (!w || !h) { w = cv.clientWidth; h = cv.clientHeight; } if (!w || !h) return; const kind = S.o.mode === 'misi' ? S.rooms[S.at].kind : 'jantung'; VH = kind === 'teka' ? (h < 480 ? 460 : 540) : kind === 'jantung' ? (h < 480 ? 400 : 440) : h < 480 ? 310 : 350; k = h / VH; VW = Math.ceil(w / k); if (cv.width !== VW || cv.height !== VH) { cv.width = VW; cv.height = VH; vig = null; } vig ||= [shade('#000000', 'a0', 0.42, 0.66), shade('#ff1a2a', 'ff', 0.36, 0.6)]; }
  const num = (x, y, n, c, big) => { if (nums.length > 44) nums.shift(); if (/[A-Z]/.test(n)) { let up = 0; for (const q of nums) if (q.t < 0.6 && /[A-Z]/.test(q.n) && Math.abs(q.x - x) < 90 && Math.abs(q.y0 - y) < 40) up++; nums.push({ x, y: y - Math.min(3, up) * 13, y0: y, n: String(n), c, big, t: 0 }); return; } nums.push({ x: x + (Math.random() - 0.5) * 18, y, n: String(n), c, big, t: 0 }); };
  const mark = (x, y, r) => { const m = S.rooms[S.at]; let d = decals.get(m); if (!d) decals.set(m, d = []); d.push([Math.round(x), Math.round(y), r, Math.random() * 9]); if (d.length > 26) d.shift(); };
  const A = createAttacks({ pg, F, S, num, quake: (n) => { shake = Math.max(shake, n); } });

  function events() {
    for (const e of S.ev) {
      const y = e.y - LIFT, tone = TONE[e.tone] || TONE.kin; sfx(e.k, e);
      if (e.k === 'crash') { art(S.rooms[S.at]).blocks.splice(e.i, 1); stop = 0.12; flash = 0.5; }
      if (A.event(e, y, tone)) { if (e.got && !['saw', 'drill'].includes(e.g)) stop = 0.035; }
      else if (e.k === 'eshot') { F.lights(0.12, () => F.glow(e.x + Math.cos(e.a) * 26, y + Math.sin(e.a) * 10, e.big ? 40 : 22, '#ff4ad0', 0.9)); }
      else if (e.k === 'spark') F.sparks(e.x, y, 4, tone, 100, { life: 0.2 });
      else if (e.k === 'boom') { F.boom(e.x, y + 8, e.r, tone); A.debris(e, y, tone); mark(e.x, e.y, e.r); shake = Math.max(shake, e.r * 0.14); if (e.big) { flash = 1; for (const [i, q] of [[-60, -80], [50, -40], [10, -110], [-30, -20]].entries()) setTimeout(() => { F.boom(e.x + q[0], y + q[1] + 30, 40, TONE.ldk); shake = 9; }, 180 + i * 210); } }
      else if (e.k === 'wave2') { F.ring(e.x, y + 16, 330, TONE.eng[1], { squash: 0.72, w: 26, d: 0.55 }); F.ring(e.x, y + 16, 240, '#ffffff', { squash: 0.72, w: 10, d: 0.45 }); shake = 9; }
      else if (e.k === 'ult') { F.charge(e.x, y, e.y, TONE.eng); flash = 0.5; num(e.x, y - 54, e.name, '#6fe6ff', 1.6); }
      else if (e.k === 'dash') { F.smoke(e.x, e.y - 4, 5, { c: '#8a94a8' }); }
      else if (e.k === 'hurt') { shake = Math.max(shake, e.hp ? 7 : 4); F.sparks(e.x, y, 12, e.hp ? TONE.ldk : TONE.shield, 170); if (!e.hp) F.dome(e.x, y, 32, 36); }
      else if (e.k === 'dead') { F.boom(e.x, y, 46, TONE.ldk); shake = 12; flash = 0.8; }
      else if (e.k === 'chest') { F.pillar(e.x, e.y, TONE.buff, 90, '^'); F.ring(e.x, e.y, 70, '#ffd34a', { squash: 0.5 }); shake = 6; }
      else if (e.k === 'fix') F.pillar(e.x, e.y, TONE.heal, 90);
      else if (e.k === 'plate') { F.ring(e.x, e.y, 46, '#ffd34a', { squash: 0.6 }); F.sparks(e.x, e.y, 12, TONE.kin, 120); }
      else if (e.k === 'wrong') { F.ring(e.x, e.y, 46, '#ff3a4a', { squash: 0.6 }); shake = 3; }
      else if (e.k === 'land') { F.ring(e.x, e.y, e.big ? 150 : 46, '#ff5ad0', { squash: 0.5, w: e.big ? 14 : 6 }); F.smoke(e.x, e.y, e.big ? 18 : 6, { r: e.big ? 30 : 8, v: e.big ? 60 : 22 }); if (e.big) shake = 12; }
      else if (e.k === 'mad') { F.boom(e.x, y - 60, 50, TONE.jam); F.ring(e.x, e.y, 260, '#ff4a6a', { squash: 0.6, w: 18 }); shake = 11; flash = 0.5; }
      else if (e.k === 'slam') { F.ring(e.x, e.y, 130, '#ffb03a', { squash: 0.5, w: 12 }); F.smoke(e.x, e.y, 14, { r: 24, v: 60 }); shake = 10; }
      else if (e.k === 'swap') { F.pillar(e.x, e.y, TONE.eng, 110); F.ring(e.x, e.y, 74, '#6fe6ff', { squash: 0.55, w: 9 }); F.smoke(e.x, e.y, 7, { c: '#8a94a8' }); ghosts.length = 0; shake = Math.max(shake, 5); }
      else if (e.k === 'role') num(e.x, y - 60, e.name, '#ffd34a', 1.4);
      else if (e.k === 'spell') { F.ring(e.x, e.y, 90, e.col, { squash: 0.55, w: 10 }); num(e.x, y - 54, e.name, e.col, 1.5); }
      else if (e.k === 'call') { F.ring(e.x, e.y, 120, '#ff5ad0', { squash: 0.55, w: 8 }); num(e.x, y - 70, 'BALA BANTUAN', '#ff8ad8', 1.2); }
      else if (e.k === 'tell') F.glow(e.x, y, 0, '#ff3a4a');
      else if (e.k === 'gel' || e.k === 'late') flash = 0.25;
      else if (e.k === 'won') { flash = 0.7; shake = 8; }
      else if (e.k === 'scene') { rooms.clear(); decals.clear(); fade = 1; }
      else if (e.k === 'room') { fade = 1; ghosts.length = 0; cx = NaN; }
    }
    S.ev.length = 0;
  }

  // what a door still leads to: [colour, word]. A side where everything is done gets no word and no arrow.
  function doorOf(r, d) {
    const seen = new Set([r.i]), todo = [r.doors[d]], first = S.rooms[r.doors[d]]; let left = false;
    while (todo.length) { const q = S.rooms[todo.pop()]; seen.add(q.i); if (!q.clear || (q.kind === 'bengkel' && !q.items[0].open)) left = true; for (const i of Object.values(q.doors)) if (!seen.has(i)) todo.push(i); }
    if (!left) return ['#5a6a7a', '']; if (first.i === S.goalAt) return ['#ff5ad0', 'BOS']; if (first.kind === 'bengkel') return ['#ffd34a', 'PETI + SERVIS']; if (first.kind === 'teka' && !first.clear) return ['#b8a4ff', 'TEKA-TEKI']; return ['#5bff9b', 'LANJUT'];
  }
  // the room is wider than the screen: a door that is out of sight is pointed at from the edge
  function guide(r) {
    if (S.locked() || S.over || S.o.mode !== 'misi') return;
    const plate = r.kind === 'bengkel' && !r.items[0].open && r.plates.find((p) => p.n === r.step); // the chest first, then the doors
    for (const d of plate ? ['p'] : Object.keys(r.doors)) {
      const [c, text] = plate ? ['#ffd34a', `NOMOR ${plate.n + 1}`] : doorOf(r, d); if (!text) continue; const X = (plate ? plate.x : d === 'w' ? 0 : d === 'e' ? RW : RW / 2) - cx, Y = (plate ? plate.y : d === 'n' ? 0 : d === 's' ? RH : RH / 2) - cy; if (X > 10 && X < VW - 10 && Y > 10 && Y < VH - 10) continue;
      const x = clamp(X, 34, VW - 34), y = clamp(Y, VH * 0.3, VH - 70), a = Math.atan2(Y - y, X - x) || (d === 'w' ? Math.PI : 0), z = Math.sin(T * 6) * 3; pg.save(); pg.translate(x + Math.cos(a) * z, y + Math.sin(a) * z); pg.rotate(a);
      for (const [q, k] of [[1.35, '#05070c'], [1, c]]) { pg.fillStyle = k; pg.beginPath(); pg.moveTo(15 * q, 0); pg.lineTo(-9 * q, -13 * q); pg.lineTo(-3 * q, 0); pg.lineTo(-9 * q, 13 * q); pg.fill(); } pg.restore();
      const w = text.length * 5.4; tag(clamp(x, w + 4, VW - w - 4), y - 22, text, c, 1.8);
    }
  }
  // glowing things on the floor, under everybody
  function floor(r, L) {
    for (const [x, y, R, a] of decals.get(r) || []) { pg.fillStyle = '#00000048'; pg.beginPath(); pg.ellipse(x, y, R * 0.8, R * 0.5, a, 0, TAU); pg.fill(); pg.beginPath(); pg.ellipse(x + 3, y - 2, R * 0.45, R * 0.3, a, 0, TAU); pg.fill(); }
    for (const v of r.vents) { box(pg, v.x - 24, v.y - 16, 48, 32, L.seam); box(pg, v.x - 24, v.y - 16, 48, 2, L.f[2]); for (let i = 0; i < 6; i++) box(pg, v.x - 20 + i * 7, v.y - 11, 4, 22, v.on || (v.warn && Math.floor(T * 12) & 1) ? '#ff8a2a' : '#07090d'); }
    for (const p of r.plates || []) { const lit = p.on, show = !r.items[0].open && p.n === r.step; if (!r.items[0].open) { pg.strokeStyle = lit ? '#ffd34a' : '#3a4450'; pg.lineWidth = lit ? 4 : 2; pg.beginPath(); pg.moveTo(p.x, p.y - 20); pg.lineTo(r.items[0].x + (p.n - 1) * 14, r.items[0].y + 2); pg.stroke(); } box(pg, p.x - 28, p.y - 20, 56, 40, L.seam); box(pg, p.x - 26, p.y - 19 + (p.stand ? 2 : 0), 52, 35, lit ? '#e2ad2b' : show ? '#fff2b0' : L.f[2]); box(pg, p.x - 20, p.y - 14 + (p.stand ? 2 : 0), 40, 25, lit ? '#ffd36b' : show ? '#ffffff' : L.f[1]); if (lit || show) F.lit(() => F.glow(p.x, p.y, 62, '#ffd34a', lit ? 0.45 : 0.6 + Math.sin(T * 6) * 0.3)); tag(p.x, p.y + 7, lit ? 'OK' : p.n + 1, lit || show ? '#3a2606' : '#a3b2bf', 2.4, lit || show ? '#fff2b0' : '#05070c'); if (show) { const z = Math.sin(T * 7) * 4, y = p.y - 40 + z; pg.fillStyle = '#05070c'; pg.beginPath(); pg.moveTo(p.x - 17, y - 16); pg.lineTo(p.x + 17, y - 16); pg.lineTo(p.x, y + 9); pg.fill(); pg.fillStyle = '#ffd34a'; pg.beginPath(); pg.moveTo(p.x - 12, y - 13); pg.lineTo(p.x + 12, y - 13); pg.lineTo(p.x, y + 4); pg.fill(); } }
    const lock = S.locked(), p = 0.6 + Math.sin(T * 4) * 0.3;
    for (const d in r.doors) {
      const [c, text] = lock ? ['#ff3a4a', ''] : doorOf(r, d), done = !lock && !text, X = d === 'w' ? 0 : d === 'e' ? RW : RW / 2, Y = d === 'n' ? 0 : d === 's' ? RH : RH / 2, side = d === 'w' || d === 'e';
      F.lit(() => { F.glow(X, Y, done ? 40 : 74, c, done ? 0.12 : 0.35 * p + 0.12); if (done) return; pg.globalAlpha = lock ? 0.85 : 0.75 * p; pg.fillStyle = c; if (lock) { for (let i = -3; i <= 3; i++) if (side) pg.fillRect(X - 2, Y + i * 14 - 5, 4, 10); else pg.fillRect(X + i * 14 - 5, Y - 2, 10, 4); } else for (let i = 0; i < 3; i++) { const o = ((T * 1.6 + i / 3) % 1) * 30 - 8, sx = d === 'w' ? -1 : 1, sy = d === 'n' ? -1 : 1; pg.globalAlpha = p * (1 - i * 0.2); for (let q = 0; q < 9; q++) if (side) { pg.fillRect(X + sx * (o - q - 14), Y + q * 2, 4, 2); pg.fillRect(X + sx * (o - q - 14), Y - q * 2, 4, 2); } else { pg.fillRect(X + q * 2, Y + sy * (o - q - 14), 2, 4); pg.fillRect(X - q * 2, Y + sy * (o - q - 14), 2, 4); } } });
      if (text) tag(d === 'w' ? 62 : d === 'e' ? RW - 62 : RW / 2, d === 'n' ? 46 : d === 's' ? RH - 34 : RH / 2 - 46, text, c, 2);
    }
    for (const s of r.shots) if (s.lob) { const q = s.t / s.d, c = s.foe ? '#ff3a6a' : '#ffd34a'; pg.strokeStyle = c; pg.lineWidth = 2; pg.globalAlpha = 0.9; pg.beginPath(); pg.ellipse(s.X, s.Y, s.area, s.area * 0.7, 0, 0, TAU); pg.stroke(); pg.globalAlpha = 0.28; pg.fillStyle = c; pg.beginPath(); pg.ellipse(s.X, s.Y, s.area * q, s.area * 0.7 * q, 0, 0, TAU); pg.fill(); pg.globalAlpha = 1; }
    for (const f of r.foes) { // warnings before an attack lands
      if (f.spawn > 0) { const q = clamp(1 - f.spawn / 1.2, 0, 1), R = f.r * 1.5; pg.strokeStyle = '#ff5ad0'; pg.lineWidth = 2; pg.globalAlpha = 0.9; pg.beginPath(); pg.ellipse(f.x, f.y, R, R * 0.6, 0, 0, TAU * q); pg.stroke(); pg.globalAlpha = 1; F.lit(() => F.glow(f.x, f.y, R * 1.6, '#ff5ad0', 0.3 + q * 0.4, 0.6)); }
      if (f.act && f.k === 'sniper') { const c = Math.cos(f.act.a), q = Math.sin(f.act.a), hot = f.act.t < 0.28; pg.strokeStyle = '#ff2a3a'; pg.globalAlpha = hot ? 0.95 : 0.45; pg.lineWidth = hot ? 3 : 1; pg.beginPath(); pg.moveTo(f.x + c * 20, f.y - LIFT + q * 14); pg.lineTo(f.x + c * 900, f.y - LIFT + q * 900); pg.stroke(); pg.globalAlpha = 1; }
      if (f.act && !f.act.go && (f.k === 'brute' || f.k === 'jet')) { const a = Math.atan2(S.P.y - f.y, S.P.x - f.x); pg.save(); pg.translate(f.x, f.y); pg.rotate(a); pg.globalAlpha = 0.28; pg.fillStyle = '#ff3a4a'; pg.fillRect(0, -f.r * 0.8, 250, f.r * 1.6); pg.restore(); pg.globalAlpha = 1; }
      if (f.boss && f.act?.k === 'laser') { const c = Math.cos(f.act.a), q = Math.sin(f.act.a), on = f.act.t > f.act.w; if (!on) { pg.strokeStyle = '#ff2a3a'; pg.globalAlpha = 0.4 + f.act.t * 0.4; pg.lineWidth = 3; pg.beginPath(); pg.moveTo(f.x, f.y - LIFT); pg.lineTo(f.x + c * 900, f.y - LIFT + q * 900); pg.stroke(); pg.globalAlpha = 1; } }
      if (f.boss && f.act?.k === 'gempa' && f.act.t < f.act.w) { pg.strokeStyle = '#ff9a2a'; pg.lineWidth = 4; pg.globalAlpha = 0.8; pg.beginPath(); pg.ellipse(f.x, f.y, f.r + 60 * f.act.t, (f.r + 60 * f.act.t) * 0.7, 0, 0, TAU); pg.stroke(); pg.globalAlpha = 1; }
      if (f.mark > 0) { pg.strokeStyle = '#ff3a4a'; pg.lineWidth = 2; pg.beginPath(); pg.ellipse(f.x, f.y, f.r * 1.5, f.r * 0.8, 0, T * 3, T * 3 + 4.6); pg.stroke(); }
      if (f.boss && f.act?.k === 'charge' && f.act.t < f.act.w) { pg.save(); pg.translate(f.x, f.y); pg.rotate(f.act.a); pg.globalAlpha = 0.18 + f.act.t * 0.35; pg.fillStyle = '#ff3a4a'; pg.fillRect(0, -f.r, 440, f.r * 2); pg.restore(); pg.globalAlpha = 1; }
    }
    for (const q of r.fire) { const a = Math.min(1, q.t);
      if (q.look === 'es') { pg.globalAlpha = 0.5 * a; pg.fillStyle = '#9fe4ff'; pg.beginPath(); pg.ellipse(q.x, q.y, q.r, q.r * 0.68, 0, 0, TAU); pg.fill(); pg.globalAlpha = a; for (let i = 0; i < 9; i++) { const w = i * 2.4 + q.x, R = q.r * (0.25 + (i % 4) * 0.2), X = q.x + Math.cos(w) * R, Y = q.y + Math.sin(w) * R * 0.68, h = 6 + i % 3 * 5; pg.fillStyle = '#e8fbff'; pg.beginPath(); pg.moveTo(X - 4, Y); pg.lineTo(X, Y - h); pg.lineTo(X + 4, Y); pg.fill(); } pg.globalAlpha = 1; }
      else if (q.look === 'ranjau') { const on = q.all - q.t > 0.4; box(pg, q.x - 9, q.y - 6, 18, 11, '#05070c'); box(pg, q.x - 8, q.y - 5, 16, 8, '#6b7787'); box(pg, q.x - 8, q.y - 5, 16, 2, '#c4ced9'); if (on && Math.floor(T * 5) & 1) { box(pg, q.x - 2, q.y - 4, 5, 4, '#ff3a4a'); F.lit(() => F.glow(q.x, q.y - 3, 20, '#ff3a4a', 0.8)); } }
      else if (q.look === 'menara') { /* stands up, drawn with the machines */ }
      else if (q.look === 'lubang') { const R = q.r * (0.9 + Math.sin(T * 9) * 0.04); pg.globalAlpha = 0.85; pg.fillStyle = '#0a0214'; pg.beginPath(); pg.ellipse(q.x, q.y, R * 0.42, R * 0.3, 0, 0, TAU); pg.fill(); pg.globalAlpha = 1; F.lit(() => { F.glow(q.x, q.y, R, '#7a2aff', 0.6, 0.7); pg.lineWidth = 3; for (let i = 0; i < 5; i++) { const p = 1 - ((T * 0.9 + i / 5) % 1); pg.globalAlpha = 1 - p * 0.7; pg.strokeStyle = i & 1 ? '#ff6bd6' : '#c9a0ff'; pg.beginPath(); pg.ellipse(q.x, q.y, R * p, R * p * 0.7, 0, T * 6 + i, T * 6 + i + 3.6); pg.stroke(); } }); }
      else if (q.look === 'satelit') { pg.globalAlpha = 0.7; pg.fillStyle = '#1a0a06'; pg.beginPath(); pg.ellipse(q.x, q.y, q.r * 0.7, q.r * 0.45, 0, 0, TAU); pg.fill(); pg.globalAlpha = 1; }
      else if (q.look === 'plasma') { pg.globalAlpha = 0.5 * a; pg.fillStyle = '#1f6dff'; pg.beginPath(); pg.ellipse(q.x, q.y, q.r, q.r * 0.62, 0, 0, TAU); pg.fill(); pg.globalAlpha = 1; F.lit(() => { F.glow(q.x, q.y, q.r * 1.2, '#2a8aff', 0.6 * a, 0.62); pg.globalAlpha = a; pg.strokeStyle = '#7fe6ff'; pg.lineWidth = 2; const w = (T * 1.2 + q.x) % 1; pg.beginPath(); pg.ellipse(q.x, q.y, q.r * w, q.r * 0.62 * w, 0, 0, TAU); pg.stroke(); }); }
      else F.lit(() => { F.glow(q.x, q.y - 3, q.r * 1.1 + Math.sin(T * 20 + q.x) * 3, '#ff6a1a', 0.8 * a, 0.8); F.glow(q.x + Math.sin(T * 9 + q.y) * q.r * 0.3, q.y - 9, 9, '#ffe08a', a); });
    }
  }
  function heart(r, L) { // a Gerhana reactor burns behind the last fight
    const b = 0.5 + Math.sin(T * 3) * 0.5, R = 38 + b * 3, x = r.doors.n != null ? RW * 0.27 : RW / 2, y = -40, dead = S.over === 'menang', c = dead ? '#39424c' : L.vein;
    if (!dead) F.lit(() => F.glow(x, y, 150 + b * 30, c, 0.35 + b * 0.2)); for (const [q, k] of [[R + 13, '#05070c'], [R + 10, L.face], [R + 4, '#05070c'], [R, c], [R * 0.72, dead ? '#2a3138' : L.f[0]], [R * 0.45, c], [R * 0.2, dead ? '#5a6670' : '#ffffff']]) { pg.fillStyle = k; pg.beginPath(); pg.arc(x, y, q, 0, TAU); pg.fill(); }
    pg.fillStyle = '#c4ced9'; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; pg.fillRect(Math.round(x + Math.cos(a) * (R + 7)) - 3, Math.round(y + Math.sin(a) * (R + 7)) - 3, 6, 6); } if (!dead) { pg.strokeStyle = '#ffffff'; pg.lineWidth = 3; for (let i = 0; i < 3; i++) { pg.beginPath(); pg.arc(x, y, R * 0.86, T * 2 + i * 2.1, T * 2 + i * 2.1 + 0.8); pg.stroke(); } }
  }
  const shadow = (x, y, w) => { pg.fillStyle = 'rgba(0,0,0,.4)'; pg.beginPath(); pg.ellipse(x, y + 1, w, w * 0.32, 0, 0, TAU); pg.fill(); };
  // words are painted once and kept as small pictures: drawing text is slow on weak phones
  const words = new Map(), word = (id, make) => { let p = words.get(id); if (!p) { p = make(); if (words.size > 200) words.delete(words.keys().next().value); if (document.fonts.check('8px Tiny5')) words.set(id, p); } return p; };
  const tag = (x, y, s, c, z = 1, edge = '#05070c') => {
    const p = word(`${s}|${c}|${z}|${edge}`, () => {
      const f = `${8 * z}px Tiny5, monospace`; pg.font = f; const q = mk(Math.ceil(pg.measureText(s).width / 2) * 2 + 8, Math.ceil(11 * z) + 6), g = q.getContext('2d'), X = q.width / 2, Y = Math.ceil(8 * z) + 3;
      g.font = f; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = edge; g.strokeText(s, X, Y); g.fillStyle = c; g.fillText(s, X, Y); return q;
    });
    pg.drawImage(p, Math.round(x) - p.width / 2, Math.round(y) - Math.ceil(8 * z) - 3);
  };

  const AIR = new Set(['drone', 'jet', 'heli']), rise = (f) => (AIR.has(f.k) ? 26 + Math.sin(f.t * 3) * 3 : 0), topOf = (f) => (f.ev ? 150 : foeTop(f.k));
  // every enemy carries its tier and level: that is what decides how hard it hits and how long it lasts
  function plate(f, x, Y, w) {
    Y = Math.round(Y);
    const p = word(`${f.rank.g}|${f.rank.lv}`, () => {
      const n = TIERS[f.rank.g], lv = `LV ${f.rank.lv}`, F1 = '10px Tiny5, monospace'; pg.font = F1; const a = Math.ceil(pg.measureText(n).width) + 6, b = Math.ceil(pg.measureText(lv).width) + 6, q = mk(a + b + 2, 12), g = q.getContext('2d');
      box(g, 0, 0, a + b + 2, 12, '#05070ce0'); box(g, 1, 1, a, 10, TIER_COL[f.rank.g]); g.font = F1; g.textAlign = 'center'; g.fillStyle = '#0a0c12'; g.fillText(n, 1 + a / 2, 9); g.fillStyle = '#ffffff'; g.fillText(lv, 1 + a + b / 2, 9); return q;
    });
    pg.drawImage(p, Math.round(x - p.width / 2), Y - 11);
    if (w) { box(pg, x - w / 2 - 1, Y + 1, w + 2, 5, '#05070c'); box(pg, x - w / 2, Y + 2, w * Math.max(0, f.hp / f.max), 3, '#ff4a5a'); }
  }
  function foe(f, L) {
    if (f.spawn > 0) return; const fly = rise(f), x = Math.round(f.x), y = Math.round(f.y), top = topOf(f), soft = f.boss || S.P.arm.rate < 0.15 ? 0.35 : 1, biome = S.rooms[S.at].look;
    if (f.ev) { shadow(x, y, 60); drawEvent(pg, f.ev, x, y - 4, { k: 1.55, t: f.t, dir: f.dir, hit: f.flash * 0.35, recoil: f.recoil, swing: f.swing }); } else drawFoe(pg, { ...pose(f.k, f.st, f.t, f.recoil), dir: f.dir, flash: f.flash * soft }, f.k, biome, x, y - Math.round(fly), y); A.status(f, x, y - fly, top);
    if (f.act && !f.boss) tag(x, y - fly - top - 21, '!', '#ff5a5a', 2); plate(f, x, y - fly - top - 7, f.k === 'boss' ? 0 : f.big || f.boss ? 44 : 28);
    if (f.boss && f.stun > 0) { tag(x, y - top - 24, 'TERBUKA! HAJAR!', '#ffd34a', 1.8); F.lit(() => F.glow(x, y - 60, 90, '#ffd34a', 0.4 + Math.sin(T * 12) * 0.2)); }
    if (f.mad) F.lit(() => F.glow(x, y - 70, 100, '#ff2a4a', 0.25 + Math.sin(T * 8) * 0.1));
  }
  function tower(q) { const x = Math.round(q.x), y = Math.round(q.y), a = q.a || 0; shadow(x, y, 16); for (const s of [-1, 1]) { box(pg, x + s * 9 - 3, y - 12, 6, 13, '#0a0c12'); box(pg, x + s * 9 - 2, y - 11, 4, 11, '#5a6880'); } box(pg, x - 11, y - 25, 22, 15, '#0a0c12'); box(pg, x - 10, y - 24, 20, 13, '#8b9bb0'); box(pg, x - 10, y - 24, 20, 3, '#dfe8f0'); box(pg, x - 6, y - 19, 12, 3, '#45e3ff'); pg.save(); pg.translate(x, y - 22); pg.rotate(a); box(pg, 2, -4, 23, 8, '#0a0c12'); box(pg, 3, -3, 21, 2, '#c4ced9'); box(pg, 3, 1, 21, 2, '#c4ced9'); pg.restore(); }
  function hero(P) {
    const by = P.u.by, grade = P.u.grade, SC = SCS[P.i], x = Math.round(P.x), y = Math.round(P.y), up = (P.fly ? 13 + Math.sin(T * 3) * 2 : 0) + A.hop(P), melee = P.arm.melee; if (S.over === 'kalah') return;
    if ((P.dash > 0 || P.rush) && (!ghosts.length || ghosts.at(-1).t > 0.035)) ghosts.push({ x, y, dir: P.dir, t: 0 });
    for (const g of ghosts) { pg.globalAlpha = 0.4 * (1 - g.t / 0.25); drawMecha2D(pg, by, { x: g.x, y: g.y - up, scale: SC, flip: g.dir < 0, t: T, aura: false, shadow: false }); } pg.globalAlpha = 1;
    shadow(x, y, 26); pg.strokeStyle = '#45e3ff'; pg.globalAlpha = 0.55; pg.lineWidth = 1; pg.beginPath(); pg.ellipse(x, y + 1, 30, 11, 0, 0, TAU); pg.stroke(); pg.globalAlpha = 1;
    if (!hemat()) F.lit(() => F.glow(x, y - 20, 120, '#9fd8ff', 0.16));
    drawMecha2D(pg, by, { x, y: y - up + (P.walk && !P.fly ? Math.round(Math.abs(Math.sin(T * 11)) * -2) : 0), scale: SC, flip: P.dir < 0, t: T, state: P.walk ? 'walk' : 'idle', grade, aura: true, minimalAura: true, shadow: false, recoil: melee ? 0 : P.recoil, swing: melee ? P.swing : 0, hitFlash: P.flash });
    if (P.inv > 0 && P.dash <= 0 && !P.flash && !P.ult && !P.rush && !(P.bar > 0)) { pg.strokeStyle = '#9ff0ff'; pg.globalAlpha = 0.5; pg.lineWidth = 2; pg.beginPath(); pg.ellipse(x, y - 26 - up, 30, 36, 0, 0, TAU); pg.stroke(); pg.globalAlpha = 1; } A.aura(P, up);
    { const q = clamp(P.hp / P.max, 0, 1), w = 50, low = q < 0.3; box(pg, x - w / 2 - 2, y + 11, w + 4, 9, '#05070c'); box(pg, x - w / 2, y + 13, w * q, 5, low ? (Math.sin(T * 12) > 0 ? '#ffffff' : '#ff3a4a') : q < 0.6 ? '#ffc23a' : '#3fd873'); }
  }
  function shot(s) {
    if (s.lob) return A.lob(s);
    if (!s.foe) return A.bullet(s); const y = s.y - LIFT; if (s.look === 'rudal') return A.bullet({ ...s, look: 'rocket', tone: 'jam', tr: (s.tr ||= []) }); if (s.fast) F.lit(() => { pg.strokeStyle = '#ff4a6a'; pg.lineWidth = 5; pg.beginPath(); pg.moveTo(s.x, y); pg.lineTo(s.x - Math.cos(s.a) * 70, y - Math.sin(s.a) * 70); pg.stroke(); });
    box(pg, s.x - s.r + 1, y - s.r + 1, s.r * 2 - 2, s.r * 2 - 2, '#3a0830'); F.lit(() => { F.glow(s.x, y, s.r * 2.8, '#ff2ab0', 1); F.glow(s.x, y, s.r * 1.1, '#ffffff', 1); });
  }
  function barrel(b) { const x = Math.round(b.x), y = Math.round(b.y); if (b.dead) return; shadow(x, y, 14); box(pg, x - 12, y - 31, 24, 32, '#0a0c12'); box(pg, x - 11, y - 30, 22, 30, '#c9402e'); box(pg, x - 11, y - 30, 6, 30, '#ff8a5a'); box(pg, x + 6, y - 30, 5, 30, '#7c1f1c'); box(pg, x - 11, y - 21, 22, 3, '#4a1210'); box(pg, x - 11, y - 8, 22, 3, '#4a1210'); box(pg, x - 5, y - 18, 10, 9, '#ffd34a'); box(pg, x - 1, y - 16, 2, 4, '#1a1206'); box(pg, x - 1, y - 11, 2, 1, '#1a1206'); box(pg, x - 9, y - 33, 18, 4, '#e8705a'); }
  function item(it) {
    const x = Math.round(it.x), y = Math.round(it.y);
    if (it.k === 'chest') { shadow(x, y, 34); if (it.open) F.lit(() => F.glow(x, y - 30, 80, '#ffd34a', 0.5 + Math.sin(T * 4) * 0.1)); box(pg, x - 31, y - 35, 62, 36, '#0a0c12'); box(pg, x - 30, y - 22, 60, 22, '#7a4a1c'); box(pg, x - 30, y - 22, 60, 3, '#c08a32'); box(pg, x - 30, y - (it.open ? 40 : 34), 60, it.open ? 10 : 13, '#a4682a'); box(pg, x - 30, y - (it.open ? 40 : 34), 60, 3, '#ffd36b'); for (const q of [-24, 18]) box(pg, x + q, y - 34, 6, 34, '#e2ad2b'); if (it.open) box(pg, x - 27, y - 30, 54, 8, '#fff2b0'); else { box(pg, x - 6, y - 26, 12, 12, '#0a0c12'); box(pg, x - 4, y - 24, 8, 8, '#ff3a4a'); } const R = S.rooms[S.at]; if (!it.open) for (let i = 0; i < 3; i++) { box(pg, x - 21 + i * 15, y - 49, 12, 9, '#05070c'); box(pg, x - 19 + i * 15, y - 47, 8, 5, i < R.step ? '#ffd34a' : '#4a3a2a'); } tag(x, y - 58, it.open ? 'KEBUKA' : `PETI KEKUNCI ${R.step}/3`, it.open ? '#5bff9b' : '#ffd34a', 1.7); } else if (it.k === 'fix') { shadow(x, y, 32); box(pg, x - 27, y - 57, 54, 58, '#0a0c12'); box(pg, x - 26, y - 56, 52, 56, '#4a5a6c'); box(pg, x - 26, y - 56, 52, 3, '#9fb4c8'); box(pg, x - 20, y - 48, 40, 26, '#0c1a14'); const c = it.used ? '#3a4a42' : '#5bff9b'; box(pg, x - 4, y - 45, 8, 20, c); box(pg, x - 10, y - 39, 20, 8, c); box(pg, x - 20, y - 14, 40, 6, '#26323e'); if (!it.used) { F.lit(() => F.glow(x, y - 34, 60, '#5bff9b', 0.4 + Math.sin(T * 5) * 0.15)); tag(x, y - 64, 'SERVIS: HP PENUH', '#5bff9b', 1.7); } }
  }

  const teka = createTekaView({ pg, F, box, tag }); size(); S.rooms.forEach(art);
  return {
    size, get k() { return k; }, get hold() { return stop > 0; },
    // mouse on the canvas -> angle from the machine
    aimAt(mx, my) { const P = S.P; return Math.atan2(my / k + cy - (P.y - LIFT), mx / k + cx - P.x); },
    frame(dt) {
      const low = hemat(); size(); A.tick(T); events(); T += dt; stop -= dt; shake = low ? 0 : Math.max(0, shake - dt * 26); fade = Math.max(0, fade - dt * 3.4); flash = Math.max(0, flash - dt * 2.6); const r = S.rooms[S.at], P = S.P, L = lookOf(r), B = art(r);
      const big = r.foes.find((f) => f.k === 'boss'), pad = touch() ? 70 : 0, look = 0.12, tx = P.x + (big ? clamp((big.x - P.x) * 0.45, -VW * 0.28, VW * 0.28) : P.lock ? (P.lock.x - P.x) * look : Math.cos(P.aim) * 24) - VW / 2, ty = P.y - 20 + (big ? clamp((big.y - 60 - P.y) * 0.5, -VH * 0.27, VH * 0.27) : P.lock ? (P.lock.y - P.y) * look : Math.sin(P.aim) * 16) - VH / 2, lim = (v, a, b) => (b < a ? (a + b) / 2 : clamp(v, a, b)), X = lim(tx, -M - pad, RW + M + pad - VW), Y = lim(ty, -TOP, RH + M + pad * 0.6 - VH);
      if (Number.isNaN(cx)) { cx = X; cy = Y; } const e = 1 - Math.exp(-dt * 7); cx += (X - cx) * e; cy += (Y - cy) * e; const sx = Math.round(-cx + (Math.random() - 0.5) * shake), sy = Math.round(-cy + (Math.random() - 0.5) * shake);
      pg.setTransform(1, 0, 0, 1, 0, 0); pg.imageSmoothingEnabled = false; pg.globalAlpha = 1; pg.fillStyle = L.top; pg.fillRect(0, 0, VW, VH); pg.translate(sx, sy); pg.drawImage(B.bg, -M, -TOP);
      if (!low) for (let i = 0; i < 7; i++) F.lit(() => F.glow(20 + i * 140, -30, 70 + Math.sin(T * 2 + i) * 8, i & 1 ? L.lamp : L.vein, 0.28)); if (!low) F.lit(() => F.glow(RW / 2, RH / 2, 210, L.vein, 0.13 + Math.sin(T * 1.8) * 0.05, 0.75));
      if (r.kind === 'jantung') heart(r, L); floor(r, L); for (const w of r.pulse) F.lit(() => { pg.globalAlpha = 0.9; pg.strokeStyle = '#ff8a2a'; pg.lineWidth = 9; pg.beginPath(); pg.ellipse(w.x, w.y, w.R, w.R, 0, 0, TAU); pg.stroke(); pg.strokeStyle = '#fff0c0'; pg.lineWidth = 3; pg.stroke(); }); if (r.q) teka.floor(r.q, T);
      const list = [{ y: P.y, d: () => hero(P) }, ...r.foes.map((f) => ({ y: f.y, d: () => foe(f, L) })), ...r.fire.filter((q) => q.look === 'menara').map((q) => ({ y: q.y, d: () => tower(q) })), ...r.bar.map((b) => ({ y: b.y, d: () => barrel(b) })), ...r.items.map((b) => ({ y: b.y, d: () => item(b) })), ...(r.q ? teka.items(r.q) : []), ...r.walls.map(([x, y, , h], i) => ({ y: y + h, d: () => pg.drawImage(B.blocks[i], x - 3, y - BLOCK) }))].sort((a, b) => a.y - b.y); for (const o of list) o.d();
      for (const v of r.vents) if (v.on) { F.lit(() => { for (let i = 0; i < 6; i++) { const q = (T * 2.4 + i / 6) % 1; F.glow(v.x + Math.sin(i * 5 + T * 9) * 13, v.y - q * 62, 26 * (1 - q * 0.6), q < 0.35 ? '#ffd34a' : '#ff5a1a', 1 - q); } }); }
      if (r.q) teka.light(r.q); for (const s of r.shots) shot(s);
      for (const q of r.fire) if (q.look === 'satelit') F.lit(() => { const w = q.r * 0.7; for (const [k, c, a] of [[1, '#ff6a1a', 0.35], [0.6, '#ffd34a', 0.55], [0.25, '#ffffff', 0.9]]) { pg.globalAlpha = a; pg.fillStyle = c; pg.fillRect(q.x - w * k, -TOP - 60, w * 2 * k, q.y + TOP + 60); } F.glow(q.x, q.y, q.r * 1.5, '#ffb03a', 1, 0.6); });
      for (const f of r.foes) if (f.boss && f.act?.k === 'laser' && f.act.t > f.act.w) { pg.save(); pg.translate(f.x, f.y - LIFT); pg.rotate(f.act.a); F.lit(() => { const w = 12 + Math.sin(T * 40) * 2; for (const [k, c, a] of [[2, '#ff1a5a', 0.4], [1.1, '#ff5ad0', 0.8], [0.45, '#ffffff', 1]]) { pg.globalAlpha = a; pg.fillStyle = c; pg.fillRect(20, -w * k, 1000, w * 2 * k); } F.glow(22, 0, 60, '#ff5ad0', 1); }); pg.restore(); } if (P.lock && !P.lock.dead) { const f = P.lock, y = f.y - LIFT - (rise(f) ? 8 : 0), R = f.r + 9 + Math.sin(T * 7) * 2; pg.strokeStyle = '#ffd34a'; pg.lineWidth = 2; for (let i = 0; i < 4; i++) { pg.beginPath(); pg.arc(f.x, y, R, i * TAU / 4 + 0.5 + T, i * TAU / 4 + 1.1 + T); pg.stroke(); } }
      for (let i = ghosts.length - 1; i >= 0; i--) if ((ghosts[i].t += dt) > 0.25) ghosts.splice(i, 1); A.bits(dt); F.draw(T, dt);
      for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; if ((n.t += dt) > 0.7) { nums.splice(i, 1); continue; } pg.globalAlpha = Math.min(1, (0.7 - n.t) * 4); tag(Math.round(n.x), Math.round(n.y - 26 * (1 - (1 - n.t / 0.7) ** 3)), n.n, n.c, n.big); } pg.globalAlpha = 1;
      pg.setTransform(1, 0, 0, 1, 0, 0); if (!low) pg.drawImage(vig[0], 0, 0);
      if (P.hp < P.max * 0.3 && !S.over) { pg.globalAlpha = 0.5 + Math.sin(T * 6) * 0.2; pg.drawImage(vig[1], 0, 0); pg.globalAlpha = 1; } guide(r); if (flash > 0) { pg.globalAlpha = flash * 0.6; pg.fillStyle = '#ffffff'; pg.fillRect(0, 0, VW, VH); } if (fade > 0) { pg.globalAlpha = fade; pg.fillStyle = '#05070c'; pg.fillRect(0, 0, VW, VH); } pg.globalAlpha = 1;
    },
  };
}
