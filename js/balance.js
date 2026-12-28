// Balance of the game itself: rarity odds, and what a machine's TIER (grade) and level are worth.
// TURNAMEN runs in its own page on data.js / rules.js / combat.js, the same files its server uses, and never loads this one.
import './submarine.js?v=1'; // the seventh class: has to be in the wheels before their odds are set
import './parts_pixel.js?v=2'; // the new tiers, grades and MECHA parts
import { TIERS, TIER, WHEELS, poolOf, summarize as baseSummary } from './data.js?v=11';
import { GRADE_X, gradeK } from './grade.js?v=1';
import { LUCKY } from './rules.js?v=95';
import { combatStats as baseStats, rtsProfile as baseProfile } from './combat.js?v=95';

// ---- odds of the RAKIT wheel (%): written over the ones in data.js, so every wheel, chance and table shows them
const ODDS = { UNBOUND: 0.15, UNREAL: 0.3, OMEGA: 0.55, MITOS: 2, LEGENDA: 6, EPIK: 13, LANGKA: 28, BIASA: 50 };
const LUCKY_ODDS = { UNBOUND: 0.4, UNREAL: 1, OMEGA: 1.6, MITOS: 4, LEGENDA: 8, EPIK: 25, LANGKA: 30, BIASA: 30 };
{
  const k = Object.fromEntries(TIERS.filter((t) => t.pct).map((t) => [t.key, ODDS[t.key] / t.pct])), done = new Set();
  for (const w of WHEELS) for (const cls of w.pools ? Object.keys(w.pools) : ['MECHA']) for (const it of poolOf(w, cls)) if (k[it.tier] && it.w != null && !done.has(it)) { it.w *= k[it.tier]; done.add(it); }
  for (const t of TIERS) if (k[t.key]) { t.pct = ODDS[t.key]; TIER[t.key].pct = t.pct; TIER[t.key].weight = t.pct / TIER[t.key].count; }
  Object.assign(LUCKY.pct, LUCKY_ODDS);
}

// ---- tier and level: the numbers are in grade.js
export { GRADE_X, gradeK };
export function summarize(...a) { const s = baseSummary(...a); s.power = Math.round(s.power * gradeK(s.grade, s.lv)); return s; }
const tuned = (cs) => { const k = gradeK(cs.s.grade, cs.s.lv); cs.hpMax = Math.round(cs.hpMax * k); cs.atk *= k; cs.s.power = Math.round(cs.s.power * k); return cs; };
export const combatStats = (...a) => tuned(baseStats(...a));
export const rtsProfile = (u) => { const p = baseProfile(u); tuned(p.cs); p.power = p.cs.s.power; return p; };
