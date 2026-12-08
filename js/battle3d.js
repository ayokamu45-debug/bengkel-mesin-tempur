// 3D auto-battle view (v0.8). Same contract as the old pixel board view: placement mode (drag or
// tap a machine, then tap a cell inside the three deploy rows) and fight mode, which runs the
// combat engine on its fixed tick and turns its events into 3D effects. Every allied machine
// is the same procedural model as in the hangar (accessories included); enemies are built from
// the same kit in a hostile paint scheme. Rendered at half resolution for the pixel look.
import * as THREE from '../vendor/three.module.js';
import { buildMecha } from './mecha3d.js';
import { prewarmRem } from './mecha3d_rem.js';
import { makeAura } from './aura.js';
import { envFor } from './env.js';
import { WHEELS, hash } from './data.js';
import { step, DT, legalCell, cellsOf, spotFor } from './combat.js';
import { ROLES, skillCost, canStand, BOARD } from './rules.js';
import { BIOME } from './battle.js';
import { drawText, measure } from './pixfont.js';

const PIXEL = 1.25; // v0.9: finer than before so the machines read better
const COLS = BOARD.cols, ROWS = BOARD.rows;
const DMG_COL = { kin: '#ffd34a', eng: '#45e3ff', ldk: '#ff8a3a' };
const WEAK_OF = { ringan: 'kin', lapis: 'ldk', berat: 'eng' };
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false };
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 2 ** 32; };
const wx = (x) => x - COLS / 2, wz = (y) => y - ROWS / 2;

// ---- shared renderer (one WebGL context for every fight) --------------------------------
let R = null;
function renderer(canvas) {
  if (R && R.canvas === canvas) return R;
  if (R) { R.r.dispose(); R.r.forceContextLoss?.(); }
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace;
  R = { canvas, r };
  return R;
}

// Disposing the last material that uses a shader program frees it, so every new round
// recompiled the same ~12 shaders (a visible stall). Before a board is torn down, one stand-in
// per program is compiled into a hidden scene that lives with the renderer and holds the
// program for the next board.
const KEEP_GEO = new THREE.BufferGeometry();
KEEP_GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
function keepPrograms(gl, scene, camera) {
  if (!R || R.r !== gl) return;
  const k = (R.keep ??= { scene: new THREE.Scene(), progs: new Set() });
  let added = false;
  scene.traverse((o) => {
    if (!o.material || Array.isArray(o.material) || !(o.isMesh || o.isSprite || o.isLine || o.isPoints)) return;
    const p = gl.properties.get(o.material).currentProgram;
    if (!p || k.progs.has(p) || k.progs.size > 64) return;
    k.progs.add(p);
    const c = o.material.clone();
    c.onBeforeCompile = o.material.onBeforeCompile;
    c.customProgramCacheKey = o.material.customProgramCacheKey;
    let st;
    try { st = o.isInstancedMesh ? new THREE.InstancedMesh(KEEP_GEO, c, 1) : o.isSprite ? new THREE.Sprite(c) : new o.constructor(KEEP_GEO, c); } catch { return; }
    if (o.isInstancedMesh && o.instanceColor) st.setColorAt(0, new THREE.Color());
    k.scene.add(st);
    added = true;
  });
  if (added) gl.compile(k.scene, camera, scene);
}

// The arena is ~550 separate scenery meshes (tiles, crates, buildings): one draw call each,
// the bulk of a battle frame. Nothing in it moves after it is built, so every mesh added since
// `from` is baked into one mesh per material (world transforms written into the vertices).
const _mv = new THREE.Vector3(), _mn = new THREE.Matrix3();
function mergeStatic(scene, from, skip, keep) {
  scene.updateMatrixWorld(true);
  const buckets = new Map();
  const tops = scene.children.slice(from);
  for (const top of tops) {
    if (top === skip || top.isLight) continue;
    top.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o === skip || Array.isArray(o.material) || o.children.length) return;
      const g = o.geometry;
      if (!g.attributes.normal) return;
      let bk = buckets.get(o.material);
      if (!bk) buckets.set(o.material, (bk = { list: [], n: 0, uv: true }));
      const n = g.index ? g.index.count : g.attributes.position.count;
      bk.list.push({ o, n });
      bk.n += n;
      if (!g.attributes.uv) bk.uv = false;
    });
  }
  for (const [mat, bk] of buckets) {
    if (bk.list.length < 2) continue;
    const pos = new Float32Array(bk.n * 3), nor = new Float32Array(bk.n * 3), uv = bk.uv ? new Float32Array(bk.n * 2) : null;
    let w = 0;
    for (const { o, n } of bk.list) {
      const mtx = o.matrixWorld, G = o.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, I = G.index;
      _mn.getNormalMatrix(mtx);
      const flip = mtx.determinant() < 0;
      for (let t = 0; t < n; t++) {
        const tt = flip ? t - (t % 3) + [0, 2, 1][t % 3] : t;
        const i = I ? I.getX(tt) : tt, o3 = (w + t) * 3;
        _mv.fromBufferAttribute(P, i).applyMatrix4(mtx); pos[o3] = _mv.x; pos[o3 + 1] = _mv.y; pos[o3 + 2] = _mv.z;
        _mv.fromBufferAttribute(N, i).applyMatrix3(_mn).normalize(); nor[o3] = _mv.x; nor[o3 + 1] = _mv.y; nor[o3 + 2] = _mv.z;
        if (uv) { uv[(w + t) * 2] = U.getX(i); uv[(w + t) * 2 + 1] = U.getY(i); }
      }
      w += n;
      o.parent.remove(o);
    }
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = bk.list[0].o.renderOrder;
    scene.add(m);
  }
  for (const top of tops) if (top.isGroup && !top.children.length) scene.remove(top);
}

// ---- enemy looks: built from the parts kit, painted hostile -----------------------------
const findItem = (slot, pred) => WHEELS.find((w) => w.key === slot).items.find(pred);
// v1.0: every enemy type has several builds, picked at random per unit, in a hostile palette,
// and their parts get rarer (glowing seams, auras) the further the campaign goes.
const FOE_LOOK = {
  trooper: { kelas: 'MECHA', legs: ['biped', 'digi', 'biped'], body: ['block', 'wedge', 'dome'], kanan: ['gatling', 'shotgun', 'pulse', 'cannon'], kiri: ['shield', 'axe', 'grenade', null] },
  tank: { kelas: 'LANDSHIP', legs: ['crawl2', 'crawl4', 'half'], body: ['casemate', 'wedgeh', 'fortress'], turret: ['cannon', 'rail', 'mg'] },
  arty: { kelas: 'LANDSHIP', legs: ['siege', 'crawl2'], body: ['casemate', 'fortress'], turret: ['mortar', 'missile'] },
  cmdr: { kelas: 'MECHA', legs: ['quad', 'spider'], body: ['tall', 'dome'], kanan: ['rail', 'beam', 'plasma'], turret: ['dish'] },
  boss: { kelas: 'MECHA', legs: ['spider', 'quad'], body: ['block', 'dome'], kanan: ['gatling', 'plasma'], kiri: ['hammer', 'axe'], turret: ['missile', 'rail'], modul: ['pack'] },
  mini: { kelas: 'MECHA', legs: ['digi', 'biped'], body: ['wedge', 'block'], kanan: ['cannon', 'rail'], kiri: ['axe', 'chainsaw'], turret: ['rail', 'missile'] },
  jet: { kelas: 'AIRCRAFT', legs: ['jet', 'vtol'], body: ['fighter', 'bomber'], kanan: ['gatling', 'rocket'] },
  heli: { kelas: 'AIRCRAFT', legs: ['rotor', 'vtol'], body: ['gunship'], kanan: ['gatling', 'rocket'], turret: ['missile', 'mg'] },
  gunboat: { kelas: 'WARSHIP', legs: ['wjet', 'foil'], body: ['destroyer', 'cata'], turret: ['cannon', 'mg'] },
  frigate: { kelas: 'WARSHIP', legs: ['screw'], body: ['dread', 'destroyer'], turret: ['missile', 'cannon'], modul: ['pack', 'antenna'] },
  sniper: { kelas: 'MECHA', legs: ['digi', 'biped'], body: ['tall', 'wedge'], kanan: ['sniper', 'rail'], modul: ['antenna'] },
  brute: { kelas: 'MECHA', legs: ['biped', 'quad'], body: ['block', 'barrel'], kanan: ['hammer', 'drill', 'chainsaw'], kiri: ['shield', 'claw'] },
  hover: { kelas: 'HOVERCRAFT', legs: ['skirt', 'fans', 'disc'], body: ['pod', 'saucer'], kanan: ['pulse', 'gatling'], turret: ['mg', 'cannon'] },
};
const FOE_PAINT = ['#7a2b2b', '#5d3b2a', '#4a2a3a', '#6a4a22', '#3a2a2e', '#7a3a1a', '#5a1e2a', '#4e4a3a'];
const FOE_TIER = ['BIASA', 'LANGKA', 'EPIK'];
const pickR = (a) => a[Math.floor(Math.random() * a.length)];
function foeBy(k, ch = 1) {
  const L = FOE_LOOK[k];
  if (!L) return null;
  const tier = k === 'boss' ? 'MITOS' : k === 'mini' ? 'LEGENDA' : FOE_TIER[Math.min(FOE_TIER.length - 1, Math.floor(Math.random() * (ch + 0.6)))];
  const pick = (slot, kind, cls) => { if (!kind) return undefined; const it = findItem(slot, (x) => x.kind === kind && (!cls || x.cls === cls)); return it ? { ...it, tier } : undefined; };
  const opt = (v) => (Array.isArray(v) ? pickR(v) : v);
  const kiri = opt(L.kiri);
  return {
    kelas: { key: L.kelas }, cat: { color: pickR(FOE_PAINT) },
    rangka: pick('rangka', opt(L.legs), L.kelas), lambung: pick('lambung', opt(L.body), L.kelas),
    kanan: pick('kanan', opt(L.kanan)), kiri: kiri && (pick('kiri', kiri) || pick('kanan', kiri)),
    turret: pick('turret', opt(L.turret)), modul: pick('modul', opt(L.modul)),
  };
}
const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
const BOX = new THREE.BoxGeometry(1, 1, 1);
const MECH_K = 1.35; // v2.2: enemy machines drawn 1.35x bigger
const ALLY_K = 1.12; // our own machines a bit smaller than the enemy's
// grade reads at a glance: each step up the ladder is a clearly bigger machine
// SS / S match their 2x2 / 2x1 deploy footprint; below that a smaller step per grade
const GRADE_K = { GOD: 3.1, 'EX+': 2.8, EX: 2.6, 'SSS+': 2.3, SSS: 2.15, SS: 1.95, S: 1.55, A: 1.12, B: 1, C: 0.94, D: 0.9, E: 0.86, F: 0.82 };
const SHIP_K = 1.8; // warships drawn larger (long hulls lose out to the footprint rule)
const AIR_K = 1; // battle: aircraft stay normal size (bigger only in the hangar)
function box(p, mat, w, h, d, x, y, z) { const m = new THREE.Mesh(BOX, mat); m.scale.set(w, h, d); m.position.set(x, y, z); p.add(m); return m; }
// Small quadcopter drone (enemy drones and allied summons).
function droneModel(col, body = '#2a3038') {
  const g = new THREE.Group();
  const mats = [lam(body), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })];
  box(g, mats[0], 0.9, 0.3, 0.9, 0, 0, 0);
  box(g, mats[1], 0.3, 0.12, 0.3, 0, 0.2, 0.3);
  const rotors = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    box(g, mats[0], 0.12, 0.12, 0.7, sx * 0.45, 0.05, sz * 0.45).rotation.y = Math.PI / 4 * sx * sz;
    const r = box(g, new THREE.MeshBasicMaterial({ color: '#9aa4ad', transparent: true, opacity: 0.5 }), 0.7, 0.03, 0.08, sx * 0.62, 0.18, sz * 0.62);
    rotors.push(r);
  }
  return { root: g, mats: { body: mats[0] }, animate: (t) => rotors.forEach((r, i) => { r.rotation.y = t * 30 + i; }), dispose() { mats.forEach((m) => m.dispose()); } };
}
function genModel() {
  const g = new THREE.Group();
  const m = { dark: lam('#2a2e34'), metal: lam('#6b7680') };
  const core = new THREE.MeshBasicMaterial({ color: '#ff5a3a', toneMapped: false });
  box(g, m.dark, 2.4, 0.6, 2.4, 0, 0.3, 0);
  box(g, m.metal, 1.4, 2.6, 1.4, 0, 1.9, 0);
  const c = box(g, core, 0.9, 0.9, 1.5, 0, 2.2, 0);
  for (const s of [-1, 1]) box(g, m.dark, 0.3, 3.4, 0.3, s * 0.9, 1.7, 0.9);
  return { root: g, mats: m, animate: (t) => { c.scale.y = 0.8 + 0.3 * Math.sin(t * 6); }, dispose() { Object.values(m).forEach((x) => x.dispose()); core.dispose(); } };
}

