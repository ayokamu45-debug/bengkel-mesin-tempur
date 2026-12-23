// v2.14 GARIS DEPAN, v2.18 HOLD THE LINE: side-view battle on a still battlefield. The squad holds
// the left side in 3 lanes, enemies march in from the right and come to it. No barricades: melee
// machines (blades, hammers, shields, rams) are the VANGUARD, they step out of the line to meet the
// enemy in their lane and block it, ranged machines fire from behind them. Enemy brutes rush the
// line and brawl whoever stands in front. Basic fire is automatic and every shot is a
// real projectile (bullets, shells, rockets, lasers, plasma...). Enemy shots fly at a lane, so
// moving a machine dodges them; each enemy type has its own move (sniper lock-on, brute charge,
// drone dive, jet strafe, artillery barrage, commander aura, generator shield). Damage types
// matter against enemy armour. Kills chain combos and drop pickups; the player can tap an enemy to
// focus fire, tap boss parts to break them, fire part skills and the ULTI.
import { combatStats, OD_MAX, TUNE, MIX } from './combat.js?v=93';
import { FOES, ARMS, SYNERGY, synergyOf, CLASS_RT, typeMult } from './rules.js?v=94';

export const LANES = 3;
export const HOLD_X = 36; // edge of the squad's ground (view only)
const ENGAGE_X = 84; // vanguards go after enemies up to here
const MELEE_K = 1.35; // a melee hit vs a ranged shot of the same weapon power
const GAP = 6; // how close a walking enemy gets to the machine blocking its lane
const DT = 0.05;
const T_LIMIT = 150; // seconds per babak
// v2.15 mission objectives (babak 1 = the mission's own line-up, w.type = mission type):
// BERTAHAN hold out GOAL_T s while reinforcements keep coming (or wipe them all), INTAI the KOMANDAN
// falls = done, SABOTASE the GENERATOR must blow within GOAL_T s
export const GOAL_T = { BERTAHAN: 40, SABOTASE: 45 };
const GOAL_FOE = { INTAI: 'cmdr', SABOTASE: 'gen' };
const GOAL_HP = 2.5;
// v2.16 Garis Depan balance on top of the old grid TUNE (re-tuned for active class/role/synergy/shield passives)
export const FT = { hp: 2, atk: 2.25, boss: 0.72 }; // v2.18 no barricades; gacha squad at the mission's power wins ~75% (auto), loses 1-2 machines
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const pick = (a) => a[Math.floor(R() * a.length)];

// enemy behaviour: walk speed (% screen/s), stand-off range, basic gun, shots per volley, special move
const AI = {
  drone: { spd: 14, stop: [58, 76], gun: 'bullet', n: 1, act: 'dive', T: 6, air: 1, weave: 1 },
  trooper: { spd: 9, stop: [50, 70], gun: 'bullet', n: 3 },
  tank: { spd: 6, stop: [64, 80], gun: 'shell', n: 1, act: 'barrage', T: 9 },
  arty: { spd: 6, stop: [82, 90], gun: 'mortar', n: 1, act: 'barrage', T: 10 },
  cmdr: { spd: 7, stop: [74, 86], gun: 'bullet', n: 2, act: 'barrage', T: 9, aura: 1 },
  gen: { spd: 8, stop: [86, 90], gun: null, shield: 1 },
  boss: { spd: 5, stop: [80, 80], gun: 'shell', n: 2 },
  mini: { spd: 7, stop: [10, 16], gun: 'shell', n: 2, act: 'charge', T: 7, melee: 1 },
  jet: { spd: 22, stop: [60, 76], gun: 'bullet', n: 2, act: 'strafe', T: 7, air: 1 },
  heli: { spd: 11, stop: [66, 82], gun: 'rocket', n: 2, act: 'hop', T: 4, air: 1 },
  gunboat: { spd: 8, stop: [52, 70], gun: 'bullet', n: 3 },
  frigate: { spd: 6, stop: [72, 86], gun: 'rocket', n: 2, act: 'barrage', T: 9 },
  sniper: { spd: 8, stop: [84, 92], gun: null, act: 'aim', T: 4.5 },
  brute: { spd: 10, stop: [8, 14], gun: 'bullet', n: 1, act: 'charge', T: 6.5, melee: 1 },
  hover: { spd: 15, stop: [56, 72], gun: 'bullet', n: 2, act: 'hop', T: 2.4 },
};
// projectile flight speed (% screen/s); lobbed ones use a fixed flight time
const PSPD = { bullet: 105, pellet: 90, shell: 62, rocket: 48, missile: 55, flame: 55, laser: 150, plasma: 58, slash: 72 };
// ally weapon kind -> projectile kind (instant ones are hitscan: rail, snipe, beam, arc)
const SHOT = { gatling: 'bullet', cannon: 'shell', shotgun: 'pellet', rail: 'rail', sniper: 'snipe', grenade: 'grenade', rocket: 'rocket', missile: 'missile', flamer: 'flame', beam: 'beam', pulse: 'laser', plasma: 'plasma', arc: 'arc' };
const INSTANT = { rail: 1, snipe: 1, beam: 1, arc: 1 };
const SKILL_X = 3; // skill hit vs a basic shot
const DROPS = ['repair', 'od', 'power'];

export function createFront(m, units, w, o = {}) {
  const f = {
    m, t: 0, allies: [], foes: [], queue: (w.waves || []).slice(), wave: 1, waveN: w.endless ? '∞' : 1 + (w.waves?.length || 0), gap: 0,
    // MODE INFINITE: endless(n) builds wave n, each wave has its own timer; WORLD BOSS: the boss carries the shared pool
    endless: w.endless || null, raid: w.raid || null, score: 0, kills: 0, dealtAll: 0, waveT: 0, tLimit: w.endless || w.raid ? 90 : T_LIMIT,
    od: Math.min(OD_MAX, (o.od || 0) + ((o.cards || []).includes('odstart') ? 50 : 0)), over: false, win: false, dealt: {}, atkK: o.atkK || 1, auto: !!o.auto,
    tele: [], aims: [], pr: [], ulti: [], drones: [], fx: [], ev: [], drops: [], target: null, focus: null, boss: null, broken: 0, phase2: false, seq: 0, lost: 0,
    combo: 0, bestCombo: 0, lastKill: -9, buffT: 0, buff: 0, powT: 0, jamT: 0, shieldOn: false, auraOn: false, summonT: 11,
    // v2.15 mission cards (CARDS in rules.js), picked on the route; they last the whole mission
    cards: new Set(o.cards || []), phx: false, missT: 3,
    goal: null, reinT: 8, rein: [], synergy: [], syn: {},
  };
  if (!w.endless && !w.raid && (w.type === 'BERTAHAN' || (GOAL_FOE[w.type] && w.foes.includes(GOAL_FOE[w.type])))) {
    f.goal = w.type;
    if (GOAL_T[w.type]) f.tLimit = GOAL_T[w.type];
  }
  units.forEach((u, i) => {
    const c = combatStats(u, w.type || m.type);
    const W = ARMS[c.basic.armKind] || null;
    const van = !!(W ? W.melee : c.basic.melee) || !SHOT[c.basic.armKind];
    const shMax = c.shield ? Math.round(c.hpMax * c.shield.k) : 0;
    f.allies.push({
      side: 'ally', id: `a${i}`, uid: u.id, name: c.s.name, grade: c.s.grade, by: c.s.by, kelas: c.kelas, role: c.role, air: c.kelas === 'AIRCRAFT',
      lane: o.lanes?.[u.id] ?? i % LANES, y: o.lanes?.[u.id] ?? i % LANES, y0: 0, mT: 0, mT0: 1, x: 25,
      hpMax: c.hpMax, hp: clamp(o.hp?.[u.id] ?? c.hpMax, 1, c.hpMax), atk: c.atk * TUNE.ally, aspd: c.aspd, crit: c.crit + (W?.crit || 0), dodge: c.dodge,
      move: c.move, regen: c.regen || 0, meleeX: c.meleeX || 1, stunK: c.stunK ?? 1, launch: c.launch || 0, launchT: c.launch ? Math.min(3.5, c.launch * 0.35) : 0,
      shMax, sh: shMax, shFast: !!c.shield?.fast, shWait: 0, flyTxtT: 0,
      arm: c.basic.armKind, shot: SHOT[c.basic.armKind] || 'slash', dmg: c.basic.dmg || 'kin', W: W || c.basic, bm: c.basic.mult || 0.8,
      van, reach: 6 + 3 * Math.max(0, ((W || c.basic).range || 1) - 1), eng: null, lunge: 0,
      alive: true, atkT: R() * 0.6, barrier: 0, barT: 0, guard: 0, stun: 0, kick: 0, flash: 0, dodgeIn: 0, beam: null,
      sk: c.skills.slice(0, 2).map((s) => ({ s, name: String(s.name || s.part || 'SKILL').toUpperCase(), type: skType(s), cd: Math.round((7 * (s.cd || 1)) / c.en * 10) / 10, t: 2 })),
    });
  });
  // v2.16 squad role synergies (SYNERGY in rules.js)
  f.synergy = synergyOf(f.allies.map((a) => a.role));
  for (const sy of f.synergy) {
    const S = SYNERGY[sy.key];
    for (const k of ['def', 'crit', 'steal', 'area', 'dmg', 'regen', 'slow', 'od']) if (S[k]) f.syn[k] = S[k][sy.lvl];
  }
  const C = f.cards, cdK = (C.has('reactor') ? 1 / 1.3 : 1) * (C.has('cmd') ? 0.65 : 1);
  for (const a of f.allies) {
    if (f.syn.crit) a.crit += f.syn.crit;
    if (f.syn.regen) a.regen += f.syn.regen;
    if (C.has('sharp')) a.crit += 0.12;
    if (C.has('nano')) a.regen += 0.01;
    if (C.has('rush')) { a.aspd *= 1.2; a.move *= 1.2; }
    if (C.has('shield')) a.barrier += Math.round(a.hpMax * 0.2);
    if (C.has('aegis')) aegis(a);
    for (const k of a.sk) k.cd = Math.round(k.cd * cdK * 10) / 10;
  }
  settle(f, true);
  spawn(f, w);
  if (f.goal) {
    // the target is the point of the babak: tougher than its share of the power pool, so it takes a real push
    for (const x of f.foes) if (x.k === GOAL_FOE[f.goal]) { x.goal = true; x.hp = x.hpMax = x.hpMax * GOAL_HP; }
    // BERTAHAN reinforcements copy the regular troops of the first wave
    if (f.goal === 'BERTAHAN') f.rein = f.foes.filter((x) => !x.boss).map((x) => ({ k: x.k, hp: x.hpMax / (x.elite ? 1.7 : 1), per: x.perSec / (x.elite ? 1.25 : 1) }));
  }
  return f;
}

