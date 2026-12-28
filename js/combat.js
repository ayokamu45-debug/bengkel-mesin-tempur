// Battle numbers of a saved machine (HP, attack, speed, skills...) plus the enemy power tuning.
// The lane battle (front.js) runs on these; the card screens show them too.
import { summarize, setPowerHook, lvMult, TIER } from './data.js?v=11';
import { skillOf, pilotPassive, LEG_MOVE, roleOf, ARMS, RAM, isShield, CLASS_RT } from './rules.js?v=95';

export const TUNE = { hp: 7.8, atk: 0.0655, ally: 1.3 };
export const OD_MAX = 100;
// enemy hp / attack mix per mission type
export const MIX = {
  SERBU: { hp: 1, atk: 1 },
  BERTAHAN: { hp: 1.1, atk: 1 },
  INTAI: { hp: 1, atk: 1.05, share: 0.4 },
  SABOTASE: { hp: 1, atk: 1.15, share: 0.4 },
};

// Battle numbers derived purely from a build summary (no summarize() call, safe for powerHook).
function combatFromSummary(s) {
  const fx = s.fx;
  const m = lvMult(s.lv || 1);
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
    dodge: Math.min(0.4, 0.02 + s.stats.lincah * 0.0035 + (pp('dodge') + (kelas === 'HOVERCRAFT' || kelas === 'SUBMARINE' ? tr : 0)) / 100 + fx.dodge),
    crit: 0.08 + pp('crit') / 100 + fx.crit,
    regen: pp('regen') / 100 / 3 + fx.regen / 5, // pilot: % per 3 seconds, accessory: % per 5 seconds
    cdmg: fx.cdmg, bossX: fx.boss, armor: Math.min(0.4, fx.armor), steal: fx.steal, cheap: Math.min(0.3, fx.cost),
    meleeX: kelas === 'MECHA' ? 1 + tr / 100 : 1,
    stunK: kelas === 'LANDSHIP' ? 0.5 : 1,
    launch: kelas === 'CARRIER' ? tr : 0,
    shield, basic, skills,
  };
}

// v2.16 combat-calibrated POWER: geometric mean of effective HP and effective DPS in Garis Depan,
// normalized by POWER_K so median normal gacha units stay ~1x old POWER (keeps m.enemy benchmarks).
export const POWER_K = 1.33;
export function combatPower(cs) {
  if (!cs.s.base || cs.hpMax <= 0 || cs.atk <= 0) return 0;
  const W = ARMS[cs.basic.armKind] || cs.basic;
  const crit = cs.crit + (W?.crit || 0) + (cs.role === 'MARKSMAN' ? 0.08 : 0);
  const dodgeEff = 1 / (1 - Math.min(0.4, cs.dodge) * 0.88);
  const regenEff = 1 + (cs.regen || 0) * 20;
  const roleDef = (cs.role === 'TANKER' ? 1 / 0.85 : 1) / (1 - cs.armor) * (1 + cs.steal * 2);
  const armSh = cs.shield ? 1 + cs.shield.k * (cs.shield.fast ? 0.8 : 0.55) : 1;
  let defSk = 0, skDps = 0, buffBoost = 0;
  for (const sk of cs.skills.slice(0, 2)) {
    const cd = Math.max(1.5, (7 * (sk.cd || 1)) / cs.en);
    if (sk.heal) defSk += (sk.heal || 0.3) * 0.9 / cd;
    else if (sk.barrier || sk.guard) defSk += ((sk.barrier || 0.3) + (sk.guard ? 0.35 : 0)) * 0.8 / cd;
    else if (sk.jam) defSk += 0.25 * 0.8 / cd;
    else if (sk.buff) buffBoost += ((sk.buff || 0.35) * 4) / cd;
    else {
      const mult = (sk.mult || 1.4) * 3;
      const areaK = sk.target === 'all' ? 2.5 : (sk.target === 'rand' || (sk.hits || 0) > 1) ? 1.4 : sk.chain ? 2.2 : (sk.pierce || sk.line || sk.melee) ? 1.35 : sk.channel ? 1.5 : 1.15;
      skDps += (mult * areaK) / cd;
    }
  }
  const ehp = cs.hpMax * dodgeEff * regenEff * roleDef * armSh * (1 + defSk * 18);
  const hasArm = !!(cs.s.by.kanan || cs.s.by.kiri);
  const bm = hasArm ? (cs.basic.mult || 0.8) : 0.72;
  const wSplash = hasArm ? (W?.area ? 1.48 : W?.chain ? 2.02 : (W?.line || cs.basic.armKind === 'rail') ? 1.56 : 1) : 1;
  const meleeK = W?.melee && cs.meleeX > 1 ? cs.meleeX : 1;
  const droneDps = cs.launch ? (CLASS_RT.CARRIER.drone || 0.18) * 1.45 : 0;
  const basicDps = cs.aspd * bm * (1 + (0.8 + cs.cdmg) * crit) * wSplash * meleeK;
  const dps = cs.atk * (basicDps + skDps * 0.85 + droneDps) * (1 + buffBoost) * (1 + cs.bossX * 0.25);
  return Math.round(Math.sqrt(ehp * dps) * POWER_K);
}

