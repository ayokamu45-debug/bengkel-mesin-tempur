// Real-time auto-battle on a 6x8 board (no DOM). The player only decides the layout before the
// fight, the route buff cards, and when to fire OVERDRIVE. Units walk to the nearest enemy,
// attack with their RIGHT ARM, spend energy on part skills in rotation, and cast their role's
// active skill on its own cooldown. step() advances a fixed 50 ms tick and queues events (b.ev)
// for the view; simulate() runs whole fights for balance testing.
import { summarize, lvMult, TIER } from './data.js';
import {
  skillOf, pilotPassive, FOES, FOE_RT, BOARD, TIME, LEG_MOVE, skillCost, typeMult, STUN_X,
  roleOf, ROLES, SYNERGY, synergyOf, ARMS, RAM, isShield, CLASS_RT, waterCols, canStand,
} from './rules.js';

const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const wobble = () => 0.9 + rand() * 0.2;
const CRIT_X = 1.6;
export const DT = 0.05;
export const TUNE = { hp: 7.8, atk: 0.0655, ally: 1.3 };
export const OD_MAX = 100;
// ---- player actions (v1.1) -----------------------------------------------------------------
// Commander call-ins paid with COMMAND points (fill over time and on kills), aimed on the board.
export const CP_MAX = 6;
export const SUPPORT = {
  air: { name: 'SERANGAN UDARA', short: 'UDARA', cost: 3, r: 1.5, col: '#ff8a3a', desc: '3 bom jatuh di area (1 dtk).' },
  repair: { name: 'DROP PERBAIKAN', short: 'REPAIR', cost: 2, r: 1.8, col: '#5bff9b', desc: 'Pulihkan 25% HP kawan di area.' },
  emp: { name: 'BOM EMP', short: 'EMP', cost: 2, r: 1.6, col: '#c27dff', desc: 'Setrum musuh di area 2 dtk.' },
};
// Pre-battle stance, picked on the placement screen.
export const TACTICS = {
  serbu: { name: 'SERBU', col: '#ff6a5a', desc: 'Damage +15%, damage diterima +10%.', dealt: 1.15, taken: 1.1 },
  tahan: { name: 'BERTAHAN', col: '#45c8ff', desc: 'Damage diterima -20%, damage -10%.', dealt: 0.9, taken: 0.8 },
  kilat: { name: 'KILAT', col: '#ffd34a', desc: 'Skill ROLE 25% lebih cepat, OVERDRIVE +25%.', cd: 0.75, od: 1.25 },
};
export function applyTactic(b, key) {
  const T = TACTICS[key];
  b.tac = T ? key : null;
  if (!T) return;
  b.mod.dealt = T.dealt || 1; b.mod.taken = T.taken || 1; b.mod.od *= T.od || 1;
  if (T.cd) for (const a of b.allies) { a.cdK = T.cd; a.roleT *= T.cd; }
}
// Manual ROLE skill: the card is tapped when the skill is ready (manual casts hit 25% harder).
export function requestRole(b, id) {
  const u = b.allies.find((a) => a.id === id);
  if (!u?.alive || u.summon || u.roleT > 0 || b.over) return false;
  u.castReq = true;
  return true;
}
export function requestSupport(b, kind, x, y) {
  const S = SUPPORT[kind];
  if (!S || b.over || b.cp < S.cost) return false;
  b.cp -= S.cost;
  (b.supReq ||= []).push({ kind, x, y });
  return true;
}
const OD = { hit: 1.1, weak: 2.2, kill: 7, hurt: 1.1 };
export const ULTI = { name: 'OVERDRIVE', mult: 1.6 };
// Per mission type: enemy HP / attack multipliers and the objective's share of the enemy HP.
export const MIX = {
  SERBU: { hp: 1, atk: 1 },
  BERTAHAN: { hp: 1.1, atk: 1 },
  INTAI: { hp: 1, atk: 1.05, share: 0.4 },
  SABOTASE: { hp: 1, atk: 1.15, share: 0.4 },
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Battle numbers from a saved unit. Exported so the card screen can show HP/ATK/role/class.
export function combatStats(u, missionType = null) {
  const s = summarize(u.picks, u.name, u.lv, u.acc, u);
  const fx = s.fx;
  const m = lvMult(u.lv);
  const pil = pilotPassive(s.by.pilot);
  const pp = (k) => (pil && pil.key === k ? pil.pct : 0);
  const kelas = s.kelas || 'MECHA';
  const C = CLASS_RT[kelas];
  const tr = s.passive?.pct || 0;
  const hpMax = Math.round((s.base * 0.7 + s.stats.baja * 1.6) * m * C.hp * (1 + (pp('hp') + (kelas === 'LANDSHIP' ? tr : 0)) / 100 + fx.hp) * (1 + s.op) * s.rk);
  const atk = (s.base * 0.12 + s.stats.tembak * 0.4) * m * (1 + (pp('atk') + (kelas === 'AIRCRAFT' || kelas === 'WARSHIP' ? tr : 0)) / 100 + fx.atk) * (1 + s.op) * s.rk;
  // Basic attack: RIGHT ARM, else LEFT ARM when the right one is a shield, else ramming.
  const { kanan, kiri } = s.by;
  const basicArm = kanan && !isShield(kanan) ? kanan : kiri && !isShield(kiri) ? kiri : null;
  const basic = basicArm ? skillOf(basicArm, true) : { ...RAM, slot: 'kanan', part: 'HULL', tier: 'RONGSOK', pow: 1, cd: 0, basic: true, target: 'one', armKind: 'ram' };
  const skills = [s.by.turret, s.by.modul, ...[kanan, kiri].filter((a) => a && a !== basicArm)].filter(Boolean).map((it) => skillOf(it));
  // Shield parts: directional block capacity. Two shields add 50%, never full immunity.
  const sh = [kanan, kiri].filter(isShield);
  const capOf = (it) => ARMS[it.kind].cap * (1 + 0.07 * TIER[it.tier].rank);
  const shield = sh.length ? { k: Math.max(...sh.map(capOf)) * (sh.length > 1 ? 1.5 : 1), fast: sh.some((it) => ARMS[it.kind].fast) } : null;
  return {
    s, pil, hpMax, atk, role: roleOf(s.by), kelas, domain: s.domain, r: C.r,
    spd: s.stats.lincah,
    aspd: (0.75 + s.stats.lincah * 0.003) * (basic.aspd || 1) * (1 + fx.aspd),
    range: basic.range + (kelas === 'WARSHIP' ? 1 : 0),
    move: LEG_MOVE[s.by.rangka?.kind] ?? 1.2,
    en: (1 + s.stats.energi / 120) * (1 + fx.en),
    dodge: Math.min(0.4, 0.02 + s.stats.lincah * 0.0035 + (pp('dodge') + (kelas === 'HOVERCRAFT' ? tr : 0)) / 100 + fx.dodge),
    crit: 0.08 + pp('crit') / 100 + fx.crit,
    regen: pp('regen') / 100 / 3, // pilot regen is "% per 3 seconds"
    meleeX: kelas === 'MECHA' ? 1 + tr / 100 : 1,
    stunK: kelas === 'LANDSHIP' ? 0.5 : 1,
    launch: kelas === 'CARRIER' ? tr : 0,
    shield, basic, skills,
  };
}

// Default layout: melee and tankers in front, gunners in the middle, artillery/support at the back.
// Every machine only goes where its domain can stand (ships on water, land units off it).
export function defaultPlace(units, type, water = []) {
  const rowOf = (c) => (c.role === 'TANKER' || c.role === 'BRAWLER' || c.role === 'ASSASSIN' || c.range <= 1 ? 5 : c.role === 'ARTILLERY' || c.role === 'SUPPORT' || c.range >= 4 ? 7 : 6);
  const out = {};
  const taken = new Set();
  const list = units.map((u) => ({ u, c: combatStats(u, type) }));
  const tight = (x) => (x.c.domain === 'sea' ? 0 : x.c.domain === 'land' ? 1 : 2);
  list.sort((a, z) => tight(a) - tight(z));
  const center = (BOARD.cols - 1) / 2;
  for (const { u, c } of list) {
    const want = rowOf(c);
    let best = null, bestScore = Infinity;
    for (const r of BOARD.deploy) for (let col = 0; col < BOARD.cols; col++) {
      if (taken.has(`${col},${r}`) || !canStand(c.domain, col, water)) continue;
      const score = Math.abs(r - want) * 10 + Math.abs(col - center) + (r === want ? 0 : 5);
      if (score < bestScore) { bestScore = score; best = [col, r]; }
    }
    if (!best) best = [0, 7];
    taken.add(`${best[0]},${best[1]}`);
    out[u.id] = best;
  }
  return out;
}
export const legalCell = (c, cell, water) => !!cell && BOARD.deploy.includes(cell[1]) && cell[0] >= 0 && cell[0] < BOARD.cols && canStand(c.domain, cell[0], water);

function makeAlly(u, type, i, hp, cell) {
  const c = combatStats(u, type);
  return {
    side: 'ally', id: `a${i}`, uid: u.id, name: c.s.name, role: c.role, kelas: c.kelas, domain: c.domain, x: cell[0] + 0.5, y: cell[1] + 0.5, row0: cell[1], r: c.r,
    hpMax: c.hpMax, hp: hp == null ? c.hpMax : clamp(hp, 1, c.hpMax), atk: c.atk * TUNE.ally, aspd: c.aspd, range: c.range, move: c.move,
    en: c.en, dodge: c.dodge, crit: c.crit, regen: c.regen, basic: c.basic, skills: c.skills, next: 0, energy: 0,
    meleeX: c.meleeX, stunK: c.stunK, launch: c.launch, launchT: c.launch ? c.launch * 0.5 : 0,
    shield: c.shield ? { max: Math.round(c.hpMax * c.shield.k), cap: Math.round(c.hpMax * c.shield.k), fast: c.shield.fast, down: 0, idle: 9 } : null,
    roleT: ROLES[c.role].cd * 0.4, atkT: 0.3 + rand() * 0.4, paint: c.s.paint, legs: c.s.by.rangka?.kind, look: c.s.by, aura: c.s.aura, acc: u.acc || null, alive: true,
    stun: 0, slow: 0, silence: 0, guard: 0, guardT: 0, taunt: 0, barrier: 0, camo: 0, empower: 0, aimT: 0, aimAt: null, aegis: null, hot: null, chan: null,
    tgt: null, retarget: 0, moved: false, fx: 0, fy: -1,
  };
}

// foes: FOES keys; enemy: total enemy power; type: mission type.
function makeFoes(keys, enemy, type, water = []) {
  const list = keys.map((k) => ({ k, ...FOES[k], ...FOE_RT[k] }));
  const atkW = list.reduce((a, f) => a + f.atk, 0);
  const X = MIX[type] || MIX.SERBU;
  const totalHp = enemy * TUNE.hp * X.hp;
  const totalAtk = enemy * TUNE.atk * X.atk;
  const share = X.share || 0;
  const tgtW = list.filter((f) => f.target).reduce((a, f) => a + f.hp, 0);
  const restW = list.filter((f) => !f.target).reduce((a, f) => a + f.hp, 0);
  const anyFront = list.some((f) => f.row === 0);
  const rows = { 0: [], 2: [] };
  const seaIdx = [];
  list.forEach((f, i) => (f.sea && water.length ? seaIdx.push(i) : rows[anyFront && f.row === 1 ? 0 : 2].push(i)));
  const pos = {};
  // land/air units spread over the land columns, ships go to the water columns
  const land = Array.from({ length: BOARD.cols }, (_, c) => c).filter((c) => !water.includes(c));
  const x0 = land[0], x1 = land[land.length - 1] + 1;
  for (const [r, idx] of Object.entries(rows)) idx.forEach((i, j) => { pos[i] = [x0 + ((j + 1) * (x1 - x0)) / (idx.length + 1), Number(r) + 0.5]; });
  seaIdx.forEach((i, j) => { pos[i] = [water[j % water.length] + 0.5, 0.5 + Math.floor(j / water.length) * 1.2]; });
  return list.map((f, i) => {
    const part = share && tgtW ? (f.target ? (share * f.hp) / tgtW : ((1 - share) * f.hp) / restW) : f.hp / (tgtW + restW);
    const hp = Math.max(8, Math.round(totalHp * part));
    // attack per hit, normalised so every enemy type deals its share per second
    const perSec = atkW ? (totalAtk * f.atk) / atkW : 0;
    return {
      side: 'foe', id: `f${i}`, k: f.k, name: f.name, x: pos[i][0], y: pos[i][1], r: f.r, hpMax: hp, hp,
      atk: f.aspd ? perSec / f.aspd / (f.splash ? 1.6 : 1) : 0, aspd: f.aspd, range: f.range, move: f.move,
      dodge: f.dodge, size: f.size, armor: f.armor, boss: !!f.boss, obj: !!f.target, still: !!f.still, splash: f.splash || 0, aura: f.aura || 0, slam: f.slam || 0,
      domain: f.air ? 'air' : f.sea && water.length ? 'sea' : f.hover ? 'hover' : 'land', stunK: 1,
      alive: true, stun: 0, slow: 0, silence: 0, guard: 0, taunt: 0, barrier: 0, camo: 0, atkT: 0.5 + rand() * 0.8, hits: 0, tgt: null, retarget: 0, moved: false,
    };
  });
}

// opts: { foes, enemy, type, hp: {uid: hp}, od, place: {uid: [col,row]}, cards: [keys] }
export function createBattle(mission, units, opts = {}) {
  const type = opts.type || mission.type;
  const water = waterCols(mission);
  const def = defaultPlace(units, type, water);
  // a saved formation cell is only kept when it is still legal and not shared
  const place = {};
  const used = new Set();
  for (const u of units) {
    const cl = opts.place?.[u.id];
    if (cl && legalCell(combatStats(u, type), cl, water) && !used.has(`${cl}`)) { place[u.id] = cl; used.add(`${cl}`); }
  }
  for (const u of units) if (!place[u.id]) {
    let cl = def[u.id];
    if (used.has(`${cl}`)) {
      const c = combatStats(u, type);
      outer: for (const r of BOARD.deploy) for (let x = 0; x < BOARD.cols; x++) if (!used.has(`${[x, r]}`) && legalCell(c, [x, r], water)) { cl = [x, r]; break outer; }
    }
    place[u.id] = cl; used.add(`${cl}`);
  }
  const allies = units.map((u, i) => makeAlly(u, type, i, opts.hp?.[u.id], place[u.id]));
  const cards = opts.cards || [];
  const syn = synergyOf(allies.map((a) => a.role));
  const S = (key, field) => { const x = syn.find((s) => s.key === key); return x ? SYNERGY[key][field][x.lvl] : 0; };
  const b = {
    m: mission, type, t: 0, allies, water, place, foes: makeFoes(opts.foes || mission.foes, opts.enemy || mission.enemy, type, water),
    od: opts.od || 0, odReq: false, manual: !!opts.manual, cp: opts.cp ?? 2, cpT: 0, tac: null, over: false, win: false, lostAllies: 0, ev: [], zones: [], seq: 0,
    waves: (opts.waves || []).slice(), wave: 1, waveN: opts.endless ? '∞' : 1 + (opts.waves?.length || 0), waveT: 0,
    // v1.3 MODE INFINITE: endless(n) builds wave n on demand; score counts kills and cleared waves
    endless: opts.endless || null, score: 0, kills: 0,
    buff: { v: 0, t: 0 }, jam: { v: 0, t: 0 }, cards, syn,
    mod: {
      def: S('TANKER', 'def'), crit: S('ASSASSIN', 'crit') + (cards.includes('sharp') ? 0.12 : 0), steal: S('BRAWLER', 'steal'), area: S('ARTILLERY', 'area'),
      mark: S('MARKSMAN', 'dmg'), regen: S('SUPPORT', 'regen') + (cards.includes('nano') ? 0.01 : 0), slow: S('DISRUPTOR', 'slow'),
      od: 1 + S('COMMANDER', 'od') + (cards.includes('surge') ? 0.4 : 0), energy: cards.includes('reactor') ? 1.3 : 1, haste: cards.includes('rush') ? 1.2 : 1, dealt: 1, taken: 1,
    },
  };
  if (S('MARKSMAN', 'dmg')) for (const a of allies) a.range += 1;
  if (cards.includes('shield')) for (const a of allies) a.barrier = Math.round(a.hpMax * 0.2);
  if (cards.includes('cmd')) for (const a of allies) a.roleT *= 0.65;
  if (cards.includes('odstart')) b.od = Math.min(OD_MAX, b.od + 50);
  if (cards.includes('aegis')) blessWave(b);
  b.missileT = 4;
  return b;
}

// MITOS card: every wave (and the first one) heals and shields the squad.
function blessWave(b) {
  for (const a of b.allies) if (a.alive && !a.summon) { a.hp = Math.min(a.hpMax, a.hp + a.hpMax * 0.3); a.barrier = Math.max(a.barrier, Math.round(a.hpMax * 0.3)); }
  push(b, { t: 'buff', from: b.allies[0]?.id });
}
export const liveAllies = (b) => b.allies.filter((a) => a.alive);
export const liveFoes = (b) => b.foes.filter((f) => f.alive);
const enemiesOf = (b, u) => (u.side === 'ally' ? b.foes : b.allies).filter((x) => x.alive);
const friendsOf = (b, u) => (u.side === 'ally' ? b.allies : b.foes).filter((x) => x.alive);
export const odReady = (b) => b.od >= OD_MAX;
const gainOd = (b, n) => { b.od = Math.min(OD_MAX, b.od + n * b.mod.od); };
const push = (b, e) => { if (b.ev.length < 400) b.ev.push(e); };

// ---- damage ---------------------------------------------------------------------------
// Ground-only enemy attacks (melee, slams, artillery shells) cannot reach flying machines.
const groundOnly = (src) => src.side === 'foe' && (src.range < 2 || src.splash || src.slam);
const canHit = (src, tgt) => !(tgt.domain === 'air' && groundOnly(src));
// Is `src` in front of `tgt`? (shields only cover the facing arc, about 75 degrees each side)
function inFront(tgt, src) {
  const dx = src.x - tgt.x, dy = src.y - tgt.y, L = Math.hypot(dx, dy) || 1;
  return (dx * tgt.fx + dy * tgt.fy) / L > 0.26;
}
function hurt(b, src, tgt, mult, o = {}) {
  if (!tgt.alive || (!o.dead && !canHit(src, tgt))) return 0;
  const ally = src.side === 'ally';
  let acc = 0;
  if (ally && src.role === 'MARKSMAN' && !src.moved) acc += 0.2;
  if (ally && b.allies.some((c) => c.alive && c.role === 'COMMANDER' && dist(c, src) <= 2)) acc += 0.1;
  if (!o.sure && rand() < tgt.dodge - acc) { push(b, { t: 'miss', from: src.id, to: tgt.id }); return 0; }
  const crit = rand() < (src.crit || 0.05) + (ally ? b.mod.crit + (o.crit || 0) + (src.role === 'MARKSMAN' && !src.moved ? 0.1 : 0) : 0);
  let x = mult * wobble() * (crit ? CRIT_X : 1);
  let tm = ally ? typeMult(o.dmg, tgt.armor) : 1;
  if (o.pierce && tm < 1) tm = 1; // armour-piercing ignores toughness
  x *= tm;
  if (tgt.stun > 0) x *= STUN_X;
  if (ally) {
    x *= 1 + b.buff.v + b.mod.mark;
    if (o.area) x *= 1 + b.mod.area;
    if (b.cards.includes('sniper') && src.row0 === 7) x *= 1.25;
    if (b.cards.includes('tight')) x *= 1 + 0.08 * Math.min(3, b.allies.filter((c) => c !== src && c.alive && !c.summon && dist(c, src) <= 1.5).length);
    if (o.melee) x *= (src.meleeX || 1) * (src.role === 'BRAWLER' ? 1.15 : 1);
    if (src.role === 'ASSASSIN' && tgt.tgt && tgt.tgt !== src.id) x *= 1.2;
    if (src.empower) { x *= src.empower; src.empower = 0; }
    const C = b.cards;
    if (C.includes('caliber') && (tgt.armor === 'lapis' || tgt.armor === 'berat')) x *= 1.25;
    if (C.includes('hunter') && (tgt.domain === 'air' || tgt.domain === 'sea')) x *= 1.4;
    if (C.includes('exec') && tgt.hp < tgt.hpMax * 0.3) x *= 1.45;
    if (C.includes('fury')) x *= 1.3;
    if (o.ulti && C.includes('odstart')) x *= 1.5;
    if (o.ulti && C.includes('doom')) x *= 2;
    x *= b.mod.dealt;
  } else {
    x *= 1 - b.jam.v;
    if (b.foes.some((c) => c.alive && c.aura && c !== src && dist(c, src) <= 2)) x *= 1.2;
    x /= (tgt.role === 'TANKER' ? 1.15 : 1) * (1 + b.mod.def);
    if (b.cards.includes('plate') && tgt.row0 === 5) x *= 0.8;
    if (b.cards.includes('fury')) x *= 1.1;
    x *= 1 - tgt.guard;
    x *= b.mod.taken;
  }
  let dmg = Math.max(1, Math.round(src.atk * x));
  if (!ally) {
    // Aegis field of a nearby TANKER soaks first.
    const ae = b.allies.find((c) => c.alive && c.aegis && c.aegis.cap > 0 && dist(c, tgt) <= 1.7);
    if (ae) { const s = Math.min(ae.aegis.cap, dmg); ae.aegis.cap -= s; dmg -= s; if (s) push(b, { t: 'aegis', to: ae.id, at: tgt.id }); }
    // Shield part: blocks 70% of a hit from the front until its capacity cracks and breaks.
    const sh = tgt.shield;
    if (sh && dmg > 0 && !sh.down && sh.cap > 0 && inFront(tgt, src)) {
      const s = Math.min(sh.cap, Math.round(dmg * 0.7));
      sh.cap -= s; dmg -= s; sh.idle = 0;
      push(b, { t: 'block', to: tgt.id, from: src.id, amt: s, frac: sh.cap / sh.max });
      if (sh.cap <= 0) { sh.down = 6; push(b, { t: 'sbreak', to: tgt.id }); }
    } else if (sh) sh.idle = 0;
  }
  const soak = Math.min(tgt.barrier, dmg);
  tgt.barrier -= soak;
  dmg -= soak;
  tgt.hp = Math.max(0, tgt.hp - dmg);
  const eff = tm > 1 ? 'weak' : tm < 1 ? 'tough' : null;
  push(b, { t: 'hit', from: src.id, to: tgt.id, dmg, soak, crit, eff, dmgType: o.dmg, big: mult >= 1.5, melee: !!o.melee, ulti: !!o.ulti, beam: !!o.beam });
  if (ally) {
    gainOd(b, (eff === 'weak' ? OD.weak : OD.hit) * (o.beam ? 0.4 : 1));
    if (o.melee && b.mod.steal && dmg) src.hp = Math.min(src.hpMax, src.hp + Math.round(dmg * b.mod.steal));
    if (b.cards.includes('vamp') && dmg && src.alive) src.hp = Math.min(src.hpMax, src.hp + dmg * 0.1);
  } else {
    gainOd(b, OD.hurt);
    if (b.cards.includes('thorns') && dmg && src.alive && !o.thorn) { const back = Math.round(dmg * 0.25); src.hp = Math.max(0, src.hp - back); push(b, { t: 'hit', from: tgt.id, to: src.id, dmg: back, thorn: true }); if (src.hp <= 0) kill(b, src); }
  }
  if (o.stun && tgt.hp > 0 && rand() < o.stun) stunUnit(b, src, tgt, 1.2);
  if (o.knock && tgt.hp > 0) knock(b, src, tgt, o.knock);
  if (tgt.hp <= 0) kill(b, tgt);
  return dmg;
}
function stunUnit(b, src, tgt, s) {
  const d = s * (tgt.boss ? 0.35 : 1) * (tgt.stunK || 1) * (src.role === 'DISRUPTOR' ? 1.2 : 1);
  tgt.stun = Math.max(tgt.stun, d);
  push(b, { t: 'stun', to: tgt.id });
}
// Melee impact pushes the target back (bosses and fixed objectives barely move).
function knock(b, src, tgt, k) {
  if (tgt.still) return;
  const d = dist(src, tgt) || 1;
  const kk = k * (tgt.boss ? 0.2 : 1);
  tgt.x += ((tgt.x - src.x) / d) * kk; tgt.y += ((tgt.y - src.y) / d) * kk;
  confine(b, tgt);
  push(b, { t: 'knock', to: tgt.id, from: src.id });
}
function kill(b, u) {
  if (!u.alive) return;
  // LEGENDA card: the first machine down each fight gets back up
  if (u.side === 'ally' && !u.summon && b.cards.includes('phoenix') && !b.phoenixUsed) {
    b.phoenixUsed = true;
    u.hp = Math.round(u.hpMax * 0.5);
    push(b, { t: 'heal', to: u.id, amt: u.hp });
    push(b, { t: 'guard', to: u.id, barrier: true });
    return;
  }
  u.alive = false;
  u.deadT = b.t;
  u.chan = null;
  if (u.side === 'foe') {
    gainOd(b, OD.kill); b.cp = Math.min(CP_MAX, b.cp + 0.5);
    if (b.endless && !u.still) { b.kills++; b.score += Math.round(10 * (FOES[u.k]?.hp || 1) * (1 + 0.1 * (b.wave - 1))); }
  }
  else if (!u.summon) b.lostAllies++;
  push(b, { t: 'die', to: u.id, quiet: !!u.summon });
  // EPIK card: wrecks explode
  if (u.side === 'ally' && !u.summon && b.cards.includes('boom')) {
    push(b, { t: 'blast', x: u.x, y: u.y, r: 1.6, from: u.id, dmgType: 'ldk', big: true });
    for (const f of b.foes) if (f.alive && dist(f, u) <= 1.6) hurt(b, u, f, 3, { dmg: 'ldk', sure: true, area: true, dead: true });
  }
}
function healUnit(b, u, amt, quiet) {
  if (!u || !u.alive || u.hp >= u.hpMax) return;
  const a = Math.min(u.hpMax - u.hp, amt);
  u.hp += a;
  if (!quiet && a >= 1) push(b, { t: 'heal', to: u.id, amt: Math.round(a) });
}

// ---- domains: water columns ------------------------------------------------------------
function confine(b, u) {
  if (!b.water.length || u.domain === 'air' || u.domain === 'hover') return;
  const col = Math.floor(clamp(u.x, 0, BOARD.cols - 0.001));
  if (u.domain === 'sea') {
    const lo = Math.min(...b.water), hi = Math.max(...b.water) + 1;
    u.x = clamp(u.x, lo + u.r, hi - u.r);
  } else if (b.water.includes(col)) {
    // step back onto the nearest bank
    const lo = Math.min(...b.water), hi = Math.max(...b.water) + 1;
    const left = lo > 0 ? lo - u.r : Infinity, right = hi < BOARD.cols ? hi + u.r : Infinity;
    u.x = Math.abs(u.x - left) < Math.abs(u.x - right) ? left : right;
  }
}

// ---- actions ----------------------------------------------------------------------------
function pickTarget(b, u) {
  const foes = enemiesOf(b, u).filter((f) => !f.camo && canHit(u, f));
  if (!foes.length) return null;
  const taunt = foes.find((f) => f.taunt > 0 && dist(f, u) <= 3.5);
  if (taunt) return taunt;
  // land units dislike chasing ships they cannot reach
  const cost = (f) => dist(f, u) - (f.obj ? 0.6 : 0) + (u.domain === 'land' && f.domain === 'sea' && u.range < 2.5 ? 2.5 : 0);
  return foes.reduce((best, f) => (cost(f) < cost(best) ? f : best));
}
const byId = (b, id) => b.allies.find((x) => x.id === id) || b.foes.find((x) => x.id === id);
// bodies are drawn ~20% wider than the combat radius: keep that much room between units so models never clip
const BODY = 1.22;
const gap = (a, c) => (a.r + c.r) * BODY;
function dashTo(b, u, t) {
  const d = dist(u, t) || 1;
  const k = Math.max(0, (d - (gap(u, t) + 0.05)) / d);
  const from = { x: u.x, y: u.y };
  u.x += (t.x - u.x) * k; u.y += (t.y - u.y) * k;
  confine(b, u);
  push(b, { t: 'dash', to: u.id, from });
}
const face = (u, t) => { const dx = t.x - u.x, dy = t.y - u.y, L = Math.hypot(dx, dy); if (L > 0.01) { u.fx = dx / L; u.fy = dy / L; } };

// One attack of an arm weapon (basic or the stronger energy-skill version).
function armHit(b, u, t, sk, mult) {
  const o = { dmg: sk.dmg, melee: sk.melee, crit: sk.crit, stun: sk.stun, pierce: sk.pierce, knock: sk.knock, sure: sk.sure };
  if (sk.rand) {
    for (let h = 0; h < sk.hits; h++) { const l = enemiesOf(b, u).filter((f) => !f.camo && canHit(u, f) && dist(f, u) <= u.range + 2); if (!l.length) break; hurt(b, u, l[Math.floor(rand() * l.length)], mult, o); }
  } else if (sk.area) areaHit(b, u, t, sk.area, mult, o);
  else if (sk.cleave) {
    push(b, { t: 'sweep', from: u.id, x: t.x, y: t.y, r: sk.cleave });
    for (const f of enemiesOf(b, u)) if (dist(f, t) <= sk.cleave) hurt(b, u, f, mult, o);
  } else if (sk.line) {
    const dx = t.x - u.x, dy = t.y - u.y, L = Math.hypot(dx, dy) || 1, reach = L + sk.line;
    if (sk.line > 3) push(b, { t: 'rail', from: u.id, x1: u.x + (dx / L) * reach, y1: u.y + (dy / L) * reach });
    for (const f of enemiesOf(b, u)) {
      const along = ((f.x - u.x) * dx + (f.y - u.y) * dy) / L, off = Math.abs((f.x - u.x) * dy - (f.y - u.y) * dx) / L;
      if (along > 0 && along <= reach && off <= f.r + 0.25) hurt(b, u, f, f === t ? mult : mult * 0.8, o);
    }
  } else if (sk.chain) {
    hurt(b, u, t, mult, o);
    const pts = [t.id];
    let from = t;
    for (let k = 0; k < sk.chain; k++) {
      const nx = enemiesOf(b, u).filter((f) => !pts.includes(f.id) && dist(f, from) <= 2).sort((p, q) => dist(p, from) - dist(q, from))[0];
      if (!nx) break;
      pts.push(nx.id); hurt(b, u, nx, mult * 0.7, o); from = nx;
    }
    push(b, { t: 'chain', from: u.id, ids: pts });
  } else for (let h = 0; h < (sk.hits || 1); h++) hurt(b, u, t, mult, o);
  if (sk.pull && t.alive && !t.boss && !t.still) {
    const from = { x: t.x, y: t.y };
    const d = dist(u, t) || 1, k = Math.max(0, (d - (gap(u, t) + 0.05)) / d);
    t.x += (u.x - t.x) * k; t.y += (u.y - t.y) * k;
    confine(b, t);
    push(b, { t: 'pull', to: t.id, from, by: u.id });
  }
}

function basicAttack(b, u, t) {
  face(u, t);
  if (u.side === 'ally') {
    const sk = u.basic;
    push(b, { t: 'shot', from: u.id, to: t.id, dmgType: sk.dmg, melee: !!sk.melee, kind: sk.name, arm: sk.armKind, fam: sk.fam, lob: !!sk.lob });
    armHit(b, u, t, sk, sk.mult * sk.pow);
    if (u.camo) u.camo = 0;
    const near = b.allies.some((c) => c.alive && c.role === 'SUPPORT' && c !== u && dist(c, u) <= 2);
    u.energy += 10 * u.en * b.mod.energy * (near ? 1.1 : 1);
    return;
  }
  // enemies
  u.hits++;
  push(b, { t: 'shot', from: u.id, to: t.id, kind: u.k, big: !!u.splash });
  if (u.slam && u.hits % 3 === 0) {
    push(b, { t: 'blast', x: t.x, y: t.y, r: u.slam, from: u.id, big: true });
    for (const a of enemiesOf(b, u)) if (dist(a, t) <= u.slam) hurt(b, u, a, 1.4, { sure: true });
  } else if (u.splash) {
    push(b, { t: 'blast', x: t.x, y: t.y, r: u.splash, from: u.id });
    for (const a of enemiesOf(b, u)) if (dist(a, t) <= u.splash) hurt(b, u, a, a === t ? 1.6 : 1);
  } else hurt(b, u, t, 1);
}

function areaHit(b, u, t, r, mult, o) {
  const rr = r * (u.role === 'ARTILLERY' ? 1.15 : 1);
  push(b, { t: 'blast', x: t.x, y: t.y, r: rr, from: u.id, dmgType: o.dmg });
  for (const f of enemiesOf(b, u)) if (dist(f, t) <= rr) hurt(b, u, f, mult, { ...o, area: true });
}

// Part skill from the energy bar.
function castSkill(b, u, t) {
  const sk = u.skills[u.next % u.skills.length];
  u.next++;
  u.energy = 0;
  face(u, t);
  push(b, { t: 'skill', from: u.id, name: sk.name, dmgType: sk.dmg });
  const mult = sk.mult * sk.pow * u.en;
  if (sk.arm) {
    if (sk.fam === 'shield') {
      if (u.shield) { u.shield.cap = u.shield.max; u.shield.down = 0; }
      if (sk.guard) { u.guard = sk.guard; u.guardT = 3; u.taunt = sk.taunt ? 3 : 0; }
      if (sk.barrier) u.barrier = Math.max(u.barrier, Math.round(u.hpMax * sk.barrier * sk.pow));
      push(b, { t: 'guard', to: u.id, taunt: !!sk.taunt, barrier: !!sk.barrier });
    } else if (sk.channel) {
      // heavy beam: charge (telegraph), then a sustained piercing beam
      u.chan = { charge: 0.7, t: 1.6, tick: 0, tgt: t.id, dx: t.x - u.x, dy: t.y - u.y, mult: mult * 0.3 };
      push(b, { t: 'charge', from: u.id });
    } else {
      if (sk.melee && dist(u, t) > gap(u, t) + 0.4) dashTo(b, u, t);
      push(b, { t: 'shot', from: u.id, to: t.id, dmgType: sk.dmg, melee: !!sk.melee, kind: sk.name, arm: sk.armKind, fam: sk.fam, big: true, lob: !!sk.lob });
      armHit(b, u, t, sk, mult);
    }
    return;
  }
  if (sk.target === 'one') {
    if (sk.melee && dist(u, t) > gap(u, t) + 0.4) dashTo(b, u, t);
    for (let h = 0; h < (sk.hits || 1); h++) hurt(b, u, t, mult, { dmg: sk.dmg, melee: sk.melee, sure: sk.sure, stun: sk.stun, crit: sk.crit, pierce: sk.pierce });
  } else if (sk.target === 'all') areaHit(b, u, t, sk.slot === 'turret' ? 1.6 : 1.3, mult, { dmg: sk.dmg });
  else if (sk.target === 'rand') {
    for (let h = 0; h < sk.hits; h++) { const l = enemiesOf(b, u).filter((f) => !f.camo && canHit(u, f) && dist(f, u) <= u.range + 2.5); if (!l.length) break; hurt(b, u, l[Math.floor(rand() * l.length)], mult, { dmg: sk.dmg }); }
  } else if (sk.target === 'self') {
    if (sk.guard) { u.guard = sk.guard; u.guardT = 3; u.taunt = sk.taunt ? 3 : 0; }
    if (sk.barrier) u.barrier = Math.max(u.barrier, Math.round(u.hpMax * sk.barrier * sk.pow));
    push(b, { t: 'guard', to: u.id, taunt: !!sk.taunt, barrier: !!sk.barrier });
  } else if (sk.target === 'ally') {
    const w = friendsOf(b, u).filter((x) => !x.summon).sort((x, y) => x.hp / x.hpMax - y.hp / y.hpMax)[0];
    healUnit(b, w, w.hpMax * sk.heal * sk.pow * u.en);
  } else if (sk.target === 'team') { b.buff = { v: sk.buff * sk.pow, t: 4 }; push(b, { t: 'buff', from: u.id }); }
  else if (sk.target === 'jam') { b.jam = { v: Math.min(0.6, sk.jam * sk.pow), t: 4 * (u.role === 'DISRUPTOR' ? 1.2 : 1) }; push(b, { t: 'jam', from: u.id }); }
}

// Drone for COMMANDER wings and CARRIER launch bays.
function spawnDrone(b, u, life, k, atkK = 0.35) {
  const hp = Math.round(u.hpMax * 0.12);
  const d = {
    side: 'ally', id: `s${b.seq++}`, summon: true, owner: u.id, life, name: 'DRONE', role: null, domain: 'air', x: clamp(u.x + (k ? 0.7 : -0.7), 0.5, 5.5), y: clamp(u.y - 0.5, 0.5, 7.5), row0: 9, r: 0.25,
    hpMax: hp, hp, atk: u.atk * atkK, aspd: 1.2, range: 2.5, move: 1.8, en: 1, dodge: 0.15, crit: 0.05, regen: 0,
    basic: { name: 'DRONE', target: 'one', mult: 1, pow: 1, dmg: 'eng', range: 2.5 }, skills: [], next: 0, energy: 0, roleT: 99, atkT: 0.2, alive: true,
    stun: 0, slow: 0, silence: 0, guard: 0, guardT: 0, taunt: 0, barrier: 0, camo: 0, empower: 0, aimT: 0, tgt: null, retarget: 0, moved: false, fx: 0, fy: -1,
  };
  b.allies.push(d);
  push(b, { t: 'spawn', to: d.id, from: u.id });
  return d;
}

// Role active skill (own cooldown).
function castRole(b, u, t) {
  const R = ROLES[u.role];
  u.roleT = R.cd * (u.cdK || 1);
  push(b, { t: 'role', from: u.id, name: R.active, role: u.role });
  const foes = enemiesOf(b, u).filter((f) => !f.camo);
  if (u.role === 'TANKER') { u.aegis = { cap: Math.round(u.hpMax * 0.3), t: 5 }; u.taunt = Math.max(u.taunt, 2); }
  if (u.role === 'ASSASSIN') {
    const w = foes.slice().sort((x, y) => x.hp - y.hp)[0];
    if (w) { const from = { x: u.x, y: u.y }; u.x = clamp(w.x, 0.5, BOARD.cols - 0.5); u.y = clamp(w.y - 0.9, 0.5, BOARD.rows - 0.5); confine(b, u); u.tgt = w.id; push(b, { t: 'dash', to: u.id, from, blink: true }); }
    u.camo = 3; u.empower = 2;
  }
  if (u.role === 'BRAWLER') { dashTo(b, u, t); hurt(b, u, t, 2.2 * u.en, { dmg: 'kin', melee: true, sure: true, knock: 0.4 }); if (t.alive) stunUnit(b, u, t, 1); }
  if (u.role === 'ARTILLERY') {
    const picks = [t, ...foes.filter((f) => f !== t).sort(() => rand() - 0.5)].slice(0, 3);
    while (picks.length < 3) picks.push({ x: clamp(t.x + (rand() - 0.5) * 3, 0.5, 5.5), y: clamp(t.y + (rand() - 0.5) * 2, 0.5, 7.5) });
    for (const p of picks) { const z = { x: p.x, y: p.y, r: 1.1 * 1.15, at: b.t + 1, src: u.id, mult: 1.3 * u.en }; b.zones.push(z); push(b, { t: 'mark', x: z.x, y: z.y, r: z.r }); }
  }
  if (u.role === 'MARKSMAN') { u.aimT = 1; u.aimAt = t.id; push(b, { t: 'aim', from: u.id, to: t.id }); }
  if (u.role === 'SUPPORT') {
    const w = friendsOf(b, u).filter((x) => !x.summon).sort((x, y) => x.hp / x.hpMax - y.hp / y.hpMax)[0];
    w.hot = { per: (w.hpMax * 0.2) / 5, t: 5 };
    push(b, { t: 'swarm', from: u.id, to: w.id });
  }
  if (u.role === 'DISRUPTOR') {
    push(b, { t: 'emp', x: t.x, y: t.y, r: 1.6 });
    for (const f of foes) if (dist(f, t) <= 1.6) { f.slow = Math.max(f.slow, 3.6); f.silence = 3.6; }
  }
  if (u.role === 'COMMANDER') for (let k = 0; k < 2; k++) spawnDrone(b, u, 8, k);
}

function callIn(b, { kind, x, y }) {
  const S = SUPPORT[kind];
  push(b, { t: 'support', kind, x, y, r: S.r });
  if (kind === 'air') {
    const src = liveAllies(b).filter((a) => !a.summon).sort((p, q) => q.atk - p.atk)[0];
    if (!src) return;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rand(), d = i ? 0.7 : 0;
      const z = { x: clamp(x + Math.cos(a) * d, 0.3, BOARD.cols - 0.3), y: clamp(y + Math.sin(a) * d, 0.3, BOARD.rows - 0.3), r: 0.95, at: b.t + 0.9 + i * 0.18, src: src.id, mult: 1.7 };
      b.zones.push(z); push(b, { t: 'mark', x: z.x, y: z.y, r: z.r });
    }
  } else if (kind === 'repair') {
    for (const a of liveAllies(b)) if (dist(a, { x, y }) <= S.r + a.r) { healUnit(b, a, a.hpMax * 0.25); a.slow = 0; }
  } else if (kind === 'emp') {
    push(b, { t: 'emp', x, y, r: S.r });
    for (const f of liveFoes(b)) if (dist(f, { x, y }) <= S.r + f.r) { f.stun = Math.max(f.stun, 2 * (f.boss ? 0.5 : 1)); f.silence = Math.max(f.silence, 2); push(b, { t: 'stun', to: f.id }); }
  }
}

