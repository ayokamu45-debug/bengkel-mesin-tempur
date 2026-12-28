// v6.0 DIRECTOR'S CUT — 2.5D STICK-WAR RTS ENGINE (js/rts.js)
// - Wide 4400px x 2.5D depth (-48..+48) battlefield with real unit separation & military formations
// - Always-active per-slot Training Queue (+ Right-Click Cancel 100% Refund!)
// - In-Match Field Tech Upgrades (TAMBANG / SENJATA / ARMOR Lv.1-3) + Active Squad Role Synergies
// - Parachuting Mid-Map Supply Crates (+120 Scrap), Boss Phase-2 Rage, Shell Casings & Smoke Plumes
// - Skill-expressive 2.5D Take Over: 4-dir movement, Manual Ballistic Aim + HEADSHOT 2.2x crits,
//   3-hit Melee Combo + timed PARRY (reflect/stun), 2.5D Dash i-frames, Kill Streak Momentum, & Rhythm Mining

import { TUNE } from './combat.js?v=95';
import { rtsProfile } from './balance.js?v=3';
import { FOES, ARMS, CH_FOES, SYNERGY, synergyOf, typeMult } from './rules.js?v=95';
import { foeBy, FOE_MZ } from './foes.js?v=12';
import { SPELLS, HIT, SIEGE, spellK } from './spells.js?v=3';
import { MORE_RT, lineOf, adjOf, watchMore, wallOf, hitWall, moreDied, moreAttack, stepMore } from './musuh.js?v=1';

export const WORLD_W = 4400;
const GUN_Z = { LANDSHIP: -48, HOVERCRAFT: -58, WARSHIP: -52, SUBMARINE: -46, CARRIER: -52 };       // height of the turret barrel, per class
export const GROUND_Y_MIN = -48;
export const GROUND_Y_MAX = 48;
export const ALLY_BASE_X = 195;
export const FOE_BASE_X = 4205;
export const DEFEND_X = 1040;
export const FOE_DEFEND_X = 3360;
export const TOWER_X = 2200;
export const SCRAP_NODES = [
  { x: 375, y: -26 },
  { x: 485, y: 22 },
  { x: 605, y: -14 },
];
export const MID_NODES = [
  { x: 1830, y: -22 },
  { x: 2570, y: 20 },
];
export const FOE_NODES = [
  { x: 3795, y: -22 },
  { x: 3915, y: 24 },
  { x: 4025, y: -14 },
];
export const POP_MAX = 24;
export const QUEUE_MAX = 5;
export const LEADER_AURA_R = 250;
// v8.9: only grade S and up can take the leader seat (slot 1); below that slot 1 is a normal unit
export const LEADER_MIN_GRADE = 'S';
export const canLead = (p) => (p?.gradeIdx ?? -1) >= 6;

// v6.0 In-Match Field Tech Upgrades (Stick War / RTS economic & army progression!)
// v8.9 field tech: 5 levels each, smaller steps, rising cost (max level ~ the old lv 3)
export const TECH_SPEC = {
  mine:  { key: 'mine',  icon: '⛏', name: 'TAMBANG', costs: [80, 140, 210, 290, 380], mine: 0.15,
    desc: 'Drone nambang lebih cepat & bawa lebih banyak scrap' },
  arms:  { key: 'arms',  icon: '⚔', name: 'SENJATA', costs: [100, 170, 250, 340, 450], atk: 0.09, aspd: 0.05,
    desc: 'Semua pasukan nembak lebih sakit & lebih cepat' },
  armor: { key: 'armor', icon: '🛡', name: 'ARMOR',   costs: [100, 170, 250, 340, 450], hp: 0.11, fix: 0.10, baseFix: 0.06,
    desc: 'Semua pasukan lebih tebal + langsung diperbaiki tiap upgrade' },
  // v10.0 in-match base upgrade: pop cap 24 -> 30 -> 36 -> 42, base HP + turret +15%/lv, small repair
  base:  { key: 'base',  icon: '🏰', name: 'MARKAS',  costs: [200, 350, 550], pop: 6, fort: 0.15, baseFix: 0.10,
    desc: 'Cap populasi +6, HP markas naik, turret markas dapat senjata baru' },
};
const techLv = (r, k) => r.tech[k] || 0;
const mineMultOf = (r) => 1 + techLv(r, 'mine') * TECH_SPEC.mine.mine + r.card.mine;
const armsAtkOf = (r) => (1 + techLv(r, 'arms') * TECH_SPEC.arms.atk) * (1 + r.card.atk);
const armsAspdOf = (r) => 1 + techLv(r, 'arms') * TECH_SPEC.arms.aspd + r.card.aspd;
const armorHpOf = (r) => (1 + techLv(r, 'armor') * TECH_SPEC.armor.hp) * (1 + r.card.hp);

// v14 INFINITE only: one of three cards after every 5 waves, kept until the run ends
export const CARD_EVERY = 5;
export const CARDS = {
  atk: { name: 'PELURU PANAS', col: '#ff8a3a', v: 0.15, text: 'Damage semua mesin dan spell +15%' },
  hp: { name: 'BAJA TEBAL', col: '#5bff9b', v: 0.15, text: 'HP semua mesin +15%' },
  aspd: { name: 'MESIU CEPAT', col: '#ffd34a', v: 0.10, text: 'Semua mesin nembak 10% lebih cepat' },
  mine: { name: 'URAT EMAS', col: '#ffc938', v: 0.30, text: 'Hasil tambang drone +30%' },
  pop: { name: 'HANGAR TAMBAHAN', col: '#45e3ff', v: 6, text: 'Batas pasukan +6' },
  limit: { name: 'KEMBARAN', col: '#ff7ad9', v: 1, text: 'Mesin yang dibatesin boleh nambah 1 lagi, kecuali leader' },
  spell: { name: 'PIKIRAN KILAT', col: '#c27dff', v: 0.15, text: 'Jeda spell 15% lebih singkat', need: (r) => r.spells.length > 0 },
  orbit: { name: 'KONTRAK SATELIT', col: '#7cf6ff', v: 1, text: 'Harga orbit turun 1 tingkat', need: (r) => r.orbitN > 0 },
  regen: { name: 'MONTIR KELILING', col: '#8dff9a', v: 0.008, text: 'Semua mesin pulih 0,8% HP tiap detik' },
  boom: { name: 'BANGKAI MELEDAK', col: '#ff5a3a', v: 1, text: 'Musuh yang hancur meledak dan ngenain temennya' },
  base: { name: 'BENTENG BARU', col: '#9fc4e6', v: 0, text: 'HP markas pulih 40%', need: (r) => r.allyBase.hp < r.allyBase.hpMax * 0.8 },
};
export function takeCard(r, key) {
  if (!r.offer?.includes(key)) return false;
  const c = CARDS[key];
  r.offer = null; r.took[key] = (r.took[key] || 0) + 1;
  if (key === 'hp') for (const a of r.allies) if (a.alive) { const k = (1 + r.card.hp + c.v) / (1 + r.card.hp), up = Math.round(a.hpMax * (k - 1)); a.hpMax += up; a.hp += up; }
  if (key === 'regen') for (const a of r.allies) a.regen += c.v;
  if (key === 'pop') r.popMax += c.v;
  if (key === 'limit') for (const sl of r.deck) if (sl.maxActive && !sl.isLeader) sl.maxActive += 1;
  if (key === 'orbit') r.orbitN = Math.max(0, r.orbitN - 1);
  if (key === 'base') r.allyBase.hp = Math.min(r.allyBase.hpMax, r.allyBase.hp + r.allyBase.hpMax * 0.4);
  r.card[key] = (r.card[key] || 0) + c.v;
  if (key === 'mine') for (const d of r.drones) if (d.alive) d.carryMax = Math.round(DRONE_SPEC.carry * mineMultOf(r));
  pushBanner(r, c.name, c.col, ''); pushEv(r, 'tech');
  return true;
}
// v14 INFINITE only: an orbital strike over the whole front, paid with scrap; every call costs half as much again
export const orbitCost = (r) => Math.round((1500 * 1.5 ** r.orbitN) / 50) * 50;
export function callOrbit(r) {
  if (r.mode !== 'infinite' || r.over || r.orbitT > 0 || r.scrap < orbitCost(r) || !r.foes.some((f) => f.alive)) return false;
  r.scrap -= orbitCost(r); r.orbitN++; r.orbitT = 6;
  const src = { side: 'ally', crit: 0.1, ult: 0, ultMax: 0 }, atk = r.allyRefAtk * armsAtkOf(r), L = r.foes.filter((f) => f.alive);
  const x0 = Math.min(...L.map((f) => f.x)), x1 = Math.max(...L.map((f) => f.x));
  r.hazards.push({ k: 'nova', src, x: x0 - 130, vx: (x1 - x0 + 260) / 3, y: 0, z: 0, r: 190, t: 0, dur: 3, tickT: 0, dps: Math.max(atk * 26, r.foeRefHp * 1.1), big: true, col: '#7cf6ff' });
  r.shake = Math.max(r.shake, 12); pushEv(r, 'ulti'); pushBanner(r, 'SERANGAN ORBIT!', '#7cf6ff', '');
  return true;
}

