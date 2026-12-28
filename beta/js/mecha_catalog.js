// Centralized MECHA 7-Rarity & 175-Part Modular Catalog + Socket Manifest
// Scope: MECHA class modular parts (Body, Head, Right Arm, Left Arm, Legs).
// Drop rates & stat multipliers live here in one place for easy balancing.

export const MECHA_RARITIES = [
  { key: 'COMMON',    label: 'COMMON',    name: 'Common',    dropRate: 45.0, mult: 1.00, rank: 0, color: '#9aa4af', fill: '#3a424d', ink: '#e8eef5', op: 0.00, scrap: 6,    budget: 22, theme: 'Salvaged Industrial' },
  { key: 'UNCOMMON',  label: 'UNCOMMON',  name: 'Uncommon',  dropRate: 25.0, mult: 1.08, rank: 1, color: '#57d678', fill: '#1c4d2a', ink: '#d6ffe0', op: 0.03, scrap: 14,   budget: 25, theme: 'Factory Grade' },
  { key: 'RARE',      label: 'RARE',      name: 'Rare',      dropRate: 15.0, mult: 1.17, rank: 2, color: '#45a2ff', fill: '#173e6e', ink: '#dff0ff', op: 0.07, scrap: 32,   budget: 29, theme: 'Advanced Industrial' },
  { key: 'EPIC',      label: 'EPIC',      name: 'Epic',      dropRate: 8.0,  mult: 1.28, rank: 3, color: '#b774ff', fill: '#3c1e66', ink: '#f2e6ff', op: 0.13, scrap: 70,   budget: 34, theme: 'High Performance' },
  { key: 'LEGENDARY', label: 'LEGENDARY', name: 'Legendary', dropRate: 4.5,  mult: 1.40, rank: 4, color: '#ffb833', fill: '#5c3808', ink: '#fff0c2', op: 0.20, scrap: 160,  budget: 41, theme: 'Elite Engineering' },
  { key: 'MYTHIC',    label: 'MYTHIC',    name: 'Mythic',    dropRate: 2.0,  mult: 1.55, rank: 5, color: '#ff3b5c', fill: '#520c1a', ink: '#ffd6df', op: 0.30, scrap: 380,  budget: 50, theme: 'Experimental' },
  { key: 'APEX',      label: 'APEX',      name: 'Apex',      dropRate: 0.5,  mult: 1.75, rank: 6, color: '#7cf7ff', fill: '#0b2c38', ink: '#ffffff', op: 0.45, scrap: 950,  budget: 64, theme: 'Masterpiece' },
];

export const MECHA_RARITY = Object.fromEntries(MECHA_RARITIES.map((r) => [r.key, r]));

// Super Lucky Rakit rate overrides for MECHA modular slots (total = 100%).
export const MECHA_LUCKY_RATES = {
  COMMON: 16.0, UNCOMMON: 22.0, RARE: 24.0, EPIC: 18.0, LEGENDARY: 11.0, MYTHIC: 6.5, APEX: 2.5,
};

// The 5 core modular slots for MECHA (mapped to engine slot keys).
export const MECHA_CORE_SLOTS = [
  { key: 'lambung', label: 'BODY',      folder: 'body',  renderOrder: 40 },
  { key: 'kepala',  label: 'HEAD',      folder: 'head',  renderOrder: 50 },
  { key: 'kanan',   label: 'RIGHT ARM', folder: 'arm_r', renderOrder: 60 },
  { key: 'kiri',    label: 'LEFT ARM',  folder: 'arm_l', renderOrder: 70 },
  { key: 'rangka',  label: 'LEGS',      folder: 'legs',  renderOrder: 30 },
];
export const MECHA_CORE_SLOT_KEYS = MECHA_CORE_SLOTS.map((s) => s.key);

