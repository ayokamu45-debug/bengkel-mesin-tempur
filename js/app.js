import {
  WHEELS, TIER, TIERS, ITEM, SLOT_TITLE, STAT_KEYS, STAT_LABEL, STAT_COLOR, summarize, rollWheel, chance, passiveOf,
  poolOf, CLASSES, WHEEL_INDEX, ACC_SLOTS, ACC, accText,
  MISSION_TYPES, SLOT_UNLOCK, MAX_LV, expToNext, NAME_A, NAME_B, cleanName,
  RANKS, RANK_BONUS, lvCap, rankOfLv, spTotal, spUsed, ACC_MAX_LV,
} from './data.js';
import {
  START, ENERGY_MAX, ENERGY_CAP, ENERGY_BUY, energyMaxOf, energyMsOf, REFILL, DAILY_WIN_DIAMOND, DAILY_WIN_COUNT, REROLL_COST, INV_MAX, CAP, SCRAP,
  CHESTS, DROPS, ACC_KEYS, openChest, SWAP_SLOTS, PART_SLOTS, pilotPassive, pilotLook, skillOf, SKILL_SLOTS,
  GOAL, FOES, CHAPTERS, STAR_GOALS, KIND_INFO, MISSIONS, missionsOf,
  NODE, makeRoute, routeWheel, rollWeighted, nodeWaves, finalWaves, BOARD, ROLES, SYNERGY, synergyOf, CARDS, drawCards, skillCost,
  ARMS, FAM, waterCols, CARD_TIERS, CARD_ODDS, SWEEP_STARS, SWEEP_MAX, INF, infWave, infPower, infReward, weekId, INF_STEP, infMilestone, LB_REWARDS, lbPrize,
} from './rules.js';
import { createBattle, combatStats, odReady, OD_MAX, defaultPlace, requestUlti, timeLeft, CP_MAX, SUPPORT, TACTICS, applyTactic, requestRole, requestSupport } from './combat.js';
import { createMapView } from './map.js';
import { drawIllustration, lookOf } from './battle.js';
import { createBoardView, setPopText } from './battle3d.js';
import { setPixelText, drawText, measure } from './pixfont.js';
import { createWheel } from './wheel.js';
import { createHangar } from './hangar3d.js';
import { createFx } from './fx.js';
import { createMusic } from './music.js';
import { ELEMENTS, ELEMENT_NAME, RANK_NAME, levelOfRank } from './aura.js';
import { portrait } from './portrait.js';
import { onlineReady, myProfile, setName, NAME_RE, submitScore, leaderboard, myId, cachedProfile, setAvatar, claimRewards, forumList, forumThread, forumAsk, forumAnswer, forumReport, chatFetch, chatSend, chatReport, cleanText } from './online.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- state
// v7: class + role spins, class part pools, weapon families. Fresh start: older saves
// (bmt.game.v4 and before) are left untouched but not loaded.
// v8: accessories, route wheel, 3D battles. Fresh start again (v7 save kept, not loaded).
const KEY = 'bmt.game.v8';
const SLOTS = SLOT_UNLOCK.length;
// v1.3: the garage holds up to 15 machines; any 5 of them (unlocked slots) fight as the squad
const UNIT_MAX = 15;
const benchUnits = () => state.units.filter((u) => !state.slots.includes(u.id));
const blank = () => ({
  units: [], slots: Array(SLOTS).fill(null), unlocked: 1, showcase: null, draft: null,
  coin: START.coin, diamond: START.diamond, energy: ENERGY_MAX, energyAt: Date.now(),
  inv: [], invSeq: 0, stars: {}, starClaim: {}, pity: { part: 0, pilot: 0 }, daily: { day: '', wins: 0, refills: 0 },
  seen: { intro: false, coach: false, misi: false }, sound: true, music: true, fast: false, auto: false, btSpeed: 1,
  inf: { best: 0, bestWave: 0, week: '', weekBest: 0, weekWave: 0, weekKills: 0, runs: 0 },
  avatar: null,
});
let state = blank();
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && Array.isArray(saved.units)) state = { ...blank(), ...saved, seen: { ...blank().seen, ...saved.seen } };
} catch { /* fresh start */ }
// v0.9: ranks, stat points and accessory levels on existing machines
for (const u of state.units) { u.rank ??= rankOfLv(u.lv || 1); u.sp ??= {}; u.accLv ??= {}; }
// Only one open copy of the game may write the save. A newer tab (or a save written by another
// tab) makes this one stale: it stops saving and asks to reload, so tabs never overwrite each other.
let stale = false;
const save = () => { if (!stale) localStorage.setItem(KEY, JSON.stringify(state)); };
function goStale() {
  if (stale) return;
  stale = true;
  const el = document.createElement('div');
  el.className = 'stale';
  el.innerHTML = '<div><b>GAME DIBUKA DI TAB LAIN</b><p>Progres disimpan dari tab yang terakhir dibuka. Muat ulang biar datanya sama.</p><button class="btn">MUAT ULANG</button></div>';
  el.querySelector('button').onclick = () => location.reload();
  document.body.append(el);
}
try {
  const ch = new BroadcastChannel('bmt.game');
  ch.onmessage = (e) => { if (e.data === 'open') goStale(); };
  ch.postMessage('open');
} catch { /* old browser: the storage event below still guards */ }
addEventListener('storage', (e) => { if (e.key === KEY) goStale(); });
const newUid = () => `p${(++state.invSeq).toString(36)}`;
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

const GRADE_COLOR = { SS: '#ffcf5a', S: '#ff8fd0', A: '#45c8ff', B: '#5bff9b', C: '#e6edf2', D: '#c9b38a', E: '#e0926a', F: '#ff8a8a' };
const TC = (tier) => TIER[tier].color;
const pad = (n, w = 2) => String(n).padStart(w, '0');
const pct = (p) => (p * 100 < 1 ? (p * 100).toFixed(2) : (p * 100).toFixed(1)) + '%';
const unitById = (id) => (id ? state.units.find((u) => u.id === id) : null);
const sumU = (u) => summarize(u.picks, u.name, u.lv, u.acc, u);
const squadUnits = () => state.slots.map(unitById).filter(Boolean);
const slotOf = (id) => state.slots.indexOf(id);

// ---------------------------------------------------------------- sound (8-bit bleeps)
let actx = null;
function beep(freq, dur, { type = 'square', vol = 0.04, at = 0, slide = 0 } = {}) {
  if (!state.sound) return;
  actx ??= new (window.AudioContext || window.webkitAudioContext)();
  const t = actx.currentTime + at;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxOut());
  o.start(t);
  o.stop(t + dur + 0.02);
}
// v1.3 war sfx: filtered white noise (gunfire, rocket whoosh, explosion rumble).
// Every sound has a per-kind rate limit so a big firefight stays readable instead of a hiss.
let noiseBuf = null;
const sfxLast = {};
function noise(dur, { vol = 0.05, at = 0, filter = 'lowpass', freq = 1000, to = 0, q = 1 } = {}) {
  if (!state.sound) return;
  actx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (!noiseBuf) {
    noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = actx.currentTime + at, src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  src.buffer = noiseBuf; f.type = filter; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(sfxOut());
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
}
// all effects share one compressor so stacked explosions get loud without clipping
let sfxBus = null;
function sfxOut() {
  if (sfxBus) return sfxBus;
  const c = actx.createDynamicsCompressor();
  c.threshold.value = -10; c.ratio.value = 6; c.attack.value = 0.003; c.release.value = 0.12;
  c.connect(actx.destination);
  return (sfxBus = c);
}
// true at most once per `gap` ms for a given key
const sfxGate = (k, gap) => { const n = performance.now(); if (n - (sfxLast[k] || 0) < gap) return false; sfxLast[k] = n; return true; };

// background music: HANGAR loop in the lobby, PERANG loop on the battle screen, silent in ARSIP
const music = createMusic();
const musicFor = () => (!state.music || document.hidden || loading ? null : screen === 'tempur' ? 'war' : screen === 'arsip' ? null : 'lobby');
function syncMusic() { music.play(musicFor()); }
addEventListener('pointerdown', () => { music.unlock(); syncMusic(); }, true);
document.addEventListener('visibilitychange', () => { music.pause(document.hidden); syncMusic(); });

const sfx = {
  click: () => beep(520, 0.05, { vol: 0.03 }),
  tick: () => beep(1100, 0.02, { vol: 0.02 }),
  land: (rank) => {
    const notes = [392, 494, 587, 784, 988, 1175, 1568].slice(0, 2 + rank);
    notes.forEach((f, i) => beep(f, 0.12, { at: i * 0.08, vol: 0.035 }));
    if (rank >= 4) beep(110, 0.6, { type: 'sawtooth', vol: 0.03, slide: 440, at: 0.1 });
    if (rank >= 6) beep(55, 1.2, { type: 'sawtooth', vol: 0.03, slide: 880, at: 0.5 });
  },
  install: () => { beep(180, 0.08, { vol: 0.04, slide: -60 }); beep(880, 0.05, { vol: 0.02, at: 0.09 }); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.16, { at: i * 0.1, vol: 0.04 })),
  coin: () => [988, 1319].forEach((f, i) => beep(f, 0.08, { at: i * 0.07, vol: 0.03 })),
  lose: () => [392, 330, 262].forEach((f, i) => beep(f, 0.18, { at: i * 0.14, vol: 0.035 })),
  shot: () => { beep(2000, 0.03, { vol: 0.03 }); beep(600, 0.08, { vol: 0.03, at: 0.04, type: 'triangle' }); },
};

// ---------------------------------------------------------------- pixel bits
const ICONS = {
  hangar: ['.....#.....', '....###....', '..#######..', '.#########.', '.#.......#.', '.#.#####.#.', '.#.#...#.#.', '.#.#####.#.', '.#.#...#.#.', '.#.#####.#.', '.#########.'],
  skuad: ['...........', '.....#.....', '....###....', '.#...#...#.', '###.###.###', '.#.#####.#.', '###.###.###', '###.#.#.###', '#.#.#.#.#.#', '...........', '...........'],
  gacha: ['...#####...', '..#..#..#..', '.#...#...#.', '#.#..#..#.#', '#..#.#.#..#', '#####.#####', '#..#.#.#..#', '#.#..#..#.#', '.#...#...#.', '..#..#..#..', '...#####...'],
  misi: ['.....#.....', '...#####...', '..#..#..#..', '.#...#...#.', '.#.......#.', '#####.#####', '.#.......#.', '.#...#...#.', '..#..#..#..', '...#####...', '.....#.....'],
  menu: ['...........', '...........', '.#########.', '...........', '...........', '.#########.', '...........', '...........', '.#########.', '...........', '...........'],
  aura: ['.....#.....', '....##.....', '....###..#.', '...####.##.', '..#######..', '..########.', '.####.####.', '.###...###.', '.###...###.', '..##...##..', '...#####...'],
  eye: ['...........', '...........', '...#####...', '..#.....#..', '.#...#...#.', '#...###...#', '.#...#...#.', '..#.....#..', '...#####...', '...........', '...........'],
  cam: ['...........', '...###.....', '.#########.', '#.........#', '#...###...#', '#..#...#..#', '#..#...#..#', '#...###...#', '#.........#', '.#########.', '...........'],
  coin: ['.###.', '#ooo#', '#o#o#', '#ooo#', '.###.'],
  toko: ['...........', '.#########.', '#.........#', '#.........#', '###########', '#....#....#', '#...###...#', '#....#....#', '#.........#', '###########', '...........'],
  bolt: ['...##', '..##.', '.##..', '#####', '..##.', '.##..', '##...'],
  gem: ['.ooooo.', 'o#o#o#o', '#######', '.#####.', '..###..', '...#...'],
  inf: ['...........', '...........', '.##.....##.', '#..#...#..#', '#...#.#...#', '#....#....#', '#...#.#...#', '#..#...#..#', '.##.....##.', '...........', '...........'],
  profil: ['...........', '....###....', '...#####...', '...#####...', '...#####...', '....###....', '...........', '..#######..', '.#########.', '.#########.', '...........'],
  diskusi: ['.#########.', '#...###...#', '#..#...#..#', '#......#..#', '#.....#...#', '#....#....#', '#.........#', '#....#....#', '.####.####.', '....#.#....', '.....##....'],
  chat: ['...........', '.#########.', '#.........#', '#.##.#.##.#', '#.........#', '#.#####...#', '#.........#', '.####.####.', '....#.#....', '.....##....', '...........'],
  heart: ['...........', '.###...###.', '#####.#####', '###########', '###########', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....', '...........'],
};
const STAT_ICON = {
  tembak: ['..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
  baja: ['#######', '#.....#', '#.###.#', '#.###.#', '.#.#.#.', '..#.#..', '...#...'],
  lincah: ['#..#...', '.#..#..', '..#..#.', '...#..#', '..#..#.', '.#..#..', '#..#...'],
  energi: ['....##.', '...##..', '..##...', '.#####.', '...##..', '..##...', '.##....'],
};
function bitmap(rows, palette) {
  const cv = document.createElement('canvas');
  cv.width = rows[0].length;
  cv.height = rows.length;
  const c = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (palette[ch]) { c.fillStyle = palette[ch]; c.fillRect(x, y, 1, 1); }
  }));
  cv.className = 'px';
  return cv;
}
// HUD icons: white masks, tinted by CSS (currentColor) — <i class="hi hi-sword"></i>
const HUD_ICON = {
  sword: ['........#', '.......##', '......##.', '.....##..', '#...##...', '.#.##....', '..##.....', '.#.#.....', '#...#....'],
  shield: ['#########', '#.......#', '#.##.##.#', '#.##.##.#', '#.......#', '.#.###.#.', '..#...#..', '...#.#...', '....#....'],
  bolt: ['.....###.', '....###..', '...###...', '..#######', '.....##..', '....##...', '...##....', '..##.....', '.##......'],
  plane: ['....#....', '...###...', '...###...', '#########', '.#######.', '...###...', '...###...', '..#####..', '.#.....#.'],
  repair: ['...###...', '...#.#...', '...#.#...', '####.####', '#.......#', '####.####', '...#.#...', '...#.#...', '...###...'],
  emp: ['#...#...#', '.#..#..#.', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '.#..#..#.', '#...#...#'],
};
const HI_OF = { serbu: 'sword', tahan: 'shield', kilat: 'bolt', air: 'plane', repair: 'repair', emp: 'emp' };
const hi = (k) => `<i class="hi" style="--hi:var(--hi-${HI_OF[k] || k})"></i>`;
const statIcon = (k) => { const c = bitmap(STAT_ICON[k], { '#': STAT_COLOR[k] }); c.classList.add('st-ico'); return c; };
const coinIcon = () => bitmap(ICONS.coin, { '#': '#8f6a12', o: '#ffd36b' });
const gemIcon = () => bitmap(ICONS.gem, { '#': '#2ab8d8', o: '#bff6ff' });
const boltIcon = () => bitmap(ICONS.bolt, { '#': '#ffd34a' });
// Inline currency icons for HTML strings: <i class="ic gem"></i> (backgrounds set at boot).
const IC = { coin: '<i class="ic coin"></i>', gem: '<i class="ic gem"></i>', bolt: '<i class="ic bolt"></i>' };
const FACE = ['....yyyy....', '..yyyyyyyy..', '.yyyyyyyyyy.', '.dddddddddd.', '.dccddddccd.', '.dccssssccd.', '.ssssssssss.', '.ssmmmmmmss.', '.ssmssssmss.', '..ssssssss..', '...ssssss...', '....oooo....'];

const px = (el, text, opts) => setPixelText(el, text, opts);

// ---------------------------------------------------------------- 3D hangar + fx
let hangar = null;
try { hangar = createHangar($('#scene')); } catch (e) { console.warn('3D hangar off:', e); }
const fx = createFx();

function focusOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: Math.max(80, r.height), w: Math.max(80, r.width) };
}

// The pad shows the showcase unit (else the first squad unit, else the unfinished draft).
function padUnit() { return unitById(state.showcase) || squadUnits()[0] || null; }
function showUnitOnPad(s) {
  hangar?.setCenter(s ? s.by : null, { aura: s?.aura || null });
  hangar?.setBanner(s?.by.blok?.color);
}
function showHomeUnit() {
  const u = padUnit();
  const d = state.draft;
  showUnitOnPad(u ? sumU(u) : d?.picks.length ? summarize(d.picks.slice(0, d.ack), d.name) : null);
}

// ---------------------------------------------------------------- navigation
let screen = 'hangar';
let cardId = null;
const VIEW_ZONE = { hangar: '[data-screen="hangar"] .spacer', card: '.card-gap', koleksi: '.k-gap' };
function aimCamera() {
  if (!hangar || screen === 'gacha' || screen === 'tempur') return;
  if (document.body.classList.contains('clean')) return hangar.setView('clean', null);
  const zone = VIEW_ZONE[screen] && $(VIEW_ZONE[screen]);
  hangar.setView(screen, zone && zone.offsetParent ? focusOf(zone) : null);
}
// screens drawn on a solid backdrop (no hangar behind them)
const SOLID = new Set(['infinite', 'diskusi', 'profil']);
function go(name, arg) {
  if (name === 'gacha' && !state.draft) return requestBuild();
  if (bt && name !== 'tempur') endBattleScreen();
  closeSheet();
  hangar?.pause(name === 'tempur' || SOLID.has(name));
  screen = name;
  document.body.dataset.screen = name;
  syncMusic();
  $$('.screen').forEach((s) => s.classList.toggle('active', s.dataset.screen === name));
  $$('.dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === name || (name === 'card' && b.dataset.go === 'koleksi')));
  dockCenter($('.dock button.on'), true);
  if (name !== 'arsip') $('#a-video').pause();
  if (name === 'hangar') renderHangar();
  if (name === 'gacha') openGacha();
  if (name === 'card') renderCard(arg ?? cardId);
  if (name === 'koleksi') renderSquad();
  if (name === 'misi') { renderMisi(); showHomeUnit(); if (!state.seen.misi) { state.seen.misi = true; save(); } }
  if (name === 'toko') { renderShop(); showHomeUnit(); }
  if (name === 'infinite') renderInfScreen();
  if (name === 'diskusi') renderForum();
  if (name === 'profil') renderProfil();
  if (name === 'menu') renderMenu();
  if (name === 'arsip') showHomeUnit();
  updateCoach();
  requestAnimationFrame(aimCamera);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (!b) return;
  sfx.click();
  go(b.dataset.go);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-card]');
  if (!b) return;
  sfx.click();
  go('card', b.dataset.card);
});
window.addEventListener('resize', () => {
  if (screen === 'gacha') { if (phase === 'ready' && !wheel.spinning) fitWheel(); aimGacha(); }
  else aimCamera();
});

// ---------------------------------------------------------------- camera drag / pinch / wheel
{
  const pts = new Map();
  let pinch = 0;
  document.addEventListener('pointerdown', (e) => {
    if (!hangar || !(e.target.closest('.orbit-zone') || e.target === $('#scene'))) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  document.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) hangar.orbit(e.clientX - p.x, e.clientY - p.y);
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) hangar.zoom(pinch / d);
      pinch = d;
    }
  });
  const end = (e) => { pts.delete(e.pointerId); pinch = 0; };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  document.addEventListener('wheel', (e) => {
    if (!hangar || !(e.target.closest('.orbit-zone') || e.target === $('#scene'))) return;
    e.preventDefault();
    hangar.zoom(e.deltaY > 0 ? 1.08 : 0.93);
  }, { passive: false });
}

// ---------------------------------------------------------------- shared bits
// Top bar: energy (with refill timer), diamonds, coins. Ticks every second.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function tickDaily() {
  const t = today();
  if (t > state.daily.day) state.daily = { day: t, wins: 0, refills: 0 }; // a clock moved back never resets
}
// chapters with every mission cleared -> bigger energy cap and faster regen
function chDone() { const chs = [...new Set(MISSIONS.map((m) => m.ch))]; return chs.filter((c) => MISSIONS.every((m) => m.ch !== c || state.stars[m.id] > 0)).length; }
function eMax() { return energyMaxOf(chDone(), state.energyBuy || 0); }
function eMs() { return energyMsOf(chDone()); }
function tickEnergy() {
  const now = Date.now();
  if (state.energyAt > now) state.energyAt = now; // clock moved back: no free energy
  if (state.energy >= eMax()) { state.energyAt = now; return; }
  const n = Math.floor((now - state.energyAt) / eMs());
  if (n > 0) {
    state.energy = Math.min(eMax(), state.energy + n);
    state.energyAt = state.energy >= eMax() ? now : state.energyAt + n * eMs();
  }
}
function spendEnergy(n) {
  tickEnergy();
  if (state.energy < n) return false;
  if (state.energy >= eMax()) state.energyAt = Date.now();
  state.energy -= n;
  return true;
}
const mmss = (ms) => `${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}`;
const nextEnergyIn = () => Math.max(0, eMs() - (Date.now() - state.energyAt));
const txt = (t) => document.createTextNode(String(t));
function renderTop() {
  tickEnergy();
  const e = $('#t-energy');
  const timer = document.createElement('small');
  timer.textContent = state.energy < eMax() ? mmss(nextEnergyIn()) : 'PENUH';
  e.replaceChildren(boltIcon(), txt(`${state.energy}/${eMax()}`), timer);
  $('#t-diamond').replaceChildren(gemIcon(), txt(state.diamond));
  $('#t-coin').replaceChildren(coinIcon(), txt(state.coin));
}
setInterval(() => { const e0 = state.energy; renderTop(); if (state.energy !== e0) save(); }, 1000);
$('#t-energy').addEventListener('click', () => { sfx.click(); energySheet(); });
$('#t-diamond').addEventListener('click', () => { sfx.click(); diamondSheet(); });
$('#t-coin').addEventListener('click', () => { sfx.click(); if (screen !== 'tempur') go('toko'); });

function energySheet() {
  tickEnergy();
  tickDaily();
  const left = REFILL.perDay - state.daily.refills;
  const can = left > 0 && state.diamond >= REFILL.diamond && state.energy < eMax();
  const body = openSheet('ENERGI', `<p>Tiap misi makan energi. Energi pulih <b>+1 tiap ${mmss(eMs())}</b> sampai ${eMax()}. ${state.energy < eMax() ? `Berikutnya dalam <b>${mmss(nextEnergyIn())}</b>.` : 'Sekarang penuh.'}</p>
    <div class="loot"><div><span>${IC.bolt} ENERGI SEKARANG</span><b>${state.energy}/${eMax()}</b></div><div><span>ISI ULANG +${REFILL.energy}</span><b>${IC.gem} ${REFILL.diamond}</b></div><div><span>JATAH ISI ULANG HARI INI</span><b>${left}/${REFILL.perDay}</b></div></div>
    <div class="loot"><div><span>BONUS PROGRES BAB (${chDone()} BAB TAMAT)</span><b>+${20 * chDone()} MAX · ${mmss(eMs())}/ENERGI</b></div><div><span>MAX ENERGI DIBELI</span><b>+${(state.energyBuy || 0) * ENERGY_BUY.step}</b></div></div>
    <div class="actions"><button class="btn" data-buymax ${eMax() < ENERGY_CAP && state.coin >= ENERGY_BUY.cost(state.energyBuy || 0) ? '' : 'disabled'}>${eMax() >= ENERGY_CAP ? `MAX ENERGI SUDAH ${ENERGY_CAP}` : `TAMBAH MAX +${ENERGY_BUY.step} · ${IC.coin} ${ENERGY_BUY.cost(state.energyBuy || 0)} KOIN`}</button></div>
    <div class="actions"><button class="btn btn-big" data-refill ${can ? '' : 'disabled'}>${state.energy >= eMax() ? 'ENERGI MASIH PENUH' : left <= 0 ? 'JATAH HARI INI HABIS' : `ISI ULANG · ${REFILL.diamond} DIAMOND`}</button></div>`);
  body.querySelector('[data-buymax]').onclick = () => {
    const cost = ENERGY_BUY.cost(state.energyBuy || 0);
    if (eMax() >= ENERGY_CAP || state.coin < cost) return;
    state.coin -= cost;
    state.energyBuy = (state.energyBuy || 0) + 1;
    state.energy += ENERGY_BUY.step;
    save(); sfx.coin(); renderTop();
    toast(`MAX ENERGI +${ENERGY_BUY.step} · SEKARANG ${eMax()}`);
    energySheet();
  };
  body.querySelector('[data-refill]').onclick = () => {
    tickDaily();
    if (state.daily.refills >= REFILL.perDay || state.diamond < REFILL.diamond || state.energy >= eMax()) return;
    state.diamond -= REFILL.diamond;
    state.energy += REFILL.energy;
    state.daily.refills++;
    save();
    sfx.coin();
    closeSheet();
    renderTop();
    toast(`+${REFILL.energy} ENERGI`);
  };
}
function diamondSheet() {
  tickDaily();
  openSheet('DIAMOND', `<p>Diamond itu langka. Dipakai buat <b>Peti Aksesoris Elit</b>, <b>Rekrut Pilot</b> dan isi ulang energi. Cara dapatnya:</p>
    <div class="loot">
      <div><span>MENANG MISI PERTAMA KALI</span><b>${IC.gem} 10-30</b></div>
      <div><span>KUMPULKAN BINTANG TIAP BAB (5/10/15)</span><b>${IC.gem} ${STAR_GOALS.map((g) => g.diamond).join('/')}</b></div>
      <div><span>${DAILY_WIN_COUNT} KEMENANGAN PERTAMA TIAP HARI</span><b>${IC.gem} ${DAILY_WIN_DIAMOND} · ${Math.max(0, DAILY_WIN_COUNT - state.daily.wins)} LAGI</b></div>
    </div>`);
}
function expBar(u) {
  const need = expToNext(u.lv);
  const w = u.lv >= lvCap(u.rank) ? 100 : Math.min(100, (u.exp / need) * 100);
  return `<div class="exp"><i style="width:${w}%"></i></div>`;
}
const expText = (u) => (u.lv >= MAX_LV ? 'LV MAKS' : u.lv >= lvCap(u.rank) ? 'LV MAKS RANK · RANK UP!' : `EXP ${u.exp}/${expToNext(u.lv)}`);
// Give EXP to a unit; the level stops at the rank's cap (EXP keeps filling up to one level's worth).
function addExp(u, gain) {
  const lv0 = u.lv;
  const cap = lvCap(u.rank);
  if (u.lv >= cap) { u.exp = Math.min(expToNext(u.lv), u.exp + gain); return 0; }
  u.exp += gain;
  while (u.lv < cap && u.exp >= expToNext(u.lv)) { u.exp -= expToNext(u.lv); u.lv++; }
  if (u.lv >= cap) u.exp = Math.min(u.exp, expToNext(u.lv));
  return u.lv - lv0;
}

