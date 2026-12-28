// KAPAL SELAM (SUBMARINE), the seventh class. It is added to the wheels from here instead of in data.js, because TURNAMEN runs on the same
// data.js as its server until 6 Jan 2027: the arena page never loads this file, and the server only knows it for borders and the power board.
import { CLASSES, CLASS_KEYS, WHEELS, WHEEL_INDEX, ITEM, mechaItems, poolOf } from './data.js?v=11';

// [art, short, focus and kind of the BODY, focus, kind and name of the LEGS, focus and kind of the TURRET], like the series in data.js
export const SUB_SERIES = {
  UNBOUND: [['eon', 'EON', 'e', 'dread', 'e', 'wjet', 'EON STRIDER', 't', 'missile'], ['axiom', 'AXIOM', 'b', 'dread', 'b', 'screw', 'AXIOM GEAR', 't', 'rail'], ['empyrean', 'EMPYREAN', 't', 'destroyer', 'l', 'foil', 'EMPYREAN WING', 'e', 'rail']],
  UNREAL: [['aster', 'ASTER', 'e', 'destroyer', 'l', 'wjet', 'ASTER BLOOM', 't', 'missile'], ['vesper', 'VESPER', 'l', 'cata', 'l', 'foil', 'VESPER MOON', 't', 'rail'], ['zenith', 'ZENITH', 'b', 'dread', 'b', 'screw', 'ZENITH SPIRE', 'e', 'rail'], ['diadem', 'DIADEM', 't', 'dread', 'e', 'wjet', 'ABYSS DIADEM', 't', 'missile'], ['eclipse', 'ECLIPSE', 't', 'destroyer', 'l', 'wjet', 'HADAL JAW', 't', 'rail']],
  MITOS: [['veil', 'VEIL', 't', 'dread', 'l', 'wjet', 'HADAL VEIL', 't', 'missile'], ['nacre', 'NACRE', 'b', 'dread', 'e', 'screw', 'NACRE GYRE', 't', 'rail'], ['monarch', 'MONARCH', 'b', 'destroyer', 'b', 'screw', 'MONARCH CROWN', 't', 'missile']],
  LEGENDA: [['bathyal', 'BATHYAL', 'b', 'dread', 'e', 'screw', 'BATHYAL SPIRAL', 't', 'missile'], ['leviathan', 'LEVIATHAN', 't', 'destroyer', 'l', 'wjet', 'LEVIATHAN COIL', 't', 'rail'], ['narwhal', 'NARWHAL', 'l', 'destroyer', 'l', 'foil', 'MIDNIGHT HALO', 'b', 'missile']],
  EPIK: [['hadopelagic', 'HADOPELAGIC', 't', 'destroyer', 'l', 'wjet', 'RIB COIL', 't', 'missile'], ['ghost', 'GHOST', 'l', 'cata', 'l', 'foil', 'GHOST TAIL', 't', 'rail'], ['blue-vault', 'BLUE VAULT', 'b', 'dread', 'b', 'screw', 'VAULT SCREW', 'b', 'missile'], ['phosphor', 'PHOSPHOR', 'e', 'destroyer', 'e', 'wjet', 'JELLY PULSE', 't', 'missile'], ['reliquary', 'RELIQUARY', 'b', 'dread', 'b', 'screw', 'TRENCH CROWN', 't', 'cannon']],
  LANGKA: [['midnight', 'MIDNIGHT', 'l', 'destroyer', 'l', 'wjet', 'OWL SPIRAL', 't', 'missile'], ['tin-abyss', 'TIN ABYSS', 'b', 'dread', 'b', 'screw', 'TIN SCREW', 't', 'rail'], ['brass', 'BRASS', 'b', 'dread', 'b', 'screw', 'DIVER SCREW', 'b', 'missile'], ['cold', 'COLD', 'e', 'destroyer', 'e', 'wjet', 'COLD VENT', 't', 'missile'], ['lantern', 'LANTERN', 'l', 'cata', 'l', 'foil', 'LANTERN CAGE', 't', 'cannon']],
  BIASA: [['iron', 'IRON', 'b', 'dread', 'b', 'screw', 'IRON SCREW', 't', 'missile'], ['silt', 'SILT', 'l', 'cata', 'l', 'screw', 'SILT SCREW', 't', 'rail'], ['trench', 'TRENCH', 't', 'destroyer', 'l', 'screw', 'CRACK SCREW', 'b', 'missile'], ['pressure', 'PRESSURE', 'b', 'dread', 'b', 'screw', 'RIVET SCREW', 't', 'missile'], ['coal', 'COAL', 't', 'destroyer', 'l', 'wjet', 'COAL JET', 't', 'cannon'], ['green', 'GREEN', 'e', 'cata', 'e', 'screw', 'WAVE SCREW', 't', 'mg']],
};
const K = 'SUBMARINE';
CLASSES[K] = { name: 'Kapal Selam', col: '#2fd3c6', fill: '#0c3a3c', domain: 'sea', desc: 'Pemburu bawah laut. Susah kena tembak, torpedonya jauh. Belum bisa ikut TURNAMEN musim ini.' };
CLASS_KEYS.push(K);
const wheel = WHEELS[WHEEL_INDEX.kelas], item = { id: 'kelas-6', slot: 'kelas', key: K, short: K, name: CLASSES[K].name, tier: 'KELAS', w: 0, fill: CLASSES[K].fill, ink: CLASSES[K].col, stats: { tembak: 0, baja: 0, lincah: 0, energi: 0 } };
wheel.items.push(item); poolOf(wheel).push(item); for (const it of wheel.items) it.w = 100 / CLASS_KEYS.length; ITEM[item.id] = item;
const ROW = {
  lambung: ['b', (r, n) => [`${n} Pressure Hull`, r[2], { kind: r[3] }]], rangka: ['l', (r, n) => [`${n} Propeller`, r[4], { kind: r[5], sub: r[6] }]], turret: ['t', (r, n) => [`${n} Silo`, r[7], { kind: r[8] }]],
};
for (const w of WHEELS) {
  if (!w.pools) continue;
  if (!ROW[w.key]) { w.pools[K] = poolOf(w, 'WARSHIP'); continue; } // arms: the same ones a WARSHIP can carry
  const [focus, row] = ROW[w.key], fresh = mechaItems(w.key, focus, 1, row, SUB_SERIES, K);
  w.pools[K] = fresh; w.items.push(...fresh); for (const it of fresh) ITEM[it.id] = it;
}