setPowerHook((s) => combatPower(combatFromSummary(s)));

// Battle numbers from a saved unit. Exported so the card screen can show HP/ATK/role/class.
export function combatStats(u, missionType = null) {
  const s = summarize(u.picks, u.name, u.lv, u.acc, u);
  return combatFromSummary(s);
}

// ---- v5.2 HYBRID LEADER RTS PROFILE (Scrap curve, Pop Cap, Unique EX+/GOD, 4-Slot Modular Skills) ----
const RTS_GRADE_IDX = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD', 'EVENT', 'SOVEREIGN'];
// [scrapCost, cooldownSec, popCost, maxActive (0 = POP-limited only, N = max N alive per slot), bodyScale, isUnique]
// v8.2: every non-unique grade costs 1 POP, so a higher grade is always worth more per POP
// (the old 2-5 POP for S..EX made an A squad stronger than an S/SSS one). Scrap is the limiter
// and gets slightly MORE efficient per grade; cooldowns stay short enough that scrap is spent.
const RTS_CURVE = [
  [75,  4.8, 1, 0, 0.90, false], // F
  [85,  5.2, 1, 0, 0.92, false], // E
  [95,  5.6, 1, 0, 0.95, false], // D
  [110, 6.2, 1, 0, 0.98, false], // C
  [130, 7.0, 1, 0, 1.00, false], // B
  [155, 8.0, 1, 0, 1.04, false], // A
  [190, 9.0, 1, 5, 1.12, false], // S    ELITE   maks 5 aktif
  [240, 10.0, 1, 5, 1.18, false], // SS   ELITE   maks 5 aktif
  [315, 11.5, 1, 3, 1.24, false], // SSS  JAGOAN  maks 3 aktif
  [420, 13.0, 1, 5, 1.30, false], // SSS+ JAGOAN  maks 5 aktif
  [550, 14.5, 1, 3, 1.40, true],  // EX   RAKSASA maks 3 aktif
  [650, 18.0, 2, 3, 1.48, true],  // EX+  RAKSASA maks 3 aktif
  [720, 20.0, 2, 3, 1.55, true],  // GOD  RAKSASA maks 3 aktif
  [680, 19.0, 2, 3, 1.52, true],  // EVENT mesin fragmen, maks 3 aktif
];

function coreUltOf(reaktor, grade) {
  const sh = String(reaktor?.short || '').toUpperCase();
  const rk = TIER[reaktor?.tier]?.rank ?? 1;
  if (/SINGULAR|ANTIMAT/.test(sh)) {
    return { key: 'blackhole', name: 'BLACK HOLE', col: '#c27dff', desc: 'Tarik musuh ke lubang hitam & ledakkan area', cd: 16 - Math.min(4, rk * 0.4), pow: 3.6 };
  }
  if (/ARC|ION|CAPACIT|QUASAR|TURBINE|DYNAMO/.test(sh)) {
    return { key: 'voltaic', name: 'VOLTAIC STORM', col: '#45e3ff', desc: 'Badai petir berantai 5 musuh + stun + efek petir manual', cd: 14 - Math.min(3, rk * 0.3), pow: 3.0 };
  }
  if (/STARHEART|HELIOS|FUSION|TOKAMAK|NITRO|STOVE/.test(sh)) {
    return { key: 'nova', name: 'SOLAR NOVA', col: '#ff7b29', desc: 'Sinar orbital plasma raksasa membakar garis depan', cd: 15 - Math.min(3.5, rk * 0.35), pow: 3.4 };
  }
  if (/CRYO|HYDROGEN|SOLAR/.test(sh)) {
    return { key: 'cryo', name: 'CRYO PULSE', col: '#7cf6ff', desc: 'Gelombang beku area, bekukan & perlambat musuh', cd: 13 - Math.min(3, rk * 0.3), pow: 2.6 };
  }
  return { key: 'overdrive', name: 'OVERDRIVE SALVO', col: '#ffd24a', desc: 'Salvo rudal & buff ATK/ASPD komandan 6 dtk', cd: 12 - Math.min(2.5, rk * 0.25), pow: 2.8 };
}

