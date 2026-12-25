// Balance of the game itself: rarity odds, and what a machine's TIER (grade) and level are worth.
// TURNAMEN runs in its own page on data.js / rules.js / combat.js, the same files its server uses, and never loads this one.
import { TIERS, TIER, WHEELS, poolOf, summarize as baseSummary, lvMult } from './data.js?v=10';
import { LUCKY } from './rules.js?v=94';
import { combatStats as baseStats, rtsProfile as baseProfile } from './combat.js?v=94';

// ---- odds of the RAKIT wheel (%): written over the ones in data.js, so every wheel, chance and table shows them
const ODDS = { UNBOUND: 0.2, UNREAL: 0.8, MITOS: 2, LEGENDA: 5.5, EPIK: 12, LANGKA: 27.5, BIASA: 52 };
const LUCKY_ODDS = { UNBOUND: 1.2, UNREAL: 3.3, MITOS: 7, LEGENDA: 13.5, EPIK: 22, LANGKA: 28, BIASA: 25 };
{
  const k = Object.fromEntries(TIERS.filter((t) => t.pct).map((t) => [t.key, ODDS[t.key] / t.pct])), done = new Set();
  for (const w of WHEELS) for (const cls of w.pools ? Object.keys(w.pools) : ['MECHA']) for (const it of poolOf(w, cls)) if (k[it.tier] && it.w != null && !done.has(it)) { it.w *= k[it.tier]; done.add(it); }
  for (const t of TIERS) if (k[t.key]) { t.pct = ODDS[t.key]; TIER[t.key].pct = t.pct; TIER[t.key].weight = t.pct / TIER[t.key].count; }
  Object.assign(LUCKY.pct, LUCKY_ODDS);
}

// ---- tier and level. x: HP and damage of the tier itself. up: what every level adds; a high tier gains more, so a low tier with
// a high level no longer passes a good machine that just started (it used to be 5% a level for everybody).
export const GRADE_X = { //  x, up
  F: [0.9, 0.032], E: [0.92, 0.034], D: [0.94, 0.036], C: [0.97, 0.039], B: [1, 0.042], A: [1.05, 0.046], S: [1.1, 0.05], SS: [1.15, 0.053],
  SSS: [1.22, 0.056], 'SSS+': [1.29, 0.059], EX: [1.37, 0.062], 'EX+': [1.46, 0.066], GOD: [1.55, 0.07], EVENT: [1.48, 0.066],
};
export const gradeK = (grade, lv = 1) => { const [x, up] = GRADE_X[grade] || GRADE_X.B; return (x * (1 + up * (lv - 1))) / lvMult(lv); };
export function summarize(...a) { const s = baseSummary(...a); s.power = Math.round(s.power * gradeK(s.grade, s.lv)); return s; }
const tuned = (cs) => { const k = gradeK(cs.s.grade, cs.s.lv); cs.hpMax = Math.round(cs.hpMax * k); cs.atk *= k; cs.s.power = Math.round(cs.s.power * k); return cs; };
export const combatStats = (...a) => tuned(baseStats(...a));
export const rtsProfile = (u) => { const p = baseProfile(u); tuned(p.cs); p.power = p.cs.s.power; return p; };
