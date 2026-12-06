// Shared studio reflection map (v1.0): metal parts need something to reflect, otherwise the
// rarity finishes (gold, chrome, crimson steel) look flat. One PMREM texture per renderer.
import * as THREE from '../vendor/three.module.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const cache = new WeakMap();
export function envFor(renderer) {
  let t = cache.get(renderer);
  if (t) return t;
  const pm = new THREE.PMREMGenerator(renderer);
  t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  cache.set(renderer, t);
  return t;
}