// what a part skill does on the lane battlefield (the label on its button)
function skType(s) {
  if (s.heal) return 'heal';
  if (s.buff) return 'buff';
  if (s.jam) return 'emp';
  if (s.target === 'self') return s.guard ? 'guard' : 'shield';
  if (s.channel) return 'beam';
  if (s.chain) return 'chain';
  if (s.target === 'all') return 'aoe';
  if (s.target === 'rand' || (s.hits || 0) > 1) return 'salvo';
  if (s.pierce || s.line) return 'pierce';
  if (s.melee) return 'slash';
  if (s.area) return 'aoe';
  return 'strike';
}
export const SK_LABEL = { heal: 'PERBAIKI', buff: 'BUFF', emp: 'EMP', guard: 'TAHAN', shield: 'PERISAI', beam: 'BEAM', chain: 'RANTAI', aoe: 'AREA', salvo: 'SALVO', pierce: 'TEMBUS', slash: 'TEBAS', strike: 'SERANG' };

function mkFoe(f, k, hp, perSec, n, o = {}) {
  const ai = AI[k] || AI.trooper, d = FOES[k] || FOES.trooper;
  const lane = o.lane ?? n % LANES;
  const foe = {
    side: 'foe', id: `f${f.seq++}`, k, name: d.name, armor: d.armor, ai, lane, y: lane, ty: lane, ph: R() * 6,
    x: o.x ?? 106 + n * 7, stop: o.stop ?? rnd(ai.stop[0], ai.stop[1]), st: 'walk', hp, hpMax: hp, perSec, aspd: 0.9 * (1 - (f.syn.slow || 0)), atkT: 1 + R(),
    actT: ((ai.T || 9) / (1 - (f.syn.slow || 0))) * rnd(0.4, 0.8), dodge: d.dodge || 0, alive: true, spd: ai.spd, boss: false, big: !!d.boss, air: !!ai.air, stun: 0, kick: 0, flash: 0, elite: false,
  };
  if (o.elite) { foe.elite = true; foe.hp = foe.hpMax = hp * 1.7; foe.perSec *= 1.25; foe.name = `${d.name} ELIT`; }
  f.foes.push(foe);
  return foe;
}

// One wave on the road, using the old power budget (hp/atk shares per enemy type).
function spawn(f, w) {
  const list = w.foes.map((k) => ({ k, ...FOES[k] }));
  const X = MIX[w.type] || MIX.SERBU;
  const hpW = list.reduce((a, d) => a + d.hp, 0), atkW = list.reduce((a, d) => a + d.atk, 0);
  // campaign only: Infinite (weekly leaderboard) and World Boss (shared online pool, damage to the
  // escorts counts) keep their own numbers
  const ft = f.raid || f.endless ? { hp: 1, atk: 1, boss: 1 } : FT, bk = w.foes.includes('boss') ? ft.boss : 1;
  const totalHp = w.enemy * TUNE.hp * X.hp * ft.hp * bk, totalAtk = w.enemy * TUNE.atk * X.atk * ft.atk * bk;
  const eliteP = Math.min(0.2, 0.04 + 0.03 * f.wave);
  let n = 0;
  for (const d of list) {
    const hp = Math.max(8, Math.round((totalHp * d.hp) / hpW));
    const per = atkW ? (totalAtk * d.atk) / atkW : 0;
    if (d.k === 'boss') {
      const foe = mkFoe(f, 'boss', hp, per, 0, { lane: 1, x: 112, stop: 80 });
      foe.boss = true;
      // two breakable parts: the cannon drives the lane strikes, the pod drives the 2-lane barrage
      foe.parts = [
        { key: 'gun', name: 'MERIAM', hpMax: hp * 0.22, hp: hp * 0.22, broken: false, dx: -0.2, dy: 0.5, T: 6.5, t: 4 },
        { key: 'pod', name: 'POD MISIL', hpMax: hp * 0.22, hp: hp * 0.22, broken: false, dx: 0.08, dy: 0.66, T: 10, t: 8 },
      ];
      if (f.raid) Object.assign(foe, { hpMax: f.raid.max, hp: f.raid.hp, name: f.raid.name, raidBoss: true });
      f.boss = foe;
      continue;
    }
    mkFoe(f, d.k, hp, per, n, { elite: !d.boss && d.k !== 'gen' && R() < eliteP });
    n++;
  }
}

const liveA = (f) => f.allies.filter((a) => a.alive);
// ---- mission cards ----
const SEA = { gunboat: 1, frigate: 1 };
const aegis = (a) => { a.hp = Math.min(a.hpMax, a.hp + a.hpMax * 0.3); a.barrier = Math.max(a.barrier, Math.round(a.hpMax * 0.3)); a.barT = 0; };
// someone of the squad stands ahead of `a` in its lane -> a is in the back row
const backRow = (f, a) => liveA(f).some((z) => z !== a && z.lane === a.lane && z.x > a.x + 1);
// damage multiplier from cards for a hit by ally `a` on enemy `x`
function cardDmg(f, a, x) {
  const C = f.cards;
  if (!C.size || !a) return 1;
  let k = 1;
  if (C.has('sniper')) k *= backRow(f, a) ? 1.25 : 1.12;
  if (C.has('tight')) k *= 1 + 0.08 * Math.min(3, liveA(f).filter((z) => z !== a && Math.abs(z.lane - a.lane) === 1).length);
  if (C.has('caliber') && (x.armor === 'lapis' || x.armor === 'berat')) k *= 1.25;
  if (C.has('hunter') && (x.air || SEA[x.k])) k *= 1.4;
  if (C.has('exec') && x.hp < x.hpMax * 0.3) k *= 1.45;
  if (C.has('fury')) k *= 1.3;
  return k;
}
const odGain = (f, v) => { f.od = Math.min(OD_MAX, f.od + v * (f.cards.has('surge') ? 1.4 : 1) * (1 + (f.syn.od || 0))); };
// v2.16 class / role / synergy damage multipliers for ally `a` hitting enemy `x`
const hasLink = (f, a, role) => !!a && liveA(f).some((z) => z !== a && z.role === role && Math.abs(z.lane - a.lane) <= 1);
function roleDmg(f, a, x, o) {
  let k = 1 + (f.syn.dmg || 0);
  if (o.area && f.syn.area) k *= 1 + f.syn.area;
  if (!a) return k;
  if (o.melee && a.meleeX > 1) k *= a.meleeX; // MECHA: LENGAN ARTIKULASI
  if (a.role === 'ASSASSIN' && (x.st === 'lock' || liveA(f).some((z) => z !== a && z.lane === laneOf(x)))) k *= 1.2; // WEAKPOINT HUNTER
  if (a.role === 'BRAWLER' && (o.melee || x.x <= 68)) k *= 1.15; // CLOSE QUARTERS
  if (a.role === 'ARTILLERY' && o.area) k *= 1.1; // SIEGE CALCULATION
  if (hasLink(f, a, 'COMMANDER')) k *= 1.1; // TACTICAL LINK
  return k;
}
function airImmune(f, a) {
  if (a.flyTxtT <= 0) { a.flyTxtT = 1.2; f.fx.push({ k: 'txt', x: a.x, y: a.y, h: 0.44, s: 'TERBANG!', c: '#45e3ff', ttl: 0.8 }); }
}
// formation: gentle echelon; dynamic spacing keeps up to 5 machines inside the left edge of the
// road. Recomputed every step as lanes change. Vanguards out fighting are not in it.
const LANE_X = [31, 28, 25];
const front_ = (a) => (a.role === 'TANKER' ? 2 : 0) + (a.van ? 1 : 0);
function formX(f) {
  const out = new Map();
  for (let l = 0; l < LANES; l++) {
    // a TANKER always takes the front spot of its lane
    const inL = liveA(f).filter((a) => a.lane === l && !a.eng).sort((p, q) => front_(q) - front_(p));
    const sp = inL.length <= 1 ? 0 : Math.min(10, (LANE_X[l] - 8) / (inL.length - 1));
    inL.forEach((a, r) => out.set(a, LANE_X[l] - r * sp));
  }
  return out;
}
function settle(f, snap) {
  // back to the line at walking pace (no teleport after a vanguard fight)
  for (const [a, tx] of formX(f)) a.x = snap ? tx : a.x + clamp((tx - a.x) * DT * 3, -DT * 30, DT * 30);
}
const liveF = (f) => f.foes.filter((x) => x.alive);
const onRoad = (x) => x.x < 100 && x.x > -4;
export const laneOf = (x) => (x.boss ? 1 : clamp(Math.round(x.y), 0, LANES - 1));
const inLane = (x, l) => x.boss || laneOf(x) === l;
const foeById = (f, id) => f.foes.find((x) => x.id === id);
// shot heights (share of the stage height above the lane's feet line)
const hOf = (u) => (u.side === 'ally' ? 0.2 : u.boss ? 0.32 : u.air ? 0.26 : 0.12);