// ---------------------------------------------------------------- hangar home (showcase)
function renderHangar() {
  const p = $('#home-panel');
  const d = state.draft;
  const list = state.units; // showcase cycles the whole garage
  const u = padUnit();
  if (!u) {
    if (d) {
      p.innerHTML = `<div class="sc-info" style="display:block"><small class="sc-tag">RAKITAN BELUM SELESAI</small><div data-t style="margin:6px 0"></div>
        <div class="progress"><i style="width:${(d.ack / WHEELS.length) * 100}%"></i></div><small>RODA ${d.ack}/${WHEELS.length} SUDAH DIPUTAR</small></div>
        <button class="btn btn-big" data-go="gacha">LANJUTKAN RAKITAN</button>`;
      px(p.querySelector('[data-t]'), d.name, { scale: 3, maxWidth: 380 });
    } else {
      p.innerHTML = `<p class="sc-note">Bay 02 masih kosong. Putar <b>${WHEELS.length} roda</b> buat merakit mesin pertamamu.</p>
        <button class="btn btn-big" data-go="gacha">RAKIT MECHA PERTAMA</button>`;
    }
  } else {
    const s = sumU(u);
    const many = list.length > 1;
    p.innerHTML = `<div class="sc-bar">
        <button class="sc-arrow" data-sc="-1" ${many ? '' : 'disabled'} aria-label="Mesin sebelumnya">&lt;</button>
        <button class="sc-info" data-card="${u.id}">
          <small class="sc-tag">SHOWCASE · ${slotOf(u.id) >= 0 ? `SLOT ${slotOf(u.id) + 1}` : 'GARASI'}</small>
          <div class="sc-g"><div data-g></div><b>POWER ${s.power}</b></div>
          <div data-t></div>
          <small>LV ${u.lv} · ${s.cls}</small>
          ${expBar(u)}
        </button>
        <button class="sc-arrow" data-sc="1" ${many ? '' : 'disabled'} aria-label="Mesin berikutnya">&gt;</button>
      </div>
      ${d ? `<button class="btn btn-ghost btn-big" data-go="gacha">LANJUTKAN RAKITAN · ${d.ack}/${WHEELS.length}</button>` : ''}`;
    px(p.querySelector('[data-t]'), s.name, { scale: 2, maxWidth: $('#app').clientWidth - 170 });
    px(p.querySelector('[data-g]'), s.grade, { scale: 4, color: GRADE_COLOR[s.grade] });
  }
  showHomeUnit();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sc]');
  if (!b) return;
  sfx.click();
  const list = state.units; // showcase cycles the whole garage
  const i = list.indexOf(padUnit());
  state.showcase = list[(i + Number(b.dataset.sc) + list.length) % list.length].id;
  save();
  renderHangar();
});

// ---------------------------------------------------------------- clean screen + screenshot
function setClean(on) {
  document.body.classList.toggle('clean', on);
  $('#clean-bar').hidden = !on;
  if (on) toast('LAYAR BERSIH · TEKAN MATA UNTUK KEMBALI');
  aimCamera();
}
$('#h-clean').addEventListener('click', () => { sfx.click(); setClean(true); });
$('#cl-exit').addEventListener('click', () => { sfx.click(); setClean(false); });

async function screenshot() {
  if (!hangar) return;
  const src = hangar.snapshot();
  const k = Math.max(1, Math.round(1080 / src.width)); // nearest-neighbour upscale to ~1080px wide
  const out = document.createElement('canvas');
  out.width = src.width * k;
  out.height = src.height * k;
  const g = out.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, out.width, out.height);
  const u = padUnit();
  const s = 3 * Math.max(1, Math.round(out.width / 540));
  drawText(g, 'BENGKEL MESIN TEMPUR', s * 3, s * 3, s, '#e2ad2b', '#000');
  if (u) {
    const sm = sumU(u);
    const band = s * 26;
    const grd = g.createLinearGradient(0, out.height - band * 1.6, 0, out.height);
    grd.addColorStop(0, '#0b101600');
    grd.addColorStop(1, '#0b1016ee');
    g.fillStyle = grd;
    g.fillRect(0, out.height - band * 1.6, out.width, band * 1.6);
    let ns = s * 2;
    while (ns > s && measure(sm.name) * ns > out.width - s * 40) ns -= 1;
    drawText(g, sm.name, s * 3, out.height - s * 22, ns, '#ffffff', '#000');
    drawText(g, `LV ${u.lv} · ${sm.cls}`, s * 3, out.height - s * 8, s, '#45e3ff', '#000');
    const gs = s * 3;
    drawText(g, sm.grade, out.width - s * 3 - measure(sm.grade) * gs, out.height - s * 26, gs, GRADE_COLOR[sm.grade], '#000');
    const pw = `POWER ${sm.power}`;
    drawText(g, pw, out.width - s * 3 - measure(pw) * s, out.height - s * 8, s, '#ffd36b', '#000');
  }
  sfx.shot();
  const flash = document.createElement('div');
  flash.className = 'shot-flash';
  document.body.append(flash);
  setTimeout(() => flash.remove(), 500);
  const blob = await new Promise((r) => out.toBlob(r, 'image/png'));
  const file = new File([blob], `${(u ? u.name : 'hangar').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Mecha gw di Bengkel Mesin Tempur' }); return; } catch { /* cancelled: fall back to download */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('SCREENSHOT TERSIMPAN');
}
$('#h-shot').addEventListener('click', screenshot);

// ---------------------------------------------------------------- AURA LAB (preview every element x level)
const lab = { own: null, el: 'fire', rk: 0 };
function renderLab() {
  const cur = hangar.auraLab({ el: lab.el, level: levelOfRank(lab.rk) });
  if (!cur) return;
  $('#al-el').textContent = ELEMENT_NAME[lab.el];
  $('#al-lv').textContent = RANK_NAME[lab.rk];
  $('#al-own').textContent = `PUNYA LU: ${ELEMENT_NAME[lab.own.el]} · ${RANK_NAME[lab.own.level - 4]}`;
}
function openLab() {
  if (!hangar) return;
  const own = hangar.auraLab(null);
  if (!own) return toast('MESIN DI PAD BELUM PUNYA AURA');
  sfx.click();
  lab.own = own; lab.el = own.el; lab.rk = own.level - 4;
  document.body.classList.add('clean', 'lab');
  $('#aura-lab').hidden = false;
  aimCamera();
  renderLab();
}
function closeLab() {
  document.body.classList.remove('clean', 'lab');
  $('#aura-lab').hidden = true;
  hangar?.auraLab(null);
  aimCamera();
}
$('#h-aura').addEventListener('click', openLab);
$('#aura-lab').addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-al]');
  if (!b) return;
  sfx.click();
  const k = b.dataset.al;
  if (k === 'exit') return closeLab();
  if (k === 'burst') return hangar.auraFlare(1.5);
  if (k === 'own') { lab.el = lab.own.el; lab.rk = lab.own.level - 4; }
  if (k === 'el-' || k === 'el+') { const i = ELEMENTS.indexOf(lab.el); lab.el = ELEMENTS[(i + (k === 'el+' ? 1 : ELEMENTS.length - 1)) % ELEMENTS.length]; }
  if (k === 'lv-') lab.rk = Math.max(0, lab.rk - 1);
  if (k === 'lv+') lab.rk = Math.min(4, lab.rk + 1);
  renderLab();
});
$('#cl-shot').addEventListener('click', screenshot);

// ---------------------------------------------------------------- stats panel
function renderStats(box, stats, delta) {
  const MAX = 60;
  box.replaceChildren(...STAT_KEYS.map((k) => {
    const v = Math.max(0, stats[k]);
    const dv = delta ? delta[k] : 0;
    const row = document.createElement('div');
    row.className = 'st';
    row.style.setProperty('--c', STAT_COLOR[k]);
    row.innerHTML = `<div class="st-top"><span class="st-l">${STAT_LABEL[k]}</span><b class="st-v">${v}</b>${dv ? `<em class="${dv > 0 ? 'up' : 'down'}">${dv > 0 ? '+' : ''}${dv}</em>` : ''}</div>
      <i class="st-bar"><u style="width:${Math.min(100, ((v - Math.max(0, dv)) / MAX) * 100)}%"></u>${dv > 0 ? `<s style="width:${Math.min(100, (dv / MAX) * 100)}%"></s>` : ''}</i>`;
    row.prepend(statIcon(k));
    return row;
  }));
}

// ---------------------------------------------------------------- sheet (popup)
let sheetClose = null;
let sheetLocked = false;
function openSheet(title, html, onClose = null) {
  $('#sheet-title').textContent = title;
  $('#sheet-body').innerHTML = html;
  $('#sheet').hidden = false;
  sheetClose = onClose;
  sheetLocked = false;
  return $('#sheet-body');
}
function closeSheet() {
  if ($('#sheet').hidden) return;
  $('#sheet').hidden = true;
  const f = sheetClose;
  sheetClose = null;
  f?.();
}
// a sheet opened on top of a battle result (leaderboard, chat, name) replaces it: once the battle is over, closing must still leave the battle screen
function userCloseSheet() {
  closeSheet();
  if ($('#sheet').hidden && screen === 'tempur' && bt?.done) go(bt.inf ? 'infinite' : 'misi');
}
$('#sheet-x').addEventListener('click', () => { if (!sheetLocked) { sfx.click(); userCloseSheet(); } });
$('#sheet').addEventListener('click', (e) => { if (e.target === $('#sheet') && !sheetLocked) userCloseSheet(); });

// ---------------------------------------------------------------- building: name step
const randomName = () => `${NAME_A[Math.floor(Math.random() * NAME_A.length)]} ${NAME_B[Math.floor(Math.random() * NAME_B.length)]}`;

function nameSheet({ title, intro, value, ok }, onOk) {
  const body = openSheet(title, `<p>${intro}</p>
    <input class="name-in" maxlength="30" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="NAMA MESIN">
    <div class="name-meta"><span data-n></span><button class="u-act ghost" data-rand>ACAK NAMA</button></div>
    <div class="name-prev" data-prev></div>
    <div class="actions"><button class="btn btn-big" data-ok>${ok}</button></div>`);
  const input = body.querySelector('input');
  const okBtn = body.querySelector('[data-ok]');
  const update = () => {
    const v = cleanName(input.value);
    if (v !== input.value) input.value = v;
    body.querySelector('[data-n]').textContent = `${v.length}/30 KARAKTER`;
    const t = v.trim();
    okBtn.disabled = !t;
    px(body.querySelector('[data-prev]'), t || '...', { scale: 3, color: '#45e3ff', maxWidth: $('#sheet-body').clientWidth - 10 });
  };
  input.value = cleanName(value);
  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') okBtn.click(); });
  body.querySelector('[data-rand]').onclick = () => { sfx.click(); input.value = randomName(); update(); };
  okBtn.onclick = () => {
    const name = cleanName(input.value).trim();
    if (!name) return;
    sfx.click();
    closeSheet();
    onOk(name);
  };
  update();
  setTimeout(() => input.focus(), 60);
}

// Rakit (dock): continue the draft, else build into the first empty unlocked slot.
function requestBuild() {
  if (!state.seen.coach) { state.seen.coach = true; save(); updateCoach(); }
  if (state.units.length >= UNIT_MAX) return fullSheet();
  const free = state.slots.findIndex((id, i) => i < state.unlocked && !id);
  nameSheet({
    title: free >= 0 ? `RAKIT MESIN · SLOT ${free + 1}` : `RAKIT MESIN · GARASI ${state.units.length + 1}/${UNIT_MAX}`,
    intro: 'Kasih nama mesin tempurmu (maks 30 karakter). Habis ini putar roda part satu per satu.',
    value: '',
    ok: 'MULAI RAKIT',
  }, (name) => startDraft(name, free, null));
}

function startDraft(name, slot, reroll) {
  state.draft = { picks: [], ack: 0, no: Math.max(0, ...state.units.map((u) => u.no)) + 1, name, slot, reroll };
  save();
  go('gacha');
}

// Garage full (15 machines): never just refuse, offer a reroll of any machine.
function fullSheet() {
  const body = openSheet('GARASI PENUH', `<p>Garasi udah isi <b>${UNIT_MAX}/${UNIT_MAX}</b> mesin. Reroll salah satu buat ngerakit ulang:</p>
    <div class="full-opts">
      ${state.units.map((u) => `<button class="btn ghost" data-full-reroll="${u.id}">REROLL ${u.name}<small>${REROLL_COST} KOIN · LV ${u.lv}${state.slots.includes(u.id) ? ' · DI SKUAD' : ''}</small></button>`).join('')}
    </div>`);
  body.querySelectorAll('[data-full-reroll]').forEach((b) => b.addEventListener('click', () => { closeSheet(); askReroll(unitById(b.dataset.fullReroll)); }));
}

function askReroll(u) {
  if (state.draft) return toast('SELESAIKAN RAKITAN YANG SEDANG JALAN DULU');
  if (state.coin < REROLL_COST) return toast(`KOIN KURANG · BUTUH ${REROLL_COST}`);
  nameSheet({
    title: `REROLL · ${REROLL_COST} KOIN`,
    intro: `<b style="color:#ff8a8a">${u.name}</b> (LV ${u.lv}) akan dibongkar dan dirakit ulang dari nol: part yang terpasang, pilot, level dan EXP hilang. Part di gudang aman. Mesin lama tetap dipakai sampai rakitan baru selesai.`,
    value: u.name,
    ok: `BAYAR ${REROLL_COST} & REROLL`,
  }, (name) => {
    state.coin -= REROLL_COST;
    startDraft(name, slotOf(u.id), u.id);
  });
}

// ---------------------------------------------------------------- gacha
let currentWheel = -1;
let phase = 'ready'; // ready | spinning | landed | reveal
const wheel = createWheel($('#wheel'), { onTick: (i, moving) => { showStrip(i); if (moving) sfx.tick(); } });
const gScreen = $('[data-screen="gacha"]');

// Give the wheel whatever height the zone has left (zone is flex: 1).
function fitWheel() {
  wheel.resize(160);
  const avail = $('#g-wheelzone').clientHeight - $('#g-strip').offsetHeight - 16;
  wheel.resize(Math.max(160, Math.min(380, $('#app').clientWidth - 44, avail)));
}

function showStrip(i) {
  const items = curItems;
  if (!items.length || !items[i]) return;
  const n = items.length;
  const it = items[i];
  $('#g-prev').textContent = items[(i - 1 + n) % n].short;
  $('#g-next').textContent = items[(i + 1) % n].short;
  $('#g-cur').textContent = it.short;
  const chip = $('#g-tier');
  chip.textContent = TIER[it.tier].label;
  chip.style.setProperty('--tier-bg', chipCol(it));
  chip.style.setProperty('--tier-ink', '#0b1016');
}

function head(prefix, s, kicker) {
  $(`#${prefix}-kicker`).textContent = kicker;
  px($(`#${prefix}-name`), s.name, { scale: 3, maxWidth: $('#app').clientWidth - 120 });
  $(`#${prefix}-class`).textContent = s.cls;
  px($(`#${prefix}-grade`), s.grade, { scale: 5, color: GRADE_COLOR[s.grade] });
  $(`#${prefix}-pwr`).textContent = `POWER ${s.power}`;
}
const draftKicker = (d) => `${d.reroll ? 'REROLL' : `RAKITAN #${pad(d.no, 3)}`} · ${d.slot >= 0 ? `SLOT ${d.slot + 1}` : 'GARASI'}`;

function rollHead(stage) {
  const w = WHEELS[stage];
  $('#g-stage').innerHTML = `SPIN <b>${pad(stage + 1)}/${WHEELS.length}</b> · SEKARANG MEMUTAR`;
  px($('#g-part'), w.title, { scale: 4, color: '#45e3ff', maxWidth: $('#app').clientWidth - 28 });
}

const draftPicks = (n) => state.draft.picks.slice(0, n);
// The class is the first spin; LEGS and BODY are drawn from that class's pool.
const draftClass = (d = state.draft) => ITEM[d?.picks[WHEEL_INDEX.kelas]]?.key || 'MECHA';
let curItems = [];
const itemsFor = (stage) => poolOf(WHEELS[stage], draftClass());
const chipCol = (it) => (it.ink && !TIER[it.tier].budget ? it.ink : TC(it.tier));

function aimGacha() {
  requestAnimationFrame(() => {
    if (phase === 'reveal') hangar?.setView('reveal', focusOf($('#g-mech')));
    else hangar?.setView('gacha', null);
  });
}

function setSpinBtn(label, disabled = false) {
  const b = $('#g-spin');
  b.querySelector('.lbl').textContent = label;
  b.disabled = disabled;
}
function renderSkip() {
  $('#g-skip').innerHTML = `» SKIP<small>${state.fast ? 'NYALA' : 'MATI'}</small>`;
  $('#g-skip').classList.toggle('on', state.fast);
}

function openGacha() {
  const d = state.draft;
  if (d.ack >= WHEELS.length) return finishUnit();
  renderSkip();
  if (d.picks.length > d.ack) enterReveal(false);
  else enterReady();
}

function enterReady() {
  const d = state.draft;
  const stage = d.ack;
  const w = WHEELS[stage];
  phase = 'ready';
  gScreen.classList.remove('revealing');
  $('#g-reveal').hidden = true;
  const s = summarize(draftPicks(stage), d.name);
  head('g', s, draftKicker(d));
  rollHead(stage);
  renderStats($('#g-stats'), s.stats, null);
  currentWheel = stage;
  curItems = itemsFor(stage);
  wheel.resize(160);
  wheel.setItems(curItems, 0);
  fitWheel();
  wheel.setHub(`${pad(stage + 1)}/${WHEELS.length}`);
  renderPips(stage, stage);
  setSpinBtn('PUTAR RODA');
  showUnitOnPad(s);
  aimGacha();
}

function renderPips(done, now) {
  const d = state.draft;
  $('#g-pips').replaceChildren(...WHEELS.map((w, i) => {
    const el = document.createElement('i');
    if (i < done) { el.className = 'done'; el.style.setProperty('--pip', chipCol(ITEM[d.picks[i]])); }
    else if (i === now) el.className = 'now';
    return el;
  }));
}

function enterReveal(fresh) {
  const d = state.draft;
  const stage = d.ack;
  const w = WHEELS[stage];
  const it = ITEM[d.picks[stage]];
  const t = { ...TIER[it.tier], color: chipCol(it) };
  phase = 'reveal';
  gScreen.classList.add('revealing');
  const before = summarize(draftPicks(stage), d.name);
  const s = summarize(draftPicks(stage + 1), d.name);
  head('g', s, draftKicker(d));
  rollHead(stage);
  const delta = Object.fromEntries(STAT_KEYS.map((k) => [k, s.stats[k] - before.stats[k]]));
  renderStats($('#g-stats'), s.stats, delta);
  renderPips(stage + 1, stage + 1);

  const card = $('#g-reveal');
  card.hidden = false;
  card.style.setProperty('--c', t.color);
  card.innerHTML = `<div class="rv-top"><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span><small>${w.title} TERPASANG · PELUANG ${pct(chance(it))}</small></div>
    <div class="rv-name"></div><div class="rv-full">${it.name}</div>
    ${revealExtra(it, s) || `<div class="rv-delta">${STAT_KEYS.filter((k) => delta[k]).map((k) => `<span style="--c:${STAT_COLOR[k]}" class="${delta[k] < 0 ? 'neg' : ''}">${delta[k] > 0 ? '+' : ''}${delta[k]} ${STAT_LABEL[k]}</span>`).join('') || '<span>STAT TIDAK BERUBAH</span>'}</div>`}`;
  px(card.querySelector('.rv-name'), it.short, { scale: 3, color: t.color, maxWidth: $('#app').clientWidth - 60 });
  if (fresh) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }

  hangar?.setCenter(s.by, { reveal: fresh ? w.key : null });
  hangar?.setBanner(s.by.blok?.color);
  aimGacha();

  // No timer: the player admires the part as long as they like, then taps LANJUT.
  const last = stage + 1 >= WHEELS.length;
  setSpinBtn(last ? 'SELESAIKAN MESIN' : `LANJUT » ${WHEELS[stage + 1].title}`);
  if (fresh) sfx.install();
}

// Class / role reveals explain what was drawn; arms show their weapon family.
function revealExtra(it, s) {
  if (it.slot === 'kelas') return `<div class="rv-info"><span>${CLASSES[it.key].desc}</span><small>LEGS dan BODY berikutnya diundi dari pool ${it.key}.</small></div>`;
  if (it.slot === 'role') { const R = ROLES[it.key]; return `<div class="rv-info" style="--c:${R.col}"><span><em>AKTIF · ${R.active}</em> ${R.act} Jeda ${R.cd} dtk.</span><span><em>PASIF · ${R.passive}</em> ${R.pas}</span></div>`; }
  if (it.slot === 'rangka' && s.passive) return `<div class="rv-info"><span><em>${s.cls}</em></span><span><em>TRAIT · ${s.passive.name}</em> ${s.passive.text}</span></div>`;
  return '';
}

function advance() {
  const d = state.draft;
  if (!d || phase !== 'reveal') return;
  sfx.click();
  d.ack++;
  save();
  if (d.ack >= WHEELS.length) return finishUnit();
  enterReady();
}

$('#g-skip').addEventListener('click', () => {
  state.fast = !state.fast;
  save();
  sfx.click();
  renderSkip();
  if (state.fast && phase === 'spinning') wheel.skip();
});

$('#g-list').addEventListener('click', () => {
  const w = WHEELS[currentWheel];
  if (!w) return;
  sfx.click();
  const pool = w.pools ? ` · POOL ${draftClass()}` : '';
  openSheet(`ISI RODA · ${w.title}${pool}`, `<ul class="odds-list">${curItems.map((it) => {
    const t = TIER[it.tier], col = chipCol(it);
    return `<li style="--c:${col}"><span class="tier-chip" style="--tier-bg:${col};--tier-ink:#0b1016">${t.label}</span><span>${it.name}</span><em>${pct(chance(it))}</em></li>`;
  }).join('')}</ul>`);
});

$('#g-spin').addEventListener('click', async () => {
  const d = state.draft;
  if (!d) return;
  if (phase === 'spinning') { wheel.skip(); return; }
  if (phase === 'reveal') return advance();
  if (phase !== 'ready') return;
  const stage = d.ack;
  const w = WHEELS[stage];
  // Decide first and save, so leaving mid-spin can't reroll. The pool is filtered before the draw.
  const items = itemsFor(stage);
  const idx = rollWheel(items);
  d.picks.push(items[idx].id);
  save();
  phase = 'spinning';
  setSpinBtn('LEWATI »');
  await wheel.spinTo(idx, state.fast ? 450 : 4600);
  if (screen !== 'gacha' || state.draft !== d || d.ack !== stage) return;
  phase = 'landed';
  setSpinBtn('...', true);
  const it = items[idx];
  const t = { ...TIER[it.tier], color: chipCol(it) };
  sfx.land(t.rank);
  const wrap = $('.wheel-wrap');
  wrap.classList.remove('flash'); void wrap.offsetWidth; wrap.classList.add('flash');
  const r = wrap.getBoundingClientRect();
  fx.rarity(t.rank, t.color, `${t.label}!`, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, `${w.title} · ${it.name.toUpperCase()}`);
  await sleep(state.fast ? 250 : 450 + t.rank * 280);
  if (screen !== 'gacha' || state.draft !== d || d.ack !== stage) return;
  enterReveal(true);
});

function finishUnit() {
  const d = state.draft;
  const unit = { id: 'u' + Date.now().toString(36), no: d.no, name: d.name, picks: d.picks.slice(0, WHEELS.length), lv: 1, exp: 0, rank: 0, sp: {}, accLv: {}, at: Date.now() };
  const old = unitById(d.reroll);
  if (old) {
    // a reroll keeps the old machine's place (squad slot or garage)
    const si = state.slots.indexOf(old.id);
    state.units = state.units.filter((u) => u !== old);
    if (si >= 0) state.slots[si] = unit.id;
  } else {
    // the slot picked at the start may have been filled meanwhile: take any free one, else the garage
    const si = d.slot >= 0 && !state.slots[d.slot] ? d.slot : state.slots.findIndex((id, k) => k < state.unlocked && !id);
    if (si >= 0) state.slots[si] = unit.id;
  }
  state.units.push(unit);
  const slotNo = state.slots.indexOf(unit.id);
  if (!unitById(state.showcase)) state.showcase = unit.id;
  state.draft = null;
  save();
  sfx.done();
  phase = 'ready';
  go('card', unit.id);
  const s = sumU(unit);
  toast(slotNo >= 0 ? `${s.name} MASUK SKUAD · SLOT ${slotNo + 1}` : `${s.name} MASUK GARASI`);
  if (state.units.length === 1 && !old) {
    setTimeout(() => dialog([
      `Mantap, Komandan! <b>${s.name}</b> lulus uji dengan <b>Grade ${s.grade}</b>.`,
      `Class <b>${s.cls}</b> punya trait <b>${s.passive.name}</b>: ${s.passive.text}`,
      `Role-nya <b>${s.role}</b>: skill aktif <b>${ROLES[s.role].active}</b>, pasif <b>${ROLES[s.role].passive}</b>. Pilotnya <b>${s.by.pilot.name}</b> juga punya pasif: ${pilotPassive(s.by.pilot).text}`,
      'Sekarang buka <b>MISI</b>. Tiap misi makan <b>ENERGI</b>. Menang = <b>KOIN</b>, <b>EXP</b>, kadang <b>DIAMOND</b> dan part baru.',
      'Di <b>TOKO</b> ada peti <b>aksesoris</b> (3 slot per mesin, nambah stat dan keliatan di model) dan rekrut pilot. Part baru cuma dari <b>misi</b>. Semuanya masuk <b>GUDANG</b> (menu SKUAD).',
    ], updateCoach), 900);
  }
}

