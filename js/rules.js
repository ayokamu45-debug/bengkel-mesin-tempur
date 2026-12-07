// Economy, chests, pilots, skills, chapters and missions (v0.4).
// Every number that affects the economy lives here so it can be balanced in one place.
import { TIER, TIERS, WHEELS, ITEM, hash, ACC_SLOTS, ACC_ITEMS } from './data.js';

// ---- currencies & energy -------------------------------------------------------------
export const START = { coin: 300, diamond: 60 };
export const ENERGY_MAX = 40;
export const ENERGY_MS = 6 * 60 * 1000; // +1 energy every 6 minutes (240/day)
// v1.0: energy grows with the campaign. Every fully cleared chapter: +20 max energy and 20% faster regen.
// Max energy can also be bought with coins (+10 per buy, price climbs), up to ENERGY_CAP.
export const ENERGY_CAP = 500;
export const ENERGY_BUY = { step: 10, cost: (n) => 300 + 150 * n };
export const energyMaxOf = (chDone, bought = 0) => Math.min(ENERGY_CAP, ENERGY_MAX + 20 * chDone + bought * ENERGY_BUY.step);
export const energyMsOf = (chDone) => Math.round(ENERGY_MS * Math.max(0.4, 1 - 0.2 * chDone));
export const REFILL = { diamond: 40, energy: 40, perDay: 2 };
export const DAILY_WIN_DIAMOND = 5; // first 3 wins each day
export const DAILY_WIN_COUNT = 3;
export const REROLL_COST = 500;
export const INV_MAX = 60;
// Passive totals are capped so stacking a squad of the same class can't run away.
export const CAP = { coin: 50, exp: 100 };

// Selling a part back gives a small amount of coin: always far below what a chest costs.
export const SCRAP = { RONGSOK: 4, BIASA: 8, LANGKA: 20, EPIK: 45, LEGENDA: 110, MITOS: 260, UNREAL: 600, UNBOUND: 1500 };

// ---- chests ----------------------------------------------------------------------------
// Diamond chests start at BIASA (uncommon); the coin chest is the junk-heavy one.
const PREMIUM = { BIASA: 52, LANGKA: 28, EPIK: 12, LEGENDA: 5.5, MITOS: 1.6, UNREAL: 0.75, UNBOUND: 0.15 };
const BUDGET = { RONGSOK: 55, BIASA: 30, LANGKA: 11, EPIK: 3.2, LEGENDA: 0.7, MITOS: 0.1 };
export const PART_SLOTS = ['rangka', 'lambung', 'reaktor', 'turret', 'kiri', 'kanan', 'modul'];
export const SWAP_SLOTS = [...PART_SLOTS, 'pilot'];
export const ACC_KEYS = ACC_SLOTS.map((s) => s.key);
// v0.8: TOKO sells accessories (and pilots), not parts. Parts only drop from missions (DROPS).
export const CHESTS = {
  aks: { key: 'aks', title: 'PETI AKSESORIS ELIT', cur: 'diamond', one: 40, ten: 360, odds: PREMIUM, slots: ACC_KEYS, pity: 50,
    desc: 'Aksesoris ATAS, BELAKANG, SISI. Nambah stat + 1 bonus, dan keliatan di model mesin. Mulai dari BIASA, tiap 10x pasti EPIK+.' },
  pilot: { key: 'pilot', title: 'REKRUT PILOT', cur: 'diamond', one: 60, ten: 540, odds: PREMIUM, slots: ['pilot'], pity: 50,
    desc: 'Pilot punya skill pasif sendiri. Mulai dari BIASA. Tiap 10x pasti dapat EPIK ke atas. Maks 50 rekrut pasti LEGENDA+.' },
  aksk: { key: 'aksk', title: 'PETI AKSESORIS KOIN', cur: 'coin', one: 120, ten: 1080, odds: BUDGET, slots: ACC_KEYS, pity: 0,
    desc: 'Peti aksesoris murah pakai koin. Kebanyakan RONGSOK dan BIASA, kadang hoki.' },
};
// Mission loot (not sold in TOKO): the first clear of an elite/boss mission gives a good part.
export const DROPS = {
  good: { key: 'good', odds: PREMIUM, slots: PART_SLOTS, pity: 0 },
  junk: { key: 'junk', odds: BUDGET, slots: PART_SLOTS, pity: 0 },
};
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const pickFrom = (arr) => arr[Math.floor(rand() * arr.length)];
function rollTier(odds, minRank = 0) {
  const keys = Object.keys(odds).filter((k) => TIER[k].rank >= minRank);
  const total = keys.reduce((a, k) => a + odds[k], 0);
  let r = rand() * total;
  for (const k of keys) { r -= odds[k]; if (r < 0) return k; }
  return keys[keys.length - 1];
}
const poolOfSlot = (slot) => (ACC_KEYS.includes(slot) ? ACC_ITEMS.filter((it) => it.slot === slot) : WHEELS.find((w) => w.key === slot).items);
// Returns item ids. `pity` is the running count since the last LEGENDA+ (mutated copy returned).
export function openChest(chest, n, pity = 0) {
  const ids = [];
  let p = pity;
  for (let i = 0; i < n; i++) {
    let min = 0;
    if (n === 10 && i === 9 && !ids.some((id) => TIER[ITEM[id].tier].rank >= TIER.EPIK.rank)) min = TIER.EPIK.rank;
    if (chest.pity && p + 1 >= chest.pity) min = Math.max(min, TIER.LEGENDA.rank);
    const tier = rollTier(chest.odds, min);
    const slot = pickFrom(chest.slots);
    ids.push(pickFrom(poolOfSlot(slot).filter((it) => it.tier === tier)).id);
    p = TIER[tier].rank >= TIER.LEGENDA.rank ? 0 : p + 1;
  }
  return { ids, pity: p };
}
export const chestOdds = (chest) => Object.entries(chest.odds);

