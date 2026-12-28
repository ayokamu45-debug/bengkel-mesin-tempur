// TURNAMEN: the machine picker. The three chosen machines stand on the arena floor in their real formation;
// the chosen place is lit up, and a tap on a machine in the garage strip puts it there.
import { drawMecha2D, artFor } from './mecha2d.js?v=101';
import { createStage } from './tn-stage.js?v=1';
import { createFx, TONE } from './tn-fx.js?v=1';

export const PLACE = ['DEPAN', 'ATAS', 'BAWAH'];
const POS = [[0.8, 0.78], [0.18, 0.68], [0.48, 0.95]]; // tip towards the enemy on the right

// el: box to fill; get(): { team: [{ by, grade, kelas }], sel, col }. Returns { swap(i) } for the landing flash.
export function createLineup(el, get, onSlot) {
  const cv = document.createElement('canvas'), pg = cv.getContext('2d'), F = createFx(pg), drop = [0, 0, 0];
  cv.className = 'lu-cv'; cv.setAttribute('aria-hidden', 'true');
  const btn = PLACE.map((_, i) => { const b = document.createElement('button'); b.className = 'lu-slot'; b.dataset.s = i; b.onclick = () => onSlot(i); return b; });
  el.append(cv, ...btn);
  const stage = createStage(get().col, 'TIM TURNAMEN');
  let k = 1, W = 0, H = 0, T = 0, last = 0;
  const spot = (i) => [Math.round(POS[i][0] * W), Math.round(POS[i][1] * H - 7)];
  function size() {
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    k = Math.max(0.8, h / 150); W = Math.ceil(w / k); H = Math.ceil(h / k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    btn.forEach((b, i) => { const [x, y] = spot(i); Object.assign(b.style, { left: `${(x - 44) * k}px`, top: `${(y - 84) * k}px`, width: `${88 * k}px`, height: `${94 * k}px`, zIndex: [2, 1, 3][i] }); });
  }
  function frame(now) {
    if (!el.isConnected) return;
    requestAnimationFrame(frame);
    if (now - last < 32) return; // 30 fps is plenty for a menu
    const dt = Math.min(0.06, (now - last) / 1000); last = now; T += dt; size(); if (!W) return;
    const { team, sel } = get(), order = [1, 0, 2];
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.imageSmoothingEnabled = false;
    stage(pg, { VW: W, VH: H, gTop: Math.round(H * 0.42), t: T, cheer: 0, dark: 0, pads: team.map((_, i) => { const [x, y] = spot(i); return { x, y, side: 0 }; }) });
    for (const i of order) {
      const u = team[i], [x, y] = spot(i), raw = artFor(u.by)?.top(u.by, 1) || 60, scale = Math.min(1.1, 62 / raw), fly = u.kelas === 'AIRCRAFT' ? 9 + Math.sin(T * 2) * 2 : 0;
      drop[i] = Math.max(0, drop[i] - dt * 4);
      if (i === sel) { F.lit(() => { const g = pg.createLinearGradient(0, y - 120, 0, y); g.addColorStop(0, '#fff2b000'); g.addColorStop(1, '#fff2b05c'); pg.fillStyle = g; pg.beginPath(); pg.moveTo(x - 12, y - 120); pg.lineTo(x + 12, y - 120); pg.lineTo(x + 42, y); pg.lineTo(x - 42, y); pg.fill(); F.glow(x, y, 56, '#ffd34a', 0.7, 0.34); }); pg.strokeStyle = '#ffe88a'; pg.lineWidth = 3; pg.setLineDash([16, 7]); pg.lineDashOffset = -T * 26; pg.beginPath(); pg.ellipse(x, y, 42, 13, 0, 0, 7); pg.stroke(); pg.setLineDash([]); }
      drawMecha2D(pg, u.by, { x, y: Math.round(y - fly - drop[i] ** 2 * 70), scale, t: T + i * 0.7, state: 'idle', grade: u.grade, aura: true, minimalAura: true, flare: 0, shadow: true });
    }
    F.draw(T, dt);
  }
  requestAnimationFrame(frame);
  return { swap(i) { const [x, y] = spot(i); drop[i] = 1; F.ring(x, y, 60, TONE.kin[1], { squash: 0.3, delay: 0.22 }); F.smoke(x, y, 6, { c: '#5a6478' }); } };
}
