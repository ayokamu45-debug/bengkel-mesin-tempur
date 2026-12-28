// Six more enemy types for KAMPANYE, each with a trick of its own and a way to beat it. Added from here and not in rules.js, like submarine.js:
// TURNAMEN never loads this file, and INFINITE, WORLD BOSS and EVENT BOSS have their own lists of enemies, which stay as they were.
// The bodies are in foe_art.js, the hooks in rts.js; everything below only runs in a battle that has one of these machines (r.odd).
import { FOES } from './rules.js?v=95';
import { FOE_MZ } from './foes.js?v=12';

// tip: shown in the briefing. rt: the same columns as FOE_RTS in rts.js; cap = most of them alive at once, as = which old machine it counts as
const M = (name, hp, atk, armor, tip, rt) => ({ name, hp, atk, dodge: 0, size: 9, armor, row: rt.role === 'front' ? 0 : 1, tip, rt });
export const MORE = {
  tameng: M('PEMBAWA TAMENG', 1.15, 0.85, 'berat', 'Yang di belakangnya nggak kena tembak. Pecahin tamengnya, atau tembus pakai SPELL dan ULTI.',
    { spd: 38, range: 82, melee: true, shot: 'slash', scale: 1.1, pop: 2, cost: 135, role: 'front', wall: 0.8, cap: 2 }),
  montir: M('MONTIR LAPANGAN', 0.8, 0.4, 'lapis', 'Kabel hijaunya nyembuhin temennya. Hajar dia dulu, baru sisanya.',
    { spd: 42, range: 270, shot: 'laser', scale: 1, pop: 2, cost: 135, role: 'support', kite: true, as: 'tank', cap: 2 }),
  bor: M('BOR TANAH', 1.2, 1.1, 'berat', 'Gundukan tanah yang jalan itu dia. Nongolnya di belakang, jadi sisain mesin buat jaga drone.',
    { spd: 44, range: 84, melee: true, shot: 'slash', scale: 1.05, pop: 2, cost: 130, role: 'dig', as: 'tank', cap: 2 }),
  sarang: M('SARANG TAWON', 1.5, 0.8, 'berat', 'Ngeluarin tawon terus. Ancurin sarangnya, semua tawonnya ikut jatuh.',
    { spd: 28, range: 430, shot: 'bullet', scale: 1.15, pop: 3, cost: 185, role: 'siege', as: 'tank', cap: 2 }),
  bola: M('BOLA RANJAU', 0.6, 1.5, 'lapis', 'Lari nubruk terus meledak. Tembak dari jauh, ledakannya ngenain temennya sendiri.',
    { spd: 46, range: 46, melee: true, shot: 'slash', scale: 0.85, pop: 1, cost: 85, role: 'bomb', cap: 3 }),
  pengacau: M('PENGACAU SINYAL', 0.8, 0.6, 'lapis', 'Selama dia hidup, ULTI dan SPELL lu ngisinya lambat. Cari antena ungu, habisin dulu.',
    { spd: 40, range: 340, shot: 'laser', scale: 1.05, pop: 2, cost: 135, role: 'support', kite: true, cap: 1 }),
};
const BEE = { name: 'TAWON BESI', hp: 0.16, atk: 0.3, dodge: 0.1, size: 5, armor: 'ringan', row: 0 };
Object.assign(FOES, MORE, { tawon: BEE });
Object.assign(FOE_MZ, { montir: [40, -58], pengacau: [44, -100], tawon: [16, -30] });
export const MORE_RT = { ...Object.fromEntries(Object.entries(MORE).map(([k, m]) => [k, m.rt])), tawon: { spd: 84, range: 165, air: true, shot: 'bullet', scale: 0.62, pop: 1, cost: 0, role: 'air', as: 'heli' } };

