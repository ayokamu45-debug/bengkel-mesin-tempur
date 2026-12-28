// SERBU MARKAS = ADU AURA. Three duels of the own squad against the guards of the other clan, then everybody shoots at the base together.
// Hold a finger: both auras run to the middle of the bar. Let go when they meet and he is caught out; too early is even, too late and he strikes first.
// The rules on top are pure functions (contoh/tes can run them); the rest is the show on panggung.js. The server only gets the number.
import { typeMult } from './rules.js?v=95';
import { rtsProfile } from './balance.js?v=3';
import { portrait } from './portrait.js?v=101';
import { skip } from './perf.js?v=2';
import { createPanggung, actor, kindOf, colOf, SC } from './panggung.js?v=3';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const FULL = { CEPAT: 1.8, SEDANG: 2.4, LAMBAT: 3 }, HIT = { CEPAT: 0.9, SEDANG: 1, LAMBAT: 1.15 }, WIN = [0.24, 0.2, 0.17], LATE = 40; // seconds to a full aura, weight of a blow, seconds that count as right in duel 1, 2, 3; LATE: ms given for the delay of a screen and a finger
const PACE = { ASSASSIN: 'CEPAT', BRAWLER: 'CEPAT', TANKER: 'LAMBAT', ARTILLERY: 'LAMBAT' }, STEP = { CEPAT: 2, SEDANG: 1, LAMBAT: 0 };
const ARMOR_OF = { MECHA: 'lapis', CARRIER: 'lapis', SUBMARINE: 'lapis', AIRCRAFT: 'ringan', HOVERCRAFT: 'ringan', LANDSHIP: 'berat', WARSHIP: 'berat' }; // as in the tournament
export const OUT = { KETIKUNG: [1.4, 0.35], AMAN: [0.7, 0.7], KEDULUAN: [0.45, 1] }; // my blow, his blow
const ty = (d, a) => { const m = typeMult(d, a); return m > 1 ? 1.3 : m < 1 ? 0.75 : 1; };
// what the rules need of a machine. avg = mean power of the player's own squad: everything is measured against that, so a weak squad is not left out
export function fighter(unit, avg, guard = false) {
  const p = rtsProfile(unit), r = Math.sqrt(p.power / Math.max(1, avg));
  return { power: p.power, r: guard ? clamp(r, 0.85, 1.2) : clamp(r, 0.8, 1.3), pace: PACE[p.cs.role] || 'SEDANG', role: p.cs.role, dmg: p.cs.basic.dmg || 'kin', armor: ARMOR_OF[p.cs.kelas] || 'lapis' };
}
export const judge = (held, T, win) => (held < T - win / 2 ? 'AMAN' : held <= T + win / 2 + LATE ? 'KETIKUNG' : 'KEDULUAN'); // all in ms
export const flashAt = (g, rnd) => Math.max(0.9, FULL[g.pace] * (0.65 + rnd * 0.5));
export const chargeOf = (m, held) => 0.25 + 0.75 * clamp(held / FULL[m.pace], 0, 1);
export function trade(m, g, c, out, tired) { // percent of HP the guard loses, and I lose
  const [a, b] = OUT[out];
  return { hurt: 40 * c * HIT[m.pace] * a * (m.r / g.r) * ty(m.dmg, g.armor) * (tired ? 0.9 : 1), loss: 62 * HIT[g.pace] * b * (g.r / m.r) * ty(g.dmg, m.armor) };
}
export function outlook(m, g, tired) {
  const mine = ty(m.dmg, g.armor), his = ty(g.dmg, m.armor), q = m.r / g.r, d = STEP[m.pace] - STEP[g.pace], e = (mine / his) * q * q * [0.87, 0.93, 1, 1.07, 1.15][d + 2] * (tired ? 0.9 : 1);
  const good = [mine > 1 && 'SENJATA NEMBUS', his < 1 && 'BADAN KEBAL', q >= 1.07 && 'LEBIH KUAT', d > 0 && 'LEBIH CEPET'].find(Boolean), bad = [his > 1 && 'BADAN KEBOBOL', mine < 1 && 'SENJATA MENTAL', q <= 0.93 && 'KALAH TENAGA', d < 0 && 'KALAH CEPET', 'LAGI CAPEK'].find(Boolean);
  return e >= 1.2 ? { edge: e, say: 'ENAK', why: good } : e <= 0.83 ? { edge: e, say: 'BERAT', why: bad } : { edge: e, say: 'IMBANG', why: 'SEIMBANG' };
}
export const scoreOf = (hurts, lefts, f) => Math.min(10000, Math.round(hurts.reduce((a, h) => a + 20 * h, 0) + 4000 * f * (0.1 + (0.9 * lefts.reduce((a, h) => a + h, 0)) / (100 * lefts.length))));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const HOLES = [[-70, -40], [40, -72], [-10, -110], [88, -50], [-30, -66], [16, -30]];
// o: { clan, cols: [mine, theirs], ratio, team: [{ unit, s }], guards: [{ unit, s, owner, robot, i }], sfx, paused(), onQuit(), onScore(n, res), onEnd({ score, down, res }) }
// res: one figure per guard of the server's list (place i): 0 not reached, 1 knocked out, 2 still standing
export function createAdu(host, o) {
  const el = document.createElement('div'); el.className = 'adu'; host.append(el);
  el.innerHTML = `<canvas></canvas><div class="adu-tags"></div><div class="adu-pl l" hidden></div><div class="adu-mid" hidden></div><div class="adu-pl r" hidden></div><div class="adu-next" hidden></div>
    <b class="adu-word" role="status"></b><div class="adu-bar" hidden></div><p class="adu-hint" hidden></p><i class="adu-jari"></i><div class="adu-cards" hidden></div><div class="adu-num" hidden></div><button class="adu-x" aria-label="Mundur">X</button>`;
  el.style.setProperty('--a', o.cols[0]); el.style.setProperty('--b', o.cols[1]);
  const $ = (q) => el.querySelector(q), P = createPanggung($('canvas'), { cols: o.cols, seed: o.clan.length }), S = o.sfx, avg = o.team.reduce((a, x) => a + rtsProfile(x.unit).power, 0) / o.team.length;
  const team = o.team.map((x, i) => ({ ...x, i, m: fighter(x.unit, avg), kind: kindOf(x.unit), used: false })), guards = o.guards.map((x) => ({ ...x, m: fighter(x.unit, avg, true), kind: kindOf(x.unit) }));
  const base = P.base(o.clan, 0.66, { ratio: Math.max(0.05, o.ratio) }), hurts = [], lefts = [], info = { down: 0, res: '000' };
  P.sfx = { shot: (a, big) => S.shot({ side: 'ally', arm: a.kind.armKind, melee: a.kind.melee, dmgType: a.kind.dmg, big }), boom: (big) => S.boom(big) };
  let dead = false, raf = 0, last = 0, act = null, tired = false, spot = false; // act: what the finger does now { down(ts), up(ts), tick(now), reset() }

  const say = (q, html) => { const e = $(q); e.hidden = html == null; if (html != null) e.innerHTML = html; return e; };
  const word = (t, col = '#ffd34a', small = '') => { const w = $('.adu-word'); w.style.color = col; w.innerHTML = t ? `${t}${small ? `<small>${small}</small>` : ''}` : ''; w.classList.remove('go'); void w.offsetWidth; if (t) w.classList.add('go'); };
  const phase = (f) => { el.dataset.fase = f; };
  const plate = (side, x) => { say(side ? '.adu-pl.r' : '.adu-pl.l', `<b>${esc(x.s.name)}<i style="color:${colOf(x.s)}">${x.s.grade}</i></b><span class="adu-hp"><u></u><small>100%</small></span><em>${x.owner ? `PUNYA ${esc(x.owner)}` : x.robot ? 'PENJAGA MARKAS' : 'PUNYA LU'}</em>`); };
  const hp = (side, n) => { const e = $(side ? '.adu-pl.r' : '.adu-pl.l'), q = Math.max(0, n); e.querySelector('u').style.width = `${q}%`; e.querySelector('small').textContent = `${q > 0 ? Math.max(1, Math.round(q)) : 0}%`; e.classList.toggle('low', q <= 30); };
  const mid = (d, r) => say('.adu-mid', d == null ? null : `<b>DUEL ${d + 1}/3</b><span>${[0, 1].map((i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span>`);

  P.over = (g) => {
    if (spot) { const x = Math.round(P.VW * 0.27), y = P.GY; g.strokeStyle = o.cols[0]; g.lineWidth = 2; g.globalAlpha = 0.6 + 0.3 * Math.sin(P.T * 5); g.setLineDash([9, 6]); g.lineDashOffset = -P.T * 20; g.beginPath(); g.ellipse(x, y, 46, 13, 0, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  };

  // ---- the show, from top to bottom
  async function run() {
    // 1. the three guards in front of their base
    P.dark = P.darkTo = 0.7; phase('masuk'); S.intro?.(); let skip = null; const pass = new Promise((r) => { skip = r; }); act = { down: () => skip() };
    const row = guards.map((x, i) => actor(x.s, 1, x.kind, { fx: [0.4, 0.62, 0.84][i], sc: 0.95, dy: 4 })); P.actors = row;
    row.forEach((a, i) => P.at(300 + i * 700, () => { P.light(a, 0.85); S.lit(i * 2); $('.adu-tags').insertAdjacentHTML('beforeend', `<span style="left:${a.fx * 100}%"><b>${esc(guards[i].s.name)}</b>${guards[i].owner ? esc(guards[i].owner) : 'PENJAGA'}</span>`); }));
    say('.adu-hint', 'TIGA PENJAGA. SIAPA YANG LU MAJUIN?');
    await Promise.race([P.wait(3300), pass]); if (dead) return; act = null; P.clear(); $('.adu-tags').innerHTML = ''; say('.adu-hint', null);
    for (let i = 0; i < 3 && !dead; i++) await duel(i);
    if (!dead) await finale();
  }

  const came = (G, v) => { if (G.i != null) info.res = [...info.res].map((q, n) => (n === G.i ? v : q)).join(''); o.onScore(scoreOf(hurts, [0], 0), info.res); };
  async function duel(i) {
    const G = guards[i], R = actor(G.s, 1, G.kind, { fx: 0.73 }); P.R = R; P.L = null; P.actors = [R]; P.line = false; P.lean = 0; P.seam = 0.5; R.hp = 100;
    // 2. who goes?
    phase('pilih'); P.darkTo = 0.25; P.dark = 0.25; P.camTo = 44; spot = true; P.light(R, 0.6); plate(1, G); mid(i, 0); word('SIAPA YANG MAJU?', '#ffffff');
    say('.adu-next', i < 2 ? `<small>HABIS INI</small>${guards.slice(i + 1).map((x) => `<img src="${portrait(x.s.by, { flip: true })}" alt="${esc(x.s.name)}">`).join('')}` : null);
    if (team.every((x) => x.used)) { tired = true; team.forEach((x) => { x.used = false; }); }
    const M = await new Promise((res) => {
      const box = say('.adu-cards', team.map((x, n) => { const q = outlook(x.m, G.m, tired); return `<button data-n="${n}" class="${q.say.toLowerCase()}" ${x.used ? 'disabled' : ''}><img src="${portrait(x.s.by)}" alt=""><span><b>${esc(x.s.name)}</b><em>${x.used ? 'UDAH MAJU' : q.say}</em><small>${x.used ? '' : q.why}</small></span></button>`; }).join(''));
      box.onclick = (e) => { const b = e.target.closest('[data-n]'); if (b && !b.disabled) { S.click(); res(team[+b.dataset.n]); } };
    });
    if (dead) return; M.used = true; came(G, '2'); say('.adu-cards', null); say('.adu-next', null); word(''); spot = false;
    // 3. my machine storms in
    const L = actor(M.s, 0, M.kind, { fx: 0.27, ox: -P.VW * 0.45 }); L.hp = 100; P.L = L; P.actors = [R, L]; P.camTo = 0; P.darkTo = 0.45; L.dash = { t: P.T, d: 0.35, from: L.ox, to: 0 }; S.dash(); plate(0, M);
    P.at(300, () => { P.F.smoke(L.x, L.y, 9, { v: 40, c: '#5a6478' }); P.jolt(4); P.light(L, 0.6); P.line = true; S.lit(2); }); await P.wait(900);
    // 4. two rounds of holding and letting go
    for (let r = 0; r < 2 && !dead && L.hp > 0 && R.hp > 0; r++) {
      mid(i, r); const { out, c } = await hold(M, G, i, r); if (dead) return;
      const { hurt, loss } = trade(M.m, G.m, c, out, tired), mine = (big) => { const n = Math.min(R.hp, hurt); R.hp -= n; P.strike(L, R, big, () => { P.pop(P.mid(R)[0], P.mid(R)[1] - 30, `-${Math.round(n)}%`, out === 'KETIKUNG' ? '#ffd34a' : '#ffffff', big ? 3 : 2); hp(1, R.hp); S.hit(); }); }, his = (big) => { const n = Math.min(L.hp, loss); L.hp -= n; P.strike(R, L, big, () => { P.pop(P.mid(L)[0], P.mid(L)[1] - 30, `-${Math.round(n)}%`, '#ff8a7a', big ? 3 : 2); hp(0, L.hp); S.hit(); }); };
      phase('hantam'); say('.adu-hint', null);
      if (out === 'KETIKUNG') { P.white = 0.35; P.freeze = 0.08; word('PAS!', '#ffd34a', 'MUSUHNYA KETIKUNG'); S.parry(); P.lean = 0.24; L.qTo = 1.3; R.qTo = 0.15; mine(true); if (R.hp > 0) P.at(720, () => his(false)); }
      else if (out === 'AMAN') { word('KECEPETAN', '#d8f4ff', 'SAMA-SAMA KENA'); L.qTo = R.qTo = 1; mine(false); if (R.hp > 0) his(false); }
      else { word('TELAT!', '#ff5a5a', 'LU KEDULUAN'); P.lean = -0.24; L.qTo = 0.3; R.qTo = 1.25; his(true); P.at(720, () => mine(false)); }
      await P.wait(1450); P.lean = 0; if (R.hp > 0) R.qTo = 0.6; if (L.hp > 0) L.qTo = 0.6;
    }
    if (dead) return; mid(i, 2); hurts.push(100 - R.hp); lefts.push(L.hp); came(G, R.hp <= 0 ? '1' : '2');
    // 5. how it ended
    phase('selesai'); say('.adu-bar', null); if (R.hp <= 0) { info.down++; P.burst(R); word('PADAM!', '#ffd34a', `${esc(G.s.name)} TUMBANG`); } else { word('MASIH BERDIRI', '#ffffff', `SISA ${Math.max(1, Math.round(R.hp))}%`); }
    if (L.hp <= 0) { L.qTo = L.litTo = 0; P.F.smoke(L.x, L.y - 40, 12, { v: 14, up: 40 }); P.at(500, () => { L.dash = { t: P.T, d: 0.5, from: L.ox, to: -P.VW * 0.5 }; }); if (R.hp > 0) word('ROBOT LU TUMBANG', '#ff8a7a', `PENJAGA SISA ${Math.max(1, Math.round(R.hp))}%`); }
    P.line = false; await P.wait(1250); word(''); say('.adu-pl.l', null); say('.adu-pl.r', null); mid(null);
  }

  // the bar under the machines: my aura comes from the left, his from the right, and at T they meet in the middle. The gold part is exactly the time that counts.
  const path = (x, k, trick) => { if (x > 1) return 2 - path(Math.max(0, 2 - x), k, trick); return (!trick || x < 0.4 ? x : x < 0.58 ? 0.4 : 0.4 + ((x - 0.58) / 0.42) * 0.6) ** k; }; // k: how much it speeds up; trick: he hesitates halfway
  const hint = (t) => { const e = $('.adu-hint'); if (e.hidden || e.textContent !== t) say('.adu-hint', t); };
  function meter(T, win, k, trick, who = ['AURA LU', 'AURA MUSUH']) {
    const e = say('.adu-bar', `<i></i><i></i><u></u><em>${who[0]}</em><em>${who[1]}</em>`), [a, b] = e.querySelectorAll('i'), z = 50 * path(1 - win / 2 / T, k, trick); delete e.dataset.out; e.querySelector('u').style.cssText = `left:${z}%;right:${z}%`;
    return (t) => { const f = 50 * path(t / T, k, trick), his = Math.min(100, f), mine = Math.min(his, 100 - his), on = Math.abs(t - T) <= win / 2; a.style.transform = `translateX(${mine - 100}%)`; b.style.transform = `translateX(${100 - his}%)`; if (e.classList.contains('on') !== on) e.classList.toggle('on', on); };
  }
  // nobody holds yet: the bar shows how it is done, with a finger next to it
  function demo(ms, T, draw) { const on = ms > 0, t = ms % 2700, up = t > 1500; el.classList.toggle('contoh', on); el.classList.toggle('angkat', on && up); draw(on ? T * Math.min(1, t / 1500) : 0); hint(on && up ? 'LEPAS PAS KETEMU' : 'TAHAN LAYAR'); }

  // one round: resolves with how the finger did
  function hold(M, G, i, r) {
    return new Promise((res) => {
      const L = P.L, R = P.R, win = WIN[i] * 1000, T = flashAt(G.m, Math.random()) * 1000, draw = meter(T, win, [1.2, 1.5, 1.9][i], G.m.role === 'DISRUPTOR'); let born = 0, at = 0, lit = false, beat = 0, hum = 0;
      const reset = () => { at = beat = 0; lit = false; born = performance.now(); L.qTo = R.qTo = 0.6; phase('tahan'); draw(0); hint('TAHAN LAYAR'); el.classList.remove('contoh', 'angkat'); };
      const end = (out, held) => { act = null; $('.adu-bar').dataset.out = out; res({ out, c: chargeOf(M.m, held / 1000) }); };
      act = {
        reset, down: (ts) => { if (!at) { at = ts; el.classList.remove('contoh', 'angkat'); hint('LEPAS PAS KETEMU'); } },
        up: (ts) => { if (!at) return; const held = ts - at; if (held < 150) return reset(); /* only a tap */ draw(held); end(judge(held, T, win), held); },
        tick: (now) => {
          if (!at) return demo(now - born - (i + r ? 1500 : 400), T, draw);
          const t = now - at, c = chargeOf(M.m, t / 1000); draw(t); L.qTo = 0.6 + (0.65 * (c - 0.25)) / 0.75; R.qTo = lit ? 0.3 : 0.6 + 0.5 * Math.min(1, t / T);
          if (now - hum > 90) { hum = now; S.hum((c - 0.25) / 0.75); P.jolt(1 + c); }
          while (beat < 3 && t >= T - 900 + beat * 300) S.tik(beat++); // three beats, and the fourth is the moment
          if (beat === 3 && t >= T) { beat = 4; S.cring(); }
          if (!lit && t >= T - win / 2) { lit = true; phase('nyala'); hint('LEPAS!'); }
          if (t > T + win / 2 + LATE + 60) end('KEDULUAN', T);
        },
      };
      reset(); if (finger != null || space) act.down(performance.now()); // already holding when the round opens
    });
  }

  // 6. everybody shoots
  async function finale() {
    const n = team.length, sc = n > 4 ? 0.95 : 1.25, step = Math.min(74, (P.VW * 0.6) / n); P.L = P.R = null; P.line = false; base.x = 0.8;
    P.actors = team.map((x, i) => actor(x.s, 0, x.kind, { x: P.VW * 0.1 + i * step, y: P.GY - (i % 2 ? 10 : 0), sc })); P.darkTo = 0.1; P.white = 0.25; phase('bareng'); word('SEMUA BANGUN!', '#ffffff'); await P.wait(700); if (dead) return;
    const gap = Math.max(350, 1400 / n), win = 400, T = gap * n + win / 2, A = P.actors, draw = meter(T, win, 1, false, ['ROBOT LU', 'MARKAS']), f = await new Promise((res) => {
      let at = 0, lit = 0, born = 0, hum = 0; const end = (q) => { act = null; res(q); };
      const reset = () => { at = lit = 0; born = performance.now(); A.forEach((a) => { a.qTo = a.litTo = 0; }); hint('TAHAN LAYAR'); draw(0); phase('kumpul'); el.classList.remove('contoh', 'angkat'); };
      const light = (t) => { while (lit < n && t >= gap * (lit + 1)) { const a = A[lit++]; P.light(a, 0.8); a.q = 1.1; S.lit(lit); if (lit === n) { P.white = 0.3; phase('nyala'); hint('LEPAS!'); S.cring(); } } };
      const late = () => { word('TELAT!', '#ff8a7a', 'KEPANASAN'); end(0.75); };
      act = {
        reset, down: (ts) => { if (!at) { at = ts; word(''); el.classList.remove('contoh', 'angkat'); hint('LEPAS PAS KETEMU'); } }, up: (ts) => { if (!at) return; light(ts - at); if (!lit) return reset(); const out = judge(ts - at, T, win); draw(ts - at); if (out === 'AMAN' && lit < n) { word('KECEPETAN', '#d8f4ff', `BARU NYALA ${lit}`); return end(lit / n); } if (out === 'KEDULUAN') return late(); word('KOMPAK!'); end(1); },
        tick: (now) => {
          if (!at) return demo(now - born - 1500, T, draw); draw(now - at); if (now - hum > 90) { hum = now; S.hum(lit / n); P.jolt(1 + lit / 2); }
          light(now - at);
          if (now - at > T + win / 2 + LATE + 60) late();
        },
      };
      reset(); if (finger != null || space) act.down(performance.now());
    });
    if (dead) return; phase('tembak'); say('.adu-hint', null); say('.adu-bar', null); const go = A.filter((a) => a.litTo), score = scoreOf(hurts, lefts, f), q = 0.74 * Math.sqrt(Math.max(f, 1 / n) / n) * (0.55 + score / 20000); // the better the attack, the bigger the holes
    go.forEach((a, i) => P.at(i * 260, () => { const [x, y] = HOLES[i % 6]; P.strike(a, P.onBase(base, x, y), true, () => { P.stamp(base, a.s, x, y, q); S.boom(true); const [X, Y] = P.onBase(base, x, y); P.F.boom(X, Y, 26); P.jolt(6); }); }));
    await P.wait(go.length * 260 + 700); if (dead) return;
    const num = say('.adu-num', '<small>AURA LU</small><b>0</b>').querySelector('b'); word(''); o.onScore(score, info.res); phase('nilai'); S.done?.();
    for (let i = 1; i <= 20 && !dead; i++) { num.textContent = Math.round(score * (1 - (1 - i / 20) ** 3)).toLocaleString('id-ID'); await P.wait(42); }
    await P.wait(900); if (!dead) o.onEnd({ score, ...info });
  }

  // ---- one finger, or the space bar
  let finger = null, space = false; // what is down now, also between two rounds
  const down = (e) => { if (e.target.closest('button') || finger != null) return; finger = e.pointerId; act?.down?.(e.timeStamp); }, up = (e) => { if (e.pointerId !== finger) return; finger = null; act?.up?.(e.timeStamp); }, lost = (e) => { if (e.pointerId === finger) { finger = null; act?.reset?.(); } };
  const key = (e) => {
    if (e.code !== 'Space') return;
    if (e.type === 'keyup') { if (!space) return; space = false; e.preventDefault(); act?.up?.(e.timeStamp); return; }
    if (!space && (e.repeat || o.paused() || e.target.closest?.('button'))) return; // on a button the space bar presses that button
    e.preventDefault(); if (!e.repeat) { space = true; act?.down?.(e.timeStamp); }
  };
  el.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', lost); addEventListener('keydown', key); addEventListener('keyup', key); el.oncontextmenu = (e) => e.preventDefault();
  $('.adu-x').onclick = (e) => { e.currentTarget.blur(); o.onQuit(); };
  P.warm = [...new Set([...guards, ...team].map((x) => x.s))].slice(0, 9);

  const frame = (now) => {
    if (dead) return; raf = requestAnimationFrame(frame); if (skip(now, last, 25)) { if (!o.paused()) act?.tick?.(performance.now()); return; } // the timing is judged on every picture, drawn or not
    const real = (now - last) / 1000 || 0; last = now;
    if (document.hidden || o.paused() || real > 1) { act?.reset?.(); finger = null; space = false; return; } // a sheet or another app on top: this round starts over, nobody is punished
    act?.tick?.(performance.now()); P.frame(real);
  };
  P.size(); raf = requestAnimationFrame(frame); run();
  return { destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('pointerup', up); removeEventListener('pointercancel', lost); removeEventListener('keydown', key); removeEventListener('keyup', key); el.remove(); } };
}
