// v2.12 walk mode: between babak the squad marches through a 2D parallax strip themed after the
// chapter's biome. Layers are painted once per biome into small pixel canvases and scrolled with
// CSS transforms (composited, no per-frame JS), so it costs next to nothing on a phone.

// sky top/bottom, far + mid silhouette colours, ground colours, accent (windows, lava, lights)
const LOOK = {
  concrete: { sky: ['#121b24', '#38495a'], far: '#1d2a36', mid: '#26333f', gnd: ['#3a424a', '#262c32', '#e2ad2b'], acc: '#45e3ff', far_k: 'city', mid_k: 'base' },
  ruins: { sky: ['#1f1514', '#6a3f2c'], far: '#2a1f1b', mid: '#352923', gnd: ['#4a4038', '#2e2722', '#8a6a4a'], acc: '#ff8a3a', far_k: 'broken', mid_k: 'rubble' },
  snow: { sky: ['#6f8aa0', '#cfdde8'], far: '#9db1c2', mid: '#7f95a8', gnd: ['#b9c7d2', '#93a4b2', '#5d7a90'], acc: '#9ff0ff', far_k: 'peaks', mid_k: 'pines' },
  desert: { sky: ['#b86f3a', '#f2c27a'], far: '#c48c58', mid: '#9a6a40', gnd: ['#8a7350', '#5e4e36', '#e2ad2b'], acc: '#ffb84a', far_k: 'dunes', mid_k: 'mesa' },
  jungle: { sky: ['#13261b', '#47663a'], far: '#1f3524', mid: '#18291b', gnd: ['#3d4a32', '#262f20', '#c8b040'], acc: '#7dff8a', far_k: 'hills', mid_k: 'trees' },
  neon: { sky: ['#0c0a1a', '#2c1a44'], far: '#17142a', mid: '#1f1c32', gnd: ['#2c2f3e', '#1a1c26', '#ff3ad8'], acc: '#ff3ad8', far_k: 'city', mid_k: 'towers' },
  ash: { sky: ['#1c0a07', '#7a2810'], far: '#2a120c', mid: '#21110d', gnd: ['#3a302c', '#221b18', '#ff6a2a'], acc: '#ff5a2a', far_k: 'volcano', mid_k: 'rocks' },
  toxic: { sky: ['#141c0e', '#4a5a22'], far: '#1e2a16', mid: '#26321c', gnd: ['#35402e', '#1f261b', '#c6ff3a'], acc: '#b4ff3a', far_k: 'stacks', mid_k: 'drums' },
};
export const lookOf = (biome) => LOOK[biome] || LOOK.concrete;

const TW = 256, TH = 96; // one tile; the layer repeats it twice and slides by one tile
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

