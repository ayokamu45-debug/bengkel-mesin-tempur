import {
  WHEELS, TIER, TIERS, ITEM, SLOT_TITLE, STAT_KEYS, STAT_LABEL, STAT_COLOR, summarize, rollWheel, chance, passiveOf,
  poolOf, CLASSES, WHEEL_INDEX, ACC_SLOTS, ACC, accText,
  MISSION_TYPES, SLOT_UNLOCK, MAX_LV, expToNext, NAME_A, NAME_B, cleanName,
  RANKS, RANK_BONUS, lvCap, rankOfLv, spTotal, spUsed, ACC_MAX_LV,
} from './data.js';
import {
  START, ENERGY_MAX, ENERGY_CAP, ENERGY_BUY, energyMaxOf, energyMsOf, REFILL, DAILY_WIN_DIAMOND, DAILY_WIN_COUNT, REROLL_COST, BUILD_COST, LUCKY, INV_MAX, CAP, SCRAP,
  CHESTS, DROPS, ACC_KEYS, openChest, SWAP_SLOTS, PART_SLOTS, pilotPassive, pilotLook, skillOf, SKILL_SLOTS,
  GOAL, FOES, CHAPTERS, STAR_GOALS, KIND_INFO, MISSIONS, missionsOf,
  rollWeighted, STAR_FAST, ACTS, ROUTE, routePicks, actFight, PRIZE, roleOf, BOARD, ROLES, SYNERGY, synergyOf, CARDS, drawCards, skillCost,
  TRAIN, trainRate, trainCost, trainBays, FEED, feedOfCh, feedDrop,
  ARMS, FAM, waterCols, CARD_TIERS, CARD_ODDS, SWEEP_STARS, SWEEP_MAX, INF, infWave, infPower, infReward, weekId, INF_STEP, INF_GEM_EVERY, INF_GEM, infMilestone, LB_REWARDS, lbPrize,
} from './rules.js';
import { createBattle, combatStats, odReady, OD_MAX, defaultPlace, requestUlti, timeLeft, timeLimit, CP_MAX, SUPPORT, TACTICS, applyTactic, requestRole, requestSupport } from './combat.js';
import { drawIllustration, lookOf } from './battle.js';
import { createBoardView, setPopText } from './battle3d.js';
import { setPixelText, drawText, measure } from './pixfont.js';
import { createWheel } from './wheel.js';
import { createHangar } from './hangar3d.js';
import { createFx } from './fx.js';
import { createMusic } from './music.js';
import { GRADE_ORDER, ACC_NAME } from './aura.js';
import { portrait } from './portrait.js';
import { feedIcon } from './feedart.js';
import { bossState, bossHit, bossClaim, onlineReady, myProfile, setName, NAME_RE, submitScore, leaderboard, myId, cachedProfile, setAvatar, claimRewards, redeemCode, forumList, forumThread, forumAsk, forumAnswer, forumReport, chatFetch, chatSend, chatReport, cleanText } from './online.js';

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
  seen: { intro: false, coach: false, misi: false, tut: false }, sound: true, music: true, fast: false, auto: false, btSpeed: 1,
  inf: { best: 0, bestWave: 0, week: '', weekBest: 0, weekWave: 0, weekKills: 0, runs: 0 },
  avatar: null,
  train: { lv: 1, bays: [], at: Date.now(), carry: 0 }, feed: {},
  tickets: {}, // v2.8: redeem-code build tickets { GOD: n, 'EX+': n }
});
let state = blank();
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && Array.isArray(saved.units)) state = { ...blank(), ...saved, seen: { ...blank().seen, ...saved.seen } };
  // v2.10: players who already won a mission skip the new guided tutorial
  if (saved && saved.seen?.tut === undefined && Object.values(saved.stars || {}).some((n) => n > 0)) state.seen.tut = true;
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

const GRADE_COLOR = { GOD: '#f1ecff', 'EX+': '#8afff0', EX: '#2ff5d8', 'SSS+': '#ff4d6a', SSS: '#ff8a3a', SS: '#ffcf5a', S: '#ff8fd0', A: '#45c8ff', B: '#5bff9b', C: '#e6edf2', D: '#c9b38a', E: '#e0926a', F: '#ff8a8a' };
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
// v2.10 forced landscape: a phone stuck in portrait (iPhone rotation lock; Safari has no orientation lock API)
// can turn the whole game 90deg. Then body is rotated, the orientation media queries are rewritten and
// pointer coordinates are mapped back into game space before any other listener sees them.
const ORI = { forced: false };
const realLand = () => matchMedia('(orientation: landscape)').matches;
const LAND = () => ORI.forced || realLand();
const gameW = () => (ORI.forced ? innerHeight : innerWidth), gameH = () => (ORI.forced ? innerWidth : innerHeight);
function gameRect(el) {
  const r = el.getBoundingClientRect();
  if (!ORI.forced) return r;
  const left = r.top, top = innerWidth - r.right;
  return { left, top, width: r.height, height: r.width, right: left + r.height, bottom: top + r.width };
}
window.gameRect = gameRect;
window.gameSize = () => ({ w: gameW(), h: gameH() });
const mediaOrig = new Map();
const flipMedia = (t) => t.split(',').map((q) => (/orientation:\s*portrait/.test(q) ? 'not all'
  : q.replace(/(min|max)-(width|height)/g, (m, a, b) => `${a}-${b === 'width' ? 'height' : 'width'}`).replace(/\(orientation:\s*landscape\)/g, '(min-width: 0px)'))).join(', ');
function rewriteMedia(on) {
  const walk = (rules) => {
    for (const r of rules) {
      if (r.media && r.cssRules) {
        if (!mediaOrig.has(r)) mediaOrig.set(r, r.media.mediaText);
        r.media.mediaText = on ? flipMedia(mediaOrig.get(r)) : mediaOrig.get(r);
      }
      if (r.cssRules) walk(r.cssRules);
    }
  };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { /* cross-origin sheet */ } }
}
function applyForced() {
  const want = localStorage.getItem('bmt.rot') === '1' && !realLand();
  if (want !== ORI.forced) {
    ORI.forced = want;
    document.body.classList.toggle('forced', want);
    document.documentElement.classList.toggle('forced-root', want); // locks page scroll/bounce on iOS
    rewriteMedia(want);
  }
  const bs = document.body.style;
  if (want) {
    scrollTo(0, 0);
    bs.width = `${innerHeight}px`; bs.height = `${innerWidth}px`;
    document.documentElement.style.setProperty('--gh', `${innerWidth / 100}px`);
    // iOS Safari sometimes stops painting parts of the turned page after its toolbar moves: nudge a full repaint
    bs.visibility = 'hidden'; void document.body.offsetWidth; requestAnimationFrame(() => { bs.visibility = ''; });
  } else bs.width = bs.height = '';
}
window.visualViewport?.addEventListener('resize', () => { if (ORI.forced) dispatchEvent(new Event('resize')); });
// ?dbg in the URL: live screen numbers in a corner, for checking phones we can't test here
if (/[?&]dbg/.test(location.search)) {
  const d = Object.assign(document.createElement('pre'), { id: 'dbg' });
  document.documentElement.append(d);
  setInterval(() => {
    const r = document.body.getBoundingClientRect(), v = window.visualViewport;
    d.textContent = `inner ${innerWidth}x${innerHeight}  vv ${v ? `${Math.round(v.width)}x${Math.round(v.height)} @${Math.round(v.offsetLeft)},${Math.round(v.offsetTop)} s${v.scale.toFixed(2)}` : '-'}
forced ${ORI.forced} land ${realLand()} uiz ${getComputedStyle(document.documentElement).getPropertyValue('--uiz')} dpr ${devicePixelRatio}
body ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} scroll ${scrollX},${scrollY}
screen ${screen.width}x${screen.height} ${screen.orientation?.type || orientation}`;
  }, 500);
}
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick']) {
  addEventListener(t, (e) => {
    if (!ORI.forced) return;
    const x = e.clientY, y = innerWidth - e.clientX;
    Object.defineProperty(e, 'clientX', { value: x, configurable: true });
    Object.defineProperty(e, 'clientY', { value: y, configurable: true });
  }, { capture: true });
}
addEventListener('resize', applyForced);
applyForced();

// ---------------------------------------------------------------- 3D hangar + fx
let hangar = null;
try { hangar = createHangar($('#scene')); } catch (e) { console.warn('3D hangar off:', e); }
const fx = createFx();

