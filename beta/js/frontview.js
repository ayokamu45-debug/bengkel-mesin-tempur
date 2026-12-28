// v2.14 GARIS DEPAN view: a 2D canvas over the walk road (the parallax layers stay as the
// backdrop) plus a DOM HUD. Sprites are the cached hangar-lit 3D portraits. The canvas adds the
// arena: lane road, scorch marks, wrecks, biome weather, foreground debris, and all
// the combat effects (tracers, shells, rockets with smoke, lasers, plasma, rail beams, lightning,
// explosions, shockwaves, damage numbers, lock-on lasers, artillery zones, orbital ULTI).
// One view lives through the whole mission: march -> fight -> march ...
// v2.18: the battlefield stands still during a fight (the road only rolls on the march), no
// barricades; vanguards run out to brawl, every machine gets a team rim light, lean, lunge, damage smoke.
import { step, glide, prep, moveTo, useSkill, useOd, collect, focus, timeLeftF, LANES, HOLD_X, laneOf, SK_LABEL } from './front.js';
import { OD_MAX } from './combat.js?v=95';
import { DMG, ARMOR, CARDS, ROLES } from './rules.js?v=95';
// v2.15 mission objective texts (babak 1)
const GOAL_TXT = { BERTAHAN: 'TAHAN GARIS', INTAI: 'BUNUH KOMANDAN', SABOTASE: 'LEDAKKAN GENERATOR' };
const GOAL_START = { BERTAHAN: 'TAHAN GARIS 40 DETIK', INTAI: 'BURU KOMANDAN MUSUH', SABOTASE: 'LEDAKKAN GENERATOR · 45 DETIK' };
import { portrait } from './portrait.js?v=100';
import { foeBy } from './foes.js?v=12';
import { GRADE_COL } from './mecha2d.js?v=100';
import { lookOf } from './walk.js';
import { hemat, frameDrawn } from './perf.js';

const DT = 0.05;
const LANE_Y = [0.56, 0.68, 0.8]; // lane feet, share of the stage height
const LANE_K = [0.84, 0.92, 1]; // far lanes drawn smaller
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : `${Math.max(1, Math.round(v))}`);
const R = Math.random;
const TAU = Math.PI * 2;
const WEAK_COL = (armor) => DMG[ARMOR[armor]?.weak]?.col || '#fff';
// projectile colours: ally / enemy
const PCOL = { bullet: '#ffe28a', pellet: '#ffd06a', shell: '#ffb34a', rocket: '#ff8a3a', missile: '#ff9a4a', grenade: '#ffb34a', flame: '#ff7a2a', laser: '#45e3ff', plasma: '#b48aff', slash: '#bff6ff', mortar: '#ff5a3a' };
const ECOL = { bullet: '#ff6a4a', shell: '#ff8a3a', rocket: '#ff5a3a', mortar: '#ff4a2a' };
const WEATHER = { concrete: 'dust', ruins: 'ember', snow: 'snow', desert: 'sand', jungle: 'fly', neon: 'rain', ash: 'ember', toxic: 'spore' };

