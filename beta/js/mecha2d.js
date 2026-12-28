// v8.1 TRUE PIXEL-MATRIX MECHA & AURA ENGINE (js/mecha2d.js)
// v8.1: all 6 classes are pixel matrices; auras are crisp low-alpha floor rims that never cross the body.
// Authentic 64x60 low-res pixel-cluster art (NO boxy geometric primitives for Mecha!):
// - Palette-indexed ASCII pixel-art matrices for modular Heavy Mecha parts:
//   Back Thruster Wings, Dorsal Siege Mortar (coiled glowing bore), Hunched Weathered Torso
//   with olive/rust camo grime & bolted chest hatch, Articulated 3/4 Legs with exposed skeleton,
//   curved glowing power cables, gleaming chrome hydraulic pistons, bolted glowing-X knee shields,
//   Twin-Block Hydraulic Left Arm, and Massive Quad-Barrel Glowing Rotary Cannon (+ modular weapons!)
// - Dynamic paint/reactor/trim re-paletting + offscreen sprite caching for crisp 60fps performance

import { artReady, drawMechaArt, mechaTop, mechaFit, restShift, onShow, PER_SCALE } from './mecha_art.js?v=15';
import { EVENT_ART } from './event_art.js?v=3';
import { drawAcc, visibleAcc } from './acc_art.js?v=8';
import { landReady, drawLandArt, landTop, landFit } from './land_art.js?v=12';
import { hoverReady, drawHoverArt, hoverTop, hoverFit } from './hover_art.js?v=6';
import { warReady, drawWarArt, warTop, warFit } from './war_art.js?v=5';
import { airReady, drawAirArt, airTop, airFit } from './air_art.js?v=4';
import { carReady, drawCarArt, carTop, carFit } from './car_art.js?v=3';

// Classes drawn from the new sprites: { draw, top (height in px), fit (portrait) }; undefined = older pixel matrices.
const ART_OF = { ...(artReady && { MECHA: { draw: drawMechaArt, top: mechaTop, fit: mechaFit } }), ...(landReady && { LANDSHIP: { draw: drawLandArt, top: landTop, fit: landFit } }), ...(hoverReady && { HOVERCRAFT: { draw: drawHoverArt, top: hoverTop, fit: hoverFit } }), ...(warReady && { WARSHIP: { draw: drawWarArt, top: warTop, fit: warFit } }), ...(airReady && { AIRCRAFT: { draw: drawAirArt, top: airTop, fit: airFit } }), ...(carReady && { CARRIER: { draw: drawCarArt, top: carTop, fit: carFit } }) };
// a class whose drawing comes from its own file (sub_art.js); the tournament page never loads it
export function addClassArt(cls, art, element) { ART_OF[cls] = art; ELEMENT[cls] = element; CLASS_SPAN[cls] = 34; }
export const artFor = (by) => by?.event ? EVENT_ART : ART_OF[by?.kelas?.key || 'MECHA'];

export const RANK_NAME = ['REKRUT', 'VETERAN', 'ELIT', 'ACE', 'TITAN'];
export const levelOfRank = (rank) => 4 + Math.max(0, Math.min(4, rank || 0));
export const auraLevel = (a) => levelOfRank(a?.rank);
export const ELEMENT = { MECHA: 'fire', LANDSHIP: 'earth', AIRCRAFT: 'electric', HOVERCRAFT: 'wind', WARSHIP: 'water', CARRIER: 'void' };
export const ELEMENTS = ['fire', 'electric', 'water', 'wind', 'earth', 'void'];
export const ELEMENT_NAME = { fire: 'API', electric: 'PETIR', water: 'AIR', wind: 'ANGIN', earth: 'BUMI', void: 'VOID' };

export const GRADE_ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD', 'EVENT', 'SOVEREIGN'];
export const GRADE_COL = {
  F: '#ff8a8a', E: '#e0926a', D: '#c9b38a', C: '#e6edf2', B: '#5bff9b', A: '#45c8ff',
  S: '#ff8fd0', SS: '#ffcf5a', SSS: '#4f86ff', 'SSS+': '#ff4d6a', EX: '#2ff5d8', 'EX+': '#8afff0', GOD: '#f1ecff', EVENT: '#ff5cf0', SOVEREIGN: '#ffc24a',
};
export const GRADE_ACC = {
  F: '#ffd0d0', E: '#ffd0a0', D: '#fff0c0', C: '#9fd8ff', B: '#d8ff6a', A: '#ffffff',
  S: '#ffd0f0', SS: '#ff8a3a', SSS: '#cfeaff', 'SSS+': '#ffc83a', EX: '#ffffff', 'EX+': '#c27dff', GOD: '#ffc83a', EVENT: '#5cf7ff', SOVEREIGN: '#ff2444',
};
export const ACC_NAME = {
  F: 'BAUT MELAYANG', E: 'ASAP PANAS', D: 'SINYAL RADIO', C: 'DRONE PENGAWAL', B: 'LENCANA HOLO', A: 'BINTANG ORBIT',
  S: 'CAKRAM SURYA', SS: 'MAHKOTA DURI', SSS: 'NAGA PETIR', 'SSS+': 'PEDANG + MAHKOTA ES', EX: 'SIGIL ORBIT', 'EX+': 'SAYAP IBLIS', GOD: 'SAYAP ARKANA + CAKRAM SURYA', SOVEREIGN: 'SERAFIM BAJA',
};

const TIER_RANK = { RONGSOK: 0, BIASA: 1, LANGKA: 2, EPIK: 3, LEGENDA: 4, MITOS: 5, OMEGA: 5, UNREAL: 6, UNBOUND: 7 };
const gradeIdx = (g) => Math.max(0, GRADE_ORDER.indexOf(GRADE_COL[g] ? g : 'C'));