// who fights where: one new type per chapter from 2 to 7, then mixed. Missions that are not here keep the list of rules.js.
const LINE = {
  '2-3': 'tameng frigate arty trooper', '2-5': 'frigate boss tameng gunboat',
  '3-2': 'trooper cmdr tank montir', '3-3': 'tameng gen frigate jet', '3-4': 'tank montir arty gunboat trooper', '3-5': 'tameng boss frigate montir',
  '4-1': 'trooper hover bor tank', '4-3': 'sniper cmdr hover bor', '4-4': 'tameng brute montir trooper', '4-5': 'brute gen boss bor montir',
  '5-2': 'sniper cmdr sarang hover', '5-3': 'brute tameng heli arty trooper', '5-4': 'sniper gen sarang gunboat', '5-5': 'boss brute sarang bor',
  '6-2': 'frigate heli montir sniper', '6-4': 'gunboat gen bola hover', '6-5': 'frigate cmdr boss gunboat bola',
  '7-1': 'hover jet sniper bola', '7-2': 'sniper gen trooper pengacau', '7-3': 'brute cmdr tameng bola sniper', '7-4': 'bor brute trooper bola', '7-5': 'boss sniper jet pengacau',
  '8-1': 'tank brute sarang arty', '8-2': 'bor heli tank jet', '8-3': 'brute gen montir tank pengacau', '8-4': 'sniper cmdr tameng jet', '8-5': 'boss brute bola montir',
  '9-1': 'hover drone tameng sniper', '9-2': 'tank arty bor trooper heli', '9-3': 'tank montir hover pengacau jet', '9-4': 'cmdr sniper sarang heli', '9-5': 'boss gen brute frigate bola',
  '10-1': 'tameng jet bor frigate', '10-2': 'brute sarang sniper arty trooper', '10-3': 'tameng montir brute pengacau sniper', '10-4': 'trooper gen frigate pengacau', '10-5': 'boss tameng montir frigate jet',
};
// strength of all enemies of that mission, so it is won as often as with the old list (measured: 18 squads a mission, before and after)
const ADJ = { '2-3': 1.12, '2-5': 0.87, '3-2': 0.96, '3-3': 1.16, '3-4': 0.96, '3-5': 1.00, '4-1': 0.99, '4-3': 0.98, '4-4': 1.22, '4-5': 1.25, '5-2': 1.00, '5-3': 1.14, '5-4': 0.94, '5-5': 1.05, '6-2': 0.89, '6-4': 1.11, '6-5': 1.00, '7-1': 1.00, '7-2': 0.97, '7-3': 0.90, '7-4': 1.12, '7-5': 0.85, '8-1': 1.02, '8-2': 0.92, '8-3': 1.02, '8-4': 1.06, '8-5': 1.18, '9-1': 0.76, '9-2': 1.06, '9-3': 0.96, '9-4': 0.78, '9-5': 1.00, '10-1': 1.02, '10-2': 1.00, '10-3': 1.07, '10-4': 0.98, '10-5': 1.00 };
// asked for by the battle and the briefing only. The list in rules.js stays as it is: EXPEDITION builds its floors from it and has none of these machines.
export const lineOf = (m) => LINE[m.id]?.split(' ') || m.foes, adjOf = (m) => ADJ[m.id] || 1;

const GUARD = 200, JAM = 560, BLAST = 94;
const say = (E, r, f, text, col, z = -62) => E.addFx(r, { k: 'text', x: f.x, y: f.y, z, text, col, dur: 0.9 });
const out = (a) => a.alive && !a.inBase;
const mine = (r) => [...r.allies, ...r.drones].filter(out);