// Pixel-font text as a texture (cached).
const texCache = new Map();
function textTex(text, col, s = 2) {
  const key = `${text}|${col}|${s}`;
  let t = texCache.get(key);
  if (t) return t;
  const cv = document.createElement('canvas');
  cv.width = measure(text) * s + 4; cv.height = 7 * s + 4;
  drawText(cv.getContext('2d'), text, 2, 2, s, col, '#000');
  t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { w: cv.width, h: cv.height };
  if (texCache.size > 300) { const k0 = texCache.keys().next().value; texCache.get(k0).dispose(); texCache.delete(k0); }
  texCache.set(key, t);
  return t;
}

// soft radial textures for glow flashes and smoke puffs
function radialTex(stops) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const GLOW_TEX = radialTex([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]);
const SMOKE_TEX = radialTex([[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]);
const FOE_SHOT_COL = { sniper: '#ff3a5a', jet: '#ffb060', heli: '#ffb060', hover: '#ff7ad8', frigate: '#ff8a3a', gunboat: '#ffd34a', brute: '#ff6a5a', cmdr: '#ff4df0' };

let popText = true;
export const setPopText = (on) => { popText = on; };

export function createBoardView(canvas, b, { place = null, onPlace, onEnd, onTick } = {}) {
  const { r: gl } = renderer(canvas);
  const scene = new THREE.Scene();
  const B = BIOME[b.m.biome] || BIOME.concrete;
  const snow = b.m.biome === 'snow';
  scene.background = new THREE.Color(snow ? '#7e8e9a' : '#0a0f14');
  scene.fog = new THREE.Fog(snow ? '#7e8e9a' : '#16181c', 26, 80); // v2.7: camera sits further back
  // v2.1: smoky war sky with a warm glow low down (seen from the lower fight camera)
  if (!snow) {
    const sc = document.createElement('canvas'); sc.width = 2; sc.height = 128;
    const sg = sc.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#05080c'); gr.addColorStop(0.3, '#121a22'); gr.addColorStop(0.5, '#2e2622'); gr.addColorStop(0.62, '#16181c'); gr.addColorStop(1, '#0a0f14');
    sg.fillStyle = gr; sg.fillRect(0, 0, 2, 128);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
    scene.background = st;
  }
  scene.environment = envFor(gl);
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(snow ? '#e8f2ff' : '#b8d4ff', '#2a2018', 2.2));
  const sun = new THREE.DirectionalLight(snow ? '#ffffff' : '#ffe2b8', 3);
  sun.position.set(-4, 10, 6);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(B.light, 1.2);
  rim.position.set(5, 4, -8);
  scene.add(rim);
  const flash = new THREE.PointLight('#ffb060', 0, 8, 1.5);
  scene.add(flash);

  const water = b.water || [];
  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  let waterMesh = null;
  const fires = [];
  const arenaFrom = scene.children.length;
  buildArena();
  mergeStatic(scene, arenaFrom, waterMesh, keep);

  // ---- layers ----
  const fxLayer = new THREE.Group(); scene.add(fxLayer);
  const deploy = new THREE.Group(); scene.add(deploy);
  const deployCells = [];
  const cellMatOk = keep(new THREE.MeshBasicMaterial({ color: '#45e3ff', transparent: true, opacity: 0.18, depthWrite: false }));
  const cellMatBad = keep(new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.22, depthWrite: false }));
  const cellMatHi = keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }));
  const cellGeo = keep(new THREE.PlaneGeometry(0.9, 0.9));
  const cellEdge = keep(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2)));
  const cellLine = keep(new THREE.LineBasicMaterial({ color: '#9ff0ff', toneMapped: false }));
  for (const r0 of BOARD.deploy) for (let x = 0; x < COLS; x++) {
    const m = new THREE.Mesh(cellGeo, cellMatOk);
    m.rotation.x = -Math.PI / 2;
    m.position.set(wx(x + 0.5), water.includes(x) ? -0.06 : 0.02, wz(r0 + 0.5));
    m.userData.cell = [x, r0];
    deploy.add(m); deployCells.push(m);
    const edge = new THREE.LineSegments(cellEdge, cellLine);
    edge.position.copy(m.position); edge.position.y += 0.01;
    deploy.add(edge);
  }

  // ---- units ----
  const views = new Map(); // unit id -> view
  const all = () => [...b.allies, ...b.foes];
  let mode = place ? 'place' : 'fight';
  let raf = 0, last = performance.now(), acc = 0, speed = 1, freeze = 0, shake = 0, ended = false, tickT = 0;
  const lunges = {}, charges = {}, beamOn = {};
  const P = (u) => { const k = Math.min(1, acc / DT); return { x: (u.px ?? u.x) + (u.x - (u.px ?? u.x)) * k, y: (u.py ?? u.y) + (u.y - (u.py ?? u.y)) * k }; };
  const unitById = (id) => b.allies.find((x) => x.id === id) || b.foes.find((x) => x.id === id);
  let sfx = {};
  let drag = null, sel = null;
  // Foe looks are rolled up front (2 per kind) and their machines built a little at a time
  // while the board idles, so a new wave reuses a cached machine instead of stalling the frame.
  const looks = new Map(), warmQ = [];
  function lookFor(k) {
    let a = looks.get(k);
    if (!a) {
      a = (k === 'boss' || k === 'mini' ? [foeBy(k, b.m.ch)] : [foeBy(k, b.m.ch), foeBy(k, b.m.ch)]).filter(Boolean);
      looks.set(k, a);
      warmQ.push(...a);
    }
    return a.length ? a[Math.floor(Math.random() * a.length)] : null;
  }
  for (const w of [{ foes: b.foes.map((f) => f.k) }, ...(b.waves || [])]) for (const k of w.foes || []) lookFor(k);
  const warmStep = () => { if (warmQ.length) prewarmRem([warmQ.shift()]); };

  function viewOf(u) {
    let v = views.get(u.id);
    if (v) return v;
    let mech, by0 = u.side === 'ally' ? u.look : null;
    if (u.side === 'ally') mech = u.summon ? droneModel('#45e3ff', '#3a4a55') : buildMecha({ ...u.look }, { whole: true });
    else if (u.k === 'drone') mech = droneModel('#ff3a3a');
    else if (u.k === 'gen') mech = genModel();
    else mech = buildMecha((by0 = lookFor(u.k)) || {}, { whole: true });
    const holder = new THREE.Group();
    const body = new THREE.Group();
    holder.add(body);
    body.add(mech.root);
    // normalise size: footprint follows the combat radius, height capped
    const bb = new THREE.Box3().setFromObject(mech.root);
    const sz = bb.getSize(new THREE.Vector3());
    const foot = u.summon ? 0.5 : u.side === 'ally' ? 1.02 : Math.max(0.75, (u.r || 0.4) * 2.4);
    // warships are long and low, so the footprint rule shrank them: draw them bigger
    const kls = by0?.kelas?.key;
    const MK = (u.side === 'ally' ? ALLY_K * (u.summon ? 1 : GRADE_K[u.grade] || 1) : MECH_K) * (!u.summon && (kls === 'WARSHIP' || (kls === 'CARRIER' && u.domain === 'sea')) ? SHIP_K : 1) * (!u.summon && kls === 'AIRCRAFT' ? AIR_K : 1);
    const k = Math.min(foot / Math.max(0.01, Math.max(sz.x, sz.z)), (u.k === 'boss' ? 2.6 : u.boss ? 2.1 : u.summon ? 0.55 : 1.65) / Math.max(0.01, sz.y));
    mech.root.scale.setScalar(k * MK);
    mech.root.position.y = -bb.min.y * k * MK;
    const air = u.domain === 'air';
    const sea = u.domain === 'sea';
    // allies: rank aura (always on); bosses: a hostile red one
    const look = u.side === 'ally' ? u.aura : u.boss ? { grade: u.k === 'boss' ? 'SSS' : 'S', col: '#ff3a2a', hostile: true } : null;
    const aura = look && !u.summon ? makeAura(look, foot * 0.62 * MK, Math.min(u.boss ? 2.6 : 1.65, sz.y * k) * MK, { mech: mech.root, minimal: true }) : null; // battlefield: minimal aura (hex ring + a few lines / sparks)
    if (aura) holder.add(aura.obj);
    const shadow = new THREE.Mesh(SHADOW_GEO, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.setScalar(foot * 0.75 * MK);
    shadow.position.y = 0.03;
    holder.add(shadow);
    // floating bars + role tag (sprites always face the camera)
    const bars = new THREE.Group();
    const top = sz.y * k * MK + (air ? 1.1 : 0) + 0.25;
    bars.position.y = top;
    const bw = u.boss ? 1.3 : u.summon ? 0.45 : 0.8;
    const bg = sprite('#05080b', bw + 0.06, 0.13); bg.renderOrder = 8; bars.add(bg);
    const hp = sprite(u.side === 'ally' ? '#5bff9b' : u.obj ? '#ffd34a' : '#ff5a5a', bw, 0.08, true); hp.position.x = -bw / 2; bars.add(hp);
    let en = null, tag = null, weak = null;
    if (u.side === 'ally' && !u.summon) {
      const eb = sprite('#05080b', bw + 0.06, 0.07); eb.renderOrder = 8; eb.position.y = -0.1; bars.add(eb);
      en = sprite('#45e3ff', bw, 0.04, true); en.position.set(-bw / 2, -0.1, 0); bars.add(en);
      tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(u.role[0], '#05080b', 2), color: '#ffffff', depthTest: false, toneMapped: false }));
      const tb = sprite(ROLES[u.role]?.col || '#fff', 0.2, 0.2); tb.position.x = -bw / 2 - 0.16; tb.renderOrder = 10; bars.add(tb);
      tag.scale.set(0.12, 0.14, 1); tag.position.x = -bw / 2 - 0.16; tag.renderOrder = 11; bars.add(tag);
    } else if (u.side === 'foe') {
      weak = sprite(DMG_COL[WEAK_OF[u.armor]] || '#fff', 0.08, 0.16); weak.position.x = bw / 2 + 0.09; bars.add(weak);
    }
    holder.add(bars);
    scene.add(holder);
    v = { u, mech, mk: MK, aura, holder, body, shadow, bars, hp, en, air, sea, top, yaw: u.side === 'ally' ? Math.PI : 0, flash: 0, dead: false, shield: null, bubble: null, born: mode === 'fight' && u.side === 'foe' ? performance.now() : 0 };
    if (u.shield) {
      const g = new THREE.CylinderGeometry(0.62, 0.62, 0.9, 14, 1, true, -0.95, 1.9);
      v.shield = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: u.shield.fast ? '#45e3ff' : '#c9d3d8', side: THREE.DoubleSide, ...ADD, opacity: 0.4 }));
      v.shield.position.y = 0.45;
      holder.add(v.shield);
    }
    views.set(u.id, v);
    return v;
  }
  const SHADOW_GEO = keep(new THREE.CircleGeometry(0.5, 16));
  const shadowMat = keep(new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.35, depthWrite: false }));
  function sprite(col, w, h, left = false) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: col, depthTest: false, toneMapped: false }));
    s.scale.set(w, h, 1);
    if (left) s.center.set(0, 0.5);
    s.renderOrder = 9;
    return s;
  }

  // ---- arena: board tiles, water channel, surroundings ----
  function buildArena() {
    const r = rnd(hash(b.m.id) + 5);
    const tileGeo = keep(new THREE.BoxGeometry(0.96, 0.3, 0.96));
    const mA = keep(lam(B.base)), mB = keep(lam(B.tile)), mEdge = keep(lam(B.dark));
    const ground = new THREE.Mesh(keep(new THREE.PlaneGeometry(60, 60)), keep(lam(B.dark)));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.16;
    // land ground stops at the quay: under the sea it poked through the wave troughs as dark blobs
    if (water.length) ground.position.x = wx(Math.max(...water) + 1) + 30;
    scene.add(ground);
    const frame = new THREE.Mesh(keep(new THREE.BoxGeometry(COLS + 0.5, 0.3, ROWS + 0.5)), mEdge);
    frame.position.y = -0.46; scene.add(frame);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (water.includes(x)) continue;
      const t = new THREE.Mesh(tileGeo, (x + y) % 2 ? mA : mB);
      t.position.set(wx(x + 0.5), -0.15 + (r() - 0.5) * 0.02, wz(y + 0.5));
      scene.add(t);
    }
    // centre line (yellow hazard dashes) and the two halves' tint
    const lineMat = keep(new THREE.MeshBasicMaterial({ color: B.line, toneMapped: false }));
    for (let x = 0; x < COLS; x++) if (!water.includes(x)) for (let i = 0; i < 3; i++) box(scene, lineMat, 0.18, 0.02, 0.05, wx(x + 0.2 + i * 0.3), 0.01, wz(4));
    const tintE = keep(new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.05, depthWrite: false }));
    const te = new THREE.Mesh(keep(new THREE.PlaneGeometry(COLS, 3)), tintE); te.rotation.x = -Math.PI / 2; te.position.set(0, 0.005, wz(1.5)); scene.add(te);
    // ---- v0.9 / v2.2 dressing. v2.2: the sea runs along the LEFT long side (water columns + open water
    // beyond) with a quay wall, foam, buoys and a city across the bay; a second skyline stands behind the enemy.
    const M = {
      dark: keep(lam(B.dark)), speck: keep(lam(B.speck)), wood: keep(lam('#5a4a3a')), snowcap: keep(lam('#e9f1f6')),
      sand: keep(lam(snow ? '#c9d3da' : '#8a7a58')), sand2: keep(lam(snow ? '#b4c0c8' : '#76684a')), concrete: keep(lam(snow ? '#9aa8b4' : '#5a636b')),
      steel: keep(lam('#3a4048')), rust: keep(lam('#6a3a26')), scorch: keep(new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false })),
      hazY: keep(new THREE.MeshBasicMaterial({ color: '#e2ad2b', toneMapped: false })), hazK: keep(lam('#15181c')),
      red: keep(new THREE.MeshBasicMaterial({ color: '#ff3a2a', toneMapped: false })), cyan: keep(new THREE.MeshBasicMaterial({ color: '#45e3ff', toneMapped: false })),
      warm: keep(new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false })), pine: keep(lam('#2d4a3a')), trunk: keep(lam('#4a3a2a')),
      quay: keep(lam(snow ? '#8796a2' : '#4a525a')), foam: keep(new THREE.MeshBasicMaterial({ color: '#d8f4ff', transparent: true, opacity: 0.55, depthWrite: false })),
    };
    const near = COLS / 2, LEN = ROWS + 34;              // +x edge of the board, length of the coast
    const shore = water.length ? wx(Math.max(...water) + 1) : -COLS / 2; // where land meets water
    const far = -COLS / 2 - 15;                           // far shore of the bay
    const landW = near - shore, landC = (near + shore) / 2;
    // the sea: bed + animated wave surface from the board's water columns out to the far shore
    {
      const seaW = shore - far, cx = (shore + far) / 2;
      const bed = new THREE.Mesh(keep(new THREE.BoxGeometry(seaW, 0.1, LEN)), keep(lam(snow ? '#123848' : '#0b2633')));
      bed.position.set(cx, -0.55, 0); scene.add(bed);
      waterMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(seaW, LEN, 28, 44)), keep(new THREE.MeshLambertMaterial({ color: snow ? '#4a90ad' : '#3a8ab0', emissive: snow ? '#16404e' : '#123e56', transparent: true, opacity: 0.94, flatShading: true, fog: false })));
      waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.set(cx, -0.12, 0);
      waterMesh.userData.base = Float32Array.from(waterMesh.geometry.attributes.position.array);
      scene.add(waterMesh);
      // quay wall where the land stops: concrete blocks with a hazard edge and bollards
      for (let z = -LEN / 2; z < LEN / 2; z += 1) {
        box(scene, M.quay, 0.34, 0.62, 0.98, shore + 0.17, -0.3, z + 0.5);
        box(scene, (Math.floor(z) & 1) ? M.hazY : M.hazK, 0.36, 0.05, 0.98, shore + 0.17, 0.02, z + 0.5);
        if ((Math.floor(z) % 3 + 3) % 3 === 0) box(scene, M.steel, 0.14, 0.2, 0.14, shore + 0.24, 0.13, z + 0.5);
      }
      box(scene, M.foam, 0.3, 0.02, LEN, shore - 0.12, -0.08, 0);
      // buoys and a few distant hulls out on the water
      for (let i = 0; i < 6; i++) { const bz = (r() - 0.5) * 24, bx = shore - 3 - r() * 9; box(scene, i % 2 ? M.red : M.hazY, 0.16, 0.3, 0.16, bx, 0, bz); }
      for (let i = 0; i < 3; i++) {
        const g = new THREE.Group(), hx = far + 3 + r() * 5, hz = (r() - 0.5) * 30;
        box(g, M.steel, 0.9, 0.5, 3.2, 0, 0, 0); box(g, M.dark, 0.6, 0.7, 0.9, 0, 0.55, 0.4); box(g, M.dark, 0.1, 0.8, 0.1, 0, 1, -0.4);
        g.position.set(hx, 0.05, hz); g.rotation.y = (r() - 0.5) * 0.5; scene.add(g);
      }
    }
    // tile wear: scorch marks and cracks on the land tiles (flat, never in the way)
    const discGeo = keep(new THREE.CircleGeometry(0.5, 10));
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(r() * COLS), y = Math.floor(r() * ROWS);
      if (water.includes(x)) continue;
      const d = new THREE.Mesh(discGeo, M.scorch);
      d.rotation.x = -Math.PI / 2; d.position.set(wx(x + 0.2 + r() * 0.6), 0.006, wz(y + 0.2 + r() * 0.6)); d.scale.setScalar(0.4 + r() * 0.6);
      scene.add(d);
    }
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(r() * COLS), y = Math.floor(r() * ROWS);
      if (water.includes(x)) continue;
      box(scene, M.dark, 0.04, 0.012, 0.3 + r() * 0.4, wx(x + 0.5 + (r() - 0.5) * 0.6), 0.004, wz(y + 0.5)).rotation.y = r() * Math.PI;
    }
    // right edge: low hazard rail + a broken sandbag line
    for (let z = 0; z < ROWS * 2; z++) box(scene, z % 2 ? M.hazY : M.hazK, 0.12, 0.12, 0.5, near + 0.14, -0.02, wz(0) + 0.25 + z * 0.5);
    const bagGeo = keep(new THREE.BoxGeometry(0.42, 0.18, 0.26));
    for (let z = 0; z < ROWS; z++) {
      if (r() < 0.35) continue;
      for (let lyr = 0; lyr < 2; lyr++) {
        const bag = new THREE.Mesh(bagGeo, lyr % 2 ? M.sand2 : M.sand);
        bag.position.set(near + 0.55, 0.09 + lyr * 0.17, wz(z + 0.25 + (lyr % 2) * 0.25));
        bag.rotation.y = Math.PI / 2 + (r() - 0.5) * 0.2;
        scene.add(bag);
        const bag2 = bag.clone(); bag2.position.z += 0.45; scene.add(bag2);
      }
    }
    // enemy end: concrete barricade with a red-lit gate. Our end: hangar wall.
    const back = -(ROWS / 2 + 0.9), front = ROWS / 2 + 0.9;
    for (let x = shore + 0.6; x <= near + 3; x += 1.1) {
      if (Math.abs(x - landC) < 0.8) continue; // gate gap
      const blk = box(scene, M.concrete, 0.95, 0.55 + r() * 0.15, 0.4, x, 0.28, back - r() * 0.1);
      blk.rotation.y = (r() - 0.5) * 0.15;
      if (r() < 0.3) box(scene, M.hazY, 0.95, 0.06, 0.41, x, 0.42, back);
    }
    for (const sx of [-1, 1]) { box(scene, M.steel, 0.25, 1.6, 0.25, landC + sx * 0.85, 0.8, back); box(scene, M.red, 0.18, 0.18, 0.18, landC + sx * 0.85, 1.7, back); }
    box(scene, M.steel, 1.95, 0.18, 0.2, landC, 1.5, back);
    for (let x = shore + 1.1; x <= near + 2.5; x += 2.2) {
      box(scene, M.dark, 2.1, 1.2, 0.5, x, 0.6, front + 1.4);
      box(scene, M.cyan, 0.5, 0.06, 0.05, x, 1.0, front + 1.14);
    }
    // lamp posts on the quay and the right corners
    for (const [x, z] of [[shore + 0.4, -(ROWS / 2 + 0.4)], [shore + 0.4, ROWS / 2 + 0.4], [near + 1.1, -(ROWS / 2 + 0.4)], [near + 1.1, ROWS / 2 + 0.4]]) {
      const sx = x > 0 ? 1 : -1;
      box(scene, M.steel, 0.1, 2.4, 0.1, x, 1.2, z);
      box(scene, M.steel, 0.5, 0.08, 0.1, x - sx * 0.2, 2.4, z);
      box(scene, M.warm, 0.22, 0.1, 0.16, x - sx * 0.4, 2.33, z);
      // perf: no PointLight here; every point light is paid per pixel on every lit material
    }
    // props: low ones on the right side, any size behind the enemy line
    const hedge = (x, z) => { for (let k = 0; k < 3; k++) { const m = box(scene, M.rust, 0.08, 0.08, 0.9, x, 0.28, z); m.rotation.set(k === 0 ? 0.8 : 0, k * Math.PI / 3, k === 2 ? 0.8 : 0); } };
    const crater = (x, z, k) => { const d = new THREE.Mesh(discGeo, M.scorch); d.rotation.x = -Math.PI / 2; d.position.set(x, -0.15, z); d.scale.setScalar(k); scene.add(d); for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; box(scene, M.speck, 0.2, 0.1, 0.2, x + Math.cos(a) * k * 0.5, -0.1, z + Math.sin(a) * k * 0.5).rotation.y = a; } };
    const wreckHull = (x, z) => { const g = new THREE.Group(); box(g, M.rust, 1.2, 0.4, 0.8, 0, 0.2, 0); box(g, M.dark, 0.6, 0.3, 0.6, 0.1, 0.55, 0); box(g, M.dark, 0.9, 0.08, 0.08, 0.6, 0.6, 0).rotation.z = -0.4; g.position.set(x, -0.05, z); g.rotation.set(0.1, r() * 6, 0.12); scene.add(g); };
    for (let i = 0; i < 70; i++) {
      const atEnd = r() < 0.55;
      const x = atEnd ? shore + 0.5 + r() * (landW + 6) : near + 1.3 + r() * 5;
      const z = atEnd ? -(ROWS / 2 + 2.2 + r() * 9) : (r() - 0.5) * (ROWS + 6); // never between the board and the camera
      const kind = r();
      if (snow && atEnd && kind < 0.35) { const tr = new THREE.Mesh(keep(new THREE.ConeGeometry(0.5 + r() * 0.4, 1.6 + r(), 6)), M.pine); tr.position.set(x, 0.7, z); scene.add(tr); box(scene, M.snowcap, 0.6, 0.15, 0.6, x, 1.5, z); continue; }
      if (kind < 0.3) { if (atEnd) box(scene, r() < 0.5 ? M.dark : M.speck, 0.8 + r() * 2.2, 0.4 + r() * 2.6, 0.8 + r() * 2.2, x, 0.5, z).rotation.y = r() * 0.4; else crater(x, z, 0.6 + r() * 0.6); }
      else if (kind < 0.45) hedge(x, z);
      else if (kind < 0.55) crater(x, z, 0.8 + r() * 0.9);
      else if (kind < 0.62) wreckHull(x, z);
      else if (kind < 0.8) { const c = box(scene, M.wood, 0.6, 0.6, 0.6, x, 0.15, z); c.rotation.y = r(); if (atEnd && r() < 0.5) box(scene, M.wood, 0.5, 0.5, 0.5, x + 0.1, 0.7, z).rotation.y = r(); }
      else { const br = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 8)), r() < 0.5 ? M.rust : keep(lam('#3a5a4a'))); br.position.set(x, 0.15, z); scene.add(br); }
    }
    // fires: embers behind both ends, burning wrecks right past the board's ends
    for (const sz of [-1, 1]) {
      const x = landC + (r() - 0.5) * 3, z = sz * (ROWS / 2 + 5 + r() * 3);
      const ember = box(scene, M.warm, 0.5, 0.25, 0.5, x, 0.1, z);
      const L = new THREE.PointLight('#ff7a2a', 2, 6, 1.5); L.position.set(x, 0.8, z); scene.add(L);
      fires.push({ x, z, L, ember, ph: r() * 6 });
      const wxn = near + 0.8, wzn = sz * (ROWS / 2 + 1.6);
      wreckHull(wxn, wzn);
      const L2 = new THREE.PointLight('#ff7a2a', 2, 5, 1.5); L2.position.set(wxn, 0.9, wzn); scene.add(L2);
      fires.push({ x: wxn, z: wzn, L: L2, ember: null, ph: r() * 6, near: true });
    }
    // ruined city skyline across the bay, lit windows facing us (one instanced mesh)
    const bld = [keep(lam('#1c242c')), keep(lam('#242e38')), keep(lam('#161d24'))];
    const wins = [];
    for (let i = 0; i < 26; i++) {
      const z = -27 + i * 2.1 + (r() - 0.5) * 0.8, x = far - 1 - r() * 7;
      const w = 1.3 + r() * 1.5, h = 2.5 + r() * 8, d = 1.4 + r() * 2;
      box(scene, bld[i % 3], w, h, d, x, h / 2 - 0.2, z);
      if (r() < 0.6) box(scene, bld[(i + 1) % 3], w * 0.8, h * 0.22, d * 0.55, x, h + h * 0.06, z + (r() - 0.5) * d * 0.3).rotation.x = (r() - 0.5) * 0.6;
      for (let k = 0; k < h * 2; k++) if (r() < 0.3) wins.push([x + w / 2 + 0.02, 0.6 + r() * (h - 1), z + (r() - 0.5) * (d - 0.4)]);
      // smoke only: a light per random skyline fire made the light count (and so every lit
      // shader) differ from board to board, recompiling all of them each round
      if (r() < 0.18) fires.push({ x: x + w / 2 + 0.4, z, L: null, ember: null, ph: r() * 6, big: true });
    }
    const winsZ = [];
    for (let i = 0; i < 14; i++) {
      const x = shore + 1 + i * 1.9 + (r() - 0.5) * 0.6, z = -(ROWS / 2 + 10 + r() * 8);
      const w = 1.4 + r() * 1.6, h = 2.5 + r() * 7, d = 1.3 + r() * 1.5;
      box(scene, bld[i % 3], w, h, d, x, h / 2 - 0.2, z);
      for (let k = 0; k < h * 2; k++) if (r() < 0.3) winsZ.push([x + (r() - 0.5) * (w - 0.4), 0.6 + r() * (h - 1), z + d / 2 + 0.02]);
    }
    if (winsZ.length) {
      const wm = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.14, 0.18, 0.02)), keep(new THREE.MeshBasicMaterial({ color: '#ffb35a', toneMapped: false, fog: false })), winsZ.length);
      const mt = new THREE.Matrix4();
      winsZ.forEach(([x, y, z], i) => { mt.makeTranslation(x, y, z); wm.setMatrixAt(i, mt); });
      scene.add(wm);
    }
    if (wins.length) {
      const wm = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.02, 0.18, 0.14)), keep(new THREE.MeshBasicMaterial({ color: '#ffb35a', toneMapped: false, fog: false })), wins.length);
      const mt = new THREE.Matrix4();
      wins.forEach(([x, y, z], i) => { mt.makeTranslation(x, y, z); wm.setMatrixAt(i, mt); });
      scene.add(wm);
    }
  }
  // ---- effects ----
  const NP = 900;
  const pGeo = keep(new THREE.BufferGeometry());
  const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pts = new THREE.Points(pGeo, keep(new THREE.PointsMaterial({ size: 0.11, vertexColors: true, ...ADD, sizeAttenuation: true })));
  pts.frustumCulled = false;
  fxLayer.add(pts);
  const parts = []; // {x,y,z,vx,vy,vz,life,max,c:Color,g}
  const tmpC = new THREE.Color();
  function burst(p, n, cols, v = 2, up = 1.5, life = 0.6) {
    for (let i = 0; i < n; i++) {
      if (parts.length >= NP) parts.shift();
      const a = Math.random() * Math.PI * 2, s = Math.random() * v;
      parts.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: Math.random() * up * v * 0.6 + 0.3, vz: Math.sin(a) * s, life: life * (0.5 + Math.random() * 0.7), max: life, c: new THREE.Color(cols[i % cols.length]), g: 6 });
    }
  }
  const fx = []; // timed meshes: { obj, t0, t1, upd(k) }
  function addFx(obj, ms, upd) { const t0 = performance.now(); fxLayer.add(obj); fx.push({ obj, t0, t1: t0 + ms, upd }); return obj; }
  const ballGeo = keep(new THREE.SphereGeometry(0.5, 8, 6));
  const ringGeo = keep(new THREE.RingGeometry(0.85, 1, 32));
  const cylGeo = keep(new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true));
  const matOf = (col, op = 1) => new THREE.MeshBasicMaterial({ color: col, ...ADD, opacity: op, side: THREE.DoubleSide });
  function ring(p, r, col, ms = 400, y = 0.05) {
    const m = new THREE.Mesh(ringGeo, matOf(col, 0.9));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, y, p.z);
    addFx(m, ms, (k) => { m.scale.setScalar(r * (0.3 + 0.7 * k)); m.material.opacity = 0.9 * (1 - k); });
  }
  function ball(p, r, col, ms = 300) {
    const m = new THREE.Mesh(ballGeo, matOf(col, 0.9));
    m.position.copy(p);
    addFx(m, ms, (k) => { m.scale.setScalar(r * (0.4 + 0.8 * k)); m.material.opacity = 0.9 * (1 - k); });
  }
  const UPV = new THREE.Vector3(0, 1, 0);
  function stretch(m, a, z) { const d = z.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UPV, d.clone().normalize()); return d.length(); }
  function beamLine(a, z, col, w, ms) {
    const m = new THREE.Mesh(cylGeo, matOf(col, 1));
    const len = stretch(m, a, z);
    addFx(m, ms, (k) => { m.scale.set(w * (1 - k * 0.6), len, w * (1 - k * 0.6)); m.material.opacity = 1 - k; });
  }
  function bolt(a, z, col, ms, { kind = 'bullet', arc = 0, delay = 0 } = {}) {
    const size = kind === 'missile' ? 0.12 : kind === 'orb' ? 0.2 : 0.07;
    const m = new THREE.Mesh(ballGeo, matOf(col, 1));
    m.scale.setScalar(size * 2);
    if (kind === 'bullet') m.scale.set(0.08, 0.08, 0.3);
    m.visible = false;
    const t0 = performance.now() + delay;
    addFx(m, ms + delay, () => {
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / ms));
      m.visible = performance.now() >= t0;
      const p = a.clone().lerp(z, k);
      p.y += Math.sin(k * Math.PI) * arc;
      if (kind === 'bullet') m.lookAt(p.clone().add(z.clone().sub(a)));
      m.position.copy(p);
      if (kind === 'missile' && m.visible && Math.random() < 0.7) { if (parts.length < NP) parts.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0.2, vz: 0, life: 0.5, max: 0.5, c: new THREE.Color('#8a949c'), g: 0 }); }
    });
  }
  function zig(a, z, col, ms = 180) {
    const n = 7, arr = [];
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(z, i / n); if (i && i < n) { p.x += (Math.random() - 0.5) * 0.3; p.y += (Math.random() - 0.5) * 0.3; p.z += (Math.random() - 0.5) * 0.3; } arr.push(p); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(arr), new THREE.LineBasicMaterial({ color: col, ...ADD }));
    addFx(l, ms, (k) => { l.material.opacity = 1 - k; });
  }
  // a glowing streak of length `len` that flies from a to z (gun rounds read as tracers, not dots)
  function tracer(a, z, col, ms, { len = 0.55, w = 0.05, delay = 0 } = {}) {
    const m = new THREE.Mesh(cylGeo, matOf(col, 1));
    const dir = z.clone().sub(a), D = dir.length() || 1;
    dir.divideScalar(D);
    m.quaternion.setFromUnitVectors(UPV, dir);
    m.scale.set(w, Math.min(len, D), w);
    m.visible = false;
    const t0 = performance.now() + delay;
    addFx(m, ms + delay, () => {
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / ms));
      m.visible = performance.now() >= t0;
      m.position.copy(a).addScaledVector(dir, Math.max(len / 2, k * D - len / 2));
    });
  }
  // explosive rounds: an elongated body on an arc with a smoke trail (trail off = cannon shell / grenade)
  function shell(a, z, col, ms, { arc = 0, delay = 0, size = 0.13, trail = true } = {}) {
    const m = new THREE.Mesh(ballGeo, matOf(col, 1));
    m.scale.set(size, size, size * 2.6);
    m.visible = false;
    const t0 = performance.now() + delay;
    const prev = a.clone();
    addFx(m, ms + delay, () => {
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / ms));
      m.visible = performance.now() >= t0;
      const p = a.clone().lerp(z, k);
      p.y += Math.sin(k * Math.PI) * arc;
      if (m.visible) {
        m.lookAt(p.clone().add(p.clone().sub(prev)));
        if (trail && parts.length < NP) parts.push({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 0.1, vy: 0.15, vz: (Math.random() - 0.5) * 0.1, life: 0.6, max: 0.6, c: new THREE.Color(Math.random() < 0.3 ? '#ffb23a' : '#9aa3aa'), g: 0 });
      }
      prev.copy(p);
      m.position.copy(p);
    });
  }
  const recent = [];
  function floatText(p, text, col, big = false, ms = 850) {
    if (!popText) return;
    // texts near the same spot stack upwards instead of overlapping; past 3 the extras are dropped
    const t0 = performance.now();
    let k = 0;
    for (const r of recent) if (t0 - r.t < 500 && Math.abs(r.x - p.x) < 0.7 && Math.abs(r.z - p.z) < 0.7) k++;
    if (k > 2 && !big) return;
    recent.push({ x: p.x, z: p.z, t: t0 });
    if (recent.length > 40) recent.shift();
    p = p.clone();
    p.y += k * 0.32;
    const tex = textTex(text, col, big ? 3 : 2);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false }));
    const h = big ? 0.34 : 0.24;
    s.scale.set((h * tex.userData.w) / tex.userData.h, h, 1);
    s.renderOrder = 20;
    const y0 = p.y;
    s.position.copy(p);
    addFx(s, ms, (k) => { s.position.y = y0 + k * 0.6; s.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; });
  }
  const scorchMat = keep(new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.55, depthWrite: false }));
  function scorch(p, r) { const m = new THREE.Mesh(SHADOW_GEO, scorchMat); m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.012, p.z); m.scale.setScalar(r); scene.add(m); }

  // world position of a unit (interpolated), optionally at a height fraction
  function wpos(u, h = 0.5) {
    const p = P(u), v = views.get(u.id);
    const lift = v?.air ? 1.1 : 0;
    return new THREE.Vector3(wx(p.x), lift + (v ? (v.top - 0.25 - lift) * h : 0.4), wz(p.y));
  }
  function muzzle(u) {
    const p = wpos(u, 0.6);
    const v = views.get(u.id);
    if (v) { p.x += Math.sin(v.yaw) * 0.35; p.z += Math.cos(v.yaw) * 0.35; }
    return p;
  }
  function hitFlash(u, ms = 90) { const v = views.get(u.id); if (v) v.flash = performance.now() + ms; }
  // ---- v1.0 juice: soft glow flashes, smoke puffs, flying debris ----
  function glowAt(p, size, col, ms = 160) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: col, ...ADD, depthTest: false }));
    sp.position.copy(p); sp.renderOrder = 7;
    addFx(sp, ms, (k) => { sp.scale.setScalar(size * (0.6 + 0.6 * k)); sp.material.opacity = 1 - k; });
  }
  const smoke = [];
  const SMOKE_N = 150;
  for (let i = 0; i < SMOKE_N; i++) {
    const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: SMOKE_TEX, color: '#5a5f66', transparent: true, depthWrite: false, opacity: 0 })));
    sp.visible = false; fxLayer.add(sp); smoke.push({ sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 0.3, s1: 1 });
  }
  let smokeI = 0;
  // enemy weapon looks per type (a = muzzle, z = target)
  const FOE_SHOT = {
    sniper: (a, z, col) => { beamLine(a, z, col, 0.05, 220); glowAt(z, 1.2, col, 200); },
    jet: (a, z, col) => { for (let i = 0; i < 4; i++) tracer(a, z.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)), col, 120, { len: 0.5, w: 0.04, delay: i * 40 }); },
    heli: (a, z, col) => { shell(a, z, col, 300, { size: 0.1, arc: 0.4 }); shell(a, z, col, 300, { size: 0.1, arc: 0.7, delay: 120 }); },
    gunboat: (a, z, col) => shell(a, z, col, 260, { size: 0.1, arc: 0.6 }),
    frigate: (a, z, col) => { for (let i = 0; i < 3; i++) shell(a, z.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8)), col, 420, { size: 0.1, arc: 1.8, delay: i * 90 }); },
    arty: (a, z, col) => shell(a, z, col, 480, { size: 0.1, arc: 2.4 }),
    hover: (a, z, col) => { for (let i = 0; i < 2; i++) setTimeout(() => beamLine(a, z, col, 0.05, 80), i * 80); },
    cmdr: (a, z, col) => bolt(a, z, col, 220, { kind: 'orb' }),
  };
  function puff(p, { col = '#5a5f66', life = 1.4, s0 = 0.3, s1 = 1.1, vy = 0.6, spread = 0.3, op = 0.55 } = {}) {
    const q = smoke[smokeI++ % SMOKE_N];
    q.sp.position.set(p.x + (Math.random() - 0.5) * spread, p.y, p.z + (Math.random() - 0.5) * spread);
    q.sp.material.color.set(col); q.sp.visible = true;
    Object.assign(q, { life, max: life, vx: (Math.random() - 0.5) * 0.3, vy, vz: (Math.random() - 0.5) * 0.3, s0, s1, op });
  }
  const debrisGeo = keep(new THREE.BoxGeometry(1, 1, 1));
  function debris(p, n, col) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(debrisGeo, new THREE.MeshLambertMaterial({ color: i % 3 ? col : '#2a2e33', flatShading: true }));
      const s = 0.06 + Math.random() * 0.1;
      m.scale.setScalar(s); m.position.copy(p);
      const v = new THREE.Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4), w = new THREE.Vector3(Math.random() * 10, Math.random() * 10, 0);
      let last = performance.now();
      addFx(m, 1100, () => {
        const t = performance.now(), dt2 = Math.min(0.05, (t - last) / 1000); last = t;
        v.y -= 9 * dt2; m.position.addScaledVector(v, dt2);
        if (m.position.y < 0.03) { m.position.y = 0.03; v.multiplyScalar(0.4); v.y = Math.abs(v.y) * 0.3; }
        m.rotation.x += w.x * dt2; m.rotation.y += w.y * dt2;
      });
    }
  }

  // ---- cut-in (DOM overlay over the canvas) ----
  const stage = canvas.parentElement;
  const cut = document.createElement('div');
  cut.className = 'bt-cutin';
  stage.append(cut);
  function cutin(name, col, title = 'OVERDRIVE!') {
    cut.style.setProperty('--c', col);
    cut.innerHTML = `<b>${title}</b><small>${name}</small>`;
    cut.classList.remove('on'); void cut.offsetWidth; cut.classList.add('on');
  }
  const feed = document.createElement('div');
  feed.className = 'bt-feed';
  stage.append(feed);
  function callout(text, col) {
    const el = document.createElement('div');
    el.style.setProperty('--c', col);
    el.textContent = text;
    feed.prepend(el);
    while (feed.children.length > 4) feed.lastChild.remove();
    setTimeout(() => el.classList.add('out'), 1600);
    setTimeout(() => el.remove(), 2100);
  }

  // ---- engine events -> effects ----
  // events that only need a sound here (the visuals are handled below)
  const EV_SFX = { rail: 1, chain: 1, stun: 1, knock: 1, dash: 1, launch: 1, guard: 1, wave: 1 };
  function consume(now) {
    const ev = b.ev.splice(0);
    let hitsShown = 0;
    if (!b.over) sfx.amb?.();
    for (const e of ev) {
      if (EV_SFX[e.t]) sfx[e.t]?.(e);
      if (e.t === 'shot') {
        const s = unitById(e.from), d = unitById(e.to);
        if (!s || !d) continue;
        sfx.shot?.({ ...e, side: s.side });
        if (e.melee) { lunges[s.id] = { t0: now, t1: now + 280, dx: d.x - s.x, dy: d.y - s.y }; continue; }
        const ally = s.side === 'ally';
        const a = muzzle(s), z = wpos(d, 0.45);
        const kind = e.dmgType === 'eng' ? 'beam' : e.dmgType === 'ldk' || e.big ? 'missile' : 'bullet';
        const col = ally ? DMG_COL[e.dmgType] || '#ffe08a' : FOE_SHOT_COL[e.kind] || '#ff6a5a';
        // small muzzle flash only: the round itself is the show
        glowAt(a, 0.55, col, 90);
        if (!ally && FOE_SHOT[e.kind]) { FOE_SHOT[e.kind](a, z, col); continue; }
        const jit = (r) => z.clone().add(new THREE.Vector3((Math.random() - 0.5) * r, (Math.random() - 0.5) * r * 0.5, (Math.random() - 0.5) * r));
        if (e.arm === 'gatling') { for (let i = 0; i < 5; i++) tracer(a, jit(0.35), '#ffd34a', 110, { len: 0.5, w: 0.035, delay: i * 40 }); }
        else if (e.arm === 'cannon') { ball(a, 0.3, '#ffb23a', 90); puff(a, { life: 0.8, s0: 0.2, s1: 0.8, vy: 0.3, spread: 0.15, op: 0.5 }); shell(a, z, '#ffe08a', 200, { size: 0.12, trail: false }); }
        else if (e.arm === 'sniper') { tracer(a, z, '#fff4c0', 70, { len: 1.4, w: 0.03 }); beamLine(a, z, '#ffe08a', 0.015, 160); }
        else if (e.arm === 'rocket') { for (let i = 0; i < 2; i++) shell(a, jit(0.4), '#ff8a3a', 300, { arc: 0.35 + i * 0.25, delay: i * 90, size: 0.09 }); }
        else if (e.arm === 'missile') shell(a, z, '#ff6a3a', 420, { arc: 1.4, size: 0.11 });
        else if (e.arm === 'grenade') shell(a, z, '#8a9a5a', 400, { arc: 1.6, size: 0.1, trail: false });
        else if (e.arm === 'shotgun') { for (let i = 0; i < 6; i++) tracer(a, jit(0.6), '#ffe08a', 100, { len: 0.3, w: 0.03 }); }
        else if (e.arm === 'flamer') { for (let i = 0; i < 16; i++) { if (parts.length < NP) { const dv = z.clone().sub(a); parts.push({ x: a.x, y: a.y, z: a.z, vx: dv.x * 2 + (Math.random() - 0.5), vy: dv.y * 2 + Math.random() * 0.5, vz: dv.z * 2 + (Math.random() - 0.5), life: 0.45, max: 0.45, c: new THREE.Color(i % 2 ? '#ff8a3a' : '#ffd34a'), g: -1 }); } } }
        else if (e.arm === 'pulse') { for (let i = 0; i < 2; i++) setTimeout(() => beamLine(a, z, '#45e3ff', 0.06, 90), i * 70); }
        else if (e.arm === 'plasma') bolt(a, z, '#45e3ff', 240, { kind: 'orb' });
        else if (e.arm === 'arc' || e.arm === 'rail') { /* chain / rail events draw these */ }
        else if (kind === 'beam') beamLine(a, z, col, 0.09, 140);
        else if (kind === 'missile' || e.lob) shell(a, z, col, e.lob ? 380 : 280, { arc: e.lob ? 1.6 : 0.5, size: 0.1 });
        else tracer(a, z, col, 140, { len: 0.6, w: 0.045 });
      } else if (e.t === 'hit') {
        const d = unitById(e.to);
        if (!d) continue;
        const z = wpos(d, 0.5);
        hitFlash(d);
        sfx.hit?.(e);
        if (!e.thorn) glowAt(z, e.crit || e.big ? 1.4 : 0.5, e.crit ? '#ffd34a' : d.side === 'ally' ? '#ff6a5a' : '#ffe8b0', e.crit ? 200 : 90);
        if (e.dmgType === 'ldk' && !e.melee) ball(z, e.big ? 0.8 : 0.5, '#ff8a3a', 220); // only explosives burst
        if (e.melee) {
          burst(z, 12, ['#ffd34a', '#ffffff'], 2.4, 1, 0.35);
          ball(z, 0.4, '#ffd34a', 120);
          shake = Math.max(shake, e.big ? 0.22 : 0.1); freeze = Math.max(freeze, now + (e.big ? 70 : 35));
        }
        if (e.beam) { burst(z, 3, ['#ff8a3a', '#ff4df0'], 1); if (Math.random() < 0.5) continue; }
        if (hitsShown++ < 8 || e.crit || e.ulti) {
          const col = e.soak && !e.dmg ? '#45e3ff' : e.crit ? '#ffd34a' : d.side === 'ally' ? '#ff6b6b' : e.eff === 'weak' ? '#5bff9b' : e.eff === 'tough' ? '#8b9aa7' : '#ffffff';
          floatText(z.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.35, 0)), e.soak && !e.dmg ? 'SERAP' : `${e.dmg}${e.crit ? '!' : ''}`, col, e.crit || e.ulti);
        }
        burst(z, e.crit || e.big ? 14 : 5, e.dmgType === 'eng' ? ['#45e3ff', '#ffffff'] : ['#ffd34a', '#ff8a3a', '#ffffff'], 1.6, 1, 0.4);
        if (e.crit) { shake = Math.max(shake, 0.15); freeze = now + 50; }
      } else if (e.t === 'miss') {
        const d = unitById(e.to);
        if (d && Math.random() < 0.5) floatText(wpos(d, 0.8), 'MISS', '#8b9aa7');
      } else if (e.t === 'die') {
        const d = unitById(e.to);
        if (!d) continue;
        const z = wpos(d, 0.4);
        if (e.quiet) { burst(z, 14, ['#45e3ff', '#8a949c'], 1.5); continue; }
        burst(z, 70, ['#ffd34a', '#ff6a2a', '#ff3a2a', '#ffffff', '#8a949c'], 3.2, 1.4, 0.9);
        ball(z, d.boss ? 2.6 : 1.4, '#ff8a3a', 420);
        ball(z, d.boss ? 1.6 : 0.8, '#ffffff', 200);
        ring({ x: z.x, z: z.z }, d.boss ? 3 : 1.6, '#ff8a3a', 450);
        scorch(z, d.boss ? 1.8 : 1.1);
        glowAt(z.clone().setY(0.8), d.boss ? 6 : 3.2, '#ff9a3a', 500);
        debris(z, d.boss ? 22 : 12, d.side === 'ally' ? (views.get(d.id)?.u.paint || '#8a949c') : '#5d3b2a');
        for (let i = 0; i < (d.boss ? 14 : 8); i++) puff(z, { life: 1.6 + Math.random(), s0: 0.4, s1: d.boss ? 2.6 : 1.6, vy: 0.5 + Math.random() * 0.6, spread: 0.8, op: 0.6 });
        flash.position.set(z.x, 1.5, z.z); flash.intensity = d.boss ? 60 : 30;
        shake = Math.max(shake, d.boss ? 0.5 : 0.25);
        if (d.boss || d.obj) { shake = Math.max(shake, 0.3); freeze = now + 140; }
        floatText(z.clone().add(new THREE.Vector3(0, 0.6, 0)), 'HANCUR', '#ff8a3a', true, 950);
        if (d.side === 'foe') callout(`${d.name} HANCUR`, '#ff8a3a'); else if (!d.summon) callout(`${d.name} RUSAK!`, '#ff6b6b');
        sfx.boom?.(d.boss);
      } else if (e.t === 'skill' || e.t === 'role') {
        const s = unitById(e.from);
        if (!s) continue;
        const col = e.t === 'role' ? ROLES[e.role].col : DMG_COL[e.dmgType] || '#9fffc4';
        const p = wpos(s, 0);
        floatText(wpos(s, 1).add(new THREE.Vector3(0, 0.45, 0)), e.name, col, false, 1000);
        ring({ x: p.x, z: p.z }, 1.1, col, 380);
        if (s.side === 'ally') callout(`${s.name} · ${e.name}`, col);
        views.get(s.id)?.aura?.flare(e.t === 'role' ? 1.2 : 0.8);
        sfx.skill?.(e);
      } else if (e.t === 'blast' || e.t === 'emp') {
        const col = e.t === 'emp' ? '#ff6bd6' : e.dmgType === 'eng' ? '#45e3ff' : '#ff8a3a';
        const p = new THREE.Vector3(wx(e.x), 0.3, wz(e.y));
        ring(p, e.r * 1.1, col, 420);
        ball(p, e.r * (e.big ? 1.4 : 1), col, 320);
        burst(p, e.big ? 36 : 16, e.t === 'emp' ? ['#ff6bd6', '#ffffff'] : ['#ffd34a', '#ff6a2a', '#ffffff'], 2.4);
        glowAt(p.clone().setY(0.6), e.r * (e.big ? 3.2 : 2.2), col, 260);
        if (e.t !== 'emp') for (let i = 0; i < (e.big ? 5 : 2); i++) puff(p, { life: 1.2, s0: 0.3, s1: 1 + e.r, vy: 0.5, spread: e.r, op: 0.45 });
        if (e.t === 'emp') sfx.emp?.(); else sfx.blast?.();
        if (e.big) { shake = Math.max(shake, 0.25); flash.position.set(p.x, 1.2, p.z); flash.intensity = 25; sfx.boom?.(); }
      } else if (e.t === 'beam') {
        const s = unitById(e.from);
        if (!s) continue;
        beamLine(muzzle(s), new THREE.Vector3(wx(e.x1), 0.4, wz(e.y1)), '#5bff9b', 0.22, 300);
        shake = Math.max(shake, 0.22);
        sfx.beam?.();
      } else if (e.t === 'dash') {
        const s = unitById(e.to);
        if (!s) continue;
        s.px = e.from.x; s.py = e.from.y;
        if (e.blink) { const vv = views.get(s.id); if (vv) vv.snap = true; }
        burst(new THREE.Vector3(wx(e.from.x), 0.4, wz(e.from.y)), 14, [e.blink ? '#c27dff' : '#ffffff'], 1.2);
      } else if (e.t === 'heal') {
        const d = unitById(e.to);
        if (d) { floatText(wpos(d, 1).add(new THREE.Vector3(0, 0.3, 0)), `+${e.amt}`, '#5bff9b'); burst(wpos(d, 0.4), 8, ['#5bff9b', '#ffffff'], 0.6, 2); }
      } else if (e.t === 'swarm' || e.t === 'spawn') {
        const d = unitById(e.to);
        if (d) burst(wpos(d, 0.5), 14, ['#5bff9b', '#ffffff'], 1);
      } else if (e.t === 'guard') {
        const d = unitById(e.to);
        if (d) floatText(wpos(d, 1).add(new THREE.Vector3(0, 0.4, 0)), e.taunt ? 'PANCING!' : 'PERISAI', '#45e3ff');
      } else if (e.t === 'buff' || e.t === 'jam') {
        const s = unitById(e.from);
        if (s) { const p = wpos(s, 0); ring({ x: p.x, z: p.z }, 3, e.t === 'buff' ? '#ffd34a' : '#c27dff', 520); }
      } else if (e.t === 'stun') {
        const d = unitById(e.to);
        if (d) floatText(wpos(d, 1).add(new THREE.Vector3(0, 0.4, 0)), 'SETRUM', '#ffd34a');
      } else if (e.t === 'ulti') {
        const col = DMG_COL[e.dmgType] || '#45e3ff';
        cutin(e.name, col);
        for (const w of views.values()) if (w.u.side === 'ally' && w.u.alive) w.aura?.flare(w.u.id === e.from ? 2 : 1);
        const s = unitById(e.from);
        const a = s ? muzzle(s) : new THREE.Vector3(0, 1, ROWS / 2);
        for (const id of e.to) { const d = unitById(id); if (d) { beamLine(a, wpos(d, 0.5), col, 0.3, 420); burst(wpos(d, 0.5), 20, [col, '#ffffff'], 2.4); } }
        shake = 0.3;
        sfx.ulti?.();
      } else if (e.t === 'block') {
        const d = unitById(e.to), s = unitById(e.from);
        if (!d) continue;
        const v = views.get(d.id);
        if (v?.shield) { v.shield.userData.hit = now; }
        const p = wpos(d, 0.5);
        if (s) { const sp = wpos(s, 0.5).sub(p).setY(0).normalize().multiplyScalar(0.6); p.add(sp); }
        burst(p, 8, ['#ffffff', '#9ff0ff'], 1.4, 0.6, 0.3);
        if (hitsShown++ < 8) floatText(p.clone().add(new THREE.Vector3(0, 0.4, 0)), `TANGKIS ${e.amt}`, '#9ff0ff');
        sfx.block?.();
      } else if (e.t === 'sbreak') {
        const d = unitById(e.to);
        if (!d) continue;
        burst(wpos(d, 0.5), 26, ['#e6edf2', '#9ff0ff', '#8b9aa7'], 2.6);
        floatText(wpos(d, 1).add(new THREE.Vector3(0, 0.5, 0)), 'PERISAI PECAH', '#ff8a8a', false, 1000);
        shake = Math.max(shake, 0.15);
      } else if (e.t === 'sup') {
        const d = unitById(e.to);
        if (d) floatText(wpos(d, 1).add(new THREE.Vector3(0, 0.5, 0)), 'PERISAI PULIH', '#9ff0ff');
      } else if (e.t === 'sweep') {
        const s = unitById(e.from);
        if (!s) continue;
        const p = new THREE.Vector3(wx(e.x), 0.4, wz(e.y));
        const m = new THREE.Mesh(new THREE.RingGeometry(e.r * 0.8, e.r, 20, 1, 0, Math.PI * 1.2), matOf('#ffffff', 0.9));
        m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-(e.y - s.y), e.x - s.x) - Math.PI * 0.6;
        m.position.copy(p);
        addFx(m, 220, (k) => { m.material.opacity = 0.9 * (1 - k); m.rotation.z += 0.08; });
      } else if (e.t === 'rail') {
        const s = unitById(e.from);
        if (s) { beamLine(muzzle(s), new THREE.Vector3(wx(e.x1), 0.4, wz(e.y1)), '#45e3ff', 0.09, 170); beamLine(muzzle(s), new THREE.Vector3(wx(e.x1), 0.4, wz(e.y1)), '#ffffff', 0.03, 120); }
      } else if (e.t === 'chain') {
        const s = unitById(e.from);
        const list = [s, ...e.ids.map(unitById)].filter(Boolean).map((u) => wpos(u, 0.5));
        for (let i = 0; i < list.length - 1; i++) zig(list[i], list[i + 1], i % 2 ? '#ffffff' : '#ffd34a');
      } else if (e.t === 'pull') {
        const d = unitById(e.to);
        if (!d) continue;
        d.px = e.from.x; d.py = e.from.y;
        const by = unitById(e.by);
        if (by) beamLine(wpos(by, 0.5), new THREE.Vector3(wx(e.from.x), 0.5, wz(e.from.y)), '#c9d3d8', 0.04, 180);
        floatText(new THREE.Vector3(wx(e.from.x), 1.3, wz(e.from.y)), 'TARIK!', '#c9d3d8');
      } else if (e.t === 'knock') {
        const d = unitById(e.to);
        if (d) burst(wpos(d, 0), 10, ['#8a7a66', '#5e5246'], 1, 0.6);
      } else if (e.t === 'charge') {
        charges[e.from] = { t0: now };
        const s = unitById(e.from);
        if (s) floatText(wpos(s, 1).add(new THREE.Vector3(0, 0.5, 0)), 'MENGISI DAYA', '#ff4df0');
        sfx.charge?.();
      } else if (e.t === 'beamon') { delete charges[e.from]; shake = Math.max(shake, 0.2); sfx.beam?.(); }
      else if (e.t === 'beamtick') { beamOn[e.from] = { x1: e.x1, y1: e.y1, t1: now + 260 }; shake = Math.max(shake, 0.06); }
      else if (e.t === 'beamoff') { delete beamOn[e.from]; delete charges[e.from]; }
      else if (e.t === 'launch') {
        const s = unitById(e.from);
        if (s) { const p = wpos(s, 1); ring({ x: p.x, z: p.z }, 0.9, '#5bff9b', 320); floatText(p.add(new THREE.Vector3(0, 0.4, 0)), 'DRONE MELUNCUR', '#5bff9b'); }
      } else if (e.t === 'phase') {
        cutin('HINDARI ZONA MERAH · ATK BOSS +30%', '#ff4d6a', 'FASE 2 · NGAMUK');
        freeze = now + 650; shake = 0.5; sfx.boom?.();
        const f = unitById(e.to);
        if (f) { const p = wpos(f, 0.5); glowAt(p, 4, '#ff3a2a', 600); burst(p, 40, ['#ff4d6a', '#ffd34a'], 3); }
      } else if (e.t === 'combo') {
        cutin('2 SKILL BARENGAN · DAMAGE x1.5', '#ffd34a', 'COMBO!');
        callout(`COMBO x1.5`, '#ffd34a');
      } else if (e.t === 'mark') sfx.skill?.(e);
      else if (e.t === 'support') {
        // commander call-ins: jets streak over for the air strike, a crate drops for repairs
        const S = { air: ['SERANGAN UDARA!', '#ff8a3a'], repair: ['DROP PERBAIKAN!', '#5bff9b'], emp: ['BOM EMP!', '#c27dff'] }[e.kind];
        callout(`KOMANDO · ${S[0]}`, S[1]);
        const p = new THREE.Vector3(wx(e.x), 0.05, wz(e.y));
        ring(p, e.r, S[1], 600);
        if (e.kind === 'air') {
          for (let i = 0; i < 2; i++) {
            const jet = new THREE.Group();
            const m = new THREE.MeshBasicMaterial({ color: '#2a3138' });
            const body = new THREE.Mesh(debrisGeo, m); body.scale.set(0.25, 0.12, 0.9); jet.add(body);
            const wing = new THREE.Mesh(debrisGeo, m); wing.scale.set(1.1, 0.05, 0.3); jet.add(wing);
            const z0 = ROWS / 2 + 3, z1 = -ROWS / 2 - 3, xo = p.x + (i ? 0.7 : -0.7);
            addFx(jet, 900 + i * 120, (k) => { jet.position.set(xo, 3.2 - i * 0.3, z0 + (z1 - z0) * k); if (Math.random() < 0.5 && parts.length < NP) parts.push({ x: jet.position.x, y: jet.position.y, z: jet.position.z + 0.5, vx: 0, vy: 0, vz: 0, life: 0.4, max: 0.4, c: new THREE.Color('#ffd34a'), g: 0 }); });
          }
        } else if (e.kind === 'repair') {
          const crate = new THREE.Mesh(debrisGeo, new THREE.MeshLambertMaterial({ color: '#3d7a4a' }));
          crate.scale.setScalar(0.45);
          addFx(crate, 650, (k) => { crate.position.set(p.x, 6 * (1 - k) * (1 - k) + 0.22, p.z); crate.rotation.y = k * 3; if (k > 0.97 && !crate.userData.hit) { crate.userData.hit = true; burst(p.clone().setY(0.3), 26, ['#5bff9b', '#ffffff'], 2); glowAt(p.clone().setY(0.6), e.r * 2.4, '#5bff9b', 400); } });
        }
        sfx.skill?.(e);
      }
      else if (e.t === 'wave') {
        const last = e.n === e.of;
        // MODE INFINITE shows waves on its progress bar instead of a full-screen banner
        if (e.of === '∞') { if (e.boss) { shake = 0.25; sfx.boom?.(); } continue; }
        cutin(e.boss ? `${e.boss} MUNCUL!` : last ? 'GELOMBANG TERAKHIR' : 'MUSUH BARU DATANG', e.boss ? '#ff4d6a' : '#ffd34a', `GELOMBANG ${e.n}/${e.of}`);
        freeze = now + 700;
        if (e.boss) { shake = 0.4; sfx.boom?.(); }
      }
    }
  }

  // persistent channelled beams + charge orbs
  const beamMesh = new THREE.Mesh(cylGeo, keep(matOf('#ff4df0', 0.85)));
  const beamCore = new THREE.Mesh(cylGeo, keep(matOf('#ffffff', 1)));
  beamMesh.visible = beamCore.visible = false;
  scene.add(beamMesh, beamCore);
  const orb = new THREE.Mesh(ballGeo, keep(matOf('#ff4df0', 1)));
  orb.visible = false;
  scene.add(orb);
  const aegisMat = keep(new THREE.MeshBasicMaterial({ color: '#45e3ff', ...ADD, opacity: 0.16, side: THREE.DoubleSide }));
  const bubbleMat = keep(new THREE.MeshBasicMaterial({ color: '#45e3ff', ...ADD, opacity: 0.22 }));
  const tauntMat = keep(new THREE.MeshBasicMaterial({ color: '#ffd34a', ...ADD, opacity: 0.22 }));
  const zoneMat = keep(new THREE.MeshBasicMaterial({ color: '#ff3a2a', ...ADD, opacity: 0.5, side: THREE.DoubleSide }));
  const zoneMeshes = [];
  const redFill = keep(new THREE.MeshBasicMaterial({ color: '#ff2a3a', ...ADD, opacity: 0.3 }));
  const redRing = keep(new THREE.MeshBasicMaterial({ color: '#ff6a7a', ...ADD, opacity: 0.9, side: THREE.DoubleSide }));
  const redMeshes = [];
  const aimLine = new THREE.Mesh(cylGeo, keep(matOf('#5bff9b', 0.6)));
  aimLine.visible = false; scene.add(aimLine);

  // ---- per-frame unit update ----
  // v1.3: drop a view for good (wrecks that sank, units the engine pruned) so long fights stay light
  const sunk = new Set();
  function dropView(id, v) {
    v.holder.parent?.remove(v.holder);
    v.mech.dispose?.(); v.aura?.dispose?.();
    v.holder.traverse((o) => { if (o.isSprite) o.material.dispose(); });
    if (v.shield) { v.shield.geometry.dispose(); v.shield.material.dispose(); }
    views.delete(id);
    sunk.add(id);
  }
  let sweepN = 0;
  function updateUnits(t, now, dt) {
    const sec = t / 1000;
    warmStep();
    if (++sweepN % 30 === 0) { const ids = new Set(all().map((u) => u.id)); for (const [id, v] of views) if (!ids.has(id)) dropView(id, v); }
    for (const u of all()) {
      if (!u.alive && u.summon) { const v0 = views.get(u.id); if (v0 && !v0.gone) { v0.holder.visible = false; v0.gone = true; } continue; }
      if (!u.alive && sunk.has(u.id)) continue;
      const v = viewOf(u);
      const placing = mode === 'place' && u.side === 'ally';
      let p = placing ? placePos(u) : P(u);
      const L = lunges[u.id];
      if (L && now < L.t1) {
        const q = (now - L.t0) / (L.t1 - L.t0);
        const k = q < 0.4 ? -0.18 * Math.sin((q / 0.4) * Math.PI / 2) : -0.18 + 0.63 * Math.sin(((q - 0.4) / 0.6) * Math.PI);
        p = { x: p.x + L.dx * k, y: p.y + L.dy * k };
      }
      // dashes move several cells in one sim step: glide the model there fast (with a dust trail)
      // instead of popping. Blink skills (v.snap) and placement stay instant.
      if (!v.dp || placing || v.snap) { v.dp = { x: p.x, y: p.y }; v.snap = false; }
      else {
        const dx = p.x - v.dp.x, dy = p.y - v.dp.y, d = Math.hypot(dx, dy), step = 11 * dt * speed;
        if (d <= Math.max(step, 0.08)) { v.dp.x = p.x; v.dp.y = p.y; }
        else {
          v.dp.x += (dx / d) * step; v.dp.y += (dy / d) * step;
          if (!v.air && Math.random() < 0.6) puff(new THREE.Vector3(wx(v.dp.x), 0.1, wz(v.dp.y)), { life: 0.6, s0: 0.2, s1: 0.7, vy: 0.3, spread: 0.3, op: 0.4, col: u.domain === 'sea' ? '#d8f4ff' : snow ? '#e8eef2' : '#8a7a66' });
        }
        p = v.dp;
      }
      v.holder.position.set(wx(p.x), 0, wz(p.y));
      if (placing && drag?.uid === u.uid && drag.moved) v.holder.position.set(drag.wx, 0.4, drag.wz);
      // facing: move direction / target / default
      let want = v.yaw;
      if (u.side === 'ally' && (u.fx || u.fy)) want = Math.atan2(u.fx || 0, u.fy ?? -1);
      const tg = u.tgt && unitById(u.tgt);
      if (tg && tg.alive) want = Math.atan2(tg.x - u.x, tg.y - u.y);
      else if (u.side === 'foe' && u.px != null && (Math.abs(u.x - u.px) + Math.abs(u.y - u.py) > 0.001)) want = Math.atan2(u.x - u.px, u.y - u.py);
      if (placing) want = Math.PI;
      let dy = ((want - v.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      v.yaw += dy * Math.min(1, dt * 8);
      v.body.rotation.y = v.yaw;
      if (!u.alive) {
        if (!v.dead) { v.dead = true; v.deadAt = now; wreck(v); v.aura?.die(); }
        // enemy wrecks sink into the ground after a moment, then disappear
        if (u.side === 'foe') {
          const age = now - v.deadAt;
          if (age > 2500) v.holder.position.y = -Math.min(1.5, (age - 2500) / 1000);
          if (age > 4000) { dropView(u.id, v); continue; }
        }
        v.aura?.animate(sec);
        if (Math.random() < 0.05 && parts.length < NP) { const q = v.holder.position; parts.push({ x: q.x + (Math.random() - 0.5) * 0.3, y: 0.4, z: q.z, vx: 0, vy: 0.5, vz: 0, life: 1.2, max: 1.2, c: new THREE.Color('#3a3f44'), g: -0.3 }); }
        continue;
      }
      // hover / flight / waves
      const moving = mode === 'fight' && u.moved;
      const air = v.air ? 1.1 + Math.sin(sec * 2 + u.x) * 0.08 : 0;
      const bob = u.domain === 'hover' ? 0.12 + Math.sin(sec * 3 + u.y) * 0.05 : u.domain === 'sea' ? -0.12 + Math.sin(sec * 2 + u.x) * 0.03 : moving ? Math.abs(Math.sin(sec * 9)) * 0.04 : 0;
      const drop = v.born ? Math.max(0, 1 - (now - v.born) / 500) : 0;
      if (v.born && drop === 0) { v.born = 0; const q = v.holder.position; burst(new THREE.Vector3(q.x, 0.1, q.z), 14, ['#8a7a66', '#ffd34a'], 1.6, 0.6); ring({ x: q.x, z: q.z }, 1.2, '#ff6a5a', 350); }
      v.body.position.y = air + bob + drop * drop * 6;
      v.body.rotation.z = u.domain === 'sea' ? Math.sin(sec * 1.7 + u.x) * 0.04 : v.air ? Math.sin(sec * 1.3) * 0.06 : 0;
      v.shadow.scale.setScalar(v.mk * (v.air ? 0.5 : 0.75) * (u.summon ? 0.5 : u.side === 'ally' ? 1.02 : Math.max(0.75, (u.r || 0.4) * 2.4)));
      v.shadow.material = shadowMat;
      v.mech.animate?.(sec);
      v.aura?.setWeak(u.hp < u.hpMax * 0.25);
      v.aura?.animate(sec);
      // bars
      v.bars.position.y = v.top + (v.air ? 0.0 : 0) + bob;
      v.bars.quaternion.copy(camera.quaternion); // bar segments run along the screen, whatever the view
      v.hp.scale.x = Math.max(0.001, (u.boss ? 1.3 : u.summon ? 0.45 : 0.8) * (u.hp / u.hpMax));
      if (u.side === 'ally' && !u.summon) {
        v.hp.material.color.set(u.hp / u.hpMax > 0.35 ? '#5bff9b' : '#ff8a3a');
        const sk = u.skills?.[u.next % (u.skills.length || 1)];
        v.en.scale.x = Math.max(0.001, 0.8 * (sk && mode === 'fight' ? Math.min(1, u.energy / skillCost(sk)) : 0));
      }
      v.bars.visible = !placing || u.side === 'ally';
      // hit flash + camo
      const fl = v.flash > now ? 1 : 0;
      for (const m of Object.values(v.mech.mats || {})) {
        if (m.emissive) m.emissive.setScalar(fl * 0.35);
        const op = u.camo > 0 ? 0.35 : 1;
        if (m.opacity !== op) { m.transparent = op < 1; m.opacity = op; m.needsUpdate = true; }
      }
      // shield arc
      if (v.shield) {
        const sh = u.shield;
        const f = sh && sh.down <= 0 ? sh.cap / sh.max : 0;
        v.shield.visible = mode === 'fight' && f > 0.02;
        v.shield.rotation.y = v.yaw + Math.PI / 2 * 0;
        v.shield.position.y = air + 0.45;
        const hitK = v.shield.userData.hit ? Math.max(0, 1 - (now - v.shield.userData.hit) / 200) : 0;
        v.shield.material.opacity = 0.15 + 0.35 * f + hitK * 0.5;
        v.shield.material.color.set(f < 0.4 ? '#ff8a8a' : sh.fast ? '#45e3ff' : '#c9d3d8');
      }
      // aegis dome / barrier bubble
      const wantBubble = u.aegis ? 'aegis' : u.guard || u.barrier > 0 ? (u.taunt ? 'taunt' : 'bubble') : null;
      if (wantBubble !== v.bubbleKind) {
        if (v.bubble) { v.holder.remove(v.bubble); v.bubble = null; }
        if (wantBubble) {
          v.bubble = new THREE.Mesh(ballGeo, wantBubble === 'aegis' ? aegisMat : wantBubble === 'taunt' ? tauntMat : bubbleMat);
          v.bubble.scale.setScalar(wantBubble === 'aegis' ? 3.4 : 1.1);
          v.bubble.position.y = 0.4;
          v.holder.add(v.bubble);
        }
        v.bubbleKind = wantBubble;
      }
      if (v.bubble) v.bubble.scale.multiplyScalar(1 + Math.sin(sec * 6) * 0.002);
      // stun stars
      if (u.stun > 0 && Math.random() < 0.15 && parts.length < NP) { const q = v.holder.position; parts.push({ x: q.x + (Math.random() - 0.5) * 0.4, y: v.top + 0.1, z: q.z, vx: 0, vy: 0.2, vz: 0, life: 0.4, max: 0.4, c: new THREE.Color('#ffd34a'), g: 0 }); }
    }
  }
  function wreck(v) {
    v.bars.visible = false;
    if (v.shield) v.shield.visible = false;
    if (v.bubble) { v.holder.remove(v.bubble); v.bubble = null; }
    for (const m of Object.values(v.mech.mats || {})) { if (m.color) m.color.multiplyScalar(0.25); if (m.emissive) m.emissive.setScalar(0); }
    v.body.rotation.z = (Math.random() - 0.5) * 0.5;
    v.body.rotation.x = (Math.random() - 0.5) * 0.3;
    v.body.position.y = v.air ? 0 : -0.05;
    v.shadow.visible = false;
  }

  // ---- camera ----
  const look = new THREE.Vector3(0, 0, 0.3);
  let W = 1, H = 1, baseDist = 14;
  const camDir = new THREE.Vector3(0, 0.86, 0.6).normalize();
  function resize() {
    W = canvas.clientWidth || 300; H = canvas.clientHeight || 400;
    gl.setSize(Math.max(1, Math.ceil(W / PIXEL)), Math.max(1, Math.ceil(H / PIXEL)), false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const vf = THREE.MathUtils.degToRad(camera.fov / 2);
    const hf = Math.atan(Math.tan(vf) * camera.aspect);
    baseDist = Math.max((COLS / 2 + 0.6) / Math.tan(hf), (ROWS / 2 + 0.4) * 0.92 / Math.tan(vf));
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  // v2.1: placement looks from high up (easy tapping); the fight drops to a lower 3/4 view
  const CAM_PLACE = new THREE.Vector3(0, 0.86, 0.6).normalize(), CAM_FIGHT = new THREE.Vector3(0, 0.47, 0.88).normalize();
  // v2.7d: in the fight the player can drag left/right to orbit the camera around the board
  let orbitYaw = 0, orbitGoal = 0, orbit = null;
  const ORBIT_MAX = 0.7, camTmp = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function updateCamera(now) {
    camDir.lerp(mode === 'fight' ? CAM_FIGHT : CAM_PLACE, 0.06).normalize();
    look.z += ((mode === 'fight' ? 1.4 : 0.3) - look.z) * 0.06;
    if (mode !== 'fight') orbitGoal = 0;
    orbitYaw += (orbitGoal - orbitYaw) * 0.18;
    const d = baseDist * (mode === 'fight' ? 1.05 : 1), lk = look.clone(); // v2.10: closer again (1.3 felt too far on phones)
    camera.position.copy(lk).addScaledVector(camTmp.copy(camDir).applyAxisAngle(UP, orbitYaw), d);
    if (shake > 0.004) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake *= 0.86; }
    camera.lookAt(lk);
  }

  // ---- main loop ----
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (mode === 'fight' && !b.over && now >= freeze) {
      acc += dt * speed;
      while (acc >= DT && !b.over) {
        for (const u of all()) { u.px = u.x; u.py = u.y; }
        step(b);
        acc -= DT;
        consume(now);
      }
      if ((tickT += dt) > 0.2) { tickT = 0; onTick?.(b); }
    }
    if (mode === 'fight' && b.over && !ended) { ended = true; consume(now); onTick?.(b); setTimeout(() => onEnd?.(b), 1100 / speed); }
    updateUnits(now, now, dt);
    // deploy overlay
    deploy.visible = mode === 'place';
    if (mode === 'place') {
      const focusU = b.allies.find((a) => a.uid === (drag?.uid || sel));
      // while dragging, light the whole footprint the machine would take
      const fc = drag?.cell && place[drag.uid], fw = fc?.[2] || 1, fh = fc?.[3] || 1;
      for (const m of deployCells) {
        const [x, y] = m.userData.cell;
        const ok = !focusU || canStand(focusU.domain, x, water);
        const hi = fc && x >= drag.cell[0] && x < drag.cell[0] + fw && y >= drag.cell[1] && y < drag.cell[1] + fh;
        m.material = hi ? cellMatHi : ok ? cellMatOk : cellMatBad;
      }
      cellMatOk.opacity = 0.34 + 0.12 * Math.sin(now / 250);
    }
    // artillery zones
    const zones = (b.zones || []).filter((z) => !z.foe), red = (b.zones || []).filter((z) => z.foe);
    while (zoneMeshes.length < zones.length) { const m = new THREE.Mesh(ringGeo, zoneMat); m.rotation.x = -Math.PI / 2; scene.add(m); zoneMeshes.push(m); }
    zoneMeshes.forEach((m, i) => { const z = zones[i]; m.visible = !!z; if (z) { m.position.set(wx(z.x), 0.04, wz(z.y)); m.scale.setScalar(z.r * (0.9 + 0.1 * Math.sin(now / 60))); } });
    while (redMeshes.length < red.length) { const d = new THREE.Mesh(SHADOW_GEO, redFill), o = new THREE.Mesh(ringGeo, redRing); d.rotation.x = o.rotation.x = -Math.PI / 2; scene.add(d, o); redMeshes.push([d, o]); }
    redMeshes.forEach(([d, o], i) => {
      const z = red[i]; d.visible = o.visible = !!z;
      if (!z) return;
      const k = Math.max(0, Math.min(1, (z.at - b.t) / 1.8));
      d.position.set(wx(z.x), 0.035, wz(z.y)); d.scale.setScalar(z.r * 2);
      o.position.set(wx(z.x), 0.045, wz(z.y)); o.scale.setScalar(z.r * (1 + k * 0.8));
    });
    redFill.opacity = 0.22 + 0.18 * (Math.floor(now / 100) % 2);
    zoneMat.opacity = 0.35 + 0.3 * (Math.floor(now / 120) % 2);
    // channelled beam
    const bmId = Object.keys(beamOn)[0];
    const bm = bmId && beamOn[bmId], bu = bmId && unitById(bmId);
    if (bm && bu?.alive && now < bm.t1) {
      const a = muzzle(bu), z = new THREE.Vector3(wx(bm.x1), 0.4, wz(bm.y1));
      const len = stretch(beamMesh, a, z); stretch(beamCore, a, z);
      const w = 0.22 + 0.05 * Math.sin(now / 30);
      beamMesh.scale.set(w, len, w); beamCore.scale.set(w * 0.35, len, w * 0.35);
      beamMesh.visible = beamCore.visible = true;
      if (Math.random() < 0.5) burst(z, 2, ['#ff4df0', '#ffffff'], 1.2);
    } else { beamMesh.visible = beamCore.visible = false; if (bmId && (!bu?.alive || now >= bm.t1)) delete beamOn[bmId]; }
    const chId = Object.keys(charges)[0], cu = chId && unitById(chId);
    if (cu?.alive && cu.chan) { const k = Math.min(1, (now - charges[chId].t0) / 700); orb.visible = true; orb.position.copy(muzzle(cu)); orb.scale.setScalar(0.1 + k * 0.4 + Math.sin(now / 40) * 0.03); }
    else orb.visible = false;
    // marksman aim line
    const aimer = b.allies.find((a) => a.alive && a.aimT > 0);
    const aimT = aimer && b.foes.find((f) => f.id === aimer.aimAt);
    if (aimT) { const len = stretch(aimLine, muzzle(aimer), wpos(aimT, 0.5)); aimLine.scale.set(0.03, len, 0.03); aimLine.visible = Math.floor(now / 60) % 2 === 0; } else aimLine.visible = false;
    // smoke puffs
    for (const q of smoke) {
      if (q.life <= 0) { if (q.sp.visible) q.sp.visible = false; continue; }
      q.life -= dt;
      const k = 1 - q.life / q.max;
      q.sp.position.x += q.vx * dt; q.sp.position.y += q.vy * dt; q.sp.position.z += q.vz * dt;
      q.sp.scale.setScalar(q.s0 + (q.s1 - q.s0) * k);
      q.sp.material.opacity = q.op * Math.min(1, k * 5) * (1 - k);
    }
    if (mode === 'fight') for (const v of views.values()) {
      const u = v.u;
      if (!u.alive || u.summon) continue;
      const q = v.holder.position;
      // wounded machines smoke (and burn when nearly dead)
      if (u.hp < u.hpMax * 0.4 && Math.random() < (u.hp < u.hpMax * 0.15 ? 0.35 : 0.15) * dt * 60 / 4) {
        puff(new THREE.Vector3(q.x, v.top * 0.7 + (v.air ? 1.1 : 0), q.z), { life: 1.3, s0: 0.15, s1: 0.7, vy: 0.9, spread: 0.2, op: 0.5, col: '#3a3d42' });
        if (u.hp < u.hpMax * 0.15 && parts.length < NP) parts.push({ x: q.x, y: v.top * 0.6, z: q.z, vx: (Math.random() - 0.5) * 0.4, vy: 1.2, vz: (Math.random() - 0.5) * 0.4, life: 0.5, max: 0.5, c: new THREE.Color('#ff8a3a'), g: -0.5 });
      }
      // dust behind ground units on the move
      if (u.moved && !v.air && u.domain !== 'sea' && Math.random() < 0.08 * dt * 60) puff(new THREE.Vector3(q.x, 0.1, q.z), { life: 0.8, s0: 0.15, s1: 0.6, vy: 0.2, spread: 0.3, op: 0.35, col: snow ? '#e8eef2' : '#8a7a66' });
      // wake behind ships
      if (u.moved && u.domain === 'sea' && Math.random() < 0.15 * dt * 60) puff(new THREE.Vector3(q.x, -0.05, q.z), { life: 0.9, s0: 0.2, s1: 0.7, vy: 0.05, spread: 0.2, op: 0.5, col: '#d8f4ff' });
    }
    // particles
    let n = 0;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) parts.splice(i, 1); }
    for (const p of parts) {
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02) { p.y = 0.02; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; }
      const k = Math.min(1, p.life / p.max + 0.15);
      pPos[n * 3] = p.x; pPos[n * 3 + 1] = p.y; pPos[n * 3 + 2] = p.z;
      tmpC.copy(p.c).multiplyScalar(k);
      pCol[n * 3] = tmpC.r; pCol[n * 3 + 1] = tmpC.g; pCol[n * 3 + 2] = tmpC.b;
      n++;
    }
    pGeo.setDrawRange(0, n);
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
    // timed effects
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      const k = Math.max(0, Math.min(1, (now - f.t0) / (f.t1 - f.t0)));
      f.upd?.(k);
      if (now >= f.t1) { fxLayer.remove(f.obj); f.obj.material?.dispose(); if (f.obj.isLine) f.obj.geometry.dispose(); if (f.obj.geometry && !f.obj.isSprite && f.obj.geometry !== debrisGeo && f.obj.geometry !== ringGeo && f.obj.geometry !== ballGeo && f.obj.geometry !== cylGeo && !f.obj.isLine) f.obj.geometry.dispose?.(); fx.splice(i, 1); }
    }
    flash.intensity *= 0.85;
    if (waterMesh) {
      const pa = waterMesh.geometry.attributes.position, base = waterMesh.userData.base, t = now / 900;
      for (let i = 0; i < pa.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pa.array[i * 3 + 2] = Math.sin(x * 1.1 + t * 1.3) * 0.05 + Math.cos(y * 0.7 - t) * 0.04; }
      pa.needsUpdate = true;
    }
    for (const f of fires) {
      if (f.L) f.L.intensity = 1.6 + Math.sin(now / 90 + f.ph) * 0.5 + Math.random() * 0.3;
      if (Math.random() < 0.25 && parts.length < NP) parts.push({ x: f.x + (Math.random() - 0.5) * 0.4, y: 0.4, z: f.z, vx: (Math.random() - 0.5) * 0.1, vy: 0.9, vz: 0, life: 2.2, max: 2.2, c: new THREE.Color(Math.random() < 0.3 ? '#ff8a3a' : '#2a2e33'), g: -0.2 });
      // v2.1: rising smoke columns over every fire, flame flicker on the near wrecks
      if (Math.random() < (f.big ? 0.05 : 0.035) * dt * 60) puff(new THREE.Vector3(f.x, f.near ? 0.7 : 1, f.z), { life: f.big ? 6 : 4, s0: f.near ? 0.3 : 0.8, s1: f.big ? 5 : f.near ? 1.6 : 3, vy: f.big ? 1.1 : 0.7, spread: 0.5, op: 0.42, col: '#24282e' });
      if (f.near && Math.random() < 0.5 && parts.length < NP) parts.push({ x: f.x + (Math.random() - 0.5) * 0.5, y: 0.5, z: f.z + (Math.random() - 0.5) * 0.4, vx: 0, vy: 0.8 + Math.random(), vz: 0, life: 0.6, max: 0.6, c: new THREE.Color(Math.random() < 0.5 ? '#ffb23a' : '#ff5a1a'), g: -0.5 });
    }
    updateCamera(now);
    gl.render(scene, camera);
  }

  // ---- placement input ----
  const centreOf = (cl) => ({ x: cl[0] + (cl[2] || 1) / 2, y: cl[1] + (cl[3] || 1) / 2 });
  function placePos(u) { return centreOf(place[u.uid]); }
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function groundAt(e) {
    const r = (window.gameRect || ((el) => el.getBoundingClientRect()))(canvas);
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  }
  const cellAt = (h) => { if (!h) return null; const cx = Math.floor(h.x + COLS / 2), cy = Math.floor(h.z + ROWS / 2); return cx >= 0 && cx < COLS && BOARD.deploy.includes(cy) ? [cx, cy] : null; };
  const allyOf = (uid) => b.allies.find((a) => a.uid === uid);
  const sync = (a) => { const cl = place[a.uid], c = centreOf(cl); a.x = c.x; a.y = c.y; a.row0 = cl[1]; a.row1 = cl[1] + (cl[3] || 1) - 1; };
  // Move a machine so its footprint covers `cell`. Machines it lands on are pushed to the nearest
  // free legal spot; if one of them has nowhere to go, the move is refused.
  function moveTo(uid, cell) {
    const a = allyOf(uid), cur = place[uid];
    if (!a || !cur) return;
    const w = cur[2] || 1, h = cur[3] || 1;
    let to = null;
    for (let dy = 0; dy < h && !to; dy++) for (let dx = 0; dx < w && !to; dx++) {
      const cl = [cell[0] - dx, cell[1] - dy, w, h];
      if (legalCell(a, cl, water)) to = cl;
    }
    if (!to) { onPlace?.(place, { bad: a.domain }); return; }
    const mine = new Set(cellsOf(to));
    const hit = Object.keys(place).filter((id) => id !== uid && cellsOf(place[id]).some((k) => mine.has(k)));
    const next = { ...place, [uid]: to };
    const taken = new Set(Object.entries(next).filter(([id]) => !hit.includes(id)).flatMap(([, cl]) => cellsOf(cl)));
    for (const id of hit) {
      const o = allyOf(id), cl = place[id];
      // prefer the spot the dragged machine left, then anywhere near the pushed one's row
      let spot = null;
      const back = [cur[0], cur[1], cl[2] || 1, cl[3] || 1];
      if (o && legalCell(o, back, water) && !cellsOf(back).some((k) => taken.has(k))) spot = back;
      else if (o) spot = spotFor(o, [cl[2] || 1, cl[3] || 1], taken, water, cl[1]);
      if (!spot) { onPlace?.(place, { bad: o?.domain || a.domain }); return; }
      next[id] = spot;
      cellsOf(spot).forEach((k) => taken.add(k));
    }
    Object.assign(place, next);
    for (const x of b.allies) if (x.uid === uid || hit.includes(x.uid)) sync(x);
    onPlace?.(place);
  }
  // pick a unit by the nearest footprint centre to the pointer (models are taller than their cell)
  function unitNear(h) {
    if (!h) return null;
    let best = null, bd = Infinity;
    for (const [uid, cl] of Object.entries(place)) {
      const c = centreOf(cl), reach = 0.45 + 0.3 * Math.max(cl[2] || 1, cl[3] || 1);
      const d = Math.hypot(h.x - wx(c.x), h.z - wz(c.y));
      if (d < reach && d < bd) { bd = d; best = uid; }
    }
    return best;
  }
  // ---- call-in aiming (fight mode): a ring follows the pointer, tap to drop ----
  let aim = null;
  const aimRing = new THREE.Mesh(ringGeo, keep(new THREE.MeshBasicMaterial({ color: '#ffffff', ...ADD, side: THREE.DoubleSide })));
  aimRing.rotation.x = -Math.PI / 2; aimRing.visible = false; scene.add(aimRing);
  const aimDisc = new THREE.Mesh(keep(new THREE.CircleGeometry(1, 32)), keep(new THREE.MeshBasicMaterial({ color: '#ffffff', ...ADD, opacity: 0.18 })));
  aimDisc.rotation.x = -Math.PI / 2; aimDisc.visible = false; scene.add(aimDisc);
  const boardXY = (h) => ({ x: Math.max(0.3, Math.min(COLS - 0.3, h.x + COLS / 2)), y: Math.max(0.3, Math.min(ROWS - 0.3, h.z + ROWS / 2)) });
  function aimAt(h) {
    if (!h || !aim) return;
    const q = boardXY(h);
    aimRing.position.set(wx(q.x), 0.08, wz(q.y)); aimDisc.position.set(wx(q.x), 0.07, wz(q.y));
    aimRing.visible = aimDisc.visible = true;
  }
  const onDown = (e) => {
    if (mode === 'fight' && !aim) { orbit = { x: e.clientX, g: orbitGoal, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); return; }
    if (aim && mode === 'fight') {
      const h = groundAt(e);
      if (!h) return;
      const q = boardXY(h), cb = aim.cb;
      aim = null; aimRing.visible = aimDisc.visible = false;
      cb(q.x, q.y);
      return;
    }
    if (mode !== 'place') return;
    const h = groundAt(e);
    const uid = unitNear(h);
    if (uid) { drag = { uid, sx: e.clientX, sy: e.clientY, moved: false, cell: place[uid], wx: h.x, wz: h.z }; canvas.setPointerCapture(e.pointerId); }
    else { const cl = cellAt(h); if (cl && sel) { moveTo(sel, cl); sel = null; } }
  };
  const onMove = (e) => {
    if (orbit) { orbitGoal = Math.max(-ORBIT_MAX, Math.min(ORBIT_MAX, orbit.g - (e.clientX - orbit.x) * 0.006)); return; }
    if (aim) { aimAt(groundAt(e)); return; }
    if (!drag) return;
    const h = groundAt(e);
    if (h) { drag.wx = h.x; drag.wz = h.z; }
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.moved = true;
    drag.cell = cellAt(h) || drag.cell;
  };
  const onUp = () => {
    if (orbit) { orbit = null; return; }
    if (!drag) return;
    if (drag.moved) { if (drag.cell) moveTo(drag.uid, drag.cell); sel = null; }
    else sel = sel === drag.uid ? null : drag.uid;
    drag = null;
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const onDbl = () => { if (mode === 'fight') orbitGoal = 0; };
  canvas.addEventListener('dblclick', onDbl);
  // selection marker
  const selMark = new THREE.Mesh(ringGeo, keep(new THREE.MeshBasicMaterial({ color: '#ffd34a', side: THREE.DoubleSide, toneMapped: false })));
  selMark.rotation.x = -Math.PI / 2; selMark.scale.setScalar(0.45); scene.add(selMark);
  const selTick = setInterval(() => { selMark.visible = mode === 'place' && !!sel && !!place[sel]; if (selMark.visible) { const cl = place[sel], c = centreOf(cl); selMark.position.set(wx(c.x), 0.04, wz(c.y)); selMark.scale.setScalar(0.45 * Math.max(cl[2] || 1, cl[3] || 1)); } }, 50);

  raf = requestAnimationFrame(frame);
  return {
    start(fxs) { sfx = fxs || {}; mode = 'fight'; sel = null; drag = null; last = performance.now(); },
    setPlace(p) {
      for (const [uid, cl] of Object.entries(p)) place[uid] = cl;
      for (const a of b.allies) if (place[a.uid]) sync(a);
      onPlace?.(place);
    },
    setSpeed(s) { speed = s; },
    // aim a call-in: r in cells; cb(x, y) gets board coordinates. aim(null) cancels.
    aim(kind, r, col, cb) {
      if (!kind) { aim = null; aimRing.visible = aimDisc.visible = false; return; }
      aim = { kind, cb };
      aimRing.material.color.set(col); aimDisc.material.color.set(col);
      aimRing.scale.setScalar(r); aimDisc.scale.setScalar(r);
      aimRing.position.set(0, 0.08, 0); aimDisc.position.set(0, 0.07, 0);
      aimRing.visible = aimDisc.visible = true;
    },
    destroy() {
      cancelAnimationFrame(raf);
      keepPrograms(gl, scene, camera);
      clearInterval(selTick);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('dblclick', onDbl);
      cut.remove(); feed.remove();
      for (const v of views.values()) { v.mech.dispose?.(); v.aura?.dispose(); v.holder.traverse((o) => { if (o.isSprite) o.material.dispose(); }); if (v.shield) { v.shield.geometry.dispose(); v.shield.material.dispose(); } }
      for (const f of fx) f.obj.material?.dispose();
      scene.traverse((o) => { if (o.isMesh && o.geometry && !disposables.includes(o.geometry) && o.geometry !== BOX) { /* shared kit geometry stays */ } });
      for (const d of disposables) d.dispose?.();
      gl.renderLists.dispose();
    },
  };
}
