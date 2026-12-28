// Aura (v2.4b): an ENERGY FIELD on the ground around the machine, never on or over it.
// Look = the machine's GRADE letter (F ... GOD), in that grade's own colour (same as the grade badge):
//  F-D: hex ring, rising lines, sparks · C-B: + inner ring · A-S: + dashed outer ring, hex rings climbing the machine
//  SS-SSS: + corner nodes, orbiting shards · SSS+ and up: + light pillar + crown. Counts also grow every grade.
// Hostile bosses pass { hostile: true, col, grade } and burn in that colour.
// Every layer is drawn through the stencil mask, so it can never paint over any machine.
import * as THREE from '../vendor/three.module.js';
import { makeTrinket, ACC_NAME } from './aura_acc.js';
export { ACC_NAME };

export const RANK_NAME = ['REKRUT', 'VETERAN', 'ELIT', 'ACE', 'TITAN'];
// kept for the AURA LAB / save format: level 4..8 = rank 0..4
export const levelOfRank = (rank) => 4 + Math.max(0, Math.min(4, rank || 0));
export const auraLevel = (a) => levelOfRank(a?.rank);
export const ELEMENT = { MECHA: 'fire', LANDSHIP: 'earth', AIRCRAFT: 'electric', HOVERCRAFT: 'wind', WARSHIP: 'water', SUBMARINE: 'water', CARRIER: 'void' };
export const ELEMENTS = ['fire', 'electric', 'water', 'wind', 'earth', 'void'];
export const ELEMENT_NAME = { fire: 'API', electric: 'PETIR', water: 'AIR', wind: 'ANGIN', earth: 'BUMI', void: 'VOID' };
// v2.4b: everything follows the GRADE letter; colours match the grade badge (GRADE_COLOR in app.js)
export const GRADE_ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD', 'SOVEREIGN'];
export const GRADE_COL = { F: '#ff8a8a', E: '#e0926a', D: '#c9b38a', C: '#e6edf2', B: '#5bff9b', A: '#45c8ff', S: '#ff8fd0', SS: '#ffcf5a', SSS: '#4f86ff', 'SSS+': '#ff4d6a', EX: '#2ff5d8', 'EX+': '#8afff0', GOD: '#f1ecff', SOVEREIGN: '#ffc24a' };
const GRADE_ACC = { F: '#ffd0d0', E: '#ffd0a0', D: '#fff0c0', C: '#9fd8ff', B: '#d8ff6a', A: '#ffffff', S: '#ffd0f0', SS: '#ff8a3a', SSS: '#cfeaff', 'SSS+': '#ffc83a', EX: '#ffffff', 'EX+': '#c27dff', GOD: '#ffc83a', SOVEREIGN: '#ff2444' };
// feature tier from the grade index: F-D 0 · C-B 1 · A-S 2 · SS-SSS 3 · SSS+..GOD 4
const tierOf = (g) => (g <= 2 ? 0 : g <= 4 ? 1 : g <= 6 ? 2 : g <= 8 ? 3 : 4);

// ---------------------------------------------------------------- textures (shared)
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const canvasTex = (w, h, draw, nearest = true) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (nearest) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
// soft round glow for the floor disc
const GLOW = once('glow', () => canvasTex(64, 64, (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
}, false));
// a pixel energy streak: bright head, fading tail (bottom -> top), 4 px wide
const STREAK = once('streak', () => canvasTex(4, 32, (g, w, h) => {
  for (let y = 0; y < h; y++) {
    const k = y / (h - 1); // 0 top .. 1 bottom
    const a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
    g.fillStyle = `rgba(255,255,255,${Math.max(0, a).toFixed(3)})`;
    g.fillRect(1, y, 2, 1);
    g.fillStyle = `rgba(255,255,255,${(Math.max(0, a) * 0.35).toFixed(3)})`;
    g.fillRect(0, y, 1, 1); g.fillRect(3, y, 1, 1);
  }
}));
// pixel dashes for the outer ring
const DASH = once('dash', () => {
  const t = canvasTex(32, 2, (g) => { g.fillStyle = '#fff'; for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 5, 2); });
  t.wrapS = THREE.RepeatWrapping;
  return t;
});