// ---- HUE-SHIFTED WEATHERED INDUSTRIAL METALLIC PALETTE ----
function hexToRgb(hex) {
  const s = (hex || '#607482').replace('#', '');
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbStr(r, g, b) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}
function mix(h1, h2, t) {
  const [r1, g1, b1] = hexToRgb(h1), [r2, g2, b2] = hexToRgb(h2);
  return rgbStr(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
function shadeCool(hex, k) {
  const [r, g, b] = hexToRgb(hex);
  return rgbStr(r * k + 10 * (1 - k) * 0.55, g * k + 16 * (1 - k) * 0.55, b * k + 28 * (1 - k) * 0.72);
}

// Palettes are memoized by their inputs so the same paint returns the same object every frame:
// stampGrid's sprite cache is keyed on that object (v8.4 perf).
const palCache = new Map();
function paletteOf(by = {}, foe = false) {
  const cat = by.cat || {};
  const main = foe ? (cat.color || '#6a3038') : (cat.color || '#5e7382');
  const dark = foe ? '#1b1116' : (cat.color2 || shadeCool(main, 0.34));
  const trim = foe ? '#e63946' : (cat.trim || by.blok?.color || '#d9a438');
  const coreRank = TIER_RANK[by.reaktor?.tier] ?? 2;
  const pk = `${foe ? 1 : 0}|${main}|${dark}|${trim}|${coreRank}`;
  const hit = palCache.get(pk);
  if (hit) return hit;
  const pal = buildPalette(main, dark, trim, coreRank, foe);
  if (palCache.size > 400) palCache.delete(palCache.keys().next().value);
  palCache.set(pk, pal);
  return pal;
}
function buildPalette(main, dark, trim, coreRank, foe) {
  // Punchy high-contrast emissive glow (crimson-red for hostile or Mythic, cyan/gold/violet per core!)
  const glow = foe
    ? '#f0222e'
    : coreRank >= 6 ? '#4fffe8'
    : coreRank >= 5 ? '#ff2a55'
    : coreRank >= 4 ? '#ff9f1c'
    : coreRank >= 3 ? '#ff334b'
    : '#ef233c';
  const spec = mix(main, '#e4f0f8', 0.64);
  const hi = mix(main, '#bfd3e0', 0.36);
  const mid = shadeCool(main, 0.72);
  const lo = shadeCool(main, 0.44);
  const grime = mix(main, '#736544', 0.52);
  const grimeLo = mix(main, '#4a412d', 0.60);
  const glowLo = shadeCool(glow, 0.38);
  const glowHi = mix(glow, '#ffffff', 0.62);
  const trimHi = mix(trim, '#fff5cc', 0.45);
  const trimLo = shadeCool(trim, 0.48);

  // Character-to-color lookup table for our Pixel-Matrix Rasterizer!
  const map = {
    k: '#07090e',            // crisp black ink outline
    '0': '#161d26',          // deep mechanical inner cavity / skeleton
    '1': lo,                 // dark recessed steel shadow
    '2': mid,                // shadowed armor mid-tone
    '3': main,               // primary armor steel
    '4': hi,                 // lit upper armor bevel
    '5': spec,               // crisp bright specular edge / mortar rim
    g: grime,                // weathered olive/khaki camo smudge
    h: grimeLo,              // dark rust/oil grime cluster
    p: '#e8f4fa',            // gleaming chrome hydraulic piston rod
    q: '#7d92a3',            // piston cylinder metal
    r: glowLo,               // pixel-bloom dark emissive halo
    R: glow,                 // pure vibrant emissive light (X / visor / cable / coils)
    W: glowHi,               // blazing hot core highlight
    t: trim,                 // trim accent
    T: trimHi,               // bright trim bevel
    d: trimLo,               // dark trim shadow
  };
  return {
    main, spec, hi, mid, lo, dark, trim, trimHi, trimLo, glow, glowHi, glowLo,
    ink: '#07090e', metal: '#96a8b8', metalHi: '#dce8f2', metalLo: '#394554',
    grime, grimeLo, frame: '#161d26', frameHi: '#34414f', hazard: '#ffb703', map,
  };
}

// ---- PIXEL-MATRIX RASTERIZER (Draws hand-pixelled ASCII sprite grids 1:1 on integer pixels!) ----
// v8.4 perf: each (grid, palette) pair is rasterized once into a small canvas and then drawn as one
// image, instead of re-issuing hundreds of 1px fillRects for every unit on every frame.
const gridCache = new WeakMap();
function stampGrid(ctx, grid, ox, oy, map) {
  if (typeof document === 'undefined') return stampGridRaw(ctx, grid, ox, oy, map);
  let byMap = gridCache.get(grid);
  if (!byMap) gridCache.set(grid, (byMap = new WeakMap()));
  let cv = byMap.get(map);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.max(1, ...grid.map((row) => row.length));
    cv.height = Math.max(1, grid.length);
    stampGridRaw(cv.getContext('2d'), grid, 0, 0, map);
    byMap.set(map, cv);
  }
  ctx.drawImage(cv, Math.round(ox), Math.round(oy));
}
function stampGridRaw(ctx, grid, ox, oy, map) {
  const x0 = Math.round(ox), y0 = Math.round(oy);
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') { x++; continue; }
      const col = map[ch];
      if (!col) { x++; continue; }
      let len = 1;
      while (x + len < row.length && row[x + len] === ch) len++;
      ctx.fillStyle = col;
      ctx.fillRect(x0 + x, y0 + y, len, 1);
      x += len;
    }
  }
}

// ============================================================================
// HAND-PIXELLED 64x58 HEAVY MECHA MODULAR SPRITE MATRICES (Reference-Grade!)
// Legend:
//  k=outline  0=cavity/skeleton  1=dark steel  2=mid steel  3=base steel
//  4=lit bevel  5=specular white-steel  g=olive grime  h=dark grime
//  p=chrome piston  q=piston housing  r=glow halo  R=glow pure  W=glow core
//  t=trim  T=trim hi
// ============================================================================

// 1. SWEPT LAYERED BACK THRUSTER WINGS (Upper-left dorsal silhouette)
const MAT_BACK_WINGS = [
  '.............kkkkk....',
  '............k45431k...',
  '...........k4322101k..',
  '..........k32211001k..',
  '.........k4322211111k.',
  '......kkkk3210rR1221k.',
  '.....k4542k211111211k.',
  '....k43210k111100001k.',
  '...k321100k11000000k..',
  '..k432111k11111111k...',
  '.k4322111k2210000k....',
  'k3211rR12k111000k.....',
  'k11111111k00000k......',
  '.kkkkkkkkk....k.......',
];

// 2. MASSIVE DORSAL SIEGE MORTAR (Tilted bright-silver circular rim + 3 concentric red energy coils + sensor pod!)
const MAT_TURRET_MORTAR = [
  '........kkkkkkk.......',
  '......kk5555544kk.....',
  '.....k554kkkkk455k....',
  '...kk54k00rRRR0k54k...',
  '..kRrk4k0rR00rRk43k...',
  '..kWRk4k00rRR0Rk32k...',
  '..kRrk3k0rR0rR0k21k...',
  '..k11k22k0000rRk11k...',
  '..k22k122kkkkkk221k...',
  '.k3222k12233332210k...',
  'k322111k11222211012k..',
  'k22rR111k000000rR12k..',
  'k11111111kkkkkk1111k..',
];

const MAT_TURRET_RAIL = [
  '........kkkkkkkkkkkkk.',
  '......kk455555555554k.',
  '....kk34222222222222k.',
  '..kk33k0rRRRRRRRRRWk..',
  '.kRrk2k000000000000k..',
  '.kWRk2kk45555555554k..',
  '.k11k12222222222222k..',
  '.k22k1223332211000kk..',
  'k32211k1122211012k....',
  'k22rR11k00000rR12k....',
  'k1111111kkkkk1111k....',
];

const MAT_TURRET_MISSILE = [
  '.....kkkkkkkkkkkk.....',
  '....k455444444432k....',
  '...k43333222221rRWk...',
  '...k332g222111k000k...',
  '..k43222211111krRWk...',
  '..k32211110000k000k...',
  '..k22111111111krRWk...',
  '.k322112222221100k....',
  'k32211k1122211012k....',
  'k22rR11k00000rR12k....',
  'k1111111kkkkk1111k....',
];

// 3. HULKING HUNCHED ARMORED TORSO CARAPACE (Weathered olive grime + bolted chest hatch + red slit!)
const MAT_TORSO_HEAVY = [
  '......kkkkkkkkkkkkkkkkkk......',
  '....kk455444333333222211kk....',
  '...k4544333332222222111001k...',
  '..k44333g332k3444443321k012k..',
  '.k4332gg3221k4433333322k1221k.',
  '.k322gg22111k3333333322k1210k.',
  'k43222211hggk332kkkkk22k2210k.',
  'k32g3211hgggkk3k44443k2k2100k.',
  'k3222110hgggk2k433333k2k1rR0k.',
  'k2211100hgggk2k33rRR3k2k1100k.',
  '.k110000hgggk2k33RWWRk2k110k..',
  '.k0000001222k2k333333k2k100k..',
  '..kkkkkk1221k2k322222k2k10k...',
  '.......k1110k22kkkkkk22k0k....',
  '.......k1000k2233333322k0k....',
  '........kkkkk1223333221kk.....',
  '...........kk1122332211k......',
  '..........k22111rRR1110k......',
  '..........k111111111100k......',
  '...........kkkkkkkkkkkk.......',
];

// 4. FRONT/LEFT HEAVY MECHA LEG (Exposed thigh, curved glowing cable, chrome piston, BOLTED X-KNEE SHIELD, claw feet!)
const MAT_LEG_FRONT = [
  '.....kkkkkkkkkk.......',
  '....k3443332211k......',
  '...k332g3221h101k.....',
  '..k32222100001001k....',
  '..k2100k1122kkkkkkk...',
  '.kRr100k12k45555544k..',
  'kR0r100k12k43333332k..',
  'kR00100k12k33rR2Rr3k..',
  'kR00k10k12k332rRR23k..',
  'kRr0k10k12k332RWR23k..',
  '.kR0k10k12k33rR2Rr3k..',
  '..kkkq1k12k32222222k..',
  '....kppk11k22222221k..',
  '....kppk10kkkkkkkkkk..',
  '....kqqk100k111kppk...',
  '....k11k000k110kppk...',
  '....k11k000k100kqqk...',
  '..kk232k111k232k11kk..',
  '.k34321k232k34322112k.',
  'k43221111111221111111k',
  'kkkkkkkkkkkkkkkkkkkkkk',
];

// 5. BACK/RIGHT HEAVY MECHA LEG (Twin glowing knee cables, armored shin greave, wide clawed foot!)
const MAT_LEG_BACK = [
  '....kkkkkkkkkk....',
  '...k3443332211k...',
  '..k332221100011k..',
  '..k210000001112k..',
  '.krR0krR0012222k..',
  'kR00kR00k2344432k.',
  'kR00kR00k2332g32k.',
  'kR00kR00k232gg22k.',
  'kRr0kRr0k2222221k.',
  '.kR0.kR0k1222211k.',
  '..kk..kk11111111k.',
  '.....k2332222222k.',
  '.....k1111111111k.',
  '......kk1100kppk..',
  '.......k1000kppk..',
  '.......k1000kqqk..',
  '....kkk23211k11kk.',
  '..kk3432211234321k',
  '.k432211111122111k',
  '.kkkkkkkkkkkkkkkkk',
];

