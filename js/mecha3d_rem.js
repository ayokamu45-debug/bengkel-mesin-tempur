// Game-side builder for the Remotion part designs (src/components/mech/parts*.tsx, bundled into
// rparts.js). Same contract as mecha3d.js buildMecha: { root, parts, mats, height, width?,
// hasFrame, animate, dispose }. Every slot group is BAKED after it is built: its meshes are merged
// into one mesh per distinct material, so a machine costs a few dozen draw calls instead of
// hundreds (the episode meshes give every mesh its own material instance).
import * as THREE from '../vendor/three.module.js';
import * as RP from './rparts.js';
import { TIER } from './data.js';

const REM_S = 2.2; // Remotion units -> game units
const REM_RARITY = ['JUNK', 'COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC', 'MYTHIC', 'MYTHIC'];
const REM_CORES = ['leaking-diesel', 'coal-furnace', 'dual-turbine', 'arc-capacitor', 'cryo-cell', 'fusion-heart', 'plasma-singularity', 'void-antimatter'];
const REM_LAND_LEGS = { crawl2: 'twin-crawler', crawl4: 'quad-crawler', siege: 'siege-wheeler', half: 'halftrack', screw: 'screw-drive', foil: 'hydrofoil', wjet: 'waterjet', jet: 'jet-pack', vtol: 'vtol-fans', rotor: 'twin-rotor', prop: 'turboprop', disc: 'lift-disc', ring: 'grav-ring', fans: 'lift-fans', skirt: 'air-skirt', airc: 'sky-carrier', hoverc: 'hover-carrier', navalc: 'naval-carrier', crawlc: 'crawler-carrier' };
const REM_LAND_HULL = { fortress: 'fortress-hull', casemate: 'casemate-hull', wedgeh: 'spearhead-hull', dread: 'dread-hull', destroyer: 'destroyer-hull', cata: 'cata-hull', fighter: 'fighter-frame', bomber: 'bomber-frame', gunship: 'gunship-frame', saucer: 'saucer-hull', ringh: 'ring-hull', pod: 'pod-hull', mother: 'mother-carrier', hive: 'hive-carrier', deck: 'deck-carrier' };
// classes whose side slots use the hull-mounted set (sponsons / side defences) instead of mech arms
const REM_HULL_ARMS = new Set(['LANDSHIP', 'WARSHIP', 'AIRCRAFT', 'HOVERCRAFT', 'CARRIER']);
const REM_PYLON = new Set(['AIRCRAFT']);
const REM_NOWALL = new Set(['AIRCRAFT', 'HOVERCRAFT']);
const REM_TOP_K = { AIRCRAFT: 0.62 }; // a jet carries a smaller dorsal mount than a tank
export const REM_CLASSES = new Set(['MECHA', 'LANDSHIP', 'WARSHIP', 'AIRCRAFT', 'HOVERCRAFT', 'CARRIER']);
const REM_DEFAULT = { MECHA: ['biped', 'block'], LANDSHIP: ['crawl2', 'casemate'], WARSHIP: ['screw', 'dread'], AIRCRAFT: ['jet', 'fighter'], HOVERCRAFT: ['disc', 'saucer'], CARRIER: ['navalc', 'deck'] };
const REM_MODULES = { pack: 'power-pack', antenna: 'sensor-mast', drone: 'drone-bay', plate: 'reactive-plate' };
// floating machines bob gently [amplitude, speed]
const BOB = { AIRCRAFT: [0.14, 1.6], HOVERCRAFT: [0.07, 2] };
// v2.11: jets read too small next to mechas: the whole aircraft model is built twice as big
const CLASS_SIZE = { AIRCRAFT: 1.5 };

