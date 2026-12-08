// Field-worn armour paint, ported 1:1 from the Remotion episode renderer
// (src/components/mech/textures.ts getArmorPBR). Plain JS for the game.
import * as THREE from '../vendor/three.module.js';

const textureCache = new Map();
const pbrCache = new Map();

function createCanvas(width, height){
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function hash01(x, y){
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function finalizeTexture(
  key,
  canvas,
  isColor,
  repeat = 1,
){
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** Field-paint version of a color: less saturated, a bit darker (military, not candy). */
export function militaryTone(hexColor, sat = 0.68, light = 0.86){
  const c = new THREE.Color(hexColor);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s * sat, hsl.l * light);
  return `#${c.getHexString()}`;
}

/**
 * Tileable field-worn paint (albedo + roughness). Sampled triplanar in object space by
 * ArmorMat, so it carries no panel lines or rivets of its own (the geometry has those)
 * and every element is drawn wrapped so the tile repeats without seams.
 */
export function getArmorPBR(hexColor, rawWear = 0.25){
  const wear = Math.max(rawWear, 0.45);
  const key = `pbr2:${hexColor}:${wear.toFixed(2)}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const size = 512;
  const mapCanvas = createCanvas(size, size);
  const roughCanvas = createCanvas(size, size);
  const m = mapCanvas.getContext('2d');
  const r = roughCanvas.getContext('2d');

  if (m && r) {
    // Draw fn at the 9 wrap offsets so anything crossing an edge reappears on the other side.
    const wrapped = (fn) => {
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) fn(dx, dy);
    };
    const blob = (ctx, x, y, rad, rgba, edge) => {
      wrapped((dx, dy) => {
        const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad);
        g.addColorStop(0, rgba);
        g.addColorStop(1, edge);
        ctx.fillStyle = g;
        ctx.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2);
      });
    };

    m.fillStyle = militaryTone(hexColor);
    m.fillRect(0, 0, size, size);
    const baseRough = Math.round(185 + wear * 40);
    r.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
    r.fillRect(0, 0, size, size);

    // Large soft mottling: uneven field respray and sun fade
    for (let i = 0; i < 46; i++) {
      const dark = hash01(i, 5) > 0.5;
      blob(
        m,
        hash01(i, 1) * size,
        hash01(i, 2) * size,
        50 + hash01(i, 3) * 120,
        dark ? 'rgba(12,10,8,0.10)' : 'rgba(225,215,195,0.07)',
        dark ? 'rgba(12,10,8,0)' : 'rgba(225,215,195,0)',
      );
    }
    for (let i = 0; i < 30; i++) {
      blob(r, hash01(i, 7) * size, hash01(i, 8) * size, 40 + hash01(i, 9) * 90, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0)');
    }

    // Fine speckle (spray texture / dust)
    for (let i = 0; i < 4200; i++) {
      const x = hash01(i, 11) * size;
      const y = hash01(i, 12) * size;
      const s = 1 + hash01(i, 13) * 2.2;
      m.fillStyle = hash01(i, 14) > 0.5 ? 'rgba(0,0,0,0.09)' : 'rgba(255,245,230,0.06)';
      m.fillRect(x, y, s, s);
    }

    // Vertical weathering streaks (rain-washed grime), wrapped top/bottom
    for (let i = 0; i < Math.round(18 + wear * 30); i++) {
      const x = hash01(i, 21) * size;
      const y0 = hash01(i, 22) * size;
      const len = 40 + hash01(i, 23) * 160;
      const w = 1.5 + hash01(i, 24) * 5;
      wrapped((dx, dy) => {
        const g = m.createLinearGradient(0, y0 + dy, 0, y0 + dy + len);
        g.addColorStop(0, 'rgba(22,17,12,0.22)');
        g.addColorStop(1, 'rgba(22,17,12,0)');
        m.fillStyle = g;
        m.fillRect(x + dx, y0 + dy, w, len);
      });
    }

    // Scratches: thin bright gouges through the paint, glossier than the paint
    for (let i = 0; i < Math.round(40 + wear * 60); i++) {
      const x = hash01(i, 31) * size;
      const y = hash01(i, 32) * size;
      const a = (hash01(i, 33) - 0.5) * Math.PI;
      const len = 8 + hash01(i, 34) * 34;
      wrapped((dx, dy) => {
        m.strokeStyle = 'rgba(170,172,168,0.32)';
        m.lineWidth = 1;
        m.beginPath();
        m.moveTo(x + dx, y + dy);
        m.lineTo(x + dx + Math.cos(a) * len, y + dy + Math.sin(a) * len);
        m.stroke();
        r.strokeStyle = 'rgb(110,110,110)';
        r.lineWidth = 1.2;
        r.beginPath();
        r.moveTo(x + dx, y + dy);
        r.lineTo(x + dx + Math.cos(a) * len, y + dy + Math.sin(a) * len);
        r.stroke();
      });
    }

    // Paint chips: clusters of bare steel with a dark primer rim
    for (let c = 0; c < Math.round(8 + wear * 14); c++) {
      const cx = hash01(c, 41) * size;
      const cy = hash01(c, 42) * size;
      for (let k = 0; k < 7; k++) {
        const x = cx + (hash01(c * 7 + k, 43) - 0.5) * 40;
        const y = cy + (hash01(c * 7 + k, 44) - 0.5) * 30;
        const w = 2 + hash01(c * 7 + k, 45) * 9;
        const h = 2 + hash01(c * 7 + k, 46) * 6;
        wrapped((dx, dy) => {
          m.fillStyle = 'rgba(25,22,19,0.5)';
          m.fillRect(x + dx - 1.5, y + dy - 1.5, w + 3, h + 3);
          m.fillStyle = 'rgba(128,128,124,0.85)';
          m.fillRect(x + dx, y + dy, w, h);
          r.fillStyle = 'rgb(90,90,90)';
          r.fillRect(x + dx, y + dy, w, h);
        });
      }
    }

    // A few soft rust blooms
    for (let i = 0; i < Math.round((wear - 0.3) * 20); i++) {
      blob(m, hash01(i, 51) * size, hash01(i, 52) * size, 10 + hash01(i, 53) * 22, 'rgba(110,50,22,0.35)', 'rgba(110,50,22,0)');
    }
  }

  const set = {
    map: finalizeTexture(`${key}:map`, mapCanvas, true, 1),
    roughnessMap: finalizeTexture(`${key}:rough`, roughCanvas, false, 1),
  };
  pbrCache.set(key, set);
  return set;
}