// 6. LEFT/BACK ARM: TWIN HYDRAULIC PINCER BLOCKS (from reference!)
const MAT_ARM_LEFT_CLAW = [
  '..kkkkkkkkkk..',
  '.k344332g221k.',
  'k333322gg2111k',
  'k222222222110k',
  'k111111111000k',
  '.kkkkkkkkk100k',
  '........k2210k',
  '........k2210k',
  '.kkkkkkkkk100k',
  'k344333222110k',
  'k333322222110k',
  'k222222111100k',
  'k111111111000k',
  '.kkkkkkkkkk...',
];

const MAT_ARM_LEFT_SHIELD = [
  '..kkkkkkk..',
  '.k4554443k.',
  'k433tT332k.',
  'k332tT221k.',
  'k33kRWRk1k.',
  'k32kRWRk1k.',
  'k322tT221k.',
  'k222tT211k.',
  'k221tT111k.',
  '.k111111k..',
  '..kkkkkk...',
];

// 7. RIGHT/FRONT ARM WEAPONS (Chunky reference-grade 4-barrel glowing rotary cannon + modular arms!)
const MAT_WEAP_QUAD = [
  '.....kkkkk................',
  '....k2rRR2k...............',
  '..kkk34433kkkkkk..........',
  '.k34433333322221k.........',
  'k332222222221110kkkkkkkkkk',
  'k32211111111100k23432k343k',
  'k22111111110000krRRWWRrRWk',
  'k22111111110000k11111k111k',
  'k21111111100000kkkkkkkkkkk',
  'k21111111100000k23432k343k',
  'k11111111000000krRRWWRrRWk',
  '.k1111110000000k11111k111k',
  '..kkkkkkkkkkkkkkkkkkkkkkkk',
];

const MAT_WEAP_CANNON = [
  '....kkkkk...................',
  '...k2rRR2k..................',
  '.kkk34433kkkk...............',
  'k344333333221kkkkkkkkkkkkkkk',
  'k332g2222211k4555555543k454k',
  'k22222111100k3333333322k303k',
  'k22111111000k2222222211k202k',
  'k11111110000k1111111100k111k',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkk',
];

const MAT_WEAP_RAIL = [
  '....kkkkk.....................',
  '...k2rRR2k....................',
  '.kkk34433kkkkkkkkkkkkkkkkkkkk.',
  'k34433333k4555t4555t4555t454k.',
  'k33222222k111111111111111111k.',
  'k22110000krRRRRRRRRRRWWWWWRWk.',
  'k22110000k111111111111111111k.',
  'k11111111k3444t3444t3444t343k.',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
];

const MAT_WEAP_MISSILE = [
  '..kkkkkkkkkkkkkkk....',
  '.k455444444444322k...',
  'k433tTtTtTtT33kRWk...',
  'k332g222222111k00k...',
  'k3222221111111kRWk...',
  'k2221111100000k00k...',
  'k2211111111111kTWk...',
  '.k111111111111kkk....',
  '..kkkkkkkkkkkk.......',
];

const MAT_WEAP_BLADE = [
  '....kkkkkk....................',
  '..kk344332k...................',
  '.k332222tTkkkkkkkkkkkkkkkkk...',
  'k2211111tTkRRRRRRRRRRRRRRRRkk.',
  'k2211111tTkWWWWWWWWWWWWWWWWWWk',
  'k1111111tTkRRRRRRRRRRRRRRRkkk.',
  '.kkkkkkkkkkkkkkkkkkkkkkkkk....',
];

const MAT_WEAP_SCYTHE = [
  '.........kkkkkkkkkkkkkkkkk...',
  '.......kk45555555554443322kk.',
  '......k34tTTTTTTTTTTRRRRWW22k',
  '.....k32k000kkkkkkkkkRRRRW22k',
  '....k32k.............kkRRW11k',
  '...k32k................kk11k.',
  '..k32k...................kk..',
  '.k32k........................',
  'k32k.........................',
  'k21k.........................',
  '.kk..........................',
];

const MAT_WEAP_HAMMER = [
  '........kkkkkkkkkkkkk..',
  '.......k4554444444tT4k.',
  '....kkkk332g222222tT3k.',
  '...kWWRk3222221111tT2k.',
  '...kWWRk2221111111tT2k.',
  '....kkkk1111111111111k.',
  '.......kkkkk343kkkkkkk.',
  '...........k321k.......',
  '...........k321k.......',
  '...........k210k.......',
  '...........k210k.......',
  '............kkk........',
];

// ============================================================================
// v8.1 PIXEL-MATRIX HULLS for LANDSHIP / HOVERCRAFT / AIRCRAFT / WARSHIP / CARRIER
// (same legend as above; animated parts come as _0/_1/_2 frames)
// ============================================================================
const MAT_LAND_HULL = [
  '.............k2k..............................................',
  '.......kkk..kk21k.............................................',
  '......k400kk44444k............................................',
  '...kkkk4hhkkkk2kkkkkkkkk......................................',
  '..k300k43h55552555555533k.....................................',
  '..k3h1k435444444444443223k....................................',
  '..k321k453333333333332h223k...................................',
  '..k321k3444444444444kh2221k...................................',
  '..k321k1433333333hgggk2221k...................................',
  '..k321k34333333kkkkkkkkhh1k...................................',
  '..k210k34333333k0rRWr0kk10kkkkkkkkkkkkkkkkkkkkkkkk............',
  '..k210554333333kkkkkkkkk10555555555555555555555555kk..........',
  '..k2154440000033h333332k1040000000000004533333443k23k.........',
  '..k2544432444422h222221k040000000000000031151443k2223k........',
  '..k54444100000111111111k434000000000000444444433k22223k.......',
  '.k533333334444333333333k33331111111111133333333k2222223k......',
  'k4444444444444440044444444444444444444444444441122222223k.....',
  'k4333333333333333300033333kkkkkkk333kqkk000k3331122222223k....',
  'k4300000003g33ggg333300000k44433k333kpkk0q0k33331122222223k...',
  'k4334444h4ggg33g3333333333k3222qk333kpkkqpqk333331122222223k..',
  'k3200000002222222222222222k3222qk222kpkk0q0k222222111111110k..',
  'k3hhg444442222222hhh222222k32221k222kqkk111k22222223111110k...',
  'k3h000000022h222hhh2222222kkkkkkkhh2222kkkkk222222h231110k....',
  '.kkk444h44kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.....',
  'k44444444444h4444444444444g44444444gg44444h4444444h444ggk.....',
  'k43353333533h3k33335333g5g33k5333353333533k3533335h33g534k....',
  'k1221222212222k2222122h21222k1222212222122k212222122221223k...',
  '.k322222222222k2222222222222k2222222222222k222222222222221k...',
  '.kgh111111111111111111111111111111111111111111111111111121k...',
  '.khh1111111111k1111111111111k1111111111111k11111111111111k....',
];

const MAT_LAND_TRACK_0 = [
  '..k022022022022022022022022022022022022022022022022022022k..',
  '.k11111111111111111111111111111111111111111111111111111111k.',
  'k1111111111111111111111111111111111111111111111111111111111k',
  '011411114444111144441111444411114444111144441111444411555110',
  '214344143333411433334114333341143333411433334114333345444511',
  '243332145333211453332114533321145333211453332114533343300341',
  '012021322002233220022332200223322002233220022332200223300320',
  '211211132002111320021113200211132002111320021113200211222111',
  '200100001111000011110000111100001111000011110000111100111001',
  'k0000000000000000000000000000000000000000000000000000000100k',
  '.k00000000000000000000000000000000000000000000000000000000k.',
  '..k021021021021021021021021021021021021021021021021021021k..',
];

