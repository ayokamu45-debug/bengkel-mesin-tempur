// v2.4c AURA ACCESSORIES: every grade's aura carries its own display piece, built from energy /
// hologram light (never a hull part). Drawn through the same stencil mask as the aura, so a piece
// that sits behind the machine is hidden where the machine covers it.
//  F baut melayang · E asap panas · D sinyal radio · C drone kecil · B lencana holo · A bintang orbit
//  S cakram surya · SS mahkota duri · SSS naga petir · SSS+ pedang + mahkota es
//  EX sigil orbit · EX+ sayap iblis · GOD sayap arkana + cakram surya   (v2.7: 3D pieces, refs as mood only)
import * as THREE from '../vendor/three.module.js';

export const ACC_NAME = {
  F: 'BAUT MELAYANG', E: 'ASAP PANAS', D: 'SINYAL RADIO', C: 'DRONE PENGAWAL', B: 'LENCANA HOLO', A: 'BINTANG ORBIT',
  S: 'CAKRAM SURYA', SS: 'MAHKOTA DURI', SSS: 'NAGA PETIR', 'SSS+': 'PEDANG + MAHKOTA ES', EX: 'SIGIL ORBIT', 'EX+': 'SAYAP IBLIS', GOD: 'SAYAP ARKANA + CAKRAM SURYA',
};