// tactical rune band for the floor: pixel ticks + glyph blocks + gaps (wraps around a ring)
const RUNE = once('rune', () => {
  const t = canvasTex(128, 8, (g) => {
    g.fillStyle = '#fff';
    for (let x = 0; x < 128; x += 4) g.fillRect(x, 0, 1, x % 16 ? 2 : 4); // ticks, a long one every 16 px
    const glyph = [0b101, 0b111, 0b010, 0b110, 0b011, 0b100, 0b111, 0b001];
    for (let k = 0; k < 8; k++) {
      const x0 = k * 16 + 6;
      for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) if ((glyph[(k + row) % 8] >> c) & 1) g.fillRect(x0 + c, 5 + (row % 2), 1, 1);
    }
    g.fillRect(0, 7, 128, 1);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
});
// light beam: bright core, soft sides, fades out top and bottom
const BEAM = once('beam', () => canvasTex(32, 64, (g, w, h) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = y / (h - 1), u = Math.abs(x / (w - 1) - 0.5) * 2;
    const a = Math.min(1, v * 6) * (1 - v) ** 1.3 * (1 - u ** 1.6) * (u < 0.12 ? 1.6 : 1);
    g.fillStyle = `rgba(255,255,255,${Math.min(1, Math.max(0, a)).toFixed(3)})`; g.fillRect(x, h - 1 - y, 1, 1);
  }
}, false));