const MAT_LAND_TRACK_1 = [
  '..k220220220220220220220220220220220220220220220220220220k..',
  '.k11111111111111111111111111111111111111111111111111111111k.',
  'k1111111111111111111111111111111111111111111111111111111111k',
  '211411114444111144441111444411114444111144441111444411555111',
  '214344143333411433334114333341143333411433334114333345444511',
  '043332143335211433352114333521143335211433352114333543300310',
  '212021322002233220022332200223322002233220022332200223300321',
  '211211132002111320021113200211132002111320021113200211222111',
  '000100001111000011110000111100001111000011110000111100111000',
  'k0000000000000000000000000000000000000000000000000000000000k',
  '.k00000000000000000000000000000000000000000000000000000000k.',
  '..k210210210210210210210210210210210210210210210210210210k..',
];

const MAT_LAND_TRACK_2 = [
  '..k202202202202202202202202202202202202202202202202202202k..',
  '.k11111111111111111111111111111111111111111111111111111111k.',
  'k1111111111111111111111111111111111111111111111111111111111k',
  '211411114444111144441111444411114444111144441111444411555111',
  '014344143333411433334114333341143333411433334114333345444510',
  '243332143333211433332114333321143333211433332114333343300341',
  '212021322002233220022332200223322002233220022332200223300321',
  '011211132002111320021113200211132002111320021113200211222110',
  '200100001115000011150000111500001115000011150000111500111001',
  'k0000000000000000000000000000000000000000000000000000000100k',
  '.k00000000000000000000000000000000000000000000000000000000k.',
  '..k102102102102102102102102102102102102102102102102102102k..',
];

const MAT_HOVER_HULL_0 = [
  '........k3333k......................k..................',
  '...kkkkk322223k....................k2k.................',
  '..k4444k300021k....................k21k................',
  '.k4333342000023k..................kk2kkkkkkk...........',
  '.k4000320010021k.................k5525555500k..........',
  'k43000034010010k................k533333330010k.........',
  'k40020032001010k................k44444444k0050k........',
  'k30020021002010k................k433333334k0010k.......',
  'k30002021001010k................k4000000034k0000k......',
  'k30004021000110k................k3211111122k00Rrk......',
  'k30002021000110kkkkkkkkkkkkkkkkkk11111111111k0kk.......',
  'k30000255555555555555500005555555555555555555k53kk.....',
  'k0100054444444444300000000000044444444444444443k23k....',
  '.k20054444444443340000000000004444444444444443k2223k...',
  '.k01533333333333333333000033333333333k000k333k222223k..',
  '.k44444444444444444444444444444444444kqpqk44k00111112k.',
  '.k433000000033533353335ggg53335333533k0q0k533440111112k',
  '.k3222h44444221222122212hhh222hh22122k1h1k12222300110k.',
  '.k1110000000111111111111111111h1h1111kkkkk1hh1113300k..',
  '.kkkkkh44444kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
  'k333333333333333333333333333333333333333333ggg333h33k..',
  '32220222022h022202220222022202220222022202h202220h223k.',
  '0hhh011101110hh1011101110111011101110111011101110h1112k',
  'k0110111011101110111011101110111011101110111011101110k.',
  '.k01011101110111011101110111011101110111011101110110k..',
  '..khhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhk...',
  '...kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
  '.......................................................',
];

const MAT_HOVER_HULL_1 = [
  '........k3333k......................k..................',
  '...kkkkk322223k....................k2k.................',
  '..k4444k300021k....................k21k................',
  '.k4333342001023k..................kk2kkkkkkk...........',
  '.k4000320001021k.................k5525555500k..........',
  'k43002034001010k................k533333330010k.........',
  'k40002032001010k................k44444444k0050k........',
  'k30002021002010k................k433333334k0010k.......',
  'k30002021001010k................k4000000034k0000k......',
  'k30004021001010k................k3211111122k00Rrk......',
  'k30002021001010kkkkkkkkkkkkkkkkkk11111111111k0kk.......',
  'k30002055555555555555500005555555555555555555k53kk.....',
  'k0100254444444444300000000000044444444444444443k23k....',
  '.k20054444444443340000000000004444444444444443k2223k...',
  '.k01533333333333333333000033333333333k000k333k222223k..',
  '.k44444444444444444444444444444444444kqpqk44k00111112k.',
  '.k433000000033533353335ggg53335333533k0q0k533440111112k',
  '.k3222h44444221222122212hhh222hh22122k1h1k12222300110k.',
  '.k1110000000111111111111111111h1h1111kkkkk1hh1113300k..',
  '.kkkkkh44444kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
  'k333333333333333333333333333333333333333333ggg333h33k..',
  '32220222022h022202220222022202220222022202h202220h223k.',
  '0hhh011101110hh1011101110111011101110111011101110h1112k',
  'k0110111011101110111011101110111011101110111011101110k.',
  '.k01011101110111011101110111011101110111011101110110k..',
  '..khhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhk...',
  '...kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk....',
  '.......................................................',
];

const MAT_HOVER_SPRAY_0 = [
  '......4.......................................2...2.....',
  '........2.......2..4..2..................4..............',
  '..2.....4...2.2.....4....4.4.......2....2...4........4..',
];

const MAT_HOVER_SPRAY_1 = [
  '.....4...........................2..4..............2.4..',
  '..22....................................................',
  '..2.......22...44.4.......2..4.4....24.......2..........',
];

const MAT_AIR_FRAME = [
  '..kkkkk.....................................................',
  '.k4r444k....................................................',
  '.k233334k...................................................',
  '..k413334k....................kkkkkk........................',
  '..k4313334k.................kk222222k.......................',
  '..k23313334k..............kk2211110k........................',
  '...k3221221k.............k22111110k.........................',
  '...k32212223k..........kk32222221kkkkkkk.kkkkkk.............',
  '...k122212223k....kkkkk33115555555555555k000000kk...........',
  '....k322212223kkkk5555555554444444444444k00555500kk.........',
  '.kkkk11111155555554424444444442444444424k0000000100kk.......',
  'k333334444433333533323335333532353335323k000000RW1100k......',
  '.k144433333333ggh333233313331323133313233kk00000000000kk....',
  '..k4333333333355555555533gg33323k1111k23333k333333333344k...',
  '..k4335555555544h44444053gg33323k2221k2333333333333333334k..',
  '..k0043330000000h333330133333323k2221k23333333333333333334k.',
  '.k0r02222h444444h222220122222222kkkkkk2222222222223223111k..',
  '..k00222h0000000h222220hh22222222222222222222222220110Rkk...',
  '...kk000004444440000005555555555551111200000000000k00kk.....',
  '.....kkkkkkkkkkkkkkkk5445gg5445h3000000kkkkkkkkkkk.kk.......',
  '...................k54441441441kkkkkkkk.....................',
  '..................k433333kqk11k.............................',
  '.................k433333k0p0kk..............................',
  '................k4333311kkkkk...............................',
  '...............k32221122hhk.................................',
  '..............k322222221kk..................................',
  '.............k311111111k....................................',
  '..............kkkkkkkkk.....................................',
  '............................................................',
  '............................................................',
];

const MAT_AIR_FLAME_0 = [
  '....krrk',
  '..krRRWk',
  'krRRWWWk',
  '..krRRWk',
  '....krrk',
];

const MAT_AIR_FLAME_1 = [
  '......kk',
  '....krRk',
  '..krRWWk',
  '....krRk',
  '......kk',
];

const MAT_AIR_ROTOR_0 = [
  'kkkkkkkkkkkkkkkkkkkkkkk.kkkkkkkkkkkkkkkkkkkkkkk',
  '44444444444444444444443k34444444444444444444444',
  'kkkkkkkkkkkkkkkkkkkkkk1q1kkkkkkkkkkkkkkkkkkkkkk',
  '......................kqk......................',
];

const MAT_AIR_ROTOR_1 = [
  '..............kkkkkkk.kkkkkkk..............',
  '..............4444443k3444444..............',
  '..............kkkkkk1q1kkkkkk..............',
  '.....................kqk.....................',
];