function fireUlti(b) {
  const live = liveAllies(b).filter((a) => !a.summon);
  if (!live.length) return;
  const a = live.reduce((x, y) => (y.atk > x.atk ? y : x));
  const dmg = a.basic.dmg || 'kin';
  push(b, { t: 'ulti', from: a.id, name: a.name, dmgType: dmg, to: liveFoes(b).map((f) => f.id) });
  for (const f of liveFoes(b)) hurt(b, a, f, ULTI.mult * a.en, { dmg, sure: true, ulti: true });
  if (b.cards.includes('doom')) for (const f of liveFoes(b)) { f.stun = Math.max(f.stun, 2.5 * (f.boss ? 0.5 : 1)); push(b, { t: 'stun', to: f.id }); }
  b.od = 0;
}
// Player button. Fires on the next tick.
export function requestUlti(b) { if (odReady(b) && !b.over) b.odReq = true; }

// Heavy beam channel: returns true while the unit is busy.
function channel(b, u) {
  const c = u.chan;
  u.moved = false;
  if (c.charge > 0) { if ((c.charge -= DT) <= 0) push(b, { t: 'beamon', from: u.id }); return true; }
  const tg = byId(b, c.tgt);
  if (tg?.alive) { c.dx = tg.x - u.x; c.dy = tg.y - u.y; }
  const L = Math.hypot(c.dx, c.dy) || 1, ux = c.dx / L, uy = c.dy / L;
  u.fx = ux; u.fy = uy;
  if ((c.tick -= DT) <= 0) {
    c.tick = 0.2;
    push(b, { t: 'beamtick', from: u.id, x1: u.x + ux * 6, y1: u.y + uy * 6 });
    for (const f of liveFoes(b)) {
      const along = (f.x - u.x) * ux + (f.y - u.y) * uy, off = Math.abs((f.x - u.x) * uy - (f.y - u.y) * ux);
      if (along > 0 && along <= 6 && off <= f.r + 0.3) hurt(b, u, f, c.mult, { dmg: 'eng', sure: true, beam: true });
    }
  }
  if ((c.t -= DT) <= 0) { u.chan = null; push(b, { t: 'beamoff', from: u.id }); }
  return true;
}