export function moveTo(f, a, lane) {
  lane = clamp(lane, 0, LANES - 1);
  if (!a.alive || lane === a.lane || f.over || a.stun > 0) return false;
  // dodging out of a strike or a lock-on in its last moment pays OD
  const late = f.tele.some((z) => z.lane === a.lane && z.t < 0.7) || f.aims.some((z) => z.lane === a.lane && z.t < 0.7);
  const safe = !f.tele.some((z) => z.lane === lane) && !f.aims.some((z) => z.lane === lane);
  if (late && safe && f.t > 0) { f.od = Math.min(OD_MAX, f.od + 6); f.fx.push({ k: 'txt', x: a.x, y: a.lane, h: 0.42, s: 'NGINDAR!', c: '#5bff9b', ttl: 0.9 }); f.ev.push({ t: 'perfect' }); }
  a.y0 = a.y; a.lane = lane;
  a.mT0 = a.mT = 0.32 * (1.2 / Math.max(0.6, a.move || 1.2));
  a.beam = null;
  return true;
}
export function focus(f, id) { f.focus = f.focus === id ? null : id; return true; }

// telegraphed strike on a lane; auto squads usually step out of it
function strike(f, lane, dmg, src, T = 1.6) {
  if (f.tele.some((z) => z.lane === lane)) return;
  T *= f.phase2 ? 0.82 : 1;
  f.tele.push({ lane, t: T, T, dmg, src: src.id, ground: !src.boss });
  f.ev.push({ t: 'tele' });
  autoDodge(f, lane, T);
}
// lock-on: sniper shot, brute/mini charge, drone dive or jet strafe on one lane
function aim(f, x, kind, lane, T, dmg = 0) {
  f.aims.push({ src: x.id, kind, lane, t: T, T, dmg });
  x.st = 'lock';
  f.ev.push({ t: kind === 'snipe' ? 'lock' : 'tele' });
  autoDodge(f, lane, T);
}
function autoDodge(f, lane, T) {
  if (f.auto) for (const a of liveA(f)) if (a.lane === lane && R() < 0.7) a.dodgeIn = T * (0.25 + R() * 0.35);
}
const safeLane = (f, from) => {
  const bad = new Set([...f.tele.map((z) => z.lane), ...f.aims.map((z) => z.lane)]);
  return [from - 1, from + 1, from - 2, from + 2].find((l) => l >= 0 && l < LANES && !bad.has(l)) ?? from;
};
// the lane with the most of the squad in it
const busyLane = (f) => {
  const n = [0, 0, 0];
  for (const a of liveA(f)) n[a.lane]++;
  return n.indexOf(Math.max(...n));
};
// v2.15 roles on the road: a TANKER pulls fire from its own and the next lane (TAUNT share of the
// shots aimed at a neighbouring lane, all boss shots), snipers hunt the most fragile machine
const TAUNT = 0.5;
const tankFor = (al, lane) => al.filter((a) => a.role === 'TANKER' && Math.abs(a.lane - lane) <= 1).sort((p, q) => Math.abs(p.lane - lane) - Math.abs(q.lane - lane))[0];
const frontAlly = (f, lane) => liveA(f).filter((a) => a.lane === lane).sort((p, q) => q.x - p.x)[0];

function hurtAlly(f, a, d, src) {
  if (!a.alive) return;
  if (src !== 'blast' && R() < a.dodge) { f.fx.push({ k: 'txt', x: a.x, y: a.y, h: 0.36, s: 'MISS', c: '#c9d2da', ttl: 0.6 }); return; }
  if (f.jamT > 0) d *= 0.65;
  if (a.role === 'TANKER') d *= 0.85; // PELAT BERLAPIS
  if (f.syn.def) d *= 1 - f.syn.def; // TANKER synergy
  if (f.cards.has('plate') && !backRow(f, a)) d *= 0.8;
  if (f.cards.has('fury')) d *= 1.1;
  if (a.guard > 0) { d *= 0.4; f.ev.push({ t: 'block' }); }
  // directional arm shield absorbs frontal (non-blast) hits before barrier/HP
  if (a.sh > 0 && src !== 'blast') {
    const s = Math.min(a.sh, d); a.sh -= s; d -= s; a.shWait = a.shFast ? 3 : 5;
    if (!d) { f.ev.push({ t: 'block' }); return; }
  }
  if (a.barrier > 0) { const s = Math.min(a.barrier, d); a.barrier -= s; d -= s; if (!d) { f.ev.push({ t: 'block' }); return; } }
  a.hp -= d; a.kick = 0.15; a.flash = 0.12;
  f.fx.push({ k: 'num', x: a.x, y: a.y, h: 0.34, v: d, c: '#ff6a6a', ttl: 0.7 });
  if (f.cards.has('thorns') && src && typeof src === 'object') {
    const by = src.side === 'foe' && src.k ? src : foeById(f, src.from);
    if (by?.alive) hurtFoe(f, a, by, d * 0.25, { sure: true, quiet: true, noCard: true });
  }
  if (a.hp <= 0 && f.cards.has('phoenix') && !f.phx) {
    f.phx = true; a.hp = a.hpMax * 0.5; a.stun = 0;
    f.fx.push({ k: 'txt', x: a.x, y: a.y, h: 0.44, s: 'BANGKIT!', c: '#ffd34a', ttl: 1.2 }, { k: 'pulse', x: a.x, y: a.y, c: '#ffd34a', ttl: 0.6 });
    f.ev.push({ t: 'heal' });
    return;
  }
  if (a.hp <= 0) {
    a.hp = 0; a.alive = false; f.lost++; a.beam = null;
    f.ev.push({ t: 'boom', big: false }); f.fx.push({ k: 'boom', x: a.x, y: a.y, h: 0.18, big: true, id: a.id, ttl: 0.7 });
    if (f.cards.has('boom')) {
      // the wreck goes off: 300% of its attack to enemies close by, this lane and the next ones
      f.fx.push({ k: 'boom', x: a.x + 6, y: a.y, h: 0.1, big: true, ttl: 0.9 });
      for (const x of liveF(f)) if (onRoad(x) && Math.abs(laneOf(x) - a.lane) <= 1 && Math.abs(x.x - a.x) < 22) hurtFoe(f, a, x, a.atk * f.atkK * 3, { sure: true, skill: true, noCard: true });
    }
  }
}