export const DRONE_SPEC = {
  cost: 55,
  cd: 4.0,
  pop: 1,
  max: 6,
  carry: 30, // v10.0 economy slowdown (was 42)
  mineTime: 2.6,
  spd: 68,
  hp: 250,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = Math.random;
const pick = (a) => a[Math.floor(R() * a.length)];

const FOE_RTS = {
  drone:   { spd: 66, range: 215, melee: false, air: true,  shot: 'bullet', scale: 0.78, pop: 1, cost: 75,  role: 'air' },
  trooper: { spd: 46, range: 260, melee: false, air: false, shot: 'bullet', scale: 0.90, pop: 1, cost: 85,  role: 'ranged', kite: true, aa: true },
  brute:   { spd: 50, range: 76,  melee: true,  air: false, shot: 'slash',  scale: 1.08, pop: 2, cost: 115, role: 'front',  skill: 'charge', skCd: 9.5 },
  hover:   { spd: 62, range: 255, melee: false, air: false, shot: 'laser',  scale: 0.94, pop: 1, cost: 105, role: 'ranged', kite: true },
  tank:    { spd: 34, range: 320, melee: false, air: false, shot: 'shell',  scale: 1.18, pop: 2, cost: 155, role: 'front',  skill: 'barrage', skCd: 11.5 },
  arty:    { spd: 32, range: 470, melee: false, air: false, shot: 'mortar', scale: 1.10, pop: 2, cost: 165, role: 'siege',  skill: 'barrage', skCd: 10.0, kite: true },
  sniper:  { spd: 44, range: 495, melee: false, air: false, shot: 'snipe',  scale: 0.94, pop: 1, cost: 145, role: 'ranged', skill: 'snipe',   skCd: 8.5,  kite: true, aa: true },
  jet:     { spd: 74, range: 275, melee: false, air: true,  shot: 'bullet', scale: 1.00, pop: 2, cost: 140, role: 'air',    aa: true },
  heli:    { spd: 56, range: 295, melee: false, air: true,  shot: 'rocket', scale: 1.04, pop: 2, cost: 155, role: 'air',    aa: true },
  gunboat: { spd: 40, range: 295, melee: false, air: false, shot: 'bullet', scale: 1.06, pop: 2, cost: 135, role: 'ranged' },
  frigate: { spd: 36, range: 365, melee: false, air: false, shot: 'rocket', scale: 1.22, pop: 3, cost: 205, role: 'siege',  skill: 'barrage', skCd: 11.0 },
  cmdr:    { spd: 42, range: 315, melee: false, air: false, shot: 'plasma', scale: 1.14, pop: 2, cost: 195, role: 'support', skill: 'rally',  skCd: 10.5, kite: true, aa: true },
  gen:     { spd: 30, range: 230, melee: false, air: false, shot: 'laser',  scale: 1.08, pop: 2, cost: 160, role: 'support', skill: 'rally',  skCd: 11.0 },
  mini:    { spd: 42, range: 94,  melee: true,  air: false, shot: 'shell',  scale: 1.36, pop: 3, cost: 275, role: 'front',  skill: 'charge', skCd: 8.5 },
  boss:    { spd: 32, range: 300, melee: false, air: false, shot: 'shell',  scale: 1.72, pop: 5, cost: 480, role: 'boss',   skill: 'boss',   skCd: 9.0, isBoss: true },
  ...MORE_RT, // KAMPANYE only: no other mode has them in its lists
};
// what js/musuh.js needs from here
const KIT = { addFx, addDecal, pushEv, spawnDebris, spawnSmoke, spawnFoe, dealDamage, hitBase, recalcPop, base: ALLY_BASE_X };

const SHOT_KIND = {
  gatling: 'bullet', cannon: 'shell', shotgun: 'pellet', rail: 'rail', sniper: 'snipe',
  grenade: 'grenade', rocket: 'rocket', missile: 'missile', flamer: 'flame',
  beam: 'beam', pulse: 'laser', plasma: 'plasma', arc: 'arc',
};
const PROJ_SPD = {
  bullet: 640, pellet: 580, shell: 460, rocket: 400, missile: 420,
  grenade: 360, flame: 330, laser: 820, plasma: 450, mortar: 350,
  rail: 1350, snipe: 1450, beam: 1350, arc: 1350,
};

function foeBaseFromPower(enemyPwr, ch = 1) {
  const squadDiv = Math.min(3.5, 1.35 + (Math.max(1, ch) - 1) * 0.45);
  const unitPwr = Math.max(55, enemyPwr / squadDiv);
  const hp = Math.round(3.4 * Math.pow(unitPwr, 0.80) * 1.48);
  const atk = Math.max(11, 0.46 * Math.pow(unitPwr, 0.85) * 0.72);
  return { hp, atk, unitPwr };
}

export function createRTS(m, units, opts = {}) {
  const mode = opts.raid ? 'boss' : opts.endless ? 'infinite' : 'campaign';
  const ch = m.ch || 1;
  const profiles = units.slice(0, 5).map((u) => rtsProfile(u));

  const allyAvgHp = profiles.length ? profiles.reduce((a, p) => a + p.cs.hpMax, 0) / profiles.length : 200;
  const allyAvgAtk = profiles.length ? profiles.reduce((a, p) => a + p.cs.atk * TUNE.ally, 0) / profiles.length : 40;

  const enemyPwr = Math.max(100, m.enemy || 120);
  const foeRef = foeBaseFromPower(enemyPwr, ch);
  // v8.8 campaign foe strength: calibrated so the mission label (squad power / enemy power) means something.
  // Before this a squad labelled BAHAYA (1/3 of the enemy power) still won 100%. Bab 1 ramps in gently.
  const foeK = mode !== 'campaign' ? 1
    : adjOf(m) * (ch === 1 // adjOf: missions with the machines of musuh.js stay as hard as they were
      ? 1 + ((m.idx || 1) - 1) * 0.55
    : clamp(3.4 * Math.pow(enemyPwr / 1000, 0.18), 1, 7) // v8.9: -15% (user found it too hard)
      * (1 + 0.4 * clamp((14 - m.i) / 9, 0, 1))); // v12: bab 2-3 up (+40% at 2-1, fading to 0 at 3-5): squads got stronger once RONGSOK parts were gone

  const allyBaseMax = Math.round(Math.max(1600, allyAvgHp * 9.5 + foeRef.hp * 4.0));
  const foeBaseMax = mode === 'boss'
    ? (opts.raid?.max || 20000000)
    : mode === 'infinite'
      ? 99999999
      : Math.round(Math.max(1150, foeRef.hp * (m.kind === 'boss' ? 11.5 : m.kind === 'elite' ? 9.5 : 8.0)));

  const line = mode === 'campaign' ? lineOf(m) : m.foes;
  const rawPool = (line && line.length ? line : CH_FOES[ch] || ['trooper']).filter((k) => k !== 'boss');
  const foePool = [...new Set(rawPool)];
  if (!foePool.some((k) => !FOE_RTS[k]?.air)) foePool.push('trooper');

  const isEarlyIntro = mode === 'campaign' && ch === 1 && (m.idx || 1) <= 2;

  // v6.0 Active Squad Role Synergies wired directly from Hangar deck into RTS!
  const synList = synergyOf(profiles.map((p) => p.role).filter(Boolean));
  const syn = {
    list: synList,
    def: 0, crit: 0, steal: 0, area: 0, dmg: 0, range: 0, regen: 0, slow: 0, od: 0,
  };
  for (const s of synList) {
    const d = SYNERGY[s.key];
    if (!d) continue;
    if (d.def) syn.def += d.def[s.lvl];
    if (d.crit) syn.crit += d.crit[s.lvl];
    if (d.steal) syn.steal += d.steal[s.lvl];
    if (d.area) syn.area += d.area[s.lvl];
    if (d.dmg) { syn.dmg += d.dmg[s.lvl]; syn.range += 55; }
    if (d.regen) syn.regen += d.regen[s.lvl];
    if (d.slow) syn.slow += d.slow[s.lvl];
    if (d.od) syn.od += d.od[s.lvl];
  }

  const r = {
    m, mode, ch,
    biome: m.biome || 'concrete',
    title: opts.title || m.name || 'OPERASI',
    t: 0,
    tLimit: mode === 'boss' ? (opts.raid?.time || 90) : mode === 'infinite' ? 9999 : 420,
    over: false, win: false, seq: 1,

    allyRefHp: allyAvgHp,
    allyRefAtk: allyAvgAtk,
    foeRefHp: foeRef.hp * foeK,
    foeRefAtk: foeRef.atk * foeK,

    // Economy & Pop (including queued reservations!)
    scrap: mode === 'boss' ? (opts.raid?.scrap ?? 360) : 160, // v10.0 slowdown (was 480 / 210)
    scrapTotal: 0,
    scrapRate: 0,
    pop: 0,
    popMax: POP_MAX,

    stance: 'defend',

    // Diegetic Center Control Beacon (x = 2200)
    tower: {
      x: TOWER_X, cap: 0, owner: null, turretCd: 0, contested: false, auraPulse: 0,
    },

    allyBase: {
      x: ALLY_BASE_X, hp: allyBaseMax, hpMax: allyBaseMax,
      turretCd: 0, turretAtk: Math.round(Math.max(24, allyAvgAtk * 0.9 + foeRef.atk * 0.6)), flash: 0,
    },
    foeBase: {
      x: FOE_BASE_X,
      hp: mode === 'boss' ? (opts.raid?.hp || foeBaseMax) : foeBaseMax,
      hpMax: foeBaseMax,
      name: mode === 'boss' ? (opts.raid?.name || 'TITAN KALADRI') : `MARKAS ${m.name.toUpperCase()}`,
      turretCd: 0, turretAtk: Math.round(foeRef.atk * 1.25), flash: 0,
      rein60: false, rein25: false,
    },

    // Smart Enemy Commander AI (Fair opening buildup — never rushes mid at second 2!)
    ai: {
      scrap: mode === 'campaign' ? (isEarlyIntro ? 60 : Math.round((105 + ch * 10) * 0.65)) : 160,
      pop: 0,
      popMax: isEarlyIntro ? 10 : Math.min(36, 12 + ch * 2),
      maxDrones: isEarlyIntro ? 2 : Math.min(4, 2 + Math.floor(ch / 3)),
      stance: 'defend',
      thinkT: 2.2,
      trainCd: isEarlyIntro ? 6.8 : 5.2,
      droneCd: 4.5,
      contestAt: isEarlyIntro ? 36 : Math.max(24, 33 - ch),
      waveSize: isEarlyIntro ? 3 : Math.min(8, 3 + Math.floor(ch * 0.6)),
      pushCooldown: 0, garrisonT: 0, garrisonUsed: false, raidDefend: false,
      raidT: isEarlyIntro ? 1e9 : ch === 1 ? 75 : 55, // v8.7 flank raid timer
      popBase: isEarlyIntro ? 10 : Math.min(36, 12 + ch * 2),
      matchPop: 0,
      popRatio: isEarlyIntro ? 0.6 : Math.min(1.15, 0.85 + ch * 0.03), // enemy units per player field unit
      unitCap: 0,
      matchK: (isEarlyIntro ? 0.5 : 1.8 + ch * 0.12) * 0.65, // extra enemy scrap/s per player field pop
      plan: 'BANGUN EKONOMI',
    },

    // Always-Active Training Queue (Slot 0 = Drone, Deck[0] = LEADER, Deck[1..4] = POP-limited except EX+/GOD 1x)
    // Solo-squad safety: if player only has 1 blueprint (Bab 1-1/1-2), Slot 1's 1st live unit is Leader & extra copies spawn as troops!
    droneQ: 0,
    droneTrainT: 0,
    deck: profiles.map((p, idx) => ({
      idx, p,
      isLeader: idx === 0 && canLead(p),
      maxActive: (idx === 0 && canLead(p) && profiles.length > 1) ? 1 : (p.maxActive || 0),
      q: 0,
      trainT: 0,
      trainDur: Math.min(8.5, Math.max(2.4, p.cd * 0.45)),
      deployed: 0,
    })),

    allies: [],
    drones: [],
    foes: [],
    foeDrones: [],
    miniDrones: [],
    proj: [],
    teles: [],
    hazards: [],
    card: { atk: 0, hp: 0, aspd: 0, mine: 0, spell: 0, regen: 0, boom: 0 }, took: {}, offer: null, offered: 0, orbitN: 0, orbitT: 0, // INFINITE cards and orbit
    drops: [],   // spell bombs still waiting to fall
    debris: [],  // Flying bouncing metal chunks & brass shell casings
    smoke: [],   // Rising pixel smoke & rocket trails
    decals: [],  // Ground scorch marks & impact craters
    crates: [],  // Parachuting mid-map Supply Crates (+120 Scrap)
    crateNextT: mode === 'boss' ? 9999 : 34,
    fx: [],
    banners: [],
    ev: [],

    // v6.0 Field Tech Levels & Active Role Synergies
    tech: { mine: 0, arms: 0, armor: 0, base: 0 },
    syn,

    // Skill-Expressive 2.5D Take Over State + Kill Streak Momentum
    ctrlId: null,
    streak: 0,
    streakT: 0,
    input: {
      left: false, right: false, up: false, down: false,
      fire: false, block: false,
      aimX: 0, aimZ: -28, aimActive: false,
      charge: 0,
    },
    mineBeat: 0, // 0..1 rhythm pulse for Drone manual active mining

    hitStop: 0,
    shake: 0,

    enemyPwr, foePool, odd: foePool.some((k) => MORE_RT[k]),
    wave: 1, waveKills: 0, waveGoal: 5, spawnT: 4.0,
    endless: opts.endless || null,
    raid: opts.raid || null,
    raidBoss: null,

    score: 0, kills: 0, lost: 0, dealtAll: 0, dealt: {}, broken: 0, od: 0,
    stats: { headshots: 0, parries: 0, crates: 0, techBought: 0, maxStreak: 0 },
    auto: !!opts.auto,
    spells: (opts.spells || []).map(({ key, lv }) => ({ key, lv, cd: SPELLS[key].cd * 0.35 })), // the player fires these by hand
  };

  spawnDroneNow(r, true);
  spawnDroneNow(r, true);
  if (mode === 'campaign') {
    spawnFoeDrone(r, true);
    if (!isEarlyIntro) spawnFoeDrone(r, true);
  }

  if (mode === 'boss') {
    r.raidBoss = spawnFoe(r, 'boss', { x: FOE_BASE_X - 240, y: 0, raid: true });
    r.raidBoss.ev = opts.raid?.ev || null; // EVENT BOSS: drawn by event_art.js
    spawnFoe(r, 'brute', { x: FOE_BASE_X - 440, y: -22 });
    spawnFoe(r, r.raidBoss.ev ? 'sniper' : 'tank', { x: FOE_BASE_X - 360, y: 24 });
    pushBanner(r, `${r.raidBoss.ev ? 'EVENT BOSS' : 'WORLD BOSS'} · ${r.foeBase.name}`, '#ff4d6a', '');
  } else if (mode === 'infinite') {
    spawnInfiniteWave(r, 1);
  } else {
    // Fair opening: both sides start with Drones only and build up before clashing at Mid!
    pushBanner(r, `MISI ${m.id} · ${m.name.toUpperCase()}`, '#ffd24a', '');
  }

  recalcPop(r);
  return r;
}

function pushBanner(r, title, col = '#45e3ff', sub = '') {
  r.banners.push({ title, sub, col, t: 0, dur: 1.9 });
  if (r.banners.length > 2) r.banners.shift();
}
function pushEv(r, type, extra = {}) { r.ev.push({ type, ...extra }); }
function addFx(r, f) {
  r.fx.push({ t: 0, ...f });
  if (r.fx.length > 220) r.fx.splice(0, r.fx.length - 220);
}
function addDecal(r, x, y, rad, col = '#141920') {
  r.decals.push({ x, y, r: rad, col, t: 0, dur: 14 });
  if (r.decals.length > 42) r.decals.shift();
}
function spawnDebris(r, x, y, z, col, count = 6) {
  for (let i = 0; i < count; i++) {
    r.debris.push({
      x, y, z: z - 8,
      vx: (R() - 0.5) * 260, vy: (R() - 0.5) * 40, vz: -(110 + R() * 170),
      col: i % 2 === 0 ? col : '#4a5566',
      sz: 2 + Math.floor(R() * 3),
      t: 0, dur: 1.4 + R() * 0.9,
    });
  }
  if (r.debris.length > 96) r.debris.splice(0, r.debris.length - 96);
}
function spawnShellCasing(r, x, y, z, dir) {
  r.debris.push({
    x, y, z,
    vx: -dir * (45 + R() * 55), vy: (R() - 0.5) * 24, vz: -(75 + R() * 55),
    col: '#f2c84b', sz: 2, t: 0, dur: 0.9,
  });
  if (r.debris.length > 96) r.debris.shift();
}
function spawnSmoke(r, x, y, z, col = '#2a323d', sz = 5, dur = 0.75) {
  r.smoke.push({ x, y, z, vx: (R() - 0.5) * 14, vz: -(18 + R() * 20), col, sz, t: 0, dur });
  if (r.smoke.length > 110) r.smoke.shift();
}

export function recalcPop(r) {
  let pop = r.droneQ * DRONE_SPEC.pop;
  for (const d of r.drones) if (d.alive) pop += DRONE_SPEC.pop;
  for (const sl of r.deck) pop += sl.q * sl.p.pop;
  for (const a of r.allies) if (a.alive) pop += a.pop;
  r.pop = pop;

  let fpop = 0;
  for (const fd of r.foeDrones) if (fd.alive) fpop += 1;
  for (const f of r.foes) if (f.alive && !f.raider && !f.nest) fpop += (f.pop || 1);
  r.ai.pop = fpop;
  return pop;
}

export function activeOfSlot(r, slotIdx) {
  let n = 0;
  for (const a of r.allies) if (a.alive && a.slotIdx === slotIdx) n++;
  return n;
}

// ---- ALWAYS-ACTIVE TRAINING QUEUE (Stick War: Legacy Style!) ----
export function canQueueDrone(r) {
  const liveAndQ = r.drones.filter((d) => d.alive).length + r.droneQ;
  if (liveAndQ >= DRONE_SPEC.max) return { ok: false, reason: 'MAKS' };
  if (r.droneQ >= QUEUE_MAX) return { ok: false, reason: 'PENUH' };
  if (r.pop + DRONE_SPEC.pop > r.popMax) return { ok: false, reason: 'POP' };
  if (r.scrap < DRONE_SPEC.cost) return { ok: false, reason: `${DRONE_SPEC.cost}` };
  return { ok: true, reason: '' };
}

export function queueDrone(r) {
  if (!canQueueDrone(r).ok) return false;
  r.scrap -= DRONE_SPEC.cost;
  if (r.droneQ === 0) r.droneTrainT = DRONE_SPEC.cd;
  r.droneQ++;
  recalcPop(r);
  pushEv(r, 'use');
  return true;
}

export function cancelQueueDrone(r) {
  if (r.droneQ <= 0) return false;
  r.droneQ--;
  r.scrap += DRONE_SPEC.cost;
  if (r.droneQ === 0) r.droneTrainT = 0;
  recalcPop(r);
  pushEv(r, 'use');
  return true;
}

export function canQueueSlot(r, slotIdx) {
  const sl = r.deck[slotIdx];
  if (!sl) return { ok: false, reason: 'KOSONG' };
  const p = sl.p;
  const activePlusQ = activeOfSlot(r, slotIdx) + sl.q;
  if (sl.maxActive > 0 && activePlusQ >= sl.maxActive) return { ok: false, reason: 'AKTIF' };
  if (sl.q >= QUEUE_MAX) return { ok: false, reason: 'PENUH' };
  if (r.pop + p.pop > r.popMax) return { ok: false, reason: 'POP' };
  if (r.scrap < p.cost) return { ok: false, reason: `${p.cost}` };
  return { ok: true, reason: '' };
}

export function queueBlueprint(r, slotIdx) {
  if (!canQueueSlot(r, slotIdx).ok) return false;
  const sl = r.deck[slotIdx];
  r.scrap -= sl.p.cost;
  if (sl.q === 0) sl.trainT = sl.trainDur;
  sl.q++;
  recalcPop(r);
  pushEv(r, 'use');
  return true;
}

export function cancelQueueBlueprint(r, slotIdx) {
  const sl = r.deck[slotIdx];
  if (!sl || sl.q <= 0) return false;
  sl.q--;
  r.scrap += sl.p.cost;
  if (sl.q === 0) sl.trainT = 0;
  recalcPop(r);
  pushEv(r, 'use');
  return true;
}

// ---- v6.0 IN-MATCH FIELD TECH UPGRADES ----
export function techCost(r, key) {
  const spec = TECH_SPEC[key];
  if (!spec) return null;
  const lv = r.tech[key] || 0;
  return lv >= spec.costs.length ? null : spec.costs[lv];
}

export function canUpgradeTech(r, key) {
  const cost = techCost(r, key);
  if (cost == null) return { ok: false, cost: null, reason: 'MAKS' };
  if (r.scrap < cost) return { ok: false, cost, reason: `${cost}` };
  return { ok: true, cost, reason: '' };
}

export function buyTechUpgrade(r, key) {
  const chk = canUpgradeTech(r, key);
  if (!chk.ok) return false;
  r.scrap -= chk.cost;
  r.tech[key] = (r.tech[key] || 0) + 1;
  r.stats.techBought++;
  const lv = r.tech[key];
  pushEv(r, 'tech');

  if (key === 'mine') {
    const carry = Math.round(DRONE_SPEC.carry * mineMultOf(r));
    for (const d of r.drones) if (d.alive) d.carryMax = carry;
    addFx(r, { k: 'text', x: ALLY_BASE_X + 70, y: 0, z: -88, text: `TAMBANG LV.${lv}!`, col: '#ffd24a', big: true, dur: 1.1 });
  } else if (key === 'arms') {
    for (const a of r.allies) {
      if (!a.alive) continue;
      addFx(r, { k: 'shock', x: a.x, y: a.y, z: -24, r: 42, col: '#ff8a3a', dur: 0.35 });
    }
    addFx(r, { k: 'text', x: ALLY_BASE_X + 70, y: 0, z: -88, text: `SENJATA LV.${lv}! ATK +${Math.round(lv * TECH_SPEC.arms.atk * 100)}%`, col: '#ff8a3a', big: true, dur: 1.1 });
  } else if (key === 'armor') {
    // Live units get the same Max HP a fresh spawn would (was +16% compounding vs +18% on spawn) + a field repair
    const sp = TECH_SPEC.armor;
    const grow = (1 + lv * sp.hp) / (1 + (lv - 1) * sp.hp);
    for (const a of r.allies) {
      if (!a.alive) continue;
      const bonus = Math.round(a.hpMax * (grow - 1));
      a.hpMax += bonus;
      a.hp = Math.min(a.hpMax, a.hp + bonus + Math.round(a.hpMax * sp.fix));
      addFx(r, { k: 'shock', x: a.x, y: a.y, z: -24, r: 44, col: '#5bff9b', dur: 0.38 });
    }
    r.allyBase.hp = Math.min(r.allyBase.hpMax, r.allyBase.hp + Math.round(r.allyBase.hpMax * sp.baseFix));
    addFx(r, { k: 'text', x: ALLY_BASE_X + 70, y: 0, z: -88, text: `ARMOR LV.${lv}! +PERBAIKAN`, col: '#5bff9b', big: true, dur: 1.1 });
  } else if (key === 'base') {
    const sp = TECH_SPEC.base, B = r.allyBase, k = (1 + lv * sp.fort) / (1 + (lv - 1) * sp.fort);
    r.popMax += sp.pop;
    const add = Math.round(B.hpMax * (k - 1));
    B.hpMax += add;
    B.hp = Math.min(B.hpMax, B.hp + add + Math.round(B.hpMax * sp.baseFix));
    B.turretAtk = Math.round(B.turretAtk * k);
    addFx(r, { k: 'shock', x: ALLY_BASE_X, y: 0, z: -40, r: 70, col: '#45e3ff', dur: 0.45 });
    addFx(r, { k: 'text', x: ALLY_BASE_X + 70, y: 0, z: -88, text: `MARKAS LV.${lv}! CAP ${r.popMax}`, col: '#45e3ff', big: true, dur: 1.2 });
  }
  return true;
}

// Compatibility aliases
export const canDeploySlot = canQueueSlot;
export const deployBlueprint = queueBlueprint;
export const spawnDrone = (r, free = false) => (free ? spawnDroneNow(r, true) : queueDrone(r));

function spawnDroneNow(r, free = false) {
  const live = r.drones.filter((d) => d.alive).length;
  const node = SCRAP_NODES[live % SCRAP_NODES.length];
  const hp = Math.round(Math.max(180, r.allyRefHp * 0.75 + r.foeRefHp * 0.35));
  const carry = Math.round(DRONE_SPEC.carry * mineMultOf(r));
  const d = {
    id: `dr${r.seq++}`,
    side: 'ally', isDrone: true, name: 'DRONE SCRAP', grade: 'C',
    x: free ? ALLY_BASE_X + 75 + live * 50 : ALLY_BASE_X + 38,
    y: clamp(node.y + (R() - 0.5) * 14, GROUND_Y_MIN, GROUND_Y_MAX),
    dir: 1, vx: 0, vy: 0, hp, hpMax: hp,
    spd: DRONE_SPEC.spd, pop: DRONE_SPEC.pop,
    nodeX: node.x, nodeY: node.y,
    cargo: 0, carryMax: carry, mineT: 0, st: 'toNode',
    inBase: false, alive: true, flash: 0, swing: 0, bob: R() * 6,
    dashCd: 0, invulnT: 0,
  };
  r.drones.push(d);
  recalcPop(r);
  if (!free) {
    pushEv(r, 'launch');
    addFx(r, { k: 'text', x: d.x, y: d.y, z: -40, text: '+DRONE', col: '#ffd24a', dur: 0.85 });
  }
  return d;
}

function spawnFoeDrone(r, free = false) {
  const live = r.foeDrones.filter((d) => d.alive).length;
  if (live >= r.ai.maxDrones) return null;
  if (!free) {
    if (r.ai.droneCd > 0 || r.ai.scrap < 55 || r.ai.pop + 1 > r.ai.popMax) return null;
    r.ai.scrap -= 55;
    r.ai.droneCd = 6.5;
  }
  const node = FOE_NODES[live % FOE_NODES.length];
  const hp = Math.round(Math.max(95, r.foeRefHp * 0.65));
  const d = {
    id: `fdr${r.seq++}`,
    side: 'foe', isDrone: true, name: 'DRONE MUSUH', armor: 'ringan',
    x: free ? FOE_BASE_X - 80 - live * 50 : FOE_BASE_X - 38,
    y: clamp(node.y + (R() - 0.5) * 14, GROUND_Y_MIN, GROUND_Y_MAX),
    dir: -1, vx: 0, vy: 0, hp, hpMax: hp,
    spd: 58, pop: 1, nodeX: node.x, nodeY: node.y,
    cargo: 0, carryMax: 27, mineT: 0, st: 'toNode',
    inBase: false, alive: true, flash: 0, swing: 0, bob: R() * 6,
    bounty: 24,
  };
  r.foeDrones.push(d);
  recalcPop(r);
  return d;
}

function spawnAllyUnitNow(r, slotIdx) {
  const sl = r.deck[slotIdx];
  const p = sl.p;
  const cs = p.cs;
  const isLeader = !!sl.isLeader && !r.allies.some((x) => x.alive && x.isLeader);
  const isUnique = !!p.isUnique;
  sl.deployed++;

  // Hybrid Leader System + In-Match Armor Tech + Squad Synergies!
  const armorTech = armorHpOf(r);
  // Grade tiers (v8.2): 1 ELITE S/SS, 2 JAGOAN SSS/SSS+, 3 RAKSASA EX..GOD; each tier keeps the perks below it
  const gTier = p.gradeIdx >= 10 ? 3 : p.gradeIdx >= 8 ? 2 : p.gradeIdx >= 6 ? 1 : 0;
  // what the tier adds to HP and damage already sits in cs (balance.js)
  const hpMax = Math.round(Math.max(185, cs.hpMax * 2.2 * (isLeader ? 1.35 : 1) * armorTech));
  const atk = Math.max(15, cs.atk * TUNE.ally * 1.05 * (isLeader ? 1.20 : 1) * (!p.isMelee && r.syn.dmg ? 1 + r.syn.dmg : 1));
  const shMax = (cs.shield ? Math.round(hpMax * cs.shield.k) : 0) + (gTier >= 1 ? Math.round(hpMax * 0.2) : 0);

  // Spread spawned units across the 2.5D depth lane cleanly!
  const laneSlot = ((r.seq * 37) % 5) - 2; // -2..+2
  const formY = p.kelas === 'MECHA' ? laneSlot * 21 : laneSlot * 18 + (R() - 0.5) * 8;

  const u = {
    id: `a${r.seq++}`, uid: p.uid, slotIdx, side: 'ally', isDrone: false,
    name: p.name, grade: p.grade, gradeIdx: p.gradeIdx, kelas: p.kelas, role: p.role,
    by: p.by, p, slots4: p.slots4,
    isLeader, isUnique, isAce: isLeader || isUnique || gTier >= 2, gTier, splash: gTier >= 3 ? 0.4 : 0, gAura: false,
    scale: isLeader ? Math.max(1.8, p.scale * 1.38) : p.scale, pop: p.pop,
    air: p.air, isMelee: p.isMelee, armKind: p.armKind,
    shot: SHOT_KIND[p.armKind] || 'slash', dmgType: cs.basic.dmg || 'kin',
    W: ARMS[p.armKind] || cs.basic, bm: cs.basic.mult || 0.9,

    x: ALLY_BASE_X + 42,
    y: clamp(formY, GROUND_Y_MIN + 6, GROUND_Y_MAX - 6),
    formY: clamp(formY, GROUND_Y_MIN + 6, GROUND_Y_MAX - 6),
    dir: 1, vx: 0, vy: 0,
    hp: hpMax, hpMax, atk,
    aspd: clamp((cs.aspd || 1) * 0.82, 0.48, 1.6),
    crit: Math.min(0.75, (cs.crit || 0.1) + (r.syn.crit || 0)),
    dodge: cs.dodge || 0.04, cdmg: cs.cdmg || 0, bossX: cs.bossX || 0, steal: cs.steal || 0,
    regen: (cs.regen || 0) + (r.syn.regen || 0) + r.card.regen,
    range: p.range + (!p.isMelee ? (r.syn.range || 0) : 0),
    spd: p.moveSpd * 1.08,
    armorK: (p.kelas === 'WARSHIP' || p.kelas === 'LANDSHIP' ? 0.84 : 1) * (1 - (r.syn.def || 0)) * (1 - (cs.armor || 0)),
    kbImmune: p.kelas === 'LANDSHIP' || isLeader || isUnique || gTier >= 2,

    barrier: shMax, barrierMax: shMax,
    atkT: 0.4, modT: p.slots4.module.cd * 0.5, droneT: p.kelas === 'CARRIER' ? 5.5 : 0,
    ult: isLeader ? 40 : (isUnique || gTier >= 2) ? 35 : 15, ultMax: 100,
    ldrAura: false,
    buffT: 0, slowT: 0, stunT: 0, dashCd: 0, invulnT: 0,
    blocking: false, parryWin: 0, comboStep: 0, comboResetT: 0,
    row: sl.deployed % 3, // depth inside its own line, so equal ranges do not stand on one spot
    inBase: false, enterT: isLeader || isUnique ? 0.9 : 0.35,
    state: 'walk', recoil: 0, swing: 0, flash: 0, alive: true, t: R() * 5,
  };

  r.allies.push(u);
  recalcPop(r);

  if (isLeader) {
    r.shake = Math.max(r.shake, 7);
    pushEv(r, 'ulti');
    addFx(r, { k: 'shock', x: u.x + 20, y: u.y, z: -26, r: 145, col: '#ffd652', dur: 0.55 });
    addFx(r, { k: 'text', x: u.x, y: u.y, z: -72, text: '★ LEADER!', col: '#ffd652', big: true, dur: 1.0 });
  } else if (isUnique) {
    r.shake = Math.max(r.shake, 8);
    pushEv(r, 'ulti');
    addFx(r, { k: 'shock', x: u.x + 20, y: u.y, z: -26, r: 140, col: p.slots4.core.col, dur: 0.55 });
    addFx(r, { k: 'text', x: u.x, y: u.y, z: -72, text: `${p.grade} UNIK!`, col: p.slots4.core.col, big: true, dur: 1.0 });
  } else {
    pushEv(r, 'launch');
  }
  return u;
}

export function spawnFoe(r, k, opts = {}) {
  const arch = FOE_RTS[k] || FOE_RTS.trooper;
  const fd = FOES[k] || FOES.trooper;
  const isBoss = !!arch.isBoss || k === 'boss';
  const isMini = k === 'mini';
  const mult = opts.mult || 1;

  const hp = opts.raid
    ? r.foeBase.hp
    : Math.round(Math.max(115, r.foeRefHp * mult * (fd.hp || 1) * (isBoss ? 2.4 : isMini ? 1.65 : 1.0)));
  const atk = Math.max(10, r.foeRefAtk * mult * (fd.atk || 1) * (isBoss ? 1.55 : isMini ? 1.28 : 1.0));
  const by = foeBy(k === 'drone' ? 'heli' : k === 'gen' ? 'tank' : arch.as || k, r.ch) || foeBy('trooper', r.ch);

  const laneSlot = ((r.seq * 41) % 5) - 2;
  const fy = opts.y ?? (isBoss ? 0 : clamp(by?.kelas?.key === 'MECHA' ? laneSlot * 21 : laneSlot * 18 + (R() - 0.5) * 8, GROUND_Y_MIN + 6, GROUND_Y_MAX - 6));

  const f = {
    id: `f${r.seq++}`, side: 'foe', k,
    name: opts.raid ? r.foeBase.name : fd.name,
    armor: fd.armor || 'ringan',
    role: arch.role || 'ranged',
    kite: !!arch.kite, aa: !!arch.aa,
    skill: arch.skill || null, skCd: arch.skCd || 10,
    skT: (arch.skCd || 10) * (0.45 + R() * 0.4),
    by,
    grade: isBoss ? 'SSS+' : isMini ? 'S' : k === 'cmdr' ? 'A' : null,
    isBoss, isMini, raidBoss: !!opts.raid,
    air: !!arch.air, isMelee: !!arch.melee,
    shot: arch.shot || 'bullet',
    scale: arch.scale || 0.92, pop: arch.pop || 1,

    x: opts.x ?? (FOE_BASE_X - 48),
    y: fy, formY: fy, dir: -1, vx: 0, vy: 0,
    hp, hpMax: opts.raid ? r.foeBase.hpMax : hp,
    atk, aspd: isBoss ? 0.62 : 0.72,
    range: arch.range, spd: arch.spd,
    kbImmune: isBoss || isMini || k === 'tank',

    atkT: 0.7 + R() * 0.5,
    buffT: 0, stunT: 0, slowT: 0, jamT: 0,
    inBase: false, state: 'walk', recoil: 0, swing: 0, flash: 0,
    alive: true, t: R() * 5,
    bounty: isBoss ? 130 : isMini ? 60 : Math.round(15 + (arch.pop || 1) * 10),
  };
  if (arch.wall) f.wall = f.wallMax = Math.round(hp * arch.wall);

  r.foes.push(f);
  recalcPop(r);
  return f;
}

function spawnInfiniteWave(r, waveNo) {
  r.wave = waveNo;
  const w = r.endless ? r.endless(waveNo) : { foes: ['brute', 'trooper', 'sniper', 'tank'], enemy: r.enemyPwr * (1 + waveNo * 0.14) };
  r.waveKills = 0;
  r.waveGoal = w.foes.length;
  const wRef = foeBaseFromPower(w.enemy || r.enemyPwr, Math.min(10, 1 + Math.floor(waveNo / 3)));
  r.foeRefHp = wRef.hp;
  r.foeRefAtk = wRef.atk;
  w.foes.forEach((k, idx) => {
    const laneY = ((idx % 5) - 2) * 18;
    spawnFoe(r, k, { x: FOE_BASE_X - 50 - idx * 55, y: laneY });
  });
  r.ai.stance = 'attack';
  pushBanner(r, `GELOMBANG ${waveNo}`, waveNo % 5 === 0 ? '#ff4d6a' : '#c27dff', waveNo % 10 === 0 ? 'FINAL BOSS DATANG!' : waveNo % 5 === 0 ? 'MINI BOSS MUNCUL!' : `${w.foes.length} PASUKAN MUSUH!`);
  pushEv(r, 'wave', { boss: waveNo % 5 === 0 });
}

// ---- COMMANDS & 2.5D TAKE OVER CONTROLS ----
export function setStance(r, stance) {
  if (!['garrison', 'defend', 'mid', 'attack'].includes(stance) || r.stance === stance) return;
  r.stance = stance;
  pushEv(r, 'use');
  if (stance !== 'garrison') {
    for (const a of r.allies) if (a.alive && a.inBase) { a.inBase = false; a.x = ALLY_BASE_X + 44; }
    for (const d of r.drones) if (d.alive && d.inBase) { d.inBase = false; d.x = ALLY_BASE_X + 48; d.st = 'toNode'; }
  }
}

export function getControlled(r) {
  if (!r.ctrlId) return null;
  const a = r.allies.find((u) => u.id === r.ctrlId && u.alive && !u.inBase);
  if (a) return a;
  return r.drones.find((d) => d.id === r.ctrlId && d.alive && !d.inBase) || null;
}

export function takeOver(r, unitId) {
  const target = r.allies.find((u) => u.id === unitId && u.alive) || r.drones.find((d) => d.id === unitId && d.alive);
  if (!target) return null;
  if (target.inBase) { target.inBase = false; target.x = ALLY_BASE_X + 60; }
  r.ctrlId = target.id;
  r.input = {
    left: false, right: false, up: false, down: false,
    fire: false, block: false,
    aimX: target.x + (target.dir || 1) * 260, aimZ: -32, aimActive: false,
    charge: 0, lock: !!r.input?.lock,
  };
  pushEv(r, 'skill');
  addFx(r, { k: 'text', x: target.x, y: target.y, z: -64, text: 'TAKE OVER! +25%', col: '#ffd652', dur: 0.95 });
  return target;
}

export function cycleControlled(r, delta = 1) {
  const list = [...r.allies.filter((a) => a.alive && !a.inBase), ...r.drones.filter((d) => d.alive && !d.inBase)];
  if (!list.length) return null;
  const idx = list.findIndex((u) => u.id === r.ctrlId);
  return takeOver(r, list[(idx + delta + list.length) % list.length].id);
}

export function exitTakeOver(r) {
  const u = getControlled(r);
  if (u) u.blocking = false;
  if (!r.ctrlId) return;
  r.ctrlId = null;
  r.input = { left: false, right: false, up: false, down: false, fire: false, block: false, aimX: 0, aimZ: -28, aimActive: false, charge: 0, lock: !!r.input?.lock };
  pushEv(r, 'use');
}

// v8.7 AUTO LOCK: aim snaps to the nearest foe's body (not the head: headshots stay a manual-aim skill)
function applyLock(r, u) {
  if (!r.input.lock || !u || u.isDrone || u.isMelee) { r.lockT = null; return; }
  const t = nearestFoe(r, u.x, u.range + 200, true);
  r.lockT = t;
  if (!t) return;
  r.input.aimX = t.x;
  r.input.aimZ = -14 * (t.scale || 1) - (t.air ? 50 : 0);
  r.input.aimActive = true;
}
export function setAutoLock(r, on) {
  r.input.lock = !!on;
  if (!on) { r.lockT = null; r.input.aimActive = false; }
  applyLock(r, getControlled(r));
}

export function setManualInput(r, patch) {
  if (r.input.lock && ('aimX' in patch || 'aimZ' in patch)) {
    patch = { ...patch }; delete patch.aimX; delete patch.aimZ; delete patch.aimActive;
  }
  const prevFire = r.input.fire;
  const prevBlock = r.input.block;
  Object.assign(r.input, patch);

  const u = getControlled(r);
  if (u && !u.isDrone) {
    // Rising edge of Block -> open crisp 0.28s PARRY window!
    if (!prevBlock && r.input.block && u.isMelee) {
      u.blocking = true;
      u.parryWin = 0.28;
      pushEv(r, 'guard');
    } else if (prevBlock && !r.input.block) {
      u.blocking = false;
    }
    // Releasing charged fire -> unleash aimed Charge Shot / Heavy Cleave!
    if (prevFire && !r.input.fire) {
      if (r.input.charge >= 0.62) fireManualAimed(r, u, r.input.charge);
      r.input.charge = 0;
    }
  }
}

export function triggerManualDash(r) {
  const u = getControlled(r);
  if (!u || (u.dashCd || 0) > 0) return false;
  let dx = (r.input.right ? 1 : 0) - (r.input.left ? 1 : 0);
  let dy = (r.input.down ? 1 : 0) - (r.input.up ? 1 : 0);
  if (dx === 0 && dy === 0) dx = u.dir || 1;
  const len = Math.hypot(dx, dy) || 1;
  if (dx !== 0) u.dir = dx > 0 ? 1 : -1;
  u.dashCd = 2.4;
  u.invulnT = 0.40;
  u.vx = (dx / len) * 520;
  u.vy = (dy / len) * 210;
  pushEv(r, 'dash');
  addFx(r, { k: 'shock', x: u.x, y: u.y, z: -22, r: 46, col: '#45e3ff', dur: 0.26 });
  addFx(r, { k: 'text', x: u.x, y: u.y, z: -56, text: 'DASH!', col: '#8cf5ff', dur: 0.6 });
  return true;
}

export function triggerManualAction(r) {
  const u = getControlled(r);
  if (!u) return;
  if (u.isDrone) {
    const allNodes = [...SCRAP_NODES, ...MID_NODES];
    const nearNode = allNodes.find((n) => Math.hypot(u.x - n.x, (u.y - n.y) * 1.4) < 76);
    if (nearNode && u.cargo < u.carryMax * 1.6) {
      // Rhythm timing check! Sweet spot when mineBeat is near peak (0.68..0.98)
      const perfect = r.mineBeat >= 0.62 && r.mineBeat <= 0.98;
      const isRich = MID_NODES.includes(nearNode);
      const gain = Math.round((isRich ? 18 : 13) * (perfect ? 1.7 : 1));
      u.cargo = Math.min(Math.round(u.carryMax * 1.6), u.cargo + gain);
      u.swing = 0.55;
      if (perfect) r.mineBeat = 0; // reset pulse on perfect hit!
      pushEv(r, 'hit', { crit: perfect });
      addFx(r, { k: 'text', x: u.x, y: u.y, z: -42, text: perfect ? `PERFECT +${gain}!` : `+${gain} SCRAP`, col: perfect ? '#5bff9b' : '#ffd652', big: perfect, dur: 0.72 });
      addFx(r, { k: 'sparks', x: u.x + u.dir * 14, y: u.y, z: -12, col: perfect ? '#5bff9b' : '#ffd652', n: perfect ? 9 : 4, dur: 0.3 });
    } else if (u.x <= ALLY_BASE_X + 105 && u.cargo > 0) {
      depositDroneCargo(r, u, true);
    }
    return;
  }
  if (u.atkT <= 0.06) {
    if (u.isMelee) performManualMeleeCombo(r, u);
    else fireManualAimed(r, u, 0);
  }
}

export function triggerManualUlt(r) {
  const u = getControlled(r);
  if (!u || u.isDrone || u.ult < u.ultMax) return false;
  castCoreUltimate(r, u, true);
  return true;
}

// ---- MANUAL 3-HIT MELEE COMBO & BALLISTIC AIMED FIRE ----
function performManualMeleeCombo(r, u) {
  const step = u.comboStep % 3;
  u.comboStep = (step + 1) % 3;
  u.comboResetT = 1.15;
  const isFinisher = step === 2;
  const ldrBuff = u.ldrAura ? 1.10 : 1;
  const armsBuff = armsAtkOf(r);
  const aspdTech = armsAspdOf(r) + Math.min(0.25, r.streak * 0.05);
  const mult = (isFinisher ? 1.85 : step === 1 ? 1.25 : 1.05) * ldrBuff * armsBuff;

  u.atkT = (isFinisher ? 0.62 : 0.38) / (u.aspd * ldrBuff * aspdTech);
  u.swing = isFinisher ? 1.0 : 0.75;
  u.recoil = isFinisher ? 1.0 : 0.6;
  // Crisp forward combat lunge!
  u.vx += u.dir * (isFinisher ? 220 : 120);

  const reach = u.range + (isFinisher ? 62 : 34);
  addFx(r, { k: 'slash', x: u.x + u.dir * 34, y: u.y, z: -26, dir: u.dir, col: isFinisher ? '#ffd652' : '#8cf5ff', big: isFinisher, dur: isFinisher ? 0.28 : 0.18 });
  pushEv(r, 'shot', { side: 'ally', arm: u.armKind, melee: true, big: isFinisher });

  let hitAny = false;
  for (const f of [...r.foes, ...r.foeDrones]) {
    if (!f.alive || f.inBase || (f.air && !u.air)) continue;
    const dx = (f.x - u.x) * u.dir;
    const dy = Math.abs(f.y - u.y);
    if (dx >= -24 && dx <= reach && dy <= (isFinisher ? 56 : 42)) {
      dealDamage(r, u, f, u.atk * u.bm * 1.25 * mult, {
        dmgType: u.dmgType,
        crit: isFinisher,
        charged: isFinisher,
        knock: u.dir * (isFinisher ? 280 : 110),
        stun: isFinisher ? 0.55 : 0,
        hitStop: isFinisher ? 0.055 : 0,
        shake: isFinisher ? 7 : 2.5,
      });
      hitAny = true;
    }
  }
  if (!hitAny && r.mode === 'campaign' && u.dir > 0 && FOE_BASE_X - u.x <= reach + 65) {
    hitBase(r, 'foe', u.atk * u.bm * 1.25 * mult, u);
    if (isFinisher) r.hitStop = Math.max(r.hitStop, 0.05);
  }
  if (isFinisher) addFx(r, { k: 'text', x: u.x, y: u.y, z: -64, text: 'CLEAVE!', col: '#ffd652', big: true, dur: 0.7 });
}

function fireManualAimed(r, u, charge = 0) {
  const charged = charge >= 0.62;
  const ldrBuff = u.ldrAura ? 1.10 : 1;
  const armsBuff = armsAtkOf(r);
  const aspdTech = armsAspdOf(r) + Math.min(0.25, r.streak * 0.05);
  const mult = (charged ? (1.75 + charge * 0.55) : 1.0) * ldrBuff * armsBuff;

  if (u.isMelee) {
    // Charged heavy cleave
    u.comboStep = 2;
    performManualMeleeCombo(r, u);
    return;
  }

  // Compute exact aim direction from mouse cursor (or smart forward target if touch-tap)
  applyLock(r, u);
  const z0 = -28 - (u.air ? 52 : 0);
  let tx = r.input.aimActive ? r.input.aimX : (u.x + u.dir * Math.max(240, u.range));
  let tz = r.input.aimActive ? r.input.aimZ : -34;
  if (!r.input.aimActive) {
    const nt = nearestFoe(r, u.x, u.range + 160, true);
    if (nt) { tx = nt.x; tz = -34 - (nt.air ? 50 : 0); }
  }
  u.dir = tx >= u.x ? 1 : -1;

  u.atkT = (charged ? 0.68 : 0.84) / (u.aspd * ldrBuff * aspdTech);
  u.recoil = charged ? 1.0 : 0.75;
  if (charged) r.shake = Math.max(r.shake, 6);

  const shot = u.shot || 'bullet';
  if (shot === 'bullet' || shot === 'shell' || shot === 'pellet' || shot === 'snipe') {
    spawnShellCasing(r, u.x + u.dir * 8, u.y, z0, u.dir);
  }
  const dmg = u.atk * (u.bm || 1) * 1.25 * mult;
  const col = charged ? '#ffd652' : u.isAce ? u.slots4.core.col : shot === 'laser' ? '#45e3ff' : '#ffd652';

  addFx(r, { k: 'muzzle', x: u.x + u.dir * 26, y: u.y, z: GUN_Z[u.kelas] || z0, dir: u.dir, col, big: charged, dur: 0.12 });
  pushEv(r, charged ? 'rail' : 'shot', { side: 'ally', arm: u.armKind, big: charged });

  // Hitscan weapons (rail, snipe, beam, arc) -> check exact aim ray for HEADSHOT!
  if (shot === 'rail' || shot === 'snipe' || shot === 'beam' || shot === 'arc' || (charged && u.slots4.turret.manual.key === 'charge')) {
    const dx = tx - u.x, dz = tz - z0;
    const len = Math.max(1, Math.hypot(dx, dz));
    const maxR = u.range + (charged ? 260 : 120);
    const endX = clamp(u.x + (dx / len) * maxR, 40, WORLD_W - 40);
    const endZ = z0 + (dz / len) * maxR;
    addFx(r, { k: shot === 'arc' ? 'bolt' : 'beam', x0: u.x + u.dir * 24, y0: u.y, z0: GUN_Z[u.kelas] || z0, x1: endX, y1: u.y, z1: endZ, col, w: charged ? 11 : 5, dur: charged ? 0.30 : 0.20 });

    const targets = [...r.foes, ...r.foeDrones].filter((f) => f.alive && !f.inBase).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x));
    // v8.7: a charged beam pierces at most 3 foes, each further one takes less (was: every foe on the line at full damage)
    const PIERCE = [1, 0.55, 0.3];
    let pierced = 0;
    for (const f of targets) {
      const fdx = f.x - u.x;
      if (fdx * u.dir < 0 || Math.abs(fdx) > maxR || Math.abs(f.y - u.y) > 48) continue;
      const frac = clamp(fdx / (endX - u.x || 1), 0, 1);
      const rayZ = z0 + (endZ - z0) * frac;
      const sc = f.scale || 1;
      const airOff = f.air ? 50 : 0;
      const headTop = -56 * sc - airOff, headBot = -30 * sc - airOff, bodyBot = 6 - airOff;
      if (rayZ >= headTop - 10 && rayZ <= bodyBot) {
        const isHead = rayZ <= headBot;
        dealDamage(r, u, f, dmg * (isHead ? 1.55 : 1) * PIERCE[pierced], {
          dmgType: u.dmgType, manual: true, charged, sure: true,
          headshot: isHead, crit: isHead || charged,
          knock: u.dir * (charged ? 180 : 60),
          hitStop: isHead || charged ? 0.055 : 0,
          shake: isHead || charged ? 7 : 3, col,
        });
        pierced++;
        if (!charged || pierced >= PIERCE.length) break;
      }
    }
    if (r.mode === 'campaign' && u.dir > 0 && endX >= FOE_BASE_X - 75) hitBase(r, 'foe', dmg, u);
    return;
  }

  // Physical ballistic projectile aimed along exact cursor vector (with gravity arc for shells/rockets/bullets!)
  const dx = tx - u.x, dz = tz - z0;
  const dist = Math.max(40, Math.hypot(dx, dz));
  const spd = (PROJ_SPD[shot] || 560) * (charged ? 1.25 : 1.0);
  const grav = (shot === 'mortar' || shot === 'grenade') ? 340 : (shot === 'shell' ? 160 : 95);
  // Compensate flight time slightly so aiming straight at an enemy head feels crisp & intuitive!
  const flightT = clamp(dist / spd, 0.08, 1.3);
  const vx = (dx / flightT);
  const vz = (dz - 0.5 * grav * flightT * flightT) / flightT;
  const speedNorm = Math.hypot(vx, vz) || 1;
  const finalSpd = Math.min(spd * 1.15, speedNorm);

  const count = shot === 'pellet' ? 3 : charged ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const spreadZ = count > 1 ? (i - (count - 1) / 2) * 38 : 0;
    r.proj.push({
      side: 'ally', src: u, kind: shot,
      x: u.x + u.dir * 22, y: u.y, z: z0,
      vx: (vx / speedNorm) * finalSpd,
      vy: 0,
      vz: (vz / speedNorm) * finalSpd + spreadZ,
      grav,
      dmg: count > 1 ? dmg * (charged ? 0.72 : 0.55) : dmg,
      dmgType: u.dmgType || 'kin', col,
      area: (shot === 'rocket' || shot === 'missile' || shot === 'mortar' || shot === 'grenade' || shot === 'plasma' || shot === 'flame') ? 66 : 0,
      life: 2.4, manual: true, charged,
      voltaic: u.slots4?.core.key === 'voltaic',
    });
  }
}

