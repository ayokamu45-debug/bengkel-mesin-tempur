// Procedural low-poly war machine assembled from the parts a build has rolled so far.
// The CLASS picks the frame (mecha, landship, hovercraft, aircraft, warship, carrier); LEGS is
// the locomotion and BODY the hull of that frame. Weapons mount where the platform has room:
// articulated arms on a mecha, sponsons on a landship, wing hardpoints on an aircraft, broadside
// mounts on ships. Every slot is its own group (parts[slotKey]) so the hangar can animate it in.
// Rarer parts get glowing trim in their tier colour; v1.0 adds a material finish per rarity,
// glowing seams, and spark auras / energy shards on LEGENDA and above (see RARITY FINISH).
import * as THREE from '../vendor/three.module.js';
import { TIER, armFits, isMeleeKind } from './data.js?v=10';
import { buildRemMecha, REM_CLASSES } from './mecha3d_rem.js';

// Remotion part designs (mecha3d_rem.js) replace the procedural look for every class that has them.
let remotionParts = true;
export function setRemotionParts(v) { remotionParts = v; }

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
const CYL16 = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const CONE = new THREE.CylinderGeometry(0, 0.5, 1, 8);
const DOME = new THREE.CylinderGeometry(0.32, 0.5, 1, 8);
const SPHERE = new THREE.SphereGeometry(0.5, 10, 6);
const UP = new THREE.Vector3(0, 1, 0);
const HALF = Math.PI / 2;

const HIP = { biped: 2.5, digi: 2.6, quad: 2.1, spider: 2.0, mono: 2.3 };
const BODY = { block: [2.2, 1.5, 1.7], tall: [1.7, 2.0, 1.5], wedge: [2.3, 1.3, 1.9], dome: [2.1, 1.5, 2.0], barrel: [2.3, 1.5, 1.5] };

// ================================================================ v1.0 SURFACE DETAIL
// Procedural pixel textures (64px = 2 world units, nearest filtered) so every plate carries panel
// seams, bevels, rivets, vents, stencils and wear even at pixel scale. Shared by all machines.
// map = greyscale detail multiplied over the paint colour (RONGSOK adds rust); emissive circuit
// traces light up in the rarity colour from EPIK upwards.
const TEXN = 64;
const texCache = {};
function canvasTex(key, draw) {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = TEXN;
  const g = cv.getContext('2d');
  let seed = 1; for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  draw(g, R);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[key] = t);
}
const grey = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
function dot(g, x, y, c, w = 1, h = 1) { g.fillStyle = c; g.fillRect(((x % TEXN) + TEXN) % TEXN, ((y % TEXN) + TEXN) % TEXN, w, h); }
function base(g, R, lo, hi) {
  for (let y = 0; y < TEXN; y++) for (let x = 0; x < TEXN; x++) dot(g, x, y, grey(lo + R() * (hi - lo) - (y / TEXN) * 8));
}
// raised panel: dark seam + light top/left bevel + shaded bottom/right
function panel(g, x0, y0, w, h, seam = 60) {
  g.fillStyle = grey(seam); g.fillRect(x0, y0, w, 1); g.fillRect(x0, y0, 1, h);
  g.fillStyle = grey(255); g.fillRect(x0 + 1, y0 + 1, w - 1, 1); g.fillRect(x0 + 1, y0 + 1, 1, h - 1);
  g.fillStyle = grey(170); g.fillRect(x0 + 1, y0 + h - 1, w - 1, 1); g.fillRect(x0 + w - 1, y0 + 1, 1, h - 1);
}
function rivets(g, x0, y0, w, h, step = 6) {
  for (let x = x0 + 3; x < x0 + w - 2; x += step) { dot(g, x, y0 + 3, grey(85)); dot(g, x, y0 + 2, grey(255)); dot(g, x, y0 + h - 3, grey(85)); dot(g, x, y0 + h - 4, grey(255)); }
}
function vent(g, x0, y0, w, n) {
  g.fillStyle = grey(70); g.fillRect(x0 - 1, y0 - 1, w + 2, n * 3 + 1);
  for (let i = 0; i < n; i++) { g.fillStyle = grey(150); g.fillRect(x0, y0 + i * 3, w, 1); g.fillStyle = grey(40); g.fillRect(x0, y0 + i * 3 + 1, w, 1); }
}
const GLYPH = ['111101101101111', '010110010010111', '111001111100111', '111001011001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
function stencil(g, x, y, num, c) { for (const [k, d] of [...String(num)].entries()) for (let i = 0; i < 15; i++) if (GLYPH[d][i] === '1') dot(g, x + k * 4 + (i % 3), y + Math.floor(i / 3), c); }
function wear(g, R, n, light = 255, dark = 140) {
  for (let i = 0; i < n; i++) { const x = R() * TEXN | 0, y = R() * TEXN | 0, l = 2 + (R() * 4 | 0); for (let k = 0; k < l; k++) dot(g, x + k, y + k, grey(light)); }
  for (let i = 0; i < n * 3; i++) dot(g, R() * TEXN | 0, R() * TEXN | 0, grey(dark));
}
function rust(g, R, n) {
  for (let i = 0; i < n; i++) {
    const cx = R() * TEXN, cy = R() * TEXN, r = 2 + R() * 5;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r && R() > 0.25) dot(g, cx + x | 0, cy + y | 0, R() > 0.5 ? 'rgb(150,92,56)' : 'rgb(118,66,40)');
  }
  for (let i = 0; i < 3; i++) dot(g, R() * TEXN | 0, R() * TEXN | 0, grey(30), 2, 2); // bullet holes
}
function detailMap(role, rank) {
  return canvasTex(`map|${role}|${rank}`, (g, R) => {
    if (role === 'rubber') {
      base(g, R, 190, 215);
      for (let y = 0; y < TEXN; y += 8) for (let x = 0; x < TEXN; x++) { const d = Math.abs((x % 16) - 8) >> 1; dot(g, x, y + d, grey(90), 1, 3); }
      return;
    }
    if (role === 'metal') {
      for (let y = 0; y < TEXN; y++) { const v = 222 + R() * 26; for (let x = 0; x < TEXN; x++) dot(g, x, y, grey(v + R() * 8)); }
      for (let y = 4; y < TEXN; y += 16) for (let x = 4; x < TEXN; x += 16) { dot(g, x, y, grey(120), 2, 2); dot(g, x, y, grey(255)); }
      if (rank === 0) rust(g, R, 6);
      return;
    }
    if (role === 'dark') {
      base(g, R, 205, 235);
      panel(g, 0, 0, 32, 32); panel(g, 32, 0, 32, 32); panel(g, 0, 32, 64, 32);
      vent(g, 5, 6, 22, 7); // grille
      for (let y = 6; y < 28; y += 6) { dot(g, 38, y, grey(110), 20, 2); dot(g, 38, y + 2, grey(250), 20, 1); } // hydraulic lines
      for (let x = 4; x < 64; x += 8) { dot(g, x, 36, grey(110), 2, 2); dot(g, x, 59, grey(110), 2, 2); } // bolt rows
      dot(g, 6, 42, grey(90), 52, 1); dot(g, 6, 50, grey(90), 52, 1);
      wear(g, R, rank === 0 ? 10 : 4);
      if (rank === 0) rust(g, R, 7);
      return;
    }
    // paint / paint2: armour plates
    base(g, R, 226, 250);
    const P = role === 'paint' ? [[0, 0, 40, 26], [40, 0, 24, 26], [0, 26, 22, 38], [22, 26, 42, 22], [22, 48, 42, 16]] : [[0, 0, 64, 20], [0, 20, 30, 44], [30, 20, 34, 44]];
    for (const p of P) { panel(g, ...p); rivets(g, ...p, role === 'paint' ? 6 : 8); }
    if (role === 'paint') {
      vent(g, 45, 8, 14, 4);
      stencil(g, 27, 33, (R() * 90 + 10) | 0, grey(150));
      for (let i = 0; i < 4; i++) { const x = 4 + i * 4; g.fillStyle = grey(i % 2 ? 200 : 150); g.fillRect(x, 54, 2, 6); } // hazard strip
      g.fillStyle = grey(170); g.fillRect(5, 31, 12, 3); // access hatch
    } else {
      vent(g, 6, 28, 18, 5);
      stencil(g, 38, 26, (R() * 9) | 0, grey(160));
      for (let x = 34; x < 60; x += 6) dot(g, x, 52, grey(125), 3, 3);
    }
    wear(g, R, rank === 0 ? 14 : rank <= 2 ? 6 : 2);
    if (rank === 0) rust(g, R, 10);
  });
}
// glowing circuit traces (white on black; tinted by emissive colour)
function circuitMap(role, rank) {
  return canvasTex(`glow|${role}|${rank}`, (g, R) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, TEXN, TEXN);
    const c = '#fff', dim = '#555';
    const n = rank >= 6 ? 7 : rank >= 5 ? 5 : rank >= 4 ? 4 : 2;
    for (let i = 0; i < n; i++) { // right-angle traces with node pads
      let x = R() * TEXN | 0, y = R() * TEXN | 0;
      for (let s = 0; s < 4; s++) {
        const horiz = (s + i) % 2 === 0, len = 6 + (R() * 16 | 0), dir = R() > 0.5 ? 1 : -1;
        for (let k = 0; k < len; k++) { dot(g, x, y, c); horiz ? (x += dir) : (y += dir); }
      }
      dot(g, x - 1, y - 1, c, 3, 3); dot(g, x, y, '#000');
    }
    if (role === 'dark') { for (let y = 8; y < TEXN; y += 16) dot(g, 6, y, c, 20, 1); dot(g, 40, 6, c, 4, 18); } // reactor slits
    else { dot(g, 1, 1, dim, 38, 1); dot(g, 1, 1, dim, 1, 24); } // edge pinstripe along the main seam
    if (rank >= 4) for (let i = 0; i < 6; i++) dot(g, R() * TEXN | 0, R() * TEXN | 0, c, 2, 2); // status LEDs
    if (rank >= 7) for (let i = 0; i < 20; i++) dot(g, R() * TEXN | 0, R() * TEXN | 0, dim);
  });
}
const GLOW_INT = { 3: 0.7, 4: 1.1, 5: 1.4, 6: 1.6, 7: 1.9 };