// Base stats per slot and part type (before applying rarity.mult).
// Chosen so every part type has a distinct tactical profile AND every rarity step increases stats cleanly.
export const PART_TYPE_BASE_STATS = {
  rangka: {
    biped:  { tembak: 6,  baja: 9,  lincah: 8,  energi: 5,  sub: 'BIPED' },
    digi:   { tembak: 6,  baja: 6,  lincah: 12, energi: 4,  sub: 'DIGITIGRADE' },
    quad:   { tembak: 7,  baja: 12, lincah: 5,  energi: 4,  sub: 'QUADRUPED' },
    spider: { tembak: 8,  baja: 7,  lincah: 6,  energi: 7,  sub: 'SPIDER' },
    mono:   { tembak: 5,  baja: 6,  lincah: 10, energi: 7,  sub: 'MONOPOD' },
  },
  lambung: {
    Standard: { tembak: 7, baja: 11, lincah: 7,  energi: 7 },
    Heavy:    { tembak: 6, baja: 16, lincah: 4,  energi: 6 },
    Light:    { tembak: 7, baja: 7,  lincah: 12, energi: 6 },
    Core:     { tembak: 7, baja: 8,  lincah: 5,  energi: 12 },
    Compact:  { tembak: 7, baja: 10, lincah: 9,  energi: 6 },
  },
  kepala: {
    Visor:    { tembak: 9,  baja: 5,  lincah: 6, energi: 4 },
    Helmet:   { tembak: 5,  baja: 10, lincah: 5, energi: 4 },
    Cyclops:  { tembak: 10, baja: 4,  lincah: 4, energi: 6 },
    Angular:  { tembak: 6,  baja: 5,  lincah: 9, energi: 4 },
    Sentinel: { tembak: 6,  baja: 7,  lincah: 5, energi: 6 },
  },
  kanan: {
    Standard:   { tembak: 12, baja: 6,  lincah: 6,  energi: 4, combatKind: 'cannon' },
    Heavy:      { tembak: 14, baja: 8,  lincah: 3,  energi: 3, combatKind: 'rail' },
    Light:      { tembak: 11, baja: 4,  lincah: 9,  energi: 4, combatKind: 'pulse' },
    Industrial: { tembak: 12, baja: 7,  lincah: 4,  energi: 5, combatKind: 'drill' },
    Reinforced: { tembak: 11, baja: 9,  lincah: 4,  energi: 4, combatKind: 'gatling' },
  },
  kiri: {
    Standard:   { tembak: 7,  baja: 9,  lincah: 6,  energi: 4, combatKind: 'shield',  form: 'kite-shield' },
    Heavy:      { tembak: 5,  baja: 13, lincah: 3,  energi: 5, combatKind: 'shield',  form: 'tower-shield' },
    Light:      { tembak: 9,  baja: 5,  lincah: 9,  energi: 3, combatKind: 'blade',   form: 'blade-arm' },
    Industrial: { tembak: 9,  baja: 8,  lincah: 5,  energi: 4, combatKind: 'claw',    form: 'pincer-claw' },
    Reinforced: { tembak: 5,  baja: 11, lincah: 4,  energi: 6, combatKind: 'eshield', form: 'bulwark-fold' },
  },
};

