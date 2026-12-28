// The big stage of the clan war, used by SERBU MARKAS (adu.js) and PERANG BESAR (perang.js): machines half a screen tall with the
// aura of their garage, a front line where two auras press against each other, and clan bases that keep holes in the shape of an aura.
// Only pictures and a clock here, no rules. An aura is always asked for in ONE size (AH) and scaled: pad_aura.js keeps nine sets.
import { drawMecha2D, GRADE_COL } from './mecha2d.js?v=100';
import { drawAura, drawSpirit } from './pad_aura.js?v=2';
import { keyOf, ghostOf, isLow } from './pamer.js?v=1';
import { createFx, TONE } from './tn-fx.js?v=1';
import { drawClanBase } from './clan_base.js?v=1';
import { drawText, measure } from './pixfont.js';
import { rtsProfile } from './balance.js?v=2';
import { hemat } from './perf.js?v=2';

export const SC = 1.87, AH = 126;
const TAU = Math.PI * 2, UP = 50, calm = matchMedia('(prefers-reduced-motion: reduce)'); // UP: extra ground below, for when the camera looks lower
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), cvs = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const colOf = (s) => GRADE_COL[s.grade] || '#e6edf2';
// how a machine attacks: its own weapon
export function kindOf(unit) { try { const b = rtsProfile(unit).cs.basic; return { dmg: b.dmg || 'kin', melee: !!b.melee, armKind: b.armKind || 'cannon' }; } catch { return { dmg: 'kin', melee: false, armKind: 'cannon' }; } }
export const actor = (s, side, kind, o = {}) => ({ s, side, kind, x: 0, y: 0, sc: SC, q: 0, qTo: 0, lit: 0, litTo: 0, ox: 0, oy: 0, push: 0, recoil: 0, swing: 0, flash: 0, alpha: 1, off: Math.random() * 5, ...o });

// the ground, the sky and a ruined city; each side's colour lights its half
function makeField(W, H, hz, left, right, seed) {
  const cv = cvs(W, H), c = cv.getContext('2d'), rnd = (n) => { const q = Math.sin(n * 91.7 + seed * 13) * 43758.5; return q - Math.floor(q); }, box = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  let q = c.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, '#060912'); q.addColorStop(1, '#2a2436'); c.fillStyle = q; c.fillRect(0, 0, W, hz);
  for (const [x, col] of [[0, left], [W, right]]) { q = c.createRadialGradient(x, hz, 0, x, hz, W * 0.52); q.addColorStop(0, `${col}66`); q.addColorStop(1, `${col}00`); c.fillStyle = q; c.fillRect(0, 0, W, hz); }
  for (let i = 0; i < 60; i++) box(rnd(i) * W, rnd(i + 70) * hz * 0.7, 1, 1, i % 4 ? '#6b7690' : '#dfe8f5');
  for (let i = 0; i < W / 14; i++) { const bh = 10 + rnd(i + 200) * 44 * (0.5 + Math.abs(i * 14 - W / 2) / W), x = i * 14; box(x, hz - bh, 15, bh, '#11141f'); if (rnd(i + 300) > 0.6) box(x + 4, hz - bh + 5, 2, 2, '#ffb35c'); if (rnd(i + 340) > 0.75) box(x + 9, hz - bh - 5, 2, 5, '#11141f'); }
  q = c.createLinearGradient(0, hz, 0, H); q.addColorStop(0, '#1b1c24'); q.addColorStop(1, '#2f2c2d'); c.fillStyle = q; c.fillRect(0, hz, W, H - hz); box(0, hz, W, 1, '#4a4652');
  for (const [x, col] of [[0, left], [W, right]]) { q = c.createLinearGradient(x, 0, W / 2, 0); q.addColorStop(0, `${col}34`); q.addColorStop(1, `${col}00`); c.fillStyle = q; c.fillRect(0, hz, W, H - hz); }
  for (let i = 0; i < 120; i++) { const y = hz + 4 + rnd(i + 400) ** 0.8 * (H - hz), z = (y - hz) / (H - hz), w = 3 + rnd(i + 500) * 22 * (0.4 + z); box(rnd(i + 600) * W, y, Math.floor(w), 1 + Math.floor(z * 1.6), i % 3 ? '#15161c' : '#3d3a40'); }
  for (let i = 0; i < 7; i++) { const y = hz + 12 + rnd(i + 700) * (H - hz - 20), x = rnd(i + 800) * W, r = 10 + rnd(i + 900) * 16; c.fillStyle = '#101117'; c.beginPath(); c.ellipse(x, y, r, r * 0.28, 0, 0, 7); c.fill(); c.strokeStyle = '#46424a'; c.beginPath(); c.ellipse(x, y + 1, r, r * 0.28, 0, 0.3, 2.8); c.stroke(); }
  return cv;
}

