// v2.17 HD parallax backdrop: rich atmospheric 512x192 biome layers painted once per biome
// and scrolled with GPU-composited CSS transforms.

// sky top/mid/horizon, far + mid silhouette colours, ground colours, accent, haze glow
const LOOK = {
  concrete: { sky: ['#0a121c', '#1c2f44', '#4e6980'], far: '#172330', mid: '#202e3c', gnd: ['#363f48', '#1e242b', '#e2ad2b'], acc: '#45e3ff', haze: '#45e3ff', far_k: 'city', mid_k: 'base' },
  ruins: { sky: ['#140d0e', '#3d2119', '#944e32'], far: '#241815', mid: '#32221d', gnd: ['#443a33', '#27201c', '#d08a4a'], acc: '#ff8a3a', haze: '#ff7a3a', far_k: 'broken', mid_k: 'rubble' },
  snow: { sky: ['#2e4866', '#6989a6', '#d8e7f2'], far: '#6f879c', mid: '#536c82', gnd: ['#b2c2ce', '#7d92a3', '#45e3ff'], acc: '#9ff0ff', haze: '#d8f0ff', far_k: 'peaks', mid_k: 'pines' },
  desert: { sky: ['#5a2e16', '#b86832', '#f7cb82'], far: '#995e36', mid: '#754626', gnd: ['#8b6e4b', '#56432c', '#ffd34a'], acc: '#ffb84a', haze: '#ffd088', far_k: 'dunes', mid_k: 'mesa' },
  jungle: { sky: ['#091711', '#1e3e28', '#5c7c48'], far: '#162b1c', mid: '#102115', gnd: ['#35422c', '#1e2718', '#c8b040'], acc: '#7dff8a', haze: '#7dff8a', far_k: 'hills', mid_k: 'trees' },
  neon: { sky: ['#070514', '#1b1138', '#4a1d66'], far: '#140f2b', mid: '#1c1736', gnd: ['#262938', '#141620', '#ff3ad8'], acc: '#ff3ad8', haze: '#ff3ad8', far_k: 'city', mid_k: 'towers' },
  ash: { sky: ['#120504', '#4a1309', '#b83d14'], far: '#250e09', mid: '#1b0b08', gnd: ['#362a26', '#1c1513', '#ff6a2a'], acc: '#ff5a2a', haze: '#ff5a2a', far_k: 'volcano', mid_k: 'rocks' },
  toxic: { sky: ['#0b1308', '#263814', '#667a28'], far: '#182411', mid: '#1f2d16', gnd: ['#303c28', '#192115', '#c6ff3a'], acc: '#b4ff3a', haze: '#b4ff3a', far_k: 'stacks', mid_k: 'drums' },
};
export const lookOf = (biome) => LOOK[biome] || LOOK.concrete;

const TW = 512, TH = 192; // HD seamless tile; repeated twice and slid by one tile
const cache = new Map();

// tiny seeded rng so a biome always looks the same
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function tile(paint) {
  const c = document.createElement('canvas');
  c.width = TW; c.height = TH;
  const g = c.getContext('2d');
  paint(g);
  return c.toDataURL('image/png');
}
// draw at x and x±TW so shapes crossing the seam wrap around
const wrap = (fn, x, w) => { fn(x); if (x + w > TW) fn(x - TW); if (x < 0) fn(x + TW); };