function chassisPassiveOf(kelas) {
  const map = {
    MECHA:      { key: 'lunge',  name: 'COMBAT STRIDE', desc: 'Dash cepat saat menyerang & +20% melee cleave' },
    LANDSHIP:   { key: 'jugger', name: 'JUGGERNAUT',    desc: 'Kebal knockback & memukul mundur barisan musuh' },
    HOVERCRAFT: { key: 'hover',  name: 'HOVER GLIDE',   desc: 'Melayang gesit (+28% gerak & dodge tinggi)' },
    AIRCRAFT:   { key: 'fly',    name: 'SKY STRIKER',   desc: 'Terbang tinggi, kebal serangan jarak dekat darat' },
    WARSHIP:    { key: 'broad',  name: 'BROADSIDE',     desc: '+22% jarak tembak & lambung baja berat' },
    SUBMARINE:  { key: 'silent', name: 'SILENT RUN',    desc: '+14% jarak tembak & susah kena' },
    CARRIER:    { key: 'hangar', name: 'DRONE BAY',     desc: 'Rutin luncurkan mini-drone tempur otomatis' },
  };
  return map[kelas] || map.MECHA;
}

function moduleAutoOf(modul, kiri) {
  const mk = modul?.kind || '';
  if (mk === 'pack') return { key: 'repair', name: 'AUTO-REPAIR', col: '#5bff9b', cd: 9, desc: 'Pulihkan HP diri & kawan terdekat tiap 9 dtk' };
  if (mk === 'drone') return { key: 'drone', name: 'ESCORT DRONE', col: '#45e3ff', cd: 10, desc: 'Spawn mini-drone penyerang otomatis tiap 10 dtk' };
  if (mk === 'antenna') return { key: 'emp', name: 'EMP JAMMER', col: '#c27dff', cd: 11, desc: 'Pulsa EMP perlambat & lemahkan musuh sekitar' };
  if (mk === 'plate' || kiri) return { key: 'shield', name: 'ENERGY SHIELD', col: '#45e3ff', cd: 10, desc: 'Perisai energi depan otomatis menyerap damage' };
  return { key: 'shield', name: 'PELAT DARURAT', col: '#ffd24a', cd: 11, desc: 'Perisai darurat otomatis' };
}

function manualBonusOf(armKind) {
  const W = ARMS[armKind] || ARMS.cannon;
  if (W?.melee) return { key: 'slam', name: 'HEAVY CLEAVE', desc: 'Tahan TEMBAK = Tebasan berat 2.2x + Knockback + Hit-Stop' };
  if (['rail', 'sniper', 'cannon', 'beam'].includes(armKind)) {
    return { key: 'charge', name: 'CHARGE SHOT', desc: 'Tahan TEMBAK = Tembakan Super 2.3x + Tembus + Hit-Stop' };
  }
  return { key: 'salvo', name: 'RAPID OVERCLOCK', desc: 'Tahan/Tap TEMBAK = Rentetan cepat + Salvo Turret punggung' };
}

export function rtsProfile(u) {
  const cs = combatStats(u);
  const gIdx = Math.max(0, RTS_GRADE_IDX.indexOf(cs.s.grade || 'C'));
  const [cost, cd, pop, maxActive, scale, isUnique] = RTS_CURVE[gIdx] || RTS_CURVE[3];
  const armKind = cs.basic.armKind || 'cannon';
  const W = ARMS[armKind] || ARMS.cannon;
  const isMelee = !!(W?.melee || cs.basic.melee);
  // Side-view pixel world range (expanded 4400px battlefield) & deliberate tactical move speed
  const baseRange = isMelee ? 72 + ((W?.range || 1) - 1) * 32 : 210 + ((W?.range || 2) - 1) * 86;
  const range = Math.round(baseRange * (cs.kelas === 'WARSHIP' ? 1.22 : cs.kelas === 'SUBMARINE' ? 1.14 : 1));
  const moveSpd = Math.round((34 + (cs.move || 1.2) * 19) * (cs.kelas === 'HOVERCRAFT' ? 1.24 : cs.kelas === 'AIRCRAFT' ? 1.26 : cs.kelas === 'LANDSHIP' ? 0.78 : 1));

  return {
    uid: u.id,
    name: cs.s.name,
    grade: cs.s.grade,
    gradeIdx: gIdx,
    kelas: cs.kelas,
    role: cs.role,
    lv: u.lv || 1,
    power: cs.s.power,
    by: cs.s.by,
    cs,
    cost: Math.round(cost * (1 - cs.cheap)),
    cd,
    pop,
    maxActive,
    scale,
    isUnique,
    isAce: isUnique,
    isMelee,
    air: cs.kelas === 'AIRCRAFT',
    range,
    moveSpd,
    armKind,
    // 4-Slot Modular Skill Breakdown
    slots4: {
      chassis: chassisPassiveOf(cs.kelas),
      turret: {
        armKind,
        name: cs.basic.name || 'TEMBAK',
        turretName: cs.s.by.turret?.short || 'TURRET',
        turretKind: cs.s.by.turret?.kind || 'cannon',
        manual: manualBonusOf(armKind),
      },
      core: coreUltOf(cs.s.by.reaktor, cs.s.grade),
      module: moduleAutoOf(cs.s.by.modul, cs.s.by.kiri),
    },
  };
}
