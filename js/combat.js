// Battle numbers of a saved machine (HP, attack, speed, skills...) plus the enemy power tuning.
// The lane battle (front.js) runs on these; the card screens show them too.
import { summarize, setPowerHook, lvMult, TIER } from './data.js';
import { skillOf, pilotPassive, LEG_MOVE, roleOf, ARMS, RAM, isShield, CLASS_RT } from './rules.js';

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
    dodge: Math.min(0.4, 0.02 + s.stats.lincah * 0.0035 + (pp('dodge') + (kelas === 'HOVERCRAFT' ? tr : 0)) / 100 + fx.dodge),
    crit: 0.08 + pp('crit') / 100 + fx.crit,
    regen: pp('regen') / 100 / 3, // pilot regen is "% per 3 seconds"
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
  const roleDef = cs.role === 'TANKER' ? 1 / 0.85 : 1;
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
  const basicDps = cs.aspd * bm * (1 + 0.8 * crit) * wSplash * meleeK;
  const dps = cs.atk * (basicDps + skDps * 0.85 + droneDps) * (1 + buffBoost);
  return Math.round(Math.sqrt(ehp * dps) * POWER_K);
}

setPowerHook((s) => combatPower(combatFromSummary(s)));

// Battle numbers from a saved unit. Exported so the card screen can show HP/ATK/role/class.
export function combatStats(u, missionType = null) {
  const s = summarize(u.picks, u.name, u.lv, u.acc, u);
  return combatFromSummary(s);
}
