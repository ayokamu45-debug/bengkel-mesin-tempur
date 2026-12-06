// Small 3D portraits of a build (squad cards, battle HUD). One shared off-screen WebGL renderer
// draws the same procedural model the hangar uses at low resolution; results are cached as data
// URLs per build, so a list of cards only renders each machine once.
import * as THREE from '../vendor/three.module.js';
import { buildMecha } from './mecha3d.js';
import { envFor } from './env.js';

let R = null;
const cache = new Map();
const SIZE = 112; // drawn small, shown with pixelated scaling

function setup() {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = envFor(renderer);
  scene.environmentIntensity = 0.9;
  scene.add(new THREE.HemisphereLight('#cfe9ff', '#2a2420', 1.5));
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(5, 9, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#45e3ff', 1.4);
  rim.position.set(-6, 4, -6);
  scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  return { canvas, renderer, scene, camera };
}

// by: summarize(...).by. Returns a data URL (or '' if WebGL is unavailable).
export function portrait(by, { yaw = 0.6, pitch = 0.32 } = {}) {
  const key = Object.values(by || {}).map((it) => it?.id).join('|') + `|${yaw}|${pitch}`;
  if (cache.has(key)) return cache.get(key);
  try { R ??= setup(); } catch { return ''; }
  const m = buildMecha(by);
  m.animate(0.4);
  R.scene.add(m.root);
  const box = new THREE.Box3().setFromObject(m.root);
  const c = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const rad = Math.max(size.x, size.y, size.z) * 0.62 + 0.4;
  const dist = rad / Math.sin(THREE.MathUtils.degToRad(R.camera.fov / 2));
  R.camera.position.set(c.x + Math.sin(yaw) * Math.cos(pitch) * dist, c.y + Math.sin(pitch) * dist, c.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  R.camera.lookAt(c);
  R.renderer.render(R.scene, R.camera);
  const url = R.canvas.toDataURL('image/png');
  R.scene.remove(m.root);
  m.dispose();
  if (cache.size > 80) cache.delete(cache.keys().next().value);
  cache.set(key, url);
  return url;
}
