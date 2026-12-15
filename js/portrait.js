// Small 3D portraits of a build (squad cards, battle HUD). One shared off-screen WebGL renderer
// draws the same procedural model the hangar uses at low resolution; results are cached as data
// URLs per build, so a list of cards only renders each machine once.
import * as THREE from '../vendor/three.module.js';
import { buildMecha } from './mecha3d.js';
import { envFor } from './env.js';

let R = null;
const cache = new Map();
const SIZE = 128; // crisp default for cards; battle passes higher res

function setup() {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.environment = envFor(renderer);
  scene.environmentIntensity = 1.05;
  scene.add(new THREE.HemisphereLight('#d8eeff', '#231f1c', 1.45));
  const key = new THREE.DirectionalLight('#fff8ee', 2.4);
  key.position.set(5, 9, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#45e3ff', 1.7);
  rim.position.set(-6, 4, -6);
  scene.add(rim);
  // hangar / battle rim lights: ally cyan+gold or enemy crimson+amber
  const neon = [new THREE.DirectionalLight('#ff2bd6', 0), new THREE.DirectionalLight('#22e5ff', 0)];
  neon[0].position.set(-7, 3, 4); neon[1].position.set(7, 2.5, -3);
  for (const l of neon) scene.add(l);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  return { canvas, renderer, scene, camera, key, rim, neon, size: SIZE };
}

// by: summarize(...).by. Returns a data URL (or '' if WebGL is unavailable).
// size: render resolution (default 128) · hangar: neon rim lights · foe: hostile crimson rim
export function portrait(by, { yaw = 0.6, pitch = 0.32, size: res = SIZE, hangar = false, foe = false } = {}) {
  const key = Object.values(by || {}).map((it) => it?.id).join('|') + `|${yaw}|${pitch}|${res}|${hangar ? 1 : 0}|${foe ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  try { R ??= setup(); } catch { return ''; }
  if (R.size !== res) { R.renderer.setSize(res, res, false); R.size = res; }
  if (foe) {
    R.rim.color.set('#ff4d3a'); R.rim.intensity = 2.0;
    R.neon[0].color.set('#ff6a2a'); R.neon[0].intensity = 1.4;
    R.neon[1].color.set('#ff2a4a'); R.neon[1].intensity = 1.5;
    R.key.intensity = 2.0;
  } else {
    R.rim.color.set('#45e3ff'); R.rim.intensity = 1.7;
    R.neon[0].color.set('#ff2bd6'); R.neon[0].intensity = hangar ? 1.5 : 0;
    R.neon[1].color.set('#22e5ff'); R.neon[1].intensity = hangar ? 2.0 : 0;
    R.key.intensity = hangar ? 1.9 : 2.35;
  }
  const m = buildMecha(by);
  m.animate(0.4);
  R.scene.add(m.root);
  const box = new THREE.Box3().setFromObject(m.root);
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const rad = Math.max(size.x, size.y, size.z) * 0.58 + 0.36;
  const dist = rad / Math.sin(THREE.MathUtils.degToRad(R.camera.fov / 2));
  R.camera.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  R.camera.lookAt(c);
  R.renderer.render(R.scene, R.camera);
  const url = R.canvas.toDataURL('image/png');
  R.scene.remove(m.root);
  m.dispose();
  if (cache.size > 96) cache.delete(cache.keys().next().value);
  cache.set(key, url);
  return url;
}
