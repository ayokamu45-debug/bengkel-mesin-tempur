// OPERASI: the rules, no drawing (runs in node too). One machine of the squad is in the field, the others wait and can be swapped in at any time.
// Rooms are seen from above at a tilt. Attacks and skills come only from the machine's own gacha parts (parts.js), spells from the player's deck.
// Positions are floor positions in px; everything that happens for the eye or ear goes into S.ev.
import { ARM, LEFT, TURRET, MODUL, CHIP, ROLE, partOf } from './parts.js?v=3';
import { makeTeka, stepTeka, solids } from './teka.js?v=3';
import { rankOf, rankPower, TIERS } from './rank.js?v=6';
export const RW = 880, RH = 500, DOOR = 52, LIFT = 24; // room size, half a door, height bullets fly above the floor
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a, b, k) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -k, k);

export const CLASS = {
  MECHA: { hp: 110, spd: 205, dash: 560, ult: 'BADAI PEDANG', info: 'Seimbang. Dash-nya nembus peluru.' },
  LANDSHIP: { hp: 165, spd: 158, dash: 470, ult: 'HUJAN MERIAM', info: 'Lambat, tapi paling susah mati.' },
  HOVERCRAFT: { hp: 95, spd: 245, dash: 700, ult: 'GELOMBANG KEJUT', info: 'Paling ngebut. Dash ninggalin api.' },
  AIRCRAFT: { hp: 80, spd: 235, dash: 640, fly: 1, ult: 'BOM KARPET', info: 'Terbang ngelewatin tembok dan jebakan.' },
  WARSHIP: { hp: 140, spd: 168, dash: 480, ult: 'LASER UTAMA', info: 'Ultinya laser yang nembus seruangan.' },
  SUBMARINE: { hp: 115, spd: 196, dash: 620, ult: 'TORPEDO SETAN', info: 'Ultinya 8 torpedo yang ngejar musuh sampai kena.' },
  CARRIER: { hp: 130, spd: 172, dash: 480, ult: 'SKUADRON', info: 'Ultinya ngelepas 5 drone pemburu.' },
};
// numbers for an enemy of power 100. want = distance it likes, wind = warning before the attack, cd = pause between attacks, see = needs a clear line, big = hard to push, cost = room it takes in a wave
export const FOE = {
  drone: { hp: 62, r: 15, spd: 125, fly: 1, dmg: 11, want: 200, wind: 0.42, cd: [1.8, 2.8], see: 1, cost: 1 },
  trooper: { hp: 135, r: 17, spd: 92, dmg: 12, want: 210, wind: 0.42, cd: [1.4, 2.3], see: 1, cost: 1 },
  hover: { hp: 100, r: 20, spd: 170, dmg: 9, want: 170, wind: 0.35, cd: [1.6, 2.4], see: 1, cost: 1 },
  jet: { hp: 80, r: 18, spd: 190, fly: 1, dmg: 17, want: 280, wind: 0.6, cd: [2, 3], cost: 1.3 },
  sniper: { hp: 90, r: 17, spd: 72, dmg: 30, want: 380, wind: 1.05, cd: [1.8, 2.8], see: 1, cost: 1.3 },
  heli: { hp: 160, r: 20, spd: 92, fly: 1, dmg: 15, want: 250, wind: 0.5, cd: [2.2, 3.2], cost: 1.6 },
  brute: { hp: 290, r: 26, spd: 84, dmg: 28, want: 70, wind: 0.6, cd: [1.4, 2.2], see: 1, big: 1, cost: 2 },
  arty: { hp: 160, r: 27, spd: 42, dmg: 22, want: 400, wind: 0.7, cd: [2.4, 3.4], cost: 1.6 },
  gunboat: { hp: 230, r: 28, spd: 64, dmg: 11, want: 240, wind: 0.5, cd: [1.8, 2.6], see: 1, big: 1, cost: 1.9 },
  tank: { hp: 380, r: 30, spd: 48, dmg: 28, want: 260, wind: 0.6, cd: [2, 3], big: 1, cost: 2.4 },
  frigate: { hp: 430, r: 36, spd: 42, dmg: 14, want: 280, wind: 0.7, cd: [2.2, 3.2], big: 1, cost: 2.8 },
  cmdr: { hp: 620, r: 27, spd: 78, dmg: 13, want: 260, wind: 0.5, cd: [1.5, 2.3], big: 1, up: 1 },
  gen: { hp: 760, r: 34, spd: 0, dmg: 13, want: 0, wind: 0.6, cd: [2.2, 3], big: 1, still: 1, up: 1 },
  mini: { hp: 1300, r: 36, spd: 62, dmg: 14, boss: 1, up: 1 },
  boss: { hp: 2900, r: 46, spd: 66, dmg: 15, boss: 1, up: 1 },
};
// what a big enemy can do. Every front has another mix, so no two chapters end with the same fight. `charge` is in all of them: luring it into a pillar opens it up.
// how hard the enemies are next to a machine of the same tier and level
export const TOUGH = { hp: 2, dmg: 3 };
export const MOVES = [['ring', 'rain', 'charge', 'fan'], ['spiral', 'charge', 'summon', 'fan'], ['laser', 'ring', 'charge', 'summon'], ['gempa', 'fan', 'rain', 'charge'], ['spiral', 'gempa', 'summon', 'charge'], ['laser', 'rain', 'charge', 'spiral'], ['laser', 'gempa', 'ring', 'charge']];
const DIRS = { e: [1, 0], w: [-1, 0], n: [0, -1], s: [0, 1] }, BACK = { e: 'w', w: 'e', n: 's', s: 'n' };
const LAYOUT = [
  [[190, 120, 62, 54], [628, 120, 62, 54], [190, 330, 62, 54], [628, 330, 62, 54]], [[250, 110, 44, 120], [586, 270, 44, 120], [410, 228, 60, 48]], [[340, 200, 200, 44], [150, 340, 90, 44], [640, 110, 90, 44]],
  [[200, 90, 120, 40], [560, 90, 120, 40], [200, 370, 120, 40], [560, 370, 120, 40]], [[300, 100, 40, 130], [540, 270, 40, 130]], [[210, 220, 110, 44], [560, 220, 110, 44], [408, 90, 64, 44], [408, 366, 64, 44]],
], PILLARS = [[150, 100, 54, 48], [676, 100, 54, 48], [150, 350, 54, 48], [676, 350, 54, 48]];

