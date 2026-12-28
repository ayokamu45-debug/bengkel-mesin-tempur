// Centralized MECHA Right Arm / Weapon Artwork Catalog (35 Unique Designs)
// Scope: MECHA Right Arm (`kanan` / `arm_r`) slot ONLY.
// Art Direction v9.4: Native low-res chunky industrial pixel-art fidelity (no smooth vector/AA) +
// humanoid 3/4-right MECHA anatomy (shoulder -> upper arm -> elbow -> forearm -> fist) on the
// near-side anatomical Right Arm (`kanan` / `arm_r`, viewer's LEFT, z: 70), with far-side Left
// Shield Arm (`kiri` / `arm_l`, viewer's RIGHT, z: 35) kept plain/consistent.
// Revised distinct visual identities for Legenda (Sunbreaker), Mitos (Phoenix Eclipse), and
// Unreal (Void Halo), preserving Biasa–Epik and iconic Unbound (Genesis Crown).
// Base art reviewed with all cosmetic effects disabled + native-res & enlarged nearest-neighbor views.
// Engine integration stays paused; existing data.js / rules.js / mecha2d.js are untouched.
// Preserves existing game TIER stat budgets/OP values and paint-palette compatibility.

export const WEAPON_ART_DIRECTION = {
  version: '9.4-native-pixel-hierarchy',
  baseReviewMode: 'cosmetic-effects-disabled',
  cosmeticEffectsDefaultEnabled: false,
  anatomy: 'humanoid-connected (shoulder -> upper arm -> elbow -> forearm -> fist)',
  referencePriority: {
    renderingTextureShading: 'original-industrial-pixel-art-reference (native low-res grid, chunky pixel clusters, 1px stair-stepped outline)',
    silhouetteVarietyProportions: 'v9.4 compact-mecha 7-tier lineup (Unbound preserved; Legenda/Mitos/Unreal revised)',
  },
  rules: [
    'Use native low-resolution pixel art with crisp, deliberate pixel clusters on a consistent logical grid.',
    'Use strong shadow shapes, selective metallic highlights, weathered blue-gray steel, subtle olive wear, top-left lighting, and restrained crimson accents.',
    'No smooth gradients, anti-aliasing, vector outlines, painterly textures, or blur; display previews with nearest-neighbor scaling.',
    'Preserve humanoid MECHA arm anatomy (shoulder -> upper arm -> elbow -> forearm -> fist) cleanly mounted on the near-side Right Arm (viewer-left for 3/4-right facing) with zero exposed sockets, duplicate limbs, or floating parts.',
    'Maintain strict visual prestige hierarchy: Biasa < Langka < Epik < Legenda < Mitos < Unreal < Unbound.',
    'Keep optional higher-rarity pixel effects in separate toggleable overlay layers after base silhouettes are approved.',
  ],
};

// Optional separate cosmetic pixel-effect profiles (OFF by default; produced only after base approval).
export const COSMETIC_EFFECT_PROFILES = {
  BIASA:   { enabledByDefault: false, hasEffect: false, style: 'none', overlaySlot: null },
  LANGKA:  { enabledByDefault: false, hasEffect: false, style: 'none', overlaySlot: null },
  EPIK:    { enabledByDefault: false, hasEffect: true,  style: 'subtle-pixel-glint',      overlaySlot: 'arm_r_fx' },
  LEGENDA: { enabledByDefault: false, hasEffect: true,  style: 'crisp-edge-sparks',       overlaySlot: 'arm_r_fx' },
  MITOS:   { enabledByDefault: false, hasEffect: true,  style: 'drifting-pixel-embers',   overlaySlot: 'arm_r_fx' },
  UNREAL:  { enabledByDefault: false, hasEffect: true,  style: 'orbiting-pixel-motes',    overlaySlot: 'arm_r_fx' },
  UNBOUND: { enabledByDefault: false, hasEffect: true,  style: 'sovereign-pixel-shimmer', overlaySlot: 'arm_r_fx' },
};