// ---- tick ---------------------------------------------------------------------------------
export function step(b) {
  if (b.over) return;
  b.t += DT;
  if (b.odReq) { b.odReq = false; fireUlti(b); }
  if (b.cp < CP_MAX && (b.cpT += DT) >= 5) { b.cpT = 0; b.cp = Math.min(CP_MAX, b.cp + 1); }
  if (b.supReq?.length) for (const q of b.supReq.splice(0)) callIn(b, q);
  if (b.buff.t > 0 && (b.buff.t -= DT) <= 0) b.buff.v = 0;
  if (b.jam.t > 0 && (b.jam.t -= DT) <= 0) b.jam.v = 0;
  // artillery zones
  for (const z of b.zones) if (!z.done && b.t >= z.at) {
    z.done = true;
    const src = byId(b, z.src);
    push(b, { t: 'blast', x: z.x, y: z.y, r: z.r, from: z.src, dmgType: 'ldk', big: true });
    if (src) for (const f of liveFoes(b)) if (dist(f, z) <= z.r) hurt(b, src, f, z.mult, { dmg: 'ldk', area: true, sure: true });
  }
  b.zones = b.zones.filter((z) => !z.done);
  if (b.cards.includes('missiles') && (b.missileT -= DT) <= 0) {
    b.missileT = 4;
    const src = liveAllies(b).filter((a) => !a.summon).sort((p, q) => q.atk - p.atk)[0];
    const l = liveFoes(b);
    if (src && l.length) { const f = l[Math.floor(rand() * l.length)]; push(b, { t: 'blast', x: f.x, y: f.y, r: 0.7, from: src.id, dmgType: 'ldk', big: true }); hurt(b, src, f, 1.5, { dmg: 'ldk', sure: true, dead: true }); }
  }
  const all = [...b.allies, ...b.foes];
  for (const u of all) {
    if (!u.alive || b.over) continue;
    for (const k of ['stun', 'slow', 'silence', 'taunt', 'camo']) if (u[k] > 0) u[k] = Math.max(0, u[k] - DT);
    if (u.guardT > 0 && (u.guardT -= DT) <= 0) u.guard = 0;
    if (u.aegis && (u.aegis.t -= DT) <= 0) u.aegis = null;
    if (u.side === 'ally') {
      const rg = (u.regen || 0) + (u.summon ? 0 : b.mod.regen);
      if (rg) healUnit(b, u, u.hpMax * rg * DT, true);
      if (u.hot) { healUnit(b, u, u.hot.per * DT, true); if ((u.hot.t -= DT) <= 0) u.hot = null; }
      if (u.summon && (u.life -= DT) <= 0) { kill(b, u); continue; }
      const sh = u.shield;
      if (sh) {
        if (sh.down > 0) { if ((sh.down -= DT) <= 0) { sh.down = 0; sh.cap = sh.max; push(b, { t: 'sup', to: u.id }); } }
        else if ((sh.idle += DT) > (sh.fast ? 1.5 : 3)) sh.cap = Math.min(sh.max, sh.cap + sh.max * (sh.fast ? 0.2 : 0.1) * DT);
      }
      if (u.launch && (u.launchT -= DT) <= 0) {
        u.launchT = u.launch;
        if (b.allies.filter((d) => d.alive && d.owner === u.id && d.life > 8.5).length < 2) { spawnDrone(b, u, 12, b.seq % 2, CLASS_RT.CARRIER.drone); push(b, { t: 'launch', from: u.id }); }
      }
    }
    if (u.still || u.stun > 0) { if (u.stun > 0 && u.chan) { u.chan = null; push(b, { t: 'beamoff', from: u.id }); } continue; }
    if (u.chan && channel(b, u)) continue;
    // marksman lock-on
    if (u.aimT > 0) {
      u.moved = false;
      if ((u.aimT -= DT) <= 0) {
        const t = byId(b, u.aimAt);
        if (t?.alive) {
          const dx = t.x - u.x, dy = t.y - u.y, L = Math.hypot(dx, dy) || 1;
          push(b, { t: 'beam', from: u.id, x1: u.x + (dx / L) * 10, y1: u.y + (dy / L) * 10 });
          for (const f of liveFoes(b)) {
            const along = ((f.x - u.x) * dx + (f.y - u.y) * dy) / L;
            const off = Math.abs((f.x - u.x) * dy - (f.y - u.y) * dx) / L;
            if (along > 0 && off <= f.r + 0.25) hurt(b, u, f, 3.5 * u.en, { dmg: 'eng', sure: true });
          }
        }
      }
      continue;
    }
    u.retarget -= DT;
    let t = u.tgt && byId(b, u.tgt);
    if (!t || !t.alive || t.camo || u.retarget <= 0) { t = pickTarget(b, u); u.tgt = t?.id || null; u.retarget = 0.6; }
    if (!t) continue;
    if (u.side === 'ally' && !u.summon && u.silence <= 0 && (u.roleT = Math.max(0, u.roleT - DT)) <= 0 && (!b.manual || u.castReq)) {
      const k = u.castReq ? 1.25 : 1;
      u.castReq = false;
      u.en *= k; castRole(b, u, t); u.en /= k;
      if (!t.alive || u.aimT > 0) continue;
    }
    const reach = Math.max(u.range + u.r + t.r, gap(u, t) + 0.1);
    const d = dist(u, t);
    const haste = u.side === 'ally' ? b.mod.haste : 1;
    const slowK = 1 - (u.slow > 0 ? 0.35 : 0) - (u.side === 'foe' ? b.mod.slow : 0);
    if (d > reach) {
      if (u.move) { const sp = Math.min(1, (u.move * haste * slowK * DT) / d); u.x += (t.x - u.x) * sp; u.y += (t.y - u.y) * sp; u.moved = true; face(u, t); confine(b, u); }
      continue;
    }
    u.moved = false;
    face(u, t);
    if ((u.atkT -= DT * haste * slowK) > 0) continue;
    u.atkT = 1 / u.aspd;
    if (u.side === 'ally' && u.skills.length && u.silence <= 0 && u.energy >= skillCost(u.skills[u.next % u.skills.length])) castSkill(b, u, t);
    else basicAttack(b, u, t);
  }
  separate(b, all);
  checkEnd(b);
}