// ---- pilots ----------------------------------------------------------------------------
// Each pilot in the PILOT wheel gets a fixed passive; rarer pilots roll bigger numbers.
const PILOT_FX = [
  { key: 'atk', name: 'AGRESIF', base: 4, step: 3, text: (p) => `+${p}% damage semua skill.` },
  { key: 'hp', name: 'TAMENG BAJA', base: 5, step: 3.5, text: (p) => `+${p}% HP maksimal.` },
  { key: 'crit', name: 'PEMBIDIK', base: 4, step: 2.5, text: (p) => `+${p}% peluang kritikal.` },
  { key: 'dodge', name: 'GESIT', base: 3, step: 2, text: (p) => `+${p}% peluang menghindar.` },
  { key: 'regen', name: 'MEKANIK LAPANGAN', base: 2, step: 1, text: (p) => `Pulihkan ${p}% HP tiap 3 detik.` },
  { key: 'exp', name: 'VETERAN', base: 8, step: 5, text: (p) => `+${p}% EXP dari misi.` },
  { key: 'coin', name: 'PEMBURU HARTA', base: 5, step: 3, text: (p) => `+${p}% koin dari misi.` },
];
export function pilotPassive(item) {
  if (!item || item.slot !== 'pilot') return null;
  const i = Number(item.id.split('-')[1]);
  const F = PILOT_FX[(i * 5 + 3) % PILOT_FX.length];
  const pct = Math.round(F.base + F.step * TIER[item.tier].rank);
  return { key: F.key, name: F.name, pct, text: F.text(pct) };
}
// Pixel portrait seed for a pilot: helmet / skin / visor colours from the id.
export function pilotLook(item) {
  const h = hash(item.id);
  const HELM = ['#e2ad2b', '#4f7fc0', '#7c8a6a', '#c0603a', '#8a4dff', '#2fd6c3', '#d0503e', '#9aa1a6'];
  const SKIN = ['#f1c8a0', '#d9a27a', '#b07a52', '#8a5a3a', '#6b4a2f'];
  const VIS = ['#45e3ff', '#ff6b6b', '#5bff9b', '#ffd34a', '#c27dff'];
  return { helm: HELM[h % HELM.length], skin: SKIN[(h >> 3) % SKIN.length], visor: VIS[(h >> 6) % VIS.length], mouth: (h >> 9) % 3 };
}

