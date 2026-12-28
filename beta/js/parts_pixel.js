// The 8 tiers and the pixel parts of MECHA (drawn with tools/build_mecha_pixel.py), LANDSHIP, HOVERCRAFT, WARSHIP and AIRCRAFT (tools/build_kelas_pixel.py). Added from here and not in data.js, like submarine.js: TURNAMEN runs on
// the same data.js as its server until 6 Jan 2027 and never loads this file. A machine with new parts enters the arena with standIn() parts instead.
import { TIERS, TIER, GRADES, WHEELS, WHEEL_INDEX, ITEM, STAT_KEYS, EVENTS, EVENT_KEYS, eventPicks, mechaItems, poolOf, hash } from './data.js?v=11';
import { SCRAP } from './rules.js?v=95';
import { PIX } from './mecha_pix_data.js?v=1';
import { NEW } from './kelas_pix_items.js?v=1';
import { LAND } from './land_art_data.js';
import { HOVER } from './hover_art_data.js';
import { WAR } from './war_art_data.js';
import { AIR } from './air_art_data.js';

// ---- tiers: OMEGA is new; UNREAL and UNBOUND keep their key in the saves and only get another name
const OMEGA = { key: 'OMEGA', label: 'OMEGA', pct: 0.55, fill: '#3d1206', ink: '#ffd9b8', color: '#ff6a2b', budget: 51, op: 0.25 };
TIERS.splice(2, 0, OMEGA);
TIER.OMEGA = { ...OMEGA, rank: TIER.MITOS.rank + 0.5, count: 2, weight: OMEGA.pct / 2 };
SCRAP.OMEGA = 400;
for (const [k, label] of [['UNREAL', 'ASCENDANT'], ['UNBOUND', 'ETERNAL']]) { TIER[k].label = label; TIERS.find((t) => t.key === k).label = label; }

// ---- grades: SOVEREIGN on top, E and F are gone
GRADES.splice(0, GRADES.length, [640, 'SOVEREIGN'], ...GRADES.filter(([m]) => m >= 113), [-Infinity, 'D']);