function remLegs(kind, r) {
  if (REM_LAND_LEGS[kind]) return REM_LAND_LEGS[kind];
  if (kind === 'digi') return 'reverse-strider';
  if (kind === 'quad') return 'crab-quad';
  if (kind === 'spider') return 'spider-4leg';
  if (kind === 'mono') return 'pogo-mono';
  return r === 0 ? 'rusty-peg' : r >= 5 ? 'titan-legs' : 'heavy-walker';
}
function remChassis(kind, r) {
  if (REM_LAND_HULL[kind]) return REM_LAND_HULL[kind];
  if (kind === 'wedge') return 'leo-striker';
  if (kind === 'dome') return 'fujin-dome';
  if (kind === 'barrel') return 'sharanga-core';
  if (kind === 'tall') return 'spire-tower';
  return r === 0 ? 'scrap-cage' : r >= 5 ? 'omega-titan' : r >= 4 ? 'arthur-fortress' : 'natasha-hull';
}
function remTop(kind, r) {
  return { rail: r >= 7 ? 'orbital-ion' : 'triple-railguns', missile: 'dual-missile-pods', mortar: r >= 4 ? 'plasma-mortars' : 'siege-howitzer',
    dish: r === 0 ? 'broken-antenna' : 'orbital-ion', mg: 'heavy-gatling', cannon: 'twin-autocannons', junk: 'broken-antenna' }[kind] || 'twin-autocannons';
}
function remArm(kind, r) {
  if (kind === 'eshield') return 'aegis-shield';
  if (kind === 'shield') return r >= 4 ? 'aegis-shield' : 'riot-shield';
  if (kind === 'junk') return 'empty-stub';
  if (kind === 'flamer') return 'flamethrower';
  if (['rocket', 'missile', 'grenade'].includes(kind)) return 'rocket-pod';
  if (['arc', 'pulse', 'beam', 'plasma'].includes(kind)) return 'emp-disruptor';
  const v2 = { scythe: 'reaper-scythe', axe: 'breaker-axe', hammer: 'quake-hammer', drill: 'bore-drill', trident: 'tri-lance',
    lance: 'jousting-lance', pile: 'pile-driver', blade: 'longblade', claw: 'crusher-claw', sniper: 'sniper-rail',
    shotgun: 'scatter-cannon', rail: 'coil-rail' }[kind];
  if (v2) return v2;
  if (['gatling', 'cannon'].includes(kind)) return 'side-autocannon';
  return 'chainsaw-claw';
}
// left arm always carries a shield: item.form names it; older/foreign items fall back by kind
function remShield(kind, r) {
  if (kind === 'shield') return r >= 5 ? 'bulwark-fold' : 'tower-shield';
  if (kind === 'junk') return 'round-buckler';
  if (['eshield', 'beam', 'arc', 'pulse', 'plasma'].includes(kind)) return 'energy-shield';
  if (['lance', 'trident', 'pile', 'drill'].includes(kind)) return 'ram-shield';
  if (['shotgun', 'rocket', 'grenade', 'missile', 'gatling', 'cannon', 'rail', 'sniper', 'flamer'].includes(kind)) return 'gun-shield';
  return 'kite-shield';
}
function remLandArm(kind) {
  if (kind === 'gatling') return 'sponson-gatling';
  if (['rail', 'sniper'].includes(kind)) return 'sponson-rail';
  if (['missile', 'rocket'].includes(kind)) return 'sponson-missile';
  if (['beam', 'plasma', 'pulse', 'arc'].includes(kind)) return 'sponson-energy';
  if (kind === 'flamer') return 'sponson-flamer';
  if (kind === 'drill') return 'ram-drill';
  if (kind === 'chainsaw') return 'ram-chainsaw';
  if (kind === 'pile') return 'ram-pile';
  if (kind === 'trident') return 'ram-harpoon';
  if (kind === 'claw') return 'ram-claw';
  return 'sponson-cannon';
}
function remLandSide(it, K) {
  const f = it.form || (it.kind === 'eshield' ? 'energy-shield' : it.kind === 'shield' ? 'tower-shield' : null);
  if (!f) return remLandArm(it.kind);
  if (REM_NOWALL.has(K)) return f === 'energy-shield' ? 'sponson-energy' : 'sponson-missile';
  return { 'energy-shield': 'field-pylon', 'gun-shield': 'gun-wall', 'ram-shield': K === 'LANDSHIP' ? 'dozer-blade' : 'slat-wall' }[f] || 'slat-wall';
}
// The armour shader + filmic lift paint a lot: pull the main paint into a deeper band.
function paintTone(hex) {
  const col = new THREE.Color(hex), h = {};
  col.getHSL(h);
  const maxL = 0.34 + (1 - h.s) * 0.26;
  col.setHSL(h.h, Math.min(1, h.s * 1.35), Math.min(h.l, maxL) * 0.92);
  return '#' + col.getHexString();
}