function silhouette(g, kind, col, acc, r, base) {
  g.fillStyle = col;
  const rect = (x, y, w, h) => wrap((xx) => g.fillRect(Math.round(xx), Math.round(y), Math.round(w), Math.round(h)), x, w);
  const tri = (x, w, h) => wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + w / 2, base - h); g.lineTo(xx + w, base); g.fill(); }, x, w);
  const bump = (x, w, h) => wrap((xx) => { g.beginPath(); g.ellipse(xx + w / 2, base, w / 2, h, 0, Math.PI, 0); g.fill(); }, x, w);
  const lights = (x, y, w, h, p) => {
    g.fillStyle = acc;
    for (let yy = y + 3; yy < base - 2; yy += 5) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (r() < p) wrap((q) => g.fillRect(q, yy, 1, 2), xx, 1);
    g.fillStyle = col;
  };
  switch (kind) {
    case 'city': case 'towers':
      for (let x = 0; x < TW;) {
        const w = 10 + r() * (kind === 'towers' ? 14 : 22), h = 18 + r() * (kind === 'towers' ? 52 : 34);
        rect(x, base - h, w, h);
        if (r() < 0.3) rect(x + w / 2 - 1, base - h - 8, 2, 8);
        lights(x, base - h, w, h, kind === 'towers' ? 0.35 : 0.12);
        x += w + r() * 4;
      }
      break;
    case 'broken':
      for (let x = 0; x < TW;) {
        const w = 12 + r() * 20, h = 14 + r() * 30;
        wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx, base - h); g.lineTo(xx + w * 0.4, base - h + 6 + r() * 6); g.lineTo(xx + w * 0.7, base - h - 4); g.lineTo(xx + w, base - h * 0.6); g.lineTo(xx + w, base); g.fill(); }, x, w);
        x += w + 2 + r() * 8;
      }
      break;
    case 'base':
      for (let x = 0; x < TW;) {
        const k = r();
        if (k < 0.35) { const w = 34 + r() * 20, h = 16 + r() * 8; bump(x, w, h); x += w + 6; }
        else if (k < 0.55) { rect(x, base - 34, 2, 34); rect(x - 6, base - 36, 14, 3); g.fillStyle = acc; wrap((xx) => g.fillRect(xx, base - 38, 2, 2), x, 2); g.fillStyle = col; x += 18; }
        else { rect(x, base - 10, 30, 10); for (let i = 0; i < 30; i += 6) rect(x + i, base - 14, 1, 4); x += 34 + r() * 10; }
      }
      break;
    case 'rubble': case 'rocks': case 'drums':
      for (let x = 0; x < TW;) {
        const w = 6 + r() * 16, h = 4 + r() * (kind === 'rocks' ? 16 : 9);
        if (kind === 'drums') { rect(x, base - 9, 6, 9); g.fillStyle = acc; rect(x + 1, base - 6, 4, 1); g.fillStyle = col; x += 8 + r() * 26; continue; }
        wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + w * 0.3, base - h); g.lineTo(xx + w * 0.8, base - h * 0.7); g.lineTo(xx + w, base); g.fill(); }, x, w);
        if (kind === 'rocks' && r() < 0.4) { g.fillStyle = acc; rect(x + w * 0.4, base - 2, w * 0.3, 2); g.fillStyle = col; }
        x += w + r() * 14;
      }
      break;
    case 'peaks': for (let x = -20; x < TW; x += 30 + r() * 30) tri(x, 50 + r() * 40, 26 + r() * 34); break;
    case 'volcano':
      for (let x = -10; x < TW; x += 40 + r() * 30) tri(x, 50 + r() * 30, 20 + r() * 20);
      tri(90, 120, 58); g.fillStyle = acc; rect(146, base - 58, 8, 3); g.fillStyle = col;
      break;
    case 'dunes': case 'hills': for (let x = -20; x < TW; x += 40 + r() * 30) bump(x, 70 + r() * 50, 12 + r() * (kind === 'hills' ? 26 : 14)); break;
    case 'mesa':
      for (let x = 0; x < TW;) { const w = 20 + r() * 40, h = 14 + r() * 20; wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + 5, base - h); g.lineTo(xx + w - 5, base - h); g.lineTo(xx + w, base); g.fill(); }, x, w); x += w + 20 + r() * 40; }
      break;
    case 'pines': case 'trees':
      for (let x = 0; x < TW; x += 5 + r() * 12) {
        const h = 16 + r() * 26, w = 8 + r() * 8;
        if (kind === 'pines') tri(x, w, h);
        else { rect(x + w / 2 - 1, base - h * 0.5, 2, h * 0.5); wrap((xx) => { g.beginPath(); g.arc(xx + w / 2, base - h * 0.6, w * 0.75, 0, Math.PI * 2); g.fill(); }, x, w); }
      }
      break;
    case 'stacks':
      for (let x = 0; x < TW;) { const w = 14 + r() * 8, h = 30 + r() * 26; wrap((xx) => { g.beginPath(); g.moveTo(xx, base); g.lineTo(xx + 3, base - h); g.lineTo(xx + w - 3, base - h); g.lineTo(xx + w, base); g.fill(); }, x, w); x += w + 30 + r() * 40; }
      break;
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
      gr.addColorStop(0, L.sky[0]); gr.addColorStop(1, L.sky[1]);
      g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
      const r = rng(seed);
      g.fillStyle = '#ffffff22';
      for (let i = 0; i < 26; i++) g.fillRect(Math.floor(r() * TW), Math.floor(r() * TH * 0.5), 1, 1);
    }),
    far: tile((g) => silhouette(g, L.far_k, L.far, L.acc, rng(seed + 1), TH)),
    mid: tile((g) => silhouette(g, L.mid_k, L.mid, L.acc, rng(seed + 2), TH)),
    gnd: tile((g) => {
      const [base, dark, line] = L.gnd, r = rng(seed + 3);
      g.fillStyle = base; g.fillRect(0, 0, TW, TH);
      g.fillStyle = dark; g.fillRect(0, 0, TW, 3);
      for (let x = 0; x < TW; x += 32) { g.fillStyle = line; g.fillRect(x + 6, Math.round(TH * 0.45), 14, 3); }
      g.fillStyle = dark;
      for (let i = 0; i < 70; i++) g.fillRect(Math.floor(r() * TW), 5 + Math.floor(r() * (TH - 6)), 2, 1);
    }),
  };
  cache.set(biome, out);
  return out;
}