// Standardized pixel-space pivots & attachment sockets (in 1:1 logical pixels; y=0 is ground line, -y is up).
// Every leg type anchors its feet flush on groundY so all 5 leg shapes align cleanly on the ground.
export const SOCKET_LAYOUT = {
  rangka: {
    biped:  { size: [40, 26], pivot: [20, 26], groundY: 26, attachments: { body: [0, -21] } },
    digi:   { size: [42, 27], pivot: [21, 27], groundY: 27, attachments: { body: [1, -22] } },
    quad:   { size: [48, 23], pivot: [24, 23], groundY: 23, attachments: { body: [0, -18] } },
    spider: { size: [52, 22], pivot: [26, 22], groundY: 22, attachments: { body: [0, -17] } },
    mono:   { size: [34, 25], pivot: [17, 25], groundY: 25, attachments: { body: [0, -20] } },
  },
  lambung: {
    Standard: { size: [34, 24], pivot: [17, 22], attachments: { head: [2, -18], rightArm: [11, -13], leftArm: [-10, -13], turret: [-6, -19], back: [-12, -16], side: [0, -10] } },
    Heavy:    { size: [38, 26], pivot: [19, 24], attachments: { head: [2, -20], rightArm: [13, -14], leftArm: [-12, -14], turret: [-7, -21], back: [-14, -17], side: [0, -11] } },
    Light:    { size: [30, 22], pivot: [15, 20], attachments: { head: [2, -17], rightArm: [9,  -12], leftArm: [-9,  -12], turret: [-5, -18], back: [-10, -15], side: [0, -9] } },
    Core:     { size: [34, 24], pivot: [17, 22], attachments: { head: [2, -19], rightArm: [11, -13], leftArm: [-11, -13], turret: [-6, -20], back: [-12, -16], side: [0, -10] } },
    Compact:  { size: [32, 21], pivot: [16, 19], attachments: { head: [2, -16], rightArm: [10, -11], leftArm: [-10, -11], turret: [-5, -17], back: [-11, -14], side: [0, -8] } },
  },
  kepala: {
    Visor:    { size: [20, 15], pivot: [9, 13],  attachments: { topAcc: [0, -11] } },
    Helmet:   { size: [20, 16], pivot: [9, 14],  attachments: { topAcc: [0, -12] } },
    Cyclops:  { size: [20, 15], pivot: [9, 13],  attachments: { topAcc: [0, -11] } },
    Angular:  { size: [22, 16], pivot: [10, 14], attachments: { topAcc: [0, -12] } },
    Sentinel: { size: [20, 16], pivot: [9, 14],  attachments: { topAcc: [0, -12] } },
  },
  kanan: {
    Standard:   { size: [30, 18], pivot: [5, 6], attachments: { muzzle: [24, 2] } },
    Heavy:      { size: [34, 20], pivot: [6, 7], attachments: { muzzle: [27, 2] } },
    Light:      { size: [28, 16], pivot: [5, 6], attachments: { muzzle: [22, 2] } },
    Industrial: { size: [32, 18], pivot: [5, 6], attachments: { muzzle: [26, 2] } },
    Reinforced: { size: [32, 20], pivot: [6, 7], attachments: { muzzle: [25, 2] } },
  },
  kiri: {
    Standard:   { size: [20, 26], pivot: [13, 6], attachments: { shieldFace: [-8, 8] } },
    Heavy:      { size: [22, 30], pivot: [14, 7], attachments: { shieldFace: [-9, 10] } },
    Light:      { size: [22, 24], pivot: [13, 6], attachments: { shieldFace: [-9, 8] } },
    Industrial: { size: [24, 24], pivot: [15, 6], attachments: { shieldFace: [-11, 7] } },
    Reinforced: { size: [22, 28], pivot: [14, 6], attachments: { shieldFace: [-9, 9] } },
  },
};

// 5 canonical archetype slots repeated across every rarity's 5 series.
const ARCHETYPES = [
  { bodyType: 'Standard', headType: 'Visor',    legType: 'biped',  armType: 'Standard' },
  { bodyType: 'Heavy',    headType: 'Helmet',   legType: 'digi',   armType: 'Heavy' },
  { bodyType: 'Light',    headType: 'Cyclops',  legType: 'quad',   armType: 'Light' },
  { bodyType: 'Core',     headType: 'Angular',  legType: 'spider', armType: 'Industrial' },
  { bodyType: 'Compact',  headType: 'Sentinel', legType: 'mono',   armType: 'Reinforced' },
];