// ---------------------------------------------------------------- card (unit detail)
function renderCard(id) {
  const unit = unitById(id) || padUnit();
  if (!unit) return go('hangar');
  cardId = unit.id;
  const s = sumU(unit);
  head('c', s, `${slotOf(unit.id) >= 0 ? `SLOT ${slotOf(unit.id) + 1}` : 'GARASI'} · RAKITAN #${pad(unit.no, 3)}`);
  showUnitOnPad(s);
  px($('#c-pwr2'), String(s.power), { scale: 5, color: '#ffd36b' });
  $('#c-lv').innerHTML = `LV ${unit.lv}<span>${expText(unit)}</span>${expBar(unit)}`;
  $('#c-paint').innerHTML = `<i style="background:${s.paint}"></i>${s.by.blok.short} · ${s.by.cat.name.toUpperCase()}`;
  drawRadar($('#c-radar'), s.stats);
  const cs = combatStats(unit);
  $('#c-lv').insertAdjacentHTML('beforeend', `<div class="hp-atk">HP <b>${cs.hpMax}</b> · ATK <b>${Math.round(cs.atk)}</b></div>`);
  const R = ROLES[cs.role];
  const dom = { land: 'DARAT', sea: 'AIR (KAPAL)', air: 'UDARA', hover: 'MELAYANG' }[cs.domain];
  $('#c-passive').innerHTML = `<small>CLASS · ${s.cls} · DOMAIN ${dom}</small><b>${s.passive.name}</b><span>${s.passive.text}</span>
    ${cs.shield ? `<span class="c-shield">SHIELD: tangkis 70% damage dari depan, kapasitas ${Math.round(cs.hpMax * cs.shield.k)} (${Math.round(cs.shield.k * 100)}% HP).</span>` : ''}
    <div class="c-role" style="--c:${R.col}"><small>ROLE (UNDIAN)</small><b>${cs.role}</b><span><em>AKTIF · ${R.active}</em> ${R.act} Jeda ${R.cd} dtk.</span><span><em>PASIF · ${R.passive}</em> ${R.pas}</span></div>`;
  const pil = s.by.pilot;
  const pp = pilotPassive(pil);
  const pc = $('#c-pilot');
  pc.innerHTML = `<div><small>PILOT · ${TIER[pil.tier].label}</small><b>${pil.name}</b><span>${pp.name}: ${pp.text}</span></div><button class="u-act ghost" data-swap="pilot">GANTI</button>`;
  pc.prepend(pilotFace(pil));
  renderGrow(unit, s);
  $('#c-acc').innerHTML = `<small class="sec">AKSESORIS · ${s.accs.length}/3 · TAP UNTUK PASANG / GANTI <button class="u-act mini" data-bestacc="${unit.id}">EQUIP TERBAIK</button></small><div class="acc-row">${ACC_SLOTS.map((sl) => {
    const it = s.by[sl.key];
    const al = unit.accLv?.[sl.key] || 1;
    return it ? `<button class="acc-slot on" data-swap="${sl.key}" style="--c:${TC(it.tier)}"><small>${sl.title}${al > 1 ? ` · LV ${al}` : ''}</small><b>${it.short}</b><span>${accText(it, al)}</span></button>`
      : `<button class="acc-slot" data-swap="${sl.key}"><small>${sl.title}</small><b>+ PASANG</b><span>Kosong</span></button>`;
  }).join('')}</div>`;
  const all = [cs.basic, ...cs.skills];
  $('#c-skills-sum').textContent = `SERANGAN & SKILL (${all.length}) · ${all.map((k) => k.name).join(' / ')}`;
  $('#c-skills').innerHTML = all.map((sk) => `<li style="--bar:${TC(sk.tier)}"><b>${sk.name}</b><small>${SLOT_TITLE[sk.slot]} · ${sk.part}${sk.fam ? ` · ${FAM[sk.fam]}` : ''} · ${sk.desc}${sk.range ? ` · jangkauan ${sk.range}` : ''} · ${sk.basic ? 'SERANGAN DASAR' : `ENERGI ${skillCost(sk)}`}</small></li>`).join('');
  $('#c-parts-sum').textContent = `PART TERPASANG (${s.items.length}) · TAP UNTUK GANTI`;
  $('#c-parts').replaceChildren(...s.items.map((it, i) => {
    const li = document.createElement('li');
    li.style.setProperty('--bar', TC(it.tier));
    const swap = SWAP_SLOTS.includes(it.slot);
    if (swap) { li.dataset.swap = it.slot; li.classList.add('swap'); }
    li.innerHTML = `<small>${WHEELS[i].title}${swap ? ' · GANTI' : ''}</small><b>${it.short}</b>`;
    li.title = `${it.name} · ${TIER[it.tier].label}`;
    return li;
  }));
  const isShow = padUnit()?.id === unit.id;
  const busy = state.draft?.reroll === unit.id;
  $('#c-actions').innerHTML = `<button class="btn ${isShow ? 'on' : 'btn-ghost'}" data-show="${unit.id}">${isShow ? 'DI SHOWCASE' : 'PAJANG'}<small>HANGAR</small></button>
    <button class="btn" data-reroll="${unit.id}" ${busy ? 'disabled' : ''}>${busy ? 'SEDANG REROLL' : 'REROLL'}<small>${REROLL_COST} KOIN</small></button>`;
}
document.addEventListener('click', (e) => {
  const sh = e.target.closest('[data-show]');
  const rr = e.target.closest('[data-reroll]');
  if (!sh && !rr) return;
  sfx.click();
  if (sh) {
    state.showcase = sh.dataset.show;
    save();
    toast('MESIN DIPAJANG DI HANGAR');
    if (screen === 'card') renderCard(cardId); else renderSquad();
  }
  if (rr) askReroll(unitById(rr.dataset.reroll));
});

// ---- rank, level cap and stat points (v0.9) ----
const STAT_PLAN = { TANKER: ['baja', 'baja', 'lincah'], BRAWLER: ['baja', 'tembak', 'tembak'], ASSASSIN: ['tembak', 'lincah', 'tembak'],
  ARTILLERY: ['tembak', 'tembak', 'energi'], MARKSMAN: ['tembak', 'tembak', 'lincah'], SUPPORT: ['energi', 'baja', 'energi'],
  DISRUPTOR: ['energi', 'lincah', 'tembak'], COMMANDER: ['energi', 'tembak', 'baja'] };
const SP_RESET = 300;
function renderGrow(u, s) {
  const R = RANKS[u.rank], next = RANKS[u.rank + 1];
  const atCap = u.lv >= lvCap(u.rank);
  const free = spTotal(u) - spUsed(u);
  const can = next && atCap && state.coin >= next.coin && state.diamond >= next.diamond;
  $('#c-grow').innerHTML = `<div class="rank-line" style="--c:${s.aura?.col || '#8b9aa7'}">
      <div class="rank-badge r${u.rank}"><small>RANK ${u.rank + 1}/${RANKS.length}</small><b>${R.name}</b></div>
      <div class="rank-txt"><span>LV ${u.lv}/${R.cap}${u.rank ? ` · HP & ATK +${Math.round(u.rank * RANK_BONUS * 100)}%` : ''}</span>
        <small>${next ? (atCap ? `Siap naik ke ${next.name}: batas LV ${next.cap}, aura makin kece.` : `Capai LV ${R.cap} buat RANK UP ke ${next.name}.`) : 'RANK TERTINGGI.'}</small></div>
      ${next ? `<button class="u-act ${can ? 'glow' : ''}" data-rankup="${u.id}" ${can ? '' : 'disabled'}>RANK UP<small>${IC.coin}${next.coin}${next.diamond ? ` ${IC.gem}${next.diamond}` : ''}</small></button>` : ''}
    </div>
    <div class="sp-box"><div class="sp-head"><small>STAT POINT</small><b class="${free ? 'has' : ''}">${free} SISA</b><span>+${3} per level, +5 per rank</span></div>
      <div class="sp-rows">${STAT_KEYS.map((k) => `<div class="sp-row" style="--c:${STAT_COLOR[k]}"><span>${STAT_LABEL[k]}</span><b>${s.stats[k]}</b><em>${u.sp?.[k] ? `+${u.sp[k]}` : ''}</em>
        <button data-sp="${u.id}:${k}:1" ${free ? '' : 'disabled'}>+1</button><button data-sp="${u.id}:${k}:5" ${free >= 5 ? '' : 'disabled'}>+5</button></div>`).join('')}</div>
      <div class="sp-acts"><button class="u-act" data-spauto="${u.id}" ${free ? '' : 'disabled'}>AUTO (${s.role || 'ROLE'})</button><button class="u-act ghost" data-spreset="${u.id}" ${spUsed(u) ? '' : 'disabled'}>RESET<small>${IC.coin}${SP_RESET}</small></button></div></div>`;
}
document.addEventListener('click', (e) => {
  const sp = e.target.closest('[data-sp]'), au = e.target.closest('[data-spauto]'), rs = e.target.closest('[data-spreset]'), ru = e.target.closest('[data-rankup]'), ba = e.target.closest('[data-bestacc]');
  if (!sp && !au && !rs && !ru && !ba) return;
  const u = unitById((sp?.dataset.sp || au?.dataset.spauto || rs?.dataset.spreset || ru?.dataset.rankup || ba?.dataset.bestacc).split(':')[0]);
  if (!u) return;
  const free = spTotal(u) - spUsed(u);
  if (sp) {
    const [, k, n] = sp.dataset.sp.split(':');
    const add = Math.min(free, Number(n));
    if (add <= 0) return;
    u.sp = { ...u.sp, [k]: (u.sp?.[k] || 0) + add };
    sfx.click();
  } else if (au) {
    if (free <= 0) return;
    const plan = STAT_PLAN[sumU(u).role] || ['tembak', 'baja', 'lincah'];
    u.sp = { ...u.sp };
    for (let i = 0; i < free; i++) { const k = plan[i % plan.length]; u.sp[k] = (u.sp[k] || 0) + 1; }
    sfx.install();
    toast(`${free} STAT POINT DIBAGI OTOMATIS`);
  } else if (rs) {
    if (!spUsed(u)) return;
    if (state.coin < SP_RESET) return toast(`KOIN KURANG · BUTUH ${SP_RESET}`);
    state.coin -= SP_RESET;
    u.sp = {};
    sfx.coin();
    toast('STAT POINT DIRESET');
  } else if (ru) {
    const next = RANKS[u.rank + 1];
    if (!next || u.lv < lvCap(u.rank)) return;
    if (state.coin < next.coin || state.diamond < next.diamond) return toast('BAHAN RANK UP KURANG');
    state.coin -= next.coin;
    state.diamond -= next.diamond;
    u.rank++;
    addExp(u, 0);
    sfx.done();
    fx.rarity(Math.min(7, 2 + u.rank), CLASSES[sumU(u).kelas]?.col || '#45e3ff', `RANK ${next.name}!`, null, `BATAS LV ${next.cap} · +5 STAT POINT · AURA BARU`);
  } else if (ba) {
    const n = equipBestAcc(u);
    sfx.install();
    toast(n ? `${n} AKSESORIS DIGANTI YANG TERBAIK` : 'AKSESORIS UDAH YANG TERBAIK');
  }
  save();
  renderTop();
  if (screen === 'card') renderCard(u.id);
});

// ---- accessories: levels, best equip, auto merge / sell (v0.9) ----
const accLvOf = (x) => x.lv || 1;
// Best accessory per slot for one unit from the gudang (by POWER). Returns how many slots changed.
function equipBestAcc(u) {
  let changed = 0;
  for (const sl of ACC_SLOTS) {
    const cand = state.inv.filter((x) => ITEM[x.id].slot === sl.key);
    if (!cand.length) continue;
    const pw = (id, lv) => summarize(u.picks, u.name, u.lv, { ...(u.acc || {}), [sl.key]: id }, { ...u, accLv: { ...(u.accLv || {}), [sl.key]: lv } }).power;
    const curP = u.acc?.[sl.key] ? pw(u.acc[sl.key], u.accLv?.[sl.key] || 1) : -1;
    const best = cand.reduce((a, x) => (pw(x.id, accLvOf(x)) > pw(a.id, accLvOf(a)) ? x : a));
    if (pw(best.id, accLvOf(best)) <= curP) continue;
    equipAcc(u, best);
    changed++;
  }
  return changed;
}
// Put a gudang accessory on a unit; the old one (with its level) goes back to the gudang.
function equipAcc(u, entry) {
  const slot = ITEM[entry.id].slot;
  u.acc = { ...(u.acc || {}) };
  u.accLv = { ...(u.accLv || {}) };
  const old = u.acc[slot], oldLv = u.accLv[slot] || 1;
  u.acc[slot] = entry.id;
  u.accLv[slot] = accLvOf(entry);
  if (old) { entry.id = old; entry.lv = oldLv; } else state.inv = state.inv.filter((x) => x !== entry);
}
// 2 equal copies (same accessory, same level) -> 1 copy one level higher. Repeats until nothing merges.
function autoMerge() {
  let n = 0, again = true;
  while (again) {
    again = false;
    const seen = {};
    for (const x of state.inv) {
      if (!ITEM[x.id].acc || accLvOf(x) >= ACC_MAX_LV) continue;
      const k = `${x.id}@${accLvOf(x)}`;
      if (seen[k]) { seen[k].lv = accLvOf(x) + 1; state.inv = state.inv.filter((y) => y !== x); n++; again = true; break; }
      seen[k] = x;
    }
  }
  return n;
}
// Sell gudang accessories up to a rarity (level 1 only: levelled ones are kept).
function autoSell(maxTier) {
  const lim = TIER[maxTier].rank;
  const out = state.inv.filter((x) => ITEM[x.id].acc && accLvOf(x) === 1 && TIER[ITEM[x.id].tier].rank <= lim);
  const coin = out.reduce((a, x) => a + SCRAP[ITEM[x.id].tier], 0);
  state.inv = state.inv.filter((x) => !out.includes(x));
  state.coin += coin;
  return [out.length, coin];
}
function renderInvTools() {
  const show = invFilter === 'all' || invFilter === 'aks' || ACC_KEYS.includes(invFilter);
  const box = $('#inv-tools');
  box.hidden = !show;
  if (!show) return;
  box.innerHTML = `<button class="u-act" data-invtool="merge">GABUNG OTOMATIS<small>2 SAMA = LV +1</small></button>
    <button class="u-act ghost" data-invtool="sell">JUAL RONGSOK+BIASA<small>AKSESORIS LV 1</small></button>
    <button class="u-act" data-invtool="best">EQUIP TERBAIK<small>SEMUA SKUAD</small></button>
    <label class="inv-auto"><input type="checkbox" data-invtool="auto" ${state.autoAcc ? 'checked' : ''}> OTOMATIS GABUNG + JUAL RONGSOK TIAP BUKA PETI</label>`;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-invtool]');
  if (!t) return;
  const k = t.dataset.invtool;
  if (k === 'auto') { state.autoAcc = t.checked; save(); return; }
  if (k === 'merge') { const n = autoMerge(); toast(n ? `${n}x DIGABUNG` : 'GA ADA YANG BISA DIGABUNG'); }
  if (k === 'sell') {
    if (!t.classList.contains('confirm')) { t.classList.add('confirm'); t.innerHTML = 'YAKIN? TAP LAGI<small>RONGSOK & BIASA LV 1</small>'; return; }
    const [n, c] = autoSell('BIASA'); toast(n ? `${n} AKSESORIS DIJUAL · +${c} KOIN` : 'GA ADA YANG DIJUAL');
  }
  if (k === 'best') { const n = squadUnits().slice().sort((a, z) => sumU(z).power - sumU(a).power).reduce((a, u) => a + equipBestAcc(u), 0); toast(n ? `${n} AKSESORIS DIPASANG` : 'SKUAD UDAH PAKAI YANG TERBAIK'); }
  sfx.install();
  save();
  renderTop();
  renderSquad();
});

// Hologram radar: pixel diamond with glow, per-stat icons, labels and values.
function drawRadar(box, stats) {
  const RMAX = 50;
  const N = 64, c = N / 2, r = 22;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  cv.className = 'radar-cv';
  const g = cv.getContext('2d');
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const keys = ['tembak', 'baja', 'energi', 'lincah'];
  const line = (x0, y0, x1, y1, col) => {
    g.fillStyle = col;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1);
  };
  for (const [k, col] of [[1, '#2e8fb0'], [2 / 3, '#1d5f78'], [1 / 3, '#1d5f78']]) {
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = dirs[i], [bx, by] = dirs[(i + 1) % 4];
      line(c + ax * r * k, c + ay * r * k, c + bx * r * k, c + by * r * k, col);
    }
  }
  for (const [dx, dy] of dirs) line(c, c, c + dx * r, c + dy * r, '#1d5f78');
  const pts = keys.map((k, i) => {
    const v = Math.max(2, Math.min(RMAX, stats[k])) / RMAX;
    return [c + dirs[i][0] * r * v, c + dirs[i][1] * r * v];
  });
  g.fillStyle = '#45e3ff66';
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
  pts.forEach(([x, y], i) => { const [x2, y2] = pts[(i + 1) % 4]; line(x, y, x2, y2, '#bff6ff'); });
  pts.forEach(([x, y], i) => { g.fillStyle = STAT_COLOR[keys[i]]; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); });

  const POS = { tembak: 'left:50%;top:0;transform:translateX(-50%)', baja: 'right:0;top:50%;transform:translateY(-50%)', energi: 'left:50%;bottom:0;transform:translateX(-50%)', lincah: 'left:0;top:50%;transform:translateY(-50%)' };
  box.replaceChildren(cv, ...STAT_KEYS.map((k) => {
    const el = document.createElement('div');
    el.className = 'rl';
    el.style.cssText = `${POS[k]};--c:${STAT_COLOR[k]}`;
    el.innerHTML = `<b>${Math.max(0, stats[k])}</b><small>${STAT_LABEL[k]}</small>`;
    el.prepend(statIcon(k));
    return el;
  }));
}

// ---------------------------------------------------------------- skuad (5 slots) + gudang
function squadPower() { return squadUnits().reduce((a, u) => a + sumU(u).power, 0); }
let kTab = 'skuad';
let invFilter = 'all';

// one machine card (squad slot or garage); label = slot number or 'G'
function unitCardHtml(u, label, show, building, actions) {
  const s = sumU(u);
  return `<button class="sq-main" data-card="${u.id}">
      <div class="sq-art"><img class="sq-img" alt="" src="${portrait(s.by)}"><div class="sq-grade" data-g></div><span class="sq-lv">LV ${u.lv}</span><span class="sq-slot">${label}</span></div>
      <div class="sq-name" data-t></div>
      <small class="sq-cls">${s.cls}</small>
      <div class="sq-tags">${s.role ? roleChip(s.role) : ''}<span class="acc-pips">${ACC_SLOTS.map((sl) => `<i class="${s.by[sl.key] ? 'on' : ''}" style="--c:${s.by[sl.key] ? TC(s.by[sl.key].tier) : '#2b3a48'}" title="${sl.title}"></i>`).join('')}</span></div>
      <div class="sq-foot"><b>POWER ${s.power}</b>${building ? '<em>REROLL</em>' : ''}</div>${expBar(u)}
    </button>
    <div class="sq-acts">${show?.id === u.id ? '<span class="sq-show on">★ DIPAJANG</span>' : `<button class="sq-show" data-show="${u.id}">PAJANG</button>`}${actions}</div>`;
}
function paintCard(li, u) {
  const s = sumU(u);
  li.style.setProperty('--c', (CLASSES[s.kelas] || CLASSES.MECHA).col);
  px(li.querySelector('[data-g]'), s.grade, { scale: 3, color: GRADE_COLOR[s.grade] });
  px(li.querySelector('[data-t]'), s.name, { scale: 2, maxWidth: Math.floor(($('#app').clientWidth - 48) / 2) - 16 });
}
function renderSquad() {
  const units = squadUnits(), bench = benchUnits();
  $('#k-sub').innerHTML = `POWER SKUAD <b>${squadPower()}</b> · SKUAD ${units.length}/${state.unlocked} · GARASI <b>${state.units.length}/${UNIT_MAX}</b> · GUDANG <b>${state.inv.length}/${INV_MAX}</b>`;
  $$('#k-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === kTab));
  $('#k-tabs [data-tab="gudang"]').textContent = `GUDANG ${state.inv.length}`;
  const inv = kTab === 'gudang';
  $('.k-squad').hidden = inv;
  $('#k-inv').hidden = !inv;
  if (inv) renderInv();
  const roles = units.map((u) => sumU(u).role).filter(Boolean);
  $('#k-syn').innerHTML = roles.length ? `<small class="sec">SINERGI ROLE SKUAD</small><div class="k-syn">${synergyHtml(roles)}</div>` : '';
  const d = state.draft;
  const show = padUnit();
  const canBuild = state.units.length < UNIT_MAX;
  $('#k-list').replaceChildren(...state.slots.map((id, i) => {
    const li = document.createElement('li');
    const u = unitById(id);
    const building = d && d.slot === i;
    if (u) {
      li.className = 'sq-card';
      li.innerHTML = unitCardHtml(u, i + 1, show, d?.reroll === u.id, units.length > 1 ? `<button class="sq-show" data-sq-out="${u.id}">KE GARASI</button>` : '');
      paintCard(li, u);
    } else if (i < state.unlocked) {
      li.className = 'sq-card empty';
      li.innerHTML = `<div class="sq-art"><span class="sq-plus">+</span><span class="sq-slot">${i + 1}</span></div>
        <b>${building ? 'SEDANG DIRAKIT' : 'SLOT KOSONG'}</b><small>${building ? `${d.name} · RODA ${d.ack}/${WHEELS.length}` : bench.length ? 'Ambil mesin dari garasi atau rakit baru.' : 'Rakit mesin baru di sini, gratis.'}</small>
        ${bench.length && !building ? `<button class="u-act" data-sq-pick="${i}">DARI GARASI</button>` : ''}
        ${building || canBuild ? `<button class="u-act" data-go="gacha" ${d && !building ? 'disabled' : ''}>${building ? 'LANJUT RAKIT' : 'RAKIT'}</button>` : ''}`;
    } else {
      const req = SLOT_UNLOCK[i];
      const next = i === state.unlocked;
      const n = clearedCount();
      const ready2 = next && n >= req.need;
      li.className = 'sq-card locked';
      li.innerHTML = `<div class="sq-art"><span class="sq-plus">&#9632;</span><span class="sq-slot">${i + 1}</span></div>
        <b>TERKUNCI</b><small>${n >= req.need ? 'Syarat misi terpenuhi' : `Selesaikan ${req.need} misi (${n}/${req.need})`}</small>
        ${next ? `<button class="u-act" data-unlock="${i}" ${ready2 && state.coin >= req.cost ? '' : 'disabled'}>BUKA<small>${req.cost} KOIN</small></button>` : `<small>${req.cost} KOIN</small>`}`;
    }
    return li;
  }));
  // garage: machines not in the squad
  const gBuilding = d && !(d.slot >= 0) && !d.reroll;
  $('#k-garage').innerHTML = `<small class="sec">GARASI · ${state.units.length}/${UNIT_MAX} MESIN · ${bench.length} CADANGAN</small><ul class="sq-grid" data-glist></ul>`;
  const gl = $('#k-garage [data-glist]');
  for (const u of bench) {
    const li = document.createElement('li');
    li.className = 'sq-card bench';
    li.innerHTML = unitCardHtml(u, 'G', show, d?.reroll === u.id, `<button class="sq-show in" data-sq-in="${u.id}">MASUK SKUAD</button>`);
    paintCard(li, u);
    gl.append(li);
  }
  if (gBuilding || canBuild) {
    const li = document.createElement('li');
    li.className = 'sq-card empty';
    li.innerHTML = `<div class="sq-art"><span class="sq-plus">+</span><span class="sq-slot">G</span></div>
      <b>${gBuilding ? 'SEDANG DIRAKIT' : 'MESIN BARU'}</b><small>${gBuilding ? `${d.name} · RODA ${d.ack}/${WHEELS.length}` : `Garasi masih muat ${UNIT_MAX - state.units.length} mesin.`}</small>
      <button class="u-act" data-go="gacha" ${d && !gBuilding ? 'disabled' : ''}>${gBuilding ? 'LANJUT RAKIT' : 'RAKIT'}</button>`;
    gl.append(li);
  }
  showHomeUnit();
}
// squad <-> garage moves
function putInSlot(uid, i) {
  const k = state.slots.indexOf(uid);
  if (k >= 0) state.slots[k] = null;
  state.slots[i] = uid;
  save(); sfx.install(); renderSquad();
}
function pickSheet(title, list, onPick) {
  const body = openSheet(title, `<div class="full-opts">${list.map((u) => { const s = sumU(u); return `<button class="btn ghost" data-pick="${u.id}">${u.name}<small>${s.role || ''} · ${s.cls} · POWER ${s.power}</small></button>`; }).join('')}</div>`);
  body.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); onPick(b.dataset.pick); }));
}
document.addEventListener('click', (e) => {
  const out = e.target.closest('[data-sq-out]');
  if (out) {
    if (squadUnits().length <= 1) return toast('SKUAD MINIMAL 1 MESIN');
    if (bt) return toast('LAGI DI MISI');
    state.slots[state.slots.indexOf(out.dataset.sqOut)] = null;
    save(); sfx.click(); renderSquad(); return;
  }
  const pick = e.target.closest('[data-sq-pick]');
  if (pick) { sfx.click(); const i = Number(pick.dataset.sqPick); pickSheet(`SLOT ${i + 1} · PILIH DARI GARASI`, benchUnits(), (id) => putInSlot(id, i)); return; }
  const inn = e.target.closest('[data-sq-in]');
  if (inn) {
    sfx.click();
    const id = inn.dataset.sqIn;
    const free = state.slots.findIndex((x, k) => k < state.unlocked && !x);
    if (free >= 0) return putInSlot(id, free);
    // squad full: swap with a chosen squad machine
    pickSheet(`TUKER ${unitById(id).name} DENGAN...`, squadUnits(), (out2) => putInSlot(id, state.slots.indexOf(out2)));
  }
});
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t) { sfx.click(); kTab = t.dataset.tab; renderSquad(); requestAnimationFrame(aimCamera); return; }
  const b = e.target.closest('[data-unlock]');
  if (!b) return;
  const i = Number(b.dataset.unlock);
  const req = SLOT_UNLOCK[i];
  if (i !== state.unlocked || clearedCount() < req.need || state.coin < req.cost) return;
  state.coin -= req.cost;
  state.unlocked++;
  save();
  sfx.coin();
  renderTop();
  toast(`SLOT ${i + 1} TERBUKA! RAKIT MESIN BARU DI SINI`);
  renderSquad();
});

// Pilot portrait: the mechanic's face template recoloured per pilot.
function pilotFace(item) {
  const L = pilotLook(item);
  const c = bitmap(FACE, { y: L.helm, d: '#22272c', c: L.visor, s: L.skin, m: ['#6b4a2f', '#8a3a3a', '#3a2a2a'][L.mouth], o: L.helm });
  c.classList.add('face');
  return c;
}

