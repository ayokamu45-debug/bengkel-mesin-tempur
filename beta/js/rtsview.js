// v6.0 DIRECTOR'S CUT — 2.5D STICK-WAR RTS RENDERER & HUD (js/rtsview.js)
// - Clean Stick War HUD: Top-left Resources + Always-On Training Queue (Right-Click Cancel Refund)
//   + Compact In-Match Field Tech Bar (7/8/9) + Active Synergy Pills + Dynamic Boss HP Bar
// - Rich 2.5D Pixel Battlefield: 8-Biome Weather, Parachuting Supply Crates, Rocket/Damage Smoke,
//   Bouncing Shell Casings & Debris, Progressive Fortress Damage, Camera Quick-Jumps (H/M/F)

import {
  WORLD_W, GROUND_Y_MIN, GROUND_Y_MAX, ALLY_BASE_X, FOE_BASE_X, DEFEND_X, FOE_DEFEND_X, TOWER_X,
  SCRAP_NODES, MID_NODES, FOE_NODES, DRONE_SPEC, LEADER_AURA_R, TECH_SPEC,
  stepRTS, canQueueDrone, queueDrone, cancelQueueDrone, canQueueSlot, queueBlueprint, cancelQueueBlueprint,
  canUpgradeTech, buyTechUpgrade, activeOfSlot,
  CARDS, takeCard, callOrbit, orbitCost,
  setStance, castSpell, spellSpot, takeOver, cycleControlled, exitTakeOver, getControlled,
  setManualInput, triggerManualDash, triggerManualAction, triggerManualUlt, setAutoLock,
} from './rts.js?v=115';
import { SPELLS, spellIcon } from './spells.js?v=3';
import { drawMecha2D, artFor, GRADE_COL } from './mecha2d.js?v=101';
import { gradeTag } from './grade.js?v=1';
import { guardOf } from './mecha_art.js?v=16';
import { portrait } from './portrait.js?v=101';
import { lookOf } from './walk.js';
import { GLYPH_H, drawText as drawLetters, measure } from './pixfont.js';
// words as finished pictures: letter by letter they were half of everything painted in a battle
const words = new Map();
function drawText(g, text, x, y, s = 1, col = '#fff', shadow = null) {
  const id = `${text}|${s}|${col}|${shadow || ''}`; let c = words.get(id);
  if (!c) {
    if (words.size > 220) words.delete(words.keys().next().value); // the oldest one goes
    c = document.createElement('canvas'); c.width = Math.max(1, (measure(text) + 1) * s); c.height = (GLYPH_H + 3) * s; drawLetters(c.getContext('2d'), text, 0, 0, s, col, shadow); words.set(id, c);
  }
  g.drawImage(c, Math.round(x), Math.round(y));
}
import { frameDrawn, hemat, skip } from './perf.js?v=2';
import { drawArena } from './arena.js?v=4';
import { drawFoe, foeTop } from './foe_art.js?v=5';
import { drawScrapDrone, drawWasp, droneIcon } from './drone_art.js?v=3';
import { drawEvent } from './event_art.js?v=3';
import { drawRelay, drawRift } from './fieldart.js?v=12';
import { drawAllyBase, drawFoeBase, drawBaseBack } from './bases.js?v=4';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : `${Math.max(0, Math.round(v))}`);

// 12x12 pixel icons
const ICONS = {
  gear: ['....####....', '.##.####.##.', '.##########.', '..########..', '####....####', '###......###', '###......###', '####....####', '..########..', '.##########.', '.##.####.##.', '....####....'],
  squad: ['....####....', '...######...', '...#.##.#...', '...######...', '....####....', '.##########.', '############', '##.######.##', '##.######.##', '...##..##...', '...##..##...', '..###..###..'],
  pick: ['..######....', '.########...', '##....####..', '.......####.', '......######', '.....###.###', '....###...##', '...###....##', '..###.....##', '.###......#.', '###.........', '##..........'],
  fort: ['##..####..##', '##..####..##', '############', '############', '.##########.', '.##########.', '.####..####.', '.###....###.', '.###....###.', '.###....###.', '############', '############'],
  shield: ['############', '############', '##..####..##', '##..####..##', '##..####..##', '############', '############', '.####..####.', '.####..####.', '..###..###..', '...######...', '.....##.....'],
  flag: ['##..........', '#########...', '###########.', '############', '###########.', '#########...', '##..........', '##..........', '##..........', '##..........', '##..........', '####........'],
  swords: ['###......###', '####....####', '.####..####.', '..########..', '...######...', '....####....', '...######...', '##########..', '.####..####.', '.###....###.', '##.##..##.##', '##........##'],
  gun: ['............', '..........#.', '.##########.', '############', '############', '.##########.', '.####.#.....', '.####.#.....', '#######.....', '####........', '####........', '............'],
  x: ['##........##', '###......###', '.###....###.', '..###..###..', '...######...', '....####....', '....####....', '...######...', '..###..###..', '.###....###.', '###......###', '##........##'],
};
const ico = (k) => `<svg class="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="${ICONS[k].map((row, y) => [...row.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')}"/></svg>`;
const TECH_ICON = { mine: 'pick', arms: 'gun', armor: 'shield', base: 'fort' };