// ---- parts (only from RAKIT: chests and missions keep handing out the ones every class can wear)
export const artId = (n) => `px-${n.toLowerCase().replace(/ /g, '-')}`;
const PARTS = { rangka: PIX.items.legL, lambung: PIX.items.body, kepala: PIX.items.head, kanan: PIX.items.weapon, kiri: PIX.items.side };
const brief = (n) => (/ (STANDARD|REINFORCED|OVERDRIVE|RELIC|SINGULARITY|OMEGA)$/.test(n) || n.length > 18 ? n.replace(/ \S+$/, '') : n);
const NAME = (n) => n.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const pick = (n, list) => list[hash(n) % list.length];
const MELEE = [[/HAMMER|MAUL|CRUSH/, 'hammer'], [/AXE|CLEAV|HALBERD/, 'axe'], [/SCYTHE|REAP|CRESCENT|SICKLE/, 'scythe'], [/CLAW|TALON|FANG/, 'claw'], [/DRILL|AUGER|BORE/, 'drill'], [/SAW/, 'chainsaw'], [/PILE|RAM|PUNCH|KNUCKLE/, 'pile'], [/TRIDENT/, 'trident'], [/LANCE|SPEAR|PIKE/, 'lance']];
const kindOf = (n, j) => j === 'melee' ? (MELEE.find(([re]) => re.test(n))?.[1] || 'blade') : j === 'ballistic' ? pick(n, ['gatling', 'rail', 'cannon']) : j === 'explosive' ? pick(n, ['missile', 'cannon']) : j === 'energy' ? pick(n, ['beam', 'plasma', 'arc']) : j === 'support' ? 'eshield' : pick(n, ['shield', 'shield', 'eshield']);
const SLOT = {
  rangka: ['l', (n) => [pick(n, 'lble'), (([kind, sub]) => ({ kind, sub }))(pick(n, [['biped', 'BIPED'], ['biped', 'HEAVY BIPED'], ['digi', 'SPRINTER']]))]],
  lambung: ['b', (n) => [pick(n, 'btbe'), { kind: 'block' }]],
  kepala: ['e', (n) => [pick(n, 'etlb'), {}]],
  kanan: ['t', (n, j) => [pick(n, 'ttel'), { kind: kindOf(n, j) }]],
  kiri: ['b', (n, j) => [pick(n, 'bbel'), { kind: kindOf(n, j) }]],
};
const SUB = { crawl2: 'TWIN CRAWLER', crawl4: 'QUAD CRAWLER', skirt: 'AIR CUSHION', disc: 'ANTIGRAV DISC', fans: 'LIFT FAN', ring: 'GRAVITY RING', screw: 'TWIN SCREW', wjet: 'WATERJET', jet: 'TWIN JET', vtol: 'VTOL' };
const RIDE = { rangka: ['l', (n, kind, f) => [f, { kind, sub: SUB[kind] }]], lambung: ['b', (n, kind, f) => [f, { kind }]], turret: ['t', (n, kind, f) => [f, { kind }]] };
const old = {}, added = [], events = EVENT_KEYS.map(eventPicks);
for (const [cls, parts, slots] of [['MECHA', PARTS, SLOT], ...Object.entries(NEW).map(([k, p]) => [k, p, RIDE])]) for (const [slot, list] of Object.entries(parts)) {
  const w = WHEELS[WHEEL_INDEX[slot]], pool = poolOf(w, cls), share = pool[0].share || 1, [focus, row] = slots[slot], table = {};
  for (const [n, tier, j, f] of list) (table[tier] ||= []).push([artId(n), brief(n), ...row(n, j, f), NAME(n)]);
  const fresh = mechaItems(slot, focus, share, (r) => [r[4], r[2], r[3]], table, cls);
  old[cls + slot] = pool.slice();
  pool.push(...fresh); if (cls !== 'MECHA') added.push(...fresh); for (const it of fresh) ITEM[it.id] = it;
  // every part of a tier is as likely as the next one, old or new
  const n = {}; for (const it of pool) n[it.tier] = (n[it.tier] || 0) + 1;
  for (const it of pool) it.w = TIER[it.tier].pct / n[it.tier];
  pool.sort((a, b) => TIER[b.tier].rank - TIER[a.tier].rank);
}
// An event machine finds its ASCENDANT parts by their place in the list. They have to stay the same ones: the tournament's server sends any other set away.
EVENT_KEYS.forEach((k, e) => eventPicks(k).forEach((id, i) => {
  const p = poolOf(WHEELS[i], EVENTS[k].kelas), a = p.indexOf(ITEM[id]), b = p.indexOf(ITEM[events[e][i]]);
  if (a !== b) [p[a], p[b]] = [p[b], p[a]];
}));
export const isPixel = (id) => !!ITEM[id]?.art?.startsWith('px-');

// What the arena gets: an old part of the same tier (OMEGA counts as MITOS) with the closest stats
const total = (it) => STAT_KEYS.reduce((a, k) => a + it.stats[k], 0);
export function standIn(id) {
  if (!isPixel(id)) return id;
  const it = ITEM[id], tier = it.tier === 'OMEGA' ? 'MITOS' : it.tier, same = old[it.cls + it.slot].filter((o) => o.tier === tier);
  const sum = total(it), gap = (o) => STAT_KEYS.reduce((a, k) => a + Math.abs(o.stats[k] - it.stats[k]), 0) + Math.abs(total(o) - sum);
  let best, min = Infinity; for (const o of same) { const g = gap(o); if (g < min) { min = g; best = o.id; } }
  return best;
}