// ---- DAMAGE, PARRY, HEADSHOT & TOWER AURA ----
const towerAtkMult = (r, side) => (r.tower.owner === side ? 1.15 : 1.0);
const towerSpdMult = (r, side) => (r.tower.owner === side ? 1.12 : 1.0);

function dealDamage(r, src, target, rawDmg, opts = {}) {
  if (!target || !target.alive) return 0;

  // RAKSASA (EX..GOD) splash: basic hits also strike foes next to the target
  if (src && src.splash && src.side === 'ally' && !opts.splashed && !opts.isUlt) {
    for (const e of [...r.foes, ...r.foeDrones]) {
      if (e === target || !e.alive || e.inBase || Math.abs(e.x - target.x) > 70 || Math.abs(e.y - target.y) > 44) continue;
      dealDamage(r, src, e, rawDmg * src.splash, { ...opts, splashed: true, knock: 0, headshot: false });
    }
  }

  // Dash invulnerability!
  if ((target.invulnT || 0) > 0) {
    addFx(r, { k: 'text', x: target.x, y: target.y, z: -58, text: 'DODGE!', col: '#45e3ff', big: true, dur: 0.75 });
    return 0;
  }

  // Timed Melee PARRY & Shield Block!
  if (target.side === 'ally' && target.blocking) {
    if ((target.parryWin || 0) > 0) {
      target.parryWin = 0;
      target.ult = Math.min(target.ultMax, target.ult + 25);
      r.stats.parries++;
      r.hitStop = Math.max(r.hitStop, 0.07);
      r.shake = Math.max(r.shake, 7.5);
      pushEv(r, 'parry');
      addFx(r, { k: 'shock', x: target.x + target.dir * 16, y: target.y, z: -28, r: 78, col: '#ffd652', dur: 0.35 });
      addFx(r, { k: 'text', x: target.x, y: target.y, z: -64, text: 'PARRY!!', col: '#ffd652', big: true, dur: 0.95 });
      if (src?.alive && Math.abs(src.x - target.x) < 160) {
        src.stunT = Math.max(src.stunT || 0, 1.25);
        src.vx = (src.vx || 0) + target.dir * 210;
      }
      return 0;
    }
    rawDmg *= 0.25;
    opts = { ...opts, knock: 0, stun: 0 };
    pushEv(r, 'block');
    addFx(r, { k: 'sparks', x: target.x + target.dir * 16, y: target.y, z: -26, col: '#45e3ff', n: 5, dur: 0.22 });
  }

  let dmg = rawDmg;
  if (src?.side) dmg *= towerAtkMult(r, src.side);
  if (target.side === 'foe' && opts.dmgType) dmg *= typeMult(opts.dmgType, target.armor);
  if (!opts.sure && !opts.charged && !opts.headshot && target.dodge && R() < target.dodge) {
    addFx(r, { k: 'text', x: target.x, y: target.y, z: -48, text: 'HINDAR', col: '#a8d8ff', dur: 0.65 });
    return 0;
  }
  if (target.armorK) dmg *= target.armorK;
  if (target.surr && src?.side === 'foe') dmg *= 1.3;

  let crit = !!opts.crit || !!opts.headshot;
  if (!crit && src?.crit && R() < src.crit) crit = true;
  if (opts.headshot) dmg *= 1.45; // stacks with aimed bonus -> ~2.2x total!
  else if (crit) dmg *= 1.55;
  if (crit && src?.cdmg) dmg *= 1 + src.cdmg / 1.55;
  if (src?.bossX && (target.isBoss || target.isMini)) dmg *= 1 + src.bossX;

  dmg = Math.max(1, Math.round(dmg));
  const wall = r.walls?.length && target.side === 'foe' && src?.side === 'ally' && !opts.isUlt ? wallOf(r, src, target) : null;
  if (wall) {
    hitWall(r, wall, target, dmg, KIT);
    if (src.uid) { r.dealtAll += dmg; r.dealt[src.uid] = (r.dealt[src.uid] || 0) + dmg; src.ult = Math.min(src.ultMax, src.ult + 6.5 * (1 + (r.syn.od || 0)) * (src.jam ? 0.35 : 1)); }
    return 0;
  }
  if (target.barrier > 0) {
    const abs = Math.min(target.barrier, dmg);
    target.barrier -= abs;
    dmg -= abs;
    if (abs > 0) addFx(r, { k: 'text', x: target.x, y: target.y, z: -58, text: `SHIELD -${abs}`, col: '#45e3ff', dur: 0.6 });
  }
  if (dmg <= 0) return 0;

  target.hp -= dmg;
  target.flash = 1;
  target.recoil = Math.max(target.recoil || 0, 0.55);
  if (opts.stun && !target.kbImmune) target.stunT = Math.max(target.stunT || 0, opts.stun);
  if (opts.slow) target.slowT = Math.max(target.slowT || 0, opts.slow);
  if (opts.knock && !target.kbImmune) target.vx = (target.vx || 0) + opts.knock;

  if (src && src.side === 'ally') {
    r.dealtAll += dmg;
    if (src.uid) r.dealt[src.uid] = (r.dealt[src.uid] || 0) + dmg;
    const odMult = (1 + (r.syn.od || 0)) * (src.jam ? 0.35 : 1);
    if (!src.isDrone && !opts.isUlt) src.ult = Math.min(src.ultMax, src.ult + (opts.headshot ? 18 : opts.manual ? 11 : 6.5) * odMult);
    // BRAWLER synergy: melee lifesteal!
    const steal = (src.isMelee ? r.syn.steal || 0 : 0) + (src.steal || 0);      // plus the JIMAT item
    if (steal > 0 && src.alive) {
      src.hp = Math.min(src.hpMax, src.hp + Math.round(dmg * steal));
    }
  } else if (target.side === 'ally' && !target.isDrone) {
    target.ult = Math.min(target.ultMax, target.ult + 4.5 * (1 + (r.syn.od || 0)));
  }

  if (target.raidBoss) {
    r.foeBase.hp = Math.max(0, r.foeBase.hp - dmg);
    target.hp = Math.max(1, r.foeBase.hp);
  }
  // Boss Phase-2 Rage trigger at 50% HP!
  if (target.isBoss && !target.phase2 && target.alive && target.hp <= target.hpMax * 0.5) {
    target.phase2 = true;
    target.buffT = Math.max(target.buffT || 0, 12);
    r.shake = Math.max(r.shake, 10);
    addFx(r, { k: 'shock', x: target.x, y: target.y, z: -36, r: 160, col: '#ff2e55', dur: 0.55 });
    addFx(r, { k: 'text', x: target.x, y: target.y, z: -88, text: 'BOSS RAGE!!', col: '#ff4d6a', big: true, dur: 1.2 });
    pushEv(r, 'wave', { boss: true });
  }
  if (opts.hitStop || opts.headshot || (crit && src?.isAce)) {
    r.hitStop = Math.max(r.hitStop, opts.hitStop || (opts.headshot ? 0.055 : 0.045));
    r.shake = Math.max(r.shake, opts.shake || (opts.headshot ? 7 : 5));
  }

  if (opts.headshot) {
    r.stats.headshots++;
    addFx(r, { k: 'text', x: target.x, y: target.y, z: -66 - (target.air ? 48 : 0), text: `HEADSHOT! ${dmg}`, col: '#ffe14a', big: true, dur: 0.95 });
    addFx(r, { k: 'sparks', x: target.x, y: target.y, z: -42 - (target.air ? 48 : 0), col: '#ffe14a', n: 10, dur: 0.35 });
    pushEv(r, 'headshot');
  } else {
    addFx(r, {
      k: 'text',
      x: target.x + (R() - 0.5) * 16, y: target.y,
      z: -46 - (target.air ? 48 : 0) + (R() - 0.5) * 8,
      text: crit ? `${dmg}!` : `${dmg}`,
      col: crit ? '#ffd652' : opts.col || (target.side === 'foe' ? '#ffffff' : '#ff6b6b'),
      big: crit || !!opts.charged, dur: 0.7,
    });
    pushEv(r, 'hit', { crit });
  }

  if (target.hp <= 0 && !target.raidBoss) {
    target.hp = 0;
    target.alive = false;
    const bz = -24 - (target.air ? 48 : 0);
    addFx(r, { k: 'boom', x: target.x, y: target.y, z: bz, r: target.isBoss || target.isAce ? 72 : 38, col: target.side === 'foe' ? '#ff6a3a' : '#45e3ff', dur: 0.45 });
    spawnDebris(r, target.x, target.y, bz, target.side === 'foe' ? '#b8384a' : '#52c4e8', target.isBoss || target.isAce ? 14 : 7);
    if (!target.air) addDecal(r, target.x, target.y, target.isBoss ? 36 : 18);
    pushEv(r, 'boom', { big: !!(target.isBoss || target.isAce) });
    if (r.odd && target.side === 'foe') moreDied(r, target, KIT);

    if (r.card.boom && target.side === 'foe' && !target.isDrone && !opts.chain) {
      addFx(r, { k: 'boom', x: target.x, y: target.y, z: bz, r: 90, col: '#ff5a3a', dur: 0.4 });
      for (const o of r.foes) if (o.alive && Math.abs(o.x - target.x) < 110) dealDamage(r, { side: 'ally', ult: 0, ultMax: 0 }, o, target.hpMax * 0.15 * r.card.boom, { sure: true, isUlt: true, chain: true, col: '#ff8a5a' });
    }
    if (target.side === 'foe') {
      r.kills++;
      if (!target.isDrone) r.waveKills++;
      const scrapGain = target.bounty || 17;
      r.scrap += scrapGain;
      r.scrapTotal += scrapGain;
      r.score += Math.round((target.isBoss ? 500 : target.isMini ? 220 : target.isDrone ? 45 : 70) * (1 + r.wave * 0.15));
      addFx(r, { k: 'text', x: target.x, y: target.y, z: -64, text: `+${scrapGain} SCRAP`, col: '#ffd652', dur: 0.9 });
      // Take Over Kill Streak Momentum!
      if (src && src.id && src.id === r.ctrlId) {
        r.streak++;
        r.streakT = 9.0;
        if (r.streak > r.stats.maxStreak) r.stats.maxStreak = r.streak;
        if (r.streak >= 2) {
          const lbl = r.streak >= 5 ? `${r.streak}× RAMPAGE!` : r.streak === 4 ? '4× QUADRA!' : r.streak === 3 ? '3× TRIPLE!' : '2× DOUBLE!';
          addFx(r, { k: 'text', x: src.x, y: src.y, z: -84, text: lbl, col: '#5bff9b', big: true, dur: 1.05 });
          pushEv(r, 'skill');
        }
      }
      if (target.isBoss || target.isMini) {
        r.hitStop = Math.max(r.hitStop, 0.10);
        r.shake = Math.max(r.shake, 11);
      }
    } else {
      if (!target.isDrone) r.lost++;
      r.ai.scrap += target.isAce ? 95 : 22;
      if (r.ctrlId === target.id) exitTakeOver(r);
    }
    recalcPop(r);
  }
  return dmg;
}