// taps arrive in game space when the screen is turned 90deg (body.forced), so measure there too
const rectOf = (el) => (document.body.classList.contains('forced') ? window.gameRect(el) : el.getBoundingClientRect());
export function createRTSView(host, r, { sfx = {}, speed = 1, onEnd, onQuit, onAuto, onSpeed } = {}) {
  let spd = speed || 1;
  let ended = false;
  let raf = 0, lastTs = 0;
  let camX = 0, targetCamX = 0;
  let camZoom = 1.0, targetZoom = 1.0;
  let W = 640, H = 360, VW = 700, VH = 392;
  const L = lookOf(r.biome);

  host.classList.add('wide');
  host.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'rts';
  root.innerHTML = `
    <canvas class="rts-cv"></canvas>

    <!-- HUD: orders and upgrades on top, units at the bottom -->
    <div class="rh-top">
     <div class="rh-row">
      <div class="rh-res">
        <div class="rh-chip rh-scrap" title="Scrap: buat latih unit & upgrade">${ico('gear')}<b data-scrap>0</b><small data-rate>+0/s</small></div>
        <div class="rh-chip rh-pop" title="Populasi pasukan">${ico('squad')}<b data-pop>0/24</b></div>
        <div class="rh-syn" data-syn></div>
      </div>
      <div class="rh-war">
        <div class="rh-side ally"><i data-ahp></i><b data-ahpt>BENGKEL</b></div>
        <div class="rh-clock"><b data-time>00:00</b><small data-mode></small></div>
        <div class="rh-side foe"><i data-fhp></i><b data-fhpt>MUSUH</b></div>
      </div>
      <div class="rh-util">
        <button data-zoom title="Jarak Kamera (Scroll Mouse)">LUAS</button>
        <button data-auto title="Komandan otomatis">AUTO</button>
        <button data-spd title="Kecepatan">${spd}x</button>
        <button data-quit title="Keluar misi">${ico('x')}</button>
      </div>
     </div>
     <div class="rh-row">
      <div class="rto-card">
        <div class="rto-head">
          <button data-sw="-1" title="Unit Sebelumnya">◂</button>
          <b data-cu-name>UNIT</b>
          <em class="rto-streak" data-streak hidden></em>
          <button data-sw="1" title="Unit Berikutnya (Tab)">▸</button>
        </div>
        <div class="rto-bar hp"><i data-cu-hp></i><small data-cu-hpt>HP</small></div>
        <div class="rto-bar chg"><i data-cu-chg></i><small data-cu-chgt>AIM / CHARGE</small></div>
      </div>
      <div class="rh-mid"><div class="rh-stance">
        <button data-st="garrison" title="Garrison (Z): masuk Bengkel, turret aktif">${ico('fort')}<b>TAHAN</b></button>
        <button data-st="defend" title="Defend (X): jaga tambang">${ico('shield')}<b>JAGA</b></button>
        <button data-st="mid" title="Tengah (C): rebut & jaga menara tengah">${ico('flag')}<b>TENGAH</b></button>
        <button data-st="attack" title="Attack (V): semua maju!">${ico('swords')}<b>SERBU</b></button>
      </div>
        <canvas class="rts-mini" width="520" height="12"></canvas>
      </div>
      <div class="rh-tech" data-tech></div>
     </div>
     <div class="rh-boss" data-boss hidden><i data-bhp></i><b data-bname>BOSS</b><em data-brage hidden>NGAMUK!</em></div>
    </div>

    <div class="rh-card" data-cards role="dialog" aria-label="Pilih kartu" hidden></div>
    <div class="rh-spell" data-spells>${r.spells.map((q, i) => `<button data-sp="${i}" style="--c:${SPELLS[q.key].col}" title="Tombol ${'TYU'[i]}: ${SPELLS[q.key].name}" aria-label="Spell ${SPELLS[q.key].name}">${spellIcon(q.key)}<i></i><b></b></button>`).join('')}${r.mode === 'infinite' ? `<button class="orb" data-orbit title="Tombol O: serangan orbit, bayar scrap">${spellIcon('orbit')}<small></small></button>` : ''}</div>
    <!-- BOTTOM: unit cards in the left corner, plus the take over controls while a unit is driven -->
    <div class="rts-to" data-to>
      <div class="rto-left">
        <div class="rto-pad" data-pad>
          <div class="rto-pad-ring"></div>
          <div class="rto-knob" data-knob></div>
          <span class="p-u">▲</span><span class="p-d">▼</span><span class="p-l">◀</span><span class="p-r">▶</span>
        </div>
      </div>

      <div class="rh-dock" data-qbar></div>

      <div class="rto-right">
        <button class="rto-btn block" data-act="block" hidden><b>BLOCK</b><small>PARRY</small></button>
        <button class="rto-btn lock" data-act="lock" title="Auto Lock: bidik otomatis musuh terdekat (L)"><b>LOCK</b><small data-lock-t>MATI</small></button>
        <button class="rto-btn dash" data-act="dash"><b>DASH</b><small data-dash-t>SHIFT</small><i data-dash-cd></i></button>
        <button class="rto-btn ult" data-act="ult"><i data-ult-fill></i><b data-ult-lbl>ULTI</b><small data-ult-pct>0%</small></button>
        <button class="rto-btn fire" data-act="fire"><b data-fire-lbl>TEMBAK</b><small data-fire-sub>TAHAN</small></button>
        <button class="rto-btn exit" data-act="exit" title="Keluar Take Over (Esc)">✕</button>
      </div>
    </div>
  `;
  host.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const hudEl = $('.rh-top'), dockEl = $('.rh-dock');
  let groundY = 0;
  const cv = $('.rts-cv'), pg = cv.getContext('2d'); // painted at the size of the art, the page stretches it
  const mCv = $('.rts-mini'), mg = mCv.getContext('2d');

  let hudAt = -1e9, hudPx = 0;
  function resize() {
    W = Math.max(320, host.clientWidth || window.innerWidth);
    H = Math.max(200, host.clientHeight || window.innerHeight);
    VH = Math.round(clamp(384 / camZoom, 290, 510));
    VW = Math.max(520, Math.round(VH * (W / H)));
    // the lowest lane (ground + 41) stays clear of the unit cards
    groundY = Math.round(Math.min(VH * 0.755, VH * (1 - (dockEl.offsetHeight ? (rectOf(host).bottom - rectOf(dockEl).top) / rectOf(host).height : 0)) - 44));
    if (cv.width !== VW || cv.height !== VH) { cv.width = VW; cv.height = VH; }
    hudAt = -1e9;
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  const worldViewW = () => VW * 1.78;
  const maxCamX = () => Math.max(0, WORLD_W - worldViewW());
  const hudH = () => { const n = performance.now(); if (n - hudAt > 500) { hudAt = n; hudPx = Math.round((rectOf(hudEl).height / rectOf(cv).height) * VH); } return hudPx; }; // bottom of the top bar, in picture px; asking the page every picture is slow
  const w2pX = (wx) => ((wx - camX) / worldViewW()) * VW;
  const p2wX = (px) => camX + (px / VW) * worldViewW();
  // 2.5D ground belt: depth spreads +/- 41px vertically around groundY (set in resize)
  const groundCenterY = () => groundY;
  const depthScale = () => 0.85;
  const w2pY = (wy, wz = 0) => groundCenterY() + wy * depthScale() + wz;

  // ---- BUILD THE TRAINING QUEUE BAR (bottom left, always accessible) ----
  const qbarEl = $('[data-qbar]');
  function buildQueueBar() {
    const slot0 = `<button class="rq-slot drone" data-buy="drone" title="Tombol 1: Latih Drone Scrap">
      <span class="rq-key">1</span>
      <img src="${droneIcon()}" alt="">
      <i class="rq-shut" data-dshut></i>
      <b class="rq-cost">${ico('gear')}${DRONE_SPEC.cost}</b>
      <em class="rq-q" data-dq hidden></em>
      <span class="rq-why" data-dwhy></span>
      <i class="rq-prog" data-dprog></i>
    </button>`;
    const slots = r.deck.map((sl, i) => {
      const p = sl.p;
      const gCol = sl.isLeader ? '#ffd652' : (GRADE_COL[p.grade] || '#45e3ff');
      const img = portrait(p.by, { size: 96, grade: p.grade });
      const cls = sl.isLeader ? 'ldr' : (p.isUnique ? 'uniq' : '');
      const roleTip = sl.isLeader
        ? '★ LEADER (1× · +35% HP · +20% ATK · Aura +10%)'
        : sl.maxActive ? `Maks ${sl.maxActive}× aktif` : 'Bebas sesuai POP';
      return `<button class="rq-slot ${cls}" data-buy="${i}" style="--gc:${gCol}" title="Tombol ${i + 2}: ${esc(p.name)} (${p.grade}) · ${roleTip} · ⚙${p.cost} · POP ${p.pop}">
        <span class="rq-key">${sl.isLeader ? '★' : i + 2}</span>
        <span class="rq-gr" style="color:${GRADE_COL[p.grade] || '#45e3ff'}">${gradeTag(p.grade)}</span>
        <img src="${img}" alt="">
        <i class="rq-shut" data-shut="${i}"></i>
        <b class="rq-cost">${ico('gear')}${p.cost}</b>
        <em class="rq-q" data-q="${i}" hidden></em>
        <span class="rq-why" data-why="${i}"></span>
        <i class="rq-prog" data-prog="${i}"></i>
      </button>`;
    }).join('');
    qbarEl.innerHTML = slot0 + slots;
  }
  buildQueueBar();

  qbarEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (!b || r.over) return;
    const k = b.dataset.buy;
    if (e.shiftKey) {
      if (k === 'drone') cancelQueueDrone(r);
      else cancelQueueBlueprint(r, Number(k));
      return;
    }
    if (k === 'drone') { if (!queueDrone(r)) sfx.click?.(); }
    else { if (!queueBlueprint(r, Number(k))) sfx.click?.(); }
  });
  qbarEl.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('[data-buy]');
    if (!b || r.over) return;
    e.preventDefault();
    const k = b.dataset.buy;
    if (k === 'drone') cancelQueueDrone(r);
    else cancelQueueBlueprint(r, Number(k));
  });

  // ---- v6.0 FIELD TECH UPGRADE BAR & ACTIVE SYNERGY CHIPS ----
  const techEl = $('[data-tech]');
  const TECH_KEYS = ['mine', 'arms', 'armor', 'base'];
  techEl.innerHTML = TECH_KEYS.map((tk, idx) => {
    const sp = TECH_SPEC[tk], fix = tk === 'armor' ? ` · tiap beli juga benerin ${Math.round(sp.fix * 100)}% HP pasukan` : '';
    return `<button class="rt-btn" data-up="${tk}" title="Tombol ${(idx + 7) % 10}: ${sp.name}${fix}">
      ${ico(TECH_ICON[tk])}<b>${sp.name}</b>
      <span class="rt-now"></span><span class="rt-next"></span>
      <span class="rt-foot"><span class="rt-pips">${'<i></i>'.repeat(sp.costs.length)}</span><small></small></span>
    </button>`;
  }).join('');
  const TECH_SHORT = {
    mine: (lv) => [['HASIL', TECH_SPEC.mine.mine * lv]],
    arms: (lv) => [['ATK', TECH_SPEC.arms.atk * lv], ['SPD', TECH_SPEC.arms.aspd * lv]],
    armor: (lv) => [['HP', TECH_SPEC.armor.hp * lv]],
    base: (lv) => [['HP', TECH_SPEC.base.fort * lv]],
  };
  const pctOf = (list) => list.map(([l, v]) => `${l} ${Math.round(v * 100)}%`).join(' ');
  techEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-up]');
    if (!b || r.over) return;
    if (!buyTechUpgrade(r, b.dataset.up)) sfx.click?.();
  });

  const synEl = $('[data-syn]');
  if (r.syn?.list?.length) {
    synEl.innerHTML = r.syn.list.map((s) => `<span class="rsyn-chip" title="${esc(s.text)}">✦ ${s.key} ${s.n}</span>`).join('');
  } else {
    synEl.hidden = true;
  }

  root.querySelectorAll('[data-st]').forEach((b) => {
    b.addEventListener('click', () => {
      if (r.over) return;
      setStance(r, b.dataset.st);
      if (b.dataset.st === 'garrison' && !r.ctrlId) targetCamX = 0;
    });
  });

  // ---- SPELL: tap the button, then tap the spot. A second tap on the button picks the busiest spot by itself.
  const spBtns = [...root.querySelectorAll('[data-sp]')];
  let armed = null, aimAt = null, looked = false; // which spell waits for a spot, and where the finger is
  const fireSpell = (i, x) => { armed = aimAt = null; if (castSpell(r, i, x)) sfx.skill?.(); else sfx.click?.(); };
  function tapSpell(i) {
    const q = r.spells[i];
    if (!q || r.over) return;
    if (q.cd > 0) { sfx.click?.(); return; }
    if (armed === i || !SPELLS[q.key].aim) return fireSpell(i, null);
    armed = i; aimAt = null; looked = false; sfx.click?.(); // the camera stays where the player has it
  }
  spBtns.forEach((b, i) => { b.addEventListener('click', () => tapSpell(i)); });
  const orbBtn = $('[data-orbit]');
  orbBtn?.addEventListener('click', () => { if (!callOrbit(r)) sfx.click?.(); });

  // INFINITE: the fight waits while three cards lie on the table
  const cardEl = $('[data-cards]');
  let shown = null, cardT = 0;
  function cards(dt) {
    if (r.offer !== shown) {
      shown = r.offer; cardT = 0; cardEl.hidden = !shown;
      if (shown) {
        cardEl.innerHTML = `<b>PILIH 1 KARTU</b><small>Gelombang ${r.wave} beres. Efeknya nempel sampai Infinite ini selesai.</small><div>${shown.map((k) => `<button data-card-pick="${k}" style="--c:${CARDS[k].col}"><b>${CARDS[k].name}</b><span>${CARDS[k].text}</span>${r.took[k] ? `<em>PUNYA ${r.took[k]}</em>` : ''}</button>`).join('')}</div>`;
        cardEl.querySelectorAll('[data-card-pick]').forEach((b) => { b.onclick = () => { if (cardT > 0.35) takeCard(r, b.dataset.cardPick); }; });
        sfx.skill?.();
      }
    }
    cardT += dt;
    if (shown && r.auto && cardT > 2.5) takeCard(r, shown[0]);
  }
  const spellX = (e) => { const rect = rectOf(cv); return p2wX(((e.clientX - rect.left) / rect.width) * VW); };

  const ZOOM_PRESETS = [{ z: 0.78, label: 'SUPER' }, { z: 1.0, label: 'LUAS' }, { z: 1.24, label: 'DEKAT' }];
  let zoomIdx = 1;
  $('[data-zoom]').addEventListener('click', () => {
    zoomIdx = (zoomIdx + 1) % ZOOM_PRESETS.length;
    targetZoom = ZOOM_PRESETS[zoomIdx].z;
    $('[data-zoom]').textContent = ZOOM_PRESETS[zoomIdx].label;
    sfx.click?.();
  });
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    targetZoom = clamp(targetZoom * (e.deltaY > 0 ? 0.9 : 1.11), 0.74, 1.32);
    $('[data-zoom]').textContent = targetZoom < 0.88 ? 'SUPER' : targetZoom > 1.14 ? 'DEKAT' : 'LUAS';
  }, { passive: false });

  $('[data-auto]').addEventListener('click', () => { sfx.click?.(); if (onAuto?.(!r.auto) !== false) r.auto = !r.auto; });
  $('[data-spd]').addEventListener('click', () => {
    spd = spd >= 2 ? 1 : 2;
    $('[data-spd]').textContent = `${spd}x`;
    onSpeed?.(spd);
    sfx.click?.();
  });
  $('[data-quit]').addEventListener('click', () => onQuit?.());

  // ---- FLOATING 2.5D TOUCH THUMBSTICK ----
  const padEl = $('[data-pad]'), knobEl = $('[data-knob]');
  let padPid = null;
  const updatePad = (clientX, clientY) => {
    const rect = rectOf(padEl);
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx, dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    const nx = d > 6 ? (dx / Math.max(d, maxR)) : 0;
    const ny = d > 6 ? (dy / Math.max(d, maxR)) : 0;
    const kx = clamp(dx, -maxR, maxR), ky = clamp(dy, -maxR, maxR);
    knobEl.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    setManualInput(r, {
      left: nx < -0.25, right: nx > 0.25,
      up: ny < -0.25, down: ny > 0.25,
    });
  };
  const resetPad = () => {
    padPid = null;
    knobEl.style.transform = 'translate(0, 0)';
    setManualInput(r, { left: false, right: false, up: false, down: false });
  };
  padEl.addEventListener('pointerdown', (e) => { e.preventDefault(); padPid = e.pointerId; padEl.setPointerCapture?.(e.pointerId); updatePad(e.clientX, e.clientY); });
  padEl.addEventListener('pointermove', (e) => { if (padPid === e.pointerId) updatePad(e.clientX, e.clientY); });
  padEl.addEventListener('pointerup', (e) => { if (padPid === e.pointerId) resetPad(); });
  padEl.addEventListener('pointercancel', (e) => { if (padPid === e.pointerId) resetPad(); });

  let finger = matchMedia('(pointer: coarse)').matches;
  const bindHold = (sel, key, onTap = null) => {
    const el = $(sel);
    if (!el) return;
    const down = (e) => {
      e.preventDefault();
      el.classList.add('down');
      setManualInput(r, { [key]: true });
      onTap?.();
    };
    const up = (e) => {
      if (!el.classList.contains('down')) return;
      e.preventDefault();
      el.classList.remove('down');
      setManualInput(r, { [key]: false });
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  };
  // A phone sends no click for a second finger while the first one holds the stick: such a finger presses its button right here.
  let two = null, twoAt = 0;
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') finger = true;
    if (e.pointerType !== 'touch' || e.isPrimary) return;
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    two = null; b.click(); two = b; twoAt = performance.now();
  });
  root.addEventListener('click', (e) => { if (two && e.isTrusted && e.target.closest('button') === two && performance.now() - twoAt < 700) { e.stopPropagation(); e.preventDefault(); two = null; } }, true); // if the click comes after all: not twice

  bindHold('[data-act="fire"]', 'fire', () => triggerManualAction(r));
  bindHold('[data-act="block"]', 'block');

  $('[data-act="dash"]').addEventListener('click', () => triggerManualDash(r));
  $('[data-act="ult"]').addEventListener('click', () => triggerManualUlt(r));
  $('[data-act="exit"]').addEventListener('click', () => exitTakeOver(r));
  // auto lock preference is remembered between matches
  const toggleLock = (on = !r.input.lock) => {
    setAutoLock(r, on);
    try { localStorage.setItem('bmt.lock', on ? '1' : '0'); } catch { /* storage off */ }
    sfx.click?.();
  };
  try { if (localStorage.getItem('bmt.lock') === '1') setAutoLock(r, true); } catch { /* storage off */ }
  $('[data-act="lock"]').addEventListener('click', () => toggleLock());
  root.querySelectorAll('[data-sw]').forEach((b) => {
    b.addEventListener('click', () => cycleControlled(r, Number(b.dataset.sw)));
  });

  // ---- KEYBOARD CONTROLS (Stick War + Action Micro!) ----
  const onKeyDown = (e) => {
    if (r.over) return;
    const k = e.key.toLowerCase();
    // Keys 1..6 ALWAYS queue training slots (even mid-Take Over!)
    if (k === '1') { queueDrone(r); return; }
    if (k >= '2' && k <= '6') { queueBlueprint(r, Number(k) - 2); return; }
    // Keys 7..9 ALWAYS trigger Field Tech upgrades!
    if (k === '7') { buyTechUpgrade(r, 'mine'); return; }
    if (k === '8') { buyTechUpgrade(r, 'arms'); return; }
    if (k === '9') { buyTechUpgrade(r, 'armor'); return; }
    if (k === '0') { buyTechUpgrade(r, 'base'); return; }
    // Stances: Z / X / C / V
    if (k === 'z') { setStance(r, 'garrison'); return; }
    if (k === 'x') { setStance(r, 'defend'); return; }
    if (k === 'c') { setStance(r, 'mid'); return; }
    if (k === 'v') { setStance(r, 'attack'); return; }
    if (k === 'o' && !e.repeat) { callOrbit(r); return; }
    if ('tyu'.includes(k) && !e.repeat) { tapSpell('tyu'.indexOf(k)); return; }
    if (k === 'escape' && armed != null) { armed = null; return; }
    // Quick Camera Jump: H (Base) / M (Mid Tower) / F (Frontline)
    if (!r.ctrlId && k === 'h') { targetCamX = 0; return; }
    if (!r.ctrlId && k === 'm') { targetCamX = clamp(TOWER_X - worldViewW() * 0.5, 0, maxCamX()); return; }
    if (!r.ctrlId && k === 'f') {
      const front = r.allies.filter((a) => a.alive && !a.inBase).reduce((mx, a) => Math.max(mx, a.x), DEFEND_X);
      targetCamX = clamp(front - worldViewW() * 0.42, 0, maxCamX());
      return;
    }
    if (k === 'escape') { exitTakeOver(r); return; }
    if (k === 'tab') { e.preventDefault(); cycleControlled(r, 1); return; }

    if (r.ctrlId) {
      if (k === 'a' || k === 'arrowleft') setManualInput(r, { left: true });
      if (k === 'd' || k === 'arrowright') setManualInput(r, { right: true });
      if (k === 'w' || k === 'arrowup') setManualInput(r, { up: true });
      if (k === 's' || k === 'arrowdown') setManualInput(r, { down: true });
      if (k === 'shift' && !e.repeat) triggerManualDash(r);
      if (k === 'e') setManualInput(r, { block: true });
      if ((k === ' ' || k === 'j') && !e.repeat) { setManualInput(r, { fire: true }); triggerManualAction(r); }
      if (k === 'q' || k === 'k') triggerManualUlt(r);
      if (k === 'l' && !e.repeat) toggleLock();
    } else {
      if (k === 'a' || k === 'arrowleft') targetCamX = clamp(targetCamX - 240, 0, maxCamX());
      if (k === 'd' || k === 'arrowright') targetCamX = clamp(targetCamX + 240, 0, maxCamX());
    }
  };
  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft') setManualInput(r, { left: false });
    if (k === 'd' || k === 'arrowright') setManualInput(r, { right: false });
    if (k === 'w' || k === 'arrowup') setManualInput(r, { up: false });
    if (k === 's' || k === 'arrowdown') setManualInput(r, { down: false });
    if (k === 'e') setManualInput(r, { block: false });
    if (k === ' ' || k === 'j') setManualInput(r, { fire: false });
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // ---- CANVAS MOUSE AIMING (Take Over) & PAN / CLICK-TO-TAKE-OVER (Normal) ----
  let drag = null;
  let aimPointerDown = false, spellPid = null;
  const updateAimFromClient = (clientX, clientY) => {
    const ctrl = getControlled(r);
    if (!ctrl) return;
    const rect = rectOf(cv);
    const px = ((clientX - rect.left) / rect.width) * VW;
    const py = ((clientY - rect.top) / rect.height) * VH;
    const wx = p2wX(px);
    const wz = py - w2pY(ctrl.y, 0);
    setManualInput(r, { aimX: wx, aimZ: clamp(wz, -170, 20), aimActive: true });
  };

  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    if (r.over) return;
    if (armed != null) { spellPid = e.pointerId; drag = { id: e.pointerId, x0: e.clientX, lx: e.clientX, y0: e.clientY, moved: 0 }; cv.setPointerCapture?.(e.pointerId); return; } // tap = fire there, drag = move the camera
    const ctrl = getControlled(r);
    if (ctrl) {
      updateAimFromClient(e.clientX, e.clientY);
      if (e.button === 2) {
        if (ctrl.isMelee) setManualInput(r, { block: true });
        else triggerManualDash(r);
        return;
      }
      aimPointerDown = true;
      setManualInput(r, { fire: true });
      triggerManualAction(r);
      return;
    }
    drag = { id: e.pointerId, x0: e.clientX, lx: e.clientX, y0: e.clientY, moved: 0 };
    cv.setPointerCapture?.(e.pointerId);
  });
  cv.addEventListener('pointermove', (e) => {
    if (armed != null && spellPid !== e.pointerId) { if (e.pointerType === 'mouse') aimAt = spellX(e); return; }
    if (r.ctrlId && armed == null) {
      updateAimFromClient(e.clientX, e.clientY);
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.lx;
    drag.lx = e.clientX;
    drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y0) * 0.2;
    if (armed != null) looked = true;
    targetCamX = clamp(targetCamX - dx * (worldViewW() / W), 0, maxCamX());
  });
  const endPointer = (e) => {
    if (spellPid === e.pointerId) { const tap = drag && drag.moved < 12; spellPid = drag = null; if (tap && armed != null && e.type === 'pointerup') fireSpell(armed, spellX(e)); return; }
    if (e.button === 2 && r.ctrlId) { setManualInput(r, { block: false }); return; }
    if (aimPointerDown) {
      aimPointerDown = false;
      setManualInput(r, { fire: false });
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const wasTap = drag.moved < 12;
    drag = null;
    if (!wasTap || r.over) return;

    const rect = rectOf(cv);
    const sx = ((e.clientX - rect.left) / rect.width) * VW;
    const sy = ((e.clientY - rect.top) / rect.height) * VH;
    const wx = p2wX(sx);

    let best = null, bd = 54;
    for (const a of r.allies) {
      if (!a.alive || a.inBase) continue;
      const uy = w2pY(a.y, a.air ? -50 : -22);
      const d = Math.hypot((a.x - wx) * 0.6, uy - sy);
      if (d < bd) { bd = d; best = a; }
    }
    if (!best) {
      for (const dr of r.drones) {
        if (!dr.alive || dr.inBase) continue;
        const uy = w2pY(dr.y, -12);
        const d = Math.hypot((dr.x - wx) * 0.65, uy - sy);
        if (d < bd) { bd = d; best = dr; }
      }
    }
    if (best) takeOver(r, best.id);
  };
  cv.addEventListener('pointerup', endPointer);
  cv.addEventListener('pointercancel', endPointer);

  // Minimap scrub
  let mDrag = false;
  const miniJump = (e) => {
    const rect = rectOf(mCv);
    const frac = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    if (r.ctrlId) exitTakeOver(r);
    targetCamX = clamp(frac * WORLD_W - worldViewW() * 0.5, 0, maxCamX());
  };
  mCv.addEventListener('pointerdown', (e) => { mDrag = true; miniJump(e); });
  window.addEventListener('pointermove', (e) => { if (mDrag) miniJump(e); });
  window.addEventListener('pointerup', () => { mDrag = false; });

  // ---- v7.0 RICH 2.5D PIXEL-ART 8-BIOME SKYLINE & TEXTURED TERRAIN ----
  function drawSkyAndTerrain() {
    const gTop = Math.round(w2pY(GROUND_Y_MIN, -10));
    // v11 whole-field backdrop (arena.js); its layers never depend on the zoom
    const k = VW / worldViewW();
    drawArena(pg, { biome: r.biome || 'concrete', VW, VH, gTop, lip: 108, lane: 51, camX, k, W: Math.ceil(WORLD_W / 1.78), t: r.t, low: hemat() });

    // Ground scorch craters with glowing pixel embers!
    for (const dc of r.decals) {
      const dx = Math.round(w2pX(dc.x)), dy = Math.round(w2pY(dc.y, 0));
      if (dx < -40 || dx > VW + 40) continue;
      const a = clamp(1 - dc.t / dc.dur, 0, 0.65);
      const rx = Math.max(7, Math.round(dc.r * 0.52)), ry = Math.max(3, Math.round(dc.r * 0.22));
      pg.save(); pg.globalAlpha = a;
      pg.fillStyle = '#080b10'; pg.fillRect(dx - rx, dy - ry, rx * 2, ry * 2);
      pg.fillStyle = '#181e28'; pg.fillRect(dx - rx + 2, dy - ry - 1, rx * 2 - 4, 1);
      if (dc.t < 3.5) { pg.fillStyle = '#ff6a2a'; pg.fillRect(dx - 2, dy, 4, 1); }
      pg.restore();
    }
  }

  // ---- v6.0 8-BIOME ATMOSPHERIC WEATHER PARTICLES ----
  const weatherSeeds = Array.from({ length: 34 }, (_, i) => ({
    x: (i * 97 + 13) % 1000,
    y: (i * 53 + 29) % 1000,
    spd: 0.7 + (i % 5) * 0.18,
    sz: (i % 3 === 0) ? 2 : 1,
  }));
  function drawBiomeWeather() {
    const bm = r.biome || 'concrete';
    pg.save();
    for (let i = 0; i < weatherSeeds.length; i++) {
      const w = weatherSeeds[i];
      if (bm === 'orbit') { // meteors far off
        if (i > 6) break;
        const q = (r.t * 0.32 * w.spd + w.y / 1000) % 1.6, px = VW * 1.1 - q * VW + (w.x - 500) * 0.8 - camX * 0.02, py = -20 + q * VH * 0.55;
        if (q > 1) continue;
        for (let j = 7; j >= 0; j--) { pg.fillStyle = j < 2 ? '#fff3c4' : j < 4 ? 'rgba(255,176,58,0.7)' : 'rgba(255,92,240,0.35)'; pg.fillRect(Math.round(px + j * 4), Math.round(py - j * 3), 2, 2); }
      } else if (bm === 'snow') {
        const px = ((w.x + r.t * 18 * w.spd - camX * 0.18) % VW + VW) % VW;
        const py = ((w.y + r.t * 36 * w.spd) % VH + VH) % VH;
        pg.fillStyle = 'rgba(235, 248, 255, 0.72)';
        pg.fillRect(Math.round(px), Math.round(py), w.sz + 1, w.sz + 1);
      } else if (bm === 'ash' || bm === 'ruins') {
        const px = ((w.x - r.t * 20 * w.spd - camX * 0.15) % VW + VW) % VW;
        const py = ((w.y - r.t * 24 * w.spd) % VH + VH) % VH;
        pg.fillStyle = bm === 'ash' && i % 3 === 0 ? 'rgba(255, 132, 42, 0.85)' : 'rgba(180, 165, 155, 0.45)';
        pg.fillRect(Math.round(px), Math.round(py), w.sz, w.sz);
      } else if (bm === 'neon') {
        const px = ((w.x - r.t * 45 * w.spd - camX * 0.22) % VW + VW) % VW;
        const py = ((w.y + r.t * 180 * w.spd) % VH + VH) % VH;
        pg.fillStyle = i % 2 === 0 ? 'rgba(69, 227, 255, 0.42)' : 'rgba(255, 58, 216, 0.36)';
        pg.fillRect(Math.round(px), Math.round(py), 1, 7);
      } else if (bm === 'desert') {
        const px = ((w.x - r.t * 95 * w.spd - camX * 0.25) % VW + VW) % VW;
        const py = ((w.y + Math.sin(r.t * 2 + i) * 10) % VH + VH) % VH;
        pg.fillStyle = 'rgba(255, 214, 138, 0.32)';
        pg.fillRect(Math.round(px), Math.round(py), 7, 1);
      } else if (bm === 'toxic' || bm === 'jungle') {
        const px = ((w.x + Math.sin(r.t * 1.4 + i) * 22 - camX * 0.12) % VW + VW) % VW;
        const py = ((w.y - r.t * 14 * w.spd) % VH + VH) % VH;
        pg.fillStyle = bm === 'toxic' ? 'rgba(180, 255, 58, 0.58)' : 'rgba(140, 255, 160, 0.52)';
        pg.fillRect(Math.round(px), Math.round(py), 2, 2);
      } else if (i % 2 === 0) {
        const px = ((w.x - r.t * 14 * w.spd - camX * 0.12) % VW + VW) % VW;
        const py = ((w.y + r.t * 8 * w.spd) % VH + VH) % VH;
        pg.fillStyle = 'rgba(190, 215, 235, 0.22)';
        pg.fillRect(Math.round(px), Math.round(py), 2, 1);
      }
    }
    pg.restore();
  }

  function drawSupplyCrates() {
    for (const cr of r.crates) {
      const sx = Math.round(w2pX(cr.x));
      if (sx < -40 || sx > VW + 40) continue;
      const sway = cr.landed ? 0 : Math.round(Math.sin(cr.t * 5) * 6);
      const gy = Math.round(w2pY(cr.y, 0));
      const cy = Math.round(w2pY(cr.y, cr.z));

      // Ground landing shadow & pulse ring
      pg.fillStyle = 'rgba(0,0,0,0.38)';
      pg.fillRect(sx - 10, gy + 1, 20, 4);
      if (cr.landed) {
        const p = (r.t * 2) % 1;
        pg.strokeStyle = `rgba(255, 214, 82, ${(1 - p) * 0.7})`;
        pg.lineWidth = 1.5;
        pg.beginPath(); pg.ellipse(sx, gy + 2, 10 + p * 16, 4 + p * 6, 0, 0, Math.PI * 2); pg.stroke();
      } else {
        // Parachute canopy + cords!
        pg.strokeStyle = 'rgba(220, 235, 250, 0.65)';
        pg.lineWidth = 1;
        pg.beginPath();
        pg.moveTo(sx + sway - 12, cy - 26); pg.lineTo(sx + sway - 5, cy - 11);
        pg.moveTo(sx + sway + 12, cy - 26); pg.lineTo(sx + sway + 5, cy - 11);
        pg.stroke();
        pg.fillStyle = '#0c1118'; pg.fillRect(sx + sway - 14, cy - 34, 28, 10);
        pg.fillStyle = '#ffd24a'; pg.fillRect(sx + sway - 13, cy - 33, 26, 8);
        pg.fillStyle = '#fff3b0'; pg.fillRect(sx + sway - 5, cy - 33, 10, 8);
      }

      // Armored golden scrap crate
      const bx = sx + sway;
      pg.fillStyle = '#0b1018'; pg.fillRect(bx - 9, cy - 13, 18, 14);
      pg.fillStyle = '#d99a1e'; pg.fillRect(bx - 8, cy - 12, 16, 12);
      pg.fillStyle = '#ffe27a'; pg.fillRect(bx - 8, cy - 12, 16, 3);
      pg.fillStyle = '#5bff9b'; pg.fillRect(bx - 2, cy - 8, 4, 4);
      drawText(pg, `+${cr.reward}`, bx - 12, cy - 22, 1, '#5bff9b', '#000');
    }
  }

  function drawScrapNodes() {
    const ctrl = getControlled(r);
    const drawNode = (node, col, label) => {
      const sx = Math.round(w2pX(node.x)), sy = Math.round(w2pY(node.y, 0));
      if (sx < -45 || sx > VW + 45) return;

      // Shadow
      pg.fillStyle = 'rgba(0,0,0,0.38)';
      pg.fillRect(sx - 19, sy + 1, 38, 5);
      // Metallic salvage crystal cluster
      pg.fillStyle = '#11161f'; pg.fillRect(sx - 18, sy - 11, 36, 13);
      pg.fillStyle = '#4c5969'; pg.fillRect(sx - 16, sy - 9, 32, 10);
      pg.fillStyle = '#7e90a4'; pg.fillRect(sx - 11, sy - 15, 22, 8);
      pg.fillStyle = col;
      pg.fillRect(sx - 9, sy - 13, 6, 4); pg.fillRect(sx + 3, sy - 8, 6, 4); pg.fillRect(sx - 1, sy - 17, 4, 5);
      if (Math.sin(r.t * 6 + node.x) > 0.25) { pg.fillStyle = '#ffffff'; pg.fillRect(sx - 8, sy - 14, 2, 2); }
      drawText(pg, label, sx - Math.round(measure(label) / 2), sy + 6, 1, col, '#000');

      // Active Rhythm Mining Ring when player Take Over Drone is close!
      if (ctrl?.isDrone && Math.hypot(ctrl.x - node.x, (ctrl.y - node.y) * 1.4) < 76) {
        const beat = r.mineBeat;
        const sweet = beat >= 0.62 && beat <= 0.98;
        const rad = 26 - beat * 16;
        pg.strokeStyle = sweet ? '#5bff9b' : '#ffd24a';
        pg.lineWidth = sweet ? 2.5 : 1.5;
        pg.beginPath(); pg.arc(sx, sy - 8, Math.max(5, rad), 0, Math.PI * 2); pg.stroke();
        if (sweet) drawText(pg, 'TAP!', sx - 10, sy - 30, 1, '#5bff9b', '#000');
      }
    };
    for (const n of SCRAP_NODES) drawNode(n, '#ffd24a', 'SCRAP');
    for (const n of MID_NODES) drawNode(n, '#5bff9b', 'RICH+');
    if (r.mode === 'campaign') for (const n of FOE_NODES) drawNode(n, '#ff7a52', 'MUSUH');
  }

  function drawCenterTower() {
    const tx = Math.round(w2pX(TOWER_X)), ty = Math.round(w2pY(-26, 0));
    if (tx < -140 || tx > VW + 140) return;
    const zW = Math.round(235 * (VW / worldViewW()));
    const zTop = Math.round(w2pY(GROUND_Y_MIN, 0)), zH = Math.round((GROUND_Y_MAX - GROUND_Y_MIN) * depthScale());
    drawRelay(pg, tx, ty, { t: r.t, owner: r.tower.owner, cap: r.tower.cap, zW, zTop, zH });
  }

  function drawDrone(d) {
    if (!d.alive || d.inBase) return;
    const x = Math.round(w2pX(d.x));
    if (x < -40 || x > VW + 40) return;
    const gy = Math.round(w2pY(d.y, 0));
    const y = Math.round(gy - 12 + Math.sin(d.bob * 6) * 2);
    const isAlly = d.side === 'ally';
    const isCtrl = isAlly && r.ctrlId === d.id;
    if (!isAlly) {
      drawFoe(pg, d, 'scav', r.biome, x, y, gy);
      if (d.st === 'mining' || d.swing > 0.1) { pg.fillStyle = '#ff4d6a'; pg.fillRect(d.dir > 0 ? x + 20 : x - 34, y + 3, 14, 2); }
      if (d.cargo > 0) { pg.fillStyle = '#080b12'; pg.fillRect(x - 7, y + 5, 14, 8); pg.fillStyle = '#ffb703'; pg.fillRect(x - 6, y + 6, 12, 6); pg.fillStyle = '#fff3b0'; pg.fillRect(x - 5, y + 6, 10, 2); }
      if (d.hp < d.hpMax) { pg.fillStyle = '#080b12'; pg.fillRect(x - 10, y - 26, 20, 3); pg.fillStyle = '#ff4d6a'; pg.fillRect(x - 9, y - 25, Math.round(18 * (d.hp / d.hpMax)), 1); }
      return;
    }

    if (isCtrl) {
      pg.strokeStyle = '#ffd652'; pg.lineWidth = 1.5;
      pg.beginPath(); pg.ellipse(x, gy + 2, 16, 5, 0, 0, Math.PI * 2); pg.stroke();
      const ay = y - 36 + Math.round(Math.sin(r.t * 10) * 2);
      pg.fillStyle = '#080b12'; pg.fillRect(x - 5, ay - 1, 11, 7);
      pg.fillStyle = '#ffd652';
      pg.fillRect(x - 4, ay, 9, 2); pg.fillRect(x - 2, ay + 2, 5, 2); pg.fillRect(x, ay + 4, 1, 2);
    }

    // Ground hover shadow
    pg.fillStyle = 'rgba(0,0,0,0.44)'; pg.fillRect(x - 15, gy + 5, 30, 3);
    drawScrapDrone(pg, x, y - 3, { dir: d.dir, t: r.t, cargo: d.cargo > 0 });
    if (d.flash > 0.2) { pg.fillStyle = '#ffffff'; pg.fillRect(x - 10, y - 10, 20, 8); }
    // Active Plasma Mining Laser Beam!
    if (d.st === 'mining' || d.swing > 0.1) {
      const lx = x + d.dir * 22;
      pg.fillStyle = isAlly ? '#45e3ff' : '#ff4d6a'; pg.fillRect(lx, y + 3, d.dir * 12, 3);
      pg.fillStyle = '#ffffff'; pg.fillRect(lx, y + 4, d.dir * 10, 1);
    }
    if (d.hp < d.hpMax) {
      pg.fillStyle = '#080b12'; pg.fillRect(x - 10, y - 28, 20, 3);
      pg.fillStyle = isAlly ? '#5bff9b' : '#ff4d6a'; pg.fillRect(x - 9, y - 27, Math.round(18 * (d.hp / d.hpMax)), 1);
    }
  }

  // marks of the KAMPANYE machines (js/musuh.js): what a tricky one is doing right now. Plain fills and lines only.
  function drawTrick(u, x, y, gy) {
    const ring = (rx, a, col, w = 1) => { pg.globalAlpha = a; pg.strokeStyle = col; pg.lineWidth = w; pg.beginPath(); pg.ellipse(x, gy + 2, rx, rx * 0.2, 0, 0, Math.PI * 2); pg.stroke(); };
    pg.save();
    if (u.wall > 0) { // the ground it covers
      const w = Math.round(200 * VW / worldViewW()); pg.fillStyle = '#ffd652'; pg.globalAlpha = 0.16; pg.fillRect(x, gy - 3, w, 9); pg.globalAlpha = 0.6; for (let i = 0; i < w; i += 9) pg.fillRect(x + i, gy + 6, 5, 1);
    } else if (u.k === 'pengacau') for (let i = 0; i < 2; i++) { const q = (r.t * 0.55 + i / 2) % 1; ring(20 + q * 120, (1 - q) * 0.75, '#c27dff', 2); }
    else if (u.k === 'bola' && u.fuse != null) { ring(Math.round(94 * VW / worldViewW()), 0.35 + 0.5 * (Math.floor(r.t * 14) & 1), '#ff3b2a', 2); }
    else if (u.under && u.upT != null) ring(Math.round(84 * VW / worldViewW()), 0.35 + 0.5 * (Math.floor(r.t * 12) & 1), '#ffb35c', 2);
    else if (u.k === 'montir' && u.fix?.alive && !u.stunT) {
      const x0 = x + u.dir * 37, y0 = y - 60, x1 = Math.round(w2pX(u.fix.x)), y1 = Math.round(w2pY(u.fix.y, 0)) - (u.fix.air ? 48 : 0) - Math.round(foeTop(u.fix.k) * 0.5);
      for (const [w, c, a] of [[5, '#178a52', 0.45], [1.5, '#a8ffca', 0.95]]) { pg.globalAlpha = a; pg.strokeStyle = c; pg.lineWidth = w; pg.beginPath(); pg.moveTo(x0, y0); pg.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 16 + Math.sin(r.t * 9) * 4, x1, y1); pg.stroke(); }
      pg.fillStyle = '#5bff9b'; for (let i = 0; i < 3; i++) { const q = (r.t * 1.1 + i / 3) % 1, px = x1 - 16 + i * 15, py = Math.round(y1 + 10 - q * 34); pg.globalAlpha = 1 - q; pg.fillRect(px - 3, py, 7, 1); pg.fillRect(px, py - 3, 1, 7); }
    }
    pg.restore();
  }

  function drawUnit(u) {
    if (u.under && u.alive) { // BOR TANAH on its way: only the heap of earth shows
      const x = Math.round(w2pX(u.x)), gy = Math.round(w2pY(u.y, 0));
      if (x > -90 && x < VW + 90) { drawTrick(u, x, gy, gy); drawFoe(pg, u, 'gundukan', r.biome, x, gy, gy); drawText(pg, '!', x - 2, gy - 48 + Math.round(Math.sin(r.t * 9) * 2), 2, '#ffb35c', '#000'); }
      return;
    }
    if (!u.alive || u.inBase) return;
    const x = Math.round(w2pX(u.x));
    if (x < -90 || x > VW + 90) return;
    const isAlly = u.side === 'ally';
    const isCtrl = isAlly && r.ctrlId === u.id;
    const gy = Math.round(w2pY(u.y, 0));
    const y = Math.round(gy - (u.air ? 48 : 0));
    const sc = (u.scale || 1) * (u.isBoss ? 1.06 : 0.78);
    const art = u.by?.kelas && artFor(u.by);
    const top = u.ev ? 172 : !isAlly ? foeTop(u.k) + 5 : art ? art.top(u.by, sc) + 5 : Math.round(46 * sc);   // HP bar height above the feet

    // Commander Aura ground ring around active Slot 1 Leader!
    if (isAlly && u.isLeader) {
      const auraRx = Math.round(LEADER_AURA_R * (VW / worldViewW()));
      pg.save();
      pg.strokeStyle = 'rgba(255, 214, 82, 0.30)';
      pg.fillStyle = 'rgba(255, 214, 82, 0.05)';
      pg.lineWidth = 1.2;
      pg.setLineDash([5, 4]);
      pg.beginPath();
      pg.ellipse(x, gy + 2, auraRx, 26, 0, 0, Math.PI * 2);
      pg.fill();
      pg.stroke();
      pg.setLineDash([]);
      pg.restore();
    }

    if (u.enterT > 0 && (u.isLeader || u.isUnique)) {
      const k = u.enterT;
      pg.save(); pg.globalAlpha = k * 0.65; pg.fillStyle = u.isLeader ? '#ffd652' : u.slots4.core.col;
      pg.fillRect(x - 28 * k, y - 95, 56 * k, 98); pg.restore();
    }
    if (isCtrl) {
      pg.strokeStyle = (u.invulnT || 0) > 0 ? '#45e3ff' : '#ffd652'; pg.lineWidth = 2;
      pg.beginPath(); pg.ellipse(x, gy + 2, 22 * sc, 6, 0, 0, Math.PI * 2); pg.stroke();
      const ay = y - (art ? top + 9 : Math.round(54 * sc)) + Math.round(Math.sin(r.t * 10) * 3);
      pg.fillStyle = '#0b1018'; pg.fillRect(x - 6, ay - 1, 13, 8);
      pg.fillStyle = '#ffd652';
      pg.fillRect(x - 5, ay, 11, 2); pg.fillRect(x - 3, ay + 2, 7, 2); pg.fillRect(x - 1, ay + 4, 3, 2);
    }

    pg.save();
    if ((u.invulnT || 0) > 0) pg.globalAlpha = 0.58;
    if (u.ev) {
      pg.fillStyle = 'rgba(0,0,0,0.42)'; pg.beginPath(); pg.ellipse(x, gy + 2, 62, 7, 0, 0, Math.PI * 2); pg.fill();
      drawEvent(pg, u.ev, x, y - 4, { k: 1.55, t: u.t, dir: u.dir, hit: u.flash || 0, recoil: u.recoil || 0, swing: u.swing || 0 });
    } else if (!isAlly) { if (r.odd) drawTrick(u, x, y, gy); drawFoe(pg, u, u.k, r.biome, x, y, gy); }
    else {
    if (art && u.air) { pg.fillStyle = 'rgba(0,0,0,0.34)'; pg.beginPath(); pg.ellipse(x, gy + 1, 24 * sc, 4 * sc, 0, 0, Math.PI * 2); pg.fill(); }   // a plane's shadow stays on the ground
    drawMecha2D(pg, u.by, {
      x, y, scale: sc, flip: u.dir < 0, t: u.t, state: u.state || 'idle',
      grade: u.grade,
      aura: !!(u.grade && (u.isLeader || u.isUnique || (u.gradeIdx >= 6 && !hemat()))),
      minimalAura: !(u.isLeader || u.isUnique),
      flare: (u.buffT > 0 || u.ldrAura) ? 1 : 0,
      recoil: u.recoil || 0, swing: u.swing || 0, hitFlash: u.flash || 0,
      guard: art ? guardOf(u, r.t) : 0, guardCol: u.blocking && u.parryWin > 0 ? '#ffd652' : null,
      // v8.4 perf: no blur rim on foes (shadowBlur is very slow on laptop canvases; foes already read red)
      rim: hemat() ? null : isCtrl ? '#ffd652' : isAlly ? (u.isLeader ? '#ffd652' : u.isUnique ? GRADE_COL[u.grade] : null) : null,
      shadow: !(art && u.air),
    });
    }
    pg.restore();

    // Forward Melee Block / Parry Energy Shield!
    if (u.blocking && !art) {
      const parry = (u.parryWin || 0) > 0;
      pg.strokeStyle = parry ? '#ffd652' : '#45e3ff';
      pg.lineWidth = parry ? 3 : 2;
      pg.beginPath();
      pg.arc(x + u.dir * 10, y - 20 * sc, 20 * sc, u.dir > 0 ? -0.95 : Math.PI - 0.95, u.dir > 0 ? 0.95 : Math.PI + 0.95);
      pg.stroke();
    } else if (u.barrier > 0) {
      pg.strokeStyle = '#45e3ff'; pg.lineWidth = 1.5;
      pg.beginPath(); pg.ellipse(x + u.dir * 8, y - (art ? top * 0.5 : 20 * sc), art ? top * 0.32 : 20 * sc, art ? top * 0.5 : 24 * sc, 0, -Math.PI * 0.6, Math.PI * 0.6); pg.stroke();
    }

    // Subtle Headshot Weakpoint ring on enemies when player is Take Over Ranged!
    const ctrl = getControlled(r);
    if (!isAlly && ctrl && !ctrl.isDrone && !ctrl.isMelee && Math.abs(u.x - ctrl.x) < ctrl.range + 220) {
      const hx = x, hy = Math.round(y - 36 * sc);
      pg.strokeStyle = 'rgba(255, 225, 74, 0.55)';
      pg.lineWidth = 1;
      pg.strokeRect(hx - 6, hy - 6, 12, 12);
    }

    if (u.stunT > 0) drawText(pg, 'STUN', x - 11, y - (art || !isAlly ? top + 9 : Math.round(50 * sc)), 1, '#ffd652');
    else if (u.slowT > 0) drawText(pg, 'SLOW', x - 11, y - (art || !isAlly ? top + 9 : Math.round(50 * sc)), 1, '#7cf6ff');
    else if (u.jam) drawText(pg, 'JAM', x - 9, y - (art ? top + 9 : Math.round(50 * sc)), 1, '#c27dff');

    const bw = Math.round(28 * sc), by = y - top;
    const hpR = clamp(u.hp / u.hpMax, 0, 1);
    pg.fillStyle = '#090d14'; pg.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 5);
    pg.fillStyle = isCtrl ? '#ffd652' : isAlly ? '#5bff9b' : '#ff4d6a';
    pg.fillRect(x - bw / 2, by, Math.round(bw * hpR), 3);
    if (u.barrier > 0) {
      pg.fillStyle = '#45e3ff';
      pg.fillRect(x - bw / 2, by, Math.round(bw * clamp(u.barrier / Math.max(1, u.barrierMax), 0, 1)), 1);
    }
    if (u.wall > 0) { pg.fillStyle = '#090d14'; pg.fillRect(x - bw / 2 - 1, by - 5, bw + 2, 4); pg.fillStyle = '#ffd652'; pg.fillRect(x - bw / 2, by - 4, Math.ceil(bw * u.wall / u.wallMax), 2); }
    if (u.isLeader || u.isUnique || u.isBoss || u.isMini) {
      const col = u.isBoss ? '#ff4d6a' : u.isMini ? '#ff8a3a' : u.isLeader ? '#ffd652' : (GRADE_COL[u.grade] || '#ffd652');
      const tag = u.isBoss ? 'BOSS' : u.isMini ? 'ELIT' : u.isLeader ? 'LDR' : u.grade;
      const tw = measure(tag) + 4;
      pg.fillStyle = '#0b1018'; pg.fillRect(x - tw / 2, by - 10, tw, 8);
      drawText(pg, tag, x - (tw - 4) / 2, by - 9, 1, col);
    }
  }

  // Live Ballistic Aiming Trajectory & Reticle during Ranged Take Over!
  function drawAimOverlay() {
    const u = getControlled(r);
    if (!u || u.isDrone || u.isMelee || !r.input.aimActive) return;
    const x0 = w2pX(u.x + u.dir * 20);
    const y0 = w2pY(u.y, -28 - (u.air ? 52 : 0));
    const tx = w2pX(r.input.aimX);
    const lockT = r.input.lock && r.lockT?.alive ? r.lockT : null;
    const ty = w2pY(lockT ? lockT.y : u.y, r.input.aimZ);
    const charged = r.input.charge >= 0.62;
    const col = charged ? '#ffe14a' : '#45e3ff';

    pg.save();
    pg.strokeStyle = col;
    pg.globalAlpha = 0.65;
    pg.lineWidth = charged ? 2 : 1;
    pg.setLineDash([4, 4]);
    pg.beginPath();
    pg.moveTo(x0, y0);
    // Subtle ballistic arc curve preview
    const midX = (x0 + tx) * 0.5;
    const midY = (y0 + ty) * 0.5 - Math.min(26, Math.abs(tx - x0) * 0.08);
    pg.quadraticCurveTo(midX, midY, tx, ty);
    pg.stroke();
    pg.setLineDash([]);

    // Crisp tactical crosshair reticle
    pg.globalAlpha = 0.95;
    const rr = charged ? 9 : 6;
    pg.strokeRect(Math.round(tx - rr), Math.round(ty - rr), rr * 2, rr * 2);
    pg.fillStyle = col;
    pg.fillRect(Math.round(tx - 1), Math.round(ty - 1), 2, 2);
    if (lockT) { // lock-on brackets around the locked foe
      const bx = Math.round(tx), by = Math.round(ty), b = 13, l = 5;
      pg.fillStyle = '#ff4d6a';
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        pg.fillRect(bx + sx * b - (sx > 0 ? 1 : 0), by + sy * b - (sy > 0 ? l : 0), 2, l);
        pg.fillRect(bx + sx * b - (sx > 0 ? l : 0), by + sy * b - (sy > 0 ? 1 : 0), l, 2);
      }
    }
    pg.restore();
  }

  function drawTelegraphs() {
    for (const tl of r.teles) {
      const p = clamp(tl.t / tl.dur, 0, 1);
      const x = Math.round(w2pX(tl.x)), gy = Math.round(w2pY(tl.y || 0, 0));
      if (tl.k === 'snipe') {
        if (!tl.src?.alive) continue;
        const x0 = Math.round(w2pX(tl.src.x - 16)), y0 = Math.round(w2pY(tl.src.y, -28));
        pg.save();
        pg.strokeStyle = p > 0.72 ? '#ffffff' : '#ff3b5c';
        pg.lineWidth = p > 0.72 ? 2 : 1;
        pg.setLineDash([4, 3]);
        pg.beginPath(); pg.moveTo(x0, y0); pg.lineTo(x, gy - 26); pg.stroke();
        pg.setLineDash([]); pg.restore();
        drawText(pg, '!', x - 2, gy - 44, 2, '#ff3b5c', '#000');
      } else {
        const rad = Math.max(14, Math.round((tl.r || 90) * (VW / worldViewW())));
        pg.fillStyle = 'rgba(255, 45, 75, 0.22)'; pg.fillRect(x - rad, gy - 8, rad * 2, 16);
        pg.fillStyle = 'rgba(255, 65, 90, 0.55)'; pg.fillRect(x - Math.round(rad * p), gy - 6, Math.round(rad * 2 * p), 12);
        pg.strokeStyle = p > 0.75 ? '#ffffff' : tl.col; pg.lineWidth = 1.5;
        pg.strokeRect(x - rad, gy - 8, rad * 2, 16);
        if (tl.k === 'bossbeam') {
          pg.fillStyle = `rgba(255, 45, 75, ${0.12 + p * 0.28})`;
          pg.fillRect(x - Math.round(rad * 0.45), 0, Math.round(rad * 0.9), gy - 6);
        }
        drawText(pg, tl.k === 'charge' ? 'SERUDUK!' : 'AWAS!', x - 16, gy - 20, 1, '#ffd24a', '#000');
      }
    }
  }

  function drawWorldFx() {
    for (const md of r.miniDrones) {
      const x = Math.round(w2pX(md.x)), y = Math.round(w2pY(md.y, md.z + Math.sin(md.t * 8) * 3));
      drawWasp(pg, x, y, { dir: md.src?.dir || 1, t: md.t });
    }

    for (const h of r.hazards) {
      const x = Math.round(w2pX(h.x));
      if (h.k === 'blackhole') {
        const y = Math.round(w2pY(h.y || 0, h.z || -38)), rad = 28 + Math.sin(r.t * 16) * 4;
        // Stepped pixel gravitational singularity + orbiting shards
        pg.fillStyle = 'rgba(130, 45, 240, 0.32)'; pg.beginPath(); pg.arc(x, y, rad * 1.45, 0, Math.PI * 2); pg.fill();
        pg.strokeStyle = '#080510'; pg.lineWidth = 4; pg.beginPath(); pg.arc(x, y, rad, 0, Math.PI * 2); pg.stroke();
        pg.strokeStyle = '#d49eff'; pg.lineWidth = 2; pg.beginPath(); pg.arc(x, y, rad, r.t * 8, r.t * 8 + Math.PI * 1.4); pg.stroke();
        pg.strokeStyle = '#ffffff'; pg.lineWidth = 1.5; pg.beginPath(); pg.arc(x, y, rad * 0.78, -r.t * 10, -r.t * 10 + Math.PI); pg.stroke();
        pg.fillStyle = '#07040e'; pg.beginPath(); pg.arc(x, y, rad * 0.56, 0, Math.PI * 2); pg.fill();
        for (let k = 0; k < 6; k++) {
          const a = r.t * 5 + k * 1.05;
          pg.fillStyle = k % 2 ? '#ffffff' : '#c27dff';
          pg.fillRect(Math.round(x + Math.cos(a) * (rad + 6)), Math.round(y + Math.sin(a) * (rad + 6)), 3, 3);
        }
      } else if (h.k === 'frost') {
        const half = (h.r / worldViewW()) * VW, up = Math.min(1, h.t * 6) * Math.min(1, (h.dur - h.t) * 4), gy = w2pY(0, 0);
        pg.save(); pg.globalAlpha = 0.34 * up; pg.fillStyle = '#9fefff'; pg.beginPath(); pg.ellipse(x, gy, half, 46 * depthScale(), 0, 0, Math.PI * 2); pg.fill(); pg.restore();
        for (let j = 0; j < 17; j++) {
          const q = ((j * 37) % 17) / 16 - 0.5, sx = Math.round(x + q * 1.9 * half), sy = Math.round(gy + (((j * 53) % 17) / 16 - 0.5) * 66 * depthScale()), sh = Math.round((14 + ((j * 29) % 20)) * up);
          pg.fillStyle = '#0a2a3a'; pg.beginPath(); pg.moveTo(sx - 6, sy + 1); pg.lineTo(sx + 1, sy - sh - 2); pg.lineTo(sx + 7, sy + 1); pg.fill();
          pg.fillStyle = '#6fd6f2'; pg.beginPath(); pg.moveTo(sx - 4, sy); pg.lineTo(sx + 1, sy - sh); pg.lineTo(sx + 5, sy); pg.fill();
          pg.fillStyle = '#f0ffff'; pg.beginPath(); pg.moveTo(sx - 3, sy); pg.lineTo(sx + 1, sy - sh); pg.lineTo(sx + 1, sy); pg.fill();
        }
      } else if (h.k === 'nova') {
        const w = Math.round((54 + Math.sin(r.t * 28) * 10) * (h.big ? 2 : 1));
        const gy = Math.round(w2pY(0, 8));
        pg.fillStyle = '#0c0503'; pg.fillRect(x - Math.floor(w / 2) - 2, 0, w + 4, gy);
        pg.fillStyle = h.big ? 'rgba(40, 120, 255, 0.72)' : 'rgba(255, 92, 24, 0.72)'; pg.fillRect(x - Math.floor(w / 2), 0, w, gy);
        pg.fillStyle = h.big ? '#45e3ff' : '#ffb703'; pg.fillRect(x - Math.floor(w * 0.32), 0, Math.round(w * 0.64), gy);
        pg.fillStyle = h.big ? '#f0ffff' : '#fff8cc'; pg.fillRect(x - Math.floor(w * 0.16), 0, Math.round(w * 0.32), gy);
        // Ground plasma splash ring
        pg.fillStyle = h.big ? '#45a0ff' : '#ff6a2a'; pg.fillRect(x - Math.floor(w * 0.75), gy - 6, Math.round(w * 1.5), 6);
        pg.fillStyle = '#ffffff'; pg.fillRect(x - Math.floor(w * 0.4), gy - 4, Math.round(w * 0.8), 3);
      }
    }

    // Rising pixel smoke plumes (rocket trails, damaged mechas, supply flares)
    for (const sm of r.smoke) {
      if (hemat() && sm.vx > 0) continue; // half of the puffs
      const x = Math.round(w2pX(sm.x)), y = Math.round(w2pY(sm.y || 0, sm.z));
      if (x < -12 || x > VW + 12) continue;
      const a = clamp(1 - sm.t / sm.dur, 0, 0.72);
      const sz = Math.round(sm.sz + (sm.t / sm.dur) * 4);
      pg.save(); pg.globalAlpha = a;
      pg.fillStyle = '#090d14'; pg.fillRect(x - Math.floor(sz / 2) - 1, y - Math.floor(sz / 2) - 1, sz + 2, sz + 2);
      pg.fillStyle = sm.col || '#2d3744'; pg.fillRect(x - Math.floor(sz / 2), y - Math.floor(sz / 2), sz, sz);
      pg.restore();
    }

    // Bouncing metal debris chunks & brass shell casings with dark outline!
    for (const db of r.debris) {
      const x = Math.round(w2pX(db.x)), y = Math.round(w2pY(db.y, db.z));
      if (x < -10 || x > VW + 10) continue;
      pg.fillStyle = '#080b12'; pg.fillRect(x - 1, y - 1, db.sz + 2, db.sz + 2);
      pg.fillStyle = db.col; pg.fillRect(x, y, db.sz, db.sz);
    }

    // ---- v7.0 OUTLINED PIXEL-ART PROJECTILES (Distinct per Weapon Type!) ----
    for (const p of r.proj) {
      const lead = p.ox || p.oz ? clamp(1 - ((p.l0 || 2.5) - p.life) / 0.3, 0, 1) : 0, ox = (p.ox || 0) * lead * 0.56, oz = (p.oz || 0) * lead;
      const x = Math.round(w2pX(p.x) + ox), y = Math.round(w2pY(p.y, p.z) + oz);
      if (x < -24 || x > VW + 24) continue;
      const px = Math.round(w2pX(p.px ?? p.x - p.vx * 0.028) + ox);
      const py = Math.round(w2pY(p.py ?? p.y, (p.pz ?? p.z) - p.vz * 0.028) + oz);
      const col = p.col || '#ffd652';
      const dir = p.vx >= 0 ? 1 : -1;

      if (p.kind === 'meteor') {
        for (let j = 7; j > 0; j--) { pg.fillStyle = ['#fff3b0', '#ffd34a', '#ff9a2a', '#ff6a1a', '#d93a14', '#8a2412', '#4a2018'][j - 1]; const q = 15 - j * 1.6; pg.fillRect(Math.round(x - j * 5 - q / 2), Math.round(y - j * 15 - q), Math.ceil(q), Math.ceil(q * 1.7)); }
        pg.fillStyle = '#1a0a08'; pg.beginPath(); pg.arc(x, y - 8, 15, 0, 7); pg.fill(); pg.fillStyle = '#6a3a2a'; pg.beginPath(); pg.arc(x, y - 8, 12.5, 0, 7); pg.fill();
        pg.fillStyle = '#ff8a2a'; pg.beginPath(); pg.arc(x + 2, y - 3, 8, 0, 7); pg.fill(); pg.fillStyle = '#ffe28a'; pg.fillRect(x, y - 3, 6, 5); pg.fillStyle = '#3a1c16'; pg.fillRect(x - 8, y - 14, 5, 4);
      } else if (p.kind === 'rocket' || p.kind === 'missile') {
        // Outlined pixel missile fuselage + crimson warhead + flickering exhaust flame!
        pg.fillStyle = '#080b12'; pg.fillRect(x - 5, y - 3, 10, 6);
        pg.fillStyle = '#d8e6f2'; pg.fillRect(x - 4, y - 2, 8, 4);
        pg.fillStyle = '#ff3a4a'; pg.fillRect(dir > 0 ? x + 2 : x - 4, y - 2, 3, 4);
        pg.fillStyle = Math.sin(r.t * 40 + x) > 0 ? '#ffb703' : '#ff6a2a';
        pg.fillRect(dir > 0 ? x - 8 : x + 4, y - 1, 4, 2);
      } else if (p.kind === 'shell' || p.kind === 'mortar' || p.kind === 'grenade') {
        // Heavy artillery warhead with glowing arc trail
        pg.strokeStyle = '#080b12'; pg.lineWidth = 5; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
        pg.strokeStyle = col; pg.lineWidth = 3; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
        pg.fillStyle = '#080b12'; pg.fillRect(x - 4, y - 3, 8, 6);
        pg.fillStyle = col; pg.fillRect(x - 3, y - 2, 6, 4);
        pg.fillStyle = '#ffffff'; pg.fillRect(x - 1, y - 1, 2, 2);
      } else if (p.kind === 'flame') {
        const sz = p.charged ? 8 : 6;
        pg.fillStyle = '#c42420'; pg.fillRect(x - sz / 2, y - sz / 2, sz, sz);
        pg.fillStyle = '#ff8a2a'; pg.fillRect(x - sz / 3, y - sz / 3, Math.round(sz * 0.66), Math.round(sz * 0.66));
        pg.fillStyle = '#fff5b0'; pg.fillRect(x - 1, y - 1, 2, 2);
      } else if (p.kind === 'plasma' || p.kind === 'laser') {
        const sz = p.charged ? 7 : 5;
        pg.strokeStyle = '#080b12'; pg.lineWidth = sz + 1; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
        pg.strokeStyle = col; pg.lineWidth = sz - 1; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
        pg.strokeStyle = '#ffffff'; pg.lineWidth = 1.5; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
      } else {
        // Crisp outlined high-velocity tracer round
        pg.strokeStyle = '#080b12'; pg.lineWidth = p.charged ? 6 : 4; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
        pg.strokeStyle = col; pg.lineWidth = p.charged ? 4 : 2; pg.beginPath(); pg.moveTo(px, py); pg.lineTo(x, y); pg.stroke();
        pg.fillStyle = '#ffffff'; pg.fillRect(x - 1, y - 1, p.charged ? 3 : 2, p.charged ? 3 : 2);
      }
    }

    // ---- v7.0 METAL-SLUG GRADE PIXEL-ART COMBAT VFX ----
    for (const f of r.fx) {
      const k = 1 - f.t / (f.dur || 0.4);
      pg.save(); pg.globalAlpha = clamp(k * 1.35, 0, 1);
      if (f.k === 'muzzle') {
        // Starburst outlined pixel muzzle flash!
        const x = Math.round(w2pX(f.x)), y = Math.round(w2pY(f.y || 0, f.z || -28));
        const rad = f.big ? 13 : 8;
        const d = f.dir || 1;
        pg.fillStyle = '#080b12';
        pg.fillRect(x - 3, y - Math.floor(rad * 0.7) - 1, rad + 6, Math.round(rad * 1.4) + 2);
        pg.fillStyle = f.col || '#ffb703';
        pg.fillRect(x - 2, y - Math.floor(rad * 0.65), rad + 4, Math.round(rad * 1.3));
        pg.fillRect(x + (d > 0 ? 0 : -rad * 1.5), y - 2, Math.round(rad * 1.5), 4);
        pg.fillStyle = '#ffffff';
        pg.fillRect(x - 1, y - Math.floor(rad * 0.35), Math.round(rad * 0.7), Math.round(rad * 0.7));
      } else if (f.k === 'beam') {
        // Heavy outlined railgun / laser beam + stepped shock rings along shaft!
        const x0 = w2pX(f.x0), x1 = w2pX(f.x1), y0 = w2pY(f.y0 || 0, f.z0 || -28), y1 = w2pY(f.y1 || 0, f.z1 || -28);
        const bw = Math.max(2, (f.w || 6) * k);
        pg.strokeStyle = '#080b12'; pg.lineWidth = bw + 4;
        pg.beginPath(); pg.moveTo(x0, y0); pg.lineTo(x1, y1); pg.stroke();
        pg.strokeStyle = f.col; pg.lineWidth = bw + 1;
        pg.beginPath(); pg.moveTo(x0, y0); pg.lineTo(x1, y1); pg.stroke();
        pg.strokeStyle = '#ffffff'; pg.lineWidth = Math.max(1, bw * 0.45);
        pg.beginPath(); pg.moveTo(x0, y0); pg.lineTo(x1, y1); pg.stroke();
        // Kinetic plasma rings spaced along beam
        pg.fillStyle = '#ffffff';
        for (let s = 1; s <= 3; s++) {
          const u = s * 0.24;
          pg.fillRect(Math.round(x0 + (x1 - x0) * u) - 1, Math.round(y0 + (y1 - y0) * u) - Math.round(bw), 2, Math.round(bw * 2));
        }
      } else if (f.k === 'bolt') {
        // Dual-layer outlined jagged Tesla lightning + white core!
        const x0 = w2pX(f.x0), x1 = w2pX(f.x1), y0 = w2pY(f.y0 || 0, f.z0 || -28), y1 = w2pY(f.y1 || 0, f.z1 || -28);
        const pts = [[x0, y0]];
        for (let s = 1; s < 6; s++) {
          const u = s / 6;
          pts.push([Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(r.t * 68 + s * 11) * 11)]);
        }
        pts.push([x1, y1]);
        const trace = () => { pg.beginPath(); pts.forEach(([px, py], i) => (i ? pg.lineTo(px, py) : pg.moveTo(px, py))); pg.stroke(); };
        pg.strokeStyle = '#080b12'; pg.lineWidth = Math.max(3, (f.w || 3) * k + 3); trace();
        pg.strokeStyle = f.col || '#45e3ff'; pg.lineWidth = Math.max(2, (f.w || 3) * k + 1); trace();
        pg.strokeStyle = '#ffffff'; pg.lineWidth = 1.2; trace();
      } else if (f.k === 'slash') {
        // Layered crescent plasma blade wave with dark ink rim & white cutting edge!
        const x = w2pX(f.x), y = w2pY(f.y || 0, f.z || -24), rad = f.big ? 36 : 22;
        const a0 = f.dir > 0 ? -1.2 : Math.PI - 1.2, a1 = f.dir > 0 ? 1.2 : Math.PI + 1.2;
        pg.strokeStyle = '#080b12'; pg.lineWidth = f.big ? 10 : 6; pg.beginPath(); pg.arc(x, y, rad, a0, a1); pg.stroke();
        pg.strokeStyle = f.col; pg.lineWidth = f.big ? 7 : 4; pg.beginPath(); pg.arc(x, y, rad, a0, a1); pg.stroke();
        pg.strokeStyle = '#ffffff'; pg.lineWidth = f.big ? 3 : 1.5; pg.beginPath(); pg.arc(x, y, rad + 1, a0 + 0.15, a1 - 0.15); pg.stroke();
      } else if (f.k === 'boom') {
        // Chunky 3-Stage Metal-Slug Pixel Cluster Fireball Explosion!
        const x = Math.round(w2pX(f.x)), y = Math.round(w2pY(f.y || 0, f.z || -20));
        const rad = Math.max(6, Math.round((f.r || 34) * (1.08 - k * 0.48) * (VW / worldViewW())));
        if (f.r >= 80) { // a big blast: round fire with ragged edges instead of blown-up squares
          const ball = (s, c) => { pg.fillStyle = c; pg.beginPath(); for (let j = 0; j <= 22; j++) { const a = (j / 22) * Math.PI * 2, q = rad * s * (0.86 + 0.14 * Math.sin(j * 2.6 + f.x)); pg[j ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * 0.82)); } pg.fill(); };
          pg.save(); pg.globalAlpha = Math.min(1, k * 1.6);
          ball(0.86, '#1a0f14'); ball(0.78, k < 0.35 ? '#4a3a3a' : f.col || '#e64224'); if (k > 0.25) ball(0.56, '#ffb03a'); if (k > 0.45) ball(0.32, '#fff6cc');
          for (let j = 0; j < 10; j++) { const a = j * 0.63 + f.x, q = rad * (1.35 - k * 0.7); pg.fillStyle = j & 1 ? '#ffd34a' : f.col || '#ff7a2a'; pg.fillRect(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q * 0.8), 4, 4); }
          pg.restore(); pg.restore(); continue;
        }
        const puffs = [[0, 0, 1], [-0.55, -0.32, 0.68], [0.55, -0.25, 0.65], [-0.38, 0.42, 0.58], [0.42, 0.38, 0.62]];
        // 1. Dark ink & smoke outer puffs
        pg.fillStyle = '#090d14';
        for (const [ox, oy, sr] of puffs) {
          const pr = Math.max(3, Math.round(rad * sr)) + 2;
          pg.fillRect(x + Math.round(ox * rad) - pr, y + Math.round(oy * rad) - pr, pr * 2, pr * 2);
        }
        // 2. Crimson/orange fireball body
        pg.fillStyle = k < 0.35 ? '#3a424d' : (f.col || '#e64224');
        for (const [ox, oy, sr] of puffs) {
          const pr = Math.max(3, Math.round(rad * sr));
          pg.fillRect(x + Math.round(ox * rad) - pr, y + Math.round(oy * rad) - pr, pr * 2, pr * 2);
        }
        // 3. Hot yellow-white pixel core!
        if (k > 0.25) {
          const cr = Math.max(2, Math.round(rad * 0.55 * k));
          pg.fillStyle = '#ffd24a'; pg.fillRect(x - cr, y - cr, cr * 2, cr * 2);
          pg.fillStyle = '#ffffff'; pg.fillRect(x - Math.floor(cr * 0.55), y - Math.floor(cr * 0.55), Math.max(2, Math.round(cr * 1.1)), Math.max(2, Math.round(cr * 1.1)));
        }
      } else if (f.k === 'shock') {
        const x = Math.round(w2pX(f.x)), y = Math.round(w2pY(f.y || 0, f.z || -20));
        const rad = Math.max(5, Math.round((f.r || 30) * (1 - k * 0.55) * (VW / worldViewW())));
        pg.strokeStyle = '#080b12'; pg.lineWidth = 4; pg.beginPath(); pg.arc(x, y, rad, 0, Math.PI * 2); pg.stroke();
        pg.strokeStyle = f.col || '#45e3ff'; pg.lineWidth = 2; pg.beginPath(); pg.arc(x, y, rad, 0, Math.PI * 2); pg.stroke();
        pg.strokeStyle = '#ffffff'; pg.lineWidth = 1; pg.beginPath(); pg.arc(x, y, Math.max(2, rad - 2), 0, Math.PI * 2); pg.stroke();
      } else if (f.k === 'text') {
        const x = Math.round(w2pX(f.x)), y = Math.round(w2pY(f.y || 0, (f.z || -46) - (1 - k) * 20));
        const s = f.big ? 2 : 1;
        const tw = measure(f.text) * s;
        drawText(pg, f.text, x - Math.round(tw / 2), y, s, f.col || '#ffffff', '#090d14');
      } else if (f.k === 'sparks') {
        const x = w2pX(f.x), y = w2pY(f.y || 0, f.z || -20);
        for (let i = 0; i < (f.n || 5); i++) {
          const a = i * 1.38 + f.t * 9;
          const sx = Math.round(x + Math.cos(a) * f.t * 58), sy = Math.round(y + Math.sin(a) * f.t * 44);
          pg.fillStyle = '#080b12'; pg.fillRect(sx - 1, sy - 1, 4, 4);
          pg.fillStyle = i % 2 ? '#ffffff' : (f.col || '#ffd652'); pg.fillRect(sx, sy, 2, 2);
        }
      }
      pg.restore();
    }

    if (r.banners.length) {
      const b = r.banners[r.banners.length - 1];
      const by = hudH() + 3;
      const w1 = measure(b.title);
      const bw = w1 + 16;
      pg.fillStyle = 'rgba(8, 12, 20, 0.78)';
      pg.fillRect(Math.round(VW / 2 - bw / 2), by, bw, 14);
      pg.fillStyle = b.col;
      pg.fillRect(Math.round(VW / 2 - bw / 2), by, 2, 14);
      pg.fillRect(Math.round(VW / 2 + bw / 2) - 2, by, 2, 14);
      drawText(pg, b.title, Math.round(VW / 2 - w1 / 2), by + 4, 1, b.col, '#000');
    }
  }

  function drawMinimap() {
    const mw = mCv.width, mh = mCv.height;
    mg.fillStyle = '#090e16'; mg.fillRect(0, 0, mw, mh);
    const mx = (wx) => Math.round((wx / WORLD_W) * mw);

    mg.fillStyle = r.tower.owner === 'ally' ? '#45e3ff' : r.tower.owner === 'foe' ? '#ff4d6a' : '#ffd24a';
    mg.fillRect(mx(TOWER_X) - 2, 2, 4, mh - 4);
    mg.fillStyle = '#45e3ff'; mg.fillRect(mx(ALLY_BASE_X) - 2, 2, 5, mh - 4);
    mg.fillStyle = '#ff4d6a'; mg.fillRect(mx(FOE_BASE_X) - 2, 2, 5, mh - 4);

    for (const cr of r.crates) { mg.fillStyle = '#5bff9b'; mg.fillRect(mx(cr.x) - 1, 2, 3, mh - 4); }
    for (const d of r.drones) if (d.alive && !d.inBase) { mg.fillStyle = '#ffd652'; mg.fillRect(mx(d.x), mh - 5, 2, 3); }
    for (const a of r.allies) if (a.alive && !a.inBase) { mg.fillStyle = r.ctrlId === a.id || a.isLeader ? '#ffd652' : a.isUnique ? '#ff7ad9' : '#45e3ff'; mg.fillRect(mx(a.x), 3, (a.isLeader || a.isUnique) ? 3 : 2, mh - 6); }
    for (const f of r.foes) if (f.alive) { mg.fillStyle = f.isBoss ? '#ffd24a' : '#ff4d6a'; mg.fillRect(mx(f.x), 3, f.isBoss ? 3 : 2, mh - 6); }

    const vx0 = mx(camX), vw = Math.max(14, mx(worldViewW()));
    mg.strokeStyle = '#ffffff'; mg.lineWidth = 1.5;
    mg.strokeRect(vx0 + 0.5, 1, Math.min(mw - vx0 - 1, vw), mh - 2);
  }

  // write text only when it changes (the HUD syncs every frame)
  const setT = (el, v) => { if (el && el._t !== v) { el._t = v; el.textContent = v; } };
  // why a deploy card is greyed out: number reasons are a scrap cost
  const whyTxt = (why) => (!why ? '' : /^\d+$/.test(why) ? '' : why === 'AKTIF' ? '' : why);

  // the shutter covers the part of the price that is still missing
  const setShut = (btn, el, cost, q, blocked) => {
    const miss = q ? 0 : clamp(1 - r.scrap / cost, 0, 1);
    el.style.height = `${Math.round(miss * 47)}px`;
    btn.classList.toggle('poor', miss > 0);
    btn.classList.toggle('stop', blocked);
  };

  // ---- SYNC HUD ----
  function syncHud() {
    $('[data-scrap]').textContent = Math.floor(r.scrap);
    $('[data-rate]').textContent = r.stance === 'garrison' ? 'GARRISON' : `+${r.scrapRate}/s`;
    $('[data-pop]').textContent = `${r.pop}/${r.popMax}`;
    $('.rh-pop').classList.toggle('full', r.pop >= r.popMax);
    const rem = r.mode === 'infinite' ? r.t : Math.max(0, r.tLimit - r.t);
    const mm = String(Math.floor(rem / 60)).padStart(2, '0'), ss = String(Math.floor(rem % 60)).padStart(2, '0');
    $('[data-time]').textContent = `${mm}:${ss}`;
    $('[data-mode]').textContent = r.mode === 'infinite' ? `GEL ${r.wave}` : r.mode === 'boss' ? `DMG ${fmt(r.dealtAll)}` : `M${r.m.id}`;

    $('[data-ahp]').style.width = `${(clamp(r.allyBase.hp / r.allyBase.hpMax, 0, 1) * 100).toFixed(1)}%`;
    $('[data-ahpt]').textContent = `BENGKEL ${fmt(r.allyBase.hp)}`;
    const foePct = r.mode === 'infinite' ? 100 : clamp(r.foeBase.hp / r.foeBase.hpMax, 0, 1) * 100;
    $('[data-fhp]').style.width = `${foePct.toFixed(1)}%`;
    $('[data-fhpt]').textContent = r.mode === 'infinite' ? `MUSUH ${r.foes.filter((f) => f.alive).length}` : `${r.mode === 'boss' ? 'BOSS' : 'MUSUH'} ${fmt(r.foeBase.hp)}`;

    root.querySelectorAll('[data-st]').forEach((b) => b.classList.toggle('on', b.dataset.st === r.stance));
    const midBtn = root.querySelector('[data-st="mid"]');
    if (midBtn) {
      const own = r.tower.owner === 'ally';
      midBtn.classList.toggle('owned', own);
    }
    $('[data-auto]').classList.toggle('on', r.auto);
    if (orbBtn) { const c = orbitCost(r); orbBtn.classList.toggle('poor', r.scrap < c || r.orbitT > 0 || !r.foes.some((f) => f.alive)); setT(orbBtn.querySelector('small'), c >= 10000 ? `${(c / 1000).toFixed(1)}K` : `${c}`); }
    spBtns.forEach((b, i) => {
      const q = r.spells[i], s = SPELLS[q.key];
      b.classList.toggle('wait', q.cd > 0); b.classList.toggle('arm', armed === i); b.classList.toggle('jam', q.cd > 0 && !!r.jams?.length);
      b.children[1].style.height = `${Math.ceil((q.cd / s.cd) * 100)}%`;
      setT(b.children[2], q.cd > 0 ? `${Math.ceil(q.cd)}` : armed === i ? 'TAP!' : '');
    });

    // ALWAYS-ACTIVE TOP-LEFT TRAINING QUEUE UPDATE (Works even during Take Over!)
    const dBtn = qbarEl.querySelector('[data-buy="drone"]');
    dBtn.disabled = !canQueueDrone(r).ok;
    const dq = dBtn.querySelector('[data-dq]');
    dq.hidden = r.droneQ === 0;
    if (r.droneQ > 0) dq.textContent = `×${r.droneQ}`;
    { const why = canQueueDrone(r).reason; setT(dBtn.querySelector('[data-dwhy]'), whyTxt(why)); setShut(dBtn, dBtn.querySelector('[data-dshut]'), DRONE_SPEC.cost, r.droneQ, !!whyTxt(why)); }
    dBtn.querySelector('[data-dprog]').style.width = r.droneQ > 0 ? `${((1 - clamp(r.droneTrainT / DRONE_SPEC.cd, 0, 1)) * 100).toFixed(0)}%` : '0%';

    r.deck.forEach((sl, i) => {
      const btn = qbarEl.querySelector(`[data-buy="${i}"]`);
      if (!btn) return;
      const chk = canQueueSlot(r, i);
      btn.disabled = !chk.ok;
      setT(btn.querySelector(`[data-why="${i}"]`), chk.ok ? '' : whyTxt(chk.reason));
      const qEl = btn.querySelector(`[data-q="${i}"]`);
      const activeUnique = sl.maxActive > 0 && activeOfSlot(r, i) >= sl.maxActive;
      setShut(btn, btn.querySelector(`[data-shut="${i}"]`), sl.p.cost, sl.q || activeUnique, !sl.q && (activeUnique || !!whyTxt(chk.ok ? '' : chk.reason)));
      qEl.hidden = sl.q === 0 && !activeUnique;
      if (sl.q > 0) qEl.textContent = `×${sl.q}`;
      else if (activeUnique) qEl.textContent = sl.isLeader ? 'LDR' : sl.maxActive > 1 ? 'MAKS' : 'ON';
      btn.querySelector(`[data-prog="${i}"]`).style.width = sl.q > 0 ? `${((1 - clamp(sl.trainT / sl.trainDur, 0, 1)) * 100).toFixed(0)}%` : '0%';
    });

    // v6.0 Dynamic Boss HP Bar (whenever Boss or Mini-Boss is alive!)
    const activeBoss = r.foes.find((f) => f.alive && (f.isBoss || f.isMini));
    const bossEl = $('[data-boss]');
    if (activeBoss) {
      bossEl.hidden = false;
      $('[data-bhp]').style.width = `${(clamp(activeBoss.hp / activeBoss.hpMax, 0, 1) * 100).toFixed(1)}%`;
      $('[data-bname]').textContent = `${activeBoss.ev ? 'EVENT BOSS · ' : activeBoss.isBoss ? 'BOS · ' : 'ELIT · '}${activeBoss.name} · ${fmt(activeBoss.hp)}`;
      $('[data-brage]').hidden = !activeBoss.phase2;
      bossEl.classList.toggle('rage', !!activeBoss.phase2);
    } else {
      bossEl.hidden = true;
    }

    for (const tk of TECH_KEYS) {
      const btn = techEl.querySelector(`[data-up="${tk}"]`), lv = r.tech[tk] || 0, chk = canUpgradeTech(r, tk), max = chk.cost == null;
      btn.disabled = !chk.ok;
      btn.classList.toggle('maxed', max);
      if (btn._lv === lv) continue; // texts only change when a level is bought
      btn._lv = lv;
      const next = max ? [] : TECH_SHORT[tk](lv + 1);
      btn.querySelector('.rt-now').textContent = pctOf(TECH_SHORT[tk](lv));
      btn.querySelector('.rt-next').textContent = max ? 'MAKS' : `▸ ${next.map(([, v]) => `+${Math.round(v * 100)}%`).join(' ')}`;
      btn.querySelector('small').innerHTML = max ? 'MAKS' : `${ico('gear')}${chk.cost}`;
      btn.querySelectorAll('.rt-pips i').forEach((pip, idx) => pip.classList.toggle('on', idx < lv));
    }

    // Floating Take Over Controls (only visible when controlling a unit)
    const ctrl = getControlled(r);
    const toEl = $('[data-to]');
    cv.classList.toggle('aiming', !!(ctrl && !ctrl.isDrone && !ctrl.isMelee));
    root.classList.toggle('to-on', !!ctrl);
    toEl.classList.toggle('on', !!ctrl);
    if (!ctrl) return;

    $('[data-cu-name]').textContent = ctrl.isDrone ? 'DRONE SCRAP' : `[${ctrl.grade}] ${ctrl.name}`;
    const stEl = $('[data-streak]');
    stEl.hidden = r.streak < 2;
    if (r.streak >= 2) stEl.textContent = `${r.streak}×`;
    $('[data-cu-hp]').style.width = `${(clamp(ctrl.hp / ctrl.hpMax, 0, 1) * 100).toFixed(1)}%`;
    $('[data-cu-hpt]').textContent = `HP ${Math.round(ctrl.hp)}/${ctrl.hpMax}`;

    const dashBtn = $('[data-act="dash"]');
    const dcd = ctrl.dashCd || 0;
    dashBtn.disabled = dcd > 0;
    $('[data-dash-t]').textContent = dcd > 0 ? `${dcd.toFixed(1)}s` : 'SHIFT';
    $('[data-dash-cd]').style.height = `${(clamp(dcd / 2.4, 0, 1) * 100).toFixed(1)}%`;

    const lockBtn = $('[data-act="lock"]');
    lockBtn.hidden = !!(ctrl.isDrone || ctrl.isMelee);
    lockBtn.classList.toggle('on', !!r.input.lock);
    setT($('[data-lock-t]'), r.input.lock ? (r.lockT ? 'NYALA' : 'CARI…') : 'MATI');

    const blockBtn = $('[data-act="block"]');
    blockBtn.hidden = !(!ctrl.isDrone && ctrl.isMelee);

    if (ctrl.isDrone) {
      $('[data-cu-chg]').style.width = `${(clamp(ctrl.cargo / (ctrl.carryMax * 1.6), 0, 1) * 100).toFixed(0)}%`;
      $('[data-cu-chgt]').textContent = `SCRAP ${Math.round(ctrl.cargo)}/${Math.round(ctrl.carryMax * 1.6)} (+50% SETOR)`;
      $('[data-fire-lbl]').textContent = 'TAMBANG';
      $('[data-fire-sub]').textContent = 'TAP PAS HIJAU!';
      $('[data-act="ult"]').hidden = true;
    } else {
      $('[data-act="ult"]').hidden = false;
      const core = ctrl.slots4.core;
      $('[data-cu-chg]').style.width = `${(r.input.charge * 100).toFixed(0)}%`;
      $('[data-cu-chgt]').textContent = ctrl.isMelee
        ? `COMBO ${ctrl.comboStep}/3${finger ? '' : ' · KLIK KANAN / E = PARRY'}`
        : r.input.charge >= 0.62 ? '★ CHARGE SIAP! LEPAS!' : 'TEMBAK KEPALA = 2.2x!';
      $('[data-fire-lbl]').textContent = ctrl.isMelee ? 'TEBAS' : 'TEMBAK';
      $('[data-fire-sub]').textContent = ctrl.isMelee ? '3-HIT COMBO' : 'TAHAN CHARGE';
      const ultBtn = $('[data-act="ult"]');
      const ready = ctrl.ult >= ctrl.ultMax;
      ultBtn.disabled = !ready;
      ultBtn.classList.toggle('ready', ready);
      ultBtn.style.setProperty('--uc', core.col);
      $('[data-ult-lbl]').textContent = core.name;
      $('[data-ult-pct]').textContent = ready ? 'SIAP! (Q)' : `${Math.floor(ctrl.ult)}%`;
      $('[data-ult-fill]').style.height = `${Math.min(100, ctrl.ult)}%`;
    }
  }

  function drainSfx() {
    while (r.ev.length) {
      const e = r.ev.shift();
      if (e.type === 'shot') sfx.shot?.(e);
      else if (e.type === 'hit') sfx.hit?.(e);
      else if (e.type === 'boom') sfx.boom?.(e.big);
      else if (e.type === 'blast') sfx.blast?.();
      else if (e.type === 'ulti') sfx.ulti?.();
      else if (e.type === 'rail') sfx.rail?.();
      else if (e.type === 'beam') sfx.beam?.();
      else if (e.type === 'block') sfx.block?.();
      else if (e.type === 'guard') sfx.guard?.();
      else if (e.type === 'charge') sfx.charge?.();
      else if (e.type === 'dash') sfx.dash?.();
      else if (e.type === 'heal') sfx.heal?.();
      else if (e.type === 'emp') sfx.emp?.();
      else if (e.type === 'wave') sfx.wave?.(e);
      else if (e.type === 'launch') sfx.launch?.();
      else if (e.type === 'skill') sfx.skill?.();
      else if (e.type === 'coin') sfx.coin?.();
      else if (e.type === 'headshot') sfx.headshot?.();
      else if (e.type === 'parry') sfx.parry?.();
      else if (e.type === 'tech') sfx.tech?.();
      else if (e.type === 'crate') sfx.crate?.();
      else if (e.type === 'use') sfx.use?.();
    }
  }

  let hudTs = -1e9;
  function loop(ts) {
    raf = 0;
    if (skip(ts, lastTs, 33)) { raf = requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, lastTs ? (ts - lastTs) / 1000 : 0.016); // a slow phone takes more steps per picture, so the fight does not run in slow motion
    lastTs = ts;

    cards(dt);
    if (!r.over && !r.offer) {
      const simDt = dt * spd;
      const steps = dt > 0.05 ? Math.ceil(simDt / 0.05) : simDt > 0.035 ? 2 : 1;
      for (let i = 0; i < steps; i++) stepRTS(r, simDt / steps);
      drainSfx();
    }

    if (Math.abs(targetZoom - camZoom) > 0.004) {
      const centerW = camX + worldViewW() * 0.5;
      camZoom += (targetZoom - camZoom) * Math.min(1, dt * 10);
      resize();
      targetCamX = clamp(centerW - worldViewW() * 0.5, 0, maxCamX());
      camX = clamp(camX, 0, maxCamX());
    }

    const ctrl = getControlled(r);
    if (ctrl && !(armed != null && looked)) { // dragged away to find a spot for a spell: the camera waits there
      // Look ahead slightly in facing direction during Take Over so incoming enemies are clearly visible!
      const lookAhead = ctrl.dir * 130;
      targetCamX = clamp(ctrl.x + lookAhead - worldViewW() * 0.48, 0, maxCamX());
    }
    camX += (targetCamX - camX) * Math.min(1, dt * 8);

    const low = hemat(), shake = r.shake > 0.2 && !low, jolt = () => (shake ? Math.round((Math.random() - 0.5) * r.shake * 2) : 0);
    pg.setTransform(1, 0, 0, 1, 0, 0);
    if (shake) { pg.fillStyle = '#090d14'; pg.fillRect(0, 0, VW, VH); pg.translate(jolt(), jolt()); }
    pg.imageSmoothingEnabled = false;
    drawSkyAndTerrain();
    const baseY = Math.round(w2pY(-22, 0)), backY = Math.round(w2pY(GROUND_Y_MIN, -8)), biome = r.biome || 'concrete';
    const ax = Math.round(w2pX(ALLY_BASE_X)), fx0 = Math.round(w2pX(FOE_BASE_X));
    if (ax > -200) drawBaseBack(pg, ax, backY, 'ally', biome, r.t);
    if (r.mode === 'campaign' && fx0 < VW + 200) drawBaseBack(pg, fx0, backY, 'foe', biome, r.t);
    drawScrapNodes();
    drawCenterTower();

    // Draw Fortresses behind ground-center units
    const bo = (b, gar) => ({ t: r.t, gar, ratio: clamp(b.hp / b.hpMax, 0, 1), flash: b.flash > 0.2, text: drawText, minBar: hudH() + 2 });
    if (ax > -160 && ax < VW + 160) drawAllyBase(pg, ax, baseY, { ...bo(r.allyBase, r.stance === 'garrison'), lv: r.tech.base || 0, turretCd: r.allyBase.turretCd, missCd: r.allyBase.missCd, canCd: r.allyBase.canCd });
    if (r.mode === 'campaign' && fx0 > -160 && fx0 < VW + 160) drawFoeBase(pg, fx0, baseY, { ...bo(r.foeBase, r.ai.stance === 'garrison'), biome, turretCd: r.foeBase.turretCd });
    else if (r.mode === 'infinite') {
      if (fx0 > -160 && fx0 < VW + 160) drawRift(pg, fx0, baseY, { t: r.t, wave: r.wave, text: drawText });
    }

    drawTelegraphs();
    drawSupplyCrates();

    // True 2.5D Y-Depth Sorting for all drones & mechas!
    const drawList = [
      ...r.drones.filter((d) => d.alive && !d.inBase),
      ...r.foeDrones.filter((d) => d.alive && !d.inBase),
      ...r.allies.filter((a) => a.alive && !a.inBase),
      ...r.foes.filter((f) => f.alive),
    ];
    drawList.sort((a, b) => (a.y || 0) - (b.y || 0));
    for (const ent of drawList) {
      if (ent.isDrone) drawDrone(ent);
      else drawUnit(ent);
    }

    drawAimOverlay();
    drawWorldFx();
    if (armed != null) { // where the spell will land
      const s = SPELLS[r.spells[armed].key], x = w2pX(aimAt ?? spellSpot(r, s.r)), half = (s.r / worldViewW()) * VW, gy = w2pY(0, 0);
      pg.save(); pg.fillStyle = s.col; pg.strokeStyle = s.col; pg.globalAlpha = 0.2; pg.beginPath(); pg.ellipse(x, gy, half, 46 * depthScale(), 0, 0, Math.PI * 2); pg.fill();
      pg.globalAlpha = 1; pg.lineWidth = 2; pg.setLineDash([10, 6]); pg.lineDashOffset = -performance.now() / 40; pg.stroke(); pg.setLineDash([]);
      pg.fillRect(Math.round(x) - 1, Math.round(gy) - 9, 2, 18); pg.fillRect(Math.round(x) - 9, Math.round(gy) - 1, 18, 2);
      const tip = 'TAP TEMPATNYA · GESER BUAT LIHAT'; const tw = measure(tip) * 2, tx = Math.round((VW - tw) / 2), ty = Math.round(gy - 112); pg.fillStyle = 'rgba(5,7,12,0.82)'; pg.fillRect(tx - 10, ty - 7, tw + 20, 28); drawText(pg, tip, tx, ty, 2, '#ffffff'); pg.restore();
    }
    if (!low) drawBiomeWeather();

    if (r.over || ts - hudTs > (low ? 160 : 80)) { hudTs = ts; drawMinimap(); syncHud(); } // the bars and numbers: 12 times a second are plenty
    frameDrawn();

    if (r.over && !ended) {
      ended = true;
      setTimeout(() => onEnd?.(r), 950);
    }
    if (!ended) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    destroy() {
      ended = true;
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      host.classList.remove('wide');
      root.remove();
    },
  };
}
