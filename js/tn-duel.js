// TURNAMEN: turn-based 3 vs 3 rules. No drawing and no Math.random here: the same teams, seed and
// player choices always give the same fight, so the server (supabase/functions/turnamen) plays every match again.
import { combatStats } from './combat.js?v=94';
import { typeMult, SYNERGY, synergyOf } from './rules.js?v=94';

export const HEAT_FROM = 7;      // from this round on, all damage grows (no endless fights)
export const ROUND_MAX = 15;     // then the side with more HP left wins
const K = 0.52;                  // damage scale, tuned for ~7 rounds
const DODGE_K = 0.5, SPLASH = 0.5;
// the machine's own tier counts here too: +1.5% HP and damage per step above F
const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD'];
export const gradeBonus = (g) => 0.015 * (g === 'EVENT' ? 11 : GRADES.indexOf(g));
const ARMOR_OF = { MECHA: 'lapis', CARRIER: 'lapis', AIRCRAFT: 'ringan', HOVERCRAFT: 'ringan', LANDSHIP: 'berat', WARSHIP: 'berat' };

// one ultimate per ROLE (same names as in the game), opened by a full gauge
export const ULT = {
  TANKER: { name: 'AEGIS FIELD', desc: 'Semua kawan dapat perisai 22% HP', target: 'team', barrier: 0.22 },
  ASSASSIN: { name: 'GHOST DRIVE', desc: 'Incar HP terendah · 260% · pasti kena, pasti kritikal', target: 'low', mult: 2.6, sure: true, crit: 1, dmg: 'eng' },
  BRAWLER: { name: 'BREAKER RUSH', desc: '1 musuh · 240% + setrum', target: 'one', mult: 2.4, stun: 1, melee: true, dmg: 'kin' },
  ARTILLERY: { name: 'SATURATION STRIKE', desc: 'Semua musuh · 130%', target: 'all', mult: 1.3, dmg: 'ldk' },
  MARKSMAN: { name: 'DEADEYE LOCK', desc: '1 musuh · 330% · tembus perlindungan', target: 'one', mult: 3.3, sure: true, pierce: true, dmg: 'kin' },
  SUPPORT: { name: 'REPAIR SWARM', desc: 'Semua kawan pulih 25% HP', target: 'team', heal: 0.25 },
  DISRUPTOR: { name: 'EMP SNARE', desc: 'Semua musuh: damage -40% 2 giliran, skill terkunci 1 giliran', target: 'jam', jam: 0.4, turns: 2, silence: 1 },
  COMMANDER: { name: 'DEPLOY WING', desc: '2 drone ikut nembak selama 3 giliran', target: 'self', drones: 3 },
};
// what the game's role bonuses mean in this mode
export const SYN_TEXT = {
  TANKER: (v) => `defense tim +${v}%`, ASSASSIN: (v) => `kritikal tim +${v}%`, BRAWLER: (v) => `serangan jarak dekat nyerap ${v}% damage jadi HP`, ARTILLERY: (v) => `damage area +${v}%`,
  MARKSMAN: (v) => `damage tim +${v}%`, SUPPORT: (v) => `tim pulih ${v * 3}% HP tiap giliran`, DISRUPTOR: (v) => `musuh ${v}% lebih lambat, jadi lebih sering jalan belakangan`, COMMANDER: (v) => `gauge ULTIMATE keisi ${v}% lebih cepat`,
};
export const synText = (s) => SYN_TEXT[s.key](Math.round(Object.values(SYNERGY[s.key]).find(Array.isArray)[s.lvl] * 100));
const RAGE = { act: 26, hit: 14, kill: 12 };

const rngOf = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const alive = (D, side) => D.units.filter((x) => x.side === side && x.hp > 0);
const foes = (D, x) => alive(D, 1 - x.side);
export const open = (D, x) => { const f = foes(D, x), t = f.filter((y) => y.taunt); return t.length ? t : f; }; // who can be aimed at: a taunting machine takes it all
// every event carries how all machines looked at that moment, so the screen never shows a mark before its hit lands
const status = (x) => ({ rage: x.rage, guard: x.guard, taunt: x.taunt, buff: !!x.buff, jam: !!x.jam, stun: x.stun, silence: x.silence, drones: x.drones });
const events = (D) => { const ev = []; ev.push = (e) => Array.prototype.push.call(ev, { ...e, st: D.units.map(status) }); return ev; };