// once a step, before anybody moves: who is shielding and who is jamming
export function watchMore(r) {
  r.walls = r.foes.filter((f) => f.alive && f.wall > 0 && !f.stunT);
  r.jams = r.foes.filter((f) => f.alive && f.k === 'pengacau' && !f.stunT && r.allies.some((a) => out(a) && Math.abs(a.x - f.x) < JAM));
  for (const a of r.allies) a.jam = r.jams.some((f) => Math.abs(a.x - f.x) < JAM);
}
// a shot from the front at the carrier or at anybody close behind it ends on the shield
export const wallOf = (r, src, t) => r.walls.find((g) => g.wall > 0 && g.alive && (g === t || (t.x > g.x && t.x - g.x < GUARD && !t.air)) && (src.x ?? 0) < g.x + 20);
export function hitWall(r, g, t, dmg, E) {
  g.wall -= dmg; g.st = g.wall > g.wallMax * 0.5 ? 0 : 1; g.recoil = 0.5;
  E.addFx(r, { k: 'sparks', x: g.x - 40, y: g.y, z: -44, col: '#ffd652', n: 4, dur: 0.22 });
  if (t !== g) say(E, r, t, 'KETAHAN', '#ffd652', -58);
  else say(E, r, g, `${dmg}`, '#ffd652', -80);
  E.pushEv(r, 'block');
  if (g.wall > 0) return;
  g.wall = 0; g.st = 2; g.stunT = 2.4;
  E.spawnDebris(r, g.x - 30, g.y, -46, '#b3adb8', 12); r.shake = Math.max(r.shake, 7);
  E.addFx(r, { k: 'text', x: g.x, y: g.y, z: -92, text: 'TAMENG PECAH!', col: '#ffd652', big: true, dur: 1.1 }); E.pushEv(r, 'blast');
}

function blast(r, f, E, own) {
  E.addFx(r, { k: 'boom', x: f.x, y: f.y, z: -20, r: BLAST, col: '#ff7a2a', dur: 0.45 }); E.addDecal(r, f.x, f.y, 30); E.pushEv(r, 'boom', { big: false }); r.shake = Math.max(r.shake, 6);
  if (own) { for (const o of r.foes) if (o.alive && o !== f && Math.abs(o.x - f.x) < BLAST) E.dealDamage(r, { side: 'ally', ult: 0, ultMax: 0 }, o, r.foeRefHp * 0.3, { sure: true, isUlt: true, col: '#ff8a5a' }); return; }
  for (const a of mine(r)) if (!a.air && Math.abs(a.x - f.x) < BLAST) E.dealDamage(r, f, a, f.atk * 1.9, { sure: true, knock: -200, stun: 0.5, col: '#ff8a3a' });
  if (f.x < E.base + 150) E.hitBase(r, 'ally', f.atk * 1.9, f);
}
// it was shot down: a bomb goes off among its friends, a hive takes its swarm along
export function moreDied(r, f, E) {
  if (f.k === 'bola') blast(r, f, E, true);
  if (f.k === 'sarang') for (const b of r.foes) if (b.nest === f.id && b.alive) { b.alive = false; E.addFx(r, { k: 'boom', x: b.x, y: b.y, z: -72, r: 22, col: '#ff6a3a', dur: 0.35 }); }
}
// instead of a shot: these two have no gun while they work
export function moreAttack(r, f) {
  if (f.k === 'bola') { f.fuse ??= 0.5; return true; }
  if (f.k === 'sarang' || f.fix) { f.atkT = 0.4; return true; }
  return false;
}