// Full 35-series Design Catalog (7 rarities x 5 series = 35 series x 5 slots = 175 parts).
export const MECHA_SERIES = [
  // COMMON — Salvaged Industrial
  { rarity: 'COMMON', idx: 0, series: 'Salvage',   body: 'Welded Box Torso',       head: 'Slit Visor',            legs: 'Straight-Knee Biped', arms: 'Exposed-Joint Arms' },
  { rarity: 'COMMON', idx: 1, series: 'Rivet',     body: 'Riveted Heavy Torso',    head: 'Bolted Helmet',         legs: 'Wide-Joint Digi',     arms: 'Thick-Plated Arms' },
  { rarity: 'COMMON', idx: 2, series: 'Patchwork', body: 'Thin-Plate Torso',       head: 'Round Lens Head',       legs: 'Narrow Quad',         arms: 'Slim-Frame Arms' },
  { rarity: 'COMMON', idx: 3, series: 'Scrap',     body: 'Open-Core Torso',        head: 'Angular Plate Head',    legs: 'Open-Frame Spider',   arms: 'Piston Frame Arms' },
  { rarity: 'COMMON', idx: 4, series: 'Weld',      body: 'Compact Box Torso',      head: 'Inset Sentinel Helm',   legs: 'Short-Stem Mono',     arms: 'Braced Arms' },

  // UNCOMMON — Factory Grade
  { rarity: 'UNCOMMON', idx: 0, series: 'Forge',   body: 'Panelled Torso',         head: 'Clean Slit Visor',      legs: 'Panelled Biped',      arms: 'Segmented Arms' },
  { rarity: 'UNCOMMON', idx: 1, series: 'Alloy',   body: 'Rounded Heavy Torso',    head: 'Rounded Helmet',        legs: 'Curved Digi',         arms: 'Rounded Heavy Arms' },
  { rarity: 'UNCOMMON', idx: 2, series: 'Temper',  body: 'Tapered Light Torso',    head: 'Recessed Lens Head',    legs: 'Slim Quad',           arms: 'Tapered Arms' },
  { rarity: 'UNCOMMON', idx: 3, series: 'Foundry', body: 'Framed Core Torso',      head: 'Beveled Angular Head',  legs: 'Braced Spider',       arms: 'Enclosed Piston Arms' },
  { rarity: 'UNCOMMON', idx: 4, series: 'Anvil',   body: 'Chamfered Compact Torso',head: 'Plated Sentinel Helm',  legs: 'Wide-Foot Mono',      arms: 'Ribbed Arms' },

  // RARE — Advanced Industrial
  { rarity: 'RARE', idx: 0, series: 'Sentinel',    body: 'Sloped Armor Torso',     head: 'Twin Slit Visor',       legs: 'Layered Biped',       arms: 'Layered Arms' },
  { rarity: 'RARE', idx: 1, series: 'Specter',     body: 'Overlapping Heavy Torso',head: 'Faceted Helmet',        legs: 'Swept Digi',          arms: 'Overlapping Heavy Arms' },
  { rarity: 'RARE', idx: 2, series: 'Vortex',      body: 'Ridge Light Torso',      head: 'Recessed Cyclops Lens', legs: 'Segmented Quad',      arms: 'Ridged Light Arms' },
  { rarity: 'RARE', idx: 3, series: 'Strider',     body: 'Ringed Core Torso',      head: 'Chiseled Angular Head', legs: 'Jointed Spider',      arms: 'Exposed Piston Arms' },
  { rarity: 'RARE', idx: 4, series: 'Bulwark',     body: 'Stepped Compact Torso',  head: 'Brow-Plated Helm',      legs: 'Reinforced Mono',     arms: 'Braced Armor Arms' },

  // EPIC — High Performance
  { rarity: 'EPIC', idx: 0, series: 'Bastion',     body: 'V-Shaped Torso',         head: 'V-Shaped Visor',        legs: 'Flared Biped',        arms: 'Flared Arms' },
  { rarity: 'EPIC', idx: 1, series: 'Phantom',     body: 'Swept Heavy Torso',      head: 'Crested Helmet',        legs: 'Swept-Back Digi',     arms: 'Curved Heavy Arms' },
  { rarity: 'EPIC', idx: 2, series: 'Striker',     body: 'Blade-Ridge Light Torso',head: 'Narrow Cyclops Head',   legs: 'Tapered Quad',        arms: 'Streamlined Arms' },
  { rarity: 'EPIC', idx: 3, series: 'Pulse',       body: 'Segmented Core Torso',   head: 'Faceted Angular Head',  legs: 'Articulated Spider',  arms: 'Ringed Piston Arms' },
  { rarity: 'EPIC', idx: 4, series: 'Surge',       body: 'Wedge Compact Torso',    head: 'Raised-Brow Helm',      legs: 'Split-Foot Mono',     arms: 'Layered Reinforced Arms' },

  // LEGENDARY — Elite Engineering
  { rarity: 'LEGENDARY', idx: 0, series: 'Titan',     body: 'Broad Layered Torso',  head: 'Crown-Ridge Visor',     legs: 'Broad-Plated Biped',  arms: 'Broad Armor Arms' },
  { rarity: 'LEGENDARY', idx: 1, series: 'Aegis',     body: 'Curved Heavy Torso',   head: 'Sealed Ridge Helmet',   legs: 'Armored Digi',        arms: 'Curved Heavy Arms' },
  { rarity: 'LEGENDARY', idx: 2, series: 'Leviathan', body: 'Swept Ridge Torso',    head: 'Deep-Set Cyclops Head', legs: 'Arched Quad',         arms: 'Tapered Light Arms' },
  { rarity: 'LEGENDARY', idx: 3, series: 'Colossus',  body: 'Recessed Core Torso',  head: 'Faceted Crest Head',    legs: 'Reinforced Spider',   arms: 'Precision Frame Arms' },
  { rarity: 'LEGENDARY', idx: 4, series: 'Vanguard',  body: 'Stepped Compact Torso',head: 'Raised-Rim Helm',       legs: 'Wide-Base Mono',      arms: 'Overlapping Armor Arms' },

  // MYTHIC — Experimental
  { rarity: 'MYTHIC', idx: 0, series: 'Eclipse',   body: 'Crescent-Ridge Torso',   head: 'Crescent Visor',        legs: 'Curved Biped',        arms: 'Curved Armor Arms' },
  { rarity: 'MYTHIC', idx: 1, series: 'Astral',    body: 'Swept Layered Torso',    head: 'Floating-Ridge Helmet', legs: 'Swept Digi',          arms: 'Swept Heavy Arms' },
  { rarity: 'MYTHIC', idx: 2, series: 'Nebula',    body: 'Faceted Light Torso',    head: 'Halo-Rim Cyclops Head', legs: 'Faceted Quad',        arms: 'Faceted Light Arms' },
  { rarity: 'MYTHIC', idx: 3, series: 'Ether',     body: 'Luminous Core Torso',    head: 'Inlaid Angular Head',   legs: 'Segmented Spider',    arms: 'Inlaid Frame Arms' },
  { rarity: 'MYTHIC', idx: 4, series: 'Nova',      body: 'Radiant Compact Torso',  head: 'Radiant Sentinel Helm', legs: 'Ringed Mono',         arms: 'Inlaid Reinforced Arms' },

  // APEX — Masterpiece
  { rarity: 'APEX', idx: 0, series: 'Sovereign',   body: 'Crowned Layered Torso',  head: 'Crowned Visor',          legs: 'Regal-Plated Biped',  arms: 'Crown-Ridge Arms' },
  { rarity: 'APEX', idx: 1, series: 'Zenith',      body: 'Arch Heavy Torso',       head: 'Sculpted Ridge Helmet',  legs: 'Arched Digi',         arms: 'Sculpted Heavy Arms' },
  { rarity: 'APEX', idx: 2, series: 'Paragon',     body: 'Faceted Light Torso',    head: 'Prism-Rim Cyclops Head', legs: 'Prism-Plated Quad',   arms: 'Precision Light Arms' },
  { rarity: 'APEX', idx: 3, series: 'Ascendant',   body: 'Halo-Core Torso',        head: 'Sculpted Angular Head',  legs: 'Halo-Joint Spider',   arms: 'Inlaid Frame Arms' },
  { rarity: 'APEX', idx: 4, series: 'Origin',      body: 'Concentric Compact Torso',head: 'Concentric Sentinel Helm',legs: 'Concentric Mono',   arms: 'Sculpted Reinforced Arms' },
];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function formatPartName(rarityName, series, desc, slotKey) {
  if (slotKey === 'lambung') return `${rarityName} ${series} ${desc}`;
  if (slotKey === 'kepala') {
    const hasHeadWord = /(Head|Helmet|Helm)$/i.test(desc);
    return hasHeadWord ? `${rarityName} ${series} ${desc}` : `${rarityName} ${series} ${desc} Head`;
  }
  if (slotKey === 'rangka') return `${rarityName} ${series} ${desc} Legs`;
  if (slotKey === 'kanan') return `${rarityName} ${series} ${desc.replace(/\s*Arms$/i, '')} Right Arm`;
  if (slotKey === 'kiri') return `${rarityName} ${series} ${desc.replace(/\s*Arms$/i, '')} Left Arm`;
  return `${rarityName} ${series} ${desc}`;
}