function fighter(u, side, i) {
  const cs = combatStats(u), gx = 1 + gradeBonus(cs.s.grade), max = Math.round(cs.hpMax * gx); // its own level and rank
  return {
    id: side * 3 + i, side, i, name: cs.s.name, lv: u.lv, rank: u.rank || 0, by: cs.s.by, grade: cs.s.grade, role: cs.role, kelas: cs.kelas, power: cs.s.power,
    max, hp: max, atk: cs.atk * gx, spd: cs.spd, dodge: cs.dodge * DODGE_K, crit: cs.crit + (cs.role === 'MARKSMAN' ? 0.08 : 0), cdmg: cs.cdmg,
    def: cs.armor, steal: cs.steal, bite: 0, regen: Math.min(0.05, cs.regen * 3), armor: ARMOR_OF[cs.kelas] || 'lapis', meleeX: cs.meleeX,
    bar: cs.shield ? Math.round(max * cs.shield.k * 0.5) : 0,
    basic: cs.basic, skills: cs.skills.slice(0, 2), cd: [0, 0], // four buttons at most: attack, two skills, ultimate
    ult: ULT[cs.role], rage: 0, rageK: Math.min(1.25, Math.sqrt(cs.en)),
    dmgX: 1, areaX: cs.role === 'ARTILLERY' ? 1.15 : 1,
    guard: 0, taunt: false, buff: null, jam: null, stun: false, safe: false, silence: 0, drones: 0,
  };
}

export function newDuel(teamA, teamB, seed) {
  const D = { seed, r: rngOf(seed), units: [...teamA.map((u, i) => fighter(u, 0, i)), ...teamB.map((u, i) => fighter(u, 1, i))], round: 0, order: [], at: 0, winner: null, log: [], syn: [[], []] };
  for (const side of [0, 1]) {
    const mine = D.units.filter((x) => x.side === side);
    for (const s of (D.syn[side] = synergyOf(mine.map((x) => x.role)))) {
      const S = SYNERGY[s.key], v = (k) => S[k]?.[s.lvl] || 0;
      for (const x of mine) {
        x.def += v('def'); x.crit += v('crit'); x.bite += v('steal'); x.areaX *= 1 + v('area');
        x.dmgX *= 1 + v('dmg'); x.regen += v('regen') * 3; x.rageK *= 1 + v('od');
      }
      if (S.slow) for (const x of D.units) if (x.side !== side) x.spd *= 1 - v('slow');
    }
  }
  D.start = next(D, events(D)); // events before the first choice
  return D;
}

export const current = (D) => (D.winner == null ? D.units[D.order[D.at]] : null);

// ---- choices ---------------------------------------------------------------------------
function targetsOf(D, x, sk) {
  if (sk.target === 'one') return open(D, x).map((y) => y.id);
  if (sk.target === 'ally') return alive(D, x.side).map((y) => y.id);
  return []; // no target to pick
}
export function choices(D) {
  const x = current(D);
  if (!x) return [];
  const row = (k, sk, wait) => ({ k, sk, wait, ok: !wait, targets: targetsOf(D, x, sk) });
  return [
    row('basic', x.basic, ''),
    ...x.skills.map((sk, i) => row(`s${i}`, sk, x.silence ? 'TERKUNCI' : x.cd[i] ? `${x.cd[i]} GILIRAN` : '')),
    row('ult', x.ult, x.silence ? 'TERKUNCI' : x.rage < 100 ? `${Math.floor(x.rage)}%` : ''),
  ];
}