// cols = [left, right]
export function createPanggung(cv, { cols, seed = 1, onSize = null }) {
  const g = cv.getContext('2d'), F = createFx(g), jobs = [], float = [], tiny = cvs(1, 1).getContext('2d'), warmed = new Map();
  let field = null, W0 = 0, H0 = 0, zig = [], zigT = -1, warmT = 0;
  const P = { F, T: 0, VW: 445, VH: 250, GY: 214, GB: 192, k: 1.5, actors: [], bases: [], dark: 0, darkTo: 0, cam: 0, camTo: 0, zoom: 1, zoomTo: 1, zx: 0, shake: 0, white: 0, freeze: 0, line: false, seam: 0.5, warm: [], speed: 1 };

  let look = 0; // measured only now and then: asking the page for a size right after changing a plate makes it lay everything out again
  P.size = () => {
    if (field && ++look % 12) return W0 > 0;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) { W0 = 0; return false; } if (w === W0 && h === H0) return true;
    W0 = w; H0 = h; P.k = Math.max(1, Math.floor(Math.min(h / 246, w / 440) * 4) / 4); P.VW = Math.ceil(w / P.k); P.VH = Math.ceil(h / P.k); P.GY = P.VH - 36; P.GB = P.GY - 22;
    cv.width = P.VW; cv.height = P.VH; field = makeField(P.VW, P.VH + UP, P.GB - 4, cols[0], cols[1], seed); onSize?.(); return true;
  };
  // everything that happens later runs on the clock of the stage, so a pause stops all of it
  P.at = (ms, fn) => { jobs.push({ t: P.T + ms / 1000, fn }); };
  P.wait = (ms) => new Promise((r) => P.at(ms, r));
  P.clear = () => { jobs.length = 0; };
  P.jolt = (n) => { if (!calm.matches && !hemat()) P.shake = Math.max(P.shake, n); };
  P.pop = (x, y, text, col, s = 2) => float.push({ x, y, text, col, s, t: P.T });

  // ---- bases with holes
  P.base = (clan, x, { sc = 1, flip = false, ratio = 1 } = {}) => { const b = { clan, x, sc, flip, ratio, n: 0, buf: cvs(270, 210), m: null, at: -1, show: true }; P.bases.push(b); return b; };
  // burns a hole in the shape of the machine's aura; x, y from the foot of the base
  P.stamp = (b, s, x, y, q) => {
    b.m ||= cvs(270, 210); const m = b.m.getContext('2d'); m.save(); m.translate(135 + x, 194 + y); m.fillStyle = colOf(s); m.beginPath(); // a ragged hole first: the lowest grades hardly have an aura
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = 70 * q * (0.75 + Math.random() * 0.4); m.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } m.fill();
    m.scale(q, q); for (let i = 0; i < 3; i++) drawAura(m, keyOf(s.grade, s.by), 0, 80, { H: AH, wide: isLow(s.by), tilt: 0.26, t: P.T }); m.restore(); b.n++; b.at = -1;
  };
  const drawBase = (b) => {
    const n = Math.floor(P.T * (hemat() ? 1 : P.dark > 0.2 ? 2 : 6) + b.x); if (b.at !== n) { // about a thousand small boxes: less often while machines fight in front of it
      b.at = n; const c = b.buf.getContext('2d'); c.clearRect(0, 0, 270, 210); drawClanBase(c, 135, 194, b.clan, { t: P.T + 5, ratio: b.ratio });
      if (b.n) { c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.8; c.drawImage(b.m, -8, -6, 286, 222); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.drawImage(b.m, 0, 0); c.globalCompositeOperation = 'source-over'; } // glowing edge, then the hole
    }
    g.save(); g.translate(Math.round(b.x * P.VW), P.GB); g.scale(b.flip ? -b.sc : b.sc, b.sc); g.drawImage(b.buf, -135, -194); g.restore();
  };
  // where a point of the base is on the stage
  P.onBase = (b, x, y) => [b.x * P.VW + x * b.sc * (b.flip ? -1 : 1), P.GB + y * b.sc];

  // ---- machines
  const place = (a) => { if (a.fx != null) { a.x = a.fx * P.VW; a.y = P.GY + (a.dy || 0); } }; // a place on the stage, whatever its size
  const px = (a) => Math.round(a.x + a.ox + a.push), py = (a) => Math.round(a.y + a.oy), kOf = (a) => a.sc / SC;
  P.mid = (a) => [px(a), py(a) - 60 * kOf(a)];
  const auraAt = (a, front) => { const k = a.q * kOf(a); if (k < 0.05 || a.plain) return; g.save(); g.translate(px(a), py(a)); g.scale(k, k); drawAura(g, keyOf(a.s.grade, a.s.by), 0, 0, { H: AH, wide: isLow(a.s.by), tilt: 0.26, t: hemat() ? a.off : P.T + a.off, front }); g.restore(); };
  const energy = (a) => { // under the aura, always there: light, a ring on the floor and rising streaks
    if (a.lit < 0.02) return; const x = px(a), y = py(a), k = a.q * kOf(a), col = colOf(a.s);
    F.lit(() => { if (!hemat()) { F.glow(x, y - 60 * kOf(a), 70 * k, col, 0.35 * a.lit); F.glow(x, y, 60 * k, col, 0.55 * a.lit, 0.3); }
      g.globalAlpha = 0.75 * a.lit; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 52 * k, 15 * k, 0, 0, 7); g.stroke();
      g.fillStyle = col; const n = Math.round((6 + 10 * clamp(a.q - 0.25, 0, 1)) * kOf(a)); for (let i = 0; i < n; i++) { const f = (P.T * (0.7 + (i % 4) * 0.12) + i * 0.37) % 1, h = 6 + (i * 5) % 9; g.globalAlpha = a.lit * (1 - f) * 0.9; g.fillRect(Math.round(x + Math.sin(i * 7.3) * 44 * kOf(a)), Math.round(y - f * 130 * k - h), 2, h); } });
  };
  // every pose is painted once (slow on a phone): 'idle' has two, 'pajang' about twenty, so that one is for machines that stay (rest)
  const body = (a) => { g.globalAlpha = a.alpha; drawMecha2D(g, a.s.by, { x: px(a), y: py(a) + 1, scale: a.sc, t: a.recoil > 0.3 || a.swing > 0.2 ? 0 : P.T + a.off, flip: !!a.side, state: a.rest && !hemat() ? 'pajang' : 'idle', grade: a.s.grade, aura: false, shadow: true, recoil: a.recoil > 0.3 ? 1 : 0, swing: a.swing > 0.2 ? 0.53 : 0, hitFlash: a.flash > 0.4 ? 1 : 0 }); g.globalAlpha = 1; };
  const cut = (a, fn) => { if (!P.line) return fn(); const s = Math.round(P.seam * P.VW); g.save(); g.beginPath(); g.rect(a.side ? s : -9, -99, a.side ? P.VW - s + 9 : s + 9, P.VH + 200); g.clip(); fn(); g.restore(); };
  function front() {
    const [L, R] = [P.L, P.R], s = Math.floor(P.T * 15), x = Math.round(P.seam * P.VW); if (!L || !R) return;
    if (s !== zigT) { zigT = s; zig = Array.from({ length: 13 }, (_, i) => [(Math.random() - 0.5) * (i % 2 ? 15 : 7), P.GY + 6 - (i / 12) * 156]); }
    const pow = Math.min(1, (L.q * L.lit + R.q * R.lit) / 1.6); if (pow < 0.15) return;
    F.lit(() => { F.glow(x, P.GY - 66, 74 * pow, '#ffffff', 0.32 * pow, 1.3); for (const [dx, col, w] of [[-3, cols[0], 4], [3, cols[1], 4], [0, '#ffffff', 1.5]]) { g.globalAlpha = pow; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); zig.forEach(([a, y], i) => g[i ? 'lineTo' : 'moveTo'](x + dx + a, y)); g.stroke(); } });
    if (Math.random() < 0.35 * pow) F.sparks(x, P.GY - 20 - Math.random() * 100, 2, TONE.eng, 90);
  }

  // one blow with the machine's own weapon. to = an actor or a point; land() when it arrives. Returns when it lands (ms).
  P.strike = (a, to, big, land) => {
    const dir = a.side ? -1 : 1, b = Array.isArray(to) ? to : [px(to), py(to) - 58 * kOf(to)], m = [px(a) + dir * 34 * kOf(a), py(a) - 62 * kOf(a)], { dmg, melee } = a.kind, tone = TONE[dmg] || TONE.kin;
    const hit = () => { if (dmg === 'ldk' && !melee) F.boom(b[0], b[1], big ? 30 : 20); else F.hit(b[0], b[1], tone, big, dir); P.jolt(big ? 8 : 3); if (big) P.freeze = 0.06; if (!Array.isArray(to)) { to.flash = 1; to.push += dir * (big ? 14 : 6); } land?.(); };
    P.sfx?.shot(a, big);
    if (melee) {
      const x0 = a.ox, d = b[0] - dir * 70 * kOf(a) - a.x - a.push; F.smoke(px(a), py(a), 5, { v: 30, c: '#5a6478' }); a.dash = { t: P.T, d: 0.14, from: x0, to: d };
      P.at(150, () => { a.swing = 1; F.slash(b[0] - dir * 8, b[1], dir, tone, big ? 54 : 38, -0.35, 0.28); }); P.at(200, hit); P.at(330, () => { a.dash = { t: P.T, d: 0.18, from: a.ox, to: x0 }; }); return 200;
    }
    a.recoil = 1; a.push -= dir * (big ? 8 : 3);
    if (dmg === 'eng') { F.beam(m, b, big ? 14 : 7, tone, big ? 0.5 : 0.3); P.at(130, hit); return 130; }
    if (dmg === 'ldk') { const n = big ? 5 : 3; for (let i = 0; i < n; i++) F.missile(m, [b[0] + (i - (n - 1) / 2) * 12, b[1] + (i % 2 ? 9 : -9)], 0.38 + i * 0.04, { arc: 26 + i * 12, r: big ? 1.4 : 1 }); P.at(400, hit); return 400; }
    F.tracers(m, b, big ? 1 : 5, big); if (big) F.smoke(m[0], m[1], 4); P.at(120, hit); return 120;
  };
  // the aura goes out and the machine with it
  P.burst = (a) => { const [x, y] = P.mid(a), c = colOf(a.s); F.sparks(x, y, 40, [c, '#ffffff', c], 240, { life: 0.8, g: 90 }); F.ring(x, y, 120, c, { w: 9, d: 0.5 }); F.boom(x, y, 32); P.jolt(11); a.qTo = a.litTo = 0; a.dead = P.T; P.sfx?.boom(true); for (const [ms, dx, dy, r] of [[150, 16, -14, 20], [290, -16, 14, 24]]) P.at(ms, () => { F.boom(x + dx, y + dy, r); P.sfx?.boom(false); }); };
  P.light = (a, q = 0.6) => { place(a); a.litTo = 1; a.qTo = q; const x = px(a), y = py(a); F.ring(x, y, 80, colOf(a.s), { squash: 0.3, d: 0.5, w: 6 }); };

  // the pictures of machines that come on later are made ahead, one machine and one pose at a time
  function warm() {
    for (const s of P.warm) drawAura(tiny, keyOf(s.grade, s.by), 0, 0, { H: AH, wide: isLow(s.by), tilt: 0.26, t: hemat() ? 0 : P.T });
    const s = P.warm.find((q) => (warmed.get(q) || 0) < 4); if (!s) return; const n = warmed.get(s) || 0; warmed.set(s, n + 1);
    drawMecha2D(tiny, s.by, { scale: SC, state: 'idle', t: n === 3 ? 0.7 : 0, aura: false, shadow: false, recoil: n === 1 ? 1 : 0, swing: n === 2 ? 0.53 : 0 });
  }

  // one picture; real = seconds since the last one
  P.frame = (real) => {
    if (!P.size()) return; let dt = Math.min(0.1, real) * P.speed; if (P.freeze > 0) { P.freeze -= dt; dt *= 0.1; } P.T += dt;
    for (let i = 0; i < jobs.length; i++) if (jobs[i].t <= P.T) { const [j] = jobs.splice(i, 1); i = -1; j.fn(); }
    const e = (v) => Math.min(1, dt * v), fall = Math.exp(-dt * 9);
    for (const a of P.actors) {
      place(a);
      a.q += (a.qTo - a.q) * e(12); a.lit += (a.litTo - a.lit) * e(8); a.push *= fall; a.recoil = Math.max(0, a.recoil - dt * 4); a.swing = Math.max(0, a.swing - dt * 4); a.flash = Math.max(0, a.flash - dt * 6);
      if (a.dash) { const f = clamp((P.T - a.dash.t) / a.dash.d, 0, 1); a.ox = a.dash.from + (a.dash.to - a.dash.from) * (1 - (1 - f) ** 2); if (f >= 1) a.dash = null; }
      if (a.dead != null) a.alpha = clamp(1 - (P.T - a.dead) / 0.45, 0, 1);
    }
    P.dark += (P.darkTo - P.dark) * e(5); P.cam += (P.camTo - P.cam) * e(7); P.zoom += (P.zoomTo - P.zoom) * e(5); P.shake = Math.max(0, P.shake - dt * 24); P.white = Math.max(0, P.white - dt * 3);
    if (P.L && P.R) P.seam += (clamp(0.5 + ((P.L.q * P.L.lit - P.R.q * P.R.lit) * 60) / P.VW + (P.lean || 0), 0.12, 0.88) - P.seam) * e(10);
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    if (P.shake > 0.3) g.translate(Math.round((Math.random() - 0.5) * P.shake), Math.round((Math.random() - 0.5) * P.shake));
    if (P.zoom > 1.005) { const x = P.zx || P.VW / 2; g.translate(x, P.GY); g.scale(P.zoom, P.zoom); g.translate(-x, -P.GY); }
    g.translate(0, -Math.round(P.cam)); g.drawImage(field, 0, 0);
    for (const b of P.bases) if (b.show) drawBase(b);
    if (P.dark > 0.01) { g.fillStyle = `rgba(4,6,12,${P.dark})`; g.fillRect(-20, -20, P.VW + 40, P.VH + UP + 40); }
    const A = P.actors.filter((a) => a.alpha > 0 && !a.hide);
    for (const a of A) { energy(a); cut(a, () => { auraAt(a, false); }); }
    for (const a of A) { if (a.s.grade === 'GOD' && a.q > 0.3 && a.lit > 0.3) { g.save(); g.globalAlpha = 1; drawSpirit(g, a.s.by, px(a), py(a), { scale: a.sc, t: P.T, draw: ghostOf(a.s.by) }); g.restore(); } body(a); cut(a, () => auraAt(a, true)); }
    if (P.line) front();
    P.over?.(g); F.draw(P.T, dt);
    for (let i = float.length - 1; i >= 0; i--) { const f = float[i], p = (P.T - f.t) / 1.1; if (p >= 1) { float.splice(i, 1); continue; } g.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; const w = measure(f.text) * f.s; drawText(g, f.text, Math.round(clamp(f.x - w / 2, 2, P.VW - w - 2)), Math.round(f.y - Math.min(1, p * 2.5) * 16), f.s, f.col, '#000000'); g.globalAlpha = 1; }
    if (P.white > 0.02) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,255,255,${P.white})`; g.fillRect(0, 0, P.VW, P.VH); }
    if (P.warm.length && P.T - warmT > 0.12) { warmT = P.T; warm(); }
  };
  return P;
}