// ---------------------------------------------------------------- paint finish (v2.8)
// The SKEMA CAT's rarity sets the finish: common paints stay matte military; EPIK satin, LEGENDA
// polished metal, MITOS a lacquer clear-coat (EPIK+ also lose the grime/wear), UNREAL a pearl (iridescent) coat with glowing trim,
// UNBOUND mirror chrome. Applied to the built part tree before baking, so battles keep it too.
const LUX = [ // by paint tier rank: 0 RONGSOK .. 7 UNBOUND
  null, null, null,
  { metal: 0.62, rough: 0.38, coat: 0.35, coatRough: 0.2, tint: 0.25, trimMetal: 0.9, trimRough: 0.22, trimCol: true },
  { metal: 0.72, rough: 0.33, coat: 0.5, coatRough: 0.12, tint: 0.3, trimMetal: 0.95, trimRough: 0.18, trimCol: true, trimGlow: 0.15 },
  { metal: 0.78, rough: 0.32, coat: 0.6, coatRough: 0.1, tint: 0.35, trimMetal: 0.95, trimRough: 0.16, trimCol: true, trimGlow: 0.3 },
  { metal: 0.8, rough: 0.28, coat: 0.8, coatRough: 0.06, irid: 0.55, tint: 0.35, trimMetal: 1, trimRough: 0.12, trimCol: true, trimGlow: 0.9 },
  { metal: 0.96, rough: 0.16, coat: 0.8, coatRough: 0.04, irid: 0.3, tint: 0.45, trimMetal: 1, trimRough: 0.08, trimCol: true, trimGlow: 1.3 },
];
const isGrime = (m) => m.customProgramCacheKey?.() === 'grime-v1';
function luxMat(m, L, cat) {
  const keep = (n) => { n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; return n; };
  if (m.userData?.rim !== undefined) { // armour plates (primary + dark under-armour)
    let n;
    if (L.coat) {
      n = new THREE.MeshPhysicalMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(n, m);
      n.defines = { STANDARD: '', PHYSICAL: '' };
      n.clearcoat = L.coat; n.clearcoatRoughness = L.coatRough;
      if (L.irid) { n.iridescence = L.irid; n.iridescenceIOR = 1.45; }
    } else n = m.clone();
    keep(n);
    n.metalness = L.metal; n.roughness = L.rough;
    if (L.tint && cat.color) n.color.set('#ffffff').lerp(new THREE.Color(cat.color), L.tint).multiplyScalar(1.25); // richer hue under the coat
    return n;
  }
  // accent trim (AccentMat: grime shader, no texture, metalness 0.95 / 0.55)
  if (isGrime(m) && !m.map && (m.metalness === 0.95 || m.metalness === 0.55)) {
    const n = keep(m.clone());
    n.metalness = L.trimMetal; n.roughness = L.trimRough;
    if (L.trimCol && cat.trim) n.color.set(cat.trim);
    if (L.trimGlow && cat.trim) { n.emissive.set(cat.trim); n.emissiveIntensity = L.trimGlow; }
    return n;
  }
  return m;
}
function luxPaint(g, cat) {
  const L = cat?.tier ? LUX[TIER[cat.tier]?.rank] : null;
  if (!L) return;
  const swap = new Map();
  g.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    if (!swap.has(o.material)) swap.set(o.material, luxMat(o.material, L, cat));
    o.material = swap.get(o.material);
  });
  for (const [a, b] of swap) if (a !== b) a.dispose();
}

// ---------------------------------------------------------------- bake
const hexOf = (c) => (c ? c.getHexString() : '-');
const uuidOf = (t) => (t ? t.uuid : '-');
const q = (x) => (x == null ? '-' : Math.round(x * 10) / 10);
/** vc: colour leaves the key (it rides in vertex colours) and metal/rough round to 0.1, so a
 *  whole-baked battle machine collapses to a handful of draw calls. */