// The drawings of the four vehicle classes come later (kelas_pix.js): nobody waits for them at the title screen. Until then a new part is drawn as its standIn().
// A half-built machine shows the look of its hull where a part is still missing, so a hull goes under all three.
const CELL = { rangka: ['under', 'deck', 'nozzle'], lambung: ['hull', 'ring', 'plate'], turret: ['turret'] }, ARTS = { LANDSHIP: LAND, HOVERCRAFT: HOVER, WARSHIP: WAR, AIRCRAFT: AIR };
for (const it of added) {
  const A = ARTS[it.cls], twin = ITEM[standIn(it.id)].art;
  for (const [cell, ...marks] of it.slot === 'lambung' ? Object.values(CELL) : [CELL[it.slot]]) {
    for (const p of A.parts) p[cell][it.art] = p[cell][twin];
    for (const m of marks) if (A[m]) A[m][it.art] = A[m][twin];
  }
}
const later = () => { if (document.body?.dataset.screen && document.getElementById('login')?.hidden !== false && !document.getElementById('boot')) import('./kelas_pix.js?v=2').catch(() => {}); else setTimeout(later, 1000); };
if (typeof document !== 'undefined') setTimeout(later, 1000);

// ---- wheels: a pool can hold far more parts than fit on a wheel. Each build puts at most MAX of a tier on it, picked by the build's own number, and
// they share the chance of the whole tier. CARRIER, SUBMARINE and the arms of vehicles have no OMEGA yet: there its
// chance goes to MITOS, and in a rare build half to MITOS and half to ASCENDANT, which is worth the same.
const FULL = 45, MAX = { UNBOUND: 4, UNREAL: 4, OMEGA: 3, MITOS: 4, LEGENDA: 5, EPIK: 5, LANGKA: 6, BIASA: 7 };
export function wheelItems(items, seed, pct = null) {
  if (!items[0] || !TIER[items[0].tier].budget) return items;
  const max = (t) => (pct ? 8 : MAX[t]); // a rare build has fewer tiers on its wheels, so more parts of each
  const by = {}; for (const it of items) (by[it.tier] ||= []).push(it);
  const gone = pct && !by.OMEGA ? pct.OMEGA / 2 : 0, plus = { MITOS: pct ? gone : by.OMEGA ? 0 : TIER.OMEGA.pct, UNREAL: gone };
  const show = Object.entries(by).filter(([t]) => (pct ? pct[t] > 0 : true)).flatMap(([t, list]) => {
    const sum = (pct ? pct[t] : list.reduce((a, it) => a + (it.w ?? TIER[t].weight), 0)) + (plus[t] || 0), use = items.length <= FULL || list.length <= max(t) ? list : list.map((it) => [hash(`${seed}${it.id}`), it]).sort((a, b) => a[0] - b[0]).slice(0, max(t)).map((x) => x[1]);
    return use.map((it) => ({ ...it, w: sum / use.length }));
  });
  const all = show.reduce((a, it) => a + it.w, 0);
  return show.map((it) => ({ ...it, w: (it.w * 100) / all }));
}

// ---- rare builds: every part wheel only holds high tiers. `biasa` / `lucky`: one in how many builds
export const STAR = {
  // the one you can buy: about SS 14%, SSS 54%, SSS+ 29%, EX 3%
  TIKET: { label: 'TIKET EMAS', say: 'Semua roda part isinya LANGKA ke atas, nggak ada BIASA.', col: '#ffd34a', pct: { LANGKA: 20, EPIK: 44, LEGENDA: 23, MITOS: 9.5, OMEGA: 2, UNREAL: 1.1, UNBOUND: 0.4 } },
  // never sold: about one normal build in 5,000. Three in four are JACKPOT (mostly EX), the rest SURGA (GOD, a third SOVEREIGN); the player sees one name
  JACKPOT: { label: 'JACKPOT', say: 'Semua roda part isinya barang langka!', col: '#ff9de0', biasa: 5000, lucky: 1000, pct: { EPIK: 10, LEGENDA: 40, MITOS: 35, OMEGA: 8, UNREAL: 5, UNBOUND: 2 } },
  SURGA: { label: 'JACKPOT', say: 'Semua roda part isinya barang langka!', col: '#ff9de0', pct: { MITOS: 32, OMEGA: 28, UNREAL: 25, UNBOUND: 15 } },
};
export const EMAS_PRICE = 5000, EMAS_WEEK = 3;
export function rollStar(lucky, r = Math.random()) { const s = 1 / STAR.JACKPOT[lucky ? 'lucky' : 'biasa']; return r < s / 4 ? 'SURGA' : r < s ? 'JACKPOT' : null; }
