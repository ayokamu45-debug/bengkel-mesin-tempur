// What a TIER (grade) and a level add to a machine. On its own, so the tournament server can count the same POWER for borders; its fights do not use it.
import { lvMult } from './data.js?v=11';
// ---- tier and level. x: HP and damage of the tier itself. up: what every level adds; a high tier gains more, so a low tier with
// a high level no longer passes a good machine that just started (it used to be 5% a level for everybody).
export const GRADE_X = { //  x, up
  F: [0.9, 0.032], E: [0.92, 0.034], D: [0.94, 0.036], C: [0.97, 0.039], B: [1, 0.042], A: [1.05, 0.046], S: [1.1, 0.05], SS: [1.15, 0.053],
  SSS: [1.22, 0.056], 'SSS+': [1.29, 0.059], EX: [1.37, 0.062], 'EX+': [1.46, 0.066], GOD: [1.55, 0.07], SOVEREIGN: [1.66, 0.074], EVENT: [1.48, 0.066],
};
export const gradeK = (grade, lv = 1) => { const [x, up] = GRADE_X[grade] || GRADE_X.B; return (x * (1 + up * (lv - 1))) / lvMult(lv); };
// on small badges the longest grade is cut short
export const gradeTag = (g) => (g === 'SOVEREIGN' ? 'SOV' : g);
