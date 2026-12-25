// OPERASI: the player's own machines and spells, translated for sim.js. What a part does comes from its kind, how hard it hits from
// its rarity, and the whole machine is as strong as its POWER number (grade, parts, level, accessories).
import { ARM, LEFT, TURRET, MODUL, partOf, variantOf, ROLE } from './parts.js?v=3';
import { CLASS } from './sim.js?v=3';
import { TIER } from '../data.js?v=10';
import { skillPower, synergyOf, SYNERGY, roleOf } from '../rules.js?v=94';
import { SPELLS, spellK } from '../spells.js?v=2';
const PART = [['kanan', 'arm', ARM], ['kiri', 'left', LEFT], ['turret', 'turret', TURRET], ['modul', 'modul', MODUL]];
// unit = saved machine, s = its summary; bonus: the class passive for this mission type
export function machineOf(unit, s, bonus = 1) {
  const u = { uid: unit.id, name: s.name, kelas: s.kelas, by: s.by, grade: s.grade, lv: unit.lv || 1, role: roleOf(s.by), power: Math.max(40, s.power * bonus), pow: {} };
  for (const [w, k, T] of PART) { const it = s.by[w]; u[k] = variantOf(T, it?.kind, it?.id ?? w); u.pow[k] = it && TIER[it.tier] ? skillPower(it.tier) : 1; }
  const mid = PART.reduce((a, [, k]) => a + u.pow[k], 0) / PART.length; for (const [, k] of PART) u.pow[k] = Math.max(0.75, Math.min(1.35, u.pow[k] / mid)); return u;
}
export function boons(team) { const syn = {}; for (const q of synergyOf(team.map((u) => u.role))) for (const [k, v] of Object.entries(SYNERGY[q.key])) if (Array.isArray(v)) syn[k] = (syn[k] || 0) + v[q.lvl]; return syn; }
export const spellsOf = (deck, own) => deck.filter((k) => SPELLS[k]).map((key) => ({ key, name: SPELLS[key].name, col: SPELLS[key].col, all: SPELLS[key].cd, k: spellK(own[key]) }));
// what the card in the garage shows: [picture key, heading, name, text]
export function skillsOf(u) {
  const arm = partOf(ARM, u.arm), P = [['arm', 'TANGAN KANAN', arm], ['left', 'TANGAN KIRI', partOf(LEFT, u.left)], ['turret', 'TURRET', partOf(TURRET, u.turret)], ['modul', 'MODUL', partOf(MODUL, u.modul)]], C = CLASS[u.kelas] || CLASS.MECHA, R = ROLE[u.role];
  return [[`arm-${u.arm.split('~')[0]}`, 'SERANGAN', arm.name, arm.info], ...P.map(([k, t, q]) => [`${k}-${u[k]}`, `${t} · ${q.cd} DTK`, q.skill || q.name, q.desc]), [`ult-${u.kelas}`, 'ULTI', C.ult, C.info], ['dash', `PAS GANTI MESIN · ${R.cd} DTK`, R.name, R.desc]];
}
