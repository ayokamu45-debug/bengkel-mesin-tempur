// Aura (v1.2): energy AROUND the machine, never on or over it (nothing sticks to the hull).
//  - hand-shaped pixel sprite sheets per element (pillar bursts, fire columns, tornado, geyser,
//    void rift); earth is all 3D floating rocks with magma rims + element particles + orbiters
//  - rhythm: calm breathing, then a burst every few seconds (pillars + shockwave + flash)
// Strength follows the machine's rank only (grade doesn't count). Internally a layer level 0..8:
//  0 glow + particles · 1 ground swirl · 2 sprout ring · 3 orbiters · 4 bursts · 5 ground cracks ·
//  6 standing pillars · 7 halo crown · 8 sky beam + double bursts
// REKRUT already starts at level 4 (everything up to bursts) so even fresh machines look alive;
// VETERAN adds cracks, ELIT pillars, ACE the halo, TITAN the sky beam.
// Element follows the class: MECHA fire · LANDSHIP earth · AIRCRAFT electric · HOVERCRAFT wind ·
// WARSHIP water · CARRIER void. Colour = class colour (A) + paint (B).
// Every aura layer is drawn through the stencil mask, so it can never paint over any machine.
import * as THREE from '../vendor/three.module.js';

export const RANK_NAME = ['REKRUT', 'VETERAN', 'ELIT', 'ACE', 'TITAN'];
export const levelOfRank = (rank) => 4 + Math.max(0, Math.min(4, rank || 0));
export const auraLevel = (a) => levelOfRank(a?.rank);
export const ELEMENT = { MECHA: 'fire', LANDSHIP: 'earth', AIRCRAFT: 'electric', HOVERCRAFT: 'wind', WARSHIP: 'water', CARRIER: 'void' };
export const ELEMENTS = ['fire', 'electric', 'water', 'wind', 'earth', 'void'];
export const ELEMENT_NAME = { fire: 'API', electric: 'PETIR', water: 'AIR', wind: 'ANGIN', earth: 'BUMI', void: 'VOID' };