// ---- damage ----------------------------------------------------------------------------
export const heatOf = (D) => 1 + 0.25 * Math.max(0, D.round - HEAT_FROM + 1);
// average damage of one hit, before luck (also what the computer reckons with)
function flat(D, x, y, sk, mult) {
  let d = x.atk * mult * (sk.pow || 1.4) * K * x.dmgX * heatOf(D) * typeMult(sk.dmg, y.armor);
  if (sk.melee) d *= x.meleeX * (x.role === 'BRAWLER' ? 1.15 : 1);
  if (x.role === 'ASSASSIN' && y.hp < y.max / 2) d *= 1.2;
  if (x.buff) d *= 1 + x.buff.v;
  if (x.jam) d *= 1 - x.jam.v;
  d *= (1 - Math.min(0.5, y.def)) * (y.role === 'TANKER' ? 0.85 : 1);
  if (y.guard && !sk.pierce) d *= 1 - y.guard;
  return d;
}
// what the screen shows on a target before the player decides
export const guess = (D, x, y, sk) => Math.round(flat(D, x, y, sk, sk.mult) * (sk.target === 'rand' ? 1 : sk.hits || 1) * (sk.target === 'all' ? x.areaX : 1) * (sk.crit >= 1 ? 1.6 + x.cdmg : 1));
const gain = (x, n) => { x.rage = Math.min(100, x.rage + n * x.rageK); };
function strike(D, ev, x, y, sk, mult, tag) {
  if (y.hp <= 0) return;
  const out = { e: 'hit', u: x.id, t: y.id, type: sk.dmg, tag, dmg: 0, eff: typeMult(sk.dmg, y.armor) };
  if (!sk.sure && D.r() < Math.min(0.25, y.dodge)) { ev.push({ ...out, miss: true, hp: y.hp, bar: y.bar }); return; }
  out.crit = D.r() < Math.min(0.75, x.crit) + (sk.crit || 0);
  let d = Math.max(1, Math.round(flat(D, x, y, sk, mult) * (out.crit ? 1.6 + x.cdmg : 1) * (0.93 + D.r() * 0.14)));
  out.dmg = d;
  if (y.bar && !sk.pierce) { const s = Math.min(y.bar, d); y.bar -= s; d -= s; out.block = s; }
  d = Math.min(d, y.hp); y.hp -= d;
  gain(y, RAGE.hit);
  const drain = x.steal + (sk.melee ? x.bite : 0);
  if (drain && d) { const h = Math.min(x.max - x.hp, Math.round(d * drain)); if (h) { x.hp += h; out.steal = h; } }
  if (y.hp <= 0) { out.kill = true; y.bar = 0; y.taunt = false; y.guard = 0; gain(x, RAGE.kill); }
  else if (sk.stun && !y.stun && !y.safe && D.r() < sk.stun) { y.stun = true; out.stun = true; }
  ev.push({ ...out, hp: y.hp, bar: y.bar, uhp: x.hp });
}
const pickR = (D, a) => a[Math.floor(D.r() * a.length)];

function useAttack(D, ev, x, sk, id) {
  const F = () => foes(D, x);
  if (sk.target === 'all') { for (const y of F()) strike(D, ev, x, y, sk, sk.mult * x.areaX, 'all'); return; }
  if (sk.target === 'rand' || sk.rand) { for (let i = 0; i < (sk.hits || 1); i++) { const f = open(D, x), y = sk.rand && D.units[id].hp > 0 ? D.units[id] : f.length && pickR(D, f); if (y) strike(D, ev, x, y, sk, sk.mult, 'multi'); } return; }
  const y = sk.target === 'low' ? open(D, x).reduce((a, b) => (b.hp / b.max < a.hp / a.max ? b : a)) : D.units[id];
  const rest = F().filter((z) => z !== y);
  for (let i = 0; i < (sk.hits || 1); i++) strike(D, ev, x, y, sk, sk.mult, 'main');
  const side = { ...sk, stun: 0, crit: 0 };
  if (sk.area || sk.cleave) for (const z of rest) strike(D, ev, x, z, side, sk.mult * SPLASH * x.areaX, 'splash');
  else if (sk.chain) for (const z of rest.slice(0, sk.chain)) strike(D, ev, x, z, side, sk.mult * 0.6, 'chain');
  else if ((sk.line || (sk.channel && !sk.basic)) && rest.length) strike(D, ev, x, pickR(D, rest), side, sk.mult * SPLASH, 'line');
}

const heal = (ev, x, y, n) => { const h = Math.min(y.max - y.hp, Math.round(n)); y.hp += h; ev.push({ e: 'heal', u: x.id, t: y.id, n: h, hp: y.hp }); };
const barrier = (ev, x, y, k) => { const n = Math.round(y.max * k); y.bar = Math.max(y.bar, n); ev.push({ e: 'barrier', u: x.id, t: y.id, n, bar: y.bar }); };