function matKey(m, vc) {
  return [m.type, vc ? '' : hexOf(m.color), hexOf(m.emissive), m.emissiveIntensity, vc ? q(m.metalness) : m.metalness, vc ? q(m.roughness) : m.roughness, uuidOf(m.map), uuidOf(m.normalMap),
    uuidOf(m.roughnessMap), uuidOf(m.metalnessMap), uuidOf(m.emissiveMap), uuidOf(m.aoMap), m.transparent, m.opacity, m.side, m.toneMapped,
    m.depthWrite, m.vertexColors, m.flatShading, m.blending, m.customProgramCacheKey ? m.customProgramCacheKey() : '', m.onBeforeCompile ? String(m.onBeforeCompile).length : 0, JSON.stringify(m.userData)].join('|');
}
const _v = new THREE.Vector3();
const _nm = new THREE.Matrix3();
/** Merge every static mesh under `g` into one mesh per material. Returns the kept materials.
 *  Writes transformed vertices straight into the merged arrays (no per-mesh clones). */
function bake(g, geos, vc = false) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert();
  const buckets = new Map();
  const drop = [];
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.geometry.attributes.position) return;
    const key = matKey(o.material, vc);
    let bk = buckets.get(key);
    if (!bk) buckets.set(key, (bk = { mat: o.material, list: [], n: 0, order: o.renderOrder, cols: new Set() }));
    if (o.material.color) bk.cols.add(o.material.color.getHex());
    const geo = o.geometry;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const n = geo.index ? geo.index.count : geo.attributes.position.count;
    bk.list.push({ geo, mtx: inv.clone().multiply(o.matrixWorld), n, col: o.material.color });
    bk.n += n;
    drop.push(o);
  });
  for (const o of drop) o.parent.remove(o);
  for (const ch of [...g.children]) if (!ch.isMesh && ch.children.length === 0) g.remove(ch);
  const mats = [];
  for (const bk of buckets.values()) {
    const pos = new Float32Array(bk.n * 3), nor = new Float32Array(bk.n * 3), uv = new Float32Array(bk.n * 2);
    const useVc = vc && bk.cols.size > 1;
    const col = useVc ? new Float32Array(bk.n * 3) : null;
    let w = 0;
    for (const { geo, mtx, n, col: c } of bk.list) {
      if (col) for (let t = 0; t < n; t++) { const o3 = (w + t) * 3; col[o3] = c.r; col[o3 + 1] = c.g; col[o3 + 2] = c.b; }
      _nm.getNormalMatrix(mtx);
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index;
      const flip = mtx.determinant() < 0;
      for (let t = 0; t < n; t++) {
        // mirrored transforms swap the 2nd/3rd vertex of each triangle to keep the winding
        const tt = flip ? t - (t % 3) + [0, 2, 1][t % 3] : t;
        const i = I ? I.getX(tt) : tt;
        const o3 = (w + t) * 3, o2 = (w + t) * 2;
        _v.fromBufferAttribute(P, i).applyMatrix4(mtx); pos[o3] = _v.x; pos[o3 + 1] = _v.y; pos[o3 + 2] = _v.z;
        _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); nor[o3] = _v.x; nor[o3 + 1] = _v.y; nor[o3 + 2] = _v.z;
        if (U) { uv[o2] = U.getX(i); uv[o2 + 1] = U.getY(i); }
      }
      w += n;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    let mat = bk.mat;
    if (col) {
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      mat = mat.clone();
      mat.onBeforeCompile = bk.mat.onBeforeCompile;
      mat.customProgramCacheKey = bk.mat.customProgramCacheKey;
      mat.vertexColors = true;
      mat.color.set(0xffffff);
    }
    geo.computeBoundingSphere();
    geos.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = bk.order;
    g.add(m);
    mats.push(mat);
  }
  return mats;
}