// one hit on an enemy: armour type, generator shield, boss parts, combo, drops
function hurtFoe(f, a, x, d, o = {}) {
  if (!x.alive) return 0;
  const foeDodge = x.dodge * (hasLink(f, a, 'COMMANDER') ? 0.5 : 1);
  if (!x.boss && !o.sure && R() < foeDodge) { f.fx.push({ k: 'txt', x: x.x, y: x.y, h: hOf(x) + 0.14, s: 'MISS', c: '#c9d2da', ttl: 0.5 }); return 0; }
  const tm = typeMult(o.dmg, x.armor);
  d *= tm * (f.buffT > 0 ? 1 + f.buff : 1) * (f.powT > 0 ? 1.4 : 1) * (o.noCard ? 1 : cardDmg(f, a, x)) * roleDmg(f, a, x, o);
  const shielded = f.shieldOn && x.k !== 'gen';
  if (shielded) d *= 0.5;
  const part = x.parts && f.target && x.parts.find((p) => p.key === f.target && !p.broken);
  if (part) {
    part.hp -= d; x.hp -= d * 0.5;
    if (part.hp <= 0) {
      part.hp = 0; part.broken = true; f.broken++; f.target = null;
      if (!x.raidBoss) x.hp -= x.hpMax * 0.08;
      x.stun = 2.2;
      f.tele = f.tele.filter((z) => z.src !== x.id || z.part !== part.key);
      f.ev.push({ t: 'break', name: part.name }); f.fx.push({ k: 'boom', x: x.x, y: 1, h: 0.4, big: true, ttl: 0.9 });
    }
  } else x.hp -= d;
  x.kick = 0.12; x.flash = 0.08;
  if (o.stun && R() < o.stun) { x.stun = Math.max(x.stun, 0.7 * (a?.role === 'DISRUPTOR' ? 1.2 : 1)); f.ev.push({ t: 'stun' }); }
  if (o.knock && !x.boss && !x.big) x.x = Math.min(99, x.x + o.knock * 6);
  if (!o.quiet || o.crit || tm !== 1) f.fx.push({ k: 'num', x: x.x, y: laneOf(x), h: hOf(x) + 0.1, v: d, crit: o.crit, tag: shielded ? 'shield' : tm > 1 ? 'weak' : tm < 1 ? 'tough' : '', ttl: o.crit ? 0.9 : 0.7 });
  if (a) f.dealt[a.id] = (f.dealt[a.id] || 0) + d;
  f.dealtAll += d;
  if (a?.alive && f.cards.has('vamp')) a.hp = Math.min(a.hpMax, a.hp + d * 0.1);
  if (a?.alive && f.syn.steal && o.melee) a.hp = Math.min(a.hpMax, a.hp + d * f.syn.steal);
  odGain(f, (o.crit ? 1.4 : 0.9) * (o.skill ? 0.5 : 1));
  if (f.boss === x && !f.phase2 && (x.raidBoss ? f.t > f.tLimit / 2 : x.hp < x.hpMax * 0.5)) { f.phase2 = true; f.ev.push({ t: 'rage' }); }
  if (x.hp <= 0) kill(f, x);
  return d;
}
function kill(f, x, credit = true) {
  x.hp = 0; x.alive = false;
  if (f.focus === x.id) f.focus = null;
  f.aims = f.aims.filter((z) => z.src !== x.id);
  if (x.goal && f.goal && !f.over) { f.fx.push({ k: 'txt', x: x.x, y: laneOf(x), h: hOf(x) + 0.2, s: 'TARGET HANCUR!', c: '#5bff9b', ttl: 1.4 }); f.ev.push({ t: 'goal' }); f.goalWin = true; }
  f.ev.push({ t: 'boom', big: x.boss || x.big }); f.fx.push({ k: 'boom', x: x.x, y: laneOf(x), h: hOf(x), big: x.boss || x.big, id: x.id, ttl: 0.9 });
  if (!credit) return;
  f.kills++;
  f.combo = f.t - f.lastKill < 3 ? f.combo + 1 : 1;
  f.lastKill = f.t; f.bestCombo = Math.max(f.bestCombo, f.combo);
  if (f.combo >= 5 && f.combo % 5 === 0) f.ev.push({ t: 'combo', n: f.combo });
  odGain(f, 6 * (1 + Math.min(10, f.combo) * 0.08));
  if (f.endless) f.score += Math.round(10 * (FOES[x.k]?.hp || 1) * (1 + 0.1 * (f.wave - 1)) * (1 + Math.min(10, f.combo) * 0.05));
  if (!x.boss && (x.elite || R() < 0.14)) f.drops.push({ id: f.seq++, kind: pick(DROPS), x: clamp(x.x, 44, 92), y: laneOf(x), t: 0, ttl: 9 });
}

export function collect(f, id) {
  const d = f.drops.find((z) => z.id === id);
  if (!d || f.over) return false;
  f.drops = f.drops.filter((z) => z !== d);
  if (d.kind === 'repair') { for (const a of liveA(f)) a.hp = Math.min(a.hpMax, a.hp + a.hpMax * 0.12); }
  else if (d.kind === 'od') f.od = Math.min(OD_MAX, f.od + 25);
  else f.powT = 6;
  f.fx.push({ k: 'txt', x: d.x, y: d.y, h: 0.2, s: d.kind === 'repair' ? 'PERBAIKAN +12%' : d.kind === 'od' ? 'OD +25' : 'DAMAGE +40%', c: d.kind === 'repair' ? '#5bff9b' : d.kind === 'od' ? '#45e3ff' : '#ffd34a', ttl: 1.1 });
  f.ev.push({ t: 'pickup' });
  return true;
}

// ---- projectiles ----
function shoot(f, p) {
  p.id = f.seq++; p.t = 0; p.x0 = p.x; p.y0 = p.y;
  p.T = p.lob ? p.lob : Math.max(0.06, Math.abs(p.tx - p.x) / (PSPD[p.kind] || 80));
  f.pr.push(p);
}
// nearest enemy in the same lane (full damage), else the focus target / nearest anywhere (cross-lane fire, weaker)
function pickFoe(f, a) {
  const road = liveF(f).filter(onRoad);
  if (!road.length) return null;
  const fo = f.focus && road.find((x) => x.id === f.focus);
  if (fo) return { x: fo, k: inLane(fo, a.lane) ? 1 : 0.85 };
  const same = road.filter((x) => inLane(x, a.lane)).sort((p, q) => p.x - q.x)[0];
  if (same) return { x: same, k: 1 };
  const any = road.sort((p, q) => Math.abs(laneOf(p) - a.lane) - Math.abs(laneOf(q) - a.lane) || p.x - q.x)[0];
  return { x: any, k: a.kelas === 'WARSHIP' || f.syn.dmg ? 0.8 : 0.6 };
}
const aimY = (x) => (x.boss ? 1 : x.y);
// all enemies on a lane past x (piercing shots)
const laneFoes = (f, lane, x0) => liveF(f).filter((x) => onRoad(x) && inLane(x, lane) && x.x > x0);

function hitscan(f, a, kind, x, d, o) {
  f.fx.push({ k: kind, x1: a.x + 4, y1: a.y, h1: 0.2, x2: x.x, y2: aimY(x), h2: hOf(x), crit: o.crit, ttl: kind === 'beam' ? 0.12 : kind === 'arc' ? 0.16 : 0.12 });
  hurtFoe(f, a, x, d, o);
}

// basic shot of an ally, shaped by its weapon
function fireBasic(f, a) {
  const p = pickFoe(f, a);
  if (!p) return false;
  const W = a.W || {}, hits = W.hits || 1, kind = a.shot;
  const stable = a.role === 'MARKSMAN' && a.mT <= 0; // STABLE AIM
  const crit = R() < a.crit + (stable ? 0.1 : 0);
  const base = (a.atk * f.atkK * a.bm * p.k * (crit ? 1.8 : 1)) / hits;
  const baseSplash = W.area ? 9 * W.area : kind === 'grenade' || kind === 'plasma' ? 8 : 0;
  const splash = a.role === 'ARTILLERY' ? (baseSplash ? baseSplash * 1.15 : !INSTANT[kind] ? 5 : 0) : baseSplash;
  const o = { crit, dmg: a.dmg, stun: W.stun, knock: W.knock ? W.knock : 0, sure: W.sure || stable, quiet: hits > 1, melee: !!W.melee, area: splash > 0 };
  if (kind === 'rail' || W.line) {
    // piercing line through every enemy on the lane
    const tgt = laneFoes(f, laneOf(p.x), a.x).sort((m, n) => m.x - n.x);
    if (kind === 'rail' || INSTANT[kind]) {
      f.fx.push({ k: kind === 'rail' ? 'rail' : 'snipe', x1: a.x + 4, y1: a.y, h1: 0.2, x2: 104, y2: aimY(p.x), h2: hOf(p.x), ttl: 0.18 });
      (tgt.length ? tgt : [p.x]).forEach((x, i) => hurtFoe(f, a, x, base * (i ? 0.7 : 1), o));
      return true;
    }
  }
  if (INSTANT[kind]) {
    hitscan(f, a, kind, p.x, base, o);
    if (kind === 'arc') {
      // lightning jumps to up to 2 more enemies
      let from = p.x;
      for (const x of liveF(f).filter((z) => onRoad(z) && z !== p.x).sort((m, n) => Math.hypot(m.x - from.x, (m.y - from.y) * 12) - Math.hypot(n.x - from.x, (n.y - from.y) * 12)).slice(0, W.chain || 2)) {
        f.fx.push({ k: 'arc', x1: from.x, y1: aimY(from), h1: hOf(from), x2: x.x, y2: aimY(x), h2: hOf(x), ttl: 0.2 });
        hurtFoe(f, a, x, base * 0.6, { ...o, quiet: true });
        from = x;
      }
    }
    return true;
  }
  const pellets = kind === 'pellet' ? 3 : hits;
  for (let i = 0; i < pellets; i++) {
    shoot(f, {
      side: 'ally', kind, from: a.id, to: p.x.id, x: a.x + 4, y: a.y, tx: p.x.x, ty: aimY(p.x), h0: 0.2, h1: hOf(p.x), dmg: kind === 'pellet' ? base / 3 : base, o,
      delay: i * (kind === 'pellet' ? 0 : 0.08), spread: kind === 'pellet' ? (i - 1) * 0.12 : 0, lob: kind === 'grenade' ? 0.55 : 0, splash,
    });
  }
  a.muzzle = 0.06;
  return true;
}