// ---------------------------------------------------------------- pixel helpers
// ramp: [outline, dark, mid, light, core] built from one colour
function ramp(hex) {
  const c = new THREE.Color(hex), w = new THREE.Color('#ffffff');
  const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, Math.max(hsl.s, 0.85), Math.min(0.6, Math.max(0.45, hsl.l)));
  const css = (x) => `#${x.getHexString()}`;
  return [css(c.clone().multiplyScalar(0.2)), css(c.clone().multiplyScalar(0.55)), css(c), css(c.clone().lerp(w, 0.42)), css(c.clone().lerp(w, 0.8))];
}
// horizontal strip of n frames; shade(f, x, y) -> 0 (empty) .. 4 (core); 1px outline in R[0]
function sheet(fw0, fh0, n, R, shade, ss = 2) {
  const fw = fw0 * ss, fh = fh0 * ss;
  const cv = document.createElement('canvas'); cv.width = fw * n; cv.height = fh;
  const g = cv.getContext('2d');
  for (let f = 0; f < n; f++) {
    const lv = new Uint8Array(fw * fh);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) lv[y * fw + x] = shade(f, (x + 0.5) / ss - 0.5, (y + 0.5) / ss - 0.5);
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      let v = lv[y * fw + x];
      if (!v) {
        const nb = (dx, dy) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < fw && Y < fh && lv[Y * fw + X] > 0; };
        if (nb(1, 0) || nb(-1, 0) || nb(0, 1) || nb(0, -1)) v = -1; else continue;
      }
      g.fillStyle = v < 0 ? R[0] : R[Math.min(4, v)];
      g.fillRect(f * fw + x, y, 1, 1);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(1 / n, 1);
  t.userData = { n };
  return t;
}
const cache = {};
const once = (key, make) => (cache[key] ??= make());
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------------------------------------------------------------- sprite sheets
// element pillar: 8 frames, 24x64 — erupts from the ground, holds, dissolves
const PW = 24, PH = 64, PN = 8;
// loop = true: a steady looping version (no erupt/dissolve) for the sprout ring and standing pillars
function pillarSheet(el, col, loop = false) {
  return once(`pillar|${el}|${col}|${loop}`, () => {
    const cx = PW / 2 - 0.5;
    const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const bolts = Array.from({ length: PN }, (_, f) => {
      const r = rng(f * 977 + 13); let x = cx; const path = [];
      for (let y = 0; y < PH; y++) { if (y % 3 === 0) x = Math.max(4, Math.min(PW - 5, x + (r() - 0.5) * 5)); path.push(x); }
      const br = Array.from({ length: 3 }, () => ({ y0: 8 + Math.floor(r() * (PH - 24)), dir: r() < 0.5 ? -1 : 1, len: 6 + Math.floor(r() * 9) }));
      return { path, br };
    });
    const q = ramp(col);
    const R = el === 'void' ? [q[0], '#120a1e', q[1], q[3], q[4]] : q;
    return sheet(PW, PH, PN, R, (f, x, y) => {
      const k = loop ? 0.42 : f / (PN - 1), yb = PH - 1 - y;
      const reach = PH * Math.min(1, 0.3 + k * 1.8);
      const er = Math.max(0, (k - 0.55) / 0.45); // dissolve 0..1
      const ty = yb / PH;
      if (el === 'fire') {
        if (yb > reach) return 0;
        const tt = yb / reach;
        const wob = Math.sin(yb * 0.16 + f * 1.1) * 2.2 * ty;
        const w = 7.5 * (1 - 0.78 * tt) * Math.min(1, (yb + 2) / 4);
        const d = Math.abs(x - cx - wob) / Math.max(0.3, w);
        const n = vnoise(x * 0.45, yb * 0.2 - f * 0.9) * 0.65 + vnoise(x * 1.1 + 5, yb * 0.5 - f * 2.1) * 0.35;
        const v = 1 - d * 1.1 + (n - 0.5) * 1.3 - er * (0.5 + n * 0.7);
        if (v <= 0.05) return 0;
        if (tt > 0.35 && n < 0.3) return 0; // tongues break apart up high
        const heat = v * 0.8 + (1 - tt) * 0.35;
        return heat > 0.95 ? 4 : heat > 0.7 ? 3 : heat > 0.45 ? 2 : 1;
      }
      if (el === 'electric') {
        if (yb > reach) return 0;
        const B = bolts[f];
        let d = Math.abs(x - B.path[Math.max(0, Math.min(PH - 1, Math.round(yb)))]);
        for (const b of B.br) if (yb >= b.y0 && yb <= b.y0 + b.len) d = Math.min(d, Math.abs(x - (B.path[b.y0] + b.dir * (yb - b.y0) * 0.9)) * 1.2);
        if (er > 0 && hash2(f, Math.floor(yb / 5)) < er * 0.8) return 0;
        if (yb < 3 && Math.abs(x - cx) < 8 * (1 - yb / 3) + 1) return yb < 1 ? 4 : 3; // ground splash
        const n = vnoise(x * 0.5, yb * 0.3 + f * 4);
        return d < 0.8 ? 4 : d < 1.8 ? 3 : d < 3.2 && n > 0.5 ? 2 : 0;
      }
      if (el === 'water') {
        const crown = Math.max(0, 1 - Math.abs(yb - reach + 4) / 6);
        if (yb > reach + 3) return 0;
        const wob = Math.sin(yb * 0.22 - f * 1.3) * 1.3;
        const w = 3.2 + Math.sin(yb * 0.35 + f) * 0.6 + crown * 5;
        const d = Math.abs(x - cx - wob) / w;
        const n = vnoise(x * 0.4, yb * 0.2 + f * 0.7);
        const v = 1 - d + (n - 0.5) * 0.5 - er * (0.5 + n * 0.8);
        if (v <= 0.05) return crown > 0.2 && er < 0.5 && hash2(Math.floor(x), Math.floor(yb) + f * 31) > 0.9 ? 3 : 0;
        if (((yb + f * 3) % 7) < 1.5) return 4;
        return d < 0.28 ? 4 : v > 0.5 ? 3 : v > 0.25 ? 2 : 1;
      }
      if (el === 'wind') {
        if (yb > reach) return 0;
        const w = 2 + 9 * ty;
        const dx = x - (cx + Math.sin(yb * 0.12 + f * 0.8) * 2.5 * ty);
        if (Math.abs(dx) > w) return 0;
        const s = Math.asin(Math.max(-1, Math.min(1, dx / w)));
        const st = Math.sin(s * 2.5 + yb * 0.45 - f * (Math.PI / 2));
        const n = vnoise(x * 0.4, yb * 0.3 - f);
        if (st + (n - 0.5) * 0.6 < 0.25 + er * 0.8) return 0;
        return st > 0.85 ? 4 : Math.abs(dx) / w > 0.75 ? 3 : 2;
      }
      // void rift: a vertical tear with a bright ragged rim and a swirling dark inside
      const g = k < 0.3 ? k / 0.3 : 1 - er * 0.95;
      const rx = 8 * g + 0.01, ry = PH * 0.42 * g + 0.01, dy = yb - PH * 0.45, dx = x - cx;
      const e = (dx / rx) ** 2 + (dy / ry) ** 2;
      if (e > 1.1) return 0;
      const a = Math.atan2(dy / ry, dx / rx);
      if (e > 0.72) { const n = vnoise(Math.cos(a) * 3 + f * 0.7, Math.sin(a) * 3 + e * 4 - f * 0.5); return n > 0.35 ? (e < 0.92 ? 4 : 3) : 0; }
      return Math.sin(a * 3 + e * 8 - f * (Math.PI / 2)) > 0.6 ? 2 : 1;
    });
  });
}
// 4-point star: 5 frames, 11x11
function starSheet(col) {
  return once(`star|${col}`, () => sheet(11, 11, 5, ramp(col), (f, x, y) => {
    const s = [1, 3, 5, 3, 1][f], dx = Math.abs(x - 5), dy = Math.abs(y - 5);
    if (dx === 0 && dy === 0) return 4;
    if ((dx === 0 && dy <= s) || (dy === 0 && dx <= s)) return dx + dy <= s / 2 ? 4 : 3;
    return 0;
  }, 1));
}
// top-down swirl decal: 3 tapering spiral arms, 64x64
function swirlTex(col) {
  return once(`swirl|${col}`, () => sheet(64, 64, 1, ramp(col), (f, x, y) => {
    const dx = x - 31.5, dy = y - 31.5, rr = Math.hypot(dx, dy);
    if (rr > 31 || rr < 9) return 0;
    const ang = Math.atan2(dy, dx);
    for (let arm = 0; arm < 3; arm++) {
      const want = ang - arm * (Math.PI * 2 / 3) - Math.log(rr) * 1.9;
      const d = Math.abs(((want % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
      const th = 0.5 * (1 - (rr - 9) / 24) + 0.08;
      if (d < th) return d < th * 0.35 ? 4 : d < th * 0.7 ? 3 : 2;
    }
    return 0;
  }));
}
// ground cracks decal: glowing fissures radiating out, 64x64
function cracksTex(col) {
  return once(`cracks|${col}`, () => {
    const N = 64, grid = new Uint8Array(N * N);
    let s = 4242; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const walk = (x, y, a, len, w) => {
      for (let i = 0; i < len; i++) {
        a += (r() - 0.5) * 0.6; x += Math.cos(a); y += Math.sin(a);
        const X = Math.round(x), Y = Math.round(y);
        if (X < 1 || Y < 1 || X >= N - 1 || Y >= N - 1 || Math.hypot(x - 31.5, y - 31.5) > 31) return;
        grid[Y * N + X] = Math.max(grid[Y * N + X], i < len * 0.5 && w ? 4 : 3);
        if (r() < 0.06) walk(x, y, a + (r() < 0.5 ? 0.9 : -0.9), len - i - 4, 0);
      }
    };
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + r() * 0.4; walk(31.5 + Math.cos(a) * 7, 31.5 + Math.sin(a) * 7, a, 20 + r() * 8, 1); }
    return sheet(N, N, 1, ramp(col), (f, x, y) => grid[y * N + x], 1);
  });
}
const GLOW = once('glow', () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
});

// ---------------------------------------------------------------- aura
// aura: { rank, grade?, kelas?, col, col2 }, r: footprint radius, h: machine height (world units)
// opts.mech: machine root (stencil mask) · opts.light: point light (hangar)
// opts.level / opts.el: overrides (AURA LAB preview)
export function makeAura(aura, r = 1, h = 2, opts = {}) {
  const obj = new THREE.Group();
  const mats = [], disp = [];
  const L = opts.level ?? auraLevel(aura);
  const A = aura.col, B = aura.col2 || aura.col;
  const el = opts.el || ELEMENT[aura.kelas] || 'fire';
  const R = ramp(A), RB = ramp(B);
  const mask = !!opts.mech;
  const anim = [];
  let flareV = 0, weak = false, deadT = -1, now = 0, lastT = null, nextBurst = 1.2;

  const fin = (m) => { if (mask) outside(m); mats.push(m); return m; };
  const basic = (color, p = {}) => fin(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, ...p }));
  const addM = (m) => { m.renderOrder = 2; m.frustumCulled = false; obj.add(m); return m; };
  // animated pixel sprite (own texture clone = own frame phase)
  function sprite(base, w, hgt, { fps = 10, phase = Math.random(), bottom = true, loop = true } = {}) {
    const tex = base.clone(); tex.needsUpdate = true; disp.push(tex);
    const m = fin(new THREE.SpriteMaterial({ map: tex, depthWrite: false, alphaTest: 0.5, toneMapped: false }));
    const s = new THREE.Sprite(m);
    s.renderOrder = 2;
    if (bottom) s.center.set(0.5, 0);
    s.scale.set(w, hgt, 1);
    const n = base.userData.n || 1;
    if (loop) s.userData.tick = (t) => { if (n > 1) tex.offset.x = (Math.floor(t * fps + phase * n) % n) / n; };
    obj.add(s);
    return s;
  }
  const o3 = new THREE.Object3D();
  function swarm(n, geo, colorOf, fn) {
    const im = addM(new THREE.InstancedMesh(geo, basic('#ffffff', { side: THREE.FrontSide }), n));
    for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(colorOf(i)));
    anim.push((t) => { for (let i = 0; i < n; i++) { o3.rotation.set(0, 0, 0); o3.scale.setScalar(1); fn(i, t, o3); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); } im.instanceMatrix.needsUpdate = true; });
    return im;
  }
  // flat crescent lying on the ground plane, with a bright inner streak
  function arc(rad, width, len, color) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.RingGeometry(rad - width, rad, 28, 1, 0, len), basic(color));
    const m2 = new THREE.Mesh(new THREE.RingGeometry(rad - width * 0.45, rad - width * 0.1, 28, 1, len * 0.35, len * 0.65), basic(new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.6)));
    for (const x of [m, m2]) { x.rotation.x = -Math.PI / 2; x.renderOrder = 2; g.add(x); }
    m2.position.y = 0.01;
    return addM(g);
  }
  const rnd = Array.from({ length: 96 }, () => Math.random());
  const cube = new THREE.BoxGeometry(1, 1, 1); disp.push(cube);
  const pick = (i, arr) => arr[i % arr.length];

  // the machine stamps the stencil, so no aura layer ever paints over it
  if (mask) maskMachine(opts.mech);

  // ---- 0: ground glow
  const glowM = new THREE.MeshBasicMaterial({ map: GLOW, color: A, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  mats.push(glowM);
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowM);
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; disc.scale.setScalar(r * (1.2 + L * 0.08));
  obj.add(disc);

  // ---- 1: ground swirl
  if (L >= 1) {
    const m = new THREE.MeshBasicMaterial({ map: swirlTex(A), alphaTest: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    mats.push(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    p.renderOrder = 1; p.rotation.x = -Math.PI / 2; p.position.y = 0.05; p.scale.setScalar(r * 1.05);
    obj.add(p);
    anim.push((t) => { p.rotation.z = t * (1.2 + L * 0.15) * (el === 'void' ? -1 : 1); });
  }

  // ---- 0: element particles (more with level)
  const np = 5 + L * 3;
  if (el === 'fire') swarm(np, cube, (i) => pick(i, [R[4], R[3], RB[3], R[2]]), (i, t, o) => { // embers rising
    const cyc = 1.1 + rnd[i] * 0.8, k = ((t + rnd[i + 30] * 5) % cyc) / cyc, a = rnd[i + 3] * 6.28 + k * 1.5, rr = r * (0.3 + rnd[i + 11] * 0.6);
    o.position.set(Math.cos(a) * rr, k * h * 1.3, Math.sin(a) * rr); o.scale.setScalar(h * 0.04 * (1 - k * 0.8)); o.rotation.set(t * 3 + i, t * 2, 0);
  });
  else if (el === 'electric') swarm(np, cube, (i) => pick(i, [R[4], R[3], RB[4]]), (i, t, o) => { // sparks popping round the hull
    const st = Math.floor(t * 9 + rnd[i] * 9), a = hash2(i, st) * 6.28, rr = r * (0.45 + hash2(st, i) * 0.4);
    const on = hash2(i * 3, st) > 0.35;
    o.position.set(Math.cos(a) * rr, hash2(i + 7, st) * h * 1.05, Math.sin(a) * rr); o.scale.set(h * 0.025, on ? h * 0.09 : 0.0001, h * 0.025); o.rotation.z = hash2(st, i * 5) * 3;
  });
  else if (el === 'water') swarm(np + 8, cube, (i) => pick(i, [R[2], R[3], R[4], RB[3]]), (i, t, o) => { // double helix
    const n = np + 8, k = (i / n + t * 0.22) % 1, a = (i % 2) * Math.PI + k * 12.5 + t * 1.5, rr = r * (0.9 - k * 0.3);
    o.position.set(Math.cos(a) * rr, k * h * 1.15, Math.sin(a) * rr); o.scale.setScalar(h * 0.055 * Math.sin(k * Math.PI));
  });
  else if (el === 'wind') swarm(np, cube, (i) => pick(i, [R[4], R[3], RB[4]]), (i, t, o) => { // streaks whipping round
    const sp = 4 + rnd[i] * 3, a = -(t * sp + rnd[i + 5] * 6.28), y = ((t * 0.3 + rnd[i + 9]) % 1) * h * 1.2, rr = r * (0.7 + (y / h) * 0.5);
    o.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr); o.rotation.y = -a; o.scale.set(h * 0.025, h * 0.025, h * 0.26);
  });
  else if (el === 'earth') swarm(np + 4, cube, (i) => pick(i, ['#4a3a30', R[3], '#6a5446', R[4]]), (i, t, o) => { // pebbles levitating up
    const k = ((t * 0.14 + rnd[i]) % 1), a = rnd[i + 20] * 6.28 + t * 0.2, rr = r * (0.4 + rnd[i + 40] * 0.6);
    o.position.set(Math.cos(a) * rr, k * h * 0.95 + Math.sin(t * 1.5 + i) * h * 0.03, Math.sin(a) * rr);
    o.scale.setScalar(h * 0.055 * (0.5 + rnd[i + 60]) * Math.max(0.001, Math.sin(k * Math.PI))); o.rotation.set(t * (1 + rnd[i]), t * 0.7 + i, 0);
  });
  else swarm(np, cube, (i) => pick(i, [R[3], RB[4], R[4]]), (i, t, o) => { // void: motes sucked inward
    const k = ((t * 0.6 + rnd[i]) % 1), a = rnd[i + 13] * 6.28 + k * 3, rr = r * (1.5 - k * 1.1);
    o.position.set(Math.cos(a) * rr, h * (0.15 + rnd[i + 30] * 0.8), Math.sin(a) * rr); o.scale.setScalar(h * 0.04 * (0.4 + k));
  });

  // earth: every layer is built from floating boulders with a glowing magma rim
  let rockOf = null;
  if (el === 'earth') {
    const ico = new THREE.IcosahedronGeometry(0.5, 0); disp.push(ico);
    const rock = fin(new THREE.MeshLambertMaterial({ color: '#5a4636', flatShading: true }));
    const rims = [basic(R[3], { side: THREE.BackSide }), basic(R[4], { side: THREE.BackSide })];
    rockOf = (i) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(ico, rock));
      const glow = new THREE.Mesh(ico, rims[i % 2]); glow.scale.setScalar(1.2); g.add(glow);
      g.traverse((x) => (x.renderOrder = 2));
      return addM(g);
    };
  }

  // ---- 2: sprout ring around the base (earth: a ring of rocks lifting off the ground)
  if (L >= 2 && el === 'earth') {
    const n = 3 + L;
    const ring = Array.from({ length: n }, (_, i) => rockOf(i));
    anim.push((t) => ring.forEach((g, i) => {
      const a = (i / n) * 6.28 + rnd[i] * 0.3, s0 = h * (0.09 + rnd[i + 50] * 0.07);
      g.position.set(Math.cos(a) * r, h * (0.05 + 0.1 * (0.5 + 0.5 * Math.sin(t * 1.2 + i * 1.7))), Math.sin(a) * r);
      g.scale.set(s0 * 1.25, s0, s0); g.rotation.set(t * 0.4 + i, t * 0.5 + i, 0);
    }));
  } else if (L >= 2) {
    const n = 3 + L;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd[i] * 0.3, rr = r * 0.95;
      const s = sprite(pillarSheet(el, i % 3 ? A : B, true), h * 0.15, h * (0.34 + L * 0.03) * (0.75 + rnd[i] * 0.5), { fps: 9 });
      s.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    }
  }

  // ---- 3: orbiters
  if (L >= 3) {
    if (el === 'fire') {
      const arcs = [arc(r * 0.95, r * 0.16, 2.4, R[3]), arc(r * 0.85, r * 0.13, 2.0, RB[3])];
      anim.push((t) => arcs.forEach((g, i) => { const k = (t * 0.45 + i * 0.5) % 1; g.position.y = k * h * 1.1; g.rotation.y = t * 4 + i * 3; g.scale.setScalar(1 - k * 0.35); g.visible = k < 0.92; }));
    } else if (el === 'electric') {
      const no = 2 + Math.floor((L - 3) / 2), tail = 6;
      const orbit = (j, t) => { const a = t * 3.2 + j * (6.28 / no), tilt = 0.5 + j * 0.7; return [Math.cos(a) * r * 0.9, h * 0.55 + Math.sin(a) * Math.sin(tilt) * h * 0.3, Math.sin(a) * r * 0.9 * Math.cos(tilt * 0.5)]; };
      swarm(no * tail, cube, (i) => (i % tail === 0 ? R[4] : i % tail < 3 ? R[3] : RB[2]), (i, t, o) => {
        const j = Math.floor(i / tail), q = i % tail;
        o.position.set(...orbit(j, t - q * 0.035)); o.scale.setScalar(h * (q === 0 ? 0.1 : 0.065 - q * 0.008)); o.rotation.set(t * 9, t * 7, 0);
      });
    } else if (el === 'water') {
      const tor = new THREE.TorusGeometry(1, 0.045, 4, 36); disp.push(tor);
      const rings = [0, 1].map((i) => { const m = addM(new THREE.Mesh(tor, basic(i ? RB[3] : R[3]))); m.scale.setScalar(r * (0.95 - i * 0.12)); return m; });
      anim.push((t) => rings.forEach((m, i) => { m.position.y = h * (0.25 + i * 0.4) + Math.sin(t * 2 + i) * h * 0.08; m.rotation.set(Math.PI / 2 + Math.sin(t * 1.6 + i) * 0.25, 0, Math.cos(t * 1.3 + i) * 0.25); }));
    } else if (el === 'wind') {
      const n = 3 + ((L - 3) >> 1);
      const arcs = Array.from({ length: n }, (_, i) => arc(r * (0.6 + 0.55 * (i / n)), r * 0.11, 3.6 - (i % 2) * 0.8, i % 2 ? RB[3] : R[3]));
      anim.push((t) => arcs.forEach((g, i) => { const k = ((i / n) + t * 0.18) % 1; g.position.y = k * h * 1.2; g.scale.setScalar(0.65 + k * 0.6); g.rotation.y = -t * (6 + i) - i; }));
    } else if (el === 'earth') {
      // floating boulders with a glowing magma rim, tumbling slowly round the machine
      const no = 3 + ((L - 3) >> 1);
      const rocks = Array.from({ length: no }, (_, i) => { const g = rockOf(i); g.userData.s = h * (0.17 + rnd[i + 70] * 0.09); return g; });
      anim.push((t) => rocks.forEach((g, i) => { const a = t * 0.55 + (i / no) * 6.28; g.position.set(Math.cos(a) * r * 1.15, h * (0.35 + 0.45 * rnd[i + 80]) + Math.sin(t * 1.3 + i * 2) * h * 0.06, Math.sin(a) * r * 1.02); g.scale.set(g.userData.s * 1.2, g.userData.s, g.userData.s); g.rotation.set(t * 0.6 + i, t * 0.9, t * 0.3); }));
    } else {
      const tor = new THREE.TorusGeometry(1, 0.035, 4, 40); disp.push(tor);
      const rings = [0, 1, 2].slice(0, 2 + (L >= 5)).map((i) => { const m = addM(new THREE.Mesh(tor, basic(i % 2 ? RB[3] : R[3]))); m.scale.setScalar(r * (1 - i * 0.08)); return m; });
      anim.push((t) => rings.forEach((m, i) => { m.position.y = h * 0.55; m.rotation.set(Math.PI / 2 + 0.9 * Math.sin(i * 2.1 + 0.6), t * (0.8 + i * 0.3) + i * 2, 0.5 * Math.cos(i * 1.7)); }));
      const no = 2 + Math.floor((L - 3) / 2), sph = new THREE.IcosahedronGeometry(0.5, 1); disp.push(sph);
      const orbs = Array.from({ length: no }, (_, i) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(sph, basic('#120a1e', { side: THREE.FrontSide })));
        const rim2 = new THREE.Mesh(sph, basic(i % 2 ? RB[3] : R[3], { side: THREE.BackSide })); rim2.scale.setScalar(1.35); g.add(rim2);
        g.traverse((x) => (x.renderOrder = 2));
        return addM(g);
      });
      anim.push((t) => orbs.forEach((g, i) => { const a = -t * 1.4 + (i / no) * 6.28; g.position.set(Math.cos(a) * r * 1.05, h * (0.45 + (i % 2) * 0.3) + Math.sin(t * 2 + i) * h * 0.05, Math.sin(a) * r * 1.05); g.scale.setScalar(h * 0.12 * (1 + 0.15 * Math.sin(t * 5 + i))); }));
    }
  }

  // ---- 5: ground cracks
  let cracksM = null;
  if (L >= 5 || el === 'earth') { // earth: magma cracks are its signature, from REKRUT on
    cracksM = new THREE.MeshBasicMaterial({ map: cracksTex(A), alphaTest: 0.5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    mats.push(cracksM);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cracksM);
    p.renderOrder = 1; p.rotation.x = -Math.PI / 2; p.position.y = 0.04; p.scale.setScalar(r * 1.15);
    obj.add(p);
  }

  // ---- 6: standing pillars either side
  if (L >= 6 && el === 'earth') { // two towers of stacked floating rocks
    for (const sx of [-1, 1]) {
      const stack = Array.from({ length: 4 }, (_, j) => rockOf(j));
      anim.push((t) => stack.forEach((g, j) => {
        const s0 = h * (0.2 - j * 0.03);
        g.position.set(sx * r * 0.8, h * (0.2 + j * 0.36) + Math.sin(t * 1.6 + j + sx) * h * 0.05, -r * 0.25);
        g.scale.set(s0 * 1.2, s0, s0); g.rotation.set(0.3 * j, sx * t * (0.6 + j * 0.25), 0.2);
      }));
    }
  } else if (L >= 6) {
    for (const sx of [-1, 1]) {
      const s = sprite(pillarSheet(el, sx < 0 ? A : B, true), h * (el === 'void' ? 0.3 : 0.5), h * (el === 'void' ? 1.2 : 1.6), { fps: 8, phase: sx < 0 ? 0 : 0.5 });
      s.position.set(sx * r * 0.7, 0, -r * 0.25);
    }
  }

  // ---- 7: halo crown
  if (L >= 7) {
    const m = basic(B, { side: THREE.FrontSide });
    const halo = new THREE.Group();
    const seg = new THREE.BoxGeometry(0.16, 0.08, 0.08), spike = new THREE.BoxGeometry(0.07, 0.22, 0.07);
    disp.push(seg, spike);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const s = new THREE.Mesh(seg, m); s.position.set(Math.cos(a), 0, Math.sin(a)); s.rotation.y = -a; halo.add(s); if (i % 2 === 0) { const k = new THREE.Mesh(spike, m); k.position.set(Math.cos(a), 0.14, Math.sin(a)); halo.add(k); } }
    halo.traverse((x) => (x.renderOrder = 2));
    halo.scale.setScalar(r * 0.42);
    obj.add(halo);
    anim.push((t) => { halo.position.y = h * 1.12 + Math.sin(t * 2) * h * 0.03; halo.rotation.y = t * 0.8; });
  }

  // ---- 8: sky beam
  if (L >= 8) {
    const bm = fin(new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), bm);
    beam.renderOrder = 3; beam.scale.set(r * 0.22, h * 3.2, r * 0.22); beam.position.y = h * 1.6;
    obj.add(beam);
    anim.push((t) => { const k = 0.8 + 0.2 * Math.sin(t * 6); beam.scale.x = beam.scale.z = r * 0.22 * k * (1 + flareV); bm.opacity = 0.22 + 0.25 * flareV; });
  }

  // ---- 4: bursts (pillars erupting + shockwave + flash); flare() fires them at any level
  const pool = el === 'earth' ? [] : Array.from({ length: 7 }, () => { const s = sprite(pillarSheet(el, A), 1, 1, { loop: false }); s.visible = false; return s; });
  // earth bursts: rocks erupt from the ground, fly up and fall back
  const ejecta = el === 'earth' ? Array.from({ length: 10 }, (_, i) => { const g = rockOf(i); g.visible = false; return g; }) : [];
  const shockM = [A, B].map((c) => fin(new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })));
  const shocks = shockM.map((m) => { const x = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), m); x.rotation.x = -Math.PI / 2; x.position.y = 0.08; x.visible = false; x.renderOrder = 3; obj.add(x); return x; });
  const flashM = fin(new THREE.SpriteMaterial({ map: GLOW, color: A, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
  const flash = new THREE.Sprite(flashM); flash.renderOrder = 3; flash.position.y = h * 0.5; obj.add(flash);
  let shockT = -9, shockK = 1, second = -1;
  function burst(k = 1) {
    flareV = Math.max(flareV, Math.min(2, k));
    ejecta.slice(0, Math.min(ejecta.length, Math.round(4 + k * 3))).forEach((g, i) => {
      const a = Math.random() * 6.28, rr = r * (0.6 + Math.random() * 0.4), sp = 0.4 + Math.random() * 0.5;
      g.userData.fly = { t0: now + i * 0.03, x: Math.cos(a) * rr, z: Math.sin(a) * rr, vx: Math.cos(a) * r * sp, vz: Math.sin(a) * r * sp, vy: h * (2.2 + Math.random() * 1.2) * (0.8 + k * 0.2), s: h * (0.07 + Math.random() * 0.08) };
      g.visible = true;
    });
    const n = Math.min(pool.length, Math.round(2 + k * 2 + (L >= 6 ? 1 : 0)));
    for (let i = 0; i < n; i++) {
      const s = pool[i], a = (i / n) * 6.28 + Math.random() * 0.8, rr = r * (0.55 + Math.random() * 0.3);
      s.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      s.scale.set(h * 0.42 * (0.8 + k * 0.25), h * (0.85 + L * 0.07) * (0.8 + k * 0.25), 1);
      s.userData.t0 = now + i * 0.05; s.visible = true;
    }
    shockT = now; shockK = k;
  }
  anim.push((t) => {
    for (const g of ejecta) {
      const F = g.userData.fly;
      if (!g.visible || !F) continue;
      const u = Math.max(0, t - F.t0), y = F.vy * u - 0.5 * h * 7 * u * u;
      if (u > 0.1 && y < -0.05) { g.visible = false; continue; }
      g.position.set(F.x + F.vx * u, Math.max(0, y), F.z + F.vz * u);
      g.scale.setScalar(F.s); g.rotation.set(u * 6, u * 4, 0);
    }
    for (const s of pool) {
      if (!s.visible) continue;
      const f = Math.floor((t - s.userData.t0) * 14);
      if (f >= PN) { s.visible = false; continue; }
      s.material.map.offset.x = Math.max(0, f) / PN;
    }
    shocks.forEach((x, i) => {
      const k = (t - shockT - i * 0.12) / 0.55;
      x.visible = k >= 0 && k < 1;
      if (x.visible) { x.scale.setScalar(r * (0.5 + k * 1.05 * (0.7 + shockK * 0.3))); shockM[i].opacity = (1 - k) * 0.75; }
    });
    flashM.opacity = Math.min(0.9, flareV * 0.55);
    flash.scale.setScalar(r * 2.6 * (0.6 + flareV * 0.4));
    if (second > 0 && t > second) { second = -1; burst(0.6); }
    if (L >= 4 && deadT < 0 && t > nextBurst) {
      burst(L >= 8 ? 1.2 : 0.7 + (L - 4) * 0.12);
      nextBurst = t + Math.max(2.4, 7.5 - (L - 4) * 1.3);
      if (L >= 8) second = t + 0.35;
    }
  });

  // coloured light that tints the machine and the floor (hangar)
  let pl = null;
  if (opts.light) { pl = new THREE.PointLight(A, 0, r * 6, 1.6); pl.position.y = h * 0.4; obj.add(pl); }

  // star sparkles: just a few accents now
  for (let i = 0; i < 1 + (L >> 1); i++) {
    const s = sprite(starSheet(i % 2 ? B : A), h * 0.1, h * 0.1, { loop: false, bottom: false });
    const seed = Math.random() * 10;
    anim.push((t) => {
      const cyc = 0.7, k = ((t + seed) % cyc) / cyc;
      if (k < 0.06 || !s.userData.p) { const a = Math.random() * 6.28, rr = r * (0.4 + Math.random() * 0.45); s.userData.p = [Math.cos(a) * rr, h * (0.2 + Math.random() * 0.9), Math.sin(a) * rr]; }
      s.position.set(...s.userData.p); s.material.map.offset.x = Math.min(4, Math.floor(k * 5)) / 5;
    });
  }

  obj.traverse((o) => { if (o.isMesh && o.geometry) disp.push(o.geometry); });
  return {
    obj, level: L, el,
    animate(t) {
      const dt = lastT == null ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t; now = t;
      flareV = Math.max(0, flareV - dt * 1.4);
      if (deadT >= 0 && t - deadT > 0.8) { obj.visible = false; return; }
      const breath = 0.72 + 0.28 * Math.sin(t * 2.2);
      const flick = weak ? (Math.sin(t * 23) * Math.sin(t * 7.1) > 0.15 ? 0.15 : 0.7) : 1;
      obj.traverse((o) => o.userData.tick?.(t));
      for (const f of anim) f(t);
      glowM.opacity = (0.28 + L * 0.05) * breath * flick + flareV * 0.3;
      if (cracksM) cracksM.color.setScalar(0.55 + 0.45 * breath + flareV * 0.5);
      if (pl) pl.intensity = (0.9 + L * 0.35) * breath * flick + flareV * 6;
    },
    // a burst on demand (skill cast, OVERDRIVE, AURA LAB); k ~0.5..2
    flare(k = 1) { if (deadT < 0) burst(k); },
    setWeak(on) { weak = !!on; },
    // final blow-out, then everything goes dark (the wreck keeps no aura)
    die() { if (deadT >= 0) return; burst(1.8); deadT = now; },
    dispose() { mats.forEach((m) => m.dispose()); disp.forEach((x) => x.dispose?.()); },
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
