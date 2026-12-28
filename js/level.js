// LEVEL PEMAIN: how long and how much somebody has played, shown next to their name. The total EXP is state.xp; level n starts at 20 * (n - 1)^2.
export const XP = { win: 20, inf: 30, boss: 40, chest: 10, energy: 1, rakit: 10 };
export const lvOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 20));
export const lvAt = (lv) => 20 * (lv - 1) ** 2;
// the colour changes with the level: an old player is seen from far away
const BAND = [[100, '#ffd36b'], [75, '#ff8a5c'], [50, '#c79bff'], [25, '#5cc8ff'], [10, '#7ee08a'], [1, '#a9b6c3']];
export const lvCol = (lv) => BAND.find(([n]) => lv >= n)[1];
export const lvTag = (lv) => (lv > 0 ? `<u class="lv-tag" style="--c:${lvCol(lv)}">LV ${Number(lv)}</u>` : '');