// ---- vanguard: melee machines leave the line to meet the enemy in their lane ----
// the enemy a vanguard goes for: the focus target if it is in its lane, else the nearest one
function vanTarget(f, a) {
  const ok = (x) => onRoad(x) && inLane(x, a.lane) && (!x.air || a.air) && x.x < (x.boss ? 100 : ENGAGE_X) && (x.st === 'walk' || x.st === 'stand' || x.st === 'lock' || x.st === 'back');
  const fo = f.focus && liveF(f).find((x) => x.id === f.focus);
  if (fo && ok(fo)) return fo;
  return liveF(f).filter(ok).sort((p, q) => p.x - q.x)[0] || null;
}
// where a vanguard stands to hit x
const meleeSpot = (a, x) => x.x - (x.boss ? a.reach + 9 : a.reach);
function meleeHit(f, a, x) {
  const W = a.W || {}, hits = W.hits || 1;
  const crit = R() < a.crit;
  const base = (a.atk * f.atkK * a.bm * MELEE_K * (crit ? 1.8 : 1)) / hits;
  const o = { crit, dmg: a.dmg, stun: W.stun, knock: W.knock || 0, sure: !!W.sure, quiet: hits > 1, melee: true };
  for (let i = 0; i < hits; i++) hurtFoe(f, a, x, base, o);
  // cleave (scythe, ram, axe...) hits the ones next to the target, a thrust (lance, trident) the ones behind
  const near = W.cleave ? 9 * W.cleave : W.line ? 0 : 4;
  for (const z of liveF(f)) {
    if (z === x || !onRoad(z) || !inLane(z, laneOf(x)) || (z.air && !a.air)) continue;
    const d = z.x - x.x;
    if (Math.abs(d) < near) hurtFoe(f, a, z, base * hits * 0.5, { ...o, quiet: true });
    else if (W.line && d > 0 && d < 10 * W.line) hurtFoe(f, a, z, base * hits * 0.7, { ...o, quiet: true });
  }
  if (W.pull && x.alive && !x.boss && !x.big) x.x = Math.max(a.x + a.reach - 1, x.x - 4);
  a.lunge = 0.2;
  f.fx.push({ k: 'swing', x: a.x + a.reach * 0.75, y: a.y, h: 0.2, big: crit, dmg: a.dmg, ttl: 0.24 });
  f.ev.push({ t: 'melee', big: crit });
}
// returns true when the vanguard is busy (moving to or fighting an enemy) this step
function stepVan(f, a) {
  const x = vanTarget(f, a);
  if (!x) { a.eng = null; return false; }
  a.eng = x.id;
  const goal = Math.max(a.x - 1.5, Math.min(meleeSpot(a, x), ENGAGE_X - 2));
  const spd = 30 * Math.max(0.7, a.move || 1);
  if (a.x < goal - 0.8) { a.x = Math.min(goal, a.x + spd * DT); return true; }
  if (a.x > meleeSpot(a, x) + 1.5) a.x = Math.max(meleeSpot(a, x), a.x - spd * 0.6 * DT); // enemy got pushed back closer
  if ((a.atkT -= DT) <= 0) { a.atkT = 1 / a.aspd; meleeHit(f, a, x); }
  return true;
}

// ---- skills ----
export function useSkill(f, a, i) {
  const sk = a?.sk[i];
  if (!sk || !a.alive || sk.t > 0 || f.over) return false;
  const s = sk.s, ty = sk.type, pw = a.atk * f.atkK * (s.mult || 1.4) * SKILL_X;
  const road = liveF(f).filter(onRoad);
  const debuffK = a.role === 'DISRUPTOR' ? 1.2 : 1; // SIGNAL LEECH
  const splashK = a.role === 'ARTILLERY' ? 1.15 : 1; // SIEGE CALCULATION
  const o = { dmg: s.dmg || a.dmg, skill: true, sure: s.sure, stun: s.stun, knock: s.knock, melee: ty === 'slash' || !!s.melee, area: ty === 'aoe' || ty === 'salvo' || !!s.area };
  if (ty === 'heal') {
    const t = liveA(f).sort((p, q) => p.hp / p.hpMax - q.hp / q.hpMax)[0];
    t.hp = Math.min(t.hpMax, t.hp + t.hpMax * (s.heal || 0.3));
    f.fx.push({ k: 'heal', x: t.x, y: t.y, ttl: 0.8 }, { k: 'txt', x: t.x, y: t.y, h: 0.44, s: `+${Math.round(t.hpMax * (s.heal || 0.3))}`, c: '#5bff9b', ttl: 0.9 });
    f.ev.push({ t: 'heal' });
  } else if (ty === 'buff') {
    f.buffT = 2 * (s.turns || 2); f.buff = s.buff || 0.35;
    f.fx.push({ k: 'pulse', x: a.x, y: a.y, c: '#ffd34a', ttl: 0.6 });
    f.ev.push({ t: 'skill' });
  } else if (ty === 'emp') {
    f.jamT = 2 * (s.turns || 2) * debuffK;
    f.tele.length = 0; f.aims.length = 0;
    for (const x of road) { if (x.st === 'lock') x.st = 'stand'; x.stun = Math.max(x.stun, 0.6 * debuffK); }
    f.fx.push({ k: 'emp', x: a.x, y: a.y, ttl: 0.7 });
    f.ev.push({ t: 'emp' });
  } else if (ty === 'shield' || ty === 'guard') {
    if (ty === 'guard') a.guard = 3;
    a.barrier = Math.round(a.hpMax * (s.barrier || 0.3)); a.barT = 6;
    f.fx.push({ k: 'shield', x: a.x, y: a.y, ttl: 0.6 });
    f.ev.push({ t: 'guard' });
  } else {
    if (!road.length) return false;
    const p = pickFoe(f, a), t = p.x;
    if (ty === 'beam') {
      a.beam = { t: 1.6, lane: a.lane, dps: pw / 1.6, o }; f.ev.push({ t: 'beam' });
    } else if (ty === 'pierce') {
      const lane = laneOf(t);
      f.fx.push({ k: 'rail', x1: a.x + 4, y1: a.y, h1: 0.2, x2: 104, y2: aimY(t), h2: hOf(t), big: true, ttl: 0.35 });
      laneFoes(f, lane, a.x).forEach((x) => hurtFoe(f, a, x, pw, { ...o, sure: true }));
      f.ev.push({ t: 'rail' });
    } else if (ty === 'chain') {
      let from = { x: a.x + 4, y: a.y, side: 'ally' }, left = road.slice();
      for (let n = 0; n < 4 && left.length; n++) {
        const x = left.sort((m, q) => Math.hypot(m.x - from.x, (m.y - from.y) * 12) - Math.hypot(q.x - from.x, (q.y - from.y) * 12))[0];
        left = left.filter((z) => z !== x);
        f.fx.push({ k: 'arc', x1: from.x, y1: aimY(from), h1: hOf(from), x2: x.x, y2: aimY(x), h2: hOf(x), big: true, ttl: 0.35 });
        hurtFoe(f, a, x, pw * (n ? 0.6 : 1), { ...o, stun: 0.5 });
        from = x;
      }
      f.ev.push({ t: 'chain' });
    } else if (ty === 'aoe' || ty === 'salvo') {
      // missile / mortar rain: one projectile per target (salvo: random targets)
      const n = ty === 'salvo' ? Math.max(4, s.hits || 4) : road.length;
      const each = ty === 'salvo' ? pw / n * 1.4 : (pw * 0.75);
      for (let k = 0; k < n; k++) {
        const x = ty === 'salvo' ? pick(road) : road[k];
        shoot(f, { side: 'ally', kind: s.dmg === 'kin' ? 'shell' : 'missile', from: a.id, to: x.id, x: a.x + 2, y: a.y, tx: x.x, ty: aimY(x), h0: 0.3, h1: hOf(x), dmg: each, o, delay: k * 0.07, lob: 0.7 + R() * 0.25, splash: 7 * splashK, big: true });
      }
      f.ev.push({ t: 'launch' });
    } else if (ty === 'slash') {
      // energy wave down the lane, knocks everything back
      shoot(f, { side: 'ally', kind: 'slash', from: a.id, x: a.x + 4, y: a.y, tx: 104, ty: a.lane, h0: 0.16, h1: 0.16, dmg: pw, o: { ...o, knock: 1 }, pierceLane: true, big: true, hit: new Set() });
      f.ev.push({ t: 'dash' });
    } else {
      // heavy single strike (shell / plasma / rocket by weapon)
      const kind = a.shot === 'bullet' || a.shot === 'pellet' || a.shot === 'snipe' || a.shot === 'rail' ? 'shell' : a.shot === 'beam' || a.shot === 'laser' || a.shot === 'arc' ? 'plasma' : a.shot === 'slash' || a.shot === 'flame' ? 'slash' : a.shot;
      shoot(f, { side: 'ally', kind, from: a.id, to: t.id, x: a.x + 4, y: a.y, tx: t.x, ty: aimY(t), h0: 0.2, h1: hOf(t), dmg: pw * p.k, o, splash: 10 * splashK, big: true });
      f.ev.push({ t: 'skill' });
    }
  }
  sk.t = sk.cd;
  return true;
}

