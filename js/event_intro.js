// v13 EVENT BOSS title: meteors rake the sky, something big follows them down, then the words slam in.
import { drawEvent } from './event_art.js?v=2';
import { measure, drawText } from './pixfont.js';

export function eventIntro(e, done) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), DUR = 4;
  cv.className = 'ev-intro'; document.body.append(cv);
  const H = 270, W = Math.max(300, Math.round((H * (cv.offsetWidth || innerWidth)) / (cv.offsetHeight || innerHeight)));
  cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return s - Math.floor(s); };
  let t0 = 0, raf = 0, over = false;
  const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); cv.remove(); done?.(); };
  const word = (text, y, z, col, k) => { const w = measure(text) * z, x = Math.round(W / 2 - w / 2); g.globalAlpha = k; for (const [dx, dy] of [[-z, 0], [z, 0], [0, -z], [0, z], [z, z * 2]]) drawText(g, text, x + dx, y + dy, z, '#05030a'); drawText(g, text, x, y, z, col); g.globalAlpha = 1; };
  const frame = (ts) => {
    t0 ||= ts; const t = (ts - t0) / 1000;
    if (t >= DUR) return end();
    const hit = Math.max(0, 1 - Math.abs(t - 1.25) * 5), sh = t > 1.2 && t < 1.7 ? Math.round((rnd(Math.floor(t * 40), 1) - 0.5) * 10 * (1.7 - t) * 2) : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05030c'; g.fillRect(0, 0, W, H); g.translate(sh, sh);
    for (let y = 0; y < H; y += 3) { g.globalAlpha = 0.25 * (1 - Math.abs(y / H - 0.5) * 2); g.fillStyle = e.col; g.fillRect(0, y, W, 1); } g.globalAlpha = 1;
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 5 ? '#8b93b8' : '#ffffff'; g.fillRect(Math.round(rnd(i, 1) * W), Math.round(rnd(i, 2) * H), 1, 1); }
    for (let i = 0; i < 22; i++) { // meteors with burning tails
      const p = (t * (0.6 + rnd(i, 3) * 0.7) + rnd(i, 4)) % 1.4, x = W * (1.25 - p * 1.15) + (rnd(i, 5) - 0.5) * W, y = -30 + p * (H + 70), q = 1 + Math.floor(rnd(i, 6) * 3.4);
      for (let j = 14; j > 0; j--) { g.globalAlpha = (1 - j / 15) * 0.8; g.fillStyle = j < 4 ? '#fff3c4' : j < 8 ? '#ffb03a' : e.col; g.fillRect(Math.round(x + j * 4.4), Math.round(y - j * 3.4), q, q); }
      g.globalAlpha = 1; g.fillStyle = '#2a2230'; g.fillRect(Math.round(x) - q, Math.round(y) - q, q * 3, q * 3); g.fillStyle = '#dcc4ae'; g.fillRect(Math.round(x) - q, Math.round(y) - q, q, q);
    }
    const fall = Math.min(1, Math.max(0, (t - 0.35) / 0.85)), ez = 1 - (1 - fall) ** 3;
    if (fall > 0) drawEvent(g, e.key, W / 2 + (1 - ez) * W * 0.5, H * 0.79 - (1 - ez) * H, { k: 1.75, t, dir: -1 });
    if (t > 1.1) { const k = Math.min(1, (t - 1.1) / 0.16), z = Math.max(4, Math.round(9 - k * 5)); word('EVENT BOSS', Math.round(H * 0.8), z, '#ffffff', k); if (t > 1.5) word(e.name, Math.round(H * 0.8) + 36, 2, e.col, Math.min(1, (t - 1.5) * 4)); }
    if (hit > 0) { g.globalAlpha = hit * 0.9; g.fillStyle = '#ffffff'; g.fillRect(-9, -9, W + 18, H + 18); g.globalAlpha = 1; }
    if (t > DUR - 0.35) { g.globalAlpha = 1 - (DUR - t) / 0.35; g.fillStyle = '#05030c'; g.fillRect(-9, -9, W + 18, H + 18); g.globalAlpha = 1; }
    raf = requestAnimationFrame(frame);
  };
  cv.addEventListener('click', end);
  setTimeout(end, DUR * 1000 + 600);                 // a hidden tab gets no frames: never leave the player stuck
  raf = requestAnimationFrame(frame);
}