function scaleStats(base, mult) {
  return {
    tembak: Math.round(base.tembak * mult),
    baja: Math.round(base.baja * mult),
    lincah: Math.round(base.lincah * mult),
    energi: Math.round(base.energi * mult),
  };
}

// Build the complete 175-part manifest & per-slot pools (35 parts per slot).
export const MECHA_PARTS = [];
export const MECHA_PART_BY_ID = {};
export const MECHA_POOLS = { lambung: [], kepala: [], kanan: [], kiri: [], rangka: [] };

const SERIES_PER_RARITY = 5;

for (const entry of MECHA_SERIES) {
  const rar = MECHA_RARITY[entry.rarity];
  const arch = ARCHETYPES[entry.idx];
  const partWeight = rar.dropRate / SERIES_PER_RARITY; // 9%, 5%, 3%, 1.6%, 0.9%, 0.4%, 0.1%
  const serSlug = slug(entry.series);

  const defs = [
    { slot: 'lambung', folder: 'body',  partType: arch.bodyType, desc: entry.body, renderOrder: 40 },
    { slot: 'kepala',  folder: 'head',  partType: arch.headType, desc: entry.head, renderOrder: 50 },
    { slot: 'kanan',   folder: 'arm_r', partType: arch.armType,  desc: entry.arms, renderOrder: 60 },
    { slot: 'kiri',    folder: 'arm_l', partType: arch.armType,  desc: entry.arms, renderOrder: 70 },
    { slot: 'rangka',  folder: 'legs',  partType: arch.legType,  desc: entry.legs, renderOrder: 30 },
  ];

  for (const d of defs) {
    const id = `mecha-${d.folder}-${serSlug}`;
    const base = PART_TYPE_BASE_STATS[d.slot][d.partType];
    const layout = SOCKET_LAYOUT[d.slot][d.partType];
    const name = formatPartName(rar.name, entry.series, d.desc, d.slot);
    const short = entry.series.toUpperCase();
    const item = {
      id,
      name,
      short,
      slot: d.slot,
      cls: 'MECHA',
      mechaPart: true,
      tier: rar.key,
      rarity: rar.key,
      rarityName: rar.name,
      rarityRank: rar.rank,
      series: entry.series,
      seriesIdx: entry.idx,
      partType: d.partType,
      visualDesc: d.desc,
      kind: base.combatKind || d.partType,
      ...(base.sub ? { sub: base.sub } : {}),
      ...(base.form ? { form: base.form } : {}),
      w: partWeight,
      stats: scaleStats(base, rar.mult),
      sprite: `assets/parts/${d.folder}/${id}.png`,
      size: layout.size,
      pivot: layout.pivot,
      ...(layout.groundY != null ? { groundY: layout.groundY } : {}),
      attachments: layout.attachments,
      renderOrder: d.renderOrder,
    };
    MECHA_PARTS.push(item);
    MECHA_PART_BY_ID[id] = item;
    MECHA_POOLS[d.slot].push(item);
  }
}