function silhouette(g, kind, col, acc, r, base, isFar) {
  const rect = (x, y, w, h) => wrap((xx) => g.fillRect(Math.round(xx), Math.round(y), Math.round(w), Math.round(h)), x, w);
  const tri = (x, w, h) => wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + w / 2, base - h); g.lineTo(xx + w, base); g.closePath(); g.fill(); }, x, w);
  const bump = (x, w, h) => wrap((xx) => { g.beginPath(); g.ellipse(xx + w / 2, base, w / 2, h, 0, Math.PI, 0); g.fill(); }, x, w);
  const lights = (x, y, w, h, p) => {
    for (let yy = y + 6; yy < base - 6; yy += 9) {
      for (let xx = x + 4; xx < x + w - 4; xx += 7) {
        if (r() < p) {
          g.fillStyle = r() < 0.25 ? '#ffffffcc' : acc;
          wrap((q) => g.fillRect(Math.round(q), Math.round(yy), 2, 3), xx, 2);
        }
      }
    }
    g.fillStyle = col;
  };
  g.fillStyle = col;
  switch (kind) {
    case 'city': case 'towers':
      for (let x = 0; x < TW;) {
        const w = 18 + r() * (kind === 'towers' ? 28 : 40), h = 34 + r() * (kind === 'towers' ? 112 : 76);
        g.fillStyle = col;
        rect(x, base - h, w, h);
        // subtle lit roof rim
        g.fillStyle = '#ffffff18';
        rect(x, base - h, w, 2);
        // stepped roof or spire
        g.fillStyle = col;
        if (r() < 0.45) { const sw = w * 0.55; rect(x + (w - sw) / 2, base - h - 10, sw, 10); }
        if (r() < 0.35) {
          rect(x + w / 2 - 1, base - h - 22, 2, 22);
          g.fillStyle = '#ff4d6a';
          wrap((xx) => g.fillRect(Math.round(xx - 1), Math.round(base - h - 24), 3, 3), x + w / 2, 3);
        }
        // neon billboard bar on towers
        if (kind === 'towers' && r() < 0.45) {
          g.fillStyle = r() < 0.5 ? '#45e3ff' : acc;
          rect(x + 3, base - h + 12, w - 6, 4);
        }
        lights(x, base - h, w, h, kind === 'towers' ? 0.34 : 0.14);
        x += w + 3 + r() * 9;
      }
      break;
    case 'broken':
      for (let x = 0; x < TW;) {
        const w = 24 + r() * 38, h = 28 + r() * 68;
        g.fillStyle = col;
        wrap((xx) => {
          g.beginPath(); g.moveTo(xx, base); g.lineTo(xx, base - h);
          g.lineTo(xx + w * 0.35, base - h + 10 + r() * 14);
          g.lineTo(xx + w * 0.65, base - h - 6);
          g.lineTo(xx + w, base - h * 0.58); g.lineTo(xx + w, base); g.closePath(); g.fill();
        }, x, w);
        if (r() < 0.4) {
          // distant burning glow inside ruins
          wrap((xx) => {
            const gr = g.createRadialGradient(xx + w * 0.5, base - 6, 2, xx + w * 0.5, base - 6, w * 0.55);
            gr.addColorStop(0, acc + '66'); gr.addColorStop(1, acc + '00');
            g.fillStyle = gr; g.fillRect(xx, base - w * 0.6, w, w * 0.6);
          }, x, w);
        }
        x += w + 6 + r() * 14;
      }
      break;
    case 'base':
      for (let x = 0; x < TW;) {
        const k = r();
        g.fillStyle = col;
        if (k < 0.35) {
          const w = 64 + r() * 44, h = 30 + r() * 18;
          bump(x, w, h);
          g.fillStyle = acc + 'aa'; rect(x + w * 0.35, base - h * 0.45, w * 0.3, 3);
          x += w + 12;
        } else if (k < 0.6) {
          rect(x, base - 72, 4, 72); rect(x - 12, base - 76, 28, 5);
          rect(x - 6, base - 52, 16, 3);
          g.fillStyle = acc; wrap((xx) => g.fillRect(Math.round(xx - 1), base - 80, 4, 4), x + 2, 4);
          x += 36;
        } else {
          rect(x, base - 22, 58, 22);
          g.fillStyle = '#ffffff14'; rect(x, base - 22, 58, 2);
          g.fillStyle = col;
          for (let i = 4; i < 56; i += 10) rect(x + i, base - 30, 2, 8);
          x += 66 + r() * 20;
        }
      }
      break;
    case 'rubble': case 'rocks': case 'drums':
      for (let x = 0; x < TW;) {
        const w = 14 + r() * 32, h = 10 + r() * (kind === 'rocks' ? 32 : 18);
        g.fillStyle = col;
        if (kind === 'drums') {
          rect(x, base - 18, 12, 18);
          g.fillStyle = acc; rect(x + 2, base - 12, 8, 2);
          g.fillStyle = acc + '33'; rect(x - 2, base - 3, 16, 3);
          x += 18 + r() * 42;
          continue;
        }
        wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + w * 0.28, base - h); g.lineTo(xx + w * 0.78, base - h * 0.72); g.lineTo(xx + w, base); g.closePath(); g.fill(); }, x, w);
        if (kind === 'rocks' && r() < 0.5) { g.fillStyle = acc; rect(x + w * 0.35, base - 4, w * 0.35, 3); }
        x += w + 4 + r() * 22;
      }
      break;
    case 'peaks':
      for (let x = -30; x < TW; x += 54 + r() * 54) {
        const w = 96 + r() * 84, h = 52 + r() * 72;
        g.fillStyle = col; tri(x, w, h);
        // sunlit snow cap
        g.fillStyle = '#eef7ff44';
        wrap((xx) => { g.beginPath(); g.moveTo(xx + w / 2, base - h); g.lineTo(xx + w * 0.66, base - h * 0.62); g.lineTo(xx + w * 0.48, base - h * 0.72); g.lineTo(xx + w * 0.37, base - h * 0.66); g.closePath(); g.fill(); }, x, w);
      }
      break;
    case 'volcano':
      for (let x = -20; x < TW; x += 68 + r() * 56) { g.fillStyle = col; tri(x, 96 + r() * 64, 40 + r() * 42); }
      g.fillStyle = col; tri(170, 230, 118);
      // glowing caldera + lava vein
      g.fillStyle = acc;
      rect(278, base - 118, 16, 5);
      wrap((xx) => {
        const gr = g.createRadialGradient(xx, base - 116, 4, xx, base - 116, 54);
        gr.addColorStop(0, '#ff9a3a99'); gr.addColorStop(1, '#ff5a2a00');
        g.fillStyle = gr; g.fillRect(xx - 54, base - 170, 108, 108);
      }, 286, 108);
      break;
    case 'dunes': case 'hills':
      for (let x = -30; x < TW; x += 72 + r() * 60) { g.fillStyle = col; bump(x, 140 + r() * 96, 24 + r() * (kind === 'hills' ? 54 : 30)); }
      break;
    case 'mesa':
      for (let x = 0; x < TW;) {
        const w = 44 + r() * 78, h = 28 + r() * 42;
        g.fillStyle = col;
        wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + 12, base - h); g.lineTo(xx + w - 12, base - h); g.lineTo(xx + w, base); g.closePath(); g.fill(); }, x, w);
        g.fillStyle = '#ffd08826'; rect(x + 12, base - h, w - 24, 3);
        x += w + 32 + r() * 68;
      }
      break;
    case 'pines': case 'trees':
      for (let x = 0; x < TW; x += 10 + r() * 20) {
        const h = 32 + r() * 52, w = 16 + r() * 16;
        g.fillStyle = col;
        if (kind === 'pines') {
          tri(x, w, h);
          tri(x - 2, w + 4, h * 0.65);
        } else {
          rect(x + w / 2 - 2, base - h * 0.52, 4, h * 0.52);
          wrap((xx) => { g.beginPath(); g.arc(xx + w / 2, base - h * 0.62, w * 0.78, 0, Math.PI * 2); g.fill(); }, x, w);
        }
      }
      break;
    case 'stacks':
      for (let x = 0; x < TW;) {
        const w = 28 + r() * 16, h = 58 + r() * 54;
        g.fillStyle = col;
        wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + 6, base - h); g.lineTo(xx + w - 6, base - h); g.lineTo(xx + w, base); g.closePath(); g.fill(); }, x, w);
        g.fillStyle = acc + '66'; rect(x + 7, base - h + 6, w - 14, 3);
        // rising steam/toxic plume
        wrap((xx) => {
          const gr = g.createRadialGradient(xx + w / 2, base - h - 18, 4, xx + w / 2, base - h - 18, 30);
          gr.addColorStop(0, acc + '33'); gr.addColorStop(1, acc + '00');
          g.fillStyle = gr; g.fillRect(xx - 20, base - h - 48, w + 40, 60);
        }, x, w);
        x += w + 48 + r() * 64;
      }
      break;
  }
  // atmospheric depth mist along the horizon edge of far layer
  if (isFar) {
    const hz = g.createLinearGradient(0, base - 46, 0, base);
    hz.addColorStop(0, '#00000000'); hz.addColorStop(1, acc + '22');
    g.fillStyle = hz; g.fillRect(0, base - 46, TW, 46);
  }
}

