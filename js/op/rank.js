// OPERASI: tier and level of the enemies. The table is the middle POWER of a machine of that grade at level 1 (measured on 60,000 random builds),
// so an enemy "B LV 12" really fights like a B machine of level 12.
export const TIERS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD'];
export const TIER_COL = ['#8b95a8', '#a3b2bf', '#6fdc7e', '#4fc3ff', '#5a8bff', '#c27dff', '#ffd34a', '#ff9f3a', '#ff6b4a', '#ff4d6a', '#ff5ad0', '#8df6ff', '#fff2b0'];
import { GRADE_X } from '../balance.js?v=1';
const BASE = [80, 114, 150, 200, 276, 362, 494, 665, 997, 1443, 2394, 3783, 6400];
export const rankPower = ({ g, lv }) => { const [x, up] = GRADE_X[TIERS[g]]; return BASE[g] * x * (1 + up * (lv - 1)); };
const LOW = rankPower({ g: 0, lv: 1 }), TOP = rankPower({ g: BASE.length - 1, lv: 50 });
// The level follows the strength alone (1 to 50 over the whole climb), then comes the tier that fits it best. So both only ever go up:
// a new tier no longer starts again at level 1.
export function rankOf(power) {
  const lv = Math.max(1, Math.min(999, Math.round(1 + 49 * Math.log(power / LOW) / Math.log(TOP / LOW)))), off = (g) => Math.abs(Math.log(rankPower({ g, lv }) / power));
  return { g: BASE.reduce((a, _, g) => (off(g) < off(a) ? g : a), 0), lv };
}
export const rankText = (r) => `${TIERS[r.g]} LV ${r.lv}`;