const MAT_WAR_HULL = [
  '..........................k2k.k1k...............................',
  '..........................k21kk1k...............................',
  '.......................kkkk21kk1k...............................',
  '......................k4444444444k..............................',
  '.......................k11111111k...............................',
  '..........kkkkkk.....kkkkkk21kkkkk..............................',
  '.........k000000k...k5555555555555k.............................',
  '.........k4hhhh2k..k5333333333333k..............................',
  '.........k43h3334k.k4444444444444k..............................',
  '.........k4333332k.k43333333333334k.............................',
  '.........k1111111k.k4kkkkkkkkkkkkkkk............................',
  '........k32222221kkk4k0k0k0krRRWrk2kkkkkkk......................',
  '........k355555555553kkkkkkkkkkkkkkk555555k.................kkk.',
  '........k53333333333111111111111111333333k..............kkkk544k',
  '.......k44444444444444444444444444444444kkkkkkkkkkkkkkkk554445k.',
  '..kkkkkk430000003333333333333333333333334000000000000554455552k.',
  '.k555555555444445555555555555555555555555000000000000455533332k.',
  'k533333333000000333333333333333333333333333333333455553333332k..',
  '45555555555444445555555555555555555555555555555555333k0k33332k..',
  '32222hhh222hh222h222222222222222222hh2k000k222222hh22kqk22221k..',
  '122222hh22hh222hhh222222222222222hhhh2kqpqk22222222h22h22221k...',
  'k322220222022202h20222022h022222h20hh2k0q0k2222hhhh22hh22h21k...',
  'k32222122212hh1222122h122h122hhh221222k111k22222hhhhh2222h21k...',
  'k12222222222222222222h222h22hh22222222kkkkk222222222h2222h1k....',
  '.k1222222222222222222h222h222hh222hhhh2222222222222222222h1k....',
  '..k0hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhk....',
  '...k011111111111111111111111111111111111111111111111111111k.....',
  '....kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
];

const MAT_WAR_WAKE_0 = [
  '...........................................................45.......',
  '.......54.....54.....54.....54.....54.....54.....54.....54..5454....',
  '....2......2......2......2......2......2......2......2......2.44....',
];

const MAT_WAR_WAKE_1 = [
  '............................................................45......',
  '.....54.....54.....54.....54.....54.....54.....54.....54....5454....',
  '.........2......2......2......2......2......2......2......2...4.4...',
];

const MAT_CARRIER_HULL = [
  '..........kk2k.k1k..................................................',
  '.........k4444kk1k..................................................',
  '.........k1111kk1k..................................................',
  '.......kkkkk21kk1kkk................................................',
  '......k5555521555555k...............................................',
  '.....k5333333333333k................................................',
  '.....k444444444444k.................................................',
  '.....k4333333333333k................................................',
  '.....k4kkkkkkkkkkkkkkk..............................................',
  '.....k4k0k0k0k0rRRWrkk..............................................',
  '.....k4kkkkkkkkkkkkkkk..............................................',
  '.....k4333333h3h33332kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...',
  '.....k430000003h3333255555555555555555555555555555555555555555555k..',
  '.....k3hh44444222222144444444444444443344000044444433444444444t3k...',
  '...kk5320000002hhh221411114444444443300000000000033444444444433kk...',
  '..k55411144444hh111113332422244423344000000000000422244422243kkk4k..',
  '.k5444444444444444443332444444433444444440000334444444444443k.k42k..',
  'k533t333333333333331111333333333333333333333333333333333t33k.k432k..',
  '155555555555555555555555555555555555555555555555555555555551k432k...',
  'k000000000000000000000000000000000000000000000000000000000000221k...',
  '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk32221k...',
  '..k33333333333h333h333333333333gg3333333333333333333333333322221k...',
  '..k32222222hkkkkkkkkk22222kkkkkkkkk22222222222k000k2h22222h22h21k...',
  '..k12222222hk0000000k22222k0000000k2225h252252kqpqkhh5225hh22h1k....',
  '...k32222222k0000000k22222k0000000k222h22h2212k0q0k2212hhhh2hh1k....',
  '...kghhh2222k1111111k22222k111hhh1k2222hh2h222k111k2222h2222hh1k....',
  '...k1hh22222kkkkkkkkk22222kkkkkkkkk222222h2222kkkkk2222h2222h21k....',
  '....k011111hh1111111111111111hh11111111111h11111111111111111110k....',
  '.....khhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhk.....',
  '......k011111111111111111hh11111111111111111111111111111111110k.....',
  '.......kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk......',
  '....................................................................',
];

const MAT_DRONE_0 = [
  '.k444k.k444k.',
  '..k1k...k1k..',
  '..k1kkkkk1k..',
  '.k55555555k..',
  'k5444444445k.',
  'k23331133R2k.',
  '.k11111111k..',
];

const MAT_DRONE_1 = [
  '444444k444444',
  'kkk1kk.kk1kkk',
  '..k1kkkkk1k..',
  '.k55555555k..',
  'k5444444445k.',
  'k23331133R2k.',
  '.k11111111k..',
];

// Tiny accessory beacon (top slot) as a pixel matrix
const MAT_ACC_BEACON = [
  '...kkk...',
  '..kWRRk..',
  'kkkkkkkkk',
  'kT4ttt2dk',
  'kkkkkkkkk',
];

// Pixel helper (1px muzzle sparks etc.) - all class bodies are pixel matrices
function mkDraw(ctx) {
  const R = (x, y, w, h, col) => {
    if (col) ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  };
  return { R };
}

// Contact shadow: the weapon's own silhouette stamped 1px down-right in translucent ink,
// so mounted weapons sit in the hull instead of looking pasted on.
const SHADOW_MAP = Object.fromEntries('k012345ghpqrRWtTd'.split('').map((c) => [c, 'rgba(7,9,14,0.55)']));
// RAKIT draws a half-built machine: SHOW = the slots drawn so far (null = everything).
let SHOW = null;
const has = (slot) => !SHOW || SHOW.has(slot);
// one-piece hulls: rows from `cut` down belong to LEGS, the rows above to BODY
function stampHull(ctx, grid, ox, oy, map, cut) {
  if (!SHOW) return stampGrid(ctx, grid, ox, oy, map);
  if (has('lambung')) stampGridRaw(ctx, grid.slice(0, cut), Math.round(ox), Math.round(oy), map);
  if (has('rangka')) stampGridRaw(ctx, grid.slice(cut), Math.round(ox), Math.round(oy) + cut, map);
}
function mountWeapon(ctx, p, by, def, x, y, recoil, swing, swingK = 0.6) {
  if (!has('kanan')) return;
  ctx.save();
  ctx.translate(Math.round(x - recoil * 4), Math.round(y));
  if (swing) ctx.rotate(swing * swingK);
  const wMat = pickWeaponMatrix(by.kanan?.kind || def);
  stampGrid(ctx, wMat, 1, 1, SHADOW_MAP);
  stampGrid(ctx, wMat, 0, 0, p.map);
  ctx.restore();
}

// ---- CRISP PIXEL-SNAPPED FLOOR AURAS (F .. GOD) ----
// Everything lives on the floor plane (y >= 1, under the feet/hull) or beside the unit's
// half-width `span`, at low alpha: the silhouette itself is never crossed by an effect.
function floorArc(ctx, rx, ry, y0, col, dash = 0, phase = 0) {
  ctx.fillStyle = col;
  let prev = 0;
  for (let x = -rx; x <= rx; x++) {
    const y = Math.round(ry * Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx))));
    const top = Math.min(y, prev), h = Math.abs(y - prev) + 1;
    prev = y;
    if (dash && (((x + phase) % dash) + dash) % dash >= dash / 2) continue;
    ctx.fillRect(x, y0 + top, 1, h);
  }
}
function auraGeom(g, span, minimal) {
  const rx = Math.round(span + (minimal ? 2 : 4) + g * (minimal ? 0.3 : 0.6));
  return { rx, ry: Math.max(3, Math.round(rx * 0.17)) };
}

export function drawAuraBack(ctx, grade, t = 0, { minimal = false, flare = 0, hostile = false, col = null, span = 30 } = {}) {
  const g = gradeIdx(grade);
  const C = hostile && col ? col : (GRADE_COL[grade] || '#e6edf2');
  const A = hostile ? '#ffaa60' : (GRADE_ACC[grade] || '#ffffff');
  const { rx, ry } = auraGeom(g, span, minimal);
  const a0 = Math.min(0.55, (minimal ? 0.18 : 0.24) + g * 0.018 + flare * 0.14);
  ctx.save();
  // solid floor rim (lower half of the ground ellipse only)
  ctx.globalAlpha = a0;
  floorArc(ctx, rx, ry, 1, C);
  // inner dashed rim, slowly crawling
  if (g >= 3) { ctx.globalAlpha = a0 * 0.8; floorArc(ctx, rx - 5, Math.max(2, ry - 1), 1, A, 4, Math.floor(t * 6)); }
  // outer second rim for S+ (and on buff flare)
  if ((g >= 6 && !minimal) || flare > 0.5) { ctx.globalAlpha = a0 * 0.55; floorArc(ctx, rx + 3, ry + 1, 1, C, g >= 9 ? 0 : 6, -Math.floor(t * 4)); }
  ctx.restore();
}

