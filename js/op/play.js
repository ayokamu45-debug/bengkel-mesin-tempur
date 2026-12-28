// OPERASI: the screen of one run. Builds the HUD inside `host`, reads keys, mouse and touch, plays the sounds and runs the loop.
// The rules live in sim.js, the picture in view.js. Everything about rewards stays in app.js.
import { createRun } from './sim.js?v=5';
import { createView, warm } from './view.js?v=5';
import { createAuto } from './auto.js?v=5';
import { CHIP } from './parts.js?v=3';
import { TEKA } from './teka.js?v=3';
import { drawIcon } from './icons.js?v=4';
import { TIERS, TIER_COL } from './rank.js?v=5';
import { portrait } from '../portrait.js?v=101';
import { spellIcon } from '../spells.js?v=3';
import { frameDrawn, hemat, skip } from '../perf.js?v=2';

// ---- sound: small synth
let ac, out, noise, loud = () => true; const near = {};
function audio() { if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0.2; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); }
function env(node, v, d) { const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); node.connect(g).connect(out); node.start(t); node.stop(t + d); }
const tone = (a, b, d, v = 0.5, type = 'square') => { const o = ac.createOscillator(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + d); env(o, v, d); };
const hiss = (f, d, v = 0.6, type = 'lowpass') => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = f; s.connect(q); const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); q.connect(g).connect(out); s.start(t, Math.random() * 0.5, d); };
const GUN = {
  fire: () => hiss(1500, 0.08, 0.2), wave: () => tone(700, 1500, 0.12, 0.2, 'triangle'), spear: () => hiss(2400, 0.18, 0.5, 'bandpass'), saw: () => tone(260, 420, 0.25, 0.3, 'sawtooth'), slug: () => { hiss(5200, 0.12, 0.9); tone(240, 40, 0.18, 0.7); hiss(900, 0.45, 0.25); }, rocket: () => { hiss(900, 0.3, 0.5); tone(160, 320, 0.25, 0.2, 'sawtooth'); },
  laser: () => tone(1500, 300, 0.1, 0.25, 'sawtooth'), orb: () => tone(180, 520, 0.22, 0.4, 'sine'), wasp: () => tone(600, 900, 0.15, 0.2, 'triangle'), shotgun: () => { hiss(2200, 0.22, 1); tone(150, 40, 0.18, 0.8); },
};
const SND = {
  zap: () => tone(1900, 700, 0.06, 0.14, 'square'), turn: () => { tone(420, 640, 0.09, 0.35, 'triangle'); hiss(3000, 0.05, 0.3); }, flip: (e) => tone(e.on ? 440 : 330, e.on ? 880 : 220, 0.14, 0.35, 'triangle'), push: (e) => { hiss(500, 0.2, 0.7); if (e.on) tone(660, 990, 0.18, 0.35, 'triangle'); }, stuck: () => tone(150, 90, 0.1, 0.35), reset: () => tone(500, 250, 0.2, 0.3, 'triangle'), tile: (e) => tone(420 + e.n * 45, 420 + e.n * 45, 0.12, 0.3, 'triangle'), zapped: () => { hiss(5000, 0.35, 0.8, 'highpass'); tone(700, 70, 0.35, 0.5, 'sawtooth'); }, solved: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.22, 0.35, 'triangle'), i * 100)), crash: () => { hiss(500, 0.7, 1); tone(100, 24, 0.6, 1, 'sine'); },
  thrust: (e) => (e.g === 'drill' ? tone(e.got ? 330 : 240, 200, 0.12, 0.25, 'sawtooth') : e.g === 'pile' ? (tone(110, 28, 0.3, 1), hiss(700, 0.25, 0.8)) : (hiss(4200, 0.1, 0.45, 'bandpass'), e.got && tone(300, 90, 0.1, 0.4))), rush: (e) => (e.look === 'bor' ? tone(160, 380, 0.6, 0.4, 'sawtooth') : hiss(1800, 0.3, 0.8, 'bandpass')), quake: () => { tone(80, 24, 0.7, 1, 'sine'); hiss(420, 0.6, 1); }, crack: () => { hiss(700, 0.14, 0.7); tone(110, 50, 0.12, 0.4); }, pull: () => tone(120, 700, 0.35, 0.4, 'triangle'), ring: () => { hiss(1600, 0.25, 0.8); tone(140, 40, 0.25, 0.6); }, charge: () => tone(200, 1600, 0.34, 0.3, 'sawtooth'),
  lock: () => tone(1500, 1500, 0.05, 0.25), strike: () => { hiss(5200, 0.2, 0.7, 'highpass'); tone(500, 60, 0.2, 0.4, 'sawtooth'); }, guard: () => { tone(320, 640, 0.18, 0.4); hiss(3000, 0.1, 0.3); }, dome: () => tone(260, 780, 0.4, 0.35, 'triangle'), block: () => tone(900, 500, 0.08, 0.3, 'triangle'), scan: () => [500, 750, 1000].forEach((f, i) => setTimeout(() => tone(f, f, 0.1, 0.25), i * 90)), jam: () => tone(1400, 80, 0.5, 0.4, 'sawtooth'), skill: () => tone(620, 1240, 0.1, 0.22), chip: () => [523, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.14, 0.3, 'triangle'), i * 70)),
  shot: (e) => (GUN[e.g] ? GUN[e.g](e) : e.big ? (tone(170, 40, 0.2, 0.7), hiss(1400, 0.16, 0.7)) : (tone(520, 160, 0.06, 0.25), hiss(4200, 0.05, 0.3))), eshot: () => tone(300, 90, 0.12, 0.25, 'sawtooth'), hit: () => hiss(2600, 0.05, 0.25, 'highpass'),
  boom: (e) => { hiss(e.r > 40 ? 500 : 900, e.r > 40 ? 0.8 : 0.35, 1); tone(120, 28, 0.35, 0.8, 'sine'); }, slash: (e) => (e.g === 'saw' ? tone(190, 150, 0.09, 0.3, 'sawtooth') : (hiss(3200, 0.13, 0.5, 'bandpass'), e.got && tone(240, 60, 0.12, 0.5))), parry: () => tone(1500, 2400, 0.12, 0.3, 'triangle'), ray: () => { tone(1700, 120, 0.3, 0.4, 'sawtooth'); hiss(5000, 0.2, 0.4); }, laser: () => tone(140, 110, 0.12, 0.5, 'sawtooth'), bolt: () => { hiss(6500, 0.08, 0.35, 'highpass'); tone(900, 300, 0.07, 0.16, 'sawtooth'); },
  spin: () => hiss(3000, 0.12, 0.5, 'bandpass'), wave2: () => { tone(90, 30, 0.6, 1, 'sine'); hiss(900, 0.5, 0.8); }, ult: () => tone(160, 1200, 0.35, 0.4, 'sawtooth'), dash: () => hiss(2200, 0.16, 0.45, 'bandpass'), hurt: () => { tone(210, 60, 0.2, 0.6, 'sawtooth'); hiss(1200, 0.14, 0.6); },
  clear: () => [520, 660, 880].forEach((f, i) => setTimeout(() => tone(f, f, 0.16, 0.3), i * 90)), plate: (e) => tone(440 + e.n * 140, 440 + e.n * 140, 0.2, 0.35, 'triangle'), wrong: () => tone(170, 90, 0.3, 0.4), chest: () => [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, f, 0.2, 0.3, 'triangle'), i * 80)), fix: () => tone(400, 1100, 0.4, 0.35, 'triangle'), land: (e) => { tone(e.big ? 80 : 150, 30, e.big ? 0.6 : 0.2, e.big ? 1 : 0.4, 'sine'); if (e.big) hiss(500, 0.6, 1); }, mad: () => tone(70, 300, 0.7, 0.6, 'sawtooth'), slam: () => { hiss(600, 0.4, 1); tone(90, 28, 0.4, 0.9, 'sine'); }, tell: () => tone(260, 380, 0.25, 0.3, 'sawtooth'), aim: () => tone(1100, 1100, 0.05, 0.1), dead: () => tone(300, 30, 1, 0.7, 'sawtooth'), wave: () => tone(330, 330, 0.12, 0.25), boss: () => tone(55, 90, 1.2, 0.7, 'sawtooth'),
  swap: () => { hiss(2200, 0.2, 0.6, 'bandpass'); tone(300, 900, 0.2, 0.35, 'triangle'); }, role: () => tone(700, 1400, 0.16, 0.25), spell: () => { tone(300, 1300, 0.3, 0.4, 'sawtooth'); hiss(2600, 0.25, 0.4, 'bandpass'); }, call: () => [700, 700].forEach((f, i) => setTimeout(() => tone(f, f * 1.3, 0.16, 0.25), i * 200)), fly: () => hiss(1200, 0.7, 0.7, 'bandpass'), beam: () => tone(110, 90, 0.17, 0.5, 'sawtooth'), late: () => tone(500, 250, 0.7, 0.35, 'square'), won: () => [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, f, 0.3, 0.35, 'triangle'), i * 110)), timeup: () => tone(400, 90, 0.8, 0.4, 'sawtooth'),
};
const sfx = (k, e) => { if (!ac || !loud() || !SND[k]) return; const t = performance.now(); if (t - (near[k] || 0) < (k === 'hit' ? 45 : 25) * (hemat() ? 3 : 1)) return; near[k] = t; SND[k](e); };