const FILTERS = [['all', 'SEMUA'], ['aks', 'AKSESORIS'], ...SWAP_SLOTS.map((k) => [k, SLOT_TITLE[k]])];
const inFilter = (it, f) => f === 'all' || (f === 'aks' ? !!it.acc : it.slot === f);
const byRank = (a, b) => TIER[ITEM[b.id].tier].rank - TIER[ITEM[a.id].tier].rank || ITEM[a.id].slot.localeCompare(ITEM[b.id].slot);
function itemTile(entry) {
  const it = ITEM[entry.id];
  const t = TIER[it.tier];
  const li = document.createElement('li');
  li.className = 'tile';
  li.dataset.item = entry.uid;
  li.style.setProperty('--c', t.color);
  li.innerHTML = `<small>${SLOT_TITLE[it.slot]}${entry.lv > 1 ? ` · LV ${entry.lv}` : ''}</small><b>${it.short}</b><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span>`;
  if (it.slot === 'pilot') li.prepend(pilotFace(it));
  return li;
}
function renderInv() {
  renderInvTools();
  $('#inv-chips').innerHTML = FILTERS.map(([k, l]) => `<button data-filter="${k}" class="${invFilter === k ? 'on' : ''}">${l}</button>`).join('');
  const list = state.inv.filter((x) => inFilter(ITEM[x.id], invFilter)).sort(byRank);
  const g = $('#inv-grid');
  if (!list.length) {
    g.innerHTML = `<li class="empty">${state.inv.length ? 'Tidak ada part di kategori ini.' : 'Gudang masih kosong. Menangkan misi buat dapat part, atau buka peti aksesoris di TOKO.'}<br><button class="btn" data-go="toko">KE TOKO</button></li>`;
    return;
  }
  g.replaceChildren(...list.map(itemTile));
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-filter]');
  if (f) { sfx.click(); invFilter = f.dataset.filter; renderInv(); return; }
  const it = e.target.closest('[data-item]');
  if (it && !it.closest('.drop-grid')) { sfx.click(); itemSheet(it.dataset.item); }
});

// What an item does: stats, skill (weapons), class passive (legs) or pilot passive.
function itemInfo(item, alv = 1) {
  const st = STAT_KEYS.filter((k) => item.stats[k]).map((k) => `<span style="--c:${STAT_COLOR[k]}">+${item.stats[k]} ${STAT_LABEL[k]}</span>`).join('');
  let extra = '';
  if (item.acc) extra = `<div class="passive acc"><small>AKSESORIS · ${ACC_SLOTS.find((x) => x.key === item.slot).hint}</small><b>${item.name}${alv > 1 ? ` · LV ${alv}` : ''}</b><span>${accText(item, alv)}. Keliatan di model 3D mesin.${alv < ACC_MAX_LV ? ' Gabung 2 yang sama (level sama) = naik level.' : ' LEVEL MAKS.'}</span></div>`;
  if (item.slot === 'kiri' || item.slot === 'kanan') { const W = ARMS[item.kind] || ARMS.junk; extra = `<div class="passive"><small>${FAM[W.fam]} · JANGKAUAN ${W.range}</small><b>${W.name} / ${W.skn}</b><span>${W.desc}. Jadi serangan dasar kalau dipasang di lengan utama, versi skill (energi) di lengan lain.</span></div>`; }
  else if (SKILL_SLOTS.includes(item.slot)) { const sk = skillOf(item); extra = `<div class="passive"><small>SKILL</small><b>${sk.name}</b><span>${sk.desc} · butuh ${skillCost(sk)} energi</span></div>`; }
  if (item.slot === 'rangka' || item.slot === 'lambung') { const p = passiveOf({ kelas: { key: item.cls }, rangka: item.slot === 'rangka' ? item : null }); extra = `<div class="passive"><small>KHUSUS CLASS ${item.cls}${item.sub ? ` · ${item.sub}` : ''}</small><b>${p.name}</b><span>${item.slot === 'rangka' ? p.text : 'Hull untuk class ini saja.'}</span></div>`; }
  if (item.slot === 'pilot') { const p = pilotPassive(item); extra = `<div class="passive"><small>PASIF PILOT</small><b>${p.name}</b><span>${p.text}</span></div>`; }
  const op = TIER[item.tier]?.op ? Math.round(TIER[item.tier].op * (item.acc ? 50 : 100)) : 0;
  const opTag = op ? `<span class="op-tag" style="--c:${TC(item.tier)}">${TIER[item.tier].label}: HP & SERANGAN +${op}%</span>` : '';
  return `<div class="rv-delta">${st}${opTag}</div>${extra}`;
}
const swapPicks = (u, item) => { const wi = WHEELS.findIndex((w) => w.key === item.slot); const p = u.picks.slice(); p[wi] = item.id; return p; };
function equipRows(entry) {
  const item = ITEM[entry.id];
  return squadUnits().map((u) => {
    const before = sumU(u);
    if (item.acc) {
      const cur = ACC[u.acc?.[item.slot]];
      const dp = summarize(u.picks, u.name, u.lv, { ...(u.acc || {}), [item.slot]: item.id }, { ...u, accLv: { ...(u.accLv || {}), [item.slot]: entry.lv || 1 } }).power - before.power;
      return `<li style="--c:${cur ? TC(cur.tier) : '#3a4550'}"><div class="meta"><b>${u.name}</b><small>SEKARANG: ${cur ? `${cur.short} (${TIER[cur.tier].label})` : 'KOSONG'}</small></div>
        <em class="${dp >= 0 ? 'up' : 'down'}">${dp >= 0 ? '+' : ''}${dp}</em><button class="u-act" data-equip="${entry.uid}:${u.id}">PASANG</button></li>`;
    }
    if (item.cls && item.cls !== before.kelas) return `<li class="empty">${u.name}: cuma untuk class ${item.cls} (mesin ini ${before.kelas}).</li>`;
    const after = summarize(swapPicks(u, item), u.name, u.lv, u.acc, u);
    const cur = before.by[item.slot];
    const dp = after.power - before.power;
    return `<li style="--c:${TC(cur.tier)}"><div class="meta"><b>${u.name}</b><small>SEKARANG: ${cur.short} (${TIER[cur.tier].label})</small></div>
      <em class="${dp >= 0 ? 'up' : 'down'}">${dp >= 0 ? '+' : ''}${dp}</em><button class="u-act" data-equip="${entry.uid}:${u.id}">PASANG</button></li>`;
  }).join('');
}
function itemSheet(uid) {
  const entry = state.inv.find((x) => x.uid === uid);
  if (!entry) return;
  const item = ITEM[entry.id];
  const t = TIER[item.tier];
  const twin = item.acc && (entry.lv || 1) < ACC_MAX_LV && state.inv.find((x) => x !== entry && x.id === entry.id && (x.lv || 1) === (entry.lv || 1));
  const body = openSheet(`${SLOT_TITLE[item.slot]} · ${t.label}${item.acc ? ` · LV ${entry.lv || 1}` : ''}`, `<div class="item-head" style="--c:${t.color}"><div><div data-n></div><small>${item.name}</small></div></div>
    ${itemInfo(item, entry.lv)}
    ${twin ? `<div class="actions"><button class="btn" data-merge="${uid}">GABUNG DENGAN KEMBARANNYA<small>JADI LV ${(entry.lv || 1) + 1}</small></button></div>` : ''}
    <small class="sec">PASANG KE MESIN · POWER</small>
    <ul class="equip-list">${equipRows(entry) || '<li class="empty">Belum ada mesin di skuad.</li>'}</ul>
    <div class="actions"><button class="btn btn-ghost" data-scrap="${uid}">JUAL · +${SCRAP[item.tier] * (entry.lv || 1)} KOIN</button></div>`);
  body.querySelector('[data-merge]')?.addEventListener('click', () => {
    const tw = state.inv.find((x) => x !== entry && x.id === entry.id && (x.lv || 1) === (entry.lv || 1));
    if (!tw) return;
    entry.lv = (entry.lv || 1) + 1;
    state.inv = state.inv.filter((x) => x !== tw);
    save();
    sfx.install();
    toast(`${item.short} NAIK KE LV ${entry.lv}`);
    renderSquad();
    itemSheet(uid);
  });
  px(body.querySelector('[data-n]'), item.short, { scale: 3, color: t.color, maxWidth: $('#sheet-body').clientWidth - 70 });
  if (item.slot === 'pilot') body.querySelector('.item-head').prepend(pilotFace(item));
}
// Card: tap a part to swap it with one from the gudang.
function swapSheet(slot) {
  const u = unitById(cardId);
  if (!u) return;
  if (ACC_KEYS.includes(slot)) return accSheet(u, slot);
  const cur = sumU(u).by[slot];
  const kls = sumU(u).kelas;
  const list = state.inv.filter((x) => ITEM[x.id].slot === slot && (!ITEM[x.id].cls || ITEM[x.id].cls === kls)).sort(byRank);
  const body = openSheet(`GANTI ${SLOT_TITLE[slot]} · ${u.name}`, `<div class="item-head" style="--c:${TC(cur.tier)}"><div><small>TERPASANG · ${TIER[cur.tier].label}</small><div data-n></div><small>${cur.name}</small></div></div>
    ${itemInfo(cur)}
    <small class="sec">DARI GUDANG (${list.length}) · POWER</small>
    <ul class="equip-list">${list.map((x) => {
      const it = ITEM[x.id];
      const dp = summarize(swapPicks(u, it), u.name, u.lv, u.acc, u).power - sumU(u).power;
      return `<li style="--c:${TC(it.tier)}"><div class="meta"><b>${it.short}</b><small>${TIER[it.tier].label} · ${slot === 'pilot' ? pilotPassive(it).text : SKILL_SLOTS.includes(slot) ? skillOf(it).name : it.name}</small></div>
        <em class="${dp >= 0 ? 'up' : 'down'}">${dp >= 0 ? '+' : ''}${dp}</em><button class="u-act" data-equip="${x.uid}:${u.id}">PASANG</button></li>`;
    }).join('') || `<li class="empty">Belum ada ${SLOT_TITLE[slot]} di gudang.<br><button class="btn" data-go="toko">BUKA PETI DI TOKO</button></li>`}</ul>`);
  px(body.querySelector('[data-n]'), cur.short, { scale: 3, color: TC(cur.tier), maxWidth: $('#sheet-body').clientWidth - 70 });
  if (slot === 'pilot') body.querySelector('.item-head').prepend(pilotFace(cur));
}
// Accessory slot on the card: what is on it, take it off, or put one from the gudang on.
function accSheet(u, slot) {
  const SL = ACC_SLOTS.find((x) => x.key === slot);
  const cur = ACC[u.acc?.[slot]];
  const curLv = u.accLv?.[slot] || 1;
  const list = state.inv.filter((x) => ITEM[x.id].slot === slot).sort(byRank);
  const base = sumU(u).power;
  const body = openSheet(`${SL.title} · ${u.name}`, `${cur ? `<div class="item-head" style="--c:${TC(cur.tier)}"><div><small>TERPASANG · ${TIER[cur.tier].label} · LV ${curLv}/${ACC_MAX_LV}</small><div data-n></div><small>${cur.name}</small></div></div>
    ${itemInfo(cur, curLv)}<div class="actions"><button class="btn btn-ghost" data-unequip="${slot}">LEPAS KE GUDANG</button></div>` : `<p class="note">Slot ${SL.title} masih kosong. ${SL.hint}</p>`}
    <small class="sec">DARI GUDANG (${list.length}) · POWER</small>
    <ul class="equip-list">${list.map((x) => {
      const it = ITEM[x.id];
      const dp = summarize(u.picks, u.name, u.lv, { ...(u.acc || {}), [slot]: it.id }, { ...u, accLv: { ...(u.accLv || {}), [slot]: x.lv || 1 } }).power - base;
      return `<li style="--c:${TC(it.tier)}"><div class="meta"><b>${it.short}${x.lv > 1 ? ` LV ${x.lv}` : ''}</b><small>${TIER[it.tier].label} · ${accText(it, x.lv)}</small></div>
        <em class="${dp >= 0 ? 'up' : 'down'}">${dp >= 0 ? '+' : ''}${dp}</em><button class="u-act" data-equip="${x.uid}:${u.id}">PASANG</button></li>`;
    }).join('') || `<li class="empty">Belum ada ${SL.title} di gudang.<br><button class="btn" data-go="toko">BELI DI TOKO</button></li>`}</ul>`);
  if (cur) px(body.querySelector('[data-n]'), cur.short, { scale: 3, color: TC(cur.tier), maxWidth: $('#sheet-body').clientWidth - 70 });
}
document.addEventListener('click', (e) => {
  const un = e.target.closest('[data-unequip]');
  if (!un) return;
  const u = unitById(cardId);
  const slot = un.dataset.unequip;
  if (!u?.acc?.[slot]) return;
  if (state.inv.length >= INV_MAX) return toast(`GUDANG PENUH (${state.inv.length}/${INV_MAX})`);
  state.inv.push({ uid: newUid(), id: u.acc[slot], lv: u.accLv?.[slot] || 1 });
  u.acc = { ...u.acc, [slot]: null };
  u.accLv = { ...(u.accLv || {}), [slot]: 1 };
  save();
  sfx.click();
  closeSheet();
  toast('AKSESORIS DILEPAS KE GUDANG');
  renderCard(u.id);
});
document.addEventListener('click', (e) => {
  const sw = e.target.closest('[data-swap]');
  if (sw) { sfx.click(); swapSheet(sw.dataset.swap); return; }
  const eq = e.target.closest('[data-equip]');
  if (eq) {
    const [uid, unitId] = eq.dataset.equip.split(':');
    const entry = state.inv.find((x) => x.uid === uid);
    const u = unitById(unitId);
    if (!entry || !u) return;
    const item = ITEM[entry.id];
    if (item.acc) {
      equipAcc(u, entry);
      save();
      sfx.install();
      closeSheet();
      toast(`${item.short} TERPASANG DI ${u.name}`);
      if (screen === 'card') renderCard(u.id); else if (screen === 'koleksi') renderSquad();
      return;
    }
    if (item.cls && item.cls !== sumU(u).kelas) return toast(`PART INI KHUSUS CLASS ${item.cls}`);
    const wi = WHEELS.findIndex((w) => w.key === item.slot);
    const old = u.picks[wi];
    u.picks[wi] = entry.id;
    entry.id = old; // the old part goes back to the gudang in the same spot
    save();
    sfx.install();
    closeSheet();
    toast(`${item.short} TERPASANG DI ${u.name}`);
    if (screen === 'card') renderCard(u.id); else if (screen === 'koleksi') renderSquad();
    return;
  }
  const sc = e.target.closest('[data-scrap]');
  if (sc) {
    const entry = state.inv.find((x) => x.uid === sc.dataset.scrap);
    if (!entry) return;
    const item = ITEM[entry.id];
    if (TIER[item.tier].rank >= TIER.EPIK.rank && !sc.classList.contains('confirm')) {
      sc.classList.add('confirm');
      sc.textContent = `YAKIN JUAL ${TIER[item.tier].label}? TAP LAGI`;
      return;
    }
    const val = SCRAP[item.tier] * (entry.lv || 1);
    state.inv = state.inv.filter((x) => x !== entry);
    state.coin += val;
    save();
    sfx.coin();
    closeSheet();
    renderTop();
    toast(`${item.short} DIJUAL · +${val} KOIN`);
    if (screen === 'koleksi') renderSquad();
  }
});

// ---------------------------------------------------------------- misi (chapters)
const clearedCount = () => MISSIONS.filter((m) => state.stars[m.id] > 0).length;
const missionOpen = (m) => m.i === 0 || state.stars[MISSIONS[m.i - 1].id] > 0;
const chapterOpen = (ch) => missionOpen(missionsOf(ch)[0]);
const chStars = (ch) => missionsOf(ch).reduce((a, m) => a + (state.stars[m.id] || 0), 0);
const squadLooks = () => squadUnits().map((u) => lookOf(sumU(u).by));
const starStr = (n) => [1, 2, 3].map((k) => `<i class="${k <= n ? 'on' : ''}">★</i>`).join('');
// Mission power: each unit's POWER, boosted by its class passive when it fits the mission type.
function missionPower(m) {
  return Math.round(squadUnits().reduce((a, u) => {
    const s = sumU(u);
    const p = s.passive;
    const bonus = p && p.what === 'power' && (!p.type || p.type === m.type) ? p.pct / 100 : 0;
    return a + s.power * (1 + bonus);
  }, 0));
}
// v1.3: enemies never fall too far behind the squad. If the squad outgrew a mission, the enemy
// is raised to at least squad power / ENEMY_FLOOR, so a rerun stays SEIMBANG instead of MUDAH.
const ENEMY_FLOOR = 1.45;
const enemyFor = (m) => Math.max(m.enemy, Math.round(missionPower(m) / ENEMY_FLOOR));
function difficulty(m) {
  const r = missionPower(m) / enemyFor(m);
  return r >= 1.7 ? ['MUDAH', '#5bff9b'] : r >= 1.3 ? ['SEIMBANG', '#ffd34a'] : r >= 1.05 ? ['SULIT', '#ff9a4a'] : ['BAHAYA', '#ff6b6b'];
}
let misiCh = 0;

function renderMisi() {
  const openChs = CHAPTERS.filter((c) => chapterOpen(c.no));
  if (!misiCh || !chapterOpen(misiCh)) misiCh = openChs[openChs.length - 1].no;
  const ch = CHAPTERS[misiCh - 1];
  $('#mi-tabs').innerHTML = CHAPTERS.map((c) => `<button data-ch="${c.no}" class="${c.no === misiCh ? 'on' : ''}" ${chapterOpen(c.no) ? '' : 'disabled'}>BAB ${c.no}<small>${chapterOpen(c.no) ? `★ ${chStars(c.no)}/15` : 'TERKUNCI'}</small></button>`).join('');
  const stars = chStars(ch.no);
  const box = $('#mi-ch');
  box.innerHTML = `<canvas class="ch-art px"></canvas>
    <div class="ch-info"><small>BAB ${ch.no}</small><div data-t></div><p>${ch.blurb}</p></div>
    <div class="ch-goals"><div class="ch-bar"><i style="width:${(stars / 15) * 100}%"></i><span>★ ${stars}/15</span></div>
      ${STAR_GOALS.map((g, k) => {
        const key = `${ch.no}-${k}`;
        const got = state.starClaim[key];
        const can = !got && stars >= g.need;
        return `<button class="u-act ${got ? 'ghost' : ''} ${can ? 'glow' : ''}" data-claim="${key}" ${can ? '' : 'disabled'}>${got ? 'DIAMBIL' : `★ ${g.need}`}<small>${IC.gem}${g.diamond}</small></button>`;
      }).join('')}</div>`;
  const boss = missionsOf(ch.no).find((m) => m.kind === 'boss');
  drawIllustration(box.querySelector('canvas'), boss, { foes: boss.foes, squad: squadLooks() });
  px(box.querySelector('[data-t]'), ch.name, { scale: 3, color: '#ffd36b', maxWidth: $('#app').clientWidth - 40 });
  const has = squadUnits().length > 0;
  $('#mi-sub').innerHTML = has ? `POWER SKUAD <b>${squadPower()}</b> · MISI SELESAI <b>${clearedCount()}/${MISSIONS.length}</b>` : 'BELUM ADA MESIN DI SKUAD';
  $('#mi-list').replaceChildren(...missionsOf(ch.no).map((m) => {
    const li = document.createElement('li');
    const open = missionOpen(m);
    const st = state.stars[m.id] || 0;
    const [dl, dc] = has ? difficulty(m) : ['', ''];
    li.className = `k-${m.kind} ${open ? (st ? 'cleared' : 'next') : 'locked'}`;
    li.innerHTML = `<button class="mi-row" data-brief="${m.i}" ${open ? '' : 'disabled'}>
      <div class="mi-no">${m.id}</div>
      <div class="meta"><b>${m.name}</b>
        <small><span class="mtype" style="--c:${STAT_COLOR[MISSION_TYPES[m.type].stat]}">${m.type}</span>${m.kind !== 'normal' ? `<span class="mkind">${KIND_INFO[m.kind].label}</span>` : ''}${open && has ? `<span style="color:${dc}">${dl}</span>` : open ? '' : 'TERKUNCI'}</small></div>
      <div class="mi-right"><div class="stars">${starStr(st)}</div><small class="cost">${IC.bolt}${m.cost}</small></div></button>`;
    return li;
  }));
  if (!has) $('#mi-list').insertAdjacentHTML('afterbegin', '<li class="empty">Belum ada mesin di skuad.<br><button class="btn" data-go="gacha">RAKIT DULU</button></li>');
}

// ---------------------------------------------------------------- MODE INFINITE (v1.3)
const infOpen = () => clearedCount() >= INF.unlock;
// the weekly record resets when a new week starts
function infWeek() { const w = weekId(); if (state.inf.week !== w) Object.assign(state.inf, { week: w, weekBest: 0, weekWave: 0, weekKills: 0, weekMs: 0 }); return state.inf; }
function renderInfScreen() {
  const I = infWeek(), open = infOpen(), has = squadUnits().length > 0;
  const box = $('#inf-screen');
  const ms = I.weekMs || 0;
  const nodes = [1, 2, 3, 4, 5].map((n) => {
    const M = infMilestone(n), got = n <= ms;
    return `<div class="i2-node ${got ? 'got' : ''} ${n === ms + 1 ? 'next' : ''}"><span class="i2-no">${got ? '✓' : n * INF_STEP}</span><small>${IC.coin}${M.coin}</small><small>${got ? 'AMBIL ✓' : `${IC.gem}${M.diamond}`}</small></div>`;
  }).join('');
  box.innerHTML = `<section class="panel i2-hero ${open ? '' : 'locked'}">
      <span class="i2-glyph">∞</span>
      <div class="i2-title"><b>GELOMBANG TANPA AKHIR</b><small>${open ? 'Musuh terus datang, makin lama makin kuat. Tahan selama mungkin.' : `Terkunci. Selesaikan ${INF.unlock} misi dulu (${clearedCount()}/${INF.unlock}).`}</small><small class="i2-week">${weekId()} · RESET SENIN 00:00 WIB</small></div>
    </section>
    <div class="i2-stats">
      <div><small>MINGGU INI</small><span data-px="${I.weekBest}" data-scale="3"></span><i>GEL ${I.weekWave}</i></div>
      <div class="rank"><small>PERINGKAT</small><span data-i2-rank data-px="${onlineReady() && cachedProfile() ? '-' : '-'}" data-scale="4" data-col="#ffd36b"></span><i>TOP 30 = HADIAH</i></div>
      <div><small>TERBAIK</small><span data-px="${I.best}" data-scale="3"></span><i>GEL ${I.bestWave}</i></div>
    </div>
    <button class="btn btn-big i2-go" data-istart ${open && has ? '' : 'disabled'}>${!open ? 'TERKUNCI' : has ? 'MULAI RUN' : 'RAKIT MESIN DULU'}<small>${IC.bolt} ${INF.cost} ENERGI · POWER ${squadPower()}</small></button>
    <section class="panel i2-card"><h4>HADIAH GELOMBANG<small>tiap 10 gelombang · diamond sekali seminggu</small></h4>
      <div class="i2-track" style="--ms:${ms}">${nodes}</div></section>
    <section class="panel i2-card"><h4>TOP MINGGU INI<button class="u-act" data-lb>SEMUA</button></h4>
      <div class="lb" data-inf-lb><small>MEMUAT...</small></div>${prizeTable()}</section>
    <details class="i2-rules"><summary class="row-btn">ATURAN MAIN</summary><ul class="tips">
      <li>Tiap <b>5 gelombang</b> MINI BOS datang, tiap <b>10 gelombang</b> FINAL BOSS.</li>
      <li>Habis tiap gelombang, mesin yang masih hidup pulih <b>10% HP</b> (25% tiap gelombang ke-5).</li>
      <li><b>POIN</b>: musuh hancur (makin dalam makin gede) + bonus tiap gelombang selesai.</li>
      <li>Waktu tiap gelombang 75 detik. Kehabisan waktu = run selesai.</li>
      <li>Hadiah: koin dari poin + EXP buat skuad. Skor terbaik minggu ini masuk <b>LEADERBOARD</b>.</li>
      <li><b>Tiap ${INF_STEP} gelombang</b>: koin (150 × ke-n), EXP (100 × ke-n per mesin) dan 1 part (part bagus tiap 30 gelombang). <b>+10 diamond</b> per hadiah, sekali seminggu.</li></ul></details>`;
  pxIn(box);
  const bs = box.querySelector('[data-istart]');
  if (bs) bs.onclick = () => { sfx.click(); startInfinite(); };
  const lb = box.querySelector('[data-inf-lb]'), rk = box.querySelector('[data-i2-rank]');
  if (!onlineReady()) { lb.innerHTML = '<small>Leaderboard butuh internet.</small>'; return; }
  leaderboard(50).then((rows) => {
    const me = myId(), mine = rows.findIndex((r) => r.user_id === me);
    if (rk && cachedProfile() && mine >= 0) px(rk, `#${mine + 1}`, { scale: 4, color: '#ffd36b' });
    lb.innerHTML = rows.length ? rows.slice(0, 10).map((r, k) => lbRowHtml(r, k + 1, me)).join('') : '<small>Belum ada skor minggu ini. Jadi yang pertama!</small>';
  }).catch((e) => { lb.innerHTML = `<small>${escH(errText(e))}</small>`; });
}
async function startInfinite() {
  const units = squadUnits();
  if (loading || !infOpen() || !units.length) return;
  if (!spendEnergy(INF.cost)) { toast(`ENERGI KURANG · BUTUH ${INF.cost}`); return energySheet(); }
  endBattleScreen();
  infWeek().runs++;
  save(); renderTop(); closeSheet();
  const biome = CHAPTERS[Math.floor(Math.random() * CHAPTERS.length)].biome;
  const m = { i: -1, id: 'INF', ch: 3, idx: 0, name: 'MODE INFINITE', type: 'SERBU', kind: 'normal', foes: ['trooper'], enemy: infPower(1), cost: INF.cost, coin: 0, exp: 0, drop: 0, biome };
  loading = true;
  const ld = $('#loading'), dur = state.fast ? 700 : 1300;
  $('#ld-kicker').textContent = 'MODE INFINITE · ∞';
  $('#ld-name').textContent = 'Gelombang Tanpa Akhir';
  $('#ld-tip').textContent = `TIPS: ${loadTip()}`;
  ld.style.setProperty('--ld', `${dur / 1000}s`);
  ld.hidden = false;
  music.play(null);
  await sleep(dur);
  loading = false;
  const max = Object.fromEntries(units.map((u) => [u.id, combatStats(u, m.type).hpMax]));
  const run = {
    m, inf: true, units, route: [], step: 0, choosing: false, atGoal: false,
    max, hp: { ...max }, dead: new Set(), od: 0, lost: 0, loot: { coin: 0, drop: 0 }, cards: [],
    auto: state.auto, tactic: TACTICS[state.tactic] ? state.tactic : 'serbu', cp: 2, aiming: null, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null, view: null,
  };
  go('tempur');
  bt = run;
  $('#bt-kicker').textContent = 'MODE INFINITE · ∞';
  $('#bt-name').textContent = 'Gelombang Tanpa Akhir';
  ld.hidden = true;
  const b = await fight(run, { ...infWave(1), endless: (n) => infWave(n) });
  if (bt !== run) return;
  finishInfinite(run, b);
}

