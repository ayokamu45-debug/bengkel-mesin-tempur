import {
  WHEELS, TIER, TIERS, ITEM, SLOT_TITLE, STAT_KEYS, STAT_LABEL, STAT_COLOR, rollWheel, chance, passiveOf,
  poolOf, wheelCount, headFor, CLASSES, WHEEL_INDEX, ACC_SLOTS, ACC_FX, ACC, accText,
  MISSION_TYPES, SLOT_UNLOCK, MAX_LV, expToNext, NAME_A, NAME_B, cleanName,
  RANKS, RANK_BONUS, lvCap, rankOfLv, spTotal, spUsed, ACC_MAX_LV, EVENTS, EVENT_KEYS, FRAG_NEED, eventPicks,
} from './data.js?v=11';
import {
  START, ENERGY_MAX, ENERGY_CAP, ENERGY_BUY, energyMaxOf, energyMsOf, REFILL, DAILY_WIN_COUNT, REROLL_COST, BUILD_COST, LUCKY, INV_MAX, CAP, SCRAP,
  CHESTS, DROPS, ACC_KEYS, openChest, PART_SLOTS, pilotPassive, pilotLook, skillOf, SKILL_SLOTS,
  GOAL, FOES, CHAPTERS, STAR_GOALS, KIND_INFO, MISSIONS, missionsOf,
  rollWeighted, STAR_FAST, ACTS, ROUTE, routePicks, actFight, PRIZE, roleOf, BOARD, ROLES, SYNERGY, synergyOf, CARDS, drawCards, skillCost,
  TRAIN, trainRate, trainCost, trainBays, FEED, feedOfCh, feedDrop,
  ARMS, FAM, waterCols, CARD_TIERS, CARD_ODDS, SWEEP_STARS, SWEEP_MAX, INF, infPower, infReward, weekId, INF_STEP, INF_GEM_EVERY, infMilestone, LB_REWARDS, lbPrize,
} from './rules.js?v=95';
import { OD_MAX } from './combat.js?v=95';
import { summarize, combatStats, rtsProfile, gradeK, DAILY_WIN_DIAMOND, INF_GEM, WHEEL_GEM, KOIN_WEEK } from './balance.js?v=4';
import { radio, closing } from './cerita.js?v=1';
import { MORE, lineOf } from './musuh.js?v=1';
import { setPixelText } from './pixfont.js';
import { drawChest } from './chest_art.js?v=5';
import { SPELLS, HIT, SIEGE, SPELL_CHEST, SPELL_SLOTS, SPELL_MAX, spellK, spellNeed, spellIcon, drawSpells } from './spells.js?v=3';
import { eventIntro } from './event_intro.js?v=3';
import './sub_art.js?v=2';
import './mecha_pix.js?v=2';
import { playShow } from './pamer.js?v=3';
import { auraOn, setAura } from './pad_aura.js?v=3';
import { gradeTag } from './grade.js?v=1';
import { STAR, EMAS_PRICE, EMAS_WEEK, rollStar, standIn, wheelItems } from './parts_pixel.js?v=2';
import { createWheel } from './wheel.js?v=92';
import { createBaseView as createHangar } from './baseview.js?v=134';
import { hemat, hematMode, setHematMode, onHemat } from './perf.js?v=2';
import { createFx } from './fx.js';
import { createMusic } from './music.js?v=2';
import { portrait } from './portrait.js?v=101';
import { layers } from './walk.js';
import { createRTS, canLead, LEADER_MIN_GRADE } from './rts.js?v=116';
import { createAdu } from './adu.js?v=4';
import { createRTSView } from './rtsview.js?v=131';
import { createPlay } from './op/play.js?v=6';
import { machineOf, boons, spellsOf, skillsOf } from './op/setup.js?v=6';
import { floorOf, floorRun, foeRank, foePower, startsOf, EXPO } from './op/plan.js?v=6';
import { RELIK, isRelik } from './relik.js?v=2';
import { TIERS as FOE_TIERS, TIER_COL as FOE_COL } from './op/rank.js?v=6';
import { drawIcon as opIcon } from './op/icons.js?v=4';
import { feedIcon } from './feedart.js';
import { icoRows, hasIco } from './item_ico.js?v=2';
import { drawScene } from './scene.js?v=4';
import { TITLES, titleHtml } from './title.js?v=1';
import { drawClanBase } from './clan_base.js?v=1';
import { RAIDS, LAND_PCT, JAGA_COIN, JAGA_MAX, guardOf, guardsFrom, cleanUnit, robotPicks, keepRaid, lostRaid } from './serbu.js?v=5';
import { playWar, tally, ROUND } from './perang.js?v=4';
import { CLANS, KEYS as CLAN_KEYS, LANDS, PRIZE as CLAN_PRIZE, NEED as CLAN_NEED, DAY_MAX, art as clanArt, warWeek, bonusOf, isJuara, clanMark, wreath, loadMap, landAt, leader, paintMap } from './clan.js?v=1';
import { badgeEl, borderNow } from './flair.js?v=2';
import { borderOf } from './border-list.js?v=1';
import { QUESTS, STEPS, LOGIN } from './quest.js?v=2';
import './gulir.js?v=1';
import { infFoes } from './infinite.js?v=1';
import { kiriman, warmKiriman, LETTERS } from './kiriman.js?v=1';
import { XP, lvOf, lvAt, lvTag } from './level.js?v=1';
import { KAPAL, KAPAL_MAX, ROMAWI, gajiLeader, lama, sisa } from './ship.js?v=1';
import { sendLv, topupBill, serbuState, serbuGuard, serbuStart, serbuEnd, pasukanState, perangState, clanState, clanJoin, clanAim, clanClaim, clanHit, clanChatFetch, clanSay, clanReport, chatUnread, withFaces, weekRank, bossState, bossHit, bossClaim, cloudSwap, onlineReady, myProfile, setName, NAME_RE, submitScore, leaderboard, myId, cachedProfile, setAvatar, claimRewards, account, googleReady, googleCheck, googleStart, signOut, takeRedirect, cloudGet, cloudPut, arenaRpc, arenaCall, keepFlair, cloudAt, videoWeeks, videoSend, redeemCode, forumList, forumThread, forumAsk, forumAnswer, forumReport, chatFetch, chatSend, chatReport, cleanText } from './online.js?v=11';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- state
// v7: class + role spins, class part pools, weapon families. Fresh start: older saves
// (bmt.game.v4 and before) are left untouched but not loaded.
// v8: accessories, route wheel, 3D battles. Fresh start again (v7 save kept, not loaded).
const KEY = 'bmt.game.v8';
const SLOTS = SLOT_UNLOCK.length;
// v1.3: any 5 machines of the garage (unlocked slots) fight as the squad; how many it holds comes with the class of the ship (js/ship.js)
const unitMax = () => KAPAL[state.ship.lv].garasi;
const benchUnits = () => state.units.filter((u) => !state.slots.includes(u.id));
const blank = () => ({
  units: [], slots: Array(SLOTS).fill(null), unlocked: 1, showcase: null, draft: null,
  coin: START.coin, diamond: START.diamond, energy: ENERGY_MAX, energyAt: Date.now(),
  inv: [], invSeq: 0, stars: {}, starClaim: {}, pity: { part: 0, pilot: 0 }, daily: { day: '', wins: 0, refills: 0 },
  seen: { intro: false, coach: false, misi: false, tut: false, war: false }, sound: true, music: true, fast: false, auto: false, autoUntil: 0, btSpeed: 1,
  inf: { best: 0, bestWave: 0, week: '', weekBest: 0, weekWave: 0, weekKills: 0, runs: 0 },
  expo: { best: 0 }, // EXPEDITION: deepest floor cleared, hero (machine id), from (chosen checkpoint), relik (CELESTIAL accessories found)
  avatar: null,
  train: { lv: 1, bays: [], at: Date.now(), carry: 0 }, feed: {},
  spells: { own: { bom: 1, repair: 1 }, n: {}, deck: ['bom', 'repair'] }, // v14: level and spare copies per spell, and the three taken into battle
  cat: {}, // paint cans from PETI WARNA { id: n }: one can repaints one machine
  quest: 0, login: { day: '', n: 0 }, // story quests claimed, days of the login round
  guardId: null, // the machine that stands guard for the clan
  jagaPaid: null, // { wk, n }: how many attacks it survived have been paid
  clan: null, // { wk, bonus: lands that pay their bonus this war week }
  ship: { lv: 1, at: Date.now(), carry: 0, up: 0 }, // KELAS KAPAL: class, last salary of the leader, when the running upgrade is done (0 = none)
  tickets: {}, // v2.8: redeem-code build tickets { GOD: n, 'EX+': n, S: n }
  topup: [], // TOP UP: numbers of the payments that are already in this save
});
let state = blank();
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && Array.isArray(saved.units)) state = { ...blank(), ...saved, seen: { ...blank().seen, ...saved.seen } };
  if (saved && Array.isArray(saved.units) && !saved.ship) state.ship.lv = 5; // from before the classes: that ship is class V
  state.ship.lv = Math.min(KAPAL_MAX, Math.max(1, Math.floor(state.ship.lv) || 1));
  // v2.10: players who already won a mission skip the new guided tutorial
  if (saved && saved.seen?.tut === undefined && Object.values(saved.stars || {}).some((n) => n > 0)) state.seen.tut = true;
} catch { /* fresh start */ }
// v0.9: ranks, stat points and accessory levels on existing machines
for (const u of state.units) { u.rank ??= rankOfLv(u.lv || 1); u.sp ??= {}; u.accLv ??= {}; }
// v8.8: a MECHA built before the HEAD wheel gets the head that matches its body
for (const u of state.units) {
  const body = ITEM[u.picks[WHEEL_INDEX.lambung]];
  if (ITEM[u.picks[WHEEL_INDEX.kelas]]?.key === 'MECHA' && body) u.picks[WHEEL_INDEX.kepala] ??= headFor(body);
}
// v13: parts only come from the wheel now. Spare parts left in the gudang turn into coins once (told after the title screen).
const oldParts = state.inv.filter((x) => { const it = ITEM[x.id]; return it && !it.acc && it.slot !== 'pilot'; });
const oldPartCoin = oldParts.reduce((a, x) => a + (SCRAP[ITEM[x.id].tier] || 0), 0);
if (oldParts.length) { state.inv = state.inv.filter((x) => !oldParts.includes(x)); state.coin += oldPartCoin; }
// Only one open copy of the game may write the save. A newer tab (or a save written by another
// tab) makes this one stale: it stops saving and asks to reload, so tabs never overwrite each other.
let stale = false;
const SAVED = 'bmt.savedAt', OWNER = 'bmt.owner';
const bootAt = Number(localStorage.getItem(SAVED)) || 0; // before anything on this page saves: an old device must not look newer than the account
let cloudT = 0, cloudSeen = 0, cloudOn = false, pushedAt = 0;         // cloudOn: signed in with Google and this save belongs to that account
// The server is free up to 5 GB a month, so the account's copy is sent every 20 minutes (leaving the page sends it at once),
// and every hour while nobody touches the screen.
const CLOUD_MS = 20 * 60000;
let touched = Date.now();
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = Date.now(); }, { capture: true, passive: true });
const away = () => Date.now() - touched > 5 * 60000;
const cloudTick = () => { if (away() && Date.now() - pushedAt < 3 * CLOUD_MS) cloudT = setTimeout(cloudTick, CLOUD_MS); else pushCloud(); };
const save = (soon = false) => {
  if (stale) return;
  localStorage.setItem(KEY, JSON.stringify(state));
  localStorage.setItem(SAVED, Date.now());
  if (!cloudOn) return;
  if (soon === true) { clearTimeout(cloudT); cloudT = setTimeout(pushCloud, 3000); } // prizes the server hands out only once
  else if (!cloudT) cloudT = setTimeout(cloudTick, CLOUD_MS);
};
// what the clock alone changes (training, energy) is worked out again anywhere: kept here, no reason to send it
const saveHere = () => { if (!stale) localStorage.setItem(KEY, JSON.stringify(state)); };
// the times of the account's saves that this device wrote or loaded: any other one comes from another device
const KNOWN = 'bmt.cloudKnown';
const known = () => { try { return JSON.parse(localStorage.getItem(KNOWN)) || []; } catch { return []; } };
const know = (at) => localStorage.setItem(KNOWN, JSON.stringify([...known().filter((x) => x !== at), at].slice(-8)));
async function pushCloud(last = false) {
  clearTimeout(cloudT); cloudT = 0;
  if (!cloudOn || stale) return true;
  const at = Number(localStorage.getItem(SAVED)) || Date.now(), data = { at, save: state };
  const send = async () => (cloudSeen ? cloudSwap(data, cloudSeen, last) : (await cloudPut(data, last), true));
  know(at); // before the answer: the page may be gone by then
  try {
    if (!(await send()) && (await cloudNewer() || !(await send()))) return stale;
    cloudSeen = at; pushedAt = Date.now();
    return true;
  } catch { return false; }
}
// the account was played on another device meanwhile: that progress wins, this page starts over from it
async function cloudNewer() {
  const at = await cloudAt();
  if (!at || known().includes(at)) { cloudSeen = at; return false; }
  stale = true; localStorage.setItem(SAVED, 0);
  toast('ADA PROGRES BARU DARI PERANGKAT LAIN · MEMUAT ULANG');
  setTimeout(() => location.reload(), 1500);
  return true;
}
let hidAt = 0;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - hidAt > 60000) askClock(); // the count stands still on a sleeping phone
  if (document.hidden) { hidAt = Date.now(); if (cloudT) pushCloud(true); } else if (cloudOn && !stale && Date.now() - hidAt > 5 * 60000) cloudNewer().catch(() => {}); // a short look at another app asks nothing
});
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

const GRADE_COLOR = { SOVEREIGN: '#ffc24a', EVENT: '#ff5cf0', GOD: '#f1ecff', 'EX+': '#8afff0', EX: '#2ff5d8', 'SSS+': '#ff4d6a', SSS: '#ff8a3a', SS: '#ffcf5a', S: '#ff8fd0', A: '#45c8ff', B: '#5bff9b', C: '#e6edf2', D: '#c9b38a', E: '#e0926a', F: '#ff8a8a' };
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
const musicFor = () => (!state.music || document.hidden || loading || arenaFight ? null : screen === 'tempur' ? 'war' : screen === 'arsip' ? null : 'lobby');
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
  clan: ['...........', '.#########.', '.#...#...#.', '.#...#...#.', '.#...#...#.', '.#########.', '.#...#...#.', '..#..#..#..', '...#.#.#...', '....###....', '.....#.....'],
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
const coinIcon = () => bitmap(ICONS.coin, { '#': '#8f6a12', o: '#ffd36b' });
const gemIcon = () => bitmap(ICONS.gem, { '#': '#2ab8d8', o: '#bff6ff' });
const boltIcon = () => bitmap(ICONS.bolt, { '#': '#ffd34a' });
// Inline currency icons for HTML strings: <i class="ic gem"></i> (backgrounds set at boot).
const IC = { coin: '<i class="ic coin"></i>', gem: '<i class="ic gem"></i>', bolt: '<i class="ic bolt"></i>' };
const FACE = ['....yyyy....', '..yyyyyyyy..', '.yyyyyyyyyy.', '.dddddddddd.', '.dccddddccd.', '.dccssssccd.', '.ssssssssss.', '.ssmmmmmmss.', '.ssmssssmss.', '..ssssssss..', '...ssssss...', '....oooo....'];

const px = (el, text, opts) => setPixelText(el, text, opts);
// The battlefield has no tiles any more, some texts still say so. data.js and rules.js are shared with the tournament server until 6 Jan 2027, so the words are changed here
const tp = (t) => t.replace('Cuma di petak air. Jangkauan +1 petak', 'Meriamnya nembak lebih jauh').replace(' Bisa melintas petak air.', '').replace('Jangkauan +1 petak', 'Jangkauan lebih jauh').replace('Kawan dalam 2 petak', 'Kawan di dekatnya');
CLASSES.HOVERCRAFT.desc = 'Piringan atau cincin gravitasi yang melayang. Paling gesit, susah kena.'; CLASSES.WARSHIP.desc = 'Kapal perang berlambung baja. Meriamnya menjangkau jauh.'; CLASSES.CARRIER.desc = 'Kapal induk. Hanggarnya terus meluncurkan drone tempur.';
// v2.10 forced landscape: a phone stuck in portrait (iPhone rotation lock; Safari has no orientation lock API)
// can turn the whole game 90deg. Then body is rotated, the orientation media queries are rewritten and
// pointer coordinates are mapped back into game space before any other listener sees them.
const ORI = { forced: false };
// v8.6 desktop fit: a portrait window on a mouse device (narrow side panel, tall browser window) can't be tilted,
// so the game is laid out on a virtual landscape screen and scaled down to fit, letterboxed. No rotation.
// Pointer events stay in screen space (ratio-based code keeps working); gameRect/gameW/gameH return game space.
const FIT = { on: false, s: 1, w: 0, h: 0, x: 0, y: 0 };
const realLand = () => matchMedia('(orientation: landscape)').matches;
const finePtr = () => matchMedia('(pointer: fine)').matches;
const LAND = () => ORI.forced || FIT.on || realLand();
const gameW = () => (ORI.forced ? innerHeight : FIT.on ? FIT.w : innerWidth), gameH = () => (ORI.forced ? innerWidth : FIT.on ? FIT.h : innerHeight);
function gameRect(el) {
  const r = el.getBoundingClientRect();
  if (FIT.on) {
    const left = (r.left - FIT.x) / FIT.s, top = (r.top - FIT.y) / FIT.s, width = r.width / FIT.s, height = r.height / FIT.s;
    return { left, top, width, height, right: left + width, bottom: top + height };
  }
  if (!ORI.forced) return r;
  const left = r.top, top = innerWidth - r.right;
  return { left, top, width: r.height, height: r.width, right: left + r.height, bottom: top + r.width };
}
window.gameRect = gameRect;
window.gameSize = () => ({ w: gameW(), h: gameH() });
const mediaOrig = new Map();
const flipMedia = (t) => t.split(',').map((q) => (/orientation:\s*portrait/.test(q) ? 'not all'
  : q.replace(/(min|max)-(width|height)/g, (m, a, b) => `${a}-${b === 'width' ? 'height' : 'width'}`).replace(/\(orientation:\s*landscape\)/g, '(min-width: 0px)'))).join(', ');
// fit mode: answer orientation and width/height features for the virtual screen, keep the rest (hover, pointer)
const fitMedia = (t) => t.split(',').map((q) => {
  let ok = true;
  const rest = q.replace(/\((orientation):\s*(portrait|landscape)\)|\((min|max)-(width|height):\s*([\d.]+)px\)/g, (m, o, ov, mm, wh, n) => {
    if (o) ok = ok && ov === 'landscape';
    else { const v = wh === 'width' ? FIT.w : FIT.h; ok = ok && (mm === 'min' ? v >= +n : v <= +n); }
    return '(min-width: 0px)';
  });
  return ok ? rest : 'not all';
}).join(', ');
function rewriteMedia(on, fit = false) {
  const walk = (rules) => {
    for (const r of rules) {
      if (r.media && r.cssRules) {
        if (!mediaOrig.has(r)) mediaOrig.set(r, r.media.mediaText);
        r.media.mediaText = !on ? mediaOrig.get(r) : fit ? fitMedia(mediaOrig.get(r)) : flipMedia(mediaOrig.get(r));
      }
      if (r.cssRules) walk(r.cssRules);
    }
  };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { /* cross-origin sheet */ } }
}
function applyFit() {
  const want = !realLand() && finePtr();
  const bs = document.body.style;
  if (want) {
    FIT.w = Math.max(844, Math.round(innerWidth)); FIT.h = Math.round(FIT.w * 9 / 16);
    FIT.s = Math.min(innerWidth / FIT.w, innerHeight / FIT.h);
    FIT.x = Math.round((innerWidth - FIT.w * FIT.s) / 2); FIT.y = Math.round((innerHeight - FIT.h * FIT.s) / 2);
    bs.width = `${FIT.w}px`; bs.height = `${FIT.h}px`;
    bs.transform = `translate(${FIT.x}px, ${FIT.y}px) scale(${FIT.s})`;
    document.documentElement.style.setProperty('--gh', `${FIT.h / 100}px`);
  } else if (FIT.on) bs.width = bs.height = bs.transform = '';
  if (want !== FIT.on) { FIT.on = want; document.body.classList.toggle('fit', want); document.documentElement.classList.toggle('forced-root', want); }
  if (want) rewriteMedia(true, true); // re-evaluated every resize: the virtual size can change
  else if (!ORI.forced) rewriteMedia(false);
}
function applyForced() {
  applyFit();
  const want = localStorage.getItem('bmt.rot') === '1' && !realLand() && !FIT.on;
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
  } else if (!FIT.on) bs.width = bs.height = '';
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

// ---------------------------------------------------------------- 2D Markas (Floating Warship) + fx
let hangar = null;
try { hangar = createHangar($('#scene'), state.ship.lv); } catch (e) { console.warn('2D base off:', e); }
const fx = createFx();
// backdrop of the MARKAS, remembered on this device: deep space or the sky of earth
const latar = () => { try { return localStorage.getItem('bmt.latar') === 'bumi' ? 'bumi' : 'angkasa'; } catch { return 'angkasa'; } };
function showLatar() {
  const n = latar() === 'bumi' ? 'LANGIT BUMI' : 'LUAR ANGKASA';
  hangar?.setSky(latar()); $('#m-latar').textContent = `LATAR MARKAS: ${n}`; $('#cl-latar').textContent = `LATAR: ${n}`;
}
for (const q of ['#m-latar', '#cl-latar']) $(q).addEventListener('click', () => { try { localStorage.setItem('bmt.latar', latar() === 'bumi' ? 'angkasa' : 'bumi'); } catch { /* private mode */ } sfx.click(); showLatar(); });
showLatar();

function baseLocks() {
  const cleared = clearedCount();
  const maxLv = state.units.reduce((m, u) => Math.max(m, u.lv || 1), 0);
  const done11 = (state.stars['1-1'] || 0) > 0;
  const done13 = (state.stars['1-3'] || 0) > 0;
  const done15 = (state.stars['1-5'] || 0) > 0;
  const done25 = (state.stars['2-5'] || 0) > 0;
  return {
    depot: {
      locked: !done11,
      reqShort: 'CLEAR MISI 1-1',
      reqText: 'Selesaikan Misi 1-1 (Patroli Gerbang Hangar) untuk membuka jalur suplai Gudang Amunisi & Toko Perang.',
      progress: `Misi 1-1: ${done11 ? 'SELESAI' : 'BELUM'}`,
      pct: done11 ? 100 : 0,
      go: 'misi',
      goLabel: 'GAS MISI 1-1',
    },
    sim: {
      locked: !done13,
      reqShort: 'CLEAR MISI 1-3',
      reqText: 'Kalahkan Konvoi Elite di Misi 1-3 (Sergap Konvoi Logistik) untuk mengaktifkan Arena Simulator (AFK EXP) & Gudang Part.',
      progress: `Misi selesai: ${Math.min(3, cleared)}/3 (Target: Misi 1-3)`,
      pct: Math.min(100, (cleared / 3) * 100),
      go: 'misi',
      goLabel: 'BUKA KAMPANYE',
    },
    bossbeacon: {
      locked: !done15,
      reqShort: 'BOSS BAB 1 (1-5)',
      reqText: 'Kalahkan Boss Bab 1 di Misi 1-5 (Putus Kabel Komando) untuk menyalakan Radar World Boss Live!',
      progress: `Boss Bab 1 (1-5): ${done15 ? 'KALAH' : 'BELUM'}`,
      pct: Math.min(100, (cleared / 5) * 100),
      go: 'misi',
      goLabel: 'TANTANG BOSS 1-5',
    },
    infinite: {
      locked: !infOpen(),
      reqShort: `CLEAR ${INF.unlock} MISI`,
      reqText: `Selesaikan ${INF.unlock} misi Kampanye untuk membuka portal Arena Gelombang Tanpa Akhir (Leaderboard Mingguan).`,
      progress: `Misi selesai: ${Math.min(INF.unlock, cleared)}/${INF.unlock}`,
      pct: Math.min(100, (cleared / INF.unlock) * 100),
      go: 'misi',
      goLabel: 'LANJUT KAMPANYE',
    },
    expo: {
      locked: !expoOpen(),
      floor: expoFrom(), // shown under the tower: where the next run starts
      reqText: `Menangin ${EXPO.unlock} misi Kampanye buat buka Menara Expedition.`,
      progress: `Misi menang: ${Math.min(EXPO.unlock, cleared)}/${EXPO.unlock}`,
      pct: Math.min(100, (cleared / EXPO.unlock) * 100),
      go: 'misi',
      goLabel: 'LANJUT KAMPANYE',
    },
    armory: {
      locked: !done25,
      reqShort: 'BOSS BAB 2 (2-5)',
      reqText: 'Kalahkan Boss Bab 2 (Misi 2-5: Gempur Pangkalan Pantai) untuk membuka Pos Pertahanan Markas (Upgrade Turret & Drone Scrap untuk mode RTS).',
      progress: `Boss Bab 2 (2-5): ${done25 ? 'KALAH' : 'BELUM'} · Misi: ${Math.min(10, cleared)}/10`,
      pct: Math.min(100, (cleared / 10) * 100),
      go: 'misi',
      goLabel: 'MENUJU BAB 2',
    },
  };
}

function syncMarkasSquad() {
  if (!hangar?.setSquad) return;
  const deck = state.slots.slice(0, 5).map((id) => {
    const u = unitById(id);
    if (!u) return null;
    const s = sumU(u);
    return { id: u.id, by: s.by, grade: s.grade, name: s.name, lv: u.lv, up: canRank(u), koin: gajiLeader(state.ship.lv, s.grade) };
  });
  hangar.setEvent(eventNow()); hangar.setShip(state.ship.lv);
  hangar.setSquad(deck, state.unlocked, {
    ops: opsClaimable(),
    boss: bossTickets() > 0,
    gacha: !!state.draft || state.units.length === 0,
    kapal: shipReady(),
  }, baseLocks(), KAPAL[state.ship.lv].garasi > 15 ? benchUnits().map((u) => { const s = sumU(u); return { id: u.id, by: s.by, grade: s.grade, key: `${u.picks.join()}|${s.by.cat?.id ?? ''}` }; }) : []);
}

hangar?.onAction?.((act) => {
  if (!act || screen !== 'hangar') return;
  sfx.click();
  if (act.type === 'locked') {
    const b = act.building, lk = act.lock;
    const body = openSheet(`🔒 ${b.label}`, `<p>${lk.reqText}</p>
      <div class="ops-bar" style="height:10px;margin:8px 0"><i style="width:${Math.round(lk.pct || 0)}%"></i></div>
      <p class="note"><b>PROGRES:</b> ${lk.progress}</p>
      <div class="actions"><button class="btn btn-ghost" data-no>TUTUP</button>${lk.go ? `<button class="btn" data-go-req>${lk.goLabel || 'GAS'}</button>` : ''}</div>`);
    body.querySelector('[data-no]')?.addEventListener('click', () => { sfx.click(); closeSheet(); });
    body.querySelector('[data-go-req]')?.addEventListener('click', () => { sfx.click(); closeSheet(); go(lk.go); });
    return;
  }
  if (act.type === 'comms') return shipSheet();
  if (act.type === 'armory') {
    const body = openSheet('POS PERTAHANAN MARKAS', `<p>Fasilitas ini sudah terbuka dan siap dihubungkan ke <b>Mode Perang RTS (Stick War)</b> berikutnya:</p>
      <ul class="pick-list">
        <li><b>Turret Pertahanan Bengkel</b> — Aktif otomatis saat Stance GARRISON.</li>
        <li><b>Upgrade Drone Scrap</b> — Kecepatan & kapasitas tambang rongsokan.</li>
        <li><b>Batas Populasi & Baju Baja Markas</b> — Perkuat HP markas di medan perang.</li>
      </ul>
      <div class="actions"><button class="btn" data-ok>SIAP KOMANDAN</button></div>`);
    body.querySelector('[data-ok]')?.addEventListener('click', () => { sfx.click(); closeSheet(); });
    return;
  }
  if (act.type === 'go') go(act.target);
  else if (act.type === 'card') go('card', act.id);
  else if (act.type === 'ops') opsSheet();
  else if (act.type === 'koleksi') {
    if (act.tab) kTab = act.tab;
    go('koleksi');
  }
});

function focusOf(el) {
  const r = gameRect(el);
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: Math.max(80, r.height), w: Math.max(80, r.width) };
}

// The pad shows the showcase unit (else the first squad unit, else the unfinished draft).
function padUnit() { return unitById(state.showcase) || squadUnits()[0] || null; }
// draft = still in RAKIT: only the parts rolled so far are drawn
function showUnitOnPad(s, draft = false) {
  hangar?.setCenter(s ? s.by : null, { draft, aura: s ? { ...(s.aura || {}), grade: s.grade } : null });
  hangar?.setBanner(s?.by.blok?.color);
}
function showHomeUnit() {
  const u = padUnit();
  const d = state.draft;
  showUnitOnPad(u ? sumU(u) : d?.picks.length ? summarize(d.picks.slice(0, d.ack), d.name) : null, !u);
  syncMarkasSquad();
}

// ---------------------------------------------------------------- navigation
let screen = 'hangar';
let cardId = null;
const VIEW_ZONE = { hangar: '[data-screen="hangar"] .spacer', card: '.card-gap', koleksi: '.k-gap' };
function aimCamera() {
  if (!hangar || screen === 'gacha' || screen === 'tempur') return;
  if (document.body.classList.contains('clean')) return hangar.setPhoto();
  const zone = VIEW_ZONE[screen] && $(VIEW_ZONE[screen]);
  hangar.setView(screen, zone && zone.offsetParent ? focusOf(zone) : null);
}
// screens drawn on a solid backdrop (no hangar behind them)
const SOLID = new Set(['infinite', 'expo', 'clan', 'diskusi', 'profil', 'boss', 'event']);
// v2.12: screens that dim the hangar to ~80% dark: draw it until the camera settles, then hold the frame
const DIM = new Set(['misi', 'toko', 'menu', 'arsip', 'koleksi']);
// OPERASI on the nav covers every combat mode: campaign, infinite and the world boss
const OPS = new Set(['misi', 'expo', 'infinite', 'boss', 'event']);
// top-left commander chip (opens PROFIL)
function renderProf() {
  const p = onlineReady() ? cachedProfile() : null;
  const name = p?.name || 'KOMANDAN';
  $('#t-prof').innerHTML = `${avaHtml(name, myAvatar(), 'pc-ava')}<span><b>${clanMark(p)}${escH(name.toUpperCase())}</b><small>${lvTag(myLv())} POWER ${squadPower()}</small></span>`;
}
// KEMBALI: sheet first, then one level up. Side screens (menu, profile, community) return to where they were opened.
const SIDE = new Set(['menu', 'profil', 'diskusi']);
const PARENT = { card: 'koleksi', arsip: 'menu' };
let sideFrom = 'hangar';
function goBack() {
  if (arenaFr) { if (!arenaFr.contentWindow?.arenaBack?.()) closeArena(); return true; }
  if (!$('#login').hidden) return false;
  if (!$('#sheet').hidden) { if (!sheetLocked) userCloseSheet(); return true; }
  if (screen === 'tempur') { quitSheet(); return true; }
  if (screen === 'hangar') return false;
  go(PARENT[screen] || (SIDE.has(screen) ? sideFrom : 'hangar'));
  return true;
}
$('#t-back').addEventListener('click', () => { sfx.click(); goBack(); });
// the phone's back button / gesture does the same; on MARKAS it leaves the game as usual (the installed app asks first)
const APP = matchMedia('(pointer: coarse)').matches && (navigator.standalone === true || ['fullscreen', 'standalone'].some((m) => matchMedia(`(display-mode: ${m})`).matches));
let bye = false, backKey = null;
function askLeave() {
  const b = openSheet('KELUAR DARI GAME?', '<p>Yakin mau keluar? Progres lu udah kesimpen.</p><div class="actions"><button class="btn btn-ghost" data-stay>LANJUT MAIN</button><button class="btn" data-leave>KELUAR</button></div>');
  b.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
  b.querySelector('[data-leave]').onclick = () => {
    save(); closeSheet();
    bye = true; backKey?.destroy(); backKey = null;
    if (!window.CloseWatcher) history.back();
    window.close(); // not every browser lets a page close itself: the next back press then does it
    setTimeout(() => toast('PENCET BACK SEKALI LAGI BUAT KELUAR'), 400);
  };
}
// CloseWatcher hears the back button without filling the history, so the app can still close itself
function armBack() {
  if (!APP || !window.CloseWatcher || backKey || bye || !$('#login').hidden) return;
  backKey = new CloseWatcher();
  backKey.onclose = () => { backKey = null; if (!goBack()) askLeave(); armBack(); };
}
if (APP && window.CloseWatcher) addEventListener('pointerdown', () => { bye = false; armBack(); });
else {
  addEventListener('pointerdown', () => history.pushState({ bmt: 1 }, ''), { once: true });
  addEventListener('popstate', () => {
    if (bye) { history.back(); return; }
    if (goBack()) history.pushState({ bmt: 1 }, '');
    else if (APP && $('#login').hidden) { history.pushState({ bmt: 1 }, ''); askLeave(); }
  });
}
function go(name, arg) {
  if (name === 'arena') return openArena(arg);
  if (name === 'gacha' && !state.draft) return requestBuild();
  if (bt && name !== 'tempur') endBattleScreen();
  closeSheet();
  if (SIDE.has(name) && !SIDE.has(screen) && screen !== 'tempur' && screen !== 'arsip') sideFrom = screen === 'card' ? 'koleksi' : screen;
  hangar?.pause(name === 'tempur' || SOLID.has(name));
  hangar?.still(DIM.has(name));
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
  if (name === 'expo') renderExpo();
  if (name === 'boss') { renderBoss(); if (Date.now() - bossAt > 60000 || !bossCache?.top.length) refreshBoss(); else if (bossCache.top.some((r) => r.avatar === undefined)) withFaces(bossCache.top).then(() => { if (screen === 'boss') renderBoss(); }); }
  if (name === 'event') renderEvent();
  if (name === 'hangar' && Date.now() - bossAt > 3 * 3600e3) refreshBoss();
  if (name === 'clan') renderClan(clanStale());
  if (name === 'diskusi') renderCommunity();
  if (name === 'profil') renderProfil();
  if (name === 'menu') renderMenu();
  if (name === 'arsip') showHomeUnit();
  updateCoach();
  requestAnimationFrame(aimCamera);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (!b || !b.dataset.go) return;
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
      removeUnits(ids);
      garPick = null; sfx.click(); closeSheet(); renderSquad();
      toast(`${ids.length} MESIN DIBUANG`);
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

// ---------------------------------------------------------------- camera drag / pinch / wheel / Markas tap
{
  // the map also shows through the empty parts of the Markas layout (beside the panels, between the top-bar chips)
  const onMap = (e) => e.target.closest('.orbit-zone') || e.target === $('#scene') || (screen === 'hangar' && e.target.matches('section[data-screen="hangar"], section[data-screen="hangar"] > .hud, #app, .topbar, .top-gap'));
  const pts = new Map();
  let pinch = 0;
  let tapStart = null;
  document.addEventListener('pointerdown', (e) => {
    if (!hangar || !onMap(e)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    else tapStart = null;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  document.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) {
      if (hangar && screen === 'hangar' && onMap(e)) {
        const r = $('#scene').getBoundingClientRect();
        hangar.hoverAt?.(e.clientX - r.left, e.clientY - r.top);
      }
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (tapStart && tapStart.id === e.pointerId) tapStart.moved += Math.hypot(dx, dy);
    if (pts.size === 1) hangar.orbit(dx, dy);
    p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) hangar.zoom(pinch / d);
      pinch = d;
    }
  });
  const end = (e) => {
    if (tapStart && tapStart.id === e.pointerId && tapStart.moved < 9 && screen === 'hangar') {
      const r = $('#scene').getBoundingClientRect();
      hangar?.tapAt?.(e.clientX - r.left, e.clientY - r.top);
    }
    if (tapStart && tapStart.id === e.pointerId) tapStart = null;
    pts.delete(e.pointerId);
    pinch = 0;
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  document.addEventListener('wheel', (e) => {
    if (!hangar || !onMap(e)) return;
    e.preventDefault();
    hangar.zoom(e.deltaY > 0 ? 1.08 : 0.93);
  }, { passive: false });
}

// ---------------------------------------------------------------- shared bits
// Top bar: energy (with refill timer), diamonds, coins. Ticks every second.
// The day comes from the clock of the web server, so moving the phone's date gives nothing. One tiny question to our own site, none to Supabase.
let clock = null, clockQ = null;
const askClock = () => (clockQ = fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout?.(4000) }).then((r) => { const at = Date.parse(r.headers.get('date')); if (at) clock = { at, p: performance.now() }; }).catch(() => {}));
const nowDate = () => new Date(clock ? clock.at + performance.now() - clock.p : Date.now());
askClock();
const today = () => { const d = nowDate(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
function tickDaily() {
  const t = today();
  if (t > state.daily.day) state.daily = { day: t, wins: 0, refills: 0 }; // a clock moved back never resets
}
const fmtBig = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(0)}K` : String(Math.round(n)));

// ---- OPS HARIAN (v2.0): five small tasks a day, diamonds each + a bonus for all five ----
const OPS_LIST = [
  { k: 'win', need: 3, label: 'MENANG 3 MISI', hint: 'Sapu bersih juga dihitung.', gem: 8, go: 'misi' },
  { k: 'energy', need: 30, label: 'PAKAI 30 ENERGI', hint: 'Misi, sapu bersih, infinite, world boss.', gem: 8, go: 'misi' },
  { k: 'inf', need: 1, label: 'MAIN 1 RUN INFINITE', hint: 'Kebuka setelah beberapa misi.', gem: 8, go: 'infinite' },
  { k: 'chest', need: 1, label: 'BUKA 1 PETI DI TOKO', hint: 'Peti koin juga boleh.', gem: 8, go: 'toko' },
  { k: 'boss', need: 1, label: 'SERANG WORLD BOSS', hint: 'Pakai 1 tiket.', gem: 8, go: 'boss' },
];
const OPS_BONUS = 20; // ops 5x8 + 20 = 60 diamonds a day (was 125)
function opsToday() {
  const t = today();
  if (!state.ops || t > state.ops.day) state.ops = { day: t, n: {}, got: {}, bonus: false }; // a clock moved back never resets
  return state.ops;
}
const opDone = (o) => (opsToday().n[o.k] || 0) >= o.need;
const opsClaimable = () => OPS_LIST.some((o) => opDone(o) && !opsToday().got[o.k]) || (OPS_LIST.every(opDone) && !opsToday().bonus);
function opTick(k, n = 1) { const O = opsToday(); O.n[k] = (O.n[k] || 0) + n; addXp(k, n); }
// ---- LEVEL PEMAIN (js/level.js). A save from before levels starts with what it already did.
const myXp = () => (state.xp ??= clearedCount() * 60 + state.expo.best * 20 + state.inf.bestWave * 10 + state.units.reduce((a, u) => a + u.lv * 10, 0));
const myLv = () => lvOf(myXp());
function addXp(k, n = 1) {
  const old = myLv(); state.xp += XP[k] * n;
  if (myLv() > old) { toast(`LEVEL PEMAIN NAIK: LV ${myLv()}`); renderProf(); sendLv(myLv()); }
}
function opsSheet(onClose = null) {
  const O = opsToday(), all = OPS_LIST.every(opDone);
  const body = openSheet('OPS HARIAN', `<ul class="ops">${OPS_LIST.map((o) => {
    const n = Math.min(o.need, O.n[o.k] || 0), done = n >= o.need, got = O.got[o.k];
    return `<li class="${done ? 'done' : ''} ${got ? 'got' : ''}"><div><b>${o.label}</b><small>${o.hint}</small><span class="ops-bar"><i style="width:${(n / o.need) * 100}%"></i></span></div>
      ${got ? '<button class="u-act ghost" disabled>DIAMBIL</button>' : done ? `<button class="u-act glow" data-op-claim="${o.k}">AMBIL<small>${IC.gem}${o.gem}</small></button>` : `<button class="u-act ghost" data-op-go="${o.go}">${n}/${o.need}<small>GAS</small></button>`}</li>`;
  }).join('')}
    <li class="ops-bonus ${all ? 'done' : ''}"><div><b>BONUS SEMUA BERES</b><small>Selesaikan kelima ops hari ini.</small></div>
      ${O.bonus ? '<button class="u-act ghost" disabled>DIAMBIL</button>' : `<button class="u-act ${all ? 'glow' : 'ghost'}" data-op-claim="bonus" ${all ? '' : 'disabled'}>BONUS<small>${IC.gem}${OPS_BONUS}</small></button>`}</li></ul>
    <p class="note">Reset tiap hari jam 00:00.</p>`, onClose || (() => { if (screen === 'hangar') renderHangar(); }));
  body.querySelectorAll('[data-op-claim]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.opClaim, o = OPS_LIST.find((x) => x.k === k);
    if (k === 'bonus') { if (O.bonus || !OPS_LIST.every(opDone)) return; O.bonus = true; state.diamond += OPS_BONUS; }
    else { if (!o || O.got[k] || !opDone(o)) return; O.got[k] = true; state.diamond += o.gem; }
    save(); renderTop(); sfx.done(); toast(`+${k === 'bonus' ? OPS_BONUS : o.gem} DIAMOND`);
    sheetClose = null; opsSheet(onClose);
  }));
  body.querySelectorAll('[data-op-go]').forEach((b) => b.addEventListener('click', () => { sfx.click(); sheetClose = null; closeSheet(); go(b.dataset.opGo); if (onClose) setTimeout(checkPrizes, 300); }));
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-ops]')) { sfx.click(); opsSheet(); } });

// ---- QUEST and LOGIN HARIAN (js/quest.js): everything is counted from the save, so nothing extra is kept or sent
const questNow = () => {
  const S = state.units.map(sumU), clear = (id) => (state.stars[id] > 0 ? 1 : 0);
  return { units: S.length, wins: clearedCount(), lv: Math.max(0, ...state.units.map((u) => u.lv)), rank: Math.max(0, ...state.units.map((u) => u.rank || 0)), acc: Math.max(0, ...S.map((s) => s.accs.length)), classes: new Set(S.map((s) => s.kelas)).size,
    grade: Math.max(0, ...S.map((s) => (s.grade === 'EVENT' ? G_ORD.indexOf('EX+') : G_ORD.indexOf(s.grade)))), floor: state.expo.best, relik: (state.expo.relik || []).length, wave: state.inf.bestWave, spells: Object.keys(state.spells.own).length, clan: cachedProfile()?.clan ? 1 : 0, power: squadPower(), cleared: clear };
};
const questStep = () => STEPS[state.quest] || null;
const questReady = () => { const s = questStep(); return !!s && s.now(questNow()) >= s.need; };
const loginReady = () => !!clock && today() > (state.login?.day || ''); // a clock moved back never gives a second one; without internet the day is not known
const prizeLine = (p) => [p.coin && `${p.coin} KOIN`, p.diamond && `${p.diamond} DIAMOND`, p.energy && `${p.energy} PETIR`, p.item && 'AKSESORIS BAGUS', p.paint && 'KALENG CAT', p.spin && `TIKET ${p.spin[0] === 'EX' ? 'SUPER LUCKY' : p.spin[0]}`].filter(Boolean).join(' + ');
// quiet: the window shows the prize itself. Returns what it was, in words
function givePrize(p, quiet = false) {
  let extra = '';
  state.coin += p.coin || 0; state.diamond += p.diamond || 0; if (p.energy) { tickEnergy(); state.energy += p.energy; }
  if (p.item) { const id = openChest(DROPS.good, 1, 0).ids[0]; if (state.inv.length < INV_MAX) { state.inv.push({ uid: newUid(), id }); extra = ITEM[id].name; } else { state.coin += SCRAP[ITEM[id].tier]; extra = `${SCRAP[ITEM[id].tier]} KOIN (GUDANG PENUH)`; } }
  if (p.paint) { const id = openChest(PAINT_CHEST, 1, 0).ids[0]; state.cat[id] = (state.cat[id] || 0) + 1; extra = `CAT ${ITEM[id].name}`; }
  if (p.spin) state.tickets = { ...state.tickets, [p.spin[0]]: (state.tickets?.[p.spin[0]] || 0) + p.spin[1] };
  const got = extra && !p.coin && !p.diamond ? extra.toUpperCase() : prizeLine(p);
  save(true); renderTop(); if (!quiet) { sfx.done(); toast(`DAPAT ${got}`); }
  return got;
}
const SAY_COL = { NARA: '#45e3ff', 'PAK DARMA': '#ffb35c', SINYAL: '#8dffb0', MENARA: '#c79bff', GERHANA: '#ff6b7f' };
const say = (s) => `<div class="qs-say" style="--c:${SAY_COL[s.who]}"><b>${s.who}</b><p>${s.text}</p></div>`;
function questSheet(tab = 'quest', onClose = null) {
  const s = questStep(), n = s && Math.min(s.need, s.now(questNow())), ok = s && n >= s.need, canDay = loginReady(), closed = onClose || (() => { if (screen === 'hangar') renderHangar(); });
  const ch = s ? QUESTS[s.ch] : null, old = STEPS.slice(0, state.quest);
  const quest = s ? `<div class="qs-ch"><span>BAB ${s.ch + 1} · ${ch.name}</span><small>${s.k + 1}/${ch.list.length}</small></div><div class="qs-dots">${ch.list.map((_, k) => `<i class="${k < s.k ? 'ok' : k === s.k ? 'on' : ''}"></i>`).join('')}</div>${say(s)}
      <div class="qs-task"><div><b>${s.task}</b><small>HADIAH: ${prizeLine(s.prize)}</small></div>${ok ? '<button class="btn" data-q-get>AMBIL</button>' : `<button class="btn btn-ghost" data-q-go="${s.go}">KERJAIN</button>`}<span class="ops-bar"><i style="width:${(n / s.need) * 100}%"></i></span></div>`
    : '<div class="qs-ch"><span>CERITA TAMAT</span></div><p class="note">Semua bab beres. Makasih udah nganterin mereka pulang, Komandan.</p>';
  const body = openSheet(tab === 'login' ? 'LOGIN HARIAN' : 'QUEST', `<nav class="qs-tabs"><button data-qt="quest" class="${tab === 'quest' ? 'on' : ''}">CERITA${ok ? ' <em>!</em>' : ''}</button><button data-qt="login" class="${tab === 'login' ? 'on' : ''}">LOGIN HARIAN${canDay ? ' <em>!</em>' : ''}</button><button data-qt="ops">OPS HARIAN${opsClaimable() ? ' <em>!</em>' : ''}</button></nav>
    ${tab === 'login' ? '<div class="lgn"></div>' : `${quest}${old.length ? `<details class="qs-old"><summary>BACA ULANG CERITA (${old.length})</summary>${old.map((o) => `<p><b>${o.who}</b> · ${o.text}</p>`).join('')}</details>` : ''}`}`, closed);
  for (const b of body.querySelectorAll('[data-qt]')) b.onclick = () => { sfx.click(); if (b.dataset.qt === 'ops') { sheetClose = null; opsSheet(onClose); } else { sheetClose = null; questSheet(b.dataset.qt, onClose); } };
  body.querySelector('[data-q-go]')?.addEventListener('click', () => { sfx.click(); sheetClose = null; closeSheet(); go(s.go); if (onClose) setTimeout(checkPrizes, 300); });
  body.querySelector('[data-q-get]')?.addEventListener('click', () => { if (questStep() !== s || !questReady()) return; state.quest++; givePrize(s.prize); sheetClose = null; questSheet('quest', onClose); });
  if (tab === 'login') loginBox(body.querySelector('.lgn'));
}
// LOGIN HARIAN: today's pod, the seven days of this week, and after opening the letter that came with it
const prizeIco = (p) => (p.spin ? `<em>${p.spin[0] === 'EX' ? 'SUPER LUCKY' : `TIKET ${p.spin[0]}`}</em>` : p.item ? '<b class="lgn-i">★</b>' : p.paint ? '<b class="lgn-i lgn-c"></b>' : p.coin ? IC.coin : p.energy ? IC.bolt : IC.gem);
function loginBox(box) {
  const off = !clock, can = off || loginReady(), n = state.login.n, day = (can ? n : Math.max(0, n - 1)) % LOGIN.length, wk = Math.floor(day / 7), p = LOGIN[day], lit = can ? day : day + 1;
  const letter = () => `<div class="lgn-say"><small>SURAT DARI ${LETTERS[day][0]}</small><p>"${LETTERS[day][1]}"</p></div>`;
  const chips = () => `<div class="lgn-days">${LOGIN.slice(wk * 7, wk * 7 + 7).map((q, i) => `<div class="${i < day % 7 ? 'got' : i === day % 7 ? 'now' : ''} ${q.spin ? 'big' : ''}"><small>${wk * 7 + i + 1}</small>${prizeIco(q)}<b>${q.spin ? `${IC.gem}${q.diamond}` : q.coin || q.diamond || q.energy || (q.paint ? 'CAT' : 'ITEM')}</b></div>`).join('')}</div>`;
  const foot = () => `<button class="btn lgn-go" data-ok>MANTAP</button><small class="lgn-next">BESOK: ${prizeLine(LOGIN[state.login.n % LOGIN.length])}<br>BOLOS NGGAK NGULANG</small>`;
  box.innerHTML = `<canvas class="px"></canvas><div class="lgn-hd"><b>KIRIMAN BENGKEL 01</b><small>JENDELA NYALA <u>${lit}</u>/28</small></div><div class="lgn-low">${can ? chips() : letter()}</div><div class="lgn-act">${off ? '<button class="btn lgn-go" data-lg7>COBA LAGI</button><small class="lgn-next">BUTUH INTERNET BUAT<br>BUKA KIRIMAN</small>' : can ? '<button class="btn lgn-go" data-lg7>BUKA KIRIMAN</button><small class="lgn-next">28 JENDELA NYALA =<br><u>TIKET SS</u></small>' : foot()}</div>${can ? '<button class="lgn-pod" data-lg7 aria-label="Buka kiriman"></button>' : ''}<div class="lgn-get" hidden></div>`;
  const pod = kiriman(box.querySelector('canvas'), { lit, gold: !!p.spin, open: !can, thud: () => beep(70, 0.22, { type: 'triangle', vol: 0.09, slide: -30 }), light: () => [660, 880, 1320].forEach((f, i) => beep(f, 0.12, { type: 'sine', at: i * 0.07, vol: 0.05 })) });
  const end = () => { box.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); }; };
  if (!can) return end();
  const go1 = async () => {
    if (off) { await askClock(); if (box.isConnected) { if (clock) loginBox(box); else toast('BELUM ADA INTERNET'); } return; }
    if (!loginReady()) return;
    state.login = { day: today(), n: n + 1 }; const got = givePrize(p, true); // saved before anything is shown
    box.querySelector('.lgn-pod').remove(); box.querySelector('.lgn-act').innerHTML = ''; box.classList.add('opening'); beep(150, 0.3, { vol: 0.03, slide: 60 });
    const lamp = pod.open(); await sleep(480); if (!box.isConnected) return;
    const el = box.querySelector('.lgn-get'); el.innerHTML = `<span>${prizeIco(p)}<b>${p.item || p.paint ? got : `+${prizeLine(p).replace(' + ', '<br>+')}`}</b></span>`; el.hidden = false; sfx.done();
    await lamp; if (!box.isConnected) return;
    box.querySelector('.lgn-hd u').textContent = lit + 1; box.querySelector('.lgn-low').innerHTML = letter(); box.querySelector('.lgn-act').innerHTML = foot(); end();
    if (lit + 1 === LOGIN.length) box.querySelector('.lgn-hd b').textContent = 'BENGKEL 01 HIDUP LAGI';
  };
  box.querySelectorAll('[data-lg7]').forEach((b) => { b.onclick = go1; });
}
$('#h-quest').addEventListener('click', () => { sfx.click(); questSheet(loginReady() ? 'login' : 'quest'); });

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
function eMax() { return energyMaxOf(chDone(), state.energyBuy || 0) + clanPct('energy'); }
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
  squadBadge();
}
// SKUAD dock button stays lit while a squad slot can be bought, or an open slot is empty
// while the garage still has a machine to put in it
function squadBadge() {
  const btn = $('#dock [data-go="koleksi"]');
  if (!btn) return;
  const req = SLOT_UNLOCK[state.unlocked];
  const cleared = MISSIONS.filter((m) => state.stars[m.id] > 0).length; // clearedCount() is defined further down
  const buy = !!req && cleared >= req.need && state.coin >= req.cost;
  const inSquad = new Set(state.slots.filter(Boolean));
  const fill = state.slots.slice(0, state.unlocked).some((id) => !id) && state.units.some((u) => !inSquad.has(u.id));
  let b = btn.querySelector('.dock-badge');
  if (!b) { b = document.createElement('b'); b.className = 'dock-badge'; btn.appendChild(b); }
  b.hidden = !buy && !fill;
  b.textContent = buy ? 'BUKA' : 'ISI';
  btn.title = buy ? `SLOT ${state.unlocked + 1} BISA DIBUKA (${req.cost} KOIN)` : fill ? 'ADA SLOT SKUAD KOSONG' : '';
}
setInterval(() => { const e0 = state.energy; renderTop(); if (state.energy !== e0) saveHere(); if (screen === 'hangar') pemulaTick(); }, 1000);
$('#t-energy').addEventListener('click', () => { sfx.click(); energySheet(); });
$('#h-topup').addEventListener('click', () => { sfx.click(); topupSheet(); });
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
  openSheet('DIAMOND', `<p>Dipakai buat <b>SUPER LUCKY</b>, <b>TIKET EMAS</b>, <b>TEMPA</b>, peti di TOKO, dan isi ulang energi. Cara dapat gratisnya:</p>
    <div class="loot">
      <div><span>MENANG MISI PERTAMA KALI</span><b>${IC.gem} 10-30</b></div>
      <div><span>KUMPULKAN BINTANG TIAP BAB (5/10/15)</span><b>${IC.gem} ${STAR_GOALS.map((g) => g.diamond).join('/')}</b></div>
      <div><span>${DAILY_WIN_COUNT} KEMENANGAN PERTAMA TIAP HARI</span><b>${IC.gem} ${DAILY_WIN_DIAMOND} · ${Math.max(0, DAILY_WIN_COUNT - state.daily.wins)} LAGI</b></div>
      <div><span>OPS HARIAN, ${OPS_LIST.length} TUGAS + BONUS</span><b>${IC.gem} ${OPS_LIST.reduce((n, o) => n + o.gem, OPS_BONUS)}</b></div>
      <div><span>LOGIN HARIAN DI QUEST</span><b>${IC.gem} SAMPAI ${Math.max(...LOGIN.map((q) => q.diamond || 0))}</b></div>
    </div><div class="actions"><button class="btn" data-topup>TOP UP DIAMOND</button></div>`).querySelector('[data-topup]').onclick = () => { sfx.click(); topupSheet(); };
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
// Bays hold unit ids (index = bay). EXP accrues per second, also offline, as long as the class of the ship allows.
const TR = state.train;
TR.lv = Math.min(TRAIN.maxLv, Math.max(1, TR.lv || 1));
TR.bays = Array.isArray(TR.bays) ? TR.bays : [];
// returns whole EXP given to each bay unit since the last tick
function trainTick(now = Date.now()) {
  const dt = Math.max(0, Math.min(now - (TR.at || now), KAPAL[state.ship.lv].jam * 3600e3)) / 1000;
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
  const g = trainTick(), k = shipTick();
  if (!g && !k) return;
  if (performance.now() - trainSavedAt > 5000) { trainSavedAt = performance.now(); saveHere(); }
  if (g && screen === 'koleksi' && kTab === 'latihan') trainLive(g);
}, 1000);
// ---------------------------------------------------------------- KELAS KAPAL (js/ship.js)
// The machine on the throne (slot 1) earns coins by itself, also while the game is closed; the ship itself is upgraded behind the command tower.
const SH = state.ship;
const leadPay = () => { const u = unitById(state.slots[0]); return u ? gajiLeader(SH.lv, sumU(u).grade) : 0; };
const shipNext = () => (SH.lv < KAPAL_MAX ? KAPAL[SH.lv + 1] : null);
const shipReady = () => { const N = shipNext(); return !!N && !SH.up && clearedCount() >= N.misi && state.coin >= N.harga; };
let shipFirst = true, shipBadge = false, shipNew = 0;
function shipTick(now = Date.now()) {
  const dt = Math.max(0, Math.min(now - (SH.at || now), KAPAL[SH.lv].jam * 3600e3)) / 1000, g = (leadPay() * dt) / 3600 + (SH.carry || 0), whole = Math.floor(g);
  SH.at = now; SH.carry = g - whole;
  if (whole) { state.coin += whole; renderTop(); if (shipFirst && whole >= 5) setTimeout(() => toast(`LEADER NGASILIN +${whole} KOIN`), trainOffline >= 5 ? 3600 : 800); }
  shipFirst = false;
  if (SH.up && now >= SH.up) { SH.up = 0; SH.lv = Math.min(KAPAL_MAX, SH.lv + 1); shipNew = SH.lv; save(true); syncMarkasSquad(); }
  if (shipNew && screen === 'hangar' && $('#sheet').hidden && $('#dialog').hidden && !$('#login:not([hidden])')) { const n = shipNew; shipNew = 0; shipDone(n); }
  if (screen === 'hangar' && shipBadge !== shipReady()) { shipBadge = !shipBadge; syncMarkasSquad(); }
  const c = $('#sheet [data-kp-left]'); if (c) { if (SH.up) { c.textContent = sisa(SH.up - now); $('#sheet .kp-bar i').style.width = `${shipPct(now)}%`; } else shipSheet(); }
  return whole;
}
const shipPct = (now = Date.now()) => Math.min(100, Math.max(0, 100 - ((SH.up - now) / (shipNext().menit * 600)))).toFixed(1);
const shipPic = (n) => `assets/base/kapal${n}k.png?v=1`;
function shipDone(n) {
  const N = KAPAL[n], O = KAPAL[n - 1]; sfx.done();
  openSheet(`KAPAL NAIK KE KELAS ${ROMAWI[n]}!`, `<div class="kp-up"><img alt="" src="${shipPic(n)}"><p><b>${N.baru}</b></p>
    <div class="kp-need" style="justify-content:center"><span class="ok">GARASI ${O.garasi} → ${N.garasi}</span><span class="ok">KOIN LEADER ${O.koin} → ${N.koin}/JAM</span>${N.jam > O.jam ? `<span class="ok">OFFLINE ${O.jam} → ${N.jam} JAM</span>` : ''}</div></div>
    <div class="actions"><button class="btn" data-ok>MANTAP</button></div>`).querySelector('[data-ok]').addEventListener('click', () => { sfx.click(); closeSheet(); });
}
function shipSheet(see = shipNext() ? SH.lv + 1 : SH.lv) {
  const A = KAPAL[SH.lv], N = shipNext(), B = KAPAL[see], up = see > SH.lv, lead = unitById(state.slots[0]), g = lead && sumU(lead).grade, won = clearedCount();
  const row = (name, a, b, unit, note) => `<div class="kp-row"><span>${name}</span><b>${up && b !== a ? `${a} → <i>${b}</i>` : a}${unit}</b><small>${note}</small></div>`;
  const body = openSheet(`KAPAL KRI-X${pad(SH.lv, 2)} · KELAS ${ROMAWI[SH.lv]}`, `<div class="kp">
      <div><div class="kp-pic"><img alt="" src="${shipPic(see)}"><b>KELAS ${ROMAWI[see]}${up ? '' : ' · SEKARANG'}</b><small>${B.baru || 'Kapal pertama lu, masih penuh tambalan'}</small></div>
      ${N ? `<div class="kp-tab"><button data-kp-see="${SH.lv}" class="${up ? '' : 'on'}">SEKARANG</button><button data-kp-see="${SH.lv + 1}" class="${up ? 'on' : ''}">KELAS ${ROMAWI[SH.lv + 1]}</button></div>` : ''}</div>
      <div>${row('GARASI', A.garasi, B.garasi, ' MESIN', `Sekarang isi ${state.units.length} mesin`)}
        ${row('KOIN DARI LEADER', gajiLeader(SH.lv, g), gajiLeader(see, g), '/JAM', lead ? `${escH(lead.name)} (${gradeTag(g)}) di takhta. Grade makin tinggi, koin makin banyak` : 'Takhta masih kosong. Isi slot 1 skuad biar ada koinnya')}
        ${row('JALAN PAS GAME DITUTUP', A.jam, B.jam, ' JAM', 'Batas koin leader dan latihan SIMULATOR')}
        ${!N ? '<p class="note">Kapal lu udah kelas paling tinggi.</p>' : SH.up ? `<div class="kp-bar"><i style="width:${shipPct()}%"></i></div><p class="note">Lagi dibangun ke KELAS ${ROMAWI[SH.lv + 1]} · sisa <b data-kp-left>${sisa(SH.up - Date.now())}</b>. Tetap jalan walau game ditutup.</p>`
          : `<div class="kp-need"><span class="${won >= N.misi ? 'ok' : ''}">MENANG ${N.misi} MISI (${Math.min(won, N.misi)}/${N.misi})</span><span class="${state.coin >= N.harga ? 'ok' : ''}">${N.harga} KOIN</span><span class="ok">${lama(N.menit)}</span></div>
            <button class="btn kp-go" data-kp-up ${shipReady() ? '' : 'disabled'}>NAIK KE KELAS ${ROMAWI[SH.lv + 1]}<small>${IC.coin}${N.harga}</small></button>`}</div>
    </div>
    <div class="kp-links"><button data-cgo="profil">PROFIL</button><button data-clb>LEADERBOARD</button><button data-cgo="diskusi">KOMUNITAS</button><button data-cgo="arsip">ARSIP EPISODE</button></div>`);
  body.querySelectorAll('[data-kp-see]').forEach((b) => b.addEventListener('click', () => { sfx.click(); shipSheet(Number(b.dataset.kpSee)); }));
  body.querySelector('[data-kp-up]')?.addEventListener('click', () => {
    if (!shipReady()) return;
    state.coin -= N.harga; SH.up = Date.now() + N.menit * 60e3; state.seen.kapal = true; save(true); sfx.coin(); renderTop(); syncMarkasSquad(); shipSheet();
  });
  body.querySelectorAll('[data-cgo]').forEach((el) => el.addEventListener('click', () => { sfx.click(); closeSheet(); go(el.dataset.cgo); }));
  body.querySelector('[data-clb]').addEventListener('click', () => { sfx.click(); closeSheet(); lbSheet(); });
}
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
    plate = `<div class="h-plate empty"><p class="sc-note">Bay 02 masih kosong. Putar <b>${RODA} roda</b> buat merakit mesin pertamamu.</p></div>`;
  }
  p.innerHTML = `${plate}${homeEvents()}${homeCta(u, d)}`;
  $('#h-topup').hidden = !state.units.length; pemulaPop();
  $('#h-quest i').hidden = !(questReady() || loginReady() || opsClaimable());
  if (u) {
    const s = sumU(u);
    px(p.querySelector('[data-t]'), s.name, { scale: 3, maxWidth: 160 });
    px(p.querySelector('[data-g]'), gradeTag(s.grade), { scale: 3, color: GRADE_COLOR[s.grade] });
  }
  showHomeUnit();
}
// live event cards: only the two bosses. The tournament has its island, OPS HARIAN the supply ship, INFINITE its portal.
function homeEvents() {
  const B = bossCache;
  const hp = B ? Math.max(0, 1 - B.dmg / B.max) : null;
  const E = eventNow(), ef = fragOf(E.key);
  return `<div class="h-events">
    <button class="ev ev-event" data-go="event" style="--c:${E.col}"><span class="ev-k"><i class="live">BARU</i>EVENT BOSS</span><b>${E.name}</b>
      <span class="ev-bar"><i style="width:${Math.min(100, (ef / FRAG_NEED) * 100)}%"></i></span>
      <small>FRAGMENT ${ef}/${FRAG_NEED}</small></button>
    <button class="ev ev-boss" data-go="boss"><span class="ev-k"><i class="live">LIVE</i>WORLD BOSS</span><b>${BOSS.name}</b>
      <span class="ev-bar"><i style="width:${hp == null ? 100 : (hp * 100).toFixed(1)}%"></i></span>
      <small>${B ? `HP ${fmtBig(Math.max(0, B.max - B.dmg))} / ${fmtBig(B.max)}` : 'SERANG BARENG SEMUA PEMAIN'} · ${bossTickets()}/${BOSS.tickets} TIKET</small></button>
  </div>`;
}
// bottom-right: RAKIT (secondary) + LANJUT OPERASI (primary)
function homeCta(u, d) {
  const rk = d ? `<button class="h-rk" data-go="gacha">LANJUT RAKIT<small>RODA ${d.ack}/${wheelsLeft()}</small></button>`
    : `<button class="h-rk" data-go="gacha">RAKIT<small>PITY ${wheelPity()}/${PITY_MAX}</small></button>`;
  if (!u) return `<div class="h-cta">${d ? rk : `<button class="h-go" data-go="gacha">RAKIT MECHA PERTAMA<small>${RODA} RODA · GRATIS</small></button>`}</div>`;
  const m = nextMission();
  const go = m ? `<button class="h-go" data-brief="${m.i}">LANJUT OPERASI<small>MISI ${m.id} · ${IC.bolt}${m.cost}</small></button>`
    : `<button class="h-go" data-go="infinite">OPERASI<small>SEMUA MISI BERES · INFINITE</small></button>`;
  return `<div class="h-cta">${rk}${go}</div>`;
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

// ---------------------------------------------------------------- clean screen
// the way back fades out so it stays off the picture; touching the screen brings it back
let eyeT = 0;
function showEye() {
  const b = $('#clean-bar'); b.classList.remove('gone'); clearTimeout(eyeT); eyeT = setTimeout(() => b.classList.add('gone'), 2600);
}
document.addEventListener('pointerdown', () => { if (document.body.classList.contains('clean')) showEye(); });
function setClean(on) {
  document.body.classList.toggle('clean', on);
  $('#clean-bar').hidden = !on;
  if (on) { toast('MODE FOTO · GESER DAN ZOOM BEBAS'); showEye(); }
  aimCamera();
}
$('#h-clean').addEventListener('click', () => { sfx.click(); setClean(true); });
$('#cl-exit').addEventListener('click', () => { sfx.click(); setClean(false); });



// ---------------------------------------------------------------- stats panel
// ---------------------------------------------------------------- sheet (popup)
let sheetClose = null;
let sheetLocked = false;
function openSheet(title, html, onClose = null) {
  $('#sheet-title').textContent = title;
  $('#sheet-body').innerHTML = html;
  $('#sheet').hidden = false;
  sheetClose = onClose;
  sheetLocked = false;
  if (hemat() && screen === 'hangar') hangar?.still(true); // MODE HP KENTANG: nothing moves behind an open window
  return $('#sheet-body');
}
function closeSheet() {
  if ($('#sheet').hidden) return;
  $('#sheet').hidden = true;
  if (hemat()) hangar?.still(DIM.has(screen));
  const f = sheetClose;
  sheetClose = null;
  f?.();
}
// a sheet opened on top of a battle result (leaderboard, chat, name) replaces it: once the battle is over, closing must still leave the battle screen
function userCloseSheet() {
  closeSheet();
  if ($('#sheet').hidden && screen === 'tempur' && bt?.done) go(bt.ev ? 'event' : bt.boss ? 'boss' : bt.inf ? 'infinite' : bt.expo ? 'expo' : 'misi');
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
  if (state.units.length >= unitMax()) return fullSheet();
  const free = state.slots.findIndex((id, i) => i < state.unlocked && !id);
  // v2.8: a normal build costs BUILD_COST coins (the very first machine stays free); SUPER LUCKY keeps its own price
  const nb = state.units.length ? BUILD_COST : 0, bc = (lucky) => (lucky ? 0 : nb);
  buildChoice((lucky, pay, ticket) => nameSheet({
    title: `${ticket ? `TIKET ${ticket} · ` : ''}${free >= 0 ? `RAKIT MESIN · SLOT ${free + 1}` : `RAKIT MESIN · GARASI ${state.units.length + 1}/${unitMax()}`}`,
    intro: 'Kasih nama mesin tempurmu (maks 30 karakter). Habis ini putar roda part satu per satu.',
    value: '',
    ok: ticket ? `PAKAI TIKET ${ticket} & RAKIT` : lucky || nb || pay === 'emas' ? `BAYAR ${costText(buildCost(lucky, pay, bc(lucky)))} & RAKIT` : 'MULAI RAKIT',
  }, (name) => { if (ticket ? useTicket(ticket) : payBuild(lucky, pay, bc(lucky))) startDraft(name, free, null, lucky, ticket, pay === 'emas'); }), { base: nb, luckyBase: 0 });
}
// What a build costs: `base` coins (0 new build, REROLL_COST reroll) plus the SUPER LUCKY price if chosen.
// TIKET EMAS: a build without BIASA parts that can be bought, a few times a week
const emasLeft = () => EMAS_WEEK - (state.emas?.week === weekId(nowDate()) ? state.emas.n : 0);
// SUPER LUCKY with coins: KOIN_WEEK a week, new builds and rerolls together; with diamonds as many as you like
const koinLeft = () => KOIN_WEEK - (state.koinLucky?.week === weekId(nowDate()) ? state.koinLucky.n : 0);
const buildCost = (lucky, pay, base) => (pay === 'emas' ? { coin: 0, diamond: EMAS_PRICE } : { coin: base + (lucky && pay === 'coin' ? LUCKY.coin : 0), diamond: lucky && pay === 'diamond' ? LUCKY.diamond : 0 });
const costText = (c) => [c.diamond && `${c.diamond} DIAMOND`, c.coin && `${c.coin} KOIN`].filter(Boolean).join(' + ') || 'GRATIS';
const canPay = (c) => state.coin >= c.coin && state.diamond >= c.diamond;
function payBuild(lucky, pay, base) {
  const c = buildCost(lucky, pay, base);
  if (!canPay(c)) { toast(state.diamond < c.diamond ? 'DIAMOND KURANG' : 'KOIN KURANG'); return false; }
  if (pay === 'emas') { if (emasLeft() < 1) { toast('JATAH TIKET EMAS MINGGU INI HABIS'); return false; } state.emas = { week: weekId(nowDate()), n: EMAS_WEEK - emasLeft() + 1 }; }
  if (lucky && pay === 'coin') { if (koinLeft() < 1) { toast('JATAH SUPER LUCKY KOIN MINGGU INI HABIS'); return false; } state.koinLucky = { week: weekId(nowDate()), n: KOIN_WEEK - koinLeft() + 1 }; }
  state.coin -= c.coin; state.diamond -= c.diamond;
  renderTop();
  return true;
}
// v2.2: pick normal (free) or SUPER LUCKY (paid, much better odds on every part wheel)
function buildChoice(onPick, { reroll = false, base = 0, luckyBase = base } = {}) {
  const P = TIERS.filter((t) => LUCKY.pct[t.key] != null && TIER[t.key].rank >= TIER.EPIK.rank);
  const odds = P.map((t) => `<li style="--c:${t.color}"><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span><s>${t.pct}%</s><b>${LUCKY.pct[t.key]}%</b></li>`).join('');
  const word = reroll ? 'REROLL' : 'RAKIT';
  const cD = buildCost(true, 'diamond', luckyBase), cC = buildCost(true, 'coin', luckyBase), cF = buildCost(false, null, base), cE = buildCost(false, 'emas', 0), left = emasLeft();
  const price = (c) => [c.diamond && `${IC.gem} ${c.diamond}`, c.coin && `${IC.coin} ${c.coin}`].filter(Boolean).join(' + ');
  const body = openSheet(reroll ? 'REROLL MESIN' : 'RAKIT MESIN BARU', `<div class="lk-pick">
      <button class="lk-opt" data-lk="free" ${canPay(cF) ? '' : 'disabled'}><small>${word} BIASA</small><b>${base ? price(cF) : 'GRATIS'}</b><span>Peluang normal di tiap roda part.</span></button>
      <div class="lk-opt lk-gold"><small>★ SUPER LUCKY ${word}</small><b>HOKI-HOKIAN</b><span>Semua roda part pakai peluang lucky. Tetap untung-untungan!</span>
        <ul class="lk-odds">${odds}</ul>
        <div class="lk-pay"><button class="u-act" data-lk="diamond" ${canPay(cD) ? '' : 'disabled'}>${price(cD)}</button><button class="u-act" data-lk="coin" ${canPay(cC) && koinLeft() > 0 ? '' : 'disabled'}>${price(cC)}<small>SISA ${koinLeft()}/${KOIN_WEEK} MINGGU INI</small></button></div></div>
      <button class="lk-opt lk-ticket" data-lk="emas" style="--c:${STAR.TIKET.col}" ${canPay(cE) && left > 0 ? '' : 'disabled'}><small>★ TIKET EMAS · SISA ${left}/${EMAS_WEEK} MINGGU INI</small><b>${price(cE)}</b><span>${STAR.TIKET.say}</span></button>
      ${TICKETS.filter((g) => state.tickets?.[g] > 0).map((g) => `<button class="lk-opt lk-ticket" data-ticket="${g}" style="--c:${GRADE_COLOR[g]}"><small>TIKET ${g === 'EX' ? 'SUPER LUCKY' : g} · PUNYA ${state.tickets[g]}</small><b>${UPWARD[g] ? `MINIMAL ${g}` : `PASTI ${g}`}</b><span>Roda tetap diputar, tapi hasil akhirnya dijamin grade ${g}${UPWARD[g] ? ' ke atas' : ''}. Gratis, pakai 1 tiket.</span></button>`).join('')}
    </div>`);
  body.querySelectorAll('[data-lk]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); const k = b.dataset.lk; onPick(k === 'diamond' || k === 'coin', k); }));
  body.querySelectorAll('[data-ticket]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); onPick(false, null, b.dataset.ticket); }));
}

// ---- v2.8 build tickets (from REDEEM CODE): the build's grade is guaranteed to land in the band
const TICKETS = ['GOD', 'EX+', 'EX', 'SSS', 'SS', 'S']; // EX (tournament prize) and below = that grade or better
const UPWARD = { EX: true, SSS: true, SS: true, S: true };
const TICKET_BAND = { GOD: [540, 640], 'EX+': [440, 540], EX: [360, Infinity], SSS: [250, Infinity], SS: [208, Infinity], S: [179, Infinity] }; // part-stat total, see GRADES in data.js
// tier weights while drawing a ticket build (the band check below has the final say)
const TICKET_W = { GOD: { UNBOUND: 30, UNREAL: 45, OMEGA: 15, MITOS: 20, LEGENDA: 5 }, 'EX+': { UNBOUND: 3, UNREAL: 30, OMEGA: 30, MITOS: 42, LEGENDA: 25 }, EX: { UNBOUND: 2, UNREAL: 14, OMEGA: 12, MITOS: 33, LEGENDA: 34, EPIK: 17 }, SSS: { UNBOUND: 0.8, UNREAL: 5, MITOS: 15, LEGENDA: 28, EPIK: 30, LANGKA: 21 }, SS: { UNBOUND: 0.6, UNREAL: 3, MITOS: 8, LEGENDA: 18, EPIK: 27, LANGKA: 27, BIASA: 16 }, S: { UNBOUND: 0.4, UNREAL: 1.7, MITOS: 5, LEGENDA: 13, EPIK: 23, LANGKA: 29, BIASA: 28 } };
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
    for (let j = stage + 1; j < wheelCount(cls); j++) { const s = wheelOf(j, cls).map(partSum); mn += Math.min(...s); mx += Math.max(...s); }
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

function startDraft(name, slot, reroll, lucky = false, ticket = null, emas = false) {
  const hoki = !state.units.length && !state.seen.hoki && !ticket; if (hoki) state.seen.hoki = true;
  state.draft = { hoki, picks: [], ack: 0, no: Math.max(0, ...state.units.map((u) => u.no)) + 1, name, slot, reroll, lucky, ticket, star: ticket ? null : emas ? 'TIKET' : rollStar(lucky) };
  save();
  go('gacha');
  const S = STAR[state.draft.star];
  if (S) { sfx.land(7); fx.rarity(7, S.col, `${S.label}!`, null, S.say.toUpperCase()); }
}

// Garage full (15 machines): never just refuse, offer a reroll of any machine.
function fullSheet() {
  const body = openSheet('GARASI PENUH', `<p>Garasi udah isi <b>${state.units.length}/${unitMax()}</b> mesin.${state.ship.lv < KAPAL_MAX ? ' Naikin KELAS KAPAL biar muat lebih banyak, atau reroll' : ' Reroll'} salah satu buat ngerakit ulang:</p>
    <div class="full-opts">
      ${state.units.filter((u) => !u.ev).map((u) => `<button class="btn ghost" data-full-reroll="${u.id}">REROLL ${u.name}<small>${REROLL_COST} KOIN · LV ${u.lv}${state.slots.includes(u.id) ? ' · DI SKUAD' : ''}</small></button>`).join('')}
    </div>`);
  body.querySelectorAll('[data-full-reroll]').forEach((b) => b.addEventListener('click', () => { closeSheet(); askReroll(unitById(b.dataset.fullReroll)); }));
}

function askReroll(u) {
  if (state.draft) return toast('SELESAIKAN RAKITAN YANG SEDANG JALAN DULU');
  buildChoice((lucky, pay, ticket) => nameSheet({
    title: ticket ? `TIKET ${ticket} · REROLL` : `${lucky ? 'SUPER LUCKY ' : ''}REROLL · ${costText(buildCost(lucky, pay, REROLL_COST))}`,
    intro: `<b style="color:#ff8a8a">${u.name}</b> (LV ${u.lv}) akan dibongkar dan dirakit ulang dari nol: part yang terpasang, pilot, level dan EXP hilang. Isi gudang aman. Mesin lama tetap dipakai sampai rakitan baru selesai.`,
    value: u.name,
    ok: ticket ? `PAKAI TIKET ${ticket} & REROLL` : `BAYAR ${costText(buildCost(lucky, pay, REROLL_COST))} & REROLL`,
  }, (name) => { if (ticket ? useTicket(ticket) : payBuild(lucky, pay, REROLL_COST)) startDraft(name, slotOf(u.id), u.id, lucky, ticket, pay === 'emas'); }), { reroll: true, base: REROLL_COST });
}

// ---------------------------------------------------------------- gacha
let currentWheel = -1;
let phase = 'ready'; // ready | spinning | landed | reveal
const wheel = createWheel($('#wheel'), { onTick: (i, moving) => { showStrip(i); if (moving) sfx.tick(); } });
const gScreen = $('[data-screen="gacha"]');

// Give the wheel whatever height the zone has left (zone is flex: 1).
function fitWheel() {
  wheel.resize(160);
  const z = $('#g-wheelzone');
  wheel.resize(Math.max(160, Math.min(380, z.clientWidth - 16, z.clientHeight - $('#g-strip').offsetHeight - 34)));
}

function showStrip(i) {
  const items = curItems;
  if (!items.length || !items[i]) return;
  const it = items[i];
  $('#g-cur').textContent = it.short;
  const chip = $('#g-tier');
  chip.textContent = TIER[it.tier].label;
  chip.style.setProperty('--tier-bg', chipCol(it));
  chip.style.setProperty('--tier-ink', '#0b1016');
}

function head(prefix, s, kicker) {
  $(`#${prefix}-kicker`).textContent = kicker;
  px($(`#${prefix}-grade`), s.grade, { scale: 5, color: GRADE_COLOR[s.grade] }); // before the name: the name takes the width that is left
  px($(`#${prefix}-name`), s.name, { scale: 3, maxWidth: LAND() ? $(`#${prefix}-name`).parentElement.clientWidth - 4 : $('#app').clientWidth - 120 });
  $(`#${prefix}-class`).textContent = s.cls;
  $(`#${prefix}-pwr`).textContent = `POWER ${s.power}`;
}
const draftKicker = (d) => `${d.ticket ? `★ TIKET ${d.ticket} · ` : ''}${STAR[d.star] ? `★ ${STAR[d.star].label} · ` : ''}${d.lucky ? '★ SUPER LUCKY · ' : ''}${d.reroll ? 'REROLL' : `RAKITAN #${pad(d.no, 3)}`} · ${d.slot >= 0 ? `SLOT ${d.slot + 1}` : 'GARASI'}`;

// above the spin button while a wheel waits: which part is next and what it does
function rollHead(stage) {
  const w = WHEELS[stage];
  $('#g-now').innerHTML = `<small>RODA ${stage + 1} DARI ${wheelsLeft()}</small><div data-t></div><p>${w.hint || ''}</p>`;
  px($('#g-now [data-t]'), w.title, { scale: 3, color: '#45e3ff', maxWidth: 380 });
  renderPicks(stage);
}
// progress bar: one block per wheel in its rarity colour; tap = the list of parts so far
const pickShown = (i, stage) => ITEM[state.draft.picks[i]] && (i < stage || phase === 'reveal' || i < state.draft.ack);
function renderPicks(stage) {
  const d = state.draft;
  if (!d) return;
  $('#g-picks').innerHTML = WHEELS.slice(0, wheelsLeft()).map((w, i) => {
    const on = pickShown(i, stage);
    return `<span class="${on ? 'on' : ''} ${i === stage ? 'now' : ''}" ${on ? `style="--c:${chipCol(ITEM[d.picks[i]])}"` : ''}><i></i><small>${w.title}</small></span>`;
  }).join('');
}
$('#g-picks').addEventListener('click', () => {
  const d = state.draft;
  if (!d) return;
  sfx.click();
  openSheet(`PART TERPASANG · ${escH(d.name)}`, `<div class="slot-grid">${WHEELS.slice(0, wheelsLeft()).map((w, i) => {
    const it = pickShown(i, d.ack) ? ITEM[d.picks[i]] : null;
    return `<div class="slot-t ${it ? '' : 'none'}" style="--c:${it ? chipCol(it) : '#2b3a48'}">${it && (hasIco(w.key) || w.key === 'pilot') ? itemIco(it) : ''}<div><small>${w.title}</small><b>${it ? it.short : 'BELUM DIPUTAR'}</b>${it && TIER[it.tier].pct ? `<span>${TIER[it.tier].label}</span>` : ''}</div></div>`;
  }).join('')}</div>`);
});

const draftPicks = (n) => state.draft.picks.slice(0, n);
// The class is the first spin; LEGS and BODY are drawn from that class's pool.
const draftClass = (d = state.draft) => ITEM[d?.picks[WHEEL_INDEX.kelas]]?.key || 'MECHA';
// Wheels in the running draft: only MECHA has the HEAD wheel at the end.
const wheelsLeft = () => wheelCount(draftClass());
const RODA = `${WHEELS.length - 1}-${WHEELS.length}`;
let curItems = [];
// SUPER LUCKY builds scale every part's chance by its tier's lucky/normal odds (class/role wheels untouched)
const luckyW = (it) => (LUCKY.pct[it.tier] ? { ...it, w: (it.w ?? TIER[it.tier].weight) * LUCKY.pct[it.tier] / TIER[it.tier].pct } : it);
// what wheel `stage` of this build holds: a big pool shows a part of it, always the same one for this build
// BONUS PEMAIN BARU: on the very first machine these three wheels only hold EPIK and up. The wheel, its list and the text beside it all say so.
const HOKI = ['blok', 'rangka', 'lambung'], hokiAt = (stage) => !!state.draft?.hoki && HOKI.includes(WHEELS[stage]?.key);
const wheelOf = (stage, cls) => { const d = state.draft, items = poolOf(WHEELS[stage], cls), show = wheelItems(d?.lucky ? items.map(luckyW) : items, `${d?.no}${d?.name}${stage}`, STAR[d?.star]?.pct); return hokiAt(stage) ? show.filter((it) => TIER[it.tier].rank >= TIER.EPIK.rank) : show; };
const itemsFor = (stage) => wheelOf(stage, draftClass());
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
  gScreen.classList.toggle('lucky', !!(d.lucky || d.star));
  if (d.ack >= wheelsLeft()) return finishUnit();
  renderSkip();
  if (d.picks.length > d.ack) enterReveal(false);
  else enterReady();
}

// Draws this stage's wheel at rest with `pick` under the pointer (first slice when nothing is picked yet).
function layWheel(stage, pick) {
  currentWheel = stage;
  curItems = itemsFor(stage);
  if (pick && !curItems.some((it) => it.id === pick)) curItems = [...curItems, ITEM[pick]];   // drawn before its tier was retired
  wheel.resize(160);
  wheel.setItems(curItems, Math.max(0, curItems.findIndex((it) => it.id === pick)));
  fitWheel();
  wheel.setHub(`${pad(stage + 1)}/${wheelsLeft()}`);
}

function enterReady() {
  const d = state.draft;
  const stage = d.ack;
  const w = WHEELS[stage];
  phase = 'ready'; renderPity();
  gScreen.classList.remove('revealing', 'spinning');
  gScreen.classList.toggle('lucky', !!(d.lucky || d.star));
  $('#g-reveal').hidden = true;
  const s = summarize(draftPicks(stage), d.name);
  head('g', s, draftKicker(d));
  rollHead(stage);
  $('#g-now').hidden = false;
  layWheel(stage);
  setSpinBtn('PUTAR RODA');
  showUnitOnPad(s, true);
  aimGacha();
}

function enterReveal(fresh, quick) {
  const d = state.draft;
  const stage = d.ack;
  const w = WHEELS[stage];
  const it = ITEM[d.picks[stage]];
  const t = { ...TIER[it.tier], color: chipCol(it) };
  phase = 'reveal';
  gScreen.classList.remove('spinning');
  gScreen.classList.add('revealing');
  const before = summarize(draftPicks(stage), d.name);
  const s = summarize(draftPicks(stage + 1), d.name);
  head('g', s, draftKicker(d));
  rollHead(stage);
  const delta = Object.fromEntries(STAT_KEYS.map((k) => [k, s.stats[k] - before.stats[k]]));
  $('#g-now').hidden = true;

  const card = $('#g-reveal');
  card.hidden = false;
  card.style.setProperty('--c', t.color);
  card.innerHTML = `<div class="rv-top"><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span><small>${w.title} · ${pct(chance(itemsFor(stage).find((x) => x.id === it.id) || it))}</small></div>
    <div class="rv-name"></div>
    ${revealExtra(it, s) || `<div class="rv-delta">${STAT_KEYS.filter((k) => delta[k]).map((k) => `<span style="--c:${STAT_COLOR[k]}" class="${delta[k] < 0 ? 'neg' : ''}">${delta[k] > 0 ? '+' : ''}${delta[k]} ${STAT_LABEL[k]}</span>`).join('') || '<span>STAT TIDAK BERUBAH</span>'}</div>`}`;
  px(card.querySelector('.rv-name'), it.short, { scale: 3, color: t.color, maxWidth: card.clientWidth - 30 });
  if (!fresh) layWheel(stage, it.id);   // reopened on a result: the wheel was never drawn in this visit
  if (fresh) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }

  hangar?.setCenter(s.by, { reveal: fresh ? w.key : null, draft: true, col: t.color, quick: quick || state.fast, done: () => { if (screen === 'gacha') sfx.install(); }, aura: { ...(s.aura || {}), grade: s.grade } });
  hangar?.setBanner(s.by.blok?.color);
  aimGacha();

  // No timer: the player admires the part as long as they like, then taps LANJUT.
  const last = stage + 1 >= wheelsLeft();
  setSpinBtn(last ? 'SELESAIKAN MESIN' : `LANJUT » ${WHEELS[stage + 1].title}`);
}

// Class / role reveals explain what was drawn; arms show their weapon family.
function revealExtra(it, s) {
  if (it.slot === 'kelas') return `<div class="rv-info"><span>${CLASSES[it.key].desc}</span></div>`;
  if (it.slot === 'role') { const R = ROLES[it.key]; return `<div class="rv-info" style="--c:${R.col}"><span><em>${R.active}</em> ${R.act}</span></div>`; }
  if (it.slot === 'rangka' && s.passive) return `<div class="rv-info"><span><em>${s.passive.name}</em> ${tp(s.passive.text)}</span></div>`;
  return '';
}

function advance() {
  const d = state.draft;
  if (!d || phase !== 'reveal') return;
  sfx.click();
  d.ack++;
  save();
  if (d.ack >= wheelsLeft()) return finishUnit();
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
  gScreen.classList.add('spinning');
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
  enterReveal(true, quick);
}
// AUTO 5x: spins and installs up to five wheels in a row (stops before the last part so the finish is seen). Tap again = stop.
let autoN = 0;
function renderAuto() {
  const b = $('#g-auto');
  b.innerHTML = autoN ? `STOP<small>SISA ${autoN}</small>` : 'AUTO<small>5x</small>';
  b.classList.toggle('on', !!autoN);
}
function renderPity() {
  const n = wheelPity(), d = state.draft;
  if (d && hokiAt(d.ack)) { $('#g-pity').innerHTML = `<small><b>BONUS PEMAIN BARU ${HOKI.indexOf(WHEELS[d.ack].key) + 1}/3</b></small><small>RODA INI PASTI EPIK+</small>`; return; }
  $('#g-pity').innerHTML = `<small>MITOS+ PASTI DALAM <b>${PITY_MAX - n}</b> SPIN</small><span class="bar"><i style="width:${(n / PITY_MAX) * 100}%"></i></span>`;
}
$('#g-auto').addEventListener('click', async () => {
  sfx.click();
  if (autoN) { autoN = 0; renderAuto(); return; }
  autoN = 5; renderAuto();
  while (autoN > 0) {
    const d = state.draft;
    if (!d || screen !== 'gacha') break;
    if (phase === 'reveal') { if (d.ack + 1 >= wheelsLeft()) break; advance(); }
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
  state.units.push(unit); addXp('rakit');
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
      `Class <b>${s.cls}</b> punya trait <b>${s.passive.name}</b>: ${tp(s.passive.text)}`,
    ], updateCoach), 900);
  }
}

// ---------------------------------------------------------------- card (unit detail)
// items sit around the machine like an RPG equipment screen; the panel has STATUS, PART and SKILL
let cTab = 'stat';
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ctab]');
  if (!b) return;
  sfx.click(); cTab = b.dataset.ctab; renderCard(cardId); $('#c-body').scrollTop = 0;
});
// the level is stuck until the machine ranks up
const canRank = (u) => u.lv >= lvCap(u.rank) && !!RANKS[u.rank + 1];
function rankUpBtn(u) {
  const next = RANKS[u.rank + 1], coin = Math.max(0, next.coin - state.coin), gem = Math.max(0, next.diamond - state.diamond), ok = !coin && !gem;
  return `<button class="cd-up ${ok ? 'ok' : ''}" data-rankup="${u.id}" ${ok ? '' : 'disabled'}><b>RANK UP</b><span>${ok ? `NAIK KE ${next.name}, LEVEL BISA SAMPAI ${next.cap}` : `KURANG ${coin ? `${coin} KOIN` : ''}${coin && gem ? ' + ' : ''}${gem ? `${gem} DIAMOND` : ''}`}</span><em>${IC.coin}${next.coin}${next.diamond ? ` ${IC.gem}${next.diamond}` : ''}</em></button>`;
}
function cardStat(u, s) {
  const cs = combatStats(u), rp = rtsProfile(u), R = RANKS[u.rank], next = RANKS[u.rank + 1], free = spTotal(u) - spUsed(u), top = Math.max(60, ...STAT_KEYS.map((k) => s.stats[k]));
  return `${canRank(u) ? rankUpBtn(u) : ''}<div class="cd-big"><div><small>HP</small><b>${cs.hpMax}</b></div><div><small>SERANGAN</small><b>${Math.round(cs.atk)}</b></div><div><small>BIAYA</small><b>${rp.cost}</b></div></div>
    <div class="cd-stats">${STAT_KEYS.map((k) => `<div style="--c:${STAT_COLOR[k]}"><span>${STAT_LABEL[k]}</span><i><u style="width:${Math.min(100, (s.stats[k] / top) * 100)}%"></u></i><b>${s.stats[k]}</b>
      ${free ? `<button data-sp="${u.id}:${k}:1">+1</button><button data-sp="${u.id}:${k}:5" ${free >= 5 ? '' : 'disabled'}>+5</button>` : ''}</div>`).join('')}</div>
    ${free || spUsed(u) ? `<div class="cd-line"><span>${free ? `<b>${free}</b> poin belum dibagi` : 'Semua poin sudah dibagi'}</span>${free ? `<button class="u-act" data-spauto="${u.id}">BAGI OTOMATIS</button>` : `<button class="u-act ghost" data-spreset="${u.id}">RESET ${IC.coin}${SP_RESET}</button>`}</div>` : ''}
    <div class="cd-line"><span>RANK <b>${R.name}</b><small>${!next ? 'Rank tertinggi' : canRank(u) ? `Siap naik ke ${next.name}` : `Naik ke ${next.name} di LV ${R.cap}`}</small></span></div>
    ${s.accs.length ? `<div class="cd-fx"><small>EFEK ITEM</small>${Object.keys(ACC_FX).filter((k) => s.fx[k]).map((k) => `<span>${ACC_FX[k].text(Math.round(s.fx[k] * 100))}</span>`).join('')}</div>` : ''}`;
}
function cardParts(u, s) {
  return `<div class="slot-grid">${WHEELS.map((w) => w.key).filter((k) => PART_SLOTS.includes(k) && s.by[k]).map((k) => {
      const it = s.by[k];
      return `<div class="slot-t" style="--c:${TC(it.tier)}">${itemIco(it)}<div><small>${SLOT_TITLE[k]}</small><b>${it.short}</b><span>${TIER[it.tier].label}</span></div></div>`;
    }).join('')}</div>
    <p class="cd-note">${u.ev ? 'Badan asli dari luar angkasa.' : 'Part nempel permanen dari hasil roda.'} ${u.ev ? 'Mesin event ga bisa di-reroll.' : 'Mau part lain? <b>REROLL</b>, atau ambil 1 part dari mesin lain lewat <b>TEMPA</b>.'}</p>
    <div class="cd-line"><span><i class="cd-paint" style="background:${s.paint}"></i>${s.by.cat.short}<small>Warna cat</small></span><button class="u-act ghost" data-recolor="${u.id}">CAT ULANG</button></div>
    <p class="cd-note">Bawaan rakitan: ${s.by.blok.short} · ${s.role} · ${s.by.misi?.short || '-'}</p>`;
}
// three item slots on each side of the machine, the pilot underneath; tap one to equip or swap
function cardSlots(u, s) {
  const tile = (sl) => {
    const it = s.by[sl.key], lv = u.accLv?.[sl.key] || 1, n = it ? 0 : state.inv.filter((x) => ITEM[x.id].slot === sl.key).length;
    return `<button class="eq ${it ? '' : 'none'}" data-swap="${sl.key}" style="--c:${it ? TC(it.tier) : '#4a6178'}">${itemIco(it || ACC[`${sl.key}-0`])}${n ? `<em>${n}</em>` : it && lv > 1 ? `<u>LV${lv}</u>` : ''}
      <small>${sl.title.replace('AKS. ', '')}</small><b>${it ? it.short : 'KOSONG'}</b></button>`;
  };
  $('#c-slots-l').innerHTML = ACC_SLOTS.slice(0, 3).map(tile).join('');
  $('#c-slots-r').innerHTML = ACC_SLOTS.slice(3).map(tile).join('');
  const pil = s.by.pilot;
  $('#c-foot').innerHTML = `<button class="eq-pil" data-swap="pilot" style="--c:${TC(pil.tier)}">${itemIco(pil)}<div><small>PILOT</small><b>${pil.short || pil.name}</b><span>${pilotPassive(pil).text}</span></div></button>
    <button class="btn" data-bestacc="${u.id}">PASANG ITEM TERBAIK</button>`;
}
function cardSkills(u, s) {
  const cs = combatStats(u), R = ROLES[cs.role];
  const li = (tag, name, text, col) => `<li style="--c:${col}"><small>${tag}</small><b>${name}</b><span>${text}</span></li>`;
  const op = skillsOf(machineOf(u, s)).map(([k, t, name, text], i) => `<div style="--c:${i > 4 ? '#ffd34a' : i ? '#45e3ff' : '#ff9a4a'}"><canvas data-op="${k}"></canvas><small>${t}</small><b>${name}</b><p>${text}</p></div>`).join('');
  return `<p class="cd-note"><b>DI EXPEDITION</b> · kepakai pas lu nyetir mesin ini.</p><div class="cd-op">${op}</div><p class="cd-note"><b>DI KAMPANYE, INFINITE, BOSS & TURNAMEN</b></p><ul class="cd-skills">${li(`${cs.role} · AKTIF`, R.active, `${R.act} Jeda ${R.cd} dtk.`, R.col)}${li(`${cs.role} · PASIF`, R.passive, tp(R.pas), R.col)}
    ${li(s.kelas, s.passive.name, tp(s.passive.text), (CLASSES[s.kelas] || CLASSES.MECHA).col)}
    ${cs.shield ? li('PERISAI', 'TANGKIS DEPAN', `Tahan 70% damage dari depan, kapasitas ${Math.round(cs.hpMax * cs.shield.k)}.`, '#45e3ff') : ''}
    ${[cs.basic, ...cs.skills].map((k) => li(k.basic ? 'SERANGAN DASAR' : `SKILL · ${skillCost(k)} ENERGI`, k.name, k.desc, TC(k.tier))).join('')}</ul>`;
}
function renderCard(id) {
  const unit = unitById(id) || padUnit();
  if (!unit) return go('hangar');
  cardId = unit.id;
  const s = sumU(unit);
  head('c', s, `${slotOf(unit.id) >= 0 ? `SLOT ${slotOf(unit.id) + 1}` : 'GARASI'} · RAKITAN #${pad(unit.no, 3)}`);
  showUnitOnPad(s);
  px($('#c-pwr2'), String(s.power), { scale: 4, color: '#ffd36b' });
  $('#c-lv').innerHTML = `<b>LV ${unit.lv}</b><small>${expText(unit)}</small>${expBar(unit)}`;
  cardSlots(unit, s);
  const free = spTotal(unit) - spUsed(unit);
  $('#c-tabs').innerHTML = [['stat', 'STATUS', canRank(unit) ? '!' : free], ['part', 'PART', 0], ['skill', 'SKILL', 0]]
    .map(([k, l, n]) => `<button data-ctab="${k}" class="${cTab === k ? 'on' : ''}">${l}${n ? `<em>${n}</em>` : ''}</button>`).join('');
  $('#c-body').innerHTML = { stat: cardStat, part: cardParts, skill: cardSkills }[cTab](unit, s);
  $$('#c-body [data-op]').forEach((c) => opIcon(c, c.dataset.op));
  const isShow = padUnit()?.id === unit.id;
  const busy = state.draft?.reroll === unit.id;
  $('#c-actions').innerHTML = unit.ev ? `<button class="btn ${isShow ? 'on' : 'btn-ghost'}" data-show="${unit.id}">${isShow ? '★ DIPAJANG' : 'PAJANG'}</button><span class="cd-ev">LIMITED EVENT<small>Cuma dari fragment, ga bisa di-reroll</small></span>
    <button class="btn btn-ghost btn-danger" data-remove="${unit.id}">BUANG</button>`
    : `<button class="btn ${isShow ? 'on' : 'btn-ghost'}" data-show="${unit.id}">${isShow ? '★ DIPAJANG' : 'PAJANG'}</button>
    <button class="btn" data-tempa="${unit.id}" ${busy ? 'disabled' : ''}>TEMPA</button>
    <button class="btn" data-reroll="${unit.id}" ${busy ? 'disabled' : ''}>${busy ? 'SEDANG REROLL' : 'REROLL'}<small>${IC.coin}${REROLL_COST}</small></button>
    <button class="btn btn-ghost btn-danger" data-remove="${unit.id}" ${busy ? 'disabled' : ''}>BUANG</button>`;
}
// v2.8 CAT ULANG: spin the SKEMA CAT wheel again for a finished machine. The paint counts toward
// the grade, so it can go up or down; rarer paints also get a richer finish (mecha3d_rem.js LUX).
const RECOLOR = { coin: 300, diamond: 30 };
function recolorSheet(u) {
  if (!u) return;
  if (state.draft?.reroll === u.id) return toast('MESIN INI LAGI DI-REROLL');
  const wi = WHEEL_INDEX.cat, cur = ITEM[u.picks[wi]], s = sumU(u);
  const own = Object.keys(state.cat).filter((id) => state.cat[id] > 0 && ITEM[id]).map((id) => ITEM[id]).sort((a, b) => TIER[b.tier].rank - TIER[a.tier].rank);
  const body = openSheet(`CAT ULANG · ${u.name}`, `<div class="item-head" style="--c:${TC(cur.tier)}"><div><small>CAT SEKARANG · ${TIER[cur.tier].label}</small><b>${cur.name.toUpperCase()}</b></div></div>
    <h3 class="pal-h">PALET PUNYA LU</h3>${own.length ? `<div class="pal-own">${own.map((it) => `<button data-pal="${it.id}" style="--c:${TC(it.tier)}" ${it.id === cur.id ? 'disabled' : ''}>${itemIco(it)}<b>${it.short}</b><small>${TIER[it.tier].label} · X${state.cat[it.id]}</small></button>`).join('')}</div>` : '<p class="note">Belum punya. Buka <b>PETI WARNA</b> di TOKO buat ngumpulin palet.</p>'}
    <p>Atau putar roda <b>SKEMA CAT</b> sekali lagi, cat lama diganti hasil baru. Cat ikut ngitung grade, jadi bisa naik atau turun (sekarang <b>Grade ${s.grade}</b>).</p>
    <p class="note">Makin langka makin mewah: EPIK satin · LEGENDA metalik · MITOS lapis kaca · ASCENDANT mutiara + trim nyala · ETERNAL krom.</p>
    <div class="actions"><button class="btn btn-ghost" data-rc="coin" ${state.coin < RECOLOR.coin ? 'disabled' : ''}>CAT BIASA<small>${RECOLOR.coin} KOIN</small></button>
    <button class="btn" data-rc="diamond" ${state.diamond < RECOLOR.diamond ? 'disabled' : ''}>★ CAT LUCKY<small>${RECOLOR.diamond} DIAMOND</small></button></div>`);
  body.querySelectorAll('[data-rc]').forEach((b) => b.addEventListener('click', () => {
    const lucky = b.dataset.rc === 'diamond';
    if (lucky ? state.diamond < RECOLOR.diamond : state.coin < RECOLOR.coin) return toast(lucky ? 'DIAMOND KURANG' : 'KOIN KURANG');
    if (lucky) state.diamond -= RECOLOR.diamond; else state.coin -= RECOLOR.coin;
    const items = wheelItems(poolOf(WHEELS[wi], s.kelas).map((it) => (lucky ? luckyW(it) : it)), '');
    paint(items[rollWheel(items)]);
  }));
  const paint = (it) => {
    u.picks = u.picks.slice(); u.picks[wi] = it.id;
    save(); renderTop(); closeSheet();
    const after = sumU(u), t = TIER[it.tier];
    if (screen === 'card') renderCard(u.id); else showHomeUnit();
    sfx.land(t.rank);
    fx.rarity(t.rank, t.color, `${t.label}!`, { x: gameW() / 2, y: gameH() / 2 }, `SKEMA CAT · ${it.name.toUpperCase()}`);
    toast(after.grade === s.grade ? `CAT BARU: ${it.name.toUpperCase()}` : `CAT BARU: ${it.name.toUpperCase()} · GRADE ${s.grade} → ${after.grade}`);
  };
  body.querySelectorAll('[data-pal]').forEach((b) => b.addEventListener('click', () => { // tapped twice: a can is gone once used
    if (!b.classList.contains('sure')) { sfx.click(); body.querySelectorAll('[data-pal]').forEach((x) => { x.classList.toggle('sure', x === b); x.querySelector('small').textContent = x === b ? 'TAP LAGI BUAT PAKAI' : `${TIER[ITEM[x.dataset.pal].tier].label} · X${state.cat[x.dataset.pal]}`; }); return; }
    if (!(state.cat[b.dataset.pal] > 0)) return;
    state.cat[b.dataset.pal]--; paint(ITEM[b.dataset.pal]);
  }));
}
// TEMPA: one part of another machine of the same class moves onto this one; that machine is gone, and so is the old part.
// Prices and the same-class rule were set with a simulation: EX after about 80 built machines, EX+ 160, GOD 360 (250k coins, 3,800 diamonds; a busy player earns about 200 a day).
const TEMPA = { RONGSOK: [100, 10], BIASA: [100, 10], LANGKA: [200, 20], EPIK: [500, 50], LEGENDA: [1200, 100], MITOS: [3000, 200], OMEGA: [5000, 280], UNREAL: [8000, 400], UNBOUND: [20000, 800] }; // coins, diamonds
// on top of that when the machine climbs to SS or to SSS by it; both when it jumps over the two. From SSS on there is no extra.
const TEMPA_NAIK = { SS: 200, SSS: 1500 }, naikGem = (from, to) => Object.entries(TEMPA_NAIK).reduce((a, [g, n]) => a + (G_ORD.indexOf(from) < G_ORD.indexOf(g) && G_ORD.indexOf(to) >= G_ORD.indexOf(g) ? n : 0), 0);
const TEMPA_SLOT = { blok: 'FAKSI', rangka: 'KAKI', lambung: 'BADAN', kepala: 'KEPALA', reaktor: 'INTI', turret: 'SENJATA ATAS', kiri: 'LENGAN KIRI', kanan: 'LENGAN KANAN', cat: 'CAT', modul: 'MODUL', misi: 'MEDAN DEBUT' }; // the pilot moves through the gudang
// The game looks for the parts that make this machine stronger, the player only picks one: list, then before and after, then the result.
function tempaOffers(u) {
  const s = sumU(u), donors = state.units.filter((x) => x.id !== u.id && !x.ev && x.id !== state.draft?.reroll).map((x) => ({ x, q: sumU(x) })).filter(({ q }) => q.kelas === s.kelas);
  const offers = donors.flatMap(({ x, q }) => WHEELS.map((w, i) => ({ w, i, x, q, it: ITEM[x.picks[i]], now: ITEM[u.picks[i]] }))).filter((o) => TEMPA_SLOT[o.w.key] && o.it && o.now && o.it.id !== o.now.id).map((o) => {
    const picks = u.picks.slice(); picks[o.i] = o.it.id;
    const after = summarize(picks, u.name, u.lv, u.acc, u);
    const naik = naikGem(s.grade, after.grade);
    return { ...o, picks, after, up: after.power - s.power, coin: TEMPA[o.it.tier][0], gem: TEMPA[o.it.tier][1] + naik, naik };
  }).filter((o) => o.up > 0).sort((a, b) => b.up - a.up);
  return { donors, offers };
}
function tempaSheet(u) {
  if (!u || u.ev) return;
  if (state.draft?.reroll === u.id) return toast('MESIN INI LAGI DI-REROLL');
  const s = sumU(u), face = (by, grade) => `<img src="${portrait(by, { size: 128, grade })}" alt="">`, { donors, offers } = tempaOffers(u);
  const price = (o) => `${IC.coin}${o.coin} ${IC.gem}${o.gem}`;
  const grade = (g) => `<b class="tp-g" style="color:${GRADE_COLOR[g]}">${g}</b>`;
  // the part that goes, an arrow, the part that comes
  const half = (it, cls, tag) => `<span class="${cls}" style="--c:${TC(it.tier)}">${itemIco(it)}<span>${tag}<b>${it.short}</b><small>${TIER[it.tier].label}</small></span></span>`;
  const swap = (o, a = '', b = '') => `<span class="tp-swap">${half(o.now, 'old', a)}<i></i>${half(o.it, 'new', b)}</span>`;
  const list = () => {
    const body = openSheet('TEMPA', `<div class="tp-how"><span>${donors[0] ? face(donors[0].q.by, donors[0].q.grade) : ''}<small>MESIN LAIN<br><b class="tp-bad">HANCUR</b></small></span><i>1 PART PINDAH</i><span>${face(s.by, s.grade)}<small>${escH(u.name)}<br><b class="tp-ok">MAKIN KUAT</b></small></span></div>
      ${offers.length ? `<h3 class="pal-h">PILIH PART BUAT ${escH(u.name)}</h3><div class="tp-grid">${offers.map((o, k) => `<button data-tp="${k}" style="--c:${TC(o.it.tier)}"><span class="tp-top"><b>${TEMPA_SLOT[o.w.key]}</b><small>dari ${escH(o.x.name)}</small></span><em>+${o.up} <small>POWER</small></em>${swap(o)}<small class="tp-c">${price(o)}</small>${o.naik ? `<small>NAIK KE ${grade(o.after.grade)}: +${o.naik} DIAMOND</small>` : ''}</button>`).join('')}</div>`
    : `<p class="tp-none">${donors.length ? `Mesin <b>${s.kelas}</b> lain di garasi lu belum punya part yang lebih bagus.` : `Belum ada mesin <b>${s.kelas}</b> lain di garasi. Part cuma bisa pindah antar mesin sekelas.`}</p><div class="actions"><button class="btn" data-go="gacha">RAKIT MESIN BARU</button></div>`}`);
    body.scrollTop = 0;
    body.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => { sfx.click(); confirm(offers[b.dataset.tp]); }));
  };
  const confirm = (o) => {
    const lack = [o.coin > state.coin && `${o.coin - state.coin} KOIN`, o.gem > state.diamond && `${o.gem - state.diamond} DIAMOND`].filter(Boolean).join(' + '), squad = slotOf(o.x.id) >= 0;
    const body = openSheet('TEMPA', `<div class="tp-duel"><div class="tp-out">${face(o.q.by, o.q.grade)}<b>${escH(o.x.name)}</b><small>${o.q.grade} · LV ${o.x.lv}</small><strong>HANCUR</strong></div>
      <div class="tp-part" style="--c:${TC(o.it.tier)}"><small>${TEMPA_SLOT[o.w.key]}</small>${swap(o, '<small>DILEPAS</small>', '<small>DIPASANG</small>')}</div>
      <div class="tp-in">${face(o.after.by, o.after.grade)}<b>${escH(u.name)}</b><small>POWER ${s.power} → <u>${o.after.power}</u></small>${o.after.grade === s.grade ? `<small>GRADE ${grade(s.grade)}</small>` : `<small>GRADE ${grade(s.grade)} → ${grade(o.after.grade)}</small>`}</div></div>
      <p class="note">${o.naik ? `Harga ini udah termasuk <b>${o.naik} diamond</b> karena grade-nya naik ke ${o.after.grade}. ` : ''}${squad ? `<b class="tp-bad">${escH(o.x.name)} lagi ada di skuad lu.</b> ` : ''}${escH(o.x.name)} hilang selamanya bareng level dan pilotnya, aksesorisnya balik ke gudang. Part lama lu (${o.now.short}) juga hilang.</p>
      <div class="actions"><button class="btn btn-ghost" data-no>KEMBALI</button><button class="btn" data-yes ${lack ? 'disabled' : ''}>${lack ? `KURANG ${lack}` : 'TEMPA'}<small>${price(o)}</small></button></div>`);
    body.scrollTop = 0;
    body.querySelector('[data-no]').onclick = () => { sfx.click(); list(); };
    body.querySelector('[data-yes]').onclick = () => {
      if (state.coin < o.coin || state.diamond < o.gem || !unitById(u.id) || !unitById(o.x.id)) return;
      state.coin -= o.coin; state.diamond -= o.gem; u.picks = o.picks;
      removeUnits([o.x.id]); // saves as well
      if (screen === 'card') renderCard(u.id);
      done(o);
    };
  };
  const done = (o) => {
    const t = TIER[o.it.tier]; sfx.land(t.rank);
    const body = openSheet('TEMPA BERHASIL', `<div class="tp-win" style="--c:${t.color}">${face(o.after.by, o.after.grade)}<div><b>${escH(u.name)}</b><p>POWER ${s.power} → <u>${o.after.power}</u></p><p>GRADE ${o.after.grade === s.grade ? grade(s.grade) : `${grade(s.grade)} → ${grade(o.after.grade)}`}</p><small>${o.it.short} udah kepasang.</small></div></div>
      <div class="actions"><button class="btn btn-ghost" data-again>TEMPA LAGI</button><button class="btn" data-ok>SELESAI</button></div>`);
    body.querySelector('[data-again]').onclick = () => { sfx.click(); tempaSheet(unitById(u.id)); };
    body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  };
  list();
}
// Drop machines for good: accessories back to the gudang (always, also past its limit: a CELESTIAL must never be sold by itself), every reference cleared.
function removeUnits(ids) {
  for (const id of ids) {
    const u = unitById(id);
    if (!u || state.draft?.reroll === id) continue;
    for (const k of ACC_KEYS.filter((k2) => u.acc?.[k2])) {
      state.inv.push({ uid: newUid(), id: u.acc[k], lv: u.accLv?.[k] || 1 });
    }
    state.units = state.units.filter((x) => x.id !== id);
    state.slots = state.slots.map((x) => (x === id ? null : x));
    if (state.showcase === id) state.showcase = null;
    TR.bays = TR.bays.map((x) => (x === id ? null : x));
  }
  save(); renderTop();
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
    removeUnits([u.id]);
    sfx.click(); closeSheet();
    toast(`${u.name} DIBUANG`);
    go('koleksi');
  });
  setTimeout(() => input.focus(), 60);
}
document.addEventListener('click', (e) => {
  const sh = e.target.closest('[data-show]');
  const rr = e.target.closest('[data-reroll]');
  const rm = e.target.closest('[data-remove]');
  if (rm) { sfx.click(); return askRemove(unitById(rm.dataset.remove)); }
  const tp = e.target.closest('[data-tempa]');
  if (tp) { sfx.click(); return tempaSheet(unitById(tp.dataset.tempa)); }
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
document.addEventListener('click', (e) => {
  const sp = e.target.closest('[data-sp]'), au = e.target.closest('[data-spauto]'), rs = e.target.closest('[data-spreset]'), ru = e.target.closest('[data-rankup]'), ba = e.target.closest('[data-bestacc]');
  if (!sp && !au && !rs && !ru && !ba) return;
  if (ba) state.seen.aks = true;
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
  box.innerHTML = `<button class="u-act" data-invtool="merge">GABUNG YANG SAMA</button>
    <button class="u-act ghost" data-invtool="sell">JUAL YANG BIASA</button>
    <button class="u-act" data-invtool="best">PASANG TERBAIK</button>
    <label class="inv-auto"><input type="checkbox" data-invtool="auto" ${state.autoAcc ? 'checked' : ''}> <span>OTOMATIS TIAP BUKA PETI</span></label>`;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-invtool]');
  if (!t) return;
  const k = t.dataset.invtool;
  if (k === 'auto') { state.autoAcc = t.checked; save(); return; }
  if (k === 'merge') { const n = autoMerge(); toast(n ? `${n}x DIGABUNG` : 'GA ADA YANG BISA DIGABUNG'); }
  if (k === 'sell') {
    if (!t.classList.contains('confirm')) { t.classList.add('confirm'); t.innerHTML = 'YAKIN? TAP LAGI'; return; }
    const [n, c] = autoSell('BIASA'); toast(n ? `${n} AKSESORIS DIJUAL · +${c} KOIN` : 'GA ADA YANG DIJUAL');
  }
  if (k === 'best') { const n = squadUnits().slice().sort((a, z) => sumU(z).power - sumU(a).power).reduce((a, u) => a + equipBestAcc(u), 0); toast(n ? `${n} AKSESORIS DIPASANG` : 'SKUAD UDAH PAKAI YANG TERBAIK'); }
  sfx.install();
  save();
  renderTop();
  renderSquad();
});

// ---------------------------------------------------------------- skuad (5 slots) + gudang
function squadPower() { return squadUnits().reduce((a, u) => a + sumU(u).power, 0); }
let kTab = 'skuad';
let invFilter = 'all';

// one machine card (squad slot or garage); label = slot number or 'G'
function unitCardHtml(u, label, show, building, actions) {
  const s = sumU(u);
  const rp = rtsProfile(u);
  const isLdr = label === 1 && canLead(rp);
  return `<button class="sq-main" data-card="${u.id}">
      <div class="sq-art"><i class="sq-pad"></i><img class="sq-img" alt="" src="${portrait(s.by)}"><div class="sq-grade" data-g></div>${isLdr ? '<span class="sq-ldr">★ LEADER</span>' : ''}${building ? '<span class="sq-ldr">REROLL</span>' : show?.id === u.id && label !== 1 ? '<span class="sq-ldr show">DIPAJANG</span>' : ''}</div>
      <b class="sq-nm">${escH(s.name)}</b>
      <div class="sq-tags">${s.role ? roleChip(s.role) : ''}<span>LV ${u.lv}</span></div>
      <div class="sq-pow">${s.power}</div>
    </button>
    <div class="sq-acts">${actions}</div>`;
}
function paintCard(li, u) {
  const s = sumU(u);
  li.style.setProperty('--c', (CLASSES[s.kelas] || CLASSES.MECHA).col);
  px(li.querySelector('[data-g]'), gradeTag(s.grade), { scale: 3, color: GRADE_COLOR[s.grade] });
}
const roleChip = (r) => `<i class="role-chip" style="--c:${ROLES[r].col}">${r}</i>`;
function synergyHtml(roles) {
  const n = {};
  roles.forEach((r) => { n[r] = (n[r] || 0) + 1; });
  const syn = synergyOf(roles);
  return Object.keys(n).sort((a, z) => n[z] - n[a]).map((r) => {
    const on = syn.find((s) => s.key === r);
    const pips = Array.from({ length: Math.max(2, Math.min(3, n[r])) }, (_, i) => `<i class="${i < n[r] ? 'on' : ''}"></i>`).join('');
    return `<div class="syn ${on ? 'on' : ''}" style="--c:${ROLES[r].col}"><span class="syn-pips">${pips}</span><b>${r}</b><small>${tp(on ? on.text : `+1 lagi: ${SYNERGY[r].text(2)}`)}</small></div>`;
  }).join('');
}

function renderSquad() {
  const units = squadUnits(), bench = benchUnits();
  $('#k-sub').innerHTML = `POWER SKUAD <b>${squadPower()}</b>`;
  $$('#k-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === kTab));
  $('#k-tabs [data-tab="skuad"]').textContent = `SKUAD ${units.length}/${state.unlocked}`;
  $('#k-tabs [data-tab="gudang"]').textContent = `GUDANG ${state.inv.length}/${INV_MAX}`;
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
  const canBuild = state.units.length < unitMax();
  $('#k-list').replaceChildren(...state.slots.map((id, i) => {
    const li = document.createElement('li');
    const u = unitById(id);
    const building = d && d.slot === i;
    if (u) {
      li.className = `sq-card${i === 0 ? ' lead' : ''}`;
      li.innerHTML = unitCardHtml(u, i + 1, show, d?.reroll === u.id, `<button class="sq-show" data-sq-menu="${u.id}">ATUR</button>`);
      paintCard(li, u);
    } else if (i < state.unlocked) {
      li.className = 'sq-card empty';
      li.innerHTML = `<div class="sq-art"><span class="sq-plus">+</span><span class="sq-slot">${i + 1}</span></div>
        <b>${building ? 'SEDANG DIRAKIT' : 'SLOT KOSONG'}</b><small>${building ? `${d.name} · RODA ${d.ack}/${wheelsLeft()}` : bench.length ? 'Ambil mesin dari garasi atau rakit baru.' : `Rakit mesin baru di sini (${state.units.length ? `${BUILD_COST} koin` : 'gratis'}).`}</small>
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
  $('#k-garage').innerHTML = `<div class="pick-head"><small class="sec">GARASI · ${bench.length} CADANGAN · TOTAL ${state.units.length}/${unitMax()}</small>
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
      <b>${gBuilding ? 'SEDANG DIRAKIT' : 'MESIN BARU'}</b><small>${gBuilding ? `${d.name} · RODA ${d.ack}/${wheelsLeft()}` : `Garasi masih muat ${unitMax() - state.units.length} mesin.`}</small>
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
  body.querySelectorAll('[data-g]').forEach((el) => px(el, gradeTag(el.dataset.g), { scale: 2, color: GRADE_COLOR[el.dataset.g] }));
  body.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { sfx.click(); closeSheet(); onPick(b.dataset.pick); }));
}
// ATUR on a squad card: everything you can do with that machine, one button each
function squadMenu(u) {
  const i = slotOf(u.id), s = sumU(u), ld = canLead(rtsProfile(u));
  const body = openSheet(escH(u.name), `<div class="sq-menu"><img alt="" src="${portrait(s.by)}"><div>
    <button class="btn" data-card="${u.id}">LIHAT DETAIL</button>
    ${i > 0 ? `<button class="btn btn-ghost" data-sq-ldr="${u.id}" ${ld ? '' : 'disabled'}>★ JADIKAN LEADER${ld ? '' : `<small>MINIMAL GRADE ${LEADER_MIN_GRADE}</small>`}</button>` : ''}
    <button class="btn btn-ghost" data-show="${u.id}">PAJANG DI MARKAS</button>
    ${squadUnits().length > 1 ? `<button class="btn btn-ghost" data-sq-out="${u.id}">PINDAH KE GARASI</button>` : ''}</div></div>`);
  body.querySelectorAll('button:not([data-card])').forEach((b) => b.addEventListener('click', () => setTimeout(closeSheet)));
}
document.addEventListener('click', (e) => {
  const mn = e.target.closest('[data-sq-menu]');
  if (mn) { sfx.click(); squadMenu(unitById(mn.dataset.sqMenu)); return; }
  const ldr = e.target.closest('[data-sq-ldr]');
  if (ldr) {
    if (bt) return toast('LAGI DI MISI');
    const k = state.slots.indexOf(ldr.dataset.sqLdr);
    if (k > 0 && !canLead(rtsProfile(unitById(ldr.dataset.sqLdr)))) return toast(`LEADER MINIMAL GRADE ${LEADER_MIN_GRADE}`);
    if (k > 0) {
      const prev = state.slots[0];
      state.slots[0] = state.slots[k];
      state.slots[k] = prev;
      save(); sfx.install(); renderSquad();
      toast(`★ ${unitById(state.slots[0])?.name || 'UNIT'} JADI LEADER SLOT 1!`);
    }
    return;
  }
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
  if (!state.units.some((u) => u.id === feedSel)) feedSel = TR.bays.find(Boolean) || state.units[0]?.id || null;
  const fu = unitById(feedSel);
  box.innerHTML = `<section class="lt-sim">
      <header><div><small>SIMULATOR</small><span data-tr-lvpx></span></div><p><b>${fmtRate(trainRate(lv))} EXP</b> per detik tiap mesin<small>Tetap jalan pas game ditutup, maks ${KAPAL[state.ship.lv].jam} jam</small></p>
        <button class="btn" data-tr-up ${max || state.coin < cost ? 'disabled' : ''}>${max ? 'LV MAKS' : `NAIK LV<small>${IC.coin}${cost}</small>`}</button></header>
      <ul class="tr-bays">${TRAIN.bayLv.map((_, i) => bayHtml(i)).join('')}</ul>
    </section>
    <section class="lt-feed">
      <small class="sec">KASIH PAKAN KE</small>
      <div class="fd-units">${state.units.map((u) => `<button class="fd-u ${u.id === feedSel ? 'on' : ''}" data-fd-u="${u.id}"><img alt="" src="${portrait(sumU(u).by)}"><span>LV${u.lv}</span></button>`).join('')}</div>
      ${fu ? `<div class="fd-sel"><b>${escH(fu.name)}</b><small>${expText(fu)}</small>${expBar(fu)}</div>` : '<p class="note">Belum ada mesin.</p>'}
      <ul class="fd-grid">${FEED.filter((f) => state.feed[f.key]).reverse().map((f) => {
        const n = state.feed[f.key];
        return `<li class="fd-it" data-fd="${f.key}"><span class="fd-ic"><img class="px-img" alt="" src="${feedIcon(f.key, 4)}"></span><div class="fd-tx"><b>${f.name} <i>x${n}</i></b><small>+${f.exp} EXP</small></div>
          <div class="fd-acts"><button data-fd-go="1" ${fu ? '' : 'disabled'}>+1</button><button data-fd-go="max" ${fu ? '' : 'disabled'}>MAX</button></div></li>`;
      }).join('') || '<li class="empty">Pakan masih kosong. Menang misi buat dapat pakan, makin tinggi babnya makin banyak EXP-nya.</li>'}</ul>
    </section>`;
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

// Item icons, tinted by rarity (item_ico.js): accessories by kind, parts by slot.
const icoUrl = new Map();
function itemIco(it) {
  if (it.slot === 'cat') return `<i class="ii pal" style="--c:${TC(it.tier)};--p1:${it.color};--p2:${it.color2};--p3:${it.trim}"></i>`;
  const col = TC(it.tier), key = it.slot === 'pilot' ? it.id : (it.acc ? it.kind : it.slot) + col;
  if (!icoUrl.has(key)) icoUrl.set(key, (it.slot === 'pilot' ? pilotFace(it) : bitmap(icoRows(it), { '#': col, o: '#f2f8ff', d: '#3a4a5c' })).toDataURL());
  return `<i class="ii" style="--c:${col}"><img alt="" src="${icoUrl.get(key)}"></i>`;
}
const inFilter = (it, f) => f === 'all' || (f === 'aks' ? !!it.acc : it.slot === f);
const byRank = (a, b) => TIER[ITEM[b.id].tier].rank - TIER[ITEM[a.id].tier].rank || ITEM[a.id].slot.localeCompare(ITEM[b.id].slot);
function itemTile(entry) {
  const it = ITEM[entry.id];
  const t = TIER[it.tier];
  const li = document.createElement('li');
  li.className = 'tile';
  li.dataset.item = entry.uid;
  li.style.setProperty('--c', t.color);
  li.innerHTML = `${itemIco(it)}<div><small>${SLOT_TITLE[it.slot]}${entry.lv > 1 ? ` · LV ${entry.lv}` : ''}</small><b>${it.short}</b><span>${t.label}</span></div>`;
  return li;
}
// gudang pick bar: select any items (parts, pilots, accessories) and sell them together
const invValue = (x) => SCRAP[ITEM[x.id].tier] * (x.lv || 1);
function renderInvPick() {
  const box = $('#inv-pick');
  if (invPick) for (const uid of [...invPick]) if (!state.inv.some((x) => x.uid === uid)) invPick.delete(uid);
  if (!invPick) { box.innerHTML = state.inv.length ? '<button class="u-act ghost" data-ipick="on">PILIH & JUAL</button>' : ''; return; }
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
  const chip = (on) => ([k, l]) => `<button data-filter="${k}" class="${on(k) ? 'on' : ''}">${l}</button>`;
  $('#inv-chips').innerHTML = [['all', 'SEMUA'], ['aks', 'AKSESORIS'], ['pilot', 'PILOT']].map(chip((k) => invFilter === k)).join('');
  const list = state.inv.filter((x) => inFilter(ITEM[x.id], invFilter)).sort(byRank);
  const g = $('#inv-grid');
  if (!list.length) {
    g.innerHTML = `<li class="empty">${state.inv.length ? 'Kategori ini masih kosong.' : 'Gudang masih kosong. Aksesoris didapat dari peti di TOKO dan hadiah misi.'}<br><button class="btn" data-go="toko">KE TOKO</button></li>`;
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
  if (item.acc) extra = `<div class="passive acc"><small>AKSESORIS · ${ACC_SLOTS.find((x) => x.key === item.slot).hint}</small><b>${item.name}${alv > 1 ? ` · LV ${alv}` : ''}</b><span>${accText(item, alv)}.${alv < ACC_MAX_LV ? ' Gabung 2 yang sama (level sama) = naik level.' : ' LEVEL MAKS.'}</span></div>`;
  if (item.slot === 'kiri' || item.slot === 'kanan') { const W = ARMS[item.kind] || ARMS.junk; extra = `<div class="passive"><small>${FAM[W.fam]} · JANGKAUAN ${W.range}</small><b>${W.name} / ${W.skn}</b><span>${W.desc}. Jadi serangan dasar kalau dipasang di lengan utama, versi skill (energi) di lengan lain.</span></div>`; }
  else if (SKILL_SLOTS.includes(item.slot)) { const sk = skillOf(item); extra = `<div class="passive"><small>SKILL</small><b>${sk.name}</b><span>${sk.desc} · butuh ${skillCost(sk)} energi</span></div>`; }
  if (item.slot === 'rangka' || item.slot === 'lambung' || item.slot === 'kepala') { const p = passiveOf({ kelas: { key: item.cls }, rangka: item.slot === 'rangka' ? item : null }); extra = `<div class="passive"><small>KHUSUS CLASS ${item.cls}${item.sub ? ` · ${item.sub}` : ''}</small><b>${p.name}</b><span>${item.slot === 'rangka' ? tp(p.text) : item.slot === 'kepala' ? 'Kepala untuk class ini saja.' : 'Hull untuk class ini saja.'}</span></div>`; }
  if (item.slot === 'pilot') { const p = pilotPassive(item); extra = `<div class="passive"><small>PASIF PILOT</small><b>${p.name}</b><span>${p.text}</span></div>`; }
  const op = TIER[item.tier]?.op ? Math.round(TIER[item.tier].op * (item.acc ? item.opk : item.share || 1) * 100) : 0;
  const opTag = op ? `<span class="op-tag" style="--c:${TC(item.tier)}">${TIER[item.tier].label}: HP & SERANGAN +${op}%</span>` : '';
  return `<div class="rv-delta">${st}${opTag}</div>${extra}`;
}
const swapPicks = (u, item) => { const wi = WHEELS.findIndex((w) => w.key === item.slot); const p = u.picks.slice(); p[wi] = item.id; return p; };
// The pilots in the gudang for one machine, strongest first, with the power and per-stat change each would make.
function pilotOptions(u) {
  const s = sumU(u);
  return state.inv.filter((x) => ITEM[x.id].slot === 'pilot').map((x) => {
    const it = ITEM[x.id], ns = summarize(swapPicks(u, it), u.name, u.lv, u.acc, u);
    return { x, it, dp: ns.power - s.power, ds: Object.fromEntries(STAT_KEYS.map((k) => [k, ns.stats[k] - s.stats[k]])) };
  }).sort((a, b) => b.dp - a.dp || byRank(a.x, b.x));
}
// Put a gudang pilot on a machine; the old one goes back to the gudang in the same spot.
function equipPilot(u, entry) {
  const wi = WHEELS.findIndex((w) => w.key === ITEM[entry.id].slot);
  const old = u.picks[wi];
  u.picks[wi] = entry.id;
  entry.id = old;
}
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
// Card: tap an accessory slot or the pilot to swap it with one from the gudang.
function swapSheet(slot) {
  const u = unitById(cardId);
  if (!u) return;
  if (ACC_KEYS.includes(slot)) return accSheet(u, slot);
  const cur = sumU(u).by[slot];
  const list = pilotOptions(u);
  const body = openSheet(`GANTI ${SLOT_TITLE[slot]} · ${u.name}`, `<div class="item-head" style="--c:${TC(cur.tier)}"><div><small>TERPASANG · ${TIER[cur.tier].label}</small><div data-n></div><small>${cur.name}</small></div></div>
    ${itemInfo(cur)}
    <small class="sec">DARI GUDANG (${list.length}) · POWER</small>
    <ul class="equip-list">${list.map(({ x, it, dp, ds }, i) => {
      const dst = STAT_KEYS.filter((k) => ds[k]).map((k) => `<i class="${ds[k] > 0 ? 'up' : 'down'}">${STAT_LABEL[k].slice(0, 3)} ${ds[k] > 0 ? '+' : ''}${ds[k]}</i>`).join('');
      return `<li style="--c:${TC(it.tier)}">${itemIco(it)}<div class="meta"><b>${i === 0 && dp > 0 ? '<span class="best">TERBAIK</span>' : ''}${it.short}</b><small>${TIER[it.tier].label} · ${slot === 'pilot' ? pilotPassive(it).text : SKILL_SLOTS.includes(slot) ? skillOf(it).name : it.name}</small>${dst ? `<span class="dstat">${dst}</span>` : ''}</div>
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
      return `<li style="--c:${TC(it.tier)}">${itemIco(it)}<div class="meta"><b>${it.short}${x.lv > 1 ? ` LV ${x.lv}` : ''}</b><small>${TIER[it.tier].label} · ${accText(it, x.lv)}</small></div>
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
    equipPilot(u, entry);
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
// v4.1 RTS: respect each mission's true power (no hidden rubber-banding inflating Bab 1 vs Tier S+!)
const enemyFor = (m) => m.enemy;
function difficulty(m) {
  const r = missionPower(m) / enemyFor(m);
  return r >= 1.7 ? ['MUDAH', '#5bff9b'] : r >= 1.3 ? ['SEIMBANG', '#ffd34a'] : r >= 1.05 ? ['SULIT', '#ff9a4a'] : ['BAHAYA', '#ff6b6b'];
}
let misiCh = 0, misiSel = null;
const MAP_XY = [[9, 66], [29, 34], [49, 62], [70, 30], [89, 58]];
function renderMisi() {
  const openChs = CHAPTERS.filter((c) => chapterOpen(c.no));
  if (!misiCh || !chapterOpen(misiCh)) misiCh = openChs[openChs.length - 1].no;
  const ch = CHAPTERS[misiCh - 1], list = missionsOf(ch.no), stars = chStars(ch.no), has = squadUnits().length > 0;
  let m = list.find((x) => x.i === misiSel);
  if (!m || !missionOpen(m)) m = list.find((x) => missionOpen(x) && !state.stars[x.id]) || list.filter(missionOpen).pop();
  misiSel = m.i;
  const done = list.filter((x) => state.stars[x.id]).length, line = (n) => MAP_XY.slice(0, n).map((p) => p.join(',')).join(' ');
  $('#mi-map').innerHTML = `<canvas class="mp-bg px"></canvas>
    <header class="mp-hd"><button data-ch="${ch.no - 1}" ${ch.no > 1 ? '' : 'disabled'} aria-label="Bab sebelumnya">‹</button><button class="mp-ch" data-chlist><small>BAB ${ch.no} / ${CHAPTERS.length}</small><b>${ch.name}</b></button><button data-ch="${ch.no + 1}" ${ch.no < CHAPTERS.length && chapterOpen(ch.no + 1) ? '' : 'disabled'} aria-label="Bab berikutnya">›</button></header>
    <div class="mp-field"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line(5)}"/><polyline class="ok" points="${line(Math.min(5, done + 1))}"/></svg>
      ${list.map((x, k) => { const st = state.stars[x.id] || 0, open = missionOpen(x);
        return `<button class="mp-node k-${x.kind} ${st ? 'cleared' : open ? 'next' : ''} ${x.i === m.i ? 'on' : ''}" data-mi="${x.i}" style="left:${MAP_XY[k][0]}%;top:${MAP_XY[k][1]}%" ${open ? '' : 'disabled'} aria-label="Misi ${x.id} ${x.name}"><b>${x.kind === 'boss' ? 'BOS' : x.idx}</b><span>${!open ? 'TERKUNCI' : st ? starStr(st) : 'SIAP'}</span></button>`; }).join('')}</div>
    <footer class="mp-ft"><b>★ ${stars}/15</b>${STAR_GOALS.map((g, k) => {
      const key = `${ch.no}-${k}`, got = state.starClaim[key], can = !got && stars >= g.need;
      return `<button class="u-act ${can ? 'glow' : 'ghost'}" data-claim="${key}" ${can ? '' : 'disabled'}>${got ? 'DIAMBIL' : `★${g.need} · ${IC.gem}${g.diamond}`}</button>`;
    }).join('')}</footer>`;
  drawScene($('#mi-map canvas'), { biome: ch.biome, w: 420, h: 240, ground: 0.56, cam: ch.no * 170 });
  const [dl, dc] = has ? difficulty(m) : ['', ''], st = state.stars[m.id] || 0, foes = [...new Set(lineOf(m))].slice(0, 3);
  $('#mi-info').innerHTML = `<canvas class="mf-art px"></canvas>
    <div class="mf-tx"><small>MISI ${m.id} · <span style="color:${STAT_COLOR[MISSION_TYPES[m.type].stat]}">${m.type}</span>${m.kind !== 'normal' ? ` · <span class="mkind">${KIND_INFO[m.kind].label}</span>` : ''}</small>
      <b>${m.name}</b><p>${GOAL[m.type].text}</p></div>
    <div class="mf-pw"><div><small>SKUADMU</small><b>${has ? missionPower(m) : '-'}</b></div><div><small>MUSUH</small><b>${enemyFor(m)}</b></div><em style="color:${dc}">${dl}</em></div>
    <div class="mf-rw"><span>${IC.coin}${m.coin}</span><span>EXP ${m.exp}</span>${st ? '' : `<span>${IC.gem}${m.firstDiamond}</span>`}<span>AKSESORIS</span></div>
    <div class="mf-go"><button class="btn btn-ghost" data-brief="${m.i}">${st >= SWEEP_STARS ? 'DETAIL & SWEEP' : 'DETAIL'}</button>
      ${has ? `<button class="btn mi-go" data-mstart="${m.i}">MULAI<small>${IC.bolt} ${m.cost}</small></button>` : '<button class="btn mi-go" data-go="gacha">RAKIT DULU</button>'}</div>`;
  const big = foes.some((k) => FOES[k].boss);
  drawScene($('#mi-info canvas'), { biome: ch.biome, w: big ? 330 : 280, h: big ? 200 : 146, ground: big ? 0.74 : 0.66, cam: 900 + m.idx * 160, foes: foes.map((k, i) => [k, (i + 1) / (foes.length + 1), i % 2 ? 0.75 : 0.35]) });
}
document.addEventListener('click', (e) => {
  const n = e.target.closest('[data-mi]');
  if (n) { sfx.click(); misiSel = Number(n.dataset.mi); return renderMisi(); }
  const b = e.target.closest('[data-mstart]');
  if (b) { sfx.click(); startBattle(Number(b.dataset.mstart)); }
});

// ---------------------------------------------------------------- MODE INFINITE (v1.3)
const infOpen = () => clearedCount() >= INF.unlock;
// the weekly record resets when a new week starts
function infWeek() { const w = weekId(); if (state.inf.week !== w) Object.assign(state.inf, { week: w, weekBest: 0, weekWave: 0, weekKills: 0, weekMs: 0 }); return state.inf; }
let infTab = 'lb';
function renderInfScreen() {
  const I = infWeek(), open = infOpen(), has = squadUnits().length > 0;
  const box = $('#inf-screen');
  const ms = I.weekMs || 0;
  const cleared = clearedCount();
  const nodes = [1, 2, 3, 4, 5].map((n) => {
    const M = infMilestone(n), got = n <= ms;
    return `<div class="in-node ${got ? 'got' : ''} ${n === ms + 1 ? 'next' : ''}"><b>${got ? '✓' : n * INF_STEP}</b><small>${IC.coin}${M.coin}</small><small>${IC.gem}${M.diamond}</small></div>`;
  }).join('');
  const prizeRows = LB_REWARDS.map((r) => `<div class="pz-row ${r.to <= 3 ? 'top' : r.to <= 10 ? 'mid' : ''}"><i>${r.from === r.to ? `#${r.from}` : `#${r.from}-${r.to}`}</i><b>${IC.gem} ${r.diamond}</b>${r.perk ? `<small>${r.perk}</small>` : ''}</div>`).join('');
  box.innerHTML = `<section class="in-hero"><canvas class="px"></canvas>
      <div class="in-hd"><b>MODE INFINITE</b><small>${open ? 'Musuh datang terus dan makin kuat. Tahan selama mungkin.' : `Selesaikan ${INF.unlock} misi kampanye buat buka (${cleared}/${INF.unlock}).`}</small></div>
      <div class="in-num"><div><small>GELOMBANG MINGGU INI</small><span data-px="${I.weekWave}" data-scale="7" data-col="#ffffff"></span></div>
        <ul><li><small>PERINGKAT</small><span data-i2-rank>-</span></li><li><small>SKOR</small><span>${I.weekBest}</span></li><li><small>REKOR</small><span>GEL ${I.bestWave}</span></li></ul></div>
      <div class="in-track">${nodes}</div>
      <button class="btn in-go" data-istart ${open && has ? '' : 'disabled'}>${!open ? 'TERKUNCI' : has ? 'MULAI BERTAHAN' : 'RAKIT MESIN DULU'}<small>${IC.bolt} ${INF.cost} · POWER ${squadPower()}</small></button>
    </section>
    <section class="panel i2-col-r i2-tabbox">
      <div class="i2-tabs-head">
        <div class="i2-tabs">
          <button class="${infTab === 'lb' ? 'on' : ''}" data-itab="lb">TOP MINGGU INI</button>
          <button class="${infTab === 'pz' ? 'on' : ''}" data-itab="pz">HADIAH</button>
          <button class="${infTab === 'rl' ? 'on' : ''}" data-itab="rl">ATURAN</button>
        </div>
        <button class="u-act i2-all-btn" data-lb>SEMUA ↗</button>
      </div>
      <div class="i2-tabpane" data-ipane="lb" ${infTab === 'lb' ? '' : 'hidden'}>
        <div class="lb" data-inf-lb><small>MEMUAT...</small></div>
      </div>
      <div class="i2-tabpane" data-ipane="pz" ${infTab === 'pz' ? '' : 'hidden'}>
        <div class="i2-pz-list">${prizeRows}<p class="note">Peringkat final dihitung Senin 00:00 WIB. Diamond diklaim otomatis minggu depannya.</p></div>
      </div>
      <div class="i2-tabpane" data-ipane="rl" ${infTab === 'rl' ? '' : 'hidden'}>
        <ul class="tips i2-rules-list">
          <li>Tiap <b>5 gelombang</b> MINI BOS datang, tiap <b>10 gelombang</b> FINAL BOSS.</li>
          <li>Habis tiap gelombang, mesin yang hidup pulih <b>10% HP</b> (25% tiap gel ke-5).</li>
          <li><b>POIN</b>: musuh hancur (makin dalam makin gede) + bonus tiap gelombang selesai.</li>
          <li>Waktu tiap gelombang <b>75 detik</b>. Kehabisan waktu = run selesai.</li>
          <li><b>Tiap ${INF_STEP} gel</b>: koin (150×n), EXP (100×n) & 1 aksesoris + <b>${infMilestone(1).diamond} diamond</b> (1×/minggu).</li>
          <li><b>Tiap ${INF_GEM_EVERY} gel</b>: +${INF_GEM} diamond di setiap run.</li>
        </ul>
      </div>
    </section>`;
  pxIn(box);
  drawScene(box.querySelector('canvas'), { biome: 'neon', w: 420, h: 330, ground: 0.44, cam: 700, foes: [['brute', 0.6, 0.02], ['mini', 0.85, 0.1], ['trooper', 0.72, 0.16], ['tank', 0.66, 0.28], ['trooper', 0.93, 0.34]] });
  const bs = box.querySelector('[data-istart]');
  if (bs) bs.onclick = () => { sfx.click(); startInfinite(); };
  for (const tb of box.querySelectorAll('[data-itab]')) {
    tb.onclick = () => {
      sfx.click(); infTab = tb.dataset.itab;
      for (const b2 of box.querySelectorAll('[data-itab]')) b2.classList.toggle('on', b2.dataset.itab === infTab);
      for (const p2 of box.querySelectorAll('[data-ipane]')) p2.hidden = p2.dataset.ipane !== infTab;
    };
  }
  const lb = box.querySelector('[data-inf-lb]'), rk = box.querySelector('[data-i2-rank]');
  if (!onlineReady()) { lb.innerHTML = '<small>Leaderboard butuh internet.</small>'; return; }
  leaderboard(50, false).then(async (rows) => {
    await withFaces(rows.slice(0, 15));
    const me = myId(), mine = rows.findIndex((r) => r.user_id === me);
    if (rk && cachedProfile() && mine >= 0) rk.textContent = `#${mine + 1}`;
    lb.innerHTML = rows.length ? rows.slice(0, 15).map((r, k) => lbRowHtml(r, k + 1, me)).join('') : '<small>Belum ada skor minggu ini. Jadi yang pertama!</small>'; badgesIn(lb);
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
    auto: autoOn() && state.auto, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null,
  };
  go('tempur');
  bt = run;
  ld.hidden = true;
  run.act = 1;
  const b = await rtsFight(run, { endless: (n) => infFoes(n), title: 'MODE INFINITE' });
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
  R.coin = Math.round(R.coin * (1 + clanPct('infCoin') / 100));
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
    msLines.push(resCard('★', it.short, sold ? `GUDANG PENUH · DIJUAL +${sold}` : TIER[it.tier].label, TC(it.tier)));
  }
  if (msN > (I.weekMs || 0)) I.weekMs = msN;
  const waveGem = Math.floor(wave / INF_GEM_EVERY) * INF_GEM;
  state.coin += R.coin + msCoin;
  state.diamond += msDia + waveGem;
  const units = run.units.map((u) => unitById(u.id)).filter(Boolean);
  const gain = R.exp + msExp;
  if (gain) units.forEach((u) => addExp(u, gain));
  save(); renderTop();
  const body = openSheet(`MODE INFINITE · ${newBest ? 'REKOR BARU!' : newWeek ? 'REKOR MINGGU INI!' : `REKOR MINGGU INI ${I.weekBest}`}`, `<div class="vic vic-one"><div class="result" data-res></div>
    <div class="vic-loot">${resCard('≋', wave, 'GELOMBANG', '#c27dff')}${resCard(IC.coin, `+${R.coin + msCoin}`, 'KOIN', '#ffd34a')}${msDia + waveGem ? resCard(IC.gem, `+${msDia + waveGem}`, 'DIAMOND', '#5fe0ff') : ''}${gain ? resCard('EXP', `+${gain}`, 'TIAP MESIN', '#6fe39a') : ''}${msLines.join('')}</div>
    <div class="inf-online" data-online></div>
    <div class="vic-foot"><button class="btn btn-ghost" data-back>KE MISI</button><button class="btn" data-again>MAIN LAGI<small>${IC.bolt} ${INF.cost}</small></button></div></div>`);
  if (wave > 0) clanSend('infinite', wave, body);
  if (score > 0) sendScore({ score, wave, kills }, body.querySelector('[data-online]'));
  px(body.querySelector('[data-res]'), `${score}`, { scale: 6, color: newBest || newWeek ? '#ffd34a' : '#45e3ff' });
  if (newBest || newWeek) { sfx.done(); fx.rarity(4, '#ffd34a', 'REKOR!', null); } else sfx.lose();
  body.querySelector('[data-back]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); sheetClose = null; startInfinite(); };
  sheetClose = () => { if (screen === 'tempur') go('infinite'); else if (screen === 'infinite') renderInfScreen(); };
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-ch]');
  if (c) { sfx.click(); misiCh = Number(c.dataset.ch); closeSheet(); renderMisi(); return; }
  if (e.target.closest('[data-chlist]')) {
    sfx.click();
    openSheet('PILIH BAB', `<div class="ch-list">${CHAPTERS.map((x) => `<button class="btn ${x.no === misiCh ? '' : 'btn-ghost'}" data-ch="${x.no}" ${chapterOpen(x.no) ? '' : 'disabled'}>BAB ${x.no}<small>${chapterOpen(x.no) ? `★ ${chStars(x.no)}/15` : 'TERKUNCI'}</small></button>`).join('')}</div>`);
    return;
  }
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

// machines the player has not beaten yet: the briefing says how, two at a time so it fits a phone
const freshOf = (m) => lineOf(m).filter((k) => MORE[k] && !state.seen['f_' + k]).slice(0, 2);
function briefing(i) {
  const m = MISSIONS[i];
  const has = squadUnits().length > 0;
  const first = !state.stars[m.id];
  tickDaily();
  const count = {}, all = lineOf(m);
  all.forEach((k) => { count[k] = (count[k] || 0) + 1; });
  const foes = Object.entries(count).map(([k, n]) => `<span class="${FOES[k].target || FOES[k].boss ? 'tgt' : ''}">${n}x ${FOES[k].name}</span>`).join('');
  const [dl, dc] = has ? difficulty(m) : ['-', '#8b9aa7'];
  const fresh = freshOf(m);
  const body = openSheet(`MISI ${m.id} · ${m.type}${m.kind !== 'normal' ? ` · ${KIND_INFO[m.kind].label}` : ''}`, `
    <div class="brief-art"><div class="brief-pic"><canvas class="px"></canvas><b>${m.name}</b></div>${fresh.map((k) => `<p class="brief-new"><em>MUSUH BARU</em> <strong>${MORE[k].name}</strong><br>${MORE[k].tip}</p>`).join('')}</div>
    ${radio(m.id)}
    <div class="brief-goal"><small>TUJUAN</small><b>${GOAL[m.type].text}</b><small>RTS 2.5D: LATIH PASUKAN · REBUT MENARA TENGAH · HANCURKAN MARKAS MUSUH</small></div>
    <div class="brief-grid">
      <div><small>MUSUH · POWER ${enemyFor(m)}</small><div class="foes">${foes}</div><small>SKUADMU</small><b style="color:${dc}">${missionPower(m)} · ${dl}</b></div>
      <div><small>HADIAH</small>
        <div class="rw">${IC.coin}${m.coin}${first ? ' <em>x2 PERTAMA</em>' : ''}</div>
        <div class="rw">EXP +${m.exp} / MESIN</div>
        ${first ? `<div class="rw">${IC.gem}${m.firstDiamond} <em>SEKALI</em></div>` : ''}
        ${state.daily.wins < DAILY_WIN_COUNT ? `<div class="rw">${IC.gem}${DAILY_WIN_DIAMOND} <em>HARIAN ${state.daily.wins}/${DAILY_WIN_COUNT}</em></div>` : ''}
        <div class="rw">AKSESORIS ${first && m.kind !== 'normal' ? '<em>PASTI</em>' : '<em>RODA HADIAH</em>'}</div>
      </div>
    </div>
    <div class="brief-stars"><span>★ MENANG</span><span>★ MARKAS BENGKEL ≥ 70% HP</span><span>★ SELESAI ≤ 03:00</span></div>
    ${sweepBox(m, has)}
    <div class="actions"><button class="btn btn-big" data-start ${has ? '' : 'disabled'}>${has ? 'MULAI MISI' : 'RAKIT MESIN DULU'}<small>${IC.bolt} ${m.cost} ENERGI</small></button></div>`);
  const line = [...new Set(all)].sort((a, b) => !!FOES[b].boss - !!FOES[a].boss || fresh.includes(a) - fresh.includes(b)); // the boss at the back, a new one in front
  drawScene(body.querySelector('canvas'), { biome: m.biome, w: 330, h: 220, ground: 0.7, cam: 900 + m.idx * 160, foes: line.map((k, i) => [k, line.length < 2 ? 0.5 : 0.8 - 0.62 * i / (line.length - 1), i / line.length]) });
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
  return `<div class="sweep"><div class="sw-head"><b>SWEEP</b><small>Hasil instan: koin, EXP dan peluang aksesoris. Tanpa bonus pertama, diamond harian dan loot rute.</small></div>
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
  const coinPct = Math.min(CAP.coin, sums.reduce((a, s) => a + bonusPct(s, 'coin'), 0)) + clanPct('coin');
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
  for (let k = 0; k < n; k++) feedN += feedDrop(m, true) + clanPct('feed');
  state.feed[feed.key] = (state.feed[feed.key] || 0) + feedN;
  const lines = units.map((u, k) => {
    const gain = Math.round(m.exp * n * (1 + (Math.min(CAP.exp, bonusPct(sums[k], 'exp')) + clanPct('exp')) / 100));
    const lv0 = u.lv;
    addExp(u, gain);
    return `<div><span>${u.name}</span><span>+${gain} EXP${u.lv > lv0 ? ` <span class="up">LV ${lv0}→${u.lv}!</span>` : ''}</span></div>`;
  });
  save();
  renderTop();
  sfx.done();
  const body = openSheet(`SWEEP ${m.id} · x${n}`, `<div class="loot">
      <div><span>ENERGI</span><b>${IC.bolt}-${m.cost * n}</b></div>
      <div><span>KOIN${coinPct ? ` · BONUS +${coinPct}%` : ''}</span><b>${IC.coin}+${coin}</b></div>
      ${sold ? `<div><span>GUDANG PENUH, AKSESORIS DIJUAL</span><b>${IC.coin}+${sold}</b></div>` : ''}
      ${feedLine(feed, feedN)}
      ${drops.map((id) => `<div class="drop" style="--c:${TC(ITEM[id].tier)}"><span>${ITEM[id].short} · ${TIER[ITEM[id].tier].label}</span><b>${SLOT_TITLE[ITEM[id].slot]}</b></div>`).join('')}
      ${lines.join('')}</div>
    <div class="actions"><button class="btn btn-ghost" data-back>OKE</button><button class="btn" data-again>SWEEP LAGI</button></div>`);
  clanSend('sweep', n, body);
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
  headshot: () => {
    if (!sfxGate('hs', 70)) return;
    beep(1980, 0.14, { type: 'triangle', vol: 0.085, slide: 420 });
    beep(3120, 0.11, { type: 'sine', vol: 0.06, at: 0.02 });
    W.thump(1.0, 1.45, 0.22);
  },
  parry: () => {
    if (!sfxGate('parry', 90)) return;
    beep(2400, 0.22, { type: 'sawtooth', vol: 0.06, slide: 850 });
    beep(1480, 0.18, { type: 'triangle', vol: 0.07, at: 0.03 });
    W.clank(1.2);
  },
  tech: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.09, { type: 'triangle', at: i * 0.055, vol: 0.045 })); },
  crate: () => { [659, 880, 1319].forEach((f, i) => beep(f, 0.1, { type: 'sine', at: i * 0.06, vol: 0.055 })); },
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
const loadTip = () => LOAD_TIPS[Math.floor(Math.random() * LOAD_TIPS.length)];
const LOAD_TIPS = [
  'Produksi 3-4 DRONE SCRAP di awal & upgrade ⛏ TAMBANG (tombol 7) biar ekonomi Scrap ngebut!',
  'Upgrade ⚔ SENJATA (8) & 🛡 ARMOR (9) di dalam perang — ARMOR langsung memulihkan 20% HP pasukan!',
  'Klik Kanan pada ikon antrean unit untuk BATAL & refund 100% Scrap.',
  'Bidik kepala musuh saat Take Over Ranged untuk HEADSHOT 2.2× + efek TING!',
  'Tahan Klik Kanan / E tepat sebelum serangan masuk untuk PARRY! (pantulkan peluru + 25% Ulti).',
  'Rebut Peti Suplai yang jatuh berparasut di tengah peta (+120 Scrap, +25% bonus saat Take Over!).',
  'Gunakan tombol Z/X/C/V untuk Stance (Garrison / Defend / Jaga Mid / Attack), dan H/M/F untuk lompat kamera!',
  'Unit grade S ke atas di Slot 1 Skuad menjadi ★ LEADER (+35% HP, +20% ATK, & Aura Komandan +10% ke pasukan sekitar).',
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
    auto: autoOn() && state.auto, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null,
  };
  go('tempur');
  bt = run;
  ld.hidden = true;
  runMission(run);
}

const liveUnits = (run) => run.units.filter((u) => !run.dead.has(u.id));
const lootCoin = (run, pct) => Math.max(1, Math.round(run.m.coin * pct));

// v3.5 STICK-WAR RTS CAMPAIGN: 1 epic continuous RTS battle per mission!
// Build Drone Scrap economy -> defend mines -> deploy Blueprint Deck + Ace SSS+ -> crush Enemy Base!
async function runMission(run) {
  const b = await rtsFight(run, { title: `MISI ${run.m.id} · ${run.m.name.toUpperCase()}` });
  if (bt !== run) return;
  finishRun(run, b);
}

// babak track: done / now / boss
const actTrack = (act) => Array.from({ length: ACTS }, (_, i) => {
  const n = i + 1, cls = n < act ? 'd' : n === act ? 'n' : '';
  return `<i class="${cls}${n === ACTS ? ' b' : ''}">${n === ACTS ? '☠' : n}</i>`;
}).join('');

// ---- v2.12 road: the squad marches to the next babak ----
// Places along the road per biome, one per babak; the last one is the boss's stronghold.
const PLACES = {
  orbit: ['Pintu Udara', 'Lorong Satelit', 'Dek Gravitasi', 'Ruang Kendali', 'Inti Gerhana'],
  concrete: ['Jalur Pasokan', 'Gudang Hanggar Timur', 'Pos Radar', 'Landasan Retak', 'Gerbang Benteng'],
  ruins: ['Jalan Raya Runtuh', 'Pasar Terbakar', 'Jembatan Patah', 'Stasiun Mati', 'Menara Puing'],
  snow: ['Lereng Beku', 'Danau Es', 'Hutan Pinus', 'Celah Gletser', 'Benteng Salju'],
  desert: ['Bukit Pasir', 'Pipa Minyak', 'Oasis Kering', 'Ngarai Merah', 'Pintu Pabrik'],
  jungle: ['Tepi Sungai', 'Kanopi Rapat', 'Kuil Lumut', 'Rawa Kabut', 'Sarang Gerhana'],
  neon: ['Jalan Layang', 'Distrik Iklan', 'Pasar Malam', 'Terowongan Data', 'Menara Pusat'],
  ash: ['Ladang Abu', 'Sungai Lava', 'Kaki Gunung', 'Pembangkit Kawah', 'Bibir Kawah'],
  toxic: ['Pagar Karantina', 'Kolam Limbah', 'Menara Pendingin', 'Bunker Bocor', 'Reaktor Inti'],
};
// Small things found on the road (babak 2+). Effects are applied when the walk starts.
const hpAll = (run, k) => { for (const u of liveUnits(run)) run.hp[u.id] = Math.max(1, Math.min(run.max[u.id], run.hp[u.id] + Math.round(run.max[u.id] * k))); };
const WALK_EV = [
  { col: '#ffd34a', ic: '¤', text: 'Nemu peti logistik musuh', fx: (run) => { const c = lootCoin(run, 0.06); run.loot.coin += c; return `${IC.coin}+${c}`; } },
  { col: '#57e08a', ic: '+', text: 'Bongkar bangkai mesin, ambil suku cadang', fx: (run) => { hpAll(run, 0.1); return 'SKUAD HP +10%'; } },
  { col: '#45e3ff', ic: '⚡', text: 'Sel energi nyangkut di reruntuhan', fx: (run) => { run.od = Math.min(OD_MAX, run.od + 15); return 'OVERDRIVE +15'; } },
  { col: '#ff5a5a', ic: '!', bad: true, text: 'Ranjau! Skuad keserempet ledakan', fx: (run) => { hpAll(run, -0.08); return 'SKUAD HP −8%'; } },
];
const roadLayer = (L, k) => `<div class="wk-l wk-${k}"><i style="background-image:url(${L[k]})"></i></div>`;
// ---- route pick before every babak (pick 1 of 3) ----
function routePick(run, act) {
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
  const track = actTrack(act);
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
      if (R.od) { run.od = Math.min(OD_MAX, run.od + R.od); toast(`OVERDRIVE +${R.od}`); }
      setTimeout(() => res(bt === run ? { key: x, w: fights[x] } : null), 450);
    };
    run.pick = () => res(null);
    box.querySelectorAll('[data-fork]').forEach((el) => { el.onclick = () => take(el.dataset.fork); });
    if (run.auto) setTimeout(() => take(autoK), 1800);
  });
}

// ---- v3.5 STICK-WAR RTS BATTLE SCENE ----
async function rtsFight(run, opts = {}) {
  const r = createRTS(run.m, run.units, { ...opts, auto: run.auto, spells: state.spells.deck.map((key) => ({ key, lv: state.spells.own[key] })) });
  run.b = r;
  run.dealt = r.dealt;
  setMode('front');
  const box = $('#bt-walk');
  box.onclick = null;
  const done = new Promise((res) => { run.endFight = res; });
  run.fv = createRTSView(box, r, {
    sfx: { ...btSfx, step: () => W.thump(0.25, 1.6, 0.12), coin: () => sfx.coin?.(), click: () => sfx.click() },
    speed: Math.min(2, run.speed),
    onQuit: quitSheet,
    onAuto: (on) => setAuto(run, on),
    onSpeed: (s) => { run.speed = s; state.btSpeed = s; save(); },
    onEnd: (res) => run.endFight?.(res),
  });
  await done;
  run.endFight = null;
  run.lost = r.lost;
  run.dealt = { ...r.dealt };
  return r;
}

function pickCard(run, kind) {
  const keys = drawCards(run.cards, kind);
  if (!keys.length) return Promise.resolve(null);
  const best = Math.max(...keys.map((k) => TIER[CARDS[k].tier].rank));
  const hurt = run.units.some((u) => !run.dead.has(u.id) && run.hp[u.id] < run.max[u.id] * 0.55);
  const autoKey = (hurt && keys.includes('fix'))
    ? 'fix'
    : keys.slice().sort((a, b) => TIER[CARDS[b].tier].rank - TIER[CARDS[a].tier].rank)[0];
  return new Promise((res) => {
    const body = openSheet(kind === 'mini' ? 'HADIAH SERGAPAN ELIT · KARTU LANGKA' : 'HADIAH POS INTEL · PILIH KARTU', `<p>Berlaku sampai misi ini selesai. Makin langka, makin OP.${run.auto ? ' <b style="color:#45e3ff">AUTO pilih dalam 2 dtk.</b>' : ''}</p>
      <div class="card-pick">${keys.map((k) => { const C = CARDS[k], T = TIER[C.tier]; return `<button class="cpk r${T.rank}" data-buff="${k}" style="--c:${T.color}"><small>${T.label}</small><b>${C.name}</b><span>${C.desc}</span></button>`; }).join('')}</div>`);
    sheetLocked = true;
    $('#sheet-x').style.visibility = 'hidden';
    if (best >= TIER.LEGENDA.rank) { const t = TIER[CARD_TIERS.find((x) => TIER[x].rank === best)]; fx.rarity(best, t.color, `KARTU ${t.label}!`, null); }
    let picked = false, timer = 0;
    const choose = (k) => {
      if (picked || bt !== run) return;
      picked = true;
      clearTimeout(timer);
      sfx.done();
      sheetLocked = false;
      $('#sheet-x').style.visibility = '';
      sheetClose = null;
      closeSheet();
      if (CARDS[k].instant) for (const u of liveUnits(run)) run.hp[u.id] = Math.min(run.max[u.id], run.hp[u.id] + Math.round(run.max[u.id] * 0.4));
      else run.cards.push(k);
      res(k);
    };
    body.querySelectorAll('[data-buff]').forEach((x) => {
      x.onclick = (ev) => { ev.stopPropagation(); choose(x.dataset.buff); };
    });
    if (run.auto) timer = setTimeout(() => { toast(`AUTO PILIH: ${CARDS[autoKey].name}`); choose(autoKey); }, 1800);
  });
}

// ---------------------------------------------------------------- damage meter + MVP (v2.0)
// every result sheet shows the same thing: what happened, what you got, what next
const resCard = (ico, val, label, col = '#e8f1f8') => `<div class="vc" style="--c:${col}"><i>${ico}</i><b>${val}</b><small>${label}</small></div>`;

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
let bossCache = null, bossErr = false;
function bossMe() {
  const w = weekId(), t = today();
  state.boss ??= {};
  const B = state.boss;
  if (B.week !== w) Object.assign(B, { week: w, dmg: 0, best: 0, got: {} });
  if (!B.day || t > B.day) Object.assign(B, { day: t, used: 0 }); // a clock moved back never refills
  return B;
}
const bossTickets = () => Math.max(0, BOSS.tickets - bossMe().used);
let bossAt = 0;
const BOSS_KEY = 'bmt.boss', BOSS_PAID = 'bmt.bossPaid';
// the home screen only shows the HP that is left: the last answer is good enough for three hours
try { const k = JSON.parse(localStorage.getItem(BOSS_KEY)); if (k?.c.week === weekId()) { bossCache = k.c; bossAt = k.at; } } catch { /* asked for below */ }
const keepBoss = (c) => { bossCache = c; bossAt = Date.now(); bossErr = false; localStorage.setItem(BOSS_KEY, JSON.stringify({ at: bossAt, c: { ...c, mine: 0, top: [] } })); };
async function refreshBoss() {
  if (!onlineReady()) return;
  try { keepBoss(await bossState(screen === 'boss')); } catch { bossErr = true; if (screen === 'boss') renderBoss(); return; } // the home screen shows no photos
  if (screen === 'boss') renderBoss();
  else if (screen === 'hangar') renderHangar();
}
function renderBoss() {
  const B = bossMe(), C = bossCache, has = squadUnits().length > 0, tk = bossTickets();
  const left = C ? Math.max(0, C.max - C.dmg) : null;
  const box = $('#boss-screen');
  const off = !onlineReady() || bossErr;
  const pct = C ? (left / C.max) * 100 : 100;
  const mine = C?.mine || 0;
  const top = C?.top || [], meIn = top.some((r) => r.user_id === myId());
  const row = (r, k) => `<div class="wb-row ${r.user_id === myId() ? 'me' : ''}"><i>${k + 1}</i>${avaHtml(r.name, r.avatar, 'lb-ava')}<b>${escH(r.name)}</b><em>${fmtBig(r.dmg)}</em><span class="wb-rbar"><u style="width:${top[0]?.dmg ? Math.max(3, (r.dmg / top[0].dmg) * 100).toFixed(1) : 0}%"></u></span></div>`;
  const pod = (r, k) => r ? `<div class="wb-pod p${k + 1} ${r.user_id === myId() ? 'me' : ''}"><small>#${k + 1}</small>${avaHtml(r.name, r.avatar, 'wb-pava')}<b>${escH(r.name)}</b><em>${fmtBig(r.dmg)}</em><span>${IC.gem}${bossTopGem(k + 1)}</span></div>`
    : `<div class="wb-pod p${k + 1} empty"><small>#${k + 1}</small><b>KOSONG</b><span>${IC.gem}${bossTopGem(k + 1)}</span></div>`;
  const board = off ? '<p class="wb-empty">Papan global lagi offline.</p>' : !C ? '<p class="wb-empty">MEMUAT...</p>'
    : `${top.length ? `<div class="wb-podium">${pod(top[1], 1)}${pod(top[0], 0)}${pod(top[2], 2)}</div>` : ''}
      <div class="wb-list">${top.slice(3).map((r, k) => row(r, k + 3)).join('') || (top.length ? '' : '<div class="wb-empty"><b>PAPAN MASIH KOSONG</b>Belum ada yang nyerang minggu ini.<br>Serang duluan, ambil posisi #1!</div>')}</div>
      ${!meIn ? `<div class="wb-row me pin"><i>${mine && C.rank ? `#${C.rank}` : '-'}</i>${avaHtml(cachedProfile()?.name || 'KAMU', myAvatar(), 'lb-ava')}<b>KAMU</b><em>${mine ? fmtBig(mine) : 'BELUM TERCATAT'}</em></div>` : ''}`;
  const lastT = BOSS_TIERS[BOSS_TIERS.length - 1].dmg;
  box.innerHTML = `<section class="bs-hero"><canvas class="px"></canvas>
      <div class="bs-hp"><div><b data-t></b><small>${C ? `${fmtBig(left)} / ${fmtBig(C.max)}` : off ? 'HP GLOBAL OFFLINE' : 'MEMUAT...'}${C && left <= 0 ? ' · TUMBANG!' : ''}</small></div><span><i style="width:${pct.toFixed(1)}%"></i></span></div>
      <p class="bs-note">Semua komandan ngeroyok satu bos. Reset tiap Senin 00:00 WIB.</p>
      <div class="bs-me"><div><small>DAMAGE KAMU</small><b>${fmtBig(B.dmg)}</b></div><div><small>PERINGKAT</small><b>${C && mine && C.rank ? `#${C.rank}` : '-'}</b></div><div><small>REKOR 1 SERANGAN</small><b>${fmtBig(B.best)}</b></div></div>
      <div class="bs-foot"><div class="wb-track"><span class="wb-line"><i style="width:${Math.min(100, (B.dmg / lastT) * 100).toFixed(1)}%"></i></span>${BOSS_TIERS.map((t, i) => {
        const ok = B.dmg >= t.dmg, got = B.got[i];
        return `<button class="wb-tier ${ok ? 'ok' : ''} ${got ? 'got' : ''}" data-wb-tier="${i}" ${ok && !got ? '' : 'disabled'}><b>${fmtBig(t.dmg)}</b><small>${IC.gem}${t.gem}</small><em>${got ? '✓' : ok ? 'AMBIL!' : ''}</em></button>`;
      }).join('')}</div>
      <button class="btn bs-go" data-wb-go ${has && tk ? '' : 'disabled'}>${!has ? 'RAKIT MESIN DULU' : tk ? 'SERANG!' : 'TIKET HABIS'}<small>${tk}/${BOSS.tickets} TIKET HARI INI</small></button></div>
    </section>
    <section class="panel wb-top"><h4>TOP DAMAGE<button class="wb-ref" data-wb-ref title="Muat ulang">⟳</button></h4>
      <small class="wb-prize">Bonus minggu depan · #1 ${IC.gem}100 · #2-3 ${IC.gem}60 · #4-10 ${IC.gem}30</small>
      ${board}</section>`;
  const ref = box.querySelector('[data-wb-ref]');
  if (ref) ref.onclick = () => { sfx.click(); ref.disabled = true; refreshBoss(); };
  drawScene(box.querySelector('canvas'), { biome: 'snow', w: 380, h: 250, ground: 0.72, cam: 1200, foes: [['boss', 0.68, 0.5]] });
  px(box.querySelector('[data-t]'), BOSS.name, { scale: 3, color: '#ffffff', maxWidth: 420 });
  box.querySelector('[data-wb-go]').onclick = () => { sfx.click(); startBoss(); };
  box.querySelectorAll('[data-wb-tier]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.wbTier), t = BOSS_TIERS[i], M = bossMe();
    if (M.got[i] || M.dmg < t.dmg) return;
    M.got[i] = true; state.diamond += t.gem; state.coin += t.coin;
    save(); renderTop(); sfx.done(); toast(`+${t.gem} DIAMOND · +${t.coin} KOIN`);
    renderBoss();
  }));
  const paid = `${myId()}|${weekId()}`; // finished weeks are only new once a week
  if (onlineReady() && cachedProfile() && localStorage.getItem(BOSS_PAID) !== paid) {
    localStorage.setItem(BOSS_PAID, paid);
    bossClaim().then((rows) => {
      if (!rows?.length) return;
      if (rows.some((r) => r.rank === 1)) state.titles = [...new Set([...(state.titles || []), 'boss1'])];
      const gem = rows.reduce((a, r) => a + bossTopGem(r.rank), 0);
      state.diamond += gem; save(true); renderTop();
      toast(`BONUS TOP 10 WORLD BOSS · +${gem} DIAMOND`);
    }).catch(() => localStorage.removeItem(BOSS_PAID));
  }
}
// ---------------------------------------------------------------- EVENT BOSS (v13)
// A machine from outer space drifts beside the ship; another one takes its place every Monday. Fought alone,
// as often as the player likes. Only a kill can drop a fragment: 10 of the same kind build that very machine.
// Three fixed strengths. `power` was measured: random squads on AUTO win about 9 of 10 fights from that squad power up,
// clearly less below it. Change foe / hp / scrap and it must be measured again.
const EVB = { time: 480, scrap: 200, trickle: 3 };
const EV_LV = [
  { name: 'NORMAL', power: 3000, foe: 1300, hp: 300000, drop: 0.05 },
  { name: 'SULIT', power: 15000, foe: 3500, hp: 700000, drop: 0.08 },
  { name: 'NERAKA', power: 28000, foe: 5500, hp: 1200000, drop: 0.12 },
];
const evLv = () => EV_LV[evState().lv] || EV_LV[0];
const eventAt = (add = 0) => { const n = EVENT_KEYS.length, w = Math.floor((Date.now() / 864e5 + 7 / 24 - 4) / 7) + 1 + add; return EVENTS[EVENT_KEYS[((w % n) + n) % n]]; };
const eventNow = () => eventAt(0);
function evState() {
  state.ev ??= { frag: {}, won: '', seen: '', loop: false }; // won: day of the last daily bonus
  return state.ev;
}
const fragOf = (k) => evState().frag[k] || 0;
const eventEnds = () => { const d = 7 - (Date.now() / 864e5 + 7 / 24 - 4) % 7; return d >= 1 ? `${Math.floor(d)} HARI ${Math.floor((d % 1) * 24)} JAM` : `${Math.max(1, Math.floor(d * 24))} JAM`; };
const eventBy = (k) => summarize(eventPicks(k), EVENTS[k].name, 1, null, { ev: k }).by;
function renderEvent() {
  const e = eventNow(), n = fragOf(e.key), has = squadUnits().length > 0, own = state.units.filter((u) => u.ev === e.key).length, loop = autoOn() && evState().loop;
  const box = $('#event-screen'), pwr = squadPower();
  box.style.setProperty('--c', e.col);
  box.innerHTML = `<section class="bs-hero ev-hero"><canvas class="px"></canvas>
      <div class="ev-hd"><span data-big></span><div data-t></div><small>${e.title}</small></div>
      <p class="bs-note">${e.blurb}</p>
      <div class="ev-lv">${EV_LV.map((L, i) => `<button class="${L === evLv() ? 'on' : ''} ${pwr >= L.power ? 'ok' : 'low'}" data-ev-lv="${i}" aria-pressed="${L === evLv()}"><b>${L.name}</b><small>SARAN POWER ${L.power}</small></button>`).join('')}</div>
      <div class="ev-info"><div><small>GANTI BOS DALAM</small><b>${eventEnds()}</b></div><div><small>PELUANG FRAGMENT</small><b>${Math.round(evLv().drop * 100)}% TIAP MENANG</b></div><div class="${pwr >= evLv().power ? 'ok' : 'low'}"><small>POWER SKUAD LU</small><b>${pwr}</b></div></div>
      <div class="ev-go"><button class="btn bs-go" data-ev-go ${has ? '' : 'disabled'}>${has ? 'SERANG!' : 'RAKIT MESIN DULU'}<small>WAKTU ${EVB.time / 60} MENIT · MAIN SEPUASNYA</small></button>
        <button class="ev-loop ${loop ? 'on' : ''}" data-ev-loop aria-pressed="${loop}">AUTO REPLAY<b>${!autoOn() ? 'KEKUNCI' : loop ? 'NYALA' : 'MATI'}</b></button></div>
    </section>
    <section class="panel ev-side">
      <div class="ev-tier">LIMITED EVENT</div>
      <div class="ev-robot ${n >= FRAG_NEED || own ? 'on' : ''}"><img alt="${e.name}" src="${portrait(eventBy(e.key), { size: 256 })}"></div>
      <div class="ev-frag"><b>FRAGMENT ${e.name}</b><em>${n}/${FRAG_NEED}</em><div>${Array.from({ length: FRAG_NEED }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>
      <button class="btn ev-make" data-ev-make="${e.key}" ${n >= FRAG_NEED ? '' : 'disabled'}>${n >= FRAG_NEED ? `SATUKAN JADI ${e.name}` : `KURANG ${FRAG_NEED - n} FRAGMENT`}</button>
      <div class="ev-next">${[1, 2].map((d) => { const x = eventAt(d), f = fragOf(x.key); return `<button data-ev-make="${x.key}" ${f >= FRAG_NEED ? '' : 'disabled'} style="--c:${x.col}"><img alt="" src="${portrait(eventBy(x.key), { size: 96 })}"><span><small>${d === 1 ? 'MINGGU DEPAN' : '2 MINGGU LAGI'}</small><b>${x.name}</b><em>${f >= FRAG_NEED ? 'SATUKAN!' : `${f}/${FRAG_NEED}`}</em></span></button>`; }).join('')}</div>
      <small class="ev-tip">Fragment ga hangus walau bosnya ganti.</small>
    </section>`;
  drawScene(box.querySelector('canvas'), { biome: 'orbit', w: 400, h: 250, ground: 0.84, cam: 1200, foes: [[`ev:${e.key}`, 0.7, 0.1]] });
  px(box.querySelector('[data-big]'), 'EVENT BOSS', { scale: 2, color: e.col });
  px(box.querySelector('[data-t]'), e.name, { scale: 4, color: '#ffffff', maxWidth: 420 });
  box.querySelector('[data-ev-go]').onclick = () => { sfx.click(); evRun = { n: 0, frag: 0 }; startEvent(); };
  box.querySelectorAll('[data-ev-lv]').forEach((b) => { b.onclick = () => { sfx.click(); evState().lv = Number(b.dataset.evLv); save(); renderEvent(); }; });
  box.querySelector('[data-ev-loop]').onclick = () => { sfx.click(); if (!autoOn()) return autoSheet(); evState().loop = !loop; save(); renderEvent(); };
  box.querySelectorAll('[data-ev-make]').forEach((b) => { b.onclick = () => makeEvent(b.dataset.evMake); });
}
function makeEvent(key) {
  const e = EVENTS[key], E = evState();
  if (fragOf(key) < FRAG_NEED) return;
  if (state.units.length >= unitMax()) return toast(`GARASI PENUH (${unitMax()}) · BUANG 1 MESIN DULU, FRAGMENT AMAN`);
  E.frag[key] -= FRAG_NEED;
  const unit = { id: 'u' + Date.now().toString(36), no: Math.max(0, ...state.units.map((u) => u.no)) + 1, name: e.name, picks: eventPicks(key), ev: key, lv: 1, exp: 0, rank: 0, sp: {}, accLv: {}, at: Date.now() };
  const si = state.slots.findIndex((id, k) => k < state.unlocked && !id);
  if (si >= 0) state.slots[si] = unit.id;
  state.units.push(unit); state.showcase = unit.id;
  save(); sfx.done();
  eventIntro(e, () => { go('card', unit.id); fx.rarity(6, e.col, 'LIMITED EVENT!', { x: gameW() / 2, y: gameH() / 2 }, `${e.name} · RAKITAN KOMPLIT`); });
}
let evRun = { n: 0, frag: 0 };                          // this AUTO REPLAY streak
async function startEvent(again = false) {
  const units = squadUnits();
  if (loading || !units.length || bt) return;
  const e = eventNow(), L = evLv();
  closeSheet();
  const m = { i: -3, id: 'EV', ch: 3, idx: 0, name: e.name, type: 'SERBU', kind: 'boss', foes: ['boss', 'brute', 'sniper'], enemy: L.foe, cost: 0, coin: 0, exp: 0, drop: 0, biome: 'orbit' };
  loading = true; music.play(null); sfx.explode?.();
  if (!again) await new Promise((res) => eventIntro(e, res));
  loading = false;
  const max = Object.fromEntries(units.map((u) => [u.id, combatStats(u, m.type).hpMax]));
  const run = {
    m, boss: true, ev: e.key, units, route: [], step: 0, choosing: false, atGoal: false,
    max, hp: { ...max }, dead: new Set(), od: 0, lost: 0, loot: { coin: 0, drop: 0 }, cards: [],
    auto: autoOn() && (state.auto || evState().loop), speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null,
  };
  go('tempur');
  bt = run; run.act = 1; run.evLv = L;
  const b = await rtsFight(run, { raid: { max: L.hp, hp: L.hp, name: e.name, ev: e.key, scrap: EVB.scrap, trickle: EVB.trickle, time: EVB.time }, title: 'EVENT BOSS' });
  if (bt !== run) return;
  finishEvent(run, b);
}
function finishEvent(run, b) {
  if (run.done) return;
  run.done = true;
  if (b && !run.dealt) { run.dealt = {}; for (const a of b.allies) if (!a.summon) run.dealt[a.uid] = b.dealt[a.id] || 0; }
  const e = EVENTS[run.ev], E = evState(), L = run.evLv, won = !!b?.win, k = won ? 1 : Math.max(0, Math.min(0.99, 1 - (b?.foeBase.hp ?? L.hp) / L.hp));
  const got = won && rand() < L.drop ? 1 : 0, first = won && E.won !== today();
  if (got) E.frag[run.ev] = fragOf(run.ev) + 1;
  if (first) E.won = today();
  evRun.n++; evRun.frag += got;
  // no ticket and no energy here, so a run pays little; the first win of the day pays the bonus
  const coin = Math.round((30 + 90 * k) * (1 + clanPct('eventCoin') / 100)) + (first ? 300 : 0), exp = Math.round(10 + 30 * k), gem = first ? 5 : 0;
  state.coin += coin; state.diamond += gem;
  run.units.map((u) => unitById(u.id)).filter(Boolean).forEach((u) => addExp(u, exp));
  save(); renderTop();
  const n = fragOf(run.ev);
  const body = openSheet(`${e.name} · ${L.name}`, `<div class="vic vic-one"><div class="result" data-res></div>
    <div class="ev-got ${got ? 'on' : ''}" style="--c:${e.col}"><i class="shard"></i><b>${got ? '+1 FRAGMENT!' : won ? 'FRAGMENT BELUM JATUH' : `HP BOS SISA ${Math.ceil((1 - k) * 100)}%`}</b><em>${n}/${FRAG_NEED}</em></div>
    <div class="vic-loot">${resCard(IC.coin, `+${coin}`, first ? 'KOIN · BONUS HARIAN' : 'KOIN', '#ffd34a')}${gem ? resCard(IC.gem, `+${gem}`, 'DIAMOND', '#5fe0ff') : ''}${resCard('EXP', `+${exp}`, 'TIAP MESIN', '#6fe39a')}</div>
    <p class="ev-again" data-loop></p>
    <div class="vic-foot"><button class="btn btn-ghost" data-ok>SELESAI</button><button class="btn" data-again>MAIN LAGI</button></div></div>`);
  if (won) clanSend('event', 1, body);
  px(body.querySelector('[data-res]'), won ? 'BOS TUMBANG!' : 'BOS KABUR', { scale: 4, color: won ? '#5bff9b' : e.col });
  sfx.done();
  if (got) fx.rarity(5, e.col, 'FRAGMENT!', null, `${e.name} ${n}/${FRAG_NEED}`);
  // AUTO REPLAY: goes on by itself after a win; a loss, a retreat or a full set of fragments stops it
  let timer = 0;
  const replay = () => { closeSheet(); if (screen === 'event') startEvent(true); };
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); replay(); };
  sheetClose = () => { clearInterval(timer); if (screen === 'tempur') go('event'); };
  if (!autoOn() || !E.loop || !won || n >= FRAG_NEED) return;
  let left = 5;
  const tick = () => {
    const el = body.querySelector('[data-loop]');
    if (!el || !sheetOpen()) return clearInterval(timer);
    if (left <= 0) return replay();
    el.innerHTML = `<b>MAIN LAGI DALAM ${left--}</b> · udah ${evRun.n}×, dapat ${evRun.frag} fragment`;
  };
  tick(); timer = setInterval(tick, 1000);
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
    auto: autoOn() && state.auto, speed: state.btSpeed || 1, target: null, resolve: null, pick: null, b: null,
  };
  go('tempur');
  bt = run;
  ld.hidden = true;
  const pool = C ? { max: C.max, hp: Math.max(1, C.max - C.dmg) } : { max: 20000000, hp: 20000000 };
  run.act = 1;
  const b = await rtsFight(run, { raid: { ...pool, name: BOSS.name }, title: 'WORLD BOSS' });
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
  units.forEach((u) => addExp(u, 80));
  save(); renderTop();
  const body = openSheet('WORLD BOSS · DAMAGE LU', `<div class="vic vic-one"><div class="result" data-res></div>
    <div class="vic-loot">${resCard('★', fmtBig(B.dmg), 'TOTAL MINGGU INI', '#ffd34a')}${resCard('EXP', '+80', 'TIAP MESIN', '#6fe39a')}${after > before ? resCard(IC.gem, `${after}/${BOSS_TIERS.length}`, 'HADIAH KEBUKA', '#5fe0ff') : ''}</div>
    <p class="note" data-wb-net>${onlineReady() ? 'MENGIRIM KE PAPAN GLOBAL...' : 'Main offline: damage cuma kecatat di HP ini.'}</p>
    <div class="vic-foot"><button class="btn" data-ok>LANJUT</button></div></div>`);
  if (dmg > 0) clanSend('boss', 1, body);
  px(body.querySelector('[data-res]'), fmtBig(dmg), { scale: 6, color: '#ff4d6a' });
  sfx.done();
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  sheetClose = () => { if (screen === 'tempur') go('boss'); };
  if (!onlineReady()) return;
  const net = body.querySelector('[data-wb-net]');
  (async () => {
    const p = await myProfile().catch(() => null);
    if (!p) { net.innerHTML = 'Bikin <b>nama komandan</b> dulu (menu PROFIL) biar damage masuk papan global.'; return; }
    keepBoss(await bossHit(dmg, missionPower(run.m))); if (screen === 'boss') renderBoss();
    net.textContent = 'TERCATAT DI PAPAN GLOBAL';
  })().catch((e) => { net.textContent = e?.status === 404 ? 'Papan global lagi offline. Damage kecatat di HP ini.' : errText(e); });
}

// ---- EXPEDITION (js/op): floors played from above with the player's own machines. The other operations stay on the RTS. ----
const expoOpen = () => clearedCount() >= EXPO.unlock;
const foeTag = (r) => `<span class="foe-rk" style="--c:${FOE_COL[r.g]}">${FOE_TIERS[r.g]}</span><span class="foe-lv">LV ${r.lv}</span>`;
const opTeam = (units, m) => units.map((u) => { const s = sumU(u), p = s.passive; return machineOf(u, s, p && p.what === 'power' && (!p.type || p.type === m.type) ? 1 + p.pct / 100 : 1); });
const EXPO_TIPS = [
  'Dash bikin lu kebal sebentar. Pakai pas peluru udah deket.',
  'HP nggak balik penuh tiap lantai. Cari SERVIS di ruangan bengkel.',
  'Skill ROLE mesin lu keluar sendiri pas musuh dateng.',
  'Pancing bos nyeruduk pilar. Kalau nabrak, dia kebuka dan damage lu naik.',
  'Tong merah bisa ditembak. Ledakannya kena musuh, tapi juga kena lu.',
  'Tier sama level musuh ada di atas kepalanya. Itu yang nentuin seberapa kuat dia.',
  'Garis merah tipis itu bidikan sniper. Geser sebelum garisnya tebel.',
  'Pintu yang ada panahnya berarti masih ada yang belum beres di sana.',
  'Buka peti bengkel: injek lempengan nomor 1, 2, 3 berurutan.',
];
async function opFight(run, op, { title }) {
  const team = opTeam(run.units, run.m), done = new Promise((res) => { run.endFight = res; });
  setMode('front');
  $('#bt-walk').onclick = null;
  run.fv = createPlay($('#bt-walk'), team, { ...op, syn: boons(team), lead: canLead(rtsProfile(run.units[0])), spells: spellsOf(state.spells.deck, state.spells.own) }, {
    title, rooms: PLACES[run.m.biome],
    auto: run.auto, speed: run.speed,
    sound: () => state.sound,
    blocked: () => sheetOpen() || !$('#dialog').hidden,
    onQuit: quitSheet,
    onAuto: (on) => setAuto(run, on),
    onSpeed: (v) => { run.speed = v; state.btSpeed = v; save(); },
    onEnd: () => run.endFight?.(),
  });
  const S = run.fv.S;
  const b = run.b = { S, get auto() { return run.fv.auto; }, get win() { return S.over === 'menang'; } };
  await done;
  run.endFight = null;
  run.lost = S.lost;
  run.dealt = { ...S.dealt };
  return b;
}
const expoHero = () => unitById(state.expo.hero) || squadUnits()[0] || state.units[0] || null;
const expoFrom = () => { const L = startsOf(state.expo.best); return L.includes(state.expo.from) ? state.expo.from : L[L.length - 1]; };
const expoDiff = (u, m) => { const k = sumU(u).power / (foePower(m) * 1.25); return k >= 1.6 ? ['MUDAH', '#5bff9b'] : k >= 1 ? ['SEIMBANG', '#ffd34a'] : ['BERAT', '#ff6b6b']; };
// the way up: every fifth floor of this stretch and the two after it, what waits there and how far it is
const expoGoal = (best) => (Math.floor(best / EXPO.step) + 1) * EXPO.step;
const relikLeft = () => RELIK.length - (state.expo.relik || []).length;
function expoPath(best) {
  const goal = expoGoal(best), from = goal - EXPO.step, L = [];
  for (let f = Math.max(5, from); f <= goal + EXPO.step * 2; f += 5) {
    const cp = f % EXPO.step === 0, ok = f <= best, rel = cp && !ok && (f - goal) / EXPO.step < relikLeft();
    if (!L.some((x) => x.now) && !ok) L.push({ now: true, html: `<li class="now"><b>${best + 1}</b><i></i><small>LU DI SINI</small></li>` });
    L.push({ html: `<li class="${ok ? 'ok' : ''} ${cp ? 'cp' : ''}"><b>${f}</b><i></i><small>${cp ? `CHECKPOINT${rel ? '<u>+1 CELESTIAL</u>' : ''}` : 'BOS<u>+1 AKSESORIS</u>'}</small></li>` });
  }
  return `<p class="cd-note"><b>JALUR LANTAI</b> · ${goal - best} lantai lagi ke <b>CHECKPOINT ${goal}</b>${relikLeft() ? ', pasti dapat 1 aksesoris CELESTIAL' : ''}</p>
      <div class="ex-bar"><i style="width:${((best % EXPO.step) / EXPO.step) * 100}%"></i></div><ol class="ex-path">${L.map((x) => x.html).join('')}</ol>`;
}
function renderExpo() {
  const box = $('#expo-screen'), best = state.expo.best, open = expoOpen(), hero = expoHero(), f = expoFrom(), m = floorOf(f), starts = startsOf(best), next = expoGoal(best), scroll = box.querySelector('.ex-pick')?.scrollLeft || 0;
  const [dl, dc] = hero ? expoDiff(hero, m) : ['-', '#c4d4e3'], units = state.units.map((u) => [u, sumU(u)]).sort((a, b) => b[1].power - a[1].power);
  box.innerHTML = `<section class="in-hero"><canvas class="px"></canvas>
      <div class="ex-who"><b>PILIH 1 MESIN BUAT MASUK</b><div class="ex-pick">${units.map(([u, s]) => `<button data-hero="${u.id}" class="${u === hero ? 'on' : ''}" aria-pressed="${u === hero}" aria-label="${escH(s.name)}"><img alt="" src="${portrait(s.by)}"><span>${gradeTag(s.grade)} LV${u.lv}</span></button>`).join('')}</div></div>
      <div class="in-num ex-num">${hero ? `<img class="ex-hero" alt="" src="${portrait(sumU(hero).by, { size: 256 })}">` : ''}
        <ul>${hero ? `<li><b>${escH(hero.name)}</b><span style="color:${dc}">POWER ${sumU(hero).power} · ${dl}</span></li>` : ''}<li><small>MUSUH LANTAI ${f}</small><span>${foeTag(foeRank(m))}</span></li><li><small>REKOR</small><span>${best ? `LANTAI ${best}` : '-'}</span></li></ul></div>
      <div class="ex-from"><small>MULAI DARI</small><div>${starts.map((n) => `<button data-from="${n}" class="${n === f ? 'on' : ''}" aria-pressed="${n === f}">LANTAI ${n}</button>`).join('')}<button class="no" disabled>LANTAI ${next + 1}<small>TEMBUS ${next} DULU</small></button></div></div>
      <button class="btn in-go" data-xstart ${open && hero ? '' : 'disabled'}>${!open ? `TERKUNCI · MENANG ${clearedCount()}/${EXPO.unlock} MISI` : hero ? 'MASUK EXPEDITION' : 'RAKIT MESIN DULU'}<small>${IC.bolt} ${EXPO.cost} · SEKALI BAYAR</small></button>
    </section>
    <section class="panel i2-col-r i2-tabbox"><div class="i2-tabpane">
      ${expoPath(best)}
      <p class="cd-note"><b>AKSESORIS CELESTIAL</b> · cuma ada di sini</p>
      <div class="ex-rel">${RELIK.map((r) => `<div class="${(state.expo.relik || []).includes(r.id) ? 'got' : ''}" style="--c:${TC(r.tier)}">${itemIco(r)}<b>${r.name}</b><small>${accText(r)}</small></div>`).join('')}</div>
      <p class="note">Tembus lantai 25, 50, 75, 100, 125 pertama kali = pasti dapat 1 yang belum punya. Bos tiap 5 lantai mulai lantai 10 juga punya peluang ${RELIK_P}%. Belum bisa dipakai di TURNAMEN.</p>
      <p class="cd-note"><b>ATURAN</b></p>
      <ul class="tips i2-rules-list">
        <li>Bayar petir <b>sekali pas masuk</b>, terus lanjut lantai demi lantai sampai mesin lu tumbang.</li>
        <li>Mesin tumbang = selesai. Hadiah dari lantai yang udah tembus <b>tetap punya lu</b>.</li>
        <li>Tiap <b>25 lantai</b> ada checkpoint otomatis. Masuk berikutnya bisa mulai dari situ.</li>
        <li>HP pulih ${EXPO.heal * 100}% tiap lantai tembus. Peningkatan kebawa sampai lu tumbang.</li>
        <li>Lantai baru: koin dan EXP penuh plus diamond. Lantai yang udah pernah tembus: ${EXPO.again * 100}%.</li>
        <li>Tiap <b>5 lantai</b> ada bos besar dan 1 aksesoris biasa.</li>
      </ul></div></section>`;
  drawScene(box.querySelector('canvas'), { biome: m.biome, w: 420, h: 330, ground: 0.44, cam: 700, foes: [['mini', 0.84, 0.1]] });
  box.querySelector('.ex-pick').scrollLeft = scroll;
  { const p = box.querySelector('.ex-path'), w = p.querySelector('.now'); p.scrollLeft = w.offsetLeft - p.offsetLeft - p.clientWidth * 0.3; }
  box.querySelector('[data-xstart]').onclick = () => { sfx.click(); startExpo(); };
  for (const b of box.querySelectorAll('[data-hero]')) b.onclick = () => { sfx.click(); state.expo.hero = b.dataset.hero; save(); renderExpo(); };
  for (const b of box.querySelectorAll('[data-from]')) b.onclick = () => { sfx.click(); state.expo.from = Number(b.dataset.from); save(); renderExpo(); };
}
async function startExpo() {
  const hero = expoHero(), from = expoFrom();
  if (loading || !expoOpen() || !hero) return;
  if (!spendEnergy(EXPO.cost)) { toast(`ENERGI KURANG · BUTUH ${EXPO.cost}`); return energySheet(); }
  endBattleScreen();
  save(); renderTop(); closeSheet();
  loading = true;
  const ld = $('#loading'), dur = state.fast ? 700 : 1300;
  $('#ld-kicker').textContent = 'EXPEDITION';
  $('#ld-name').textContent = `Lantai ${from}`;
  $('#ld-tip').textContent = `TIPS: ${EXPO_TIPS[Math.floor(Math.random() * EXPO_TIPS.length)]}`;
  ld.style.setProperty('--ld', `${dur / 1000}s`);
  ld.hidden = false;
  music.play(null);
  await sleep(dur);
  loading = false;
  const run = { m: floorOf(from), expo: from, from, best0: state.expo.best, units: [hero], auto: autoOn() && state.auto, speed: state.btSpeed || 1, b: null, got: { coin: 0, diamond: 0, exp: 0, items: [], floors: 0 } };
  go('tempur');
  bt = run;
  ld.hidden = true;
  for (let carry = null; ; run.expo++) {
    run.m = floorOf(run.expo);
    const b = await opFight(run, { ...floorRun(run.m, from), carry }, { title: `LANTAI ${run.expo}` });
    if (bt !== run) return;
    if (!b.win) break;
    carry = b.S.carry(); carry.hp = Math.min(1, carry.hp + EXPO.heal);
    const more = await expoRest(run, expoPay(run), carry);
    if (bt !== run) return;
    run.fv.destroy();
    if (!more) { run.home = true; break; }
  }
  finishExpo(run);
}
const RELIK_P = 4; // % at a big boss from floor 10 on
// what one cleared floor gives. Saved at once, so nothing is lost when the game closes
function expoPay(run) {
  const { m, expo: f, got } = run, first = f > state.expo.best, u = unitById(run.units[0].id), k = first ? 1 : EXPO.again, s = u && sumU(u);
  const coin = Math.round(m.coin * k * (1 + (Math.min(CAP.coin, s ? bonusPct(s, 'coin') : 0) + clanPct('expoCoin')) / 100)), exp = Math.round(m.exp * k * (1 + (Math.min(CAP.exp, s ? bonusPct(s, 'exp') : 0) + clanPct('expoExp')) / 100)), diamond = first ? m.firstDiamond : 0, items = [], relik = state.expo.relik ||= [];
  tickDaily(); opTick('win');
  let sold = 0;
  if (f % 5 === 0) { const id = openChest(first ? DROPS.good : DROPS.junk, 1, 0).ids[0]; if (state.inv.length < INV_MAX) state.inv.push({ uid: newUid(), id }); else sold = SCRAP[ITEM[id].tier]; items.push(ITEM[id]); }
  const need = RELIK.filter((r) => !relik.includes(r.id)), sure = first && f % EXPO.step === 0 && need.length;
  if (sure || (f >= 10 && f % 5 === 0 && Math.random() * 100 < RELIK_P)) { const L = need.length ? need : RELIK, r = L[Math.floor(Math.random() * L.length)]; state.inv.push({ uid: newUid(), id: r.id }); if (!relik.includes(r.id)) relik.push(r.id); items.push(r); } // never lost to a full storage
  if (first) { state.expo.best = f; if (f % EXPO.step === 0) state.expo.from = f + 1; }
  state.coin += coin + sold; state.diamond += diamond; if (u) addExp(u, exp);
  got.coin += coin + sold; got.diamond += diamond; got.exp += exp; got.items.push(...items); got.floors++;
  save(); renderTop();
  return { coin: coin + sold, exp, diamond, items, point: first && f % EXPO.step === 0 };
}
const itemCard = (it, n = 1) => resCard(itemIco(it), it.short, `${it.tier === 'CELESTIAL' ? 'AKSESORIS ' : `${SLOT_TITLE[it.slot]} · `}${TIER[it.tier].label}${n > 1 ? ` · X${n}` : ''}`, TC(it.tier));
const expoLoot = (g) => `${g.coin ? resCard(IC.coin, `+${g.coin}`, 'KOIN', '#ffd34a') : ''}${g.exp ? resCard('EXP', `+${g.exp}`, 'MESIN LU', '#6fe39a') : ''}${g.diamond ? resCard(IC.gem, `+${g.diamond}`, 'DIAMOND', '#5fe0ff') : ''}${[...new Set(g.items)].map((it) => itemCard(it, g.items.filter((x) => x === it).length)).join('')}`;
// between two floors: goes on by itself after a few seconds. true = down to the next floor, false = home
function expoRest(run, g, carry) {
  return new Promise((done) => {
    const f = run.expo, host = $('#bt-walk'), el = document.createElement('div'), big = g.items.some((it) => it.tier === 'CELESTIAL');
    el.className = 'rts op'; el.innerHTML = `<div class="op-pop ex-rest"><h1>LANTAI ${f} TEMBUS</h1>${g.point ? `<p class="ex-cp">CHECKPOINT KESIMPAN · nanti bisa mulai dari lantai ${f + 1}</p>` : ''}<div class="ex-loot loot">${expoLoot(g)}</div>
      <div class="ex-way"><div class="ex-bar"><i style="width:${((f % EXPO.step || (g.point ? 0 : EXPO.step)) / EXPO.step) * 100}%"></i></div><span>${expoGoal(f) - f} LANTAI LAGI KE CHECKPOINT ${expoGoal(f)}${f >= state.expo.best && relikLeft() ? ' · PASTI DAPAT 1 CELESTIAL' : ''}</span></div>
      <p>HP <b>${Math.round(carry.hp * 100)}%</b> · LANTAI ${f + 1} MUSUHNYA ${foeTag(foeRank(floorOf(f + 1)))}</p>
      <div class="ex-btn"><button class="btn btn-ghost" data-home>PULANG</button><button class="btn" data-next>LANTAI ${f + 1} <small data-left></small></button></div></div>`;
    host.replaceChildren(el);
    if (big) { fx.rarity(7, TC('CELESTIAL'), 'AKSESORIS CELESTIAL!', null); sfx.done(); }
    let left = big || g.point ? 9 : 5; const end = (v) => { clearInterval(t); run.pick = null; el.remove(); done(v); };
    const show = () => { el.querySelector('[data-left]').textContent = `JALAN SENDIRI ${left}`; }; show();
    const t = setInterval(() => { if (document.hidden || sheetOpen()) return; if (--left <= 0) end(true); else show(); }, 1000);
    run.pick = () => end(false); // the battle screen is being closed
    el.querySelector('[data-next]').onclick = () => { sfx.click(); end(true); };
    el.querySelector('[data-home]').onclick = () => { sfx.click(); end(false); };
    clanSend('expo', 1, el);
  });
}
function finishExpo(run) {
  if (run.done) return;
  run.done = true;
  const { got, from } = run, last = from + got.floors - 1, up = state.expo.best > run.best0;
  const body = openSheet('EXPEDITION SELESAI', `<div class="vic vic-one ${got.floors ? '' : 'lose'}"><div class="result" data-res></div>
    <p>${run.home ? 'Lu pulang dengan selamat.' : `Mesin lu tumbang di <b>lantai ${run.expo}</b>.`} ${got.floors ? `Tembus <b>${got.floors} lantai</b>${up ? `, <b>rekor baru</b>` : ''}.` : 'Naikin level atau aksesorisnya dulu, atau pakai mesin lain.'}</p>
    <div class="vic-loot ex-got">${expoLoot(got)}</div>
    <div class="vic-foot"><button class="btn btn-ghost" data-back>SELESAI</button><button class="btn" data-again>MASUK LAGI · LANTAI ${expoFrom()}<small>${IC.bolt} ${EXPO.cost}</small></button></div></div>`);
  px(body.querySelector('[data-res]'), got.floors ? `LANTAI ${last}` : 'GAGAL...', { scale: 5, color: got.floors ? '#ffd36b' : '#ff6b6b' });
  if (got.floors) sfx.done(); else sfx.lose();
  body.querySelector('[data-back]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-again]').onclick = () => { sfx.click(); sheetClose = null; startExpo(); };
  sheetClose = () => { if (screen === 'tempur') go('expo'); else if (screen === 'expo') renderExpo(); };
}
// AUTO (battles) is paid: the server says until when it is open (supabase/topup.sql: free time, then TOP UP). The button stays where it was, with a lock.
const AUTO_LOCK = true; // false = free for everybody
const autoEver = () => state.autoUntil > 4e12, autoOn = () => !AUTO_LOCK || !state.autoUntil || state.autoUntil > nowDate().getTime(); // 0 = the server has not answered yet, or has no topup.sql: open
const autoText = () => (autoEver() ? 'SELAMANYA' : `SAMPAI ${new Date(state.autoUntil).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()}`);
const showLock = () => document.documentElement.classList.toggle('no-auto', !autoOn());
function setPerks(p) { const t = Number(p?.auto_until) || 0; if (t && t !== state.autoUntil) { state.autoUntil = t; save(true); } showLock(); }
function setAuto(run, on) {
  if (on && !autoOn()) { showLock(); autoSheet(); return false; }
  run.auto = on; state.auto = on; save(); return true;
}
function autoSheet() {
  const b = openSheet('AUTO MASIH KEKUNCI', `<p><b>AUTO</b> bikin mesin lu tarung sendiri: beli unit, pilih kartu, sampai ngulang lawan Event Boss.</p>
    <p>Masa gratis lu udah abis. Buka lagi lewat <b>TOP UP</b>, bisa 30 hari atau selamanya. Tanpa AUTO semua mode tetap bisa dimainin sampai tamat.</p>
    <div class="actions"><button class="btn btn-ghost" data-stay>NANTI</button><button class="btn" data-code>LIHAT HARGA</button></div>`);
  b.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
  b.querySelector('[data-code]').onclick = () => { sfx.click(); topupSheet(); };
}
function quitSheet() {
  if (!bt || bt.done) return;
  sfx.click();
  if (bt.serbu) {
    const run = bt, ib = openSheet('MUNDUR DARI SERBUAN?', `<p>Damage yang udah masuk <b>tetap dihitung</b> (${nf(run.dmg)}). Jatah serbu tetap kepakai.</p>
      <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>MUNDUR</button></div>`);
    ib.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
    ib.querySelector('[data-flee]').onclick = () => { keepRaid({ id: run.serbu, dmg: run.dmg, res: run.res, at: Date.now(), t0: run.t0 }); go('clan'); finishSerbu(run, { score: run.dmg, res: run.res }); }; // written down first: the clan screen sends what it finds
    return;
  }
  if (bt.boss) {
    const run = bt;
    const ib = openSheet(run.ev ? 'MUNDUR DARI EVENT BOSS?' : 'MUNDUR DARI RAID?', `<p>Damage yang udah masuk <b>tetap dihitung</b> (${fmtBig(run.b?.dealtAll || 0)}).${run.ev ? ' Tapi fragment cuma bisa jatuh kalau bosnya kalah.' : ' Tiket tetap kepakai.'}</p>
      <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>MUNDUR</button></div>`);
    ib.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
    ib.querySelector('[data-flee]').onclick = () => { const b = run.b; if (run.ev) { go('event'); finishEvent(run, b); return; } go('boss'); finishBoss(run, b); };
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
  if (bt.expo) {
    const run = bt, ib = openSheet('PULANG SEKARANG?', `<p>Lantai ${run.expo} belum tembus, jadi nggak dihitung. Hadiah dari <b>${run.got.floors} lantai</b> yang udah tembus tetap punya lu. Mau masuk lagi harus bayar ${EXPO.cost} petir.</p>
      <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>PULANG</button></div>`);
    ib.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
    ib.querySelector('[data-flee]').onclick = () => { run.home = true; go('expo'); finishExpo(run); };
    return;
  }
  const body = openSheet('KABUR DARI MISI?', `<p>Kalau kabur, misi dihitung gagal: <b>${bt.m.cost} energi hangus</b>, loot rute hilang, dan tidak dapat hadiah apa pun.</p>
    <div class="actions"><button class="btn btn-ghost" data-stay>LANJUT</button><button class="btn" data-flee>KABUR</button></div>`);
  body.querySelector('[data-stay]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-flee]').onclick = () => { sfx.lose(); go('misi'); };
}

function endBattleScreen() {
  if (!bt) return;
  const run = bt;
  bt = null;
  run.fv?.destroy();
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

// v5.1 RTS stars: win, ally base HP >= 70%, cleared within 3:00 (180s).
// Every star is one spin of the reward wheel.
const STAR_RTS_FAST = 180;
function finishRun(run, b) {
  const { m } = run;
  run.done = true;
  const units = run.units.map((u) => unitById(u.id)).filter(Boolean);
  const win = !!b?.win;
  const baseHpOk = win && (!b?.allyBase || (b.allyBase.hp / Math.max(1, b.allyBase.hpMax)) >= 0.7);
  const fast = win && b.t <= STAR_RTS_FAST;
  const stars = win ? 1 + (baseHpOk ? 1 : 0) + (fast ? 1 : 0) : 0;
  const first = win && !state.stars[m.id];
  const sums = units.map(sumU);
  tickDaily();
  let coin = 0, diamond = 0, daily = 0, drop = null, sold = 0, loot = 0;
  const coinPct = Math.min(CAP.coin, sums.reduce((a, s) => a + bonusPct(s, 'coin'), 0)) + clanPct('coin');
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
    for (const k of freshOf(m)) state.seen['f_' + k] = true;
  }
  state.coin += coin;
  state.diamond += diamond;
  const feed = feedOfCh(m.ch), feedN = feedDrop(m, win) + (win ? clanPct('feed') : 0);
  state.feed[feed.key] = (state.feed[feed.key] || 0) + feedN;
  const gains = [];
  units.forEach((u, k) => {
    const expPct = Math.min(CAP.exp, bonusPct(sums[k], 'exp')) + clanPct('exp');
    const gain = Math.round((win ? m.exp : m.exp * 0.3) * (1 + expPct / 100));
    addExp(u, gain);
    gains.push(gain);
  });
  const unlockHint = state.unlocked < SLOTS && first && clearedCount() === SLOT_UNLOCK[state.unlocked].need;
  save();
  renderTop();

  const d = drop && ITEM[drop];
  const conds = [['MENANG', win], ['MARKAS ≥ 70%', baseHpOk], ['≤ 3 MENIT', fast]];
  const exp = gains.length ? (Math.min(...gains) === Math.max(...gains) ? `+${gains[0]}` : `+${Math.min(...gains)}-${Math.max(...gains)}`) : '';
  const body = openSheet(`MISI ${m.id} · ${m.name.toUpperCase()}`, `<div class="vic ${win ? '' : 'lose'}">
    <div class="vic-head"><div class="result" data-res></div>
      ${win ? `<div class="vic-stars">${conds.map(([t, ok]) => `<span class="${ok ? 'on' : ''}"><b>★</b>${ok ? '' : t}</span>`).join('')}</div>`
    : `<p>${b && b.allyBase && b.allyBase.hp > 0 ? 'Waktu habis.' : 'Markas kita hancur.'} Naikin level, aksesoris, atau formasi skuad, terus coba lagi.</p>`}</div>
    ${first ? closing(m.id) : ''}
    <div class="vic-main"><div class="vic-left">
      <div class="vic-loot" data-loot>
        ${coin ? resCard(IC.coin, `+${coin}`, 'KOIN', '#ffd34a') : ''}
        ${diamond ? resCard(IC.gem, `+${diamond}`, 'DIAMOND', '#5fe0ff') : ''}
        ${exp ? resCard('EXP', exp, 'TIAP MESIN', '#6fe39a') : ''}
        ${feedN ? resCard(`<img class="px-img" alt="" src="${feedIcon(feed.key, 2)}">`, `x${feedN}`, feed.name) : ''}
        ${d ? resCard('★', d.short, `${SLOT_TITLE[d.slot]} · ${TIER[d.tier].label}${sold ? ` · DIJUAL +${sold}` : ''}`, TC(d.tier)) : ''}
      </div>
    </div>
    ${win ? `<div class="vic-wheel"><div class="vic-box"><canvas class="px" data-rw></canvas><i></i></div></div>` : ''}</div>
    <div class="vic-foot"><button class="btn btn-ghost" data-back>KE MISI</button><button class="btn ${win ? 'btn-ghost' : ''}" data-again>ULANGI <small>${IC.bolt} ${m.cost}</small></button>${win ? '<button class="btn" data-rw-spin></button>' : ''}</div></div>`);
  if (win) clanSend('misi', 1, body);
  px(body.querySelector('[data-res]'), win ? 'MENANG!' : 'GAGAL...', { scale: 5, color: win ? '#5bff9b' : '#ff6b6b' });
  if (win) { sfx.done(); if (d) fx.rarity(TIER[d.tier].rank, TC(d.tier), d.short, null); } else sfx.lose();
  // ---- reward wheel ----
  let spins = stars;
  const rows = PRIZE.map((p) => ({ ...p, w: p.key === 'good' && (run.elites || 0) >= 2 ? p.w * 2 : p.w }));
  const prize = (k) => {
    if (k === 'coin') { const c = Math.round(m.coin * 0.5); state.coin += c; return [IC.coin, `+${c}`, 'KOIN', '#ffd34a']; }
    if (k === 'gem') { state.diamond += WHEEL_GEM; return [IC.gem, `+${WHEEL_GEM}`, 'DIAMOND', '#5fe0ff']; }
    if (k === 'energy') { const e = Math.max(2, Math.round(m.cost / 2)); state.energy += e; return [IC.bolt, `+${e}`, 'ENERGI', '#ffd34a']; }
    const id = openChest(k === 'good' ? DROPS.good : DROPS.junk, 1, 0).ids[0], it = ITEM[id], s = stash(id);
    return ['★', it.short, `${SLOT_TITLE[it.slot]} · ${TIER[it.tier].label}${s ? ` · DIJUAL +${s}` : ''}`, TC(it.tier)];
  };
  const got = (c) => { const L = body.querySelector('[data-loot]'); L.insertAdjacentHTML('beforeend', resCard(...c)); L.lastElementChild.classList.add('new'); L.lastElementChild.scrollIntoView({ block: 'nearest' }); };
  const spinBtn = body.querySelector('[data-rw-spin]');
  const showLeft = () => {
    if (!spinBtn) return;
    spinBtn.disabled = !spins;
    spinBtn.hidden = !spins;
    spinBtn.textContent = `PUTAR HADIAH ${spins}×`;
  };
  let wheel = null, busy = false;
  if (spinBtn) {
    wheel = createWheel(body.querySelector('[data-rw]'), { onTick: (i, sp) => { if (sp) beep(820 + (i % 3) * 90, 0.02, { vol: 0.015 }); } });
    wheel.resize(150);
    wheel.setItems(rows.map((r) => ({ id: r.key, short: r.short, tier: 'KELAS', w: r.w, fill: r.fill, ink: r.col })), 0);
    wheel.setHub('');
    showLeft();
    spinBtn.onclick = async () => {
      if (busy || !spins) return;
      busy = true; spins--; spinBtn.disabled = true; sfx.click();
      body.querySelector('.vic').classList.add('spin'); // the wheel only shows up once it is asked for
      const i = rollWeighted(rows);
      await wheel.spinTo(i, state.fast ? 900 : 2200);
      const won = prize(rows[i].key);
      sfx.land?.(2); got(won); save(); renderTop();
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

// ---------------------------------------------------------------- CLAN (js/clan.js, supabase/clan.sql)
let clanS = null, clanAt = 0, clanTab = null, clanSel = 0, clanMove = false, clanT = 0, clanSeq = 0, clanOld = false, clanDue = 0;
const clanOpen = () => missionsOf(1).every((m) => state.stars[m.id] > 0);
const clanLeft = () => Math.max(0, clanS.left_s - (Date.now() - clanAt) / 1000);
function clanPct(what) { return state.clan && state.clan.wk === warWeek() ? bonusOf(state.clan.bonus, what) : 0; }
function clanShow(s) { // a fresh answer of the server
  clanS = s; clanAt = Date.now(); clanOld = false; if (s.left_s > 0) clanDue = 0;
  const c = s.me ? { wk: s.wk, bonus: s.me.bonus } : null;
  if (JSON.stringify(c) !== JSON.stringify(state.clan)) { state.clan = c; save(); renderTop(); }
  renderProf(); clanStage();
}
const clanStale = () => !clanS || clanOld || Date.now() - clanAt > 6e4 || clanLeft() <= 0; // the answer of the last minute is good enough, unless a game of mine gave points since
function clanStage() { const k = cachedProfile()?.clan; hangar?.setClan?.(CLANS[k] ? { key: k, col: CLANS[k].col, src: clanArt(k) } : null); }
clanStage();
async function clanSync() { clanShow(await clanState()); }
// a finished game gives its points to the land picked on the war map; one line about it goes into the result sheet
const clanDone = { day: 0, kinds: new Set() }; // quotas that are used up today: the server is not asked again (EXPEDITION sends one per floor)
async function clanSend(kind, n, body) {
  if (!onlineReady() || !cachedProfile()?.clan) return;
  const day = Math.floor((Date.now() + 10 * 36e5) / 864e5); // the war day, like warWeek()
  if (clanDone.day !== day) { clanDone.day = day; clanDone.kinds.clear(); }
  if (clanDone.kinds.has(kind) || clanDone.kinds.has('all')) return;
  const el = Object.assign(document.createElement('p'), { className: 'cl-hit', textContent: 'POIN CLAN...' });
  (body.querySelector('.vic-foot') || body.querySelector('.loot'))?.before(el);
  try {
    const r = await clanHit(kind, n); if (r.pts) clanOld = true;
    if (r.today >= DAY_MAX) clanDone.kinds.add('all'); else if (!r.pts) clanDone.kinds.add(kind);
    el.innerHTML = `${clanMark(cachedProfile())}${r.pts ? `<b>+${r.pts} POIN CLAN</b> ${LANDS[r.land].name} · ` : ''}${r.today >= DAY_MAX ? `JATAH HARI INI PENUH ${DAY_MAX}/${DAY_MAX}` : r.pts ? `${r.today}/${DAY_MAX}` : 'JATAH MODE INI HABIS BUAT HARI INI'}`;
    if (state.clan?.wk !== warWeek()) clanSync().catch(() => {});
  } catch (e) { el.textContent = `POIN CLAN GAGAL MASUK: ${errText(e)}`; }
}
// prizes of finished war weeks; done once the sheet is closed
async function clanPrizes() {
  await clanSync();
  const got = await clanClaim();
  if (!got.length) return;
  const dia = got.reduce((a, g) => a + CLAN_PRIZE[g.place], 0), win = got.find((g) => g.place === 1);
  state.diamond += dia; save(true); renderTop();
  await clanSync().catch(() => {}); // a champion's wreath is given together with the prize
  await new Promise((done) => {
    const top = win || got[got.length - 1], body = openSheet('HADIAH PERANG CLAN', `<div class="cl-prize" style="--c:${CLANS[top.clan].col}"><img src="${clanArt(top.clan)}" alt=""><div class="result" data-res></div>
      <div class="loot">${got.map((g) => `<div><span>${CLANS[g.clan].name} · PERINGKAT ${g.place} · LU NYUMBANG ${g.pts}</span><b>${IC.gem}+${CLAN_PRIZE[g.place]}</b></div>`).join('')}</div>${isJuara(cachedProfile()) ? '<p class="note">Bingkai juara kepasang di foto profil lu selama seminggu.</p>' : ''}</div>
      <div class="actions"><button class="btn" data-ok>MANTAP</button></div>`, done);
    px(body.querySelector('[data-res]'), win ? 'CLAN LU JUARA!' : `+${dia}`, { scale: win ? 4 : 6, color: win ? '#ffd36b' : '#45e3ff' });
    sfx.done(); fx.rarity(4, CLANS[top.clan].col, `+${dia} DIAMOND`, null);
    body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  });
}
async function renderClan(refresh = true) {
  const box = $('#clan-screen'), seq = ++clanSeq;
  clearInterval(clanT);
  if (!onlineReady()) { $('#clan-tabs').hidden = true; box.innerHTML = '<p class="cl-msg">Fitur online belum aktif.</p>'; return; }
  if (!clanS) { $('#clan-tabs').hidden = true; box.innerHTML = '<p class="cl-msg">MEMUAT CLAN...</p>'; }
  if (refresh || !clanS) {
    if (clanS) paintClan(box);
    try { if (!(await haveName())) return; await clanSync(); await loadMap(); } catch (e) {
      if (seq === clanSeq && screen === 'clan' && (!clanS || !clanS.lands)) { box.innerHTML = `<p class="cl-msg">${e.status === 404 ? 'Clan belum dibuka di server.' : escH(errText(e))}</p><button class="btn" data-cl-again>COBA LAGI</button>`; box.querySelector('[data-cl-again]').onclick = () => { sfx.click(); renderClan(); }; }
      return;
    }
    if (seq !== clanSeq || screen !== 'clan') return;
  }
  paintClan(box);
}
function paintClan(box) {
  clanTab ||= clanS.day === 7 || (clanS.day <= 2 && warSeen() !== lastWar()) ? 'besar' : clanLocked() ? 'markas' : 'perang'; // what counts today
  const pick = !clanS.me || clanMove, tab = pick ? 'pilih' : clanTab;
  if (tab === 'besar' && box.dataset.tab === tab && box.querySelector('.pb-play')) return; // a refresh does not stop the show
  document.body.classList.remove('war-play');
  clearInterval(clanT);
  $('#clan-tabs').hidden = pick;
  $$('#clan-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.cl === tab));
  if (tab === 'chat' && box.dataset.tab === 'chat' && box.querySelector('[data-chat-list]')) return; // a refresh leaves a half written message alone
  box.dataset.tab = tab;
  if (tab === 'pilih') clanPickView(box); else if (tab === 'perang') clanWarView(box); else if (tab === 'markas') serbuView(box); else if (tab === 'pasukan') serbuView(box, 'pasukan'); else if (tab === 'besar') warView(box); else if (tab === 'anggota') clanTeamView(box);
  else mountChat(box, box.querySelector('[data-chat-in]')?.value || '', { key: 'clan', get: clanChatFetch, send: clanSay, report: clanReport });
}
$('#clan-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-cl]'); if (b) { sfx.click(); clanTab = b.dataset.cl; renderClan(clanTab !== 'chat' && clanStale()); } });
function clanPickView(box) {
  const open = clanOpen(), mine = clanS.me?.clan;
  box.innerHTML = `<div class="cl-hd"><div><b>${mine ? 'PINDAH CLAN' : 'PILIH CLAN LU'}</b><small>${open ? 'Habis milih, lu baru bisa pindah setelah 14 hari.' : `Tamatin Bab 1 dulu buat masuk clan (${missionsOf(1).filter((m) => state.stars[m.id] > 0).length}/${missionsOf(1).length} misi).`}</small></div>${mine ? '<button class="u-act ghost" data-cl-back>BATAL</button>' : open ? '' : '<button class="u-act" data-go="misi">MAIN KAMPANYE</button>'}</div>
    <div class="cl-pick">${CLAN_KEYS.map((k) => { const c = CLANS[k], s = clanS.clans[k]; return `<button class="cl-card" data-cl-join="${k}" style="--c:${c.col}" ${k === mine ? 'disabled' : ''}><img src="${clanArt(k)}" alt=""><b>${c.name}</b><p>${c.motto}</p><small>${s.members} ANGGOTA · ${clanS.lands.filter((l) => l.clan === k).length} WILAYAH</small><i>${k === mine ? 'CLAN LU' : open ? 'GABUNG' : 'TERKUNCI'}</i></button>`; }).join('')}</div>`;
  box.querySelector('[data-cl-back]')?.addEventListener('click', () => { sfx.click(); clanMove = false; paintClan(box); });
  box.querySelectorAll('[data-cl-join]').forEach((b) => { b.onclick = () => { sfx.click(); if (!open) { toast('TAMATIN BAB 1 DULU'); return; } clanAsk(b.dataset.clJoin); }; });
}
function clanAsk(k) {
  const c = CLANS[k], body = openSheet(`GABUNG ${c.name}?`, `<div class="cl-prize" style="--c:${c.col}"><img src="${clanArt(k)}" alt=""><p>${c.lore}</p><p class="note">Lu nggak bisa pindah clan selama <b>14 hari</b>. Poin yang udah disumbang tetap punya clan lama.</p><p class="note" data-err></p></div>
    <div class="actions"><button class="btn btn-ghost" data-no>NANTI</button><button class="btn" data-ok>GABUNG</button></div>`);
  body.querySelector('[data-no]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-ok]').onclick = async (e) => {
    const ok = e.currentTarget; ok.disabled = true; sfx.click();
    try { clanShow(await clanJoin(k)); armyS = null; clanMove = false; clanTab = 'perang'; clanSel = 0; closeSheet(); sfx.done(); fx.rarity(5, c.col, c.name, null, 'SELAMAT DATANG, KOMANDAN'); if (screen === 'clan') renderClan(); }
    catch (er) { ok.disabled = false; body.querySelector('[data-err]').textContent = errText(er); }
  };
}
const clanClock = () => { const s = Math.floor(clanLeft()); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
function clanWarView(box) {
  const me = clanS.me, C = CLANS[me.clan], shut = clanLocked(); clanSel ||= me.land;
  if (shut) for (const l of clanS.lands) l.score = {}; // nothing changes hands until Monday's war
  box.innerHTML = `<div class="cl-war"><div class="cl-left"><div class="cl-rank">${[...CLAN_KEYS].sort((a, b) => clanS.lands.filter((l) => l.clan === b).length - clanS.lands.filter((l) => l.clan === a).length).map((k) => `<span class="${k === me.clan ? 'me' : ''}" style="--c:${CLANS[k].col}"><img src="${clanArt(`${k}-s`)}" alt=""><b>${clanS.lands.filter((l) => l.clan === k).length}</b><small>${CLANS[k].name}</small></span>`).join('')}</div>
      <div class="cl-mapbox"><div class="cl-map"><canvas class="px" data-cl-cv></canvas>${clanS.lands.map((l) => { const L = LANDS[l.land]; return `<button class="cl-land" data-land="${l.land}" style="left:${L.at[0] / 4.8}%;top:${L.at[1] / 2.7}%;--c:${CLANS[l.clan].col}"><img src="${clanArt(`w${l.land}`)}" alt=""><b><img src="${clanArt(`${l.clan}-s`)}" alt="">${L.name}</b></button>`; }).join('')}</div></div></div>
    <aside class="cl-side"><div class="cl-time" style="--c:${C.col}">${shut ? `<small>WILAYAH DIKUNCI SAMPAI MINGGU 21.00</small><button class="u-act" data-cl-siege>${clanS.day === 7 ? 'PERANG BESAR' : 'SERBU MARKAS'}</button>` : `<small>HARI ${clanS.day}/7 · REBUTAN BERIKUTNYA</small><b data-cl-clock>${clanClock()}</b>`}</div>
      <div class="cl-info" data-cl-info></div>
      <div class="cl-me"><div class="pf-bar"><span>POIN HARI INI</span><b>${me.today}/${DAY_MAX}</b><i style="--p:${me.today}%"></i></div><button class="u-act ghost" data-cl-help>CARA MAIN</button></div></aside></div>`;
  const map = box.querySelector('.cl-map'), cv = box.querySelector('[data-cl-cv]');
  const show = () => {
    paintMap(cv, clanS.lands, clanSel);
    map.querySelectorAll('[data-land]').forEach((b) => { b.classList.toggle('on', Number(b.dataset.land) === clanSel); b.classList.toggle('aim', Number(b.dataset.land) === clanS.me.land); });
    const l = clanS.lands[clanSel - 1], L = LANDS[clanSel], own = CLANS[l.clan], mine = l.clan === me.clan, aim = clanSel === clanS.me.land, w = leader(l), max = Math.max(1, ...Object.values(l.score));
    box.querySelector('[data-cl-info]').innerHTML = `<div class="cl-ih" style="--c:${own.col}"><img src="${clanArt(`w${clanSel}`)}" alt=""><div><b>${L.name}</b><small>DIPEGANG ${own.name}</small></div></div>
      <p class="cl-give">${L.say}</p>
      <div class="cl-bars">${CLAN_KEYS.map((k) => `<div style="--c:${CLANS[k].col}"><img src="${clanArt(`${k}-s`)}" alt="${CLANS[k].name}"><i><u style="width:${((l.score[k] || 0) / max) * 100}%"></u></i><b>${l.score[k] || 0}</b></div>`).join('')}</div>
      <p class="cl-say">${shut ? `Wilayah ini nambah damage serbu ${own.name} <b>+${LAND_PCT}%</b>.` : w === l.clan ? (l.score[l.clan] ? 'Masih aman di tangan pemiliknya.' : 'Belum ada yang nyerang hari ini.') : `<b style="color:${CLANS[w].col}">${CLANS[w].name}</b> lagi unggul, jam 21.00 pindah tangan.`}</p>
      <button class="btn cl-aim" data-cl-aim ${aim || shut ? 'disabled' : ''}>${shut ? 'DIKUNCI' : aim ? (mine ? 'LAGI LU JAGA' : 'LAGI LU SERANG') : mine ? 'JAGA WILAYAH INI' : 'SERANG WILAYAH INI'}</button>`;
    box.querySelector('[data-cl-aim]').onclick = async (e) => {
      const b = e.currentTarget, land = clanSel; b.disabled = true; sfx.click();
      try { await clanAim(land); clanS.me.land = land; toast(`POIN LU SEKARANG MASUK KE ${LANDS[land].name}`); } catch (er) { toast(errText(er).toUpperCase()); }
      if (box.contains(cv)) show();
    };
  };
  map.onclick = (e) => {
    const r = map.getBoundingClientRect(), b = e.target.closest('[data-land]'), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const id = b ? Number(b.dataset.land) : ORI.forced ? landAt(y, 1 - x) : landAt(x, y); // forced: the page itself is turned
    if (id) { sfx.click(); clanSel = id; show(); }
  };
  box.querySelector('[data-cl-help]').onclick = () => { sfx.click(); clanHelp(); };
  box.querySelector('[data-cl-siege]')?.addEventListener('click', () => { sfx.click(); clanTab = clanS.day === 7 ? 'besar' : 'markas'; paintClan(box); });
  if (shut) { loadMap().then(() => { if (box.contains(cv)) show(); }, () => {}); return; }
  loadMap().then(() => { if (box.contains(cv)) show(); }, () => {});
  let n = 0;
  clanT = setInterval(() => {
    const el = box.querySelector('[data-cl-clock]');
    if (screen !== 'clan' || !el) return clearInterval(clanT);
    el.textContent = clanClock();
    if (++n % 600 === 0 && !document.hidden && !away()) return renderClan();
    if (clanLeft() <= 0 && !document.hidden) { // 21.00: not every phone in the same second
      if (!clanDue) clanDue = Date.now() + Math.random() * 15000;
      else if (Date.now() > clanDue) { clanDue = Date.now() + 15000 + Math.random() * 15000; renderClan(); }
    }
  }, 1000);
}
function clanTeamView(box) {
  const me = clanS.me, C = CLANS[me.clan], s = clanS.clans[me.clan], days = Math.ceil(me.move_s / 86400), id = myId();
  box.innerHTML = `<div class="cl-team"><section class="cl-crest" style="--c:${C.col}"><img src="${clanArt(me.clan)}" alt=""><b>${C.name}</b><p>${C.lore}</p>
      <div class="cl-st"><span><b>${s.members}</b>ANGGOTA</span><span><b>${s.week}</b>POIN MINGGU INI</span><span><b>×${s.mult}</b>PENGALI</span></div>
      <h3>BONUS MINGGU INI</h3><p class="cl-bon">${me.bonus.length ? me.bonus.map((l) => `<span><img src="${clanArt(`w${l}`)}" alt="">${LANDS[l].say}</span>`).join('') : 'Belum ada. Wilayah yang dipegang Minggu malam ngasih bonus seminggu penuh ke clan lu.'}</p>
      <button class="u-act ghost" data-cl-move ${days ? 'disabled' : ''}>${days ? `BISA PINDAH ${days} HARI LAGI` : 'PINDAH CLAN'}</button></section>
    <section class="cl-list"><h3>PENYUMBANG TERATAS MINGGU INI</h3><div class="lb">${clanS.top.map((r, i) => `<div class="lb-row ${i < 3 ? `top t${i + 1}` : ''} ${r.user_id === id ? 'me' : ''}"><i>${i + 1}</i>${badgeHtml(r, r.name, 'lb-ava', 0.45)}<b>${clanMark(r)}${escH(r.name)} ${titleHtml(r.title)}</b><em>${r.pts}</em></div>`).join('') || '<small>Belum ada yang nyumbang. Menangin satu misi, langsung masuk sini.</small>'}</div>
      <p class="note">Poin lu minggu ini <b>${me.week}</b>. ${me.week >= CLAN_NEED ? 'Lu udah berhak dapat hadiah.' : `Butuh ${CLAN_NEED} poin buat dapat hadiah.`}</p>
      ${clanS.last ? `<h3>HASIL MINGGU LALU</h3><div class="cl-last">${clanS.last.map((x) => `<span style="--c:${CLANS[x.clan].col}"><i>${x.place}</i><img src="${clanArt(`${x.clan}-s`)}" alt="">${CLANS[x.clan].name}<b>${x.lands}</b></span>`).join('')}</div>` : ''}</section></div>`;
  badgesIn(box);
  box.querySelector('[data-cl-move]').onclick = () => { sfx.click(); clanMove = true; paintClan(box); };
  const s0 = clanS; if (s0.top.some((r) => r.avatar === undefined)) withFaces(s0.top).then(() => { if (clanS === s0 && screen === 'clan' && box.dataset.tab === 'anggota') clanTeamView(box); }); // photos only for who looks at them
}
function clanHelp() {
  openSheet('CARA MAIN PERANG CLAN', `<ol class="cl-how"><li><b>Pilih satu wilayah di peta.</b> Punya clan lain berarti lu nyerang, punya clan sendiri berarti lu jaga.</li>
    <li><b>Main kayak biasa.</b> Tiap menang, poinnya otomatis masuk ke wilayah itu: misi 10, Expedition 12, World Boss 15, Infinite sampai 25, sweep 5, Event Boss 4. Maksimal ${DAY_MAX} poin per hari.</li>
    <li><b>Jam 21.00 WIB dihitung.</b> Clan dengan poin terbanyak di wilayah itu yang megang. Kalau seri, pemiliknya tetap.</li>
    <li><b>Pasang 1 robot buat jaga clan.</b> Dia ngejaga markas pas diserbu, terus ikut PERANG BESAR. Robotnya tetap punya lu dan tetap bisa lu pakai. Boleh diganti sampai Jumat 21.00, habis itu dikunci sampai perangnya selesai.</li>
    <li><b>Jumat 21.00 sampai Sabtu 21.00: SERBU MARKAS.</b> Lu dapat ${RAIDS} serbuan. Tiap serbuan skuad lu 3 duel lawan robot jaga musuh, terus semuanya nembak markas bareng. Tiap robot jaga lu berhasil nahan serangan, lu dapat ${JAGA_COIN} koin, maksimal ${JAGA_MAX}× seminggu. Jam 19.00 sampai 21.00 damage dobel, tiap wilayah clan lu nambah ${LAND_PCT}%.</li>
    <li><b>Minggu 20.00: PERANG BESAR.</b> Robot jaga semua clan tarung satu lawan satu di panggung, lengkap sama auranya: barisan ringan, sedang, terus berat. Tiap barisan yang menang ngebolongin markas musuh. Dua barisan menang, lanjut ke final. Markas yang masih utuh nambah HP robot sampai 20%.</li>
    <li><b>Jumlah robot tiap clan disamain, paling banyak 24.</b> Yang paling rajin nyumbang poin didahuluin. Slot yang kosong diisi ROBOT CLAN, robot standar yang kekuatannya setara robot pemain.</li></ol>
    <div class="loot">${CLAN_PRIZE.slice(1).map((d, i) => `<div><span>PERINGKAT ${i + 1}${i ? '' : ' · PLUS BINGKAI JUARA SEMINGGU'}</span><b>${IC.gem}+${d}</b></div>`).join('')}</div>
    <p class="note">Hadiah cuma buat yang nyumbang minimal ${CLAN_NEED} poin minggu itu. Poin tiap clan dikali pengali sesuai jumlah pemain aktifnya, jadi clan kecil tetap bisa menang.</p>`);
}

// ---- SERBU MARKAS (js/serbu.js, supabase/serbu.sql): asked for when the tab is opened and after an attack, never on a timer
let serbuS = null, serbuAt = 0, serbuOld = false, serbuRun = false; // Old: ask again next time; Run: an attack is on, its result is not "left behind"
const clanLocked = () => clanS.day >= 6; // Friday 21:00 to Sunday 21:00
const nf = (n) => Math.round(n).toLocaleString('id-ID');
const lalu = (s) => (s < 60 ? 'baru aja' : s < 3600 ? `${Math.floor(s / 60)} mnt` : s < 86400 ? `${Math.floor(s / 3600)} jam` : `${Math.floor(s / 86400)} hari`);
const serbuClock = (k = 'left_s') => { const s = Math.max(0, Math.floor(serbuS[k] - (Date.now() - serbuAt) / 1000)), d = Math.floor(s / 86400); return `${d ? `${d}H ` : ''}${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const refused = (e) => e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status); // the server said no; anything else is a hiccup and the result is sent again
async function serbuSync() {
  const lost = lostRaid();
  if (!lost && !serbuOld && serbuS && Date.now() - serbuAt < 6e4 && serbuS.left_s * 1000 > Date.now() - serbuAt) return; // a minute old at most: switching tabs costs nothing
  if (lost && !serbuRun && Date.now() - (lost.t0 || 0) > 15500) await serbuEnd(lost).then(() => keepRaid(null), (e) => { if (refused(e)) keepRaid(null); });
  serbuS = await serbuState(); serbuAt = Date.now(); serbuOld = false;
  const L = serbuS.guard; // the own guard survived attacks: that is paid
  if (L?.held) {
    const had = state.jagaPaid?.wk === L.wk ? state.jagaPaid.n : 0, now = Math.min(JAGA_MAX, L.held);
    if (now > had) { state.jagaPaid = { wk: L.wk, n: now }; state.coin += (now - had) * JAGA_COIN; save(true); renderTop(); toast(`ROBOT LU NAHAN ${now - had} SERANGAN · +${(now - had) * JAGA_COIN} KOIN`); }
  }
  // the guard has grown since: tell the server once
  const g = L && !serbuS.lock && unitById(state.guardId);
  if (g) { const now = guardOf(g); if (JSON.stringify(sorted(now)) !== JSON.stringify(sorted(serbuS.guard.unit))) { await serbuGuard(now, sumU(g).power); serbuS.guard.unit = now; } }
}
const sorted = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, sorted(o[k])])) : o);
async function serbuView(box, tab = 'markas') {
  const draw = tab === 'pasukan' ? armyPaint : serbuPaint;
  if (serbuS) draw(box); else box.innerHTML = '<p class="cl-msg">MEMUAT MARKAS...</p>';
  try { await serbuSync(); } catch (e) {
    if (!serbuS && box.dataset.tab === tab) box.innerHTML = `<p class="cl-msg">${e.status === 404 ? 'Serbu markas belum dibuka di server.' : escH(errText(e))}</p>`;
    return;
  }
  if (screen === 'clan' && box.dataset.tab === tab) draw(box);
}
// choosing the guard: the strongest machine is offered first
function lendPick(after) {
  if (serbuS.lock && serbuS.guard) return toast('PASUKAN DIKUNCI SAMPAI PERANG BESAR');
  if (!state.units.length) return toast('RAKIT MESIN DULU');
  pickSheet('PILIH ROBOT JAGA CLAN · PALING KUAT DI DEPAN', [...state.units].sort((a, b) => sumU(b).power - sumU(a).power), async (id) => {
    const u = unitById(id);
    try { await serbuGuard(guardOf(u), sumU(u).power); state.guardId = id; save(); armyS = null; toast(`${u.name} SEKARANG JAGA CLAN`); serbuS.guard = { held: 0, met: 0, wk: null, log: [], ...serbuS.guard, unit: guardOf(u) }; if (screen === 'clan') after(); } catch (e) { toast(errText(e).toUpperCase()); }
  });
}
// what happened to the own guard in the last siege
const jagaNow = (g) => (g.now ? g : { ...g, met: 0, held: 0, log: [], bot: null }); // older than the siege on the screen: over and paid
const jagaOwn = (g) => (g.now && g.bot === g.unit.name ? g : { met: 0, held: 0 }); // what this very machine did, not the one before it
function jagaReport(after) {
  const S = serbuS, G = jagaNow(S.guard), gs = summarizeGuard(G.unit), col = CLANS[clanS.me.clan].col;
  const body = openSheet('LAPORAN ROBOT JAGA', `<div class="jg" style="--c:${col}"><div class="pk-mine"><img src="${portrait(gs.by)}" alt=""><i data-g="${gs.grade}"></i><b>${escH(G.unit.name)}</b><button class="u-act" data-ganti ${S.lock ? 'disabled' : ''}>${S.lock ? 'DIKUNCI' : 'GANTI ROBOT'}</button></div>
    <div><div class="jg-n"><span><b>${G.met}×</b>DISERANG</span><span><b>${G.held}×</b>NAHAN</span><span><b>+${nf(Math.min(JAGA_MAX, G.held) * JAGA_COIN)}</b>KOIN</span></div>
      ${(G.log || []).map((x) => `<p class="${x.r === 2 ? 'ok' : ''}"><span><b style="color:${CLANS[x.c].col}">${escH(x.n)}</b> <small>${CLANS[x.c].name} · ${lalu(x.s)}</small></span><em>${x.r === 2 ? 'DITAHAN' : 'TUMBANG'}</em></p>`).join('') || `<p><span>${S.open ? 'Belum ada yang nyerang robot lu.' : 'Robot lu diserang pas SERBU MARKAS, Jumat 21.00 sampai Sabtu 21.00.'}</span></p>`}
      ${G.bot && G.bot !== G.unit.name ? `<p class="note">Waktu itu yang jaga <b>${escH(G.bot)}</b>.</p>` : ''}<p class="note">Tiap serangan yang ditahan dapat ${JAGA_COIN} koin, maksimal ${JAGA_MAX}× seminggu.</p></div></div>`);
  gradesIn(body, 3); body.querySelector('[data-ganti]').onclick = () => { sfx.click(); lendPick(after); };
}
// the guards of the clan; kept for 10 minutes
let armyS = null, armyAt = 0, armyQ = null;
async function armyLoad() {
  if (armyQ) return armyQ; // asked for already
  if (!armyS || Date.now() - armyAt > 6e5) { armyQ = armyGet().finally(() => { armyQ = null; }); return armyQ; }
  return armyS;
}
async function armyGet() {
  const r = await pasukanState(); armyS = { n: r.n, list: r.list.map((x) => ({ ...x, unit: cleanUnit(x.unit, `jaga-${x.u}`) })).filter((x) => x.unit) }; armyAt = Date.now();
  return armyS;
}
const armyCard = (x) => { const s = sumU(x.unit); return `<img src="${portrait(s.by)}" alt=""><i data-g="${s.grade}"></i>`; };
const gradesIn = (el, scale = 2) => el.querySelectorAll('[data-g]').forEach((q) => px(q, gradeTag(q.dataset.g), { scale, color: GRADE_COLOR[q.dataset.g] }));
// a guard on its own stage, with the aura of its grade
function armyShow(x) {
  const s = sumU(x.unit), col = CLANS[clanS.me.clan].col;
  const body = openSheet('PANGGUNG PASUKAN', `<div class="pk-show" style="--c:${col}"><canvas></canvas><div><i data-g="${s.grade}"></i><h3>${escH(x.unit.name)}</h3><p>Dirakit <b>${x.u === myId() ? 'LU' : escH(x.n)}</b></p>
    <dl><dt>POWER</dt><dd>${nf(x.p)}</dd><dt>LEVEL</dt><dd>${x.unit.lv}</dd><dt>KELAS</dt><dd>${s.by.kelas.name}</dd>${s.by.role ? `<dt>ROLE</dt><dd style="color:${ROLES[s.by.role.key]?.col || '#fff'}">${s.by.role.name}</dd>` : ''}<dt>NAHAN SERANGAN</dt><dd>${x.k || 0}×</dd></dl></div></div>`);
  gradesIn(body, 4); playShow(body.querySelector('canvas'), s, col);
}
async function armyPaint(box) {
  clearInterval(clanT);
  const C = CLANS[clanS.me.clan], S = serbuS, G = S.guard?.unit, gs = G && summarizeGuard(G), best = [...state.units].sort((a, b) => sumU(b).power - sumU(a).power)[0];
  box.innerHTML = `<div class="cl-war"><section class="pk-army" style="--c:${C.col}"><h3><img src="${clanArt(`${clanS.me.clan}-s`)}" alt="">PASUKAN ${C.name}<small data-n></small></h3><div class="pk-list"><p class="cl-msg">MANGGIL PASUKAN...</p></div></section>
    <aside class="cl-side"><div class="cl-time" style="--c:${C.col}"><small>${S.lock ? 'PERANG BESAR DALAM' : S.day >= 5 ? 'PERANG BERIKUTNYA DALAM' : 'BISA DIGANTI SAMPAI JUMAT 21.00'}</small><b data-cl-clock>${serbuClock(S.lock || S.day >= 5 ? 'war_s' : 'left_s')}</b></div>
      <div class="pk-mine" style="--c:${C.col}">${G ? `<img src="${portrait(gs.by)}" alt=""><small>ROBOT JAGA LU</small><b>${escH(G.name)}</b><p>Diserang <b>${jagaOwn(S.guard).met}×</b> · Nahan <b>${jagaOwn(S.guard).held}×</b></p>` : `<b>LU BELUM MASANG ROBOT JAGA</b><p>${best ? `Paling OP punya lu: <b>${escH(best.name)}</b>, power ${nf(sumU(best).power)}.` : 'Rakit mesin dulu.'} Robotnya tetap bisa lu pakai.</p>`}
        ${G ? `<span><button class="u-act" data-lapor>LAPORAN</button>${S.lock ? '' : '<button class="u-act ghost" data-lend>GANTI</button>'}</span>` : '<button class="btn" data-lend>PASANG ROBOT JAGA</button>'}</div>
      <p class="pk-tip">Robot-robot ini <b>ngejaga markas</b> pas diserbu, terus turun di <b>PERANG BESAR</b>. Tiap robot lu nahan serangan, lu dapat <b>${JAGA_COIN} koin</b>.</p>
      <div class="cl-me one"><button class="u-act ghost" data-cl-help>CARA MAIN</button></div></aside></div>`;
  box.querySelector('[data-cl-help]').onclick = () => { sfx.click(); clanHelp(); };
  box.querySelector('[data-lend]')?.addEventListener('click', () => { sfx.click(); lendPick(() => paintClan(box)); });
  box.querySelector('[data-lapor]')?.addEventListener('click', () => { sfx.click(); jagaReport(() => paintClan(box)); });
  clanT = setInterval(() => { const el = box.querySelector('[data-cl-clock]'); if (screen !== 'clan' || !el) return clearInterval(clanT); el.textContent = serbuClock(S.lock || S.day >= 5 ? 'war_s' : 'left_s'); }, 1000);
  const list = box.querySelector('.pk-list');
  try {
    const A = await armyLoad(); if (!list.isConnected) return;
    const id = myId(); box.querySelector('[data-n]').textContent = `${A.n} ROBOT${A.n > A.list.length ? ` · ${A.list.length} TERKUAT` : ''}`;
    list.innerHTML = A.list.map((x, i) => `<button class="pk-bot ${x.u === id ? 'me' : ''}" data-bot="${i}">${armyCard(x)}<b>${escH(x.unit.name)}</b><span>${x.u === id ? 'PUNYA LU' : escH(x.n)}</span><small>POWER ${nf(x.p)}${x.k ? ` · NAHAN ${x.k}×` : ''}</small></button>`).join('') || '<p class="cl-msg">Belum ada yang masang robot jaga. Jadi yang pertama!</p>';
    gradesIn(list);
    list.querySelectorAll('[data-bot]').forEach((b) => { b.onclick = () => { sfx.click(); armyShow(A.list[+b.dataset.bot]); }; }); // not data-show: that one puts a machine on display in the hangar
  } catch (e) { if (list.isConnected) list.innerHTML = `<p class="cl-msg">${escH(errText(e))}</p>`; }
}
// ---- PERANG BESAR (js/perang.js): one answer per week, kept on the phone
const WARKEY = 'bmt.perang', SEENKEY = 'bmt.perangLihat';
let warS = null, warQ = 0;
const warSeen = () => localStorage.getItem(SEENKEY), lastWar = () => new Date(Date.parse(clanS.wk) - 7 * 864e5).toISOString().slice(0, 10);
async function warSync() {
  try { warS ||= JSON.parse(localStorage.getItem(WARKEY)); } catch { warS = null; }
  if (Date.now() < warQ) return;
  const r = await perangState(warS?.wk || null);
  if (r.v) { warS = { wk: r.wk, v: r.v }; try { localStorage.setItem(WARKEY, JSON.stringify(warS)); } catch { /* no room: asked again next time */ } } else if (!r.wk) warS = null;
  warQ = Date.now() + Math.min(6e5, Math.max(3000, serbuS.war_s * 1000 - (Date.now() - serbuAt) + 1500)); // asked again when the next war is due, or in ten minutes
}
async function warView(box) {
  if (box.querySelector('.pb-play')) return;
  if (serbuS && (warS || Date.now() < warQ)) warPaint(box); else box.innerHTML = '<p class="cl-msg">MEMUAT PERANG...</p>';
  try { await serbuSync(); await warSync(); } catch (e) { if (box.dataset.tab === 'besar' && !box.querySelector('.pb, .pb-play')) box.innerHTML = `<p class="cl-msg">${e.status === 404 ? 'Perang besar belum dibuka di server.' : escH(errText(e))}</p>`; return; }
  if (screen === 'clan' && box.dataset.tab === 'besar' && !box.querySelector('.pb-play')) warPaint(box);
}
function warPaint(box) {
  clearInterval(clanT);
  const S = serbuS, me = clanS.me.clan, W = warS, V = W?.v, seen = W && warSeen() === W.wk, B = S.day >= 5 && S.base, soon = S.war_s - (Date.now() - serbuAt) / 1000, name = cachedProfile()?.name;
  const order = [V?.m.findIndex((m, i) => i < 2 && (m.a === me || m.b === me)), 3], side = (k, won, win) => `<span class="${win ? 'win' : ''}" style="--c:${CLANS[k].col}"><img src="${clanArt(`${k}-s`)}" alt="">${CLANS[k].name}<b>${won ?? ''}</b></span>`;
  const match = (i) => { const m = V.m[i], T = seen && tally(V, m).won, hide = !seen && i > 1; return `<button class="pb-m ${i === 3 ? 'fin' : ''}" data-m="${i}" ${hide ? 'disabled' : ''}><small>${ROUND[i]}</small>${hide ? '<span class="q">? VS ?</span>' : side(m.a, T?.[0], T && m.w === m.a) + side(m.b, T?.[1], T && m.w === m.b)}<em>${hide ? 'TONTON DARI AWAL' : 'TONTON ▶'}</em></button>`; };
  let champ = '';
  if (seen) {
    const k = V.place[0], ko = new Map(); V.m.forEach((m) => tally(V, m).ko.forEach((n, i) => { const f = V.f[i]; if (f.k) ko.set(`${f.c}|${f.n}`, (ko.get(`${f.c}|${f.n}`) || 0) + n); }));
    const mv = V.mvp && V.f[V.mvp.i], ms = mv && warSum(V.mvp.i), mine = V.f.find((f) => f.k && f.n === name); // names are unique; the clan may have changed since
    champ = `<div class="pb-ch" style="--c:${CLANS[k].col}"><img src="${clanArt(k)}" alt=""><span><small>JUARA PERANG BESAR</small><b>${CLANS[k].name}</b></span></div>
      ${mv ? `<div class="pb-mvp">${ms ? `<img src="${portrait(ms.by)}" alt="">` : ''}<span><small>MVP · ${V.mvp.ko} ROBOT TUMBANG</small><b>${escH(mv.n)}</b><small>${escH(mv.m)} · <u style="color:${CLANS[mv.c].col}">${CLANS[mv.c].name}</u></small></span></div>` : ''}
      <p class="pk-tip">${mine ? `Robot lu <b>${escH(mine.m)}</b> numbangin <b>${ko.get(`${mine.c}|${name}`) || 0}</b> lawan.` : 'Robot lu nggak ikut perang ini. Pasang robot jaga sebelum Jumat 21.00 biar ikut minggu depan.'}</p>`;
  }
  const pre = `<div class="pb-pre"><h3>${V ? 'PERANG BERIKUTNYA' : 'PERANG BESAR PERTAMA'}</h3><ol><li><b>Pasang robot jaga</b>, pilih yang paling OP.</li><li><b>Sabtu serbu markas.</b> Markas yang utuh nambah HP pasukan.</li><li><b>Minggu 20.00</b> semua robot turun. Lu tinggal nonton.</li></ol>
      ${B ? `<div class="pb-buff">${CLAN_KEYS.map((k) => `<span style="--c:${CLANS[k].col}"><img src="${clanArt(`${k}-s`)}" alt="">HP +${Math.round((B[k].hp / B[k].max) * 20)}%</span>`).join('')}</div>` : ''}</div>`;
  box.innerHTML = `<div class="cl-war pb">${V ? `<section class="pb-br"><div class="pb-row">${match(0)}${match(1)}</div><div class="pb-row">${seen ? match(2) : ''}${match(3)}</div>${seen ? '' : '<div class="pb-go"><button class="btn" data-all>TONTON PERANG BESAR</button><button class="u-act ghost" data-res>LANGSUNG HASIL</button></div>'}</section>` : `<section class="pb-br">${pre}</section>`}
    <aside class="cl-side"><div class="cl-time" style="--c:${CLANS[me].col}"><small>PERANG ${V ? 'BERIKUTNYA' : 'MULAI'} DALAM</small><b data-cl-clock>${serbuClock('war_s')}</b></div>
      ${V ? (seen ? champ : `<div class="pb-pre"><h3>PERANGNYA UDAH SELESAI!</h3><p>${V.f.filter((f) => f.k).length} robot dari 4 clan udah tarung. Tonton dulu, hasilnya masih dirahasiain.</p></div>`) : ''}
      ${S.guard ? '' : '<button class="btn" data-lend>PASANG ROBOT JAGA</button>'}<div class="cl-me one"><button class="u-act ghost" data-cl-help>CARA MAIN</button></div></aside></div>`;
  box.querySelector('[data-cl-help]').onclick = () => { sfx.click(); clanHelp(); };
  box.querySelector('[data-lend]')?.addEventListener('click', () => { sfx.click(); lendPick(() => paintClan(box)); });
  const done = () => { localStorage.setItem(SEENKEY, W.wk); };
  box.querySelector('[data-res]')?.addEventListener('click', () => { sfx.click(); done(); warPaint(box); });
  box.querySelector('[data-all]')?.addEventListener('click', () => { sfx.click(); warPlay(box, order, done); });
  box.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { sfx.click(); if (seen) warPlay(box, [+b.dataset.m]); else warPlay(box, order, done); }; });
  clanT = setInterval(() => { const el = box.querySelector('[data-cl-clock]'); if (screen !== 'clan' || !el) return clearInterval(clanT); el.textContent = serbuClock('war_s'); if (soon > 0 && serbuS.war_s * 1000 < Date.now() - serbuAt - 2500) { clearInterval(clanT); serbuOld = true; warQ = 0; setTimeout(() => { if (screen === 'clan' && box.dataset.tab === 'besar') warView(box); }, Math.random() * 8000); } }, 1000);
}
const warSums = new Map(); // looks of the machines in the war
function warSum(i, W = warS) {
  const key = `${W.wk}|${i}`;
  if (!warSums.has(key)) { const f = W.v.f[i], u = cleanUnit({ name: f.m, picks: f.k || robotPicks(i % 7), lv: 1, acc: f.x?.acc, ev: f.x?.ev }, `perang-${i}`) || cleanUnit({ name: f.m, picks: robotPicks(i % 7), lv: 1 }, `perang-${i}`); warSums.set(key, u && Object.assign(summarize(u.picks, u.name, 1, u.acc, u), { unit: u })); }
  return warSums.get(key);
}
function warPlay(box, list, done, W = warS) { // W: the war it started with, also when a newer one comes in meanwhile
  clearInterval(clanT);
  document.body.classList.add('war-play');
  const over = (quit) => { document.body.classList.remove('war-play'); if (screen !== 'clan' || box.dataset.tab !== 'besar') return; if (!quit && list.length > 1) return warPlay(box, list.slice(1), done, W); if (!quit) done?.(); if (serbuS.war_s * 1000 <= Date.now() - serbuAt) { serbuOld = true; warQ = 0; } warPaint(box); if (Date.now() >= warQ) warView(box); }; // the next war came due during the show: ask for it
  playWar(box, W.v, list[0], { me: cachedProfile()?.name, sum: (i) => warSum(i, W), sfx: aduSfx, onEnd: () => over(), onQuit: () => { sfx.click(); over(true); } });
}
function serbuPaint(box) {
  clearInterval(clanT);
  const S = serbuS, me = clanS.me.clan, B = S.base, left = Math.max(0, RAIDS - S.used), G = S.guard?.unit, gs = G && summarizeGuard(G);
  const clk = !S.open && S.lock ? 'war_s' : 'left_s', rank = [...CLAN_KEYS].sort((a, b) => (a === me ? -1 : b === me ? 1 : 0));
  const act = (k) => { const b = B?.[k]; return k === me ? '<em>MARKAS LU</em>' : b && b.hp <= 0 ? '<em class="dead">JEBOL</em>' : S.open ? `<button class="btn" data-sb="${k}" ${left ? '' : 'disabled'}>SERBU</button>` : ''; };
  box.innerHTML = `<div class="cl-war"><div class="sb-grid">${rank.map((k) => { const b = B?.[k], C = CLANS[k]; return `<div class="sb-card ${k === me ? 'me' : ''}" style="--c:${C.col}"><canvas class="px" width="286" height="206" data-sb-cv="${k}"></canvas>
      <b class="sb-n"><img src="${clanArt(`${k}-s`)}" alt="">${C.name}</b>${b?.nilai != null ? `<i class="sb-v">NILAI ${b.nilai}</i>` : ''}
      <div class="sb-ft"><div class="sb-hp"><u style="width:${b ? (b.hp / b.max) * 100 : 100}%"></u><small>${b ? `${nf(b.hp)} / ${nf(b.max)}` : 'UTUH'}</small></div>${act(k)}</div></div>`; }).join('')}</div>
    <aside class="cl-side"><div class="cl-time" style="--c:${CLANS[me].col}"><small>${S.open ? (S.jam ? 'JAM PERANG! DAMAGE DOBEL' : 'SERBUAN SELESAI DALAM') : S.lock ? 'PERANG BESAR MULAI DALAM' : 'MARKAS KEBUKA DALAM'}</small><b data-cl-clock>${serbuClock(clk)}</b></div>
      ${S.open ? `<div class="sb-left"><span>JATAH HARI INI</span><b>${left}/${RAIDS}</b><span>BONUS WILAYAH</span><b>+${(B[me].lands || 0) * LAND_PCT}%</b></div>` : ''}
      <button class="sb-guard" data-sb-guard>${G ? `<img src="${portrait(gs.by)}" alt=""><span><small>ROBOT JAGA LU</small><b>${escH(G.name)}</b><small>DISERANG ${jagaOwn(S.guard).met}× · NAHAN ${jagaOwn(S.guard).held}×</small></span><i>LAPORAN</i>` : `<span><small>MARKAS BUTUH PENJAGA</small><b>PASANG 1 ROBOT JAGA</b><small>Robotnya tetap bisa lu pakai</small></span><i>PILIH</i>`}</button>
      <div class="sb-news"><h3>BERITA PERANG</h3>${S.news.map((n) => { const b = B?.[n.c], hit = n.t === me; return `<p class="${hit ? 'hit' : ''}"><span><b style="color:${CLANS[n.c].col}">${escH(n.n)}</b> ${n.b ? '<em>NGEJEBOLIN</em>' : 'ngehajar'} markas <b style="color:${CLANS[n.t].col}">${CLANS[n.t].name}</b>, ${nf(n.d)} damage <small>${lalu(n.s)}</small></span>${hit && S.open && left && b?.hp > 0 ? `<button data-sb="${n.c}">BALAS</button>` : ''}</p>`; }).join('') || `<p><span>${S.open ? 'Belum ada yang nyerang. Jadi yang pertama!' : S.lock ? 'Serbuan selesai. Markas yang masih utuh nambah HP pasukan di PERANG BESAR.' : 'Jumat 21.00 sampai Sabtu 21.00 semua clan saling serbu. Kuasain wilayah dulu, tiap wilayah nambah damage serbu.'}</span></p>`}</div>
      <div class="cl-me one"><button class="u-act ghost" data-cl-help>CARA MAIN</button></div></aside></div>`;
  box.querySelector('[data-cl-help]').onclick = () => { sfx.click(); clanHelp(); };
  box.querySelector('[data-sb-guard]').onclick = () => { sfx.click(); (G ? jagaReport : lendPick)(() => paintClan(box)); };
  box.querySelectorAll('[data-sb]').forEach((b) => { b.onclick = () => { sfx.click(); serbuAsk(b.dataset.sb); }; });
  const cvs = [...box.querySelectorAll('[data-sb-cv]')].map((cv) => [cv.getContext('2d'), cv.dataset.sbCv]);
  const paint = () => { const t = performance.now() / 1000; for (const [g, k] of cvs) { g.clearRect(0, 0, 286, 206); drawClanBase(g, 141, 200, k, { t, ratio: B?.[k] ? B[k].hp / B[k].max : 1 }); } };
  paint();
  let n = 0;
  clanT = setInterval(() => {
    const el = box.querySelector('[data-cl-clock]');
    if (screen !== 'clan' || !el) return clearInterval(clanT);
    if (document.hidden) return;
    if (!sheetOpen()) paint();
    if (++n % 8 === 0) { el.textContent = serbuClock(clk); if (S[clk] * 1000 < Date.now() - serbuAt - 3000) { clearInterval(clanT); renderClan(); } }
  }, 125);
}
const summarizeGuard = (g) => summarize(g.picks, g.name, g.lv, g.acc, g);
function serbuAsk(k) {
  const units = squadUnits(), C = CLANS[k], b = serbuS.base[k], mine = serbuS.base[clanS.me.clan];
  if (!units.length) return toast('ISI SKUAD DULU');
  const body = openSheet(`SERBU MARKAS ${C.name}`, `<div class="sb-ask" style="--c:${C.col}"><canvas class="px" width="286" height="206"></canvas><div>
      <div class="sb-hp"><u style="width:${(b.hp / b.max) * 100}%"></u><small>${nf(b.hp)} / ${nf(b.max)}</small></div>
      <p><b>3 duel</b>, terus semua robot lu nembak bareng. Tahan layar, <b>lepas pas aura lu sama aura musuh ketemu di tengah</b>. Nggak ada batas waktu. Pengali lu: pemain <b>×${mine.mult}</b>, wilayah <b>+${mine.lands * LAND_PCT}%</b>${serbuS.jam ? ', jam perang <b>×2</b>' : ''}.</p>
      <small class="sec">YANG LU BAWA</small><div class="sb-team">${units.map((u) => `<span>${armyCard({ unit: u })}<b>${escH(u.name)}</b></span>`).join('')}</div>
      <p class="note">Sisa jatah ${Math.max(0, RAIDS - serbuS.used)}. Begitu mulai, langsung kepakai.</p><p class="note" data-err></p></div></div>
    <div class="actions"><button class="btn btn-ghost" data-no>NANTI</button><button class="btn" data-ok>SERBU</button></div>`);
  drawClanBase(body.querySelector('canvas').getContext('2d'), 141, 200, k, { t: 1, ratio: b.hp / b.max });
  gradesIn(body);
  body.querySelector('[data-no]').onclick = () => { sfx.click(); closeSheet(); };
  body.querySelector('[data-ok]').onclick = async (e) => {
    const ok = e.currentTarget; ok.disabled = true; sfx.click();
    const say = (t) => { const el = body.querySelector('[data-err]'); if (ok.isConnected && el) el.textContent = t; };
    try { await startSerbu(k, units, () => ok.isConnected && sheetOpen(), say); } catch (er) { loading = false; ok.disabled = false; say(errText(er)); }
  };
}
const aduSfx = {
  ...btSfx, click: () => sfx.click(), done: () => sfx.done(), hit: () => btSfx.hit({}),
  intro: () => { beep(65, 1.2, { type: 'sawtooth', vol: 0.05, slide: 12 }); W.thump(0.8, 0.6, 0.5); },
  lit: (i) => { beep(330 * 2 ** (i / 6), 0.16, { type: 'triangle', vol: 0.05 }); W.whoosh(0.5, true, 0.2); },
  tik: (i) => beep(520 + i * 130, 0.07, { vol: 0.045 }),
  hum: (p) => beep(110 + 220 * p, 0.09, { type: 'triangle', vol: 0.02 + 0.015 * p }),
  cring: () => { beep(1800, 0.18, { type: 'triangle', vol: 0.09, slide: 900 }); beep(2700, 0.16, { type: 'sine', vol: 0.06, at: 0.02 }); },
};
async function startSerbu(k, units, still, say) { // still(): the ask sheet is open, say(): a line in it
  if (loading || bt) return;
  if (serbuRun) throw new Error('Hasil serbuan tadi masih dikirim. Tunggu bentar.');
  loading = true;
  const lost = lostRaid(); // there is room for one unsent result: deliver it before the next attack takes its place
  if (lost) { say('Ngirim hasil serbuan tadi dulu...'); await sleep(Math.max(0, 15500 - (Date.now() - (lost.t0 || 0)))); await serbuEnd(lost).catch((e) => { if (!refused(e)) throw e; }); keepRaid(null); say(''); if (!still()) { loading = false; return; } } // closed meanwhile: no attack is used
  const C = CLANS[k], got = await serbuStart(k, Math.round(squadPower() / units.length)), t0 = Date.now(); // the mean: the guards are single machines
  serbuOld = serbuRun = true; clearInterval(clanT); // from here on the attack counts
  keepRaid({ id: got.id, dmg: 0, at: Date.now(), t0 });
  const guards = guardsFrom(got.guards, units);
  closeSheet();
  const ld = $('#loading'), dur = state.fast ? 700 : 1300;
  $('#ld-kicker').textContent = 'PERANG CLAN · SERBU MARKAS';
  $('#ld-name').textContent = C.name;
  $('#ld-tip').textContent = `PENJAGA: ${guards.map((g) => (g.robot ? 'Robot Clan' : `${g.unit.name} (${g.name})`)).join(', ')}`;
  ld.style.setProperty('--ld', `${dur / 1000}s`); ld.hidden = false;
  music.play(null);
  await sleep(dur);
  loading = false;
  const run = { m: { name: C.name }, serbu: got.id, target: k, units, dmg: 0, t0 };
  go('tempur'); setMode('front');
  bt = run; ld.hidden = true;
  const me = CLANS[clanS.me.clan], base = serbuS.base[k], keep = (n, res) => { run.dmg = n; run.res = res; keepRaid({ id: run.serbu, dmg: n, res, at: Date.now(), t0 }); }; // the game was closed: what was done so far still counts
  $('#bt-walk').onclick = null;
  const b = await new Promise((res) => {
    run.endFight = res;
    run.fv = createAdu($('#bt-walk'), { clan: k, cols: [me.col, C.col], ratio: base.hp / base.max, sfx: aduSfx, paused: sheetOpen, onQuit: quitSheet, onScore: keep, onEnd: (r) => { keep(r.score, r.res); res(r); },
      team: units.map((u) => ({ unit: u, s: sumU(u) })), guards: guards.map((g) => ({ unit: g.unit, s: sumU(g.unit), owner: g.robot ? '' : g.name, robot: g.robot, i: g.i })) });
  });
  if (bt !== run) { if (!run.done) serbuRun = false; return; }
  finishSerbu(run, b);
}
function finishSerbu(run, b) {
  if (run.done) return;
  run.done = true;
  const raw = b.score, C = CLANS[run.target], coin = Math.round(raw / 25), best = +localStorage.getItem('bmt.adu') || 0, record = raw > best;
  if (record) localStorage.setItem('bmt.adu', raw);
  const note = b.down === 3 ? 'TIGA-TIGANYA PADAM!' : record && best ? 'REKOR BARU!' : '';
  keepRaid({ id: run.serbu, dmg: raw, res: b.res, at: Date.now(), t0: run.t0 });
  run.units.map((u) => unitById(u.id)).filter(Boolean).forEach((u) => addExp(u, 80));
  state.coin += coin; save(); renderTop();
  const body = openSheet(`SERBU MARKAS ${C.name}`, `<div class="vic vic-one"><div class="result" data-res></div>
    ${note ? `<b class="sb-note">${note}</b>` : ''}<div class="vic-loot">${resCard('★', nf(raw), 'AURA LU', '#ffd34a')}${resCard(IC.coin, `+${coin}`, 'KOIN', '#ffc938')}${resCard('EXP', '+80', 'TIAP MESIN', '#6fe39a')}</div>
    <p class="note" data-sb-net>MENGIRIM HASIL...</p><div class="vic-foot"><button class="btn" data-ok>LANJUT</button></div></div>`);
  const big = (n) => { const el = body.querySelector('[data-res]'); if (el) px(el, nf(n), { scale: 6, color: C.col }); };
  big(raw); sfx.done();
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  sheetClose = () => { clanTab = 'markas'; if (screen === 'tempur') go('clan'); else if (screen === 'clan') renderClan(); };
  const send = async (n) => {
    const net = body.querySelector('[data-sb-net]');
    try {
      await sleep(Math.max(0, 15500 - (Date.now() - run.t0))); // the server takes nothing in the first 15 seconds
      const r = await serbuEnd({ id: run.serbu, dmg: raw, res: b.res }); keepRaid(null); serbuRun = false; serbuOld = true;
      if (!net?.isConnected || !sheetOpen()) { toast(`SERBUAN KE ${C.name}: ${nf(r.dmg)} DAMAGE`); if (screen === 'clan' && !bt) renderClan(); return; }
      big(r.dmg);
      net.innerHTML = `${nf(raw)} × ${r.mult} pemain${r.lands ? ` × ${(1 + (r.lands * LAND_PCT) / 100).toFixed(2)} wilayah` : ''}${r.jam ? ' × 2 jam perang' : ''} = <b>${nf(r.dmg)}</b> damage${r.pts ? ` · <b>+${r.pts} POIN CLAN</b>` : ''}<br>${r.broke ? `<b style="color:#ffd36b">MARKAS ${C.name} JEBOL SAMA LU!</b>` : `Sisa HP markas ${C.name}: ${nf(r.hp)}`}`;
      if (r.broke) fx.rarity(6, C.col, 'MARKAS JEBOL!', null, C.name);
    } catch (e) {
      if (!refused(e) && n < 3) { await sleep(4000); return send(n + 1); }
      serbuRun = false; if (refused(e)) keepRaid(null);
      if (net?.isConnected) net.textContent = refused(e) ? errText(e) : 'Servernya lagi nggak nyambung. Hasilnya aman, dikirim lagi pas lu buka layar MARKAS.';
    }
  };
  send(1);
}

// ---------------------------------------------------------------- toko (chests)
const CHEST_LOOK = {
  aks: { body: '#4b2585', trim: '#ffd36b', glow: '#c27dff' },
  pilot: { body: '#174a5c', trim: '#bff6ff', glow: '#45e3ff' },
  aksk: { body: '#6b4a2a', trim: '#a3acb3', glow: '#ffd36b' },
  spell: { glow: '#ff8a4a' },
  warna: { glow: '#ff6fae' },
};
// PETI WARNA: the palettes of the SKEMA CAT wheel as cans to keep. A can is used up on one machine, so a rare one stays worth opening for
const PAINT_CHEST = { key: 'warna', title: 'PETI WARNA', cur: 'diamond', one: 25, ten: 225, pity: 40, slots: ['cat'], odds: { BIASA: 46, LANGKA: 28, EPIK: 15, LEGENDA: 7.5, MITOS: 2.5, UNREAL: 0.8, UNBOUND: 0.2 } };
const priceTag = (c, n) => `${c.cur === 'coin' ? IC.coin : IC.gem}${n}`;

// one line per chest
const CHEST_TAG = {
  aks: 'Item buat 6 slot mesin. Tiap item nambah stat dan 1 efek.',
  pilot: 'Pilot dengan skill pasif sendiri buat mesinmu.',
  aksk: 'Item murah pakai koin. Kebanyakan BIASA dan LANGKA.',
  spell: 'Jurus yang lu pencet sendiri pas perang. Dobel = naik level.',
  warna: 'Palet warna buat dicatin ke mesin mana aja. 1 kaleng = 1 mesin.',
};
function renderShop() {
  const shop = $('#shop');
  tickDaily();
  let harga = null; try { harga = JSON.parse(localStorage.getItem(HARGA_AT)); } catch { /* none yet */ }
  const tu = harga && topupKartu(harga), paket = tu ? ['PEMULA', 'KOMANDAN', 'SULTAN'].map((k) => tu.L.find((b) => b.jenis === k)).filter(Boolean) : [];
  const left = REFILL.perDay - state.daily.refills, full = state.inv.length / INV_MAX;
  const chest = (c) => {
    const have = c.cur === 'coin' ? state.coin : state.diamond, save10 = Math.round((1 - c.ten / (c.one * 10)) * 100), p = state.pity[c.key] || 0;
    return `<article class="tk" style="--c:${CHEST_LOOK[c.key].glow}">
      <div class="tk-hd"><b>${c.title}</b><button data-odds="${c.key}" aria-label="Peluang ${c.title}">%</button></div>
      <div class="tk-art"><canvas class="px" data-chest="${c.key}"></canvas></div>
      <p>${CHEST_TAG[c.key]}</p>
      <div class="tk-bar">${Object.entries(c.odds).map(([k, v]) => `<i style="flex:${v};background:${TC(k)}"></i>`).join('')}</div>
      <small class="tk-pity">${c.pity ? `LEGENDA+ pasti dalam <b>${c.pity - p}×</b>` : 'Tanpa jaminan, murni hoki'}</small>
      <div class="tk-buy"><button class="btn btn-ghost ${have >= c.one ? '' : 'low'}" data-buy="${c.key}:1">×1<small>${priceTag(c, c.one)}</small></button>
        <button class="btn ${have >= c.ten ? '' : 'low'}" data-buy="${c.key}:10">×10<small>${priceTag(c, c.ten)}</small>${save10 > 0 ? `<em>-${save10}%</em>` : ''}</button></div></article>`;
  };
  shop.style.setProperty('--tu', paket.length);
  shop.classList.toggle('tu-ada', !!paket.length);
  shop.innerHTML = `${paket.map((b) => tu.kartu(b)).join('')}
    <button class="tk-mini tu-lain" id="shop-topup" style="--c:#45e3ff"><canvas class="px" data-art="t_gem2"></canvas><b>${tu ? 'ECERAN' : 'TOP UP'}</b><small>DIAMOND</small><small>KOIN</small><small>AUTO</small><strong>LIHAT</strong></button>
    ${[...Object.values(CHESTS), SPELL_CHEST, PAINT_CHEST].map(chest).join('')}
    <aside class="tk-side">
      <button class="tk-mini" id="shop-energy" style="--c:#ffd34a"><span class="bolt-ico"></span><b>ENERGI +${REFILL.energy}</b><small>${IC.gem}${REFILL.diamond}</small><small>SISA ${left}/${REFILL.perDay} HARI INI</small></button>
      <button class="tk-mini" data-gudang-go style="--c:${full >= 0.9 ? '#ff5a5a' : '#45e3ff'}"><b>GUDANG</b><strong>${state.inv.length}</strong><small>DARI ${INV_MAX} TEMPAT</small><i style="--p:${Math.round(full * 100)}%"></i></button>
      <button class="tk-mini" data-spells-go style="--c:#ff8a4a"><b>ATUR SPELL</b><span class="tk-sp">${state.spells.deck.map(spellIcon).join('')}</span><small>${state.spells.deck.length}/${SPELL_SLOTS} KEPASANG</small></button>
    </aside>`;
  shop.querySelector('[data-spells-go]').onclick = () => { sfx.click(); spellSheet(); };
  for (const cv of shop.querySelectorAll('[data-chest]')) drawChest(cv, cv.dataset.chest, true);
  shop.querySelector('.bolt-ico').append(boltIcon());
  $('#shop-energy').onclick = () => { sfx.click(); energySheet(); };
  $('#shop-topup').onclick = () => { sfx.click(); topupSheet(); };
  shop.querySelectorAll('[data-art]').forEach((cv) => drawChest(cv, cv.dataset.art));
  shop.querySelectorAll('[data-beli]').forEach((el) => { el.onclick = () => { sfx.click(); topupSheet(tu.L[el.dataset.beli].jenis); }; });
  shop.querySelector('[data-gudang-go]').onclick = () => { sfx.click(); kTab = 'gudang'; go('koleksi'); };
}
// TOP UP through Saweria (supabase/topup.sql): the player pays there with the own code in the message, the server stores the payment and
// the game adds it once. The number of every payment is kept in the save itself, so diamonds and numbers always travel together.
const SAWERIA = 'https://saweria.co/MechaIndonesia', TOPUP_AT = 'bmt.topup', HARGA_AT = 'bmt.harga', EMAIL_AT = 'bmt.email'; // HARGA_AT: the last price list (it comes once a day), so TOKO shows the bundles without asking the server again. TOPUP_AT: when the player went to pay; asked for at the next start too, for three days
const TOPUP_COL = { PEMULA: '#6fe39a', KOMANDAN: '#ffd34a', SULTAN: '#ff8fd0', DIAMOND: '#45e3ff', KOIN: '#ffc938', AUTO30: '#b79bff', AUTOFULL: '#b79bff' }, TOPUP_NAMA = { AUTO30: 'AUTO 30 HARI', AUTOFULL: 'AUTO SELAMANYA' }, TOPUP_TAG = { PEMULA: 'CUMA 1X SEUMUR AKUN', KOMANDAN: 'PALING PAS', SULTAN: 'PALING LENGKAP' };
const tagihan = {}; // bills not paid yet, so going back and forth makes no new ones
async function takeTopup() {
  const r = await arenaRpc('topup_state'), baru = r.masuk.filter(([no]) => !state.topup.includes(no)); let dia = 0, koin = 0, auto = 0; const tk = {};
  const h = JSON.stringify({ barang: r.barang, pemula: r.pemula, sss: r.sss }), lama = localStorage.getItem(HARGA_AT);
  setPerks(r); localStorage.setItem(HARGA_AT, h); if (h !== lama) { if (screen === 'toko') renderShop(); else if (screen === 'hangar') pemulaPop(); }
  if (baru.length) {
    for (const [no, h] of baru) { state.topup.push(no); dia += h.diamond || 0; koin += h.coin || 0; if (h.auto) auto = 1; for (const [g, n] of Object.entries(h.tickets || {})) tk[g] = (tk[g] || 0) + n; }
    state.diamond += dia; state.coin += koin; for (const g in tk) state.tickets = { ...state.tickets, [g]: (state.tickets?.[g] || 0) + tk[g] };
    for (const k in tagihan) delete tagihan[k];
    localStorage.removeItem(TOPUP_AT); save(true); renderTop(); if (screen === 'toko') renderShop();
    const got = [dia && `${nf(dia)} DIAMOND`, koin && `${nf(koin)} KOIN`, ...Object.entries(tk).map(([g, n]) => `${n} TIKET ${g}`), auto && `AUTO ${autoText()}`].filter(Boolean);
    sfx.done(); fx.rarity(4, '#45e3ff', `+${got[0]}`, null); toast(`TOP UP MASUK · ${got.join(' + ')} · MAKASIH!`);
  }
  return { ...r, baru: baru.length };
}
const rpOf = (n) => `Rp${nf(n)}`;
// PEMULA is offered for 48 hours, once per account, from the first time the ribbon shows at home. After that it is really gone from the lists;
// a payment that still comes in counts as always (the server does not know this clock)
const PEMULA_MS = 48 * 36e5, pemulaSisa = () => (state.seen.pemula ? Math.min(PEMULA_MS, state.seen.pemula + PEMULA_MS - Date.now()) : PEMULA_MS);
function pemulaPop() {
  const el = $('#h-pemula'); let r = null; try { r = JSON.parse(localStorage.getItem(HARGA_AT)); } catch { /* none yet */ }
  const b = r?.pemula && r.barang.find((x) => x.jenis === 'PEMULA'), on = !!(b && state.units.length && state.seen.tut && pemulaSisa() > 0);
  el.hidden = !on; if (!on) return;
  if (!state.seen.pemula) { state.seen.pemula = Date.now(); save(); }
  el.innerHTML = `<canvas class="px"></canvas><b>PAKET PEMULA</b><time></time><small>${IC.gem}${nf(b.diamond + b.bonus)} ${IC.coin}${nf(b.koin)} ${Object.entries(b.tiket).filter(([, n]) => n).map(([g]) => `<em style="--g:${GRADE_COLOR[g]}">TIKET ${g}</em>`).join('')}</small>`;
  drawChest(el.firstElementChild, 't_pemula'); pemulaTick();
}
function pemulaTick() {
  const el = $('#h-pemula'); if (el.hidden) return;
  const s = Math.ceil(pemulaSisa() / 1000); if (s <= 0) { el.hidden = true; return; }
  el.querySelector('time').textContent = [s / 3600, (s / 60) % 60, s % 60].map((n) => pad(Math.floor(n))).join(':'); el.classList.toggle('mepet', s < 3600);
}
$('#h-pemula').addEventListener('click', () => { sfx.click(); topupSheet('PEMULA'); });
// the cards of the price list r (from topup_state): used by the sheet and by the shelf of TOKO
function topupKartu(r) {
  const L = r.barang.filter((b) => b.jenis !== 'PEMULA' || !r.pemula || pemulaSisa() > 0), rp = rpOf;
  // HEMAT: against the cheapest single prices of this same list. Tickets are not sold alone: S counts as 600 diamond, SS as 2.000, SSS as 5.000. AUTO: its own price, days by that of AUTO 30 HARI
  const harga = (k, n) => n * Math.min(...L.filter((b) => b.jenis === k && b.koin + b.diamond + b.bonus <= n).map((b) => b.rp / (b.koin + b.diamond + b.bonus))); // n pieces, by the cheapest pack that is not bigger
  const hariRp = L.filter((b) => b.jenis === 'AUTO30').map((b) => b.rp / b.auto)[0] || 0, auto = (b) => (autoEver() ? 0 : b.auto || 0), autoRp = (b) => (auto(b) === 9999 ? L.find((x) => x.jenis === 'AUTOFULL').rp : auto(b) * hariRp);
  // the SSS ticket of this week is gone: KOMANDAN gives an SS ticket in its place, SULTAN 5.000 diamond (topup_beri in topup.sql)
  const tk = (b) => (b.tiket.SSS && !r.sss ? { ...b.tiket, SSS: 0, SS: b.tiket.SS + (b.jenis === 'KOMANDAN' ? 1 : 0) } : b.tiket), ganti = (b) => (b.tiket.SSS && !r.sss && b.jenis !== 'KOMANDAN' ? 5000 : 0);
  const satuan = (b) => Math.floor((autoRp(b) + harga('DIAMOND', b.diamond + b.bonus + ganti(b) + (tk(b).S || 0) * 600 + (tk(b).SS || 0) * 2000 + (tk(b).SSS || 0) * 5000) + harga('KOIN', b.koin)) / 1000) * 1000;
  const tiket = (b) => Object.entries(tk(b)).filter(([, n]) => n).map(([g, n]) => `<span style="--g:${GRADE_COLOR[g]}">${n}x TIKET ${g}</span>`).join('') + (ganti(b) ? `<span style="--g:#45e3ff">+${nf(ganti(b))} DIAMOND</span>` : '') + (auto(b) ? `<span style="--g:${TOPUP_COL.AUTO30}">AUTO ${b.auto === 9999 ? 'SELAMANYA' : `${b.auto} HARI`}</span>` : '');
  const kartu = (b) => { const s = satuan(b), off = b.jenis === 'PEMULA' && !r.pemula; return `<button class="tu-pk ${b.jenis === 'KOMANDAN' ? 'on' : ''}" style="--c:${TOPUP_COL[b.jenis]}" data-beli="${L.indexOf(b)}" ${off ? 'disabled' : ''}>
    <small>${off ? 'UDAH DIAMBIL' : b.jenis === 'PEMULA' && state.seen.pemula ? `1X · SISA ${Math.ceil(pemulaSisa() / 36e5)} JAM` : TOPUP_TAG[b.jenis]}</small><i class="tu-hm">HEMAT<b>${Math.floor((1 - b.rp / s) * 100)}%</b></i><canvas class="px" data-art="t_${b.jenis.toLowerCase()}"></canvas><b class="tu-nm">${b.jenis}</b>
    <span class="tu-dm">${IC.gem}${nf(b.diamond + b.bonus)}</span><span class="tu-bn">${nf(b.diamond)} <em>+${nf(b.bonus)} BONUS</em></span><span class="tu-kn">${IC.coin}${nf(b.koin)} KOIN</span><span class="tu-tk">${tiket(b)}</span>
    <u>SATUAN <s>${rp(s)}</s></u><strong>${rp(b.rp)}</strong></button>`; };
  const satu = (b, i) => { const n = b.koin || b.diamond; return `<button class="tu-st" style="--c:${TOPUP_COL[b.jenis]}" data-beli="${L.indexOf(b)}"><canvas class="px" data-art="t_${b.jenis === 'KOIN' ? 'koin' : 'gem'}${i + 1}"></canvas><b>${nf(n + b.bonus)}</b><small>${b.bonus ? `${nf(n)} <em>+${nf(b.bonus)} BONUS</em>` : b.jenis}</small><strong>${rp(b.rp)}</strong></button>`; };
  const kartuAuto = (b, i) => `<button class="tu-st tu-au" style="--c:${TOPUP_COL[b.jenis]}" data-beli="${L.indexOf(b)}" ${autoEver() ? 'disabled' : ''}><canvas class="px" data-art="t_auto${i + 1}"></canvas><b>${TOPUP_NAMA[b.jenis]}</b><small>${i ? 'SEKALI BAYAR' : 'MESIN TARUNG SENDIRI'}</small><strong>${rp(b.rp)}</strong></button>`;
  return { L, kartu, satu, kartuAuto };
}
// mau = the kind of bundle that was pressed in TOKO: straight to its payment
async function topupSheet(mau = null) {
  const box = openSheet('TOP UP', '<div class="tu"><p class="note">NGAMBIL DAFTAR HARGA...</p></div>').firstElementChild;
  let r; try { r = await takeTopup(); } catch (e) { box.innerHTML = `<p class="note">${e.status === 404 ? 'TOP UP BELUM DIBUKA.' : escH(errText(e))}</p>`; return; }
  const daftar = () => {
    const { L, kartu, satu, kartuAuto } = topupKartu(r);
    box.innerHTML = `<div class="tu-paket ${L.some((b) => b.jenis === 'PEMULA') ? '' : 'dua'}">${['PEMULA', 'KOMANDAN', 'SULTAN'].map((k) => L.find((b) => b.jenis === k)).filter(Boolean).map(kartu).join('')}</div>
      ${AUTO_LOCK ? `<div class="tu-satuan">${L.filter((b) => TOPUP_NAMA[b.jenis]).map(kartuAuto).join('')}</div>${state.autoUntil ? `<p class="note">AUTO ${autoOn() ? `KEBUKA ${autoText()}${autoEver() ? '' : '. Yang dibeli nambah dari tanggal itu'}` : 'LAGI KEKUNCI'}.</p>` : ''}` : ''}
      ${['DIAMOND', 'KOIN'].map((k) => `<div class="tu-satuan">${L.filter((b) => b.jenis === k).map(satu).join('')}</div>`).join('')}
      <p class="note">HEMAT dibanding beli satuan sebanyak itu di sini. Tiket nggak dijual satuan, jadi dihitung setara: S 600, SS 2.000, SSS 5.000 diamond. Tiket SSS cuma 1x seminggu dari semua paket, pembelian berikutnya di minggu itu diganti: KOMANDAN 1 tiket SS, SULTAN 5.000 diamond. Belum cukup umur? Minta izin orang tua dulu.</p>`;
    box.querySelectorAll('[data-art]').forEach((cv) => drawChest(cv, cv.dataset.art));
    box.querySelectorAll('[data-beli]').forEach((el) => { el.onclick = () => { sfx.click(); bayar(L[el.dataset.beli]); }; });
  };
  const cek = async () => {
    const msg = box.querySelector('[data-msg]'); if (msg) msg.textContent = 'NGECEK...';
    let say; try { const x = await takeTopup(); if (x.baru) r = x; say = x.baru ? 'Udah masuk. Makasih!' : 'Belum masuk. Kalau udah bayar, tunggu semenit terus pencet CEK.'; } catch (e) { say = errText(e); }
    if (msg) msg.textContent = say;
  };
  // the server makes the bill, the player only scans it: nothing to copy. When that fails, the old way (salinan)
  const bayar = (b) => {
    const kunci = `${r.kode} ${b.jenis} ${b.rp}`, lama = tagihan[kunci]; if (lama && Date.now() - lama.at < 6e5) { bukaQr(b, lama); return; }
    const lalu = localStorage.getItem(EMAIL_AT), email = lalu || account().email || '', on = lalu ? 'checked' : ''; // paid before on this phone: ticked as the player left it. The first time: the address of the Google login, nothing ticked
    box.innerHTML = `<form class="tu-bayar" novalidate><div class="tu-kode tu-nom"><small>${TOPUP_NAMA[b.jenis] || b.jenis}</small><b>${rpOf(b.rp)}</b></div>
      <label class="tu-email"><small>EMAIL</small><input type="email" name="email" maxlength="100" autocomplete="email" placeholder="buat bukti bayar dari Saweria" value="${escH(email)}"></label>
      <label class="tu-cek"><input type="checkbox" name="umur" ${on}><span>Saya berusia 17 tahun atau lebih.</span></label>
      <label class="tu-cek"><input type="checkbox" name="setuju" ${on}><span>Saya memahami dan menyetujui bahwa dukungan ini saya berikan secara sukarela untuk mendukung kreator, tidak dapat dikembalikan, bukan transaksi komersial, tidak digunakan untuk aktivitas ilegal, serta telah sesuai dengan <a href="https://saweria.co/terms" target="_blank" rel="noopener">syarat dan ketentuan</a> saweria.co.</span></label>
      <div class="actions"><button class="btn" data-qris>BIKIN QRIS</button><button type="button" class="btn btn-ghost" data-lain>CARA LAIN</button><button type="button" class="btn btn-ghost" data-balik>GANTI</button></div>
      <p class="note" data-msg>Nominal dan kode diisi otomatis. Email cuma dikirim ke Saweria.</p></form>`;
    const f = box.querySelector('form'), msg = f.querySelector('[data-msg]'), btn = f.querySelector('[data-qris]');
    f.querySelector('[data-lain]').onclick = () => { sfx.click(); salinan(b); };
    f.querySelector('[data-balik]').onclick = () => { sfx.click(); daftar(); };
    f.onsubmit = async (e) => {
      e.preventDefault(); if (btn.disabled) return; sfx.click();
      const mail = f.elements.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { msg.textContent = 'Emailnya belum bener.'; return; }
      if (!f.elements.umur.checked || !f.elements.setuju.checked) { msg.textContent = 'Centang dulu dua-duanya.'; return; }
      btn.disabled = true; msg.textContent = 'BIKIN QRIS...';
      try {
        const t = await topupBill({ jenis: b.jenis, harga: b.rp, email: mail, umur: true, setuju: true });
        localStorage.setItem(EMAIL_AT, mail); tagihan[kunci] = { ...t, at: Date.now() }; if (f.isConnected) bukaQr(b, t);
      } catch (err) {
        if (!f.isConnected) return;
        if (err.status === 400) { btn.disabled = false; msg.textContent = err.message; return; }
        toast('QRIS OTOMATIS LAGI NGGAK BISA · PAKAI CARA INI'); salinan(b);
      }
    };
  };
  const bukaQr = (b, t) => {
    box.innerHTML = `<div class="tu-bayar"><div class="tu-kode tu-nom"><small>${TOPUP_NAMA[b.jenis] || b.jenis}</small><b>${rpOf(t.rp)}</b><em>QRIS SIAP</em></div>
      <ol><li>Pencet BUKA QRIS.</li><li><b>Bayar dari HP ini:</b> screenshot QR-nya, buka DANA, GoPay, OVO, atau aplikasi bank, pilih scan, terus ambil gambarnya dari galeri.</li><li><b>Dari HP lain:</b> langsung scan.</li><li>Abis bayar, balik ke sini. Isinya masuk sendiri.</li></ol>
      <div class="actions"><a class="btn" href="https://saweria.co/qris/snap/${encodeURIComponent(t.id)}" target="_blank" rel="noopener" data-buka>BUKA QRIS</a><button class="btn btn-ghost" data-cek>CEK</button><button class="btn btn-ghost" data-lain>CARA LAIN</button><button class="btn btn-ghost" data-balik>GANTI</button></div>
      <p class="note" data-msg>Satu QR cuma buat sekali bayar.</p></div>`;
    box.querySelector('[data-lain]').onclick = () => { sfx.click(); salinan(b); };
    box.querySelector('[data-buka]').onclick = () => { sfx.click(); localStorage.setItem(TOPUP_AT, Date.now()); };
    box.querySelector('[data-cek]').onclick = () => { sfx.click(); cek(); };
    box.querySelector('[data-balik]').onclick = () => { sfx.click(); daftar(); };
  };
  const salinan = async (b) => {
    const teks = `${r.kode} ${b.jenis}`, rp = rpOf;
    box.innerHTML = '<p class="note">NYIAPIN PEMBAYARAN...</p>';
    const nom = Number(await arenaRpc('topup_pesan', { p_jenis: b.jenis, p_harga: b.rp }).catch(() => 0)) || b.rp, unik = nom !== b.rp; // an amount of one's own; without it the code alone has to do
    // Saweria cannot be filled in from a link and the phone keeps one copied text: the amount alone is enough for the server, the message is the spare
    if (!box.isConnected) return;
    box.innerHTML = `<div class="tu-bayar"><button class="tu-kode tu-nom" data-salin-rp><small>NOMINAL</small><b>${rp(nom)}</b><em>SALIN</em></button><button class="tu-kode" data-salin><small>PESAN</small><b>${teks}</b><em>SALIN</em></button>
      ${unik ? `<ol><li>Pencet BAYAR. <b>Nominalnya kesalin sendiri.</b></li><li>Di Saweria, <b>tahan kolom NOMINAL</b> terus pilih TEMPEL.</li><li>Di kolom <b>PESAN</b>, ketik <b>${teks}</b>. Nama dan email isi sendiri.</li><li>Abis bayar, balik ke sini. Isinya masuk sendiri.</li></ol>`
        : `<ol><li>Pencet BAYAR. <b>Pesannya kesalin sendiri.</b></li><li>Di Saweria, isi nominal <b>${rp(nom)}</b>.</li><li><b>Tahan kolom PESAN</b> terus pilih TEMPEL.</li><li>Abis bayar, balik ke sini. Isinya masuk sendiri.</li></ol>`}
      <div class="actions"><a class="btn" href="${SAWERIA}" target="_blank" rel="noopener" data-bayar>BAYAR DI SAWERIA</a><button class="btn btn-ghost" data-cek>CEK</button><button class="btn btn-ghost" data-balik>GANTI</button></div>
      <p class="note" data-msg>${unik ? 'Nominalnya jangan dibuletin: angka belakangnya itu tanda pembayaran ini punya lu.' : 'Pesannya jangan diubah: itu tanda pembayaran ini punya lu.'}</p></div>`;
    const salin = async (x, ke) => { try { await navigator.clipboard.writeText(x); toast(`${x} KESALIN · TEMPEL DI KOLOM ${ke}`); } catch { toast(`NGGAK BISA NYALIN · CATAT: ${x}`); } };
    box.querySelector('[data-salin]').onclick = () => { sfx.click(); salin(teks, 'PESAN'); };
    box.querySelector('[data-salin-rp]').onclick = () => { sfx.click(); salin(String(nom), 'NOMINAL'); };
    box.querySelector('[data-bayar]').onclick = () => { sfx.click(); if (unik) salin(String(nom), 'NOMINAL'); else salin(teks, 'PESAN'); localStorage.setItem(TOPUP_AT, Date.now()); };
    box.querySelector('[data-cek]').onclick = () => { sfx.click(); cek(); };
    box.querySelector('[data-balik]').onclick = () => { sfx.click(); daftar(); };
  };
  const balik = () => { if (!box.isConnected) document.removeEventListener('visibilitychange', balik); else if (!document.hidden && localStorage.getItem(TOPUP_AT)) cek(); }; // back from Saweria
  document.addEventListener('visibilitychange', balik);
  const b = mau && r.barang.find((x) => x.jenis === mau);
  if (b && (mau !== 'PEMULA' || (r.pemula && pemulaSisa() > 0))) bayar(b); else daftar();
}
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-odds]');
  if (o) {
    sfx.click();
    const c = CHESTS[o.dataset.odds] || (o.dataset.odds === 'warna' ? PAINT_CHEST : SPELL_CHEST);
    openSheet(`PELUANG · ${c.title}`, `<ul class="odds-list">${Object.entries(c.odds).map(([k, p]) => `<li style="--c:${TC(k)}"><span class="tier-chip" style="--tier-bg:${TC(k)};--tier-ink:#0b1016">${TIER[k].label}</span><span>${c === SPELL_CHEST ? Object.values(SPELLS).filter((s) => s.tier === k).map((s) => s.name).join(', ') : c === PAINT_CHEST ? WHEELS[WHEEL_INDEX.cat].items.filter((it) => it.tier === k).map((it) => it.short).join(', ') : c.slots.length > 1 ? 'aksesoris acak' : 'pilot acak'}</span><em>${p}%</em></li>`).join('')}</ul>
      <p class="note">${c.pity ? `Tiap buka 10x, minimal 1 EPIK. Kalau ${c.pity} kali berturut-turut belum dapat LEGENDA ke atas, yang ke-${c.pity} pasti LEGENDA+.` : 'Tanpa jaminan rarity.'}</p>`);
    return;
  }
  const b = e.target.closest('[data-buy]');
  if (b?.dataset.buy.startsWith('spell:')) { sfx.click(); return buySpells(Number(b.dataset.buy.split(':')[1])); }
  if (b?.dataset.buy.startsWith('warna:')) { sfx.click(); return buyPaint(Number(b.dataset.buy.split(':')[1])); }
  if (b && CHESTS[b.dataset.buy.split(':')[0]]) { sfx.click(); const [k, n] = b.dataset.buy.split(':'); buyChest(CHESTS[k], Number(n)); }
});

function buyChest(c, n) {
  const cost = n === 10 ? c.ten : c.one;
  const have = c.cur === 'coin' ? state.coin : state.diamond;
  if (have < cost) return toast(c.cur === 'coin' ? `KOIN KURANG · BUTUH ${cost}` : `DIAMOND KURANG · BUTUH ${cost}`);
  if (state.inv.length + n > INV_MAX) return toast(`GUDANG PENUH (${state.inv.length}/${INV_MAX}) · JUAL ISINYA DULU`);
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

function buyPaint(n) {
  const c = PAINT_CHEST, cost = n === 10 ? c.ten : c.one;
  if (state.diamond < cost) return toast(`DIAMOND KURANG · BUTUH ${cost}`);
  state.diamond -= cost;
  const r = openChest(c, n, state.pity.warna || 0);
  state.pity.warna = r.pity;
  for (const id of r.ids) state.cat[id] = (state.cat[id] || 0) + 1;
  opTick('chest'); save(); renderTop();
  chestReveal(c, r.ids.map((id) => ({ uid: '', id })));
}
// ---- SPELL (v14) ----
function buySpells(n) {
  const c = SPELL_CHEST, cost = n === 10 ? c.ten : c.one, S = state.spells;
  if (state.diamond < cost) return toast(`DIAMOND KURANG · BUTUH ${cost}`);
  state.diamond -= cost; // decided and saved before the animation, like the other chests
  const r = drawSpells(n, state.pity.spell || 0);
  state.pity.spell = r.pity;
  opTick('chest');
  let coin = 0;
  const cards = r.got.map((key) => {
    let note = 'BARU!';
    if (!S.own[key]) { S.own[key] = 1; if (S.deck.length < SPELL_SLOTS) S.deck.push(key); }
    else if (S.own[key] >= SPELL_MAX) { const k = SCRAP[SPELLS[key].tier] * 3; coin += k; note = `LV MAKS · +${k} KOIN`; }
    else {
      S.n[key] = (S.n[key] || 0) + 1;
      const need = spellNeed(S.own[key]);
      if (S.n[key] >= need) { S.n[key] -= need; note = `NAIK LV ${++S.own[key]}!`; } else note = `${S.n[key]}/${need} KE LV ${S.own[key] + 1}`;
    }
    return { key, note };
  });
  state.coin += coin;
  save(); renderTop();
  chestReveal(c, cards);
}
const spellTile = ({ key, note }) => Object.assign(document.createElement('li'), { className: 'sp-tile', innerHTML: `<div style="--c:${TC(SPELLS[key].tier)};--s:${SPELLS[key].col}">${spellIcon(key)}<b>${SPELLS[key].name}</b><small>${TIER[SPELLS[key].tier].label}</small><em>${note}</em></div>` });
let spellPick = 0;
function spellSheet() {
  const S = state.spells, sq = squadUnits(), atk = Math.round(sq.reduce((a, u) => a + combatStats(u).atk * 1.3, 0) / (sq.length || 1)); // 1.3: TUNE.ally, the ATK they fight with
  const dmg = (s, lv) => (HIT[s.key] && atk ? ` = ${Math.round(atk * HIT[s.key] * spellK(lv)).toLocaleString('id-ID')} damage` : '');
  const body = openSheet('ATUR SPELL', `<p class="note">Bawa ${SPELL_SLOTS} spell ke medan perang. Pas perang: tap spell di kanan layar, terus tap tempatnya. Geser layar kalau mau lihat tempat lain dulu. Tap dua kali kalau mau otomatis ke kerumunan musuh.</p>
    <p class="note"><b>ATK skuad lu ${atk}</b> (rata-rata ATK mesin di skuad). Damage spell = ATK skuad x persen di bawah. Makin tinggi tier dan level mesin lu, makin sakit spellnya. Tiap LV spell nambah 18%.</p>
    <div class="sp-deck">${Array.from({ length: SPELL_SLOTS }, (_, i) => { const s = SPELLS[S.deck[i]]; return `<button data-slot="${i}" class="${i === spellPick ? 'on' : ''}" aria-pressed="${i === spellPick}" style="--s:${s?.col || '#3a4a5a'}">${s ? spellIcon(s.key) : ''}<b>${s ? s.name : 'KOSONG'}</b></button>`; }).join('')}</div>
    <div class="sp-list">${Object.values(SPELLS).map((s) => { const lv = S.own[s.key], need = spellNeed(lv), at = S.deck.indexOf(s.key); return `<button data-spell="${s.key}" class="${lv ? '' : 'lock'} ${at >= 0 ? 'in' : ''}" ${lv ? '' : 'disabled'} style="--c:${TC(s.tier)};--s:${s.col}">${spellIcon(s.key)}<span><b>${s.name}<i>${lv ? `LV ${lv}` : TIER[s.tier].label}</i></b><small>${s.text(spellK(lv || 1))}${dmg(s, lv || 1)}. ${SIEGE[s.key] ? `Ke markas musuh maks ${SIEGE[s.key] * 100}% HP. ` : ''}Jeda ${s.cd} detik.</small><em>${!lv ? 'BELUM PUNYA' : at >= 0 ? `DI SLOT ${at + 1} ·` : ''}${lv && lv < SPELL_MAX ? ` ${S.n[s.key] || 0}/${need} ke LV ${lv + 1}` : lv ? ' LV MAKS' : ''}</em></span></button>`; }).join('')}</div>
    <div class="actions"><button class="btn" data-ok>OKE</button></div>`);
  body.querySelectorAll('[data-slot]').forEach((b) => { b.onclick = () => { sfx.click(); spellPick = Number(b.dataset.slot); spellSheet(); }; });
  body.querySelectorAll('[data-spell]').forEach((b) => { b.onclick = () => {
    const k = b.dataset.spell, at = S.deck.indexOf(k), i = Math.min(spellPick, S.deck.length);
    sfx.click();
    if (at >= 0) { if (i < S.deck.length) [S.deck[at], S.deck[i]] = [S.deck[i], S.deck[at]]; } else { S.deck[i] = k; spellPick = (i + 1) % SPELL_SLOTS; }
    save(); spellSheet();
  }; });
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); if (screen === 'toko') renderShop(); };
}

async function chestReveal(c, got) {
  const spell = c === SPELL_CHEST;
  const itOf = (x) => (spell ? SPELLS[x.key] : ITEM[x.id]);
  const best = got.reduce((a, x) => (TIER[itOf(x).tier].rank > TIER[itOf(a).tier].rank ? x : a), got[0]);
  const bt2 = TIER[itOf(best).tier];
  const body = openSheet(`${c.title} · x${got.length}`, `<div class="chest-stage"><canvas class="chest-big px"></canvas><small>TAP PETI UNTUK BUKA</small></div>
    <ul class="inv-grid drop-grid" hidden></ul>
    <div class="actions" hidden><button class="btn btn-ghost" data-gudang>${spell ? 'ATUR SPELL' : c === PAINT_CHEST ? 'PILIH MESIN' : 'LIHAT GUDANG'}</button><button class="btn" data-ok>OKE</button></div>`);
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
  if (!stage.isConnected) return; // the sheet is gone (left with the back key); the prizes are already in
  drawChest(cv, c.key, true);
  stage.classList.add('opened');
  sfx.land(bt2.rank);
  const r = gameRect(stage);
  fx.rarity(bt2.rank, bt2.color, `${bt2.label}!`, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, `${spell ? 'SPELL' : SLOT_TITLE[ITEM[best.id].slot]} · ${itOf(best).name.toUpperCase()}`);
  await sleep(state.fast ? 200 : 500 + bt2.rank * 150);
  if (!stage.isConnected) return;
  const grid = body.querySelector('.drop-grid');
  grid.hidden = false;
  for (const x of got) {
    const li = spell ? spellTile(x) : itemTile(x);
    li.classList.add('pop');
    grid.append(li);
    if (got.length > 1) { beep(500 + TIER[itOf(x).tier].rank * 120, 0.05, { vol: 0.025 }); await sleep(state.fast ? 30 : 110); }
  }
  if (!stage.isConnected) return;
  body.querySelector('.actions').hidden = false;
  sheetLocked = false;
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); if (screen === 'toko') renderShop(); };
  body.querySelector('[data-gudang]').onclick = () => { sfx.click(); if (spell) { if (screen === 'toko') renderShop(); return spellSheet(); } kTab = c === PAINT_CHEST ? 'skuad' : 'gudang'; go('koleksi'); };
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
  // payments: once a day. Finished weeks: once a week, there is nothing new in between
  const day = [myId(), today()].join('|'), asked = localStorage.getItem('bmt.prizeDay') === day, week = [myId(), weekId(), warWeek()].join('|'), had = localStorage.getItem('bmt.prizeWeek') === week;
  let ok = true, okW = true;
  // once a day until when AUTO is open; and paid, but the game was closed before it came in
  if ((AUTO_LOCK && !asked) || Date.now() - localStorage.getItem(TOPUP_AT) < 3 * 864e5) await takeTopup().then(() => {
    const sisa = state.autoUntil - nowDate().getTime();
    if (AUTO_LOCK && !asked && sisa > 0 && !autoEver() && (!state.seen.auto || sisa < 3 * 864e5)) { state.seen.auto = true; save(); toast(`AUTO KEBUKA ${autoText()} · ABIS ITU LEWAT TOP UP`); }
  }, (e) => { ok = e.status === 404; });
  if (ok) localStorage.setItem('bmt.prizeDay', day);
  if (!had) await clanPrizes().catch((e) => { okW = e.status === 404; }); // server without clan.sql or no internet: skipped
  syncFlair(null, true).catch(() => {}); // the server is told about a new border, new titles, and once a week the power
  if (state.tn?.ends && Date.now() > state.tn.ends + 31 * 60000) {
    const p = await claimArena().catch(() => null);
    if (p) toast(`TURNAMEN SELESAI: PERINGKAT #${p.rank} · +${p.diamond} DIAMOND${Object.entries(p.tickets).map(([g, n]) => ` · +${n} TIKET ${g === 'EX' ? 'SUPER LUCKY' : g}`).join('')}`);
    if (p) state.tn.ends = 0;
  }
  if (had) return;
  let got;
  try { got = await claimRewards(); } catch { return; }
  if (okW) localStorage.setItem('bmt.prizeWeek', week);
  if (!got?.length) return videoCheck();
  let dia = 0;
  const lines = got.map((g) => { const p = lbPrize(g.rank); dia += p?.diamond || 0; return `<div><span>${escH(g.week)} · PERINGKAT #${g.rank}</span><b>${IC.gem}+${p?.diamond || 0}</b></div>${p?.perk ? `<p class="note">${p.perk}. Atmin bakal ngabarin lewat chat.</p>` : ''}`; }).join('');
  state.diamond += dia;
  save(true); renderTop();
  const body = openSheet('HADIAH LEADERBOARD', `<div class="result" data-res></div><div class="loot">${lines}</div><div class="actions"><button class="btn" data-ok>MANTAP</button></div>`);
  px(body.querySelector('[data-res]'), `+${dia}`, { scale: 6, color: '#45e3ff' });
  sfx.done(); fx.rarity(4, '#45e3ff', `+${dia} DIAMOND`, null);
  body.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); videoCheck(); };
}
// the TOP 1 of a finished week picks the machine for their video (supabase/google.sql keeps the request)
async function videoCheck() {
  const weeks = await videoWeeks().catch(() => []);
  if (weeks.length) localStorage.removeItem('bmt.prizeWeek'); // not answered yet: asked again next time
  if (weeks.length && !sheetOpen() && screen === 'hangar') videoSheet(weeks[0]);
}
function videoSheet(week) {
  let pick = padUnit()?.id || null;
  const body = openSheet('JUARA 1! PILIH MESIN VIDEOMU', `<p>Lu <b>TOP 1</b> minggu ${escH(week)}. Atmin bakal bikinin video, lu yang nentuin mesinnya. Pilih dari garasi:</p>
    <div class="vd-pick">${state.units.map((u) => { const s = sumU(u); return `<button data-vd="${u.id}"><img alt="" src="${portrait(s.by, { size: 96 })}"><b>${escH(u.name)}</b><small style="color:${GRADE_COLOR[s.grade]}">${s.grade} · ${s.cls}</small></button>`; }).join('')}<button data-vd="new"><strong>+</strong><b>MESIN IMPIAN</b><small>Tulis sendiri di bawah</small></button></div>
    <input class="name-in" maxlength="200" autocomplete="off" placeholder="Catatan buat Atmin: mau dirakit kayak gimana?">
    <p class="note" data-err></p><div class="actions"><button class="btn" data-ok>KIRIM PILIHAN</button></div>`);
  const input = body.querySelector('input'), err = body.querySelector('[data-err]'), ok = body.querySelector('[data-ok]');
  const mark = () => body.querySelectorAll('[data-vd]').forEach((b) => b.classList.toggle('on', b.dataset.vd === pick));
  body.querySelectorAll('[data-vd]').forEach((b) => { b.onclick = () => { sfx.click(); pick = b.dataset.vd; mark(); if (pick === 'new') input.focus(); }; });
  mark();
  ok.onclick = async () => {
    const u = unitById(pick), note = input.value.trim();
    if (!u && !note) { err.textContent = 'Pilih mesin, atau tulis mesin impian lu.'; return; }
    const s = u && sumU(u);
    ok.disabled = true; err.textContent = 'Mengirim...';
    try { await videoSend(week, u ? `${u.name} (${s.grade}, ${s.cls}): ${s.items.filter((it) => PART_SLOTS.includes(it.slot)).map((it) => it.short).join(', ')}`.slice(0, 400) : 'MESIN IMPIAN', note); closeSheet(); toast('PILIHAN TERKIRIM KE ATMIN!'); }
    catch (e) { ok.disabled = false; err.textContent = errText(e); }
  };
}

async function lbSheet() {
  if (!needOnline()) return;
  const body = openSheet('LEADERBOARD MINGGUAN', `<p class="lb-head">MODE INFINITE · ${weekId()} · reset tiap Senin 00:00 WIB.</p>${prizeTable()}<div class="lb" data-lb-list><small>MEMUAT...</small></div>
    <div class="actions"><button class="btn btn-ghost" data-name>GANTI NAMA</button><button class="btn" data-chat>CHAT</button></div>`);
  body.querySelector('[data-name]').onclick = async () => { sfx.click(); const p = await myProfile().catch(() => null); if (p) { await renameSheet(p); } else await ensureName(); lbSheet(); };
  try {
    const rows = await withFaces(await leaderboard(50, false), 15), me = myId();
    const list = body.querySelector('[data-lb-list]');
    if (!list) return;
    const show = () => {
      list.innerHTML = rows.length ? rows.map((r, i) => lbRowHtml(r, i + 1, me)).join('')
        : '<small>Belum ada skor minggu ini. Jadi yang pertama!</small>';
      badgesIn(list);
    };
    show();
    // the photos further down only for who scrolls there
    const more = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { more.disconnect(); withFaces(rows).then(() => { if (list.isConnected) show(); }); } });
    for (const el of [...list.children].slice(15)) more.observe(el);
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

// global chat: asks every 10 s while open, faster right after the player wrote something, slower when it is quiet or nobody is there
let chatTimer = null;
// in battle the chat opens on top of the fight; everywhere else it is a tab of KOMUNITAS
function openChat(draft = '') {
  if (!needOnline()) return;
  if (screen !== 'tempur') { comTab = 'chat'; go('diskusi'); $('#forum-screen [data-chat-in]').value = draft; return; }
  mountChat(openSheet('CHAT PEMAIN', '', () => clearInterval(chatTimer)), draft);
}
const chatKept = {}; // the last 40 messages of each chat for ten minutes: opening it again only asks for newer ones
const ALL_CHAT = { key: 'all', get: chatFetch, send: chatSend, report: chatReport, seen: true };
async function mountChat(body, draft = '', src = ALL_CHAT) {
  clearInterval(chatTimer);
  body.innerHTML = `<div class="chat" data-chat-list><small>MEMUAT...</small></div>
    <div class="chat-in"><input maxlength="200" autocomplete="off" placeholder="Tulis pesan..." data-chat-in><button class="btn" data-chat-send disabled>KIRIM</button></div>
    <p class="note" data-chat-err>Sopan ya. Pesan kasar disensor, spam dibatasi. Tap ⚑ buat lapor.</p>`;
  const list = body.querySelector('[data-chat-list]'), input = body.querySelector('[data-chat-in]'), err = body.querySelector('[data-chat-err]');
  input.value = draft;
  let last = 0, news = Date.now(), wrote = 0, next = 0;
  const me = () => myId(), who = [me(), cachedProfile()?.name, cachedProfile()?.border, cachedProfile()?.title, src === ALL_CHAT ? '' : cachedProfile()?.clan].join('|'), kept = chatKept[src.key];
  const add = (rows, first) => {
    if (first || (rows.length && !last)) list.innerHTML = '';
    const stick = list.scrollTop + list.clientHeight >= list.scrollHeight - 30;
    for (const m of rows) {
      if (m.id <= last) continue;
      last = m.id;
      const t = new Date(m.created_at);
      const el = document.createElement('div');
      el.className = `msg ${m.user_id === me() ? 'me' : ''} ${m.profiles && borderNow(m.profiles) ? 'bd' : ''}`;
      el.innerHTML = `${m.profiles && borderNow(m.profiles) ? badgeHtml(m.profiles, m.profiles.name, '', 0.6) : ''}<div class="msg-hd">${m.profiles && borderNow(m.profiles) ? '' : avaHtml(m.profiles?.name, m.profiles?.avatar, 'msg-ava')}<b>${clanMark(m.profiles)}${escH(m.profiles?.name || '???')}</b>${lvTag(m.profiles?.lv)}${titleHtml(m.profiles?.title)}<small>${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}</small><button class="msg-rep" title="Lapor" data-rep="${m.id}">⚑</button></div><p>${escH(cleanText(m.body))}</p>`;
      badgesIn(el); list.append(el);
    }
    chatKept[src.key] = { who, full: first === 'full' ? Date.now() : chatKept[src.key].full, rows: [...(first ? [] : chatKept[src.key].rows), ...rows].slice(-40) };
    if (first && !rows.length) list.innerHTML = '<small>Belum ada pesan. Sapa yang lain!</small>';
    if (last && src.seen) { localStorage.setItem(CHAT_SEEN, last); setBadge(0); }
    if (stick || first) list.scrollTop = list.scrollHeight;
  };
  const poll = async () => {
    if (!list.offsetParent) { if (list.isConnected) delete body.dataset.tab; return clearInterval(chatTimer); } // paintClan mounts it again
    if (document.hidden) return;
    const now = Date.now(); if (now < next) return;
    next = now + (away() ? 300 : now - wrote < 60000 ? 4 : now - news < 120000 ? 9 : now - news < 600000 ? 29 : 59) * 1000; // a little less than a multiple of the 5 s step
    try { const rows = await src.get(last); if (rows.length) news = now; add(rows, false); } catch { /* try again next tick */ }
  };
  try {
    let all = !(kept?.who === who && kept.rows.length && Date.now() - kept.full < 6e5);
    if (!all) { add(kept.rows, true); const more = await src.get(last); if (more.length < 50) add(more, false); else { all = true; last = 0; } }
    if (all) add(await src.get(0), 'full');
  } catch (e) { if (!last) { list.innerHTML = `<small>${escH(errText(e))}</small>`; return; } }
  if (!list.offsetParent) { if (list.isConnected) delete body.dataset.tab; return; } // left while it was loading
  clearInterval(chatTimer); chatTimer = setInterval(poll, 5000);
  const send = async () => {
    const text = input.value.trim();
    if (!text) return;
    try {
      if (!(await ensureNameKeepChat())) return;
      await src.send(text);
      input.value = ''; err.textContent = ''; wrote = Date.now(); next = 0;
      await poll();
    } catch (e) { err.textContent = errText(e); }
  };
  // asking for a name replaces the sheet, so reopen the chat afterwards
  async function ensureNameKeepChat() {
    if (await myProfile()) return true;
    clearInterval(chatTimer);
    const p = await ensureName();
    openChat(input.value);
    if (p) toast('SEKARANG LU BISA CHAT');
    return false;
  }
  const sb = body.querySelector('[data-chat-send]'); sb.disabled = false; sb.onclick = () => { sfx.click(); send(); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  list.addEventListener('click', async (e) => {
    const r = e.target.closest('[data-rep]');
    if (!r || !confirm('Laporkan pesan ini?')) return;
    try { if (await myProfile()) { await src.report(Number(r.dataset.rep)); toast('PESAN DILAPORKAN'); } else toast('BIKIN NAMA DULU BUAT LAPOR'); } catch (e2) { toast(errText(e2)); }
  });
}
// floating chat button: badge with messages from others since the chat was last opened
const CHAT_SEEN = 'bmt.chatSeen';
function setBadge(n) { for (const b of $$('.chat-badge')) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; } }
async function pollUnread() {
  if (!onlineReady() || document.hidden || away() || document.querySelector('[data-chat-list]')?.offsetParent) return;
  try {
    setBadge(await chatUnread(Number(localStorage.getItem(CHAT_SEEN) || 0)));
  } catch { /* offline: try later */ }
}
if (onlineReady()) { setTimeout(pollUnread, 3000); setInterval(pollUnread, 30 * 60000); }

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-lb]')) { sfx.click(); lbSheet(); }
  else if (e.target.closest('[data-chat]')) { sfx.click(); openChat(); }
});

// ---------------------------------------------------------------- avatars: photos cropped to a small sharp JPEG
const AVA_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;
// a player's picture, or their initial on a tile when they have none (PNG = the old 32x32 pixel pictures)
function avaHtml(name, src, cls = 'ava') {
  const type = src && AVA_RE.exec(src)?.[1];
  return type ? `<img class="${cls} ${type === 'png' ? 'px-img' : 'ph-img'}" src="${src}" alt="">` : `<span class="${cls} ava-ini">${escH(String(name || '?')[0].toUpperCase())}</span>`;
}
const myAvatar = () => (onlineReady() && cachedProfile()?.avatar) || state.avatar || null;
// crop the middle square of a photo; quality first, then size, goes down until it fits the 8000 characters the server takes
async function photoToAvatar(file) {
  const img = await createImageBitmap(file), side = Math.min(img.width, img.height), out = document.createElement('canvas');
  for (const size of [128, 112, 96, 80, 64]) {
    out.width = out.height = size;
    const g = out.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.fillStyle = '#0b1016'; g.fillRect(0, 0, size, size);
    g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
    for (const q of [0.85, 0.75, 0.65, 0.55]) { const url = out.toDataURL('image/jpeg', q); if (url.length <= 7900) return url; }
  }
  return out.toDataURL('image/jpeg', 0.4);
}
function ppSheet() {
  let pick = myAvatar();
  const name = cachedProfile()?.name || 'KOMANDAN';
  const body = openSheet('FOTO PROFIL', `<div class="pp-prev" data-pp-prev></div>
    <p class="note">Foto dipotong kotak dari tengah. ${onlineReady() && cachedProfile() ? 'Keliatan sama pemain lain di chat, diskusi, dan leaderboard.' : 'Main offline: foto cuma kesimpen di HP ini.'}</p>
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
    try { pick = await photoToAvatar(f); err.textContent = ''; paint(); } catch { err.textContent = 'Foto ini gagal dibaca. Coba foto lain.'; }
  };
  body.querySelector('[data-pp-del]').onclick = () => { sfx.click(); pick = null; paint(); };
  body.querySelector('[data-pp-ok]').onclick = async () => {
    if (onlineReady() && cachedProfile()) {
      err.textContent = 'Menyimpan...';
      try { await setAvatar(pick); } catch (e) { err.textContent = errText(e); return; }
    }
    state.avatar = pick; // only after the server took it, so the player never sees a picture others do not
    save();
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
const lbRowHtml = (r, n, me) => `<div class="lb-row ${n <= 3 ? `top t${n}` : ''} ${r.user_id === me ? 'me' : ''}"><i>${n}</i>${badgeHtml(r, r.name, 'lb-ava', 0.45)}<b>${clanMark(r)}${escH(r.name)} ${lvTag(r.lv)}${titleHtml(r.title)}</b><small>GEL ${r.wave}</small><em>${r.score}</em></div>`;

// ---------------------------------------------------------------- DISKUSI (v1.4): questions + answers
const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000;
  return s < 60 ? 'barusan' : s < 3600 ? `${Math.floor(s / 60)} mnt lalu` : s < 86400 ? `${Math.floor(s / 3600)} jam lalu` : `${Math.floor(s / 86400)} hr lalu`;
};
let forumSeq = 0, forumAt = 0, forumRows = null, forumTab = 'new', comTab = 'chat';
// KOMUNITAS: one screen for the player chat and the question forum
// ---- TURNAMEN ARENA (v15): its own page in a frame over the game. bmtArena is all it can reach of this one.
var arenaFr, arenaFight; // var: goBack and the music look at them before this line has run
const arenaTeam = (u) => ({ id: u.id, name: cleanText(u.name).replace(/\*/g, '-'), picks: u.picks.map(standIn), lv: u.lv, rank: u.rank, sp: u.sp, acc: Object.fromEntries(Object.entries(u.acc || {}).filter(([, id]) => !isRelik(id))), accLv: u.accLv, ev: u.ev });
// squad power the way the tournament server counts it for borders: its highest grade is GOD
const arenaPower = () => squadUnits().reduce((a, u) => { const s = sumU(arenaTeam(u)); return a + (s.grade === 'SOVEREIGN' ? Math.round((s.power * gradeK('GOD', u.lv)) / gradeK('SOVEREIGN', u.lv)) : s.power); }, 0);
// titles this save has earned; the ones of the tournament come from the server
const G_ORD = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD', 'SOVEREIGN'];
function myTitles() {
  const got = new Set(state.titles || []), gr = Math.max(-1, ...state.units.map((u) => G_ORD.indexOf(sumU(u).grade))), at = (g) => gr >= G_ORD.indexOf(g);
  const add = (k, ok) => { if (ok) got.add(k); };
  add('rakit1', state.units.length); add('s', at('S')); add('sss', at('SSS')); add('ex', at('EX')); add('exp', at('EX+')); add('god', at('GOD'));
  for (const u of state.units) add(u.ev, u.ev);
  add('monster', EVENT_KEYS.every((k) => got.has(k)));
  add('enam', new Set(state.units.map((u) => sumU(u).kelas)).size >= 6); add('penuh', state.units.length >= 15);
  add('tamat', clearedCount() === MISSIONS.length); add('gel30', state.inf.bestWave >= 30);
  if (got.size !== (state.titles || []).length) { state.titles = [...got]; save(); }
  return state.titles || [];
}
// power, titles, chosen border and title -> server. Without `set` only when something new is there to tell.
const FLAIR_KEY = 'bmt.flairSent2'; // told again once a week, the arena itself tells it sooner: one of 500,000 Edge calls a month each time
async function syncFlair(set = null, rough = false) { // rough: a little more power alone is no reason to call
  const titles = myTitles(), units = squadUnits(), pow = Math.max(squadPower(), cachedProfile()?.peak || 0), base = `${weekId()}|${myId()}|${titles}|${borderOf(pow)}|`, key = base + pow, had = localStorage.getItem(FLAIR_KEY) || '';
  if (!set && (rough ? had.startsWith(base) : had === key)) return cachedProfile();
  const f = await arenaCall({ act: 'flair', squad: units.map(arenaTeam), titles, ...(set ? { set } : {}) });
  localStorage.setItem(FLAIR_KEY, key); keepFlair(f); return f;
}
// the prize of the last finished tournament, once per season
async function claimArena() {
  const p = await arenaRpc('tn_claim');
  if (!p || (state.tn?.paid || 0) >= p.season) return null;
  state.tn = { ...state.tn, paid: p.season }; state.diamond += p.diamond;
  for (const [g, n] of Object.entries(p.tickets)) state.tickets = { ...state.tickets, [g]: (state.tickets?.[g] || 0) + n };
  save(); renderTop(); return p;
}
// the server is newer than this copy of the game: fetch the new page past the browser's own cache and start it, at most once a minute
async function newGame(e) {
  if (e.code !== 'VERSI' || Date.now() - Number(sessionStorage.getItem('bmt.newgame')) < 60000) throw e;
  sessionStorage.setItem('bmt.newgame', Date.now()); toast('ADA VERSI BARU, MUAT ULANG...'); save();
  await fetch(location.pathname, { cache: 'reload' }).catch(() => {});
  location.reload(); throw e;
}
async function openArena(tab = null) {
  if (!state.seen.turnamen) { state.seen.turnamen = true; save(); }
  if (arenaFr || !needOnline()) return;
  const from = screen, page = fetch('turnamen.html?v=6').catch(() => null), first = cachedProfile() ? arenaRpc('tn_home') : null; first?.catch(() => {}); // asked for while the page itself is loading
  try { if (!(await haveName())) return; } catch (e) { toast(errText(e).toUpperCase()); return; }
  toast('MEMUAT ARENA...');
  if (!(await page)?.ok) return toast('INTERNET PUTUS'); // a frame that fails to load has no way out
  if (arenaFr || screen !== from) return; // went somewhere else meanwhile
  closeSheet();
  let before = null; // coins of the seasons before this one: they never change, so after one question the lobby's own number is enough
  window.bmtArena = {
    units: () => state.units.filter((u) => sumU(u).kelas !== 'SUBMARINE').map((u) => structuredClone(arenaTeam(u))), team: () => state.tn?.team || [], keepTeam: (ids) => { state.tn = { ...state.tn, team: ids }; save(); },
    id: myId, name: () => cachedProfile()?.name || 'KAMU', avatar: myAvatar, power: arenaPower, first, tab: () => tab,
    sound: () => state.sound, musicOn: () => state.music, fighting: (on) => { arenaFight = on; syncMusic(); },
    rpc: arenaRpc, edge: (b) => arenaCall(b).catch(newGame), flair: syncFlair, keepFlair, claim: claimArena,
    faces: async (rows) => { const q = rows.filter((r) => r.id && !r.avatar).map((r) => ({ user_id: r.id, r })); await withFaces(q); for (const x of q) x.r.avatar = x.avatar; }, // photos come from the store on this device
    season: (s) => { state.tn = { ...state.tn, ends: Date.now() + s.left_s * 1000 }; save(); },
    // the server tells the total ever won; what was already paid is in the same save as the coins
    take: async (season) => {
      const all = season != null && before != null ? before + season : await arenaRpc('tn_take'); if (season != null && before == null) before = all - season;
      const n = all - (state.tn?.got?.[myId()] || 0); if (stale || n <= 0) return 0;
      state.coin += n; state.tn = { ...state.tn, got: { ...state.tn?.got, [myId()]: all } }; save(); renderTop(); return n;
    },
    close: closeArena,
  };
  arenaFr = Object.assign(document.createElement('iframe'), { id: 'arena', src: 'turnamen.html?v=6', title: 'Turnamen Arena' });
  document.body.append(arenaFr); hangar?.pause(true);
  arenaFr.onload = () => arenaFr?.contentWindow.focus();
}
function closeArena() {
  try { arenaFr?.contentWindow.flushTeam?.(); } catch { /* not loaded yet */ }
  arenaFr?.remove(); arenaFr = null; arenaFight = false; window.bmtArena = null;
  hangar?.pause(screen === 'tempur' || SOLID.has(screen)); syncMusic(); renderTop();
  if (screen === 'profil') renderProfil(); else if (screen === 'hangar') renderHangar();
}
// photo in its border, or just the photo while there is none. Written as text first, drawn by badgesIn().
const badgeHtml = (p, name, cls, scale) => (p && borderNow(p) ? `<i data-bd="${escH(JSON.stringify({ name, avatar: p.avatar, peak: p.peak, border: p.border }))}" data-s="${scale}"></i>` : avaHtml(name, p?.avatar, cls));
const badgesIn = (box) => { for (const el of box.querySelectorAll('[data-bd]')) { const p = JSON.parse(el.dataset.bd); el.replaceWith(badgeEl(p, Number(el.dataset.s), p.name.length * 0.37)); } };
function renderCommunity() {
  $$('#com-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.com === comTab));
  const box = $('#forum-screen');
  box.dataset.tab = comTab;
  if (comTab === 'forum') return renderForum(Date.now() - forumAt > 60000);
  if (!onlineReady()) { box.innerHTML = '<small>Fitur online belum aktif.</small>'; return; }
  mountChat(box);
}
$('#com-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-com]'); if (b) { sfx.click(); comTab = b.dataset.com; renderCommunity(); } });
async function renderForum(refresh = true) {
  const box = $('#forum-screen');
  box.innerHTML = `<div class="fq2-tabs"><button class="fq2-ask" data-fq-new>+ TANYA SESUATU</button><button data-fq-tab="new" class="${forumTab === 'new' ? 'on' : ''}">TERBARU</button><button data-fq-tab="open" class="${forumTab === 'open' ? 'on' : ''}">BELUM DIJAWAB</button></div>
    <div class="fq2-list" data-fq-list><small>MEMUAT...</small></div>`;
  const list = box.querySelector('[data-fq-list]');
  if (!onlineReady()) { list.innerHTML = '<small>Fitur online belum aktif.</small>'; return; }
  const paint = () => {
    const rows = forumTab === 'open' ? forumRows.filter((p) => !p.answers) : forumRows;
    list.innerHTML = rows.length ? rows.map((p) => {
      const who = p.profiles?.name || '???';
      return `<button class="fq2-card" data-fq="${p.id}">${badgeHtml(p.profiles, who, 'fq2-ava', 0.5)}<div><b>${escH(cleanText(p.title))}</b><small>${clanMark(p.profiles)}${escH(who)} ${lvTag(p.profiles?.lv)}${titleHtml(p.profiles?.title)} · ${ago(p.last_at)}</small></div>${p.answers ? `<em>${p.answers}<i>JAWABAN</i></em>` : '<em class="none">BARU</em>'}</button>`;
    }).join('') : `<small class="fq2-empty">${forumTab === 'open' ? 'Semua pertanyaan udah ada jawabannya.' : 'Belum ada pertanyaan. Jadi yang pertama!'}</small>`;
    badgesIn(list);
  };
  if (forumRows && !refresh) return paint();
  const seq = ++forumSeq;
  try {
    const rows = await forumList(50);
    if (seq !== forumSeq || !document.body.contains(list)) return;
    forumRows = rows; forumAt = Date.now();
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
      threadSheet(p.id, '', true);
    } catch (e) { err.textContent = errText(e); }
  };
}
async function threadSheet(id, draft = '', changed = false) { // changed: something was written, so the list is asked for again
  if (!needOnline()) return;
  const body = openSheet('DISKUSI', `<div class="fq-thread" data-fq-th><small>MEMUAT...</small></div>
    <div class="chat-in"><input maxlength="400" autocomplete="off" placeholder="Tulis jawaban..." data-fq-in><button class="btn" data-fq-send>JAWAB</button></div>
    <p class="note" data-fq-err>Jawab yang sopan dan membantu. Tap ⚑ buat lapor.</p>`, () => { if (screen === 'diskusi' && comTab === 'forum') renderForum(changed); });
  const th = body.querySelector('[data-fq-th]'), input = body.querySelector('[data-fq-in]'), err = body.querySelector('[data-fq-err]');
  input.value = draft;
  const me = myId();
  const load = async () => {
    const { post, answers } = await forumThread(id);
    if (!document.body.contains(th)) return;
    if (!post) { th.innerHTML = '<small>Pertanyaan ini udah dihapus.</small>'; return; }
    th.innerHTML = `<div class="fq-q"><b>${escH(cleanText(post.title))}</b><small>${escH(post.profiles?.name || '???')} · ${ago(post.created_at)}</small><button class="msg-rep" title="Lapor" data-frep="post:${post.id}">⚑</button>${post.body ? `<p>${escH(cleanText(post.body))}</p>` : ''}</div>
      <div class="fq-h">${answers.length} JAWABAN</div>
      ${answers.map((a) => `<div class="msg ${a.user_id === me ? 'me' : ''}"><div class="msg-hd">${badgeHtml(a.profiles, a.profiles?.name || '???', 'msg-ava', 0.4)}<b>${escH(a.profiles?.name || '???')} ${lvTag(a.profiles?.lv)}${titleHtml(a.profiles?.title)}</b><small>${ago(a.created_at)}</small><button class="msg-rep" title="Lapor" data-frep="answer:${a.id}">⚑</button></div><p>${escH(cleanText(a.body))}</p></div>`).join('') || '<small>Belum ada jawaban. Bantu jawab!</small>'}`;
    badgesIn(th);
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
      await forumAnswer(id, text); changed = true;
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
      <button class="pf-ava ${p && borderNow(p) ? 'bd' : ''}" data-pf-pp aria-label="Ganti foto profil">${badgeHtml(p && { ...p, avatar: myAvatar() }, p?.name || 'K', 'pf-img', 1.2)}${wreath(p)}<b>GANTI</b></button>
      <div class="pf-id"><span data-px="${p ? p.name.toUpperCase() : 'KOMANDAN'}" data-scale="3" data-col="#ffd36b"></span>${titleHtml(p?.title)}<span class="pf-st ${p ? 'on' : ''}">${p ? 'ONLINE' : 'BELUM LOGIN'}</span>${CLANS[p?.clan] ? `<button class="pf-clan ${isJuara(p) ? 'win' : ''}" data-go="clan" style="--c:${CLANS[p.clan].col}"><img src="${clanArt(p.clan)}" alt="">${isJuara(p) ? 'JUARA ' : ''}${CLANS[p.clan].name}</button>` : ''}
      <button class="u-act ghost" data-pf-name>${p ? 'GANTI NAMA' : 'BIKIN NAMA'}</button>${p ? '<button class="u-act ghost" data-pf-bd>BORDER &amp; TITLE</button>' : ''}</div>
    </section>
    <div class="pf-big">
      <div class="gold"><small>PERINGKAT</small><span data-pf-rank data-px="-" data-scale="3" data-col="#ffd36b"></span></div>
      <div><small>POWER SKUAD</small><span data-px="${squadPower()}" data-scale="3"></span></div>
      <div><small>REKOR INFINITE</small><span data-px="${I.best}" data-scale="3"></span></div>
    </div>
    <section class="panel pf-sec">${bar(`LEVEL PEMAIN ${lvTag(myLv())}`, myXp() - lvAt(myLv()), lvAt(myLv() + 1) - lvAt(myLv()))}<p class="note">Naik dari main: misi, infinite, world boss, rakit mesin, buka peti. Makin tinggi, makin lama lu udah di sini.</p>${bar('MISI SELESAI', done, total)}${bar('MESIN DI GARASI', n, unitMax())}</section>
    <section class="panel pf-sec"><h3>MESIN TERKUAT</h3>
      <div class="loot pf-top">${top.map(({ u, s }, i) => `<div><span><i class="pf-no">${i + 1}</i>${escH(s.name)} <small>LV ${u.lv}</small></span><b>${s.power}</b></div>`).join('') || '<div><span>Belum ada mesin. Rakit dulu!</span></div>'}</div>
    </section>`;
  pxIn(box); badgesIn(box);
  box.querySelector('[data-pf-bd]')?.addEventListener('click', () => { sfx.click(); openArena('border'); });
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
    const rank = infWeek().weekBest ? await weekRank() : 0; // no run this week: nothing to ask
    const el = box.querySelector('[data-pf-rank]');
    if (el) px(el, rank ? `#${rank}` : infWeek().weekBest ? 'DI LUAR TOP 50' : 'BELUM MAIN', { scale: rank ? 3 : 2, color: '#ffd36b' });
  } catch { /* offline: keep the dash */ }
}

// ---------------------------------------------------------------- menu
function renderMenu() {
  $('#m-sound').textContent = `SUARA: ${state.sound ? 'NYALA' : 'MATI'}`;
  $('#m-music').textContent = `MUSIK: ${state.music ? 'NYALA' : 'MATI'}`;
  $('#m-fast').textContent = `SKIP ANIMASI SPIN: ${state.fast ? 'NYALA' : 'MATI'}`;
  $('#m-aura').textContent = `AURA MESIN: ${auraOn() ? 'NYALA' : 'MATI'}`;
  $('#m-hemat').textContent = `MODE HP KENTANG: ${hematMode() === 'auto' ? `OTOMATIS · ${hemat() ? 'LAGI NYALA' : 'LAGI MATI'}` : hematMode() === 'on' ? 'NYALA' : 'MATI'}`;
  const acc = account();
  $('#m-acc').innerHTML = acc.google ? `<span><b>${escH(cachedProfile()?.name || 'KOMANDAN')}</b><small>${escH(acc.email || 'Akun Google')} · ${cloudOn ? 'progres kesimpen otomatis' : 'progres BELUM kesimpen ke akun'}</small></span><button class="u-act ghost" data-logout>KELUAR</button>`
    : `<span><b>${escH(cachedProfile()?.name || 'BELUM LOGIN')}</b><small>Progres cuma ada di perangkat ini.</small></span>${googleReady() ? '<button class="u-act" data-glogin>LOGIN GOOGLE</button>' : ''}`;
  $('#m-odds').innerHTML = TIERS.filter((t) => t.pct).map((t) => {
    return `<tr><td><span class="tier-chip" style="--tier-bg:${t.color};--tier-ink:#0b1016">${t.label}</span></td><td>${pct(t.pct / 100)}</td><td>LUCKY ${pct(LUCKY.pct[t.key] / 100)}</td></tr>`;
  }).join('') + Object.values(STAR).filter((S) => S.biasa).map((S) => `<tr><td><span class="tier-chip" style="--tier-bg:${S.col};--tier-ink:#0b1016">${S.label}</span></td><td>1 dari ${S.biasa} rakitan</td><td>LUCKY 1 dari ${S.lucky}</td></tr>`).join('');
  showHomeUnit();
}
$('#m-sound').addEventListener('click', () => { state.sound = !state.sound; save(); sfx.click(); renderMenu(); });
$('#m-music').addEventListener('click', () => { state.music = !state.music; save(); sfx.click(); syncMusic(); renderMenu(); });
$('#m-aura').addEventListener('click', () => { setAura(!auraOn()); sfx.click(); renderMenu(); });
$('#m-fast').addEventListener('click', () => { state.fast = !state.fast; save(); sfx.click(); renderMenu(); });
// MODE HP KENTANG: OTOMATIS -> NYALA -> MATI
$('#m-hemat').addEventListener('click', () => { setHematMode({ auto: 'on', on: 'off', off: 'auto' }[hematMode()]); sfx.click(); renderMenu(); if (hematMode() === 'on') toast('GRAFIK DISEDERHANAIN BIAR LANCAR'); });
onHemat((on) => { if (on && hematMode() === 'auto') toast('HP KERASA BERAT · MODE HP KENTANG NYALA (ATUR DI MENU)'); });
// v2.8 REDEEM CODE: the code is checked on the server (supabase/redeem.sql), once per account
$('#m-redeem').addEventListener('click', redeemSheet);
function redeemSheet() {
  sfx.click();
  const have = TICKETS.filter((g) => state.tickets?.[g] > 0).map((g) => `TIKET ${g} x${state.tickets[g]}`).join(' · ');
  const body = openSheet('REDEEM CODE', `<p>Masukin kode hadiah dari Atmin.</p>
    <input class="name-in" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="KODE">
    <p class="note" data-err></p>${have ? `<p class="note">PUNYA: ${have} · pakai di RAKIT</p>` : ''}${AUTO_LOCK && state.autoUntil && autoOn() ? `<p class="note">AUTO KEBUKA ${autoText()}</p>` : ''}
    <div class="actions"><button class="btn btn-big" data-ok>REDEEM</button></div>`);
  const input = body.querySelector('input'), err = body.querySelector('[data-err]'), ok = body.querySelector('[data-ok]');
  input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''); }); // codes may have spaces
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
      for (const [t, n] of Object.entries(rw?.acc || {})) for (let i = 0; i < n; i++) { // paid for: goes in even when the bag is full
        const L = Object.values(ITEM).filter((x) => x.acc && x.tier === t); if (!L.length) break;
        const it = L[Math.floor(rand() * L.length)]; state.inv.push({ uid: newUid(), id: it.id }); got.push(`AKSESORIS ${it.name}`);
      }
      setPerks(rw); if (rw?.auto) got.push(`AUTO ${autoText()}`);
      save(true); renderTop(); sfx.done(); if (screen === 'event') renderEvent();
      const b = openSheet('KODE BERHASIL', `<div class="loot">${got.map((g) => `<div><span>LU DAPET</span><b>${escH(g)}</b></div>`).join('')}</div><div class="actions"><button class="btn" data-ok>MANTAP</button></div>`);
      b.querySelector('[data-ok]').onclick = () => { sfx.click(); userCloseSheet(); };
    } catch (e) {
      ok.disabled = false;
      err.textContent = e.message === 'offline' || e instanceof TypeError ? 'GAGAL KONEK, COBA LAGI' : String(e.message || 'KODE TIDAK VALID').toUpperCase();
    }
  };
  ok.addEventListener('click', go1);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go1(); });
  setTimeout(() => input.focus(), 60);
}
$('#m-tutorial').addEventListener('click', () => { const { pemula, hoki, auto } = state.seen; state.seen = { ...blank().seen, pemula, hoki, auto }; /* only the lessons start again, not the clock of PAKET PEMULA */ warAt.war = warAt.expo = warT = 0; state.seen.ulang = true; fiturAt = 0; for (const F of FITUR) F.t = F.s = F.last = 0; save(); go('hangar'); intro(); });
$('#m-reset').addEventListener('click', () => {
  if (!confirm('Hapus semua mecha, koin dan progres di perangkat ini? Tidak bisa dibatalkan.')) return;
  state = { ...blank(), topup: state.topup }; save(); localStorage.removeItem('bmt.prizeDay'); localStorage.removeItem('bmt.prizeWeek'); // what codes opened is asked again; paid diamonds are not given a second time
  location.reload();
});
$('#m-acc').addEventListener('click', async (e) => {
  if (e.target.closest('[data-glogin]')) { sfx.click(); googleStart().catch((er) => toast(errText(er))); return; }
  if (!e.target.closest('[data-logout]')) return;
  sfx.click();
  if (!(await pushCloud())) { if (!confirm('Progres terakhir belum kekirim ke akun (cek internet). Tetap keluar?')) return; }
  await signOut(); location.reload();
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
  { k: '1/4 · RAKIT', when: () => sheetOpen() && !state.units.length, el: () => $('#sheet .lk-opt'), text: 'Pilih <b>RAKIT BIASA</b>. Mesin pertama <b>GRATIS</b>.' },
  { k: '1/4 · RAKIT', when: () => sheetOpen() && !state.units.length, el: () => $('#sheet [data-ok]'), text: 'Nama udah ada. Tap tombol ini buat mulai ngerakit!' },
  { k: '1/4 · KASIH NAMA', when: () => sheetOpen() && !state.units.length, el: () => $('#sheet .name-in'), text: 'Ketik nama mesinmu di sini, atau tap <b>ACAK NAMA</b>.' },
  // said once: silent from the first spin until the machine is finished
  { k: '2/4 · PUTAR RODA', when: () => screen === 'gacha' && !state.units.length && !sheetOpen() && state.draft && !state.draft.picks.length, el: () => $('#g-spin'), text: 'Pencet tombol ini terus <b>sampai mesinnya jadi</b>. Bonus pemain baru: <b>FAKSI, LEGS, BODY pasti EPIK+</b>, sisanya peluang normal.' },
  { k: '1/4 · RAKIT', when: () => !state.units.length && !state.draft && !sheetOpen(), el: () => $('.dock .dock-main'), text: 'Tap <b>RAKIT</b> buat bikin mesin tempur pertamamu.' },
  { k: '1/4 · RAKIT', when: () => !state.units.length && state.draft && screen !== 'gacha' && !sheetOpen(), el: () => $('.dock .dock-main'), text: 'Rakitanmu belum selesai. Tap <b>RAKIT</b> buat lanjut muter roda.' },
  { k: '3/4 · OPERASI', when: () => state.units.length && !['misi', 'tempur', 'gacha'].includes(screen) && !sheetOpen(), el: () => $('.dock [data-go="misi"]'), text: 'Mesin jadi! Tap <b>OPERASI</b> buat perang.' },
  { k: '3/4 · PILIH MISI', when: () => screen === 'misi' && !sheetOpen(), el: () => $('.mi-go'), text: 'Misi pertama udah kepilih. Tap <b>MULAI</b>.' },
  { k: '3/4 · MULAI', when: () => sheetOpen(), el: () => $('#sheet [data-start]'), text: 'Tap <b>MULAI MISI</b>.' },
  { k: 'HADIAH', when: () => sheetOpen() && screen === 'tempur', el: () => $('#sheet [data-rw-spin]'), text: 'MENANG! Tiap <b>bintang</b> = 1 putaran <b>RODA HADIAH</b>. Tap buat muter.' },
  { k: 'HADIAH', when: () => sheetOpen() && screen === 'tempur', el: () => $('#sheet [data-back]'), text: 'Hadiah udah masuk. Tap <b>KE MISI</b> buat lanjut.' },
];
// the first battle, once for every player: three short tips. The last two also leave by themselves.
const warOf = () => (screen === 'tempur' && bt?.b?.deck && !bt.b.over && !bt.b.auto && !sheetOpen() ? bt.b : null);
const WAR_GUIDE = [
  { k: '1/3', done: (r) => r.allies.length || r.deck.some((d) => d.q > 0), el: () => $('.rq-slot:not(.drone):not(.poor):not(.stop)'), text: 'Tap <b>kartu mesin</b> buat ngirim pasukan.' },
  { k: '2/3', done: (r) => r.stance === 'attack', el: () => warOf().allies.length && $('[data-st="attack"]'), sec: 10, text: 'Tap <b>SERBU</b> biar semua maju.' },
  { k: '3/3', done: (r) => r.ctrlId, el: () => warOf().allies.length && $('.rts-mini'), sec: 7, bare: true, text: 'Mau nyetir sendiri? Tap <b>mesin lu</b> di lapangan.' },
];
// first floor of EXPEDITION
const expoOf = () => (screen === 'tempur' && bt?.expo && bt.b && !bt.b.S.pick && !bt.b.S.over && !bt.b.auto && !sheetOpen() ? bt.b.S : null);
const opTouch = () => !!$('.op.touch');
const EXPO_GUIDE = [
  { k: '1/3', done: (S) => S.t > 2 && S.P.walk, el: () => (opTouch() ? $('.op-stick') : $('.op-me')), sec: 12, get text() { return opTouch() ? 'Geser <b>lingkaran</b> ini buat jalan.' : 'Jalan pakai <b>W A S D</b> atau panah.'; } },
  { k: '2/3', done: (S) => S.dealtAll > 0, el: () => (opTouch() ? $('[data-act="fire"]') : $('[data-act="sk0"]')), sec: 12, get text() { return opTouch() ? 'Tahan <b>TEMBAK</b>. Bidikannya otomatis ke musuh terdekat.' : 'Tahan <b>klik kiri</b> buat nyerang ke arah mouse.'; } },
  { k: '3/3', done: (S) => S.P.sk.some((q) => q.cd > 0), el: () => $('[data-act="sk0"]'), sec: 10, get text() { return `Ini <b>skill</b> dari part mesin lu.${opTouch() ? ' Tap buat pakai.' : ' Pencet Q E F C.'}`; } },
];
const warAt = { war: 0, expo: 0 };
let warT = 0;
function warStep(shown) {
  const key = bt?.expo ? 'expo' : 'war', list = bt?.expo ? EXPO_GUIDE : WAR_GUIDE, r = bt?.expo ? expoOf() : warOf();
  if (state.seen[key] || !r) return null;
  const s = list[warAt[key]];
  if (shown === s) warT += 0.2;
  if (s.done(r) || warT > (s.sec || Infinity)) {
    warT = 0;
    if (++warAt[key] === list.length) { state.seen[key] = true; save(); }
    return null;
  }
  return s;
}
// One feature at a time, once per account (state.seen[key]), the first time it is of use. The first step points at the door and rests until the
// next start when nobody taps it; the others stand in the window, and closing it after a step with `last` counts as seen.
// `at` is where the door is, `to` the screen behind it (been there = seen), `udah` = used it before, so nothing to explain (ULANGI TUTORIAL shows it anyway).
// `santai`: not urgent, these doors keep three minutes between them.
const menara = (id) => { const s = hangar?.spot?.(id); if (!s) return null; const q = $('#scene').getBoundingClientRect(); if (!ORI.forced && document.elementFromPoint(q.left + (s.x + s.w / 2) * q.width, q.top + (s.y + s.h / 2) * q.height)?.closest('button, a')) return null; /* a button lies over it */ const c = gameRect($('#scene')), left = c.left + s.x * c.width, top = c.top + s.y * c.height, width = s.w * c.width, height = s.h * c.height; return { left, top, width, height, right: left + width, bottom: top + height }; };
const PETI = Object.values(CHESTS).filter((c) => c.cur === 'coin').sort((a, b) => a.one - b.one)[0];
const FITUR = [
  { key: 'quest', nama: 'QUEST', at: 'hangar', ready: () => questReady(), steps: [
    { el: () => $('#h-quest'), text: 'Ada <b>hadiah</b> yang bisa diambil! Tap <b>QUEST</b>.' },
    { last: true, el: () => $('#sheet [data-q-get]'), text: 'Tugas ini udah beres. Tap <b>AMBIL</b>. Habis itu tugas dan cerita berikutnya kebuka.' },
    { el: () => loginReady() && $('#sheet .lgn-go[data-lg7]'), text: 'Tiap hari ada <b>kiriman gratis</b>. Tap buat buka. Bolos sehari nggak ngulang dari awal.' },
    { el: () => !$('#sheet .lgn.opening:not(:has([data-ok]))') && $('#sheet [data-qt="quest"]:not(.on)'), text: 'Hadiah tugasnya ada di <b>CERITA</b>. Tap ini.' },
  ] },
  // the buildings are drawn on the canvas, so they have a rect and no element
  { key: 'kapal', nama: 'KELAS KAPAL', at: 'hangar', ready: () => shipReady(), steps: [
    { rect: () => menara('comms'),
      get text() { return `Syarat naik ke <b>KELAS ${ROMAWI[SH.lv + 1]}</b> udah kepenuhi! Tap menara <b>KAPAL</b> ini.`; } },
    { last: true, el: () => $('#sheet [data-kp-up]'),
      get text() { const A = KAPAL[SH.lv], N = shipNext(); return `Tap ini buat naikin kapal. Garasi muat <b>${A.garasi} → ${N.garasi} mesin</b>, koin leader <b>${A.koin} → ${N.koin}/jam</b>. Dibangunnya ${lama(N.menit)}, tetap jalan walau game ditutup.`; } },
  ] },
  { key: 'aks', nama: 'AKSESORIS', at: 'card', ready: () => { const u = unitById(cardId), by = u && sumU(u).by; return !!u && ACC_SLOTS.some((sl) => !by[sl.key] && state.inv.some((x) => ITEM[x.id].slot === sl.key)); }, steps: [
    { el: () => $('#c-foot [data-bestacc]'), text: 'Ada <b>aksesoris</b> nganggur di gudang lu. Tap ini, yang terbaik langsung kepasang.' },
  ] },
  { key: 'tempa', nama: 'TEMPA', at: 'card', ready: () => tempaReady() >= 0, steps: [
    { el: () => $('#c-actions [data-tempa]'), text: 'Mesin lain di garasi punya part yang lebih bagus buat mesin ini. Tap <b>TEMPA</b> buat mindahin.' },
    { last: true, el: () => $(`#sheet [data-tp="${tempaReady()}"]`), text: 'Pilih part yang mau dipindah. Tenang, belum langsung jadi.' },
    { last: true, el: () => $('#sheet .tp-duel') && $('#sheet [data-no]'), text: 'Awas, mesin asal part-nya <b>HANCUR</b> selamanya. Kalau sayang, tap <b>KEMBALI</b>.' },
  ] },
  { key: 'ops', nama: 'OPS HARIAN', at: 'hangar', santai: true, ready: () => opsClaimable(), steps: [
    { el: () => $('#h-quest'), text: 'Tugas harian lu ada yang beres. Tap <b>QUEST</b> buat ambil diamond-nya.' },
    { last: true, el: () => $('#sheet [data-op-claim]:not([disabled])'), text: 'Tap <b>AMBIL</b>. Beresin kelima tugasnya buat dapat <b>BONUS</b>. Besok tugasnya ngulang.' },
    { el: () => $('#sheet [data-qt="ops"]'), text: 'Tugas harian ada di <b>OPS HARIAN</b>. Tap ini.' },
  ] },
  { key: 'toko', nama: 'TOKO', at: 'hangar', to: 'toko', santai: true, ready: () => !baseLocks().depot.locked && state.coin >= PETI.one, udah: () => Object.values(state.pity).some(Boolean), steps: [
    { el: () => $('.dock [data-go="toko"]'), text: 'Koin lu cukup buat buka <b>peti aksesoris</b>. Tap <b>TOKO</b>.' },
    { last: true, el: () => $(`#shop [data-buy="${PETI.key}:1"]`), text: 'Peti isinya <b>aksesoris</b> acak buat nambah POWER mesin. Yang ini bayarnya pakai koin.' },
  ] },
  { key: 'sim', nama: 'SIMULATOR', at: 'hangar', to: 'koleksi', santai: true, ready: () => !baseLocks().sim.locked && state.units.length > 0, udah: () => TR.bays.some(Boolean), steps: [
    { rect: () => menara('sim'), text: 'Mesin bisa naik level sendiri, malah pas game ditutup. Tap <b>SIMULATOR</b>.' },
    { last: true, el: () => $('#k-train [data-tr-pick]'), text: 'Tap <b>+</b> terus pilih mesin yang mau dilatih.' },
  ] },
  { key: 'clan', nama: 'CLAN', at: 'hangar', to: 'clan', santai: true, ready: () => clanOpen() && !cachedProfile()?.clan, steps: [
    { el: () => $('.dock [data-go="clan"]'), text: 'Lu udah bisa masuk <b>CLAN</b> dan rebutan wilayah bareng pemain lain. Tap ini.' },
    { last: true, el: () => $('#clan-screen [data-cl-join]') && $('#clan-screen .cl-hd'), text: 'Pilih satu clan. <b>Pikir dulu</b>, pindahnya baru bisa sesudah 14 hari.' },
  ] },
  { key: 'boss', nama: 'WORLD BOSS', at: 'hangar', to: 'boss', santai: true, ready: () => !baseLocks().bossbeacon.locked && bossTickets() > 0, udah: () => bossMe().used > 0 || bossMe().dmg > 0, steps: [
    { el: () => $('.ev-boss'), text: 'Boss ini dikeroyok <b>semua pemain</b>. Tap buat ikutan.' },
    { last: true, el: () => $('#boss-screen [data-wb-go]'), text: 'Kalah nggak apa-apa, <b>damage lu tetap dihitung</b> buat hadiah. Tiketnya diisi lagi tiap hari.' },
  ] },
  { key: 'inf', nama: 'INFINITE', at: 'hangar', to: 'infinite', santai: true, ready: () => infOpen() && squadUnits().length > 0, udah: () => state.inf.bestWave > 0, steps: [
    { rect: () => menara('infinite'), text: '<b>INFINITE</b> udah kebuka: tahan gelombang musuh selama mungkin. Tap portalnya.' },
    { last: true, el: () => $('#inf-screen [data-istart]'), text: `Tiap <b>${INF_STEP} gelombang</b> ada hadiah koin dan diamond. Rekornya masuk papan peringkat mingguan.` },
  ] },
  { key: 'turnamen', nama: 'TURNAMEN', at: 'hangar', santai: true, ready: () => clearedCount() >= 10, udah: () => !!state.tn?.team?.length, steps: [
    { rect: () => menara('arena'), text: 'Adu mesin lu lawan mesin pemain lain di <b>TURNAMEN</b>. Tap arenanya.' },
  ] },
];
// the first offer the player can pay for on the open card (-1: none); worked out once per card, it goes through the whole garage
let tpKey = '', tpAt = -1;
function tempaReady() {
  const u = unitById(cardId), key = `${cardId}|${state.units.length}|${state.coin}|${state.diamond}`;
  if (key !== tpKey) { tpKey = key; tpAt = u && !u.ev && state.draft?.reroll !== u.id ? tempaOffers(u).offers.findIndex((o) => o.coin <= state.coin && o.gem <= state.diamond) : -1; }
  return tpAt;
}
let fiturAt = 0, fiturOn = null; // when the last one left, which one shows
function fiturStep(shown) {
  if (!state.seen.tut) return null;
  const open = sheetOpen(), lihat = (F) => { state.seen[F.key] = true; save(); };
  if (fiturOn && !fiturOn.steps.includes(shown)) { fiturAt = Date.now(); fiturOn = null; }
  for (const F of FITUR) {
    if (state.seen[F.key]) continue;
    const [door, ...rest] = F.steps;
    if (F.to && screen === F.to && F.t) F.last = true;
    const s = F.ready() && rest.find((q) => { const e = q.el(); return vis(e) && open === !!e.closest('#sheet'); });
    if (s) {
      F.last ||= s.last;
      if (!open && (F.s = (F.s || 0) + 0.2) > 12) { lihat(F); continue; } // on a screen of its own it leaves by itself
      return { F, s };
    }
    if (open) continue;
    if (F.last && screen !== F.to) { lihat(F); continue; }
    if (screen !== F.at || !F.ready() || $('.evi') || F.t > 20) continue;
    if (F.santai && shown !== door && Date.now() - fiturAt < 180e3) continue;
    if (!state.seen.ulang && F.udah?.()) { lihat(F); continue; }
    if (!(door.rect ? door.rect() : vis(door.el()))) continue; // out of reach on this screen: the next one may go
    if (shown === door) F.t = (F.t || 0) + 0.2;
    return { F, s: door };
  }
  return null;
}
let guideStep = null;
function guideTick() {
  const g = $('#guide');
  const on = state.seen.intro && !state.seen.tut && $('#dialog').hidden && $('#login').hidden && $('#loading').hidden;
  let step = null, el = null, box = null;
  const war = $('#dialog').hidden && $('#loading').hidden && warStep(guideStep);
  if (war) { const e = war.el(); if (vis(e)) { step = war; el = e; } } else if (on) for (const s of GUIDE) { if (!s.when()) continue; const e = s.el(); if (vis(e)) { step = s; el = e; break; } }
  const fitur = !step && $('#dialog').hidden && $('#login').hidden && $('#loading').hidden && fiturStep(guideStep);
  if (fitur) { const s = fitur.s; if (s.rect) box = s.rect(); else if (vis(s.el())) el = s.el(); if (box || el) { step = s; fiturOn = fitur.F; } }
  if (!step) { g.hidden = true; guideStep = null; return; }
  g.hidden = false;
  g.classList.toggle('war', !!(war || fitur)); g.classList.toggle('bare', !!step.bare);
  if (guideStep !== step) { guideStep = step; el?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); g.querySelector('small').textContent = fitur ? fitur.F.nama : `${war ? 'PANDUAN' : 'TUTORIAL'} ${step.k}`; g.querySelector('p').innerHTML = step.text; g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); }
  const r = box || gameRect(el), W = gameW(), H = gameH(), pad = 5;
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
    'Caranya: <b>RAKIT</b> lebih banyak mesin (skuad maks 5), <b>naikin level</b> lewat misi, dan pasang <b>aksesoris</b> dari GUDANG & TOKO biar POWER naik.',
    'Kejar <b>GRADE</b> tinggi: SSS → EX → GOD → SOVEREIGN. Part makin langka (ASCENDANT, ETERNAL) = grade makin gede.',
    'Tiap hari: beresin <b>OPS HARIAN</b> (diamond), keroyok <b>WORLD BOSS</b> bareng pemain lain, dan pecahin rekor di <b>INFINITE</b>.',
    'Nanti ada lagi: <b>EXPEDITION</b> (nyetir satu mesin naik menara), <b>TURNAMEN</b>, <b>CLAN</b> buat rebutan wilayah, dan <b>TEMPA</b> buat mindahin part antar mesin. Gas!',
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
    '<b>Intinya game ini:</b> lu <b>RAKIT</b> mesin tempur dari part acak, terus kirim ke <b>MISI</b> buat perang. Menang = dapet koin, diamond dan aksesoris buat bikin mesin makin kuat.',
    `Mesin dirakit dengan muter <b>${RODA} roda</b>: jenis mesin, faksi, role, kaki, badan, senjata sampai pilot. Makin langka hasilnya, makin sakti mesinnya.`,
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
const lockLand = () => window.screen.orientation?.lock?.('landscape').catch(() => {});
addEventListener('pointerdown', lockLand, { once: true });
// coming back from the home screen Android can hand the app over in portrait, and the first request often comes too early:
// ask a few times, then on every tap. pointerup runs before a text field gets the focus, so the keyboard opens sideways too.
// unlock first: Android ignores a request for the lock it thinks it already has.
const relock = () => { if (document.hidden || realLand()) return; try { window.screen.orientation?.unlock?.(); } catch { /* not supported */ } lockLand(); };
const wakeLand = () => { for (const ms of [0, 400, 1200]) setTimeout(relock, ms); };
document.addEventListener('visibilitychange', wakeLand);
addEventListener('pageshow', wakeLand);
addEventListener('pointerup', relock, { capture: true });
matchMedia('(orientation: landscape)').addEventListener('change', () => { requestAnimationFrame(() => dispatchEvent(new Event('resize'))); });
$('#rot-go').onclick = () => { localStorage.setItem('bmt.rot', '1'); applyForced(); dispatchEvent(new Event('resize')); };
showLock();
go('hangar');
tintIcons();
requestAnimationFrame(() => dockCenter($('.dock .dock-main'), false));
// Title screen (v13): a Google account is the way in, and the save follows it. Until the server has Google switched on
// (supabase/google.sql), the old nickname entry stays so nobody is locked out.
const setLocal = (sv, at, owner) => { stale = true; localStorage.setItem(KNOWN, JSON.stringify([at])); localStorage.setItem(KEY, JSON.stringify(sv)); localStorage.setItem(SAVED, at); localStorage.setItem(OWNER, owner); sessionStorage.setItem('bmt.enter', '1'); location.reload(); };
// Line this device's save up with the account's. Returns false when the page is about to reload with another save.
async function syncCloud(me, ask) {
  let cloud;
  try {
    // the account's save is mostly the one this device sent last: then its time is all that has to come down
    const mine = localStorage.getItem(OWNER) === me && state.units.length ? known() : [], when = mine.length ? await cloudAt() : 0;
    cloud = when && mine.includes(when) ? { at: when, save: true } : await cloudGet();
  } catch { cloudOn = localStorage.getItem(OWNER) === me; return true; } // no connection: play on, upload later
  const owner = localStorage.getItem(OWNER), at = bootAt, has = state.units.length > 0;
  if (owner && owner !== me) { // the save here belongs to another account: put it aside, never mix
    localStorage.setItem(`${KEY}.${owner}`, localStorage.getItem(KEY) || '');
    setLocal(cloud?.save || blank(), cloud?.at || Date.now(), me); return false;
  }
  const seen = known();
  if (cloud?.save && (owner ? (seen.length ? !seen.includes(cloud.at) : cloud.at > at) : !has || (await ask(cloud)) === 'cloud')) { setLocal(cloud.save, cloud.at, me); return false; }
  localStorage.setItem(OWNER, me); cloudOn = true; cloudSeen = cloud?.at || 0; if (cloudSeen) know(cloudSeen);
  if (!cloud?.save || cloud.at !== at) pushCloud();
  return true;
}
async function loginScreen() {
  const el = $('#login'), body = $('#lg-body');
  const enter = () => {
    sfx.click(); sendLv(myLv());
    el.hidden = true;
    armBack();
    hangar?.cover(false);
    syncMusic();
    if (oldParts.length) { oldPartsSheet(); return; }
    greet();
  };
  const oldPartsSheet = () => {
    save();
    const b = openSheet('PART LAMA JADI KOIN', `<p>Sekarang part mesin cuma dari <b>roda RAKIT</b>. ${oldParts.length} part nganggur di gudang lu udah ditukar jadi:</p><div class="result" data-res></div><p class="note">Part yang kepasang di mesin aman. Yang bisa diganti di mesin: aksesoris dan pilot.</p><div class="actions"><button class="btn" data-ok>MANTAP</button></div>`, greet);
    px(b.querySelector('[data-res]'), `+${oldPartCoin} KOIN`, { scale: 4, color: '#ffd36b' });
    b.querySelector('[data-ok]').onclick = () => { sfx.click(); closeSheet(); };
  };
  const greet = () => {
    if (!state.seen.intro) { setTimeout(intro, 400); return; }
    const prizes = () => clockQ.then(() => { if (loginReady()) warmKiriman(); }).then(() => setTimeout(() => { if (state.seen.tut && loginReady() && screen === 'hangar' && !sheetOpen()) questSheet('login', () => { if (screen === 'hangar') renderHangar(); setTimeout(checkPrizes, 300); }); else checkPrizes(); }, 600));
    const E = evState(), wk = weekId();
    if (E.seen !== wk && state.seen.tut) { E.seen = wk; save(); eventIntro(eventNow(), prizes); }
    else prizes();
  };
  const googleBtn = (label, note) => {
    body.innerHTML = `<button class="lg-google" data-g><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.2 13.7 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.2 6.9-17.5z"/><path fill="#FBBC05" d="M10.4 28.7A14.5 14.5 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.4 0-11.8-4.2-13.6-9.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>${label}</button><p class="note" data-msg>${note}</p>`;
    body.querySelector('[data-g]').onclick = async (e) => { e.currentTarget.disabled = true; body.querySelector('[data-msg]').textContent = 'Membuka Google...'; try { await googleStart(); } catch (er) { googleBtn(label, escH(errText(er))); } };
  };
  const ask = (cloud) => new Promise((res) => {
    const c = cloud.save;
    body.innerHTML = `<p class="note">Akun ini udah punya progres, dan di perangkat ini juga ada. Mau pakai yang mana?</p>
      <button class="btn" data-k="cloud">PROGRES DI AKUN<small>${c.units?.length || 0} mesin · ${c.coin || 0} koin · ${c.diamond || 0} diamond</small></button>
      <button class="btn btn-ghost" data-k="local">PROGRES DI PERANGKAT INI<small>${state.units.length} mesin · ${state.coin} koin · ${state.diamond} diamond</small></button><p class="note">Yang ga dipilih bakal ketimpa.</p>`;
    body.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => res(b.dataset.k); });
  });
  el.hidden = false;
  hangar?.cover(true);
  body.innerHTML = '<p class="note">MENGHUBUNGKAN...</p>';
  const back = await takeRedirect();                  // just returned from Google?
  if (back?.again) { try { await googleStart(true); return; } catch { /* show the button below */ } }
  const on = await googleCheck(), acc = account();
  if (acc.google) {
    body.innerHTML = '<p class="note">MENGAMBIL PROGRES AKUN...</p>';
    if (!(await syncCloud(acc.id, ask))) return;
    if (sessionStorage.getItem('bmt.enter')) { sessionStorage.removeItem('bmt.enter'); }
    let p = cachedProfile();
    if (!p) { try { p = await myProfile() || await setName(`KOMANDAN-${Math.floor(1000 + rand() * 9000)}`); } catch { /* named later from PROFIL */ } }
    renderProf();
    body.innerHTML = `<button class="btn lg-go" data-lg-go>MASUK<small>sebagai ${escH(p?.name || 'KOMANDAN')}</small></button><p class="note">Progres kesimpen di akun Google lu. Nama bisa diganti di PROFIL.</p>`;
    body.querySelector('[data-lg-go]').onclick = enter;
    return;
  }
  if (on) {
    const show = () => googleBtn('MASUK DENGAN GOOGLE', back?.error ? escH(back.error) : cachedProfile() ? `Akun lama <b>${escH(cachedProfile().name)}</b> bakal disambungin, progres tetap aman.` : 'Main wajib login, biar progres lu aman dan bisa dibuka di HP lain.');
    show();
    // installed app: Google can finish in the browser instead of here, so look for the login when the player comes back
    const back2 = () => {
      if (document.hidden) return;
      let u = null; try { u = JSON.parse(localStorage.getItem('bmt.online'))?.user; } catch { /* no session */ }
      if (u && !u.is_anonymous) location.reload(); else show();
    };
    document.addEventListener('visibilitychange', back2);
    addEventListener('pageshow', (e) => { if (e.persisted) back2(); });
    return;
  }
  // Google not switched on yet: a nickname account. There is no way in without an account.
  const p = cachedProfile();
  if (p) {
    body.innerHTML = `<button class="btn lg-go" data-lg-go>MASUK<small>sebagai ${escH(p.name)}</small></button>`;
    body.querySelector('[data-lg-go]').onclick = enter;
  }
  else {
    body.innerHTML = `<label class="lg-lbl">NAMA KOMANDAN</label>
      <input class="name-in" maxlength="16" autocomplete="off" spellcheck="false" placeholder="3-16 huruf/angka">
      <p class="note" data-err></p>
      <button class="btn lg-go" data-lg-on>MASUK<small>bikin nama dulu, cukup sekali</small></button>`;
    const bn = body.querySelector('[data-lg-on]');
    bn.onclick = async () => {
      const input = body.querySelector('input'), err = body.querySelector('[data-err]');
      if (!NAME_RE.test(input.value.trim())) { err.textContent = 'Nama 3-16 huruf/angka (boleh spasi, titik, strip).'; return; }
      bn.disabled = true; err.textContent = 'Masuk...';
      try { const p2 = await setName(input.value); enter(); toast(`HALO, ${p2.name}!`); }
      catch (e) { err.textContent = errText(e); bn.disabled = false; }
    };
  }
}
loginScreen();
window.bmtReady?.(); // the loading screen in index.html