const KEY = { ' ': 'dash', shift: 'dash', q: 'sk0', e: 'sk1', f: 'sk2', c: 'sk3', r: 'ult', z: 'sp0', x: 'sp1', v: 'sp2', 1: 'tm0', 2: 'tm1', 3: 'tm2', 4: 'tm3', 5: 'tm4' };
const GOAL = { boss: 'HANCURKAN BOSNYA', tahan: 'TAHAN SAMPAI WAKTU HABIS', cmdr: 'BUNUH KOMANDANNYA', gen: 'LEDAKIN GENERATORNYA' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), clock = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
// coordinates in game space: the app turns or shrinks the whole page in some windows
const rectOf = (el) => (window.gameRect ? window.gameRect(el) : el.getBoundingClientRect());

// A made-up fight behind the loading screen, once per visit. The graphics card prepares every new kind of effect the first time it is drawn;
// without this those pauses (up to a second each) came in the middle of the first real fight.
let ready = false;
async function rehearse(cv, team, run, touch, stop) {
  const foes = [...new Set((run.plan || []).flatMap((r) => (r.waves || []).flat()))].filter((k) => k !== 'gen'), S = createRun(team, { ...run, floor: 0, gift: 0, plan: [{ kind: 'lawan', waves: [foes], end: true }] }), V = createView(cv, S, () => {}, touch), bot = createAuto(); S.start();
  const t0 = performance.now(); let n = 0, calm = 0, last = t0;
  while (!stop() && last - t0 < 4000 && !(n > 90 && calm > 20)) {
    const now = await new Promise((r) => requestAnimationFrame(r)); calm = now - last < 40 ? calm + 1 : 0; last = now; n++;
    const P = S.P; P.hp = P.max; for (const f of S.rooms[0].foes) f.hp = Math.max(f.hp, f.max * (n % 50 ? 0.5 : 0)); if (n % 12 === 0) { P.en = 100; P.dashCd = P.roleCd = 0; const all = [...P.sk, ...S.spells]; all[(n / 12) % all.length].cd = 0; }
    for (let i = 0; i < 2 && !S.over; i++) { if (S.pick) S.take(S.pick[0]); S.step(1 / 60, bot(S)); } V.frame(1 / 30);
  }
  ready = true;
}

