// CELESTIAL: five accessories that only EXPEDITION gives. They live outside data.js on purpose: the tournament server has its own copy of
// data.js and would refuse a machine that wears something it does not know, so arenaTeam() in app.js leaves them out.
import { ACC, ACC_FX, ITEM, TIER } from './data.js?v=10';
import { SCRAP } from './rules.js?v=94';

const KEY = 'CELESTIAL';
TIER[KEY] = { ...TIER.UNBOUND, key: KEY, label: KEY, pct: 0, count: 0, weight: 0, fill: '#3a2606', ink: '#fff3c4', color: '#ffd977' };
SCRAP[KEY] = 2000;
// slot, short name, name, picture, effect, stats
const ROWS = [
  ['aks1', 'STARCROWN', 'Mahkota Bintang', 'xcrown', 'atk', [30, 6, 4, 6]],
  ['aks2', 'DAWN WINGS', 'Sayap Fajar', 'xwings', 'dodge', [6, 6, 28, 6]],
  ['aks3', 'SUN SHIELD', 'Perisai Surya', 'xsun', 'hp', [4, 32, 4, 6]],
  ['aks4', 'TOWER EYE', 'Mata Menara', 'xeye', 'boss', [14, 3, 3, 3]],
  ['aks6', 'TIME SAND', 'Pasir Waktu', 'xsand', 'aspd', [5, 3, 9, 6]],
];
export const RELIK = ROWS.map(([slot, short, name, kind, fx, [tembak, baja, lincah, energi]]) => {
  const F = ACC_FX[fx];
  return (ITEM[`${slot}-x`] = ACC[`${slot}-x`] = { id: `${slot}-x`, slot, acc: true, short, name, tier: KEY, kind, fx, pct: Math.round((F.base + F.step * TIER[KEY].rank) * 1.2), opk: slot === 'aks4' || slot === 'aks6' ? 0 : 0.5, stats: { tembak, baja, lincah, energi } });
});
export const isRelik = (id) => ITEM[id]?.tier === KEY;