export const WEAPON_RARITIES = [
  { key: 'BIASA',   label: 'Biasa',   dropRate: 45.0, perItemRate: 9.0, rank: 0, budget: 8,  op: 0.00, color: '#6fdc7e', fill: '#224a29', ink: '#e8ffe9' },
  { key: 'LANGKA',  label: 'Langka',  dropRate: 25.0, perItemRate: 5.0, rank: 1, budget: 13, op: 0.03, color: '#4fa8ff', fill: '#193d6b', ink: '#e6f3ff' },
  { key: 'EPIK',    label: 'Epik',    dropRate: 15.0, perItemRate: 3.0, rank: 2, budget: 21, op: 0.07, color: '#c27dff', fill: '#3c1e69', ink: '#f4e8ff' },
  { key: 'LEGENDA', label: 'Legenda', dropRate: 8.0,  perItemRate: 1.6, rank: 3, budget: 31, op: 0.12, color: '#ffa133', fill: '#592b07', ink: '#fff1d6' },
  { key: 'MITOS',   label: 'Mitos',   dropRate: 4.5,  perItemRate: 0.9, rank: 4, budget: 43, op: 0.20, color: '#ff4d6a', fill: '#470b17', ink: '#ffe0e6' },
  { key: 'UNREAL',  label: 'Unreal',  dropRate: 2.0,  perItemRate: 0.4, rank: 5, budget: 60, op: 0.30, color: '#2ff5d8', fill: '#082c30', ink: '#e0fffb' },
  { key: 'UNBOUND', label: 'Unbound', dropRate: 0.5,  perItemRate: 0.1, rank: 6, budget: 84, op: 0.45, color: '#f1ecff', fill: '#181129', ink: '#ffffff' },
];

export const WEAPON_RARITY = Object.fromEntries(WEAPON_RARITIES.map((r) => [r.key, r]));

// Shared Right Arm socket contract for 3/4-right facing humanoid MECHA.
// Near-side anatomical Right Arm (`kanan` / `arm_r`) mounts on viewer's LEFT (z: 70, overlapping torso bevel).
// Far-side anatomical Left Shield Arm (`kiri` / `arm_l`) mounts on viewer's RIGHT (z: 35, behind torso bevel).
export const RIGHT_ARM_SOCKET = {
  slot: 'kanan',
  assetSlot: 'arm_r',
  viewerSide: 'near-left',
  renderOrder: 70,
  perspective: 'three-quarter-right',
  anchor: { x: 0.78, y: 0.24 },
  stagePivot: { x: -34, y: -206 },
  targetHeightPx: 196,
  logicalPivot: [13, 6],
  paintCompatible: true,
};

const FOCUS_KEY = { t: 'tembak', b: 'baja', l: 'lincah', e: 'energi' };

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

