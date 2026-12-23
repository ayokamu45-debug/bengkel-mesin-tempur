// Pixel gacha wheel. Slice size follows drop chance (with a minimum width); items arrive rarest → commonest.
import { TIER, sliceWeight } from './data.js?v=10';
import { drawText, measure } from './pixfont.js';

const TAU = Math.PI * 2;

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export function createWheel(canvas, { onTick } = {}) {
  const ctx = canvas.getContext('2d');
  const art = document.createElement('canvas');
  const actx = art.getContext('2d');
  let size = 0, R = 0, slices = [], rotation = 0, anim = null, hubText = '', lastIdx = -1;

  function layout(cssSize) {
    size = Math.max(160, Math.floor(cssSize / 2) * 2);
    canvas.width = canvas.height = size;
    canvas.style.width = canvas.style.height = `${size}px`;
    art.width = art.height = size;
    R = size / 2 - 6;
  }

  function paintArt() {
    const c = size / 2;
    actx.clearRect(0, 0, size, size);
    actx.imageSmoothingEnabled = false;
    slices.forEach((s, i) => {
      const t = TIER[s.item.tier];
      actx.beginPath();
      actx.moveTo(c, c);
      actx.arc(c, c, R, s.a0 - Math.PI / 2, s.a1 - Math.PI / 2);
      actx.closePath();
      const fill = s.item.fill || t.fill;
      actx.fillStyle = i % 2 ? shade(fill, -0.035) : fill;
      actx.fill();
    });
    // dividers: thin within a tier, bright between tiers
    slices.forEach((s, i) => {
      const prev = slices[(i - 1 + slices.length) % slices.length];
      const edge = prev.item.tier !== s.item.tier || !!s.item.fill;
      const a = s.a0 - Math.PI / 2;
      actx.strokeStyle = edge ? '#e6edf2' : '#0b101699';
      actx.lineWidth = edge ? 2 : 1;
      actx.beginPath();
      actx.moveTo(c + Math.cos(a) * R * 0.3, c + Math.sin(a) * R * 0.3);
      actx.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R);
      actx.stroke();
    });
    // mythic + legendary: coloured edge
    for (const s of slices) if (TIER[s.item.tier].rank >= 4) {
      actx.strokeStyle = TIER[s.item.tier].color;
      actx.lineWidth = 2;
      actx.beginPath();
      actx.arc(c, c, Math.max(0, R - 1), s.a0 - Math.PI / 2, s.a1 - Math.PI / 2);
      actx.stroke();
    }
    // labels: radial, from the rim inward; bigger font where the slice is wide enough
    const hubR = R * 0.3;
    for (const s of slices) {
      const t = TIER[s.item.tier];
      const span = s.a1 - s.a0;
      const text = s.item.short;
      let scale = 0;
      for (const k of [2, 1]) {
        const len = measure(text) * k;
        const rIn = R - 6 - len;
        if (rIn >= hubR + 4 && span * rIn >= 7 * k + 3) { scale = k; break; }
      }
      if (!scale) { // too thin for a name: mark it with a glowing pip at the rim
        const mid = (s.a0 + s.a1) / 2 - Math.PI / 2;
        actx.fillStyle = s.item.ink || t.ink;
        actx.fillRect(Math.round(c + Math.cos(mid) * (R - 7)) - 2, Math.round(c + Math.sin(mid) * (R - 7)) - 2, 4, 4);
        continue;
      }
      const w = measure(text) * scale;
      const mid = (s.a0 + s.a1) / 2 - Math.PI / 2;
      actx.save();
      actx.translate(c, c);
      actx.rotate(mid);
      // text runs outward→inward along -x after rotating by PI
      actx.translate(R - 6, 0);
      actx.rotate(Math.PI);
      drawText(actx, text, 0, Math.round((-7 * scale) / 2), scale, s.item.ink || t.ink);
      actx.restore();
      void w;
    }
  }

  function draw() {
    const c = size / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = false;
    // Heavy industrial pixel-beveled armored wheel bezel!
    ctx.fillStyle = '#070a10';
    ctx.beginPath(); ctx.arc(c, c, R + 6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#243344';
    ctx.beginPath(); ctx.arc(c, c, R + 4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5c7691'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(c, c, R + 3.5, -Math.PI * 0.85, Math.PI * 0.15); ctx.stroke();
    ctx.strokeStyle = '#0f1722'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(c, c, R + 1, 0, TAU); ctx.stroke();

    // Rotated slice art
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(rotation);
    ctx.drawImage(art, -c, -c);
    ctx.restore();

    // 24 industrial rim bolts + 8 illuminated golden tactical rivet clasps!
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const bx = Math.round(c + Math.cos(a) * (R + 2.5));
      const by = Math.round(c + Math.sin(a) * (R + 2.5));
      if (i % 3 === 0) {
        ctx.fillStyle = '#070a10'; ctx.fillRect(bx - 2, by - 2, 5, 5);
        ctx.fillStyle = '#ffb703'; ctx.fillRect(bx - 1, by - 1, 3, 3);
        ctx.fillStyle = '#fff5cc'; ctx.fillRect(bx - 1, by - 1, 1, 1);
      } else {
        ctx.fillStyle = '#6f879e'; ctx.fillRect(bx - 1, by - 1, 2, 2);
      }
    }

    // Armored Mechanical Center Hub with cyan energy ring & corner screws
    const hub = R * 0.31;
    ctx.fillStyle = '#070a10';
    ctx.beginPath(); ctx.arc(c, c, hub + 2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#182433';
    ctx.beginPath(); ctx.arc(c, c, hub, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#45e3ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c, c, hub - 2, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#0b111a';
    ctx.beginPath(); ctx.arc(c, c, hub - 5, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = i * (TAU / 4) + Math.PI / 4;
      ctx.fillStyle = '#ffd34a';
      ctx.fillRect(Math.round(c + Math.cos(a) * (hub - 3)) - 1, Math.round(c + Math.sin(a) * (hub - 3)) - 1, 2, 2);
    }
    if (hubText) {
      const s = hub > 40 ? 2 : 1;
      drawText(ctx, hubText, Math.round(c - (measure(hubText) * s) / 2), Math.round(c - (7 * s) / 2), s, '#eef7ff', '#070a10');
    }
  }

  // Index of the slice under the pointer (top centre).
  function indexAt(rot) {
    const phi = ((-rot % TAU) + TAU) % TAU;
    const i = slices.findIndex((s) => phi >= s.a0 && phi < s.a1);
    return i < 0 ? slices.length - 1 : i;
  }

  function restFor(i) {
    const s = slices[i];
    return -(s.a0 + s.a1) / 2;
  }

  function tickCheck() {
    const i = indexAt(rotation);
    if (i !== lastIdx) { lastIdx = i; onTick?.(i, !!anim); }
  }

  return {
    resize(cssSize) { layout(cssSize); if (slices.length) { paintArt(); draw(); } },
    setItems(items, restIndex = 0) {
      const total = items.reduce((a, it) => a + sliceWeight(it), 0);
      let acc = 0;
      slices = items.map((item) => {
        const a0 = (acc / total) * TAU;
        acc += sliceWeight(item);
        return { item, a0, a1: (acc / total) * TAU };
      });
      anim = null;
      rotation = restFor(restIndex);
      lastIdx = -1;
      paintArt();
      draw();
      tickCheck();
    },
    setHub(text) { hubText = text; draw(); },
    get spinning() { return !!anim; },
    skip() { if (anim) anim.skip = true; },
    // Spin so the pointer lands inside slice `target`. Resolves when it stops.
    spinTo(target, ms = 4600) {
      const s = slices[target];
      const r = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
      const phi = s.a0 + (s.a1 - s.a0) * (0.2 + 0.6 * r);
      const turns = 6 + Math.floor(r * 2);
      const from = rotation;
      let to = -phi;
      while (to < from + turns * TAU) to += TAU;
      return new Promise((resolve) => {
        const start = performance.now();
        anim = { resolve, skip: false };
        const step = (now) => {
          if (!anim) return;
          const k = anim.skip ? 1 : Math.min(1, (now - start) / ms);
          const e = 1 - Math.pow(1 - k, 4);
          rotation = from + (to - from) * e;
          draw();
          tickCheck();
          if (k < 1) requestAnimationFrame(step);
          else { anim = null; resolve(target); }
        };
        requestAnimationFrame(step);
      });
    },
  };
}
