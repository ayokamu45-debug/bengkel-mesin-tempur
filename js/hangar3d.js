// Hangar bay rendered with three.js at low resolution and upscaled with nearest-neighbour
// sampling for a pixel-art look. Built from instanced boxes, small canvas textures,
// additive glow sprites and two particle systems (dust + sparks).
import * as THREE from '../vendor/three.module.js';
import { drawText, measure } from './pixfont.js';
import { buildMecha } from './mecha3d.js';
import { makeAura } from './aura.js';
import { envFor } from './env.js';
import { TIER, WHEELS, WHEEL_INDEX, poolOf } from './data.js?v=10';
import { hemat, onHemat, frameDrawn } from './perf.js';

const PIXEL = 1.5; // CSS px per rendered pixel (v0.9: a bit finer so the machines read better)
const PIXEL_HEMAT = 2.25; // v2.12 MODE HEMAT: ~half the pixels
const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false };

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function texFrom(cv, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  return t;
}
function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  return texFrom(cv, repeat);
}

function noise(ctx, w, h, r, amt, seed) {
  const R = rng(seed);
  for (let i = 0; i < w * h * amt; i++) {
    ctx.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.07)';
    ctx.fillRect(Math.floor(R() * w), Math.floor(R() * h), r, r);
  }
}

const floorTex = () => canvasTex(32, 32, (c, w, h) => {
  c.fillStyle = '#48505a'; c.fillRect(0, 0, w, h);
  noise(c, w, h, 1, 0.12, 7);
  c.fillStyle = '#353b44'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, h);
  c.fillStyle = '#5f6873'; c.fillRect(1, 1, w - 1, 1); c.fillRect(1, 1, 1, h - 1);
  c.fillStyle = '#2b3038';
  for (const [x, y] of [[3, 3], [28, 3], [3, 28], [28, 28]]) c.fillRect(x, y, 1, 1);
  c.fillStyle = '#3e454e';
  for (let i = 0; i < 6; i++) c.fillRect(18, 8 + i * 2, 8, 1);
}, [24, 24]);

const wallTex = () => canvasTex(48, 48, (c, w, h) => {
  c.fillStyle = '#4f5966'; c.fillRect(0, 0, w, h);
  noise(c, w, h, 1, 0.1, 11);
  c.fillStyle = '#66717e'; c.fillRect(0, 0, w, 2); c.fillRect(0, 0, 2, h);
  c.fillStyle = '#353c46'; c.fillRect(0, h - 2, w, 2); c.fillRect(w - 2, 0, 2, h);
  c.fillStyle = '#434c58'; c.fillRect(8, 10, 14, 10); c.fillRect(28, 26, 12, 14);
  c.fillStyle = '#1f8a96'; c.fillRect(0, 40, w, 2); // teal stripe
  c.fillStyle = '#b8452c'; c.fillRect(8, 30, 6, 2);
  c.fillStyle = '#2f3640'; for (let i = 0; i < 4; i++) c.fillRect(30, 8 + i * 3, 10, 1);
}, [10, 6]);

const padTex = (ring = '#e0a526') => canvasTex(96, 96, (c, w) => {
  const r = w / 2;
  c.fillStyle = '#2b3036'; c.fillRect(0, 0, w, w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot(x + 0.5 - r, y + 0.5 - r);
    const a = Math.atan2(y - r, x - r);
    if (d > 40 && d < 46) c.fillStyle = Math.floor((a / Math.PI) * 16 + 32) % 2 ? ring : '#1b1d20';
    else if (d > 27 && d < 28.5) c.fillStyle = '#3fd7ff';
    else if (d < 27) c.fillStyle = (x + y) % 6 === 0 ? '#363c43' : '#30353b';
    else continue;
    c.fillRect(x, y, 1, 1);
  }
});

const hazardTex = () => canvasTex(16, 4, (c) => {
  for (let x = -4; x < 20; x++) for (let y = 0; y < 4; y++) {
    c.fillStyle = Math.floor((x + y) / 4) % 2 ? '#e0a526' : '#1b1d20';
    c.fillRect(x, y, 1, 1);
  }
}, [8, 1]);

const screenTex = (seed) => canvasTex(32, 20, (c, w, h) => {
  const R = rng(seed);
  c.fillStyle = '#071319'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#39e0ff';
  for (let i = 0; i < 5; i++) c.fillRect(2, 3 + i * 3, 4 + Math.floor(R() * 14), 1);
  c.fillStyle = '#5bff9b';
  for (let i = 0; i < 6; i++) { const bh = 2 + Math.floor(R() * 8); c.fillRect(22 + i * 1.5, h - 2 - bh, 1, bh); }
});

const haloTex = () => canvasTex(32, 32, (c, w) => {
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot(x + 0.5 - w / 2, y + 0.5 - w / 2) / (w / 2);
    const a = d < 0.22 ? 0.9 : d < 0.45 ? 0.42 : d < 0.75 ? 0.14 : d < 1 ? 0.05 : 0;
    if (!a) continue;
    c.fillStyle = `rgba(255,255,255,${a})`;
    c.fillRect(x, y, 1, 1);
  }
});

const bannerTex = () => canvasTex(16, 40, (c, w, h) => {
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h - 4);
  for (let x = 0; x < w; x++) { const d = Math.abs(x - 7.5); c.fillRect(x, h - 4, 1, Math.max(0, 4 - Math.floor(d / 2))); }
  c.fillStyle = '#00000055'; c.fillRect(0, 2, w, 2); c.fillRect(0, h - 10, w, 1);
  c.fillStyle = '#ffffffff';
  const star = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '##...##'];
  c.fillStyle = '#1a1a1a';
  star.forEach((row, y) => [...row].forEach((ch, x) => ch === '#' && c.fillRect(4 + x, 12 + y, 1, 1)));
  drawText(c, 'W', 5, 23, 1, '#1a1a1a');
  drawText(c, '3', 5, 31, 1, '#1a1a1a');
});

function textCanvas(text, color, bg, s = 1) {
  const w = (measure(text) + 6) * s;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = 13 * s;
  const c = cv.getContext('2d');
  if (bg) { c.fillStyle = bg; c.fillRect(0, 0, w, 13 * s); c.fillStyle = color; c.fillRect(0, 12 * s, w, s); }
  drawText(c, text, 3 * s, 3 * s, s, color);
  return cv;
}

// ---------------------------------------------------------------------------------------