// ---- skills ----------------------------------------------------------------------------
// One skill per weapon slot, picked by the part's kind. RIGHT ARM is the basic attack (no cooldown).
// target: one | all | rand (hits random enemies) | self | ally (lowest HP ally) | team
const S = (name, desc, o) => ({ name, desc, ...o });
export const SKILLS = {
  turret: {
    rail: S('RAILGUN', '1 musuh · 260% · tembus perlindungan', { target: 'one', mult: 2.6, cd: 3, dmg: 'eng', pierce: true }),
    missile: S('HUJAN RUDAL', 'area musuh · 110%', { target: 'all', mult: 1.1, cd: 3, dmg: 'ldk' }),
    mortar: S('MORTIR', 'area musuh · 85%', { target: 'all', mult: 0.85, cd: 2, dmg: 'ldk' }),
    mg: S('SAPU PELURU', '4x tembak acak · 45%', { target: 'rand', mult: 0.45, hits: 4, cd: 2, dmg: 'kin' }),
    cannon: S('SALVO', '1 musuh · 200%', { target: 'one', mult: 2, cd: 2, dmg: 'kin' }),
    dish: S('PINDAI TARGET', 'tim +35% damage · 4 dtk', { target: 'team', buff: 0.35, turns: 2, cd: 3 }),
    junk: S('LEMPAR RONGSOK', '1 musuh · 100%', { target: 'one', mult: 1, cd: 2, dmg: 'ldk' }),
  },
  modul: {
    pack: S('PERBAIKAN', 'pulihkan kawan terlemah 30% HP', { target: 'ally', heal: 0.3, cd: 3 }),
    antenna: S('PENGACAU SINYAL', 'damage musuh -35% · 4 dtk · batalkan bidikan', { target: 'jam', jam: 0.35, turns: 2, cd: 3 }),
    drone: S('SERANGAN DRONE', '1 musuh · 140% · pasti kena · tembus perlindungan', { target: 'one', mult: 1.4, sure: true, pierce: true, cd: 2, dmg: 'eng' }),
    plate: S('PELAT DARURAT', 'perisai 35% HP untuk diri sendiri', { target: 'self', barrier: 0.35, cd: 3 }),
  },
};
// Weapon families for both hardpoints (LEFT/RIGHT ARM are not locked to a family).
// range in cells; aspd = attack-speed multiplier; skn = name of the energy-skill version (x1.8).
// Extras: cleave (hit all around target), line (pierce behind), pull, knock, chain, area, channel.
const A = (fam, name, skn, range, desc, o) => ({ fam, name, skn, range, desc, ...o });
export const FAM = { melee: 'MELEE', shield: 'SHIELD', ballistic: 'BALISTIK', explosive: 'LEDAK', energy: 'ENERGI', junk: 'RONGSOK' };
export const ARMS = {
  scythe: A('melee', 'TEBAS SABIT', 'SABIT BADAI', 1, 'tebas semua musuh di sekitar target', { mult: 0.85, dmg: 'kin', melee: true, cleave: 1.2 }),
  trident: A('melee', 'TUSUK TRISULA', 'TRISULA PENEMBUS', 1.4, 'tusuk tembus ke musuh di belakangnya', { mult: 1, dmg: 'kin', melee: true, line: 1.6 }),
  lance: A('melee', 'TUSUK TOMBAK', 'SERUDUK TOMBAK', 1.5, 'tusukan jauh, 20% setrum', { mult: 1.05, dmg: 'kin', melee: true, stun: 0.2, line: 1.2 }),
  pile: A('melee', 'PILE BUNKER', 'LEDAKAN PILE', 1, 'pasak baja: tembus armor, musuh terpental', { mult: 1.6, aspd: 0.6, dmg: 'kin', melee: true, pierce: true, knock: 0.6 }),
  hammer: A('melee', 'GODAM', 'HANTAM GEMPA', 1, 'hantaman berat, 25% setrum', { mult: 1.15, aspd: 0.85, dmg: 'kin', melee: true, stun: 0.25, knock: 0.3 }),
  axe: A('melee', 'KAPAK', 'BELAH BAJA', 1, 'tebasan berat, +10% kritikal', { mult: 1.3, aspd: 0.8, dmg: 'kin', melee: true, crit: 0.1 }),
  chainsaw: A('melee', 'GERGAJI', 'GERGAJI MESIN', 1, '3x sayatan beruntun', { mult: 0.42, hits: 3, dmg: 'kin', melee: true }),
  blade: A('melee', 'TEBAS', 'TEBASAN KILAT', 1, 'pedang energi, +12% kritikal', { mult: 1.1, dmg: 'eng', melee: true, crit: 0.12 }),
  drill: A('melee', 'BOR', 'BOR PLASMA', 1, 'bor tembus armor', { mult: 1.15, dmg: 'eng', melee: true, pierce: true }),
  claw: A('melee', 'CENGKERAM', 'TARIK & REMUK', 1.3, 'tarik musuh mendekat, 30% setrum', { mult: 0.9, dmg: 'kin', melee: true, stun: 0.3, pull: true }),
  shield: A('shield', 'HANTAM PERISAI', 'TAHAN BARIS', 1, 'tangkis serangan dari depan. Skill: tahan 60% damage + pancing musuh 3 dtk', { mult: 0.6, dmg: 'kin', melee: true, cap: 0.3, guard: 0.6, taunt: true }),
  eshield: A('shield', 'DORONG MEDAN', 'KUBAH ENERGI', 1, 'perisai energi dari depan, pulih cepat. Skill: perisai 30% HP', { mult: 0.6, dmg: 'eng', melee: true, cap: 0.25, fast: true, barrier: 0.3 }),
  gatling: A('ballistic', 'BERONDONG', 'BADAI PELURU', 2.5, '3x tembakan acak', { mult: 0.42, hits: 3, dmg: 'kin', rand: true }),
  cannon: A('ballistic', 'DENTUM', 'SALVO MERIAM', 3.5, '1 musuh, peluru berat', { mult: 1.15, dmg: 'kin' }),
  shotgun: A('ballistic', 'SEMBUR GOTRI', 'TEMBAK SEBAR', 1.8, 'sebaran pendek kena beberapa musuh', { mult: 0.8, dmg: 'kin', area: 0.9 }),
  rail: A('ballistic', 'RAILGUN', 'RAIL PENEMBUS', 4.5, 'tembus garis lurus', { mult: 1.3, aspd: 0.7, dmg: 'eng', line: 9 }),
  sniper: A('ballistic', 'BIDIK', 'TEMBAKAN MAUT', 5, 'jarak jauh, +20% kritikal', { mult: 1.45, aspd: 0.6, dmg: 'kin', crit: 0.2 }),
  grenade: A('explosive', 'GRANAT', 'HUJAN GRANAT', 3, 'lontaran granat, area kecil', { mult: 0.55, dmg: 'ldk', area: 0.9, lob: true }),
  rocket: A('explosive', 'ROKET', 'SALVO ROKET', 3.5, 'roket ledak area', { mult: 0.5, dmg: 'ldk', area: 1 }),
  missile: A('explosive', 'RUDAL KENDALI', 'RUDAL PEMBURU', 4, 'rudal pasti kena', { mult: 1.05, dmg: 'ldk', sure: true }),
  flamer: A('explosive', 'SEMBUR API', 'LIDAH API', 2, 'semburan api area', { mult: 0.55, dmg: 'ldk', area: 1 }),
  beam: A('energy', 'DENYUT BEAM', 'HEAVY BEAM', 3.5, 'Skill: isi daya 0.7 dtk lalu tembak beam tembus 1.6 dtk', { mult: 0.8, dmg: 'eng', channel: true }),
  pulse: A('energy', 'LASER DENYUT', 'RENTETAN LASER', 3.5, '2x denyut laser', { mult: 0.55, hits: 2, dmg: 'eng' }),
  plasma: A('energy', 'PLASMA', 'BOLA PLASMA', 3, 'bola plasma area kecil', { mult: 0.75, dmg: 'eng', area: 0.8 }),
  arc: A('energy', 'BUSUR LISTRIK', 'RANTAI PETIR', 2.5, 'petir melompat ke 2 musuh lain', { mult: 0.75, dmg: 'eng', chain: 2, stun: 0.1 }),
  junk: A('junk', 'PUKUL ASAL', 'PUKUL NGAWUR', 1, 'asal pukul', { mult: 0.85, dmg: 'kin', melee: true }),
};
export const RAM = { fam: 'melee', name: 'TABRAK', skn: 'TABRAK', range: 1, desc: 'tabrak pakai badan', mult: 0.8, dmg: 'kin', melee: true };
export const ARM_SKILL_X = 1.8;
// Damage types and enemy armour: each armour is weak to one type and tough against another.
export const DMG = {
  kin: { name: 'KINETIK', short: 'KIN', col: '#ffd34a' },
  eng: { name: 'ENERGI', short: 'ENR', col: '#45e3ff' },
  ldk: { name: 'LEDAK', short: 'LDK', col: '#ff8a3a' },
};
export const ARMOR = {
  ringan: { name: 'RINGAN', weak: 'kin', tough: 'eng' },
  lapis: { name: 'LAPIS', weak: 'ldk', tough: 'kin' },
  berat: { name: 'BERAT', weak: 'eng', tough: 'ldk' },
};
export const WEAK_X = 1.5, TOUGH_X = 0.6, STUN_X = 1.3;
export const typeMult = (dmg, armor) => (!dmg || !armor ? 1 : ARMOR[armor].weak === dmg ? WEAK_X : ARMOR[armor].tough === dmg ? TOUGH_X : 1);
export const SKILL_SLOTS = ['kanan', 'kiri', 'turret', 'modul'];
export const isShield = (it) => !!it && ARMS[it.kind]?.fam === 'shield';
export const skillPower = (tier) => 1 + 0.12 * TIER[tier].rank;
export function skillOf(item, asBasic = false) {
  const pow = skillPower(item.tier);
  if (item.slot === 'kiri' || item.slot === 'kanan') {
    const W = ARMS[item.kind] || ARMS.junk;
    if (asBasic) return { ...W, slot: item.slot, part: item.short, tier: item.tier, pow, cd: 0, basic: true, target: 'one', armKind: item.kind };
    const heavy = W.fam === 'shield' || W.channel || (W.mult >= 1.3);
    return { ...W, name: W.skn, slot: item.slot, part: item.short, tier: item.tier, pow, cd: heavy ? 2 : 1, mult: W.mult * ARM_SKILL_X, target: W.fam === 'shield' ? 'self' : 'one', arm: true, armKind: item.kind };
  }
  const table = SKILLS[item.slot];
  const sk = table[item.kind] || table.junk || Object.values(table)[0];
  return { ...sk, slot: item.slot, part: item.short, tier: item.tier, pow, cd: sk.cd || 0 };
}