// Play one choice of the machine whose turn it is. Returns everything that happened, up to the next choice.
export function act(D, { k, t = null }) {
  const x = current(D), c = choices(D).find((q) => q.k === k);
  if (!c?.ok || (c.targets.length && !c.targets.includes(t))) throw new Error(`pilihan tidak sah: ${k} ${t}`);
  D.log.push([k, t, x.side]);
  const sk = c.sk, ev = events(D); ev.push({ e: 'act', u: x.id, k, t, name: sk.name });
  if (k === 'ult') x.rage = 0; else { if (k !== 'basic') x.cd[Number(k.slice(1))] = (sk.cd || 1) + 1; gain(x, RAGE.act); }
  if (sk.heal) { if (sk.target === 'team') for (const y of alive(D, x.side)) heal(ev, x, y, y.max * sk.heal); else heal(ev, x, D.units[t], D.units[t].max * sk.heal); }
  else if (sk.barrier) for (const y of sk.target === 'team' ? alive(D, x.side) : [x]) barrier(ev, x, y, sk.barrier);
  else if (sk.guard) { x.guard = sk.guard; x.taunt = true; ev.push({ e: 'taunt', u: x.id, t: x.id }); }
  else if (sk.buff) for (const y of alive(D, x.side)) { y.buff = { v: sk.buff, n: sk.turns + (y === x ? 1 : 0) }; ev.push({ e: 'buff', u: x.id, t: y.id }); }
  else if (sk.jam) for (const y of foes(D, x)) { y.jam = { v: sk.jam, n: sk.turns }; if (sk.silence) y.silence = sk.silence; ev.push({ e: 'jam', u: x.id, t: y.id, lock: !!sk.silence }); }
  else if (sk.drones) { x.drones = sk.drones; ev.push({ e: 'drones', u: x.id, t: x.id }); }
  else useAttack(D, ev, x, sk, t);
  endTurn(D, ev, x);
  return next(D, ev);
}

function endTurn(D, ev, x) {
  if (x.drones && x.hp > 0) {
    for (let i = 0; i < 2; i++) { const f = open(D, x); if (f.length) strike(D, ev, x, pickR(D, f), { dmg: 'eng', pow: x.basic.pow }, 0.6, 'drone'); }
    x.drones--;
  }
  for (const key of ['buff', 'jam']) if (x[key] && --x[key].n <= 0) x[key] = null;
  if (x.silence) x.silence--;
  x.safe = false;
  D.at++;
}

// walk to the next machine that can choose
function next(D, ev) {
  for (;;) {
    const a = alive(D, 0), b = alive(D, 1);
    if (!a.length || !b.length) return finish(D, ev, a.length ? 0 : 1, 'ko');
    if (D.at >= D.order.length) {
      if (D.round >= ROUND_MAX) { const pct = (s) => s.reduce((n, y) => n + y.hp / y.max, 0); return finish(D, ev, pct(a) > pct(b) ? 0 : 1, 'waktu'); }
      D.round++; D.at = 0;
      const pace = new Map([...a, ...b].map((y) => [y.id, y.spd * (0.88 + D.r() * 0.24)])); // fast machines usually, not always, go first
      D.order = [...a, ...b].sort((p, q) => pace.get(q.id) - pace.get(p.id)).map((y) => y.id);
      ev.push({ e: 'round', n: D.round, heat: heatOf(D) });
    }
    const x = D.units[D.order[D.at]];
    if (x.hp <= 0) { D.at++; continue; }
    x.guard = 0; x.taunt = false;
    x.cd = x.cd.map((n) => Math.max(0, n - 1));
    if (x.regen && x.hp < x.max) heal(ev, x, x, x.max * x.regen);
    if (x.stun) { x.stun = false; ev.push({ e: 'skip', u: x.id, t: x.id }); endTurn(D, ev, x); x.safe = true; continue; } // never stunned twice in a row
    ev.push({ e: 'turn', u: x.id });
    return ev;
  }
}
function finish(D, ev, winner, why) { D.winner = winner; ev.push({ e: 'end', winner, why }); return ev; }