// ---------------------------------------------------------------- pixel textures (64px, crisp)
const texCache = {};
function pxTex(key, size, draw) {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[key] = t);
}
// ---------------------------------------------------------------- energy shader (feathers, blades)
// One quad per feather / blade, base at y=0, tip at y=1. Bright core, soft fading edge, a pulse of
// light running base -> tip, optional flicker (fire / lightning). Additive.
const ENERGY_VS = `
attribute float aS;
varying vec2 vUv; varying float vS;
void main() {
  vUv = uv; vS = aS;
#ifdef USE_INSTANCING
  vec4 p = instanceMatrix * vec4(position, 1.0);
#else
  vec4 p = vec4(position, 1.0);
#endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const ENERGY_FS = `
uniform vec3 uCore; uniform vec3 uEdge; uniform float uTime; uniform float uOp; uniform float uFlick; uniform float uShape; uniform float uDark;
varying vec2 vUv; varying float vS;
void main() {
  float y = vUv.y, x = abs(vUv.x - 0.5) * 2.0;
  float hw = uShape < 0.5
    ? pow(sin(3.14159 * clamp(y * 0.94 + 0.03, 0.0, 1.0)), 0.55) * (1.0 - 0.25 * y)
    : uShape < 1.5 ? (1.0 - smoothstep(0.7, 1.0, y)) * 0.92 + 0.08
    : pow(sin(3.14159 * clamp(y * 0.9 + 0.05, 0.0, 1.0)), 0.8) * (1.0 - 0.6 * y * y); // 2: sharp plume
  float fl = 1.0 + uFlick * 0.5 * sin(uTime * 21.0 + vS * 37.0 + y * 11.0) * sin(uTime * 7.3 + vS * 13.0);
  hw *= mix(1.0, fl, 0.5);
  float a = smoothstep(hw, hw * 0.45, x);
  if (a < 0.01) discard;
  float core = smoothstep(0.6, 0.0, x / max(hw, 0.001));
  float shaft = smoothstep(0.09, 0.0, x) * (1.0 - y * 0.6);
  float pulse = smoothstep(0.14, 0.0, abs(fract(uTime * 0.45 - vS * 0.7) - y));
  float fade = smoothstep(0.0, 0.06, y);
  if (uDark > 0.5) { // dark plumage: near-black body, glowing rim + vein (normal blending)
    float rim = smoothstep(0.45, 0.95, x / max(hw, 0.001));
    float vein = smoothstep(0.07, 0.0, abs(x - 0.42 * (1.0 - y)));
    vec3 dc = mix(uCore, uEdge * 0.35, y * 0.6) + uEdge * (rim * 0.8 + vein * 0.35 + pulse * 0.3);
    gl_FragColor = vec4(dc, a * fade * uOp);
    return;
  }
  vec3 col = mix(uEdge, uCore, core) + uCore * (shaft * 0.45 + pulse * 0.7);
  gl_FragColor = vec4(col * fl, a * fade * uOp * (0.55 + 0.45 * core));
}`;
function energyMat(fin, core, edge, { flick = 0, shape = 0, op = 1, dark = false } = {}) {
  return fin(new THREE.ShaderMaterial({
    vertexShader: ENERGY_VS, fragmentShader: ENERGY_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false,
    uniforms: { uCore: { value: new THREE.Color(core) }, uEdge: { value: new THREE.Color(edge) }, uTime: { value: 0 }, uOp: { value: op }, uFlick: { value: flick }, uShape: { value: shape }, uDark: { value: dark ? 1 : 0 } },
  }));
}
// soft round glow + soft ring (linear filtered, for halos / crown backlight)
const softTex = (key, draw) => {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  draw(cv.getContext('2d'), 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return (texCache[key] = t);
};
const SOFT = () => softTex('soft', (g, w) => {
  const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, w);
});
// wing styles: colours + flicker + what the wing sheds (motes falling or embers rising).
// dark: near-black plumage with glowing rims (normal blending) · harness: metal shoulder piece + gem eyes
const WING_STYLE = {
  // phoenix: raised V wings; long fiery flight feathers, dark ember-red coverts with glowing rims on top
  flame: { core: '#fff6c0', edge: '#ff8a1a', flick: 0.55, mote: '#ffb040', rise: true, wk: 1.15, phx: true, lift: 0.2, sweep: 0.12, plen: 1.55, clen: [1, 1, 1.9, 1.6], fill: '#c85a10',
    darkIn: { core: '#5a1a0a', edge: '#ff7a1a' } },
  // plate: every feather is a bevelled metal blade with an energy glow behind it
  arcane: { core: '#ffffff', edge: '#8a44ff', flick: 0, mote: '#e8ccff', rise: false, wk: 1, shape: 2, dense: true, plate: { color: '#f2ecff', emissive: '#b89cff' }, harness: { metal: '#4a4058', gem: '#ffd23a' } },
  dark: { core: '#f0c8ff', edge: '#8a1cff', flick: 0, mote: '#c77dff', rise: true, wk: 1, shape: 2, dense: true, plate: { color: '#2a2036', emissive: '#4a1a78' }, harness: { metal: '#c9cedb', gem: '#e070ff' } },
};
// feather layout in wing space (x out, y up, units = wing span): [baseX, baseY, angleDeg, length, width, layer, s]
const featherLayout = (nP, nS, nC, nM = 0) => {
  const out = [], WR = [0.46, 0.4], TIP = [0.6, 0.47];
  for (let i = 0; i < nP; i++) { const s = i / (nP - 1); out.push([WR[0] + (TIP[0] - WR[0]) * s, WR[1] + (TIP[1] - WR[1]) * s, -32 + 62 * s, 0.52 - 0.16 * Math.abs(s - 0.35), 0.16, 0, s]); }
  for (let i = 0; i < nS; i++) { const s = i / (nS - 1); out.push([WR[0] * s, WR[1] * s, -98 + 62 * s, 0.32 + 0.18 * s, 0.19, 1, s]); }
  for (let i = 0; i < nC; i++) { const s = i / (nC - 1); out.push([TIP[0] * s * 0.95, TIP[1] * s * 0.95 - 0.02, -84 + 56 * s, 0.17 + 0.09 * Math.sin(s * Math.PI), 0.22, 2, s]); }
  // marginal coverts: small feathers shingled along the arm's leading edge
  for (let i = 0; i < nM; i++) { const s = i / (nM - 1); out.push([TIP[0] * s * 0.9, TIP[1] * s * 0.9 + 0.01, -72 + 40 * s, 0.11 + 0.04 * Math.sin(s * Math.PI), 0.26, 3, s]); }
  // a little irregularity so the plumage doesn't read as stripes
  return out.map((f, i) => { const j = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1; return [f[0], f[1], f[2] + (j - 0.5) * 9, f[3] * (0.86 + j * 0.28), f[4] * (0.9 + j * 0.2), f[5], f[6]]; });
};
const FEATHERS = featherLayout(9, 10, 9);
// one blade-feather: base at y=0, tip at y=1, a little hooked
let featherGeo = null;
const FEATHER_GEO = () => {
  if (featherGeo) return featherGeo;
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(0.42, 0.14); sh.lineTo(0.5, 0.5); sh.lineTo(0.08, 1); sh.lineTo(-0.3, 0.62); sh.lineTo(-0.4, 0.2); sh.closePath();
  featherGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.05, bevelSegments: 1 });
  featherGeo.translate(0, 0, -0.03);
  return featherGeo;
};
const FEATHERS_DENSE = featherLayout(14, 13, 12);
const FEATHERS_PHX = featherLayout(17, 15, 15, 13);

// small pixel sprites
const CHEVRON = () => pxTex('chev', 32, (g) => {
  g.fillStyle = '#fff';
  for (let k = 0; k < 3; k++) for (let x = 0; x < 13; x++) { const y = 6 + k * 8 + Math.abs(x - 6) * -1 + 6; g.fillRect(9 + x, y, 1, 3); }
  g.fillRect(14, 1, 4, 4);
});
const PUFF = () => pxTex('puff', 16, (g) => {
  const rows = ['.....####.....', '...########...', '..##########..', '.############.', '.############.', '##############', '##############', '.############.', '..##########..', '....######....'];
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') { g.fillStyle = y < 4 ? '#c9d0d6' : '#8a939b'; g.fillRect(x + 1, y + 3, 1, 1); } }));
});

// ---------------------------------------------------------------- the pieces
// ctx: { obj, r, h, R0, C, A, W, glowMat(color, map, props), add(mesh, order), min, camYaw() }
export function makeTrinket(grade, ctx) {
  const { r, h, C, A, W, glowMat, add, min } = ctx;
  const S = min ? 0.6 : 1; // battlefield: pieces smaller (and dimmer, see aura.js)
  const parts = []; // animate callbacks
  const rb = Math.max(r, ctx.R0 * 0.62); // backdrop unit: low wide machines still get a full-size disc behind them
  const o3 = new THREE.Object3D();
  // back mount: always turned away from the viewer, so wings / swords read as "behind" from any camera
  const back = new THREE.Group();
  ctx.obj.add(back);
  // back mount follows the MACHINE's heading (its +z is the front), not the camera: wings and swords
  // stay on the machine's back when the camera orbits, and turn with it in battle
  const fq = new THREE.Quaternion(), oq = new THREE.Quaternion(), fv = new THREE.Vector3();
  parts.push(() => {
    if (!ctx.face) return;
    ctx.face.getWorldQuaternion(fq); ctx.obj.getWorldQuaternion(oq);
    fv.set(0, 0, 1).applyQuaternion(fq).applyQuaternion(oq.invert());
    back.rotation.y = Math.atan2(fv.x, fv.z);
  });
  const solid = (color, map, p = {}) => glowMat(color, map, { blending: THREE.NormalBlending, alphaTest: 0.5, ...p });

  const energies = []; // shader materials that need uTime / uOp each frame
  const energy = (core, edge, o = {}) => { const m = energyMat(ctx.fin, core, edge, o); m.userData.op = o.op ?? 1; energies.push(m); return m; };
  parts.push((t, f) => { for (const m of energies) { m.uniforms.uTime.value = t; m.uniforms.uOp.value = m.userData.op * f; } });
  const quad = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); return g; })();
  const metal = (color, p = {}) => ctx.fin(new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.3, emissive: color, emissiveIntensity: 0.3, flatShading: true, ...p }));
  const take = (m, parent) => { ctx.obj.remove(m); parent.add(m); return m; };

  // ---- wings: every feather is its own energy quad; they ripple from root to tip, the wing flaps,
  //      and it sheds motes (falling light for angels, rising embers / sparks for fire and lightning).
  //      Styles with a harness get an ornate metal shoulder piece + gem eyes and a gem on the spine.
  const wings = (style, span, { pairs = 1, flap = 0.2, speed = 1.5 } = {}) => {
    span *= S * Math.max(1, (rb * 0.8) / r); // low wide machines: wings sized off the footprint too
    const st = WING_STYLE[style];
    const FL = st.phx ? FEATHERS_PHX : st.dense ? FEATHERS_DENSE : FEATHERS;
    // darkIn styles split the feathers: flight feathers lit (additive), coverts dark-plumed on top
    const isDark = (f) => !!st.darkIn && f[5] >= 2;
    const slot = []; let nL = 0, nD = 0;
    FL.forEach((f) => slot.push(isDark(f) ? nD++ : nL++));
    const n = FL.length;
    const wy = h * 0.72;
    for (let p = 0; p < (min ? 1 : pairs); p++) {
      const k = p ? 0.58 : 1, y = p ? h * 0.48 : wy;
      for (const side of [1, -1]) {
        const pivot = new THREE.Group();
        pivot.position.set(side * r * 0.12, y, -r * 0.3);
        const mat = energy(st.core, st.edge, { flick: st.flick, shape: st.shape || 0, dark: st.dark });
        const fg = quad.clone();
        fg.setAttribute('aS', new THREE.InstancedBufferAttribute(Float32Array.from(FL, (f, i) => f[6] * 0.7 + f[5] * 0.13 + i * 0.001), 1));
        const fm = take(add(new THREE.InstancedMesh(fg, mat, nL), 4), pivot);
        const dm = nD ? take(add(new THREE.InstancedMesh(fg, energy(st.darkIn.core, st.darkIn.edge, { shape: 2, dark: true }), nD), 5), pivot) : null;
        const pm = st.plate ? take(add(new THREE.InstancedMesh(FEATHER_GEO(), metal(st.plate.color, { metalness: 0.85, roughness: 0.25, emissive: st.plate.emissive, emissiveIntensity: 0.35 }), n), 5), pivot) : null;
        // the arm: one bright blade from shoulder to wrist tip
        const armM = take(add(new THREE.Mesh(quad, energy(st.dark ? '#ffffff' : st.core, st.edge, { shape: 1, flick: st.flick * 0.5 })), 5), pivot);
        const ax = 0.6 * span * k, ay = 0.47 * span * k * (p ? -0.85 : 1);
        armM.rotation.z = Math.atan2(ay, ax) - Math.PI / 2;
        armM.scale.set(span * (st.dark ? 0.025 : 0.045) * k, Math.hypot(ax, ay), 1);
        if (st.harness && !p) harness(pivot, st.harness, ax, ay, span);
        take(add(wingFill(FL, span, k, p, st.fill || (st.plate ? st.plate.emissive : st.edge)), 3), pivot);
        back.add(pivot);
        parts.push((t) => {
          const a = Math.sin(t * speed + p * 0.9) * flap;
          pivot.rotation.set(0, side * ((st.sweep ?? 0.34) + a), side * (p ? -0.12 : 0.05 + (st.lift || 0) + a * 0.5));
          pivot.scale.set(side, 1, 1);
          for (let i = 0; i < n; i++) {
            const [bx, by, ang, len, w, layer, s] = FL[i];
            const rip = Math.sin(t * speed * 1.6 - s * 3.2 - layer) * 0.07 * (1 + s);
            const A = ((ang + (p ? -18 : 0)) * Math.PI) / 180 * (p ? -1 : 1) + rip;
            o3.position.set(bx * span * k, by * span * k * (p ? -0.85 : 1), layer === 3 ? span * 0.02 : layer === 2 ? span * 0.012 : layer === 1 ? -span * 0.006 : 0);
            o3.rotation.set(0, 0, A - Math.PI / 2);
            o3.scale.set(w * st.wk * span * k * (layer >= 2 && st.clen ? 1.25 : 1), len * span * k * (layer === 0 ? st.plen || 1 : st.clen ? st.clen[layer] : 1), 1);
            o3.updateMatrix(); (isDark(FL[i]) ? dm : fm).setMatrixAt(slot[i], o3.matrix);
            if (pm) {
              o3.position.z += span * 0.01 * (layer + 1);
              o3.scale.set(w * st.wk * span * k * 0.62, len * span * k * 0.9, span * 0.25);
              o3.updateMatrix(); pm.setMatrixAt(i, o3.matrix);
            }
          }
          fm.instanceMatrix.needsUpdate = true;
          if (dm) dm.instanceMatrix.needsUpdate = true;
          if (pm) pm.instanceMatrix.needsUpdate = true;
        });
      }
    }
    if (st.harness) spineGem(st.harness, wy, span);
    motes(st.mote, st.rise, span);
  };
  // the wing's body: a glowing membrane under the feathers, from the root out to the rest-pose
  // feather tips, bright at the root and fading toward the edge
  const wingFill = (FL, span, k, p, color) => {
    const fy = p ? -0.85 : 1;
    const tip = (f) => { const A = ((f[2] + (p ? -18 : 0)) * Math.PI) / 180 * (p ? -1 : 1); return [(f[0] + f[3] * Math.cos(A) * 0.88) * span * k, (f[1] * fy + f[3] * Math.sin(A) * 0.88) * span * k]; };
    const prim = FL.filter((f) => f[5] === 0).reverse(), sec = FL.filter((f) => f[5] === 1).reverse();
    const pts = [[0, 0], [0.46 * span * k, 0.4 * span * k * fy], ...prim.map(tip), ...sec.map(tip)];
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ShapeGeometry(sh);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 4), c = new THREE.Color(color);
    const maxD = span * k * 0.85;
    for (let i = 0; i < pos.count; i++) {
      const d = Math.hypot(pos.getX(i), pos.getY(i)) / maxD;
      col.set([c.r, c.g, c.b, 0.55 * Math.max(0, 1 - d) + 0.08], i * 4);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const m = new THREE.Mesh(geo, glowMat('#ffffff', null, { vertexColors: true, opacity: 0.75 }));
    m.position.z = -span * 0.02;
    parts.push((t, f) => { m.material.opacity = (0.65 + 0.1 * Math.sin(t * 2.2)) * f; });
    return m;
  };
  // ornate shoulder piece riding the wing root: curled metal horn segments, spurs, a glowing gem eye
  const harness = (pivot, { metal: mc, gem }, ax, ay, span) => {
    const m = metal(mc, { emissiveIntensity: 0.18, metalness: 0.85, roughness: 0.25 });
    const dir = new THREE.Vector2(ax, ay).normalize();
    const seg = [[0.02, 0.09, 0.05], [0.11, 0.075, 0.04], [0.19, 0.06, 0.032], [0.26, 0.045, 0.026]];
    seg.forEach(([d, wd, th], i) => {
      const b = take(add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m), 5), pivot);
      b.position.set(dir.x * span * d, dir.y * span * d + span * 0.03 * Math.sin(i * 1.3), span * 0.02);
      b.rotation.z = Math.atan2(dir.y, dir.x) + 0.25 * Math.sin(i * 2.1);
      b.scale.set(span * 0.1, span * wd, span * th);
      const sp = take(add(new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), m), 5), pivot);
      sp.position.set(b.position.x - span * 0.01, b.position.y + span * (wd * 0.5 + 0.03), span * 0.02);
      sp.rotation.z = 0.5 - i * 0.12;
      sp.scale.set(span * 0.012, span * (0.07 - i * 0.01), span * 0.012);
    });
    const eye = take(add(new THREE.Mesh(new THREE.SphereGeometry(span * 0.026, 8, 6), glowMat(gem, null, { side: THREE.FrontSide })), 6), pivot);
    eye.position.set(dir.x * span * 0.12, dir.y * span * 0.12 + span * 0.035, span * 0.05);
  };
  // gem on the spine between the wings, with a small spire and a soft glow
  const spineGem = ({ metal: mc, gem }, y, span) => {
    const m = metal(mc, { emissiveIntensity: 0.18, metalness: 0.85, roughness: 0.25 });
    const g = new THREE.Group(); g.position.set(0, y, -r * 0.28); back.add(g);
    const collar = take(add(new THREE.Mesh(new THREE.TorusGeometry(span * 0.05, span * 0.014, 5, 16), m), 5), g);
    const orb = take(add(new THREE.Mesh(new THREE.SphereGeometry(span * 0.042, 10, 8), metal(gem, { emissiveIntensity: 1.1, metalness: 0.3, roughness: 0.2 })), 6), g);
    orb.position.z = span * 0.01;
    const spire = take(add(new THREE.Mesh(new THREE.ConeGeometry(span * 0.016, span * 0.09, 4), m), 5), g);
    spire.position.y = span * 0.1;
    const glow = take(add(new THREE.Mesh(new THREE.PlaneGeometry(span * 0.5, span * 0.5), glowMat(gem, SOFT())), 3), g);
    collar.position.z = 0;
    parts.push((t, f) => { glow.material.opacity = (0.45 + 0.2 * Math.sin(t * 2.6)) * f; });
  };
  // ---- drifting motes behind the back (shed by wings)
  const motes = (color, rise, span) => {
    const n = min ? 6 : 22;
    const m = take(add(new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), glowMat(color, null, { side: THREE.FrontSide }), n), 5), back);
    const seed = Array.from({ length: n }, (_, i) => [((i * 0.618) % 1) * 2 - 1, (i * 0.377) % 1, 0.5 + ((i * 0.29) % 1) * 0.6]);
    parts.push((t, f) => {
      for (let i = 0; i < n; i++) {
        const [sx, ph, sp] = seed[i], q = (t * sp * 0.35 + ph) % 1;
        const yy = rise ? h * 0.55 + q * h * 0.9 : h * 1.1 - q * h * 1.0;
        o3.position.set(sx * span * 0.9 + Math.sin(t * 1.3 + i) * r * 0.08, yy, -r * 0.4 - (1 - Math.abs(sx)) * r * 0.1);
        o3.rotation.set(t * 2 + i, t * 3 + i, 0);
        o3.scale.setScalar(r * 0.022 * S * Math.sin(q * Math.PI));
        o3.updateMatrix(); m.setMatrixAt(i, o3.matrix);
      }
      m.instanceMatrix.needsUpdate = true; m.material.opacity = f;
    });
  };
  // Every piece below is a small 3D object: a lit metal frame carrying energy blades (same recipe
  // as the floating swords), never a flat picture.
  // crossed pair of energy blades from a point: base at p, pointing along dir (in the group's space)
  const bladeGeo = (() => { const g = quad.clone(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(256).map((_, i) => (i * 0.137) % 1), 1)); return g; })();
  const bladeSet = (n, mat, parent, order = 5) => take(add(new THREE.InstancedMesh(bladeGeo, mat, n * 2), order), parent);
  const UP = new THREE.Vector3(0, 1, 0), tv = new THREE.Vector3(), tq = new THREE.Quaternion(), tq2 = new THREE.Quaternion();
  const setBlade = (im, i, pos, dir, len, wid, roll = 0) => {
    tq.setFromUnitVectors(UP, tv.copy(dir).normalize());
    for (let k = 0; k < 2; k++) {
      o3.position.copy(pos);
      o3.quaternion.copy(tq).multiply(tq2.setFromAxisAngle(UP, roll + k * Math.PI / 2));
      o3.scale.set(wid, len, 1);
      o3.updateMatrix(); im.setMatrixAt(i * 2 + k, o3.matrix);
    }
  };

  // ---- A: BINTANG ORBIT -- six faceted star crystals on a tilted orbit; each is a gem core with four
  //      energy points, spinning on its own axis and flaring in turn
  const starOrbit = (col) => {
    const n = 6;
    const g = new THREE.Group(); ctx.obj.add(g);
    const blades = bladeSet(n * 6, energy('#ffffff', col, { shape: 1 }), g);
    const gems = take(add(new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), metal(col, { metalness: 0.4, roughness: 0.15, emissiveIntensity: 0.8 }), n), 5), g);
    const dirs = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0.7, 0.7, 0], [-0.7, 0.7, 0]].map((d) => new THREE.Vector3(...d));
    const lens = [0.36, 0.3, 0.2, 0.2, 0.09, 0.09];
    const p = new THREE.Vector3(), d = new THREE.Vector3(), spin = new THREE.Quaternion();
    parts.push((t, f) => {
      g.position.y = h * 0.55;
      g.rotation.set(0.38, 0, 0.12);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * 0.45;
        const R = ctx.R0 * 1.02;
        const flare = 1 + 0.6 * Math.max(0, Math.sin(t * 2.2 - i * 1.05)) ** 6;
        const s = rb * S * 1.25 * flare * (0.9 + 0.1 * Math.sin(t * 5 + i));
        const cx = Math.cos(a) * R, cz = Math.sin(a) * R, cy = Math.sin(t * 1.5 + i) * r * 0.06;
        spin.setFromAxisAngle(UP, t * 1.2 + i);
        dirs.forEach((dd, k) => {
          d.copy(dd).applyQuaternion(spin);
          p.set(cx, cy, cz);
          setBlade(blades, i * 6 + k, p, d, s * lens[k], s * (k < 2 ? 0.09 : 0.075), t * 1.2 + i);
        });
        o3.position.set(cx, cy, cz); o3.quaternion.copy(spin); o3.scale.set(s * 0.045, s * 0.075, s * 0.045);
        o3.updateMatrix(); gems.setMatrixAt(i, o3.matrix);
      }
      blades.instanceMatrix.needsUpdate = true; gems.instanceMatrix.needsUpdate = true;
    });
  };

  // ---- S: CAKRAM SURYA -- a gilded double ring standing behind the shoulders, studded with small
  //      spurs, throwing energy rays of alternating length; the rays slowly turn and breathe
  const sunDisc = (col, { k = 1, y = 0.82 } = {}) => {
    const R = rb * 0.62 * S * k;
    const g = new THREE.Group(); back.add(g);
    const gold = metal('#ffc23a', { metalness: 0.85, roughness: 0.22, emissiveIntensity: 0.35 });
    const ring = take(add(new THREE.Mesh(new THREE.TorusGeometry(R, R * 0.05, 6, 48), gold), 4), g);
    const ring2 = take(add(new THREE.Mesh(new THREE.TorusGeometry(R * 0.84, R * 0.022, 4, 48), gold), 4), g);
    const glowRing = take(add(new THREE.Mesh(new THREE.TorusGeometry(R * 0.92, R * 0.012, 3, 48), glowMat('#fff2c0', null)), 5), g);
    const nS = 16;
    const spurs = take(add(new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), gold, nS), 4), g);
    for (let i = 0; i < nS; i++) {
      const a = (i / nS) * Math.PI * 2 + Math.PI / nS;
      o3.position.set(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1, 0);
      o3.quaternion.setFromUnitVectors(UP, tv.set(Math.cos(a), Math.sin(a), 0));
      o3.scale.set(R * 0.04, R * 0.16, R * 0.04);
      o3.updateMatrix(); spurs.setMatrixAt(i, o3.matrix);
    }
    const nR = 12;
    const rays = bladeSet(nR, energy('#ffffff', col, { shape: 1 }), g, 3);
    const gemRing = take(add(new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), metal('#ff5a3a', { emissiveIntensity: 0.9, metalness: 0.3 }), 4), 5), g);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      o3.position.set(Math.cos(a) * R, Math.sin(a) * R, R * 0.06); o3.quaternion.identity(); o3.scale.set(R * 0.07, R * 0.1, R * 0.05);
      o3.updateMatrix(); gemRing.setMatrixAt(i, o3.matrix);
    }
    const p = new THREE.Vector3(), d = new THREE.Vector3();
    parts.push((t, f) => {
      g.position.set(0, Math.max(h * y, R * 1.05), -r * 0.6);
      g.rotation.set(0, 0, Math.sin(t * 0.5) * 0.04);
      for (let i = 0; i < nR; i++) {
        const a = (i / nR) * Math.PI * 2 + t * 0.12 + Math.PI / 2;
        const long = i % 2 === 0, top = i === 0;
        const L = R * (top ? 1.05 : long ? 0.8 : 0.45) * (0.9 + 0.12 * Math.sin(t * 3 + i * 1.7));
        d.set(Math.cos(a), Math.sin(a), 0);
        p.copy(d).multiplyScalar(R * 1.02);
        setBlade(rays, i, p, d, L, R * (long ? 0.13 : 0.09));
      }
      rays.instanceMatrix.needsUpdate = true;
      glowRing.material.opacity = (0.6 + 0.4 * Math.sin(t * 2.5)) * f;
    });
  };

  // ---- SS: MAHKOTA DURI -- two thick braided silver strands, long crystal thorns that catch the
  //      light, a glowing band underneath
  const thornCrown = ({ y = 0.18, rad = 0.72 } = {}) => {
    const g = new THREE.Group(); ctx.obj.add(g);
    const cu = Math.max(r, rb * 0.8), R = cu * rad * S;
    const silver = metal('#b9c2cf', { metalness: 0.95, roughness: 0.18, emissive: '#3a4250', emissiveIntensity: 0.25 });
    const ice = metal('#f4f9ff', { metalness: 0.3, roughness: 0.2, emissive: '#bfe4ff', emissiveIntensity: 0.55 });
    const curves = [0, 1].map((k) => {
      const ph = k * Math.PI;
      const pts = Array.from({ length: 64 }, (_, i) => {
        const a = (i / 64) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * (R + R * 0.06 * Math.sin(5 * a + ph)), R * 0.09 * Math.cos(5 * a + ph), Math.sin(a) * (R + R * 0.06 * Math.sin(5 * a + ph)));
      });
      const cv = new THREE.CatmullRomCurve3(pts, true);
      take(add(new THREE.Mesh(new THREE.TubeGeometry(cv, 128, cu * 0.032 * S, 6, true), silver), 4), g);
      return cv;
    });
    const band = take(add(new THREE.Mesh(new THREE.TorusGeometry(R, cu * 0.012 * S, 3, 48), glowMat(C, null)), 5), g);
    band.rotation.x = Math.PI / 2; band.position.y = -R * 0.12;
    const nT = min ? 14 : 22;
    const th = take(add(new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), ice, nT), 4), g);
    for (let i = 0; i < nT; i++) {
      const u = i / nT + 0.013, cv = curves[i % 2];
      const p0 = cv.getPointAt(u % 1);
      const out = new THREE.Vector3(p0.x, 0, p0.z).normalize();
      const big = i % 4 === 0;
      tv.copy(out).multiplyScalar(big ? 0.35 : 0.8).add(new THREE.Vector3(0, big ? 1 : (i % 3) - 0.8, 0)).normalize();
      const len = cu * S * (big ? 0.3 : 0.12 + ((i * 0.53) % 1) * 0.06);
      o3.position.copy(p0).addScaledVector(tv, len * 0.45);
      o3.quaternion.setFromUnitVectors(UP, tv);
      o3.scale.set(cu * S * (big ? 0.04 : 0.022), len, cu * S * (big ? 0.04 : 0.022));
      o3.updateMatrix(); th.setMatrixAt(i, o3.matrix);
    }
    parts.push((t, f) => {
      g.position.y = h + r * y * S + Math.sin(t * 1.6) * r * 0.03;
      g.rotation.set(0.2 + Math.sin(t * 0.9) * 0.04, t * 0.3, Math.cos(t * 0.8) * 0.04);
      band.material.opacity = (0.6 + 0.4 * Math.sin(t * 3)) * f;
    });
  };

  // ---- SSS: NAGA PETIR -- a lightning dragon coiling round the machine: a forged steel head (horns,
  //      snapping jaw, glowing eyes, energy mane + whiskers), a body of overlapping energy scales with
  //      steel dorsal spines, a finned tail; now and then it calls a bolt down to the ground
  const thunderDragon = () => {
    const N = min ? 24 : 52, nB = min ? 1 : 5, SEG = 7; // v2.11: longer body, more bolts
    const g = new THREE.Group(); ctx.obj.add(g);
    const Rd = ctx.R0 * (min ? 0.92 : 1.12), hs = rb * S * 0.4; // hangar: coil clear of wide hulls / wings
    const bodyMat = energy('#e6f4ff', '#3a7cff', { flick: 0.35, op: min ? 0.3 : 0.42 });
    const body = bladeSet(N, bodyMat, g, 4);
    const halo = bladeSet(N, energy('#9fd0ff', '#1d4dff', { flick: 0.25, op: 0.16 }), g, 3); // soft glow sheath round the body
    const steel = metal('#3a5590', { emissive: '#2a6cff', emissiveIntensity: 0.6, metalness: 0.85, roughness: 0.25 });
    const silver = metal('#dfe9ff', { emissive: '#7fb4ff', emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.2 });
    // armoured body: a hex-prism steel segment inside every energy scale
    const armour = take(add(new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.8, 1, 6), metal('#9db8ea', { emissive: '#2a5cff', emissiveIntensity: 0.5, metalness: 0.8, roughness: 0.25 }), N), 4), g);
    for (let i = 0; i < N; i++) armour.setColorAt(i, new THREE.Color().setScalar(i % 2 ? 0.55 : 1)); // banded plates
    const nF = Math.floor(N / 3);
    const fins = take(add(new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), silver, nF), 4), g);
    // head (local +z = forward, +y = up)
    const head = new THREE.Group(); g.add(head); head.scale.setScalar(min ? 1.35 : 1.8);
    const part = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = take(add(new THREE.Mesh(geo, mat), 4), head); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
    part(new THREE.BoxGeometry(hs * 0.72, hs * 0.46, hs * 0.8), steel, 0, 0, 0);
    const snout = part(new THREE.ConeGeometry(hs * 0.34, hs * 0.95, 4), steel, 0, hs * 0.04, hs * 0.75, Math.PI / 2, 0, Math.PI / 4);
    snout.scale.set(1, 1, 0.62);
    part(new THREE.BoxGeometry(hs * 0.5, hs * 0.08, hs * 0.5), silver, 0, hs * 0.25, hs * 0.1); // brow plate
    const jaw = new THREE.Group(); head.add(jaw); jaw.position.set(0, -hs * 0.2, hs * 0.05);
    const jm = take(add(new THREE.Mesh(new THREE.BoxGeometry(hs * 0.46, hs * 0.1, hs * 0.95), steel), 4), jaw); jm.position.z = hs * 0.45;
    for (const sd of [-1, 1]) {
      part(new THREE.ConeGeometry(hs * 0.09, hs * 1.05, 4), silver, sd * hs * 0.24, hs * 0.38, -hs * 0.42, -1.05, 0, sd * -0.3);
      part(new THREE.ConeGeometry(hs * 0.05, hs * 0.5, 4), silver, sd * hs * 0.38, hs * 0.05, -hs * 0.3, -1.4, 0, sd * -0.9);
      part(new THREE.BoxGeometry(hs * 0.12, hs * 0.07, hs * 0.16), glowMat('#e8f6ff', null), sd * hs * 0.3, hs * 0.13, hs * 0.3);
      for (let k = 0; k < 3; k++) part(new THREE.ConeGeometry(hs * 0.03, hs * 0.14, 4), silver, sd * hs * 0.17, -hs * 0.13, hs * (0.5 + k * 0.17), Math.PI, 0, 0); // fangs
    }
    const mane = bladeSet(7, energy('#ffffff', '#5aa8ff', { shape: 2, flick: 0.5 }), head, 5);
    const whisk = bladeSet(2, energy('#ffffff', '#7cc4ff', { shape: 1, flick: 0.3 }), head, 5);
    const tail = bladeSet(3, energy('#ffffff', '#3a7cff', { shape: 2, flick: 0.4 }), g, 5);
    // lightning: each bolt is a chain of thin blades; a ground flash where it lands
    const bolts = bladeSet(nB * SEG, energy('#ffffff', '#8fd0ff', { shape: 1, flick: 0.9 }), g, 5);
    const flashes = Array.from({ length: nB }, () => { const m = take(add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat('#9ad4ff', SOFT())), 3), g); m.rotation.x = -Math.PI / 2; return m; });
    const strike = Array.from({ length: nB }, (_, i) => ({ at: -9, next: 0.6 + i * 0.7, pts: [] }));
    let pearl = null, pearlCore = null, pearlGlow = null, sky = null, skyB = null;
    if (!min) { // the thunder pearl it chases + a sky bolt that strikes it
      pearl = new THREE.Group(); g.add(pearl);
      pearlCore = take(add(new THREE.Mesh(new THREE.IcosahedronGeometry(hs * 0.2, 0), glowMat('#f2fbff', null)), 5), pearl);
      pearlGlow = take(add(new THREE.Mesh(new THREE.IcosahedronGeometry(hs * 0.3, 1), glowMat('#4f86ff', null, { opacity: 0.25 })), 4), pearl);
      skyB = bladeSet(SEG, energy('#ffffff', '#8fd0ff', { shape: 1, flick: 0.9 }), g, 5);
      sky = { at: -9, next: 1.2, from: new THREE.Vector3() };
    }
    const sp0 = new THREE.Vector3(), sp1 = new THREE.Vector3();
    const P = Array.from({ length: N + 1 }, () => new THREE.Vector3());
    const pos = (sv, t, out) => {
      if (min) { // battlefield: the old low ring
        const a = t * 0.7 - sv * 4.4, rr = Rd * (1 + 0.07 * Math.sin(sv * 9 - t * 3));
        return out.set(Math.cos(a) * rr, h * (0.62 + 0.26 * Math.sin(sv * 6.5 - t * 2.1)) - sv * h * 0.12, Math.sin(a) * rr);
      }
      const a = t * 0.6 - sv * 8.2; // hangar: ~1.3 turns coiling down the machine
      const rr = Rd * (1 + 0.08 * Math.sin(sv * 11 - t * 3)) * (1 - sv * 0.12);
      return out.set(Math.cos(a) * rr, h * (1.15 - sv * 0.95) + h * 0.07 * Math.sin(sv * 12 - t * 2.6), Math.sin(a) * rr);
    };
    const d = new THREE.Vector3(), q = new THREE.Vector3(), m4 = new THREE.Matrix4(), hide = new THREE.Vector3(0, -50, 0);
    parts.push((t, f) => {
      for (let i = 0; i <= N; i++) pos(i / N, t, P[i]);
      for (let i = 0; i < N; i++) {
        const sv = i / N, w = hs * (min ? 1 : 0.62) * (1.05 - 0.8 * sv) * (1 + 0.08 * Math.sin(t * 6 - i)); // hangar: slimmer, longer body
        d.subVectors(P[i], P[i + 1]);
        setBlade(body, i, P[i + 1], d, d.length() * 1.7, w, i * 0.5);
        setBlade(halo, i, P[i + 1], d, d.length() * 1.9, w * 1.7, i * 0.5 + 0.8);
        o3.position.addVectors(P[i], P[i + 1]).multiplyScalar(0.5);
        o3.quaternion.setFromUnitVectors(UP, q.copy(d).normalize());
        o3.scale.set(w * 0.55, d.length() * 1.12, w * 0.55);
        o3.updateMatrix(); armour.setMatrixAt(i, o3.matrix);
      }
      body.instanceMatrix.needsUpdate = true; halo.instanceMatrix.needsUpdate = true; armour.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < nF; k++) { // dorsal spines on every 3rd scale
        const i = k * 3 + 1, sv = i / N;
        q.set(P[i].x, 0, P[i].z).normalize().multiplyScalar(0.35); q.y = 1; q.normalize();
        o3.quaternion.setFromUnitVectors(UP, q);
        const L = hs * (min ? 0.42 : 0.7) * (1 - 0.6 * sv);
        o3.position.copy(P[i]).addScaledVector(q, L * 0.5 + hs * 0.1 * (1 - sv));
        o3.scale.set(hs * 0.06 * (1 - 0.5 * sv), L, hs * 0.1 * (1 - 0.5 * sv));
        o3.updateMatrix(); fins.setMatrixAt(k, o3.matrix);
      }
      fins.instanceMatrix.needsUpdate = true;
      // head rides the front of the body, facing along it
      head.position.copy(P[0]);
      head.quaternion.setFromRotationMatrix(m4.lookAt(P[0], P[1], UP));
      jaw.rotation.x = 0.12 + 0.3 * Math.max(0, Math.sin(t * 1.7)) ** 3;
      for (let k = 0; k < 7; k++) {
        const s0 = (k - 3) / 3;
        q.set(s0 * 0.8, 0.5 + 0.3 * (1 - Math.abs(s0)), -1);
        setBlade(mane, k, d.set(s0 * hs * 0.22, hs * 0.2, -hs * 0.3), q, hs * (0.9 - 0.3 * Math.abs(s0)) * (0.9 + 0.1 * Math.sin(t * 8 + k)), hs * 0.22, k);
      }
      mane.instanceMatrix.needsUpdate = true;
      for (const sd of [-1, 1]) {
        q.set(sd * 0.9, -0.15 + 0.25 * Math.sin(t * 3 + sd), -1);
        setBlade(whisk, sd > 0 ? 1 : 0, d.set(sd * hs * 0.18, -hs * 0.02, hs * 0.85), q, hs * 1.3, hs * 0.08);
      }
      whisk.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < 3; k++) { // tail fan
        d.subVectors(P[N], P[N - 1]).normalize();
        q.set(-d.z, 0, d.x).multiplyScalar((k - 1) * 0.7).add(d).add(tv.set(0, (k === 1 ? 0.3 : 0.1), 0));
        setBlade(tail, k, P[N], q, hs * (k === 1 ? 1.1 : 0.8), hs * 0.3, k);
      }
      tail.instanceMatrix.needsUpdate = true;
      // lightning strikes
      strike.forEach((st, k) => {
        if (t >= st.next) {
          st.at = t; st.next = t + 0.9 + Math.random() * 1.3;
          const o = P[Math.floor(N * (0.2 + Math.random() * 0.6))].clone();
          const end = new THREE.Vector3(o.x * 1.3, 0, o.z * 1.3), len = o.distanceTo(end);
          st.pts = Array.from({ length: SEG + 1 }, (_, j) => {
            const u = j / SEG, p = o.clone().lerp(end, u);
            if (j > 0 && j < SEG) p.add(new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).multiplyScalar(len * 0.32));
            return p;
          });
          flashes[k].position.set(end.x, 0.02, end.z);
        }
        const age = t - st.at, on = age < 0.22 && Math.sin(age * 90) > -0.3;
        for (let j = 0; j < SEG; j++) {
          if (on) { d.subVectors(st.pts[j + 1], st.pts[j]); setBlade(bolts, k * SEG + j, st.pts[j], d, d.length() * 1.08, hs * 0.24, j); }
          else setBlade(bolts, k * SEG + j, hide, UP, 0.0001, 0.0001);
        }
        const fl = Math.max(0, 1 - age / 0.5);
        flashes[k].scale.setScalar(hs * 3.5 * (0.6 + 0.4 * fl));
        flashes[k].material.opacity = fl * 0.9 * f;
      });
      bolts.instanceMatrix.needsUpdate = true;
      if (pearl) {
        pos(-0.06, t, pearl.position);
        pearl.scale.setScalar(0.85 + 0.15 * Math.sin(t * 7));
        pearl.rotation.set(t * 1.3, t * 1.7, 0);
        pearlCore.material.opacity = f;
        if (t >= sky.next) { sky.at = t; sky.next = t + 2.6 + Math.random() * 2; sky.from.set(pearl.position.x * 0.4, h * 3.2, pearl.position.z * 0.4); }
        const age = t - sky.at, on = age < 0.28 && Math.sin(age * 70) > -0.4;
        const jit = (j) => (j > 0 && j < SEG ? Math.sin(j * 12.9 + sky.at * 31) * hs * 0.9 : 0);
        for (let j = 0; j < SEG; j++) {
          if (!on) { setBlade(skyB, j, hide, UP, 0.0001, 0.0001); continue; }
          sp0.copy(sky.from).lerp(pearl.position, j / SEG); sp0.x += jit(j); sp0.z -= jit(j);
          sp1.copy(sky.from).lerp(pearl.position, (j + 1) / SEG); sp1.x += jit(j + 1); sp1.z -= jit(j + 1);
          d.subVectors(sp1, sp0);
          setBlade(skyB, j, sp0, d, d.length() * 1.08, hs * 0.3, j);
        }
        skyB.instanceMatrix.needsUpdate = true;
        const hit = Math.max(0, 1 - age / 0.4);
        pearlGlow.scale.setScalar(1 + hit * 0.4);
        pearlGlow.material.opacity = (0.22 + 0.1 * Math.sin(t * 5) + hit * 0.3) * f;
      }
    });
    if (!min) motes('#9ad8ff', true, r);
    // the dragon is a body in the scene, not a floor effect: drop the stencil cut-out so it passes
    // in front of / behind the machine by depth instead of vanishing where it overlaps it
    g.traverse((o) => { for (const m of [].concat(o.material || [])) m.stencilWrite = false; });
  };

  // ---- EX: SIGIL ORBIT -- three bevelled metal kite blades with glowing cores on a turning ring,
  //      energy leaf blades between them, the whole wheel standing behind the machine
  const sigilWheel = (col) => {
    const R = rb * 0.95 * S;
    const g = new THREE.Group(); back.add(g);
    const wheel = new THREE.Group(); g.add(wheel);
    const steel = metal('#e6f2f4', { metalness: 0.75, roughness: 0.25, emissive: col, emissiveIntensity: 0.45 });
    take(add(new THREE.Mesh(new THREE.TorusGeometry(R * 0.55, R * 0.035, 5, 48), steel), 4), wheel);
    const glowRing = take(add(new THREE.Mesh(new THREE.TorusGeometry(R * 0.66, R * 0.014, 3, 48), glowMat(col, null)), 5), wheel);
    const kite = new THREE.Shape();
    kite.moveTo(0, 0); kite.lineTo(0.16, 0.42); kite.lineTo(0, 1); kite.lineTo(-0.16, 0.42); kite.closePath();
    const hole = new THREE.Path(); hole.moveTo(0, 0.24); hole.lineTo(0.07, 0.44); hole.lineTo(0, 0.74); hole.lineTo(-0.07, 0.44); hole.closePath();
    kite.holes.push(hole);
    const kGeo = new THREE.ExtrudeGeometry(kite, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 1 });
    const cores = bladeSet(3, energy('#ffffff', col, { shape: 1 }), wheel, 5);
    const leaves = bladeSet(6, energy('#ffffff', col, {}), wheel, 4);
    const p = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      const m = take(add(new THREE.Mesh(kGeo, steel), 4), wheel);
      m.position.set(Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, -R * 0.03);
      m.rotation.z = a - Math.PI / 2; m.scale.set(R * 0.9, R * 0.95, R);
      d.set(Math.cos(a), Math.sin(a), 0); p.copy(d).multiplyScalar(R * 0.52);
      setBlade(cores, i, p, d, R * 0.32, R * 0.07);
      for (const sd of [-1, 1]) {
        const b = a + Math.PI / 3 + sd * 0.16;
        d.set(Math.cos(b), Math.sin(b), 0); p.copy(d).multiplyScalar(R * 0.45);
        setBlade(leaves, i * 2 + (sd > 0 ? 1 : 0), p, d, R * 0.5, R * 0.16);
      }
    }
    const hub = take(add(new THREE.Mesh(new THREE.OctahedronGeometry(R * 0.08, 0), metal(col, { emissiveIntensity: 0.9, metalness: 0.3 })), 5), wheel);
    hub.position.z = R * 0.05;
    parts.push((t, f) => {
      g.position.set(0, Math.max(h * 0.62, R * 0.95), -r * 0.6);
      wheel.rotation.z = t * 0.4;
      g.rotation.set(Math.sin(t * 0.6) * 0.12, Math.sin(t * 0.45) * 0.2, 0);
      glowRing.material.opacity = (0.6 + 0.4 * Math.sin(t * 2.4)) * f;
    });
  };
  // ---- ref 5: ice crown -- jagged crystal shards, tall ones at the front and the sides, white glow.
  //      Mounted on the back group so the tall face always looks at the viewer.
  const iceCrown = ({ y = 0.3, rad = 0.42 } = {}) => {
    const g = new THREE.Group(); back.add(g);
    const cu = Math.max(r, rb * 0.8), R = cu * rad * S;
    const ice = metal('#f4f9ff', { metalness: 0.3, roughness: 0.25, emissive: '#bfe4ff', emissiveIntensity: 0.55 });
    const band = take(add(new THREE.Mesh(new THREE.TorusGeometry(R, cu * 0.03 * S, 4, 18), ice), 4), g);
    band.rotation.x = Math.PI / 2;
    const n = 22;
    const sh = take(add(new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 4), ice, n * 2), 4), g);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2; // 0 = facing the viewer
      const da = Math.min(Math.abs(a), Math.abs(a - Math.PI * 2));
      const tall = da < 0.15 ? 0.5 : Math.abs(da - 0.6) < 0.15 ? 0.36 : Math.abs(da - 1.45) < 0.15 ? 0.44 : 0.07 + ((i * 0.41) % 1) * 0.08;
      for (const sub of [0, 1]) {
        const hh = cu * S * tall * (sub ? 0.45 : 1);
        const aa = a + (sub ? 0.09 : 0);
        o3.position.set(Math.sin(aa) * R, hh * 0.5 - cu * 0.02 * S, Math.cos(aa) * R);
        o3.rotation.set(Math.cos(aa) * 0.12, aa, -Math.sin(aa) * 0.12 + (sub ? 0.3 : 0));
        o3.scale.set(cu * S * (sub ? 0.025 : 0.045), hh, cu * S * 0.03);
        o3.updateMatrix(); sh.setMatrixAt(j++, o3.matrix);
      }
    }
    const glow = take(add(new THREE.Mesh(new THREE.PlaneGeometry(R * 3.6, R * 3.6), glowMat('#e8f6ff', SOFT())), 3), g);
    glow.position.set(0, cu * 0.15 * S, -R);
    parts.push((t, f) => {
      g.position.set(0, h + r * y * S + Math.sin(t * 1.4) * r * 0.03, -r * 0.05);
      g.rotation.set(0.22, Math.sin(t * 0.5) * 0.25, 0);
      glow.material.opacity = (0.3 + 0.1 * Math.sin(t * 2.6)) * f;
    });
  };
  // ---- floating swords: energy blades (crossed quads) with a dark metal hilt and a gem pommel,
  //      fanned behind the machine; every few seconds the fan sweeps round
  const swords = (n, color) => {
    const list = [];
    const bladeMat = energy('#ffffff', color, { shape: 1, flick: 0.15 });
    for (let i = 0; i < n; i++) {
      const sw = new THREE.Group();
      const L = r * 0.9 * S;
      for (const ry of [0, Math.PI / 2]) {
        const b = take(add(new THREE.Mesh(quad, bladeMat), 4), sw);
        b.rotation.set(Math.PI, ry, 0); b.scale.set(r * 0.2 * S, L, 1);
      }
      const hilt = metal('#2a1a20', { emissiveIntensity: 0.1 }), goldM = metal('#ffc83a');
      const guard = take(add(new THREE.Mesh(new THREE.BoxGeometry(r * 0.24 * S, r * 0.035 * S, r * 0.05 * S), goldM), 4), sw);
      guard.position.y = r * 0.01 * S;
      const grip = take(add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.018 * S, r * 0.018 * S, r * 0.15 * S, 6), hilt), 4), sw);
      grip.position.y = r * 0.1 * S;
      const pom = take(add(new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.035 * S, 0), glowMat(color, null)), 5), sw);
      pom.position.y = r * 0.2 * S;
      back.add(sw); list.push(sw);
    }
    parts.push((t) => {
      const sweep = Math.max(0, Math.sin(t * 0.5)) ** 8 * Math.PI * 2; // a quick full turn now and then
      list.forEach((sw, i) => {
        const s0 = (i - (n - 1) / 2) / ((n - 1) / 2);
        const a = s0 * 0.85 + Math.sin(t * 0.8) * 0.06;
        sw.position.set(Math.sin(a) * r * 1.25, h * 1.0 + Math.cos(a) * r * 0.45 + Math.sin(t * 2 + i) * r * 0.04, -r * 0.42);
        sw.rotation.set(0, sweep, -a * 0.6);
      });
    });
  };
  // ---- orbiting things (instanced): geometry, count, radius k, height k, size
  const orbit = (geo, n, color, { rad = 1.05, y = 0.5, size = 0.06, spin = 0.8, bob = 0.08 } = {}) => {
    const m = add(new THREE.InstancedMesh(geo, glowMat(color, null, { side: THREE.FrontSide }), n), 4);
    parts.push((t, f) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * spin;
        o3.position.set(Math.cos(a) * ctx.R0 * rad, h * y + Math.sin(t * 2 + i * 2.1) * h * bob, Math.sin(a) * ctx.R0 * rad);
        o3.rotation.set(t * 1.3 + i, t * 2 + i, 0);
        o3.scale.setScalar(r * size * S);
        o3.updateMatrix(); m.setMatrixAt(i, o3.matrix);
      }
      m.instanceMatrix.needsUpdate = true; m.material.opacity = f;
    });
  };
  // ---- drones: small holo craft circling above, blinking light under each
  const drones = (n, color) => {
    const list = [];
    for (let i = 0; i < n; i++) {
      const d = new THREE.Group();
      const hull = add(new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), solid(W, null)), 4);
      hull.scale.set(r * 0.15 * S, r * 0.06 * S, r * 0.15 * S); ctx.obj.remove(hull); d.add(hull);
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.2 * S, r * 0.018 * S, 3, 16), glowMat(color, null)), 4);
      ring.rotation.x = Math.PI / 2; ctx.obj.remove(ring); d.add(ring);
      const led = add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glowMat(color, null)), 4);
      led.scale.setScalar(r * 0.05 * S); led.position.y = -r * 0.08 * S; ctx.obj.remove(led); d.add(led);
      ctx.obj.add(d); list.push({ d, led });
    }
    parts.push((t, f) => list.forEach(({ d, led }, i) => {
      const a = t * 0.9 + (i / n) * Math.PI * 2;
      d.position.set(Math.cos(a) * ctx.R0 * 0.95, h * 0.95 + Math.sin(t * 2.2 + i) * r * 0.08, Math.sin(a) * ctx.R0 * 0.95);
      d.rotation.y = -a; led.material.opacity = (Math.sin(t * 9 + i * 3) > 0 ? 1 : 0.15) * f;
    }));
  };
  // ---- camera-facing sprite card (chevrons, puffs)
  const card = (tex, color, size, normal = false) => {
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(size * S, size * S), normal ? solid(color, tex, { opacity: 1, transparent: true, alphaTest: 0.3 }) : glowMat(color, tex)), 4);
    return m;
  };

  switch (grade) {
    case 'F': orbit(new THREE.CylinderGeometry(0.6, 0.6, 0.7, 6), 4, '#c9d0d6', { rad: 0.85, y: 0.45, size: 0.1, spin: 0.7, bob: 0.08 }); break;
    case 'E': {
      const puffs = Array.from({ length: 5 }, (_, i) => ({ m: card(PUFF(), '#ffffff', r * 0.5, true), ph: i / 5 }));
      parts.push((t, f) => puffs.forEach(({ m, ph }, i) => {
        const p = (t * 0.35 + ph) % 1;
        m.position.set((i % 2 ? 1 : -1) * r * 0.22, h * (0.7 + p * 0.9), -r * 0.35 - p * r * 0.2);
        m.rotation.y = ctx.camYaw(); m.scale.setScalar(0.6 + p * 0.9);
        m.material.opacity = Math.sin(p * Math.PI) * 0.8 * f;
      }));
      break;
    }
    case 'D': {
      const arcs = Array.from({ length: 3 }, (_, i) => {
        const g = new THREE.Group();
        for (const side of [0, Math.PI]) {
          const a = add(new THREE.Mesh(new THREE.RingGeometry(r * (0.18 + i * 0.14) * S, r * (0.23 + i * 0.14) * S, 10, 1, side - 0.7, 1.4), glowMat(C, null)), 4);
          ctx.obj.remove(a); g.add(a);
        }
        g.position.y = h + r * 0.25 * S; ctx.obj.add(g); return g;
      });
      parts.push((t, f) => arcs.forEach((g, i) => {
        g.rotation.y = ctx.camYaw();
        const p = (t * 1.2 - i * 0.33 + 3) % 1;
        g.children.forEach((c) => { c.material.opacity = (p < 0.5 ? 1 : 0.25) * f; });
      }));
      break;
    }
    case 'C': drones(1, A); break;
    case 'B': {
      const m = card(CHEVRON(), C, r * 0.75);
      parts.push((t, f) => { m.position.set(0, h + r * 0.32 * S + Math.sin(t * 2) * r * 0.04, 0); m.rotation.y = ctx.camYaw(); m.material.opacity = (0.8 + 0.2 * Math.sin(t * 4)) * f; });
      break;
    }
    case 'A': starOrbit(C); break;
    case 'S': sunDisc('#ffb21a'); break;
    case 'SS': thornCrown(); break;
    case 'SSS': thunderDragon(); break;
    case 'SSS+': swords(7, C); iceCrown(); break;
    case 'EX': sigilWheel(C); break;
    case 'EX+': wings('dark', r * 1.9, { pairs: 2, speed: 1.4, flap: 0.14 }); break;
    case 'GOD': sunDisc('#ffd36b', { k: 1.25, y: 0.9 }); wings('arcane', r * 2, { pairs: 2, flap: 0.16, speed: 1.2 }); break;
    default: break;
  }
  return { animate: (t, f) => { for (const p of parts) p(t, f); } };
}