function finishInfinite(run, b) {
  if (run.done) return;
  run.done = true;
  const score = b?.score || 0, kills = b?.kills || 0, wave = b ? Math.max(0, b.wave - 1) : 0;
  const I = infWeek();
  const newWeek = score > I.weekBest, newBest = score > I.best;
  if (newWeek) Object.assign(I, { weekBest: score, weekWave: wave, weekKills: kills });
  if (newBest) Object.assign(I, { best: score, bestWave: wave });
  const R = infReward(score, wave);
  // milestone rewards: one per 10 waves cleared
  const msN = Math.floor(wave / INF_STEP);
  let msCoin = 0, msExp = 0, msDia = 0;
  const msLines = [];
  for (let n = 1; n <= msN; n++) {
    const M = infMilestone(n);
    msCoin += M.coin; msExp += M.exp;
    if (n > (I.weekMs || 0)) msDia += M.diamond;
    const id = openChest(DROPS[M.part], 1, 0).ids[0];
    let sold = 0;
    if (state.inv.length < INV_MAX) state.inv.push({ uid: newUid(), id }); else { sold = SCRAP[ITEM[id].tier]; msCoin += sold; }
    const it = ITEM[id];
    msLines.push(`<div class="drop" style="--c:${TC(it.tier)}"><span>GEL ${n * INF_STEP} · PART ${it.short} · ${TIER[it.tier].label}${sold ? ' (GUDANG PENUH, DIJUAL)' : ''}</span><b>${SLOT_TITLE[it.slot]}</b></div>`);
  }
  if (msN > (I.weekMs || 0)) I.weekMs = msN;
  state.coin += R.coin + msCoin;
  state.diamond += msDia;
  const units = run.units.map((u) => unitById(u.id)).filter(Boolean);
  const gain = R.exp + msExp;
  const lines = units.map((u) => {
    const lv0 = u.lv;
    if (gain) addExp(u, gain);
    return `<div><span>${u.name}</span><span>+${gain} EXP${u.lv > lv0 ? ` <span class="up">LV ${lv0}→${u.lv}!</span>` : ''}</span></div>`;
  });
  save(); renderTop();
  const body = openSheet('MODE INFINITE · SELESAI', `<div class="result" data-res></div>
    ${newBest ? '<p class="inf-new">REKOR BARU!</p>' : newWeek ? '<p class="inf-new">REKOR MINGGU INI!</p>' : ''}
    <div class="loot">
      <div><span>GELOMBANG SELESAI</span><b>${wave}</b></div>
      <div><span>MUSUH HANCUR</span><b>${kills}</b></div>
      <div><span>REKOR MINGGU INI</span><b>${I.weekBest}</b></div>
      <div><span>REKOR SEPANJANG MASA</span><b>${I.best}</b></div>
      <div><span>KOIN DARI POIN</span><b>${IC.coin}+${R.coin}</b></div>
      ${msN ? `<div class="inf-ms-h"><span>HADIAH ${msN}x KELIPATAN ${INF_STEP} GELOMBANG</span><b>${IC.coin}+${msCoin}${msDia ? ` · ${IC.gem}+${msDia}` : ''}</b></div>${msLines.join('')}` : `<div><span>HADIAH GELOMBANG ${INF_STEP}</span><b>${INF_STEP - wave} gel lagi</b></div>`}
      ${lines.join('')}
    </div>
    <div class="inf-online" data-online></div>
    <div class="actions"><button class="btn btn-ghost" data-back>KE MISI</button><button class="btn" data-again>MAIN LAGI<small>${IC.bolt} ${INF.cost}</small></button></div>`);
  if (score > 0) sendScore({ score, wave, kills }, body.querySelector('[data-online]'));
  px(body.querySelector('[data-res]'), `${score}`, { scale: 6, color: newBest || newWeek ? '#ffd34a' : '#45e3ff' });
  if (newBest || newWeek) { sfx.done(); fx.rarity(4, '#ffd34a', 'REKOR!', null); } else sfx.lose();
  body.querySelector('[data-back]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); sheetClose = null; startInfinite(); };
  sheetClose = () => { if (screen === 'tempur') go('infinite'); else if (screen === 'infinite') renderInfScreen(); };
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-ch]');
  if (c) { sfx.click(); misiCh = Number(c.dataset.ch); renderMisi(); return; }
  const cl = e.target.closest('[data-claim]');
  if (cl) {
    const key = cl.dataset.claim;
    const [ch, k] = key.split('-').map(Number);
    const g = STAR_GOALS[k];
    if (state.starClaim[key] || chStars(ch) < g.need) return;
    state.starClaim[key] = true;
    state.diamond += g.diamond;
    save();
    sfx.done();
    renderTop();
    fx.rarity(4, '#45e3ff', `+${g.diamond} DIAMOND`, null);
    renderMisi();
    return;
  }
  const b = e.target.closest('[data-brief]');
  if (b) { sfx.click(); briefing(Number(b.dataset.brief)); }
});

function briefing(i) {
  const m = MISSIONS[i];
  const has = squadUnits().length > 0;
  const first = !state.stars[m.id];
  tickDaily();
  const count = {};
  m.foes.forEach((k) => { count[k] = (count[k] || 0) + 1; });
  const foes = Object.entries(count).map(([k, n]) => `<span class="${FOES[k].target || FOES[k].boss ? 'tgt' : ''}">${n}x ${FOES[k].name}</span>`).join('');
  const [dl, dc] = has ? difficulty(m) : ['-', '#8b9aa7'];
  const body = openSheet(`MISI ${m.id} · ${m.type}${m.kind !== 'normal' ? ` · ${KIND_INFO[m.kind].label}` : ''}`, `
    <div class="brief-art"><canvas class="px"></canvas><b>${m.name}</b></div>
    <p class="brief-story">${m.story}</p>
    <div class="brief-goal"><small>TUJUAN</small><b>${GOAL[m.type].text}</b><small>RUTE: ${makeRoute(m).length} TITIK (MINI BOS DI TENGAH), LALU FINAL BOSS · TIAP TEMPUR 3 GELOMBANG · HP TERBAWA</small></div>
    <div class="brief-grid">
      <div><small>MUSUH · POWER ${enemyFor(m)}</small><div class="foes">${foes}</div><small>SKUADMU</small><b style="color:${dc}">${missionPower(m)} · ${dl}</b></div>
      <div><small>HADIAH</small>
        <div class="rw">${IC.coin}${m.coin}${first ? ' <em>x2 PERTAMA</em>' : ''}</div>
        <div class="rw">EXP +${m.exp} / MESIN</div>
        ${first ? `<div class="rw">${IC.gem}${m.firstDiamond} <em>SEKALI</em></div>` : ''}
        ${state.daily.wins < DAILY_WIN_COUNT ? `<div class="rw">${IC.gem}${DAILY_WIN_DIAMOND} <em>HARIAN ${state.daily.wins}/${DAILY_WIN_COUNT}</em></div>` : ''}
        <div class="rw">PART ${first && m.kind !== 'normal' ? '<em>PASTI</em>' : `${Math.round(m.drop * 100)}%`}</div>
      </div>
    </div>
    <div class="brief-stars"><span>★ MENANG</span><span>★ TANPA MESIN HANCUR</span><span>★ HP SKUAD ≥ 50%</span></div>
    ${sweepBox(m, has)}
    <div class="actions"><button class="btn btn-big" data-start ${has ? '' : 'disabled'}>${has ? 'MULAI MISI' : 'RAKIT MESIN DULU'}<small>${IC.bolt} ${m.cost} ENERGI</small></button></div>`);
  drawIllustration(body.querySelector('canvas'), m, { foes: m.foes, squad: squadLooks() });
  body.querySelector('[data-start]').onclick = () => startBattle(i);
  wireSweep(body, m);
}

// ---- sweep (v0.9): 3-star missions can be finished instantly, same energy per run ----
let sweepN = 1;
const sweepMax = (m) => Math.max(0, Math.min(SWEEP_MAX, Math.floor(state.energy / m.cost)));
function sweepBox(m, has) {
  const st = state.stars[m.id] || 0;
  if (st < SWEEP_STARS) return `<div class="sweep off"><b>SWEEP</b><small>Selesaikan misi ini dengan ★★★ buat buka SWEEP (hasil instan tanpa main ulang).</small></div>`;
  sweepN = Math.max(1, Math.min(sweepN, sweepMax(m) || 1));
  return `<div class="sweep"><div class="sw-head"><b>SWEEP</b><small>Hasil instan: koin, EXP dan peluang part. Tanpa bonus pertama, diamond harian dan loot rute.</small></div>
    <div class="sw-row"><button class="u-act ghost" data-swn="-1">-</button><b class="sw-n" data-swv>x${sweepN}</b><button class="u-act ghost" data-swn="1">+</button>
      <button class="u-act ghost" data-swn="=5">5</button><button class="u-act ghost" data-swn="=10">10</button><button class="u-act ghost" data-swn="max">MAKS</button></div>
    <button class="btn" data-sweep ${has ? '' : 'disabled'}>SWEEP <span data-swv>x${sweepN}</span><small data-swc>${IC.bolt} ${sweepN * m.cost} ENERGI · PUNYA ${state.energy}</small></button></div>`;
}
function wireSweep(body, m) {
  const upd = () => {
    body.querySelectorAll('[data-swv]').forEach((x) => { x.textContent = `x${sweepN}`; });
    const c = body.querySelector('[data-swc]');
    if (c) c.innerHTML = `${IC.bolt} ${sweepN * m.cost} ENERGI · PUNYA ${state.energy}`;
  };
  body.querySelectorAll('[data-swn]').forEach((b) => {
    b.onclick = () => {
      sfx.click();
      const v = b.dataset.swn, mx = Math.max(1, sweepMax(m));
      sweepN = v === 'max' ? mx : v[0] === '=' ? Number(v.slice(1)) : sweepN + Number(v);
      sweepN = Math.max(1, Math.min(SWEEP_MAX, sweepN));
      upd();
    };
  });
  const go2 = body.querySelector('[data-sweep]');
  if (go2) go2.onclick = () => doSweep(m, sweepN);
}
function doSweep(m, n) {
  const units = squadUnits();
  if ((state.stars[m.id] || 0) < SWEEP_STARS || !units.length) return;
  if (!spendEnergy(m.cost * n)) { toast(`ENERGI KURANG · BUTUH ${m.cost * n}`); return energySheet(); }
  const sums = units.map(sumU);
  const coinPct = Math.min(CAP.coin, sums.reduce((a, s) => a + bonusPct(s, 'coin'), 0));
  let coin = 0, sold = 0;
  const drops = [];
  for (let k = 0; k < n; k++) {
    coin += Math.round(m.coin * (1 + coinPct / 100));
    if (rand() < m.drop) {
      const id = openChest(DROPS.junk, 1, 0).ids[0];
      if (state.inv.length < INV_MAX) { state.inv.push({ uid: newUid(), id }); drops.push(id); } else sold += SCRAP[ITEM[id].tier];
    }
  }
  state.coin += coin + sold;
  const lines = units.map((u, k) => {
    const gain = Math.round(m.exp * n * (1 + Math.min(CAP.exp, bonusPct(sums[k], 'exp')) / 100));
    const lv0 = u.lv;
    addExp(u, gain);
    return `<div><span>${u.name}</span><span>+${gain} EXP${u.lv > lv0 ? ` <span class="up">LV ${lv0}→${u.lv}!</span>` : ''}</span></div>`;
  });
  save();
  renderTop();
  sfx.done();
  const body = openSheet(`SWEEP ${m.id} · x${n}`, `<div class="loot">
      <div><span>ENERGI</span><b>${IC.bolt}-${m.cost * n}</b></div>
      <div><span>KOIN${coinPct ? ` · PASIF +${coinPct}%` : ''}</span><b>${IC.coin}+${coin}</b></div>
      ${sold ? `<div><span>GUDANG PENUH, PART DIJUAL</span><b>${IC.coin}+${sold}</b></div>` : ''}
      ${drops.map((id) => `<div class="drop" style="--c:${TC(ITEM[id].tier)}"><span>PART: ${ITEM[id].short} · ${TIER[ITEM[id].tier].label}</span><b>${SLOT_TITLE[ITEM[id].slot]}</b></div>`).join('')}
      ${lines.join('')}</div>
    <div class="actions"><button class="btn btn-ghost" data-back>OKE</button><button class="btn" data-again>SWEEP LAGI</button></div>`);
  body.querySelector('[data-back]').onclick = () => { sfx.click(); closeSheet(); renderMisi(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); briefing(m.i); };
}

// ---------------------------------------------------------------- tempur (route + turn-based)
// bt = the running mission: route state + the current fight (run.b) when there is one.
let bt = null;
// v1.3 war sfx: every weapon has its own voice, enemies sound by type, each play is slightly
// randomised (pitch/filter) so a firefight never repeats the exact same sample.
const rv = (x, k = 0.12) => x * (1 - k + Math.random() * 2 * k);
const W = {
  crack: (v = 1, f = 1) => { noise(rv(0.07), { vol: 0.16 * v, filter: 'highpass', freq: rv(1500 * f) }); beep(rv(160 * f), 0.07, { type: 'square', vol: 0.05 * v, slide: -100 }); },
  thump: (v = 1, f = 1, d = 0.35) => { noise(rv(d), { vol: 0.22 * v, filter: 'lowpass', freq: rv(900 * f), to: 70 }); beep(rv(95 * f), d, { type: 'sine', vol: 0.18 * v, slide: -55 }); },
  whoosh: (v = 1, up = true, d = 0.3, at = 0) => noise(d, { vol: 0.12 * v, filter: 'bandpass', freq: up ? rv(500) : rv(3200), to: up ? rv(3200) : rv(400), q: 2, at }),
  blast: (v = 1, at = 0, f = 1) => { noise(rv(0.6), { vol: 0.24 * v, filter: 'lowpass', freq: rv(1300 * f), to: 60, at }); beep(rv(70 * f), 0.45, { type: 'sine', vol: 0.15 * v, slide: -35, at }); },
  clank: (v = 1) => { beep(rv(1400, 0.25), 0.12, { type: 'triangle', vol: 0.06 * v }); beep(rv(2300, 0.2), 0.09, { type: 'triangle', vol: 0.04 * v }); noise(0.04, { vol: 0.08 * v, filter: 'highpass', freq: 3000 }); },
  zap: (v = 1, f = 1) => beep(rv(1800 * f), 0.1, { type: 'square', vol: 0.045 * v, slide: -1400 * f }),
  crackle: (v = 1, n = 4) => { for (let i = 0; i < n; i++) noise(0.04, { vol: 0.12 * v, filter: 'bandpass', freq: rv(4500, 0.3), q: 8, at: i * rv(0.035) }); },
  debris: (v = 1) => { for (let i = 0; i < 5; i++) noise(0.03, { vol: 0.05 * v, filter: 'highpass', freq: rv(3000, 0.3), at: 0.15 + Math.random() * 0.5 }); },
};
const ARM_SFX = {
  gatling: (v) => [0, 0.045, 0.09].forEach((t) => noise(0.05, { vol: 0.14 * v, filter: 'highpass', freq: rv(1800), at: t })),
  cannon: (v) => W.thump(v * 1.1, 1, 0.4),
  shotgun: (v) => { noise(rv(0.22), { vol: 0.26 * v, filter: 'lowpass', freq: rv(3000), to: 300 }); beep(rv(120), 0.12, { type: 'square', vol: 0.06 * v, slide: -70 }); },
  rail: (v) => { beep(rv(250), 0.16, { type: 'sawtooth', vol: 0.05 * v, slide: 3000 }); noise(0.12, { vol: 0.2 * v, filter: 'highpass', freq: 2500, at: 0.15 }); },
  sniper: (v) => { noise(0.05, { vol: 0.24 * v, filter: 'highpass', freq: 2500 }); noise(0.4, { vol: 0.06 * v, filter: 'bandpass', freq: rv(1200), to: 400, q: 6, at: 0.03 }); },
  grenade: (v) => { beep(rv(220), 0.08, { type: 'triangle', vol: 0.08 * v, slide: -120 }); W.blast(v * 0.6, 0.35, 1.3); },
  rocket: (v) => { W.whoosh(v * 1.2, true, 0.28); W.blast(v * 0.5, 0.26, 1.4); },
  missile: (v) => { beep(rv(900), 0.08, { type: 'square', vol: 0.03 * v, at: 0 }); W.whoosh(v * 1.3, true, 0.45, 0.05); W.blast(v * 0.55, 0.45, 1.2); },
  flamer: (v) => { noise(rv(0.45), { vol: 0.18 * v, filter: 'lowpass', freq: rv(700), q: 2 }); W.crackle(v * 0.6, 3); },
  beam: (v) => { beep(rv(1600), 0.25, { type: 'triangle', vol: 0.05 * v, slide: -1100 }); noise(0.25, { vol: 0.06 * v, filter: 'bandpass', freq: 3000, to: 900, q: 4 }); },
  pulse: (v) => [0, 0.07].forEach((t) => beep(rv(2200), 0.07, { type: 'square', vol: 0.045 * v, slide: -1500, at: t })),
  plasma: (v) => { beep(rv(500), 0.3, { type: 'sine', vol: 0.12 * v, slide: -380 }); beep(rv(1000), 0.2, { type: 'square', vol: 0.025 * v, slide: -700 }); },
  arc: (v) => { W.crackle(v, 6); beep(rv(90), 0.25, { type: 'sawtooth', vol: 0.05 * v }); },
  // melee
  scythe: (v) => { W.whoosh(v, false, 0.22); W.clank(v * 0.6); },
  blade: (v) => { W.whoosh(v, false, 0.18); beep(rv(2600), 0.15, { type: 'sine', vol: 0.05 * v, slide: -800 }); },
  axe: (v) => { W.whoosh(v, false, 0.2); W.thump(v * 0.7, 1.6, 0.2); },
  trident: (v) => { W.whoosh(v * 0.8, true, 0.12); W.clank(v * 0.7); },
  lance: (v) => { W.whoosh(v * 0.8, true, 0.14); W.clank(v * 0.7); },
  hammer: (v) => { W.thump(v * 1.3, 0.7, 0.45); W.debris(v); },
  pile: (v) => { noise(0.06, { vol: 0.2 * v, filter: 'highpass', freq: 1200 }); W.thump(v * 1.2, 0.8, 0.35); },
  chainsaw: (v) => { beep(rv(110), 0.3, { type: 'sawtooth', vol: 0.06 * v, slide: 40 }); noise(0.3, { vol: 0.08 * v, filter: 'bandpass', freq: rv(1800), q: 3 }); },
  drill: (v) => { beep(rv(180), 0.3, { type: 'square', vol: 0.05 * v, slide: 260 }); W.crackle(v * 0.4, 3); },
  claw: (v) => { W.clank(v); W.thump(v * 0.5, 1.5, 0.15); },
  shield: (v) => W.clank(v * 1.1),
  eshield: (v) => W.zap(v, 0.5),
  junk: (v) => W.thump(v * 0.6, 1.8, 0.12),
};
const FOE_SFX = {
  drone: (v) => W.zap(v * 0.8, 1.3),
  trooper: (v) => W.crack(v, 1),
  hover: (v) => W.crack(v, 1.2),
  cmdr: (v) => { W.crack(v, 0.9); noise(0.05, { vol: 0.1 * v, filter: 'highpass', freq: 1500, at: 0.08 }); },
  tank: (v) => W.thump(v * 1.2, 0.8, 0.5),
  brute: (v) => W.thump(v * 1.1, 0.9, 0.4),
  gunboat: (v) => W.thump(v, 1, 0.4),
  frigate: (v) => { W.thump(v, 0.9, 0.45); W.thump(v * 0.7, 1, 0.35); },
  arty: (v) => { beep(rv(1900), 0.45, { type: 'sine', vol: 0.05 * v, slide: -1300 }); W.blast(v * 0.6, 0.45); },
  jet: (v) => [0, 0.04, 0.08, 0.12].forEach((t) => noise(0.04, { vol: 0.1 * v, filter: 'highpass', freq: rv(2200), at: t })),
  heli: (v) => { W.whoosh(v, true, 0.25); W.whoosh(v, true, 0.25, 0.12); },
  sniper: (v) => ARM_SFX.sniper(v),
  mini: (v) => W.thump(v * 1.3, 0.7, 0.55),
  boss: (v) => { W.thump(v * 1.5, 0.55, 0.7); W.debris(v * 0.6); },
};
const btSfx = {
  use: () => beep(660, 0.05, { vol: 0.025 }),
  shot: (e) => {
    const ally = e.side !== 'foe', v = ally ? 1 : 0.7;
    if (!ally) { const f = FOE_SFX[e.kind] || W.crack; if (sfxGate('foe:' + e.kind, 90)) f(v); return; }
    const k = e.arm && ARM_SFX[e.arm] ? e.arm : e.melee ? 'junk' : e.dmgType === 'eng' ? 'pulse' : e.dmgType === 'ldk' ? 'rocket' : 'cannon';
    if (sfxGate('arm:' + k, 70)) ARM_SFX[k](e.big ? v * 1.3 : v);
  },
  hit: (e) => {
    if (e.crit) { if (sfxGate('crit', 80)) { W.thump(1.1, 1.4, 0.25); W.clank(0.8); } return; }
    if (!sfxGate('hit', 55)) return;
    Math.random() < 0.5 ? W.clank(0.5) : noise(0.06, { vol: 0.1, filter: 'bandpass', freq: rv(1500, 0.4), q: 2 });
  },
  // death explosion: three random flavours + flying debris; boss = huge
  boom: (big) => {
    if (!sfxGate('boom', 70)) return;
    const f = [1, 0.7, 1.4][Math.floor(Math.random() * 3)];
    W.blast(big ? 1.8 : 1.2, 0, big ? 0.6 : f);
    noise(0.1, { vol: 0.14, filter: 'highpass', freq: 2500 });
    if (big) W.blast(1.2, 0.25, 0.8);
    W.debris(big ? 1.5 : 1);
  },
  blast: () => { if (sfxGate('blast', 90)) W.blast(0.9, 0, rv(1.1, 0.3)); },
  heal: () => [660, 880].forEach((f, i) => beep(f, 0.08, { at: i * 0.06, vol: 0.025 })),
  ulti: () => { [220, 330, 440, 660, 880].forEach((f, i) => beep(f, 0.12, { type: 'square', at: i * 0.07, vol: 0.03 })); W.whoosh(1.6, true, 0.9, 0.3); W.blast(1.6, 1.0, 0.7); },
  skill: () => beep(520, 0.09, { type: 'square', vol: 0.02, slide: 300 }),
  beam: () => { ARM_SFX.beam(1.4); noise(0.4, { vol: 0.08, filter: 'bandpass', freq: 3000, to: 800, q: 4 }); },
  block: () => { if (sfxGate('block', 70)) W.clank(0.9); },
  charge: () => beep(200, 0.6, { type: 'sawtooth', vol: 0.03, slide: 900 }),
  emp: () => { beep(80, 0.5, { type: 'square', vol: 0.04, slide: 600 }); W.crackle(1, 5); },
  rail: () => ARM_SFX.rail(1.3),
  chain: () => ARM_SFX.arc(1.2),
  stun: () => { if (sfxGate('stun', 120)) W.crackle(0.7, 3); },
  knock: () => { if (sfxGate('knock', 100)) W.thump(0.9, 1.2, 0.25); },
  dash: () => { if (sfxGate('dash', 100)) W.whoosh(0.9, false, 0.2); },
  launch: () => { W.whoosh(1, true, 0.4); beep(400, 0.2, { type: 'square', vol: 0.02, slide: 400 }); },
  guard: () => { if (sfxGate('guard', 150)) W.clank(0.8); },
  // new wave: alarm; boss wave: low war horn
  wave: (e) => {
    if (e.boss) { beep(65, 1.4, { type: 'sawtooth', vol: 0.07, slide: 8 }); beep(98, 1.4, { type: 'sawtooth', vol: 0.05 }); return; }
    for (let i = 0; i < 2; i++) { beep(600, 0.25, { type: 'square', vol: 0.03, slide: 300, at: i * 0.5 }); beep(900, 0.25, { type: 'square', vol: 0.03, slide: -300, at: i * 0.5 + 0.25 }); }
  },
  // distant war in the background: far explosions and gunfire every couple of seconds
  amb: () => {
    if (!sfxGate('amb', 1400 + Math.random() * 2600)) return;
    const r = Math.random();
    if (r < 0.45) { noise(rv(1.1), { vol: 0.07, filter: 'lowpass', freq: rv(260), to: 50 }); beep(rv(48), 0.8, { type: 'sine', vol: 0.06, slide: -15 }); }
    else if (r < 0.8) { const n = 3 + Math.floor(Math.random() * 5); for (let i = 0; i < n; i++) noise(0.05, { vol: 0.035, filter: 'bandpass', freq: rv(900), q: 2, at: i * rv(0.11) }); }
    else beep(rv(1500), 0.9, { type: 'sine', vol: 0.02, slide: -1000 });
  },
};

const btScreen = () => $('.screen[data-screen="tempur"]');
const setMode = (mode) => { btScreen().dataset.mode = mode; };

