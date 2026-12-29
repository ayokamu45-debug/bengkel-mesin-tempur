// SERBU MARKAS: the weekend siege of the clan war (rules in supabase/serbu.sql). Helpers around the fight of js/rts.js.
import { myId } from './online.js?v=11';
import { WHEELS, wheelCount, poolOf, hash, EVENTS } from './data.js?v=11';
import { rtsProfile } from './balance.js?v=3';

export const RAIDS = 3, LAND_PCT = 3, JAGA_COIN = 100, JAGA_MAX = 20; // JAGA: coins for an attack the own guard survives, paid at most so often a week
const num = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number(v)) || a));
const small = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 12).map(([k, v]) => [String(k).slice(0, 24), typeof v === 'number' ? num(v, 0, 100) : String(v).slice(0, 40)]));
// what is left at the base: only what the fight needs
export const guardOf = (u) => ({ name: u.name, picks: u.picks, lv: u.lv, rank: u.rank || 0, sp: u.sp || {}, acc: u.acc || {}, accLv: u.accLv || {}, ...(u.ev && { ev: u.ev }) });

// a stand-in for a missing guard: parts of the same tiers as one of the attacker's machines
function robot(u, i) {
  const kelas = poolOf(WHEELS[0], 'MECHA').find((q) => q.id === u.picks[0])?.key || 'MECHA';
  return { ...guardOf(u), id: `robot${i}`, name: 'ROBOT CLAN', acc: {}, accLv: {}, ev: undefined, picks: u.picks.map((id, j) => {
    const pool = poolOf(WHEELS[j], kelas), own = pool.find((q) => q.id === id); if (!j || !own?.tier) return id;
    const same = pool.filter((q) => q.tier === own.tier); return same[hash(`${id}${i}`) % same.length].id;
  }) };
}
// a machine of somebody else: everything is checked; null when this game cannot build it
export function cleanUnit(u, id) {
  try {
    const kelas = poolOf(WHEELS[0], 'MECHA').find((q) => q.id === u.picks[0]).key, n = wheelCount(kelas), picks = u.picks.slice(0, n).map(String);
    if (picks.length < n || picks.some((p, j) => !poolOf(WHEELS[j], kelas).some((q) => q.id === p))) return null;
    const unit = { id, name: String(u.name || 'MESIN').slice(0, 24), picks, lv: num(u.lv, 1, 100), rank: num(u.rank, 0, 10), sp: small(u.sp), acc: small(u.acc), accLv: small(u.accLv), ...(EVENTS[u.ev] && { ev: u.ev }) };
    const p = rtsProfile(unit); return p.cs.hpMax > 0 && p.cs.atk > 0 ? unit : null;
  } catch { return null; }
}
// the plain machine that fills up a clan with few lenders: always the same look per number
export function robotPicks(n) {
  const c = poolOf(WHEELS[0], 'MECHA').find((q) => q.key === 'MECHA').id;
  return WHEELS.slice(0, wheelCount('MECHA')).map((w, j) => { if (!j) return c; const pool = poolOf(w, 'MECHA'), low = pool.filter((q) => q.tier === 'BIASA' || q.tier === 'LANGKA'), l = low.length ? low : pool; return l[hash(`${w.key}${n}`) % l.length].id; });
}
export function guardsFrom(list, units) {
  const out = [];
  (Array.isArray(list) ? list : []).slice(0, 3).forEach((g, i) => { const unit = cleanUnit(g.unit, `jaga${i}`); if (unit) out.push({ name: String(g.name).slice(0, 16), unit, i }); }); // i: its place in the server's list
  while (out.length < 3) out.push({ name: 'ROBOT CLAN', robot: true, unit: robot(units[out.length % units.length], out.length) });
  return out;
}
// a result that has not reached the server yet; sent again the next time. One per account: a phone can have two players
const key = () => `bmt.serbu.${myId() || ''}`;
export const keepRaid = (r) => (r ? localStorage.setItem(key(), JSON.stringify(r)) : localStorage.removeItem(key()));
export function lostRaid() { try { const r = JSON.parse(localStorage.getItem(key())); return r?.id && r.at > Date.now() - 864e5 ? r : null; } catch { return null; } }