const STEP = {
  montir(r, f, dt, spd, E) {
    if ((f.fixT = (f.fixT || 0) - dt) <= 0) {
      f.fixT = 0.4; f.fix = null; let low = 0.97;
      for (const o of r.foes) if (o !== f && out(o) && !o.nest && Math.abs(o.x - f.x) < 270 && o.hp / o.hpMax < low) { low = o.hp / o.hpMax; f.fix = o; }
    }
    const o = f.fix; if (!o?.alive) return false;
    o.hp = Math.min(o.hpMax, o.hp + Math.min(o.hpMax * 0.06, r.foeRefHp * 0.12) * (f.jamT > 0 ? 0.5 : 1) * dt);
    return false;
  },
  bor(r, f, dt, spd, E) {
    if (f.raider) return false; // it came up: from here on it hunts drones like the raiders do
    if (!f.under) {
      if (f.digT == null) { if (r.ai.stance === 'garrison' || !r.allies.some((a) => out(a) && Math.abs(a.x - f.x) < 560)) return false; f.digT = 0.8; say(E, r, f, 'NGEBOR!', '#ffb35c'); E.pushEv(r, 'charge'); }
      f.state = 'idle'; f.digT -= dt; if (Math.random() < dt * 20) E.spawnSmoke(r, f.x - 30 + Math.random() * 40, f.y, -6, '#6a5238', 5, 0.6);
      if (f.digT <= 0) { f.under = f.inBase = true; E.addDecal(r, f.x, f.y, 26); }
      return true;
    }
    let t = f.prey;
    if (!t || !out(t)) { const L = r.allies.filter((a) => out(a) && !a.air), far = L.filter((a) => !a.isMelee); t = f.prey = (far.length ? far : L).sort((a, b) => a.x - b.x)[0]; } // whoever stands at the very back
    const dx = t ? t.x - 26 - f.x : 0; f.dir = dx <= 0 ? -1 : 1;
    if (f.upT == null && Math.abs(dx) > 14) { f.x += Math.sign(dx) * spd * 2.7 * dt; if (t) f.y += Math.max(-40, Math.min(40, (t.y - f.y) * 2)) * dt; if (Math.random() < dt * 9) E.spawnSmoke(r, f.x + 20, f.y, -4, '#6a5238', 4, 0.6); return true; }
    if (f.upT == null) { f.upT = 0.75; say(E, r, f, 'AWAS BAWAH!', '#ffb35c', -40); E.pushEv(r, 'charge'); }
    if ((f.upT -= dt) > 0) return true;
    f.under = f.inBase = false; f.raider = true; f.atkT = 0.8; E.addDecal(r, f.x, f.y, 30); E.spawnDebris(r, f.x, f.y, -10, '#8b6541', 12); r.shake = Math.max(r.shake, 6); E.pushEv(r, 'blast');
    E.addFx(r, { k: 'shock', x: f.x, y: f.y, z: -10, r: 84, col: '#ffb35c', dur: 0.4 });
    for (const a of mine(r)) if (!a.air && Math.abs(a.x - f.x) < 84) E.dealDamage(r, f, a, f.atk * 1.5, { sure: true, stun: 0.6, col: '#ff8a3a' });
    return true;
  },
  sarang(r, f, dt, spd, E) {
    f.layT = (f.layT ?? 2) - dt;
    if (f.layT > 0 || !r.allies.some((a) => out(a) && Math.abs(a.x - f.x) < 760)) return false;
    f.layT = 5.5;
    const n = r.foes.filter((b) => b.alive && b.nest === f.id).length;
    for (let i = n; i < Math.min(4, n + 2); i++) { const b = E.spawnFoe(r, 'tawon', { x: f.x - 34 - i * 14, y: Math.max(-42, Math.min(42, f.y + (i % 2 ? 16 : -16))) }); b.nest = f.id; b.bounty = 3; }
    if (n < 4) { f.recoil = 1; E.addFx(r, { k: 'muzzle', x: f.x - 44, y: f.y, z: -44, dir: -1, col: '#ffb035', dur: 0.12 }); E.pushEv(r, 'launch'); }
    return false;
  },
  bola(r, f, dt, spd, E) {
    if (f.fuse != null) { f.st = 1; f.state = 'idle'; if ((f.fuse -= dt) <= 0) { f.alive = false; f.hp = 0; blast(r, f, E, false); E.recalcPop(r); } return true; }
    let t = null, bd = f.roll ? 900 : 430;
    for (const a of mine(r)) { const d = Math.abs(a.x - f.x); if (!a.air && d < bd) { bd = d; t = a; } }
    if (!t) return false;
    if (!f.roll) { f.roll = true; say(E, r, f, 'NGGELINDING!', '#ff8a3a'); E.pushEv(r, 'charge'); }
    f.dir = t.x <= f.x ? -1 : 1; f.x += f.dir * spd * 2.8 * dt; f.y += Math.max(-60, Math.min(60, (t.y - f.y) * 3)) * dt; f.state = 'walk';
    if (Math.abs(t.x - f.x) < 36) f.fuse = 0.5;
    return true;
  },
};
// true = it moved by its own rules in this step
export const stepMore = (r, f, dt, spd, E) => !!STEP[f.k]?.(r, f, dt, spd, E);
