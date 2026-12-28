// A machine on show, in the clan screens too: the real aura of its grade behind and in front of it (pad_aura.js), the spirit of a GOD,
// and the machine itself. The same picture as on the home pads. Cheap: an aura is two finished pictures; keep to a few sizes, they are stored per size.
import { drawMecha2D, artFor } from './mecha2d.js?v=100';
import { drawAura, drawSpirit } from './pad_aura.js?v=2';
import { hemat } from './perf.js?v=2';

const LOW = ['LANDSHIP', 'HOVERCRAFT', 'WARSHIP', 'SUBMARINE', 'CARRIER', 'AIRCRAFT'];
export const isLow = (by) => LOW.includes(by.kelas?.key);
// a golden SOVEREIGN gets the crimson wheels, or it would drown in golden ones (as on the home pads)
const golden = (hex) => { if (!hex) return false; const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r > 130 && g > r * 0.5 && b < r * 0.55 && g <= r * 1.05; };
export const keyOf = (grade, by) => (grade === 'SOVEREIGN' && golden(by?.cat?.color) ? 'SOVEREIGN-R' : grade);
const ghosts = new WeakMap();
export const ghostOf = (by) => { if (!ghosts.has(by)) ghosts.set(by, (g, x, y, scale) => drawMecha2D(g, by, { x, y, scale, state: 'idle', aura: false, shadow: false })); return ghosts.get(by); };
export const topOf = (by, scale) => artFor(by)?.top(by, scale) || 60 * scale; // how high it stands above its feet

// s = { by, grade }; x, y = its feet. pose = what drawMecha2D takes (state, recoil, swing, hitFlash ...)
export function drawShow(g, s, x, y, { scale = 1, t = 0, flip = false, aura = true, tilt = 0.26, pose = {} } = {}) {
  const key = aura && s.grade && keyOf(s.grade, s.by), a = key && { H: 66 * scale, wide: isLow(s.by), tilt, t: hemat() ? 0 : t };
  if (key) { drawAura(g, key, x, y, a); if (s.grade === 'GOD') drawSpirit(g, s.by, x, y, { scale, t, draw: ghostOf(s.by) }); }
  drawMecha2D(g, s.by, { x, y: y + 1, scale, t, flip, state: hemat() ? 'idle' : 'pajang', grade: s.grade, aura: false, shadow: true, ...pose });
  if (key) drawAura(g, key, x, y, { ...a, front: true });
}

// one machine alone on a lit stage, in a canvas of its own. Returns stop().
export function playShow(cv, s, col = '#ffd36b') {
  const g = cv.getContext('2d'); let raf = 0, last = 0, W = 0, H = 0, back = null;
  const paint = () => {
    back = document.createElement('canvas'); back.width = W; back.height = H; const c = back.getContext('2d'), y = Math.round(H * 0.86), r = Math.min(W * 0.36, H * 0.5);
    let q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#05080f'); q.addColorStop(1, '#141c2b'); c.fillStyle = q; c.fillRect(0, 0, W, H);
    for (const x of [0.16, 0.5, 0.84]) { q = c.createLinearGradient(0, 0, 0, y); q.addColorStop(0, `${col}38`); q.addColorStop(1, `${col}00`); c.fillStyle = q; c.beginPath(); c.moveTo(W * x - 3, 0); c.lineTo(W * x + 3, 0); c.lineTo(W * 0.5 + (x - 0.5) * 30 + r * 0.7, y); c.lineTo(W * 0.5 + (x - 0.5) * 30 - r * 0.7, y); c.fill(); }
    for (const [k, up, a, b] of [[1.12, 7, '#0a101a', '#26344a'], [0.9, 2, '#111a28', col], [0.84, 1, '#1a2638', '#2c3c54']]) { c.fillStyle = b; c.beginPath(); c.ellipse(W / 2, y + up, r * k, r * k * 0.24, 0, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.ellipse(W / 2, y + up - 1, r * k - 2, r * k * 0.24 - 1, 0, 0, 7); c.fill(); }
  };
  const frame = (now) => {
    if (!cv.isConnected) return; raf = requestAnimationFrame(frame);
    if (document.hidden || now - last < (hemat() ? 62 : 30) || !cv.clientWidth) return; last = now;
    const k = Math.max(1, Math.round((cv.clientHeight / 150) * 2) / 2), w = Math.round(cv.clientWidth / k), h = Math.round(cv.clientHeight / k); // whole pixels of art
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; paint(); }
    g.imageSmoothingEnabled = false; g.drawImage(back, 0, 0);
    drawShow(g, s, W / 2, Math.round(H * 0.86), { scale: Math.min(1.25, W / 172, (H * (s.grade === 'GOD' ? 0.52 : 0.6)) / Math.max(56, topOf(s.by, 1))) /* the spirit of a GOD stands half again as tall */, t: now / 1000, tilt: 0.26 });
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