// team = [{ uid, kelas, role, arm, left, turret, modul (keys from partOf), pow (rarity of each part against the machine's average), power }]
// o = { mode: 'misi' | 'inf' | 'raid', biome, power (one enemy at the normal strength), plan: [{ kind, waves, goal, t }], set (MOVES), next(n) (infinite: waves), raid: { hp, scale, time, foes, ev }, spells: [{ key, lv, all }], syn, lead,
//   floor (EXPEDITION: one machine goes down floor after floor), carry (what S.carry() gave on the floor above), gift (power-ups to pick at the start) }
export function createRun(team, o, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)], rr = (a, b) => a + rnd() * (b - a);
  const S = { t: 0, ev: [], over: null, kills: 0, rooms: null, at: 0, pick: null, chips: [], o, me: 0, swapCd: 0, wave: 0, score: 0, dealtAll: 0, dealt: {}, lost: 0, hack: 0, goalAt: -1, clock: null, spells: (o.spells || []).map((s) => ({ ...s, cd: 0 })) };
  const syn = { def: 0, crit: 0, steal: 0, area: 0, dmg: 0, regen: 0, slow: 0, od: 0, ...o.syn }, env = o.power / 100;
  let tasks = [], power = 1, P; // power: rarity of the part that is acting now; P: the machine in the field
  function machine(u, i) {
    const C = CLASS[u.kelas] || CLASS.MECHA, K0 = u.power / 100, A = ARM[u.arm] || ARM.junk, pow = u.pow || {};
    const sk = [[ARM, u.arm, pow.arm], [LEFT, u.left, pow.left], [TURRET, u.turret, pow.turret], [MODUL, u.modul, pow.modul]].map(([T, key, q]) => { const s = partOf(T, key); return { name: s.skill || s.name, desc: s.desc, all: s.cd, cd: 0, use: s.use, pow: q || 1 }; });
    const m = { i, u, C, kelas: u.kelas, x: 120, y: RH / 2, r: 19, vx: 0, vy: 0, dir: 1, aim: 0, k0: K0, ar: 40 * K0, arMax: 40 * K0, arT: 0, en: 0, cd: 0, n: 0, heat: 1, dash: 0, dashCd: 0, inv: 0, flash: 0, recoil: 0, swing: 0, walk: false, fly: !!C.fly, ult: 0, rush: null, guard: 0, wide: 0, bar: 0, barMax: 0, barT: 0, buff: 0, rage: 0, heal: 0,
      atk: K0 * (o.lead ? 1.1 : 1), cdK: 1, rateK: 1, spdK: 1, dashK: 1, crit: 0.05 + syn.crit, hot: 0, leech: 0, arK: 1, bang: 0, enK: 1 + syn.od, sk, arm: partOf(ARM, u.arm), armPow: pow.arm || 1, roleCd: 0, dead: false };
    m.max = m.hp = Math.round(C.hp * K0 * (i === 0 && o.lead ? 1.2 : 1)); return m;
  }
  S.team = team.map(machine); P = S.P = S.team[0]; S.owed = o.gift || 0;
  if (o.carry) { S.chips = [...o.carry.chips]; for (const k of S.chips) CHIP[k].add(P); P.hp = Math.max(1, P.max * o.carry.hp); P.ar = P.arMax; P.en = o.carry.en; }
  S.carry = () => ({ hp: P.hp / P.max, en: P.en, chips: [...S.chips] });
  const say = (k, q = {}) => S.ev.push({ k, x: P.x, y: P.y, ...q });
  S.rooms = o.mode === 'misi' ? makeRooms(o.plan) : [bare(0, o.mode === 'raid' ? 'jantung' : 'lawan')];
  if (o.mode === 'inf') S.rooms[0].walls = pick(LAYOUT);

  function bare(i, kind) { return { i, kind, look: o.biome, gx: 0, gy: 0, doors: {}, seen: i === 0, clear: false, wave: 0, waves: [], walls: kind === 'jantung' ? PILLARS.map((w) => [...w]) : [], foes: [], shots: [], bar: [], vents: [], items: [], fire: [], pulse: [], goal: null }; }
  function makeRooms(plan) { // the plan is the road, a workshop hangs off it
    for (;;) {
      const at = [[0, 0]], links = [], used = new Set(['0,0']); let ok = true, road = 0;
      const add = (from, i, not) => { if (!ok) return; const c = Object.keys(DIRS).filter((d) => d !== not && !used.has([at[from][0] + DIRS[d][0], at[from][1] + DIRS[d][1]].join())); if (!c.length) { ok = false; return; } const d = pick(c), p = [at[from][0] + DIRS[d][0], at[from][1] + DIRS[d][1]]; used.add(p.join()); at[i] = p; links.push([from, i, d]); };
      plan.forEach((r, i) => { if (!i) return; if (r.kind === 'bengkel') add(Math.max(1, road), i); else { add(road, i, i === 1 ? 'w' : null); road = i; } });
      const xs = at.map((p) => p?.[0] ?? 0), ys = at.map((p) => p?.[1] ?? 0); if (!ok || Math.max(...xs) - Math.min(...xs) > 4 || Math.max(...ys) - Math.min(...ys) > 3) continue; // must fit the small map
      const lay = [...LAYOUT].sort(() => rnd() - 0.5), bag = ['dorong', 'cermin', 'saklar', 'jejak'].sort(() => rnd() - 0.5);
      const rooms = plan.map((p, i) => ({ ...bare(i, p.kind), gx: at[i][0], gy: at[i][1], clear: p.kind === 'bengkel', waves: p.waves || [], goal: p.goal || null, end: !!p.end, t: p.t || 0 }));
      for (const [a, b, d] of links) { rooms[a].doors[d] = b; rooms[b].doors[BACK[d]] = a; }
      for (const r of rooms) {
        if (r.end) S.goalAt = r.i; if (r.kind === 'lawan') { r.walls = lay[r.i % lay.length]; dress(r); }
        if (r.kind === 'teka') { r.q = makeTeka(bag.pop(), rnd); r.walls = r.q.walls; }
        if (r.kind === 'bengkel') { const order = [0, 1, 2].sort(() => rnd() - 0.5); r.plates = [[RW / 2 - 170, 290], [RW / 2, 330], [RW / 2 + 170, 290]].map(([x, y], i) => ({ x, y, n: order.indexOf(i), on: false })); r.step = 0; r.items.push({ k: 'chest', x: RW / 2, y: 170, open: false }, { k: 'fix', x: 190, y: 190, used: false }); }
      }
      return rooms;
    }
  }
  function dress(r) { // barrels and floor vents
    r.bar = []; r.vents = []; const n = r.i ? 4 : 2;
    for (let i = 0; i < 40 && r.bar.length < n; i++) { const b = { x: rr(110, RW - 110), y: rr(80, RH - 60), r: 14, hp: 12 }; if (free(r, b.x, b.y, 30) && r.bar.every((q) => dist(q, b) > 60) && Math.abs(b.x - RW / 2) > 70 && Math.abs(b.y - RH / 2) > 60) r.bar.push(b); }
    if (r.i || S.wave > 3) for (let i = 0; i < 40 && r.vents.length < 3; i++) { const v = { x: rr(140, RW - 140), y: rr(100, RH - 80), r: 34, o: rr(0, 4) }; if (free(r, v.x, v.y, 44) && r.vents.every((q) => dist(q, v) > 130)) r.vents.push(v); }
  }
  function free(r, x, y, pad) { return x > pad && y > pad && x < RW - pad && y < RH - pad && r.walls.every(([a, b, w, h]) => x < a - pad || x > a + w + pad || y < b - pad || y > b + h + pad); }
  const room = () => S.rooms[S.at], locked = (r = room()) => !r.clear, inWall = (r, x, y) => r.walls.some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h), alive = (r = room()) => r.foes.filter((f) => f.spawn <= 0);
  function clearLine(r, a, b) { const n = Math.ceil(dist(a, b) / 14); for (let i = 1; i < n; i++) if (inWall(r, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; }

  // circle against walls and the room edge; doors are gaps once the room is clear
  function settle(r, q, doors) {
    if (!q.fly || r.q) for (const [a, b, w, h] of r.q ? [...r.walls, ...solids(r.q)] : r.walls) {
      const nx = clamp(q.x, a, a + w), ny = clamp(q.y, b, b + h), dx = q.x - nx, dy = q.y - ny, d = Math.hypot(dx, dy);
      if (d >= q.r) continue;
      if (d > 0.01) { q.x = nx + dx / d * q.r; q.y = ny + dy / d * q.r; } else { const g = [q.x - a, a + w - q.x, q.y - b, b + h - q.y], m = g.indexOf(Math.min(...g)); if (m === 0) q.x = a - q.r; else if (m === 1) q.x = a + w + q.r; else if (m === 2) q.y = b - q.r; else q.y = b + h + q.r; }
    }
    const inY = Math.abs(q.y - RH / 2) < DOOR - q.r + 6, inX = Math.abs(q.x - RW / 2) < DOOR - q.r + 6, D = doors ? r.doors : {};
    if (q.x < q.r && !(inY && D.w != null)) q.x = q.r; if (q.x > RW - q.r && !(inY && D.e != null)) q.x = RW - q.r;
    if (q.y < q.r && !(inX && D.n != null)) q.y = q.r; if (q.y > RH - q.r && !(inX && D.s != null)) q.y = RH - q.r;
  }

  // ---- enemies arrive. k: their tier and level decide hp and damage, nothing else does
  function addFoe(r, k, x, y, t, p = o.power) {
    const T = FOE[k], up = T.up && rnd() < 0.5 ? 1 : 0, own = p * (T.up ? 1.12 : 1) * (up ? 1.12 : 1), base = rankOf(own), dl = T.boss ? 0 : Math.round(rr(-2, 2)), rank = { g: Math.min(TIERS.length - 1, base.g + up), lv: Math.max(1, base.lv + dl) }, pw = own * rankPower({ g: base.g, lv: rank.lv }) / rankPower(base) / 100, hp = T.hp * pw * TOUGH.hp;
    const f = { ...T, dmg: T.dmg * TOUGH.dmg * (0.92 + 0.08 * S.team.length), k, x, y, rank, pw, hp, max: hp, spawn: t, st: 'walk', t: rnd() * 5, cd: rr(0.8, 2), dir: x > P.x ? -1 : 1, flash: 0, recoil: 0, swing: 0, kx: 0, ky: 0, side: rnd() < 0.5 ? -1 : 1, act: null, stun: 0, slow: 0, hot: 0, bleed: 0, dot: 0, mark: 0, call: 6 };
    r.foes.push(f); return f;
  }
  function spot(r, rad) { let x, y, n = 0; do { x = rr(90, RW - 90); y = rr(80, RH - 70); } while (n++ < 60 && (!free(r, x, y, rad + 8) || Math.hypot(x - P.x, y - P.y) < 230)); return [x, y]; }
  function spawn(r, list, p) {
    const lead = list.find((k) => FOE[k].boss);
    for (const k of list) { const c = k === lead || k === 'gen', [x, y] = c ? [RW / 2, RH / 2 - 40] : spot(r, FOE[k].r); if (c && Math.hypot(P.x - x, P.y - y) < 120) P.x = x < RW / 2 ? 60 : RW - 60; const f = addFoe(r, k, x, y, c ? 2 : 0.8 + rnd() * 0.5, p); if (o.mode === 'raid' && k === 'boss') { f.raid = 1; f.ev = o.raid.ev; f.hp = f.max = o.raid.hp / o.raid.scale; if (o.raid.left) f.hp = o.raid.left / o.raid.scale; S.boss = f; } }
    say(lead ? 'boss' : 'wave', { n: r.wave, of: r.waves.length, foe: lead });
  }
  function enter(i, from) {
    S.at = i; const r = room(); r.seen = true; r.shots.length = r.fire.length = r.pulse.length = 0; tasks = []; P.rush = null; P.last = null; S.hack = 0;
    if (from) { const [dx, dy] = DIRS[from]; P.x = dx ? (dx > 0 ? 34 : RW - 34) : RW / 2; P.y = dy ? (dy > 0 ? 34 : RH - 34) : RH / 2; P.dash = 0; P.inv = Math.max(P.inv, 0.6); }
    say('room', { kind: r.kind }); if (r.clear) return; if (r.waves.length) { spawn(r, r.waves[r.wave++]); const q = ROLE[P.u.role]; if (o.floor && q && P.roleCd <= 0) { P.roleCd = q.cd; K.later(0, 1, () => { q.use(K); say('role', { role: P.u.role, name: q.name }); }, 1.5); } } if (r.goal === 'tahan' || r.goal === 'gen') S.clock = { t: r.t, all: r.t, goal: r.goal, more: 3 };
  }
  // infinite: the same hall, another set of pillars every 5 waves
  function nextWave() {
    const r = room(), w = o.next(++S.wave); r.shots.length = r.fire.length = r.pulse.length = 0; tasks = []; o.power = w.power; S.clock = { t: w.t, all: w.t, goal: 'inf' };
    if (S.wave === 1 || S.wave % 5 === 1) { r.look = w.biome; r.walls = pick(LAYOUT); dress(r); say('scene'); for (const m of S.team) settle(r, m, false); }
    r.wave = S.wave; spawn(r, w.foes, w.power); say('gel', { n: S.wave });
  }

  const armorOf = () => (1 - syn.def) * (P.wide > 0 ? 0 : 1);
  function hurtP(n, x = P.x, y = P.y) {
    if (P.inv > 0 || S.over) return; n *= armorOf(); if (P.wide > 0) { say('block', { x, y }); return; }
    if (P.guard > 0 && Math.hypot(x - P.x, y - P.y) > 4 && Math.abs(gap(Math.atan2(y - P.y, x - P.x), P.aim)) < 1.3) { n *= 0.3; say('block', { x, y }); }
    if (P.bar > 0) { const b = Math.min(P.bar, n); P.bar -= b; n -= b; P.inv = 0.12; say('block', {}); if (P.bar <= 0) endBar(); if (n <= 0) return; }
    P.arT = 3.2 * P.arK; P.flash = 1; P.inv = 0.35; const a = Math.min(P.ar, n); P.ar -= a; P.hp -= n - a; say('hurt', { hp: n - a }); if (P.hp <= 0) fall();
  }
  function fall() { // this machine is gone: the next one jumps in, no one left = lost
    P.hp = 0; P.dead = true; P.ult = 0; P.rush = null; S.lost++; say('dead'); const next = S.team.find((m) => !m.dead); if (!next) { S.over = 'kalah'; return; }
    swapTo(next.i, true); P.inv = 1.6; for (const s of room().shots) if (s.foe && dist(s, P) < 240) s.life = 0;
  }
  function swapTo(i, forced) {
    const from = P, m = S.team[i]; tasks = tasks.filter((q) => q.keep); P = S.P = m; Object.assign(P, { x: from.x, y: from.y, vx: 0, vy: 0, dir: from.dir, aim: from.aim, rush: null, dash: 0, ult: 0, lock: from.lock, inv: 0.7, walk: false, last: null });
    from.rush = null; from.dash = 0; from.guard = from.wide = 0; S.swapCd = forced ? 1 : 2.5; say('swap', { i, name: P.u.name });
    if (P.roleCd <= 0 && ROLE[P.u.role]) { const q = ROLE[P.u.role]; P.roleCd = q.cd; q.use(K); say('role', { role: P.u.role, name: q.name }); }
  }
  function endBar() { P.barT = 0; P.bar = 0; P.spike = 0; if (P.barHit) { for (const f of round(P.x, P.y, 140)) hurtF(room(), f, P.barHit, { a: Math.atan2(f.y - P.y, f.x - P.x), knock: 260, tone: 'shield' }); say('ring', { R: 140, tone: 'shield' }); } }
  // q: a (direction), knock, stun (s), crit (extra chance), burn, bleed, tone, ult (gives no energy), raw (not from the machine)
  function hurtF(r, f, n, q = {}) {
    if (f.spawn > 0 || f.dead) return; let hot = false;
    if (!q.raw) { n *= P.atk * power * (P.buff > 0 ? 1.4 : 1) * (P.rage > 0 ? 1.28 : 1) * (1 + syn.dmg); hot = rnd() < P.crit + (q.crit || 0); if (hot) n *= 2; if (q.burn || P.hot) f.hot = 2.5; if (q.bleed) f.bleed = Math.min(5, f.bleed + 0.5); P.en = Math.min(100, P.en + Math.min(8, n / f.pw * 0.075) * (q.ult ? 0 : 1) * P.enK); if (syn.steal && P.arm.melee) P.hp = Math.min(P.max, P.hp + Math.min(P.max * 0.012, n * syn.steal * 0.2)); }
    if (f.mark > 0) n *= 1.35; const boss = f.boss; if (boss && f.stun > 0) n *= 1.5; const took = Math.min(f.hp, n), sc = o.raid?.scale || 1; f.hp -= n; f.flash = 1; S.dealtAll += took * sc; S.dealt[P.u.uid] = (S.dealt[P.u.uid] || 0) + took * sc;
    if (q.stun) { if (!boss) { f.stun = Math.max(f.stun, q.stun); f.act = null; } else if (!f.act) f.cd += q.stun * 0.3; }
    if (q.knock && !boss && !f.still) { const a = q.from ? Math.atan2(f.y - q.from.y, f.x - q.from.x) : q.a ?? P.aim, m = q.knock / (f.big ? 3 : 1); f.kx += Math.cos(a) * m; f.ky += Math.sin(a) * m; }
    say('hit', { x: f.x, y: f.y, n: Math.max(1, Math.round(n * sc)), a: q.a ?? P.aim, tone: q.tone || 'kin', big: n > 18 * f.pw, crit: hot, dot: q.dot });
    if (f.hp <= 0) { S.kills++; S.score += Math.floor((f.k === 'drone' ? 30 : 45) * (1 + 0.1 * S.wave)); P.hp = Math.min(P.max, P.hp + P.leech); kill(r, f); }
  }
  function kill(r, f) {
    f.dead = true; say('boom', { x: f.x, y: f.y, r: f.k === 'boss' ? 70 : f.boss ? 54 : f.r > 25 ? 34 : 22, big: f.k === 'boss' });
    if ((r.goal === 'cmdr' && f.k === 'cmdr') || (r.goal === 'gen' && f.k === 'gen') || (r.goal === 'boss' && f.boss) || f.raid) { for (const q of r.foes) if (q !== f && !q.dead) { q.dead = true; say('boom', { x: q.x, y: q.y, r: 20 }); } r.wave = r.waves.length; S.clock = f.raid ? S.clock : null; }
  }
  function blast(r, x, y, R, n, mine, tone = 'ldk') {
    say('boom', { x, y, r: R * 0.6, tone }); if (mine === true) n *= 1 + syn.area;
    if (mine) for (const f of r.foes) if (Math.hypot(f.x - x, f.y - y) < R + f.r) hurtF(r, f, n, { a: Math.atan2(f.y - y, f.x - x), knock: 90, tone, raw: mine === 'both' });
    if (mine !== true && Math.hypot(P.x - x, P.y - y) < R + 8) hurtP(mine ? 10 * env : n, x, y);
    for (const b of r.bar) if (!b.dead && Math.hypot(b.x - x, b.y - y) < R + b.r) popBar(r, b, 0.12);
  }
  const popBar = (r, b, wait) => { if (!b.dead) { b.dead = true; b.fuse = wait; } };

  // ---- toolbox for the parts
  const gap = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), live = () => room().foes.filter((f) => f.spawn <= 0 && !f.dead), round = (x, y, R) => live().filter((f) => Math.hypot(f.x - x, f.y - y) < R + f.r);
  const line = (L, pad, a = P.aim) => live().filter((f) => { const dx = f.x - P.x, dy = f.y - P.y, q = dx * Math.cos(a) + dy * Math.sin(a); return q > -10 && q < L + f.r && Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) < f.r + pad; }).sort((p, q) => dist(p, P) - dist(q, P));
  const K = {
    get P() { return P; }, S, say, round, line, now: () => S.t, aim: () => P.aim, foes: live, blast: (x, y, R, n) => { if (K.inside(x, y)) blast(room(), x, y, R, n, true); },
    inside: (x, y) => x > 4 && y > 4 && x < RW - 4 && y < RH - 4, hurt: (f, n, q) => hurtF(room(), f, n, q), heal: (n, loud) => { P.hp = Math.min(P.max, P.hp + (loud ? n : n * P.k0)); if (loud) P.ar = P.arMax; },
    team: (k) => { for (const m of S.team) if (!m.dead) m.hp = Math.min(m.max, m.hp + m.max * k); },
    cone: (R, w) => live().filter((f) => { const d = dist(P, f); return d < R + f.r && (d < 36 || Math.abs(gap(Math.atan2(f.y - P.y, f.x - P.x), P.aim)) < w); }),
    props: (R, w) => { for (const b of room().bar) if (!b.dead && dist(P, b) < R && Math.abs(gap(Math.atan2(b.y - P.y, b.x - P.x), P.aim)) < w) popBar(room(), b, 0.05); },
    parry: (R) => { for (const s of room().shots) if (s.foe && !s.lob && dist(P, s) < R) bounce(s, 16); },
    wipe: (R) => { for (const s of room().shots) if (s.foe && Math.hypot(s.x - P.x, s.y - P.y) < R) s.life = 0; },
    closest: (R) => live().filter((f) => dist(f, P) < R).sort((p, q) => dist(p, P) - dist(q, P))[0],
    // where a thrown thing should land: the locked enemy, else the one nearest to the aim, else a point ahead
    spot(R) { const f = P.lock && !P.lock.dead ? P.lock : live().filter((q) => dist(q, P) < R + 80).sort((p, q) => Math.abs(gap(Math.atan2(p.y - P.y, p.x - P.x), P.aim)) - Math.abs(gap(Math.atan2(q.y - P.y, q.x - P.x), P.aim)))[0], d = f ? Math.min(R, dist(f, P)) : R * 0.6, a = f ? Math.atan2(f.y - P.y, f.x - P.x) : P.aim; return { x: clamp(P.x + Math.cos(a) * d, 20, RW - 20), y: clamp(P.y + Math.sin(a) * d, 20, RH - 20) }; },
    fire(q) { const a = (q.a ?? P.aim) + (q.spread ? (rnd() - 0.5) * q.spread : 0), x = (q.x ?? P.x) + Math.cos(a) * 26 - Math.sin(P.aim) * (q.off || 0), y = (q.y ?? P.y) + Math.sin(a) * 18 + Math.cos(P.aim) * (q.off || 0); room().shots.push({ tone: 'kin', r: 4, ...q, x, y, a, X0: x, Y0: y, pow: power, all: q.life, hits: q.pierce ? new Set() : null, left: q.pierce > 1 ? q.pierce : 99 }); if (!q.quiet) say('shot', { x, y, a, g: q.look || '', tone: q.tone || 'kin', big: q.big }); },
    lob(x, y, d, n, R, kind) { room().shots.push({ lob: 1, x: P.x, y: P.y, X: clamp(x, 16, RW - 16), Y: clamp(y, 16, RH - 16), t: 0, d, life: 9, dmg: n, area: R, tone: 'ldk', pow: power, sky: kind === 1, pool: kind === 2, ice: kind === 3 }); say('shot', { a: -1.5, g: 'cannon', tone: 'ldk', big: 1 }); },
    // things left on the floor: api / plasma burn, es slows, lubang pulls, ranjau waits for a foot, menara shoots by itself
    zone(x, y, R, t, n, look, extra) { const L = room().fire; if (L.length > 60) L.shift(); L.push({ x: clamp(x, 10, RW - 10), y: clamp(y, 10, RH - 10), r: R, t, all: t, dmg: n, look, pow: power, ...extra }); },
    ray(a, w, n, kind = 0, soft = 0) { let L = 0; const r = room(); while (L < 950) { L += 8; const x = P.x + Math.cos(a) * L, y = P.y + Math.sin(a) * L; if (x < 0 || y < 0 || x > RW || y > RH || (!kind && inWall(r, x, y))) break; } let hit = line(L, w, a); if (soft) { hit = hit.slice(0, 1); if (hit[0]) L = Math.max(10, dist(hit[0], P)); } for (const f of hit) hurtF(r, f, n, { a, knock: soft || kind === 2 ? 0 : 60, tone: soft || kind ? 'eng' : P.arm.tone }); for (const b of r.bar) if (!b.dead && Math.abs(gap(Math.atan2(b.y - P.y, b.x - P.x), a)) < 0.12 && dist(b, P) < L) popBar(r, b, 0.05); say(kind === 2 ? 'laser' : 'ray', { x: P.x + Math.cos(a) * 26, y: P.y + Math.sin(a) * 18, X: P.x + Math.cos(a) * L, Y: P.y + Math.sin(a) * L, w: Math.max(4, w), tone: 'eng', soft }); },
    chain(R, n, dmg, stunP, all) { let from = { x: P.x + Math.cos(P.aim) * 26, y: P.y + Math.sin(P.aim) * 18 }, left = live(), i = 0; for (; i < n; i++) { const f = left.filter((q) => dist(from, q) < (i ? 160 : R) + q.r && (i || all || Math.abs(gap(Math.atan2(q.y - P.y, q.x - P.x), P.aim)) < 0.8) && clearLine(room(), from, q)).sort((p, q) => dist(from, p) - dist(from, q))[0]; if (!f) break; say('bolt', { x: from.x, y: from.y, X: f.x, Y: f.y }); K.hurt(f, dmg * (i ? 0.75 : 1), { tone: 'eng', stun: rnd() < stunP ? 0.5 : 0 }); left = left.filter((q) => q !== f); from = { x: f.x, y: f.y }; } if (!i && !all) say('bolt', { x: from.x, y: from.y, X: P.x + Math.cos(P.aim) * 130, Y: P.y + Math.sin(P.aim) * 130 }); },
    pull(f, v, to = P) { if (f.boss || f.still) return; const d = dist(f, to), a = Math.atan2(to.y - f.y, to.x - f.x), m = Math.min(v, Math.max(0, d - (to === P ? 50 : 8)) * 8) / (f.big ? 2 : 1); f.kx = Math.cos(a) * m; f.ky = Math.sin(a) * m; },
    later(every, n, fn, wait = 0, keep = 0) { tasks.push({ t: -wait, every, n, i: 0, fn, pow: power, keep }); },
    rush(t, v, hit, look, a = null, end = null, again = 0) { const q = a ?? P.aim; P.rush = { t, a: q, v: Math.min(v, 1400), hit, look, end, again, got: new Map(), pow: power }; P.inv = Math.max(P.inv, t + 0.12); say('rush', { a: q, look, d: t }); },
  };
  const bounce = (s, n) => { s.foe = false; s.a = Math.atan2(s.y - P.y, s.x - P.x); s.v = 470; s.dmg = n; s.life = 1; s.tone = 'eng'; s.look = ''; s.home = 0; s.r = 5; s.pow = 1; say('parry', { x: s.x, y: s.y }); };
  function useSkill(i) { const s = P.sk[i]; if (!s || s.cd > 0 || P.rush) return; s.cd = s.all * P.cdK; power = s.pow; s.use(K); power = 1; P.recoil = 1; say('skill', { i, name: s.name }); }
  function attack() { const A = P.arm; power = P.armPow; let q = 1; if (A.spin) { P.spin = Math.min(1, (P.spin || 0) + 0.05); q = 1 - P.spin * 0.45; } P.cd = A.rate * P.rateK * q; if (A.melee) P.swing = 1; else P.recoil = 1; A.hit(K, P.n++); power = 1; }

  // ---- spells: strength follows the whole squad, k grows with the spell's level
  function cast(i) {
    const s = S.spells[i]; if (!s || s.cd > 0) return; const atk = S.team.reduce((a, m) => a + m.atk, 0) / S.team.length, r = room(), q = K.spot(420), k = s.k;
    if (!['repair', 'tameng', 'amuk'].includes(s.key) && !live().length) { say('nospell'); return; } s.cd = s.all * P.cdK; power = k * atk / P.atk; say('spell', { key: s.key, name: s.name, col: s.col });
    if (s.key === 'bom') { const a = P.aim; K.later(0.12, 5, (j) => K.lob(q.x + Math.cos(a) * (j - 2) * 62, q.y + Math.sin(a) * (j - 2) * 62, 0.45, 90, 70, 1), 0, 1); }
    else if (s.key === 'meteor') K.later(0.22, 9, (j) => { const L = live(), f = L[j % (L.length || 1)] || q; K.lob(f.x + rr(-30, 30), f.y + rr(-24, 24), 0.55, 150, 96, 1); }, 0, 1);
    else if (s.key === 'lubang') K.zone(q.x, q.y, 170, 2.6, 14, 'lubang', { end: 110 });
    else if (s.key === 'satelit') K.zone(q.x, q.y, 74, 2.8, 26, 'satelit');
    else if (s.key === 'beku') { for (const f of live()) if (Math.hypot(f.x - q.x, f.y - q.y) < 250) { hurtF(r, f, 24, { tone: 'shield', stun: 2.6 * k }); f.slow = 5 * k; } K.zone(q.x, q.y, 150, 2.6, 0, 'es'); say('ring', { x: q.x, y: q.y, R: 240, tone: 'shield' }); }
    else if (s.key === 'repair') { K.team(0.28 * k); say('fix'); } else if (s.key === 'tameng') { for (const m of S.team) if (!m.dead) { m.bar = m.barMax = m.max * 0.32 * k; m.barT = 8; m.barHit = 40; m.spike = 0; } say('dome', {}); } else { for (const m of S.team) { m.rage = 8 * k; m.en = Math.min(100, m.en + 35); } say('scan', {}); }
    power = 1;
  }

  function ult(r) { P.en = 0; P.inv = Math.max(P.inv, 0.7); P.ult = { k: P.kelas, t: 0, n: 0, a: P.aim }; say('ult', { name: P.C.ult }); for (const s of r.shots) if (s.foe && dist(s, P) < 260) s.life = 0; }
  function ultStep(r, dt) {
    const u = P.ult; u.t += dt; const beat = (every, max, fn) => { while (u.n < max && u.t >= u.n * every) fn(u.n++); }, end = (t) => { if (u.t > t) P.ult = 0; };
    const near = () => { const q = alive(r); return q.length ? pick(q) : { x: P.x + rr(-200, 200), y: P.y + rr(-120, 120) }; };
    if (u.k === 'MECHA') { P.inv = 0.2; beat(0.11, 9, (i) => { say('spin', { i, tone: 'eng', R: 128 }); for (const f of r.foes) if (dist(P, f) < 150 + f.r) hurtF(r, f, 17, { a: Math.atan2(f.y - P.y, f.x - P.x), tone: 'eng', ult: 1 }); }); end(1.05); }
    else if (u.k === 'LANDSHIP') { beat(0.13, 12, () => { const q = near(); r.shots.push({ lob: 1, x: P.x, y: P.y, X: clamp(q.x + rr(-34, 34), 20, RW - 20), Y: clamp(q.y + rr(-30, 30), 20, RH - 20), t: 0, d: 0.55, life: 9, dmg: 26, area: 62, tone: 'ldk', pow: 1 }); say('shot', { a: -1.5, g: 'cannon', tone: 'ldk', big: 1 }); }); end(1.7); }
    else if (u.k === 'HOVERCRAFT') { beat(1, 1, () => { say('wave2'); for (const s of r.shots) if (s.foe) s.life = 0; for (const f of r.foes) if (dist(P, f) < 320) hurtF(r, f, 95, { a: Math.atan2(f.y - P.y, f.x - P.x), knock: 520, tone: 'eng', ult: 1 }); }); end(0.3); }
    else if (u.k === 'AIRCRAFT') { beat(0.09, 11, (i) => { const L = 50 + i * 42, x = P.x + Math.cos(u.a) * L, y = P.y + Math.sin(u.a) * L; if (x > 10 && y > 10 && x < RW - 10 && y < RH - 10) blast(r, x, y, 66, 34, true); }); end(1.1); }
    else if (u.k === 'WARSHIP') { P.inv = 0.2; u.a = turn(u.a, P.aim, 1.6 * dt); beat(0.1, 14, () => { const c = Math.cos(u.a), s = Math.sin(u.a); say('laser', { x: P.x + c * 24, y: P.y + s * 16, X: P.x + c * 900, Y: P.y + s * 900, w: 24 }); for (const f of r.foes) { const dx = f.x - P.x, dy = f.y - P.y; if (dx * c + dy * s > 0 && Math.abs(-dx * s + dy * c) < f.r + 24) hurtF(r, f, 15, { a: u.a, tone: 'eng', ult: 1 }); } }); end(1.5); }
    else if (u.k === 'SUBMARINE') { P.inv = 0.2; beat(0.09, 8, (i) => { K.fire({ a: u.a + (i - 3.5) * 0.28, v: 360, life: 2.6, dmg: 40, tone: 'eng', area: 58, look: 'rocket', big: 1, home: 7, quiet: 1, ult: 1 }); say('shot', { a: u.a, g: 'cannon', tone: 'eng', big: 1 }); }); end(0.9); }
    else { beat(0.12, 5, (i) => { K.fire({ a: i * 1.26, v: 270, life: 7, dmg: 13, tone: 'eng', home: 9, look: 'wasp', r: 9, ghost: 1, again: 0.3, quiet: 1, ult: 1 }); say('shot', { a: 0, g: 'plasma', tone: 'eng' }); }); end(0.8); }
  }

  // ---- enemies
  const eshot = (r, f, a, v, dmg, q = {}) => r.shots.push({ foe: true, x: f.x + Math.cos(a) * f.r, y: f.y + Math.sin(a) * f.r * 0.7, a, v, life: 4, dmg: dmg * f.pw, r: 6, tone: 'jam', ...q });
  const mortar = (r, f, x, y, d, dmg = 20, area = 58) => { r.shots.push({ foe: true, lob: 1, x: f.x, y: f.y, X: clamp(x, 16, RW - 16), Y: clamp(y, 16, RH - 16), t: 0, d, life: 9, dmg: dmg * f.pw, area, tone: 'jam' }); };
  function move(r, f, a, v, dt) { f.x += Math.cos(a) * v * dt; f.y += Math.sin(a) * v * 0.85 * dt; f.st = 'walk'; }
  const rest = (f) => { f.act = null; f.cd = rr(...FOE[f.k].cd) * (1 + syn.slow); };
  // the moment a small enemy's warning ends. returning true keeps the attack going
  const DO = {
    trooper(r, f, a) { eshot(r, f, a + rr(-0.12, 0.12), 225, f.dmg); f.act.t = 0.16; return ++f.act.n < 3; },
    drone(r, f, a) { for (const q of [-0.22, 0, 0.22]) eshot(r, f, a + q, 195, f.dmg); },
    hover(r, f, a) { eshot(r, f, a + rr(-0.2, 0.2), 250, f.dmg, { r: 5 }); f.act.t = 0.11; return ++f.act.n < 6; },
    tank(r, f) { mortar(r, f, P.x + P.vx * 0.35, P.y + P.vy * 0.35, 0.9, f.dmg); },
    arty(r, f) { mortar(r, f, P.x + rr(-90, 90) * (f.act.n ? 1 : 0), P.y + rr(-70, 70) * (f.act.n ? 1 : 0), 1.15, f.dmg, 62); f.act.t = 0.22; return ++f.act.n < 3; },
    sniper(r, f) { eshot(r, f, f.act.a, 860, f.dmg, { r: 7, life: 1.6, fast: 1 }); },
    heli(r, f, a) { for (const q of [-0.7, 0.7]) eshot(r, f, a + q, 175, f.dmg, { home: 1.7, life: 3.4, r: 7, look: 'rudal' }); },
    gunboat(r, f, a) { const n = f.act.n; for (let i = -2; i <= 2; i++) eshot(r, f, a + (i + (n & 1) * 0.5) * 0.2, 205, f.dmg); f.act.t = 0.34; return ++f.act.n < 3; },
    frigate(r, f, a) { if (!f.act.n) for (let i = 0; i < 12; i++) eshot(r, f, a + i * TAU / 12, 150, f.dmg); else mortar(r, f, P.x, P.y, 1, f.dmg * 1.5, 64); f.act.t = 0.45; return ++f.act.n < 3; },
    cmdr(r, f, a) { for (let i = -2; i <= 2; i++) eshot(r, f, a + i * 0.17, 230, f.dmg); f.act.t = 0.3; return ++f.act.n < 2; },
    gen(r, f, a) { for (let i = 0; i < 10; i++) eshot(r, f, i * TAU / 10 + f.t, 140, f.dmg); },
  };
  function brain(r, f, dt) {
    if (f.mark > 0) f.mark -= dt; if (f.stun > 0) { f.stun -= dt; f.st = 'idle'; return; } if (f.slow > 0) { f.slow -= dt; dt *= 0.5; }
    const d = dist(f, P), a = Math.atan2(P.y - f.y, P.x - f.x), see = f.fly || clearLine(r, f, P); if (!f.act || !f.big) f.dir = P.x < f.x ? -1 : 1; f.cd -= dt; f.st = 'idle';
    if (f.boss) return boss(r, f, dt, d, a);
    if (f.k === 'cmdr' && (f.call -= dt) <= 0) { f.call = 9; if (r.foes.length < 6) { for (const s of [-1, 1]) addFoe(r, 'trooper', clamp(f.x + s * 70, 40, RW - 40), clamp(f.y + 40, 40, RH - 40), 0.9); say('call', { x: f.x, y: f.y }); } }
    if (f.act) { // winding up: the player can see it coming
      const A = f.act; A.t -= dt;
      if (A.go) { // jet run and brute charge
        f.x += Math.cos(A.a) * A.v * dt; f.y += Math.sin(A.a) * A.v * dt; f.st = 'walk'; f.dir = Math.cos(A.a) < 0 ? -1 : 1;
        if (f.k === 'jet') { if ((A.drop -= dt) <= 0) { A.drop = 0.17; mortar(r, f, f.x, f.y, 0.5, f.dmg, 44); } } else if (d < f.r + P.r + 6) hurtP(f.dmg * f.pw, f.x, f.y);
        if (A.t <= 0) { if (f.k === 'brute') { f.swing = 1; say('slam', { x: f.x, y: f.y, r: 70 }); if (d < 80) hurtP(f.dmg * f.pw, f.x, f.y); } rest(f); } return;
      }
      if (f.k === 'hover') move(r, f, a + f.side * 1.57, f.spd * 0.7, dt); if (f.k === 'sniper' && A.t > 0.28) A.a = a; if (A.t > 0) return;
      if (f.k === 'jet' || f.k === 'brute') { const jet = f.k === 'jet'; Object.assign(A, { go: 1, a, v: jet ? 430 : 400, t: jet ? Math.min(1.5, (d + 180) / 430) : 0.62, drop: 0 }); say(jet ? 'fly' : 'eshot', { x: f.x, y: f.y, a, big: 1 }); return; }
      f.recoil = 1; say('eshot', { x: f.x, y: f.y, a: A.a ?? a, big: f.big }); if (!DO[f.k](r, f, a)) rest(f); return;
    }
    if (f.cd <= 0 && (see || !f.see) && d < 520) { f.act = { t: f.wind, n: 0, a }; say('aim', { x: f.x, y: f.y }); return; }
    if (f.still) return; if (rnd() < dt * 0.5) f.side *= -1; const w = f.want;
    move(r, f, !see ? a + f.side * 0.75 : d > w + 30 ? a + f.side * 0.35 : d < w - 60 ? a + Math.PI + f.side * 0.5 : a + f.side * 1.57, f.spd, dt);
  }
  function boss(r, f, dt, d, a) {
    const mini = f.k === 'mini', mad = f.raid ? S.t > o.raid.time * 0.5 : f.hp < f.max * 0.5, set = MOVES[(o.set || 0) % MOVES.length];
    if (mad && !f.mad) { f.mad = true; f.act = null; f.cd = 1; if (!mini) for (const x of [-170, 170]) addFoe(r, 'drone', clamp(f.x + x, 30, RW - 30), f.y, 0.8); say('mad', { x: f.x, y: f.y }); }
    if (!f.act) {
      if (d > 120) move(r, f, a, f.spd * (mad ? 1.35 : 1), dt); if (f.cd > 0) return;
      const L = set.filter((k) => k !== f.last && !(mini && k === 'laser') && !(k === 'summon' && r.foes.length > 4)); f.last = pick(L); f.act = { k: f.last, t: 0, n: 0, a, s: rnd() < 0.5 ? -1 : 1, w: { charge: 0.75, laser: 1, gempa: 0.7 }[f.last] || 0.55 }; if (f.last === 'laser') f.act.a = a - f.act.s * 0.75; say('tell', { x: f.x, y: f.y, move: f.last }); return;
    }
    const A = f.act, D = f.dmg; A.t += dt; if (A.t < A.w) { if (A.k === 'charge') A.a = turn(A.a, a, 2.2 * dt); return; } const t = A.t - A.w, end = (T, cd) => { if (t > T) { f.act = null; f.cd = cd * (mad ? 0.6 : 1) * (1 + syn.slow); } };
    const beat = (every, max, fn) => { while (A.n < max && t >= A.n * every) fn(A.n++); }, loud = (big) => { f.recoil = 1; say('eshot', { x: f.x, y: f.y, a, big }); };
    if (A.k === 'ring') { beat(0.4, mad ? 4 : 3, (i) => { const n = mini ? 11 : mad ? 20 : 15; for (let q = 0; q < n; q++) eshot(r, f, q * TAU / n + i * 0.21, 155, D, { r: 7, y: f.y }); loud(1); }); end(1.5, 1.1); }
    else if (A.k === 'rain') { beat(0.14, mini ? 6 : mad ? 13 : 9, (i) => { mortar(r, f, i % 3 ? P.x + rr(-150, 150) : P.x, i % 3 ? P.y + rr(-110, 110) : P.y, 1, D * 1.7, 56); f.recoil = 1; if (i % 2) say('eshot', { x: f.x, y: f.y, a: -1.5 }); }); end(2.1, 1); }
    else if (A.k === 'fan') { beat(0.17, mad ? 9 : 6, (i) => { for (const q of [-0.3, 0, 0.3]) eshot(r, f, a + q + Math.sin(i * 1.3) * 0.18, 245, D * 0.9); loud(); }); end(1.7, 0.9); }
    else if (A.k === 'spiral') { beat(0.07, mini ? 18 : mad ? 34 : 26, (i) => { for (const q of [0, Math.PI]) eshot(r, f, i * 0.33 * A.s + q, 165, D * 0.85, { y: f.y }); if (i % 3 === 0) loud(); }); end(2.5, 1.2); }
    else if (A.k === 'summon') { beat(0.25, mini ? 2 : 3, (i) => addFoe(r, pick(o.minion || ['drone', 'trooper']), clamp(f.x + (i - 1) * 110, 40, RW - 40), clamp(f.y + 80, 40, RH - 40), 0.9)); if (t < 0.05) say('call', { x: f.x, y: f.y }); end(0.9, 1.4); }
    else if (A.k === 'gempa') { beat(0.55, mad ? 4 : 3, () => { r.pulse.push({ x: f.x, y: f.y, R: f.r, v: 250, dmg: D * 1.4 * f.pw, max: 620 }); f.swing = 1; say('slam', { x: f.x, y: f.y }); }); end(2.4, 1.1); }
    else if (A.k === 'laser') { A.a += A.s * (mad ? 1.05 : 0.8) * dt; const c = Math.cos(A.a), s = Math.sin(A.a), dx = P.x - f.x, dy = P.y - f.y; if (dx * c + dy * s > 0 && Math.abs(-dx * s + dy * c) < P.r + 8) hurtP(D * 1.5 * f.pw, f.x, f.y); f.recoil = 1; beat(0.16, 14, () => say('beam', { x: f.x, y: f.y })); end(2.1, 1.1); }
    else {
      const x = f.x, y = f.y; f.x += Math.cos(A.a) * 520 * dt; f.y += Math.sin(A.a) * 520 * dt; f.st = 'walk'; f.dir = Math.cos(A.a) < 0 ? -1 : 1; if (d < f.r + P.r + 6) hurtP(D * 2.2 * f.pw, f.x, f.y);
      settle(r, f, false); const stuck = Math.hypot(f.x - x, f.y - y) < 260 * dt;
      if (stuck && f.x > f.r + 6 && f.x < RW - f.r - 6 && f.y > f.r + 6 && f.y < RH - f.r - 6) { // lured into a pillar: the pillar breaks and it lies open for a while
        const near = r.walls.map(([a, b, w, h], i) => [i, Math.hypot(clamp(f.x, a, a + w) - f.x, clamp(f.y, b, b + h) - f.y)]).sort((p, q) => p[1] - q[1])[0];
        if (near) { const [a, b, w, h] = r.walls[near[0]]; r.walls = r.walls.filter((_, i) => i !== near[0]); f.act = null; f.cd = 0.8; f.stun = 3.5; say('crash', { x: a + w / 2, y: b + h / 2, i: near[0] }); return; }
      }
      if (stuck || t > 0.85) { f.act = null; f.cd = mad ? 0.8 : 1.4; f.swing = 1; say('slam', { x: f.x, y: f.y }); const n = mini ? 8 : 12; for (let q = 0; q < n; q++) eshot(r, f, q * TAU / n, 180, D * 0.9); }
    }
  }

  // ---- one step. I: { x, y (move, -1..1), aim (rad or null = automatic), fire, dash, sk (skill 0-3 or null), ult, sp (spell or null), swap (machine or null), hack (AUTO opens a puzzle room by waiting) }
  S.step = (dt, I) => {
    const r = room(); for (const k of ['flash', 'recoil', 'swing']) P[k] = Math.max(0, P[k] - dt * (k === 'swing' ? 4.5 : 7));
    if (S.pick) return; if (S.owed > 0 && S.t > 1.3 && !S.over) { S.owed--; offer(); return; }
    if (S.over) { for (const s of r.shots) s.life = 0; r.foes = r.foes.filter((f) => !f.dead); return; }
    S.t += dt; P.cd -= dt; P.dashCd -= dt; P.inv -= dt; P.arT -= dt; if (P.arT <= 0) P.ar = Math.min(P.arMax, P.ar + 14 * P.k0 * dt); S.swapCd -= dt;
    for (const s of S.spells) s.cd = Math.max(0, s.cd - dt);
    for (const m of S.team) { if (m.dead) continue; for (const s of m.sk) s.cd = Math.max(0, s.cd - dt); m.roleCd -= dt; m.buff = Math.max(0, m.buff - dt); m.rage = Math.max(0, m.rage - dt); m.hp = Math.min(m.max, m.hp + m.max * dt * (syn.regen * 0.5 + (m === P ? 0 : 0.008) + (m.heal > 0 ? 0.045 : 0))); m.heal -= dt; }
    for (const k of ['guard', 'wide']) P[k] = Math.max(0, P[k] - dt); if (P.barT > 0) { if (P.spike && (P.spikeT = (P.spikeT || 0) - dt) <= 0) { P.spikeT = 0.45; const L = round(P.x, P.y, 95); for (const f of L) hurtF(r, f, 13, { a: Math.atan2(f.y - P.y, f.x - P.x), knock: 120 }); if (L.length) say('ring', { R: 90, tone: 'kin' }); } if ((P.barT -= dt) <= 0) endBar(); } if (!I.fire) P.spin = Math.max(0, (P.spin || 0) - dt * 2);
    if (I.swap != null && I.swap !== P.i && S.team[I.swap] && !S.team[I.swap].dead && S.swapCd <= 0 && !P.rush && !P.ult) swapTo(I.swap);

    // aim: given, else the nearest enemy in sight, else the way it walks
    const A = P.arm, len = Math.hypot(I.x, I.y), foes = alive(r); P.lock = null;
    if (I.aim != null) P.aim = I.aim; else { const q = foes.map((f) => [f, dist(f, P) + (P.fly || clearLine(r, P, f) ? 0 : 500)]).sort((p, q) => p[1] - q[1])[0]; if (q && q[1] < (A.melee ? 330 : A.near ? 420 : 620)) { P.lock = q[0]; P.aim = Math.atan2(q[0].y - P.y, q[0].x - P.x); } else if (len > 0.2) P.aim = Math.atan2(I.y, I.x); }
    P.dir = Math.cos(P.aim) < -0.05 ? -1 : Math.cos(P.aim) > 0.05 ? 1 : P.dir;

    // move
    if (I.dash && P.dashCd <= 0 && !P.rush) { P.dash = 0.2; P.dashCd = 0.75 * P.dashK; if (P.bang) blast(r, P.x, P.y, 80, 34, true); P.inv = Math.max(P.inv, 0.28); P.da = len > 0.2 ? Math.atan2(I.y, I.x) : P.aim; say('dash', { a: P.da }); }
    if (P.rush) { const u = P.rush; u.t -= dt; P.vx = Math.cos(u.a) * u.v; P.vy = Math.sin(u.a) * u.v; power = u.pow; if (u.hit) for (const f of round(P.x, P.y, P.r + 20)) { const w = u.got.get(f); if (w == null || (u.again && S.t - w > u.again)) { u.got.set(f, S.t); u.hit(f, w == null); } } if (u.t <= 0) { P.rush = null; P.vx *= 0.2; P.vy *= 0.2; u.end?.(); } power = 1; } else
    if (P.dash > 0) { P.dash -= dt; P.vx = Math.cos(P.da) * P.C.dash; P.vy = Math.sin(P.da) * P.C.dash; if (P.kelas === 'HOVERCRAFT' && (P.trail = (P.trail || 0) - dt) <= 0) { P.trail = 0.04; K.zone(P.x, P.y, 14, 1.8, 6, 'api'); } } else { const k = 1 - Math.exp(-dt * 14), m = P.C.spd * P.spdK * (P.heal > 0 && P.fast ? 1.3 : 1) * Math.min(1, len) / (len || 1); P.vx += (I.x * m - P.vx) * k; P.vy += (I.y * m * 0.88 - P.vy) * k; }
    P.walk = Math.hypot(P.vx, P.vy) > 25; P.x += P.vx * dt; P.y += P.vy * dt; { const fly = P.fly; if (P.rush?.look === 'loncat') P.fly = true; settle(r, P, !locked(r) && !P.rush); P.fly = fly; }
    for (const b of r.bar) if (!b.dead && !P.fly) { const d = dist(P, b), m = P.r + b.r - 4; if (d < m && d > 0.1) { P.x = b.x + (P.x - b.x) / d * m; P.y = b.y + (P.y - b.y) / d * m; } }
    for (const d in r.doors) { const [dx, dy] = DIRS[d]; if ((dx < 0 && P.x < 4) || (dx > 0 && P.x > RW - 4) || (dy < 0 && P.y < 4) || (dy > 0 && P.y > RH - 4)) return enter(r.doors[d], d); }

    if (I.sk != null) useSkill(I.sk); if (I.sp != null) cast(I.sp); if (I.ult && P.en >= 100 && !P.ult) ult(r);
    if (P.ult) ultStep(r, dt); else if (I.fire && P.cd <= 0 && !P.rush && !r.q?.near) attack();
    for (const q of [...tasks]) { q.t += dt; power = q.pow; while (q.i < q.n && q.t >= q.i * q.every) q.fn(q.i++); power = 1; } tasks = tasks.filter((q) => q.i < q.n);

    // shots
    for (const s of r.shots) {
      s.life -= dt; if (s.life <= 0) continue;
      if (s.lob) { s.t += dt; if (s.t >= s.d) { s.life = 0; power = s.pow || 1; blast(r, s.X, s.Y, s.area, s.dmg, !s.foe, s.foe ? 'jam' : 'ldk'); if (s.pool) K.zone(s.X, s.Y, 44, 3, 8, 'api'); if (s.ice) K.zone(s.X, s.Y, 70, 4, 5, 'es'); power = 1; } continue; }
      if (s.look === 'wasp') { // drones circle their target and shoot it
        const q = foes.filter((f) => !f.dead).sort((p, q) => dist(p, s) - dist(q, s))[0]; s.t = (s.t || 0) + dt; s.ph ??= s.a; const w = s.t * 2.6 + s.ph, X = q ? q.x + Math.cos(w) * (q.r + 58) : P.x + Math.cos(w) * 52, Y = q ? q.y + Math.sin(w) * (q.r + 42) : P.y + Math.sin(w) * 38, k = 1 - Math.exp(-dt * 5), px = s.x, py = s.y; s.x += (X - s.x) * k; s.y += (Y - s.y) * k; s.a = q ? Math.atan2(q.y - s.y, q.x - s.x) : Math.atan2(s.y - py, s.x - px); s.cd = (s.cd ?? 0.3) - dt;
        if (q && s.cd <= 0 && dist(q, s) < q.r + 110) { s.cd = 0.32; power = s.pow || 1; say('zap', { x: s.x, y: s.y, X: q.x, Y: q.y }); hurtF(r, q, s.dmg, { a: s.a, tone: 'eng', ult: s.ult }); power = 1; } continue;
      }
      if (s.home) { const q = s.foe ? P : foes.filter((f) => !f.dead).sort((p, q) => dist(p, s) - dist(q, s))[0]; if (q) s.a = turn(s.a, Math.atan2(q.y - s.y, q.x - s.x), s.home * dt); }
      s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt; const off = s.x < 0 || s.y < 0 || s.x > RW || s.y > RH, wall = off || (!s.ghost && !s.up && inWall(r, s.x, s.y));
      if (s.foe) { if (wall) { s.life = 0; say('spark', { x: s.x, y: s.y, tone: s.tone }); continue; } const d = Math.hypot(P.x - s.x, P.y - s.y); if (d < 46 && (P.wide > 0 || (P.guard > 0 && Math.abs(gap(Math.atan2(s.y - P.y, s.x - P.x), P.aim)) < 1.3))) { bounce(s, 20); continue; } if (d < P.r - 4 + s.r * 0.5 && P.inv <= 0) { s.life = 0; hurtP(s.dmg, s.x - Math.cos(s.a) * 30, s.y - Math.sin(s.a) * 30); } continue; }
      power = s.pow || 1; const burst = () => { s.life = 0; if (s.area) { const x = clamp(s.x, 2, RW - 2), y = clamp(s.y, 2, RH - 2); blast(r, x, y, s.area, s.dmg, true, s.tone); if (s.pool) K.zone(x, y, s.pool > 1 ? 58 : 30, s.pool > 1 ? 3.5 : 2.4, s.pool > 1 ? 9 : 6, s.tone === 'ldk' ? 'api' : 'plasma'); if (s.split) for (let i = 0; i < s.split; i++) { const a = i * TAU / s.split; r.shots.push({ lob: 1, x, y, X: clamp(x + Math.cos(a) * 84, 16, RW - 16), Y: clamp(y + Math.sin(a) * 66, 16, RH - 16), t: 0, d: 0.4, life: 9, dmg: s.dmg * 0.45, area: 48, tone: 'ldk', pow: s.pow }); } } };
      if (wall) { if (s.bounce || (s.ghost && !s.area)) { const px = s.x - Math.cos(s.a) * s.v * dt * 1.5, py = s.y - Math.sin(s.a) * s.v * dt * 1.5, bx = s.x < 0 || s.x > RW || inWall(r, s.x, py), by = s.y < 0 || s.y > RH || inWall(r, px, s.y); s.a = bx && !by ? Math.PI - s.a : by && !bx ? -s.a : s.a + Math.PI; s.x = clamp(px, 1, RW - 1); s.y = clamp(py, 1, RH - 1); say('spark', { x: s.x, y: s.y, tone: s.tone }); } else if (s.ghost) { s.v = 0; s.x = clamp(s.x, 1, RW - 1); s.y = clamp(s.y, 1, RH - 1); } else { if (!s.area && s.look !== 'fire') say('spark', { x: s.x, y: s.y, tone: s.tone }); burst(); } power = 1; continue; }
      if (s.life <= dt && s.area) { burst(); power = 1; continue; }
      if (s.zap && (s.zt = (s.zt || 0) - dt) <= 0) { s.zt = 0.22; for (const f of round(s.x, s.y, 130).slice(0, 5)) { say('bolt', { x: s.x, y: s.y, X: f.x, Y: f.y }); hurtF(r, f, 11, { tone: 'shield', a: s.a }); } }
      const b = r.bar.find((q) => !q.dead && Math.hypot(q.x - s.x, q.y - s.y) < q.r + s.r); if (b) { popBar(r, b, 0.05); if (!s.pierce && !s.ghost && !s.bounce) { s.life = 0; power = 1; continue; } }
      if (s.zap) { power = 1; continue; }
      for (const f of r.foes) {
        if (f.dead || f.spawn > 0 || s.hits?.has(f) || (s.again && S.t - (s.seen?.get(f) ?? -9) < s.again) || Math.hypot(f.x - s.x, f.y - s.y) > f.r + s.r + 3) continue;
        if (s.area) burst(); else {
          const far = s.far ? 1 + Math.min(1, Math.hypot(s.x - s.X0, s.y - s.Y0) / 420) : 1; hurtF(r, f, s.dmg * far, { a: s.a, knock: s.knock ?? 26, tone: s.tone, burn: s.burn, crit: s.crit, stun: s.stun }); if (s.sip) P.hp = Math.min(P.max, P.hp + s.sip * P.k0);
          if (s.hits) { s.hits.add(f); if (--s.left <= 0) s.life = 0; } else if (s.again) { (s.seen ||= new Map()).set(f, S.t); } else s.life = 0;
        }
        break;
      }
      power = 1;
    }
    // barrels, things on the floor, vents, shock rings
    for (const b of r.bar) if (b.dead && b.fuse != null && (b.fuse -= dt) <= 0) { b.fuse = null; blast(r, b.x, b.y, 88, 42 * env, 'both'); }
    for (const q of r.fire) {
      q.t -= dt; power = q.pow;
      if (q.look === 'ranjau') { if (q.all - q.t > 0.4 && round(q.x, q.y, 22).length) { q.t = 0; blast(r, q.x, q.y, q.r, q.dmg, true); } }
      else if (q.look === 'menara') { q.cd = (q.cd || 0.3) - dt; const f = live().filter((f) => dist(f, q) < 460 && clearLine(r, q, f)).sort((a, b) => dist(a, q) - dist(b, q))[0]; if (f) { q.a = Math.atan2(f.y - q.y, f.x - q.x); if (q.cd <= 0) { q.cd = 0.13; K.fire({ x: q.x, y: q.y, a: q.a, v: 640, life: 0.8, spread: 0.1, dmg: q.dmg, up: 1, quiet: q.t * 8 % 2 < 1 }); } } }
      else if (q.look === 'lubang') { for (const f of live()) if (dist(f, q) < q.r + 60) { K.pull(f, 420, q); if ((f.dot += dt) > 0.2) { f.dot = 0; hurtF(r, f, q.dmg, { tone: 'jam', dot: 1 }); } } if (q.t <= 0) blast(r, q.x, q.y, q.r * 0.8, q.end, true, 'jam'); }
      else if (q.look === 'satelit') { const f = live().sort((a, b) => dist(a, q) - dist(b, q))[0]; if (f) { const a = Math.atan2(f.y - q.y, f.x - q.x), v = Math.min(dist(f, q), 150 * dt); q.x += Math.cos(a) * v; q.y += Math.sin(a) * v; } if ((q.b = (q.b || 0) - dt) <= 0) { q.b = 0.18; for (const f of round(q.x, q.y, q.r)) hurtF(r, f, q.dmg, { tone: 'ldk', burn: 1 }); } }
      else for (const f of r.foes) if (!f.fly && f.spawn <= 0 && !f.dead && dist(f, q) < f.r + q.r) { if (q.look === 'es') f.slow = Math.max(f.slow, 0.5); if (q.dmg && (f.dot += dt) > 0.25) { f.dot = 0; hurtF(r, f, q.dmg, { tone: q.look === 'api' ? 'ldk' : 'shield', dot: 1 }); } }
      power = 1;
    }
    for (const v of r.vents) { const c = (S.t + v.o) % 4; v.on = c > 3; v.warn = c > 2.2 && c <= 3; if (v.on && locked(r)) { if (!P.fly && !P.rush && dist(P, v) < v.r) hurtP(9 * env); for (const f of r.foes) if (!f.fly && !f.boss && !f.dead && dist(f, v) < v.r) { f.vent = (f.vent || 0) + dt; if (f.vent > 0.25) { f.vent = 0; hurtF(r, f, 8 * env, { tone: 'ldk', raw: 1, dot: 1 }); } } } }
    for (const w of r.pulse) { w.R += w.v * dt; if (!w.hit && Math.abs(dist(P, w) - w.R) < 14) { if (P.inv <= 0 && P.dash <= 0 && !P.rush) { w.hit = 1; hurtP(w.dmg, w.x, w.y); } } } r.pulse = r.pulse.filter((w) => w.R < w.max);
    // enemies
    for (const f of [...r.foes]) {
      f.t += dt; for (const k of ['flash', 'recoil', 'swing']) f[k] = Math.max(0, f[k] - dt * 6);
      if (f.spawn > 0) { f.spawn -= dt; if (f.spawn <= 0) say('land', { x: f.x, y: f.y, big: f.boss }); continue; }
      if (f.dead) continue;
      if (f.hot > 0 || f.bleed > 0) { f.tick = (f.tick || 0) + dt; if (f.tick > 0.4) { f.tick = 0; hurtF(r, f, (f.hot > 0 ? 5 : 0) * P.atk + f.bleed * 1.6 * P.atk, { raw: 1, dot: 1, tone: 'ldk' }); f.bleed = Math.max(0, f.bleed - 0.4); } f.hot -= dt; if (f.dead) continue; }
      brain(r, f, dt); f.x += f.kx * dt; f.y += f.ky * dt; f.kx *= Math.exp(-dt * 8); f.ky *= Math.exp(-dt * 8);
      for (const q of r.foes) if (q !== f && !q.dead && q.spawn <= 0) { const d = dist(f, q), m = (f.r + q.r) * 0.85; if (d < m && d > 0.1 && !f.boss && !f.still) { f.x += (f.x - q.x) / d * 60 * dt; f.y += (f.y - q.y) / d * 60 * dt; } }
      settle(r, f, false);
    }
    r.foes = r.foes.filter((f) => !f.dead); r.shots = r.shots.filter((s) => s.life > 0); r.bar = r.bar.filter((b) => !b.dead || b.fuse != null); r.fire = r.fire.filter((q) => q.t > 0); if (S.over) return;

    // clocks
    if (S.clock) { const c = S.clock; c.t -= dt;
      if (c.goal === 'tahan') { if ((c.more -= dt) <= 0 && c.t > 5) { c.more = 4.2; if (r.foes.length < 6) spawn(r, pick(o.more), o.power); } if (c.t <= 0) { S.clock = null; r.wave = r.waves.length; for (const f of r.foes) { f.dead = true; say('boom', { x: f.x, y: f.y, r: 22 }); } r.foes = []; } }
      else if (c.goal === 'gen') { if (c.t <= 0) { c.t = c.all * 0.5; c.late = 1; say('late'); spawn(r, pick(o.more), o.power); } }
      else if (c.t <= 0) { c.t = 0; S.over = c.goal === 'raid' ? 'waktu' : 'kalah'; say('timeup'); return; } }
    if (o.mode === 'raid') { if (S.boss?.dead) S.over = 'menang'; }
    else if (o.mode === 'inf') { if (S.wave && !r.foes.length) { S.cleared = S.wave; S.score += 50 * S.wave; const k = S.wave % 5 ? 0.1 : 0.25; for (const m of S.team) if (!m.dead) m.hp = Math.min(m.max, m.hp + m.max * k); say('clear'); if (S.wave % 3 === 0) offer(); nextWave(); } }
    else if (!r.clear && r.waves.length && !r.foes.length && !(S.clock?.goal === 'tahan')) { if (r.wave < r.waves.length) spawn(r, r.waves[r.wave++]); else { r.clear = true; for (const s of r.shots) if (s.foe) s.life = 0; tasks = []; if (r.end) { S.over = 'menang'; say('won'); return; } for (const m of S.team) if (!m.dead) m.hp = Math.min(m.max, m.hp + m.max * 0.12); say('clear'); if (!o.floor) offer(); } }

    if (r.q && !r.clear) { if (I.hack && (S.hack += dt) > 4.5) r.q.done = true; stepTeka(r.q, P, I, dt, { say, hurt: () => { if (P.hp > P.max * 0.12) { P.inv = 0; P.ar = Math.max(0, P.ar); hurtP(P.max * 0.07); } P.inv = 0.8; } }); if (r.q.done) { r.clear = true; r.q.near = null; if (!S.hack) { for (const m of S.team) if (!m.dead) { m.hp = Math.min(m.max, m.hp + m.max * 0.15); m.en = Math.min(100, m.en + 30); } } say('solved', { hack: S.hack > 0 }); } }

    // workshop: step on the plates in the order they light up
    if (r.kind === 'bengkel') {
      const chest = r.items[0], fix = r.items[1];
      if (!chest.open) for (const p of r.plates) { const on = Math.hypot(P.x - p.x, P.y - p.y) < 30; if (on && !p.stand && !p.on) { if (p.n === r.step) { p.on = true; r.step++; say('plate', { x: p.x, y: p.y, n: r.step }); if (r.step === 3) { chest.open = true; say('chest', { x: chest.x, y: chest.y }); offer(); } } else { for (const q of r.plates) q.on = false; r.step = 0; say('wrong', { x: p.x, y: p.y }); } } p.stand = on; }
      if (!fix.used && dist(P, fix) < 52) { fix.used = true; for (const m of S.team) if (!m.dead) { m.hp = m.max; m.ar = m.arMax; } say('fix'); }
    }
  };
  // three different chips; the run waits until one is taken
  function offer() { const all = Object.keys(CHIP).filter((k) => !(CHIP[k].one && S.chips.includes(k))); S.pick = []; while (S.pick.length < 3) { const k = pick(all); if (!S.pick.includes(k)) S.pick.push(k); } }
  S.take = (k) => { if (!S.pick?.includes(k)) return; S.pick = null; S.chips.push(k); for (const m of S.team) CHIP[k].add(m); say('chip', { name: CHIP[k].name }); };
  S.start = () => {
    if (o.mode === 'misi') return enter(0); say('room', { kind: S.rooms[0].kind });
    if (o.mode === 'inf') { P.x = RW / 2; P.y = RH / 2; nextWave(); } else { S.clock = { t: o.raid.time, all: o.raid.time, goal: 'raid' }; S.rooms[0].waves = [o.raid.foes]; S.rooms[0].wave = 1; spawn(S.rooms[0], o.raid.foes); }
  };
  S.locked = () => locked(); S.hpK = () => S.team.reduce((a, m) => a + m.hp / m.max, 0) / S.team.length;
  return S;
}