// ---- missions --------------------------------------------------------------------------
// type changes the goal; kind changes cost, rewards and enemy line-up.
export const GOAL = {
  SERBU: { text: 'Hancurkan area musuh.' },
  BERTAHAN: { text: 'Bertahan 40 detik (atau hancurkan semua).' },
  INTAI: { text: 'Hancurkan KOMANDAN musuh.' },
  SABOTASE: { text: 'Ledakkan GENERATOR dalam 45 detik.' },
};
export const ROUND_LIMIT = 12;
// Enemy archetypes for the top-down battle: hp/atk weights, armour, row (0 front, 1 back) and
// real-time numbers in FOE_RT.
export const FOES = {
  drone: { name: 'DRONE', hp: 0.55, atk: 0.8, dodge: 0.15, size: 6, armor: 'ringan', row: 0, },
  trooper: { name: 'MECHA SERDADU', hp: 1, atk: 1, dodge: 0.05, size: 8, armor: 'lapis', row: 0, },
  tank: { name: 'TANK', hp: 1.5, atk: 1.1, dodge: 0, size: 10, armor: 'berat', row: 0, },
  arty: { name: 'ARTILERI', hp: 0.8, atk: 0.8, dodge: 0, size: 9, armor: 'lapis', row: 1, },
  cmdr: { name: 'KOMANDAN', hp: 1.8, atk: 1.2, dodge: 0.08, size: 10, armor: 'lapis', row: 1, target: true },
  gen: { name: 'GENERATOR', hp: 2.2, atk: 0, dodge: 0, size: 11, armor: 'berat', row: 1, target: true, still: true },
  boss: { name: 'FINAL BOSS', hp: 4.2, atk: 1.6, dodge: 0, size: 16, armor: 'berat', row: 0, boss: true },
  mini: { name: 'MINI BOS', hp: 3, atk: 1.35, dodge: 0.03, size: 13, armor: 'lapis', row: 0, boss: true },
  // v0.9: air and sea enemies (sea ones stay in the water columns)
  jet: { name: 'JET TEMPUR', hp: 0.6, atk: 1, dodge: 0.2, size: 7, armor: 'ringan', row: 1 },
  heli: { name: 'HELI SERBU', hp: 0.95, atk: 1, dodge: 0.1, size: 8, armor: 'lapis', row: 1 },
  gunboat: { name: 'KAPAL PATROLI', hp: 1.3, atk: 1.05, dodge: 0.03, size: 10, armor: 'lapis', row: 0 },
  frigate: { name: 'FREGAT', hp: 1.8, atk: 1.15, dodge: 0, size: 11, armor: 'berat', row: 1 },
  // v1.0: more enemy roles
  sniper: { name: 'PENEMBAK JITU', hp: 0.6, atk: 1.3, dodge: 0.08, size: 8, armor: 'ringan', row: 1 },
  brute: { name: 'PENGHANCUR', hp: 1.6, atk: 1.15, dodge: 0, size: 11, armor: 'berat', row: 0 },
  hover: { name: 'HOVER SERBU', hp: 0.8, atk: 0.95, dodge: 0.15, size: 8, armor: 'ringan', row: 0 },
};
// extra enemies that can show up in any route fight of a chapter (on top of the mission's own)
export const CH_FOES = { 1: ['trooper', 'jet', 'brute', 'hover'], 2: ['gunboat', 'sniper', 'hover', 'heli', 'brute'], 3: ['sniper', 'brute', 'hover', 'frigate', 'jet', 'heli'] };
export const CHAPTERS = [
  { no: 1, name: 'GERBANG HANGAR', biome: 'concrete', blurb: 'Musuh mulai menyusup ke sekitar pangkalan. Bersihkan jalur pasokan.' },
  { no: 2, name: 'SELAT KOTA MATI', biome: 'ruins', blurb: 'Kota pesisir jadi puing. Rebut jembatan dan putus jalur bahan bakar musuh.' },
  { no: 3, name: 'FRONT ARKTIK', biome: 'snow', blurb: 'Pertempuran terakhir di utara beku. Matikan satelit dan rebut benteng orbit.' },
];
// Diamonds for collecting stars in a chapter (max 15 per chapter).
export const STAR_GOALS = [{ need: 5, diamond: 20 }, { need: 10, diamond: 30 }, { need: 15, diamond: 50 }];
const KIND = {
  normal: { label: 'NORMAL', cost: 0, coin: 1, drop: 0.12, firstDiamond: 10 },
  elite: { label: 'ELIT', cost: 2, coin: 1.3, drop: 0.35, firstDiamond: 15 },
  boss: { label: 'BOS', cost: 4, coin: 1.6, drop: 0.5, firstDiamond: 30 },
};
export const KIND_INFO = KIND;
// [name, type, kind, enemy power, foes, story line]
const RAW = [
  [1, 'Patroli Gerbang Hangar', 'BERTAHAN', 'normal', ['drone', 'drone', 'trooper'], 'Drone pengintai berputar di atas gerbang. Tahan posisi sampai bala bantuan datang.'],
  [1, 'Sapu Ranjau Jalur 9', 'INTAI', 'normal', ['drone', 'cmdr', 'jet'], 'Ada yang menanam ranjau di jalur 9. Cari komandan regunya.'],
  [1, 'Sergap Konvoi Logistik', 'SERBU', 'elite', ['trooper', 'tank', 'gunboat'], 'Konvoi suplai musuh lewat malam ini, darat dan sungai. Hentikan semuanya.'],
  [1, 'Jaga Pos Radar Utara', 'BERTAHAN', 'normal', ['trooper', 'arty', 'heli', 'trooper'], 'Pos radar utara diserbu dari darat dan udara. Jangan sampai jatuh.'],
  [1, 'Putus Kabel Komando', 'SABOTASE', 'boss', ['trooper', 'gen', 'gunboat', 'boss'], 'Bos lapangan menjaga generator komando. Ledakkan generatornya.'],
  [2, 'Rebut Jembatan Selat', 'SERBU', 'normal', ['trooper', 'tank', 'gunboat'], 'Jembatan selat satu-satunya jalan ke kota. Rebut.'],
  [2, 'Intai Kota Mati', 'INTAI', 'normal', ['jet', 'cmdr', 'trooper', 'drone'], 'Komandan musuh bersembunyi di gedung runtuh.'],
  [2, 'Tahan Garis Merah', 'BERTAHAN', 'elite', ['tank', 'frigate', 'arty', 'trooper'], 'Garis merah tidak boleh tembus. Apa pun caranya.'],
  [2, 'Ledakkan Kilang Musuh', 'SABOTASE', 'normal', ['gunboat', 'gen', 'arty', 'heli'], 'Kilang ini mengisi bahan bakar seluruh armada musuh.'],
  [2, 'Gempur Pangkalan Pantai', 'SERBU', 'boss', ['frigate', 'boss', 'gunboat', 'jet'], 'Pangkalan pantai dijaga mecha raksasa dan armada kapal. Tumbangkan.'],
  [3, 'Kawal Konvoi Nuklir', 'BERTAHAN', 'normal', ['tank', 'heli', 'trooper', 'jet'], 'Konvoi nuklir lewat badai salju. Kawal sampai lolos.'],
  [3, 'Bayangan di Lembah Abu', 'INTAI', 'normal', ['trooper', 'cmdr', 'tank', 'heli'], 'Unit siluman musuh terlihat di lembah. Buru pemimpinnya.'],
  [3, 'Matikan Satelit Gerhana', 'SABOTASE', 'elite', ['tank', 'gen', 'frigate', 'jet'], 'Satelit Gerhana memandu rudal musuh. Matikan stasiun buminya.'],
  [3, 'Rebut Ibukota', 'SERBU', 'normal', ['tank', 'heli', 'arty', 'gunboat', 'trooper'], 'Ibukota utara. Bendera kita harus berkibar di sana.'],
  [3, 'Benteng Orbit Terakhir', 'SERBU', 'boss', ['tank', 'boss', 'frigate', 'heli'], 'Benteng terakhir Gerhana. Akhiri perang ini.'],
];
// v0.9: enemy power follows the expected squad power at that point of the campaign
// (more machines unlocked, higher levels), so every new mission is a real fight.
// Tuned with the balance sim (scratch sim9): an "expected" squad at that point wins about 2 of 3 first tries.
const ENEMY = [120, 135, 330, 350, 400, 560, 590, 650, 870, 960, 990, 1300, 1380, 1450, 1600];
export const enemyPower = (i) => ENEMY[i];
export const MISSIONS = RAW.map(([ch, name, type, kind, foes, story], i) => {
  const idx = RAW.slice(0, i).filter((r) => r[0] === ch).length + 1;
  const K = KIND[kind];
  // v1.3: energy cost cut (old 4..10 -> 3..6); rewards still follow the old scale (`base`)
  const base = 3 + ch + K.cost;
  const cost = 2 + Math.ceil(ch / 2) + K.cost / 2;
  return {
    i, id: `${ch}-${idx}`, ch, idx, name, type, kind, enemy: enemyPower(i), foes, story, cost,
    coin: Math.round(base * (8 + 3 * ch) * K.coin / 5) * 5,
    exp: Math.round(base * 15 * (1 + 0.5 * (ch - 1))),
    drop: K.drop, firstDiamond: K.firstDiamond,
    biome: CHAPTERS[ch - 1].biome,
  };
});
export const missionsOf = (ch) => MISSIONS.filter((m) => m.ch === ch);

