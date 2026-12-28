// TURNAMEN: the stadium. Crowd, floodlights, an LED board in the colour of the rank, and a steel floor with one
// launch pad per machine. Everything still is painted once per size; only the crowd, lights and board move.
import { drawText, measure } from './pixfont.js';

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')]; };
export const SIDE = ['#45e3ff', '#ff4d5a'];

export function createStage(col, board) {
  let key = '', back, rows = [], W = 0, H = 0, G = 0;
  const line = `${board}   +   `, lw = measure(line) + 1;

  function build() {
    let g; [back, g] = cvs(W, H);
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    // hall
    const sky = g.createLinearGradient(0, 0, 0, G); sky.addColorStop(0, '#05070d'); sky.addColorStop(1, '#141c2e'); g.fillStyle = sky; g.fillRect(0, 0, W, G);
    for (let x = -20; x < W + 20; x += 26) { g.strokeStyle = '#1a2436'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 13, 11); g.lineTo(x + 26, 0); g.stroke(); }
    R(0, 11, W, 2, '#24324a'); R(0, 0, W, 1, '#24324a');
    // stands: stepped tiers behind the crowd
    const top = Math.round(G * 0.36), stepH = (G - 12 - top) / 4;
    for (let i = 0; i < 4; i++) { R(0, top + i * stepH, W, stepH + 1, ['#0e1422', '#121a2b', '#172136', '#1c2841'][i]); R(0, top + i * stepH, W, 1, '#2c3c58'); }
    for (const fx of [0.3, 0.7]) { const x = W * fx; g.fillStyle = '#080c15'; g.beginPath(); g.moveTo(x - 5, top); g.lineTo(x + 5, top); g.lineTo(x + 10, G - 12); g.lineTo(x - 10, G - 12); g.fill(); for (let y = top + 4; y < G - 13; y += 5) R(x - 7, y, 14, 1, '#25324c'); }
    // crowd rows, each on its own strip so it can bounce
    rows = [0, 1, 2, 3].map((r) => {
      const [c, q] = cvs(W, 16), tone = [['#1b2438', '#232f49'], ['#222d47', '#2d3b5b'], ['#2a3756', '#39496e'], ['#33425f', '#475a80']][r], gap = 6 + r;
      for (let i = 0, x = -2; x < W + 4; i++, x += gap) {
        if (Math.abs(x - W * 0.3) < 9 || Math.abs(x - W * 0.7) < 9 || hash(i * 3 + r * 91) < 0.06) continue;
        const u = Math.round(hash(i + r * 57) * 2), fan = hash(i * 11 + r * 7), t = tone[i % 2]; q.fillStyle = t; q.fillRect(x, 6 + u, 4 + (r > 1), 10); q.fillRect(x + 1, 3 + u, 3, 3);
        if (fan > 0.8) { q.fillRect(x - 1, 2 + u, 1, 5); q.fillRect(x + 4 + (r > 1), 1 + u, 1, 6); }
        if (fan > 0.93) { q.fillStyle = x < W / 2 ? SIDE[0] : SIDE[1]; q.fillRect(x + 4, u, 4, 3); } // glow sticks and flags in the side's colour
      }
      return { c, y: top + r * stepH + stepH - 14, sp: 3 + r * 0.7 };
    });
    // hanging banners in the rank colour
    for (const fx of [0.36, 0.64]) { const x = Math.round(W * fx); R(x - 9, 12, 18, 26, '#0a0f1a'); R(x - 8, 12, 16, 24, col); R(x - 8, 12, 16, 24, '#00000066'); g.fillStyle = col; g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 5, 20); g.lineTo(x + 5, 26); g.lineTo(x, 31); g.lineTo(x - 5, 26); g.lineTo(x - 5, 20); g.fill(); g.fillStyle = '#0a0f1a'; g.beginPath(); g.moveTo(x - 9, 38); g.lineTo(x, 33); g.lineTo(x + 9, 38); g.fill(); }
    // floodlight banks
    for (const s of [0, 1]) { const x = Math.round(W * (s ? 0.73 : 0.27)) - 16; R(x - 2, 14, 36, 13, '#0a0f18'); for (let i = 0; i < 8; i++) R(x + (i % 4) * 8, 16 + Math.floor(i / 4) * 5, 6, 3, '#eaf6ff'); }
    // board
    R(0, G - 13, W, 13, '#04060a'); R(0, G - 13, W, 1, '#33445e'); R(0, G - 1, W, 1, col);
    // floor
    const f = g.createLinearGradient(0, G, 0, H); f.addColorStop(0, '#20293a'); f.addColorStop(0.5, '#2b3548'); f.addColorStop(1, '#171e2b'); g.fillStyle = f; g.fillRect(0, G, W, H - G);
    const cx = W / 2, vy = G - 90;
    g.lineWidth = 1; g.strokeStyle = '#141b28';
    for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(cx + i * 22, G); g.lineTo(cx + i * 22 * ((H - vy) / (G - vy)), H); g.stroke(); }
    for (let i = 1, y = G; y < H; i++) { y += 5 + i * 3.2; R(0, y, W, 1, '#141b28'); R(0, y + 1, W, 1, '#3a4760'); }
    for (let i = 0; i < 90; i++) { const x = hash(i) * W, y = G + 3 + hash(i * 7) ** 0.7 * (H - G); R(x, y, 2 + hash(i * 3) * 9, 1, i % 3 ? '#1a2231' : '#465571'); }
    // each side's light on the floor
    for (const s of [0, 1]) { const q = g.createLinearGradient(s ? W : 0, 0, W / 2, 0); q.addColorStop(0, `${SIDE[s]}38`); q.addColorStop(1, `${SIDE[s]}00`); g.fillStyle = q; g.fillRect(s ? W / 2 : 0, G, W / 2, H - G); }
    // centre mark
    const cy = G + (H - G) * 0.5, rx = Math.min(74, W * 0.14), ry = rx * 0.36;
    g.strokeStyle = `${col}aa`; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke(); g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, rx - 6, ry - 3, 0, 0, 7); g.stroke();
    g.fillStyle = `${col}55`; g.beginPath(); for (const [i, [a, b]] of [[0, -0.75], [0.3, -0.35], [0.3, 0.25], [0, 0.75], [-0.3, 0.25], [-0.3, -0.35]].entries()) g[i ? 'lineTo' : 'moveTo'](cx + a * rx, cy + b * ry); g.fill();
    for (let y = G; y < H; y += 6) if (Math.abs(y - cy) > ry + 2) R(cx - 1, y, 2, 3, `${col}88`);
    const v = g.createRadialGradient(cx, H * 0.55, W * 0.28, cx, H * 0.55, W * 0.68); v.addColorStop(0, '#00000000'); v.addColorStop(1, '#000000a0'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }

  // pads: [{ x, y, side, dead }] in the order front, top, bottom for each side
  return function draw(pg, { VW, VH, gTop, t, cheer, dark, pads }) {
    const k = `${VW},${VH},${gTop}`; if (k !== key) { key = k; W = VW; H = VH; G = gTop; build(); }
    pg.drawImage(back, 0, 0);
    pg.save(); pg.beginPath(); pg.rect(0, 0, W, G - 13); pg.clip();
    rows.forEach((r, i) => pg.drawImage(r.c, 0, Math.round(r.y - Math.abs(Math.sin(t * r.sp + i * 1.3)) * (1 + cheer * 4))));
    for (let i = 0; i < 3; i++) { const q = Math.floor(t * 5 + i * 0.33), on = hash(q * 7 + i) > 0.72 - cheer * 0.4; if (on) { const x = hash(q + i * 13) * W, y = G * 0.4 + hash(q * 3 + i) * (G * 0.45); pg.fillStyle = '#ffffff'; pg.fillRect(Math.round(x) - 1, Math.round(y), 4, 1); pg.fillRect(Math.round(x), Math.round(y) - 1, 2, 3); } }
    pg.restore();
    pg.save(); pg.beginPath(); pg.rect(0, G - 12, W, 11); pg.clip(); for (let x = -((t * 14) % lw); x < W; x += lw) drawText(pg, line, Math.round(x), G - 10, 1, `${col}5c`); pg.restore();
    // sweeping light cones
    pg.save(); pg.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const x0 = W * [0.06, 0.94, 0.3, 0.7][i], x1 = W * 0.5 + Math.sin(t * (0.35 + i * 0.07) + i * 2) * W * 0.42, y1 = G + (H - G) * 0.6, q = pg.createLinearGradient(x0, 16, x1, y1); q.addColorStop(0, i < 2 ? '#bfe4ff30' : `${col}30`); q.addColorStop(1, '#00000000'); pg.fillStyle = q; pg.beginPath(); pg.moveTo(x0 - 2, 18); pg.lineTo(x0 + 2, 18); pg.lineTo(x1 + 34, y1); pg.lineTo(x1 - 34, y1); pg.fill(); }
    pg.restore();
    // pads, joined into a triangle whose tip points at the enemy
    for (const s of [0, 1]) {
      const p = pads.filter((q) => q.side === s); pg.strokeStyle = `${SIDE[s]}${Math.floor(t * 2) % 2 ? '66' : '50'}`; pg.lineWidth = 2; pg.beginPath(); p.forEach((q, i) => pg[i ? 'lineTo' : 'moveTo'](q.x, q.y)); pg.closePath(); pg.stroke(); pg.fillStyle = `${SIDE[s]}12`; pg.fill();
      for (const q of p) {
        const hex = (r, y) => { pg.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; pg[i ? 'lineTo' : 'moveTo'](Math.round(q.x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.3)); } pg.closePath(); };
        hex(38, q.y + 4); pg.fillStyle = '#070b12'; pg.fill(); hex(38, q.y); pg.fillStyle = '#2a3549'; pg.fill(); pg.strokeStyle = q.dead ? '#48536a' : SIDE[s]; pg.lineWidth = 2; pg.stroke(); hex(29, q.y); pg.strokeStyle = '#0e1420'; pg.lineWidth = 1; pg.stroke();
      }
    }
    if (dark > 0.01) { pg.fillStyle = `rgba(3,4,10,${dark})`; pg.fillRect(0, 0, W, H); }
  };
}