// v1.3: short loading screen before a mission. The lobby music fades out first so the war
// track starts clean on the battle screen.
// the light-phone tip comes up often while damage text is still on
const loadTip = () => (!state.noPop && Math.random() < 0.35 ? LOAD_TIPS[0] : LOAD_TIPS[Math.floor(Math.random() * LOAD_TIPS.length)]);
const LOAD_TIPS = [
  'HP berasa berat pas perang? Matiin TEKS DAMAGE di MENU.',
  'RINGAN lemah KINETIK, LAPIS lemah LEDAK, BERAT lemah ENERGI.',
  'OVERDRIVE penuh? Tekan tombol OD buat jurus pamungkas.',
  'KOMANDO terisi pelan-pelan dan tiap musuh hancur.',
  'BENGKEL di rute bisa menghidupkan lagi mesin yang rusak.',
  'Sinergi role aktif kalau ada 2 mesin atau lebih dengan role yang sama.',
  'Kartu dari ELIT dan MINI BOS berlaku sampai misi selesai.',
];
let loading = false;
async function startBattle(i) {
  const m = MISSIONS[i];
  const units = squadUnits();
  if (loading || !missionOpen(m) || !units.length) return;
  if (!spendEnergy(m.cost)) { toast(`ENERGI KURANG · BUTUH ${m.cost}`); return energySheet(); }
  endBattleScreen();
  save();
  renderTop();
  closeSheet();
  loading = true;
  const ld = $('#loading'), dur = state.fast ? 700 : 1300;
  $('#ld-kicker').textContent = `MISI ${m.id} · ${m.type}`;
  $('#ld-name').textContent = m.name;
  $('#ld-tip').textContent = `TIPS: ${loadTip()}`;
  ld.style.setProperty('--ld', `${dur / 1000}s`);
  ld.hidden = false;
  music.play(null);
  await sleep(dur);
  loading = false;
  const max = Object.fromEntries(units.map((u) => [u.id, combatStats(u, m.type).hpMax]));
  const run = {
    m: { ...m, enemy: enemyFor(m) }, units, route: makeRoute(m), step: 0, choosing: false, atGoal: false,
    max, hp: { ...max }, dead: new Set(), od: 0, lost: 0, loot: { coin: 0, drop: 0 }, cards: [],
    auto: state.auto, tactic: TACTICS[state.tactic] ? state.tactic : 'serbu', cp: 2, aiming: null, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null, view: null,
  };
  go('tempur');
  bt = run;
  setMode('map');
  const cv = $('#mp-canvas');
  const fresh = cv.cloneNode();
  cv.replaceWith(fresh);
  run.mapView = createMapView(fresh, run, { portrait: portrait(sumU(units[0]).by, { yaw: 0.9, pitch: 0.5 }) });
  $('#bt-kicker').textContent = `MISI ${m.id} · ${m.type}${m.kind !== 'normal' ? ` · ${KIND_INFO[m.kind].label}` : ''}`;
  $('#bt-name').textContent = m.name;
  ld.hidden = true;
  runMission(run);
}

const liveUnits = (run) => run.units.filter((u) => !run.dead.has(u.id));
const lootCoin = (run, pct) => Math.max(1, Math.round(run.m.coin * pct));

async function runMission(run) {
  const n = run.route.length;
  for (let i = 0; i < n; i++) {
    run.step = i;
    showMap(run);
    renderMapPanel(run);
    const toRow = (k, w = 1) => ({ key: k, short: NODE[k].short, w, col: NODE[k].col, fill: NODE_FILL[k], name: NODE[k].name, desc: NODE[k].desc });
    let got;
    if (run.route[i]) {
      // fixed waypoint (the mini boss): no spin
      got = toRow(run.route[i]);
      run.spin = { label: `TITIK ${i + 1}/${n} · TETAP`, rows: [got], got };
      renderMapPanel(run);
    } else {
      got = await spinRoute(run, routeWheel(run.m).map(([k, w]) => toRow(k, w)), `RODA RUTE · TITIK ${i + 1}/${n}`);
      if (bt !== run || !got) return;
      run.route[i] = got.key;
      run.mapView.reveal(i);
    }
    renderMapPanel(run);
    await sleep(state.fast ? 250 : 650);
    if (bt !== run) return;
    await run.mapView.walkTo(i, run.speed);
    if (bt !== run) return;
    const ok = await resolveNode(run, got.key);
    if (bt !== run) return;
    if (!ok) return finishRun(run, null);
  }
  run.step = n;
  run.atGoal = true;
  showMap(run);
  renderMapPanel(run);
  await run.mapView.walkTo(n, run.speed);
  if (bt !== run) return;
  sfx.boom?.();
  await run.mapView.banner('FINAL BOSS!', '#ff4d6a');
  if (bt !== run) return;
  const [first, ...rest] = finalWaves(run.m);
  const b = await fight(run, { ...first, waves: rest });
  if (bt !== run) return;
  finishRun(run, b);
}

// ---- route wheel: every waypoint (and every minefield) is decided by a spin ----
const NODE_FILL = { fight: '#4a1a1a', elite: '#2e1747', crate: '#463812', repair: '#11402a', mini: '#4a0f1c' };
let mpWheel = null;
// rows: [{ key, short, w, col, fill, name, desc }]. Resolves with the row the wheel lands on.
async function spinRoute(run, rows, label) {
  const cv = $('#mp-wheel');
  mpWheel ??= createWheel(cv, { onTick: (i, spinning) => { if (spinning) beep(820 + (i % 3) * 90, 0.02, { vol: 0.015 }); } });
  mpWheel.resize(160);
  mpWheel.setItems(rows.map((r) => ({ id: r.key, short: r.short, tier: 'KELAS', w: r.w, fill: r.fill, ink: r.col })), 0);
  mpWheel.setHub('?');
  run.spin = { label, rows, got: null };
  run.choosing = true;
  renderMapPanel(run);
  await new Promise((res) => { run.pick = res; if (run.auto) setTimeout(() => { if (run.pick === res) res(); }, 700); });
  run.pick = null;
  run.choosing = false;
  if (bt !== run) return null;
  sfx.click();
  renderMapPanel(run);
  const idx = rollWeighted(rows);
  await mpWheel.spinTo(idx, state.fast ? 1000 : 2600);
  if (bt !== run) return null;
  run.spin.got = rows[idx];
  mpWheel.setHub('');
  sfx.land?.(2);
  renderMapPanel(run);
  return rows[idx];
}
$('#mp-spin').addEventListener('click', () => { if (bt?.pick && bt.choosing) bt.pick(); });

async function resolveNode(run, k) {
  const N = NODE[k];
  const v = run.mapView;
  if (k === 'fight' || k === 'elite' || k === 'mini') {
    btSfx.boom();
    await v.banner(k === 'mini' ? 'MINI BOS!' : k === 'elite' ? 'SERGAPAN!' : 'KONTAK!', N.col);
    if (bt !== run) return false;
    const [first, ...rest] = nodeWaves(run.m, k, run.step);
    const b = await fight(run, { ...first, waves: rest });
    if (bt !== run || !b.win) return false;
    const c = lootCoin(run, N.coin);
    run.loot.coin += c;
    run.loot.drop += N.drop || 0;
    showMap(run);
    v.float(`LOOT +${c} KOIN${N.drop ? ` · PART +${Math.round(N.drop * 100)}%` : ''}`, '#ffd34a');
    sfx.coin?.();
    await sleep(500);
    if (bt !== run) return false;
    if (k !== 'fight') await pickCard(run, k);
    renderMapPanel(run);
  } else if (k === 'crate') {
    if (run.od < 50) { run.od = Math.min(OD_MAX, run.od + N.od); v.float(`OVERDRIVE +${N.od}`, '#45e3ff'); }
    else { const c = lootCoin(run, N.coin); run.loot.coin += c; v.float(`LOOT +${c} KOIN`, '#ffd34a'); }
    btSfx.heal();
  } else if (k === 'repair') {
    let rev = 0;
    for (const u of run.units) {
      if (run.dead.has(u.id)) { run.dead.delete(u.id); run.hp[u.id] = Math.round(run.max[u.id] * 0.25); rev++; }
      else run.hp[u.id] = Math.min(run.max[u.id], run.hp[u.id] + Math.round(run.max[u.id] * N.heal));
    }
    v.float(rev ? `DIPERBAIKI · ${rev} MESIN HIDUP LAGI` : 'SEMUA MESIN +35% HP', '#5bff9b');
    btSfx.heal();
  }
  renderMapPanel(run);
  await sleep(700 / run.speed);
  return true;
}

function showMap(run) {
  run.view?.destroy();
  run.view = null;
  run.b = null;
  setMode('map');
  const n = run.route.length;
  $('#bt-round').innerHTML = `<small>${run.step >= n ? 'FINAL' : 'RUTE'}</small><b>${Math.min(run.step + 1, n + 1)}/${n + 1}</b>`;
  $('#bt-goal').innerHTML = `<b>RUTE</b> Tembus ${n} titik (MINI BOS di tengah), lalu kalahkan FINAL BOSS. <em>Roda nentuin isi tiap titik.</em>`;
}

function renderMapPanel(run) {
  $('#mp-squad').innerHTML = run.units.map((u) => {
    const dead = run.dead.has(u.id), r = dead ? 0 : run.hp[u.id] / run.max[u.id];
    return `<div class="mp-unit ${dead ? 'dead' : ''}"><img alt="" src="${portrait(sumU(u).by)}"><div><span>${sumU(u).name}</span><div class="bar"><i style="width:${r * 100}%;--c:${r > 0.35 ? '#5bff9b' : '#ff8a3a'}"></i></div><small>${dead ? 'RUSAK' : `${run.hp[u.id]}/${run.max[u.id]}`}</small></div></div>`;
  }).join('') + `<div class="mp-meta"><span class="od-mini"><i style="width:${run.od}%"></i></span><small>OVERDRIVE ${run.od}%</small><small class="loot">LOOT ${IC.coin}${run.loot.coin}${run.loot.drop ? ` · PART +${Math.round(run.loot.drop * 100)}%` : ''}</small></div>${run.cards.length ? `<div class="mp-cards">${run.cards.map(cardChip).join('')}</div>` : ''}`;
  const sp = run.spin;
  const spinBtn = $('#mp-spin');
  $('.mp-spin').classList.toggle('idle', !sp || (!run.choosing && !mpWheel?.spinning && !sp.got));
  if (!sp) { $('#mp-what').textContent = 'RODA RUTE'; $('#mp-result').textContent = ''; $('#mp-desc').textContent = ''; spinBtn.disabled = true; return; }
  $('#mp-what').textContent = sp.label;
  if (sp.got) { $('#mp-result').textContent = sp.got.name; $('#mp-result').style.color = sp.got.col; $('#mp-desc').textContent = sp.got.desc; }
  else { $('#mp-result').textContent = run.choosing ? 'SIAP DIPUTAR' : 'BERPUTAR...'; $('#mp-result').style.color = ''; $('#mp-desc').innerHTML = sp.rows.map((r) => `<i style="color:${r.col}">${r.short} ${Math.round((r.w / sp.rows.reduce((a, x) => a + x.w, 0)) * 100)}%</i>`).join(' · '); }
  spinBtn.disabled = !run.choosing;
  spinBtn.textContent = run.choosing ? 'PUTAR!' : sp.got ? 'JALAN...' : 'BERPUTAR';
}
// ---- formation (remembered per machine between missions) ----
function saveFormation(p) {
  state.formation = { ...(state.formation || {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [...v]])) };
  save();
}

// One fight inside the route: placement phase, then the auto-battle. Resolves with the finished battle.
async function fight(run, opts) {
  const units = liveUnits(run);
  // createBattle keeps saved cells that are still legal (ships on water, land units off it)
  const b = createBattle(run.m, units, { ...opts, hp: run.hp, od: run.od, cp: run.cp, manual: !run.auto, place: state.formation || {}, cards: run.cards });
  const place = b.place;
  run.b = b;
  setMode('place');
  $('#bt-units').dataset.key = '';
  const done = new Promise((res) => { run.endFight = res; });
  setPopText(!state.noPop);
  run.view = createBoardView($('#bt-canvas'), b, {
    place,
    onPlace: (p, info) => {
      if (info?.bad) { toast(info.bad === 'sea' ? 'KAPAL CUMA BISA DI PETAK AIR' : 'MESIN DARAT TIDAK BISA MASUK AIR'); return; }
      saveFormation(p); sfx.click(); renderPlace(run);
    },
    onEnd: (bb) => run.endFight?.(bb),
    onTick: (bb) => { if (run.auto && odReady(bb)) requestUlti(bb); renderBattle(); },
  });
  run.view.setSpeed(run.speed);
  renderPlace(run);
  if (!state.seen.board11) { state.seen.board11 = true; save(); boardTips(); }
  await new Promise((res) => { run.go = res; });
  run.go = null;
  if (bt !== run) return b;
  setMode('fight');
  applyTactic(b, run.tactic);
  run.view.start(btSfx);
  renderBattle();
  await done;
  run.endFight = null;
  for (const a of b.allies) {
    if (a.summon) continue;
    if (a.alive) run.hp[a.uid] = Math.max(1, Math.round(a.hp)); else { run.dead.add(a.uid); run.lost++; }
  }
  run.od = Math.round(b.od);
  run.cp = b.cp;
  run.aiming = null;
  return b;
}

function boardTips() {
  openSheet('CARA TEMPUR BARU', `<ul class="tips">
    <li><b>Atur posisi</b> sebelum perang: seret mesin (atau tap mesin lalu tap petak) di 3 baris biru. Posisimu diingat untuk misi berikutnya.</li>
    <li>Setelah <b>MULAI</b>, mesin bertarung sendiri: jalan ke musuh terdekat, menembak, memakai skill part saat bar energi biru penuh, dan skill ROLE tiap jeda.</li>
    <li><b>Baris depan</b> kena serangan duluan. Taruh TANKER/BRAWLER di depan, ARTILLERY/SUPPORT/MARKSMAN di belakang.</li>
    <li><b>ROLE</b> mesin ditentukan dari part yang terpasang. 2 mesin dengan role sama = <b>bonus SINERGI</b> tim.</li>
    <li><b>Kelemahan armor:</b> RINGAN lemah <i style="color:#ffd34a">KINETIK</i>, LAPIS lemah <i style="color:#ff8a3a">LEDAK</i>, BERAT lemah <i style="color:#45e3ff">ENERGI</i> (titik warna di samping HP musuh).</li>
    <li>Tugasmu saat tempur: <b>tap kartu mesin</b> saat skill ROLE-nya SIAP (manual = 25% lebih kuat), panggil <b>KOMANDO</b> (serangan udara, drop perbaikan, bom EMP) lalu tap arena, dan tekan <b>OVERDRIVE</b> di saat yang tepat. Tombol AUTO bikin semuanya jalan sendiri.</li>
    <li>Sebelum tempur pilih <b>TAKTIK</b>: SERBU, BERTAHAN, atau KILAT.</li>
    <li> Kalahkan <b>ELIT</b> atau <b>MINI BOS</b> = pilih <b>kartu</b> (5 kelangkaan, makin langka makin OP).</li></ul>
    <div class="actions"><button class="btn" data-ok>SIAP</button></div>`).querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
}

const roleChip = (r) => `<i class="role-chip" style="--c:${ROLES[r].col}">${r}</i>`;
function synergyHtml(roles) {
  const n = {};
  roles.forEach((r) => { n[r] = (n[r] || 0) + 1; });
  const syn = synergyOf(roles);
  return Object.keys(n).sort((a, z) => n[z] - n[a]).map((r) => {
    const on = syn.find((s) => s.key === r);
    const pips = Array.from({ length: Math.max(2, Math.min(3, n[r])) }, (_, i) => `<i class="${i < n[r] ? 'on' : ''}"></i>`).join('');
    return `<div class="syn ${on ? 'on' : ''}" style="--c:${ROLES[r].col}"><span class="syn-pips">${pips}</span><b>${r}</b><small>${on ? on.text : `+1 lagi: ${SYNERGY[r].text(2)}`}</small></div>`;
  }).join('');
}

function renderPlace(run) {
  const b = run.b;
  $('#bt-round').innerHTML = '<small>FASE</small><b>ATUR</b>';
  const wet = b.water?.length ? ' KAPAL & CARRIER cuma bisa di petak air, mesin darat ga bisa masuk air (hover & pesawat bebas).' : '';
  $('#bt-goal').innerHTML = `<b>ATUR POSISI</b> Seret mesin di petak biru.${wet} <em>${run.atGoal ? GOAL[b.type].text : 'Pertempuran rute.'}</em>`;
  const allies = b.allies.filter((a) => !a.summon);
  $('#bp-units').innerHTML = allies.map((a) => {
    const u = run.units.find((x) => x.id === a.uid), r = a.hp / a.hpMax;
    const pos = a.row0 === 5 ? 'DEPAN' : a.row0 === 6 ? 'TENGAH' : 'BELAKANG';
    return `<div class="bp-unit ${r < 0.35 ? 'low' : ''}" style="--c:${ROLES[a.role].col}">
      <span class="bp-face"><img alt="" src="${u ? portrait(sumU(u).by) : ''}"></span>
      <span class="bp-info"><span class="bp-top"><b>${a.name}</b></span>
        <span class="bp-meta">${roleChip(a.role)}<em class="bp-pos p${a.row0}">${pos}</em><span class="bp-cls">${a.kelas}</span></span>
        <span class="bp-hp"><i style="width:${r * 100}%"></i><em>HP ${Math.round(a.hp)}/${a.hpMax}</em></span></span></div>`;
  }).join('');
  $('#bp-syn').innerHTML = synergyHtml(allies.map((a) => a.role));
  $('#bp-tac').innerHTML = `<small>TAKTIK TEMPUR</small><div>${Object.entries(TACTICS).map(([k, T]) => `<button class="tac ${run.tactic === k ? 'on' : ''}" data-tac="${k}" style="--c:${T.col}"><span class="tac-h">${hi(k)}<b>${T.name}</b></span><span>${T.desc}</span></button>`).join('')}</div>`;
  $('#bp-cards').innerHTML = run.cards.length ? run.cards.map(cardChip).join('') : '<small class="dim">Belum ada kartu. Kalahkan ELIT atau MINI BOS untuk memilih kartu.</small>';
}
$('#bp-go').addEventListener('click', () => { if (bt?.go) { sfx.click(); bt.go(); } });
$('#bp-reset').addEventListener('click', () => {
  if (!bt?.b || !bt.go) return;
  bt.view.setPlace(defaultPlace(liveUnits(bt), bt.b.type, bt.b.water));
});

function renderBattle() {
  const run = bt;
  if (!run?.b || btScreen().dataset.mode !== 'fight') return;
  const { b } = run;
  const left = Math.ceil(timeLeft(b));
  $('#bt-round').innerHTML = `<small>GEL ${b.wave}/${b.waveN}</small><b>${left}s</b>`;
  const obj = b.foes.find((f) => (f.obj || f.boss) && (f.alive || b.wave === b.waveN));
  const last = b.wave === b.waveN;
  if (run.inf) {
    const cleared = b.wave - 1;
    if (cleared >= INF_STEP && cleared % INF_STEP === 0 && run.msShown !== cleared) { run.msShown = cleared; toast(`GELOMBANG ${cleared} TEMBUS! HADIAH KEKUMPUL`); sfx.coin(); }
    // progress bar: the 10 waves up to the next reward, the current one filling as its enemies fall
    const alive = b.foes.filter((f) => f.alive && !f.summon).length;
    if (run.barWave !== b.wave) { run.barWave = b.wave; run.barTotal = Math.max(1, alive); }
    run.barTotal = Math.max(run.barTotal, alive);
    const frac = 1 - alive / run.barTotal, base = Math.floor((b.wave - 1) / INF_STEP) * INF_STEP;
    const segs = Array.from({ length: INF_STEP }, (_, i) => {
      const w = base + i + 1;
      const cls = `${w < b.wave ? 'done' : w === b.wave ? 'cur' : ''}${w % 10 === 0 ? ' boss' : w % 5 === 0 ? ' mini' : ''}`;
      return `<i class="${cls}"${w === b.wave ? ` style="--p:${Math.round(frac * 100)}%"` : ''}></i>`;
    }).join('');
    const html = `<div class="inf-prog"><div class="inf-prog-h"><b>∞ ${b.score}</b><span>GEL ${b.wave}</span><small>${b.kills} hancur</small><em>${obj?.alive && obj.boss ? `${obj.name} ${Math.round(obj.hp)}/${obj.hpMax}` : `HADIAH GEL ${base + INF_STEP}`}</em></div><div class="inf-seg">${segs}</div></div>`;
    // onTick runs every sim step: only touch the DOM when something changed
    if (run.goalHtml !== html) { run.goalHtml = html; $('#bt-goal').innerHTML = html; }
  } else {
  const what = run.atGoal && b.wave === 1 ? GOAL[b.type].text : obj?.boss ? `Kalahkan ${obj.name}!` : last ? 'Gelombang terakhir. Habisi semuanya.' : `Habisi gelombang ${b.wave}. Gelombang berikutnya langsung datang, HP ga dipulihin.`;
  $('#bt-goal').innerHTML = `<b>${run.atGoal ? 'TUJUAN' : 'KONTAK'}</b> ${what}${obj ? ` <em>${obj.alive ? `${obj.name} ${Math.round(obj.hp)}/${obj.hpMax}` : `${obj.name} HANCUR`}</em>` : ''}`;
  }
  const allies = b.allies.filter((a) => !a.summon);
  const box = $('#bt-units');
  const key = allies.map((a) => a.uid).join('|');
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = allies.map((a) => {
      const u = run.units.find((x) => x.id === a.uid);
      return `<button class="bu" data-cast="${a.id}" style="--c:${ROLES[a.role].col}">
        <span class="bu-face"><img alt="" src="${u ? portrait(sumU(u).by) : ''}"><i class="bu-cd"></i><em class="bu-tap">TAP!</em></span>
        <span class="bu-main"><span class="bu-top"><b>${a.name}</b><small class="bu-hpn"></small></span>
        <span class="bu-hp"><i></i></span><span class="bu-en"><i></i></span>
        <span class="bu-skill"><i>${a.role}</i><span class="bu-sk">${ROLES[a.role].active}</span><em class="bu-rt"></em></span></span></button>`;
    }).join('');
  }
  for (const a of allies) {
    const el = box.querySelector(`[data-cast="${a.id}"]`);
    if (!el) continue;
    const r = a.hp / a.hpMax;
    const sk = a.skills[a.next % (a.skills.length || 1)];
    const er = sk ? Math.min(1, a.energy / skillCost(sk)) : 0;
    const cd = ROLES[a.role].cd * (a.cdK || 1);
    const ready = a.alive && a.roleT <= 0;
    el.classList.toggle('dead', !a.alive);
    el.classList.toggle('ready', ready && !run.auto);
    el.classList.toggle('low', a.alive && r < 0.35);
    el.disabled = !ready || run.auto;
    const hp = el.querySelector('.bu-hp i'); hp.style.width = `${r * 100}%`;
    el.querySelector('.bu-hpn').textContent = a.alive ? Math.round(a.hp) : 'HANCUR';
    el.querySelector('.bu-en i').style.width = `${er * 100}%`;
    el.querySelector('.bu-cd').style.height = `${a.alive ? Math.min(1, a.roleT / cd) * 100 : 100}%`;
    el.querySelector('.bu-skill').style.setProperty('--p', `${a.alive ? (1 - Math.min(1, a.roleT / cd)) * 100 : 0}%`);
    el.querySelector('.bu-rt').textContent = !a.alive ? '-' : ready ? (run.auto ? 'AUTO' : 'SIAP!') : `${Math.ceil(a.roleT)}s`;
  }
  // commander call-ins
  const cp = b.cp, sup = $('#bt-sup');
  if (!sup.firstChild) sup.innerHTML = `<div class="cp"><small>KOMANDO</small><span class="cp-pips">${Array.from({ length: CP_MAX }, () => '<i></i>').join('')}</span></div>` +
    Object.entries(SUPPORT).map(([k, S]) => `<button class="sup" data-sup="${k}" style="--c:${S.col}"><span class="sup-h">${hi(k)}<b>${S.short}</b></span><span class="sup-cost">${'<i></i>'.repeat(S.cost)}</span></button>`).join('');
  sup.querySelectorAll('.cp-pips i').forEach((p, i) => { p.className = cp >= i + 1 ? 'on' : cp > i ? 'half' : ''; });
  sup.querySelectorAll('[data-sup]').forEach((x) => { x.disabled = b.over || cp < SUPPORT[x.dataset.sup].cost; x.classList.toggle('aim', run.aiming === x.dataset.sup); });
  const odPct = Math.round((b.od / OD_MAX) * 100);
  $('#bt-od').innerHTML = `<div class="od-bar ${odReady(b) ? 'full' : ''}"><i style="width:${odPct}%"></i><span>${hi('bolt')}<b class="od-full">OVERDRIVE</b><b class="od-short">OD</b> ${odPct}%</span></div>
    <button class="od-btn" data-od ${odReady(b) && !b.over ? '' : 'disabled'}>LEPAS!</button>`;
  $('#bt-auto').classList.toggle('on', run.auto);
  $('#bt-auto').textContent = run.auto ? 'AUTO ON' : 'AUTO';
  $('#bt-speed').textContent = `x${run.speed}`;
}
document.addEventListener('click', (e) => {
  const run = bt;
  if (!run?.b) return;
  const tac = e.target.closest('[data-tac]');
  if (tac) { sfx.click(); run.tactic = tac.dataset.tac; state.tactic = run.tactic; save(); renderPlace(run); return; }
  const cast = e.target.closest('[data-cast]');
  if (cast) { if (requestRole(run.b, cast.dataset.cast)) { sfx.click(); renderBattle(); } return; }
  const sp = e.target.closest('[data-sup]');
  if (sp) {
    const k = sp.dataset.sup, S = SUPPORT[k];
    sfx.click();
    if (run.aiming === k) { run.aiming = null; run.view.aim(null); renderBattle(); return; }
    if (run.b.cp < S.cost) return;
    run.aiming = k;
    run.view.aim(k, S.r, S.col, (x, y) => { run.aiming = null; if (requestSupport(run.b, k, x, y)) sfx.click(); renderBattle(); });
    toast(`${S.name}: TAP AREA DI ARENA`);
    renderBattle();
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-od]') || !bt?.b) return;
  if (!odReady(bt.b)) return;
  sfx.click();
  requestUlti(bt.b);
  renderBattle();
});

