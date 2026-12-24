// OPERASI: tier and level of the enemies. The table is the middle POWER of a machine of that grade at level 1 (measured on 60,000 random builds),
// so an enemy "B LV 12" really fights like a B machine of level 12.
export const TIERS = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD'];
export const TIER_COL = ['#8b95a8', '#a3b2bf', '#6fdc7e', '#4fc3ff', '#5a8bff', '#c27dff', '#ffd34a', '#ff9f3a', '#ff6b4a', '#ff4d6a', '#ff5ad0', '#8df6ff', '#fff2b0'];
const BASE = [80, 114, 150, 200, 276, 362, 494, 665, 997, 1443, 2394, 3783, 6400];
export const rankPower = ({ g, lv }) => BASE[g] * (1 + 0.045 * (lv - 1));
// highest grade that still leaves the enemy a few levels of its own
export function rankOf(power, up = 0) {
  let g = 0; while (g < BASE.length - 1 && BASE[g + 1] * 1.12 <= power) g++; g = Math.max(0, Math.min(BASE.length - 1, g + up));
  return { g, lv: Math.max(1, Math.min(999, Math.round(1 + (power / BASE[g] - 1) / 0.045))) };
}
export const rankText = (r) => `${TIERS[r.g]} LV ${r.lv}`;