export function createHangar(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0f1a');
  scene.fog = new THREE.Fog('#0c1322', 30, 82);
  scene.environment = envFor(renderer);
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 180);

  // ---- lights: cool base, coloured neon accents, warm work lights ----
  scene.add(new THREE.HemisphereLight('#a9bfdc', '#21161f', 1.0));
  const sun = new THREE.DirectionalLight('#d6e4ff', 1.1);
  sun.position.set(6, 18, 10);
  scene.add(sun);
  const padLight = new THREE.PointLight('#3fd7ff', 24, 14, 1.5);
  padLight.position.set(0, 1.4, 1);
  scene.add(padLight);
  const keyLight = new THREE.PointLight('#fff1d6', 26, 16, 1.4);
  keyLight.position.set(2, 9, 6);
  scene.add(keyLight);
  const magenta = new THREE.PointLight('#ff2bd6', 30, 22, 1.4);
  magenta.position.set(-12, 6.5, -2);
  scene.add(magenta);
  const cyan = new THREE.PointLight('#22e5ff', 30, 22, 1.4);
  cyan.position.set(12, 6.5, -2);
  scene.add(cyan);
  const backWash = new THREE.PointLight('#ffb36b', 22, 20, 1.4); // warm wash on the blast door
  backWash.position.set(0, 7, -11);
  scene.add(backWash);
  const alarm = new THREE.PointLight('#ff6a1a', 0, 14, 1.5);
  alarm.position.set(0, 10.5, -2.5);
  scene.add(alarm);
  const weldLight = new THREE.PointLight('#bfe6ff', 0, 6, 1.5);
  weldLight.position.set(-19.3, 5.8, -3.6);
  scene.add(weldLight);

  // ---- instanced solid boxes and glowing boxes --------------------------------------
  const solid = [];
  const glow = [];
  const box = (size, pos, color, rot = [0, 0, 0]) => solid.push({ size, pos, color, rot });
  const light = (size, pos, color) => glow.push({ size, pos, color, rot: [0, 0, 0] });
  const beam = (a, b, t, color) => solid.push({ a: new THREE.Vector3(...a), b: new THREE.Vector3(...b), t, color });

  const STEEL = '#8c97a3', STEEL_D = '#5a6573', DARK = '#2e343c', ORANGE = '#e0672a', YELLOW = '#e8b02b';
  const halos = [];
  const halo = haloTex();
  const sprite = (pos, color, size, opacity = 0.8) => {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color, opacity, ...ADD }));
    m.position.set(...pos);
    m.scale.set(size, size, 1);
    scene.add(m);
    halos.push(m);
    return m;
  };

  // v2.5: the hall is much wider/deeper. RX = side wall x, BZ = back wall z, WH = wall height.
  const RX = 22, BZ = -15.8, WH = 26;
  const DOOR_W = 9, DOOR_H = 9.4;

  // Back wall pillars and horizontal ribs, with neon accents; the blast door cuts through the middle.
  for (let x = -21; x <= 21; x += 3) {
    const inDoor = Math.abs(x) < DOOR_W / 2 + 0.4;
    const y0 = inDoor ? DOOR_H + 0.6 : 0;
    box([0.7, WH - y0, 0.6], [x, (WH + y0) / 2, BZ + 0.4], STEEL);
    for (let y = y0 + 1; y < WH; y += 1.2) box([0.9, 0.18, 0.75], [x, y, BZ + 0.45], STEEL_D);
    if (Math.abs(x) >= 6) light([0.12, 7, 0.05], [x + 0.42, 4.5, BZ + 0.75], x < 0 ? '#ff3fb4' : '#2fe0ff');
  }
  for (let y = 3; y < WH; y += 4) {
    if (y < DOOR_H + 0.6) for (const sx of [-1, 1]) box([RX - DOOR_W / 2 - 0.6, 0.35, 0.4], [sx * (RX + DOOR_W / 2 + 0.6) / 2, y, BZ + 0.3], STEEL_D);
    else box([2 * RX, 0.35, 0.4], [0, y, BZ + 0.3], STEEL_D);
  }

  // Blast door: two heavy leaves, cracked open with warm light leaking through.
  const DZ = BZ + 0.55;
  for (const sx of [-1, 1]) {
    const cx = sx * (DOOR_W / 4 + 0.08);
    box([DOOR_W / 2 - 0.1, DOOR_H, 0.5], [cx, DOOR_H / 2, DZ], '#4a5360');
    for (let y = 1.2; y < DOOR_H; y += 1.6) box([DOOR_W / 2 - 0.5, 0.22, 0.12], [cx, y, DZ + 0.3], STEEL_D);
    for (let i = 0; i < 6; i++) box([0.5, 0.9, 0.08], [cx - sx * 1.6 + sx * i * 0.66, 0.6, DZ + 0.3], i % 2 ? '#1b1d20' : YELLOW, [0, 0, sx * 0.6]);
    box([0.9, DOOR_H + 1.2, 1.1], [sx * (DOOR_W / 2 + 0.5), (DOOR_H + 1.2) / 2, DZ + 0.1], YELLOW);
    light([0.1, 0.1, 0.1], [sx * (DOOR_W / 2 + 0.5), DOOR_H + 0.3, DZ + 0.7], '#ff3030');
  }
  box([DOOR_W + 2, 1.1, 1.1], [0, DOOR_H + 0.6, DZ + 0.1], YELLOW);
  box([DOOR_W + 2.2, 0.25, 1.2], [0, DOOR_H + 1.25, DZ + 0.1], DARK);
  light([0.14, DOOR_H - 0.2, 0.08], [0, DOOR_H / 2, DZ + 0.2], '#ffc27a');
  sprite([0, DOOR_H / 2, DZ + 0.6], '#ff9a4a', 6, 0.3);
  sprite([0, 0.4, DZ + 1.2], '#ffb36b', 5, 0.35);

  // Lattice towers in the back corners, with blinking tops.
  const tower = (cx, cz) => {
    const s = 0.9, H = 22;
    const corners = [[-s, -s], [s, -s], [s, s], [-s, s]];
    for (const [dx, dz] of corners) beam([cx + dx, 0, cz + dz], [cx + dx, H, cz + dz], 0.22, STEEL);
    for (let y = 0; y < H; y += 2.2) {
      for (let i = 0; i < 4; i++) {
        const [x1, z1] = corners[i], [x2, z2] = corners[(i + 1) % 4];
        beam([cx + x1, y, cz + z1], [cx + x2, y, cz + z2], 0.12, STEEL);
        beam([cx + x1, y, cz + z1], [cx + x2, y + 2.2, cz + z2], 0.09, STEEL_D);
      }
    }
  };
  const blinkers = [];
  for (const side of [-1, 1]) for (const z of [-12.5, -7.6]) {
    tower(side * 17, z);
    blinkers.push(sprite([side * 17, 22.3, z], '#ff3030', 1.6, 0.9));
  }

  // Gantry portal behind the pad (v2.5: wider, deeper and taller so auras/accessories have room).
  const GX = 7.4, GZ = -6.6, GY = 11.6;
  for (const side of [-1, 1]) {
    const x = side * GX;
    box([1.2, GY, 1.4], [x, GY / 2, GZ], '#4a5360');
    box([1.6, 0.5, 2], [x, 0.25, GZ], DARK);
    beam([x + side * 0.1, 0.6, GZ + 0.9], [x - side * 1.8, 7.6, GZ + 0.7], 0.44, ORANGE);
    beam([x + side * 0.1, 0.6, GZ - 0.9], [x - side * 1.8, 7.6, GZ - 0.7], 0.44, ORANGE);
    box([0.5, 1.2, 0.2], [x, 8.8, GZ + 0.72], ORANGE);
    light([0.12, 2.6, 0.05], [x - side * 0.5, 5.6, GZ + 0.72], '#8fd8ff');
  }
  box([2 * GX + 1.2, 1.4, 2], [0, GY + 0.3, GZ], '#4a5360');
  box([2 * GX + 1.6, 0.4, 2.3], [0, GY + 1.1, GZ], DARK);
  light([2 * GX - 2, 0.12, 0.3], [0, GY - 0.44, GZ + 0.8], '#fff1d6');
  light([2 * GX - 2, 0.12, 0.3], [0, GY - 0.44, GZ - 0.7], '#fff1d6');
  for (let x = -6; x <= 6; x += 2) light([0.5, 0.25, 0.05], [x, GY + 0.4, GZ + 1.02], '#8fd8ff');

  // Catwalks at two levels along both side walls, neon edge strips (magenta left, cyan right),
  // and a bridge across the back at the upper level.
  const CZ0 = -14.6, CZ1 = 3;
  for (const side of [-1, 1]) for (const y of [4.6, 9.6]) {
    const xIn = side * 18.8, xOut = side * (RX - 0.4); // along the walls, clear of the side bays
    box([Math.abs(xOut - xIn), 0.22, CZ1 - CZ0], [(xIn + xOut) / 2, y, (CZ0 + CZ1) / 2], STEEL_D);
    light([0.08, 0.08, CZ1 - CZ0], [xIn, y - 0.14, (CZ0 + CZ1) / 2], side < 0 ? '#ff3fb4' : '#2fe0ff');
    box([Math.abs(xOut - xIn), 0.3, 0.2], [(xIn + xOut) / 2, y - 0.25, CZ1], DARK);
    for (let z = CZ0; z <= CZ1; z += 1.4) {
      beam([xIn, y, z], [xIn, y + 1.05, z], 0.07, '#c9cfd4');
      box([0.12, 0.08, 0.12], [xIn, y + 1.08, z], YELLOW);
    }
    beam([xIn, y + 1.05, CZ0], [xIn, y + 1.05, CZ1], 0.07, '#c9cfd4');
    beam([xIn, y + 0.55, CZ0], [xIn, y + 0.55, CZ1], 0.05, '#c9cfd4');
    for (let z = CZ0 + 1; z <= CZ1 - 1; z += 3) box([0.5, 0.8, 0.4], [side * (RX - 1.1), y + 0.5, z], '#a0a7ad');
    // support struts under the deck
    for (let z = CZ0 + 0.6; z <= CZ1; z += 4.4) beam([xIn, 0, z], [xIn, y, z], 0.16, STEEL_D);
  }
  box([37.6, 0.22, 2], [0, 9.6, -13.4], STEEL_D);
  light([37.6, 0.08, 0.08], [0, 9.46, -12.4], '#ffb36b');
  beam([-18.8, 10.65, -12.4], [18.8, 10.65, -12.4], 0.07, '#c9cfd4');
  beam([-18.8, 10.15, -12.4], [18.8, 10.15, -12.4], 0.05, '#c9cfd4');
  for (let x = -18.4; x <= 18.4; x += 1.4) beam([x, 9.6, -12.4], [x, 10.65, -12.4], 0.07, '#c9cfd4');

  // Roof trusses.
  for (let z = -12.5; z <= 9.5; z += 5.5) {
    box([2 * RX, 0.45, 0.45], [0, 19.2, z], STEEL_D);
    box([2 * RX, 0.3, 0.3], [0, 17.6, z], STEEL_D);
    for (let x = -RX + 1; x <= RX - 1; x += 4.5) {
      beam([x, 17.6, z], [x + 2.25, 19.2, z], 0.16, STEEL_D);
      beam([x + 2.25, 19.2, z], [x + 4.5, 17.6, z], 0.16, STEEL_D);
    }
  }

  // Overhead crane, rails along the side walls.
  for (const sx of [-1, 1]) box([0.6, 0.5, 26], [sx * (RX - 1.5), 14.4, -3], '#4a5360');
  box([2 * RX - 3, 0.7, 0.9], [0, 14, -1], YELLOW);
  box([2 * RX - 3, 0.2, 1.2], [0, 13.55, -1], '#9a7718');
  for (let x = -18; x <= 18; x += 2) box([0.14, 0.7, 0.92], [x, 14, -1], '#1b1d20');
  const trolley = new THREE.Group();
  scene.add(trolley);

  // Ceiling lights with glow and soft light cones.
  const coneGeo = new THREE.CylinderGeometry(0.4, 2.6, 13, 12, 1, true);
  for (let z = -13; z <= 7; z += 5) for (let x = -15; x <= 15; x += 5) {
    light([1.6, 0.15, 0.5], [x, 17.3, z], '#fdf6e3');
    sprite([x, 17.1, z], '#fff1d6', 2.4, 0.5);
    if ((z === -3 || z === 7) && Math.abs(x) <= 10) {
      const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: '#ffe7b8', opacity: 0.04, side: THREE.DoubleSide, ...ADD }));
      cone.position.set(x, 10.6, z);
      scene.add(cone);
    }
  }

  // Side wall bracing and wall lamps.
  for (const sx of [-1, 1]) {
    for (let z = BZ + 2.5; z <= 10; z += 4.5) {
      box([0.5, WH, 0.6], [sx * (RX - 0.3), WH / 2, z], STEEL);
      light([0.05, 4, 0.12], [sx * (RX - 0.6), 2.6, z + 0.45], sx < 0 ? '#ff3fb4' : '#2fe0ff');
    }
    for (let y = 2; y < WH; y += 5) box([0.4, 0.3, 30], [sx * (RX - 0.25), y, -1], STEEL_D);
  }

  // Floor: orange lanes, cyan guide lines, hazard edge.
  for (const side of [-1, 1]) {
    box([0.35, 0.02, 34], [side * 6.3, 0.01, -2], ORANGE);
    box([0.12, 0.02, 34], [side * 5.8, 0.01, -2], ORANGE);
    light([0.08, 0.02, 6], [side * 2.4, 0.02, 9], '#2fe0ff');
    light([0.08, 0.02, 10], [side * 0.6, 0.02, -9.5], '#ffb36b'); // lead-in from the blast door
  }

  // Side service bays (BAY 01 / BAY 03): smaller pads, mini gantry, robot service arms.
  const SB = 15;
  const sideRing = new THREE.MeshBasicMaterial({ color: '#e0a526', toneMapped: false });
  const arms = [];
  for (const sx of [-1, 1]) {
    const cx = sx * SB, cz = -1.5;
    // bay outline
    for (const [w, d, x, z] of [[6.4, 0.25, cx, cz - 3.2], [6.4, 0.25, cx, cz + 3.2], [0.25, 6.4, cx - 3.2, cz], [0.25, 6.4, cx + 3.2, cz]]) box([w, 0.02, d], [x, 0.012, z], YELLOW);
    // mini gantry
    for (const dx of [-2.6, 2.6]) {
      box([0.6, 7, 0.7], [cx + dx, 3.5, cz - 2.6], '#4a5360');
      light([0.08, 2, 0.05], [cx + dx, 3.6, cz - 2.22], sx < 0 ? '#ff3fb4' : '#2fe0ff');
    }
    box([6, 0.9, 1.1], [cx, 7.2, cz - 2.6], '#4a5360');
    light([5, 0.1, 0.2], [cx, 6.72, cz - 2.1], '#fff1d6');
    // fuel/power lines
    beam([cx - 2.6, 0.3, cz - 2.2], [cx - 0.8, 0.06, cz - 0.6], 0.14, '#1b1f23');
    beam([cx + 2.6, 0.3, cz - 2.2], [cx + 0.9, 0.06, cz - 0.4], 0.14, '#1b1f23');
    // tool carts
    box([1.2, 0.9, 0.6], [cx + sx * 3.9, 0.5, cz + 1.2], '#a3262c');
    box([1.25, 0.06, 0.65], [cx + sx * 3.9, 0.98, cz + 1.2], '#1c1f24');
  }

  // Crates, barrels and a forklift, pushed out to the walls.
  const crates = [
    [-16.4, 0.45, 5.2, 0.9, YELLOW], [-16.4, 0.45, 6.3, 0.9, '#56683a'], [-16.3, 1.3, 5.7, 0.8, YELLOW], [-15.2, 0.45, 6.0, 0.9, '#56683a'],
    [16.6, 0.4, 6.6, 0.8, '#56683a'], [16.6, 1.2, 6.6, 0.8, YELLOW], [15.5, 0.4, 7.2, 0.8, YELLOW],
    [8.2, 0.35, -13.6, 0.7, YELLOW], [-8.2, 0.35, -13.6, 0.7, '#56683a'], [-9.3, 0.35, -13.8, 0.7, YELLOW], [-8.8, 1.05, -13.7, 0.7, '#56683a'],
    [16.8, 0.5, -10, 1, '#56683a'], [16.8, 1.5, -10, 1, '#56683a'], [15.5, 0.5, -10.2, 1, YELLOW],
  ];
  for (const [x, y, z, s, col] of crates) {
    box([s * 1.3, s, s], [x, y, z], col);
    box([s * 1.32, 0.08, s * 1.02], [x, y + s * 0.2, z], '#3b3a2a');
  }
  for (const [x, z, col] of [[-8.4, 7.4, '#2f6db3'], [-7.7, 7.9, '#b8322c'], [16.6, 3.2, '#b8322c'], [17.2, 2.6, '#2f6db3'], [-17, -7, '#b8322c'], [-17.4, -6.2, '#b8322c'], [-16.6, -6.4, '#2f6db3']]) {
    beam([x, 0, z], [x, 1.1, z], 0.6, col);
    box([0.62, 0.06, 0.62], [x, 0.75, z], '#1c1f24');
  }
  { // forklift
    const fx = -9.6, fz = 6.4;
    box([1.3, 0.8, 2], [fx, 0.6, fz], YELLOW, [0, 0.5, 0]);
    box([1.1, 0.9, 0.9], [fx + 0.2, 1.45, fz + 0.2], DARK, [0, 0.5, 0]);
    beam([fx + 0.55, 0.2, fz - 0.95], [fx + 0.55, 2.6, fz - 0.95], 0.12, '#3b3f44');
    beam([fx - 0.25, 0.2, fz - 1.35], [fx - 0.25, 2.6, fz - 1.35], 0.12, '#3b3f44');
    box([1, 0.08, 1.3], [fx - 0.6, 0.2, fz - 1.8], '#3b3f44', [0, 0.5, 0]);
    for (const [dx, dz] of [[-0.55, -0.45], [0.35, 0.95], [0.75, -0.2], [-0.15, 1.2]]) box([0.25, 0.45, 0.45], [fx + dx, 0.22, fz + dz], '#1b1d20', [0, 0.5, 0]);
  }
  for (const x of [-4.6, 4.6]) {
    box([0.5, 0.25, 0.4], [x, 0.15, 5.2], DARK);
    light([0.36, 0.2, 0.06], [x, 0.22, 4.98], '#ffffff');
    sprite([x, 0.4, 4.9], '#ffe7b8', 1.4, 0.6);
  }

  // Console desks with screens (front right + front left).
  for (const sx of [1, -1]) {
    box([2.6, 0.9, 0.9], [sx * 8.4, 0.45, 3.6], '#3a4148', [0, -sx * 0.35, 0]);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.68), new THREE.MeshBasicMaterial({ map: screenTex(3 + i + (sx < 0 ? 4 : 0)), toneMapped: false }));
      m.position.set(sx * (7.92 + i * 1.0), 1.35, 3.35 + i * 0.36);
      m.rotation.y = -sx * 0.35;
      scene.add(m);
      box([1.12, 0.75, 0.08], [m.position.x, 1.35, m.position.z - 0.06], '#22272c', [0, -sx * 0.35, 0]);
    }
  }

  // Workers.
  const workers = [];
  const workerSpots = [[7.7, 0, 4.6, 2.6], [-3.4, 0, 6.2, 0.4], [-19.6, 4.72, -4, 1.4], [19.6, 9.72, -7, -1.6], [-6.4, 0, -3.2, 0.9],
    [15 - 3.4, 0, 2.4, -0.8], [-15 + 3.6, 0, 1.2, 0.9], [2.4, 9.72, -13.2, 0.2], [-9.2, 0, 5.2, 2.2], [19.8, 4.72, -9, -1.2]];
  const wMat = new THREE.MeshLambertMaterial({ color: '#e07a2f', flatShading: true });
  const hMat = new THREE.MeshLambertMaterial({ color: '#f0c419', flatShading: true });
  for (const [x, y, z, ry] of workerSpots) {
    const g = new THREE.Group();
    const bodyM = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.24), wMat);
    bodyM.position.y = 0.48;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), hMat);
    head.position.y = 1.08;
    g.add(bodyM, head);
    g.position.set(x, y, z);
    g.rotation.y = ry;
    scene.add(g);
    workers.push(g);
  }

  // ---- build instanced meshes --------------------------------------------------------
  const tmp = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const place = (list, mesh) => {
    list.forEach((b, i) => {
      if (b.a) {
        const d = b.b.clone().sub(b.a);
        tmp.position.copy(b.a).addScaledVector(d, 0.5);
        tmp.quaternion.setFromUnitVectors(up, d.clone().normalize());
        tmp.scale.set(b.t, d.length(), b.t);
      } else {
        tmp.position.set(...b.pos);
        tmp.rotation.set(...b.rot);
        tmp.scale.set(...b.size);
      }
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
      mesh.setColorAt(i, new THREE.Color(b.color.slice(0, 7)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  };
  place(solid, new THREE.InstancedMesh(unitBox, new THREE.MeshLambertMaterial({ flatShading: true }), solid.length));
  place(glow, new THREE.InstancedMesh(unitBox, new THREE.MeshBasicMaterial({ toneMapped: false }), glow.length));

  // Trolley.
  const tMat = new THREE.MeshLambertMaterial({ color: '#3a4046', flatShading: true });
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1.6), tMat);
  tBody.position.y = 13.3;
  const cable = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.5, 0.05), new THREE.MeshBasicMaterial({ color: '#1b1f23' }));
  cable.position.y = 10.8;
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.4), new THREE.MeshLambertMaterial({ color: YELLOW, flatShading: true }));
  hook.position.y = 8.4;
  const hookLamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.2), new THREE.MeshBasicMaterial({ color: '#ff3030' }));
  hookLamp.position.y = 8.1;
  trolley.add(tBody, cable, hook, hookLamp);
  trolley.position.z = -1;

  // Floor, walls.
  const fTex = floorTex(); fTex.repeat.set(40, 40);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ map: fTex }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const bTex = wallTex(); bTex.repeat.set(16, 7);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX + 4, WH), new THREE.MeshLambertMaterial({ map: bTex }));
  wall.position.set(0, WH / 2, BZ);
  scene.add(wall);
  for (const sx of [-1, 1]) {
    const sTex = wallTex(); sTex.repeat.set(16, 7);
    const side = new THREE.Mesh(new THREE.PlaneGeometry(48, WH), new THREE.MeshLambertMaterial({ map: sTex, color: '#c8ccd0' }));
    side.position.set(sx * RX, WH / 2, BZ + 24);
    side.rotation.y = -sx * Math.PI / 2;
    scene.add(side);
  }
  const hz = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.6), new THREE.MeshLambertMaterial({ map: hazardTex() }));
  hz.rotation.x = -Math.PI / 2;
  hz.position.set(0, 0.015, 6.8); hz.scale.x = 1.35;
  scene.add(hz);
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.95), new THREE.MeshBasicMaterial({ map: texFrom(textCanvas('BAY 02', '#ffd36b', '#1a1408')), toneMapped: false }));
  bay.position.set(0, GY + 0.3, GZ + 1.02);
  scene.add(bay);

  // War-room screen on the back wall: pixel world map, blinking front lines, missile arcs.
  const mapCv = document.createElement('canvas');
  mapCv.width = 80; mapCv.height = 44;
  const mapTex = texFrom(mapCv);
  const LAND = [[16, 17, 10, 6], [23, 32, 4, 7], [40, 15, 5, 4], [43, 28, 5, 8], [57, 16, 13, 7], [66, 34, 5, 3]];
  const landMask = [];
  { const R = rng(5); for (let y = 0; y < 44; y++) for (let x = 0; x < 80; x++) {
    if (LAND.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 - R() * 0.25)) landMask.push([x, y]);
  } }
  const BLIPS = [[18, 16], [42, 14], [60, 15], [45, 30], [24, 33], [66, 33], [52, 20]];
  function drawMap(t) {
    const c = mapCv.getContext('2d');
    c.fillStyle = '#05141a'; c.fillRect(0, 0, 80, 44);
    c.fillStyle = '#0b2630';
    for (let x = 0; x < 80; x += 8) c.fillRect(x, 0, 1, 44);
    for (let y = 2; y < 44; y += 8) c.fillRect(0, y, 80, 1);
    c.fillStyle = '#1f7f8c';
    for (const [x, y] of landMask) c.fillRect(x, y, 1, 1);
    const sweep = Math.floor((t * 22) % 80);
    c.fillStyle = '#45e3ff55'; c.fillRect(sweep, 0, 1, 44);
    BLIPS.forEach(([x, y], i) => {
      if ((t * 2 + i * 0.37) % 1 < 0.6) { c.fillStyle = '#ff4060'; c.fillRect(x - 1, y - 1, 3, 3); }
    });
    for (let k = 0; k < 2; k++) { // missile arcs
      const [a, b] = [BLIPS[(k * 3) % BLIPS.length], BLIPS[(k * 3 + 2) % BLIPS.length]];
      const p = (t * 0.35 + k * 0.5) % 1;
      for (let s = 0; s <= p; s += 0.04) {
        const x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s - Math.sin(s * Math.PI) * 9;
        c.fillStyle = s > p - 0.05 ? '#ffd34a' : '#ff8a3c88';
        c.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
    drawText(c, 'PERANG DUNIA III', 2, 2, 1, '#ff5470');
    if (t % 1 < 0.6) drawText(c, 'DEFCON 1', 80 - measure('DEFCON 1') - 2, 36, 1, '#ffd34a');
    mapTex.needsUpdate = true;
  }
  drawMap(0);
  const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 5.5), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false }));
  mapMesh.scale.setScalar(1.25);
  mapMesh.position.set(0, 16.4, BZ + 1.2); // in front of the wall pillars
  scene.add(mapMesh);
  const mapFrame = new THREE.Mesh(new THREE.BoxGeometry(13.2, 7.5, 0.3), new THREE.MeshLambertMaterial({ color: DARK }));
  mapFrame.position.set(0, 16.4, BZ + 1.0);
  scene.add(mapFrame);
  sprite([0, 16.4, BZ + 1.4], '#2fe0ff', 16, 0.12);
  // Bay labels: the blast door + the two side bays.
  const label = (text, col, bg, w, pos, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 13 / (measure(text) + 6)), new THREE.MeshBasicMaterial({ map: texFrom(textCanvas(text, col, bg)), toneMapped: false }));
    m.position.set(...pos);
    m.rotation.y = ry;
    scene.add(m);
  };
  label('GERBANG A', '#ffd36b', '#1a1408', 4.4, [0, DOOR_H + 0.6, DZ + 0.68]);
  label('BAY 01', '#ff8ad8', '#1a0816', 3.4, [-SB, 7.2, -1.5 - 2.6 + 0.56]);
  label('BAY 03', '#8af0ff', '#08161a', 3.4, [SB, 7.2, -1.5 - 2.6 + 0.56]);

  // Faction banners hanging on the back wall (tinted by the current unit's faction).
  const bannerMat = new THREE.MeshLambertMaterial({ map: bannerTex(), transparent: true, alphaTest: 0.5, color: '#a3262c', side: THREE.DoubleSide });
  const bannerRod = new THREE.MeshLambertMaterial({ color: DARK });
  for (const x of [-15.5, -9.2, 9.2, 15.5]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 5.2), bannerMat);
    b.position.set(x, 15.3, BZ + 1.0);
    scene.add(b);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.15, 0.15), bannerRod);
    rod.position.set(x, 17.95, BZ + 1.0);
    scene.add(rod);
  }

  // Rotating warning beacons on top of the gantry.
  const beacons = [];
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ff7a1a', opacity: 0.32, side: THREE.DoubleSide, ...ADD });
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * GX, GY + 1.6, GZ);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.4), new THREE.MeshBasicMaterial({ color: '#ff8a2a', toneMapped: false })));
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.6), beamMat);
    sweep.position.x = 2;
    g.add(sweep);
    scene.add(g);
    beacons.push(g);
    sprite([side * GX, GY + 1.6, GZ], '#ff8a2a', 2.2, 0.7);
  }

  // ---- showcase pad -------------------------------------------------------------------
  const ringMat = new THREE.MeshBasicMaterial({ color: '#3fd7ff', toneMapped: false });
  const PADS = [{ x: 0, z: 0, r: 4.4, s: 1, ry: 0 }];
  const padSide = new THREE.MeshLambertMaterial({ color: '#2f343a', flatShading: true });
  const padTop = new THREE.MeshLambertMaterial({ map: padTex() });
  for (const p of PADS) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r + 0.15, 0.3, 32), [padSide, padTop, padSide]);
    pad.position.set(p.x, 0.15, p.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.08, 0.06, 4, 48), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(p.x, 0.31, p.z);
    scene.add(pad, ring);
    p.holder = new THREE.Group();
    p.holder.position.set(p.x, 0.3, p.z);
    p.holder.rotation.y = p.ry;
    p.holder.scale.setScalar(p.s);
    scene.add(p.holder);
    p.mech = null;
    p.plate = null;
  }
  // Side bay pads (empty, on standby) and their robot service arms.
  const armMat = new THREE.MeshLambertMaterial({ color: ORANGE, flatShading: true });
  const armDark = new THREE.MeshLambertMaterial({ color: '#3a4046', flatShading: true });
  const tipMat = new THREE.MeshBasicMaterial({ color: '#9fe3ff', toneMapped: false });
  for (const sx of [-1, 1]) {
    const cx = sx * SB, cz = -1.5;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.24, 20), [padSide, padTop, padSide]);
    pad.position.set(cx, 0.12, cz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.04, 4, 28), sideRing);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 0.25, cz);
    scene.add(pad, ring);
    sprite([cx, 0.4, cz], sx < 0 ? '#ff3fb4' : '#2fe0ff', 5, 0.18);
    for (const dz of [-1, 1]) {
      const base = new THREE.Group();
      base.position.set(cx - sx * 2.9, 0, cz + dz * 1.6);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), armDark);
      foot.position.y = 0.25;
      const turret = new THREE.Group();
      turret.position.y = 0.5;
      const lower = new THREE.Group();
      lower.position.y = 0.3;
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.6, 0.34), armMat);
      seg1.position.y = 1.3;
      const elbow = new THREE.Group();
      elbow.position.y = 2.6;
      const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2, 0.26), armMat);
      seg2.position.y = 1;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.2), tipMat);
      tip.position.y = 2.1;
      elbow.add(seg2, tip);
      lower.add(seg1, elbow);
      turret.add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.6), armDark), lower);
      base.add(foot, turret);
      scene.add(base);
      arms.push({ turret, lower, elbow, tip, ph: arms.length * 1.7, sx, dz });
    }
  }
  const tipWorld = new THREE.Vector3();

  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 4.6, 15.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#bfefff', opacity: 0.05, side: THREE.DoubleSide, ...ADD }));
  spot.position.set(0, 8, 0);
  scene.add(spot);
  sprite([0, 0.5, 0], '#3fd7ff', 10, 0.25);

  // ---- hologram blueprint shown while the centre bay has no frame yet ----------------
  const holo = new THREE.Group();
  const holoMat = new THREE.LineBasicMaterial({ color: '#45e3ff', transparent: true, opacity: 0.85 });
  const holoFill = new THREE.MeshBasicMaterial({ color: '#45e3ff', transparent: true, opacity: 0.1, depthWrite: false });
  const holoPart = (w, h, d, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const fill = new THREE.Mesh(g, holoFill);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), holoMat);
    fill.position.set(x, y, z);
    edges.position.set(x, y, z);
    holo.add(fill, edges);
  };
  holoPart(2.2, 1.5, 1.7, 0, 3.4, 0);
  holoPart(0.9, 0.5, 0.9, 0, 4.5, -0.2);
  for (const s of [-1, 1]) {
    holoPart(0.55, 1.1, 0.65, s * 0.78, 1.9, 0.08);
    holoPart(0.62, 1.0, 0.72, s * 0.82, 0.8, 0.05);
    holoPart(0.8, 0.26, 1.25, s * 0.82, 0.13, 0.15);
    holoPart(0.85, 0.65, 0.95, s * 1.4, 3.8, 0);
    holoPart(0.45, 1.1, 0.5, s * 1.5, 2.9, 0.2);
  }
  holo.position.y = 0.3;
  scene.add(holo);
  const holoDefault = [...holo.children];
  let holoKey = null;
  // once the CLASS is known, the blueprint becomes that class's silhouette (a plain LEGS + BODY of its pool)
  function setHolo(K) {
    if (K === holoKey) return;
    holoKey = K;
    for (const ch of [...holo.children]) {
      holo.remove(ch);
      if (!holoDefault.includes(ch)) ch.geometry.dispose();
    }
    if (!K) { holo.add(...holoDefault); return; }
    const pick = (slot) => { const pool = poolOf(WHEELS[WHEEL_INDEX[slot]], K); return pool.find((it) => it.tier === 'BIASA') || pool[0]; };
    const tpl = buildMecha({ kelas: { key: K }, rangka: pick('rangka'), lambung: pick('lambung') });
    tpl.root.updateMatrixWorld(true);
    tpl.root.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      holo.add(new THREE.Mesh(g, holoFill), new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), holoMat));
    });
    tpl.dispose();
  }
  const scan = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.05, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#45e3ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(scan);

  // ---- particles: drifting dust + sparks ---------------------------------------------
  const DN = 320;
  const dustPos = new Float32Array(DN * 3);
  { const R = rng(9); for (let i = 0; i < DN; i++) dustPos.set([R() * 34 - 17, R() * 18, R() * 24 - 15], i * 3); }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#a9c8ff', size: 1, sizeAttenuation: false, transparent: true, opacity: 0.45, depthWrite: false })));

  const SN = 320;
  const spPos = new Float32Array(SN * 3).fill(-999);
  const spCol = new Float32Array(SN * 3);
  const spBase = new Float32Array(SN * 3);
  const spVel = new Float32Array(SN * 3);
  const spLife = new Float32Array(SN);
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, ...ADD }));
  sparks.frustumCulled = false;
  scene.add(sparks);
  let spNext = 0;
  const white = new THREE.Color('#ffffff');
  function emit(pos, n, color, speed = 4, lift = 2.5) {
    const col = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const i = spNext++ % SN;
      spPos.set([pos.x + (Math.random() - 0.5) * 0.4, pos.y + (Math.random() - 0.5) * 0.4, pos.z + (Math.random() - 0.5) * 0.4], i * 3);
      const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, v = speed * (0.4 + Math.random() * 0.6);
      spVel.set([Math.cos(a) * Math.sqrt(1 - u * u) * v, Math.abs(u) * v + lift, Math.sin(a) * Math.sqrt(1 - u * u) * v], i * 3);
      spLife[i] = 0.5 + Math.random() * 0.7;
      const c = Math.random() < 0.3 ? white : col;
      spBase.set([c.r, c.g, c.b], i * 3);
    }
  }
  function stepSparks(dt) {
    for (let i = 0; i < SN; i++) {
      if (spLife[i] <= 0) continue;
      spLife[i] -= dt;
      const j = i * 3;
      if (spLife[i] <= 0) { spPos[j + 1] = -999; continue; }
      spVel[j + 1] -= 9 * dt;
      spPos[j] += spVel[j] * dt; spPos[j + 1] += spVel[j + 1] * dt; spPos[j + 2] += spVel[j + 2] * dt;
      if (spPos[j + 1] < 0.32) { spPos[j + 1] = 0.32; spVel[j + 1] *= -0.35; spVel[j] *= 0.6; spVel[j + 2] *= 0.6; }
      const f = Math.min(1, spLife[i] * 2);
      spCol[j] = spBase[j] * f; spCol[j + 1] = spBase[j + 1] * f; spCol[j + 2] = spBase[j + 2] * f;
    }
    spGeo.attributes.position.needsUpdate = true;
    spGeo.attributes.color.needsUpdate = true;
  }

  // ---- reveal beam ------------------------------------------------------------------
  const revealBeam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', opacity: 0, side: THREE.DoubleSide, ...ADD }));
  revealBeam.position.set(0, 8, 0);
  revealBeam.visible = false;
  scene.add(revealBeam);

  // ---- mechas on pads ----------------------------------------------------------------
  function setPlate(p, label, height) {
    if (p.plate) { p.holder.remove(p.plate); p.plate.material.map.dispose(); p.plate.material.dispose(); p.plate = null; }
    if (!label) return;
    const cv = textCanvas(label, '#45e3ff', '#071820cc', 3);
    const tex = texFrom(cv); // smooth filtering so the name survives being drawn small
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, toneMapped: false, transparent: true, depthWrite: false }));
    const k = 0.042 / 3;
    m.scale.set(cv.width * k, cv.height * k, 1);
    m.position.set(0, height + 0.9, 0);
    p.holder.add(m);
    p.plate = m;
  }
  // AURA LAB: labCfg = { grade } overrides the showcase aura (null = the unit's own)
  let labCfg = null;
  function buildPadAura(p, over) {
    if (p.aura) { p.holder.remove(p.aura.obj); p.aura.dispose(); p.aura = null; }
    if (!p.look || !p.mech?.hasFrame) return;
    p.aura = makeAura(p.look, Math.max(1.6, p.mech.width * 0.62), p.mech.height, { light: true, mech: p.mech.root, ...(over || {}) });
    p.holder.add(p.aura.obj);
  }
  function setPad(i, by, label, aura = null) {
    const p = PADS[i];
    if (p.mech) { p.holder.remove(p.mech.root); p.mech.dispose(); p.mech = null; }
    if (p.aura) { p.holder.remove(p.aura.obj); p.aura.dispose(); p.aura = null; }
    if (by) {
      p.mech = buildMecha(by);
      p.holder.add(p.mech.root);
      const bb = new THREE.Box3().setFromObject(p.mech.root);
      p.mech.width = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
      p.look = aura;
      if (aura && p.mech.hasFrame) buildPadAura(p, labCfg);
    }
    setPlate(p, label, p.mech?.hasFrame ? p.mech.height : 5.6);
    holo.visible = scan.visible = !p.mech?.hasFrame;
    if (i === 0) setHolo(by?.kelas?.key || null);
    holoFill.opacity = by && Object.keys(by).length ? 0.2 : 0.1;
  }

  let reveal = null; // { obj, c, t0, kind, col, rank }
  let revealLook = null;
  let revealT0 = 0;
  let paintFlash = 0;
  let shake = 0;
  const padBase = new THREE.Color('#3fd7ff');
  let padCol = padBase.clone();

  function startReveal(key, item) {
    const p = PADS[0];
    const tier = TIER[item.tier];
    const col = new THREE.Color(tier.color);
    const obj = p.mech?.parts[key];
    const target = new THREE.Vector3();
    reveal = null;
    if (obj) {
      const bb = new THREE.Box3().setFromObject(obj);
      bb.getCenter(target);
      if (!obj.isMesh) { // re-pivot the part group on its own centre so it can pop in
        const lc = obj.parent.worldToLocal(target.clone());
        for (const ch of obj.children) ch.position.sub(lc);
        obj.position.copy(lc);
        obj.scale.setScalar(0.01);
      }
      reveal = { obj, base: obj.position.clone(), t0: performance.now(), mesh: obj.isMesh };
    } else {
      target.set(0, (p.mech?.hasFrame ? p.mech.height / 2 : 3) + 0.3, 0);
    }
    if (key === 'cat' && p.mech) paintFlash = 1;
    revealLook = target.clone();
    revealT0 = performance.now();
    revealBeam.visible = true;
    revealBeam.material.color.copy(col);
    revealBeam.userData.t0 = performance.now();
    padCol = col.clone();
    emit(target, 26 + tier.rank * 22, col, 3 + tier.rank * 0.8);
    shake = tier.rank >= 3 ? 0.12 + (tier.rank - 3) * 0.08 : 0;
  }

  // ---- camera rig: target + yaw/pitch/distance, shifted on screen via view offset -----
  // mech views look at the mecha's middle and fit its height (+1 unit) times fitK into the focus box.
  const VIEWS = {
    hangar: { mech: true, yaw: 0.35, pitch: 0.12, fitK: 1.0, sway: 0.35 }, // v2.11: mecha 1.3x bigger (was 1.3)
    clean: { mech: true, yaw: 0.35, pitch: 0.1, fitK: 1.15, sway: 0.45 }, // was 1.5
    gacha: { look: [0, 4.6, -1], yaw: -0.3, pitch: 0.16, dist: 23, sway: 0.08 },
    reveal: { mech: true, yaw: -0.35, pitch: 0.14, fitK: 1.1, sway: 0.25 },
    bay: { mech: true, yaw: -0.3, pitch: 0.14, fitK: 1.25, sway: 0.15 }, // landscape RAKIT: the build fills the middle column
    card: { mech: true, yaw: 0.45, pitch: 0.12, fitK: 1.1, sway: 0.25 },
    koleksi: { mech: true, yaw: -0.4, pitch: 0.16, fitK: 1.15, sway: 0.25 },
    misi: { mech: true, yaw: 0.85, pitch: -0.02, fitK: 1.2, sway: 0.2 }, // low hero angle on the showcase
    arsip: { look: [0, 12, -6], yaw: 0.3, pitch: -0.02, dist: 15, sway: 0.15 },
    menu: { look: [0, 10, -4], yaw: -0.25, pitch: 0.02, dist: 17, sway: 0.15 },
    toko: { look: [0, 9, -4], yaw: 0.45, pitch: 0.04, dist: 18, sway: 0.15 },
  };
  const PART_FOCUS_MS = 1900; // reveal: close-up on the new part, then pull back to the whole mecha
  let viewName = 'hangar';
  let focus = null;
  const rig = { look: new THREE.Vector3(0, 3, 0), yaw: 0, pitch: 0.16, dist: 22, fx: 0, fy: 0 };
  const goalLook = new THREE.Vector3();
  const user = { yaw: 0, pitch: 0, zoom: 1, last: -1e9 };
  let W = 1, H = 1;

  function resize() {
    W = canvas.clientWidth || window.gameSize?.().w || window.innerWidth;
    H = canvas.clientHeight || window.gameSize?.().h || window.innerHeight;
    const px = hemat() ? PIXEL_HEMAT : PIXEL;
    renderer.setSize(Math.max(1, Math.ceil(W / px)), Math.max(1, Math.ceil(H / px)), false);
    camera.aspect = W / H;
    camera.fov = W / H < 0.8 ? 56 : 44;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();
  // v2.12 MODE HEMAT: keep only the 4 lights that shape the mecha, drop the accent ones
  const applyHemat = () => {
    const low = hemat();
    for (const l of [magenta, cyan, backWash, alarm, weldLight]) l.visible = !low;
    resize();
    wake();
  };
  onHemat(applyHemat);
  rig.fx = W / 2; rig.fy = H / 2;

  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function updateCamera(t, now) {
    const v = VIEWS[viewName];
    const mech = PADS[0].mech;
    const mh = mech?.hasFrame ? mech.height : 5.2;
    let fit = 0;
    let dist = v.dist;
    if (v.mech) {
      goalLook.set(0, 0.3 + mh * 0.5, 0);
      // fit height, or width when the focus box is narrow for a wide mecha
      const fw = focus?.w || W, fh = focus?.h || H;
      const mw = mech?.hasFrame ? mech.width : 4;
      // + a share of the footprint: the near corners of a long/wide hull sit closer to the camera and look bigger
      fit = (Math.max(mh + 1, (mw + 0.6) * (fh / fw)) + mw * 0.3) * v.fitK;
    }
    else goalLook.set(...v.look);
    if (viewName === 'reveal' && revealLook && now - revealT0 < PART_FOCUS_MS) { goalLook.copy(revealLook); fit = 4.6; }
    if (fit) dist = fit / ((focus?.h || H) / H) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    const k = 0.09;
    rig.look.lerp(goalLook, k);
    rig.yaw = lerp(rig.yaw, v.yaw, k);
    rig.pitch = lerp(rig.pitch, v.pitch, k);
    rig.dist = lerp(rig.dist, clamp(dist, 6, 40), k);
    rig.fx = lerp(rig.fx, focus?.x ?? W / 2, k * 1.4);
    rig.fy = lerp(rig.fy, focus?.y ?? H / 2, k * 1.4);
    const idle = now - user.last > 5000;
    const sway = idle ? Math.sin(t * 0.15) * (v.sway ?? 0.12) : 0;
    const yaw = rig.yaw + user.yaw + sway;
    const pitch = clamp(rig.pitch + user.pitch, -0.3, 0.9);
    const d = rig.dist * user.zoom;
    camera.position.set(rig.look.x + Math.sin(yaw) * Math.cos(pitch) * d, rig.look.y + Math.sin(pitch) * d, rig.look.z + Math.cos(yaw) * Math.cos(pitch) * d);
    if (camera.position.y < 0.6) camera.position.y = 0.6;
    // stay inside the hall: clear of the wall catwalks / side bay frames and the back wall
    camera.position.x = clamp(camera.position.x, -RX + 5, RX - 5);
    camera.position.z = Math.max(camera.position.z, BZ + 3);
    if (shake > 0.002) {
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
      shake *= 0.9;
    }
    camera.lookAt(rig.look);
    camera.setViewOffset(W, H, W / 2 - rig.fx, H / 2 - rig.fy, W, H);
  }

  // ---- main loop ---------------------------------------------------------------------
  let last = 0;
  let raf = 0;
  const t0 = performance.now();
  let mapTick = 0;
  let nextWeld = 2;
  function frame(now) {
    // v2.12: on a covered screen (still) render until the camera has settled, then stop
    if (still && now > liveUntil) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    const low = hemat();
    // ~30 fps is plenty for pixel art (~20 in MODE HEMAT); behind a full overlay 1 fps keeps new
    // models' shaders compiled, so lifting the overlay doesn't hitch
    if (now - last < (covered ? 1000 : low ? 48 : 33)) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const t = (now - t0) / 1000;

    updateCamera(t, now);

    // centre bay
    holo.rotation.y = t * 0.5;
    const sp = (t * 0.6) % 1;
    scan.position.y = 0.4 + sp * 4.6;
    scan.material.opacity = 0.35 * (1 - sp * 0.6);
    padCol.lerp(padBase, 0.02);
    ringMat.color.copy(padCol).multiplyScalar(0.85 + 0.15 * Math.sin(t * 3));
    padLight.color.copy(padCol);
    padLight.intensity = 18 + 5 * Math.sin(t * 3);
    PADS[0].mech?.animate(t);
    PADS[0].aura?.animate(t);

    if (reveal) {
      const k = Math.min(1, (now - reveal.t0) / 600);
      if (reveal.mesh) reveal.obj.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.6);
      else {
        const s = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); // ease-out-back
        reveal.obj.scale.setScalar(Math.max(0.01, s));
        reveal.obj.position.y = reveal.base.y + (1 - (1 - Math.pow(1 - k, 3))) * 1.6;
      }
      if (k >= 1) reveal = null;
    }
    if (revealBeam.visible) {
      const k = Math.min(1, (now - revealBeam.userData.t0) / 1300);
      revealBeam.scale.set(0.2 + (1 - k) * 1.6, 1, 0.2 + (1 - k) * 1.6);
      revealBeam.material.opacity = 0.45 * (1 - k);
      if (k >= 1) revealBeam.visible = false;
    }
    if (paintFlash > 0 && PADS[0].mech) {
      paintFlash = Math.max(0, paintFlash - dt * 1.4);
      for (const m of [PADS[0].mech.mats.paint, PADS[0].mech.mats.paint2]) m.emissive.setScalar(paintFlash * 0.8);
    }

    // ambience (MODE HEMAT: the hall stands still, only the centre bay moves)
    if (!low) {
    trolley.position.x = Math.sin(t * 0.08) * 12;
    for (const a of arms) { // side-bay service arms: slow sweeps, a spark now and then
      const k = t * 0.5 + a.ph;
      a.turret.rotation.y = (a.sx > 0 ? Math.PI : 0) - a.sx * a.dz * (0.35 + 0.3 * Math.sin(k));
      a.lower.rotation.z = 0.5 + 0.2 * Math.sin(k * 0.7);
      a.elbow.rotation.z = 0.9 + 0.35 * Math.sin(k * 1.3);
      if (Math.sin(k * 2.1) > 0.985) { a.tip.getWorldPosition(tipWorld); emit(tipWorld.clone(), 6, '#ffd36b', 1.6, 0.35); }
    }
    workers.forEach((w, i) => { w.rotation.y += Math.sin(t * 0.7 + i) * 0.004; });
    for (const b of beacons) b.rotation.y = t * 2.6;
    alarm.intensity = 10 + 8 * Math.sin(t * 5.2);
    blinkers.forEach((b, i) => { b.visible = (t * 0.9 + i * 0.25) % 1 < 0.5; });
    magenta.intensity = 28 + 4 * Math.sin(t * 1.3);
    cyan.intensity = 28 + 4 * Math.sin(t * 1.1 + 1);
    for (let i = 0; i < DN; i++) {
      const j = i * 3;
      dustPos[j + 1] += dt * 0.18;
      dustPos[j] += Math.sin(t * 0.5 + i) * dt * 0.05;
      if (dustPos[j + 1] > 16) dustPos[j + 1] = 0;
    }
    dustGeo.attributes.position.needsUpdate = true;
    if (t > nextWeld) { // welder on the left catwalk
      emit(new THREE.Vector3(-19.1, 5.6, -3.6), 14, '#9fe3ff', 2.2, 0.5);
      weldLight.intensity = 30;
      nextWeld = t + 0.25 + (Math.random() < 0.2 ? 2.5 : Math.random() * 0.6);
    }
    weldLight.intensity *= 0.7;
    }
    stepSparks(dt);
    if (now - mapTick > 200) { mapTick = now; drawMap(t); }

    renderer.render(scene, camera);
    frameDrawn(now);
  }
  // v2.12 who may render: paused = a solid screen or the battle covers the hangar (stop);
  // covered = a full overlay such as the login (1 fps); still = the screen dims the hangar
  // heavily, so draw just long enough for the camera to settle, then keep the last frame.
  let paused = false, covered = false, still = false, liveUntil = 0;
  const SETTLE_MS = 1600;
  function kick() {
    cancelAnimationFrame(raf);
    raf = !document.hidden && !paused ? requestAnimationFrame(frame) : 0;
  }
  function wake() {
    liveUntil = performance.now() + SETTLE_MS;
    if (!raf) kick();
  }
  kick();
  document.addEventListener('visibilitychange', kick);

  return {
    // focus: where (CSS px) the view's target should sit on screen, and how tall the fitted area is.
    setView(name, f) {
      if (name !== viewName) { user.yaw = 0; user.pitch = 0; user.zoom = 1; }
      viewName = VIEWS[name] ? name : 'hangar';
      focus = f || null;
      wake();
    },
    setFocus(f) { focus = f || null; wake(); },
    // Centre bay: by = parts so far (or null), label = nameplate text, reveal = slot key just added.
    setCenter(by, { label, reveal: key, aura } = {}) {
      setPad(0, by, label, aura);
      if (key && by?.[key]) startReveal(key, by[key]);
      else revealLook = null;
      wake();
    },
    // Render one frame now and copy it (the WebGL buffer is cleared after compositing).
    // v2.11: own camera framed on the showcase mecha + its aura, pushed left by `shift` (share of the
    //        width) so the other side stays free for the info card; name plate hidden
    snapshot({ shift = 0 } = {}) {
      const p = PADS[0], mech = p.mech;
      const mh = mech?.hasFrame ? mech.height : 5.2, mw = mech?.hasFrame ? mech.width : 4;
      const cam = camera.clone();
      cam.clearViewOffset();
      const look = new THREE.Vector3(0, 0.3 + mh * 0.5, 0);
      const fw = W * (1 - shift * 2); // the machine + aura fit inside the part of the frame left of the card
      const fit = (Math.max(mh + 1, (mw + 0.6) * (H / fw)) + mw * 0.3) * 1.45;
      const d = Math.max(6, fit / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))));
      const yaw = rig.yaw + user.yaw, pitch = clamp(rig.pitch + user.pitch, -0.3, 0.9);
      cam.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * d, look.y + Math.sin(pitch) * d, look.z + Math.cos(yaw) * Math.cos(pitch) * d);
      cam.position.y = Math.max(0.6, cam.position.y);
      cam.lookAt(look);
      if (shift) cam.setViewOffset(W, H, W * shift, 0, W, H);
      cam.updateProjectionMatrix();
      const plate = p.plate?.visible;
      if (p.plate) p.plate.visible = false;
      // high-res pass: render this one frame at ~2400 px wide instead of the chunky screen buffer
      const prevW = canvas.width, prevH = canvas.height, prevPR = renderer.getPixelRatio();
      const TW = Math.min(2400, renderer.capabilities.maxTextureSize || 2400), TH = Math.round(TW * H / W);
      renderer.setPixelRatio(1);
      renderer.setSize(TW, TH, false);
      renderer.render(scene, cam);
      const out = document.createElement('canvas');
      out.width = TW; out.height = TH;
      out.getContext('2d').drawImage(canvas, 0, 0);
      renderer.setSize(prevW, prevH, false);
      renderer.setPixelRatio(prevPR);
      if (p.plate) p.plate.visible = plate;
      return out;
    },
    // AURA LAB preview on the showcase unit; returns { level, el } actually shown (null = no aura)
    auraLab(cfg) {
      labCfg = cfg || null;
      buildPadAura(PADS[0], labCfg);
      wake();
      const a = PADS[0].aura;
      return a ? { level: a.level, grade: a.grade, el: a.el } : null;
    },
    auraFlare(k = 1.4) { PADS[0].aura?.flare(k); wake(); },
    setBanner(color) { bannerMat.color.set(color || '#a3262c'); wake(); },
    orbit(dx, dy) {
      user.yaw = clamp(user.yaw - dx * 0.007, -1.3, 1.3);
      user.pitch = clamp(user.pitch + dy * 0.004, -0.25, 0.6);
      user.last = performance.now();
      wake();
    },
    zoom(f) { user.zoom = clamp(user.zoom * f, 0.4, 1.5); user.last = performance.now(); wake(); },
    pause(on) {
      if (on === paused) return;
      paused = on;
      kick();
    },
    // v2.12: a full overlay (login) hides the hangar: draw it at 1 fps
    cover(on) {
      if (on === covered) return;
      covered = on;
      kick();
    },
    // v2.12: the screen dims the hangar: draw until the camera settles, then hold the last frame
    still(on) {
      still = on;
      wake();
    },
  };
}
