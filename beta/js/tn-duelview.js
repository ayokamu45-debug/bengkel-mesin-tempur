// TURNAMEN: draws a duel and lets the player choose. All rules live in duel.js; this file only shows the events.
import { drawMecha2D, artFor, GRADE_COL } from './mecha2d.js?v=100';
import { portrait } from './portrait.js?v=100';
import { drawText, measure } from './pixfont.js';
import { DMG, ROLES, typeMult } from './rules.js?v=95';
import { act, choices, current, think, guess, open } from './tn-duel.js?v=3';
import { createStage, SIDE } from './tn-stage.js?v=1';
import { createFx, TONE } from './tn-fx.js?v=1';

const pct = (n) => `${Math.round(n * 100)}%`;
// ---- a skill in one picture, one target and one short sentence
const ICON = {
  gun: ['............', '..........#.', '.###########', '############', '.###########', '..##.###....', '..##..##....', '.###........', '.###........', '............'],
  sword: ['..........##', '.........###', '........###.', '.......###..', '......###...', '.#...###....', '.##.###.....', '..####......', '..###.......', '.##.##......', '##...#......'],
  missile: ['.......####.', '......#####.', '.....######.', '....######..', '.#.######...', '.#######....', '..#####.....', '#..###......', '.#..###.....', '#.#..#......', '.#..........'],
  beam: ['......##....', '.....##.....', '....##......', '...##.......', '..########..', '.....###....', '....###.....', '...###......', '..##........', '.##.........', '.#..........'],
  shield: ['.....##.....', '..########..', '.##########.', '.##########.', '.##########.', '.##########.', '..########..', '..########..', '...######...', '....####....', '.....##.....'],
  heal: ['....####....', '....####....', '....####....', '############', '############', '############', '############', '....####....', '....####....', '....####....'],
  up: ['.....##.....', '....####....', '...######...', '..########..', '.####..####.', '.###.##.###.', '....####....', '...######...', '..########..', '.####..####.', '.###....###.'],
  jam: ['##........##', '###......###', '.###....###.', '..###..###..', '...######...', '....####....', '...######...', '..###..###..', '.###....###.', '###......###', '##........##'],
  drone: ['###......###', '.#........#.', '.##########.', '..########..', '.###.##.###.', '.##..##..##.', '.....##.....', '....####....'],
};
const kindOf = (sk) => (sk.heal ? 'heal' : sk.barrier || sk.guard ? 'shield' : sk.buff ? 'up' : sk.jam ? 'jam' : sk.drones ? 'drone' : sk.melee ? 'sword' : { ldk: 'missile', eng: 'beam' }[sk.dmg] || 'gun');
const ICOL = { heal: '#5bff9b', shield: '#7fe6ff', up: '#ffb36b', jam: '#ff6bd6', drone: '#ffb36b' };
export const icon = (sk) => { const m = ICON[kindOf(sk)]; return `<svg viewBox="0 0 12 ${m.length}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${m.map((r, y) => [...r].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')}"/></svg>`; };
const reach = (sk) => (sk.jam || sk.target === 'all' ? 'SEMUA MUSUH' : sk.buff || sk.target === 'team' ? 'SEMUA KAWAN' : sk.target === 'ally' ? '1 KAWAN' : sk.target === 'self' ? 'DIRI SENDIRI' : sk.target === 'rand' ? 'MUSUH ACAK' : '1 MUSUH');
export function describe(sk) {
  if (sk.heal) return `Pulihin ${pct(sk.heal)} HP ${sk.target === 'team' ? 'semua kawan' : '1 kawan'}`;
  if (sk.barrier) return `Kasih perisai ${pct(sk.barrier)} HP ke ${sk.target === 'team' ? 'semua kawan' : 'diri sendiri'}`;
  if (sk.guard) return 'Pasang badan: semua musuh wajib nyerang mesin ini';
  if (sk.buff) return `Damage semua kawan naik ${pct(sk.buff)}`;
  if (sk.jam) return `Damage semua musuh turun ${pct(sk.jam)}${sk.silence ? ', skill mereka terkunci' : ''}`;
  if (sk.drones) return `2 drone ikut nembak ${sk.drones} giliran`;
  const m = sk.mult * (sk.hits || 1) * (sk.target === 'all' ? 1.6 : 1), size = m < 0.9 ? 'kecil' : m < 1.6 ? 'sedang' : m < 2.3 ? 'besar' : 'gede banget';
  const to = sk.target === 'all' ? 'semua musuh' : sk.target === 'rand' ? 'musuh acak' : sk.target === 'low' ? 'musuh yang paling sekarat' : '1 musuh';
  const plus = [sk.area || sk.cleave ? 'yang lain kecipratan' : sk.chain ? 'nyambar ke yang lain' : sk.line || (sk.channel && !sk.basic) ? 'tembus ke 1 musuh lain' : '', sk.stun ? 'bisa bikin kesetrum' : '', sk.pierce ? 'nembus perisai' : ''].filter(Boolean);
  return [`Damage ${size} ke ${to}`, ...plus].join(', ');
}
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createDuelView(host, D, { sfx, onEnd, onQuit, head, col = '#ffc938', ready = null }) {
  host.innerHTML = `<canvas class="dv-cv" aria-hidden="true"></canvas><div class="dv-hits"></div>
    <header class="dv-top"><div class="dv-me"></div><div class="dv-mid"><b class="dv-round"></b><div class="dv-queue" aria-label="Urutan jalan"></div></div><div class="dv-foe"></div></header>
    <div class="dv-tools"><button data-auto aria-pressed="false">AUTO</button><button data-speed>1X</button><button data-quit aria-label="Keluar dari pertarungan">X</button></div>
    <p class="dv-say" role="status"></p><b class="dv-turn" hidden></b>
    <div class="dv-bar"><div class="dv-who"></div><div class="dv-panel"></div></div><div class="dv-cut" hidden></div>`;
  const $ = (s) => host.querySelector(s), cv = $('.dv-cv'), pg = cv.getContext('2d'), hits = $('.dv-hits'), panel = $('.dv-panel'), bar = $('.dv-bar'), say = $('.dv-say');
  $('.dv-me').append(...head[0]); $('.dv-foe').append(...head[1]);
  let S = 1, VW = 520, VH = 240, k = 1.5, gTop = 90, speed = 1, auto = false, busy = true, dead = false, pick = null, shake = 0, freeze = 0, white = 0, dark = 0, darkTo = 0, cheer = 0, T = 0, last = 0, raf = 0;
  const F = createFx(pg), stage = createStage(col, 'TURNAMEN ARENA BENGKEL TEMPUR'), R = F.R;
  const U = D.units.map((x) => ({ x, hp: x.hp, bar: x.bar, lag: x.hp, s: D.start[0].st[x.id], ox: 0, oy: 0, step: 0, fade: 1, flash: 0, recoil: 0, swing: 0, off: x.id * 0.7, raw: artFor(x.by)?.top(x.by, 1) || 60, top: 60 }));

  // one button over every machine, so tapping, keyboard and screen readers all work
  U.forEach((u) => { const b = document.createElement('button'); b.className = 'dv-hit'; b.onclick = () => aim(u.x.id); hits.append(b); u.btn = b; });
  // a triangle on each side: machine 1 is the tip, pointing at the enemy; 2 and 3 stand behind it, above and below
  const spot = (u) => { const m = 40 / k, x = m + [0.335, 0.09, 0.09][u.x.i] * (VW - 2 * m); return [u.x.side ? VW - x : x, u.py]; };
  let clear = 12;
  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    k = Math.max(0.75, Math.min(h / 264, w / 492)); VW = Math.ceil(w / k); VH = Math.ceil(h / k); cv.width = VW; cv.height = VH;
    const tl = $('.dv-tools'); clear = Math.round((tl.offsetTop + tl.offsetHeight) / k) + 12; // names stay below the buttons in the corner
    const low = w / h > 1.3 ? VH - 12 : VH - 190 / k - 16, gap = Math.min(88, low * 0.38);
    gTop = Math.round(low - gap - 24);
    S = Math.max(0.6, Math.min(1, (gap - 30) / Math.max(...U.map((u) => u.raw)) * 1.06)); // the lower machine never hides the upper one
    for (const u of U) { u.sc = S * [1.12, 0.94, 1.04][u.x.i]; u.top = u.raw * u.sc; u.py = Math.round(u.x.i ? low - gap * [0, 1, 0][u.x.i] : Math.min(low - gap * 0.5, VH - (Math.min(150, h * 0.28) + 6) / k - 4)); /* the tip stands clear of the buttons */ const [x, y] = spot(u), H = u.top + 22; Object.assign(u.btn.style, { left: `${(x - 38) * k}px`, top: `${(y - H) * k}px`, width: `${76 * k}px`, height: `${(H + 10) * k}px`, zIndex: [2, 1, 3][u.x.i] }); }
  }
  const ro = new ResizeObserver(size); ro.observe(host);

  const wait = async (ms) => { // stands still while the tab is hidden
    await new Promise((r) => setTimeout(r, dead ? 0 : ms / speed));
    while (document.hidden && !dead) await new Promise((r) => { document.addEventListener('visibilitychange', r, { once: true }); setTimeout(r, 1000); });
  };
  const air = (u) => (u.x.kelas === 'AIRCRAFT' ? 12 : 0);
  const face = (u) => (u.x.side ? -1 : 1);
  const mid = (u) => { const [x, y] = spot(u); return [x + u.ox + u.step * face(u) + (u.hold?.[0] || 0), y + u.oy - air(u) - u.top * 0.48 + (u.hold?.[1] || 0)]; };
  const muzzle = (u) => { const [x, y] = mid(u); return [x + face(u) * 28, y - 2]; };
  const jolt = (n) => { if (!calm.matches) shake = Math.max(shake, n); };
  let shown = -1; // whose turn the picture shows (the rules may already be one turn ahead)
  const active = (u) => shown === u.x.id;
  const FLOAT = [];
  const floatText = (u, text, c, s = 1) => { const [x] = spot(u), n = FLOAT.filter((f) => f.u === u && T - f.t < 0.5); FLOAT.push({ u, x: x + (n.length % 2 ? 9 : -4), y: mid(u)[1] - u.top * 0.2 - n.reduce((a, f) => a + f.s * 8 + 2, 0), t: T, text, col: c, s }); };

  function impact(e, v) {
    if (dead) return;
    v.s = e.st[v.x.id]; U[e.u].s = e.st[e.u];
    const [x, y] = mid(v), dir = face(U[e.u]);
    if (e.miss) { floatText(v, 'MELESET', '#c8d4e0'); v.ox += dir * 16; return; }
    const big = e.crit || e.heavy, tone = TONE[e.type] || TONE.kin;
    v.flash = 1; v.ox += dir * (big ? 13 : 6); jolt(big ? 8 : 3); if (big) { freeze = 0.07; cheer = 1; }
    if (e.type === 'ldk') F.boom(x, y, big ? 28 : 19); else F.hit(x, y, tone, big, dir);
    e.crit ? sfx.crit() : sfx.hit();
    const lost = Math.round(((v.hp - e.hp) / v.x.max) * 100), why = e.crit ? 'KRITIKAL!' : e.eff > 1 ? 'LEMAH!' : e.eff < 1 ? 'TAHAN' : '', col = e.crit ? '#ffd34a' : e.eff > 1 ? '#5bff9b' : e.eff < 1 ? '#b4c0ce' : '#ffffff';
    // how much of the machine it cost; a hit the shield took says so instead
    if (v.hp > e.hp) floatText(v, `-${Math.max(1, lost)}%`, col, e.crit ? 3 : 2); else floatText(v, `TAMENG -${Math.round((e.block / (e.block + e.bar)) * 100)}%`, '#7fe6ff');
    if (e.block && !e.bar && !e.kill) floatText(v, 'TAMENG PECAH!', '#7fe6ff'); else if (why && v.hp > e.hp) floatText(v, why, col);
    if (e.block && !e.kill) F.ring(x, y, 40, '#7fe6ff');
    if (e.stun) floatText(v, 'KESETRUM', '#ffe14a');
    v.hp = e.hp; v.bar = e.bar; v.hurt = T;
    if (e.steal) { const u = U[e.u]; u.hp = e.uhp; floatText(u, `+${e.steal}`, '#5bff9b'); }
    if (e.kill) {
      v.dead = T; cheer = 1.6; freeze = 0.12; white = calm.matches ? 0 : 0.5; F.boom(x, y, 34); sfx.boom(); jolt(13);
      for (const [d, q, z, r] of [[150, 16, -10, 20], [280, -14, 8, 24], [430, 4, -20, 18]]) setTimeout(() => !dead && F.boom(x + q, y + z, r), d / speed);
    }
  }

  async function play(ev) {
    for (let i = 0; i < ev.length && !dead; i++) {
      const e = ev[i], u = U[e.u], v = U[e.t];
      if (e.e === 'round' || e.e === 'turn' || e.e === 'end') U.forEach((q) => { q.s = e.st[q.x.id]; }); else if (e.e !== 'hit') for (const q of [u, v]) if (q) q.s = e.st[q.x.id];
      if (e.e === 'round') { $('.dv-round').innerHTML = `RONDE ${e.n}${e.heat > 1 ? `<small>DAMAGE +${Math.round((e.heat - 1) * 100)}%</small>` : ''}`; sfx.tick(); await wait(200); }
      else if (e.e === 'turn') { queue(); who(); }
      else if (e.e === 'act') {
        const sk = e.k === 'ult' ? u.x.ult : e.k === 'basic' ? u.x.basic : u.x.skills[Number(e.k.slice(1))], H = [];
        say.innerHTML = `<b style="color:${SIDE[u.x.side]}">${u.x.name}</b> pakai <b>${e.name}</b>`;
        while (ev[i + 1]?.e === 'hit' && ev[i + 1].tag !== 'drone') H.push(ev[++i]);
        if (e.k === 'ult') { await cut(u); if (dead) return; darkTo = 0.62; cheer = 1.4; }
        if (e.k !== 'basic') { const [x, y] = mid(u), kd = kindOf(sk); F.charge(x, y, spot(u)[1], TONE[{ heal: 'heal', shield: 'shield', up: 'buff', drone: 'buff', jam: 'jam' }[kd] || sk.dmg]); sfx.power(); await wait(300); }
        if (H.length) await attack(u, e, H, sk); else await aura(u, sk, e.k === 'ult');
        darkTo = 0;
      } else if (e.e === 'hit') { // drones after the turn
        const [x, y] = spot(u); sfx.beam(); F.beam([x + face(u) * (10 + (i % 2) * 16), y - u.top - 14 - air(u)], mid(v), 3, TONE.eng, 0.26); await wait(90); impact(e, v); await wait(200);
      } else if (e.e === 'heal') { u.hp = u === v ? e.hp : u.hp; v.hp = e.hp; if (e.n) { const [x, y] = spot(v); F.pillar(x, y, TONE.heal, v.top + 28); floatText(v, `+${e.n}`, '#5bff9b', 2); sfx.heal(); await wait(ev[i + 1]?.e === 'heal' ? 90 : 420); } }
      else if (e.e === 'barrier') { v.bar = e.bar; const [x, y] = mid(v); F.dome(x, y, 40, v.top * 0.66); floatText(v, 'PERISAI', '#7fe6ff'); sfx.shield(); await wait(ev[i + 1]?.e === 'barrier' ? 110 : 480); }
      else if (e.e === 'taunt') { const [x, y] = mid(v); F.dome(x, y, 42, v.top * 0.7, TONE.kin); F.ring(x, spot(v)[1], 150, '#ffd34a', { squash: 0.3, d: 0.6 }); floatText(v, 'SINI LAWAN GUA!', '#ffd34a'); sfx.shield(); await wait(480); }
      else if (e.e === 'buff') { const [x, y] = spot(v); F.pillar(x, y, TONE.buff, v.top + 28, '^'); floatText(v, 'DAMAGE NAIK', '#ffb36b'); sfx.power(); await wait(ev[i + 1]?.e === 'buff' ? 110 : 420); }
      else if (e.e === 'jam') { const b = mid(v); F.bolt(mid(u), b, TONE.jam); F.glitch(...b, v.top); floatText(v, e.lock ? 'SKILL TERKUNCI' : 'DAMAGE TURUN', '#ff6bd6'); sfx.zap(); await wait(ev[i + 1]?.e === 'jam' ? 130 : 440); }
      else if (e.e === 'drones') { const [x, y] = mid(v); for (let q = 0; q < 2; q++) F.beam([x - face(v) * 160, y - 90 - q * 20], [x + q * 14, y - v.top * 0.6], 2, TONE.buff, 0.35); floatText(v, 'DRONE KELUAR', '#ffb36b'); sfx.rocket(); await wait(480); }
      else if (e.e === 'skip') { const [x, y] = mid(v); F.glitch(x, y, v.top); F.bolt([x - 24, y - 30], [x + 20, y + 24], TONE.eng); floatText(v, 'KESETRUM', '#ffe14a'); sfx.zap(); await wait(520); }
      else if (e.e === 'end') { shown = -1; queue(); cheer = 3; await wait(1100); if (!dead) onEnd(e); return; }
    }
    if (!dead) turn();
  }
  // skills that hit nobody: the team ultimates get their own picture, the rest shows on each machine
  async function aura(u, sk, ult) {
    if (!ult) return;
    const [x, y] = mid(u), foot = spot(u)[1];
    if (sk.jam) { for (let i = 0; i < 4; i++) F.ring(x, y, VW, TONE.jam[i % 2 + 1], { d: 0.8, w: 16, squash: 0.6, delay: i * 0.1 }); sfx.zap(); jolt(6); await wait(420); }
    else if (sk.heal) { const team = U.filter((q) => q.x.side === u.x.side && q.dead == null); for (const q of team) { const b = mid(q); for (let i = 0; i < 10; i++) F.lights(0.6, (p) => { const a = i * 0.63 + p * 7, r = (1 - p) * 46; F.glow(x + (b[0] - x) * p + Math.cos(a) * r, y + (b[1] - y) * p + Math.sin(a) * r * 0.6, 6, '#5bff9b', 1); }, i * 0.02); } await wait(520); }
    else if (sk.barrier) { const cx = u.x.side ? VW * 0.8 : VW * 0.2; F.dome(cx, foot - 30, VW * 0.23, 92); sfx.shield(); jolt(5); await wait(360); }
  }
  async function attack(u, e, H, sk) {
    const ult = e.k === 'ult', melee = !!sk.melee, dir = face(u), first = U[H[0].t], heavy = ult || sk.mult * (sk.hits || 1) >= 1.8;
    H.forEach((h) => { h.heavy = heavy && h.tag !== 'splash' && h.tag !== 'chain' && h.tag !== 'line'; });
    const splashes = async (L) => { for (const h of L) { const v = U[h.t]; if (dead) return; if (h.tag === 'chain') { F.bolt(mid(first), mid(v), TONE.eng); sfx.zap(); await wait(90); } else if (h.tag === 'line') { F.beam(mid(first), mid(v), 4, TONE[h.type], 0.24); await wait(50); } impact(h, v); await wait(50); } };
    const main = H.filter((h) => !['splash', 'chain', 'line'].includes(h.tag)), rest = H.filter((h) => !main.includes(h));
    if (sk.target === 'low' && ult) { // GHOST DRIVE: vanishes, cuts from every side, comes back
      const [x, y] = mid(first); sfx.dash(); for (let i = 0; i < 6; i++) { u.fade = 1 - i / 5; await wait(30); }
      for (let i = 0; i < 6 && !dead; i++) { const a = i * 1.15 + 0.4, c = [Math.cos(a) * 74, Math.sin(a) * 52]; F.beam([x - c[0], y - c[1]], [x + c[0], y + c[1]], 2.4, TONE.eng, 0.3); sfx.slash(); jolt(4); await wait(75); }
      F.slash(x, y, dir, TONE.eng, 58, 0.3, 0.4); await wait(120); impact(H[0], first); await wait(260); u.fade = 1; return;
    }
    if (melee) {
      const [x, y] = spot(u), [X, Y] = spot(first), to = [X - dir * 52 - x - u.step * dir, Y - y]; sfx.dash(); F.smoke(x, y, 6, { v: 30, c: '#5a6478' });
      for (let i = 1; i <= 8; i++) { const p = (i / 8) ** 0.7; u.hold = [to[0] * p, to[1] * p]; u.trail = 1; await wait(22); }
      for (let i = 0; i < main.length && !dead; i++) { const h = main[i], v = U[h.t], [a, b] = mid(v); u.swing = 1; sfx.slash(); F.slash(a - dir * 6, b, dir * (i % 2 ? -1 : 1) * (i % 2 ? -1 : 1), TONE[h.type], heavy ? 50 : 36, i % 2 ? 0.7 : -0.35, 0.28); await wait(70); impact(h, v); if (ult) { const [fx, fy] = spot(v); F.boom(fx, fy - 8, 26, TONE.kin); F.ring(fx, fy, 120, '#ffd34a', { squash: 0.3, w: 10 }); jolt(11); } await wait(main[i + 1] ? 110 : 180); }
      await splashes(rest);
      for (let i = 7; i >= 0; i--) { u.hold = [to[0] * (i / 8), to[1] * (i / 8)]; await wait(18); } u.hold = null; u.trail = 0; await wait(180); return;
    }
    u.oy = -3; await wait(90);
    if (sk.target === 'all') {
      if (ult) { // SATURATION STRIKE: the sky falls
        for (let i = 0; i < 15 && !dead; i++) { const v = U[main[i % main.length].t], [x, y] = mid(v), X = x + Math.sin(i * 7) * 40, Y = y + 14 + Math.cos(i * 5) * 16; F.missile([X - dir * 120, -20], [X, Y], 0.34, { arc: 0, r: 1.3 }); if (i % 3 === 0) sfx.rocket(); setTimeout(() => { if (!dead) { F.boom(X, Y, 15); jolt(5); } }, 340 / speed); await wait(55); }
        await wait(330); for (const h of main) impact(h, U[h.t]);
      } else { u.recoil = 1; await Promise.all(main.map(async (h, i) => { const v = U[h.t]; await wait(i * 110); if (dead) return; const b = mid(v); sfx.rocket(); for (let q = 0; q < 3; q++) F.missile(muzzle(u), [b[0] + (q - 1) * 13, b[1] + (q - 1) * 6], 0.46 + q * 0.03, { arc: 50 + q * 16 }); await wait(460); impact(h, v); })); }
    } else if (ult && sk.pierce) { // DEADEYE LOCK
      const b = mid(first); F.lock(...b); sfx.tick(); await wait(620); if (dead) return; const a = muzzle(u), far = [b[0] + (b[0] - a[0]) * 0.8, b[1] + (b[1] - a[1]) * 0.8]; sfx.beam(); sfx.crit(); u.recoil = 1; u.ox -= dir * 14; if (!calm.matches) white = 0.6; F.beam(a, far, 13, TONE.kin, 0.55); F.ring(...a, 46, '#ffd34a', { w: 8 }); jolt(10); await wait(70); impact(main[0], first); await wait(260);
    } else for (let i = 0; i < main.length && !dead; i++) {
      const h = main[i], v = U[h.t], a = muzzle(u), b = mid(v), many = main.length > 1; u.recoil = 1;
      if (h.type === 'eng') { sfx.beam(); F.beam(a, b, heavy ? 11 : many ? 3.5 : 6, TONE.eng, heavy ? 0.5 : 0.3); await wait(heavy ? 130 : 80); }
      else if (h.type === 'ldk') { sfx.rocket(); F.missile(a, b, 0.4, { arc: sk.lob ? 66 : 26, r: heavy ? 1.7 : 1.15 }); await wait(many ? 130 : 400); if (many) { setTimeout(() => impact(h, v), 270 / speed); if (i === main.length - 1) await wait(290); continue; } }
      else { sfx.gun(); F.tracers(a, b, heavy ? 1 : 4, heavy); if (heavy) { u.ox -= dir * 9; F.smoke(...a, 4); } await wait(heavy ? 120 : 150); }
      impact(h, v); await wait(many ? 90 : 120);
    }
    await splashes(rest); await wait(320);
  }
  async function cut(u) {
    const c = $('.dv-cut'), role = ROLES[u.x.role];
    c.className = `dv-cut s${u.x.side}`; c.style.setProperty('--c', role.col);
    c.innerHTML = `<div><img src="${portrait(u.x.by, { size: 192, grade: u.x.grade, flip: !!u.x.side })}" alt=""><span><small>ULTIMATE · ${u.x.name}</small><b>${u.x.ult.name}</b></span></div>`;
    c.hidden = false; sfx.ult(); await wait(1000); c.hidden = true;
  }

  // ---- whose turn it is, in four places: the card by the buttons, the queue, a banner, and a marker over the machine
  function who() {
    const x = current(D); if (!x) return;
    shown = x.id;
    $('.dv-who').innerHTML = `<img src="${portrait(x.by, { size: 128, flip: !!x.side })}" alt=""><small>${x.side ? 'GILIRAN MUSUH' : 'GILIRAN LU'}</small><b>${x.name}</b>`;
    bar.className = `dv-bar s${x.side}`; bar.style.setProperty('--r', ROLES[x.role].col);
  }
  function queue() {
    const rest = D.order.slice(D.at).filter((id) => D.units[id].hp > 0);
    $('.dv-queue').innerHTML = rest.map((id, i) => { const x = D.units[id]; return `<i class="s${x.side} ${i ? '' : 'now'}"><img src="${portrait(x.by, { size: 64, flip: !!x.side })}" alt="${x.name}"></i>`; }).join('');
  }
  function turn() {
    const x = current(D); if (!x) return;
    if (x.side || auto) { panel.classList.add('off'); say.textContent = ''; wait(x.side ? 480 : 200).then(() => { if (!dead && current(D) === x) go(think(D)); }); return; }
    busy = false; pick = null; panel.classList.remove('off');
    const b = $('.dv-turn'); b.textContent = `GILIRAN ${x.name}`; b.hidden = true; void b.offsetWidth; b.hidden = false;
    panel.innerHTML = choices(D).map((c) => {
      const ult = c.k === 'ult', kd = kindOf(c.sk), full = ult && c.ok;
      return `<button data-k="${c.k}" class="${ult ? 'ult' : ''} ${full ? 'full' : ''}" ${c.ok ? '' : 'disabled'} style="--c:${ult ? ROLES[x.role].col : ICOL[kd] || DMG[c.sk.dmg]?.col || '#ffd34a'};--g:${ult ? x.rage : 100}%">
        ${icon(c.sk)}<b>${ult ? (full ? 'ULTIMATE!' : 'ULTIMATE') : c.k === 'basic' ? 'SERANG' : c.sk.name}</b><em>${reach(c.sk)}</em>${c.wait ? `<i>${c.wait.replace(' GILIRAN', '')}</i>` : ''}</button>`;
    }).join('');
    const lost = document.activeElement === document.body; choose('basic'); if (lost) panel.querySelector('.on').focus({ preventScroll: true });
  }
  panel.onclick = (ev) => { const b = ev.target.closest('[data-k]'); if (!b || busy) return; sfx.click(); choose(b.dataset.k, true); };
  function choose(key, tapped = false) {
    const c = choices(D).find((q) => q.k === key); if (!c?.ok) return;
    if (!c.targets.length && tapped && pick?.k === key) return go({ k: key, t: null });
    pick = c; panel.querySelectorAll('[data-k]').forEach((b) => { const on = b.dataset.k === key; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('em').textContent = on && !c.targets.length ? 'TAP LAGI!' : reach(choices(D).find((q) => q.k === b.dataset.k).sk); });
    say.innerHTML = `<b>${c.sk.name}</b> ${describe(c.sk)}<br> <u>${!c.targets.length ? 'TAP TOMBOLNYA SEKALI LAGI' : c.sk.target === 'ally' ? 'TAP KAWAN YANG MAU DIPULIHIN' : 'TAP MUSUHNYA'}</u>`;
    label();
  }
  function label() { U.forEach((u) => { const on = !busy && pick?.targets.includes(u.x.id); u.btn.disabled = !on; u.btn.setAttribute('aria-label', `${pick?.sk.name || ''} ke ${u.x.name}`); }); }
  function aim(id) { if (busy || !pick?.targets.includes(id)) return; sfx.click(); go({ k: pick.k, t: id }); }
  function go(c) { busy = true; pick = null; panel.classList.add('off'); $('.dv-turn').hidden = true; label(); play(act(D, c)); }

  $('[data-auto]').onclick = (e) => { auto = !auto; e.target.classList.toggle('on', auto); e.target.setAttribute('aria-pressed', auto); sfx.click(); if (auto && !busy) { busy = true; pick = null; $('.dv-turn').hidden = true; label(); turn(); } };
  $('[data-speed]').onclick = (e) => { speed = speed === 1 ? 2 : 1; e.target.textContent = `${speed}X`; e.target.classList.toggle('on', speed > 1); sfx.click(); };
  $('[data-quit]').onclick = () => { if (D.winner != null) return; sfx.click(); onQuit(); };

  // ---- drawing
  // who the chosen skill can hit; skills that pick for themselves only mark what the rules allow them
  const aimed = (u) => {
    if (busy || !pick) return false;
    if (pick.targets.includes(u.x.id)) return true;
    const t = pick.sk.target, O = open(D, current(D));
    return u.x.side === 1 && u.dead == null && (t === 'all' || t === 'jam' || (t === 'rand' && O.includes(u.x)) || (t === 'low' && O.reduce((a, b) => (b.hp / b.max < a.hp / a.max ? b : a)) === u.x));
  };
  function unit(u) {
    const x = u.x, [bx, by] = spot(u), X = Math.round(bx + u.ox + u.step * face(u) + (u.hold?.[0] || 0)), Y = Math.round(by + u.oy + (u.hold?.[1] || 0)), fly = air(u);
    if (u.dead != null) { const p = (T - u.dead) / 0.6; if (p > 1) { R(bx - 17, by - 4, 34, 5, '#14100e'); R(bx - 12, by - 9, 11, 6, '#3a3230'); R(bx + 2, by - 7, 12, 5, '#2a2422'); R(bx - 3, by - 12, 5, 6, '#4a403c'); if (Math.random() < 0.05) F.smoke(bx, by - 10, 1, { v: 5, r: 5 }); return; } pg.globalAlpha = 1 - p; }
    if (active(u)) { // spotlight from the roof, and a bright ring that turns
      F.lit(() => { const g = pg.createLinearGradient(0, by - 150, 0, by); g.addColorStop(0, '#fff2b000'); g.addColorStop(1, '#fff2b066'); pg.fillStyle = g; pg.beginPath(); pg.moveTo(X - 12, by - 150); pg.lineTo(X + 12, by - 150); pg.lineTo(X + 42, by); pg.lineTo(X - 42, by); pg.fill(); F.glow(X, by, 58, '#ffd34a', 0.75 + 0.25 * Math.sin(T * 6), 0.34); });
      pg.strokeStyle = '#ffe88a'; pg.lineWidth = 3; pg.setLineDash([16, 7]); pg.lineDashOffset = -T * 26; pg.beginPath(); pg.ellipse(X, by + 1, 43, 13, 0, 0, 7); pg.stroke(); pg.setLineDash([]);
    }
    if (aimed(u)) { const c = x.side ? '#ff3a4a' : '#5bff9b', w = 39, z = 2 + Math.sin(T * 7) * 2, h = u.top + 4; pg.fillStyle = c; for (const a of [-1, 1]) for (const b of [0, 1]) { const px = Math.round(X + a * (w + z)), py = Math.round(by - fly + 5 + z - b * (h + z * 2)); pg.fillRect(a > 0 ? px - 9 : px, py, 10, 3); pg.fillRect(a > 0 ? px - 1 : px, b ? py : py - 8, 3, 10); } }
    if (fly) { pg.fillStyle = 'rgba(0,0,0,.4)'; pg.beginPath(); pg.ellipse(X, by + 1, 26, 6, 0, 0, 7); pg.fill(); }
    const o = { y: Y - (fly ? fly + Math.sin(T * 2 + x.id) * 2 : 0), scale: u.sc, flip: !!x.side, t: T + u.off, state: 'idle', grade: x.grade, aura: true, minimalAura: true, flare: u.s.buff || u.s.rage >= 100 ? 1 : 0, recoil: u.recoil, swing: u.swing, hitFlash: u.flash, shadow: !fly };
    if (u.trail) for (const q of [2, 1]) { pg.globalAlpha = 0.16 * (3 - q); drawMecha2D(pg, x.by, { ...o, x: X - face(u) * q * 17, aura: false, shadow: false }); }
    if (u.dead == null) pg.globalAlpha = u.fade;
    drawMecha2D(pg, x.by, { ...o, x: X }); pg.globalAlpha = 1;
    if (u.dead != null) return;
    if (u.bar > 0) F.lit(() => { const a = u.x.side ? Math.PI : 0; pg.strokeStyle = '#6fe6ff'; pg.globalAlpha = 0.55 + 0.25 * Math.sin(T * 4 + x.id); for (const [w, r] of [[3, 40], [1, 44]]) { pg.lineWidth = w; pg.beginPath(); pg.ellipse(X, Y - fly - u.top * 0.45, r, u.top * 0.6, 0, a - 0.75, a + 0.75); pg.stroke(); } }); // a plate of light in front, not a bubble over the machine
    if (u.s.taunt) F.lit(() => F.glow(X, by, 52, '#ffd34a', 0.6, 0.4));
    if (u.s.stun) for (let i = 0; i < 4; i++) { const a = T * 6 + i * 1.57; R(X + Math.cos(a) * 20 - 1, Y - fly - u.top + 2 + Math.sin(a) * 5, 4, 4, i % 2 ? '#ffe14a' : '#ffffff'); }
    if (u.s.drones) for (let i = 0; i < 2; i++) { const dx = X + face(u) * (10 + i * 16) + Math.sin(T * 2 + i * 2) * 5, dy = Y - fly - u.top - 14 + Math.cos(T * 3 + i) * 3; R(dx - 7, dy, 14, 4, '#39465a'); R(dx - 3, dy - 3, 6, 3, '#ffb36b'); R(dx - 9 + (Math.floor(T * 30) % 2) * 2, dy - 2, 5, 1, '#e8f0f8'); R(dx + 4 - (Math.floor(T * 30) % 2) * 2, dy - 2, 5, 1, '#e8f0f8'); F.lit(() => F.glow(dx + face(u) * 6, dy + 2, 5, '#ff8a3a', 0.9)); }
  }
  function plate(u) {
    if (u.dead != null) return;
    const x = u.x, X0 = mid(u)[0], w = 54, X = Math.round(X0 - w / 2 + 8), Y = Math.max(x.side && x.i ? clear : 12, Math.round(spot(u)[1] - air(u) - u.top - (u.s.drones ? 32 : 17))), f = u.hp / x.max, now = active(u);
    let name = x.name; const gw = measure(x.grade) + 4; while (measure(name) > 84 - gw) name = name.slice(0, -1);
    drawText(pg, x.grade, X - 19, Y - 12, 1, GRADE_COL[x.grade], '#000000'); // the machine's tier
    drawText(pg, name, X - 19 + gw, Y - 12, 1, now ? '#ffe88a' : x.side ? '#ffc0c4' : '#d8f4ff', '#000000');
    // level tile, with one pip per rank under it
    R(X - 19, Y - 2, 17, 17, '#05080c'); R(X - 18, Y - 1, 15, 15, x.side ? '#7a1c28' : '#14506a'); drawText(pg, String(x.lv), Math.round(X - 10.5 - measure(String(x.lv)) / 2), Y + 1, 1, '#ffffff', '#00000088'); for (let i = 0; i < 5; i++) R(X - 17 + i * 3, Y + 11, 2, 2, i <= x.rank ? '#ffd34a' : '#00000066');
    // HP bar with the percentage in it; what a blow took off stays behind in orange for a moment
    const hot = f > 0.5 ? '#2fbf69' : f > 0.25 ? '#d99a1e' : '#e0384a', pctOf = (n) => (n <= 0 ? 0 : Math.max(1, Math.round(n * 100)));
    R(X - 1, Y - 1, w + 2, 14, '#05080c'); R(X, Y, w, 9, '#301319'); R(X, Y, (w * u.lag) / x.max, 9, '#ff7a2a'); R(X, Y, w * f, 9, hot); R(X, Y, w * f, 1, '#ffffff66');
    // the chosen attack: the part that would go is striped red, the loss stands big over the machine
    let cost = null;
    if (!busy && pick?.sk.dmg && x.side && aimed(u)) {
      const n = guess(D, current(D), x, pick.sk), wall = pick.sk.pierce ? 0 : u.bar, cut = Math.min(u.hp, Math.max(0, n - wall)), m = typeMult(pick.sk.dmg, x.armor), kill = cut >= u.hp, sure = n * 0.93 - wall >= u.hp && (pick.sk.sure || !x.dodge);
      cost = { cut, m, kill, sure, n }; const a = Math.round(X + (w * (u.hp - cut)) / x.max), b = Math.round(X + w * f);
      for (let q = a; q < b; q++) for (let j = 0; j < 9; j++) if ((q + j + Math.floor(T * 14)) % 6 < 3) R(q, Y + j, 1, 1, '#ff3246'); else R(q, Y + j, 1, 1, '#7a0f1e');
      R(a - 1, Y - 2, 2, 13, '#ffffff');
    }
    const hp = `${pctOf(f)}%`; drawText(pg, hp, Math.round(X + w / 2 - measure(hp) / 2), Y + 1, 1, '#ffffff', '#000000');
    if (u.bar > 0) { const q = Math.min(w, (w * u.bar) / x.max); R(X - 1, Y - 4, q + 2, 4, '#05080c'); R(X, Y - 3, q, 3, '#7fe6ff'); }
    R(X, Y + 10, w, 2, '#1a2430'); R(X, Y + 10, (w * u.s.rage) / 100, 2, u.s.rage >= 100 ? (Math.floor(T * 6) % 2 ? '#ffffff' : '#ffb36b') : '#c88a4a');
    const tag = [u.s.jam && ['v', '#ff6bd6'], u.s.buff && ['^', '#ffb36b'], u.s.silence && ['X', '#c27dff']].filter(Boolean);
    tag.forEach(([g, c], i) => { const tx = X + w - 8 - i * 10, ty = Y + 15; R(tx - 1, ty - 1, 9, 9, '#05080c'); if (g === 'X') drawText(pg, g, tx + 1, ty, 1, c); else for (let j = 0; j < 4; j++) R(tx + 3 - (g === '^' ? j : 3 - j), ty + 1 + j, 1 + 2 * (g === '^' ? j : 3 - j), 1, c); });
    if (cost) {
      const { cut, m, kill, sure, n } = cost, t = kill ? (sure ? 'HANCUR!' : `-${pctOf(cut / x.max)}%`) : cut ? `-${pctOf(cut / x.max)}%` : `TAMENG -${pctOf(Math.min(1, n / u.bar))}%`, z = cut ? 2 : 1, c = kill ? '#ffd34a' : !cut ? '#7fe6ff' : m > 1 ? '#5bff9b' : m < 1 ? '#b4c0ce' : '#ffffff', note = !cut ? '' : kill && !sure ? 'BISA HANCUR' : m > 1 ? 'LEMAH! X1.5' : m < 1 ? 'TAHAN X0.6' : '', q = Math.max(measure(t) * z, measure(note)), tx = Math.round(X0 - q / 2), hh = note ? 27 : 2 + z * 8 + 2, ty = Math.round(spot(u)[1] - hh + 6); // at its feet, so the machine stays in sight
      R(tx - 5, ty - 3, q + 10, hh, '#05080cee'); R(tx - 5, ty - 3, 2, hh, c); R(tx + q + 3, ty - 3, 2, hh, c); drawText(pg, t, Math.round(X0 - (measure(t) * z) / 2), ty, z, c, '#000000'); if (note) drawText(pg, note, Math.round(X0 - measure(note) / 2), ty + 16, 1, c);
    }
    if (now) { const ax = Math.round(X0), ay = Y - 25 + Math.round(Math.abs(Math.sin(T * 5)) * 5); for (let j = 0; j < 9; j++) R(ax - 9 + j - 1, ay + j - 1, 21 - j * 2, 3, '#05080c'); for (let j = 0; j < 8; j++) R(ax - 8 + j, ay + j, 17 - j * 2, 1, j < 2 ? '#fff6c0' : '#ffd34a'); }
  }
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000 || 0) * speed; last = now; if (freeze > 0) { freeze -= dt; dt *= 0.1; } T += dt;
    if (!host.clientWidth) return;
    for (const u of U) { const q = Math.exp(-dt * 9); u.ox *= q; u.oy *= q; u.step += ((active(u) ? 13 : 0) - u.step) * Math.min(1, dt * 9); u.flash = Math.max(0, u.flash - dt * 5); u.recoil = Math.max(0, u.recoil - dt * 4); u.swing = Math.max(0, u.swing - dt * 4.5); u.lag = u.hp > u.lag ? u.hp : T - (u.hurt ?? -9) < 0.55 ? u.lag : u.lag + (u.hp - u.lag) * Math.min(1, dt * 5); }
    shake = Math.max(0, shake - dt * 24); white = Math.max(0, white - dt * 3.5); cheer = Math.max(0, cheer - dt * 0.9); dark += (darkTo - dark) * Math.min(1, dt * 8);
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.imageSmoothingEnabled = false;
    if (shake > 0.3) pg.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
    stage(pg, { VW, VH, gTop, t: T, cheer: Math.min(1, cheer), dark, pads: U.map((u) => { const [x, y] = spot(u); return { x, y, side: u.x.side, dead: u.dead != null }; }) });
    for (const u of [...U].sort((a, b) => a.py + (a.hold?.[1] || 0) - b.py - (b.hold?.[1] || 0))) unit(u);
    for (const u of U) plate(u);
    F.draw(T, dt);
    for (let i = FLOAT.length - 1; i >= 0; i--) { const f = FLOAT[i], p = (T - f.t) / 1.15; if (p >= 1) { FLOAT.splice(i, 1); continue; } pg.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; const s = f.s + (f.s > 1 && p < 0.07 ? 1 : 0), w = measure(f.text) * s; drawText(pg, f.text, Math.round(Math.max(2, Math.min(VW - w - 2, f.x - w / 2))), Math.round(f.y - Math.min(1, p * 2.5) * 16), s, f.col, '#000000'); pg.globalAlpha = 1; }
    if (white > 0.02) { pg.setTransform(1, 0, 0, 1, 0, 0); pg.fillStyle = `rgba(255,255,255,${white})`; pg.fillRect(0, 0, VW, VH); }
  }
  who(); size(); panel.classList.add('off'); queue(); raf = requestAnimationFrame(frame); Promise.resolve(ready).then(() => wait(400)).then(() => !dead && play(D.start));
  return { destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); host.innerHTML = ''; } };
}