function focusOf(el) {
  const r = gameRect(el);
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
const SOLID = new Set(['infinite', 'diskusi', 'profil', 'boss']);
// OPERASI on the nav covers every combat mode: campaign, infinite and the world boss
const OPS = new Set(['misi', 'infinite', 'boss']);
// top-left commander chip (opens PROFIL)
function renderProf() {
  const p = onlineReady() ? cachedProfile() : null;
  const name = p?.name || 'KOMANDAN';
  $('#t-prof').innerHTML = `${avaHtml(name, myAvatar(), 'pc-ava')}<span><b>${escH(name.toUpperCase())}</b><small>POWER ${squadPower()}</small></span>`;
}
function go(name, arg) {
  if (name === 'gacha' && !state.draft) return requestBuild();
  if (bt && name !== 'tempur') endBattleScreen();
  closeSheet();
  hangar?.pause(name === 'tempur' || SOLID.has(name));
  screen = name;
  document.body.dataset.screen = name;
  syncMusic();
  $$('.screen').forEach((s) => s.classList.toggle('active', s.dataset.screen === name));
  $$('.dock button').forEach((b) => b.classList.toggle('on', b.dataset.go === name || (name === 'card' && b.dataset.go === 'koleksi') || (OPS.has(name) && b.dataset.go === 'misi')));
  renderProf();
  $$('.op-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.go === name));
  dockCenter($('.dock button.on'), true);
  if (name !== 'arsip') $('#a-video').pause();
  if (name === 'hangar') renderHangar();
  if (name === 'gacha') openGacha();
  if (name === 'card') renderCard(arg ?? cardId);
  if (name === 'koleksi') renderSquad();
  if (name === 'misi') { renderMisi(); showHomeUnit(); if (!state.seen.misi) { state.seen.misi = true; save(); } }
  if (name === 'toko') { renderShop(); showHomeUnit(); }
  if (name === 'infinite') renderInfScreen();
  if (name === 'boss') { renderBoss(); refreshBoss(); }
  if (name === 'hangar' && !bossCache) refreshBoss();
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
  // garage pick mode: tapping a garage machine ticks it instead of opening it
  if (garPick && screen === 'koleksi' && b.closest('#k-garage')) {
    const id = b.dataset.card;
    if (state.draft?.reroll === id) return toast('MESIN INI LAGI DI-REROLL');
    if (garPick.has(id)) garPick.delete(id); else garPick.add(id);
    return keepScroll(renderSquad);
  }
  go('card', b.dataset.card);
});
// v2.8 bulk pick: garage machines (garPick) and gudang items (invPick); null = not picking
let garPick = null, invPick = null;
// re-render without the list jumping back to the top (every scrolled box keeps its position)
function keepScroll(fn) {
  const sc = [document.scrollingElement, ...document.querySelectorAll('[data-screen="koleksi"], [data-screen="koleksi"] *')].filter((el) => el && el.scrollTop > 0).map((el) => [el, el.scrollTop]);
  fn();
  for (const [el, y] of sc) el.scrollTop = y;
}
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-gpick]');
  if (!g) return;
  sfx.click();
  const k = g.dataset.gpick;
  if (k === 'on') garPick = new Set();
  if (k === 'off') garPick = null;
  if (k === 'all') for (const u of benchUnits()) if (state.draft?.reroll !== u.id) garPick.add(u.id);
  if (k === 'go') {
    const ids = [...garPick].filter((id) => unitById(id));
    if (!ids.length) return;
    if (ids.length >= state.units.length) return toast('MINIMAL HARUS ADA 1 MESIN');
    const names = ids.map((id) => { const u = unitById(id); return `${u.name} <small>(${sumU(u).grade} · LV ${u.lv})</small>`; });
    const body = openSheet(`BUANG ${ids.length} MESIN?`, `<p>Mesin ini dibuang dari garasi <b>selamanya</b> (part, pilot, level ikut hilang; aksesoris balik ke GUDANG):</p>
      <ul class="pick-list">${names.map((n) => `<li>${n}</li>`).join('')}</ul>
      <p class="note">Ga bisa dibatalin. Ketik <b>BUANG</b> buat yakin.</p>
      <input class="name-in" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BUANG">
      <div class="actions"><button class="btn btn-ghost" data-no>BATAL</button><button class="btn btn-danger" data-yes disabled>BUANG ${ids.length} MESIN</button></div>`);
    const input = body.querySelector('input'), yes = body.querySelector('[data-yes]');
    input.addEventListener('input', () => { input.value = input.value.toUpperCase(); yes.disabled = input.value.trim() !== 'BUANG'; });
    body.querySelector('[data-no]').addEventListener('click', () => { sfx.click(); closeSheet(); });
    yes.addEventListener('click', () => {
      const sold = removeUnits(ids);
      garPick = null; sfx.click(); closeSheet(); renderSquad();
      toast(`${ids.length} MESIN DIBUANG${sold ? ` · GUDANG PENUH, AKSESORIS DIJUAL +${sold} KOIN` : ''}`);
    });
    setTimeout(() => input.focus(), 60);
    return;
  }
  keepScroll(renderSquad);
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
const fmtBig = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(0)}K` : String(Math.round(n)));

// ---- OPS HARIAN (v2.0): five small tasks a day, diamonds each + a bonus for all five ----
const OPS_LIST = [
  { k: 'win', need: 3, label: 'MENANG 3 MISI', hint: 'Sapu bersih juga dihitung.', gem: 15, go: 'misi' },
  { k: 'energy', need: 30, label: 'PAKAI 30 ENERGI', hint: 'Misi, sapu bersih, infinite, world boss.', gem: 15, go: 'misi' },
  { k: 'inf', need: 1, label: 'MAIN 1 RUN INFINITE', hint: 'Kebuka setelah beberapa misi.', gem: 15, go: 'infinite' },
  { k: 'chest', need: 1, label: 'BUKA 1 PETI DI TOKO', hint: 'Peti koin juga boleh.', gem: 15, go: 'toko' },
  { k: 'boss', need: 1, label: 'SERANG WORLD BOSS', hint: 'Pakai 1 tiket.', gem: 15, go: 'boss' },
];
const OPS_BONUS = 50; // v2.8: ops 5x15 + 50 = 125 diamonds a day (was 40)
function opsToday() {
  const t = today();
  if (!state.ops || t > state.ops.day) state.ops = { day: t, n: {}, got: {}, bonus: false }; // a clock moved back never resets
  return state.ops;
}
const opDone = (o) => (opsToday().n[o.k] || 0) >= o.need;
const opsClaimable = () => OPS_LIST.some((o) => opDone(o) && !opsToday().got[o.k]) || (OPS_LIST.every(opDone) && !opsToday().bonus);
function opTick(k, n = 1) { const O = opsToday(); O.n[k] = (O.n[k] || 0) + n; }
function opsSheet() {
  const O = opsToday(), all = OPS_LIST.every(opDone);
  const body = openSheet('OPS HARIAN', `<ul class="ops">${OPS_LIST.map((o) => {
    const n = Math.min(o.need, O.n[o.k] || 0), done = n >= o.need, got = O.got[o.k];
    return `<li class="${done ? 'done' : ''} ${got ? 'got' : ''}"><div><b>${o.label}</b><small>${o.hint}</small><span class="ops-bar"><i style="width:${(n / o.need) * 100}%"></i></span></div>
      ${got ? '<button class="u-act ghost" disabled>DIAMBIL</button>' : done ? `<button class="u-act glow" data-op-claim="${o.k}">AMBIL<small>${IC.gem}${o.gem}</small></button>` : `<button class="u-act ghost" data-op-go="${o.go}">${n}/${o.need}<small>GAS</small></button>`}</li>`;
  }).join('')}
    <li class="ops-bonus ${all ? 'done' : ''}"><div><b>BONUS SEMUA BERES</b><small>Selesaikan kelima ops hari ini.</small></div>
      ${O.bonus ? '<button class="u-act ghost" disabled>DIAMBIL</button>' : `<button class="u-act ${all ? 'glow' : 'ghost'}" data-op-claim="bonus" ${all ? '' : 'disabled'}>BONUS<small>${IC.gem}${OPS_BONUS}</small></button>`}</li></ul>
    <p class="note">Reset tiap hari jam 00:00.</p>`, () => { if (screen === 'hangar') renderHangar(); });
  body.querySelectorAll('[data-op-claim]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.opClaim, o = OPS_LIST.find((x) => x.k === k);
    if (k === 'bonus') { if (O.bonus || !OPS_LIST.every(opDone)) return; O.bonus = true; state.diamond += OPS_BONUS; }
    else { if (!o || O.got[k] || !opDone(o)) return; O.got[k] = true; state.diamond += o.gem; }
    save(); renderTop(); sfx.done(); toast(`+${k === 'bonus' ? OPS_BONUS : o.gem} DIAMOND`);
    opsSheet();
  }));
  body.querySelectorAll('[data-op-go]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); go(b.dataset.opGo); }));
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-ops]')) { sfx.click(); opsSheet(); } });

// ---- RAKIT pity (v2.0): every wheel spin counts; the PITY_MAX-th spin without MITOS+ is MITOS+
// (on wheels that have one). Carried over between builds.
const PITY_MAX = 80;
const wheelPity = () => state.pity.wheel || 0;
function pityRoll(items) {
  let idx = rollWheel(items);
  const hiRank = TIER.MITOS.rank;
  if (wheelPity() + 1 >= PITY_MAX && TIER[items[idx].tier].rank < hiRank) {
    const hi = items.map((it, i) => [it, i]).filter(([it]) => TIER[it.tier].rank >= hiRank);
    if (hi.length) {
      const w = hi.map(([it]) => it.w ?? TIER[it.tier].weight);
      let r = rand() * w.reduce((a, x) => a + x, 0), k = 0;
      while (k < hi.length - 1 && (r -= w[k]) >= 0) k++;
      idx = hi[k][1];
    }
  }
  state.pity.wheel = TIER[items[idx].tier].rank >= hiRank ? 0 : wheelPity() + 1;
  return idx;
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
  opTick('energy', n);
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

// ---------------------------------------------------------------- v2.4 LATIHAN (training + feed)
// Bays hold unit ids (index = bay). EXP accrues per second, also offline up to TRAIN.offlineH.
const TR = state.train;
TR.lv = Math.min(TRAIN.maxLv, Math.max(1, TR.lv || 1));
TR.bays = Array.isArray(TR.bays) ? TR.bays : [];
// returns whole EXP given to each bay unit since the last tick
function trainTick(now = Date.now()) {
  const dt = Math.max(0, Math.min(now - (TR.at || now), TRAIN.offlineH * 3600e3)) / 1000;
  TR.at = now;
  TR.bays = TR.bays.map((id, i) => (i < trainBays(TR.lv) && unitById(id) ? id : null));
  const us = TR.bays.map(unitById).filter(Boolean);
  if (!us.length) { TR.carry = 0; return 0; }
  const g = trainRate(TR.lv) * dt + (TR.carry || 0);
  const whole = Math.floor(g);
  TR.carry = g - whole;
  if (whole) for (const u of us) addExp(u, whole);
  return whole;
}
const trainOffline = trainTick();
if (trainOffline >= 5) setTimeout(() => toast(`LATIHAN OFFLINE · +${trainOffline} EXP PER MESIN`), 1800);
let trainSavedAt = 0;
setInterval(() => {
  const g = trainTick();
  if (!g) return;
  if (performance.now() - trainSavedAt > 5000) { trainSavedAt = performance.now(); save(); }
  if (screen === 'koleksi' && kTab === 'latihan') trainLive(g);
}, 1000);
// EXP still needed to hit the rank's level cap
function expToCap(u) {
  const cap = lvCap(u.rank);
  if (u.lv >= cap) return 0;
  let n = expToNext(u.lv) - u.exp;
  for (let lv = u.lv + 1; lv < cap; lv++) n += expToNext(lv);
  return n;
}

// ---------------------------------------------------------------- hangar home (hub)
// One screen that answers "what next": nameplate by the mecha, live events top-right,
// squad strip bottom-left, the main action (LANJUT OPERASI) bottom-right in the thumb zone.
const nextMission = () => MISSIONS.find((m) => missionOpen(m) && !state.stars[m.id]) || null;
function renderHangar() {
  const p = $('#home-panel');
  const d = state.draft;
  const u = padUnit();
  let plate = '';
  if (u) {
    const s = sumU(u), cs = combatStats(u), R = ROLES[cs.role], many = state.units.length > 1;
    plate = `<div class="h-plate">
        <button class="sc-arrow" data-sc="-1" ${many ? '' : 'disabled'} aria-label="Mesin sebelumnya">&lt;</button>
        <button class="hp-main" data-card="${u.id}">
          <small class="hp-tag">${slotOf(u.id) >= 0 ? `SLOT ${slotOf(u.id) + 1}` : 'GARASI'} · ${s.cls} · <span style="color:${R.col}">${cs.role}</span></small>
          <div class="hp-name" data-t></div>
          <div class="hp-line"><span class="hp-g" data-g></span><b>POWER ${s.power}</b><small>LV ${u.lv}</small><small>HP ${cs.hpMax}</small><small>ATK ${Math.round(cs.atk)}</small></div>
          ${expBar(u)}
        </button>
        <button class="sc-arrow" data-sc="1" ${many ? '' : 'disabled'} aria-label="Mesin berikutnya">&gt;</button>
      </div>`;
  } else {
    plate = `<div class="h-plate empty"><p class="sc-note">Bay 02 masih kosong. Putar <b>${WHEELS.length} roda</b> buat merakit mesin pertamamu.</p></div>`;
  }
  p.innerHTML = `${plate}${homeEvents()}${homeSquad(u)}${homeCta(u, d)}`;
  if (u) {
    const s = sumU(u);
    px(p.querySelector('[data-t]'), s.name, { scale: 3, maxWidth: 160 });
    px(p.querySelector('[data-g]'), s.grade, { scale: 3, color: GRADE_COLOR[s.grade] });
  }
  showHomeUnit();
}
// live event cards: world boss, daily ops, infinite week
function homeEvents() {
  const B = bossCache, ops = opsToday(), done = OPS_LIST.filter((o) => opDone(o)).length;
  const I = infWeek();
  const hp = B ? Math.max(0, 1 - B.dmg / B.max) : null;
  return `<div class="h-events">
    <button class="ev ev-boss" data-go="boss"><span class="ev-k"><i class="live">LIVE</i>WORLD BOSS</span><b>${BOSS.name}</b>
      <span class="ev-bar"><i style="width:${hp == null ? 100 : (hp * 100).toFixed(1)}%"></i></span>
      <small>${B ? `HP ${fmtBig(Math.max(0, B.max - B.dmg))} / ${fmtBig(B.max)}` : 'SERANG BARENG SEMUA PEMAIN'} · ${bossTickets()}/${BOSS.tickets} TIKET</small></button>
    <button class="ev ev-ops" data-ops><span class="ev-k">OPS HARIAN</span><b>${done}/${OPS_LIST.length} SELESAI</b>
      <span class="ev-pips">${OPS_LIST.map((o) => `<i class="${opDone(o) ? 'on' : ''} ${opDone(o) && !ops.got[o.k] ? 'claim' : ''}"></i>`).join('')}</span>
      <small>${opsClaimable() ? 'ADA HADIAH! TAP BUAT AMBIL' : `${IC.gem}${OPS_LIST.reduce((a, o) => a + o.gem, 0) + OPS_BONUS} DIAMOND / HARI`}</small></button>
    <button class="ev ev-inf" data-go="infinite"><span class="ev-k">INFINITE · MINGGU INI</span><b>${infOpen() ? `REKOR ${I.weekBest}` : 'TERKUNCI'}</b><small>${infOpen() ? `GELOMBANG ${I.weekWave} · TOP 30 DAPAT HADIAH` : `SELESAIKAN ${INF.unlock} MISI`}</small></button>
  </div>`;
}
// squad strip: tap a face = put that mecha on the pad
function homeSquad(u) {
  const sq = state.slots.slice(0, state.unlocked);
  return `<div class="h-squad"><small class="sec">SKUAD</small>${sq.map((id, i) => {
    const v = unitById(id);
    if (!v) return `<button class="h-sq empty" data-go="koleksi" aria-label="Slot ${i + 1} kosong"><span class="h-face">+</span></button>`;
    const t = sumU(v);
    return `<button class="h-sq ${u && v.id === u.id ? 'on' : ''}" data-show="${v.id}" aria-label="${escH(t.name)}"><span class="h-face"><img alt="" src="${portrait(t.by)}"></span><em style="color:${GRADE_COLOR[t.grade]}">${t.grade}</em><small>LV${v.lv}</small></button>`;
  }).join('')}</div>`;
}
// bottom-right: RAKIT (secondary) + LANJUT OPERASI (primary)
function homeCta(u, d) {
  const rk = d ? `<button class="h-rk" data-go="gacha">LANJUT RAKIT<small>RODA ${d.ack}/${WHEELS.length}</small></button>`
    : `<button class="h-rk" data-go="gacha">RAKIT<small>PITY ${wheelPity()}/${PITY_MAX}</small></button>`;
  if (!u) return `<div class="h-cta">${d ? rk : `<button class="h-go" data-go="gacha">RAKIT MECHA PERTAMA<small>${WHEELS.length} RODA · GRATIS</small></button>`}</div>`;
  const m = nextMission();
  const go = m ? `<button class="h-go" data-brief="${m.i}">LANJUT OPERASI<small>MISI ${m.id} · ${IC.bolt}${m.cost}</small></button>`
    : `<button class="h-go" data-go="infinite">OPERASI<small>SEMUA MISI BERES · INFINITE</small></button>`;
  return `<div class="h-cta">${rk}${go}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-show]');
  if (!b) return;
  sfx.click();
  state.showcase = b.dataset.show;
  save();
  renderHangar();
});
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
  const src = hangar.snapshot({ shift: 0.15 }); // machine left of centre, card on the right
  const k = Math.max(1, Math.round(1080 / src.width)); // nearest-neighbour upscale to ~1080px wide
  const out = document.createElement('canvas');
  out.width = src.width * k;
  out.height = src.height * k;
  const g = out.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, out.width, out.height);
  const u = padUnit();
  if (u) await drawPhotoCard(g, out.width, out.height, u);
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
// v2.11b: the photo's profile card (right side): class/LV, portrait + grade, name, role, power,
// the 4 core stats as bars, combat numbers and the pilot. Everything is laid out on a grid of
// `s` px units (125 wide), so it scales with the photo; sections drop out on very short photos.
async function drawPhotoCard(g, W, Hh, u) {
  const sm = sumU(u), cs = combatStats(u), gc = GRADE_COLOR[sm.grade];
  const R = ROLES[sm.role] ? { key: sm.role, ...ROLES[sm.role] } : null;
  const pil = sm.by.pilot, pp = pil ? pilotPassive(pil) : null, fak = sm.by.blok;
  const FH = 7, CW = 125;
  const tw = (txt, sz) => measure(txt) * sz;
  // section heights in units (name may wrap to 2 lines)
  const nameLines = (sz) => {
    const res = []; let line = '';
    for (const w of sm.name.split(' ')) {
      const tryL = line ? line + ' ' + w : w;
      if (measure(tryL) * sz <= (CW - 14) * 1 || !line) line = tryL; else { res.push(line); line = w; }
    }
    res.push(line);
    return res;
  };
  let nk = 2, lines = nameLines(2);
  if (lines.length > 2 || lines.some((l) => measure(l) * 2 > CW - 14)) { nk = 1; lines = nameLines(1).slice(0, 2); }
  const H_HEAD = 13, H_HERO = 62, H_NAME = lines.length * (FH * nk + 3) + 2, H_TAGS = 13, H_STATS = 4 * 13 + 2, H_NUM = 2 * 12 + 2, H_PIL = pil ? 26 : 0, H_FAK = fak ? 20 : 0;
  const gap = 5;
  let secs = [H_HEAD, H_HERO, H_NAME, H_TAGS, H_STATS, H_NUM, H_PIL, H_FAK].filter(Boolean);
  const total = (arr) => arr.reduce((a, x) => a + x, 0) + gap * (arr.length - 1) + 14;
  const avail = Hh - 24;
  let s = Math.max(2, Math.floor(Math.min(avail / total(secs), (W * 0.4) / CW) * 2) / 2); // half-unit steps: fills short wide photos better
  // short photos: the combat numbers go first, then the pilot; the faction stays
  const showNum = total(secs) * s <= avail;
  if (!showNum) secs.splice(secs.indexOf(H_NUM), 1);
  const showPil = pil && total(secs) * s <= avail;
  if (pil && !showPil) secs.splice(secs.indexOf(H_PIL), 1);
  const cw = CW * s, ch = total(secs) * s;
  const cx = W - cw - Math.max(12, s * 6), cy = Math.round((Hh - ch) / 2);
  const P = 7 * s, inW = cw - P * 2;
  const cut = s * 9;
  const shape = (x, y, w, hh, c) => {
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w - c, y); g.lineTo(x + w, y + c); g.lineTo(x + w, y + hh); g.lineTo(x + c, y + hh); g.lineTo(x, y + hh - c); g.closePath();
  };
  // ---- card body
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = s * 10; g.shadowOffsetY = s * 3;
  shape(cx, cy, cw, ch, cut); g.fillStyle = '#080c13'; g.fill();
  g.restore();
  g.save(); shape(cx, cy, cw, ch, cut); g.clip();
  const bg = g.createLinearGradient(0, cy, 0, cy + ch);
  bg.addColorStop(0, gc + '3a'); bg.addColorStop(0.4, gc + '08'); bg.addColorStop(1, gc + '18');
  g.fillStyle = bg; g.fillRect(cx, cy, cw, ch);
  g.fillStyle = 'rgba(255,255,255,0.025)'; // faint scanlines
  for (let y = cy; y < cy + ch; y += s * 2) g.fillRect(cx, y, cw, Math.max(1, s / 2));
  g.restore();
  g.save(); g.shadowColor = gc; g.shadowBlur = s * 7; g.strokeStyle = gc; g.lineWidth = s; shape(cx, cy, cw, ch, cut); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = Math.max(1, s / 2); shape(cx + s * 3, cy + s * 3, cw - s * 6, ch - s * 6, cut - s * 2); g.stroke();
  // corner ticks
  g.fillStyle = gc;
  g.fillRect(cx + cw - s * 14, cy + ch - s * 2, s * 10, s); g.fillRect(cx + s * 4, cy + s, s * 10, s);
  let y = cy + 7 * s;
  const x0 = cx + P;
  const sec = (hh) => { const top = y; y += (hh + gap) * s; return top; };
  // ---- header: class · sub + LV
  {
    const top = sec(H_HEAD);
    g.fillStyle = gc + '22'; g.fillRect(x0, top, inW, H_HEAD * s);
    g.fillStyle = gc; g.fillRect(x0, top, s, H_HEAD * s);
    const lv = `LV ${u.lv}`;
    let cl = sm.cls;
    while (cl.length > 3 && tw(cl, s) > inW - tw(lv, s) - s * 10) cl = cl.slice(0, -3).trimEnd() + '..';
    drawText(g, cl, x0 + s * 4, top + 3 * s, s, gc);
    drawText(g, lv, x0 + inW - tw(lv, s) - s * 3, top + 3 * s, s, '#ffffff');
  }
  // ---- hero: portrait of the machine on a grid, big grade letter
  {
    const top = sec(H_HERO), hh = H_HERO * s;
    g.save(); g.beginPath(); g.rect(x0, top, inW, hh); g.clip();
    const rg = g.createRadialGradient(x0 + inW * 0.62, top + hh * 0.55, 0, x0 + inW * 0.62, top + hh * 0.55, inW * 0.6);
    rg.addColorStop(0, gc + '55'); rg.addColorStop(1, '#0a0f1700');
    g.fillStyle = '#0a0f17'; g.fillRect(x0, top, inW, hh);
    g.fillStyle = rg; g.fillRect(x0, top, inW, hh);
    g.strokeStyle = gc + '22'; g.lineWidth = Math.max(1, s / 2);
    for (let gx = x0; gx < x0 + inW; gx += s * 8) { g.beginPath(); g.moveTo(gx, top); g.lineTo(gx, top + hh); g.stroke(); }
    for (let gy = top; gy < top + hh; gy += s * 8) { g.beginPath(); g.moveTo(x0, gy); g.lineTo(x0 + inW, gy); g.stroke(); }
    const src = portrait(sm.by);
    if (src) {
      const im = new Image(); im.src = src;
      try { await im.decode(); } catch { /* skip portrait */ }
      if (im.naturalWidth) {
        const ps = Math.min(hh * 1.7, inW * 0.9), k = ps / Math.max(im.naturalWidth, im.naturalHeight);
        g.imageSmoothingEnabled = false;
        g.drawImage(im, x0 + inW - im.naturalWidth * k + s * 6, top + (hh - im.naturalHeight * k) / 2 + s * 3, im.naturalWidth * k, im.naturalHeight * k);
      }
    }
    g.restore();
    g.strokeStyle = gc + '88'; g.lineWidth = Math.max(1, s / 2); g.strokeRect(x0, top, inW, hh);
    // grade stack, top-left
    let gs = s * 4;
    while (gs > s * 2 && tw(sm.grade, gs) > inW * 0.42) gs--;
    drawText(g, 'GRADE', x0 + s * 4, top + s * 4, s, '#8b97a6');
    g.save(); g.shadowColor = gc; g.shadowBlur = s * 8;
    drawText(g, sm.grade, x0 + s * 4, top + s * 14, gs, gc);
    g.restore();
    drawText(g, sm.grade, x0 + s * 4, top + s * 14, gs, gc, '#000');
    const acc = ACC_NAME[sm.grade];
    if (acc) {
      let a2 = acc;
      while (a2.length > 3 && tw(a2, s) > inW * 0.5) a2 = a2.slice(0, -3).trimEnd() + '..';
      drawText(g, a2, x0 + s * 4, top + hh - s * 11, s, '#cfd8e3', '#000');
    }
  }
  // ---- name
  {
    let top = sec(H_NAME);
    for (const l of lines) { drawText(g, l, x0, top, nk * s, '#ffffff', '#000'); top += (FH * nk + 3) * s; }
  }
  // ---- role chip + power
  {
    const top = sec(H_TAGS), hh = H_TAGS * s;
    let x = x0;
    if (R) {
      const w = tw(R.key, s) + s * 8;
      g.fillStyle = R.col + '2a'; g.fillRect(x, top, w, hh);
      g.fillStyle = R.col; g.fillRect(x, top, s, hh);
      drawText(g, R.key, x + s * 5, top + 3 * s, s, R.col);
      x += w + s * 4;
    }
    const pv = String(sm.power), pw = x0 + inW - x;
    g.fillStyle = 'rgba(255,211,107,0.13)'; g.fillRect(x, top, pw, hh);
    g.fillStyle = '#ffd36b';
    const bx = x + s * 4, by = top + 3 * s, b = s;
    g.beginPath(); g.moveTo(bx + 4 * b, by); g.lineTo(bx + 1 * b, by + 4 * b); g.lineTo(bx + 3.5 * b, by + 4 * b); g.lineTo(bx + 2.5 * b, by + 7 * b); g.lineTo(bx + 6 * b, by + 2.6 * b); g.lineTo(bx + 3.6 * b, by + 2.6 * b); g.lineTo(bx + 4.6 * b, by); g.closePath(); g.fill();
    if (tw('POWER ' + pv, s) + s * 17 <= pw) drawText(g, 'POWER', bx + 9 * s, by, s, '#c9a24a');
    drawText(g, pv, x + pw - tw(pv, s) - s * 4, by, s, '#ffd36b');
  }
  // ---- core stats as bars
  {
    let top = sec(H_STATS);
    const mx = Math.max(1, ...STAT_KEYS.map((k) => sm.stats[k])) * 1.1;
    for (const k of STAT_KEYS) {
      const v = Math.max(0, sm.stats[k]), c = STAT_COLOR[k];
      drawText(g, STAT_LABEL[k], x0, top, s, '#9aa6b4');
      drawText(g, String(v), x0 + inW - tw(String(v), s), top, s, c);
      const barY = top + 9 * s;
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x0, barY, inW, 2 * s);
      g.fillStyle = c; g.fillRect(x0, barY, Math.max(s, inW * (v / mx)), 2 * s);
      for (let tx = x0 + s * 6; tx < x0 + inW; tx += s * 6) { g.fillStyle = 'rgba(8,12,19,0.55)'; g.fillRect(tx, barY, Math.max(1, s / 2), 2 * s); }
      top += 13 * s;
    }
  }
  // ---- combat numbers, 2 x 2
  if (showNum) {
    const top = sec(H_NUM);
    const cells = [['HP', cs.hpMax, '#5bff9b'], ['ATK', Math.round(cs.atk), '#ff8a7a'], ['CRIT', `${Math.round(cs.crit * 100)}%`, '#ffd34a'], ['DODGE', `${Math.round(cs.dodge * 100)}%`, '#45c8ff']];
    const cwid = (inW - s * 3) / 2;
    cells.forEach(([k, v, c], i) => {
      const x = x0 + (i % 2) * (cwid + s * 3), yy = top + Math.floor(i / 2) * 12 * s;
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, yy, cwid, 10 * s);
      g.fillStyle = c; g.fillRect(x, yy + 10 * s - Math.max(1, s / 2), cwid, Math.max(1, s / 2));
      drawText(g, k, x + s * 2, yy + 1.5 * s, s, '#8b97a6');
      drawText(g, String(v), x + cwid - tw(String(v), s) - s * 2, yy + 1.5 * s, s, c);
    });
  }
  // ---- pilot
  if (showPil) {
    const top = sec(H_PIL), hh = H_PIL * s;
    g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(x0, top, inW, hh);
    const face = pilotFace(pil), fs = hh - s * 4;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0a0f17'; g.fillRect(x0 + s * 2, top + s * 2, fs, fs);
    g.drawImage(face, x0 + s * 2, top + s * 2, fs, fs);
    g.strokeStyle = TIER[pil.tier].color; g.lineWidth = Math.max(1, s / 2); g.strokeRect(x0 + s * 2, top + s * 2, fs, fs);
    const tx = x0 + fs + s * 6, tmax = x0 + inW - tx - s * 2;
    const fit = (txt) => { while (txt.length > 3 && tw(txt, s) > tmax) txt = txt.slice(0, -3).trimEnd() + '..'; return txt; };
    drawText(g, fit(`PILOT · ${TIER[pil.tier].label}`), tx, top + s * 2, s, TIER[pil.tier].color);
    drawText(g, fit(pil.name), tx, top + s * 10, s, '#ffffff');
    if (pp) drawText(g, fit(pp.name), tx, top + s * 18, s, '#9aa6b4');
  }
  // ---- faction: shield emblem in its colour + full name
  if (fak) {
    const top = sec(H_FAK), hh = H_FAK * s, fc = fak.color || gc;
    g.fillStyle = fc + '1c'; g.fillRect(x0, top, inW, hh);
    g.fillStyle = fc; g.fillRect(x0, top, s, hh);
    const ex = x0 + s * 4, ey = top + s * 2, ew = s * 14, eh = hh - s * 4;
    g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + ew, ey); g.lineTo(ex + ew, ey + eh * 0.55); g.lineTo(ex + ew / 2, ey + eh); g.lineTo(ex, ey + eh * 0.55); g.closePath();
    g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = Math.max(1, s / 2); g.stroke();
    const ini = (fak.short || fak.name || '?').replace(/[^A-Z0-9]/gi, '')[0] || '?';
    drawText(g, ini, Math.round(ex + (ew - tw(ini, s)) / 2), Math.round(ey + s * 3), s, '#0b1016');
    const tx = ex + ew + s * 5, tmax = x0 + inW - tx - s * 2;
    const fit = (txt) => { txt = txt.toUpperCase(); while (txt.length > 3 && tw(txt, s) > tmax) txt = txt.slice(0, -3).trimEnd() + '..'; return txt; };
    drawText(g, 'FAKSI', tx, top + s * 2.5, s, '#8b97a6');
    drawText(g, fit(fak.name || fak.short), tx, top + s * 11, s, fc);
  }
}