export function drawAuraFront(ctx, grade, t = 0, { minimal = false, flare = 0, hostile = false, col = null, span = 30 } = {}) {
  const g = gradeIdx(grade);
  const C = hostile && col ? col : (GRADE_COL[grade] || '#e6edf2');
  const A = hostile ? '#ffaa60' : (GRADE_ACC[grade] || '#ffffff');
  const { rx, ry } = auraGeom(g, span, minimal);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  ctx.save();
  // orbiting floor ticks that run along the front rim (A+)
  if (g >= 5) {
    const n = minimal ? 2 : g >= 9 ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const u = (t * 0.32 + i / n) % 1, a = Math.PI * u;
      const x = Math.round(-Math.cos(a) * rx), y = 1 + Math.round(Math.sin(a) * ry);
      ctx.globalAlpha = 0.5 + Math.sin(a) * 0.3;
      R(x - 1, y, 3, 1, i % 2 ? A : C);
    }
  }
  // corner brackets framing the unit at floor level, outside its half-width (SS+)
  if (g >= 7 && !minimal) {
    const bx = rx + 2, pulse = Math.round(Math.sin(t * 3) * 1);
    ctx.globalAlpha = 0.42 + flare * 0.2;
    for (const s of [-1, 1]) {
      const x = s * (bx + pulse);
      R(x, -3, 1, 5, C); R(s < 0 ? x : x - 2, 1, 3, 1, C);
      if (g >= 10) { R(x + s * 2, -1, 1, 3, A); }
    }
  }
  // GOD: crisp rune dots along the floor rim
  if (g >= 12 && !minimal) {
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * ((i + 0.5) / 6), blink = ((Math.floor(t * 5) + i) % 3) === 0;
      R(Math.round(-Math.cos(a) * (rx + 3)), 1 + Math.round(Math.sin(a) * (ry + 1)), 1, 1, blink ? '#ffffff' : A);
    }
  }
  ctx.restore();
}

// ---- CLASS 1: TRUE 64x58 PIXEL-MATRIX HEAVY INDUSTRIAL MECHA (Reference Benchmark!) ----
function pickWeaponMatrix(kind) {
  if (kind === 'rail' || kind === 'beam' || kind === 'plasma' || kind === 'arc' || kind === 'pulse') return MAT_WEAP_RAIL;
  if (kind === 'rocket' || kind === 'missile' || kind === 'grenade') return MAT_WEAP_MISSILE;
  if (kind === 'blade' || kind === 'lance' || kind === 'trident' || kind === 'chainsaw') return MAT_WEAP_BLADE;
  if (kind === 'scythe' || kind === 'axe') return MAT_WEAP_SCYTHE;
  if (kind === 'hammer' || kind === 'pile' || kind === 'drill') return MAT_WEAP_HAMMER;
  if (kind === 'cannon' || kind === 'sniper' || kind === 'shotgun' || kind === 'flamer') return MAT_WEAP_CANNON;
  return MAT_WEAP_QUAD; // default & gatling: iconic 4-barrel glowing rotary cannon!
}

function drawClassMecha(ctx, D, p, by, t, state, recoil, swing) {
  const walk = state === 'walk' ? Math.sin(t * 10) : 0;
  const bob = state === 'walk' ? Math.round(Math.abs(Math.cos(t * 10)) * 2) : Math.round(Math.sin(t * 3.0) * 1);
  const fStep = Math.round(walk * 3);
  const bStep = Math.round(-walk * 3);
  const recX = Math.round(recoil * 4);
  const map = p.map;

  // 1. Back Swept Thruster Wings (upper-left silhouette)
  if (has('lambung')) stampGrid(ctx, MAT_BACK_WINGS, -31, -48 - bob, map);

  // 2. Dorsal Armored Turret / Siege Mortar (top center-back)
  const tk = by.turret?.kind || 'mortar';
  const tMat = tk === 'rail' ? MAT_TURRET_RAIL : tk === 'missile' ? MAT_TURRET_MISSILE : MAT_TURRET_MORTAR;
  if (has('turret')) stampGrid(ctx, tMat, -14 - Math.round(recX * 0.5), -54 - bob, map);

  // 3. Back/Right Heavy Leg (wide 3/4 stance, twin red cables & armored greave)
  if (has('rangka')) stampGrid(ctx, MAT_LEG_BACK, 1 + bStep, -21, map);

  // 4. Front/Left Heavy Leg (curved red cable, chrome pistons, BOLTED GLOWING-X KNEE SHIELD!)
  if (has('rangka')) stampGrid(ctx, MAT_LEG_FRONT, -19 + fStep, -21, map);

  // 5. Left/Back Arm (Twin Hydraulic Pincer Blocks or Armored Shield)
  const leftMat = by.kiri?.kind === 'shield' || by.kiri?.kind === 'eshield' ? MAT_ARM_LEFT_SHIELD : MAT_ARM_LEFT_CLAW;
  if (has('kiri')) stampGrid(ctx, leftMat, -30, -32 - bob, map);

  // 6. Massive Hunched Armored Torso Carapace (weathered olive grime + bolted chest plate + glowing bar)
  if (has('lambung')) stampGrid(ctx, MAT_TORSO_HEAVY, -18, -42 - bob, map);

  // 7. Foreground Right Weapon Arm (Chunky 4-Barrel Glowing Rotary Cannon or equipped modular weapon!)
  const wKind = by.kanan?.kind || 'gatling';
  const wMat = pickWeaponMatrix(wKind);
  ctx.save();
  ctx.translate(8 - recX, -31 - bob);
  if (swing) ctx.rotate(swing * 0.85);
  if (has('kanan')) stampGrid(ctx, wMat, 0, 0, map);
  // Subtle animated muzzle heat-pulse on quad-barrel / plasma / flamer!
  if (has('kanan') && (wKind === 'gatling' || wKind === 'flamer' || !by.kanan) && Math.sin(t * 14) > 0.2) {
    D.R(23, 6, 2, 1, '#ffffff');
    D.R(23, 10, 2, 1, '#ffffff');
  }
  ctx.restore();

  // 8. Equipped Top Accessory Accent (Crown / Horn / Beacon above dorsal mortar)
  if (by.atas) stampGrid(ctx, MAT_ACC_BEACON, -7, -60 - bob, map);
}

// ---- OTHER 5 HEAVY INDUSTRIAL CLASSES: 100% PIXEL-MATRIX HULLS + MODULAR MAT_WEAP_* MOUNTS ----
// Each hull grid carries its own joint collar (q/p) at the weapon mount point.
const CLASS_SPAN = { MECHA: 31, LANDSHIP: 31, HOVERCRAFT: 28, AIRCRAFT: 30, WARSHIP: 33, CARRIER: 35 };

function drawClassLandship(ctx, D, p, by, t, state, recoil, swing) {
  const moving = state === 'walk';
  const rum = moving ? Math.round(Math.sin(t * 18) * 0.9) : 0;
  const map = p.map;
  const trk = [MAT_LAND_TRACK_0, MAT_LAND_TRACK_1, MAT_LAND_TRACK_2][moving ? Math.floor(t * 22) % 3 : 0];
  if (has('rangka')) stampGrid(ctx, trk, -30, -12, map);
  if (has('lambung')) stampGrid(ctx, MAT_LAND_HULL, -30, -38 + rum, map);
  if (has('turret')) stampGrid(ctx, MAT_TURRET_MORTAR, -7 - Math.round(recoil * 3), -35 + rum, map);
  mountWeapon(ctx, p, by, 'cannon', 13, -21 + rum, recoil, swing);
}

function drawClassHovercraft(ctx, D, p, by, t, state, recoil, swing) {
  const hover = Math.round(Math.sin(t * 4.8) * 2.5);
  const map = p.map;
  ctx.save(); ctx.globalAlpha = 0.6;
  if (has('rangka')) stampGrid(ctx, Math.floor(t * 12) % 2 ? MAT_HOVER_SPRAY_1 : MAT_HOVER_SPRAY_0, -28, -3, map);
  ctx.restore();
  stampHull(ctx, Math.floor(t * 20) % 2 ? MAT_HOVER_HULL_1 : MAT_HOVER_HULL_0, -27, -31 + hover, map, 19);
  if (has('turret')) stampGrid(ctx, MAT_TURRET_RAIL, -11 - Math.round(recoil * 3), -28 + hover, map);
  mountWeapon(ctx, p, by, 'rail', 15, -17 + hover, recoil, swing);
}

