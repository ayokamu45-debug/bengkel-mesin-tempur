// OPERASI: turns a mission, a wave or a raid into rooms and enemies. Reads the campaign list, changes nothing in it.
import { CH_FOES, MISSIONS } from '../rules.js?v=94';
import { FOE } from './sim.js?v=3';
import { rankOf } from './rank.js?v=3';
// `enemy` in the campaign is the strength of a whole squad; this is how many machines the player is expected to own by then
const crew = (i) => (i < 2 ? 1 : i < 5 ? 2 : i < 8 ? 3 : i < 11 ? 4 : 5);
export const foePower = (m) => m.enemy / crew(m.i) * TUNE.foe;
export const foeRank = (m) => rankOf(foePower(m));
export const TUNE = { foe: 0.8, inf: 0.42 };
const rand = Math.random, pick = (a) => a[Math.floor(rand() * a.length)];
const FLY = ['drone', 'trooper', 'hover'];
function wave(pool, budget, lead = []) { const L = [...lead]; let left = budget; for (let n = 0; n < 30 && left > 0.9 && L.length < 7; n++) { const k = pick(pool); if (FOE[k].cost <= left + 0.3) { L.push(k); left -= FOE[k].cost; } } return L.length ? L : ['trooper']; }
export const STAR_TIME = 240;
export function missionRun(m) {
  const own = m.foes.filter((k) => FOE[k].cost), pool = [...own, ...own, ...(m.i ? CH_FOES[m.ch] || [] : []), 'drone', 'trooper'], b = m.i === 0 ? 2.4 : 3.2 + Math.min(2.6, m.ch * 0.3) + (m.kind === 'elite' ? 0.8 : 0), w = (k = 1, lead) => wave(pool, b * k, lead), boss = m.kind === 'boss';
  const plan = [{ kind: 'lawan', waves: m.i === 0 ? [w()] : [w(0.8), w()] }]; if (m.i) plan.push({ kind: 'teka' }); plan.push({ kind: 'lawan', waves: m.i ? [w(), w(1.15)] : [w(1.2)] }); if (m.kind !== 'normal') plan.push({ kind: 'bengkel' });
  if (m.kind === 'elite') plan.push({ kind: 'lawan', waves: [w(), w(1.2)] });
  const goal = { SERBU: { kind: 'jantung', goal: 'boss', waves: [[boss ? 'boss' : 'mini', ...(boss ? [] : w(0.4))]] }, BERTAHAN: { kind: 'lawan', goal: 'tahan', t: m.i === 0 ? 25 : 40, waves: [w()] }, INTAI: { kind: 'jantung', goal: 'cmdr', waves: [w(0.7), w(0.6, ['cmdr'])] }, SABOTASE: { kind: 'jantung', goal: 'gen', t: 45, waves: [w(0.8, ['gen'])] } }[m.type];
  plan.push(goal); if (boss && m.type !== 'SERBU') plan.push({ kind: 'jantung', goal: 'boss', waves: [['boss']] }); plan.at(-1).end = true;
  return { mode: 'misi', biome: m.biome, power: foePower(m), plan, set: m.ch - 1, more: [w(0.45), w(0.45), w(0.6)], minion: own.filter((k) => FOE[k].cost < 1.7).concat(FLY) };
}
const INF_POOL = ['drone', 'trooper', 'hover', 'sniper', 'jet', 'brute', 'heli', 'arty', 'tank', 'gunboat', 'frigate'], LANDS = ['neon', 'concrete', 'desert', 'jungle', 'snow', 'ash', 'toxic', 'ruins', 'orbit'];
export function infiniteRun(infPower, seed = Math.floor(rand() * 9)) {
  return { mode: 'inf', biome: LANDS[seed], power: infPower(1) * TUNE.inf, set: seed, minion: FLY, next: (n) => {
    const pool = INF_POOL.slice(0, Math.min(INF_POOL.length, 4 + Math.floor(n / 3))), lead = n % 10 === 0 ? ['boss'] : n % 5 === 0 ? ['mini'] : [];
    return { power: infPower(n) * TUNE.inf, t: lead.length ? 120 : 75, biome: LANDS[(seed + Math.floor((n - 1) / 5)) % LANDS.length], foes: lead.length ? [...lead, ...wave(pool, 1.6).slice(0, 2)] : wave(pool, Math.min(8, 3 + n * 0.25)).slice(0, 6) };
  } };
}
// one boss that fills the clock. power = one enemy; hp / left / scale: the numbers the screen shows
export const raidRun = ({ power, hp, left = 0, scale, time, ev = null, foes, biome, set }) => ({ mode: 'raid', biome, power, set, minion: FLY, raid: { hp, left, scale, time, ev, foes } });
// EXPEDITION: one machine, one payment, floor after floor until it falls. Floors 1-50 follow the campaign's strength curve, after that 4.5% stronger each floor.
// step: every so many floors is a checkpoint, heal: HP back between two floors, again: pay of a floor that was cleared before
export const EXPO = { unlock: 3, cost: 10, step: 25, heal: 0.35, again: 0.15 };
export const startsOf = (best) => Array.from({ length: Math.floor(best / EXPO.step) + 1 }, (_, i) => i * EXPO.step + 1);
export function floorOf(f) {
  const base = MISSIONS[(f - 1) % MISSIONS.length], last = MISSIONS.length, deep = Math.max(0, f - last), pay = deep ? MISSIONS[last - 5 + ((f - 1) % 5)] : base;
  return { ...base, i: Math.max(1, Math.min(f, last) - 1), floor: f, type: 'SERBU', enemy: Math.round(deep ? MISSIONS[last - 1].enemy * 1.045 ** deep : base.enemy), coin: pay.coin, exp: pay.exp, firstDiamond: base.kind === 'boss' ? 30 : 10 };
}
export const floorRun = (m, from) => ({ ...missionRun(m), floor: m.floor, gift: m.floor === from ? (from > 1 ? 3 : 1) : m.floor % 5 === 1 ? 1 : 0 });