// Units push each other apart so they surround a target instead of stacking.
// Flying units pass over ground units.
function separate(b, all) {
  const live = all.filter((u) => u.alive);
  // two passes: one push can shove a unit into a third one in a crowd
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], c = live[j];
    if ((a.domain === 'air') !== (c.domain === 'air')) continue;
    let d = dist(a, c);
    const min = gap(a, c);
    if (d >= min) continue;
    if (d === 0) { a.x += 0.02; d = 0.02; }
    const k = (min - d) / d / 2;
    const ax = (a.x - c.x) * k, ay = (a.y - c.y) * k;
    const wa = a.still ? 0 : a.boss ? 0.3 : 1, wc = c.still ? 0 : c.boss ? 0.3 : 1;
    a.x += ax * wa; a.y += ay * wa;
    c.x -= ax * wc; c.y -= ay * wc;
  }
  for (const u of live) { u.x = clamp(u.x, u.r, BOARD.cols - u.r); u.y = clamp(u.y, u.r, BOARD.rows - u.r); confine(b, u); }
}

function end(b, win) { b.over = true; b.win = win; push(b, { t: 'end', win }); }
// A wave is won: the next one rolls in (same board, same HP), or the fight is over.
function clearWave(b) {
  if (b.endless) {
    b.score += 50 * b.wave;
    // breather between waves: survivors patch up 10% HP (25% after every 5th wave)
    const k = b.wave % 5 === 0 ? 0.25 : 0.1;
    for (const a of b.allies) if (a.alive && !a.summon) { const amt = Math.round(a.hpMax * k); a.hp = Math.min(a.hpMax, a.hp + amt); push(b, { t: 'heal', to: a.id, amt }); }
    if (!b.waves.length) b.waves.push(b.endless(b.wave + 1));
    // forget enemies that died a while ago: the sim keeps looping over b.foes every tick
    b.foes = b.foes.filter((f) => f.alive || b.t - (f.deadT ?? b.t) < 3);
  }
  if (!b.waves.length) return end(b, true);
  for (const f of b.foes) if (f.alive) { f.alive = false; f.hp = 0; push(b, { t: 'die', to: f.id, quiet: true }); }
  const w = b.waves.shift();
  b.wave++;
  b.type = w.type || 'SERBU';
  b.waveT = b.t;
  b.zones = [];
  const nf = makeFoes(w.foes, w.enemy, b.type, b.water);
  nf.forEach((f, i) => { f.id = `w${b.wave}f${i}`; });
  b.foes.push(...nf);
  for (const a of b.allies) { a.tgt = null; a.retarget = 0; }
  if (b.cards.includes('aegis')) blessWave(b);
  push(b, { t: 'wave', n: b.wave, of: b.waveN, boss: nf.find((f) => f.boss)?.name || null });
}
function checkEnd(b) {
  if (b.over) return;
  const wt = b.t - b.waveT;
  if (!liveAllies(b).some((a) => !a.summon)) return end(b, false);
  if (!liveFoes(b).length) return clearWave(b);
  if ((b.type === 'INTAI' || b.type === 'SABOTASE') && !b.foes.some((f) => f.obj && f.alive)) return clearWave(b);
  if (b.type === 'BERTAHAN' && wt >= TIME.hold) return clearWave(b);
  if (b.type === 'SABOTASE' && wt >= TIME.sabotage) return end(b, false);
  if (wt >= TIME.limit) end(b, false);
}
export const timeLimit = (b) => (b.type === 'BERTAHAN' ? TIME.hold : b.type === 'SABOTASE' ? TIME.sabotage : TIME.limit);
export const timeLeft = (b) => Math.max(0, timeLimit(b) - (b.t - b.waveT));

// Stars: 1 = win, 2 = no machine destroyed, 3 = squad ends with at least half its total HP.
export function starsOf(b) {
  if (!b.win) return 0;
  const al = b.allies.filter((a) => !a.summon);
  const hp = al.reduce((a, x) => a + x.hp, 0);
  const max = al.reduce((a, x) => a + x.hpMax, 0);
  return 1 + (b.lostAllies === 0 ? 1 : 0) + (hp / max >= 0.5 ? 1 : 0);
}

// Whole fight with auto OVERDRIVE (balance sim).
export function simulate(mission, units, opts) {
  const b = createBattle(mission, units, opts);
  while (!b.over) { if (odReady(b)) requestUlti(b); step(b); b.ev.length = 0; }
  return b;
}