// ---- the computer ----------------------------------------------------------------------
// Scores every legal choice by what it is expected to do now. Uses no luck, so a replay makes the same choices.
export function think(D) {
  const x = current(D), F = foes(D, x), A = alive(D, x.side);
  const O = open(D, x), last = F.length === 1;
  const hit = (y, sk, mult, plain = false) => {
    const raw = flat(D, x, y, sk, mult) * (1 + 0.6 * Math.min(1, x.crit + (sk.crit || 0))) * (sk.sure ? 1 : 1 - y.dodge), real = Math.max(0, raw - (sk.pierce ? 0 : y.bar));
    if (plain) return Math.min(raw, y.hp + y.bar) / y.max;
    const sure = last && flat(D, x, y, sk, mult) * 0.93 >= y.hp + (sk.pierce ? 0 : y.bar) ? 3 * (sk.sure ? 1 : 1 - y.dodge) : 0; // it ends the match: do it
    return sure + Math.min(raw, y.hp + y.bar) / y.max + (real >= y.hp ? 0.5 + (y.rage / 100) * 0.15 : 0) + (sk.stun && !y.safe ? sk.stun * 0.15 : 0) + 0.06 * (1 - y.hp / y.max);
  };
  const usual = F.reduce((n, y) => n + hit(y, x.basic, x.basic.mult * (x.basic.hits || 1), true), 0) / F.length;
  let best = null;
  const offer = (v, k, t) => { if (!best || v > best.v + 1e-9) best = { v, k, t }; };
  for (const c of choices(D)) {
    if (!c.ok) continue;
    const sk = c.sk;
    if (sk.heal) { if (sk.target === 'team') offer(A.reduce((n, y) => n + Math.min(sk.heal, 1 - y.hp / y.max), 0) * 1.2, c.k, null); else for (const id of c.targets) { const y = D.units[id]; offer(Math.min(sk.heal, 1 - y.hp / y.max) * 1.3, c.k, id); } }
    else if (sk.barrier) offer((sk.target === 'team' ? A : [x]).reduce((n, y) => n + Math.max(0, sk.barrier - y.bar / y.max), 0) * 0.75, c.k, null);
    else if (sk.guard) offer(A.some((y) => y !== x && y.hp / y.max < 0.4) && x.hp / x.max > 0.4 ? 0.35 : 0.12, c.k, null);
    else if (sk.buff) offer(x.buff ? 0 : usual * sk.buff * sk.turns * A.length, c.k, null);
    else if (sk.jam) offer(F.reduce((n, y) => n + (y.jam ? 0 : 0.1) + (sk.silence ? 0.08 : 0), 0), c.k, null);
    else if (sk.drones) offer(x.drones ? 0 : 0.7, c.k, null);
    else if (sk.target === 'all') offer(F.reduce((n, y) => n + hit(y, sk, sk.mult * x.areaX), 0), c.k, null);
    else if (sk.target === 'rand') offer((O.reduce((n, y) => n + hit(y, sk, sk.mult), 0) / O.length) * sk.hits, c.k, null);
    else if (sk.target === 'low') offer(hit(O.reduce((a, b) => (b.hp / b.max < a.hp / a.max ? b : a)), sk, sk.mult), c.k, null);
    else for (const id of c.targets) {
      const y = D.units[id], rest = F.filter((z) => z !== y);
      const extra = sk.area || sk.cleave ? rest.reduce((n, z) => n + hit(z, sk, sk.mult * SPLASH * x.areaX), 0) : sk.chain ? rest.reduce((n, z) => n + hit(z, sk, sk.mult * 0.6), 0) : sk.line && rest.length ? hit(rest[0], sk, sk.mult * SPLASH) : 0;
      offer(hit(y, sk, sk.mult * (sk.hits || 1)) + extra, c.k, id);
    }
  }
  return { k: best.k, t: best.t };
}

// What a server would do: play the match again from the player's own choices. The opponent's moves are worked
// out here, never taken from the phone. Throws on an illegal choice.
export function replay(teamA, teamB, seed, mine) {
  const D = newDuel(teamA, teamB, seed), q = [...mine];
  while (D.winner == null) {
    const x = current(D);
    if (x.side === 0) { if (!q.length) throw new Error('pilihan kurang'); const [k, t] = q.shift(); act(D, { k, t }); } else act(D, think(D));
  }
  if (q.length) throw new Error('pilihan kelebihan');
  return D;
}