function hitBase(r, side, dmg, src = null) {
  const b = side === 'foe' ? r.foeBase : r.allyBase;
  if (src?.raider) dmg *= 0.5; // raiders harass: their real target is the scrap drones
  if (src?.siege != null) { dmg = Math.min(dmg, src.siege); src.siege -= dmg; if (dmg < 1) return; } // a spell: what is left of its share
  dmg = Math.max(1, Math.round(dmg));
  b.hp = Math.max(0, b.hp - dmg);
  b.flash = 1;
  r.shake = Math.max(r.shake, 2.5);
  spawnDebris(r, b.x + (side === 'foe' ? -24 : 24), 0, -52, side === 'foe' ? '#ff5e78' : '#7a95b0', 3);

  if (side === 'foe' && src) {
    r.dealtAll += dmg;
    if (src.uid) r.dealt[src.uid] = (r.dealt[src.uid] || 0) + dmg;
    if (!src.isDrone) src.ult = Math.min(src.ultMax, src.ult + 6);
  }
  addFx(r, { k: 'text', x: b.x + (side === 'foe' ? -30 : 30), y: 0, z: -96, text: `-${dmg}`, col: side === 'foe' ? '#ffd652' : '#ff4d6a', big: true, dur: 0.75 });
  pushEv(r, 'hit', { crit: false });

  if (side === 'foe' && r.mode === 'campaign') {
    const ratio = b.hp / b.hpMax;
    if (!b.rein60 && ratio <= 0.60) {
      b.rein60 = true;
      r.ai.stance = 'garrison';
      r.ai.garrisonT = 5.5;
      r.ai.garrisonUsed = true;
      pushBanner(r, 'PERTAHANAN MARKAS MUSUH!', '#ff8a3a', 'TURRET MUSUH AKTIF + BALA BANTUAN!');
      pushEv(r, 'wave', { boss: false });
      const n = r.ch === 1 && (r.m.idx || 1) <= 2 ? 2 : 3;
      for (let i = 0; i < n; i++) spawnFoe(r, r.foePool[i % r.foePool.length], { x: FOE_BASE_X - 70 - i * 42, y: (i - 1) * 22 });
    }
    if (!b.rein25 && ratio <= 0.25) {
      b.rein25 = true;
      r.ai.stance = 'attack';
      const hasBoss = r.m.kind === 'boss';
      const hasMini = !hasBoss && (r.m.kind === 'elite' || r.ch >= 3);
      pushBanner(r, hasBoss ? 'BOSS PENJAGA MARKAS!' : 'SERANGAN TERAKHIR MUSUH!', '#ff4d6a', hasBoss ? 'HABISI BOSS & REBUT MARKAS!' : 'DORONG SAMPAI HANCUR!');
      pushEv(r, 'wave', { boss: hasBoss });
      if (hasBoss) spawnFoe(r, 'boss', { x: FOE_BASE_X - 85, y: 0 });
      else if (hasMini) spawnFoe(r, 'mini', { x: FOE_BASE_X - 85, y: 0 });
      else spawnFoe(r, pick(r.foePool), { x: FOE_BASE_X - 85, y: -15 });
      spawnFoe(r, pick(r.foePool), { x: FOE_BASE_X - 135, y: 18 });
    }
  }
}

function depositDroneCargo(r, d, manual = false) {
  const amt = Math.round(d.cargo * (manual ? 1.5 : 1));
  if (amt <= 0) return;
  r.scrap += amt;
  r.scrapTotal += amt;
  d.cargo = 0;
  addFx(r, { k: 'text', x: d.x, y: d.y, z: -40, text: `+${amt} SCRAP`, col: manual ? '#5bff9b' : '#ffd652', big: manual, dur: 0.9 });
  pushEv(r, 'coin');
}

// ---- TELEGRAPHED ENEMY SPECIALS ----
function triggerFoeSpecial(r, f, target) {
  if (!f.skill || !target) return;
  f.skT = f.skCd * (0.9 + R() * 0.25);

  if (f.skill === 'barrage') {
    const tx = clamp(target.x + (R() - 0.5) * 40, ALLY_BASE_X + 70, FOE_BASE_X - 120);
    r.teles.push({ k: 'artillery', src: f, x: tx, y: target.y, r: 95, t: 0, dur: 1.45, dmg: f.atk * 1.85, col: '#ff4d6a' });
    addFx(r, { k: 'text', x: f.x, y: f.y, z: -58, text: 'ARTILERI!', col: '#ff8a3a', dur: 0.9 });
    pushEv(r, 'charge');
  } else if (f.skill === 'snipe') {
    r.teles.push({ k: 'snipe', src: f, target, x: target.x, y: target.y, t: 0, dur: 1.25, dmg: f.atk * 2.1, col: '#ff3b5c' });
    addFx(r, { k: 'text', x: f.x, y: f.y, z: -58, text: 'LOCK ON!', col: '#ff3b5c', dur: 0.9 });
    pushEv(r, 'charge');
  } else if (f.skill === 'charge') {
    r.teles.push({ k: 'charge', src: f, x: f.x - 100, y: f.y, r: 100, t: 0, dur: 0.95, dmg: f.atk * 1.7, col: '#ff8a3a' });
    f.stunT = 0.7;
    addFx(r, { k: 'text', x: f.x, y: f.y, z: -58, text: 'SERUDUK!', col: '#ff8a3a', dur: 0.85 });
    pushEv(r, 'charge');
  } else if (f.skill === 'rally') {
    addFx(r, { k: 'shock', x: f.x, y: f.y, z: -26, r: 220, col: '#ff4d6a', dur: 0.5 });
    addFx(r, { k: 'text', x: f.x, y: f.y, z: -62, text: 'RALLY!', col: '#ff4d6a', big: true, dur: 0.95 });
    for (const af of r.foes) {
      if (!af.alive || Math.abs(af.x - f.x) > 230) continue;
      af.hp = Math.min(af.hpMax, af.hp + Math.round(af.hpMax * 0.14));
      af.buffT = Math.max(af.buffT, 5.5);
    }
    pushEv(r, 'skill');
  } else if (f.skill === 'boss') {
    if (R() < 0.55) {
      r.teles.push({ k: 'bossbeam', src: f, x: clamp(target.x, ALLY_BASE_X + 100, FOE_BASE_X - 150), y: target.y, r: 145, t: 0, dur: 1.55, dmg: f.atk * 2.25, col: '#ff2e55' });
      addFx(r, { k: 'text', x: f.x, y: f.y, z: -82, text: 'BOSS LASER!', col: '#ff4d6a', big: true, dur: 1.1 });
      pushEv(r, 'charge');
    } else {
      r.teles.push({ k: 'charge', src: f, x: f.x - 160, y: f.y, r: 170, t: 0, dur: 1.1, dmg: f.atk * 2.0, col: '#ff4d6a' });
      addFx(r, { k: 'text', x: f.x, y: f.y, z: -82, text: 'GEMPA TITAN!', col: '#ff8a3a', big: true, dur: 1.1 });
      pushEv(r, 'charge');
    }
  }
}

// ---- AI UNIT BASIC ATTACK ----
function performUnitAttack(r, u, target) {
  if (r.odd && u.side === 'foe' && moreAttack(r, u)) return;
  const isAlly = u.side === 'ally';
  const rageBuff = (u.buffT || 0) > 0 ? 1.28 : 1;
  const ldrBuff = (isAlly && u.ldrAura ? 1.10 : 1) * (isAlly && u.gAura ? 1.08 : 1);
  const armsBuff = isAlly ? armsAtkOf(r) : 1;
  const aspdTech = isAlly ? armsAspdOf(r) : (1 - (r.syn.slow || 0));
  const jamDebuff = (u.jamT || 0) > 0 ? 0.72 : 1;
  const dmg = u.atk * (u.bm || 1) * rageBuff * ldrBuff * armsBuff * jamDebuff;

  u.atkT = 1 / Math.max(0.25, u.aspd * (rageBuff > 1 ? 1.2 : 1) * ldrBuff * aspdTech);
  u.recoil = 0.85;

  if (u.isMelee) {
    u.swing = 0.75;
    if (isAlly && u.kelas === 'MECHA') u.x = clamp(u.x + u.dir * 8, ALLY_BASE_X + 20, FOE_BASE_X - 40);
    addFx(r, { k: 'slash', x: u.x + u.dir * 30, y: u.y, z: -24, dir: u.dir, col: isAlly ? '#8cf5ff' : '#ff6a4a', dur: 0.22 });
    pushEv(r, 'shot', { side: u.side, arm: u.armKind, kind: u.k, melee: true });

    const enemies = isAlly ? [...r.foes, ...r.foeDrones] : [...r.allies, ...r.drones];
    const reach = u.range + 22;
    const cleave = isAlly && (u.kelas === 'MECHA' || u.W?.cleave);
    let hits = 0;
    for (const e of enemies) {
      if (!e.alive || e.inBase || (e.air && !u.air)) continue;
      const dx = (e.x - u.x) * u.dir;
      if (dx >= -22 && dx <= reach && Math.abs(e.y - u.y) <= 46) {
        const kb = (u.kelas === 'LANDSHIP' || u.W?.knock) ? u.dir * 130 : 0;
        dealDamage(r, u, e, dmg * 1.15, { dmgType: u.dmgType, knock: kb, stun: u.W?.stun && R() < u.W.stun ? 0.6 : 0 });
        hits++;
        if (!cleave) break;
      }
    }
    if (!hits) {
      if (isAlly && r.mode === 'campaign' && u.dir > 0 && FOE_BASE_X - u.x <= reach + 60) hitBase(r, 'foe', dmg * 1.1, u);
      if (!isAlly && u.dir < 0 && u.x - ALLY_BASE_X <= reach + 60) hitBase(r, 'ally', dmg, u);
    }
    return;
  }

  const shot = u.shot || 'bullet';
  const mz = !isAlly && FOE_MZ[u.k];
  const z0 = GUN_Z[u.kelas] || (u.by?.kelas?.key === 'LANDSHIP' ? GUN_Z.LANDSHIP : -28 - (u.air ? 52 : 0));
  if (shot === 'bullet' || shot === 'shell' || shot === 'pellet' || shot === 'snipe') {
    spawnShellCasing(r, u.x + u.dir * 8, u.y, z0, u.dir);
  }
  const col = isAlly
    ? (u.isAce ? u.slots4.core.col : shot === 'laser' ? '#45e3ff' : shot === 'plasma' ? '#c27dff' : '#ffd652')
    : '#ff5a3a';
  addFx(r, { k: 'muzzle', x: u.x + u.dir * (mz ? mz[0] : 24), y: u.y, z: mz ? mz[1] : z0, dir: u.dir, col, dur: 0.1 });
  pushEv(r, 'shot', { side: u.side, arm: u.armKind, kind: u.k, dmgType: u.dmgType });

  if (shot === 'rail' || shot === 'snipe' || shot === 'beam' || shot === 'arc') {
    const endX = target ? target.x : clamp(u.x + u.dir * u.range, 60, WORLD_W - 60);
    const endY = target ? target.y : u.y;
    const endZ = target ? (-26 - (target.air ? 52 : 0)) : z0;
    const bCol = !isAlly ? '#ff4d6a' : shot === 'arc' ? '#45e3ff' : shot === 'rail' ? '#7cf6ff' : shot === 'beam' ? '#ff7ad9' : '#ffe28a';
    addFx(r, { k: shot === 'arc' ? 'bolt' : 'beam', x0: u.x + u.dir * (mz ? mz[0] : 22), y0: u.y, z0: mz ? mz[1] : z0, x1: endX, y1: endY, z1: endZ, col: bCol, w: shot === 'beam' ? 7 : 4, dur: 0.22 });
    if (target) {
      dealDamage(r, u, target, dmg, { dmgType: u.dmgType, sure: true, col: bCol });
      if (shot === 'arc') {
        const list = isAlly ? r.foes : r.allies;
        let prev = target, chained = 0;
        for (const n of list) {
          if (!n.alive || n === target || n.inBase) continue;
          if (Math.abs(n.x - prev.x) < 175) {
            addFx(r, { k: 'bolt', x0: prev.x, y0: prev.y, z0: -28, x1: n.x, y1: n.y, z1: -28, col: '#45e3ff', w: 3, dur: 0.24 });
            dealDamage(r, u, n, dmg * 0.58, { dmgType: 'eng', sure: true, stun: 0.35, col: '#45e3ff' });
            prev = n;
            if (++chained >= 2) break;
          }
        }
      }
    } else if (isAlly && r.mode === 'campaign' && u.dir > 0 && FOE_BASE_X - u.x <= u.range + 75) hitBase(r, 'foe', dmg, u);
    else if (!isAlly && u.x - ALLY_BASE_X <= u.range + 75) hitBase(r, 'ally', dmg, u);
    return;
  }

  const tx = target ? target.x : (u.x + u.dir * u.range);
  const ty = target ? target.y : u.y;
  const tz = target ? (-24 - (target.air ? 52 : 0)) : -24;
  const dx = tx - u.x, dy = ty - u.y, dz = tz - z0;
  const dist = Math.max(20, Math.hypot(dx, dz));
  const spd = PROJ_SPD[shot] || 500;
  const grav = (shot === 'mortar' || shot === 'grenade') ? 330 : (shot === 'shell' ? 140 : 45);
  const flightT = clamp(dist / spd, 0.1, 1.4);

  const count = shot === 'pellet' ? 3 : 1;
  for (let i = 0; i < count; i++) {
    const spread = count > 1 ? (i - 1) * 35 : 0;
    r.proj.push({
      side: u.side, src: u, kind: shot, ox: mz ? u.dir * (mz[0] - 20) : 0, oz: mz ? mz[1] - z0 : 0, // drawn from the barrel, flies the same path
      x: u.x + u.dir * 20, y: u.y, z: z0,
      vx: dx / flightT,
      vy: clamp(dy / flightT, -95, 95),
      vz: (dz - 0.5 * grav * flightT * flightT) / flightT + spread,
      grav,
      dmg: count > 1 ? dmg * 0.55 : dmg,
      dmgType: u.dmgType || 'kin', col,
      area: (shot === 'rocket' || shot === 'missile' || shot === 'mortar' || shot === 'grenade' || shot === 'plasma' || shot === 'flame') ? 62 : 0,
      life: 2.5,
    });
  }
}