// team, run: see sim.js. ui = { title, boss (name), rooms (names), auto, speed, sound(), blocked(), onQuit, onAuto, onSpeed, onEnd(S) }
export function createPlay(host, team, run, ui) {
  const S = createRun(team, run), root = document.createElement('div'); loud = ui.sound; root.className = 'rts op'; root.dataset.mode = run.mode;
  const btn = (act, key, icon = '', small = '') => `<button data-act="${act}">${icon || '<canvas></canvas>'}<kbd>${key}</kbd><em></em><small>${small}</small></button>`;
  root.innerHTML = `<canvas class="op-cv"></canvas><div class="op-hud" hidden>
    <div class="op-me">${S.team.length > 1 ? '' : `<img class="op-face" alt="" src="${portrait(S.P.u.by, { size: 128, grade: S.P.u.grade })}">`}<b></b><div class="op-bar hp"><i></i><span></span></div><div class="op-bar ar"><i></i></div><div class="op-bar en"><i></i><span></span></div><div class="op-team" ${S.team.length > 1 ? '' : 'hidden'}>${S.team.map((m, i) => `<button data-act="tm${i}" aria-label="Ganti ke ${esc(m.u.name)}"><img alt="" src="${portrait(m.u.by, { size: 96, grade: m.u.grade })}"><kbd>${i + 1}</kbd><i></i><u></u></button>`).join('')}</div><div class="op-own"></div></div>
    <div class="op-top"><div class="op-goal"><b></b><span></span></div><div class="op-boss" hidden><span></span><div class="op-bar"><i></i></div></div><div class="op-tip" hidden></div></div>
    <div class="op-tr"><canvas class="op-map" width="120" height="76"></canvas><div class="op-cnt"><b></b><small></small></div><div class="op-sys"><button data-sys="auto">AUTO</button><button data-sys="speed"></button><button data-sys="quit" aria-label="Berhenti">II</button></div></div>
    <div class="op-stick"><i></i></div>
    <div class="op-act">${['Q', 'E', 'F', 'C'].map((k, i) => btn(`sk${i}`, k)).join('')}${btn('dash', 'SPASI', '', 'DASH')}${btn('ult', 'R', '', 'ULTI')}${S.spells.map((s, i) => btn(`sp${i}`, 'ZXV'[i], `<span class="op-sp" style="--c:${s.col}">${spellIcon(s.key)}</span>`, s.name)).join('')}${S.spells.length ? `<button data-more aria-label="Buka bantuan"><i></i></button>` : ''}<button data-act="fire">TEMBAK</button></div>
  </div><div class="op-say" aria-live="polite"></div><div class="op-pop"></div>`;
  host.replaceChildren(root);
  const $ = (s) => root.querySelector(s), cv = $('.op-cv'), hud = $('.op-hud'), pop = $('.op-pop'), sayEl = $('.op-say'), I = { x: 0, y: 0, aim: null, fire: false }, keys = new Set(), once = {}, bot = createAuto();
  let V, on = false, dead = false, picking = false, wait = 0, last = 0, acc = 0, sayT = 0, ended = 0, auto = ui.auto, speed = ui.speed === 2 ? 2 : 1, mouse = null, mouseT = 0, touchFire = false, hold = false, stick = null, shown = {}, slow = 0, warned = false, raf = 0, off = false;
  const isTouch = () => root.classList.contains('touch'); root.classList.toggle('touch', matchMedia('(pointer: coarse)').matches || document.body.classList.contains('forced'));
  const icons = (el) => el.querySelectorAll('canvas[data-k]').forEach((c) => drawIcon(c, c.dataset.k));
  function say(a, b = '', d = 1.7) { sayEl.innerHTML = `${a}<small>${b}</small>`; sayEl.classList.add('on'); sayT = d; }
  const roomName = (r) => (r.q ? TEKA[r.q.type].name : r.kind === 'bengkel' ? 'BENGKEL LAPANGAN' : (ui.rooms?.[r.i % ui.rooms.length] || ui.title).toUpperCase());
  const hint = () => (isTouch() ? 'Lingkaran kiri buat jalan, tahan TEMBAK buat nyerang' : 'WASD jalan, klik buat nyerang');
  function heard(k, e) {
    sfx(k, e); const r = S.rooms[S.at];
    if (k === 'room') { say(roomName(r), r.q ? (r.clear ? 'Udah kebuka' : '') : r.kind === 'bengkel' ? (r.items[0].open ? '' : 'Injek nomor 1, 2, 3 buat buka petinya') : r.clear ? 'Udah bersih' : r.goal ? GOAL[r.goal] : S.t < 1 ? hint() : ''); mini(); }
    if (k === 'boss') say(ui.boss || (e.foe === 'mini' ? 'PENJAGA GERHANA' : 'BOS GERHANA'), S.boss ? (run.raid.ev ? 'Kalahin sebelum waktunya habis' : 'Kasih damage sebanyak mungkin') : 'Pancing dia nyeruduk pilar, nanti dia kebuka', 3);
    if (k === 'gel') say(`GELOMBANG ${e.n}`, e.n % 10 === 0 ? 'Bosnya dateng' : e.n % 5 === 0 ? 'Penjaganya dateng' : '', 1.3); if (k === 'wave' && e.of > 1 && e.n > 1) say(`GELOMBANG ${e.n}`, '', 1.1);
    if (k === 'crash') say('DIA NABRAK PILAR', 'Hajar sekarang, damage lu naik', 1.6); if (k === 'solved') { say('TEKA-TEKI KELAR', e.hack ? 'AUTO ngebobol pintunya, tanpa bonus HP' : 'HP nambah, ikutin panah pintunya'); mini(); }
    if (k === 'clear' && run.mode === 'misi') { say('RUANGAN BERSIH', 'Ikutin panah pintunya'); mini(); } if (k === 'mad') say('DIA NGAMUK', '', 1.2); if (k === 'wrong') say('SALAH URUTAN', 'Mulai lagi dari nomor 1', 1.4); if (k === 'chest') say('PETI KEBUKA', 'Pilih isinya', 1.1);
    if (k === 'late') say('GENERATORNYA NYALA LAGI', 'Bala bantuan musuh dateng', 1.8); if (k === 'dead' && S.team.some((m) => !m.dead)) say('MESIN LU TUMBANG', 'Mesin berikutnya masuk', 1.4); if (k === 'swap') dress(); if (k === 'won') { say('LANTAI TEMBUS', '', 3); slow = 1; } if (k === 'timeup') say('WAKTU HABIS', '', 3); if (k === 'nospell') say('BELUM ADA MUSUH', '', 0.8);
  }
  // buttons of the machine that is in the field now
  function dress() {
    const P = S.P, k = ['arm', 'left', 'turret', 'modul']; $('.op-me > b').textContent = `${P.u.grade} LV ${P.u.lv} · ${P.u.name}`;
    P.sk.forEach((q, i) => { const b = $(`[data-act=sk${i}]`); b.querySelector('canvas').dataset.k = `${k[i]}-${P.u[k[i]]}`; b.querySelector('small').textContent = q.name; b.setAttribute('aria-label', q.name); });
    $('[data-act=ult] small').textContent = P.C.ult; $('[data-act=ult] canvas').dataset.k = `ult-${P.kelas}`; $('[data-act=dash] canvas').dataset.k = 'dash'; icons(hud); shown = {};
  }
  function mini() {
    if (run.mode !== 'misi') return; const c = $('.op-map'), g = c.getContext('2d'), R = S.rooms, xs = R.map((r) => r.gx), ys = R.map((r) => r.gy), w = 20, h = 12, ox = 60 - (Math.min(...xs) + Math.max(...xs)) / 2 * 24, oy = 38 - (Math.min(...ys) + Math.max(...ys)) / 2 * 16; g.clearRect(0, 0, 120, 76);
    for (const r of R) { const known = r.seen || Object.values(r.doors).some((i) => R[i].seen); if (!known) continue; const x = Math.round(ox + r.gx * 24), y = Math.round(oy + r.gy * 16); for (const d in r.doors) if (r.seen) { g.fillStyle = '#5a6a7a'; const q = { e: [w / 2, -1, 4, 2], w: [-w / 2 - 4, -1, 4, 2], n: [-1, -h / 2 - 4, 2, 4], s: [-1, h / 2, 2, 4] }[d]; g.fillRect(x + q[0], y + q[1], q[2], q[3]); } g.fillStyle = r.i === S.at ? '#ffd36b' : r.i === S.goalAt ? '#c42a5a' : r.kind === 'bengkel' ? '#2f8a5a' : r.kind === 'teka' ? (r.clear ? '#5a4aa0' : '#8a7aff') : r.seen ? '#4a6a80' : '#26343f'; g.fillRect(x - w / 2, y - h / 2, w, h); }
  }
  let hudAt = 0;
  function hudDraw() {
    const P = S.P, set = (k, v, fn) => { if (shown[k] !== v) { shown[k] = v; fn(v); } }, big = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}JT` : n >= 1e4 ? `${Math.round(n / 1e3)}RB` : Math.round(n));
    set('hp', Math.ceil(P.hp), (v) => { $('.hp i').style.transform = `scaleX(${v / P.max})`; $('.hp span').textContent = `HP ${v}/${P.max}`; const q = v / P.max; $('.hp').classList.toggle('low', q < 0.3); $('.hp').classList.toggle('mid', q >= 0.3 && q < 0.6); if (q < 0.3 && v > 0 && !warned) { warned = true; say('HP TINGGAL DIKIT', 'Mundur dulu, hindarin peluru', 1.6); } else if (q > 0.5) warned = false; }); set('ar', Math.round(P.ar / P.arMax * 100), (v) => { $('.ar i').style.transform = `scaleX(${v / 100})`; });
    set('en', Math.floor(P.en), (v) => { const f = v >= 100, b = $('[data-act=ult]'); $('.en i').style.transform = `scaleX(${v / 100})`; $('.en').classList.toggle('full', f); $('.en span').textContent = f ? `${isTouch() ? '' : 'R: '}${P.C.ult}` : ''; b.classList.toggle('full', f); b.style.setProperty('--c', 1 - v / 100); });
    const wheel = (b, left, all) => { b.classList.toggle('wait', left > 0); b.style.setProperty('--c', Math.min(1, left / all)); b.querySelector('em').textContent = left > 0 && all > 1 ? Math.ceil(left) : ''; };
    P.sk.forEach((q, i) => set('sk' + i, Math.ceil(q.cd * (hemat() ? 2 : 10)), () => wheel($(`[data-act=sk${i}]`), q.cd, q.all * P.cdK))); set('more', S.spells.filter((q) => q.cd <= 0).length, (v) => { const b = $('[data-more]'); if (b) { b.querySelector('i').textContent = v || ''; b.classList.toggle('off', !v); } }); S.spells.forEach((q, i) => set('sp' + i, Math.ceil(q.cd * (hemat() ? 2 : 5)), () => wheel($(`[data-act=sp${i}]`), q.cd, q.all))); set('dash', Math.max(0, Math.ceil(P.dashCd * (hemat() ? 4 : 20))), () => wheel($('[data-act=dash]'), Math.max(0, P.dashCd), 0.75 * P.dashK));
    S.team.forEach((m, i) => set('tm' + i, `${Math.ceil(m.hp / m.max * 40)}|${m === P}|${m.dead}|${S.swapCd > 0}|${m.roleCd <= 0}`, () => { const b = $(`[data-act=tm${i}]`); b.className = `${m === P ? 'on' : ''} ${m.dead ? 'dead' : S.swapCd > 0 && m !== P ? 'wait' : ''} ${m.roleCd <= 0 ? 'ready' : ''}`; b.querySelector('i').style.transform = `scaleX(${m.hp / m.max})`; }));
    const r = S.rooms[S.at], q = r.q, live = q && !q.done, c = S.clock; set('tip', live ? (auto ? `AUTO lagi ngebobol pintu... ${Math.min(99, Math.round(S.hack / 4.5 * 100))}%` : TEKA[q.type].tip(q)) : r.kind === 'bengkel' && !r.items[0].open ? `Buka peti: injek lempengan nomor ${r.step + 1} · ${r.step}/3` : '', (v) => { hud.classList.toggle('teka', !!live || !!v); $('.op-tip').hidden = !v; $('.op-tip').textContent = v; });
    set('do', live && q.near ? TEKA[q.type].act : 'TEMBAK', (v) => { const b = $('[data-act=fire]'); b.textContent = v; b.classList.toggle('use', v !== 'TEMBAK'); });
    set('own', S.chips.length, () => { const n = {}; for (const k of S.chips) n[k] = (n[k] || 0) + 1; $('.op-own').innerHTML = Object.entries(n).map(([k, m]) => `<span title="${CHIP[k].name}"><canvas data-k="chip-${k}"></canvas>${m > 1 ? `<i>${m}</i>` : ''}</span>`).join(''); icons($('.op-own')); });
    const boss = r.foes.find((f) => (f.boss || f.k === 'cmdr' || f.k === 'gen') && f.spawn <= 0); set('boss', boss ? Math.ceil(boss.hp / boss.max * 400) : -1, (v) => { $('.op-boss').hidden = v < 0; if (v >= 0) { $('.op-boss i').style.transform = `scaleX(${v / 400})`; $('.op-boss span').innerHTML = `<u style="--c:${TIER_COL[boss.rank.g]}">${TIERS[boss.rank.g]}</u> LV ${boss.rank.lv} · ${esc(boss.raid ? ui.boss : { boss: 'BOS GERHANA', mini: 'PENJAGA GERHANA', cmdr: 'KOMANDAN', gen: 'GENERATOR' }[boss.k])}`; } });
    set('goal', live ? '' : run.mode === 'misi' ? (r.goal && !r.clear ? GOAL[r.goal] : boss ? '' : ui.title) : '', (v) => { $('.op-goal b').textContent = v; }); set('clock', c && !live ? `${clock(Math.ceil(c.t))}|${c.t < 10}` : '', (v) => { const e = $('.op-goal span'); e.textContent = v.split('|')[0]; e.classList.toggle('hot', v.endsWith('true')); });
    if (run.mode === 'inf') set('cnt', `${S.wave}|${S.score}`, () => { $('.op-cnt b').textContent = `GEL ${S.wave}`; $('.op-cnt small').textContent = `SKOR ${S.score}`; }); if (run.mode === 'raid') set('cnt', big(S.dealtAll), (v) => { $('.op-cnt b').textContent = v; $('.op-cnt small').textContent = 'DAMAGE LU'; });
  }
  // the run stands still until one of the three chips is taken
  function choose() {
    picking = true; touchFire = hold = false; const t = performance.now();
    pop.innerHTML = `<h1>PILIH PENINGKATAN</h1><div class="op-chips">${S.pick.map((k, i) => `<button data-c="${k}" style="--h:${CHIP[k].col};--d:${i * 0.09}s"><kbd>${i + 1}</kbd><div class="pic"><canvas data-k="chip-${k}"></canvas></div><b>${CHIP[k].name}</b><span>${CHIP[k].desc}</span><em>${S.chips.includes(k) ? `PUNYA ${S.chips.filter((c) => c === k).length}` : 'BARU'}</em></button>`).join('')}</div>`; icons(pop); pop.hidden = false;
    const L = [...pop.querySelectorAll('[data-c]')]; for (const b of L) b.onclick = () => { if (performance.now() - t < 650 || b.parentNode.classList.contains('done')) return; b.parentNode.classList.add('done'); b.classList.add('got'); setTimeout(() => { if (dead || !picking) return; S.take(b.dataset.c); picking = false; pop.hidden = true; wait = 0; keys.clear(); for (const k in once) once[k] = false; last = performance.now(); }, 380); }; // a short lock, so a tap meant for a skill does not choose
    if (auto) setTimeout(() => { if (!dead && picking && auto) L[Math.floor(Math.random() * L.length)].click(); }, 1300);
  }

  // ---- controls
  const ac1 = new AbortController(), opt = { signal: ac1.signal }, listen = (el, t, fn, o) => el.addEventListener(t, fn, { ...opt, ...o });
  const local = (e) => { const r = rectOf(cv); return [(e.clientX - r.left) / r.width * cv.clientWidth, (e.clientY - r.top) / r.height * cv.clientHeight]; };
  const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '');
  listen(window, 'keydown', (e) => { const k = e.key.toLowerCase(); if (!on || typing(e) || ui.blocked()) return; if (k === 'escape') { e.preventDefault(); e.stopImmediatePropagation(); return ui.onQuit(); } if (picking) { if (!e.repeat) pop.querySelectorAll('[data-c]')[+k - 1]?.click(); return; } keys.add(k); if (KEY[k] && !e.repeat) once[KEY[k]] = true; if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); }, { capture: true });
  listen(window, 'keyup', (e) => keys.delete(e.key.toLowerCase())); listen(window, 'blur', () => { keys.clear(); hold = touchFire = false; }); listen(root, 'contextmenu', (e) => e.preventDefault());
  // the stick always shows bottom left; touching anywhere on the left half moves it under the thumb
  const st = $('.op-stick'), R = 52;
  function lean(e) { const [a, b] = local(e); let x = (a - stick.x) / R, y = (b - stick.y) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.dx = l < 0.14 ? 0 : x; stick.dy = l < 0.14 ? 0 : y; st.firstElementChild.style.transform = `translate(${x * 40}px, ${y * 40}px)`; }
  listen(cv, 'pointerdown', (e) => {
    audio(); const [a, b] = local(e); if (e.pointerType === 'mouse') { mouse = [a, b]; mouseT = 3; if (e.button === 2) once.dash = true; else hold = true; return; }
    root.classList.add('touch'); mouse = null; if (stick || !on || a > cv.clientWidth * 0.5) return; const x = st.offsetLeft + st.offsetWidth / 2, y = st.offsetTop + st.offsetHeight / 2, close = Math.hypot(a - x, b - y) < 80;
    stick = { id: e.pointerId, x: close ? x : a, y: close ? y : b }; try { cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } if (!close) { st.style.left = `${a}px`; st.style.top = `${b}px`; st.style.bottom = 'auto'; st.style.margin = '-52px'; } st.classList.add('on'); lean(e);
  });
  listen(window, 'pointermove', (e) => { if (e.pointerType === 'mouse') { mouse = local(e); mouseT = 3; } else if (stick?.id === e.pointerId) lean(e); });
  const up = (e) => { if (e.pointerType === 'mouse') hold = false; if (stick?.id === e.pointerId) { stick = null; st.classList.remove('on'); st.style.cssText = ''; st.firstElementChild.style.transform = ''; } }; listen(window, 'pointerup', up); listen(window, 'pointercancel', up);
  if ($('[data-more]')) listen($('[data-more]'), 'pointerdown', (e) => { e.preventDefault(); hud.classList.toggle('more'); }); // phones keep the three spells behind one button
  root.querySelectorAll('[data-act]').forEach((b) => { const a = b.dataset.act; listen(b, 'pointerdown', (e) => { e.preventDefault(); audio(); b.classList.add('down'); if (a === 'fire') touchFire = true; else once[a] = true; if (a.startsWith('sp')) hud.classList.remove('more'); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) listen(b, t, () => { b.classList.remove('down'); if (a === 'fire') touchFire = false; }); });
  const sys = () => { $('[data-sys=auto]').classList.toggle('on', auto); $('[data-sys=speed]').textContent = `${speed}X`; };
  root.querySelectorAll('[data-sys]').forEach((b) => { b.onclick = () => { const k = b.dataset.sys; if (k === 'quit') return ui.onQuit(); if (k === 'auto') { if (ui.onAuto(!auto) !== false) auto = !auto; } else ui.onSpeed(speed = 3 - speed); shown.tip = null; sys(); b.blur(); }; }); sys();
  function input() {
    const k = (...a) => a.some((q) => keys.has(q)) ? 1 : 0; I.x = stick?.dx ?? k('d', 'arrowright') - k('a', 'arrowleft'); I.y = stick?.dy ?? k('s', 'arrowdown') - k('w', 'arrowup'); I.fire = hold || touchFire || !!k('j', 'enter'); I.aim = mouse && mouseT > 0 && !(auto && !hold) ? V.aimAt(...mouse) : null;
    const take = (a) => { const v = !!once[a]; once[a] = false; return v; }; I.dash = take('dash'); I.ult = take('ult'); const which = (p, n) => { let r = null; for (let i = n; i >= 0; i--) if (take(p + i)) r = i; return r; }; I.sk = which('sk', 3); I.sp = which('sp', 2); I.swap = which('tm', 4);
    if (!auto) return I; const b = bot(S), hand = I.x || I.y || I.fire; return { ...b, x: hand ? I.x : b.x, y: hand ? I.y : b.y, aim: I.fire ? I.aim : null, fire: I.fire || b.fire, dash: I.dash || (!hand && b.dash), ult: I.ult || b.ult, sk: I.sk ?? b.sk, sp: I.sp ?? b.sp, swap: I.swap ?? b.swap };
  }
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame); if (skip(now, last, 33)) return; const dt = Math.min(0.1, (now - last) / 1000); last = now; if (document.hidden || (ui.blocked() && !S.over)) { off = true; keys.clear(); hold = touchFire = false; return; } if (off) { off = false; return; }
    if (!hold) mouseT -= dt; else mouseT = 3; if ((sayT -= dt) <= 0) sayEl.classList.remove('on'); const k = S.over ? 0.45 : speed;
    if (S.pick) { acc = 0; if (!picking && (wait += dt) > 0.7) choose(); } else if (!V.hold) acc += dt * k; let q = null, n = 0; while (acc >= 1 / 60) { if (!q || auto) q = input(); S.step(1 / 60, n++ && !auto ? { ...q, dash: false, sk: null, ult: false, sp: null, swap: null } : q); acc -= 1 / 60; if (V.hold || S.pick) break; }
    V.frame(dt * k); frameDrawn(now); if (S.over || !skip(now, hudAt, 160)) { hudAt = now; hudDraw(); } if (S.over && (ended += dt) > 1.9) { dead = true; ac1.abort(); hud.hidden = true; ui.onEnd(S); }
  }
  (async () => {
    pop.innerHTML = '<h1>BENTAR</h1><p>Lagi nurunin skuad ke medan... <span></span></p>'; await new Promise((r) => setTimeout(r, 30)); await warm(S, (p) => { pop.querySelector('span').textContent = `${Math.round(p * 100)}%`; }); if (dead) return;
    if (!ready && run.mode === 'misi') { pop.style.background = '#05070cfa'; hud.hidden = false; dress(); await rehearse(cv, team, run, isTouch, () => dead); pop.style.background = ''; hud.hidden = true; if (dead) return; }
    V = createView(cv, S, heard, isTouch); pop.hidden = true; hud.hidden = false; dress(); try { audio(); } catch { /* no sound yet */ } on = true; last = performance.now(); S.start(); raf = requestAnimationFrame(frame);
  })();
  return { S, get auto() { return auto; }, destroy() { dead = true; cancelAnimationFrame(raf); ac1.abort(); root.remove(); } };
}
