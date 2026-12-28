// Screen-space rarity effects: pixel confetti burst, light rays, white flash, banner, shake.
// Strength scales with tier rank (0 = RONGSOK … 5 = MITOS, 6 = UNREAL, 7 = UNBOUND).
import { setPixelText } from './pixfont.js';
import { hemat } from './perf.js?v=2';

const S = 3; // CSS px per confetti pixel

export function createFx() {
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  layer.innerHTML = '<div class="fx-rays"></div><canvas class="fx-canvas"></canvas><div class="fx-flash"></div><div class="fx-banner"><div></div><small></small></div>';
  document.body.append(layer);
  const cv = layer.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const rays = layer.querySelector('.fx-rays');
  const flash = layer.querySelector('.fx-flash');
  const banner = layer.querySelector('.fx-banner');
  let parts = [];
  let raf = 0;

  function size() {
    const g = window.gameSize?.() || { w: innerWidth, h: innerHeight };
    cv.width = Math.ceil(g.w / S);
    cv.height = Math.ceil(g.h / S);
  }
  addEventListener('resize', size);
  size();

  function loop() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => (p.life -= 1 / 60) > 0);
    for (const p of parts) {
      p.vy += 0.06; p.vx *= 0.985; p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.col;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
    }
    ctx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(loop) : 0;
  }

  function burst(x, y, n, colors) {
    if (hemat()) n = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3.2;
      parts.push({ x: x / S, y: y / S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6, life: 0.8 + Math.random() * 0.9,
        col: colors[i % colors.length], s: Math.random() < 0.25 ? 2 : 1 });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  return {
    // rank: tier rank, color: tier colour, label: banner text, at: {x,y} in CSS px
    rarity(rank, color, label, at, sub = '') {
      rank = Math.floor(rank); // OMEGA sits between two old ranks
      const g = window.gameSize?.() || { w: innerWidth, h: innerHeight };
      const x = at?.x ?? g.w / 2, y = at?.y ?? g.h / 2;
      const RAINBOW = ['#ff4d6a', '#ffa133', '#ffd34a', '#5bff9b', '#45c8ff', '#c27dff', '#ffffff'];
      if (rank >= 2) burst(x, y, [0, 0, 40, 90, 150, 240, 320, 420][rank], rank >= 7 ? RAINBOW : [color, '#ffffff', color, '#ffd34a']);
      if (rank >= 6) setTimeout(() => burst(x, y, 160, rank >= 7 ? RAINBOW : [color, '#ffffff']), 450);
      if (rank >= 3 && !hemat()) {
        rays.style.setProperty('--c', color);
        rays.style.left = `${x}px`;
        rays.style.top = `${y}px`;
        replay(rays, rank >= 5 ? 'on-big' : 'on');
        replay(document.getElementById('app'), rank >= 4 ? 'shake-big' : 'shake');
      }
      if (rank >= 4) {
        flash.style.setProperty('--c', color);
        replay(flash, 'on');
        setPixelText(banner.firstElementChild, label, { scale: rank >= 5 ? 9 : 7, color, shadow: '#000000', maxWidth: (window.gameSize?.().w || innerWidth) - 20 });
        banner.querySelector('small').textContent = sub;
        replay(banner, 'on');
      }
    },
  };
}