// ---- CORE ULTIMATE & MODULE AUTO ----
function castCoreUltimate(r, u, manual = false) {
  const core = u.slots4.core;
  u.ult = 0;
  const target = nearestFoe(r, u.x, u.range + 300);
  const cx = manual && r.input.aimActive
    ? clamp(r.input.aimX, 240, FOE_BASE_X - 40)
    : target ? target.x : clamp(u.x + u.dir * 260, 260, FOE_BASE_X - 50);

  if (u.isAce || u.gradeIdx >= 6 || manual) {
    r.hitStop = Math.max(r.hitStop, u.isAce ? 0.065 : 0.04);
    r.shake = Math.max(r.shake, u.isAce ? 10 : 6);
  }
  pushEv(r, 'ulti');
  addFx(r, { k: 'text', x: u.x, y: u.y, z: -76, text: core.name + '!', col: core.col, big: true, dur: 1.0 });

  if (core.key === 'blackhole') {
    r.hazards.push({ k: 'blackhole', src: u, x: cx, y: 0, z: -38, r: 250, t: 0, dur: 2.4, tickT: 0, dps: u.atk * core.pow * 0.45, blastDmg: u.atk * core.pow * 1.15, col: core.col });
  } else if (core.key === 'voltaic') {
    const victims = r.foes.filter((f) => f.alive && Math.abs(f.x - u.x) < 560).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x)).slice(0, 5);
    let px = u.x, py = u.y, pz = -34;
    for (const f of victims) {
      addFx(r, { k: 'bolt', x0: px, y0: py, z0: pz, x1: f.x, y1: f.y, z1: -32, col: '#45e3ff', w: 5, dur: 0.42 });
      dealDamage(r, u, f, u.atk * core.pow, { dmgType: 'eng', crit: true, isUlt: true, sure: true, stun: 1.4, col: '#45e3ff' });
      px = f.x; py = f.y; pz = -32;
    }
    if (!victims.length && r.mode === 'campaign' && FOE_BASE_X - u.x < 600) hitBase(r, 'foe', u.atk * core.pow, u);
  } else if (core.key === 'nova') {
    r.hazards.push({ k: 'nova', src: u, x: cx, y: 0, z: 0, r: 175, t: 0, dur: 1.6, tickT: 0, dps: u.atk * core.pow * 0.9, col: '#ff7b29' });
  } else if (core.key === 'cryo') {
    addFx(r, { k: 'shock', x: cx, y: 0, z: -24, r: 230, col: '#7cf6ff', dur: 0.55 });
    for (const f of r.foes) {
      if (!f.alive || Math.abs(f.x - cx) > 230) continue;
      dealDamage(r, u, f, u.atk * core.pow * 0.85, { dmgType: 'eng', isUlt: true, sure: true, slow: 4.5, stun: 1.2, col: '#7cf6ff' });
    }
  } else {
    u.buffT = 6.5;
    for (let i = 0; i < 6; i++) {
      r.proj.push({
        side: 'ally', src: u, kind: 'missile',
        x: u.x + 12, y: u.y + (i - 2.5) * 8, z: -42 - i * 4,
        vx: u.dir * (390 + i * 32), vy: (i - 2.5) * 12, vz: -120 - i * 16, grav: 240,
        dmg: u.atk * core.pow * 0.36, dmgType: 'ldk', col: '#ffd24a', area: 75, life: 2.5, isUlt: true,
      });
    }
  }
}

// ---- SPELL: fired by the player, strength follows the squad's average attack ----
export function castSpell(r, i, x = null) {
  const q = r.spells[i], s = q && SPELLS[q.key];
  if (!s || r.over || q.cd > 0) return false;
  const k = spellK(q.lv), atk = r.allyRefAtk * armsAtkOf(r), src = { side: 'ally', crit: 0.1, ult: 0, ultMax: 0, siege: r.foeBase.hpMax * (SIEGE[s.key] || 0) };
  const army = r.allies.filter((a) => a.alive);
  if (!s.aim && !army.length) return false;
  if (s.aim && x == null && r.mode !== 'campaign' && !r.foes.some((f) => f.alive)) return false; // nobody to hit
  if (s.aim) x = clamp(x ?? spellSpot(r, s.r), ALLY_BASE_X + 80, FOE_BASE_X - 20);
  q.cd = s.cd * Math.max(0.4, 1 - r.card.spell);
  r.shake = Math.max(r.shake, 6);
  pushEv(r, 'ulti');
  pushBanner(r, s.name, s.col, '');
  const drop = (n, gap, wide, area, mult, kind, z) => { for (let j = 0; j < n; j++) r.drops.push({ t: j * gap, x: x + ((j + 0.5) / n - 0.5) * 2 * wide + (R() - 0.5) * 24, y: (R() - 0.5) * 50, z, area, kind, src, dmg: atk * mult * k, col: s.col }); };
  if (s.key === 'bom') drop(5, 0.13, s.r, 85, HIT.bom, 'mortar', -330);
  else if (s.key === 'meteor') drop(9, 0.24, s.r, 130, HIT.meteor, 'meteor', -420);
  else if (s.key === 'lubang') r.hazards.push({ k: 'blackhole', src, x, y: 0, z: -38, r: s.r, t: 0, dur: 2.6, tickT: 0, dps: atk * HIT.lubang * 0.12 * k, blastDmg: atk * HIT.lubang * 0.69 * k, col: s.col });
  else if (s.key === 'satelit') r.hazards.push({ k: 'nova', src, x: x - s.r * 0.7, vx: (s.r * 1.4) / 2.8, y: 0, z: 0, r: 130, t: 0, dur: 2.8, tickT: 0, dps: atk * HIT.satelit * k, col: s.col });
  else if (s.key === 'beku') {
    r.hazards.push({ k: 'frost', x, r: s.r, t: 0, dur: 2.6 * k });
    addFx(r, { k: 'shock', x, y: 0, z: -24, r: s.r, col: s.col, dur: 0.6 });
    for (const f of r.foes) if (f.alive && Math.abs(f.x - x) < s.r) dealDamage(r, src, f, atk * HIT.beku * k, { dmgType: 'eng', isUlt: true, sure: true, slow: 5 * k, stun: 2.6 * k, col: s.col });
  } else for (const a of army) {
    if (s.key === 'repair') { const h = Math.min(a.hpMax - a.hp, Math.round(a.hpMax * 0.28 * k)); a.hp += h; addFx(r, { k: 'text', x: a.x, y: a.y, z: -62, text: `+${h}`, col: s.col, big: true, dur: 0.9 }); }
    if (s.key === 'tameng') { a.barrier = Math.min(a.hpMax, a.barrier + Math.round(a.hpMax * 0.32 * k)); a.barrierMax = Math.max(a.barrierMax, a.barrier); }
    if (s.key === 'amuk') { a.buffT = Math.max(a.buffT, 8 * k); a.ult = Math.min(a.ultMax, a.ult + 35); }
    addFx(r, { k: 'shock', x: a.x, y: a.y, z: -24, r: 54, col: s.col, dur: 0.5 });
  }
  return true;
}
// the spot with the most enemies, when the player does not aim
export function spellSpot(r, rad) {
  const L = r.foes.filter((f) => f.alive && !f.inBase);
  if (!L.length) return r.mode === 'campaign' ? FOE_BASE_X : TOWER_X;
  const near = (f) => L.filter((o) => Math.abs(o.x - f.x) < rad).reduce((n, o) => n + (o.pop || 1), 0);
  return L.reduce((a, f) => (near(f) > near(a) ? f : a)).x;
}

function triggerModuleAuto(r, u) {
  const mod = u.slots4.module;
  u.modT = mod.cd;
  if (mod.key === 'shield') {
    const sh = Math.round(u.hpMax * 0.25);
    u.barrier = Math.max(u.barrier, sh);
    u.barrierMax = Math.max(u.barrierMax, sh);
    addFx(r, { k: 'shock', x: u.x, y: u.y, z: -24, r: 42, col: '#45e3ff', dur: 0.35 });
  } else if (mod.key === 'repair') {
    addFx(r, { k: 'shock', x: u.x, y: u.y, z: -24, r: 140, col: '#5bff9b', dur: 0.45 });
    for (const a of r.allies) {
      if (!a.alive || a.inBase || Math.abs(a.x - u.x) > 150) continue;
      const heal = Math.round(a.hpMax * 0.16);
      a.hp = Math.min(a.hpMax, a.hp + heal);
      addFx(r, { k: 'text', x: a.x, y: a.y, z: -52, text: `+${heal}`, col: '#5bff9b', dur: 0.7 });
    }
    pushEv(r, 'heal');
  } else if (mod.key === 'drone') {
    if (r.miniDrones.length < 12) r.miniDrones.push({ src: u, x: u.x + 12, y: u.y, z: -56, atk: u.atk * 0.52, atkT: 0.35, life: 9.5, t: 0 });
  } else if (mod.key === 'emp') {
    addFx(r, { k: 'shock', x: u.x, y: u.y, z: -24, r: 210, col: '#c27dff', dur: 0.42 });
    pushEv(r, 'emp');
    for (const f of r.foes) {
      if (!f.alive || Math.abs(f.x - u.x) > 220) continue;
      f.slowT = Math.max(f.slowT, 4.2); f.jamT = Math.max(f.jamT, 4.2);
    }
  }
}

// ---- TARGETING & SOFT 2.5D UNIT SEPARATION ----

// v10.3 ally base guns. LV0 laser (always on, 2x faster in TAHAN), LV1 twin laser,
// LV2 + missile pod (prefers flyers), LV3 + heavy cannon (area). Enemy base keeps its single fixed turret.
const BASE_MUZZLE = ALLY_BASE_X + 38, BASE_MZ = -92;
function baseShot(r, t, o) {
  const dx = t.x - BASE_MUZZLE, dz = (-28 - (t.air ? 48 : 0)) - BASE_MZ;
  const p = { side: 'ally', src: { side: 'ally', crit: 0.15 }, x: BASE_MUZZLE, y: o.y || 0, z: BASE_MZ, dmgType: o.dmgType, col: o.col, kind: o.kind, dmg: o.dmg, area: o.area || 0 };
  if (o.grav) { // ballistic: land on the target after T seconds
    const T = clamp(Math.abs(dx) / o.spd, 0.45, 1.6);
    Object.assign(p, { vx: dx / T, vy: clamp((t.y - p.y) / T, -90, 90), vz: (dz - 0.5 * o.grav * T * T) / T, grav: o.grav, life: T + 0.6 });
  } else {
    const dist = Math.max(1, Math.hypot(dx, dz));
    Object.assign(p, { vx: (dx / dist) * o.spd, vy: clamp((t.y - p.y) * 1.2, -90, 90), vz: (dz / dist) * o.spd, grav: 0, life: 1.6 });
  }
  // where the shot is seen leaving (rail turret, missile pod, heavy cannon); its real path is unchanged
  [p.ox, p.oz] = o.kind === 'missile' ? [-59, -21] : o.kind === 'shell' ? [116, -4] : [69, -20];
  p.l0 = p.life;
  r.proj.push(p);
}
function allyBaseGuns(r, dt) {
  const B = r.allyBase, lv = r.tech.base || 0, atk = B.turretAtk;
  for (const k of ['turretCd', 'missCd', 'canCd']) if (B[k] > 0) B[k] = Math.max(0, B[k] - dt);
  const tFoe = nearestFoe(r, ALLY_BASE_X, 780, true);
  if (!tFoe) return;
  if (B.turretCd <= 0) {
    B.turretCd = r.stance === 'garrison' ? 0.5 : 1.0;
    const ys = lv >= 1 ? [-6, 6] : [0];
    for (const y of ys) baseShot(r, tFoe, { kind: 'laser', y, spd: 780, dmg: atk * (lv >= 1 ? 0.75 : 1), dmgType: 'eng', col: '#45e3ff' });
    pushEv(r, 'shot', { side: 'ally', arm: 'pulse' });
  }
  if (lv >= 2 && (B.missCd || 0) <= 0) {
    let air = null, bd = 780;
    for (const f of r.foes) if (f.alive && !f.inBase && f.air && Math.abs(f.x - ALLY_BASE_X) < bd) { bd = Math.abs(f.x - ALLY_BASE_X); air = f; }
    const t = air || tFoe;
    B.missCd = 2.4;
    for (const y of [-8, 8]) baseShot(r, t, { kind: 'missile', y, spd: 420, grav: t.air ? 60 : 220, dmg: atk * 0.6, area: 50, dmgType: 'ldk', col: '#ffd24a' });
    pushEv(r, 'shot', { side: 'ally', arm: 'rocket' });
  }
  if (lv >= 3 && (B.canCd || 0) <= 0) {
    const g = nearestFoe(r, ALLY_BASE_X, 780, false);
    if (g) {
      B.canCd = 3.2;
      baseShot(r, g, { kind: 'shell', spd: 520, grav: 300, dmg: atk * 2.4, area: 90, dmgType: 'ldk', col: '#ff9a3a' });
      pushEv(r, 'shot', { side: 'ally', arm: 'cannon' });
    }
  }
}

function nearestFoe(r, x, maxDist = 9999, allowAir = true) {
  let best = null, bd = maxDist;
  for (const f of r.foes) {
    if (!f.alive || f.inBase || (!allowAir && f.air)) continue;
    const d = Math.abs(f.x - x);
    if (d < bd) { bd = d; best = f; }
  }
  if (!best) {
    for (const fd of r.foeDrones) {
      if (!fd.alive || fd.inBase) continue;
      const d = Math.abs(fd.x - x);
      if (d < bd) { bd = d; best = fd; }
    }
  }
  return best;
}

function nearestAlly(r, x, maxDist = 9999, allowAir = true) {
  let best = null, bd = maxDist;
  for (const a of r.allies) {
    if (!a.alive || a.inBase || (!allowAir && a.air)) continue;
    const d = Math.abs(a.x - x);
    if (d < bd) { bd = d; best = a; }
  }
  if (!best) {
    for (const d of r.drones) {
      if (!d.alive || d.inBase) continue;
      const dd = Math.abs(d.x - x);
      if (dd < bd) { bd = dd; best = d; }
    }
  }
  return best;
}

function chooseFoeTarget(r, f, maxDist) {
  const allowAir = !f.isMelee || f.air;
  let best = null, bestScore = -1e9;
  for (const a of r.allies) {
    if (!a.alive || a.inBase || (!allowAir && a.air)) continue;
    const d = Math.abs(a.x - f.x);
    if (d > maxDist) continue;
    let score = -d * 0.5 - Math.abs(a.y - f.y) * 0.2;
    if (f.aa && a.air) score += 260;
    if (f.k === 'sniper' || f.k === 'arty') {
      if (!a.isMelee) score += 180;
      score += (1 - a.hp / a.hpMax) * 140;
    } else if (f.role === 'front' && a.isMelee) score += 120;
    if (score > bestScore) { bestScore = score; best = a; }
  }
  if (!best) {
    for (const dr of r.drones) {
      if (!dr.alive || dr.inBase) continue;
      if (Math.abs(dr.x - f.x) <= maxDist) { best = dr; break; }
    }
  }
  return best;
}

// Tanks are long: each one waits a tank length behind the one before it instead of all sharing one post
const TANK_GAP = 100;
const isTank = (u) => u.by?.kelas?.key === 'LANDSHIP' || u.kelas === 'HOVERCRAFT' || u.kelas === 'WARSHIP' || u.kelas === 'SUBMARINE' || u.kelas === 'AIRCRAFT' || u.kelas === 'CARRIER';
function tankRow(list, u) {
  if (!isTank(u)) return 0;
  let n = 0;
  for (const o of list) { if (o === u) break; if (o.alive && !o.inBase && isTank(o) && o.air === u.air) n++; }
  return (n % 5) * TANK_GAP;
}

// SERBU keeps a formation: front machines (melee, landships) lead, the others stand back and shoot from their own range.
const WAVE_LINE = FOE_BASE_X - 620;  // INFINITE: waves step out of the portal, so the army waits here between waves
const isFront = (u) => u.isMelee || u.kelas === 'LANDSHIP';
const reachOf = (u) => (u.isMelee ? u.range : u.range * (0.94 - u.row * 0.1));      // where it stops to shoot
const behindOf = (u) => (isFront(u) ? 0 : clamp(u.range * 0.6, 110, 320)) + (isTank(u) ? 0 : u.row * 44); // place behind the front when nobody is near

// Prevents squads from collapsing into a single unreadable blob!
function applyUnitSeparation(list, dt, ctrlId = null) {
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (!a.alive || a.inBase) continue;
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      if (!b.alive || b.inBase || a.air !== b.air) continue;
      const dx = a.x - b.x;
      if (isTank(a) && isTank(b)) {   // side by side only: lanes are too close together to stack tanks
        const gap = (TANK_GAP - 8) * Math.max(1, ((a.scale || 1) + (b.scale || 1)) / 2) - Math.abs(dx);
        if (gap > 0) {
          const push = (dx || (i % 2 ? -1 : 1)) > 0 ? gap * 2.6 * dt : -gap * 2.6 * dt;
          if (a.id !== ctrlId) a.x = clamp(a.x + push, ALLY_BASE_X + 26, FOE_BASE_X - 42);
          if (b.id !== ctrlId) b.x = clamp(b.x - push, ALLY_BASE_X + 26, FOE_BASE_X - 42);
        }
        continue;
      }
      const dy = (a.y - b.y) * 1.45;
      const dist = Math.hypot(dx, dy);
      const mm = a.by?.kelas?.key === 'MECHA' && b.by?.kelas?.key === 'MECHA';   // the new mechas are wider
      const minDist = (mm ? 54 : 36) * ((a.scale || 1) + (b.scale || 1)) * 0.5;
      if (dist < minDist) {
        const nx = dist > 0.1 ? dx / dist : (i % 2 === 0 ? 1 : -1);
        const ny = dist > 0.1 ? dy / dist : (i % 2 === 0 ? 0.8 : -0.8);
        const push = (minDist - dist) * (mm ? 3.5 : 2.6) * dt;
        if (a.id !== ctrlId) {
          a.x = clamp(a.x + nx * push, ALLY_BASE_X + 26, FOE_BASE_X - 42);
          a.y = clamp(a.y + ny * push * 0.72, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
        }
        if (b.id !== ctrlId) {
          b.x = clamp(b.x - nx * push, ALLY_BASE_X + 26, FOE_BASE_X - 42);
          b.y = clamp(b.y - ny * push * 0.72, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
        }
      }
    }
  }
}