// Sort pools rarest -> commonest so gacha wheel order matches existing wheels visually.
for (const k of MECHA_CORE_SLOT_KEYS) {
  MECHA_POOLS[k].sort((a, b) => b.rarityRank - a.rarityRank || a.seriesIdx - b.seriesIdx);
}

// Centralized weighted sampling:
// Step 1: Roll rarity using exact drop rates (sum = 100%).
// Step 2: Uniformly pick 1 of 5 series within that rarity (20% each).
export function rollMechaRarity(rng = Math.random, rateMap = null) {
  const weights = MECHA_RARITIES.map((r) => (rateMap ? rateMap[r.key] : r.dropRate));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < MECHA_RARITIES.length; i++) {
    r -= weights[i];
    if (r < 0) return MECHA_RARITIES[i];
  }
  return MECHA_RARITIES[MECHA_RARITIES.length - 1];
}

export function rollMechaPart(slotKey, { rng = Math.random, lucky = false, minRank = 0 } = {}) {
  const pool = MECHA_POOLS[slotKey];
  if (!pool) throw new Error(`Unknown MECHA slot: ${slotKey}`);
  const allowed = MECHA_RARITIES.filter((r) => r.rank >= minRank);
  const rates = lucky ? MECHA_LUCKY_RATES : null;
  const total = allowed.reduce((a, r) => a + (rates ? rates[r.key] : r.dropRate), 0);
  let roll = rng() * total;
  let pickedRarity = allowed[allowed.length - 1];
  for (const r of allowed) {
    roll -= rates ? rates[r.key] : r.dropRate;
    if (roll < 0) { pickedRarity = r; break; }
  }
  const candidates = pool.filter((it) => it.rarity === pickedRarity.key);
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[idx];
}

// Manifest summary exported for tooling & inspection.
export const MECHA_MANIFEST = {
  version: '9.0',
  rarities: MECHA_RARITIES,
  slots: MECHA_CORE_SLOTS,
  totalParts: MECHA_PARTS.length,
  partsPerSlot: MECHA_POOLS.lambung.length,
  parts: MECHA_PARTS,
};