// Card chip (route panel / placement): coloured by rarity.
const cardChip = (k) => `<span class="card-chip" style="--c:${TIER[CARDS[k].tier].color}" title="${CARDS[k].desc}">${CARDS[k].name}</span>`;
// After an ELITE or MINI BOS fight: pick 1 of 3 cards (lasts until the mission ends).
function pickCard(run, kind) {
  const keys = drawCards(run.cards, kind);
  if (!keys.length) return Promise.resolve(null);
  const best = Math.max(...keys.map((k) => TIER[CARDS[k].tier].rank));
  return new Promise((res) => {
    const body = openSheet(kind === 'mini' ? 'HADIAH MINI BOS · PILIH KARTU' : 'HADIAH ELIT · PILIH KARTU', `<p>Berlaku sampai misi ini selesai. Makin langka, makin OP.</p>
      <div class="card-pick">${keys.map((k) => { const C = CARDS[k], T = TIER[C.tier]; return `<button class="cpk r${T.rank}" data-buff="${k}" style="--c:${T.color}"><small>${T.label}</small><b>${C.name}</b><span>${C.desc}</span></button>`; }).join('')}</div>`);
    sheetLocked = true;
    $('#sheet-x').style.visibility = 'hidden';
    if (best >= TIER.LEGENDA.rank) { const t = TIER[CARD_TIERS.find((x) => TIER[x].rank === best)]; fx.rarity(best, t.color, `KARTU ${t.label}!`, null); }
    let picked = false;
    body.querySelectorAll('[data-buff]').forEach((x) => {
      x.onclick = (ev) => {
        ev.stopPropagation();
        if (picked) return;
        picked = true;
        sfx.done();
        sheetLocked = false;
        $('#sheet-x').style.visibility = '';
        sheetClose = null;
        closeSheet();
        const k = x.dataset.buff;
        if (CARDS[k].instant) for (const u of liveUnits(run)) run.hp[u.id] = Math.min(run.max[u.id], run.hp[u.id] + Math.round(run.max[u.id] * 0.4));
        else run.cards.push(k);
        res(k);
      };
    });
  });
}

$('#bt-auto').addEventListener('click', () => {
  if (!bt) return;
  sfx.click();
  bt.auto = !bt.auto;
  state.auto = bt.auto;
  if (bt.b) bt.b.manual = !bt.auto;
  save();
  renderBattle();
});
$('#bt-speed').addEventListener('click', () => {
  if (!bt) return;
  sfx.click();
  bt.speed = bt.speed === 1 ? 2 : bt.speed === 2 ? 3 : 1;
  state.btSpeed = bt.speed;
  save();
  bt.view?.setSpeed(bt.speed);
  renderBattle();
});
function quitSheet() {
  if (!bt || bt.done) return;
  sfx.click();
  if (bt.inf) {
    const run = bt;
    const ib = openSheet('AKHIRI RUN?', `<p>Run berhenti di sini. <b>Poin yang udah dikumpulin tetap dihitung</b> (skor ${run.b?.score || 0}).</p>
      <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>AKHIRI</button></div>`);
    ib.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
    ib.querySelector('[data-flee]').onclick = () => { const b = run.b; go('infinite'); finishInfinite(run, b); };
    return;
  }
  const body = openSheet('KABUR DARI MISI?', `<p>Kalau kabur, misi dihitung gagal: <b>${bt.m.cost} energi hangus</b>, loot rute hilang, dan tidak dapat hadiah apa pun.</p>
    <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>KABUR</button></div>`);
  body.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-flee]').onclick = () => { sfx.lose(); go('misi'); };
}
$('#bt-quit').addEventListener('click', quitSheet);
$('#mp-quit').addEventListener('click', quitSheet);

function endBattleScreen() {
  if (!bt) return;
  const run = bt;
  bt = null;
  run.view?.destroy();
  run.mapView?.destroy();
  run.go?.();
  run.endFight?.(run.b);
  run.pick?.();
}

// Passive bonus of one unit for coin or exp (class passive + pilot passive).
function bonusPct(s, what) {
  let p = 0;
  if (s.passive && (s.passive.what === what || s.passive.what === 'luck')) p += s.passive.pct;
  const pil = pilotPassive(s.by.pilot);
  if (pil && pil.key === what) p += pil.pct;
  return p;
}

// b = the objective battle (null if the squad fell on the route).
function finishRun(run, b) {
  const { m } = run;
  run.done = true;
  const units = run.units.map((u) => unitById(u.id)).filter(Boolean);
  const win = !!b?.win;
  const hpNow = run.units.reduce((s, u) => s + (run.dead.has(u.id) ? 0 : run.hp[u.id]), 0);
  const hpMax = run.units.reduce((s, u) => s + run.max[u.id], 0);
  const stars = win ? 1 + (run.lost === 0 ? 1 : 0) + (hpNow / hpMax >= 0.5 ? 1 : 0) : 0;
  const first = win && !state.stars[m.id];
  const sums = units.map(sumU);
  tickDaily();
  let coin = 0, diamond = 0, daily = 0, drop = null, sold = 0, loot = 0;
  const coinPct = Math.min(CAP.coin, sums.reduce((a, s) => a + bonusPct(s, 'coin'), 0));
  if (win) {
    loot = run.loot.coin;
    coin = Math.round(m.coin * (first ? 2 : 1) * (1 + coinPct / 100)) + loot;
    if (first) diamond += m.firstDiamond;
    if (state.daily.wins < DAILY_WIN_COUNT) { state.daily.wins++; daily = DAILY_WIN_DIAMOND; diamond += daily; }
    const sure = first && m.kind !== 'normal';
    if (sure || rand() < m.drop + run.loot.drop) {
      const id = openChest(sure ? DROPS.good : DROPS.junk, 1, 0).ids[0];
      drop = id;
      if (state.inv.length < INV_MAX) state.inv.push({ uid: newUid(), id });
      else { sold = SCRAP[ITEM[id].tier]; coin += sold; }
    }
    state.stars[m.id] = Math.max(state.stars[m.id] || 0, stars);
  }
  state.coin += coin;
  state.diamond += diamond;
  const lines = units.map((u, k) => {
    const expPct = Math.min(CAP.exp, bonusPct(sums[k], 'exp'));
    const gain = Math.round((win ? m.exp : m.exp * 0.3) * (1 + expPct / 100));
    const lv0 = u.lv;
    addExp(u, gain);
    return `<div><span>${u.name}</span><span>+${gain} EXP${u.lv > lv0 ? ` <span class="up">LV ${lv0}→${u.lv}!</span>` : ''}</span></div>`;
  });
  const unlockHint = state.unlocked < SLOTS && first && clearedCount() === SLOT_UNLOCK[state.unlocked].need;
  save();
  renderTop();

  const d = drop && ITEM[drop];
  const body = openSheet(`MISI ${m.id} · ${win ? 'BERHASIL' : 'GAGAL'}`, `<div class="result" data-res></div>
    ${win ? `<div class="res-stars">${starStr(stars)}</div>` : `<p style="text-align:center">${b && b.allies.some((a) => a.alive && !a.summon) ? 'Waktu habis.' : 'Skuadmu dipukul mundur.'} Naikkan level, ganti part di GUDANG, atau buka peti di TOKO.</p>`}
    <div class="loot">
      ${win ? `<div><span>KOIN${first ? ' (PERTAMA x2)' : ''}${coinPct ? ` · PASIF +${coinPct}%` : ''}</span><b>${IC.coin}+${coin - loot - sold}</b></div>` : ''}
      ${loot ? `<div><span>LOOT RUTE</span><b>${IC.coin}+${loot}</b></div>` : ''}
      ${first ? `<div><span>DIAMOND MISI PERTAMA</span><b>${IC.gem}+${m.firstDiamond}</b></div>` : ''}
      ${daily ? `<div><span>BONUS HARIAN ${state.daily.wins}/${DAILY_WIN_COUNT}</span><b>${IC.gem}+${daily}</b></div>` : ''}
      ${d ? `<div class="drop" style="--c:${TC(d.tier)}"><span>PART: ${d.short} · ${TIER[d.tier].label}${sold ? ` (GUDANG PENUH, DIJUAL +${sold})` : ''}</span><b>${SLOT_TITLE[d.slot]}</b></div>` : ''}
      ${lines.join('')}
    </div>
    <div class="actions"><button class="btn btn-ghost" data-back>KE MISI</button><button class="btn" data-again>ULANGI<small>${IC.bolt} ${m.cost}</small></button></div>`);
  px(body.querySelector('[data-res]'), win ? 'MENANG!' : 'GAGAL...', { scale: 6, color: win ? '#5bff9b' : '#ff6b6b' });
  if (win) { sfx.done(); fx.rarity(d ? Math.max(3, TIER[d.tier].rank) : 3, '#5bff9b', 'MENANG!', null); } else sfx.lose();
  body.querySelector('[data-back]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); sheetClose = null; startBattle(m.i); };
  sheetClose = () => {
    if (screen === 'tempur') go('misi');
    if (unlockHint) toast(`SLOT ${state.unlocked + 1} BISA DIBUKA DI MENU SKUAD!`);
  };
}

// ---------------------------------------------------------------- toko (chests)
const CHEST_LOOK = {
  aks: { body: '#4b2585', trim: '#ffd36b', glow: '#c27dff' },
  pilot: { body: '#174a5c', trim: '#bff6ff', glow: '#45e3ff' },
  aksk: { body: '#6b4a2a', trim: '#a3acb3', glow: '#ffd36b' },
};
// 20x16 pixel chest; `open` lifts the lid and shows the glow.
function drawChest(cv, key, open = false) {
  const L = CHEST_LOOK[key];
  cv.width = 20; cv.height = 16;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, 20, 16);
  c.fillStyle = '#00000066'; c.fillRect(2, 14, 17, 2);
  if (open) { c.fillStyle = L.glow; c.fillRect(4, 3, 12, 5); c.fillStyle = '#ffffff'; c.fillRect(7, 4, 6, 2); }
  c.fillStyle = L.body; c.fillRect(2, 8, 16, 7);
  c.fillStyle = L.trim; c.fillRect(2, 8, 16, 1); c.fillRect(2, 14, 16, 1); c.fillRect(2, 8, 1, 7); c.fillRect(17, 8, 1, 7);
  c.fillRect(9, 9, 2, 3);
  const ly = open ? 0 : 3;
  c.fillStyle = L.body; c.fillRect(2, ly + 1, 16, 4);
  c.fillStyle = L.trim; c.fillRect(2, ly, 16, 1); c.fillRect(2, ly + 4, 16, 1); c.fillRect(2, ly, 1, 5); c.fillRect(17, ly, 1, 5); c.fillRect(8, ly + 3, 4, 2);
}
const priceTag = (c, n) => `${c.cur === 'coin' ? IC.coin : IC.gem}${n}`;

function renderShop() {
  const shop = $('#shop');
  shop.innerHTML = Object.values(CHESTS).map((c) => `<div class="chest-card" style="--c:${CHEST_LOOK[c.key].glow}">
      <canvas class="chest-ico px" data-chest="${c.key}"></canvas>
      <div class="meta"><b>${c.title}</b><p>${c.desc}</p>
        <div class="chest-foot"><button class="link" data-odds="${c.key}">LIHAT PELUANG</button>${c.pity ? `<small>LEGENDA+ PASTI DALAM ${c.pity - (state.pity[c.key] || 0)}x</small>` : ''}</div></div>
      <div class="buy"><button class="u-act" data-buy="${c.key}:1">x1<small>${priceTag(c, c.one)}</small></button><button class="u-act" data-buy="${c.key}:10">x10<small>${priceTag(c, c.ten)}</small></button></div>
    </div>`).join('') + `<div class="chest-card" style="--c:#ffd34a"><div class="chest-ico bolt-ico"></div><div class="meta"><b>ISI ULANG ENERGI</b><p>+${REFILL.energy} energi untuk ${REFILL.diamond} diamond. Maks ${REFILL.perDay}x sehari.</p></div><div class="buy"><button class="u-act" id="shop-energy">ISI<small>${IC.gem}${REFILL.diamond}</small></button></div></div>
    <p class="note">GUDANG ${state.inv.length}/${INV_MAX}. Pasang aksesoris di kartu mesin: 3 slot (ATAS, BELAKANG, SISI), langsung keliatan di modelnya. Part mesin baru? Rampas dari medan perang di MISI.</p>`;
  for (const cv of shop.querySelectorAll('[data-chest]')) drawChest(cv, cv.dataset.chest);
  shop.querySelector('.bolt-ico').append(boltIcon());
  $('#shop-energy').onclick = () => { sfx.click(); energySheet(); };
}
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-odds]');
  if (o) {
    sfx.click();
    const c = CHESTS[o.dataset.odds];
    openSheet(`PELUANG · ${c.title}`, `<ul class="odds-list">${Object.entries(c.odds).map(([k, p]) => `<li style="--c:${TC(k)}"><span class="tier-chip" style="--tier-bg:${TC(k)};--tier-ink:#0b1016">${TIER[k].label}</span><span>${c.slots.length > 1 ? 'aksesoris acak' : 'pilot acak'}</span><em>${p}%</em></li>`).join('')}</ul>
      <p class="note">${c.pity ? `Tiap buka 10x, minimal 1 EPIK. Kalau ${c.pity} kali berturut-turut belum dapat LEGENDA ke atas, yang ke-${c.pity} pasti LEGENDA+.` : 'Tanpa jaminan rarity.'}</p>`);
    return;
  }
  const b = e.target.closest('[data-buy]');
  if (b) { sfx.click(); const [k, n] = b.dataset.buy.split(':'); buyChest(CHESTS[k], Number(n)); }
});

function buyChest(c, n) {
  const cost = n === 10 ? c.ten : c.one;
  const have = c.cur === 'coin' ? state.coin : state.diamond;
  if (have < cost) return toast(c.cur === 'coin' ? `KOIN KURANG · BUTUH ${cost}` : `DIAMOND KURANG · BUTUH ${cost}`);
  if (state.inv.length + n > INV_MAX) return toast(`GUDANG PENUH (${state.inv.length}/${INV_MAX}) · JUAL PART DULU`);
  // Decide and save first: closing the app mid-animation can't change the result.
  if (c.cur === 'coin') state.coin -= cost; else state.diamond -= cost;
  const r = openChest(c, n, state.pity[c.key] || 0);
  if (c.pity) state.pity[c.key] = r.pity;
  const got = r.ids.map((id) => ({ uid: newUid(), id }));
  state.inv.push(...got);
  if (state.autoAcc && c.key !== 'pilot') { const m = autoMerge(); const [n, coin] = autoSell('RONGSOK'); if (m || n) setTimeout(() => toast(`OTOMATIS: ${m} DIGABUNG · ${n} RONGSOK DIJUAL +${coin}`), 2500); }
  save();
  renderTop();
  chestReveal(c, got);
}

async function chestReveal(c, got) {
  const best = got.reduce((a, x) => (TIER[ITEM[x.id].tier].rank > TIER[ITEM[a.id].tier].rank ? x : a), got[0]);
  const bt2 = TIER[ITEM[best.id].tier];
  const body = openSheet(`${c.title} · x${got.length}`, `<div class="chest-stage"><canvas class="chest-big px"></canvas><small>TAP PETI UNTUK BUKA</small></div>
    <ul class="inv-grid drop-grid" hidden></ul>
    <div class="actions" hidden><button class="btn btn-ghost" data-gudang>LIHAT GUDANG</button><button class="btn" data-ok>OKE</button></div>`);
  sheetLocked = true;
  const cv = body.querySelector('canvas');
  const stage = body.querySelector('.chest-stage');
  drawChest(cv, c.key);
  stage.style.setProperty('--c', bt2.color);
  await new Promise((res) => { stage.onclick = res; setTimeout(res, 1600); });
  stage.onclick = null;
  stage.querySelector('small').textContent = '';
  // the chest rattles longer the rarer the best drop is
  for (let k = 0; k < 2 + Math.min(3, Math.floor(bt2.rank / 2)); k++) {
    stage.classList.remove('rattle'); void stage.offsetWidth; stage.classList.add('rattle');
    beep(200 + k * 60, 0.06, { vol: 0.03 });
    await sleep(state.fast ? 90 : 260);
  }
  drawChest(cv, c.key, true);
  stage.classList.add('opened');
  sfx.land(bt2.rank);
  const r = stage.getBoundingClientRect();
  fx.rarity(bt2.rank, bt2.color, `${bt2.label}!`, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, `${SLOT_TITLE[ITEM[best.id].slot]} · ${ITEM[best.id].name.toUpperCase()}`);
  await sleep(state.fast ? 200 : 500 + bt2.rank * 150);
  const grid = body.querySelector('.drop-grid');
  grid.hidden = false;
  for (const x of got) {
    const li = itemTile(x);
    li.classList.add('pop');
    grid.append(li);
    if (got.length > 1) { beep(500 + TIER[ITEM[x.id].tier].rank * 120, 0.05, { vol: 0.025 }); await sleep(state.fast ? 30 : 110); }
  }
  body.querySelector('.actions').hidden = false;
  sheetLocked = false;
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); if (screen === 'toko') renderShop(); };
  body.querySelector('[data-gudang]').onclick = () => { sfx.click(); kTab = 'gudang'; go('koleksi'); };
}

// ---------------------------------------------------------------- online (v1.3): leaderboard + chat
const escH = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const errText = (e) => (e?.message === 'offline' ? 'Fitur online belum aktif.' : /fetch|network/i.test(e?.message || '') ? 'Gagal konek. Cek internet.' : e?.message || 'Gagal.');
function needOnline() { if (onlineReady()) return true; toast('FITUR ONLINE BELUM AKTIF'); return false; }
// make sure this device has a nickname, asking for one the first time
async function ensureName() {
  const p = await myProfile();
  if (p) return p;
  return new Promise((res) => {
    const body = openSheet('NAMA KOMANDAN', `<p>Nama ini tampil di <b>leaderboard</b> dan <b>chat</b>. 3-16 huruf/angka.</p>
      <input class="name-in" maxlength="16" autocomplete="off" spellcheck="false" placeholder="NAMA KOMANDAN">
      <p class="note" data-err></p>
      <div class="actions"><button class="btn" data-ok>SIMPAN</button></div>`, () => res(null));
    const input = body.querySelector('input'), err = body.querySelector('[data-err]');
    input.focus();
    body.querySelector('[data-ok]').onclick = async () => {
      if (!NAME_RE.test(input.value.trim())) { err.textContent = 'Nama 3-16 huruf/angka (boleh spasi, titik, strip).'; return; }
      err.textContent = 'Menyimpan...';
      try { const p2 = await setName(input.value); if (state.avatar && !p2.avatar) setAvatar(state.avatar).catch(() => {}); sheetClose = null; closeSheet(); toast(`HALO, ${p2.name}!`); res(p2); } catch (e) { err.textContent = errText(e); }
    };
  });
}
// after a MODE INFINITE run: post the score (the server keeps the best of the week)
async function sendScore(r, box) {
  if (!onlineReady() || !box) return;
  const post = async () => {
    box.innerHTML = '<small>MENGIRIM SKOR...</small>';
    try { const rank = await submitScore({ ...r, power: squadPower() }); box.innerHTML = `<b>PERINGKAT MINGGU INI #${rank}</b><button class="u-act" data-lb>LIHAT</button>`; }
    catch (e) { box.innerHTML = `<small>SKOR GAGAL DIKIRIM: ${escH(errText(e))}</small>`; }
  };
  try {
    if (await myProfile()) return post();
    box.innerHTML = '<small>Mau masuk LEADERBOARD mingguan?</small><button class="u-act" data-join>IKUT</button>';
    box.querySelector('[data-join]').onclick = async () => {
      sfx.click();
      const I = infWeek();
      // the name sheet replaces the result sheet: keep its "leave the battle" step and run it once the name sheet closes
      const back = sheetClose;
      sheetClose = null;
      const p = await ensureName();
      back?.();
      // send this week's best instead
      if (p) {
        const rank = await submitScore({ score: I.weekBest, wave: I.weekWave, kills: I.weekKills || 0, power: squadPower() }).catch(() => null);
        toast(rank ? `SKOR TERKIRIM · PERINGKAT #${rank}` : 'SKOR GAGAL DIKIRIM');
        if (screen === 'infinite') renderInfScreen();
      }
    };
  } catch (e) { box.innerHTML = `<small>${escH(errText(e))}</small>`; }
}

// the prize list shown on the INFINITE screen and the leaderboard
function prizeTable() {
  const rows = LB_REWARDS.map((r) => `<div class="pz-row ${r.to <= 3 ? 'top' : r.to <= 10 ? 'mid' : ''}"><i>${r.from === r.to ? `#${r.from}` : `#${r.from}-${r.to}`}</i><b>${IC.gem} ${r.diamond}</b>${r.perk ? `<small>${r.perk}</small>` : ''}</div>`).join('');
  return `<details class="pz"><summary>HADIAH MINGGUAN · TOP 30</summary>${rows}<p class="note">Peringkat final dihitung Senin 00:00 WIB. Diamond diklaim otomatis pas lu buka game minggu depannya (paling lama 4 minggu).</p></details>`;
}
// collect TOP 30 prizes from finished weeks (once per week, checked by the server)
async function checkPrizes() {
  if (!onlineReady() || !cachedProfile()) return;
  let got;
  try { got = await claimRewards(); } catch { return; }
  if (!got?.length) return;
  let dia = 0;
  const lines = got.map((g) => { const p = lbPrize(g.rank); dia += p?.diamond || 0; return `<div><span>${escH(g.week)} · PERINGKAT #${g.rank}</span><b>${IC.gem}+${p?.diamond || 0}</b></div>${p?.perk ? `<p class="note">${p.perk}. Atmin bakal ngabarin lewat chat.</p>` : ''}`; }).join('');
  state.diamond += dia;
  save(); renderTop();
  const body = openSheet('HADIAH LEADERBOARD', `<div class="result" data-res></div><div class="loot">${lines}</div><div class="actions"><button class="btn" data-ok>MANTAP</button></div>`);
  px(body.querySelector('[data-res]'), `+${dia}`, { scale: 6, color: '#45e3ff' });
  sfx.done(); fx.rarity(4, '#45e3ff', `+${dia} DIAMOND`, null);
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
}

async function lbSheet() {
  if (!needOnline()) return;
  const body = openSheet('LEADERBOARD MINGGUAN', `<p class="lb-head">MODE INFINITE · ${weekId()} · reset tiap Senin 00:00 WIB.</p>${prizeTable()}<div class="lb" data-lb-list><small>MEMUAT...</small></div>
    <div class="actions"><button class="btn btn-ghost" data-name>GANTI NAMA</button><button class="btn" data-chat>CHAT</button></div>`);
  body.querySelector('[data-name]').onclick = async () => { sfx.click(); const p = await myProfile().catch(() => null); if (p) { await renameSheet(p); } else await ensureName(); lbSheet(); };
  try {
    const rows = await leaderboard(50), me = myId();
    const list = body.querySelector('[data-lb-list]');
    if (!list) return;
    list.innerHTML = rows.length ? rows.map((r, i) => lbRowHtml(r, i + 1, me)).join('')
      : '<small>Belum ada skor minggu ini. Jadi yang pertama!</small>';
  } catch (e) { const l = body.querySelector('[data-lb-list]'); if (l) l.innerHTML = `<small>${escH(errText(e))}</small>`; }
}
function renameSheet(p) {
  return new Promise((res) => {
    const body = openSheet('GANTI NAMA', `<input class="name-in" maxlength="16" autocomplete="off" spellcheck="false" value="${escH(p.name)}"><p class="note" data-err></p><div class="actions"><button class="btn" data-ok>SIMPAN</button></div>`, () => res());
    const input = body.querySelector('input'), err = body.querySelector('[data-err]');
    body.querySelector('[data-ok]').onclick = async () => {
      try { await setName(input.value); sheetClose = null; closeSheet(); res(); } catch (e) { err.textContent = errText(e); }
    };
  });
}

// global chat: polls every 4 s while open
let chatTimer = null;
async function chatSheet(draft = '') {
  if (!needOnline()) return;
  clearInterval(chatTimer);
  const body = openSheet('CHAT PEMAIN', `<div class="chat" data-chat-list><small>MEMUAT...</small></div>
    <div class="chat-in"><input maxlength="200" autocomplete="off" placeholder="Tulis pesan..." data-chat-in><button class="btn" data-chat-send>KIRIM</button></div>
    <p class="note" data-chat-err>Sopan ya. Pesan kasar disensor, spam dibatasi. Tap ⚑ buat lapor.</p>`, () => clearInterval(chatTimer));
  const list = body.querySelector('[data-chat-list]'), input = body.querySelector('[data-chat-in]'), err = body.querySelector('[data-chat-err]');
  input.value = draft;
  let last = 0;
  const me = () => myId();
  const add = (rows, first) => {
    if (first) list.innerHTML = '';
    const stick = list.scrollTop + list.clientHeight >= list.scrollHeight - 30;
    for (const m of rows) {
      if (m.id <= last) continue;
      last = m.id;
      const t = new Date(m.created_at);
      const el = document.createElement('div');
      el.className = `msg ${m.user_id === me() ? 'me' : ''}`;
      el.innerHTML = `${avaHtml(m.profiles?.name, m.profiles?.avatar, 'msg-ava')}<b>${escH(m.profiles?.name || '???')}</b><small>${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}</small><button class="msg-rep" title="Lapor" data-rep="${m.id}">⚑</button><p>${escH(cleanText(m.body))}</p>`;
      list.append(el);
    }
    if (first && !rows.length) list.innerHTML = '<small>Belum ada pesan. Sapa yang lain!</small>';
    if (last) { localStorage.setItem(CHAT_SEEN, last); setBadge(0); }
    if (stick || first) list.scrollTop = list.scrollHeight;
  };
  const poll = async () => {
    if (!document.body.contains(list)) return clearInterval(chatTimer);
    try { add(await chatFetch(last), false); } catch { /* try again next tick */ }
  };
  try { add(await chatFetch(0), true); } catch (e) { list.innerHTML = `<small>${escH(errText(e))}</small>`; return; }
  chatTimer = setInterval(poll, 4000);
  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    try {
      if (!(await ensureNameKeepChat())) return;
      await chatSend(text);
      input.value = ''; err.textContent = '';
      await poll();
    } catch (e) { err.textContent = errText(e); }
  };
  // asking for a name replaces this sheet, so reopen the chat afterwards
  async function ensureNameKeepChat() {
    if (await myProfile()) return true;
    clearInterval(chatTimer);
    const p = await ensureName();
    chatSheet(input.value);
    if (p) toast('SEKARANG LU BISA CHAT');
    return false;
  }
  body.querySelector('[data-chat-send]').onclick = () => { sfx.click(); send(); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  list.addEventListener('click', async (e) => {
    const r = e.target.closest('[data-rep]');
    if (!r || !confirm('Laporkan pesan ini?')) return;
    try { if (await myProfile()) { await chatReport(Number(r.dataset.rep)); toast('PESAN DILAPORKAN'); } else toast('BIKIN NAMA DULU BUAT LAPOR'); } catch (e2) { toast(errText(e2)); }
  });
}
// floating chat button: badge with messages from others since the chat was last opened
const CHAT_SEEN = 'bmt.chatSeen';
function setBadge(n) { for (const b of $$('.chat-badge')) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } }
async function pollUnread() {
  if (!onlineReady() || document.hidden || document.querySelector('[data-chat-list]')) return;
  try {
    const seen = Number(localStorage.getItem(CHAT_SEEN) || 0), me = myId();
    const rows = await chatFetch(seen);
    setBadge(rows.filter((m) => m.user_id !== me).length);
  } catch { /* offline: try later */ }
}
if (onlineReady()) { setTimeout(pollUnread, 3000); setInterval(pollUnread, 20000); }

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-lb]')) { sfx.click(); lbSheet(); }
  else if (e.target.closest('[data-chat]')) { sfx.click(); chatSheet(); }
});