// ---- mission route (map) -----------------------------------------------------------------
// A mission is a short route: at every fork the player picks one of two nodes, then the
// objective battle waits at the end. HP and OVERDRIVE carry over. Loot is only paid on a win.
export const NODE = {
  fight: { name: 'PATROLI MUSUH', short: 'PATROLI', desc: '3 gelombang musuh. Loot +8% koin.', col: '#ff6b6b', power: 0.26, size: 2, coin: 0.08 },
  elite: { name: 'SERGAPAN ELIT', short: 'ELIT', desc: '3 gelombang musuh kuat. Loot +20% koin, +15% peluang part, lalu pilih KARTU.', col: '#c27dff', power: 0.4, size: 3, coin: 0.2, drop: 0.15 },
  crate: { name: 'PETI SUPLAI', short: 'PETI', desc: 'Loot +10% koin atau amunisi OVERDRIVE +50.', col: '#ffd34a', coin: 0.1, od: 50 },
  repair: { name: 'BENGKEL LAPANGAN', short: 'BENGKEL', desc: 'Perbaiki semua mesin +35% HP. Mesin rusak hidup lagi.', col: '#5bff9b', heal: 0.35 },
  mini: { name: 'MINI BOS', short: 'MINI BOS', desc: '2 gelombang pengawal, lalu mini bos. Loot +30% koin, +20% peluang part, lalu pilih KARTU (lebih langka).', col: '#ff4d6a', power: 0.35, coin: 0.3, drop: 0.2 },
};
// v0.8b: every fight is a run of waves; HP and wrecks stay between waves (no reset).
export const WAVES = { fight: 3, elite: 3 };
export const FINAL_POWER = 1; // mission power the final-boss fight is built from
// v0.8: the route is spun, not chosen. Weights of the route wheel per mission kind.
export const ROUTE_WHEEL = {
  normal: [['fight', 40], ['crate', 20], ['elite', 18], ['repair', 16]],
  elite: [['fight', 34], ['elite', 24], ['crate', 20], ['repair', 16]],
  boss: [['fight', 30], ['elite', 28], ['crate', 20], ['repair', 16]],
};
export const routeWheel = (m) => ROUTE_WHEEL[m.kind] || ROUTE_WHEEL.normal;
// Route of a mission: N waypoints, unknown (null) until spun. The route grows with the
// campaign: missions 1-3 have 4 waypoints (+ final boss = 5 stops), every 3 missions add one.
// The middle waypoint is always a mini boss (set, not spun).
export const routeLength = (m) => Math.min(8, 4 + Math.floor(m.i / 3));
export function makeRoute(m) {
  const r = Array(routeLength(m)).fill(null);
  r[Math.floor(r.length / 2)] = 'mini';
  return r;
}
// Enemies get a little stronger the deeper the squad gets into the route.
export const depthK = (step) => 1 + 0.05 * step;
export function rollWeighted(rows, r = rand) {
  const total = rows.reduce((a, x) => a + (x.w ?? x[1]), 0);
  let v = r() * total;
  for (let i = 0; i < rows.length; i++) { v -= rows[i].w ?? rows[i][1]; if (v < 0) return i; }
  return rows.length - 1;
}
// Enemy line-up of a route fight: mission's regular enemies (no objective, no boss) plus drones.
export function skirmishFoes(m, kind, r = rand) {
  const pool = m.foes.filter((k) => !FOES[k].target && !FOES[k].boss);
  const list = [];
  const n = NODE[kind].size;
  const extra = CH_FOES[m.ch] || CH_FOES[1];
  for (let i = 0; i < n; i++) { const v = r(); list.push(pool.length && v < 0.55 ? pool[Math.floor(r() * pool.length)] : v < 0.82 ? extra[Math.floor(r() * extra.length)] : 'drone'); }
  if (kind === 'elite' && !list.includes('tank')) list[0] = m.ch > 1 ? 'tank' : 'trooper';
  return list;
}