// data URLs for the 4 layers of a biome
export function layers(biome) {
  if (cache.has(biome)) return cache.get(biome);
  const L = lookOf(biome);
  const seed = [...biome].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  const out = {
    sky: tile((g) => {
      const gr = g.createLinearGradient(0, 0, 0, TH);
      gr.addColorStop(0, L.sky[0]); gr.addColorStop(0.55, L.sky[1]); gr.addColorStop(1, L.sky[2]);
      g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
      const r = rng(seed);
      // subtle horizon atmospheric glow
      const glow = g.createLinearGradient(0, TH * 0.58, 0, TH);
      glow.addColorStop(0, L.haze + '00'); glow.addColorStop(1, L.haze + '30');
      g.fillStyle = glow; g.fillRect(0, TH * 0.58, TW, TH * 0.42);
      // soft layered clouds / haze bands
      for (let i = 0; i < 14; i++) {
        const cx = r() * TW, cy = 18 + r() * TH * 0.55, rw = 42 + r() * 76, rh = 8 + r() * 14;
        wrap((xx) => {
          const cg = g.createRadialGradient(xx, cy, 2, xx, cy, rw);
          cg.addColorStop(0, '#ffffff14'); cg.addColorStop(1, '#ffffff00');
          g.fillStyle = cg; g.beginPath(); g.ellipse(xx, cy, rw, rh, 0, 0, Math.PI * 2); g.fill();
        }, cx, rw * 2);
      }
      // stars / distant lights in upper sky
      for (let i = 0; i < 42; i++) {
        g.fillStyle = r() < 0.25 ? '#ffffff55' : '#ffffff26';
        g.fillRect(Math.floor(r() * TW), Math.floor(r() * TH * 0.46), 1.5, 1.5);
      }
      // subtle sun/moon/glow disc
      const sx = TW * 0.74, sy = TH * 0.32;
      const sg = g.createRadialGradient(sx, sy, 4, sx, sy, 58);
      sg.addColorStop(0, '#ffffff55'); sg.addColorStop(0.25, L.haze + '33'); sg.addColorStop(1, L.haze + '00');
      g.fillStyle = sg; g.fillRect(sx - 58, sy - 58, 116, 116);
    }),
    far: tile((g) => silhouette(g, L.far_k, L.far, L.acc, rng(seed + 1), TH, true)),
    mid: tile((g) => silhouette(g, L.mid_k, L.mid, L.acc, rng(seed + 2), TH, false)),
    gnd: tile((g) => {
      const [base, dark, line] = L.gnd, r = rng(seed + 3);
      const gr = g.createLinearGradient(0, 0, 0, TH);
      gr.addColorStop(0, dark); gr.addColorStop(0.14, base); gr.addColorStop(1, dark);
      g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
      // top curb + subtle hazard edge
      g.fillStyle = '#00000044'; g.fillRect(0, 0, TW, 6);
      g.fillStyle = line + '55'; g.fillRect(0, 6, TW, 2);
      // expansion seams
      g.fillStyle = '#00000028';
      for (let x = 0; x < TW; x += 64) g.fillRect(x, 8, 2, TH - 8);
      // subtle road centerline dashes
      for (let x = 0; x < TW; x += 64) { g.fillStyle = line + '44'; g.fillRect(x + 14, Math.round(TH * 0.48), 28, 3); }
      // surface grain & pebbles
      for (let i = 0; i < 220; i++) {
        g.fillStyle = r() < 0.5 ? '#00000028' : '#ffffff12';
        g.fillRect(Math.floor(r() * TW), 10 + Math.floor(r() * (TH - 12)), 2 + Math.floor(r() * 4), 1.5);
      }
    }),
  };
  cache.set(biome, out);
  return out;
}