// Mirrors js/data.js makeStats() so weapon stats stay 100% consistent with existing game balance.
function computeGameStats(id, rarityKey, focusCode) {
  const r = WEAPON_RARITY[rarityKey];
  const budget = r.budget + ((hashStr(id) % 3) - 1);
  const w = { tembak: 1, baja: 1, lincah: 1, energi: 1 };
  w[FOCUS_KEY[focusCode] || 'tembak'] += 3;
  w.tembak += 1; // Right Arm slot focus
  const sum = w.tembak + w.baja + w.lincah + w.energi;
  return {
    tembak: Math.max(0, Math.round((budget * w.tembak) / sum)),
    baja:   Math.max(0, Math.round((budget * w.baja) / sum)),
    lincah: Math.max(0, Math.round((budget * w.lincah) / sum)),
    energi: Math.max(0, Math.round((budget * w.energi) / sum)),
  };
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// [rarityKey, name, visualDescription, focusCode, combatKind, silhouetteBrief]
const RAW_WEAPONS = [
  // Biasa (45% -> 9% each)
  ['BIASA', 'Rustfang',      'broad, weathered rectangular silhouette',             't', 'cannon',   'Compact, stubby bolted rectangular salvage block mounted tightly beside the upper-left socket hub; heavy rivets, flat welded steel plates, minimal negative space.'],
  ['BIASA', 'Iron Echo',     'elongated gray silhouette, simple panel motif',       't', 'gatling',  'Elongated straight gray industrial forearm casing with clean parallel panel seams, recessed bolt lines, simple tubular silhouette, and matte weathered steel finish.'],
  ['BIASA', 'Copper Warden', 'chunky outline with copper accents',                  'b', 'hammer',   'Chunky bulky square-shouldered industrial arm housing in dark weathered steel with muted oxidized copper bracing bands and heavy corner rivets.'],
  ['BIASA', 'Slate Edge',    'flat angular silhouette, worn steel finish',          'l', 'blade',    'Flat chamfered angular wedge-profile steel forearm module with sharp straight bevel edges, scuffed slate-gray plating, and minimal dark mechanical elbow.'],
  ['BIASA', 'Iron Patch',    'uneven panel shapes, visible repairs',                'b', 'drill',    'Asymmetrical mismatched scrap-welded armor patches bolted unevenly across a weathered steel forearm with visible seam welds and exposed elbow strut.'],

  // Langka (25% -> 5% each)
  ['LANGKA', 'Frost Talon',   'curved outline, pale blue accents',                  'l', 'claw',     'Streamlined forward-curved twin-caliper talon chassis opening into two sharp asymmetrical pincer arcs with wide hollow negative space between the jaws.'],
  ['LANGKA', 'Storm Coil',    'angular outline, decorative spiral motif',           'e', 'arc',      'Angular beveled steel arm casing featuring a decorative concentric spiral coil relief wrapped along the mid-housing with subtle electric pale-blue pinpoints.'],
  ['LANGKA', 'Obsidian Fang', 'dark tapered silhouette, polished finish',           't', 'sniper',   'Sleek dark gunmetal tapered fang-shaped forearm narrowing sharply toward the tip with crisp specular steel edge highlights and dark recessed joints.'],
  ['LANGKA', 'Silver Crest',  'stepped outline, silver edge highlights',            'b', 'lance',    'Stepped three-tier overlapping steel armor plates rising along the upper forearm ridge with bright machined silver bevel highlights and tight rivets.'],
  ['LANGKA', 'Ember Arc',     'curved geometric profile, warm orange accents',      't', 'flamer',   'Curved geometric arched casing in dark blue-gray steel with recessed thermal vents and crisp small warm ember-orange indicator accents.'],

  // Epik (15% -> 3% each)
  ['EPIK', 'Crimson Crescent', 'crescent-inspired outline, crimson details',        't', 'scythe',   'Tall vertical armored crescent-arc carapace sweeping high upward and downward around a deep recessed hollow C-shaped negative space center; tiny matte crimson slit detail only.'],
  ['EPIK', 'Thunder Veil',     'zigzag panel motif, thin light accents',            'e', 'arc',      'Interlocking angular zigzag armor plates forming a shrouded geometric forearm profile with thin crisp pale-cyan light seam accents.'],
  ['EPIK', 'Phantom Crest',    'asymmetrical outline, muted violet details',        'l', 'blade',    'Asymmetrical swept stealth-wing crest silhouette jutting unevenly from the upper and lower forearm in dark weathered steel with muted violet slit inlays.'],
  ['EPIK', 'Glacier Prism',    'faceted icy-blue surface pattern',                  'e', 'plasma',   'Multi-faceted crystalline hexagonal steel armor planes creating a sharp diamond-cut forearm silhouette with crisp icy-blue facet highlights.'],
  ['EPIK', 'Ember Spiral',     'layered geometric spiral motif',                    't', 'rocket',   'Layered overlapping spiral-chevron geometric armor rings spiraling around a sturdy weathered steel forearm with subtle warm ember-orange core dots.'],

  // Legenda (8% -> 1.6% each)
  ['LEGENDA', 'Sunbreaker',    'bold sun-inspired silhouette',                      't', 'plasma',   'Premium radial-armor humanoid right arm: broad multi-layered stepped shoulder pauldron, armored upper arm and dark elbow, and commanding circular radial spoked armor disc mounted over the forearm gauntlet with wide beveled geometric plates, crisp open radial slots, and a single matte crimson center hub dot.'],
  ['LEGENDA', 'Leviathan Fang','sweeping outline, scale-like surface pattern',      't', 'rail',     'Long sweeping curved marine-fang silhouette covered in overlapping riveted scale-like armor plates in weathered blue-gray steel with deep shadow seams.'],
  ['LEGENDA', 'Golden Oath',   'refined gold trim, geometric engraving',            'b', 'lance',    'Regal sculpted armored forearm in dark desaturated steel framed by refined pale-gold edge trim and crisp geometric relief engraving panels.'],
  ['LEGENDA', 'Aurora Crown',  'elegant stepped silhouette, subtle teal accents',   'e', 'pulse',    'Elegant multi-stepped terraced architectural silhouette tapering gracefully forward with crisp subtle teal line accents nestled in dark grooves.'],
  ['LEGENDA', 'Obsidian Veil', 'dramatic dark-metal profile, silver edges',         'l', 'scythe',   'Dramatic swept-back dark obsidian-steel shroud silhouette with razor-sharp machined silver edge highlights and deep mechanical shadow contrast.'],

  // Mitos (4.5% -> 0.9% each)
  ['MITOS', 'Phoenix Eclipse', 'sweeping wing-inspired decorative motif',           't', 'beam',     'Extraordinary mechanical seraph wing humanoid right arm: swept multi-tiered feathered wing-pauldron with layered angular steel pinion plates arching boldly beyond the shoulder, ribbed dark-steel upper arm and elbow, and dramatic twin-sweep wing-blade forearm gauntlet flaring upward-back and downward-forward with crisp feather-tip negative space.'],
  ['MITOS', 'Astral Vortex',   'concentric geometric patterns',                     'e', 'plasma',   'Sculpted concentric circular-and-octagonal geometric armor rings framing a deep recessed core node on a dark blue-gray steel mecha arm.'],
  ['MITOS', 'Hydra Veil',      'branching abstract silhouette',                     't', 'missile',  'Branching three-pronged asymmetrical abstract armored silhouette splitting into tiered dark steel crests with tiny crimson tip accents.'],
  ['MITOS', 'Lunar Prism',     'moon-inspired faceted surfaces',                    'e', 'rail',     'Crescent-and-orb moon-inspired faceted steel silhouette with crisp pale-silver geometric planes and deep lunar-slate crevices.'],
  ['MITOS', 'Celestial Crest', 'elaborate star-patterned finish',                   'e', 'beam',     'Elaborate four-point star-crest armored silhouette with precision-engraved dark steel geometry and crisp pale-gold star point accents.'],

  // Unreal (2% -> 0.4% each)
  ['UNREAL', 'Void Halo',      'floating halo motif with subtle cyan light',        'e', 'beam',     'Architectural otherworldly humanoid right arm distinct from Mitos: pointed vertical elongated diamond-hexagon bright pale-steel shoulder frame housing a suspended dark-gunmetal faceted monolith core encircled by a sleek tilted diagonal orbital ring with open hollow air gaps, dark open-truss upper arm and elbow, and angled diamond-hex dark-core forearm gauntlet with bright machined frame and tiny matte crimson center pinpoint (effects off).'],
  ['UNREAL', 'Prism Tempest',  'crystalline geometric surfaces',                    't', 'rail',     'Jagged multi-faceted crystalline storm-prism forearm silhouette composed of sharp angular dark-steel and translucent pale-cyan crystal planes.'],
  ['UNREAL', 'Spectral Bloom', 'translucent petal-like decoration',                 'e', 'pulse',    'Layered fanning geometric petal-like armor fins blooming outward around a dark mechanical forearm core with crisp translucent pale-teal edge highlights.'],
  ['UNREAL', 'Nebula Arc',     'layered violet and blue accents',                   'e', 'arc',      'Double-arched sweeping futuristic steel contour with layered dark-violet and steel-blue geometric inlays and precision-cut shadow vents.'],
  ['UNREAL', 'Quantum Crown',  'abstract floating geometric ornament',              'e', 'beam',     'Precision dark-steel forearm crowned by small detached floating triangular and diamond geometric ornaments hovering above the upper spine.'],

  // Unbound (0.5% -> 0.1% each)
  ['UNBOUND', 'Genesis Crown',    'three-point crown motif, dark steel and pale gold', 't', 'beam',   'Preserved iconic sovereign humanoid right arm: monumental towering three-spire cathedral crown shoulder pauldron with hollow diamond cutouts and single matte crimson diamond keystone (viewer-left near shoulder only), armored upper arm and dark elbow, and vaulted three-spire diamond-cutout cathedral forearm gauntlet with clenched mechanical fist.'],
  ['UNBOUND', 'Eclipse Eternal',  'dramatic eclipse motif, dark metallic contrast',    't', 'rail',   'Dramatic circular eclipse-ring silhouette split by a dark obsidian-steel disc and razor-bright silver-white rim contrast along the forearm axis.'],
  ['UNBOUND', 'Singularity Zero', 'concentric abstract geometry, luminous center',     'e', 'beam',   'Monumental nested concentric octagonal abstract steel geometry framing a crisp concentrated luminous pale-cyan core pinpoint with zero blurry bloom.'],
  ['UNBOUND', 'Sovereign Halo',   'monumental crown-inspired silhouette',              'b', 'rail',   'Grand towering crown-and-halo architectural silhouette with sweeping tiered sovereign steel crests, pale-gold filigree edges, and tiny crimson accents.'],
  ['UNBOUND', 'Origin Prism',     'refined crystalline pattern with subtle accents',   'e', 'beam',   'Masterwork sculpted multi-faceted crystalline prism silhouette in dark forged steel with razor-crisp geometric planes and subtle prismatic pale-cyan/gold pinpoints.'],
];

export const MECHA_WEAPONS = RAW_WEAPONS.map(([rarityKey, name, visualDescription, focus, combatKind, visualBrief], index) => {
  const r = WEAPON_RARITY[rarityKey];
  const s = slug(name);
  const id = `mecha-weapon-${s}`;
  return {
    id,
    index: index + 1,
    name,
    short: name.toUpperCase(),
    slot: 'kanan',
    assetSlot: 'arm_r',
    cls: 'MECHA',
    tier: rarityKey,
    rarity: rarityKey,
    rarityLabel: r.label,
    rarityRank: r.rank,
    dropRate: r.perItemRate,
    w: r.perItemRate,
    kind: combatKind,
    visualDescription,
    visualBrief,
    spritePath: `assets/weapons/arm_r/${id}.png`,
    effectOverlayPath: COSMETIC_EFFECT_PROFILES[rarityKey]?.hasEffect
      ? `assets/weapons/arm_r_fx/${id}_fx.png`
      : null,
    cosmeticEffect: { ...COSMETIC_EFFECT_PROFILES[rarityKey] },
    pivot: { ...RIGHT_ARM_SOCKET.stagePivot },
    anchor: { ...RIGHT_ARM_SOCKET.anchor },
    logicalPivot: [...RIGHT_ARM_SOCKET.logicalPivot],
    renderOrder: RIGHT_ARM_SOCKET.renderOrder,
    paintCompatible: true,
    stats: computeGameStats(id, rarityKey, focus),
  };
});

export const MECHA_WEAPON_BY_ID = Object.fromEntries(MECHA_WEAPONS.map((w) => [w.id, w]));

export const MECHA_WEAPONS_BY_RARITY = Object.fromEntries(
  WEAPON_RARITIES.map((r) => [r.key, MECHA_WEAPONS.filter((w) => w.rarity === r.key)]),
);

// Weighted random roll: 1) roll rarity (sum = 100%), 2) uniform 1-of-5 within rarity (20% each).
export function rollMechaWeapon(rng = Math.random) {
  const total = WEAPON_RARITIES.reduce((a, r) => a + r.dropRate, 0);
  let roll = rng() * total;
  let picked = WEAPON_RARITIES[WEAPON_RARITIES.length - 1];
  for (const r of WEAPON_RARITIES) {
    roll -= r.dropRate;
    if (roll < 0) { picked = r; break; }
  }
  const pool = MECHA_WEAPONS_BY_RARITY[picked.key];
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}