export function useOd(f) {
  if (f.od < OD_MAX || f.over) return false;
  f.od = 0;
  const al = liveA(f);
  // v2.15: was sum(atk)*5 on every enemy at once (a 5-machine squad wiped any wave);
  // now 2x the squad's attack, capped per enemy so it softens a wave instead of erasing it
  const pow = al.reduce((s, a) => s + a.atk, 0) * f.atkK * 2 * (f.cards.has('odstart') ? 1.5 : 1) * (f.cards.has('doom') ? 2 : 1);
  const road = liveF(f).filter(onRoad);
  // orbital strike: beams land one after another, nearest first; each follows its target and
  // deals its damage on impact (see step), so it hits where the enemy is now
  const capK = (f.cards.has('odstart') ? 1.5 : 1) * (f.cards.has('doom') ? 2 : 1);
  road.sort((p, q) => p.x - q.x).forEach((x, i) => f.ulti.push({ id: x.id, at: f.t + 0.25 + i * 0.12, pow, capK, by: al[0].id }));
  if (f.cards.has('doom')) for (const x of road) x.stun = Math.max(x.stun, 2.5);
  if (!road.length) f.fx.push({ k: 'orbital', x: 75, y: 1, h: 0.15, ttl: 0.7 });
  f.tele.length = 0; f.aims.length = 0;
  for (const x of road) if (x.alive && x.st === 'lock') x.st = 'stand';
  f.ev.push({ t: 'ulti' }); f.fx.push({ k: 'flash', ttl: 0.5 });
  return true;
}

// lane changes in flight (also used while the squad is just marching)
function glideOne(a) {
  if (a.mT > 0) { a.mT = Math.max(0, a.mT - DT); a.y = a.lane + (a.y0 - a.lane) * (a.mT / a.mT0); return true; }
  a.y = a.lane;
  return false;
}
export function glide(f) { for (const a of liveA(f)) glideOne(a); }
// lane set-up before the first babak: machines slide to their new spots, no time passes
export function prep(f) { glide(f); settle(f, false); }

// ---- enemies ----
// the machine blocking an enemy's lane: the one furthest forward in it (ground enemies only)
function blocker(f, x) {
  if (x.air || x.boss) return null;
  const l = laneOf(x);
  let b = null;
  for (const a of f.allies) if (a.alive && Math.abs(a.y - l) < 0.5 && a.x < x.x && (!b || a.x > b.x)) b = a;
  return b;
}
const holdX = (f, x) => { const b = blocker(f, x); return b ? Math.max(x.stop, b.x + GAP) : x.stop; };
// brutes: hit whoever stands in front of them, or go to the lane where the squad is
function brawl(f, x) {
  const b = blocker(f, x);
  if (b && x.x - b.x < GAP + 3) {
    if ((x.atkT -= DT) <= 0) {
      x.atkT = 1 / Math.max(0.2, x.aspd);
      hurtAlly(f, b, (x.perSec / x.aspd) * (f.auraOn && x.k !== 'cmdr' ? 1.25 : 1), x);
      x.lunge = 0.2;
      f.fx.push({ k: 'swing', x: b.x + 3, y: b.y, h: 0.2, foe: true, ttl: 0.22 });
      f.ev.push({ t: 'melee', foe: true });
    }
    return true;
  }
  if (!b) {
    const al = liveA(f).filter((a) => !a.air);
    const t = al.sort((p, q) => Math.abs(p.lane - laneOf(x)) - Math.abs(q.lane - laneOf(x)))[0];
    if (t && t.lane !== laneOf(x)) x.ty = t.lane;
  }
  return false;
}
function foeShoot(f, x) {
  const al = liveA(f);
  if (!al.length) return;
  const lane = laneOf(x);
  const guard = al.find((a) => a.guard > 0), tank = tankFor(al, lane);
  const t = guard || (tank && (x.boss || tank.lane === lane || R() < TAUNT) ? tank : null) || al.filter((a) => x.boss || a.lane === lane).sort((p, q) => q.x - p.x)[0] || al.sort((p, q) => Math.abs(p.lane - lane) - Math.abs(q.lane - lane))[0];
  const kind = x.ai.gun, n = x.ai.n || 1;
  const dmg = ((x.perSec / x.aspd) * (f.auraOn && x.k !== 'cmdr' ? 1.25 : 1)) / n;
  for (let i = 0; i < n; i++) {
    shoot(f, {
      side: 'foe', kind, from: x.id, x: x.x - 3, y: x.boss ? 1 : x.y, tx: t.x, ty: t.lane, h0: hOf(x), h1: 0.18, dmg, air: x.air,
      delay: i * (kind === 'bullet' ? 0.1 : 0.22), lob: kind === 'mortar' ? 1.3 : 0, splash: kind === 'mortar' ? 10 : 0,
    });
  }
  f.ev.push({ t: 'shot', side: 'foe', kind: x.k });
}
function special(f, x) {
  const act = x.ai.act, al = liveA(f);
  if (!al.length) return;
  if (act === 'barrage') strike(f, busyLane(f), x.perSec * 3.2, x);
  else if (act === 'aim') { const soft = al.filter((a) => a.role !== 'TANKER').sort((p, q) => p.hpMax - q.hpMax)[0]; const t = soft && R() < 0.7 ? soft : pick(al); aim(f, x, 'snipe', t.lane, 1.6, x.perSec * x.ai.T * 0.9); }
  else if (act === 'charge') { x.ty = x.y = busyLane(f); aim(f, x, 'charge', laneOf(x), 1); }
  else if (act === 'dive') { const t = pick(al); x.ty = t.lane; aim(f, x, 'dive', t.lane, 0.9); }
  else if (act === 'strafe') { const t = pick(al); x.ty = x.y = t.lane; aim(f, x, 'strafe', t.lane, 1.2); }
  else if (act === 'hop') { const l = [0, 1, 2].filter((v) => v !== laneOf(x)); x.ty = pick(l); }
}
// a lock-on runs out: the move happens
function resolveAim(f, z) {
  const x = foeById(f, z.src);
  if (!x?.alive) return;
  if (z.kind === 'snipe') {
    x.st = 'stand';
    const t = frontAlly(f, z.lane);
    f.fx.push({ k: 'esnipe', x1: x.x - 2, y1: laneOf(x), h1: hOf(x) + 0.04, x2: t ? t.x : -5, y2: z.lane, h2: 0.2, ttl: 0.2 });
    f.ev.push({ t: 'shot', side: 'foe', kind: 'sniper' });
    if (t) hurtAlly(f, t, z.dmg, x);
  } else x.st = z.kind === 'charge' ? 'charge' : z.kind;
  if (z.kind === 'strafe') x.hitSet = new Set();
}
function stepFoe(f, x) {
  x.kick = Math.max(0, x.kick - DT); x.flash = Math.max(0, x.flash - DT);
  if (x.stun > 0) { x.stun -= DT; return; }
  const ai = x.ai;
  if (ai.weave && x.st === 'stand') x.ty = clamp(x.lane + Math.sin(f.t * 1.1 + x.ph) * 1.05, 0, LANES - 1);
  if (x.y !== x.ty) x.y += clamp(x.ty - x.y, -DT * 2.4, DT * 2.4);
  const al = liveA(f);
  x.lunge = Math.max(0, (x.lunge || 0) - DT);
  if (x.st === 'walk') {
    // brutes pick the lane where the squad stands while they are still coming
    if (ai.melee && !blocker(f, x)) { const t = liveA(f).sort((p, q) => Math.abs(p.lane - x.y) - Math.abs(q.lane - x.y))[0]; if (t) x.ty = t.lane; }
    const lim = holdX(f, x); x.x -= x.spd * DT; if (x.x <= lim) { x.x = lim; x.st = 'stand'; }
  }
  else if (x.st === 'charge') {
    x.x -= 44 * DT;
    const lane = laneOf(x);
    const t = al.find((a) => !a.air && Math.abs(a.y - lane) < 0.45 && x.x <= a.x + 7);
    if (!t) for (const a of al) if (a.air && Math.abs(a.y - lane) < 0.45 && Math.abs(x.x - a.x) < 6) airImmune(f, a);
    if (t) {
      // a TANKER or a guarding machine takes the charge and stops it cold
      const hold = t.role === 'TANKER' || t.guard > 0;
      hurtAlly(f, t, x.perSec * 3.5 * (hold ? 0.6 : 1), x);
      if (!hold) t.stun = Math.max(t.stun, 0.6 * (t.stunK ?? 1));
      t.kick = 0.4;
      if (hold) { x.stun = 1.2; f.fx.push({ k: 'txt', x: t.x, y: t.lane, h: 0.46, s: 'DITAHAN!', c: '#ffd34a', ttl: 0.9 }); f.ev.push({ t: 'block' }); }
      x.st = x.ai.melee ? 'stand' : 'back'; x.x = Math.max(x.x, t.x + GAP); f.fx.push({ k: 'boom', x: t.x + 4, y: t.lane, h: 0.12, ttl: 0.5 }); f.ev.push({ t: 'knock' });
    } else if (x.x < 8) x.st = 'back';
  } else if (x.st === 'back') { x.x += 26 * DT; if (x.x >= x.stop) { x.x = x.stop; x.st = 'stand'; } }
  else if (x.st === 'stand' && !x.air && !x.boss) {
    // the machine in the way stepped back or fell: keep coming
    const lim = holdX(f, x);
    if (x.x > lim + 1.5) x.st = 'walk';
    else if (x.x < lim - 0.5) x.x = Math.min(lim, x.x + 20 * DT); // shoved by a vanguard
  }
  else if (x.st === 'dive') {
    x.x -= 36 * DT;
    const t = al.find((a) => Math.abs(a.y - x.y) < 0.45 && x.x <= a.x + 5);
    if (t) { hurtAlly(f, t, x.perSec * 4, 'blast'); kill(f, x, false); return; }
    if (x.x < -6) { x.alive = false; x.gone = true; }
  } else if (x.st === 'strafe') {
    x.x -= 62 * DT;
    for (const a of al) if (!x.hitSet.has(a.id) && Math.abs(a.y - x.y) < 0.45 && Math.abs(a.x - x.x) < 5) { x.hitSet.add(a.id); hurtAlly(f, a, x.perSec * 2.2, x); f.fx.push({ k: 'hit', x: a.x, y: a.y, h: 0.18, kind: 'bullet', side: 'foe', ttl: 0.2 }); }
    if (Math.floor(f.t / 0.1) !== Math.floor((f.t - DT) / 0.1)) f.fx.push({ k: 'hit', x: x.x - 4, y: x.y, h: 0.0, kind: 'bullet', side: 'foe', ttl: 0.2 });
    if (x.x < -10) { x.x = 112; x.st = 'walk'; x.stop = rnd(ai.stop[0], ai.stop[1]); }
  }
  if (!onRoad(x) || x.st !== 'stand') return;
  if (ai.melee && brawl(f, x)) return;
  if (ai.melee && x.x > x.stop + 1.5 && x.st === 'stand' && !blocker(f, x)) { x.st = 'walk'; return; }
  if (ai.gun && (x.atkT -= DT) <= 0) { x.atkT = 1 / Math.max(0.2, x.aspd); foeShoot(f, x); }
  if (ai.act && (x.actT -= DT) <= 0) { x.actT = (ai.T / (1 - (f.syn.slow || 0))) * rnd(0.85, 1.15) * (f.phase2 ? 0.8 : 1); special(f, x); }
  if (x.parts) {
    for (const p of x.parts) {
      if (p.broken || (p.t -= DT * (f.phase2 ? 1.5 : 1)) > 0) continue;
      p.t = p.T;
      if (p.key === 'gun') strike(f, busyLane(f), x.perSec * 4.5, x, 1.7);
      else { const keep = Math.floor(R() * LANES); for (let l = 0; l < LANES; l++) if (l !== keep) strike(f, l, x.perSec * 2.4, x, 2); }
      f.tele.filter((z) => z.src === x.id && !z.part).forEach((z) => { z.part = p.key; });
    }
    // enraged boss calls in drones
    if (f.phase2 && (f.summonT -= DT) <= 0) {
      f.summonT = 11;
      for (let i = 0; i < 2; i++) mkFoe(f, 'drone', x.hpMax * (x.raidBoss ? 0.0004 : 0.03), x.perSec * 0.15, i, { lane: i * 2, x: 92, stop: rnd(62, 74) });
      f.ev.push({ t: 'summon' });
    }
  }
}

