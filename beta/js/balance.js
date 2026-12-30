// Balance of the game itself: rarity odds, and what a machine's TIER (grade) and level are worth.
// TURNAMEN runs in its own page on data.js / rules.js / combat.js, the same files its server uses, and never loads this one.
import './submarine.js?v=1'; // the seventh class: has to be in the wheels before their odds are set
import './parts_pixel.js?v=2'; // the new tiers, grades and MECHA parts
import { TIERS, TIER, WHEELS, poolOf, summarize as baseSummary } from './data.js?v=11';
import { GRADE_X, gradeK } from './grade.js?v=1';
import { LUCKY, MISSIONS, STAR_GOALS } from './rules.js?v=95';
import { combatStats as baseStats, rtsProfile as baseProfile } from './combat.js?v=95';

// ---- odds of the RAKIT wheel (%): written over the ones in data.js, so every wheel, chance and table shows them
const ODDS = { UNBOUND: 0.05, UNREAL: 0.15, OMEGA: 0.55, MITOS: 0.95, LEGENDA: 4.8, EPIK: 12.5, LANGKA: 29, BIASA: 52 }; // a normal build: SS or better 3.4%, SSS or better 0.2%
const LUCKY_ODDS = { UNBOUND: 0.4, UNREAL: 1, OMEGA: 1.6, MITOS: 4, LEGENDA: 8, EPIK: 25, LANGKA: 30, BIASA: 30 };
{
  const k = Object.fromEntries(TIERS.filter((t) => t.pct).map((t) => [t.key, ODDS[t.key] / t.pct])), done = new Set();
  for (const w of WHEELS) for (const cls of w.pools ? Object.keys(w.pools) : ['MECHA']) for (const it of poolOf(w, cls)) if (k[it.tier] && it.w != null && !done.has(it)) { it.w *= k[it.tier]; done.add(it); }
  for (const t of TIERS) if (k[t.key]) { t.pct = ODDS[t.key]; TIER[t.key].pct = t.pct; TIER[t.key].weight = t.pct / TIER[t.key].count; }
  Object.assign(LUCKY.pct, LUCKY_ODDS);
}

// ---- free diamonds, kept low so a player who never pays needs days, not hours, for the first SSS (contoh/tes/progres-gratis.mjs).
// rules.js still holds the old numbers: the tournament server shares that file. OPS HARIAN is in app.js, QUEST and LOGIN in quest.js, EXPEDITION in op/plan.js.
export const DAILY_WIN_DIAMOND = 5, INF_GEM = 1, WHEEL_GEM = 3, KOIN_WEEK = 3; // KOIN_WEEK: SUPER LUCKY paid with coins, so many a week
for (const m of MISSIONS) m.firstDiamond /= 2;
for (const g of STAR_GOALS) g.diamond /= 2;

// ---- tier and level: the numbers are in grade.js
export { GRADE_X, gradeK };
export function summarize(...a) { const s = baseSummary(...a); s.power = Math.round(s.power * gradeK(s.grade, s.lv)); return s; }
const tuned = (cs) => { const k = gradeK(cs.s.grade, cs.s.lv); cs.hpMax = Math.round(cs.hpMax * k); cs.atk *= k; cs.s.power = Math.round(cs.s.power * k); return cs; };
export const combatStats = (...a) => tuned(baseStats(...a));
export const rtsProfile = (u) => { const p = baseProfile(u); tuned(p.cs); p.power = p.cs.s.power; return p; };