// ---------------------------------------------------------------- avatars (v1.5): photos shrunk to 32x32 pixel art
const AVA_RE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
// a player's picture, or their initial on a tile when they have none
function avaHtml(name, src, cls = 'ava') {
  return src && AVA_RE.test(src) ? `<img class="${cls} px-img" src="${src}" alt="">` : `<span class="${cls} ava-ini">${escH(String(name || '?')[0].toUpperCase())}</span>`;
}
const myAvatar = () => (onlineReady() && cachedProfile()?.avatar) || state.avatar || null;
// crop the middle square of a photo, shrink it to size x size and flatten the colours into a pixel-art look
async function photoToPixel(file, size = 32) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  let src = document.createElement('canvas');
  src.width = src.height = 128;
  src.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
  const out = document.createElement('canvas');
  out.width = out.height = size;
  const g = out.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, size, size);
  const d = g.getImageData(0, 0, size, size);
  for (let i = 0; i < d.data.length; i += 4) for (let c = 0; c < 3; c++) d.data[i + c] = Math.min(255, Math.round(d.data[i + c] / 36) * 36);
  g.putImageData(d, 0, 0);
  const url = out.toDataURL('image/png');
  return url.length > 7800 && size > 16 ? photoToPixel(file, size - 8) : url;
}
function ppSheet() {
  let pick = myAvatar();
  const name = cachedProfile()?.name || 'KOMANDAN';
  const body = openSheet('FOTO PROFIL', `<div class="pp-prev" data-pp-prev></div>
    <p class="note">Foto dipotong kotak terus diubah jadi <b>pixel 32x32</b> biar nyatu sama game. ${onlineReady() && cachedProfile() ? 'Keliatan sama pemain lain di chat, diskusi, dan leaderboard.' : 'Main offline: foto cuma kesimpen di HP ini.'}</p>
    <p class="note" data-pp-err></p>
    <input type="file" accept="image/*" data-pp-file hidden>
    <div class="actions"><button class="btn btn-ghost" data-pp-del>HAPUS</button><button class="btn btn-ghost" data-pp-pick>PILIH FOTO</button><button class="btn" data-pp-ok>SIMPAN</button></div>`);
  const prev = body.querySelector('[data-pp-prev]'), err = body.querySelector('[data-pp-err]'), file = body.querySelector('[data-pp-file]');
  const paint = () => { prev.innerHTML = avaHtml(name, pick, 'pp-big'); };
  paint();
  body.querySelector('[data-pp-pick]').onclick = () => { sfx.click(); file.click(); };
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    err.textContent = 'Memproses...';
    try { pick = await photoToPixel(f); err.textContent = ''; paint(); } catch { err.textContent = 'Foto ini gagal dibaca. Coba foto lain.'; }
  };
  body.querySelector('[data-pp-del]').onclick = () => { sfx.click(); pick = null; paint(); };
  body.querySelector('[data-pp-ok]').onclick = async () => {
    state.avatar = pick;
    save();
    if (onlineReady() && cachedProfile()) {
      err.textContent = 'Menyimpan...';
      try { await setAvatar(pick); } catch (e) { err.textContent = errText(e); return; }
    }
    sfx.done(); toast('FOTO PROFIL DISIMPAN');
    closeSheet();
    if (screen === 'profil') renderProfil();
  };
}
// render every [data-px] inside a freshly built block with the game's pixel font
function pxIn(box) {
  for (const el of box.querySelectorAll('[data-px]')) px(el, el.dataset.px, { scale: Number(el.dataset.scale) || 2, color: el.dataset.col || '#fff' });
}
// a podium / list row for the weekly board
const lbRowHtml = (r, n, me) => `<div class="lb-row ${n <= 3 ? `top t${n}` : ''} ${r.user_id === me ? 'me' : ''}"><i>${n}</i>${avaHtml(r.name, r.avatar, 'lb-ava')}<b>${escH(r.name)}</b><small>GEL ${r.wave}</small><em>${r.score}</em></div>`;

// ---------------------------------------------------------------- DISKUSI (v1.4): questions + answers
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  return s < 60 ? 'barusan' : s < 3600 ? `${Math.floor(s / 60)} mnt lalu` : s < 86400 ? `${Math.floor(s / 3600)} jam lalu` : `${Math.floor(s / 86400)} hr lalu`;
};
let forumSeq = 0, forumRows = null, forumTab = 'new';
async function renderForum(refresh = true) {
  const box = $('#forum-screen');
  box.innerHTML = `<section class="panel fq2-hero"><span class="fq2-ico">?</span><div><b>FORUM KOMANDAN</b><small>Tanya build, sinergi, bug, strategi. Komandan lain bantu jawab.</small></div></section>
    <button class="btn btn-big" data-fq-new>+ TANYA SESUATU<small>judul singkat, detail boleh nyusul</small></button>
    <div class="fq2-tabs"><button data-fq-tab="new" class="${forumTab === 'new' ? 'on' : ''}">TERBARU</button><button data-fq-tab="open" class="${forumTab === 'open' ? 'on' : ''}">BELUM DIJAWAB</button></div>
    <div class="fq2-list" data-fq-list><small>MEMUAT...</small></div>`;
  const list = box.querySelector('[data-fq-list]');
  if (!onlineReady()) { list.innerHTML = '<small>Fitur online belum aktif.</small>'; return; }
  const paint = () => {
    const rows = forumTab === 'open' ? forumRows.filter((p) => !p.answers) : forumRows;
    list.innerHTML = rows.length ? rows.map((p) => {
      const who = p.profiles?.name || '???';
      return `<button class="fq2-card" data-fq="${p.id}">${avaHtml(who, p.profiles?.avatar, 'fq2-ava')}<div><b>${escH(cleanText(p.title))}</b><small>${escH(who)} · ${ago(p.last_at)}</small></div>${p.answers ? `<em>${p.answers}<i>JAWABAN</i></em>` : '<em class="none">BARU</em>'}</button>`;
    }).join('') : `<small class="fq2-empty">${forumTab === 'open' ? 'Semua pertanyaan udah ada jawabannya.' : 'Belum ada pertanyaan. Jadi yang pertama!'}</small>`;
  };
  if (forumRows && !refresh) return paint();
  const seq = ++forumSeq;
  try {
    const rows = await forumList(50);
    if (seq !== forumSeq || !document.body.contains(list)) return;
    forumRows = rows;
    paint();
  } catch (e) { if (seq === forumSeq) list.innerHTML = `<small>${escH(errText(e))}</small>`; }
}
// the name sheet replaces whatever sheet asked for it: callers reopen themselves afterwards
async function haveName() {
  if (await myProfile()) return true;
  return !!(await ensureName());
}
async function askSheet(title = '', text = '') {
  if (!needOnline()) return;
  const body = openSheet('BIKIN PERTANYAAN', `<label class="lg-lbl">JUDUL</label>
    <input class="name-in fq-title" maxlength="80" autocomplete="off" placeholder="Contoh: Sinergi apa buat lawan bos?">
    <label class="lg-lbl">DETAIL (BOLEH KOSONG)</label>
    <textarea class="fq-text" maxlength="600" rows="5" placeholder="Ceritain skuad lu, masalahnya apa..."></textarea>
    <p class="note" data-err>Sopan ya. Kata kasar disensor, spam dibatasi.</p>
    <div class="actions"><button class="btn" data-ok>POSTING</button></div>`);
  const ti = body.querySelector('.fq-title'), tx = body.querySelector('.fq-text'), err = body.querySelector('[data-err]');
  ti.value = title; tx.value = text;
  body.querySelector('[data-ok]').onclick = async () => {
    const t = ti.value.trim(), d = tx.value.trim();
    if (t.length < 4) { err.textContent = 'Judul minimal 4 huruf.'; return; }
    try {
      if (!(await myProfile())) { if (!(await ensureName())) return; return askSheet(t, d); }
      err.textContent = 'Memposting...';
      const p = await forumAsk(t, d);
      sfx.done(); toast('PERTANYAAN DIPOSTING');
      threadSheet(p.id);
    } catch (e) { err.textContent = errText(e); }
  };
}
async function threadSheet(id, draft = '') {
  if (!needOnline()) return;
  const body = openSheet('DISKUSI', `<div class="fq-thread" data-fq-th><small>MEMUAT...</small></div>
    <div class="chat-in"><input maxlength="400" autocomplete="off" placeholder="Tulis jawaban..." data-fq-in><button class="btn" data-fq-send>JAWAB</button></div>
    <p class="note" data-fq-err>Jawab yang sopan dan membantu. Tap ⚑ buat lapor.</p>`, () => { if (screen === 'diskusi') renderForum(); });
  const th = body.querySelector('[data-fq-th]'), input = body.querySelector('[data-fq-in]'), err = body.querySelector('[data-fq-err]');
  input.value = draft;
  const me = myId();
  const load = async () => {
    const { post, answers } = await forumThread(id);
    if (!document.body.contains(th)) return;
    if (!post) { th.innerHTML = '<small>Pertanyaan ini udah dihapus.</small>'; return; }
    th.innerHTML = `<div class="fq-q"><b>${escH(cleanText(post.title))}</b><small>${escH(post.profiles?.name || '???')} · ${ago(post.created_at)}</small><button class="msg-rep" title="Lapor" data-frep="post:${post.id}">⚑</button>${post.body ? `<p>${escH(cleanText(post.body))}</p>` : ''}</div>
      <div class="fq-h">${answers.length} JAWABAN</div>
      ${answers.map((a) => `<div class="msg ${a.user_id === me ? 'me' : ''}">${avaHtml(a.profiles?.name, a.profiles?.avatar, 'msg-ava')}<b>${escH(a.profiles?.name || '???')}</b><small>${ago(a.created_at)}</small><button class="msg-rep" title="Lapor" data-frep="answer:${a.id}">⚑</button><p>${escH(cleanText(a.body))}</p></div>`).join('') || '<small>Belum ada jawaban. Bantu jawab!</small>'}`;
  };
  try { await load(); } catch (e) { th.innerHTML = `<small>${escH(errText(e))}</small>`; return; }
  th.onclick = async (e) => {
    const r = e.target.closest('[data-frep]');
    if (!r) return;
    const [kind, ref] = r.dataset.frep.split(':');
    try { await forumReport(kind, ref); toast('DILAPORKAN, MAKASIH'); } catch (x) { toast(errText(x)); }
  };
  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    try {
      if (!(await myProfile())) { if (!(await ensureName())) return; return threadSheet(id, text); }
      await forumAnswer(id, text);
      input.value = ''; err.textContent = '';
      sfx.click();
      await load();
      th.scrollTop = th.scrollHeight;
    } catch (e) { err.textContent = errText(e); }
  };
  body.querySelector('[data-fq-send]').onclick = send;
  input.onkeydown = (e) => { if (e.key === 'Enter') send(); };
}
document.addEventListener('click', (e) => {
  const q = e.target.closest('[data-fq]');
  if (q) { sfx.click(); threadSheet(q.dataset.fq); return; }
  if (e.target.closest('[data-fq-new]')) { sfx.click(); askSheet(); return; }
  const tb = e.target.closest('[data-fq-tab]');
  if (tb) { sfx.click(); forumTab = tb.dataset.fqTab; renderForum(false); }
});

// ---------------------------------------------------------------- PROFIL (v1.4)
async function renderProfil() {
  const box = $('#profil-screen');
  const p = onlineReady() ? cachedProfile() : null;
  const I = infWeek();
  const top = state.units.map((u) => ({ u, s: sumU(u) })).sort((a, c) => c.s.power - a.s.power).slice(0, 3);
  const done = clearedCount(), total = MISSIONS.length, n = state.units.length;
  const bar = (label, v, max) => `<div class="pf-bar"><span>${label}</span><b>${v}/${max}</b><i style="--p:${Math.round((v / max) * 100)}%"></i></div>`;
  box.innerHTML = `<section class="panel pf-card">
      <button class="pf-ava" data-pf-pp aria-label="Ganti foto profil">${avaHtml(p?.name || 'K', myAvatar(), 'pf-img')}<b>GANTI</b></button>
      <div class="pf-id"><span data-px="${p ? p.name.toUpperCase() : 'KOMANDAN'}" data-scale="3" data-col="#ffd36b"></span><span class="pf-st ${p ? 'on' : ''}">${p ? 'ONLINE' : 'MAIN OFFLINE'}</span>
      <button class="u-act ghost" data-pf-name>${p ? 'GANTI NAMA' : 'BIKIN NAMA'}</button></div>
    </section>
    <div class="pf-big">
      <div class="gold"><small>PERINGKAT</small><span data-pf-rank data-px="-" data-scale="3" data-col="#ffd36b"></span></div>
      <div><small>POWER SKUAD</small><span data-px="${squadPower()}" data-scale="3"></span></div>
      <div><small>REKOR INFINITE</small><span data-px="${I.best}" data-scale="3"></span></div>
    </div>
    <section class="panel pf-sec">${bar('MISI SELESAI', done, total)}${bar('MESIN DI GARASI', n, UNIT_MAX)}</section>
    <section class="panel pf-sec"><h3>MESIN TERKUAT</h3>
      <div class="loot pf-top">${top.map(({ u, s }, i) => `<div><span><i class="pf-no">${i + 1}</i>${escH(s.name)} <small>LV ${u.lv}</small></span><b>${s.power}</b></div>`).join('') || '<div><span>Belum ada mesin. Rakit dulu!</span></div>'}</div>
    </section>`;
  pxIn(box);
  box.querySelector('[data-pf-pp]').onclick = () => { sfx.click(); ppSheet(); };
  box.querySelector('[data-pf-name]').onclick = async () => {
    sfx.click();
    if (!needOnline()) return;
    const cur = await myProfile().catch(() => null);
    if (cur) await renameSheet(cur); else await ensureName();
    if (screen === 'profil') renderProfil();
  };
  if (!p) return;
  try {
    const rows = await leaderboard(50), i = rows.findIndex((r) => r.user_id === myId());
    const el = box.querySelector('[data-pf-rank]');
    if (el) px(el, i >= 0 ? `#${i + 1}` : 'BELUM MAIN', { scale: i >= 0 ? 3 : 2, color: '#ffd36b' });
  } catch { /* offline: keep the dash */ }
}

// ---------------------------------------------------------------- menu
function renderMenu() {
  $('#m-sound').textContent = `SUARA: ${state.sound ? 'NYALA' : 'MATI'}`;
  $('#m-music').textContent = `MUSIK: ${state.music ? 'NYALA' : 'MATI'}`;
  $('#m-fast').textContent = `SKIP ANIMASI SPIN: ${state.fast ? 'NYALA' : 'MATI'}`;
  $('#m-pop').textContent = `TEKS DAMAGE DI PERANG: ${state.noPop ? 'MATI (HP RINGAN)' : 'NYALA'}`;
  $('#m-odds').innerHTML = TIERS.map((t) => {
    const T = TIER[t.key];
    return `<tr><td><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span></td><td>${T.count} part</td><td>${pct(t.pct / 100)} total</td><td>${pct(T.weight / 100)} / part</td></tr>`;
  }).join('');
  showHomeUnit();
}
$('#m-sound').addEventListener('click', () => { state.sound = !state.sound; save(); sfx.click(); renderMenu(); });
$('#m-music').addEventListener('click', () => { state.music = !state.music; save(); sfx.click(); syncMusic(); renderMenu(); });
$('#m-fast').addEventListener('click', () => { state.fast = !state.fast; save(); sfx.click(); renderMenu(); });
$('#m-pop').addEventListener('click', () => { state.noPop = !state.noPop; setPopText(!state.noPop); save(); sfx.click(); renderMenu(); });
$('#m-tutorial').addEventListener('click', () => { state.seen = blank().seen; save(); go('hangar'); intro(); });
$('#m-reset').addEventListener('click', () => {
  if (!confirm('Hapus semua mecha, koin dan progres di perangkat ini? Tidak bisa dibatalkan.')) return;
  localStorage.removeItem(KEY);
  location.reload();
});

// ---- save transfer (v1.0): the whole save as a text code (gzip + base64) or a .txt file,
// so a squad can move to another device. Import replaces this device's save after a confirm.
function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }
const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function packSave() {
  const json = JSON.stringify(state);
  if ('CompressionStream' in window) {
    const z = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    return 'BMT1Z:' + b64(z);
  }
  return 'BMT1:' + b64(new TextEncoder().encode(json));
}
async function unpackSave(code) {
  code = code.replace(/\s+/g, '');
  let json;
  if (code.startsWith('BMT1Z:')) json = await new Response(new Blob([unb64(code.slice(6))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  else if (code.startsWith('BMT1:')) json = new TextDecoder().decode(unb64(code.slice(5)));
  else throw new Error('bad');
  const data = JSON.parse(json);
  if (!data || !Array.isArray(data.units) || !Array.isArray(data.slots)) throw new Error('bad');
  return data;
}
$('#m-export').addEventListener('click', async () => {
  sfx.click();
  save();
  const code = await packSave();
  const body = openSheet('EXPORT SAVE', `<p>Salin kode ini, kirim ke HP lu (misal lewat chat ke diri sendiri), lalu di HP buka <b>MENU → IMPORT SAVE</b> dan tempel. Atau unduh filenya.</p>
    <textarea class="save-code" readonly>${code}</textarea>
    <div class="loot"><div><span>${state.units.length} MESIN · ${state.coin} KOIN · ${state.diamond} DIAMOND</span><b>${(code.length / 1024).toFixed(1)} KB</b></div></div>
    <div class="actions"><button class="btn" data-dl>UNDUH FILE</button><button class="btn btn-big" data-copy>SALIN KODE</button></div>`);
  const ta = body.querySelector('textarea');
  body.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(code); } catch { ta.focus(); ta.select(); document.execCommand('copy'); }
    toast('KODE SAVE DISALIN');
  };
  body.querySelector('[data-dl]').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    a.download = `bengkel-save-${today()}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
});
$('#m-import').addEventListener('click', () => {
  sfx.click();
  const body = openSheet('IMPORT SAVE', `<p>Tempel kode save, atau pilih file save. <b>Save di perangkat ini bakal diganti.</b></p>
    <textarea class="save-code" placeholder="BMT1Z:..."></textarea>
    <input type="file" accept=".txt,text/plain" class="save-file">
    <div class="actions"><button class="btn" data-file>PILIH FILE</button><button class="btn btn-big" data-load>MUAT SAVE</button></div>`);
  const ta = body.querySelector('textarea'), fi = body.querySelector('input');
  body.querySelector('[data-file]').onclick = () => fi.click();
  fi.onchange = async () => { if (fi.files[0]) ta.value = await fi.files[0].text(); };
  body.querySelector('[data-load]').onclick = async () => {
    let data;
    try { data = await unpackSave(ta.value); } catch { return toast('KODE SAVE GA VALID'); }
    if (!confirm(`Ganti save di perangkat ini dengan save berisi ${data.units.length} mesin, ${data.coin} koin, ${data.diamond} diamond?`)) return;
    stale = true; // stop this page from writing its old state back
    localStorage.setItem(KEY, JSON.stringify(data));
    location.reload();
  };
});

// ---------------------------------------------------------------- onboarding
function dialog(lines, done) {
  const box = $('#dialog');
  const text = $('#d-text');
  let i = 0, typing = null;
  box.hidden = false;
  const show = () => {
    const html = lines[i];
    $('#d-step').textContent = `${i + 1}/${lines.length}`;
    $('#d-next').textContent = i + 1 < lines.length ? 'LANJUT' : 'SIAP!';
    const plain = html.replace(/<[^>]+>/g, '');
    let k = 0;
    clearInterval(typing);
    typing = setInterval(() => {
      k += 2;
      text.textContent = plain.slice(0, k);
      if (k % 6 === 0) beep(700, 0.015, { vol: 0.012 });
      if (k >= plain.length) { clearInterval(typing); typing = null; text.innerHTML = html; }
    }, 22);
  };
  const next = () => {
    sfx.click();
    if (typing) { clearInterval(typing); typing = null; text.innerHTML = lines[i]; return; }
    i++;
    if (i < lines.length) return show();
    box.hidden = true;
    $('#d-next').onclick = null;
    done?.();
  };
  $('#d-next').onclick = next;
  text.onclick = next;
  show();
}

function updateCoach() {
  const want = state.seen.intro && !state.seen.coach && !state.units.length && !state.draft && screen !== 'gacha';
  $('#coach').hidden = !want;
  document.body.classList.toggle('coaching', want);
  $('.dock-main').classList.toggle('pulse', want);
  $('.dock [data-go="misi"]').classList.toggle('hint', state.units.length > 0 && !state.seen.misi && screen !== 'misi');
}

function intro() {
  dialog([
    'Komandan! <b>Perang Dunia III</b> sudah pecah, dan Bay 02 masih kosong. Kita butuh mecha, cepat.',
    `Mesin dirakit lewat <b>${WHEELS.length} roda</b>: CLASS (mecha, landship, hovercraft, pesawat, kapal, carrier), FAKSI, ROLE, lalu LEGS, BODY, CORE, TURRET, lengan, sampai pilot. Namanya kamu yang kasih.`,
    'Ada <b>8 rarity</b>: makin kecil dan gelap irisannya, makin langka. Paling sakti: <b>UNREAL</b> dan <b>UNBOUND</b>.',
    'Habis itu kirim mechamu ke <b>MISI</b>: pilih skill tiap giliran, kumpulkan bintang, koin dan diamond.',
    'Tekan <b>RAKIT</b> di bawah buat merakit mecha pertamamu. Semoga hoki!',
  ], () => { state.seen.intro = true; save(); updateCoach(); });
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------------------------------------------------------------- boot
for (const el of $$('[data-px]')) px(el, el.dataset.px, { scale: Number(el.dataset.scale) || 3 });
for (const b of $$('.dock button, .dock a')) {
  const ico = bitmap(ICONS[b.dataset.icon], { '#': b.classList.contains('dock-main') ? '#17120a' : 'currentColor' });
  ico.classList.add('ico');
  if (b.classList.contains('dock-main')) {
    const boxEl = document.createElement('span');
    boxEl.className = 'ico-box';
    boxEl.append(ico);
    b.prepend(boxEl);
  } else b.prepend(ico);
}
for (const b of $$('[data-ico]')) b.append(bitmap(ICONS[b.dataset.ico], { '#': '#e6edf2' }));
// inline currency icons used inside HTML strings
for (const [k, mk] of [['coin', coinIcon], ['gem', gemIcon], ['bolt', boltIcon]]) document.documentElement.style.setProperty(`--ic-${k}`, `url(${mk().toDataURL()})`);
for (const [k, rows] of Object.entries(HUD_ICON)) document.documentElement.style.setProperty(`--hi-${k}`, `url(${bitmap(rows, { '#': '#fff' }).toDataURL()})`);
renderTop();
// canvas can't use currentColor: recolour nav icons from computed style
function tintIcons() {
  for (const b of $$('.dock button:not(.dock-main), .dock a')) {
    const cv = b.querySelector('canvas');
    const g = cv.getContext('2d');
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = getComputedStyle(b).color;
    g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-over';
  }
}
const face = $('#d-face');
face.replaceWith(Object.assign(bitmap(FACE, { y: '#e2ad2b', d: '#22272c', c: '#45e3ff', s: '#d9a27a', m: '#6b4a2f', o: '#d9672a' }), { id: 'd-face' }));
$('#g-mech').classList.add('orbit-zone');

new MutationObserver(tintIcons).observe($('#dock'), { subtree: true, attributes: true, attributeFilter: ['class'] });
function dockCenter(el, smooth) { const d = $('#dock'); if (el) d.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - d.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' }); }
go('hangar');
tintIcons();
requestAnimationFrame(() => dockCenter($('.dock .dock-main'), false));
// title screen before playing: continue as the saved commander, or pick a name to go online, or play offline
function loginScreen() {
  const el = $('#login'), body = $('#lg-body');
  const enter = () => {
    sfx.click();
    el.hidden = true;
    syncMusic();
    if (!state.seen.intro) setTimeout(intro, 400);
    else setTimeout(checkPrizes, 600);
  };
  const p = onlineReady() ? cachedProfile() : null;
  if (p) {
    body.innerHTML = `<button class="btn lg-go" data-lg-go>MASUK<small>sebagai ${escH(p.name)}</small></button>
      <p class="note">Akun online kesimpen di HP ini. Nama bisa diganti di LEADERBOARD.</p>`;
  } else {
    body.innerHTML = `${onlineReady() ? `<label class="lg-lbl">NAMA KOMANDAN</label>
      <input class="name-in" maxlength="16" autocomplete="off" spellcheck="false" placeholder="3-16 huruf/angka">
      <p class="note" data-err></p>
      <button class="btn lg-go" data-lg-on>MASUK ONLINE<small>leaderboard + chat</small></button>` : ''}
      <button class="btn btn-ghost" data-lg-go>MAIN OFFLINE</button>
      <p class="note">Ga wajib online. Bisa daftar nama kapan aja lewat LEADERBOARD atau CHAT.</p>`;
    const on = body.querySelector('[data-lg-on]');
    if (on) on.onclick = async () => {
      const input = body.querySelector('input'), err = body.querySelector('[data-err]');
      if (!NAME_RE.test(input.value.trim())) { err.textContent = 'Nama 3-16 huruf/angka (boleh spasi, titik, strip).'; return; }
      on.disabled = true; err.textContent = 'Masuk...';
      try { const p2 = await setName(input.value); enter(); toast(`HALO, ${p2.name}!`); }
      catch (e) { err.textContent = errText(e); on.disabled = false; }
    };
  }
  body.querySelector('[data-lg-go]').onclick = enter;
  el.hidden = false;
}
loginScreen();