// ---------------------------------------------------------------- template cache (battle)
// Building a machine from the part tree costs ~70-130 ms; a battle spawns the same foe looks
// wave after wave. Whole-baked machines are cached by look: a repeat costs a few mesh objects
// (shared geometry, cloned materials so hit-flash / death fade stay per unit).
const TPL = new Map();
const TPL_MAX = 40;
const SLOTS = ['rangka', 'lambung', 'reaktor', 'turret', 'kiri', 'kanan', 'modul'];
function lookKey(by) {
  const c = by.cat || {};
  return JSON.stringify([by.kelas?.key, ...SLOTS.map((k) => (by[k] ? `${by[k].id ?? ''}:${by[k].kind}:${by[k].tier}:${by[k].form ?? ''}:${by[k].cls ?? ''}` : '-')),
    c.color, c.color2, c.trim, c.metal, c.rough, c.wear, c.tier, by.blok?.color]);
}
function cloneMat(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}
function fromTemplate(t) {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);
  const matMap = new Map();
  for (const x of t.meshes) {
    if (!matMap.has(x.mat)) matMap.set(x.mat, cloneMat(x.mat));
    const m = new THREE.Mesh(x.geo, matMap.get(x.mat));
    m.renderOrder = x.order;
    inner.add(m);
  }
  const own = [...matMap.values()];
  const armour = t.armour.map((m) => matMap.get(m)).filter(Boolean);
  const mats = Object.fromEntries(armour.map((m, i) => [`m${i}`, m]));
  mats.paint = armour[0] || new THREE.MeshStandardMaterial();
  mats.paint2 = armour[1] || mats.paint;
  const bob = t.bob;
  return {
    root, parts: {}, mats, height: t.height, bounds: t.bounds.clone(), hasFrame: t.hasFrame,
    animate(tt) { if (bob) inner.position.y = bob[0] + Math.sin(tt * bob[1]) * bob[0]; },
    dispose() { for (const m of own) m.dispose(); }, // geometry belongs to the cache
  };
}
/** Build (and cache) the given looks ahead of time so they never stall a running battle. */
export function prewarmRem(list) { for (const by of list) if (by && REM_CLASSES.has(by.kelas?.key || 'MECHA')) buildRemMecha(by, { whole: true }).dispose(); }

/** opts.whole: bake the whole machine as one group (battle: fewest draw calls; no per-slot parts). */
export function buildRemMecha(by = {}, opts = {}) {
  if (opts.whole) {
    const key = lookKey(by);
    let t = TPL.get(key);
    if (!t) {
      const m = buildRemMechaRaw(by, opts);
      const inner = m.root.children[0];
      const meshes = [];
      inner.traverse((o) => { if (o.isMesh) meshes.push({ geo: o.geometry, mat: o.material, order: o.renderOrder }); });
      t = { meshes, armour: Object.keys(m.mats).filter((k) => k.startsWith('m')).map((k) => m.mats[k]), height: m.height, bounds: m.bounds, hasFrame: m.hasFrame, bob: m.bob };
      TPL.set(key, t);
      if (TPL.size > TPL_MAX) { // evict the oldest look (its geometry is no longer referenced by new units)
        const [k0, t0] = TPL.entries().next().value;
        TPL.delete(k0);
        for (const x of t0.meshes) x.geo.dispose();
      }
    } else { TPL.delete(key); TPL.set(key, t); } // LRU touch
    return fromTemplate(t);
  }
  return buildRemMechaRaw(by, opts);
}