// v8.7 FLANK RAID: a small fast squad is dropped behind the player's front line, hunts scrap drones, then hits the base
function spawnRaid(r) {
  let front = ALLY_BASE_X;
  for (const a of r.allies) if (a.alive && !a.inBase && a.x > front) front = a.x;
  const dropX = clamp(front - 700, ALLY_BASE_X + 650, TOWER_X);
  const n = Math.min(3, 1 + Math.floor((r.ch - 1) / 2));
  const fast = r.foePool.filter((k) => ['hover', 'drone', 'jet', 'heli', 'trooper', 'brute'].includes(k));
  const kinds = fast.length ? fast : r.foePool.filter((k) => !MORE_RT[k] && k !== 'gen');
  const top = R() < 0.5;
  const y0 = top ? GROUND_Y_MIN + 8 : GROUND_Y_MAX - 8;
  for (let i = 0; i < n; i++) {
    const f = spawnFoe(r, pick(kinds), { x: dropX + i * 34, y: y0 + (top ? 1 : -1) * i * 14, mult: 0.85 });
    f.raider = true;
    addFx(r, { k: 'shock', x: f.x, y: f.y, z: -10, r: 46, col: '#ff8a3a', dur: 0.4 });
    spawnSmoke(r, f.x, f.y, -8, '#3a2a22', 7, 0.9);
    f.spd *= 1.2;
    f.bounty += 15;
  }
  recalcPop(r);
  pushBanner(r, 'PENYUSUP MUSUH!', '#ff8a3a', 'DIDROP DI BELAKANG GARIS LU');
  pushEv(r, 'wave', { boss: false });
}

// v8.7 TERKEPUNG: a unit with no friend nearby and 3+ foes around takes +30% damage
function updateSurround(r, dt) {
  r.surrT = (r.surrT || 0) - dt;
  if (r.surrT > 0) return;
  r.surrT = 0.3;
  for (const a of r.allies) {
    if (!a.alive || a.inBase) { a.surr = false; continue; }
    let friends = 0, foes = 0;
    for (const b of r.allies) if (b !== a && b.alive && !b.inBase && Math.abs(b.x - a.x) < 260) friends++;
    if (!friends) for (const f of r.foes) if (f.alive && !f.inBase && Math.abs(f.x - a.x) < 240) foes++;
    const was = a.surr;
    a.surr = !friends && foes >= 3;
    if (a.surr && !was) addFx(r, { k: 'text', x: a.x, y: a.y, z: -78, text: 'TERKEPUNG!', col: '#ff4d6a', big: true, dur: 0.9 });
  }
}

// ---- SMART ENEMY COMMANDER AI ----
function stepEnemyCommanderAI(r, dt) {
  if (r.mode === 'infinite') return;
  const ai = r.ai;
  if (ai.droneCd > 0) ai.droneCd = Math.max(0, ai.droneCd - dt);
  if (ai.trainCd > 0) ai.trainCd = Math.max(0, ai.trainCd - dt);
  if (ai.pushCooldown > 0) ai.pushCooldown = Math.max(0, ai.pushCooldown - dt);
  if (ai.garrisonT > 0) ai.garrisonT = Math.max(0, ai.garrisonT - dt);

  if (ai.stance !== 'garrison') {
    const baseIncome = (r.ch === 1 && (r.m.idx || 1) <= 2 ? 3.0 : (4.2 + r.ch * 0.75)) * 0.65;
    ai.scrap += (baseIncome + (r.tower.owner === 'foe' ? 8 : 0) + ai.matchPop * ai.matchK) * dt;
    if (ai.scrap > 700) ai.scrap = 700; // no endless bank once the pop cap is reached
  }

  if (r.mode === 'campaign' && ai.stance !== 'garrison') {
    ai.raidT -= dt;
    if (ai.raidT <= 0) {
      const army = r.allies.filter((a) => a.alive && !a.inBase).length;
      spawnRaid(r);
      // a thin army gets raided more often: the answer is guards at home, not one hero up front
      ai.raidT = (army <= 2 ? 36 : 62) + R() * 8;
    }
  }

  ai.thinkT -= dt;
  if (ai.thinkT > 0) return;
  ai.thinkT = 0.85;

  // v8.8 MATCHED ARMY: the enemy commander grows with the player's field army (a lone hero still faces a small force)
  if (r.mode === 'campaign') {
    let pPop = 0, pCount = 0;
    for (const a of r.allies) if (a.alive && !a.inBase) { pPop += a.pop || 1; pCount++; }
    ai.matchPop = pPop;
    // matched by unit COUNT: foe units cost 1-3 pop, so a pop match alone left them outnumbered 2:1
    ai.unitCap = Math.min(40, Math.round(pCount * ai.popRatio));
  }

  const liveFoes = r.foes.filter((f) => f.alive && !f.isDrone && !f.nest);
  const liveFoeDrones = r.foeDrones.filter((d) => d.alive);
  const liveAllies = r.allies.filter((a) => a.alive && !a.inBase);
  const raidOnDrones = liveAllies.some((a) => a.x > FOE_DEFEND_X + 120);
  const siegeAtBase = liveAllies.some((a) => a.x > FOE_BASE_X - 520);
  const playerPushedMid = liveAllies.some((a) => a.x > TOWER_X + 260) || r.tower.owner === 'ally';
  const canContestMid = r.t >= ai.contestAt || playerPushedMid;
  ai.raidDefend = raidOnDrones;

  if (r.mode === 'boss') {
    ai.stance = 'attack';
  } else if (ai.garrisonT > 0) {
    ai.stance = 'garrison';
  } else if (siegeAtBase && liveFoes.length <= 1 && !ai.garrisonUsed) {
    ai.stance = 'garrison';
    ai.garrisonT = 5.5;
    ai.garrisonUsed = true;
    pushBanner(r, 'MUSUH MASUK GARRISON!', '#ff4d6a', '');
  } else {
    if (ai.stance === 'garrison') {
      ai.stance = 'defend';
      for (const fd of r.foeDrones) if (fd.alive && fd.inBase) { fd.inBase = false; fd.x = FOE_BASE_X - 55; fd.st = 'toNode'; }
    }
    if (raidOnDrones) ai.stance = 'defend';
    else if (ai.stance === 'defend') {
      if (r.t >= ai.contestAt + 14 && liveFoes.length >= ai.waveSize && ai.pushCooldown <= 0) {
        ai.stance = 'attack';
        ai.pushCooldown = 24;
        pushBanner(r, 'SERBUAN MUSUH!', '#ff4d6a', '');
        pushEv(r, 'wave', { boss: false });
      } else if (canContestMid && liveFoes.length >= Math.min(3, ai.waveSize) && r.tower.owner !== 'foe') {
        ai.stance = 'contest';
      }
    } else if (ai.stance === 'contest') {
      // v8.8: vs a player-held tower, gather outside turret range, then push as one wave (no more trickling in one by one)
      const army = liveFoes.filter((f) => !f.raider);
      const gatherN = Math.max(3, Math.min(10, Math.round(Math.max(ai.waveSize, ai.unitCap * 0.7))));
      ai.stageT = r.tower.owner === 'ally' ? (ai.stageT || 0) + 0.85 : 0;
      if (liveFoes.length === 0) ai.stance = 'defend';
      else if (r.tower.owner === 'ally' && (army.length >= gatherN || (ai.stageT > 22 && army.length >= 3))) {
        ai.stance = 'attack';
        ai.pushCooldown = 22;
        ai.stageT = 0;
        pushBanner(r, 'SERBUAN MUSUH!', '#ff4d6a', '');
        pushEv(r, 'wave', { boss: false });
      } else if (r.tower.owner === 'foe' && r.t >= ai.contestAt + 14 && liveFoes.length >= ai.waveSize && ai.pushCooldown <= 0) {
        ai.stance = 'attack';
        ai.pushCooldown = 22;
        pushBanner(r, 'SERBUAN MUSUH!', '#ff4d6a', '');
        pushEv(r, 'wave', { boss: false });
      }
    } else if (ai.stance === 'attack' && liveFoes.length <= 1 && liveAllies.length >= 2) {
      ai.stance = 'defend';
    }
  }

  if (r.mode === 'campaign' && liveFoeDrones.length < ai.maxDrones && ai.scrap >= 55 && ai.droneCd <= 0 && !siegeAtBase) {
    spawnFoeDrone(r, false);
    return;
  }

  const roomFor = (p) => ai.pop + p <= ai.popMax || liveFoes.length < ai.unitCap;
  if (ai.trainCd <= 0 && roomFor(1)) {
    const pool = r.odd ? r.foePool.filter((k) => !FOE_RTS[k]?.cap || liveFoes.filter((f) => f.k === k).length < FOE_RTS[k].cap) : r.foePool;
    const frontPool = pool.filter((k) => FOE_RTS[k]?.role === 'front');
    const aaPool = pool.filter((k) => FOE_RTS[k]?.aa || FOE_RTS[k]?.air);
    const siegePool = pool.filter((k) => FOE_RTS[k]?.role === 'siege' || FOE_RTS[k]?.role === 'ranged');
    const enemyFront = liveFoes.filter((f) => f.role === 'front' || f.isMini || f.isBoss).length;
    const playerAir = liveAllies.filter((a) => a.air).length;

    let pickK = null;
    if (frontPool.length && enemyFront < Math.max(1, Math.floor(liveFoes.length * 0.45))) pickK = pick(frontPool);
    else if (playerAir >= 1 && aaPool.length && R() < 0.65) pickK = pick(aaPool);
    else if (siegePool.length && R() < 0.55) pickK = pick(siegePool);
    else pickK = pick(pool);
    // every third one is a machine of musuh.js, in turn, so a mission really shows the ones it announces
    if (r.odd && ai.buys % 3 === 1) { const odd = pool.filter((k) => FOE_RTS[k]?.cap && roomFor(FOE_RTS[k].pop)); if (odd.length) pickK = odd[Math.floor(ai.buys / 3) % odd.length]; }

    const spec = FOE_RTS[pickK] || FOE_RTS.trooper;
    if (ai.scrap >= spec.cost && roomFor(spec.pop)) {
      ai.buys = (ai.buys || 0) + 1;
      ai.scrap -= spec.cost;
      ai.trainCd = Math.max(3.2, (r.ch === 1 && (r.m.idx || 1) <= 2 ? 6.6 : 5.4) - r.ch * 0.16);
      if (liveFoes.length < ai.unitCap * 0.7) ai.trainCd *= 0.45; // catch up to a big player army
      spawnFoe(r, pickK, { x: FOE_BASE_X - 55 });
    }
  }
}

