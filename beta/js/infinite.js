// MODE INFINITE, enemy power per wave. The curve in rules.js (+10% every wave) let a squad of 500 power reach wave 56 and one of
// 7,000 only 90: all scores close together. This one climbs fast up to wave 25 and gently after that, so power counts for more.
// Measured with contoh/tes/inf-kurva.mjs.
import { INF, infPower, infWave } from './rules.js?v=95';
const STEEP = 1.22, TURN = 25, GENTLE = 1.07;
const power = (n) => INF.base * STEEP ** (Math.min(n, TURN) - 1) * GENTLE ** Math.max(0, n - TURN);
export function infFoes(n) {
  const w = infWave(n);
  return { ...w, enemy: Math.round(w.enemy / infPower(n) * power(n)) };
}