function buildRemMechaRaw(by = {}, opts = {}) {
  const root = new THREE.Group();
  const inner = new THREE.Group(); // slots live here so the bob never fights the caller's root placement
  root.add(inner);
  const parts = {};
  const geos = [];
  const allMats = new Set();
  const rankOf = (it) => (it ? TIER[it.tier].rank : 0);
  const K = by.kelas?.key || 'MECHA';
  const legs = by.rangka, body = by.lambung;
  const LK = legs?.cls === K || !legs?.cls ? legs?.kind : null;
  const BK = body?.cls === K || !body?.cls ? body?.kind : null;

  const prim = by.cat?.color ?? '#8d969e';
  const c = by.cat || {};
  const pal = { primary: paintTone(prim), secondary: c.color2 ?? '#' + new THREE.Color(prim).lerp(new THREE.Color('#23272c'), 0.7).getHexString(), accent: c.trim ?? by.blok?.color ?? '#e8a23a',
    glow: TIER[(body || legs)?.tier]?.color || '#38e8ff', metalness: c.metal ?? 0.45, roughness: c.rough ?? 0.5,
    wear: TIER[c.tier]?.rank >= TIER.EPIK.rank ? Math.min(c.wear ?? 0.3, 0.04) : c.wear ?? 0.3 }; // v2.8: EPIK+ paint is clean
  const palOf = (it) => {
    const r = rankOf(it), t = REM_RARITY[r];
    const wear = r === 0 && !(TIER[c.tier]?.rank >= TIER.EPIK.rank) ? 0.85 : pal.wear; // junk parts rust, unless the paint is EPIK+
    return RP.TIER_TRIM[t] ? { ...pal, tier: t, wear } : { ...pal, wear };
  };
  const CK = CLASS_SIZE[K] || 1;
  const slot = (key, obj, x, y, z, k = 1) => {
    const g = new THREE.Group();
    const w = new THREE.Group(); w.scale.setScalar(REM_S * k * CK); w.position.set(x * CK, y * CK, z * CK); w.add(obj); g.add(w);
    inner.add(g); parts[key] = g;
    return g;
  };

  const dk = REM_DEFAULT[K] || REM_DEFAULT.MECHA;
  const lt = remLegs(LK ?? dk[0], rankOf(legs)), ct = remChassis(BK ?? dk[1], rankOf(body));
  const hipY = RP.LEG_ANCHORS[lt].hipY, A = RP.CHASSIS_ANCHORS[ct];
  if (legs) slot('rangka', RP.legs(lt, palOf(legs)), 0, 0, 0);
  if (body) {
    slot('lambung', RP.chassis(ct, palOf(body)), 0, hipY * REM_S, 0);
    if (by.reaktor) slot('reaktor', RP.core(REM_CORES[rankOf(by.reaktor)], palOf(by.reaktor), 0, TIER[by.reaktor.tier].color), A.corePos[0] * REM_S, (hipY + A.corePos[1]) * REM_S, A.corePos[2] * REM_S);
    if (by.turret) slot('turret', RP.top(remTop(by.turret.kind, rankOf(by.turret)), palOf(by.turret), A.topSpacingX), 0, (hipY + A.topY) * REM_S, 0, REM_TOP_K[K] || 1);
    for (const [key, s] of [['kiri', -1], ['kanan', 1]]) {
      const it = by[key];
      if (!it) continue;
      const obj = REM_HULL_ARMS.has(K)
        ? RP.landArm(key === 'kiri' ? remLandSide(it, K) : remLandArm(it.kind), palOf(it), s, A.sideX, 0, rankOf(it), REM_PYLON.has(K) ? 'pylon' : 'hull')
        : RP.arm(key === 'kiri' ? it.form || remShield(it.kind, rankOf(it)) : remArm(it.kind, rankOf(it)), palOf(it), s, A.sideX, 0, rankOf(it));
      slot(key, obj, 0, (hipY + A.sideY) * REM_S, 0);
    }
    if (by.modul) {
      const m = RP.MODULE_MOUNT[ct] || [A.sideY, -0.9];
      slot('modul', RP.module(REM_MODULES[by.modul.kind] || 'power-pack', palOf(by.modul)), 0, (hipY + m[0]) * REM_S, m[1] * REM_S);
    }
  }
  luxPaint(inner, by.cat);
  for (const g of opts.whole ? [inner] : Object.values(parts)) for (const m of bake(g, geos, !!opts.whole)) allMats.add(m);

  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const hasFrame = !!(legs || body);
  const height = hasFrame && !bounds.isEmpty() ? Math.max(1, bounds.max.y) : 5.5;
  // materials the battle may flash / fade / darken: everything except the glow emitters
  const armour = [...allMats].filter((m) => !(m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.2));
  const mats = Object.fromEntries(armour.map((m, i) => [`m${i}`, m]));
  mats.paint = armour[0] || new THREE.MeshStandardMaterial();
  mats.paint2 = armour[1] || mats.paint;
  const bob = hasFrame ? BOB[K] || (lt === 'sky-carrier' ? [0.1, 1.4] : null) : null;
  return {
    root, parts, mats, height, bounds, hasFrame, bob,
    animate(t) { if (bob) inner.position.y = bob[0] + Math.sin(t * bob[1]) * bob[0]; },
    dispose() { for (const g of geos) g.dispose(); for (const m of allMats) m.dispose(); },
  };
}