// ---- MAIN SIMULATION STEP ----
export function stepRTS(r, dt) {
  if (r.over) return;
  dt = Math.min(0.05, dt);

  if (r.shake > 0) r.shake = Math.max(0, r.shake - dt * 26);
  if (r.hitStop > 0) {
    r.hitStop = Math.max(0, r.hitStop - dt);
    return;
  }

  r.t += dt;
  r.mineBeat = (r.mineBeat + dt * 0.95) % 1;
  if (r.streakT > 0) {
    r.streakT -= dt;
    if (r.streakT <= 0) r.streak = 0;
  }
  if (r.allyBase.flash > 0) r.allyBase.flash = Math.max(0, r.allyBase.flash - dt * 4);
  if (r.foeBase.flash > 0) r.foeBase.flash = Math.max(0, r.foeBase.flash - dt * 4);

  // ---- v6.0 PARACHUTING MID-MAP SUPPLY CRATES (+120 SCRAP) ----
  if (r.t >= r.crateNextT && r.crates.length < 2) {
    r.crateNextT = r.t + 42 + R() * 14;
    const cx = clamp(TOWER_X + (R() - 0.5) * 950, 1550, 2850);
    const cy = (R() - 0.5) * 56;
    r.crates.push({ id: `cr${r.seq++}`, x: cx, y: cy, z: -220, vz: 62, landed: false, reward: 90, life: 36, t: 0 });
    pushBanner(r, 'SUPLAI SCRAP JATUH DI TENGAH!', '#ffd24a', '');
    pushEv(r, 'launch');
  }
  for (let i = r.crates.length - 1; i >= 0; i--) {
    const cr = r.crates[i];
    cr.t += dt; cr.life -= dt;
    if (!cr.landed) {
      cr.z += cr.vz * dt;
      if (cr.z >= 0) {
        cr.z = 0; cr.landed = true;
        addFx(r, { k: 'shock', x: cr.x, y: cr.y, z: -6, r: 44, col: '#ffd24a', dur: 0.35 });
      }
    } else {
      if (R() < dt * 3) spawnSmoke(r, cr.x, cr.y, -18, '#ffd24a', 3, 0.7);
      // Check ally or foe pickup!
      const allyGrab = [...r.allies, ...r.drones].find((u) => u.alive && !u.inBase && Math.abs(u.x - cr.x) < 42 && Math.abs(u.y - cr.y) < 38);
      if (allyGrab) {
        const isCtrl = allyGrab.id === r.ctrlId;
        const amt = Math.round(cr.reward * (isCtrl ? 1.25 : 1));
        r.scrap += amt; r.scrapTotal += amt; r.stats.crates++;
        addFx(r, { k: 'text', x: cr.x, y: cr.y, z: -48, text: `SUPLAI +${amt}!`, col: '#5bff9b', big: true, dur: 1.1 });
        addFx(r, { k: 'sparks', x: cr.x, y: cr.y, z: -12, col: '#ffd652', n: 10, dur: 0.35 });
        pushEv(r, 'crate');
        r.crates.splice(i, 1);
        continue;
      }
      const foeGrab = r.foes.find((f) => f.alive && Math.abs(f.x - cr.x) < 40 && Math.abs(f.y - cr.y) < 38);
      if (foeGrab) {
        r.ai.scrap += cr.reward;
        addFx(r, { k: 'text', x: cr.x, y: cr.y, z: -48, text: 'MUSUH AMBIL SUPLAI!', col: '#ff4d6a', dur: 0.95 });
        r.crates.splice(i, 1);
        continue;
      }
    }
    if (cr.life <= 0) r.crates.splice(i, 1);
  }

  // ---- 0. PROCESS TRAINING QUEUES (Rolls out units even during Take Over!) ----
  if (r.droneQ > 0) {
    r.droneTrainT -= dt;
    if (r.droneTrainT <= 0) {
      r.droneQ--;
      spawnDroneNow(r, false);
      if (r.droneQ > 0) r.droneTrainT = DRONE_SPEC.cd;
    }
  }
  for (let i = 0; i < r.deck.length; i++) {
    const sl = r.deck[i];
    if (sl.q > 0) {
      sl.trainT -= dt;
      if (sl.trainT <= 0) {
        sl.q--;
        spawnAllyUnitNow(r, i);
        if (sl.q > 0) sl.trainT = sl.trainDur;
      }
    }
  }

  // Passive scrap trickle
  if (r.stance !== 'garrison') {
    const trickle = ((r.mode === 'boss' ? (r.raid.trickle ?? 10) : 2) + (r.tower.owner === 'ally' ? 10 : 0)) * dt;
    r.scrap += trickle;
    r.scrapTotal += trickle;
  }

  for (let i = r.banners.length - 1; i >= 0; i--) {
    r.banners[i].t += dt;
    if (r.banners[i].t >= r.banners[i].dur) r.banners.splice(i, 1);
  }

  // ---- 1. CENTER CONTROL BEACON ----
  {
    const tw = r.tower;
    tw.auraPulse += dt;
    const alliesIn = r.allies.filter((a) => a.alive && !a.inBase && Math.abs(a.x - TOWER_X) < 235).length;
    const foesIn = r.foes.filter((f) => f.alive && !f.inBase && Math.abs(f.x - TOWER_X) < 235).length;
    tw.contested = alliesIn > 0 && foesIn > 0;
    if (alliesIn > 0 && foesIn === 0) {
      tw.cap = Math.min(100, tw.cap + (12 + alliesIn * 5) * dt);
      if (tw.cap >= 100 && tw.owner !== 'ally') {
        tw.owner = 'ally';
        pushBanner(r, 'MENARA TENGAH DIKUASAI!', '#45e3ff', '+14 SCRAP/S · +15% ATK · TURRET AKTIF!');
        pushEv(r, 'skill');
      }
    } else if (foesIn > 0 && alliesIn === 0) {
      tw.cap = Math.max(-100, tw.cap - (12 + foesIn * 5) * dt);
      if (tw.cap <= -100 && tw.owner !== 'foe') {
        tw.owner = 'foe';
        pushBanner(r, 'MUSUH MEREBUT MENARA TENGAH!', '#ff4d6a', 'MUSUH DAPAT +15% ATK!');
        pushEv(r, 'wave', { boss: false });
      }
    }
    if (tw.turretCd > 0) tw.turretCd = Math.max(0, tw.turretCd - dt);
    if (tw.owner && tw.turretCd <= 0) {
      const tgt = tw.owner === 'ally' ? nearestFoe(r, TOWER_X, 450, true) : nearestAlly(r, TOWER_X, 450, true);
      if (tgt) {
        tw.turretCd = 0.85;
        const col = tw.owner === 'ally' ? '#45e3ff' : '#ff4d6a';
        const tdmg = tw.owner === 'ally' ? Math.max(r.allyRefAtk * 0.6, r.foeRefAtk * 0.85) : r.foeRefAtk * 0.8;
        addFx(r, { k: 'beam', x0: TOWER_X, y0: 0, z0: -98, x1: tgt.x, y1: tgt.y, z1: -28 - (tgt.air ? 48 : 0), col, w: 4, dur: 0.2 });
        dealDamage(r, { side: tw.owner, crit: 0.1 }, tgt, tdmg, { dmgType: 'eng', sure: true, col });
        pushEv(r, 'shot', { side: tw.owner, arm: 'pulse' });
      }
    }
  }

  // ---- 2. BASE ROOF TURRETS ----
  // v10.3: our roof turret is always on (TAHAN doubles its fire rate); MARKAS levels bolt on more guns
  allyBaseGuns(r, dt);

  if (r.foeBase.turretCd > 0) r.foeBase.turretCd = Math.max(0, r.foeBase.turretCd - dt);
  if (r.mode === 'campaign' && r.ai.stance === 'garrison' && r.foeBase.turretCd <= 0) {
    const tAlly = nearestAlly(r, FOE_BASE_X, 780, true);
    if (tAlly) {
      r.foeBase.turretCd = 0.6;
      const dx = tAlly.x - (FOE_BASE_X - 38), dy = tAlly.y, dz = (-28 - (tAlly.air ? 48 : 0)) - (-92);
      const dist = Math.max(1, Math.hypot(dx, dz));
      r.proj.push({
        side: 'foe', src: { side: 'foe', crit: 0.12 }, kind: 'laser',
        x: FOE_BASE_X - 38, y: 0, z: -92, vx: (dx / dist) * 740, vy: clamp(dy * 1.2, -90, 90), vz: (dz / dist) * 740,
        grav: 0, dmg: r.foeBase.turretAtk, dmgType: 'eng', col: '#ff4d6a', area: 0, life: 1.6, l0: 1.6, ox: -80, oz: -23,
      });
      pushEv(r, 'shot', { side: 'foe', kind: 'laser' });
    }
  }

  // ---- 3. ALLY SCRAP DRONES ----
  let activeMiners = 0;
  for (const d of r.drones) {
    if (!d.alive) continue;
    d.bob += dt;
    if (d.flash > 0) d.flash = Math.max(0, d.flash - dt * 5);
    if (d.swing > 0) d.swing = Math.max(0, d.swing - dt * 2.5);
    if (d.dashCd > 0) d.dashCd = Math.max(0, d.dashCd - dt);
    if (d.invulnT > 0) d.invulnT = Math.max(0, d.invulnT - dt);
    if (Math.abs(d.vx) > 2 || Math.abs(d.vy) > 2) {
      d.x = clamp(d.x + d.vx * dt, ALLY_BASE_X + 22, FOE_BASE_X - 180);
      d.y = clamp(d.y + d.vy * dt, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
      d.vx *= Math.pow(0.025, dt); d.vy *= Math.pow(0.025, dt);
    }

    if (r.ctrlId === d.id) {
      const spd = d.spd * 1.68;
      const mx = (r.input.right ? 1 : 0) - (r.input.left ? 1 : 0);
      const my = (r.input.down ? 1 : 0) - (r.input.up ? 1 : 0);
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        d.x = clamp(d.x + (mx / len) * spd * dt, ALLY_BASE_X + 20, FOE_BASE_X - 180);
        d.y = clamp(d.y + (my / len) * spd * 0.58 * dt, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
        if (mx !== 0) d.dir = mx > 0 ? 1 : -1;
      }
      if (r.input.fire) {
        const allNodes = [...SCRAP_NODES, ...MID_NODES];
        if (allNodes.some((n) => Math.hypot(d.x - n.x, (d.y - n.y) * 1.4) < 76) && d.cargo < d.carryMax * 1.6) {
          d.mineT += dt * 2.1;
          d.swing = 0.35 + Math.sin(r.t * 16) * 0.25;
          if (d.mineT >= 0.48) {
            d.mineT = 0;
            d.cargo = Math.min(Math.round(d.carryMax * 1.6), d.cargo + 11);
            addFx(r, { k: 'sparks', x: d.x + d.dir * 12, y: d.y, z: -12, col: '#ffd652', n: 4, dur: 0.25 });
          }
        }
      }
      if (d.x <= ALLY_BASE_X + 100 && d.cargo > 0) depositDroneCargo(r, d, true);
      activeMiners++;
      continue;
    }

    if (r.stance === 'garrison') {
      if (!d.inBase) {
        d.dir = -1; d.x -= d.spd * 1.3 * dt;
        d.y += (0 - d.y) * Math.min(1, dt * 2);
        if (d.x <= ALLY_BASE_X + 22) { d.x = ALLY_BASE_X + 22; d.inBase = true; d.st = 'garrison'; }
      } else d.hp = Math.min(d.hpMax, d.hp + d.hpMax * 0.04 * dt);
      continue;
    }

    activeMiners++;
    const mineSpd = mineMultOf(r);
    if (d.st === 'toNode') {
      const dx = d.nodeX - d.x, dy = d.nodeY - d.y;
      d.dir = dx >= 0 ? 1 : -1;
      if (Math.hypot(dx, dy) <= 14) { d.st = 'mining'; d.mineT = 0; }
      else {
        const len = Math.hypot(dx, dy) || 1;
        d.x += (dx / len) * d.spd * mineSpd * dt;
        d.y += (dy / len) * d.spd * mineSpd * 0.65 * dt;
      }
    } else if (d.st === 'mining') {
      d.mineT += dt * mineSpd;
      d.swing = 0.25 + Math.sin(r.t * 10 + d.bob) * 0.25;
      if (d.mineT >= DRONE_SPEC.mineTime) { d.cargo = d.carryMax; d.st = 'toBase'; }
    } else if (d.st === 'toBase') {
      const dx = (ALLY_BASE_X + 44) - d.x, dy = 0 - d.y;
      d.dir = -1;
      const len = Math.hypot(dx, dy) || 1;
      d.x += (dx / len) * d.spd * mineSpd * 0.92 * dt;
      d.y += (dy / len) * d.spd * mineSpd * 0.55 * dt;
      if (d.x <= ALLY_BASE_X + 52) { depositDroneCargo(r, d, false); d.st = 'toNode'; }
    }
  }
  const mineMult = mineMultOf(r);
  r.scrapRate = r.stance === 'garrison' ? 0 : Math.round(activeMiners * 10 * mineMult + (r.mode === 'boss' ? (r.raid.trickle ?? 10) : 2) + (r.tower.owner === 'ally' ? 10 : 0));

  // ---- 4. ENEMY SCRAP DRONES ----
  for (const fd of r.foeDrones) {
    if (!fd.alive) continue;
    fd.bob += dt;
    if (fd.flash > 0) fd.flash = Math.max(0, fd.flash - dt * 5);
    if (fd.swing > 0) fd.swing = Math.max(0, fd.swing - dt * 2.5);
    if (r.ai.stance === 'garrison') {
      if (!fd.inBase) {
        fd.dir = 1; fd.x += fd.spd * 1.3 * dt;
        if (fd.x >= FOE_BASE_X - 24) { fd.x = FOE_BASE_X - 24; fd.inBase = true; fd.st = 'garrison'; }
      }
      continue;
    }
    if (fd.st === 'toNode') {
      const dx = fd.nodeX - fd.x, dy = fd.nodeY - fd.y;
      fd.dir = dx >= 0 ? 1 : -1;
      if (Math.hypot(dx, dy) <= 14) { fd.st = 'mining'; fd.mineT = 0; }
      else {
        const len = Math.hypot(dx, dy) || 1;
        fd.x += (dx / len) * fd.spd * dt; fd.y += (dy / len) * fd.spd * 0.65 * dt;
      }
    } else if (fd.st === 'mining') {
      fd.mineT += dt; fd.swing = 0.25 + Math.sin(r.t * 10 + fd.bob) * 0.25;
      if (fd.mineT >= 3.2) { fd.cargo = fd.carryMax; fd.st = 'toBase'; }
    } else if (fd.st === 'toBase') {
      fd.dir = 1; fd.x += fd.spd * 0.92 * dt; fd.y += (0 - fd.y) * Math.min(1, dt * 1.5);
      if (fd.x >= FOE_BASE_X - 50) { r.ai.scrap += fd.cargo; fd.cargo = 0; fd.st = 'toNode'; }
    }
  }

  // ---- 5. ALLIED COMBAT MECHAS (2.5D Movement + Formations + Leader Aura + Take Over) ----
  // Find lead ally tank/melee X & active Leader position for Aura Komandan (+10% ATK/ASPD)!
  let leadAllyFrontX = ALLY_BASE_X;
  let hasAllyFront = false;
  let activeLeader = null;
  for (const a of r.allies) {
    if (!a.alive || a.inBase) continue;
    if (a.isLeader) activeLeader = a;
    if (a.isMelee || a.kelas === 'LANDSHIP') {
      if (a.x > leadAllyFrontX) leadAllyFrontX = a.x;
      hasAllyFront = true;
    }
  }

  if (r.odd) watchMore(r);
  const gAuraSrc = r.allies.filter((a) => a.alive && !a.inBase && a.gTier >= 2);
  for (const a of r.allies) {
    if (!a.alive) continue;
    a.ldrAura = !!(activeLeader && !a.isLeader && !a.inBase && Math.abs(a.x - activeLeader.x) <= LEADER_AURA_R);
    a.gAura = !a.inBase && gAuraSrc.some((s) => s !== a && Math.abs(a.x - s.x) <= 180);
    a.t += dt;
    if (a.flash > 0) a.flash = Math.max(0, a.flash - dt * 5);
    if (a.recoil > 0) a.recoil = Math.max(0, a.recoil - dt * 5);
    if (a.swing > 0) a.swing = Math.max(0, a.swing - dt * 4);
    if (a.enterT > 0) a.enterT = Math.max(0, a.enterT - dt);
    if (a.buffT > 0) a.buffT = Math.max(0, a.buffT - dt);
    if (a.slowT > 0) a.slowT = Math.max(0, a.slowT - dt);
    if (a.dashCd > 0) a.dashCd = Math.max(0, a.dashCd - dt);
    if (a.invulnT > 0) a.invulnT = Math.max(0, a.invulnT - dt);
    if (a.parryWin > 0) a.parryWin = Math.max(0, a.parryWin - dt);
    if (a.comboResetT > 0) { a.comboResetT -= dt; if (a.comboResetT <= 0) a.comboStep = 0; }
    if (a.stunT > 0) { a.stunT = Math.max(0, a.stunT - dt); a.state = 'idle'; continue; }
    if (a.atkT > 0) a.atkT = Math.max(0, a.atkT - dt);
    if (a.regen > 0 && !a.inBase) a.hp = Math.min(a.hpMax, a.hp + a.hpMax * a.regen * dt);
    if (!a.inBase && a.hp < a.hpMax * 0.35 && R() < dt * 4.5) {
      spawnSmoke(r, a.x + (R() - 0.5) * 14, a.y, -28 - (a.air ? 48 : 0), '#1f2630', 4, 0.7);
    }

    a.ult = Math.min(a.ultMax, a.ult + (a.isAce ? 3.8 : 2.6) * (1 + (r.syn.od || 0)) * (a.jam ? 0.35 : 1) * dt);
    if (Math.abs(a.vx) > 2 || Math.abs(a.vy) > 2) {
      a.x = clamp(a.x + a.vx * dt, ALLY_BASE_X + 24, FOE_BASE_X - 42);
      a.y = clamp(a.y + a.vy * dt, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
      a.vx *= Math.pow(0.025, dt); a.vy *= Math.pow(0.025, dt);
    }

    if (!a.inBase) {
      a.modT -= dt;
      if (a.modT <= 0) triggerModuleAuto(r, a);
      if (a.kelas === 'CARRIER') {
        a.droneT -= dt;
        if (a.droneT <= 0) { a.droneT = 8.5; if (r.miniDrones.length < 12) r.miniDrones.push({ src: a, x: a.x + 12, y: a.y, z: -56, atk: a.atk * 0.52, atkT: 0.35, life: 9.5, t: 0 }); }
      }
    }

    const baseSpd = a.spd * towerSpdMult(r, 'ally') * (a.slowT > 0 ? 0.55 : 1);

    // ---- 2.5D MANUAL TAKE OVER ----
    if (r.ctrlId === a.id) {
      const streakSpd = 1 + Math.min(0.25, r.streak * 0.05);
      const mSpd = baseSpd * (a.blocking ? 0.45 : 1.32 * streakSpd);
      a.state = 'idle';
      const mx = (r.input.right ? 1 : 0) - (r.input.left ? 1 : 0);
      const my = (r.input.down ? 1 : 0) - (r.input.up ? 1 : 0);
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        a.x = clamp(a.x + (mx / len) * mSpd * dt, ALLY_BASE_X + 26, FOE_BASE_X - 55);
        a.y = clamp(a.y + (my / len) * mSpd * 0.56 * dt, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
        if (mx !== 0) a.dir = mx > 0 ? 1 : -1;
        a.state = 'walk';
      }
      applyLock(r, a);
      if (r.input.aimActive && !a.isMelee) {
        a.dir = r.input.aimX >= a.x ? 1 : -1;
      }
      if (r.input.fire && !a.blocking) {
        r.input.charge = Math.min(1, r.input.charge + dt / 0.65);
        if (!a.isMelee && a.slots4.turret.manual.key === 'salvo' && a.atkT <= 0) {
          fireManualAimed(r, a, 0);
        }
      }
      continue;
    }

    a.blocking = false;
    if (r.stance === 'garrison') {
      if (!a.inBase) {
        a.dir = -1; a.state = 'walk'; a.x -= baseSpd * 1.25 * dt;
        a.y += (0 - a.y) * Math.min(1, dt * 2);
        if (a.x <= ALLY_BASE_X + 26) { a.x = ALLY_BASE_X + 26; a.inBase = true; a.state = 'idle'; }
      } else a.hp = Math.min(a.hpMax, a.hp + a.hpMax * 0.035 * dt);
      continue;
    }

    const tgt = nearestFoe(r, a.x, (r.stance === 'defend' || r.stance === 'mid') ? Math.max(a.range + 220, 520) : 9999, !a.isMelee || a.air);
    if (a.ult >= a.ultMax && tgt && Math.abs(tgt.x - a.x) <= a.range + 160) castCoreUltimate(r, a, false);

    if (r.stance === 'defend' || r.stance === 'mid') {
      const anchorX = r.stance === 'mid' ? TOWER_X : DEFEND_X;
      const postX = anchorX + (a.isMelee || a.kelas === 'LANDSHIP' ? 75 : -90) - tankRow(r.allies, a);
      const postY = a.formY;
      const isBack = !a.isMelee && a.kelas !== 'LANDSHIP';
      if (tgt && Math.abs(tgt.x - a.x) <= a.range && tgt.x < anchorX + 460) {
        a.dir = tgt.x >= a.x ? 1 : -1; a.state = 'idle';
        if (a.isMelee && Math.abs(tgt.y - a.y) > 22) {
          a.y += Math.sign(tgt.y - a.y) * baseSpd * 0.55 * dt; a.state = 'walk';
        }
        if (a.atkT <= 0) performUnitAttack(r, a, tgt);
      } else if (tgt && tgt.x < anchorX + 320 && a.isMelee) {
        a.dir = tgt.x >= a.x ? 1 : -1;
        a.x += a.dir * baseSpd * dt;
        a.y += clamp((tgt.y - a.y) * 2, -baseSpd * 0.5, baseSpd * 0.5) * dt;
        a.state = 'walk';
      } else if (tgt && !a.isMelee && tgt.x < anchorX + 460) {
        // v8.8: ranged units step up to firing range instead of staring at a foe just outside it
        a.dir = tgt.x >= a.x ? 1 : -1;
        if (a.x < anchorX + 380 || a.dir < 0) { a.x += a.dir * baseSpd * dt; a.state = 'walk'; } else a.state = 'idle';
      } else if (r.stance === 'mid' && isBack && hasAllyFront && a.x > leadAllyFrontX - 80 && a.x < postX && !tgt) {
        // Hold neatly behind vanguard while advancing to Center Tower!
        a.dir = 1; a.state = 'idle';
      } else if (Math.hypot(postX - a.x, postY - a.y) > 20) {
        const dx = postX - a.x, dy = postY - a.y, len = Math.hypot(dx, dy) || 1;
        a.dir = dx >= 0 ? 1 : -1;
        a.x += (dx / len) * baseSpd * dt;
        a.y += (dy / len) * baseSpd * 0.55 * dt;
        a.state = 'walk';
      } else { a.dir = 1; a.state = 'idle'; }
    } else {
      const distBase = FOE_BASE_X - 65 - a.x, front = isFront(a), reach = reachOf(a);
      const gap = tgt ? Math.abs(tgt.x - a.x) : 9999;
      const post = (r.mode === 'infinite' ? WAVE_LINE : FOE_BASE_X - 80) - behindOf(a) - (r.mode === 'infinite' ? tankRow(r.allies, a) : 0);
      const step = (d, k = 1) => { a.x = clamp(a.x + d * baseSpd * k * dt, ALLY_BASE_X + 26, FOE_BASE_X - 80); a.state = 'walk'; };
      const lane = (y) => { a.y += clamp((y - a.y) * 1.4, -baseSpd * 0.45, baseSpd * 0.45) * dt; };
      a.state = 'idle';
      if (tgt && gap <= a.range) {
        a.dir = tgt.x >= a.x ? 1 : -1;
        if (a.isMelee && Math.abs(tgt.y - a.y) > 24) {
          a.y += Math.sign(tgt.y - a.y) * baseSpd * 0.6 * dt; a.state = 'walk';
        } else if (!front && gap < a.range * 0.45 && a.x > DEFEND_X) step(-a.dir, 0.7); // too close for a gun: back off while shooting
        else if (gap > reach) step(a.dir, 0.8);
        if (a.atkT <= 0) performUnitAttack(r, a, tgt);
      } else if (r.mode === 'campaign' && distBase <= reach) {
        a.dir = 1;
        if (a.atkT <= 0) performUnitAttack(r, a, null);
      } else if (tgt && (r.mode !== 'infinite' || gap < a.range + 520 || a.x < post)) {
        a.dir = tgt.x >= a.x ? 1 : -1;
        const ahead = !front && hasAllyFront && a.x > leadAllyFrontX - 40; // let the front line pass first
        step(a.dir, ahead ? 0.45 : 1);
        lane(a.isMelee ? tgt.y : a.formY);
      } else if (!front && hasAllyFront && a.x < post && a.x > leadAllyFrontX - behindOf(a)) {
        a.dir = 1; // wait behind the front line
      } else if (Math.abs(post - a.x) > 14) {
        a.dir = post > a.x ? 1 : -1;
        step(a.dir); lane(a.formY);
      } else a.dir = 1;
    }
  }

  // ---- 6. MINI-DRONES ----
  for (let i = r.miniDrones.length - 1; i >= 0; i--) {
    const md = r.miniDrones[i];
    md.t += dt; md.life -= dt; md.atkT -= dt;
    if (md.life <= 0) { r.miniDrones.splice(i, 1); continue; }
    const tgt = nearestFoe(r, md.x, 480, true);
    if (tgt) {
      const dx = tgt.x - md.x;
      if (Math.abs(dx) > 170) md.x += Math.sign(dx) * 105 * dt;
      if (md.atkT <= 0) {
        md.atkT = 0.85;
        addFx(r, { k: 'beam', x0: md.x, y0: md.y, z0: md.z, x1: tgt.x, y1: tgt.y, z1: -26, col: '#45e3ff', w: 2, dur: 0.14 });
        dealDamage(r, md.src, tgt, md.atk, { dmgType: 'eng', sure: true, col: '#45e3ff' });
      }
    } else if (md.src?.alive) { md.x += (md.src.x + 25 - md.x) * Math.min(1, dt * 3); md.y += (md.src.y - md.y) * Math.min(1, dt * 3); }
  }

  // ---- 7. ENEMY UNITS ----
  updateSurround(r, dt);
  stepEnemyCommanderAI(r, dt);
  let leadFrontX = FOE_BASE_X, hasFront = false;
  for (const f of r.foes) {
    if (f.alive && (f.role === 'front' || f.isBoss || f.isMini)) {
      if (f.x < leadFrontX) leadFrontX = f.x;
      hasFront = true;
    }
  }

  for (const f of r.foes) {
    if (!f.alive) continue;
    f.t += dt;
    if (f.flash > 0) f.flash = Math.max(0, f.flash - dt * 5);
    if (f.recoil > 0) f.recoil = Math.max(0, f.recoil - dt * 5);
    if (f.swing > 0) f.swing = Math.max(0, f.swing - dt * 4);
    if (f.buffT > 0) f.buffT = Math.max(0, f.buffT - dt);
    if (f.slowT > 0) f.slowT = Math.max(0, f.slowT - dt);
    if (f.jamT > 0) f.jamT = Math.max(0, f.jamT - dt);
    if (f.stunT > 0) { f.stunT = Math.max(0, f.stunT - dt); f.state = 'idle'; continue; }
    if (f.atkT > 0) f.atkT = Math.max(0, f.atkT - dt);
    if (f.skT > 0) f.skT = Math.max(0, f.skT - dt);

    if (Math.abs(f.vx) > 2 || Math.abs(f.vy) > 2) {
      f.x = clamp(f.x + f.vx * dt, ALLY_BASE_X + 60, FOE_BASE_X - 30);
      f.y = clamp(f.y + f.vy * dt, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
      f.vx *= Math.pow(0.025, dt); f.vy *= Math.pow(0.025, dt);
    }

    const spd = f.spd * towerSpdMult(r, 'foe') * (f.slowT > 0 ? 0.54 : 1);
    if (r.odd && stepMore(r, f, dt, spd, KIT)) continue;
    const scanDist = r.ai.stance === 'defend' ? Math.max(f.range + 220, 540) : 9999;
    const tgt = chooseFoeTarget(r, f, scanDist);
    const distTgt = tgt ? Math.abs(tgt.x - f.x) : 9999;

    if (f.skill && f.skT <= 0 && tgt && distTgt <= Math.max(f.range + 85, 250)) triggerFoeSpecial(r, f, tgt);

    if (f.raider) {
      // fights back only when something is on top of it, otherwise hunts drones, then the base
      let t = null, bd = 1e9;
      for (const a of r.allies) {
        if (!a.alive || a.inBase || (f.isMelee && a.air)) continue;
        const dd = Math.abs(a.x - f.x);
        if (dd < 90 && dd < bd) { bd = dd; t = a; }
      }
      if (!t) for (const dr of r.drones) {
        if (!dr.alive || dr.inBase || dr.x > f.x + 80) continue;
        const dd = Math.abs(dr.x - f.x);
        if (dd < bd) { bd = dd; t = dr; }
      }
      const reach = t ? Math.abs(t.x - f.x) : 9999;
      if (t && reach <= f.range) {
        f.dir = t.x <= f.x ? -1 : 1; f.state = 'idle';
        if (f.isMelee && Math.abs(t.y - f.y) > 20) { f.y += Math.sign(t.y - f.y) * spd * 0.6 * dt; f.state = 'walk'; }
        if (f.atkT <= 0) performUnitAttack(r, f, t);
      } else if (!t && f.x - (ALLY_BASE_X + 68) <= f.range) {
        f.dir = -1; f.state = 'idle';
        if (f.atkT <= 0) performUnitAttack(r, f, null);
      } else {
        const gx = t ? t.x : ALLY_BASE_X + 75, gy = t ? t.y : f.formY;
        const dx = gx - f.x, dy = gy - f.y, len = Math.hypot(dx, dy) || 1;
        f.dir = dx >= 0 ? 1 : -1;
        f.x = Math.max(ALLY_BASE_X + 75, f.x + (dx / len) * spd * dt);
        f.y = clamp(f.y + (dy / len) * spd * 0.55 * dt, GROUND_Y_MIN + 4, GROUND_Y_MAX - 4);
        f.state = 'walk';
      }
      continue;
    }

    // Smooth stutter-step kiting
    if (f.kite && tgt && !tgt.isDrone && distTgt < 120 && f.x < FOE_BASE_X - 130) {
      f.dir = -1;
      if (f.atkT <= 0 && distTgt <= f.range) { f.state = 'idle'; performUnitAttack(r, f, tgt); }
      else { f.x = Math.min(FOE_BASE_X - 100, f.x + spd * 0.72 * dt); f.state = 'walk'; }
      continue;
    }

    const isBackline = f.role === 'ranged' || f.role === 'siege' || f.role === 'support';
    if (r.ai.stance === 'defend' || r.ai.stance === 'garrison') {
      const anchorX = r.ai.stance === 'garrison' ? FOE_BASE_X - 210 : (r.ai.raidDefend ? FOE_BASE_X - 340 : FOE_DEFEND_X);
      const postX = anchorX + (f.role === 'front' ? -70 : 75) + tankRow(r.foes, f);
      if (tgt && distTgt <= f.range && tgt.x > anchorX - 540) {
        f.dir = tgt.x <= f.x ? -1 : 1; f.state = 'idle';
        if (f.isMelee && Math.abs(tgt.y - f.y) > 22) { f.y += Math.sign(tgt.y - f.y) * spd * 0.55 * dt; f.state = 'walk'; }
        if (f.atkT <= 0) performUnitAttack(r, f, tgt);
      } else if (tgt && tgt.x > anchorX - 360 && f.isMelee) {
        f.dir = tgt.x <= f.x ? -1 : 1; f.x += f.dir * spd * dt;
        f.y += clamp((tgt.y - f.y) * 2, -spd * 0.5, spd * 0.5) * dt; f.state = 'walk';
      } else if (tgt && !f.isMelee && tgt.x > anchorX - 540) {
        f.dir = tgt.x <= f.x ? -1 : 1;
        if (f.x > anchorX - 380 || f.dir > 0) { f.x += f.dir * spd * dt; f.state = 'walk'; } else f.state = 'idle';
      } else if (Math.hypot(postX - f.x, f.formY - f.y) > 22) {
        const dx = postX - f.x, dy = f.formY - f.y, len = Math.hypot(dx, dy) || 1;
        f.dir = dx >= 0 ? 1 : -1; f.x += (dx / len) * spd * dt; f.y += (dy / len) * spd * 0.5 * dt; f.state = 'walk';
      } else { f.dir = -1; f.state = 'idle'; }
    } else if (r.ai.stance === 'contest') {
      const staging = r.tower.owner === 'ally'; // stage just outside the player's tower turret (450)
      const postX = TOWER_X + (staging ? (f.role === 'front' ? 520 : 640) : (f.role === 'front' ? -55 : 115)) + tankRow(r.foes, f);
      if (tgt && distTgt <= f.range) {
        f.dir = tgt.x <= f.x ? -1 : 1; f.state = 'idle';
        if (f.atkT <= 0) performUnitAttack(r, f, tgt);
      } else if (tgt && distTgt <= f.range + 260 && f.x > TOWER_X - 380) {
        // v8.8: close in on a foe that is nearly in range instead of idling at the post
        f.dir = tgt.x <= f.x ? -1 : 1; f.x += f.dir * spd * dt; f.state = 'walk';
      } else if (isBackline && hasFront && f.x < leadFrontX + 85 && f.x > postX) {
        f.dir = -1; f.state = 'idle';
      } else if (Math.hypot(postX - f.x, f.formY - f.y) > 28) {
        const dx = postX - f.x, dy = f.formY - f.y, len = Math.hypot(dx, dy) || 1;
        f.dir = dx >= 0 ? 1 : -1; f.x += (dx / len) * spd * dt; f.y += (dy / len) * spd * 0.5 * dt; f.state = 'walk';
      } else { f.dir = -1; f.state = 'idle'; }
    } else {
      const distBase = f.x - (ALLY_BASE_X + 68);
      if (tgt && distTgt <= f.range) {
        f.dir = tgt.x <= f.x ? -1 : 1; f.state = 'idle';
        if (f.isMelee && Math.abs(tgt.y - f.y) > 24) { f.y += Math.sign(tgt.y - f.y) * spd * 0.6 * dt; f.state = 'walk'; }
        if (f.atkT <= 0) performUnitAttack(r, f, tgt);
      } else if (distBase <= f.range) {
        f.dir = -1; f.state = 'idle';
        if (f.atkT <= 0) performUnitAttack(r, f, null);
      } else if (isBackline && hasFront && f.x < leadFrontX + 85) {
        f.dir = -1; f.state = 'idle';
      } else {
        f.dir = -1; f.x = Math.max(ALLY_BASE_X + 75, f.x - spd * dt);
        const goalY = tgt && f.isMelee ? tgt.y : f.formY;
        f.y += clamp((goalY - f.y) * 1.4, -spd * 0.45, spd * 0.45) * dt;
        f.state = 'walk';
      }
    }
  }

  // Apply 2.5D unit separation so both armies stay readable & never turn into blobs!
  applyUnitSeparation(r.allies, dt, r.ctrlId);
  applyUnitSeparation(r.foes, dt, null);

  if (r.mode === 'infinite' && r.foes.filter((f) => f.alive).length === 0) {
    if (r.wave % CARD_EVERY === 0 && r.offered < r.wave) { // the view stops the fight until a card is picked; AUTO takes the first one
      r.offered = r.wave;
      r.offer = Object.keys(CARDS).filter((k) => !CARDS[k].need || CARDS[k].need(r)).sort(() => R() - 0.5).slice(0, 3);
    }
    r.spawnT -= dt;
    if (r.spawnT <= 0) {
      r.spawnT = 3.5; r.scrap += 75 + r.wave * 12; r.score += 200 + r.wave * 45;
      spawnInfiniteWave(r, r.wave + 1);
    }
  }

  // ---- 8. TELEGRAPHED ENEMY SPECIALS ----
  for (let i = r.teles.length - 1; i >= 0; i--) {
    const tl = r.teles[i];
    tl.t += dt;
    if (tl.k === 'snipe' && tl.target?.alive && tl.t < tl.dur * 0.72) { tl.x = tl.target.x; tl.y = tl.target.y; }
    if (tl.t >= tl.dur) {
      if (tl.src?.alive) {
        if (tl.k === 'artillery' || tl.k === 'bossbeam') {
          addFx(r, { k: 'boom', x: tl.x, y: tl.y || 0, z: -18, r: tl.r, col: tl.col, dur: 0.45 });
          addDecal(r, tl.x, tl.y || 0, tl.r * 0.35);
          if (tl.k === 'bossbeam') addFx(r, { k: 'beam', x0: tl.x, y0: tl.y || 0, z0: -260, x1: tl.x, y1: tl.y || 0, z1: 6, col: '#ff3b5c', w: 28, dur: 0.35 });
          r.shake = Math.max(r.shake, tl.k === 'bossbeam' ? 9 : 6);
          pushEv(r, 'boom', { big: tl.k === 'bossbeam' });
          for (const a of [...r.allies, ...r.drones]) {
            if (!a.alive || a.inBase || Math.abs(a.x - tl.x) > tl.r || Math.abs(a.y - (tl.y || 0)) > 52) continue;
            dealDamage(r, tl.src, a, tl.dmg, { sure: true, col: '#ff4d6a', knock: -160 });
          }
        } else if (tl.k === 'snipe') {
          addFx(r, { k: 'beam', x0: tl.src.x - 18, y0: tl.src.y, z0: -30, x1: tl.x, y1: tl.y || 0, z1: -28, col: '#ff3b5c', w: 6, dur: 0.25 });
          pushEv(r, 'rail');
          for (const a of [...r.allies, ...r.drones]) {
            if (!a.alive || a.inBase || Math.abs(a.x - tl.x) > 46 || Math.abs(a.y - (tl.y || 0)) > 36) continue;
            dealDamage(r, tl.src, a, tl.dmg, { sure: true, crit: true, col: '#ff3b5c' });
            break;
          }
        } else if (tl.k === 'charge') {
          tl.src.x = Math.max(ALLY_BASE_X + 80, tl.src.x - 80);
          addFx(r, { k: 'shock', x: tl.src.x - 30, y: tl.src.y, z: -24, r: tl.r, col: tl.col, dur: 0.4 });
          pushEv(r, 'blast');
          for (const a of [...r.allies, ...r.drones]) {
            if (!a.alive || a.inBase || a.air || Math.abs(a.x - tl.x) > tl.r || Math.abs(a.y - tl.src.y) > 48) continue;
            dealDamage(r, tl.src, a, tl.dmg, { sure: true, knock: -240, stun: 0.65, col: '#ff8a3a' });
          }
        }
      }
      r.teles.splice(i, 1);
    }
  }

  // ---- 9. BALLISTIC PROJECTILES (WITH HEADSHOT & PARRY REFLECTION!) ----
  for (let i = r.proj.length - 1; i >= 0; i--) {
    const p = r.proj[i];
    p.life -= dt;
    p.px = p.x; p.py = p.y; p.pz = p.z;
    if (p.grav) p.vz += p.grav * dt;
    p.x += p.vx * dt;
    p.y = clamp(p.y + (p.vy || 0) * dt, GROUND_Y_MIN - 10, GROUND_Y_MAX + 10);
    p.z += p.vz * dt;
    if ((p.kind === 'rocket' || p.kind === 'missile' || p.kind === 'mortar') && R() < dt * 26) {
      spawnSmoke(r, p.x, p.y, p.z, '#c8d4e0', 3, 0.42);
    }

    if (p.drop) { if (p.z < -4) continue; r.shake = Math.max(r.shake, p.area > 100 ? 9 : 4); explodeProj(r, p); r.proj.splice(i, 1); if (r.mode === 'campaign' && p.x > FOE_BASE_X - p.area - 40) hitBase(r, 'foe', p.dmg, p.src); continue; } // a spell bomb falls all the way down
    if (p.life <= 0 || p.x < 20 || p.x > WORLD_W - 20 || p.z > 10) {
      if (p.area > 0 && p.z >= -8) explodeProj(r, p);
      else if (p.z > 8) addFx(r, { k: 'sparks', x: p.x, y: p.y, z: 0, col: '#9aa8b8', n: 3, dur: 0.18 });
      r.proj.splice(i, 1);
      continue;
    }

    const targets = p.side === 'ally' ? [...r.foes, ...r.foeDrones] : [...r.allies, ...r.drones];
    let hit = false;
    for (const t of targets) {
      if (!t.alive || t.inBase) continue;
      const sc = t.scale || 1;
      const airOff = t.air ? 50 : 0;
      const headTop = -56 * sc - airOff;
      const headBot = -30 * sc - airOff;
      const bodyBot = 6 - airOff;
      if (Math.abs(p.x - t.x) < 28 * sc && Math.abs(p.y - t.y) < 38 && p.z >= headTop - 6 && p.z <= bodyBot) {
        // Timed Melee PARRY reflects enemy projectiles right back!
        if (p.side === 'foe' && t.side === 'ally' && t.blocking && (t.parryWin || 0) > 0) {
          p.side = 'ally'; p.src = t; p.vx = -p.vx * 1.35; p.vz = -Math.abs(p.vz) * 0.4; p.dmg *= 1.8; p.col = '#ffd652';
          t.parryWin = 0; t.ult = Math.min(t.ultMax, t.ult + 22);
          r.stats.parries++;
          r.hitStop = Math.max(r.hitStop, 0.06);
          pushEv(r, 'parry');
          addFx(r, { k: 'text', x: t.x, y: t.y, z: -62, text: 'PARRY REFLECT!', col: '#ffd652', big: true, dur: 0.9 });
          hit = false;
          break;
        }
        const isHeadshot = p.manual && p.side === 'ally' && p.z <= headBot;
        if (p.area > 0) explodeProj(r, p, isHeadshot ? t : null);
        else {
          dealDamage(r, p.src, t, p.dmg * (isHeadshot ? 1.55 : 1), {
            dmgType: p.dmgType, manual: p.manual, charged: p.charged, isUlt: p.isUlt,
            headshot: isHeadshot, col: p.col,
          });
          if (p.voltaic) {
            const nxt = nearestFoe(r, t.x + 30, 150, true);
            if (nxt && nxt !== t) {
              addFx(r, { k: 'bolt', x0: t.x, y0: t.y, z0: p.z, x1: nxt.x, y1: nxt.y, z1: -28, col: '#45e3ff', w: 3, dur: 0.22 });
              dealDamage(r, p.src, nxt, p.dmg * 0.5, { dmgType: 'eng', sure: true, col: '#45e3ff' });
            }
          }
        }
        hit = true;
        break;
      }
    }
    if (hit) { r.proj.splice(i, 1); continue; }

    if (p.side === 'ally' && r.mode === 'campaign' && p.x >= FOE_BASE_X - 55) {
      hitBase(r, 'foe', p.dmg, p.src);
      addFx(r, { k: 'boom', x: p.x, y: p.y, z: p.z, r: p.area ? 45 : 22, col: p.col, dur: 0.28 });
      r.proj.splice(i, 1);
    } else if (p.side === 'foe' && p.x <= ALLY_BASE_X + 58) {
      hitBase(r, 'ally', p.dmg, p.src);
      addFx(r, { k: 'boom', x: p.x, y: p.y, z: p.z, r: 24, col: '#ff5a3a', dur: 0.28 });
      r.proj.splice(i, 1);
    }
  }

  // ---- 10. CORE HAZARDS, DEBRIS & DECALS ----
  for (const q of r.spells) q.cd = Math.max(0, q.cd - dt * (r.jams?.length ? 0.5 : 1));
  r.orbitT = Math.max(0, r.orbitT - dt);
  for (let i = r.drops.length - 1; i >= 0; i--) {
    const d = r.drops[i];
    if ((d.t -= dt) > 0) continue;
    r.drops.splice(i, 1);
    r.proj.push({ side: 'ally', src: d.src, kind: d.kind, x: d.x - 60, y: d.y, z: d.z, vx: 100, vy: 0, vz: -d.z / 0.6, grav: 0, dmg: d.dmg, dmgType: 'ldk', col: d.col, area: d.area, life: 2, isUlt: true, drop: true });
  }
  for (let i = r.hazards.length - 1; i >= 0; i--) {
    const h = r.hazards[i];
    h.t += dt; h.tickT += dt; h.x += (h.vx || 0) * dt;
    if (h.k === 'frost' && h.t >= h.dur) { r.hazards.splice(i, 1); continue; }
    if (h.k === 'blackhole') {
      for (const f of r.foes) {
        if (!f.alive || f.kbImmune) continue;
        const dx = h.x - f.x;
        if (Math.abs(dx) < h.r) f.x += Math.sign(dx) * Math.min(Math.abs(dx), 140 * dt);
      }
      if (h.tickT >= 0.35) {
        h.tickT = 0;
        for (const f of r.foes) if (f.alive && Math.abs(f.x - h.x) < h.r * 0.8) dealDamage(r, h.src, f, h.dps * 0.35, { dmgType: 'eng', isUlt: true, sure: true, col: '#c27dff' });
      }
      if (h.t >= h.dur) {
        addFx(r, { k: 'boom', x: h.x, y: 0, z: h.z, r: 140, col: '#c27dff', dur: 0.55 });
        r.shake = Math.max(r.shake, 10); r.hitStop = Math.max(r.hitStop, 0.06);
        pushEv(r, 'boom', { big: true });
        for (const f of r.foes) if (f.alive && Math.abs(f.x - h.x) < h.r * 0.9) dealDamage(r, h.src, f, h.blastDmg, { dmgType: 'eng', crit: true, isUlt: true, sure: true, col: '#e6bdff' });
        r.hazards.splice(i, 1);
      }
    } else if (h.k === 'nova') {
      if (h.tickT >= 0.25) {
        h.tickT = 0;
        for (const f of r.foes) if (f.alive && Math.abs(f.x - h.x) < h.r) dealDamage(r, h.src, f, h.dps * 0.25, { dmgType: 'ldk', isUlt: true, sure: true, col: '#ff8a3a' });
        if (r.mode === 'campaign' && Math.abs(FOE_BASE_X - h.x) < h.r + 55) hitBase(r, 'foe', h.dps * 0.25, h.src);
      }
      if (h.t >= h.dur) r.hazards.splice(i, 1);
    }
  }

  for (let i = r.debris.length - 1; i >= 0; i--) {
    const db = r.debris[i];
    db.t += dt;
    if (db.t >= db.dur) { r.debris.splice(i, 1); continue; }
    db.vz += 540 * dt;
    db.x += db.vx * dt; db.y += db.vy * dt; db.z += db.vz * dt;
    if (db.z > 0) { db.z = 0; db.vz = -db.vz * 0.35; db.vx *= 0.65; db.vy *= 0.65; }
  }
  for (let i = r.smoke.length - 1; i >= 0; i--) {
    const sm = r.smoke[i];
    sm.t += dt;
    if (sm.t >= sm.dur) { r.smoke.splice(i, 1); continue; }
    sm.x += sm.vx * dt; sm.z += sm.vz * dt;
  }
  for (let i = r.decals.length - 1; i >= 0; i--) {
    r.decals[i].t += dt;
    if (r.decals[i].t >= r.decals[i].dur) r.decals.splice(i, 1);
  }
  for (let i = r.fx.length - 1; i >= 0; i--) {
    r.fx[i].t += dt;
    if (r.fx[i].t >= (r.fx[i].dur || 0.4)) r.fx.splice(i, 1);
  }

  if (r.foes.length > 48) r.foes = r.foes.filter((f) => f.alive);
  if (r.allies.length > 48) r.allies = r.allies.filter((a) => a.alive);
  if (r.drones.length > 16) r.drones = r.drones.filter((d) => d.alive);
  if (r.foeDrones.length > 12) r.foeDrones = r.foeDrones.filter((d) => d.alive);

  if (r.auto && !r.ctrlId) runAutoCommander(r);

  if (r.mode === 'campaign') {
    if (r.foeBase.hp <= 0) {
      r.over = true; r.win = true;
      addFx(r, { k: 'boom', x: FOE_BASE_X, y: 0, z: -55, r: 160, col: '#ffd652', dur: 0.75 });
      spawnDebris(r, FOE_BASE_X, 0, -55, '#ff5e78', 22);
      pushEv(r, 'boom', { big: true });
    } else if (r.allyBase.hp <= 0 || r.t >= r.tLimit) { r.over = true; r.win = false; }
  } else if (r.mode === 'infinite') {
    if (r.allyBase.hp <= 0) { r.over = true; r.win = false; }
  } else if (r.mode === 'boss') {
    if (r.t >= r.tLimit || r.allyBase.hp <= 0 || r.foeBase.hp <= 0) {
      r.over = true; r.win = r.foeBase.hp <= 0;
    }
  }
}

function explodeProj(r, p, headshotTarget = null) {
  addFx(r, { k: 'boom', x: p.x, y: p.y, z: p.z, r: p.area, col: p.col, dur: 0.34 });
  addDecal(r, p.x, p.y, p.area * 0.28);
  pushEv(r, 'blast');
  const areaBonus = p.side === 'ally' && r.syn.area > 0 ? (1 + r.syn.area) : 1;
  const targets = p.side === 'ally' ? [...r.foes, ...r.foeDrones] : [...r.allies, ...r.drones];
  for (const t of targets) {
    if (!t.alive || t.inBase) continue;
    if (Math.abs(t.x - p.x) <= p.area && Math.abs(t.y - p.y) <= 56) {
      const hs = t === headshotTarget;
      dealDamage(r, p.src, t, p.dmg * areaBonus * (hs ? 1.5 : 1), { dmgType: p.dmgType, manual: p.manual, charged: p.charged, isUlt: p.isUlt, headshot: hs, col: p.col });
    }
  }
}

function runAutoCommander(r) {
  const liveDrones = r.drones.filter((d) => d.alive).length + r.droneQ;
  const liveAllies = r.allies.filter((a) => a.alive).length;
  if (liveDrones < 4 && canQueueDrone(r).ok && (liveAllies > 0 || liveDrones < 3)) queueDrone(r);
  // With a machine out, save up for the dearest one still missing. Cheaper ones used to eat all the scrap, so a GOD never came out.
  let saving = false;
  if (liveAllies >= 1) {
    const top = r.deck.reduce((a, sl, i) => (sl.p.cost > (r.deck[a]?.p.cost || 0) && (sl.maxActive === 0 || activeOfSlot(r, i) + sl.q < sl.maxActive) ? i : a), -1);
    const can = canQueueSlot(r, top);
    if (can.ok) queueBlueprint(r, top);
    else if (r.deck[top]?.p.isUnique && !activeOfSlot(r, top) && r.scrap < r.deck[top].p.cost && r.pop + r.deck[top].p.pop <= r.popMax) saving = true;
  }
  if (!saving) {
    if (liveDrones >= 3 && r.tech.mine < 3 && canUpgradeTech(r, 'mine').ok && liveAllies >= 1) buyTechUpgrade(r, 'mine');
    if (liveAllies >= 3 && canUpgradeTech(r, 'arms').ok) buyTechUpgrade(r, 'arms');
    else if (liveAllies >= 4 && canUpgradeTech(r, 'armor').ok) buyTechUpgrade(r, 'armor');
    if (r.pop >= r.popMax - 2 && canUpgradeTech(r, 'base').ok) buyTechUpgrade(r, 'base');
    for (let i = r.deck.length - 1; i >= 0; i--) {
      if (canQueueSlot(r, i).ok) { queueBlueprint(r, i); break; }
    }
  }
  const nearBase = r.foes.some((f) => f.alive && f.x < ALLY_BASE_X + 500);
  if (nearBase && liveAllies === 0) setStance(r, 'garrison');
  else if (liveAllies >= 3 || r.mode === 'boss') setStance(r, 'attack');
  else setStance(r, 'defend');
}