// a projectile reaches its target point
function land(f, p) {
  if (p.side === 'ally') {
    const a = f.allies.find((z) => z.id === p.from) || null;
    const x = p.to && foeById(f, p.to);
    if (x?.alive) hurtFoe(f, a, x, p.dmg, p.o);
    if (p.splash) for (const z of liveF(f)) if (z !== x && onRoad(z) && Math.abs(z.x - p.tx) < p.splash && Math.abs(laneOf(z) - p.ty) < 0.6) hurtFoe(f, a, z, p.dmg * 0.6, { ...p.o, quiet: true });
    f.fx.push({ k: 'hit', x: p.tx, y: p.ty, h: p.h1, kind: p.kind, big: p.big || !!p.splash, crit: p.o?.crit, ttl: 0.3 });
    return;
  }
  let hit = false;
  for (const a of liveA(f)) {
    if (Math.abs(a.y - p.ty) < 0.45 && Math.abs(a.x - p.tx) < (p.splash || 8)) {
      if (p.kind === 'mortar' && a.air) { airImmune(f, a); continue; } // AIRCRAFT: kebal artileri darat
      hurtAlly(f, a, p.dmg, p.splash ? 'blast' : p); hit = true; if (!p.splash) break;
    }
  }
  f.fx.push({ k: 'hit', x: p.tx + (hit ? 0 : -6 - R() * 10), y: p.ty, h: hit ? p.h1 : 0, kind: p.kind, side: 'foe', big: !!p.splash, ttl: 0.3 });
}
function stepShots(f) {
  for (const p of f.pr) {
    if (p.delay > 0) { p.delay -= DT; continue; }
    if (p.side === 'ally' && p.to) {
      const x = foeById(f, p.to);
      if (x?.alive) { p.tx = x.x; p.ty = aimY(x); }
    }
    p.t += DT;
    const k = Math.min(1, p.t / p.T);
    p.x = p.x0 + (p.tx - p.x0) * k; p.y = p.y0 + (p.ty - p.y0) * k + (p.spread || 0) * Math.sin(Math.PI * k);
    if (p.pierceLane) {
      // a slash wave hits everything it passes on its lane
      for (const x of laneFoes(f, p.ty, 0)) if (!p.hit.has(x.id) && Math.abs(x.x - p.x) < 5) { p.hit.add(x.id); hurtFoe(f, f.allies.find((z) => z.id === p.from), x, p.dmg, p.o); }
      if (k >= 1) p.done = true;
      continue;
    }
    if (k >= 1) { land(f, p); p.done = true; }
  }
  f.pr = f.pr.filter((p) => !p.done);
}