// Waves of a route fight: [{ foes, enemy, type }]. The first wave is fought, the rest follow.
export function nodeWaves(m, kind, step = 0, r = rand) {
  const N = NODE[kind];
  const enemy = Math.round(m.enemy * N.power * depthK(step));
  if (kind === 'mini') {
    const esc = () => ({ foes: skirmishFoes(m, 'fight', r), enemy: Math.round(enemy * 0.8), type: 'SERBU' });
    return [esc(), esc(), { foes: ['mini', r() < 0.5 ? 'drone' : 'trooper'], enemy: Math.round(m.enemy * 0.6 * depthK(step)), type: 'SERBU' }];
  }
  return Array.from({ length: WAVES[kind] }, (_, i) => ({ foes: skirmishFoes(m, kind, r), enemy: Math.round(enemy * (1 + i * 0.1)), type: 'SERBU' }));
}
// Final fight: the mission's own objective, a second line, then the FINAL BOSS.
export function finalWaves(m, r = rand) {
  const p = m.enemy * FINAL_POWER * depthK(routeLength(m));
  const own = m.foes.filter((k) => !FOES[k].boss);
  return [
    { foes: own.length ? own : ['trooper', 'drone'], enemy: Math.round(p * 0.55), type: m.type },
    { foes: skirmishFoes(m, 'elite', r), enemy: Math.round(p * 0.4), type: 'SERBU' },
    { foes: ['boss', r() < 0.5 ? 'trooper' : 'drone', 'drone'], enemy: Math.round(p * 0.85), type: 'SERBU' },
  ];
}

// ---- MODE INFINITE (v1.3) ------------------------------------------------------------------
// One long fight, waves never stop. Enemy power follows a fixed curve (not the squad's power), so
// a stronger squad simply gets further and scores more: fair for the weekly leaderboard later.
// Every 5th wave a MINI BOS leads, every 10th the FINAL BOSS.
export const INF = { cost: 5, unlock: 5, base: 220, grow: 1.1 };
export const infPower = (n) => Math.round(INF.base * INF.grow ** (n - 1));
const INF_POOL = ['drone', 'trooper', 'tank', 'arty', 'jet', 'heli', 'sniper', 'brute', 'hover'];
export function infWave(n, r = rand) {
  const p = infPower(n);
  const pick = () => INF_POOL[Math.floor(r() * Math.min(INF_POOL.length, 4 + Math.floor(n / 3)))];
  const size = Math.min(6, 2 + Math.floor(n / 4));
  if (n % 10 === 0) return { foes: ['boss', pick(), pick()], enemy: Math.round(p * 1.6), type: 'SERBU' };
  if (n % 5 === 0) return { foes: ['mini', pick(), pick()], enemy: Math.round(p * 1.3), type: 'SERBU' };
  return { foes: Array.from({ length: size }, pick), enemy: p, type: 'SERBU' };
}
// rewards for a finished run
export const infReward = (score, wave) => ({ coin: Math.round(score / 80), exp: 15 * wave }); // ~300 koin / ~435 EXP at wave 29
// v1.3: every 10th wave cleared pays a milestone (n = 1 for wave 10, 2 for wave 20...).
// Coins, EXP and a part every run; the diamonds only once per milestone per week (no farming).
export const INF_STEP = 10;
// weekly leaderboard prizes, by final rank (claimed in-game the week after)
export const LB_REWARDS = [
  { from: 1, to: 1, diamond: 600, perk: 'EPISODE SPESIAL: mesin lu dibikinin video' },
  { from: 2, to: 2, diamond: 450, perk: 'EPISODE SPESIAL: mesin lu dibikinin video' },
  { from: 3, to: 3, diamond: 350, perk: 'EPISODE SPESIAL: mesin lu dibikinin video' },
  { from: 4, to: 5, diamond: 250, perk: 'Mesin lu dipamerin Atmin' },
  { from: 6, to: 10, diamond: 180, perk: 'Mesin lu dipamerin Atmin' },
  { from: 11, to: 20, diamond: 100 },
  { from: 21, to: 30, diamond: 60 },
];
export const lbPrize = (rank) => LB_REWARDS.find((r) => rank >= r.from && rank <= r.to) || null;
export const infMilestone = (n) => ({ coin: 150 * n, exp: 100 * n, diamond: 10, part: n % 3 === 0 ? 'good' : 'junk' });
// Monday-based week id, e.g. "2026-W49" (the weekly leaderboard key)
export function weekId(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}

export const TIER_KEYS = TIERS.map((t) => t.key);