function drawClassAircraft(ctx, D, p, by, t, state, recoil, swing) {
  const fly = Math.round(Math.sin(t * 5) * 3);
  const map = p.map;
  if (has('rangka')) stampGrid(ctx, Math.sin(t * 30) > 0 ? MAT_AIR_FLAME_0 : MAT_AIR_FLAME_1, -37, -26 + fly, map);
  stampHull(ctx, MAT_AIR_FRAME, -30, -40 + fly, map, 19);
  if (by.rangka?.kind === 'rotor' || by.rangka?.kind === 'vtol') {
    const r1 = Math.floor(t * 30) % 2;
    stampGrid(ctx, r1 ? MAT_AIR_ROTOR_1 : MAT_AIR_ROTOR_0, r1 ? -21 : -23, -36 + fly, map);
  }
  mountWeapon(ctx, p, by, 'missile', -4, -18 + fly, recoil, swing, 0.5);
}

function drawClassWarship(ctx, D, p, by, t, state, recoil, swing) {
  const bob = Math.round(Math.sin(t * 3.5) * 1.4);
  const map = p.map;
  stampHull(ctx, MAT_WAR_HULL, -32, -31 + bob, map, 19);
  if (has('rangka')) stampGrid(ctx, Math.floor(t * 6) % 2 ? MAT_WAR_WAKE_1 : MAT_WAR_WAKE_0, -34, -7, map);
  if (has('turret')) stampGrid(ctx, MAT_TURRET_MORTAR, 5 - Math.round(recoil * 3), -27 + bob, map);
  mountWeapon(ctx, p, by, 'cannon', 11, -12 + bob, recoil, swing);
}

function drawClassCarrier(ctx, D, p, by, t, state, recoil, swing) {
  const bob = Math.round(Math.sin(t * 3) * 1.8);
  const map = p.map;
  stampHull(ctx, MAT_CARRIER_HULL, -34, -35 + bob, map, 21);
  if (has('turret')) stampGrid(ctx, MAT_TURRET_MISSILE, 1 - Math.round(recoil * 3), -30 + bob, map);
  const rf = Math.floor(t * 24) % 2;
  if (has('kiri')) for (let i = 0; i < 2; i++) {
    const dx = -12 + i * 26 + Math.round(Math.cos(t * 3.2 + i * 3) * 5);
    const dy = -44 - i * 4 + Math.round(Math.sin(t * 4.5 + i * 2) * 2.5) + bob;
    stampGrid(ctx, (rf + i) % 2 ? MAT_DRONE_1 : MAT_DRONE_0, dx, dy, map);
  }
  mountWeapon(ctx, p, by, 'missile', 17, -13 + bob, recoil, swing);
}

// Draws one machine (or, with `show`, only those slots) around the current origin.
function drawBody(ctx, by, p, o) {
  const { t, state, recoil, swing } = o, cls = by.kelas?.key || 'MECHA', art = artFor(by);
  if (art) return art.draw(ctx, by, o);
  const D = mkDraw(ctx), f = { LANDSHIP: drawClassLandship, HOVERCRAFT: drawClassHovercraft, AIRCRAFT: drawClassAircraft, WARSHIP: drawClassWarship, CARRIER: drawClassCarrier }[cls] || drawClassMecha;
  SHOW = o.show || null;
  f(ctx, D, p, by, t, state, recoil, swing);
  SHOW = null;
}

// ---- RAKIT: the machine starts as an empty blueprint; every rolled part drops into its place ----
// The slots each class really shows, in build order.
export const partsShown = (by) => (by.kelas?.key === 'MECHA' ? ['rangka', 'lambung', ...(artFor(by) ? [] : ['turret']), 'kiri', 'kanan', ...(artFor(by) ? ['kepala'] : [])]
  : ['LANDSHIP', 'HOVERCRAFT', 'WARSHIP', 'SUBMARINE', 'AIRCRAFT', 'CARRIER'].includes(by.kelas?.key) && artFor(by) ? ['rangka', 'lambung', 'turret']
    : ['rangka', 'lambung', ...(by.kelas?.key === 'AIRCRAFT' ? [] : ['turret']), ...(by.kelas?.key === 'CARRIER' ? ['kiri'] : []), 'kanan']);
const BW = 340, BH = 320, BX = 170, BY = 280;                 // work canvas and the ground point on it
const wipCv = [], ghosts = new Map();
function wipBuf(i) {
  const cv = wipCv[i] || (wipCv[i] = Object.assign(document.createElement('canvas'), { width: BW, height: BH })), g = cv.getContext('2d', { willReadFrequently: true });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.clearRect(0, 0, BW, BH);
  return g;
}
const wipPaint = (i, by, p, scale, o) => { const g = wipBuf(i); g.translate(BX, BY); g.scale(scale, scale); drawBody(g, by, p, o); g.setTransform(1, 0, 0, 1, 0, 0); return g; };
const wipTint = (g, col) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, BW, BH); };
// hologram of the whole machine: bright outline, faint inner lines and scanlines
function ghostOf(by, p, scale, o) {
  const key = `${Object.values(by).map((it) => it?.id || '').join('|')}/${scale}`;
  let cv = ghosts.get(key);
  if (cv) return cv;
  const g = wipPaint(2, by, p, scale, o), img = g.getImageData(0, 0, BW, BH), d = img.data, on = new Uint8Array(BW * BH), ln = new Uint8Array(BW * BH);
  for (let i = 0; i < on.length; i++) { on[i] = d[i * 4 + 3] > 127 ? 1 : 0; ln[i] = on[i] && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] < 96 ? 1 : 0; }
  for (let i = BW; i < on.length - BW; i++) {
    const edge = on[i] && !(on[i - 1] && on[i + 1] && on[i - BW] && on[i + BW]), y = Math.floor(i / BW);
    d[i * 4] = edge ? 150 : 69; d[i * 4 + 1] = edge ? 240 : 200; d[i * 4 + 2] = 255;
    d[i * 4 + 3] = !on[i] ? 0 : edge ? 235 : ln[i] ? 78 : y % 3 ? 16 : 44;
  }
  cv = Object.assign(document.createElement('canvas'), { width: BW, height: BH });
  cv.getContext('2d').putImageData(img, 0, 0);
  if (ghosts.size > 24) ghosts.delete(ghosts.keys().next().value);
  ghosts.set(key, cv);
  return cv;
}
// wip = { fresh: slot just rolled, k: 1 -> 0, from: [x, y] the arm's rest point }. While k > WIP_DOCK the arm
// carries the part in; after that it sits in place and flashes. `at` tells baseview where the arm grips it.
export const WIP_DOCK = 0.38;
function drawWip(ctx, by, p, x, y, scale, t, wip) {
  const { fresh, k = 0, from } = wip;
  const slots = partsShown(by), got = slots.filter((s) => by[s]), done = got.length === slots.length, fly = k > 0 && got.includes(fresh) ? fresh : null;
  const o = { t: done ? t : 0, state: 'idle', recoil: 0, swing: 0, guard: 0, hitFlash: 0 }, rest = got.filter((s) => s !== fly);
  const flash = k > 0 && k < WIP_DOCK ? (k / WIP_DOCK) * 0.8 : 0;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, x - BX, y - BY);
  ctx.imageSmoothingEnabled = false;
  if (!done || fly) { ctx.globalAlpha = Math.min(1, 0.62 + Math.sin(t * 3) * 0.1 + (fly ? 0 : flash * 0.4)); ctx.drawImage(ghostOf(by, p, scale, o), 0, 0); ctx.globalAlpha = 1; }
  if (rest.length) {
    const g = wipPaint(0, by, p, scale, { ...o, show: new Set(rest) });
    if (!by.reaktor) wipTint(g, 'rgba(6,10,18,0.42)');           // no CORE yet: the machine is still unpowered
    if (flash && !fly) wipTint(g, `rgba(255,255,255,${flash})`);
    ctx.drawImage(g.canvas, 0, 0);
  }
  if (fly) {
    const g = wipPaint(1, by, p, scale, { ...o, show: new Set([fly]) });
    if (!wip.box) {                                              // where the part sits: its top centre and half width
      const d = g.getImageData(0, 0, BW, BH).data; let x0 = BW, x1 = 0, y0 = BH;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 127) { const q = i >> 2, px = q % BW, py = Math.floor(q / BW); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; }
      wip.box = [Math.round((x0 + x1) / 2), y0, (x1 - x0) / 2];
    }
    const gx = x - BX + wip.box[0], gy = y - BY + wip.box[1], q = Math.max(0, (k - WIP_DOCK) / (1 - WIP_DOCK)), e = from ? q * q * (3 - 2 * q) : 0;
    const dx = Math.round((from?.[0] - gx) * e) || 0, dy = Math.round((from?.[1] - gy) * e) || 0;
    wip.at = [gx + dx, gy + dy];
    if (flash) wipTint(g, `rgba(200,245,255,${flash})`);
    ctx.drawImage(g.canvas, dx, dy);
  }
  ctx.restore();
}