// opts.whole (battle): bake the Remotion machine into one group for the fewest draw calls
export function buildMecha(by = {}, opts = {}) {
  if (remotionParts && REM_CLASSES.has(by.kelas?.key || 'MECHA')) return buildRemMecha(by, opts);
  const root = new THREE.Group();
  const parts = {};
  const anims = [];
  const mats = [];
  const lam = (c) => { const m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); mats.push(m); return m; };
  const basic = (c) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); mats.push(m); return m; };
  const glass = (c, o = 0.45) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false }); mats.push(m); return m; };

  const paintC = new THREE.Color(by.cat?.color ?? '#8d969e');
  const M = {
    paint: lam(paintC),
    paint2: lam(paintC.clone().multiplyScalar(0.6)),
    dark: lam('#262c33'),
    metal: lam('#7f8a94'),
    rubber: lam('#15191d'),
  };
  const glowCache = {};
  const glow = (tier) => (glowCache[tier] ??= basic(TIER[tier].color));
  const rankOf = (it) => (it ? TIER[it.tier].rank : 0);
  const visor = basic(by.pilot ? TIER[by.pilot.tier].color : '#2c5866');
  const cyan = basic('#45e3ff');

  // ---- primitives (unit geometries scaled per mesh) ----
  function B(p, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(BOX, mat);
    m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    p.add(m); return m;
  }
  function C(p, mat, r, len, x, y, z, rx = 0, ry = 0, rz = 0, geo = CYL) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(r * 2, len, r * 2); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    p.add(m); return m;
  }
  function S(p, mat, rx, ry, rz, x, y, z) {
    const m = new THREE.Mesh(SPHERE, mat);
    m.scale.set(rx * 2, ry * 2, rz * 2); m.position.set(x, y, z);
    p.add(m); return m;
  }
  function L(p, mat, a, b, w, d = w) { // box stretched between two points
    const A = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(A);
    const m = new THREE.Mesh(BOX, mat);
    m.position.copy(A).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    m.scale.set(w, dir.length(), d);
    p.add(m); return m;
  }
  // ring of boxes around the y axis
  function ring(p, mat, R, y, n, w, h, z0 = 0) { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; B(p, mat, w, h, (2 * Math.PI * R) / n + 0.02, Math.cos(a) * R, y, z0 + Math.sin(a) * R, 0, -a, 0); } }
  function pivotAt(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
  const group = (key) => { const g = new THREE.Group(); root.add(g); parts[key] = g; return g; };

  const K = by.kelas?.key || 'MECHA';
  const legs = by.rangka, body = by.lambung;
  // A LEGS/BODY part from another class pool (old data) falls back to the class look.
  const LK = legs?.cls === K || !legs?.cls ? legs?.kind : null;
  const BK = body?.cls === K || !body?.cls ? body?.kind : null;

  // Frame anchors every other slot uses.
  const F = { y0: 2.6, bw: 2.2, bh: 1.5, bd: 1.7, front: 0.85, mounts: null, arm: 'mount', lift: 0, dock: null };
  const FRAME = { MECHA: frameMecha, LANDSHIP: frameLandship, HOVERCRAFT: frameHover, AIRCRAFT: frameAir, WARSHIP: frameShip, CARRIER: frameCarrier };
  (FRAME[K] || frameMecha)();
  F.top = F.y0 + F.bh;
  F.back = -F.front;

  // ================================================================ MECHA
  function frameMecha() {
    const kind = LK || 'biped';
    const hip = HIP[kind] ?? 2.5;
    if (legs) {
      const g = group('rangka');
      const r = rankOf(legs), gl = glow(legs.tier);
      if (kind === 'biped') {
        for (const s of [-1, 1]) {
          B(g, M.dark, 0.55, 0.5, 0.55, s * 0.7, 2.45, 0);
          L(g, M.paint, [s * 0.75, 2.4, 0], [s * 0.8, 1.35, 0.15], 0.55, 0.65);
          B(g, M.dark, 0.5, 0.45, 0.55, s * 0.8, 1.3, 0.15);
          L(g, M.paint, [s * 0.8, 1.3, 0.15], [s * 0.82, 0.3, 0], 0.62, 0.72);
          B(g, M.dark, 0.8, 0.26, 1.25, s * 0.82, 0.13, 0.15);
          if (r >= 2) B(g, gl, 0.1, 0.55, 0.05, s * 0.82, 0.85, 0.44);
          if (r >= 4) B(g, M.paint2, 0.3, 0.5, 0.3, s * 0.8, 1.45, 0.45, 0.6, 0, 0);
        }
      } else if (kind === 'digi') {
        for (const s of [-1, 1]) {
          const h = [s * 0.75, 2.6, -0.1], k = [s * 0.85, 1.7, 0.55], a = [s * 0.85, 0.55, -0.35], t = [s * 0.85, 0.14, 0.45];
          B(g, M.dark, 0.55, 0.5, 0.55, ...h);
          L(g, M.paint, h, k, 0.55);
          B(g, M.dark, 0.48, 0.48, 0.48, ...k);
          L(g, M.paint, k, a, 0.42);
          L(g, M.dark, a, t, 0.3);
          B(g, M.dark, 0.7, 0.22, 0.95, s * 0.85, 0.11, 0.2);
          if (r >= 2) L(g, gl, [s * 1.08, 2.4, 0], [s * 1.08, 1.85, 0.5], 0.05);
        }
      } else if (kind === 'quad') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const a = [sx * 0.8, 2.0, sz * 0.6], k = [sx * 1.6, 2.3, sz * 1.15], f = [sx * 1.85, 0.15, sz * 1.35];
          L(g, M.paint, a, k, 0.42);
          B(g, M.dark, 0.46, 0.46, 0.46, ...k);
          L(g, M.paint2, k, f, 0.38);
          B(g, M.dark, 0.6, 0.22, 0.6, ...f);
          if (r >= 2) B(g, gl, 0.08, 0.08, 0.08, k[0], k[1] + 0.28, k[2]);
        }
      } else if (kind === 'spider') {
        const n = r >= 5 ? 8 : 6;
        B(g, M.dark, 1.4, 0.5, 1.2, 0, 1.9, 0);
        for (let i = 0; i < n; i++) {
          const ang = ((i + 0.5) / n) * Math.PI * 2, c = Math.cos(ang), sn = Math.sin(ang);
          const a = [c * 0.7, 2.0, sn * 0.6], k = [c * 2.0, 2.9, sn * 1.8], f = [c * 2.7, 0.1, sn * 2.5];
          L(g, M.paint, a, k, 0.3);
          B(g, M.dark, 0.34, 0.34, 0.34, ...k);
          L(g, M.paint2, k, f, 0.24);
          if (r >= 2) B(g, gl, 0.14, 0.14, 0.14, ...f);
        }
      } else { // mono / pogo
        L(g, M.dark, [0, 2.3, 0], [0, 0.6, 0], 0.35);
        for (let i = 0; i < 5; i++) B(g, M.metal, 0.55, 0.06, 0.55, 0, 0.7 + i * 0.2, 0);
        B(g, M.dark, 0.9, 0.2, 0.9, 0, 0.15, 0);
        anims.push({ type: 'bob', obj: root, amp: 0.1, speed: 5 });
      }
    }
    const bk = BK || 'block';
    const sc = 0.92 + rankOf(body) * 0.04;
    const [bw, bh, bd] = BODY[bk].map((v) => v * sc);
    Object.assign(F, { y0: hip + 0.15, bw, bh, bd, front: bk === 'barrel' ? bh / 2 : bd / 2, arm: 'humanoid' });
    if (body) {
      const g = group('lambung');
      const r = rankOf(body), gl = glow(body.tier);
      const y0 = F.y0, top = y0 + bh, front = F.front;
      B(g, M.dark, 0.9, 0.35, 0.9, 0, hip + 0.05, 0);
      if (bk === 'block' || bk === 'tall') {
        B(g, M.paint, bw, bh, bd, 0, y0 + bh / 2, 0);
        B(g, M.paint2, bw * 0.8, 0.18, bd * 0.9, 0, top + 0.05, 0);
        B(g, M.paint2, bw * 0.5, bh * 0.42, 0.12, 0, y0 + bh * 0.38, front + 0.04);
        if (bk === 'tall') B(g, M.dark, bw * 0.6, 0.3, bd * 0.6, 0, top + 0.2, 0);
      } else if (bk === 'wedge') {
        B(g, M.paint, bw, bh * 0.6, bd, 0, y0 + bh * 0.3, 0);
        B(g, M.paint, bw * 0.92, bh * 0.55, bd * 0.75, 0, y0 + bh * 0.78, -bd * 0.08, -0.32, 0, 0);
        B(g, M.paint2, bw * 0.6, bh * 0.3, 0.5, 0, y0 + bh * 0.3, front + 0.1);
      } else if (bk === 'dome') {
        C(g, M.paint, bw / 2, bh * 0.65, 0, y0 + bh * 0.33, 0);
        C(g, M.paint2, bw / 2, bh * 0.4, 0, y0 + bh * 0.85, 0, 0, 0, 0, DOME);
      } else { // barrel
        C(g, M.paint, bh / 2, bw, 0, y0 + bh / 2, 0, 0, 0, HALF);
        for (const s of [-1, 1]) B(g, M.dark, 0.1, bh * 0.7, bh * 0.7, s * (bw / 2 + 0.04), y0 + bh / 2, 0);
      }
      parts.pilot = B(g, visor, bw * 0.55, 0.22, 0.06, 0, y0 + bh * 0.72, front + 0.03);
      for (const s of [-1, 1]) B(g, M.dark, 0.06, 0.4, 0.6, s * (bw / 2 + 0.02), y0 + bh * 0.45, 0);
      if (r >= 2) B(g, gl, bw * 0.7, 0.07, 0.05, 0, y0 + bh * 0.18, front + 0.04);
      if (r >= 4) for (const s of [-1, 1]) B(g, M.paint2, 0.2, 0.75, 0.8, s * bw * 0.36, top + 0.32, -0.2, 0, 0, s * -0.3);
      if (by.blok) B(g, basic(by.blok.color), 0.38, 0.38, 0.06, bw * 0.28, y0 + bh * 0.45, front + 0.05);
    }
    F.mounts = [['kiri', 1], ['kanan', -1]].map(([key, s]) => ({ key, s, x: s * (bw / 2 + 0.3), y: F.y0 + bh * 0.78, z: 0 }));
  }

  // ================================================================ LANDSHIP
  function frameLandship() {
    const kind = LK || 'crawl2';
    const hip = kind === 'crawl4' ? 1.6 : kind === 'siege' ? 1.5 : 1.35;
    const sc = 0.95 + rankOf(body) * 0.04;
    const bw = 3.0 * sc, bd = 4.2 * sc, bh = (BK === 'casemate' ? 1.2 : 1.5) * sc;
    if (legs) {
      const g = group('rangka');
      const r = rankOf(legs), gl = glow(legs.tier);
      const track = (x, z, len, h, w) => {
        B(g, M.rubber, w, h, len, x, h / 2 + 0.05, z);
        B(g, M.paint2, w + 0.1, 0.22, len + 0.1, x, h + 0.1, z);
        for (let i = 0; i < Math.round(len / 0.55); i++) C(g, M.metal, h * 0.36, w + 0.04, x, h * 0.46, z - len / 2 + 0.35 + i * 0.55, 0, 0, HALF);
        if (r >= 2) B(g, gl, 0.04, 0.08, len * 0.85, x + Math.sign(x) * (w / 2 + 0.02), h * 0.8, z);
      };
      B(g, M.paint2, bw * 0.75, 0.5, bd * 0.85, 0, hip - 0.2, 0);
      if (kind === 'crawl4') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          track(sx * (bw / 2 + 0.15), sz * bd * 0.3, bd * 0.42, 1.2, 0.85);
          L(g, M.dark, [sx * bw * 0.3, hip - 0.1, sz * bd * 0.3], [sx * (bw / 2 + 0.15), 1.1, sz * bd * 0.3], 0.4);
        }
      } else if (kind === 'siege' || kind === 'half') {
        const zs = kind === 'siege' ? [-1.5, -0.5, 0.5, 1.5] : [1.2, 0.4];
        for (const s of [-1, 1]) for (const z of zs) {
          C(g, M.rubber, 0.62, 0.55, s * (bw / 2 + 0.1), 0.62, z * sc, 0, 0, HALF);
          C(g, r >= 2 ? gl : M.metal, 0.28, 0.6, s * (bw / 2 + 0.12), 0.62, z * sc, 0, 0, HALF);
        }
        if (kind === 'half') for (const s of [-1, 1]) track(s * (bw / 2 + 0.1), -bd * 0.22, bd * 0.5, 1.05, 0.75);
      } else {
        for (const s of [-1, 1]) track(s * (bw / 2 + 0.05), 0, bd * 1.02, 1.25, 0.95);
      }
    }
    Object.assign(F, { y0: hip + 0.1, bw, bh, bd, front: bd / 2 });
    if (body) {
      const g = group('lambung');
      const r = rankOf(body), gl = glow(body.tier);
      const y0 = F.y0, top = y0 + bh;
      const bk = BK || 'casemate';
      if (bk === 'fortress') {
        B(g, M.paint, bw, bh, bd, 0, y0 + bh / 2, 0);
        B(g, M.paint2, bw * 0.7, 0.7, bd * 0.55, 0, top + 0.35, -bd * 0.1);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { C(g, M.paint, 0.38, bh + 0.9, sx * bw * 0.44, y0 + (bh + 0.9) / 2, sz * bd * 0.42); C(g, M.dark, 0.42, 0.15, sx * bw * 0.44, top + 0.95, sz * bd * 0.42); }
        Object.assign(F, { bh: bh + 0.7 });
      } else if (bk === 'wedgeh') {
        B(g, M.paint, bw, bh * 0.7, bd, 0, y0 + bh * 0.35, 0);
        B(g, M.paint, bw * 0.95, bh * 0.5, bd * 0.45, 0, y0 + bh * 0.6, bd * 0.32, 0.45, 0, 0);
        B(g, M.paint2, bw * 0.8, bh * 0.4, bd * 0.6, 0, y0 + bh * 0.85, -bd * 0.12);
      } else { // casemate: low, wide, sloped front plate
        B(g, M.paint, bw, bh, bd * 0.8, 0, y0 + bh / 2, -bd * 0.1);
        B(g, M.paint2, bw, bh * 0.9, bd * 0.3, 0, y0 + bh * 0.4, bd * 0.36, -0.6, 0, 0);
        B(g, M.dark, bw * 0.6, 0.25, bd * 0.5, 0, top + 0.12, -bd * 0.15);
      }
      parts.pilot = B(g, visor, bw * 0.4, 0.18, 0.06, 0, y0 + bh * 0.72, bd / 2 + 0.02);
      if (r >= 2) B(g, gl, bw * 0.85, 0.07, 0.05, 0, y0 + bh * 0.2, bd / 2 + 0.03);
      if (r >= 4) for (const s of [-1, 1]) B(g, M.paint2, 0.15, 0.6, bd * 0.7, s * (bw / 2 + 0.08), y0 + bh * 0.6, 0);
      if (by.blok) B(g, basic(by.blok.color), 0.5, 0.5, 0.06, bw * 0.3, y0 + bh * 0.5, bd / 2 + 0.04);
    }
    F.mounts = [['kiri', 1], ['kanan', -1]].map(([key, s]) => ({ key, s, x: s * (bw / 2 + 0.35), y: F.y0 + bh * 0.55, z: bd * 0.18, sponson: true }));
  }

  // ================================================================ HOVERCRAFT
  function frameHover() {
    const kind = LK || 'skirt';
    const lift = kind === 'disc' || kind === 'ring' ? 1.6 : 0.9;
    const sc = 0.95 + rankOf(body) * 0.04;
    const bk = BK || 'saucer';
    const R = (bk === 'pod' ? 1.5 : 2.1) * sc, bh = (bk === 'pod' ? 1.5 : 1.0) * sc;
    if (legs) {
      const g = group('rangka');
      const r = rankOf(legs), gl = glow(legs.tier);
      const lc = r >= 2 ? gl : cyan;
      if (kind === 'disc') {
        C(g, M.dark, R * 0.75, 0.35, 0, lift - 0.1, 0, 0, 0, 0, CYL16);
        C(g, glass(TIER[legs.tier].color, 0.5), R * 0.65, 0.08, 0, lift - 0.3, 0, 0, 0, 0, CYL16);
        const beam = C(g, glass('#45e3ff', 0.12), R * 0.6, lift - 0.3, 0, (lift - 0.3) / 2, 0, 0, 0, 0, CYL16);
        anims.push({ type: 'pulseO', mat: beam.material, base: 0.12, speed: 3 });
      } else if (kind === 'ring') {
        const n = r >= 4 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const piv = pivotAt(g, 0, lift - 0.2 - i * 0.35, 0);
          ring(piv, i ? M.metal : M.dark, R * (0.95 - i * 0.15), 0, 16, 0.22, 0.2);
          ring(piv, lc, R * (0.95 - i * 0.15), -0.12, 16, 0.08, 0.04);
          anims.push({ type: 'spin', obj: piv, axis: 'y', speed: i ? -0.8 : 0.6 });
        }
      } else if (kind === 'fans') {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = sx * R * 0.7, z = sz * R * 0.7;
          ring(g, M.dark, 0.55, lift - 0.15, 10, 0.12, 0.35, 0);
          g.children.slice(-10).forEach((m) => { m.position.x += x; m.position.z += z; });
          const piv = pivotAt(g, x, lift - 0.15, z);
          for (let i = 0; i < 3; i++) B(piv, M.metal, 0.95, 0.04, 0.16, 0, 0, 0, 0, (i * Math.PI) / 3, 0);
          C(g, lc, 0.4, 0.04, x, lift - 0.4, z);
          anims.push({ type: 'spin', obj: piv, axis: 'y', speed: 14 });
        }
      } else { // air-cushion skirt
        C(g, M.rubber, R * 1.02, lift, 0, lift / 2, 0, 0, 0, 0, CYL16);
        ring(g, M.dark, R * 1.03, lift * 0.55, 16, 0.08, 0.1);
        C(g, lc, R * 0.9, 0.05, 0, 0.03, 0, 0, 0, 0, CYL16);
      }
      anims.push({ type: 'bob', obj: root, amp: kind === 'skirt' ? 0.05 : 0.14, speed: 2 });
    }
    Object.assign(F, { y0: lift, bw: R * 1.4, bh, bd: R * 1.4, front: R * 0.85 });
    if (body) {
      const g = group('lambung');
      const r = rankOf(body), gl = glow(body.tier);
      const y0 = F.y0;
      if (bk === 'saucer') {
        C(g, M.paint, R, bh * 0.45, 0, y0 + bh * 0.22, 0, 0, 0, 0, CYL16);
        C(g, M.paint2, R * 1.08, 0.12, 0, y0 + bh * 0.08, 0, 0, 0, 0, CYL16);
        C(g, M.paint, R * 0.65, bh * 0.4, 0, y0 + bh * 0.62, 0, 0, 0, 0, DOME);
        S(g, glass('#45e3ff', 0.55), R * 0.32, bh * 0.35, R * 0.32, 0, y0 + bh * 0.85, 0);
      } else if (bk === 'ringh') {
        ring(g, M.paint, R * 0.85, y0 + bh * 0.3, 14, 0.55, bh * 0.6);
        C(g, M.paint2, R * 0.45, bh, 0, y0 + bh / 2, 0, 0, 0, 0, CYL16);
        for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; L(g, M.dark, [0, y0 + bh * 0.4, 0], [Math.cos(a) * R * 0.8, y0 + bh * 0.3, Math.sin(a) * R * 0.8], 0.2); }
      } else { // pod
        S(g, M.paint, R * 0.75, bh * 0.55, R * 0.95, 0, y0 + bh * 0.5, 0);
        B(g, M.paint2, R * 1.7, 0.18, R * 0.7, 0, y0 + bh * 0.35, -R * 0.1);
      }
      parts.pilot = B(g, visor, R * 0.6, 0.2, 0.06, 0, y0 + bh * 0.55, F.front + 0.02);
      if (r >= 2) ring(g, gl, R * 1.0, y0 + bh * 0.12, 16, 0.06, 0.06);
      if (by.blok) B(g, basic(by.blok.color), 0.4, 0.4, 0.06, R * 0.4, y0 + bh * 0.4, F.front - 0.05);
    }
    F.mounts = [['kiri', 1], ['kanan', -1]].map(([key, s]) => ({ key, s, x: s * (R * 0.95 + 0.2), y: F.y0 + bh * 0.4, z: 0.2 }));
  }

  // ================================================================ AIRCRAFT
  function frameAir() {
    const kind = LK || 'jet';
    const hovering = kind === 'vtol' || kind === 'rotor';
    const alt = hovering ? 2.4 : 1.4;
    const sc = 0.95 + rankOf(body) * 0.04;
    const bk = BK || 'fighter';
    const len = (bk === 'bomber' ? 2.8 : bk === 'gunship' ? 3.6 : 4.6) * sc;
    const fw = (bk === 'gunship' ? 1.5 : bk === 'bomber' ? 1.3 : 1.0) * sc;
    const fh = (bk === 'gunship' ? 1.3 : 0.8) * sc;
    const span = (bk === 'bomber' ? 6.6 : bk === 'gunship' ? 3.4 : 4.4) * sc;
    const y0 = alt;
    Object.assign(F, { y0, bw: fw, bh: fh, bd: len, front: len / 2, span });
    if (legs) {
      const g = group('rangka');
      const r = rankOf(legs), gl = glow(legs.tier);
      const ex = r >= 2 ? gl : basic('#ff8a3a');
      if (!hovering) { // landing gear
        for (const [x, z] of [[0, len * 0.35], [-fw * 0.8, -len * 0.1], [fw * 0.8, -len * 0.1]]) { L(g, M.dark, [x, y0, z], [x, 0.35, z], 0.12); C(g, M.rubber, 0.3, 0.22, x, 0.3, z, 0, 0, HALF); }
      }
      if (kind === 'jet') {
        for (const s of (bk === 'gunship' ? [0] : [-1, 1])) {
          const x = s * fw * 0.45;
          C(g, M.dark, 0.38 * sc, len * 0.35, x, y0 + fh * 0.4, -len * 0.38, HALF);
          C(g, ex, 0.3 * sc, 0.06, x, y0 + fh * 0.4, -len * 0.56, HALF);
          const flame = C(g, glass('#ffb36b', 0.6), 0.22 * sc, 0.9, x, y0 + fh * 0.4, -len * 0.62, -HALF, 0, 0, CONE);
          anims.push({ type: 'flick', obj: flame, speed: 23 });
        }
      } else if (kind === 'prop') {
        for (const s of [-1, 1]) {
          const x = s * span * 0.25;
          C(g, M.dark, 0.3, 1.2, x, y0 + fh * 0.4, len * 0.05, HALF);
          const piv = pivotAt(g, x, y0 + fh * 0.4, len * 0.05 + 0.65);
          for (let i = 0; i < 3; i++) B(piv, M.metal, 0.14, 1.6, 0.05, 0, 0, 0, 0, 0, (i * Math.PI * 2) / 3);
          anims.push({ type: 'spin', obj: piv, axis: 'z', speed: 18 });
        }
      } else if (kind === 'vtol') {
        for (const s of [-1, 1]) {
          const x = s * (span / 2 + 0.2);
          C(g, M.dark, 0.32, 1.0, x, y0 + fh * 0.5, 0);
          const piv = pivotAt(g, x, y0 + fh * 0.5 + 0.55, 0);
          for (let i = 0; i < 3; i++) B(piv, M.metal, 2.4, 0.04, 0.18, 0, 0, 0, 0, (i * Math.PI) / 3, 0);
          C(g, r >= 2 ? gl : cyan, 0.25, 0.04, x, y0 + fh * 0.5 - 0.52, 0);
          anims.push({ type: 'spin', obj: piv, axis: 'y', speed: 16 });
        }
      } else { // rotor: main rotor + tail rotor
        L(g, M.dark, [0, y0 + fh, 0], [0, y0 + fh + 0.55, 0], 0.18);
        const piv = pivotAt(g, 0, y0 + fh + 0.6, 0);
        const n = legs.short === 'TWIN ROTOR' ? 2 : 1;
        for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) B(piv, M.metal, 5.2 * sc, 0.05, 0.22, 0, k * 0.1, n > 1 ? (k ? -1 : 1) * 0.0 : 0, 0, (i * Math.PI) / 4 + k * 0.4, 0);
        anims.push({ type: 'spin', obj: piv, axis: 'y', speed: 15 });
        L(g, M.paint2, [0, y0 + fh * 0.6, -len / 2], [0, y0 + fh * 0.8, -len / 2 - 1.6], 0.25);
        const tp = pivotAt(g, 0.18, y0 + fh * 0.8, -len / 2 - 1.55);
        for (let i = 0; i < 2; i++) B(tp, M.metal, 0.04, 0.9, 0.12, 0, 0, 0, (i * Math.PI) / 2, 0, 0);
        anims.push({ type: 'spin', obj: tp, axis: 'x', speed: 20 });
        if (r >= 2) B(g, gl, 0.1, 0.1, 0.1, 0, y0 + fh + 0.66, 0);
      }
      if (hovering) {
        const wash = C(g, glass('#9ff0ff', 0.12), span * 0.35, 0.05, 0, 0.05, 0, 0, 0, 0, CYL16);
        anims.push({ type: 'pulseO', mat: wash.material, base: 0.12, speed: 4 });
        anims.push({ type: 'bob', obj: root, amp: 0.12, speed: 1.8 });
      }
    }
    if (body) {
      const g = group('lambung');
      const r = rankOf(body), gl = glow(body.tier);
      const yc = y0 + fh / 2;
      if (bk === 'bomber') { // flying wing
        for (const s of [-1, 1]) B(g, M.paint, span / 2, 0.28, len * 0.7, (s * span) / 4, yc, -len * 0.05, 0, s * 0.55, 0);
        B(g, M.paint, fw * 1.5, fh, len, 0, yc, 0);
        B(g, M.paint2, fw * 1.2, 0.3, len * 0.4, 0, yc + fh * 0.55, len * 0.1);
      } else {
        B(g, M.paint, fw, fh, len * 0.8, 0, yc, -len * 0.05);
        C(g, M.paint, fw * 0.5, len * 0.28, 0, yc, len * 0.45, HALF, 0, 0, bk === 'gunship' ? DOME : CONE);
        const wl = bk === 'gunship' ? 0.9 : 1.4;
        for (const s of [-1, 1]) {
          B(g, M.paint2, span / 2, 0.16, wl, (s * span) / 4, yc - fh * 0.1, -len * 0.08, 0, s * (bk === 'fighter' ? 0.35 : 0), 0);
          B(g, M.paint2, 0.12, 0.8, 0.7, s * fw * 0.35, yc + fh * 0.6, -len * 0.4, 0, 0, s * 0.3);
        }
        if (bk === 'gunship') B(g, M.dark, fw * 1.02, fh * 0.5, 0.9, 0, yc, -len * 0.05);
      }
      S(g, glass(by.pilot ? TIER[by.pilot.tier].color : '#45e3ff', 0.7), fw * 0.32, fh * 0.32, len * 0.12, 0, yc + fh * 0.5, len * 0.22);
      parts.pilot = B(g, visor, fw * 0.3, 0.05, 0.05, 0, yc + fh * 0.62, len * 0.3);
      if (r >= 2) for (const s of [-1, 1]) B(g, gl, 0.12, 0.06, 0.12, (s * span) / 2, yc - fh * 0.1, -len * 0.08);
      if (by.blok) B(g, basic(by.blok.color), 0.06, 0.4, 0.4, fw / 2 + 0.03, yc, -len * 0.25);
    }
    F.mounts = [['kiri', 1], ['kanan', -1]].map(([key, s]) => ({ key, s, x: s * span * 0.28, y: y0 + fh * 0.1 - 0.35, z: len * 0.02, pylon: true }));
  }

  // ================================================================ WARSHIP
  function frameShip() {
    const kind = LK || 'screw';
    const sc = 0.95 + rankOf(body) * 0.04;
    const bk = BK || 'destroyer';
    const len = (bk === 'dread' ? 6.0 : 5.4) * sc, bw = (bk === 'dread' ? 2.6 : 1.8) * sc, bh = (bk === 'dread' ? 1.5 : 1.2) * sc;
    const water = 0.7, y0 = kind === 'foil' ? water + 0.9 : water - 0.35;
    dock(len + 1.6, (bk === 'cata' ? bw * 2 : bw) + 1.6, water);
    Object.assign(F, { y0, bw: bk === 'cata' ? bw * 1.9 : bw, bh, bd: len, front: len / 2 });
    if (legs) {
      const g = group('rangka');
      const r = rankOf(legs), gl = glow(legs.tier);
      if (kind === 'foil') {
        for (const z of [len * 0.3, -len * 0.3]) { for (const s of [-1, 1]) L(g, M.dark, [s * bw * 0.4, y0, z], [s * bw * 0.6, water - 0.25, z], 0.14); B(g, M.metal, bw * 1.4, 0.08, 0.5, 0, water - 0.25, z); }
      }
      const hulls = bk === 'cata' ? [-bw * 0.6, bw * 0.6] : [0];
      for (const hx of hulls) {
        if (kind === 'wjet') for (const s of [-1, 1]) { C(g, M.dark, 0.22, 0.6, hx + s * 0.35, water - 0.05, -len / 2 - 0.1, HALF); const j = C(g, glass('#c8f4ff', 0.6), 0.16, 1.2, hx + s * 0.35, water, -len / 2 - 0.8, -HALF, 0, 0, CONE); anims.push({ type: 'flick', obj: j, speed: 17 }); }
        else for (const s of (legs.short === 'FUSION SCR' ? [-1, -0.35, 0.35, 1] : [-1, 1])) {
          const x = hx + s * bw * 0.22;
          L(g, M.dark, [x, y0, -len * 0.4], [x, kind === 'foil' ? water - 0.3 : y0 - 0.25, -len * 0.48], 0.08);
          const piv = pivotAt(g, x, kind === 'foil' ? water - 0.3 : y0 - 0.25, -len * 0.5);
          for (let i = 0; i < 3; i++) B(piv, r >= 2 ? gl : M.metal, 0.12, 0.55, 0.04, 0, 0, 0, 0, 0, (i * Math.PI * 2) / 3);
          anims.push({ type: 'spin', obj: piv, axis: 'z', speed: 12 });
        }
      }
      const wake = B(g, glass('#ffffff', 0.25), bw * 1.2, 0.02, 1.6, 0, water + 0.02, -len / 2 - 0.9);
      anims.push({ type: 'pulseO', mat: wake.material, base: 0.25, speed: 5 });
    }
    if (body) {
      const g = group('lambung');
      const r = rankOf(body), gl = glow(body.tier);
      const hull = (x, w) => {
        B(g, M.paint, w, bh, len * 0.78, x, y0 + bh / 2, -len * 0.08);
        B(g, M.paint, w * 0.72, bh, len * 0.26, x, y0 + bh / 2, len * 0.38, 0, Math.PI / 4, 0).scale.set(w * 0.72, bh, w * 0.72);
        B(g, M.dark, w * 1.02, 0.1, len * 0.8, x, y0 + bh * 0.25, -len * 0.08);
      };
      if (bk === 'cata') { for (const s of [-1, 1]) hull(s * bw * 0.6, bw * 0.55); B(g, M.paint2, bw * 1.8, 0.3, len * 0.6, 0, y0 + bh * 1.05, -len * 0.05); }
      else hull(0, bw);
      const top = y0 + bh;
      B(g, M.paint2, bw * 0.55, bh * 0.9, len * 0.22, 0, top + bh * 0.45, -len * 0.12); // bridge
      B(g, M.paint2, bw * 0.4, bh * 0.5, len * 0.12, 0, top + bh * 1.1, -len * 0.14);
      L(g, M.metal, [0, top + bh * 1.3, -len * 0.16], [0, top + bh * 2.4, -len * 0.16], 0.08);
      parts.pilot = B(g, visor, bw * 0.45, 0.14, 0.05, 0, top + bh * 0.7, -len * 0.01);
      if (bk === 'dread') for (const s of [-1, 1]) B(g, M.paint2, 0.2, bh * 0.5, len * 0.5, s * bw * 0.52, y0 + bh * 0.8, -len * 0.05);
      if (r >= 2) B(g, gl, bw * 0.05, 0.06, len * 0.6, bw * 0.51, y0 + bh * 0.6, -len * 0.08);
      if (by.blok) B(g, basic(by.blok.color), 0.06, 0.4, 0.6, bw * 0.28 + 0.03, top + bh * 0.45, -len * 0.12);
      F.bh = bh * 1.2;
    }
    F.mounts = [['kiri', 1], ['kanan', -1]].map(([key, s]) => ({ key, s, x: s * (F.bw / 2 + 0.15), y: y0 + bh * 0.9, z: -len * 0.25, sponson: true }));
  }

  // ================================================================ CARRIER
  function frameCarrier() {
    const kind = LK || 'navalc';
    const sc = 0.95 + rankOf(body) * 0.04;
    const bk = BK || 'deck';
    const len = (bk === 'mother' ? 4.6 : 6.2) * sc, bw = (bk === 'mother' ? 4.6 : bk === 'hive' ? 3.0 : 2.8) * sc, bh = (bk === 'hive' ? 1.9 : 1.2) * sc;
    let y0 = 1.3;
    if (legs) {
      const g = group('rangka');
      const r = rankOf(legs), gl = glow(legs.tier);
      if (kind === 'navalc') {
        const water = 0.7; y0 = water + 0.1;
        dock(len + 1.6, bw + 1.6, water);
        B(g, M.paint2, bw * 0.9, 0.9, len * 0.9, 0, water - 0.1, 0);
        for (const s of [-1, 1]) { const piv = pivotAt(g, s * bw * 0.25, water - 0.55, -len * 0.47); for (let i = 0; i < 3; i++) B(piv, r >= 2 ? gl : M.metal, 0.14, 0.7, 0.04, 0, 0, 0, 0, 0, (i * Math.PI * 2) / 3); anims.push({ type: 'spin', obj: piv, axis: 'z', speed: 10 }); }
      } else if (kind === 'crawlc') {
        y0 = 1.6;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          B(g, M.rubber, 0.9, 1.2, len * 0.36, sx * bw * 0.42, 0.65, sz * len * 0.3);
          B(g, M.paint2, 1.0, 0.2, len * 0.38, sx * bw * 0.42, 1.3, sz * len * 0.3);
          if (r >= 2) B(g, gl, 0.04, 0.08, len * 0.3, sx * (bw * 0.42 + 0.5), 1.0, sz * len * 0.3);
        }
        B(g, M.dark, bw * 0.6, 0.4, len * 0.7, 0, 1.4, 0);
      } else { // hover / air: lift fans under the deck
        y0 = kind === 'airc' ? 2.6 : 1.4;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const x = sx * bw * 0.3, z = sz * len * 0.3;
          C(g, M.dark, 0.6, 0.4, x, y0 - 0.2, z, 0, 0, 0, CYL16);
          const piv = pivotAt(g, x, y0 - 0.45, z);
          for (let i = 0; i < 3; i++) B(piv, M.metal, 1.05, 0.04, 0.16, 0, 0, 0, 0, (i * Math.PI) / 3, 0);
          anims.push({ type: 'spin', obj: piv, axis: 'y', speed: 12 });
          C(g, r >= 2 ? gl : cyan, 0.45, 0.04, x, y0 - 0.5, z);
        }
        const wash = C(g, glass(kind === 'airc' ? '#9ff0ff' : '#45e3ff', 0.1), bw * 0.6, 0.05, 0, 0.05, 0, 0, 0, 0, CYL16);
        anims.push({ type: 'pulseO', mat: wash.material, base: 0.1, speed: 3 });
        anims.push({ type: 'bob', obj: root, amp: kind === 'airc' ? 0.15 : 0.08, speed: 1.5 });
      }
    }
    Object.assign(F, { y0, bw, bh, bd: len, front: len / 2 });
    if (body) {
      const g = group('lambung');
      const r = rankOf(body), gl = glow(body.tier);
      const top = y0 + bh;
      if (bk === 'mother') {
        C(g, M.paint, bw / 2, bh, 0, y0 + bh / 2, 0, 0, 0, 0, CYL16);
        C(g, M.paint2, bw * 0.3, bh * 0.8, 0, top + bh * 0.4, 0, 0, 0, 0, DOME);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; B(g, basic('#ffd34a'), 0.7, 0.4, 0.06, Math.cos(a) * bw * 0.5, y0 + bh * 0.5, Math.sin(a) * bw * 0.5, 0, -a + HALF, 0); }
      } else {
        B(g, M.paint, bw, bh, len, 0, y0 + bh / 2, 0);
        B(g, M.dark, bw * 1.05, 0.12, len * 1.02, 0, top, 0); // flight deck
        for (let i = 0; i < 6; i++) B(g, basic('#e6edf2'), 0.12, 0.02, 0.45, 0, top + 0.07, -len * 0.4 + i * len * 0.15);
        if (bk === 'hive') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B(g, basic('#ffd34a'), 0.06, bh * 0.5, 0.8, s * (bw / 2 + 0.02), y0 + bh * 0.45, -len * 0.3 + i * len * 0.3);
        else B(g, basic('#ffd34a'), bw * 0.5, bh * 0.55, 0.06, 0, y0 + bh * 0.45, len / 2 + 0.02); // bow launch bay
        // island tower
        B(g, M.paint2, bw * 0.22, bh * 1.2, len * 0.22, bw * 0.36, top + bh * 0.6, -len * 0.1);
        L(g, M.metal, [bw * 0.36, top + bh * 1.2, -len * 0.1], [bw * 0.36, top + bh * 2, -len * 0.1], 0.07);
      }
      // parked drones show the hangar actually works
      const dk = basic('#45e3ff');
      for (let i = 0; i < (bk === 'mother' ? 3 : 2); i++) {
        const piv = pivotAt(g, bk === 'mother' ? Math.cos(i * 2.1) * bw * 0.25 : -bw * 0.18, top + (bk === 'mother' ? bh * 0.2 : 0.2), bk === 'mother' ? Math.sin(i * 2.1) * bw * 0.25 : len * 0.2 - i * len * 0.3);
        B(piv, M.paint2, 0.45, 0.16, 0.45, 0, 0, 0);
        B(piv, M.dark, 0.8, 0.03, 0.08, 0, 0.1, 0); B(piv, M.dark, 0.08, 0.03, 0.8, 0, 0.1, 0);
        B(piv, dk, 0.1, 0.06, 0.05, 0, 0, 0.24);
      }
      parts.pilot = B(g, visor, bw * 0.18, 0.14, 0.05, bw * 0.36, top + bh * 0.9, -len * 0.1 + len * 0.11 + 0.01);
      if (r >= 2) B(g, gl, bw * 1.0, 0.06, 0.05, 0, y0 + bh * 0.2, len / 2 + 0.02);
      if (by.blok) B(g, basic(by.blok.color), 0.06, 0.5, 0.5, bw / 2 + 0.03, y0 + bh * 0.5, len * 0.25);
    }
    F.mounts = [['kiri', 1], ['kanan', -1]].map(([key, s]) => ({ key, s, x: s * (bw / 2 + 0.3), y: y0 + bh * 0.6, z: len * 0.3, sponson: true }));
  }

  // dry-dock pool for ships (water surface at `level`)
  function dock(len, wide, level) {
    if (F.dock) return;
    const g = new THREE.Group();
    B(g, glass('#1f6a8a', 0.45), wide, level, len, 0, level / 2, 0);
    B(g, glass('#9ff0ff', 0.25), wide, 0.02, len, 0, level + 0.01, 0);
    for (const s of [-1, 1]) { B(g, M.dark, 0.25, level + 0.2, len + 0.5, s * (wide / 2 + 0.12), (level + 0.2) / 2, 0); B(g, M.dark, wide + 0.5, level + 0.2, 0.25, 0, (level + 0.2) / 2, s * (len / 2 + 0.12)); }
    F.dock = g;
    root.add(g);
  }

  const { y0, bw, bh, bd, top, front, back } = F;
  const hasBody = !!body;

  // ---- core (reactor) on the back ----
  if (by.reaktor && hasBody) {
    const g = group('reaktor');
    const it = by.reaktor, r = rankOf(it);
    const core = basic(TIER[it.tier].color);
    const cr = 0.3 + r * 0.04;
    if (K === 'WARSHIP' || (K === 'CARRIER' && BK !== 'mother')) { // funnel / stack
      const x = K === 'CARRIER' ? bw * 0.36 : 0, z = K === 'CARRIER' ? -bd * 0.22 : -bd * 0.3;
      C(g, M.dark, cr + 0.18, bh * 1.2, x, top + bh * 0.5, z);
      C(g, core, cr, 0.1, x, top + bh * 1.12, z);
    } else {
      C(g, M.dark, cr + 0.15, 0.7, 0, y0 + bh * 0.45, back - 0.3, HALF);
      C(g, core, cr, 0.78, 0, y0 + bh * 0.45, back - 0.34, HALF);
      if (r >= 3) for (const d of [-0.2, 0.2]) C(g, M.metal, cr + 0.2, 0.06, 0, y0 + bh * 0.45, back - 0.34 + d, HALF);
    }
    B(g, core, 0.26, 0.26, 0.05, -bw * 0.28, y0 + bh * 0.45, front + 0.05);
    anims.push({ type: 'pulse', mat: core, base: core.color.clone(), speed: 2 + r });
  }

  // ---- turret on top (main turret on the fore deck for ships) ----
  if (by.turret && hasBody) {
    const g = group('turret');
    const it = by.turret, r = rankOf(it), gl = glow(it.tier);
    const z = K === 'WARSHIP' ? bd * 0.2 : K === 'CARRIER' ? -bd * 0.32 : K === 'AIRCRAFT' ? -bd * 0.15 : -bd * 0.1;
    const x = K === 'CARRIER' ? -bw * 0.2 : 0;
    const ty = K === 'WARSHIP' ? y0 + F.bh / 1.2 : top;
    turretGeo(g, it.kind, x, ty, z, r, gl);
  }

  // ---- weapons on the hardpoints ----
  for (const mt of F.mounts) {
    const it = by[mt.key];
    if (!it || !hasBody) continue;
    const g = group(mt.key);
    const r = rankOf(it), gl = glow(it.tier);
    const { s, x } = mt;
    // a weapon the class can't carry (old builds, rare tiers) is drawn in a form that fits it:
    // melee becomes a ram spike, a slab shield becomes an energy-shield projector
    const kind = armFits(K, it.kind) ? it.kind : isMeleeKind(it.kind) ? 'ram' : 'eshield';
    let wx, wy, wz;
    if (F.arm === 'humanoid') {
      const sy = mt.y;
      B(g, M.paint, 0.85, 0.65, 0.95, x, sy, 0);
      B(g, M.paint2, 0.9, 0.15, 1.0, x, sy + 0.36, 0);
      L(g, M.dark, [x, sy - 0.2, 0], [x + s * 0.1, sy - 1.0, 0.1], 0.38);
      B(g, M.dark, 0.45, 0.4, 0.45, x + s * 0.1, sy - 1.05, 0.1);
      wx = x + s * 0.12; wy = sy - 1.25; wz = 0.35;
    } else if (mt.pylon) { // under-wing hardpoint
      L(g, M.dark, [x, mt.y + 0.35, mt.z], [x, mt.y, mt.z], 0.12, 0.5);
      wx = x; wy = mt.y - 0.15; wz = mt.z;
    } else { // sponson / boom mount on the hull side
      B(g, M.paint2, 0.7, 0.6, 0.9, x, mt.y, mt.z);
      C(g, M.dark, 0.32, 0.4, x, mt.y + 0.35, mt.z);
      const melee = ['scythe', 'trident', 'lance', 'pile', 'hammer', 'axe', 'chainsaw', 'blade', 'drill', 'claw', 'junk'].includes(kind);
      if (melee) { // hydraulic boom carries melee weapons forward of the hull
        L(g, M.dark, [x, mt.y, mt.z], [x + s * 0.2, mt.y - 0.1, mt.z + 1.0], 0.28);
        L(g, M.metal, [x + s * 0.05, mt.y + 0.1, mt.z + 0.1], [x + s * 0.2, mt.y, mt.z + 0.9], 0.1);
        wx = x + s * 0.2; wy = mt.y - 0.1; wz = mt.z + 1.0;
      } else { wx = x; wy = mt.y; wz = mt.z + 0.35; }
    }
    weaponGeo(g, kind, wx, wy, wz, s, r, gl);
    if (r >= 4) B(g, gl, 0.5, 0.06, 0.05, x, mt.y - 0.1, (mt.z || 0) + 0.5);
  }

  // ---- module ----
  if (by.modul && hasBody) {
    const g = group('modul');
    const it = by.modul, r = rankOf(it), gl = glow(it.tier);
    const k = it.kind;
    if (k === 'drone') {
      const pivot = pivotAt(g, 0, top + 1.1, 0);
      const d = pivotAt(pivot, Math.max(2.1, bw * 0.7), 0, 0);
      B(d, M.paint2, 0.5, 0.25, 0.5, 0, 0, 0);
      B(d, M.dark, 0.8, 0.04, 0.12, 0, 0.16, 0);
      B(d, M.dark, 0.12, 0.04, 0.8, 0, 0.16, 0);
      B(d, gl, 0.14, 0.1, 0.05, 0, 0, 0.26);
      anims.push({ type: 'spin', obj: pivot, axis: 'y', speed: 0.9 });
    } else if (k === 'pack') {
      for (const s of [-1, 1]) {
        B(g, M.paint2, 0.4, 0.8, 0.6, s * (bw * 0.5 - 0.15), y0 + bh * 0.55, back - 0.3);
        B(g, gl, 0.12, 0.12, 0.05, s * (bw * 0.5 - 0.15), y0 + bh * 0.55 + 0.25, back - 0.61);
        if (r >= 3) C(g, M.dark, 0.15, 0.3, s * (bw * 0.5 - 0.15), y0 + bh * 0.55 - 0.55, back - 0.3, 0, 0, 0, CONE);
      }
    } else if (k === 'plate') {
      B(g, M.paint2, bw * 0.9, 0.5, 0.12, 0, y0 + bh * 0.2, front + 0.1);
      for (const s of [-1, 0, 1]) B(g, r >= 2 ? gl : M.metal, 0.08, 0.08, 0.04, s * bw * 0.32, y0 + bh * 0.2, front + 0.17);
    } else { // antenna
      L(g, M.metal, [bw * 0.35, top, back + 0.25], [bw * 0.45, top + 2.0, back + 0.1], 0.06);
      const tip = B(g, basic(TIER[it.tier].color), 0.16, 0.16, 0.16, bw * 0.45, top + 2.05, back + 0.1);
      anims.push({ type: 'blink', obj: tip, speed: 1.5 });
    }
  }

  // ---- weapon geometry (points along +z) ----
  function weaponGeo(g, k, wx, wy, wz, s, r, gl) {
    const hot = r >= 3 ? gl : M.metal;
    const spin = (x, y, z, axis, speed) => { const p = pivotAt(g, x, y, z); anims.push({ type: 'spin', obj: p, axis, speed }); return p; };
    switch (k) {
      case 'ram': // forward ram spike with glowing edges
        B(g, M.paint, 0.45, 0.4, 0.7, wx, wy, wz);
        C(g, M.metal, 0.22, 1.6, wx, wy, wz + 1.15, HALF, 0, 0, CONE);
        for (const d of [-1, 1]) B(g, r >= 2 ? gl : M.dark, 0.04, 0.05, 1.3, wx + d * 0.13, wy, wz + 0.95, 0, d * 0.12, 0);
        break;
      case 'scythe':
        C(g, M.dark, 0.07, 2.4, wx, wy + 0.4, wz + 0.2, 0.25);
        L(g, hot, [wx, wy + 1.55, wz + 0.5], [wx + s * 0.1, wy + 1.2, wz + 1.6], 0.07, 0.35);
        L(g, hot, [wx + s * 0.1, wy + 1.2, wz + 1.6], [wx + s * 0.1, wy + 0.6, wz + 2.0], 0.06, 0.25);
        break;
      case 'trident':
        C(g, M.dark, 0.07, 2.6, wx, wy, wz + 1.0, HALF);
        B(g, M.metal, 0.6, 0.1, 0.12, wx, wy, wz + 2.25);
        for (const d of [-0.25, 0, 0.25]) C(g, hot, 0.06, 0.6, wx + d, wy, wz + 2.6, HALF, 0, 0, d ? CYL : CONE);
        break;
      case 'lance':
        B(g, M.paint, 0.5, 0.5, 0.6, wx, wy, wz);
        C(g, hot, 0.32, 2.6, wx, wy, wz + 1.6, HALF, 0, 0, CONE);
        if (r >= 2) C(g, glass('#45e3ff', 0.3), 0.38, 2.4, wx, wy, wz + 1.6, HALF, 0, 0, CONE);
        break;
      case 'pile':
        B(g, M.paint, 0.6, 0.6, 1.2, wx, wy, wz + 0.2);
        B(g, M.dark, 0.66, 0.2, 1.0, wx, wy + 0.3, wz + 0.2);
        C(g, M.metal, 0.17, 1.2, wx, wy, wz + 1.2, HALF, 0, 0, CONE);
        break;
      case 'hammer':
        C(g, M.dark, 0.07, 1.2, wx, wy, wz + 0.6, HALF);
        B(g, M.paint, 0.7, 0.6, 0.6, wx, wy, wz + 1.3);
        if (r >= 2) B(g, gl, 0.72, 0.08, 0.62, wx, wy, wz + 1.3);
        break;
      case 'axe':
        C(g, M.dark, 0.07, 1.6, wx, wy, wz + 0.8, HALF);
        B(g, hot, 0.08, 0.9, 0.55, wx + s * 0.05, wy - 0.25, wz + 1.45);
        B(g, M.metal, 0.1, 0.3, 0.3, wx, wy + 0.2, wz + 1.4);
        break;
      case 'chainsaw': {
        B(g, M.paint, 0.45, 0.5, 0.7, wx, wy, wz);
        B(g, M.metal, 0.1, 0.4, 1.7, wx, wy, wz + 1.1);
        for (let i = 0; i < 8; i++) B(g, M.dark, 0.13, 0.08, 0.08, wx, wy + 0.24, wz + 0.3 + i * 0.22);
        break;
      }
      case 'blade':
        B(g, M.paint, 0.42, 0.45, 0.8, wx, wy, wz);
        B(g, r >= 2 ? gl : M.metal, 0.08, 0.28, 2.2, wx, wy - 0.05, wz + 1.4);
        break;
      case 'drill': {
        B(g, M.paint, 0.5, 0.5, 0.6, wx, wy, wz);
        const p = spin(wx, wy, wz + 0.9, 'z', 6);
        C(p, M.metal, 0.3, 1.2, 0, 0, 0, HALF, 0, 0, CONE);
        break;
      }
      case 'claw':
        B(g, M.paint, 0.5, 0.5, 0.8, wx, wy, wz);
        for (const a of [-1, 0, 1]) L(g, M.metal, [wx, wy, wz + 0.35], [wx + a * 0.25, wy + (a ? -0.2 : 0.25), wz + 1.1], 0.12);
        L(g, M.dark, [wx, wy, wz], [wx, wy, wz - 0.6], 0.05);
        break;
      case 'shield':
        B(g, M.dark, 0.4, 0.45, 0.8, wx, wy, wz);
        B(g, M.paint, 0.14, 1.9, 1.4, wx + s * 0.3, wy - 0.1, wz + 0.15);
        for (const d of [-1, 1]) B(g, M.paint2, 0.16, 0.15, 1.45, wx + s * 0.3, wy - 0.1 + d * 0.92, wz + 0.15);
        if (r >= 2) B(g, gl, 0.05, 0.5, 0.5, wx + s * 0.39, wy - 0.1, wz + 0.15);
        break;
      case 'eshield': {
        B(g, M.dark, 0.5, 0.5, 0.6, wx, wy, wz);
        const e = C(g, glass('#45e3ff', 0.35), 0.95, 0.05, wx + s * 0.35, wy, wz + 0.4, 0, 0, HALF, CYL16);
        anims.push({ type: 'pulseO', mat: e.material, base: 0.35, speed: 3 });
        ring(pivotAt(g, wx + s * 0.38, wy, wz + 0.4), r >= 2 ? gl : cyan, 0.95, 0, 12, 0.05, 0.05);
        g.children[g.children.length - 1].rotation.z = HALF;
        break;
      }
      case 'gatling': {
        B(g, M.paint, 0.5, 0.5, 0.8, wx, wy, wz);
        const p = spin(wx, wy, wz + 1.0, 'z', 9);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; C(p, M.metal, 0.05, 1.4, Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0, HALF); }
        break;
      }
      case 'cannon':
        B(g, M.paint, 0.55, 0.55, 1.0, wx, wy, wz);
        C(g, M.metal, 0.2, 1.7, wx, wy, wz + 1.2, HALF);
        C(g, M.dark, 0.27, 0.3, wx, wy, wz + 2.05, HALF);
        break;
      case 'shotgun':
        B(g, M.paint, 0.5, 0.45, 0.9, wx, wy, wz);
        for (const d of [-0.12, 0.12]) C(g, M.metal, 0.1, 1.0, wx + d, wy + 0.05, wz + 0.9, HALF);
        break;
      case 'rail':
        B(g, M.paint, 0.5, 0.45, 0.9, wx, wy, wz);
        for (const d of [-0.15, 0.15]) B(g, M.metal, 0.08, 0.12, 2.6, wx + d, wy, wz + 1.5);
        B(g, r >= 2 ? gl : cyan, 0.06, 0.04, 2.4, wx, wy, wz + 1.5);
        break;
      case 'sniper':
        B(g, M.paint, 0.35, 0.4, 1.1, wx, wy, wz);
        C(g, M.metal, 0.06, 2.6, wx, wy + 0.05, wz + 1.9, HALF);
        C(g, M.dark, 0.1, 0.5, wx, wy + 0.32, wz + 0.2, HALF);
        break;
      case 'grenade':
        B(g, M.paint, 0.5, 0.5, 0.7, wx, wy, wz);
        C(g, M.dark, 0.3, 0.5, wx, wy - 0.15, wz + 0.1, 0, 0, HALF);
        C(g, M.metal, 0.17, 0.8, wx, wy + 0.1, wz + 0.7, HALF);
        break;
      case 'rocket':
        B(g, M.paint, 0.7, 0.75, 0.9, wx, wy, wz + 0.1);
        for (const a of [-1, 1]) for (const b2 of [-1, 1]) B(g, r >= 2 ? gl : M.dark, 0.2, 0.2, 0.05, wx + a * 0.17, wy + b2 * 0.17, wz + 0.57);
        break;
      case 'missile':
        B(g, M.paint, 0.8, 0.5, 1.0, wx, wy, wz);
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) C(g, j ? M.metal : (r >= 2 ? gl : M.dark), 0.08, 0.5, wx - 0.25 + i * 0.25, wy + 0.32, wz + (j ? 0.7 : 0.25), HALF, 0, 0, j ? CONE : CYL);
        break;
      case 'flamer':
        B(g, M.paint, 0.45, 0.45, 0.9, wx, wy, wz + 0.1);
        C(g, M.dark, 0.2, 0.7, wx + s * 0.32, wy, wz - 0.1, HALF);
        B(g, basic('#ff7a1a'), 0.2, 0.2, 0.12, wx, wy, wz + 0.62);
        break;
      case 'beam': {
        B(g, M.paint, 0.7, 0.7, 1.2, wx, wy, wz + 0.2);
        for (let i = 0; i < 3; i++) C(g, M.dark, 0.42, 0.1, wx, wy, wz + 0.9 + i * 0.25, HALF);
        const lens = C(g, r >= 2 ? gl : basic('#ff4df0'), 0.3, 0.08, wx, wy, wz + 1.65, HALF);
        anims.push({ type: 'pulse', mat: lens.material, base: lens.material.color.clone(), speed: 4 });
        break;
      }
      case 'pulse':
        B(g, M.paint, 0.4, 0.4, 1.0, wx, wy, wz);
        B(g, M.metal, 0.16, 0.16, 1.0, wx, wy, wz + 0.9);
        B(g, r >= 2 ? gl : cyan, 0.1, 0.1, 0.06, wx, wy, wz + 1.42);
        break;
      case 'plasma': {
        B(g, M.paint, 0.6, 0.6, 0.8, wx, wy, wz);
        for (const a of [0, 1, 2, 3]) L(g, M.dark, [wx, wy, wz + 0.4], [wx + Math.cos(a * HALF) * 0.35, wy + Math.sin(a * HALF) * 0.35, wz + 1.2], 0.07);
        const orb = S(g, basic('#45e3ff'), 0.22, 0.22, 0.22, wx, wy, wz + 1.0);
        anims.push({ type: 'pulse', mat: orb.material, base: orb.material.color.clone(), speed: 6 });
        break;
      }
      case 'arc':
        B(g, M.paint, 0.45, 0.45, 0.7, wx, wy, wz);
        for (let i = 0; i < 4; i++) C(g, i % 2 ? M.dark : M.metal, 0.2, 0.12, wx, wy, wz + 0.5 + i * 0.14, HALF);
        for (const d of [-1, 1]) L(g, hot, [wx + d * 0.15, wy, wz + 1.0], [wx + d * 0.28, wy, wz + 1.35], 0.05);
        break;
      default: // junk
        L(g, M.metal, [wx, wy, wz], [wx, wy + 0.2, wz + 1.3], 0.07);
        B(g, M.paint2, 0.35, 0.35, 0.35, wx, wy + 0.2, wz + 1.35);
    }
  }

  function turretGeo(g, k, x, top, z, r, gl) {
    C(g, M.dark, 0.45, 0.3, x, top + 0.15, z);
    if (k === 'cannon') {
      B(g, M.paint, 1.0, 0.6, 1.2, x, top + 0.55, z);
      C(g, M.metal, 0.13, 2.0, x, top + 0.6, z + 1.4, HALF);
      B(g, M.dark, 0.34, 0.34, 0.3, x, top + 0.6, z + 2.4);
    } else if (k === 'rail') {
      B(g, M.paint, 0.9, 0.45, 1.4, x, top + 0.5, z);
      for (const s of [-1, 1]) B(g, M.metal, 0.12, 0.14, 2.8, x + s * 0.22, top + 0.6, z + 1.1);
      B(g, gl, 0.1, 0.05, 2.6, x, top + 0.6, z + 1.1);
    } else if (k === 'missile') {
      B(g, M.paint, 1.4, 0.85, 1.0, x, top + 0.65, z);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B(g, r >= 2 ? gl : M.dark, 0.28, 0.22, 0.05, x - 0.42 + i * 0.42, top + 0.5 + j * 0.32, z + 0.52);
    } else if (k === 'mg') {
      B(g, M.paint, 0.7, 0.45, 0.8, x, top + 0.5, z);
      for (const s of [-1, 1]) C(g, M.metal, 0.06, 1.3, x + s * 0.12, top + 0.52, z + 0.95, HALF);
    } else if (k === 'mortar') {
      C(g, M.paint, 0.3, 1.3, x, top + 0.9, z - 0.1, 0.4);
      B(g, M.dark, 0.8, 0.3, 0.8, x, top + 0.4, z);
    } else if (k === 'dish') {
      C(g, M.dark, 0.08, 1.1, x, top + 0.7, z);
      const pivot = pivotAt(g, x, top + 1.3, z);
      C(pivot, M.paint, 0.7, 0.12, 0, 0, 0.1, HALF - 0.5);
      B(pivot, r >= 2 ? gl : M.metal, 0.1, 0.1, 0.5, 0, 0.1, 0.35);
      anims.push({ type: 'spin', obj: pivot, axis: 'y', speed: 1.2 });
    } else { // junk
      C(g, M.metal, 0.05, 1.6, x, top + 0.9, z, 0, 0, 0.25);
      C(g, M.paint2, 0.8, 0.35, x - 0.2, top + 1.7, z, 0, 0, 0.25, CONE);
    }
    if (r >= 3) B(g, gl, 0.3, 0.3, 0.3, x + 0.55, top + 0.6, z - 0.3);
  }

  // ---- accessories (v0.8): aks1 on the roof, aks2 on the back, aks3 on both flanks ----
  if (hasBody) {
    const sideX = bw / 2 + 0.06, midY = y0 + bh * 0.5;
    const flag = (g, x, y, z, col, h = 1.6) => {
      C(g, M.metal, 0.04, h, x, y + h / 2, z);
      const cloth = pivotAt(g, x, y + h - 0.3, z);
      B(cloth, basic(col), 0.04, 0.5, 0.8, 0, 0, -0.42);
      anims.push({ type: 'wave', obj: cloth, speed: 5 });
    };
    if (by.aks1) {
      const it = by.aks1, g = group('aks1'), gl = glow(it.tier), r = rankOf(it);
      const x = bw * 0.28, z = -bd * 0.28, y = top;
      switch (it.kind) {
        case 'antenna': C(g, M.dark, 0.08, 0.2, x, y + 0.1, z); C(g, M.metal, 0.03, 2.4, x, y + 1.3, z); B(g, gl, 0.1, 0.1, 0.1, x, y + 2.5, z); break;
        case 'siren': {
          for (const s of [-1, 1]) { const m = B(g, basic(s < 0 ? '#ff3a3a' : '#3a7aff'), 0.4, 0.3, 0.4, s * 0.3, y + 0.2, 0); anims.push({ type: 'blink', obj: m, speed: 3 + s }); }
          B(g, M.dark, 1.1, 0.12, 0.45, 0, y + 0.06, 0);
          break;
        }
        case 'radar': {
          C(g, M.dark, 0.06, 0.8, x, y + 0.4, z);
          const p = pivotAt(g, x, y + 0.9, z);
          B(p, M.metal, 1.2, 0.35, 0.08, 0, 0, 0);
          B(p, gl, 0.1, 0.1, 0.12, 0, 0, 0.06);
          anims.push({ type: 'spin', obj: p, axis: 'y', speed: 2.5 });
          break;
        }
        case 'horn': for (const s of [-1, 1]) { C(g, M.metal, 0.12, 0.6, s * 0.3, y + 0.25, z + 0.3, HALF); C(g, basic('#ffd34a'), 0.22, 0.25, s * 0.3, y + 0.25, z + 0.68, HALF, 0, 0, CONE); } break;
        case 'flag': flag(g, -bw * 0.38, y, -bd * 0.35, it.tier === 'RONGSOK' ? '#d8262c' : TIER[it.tier].color); break;
        case 'crest': for (let i = 0; i < 4; i++) B(g, i % 2 ? gl : M.paint2, 0.1, 0.5 + i * 0.18, 0.35, 0, y + 0.25 + i * 0.09, 0.3 - i * 0.32, -0.3, 0, 0); break;
        case 'halo': {
          const p = pivotAt(g, 0, y + 1.2, 0);
          ring(p, gl, 0.8, 0, 14, 0.1, 0.08);
          anims.push({ type: 'spin', obj: p, axis: 'y', speed: 1.5 });
          anims.push({ type: 'bob', obj: p, amp: 0.12, speed: 2, y0: y + 1.2 });
          break;
        }
        case 'crown': { ring(g, basic('#ffcf5a'), 0.5, y + 0.15, 10, 0.12, 0.3); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; C(g, basic('#ffcf5a'), 0.08, 0.35, Math.cos(a) * 0.5, y + 0.45, Math.sin(a) * 0.5, 0, 0, 0, CONE); } B(g, gl, 0.16, 0.16, 0.16, 0, y + 0.3, 0.5); break; }
        case 'cone': C(g, basic('#ff7a1a'), 0.35, 0.9, x, y + 0.45, z, 0, 0, 0, CONE); B(g, basic('#f2f2f2'), 0.5, 0.08, 0.5, x, y + 0.3, z); break;
        default: for (const s of [-1, 1]) { B(g, M.dark, 0.35, 0.3, 0.3, s * 0.35, y + 0.15, bd * 0.2); B(g, basic('#fff7c8'), 0.25, 0.2, 0.05, s * 0.35, y + 0.15, bd * 0.2 + 0.16); } // lamp
      }
      if (r >= 4) B(g, gl, 0.2, 0.2, 0.2, x, y + 0.12, z - 0.4);
    }
    if (by.aks2) {
      const it = by.aks2, g = group('aks2'), gl = glow(it.tier), r = rankOf(it);
      const z = back - 0.12, y = midY;
      switch (it.kind) {
        case 'cape': {
          const p = pivotAt(g, 0, top - 0.05, z - 0.05);
          B(p, basic(it.tier === 'RONGSOK' ? '#6a5a7a' : TIER[it.tier].color), bw * 0.85, bh * 1.3, 0.06, 0, -bh * 0.65, -0.05);
          anims.push({ type: 'wave', obj: p, speed: 3, axis: 'x' });
          break;
        }
        case 'wings': for (const s of [-1, 1]) { L(g, M.metal, [s * 0.3, top - 0.2, z], [s * (bw * 0.5 + 1.4), top + 1.0, z - 0.4], 0.12); for (let i = 0; i < 3; i++) B(g, i ? M.paint2 : gl, 0.08, 1.2 - i * 0.25, 0.35, s * (bw * 0.5 + 0.5 + i * 0.4), top + 0.2 + i * 0.25, z - 0.3); } break;
        case 'jetpack': for (const s of [-1, 1]) { C(g, M.paint2, 0.28, 1.1, s * 0.35, y, z - 0.25); C(g, M.dark, 0.2, 0.3, s * 0.35, y - 0.65, z - 0.25, 0, 0, 0, CONE); const fl = C(g, basic('#ff9a3a'), 0.16, 0.4, s * 0.35, y - 0.95, z - 0.25, Math.PI, 0, 0, CONE); anims.push({ type: 'flick', obj: fl, speed: 14 }); } break;
        case 'banner': flag(g, 0, top - 0.2, z - 0.1, TIER[it.tier].color, 2.2); break;
        case 'tanks': for (const s of [-1, 1]) { C(g, M.paint2, 0.3, 1.2, s * 0.4, y, z - 0.3, 0, 0, 0, CYL16); B(g, M.dark, 0.7, 0.08, 0.08, s * 0.4, y + 0.3, z - 0.3); } break;
        case 'stacks': for (const s of [-1, 1]) { C(g, M.dark, 0.14, 1.6, s * 0.45, top + 0.3, z - 0.1); C(g, M.metal, 0.18, 0.12, s * 0.45, top + 1.1, z - 0.1); } break;
        case 'tire': C(g, M.rubber, 0.6, 0.3, 0, y, z - 0.18, HALF, 0, 0, CYL16); C(g, M.metal, 0.3, 0.32, 0, y, z - 0.18, HALF); break;
        default: C(g, M.dark, 0.5, 0.6, 0, y, z - 0.3, HALF, 0, 0, CYL16); B(g, gl, 0.3, 0.06, 0.06, 0, y + 0.3, z - 0.62); // drum
      }
      if (r >= 4) B(g, gl, bw * 0.5, 0.06, 0.06, 0, y - 0.4, z - 0.1);
    }
    if (by.aks3) {
      const it = by.aks3, g = group('aks3'), gl = glow(it.tier), r = rankOf(it);
      for (const s of [-1, 1]) {
        const x = s * sideX;
        switch (it.kind) {
          case 'emblem': B(g, M.dark, 0.06, 0.6, 0.6, x, midY, 0); B(g, r >= 2 ? gl : basic('#e6edf2'), 0.07, 0.34, 0.34, x + s * 0.01, midY, 0, Math.PI / 4); break;
          case 'lights': B(g, gl, 0.05, 0.08, bd * 0.8, x, y0 + bh * 0.2, 0); B(g, gl, 0.05, 0.08, bd * 0.8, x, y0 + bh * 0.8, 0); break;
          case 'spikes': for (let i = 0; i < 4; i++) C(g, M.metal, 0.1, 0.45, x + s * 0.2, midY + (i % 2 ? 0.25 : -0.2), -bd * 0.3 + i * bd * 0.2, 0, 0, -s * HALF, CONE); break;
          case 'skirt': for (let i = 0; i < 3; i++) B(g, i % 2 ? M.paint : M.paint2, 0.1, bh * 0.7, bd * 0.32, x + s * 0.05, y0 + bh * 0.3, -bd * 0.34 + i * bd * 0.34); break;
          case 'chain': for (let i = 0; i < 6; i++) B(g, M.metal, 0.06, 0.16, 0.24, x + s * 0.03, midY - 0.4 + Math.sin(i) * 0.08, -bd * 0.4 + i * bd * 0.16, i % 2 ? HALF : 0, 0, 0); break;
          case 'sandbag': for (let i = 0; i < 3; i++) S(g, basic('#a8935f'), 0.18, 0.15, 0.32, x + s * 0.12, y0 + 0.15 + (i === 2 ? 0.28 : 0), -0.3 + (i % 2) * 0.62 - (i === 2 ? 0.31 : 0)); break;
          case 'net': B(g, glass('#4a6a3a', 0.7), 0.05, bh * 0.9, bd * 0.9, x, midY, 0); break;
          default: B(g, M.dark, 0.06, 0.5, 0.5, x, midY, 0);
        }
      }
    }
  }

  // ================================================================ v1.0 RARITY FINISH
  // Every part gets a material finish by its rarity (rusty scrap -> satin -> polished metal ->
  // gold trim -> crimson steel -> teal chrome -> white chrome). Rare parts also get glowing panel
  // seams; LEGENDA+ a spark aura of their own; MITOS+ orbiting energy shards; UNBOUND shifts colour.
  const FIN = [[0.95, 0.05], [0.78, 0.18], [0.6, 0.32], [0.45, 0.48], [0.35, 0.62], [0.3, 0.72], [0.22, 0.85], [0.18, 0.92]];
  const METAL_TINT = { 4: '#d9ad4f', 5: '#b2323f', 6: '#2fd8c4', 7: '#f1ecff' };
  const RUST = new THREE.Color('#7a4a2a');
  const baseMats = new Map([[M.paint, 'paint'], [M.paint2, 'paint2'], [M.dark, 'dark'], [M.metal, 'metal'], [M.rubber, 'rubber']]);
  const finCache = {};
  function finish(base, role, tier) {
    const key = `${role}|${tier}`;
    if (finCache[key]) return finCache[key];
    const r = TIER[tier]?.rank ?? 1;
    const tc = new THREE.Color(TIER[tier]?.color || '#ffffff');
    const col = base.color.clone();
    if (r === 0 && role !== 'rubber') col.lerp(RUST, role === 'metal' ? 0.5 : 0.3);
    if (role === 'metal' && METAL_TINT[r]) col.lerp(new THREE.Color(METAL_TINT[r]), 0.7);
    if (role === 'dark' && r >= 4) col.lerp(tc, 0.1 + (r - 4) * 0.04);
    const [rough, metal] = role === 'rubber' ? [0.9, 0] : FIN[r];
    const m = new THREE.MeshStandardMaterial({
      color: col, flatShading: true, roughness: role === 'paint' || role === 'paint2' ? Math.min(1, rough + 0.05) : rough,
      metalness: role === 'paint' || role === 'paint2' ? metal * 0.6 : metal,
      map: detailMap(role, r === 0 ? 0 : r <= 2 ? 1 : 3),
    });
    // EPIK+: circuit traces glowing in the rarity colour (paint + dark plates), pulsing
    if (r >= 3 && role !== 'rubber' && role !== 'metal') {
      m.emissive = tc; m.emissiveMap = circuitMap(role, r); m.emissiveIntensity = GLOW_INT[r];
      anims.push({ type: 'emis', mat: m, base: GLOW_INT[r], speed: 1.4 + r * 0.3 });
    }
    mats.push(m);
    return (finCache[key] = m);
  }
  const ADDM = (c, o = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); mats.push(m); return m; };
  const SHARD = new THREE.OctahedronGeometry(0.5, 0);
  const extraGeo = [];
  root.updateMatrixWorld(true);
  const slotTier = (key) => (key === 'pilot' ? null : by[key]?.tier);
  for (const [key, g] of Object.entries(parts)) {
    if (!g?.isObject3D || g.isMesh) continue;
    const tier = slotTier(key);
    if (!tier || !TIER[tier]) continue;
    const r = TIER[tier].rank;
    const gl = glow(tier);
    const boxes = [];
    g.traverse((o) => {
      if (!o.isMesh) return;
      const role = baseMats.get(o.material);
      if (role) o.material = finish(o.material, role, tier);
      if (o.geometry === BOX && (role === 'paint' || role === 'paint2') && !o.userData.seam) boxes.push(o);
    });
    // glowing panel seams on the biggest painted plates
    if (r >= 2) {
      const vol = (o) => o.scale.x * o.scale.y * o.scale.z;
      boxes.sort((a, z) => vol(z) - vol(a));
      const n = r === 2 ? 2 : r === 3 ? 4 : 10;
      for (const o of boxes.slice(0, n)) {
        const sx = o.scale.x, sy = o.scale.y, sz = o.scale.z, t = 0.045 + r * 0.004;
        const edge = (x, y, z, w, h, d) => { const e = new THREE.Mesh(BOX, gl); e.userData.seam = true; e.position.set(x, y, z); e.scale.set(w, h, d); o.add(e); };
        edge(0, 0.5, 0.5, 1.02, t / sy, t / sz); // top-front edge
        if (r >= 4) { edge(0, -0.5, 0.5, 1.02, t / sy, t / sz); for (const s of [-1, 1]) edge(s * 0.5, 0, 0.5, t / sx, 1.02, t / sz); }
        if (r >= 5) edge(0, 0, 0.505, 0.5, t / sy, 0.01); // centre vein
      }
      anims.push({ type: 'pulse', mat: gl, base: gl.color.clone(), speed: 1.5 + r * 0.4 });
    }
    // layered armour: an extra raised plate on the front and top of the biggest plates
    {
      const vol = (o) => o.scale.x * o.scale.y * o.scale.z;
      const big = boxes.filter((o) => vol(o) > 0.12).sort((a, z) => vol(z) - vol(a)).slice(0, 3);
      const pm = finish(M.paint2, 'paint2', tier);
      for (const o of big) {
        const t = 0.06;
        const plate = (x, y, z, w, h, d) => { const e = new THREE.Mesh(BOX, pm); e.userData.plate = true; e.position.set(x, y, z); e.scale.set(w, h, d); o.add(e); };
        if (o.scale.x > 0.4 && o.scale.y > 0.35) plate(0, -0.08, 0.5 + t / o.scale.z / 2, 0.66, 0.5, t / o.scale.z);
        if (o.scale.x > 0.4 && o.scale.z > 0.4) plate(0, 0.5 + t / o.scale.y / 2, -0.05, 0.6, t / o.scale.y, 0.55);
      }
    }
    if (r < 4) continue;
    // part aura: sparks drifting up around the part, in its rarity colour
    const bb = new THREE.Box3().setFromObject(g);
    if (bb.isEmpty()) continue;
    const c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    const N = r === 4 ? 12 : r === 5 ? 18 : 26;
    const pos = new Float32Array(N * 3);
    const seeds = Array.from({ length: N }, () => [Math.random() - 0.5, Math.random(), Math.random() - 0.5, 0.3 + Math.random() * 0.5]);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    extraGeo.push(pg);
    const pm = new THREE.PointsMaterial({ color: TIER[tier].color, size: 0.12 + r * 0.02, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mats.push(pm);
    const pts = new THREE.Points(pg, pm);
    pts.frustumCulled = false;
    g.add(pts);
    const ext = { x: sz.x * 0.6 + 0.25, y: sz.y + 0.6, z: sz.z * 0.6 + 0.25 };
    anims.push({ type: 'sparks', geo: pg, pos, seeds, c, ext, y0: bb.min.y });
    // MITOS+: energy shards orbiting the part
    if (r >= 5) {
      const sm = ADDM(TIER[tier].color, 0.85);
      const pivot = pivotAt(g, c.x, c.y, c.z);
      const rad = Math.max(sz.x, sz.z) * 0.55 + 0.35;
      for (let i = 0; i < r - 2; i++) {
        const a = (i / (r - 2)) * Math.PI * 2;
        const m = new THREE.Mesh(SHARD, sm);
        m.scale.set(0.16, 0.3, 0.16);
        m.position.set(Math.cos(a) * rad, Math.sin(a * 2) * 0.2, Math.sin(a) * rad);
        pivot.add(m);
      }
      anims.push({ type: 'spin', obj: pivot, axis: 'y', speed: 0.8 + (r - 5) * 0.3 });
    }
    if (r >= 7) anims.push({ type: 'hue', mat: gl, speed: 0.15 }, { type: 'hue', mat: pm, speed: 0.15 });
  }
  // the rest of the frame (no rarity): plain satin finish
  root.traverse((o) => { if (o.isMesh && baseMats.has(o.material)) o.material = finish(o.material, baseMats.get(o.material), 'BIASA'); });

  // texel-true UVs: each box / cylinder gets UVs scaled to its world size so the 64px detail
  // texture covers 2 units everywhere instead of stretching over long or tiny plates.
  {
    root.updateMatrixWorld(true);
    const uvCache = new Map(), ws = new THREE.Vector3();
    const UVSRC = new Set([BOX, CYL, CYL16, DOME]);
    root.traverse((o) => {
      if (!o.isMesh || !o.material?.isMeshStandardMaterial || !UVSRC.has(o.geometry)) return;
      o.getWorldScale(ws);
      const sx = Math.abs(ws.x), sy = Math.abs(ws.y), sz = Math.abs(ws.z);
      const key = `${o.geometry.uuid}|${sx.toFixed(2)}|${sy.toFixed(2)}|${sz.toFixed(2)}`;
      let g = uvCache.get(key);
      if (!g) {
        g = o.geometry.clone();
        const uv = g.attributes.uv, D = 0.5, off = (sx * 7.3 + sy * 3.1 + sz * 5.7) % 1, off2 = (sx * 2.9 + sz * 4.3) % 1;
        if (o.geometry === BOX) {
          const f = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
          for (let i = 0; i < uv.count; i++) { const [a, b] = f[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a * D + off, uv.getY(i) * b * D + off2); }
        } else {
          const circ = Math.PI * Math.max(sx, sz);
          for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ * D + off, uv.getY(i) * sy * D + off2);
        }
        uvCache.set(key, g); extraGeo.push(g);
      }
      o.geometry = g;
    });
  }

  const height = hasBody ? top + (by.turret ? 1.4 : 0.4) + (K === 'AIRCRAFT' && LK === 'rotor' ? 0.6 : 0) : legs ? F.y0 + 0.4 : 5.5;
  return {
    root, parts, mats: M, height,
    hasFrame: !!(legs || body),
    animate(t) {
      for (const a of anims) {
        if (a.type === 'spin') a.obj.rotation[a.axis] = t * a.speed;
        else if (a.type === 'bob') a.obj.position.y = (a.y0 || 0) + Math.sin(t * a.speed) * a.amp + a.amp;
        else if (a.type === 'wave') a.obj.rotation[a.axis || 'y'] = Math.sin(t * a.speed) * 0.22;
        else if (a.type === 'pulse') a.mat.color.copy(a.base).multiplyScalar(0.7 + 0.3 * Math.sin(t * a.speed));
        else if (a.type === 'pulseO') a.mat.opacity = a.base * (0.6 + 0.4 * Math.sin(t * a.speed));
        else if (a.type === 'flick') a.obj.scale.y = 0.7 + 0.5 * Math.abs(Math.sin(t * a.speed));
        else if (a.type === 'blink') a.obj.visible = (t * a.speed) % 1 < 0.55;
        else if (a.type === 'emis') a.mat.emissiveIntensity = a.base * (0.75 + 0.35 * Math.sin(t * a.speed));
        else if (a.type === 'hue') a.mat.color.setHSL((t * a.speed) % 1, 0.8, 0.7);
        else if (a.type === 'sparks') {
          for (let i = 0; i < a.seeds.length; i++) {
            const [sx, sy, sz, sp] = a.seeds[i];
            const k = (sy + t * sp) % 1;
            a.pos[i * 3] = a.c.x + sx * a.ext.x * (1 - k * 0.4);
            a.pos[i * 3 + 1] = a.y0 + k * a.ext.y;
            a.pos[i * 3 + 2] = a.c.z + sz * a.ext.z * (1 - k * 0.4);
          }
          a.geo.attributes.position.needsUpdate = true;
        }
      }
    },
    dispose() { for (const m of mats) m.dispose(); for (const g of extraGeo) g.dispose(); },
  };
}