// ---- auto-battle board (v0.6) ------------------------------------------------------------
// 6x8 board. The player deploys on the bottom three rows; enemies start on the top three.
export const BOARD = { cols: 6, rows: 8, deploy: [5, 6, 7] };
// Battle clock (seconds). BERTAHAN = survive, SABOTASE = destroy the generator in time.
export const TIME = { limit: 75, hold: 40, sabotage: 45 };
// Real-time numbers per enemy: range in cells, attacks per second, cells per second.
export const FOE_RT = {
  drone: { range: 2, aspd: 1.1, move: 1.7, r: 0.3, air: true },
  trooper: { range: 3, aspd: 0.8, move: 1.1, r: 0.35 },
  tank: { range: 1.6, aspd: 0.6, move: 0.8, r: 0.45 },
  arty: { range: 9, aspd: 0.33, move: 0, r: 0.4, splash: 1.1 },
  cmdr: { range: 3, aspd: 0.7, move: 0.9, r: 0.45, aura: 0.2 },
  gen: { range: 0, aspd: 0, move: 0, r: 0.5 },
  boss: { range: 1.8, aspd: 0.5, move: 0.7, r: 0.8, slam: 1.7 },
  mini: { range: 2.6, aspd: 0.6, move: 0.85, r: 0.65, slam: 1.3 },
  jet: { range: 2.5, aspd: 1, move: 2.2, r: 0.35, air: true },
  heli: { range: 3, aspd: 0.7, move: 1.3, r: 0.4, air: true },
  gunboat: { range: 3.5, aspd: 0.6, move: 1, r: 0.45, sea: true },
  frigate: { range: 5, aspd: 0.4, move: 0.7, r: 0.5, sea: true, splash: 0.9 },
  sniper: { range: 6.5, aspd: 0.35, move: 0.6, r: 0.38 },
  brute: { range: 1.2, aspd: 0.7, move: 1.25, r: 0.48, slam: 1.0 },
  hover: { range: 2.5, aspd: 0.9, move: 1.9, r: 0.4, hover: true },
};
// Movement speed (cells/s) by LEGS kind (sistem gerak).
export const LEG_MOVE = {
  biped: 1.2, digi: 1.6, spider: 1.1, quad: 1.0, mono: 1.3,
  crawl4: 0.7, crawl2: 0.85, siege: 1.0, half: 0.95,
  disc: 1.7, ring: 1.6, fans: 1.5, skirt: 1.4,
  jet: 2.0, vtol: 1.7, rotor: 1.6, prop: 1.5,
  screw: 1.0, wjet: 1.3, foil: 1.5,
  navalc: 0.8, crawlc: 0.7, hoverc: 1.1, airc: 1.2,
};
// Base combat shape per class: HP multiplier and body radius (cells).
export const CLASS_RT = {
  MECHA: { hp: 1.1, r: 0.42 },
  LANDSHIP: { hp: 1, r: 0.46 },
  HOVERCRAFT: { hp: 1.02, r: 0.42 },
  AIRCRAFT: { hp: 0.68, r: 0.4 },
  WARSHIP: { hp: 1.02, r: 0.45 },
  CARRIER: { hp: 0.96, r: 0.46, drone: 0.18 },
};
// Water columns of a mission board: always 2 columns (canal / strait / river), left or right
// side per mission, so a full squad of ships (5) always fits the 6 water deploy cells.
export function waterCols(m) {
  const n = 2;
  const left = hash(`w${m.id}`) % 2 === 0;
  return Array.from({ length: n }, (_, i) => (left ? i : BOARD.cols - n + i));
}
// Can a unit of this domain stand in this column?
export const canStand = (domain, col, water) => (domain === 'sea' ? water.includes(col) : domain === 'land' ? !water.includes(col) : true);
// Part skills fire from the energy bar in rotation; the cost replaces the old turn cooldown.
export const skillCost = (sk) => 60 + (sk.cd || 0) * 20;

// ---- roles (from the class/role roadmap) -------------------------------------------------
// Every role has an active skill (own cooldown, fires automatically) and a passive that changes combat.
export const ROLES = {
  TANKER: { col: '#45e3ff', active: 'AEGIS FIELD', act: 'Kubah 5 dtk menyerap damage ke kawan di dekatnya, kapasitas 30% HP.', passive: 'PELAT BERLAPIS', pas: 'Defense +15%.', cd: 18 },
  ASSASSIN: { col: '#c27dff', active: 'GHOST DRIVE', act: 'Kamuflase 3 dtk, melompat ke musuh HP terendah, serangan berikutnya 200%.', passive: 'WEAKPOINT HUNTER', pas: '+20% damage ke musuh yang sedang menyerang kawan lain.', cd: 14 },
  BRAWLER: { col: '#ff8a3a', active: 'BREAKER RUSH', act: 'Dash ke target, hantaman 220% + setrum 1 dtk.', passive: 'CLOSE QUARTERS', pas: 'Damage jarak dekat +15%.', cd: 12 },
  ARTILLERY: { col: '#ffd34a', active: 'SATURATION STRIKE', act: '3 zona salvo ditandai, jatuh 1 dtk kemudian, 130% per zona.', passive: 'SIEGE CALCULATION', pas: 'Radius ledakan +15%.', cd: 20 },
  MARKSMAN: { col: '#5bff9b', active: 'DEADEYE LOCK', act: 'Membidik 1 dtk lalu tembakan tembus 350% sepanjang garis.', passive: 'STABLE AIM', pas: 'Akurasi +20% saat diam (abaikan menghindar, +10% kritikal).', cd: 15 },
  SUPPORT: { col: '#9fffc4', active: 'REPAIR SWARM', act: 'Drone memulihkan kawan terlemah 20% HP selama 5 dtk.', passive: 'EFFICIENT REACTOR', pas: 'Kawan dalam 2 petak mengisi energi skill 10% lebih cepat.', cd: 20 },
  DISRUPTOR: { col: '#ff6bd6', active: 'EMP SNARE', act: 'Musuh di area target melambat 35% dan tidak bisa skill selama 3 dtk.', passive: 'SIGNAL LEECH', pas: 'Durasi debuff +20%.', cd: 16 },
  COMMANDER: { col: '#ffb36b', active: 'DEPLOY WING', act: 'Kerahkan 2 drone tempur selama 8 dtk.', passive: 'TACTICAL LINK', pas: 'Kawan dalam 2 petak akurasi +10%.', cd: 22 },
};
export const ROLE_KEYS = Object.keys(ROLES);
// v0.7: the role is its own spin (ROLE wheel), not derived from parts.
export const roleOf = (by) => by.role?.key || 'TANKER';
// Team synergy: 2 (and 3+) machines with the same role.
export const SYNERGY = {
  TANKER: { text: (n) => `Semua mesin defense +${n >= 3 ? 20 : 10}%.`, def: [0.1, 0.2] },
  ASSASSIN: { text: (n) => `Semua mesin kritikal +${n >= 3 ? 25 : 12}%.`, crit: [0.12, 0.25] },
  BRAWLER: { text: (n) => `Serangan jarak dekat menyerap ${n >= 3 ? 20 : 10}% damage jadi HP.`, steal: [0.1, 0.2] },
  ARTILLERY: { text: (n) => `Damage area +${n >= 3 ? 40 : 20}%.`, area: [0.2, 0.4] },
  MARKSMAN: { text: (n) => `Jangkauan +1 petak, damage +${n >= 3 ? 20 : 10}%.`, dmg: [0.1, 0.2] },
  SUPPORT: { text: (n) => `Semua mesin pulih ${n >= 3 ? 2 : 1}% HP per detik.`, regen: [0.01, 0.02] },
  DISRUPTOR: { text: (n) => `Musuh menyerang ${n >= 3 ? 25 : 12}% lebih lambat.`, slow: [0.12, 0.25] },
  COMMANDER: { text: (n) => `OVERDRIVE terisi ${n >= 3 ? 50 : 25}% lebih cepat.`, od: [0.25, 0.5] },
};
export function synergyOf(roles) {
  const n = {};
  roles.forEach((r) => { n[r] = (n[r] || 0) + 1; });
  return ROLE_KEYS.filter((k) => n[k] >= 2).map((k) => ({ key: k, n: n[k], lvl: n[k] >= 3 ? 1 : 0, text: SYNERGY[k].text(n[k]) }));
}

