// 2D Pixel Art portraits (v3.0 — zero WebGL, instant crisp data URLs via mecha2d.js).
import { renderPortrait2D } from './mecha2d.js?v=101';

export function portrait(by, { size = 128, foe = false, grade = null, flip = false } = {}) {
  return renderPortrait2D(by, { size: Math.min(256, Math.max(64, size)), foe, grade, flip });
}