// Where the visible accessories sit: read once from the machine's own silhouette at this size.
const spots = new Map();
function spotsOf(by, p, scale) {
  const key = `${['kelas', 'rangka', 'lambung', 'kepala', 'turret', 'kiri', 'kanan', 'event'].map((s) => by[s]?.id || '').join('|')}/${scale.toFixed(2)}`;
  let S = spots.get(key); if (S) return S;
  const BX = Math.ceil(66 * scale), BY = Math.ceil(100 * scale), BW = BX * 2, BH = BY + 8, g = Object.assign(document.createElement('canvas'), { width: BW, height: BH }).getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false; g.translate(BX, BY); g.scale(scale, scale); drawBody(g, by, p, { t: 0, state: 'idle', recoil: 0, swing: 0, guard: 0, hitFlash: 0 });
  const d = g.getImageData(0, 0, BW, BH).data, on = (x, y) => d[(y * BW + x) * 4 + 3] > 127;
  let y0 = BH, x0 = BW, x1 = 0;
  for (let y = 0; y < BY; y++) for (let x = 0; x < BW; x++) if (on(x, y)) { if (y < y0) y0 = y; if (x < x0) x0 = x; if (x > x1) x1 = x; }
  const h = Math.max(20, BY - y0), rowL = (f) => { const y = Math.round(y0 + h * f); for (let x = 0; x < BW; x++) if (on(x, y)) return x; return BX; }, mid = (f) => { const y = Math.round(y0 + h * f); let a = 0, c = 0; for (let x = 0; x < BW; x++) if (on(x, y)) { a += x; c++; } return c ? a / c : BX; };
  // head: highest point over the middle of the body, so a raised gun or wing never carries the hat
  const E = by.event && { leviathan: [[8, -103], [-26, -70], [12, -36]], kraken: [[1, -101], [-26, -72], [2, -44]], garuda: [[20, -95], [-10, -60], [2, -44]] }[by.event.key], u = 0.66 * scale;
  if (E) S = { h: 100 * u, top: E[0].map((v) => v * u), back: E[1].map((v) => v * u), side: E[2].map((v) => v * u), x0: -46 * u };
  else {
    let tx = BX, ty = BH; const c0 = mid(0.5), r = (x1 - x0) * 0.2;
    for (let x = Math.round(c0 - r); x <= c0 + r; x++) for (let y = 0; y < ty; y++) if (on(x, y)) { ty = y; tx = x; break; }
    const yy = Math.min(BY - 1, Math.round(ty + h * 0.05)); let a = tx, b = tx; while (on(a - 1, yy)) a--; while (on(b + 1, yy)) b++;
    const q = (x, y) => [x - BX, y - BY];
    S = { h, top: q((a + b) / 2, ty + h * 0.02), back: q(Math.min(rowL(0.3), rowL(0.42)) + h * 0.05, y0 + h * 0.34), side: q(mid(0.62), y0 + h * 0.6), x0: x0 - BX };
  }
  if (spots.size > 200) spots.clear();
  spots.set(key, S); return S;
}
function accLayer(ctx, by, p, scale, t, layer, state) {
  const m = ctx.getTransform(), S = spotsOf(by, p, Math.abs(m.a)), [sx, sy] = onShow(state) && artFor(by) ? restShift(by.kelas?.key, t, PER_SCALE * Math.abs(m.a), state === 'garasi') : [0, 0];
  ctx.save(); ctx.setTransform(m.a < 0 ? -1 : 1, 0, 0, 1, Math.round(m.e) + sx, Math.round(m.f) + sy); ctx.imageSmoothingEnabled = false; ctx.shadowBlur = 0;
  drawAcc(ctx, by, S, layer, t);
  ctx.restore();
}

// ---- MAIN PUBLIC DRAW FUNCTION ----
export function drawMecha2D(ctx, by, {
  x = 0, y = 0, scale = 1, flip = false, t = 0, state = 'idle',
  grade = null, aura = true, minimalAura = false, flare = 0,
  foe = false, hostileCol = null, recoil = 0, swing = 0,
  hitFlash = 0, rim = null, shadow = true, guard = 0, guardCol = null, wip = null,
} = {}) {
  if (!by) return;
  const cls = by.kelas?.key || 'MECHA';
  const p = paletteOf(by, foe);
  const span = CLASS_SPAN[cls] || 31;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  if (shadow) {
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 1, (cls === 'LANDSHIP' || cls === 'WARSHIP' || cls === 'SUBMARINE' || cls === 'CARRIER') && artFor(by) ? 37 : (cls === 'HOVERCRAFT' || cls === 'AIRCRAFT') && artFor(by) ? 30 : cls === 'LANDSHIP' || cls === 'CARRIER' || cls === 'WARSHIP' ? 27 : 21, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (aura && grade) {
    drawAuraBack(ctx, grade, t, { minimal: minimalAura, flare, hostile: foe, col: hostileCol, span });
  }

  ctx.save();
  if (flip) ctx.scale(-1, 1);

  if (rim) { ctx.shadowColor = rim; ctx.shadowBlur = 3; }

  const art = artFor(by);
  if (wip) drawWip(ctx, by, p, Math.round(x), Math.round(y), scale, t, wip);
  else {
    const wear = !foe && visibleAcc(by);
    if (wear) accLayer(ctx, by, p, scale, t, 'back', state);
    drawBody(ctx, by, p, { t, state, recoil, swing, guard, guardCol, hitFlash });
    if (wear) accLayer(ctx, by, p, scale, t, 'front', state);
  }
  if (art && by.atas) stampGrid(ctx, MAT_ACC_BEACON, -4, -art.top(by, scale) / scale - 4, p.map);

  if (hitFlash > 0.05 && !art) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.88, hitFlash)})`;
    ctx.fillRect(-44, -64, 88, 72);
  }
  ctx.restore();

  if (aura && grade) {
    drawAuraFront(ctx, grade, t, { minimal: minimalAura, flare, hostile: foe, col: hostileCol, span });
  }
  ctx.restore();
}

// ---- FAST 2D PORTRAIT DATA-URL CACHE ----
const pCache = new Map();
export function renderPortrait2D(by, { size = 128, foe = false, grade = null, flip = false } = {}) {
  if (!by) return '';
  const key = Object.values(by).map((it) => it?.id || it?.key || '').join('|') + `|${size}|${foe ? 1 : 0}|${grade || ''}|${flip ? 1 : 0}`;
  if (pCache.has(key)) return pCache.get(key).url;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  const fit = artFor(by)?.fit(by, size, size * 0.86);
  const sc = fit ? fit.scale : size / 70;
  drawMecha2D(g, by, {
    x: fit ? (flip || foe ? size - fit.x : fit.x) : size * 0.49,
    y: size * 0.87,
    scale: sc,
    flip: flip || foe,
    t: 0.4,
    grade: grade || null,
    aura: !!grade,
    minimalAura: true,
    foe,
    rim: foe ? '#ff3a4a' : '#45e3ff',
    shadow: true,
  });
  const url = cv.toDataURL('image/png');
  if (pCache.size > 160) pCache.delete(pCache.keys().next().value);
  pCache.set(key, { url, by, o: { size, foe, grade, flip } });
  return url;
}
// New drawings of a class arrived (kelas_pix.js): forget what was made with the older ones, and swap the portraits that are on the page.
export function freshArt(cls) {
  ghosts.clear(); spots.clear();
  for (const [key, p] of [...pCache]) if (key.includes(`-${cls[0].toLowerCase()}-px-`)) {
    pCache.delete(key); const on = [...document.images].filter((im) => im.src === p.url);
    if (on.length) { const url = renderPortrait2D(p.by, p.o); for (const im of on) im.src = url; }
  }
}