// ---- route cards (v0.9) ---------------------------------------------------------------------
// After an ELITE or MINI BOS fight the squad picks 1 of 3 cards; they last until the mission
// ends. 23 cards in 5 rarities: the rarer, the stronger. A mini boss rolls rarer cards.
export const CARD_TIERS = ['BIASA', 'LANGKA', 'EPIK', 'LEGENDA', 'MITOS'];
export const CARD_ODDS = {
  elite: { BIASA: 45, LANGKA: 30, EPIK: 16, LEGENDA: 7, MITOS: 2 },
  mini: { BIASA: 22, LANGKA: 32, EPIK: 26, LEGENDA: 14, MITOS: 6 },
};
const CD = (tier, name, desc, o = {}) => ({ tier, name, desc, ...o });
export const CARDS = {
  plate: CD('BIASA', 'PELAT DEPAN', 'Mesin di baris depan: damage diterima -20%.'),
  sniper: CD('BIASA', 'SARANG PENEMBAK', 'Mesin di baris belakang: damage +25%.'),
  sharp: CD('BIASA', 'AMUNISI TAJAM', 'Kritikal +12%.'),
  nano: CD('BIASA', 'NANO REPAIR', 'Semua mesin pulih 1% HP per detik.'),
  fix: CD('BIASA', 'PERBAIKAN TOTAL', 'Langsung pulihkan 40% HP semua mesin (sekali pakai).', { instant: true }),
  reactor: CD('BIASA', 'REAKTOR PANAS', 'Energi skill terisi 30% lebih cepat.'),
  rush: CD('LANGKA', 'SERBU KILAT', 'Gerak dan kecepatan serang +20%.'),
  shield: CD('LANGKA', 'PERISAI AWAL', 'Tiap tempur mulai dengan perisai 20% HP.'),
  tight: CD('LANGKA', 'FORMASI RAPAT', '+8% damage per kawan di petak sebelah (maks 3).'),
  surge: CD('LANGKA', 'LONJAKAN DAYA', 'OVERDRIVE terisi 40% lebih cepat.'),
  caliber: CD('LANGKA', 'KALIBER BESAR', 'Damage ke musuh LAPIS dan BERAT +25%.'),
  hunter: CD('LANGKA', 'PEMBURU LANGIT & LAUT', 'Damage ke musuh udara dan kapal +40%.'),
  boom: CD('EPIK', 'MESIN MELEDAK', 'Mesin yang hancur meledak: 300% ATK-nya ke musuh dalam 1.6 petak.'),
  vamp: CD('EPIK', 'BAJA VAMPIR', 'Semua damage mesinmu memulihkan 10% darinya jadi HP.'),
  exec: CD('EPIK', 'EKSEKUTOR', 'Damage +45% ke musuh yang HP-nya di bawah 30%.'),
  cmd: CD('EPIK', 'KOMANDO GANDA', 'Jeda skill ROLE -35%.'),
  thorns: CD('EPIK', 'DURI REAKTIF', '25% damage yang diterima dipantulkan ke penyerang.'),
  phoenix: CD('LEGENDA', 'BANGKIT LAGI', 'Mesin pertama yang hancur tiap tempur bangkit lagi dengan 50% HP.'),
  odstart: CD('LEGENDA', 'PEMICU OVERDRIVE', 'Tiap tempur mulai dengan OVERDRIVE +50%, damage OVERDRIVE +50%.'),
  missiles: CD('LEGENDA', 'HUJAN RUDAL', 'Tiap 4 detik rudal menghantam musuh acak: 150% ATK mesin terkuat.'),
  fury: CD('LEGENDA', 'AMUK', 'Semua damage +30%, damage diterima +10%.'),
  aegis: CD('MITOS', 'PERLINDUNGAN DEWA', 'Tiap gelombang baru: semua mesin pulih 30% HP dan dapat perisai 30% HP.'),
  doom: CD('MITOS', 'KIAMAT', 'OVERDRIVE: damage x2 dan menyetrum semua musuh 2.5 detik.'),
};
export const CARD_KEYS = Object.keys(CARDS);
// 3 different cards; each slot rolls a rarity, then a card of that rarity the squad lacks.
export function drawCards(have, kind = 'elite', r = rand) {
  const odds = CARD_ODDS[kind] || CARD_ODDS.elite;
  const ok = (k) => (CARDS[k].instant || !have.includes(k));
  const out = [];
  for (let n = 0; n < 3; n++) {
    let v = r() * 100, tier = 'BIASA';
    for (const t of CARD_TIERS) { v -= odds[t]; if (v < 0) { tier = t; break; } }
    let pool = CARD_KEYS.filter((k) => ok(k) && !out.includes(k) && CARDS[k].tier === tier);
    // nothing left in that rarity: step down, then up
    for (let d = 1; !pool.length && d < 5; d++) {
      for (const t of [CARD_TIERS[CARD_TIERS.indexOf(tier) - d], CARD_TIERS[CARD_TIERS.indexOf(tier) + d]]) {
        if (!pool.length && t) pool = CARD_KEYS.filter((k) => ok(k) && !out.includes(k) && CARDS[k].tier === t);
      }
    }
    if (!pool.length) break;
    out.push(pool[Math.floor(r() * pool.length)]);
  }
  return out;
}

// ---- sweep (v0.9) -------------------------------------------------------------------------
// A mission cleared with 3 stars can be swept: instant result, same energy cost, base coin,
// EXP and part chance (no first-clear bonus, no daily diamonds, no route loot).
export const SWEEP_STARS = 3;
export const SWEEP_MAX = 20;