// ---------------------------------------------------------------- AURA LAB (preview every element x level)
const lab = { own: null, g: 0 };
function renderLab() {
  const cur = hangar.auraLab({ grade: GRADE_ORDER[lab.g] });
  if (!cur) return;
  px($('#al-lv'), GRADE_ORDER[lab.g], { scale: 3, color: GRADE_COLOR[GRADE_ORDER[lab.g]] });
  $('#al-acc').textContent = ACC_NAME[GRADE_ORDER[lab.g]] || '';
  $('#al-own').textContent = `PUNYA LU: GRADE ${lab.own.grade}`;
}
function openLab() {
  if (!hangar) return;
  const own = hangar.auraLab(null);
  if (!own) return toast('MESIN DI PAD BELUM PUNYA AURA');
  sfx.click();
  lab.own = own; lab.g = GRADE_ORDER.indexOf(own.grade);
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
  if (k === 'own') lab.g = GRADE_ORDER.indexOf(lab.own.grade);
  if (k === 'lv-') lab.g = Math.max(0, lab.g - 1);
  if (k === 'lv+') lab.g = Math.min(GRADE_ORDER.length - 1, lab.g + 1);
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
  if ($('#sheet').hidden && screen === 'tempur' && bt?.done) go(bt.boss ? 'boss' : bt.inf ? 'infinite' : 'misi');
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
  // v2.8: a normal build costs BUILD_COST coins (the very first machine stays free); SUPER LUCKY keeps its own price
  const nb = state.units.length ? BUILD_COST : 0, bc = (lucky) => (lucky ? 0 : nb);
  buildChoice((lucky, pay, ticket) => nameSheet({
    title: `${ticket ? `TIKET ${ticket} · ` : ''}${free >= 0 ? `RAKIT MESIN · SLOT ${free + 1}` : `RAKIT MESIN · GARASI ${state.units.length + 1}/${UNIT_MAX}`}`,
    intro: 'Kasih nama mesin tempurmu (maks 30 karakter). Habis ini putar roda part satu per satu.',
    value: '',
    ok: ticket ? `PAKAI TIKET ${ticket} & RAKIT` : lucky || nb ? `BAYAR ${costText(buildCost(lucky, pay, bc(lucky)))} & RAKIT` : 'MULAI RAKIT',
  }, (name) => { if (ticket ? useTicket(ticket) : payBuild(lucky, pay, bc(lucky))) startDraft(name, free, null, lucky, ticket); }), { base: nb, luckyBase: 0 });
}
// What a build costs: `base` coins (0 new build, REROLL_COST reroll) plus the SUPER LUCKY price if chosen.
const buildCost = (lucky, pay, base) => ({ coin: base + (lucky && pay === 'coin' ? LUCKY.coin : 0), diamond: lucky && pay === 'diamond' ? LUCKY.diamond : 0 });
const costText = (c) => [c.diamond && `${c.diamond} DIAMOND`, c.coin && `${c.coin} KOIN`].filter(Boolean).join(' + ') || 'GRATIS';
const canPay = (c) => state.coin >= c.coin && state.diamond >= c.diamond;
function payBuild(lucky, pay, base) {
  const c = buildCost(lucky, pay, base);
  if (!canPay(c)) { toast(state.diamond < c.diamond ? 'DIAMOND KURANG' : 'KOIN KURANG'); return false; }
  state.coin -= c.coin; state.diamond -= c.diamond;
  renderTop();
  return true;
}
// v2.2: pick normal (free) or SUPER LUCKY (paid, much better odds on every part wheel)
function buildChoice(onPick, { reroll = false, base = 0, luckyBase = base } = {}) {
  const P = TIERS.filter((t) => LUCKY.pct[t.key] != null && TIER[t.key].rank >= TIER.EPIK.rank);
  const odds = P.map((t) => `<li style="--c:${t.color}"><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span><s>${t.pct}%</s><b>${LUCKY.pct[t.key]}%</b></li>`).join('');
  const word = reroll ? 'REROLL' : 'RAKIT';
  const cD = buildCost(true, 'diamond', luckyBase), cC = buildCost(true, 'coin', luckyBase), cF = buildCost(false, null, base);
  const price = (c) => [c.diamond && `${IC.gem} ${c.diamond}`, c.coin && `${IC.coin} ${c.coin}`].filter(Boolean).join(' + ');
  const body = openSheet(reroll ? 'REROLL MESIN' : 'RAKIT MESIN BARU', `<div class="lk-pick">
      <button class="lk-opt" data-lk="free" ${canPay(cF) ? '' : 'disabled'}><small>${word} BIASA</small><b>${base ? price(cF) : 'GRATIS'}</b><span>Peluang normal di tiap roda part.</span></button>
      <div class="lk-opt lk-gold"><small>★ SUPER LUCKY ${word}</small><b>HOKI-HOKIAN</b><span>Semua roda part pakai peluang lucky. Tetap untung-untungan!</span>
        <ul class="lk-odds">${odds}</ul>
        <div class="lk-pay"><button class="u-act" data-lk="diamond" ${canPay(cD) ? '' : 'disabled'}>${price(cD)}</button><button class="u-act" data-lk="coin" ${canPay(cC) ? '' : 'disabled'}>${price(cC)}</button></div></div>
      ${TICKETS.filter((g) => state.tickets?.[g] > 0).map((g) => `<button class="lk-opt lk-ticket" data-ticket="${g}" style="--c:${GRADE_COLOR[g]}"><small>TIKET ${g} · PUNYA ${state.tickets[g]}</small><b>PASTI ${g}</b><span>Roda tetap diputar, tapi hasil akhirnya dijamin grade ${g}. Gratis, pakai 1 tiket.</span></button>`).join('')}
    </div>`);
  body.querySelectorAll('[data-lk]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); const k = b.dataset.lk; onPick(k !== 'free', k); }));
  body.querySelectorAll('[data-ticket]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); onPick(false, null, b.dataset.ticket); }));
}

// ---- v2.8 build tickets (from REDEEM CODE): the build's grade is guaranteed to land in the band
const TICKETS = ['GOD', 'EX+'];
const TICKET_BAND = { GOD: [540, Infinity], 'EX+': [440, 540] }; // part-stat total, see GRADES in data.js
// tier weights while drawing a ticket build (the band check below has the final say)
const TICKET_W = { GOD: { UNBOUND: 30, UNREAL: 45, MITOS: 20, LEGENDA: 5 }, 'EX+': { UNBOUND: 3, UNREAL: 30, MITOS: 42, LEGENDA: 25 } };
function useTicket(g) {
  if (!(state.tickets?.[g] > 0)) { toast(`TIKET ${g} HABIS`); return false; }
  state.tickets[g]--;
  return true;
}
const partSum = (it) => STAT_KEYS.reduce((a, k) => a + (it?.stats?.[k] || 0), 0);
// Pick for wheel `stage` of a ticket build: only parts that still let the finished build land in
// the band (given the best / worst the remaining wheels can give), weighted toward rare tiers.
function ticketRoll(stage, items) {
  const d = state.draft, [lo, hi] = TICKET_BAND[d.ticket], tw = TICKET_W[d.ticket];
  const cur = d.picks.reduce((a, id) => a + partSum(ITEM[id]), 0);
  const rest = (cls) => {
    let mn = 0, mx = 0;
    for (let j = stage + 1; j < WHEELS.length; j++) { const s = poolOf(WHEELS[j], cls).map(partSum); mn += Math.min(...s); mx += Math.max(...s); }
    return [mn, mx];
  };
  const fixed = stage === WHEEL_INDEX.kelas ? null : rest(draftClass());
  const ok = items.map((it) => {
    const [mn, mx] = fixed || rest(it.key);
    const v = cur + partSum(it);
    return v + mx >= lo && v + mn < hi;
  });
  const w = items.map((it, i) => (!ok[i] ? 0 : TIER[it.tier].budget ? (tw[it.tier] || 0.05) / items.filter((x) => x.tier === it.tier).length : it.w ?? TIER[it.tier].weight));
  const tot = w.reduce((a, x) => a + x, 0);
  if (!tot) return items.reduce((b, it, i) => (partSum(it) > partSum(items[b]) ? i : b), 0); // can't happen: band is always reachable
  let r = rand() * tot, k = 0;
  while (k < items.length - 1 && (r -= w[k]) >= 0) k++;
  return k;
}

function startDraft(name, slot, reroll, lucky = false, ticket = null) {
  state.draft = { picks: [], ack: 0, no: Math.max(0, ...state.units.map((u) => u.no)) + 1, name, slot, reroll, lucky, ticket };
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
  buildChoice((lucky, pay, ticket) => nameSheet({
    title: ticket ? `TIKET ${ticket} · REROLL` : `${lucky ? 'SUPER LUCKY ' : ''}REROLL · ${costText(buildCost(lucky, pay, REROLL_COST))}`,
    intro: `<b style="color:#ff8a8a">${u.name}</b> (LV ${u.lv}) akan dibongkar dan dirakit ulang dari nol: part yang terpasang, pilot, level dan EXP hilang. Part di gudang aman. Mesin lama tetap dipakai sampai rakitan baru selesai.`,
    value: u.name,
    ok: ticket ? `PAKAI TIKET ${ticket} & REROLL` : `BAYAR ${costText(buildCost(lucky, pay, REROLL_COST))} & REROLL`,
  }, (name) => { if (ticket ? useTicket(ticket) : payBuild(lucky, pay, REROLL_COST)) startDraft(name, slotOf(u.id), u.id, lucky, ticket); }), { reroll: true, base: REROLL_COST });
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
  wheel.resize(Math.max(160, Math.min(380, LAND() ? $('#g-wheelzone').clientWidth - 20 : $('#app').clientWidth - 44, avail)));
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
  px($(`#${prefix}-name`), s.name, { scale: 3, maxWidth: LAND() ? $(`#${prefix}-name`).parentElement.clientWidth - 4 : $('#app').clientWidth - 120 });
  $(`#${prefix}-class`).textContent = s.cls;
  px($(`#${prefix}-grade`), s.grade, { scale: 5, color: GRADE_COLOR[s.grade] });
  $(`#${prefix}-pwr`).textContent = `POWER ${s.power}`;
}
const draftKicker = (d) => `${d.ticket ? `★ TIKET ${d.ticket} · ` : ''}${d.lucky ? '★ SUPER LUCKY · ' : ''}${d.reroll ? 'REROLL' : `RAKITAN #${pad(d.no, 3)}`} · ${d.slot >= 0 ? `SLOT ${d.slot + 1}` : 'GARASI'}`;

function rollHead(stage) {
  const w = WHEELS[stage];
  $('#g-stage').innerHTML = `SPIN <b>${pad(stage + 1)}/${WHEELS.length}</b> · SEKARANG MEMUTAR`;
  px($('#g-part'), w.title, { scale: LAND() ? 3 : 4, color: '#45e3ff', maxWidth: LAND() ? $('#g-part').parentElement.clientWidth - 20 : $('#app').clientWidth - 28 });
  renderPicks(stage);
}
// Landscape RAKIT side list: every wheel of this build, filled ones in their tier colour, the current one blinking.
function renderPicks(stage) {
  const d = state.draft;
  if (!d) return;
  $('#g-picks').innerHTML = WHEELS.map((w, i) => {
    const it = ITEM[d.picks[i]];
    const shown = it && (i < stage || phase === 'reveal' || i < d.ack);
    return `<div class="gp ${shown ? '' : 'todo'} ${i === stage ? 'now' : ''}" style="--c:${shown ? chipCol(it) : '#2b3a48'}"><small>${w.title}</small><b>${shown ? it.short : '?'}</b></div>`;
  }).join('');
}

const draftPicks = (n) => state.draft.picks.slice(0, n);
// The class is the first spin; LEGS and BODY are drawn from that class's pool.
const draftClass = (d = state.draft) => ITEM[d?.picks[WHEEL_INDEX.kelas]]?.key || 'MECHA';
let curItems = [];
// SUPER LUCKY builds scale every part's chance by its tier's lucky/normal odds (class/role wheels untouched)
const luckyW = (it) => (TIER[it.tier].budget ? { ...it, w: (it.w ?? TIER[it.tier].weight) * LUCKY.pct[it.tier] / TIER[it.tier].pct } : it);
const itemsFor = (stage) => { const items = poolOf(WHEELS[stage], draftClass()); return state.draft?.lucky ? items.map(luckyW) : items; };
const chipCol = (it) => (it.ink && !TIER[it.tier].budget ? it.ink : TC(it.tier));

function aimGacha() {
  requestAnimationFrame(() => {
    if (phase === 'reveal') hangar?.setView('reveal', focusOf($('#g-mech')));
    else if (LAND()) hangar?.setView('bay', focusOf($('#g-mech')));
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
  autoN = 0; renderAuto(); renderPity();
  gScreen.classList.toggle('lucky', !!d.lucky);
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
  gScreen.classList.toggle('lucky', !!d.lucky);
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
  card.innerHTML = `<div class="rv-top"><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span><small>${w.title} TERPASANG · PELUANG ${pct(chance(d.lucky ? luckyW(it) : it))}</small></div>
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

$('#g-spin').addEventListener('click', () => {
  if (phase === 'spinning') { wheel.skip(); return; }
  if (autoN) { autoN = 0; renderAuto(); }
  if (phase === 'reveal') return advance();
  spinOnce(false);
});
// one wheel: draw (with pity), spin, land, reveal
async function spinOnce(quick) {
  const d = state.draft;
  if (!d || phase !== 'ready') return;
  const stage = d.ack;
  const w = WHEELS[stage];
  // Decide first and save, so leaving mid-spin can't reroll. The pool is filtered before the draw.
  const items = itemsFor(stage);
  const idx = d.ticket ? ticketRoll(stage, items) : pityRoll(items);
  d.picks.push(items[idx].id);
  save();
  renderPity();
  phase = 'spinning';
  setSpinBtn('LEWATI »');
  await wheel.spinTo(idx, state.fast || quick ? 450 : 4600);
  if (screen !== 'gacha' || state.draft !== d || d.ack !== stage) return;
  phase = 'landed';
  setSpinBtn('...', true);
  const it = items[idx];
  const t = { ...TIER[it.tier], color: chipCol(it) };
  sfx.land(t.rank);
  const wrap = $('.wheel-wrap');
  wrap.classList.remove('flash'); void wrap.offsetWidth; wrap.classList.add('flash');
  const r = gameRect(wrap);
  fx.rarity(t.rank, t.color, `${t.label}!`, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, `${w.title} · ${it.name.toUpperCase()}`);
  await sleep(state.fast || quick ? 250 : 450 + t.rank * 280);
  if (screen !== 'gacha' || state.draft !== d || d.ack !== stage) return;
  enterReveal(true);
}
// AUTO 5x: spins and installs up to five wheels in a row (stops before the last part so the finish is seen). Tap again = stop.
let autoN = 0;
function renderAuto() {
  const b = $('#g-auto');
  b.innerHTML = autoN ? `STOP<small>SISA ${autoN}</small>` : 'AUTO<small>5x</small>';
  b.classList.toggle('on', !!autoN);
}
function renderPity() {
  const n = wheelPity();
  $('#g-pity').innerHTML = `<div><small>PITY MITOS+</small><b>${n}/${PITY_MAX}</b></div><span class="bar"><i style="width:${(n / PITY_MAX) * 100}%"></i></span><small>Pasti MITOS+ di spin ke-${PITY_MAX} · dibawa antar rakitan</small>`;
}
$('#g-auto').addEventListener('click', async () => {
  sfx.click();
  if (autoN) { autoN = 0; renderAuto(); return; }
  autoN = 5; renderAuto();
  while (autoN > 0) {
    const d = state.draft;
    if (!d || screen !== 'gacha') break;
    if (phase === 'reveal') { if (d.ack + 1 >= WHEELS.length) break; advance(); }
    if (phase !== 'ready') break;
    await spinOnce(true);
    if (!autoN) break;
    autoN--; renderAuto();
    if (autoN) await sleep(900);
  }
  autoN = 0; renderAuto();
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
  $('#c-paint').innerHTML = `<i style="background:${s.paint}"></i>${s.by.blok.short} · ${s.by.cat.name.toUpperCase()} <button class="u-act mini" data-recolor="${unit.id}">CAT ULANG</button>`;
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
    <button class="btn" data-reroll="${unit.id}" ${busy ? 'disabled' : ''}>${busy ? 'SEDANG REROLL' : 'REROLL'}<small>${REROLL_COST} KOIN</small></button>
    <button class="btn btn-ghost btn-danger" data-remove="${unit.id}" ${busy ? 'disabled' : ''}>BUANG<small>DARI GARASI</small></button>`;
}
// v2.8 CAT ULANG: spin the SKEMA CAT wheel again for a finished machine. The paint counts toward
// the grade, so it can go up or down; rarer paints also get a richer finish (mecha3d_rem.js LUX).
const RECOLOR = { coin: 300, diamond: 30 };
function recolorSheet(u) {
  if (!u) return;
  if (state.draft?.reroll === u.id) return toast('MESIN INI LAGI DI-REROLL');
  const wi = WHEEL_INDEX.cat, cur = ITEM[u.picks[wi]], s = sumU(u);
  const body = openSheet(`CAT ULANG · ${u.name}`, `<div class="item-head" style="--c:${TC(cur.tier)}"><div><small>CAT SEKARANG · ${TIER[cur.tier].label}</small><b>${cur.name.toUpperCase()}</b></div></div>
    <p>Putar roda <b>SKEMA CAT</b> sekali lagi, cat lama diganti hasil baru. Cat ikut ngitung grade, jadi bisa naik atau turun (sekarang <b>Grade ${s.grade}</b>).</p>
    <p class="note">Makin langka makin mewah: EPIK satin · LEGENDA metalik · MITOS lapis kaca · UNREAL mutiara + trim nyala · UNBOUND krom.</p>
    <div class="actions"><button class="btn btn-ghost" data-rc="coin" ${state.coin < RECOLOR.coin ? 'disabled' : ''}>CAT BIASA<small>${RECOLOR.coin} KOIN</small></button>
    <button class="btn" data-rc="diamond" ${state.diamond < RECOLOR.diamond ? 'disabled' : ''}>★ CAT LUCKY<small>${RECOLOR.diamond} DIAMOND</small></button></div>`);
  body.querySelectorAll('[data-rc]').forEach((b) => b.addEventListener('click', () => {
    const lucky = b.dataset.rc === 'diamond';
    if (lucky ? state.diamond < RECOLOR.diamond : state.coin < RECOLOR.coin) return toast(lucky ? 'DIAMOND KURANG' : 'KOIN KURANG');
    if (lucky) state.diamond -= RECOLOR.diamond; else state.coin -= RECOLOR.coin;
    const items = poolOf(WHEELS[wi], s.kelas).map((it) => (lucky ? luckyW(it) : it));
    const it = items[rollWheel(items)];
    u.picks = u.picks.slice(); u.picks[wi] = it.id;
    save(); renderTop(); closeSheet();
    const after = sumU(u), t = TIER[it.tier];
    if (screen === 'card') renderCard(u.id); else showHomeUnit();
    sfx.land(t.rank);
    fx.rarity(t.rank, t.color, `${t.label}!`, { x: gameW() / 2, y: gameH() / 2 }, `SKEMA CAT · ${it.name.toUpperCase()}`);
    toast(after.grade === s.grade ? `CAT BARU: ${it.name.toUpperCase()}` : `CAT BARU: ${it.name.toUpperCase()} · GRADE ${s.grade} → ${after.grade}`);
  }));
}
// Drop machines for good: accessories back to the gudang (sold if it is full), every reference cleared.
// Returns the coins from accessories that didn't fit.
function removeUnits(ids) {
  let sold = 0;
  for (const id of ids) {
    const u = unitById(id);
    if (!u || state.draft?.reroll === id) continue;
    for (const k of ACC_KEYS.filter((k2) => u.acc?.[k2])) {
      const lv = u.accLv?.[k] || 1;
      if (state.inv.length < INV_MAX) state.inv.push({ uid: newUid(), id: u.acc[k], lv });
      else sold += SCRAP[ITEM[u.acc[k]].tier] * lv;
    }
    state.units = state.units.filter((x) => x.id !== id);
    state.slots = state.slots.map((x) => (x === id ? null : x));
    if (state.showcase === id) state.showcase = null;
    if (state.formation) delete state.formation[id];
    TR.bays = TR.bays.map((x) => (x === id ? null : x));
  }
  state.coin += sold;
  save(); renderTop();
  return sold;
}
// v2.8: throw a machine out of the garage. Installed parts go with it; accessories go back to the gudang.
function askRemove(u) {
  if (!u) return;
  if (state.draft?.reroll === u.id) return toast('MESIN INI LAGI DI-REROLL');
  if (state.units.length <= 1) return toast('MINIMAL HARUS ADA 1 MESIN');
  const s = sumU(u);
  const accs = ACC_KEYS.filter((k) => u.acc?.[k]);
  const body = openSheet(`BUANG ${u.name}?`, `<p><b style="color:#ff8a8a">${u.name}</b> (Grade ${s.grade} · LV ${u.lv}) bakal dibuang dari garasi <b>selamanya</b>. Part yang terpasang dan pilotnya ikut hilang, level dan EXP juga.${accs.length ? ` ${accs.length} aksesoris yang terpasang balik ke GUDANG.` : ''}</p>
    <p class="note">Ga bisa dibatalin. Ketik <b>BUANG</b> buat yakin.</p>
    <input class="name-in" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="BUANG">
    <div class="actions"><button class="btn btn-ghost" data-no>BATAL</button><button class="btn btn-danger" data-yes disabled>BUANG MESIN</button></div>`);
  const input = body.querySelector('input'), yes = body.querySelector('[data-yes]');
  input.addEventListener('input', () => { input.value = input.value.toUpperCase(); yes.disabled = input.value.trim() !== 'BUANG'; });
  body.querySelector('[data-no]').addEventListener('click', () => { sfx.click(); closeSheet(); });
  yes.addEventListener('click', () => {
    if (!unitById(u.id)) return closeSheet();
    const sold = removeUnits([u.id]);
    sfx.click(); closeSheet();
    toast(`${u.name} DIBUANG${sold ? ` · GUDANG PENUH, AKSESORIS DIJUAL +${sold} KOIN` : ''}`);
    go('koleksi');
  });
  setTimeout(() => input.focus(), 60);
}
document.addEventListener('click', (e) => {
  const sh = e.target.closest('[data-show]');
  const rr = e.target.closest('[data-reroll]');
  const rm = e.target.closest('[data-remove]');
  if (rm) { sfx.click(); return askRemove(unitById(rm.dataset.remove)); }
  const rc = e.target.closest('[data-recolor]');
  if (rc) { sfx.click(); return recolorSheet(unitById(rc.dataset.recolor)); }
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
    <button class="u-act ghost" data-invtool="sell">JUAL MURAHAN<small>RONGSOK+BIASA LV 1</small></button>
    <button class="u-act" data-invtool="best">EQUIP TERBAIK<small>SEMUA SKUAD</small></button>
    <label class="inv-auto"><input type="checkbox" data-invtool="auto" ${state.autoAcc ? 'checked' : ''}> <span>AUTO TIAP BUKA PETI<br><small>GABUNG + JUAL RONGSOK</small></span></label>`;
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
  const inv = kTab === 'gudang', tr = kTab === 'latihan';
  $('.k-squad').hidden = inv || tr;
  $('#k-inv').hidden = !inv;
  $('#k-train').hidden = !tr;
  if (inv) renderInv();
  if (tr) renderTrain();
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
        <b>${building ? 'SEDANG DIRAKIT' : 'SLOT KOSONG'}</b><small>${building ? `${d.name} · RODA ${d.ack}/${WHEELS.length}` : bench.length ? 'Ambil mesin dari garasi atau rakit baru.' : `Rakit mesin baru di sini (${state.units.length ? `${BUILD_COST} koin` : 'gratis'}).`}</small>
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
  if (garPick) for (const id of [...garPick]) if (!bench.some((u) => u.id === id)) garPick.delete(id);
  const pickable = bench.filter((u) => d?.reroll !== u.id);
  $('#k-garage').innerHTML = `<div class="pick-head"><small class="sec">GARASI · ${state.units.length}/${UNIT_MAX} MESIN · ${bench.length} CADANGAN</small>
    ${pickable.length ? (garPick ? '' : '<button class="u-act ghost" data-gpick="on">PILIH & BUANG</button>') : ''}</div>
    ${garPick ? `<div class="pick-bar"><b>${garPick.size} MESIN DIPILIH</b><small>Tap kartu mesin garasi buat pilih</small>
      <button class="u-act ghost" data-gpick="all">PILIH SEMUA</button><button class="u-act ghost" data-gpick="off">BATAL</button>
      <button class="u-act danger" data-gpick="go" ${garPick.size ? '' : 'disabled'}>BUANG ${garPick.size || ''}</button></div>` : ''}
    <ul class="sq-grid" data-glist></ul>`;
  const gl = $('#k-garage [data-glist]');
  for (const u of bench) {
    const li = document.createElement('li');
    li.className = `sq-card bench${garPick ? (garPick.has(u.id) ? ' picked' : ' picking') : ''}`;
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
// v2.8: machine picker as portrait cards. ref = the machine coming in (swap): shows it on top and
// each card's squad-power change if that one goes out; the weakest is tagged.
function pickSheet(title, list, onPick, ref = null) {
  const sp = new Map(list.map((u) => [u.id, sumU(u)]));
  const rs = ref && sumU(ref);
  const weakest = ref && list.length > 1 ? list.reduce((a, u) => (sp.get(u.id).power < sp.get(a.id).power ? u : a)) : null;
  const card = (u, s, extra = '') => `<div class="pk-art"><img src="${portrait(s.by)}" alt=""><span class="pk-g" data-g="${s.grade}"></span><span class="pk-lv">LV ${u.lv}</span>${extra}</div>
    <div class="pk-info"><b class="pk-name">${u.name}</b><small>${s.cls}</small><div class="pk-row">${s.role ? roleChip(s.role) : ''}<span class="pk-pw">POWER ${s.power}</span></div></div>`;
  const body = openSheet(title, `${rs ? `<div class="pk-in" style="--k:${(CLASSES[rs.kelas] || CLASSES.MECHA).col}"><em>MASUK SKUAD</em>${card(ref, rs)}</div><small class="sec">PILIH YANG KELUAR KE GARASI</small>` : ''}
    <ul class="pk-grid">${list.map((u) => {
      const s = sp.get(u.id), d = rs ? rs.power - s.power : null;
      return `<li><button class="pk-card${u === weakest ? ' weak' : ''}" data-pick="${u.id}" style="--k:${(CLASSES[s.kelas] || CLASSES.MECHA).col}">
        ${card(u, s, u === weakest ? '<em class="pk-tag">PALING LEMAH</em>' : '')}
        ${d != null ? `<span class="pk-d ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲ +' : '▼ '}${d} POWER SKUAD</span>` : ''}</button></li>`;
    }).join('')}</ul>`);
  body.querySelectorAll('[data-g]').forEach((el) => px(el, el.dataset.g, { scale: 2, color: GRADE_COLOR[el.dataset.g] }));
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
    pickSheet(`TUKER ${unitById(id).name} DENGAN...`, squadUnits(), (out2) => putInSlot(id, state.slots.indexOf(out2)), unitById(id));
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

// ---- LATIHAN tab: simulator bays + feed (v2.4)
let feedSel = null; // unit id picked for feeding
const fmtRate = (r) => (r < 1 ? r.toFixed(2) : r.toFixed(1));
const popOut = (el, ms) => setTimeout(() => el.parentNode?.removeChild(el), ms);
function bayHtml(i) {
  const open = i < trainBays(TR.lv);
  const u = open && unitById(TR.bays[i]);
  if (!open) return `<li class="tr-bay locked"><div class="tr-pod"><span class="tr-lock">&#9632;</span></div><b>BAY ${i + 1}</b><small>BUKA DI SIM LV ${TRAIN.bayLv[i]}</small></li>`;
  if (!u) return `<li class="tr-bay free"><button class="tr-pod" data-tr-pick="${i}"><span class="tr-plus">+</span></button><b>BAY ${i + 1}</b><small>Taruh mesin di sini</small></li>`;
  const s = sumU(u), capped = u.lv >= lvCap(u.rank);
  return `<li class="tr-bay on${capped ? ' capped' : ''}" data-bay="${i}" style="--c:${(CLASSES[s.kelas] || CLASSES.MECHA).col}">
    <button class="tr-pod" data-card="${u.id}"><img alt="" src="${portrait(s.by)}"><i class="tr-scan"></i><i class="tr-belt"></i><span class="tr-lv" data-bay-lv>LV ${u.lv}</span></button>
    <b>${escH(u.name)}</b><small data-bay-txt>${capped ? 'LV MAKS RANK' : expText(u)}</small>${expBar(u)}
    <button class="tr-out" data-tr-out="${i}">KELUARIN</button></li>`;
}
function renderTrain() {
  const box = $('#k-train');
  const lv = TR.lv, max = lv >= TRAIN.maxLv, cost = trainCost(lv);
  const nb = trainBays(lv), nxt = TRAIN.bayLv.find((n) => n > lv);
  if (!state.units.some((u) => u.id === feedSel)) feedSel = TR.bays.find(Boolean) || state.units[0]?.id || null;
  const fu = unitById(feedSel);
  box.innerHTML = `<div class="tr-sim">
      <div class="tr-sim-l"><small>SIMULATOR LATIHAN</small><span data-tr-lvpx></span>
        <em>${fmtRate(trainRate(lv))} EXP/DTK <small>per mesin</small>${max ? '' : ` <i>→ ${fmtRate(trainRate(lv + 1))}</i>`}</em>
        <small>${nb} BAY${nxt ? ` · BAY BARU DI LV ${nxt}` : ''} · TETEP JALAN PAS GAME DITUTUP (MAKS ${TRAIN.offlineH} JAM)</small></div>
      <button class="u-act tr-up" data-tr-up ${max || state.coin < cost ? 'disabled' : ''}>${max ? 'LV MAKS' : `UPGRADE<small>${IC.coin} ${cost}</small>`}</button>
    </div>
    <ul class="tr-bays">${TRAIN.bayLv.map((_, i) => bayHtml(i)).join('')}</ul>
    <small class="sec">PAKAN MESIN · DROP DARI MISI, MAKIN TINGGI BAB MAKIN GACOR</small>
    <div class="fd-units">${state.units.map((u) => `<button class="fd-u ${u.id === feedSel ? 'on' : ''}" data-fd-u="${u.id}"><img alt="" src="${portrait(sumU(u).by)}"><span>LV${u.lv}</span></button>`).join('')}</div>
    ${fu ? `<div class="fd-sel"><b>${escH(fu.name)}</b><small>${expText(fu)}</small>${expBar(fu)}</div>` : '<p class="note">Belum ada mesin.</p>'}
    <ul class="fd-grid">${FEED.map((f) => {
      const n = state.feed[f.key] || 0;
      return `<li class="fd-it ${n ? '' : 'none'}" data-fd="${f.key}"><span class="fd-ic"><img class="px-img" alt="" src="${feedIcon(f.key, 4)}"></span><div class="fd-tx"><b>${f.name}</b><small>BAB ${f.ch} · +${f.exp} EXP</small></div><span class="fd-n">x${n}</span>
        <div class="fd-acts"><button data-fd-go="1" ${n && fu ? '' : 'disabled'}>+1</button><button data-fd-go="10" ${n > 1 && fu ? '' : 'disabled'}>+10</button><button data-fd-go="max" ${n && fu ? '' : 'disabled'}>MAX</button></div></li>`;
    }).join('')}</ul>`;
  px(box.querySelector('[data-tr-lvpx]'), `LV ${lv}`, { scale: 4, color: '#ffd34a' });
}
// live tick: refresh bars and pop a "+N" without rebuilding the panel
function trainLive(g) {
  for (const li of $$('#k-train [data-bay]')) {
    const u = unitById(TR.bays[li.dataset.bay]);
    if (!u) continue;
    const capped = u.lv >= lvCap(u.rank);
    li.querySelector('[data-bay-lv]').textContent = `LV ${u.lv}`;
    li.querySelector('[data-bay-txt]').textContent = capped ? 'LV MAKS RANK' : expText(u);
    li.querySelector('.exp').outerHTML = expBar(u);
    li.classList.toggle('capped', capped);
    if (capped) continue;
    const f = document.createElement('span');
    f.className = 'tr-pop';
    f.textContent = `+${g}`;
    li.querySelector('.tr-pod').append(f);
    popOut(f, 1000);
  }
  const fu = TR.bays.includes(feedSel) && unitById(feedSel), sel = $('#k-train .fd-sel');
  if (fu && sel) { sel.querySelector('small').textContent = expText(fu); sel.querySelector('.exp').outerHTML = expBar(fu); }
}
const feedLine = (f, n) => `<div class="feed-drop"><span><img class="px-img" alt="" src="${feedIcon(f.key, 2)}">PAKAN: ${f.name}</span><b>x${n}</b></div>`;
// bay picker: portrait cards with level, EXP to the rank cap and a "maks" stamp
function trainPickSheet(i, list) {
  const rate = trainRate(TR.lv);
  const body = openSheet(`BAY ${i + 1} · PILIH MESIN`, `<p class="tp-hint">${fmtRate(rate)} EXP/DTK · mesin yang masih bisa naik level ada di depan</p>
    <ul class="tp-grid">${list.map((u) => {
      const s = sumU(u), capped = u.lv >= lvCap(u.rank), left = expToCap(u), inSq = state.slots.includes(u.id);
      const hrs = left / rate / 3600;
      return `<li><button class="tp-card${capped ? ' capped' : ''}" data-tp="${u.id}" style="--c:${(CLASSES[s.kelas] || CLASSES.MECHA).col};--g:${GRADE_COLOR[s.grade]}">
        <span class="tp-art"><img alt="" src="${portrait(s.by)}"><em>${s.grade}</em><i>LV ${u.lv}</i>${inSq ? '<u>SKUAD</u>' : ''}${capped ? '<s>LV MAKS RANK</s>' : ''}</span>
        <b>${escH(u.name)}</b><small>${s.role || ''} · ${s.kelas || ''}</small>${expBar(u)}
        <span class="tp-eta">${capped ? 'NAIKIN RANK DULU' : `MAKS LV ${lvCap(u.rank)} ± ${hrs < 1 ? `${Math.max(1, Math.round(hrs * 60))} MNT` : `${hrs.toFixed(1)} JAM`}`}</span></button></li>`;
    }).join('')}</ul>`);
  body.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => {
    sfx.click(); closeSheet(); trainTick(); TR.bays[i] = b.dataset.tp; save(); sfx.install(); renderTrain();
  }));
}
function feedUnit(u, f, want) {
  const have = state.feed[f.key] || 0;
  const need = Math.ceil(expToCap(u) / f.exp);
  if (!need) return toast('LV MAKS RANK · NAIKIN RANK DULU');
  const n = Math.min(have, need, want === 'max' ? Infinity : Number(want));
  if (!n) return;
  state.feed[f.key] = have - n;
  const lv0 = u.lv;
  addExp(u, n * f.exp);
  save();
  if (u.lv > lv0) { sfx.done(); toast(`${u.name} LV ${lv0} → ${u.lv}!`); } else sfx.install();
  renderTrain();
  $(`#k-train [data-fd="${f.key}"]`)?.classList.add('fed');
  const sel = $('#k-train .fd-sel');
  if (sel) {
    sel.classList.add('fed');
    const pop = document.createElement('span');
    pop.className = 'fd-pop';
    pop.innerHTML = `<img class="px-img" alt="" src="${feedIcon(f.key, 2)}">+${n * f.exp} EXP`;
    sel.append(pop);
  }
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('#k-train')) return;
  if (e.target.closest('[data-tr-up]')) {
    const cost = trainCost(TR.lv);
    if (TR.lv >= TRAIN.maxLv || state.coin < cost) return;
    trainTick();
    state.coin -= cost;
    TR.lv++;
    save(); sfx.coin(); renderTop();
    toast(`SIMULATOR LV ${TR.lv} · ${fmtRate(trainRate(TR.lv))} EXP/DTK`);
    return renderTrain();
  }
  const pk = e.target.closest('[data-tr-pick]');
  if (pk) {
    sfx.click();
    const i = Number(pk.dataset.trPick);
    const free = state.units.filter((u) => !TR.bays.includes(u.id)).sort((a, b) => (a.lv >= lvCap(a.rank)) - (b.lv >= lvCap(b.rank)) || a.lv - b.lv); // machines that can still level first
    if (!free.length) return toast('SEMUA MESIN UDAH LATIHAN');
    return trainPickSheet(i, free);
  }
  const out = e.target.closest('[data-tr-out]');
  if (out) { trainTick(); TR.bays[Number(out.dataset.trOut)] = null; save(); sfx.click(); return renderTrain(); }
  const fu = e.target.closest('[data-fd-u]');
  if (fu) { sfx.click(); feedSel = fu.dataset.fdU; return renderTrain(); }
  const go2 = e.target.closest('[data-fd-go]');
  if (go2) {
    const u = unitById(feedSel), f = FEED.find((x) => x.key === go2.closest('[data-fd]').dataset.fd);
    if (u && f) feedUnit(u, f, go2.dataset.fdGo);
  }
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
// gudang pick bar: select any items (parts, pilots, accessories) and sell them together
const invValue = (x) => SCRAP[ITEM[x.id].tier] * (x.lv || 1);
function renderInvPick() {
  const box = $('#inv-pick');
  if (invPick) for (const uid of [...invPick]) if (!state.inv.some((x) => x.uid === uid)) invPick.delete(uid);
  if (!invPick) { box.innerHTML = state.inv.length ? '<button class="u-act ghost" data-ipick="on">PILIH & JUAL MASSAL</button>' : ''; return; }
  const sel = state.inv.filter((x) => invPick.has(x.uid));
  const coin = sel.reduce((a, x) => a + invValue(x), 0);
  const rare = sel.filter((x) => TIER[ITEM[x.id].tier].rank >= TIER.EPIK.rank).length;
  box.innerHTML = `<div class="pick-bar"><b>${sel.length} DIPILIH · +${coin} KOIN</b><small>${rare ? `${rare} EPIK ke atas ikut kepilih` : 'Tap item buat pilih'}</small>
    <button class="u-act ghost" data-ipick="all">PILIH SEMUA</button><button class="u-act ghost" data-ipick="none">KOSONGIN</button><button class="u-act ghost" data-ipick="off">BATAL</button>
    <button class="u-act danger" data-ipick="go" ${sel.length ? '' : 'disabled'}>JUAL ${sel.length || ''}</button></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ipick]');
  if (!b) return;
  sfx.click();
  const k = b.dataset.ipick;
  if (k === 'on') invPick = new Set();
  if (k === 'off') invPick = null;
  if (k === 'none') invPick.clear();
  if (k === 'all') for (const x of state.inv) if (inFilter(ITEM[x.id], invFilter)) invPick.add(x.uid);
  if (k === 'go') {
    const sel = state.inv.filter((x) => invPick.has(x.uid));
    if (!sel.length) return;
    const rare = sel.some((x) => TIER[ITEM[x.id].tier].rank >= TIER.EPIK.rank);
    if (rare && !b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = 'ADA EPIK+ · TAP LAGI'; return; }
    const coin = sel.reduce((a, x) => a + invValue(x), 0);
    state.inv = state.inv.filter((x) => !invPick.has(x.uid));
    state.coin += coin;
    invPick = null;
    save(); sfx.coin(); renderTop(); renderSquad();
    return toast(`${sel.length} ITEM DIJUAL · +${coin} KOIN`);
  }
  keepScroll(renderInv);
});
function renderInv() {
  renderInvTools();
  renderInvPick();
  $('#inv-chips').innerHTML = FILTERS.map(([k, l]) => `<button data-filter="${k}" class="${invFilter === k ? 'on' : ''}">${l}</button>`).join('');
  const list = state.inv.filter((x) => inFilter(ITEM[x.id], invFilter)).sort(byRank);
  const g = $('#inv-grid');
  if (!list.length) {
    g.innerHTML = `<li class="empty">${state.inv.length ? 'Tidak ada part di kategori ini.' : 'Gudang masih kosong. Menangkan misi buat dapat part, atau buka peti aksesoris di TOKO.'}<br><button class="btn" data-go="toko">KE TOKO</button></li>`;
    return;
  }
  g.replaceChildren(...list.map((x) => { const li = itemTile(x); if (invPick) li.classList.add(invPick.has(x.uid) ? 'picked' : 'picking'); return li; }));
}
document.addEventListener('click', (e) => {
  const f = e.target.closest('[data-filter]');
  if (f) { sfx.click(); invFilter = f.dataset.filter; renderInv(); return; }
  const it = e.target.closest('[data-item]');
  if (it && !it.closest('.drop-grid')) {
    sfx.click();
    if (invPick && it.closest('#inv-grid')) { const u2 = it.dataset.item; if (invPick.has(u2)) invPick.delete(u2); else invPick.add(u2); return keepScroll(renderInv); }
    itemSheet(it.dataset.item);
  }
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
      <li><b>Tiap ${INF_STEP} gelombang</b>: koin (150 × ke-n), EXP (100 × ke-n per mesin) dan 1 part (part bagus tiap 30 gelombang). <b>+${infMilestone(1).diamond} diamond</b> per hadiah, sekali seminggu.</li><li><b>Tiap ${INF_GEM_EVERY} gelombang</b>: +${INF_GEM} diamond, tiap run.</li></ul></details>`;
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
  opTick('inf');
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
  const waveGem = Math.floor(wave / INF_GEM_EVERY) * INF_GEM;
  state.coin += R.coin + msCoin;
  state.diamond += msDia + waveGem;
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
      <div><span>BONUS ${INF_GEM} DIAMOND TIAP ${INF_GEM_EVERY} GELOMBANG</span><b>${waveGem ? `${IC.gem}+${waveGem}` : `${INF_GEM_EVERY - wave} gel lagi`}</b></div>
      ${msN ? `<div class="inf-ms-h"><span>HADIAH ${msN}x KELIPATAN ${INF_STEP} GELOMBANG</span><b>${IC.coin}+${msCoin}${msDia ? ` · ${IC.gem}+${msDia}` : ''}</b></div>${msLines.join('')}` : `<div><span>HADIAH GELOMBANG ${INF_STEP}</span><b>${INF_STEP - wave} gel lagi</b></div>`}
      ${lines.join('')}
    </div>
    ${run.dealt ? mvpHtml(run) : ''}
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
    <div class="brief-goal"><small>TUJUAN</small><b>${GOAL[m.type].text}</b><small>5 BABAK: PILIH RUTE TIAP BABAK · BABAK 5 BOSS 2 FASE · HP TERBAWA</small></div>
    <div class="brief-grid">
      <div><small>MUSUH · POWER ${enemyFor(m)}</small><div class="foes">${foes}</div><small>SKUADMU</small><b style="color:${dc}">${missionPower(m)} · ${dl}</b></div>
      <div><small>HADIAH</small>
        <div class="rw">${IC.coin}${m.coin}${first ? ' <em>x2 PERTAMA</em>' : ''}</div>
        <div class="rw">EXP +${m.exp} / MESIN</div>
        ${first ? `<div class="rw">${IC.gem}${m.firstDiamond} <em>SEKALI</em></div>` : ''}
        ${state.daily.wins < DAILY_WIN_COUNT ? `<div class="rw">${IC.gem}${DAILY_WIN_DIAMOND} <em>HARIAN ${state.daily.wins}/${DAILY_WIN_COUNT}</em></div>` : ''}
        <div class="rw">PART ${first && m.kind !== 'normal' ? '<em>PASTI</em>' : '<em>RODA HADIAH</em>'}</div>
      </div>
    </div>
    <div class="brief-stars"><span>★ MENANG</span><span>★ TANPA MESIN HANCUR</span><span>★ BABAK BOSS BERES ≤ ${mmss(STAR_FAST * 1000)}</span></div>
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
  opTick('win', n);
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
  const feed = feedOfCh(m.ch);
  let feedN = 0;
  for (let k = 0; k < n; k++) feedN += feedDrop(m, true);
  state.feed[feed.key] = (state.feed[feed.key] || 0) + feedN;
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
      ${feedLine(feed, feedN)}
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
    m: { ...m, enemy: enemyFor(m) }, units, act: 1, actName: 'SERBUAN', atkK: 1, elites: 0,
    max, hp: { ...max }, dead: new Set(), od: 0, lost: 0, loot: { coin: 0, drop: 0 }, cards: [],
    auto: state.auto, tactic: TACTICS[state.tactic] ? state.tactic : 'serbu', cp: 2, aiming: null, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null, view: null,
  };
  go('tempur');
  bt = run;
  $('#bt-kicker').textContent = `MISI ${m.id} · ${m.type}${m.kind !== 'normal' ? ` · ${KIND_INFO[m.kind].label}` : ''}`;
  $('#bt-name').textContent = m.name;
  ld.hidden = true;
  runMission(run);
}

const liveUnits = (run) => run.units.filter((u) => !run.dead.has(u.id));
const lootCoin = (run, pct) => Math.max(1, Math.round(run.m.coin * pct));

// v2.2: a mission is 5 BABAK. Before every babak after the first the player picks 1 of 3 routes
// (each a fight with its own perk). Babak 5 = the 2-phase BOSS. HP, OD and cards carry.
async function runMission(run) {
  for (let act = 1; act <= ACTS; act++) {
    run.act = act;
    let key = 'serbu', w;
    if (act === 1) { run.actName = 'SERBUAN'; w = actFight(run.m, 1, key); }
    else {
      const pick = await routePick(run, act);
      if (bt !== run || !pick) return;
      key = pick.key; w = pick.w;
      run.actName = act === ACTS ? 'BOSS' : ROUTE[key].name;
    }
    const last = act === ACTS;
    const b = await fight(run, { ...w, phases: last, quick: act > 1 });
    if (bt !== run) return;
    if (last) return finishRun(run, b);
    if (!b.win || !liveUnits(run).length) return finishRun(run, null);
    run.loot.coin += lootCoin(run, ROUTE[key].coin);
    const card = act > 1 && ROUTE[key].card;
    if (card) {
      if (key === 'elite') run.elites = (run.elites || 0) + 1;
      sfx.coin?.(); toast(`BABAK ${act} BERES · PILIH KARTU`);
      await pickCard(run, card);
      if (bt !== run) return;
    }
  }
}

// ---- route pick before every babak (pick 1 of 3) ----
function routePick(run, act) {
  run.view?.destroy();
  run.view = null;
  run.b = null;
  setMode('fork');
  const boss = act === ACTS;
  const hurt = run.dead.size > 0 || run.units.some((u) => !run.dead.has(u.id) && run.hp[u.id] < run.max[u.id] * 0.5);
  const keys = routePicks(act, hurt);
  const fights = Object.fromEntries(keys.map((k) => [k, actFight(run.m, act, k)]));
  const squad = run.units.map((u) => {
    const s = sumU(u), dead = run.dead.has(u.id), r = dead ? 0 : run.hp[u.id] / run.max[u.id];
    return `<div class="fk-sq ${dead ? 'dead' : ''}" style="--c:${ROLES[roleOf(s.by)].col}"><img alt="" src="${portrait(s.by)}"><b>${escH(s.name)}</b><span class="bar"><i style="width:${r * 100}%;--c:${r > 0.5 ? '#5bff9b' : r > 0.25 ? '#ff8a3a' : '#ff5a5a'}"></i></span><small>${dead ? 'HANCUR' : `${Math.round(r * 100)}%`}</small></div>`;
  }).join('');
  const track = Array.from({ length: ACTS }, (_, i) => {
    const n = i + 1, cls = n < act ? 'd' : n === act ? 'n' : '';
    return `<i class="${cls}${n === ACTS ? ' b' : ''}">${n === ACTS ? '☠' : n}</i>`;
  }).join('');
  const foeList = (w) => {
    const all = [w, ...w.waves].flatMap((x) => x.foes), cnt = {};
    all.forEach((k) => { cnt[k] = (cnt[k] || 0) + 1; });
    return Object.entries(cnt).map(([k, n]) => `<span class="${FOES[k]?.boss ? 'bs' : ''}">${FOES[k]?.name || k}${n > 1 ? ` ×${n}` : ''}</span>`).join('');
  };
  const powOf = (k) => boss ? 5 : Math.max(1, Math.min(5, Math.round(ROUTE[k].pow * 3 - (ROUTE[k].pow < 1 ? 1 : 0))));
  const card = (k) => {
    const R = ROUTE[k], w = fights[k], pw = powOf(k);
    return `<button class="fk-pk ${R.elite ? 'risk' : ''}" data-fork="${k}" style="--c:${R.col}">
      <span class="fk-wm">${R.ic}</span>
      <span class="fk-top"><span class="fk-ic">${R.ic}</span><span><b>${R.name}</b><em>${R.tag}</em></span></span>
      <p>${R.desc}</p>
      <span class="fk-sec"><small>MUSUH · ${1 + w.waves.length} GEL</small><span class="fk-pow">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= pw ? 'on' : ''}"></i>`).join('')}</span></span>
      <span class="fk-foes">${foeList(w)}</span>
      <span class="fk-gain"><small>HADIAH</small><b>${R.gain}</b></span>
      <span class="fk-go"><span>AMBIL</span><i>▶</i></span>
    </button>`;
  };
  const head = act === ACTS ? 'Boss nunggu di benteng · siapin skuad' : `Pilih jalur babak ${act}`;
  $('#bt-fork').innerHTML = `<div class="fk-l"><small class="fk-k">BABAK ${act - 1} BERES</small><h3>KONDISI SKUAD</h3>${squad}
      <div class="fk-m"><span>LOOT SEJAUH INI</span><b>${IC.coin}+${run.loot.coin}</b></div><div class="fk-m"><span>OVERDRIVE</span><b style="color:#45e3ff">${run.od}%</b></div>
      <div class="fk-m"><span>DAMAGE SKUAD</span><b style="color:#ffa133">+${Math.round((run.atkK - 1) * 100)}%</b></div><div class="fk-m"><span>KARTU</span><b style="color:#c27dff">${run.cards.length}</b></div></div>
    <div class="fk-h"><div><small>BABAK ${act}/${ACTS} · ${boss ? 'BOSS' : 'PILIH RUTE'}</small><h2>${head}</h2></div><div class="fk-track">${track}</div>${run.auto ? '<span><b data-fk-auto>AUTO</b></span>' : ''}</div>
    <div class="fk-picks">${keys.map(card).join('')}</div>`;
  // auto mode: patch up a hurt squad, else damage, else a card, else the plain road
  const autoK = ['repair', 'ammo', 'intel', 'supply', 'serbu', 'elite'].find((k) => keys.includes(k) && (k !== 'repair' || hurt));
  const box = $('#bt-fork');
  return new Promise((res) => {
    let done = false;
    const take = (x) => {
      if (done || bt !== run) return;
      done = true; run.pick = null;
      sfx.done();
      box.querySelector(`[data-fork="${x}"]`)?.classList.add('sel');
      const R = ROUTE[x];
      if (R.atk) { run.atkK = Math.min(1.6, run.atkK + R.atk); toast(`SKUAD DAMAGE +${Math.round((run.atkK - 1) * 100)}%`); }
      if (R.heal) {
        let rev = 0;
        for (const u of run.units) {
          if (run.dead.has(u.id)) { run.dead.delete(u.id); run.hp[u.id] = Math.round(run.max[u.id] * R.heal); rev++; }
          else run.hp[u.id] = Math.min(run.max[u.id], run.hp[u.id] + Math.round(run.max[u.id] * R.heal));
        }
        btSfx.heal?.(); toast(rev ? `DIPERBAIKI · ${rev} MESIN HIDUP LAGI` : 'SEMUA MESIN +40% HP');
      }
      if (R.od) { run.od = Math.min(OD_MAX, run.od + R.od); run.cp = CP_MAX; toast(`OVERDRIVE +${R.od} · KOMANDO PENUH`); }
      setTimeout(() => res(bt === run ? { key: x, w: fights[x] } : null), 450);
    };
    run.pick = () => res(null);
    box.querySelectorAll('[data-fork]').forEach((el) => { el.onclick = () => take(el.dataset.fork); });
    if (run.auto) setTimeout(() => take(autoK), 1800);
  });
}

// ---- formation (remembered per machine between missions) ----
function saveFormation(p) {
  state.formation = { ...(state.formation || {}), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [...v]])) };
  save();
}

// One fight inside the route: placement phase, then the auto-battle. Resolves with the finished battle.
async function fight(run, opts) {
  const units = liveUnits(run);
  run.view?.destroy();
  run.view = null;
  // createBattle keeps saved cells that are still legal (ships on water, land units off it)
  const b = createBattle(run.m, units, { ...opts, hp: run.hp, od: run.od, cp: run.cp, manual: !run.auto, place: state.formation || {}, cards: run.cards, atkK: run.atkK });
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
  // v2.1: only the first act asks for the formation; later acts start straight away with it
  if (!opts.quick) {
    if (!state.seen.board11) { state.seen.board11 = true; save(); boardTips(); }
    await new Promise((res) => { run.go = res; });
    run.go = null;
  }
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
  run.dealt ??= {};
  for (const a of b.allies) if (!a.summon) run.dealt[a.uid] = (run.dealt[a.uid] || 0) + (b.dealt[a.id] || 0);
  run.od = Math.round(b.od);
  run.cp = b.cp;
  run.aiming = null;
  run.combos = (run.combos || 0) + b.combos;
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
  $('#bt-goal').innerHTML = `<b>ATUR POSISI</b> Seret mesin di petak biru.${wet} <em>${run.act === 1 ? GOAL[b.type].text : run.act ? `BABAK ${run.act} · ${run.actName}` : 'Pertempuran rute.'}</em>`;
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

const OBJ_TEXT = { SERBU: 'Hancurkan semua musuh', BERTAHAN: 'Bertahan sampai waktu habis', INTAI: 'Hancurkan KOMANDAN musuh', SABOTASE: 'Ledakkan GENERATOR' };
// v2.1 objective chip (campaign): act pips, what to do + progress, clock. Bosses get a big bar.
function objChip(run, b, left) {
  const pips = Array.from({ length: ACTS }, (_, j) => j + 1).map((i) => `<i class="${i < run.act ? 'd' : i === run.act ? 'n' : ''}${i === ACTS ? ' b' : ''}"></i>`).join('');
  const boss = b.foes.find((f) => f.alive && f.boss) || b.foes.find((f) => f.k === 'boss');
  const real = b.foes.filter((f) => !f.summon);
  let what, prog = '', n = '';
  if (boss) what = boss.name;
  else if (b.type === 'BERTAHAN') { what = OBJ_TEXT.BERTAHAN; prog = 1 - left / timeLimit(b); }
  else {
    const obj = real.find((f) => f.obj);
    what = obj && (b.type === 'INTAI' || b.type === 'SABOTASE') ? OBJ_TEXT[b.type] : OBJ_TEXT.SERBU;
    const dead = real.filter((f) => !f.alive).length;
    prog = dead / Math.max(1, real.length); n = `${dead}/${real.length}`;
  }
  const html = `<span class="oc-what"><small>BABAK ${run.act}/${ACTS}<span class="oc-pips">${pips}</span></small><b>${what}</b></span>${prog !== '' && !n ? `<span class="oc-bar"><i style="width:${Math.round(prog * 100)}%"></i></span>` : ''}${n ? `<b class="oc-n">${n}</b>` : ''}<span class="oc-tm">${mmss(left * 1000)}</span>${run.act === ACTS ? `<span class="oc-star ${b.t <= STAR_FAST ? '' : 'off'}" title="Bintang 3: beresin babak boss sebelum ini habis">★ ${mmss(Math.max(0, STAR_FAST - b.t) * 1000)}</span>` : ''}`;
  if (run.goalHtml !== html) { run.goalHtml = html; $('#bt-goal').innerHTML = html; }
  const bb = $('#bt-boss');
  bb.hidden = !boss;
  if (boss) bb.innerHTML = `<div class="bb-row"><b>${boss.name}</b><span>${boss.k !== 'boss' ? 'MINI BOS' : b.phase2 ? 'FASE 2/2 · NGAMUK' : 'FASE 1/2'}</span></div><div class="bb-bar"><i style="width:${(Math.max(0, boss.hp) / boss.hpMax) * 100}%"></i><em></em></div>`;
  bb.classList.toggle('rage', !!b.phase2);
}
function renderBattle() {
  const run = bt;
  if (!run?.b || btScreen().dataset.mode !== 'fight') return;
  const { b } = run;
  const left = Math.ceil(timeLeft(b));
  $('#bt-round').innerHTML = `<small>GEL ${b.wave}/${b.waveN}</small><b>${left}s</b>`;
  btScreen().dataset.act = run.act || '';
  if (!run.act) $('#bt-boss').hidden = true;
  if (run.boss) {
    const html = `<b>RAID</b> Hajar ${BOSS.name} sebanyak mungkin sebelum waktu habis. <em>DAMAGE ${fmtBig(b.dealtAll)}</em>`;
    if (run.goalHtml !== html) { run.goalHtml = html; $('#bt-goal').innerHTML = html; }
  } else if (run.inf) {
    const obj = b.foes.find((f) => (f.obj || f.boss) && (f.alive || b.wave === b.waveN));
    const cleared = b.wave - 1;
    if (cleared >= INF_GEM_EVERY && cleared % INF_GEM_EVERY === 0 && run.msShown !== cleared) { run.msShown = cleared; toast(`GELOMBANG ${cleared} TEMBUS! +${INF_GEM} DIAMOND${cleared % INF_STEP === 0 ? ' · HADIAH KEKUMPUL' : ''}`); sfx.coin(); }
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
  } else objChip(run, b, left);
  // v2.1 unit cards: portrait card, cooldown shade from the top, segmented HP, ready = lifted + skill name
  const allies = b.allies.filter((a) => !a.summon);
  const box = $('#bt-units');
  const key = allies.map((a) => a.uid).join('|');
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.innerHTML = allies.map((a) => {
      const u = run.units.find((x) => x.id === a.uid);
      return `<button class="bu" data-cast="${a.id}" style="--c:${ROLES[a.role].col}"><span class="bu-in">
        <img class="bu-pt" alt="" src="${u ? portrait(sumU(u).by) : ''}"><span class="bu-lv">${u ? u.lv : ''}</span><span class="bu-cl" title="${a.role}">${a.role[0]}</span>
        <span class="bu-cdv"></span><b class="bu-cd"></b><em class="bu-sk">${ROLES[a.role].active}</em>
        <span class="bu-ft"><span class="bu-nm">${escH(a.name)}</span><span class="bu-hp"><i></i></span></span></span></button>`;
    }).join('');
  }
  let ready = 0;
  for (const a of allies) {
    const el = box.querySelector(`[data-cast="${a.id}"]`);
    if (!el) continue;
    const r = a.hp / a.hpMax;
    const cd = ROLES[a.role].cd * (a.cdK || 1);
    const rdy = a.alive && a.roleT <= 0;
    if (rdy && !run.auto) ready++;
    el.classList.toggle('dead', !a.alive);
    el.classList.toggle('ready', rdy && !run.auto);
    el.classList.toggle('low', a.alive && r < 0.3);
    el.disabled = !rdy || run.auto;
    const hp = el.querySelector('.bu-hp i');
    hp.style.width = `${Math.max(0, r) * 100}%`;
    hp.style.setProperty('--h', r < 0.3 ? '#ff5a5a' : r < 0.55 ? '#ff8a3a' : '#5bff9b');
    el.style.setProperty('--cd', a.alive ? Math.min(1, a.roleT / cd) : 1);
    el.querySelector('.bu-cd').textContent = !a.alive ? 'X' : rdy ? '' : Math.ceil(a.roleT);
    el.querySelector('.bu-sk').textContent = run.auto && rdy ? 'AUTO' : ROLES[a.role].active;
  }
  $('#bt-combo').hidden = ready < 2;
  renderDps(run, allies);
  // commander call-ins: round buttons, command points as pips
  const cp = b.cp, sup = $('#bt-sup');
  if (!sup.firstChild) sup.innerHTML = `<div class="cp"><small>KOMANDO</small><span class="cp-pips">${Array.from({ length: CP_MAX }, () => '<i></i>').join('')}</span></div>` +
    Object.entries(SUPPORT).map(([k, S]) => `<button class="sup" data-sup="${k}" style="--c:${S.col}"><span class="sup-h">${hi(k)}<b>${S.short}</b></span><span class="sup-cost">${'<i></i>'.repeat(S.cost)}</span></button>`).join('');
  sup.querySelectorAll('.cp-pips i').forEach((p, i) => { p.className = cp >= i + 1 ? 'on' : cp > i ? 'half' : ''; });
  sup.querySelectorAll('[data-sup]').forEach((x) => { x.disabled = b.over || cp < SUPPORT[x.dataset.sup].cost; x.classList.toggle('aim', run.aiming === x.dataset.sup); });
  const odPct = Math.round((b.od / OD_MAX) * 100), full = odReady(b);
  const odKey = `${odPct}|${full && !b.over}|${b.phase2 && full && !run.auto}`;
  const od = $('#bt-od');
  if (od.dataset.k !== odKey) {
    od.dataset.k = odKey;
    od.innerHTML = `<button class="od-ring ${full ? 'full' : ''}" data-od style="--p:${odPct}%" ${full && !b.over ? '' : 'disabled'}><span>OVERDRIVE<b>${full ? 'LEPAS!' : `${odPct}%`}</b></span></button>${b.phase2 && full && !run.auto ? '<em class="od-now">LEPAS SEKARANG</em>' : ''}`;
  }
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
  requestUlti(bt.b, !bt.auto);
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
    const body = openSheet(kind === 'mini' ? 'HADIAH SERGAPAN ELIT · KARTU LANGKA' : 'HADIAH POS INTEL · PILIH KARTU', `<p>Berlaku sampai misi ini selesai. Makin langka, makin OP.</p>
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
// ---------------------------------------------------------------- damage meter + MVP (v2.0)
function renderDps(run, allies) {
  const now = performance.now();
  if (now - (run.dpsT || 0) < 400) return;
  run.dpsT = now;
  const b = run.b, rows = allies.map((a) => ({ a, d: b.dealt[a.id] || 0 })).sort((x, y) => y.d - x.d);
  const top = Math.max(1, rows[0]?.d || 0), sec = Math.max(1, b.t);
  // v2.1: a small DMG chip; tap it to open the full meter
  $('#bt-dps').innerHTML = `<small class="dps-tg">DMG <b>${fmtBig(b.dealtAll)}</b></small>${rows.map(({ a, d }, i) => `<div class="dps ${a.alive ? '' : 'dead'}" style="--c:${ROLES[a.role].col}"><span>${i === 0 && d ? '★ ' : ''}${a.name}</span><b>${fmtBig(d)}</b><i style="width:${(d / top) * 100}%"></i></div>`).join('')}<small class="dps-s">${fmtBig(b.dealtAll / sec)}/DTK</small>`;
}
$('#bt-dps').addEventListener('click', (e) => { e.currentTarget.classList.toggle('open'); sfx.click(); });
function mvpHtml(run) {
  const rows = run.units.map((u) => ({ u, d: Math.round(run.dealt?.[u.id] || 0) })).sort((x, y) => y.d - x.d);
  const all = rows.reduce((a, r) => a + r.d, 0);
  if (!all) return '';
  const m = rows[0], s = sumU(m.u);
  return `<div class="mvp"><div class="mvp-top"><span class="mvp-face"><img alt="" src="${portrait(s.by)}"></span><div><small>MVP</small><b>${escH(s.name)}</b><em>${fmtBig(m.d)} DAMAGE · ${Math.round((m.d / all) * 100)}%</em></div></div>
    ${rows.slice(1).map((r) => `<div class="mvp-row"><span>${escH(sumU(r.u).name)}</span><i style="width:${(r.d / m.d) * 100}%"></i><b>${fmtBig(r.d)}</b></div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- WORLD BOSS (v2.0)
// One boss a week, one HP pool shared by every player (supabase/worldboss.sql). 3 tickets a day.
// Damage rewards are personal (this week's total); the TOP 10 get a bonus the week after.
const BOSS = { name: 'TITAN KALADRI', tickets: 3, k: 1.1 };
const BOSS_TIERS = [
  // a squad of ~4000 power deals ~200K per attack; 3 attacks a day = ~4.5M a week at most
  { dmg: 150000, gem: 10, coin: 300 },
  { dmg: 500000, gem: 15, coin: 600 },
  { dmg: 1200000, gem: 20, coin: 1000 },
  { dmg: 2500000, gem: 30, coin: 1500 },
  { dmg: 4000000, gem: 40, coin: 2500 },
];
const bossTopGem = (rank) => (rank === 1 ? 100 : rank <= 3 ? 60 : 30);
let bossCache = null, bossClaimed = false, bossErr = false;
function bossMe() {
  const w = weekId(), t = today();
  state.boss ??= {};
  const B = state.boss;
  if (B.week !== w) Object.assign(B, { week: w, dmg: 0, best: 0, got: {} });
  if (!B.day || t > B.day) Object.assign(B, { day: t, used: 0 }); // a clock moved back never refills
  return B;
}
const bossTickets = () => Math.max(0, BOSS.tickets - bossMe().used);
async function refreshBoss() {
  if (!onlineReady()) return;
  try { bossCache = await bossState(); bossErr = false; } catch { bossErr = true; if (screen === 'boss') renderBoss(); return; }
  if (screen === 'boss') renderBoss();
  else if (screen === 'hangar') renderHangar();
}
function renderBoss() {
  const B = bossMe(), C = bossCache, has = squadUnits().length > 0, tk = bossTickets();
  const left = C ? Math.max(0, C.max - C.dmg) : null;
  const box = $('#boss-screen');
  const off = !onlineReady() || bossErr;
  const pct = C ? (left / C.max) * 100 : 100;
  const mine = C?.mine || 0, share = C && C.dmg ? (mine / C.dmg) * 100 : 0;
  const top = C?.top || [], meIn = top.some((r) => r.user_id === myId());
  const nextT = BOSS_TIERS.findIndex((t) => B.dmg < t.dmg);
  const row = (r, k) => `<div class="wb-row ${r.user_id === myId() ? 'me' : ''}"><i>${k + 1}</i>${avaHtml(r.name, r.avatar, 'lb-ava')}<b>${escH(r.name)}</b><em>${fmtBig(r.dmg)}</em><span class="wb-rbar"><u style="width:${top[0]?.dmg ? Math.max(3, (r.dmg / top[0].dmg) * 100).toFixed(1) : 0}%"></u></span></div>`;
  const pod = (r, k) => r ? `<div class="wb-pod p${k + 1} ${r.user_id === myId() ? 'me' : ''}"><small>#${k + 1}</small>${avaHtml(r.name, r.avatar, 'wb-pava')}<b>${escH(r.name)}</b><em>${fmtBig(r.dmg)}</em><span>${IC.gem}${bossTopGem(k + 1)}</span></div>`
    : `<div class="wb-pod p${k + 1} empty"><small>#${k + 1}</small><b>KOSONG</b><span>${IC.gem}${bossTopGem(k + 1)}</span></div>`;
  const board = off ? '<p class="wb-empty">Papan global lagi offline.</p>' : !C ? '<p class="wb-empty">MEMUAT...</p>'
    : `${top.length ? `<div class="wb-podium">${pod(top[1], 1)}${pod(top[0], 0)}${pod(top[2], 2)}</div>` : ''}
      <div class="wb-list">${top.slice(3).map((r, k) => row(r, k + 3)).join('') || (top.length ? '' : '<div class="wb-empty"><b>PAPAN MASIH KOSONG</b>Belum ada yang nyerang minggu ini.<br>Serang duluan, ambil posisi #1!</div>')}</div>
      ${!meIn ? `<div class="wb-row me pin"><i>${mine && C.rank ? `#${C.rank}` : '-'}</i>${avaHtml(cachedProfile()?.name || 'KAMU', myAvatar(), 'lb-ava')}<b>KAMU</b><em>${mine ? fmtBig(mine) : 'BELUM TERCATAT'}</em></div>` : ''}`;
  const lastT = BOSS_TIERS[BOSS_TIERS.length - 1].dmg;
  box.innerHTML = `<section class="panel wb-hero"><canvas class="wb-art px"></canvas>
      <div class="wb-hd"><span class="ev-k"><i class="live">LIVE</i> WORLD BOSS · ${weekId()}</span><div data-t></div>
        <small>Semua komandan ngeroyok satu boss. HP dibagi rame-rame, reset tiap Senin 00:00 WIB.</small></div>
      <div class="wb-hp">
        <div class="wb-hpline"><b>${C ? `HP ${fmtBig(left)} <em>/ ${fmtBig(C.max)}</em>` : off ? 'HP GLOBAL LAGI OFFLINE' : 'MEMUAT HP GLOBAL...'}${C && left <= 0 ? ' <u>TUMBANG!</u>' : ''}</b>
          <small>${C ? `${C.players != null ? `${C.players} KOMANDAN · ` : ''}TOTAL ${fmtBig(C.dmg)}` : 'DAMAGE TETAP KEHITUNG DI HP INI'}</small></div>
        <div class="wb-hpbar"><i style="width:${pct.toFixed(1)}%"></i><span>${C ? `${pct.toFixed(1)}%` : ''}</span></div>
      </div>
      <div class="wb-stats">
        <div class="main"><small>DAMAGE KAMU MINGGU INI</small><b>${fmtBig(B.dmg)}</b></div>
        <div><small>DI SERVER</small><b>${C ? fmtBig(mine) : '-'}</b></div>
        <div><small>PERINGKAT</small><b>${C && mine && C.rank ? `#${C.rank}<em>/${C.players}</em>` : '-'}</b></div>
        <div><small>KONTRIBUSI</small><b>${C && mine ? `${share < 0.1 ? '<0.1' : share.toFixed(1)}%` : '-'}</b></div>
        <div><small>REKOR</small><b>${fmtBig(B.best)}</b></div>
      </div>
    </section>
    <section class="panel wb-me">
      <div class="wb-me-h"><b>TARGET DAMAGE</b><small>${nextT < 0 ? 'SEMUA TARGET TEMBUS ✓' : `KURANG ${fmtBig(BOSS_TIERS[nextT].dmg - B.dmg)} KE TARGET ${nextT + 1}`}</small></div>
      <div class="wb-track"><span class="wb-line"><i style="width:${Math.min(100, (B.dmg / lastT) * 100).toFixed(1)}%"></i></span>${BOSS_TIERS.map((t, i) => {
        const ok = B.dmg >= t.dmg, got = B.got[i];
        return `<button class="wb-tier ${ok ? 'ok' : ''} ${got ? 'got' : ''}" data-wb-tier="${i}" ${ok && !got ? '' : 'disabled'}><b>${fmtBig(t.dmg)}</b><small>${IC.gem}${t.gem} ${IC.coin}${t.coin}</small><em>${got ? '✓' : ok ? 'AMBIL!' : ''}</em></button>`;
      }).join('')}</div>
    </section>
    <section class="panel wb-top"><h4>TOP DAMAGE<button class="wb-ref" data-wb-ref title="Muat ulang">⟳</button></h4>
      <small class="wb-prize">Bonus minggu depan · #1 ${IC.gem}100 · #2-3 ${IC.gem}60 · #4-10 ${IC.gem}30</small>
      ${board}</section>
    <button class="h-go wb-go" data-wb-go ${has && tk ? '' : 'disabled'}>${!has ? 'RAKIT MESIN DULU' : tk ? 'SERANG!' : 'TIKET HABIS'}<small>${tk}/${BOSS.tickets} TIKET HARI INI · 75 DETIK</small></button>`;
  const ref = box.querySelector('[data-wb-ref]');
  if (ref) ref.onclick = () => { sfx.click(); ref.disabled = true; refreshBoss(); };
  const art = MISSIONS.filter((m) => m.kind === 'boss').pop();
  drawIllustration(box.querySelector('canvas'), art, { foes: ['boss'], squad: squadLooks() });
  px(box.querySelector('[data-t]'), BOSS.name, { scale: 4, color: '#ff4d6a', maxWidth: 420 });
  box.querySelector('[data-wb-go]').onclick = () => { sfx.click(); startBoss(); };
  box.querySelectorAll('[data-wb-tier]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.wbTier), t = BOSS_TIERS[i], M = bossMe();
    if (M.got[i] || M.dmg < t.dmg) return;
    M.got[i] = true; state.diamond += t.gem; state.coin += t.coin;
    save(); renderTop(); sfx.done(); toast(`+${t.gem} DIAMOND · +${t.coin} KOIN`);
    renderBoss();
  }));
  if (onlineReady() && cachedProfile() && !bossClaimed) {
    bossClaimed = true;
    bossClaim().then((rows) => {
      if (!rows?.length) return;
      const gem = rows.reduce((a, r) => a + bossTopGem(r.rank), 0);
      state.diamond += gem; save(); renderTop();
      toast(`BONUS TOP 10 WORLD BOSS · +${gem} DIAMOND`);
    }).catch(() => { bossClaimed = false; });
  }
}
async function startBoss() {
  const units = squadUnits();
  if (loading || !units.length || bt) return;
  if (!bossTickets()) return toast('TIKET HABIS · BESOK DAPAT 3 LAGI');
  const C = bossCache;
  if (C && C.dmg >= C.max) return toast(`${BOSS.name} UDAH TUMBANG MINGGU INI`);
  bossMe().used++;
  opTick('boss');
  save(); closeSheet();
  const biome = 'snow'; // world boss arena stays the arctic one
  const m = { i: -2, id: 'WB', ch: CHAPTERS.length, idx: 0, name: BOSS.name, type: 'SERBU', kind: 'boss', foes: ['boss', 'brute', 'tank'], enemy: 1, cost: 0, coin: 0, exp: 0, drop: 0, biome };
  m.enemy = Math.round(missionPower(m) * BOSS.k);
  loading = true;
  const ld = $('#loading'), dur = state.fast ? 700 : 1300;
  $('#ld-kicker').textContent = 'WORLD BOSS · RAID';
  $('#ld-name').textContent = BOSS.name;
  $('#ld-tip').textContent = 'TIPS: Boss ini ga bisa mati sendirian. Fokus damage, lepas OVERDRIVE pas penuh, pakai support komando.';
  ld.style.setProperty('--ld', `${dur / 1000}s`);
  ld.hidden = false;
  music.play(null);
  await sleep(dur);
  loading = false;
  const max = Object.fromEntries(units.map((u) => [u.id, combatStats(u, m.type).hpMax]));
  const run = {
    m, boss: true, units, route: [], step: 0, choosing: false, atGoal: false,
    max, hp: { ...max }, dead: new Set(), od: 0, lost: 0, loot: { coin: 0, drop: 0 }, cards: [],
    auto: state.auto, tactic: TACTICS[state.tactic] ? state.tactic : 'serbu', cp: 2, aiming: null, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null, view: null,
  };
  go('tempur');
  bt = run;
  $('#bt-kicker').textContent = 'WORLD BOSS · RAID';
  $('#bt-name').textContent = BOSS.name;
  ld.hidden = true;
  const pool = C ? { max: C.max, hp: Math.max(1, C.max - C.dmg) } : { max: 20000000, hp: 20000000 };
  const b = await fight(run, { foes: m.foes, enemy: m.enemy, raid: { ...pool, name: BOSS.name } });
  if (bt !== run) return;
  finishBoss(run, b);
}
function finishBoss(run, b) {
  if (run.done) return;
  run.done = true;
  if (b && !run.dealt) { run.dealt = {}; for (const a of b.allies) if (!a.summon) run.dealt[a.uid] = b.dealt[a.id] || 0; }
  const dmg = Math.round(b?.dealtAll || 0);
  const B = bossMe(), before = BOSS_TIERS.filter((t) => B.dmg >= t.dmg).length;
  B.dmg += dmg; B.best = Math.max(B.best, dmg);
  const after = BOSS_TIERS.filter((t) => B.dmg >= t.dmg).length;
  const units = run.units.map((u) => unitById(u.id)).filter(Boolean);
  const lines = units.map((u) => { const lv0 = u.lv; addExp(u, 80); return `<div><span>${u.name}</span><span>+80 EXP${u.lv > lv0 ? ` <span class="up">LV ${lv0}→${u.lv}!</span>` : ''}</span></div>`; });
  save(); renderTop();
  const body = openSheet('WORLD BOSS · HASIL', `<div class="result" data-res></div>
    <div class="loot"><div><span>DAMAGE SERANGAN INI</span><b>${fmtBig(dmg)}</b></div><div><span>TOTAL MINGGU INI</span><b>${fmtBig(B.dmg)}</b></div>
      ${after > before ? `<div class="drop" style="--c:#ffd34a"><span>TARGET DAMAGE BARU KEBUKA · AMBIL DI LAYAR WORLD BOSS</span><b>${after}/${BOSS_TIERS.length}</b></div>` : ''}${lines.join('')}</div>
    ${mvpHtml(run)}
    <p class="note" data-wb-net>${onlineReady() ? 'MENGIRIM KE PAPAN GLOBAL...' : 'Main offline: damage cuma kecatat di HP ini.'}</p>
    <div class="actions"><button class="btn" data-ok>LANJUT</button></div>`);
  px(body.querySelector('[data-res]'), fmtBig(dmg), { scale: 6, color: '#ff4d6a' });
  sfx.done();
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  sheetClose = () => { if (screen === 'tempur') go('boss'); };
  if (!onlineReady()) return;
  const net = body.querySelector('[data-wb-net]');
  (async () => {
    const p = await myProfile().catch(() => null);
    if (!p) { net.innerHTML = 'Bikin <b>nama komandan</b> dulu (menu PROFIL) biar damage masuk papan global.'; return; }
    bossCache = await bossHit(dmg, missionPower(run.m));
    net.textContent = 'TERCATAT DI PAPAN GLOBAL';
  })().catch((e) => { net.textContent = e?.status === 404 ? 'Papan global lagi offline. Damage kecatat di HP ini.' : errText(e); });
}

function quitSheet() {
  if (!bt || bt.done) return;
  sfx.click();
  if (bt.boss) {
    const run = bt;
    const ib = openSheet('MUNDUR DARI RAID?', `<p>Damage yang udah masuk <b>tetap dihitung</b> (${fmtBig(run.b?.dealtAll || 0)}). Tiket tetap kepakai.</p>
      <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>MUNDUR</button></div>`);
    ib.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
    ib.querySelector('[data-flee]').onclick = () => { const b = run.b; go('boss'); finishBoss(run, b); };
    return;
  }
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

function endBattleScreen() {
  if (!bt) return;
  const run = bt;
  bt = null;
  run.view?.destroy();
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

// b = the boss battle (null if the squad fell earlier).
// v2.7 stars: win, no machine destroyed, the boss babak cleared within STAR_FAST seconds.
// Every star is one spin of the reward wheel.
function finishRun(run, b) {
  const { m } = run;
  run.done = true;
  const units = run.units.map((u) => unitById(u.id)).filter(Boolean);
  const win = !!b?.win;
  const fast = win && b.t <= STAR_FAST;
  const stars = win ? 1 + (run.lost === 0 ? 1 : 0) + (fast ? 1 : 0) : 0;
  const first = win && !state.stars[m.id];
  const sums = units.map(sumU);
  tickDaily();
  let coin = 0, diamond = 0, daily = 0, drop = null, sold = 0, loot = 0;
  const coinPct = Math.min(CAP.coin, sums.reduce((a, s) => a + bonusPct(s, 'coin'), 0));
  const stash = (id) => { if (state.inv.length < INV_MAX) { state.inv.push({ uid: newUid(), id }); return 0; } const c = SCRAP[ITEM[id].tier]; state.coin += c; return c; };
  if (win) {
    run.loot.coin += lootCoin(run, 0.25);
    loot = Math.round(run.loot.coin);
    coin = Math.round(m.coin * (first ? 2 : 1) * (1 + coinPct / 100)) + loot;
    if (first) diamond += m.firstDiamond;
    if (state.daily.wins < DAILY_WIN_COUNT) { state.daily.wins++; daily = DAILY_WIN_DIAMOND; diamond += daily; }
    opTick('win');
    // the first clear of an elite/boss mission still pays a good part for sure
    if (first && m.kind !== 'normal') { drop = openChest(DROPS.good, 1, 0).ids[0]; sold = stash(drop); }
    state.stars[m.id] = Math.max(state.stars[m.id] || 0, stars);
  }
  state.coin += coin;
  state.diamond += diamond;
  const feed = feedOfCh(m.ch), feedN = feedDrop(m, win);
  state.feed[feed.key] = (state.feed[feed.key] || 0) + feedN;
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
  const conds = [['MENANG', win], ['GA ADA YANG HANCUR', win && run.lost === 0], [`BOSS ≤ ${mmss(STAR_FAST * 1000)}`, fast]];
  const body = openSheet(`MISI ${m.id} · ${win ? 'BERHASIL' : 'GAGAL'}`, `<div class="result" data-res></div>
    ${win ? `<div class="rs-stars">${conds.map(([t, ok]) => `<span class="${ok ? 'on' : ''}"><b>★</b>${t}</span>`).join('')}</div>` : `<p style="text-align:center">${b && b.allies.some((a) => a.alive && !a.summon) ? 'Waktu habis.' : 'Skuadmu dipukul mundur.'} Naikkan level, ganti part di GUDANG, atau buka peti di TOKO.</p>`}
    <div class="rs-wrap"><div class="rs-left">
    <div class="loot">
      ${win ? `<div><span>KOIN${first ? ' (PERTAMA x2)' : ''}${coinPct ? ` · PASIF +${coinPct}%` : ''}</span><b>${IC.coin}+${coin - loot}</b></div>` : ''}
      ${loot ? `<div><span>LOOT MISI · ${ACTS} BABAK</span><b>${IC.coin}+${loot}</b></div>` : ''}
      ${first ? `<div><span>DIAMOND MISI PERTAMA</span><b>${IC.gem}+${m.firstDiamond}</b></div>` : ''}
      ${daily ? `<div><span>BONUS HARIAN ${state.daily.wins}/${DAILY_WIN_COUNT}</span><b>${IC.gem}+${daily}</b></div>` : ''}
      ${d ? `<div class="drop" style="--c:${TC(d.tier)}"><span>PART: ${d.short} · ${TIER[d.tier].label}${sold ? ` (GUDANG PENUH, DIJUAL +${sold})` : ''}</span><b>${SLOT_TITLE[d.slot]}</b></div>` : ''}
      ${feedLine(feed, feedN)}
      ${lines.join('')}
    </div>
    ${mvpHtml(run)}</div>
    ${win ? `<div class="rs-wheel"><div class="rs-wbox"><canvas class="px" data-rw></canvas><i class="rs-ptr"></i></div><div class="rs-side"><small>RODA HADIAH · 1 BINTANG = 1 PUTARAN</small><b data-rw-left></b><div class="rs-got" data-rw-got></div><button class="btn" data-rw-spin>PUTAR!</button></div></div>` : ''}</div>
    <div class="actions"><button class="btn btn-ghost" data-back>KE MISI</button><button class="btn" data-again>ULANGI<small>${IC.bolt} ${m.cost}</small></button></div>`);
  px(body.querySelector('[data-res]'), win ? 'MENANG!' : 'GAGAL...', { scale: 6, color: win ? '#5bff9b' : '#ff6b6b' });
  if (win) { sfx.done(); fx.rarity(d ? Math.max(3, TIER[d.tier].rank) : 3, '#5bff9b', 'MENANG!', null); } else sfx.lose();
  // ---- reward wheel ----
  let spins = stars;
  const rows = PRIZE.map((p) => ({ ...p, w: p.key === 'good' && (run.elites || 0) >= 2 ? p.w * 2 : p.w }));
  const prize = (k) => {
    if (k === 'coin') { const c = Math.round(m.coin * 0.5); state.coin += c; return [`${IC.coin}+${c} KOIN`, '#6fdc7e']; }
    if (k === 'gem') { state.diamond += 10; return [`${IC.gem}+10 DIAMOND`, '#3fd8ff']; } // v2.8: was 3
    if (k === 'energy') { const e = Math.max(2, Math.round(m.cost / 2)); state.energy += e; return [`${IC.bolt}+${e} ENERGI`, '#ffd34a']; }
    const id = openChest(k === 'good' ? DROPS.good : DROPS.junk, 1, 0).ids[0], it = ITEM[id], s = stash(id);
    return [`${it.short} · ${TIER[it.tier].label}${s ? ` (DIJUAL +${s})` : ''}`, TC(it.tier)];
  };
  const got = (txt, col) => { body.querySelector('[data-rw-got]')?.insertAdjacentHTML('beforeend', `<span style="--c:${col}">${txt}</span>`); };
  const spinBtn = body.querySelector('[data-rw-spin]');
  const showLeft = () => { if (!spinBtn) return; body.querySelector('[data-rw-left]').textContent = spins ? `Sisa ${spins} putaran` : 'Roda beres!'; spinBtn.disabled = !spins; spinBtn.textContent = spins ? `PUTAR! (${spins})` : 'SELESAI'; };
  let wheel = null, busy = false;
  if (spinBtn) {
    wheel = createWheel(body.querySelector('[data-rw]'), { onTick: (i, sp) => { if (sp) beep(820 + (i % 3) * 90, 0.02, { vol: 0.015 }); } });
    wheel.resize(170);
    wheel.setItems(rows.map((r) => ({ id: r.key, short: r.short, tier: 'KELAS', w: r.w, fill: r.fill, ink: r.col })), 0);
    wheel.setHub('');
    showLeft();
    spinBtn.onclick = async () => {
      if (busy || !spins) return;
      busy = true; spins--; spinBtn.disabled = true; sfx.click();
      const i = rollWeighted(rows);
      await wheel.spinTo(i, state.fast ? 900 : 2200);
      const [t, c] = prize(rows[i].key);
      sfx.land?.(2); got(t, c); save(); renderTop();
      busy = false; showLeft();
    };
  }
  // leaving early still pays the unspun spins
  const claimRest = () => { while (spins > 0) { spins--; prize(rows[rollWeighted(rows)].key); } wheel?.skip(); save(); renderTop(); };
  body.querySelector('[data-back]').onclick = () => { sfx.click(); claimRest(); closeSheet(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); claimRest(); sheetClose = null; startBattle(m.i); };
  sheetClose = () => {
    claimRest();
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

// Shop banner texts: a short kicker and the one-line pitch for each chest.
const CHEST_TAG = {
  aks: ['PREMIUM · DIAMOND', 'Aksesoris ATAS, BELAKANG, SISI. Stat + 1 bonus, langsung keliatan di model mesin.'],
  pilot: ['PREMIUM · DIAMOND', 'Pilot dengan skill pasif sendiri. Pasang di kartu mesin buat buff tambahan.'],
  aksk: ['HEMAT · KOIN', 'Aksesoris murah pakai koin. Kebanyakan RONGSOK & BIASA, kadang hoki.'],
};
let shopSel = 'aks';
function renderShop() {
  const shop = $('#shop');
  tickDaily();
  const c = CHESTS[shopSel];
  const p = state.pity[c.key] || 0;
  const save10 = Math.round((1 - c.ten / (c.one * 10)) * 100);
  const left = REFILL.perDay - state.daily.refills;
  const full = state.inv.length / INV_MAX;
  shop.innerHTML = `<section class="sh-feat" style="--c:${CHEST_LOOK[c.key].glow}">
      <div class="sh-rays"></div>
      <header><small>${CHEST_TAG[c.key][0]}</small><span data-px="${c.title}" data-scale="3" data-col="${CHEST_LOOK[c.key].glow}"></span></header>
      <div class="sh-stage"><canvas class="chest-big-ico px" data-chest="${c.key}"></canvas><i class="sh-plinth"></i></div>
      <p>${CHEST_TAG[c.key][1]}</p>
      <div class="sh-odds"><ul class="sh-legend">${Object.entries(c.odds).reverse().map(([k, v]) => `<li style="--t:${TC(k)}"><b>${TIER[k].label}</b><em>${v}%</em></li>`).join('')}</ul><div class="sh-bar">${Object.entries(c.odds).map(([k, v]) => `<i style="flex:${v};background:${TC(k)}" title="${TIER[k].label} ${v}%"></i>`).join('')}</div>
        <button class="link" data-odds="${c.key}">LIHAT PELUANG</button></div>
      ${c.pity ? `<div class="sh-pity"><span>LEGENDA+ PASTI · TIAP 10x EPIK+</span><em>${c.pity - p}x lagi</em><i style="--p:${Math.round((p / c.pity) * 100)}%"></i></div>` : `<div class="sh-pity off"><span>TANPA JAMINAN · UNTUNG-UNTUNGAN</span></div>`}
      <div class="sh-buy"><button class="u-act" data-buy="${c.key}:1">BUKA x1<small>${priceTag(c, c.one)}</small></button><button class="u-act hot" data-buy="${c.key}:10">${save10 > 0 ? `<em>HEMAT ${save10}%</em>` : ''}BUKA x10<small>${priceTag(c, c.ten)}</small></button></div>
    </section>
    <aside class="sh-side">
      <small class="sh-lbl">PILIH PETI</small>
      ${Object.values(CHESTS).map((x) => `<button class="sh-tab ${x.key === shopSel ? 'on' : ''}" data-shop-sel="${x.key}" style="--c:${CHEST_LOOK[x.key].glow}">
        <canvas class="px" data-chest="${x.key}"></canvas><span><b>${x.title}</b><small>MULAI ${priceTag(x, x.one)}${x.pity ? ` · PITY ${x.pity - (state.pity[x.key] || 0)}x` : ''}</small></span></button>`).join('')}
      <div class="sh-util">
        <button class="sh-mini" id="shop-energy" style="--c:#ffd34a"><span class="bolt-ico"></span><span><b>ISI ENERGI +${REFILL.energy}</b><small>${IC.gem}${REFILL.diamond} · SISA ${left}/${REFILL.perDay}</small></span></button>
        <button class="sh-mini" data-gudang-go style="--c:${full >= 0.9 ? '#ff5a5a' : '#45e3ff'}"><span class="sh-inv-n">${state.inv.length}<small>/${INV_MAX}</small></span><span><b>GUDANG</b><i class="sh-fill" style="--p:${Math.round(full * 100)}%"></i></span></button>
      </div>
    </aside>`;
  for (const cv of shop.querySelectorAll('[data-chest]')) drawChest(cv, cv.dataset.chest, cv.classList.contains('chest-big-ico'));
  pxIn(shop);
  shop.querySelector('.bolt-ico').append(boltIcon());
  $('#shop-energy').onclick = () => { sfx.click(); energySheet(); };
  shop.querySelector('[data-gudang-go]').onclick = () => { sfx.click(); kTab = 'gudang'; go('koleksi'); };
  for (const t of shop.querySelectorAll('[data-shop-sel]')) t.onclick = () => { sfx.click(); shopSel = t.dataset.shopSel; renderShop(); };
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
  opTick('chest');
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
  const r = gameRect(stage);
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
// v2.8 REDEEM CODE: the code is checked on the server (supabase/redeem.sql), once per account
$('#m-redeem').addEventListener('click', () => {
  sfx.click();
  const have = TICKETS.filter((g) => state.tickets?.[g] > 0).map((g) => `TIKET ${g} x${state.tickets[g]}`).join(' · ');
  const body = openSheet('REDEEM CODE', `<p>Masukin kode hadiah dari Atmin.</p>
    <input class="name-in" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KODE">
    <p class="note" data-err></p>${have ? `<p class="note">PUNYA: ${have} · pakai di RAKIT</p>` : ''}
    <div class="actions"><button class="btn btn-big" data-ok>REDEEM</button></div>`);
  const input = body.querySelector('input'), err = body.querySelector('[data-err]'), ok = body.querySelector('[data-ok]');
  input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); });
  const go1 = async () => {
    const code = input.value.trim();
    if (!code) return;
    ok.disabled = true; err.textContent = 'NGECEK KODE...';
    try {
      const rw = await redeemCode(code);
      const got = [];
      for (const g of TICKETS) { const n = Math.max(0, Math.floor(rw?.tickets?.[g] || 0)); if (n) { state.tickets = { ...state.tickets, [g]: (state.tickets?.[g] || 0) + n }; got.push(`${n} TIKET ${g}`); } }
      const dm = Math.max(0, Math.floor(rw?.diamond || 0)), cn = Math.max(0, Math.floor(rw?.coin || 0));
      if (dm) { state.diamond += dm; got.push(`${dm} DIAMOND`); }
      if (cn) { state.coin += cn; got.push(`${cn} KOIN`); }
      save(); renderTop(); sfx.win?.(); closeSheet();
      toast(got.length ? `DAPET ${got.join(' + ')}!` : 'KODE DIPAKAI');
    } catch (e) {
      ok.disabled = false;
      err.textContent = e.message === 'offline' || e instanceof TypeError ? 'GAGAL KONEK, COBA LAGI' : String(e.message || 'KODE TIDAK VALID').toUpperCase();
    }
  };
  ok.addEventListener('click', go1);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go1(); });
  setTimeout(() => input.focus(), 60);
});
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

// v2.10 guided tutorial: an arrow + ring on the one thing to tap next, with a short instruction bubble.
// Steps are read from the live game state (first match wins), so it follows the player wherever they are
// until the first mission is won; then a closing dialog explains what the game is about.
const vis = (el) => { if (!el || el.disabled) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !el.closest('[hidden]'); };
const sheetOpen = () => !$('#sheet').hidden;
const GUIDE = [
  { k: '1/6 · RAKIT', when: () => sheetOpen() && !state.units.length, el: () => $('#sheet .lk-opt'), text: 'Pilih <b>RAKIT BIASA</b>. Mesin pertama <b>GRATIS</b>.' },
  { k: '1/6 · RAKIT', when: () => sheetOpen() && !state.units.length, el: () => $('#sheet [data-ok]'), text: 'Nama udah ada. Tap tombol ini buat mulai ngerakit!' },
  { k: '1/6 · KASIH NAMA', when: () => sheetOpen() && !state.units.length, el: () => $('#sheet .name-in'), text: 'Ketik nama mesinmu di sini, atau tap <b>ACAK NAMA</b>.' },
  { k: '2/6 · PUTAR RODA', when: () => screen === 'gacha' && !state.units.length && !sheetOpen(), el: () => $('#g-spin'), text: `Tap terus tombol ini. Tiap roda = <b>1 part</b>, ${WHEELS.length} roda = mesin jadi. Warna makin langka = makin sakti!` },
  { k: '1/6 · RAKIT', when: () => !state.units.length && !state.draft && !sheetOpen(), el: () => $('.dock .dock-main'), text: 'Tap <b>RAKIT</b> buat bikin mesin tempur pertamamu.' },
  { k: '1/6 · RAKIT', when: () => !state.units.length && state.draft && screen !== 'gacha' && !sheetOpen(), el: () => $('.dock .dock-main'), text: 'Rakitanmu belum selesai. Tap <b>RAKIT</b> buat lanjut muter roda.' },
  { k: '3/6 · OPERASI', when: () => state.units.length && !['misi', 'tempur', 'gacha'].includes(screen) && !sheetOpen(), el: () => $('.dock [data-go="misi"]'), text: 'Mesin jadi! Tap <b>OPERASI</b> buat kirim mesinmu ke misi.' },
  { k: '3/6 · PILIH MISI', when: () => screen === 'misi' && !sheetOpen(), el: () => $$('.mi-row').find((b) => !b.disabled), text: 'Pilih <b>misi pertama</b>. Menang misi = dapet koin, diamond dan part.' },
  { k: '3/6 · MULAI', when: () => sheetOpen(), el: () => $('#sheet [data-start]'), text: 'Tap <b>MULAI MISI</b>. Misi makan energi ⚡ yang ngisi sendiri tiap waktu.' },
  { k: 'HADIAH', when: () => sheetOpen() && screen === 'tempur', el: () => $('#sheet [data-rw-spin]'), text: 'MENANG! Tiap <b>bintang</b> = 1 putaran <b>RODA HADIAH</b>. Tap buat muter.' },
  { k: 'HADIAH', when: () => sheetOpen() && screen === 'tempur', el: () => $('#sheet [data-back]'), text: 'Hadiah udah masuk. Tap <b>KE MISI</b> buat lanjut.' },
  { k: '4/6 · CARA TEMPUR', when: () => sheetOpen() && screen === 'tempur', el: () => $('#sheet [data-ok]'), text: 'Baca bentar cara tempurnya, terus tap <b>SIAP</b>.' },
  { k: '4/6 · PILIH JALUR', when: () => screen === 'tempur', el: () => $('#bt-fork .fk-pk'), text: 'Tiap babak pilih <b>jalur</b>. Liat hadiah dan kekuatan musuhnya, terus tap salah satu.' },
  { k: '5/6 · ATUR POSISI', when: () => screen === 'tempur', el: () => $('#bp-go'), text: 'Geser mesin di petak biru kalau mau (tank di depan). Terus tap <b>MULAI TEMPUR</b>.' },
  { k: '6/6 · TEMPUR', when: () => screen === 'tempur' && bt?.b && !bt.b.over && (bt.b.t || 0) < 8, el: () => $('#bt-units > *'), text: 'Mesin nyerang sendiri. Tap <b>kartu mesin</b> pas skill SIAP biar lebih sakit, tekan <b>OVERDRIVE</b> pas penuh!' },
];
let guideStep = null;
function guideTick() {
  const g = $('#guide');
  const on = state.seen.intro && !state.seen.tut && $('#dialog').hidden && $('#login').hidden && $('#loading').hidden;
  let step = null, el = null;
  if (on) for (const s of GUIDE) { if (!s.when()) continue; const e = s.el(); if (vis(e)) { step = s; el = e; break; } }
  if (!step) { g.hidden = true; guideStep = null; return; }
  g.hidden = false;
  if (guideStep !== step) { guideStep = step; el.scrollIntoView?.({ block: 'nearest' }); g.querySelector('small').textContent = `TUTORIAL ${step.k}`; g.querySelector('p').innerHTML = step.text; g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); }
  const r = gameRect(el), W = gameW(), H = gameH(), pad = 5;
  const ring = g.querySelector('.gd-ring'), arrow = g.querySelector('.gd-arrow'), tip = g.querySelector('.gd-tip');
  Object.assign(ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
  const tw = tip.offsetWidth, th = tip.offsetHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let side = r.right < W * 0.18 ? 'right' : cy > H * 0.5 ? 'up' : 'down';
  if (side === 'up' && r.top - th - 34 < 4) side = r.left > W / 2 ? 'left' : 'right';
  let ax, ay, tx, ty;
  if (side === 'right') { ax = r.right + 8; ay = cy - 14; tx = ax + 34; ty = cy - th / 2; }
  else if (side === 'left') { ax = r.left - 36; ay = cy - 14; tx = ax - tw - 4; ty = cy - th / 2; }
  else if (side === 'up') { ax = cx - 14; ay = r.top - 36; tx = cx - tw / 2; ty = ay - th - 2; }
  else { ax = cx - 14; ay = r.bottom + 8; tx = cx - tw / 2; ty = ay + 32; }
  g.dataset.side = side;
  Object.assign(arrow.style, { left: `${ax}px`, top: `${ay}px` });
  Object.assign(tip.style, { left: `${Math.max(6, Math.min(W - tw - 6, tx))}px`, top: `${Math.max(6, Math.min(H - th - 6, ty))}px` });
}
setInterval(guideTick, 200);
// first mission won: say what the whole game is about, then the tutorial is over
function guideOutro() {
  if (state.seen.tut || !clearedCount() || !$('#dialog').hidden || sheetOpen() || !['hangar', 'misi'].includes(screen)) return;
  state.seen.tut = true; save();
  dialog([
    'MANTAP, Komandan! Misi pertama beres. Sekarang gw jelasin <b>tujuan</b> lu di sini.',
    '<b>TUJUAN UTAMA:</b> menangin semua misi <b>KAMPANYE</b> (tiap bab makin susah) dan jadi komandan paling kuat di <b>LEADERBOARD</b>.',
    'Caranya: <b>RAKIT</b> lebih banyak mesin (skuad maks 5), <b>naikin level</b> lewat misi, dan pasang <b>part/aksesoris</b> dari GUDANG & TOKO biar POWER naik.',
    'Kejar <b>GRADE</b> tinggi: SSS → EX → EX+ → GOD. Part makin langka (UNREAL, UNBOUND) = grade makin gede.',
    'Tiap hari: beresin <b>OPS HARIAN</b> (diamond), keroyok <b>WORLD BOSS</b> bareng pemain lain, dan pecahin rekor di <b>INFINITE</b>. Gas!',
  ]);
}
setInterval(guideOutro, 700);
function updateCoach() {
  // v2.10: the old "MULAI DI SINI" bubble is replaced by the guided tutorial (guideTick)
  $('#coach').hidden = true;
  document.body.classList.remove('coaching');
  $('.dock-main').classList.toggle('pulse', !state.seen.tut && !state.units.length && screen !== 'gacha');
  $('.dock [data-go="misi"]').classList.remove('hint');
}

function intro() {
  dialog([
    'Komandan! <b>Perang Dunia III</b> udah pecah dan bengkel kita masih kosong. Kita butuh mesin tempur, cepat!',
    '<b>Intinya game ini:</b> lu <b>RAKIT</b> mesin tempur dari part acak, terus kirim ke <b>MISI</b> buat perang. Menang = dapet koin, diamond dan part buat bikin mesin makin kuat.',
    `Mesin dirakit dengan muter <b>${WHEELS.length} roda</b>: jenis mesin, faksi, role, kaki, badan, senjata sampai pilot. Makin langka hasilnya, makin sakti mesinnya.`,
    'Tenang, gw <b>tunjukin pakai panah</b> apa yang harus lu tap. Ikutin aja sampe misi pertama menang!',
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
function dockCenter(el, smooth) {
  const d = $('#dock'), side = LAND();
  if (el) d.scrollTo(side ? { top: el.offsetTop + el.offsetHeight / 2 - d.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto' } : { left: el.offsetLeft + el.offsetWidth / 2 - d.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
}
// landscape UI is designed at 844x390 (phone on its side); bigger screens scale the whole UI up like a console game
function uiZoom() {
  const z = LAND() ? Math.max(0.6, Math.min(2.2, gameH() / 390, gameW() / 844)) : 1;
  document.documentElement.style.setProperty('--uiz', z.toFixed(3));
}
addEventListener('resize', uiZoom);
uiZoom();
// landscape only: try to lock the screen on the first tap (works in fullscreen / installed app; elsewhere the rotate overlay covers portrait)
addEventListener('pointerdown', () => window.screen.orientation?.lock?.('landscape').catch(() => {}), { once: true });
matchMedia('(orientation: landscape)').addEventListener('change', () => { requestAnimationFrame(() => dispatchEvent(new Event('resize'))); });
$('#rot-go').onclick = () => { localStorage.setItem('bmt.rot', '1'); applyForced(); dispatchEvent(new Event('resize')); };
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