export function step(f) {
  if (f.over) return;
  f.t += DT;
  for (const z of f.fx) { if (z.delay > 0) z.delay -= DT; z.ttl -= DT; }
  f.fx = f.fx.filter((z) => z.ttl > 0);
  f.buffT = Math.max(0, f.buffT - DT); f.powT = Math.max(0, f.powT - DT); f.jamT = Math.max(0, f.jamT - DT);
  const road = liveF(f).filter(onRoad);
  f.shieldOn = road.some((x) => x.ai.shield);
  f.auraOn = road.some((x) => x.ai.aura);
  // squad
  const alNow = liveA(f);
  for (const a of alNow) {
    a.lunge = Math.max(0, a.lunge - DT);
    a.kick = Math.max(0, a.kick - DT); a.flash = Math.max(0, a.flash - DT); a.muzzle = Math.max(0, (a.muzzle || 0) - DT);
    if (a.flyTxtT > 0) a.flyTxtT -= DT;
    if (a.barT > 0 && (a.barT -= DT) <= 0) a.barrier = 0;
    if (a.guard > 0) a.guard -= DT;
    if (a.shMax > 0 && a.sh < a.shMax) {
      if (a.shWait > 0) a.shWait -= DT;
      else a.sh = Math.min(a.shMax, a.sh + a.shMax * (a.shFast ? 0.14 : 0.08) * DT);
    }
    if (a.regen && a.hp < a.hpMax) a.hp = Math.min(a.hpMax, a.hp + a.hpMax * a.regen * DT);
    // SUPPORT: EFFICIENT REACTOR (+10% skill CD speed per adjacent Support, max +25%)
    const supN = alNow.filter((z) => z !== a && z.role === 'SUPPORT' && Math.abs(z.lane - a.lane) <= 1).length;
    const cdTick = DT * (1 + Math.min(0.25, supN * 0.1));
    for (const s of a.sk) s.t = Math.max(0, s.t - cdTick);
    // CARRIER: DEK PELUNCUR launches combat drones (max 2 active per carrier)
    if (a.launch > 0 && road.length && (a.launchT -= DT) <= 0) {
      const own = f.drones.filter((d) => d.owner === a.id);
      if (own.length < 2) {
        const slot = own.some((d) => d.slot === 0) ? 1 : 0;
        f.drones.push({ id: f.seq++, owner: a.id, slot, x: a.x + 2, y: a.y, ty: a.lane, ph: R() * 6, atk: a.atk * (CLASS_RT.CARRIER.drone || 0.18), atkT: 0.5, ttl: 18 });
        f.fx.push({ k: 'txt', x: a.x, y: a.y, h: 0.42, s: 'DRONE!', c: '#45e3ff', ttl: 0.75 });
        f.ev.push({ t: 'launch' });
      }
      a.launchT = a.launch;
    }
    if (a.stun > 0) { a.stun -= DT; continue; }
    if (a.dodgeIn > 0 && (a.dodgeIn -= DT) <= 0) moveTo(f, a, safeLane(f, a.lane));
    if (glideOne(a)) { a.eng = null; continue; }
    if (a.beam) {
      // channelled beam burns the whole lane
      a.beam.t -= DT;
      for (const x of laneFoes(f, a.beam.lane, a.x)) hurtFoe(f, a, x, a.beam.dps * DT, { ...a.beam.o, sure: true, quiet: true });
      if (a.beam.t <= 0) a.beam = null;
      continue;
    }
    if (f.auto) a.sk.forEach((s, i) => { if (s.t <= 0 && (s.type === 'heal' ? liveA(f).some((z) => z.hp < z.hpMax * 0.6) : s.type === 'shield' || s.type === 'guard' ? a.hp < a.hpMax * 0.6 : s.type === 'emp' ? f.tele.length + f.aims.length > 0 : true)) useSkill(f, a, i); });
    if (a.van && stepVan(f, a)) continue;
    if ((a.atkT -= DT) <= 0 && fireBasic(f, a)) { a.atkT = 1 / a.aspd; f.ev.push({ t: 'shot', side: 'ally', arm: a.arm }); }
  }
  if (f.auto && f.od >= OD_MAX) useOd(f);
  settle(f, false);
  // CARRIER drones: hover ahead of their carrier and fire rapid laser bolts
  for (const d of f.drones) {
    const own = f.allies.find((a) => a.id === d.owner && a.alive);
    d.ttl -= DT;
    if (!own || d.ttl <= 0) { d.dead = true; continue; }
    const tx = own.x + 11 + d.slot * 4.5, ty = clamp(own.lane + Math.sin(f.t * 2.4 + d.ph) * 0.35 + (d.slot ? 0.18 : -0.18), 0, LANES - 1);
    d.x += (tx - d.x) * Math.min(1, DT * 4);
    d.y += (ty - d.y) * Math.min(1, DT * 4);
    if ((d.atkT -= DT) <= 0 && road.length) {
      d.atkT = 1.05;
      const tgt = road.slice().sort((p, q) => Math.abs(laneOf(p) - d.y) - Math.abs(laneOf(q) - d.y) || p.x - q.x)[0];
      if (tgt) shoot(f, { side: 'ally', kind: 'laser', from: own.id, to: tgt.id, x: d.x + 2, y: d.y, tx: tgt.x, ty: aimY(tgt), h0: 0.28, h1: hOf(tgt), dmg: d.atk * f.atkK, o: { dmg: 'eng', sure: true, quiet: true } });
    }
  }
  f.drones = f.drones.filter((d) => !d.dead);
  // HUJAN RUDAL card: a missile on a random enemy every 3 s
  if (f.cards.has('missiles') && (f.missT -= DT) <= 0) {
    f.missT = 3;
    const tg = liveF(f).filter(onRoad), a = liveA(f).sort((p, q) => q.atk - p.atk)[0];
    if (tg.length && a) {
      const x = pick(tg);
      shoot(f, { side: 'ally', kind: 'missile', from: a.id, to: x.id, x: a.x + 2, y: a.y, tx: x.x, ty: aimY(x), h0: 0.5, h1: hOf(x), dmg: a.atk * f.atkK * 2.5, o: { dmg: 'ldk', skill: true, sure: true }, lob: 0.9, splash: 8, big: true });
      f.ev.push({ t: 'launch' });
    }
  }
  // ULTI beams landing (queued by useOd)
  while (f.ulti.length && f.t >= f.ulti[0].at) {
    const q = f.ulti.shift(), x = foeById(f, q.id), a = f.allies.find((z) => z.id === q.by) || liveA(f)[0];
    if (!x?.alive || !a) continue;
    f.fx.push({ k: 'orbital', x: x.x, y: aimY(x), h: hOf(x), ttl: 0.7 });
    const cap = Math.min(x.hpMax, (x.boss ? x.hpMax * 0.1 : x.hpMax * 0.6) * (q.capK || 1));
    hurtFoe(f, a, x, Math.min(cap, q.pow / (x.boss ? 1 : 1.25)), { sure: true, skill: true });
  }
  if (f.auto) for (const d of f.drops) if (d.t > 1.2) collect(f, d.id);
  for (const d of f.drops) { d.t += DT; d.ttl -= DT; }
  f.drops = f.drops.filter((d) => d.ttl > 0);
  // enemies
  for (const x of liveF(f)) stepFoe(f, x);
  stepShots(f);
  // telegraphs land
  for (const z of f.tele) {
    if ((z.t -= DT) > 0) continue;
    for (const a of liveA(f)) if (a.lane === z.lane && a.mT <= 0) {
      if (z.ground && a.air) { airImmune(f, a); continue; } // AIRCRAFT: kebal artileri darat
      hurtAlly(f, a, z.dmg, 'blast');
    }
    f.ev.push({ t: 'blast' }); f.fx.push({ k: 'lane', lane: z.lane, ttl: 0.5 });
  }
  f.tele = f.tele.filter((z) => z.t > 0);
  for (const z of f.aims) if ((z.t -= DT) <= 0) resolveAim(f, z);
  f.aims = f.aims.filter((z) => z.t > 0);
  if (f.t - f.lastKill > 3) f.combo = 0;
  // waves / end
  if (!liveA(f).length) return end(f, false);
  if (f.goalWin) return end(f, true);
  if (f.goal === 'BERTAHAN') {
    if (f.t >= f.tLimit) { f.ev.push({ t: 'goal' }); return end(f, true); }
    // reinforcements: 2 every 6 s (3 in the last 15 s), while the line holds
    if (f.rein.length && (f.reinT -= DT) <= 0) {
      f.reinT = 6;
      const n = f.tLimit - f.t < 15 ? 3 : 2;
      for (let i = 0; i < n; i++) { const r = pick(f.rein); mkFoe(f, r.k, r.hp, r.per, f.seq + i, { x: 106 + i * 6 }); }
      f.ev.push({ t: 'rein' });
    }
  }
  if (!liveF(f).length) {
    f.focus = null;
    if (f.endless && f.gap === 0) {
      // breather: survivors patch up 10% HP (25% after every 5th wave)
      f.score += 50 * f.wave;
      const k = f.wave % 5 === 0 ? 0.25 : 0.1;
      for (const a of liveA(f)) a.hp = Math.min(a.hpMax, a.hp + a.hpMax * k);
      if (!f.queue.length) f.queue.push(f.endless(f.wave + 1));
      f.foes = [];
    }
    if (!f.queue.length) return end(f, true);
    if ((f.gap += DT) > 1.2) { f.gap = 0; f.wave++; f.waveT = f.t; f.boss = null; f.phase2 = false; f.summonT = 11; f.foes = f.foes.filter((x) => x.alive); spawn(f, f.queue.shift()); f.ev.push({ t: 'wave', boss: !!f.boss?.alive }); if (f.cards.has('aegis')) liveA(f).forEach(aegis); }
  }
  if (f.t - (f.endless ? f.waveT : 0) >= f.tLimit) end(f, false);
}
function end(f, win) { f.over = true; for (const a of f.allies) a.eng = null; f.win = win; f.tele.length = 0; f.aims.length = 0; f.pr.length = 0; f.ulti.length = 0; f.drones.length = 0; for (const a of f.allies) a.beam = null; }
export const timeLeftF = (f) => Math.max(0, f.tLimit - (f.t - (f.endless ? f.waveT : 0)));