// ---------------------------------------------------------------- aura
// aura: { rank, kelas?, col?, hostile? }, r: footprint radius, h: machine height (world units)
// opts.mech: machine root (stencil mask) · opts.light: point light (hangar)
// opts.minimal: battlefield version (ring + a few lines/sparks, no pillar) · opts.level / opts.el: AURA LAB
export function makeAura(aura, r = 1, h = 2, opts = {}) {
  const obj = new THREE.Group();
  const mats = [], disp = [];
  const grade = GRADE_COL[opts.grade] ? opts.grade : GRADE_COL[aura.grade] ? aura.grade : 'C';
  const g = GRADE_ORDER.indexOf(grade);
  const rank = tierOf(g); // feature tier
  const el = opts.el || ELEMENT[aura.kelas] || 'fire';
  const C = new THREE.Color(aura.hostile ? aura.col : GRADE_COL[grade]);
  const W = C.clone().lerp(new THREE.Color('#ffffff'), 0.55);
  const A = new THREE.Color(aura.hostile ? '#ffb070' : GRADE_ACC[grade]);
  const min = !!opts.minimal;
  const mask = !!opts.mech;
  let flareV = 0, weak = false, deadT = -1, now = 0, lastT = null;

  const fin = (m) => { if (mask) outside(m); mats.push(m); return m; };
  const add = (m, order = 2) => { m.renderOrder = order; m.frustumCulled = false; obj.add(m); disp.push(m.geometry); return m; };
  const glowMat = (color, map, p = {}) => fin(new THREE.MeshBasicMaterial({ color, map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, ...p }));
  const flat = (m) => { m.rotation.x = -Math.PI / 2; return m; };
  if (mask) maskMachine(opts.mech);

  // ---- floor glow
  const glowM = glowMat(C, GLOW);
  const disc = add(flat(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowM)), 1);
  disc.position.y = 0.02; disc.scale.setScalar(r * (1.45 + rank * 0.1)); disc.visible = !min;

  // ---- hex ring: solid pixel band, thicker per rank, with a bright inner edge
  const R0 = r * (min ? 0.82 : 1.08), band = r * (0.1 + g * 0.012) * (min ? 0.45 : 1); // battlefield: a tight thin ring that doesn't swallow the neighbours
  const hexM = glowMat(C, null, { blending: THREE.NormalBlending, opacity: 0.95 });
  const hex = add(flat(new THREE.Mesh(new THREE.RingGeometry(R0 - band, R0, 6, 1), hexM)));
  hex.position.y = 0.04; hex.rotation.z = Math.PI / 6;
  const edgeM = glowMat(W, null);
  const edge = add(flat(new THREE.Mesh(new THREE.RingGeometry(R0 - band * 0.4, R0 - band * 0.1, 6, 1), edgeM)));
  edge.position.y = 0.05; edge.rotation.z = Math.PI / 6;
  const fillM = glowMat(C, null, { opacity: 0.15 });
  const fill = add(flat(new THREE.Mesh(new THREE.CircleGeometry(R0 - band, 6), fillM)), 1);
  fill.position.y = 0.03; fill.rotation.z = Math.PI / 6;

  // ---- rune band between the hex and the dashed ring (every grade): reads as a tactical field
  const runeTex = RUNE.clone(); runeTex.needsUpdate = true; runeTex.repeat.set(8, 1); disp.push(runeTex);
  const runeM = glowMat(C, runeTex, { alphaTest: 0.4, blending: THREE.NormalBlending });
  const rune = add(flat(new THREE.Mesh(new THREE.RingGeometry(R0 * 1.04, R0 * 1.04 + r * 0.1, 64, 1), runeM)));
  rune.position.y = 0.035; rune.visible = !min;

  // ---- VETERAN+: thin inner ring in the accent colour, turning the other way
  let inner = null;
  if (rank >= 1 && !min) {
    inner = add(flat(new THREE.Mesh(new THREE.RingGeometry(R0 * 0.72, R0 * 0.72 + band * 0.35, 6, 1), glowMat(A, null))));
    inner.position.y = 0.045;
  }
  // ---- ELIT+: dashed outer ring
  let outer = null;
  if (rank >= 2 && !min) {
    const tex = DASH.clone(); tex.needsUpdate = true; tex.repeat.set(12 + rank * 2, 1); disp.push(tex);
    const m = glowMat(W, tex, { alphaTest: 0.5, blending: THREE.NormalBlending });
    outer = add(flat(new THREE.Mesh(new THREE.RingGeometry(R0 * 1.22, R0 * 1.22 + band * 0.45, 48, 1), m)));
    outer.position.y = 0.04;
  }
  // ---- ELIT+: hex rings that lift off the floor and climb the machine (1 / 2 / 3 by rank)
  const rises = [];
  for (let i = 0; i < (rank >= 2 && !min ? rank - 1 : 0); i++) {
    const m = glowMat(i % 2 ? A : C, null);
    const ring = add(flat(new THREE.Mesh(new THREE.RingGeometry(R0 - band * 0.3, R0, 6, 1), m)), 3);
    ring.rotation.z = Math.PI / 6;
    rises.push({ ring, m, ph: i / Math.max(1, rank - 1) });
  }

  // ---- rising energy lines (vertical streak cards placed round the hex, scrolling up)
  const corners = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * R0, Math.sin(a) * R0]; });
  const nLines = min ? 0 : 9 + g; // battlefield: no rising lines
  const lines = add(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMat('#ffffff', STREAK), nLines), 3);
  const lineAt = Array.from({ length: nLines }, (_, i) => {
    const c0 = corners[i % 6], c1 = corners[(i + 1) % 6], f = ((i * 0.618) % 1) * 0.8 + 0.1; // along a hex edge
    return { x: c0[0] + (c1[0] - c0[0]) * f, z: c0[1] + (c1[1] - c0[1]) * f, ph: (i * 0.377) % 1, sp: 0.45 + ((i * 0.53) % 1) * 0.4,
      len: h * (0.22 + ((i * 0.29) % 1) * 0.3) * (1 + rank * 0.1), w: 0.6 + ((i * 0.71) % 1) * 0.6, col: i % 4 === 3 ? A : i % 3 ? C : W };
  });
  let camYaw = 0;
  const _cp = new THREE.Vector3();
  hex.onBeforeRender = (rr, sc, cam) => { cam.getWorldPosition(_cp); obj.worldToLocal(_cp); camYaw = Math.atan2(_cp.x, _cp.z); };
  const _lc = new THREE.Color();
  for (let i = 0; i < nLines; i++) lines.setColorAt(i, _lc.setRGB(0, 0, 0)); // instance colours exist from the first compile

  // ---- sparks (one instanced mesh)
  const nSp = min ? 5 : 22 + g * 3;
  const sparks = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowMat('#ffffff', null, { side: THREE.FrontSide }), nSp), 3);
  const seed = Array.from({ length: nSp }, (_, i) => [((i * 0.754) % 1) * Math.PI * 2, 0.35 + ((i * 0.381) % 1) * 0.75, (i * 0.137) % 1, 0.5 + ((i * 0.93) % 1) * 0.8]);
  for (let i = 0; i < nSp; i++) sparks.setColorAt(i, i % 3 === 0 ? W : i % 3 === 1 ? A : C);
  const o3 = new THREE.Object3D();

  // ---- ACE+: glowing nodes on the hex corners + shards orbiting at waist height
  const nodes = [];
  if (rank >= 3 && !min) for (const [x, z] of corners) {
    const n = add(new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), glowMat(A, null)), 3);
    n.position.set(x, 0.25, z); n.scale.set(r * 0.05, r * 0.1, r * 0.05);
    nodes.push(n);
  }
  const nOrb = rank >= 3 && !min ? (rank >= 4 ? 10 : 6) : 0;
  const orbs = nOrb ? add(new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glowMat('#ffffff', null, { side: THREE.FrontSide }), nOrb), 3) : null;
  for (let i = 0; i < nOrb; i++) orbs.setColorAt(i, i % 2 ? A : W);

  // ---- TITAN: light pillar + crown ring over the machine
  let pillar = null, crown = null;
  if (rank >= 4 && !min) {
    const pm = glowMat(C, BEAM, { opacity: 0.3 });
    pillar = add(new THREE.Mesh(new THREE.PlaneGeometry(R0 * 2, h * 2.8), pm), 1);
    pillar.position.y = h * 1.4;
    crown = add(flat(new THREE.Mesh(new THREE.RingGeometry(r * 0.42, r * 0.52, 6, 1), glowMat(W, null))), 3);
    crown.position.y = h + 0.35; crown.rotation.z = Math.PI / 6;
  }

  // ---- the grade's display accessory (wings, halo, drones...), allies only
  const trinket = aura.hostile ? null : makeTrinket(grade, { obj, r: Math.min(r, h * 0.62), h, R0, C, A, W, glowMat, add, min, fin, camYaw: () => camYaw, face: opts.mech }) // pieces sized by the machine's height, so wide low tanks don't get giant wings;

  // ---- shockwave ring for flares
  const shockM = glowMat(W, null, { opacity: 0 });
  const shock = add(flat(new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 6, 1), shockM)));
  shock.position.y = 0.06; shock.rotation.z = Math.PI / 6;
  let shockT = -1;

  // ---- hangar light
  const pl = opts.light ? new THREE.PointLight(C, 0, r * 4, 1.6) : null;
  if (pl) { pl.position.set(0, h * 0.35, 0); obj.add(pl); }

  return {
    obj, level: levelOfRank(rank), grade, el,
    animate(t) {
      const dt = lastT == null ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t; now = t;
      flareV = Math.max(0, flareV - dt * 1.3);
      if (deadT >= 0 && t - deadT > 0.7) { obj.visible = false; return; }
      const breath = 0.7 + 0.3 * Math.sin(t * 2.4);
      const flick = weak ? (Math.sin(t * 23) * Math.sin(t * 7.1) > 0.15 ? 0.2 : 0.75) : 1;
      const k = breath * flick;
      glowM.opacity = (0.26 + rank * 0.04) * k * (min ? 0.55 : 1) + flareV * 0.4;
      hexM.opacity = (0.65 + 0.25 * breath) * flick * (min ? 0.6 : 1);
      edgeM.opacity = (0.5 + 0.5 * breath) * flick + flareV;
      fillM.opacity = (0.07 + rank * 0.015) * k * (min ? 0.5 : 1) + flareV * 0.15;
      hex.rotation.z = edge.rotation.z = fill.rotation.z = Math.PI / 6 + t * 0.15;
      if (outer) outer.rotation.z = -t * 0.45;
      rune.rotation.z = t * 0.25; runeM.opacity = (0.55 + 0.35 * breath) * flick + flareV * 0.3;
      if (inner) { inner.rotation.z = Math.PI / 6 - t * 0.6; inner.material.opacity = (0.55 + 0.45 * breath) * flick; }
      for (const q of rises) {
        const p = (t * 0.32 + q.ph) % 1;
        q.ring.position.y = 0.06 + p * h * 1.05;
        q.ring.scale.setScalar(1 - p * 0.3);
        q.ring.rotation.z = Math.PI / 6 + t * 0.5;
        q.m.opacity = Math.sin(p * Math.PI) * 0.85 * flick + flareV * 0.3;
      }
      for (let i = 0; i < nOrb; i++) {
        const a = (i / nOrb) * Math.PI * 2 + t * (i % 2 ? 0.9 : 0.7);
        o3.position.set(Math.cos(a) * R0 * 1.02, h * (0.35 + 0.18 * Math.sin(t * 1.6 + i * 1.3)), Math.sin(a) * R0 * 1.02);
        o3.scale.set(r * 0.03, r * 0.075, r * 0.03);
        o3.rotation.set(0, t * 2 + i, 0);
        o3.updateMatrix(); orbs.setMatrixAt(i, o3.matrix);
      }
      if (orbs) { orbs.instanceMatrix.needsUpdate = true; orbs.material.opacity = flick; }
      for (let i = 0; i < nLines; i++) {
        const u = lineAt[i], p = (t * u.sp + u.ph) % 1;
        o3.position.set(u.x, u.len * 0.5 + p * h * 0.85, u.z);
        o3.rotation.set(0, camYaw, 0);
        o3.scale.set(r * 0.04 * u.w, u.len, 1);
        o3.updateMatrix(); lines.setMatrixAt(i, o3.matrix);
        lines.setColorAt(i, _lc.copy(u.col).multiplyScalar(Math.min(1, Math.sin(p * Math.PI) * (0.75 + rank * 0.06) * flick + flareV * 0.4)));
      }
      if (nLines) { lines.instanceMatrix.needsUpdate = true; lines.instanceColor.needsUpdate = true; }
      for (let i = 0; i < nSp; i++) {
        const [a, rr, ph, sp] = seed[i], p = (t * sp * 0.35 + ph) % 1;
        const ang = a + t * 0.4 * (i % 2 ? 1 : -1);
        o3.position.set(Math.cos(ang) * R0 * rr, p * h * (0.9 + flareV), Math.sin(ang) * R0 * rr);
        o3.scale.setScalar(r * 0.04 * (1 - p * 0.6) * (1 + flareV));
        o3.rotation.set(t + i, t * 1.3 + i, 0);
        o3.updateMatrix(); sparks.setMatrixAt(i, o3.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
      sparks.material.opacity = flick;
      for (let i = 0; i < nodes.length; i++) { const n = nodes[i]; n.material.opacity = (0.6 + 0.4 * Math.sin(t * 3 + i)) * flick; n.position.y = r * 0.18 + Math.sin(t * 2 + i) * r * 0.04; n.rotation.y = t * 1.5 + i; }
      if (pillar) { pillar.material.opacity = (0.3 + 0.12 * breath) * flick + flareV * 0.35; pillar.rotation.y = camYaw; }
      if (crown) { crown.rotation.z = Math.PI / 6 - t * 0.6; crown.material.opacity = (0.6 + 0.4 * breath) * flick; }
      if (shockT >= 0) {
        const s = (t - shockT) / 0.6;
        if (s >= 1) { shockT = -1; shockM.opacity = 0; } else { shock.scale.setScalar(R0 * (1 + s * 1.6)); shockM.opacity = (1 - s) * 0.9; }
      }
      trinket?.animate(t, Math.min(1, flick + flareV * 0.3) * (min ? 0.7 : 1));
      if (pl) pl.intensity = (0.8 + rank * 0.35) * k + flareV * 5;
    },
    // a burst on demand (skill cast, OVERDRIVE, AURA LAB); k ~0.5..2
    flare(k = 1) { if (deadT >= 0) return; flareV = Math.min(1.5, flareV + 0.6 * k); shockT = now; },
    setWeak(on) { weak = !!on; },
    // final blow-out, then everything goes dark (the wreck keeps no aura)
    die() { if (deadT >= 0) return; flareV = 1.5; shockT = now; deadT = now; },
    dispose() { mats.forEach((m) => m.dispose()); disp.forEach((x) => x?.dispose?.()); },
  };
}
// ---------------------------------------------------------------- stencil mask
// The machine stamps stencil 1 on every pixel it covers; aura layers only draw where it is NOT 1.
function maskMachine(root) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of [].concat(o.material)) {
      m.stencilWrite = true; m.stencilRef = 1;
      m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp;
    }
  });
}
function outside(m) {
  m.stencilWrite = true; m.stencilRef = 1;
  m.stencilFunc = THREE.NotEqualStencilFunc;
  m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp;
}