export function createFrontView(host, { sfx = {}, speed = 1, ch = 1, acts = 5, biome = 'concrete', onQuit, onAuto, onSpeed } = {}) {
  let goFight = () => {};
  let f = null, phase = 'idle', act = 1, place = '', title = '', onEnd = null, marchLeft = 0, marchEnd = null, ended = false, scrolling = null;
  const L = lookOf(biome);
  host.classList.add('wide');
  const root = document.createElement('div');
  root.className = 'gd';
  root.innerHTML = `<canvas class="gd-cv"></canvas>
    <div class="gd-top">
      <div class="gd-mis"><span class="gd-wave"></span><span class="gd-pips"></span></div>
      <div class="gd-boss" hidden></div>
      <div class="gd-stat"><span class="gd-time"></span><span class="gd-kill"></span></div>
      <button class="gd-skip" hidden>LEWATI ▶▶</button></div>
    <div class="gd-buffs"></div>
    <div class="gd-combo"><b></b><small>COMBO</small><i><s></s></i></div>
    <div class="gd-tip off"></div><div class="gd-ev"></div>
    <div class="gd-setup" hidden>
      <div class="gd-setup-txt"><b>ATUR FORMASI</b><span>SERET MESIN ATAS/BAWAH ATAU TAP KARTU BAWAH · <i>TANKER</i> JAGA JALURNYA · MESIN <i>JARAK DEKAT</i> MAJU NYEGAT</span></div>
      <button data-fight>MULAI TEMPUR ▶</button>
    </div>
    <div class="gd-bar"><div class="gd-units"></div>
      <button class="gd-od"><span><b>ULTI</b><small></small></span></button>
      <div class="gd-ctl"><button data-auto>AUTO</button><button data-spd></button><button data-quit>KABUR</button></div></div>`;
  host.appendChild(root);
  const cv = root.querySelector('.gd-cv'), g = cv.getContext('2d');
  const $ = (s) => root.querySelector(s);
  const canFilter = 'filter' in g;

  // ---- sprites ----
  const img = (url) => { const i = new Image(); if (url) i.src = url; return i; };
  const ally = new Map(); // by unit id, kept for the whole mission
  const allyImg = (a) => { if (!ally.has(a.uid)) ally.set(a.uid, img(portrait(a.by, { yaw: -0.95, pitch: 0.14, size: hemat() ? 224 : 384, hangar: true }))); return ally.get(a.uid); };
  const foeImg = new Map(); // by enemy id, cleared every fight
  const spriteOf = (x) => {
    if (!foeImg.has(x.id)) {
      const look = x.k === 'drone' ? 'heli' : x.k === 'gen' ? 'tank' : x.k;
      const by = foeBy(look, ch);
      foeImg.set(x.id, img(by ? portrait(by, { yaw: 1.1, pitch: 0.12, size: x.boss ? 420 : hemat() ? 192 : 288, foe: true }) : ''));
    }
    return foeImg.get(x.id);
  };
  // soft additive glow sprites, one per colour
  const glows = new Map();
  const glowOf = (c) => {
    if (glows.has(c)) return glows.get(c);
    const o = document.createElement('canvas'); o.width = o.height = 64;
    const x = o.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, c); gr.addColorStop(0.5, c + '55'); gr.addColorStop(1, c + '00');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    glows.set(c, o);
    return o;
  };
  const glow = (x, y, r, c, a = 1) => { g.globalAlpha = a; g.drawImage(glowOf(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  // team rim light: the sprite's silhouette, grown a few pixels and filled with the team colour,
  // drawn behind the sprite so every machine reads clearly against the battlefield
  const rims = new WeakMap();
  const RIM = 5;
  const rimOf = (im, col) => {
    let m = rims.get(im);
    if (!m) rims.set(im, (m = {}));
    if (m[col]) return m[col];
    const w = im.naturalWidth, h = im.naturalHeight, o = document.createElement('canvas');
    o.width = w + RIM * 2; o.height = h + RIM * 2;
    const q = o.getContext('2d');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; q.drawImage(im, RIM + Math.cos(a) * RIM, RIM + Math.sin(a) * RIM); }
    q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, o.width, o.height);
    q.globalCompositeOperation = 'destination-out'; q.drawImage(im, RIM, RIM);
    return (m[col] = o);
  };

  // ---- layout ----
  let W = 0, H = 0, px = 1, vig = null, fg = null;
  const resize = () => {
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const targetPx = hemat() ? 1.35 : 1 / dpr;
    px = Math.max(targetPx, host.clientWidth / 1500);
    W = Math.max(80, Math.round(host.clientWidth / px)); H = Math.max(40, Math.round(host.clientHeight / px));
    cv.width = W; cv.height = H;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    // atmospheric vignette + bottom HUD readability shade, painted once
    vig = document.createElement('canvas'); vig.width = W; vig.height = H;
    const v = vig.getContext('2d'), gr = v.createRadialGradient(W / 2, H * 0.48, H * 0.34, W / 2, H * 0.5, W * 0.64);
    gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#00000088');
    v.fillStyle = gr; v.fillRect(0, 0, W, H);
    const botFade = v.createLinearGradient(0, H * 0.78, 0, H);
    botFade.addColorStop(0, '#0000'); botFade.addColorStop(1, '#04080ecc');
    v.fillStyle = botFade; v.fillRect(0, H * 0.78, W, H * 0.22);
    // foreground debris strip (one tile, scrolled)
    fg = document.createElement('canvas'); fg.width = W; fg.height = Math.round(H * 0.12);
    const q = fg.getContext('2d'), fh = fg.height;
    q.fillStyle = '#05070a';
    let s = 7;
    const rr = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let x = 0; x < W; x += 3 + rr() * 10) {
      const w = 6 + rr() * 30, h = fh * (0.25 + rr() * 0.6);
      q.beginPath(); q.moveTo(x, fh); q.lineTo(x + w * 0.3, fh - h); q.lineTo(x + w * 0.7, fh - h * (0.6 + rr() * 0.4)); q.lineTo(x + w, fh); q.fill();
    }
    q.fillRect(0, fh - 3, W, 3);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const laneY = (l) => { l = Math.max(0, Math.min(LANES - 1, l)); const i = Math.floor(l), t = l - i; return H * (LANE_Y[i] + ((LANE_Y[Math.min(LANES - 1, i + 1)] - LANE_Y[i]) * t)); };
  const laneK = (l) => { l = Math.max(0, Math.min(LANES - 1, l)); const i = Math.floor(l), t = l - i; return LANE_K[i] + (LANE_K[Math.min(LANES - 1, i + 1)] - LANE_K[i]) * t; };
  const sx = (x) => (x / 100) * W;
  const wy = (y, h = 0) => laneY(y) - H * h * laneK(y); // world (lane, height) -> screen y
  // sprite box of a unit: [cx, feetY, w, h]
  const boxOf = (u) => {
    if (u.side === 'ally') { const k = laneK(u.y), h = H * (f.allies.length > 3 ? 0.37 : 0.43) * k; return [sx(u.x) - u.kick * 20, laneY(u.y) - (u.air ? H * 0.055 : 0), h, h]; }
    if (u.boss) { const h = H * 0.7; return [sx(u.x) + u.kick * 10, laneY(2) + H * 0.02, h, h]; }
    const k = laneK(u.y), h = H * (u.big ? 0.44 : 0.35) * k * (u.elite ? 1.12 : 1);
    return [sx(u.x) + u.kick * 20, laneY(u.y) - (u.air ? H * 0.1 : 0), h, h];
  };
  const partAt = (p) => { const [cx, fy, w, h] = boxOf(f.boss); return [cx + p.dx * w, fy - p.dy * h, Math.max(7, w * 0.1)]; };

  // ---- particles (view only) ----
  let P = [];
  const cap = () => (hemat() ? 140 : 380);
  const add = (p) => { if (P.length < cap()) P.push(p); };
  const sparks = (x, y, c, n, sp = 1) => { for (let i = 0; i < n; i++) { const a = R() * TAU, v = (40 + R() * 90) * sp; add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 160, life: 0.25 + R() * 0.25, max: 0.5, c }); } };
  const smoke = (x, y, n, s = 1, c = '#3a3f46') => { for (let i = 0; i < n; i++) add({ k: 'smoke', x: x + (R() - 0.5) * 8 * s, y: y + (R() - 0.5) * 6 * s, vx: (R() - 0.5) * 14, vy: -10 - R() * 16, g: 0, life: 0.8 + R() * 0.8, max: 1.6, r: (3 + R() * 4) * s, c }); };
  const explode = (x, y, big) => {
    const s = big ? 2.2 : 1;
    add({ k: 'ring', x, y, life: 0.35, max: 0.35, r: H * 0.12 * s, c: '#ffd9a0' });
    add({ k: 'fire', x, y, life: 0.32 * s, max: 0.32 * s, r: H * 0.07 * s });
    sparks(x, y, '#ffcf6a', big ? 26 : 10, s);
    for (let i = 0; i < (big ? 10 : 4); i++) { const a = -Math.PI * R(), v = 60 + R() * 110 * s; add({ k: 'debris', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, life: 0.6 + R() * 0.5, max: 1.1, r: 1 + R() * 2.5, c: '#1a1d22' }); }
    smoke(x, y, big ? 9 : 4, s);
    scorch.push({ x, y: Math.min(y + H * 0.05, H), r: H * 0.04 * s, a: 0.35 });
    if (scorch.length > 30) scorch.shift();
    shake = Math.max(shake, big ? 6 : 2.5);
  };
  let scorch = [], wrecks = [], shake = 0, flash = 0;
  // weather
  const wk = WEATHER[biome] || 'dust';
  const weather = [];
  const newW = (init) => {
    const o = { x: R() * W, y: init ? R() * H : wk === 'snow' || wk === 'rain' ? -5 : wk === 'ember' || wk === 'spore' ? H + 5 : R() * H, s: 0.5 + R(), ph: R() * TAU };
    return o;
  };
  const stepWeather = (dt) => {
    const n = hemat() ? 22 : 55;
    while (weather.length < n) weather.push(newW(true));
    const drift = scrolling ? W / 5 : 0;
    for (const o of weather) {
      if (wk === 'snow') { o.y += 22 * o.s * dt; o.x += (Math.sin(clock + o.ph) * 10 - drift * 0.3) * dt; }
      else if (wk === 'rain') { o.y += 260 * o.s * dt; o.x -= (60 + drift * 0.3) * dt; }
      else if (wk === 'ember') { o.y -= 18 * o.s * dt; o.x += (Math.sin(clock * 2 + o.ph) * 12 - drift * 0.2) * dt; }
      else if (wk === 'spore') { o.y -= 8 * o.s * dt; o.x += (Math.sin(clock + o.ph) * 6 - drift * 0.2) * dt; }
      else if (wk === 'sand') { o.x -= (120 * o.s + drift * 0.4) * dt; o.y += Math.sin(clock * 3 + o.ph) * 4 * dt; }
      else if (wk === 'fly') { o.x += Math.sin(clock * 0.8 + o.ph) * 14 * dt - drift * 0.2 * dt; o.y += Math.cos(clock * 1.1 + o.ph) * 10 * dt; }
      else { o.x -= (6 * o.s + drift * 0.25) * dt; o.y += Math.sin(clock + o.ph) * 3 * dt; }
      if (o.y > H + 8 || o.y < -8 || o.x < -8 || o.x > W + 8) Object.assign(o, newW(false), wk === 'sand' || wk === 'dust' ? { x: W + 4 } : {});
    }
  };
  const drawWeather = () => {
    for (const o of weather) {
      if (wk === 'snow') { g.fillStyle = '#ffffffcc'; g.fillRect(o.x, o.y, 1.5 * o.s, 1.5 * o.s); }
      else if (wk === 'rain') { g.strokeStyle = (o.ph > 3 ? '#ff3ad8' : '#45e3ff') + '55'; g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(o.x - 3, o.y + 9 * o.s); g.stroke(); }
      else if (wk === 'ember') glow(o.x, o.y, 2.5 * o.s, L.acc, 0.5 + 0.5 * Math.sin(clock * 5 + o.ph));
      else if (wk === 'spore' || wk === 'fly') glow(o.x, o.y, 3 * o.s, L.acc, 0.35 + 0.35 * Math.sin(clock * 3 + o.ph));
      else if (wk === 'sand') { g.fillStyle = '#f2c27a40'; g.fillRect(o.x, o.y, 8 * o.s, 1); }
      else { g.fillStyle = '#ffffff22'; g.fillRect(o.x, o.y, 1.2, 1.2); }
    }
  };

  // ---- draw ----
  let roadOff = 0, fgOff = 0;
  const drawRoad = () => {
    const top = laneY(0) - H * 0.085, bot = laneY(2) + H * 0.05;
    // soft atmospheric horizon glow just above the road
    const hz = g.createLinearGradient(0, top - H * 0.14, 0, top + H * 0.04);
    hz.addColorStop(0, '#00000000'); hz.addColorStop(0.7, (L.haze || L.acc) + '22'); hz.addColorStop(1, '#00000000');
    g.fillStyle = hz; g.fillRect(0, top - H * 0.14, W, H * 0.18);
    // tactical road surface shading
    const gr = g.createLinearGradient(0, top, 0, bot);
    gr.addColorStop(0, '#00000018'); gr.addColorStop(0.14, '#00000038'); gr.addColorStop(1, '#00000055');
    g.fillStyle = gr; g.fillRect(0, top, W, bot - top);
    if (phase === 'fight' || phase === 'setup') {
      // our ground cyan, the kill zone faintly red
      const cx = sx(HOLD_X);
      let z = g.createLinearGradient(0, 0, cx, 0); z.addColorStop(0, phase === 'setup' ? '#45e3ff0c' : '#45e3ff04'); z.addColorStop(1, phase === 'setup' ? '#45e3ff26' : '#45e3ff18');
      g.fillStyle = z; g.fillRect(0, top, cx, bot - top);
      z = g.createLinearGradient(cx, 0, W, 0); z.addColorStop(0, '#ff3a3a00'); z.addColorStop(1, '#ff3a3a16');
      g.fillStyle = z; g.fillRect(cx, top, W - cx, bot - top);
      // painted hold line on the asphalt (just paint: anything can cross it)
      const st = H * 0.03;
      for (let l = 0; l < LANES; l++) {
        const y = laneY(l), k = laneK(l), x = cx + (l - 1) * W * 0.012;
        for (let i = -1; i < 2; i++) { g.fillStyle = i ? '#e2ad2b55' : '#11151a88'; g.fillRect(x - st * 0.18 * k + i * st * 0.36 * k, y - H * 0.075 * k, st * 0.36 * k, H * 0.09 * k); }
      }
    }
    if (phase === 'setup') {
      // clean tactical lane bands + JALUR A/B/C labels + TANKER protection marker
      const cx = sx(HOLD_X);
      const tanks = f.allies.filter((a) => a.alive && a.role === 'TANKER').map((a) => a.lane);
      for (let l = 0; l < LANES; l++) {
        const y0 = l === 0 ? top : (laneY(l - 1) + laneY(l)) / 2 + H * 0.012;
        const y1 = l === LANES - 1 ? bot : (laneY(l) + laneY(l + 1)) / 2 + H * 0.012;
        const covered = tanks.some((tl) => Math.abs(tl - l) <= 1);
        g.fillStyle = drag && dragLane === l ? '#45e3ff30' : covered ? '#45e3ff12' : '#ffffff08';
        g.fillRect(4, y0 + 1, cx - 8, y1 - y0 - 2);
        g.strokeStyle = drag && dragLane === l ? '#45e3ffcc' : covered ? '#45e3ff55' : '#ffffff1c';
        g.strokeRect(4.5, y0 + 1.5, cx - 9, y1 - y0 - 3);
        const fs = Math.max(9, Math.round(H * 0.032));
        g.font = `400 ${fs}px Tiny5, monospace`;
        const lbl = `JALUR ${'ABC'[l]}`;
        const lw = g.measureText(lbl).width + 8;
        g.fillStyle = '#080c11cc'; g.fillRect(8, y0 + 4, lw, fs + 5);
        g.fillStyle = drag && dragLane === l ? '#ffd34a' : '#45e3ff';
        g.fillText(lbl, 12, y0 + fs + 6);
        if (covered) {
          const jlbl = 'JAGA';
          const jw = g.measureText(jlbl).width + 6;
          g.fillStyle = '#103444dd'; g.fillRect(10 + lw, y0 + 4, jw, fs + 5);
          g.fillStyle = '#9ff0ff'; g.fillText(jlbl, 13 + lw, y0 + fs + 6);
        }
      }
    }
    // lane dividers: dashed, scrolling with the road
    g.fillStyle = (L.gnd[2] || '#e2ad2b') + '55';
    const dash = W / 14, off = -(roadOff % dash);
    for (let l = 0; l < LANES - 1; l++) {
      const y = (laneY(l) + laneY(l + 1)) / 2 + H * 0.012;
      for (let x = off; x < W; x += dash) g.fillRect(x, y, dash * 0.55, Math.max(1, H / 260));
    }
    g.fillStyle = '#ffffff18';
    g.fillRect(0, top + H * 0.012, W, 1); g.fillRect(0, bot - 1, W, 1);
    if (drag && phase !== 'setup') { g.fillStyle = '#45e3ff22'; const y = laneY(dragLane); g.fillRect(0, y - H * 0.07, W, H * 0.09); }
    for (const s of scorch) { g.globalAlpha = s.a; g.fillStyle = '#0a0806'; g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * 0.3, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  };
  // lane set-up: clean role pills above HP bar, drag arrow, and properly measured enemy previews
  const drawSetup = () => {
    const fs = Math.max(9, Math.round(H * 0.032)), padH = fs + 6;
    g.font = `400 ${fs}px Tiny5, monospace`;
    g.textAlign = 'center';
    for (const a of f.allies) {
      if (!a.alive || !a.role) continue;
      const [cx, fy, , h] = boxOf(a);
      const col = ROLES[a.role]?.col || '#fff', s = a.role;
      const tw = g.measureText(s).width + 10;
      const by = fy - h * 0.86;
      const topY = Math.max(H * 0.14, by - padH - 4);
      g.fillStyle = '#080c11dd'; g.fillRect(cx - tw / 2, topY, tw, padH);
      g.fillStyle = col; g.fillRect(cx - tw / 2, topY, 2.5, padH);
      g.fillText(s, cx + 1, topY + fs + 2);
    }
    if (drag && dragLane !== drag.a.lane) {
      const [cx, fy, , h] = boxOf(drag.a);
      const ty = laneY(dragLane) - H * 0.04;
      g.strokeStyle = '#ffd34a'; g.lineWidth = 2; g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(cx, fy - h * 0.35); g.lineTo(cx, ty); g.stroke();
      g.setLineDash([]); g.lineWidth = 1;
      g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(cx, ty, 4, 0, TAU); g.fill();
    }
    for (let l = 0; l < LANES; l++) {
      const foes = f.foes.filter((x) => x.alive && !x.boss && laneOf(x) === l);
      if (!foes.length) continue;
      const txt = `◀ ${foes.length} MUSUH`;
      const armors = [...new Set(foes.map((x) => x.armor).filter(Boolean))];
      const dotsW = armors.length ? armors.length * 8 + 4 : 0;
      const tw = g.measureText(txt).width + 14 + dotsW;
      const y = laneY(l) - H * 0.03, rx = W - 8, topY = y - padH + 4;
      g.fillStyle = '#0b1016dd'; g.fillRect(rx - tw, topY, tw, padH + 2);
      g.fillStyle = '#ff5a5a'; g.fillRect(rx - 2, topY, 2, padH + 2);
      armors.forEach((ar, i) => {
        g.fillStyle = WEAK_COL(ar);
        g.fillRect(rx - tw + 6 + i * 8, topY + (padH - 4) / 2, 5, 6);
      });
      g.textAlign = 'right'; g.fillStyle = '#ff7a7a';
      g.fillText(txt, rx - 7, y);
    }
    g.textAlign = 'left';
  };
  const drawUnit = (u) => {
    const [cx, fy, w, h] = boxOf(u);
    const ally_ = u.side === 'ally';
    const breathe = Math.sin(clock * 2.6 + (u.ph || u.x || 0));
    const running = ally_ && u.eng && phase === 'fight' && Math.abs(u.x - (u.px ?? u.x)) > 0.05;
    const walking = !ally_ && u.st === 'walk';
    const bob = ally_ && u.mT > 0 ? -3 : u.air ? breathe * 2.6 : (ally_ && scrolling) || running || walking ? -(Math.floor(clock * (running ? 9 : 4) + u.x / 7) % 2) * 2.2 : breathe * 0.7;
    // vanguard kicking up dust as it runs out
    if (running && !u.air && R() < 0.5) add({ k: 'smoke', x: cx - w * 0.22, y: fy - 2, vx: -30 - R() * 20, vy: -6, g: 0, life: 0.45, max: 0.45, r: 2 + R() * 2.5, c: '#5d554b' });
    // burning when badly hurt
    if (u.hp < u.hpMax * 0.35 && R() < 0.25) smoke(cx + (R() - 0.5) * w * 0.3, fy - h * 0.45, 1, 0.8, '#2b2e33');
    if (u.hp < u.hpMax * 0.2 && R() < 0.15) sparks(cx + (R() - 0.5) * w * 0.3, fy - h * 0.4, '#ffb347', 2, 0.6);
    const gy = fy + (u.air ? H * (ally_ ? 0.055 : 0.1) : 0);
    // grounded contact shadow (soft double ellipse)
    g.fillStyle = '#0005'; g.beginPath(); g.ellipse(cx, gy, w * 0.36, Math.max(2, h * 0.055), 0, 0, TAU); g.fill();
    g.fillStyle = '#0008'; g.beginPath(); g.ellipse(cx, gy, w * 0.24, Math.max(1.5, h * 0.032), 0, 0, TAU); g.fill();
    // grade / boss / elite ground aura
    if (ally_ && u.grade) {
      const c = GRADE_COL[u.grade] || '#45e3ff', pulse = 0.55 + 0.25 * Math.sin(clock * 2.4 + u.x);
      g.globalAlpha = pulse; g.globalCompositeOperation = 'lighter';
      g.drawImage(glowOf(c), cx - w * 0.54, gy - h * 0.11, w * 1.08, h * 0.22);
      g.globalCompositeOperation = 'source-over';
      g.strokeStyle = c; g.lineWidth = Math.max(1.2, H / 260);
      g.beginPath(); g.ellipse(cx, gy, w * 0.36, h * 0.06, 0, 0, TAU); g.stroke();
      g.globalAlpha = 1; g.lineWidth = 1;
    } else if (u.boss) {
      g.globalCompositeOperation = 'lighter';
      glow(cx, gy - h * 0.04, w * 0.48, f.phase2 ? '#ff2a4a' : '#ff5a3a', 0.36 + 0.16 * Math.sin(clock * 4));
      g.globalCompositeOperation = 'source-over';
    }
    if (u.elite) { g.globalCompositeOperation = 'lighter'; glow(cx, fy - h * 0.32, w * 0.58, '#ffd34a', 0.38 + 0.16 * Math.sin(clock * 4)); g.globalCompositeOperation = 'source-over'; }
    // thruster exhaust glow for flying / hover / lane-dashing units
    if (u.air || (ally_ && (u.kelas === 'HOVERCRAFT' || u.mT > 0))) {
      const tx = cx + (ally_ ? -w * 0.26 : w * 0.26), ty = fy - h * 0.34 + bob;
      const tr = h * (u.mT > 0 ? 0.14 : 0.09) * (0.85 + 0.25 * Math.sin(clock * 22 + (u.x || 0)));
      g.globalCompositeOperation = 'lighter';
      glow(tx, ty, tr, ally_ ? '#45e3ff' : '#ff7a3a', 0.72);
      g.globalCompositeOperation = 'source-over';
    }
    const im = ally_ ? allyImg(u) : spriteOf(u);
    const dir = ally_ ? 1 : -1, lg = (u.lunge || 0) / 0.2;
    const tilt = (u.kick > 0 ? -dir * 0.09 * (u.kick / 0.15) : 0) + (ally_ && u.muzzle > 0 ? -0.04 : 0) + (running ? 0.07 : 0) + dir * lg * 0.12;
    const sq = 1 + breathe * 0.012;
    if (im?.complete && im.naturalWidth) {
      g.save();
      g.translate(cx + dir * lg * w * 0.14, fy + h * 0.08 + bob);
      if (tilt) g.rotate(tilt);
      g.scale(1, sq);
      // rim light in the team colour (gold on elites, hot red on the boss when enraged)
      const rc = ally_ ? '#45e3ff' : u.elite ? '#ffd34a' : u.boss && f.phase2 ? '#ff2a4a' : '#ff4d5e';
      const rim = rimOf(im, rc), rk = w / im.naturalWidth;
      g.globalAlpha = 0.55 + (u.id === f.focus ? 0.4 : 0) + 0.1 * Math.sin(clock * 3 + (u.ph || 0));
      g.drawImage(rim, -w / 2 - RIM * rk, -h - RIM * rk, rim.width * rk, rim.height * (h / im.naturalHeight));
      g.globalAlpha = 1;
      g.drawImage(im, -w / 2, -h, w, h);
      if (u.flash > 0) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = Math.min(1, u.flash * 7);
        g.drawImage(im, -w / 2, -h, w, h);
      }
      g.restore();
    } else { g.fillStyle = ally_ ? '#45e3ff' : '#ff5a5a'; g.fillRect(cx - w * 0.2, fy - h * 0.5, w * 0.4, h * 0.5); }
    const my = fy - h * 0.42 + bob;
    // muzzle flash
    if (ally_ && u.muzzle > 0) {
      g.globalCompositeOperation = 'lighter';
      glow(cx + w * 0.32, my, h * 0.15, PCOL[u.shot] || '#ffd34a', 0.95);
      glow(cx + w * 0.32, my, h * 0.06, '#ffffff', 0.9);
      g.globalCompositeOperation = 'source-over';
    }
    // states
    if (u.barrier > 0 || u.guard > 0) {
      g.strokeStyle = u.guard > 0 ? '#ffd34acc' : '#45e3ffaa'; g.lineWidth = 1.6;
      g.beginPath();
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU + clock * 0.6, r = w * 0.4; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, my + Math.sin(a) * r * 0.95); }
      g.stroke(); g.lineWidth = 1;
      g.fillStyle = u.guard > 0 ? '#ffd34a16' : '#45e3ff16'; g.fill();
    }
    if (ally_ && u.sh > 0) {
      // directional arm shield arc in front of the machine
      g.strokeStyle = u.shFast ? '#6bf0ffdd' : '#9ad8ffcc'; g.lineWidth = 2.2;
      g.beginPath(); g.arc(cx + w * 0.08, my, w * 0.34, -0.9, 0.9); g.stroke(); g.lineWidth = 1;
    }
    if (u.stun > 0) for (let i = 0; i < 3; i++) { const a = clock * 6 + (i * TAU) / 3; g.fillStyle = '#ffd34a'; g.fillRect(cx + Math.cos(a) * w * 0.18, fy - h * 0.82 + Math.sin(a) * 3, 2.5, 2.5); }
    if (!ally_ && f.shieldOn && u.k !== 'gen' && !u.boss) { g.strokeStyle = `rgba(69,227,255,${0.35 + 0.2 * Math.sin(clock * 5)})`; g.beginPath(); g.arc(cx, fy - h * 0.4, w * 0.42, 0, TAU); g.stroke(); }
    if (!ally_ && f.auraOn && u.k !== 'cmdr') { g.fillStyle = '#ff5a5a'; g.beginPath(); g.moveTo(cx + w * 0.26, fy - h * 0.9); g.lineTo(cx + w * 0.22, fy - h * 0.84); g.lineTo(cx + w * 0.3, fy - h * 0.84); g.fill(); }
    if (u.boss) return;
    // crisp beveled hp bar (+ armor weakness indicator)
    const bw = Math.max(18, w * 0.48), bh = Math.max(3, Math.round(H * 0.0085)), r = Math.max(0, u.hp / u.hpMax), by = fy - h * 0.86;
    g.fillStyle = '#060a0fdd'; g.fillRect(cx - bw / 2 - 1.5, by - 1.5, bw + 3, bh + 3.5);
    g.strokeStyle = '#ffffff22'; g.lineWidth = 0.8; g.strokeRect(cx - bw / 2 - 1.5, by - 1.5, bw + 3, bh + 3.5); g.lineWidth = 1;
    g.fillStyle = ally_ ? (r > 0.5 ? '#5bff9b' : r > 0.25 ? '#ff9f43' : '#ff5252') : u.elite ? '#ffd34a' : '#ff4d6a';
    g.fillRect(cx - bw / 2, by, bw * r, bh);
    g.fillStyle = '#ffffff44'; g.fillRect(cx - bw / 2, by, bw * r, Math.max(1, bh * 0.32));
    if (u.barrier > 0 || (ally_ && u.sh > 0)) { g.fillStyle = '#45e3ff'; g.fillRect(cx - bw / 2, by + bh, bw * Math.min(1, ((u.barrier || 0) + (u.sh || 0)) / u.hpMax), 1.5); }
    if (!ally_) {
      g.fillStyle = '#060a0fdd'; g.fillRect(cx - bw / 2 - 7.5, by - 1.5, 5.5, bh + 3.5);
      g.fillStyle = WEAK_COL(u.armor); g.fillRect(cx - bw / 2 - 6.5, by - 0.5, 3.5, bh + 1.5);
      if (u.elite) { g.fillStyle = '#ffd34a'; g.font = `400 ${Math.round(H * 0.032)}px Tiny5, monospace`; g.fillText('ELIT', cx - bw / 2, by - 3); }
      if (u.goal) {
        // mission target: blinking green brackets + label
        const on = Math.floor(clock * 3) % 2 === 0, tw = w * 0.62, th = h * 0.8, ty = fy - th;
        g.strokeStyle = on ? '#5bff9b' : '#5bff9b77'; g.lineWidth = 2;
        for (const [px, py, dx, dy] of [[cx - tw / 2, ty, 1, 1], [cx + tw / 2, ty, -1, 1], [cx - tw / 2, fy, 1, -1], [cx + tw / 2, fy, -1, -1]]) { g.beginPath(); g.moveTo(px + dx * 8, py); g.lineTo(px, py); g.lineTo(px, py + dy * 8); g.stroke(); }
        g.fillStyle = '#5bff9b'; g.font = `400 ${Math.round(H * 0.034)}px Tiny5, monospace`; g.fillText('TARGET', cx - bw / 2, by - 3);
      } else if (u.k === 'gen' || u.k === 'cmdr') { g.fillStyle = u.k === 'gen' ? '#45e3ff' : '#ff8a8a'; g.font = `400 ${Math.round(H * 0.032)}px Tiny5, monospace`; g.fillText(u.k === 'gen' ? 'PERISAI' : 'AURA', cx - bw / 2, by - 3); }
    }
    if (u.id === f.focus) {
      const s = w * 0.36 + Math.sin(clock * 8) * 2, y0 = fy - h * 0.42;
      g.strokeStyle = '#ffd34a'; g.lineWidth = 1.5;
      for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(cx + dx * s, y0 + dy * s * 0.6); g.lineTo(cx + dx * s, y0 + dy * (s * 0.6 - 5)); g.moveTo(cx + dx * s, y0 + dy * s * 0.6); g.lineTo(cx + dx * (s - 5), y0 + dy * s * 0.6); g.stroke(); }
      g.lineWidth = 1;
    }
    if (u === drag?.a) { g.strokeStyle = '#45e3ff'; g.strokeRect(cx - w * 0.3, fy - h * 0.8, w * 0.6, h * 0.8); }
    u.px = u.x;
  };
  // melee swings: a bright crescent at the point of contact + sparks
  const drawSwings = () => {
    for (const z of f.fx) {
      if (z.k !== 'swing') continue;
      const x = sx(z.x), y = wy(z.y, z.h), k = 1 - z.ttl / 0.24, r = H * (z.big ? 0.13 : 0.1) * laneK(z.y), dir = z.foe ? -1 : 1;
      const c = z.foe ? '#ff6a4a' : DMG[z.dmg]?.col || '#bff6ff';
      if (!seen.has(z)) {
        seen.add(z);
        sparks(x + dir * r * 0.4, y, z.foe ? '#ffb08a' : '#fff4c0', z.big ? 14 : 7, z.big ? 1.4 : 1);
        if (z.big) { shake = Math.max(shake, 4); add({ k: 'ring', x: x + dir * r * 0.4, y, life: 0.25, max: 0.25, r: H * 0.08, c, w: 3 }); }
      }
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.max(0, 1 - k);
      const a0 = -1.3 + k * 0.6, a1 = a0 + 2.1;
      g.strokeStyle = c; g.lineWidth = r * 0.28 * (1 - k * 0.6);
      g.beginPath(); dir > 0 ? g.arc(x - r * 0.5, y, r, a0, a1) : g.arc(x + r * 0.5, y, r, Math.PI - a1, Math.PI - a0); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, r * 0.08);
      g.beginPath(); dir > 0 ? g.arc(x - r * 0.5, y, r, a0 + 0.2, a1 - 0.2) : g.arc(x + r * 0.5, y, r, Math.PI - a1 + 0.2, Math.PI - a0 - 0.2); g.stroke();
      g.globalAlpha = 1; g.lineWidth = 1; g.globalCompositeOperation = 'source-over';
    }
  };
  // telegraphs: artillery zones + lock-ons
  const drawThreats = () => {
    const blink = Math.floor(clock * (8)) % 2;
    for (const z of f.tele) {
      const y = laneY(z.lane), hh = H * 0.1, k = z.t / z.T;
      g.save();
      g.beginPath(); g.rect(0, y - hh, W, hh * 1.3); g.clip();
      g.fillStyle = blink ? '#ff2a2a40' : '#ff2a2a26'; g.fillRect(0, y - hh, W, hh * 1.3);
      // moving hazard stripes
      g.fillStyle = '#ff3a3a30';
      const st = H * 0.06, o = (clock * 40) % (st * 2);
      for (let x = -st * 2 + o; x < W + st; x += st * 2) { g.beginPath(); g.moveTo(x, y + hh * 0.3); g.lineTo(x + st, y + hh * 0.3); g.lineTo(x + st * 1.8, y - hh); g.lineTo(x + st * 0.8, y - hh); g.fill(); }
      g.restore();
      g.fillStyle = '#ff5a5a'; g.fillRect(0, y - hh, W * k, 2); g.fillRect(0, y + hh * 0.3 - 1, W, 1);
      // landing reticles shrink to their spots
      for (let i = 0; i < 4; i++) {
        const cx = sx(14 + i * 22 + ((z.lane * 7) % 11)), r = H * 0.02 + k * H * 0.06;
        g.strokeStyle = '#ff6a6a'; g.beginPath(); g.ellipse(cx, y, r, r * 0.35, 0, 0, TAU); g.stroke();
        g.fillRect(cx - 1, y - 1, 2, 2);
        if (k < 0.3) { g.strokeStyle = '#ffd0a0aa'; g.beginPath(); g.moveTo(cx + 20 * k * 10, y - H * k * 3); g.lineTo(cx + 22 * k * 10, y - H * k * 3 - 10); g.stroke(); }
      }
      g.font = `400 ${Math.round(H * 0.045)}px Tiny5, monospace`; g.fillStyle = '#ff6a6a'; g.fillText('! ARTILERI', 6, y - hh * 0.35);
    }
    for (const z of f.aims) {
      const x = f.foes.find((q) => q.id === z.src); if (!x) continue;
      const y = laneY(z.lane), k = z.t / z.T, fast = Math.floor(clock * (k < 0.35 ? 18 : 8)) % 2;
      if (z.kind === 'snipe') {
        const [cx, fy, , h] = boxOf(x), tgt = f.allies.filter((a) => a.alive && a.lane === z.lane).sort((p, q) => q.x - p.x)[0];
        const tx = tgt ? sx(tgt.x) : sx(10), ty = wy(z.lane, 0.2);
        g.strokeStyle = fast ? '#ff2a2aee' : '#ff2a2a77'; g.lineWidth = k < 0.35 ? 1.5 : 1;
        g.beginPath(); g.moveTo(cx - 6, fy - h * 0.5); g.lineTo(tx, ty); g.stroke(); g.lineWidth = 1;
        const r = 4 + k * 14;
        g.beginPath(); g.arc(tx, ty, r, 0, TAU); g.moveTo(tx - r - 3, ty); g.lineTo(tx + r + 3, ty); g.moveTo(tx, ty - r - 3); g.lineTo(tx, ty + r + 3); g.stroke();
        g.globalCompositeOperation = 'lighter'; glow(cx - 6, fy - h * 0.5, 6, '#ff2a2a'); g.globalCompositeOperation = 'source-over';
      } else {
        // charge / dive / strafe: chevrons racing left along the lane
        g.fillStyle = fast ? '#ff3a3a55' : '#ff3a3a30'; g.fillRect(0, y - H * 0.07, sx(x.x), H * 0.09);
        g.fillStyle = '#ff6a6a';
        const o = (clock * 60) % 24;
        for (let cx = sx(x.x) - o; cx > 0; cx -= 24) { g.beginPath(); g.moveTo(cx, y - H * 0.05); g.lineTo(cx - 8, y - H * 0.025); g.lineTo(cx, y); g.lineTo(cx - 3, y - H * 0.025); g.fill(); }
        g.font = `400 ${Math.round(H * 0.04)}px Tiny5, monospace`;
        g.fillText(z.kind === 'charge' ? '! SERUDUK' : z.kind === 'dive' ? '! DRONE BUNUH DIRI' : '! SERANGAN UDARA', 6, y - H * 0.075);
      }
    }
  };
  const drawShots = () => {
    g.globalCompositeOperation = 'lighter';
    for (const p of f.pr) {
      if (p.delay > 0) continue;
      const k = Math.min(1, p.t / p.T), ally_ = p.side === 'ally';
      const h = p.h0 + (p.h1 - p.h0) * k + (p.lob ? Math.sin(Math.PI * k) * 0.35 : 0);
      const x = sx(p.x), y = wy(p.y, h);
      if (!seen.has(p)) {
        seen.add(p);
        // muzzle flash where it left
        const mx = sx(p.x0), my = wy(p.y0, p.h0);
        add({ k: 'flash', x: mx, y: my, life: 0.07, max: 0.07, r: p.big ? 14 : 7, c: ally_ ? PCOL[p.kind] || '#ffd34a' : '#ff6a3a' });
        if (p.kind === 'shell' && ally_) add({ k: 'debris', x: mx - 3, y: my, vx: -30 - R() * 30, vy: -60, g: 300, life: 0.5, max: 0.5, r: 1.2, c: '#d8b060' });
      }
      const dx = sx(p.tx) - sx(p.x0), dir = Math.sign(dx) || 1;
      const c = ally_ ? PCOL[p.kind] || '#ffe28a' : ECOL[p.kind] || '#ff6a4a';
      const sc = p.big ? 1.6 : 1;
      if (p.kind === 'bullet' || p.kind === 'pellet') {
        g.strokeStyle = c; g.lineWidth = p.kind === 'pellet' ? 1.5 : 1.2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - dir * 9, y); g.stroke(); g.lineWidth = 1;
      } else if (p.kind === 'laser') {
        glow(x - dir * 5, y, 6, c, 0.7);
        g.strokeStyle = '#e8fdff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dir * 14, y); g.stroke(); g.lineWidth = 1;
      } else if (p.kind === 'plasma') {
        const r = (5 + Math.sin(clock * 30) * 1.2) * sc;
        glow(x, y, r * 2.4, c); glow(x, y, r, '#ffffff', 0.8);
        if (R() < 0.6) add({ k: 'spark', x, y, vx: (R() - 0.5) * 30, vy: (R() - 0.5) * 30, g: 0, life: 0.2, max: 0.2, c });
      } else if (p.kind === 'rocket' || p.kind === 'missile') {
        const prev = p.lx ?? x, prevY = p.ly ?? y, a = Math.atan2(y - prevY, x - prev || dir);
        g.globalCompositeOperation = 'source-over';
        g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#d7dde3'; g.fillRect(-5 * sc, -1.2 * sc, 7 * sc, 2.4 * sc); g.fillStyle = ally_ ? '#45e3ff' : '#ff3a3a'; g.fillRect(2 * sc, -1.2 * sc, 2 * sc, 2.4 * sc); g.restore();
        g.globalCompositeOperation = 'lighter';
        glow(x - Math.cos(a) * 6 * sc, y - Math.sin(a) * 6 * sc, 6 * sc, '#ff8a3a');
        add({ k: 'smoke', x: x - Math.cos(a) * 6, y: y - Math.sin(a) * 6, vx: (R() - 0.5) * 6, vy: -4, g: 0, life: 0.5, max: 0.5, r: 2 * sc, c: '#8a8f96' });
      } else if (p.kind === 'shell' || p.kind === 'grenade' || p.kind === 'mortar') {
        glow(x, y, 5 * sc, c, 0.8);
        g.globalCompositeOperation = 'source-over'; g.fillStyle = '#20242a'; g.beginPath(); g.arc(x, y, 1.8 * sc, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter';
        if (p.lob && !ally_) {
          // where the mortar lands
          const lx = sx(p.tx), ly = laneY(p.ty), r = H * 0.05 * (0.4 + (1 - k));
          g.strokeStyle = Math.floor(clock * 10) % 2 ? '#ff4a2a' : '#ff4a2a66'; g.beginPath(); g.ellipse(lx, ly, r, r * 0.32, 0, 0, TAU); g.stroke();
        }
      } else if (p.kind === 'flame') {
        const r = (4 + k * 8) * sc;
        glow(x, y, r * 1.8, '#ff6a1a', 0.8 - k * 0.3); glow(x, y, r * 0.7, '#ffe08a', 0.6);
      } else if (p.kind === 'slash') {
        const r = H * 0.09 * sc;
        g.strokeStyle = '#bff6ffdd'; g.lineWidth = 3;
        g.beginPath(); g.arc(x - r * 0.6, y, r, -1.1, 1.1); g.stroke();
        g.strokeStyle = '#45e3ff88'; g.lineWidth = 6; g.beginPath(); g.arc(x - r * 0.75, y, r, -0.9, 0.9); g.stroke(); g.lineWidth = 1;
      }
      p.lx = x; p.ly = y;
    }
    // hitscan lines (rail, snipe, beam, lightning)
    for (const z of f.fx) {
      if (!(z.k === 'rail' || z.k === 'snipe' || z.k === 'beam' || z.k === 'arc' || z.k === 'esnipe')) continue;
      const x1 = sx(z.x1), y1 = wy(z.y1, z.h1), x2 = sx(z.x2), y2 = wy(z.y2, z.h2), a = Math.min(1, z.ttl * 6);
      if (z.k === 'arc') {
        g.strokeStyle = `rgba(190,170,255,${a})`; g.lineWidth = z.big ? 2.5 : 1.5;
        g.beginPath(); g.moveTo(x1, y1);
        for (let i = 1; i < 7; i++) { const t = i / 7; g.lineTo(x1 + (x2 - x1) * t + (R() - 0.5) * 6, y1 + (y2 - y1) * t + (R() - 0.5) * 14); }
        g.lineTo(x2, y2); g.stroke(); g.lineWidth = 1;
        glow(x2, y2, 10, '#b48aff', a);
      } else {
        const col = z.k === 'esnipe' ? '#ff3a3a' : z.k === 'snipe' ? '#ffe28a' : z.k === 'beam' ? '#45e3ff' : '#9ff0ff';
        const wd = z.k === 'rail' ? (z.big ? 7 : 3) : z.k === 'beam' ? 1.8 : 1.5;
        g.strokeStyle = col; g.globalAlpha = a * 0.4; g.lineWidth = wd * 2.2;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        g.strokeStyle = '#ffffff'; g.globalAlpha = a; g.lineWidth = Math.max(1, wd * 0.4);
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        g.globalAlpha = 1; g.lineWidth = 1;
        glow(x1, y1, wd * 3, col, a);
      }
    }
    // channelled beams
    for (const a of f.allies) if (a.alive && a.beam) {
      const x1 = sx(a.x + 5), y = wy(a.y, 0.2), w = H * (0.025 + Math.sin(clock * 40) * 0.005);
      const gr = g.createLinearGradient(0, y - w * 2, 0, y + w * 2);
      gr.addColorStop(0, '#45e3ff00'); gr.addColorStop(0.5, '#45e3ffcc'); gr.addColorStop(1, '#45e3ff00');
      g.fillStyle = gr; g.fillRect(x1, y - w * 2, W - x1, w * 4);
      g.fillStyle = '#ffffff'; g.fillRect(x1, y - w * 0.35, W - x1, w * 0.7);
      glow(x1, y, w * 5, '#45e3ff');
    }
    g.globalCompositeOperation = 'source-over';
  };
  const seen = new WeakSet();
  // engine fx -> one-shot particles
  const spawnFx = () => {
    for (const z of f.fx) {
      if (seen.has(z) || z.delay > 0) continue;
      seen.add(z);
      if (z.k === 'boom') {
        const x = sx(z.x), y = wy(z.y, z.h || 0.15);
        explode(x, y, z.big);
        const u = z.id && f.foes.find((q) => q.id === z.id);
        if (u) { const [cx, fy, w, h] = boxOf(u); wrecks.push({ im: spriteOf(u), x: cx, fy, w, h, t: 0, air: u.air }); if (wrecks.length > 8) wrecks.shift(); }
      } else if (z.k === 'hit') {
        const x = sx(z.x), y = wy(z.y, z.h), foe = z.side === 'foe';
        const c = foe ? '#ff8a5a' : PCOL[z.kind] || '#ffe28a';
        if (z.big) explode(x, y, false);
        else if (z.kind === 'laser' || z.kind === 'plasma' || z.kind === 'slash') { add({ k: 'ring', x, y, life: 0.2, max: 0.2, r: H * 0.04, c }); sparks(x, y, c, 5); }
        else sparks(x, y, c, z.crit ? 9 : 3, z.crit ? 1.3 : 0.8);
        if (!z.h) smoke(x, y, 1, 0.5, '#5a5048');
      } else if (z.k === 'lane') {
        for (let i = 0; i < 6; i++) explode(sx(8 + i * 16 + R() * 6), laneY(z.lane) - H * 0.02, i % 3 === 0);
        shake = Math.max(shake, 7);
      } else if (z.k === 'heal') { const x = sx(z.x), y = wy(z.y, 0.25); for (let i = 0; i < 10; i++) add({ k: 'plus', x: x + (R() - 0.5) * 30, y: y + R() * 20, vx: 0, vy: -30, g: 0, life: 0.8, max: 0.8, c: '#5bff9b' }); }
      else if (z.k === 'shield' || z.k === 'pulse' || z.k === 'emp') {
        const x = sx(z.x), y = wy(z.y, 0.22);
        add({ k: 'ring', x, y, life: 0.5, max: 0.5, r: z.k === 'emp' ? W * 0.7 : H * 0.18, c: z.k === 'pulse' ? '#ffd34a' : z.k === 'emp' ? '#b48aff' : '#45e3ff', w: 3 });
      } else if (z.k === 'flash') flash = 0.5;
    }
  };
  const drawParticles = (dt) => {
    for (const p of P) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; }
    P = P.filter((p) => p.life > 0);
    for (const p of P) {
      const k = p.life / p.max;
      if (p.k === 'smoke') { g.globalAlpha = k * 0.5; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (2 - k), 0, TAU); g.fill(); }
      else if (p.k === 'debris') { g.globalAlpha = 1; g.fillStyle = p.c; g.fillRect(p.x, p.y, p.r * 2, p.r * 2); }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
    for (const p of P) {
      const k = p.life / p.max;
      if (p.k === 'spark') { g.fillStyle = p.c; g.globalAlpha = k; g.fillRect(p.x, p.y, 2, 2); }
      else if (p.k === 'flash') glow(p.x, p.y, p.r, p.c, k);
      else if (p.k === 'fire') { glow(p.x, p.y, p.r * (1.6 - k * 0.6), '#ff7a1a', k); glow(p.x, p.y, p.r * 0.6, '#fff0b0', k); }
      else if (p.k === 'ring') { g.strokeStyle = p.c; g.globalAlpha = k; g.lineWidth = p.w || 2; g.beginPath(); g.ellipse(p.x, p.y, p.r * (1.2 - k), p.r * (1.2 - k) * 0.45, 0, 0, TAU); g.stroke(); g.lineWidth = 1; }
      else if (p.k === 'plus') { g.fillStyle = p.c; g.globalAlpha = k; g.fillRect(p.x - 3, p.y - 1, 6, 2); g.fillRect(p.x - 1, p.y - 3, 2, 6); }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  };
  const drawWrecks = (dt, drift) => {
    for (const w of wrecks) {
      w.t += dt; w.x -= drift;
      if (w.air) w.fy += dt * H * 0.6;
      const a = Math.max(0, 1 - w.t / 5);
      if (!w.im?.naturalWidth || a <= 0) continue;
      g.save(); g.globalAlpha = a * 0.85;
      if (canFilter) g.filter = 'brightness(0.3) saturate(0.4)';
      g.translate(w.x, Math.min(w.fy, H)); g.rotate(0.12);
      g.drawImage(w.im, -w.w / 2, -w.h * 0.88 + Math.min(w.t, 1) * w.h * 0.08, w.w, w.h);
      g.restore();
      if (R() < dt * 5) smoke(w.x, w.fy - w.h * 0.3, 1, 1.2, '#26292e');
      if (w.t < 2 && R() < dt * 6) glow(w.x + (R() - 0.5) * w.w * 0.3, w.fy - w.h * 0.25, 5, '#ff7a1a', 0.8);
    }
    wrecks = wrecks.filter((w) => w.t < 5 && w.x > -w.w);
  };
  const drawDrops = () => {
    for (const d of f.drops) {
      if (d.ttl < 3 && Math.floor(clock * 8) % 2) continue;
      const x = sx(d.x), y = laneY(d.y) - H * 0.07 + Math.sin(clock * 4 + d.id) * 3, r = H * 0.035;
      const c = d.kind === 'repair' ? '#5bff9b' : d.kind === 'od' ? '#45e3ff' : '#ffd34a';
      g.globalCompositeOperation = 'lighter'; glow(x, y, r * 2.4, c, 0.7); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#0b1118'; g.strokeStyle = c; g.lineWidth = 1.5;
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1;
      g.fillStyle = c; g.font = `400 ${Math.round(r * 0.9)}px Tiny5, monospace`; g.textAlign = 'center';
      g.fillText(d.kind === 'repair' ? '+' : d.kind === 'od' ? 'OD' : 'x2', x, y + r * 0.32); g.textAlign = 'left';
    }
  };
  const drawText = () => {
    g.textAlign = 'center';
    for (const z of f.fx) {
      if (z.k !== 'num' && z.k !== 'txt') continue;
      const max = z.crit ? 0.9 : z.k === 'txt' ? 1 : 0.7, k = 1 - z.ttl / max, x = sx(z.x) + (z.k === 'num' ? Math.sin((z.x + z.v) * 7) * 8 : 0), y = wy(z.y, z.h) - k * H * 0.08;
      g.globalAlpha = Math.min(1, z.ttl * 4);
      const big = z.crit || z.tag === 'weak';
      g.font = `400 ${Math.round(H * (z.k === 'txt' ? 0.045 : big ? 0.055 : 0.038) * (z.crit && k < 0.2 ? 1.3 : 1))}px Tiny5, monospace`;
      const s = z.k === 'txt' ? z.s : fmt(z.v) + (z.crit ? '!' : '');
      g.lineJoin = 'round'; g.lineWidth = Math.max(2.5, H * 0.009); g.strokeStyle = '#05080c';
      g.strokeText(s, x, y);
      g.fillStyle = z.c || (z.crit ? '#fff3a0' : z.tag === 'weak' ? '#ffb34a' : z.tag === 'tough' || z.tag === 'shield' ? '#8a9aa8' : '#ffffff');
      g.fillText(s, x, y);
      if (z.tag && z.k === 'num' && k < 0.6) { g.font = `400 ${Math.round(H * 0.026)}px Tiny5, monospace`; g.fillStyle = z.tag === 'weak' ? '#ffb34a' : '#8a9aa8'; g.fillText(z.tag === 'weak' ? 'EFEKTIF' : z.tag === 'shield' ? 'DIPERISAI' : 'TAHAN', x, y - H * 0.045); }
    }
    g.globalAlpha = 1; g.textAlign = 'left';
  };
  const drawOrbital = () => {
    g.globalCompositeOperation = 'lighter';
    for (const z of f.fx) {
      if (z.k !== 'orbital' || z.delay > 0) continue;
      // beam comes down onto the enemy's body (z.h = its height), ground glow under its feet
      const x = sx(z.x), gy = laneY(z.y), y = wy(z.y, z.h || 0.15), k = Math.min(1, z.ttl / 0.7), w = H * 0.05 * (0.4 + k);
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, '#45e3ff00'); gr.addColorStop(0.5, '#ffffffee'); gr.addColorStop(1, '#45e3ff00');
      g.globalAlpha = k; g.fillStyle = gr; g.fillRect(x - w, 0, w * 2, gy);
      glow(x, gy, w * 3, '#45e3ff', k * 0.7); glow(x, y, w * 3, '#ffffff', k);
      if (!z.boomed) { z.boomed = true; explode(x, y, true); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };
  // enemies still off screen, per lane
  const drawIncoming = () => {
    const n = [0, 0, 0];
    for (const x of f.foes) if (x.alive && x.x >= 100) n[laneOf(x)]++;
    n.forEach((c, l) => {
      if (!c) return;
      const y = laneY(l) - H * 0.06, x = W - 4 - (Math.floor(clock * 4) % 2) * 2;
      g.fillStyle = '#ff4d6a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y - 6); g.lineTo(x - 7, y + 6); g.fill();
      g.font = `400 ${Math.round(H * 0.035)}px Tiny5, monospace`; g.textAlign = 'right'; g.fillText(`${c}`, x - 9, y + 4); g.textAlign = 'left';
    });
  };
  // CARRIER combat drones hovering ahead of their launcher
  const drawDrones = () => {
    if (!f.drones?.length) return;
    for (const d of f.drones) {
      const x = sx(d.x), gy = laneY(d.y), y = wy(d.y, 0.28) + Math.sin(clock * 5 + d.ph) * 2.5, r = H * 0.022 * laneK(d.y);
      g.fillStyle = '#0005'; g.beginPath(); g.ellipse(x, gy, r * 1.1, Math.max(1, r * 0.3), 0, 0, TAU); g.fill();
      g.globalCompositeOperation = 'lighter'; glow(x - r, y, r * 2.1, '#45e3ff', 0.65); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#1b2735'; g.strokeStyle = '#45e3ff'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x + r * 1.3, y); g.lineTo(x - r * 0.7, y - r * 0.75); g.lineTo(x - r * 0.35, y); g.lineTo(x - r * 0.7, y + r * 0.75); g.closePath();
      g.fill(); g.stroke(); g.lineWidth = 1;
      g.fillStyle = '#ffd34a'; g.fillRect(x + r * 0.2, y - 1, r * 0.5, 2);
    }
  };
  const draw = (dt) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!f) return;
    const drift = scrolling ? (W / 5) * dt : 0;
    roadOff += drift; fgOff += drift * 1.7;
    for (const s of scorch) { s.x -= drift; s.a -= dt * 0.03; }
    scorch = scorch.filter((s) => s.a > 0 && s.x > -s.r);
    shake = Math.max(0, shake - dt * 20);
    if (shake > 0.3) g.setTransform(1, 0, 0, 1, (R() - 0.5) * shake, (R() - 0.5) * shake);
    drawRoad();
    const fight = phase === 'fight';
    if (fight) drawThreats();
    drawWrecks(dt, drift);
    if (fight) drawDrops();
    // units, far lanes first, the boss behind everything
    const list = [...f.foes.filter((x) => x.alive && x.x < 112).map((u) => [u.boss ? -9 : u.y + (u.air ? 0.2 : 0), u]), ...f.allies.filter((a) => a.alive).map((a) => [a.y, a])];
    list.sort((p, q) => p[0] - q[0]);
    for (const [, u] of list) drawUnit(u);
    if (fight) { drawDrones(); drawSwings(); }
    // boss parts: tap targets
    if (f.boss?.alive) for (const p of f.boss.parts) {
      const [x, y, r] = partAt(p);
      if (p.broken) { g.strokeStyle = '#7a8a96'; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.6); g.lineTo(x + r * 0.6, y + r * 0.6); g.moveTo(x + r * 0.6, y - r * 0.6); g.lineTo(x - r * 0.6, y + r * 0.6); g.stroke(); if (R() < 0.2) smoke(x, y, 1, 0.8); continue; }
      const on = f.target === p.key;
      g.globalCompositeOperation = 'lighter'; glow(x, y, r * 1.8, on ? '#ffd34a' : '#ff8a3a', 0.4 + 0.2 * Math.sin(clock * 6)); g.globalCompositeOperation = 'source-over';
      g.strokeStyle = on ? '#ffd34a' : '#ff8a3a'; g.lineWidth = on ? 2 : 1;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
      g.strokeStyle = '#ffd34a'; g.beginPath(); g.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + TAU * (p.hp / p.hpMax)); g.stroke();
      g.lineWidth = 1;
    }
    if (fight) drawShots();
    drawParticles(dt);
    if (fight) { drawOrbital(); drawText(); drawIncoming(); }
    if (phase === 'setup') drawSetup();
    drawWeather();
    // foreground debris (parallax, faster than the road)
    if (fg) { const o = -(fgOff % W); g.globalAlpha = 0.9; g.drawImage(fg, o, H - fg.height); g.drawImage(fg, o + W, H - fg.height); g.globalAlpha = 1; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (vig) g.drawImage(vig, 0, 0);
    if (fight && f.allies.some((a) => a.alive && a.hp < a.hpMax * 0.3)) {
      const a = 0.25 + 0.15 * Math.sin(clock * 6), gr = g.createLinearGradient(0, 0, W * 0.12, 0);
      gr.addColorStop(0, `rgba(255,40,60,${a})`); gr.addColorStop(1, 'rgba(255,40,60,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W * 0.12, H);
    }
    if (fight && drag && !f.over) {
      // tactical bullet-time tint while dragging a machine between lanes
      g.fillStyle = 'rgba(20,90,130,0.14)'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#45e3ff88'; g.lineWidth = 2; g.strokeRect(1, 1, W - 2, H - 2); g.lineWidth = 1;
      g.font = `400 ${Math.round(H * 0.034)}px Tiny5, monospace`; g.textAlign = 'center';
      g.fillStyle = '#000a'; g.fillRect(W / 2 - H * 0.24, H * 0.14, H * 0.48, H * 0.052);
      g.fillStyle = '#45e3ff'; g.fillText('TAKTIK · GERAK LAMBAT', W / 2, H * 0.178);
      g.textAlign = 'left';
    }
    if (flash > 0) { g.fillStyle = `rgba(220,250,255,${flash})`; g.fillRect(0, 0, W, H); flash -= dt * 1.5; }
  };

  // ---- HUD (DOM, refreshed a few times a second) ----
  const cards = () => {
    $('.gd-units').classList.toggle('many', f.allies.length > 3);
    $('.gd-units').innerHTML = f.allies.map((a) => `<div class="gd-u" data-u="${a.id}" style="--c:${GRADE_COL[a.grade] || '#45e3ff'};--d:${DMG[a.dmg]?.col || '#fff'}">
      <div class="gd-pic"><img alt="" src="${allyImg(a).src}"><i class="gd-ln"></i></div>
      <div class="gd-info"><b>${esc(a.name)}</b><span class="gd-hp"><i></i></span><small><em class="gd-hpt"></em><u>${DMG[a.dmg]?.short || ''}</u><s class="gd-st"></s></small></div>
      ${a.sk.map((s, i) => `<button class="gd-sk" data-sk="${a.id}:${i}" title="${esc(s.name)}"><small>${SK_LABEL[s.type] || ''}</small><span>${esc(s.name.slice(0, 12))}</span></button>`).join('')}</div>`).join('');
  };
  let lastPips = '';
  const hud = () => {
    if (!f) return;
    const fight = phase === 'fight';
    $('.gd-wave').textContent = fight ? (f.endless ? `GELOMBANG ${f.wave} · SKOR ${f.score.toLocaleString('id-ID')}` : `${title || `BABAK ${act}/${acts}`} · ${f.goal ? GOAL_TXT[f.goal] : `GELOMBANG ${f.wave}/${f.waveN}`}`) : `${title || `BABAK ${act}/${acts}`} · ${place}`;
    const pips = fight && !f.endless ? Array.from({ length: f.waveN }, (_, i) => `<i class="${i < f.wave - 1 ? 'd' : i === f.wave - 1 ? 'on' : ''}"></i>`).join('') : '';
    if (pips !== lastPips) { $('.gd-pips').innerHTML = pips; lastPips = pips; }
    const left = timeLeftF(f);
    $('.gd-stat').hidden = !fight;
    $('.gd-time').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    $('.gd-time').classList.toggle('low', left < 20);
    const foes = f.foes.filter((x) => x.alive).length + f.queue.reduce((s, w) => s + w.foes.length, 0);
    $('.gd-kill').innerHTML = `KILL <b>${f.kills}</b>${f.endless ? '' : ` · MUSUH <b>${foes}</b>`}`;
    $('.gd-skip').hidden = phase !== 'march';
    for (const a of f.allies) {
      const el = root.querySelector(`[data-u="${a.id}"]`);
      el.classList.toggle('dead', !a.alive);
      el.classList.toggle('hit', a.flash > 0);
      const r = a.hp / a.hpMax;
      el.querySelector('.gd-hp i').style.cssText = `width:${r * 100}%;background:${r > 0.5 ? '#5bff9b' : r > 0.25 ? '#ff8a3a' : '#ff5a5a'}`;
      el.querySelector('.gd-hpt').textContent = a.alive ? fmt(a.hp) : 'HANCUR';
      el.querySelector('.gd-ln').textContent = 'ABC'[a.lane];
      el.querySelector('.gd-st').textContent = !a.alive ? '' : a.stun > 0 ? 'PUSING' : a.beam ? 'BEAM' : a.guard > 0 ? 'TAHAN' : a.barrier > 0 ? 'PERISAI' : '';
      a.sk.forEach((s, i) => {
        const b = el.querySelector(`[data-sk="${a.id}:${i}"]`), rdy = fight && a.alive && s.t <= 0;
        b.style.setProperty('--p', `${fight ? (1 - s.t / s.cd) * 100 : 0}%`); b.disabled = !rdy; b.classList.toggle('rdy', rdy);
      });
    }
    const od = $('.gd-od'), odp = f.od / OD_MAX;
    od.style.setProperty('--p', `${odp * 100}%`);
    od.classList.toggle('full', f.od >= OD_MAX);
    od.querySelector('small').textContent = f.od >= OD_MAX ? 'SIAP!' : `${Math.floor(odp * 100)}%`;
    $('[data-auto]').classList.toggle('on', f.auto);
    $('[data-spd]').textContent = `x${speed}`;
    // buffs + enemy threats
    const chips = [];
    if (fight) {
      if (f.buffT > 0) chips.push(`<i class="b">PINDAI +${Math.round(f.buff * 100)}%</i>`);
      if (f.powT > 0) chips.push(`<i class="b">DAMAGE +40% ${Math.ceil(f.powT)}s</i>`);
      if (f.jamT > 0) chips.push(`<i class="b">EMP: MUSUH -35%</i>`);
      if (f.shieldOn) chips.push(`<i class="t">GENERATOR: MUSUH DIPERISAI</i>`);
      if (f.auraOn) chips.push(`<i class="t">KOMANDAN: MUSUH +25%</i>`);
      if (f.focus) chips.push(`<i class="f">FOKUS TEMBAK</i>`);
      if (f.synergy?.length) for (const sy of f.synergy) chips.push(`<i class="b" title="${esc(sy.text)}">SINERGI ${sy.key} ×${sy.n}</i>`);
      if (f.cards?.size) chips.push(`<i class="c" title="${[...f.cards].map((k) => CARDS[k]?.name).join(' · ')}">KARTU ×${f.cards.size}</i>`);
      if (f.phx) chips.push('<i class="c">BANGKIT TERPAKAI</i>');
    }
    $('.gd-buffs').innerHTML = chips.join('');
    const cb = $('.gd-combo');
    cb.classList.toggle('on', fight && f.combo >= 2);
    if (f.combo >= 2) { cb.querySelector('b').textContent = `x${f.combo}`; cb.querySelector('s').style.width = `${Math.max(0, 1 - (f.t - f.lastKill) / 3) * 100}%`; }
    const bb = $('.gd-boss');
    bb.hidden = !f.boss?.alive;
    if (f.boss?.alive) {
      bb.innerHTML = `<small>${esc(f.boss.name)}${f.phase2 ? ' · NGAMUK' : ''}<em>${fmt(f.boss.hp)}</em></small><span class="gd-bhp"><i style="width:${(f.boss.hp / f.boss.hpMax) * 100}%"></i></span>
        <span class="gd-parts">${f.boss.parts.map((p) => `<em class="${p.broken ? 'off' : f.target === p.key ? 'on' : ''}">${p.name}${p.broken ? ' ✕' : ` ${Math.ceil((p.hp / p.hpMax) * 100)}%`}</em>`).join('')}</span>`;
    }
  };

  // ---- input: drag a machine to another lane; tap enemies / boss parts / pickups ----
  let drag = null, dragLane = -1;
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  const laneAt = (y) => LANE_Y.map((v, i) => [Math.abs(y - (H * v - H * 0.1)), i]).sort((p, q) => p[0] - q[0])[0][1];
  cv.addEventListener('pointerdown', (e) => {
    if (!f || f.over) return;
    const [x, y] = pt(e);
    if (phase === 'fight') {
      for (const d of f.drops) if (Math.hypot(x - sx(d.x), y - (laneY(d.y) - H * 0.07)) < H * 0.08) { collect(f, d.id); hud(); return; }
      if (f.boss?.alive) for (const p of f.boss.parts) {
        if (p.broken) continue;
        const [bx, by, r] = partAt(p);
        if (Math.hypot(x - bx, y - by) < r * 1.8) { f.target = f.target === p.key ? null : p.key; sfx.skill?.(); hud(); return; }
      }
      // tap an enemy to focus fire on it (a machine under the finger wins: it gets dragged)
      const onAlly = f.allies.some((u) => { if (!u.alive) return false; const [cx, fy, w, h] = boxOf(u); return Math.abs(x - cx) < w * 0.3 && y < fy + 4 && y > fy - h * 0.8; });
      if (!onAlly) {
        const hit = f.foes.filter((u) => u.alive && !u.boss && u.x < 100).map((u) => { const [cx, fy, w, h] = boxOf(u); return [Math.hypot(x - cx, (y - (fy - h * 0.4)) * 1.4), u, w]; }).filter((q) => q[0] < q[2] * 0.6).sort((p, q) => p[0] - q[0])[0];
        if (hit) { focus(f, hit[1].id); sfx.click?.(); hud(); return; }
      }
    }
    const al = f.allies.filter((a) => a.alive);
    let a = al.find((u) => { const [cx, fy, w, h] = boxOf(u); return Math.abs(x - cx) < w * 0.35 && y < fy + 4 && y > fy - h * 0.85; });
    if (!a) { const l = laneAt(y); a = al.filter((u) => u.lane === l).sort((p, q) => q.x - p.x)[0]; }
    if (!a) return;
    drag = { a, y0: y, id: e.pointerId };
    dragLane = a.lane;
    cv.setPointerCapture(e.pointerId);
  });
  $('.gd-skip').addEventListener('click', () => { if (phase === 'march') { sfx.click?.(); marchLeft = 0; } });
  cv.addEventListener('pointermove', (e) => { if (drag?.id === e.pointerId) dragLane = laneAt(pt(e)[1]); });
  const up = (e) => {
    if (drag?.id !== e.pointerId) return;
    const [, y] = pt(e), dy = y - drag.y0;
    let l = laneAt(y);
    if (l === drag.a.lane && Math.abs(dy) > H * 0.05) l = drag.a.lane + Math.sign(dy);
    if (moveTo(f, drag.a, l)) sfx.dash?.();
    drag = null; dragLane = -1;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  root.addEventListener('click', (e) => {
    const sk = e.target.closest('[data-sk]');
    if (phase === 'setup' && e.target.closest('[data-fight]')) { e.stopPropagation(); sfx.click?.(); goFight(); return; }
    if (phase === 'setup') {
      const uc = e.target.closest('.gd-u');
      if (uc && f) {
        const a = f.allies.find((x) => x.id === uc.dataset.u);
        if (a && moveTo(f, a, (a.lane + 1) % LANES)) { sfx.dash?.(); hud(); }
        return;
      }
    }
    if (!f || phase !== 'fight') { if (e.target.closest('[data-quit]')) onQuit?.(); else if (e.target.closest('[data-spd]')) { speed = speed >= 2 ? 1 : 2; onSpeed?.(speed); hud(); } else if (e.target.closest('[data-auto]') && f) { f.auto = !f.auto; onAuto?.(f.auto); hud(); } return; }
    if (sk) { const [id, i] = sk.dataset.sk.split(':'); if (useSkill(f, f.allies.find((a) => a.id === id), +i)) hud(); return; }
    if (e.target.closest('.gd-od')) { if (useOd(f)) hud(); return; }
    if (e.target.closest('[data-auto]')) { f.auto = !f.auto; onAuto?.(f.auto); hud(); return; }
    if (e.target.closest('[data-spd]')) { speed = speed >= 2 ? 1 : 2; onSpeed?.(speed); hud(); return; }
    if (e.target.closest('[data-quit]')) onQuit?.();
  });

  // ---- loop: fixed-step sim, ~30 fps draw ----
  const SFX = {
    shot: (e) => sfx.shot?.(e.side === 'ally' ? { side: 'ally', arm: e.arm } : { side: 'foe', kind: e.kind }),
    boom: (e) => sfx.boom?.(e.big), blast: () => sfx.blast?.(), skill: () => sfx.skill?.(), ulti: () => sfx.ulti?.(),
    break: (e) => { sfx.boom?.(true); banner(`${e.name} HANCUR · BOSS KESETRUM`); },
    rage: () => { sfx.wave?.({ boss: true }); banner('BOSS NGAMUK · SERANGAN MAKIN CEPET'); },
    wave: (e) => { sfx.wave?.(e); banner(e.boss ? 'BOSS DATANG' : f.endless && f.wave % 5 === 1 && f.wave > 1 ? `GELOMBANG ${f.wave} · SKUAD DIPERBAIKI` : `GELOMBANG ${f.wave}`); },
    tele: () => sfx.charge?.(), lock: () => sfx.charge?.(),
    block: () => sfx.block?.(), melee: (e) => { sfx.hit?.({ crit: e.big }); if (e.big || e.foe) sfx.knock?.(); }, knock: () => sfx.knock?.(), stun: () => sfx.stun?.(),
    heal: () => sfx.heal?.(), beam: () => sfx.beam?.(), emp: () => sfx.emp?.(), rail: () => sfx.rail?.(), chain: () => sfx.chain?.(),
    launch: () => sfx.launch?.(), guard: () => sfx.guard?.(), dash: () => sfx.dash?.(), pickup: () => sfx.coin?.(),
    perfect: () => sfx.heal?.(), combo: (e) => { sfx.skill?.(); banner(`COMBO x${e.n}!`, 'combo'); }, summon: () => banner('BOSS MANGGIL DRONE', 'warn'),
    rein: () => { sfx.wave?.({}); banner('BALA BANTUAN MUSUH', 'warn'); },
    goal: () => { sfx.skill?.(); banner(f.goal === 'BERTAHAN' ? 'GARIS BERTAHAN!' : 'TARGET HANCUR · MISI BERES', 'combo'); },
  };
  const banner = (t, k = '') => { const b = document.createElement('div'); b.className = `gd-ban ${k}`; b.textContent = t; root.appendChild(b); setTimeout(() => b.remove(), 1600); };
  let raf = 0, last = performance.now(), lastDraw = 0, acc = 0, hudT = 0, dead = false, clock = 0, stepT = 0;
  // the road only rolls while marching: in a fight the squad holds its ground and the enemy comes
  const setScroll = (on) => { if (on !== scrolling) { scrolling = on; host.classList.toggle('stop', !on); } };
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (now - lastDraw < 31) return;
    const real = Math.min(0.1, (now - last) / 1000), slow = phase === 'fight' && drag && !f?.over ? 0.3 : 1, dt = real * speed * slow;
    last = now; lastDraw = now;
    clock += dt;
    if (phase === 'march') {
      for (stepT += dt; stepT >= DT; stepT -= DT) glide(f);
      if ((marchLeft -= dt) <= 0) { phase = 'idle'; const r = marchEnd; marchEnd = null; r?.(); }
      if (Math.floor(clock / 0.52) !== Math.floor((clock - dt) / 0.52)) sfx.step?.();
    } else if (phase === 'setup') {
      for (stepT += dt; stepT >= DT; stepT -= DT) prep(f);
    } else if (phase === 'fight') {
      acc += dt;
      while (acc >= DT && !f.over) { step(f); acc -= DT; }
      for (const e of f.ev) SFX[e.t]?.(e);
      f.ev.length = 0;
      spawnFx();
      if (f.over && !ended) { ended = true; hud(); banner(f.endless ? `TAMAT · ${f.wave - 1} GELOMBANG` : f.raid ? 'WAKTU SERANGAN HABIS' : f.win ? 'BABAK BERES' : 'SKUAD MUNDUR'); const cb = onEnd; setTimeout(() => { if (!dead) { phase = 'idle'; cb?.(f); } }, 1100); }
    }
    setScroll(phase === 'march');
    stepWeather(real);
    draw(dt);
    frameDrawn(now);
    if ((hudT += real) > 0.15) { hudT = 0; hud(); }
  };
  const vis = () => { last = performance.now(); };
  document.addEventListener('visibilitychange', vis);
  raf = requestAnimationFrame(frame);
  const tipEl = $('.gd-tip');
  let tipT = 0;
  const showTip = (html) => { tipEl.innerHTML = html; tipEl.classList.remove('off'); clearTimeout(tipT); tipT = setTimeout(() => tipEl.classList.add('off'), 7000); };
  return {
    // walk to the next babak; o: { f (enemy-free state with the squad), act, place, ev: { ic, col, text }, gain, dur }
    march(o) {
      f = o.f; act = o.act; place = o.place; title = o.title || ''; phase = 'march'; marchLeft = o.dur / 1000; ended = false;
      foeImg.clear(); wrecks = []; cards(); hud();
      const box = $('.gd-ev');
      box.className = 'gd-ev';
      if (o.ev) {
        box.style.setProperty('--c', o.ev.col);
        box.innerHTML = `<span class="fk-ic">${o.ev.ic}</span><span><small>DI JALAN</small><b>${esc(o.ev.text)}</b><em>${o.gain}</em></span>`;
        setTimeout(() => { if (!dead && phase === 'march') { box.classList.add('on'); o.ev.bad ? sfx.blast?.() : sfx.coin?.(); setTimeout(() => box.classList.remove('on'), 2200); } }, o.dur * 0.3);
      }
      return new Promise((res) => { marchEnd = res; });
    },
    // fight right where the squad stands; resolves through o.onEnd(f) when it is over
    fight(nf, o = {}) {
      f = nf; act = o.act ?? act; title = o.title ?? title; ended = false; onEnd = o.onEnd; acc = 0;
      foeImg.clear(); cards();
      goFight = () => {
        $('.gd-setup').hidden = true; root.classList.remove('in-setup'); phase = 'fight'; hud();
        if (f.goal) setTimeout(() => !dead && f === nf && banner(GOAL_START[f.goal], 'warn'), 600);
        if (o.tip) showTip('SERET MESIN ATAS/BAWAH BUAT NGINDAR <b>ZONA MERAH</b> · MESIN <b>JARAK DEKAT</b> MAJU NYEGAT MUSUH DI JALURNYA · TAP <b>MUSUH</b> BUAT FOKUS TEMBAK · TAP <b>ITEM</b> YANG JATUH' + (f.queue.some((w) => w.foes.includes('boss')) || f.boss ? ' · TAP <b>PART BOSS</b> BUAT DIHANCURIN' : ''));
      };
      if (o.setup) { phase = 'setup'; place = 'ATUR FORMASI'; $('.gd-setup').hidden = false; root.classList.add('in-setup'); hud(); } else goFight();
    },
    setSpeed(s) { speed = s; },
    destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(tipT); document.removeEventListener('visibilitychange', vis); root.remove(); host.classList.remove('wide', 'stop'); marchEnd?.(); },
  };
}
