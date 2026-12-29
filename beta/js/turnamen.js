// TURNAMEN ARENA (v15): 3 vs 3 against other players' guard teams, plus border, title and boards. Runs in turnamen.html,
// a frame over the game; `host` (js/app.js, openArena) is its only way to the save and to the server.
// The server decides every result: it plays the fight again from my choices (supabase/functions/turnamen).
import { RANKS, summarize } from './data.js?v=11';
import './gulir.js?v=1';
import { GRADE_COL } from './mecha2d.js?v=101';
import { ROLES, synergyOf } from './rules.js?v=95';
import { portrait } from './portrait.js?v=101';
import { createMusic } from './music.js?v=2';
import { combatStats } from './combat.js?v=95';
import { newDuel, replay, synText, gradeBonus } from './tn-duel.js?v=3';
import { createLineup, PLACE } from './tn-lineup.js?v=5';
import { createDuelView, icon } from './tn-duelview.js?v=6';
import { BORDERS } from './border-list.js?v=1';
import { borderEl } from './border.js?v=2';
import { badgeEl, borderNow, faceOf } from './flair.js?v=2';
import { TITLES, titleBy, titleHtml } from './title.js?v=1';

const host = parent !== window && parent.bmtArena;
const $ = (s, r = document) => r.querySelector(s), view = $('#view'), pop = $('#pop');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n) => n.toLocaleString('id-ID'), signed = (n) => `${n > 0 ? '+' : ''}${num(n)}`;

// ---- sound (same recipe as the game's bleeps); on or off follows the game's own settings
let ac = null;
const music = createMusic(), loud = () => host.sound();
const beep = (f, d, { type = 'square', vol = 0.035, at = 0, slide = 0 } = {}) => { if (!loud() || !ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, f + slide), t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); };
let nb = null;
const noise = (d, { vol = 0.06, freq = 1000, to = 0, filter = 'lowpass' } = {}) => { if (!loud() || !ac) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const q = nb.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; } const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; f.type = filter; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.02); };
const sfx = {
  click: () => beep(520, 0.05, { vol: 0.03 }), tick: () => beep(1100, 0.03, { vol: 0.02 }),
  gun: () => noise(0.12, { freq: 2600, to: 500, vol: 0.08 }), beam: () => { beep(1500, 0.22, { type: 'sawtooth', slide: -1100, vol: 0.03 }); noise(0.2, { freq: 3000, filter: 'highpass', vol: 0.02 }); },
  rocket: () => noise(0.4, { freq: 500, to: 2200, vol: 0.05 }), hit: () => { noise(0.12, { freq: 900, to: 200, vol: 0.09 }); beep(150, 0.08, { slide: -80 }); },
  crit: () => { noise(0.25, { freq: 1600, to: 120, vol: 0.13 }); beep(220, 0.2, { slide: -170, type: 'sawtooth', vol: 0.05 }); }, boom: () => noise(0.9, { freq: 900, to: 50, vol: 0.2 }),
  dash: () => noise(0.18, { freq: 400, to: 1800, filter: 'bandpass', vol: 0.06 }), slash: () => noise(0.12, { freq: 5000, to: 1200, filter: 'highpass', vol: 0.06 }), zap: () => beep(1800, 0.14, { type: 'sawtooth', slide: -1500, vol: 0.03 }),
  heal: () => [660, 880, 1100].forEach((f, i) => beep(f, 0.12, { at: i * 0.06, type: 'triangle' })), shield: () => beep(300, 0.25, { type: 'triangle', slide: 260, vol: 0.05 }), power: () => beep(220, 0.25, { slide: 440, vol: 0.03 }),
  ult: () => { beep(110, 0.9, { type: 'sawtooth', slide: 660, vol: 0.05 }); noise(0.8, { freq: 300, to: 3000, vol: 0.06 }); }, win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.2, { at: i * 0.11, vol: 0.045 })), lose: () => [392, 330, 262].forEach((f, i) => beep(f, 0.22, { at: i * 0.16 })),
};
addEventListener('pointerdown', () => { ac ??= new (window.AudioContext || window.webkitAudioContext)(); music.unlock(); }, true);
document.addEventListener('visibilitychange', () => { music.pause(document.hidden); if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// ---- machines
const sums = new WeakMap(), sum = (u) => { if (!sums.has(u)) sums.set(u, summarize(u.picks, u.name, u.lv, u.acc, u)); return sums.get(u); };
const lvTag = (u) => `LV ${u.lv} · ${RANKS[u.rank || 0].name}`;
const gradeEl = (u) => { const g = sum(u).grade; return `<u class="gr" style="--g:${GRADE_COL[g]}">${g}</u>`; };
const GARAGE = host ? host.units().sort((a, b) => sum(b).power - sum(a).power) : [];
const img = (u, o) => { try { return portrait(sum(u).by, o); } catch { return ''; } };

// ---- what the server told me: { season, me, log, news, titles, flair }
let S = null, foes = null, foesErr = '', tab = 'arena', side = 'lawan', board = 'trophy', sel = 0, team = [], lineup = null, duel = null, busy = false;
const me = () => ({ name: host.name(), avatar: host.avatar(), peak: Math.max(S?.flair?.peak || 0, host.power()), border: S?.flair?.border ?? null, title: S?.flair?.title ?? null, trophy: S?.me?.trophy || 0, mine: true });
const badge = (p, scale) => badgeEl(p, scale, p.name.length * 0.37);
const nameEls = (p, rk = false) => { const s = document.createElement('span'); s.className = 'who'; s.innerHTML = `<b>${esc(p.name)}</b>${titleHtml(p.title)}${rk ? rankChip(p.trophy) : ''}`; return s; };
const cut = (e) => e.name === 'TypeError' || e.name === 'TimeoutError'; // no answer at all (errors come from the game's own window, so no instanceof)
const errText = (e) => (cut(e) ? 'Internet putus. Coba lagi.' : e.message || 'Gagal. Coba lagi.');

// ---- trophies and tiers (same numbers as tn_tier and tn_stake in supabase/turnamen.sql)
const RANK = [[0, 'BESI', '#8a949c'], [400, 'PERUNGGU', '#d08a4a'], [900, 'PERAK', '#c8d8e4'], [1500, 'EMAS', '#ffc938'], [2300, 'TITAN', '#ff5a6a'], [3200, 'LEGENDA', '#d070ff']];
const STAKE = [[30, 10], [35, 12], [40, 15], [50, 20], [60, 25], [60, 30]], GUARD = { trophy: 10, coin: 100 }, WIN_COIN = 300;
const rankOf = (n) => RANK.reduce((a, r) => (n >= r[0] ? r : a)), stake = () => STAKE[RANK.indexOf(rankOf(me().trophy))];
const rankChip = (n) => { const r = rankOf(n); return `<span class="rkc" style="--c:${r[2]}"><i></i>${r[1]} · ${num(n)}</span>`; };
const rankBar = (n) => { const r = rankOf(n), nx = RANK[RANK.indexOf(r) + 1]; return `<div class="rk" style="--c:${r[2]};--p:${nx ? Math.round(((n - r[0]) / (nx[0] - r[0])) * 100) : 100}%"><i></i><span><b>TIER ${r[1]}</b><small>${num(n)} TROFI${nx ? ` · ${num(nx[0] - n)} lagi ke ${nx[1]}` : ''}</small><u></u></span></div>`; };
const tierList = () => { const n = me().trophy, gem = S.season.prizes.tier; return `<ol class="tl">${RANK.map((r, i) => { const on = r === rankOf(n); return `<li class="${on ? 'on' : ''}" style="--c:${r[2]}"><i></i><b>${r[1]}</b><span>+${STAKE[i][0]} / -${STAKE[i][1]}</span><small>${on ? 'LU DI SINI' : `${num(r[0])} trofi`}<br>${gem[i]} diamond</small></li>`; }).reverse().join('')}</ol>`; };
const prizeText = (t) => Object.entries(t).map(([k, n]) => `${n} ${k === 'EX' ? 'TIKET SUPER LUCKY' : `TIKET ${k}`}`).join(' + ');
const prizeList = () => { let from = 1; return `<div class="prz">${S.season.prizes.rank.map((r) => { const a = from; from = r.to + 1; return `<span>PERINGKAT ${a === r.to ? a : `${a} - ${r.to}`}<b>${prizeText(r.tickets)}</b></span>`; }).join('')}</div>`; };
const leftText = () => { const s = Math.max(0, S.season.left_s - (performance.now() - S.at) / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600); return s <= 0 ? 'UDAH SELESAI' : d ? `${d} HARI ${h} JAM` : h ? `${h} JAM ${Math.floor((s % 3600) / 60)} MENIT` : `${Math.max(1, Math.ceil(s / 60))} MENIT`; };
// The Edge Function has 500,000 calls a month. supabase/turnamen-hemat.sql answers what needs no rules of the game; null = not sure, or not installed: the old way.
const QUICK = 'bmt.tn.cepat', V = 2; // V: ENGINE in js/online.js
async function quick(name, args = {}) {
  let off = {}; try { off = JSON.parse(localStorage.getItem(QUICK)) || {}; } catch { /* nothing kept */ }
  const rest = (k, h) => { off[k] = Date.now() + h * 36e5; try { localStorage.setItem(QUICK, JSON.stringify(off)); } catch { /* asked again */ } };
  if (Date.now() < off.all || Date.now() < off[name]) return null;
  try { const r = await host.rpc(name, { p_v: V, ...args }); if (name === 'tn_near' ? !r : args.p_next && r && !r.next) rest('tn_near', 6); return r; } // too few players near me: bots come from the old way
  catch (e) { if (e.status === 404) rest('all', 24); if (e.code === 'P0001') throw e; return null; }
}
const spent = () => S?.me && !S.me.left; // no attacks left today
const live = () => S?.season?.live && S.season.left_s - (performance.now() - S.at) / 1000 > 0;

// ---- screens
function paintMe() { const p = me(); $('#me').replaceChildren(badge(p, 0.6), nameEls(p)); }
function go(t) { tab = t; document.querySelectorAll('#tabs button').forEach((b) => { b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', b.dataset.tab === t); }); view.className = `v-${t}`; view.innerHTML = ''; view.scrollTop = 0; ({ arena, border, title, rank })[t](); }
const wall = (html, btn = '', fn = null) => { view.className = 'v-need'; view.innerHTML = `<div class="need"><p>${html}</p>${btn ? `<button class="btn">${btn}</button>` : ''}</div>`; if (fn) $('.need .btn').onclick = () => { sfx.click(); fn(); }; };

async function refresh(first) { S = { ...await (first || host.rpc('tn_home')), at: performance.now() }; if (S.flair) host.keepFlair(S.flair); }
// Lists come without photos: the game fills them in from its own store (js/online.js). Slow or missing, then it stays a letter
const faces = async (rows) => { try { const q = rows.filter((r) => r.id && !r.avatar); if (q.length && host.faces) await Promise.race([host.faces(q), new Promise((r) => setTimeout(r, 1500))]); } catch { /* letters this time */ } return rows; };
let foeN = 0; // only the newest list counts: it is the one the server attacks from
async function loadFoes(got) { // got: a list that came along with a result
  const n = ++foeN; foes = null; foesErr = ''; paintList();
  if (spent()) return; // nobody to attack today: the list is not asked for
  let l = null, err = ''; try { l = await faces(got || await quick('tn_near') || (await host.edge({ act: 'foes' })).foes); } catch (e) { err = errText(e); }
  if (n !== foeN) return;
  foes = l; foesErr = err; paintList();
}
// the server's own titles only get onto the profile through this call
const syncTitles = () => host.flair((S.titles || []).some((k) => !S.flair?.titles?.includes(k)) ? {} : null).catch(() => S.flair);
// the team the server already has is not sent again: the arena opens a second sooner and one call is saved
const SENT = 'bmt.arTeam', teamKey = () => `${S.season.id}|${host.id()}|${JSON.stringify(team)}`;
const sameTeam = () => S.me && localStorage.getItem(SENT) === teamKey() && team.every((u, i) => S.me.team?.[i]?.id === u.id && S.me.team[i].lv === u.lv);
const pushTeam = async () => { const k = teamKey(); await host.edge({ act: 'team', units: team }); try { localStorage.setItem(SENT, k); } catch { /* only a shortcut */ } };
async function boot() {
  wall('MEMUAT ARENA...');
  try {
    const late = await sendPending(), first = host.first; host.first = null; // a result that could not be sent last time goes first
    await refresh(late ? null : first);
    if (!S.season) return wall('Turnamen belum mulai.');
    host.season(S.season);
    const picked = host.team().map((id) => GARAGE.find((u) => u.id === id)).filter(Boolean);
    team = [...picked, ...GARAGE.filter((u) => !picked.includes(u))].slice(0, 3);
    let no = ''; // a team the server refuses must not keep the player out: another one can be picked inside
    const show = () => { paintMe(); go(host.tab() || 'arena'); }, early = S.me || !live() || team.length < 3;
    if (early) show(); // everything on the screen is known: the rest goes on behind it
    if (live() && team.length === 3 && !sameTeam()) try { await pushTeam(); if (!S.me) await refresh(); } catch (e) { if (e.status !== 400) throw e; no = foesErr = errText(e); }
    if (!early) show();
    if (live() && S.me) loadFoes();
    const f0 = S.flair, [f, coin, prize] = await Promise.all([syncTitles(), S.me?.coin ? host.take(S.me.coin).catch(() => 0) : 0, S.season.final ? host.claim().catch(() => null) : null]);
    if (S.flair === f0) { S.flair = f; paintMe(); } // a border picked meanwhile is newer
    if (duel || busy) return;
    if (no) ask('TIM DITOLAK', `${esc(no)}<small>Ganti mesinnya dulu.</small>`, [['OKE', () => {}]]); else if (prize) prizePop(prize); else if (S.news) newsPop(coin); else if (late) ask('HASIL KEKIRIM', `Tarung lu yang tadi udah kecatat: <b class="${late.win ? 'up' : 'dn'}">${late.win ? 'MENANG' : 'KALAH'} ${signed(late.da)} TROFI</b>`, [['OKE', () => {}]]);
  } catch (e) { wall(esc(errText(e)), 'COBA LAGI', boot); }
}
function newsPop(coin) {
  const got = S.log.filter((h) => h.kind === 'jaga').slice(0, S.news), w = got.filter((h) => h.win).length, dt = got.reduce((n, h) => n + h.dt, 0);
  ask('PAS LU PERGI', `<span>Tim lu diserang <b>${S.news}x</b>, berhasil jaga <b class="up">${w}x</b></span><div class="hs">${got.slice(0, 4).map(histRow).join('')}</div><span class="tro ${dt >= 0 ? 'up' : 'dn'}">${signed(dt)} TROFI${coin ? ` · +${num(coin)} KOIN` : ''}</span>`, [['OKE', () => { side = 'riwayat'; seen(); go('arena'); }]]);
}
function prizePop(p) {
  sfx.win();
  ask('TURNAMEN SELESAI', `<span>Lu peringkat <b class="up">#${p.rank}</b>, tier <b>${RANK[p.tier][1]}</b></span><span class="tro up">+${p.diamond} DIAMOND</span>${Object.keys(p.tickets).length ? `<span class="up">+${prizeText(p.tickets)}<br><small>Pakai di RAKIT</small></span>` : ''}`, [['MANTAP', () => {}]], 'win');
}
const seen = () => { if (S.news) { S.news = 0; host.rpc('tn_seen').catch(() => {}); } };

const minis = (t) => `<span class="mi">${t.map((u) => `<span title="${esc(u.name)}"><img src="${img(u, { size: 64, flip: true })}" alt="${esc(u.name)}">${gradeEl(u)}<small>LV${u.lv}</small></span>`).join('')}</span>`;
const ago = (s) => (s < 60 ? 'barusan' : s < 3600 ? `${Math.floor(s / 60)} menit lalu` : s < 86400 ? `${Math.floor(s / 3600)} jam lalu` : `${Math.floor(s / 86400)} hari lalu`);
const histRow = (h) => `<div class="h-row ${h.win ? 'w' : 'l'}"><i>${h.kind === 'serang' ? 'NYERANG' : 'JAGA'}</i><span><b>${esc(h.name)}</b><small>${ago(h.ago)}</small></span><em>${h.win ? 'MENANG' : 'KALAH'}<small>${signed(h.dt)} TROFI${h.coin ? ` · +${h.coin} KOIN` : ''}</small></em></div>`;

function arena() {
  if (team.length < 3) return wall(`Turnamen itu 3 lawan 3, jadi lu butuh <b>3 mesin</b>. Sekarang baru punya ${GARAGE.length}.`, 'KE BENGKEL', () => host.close());
  view.className = 'v-arena';
  const s = sum(team[sel]), cs = combatStats(team[sel]), syn = synergyOf(team.map((u) => sum(u).role));
  if (!$('.lu')) {
    view.innerHTML = '<section class="ar-l"><div class="lu"></div><div class="lu-info"></div><div class="lu-strip"></div></section><section class="ar-r"></section>';
    lineup = createLineup($('.lu'), () => ({ team: team.map((u) => { const q = sum(u); return { by: q.by, grade: q.grade, kelas: q.kelas }; }), sel, col: rankOf(me().trophy)[2] }), (i) => { sfx.click(); sel = i; arena(); });
  }
  view.querySelectorAll('.lu-slot').forEach((b, i) => { b.setAttribute('aria-pressed', i === sel); b.innerHTML = `<span><small>${PLACE[i]}</small><b>${gradeEl(team[i])} ${esc(team[i].name)}</b></span>`; });
  $('.lu-info').innerHTML = `<div style="--c:${ROLES[s.role].col};--g:${GRADE_COL[s.grade]}"><b>${esc(s.name)}</b> <u>${s.grade}</u> <i>${s.role}</i> <small>${lvTag(team[sel])}</small></div><div class="lu-st"><span>HP <b>${num(cs.hpMax)}</b></span><span>SERANGAN <b>${num(Math.round(cs.atk))}</b></span><span style="color:${GRADE_COL[s.grade]}">TIER ${s.grade}: HP & DAMAGE +${Math.round(gradeBonus(s.grade) * 100)}%</span>${cs.skills.slice(0, 2).map((k) => `<span class="sk">${icon(k)}${k.name}</span>`).join('')}</div>${syn.map((q) => `<p>BONUS ${q.key}: ${synText(q)}</p>`).join('')}`;
  const strip = $('.lu-strip'), x0 = strip.scrollLeft;
  strip.innerHTML = GARAGE.map((u, n) => { const q = sum(u), at = team.indexOf(u); return `<button data-u="${n}" class="${at >= 0 ? 'in' : ''} ${at === sel ? 'on' : ''}" style="--c:${ROLES[q.role].col};--g:${GRADE_COL[q.grade]}" aria-label="${esc(u.name)}, ${q.role}, level ${u.lv}${at >= 0 ? `, di posisi ${PLACE[at]}` : ''}"><i>${q.grade}</i>${at >= 0 ? `<em>${PLACE[at]}</em>` : ''}<img src="${img(u, { size: 128 })}" alt=""><b>${esc(u.name)}</b><small>LV ${u.lv}</small></button>`; }).join('');
  strip.scrollLeft = x0;
  view.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => {
    const u = GARAGE[b.dataset.u], at = team.indexOf(u); sfx.click(); if (at === sel) return;
    if (at >= 0) { team[at] = team[sel]; lineup.swap(at); } team[sel] = u; lineup.swap(sel); arena(); saveTeam(); view.querySelector(`[data-u="${b.dataset.u}"]`).focus();
  }; });
  paintList();
}
// the right half: tier, time left, opponents or history
function paintList() {
  const box = $('.ar-r'); if (!box || tab !== 'arena') return;
  const n = me().trophy, on = live(), left = S.me?.left ?? 0;
  box.innerHTML = `<div class="to-lb"><button data-tier aria-label="Lihat semua tier">${rankBar(n)}<span class="tp">${RANK.map((r) => `<i class="${r === rankOf(n) ? 'on' : n >= r[0] ? 'ok' : ''}" style="--c:${r[2]}" title="${r[1]}"></i>`).join('')}<small>LIHAT TIER DAN HADIAH</small></span></button><button class="pl" data-board aria-label="Buka peringkat trofi"><b>${S.me && S.me.wins + S.me.losses ? `#${S.me.place}` : '-'}</b><small>PERINGKAT</small></button></div>
    <div class="end"><span>${on ? 'SISA ' : ''}<b>${leftText()}</b></span>${on ? `<span>JATAH <b>${left}/10</b></span>` : ''}</div>
    <div class="seg"><button data-side="lawan" aria-pressed="${side === 'lawan'}">SERANG</button><button data-side="riwayat" aria-pressed="${side === 'riwayat'}">RIWAYAT${S.news ? `<u>${S.news}</u>` : ''}</button></div>
    <div class="ar-list">${side === 'lawan'
    ? !on ? `<p class="load">${S.season.final ? 'Turnamen ini udah selesai. Hasil akhirnya ada di PERINGKAT.' : 'Turnamen udah ditutup. Hadiahnya dihitung sebentar lagi.'}</p>`
      : foes ? foes.map((r, i) => `<div class="foe-row"><span data-f="${i}"></span>${minis(r.team)}<button class="btn" data-go="${i}" ${left ? '' : 'disabled'}>SERANG<small>+${stake()[0]} TROFI</small></button></div>`).join('')
        : `<p class="load">${foesErr ? esc(foesErr) : spent() ? 'Jatah lu hari ini udah kepake semua. Lawan baru muncul lagi jam 00.00 WIB.' : 'NYARI LAWAN...'}</p>`
    : S.log.length ? S.log.map((h) => histRow(h).replace('</em></div>', `</em>${h.revenge && on ? `<button class="btn" data-pay="${h.id}" ${left ? '' : 'disabled'}>BALES</button>` : ''}</div>`)).join('') : '<p class="hint">Belum ada riwayat. Serang seseorang dulu.</p>'}</div>
    ${side === 'lawan' && on ? `<button class="btn ghost" data-new ${foes || foesErr || spent() ? '' : 'disabled'}>${spent() ? 'CEK JATAH BARU' : `CARI LAWAN ${rankOf(n)[1]} LAIN`}</button>` : ''}
    <p class="hint">${left || !on ? `Tim ini juga yang <b>jaga trofi lu</b> pas lu pergi. Berhasil jaga: <b>+${GUARD.trophy} trofi, +${GUARD.coin} koin</b>.` : 'Jatah nyerang hari ini habis. Balik lagi besok, tim lu tetep jaga trofi.'}</p>`;
  box.querySelectorAll('[data-f]').forEach((e) => { const p = foes[e.dataset.f]; e.append(badge(p, 0.6), nameEls(p, true)); });
  box.querySelectorAll('[data-side]').forEach((b) => { b.onclick = () => { sfx.click(); side = b.dataset.side; if (side === 'riwayat') seen(); paintList(); }; });
  box.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => { sfx.click(); attack({ i: Number(b.dataset.go) }); }; });
  box.querySelectorAll('[data-pay]').forEach((b) => { b.onclick = () => { sfx.click(); attack({ revenge: Number(b.dataset.pay) }); }; });
  $('[data-tier]').onclick = () => { sfx.click(); ask('TIER TURNAMEN', `${tierList()}${prizeList()}<small>Tiket SUPER LUCKY pasti dapet mesin EX ke atas. Hadiah dibagi pas turnamen selesai, sesuai tier dan peringkat akhir. Lawan lu selalu dari tier yang sama. Lawan BOT muncul kalau pemain di tier lu masih kurang, dan makin tinggi tiernya makin kuat BOT-nya. Tier mesin (F sampai GOD) nambah HP dan damage, GOD paling gede: +18%.</small>`, [['OKE', () => {}]], 'tier'); };
  $('[data-board]').onclick = () => { sfx.click(); board = 'trophy'; go('rank'); };
  $('[data-new]')?.addEventListener('click', async () => { sfx.click(); if (!S.me?.left) await refresh().catch(() => {}); loadFoes(); }); // a new day brings new attacks
}
let teamT = 0;
function saveTeam() {
  host.keepTeam(team.map((u) => u.id)); clearTimeout(teamT);
  if (live()) teamT = setTimeout(sendTeam, 1200); // attacking sends it as well
}
async function sendTeam() {
  teamT = 0;
  try { await pushTeam(); if (!S.me) await refresh(); if (!busy && !duel && (!foes || foes.some((f) => f.bot))) loadFoes(); } // bots are made for the team
  catch (e) { if (e.status === 400 && pop.hidden && !duel) ask('TIM DITOLAK', esc(errText(e)), [['OKE', () => {}]]); }
}
// the game calls this right before the arena closes
window.flushTeam = () => { if (teamT) { clearTimeout(teamT); teamT = 0; pushTeam().catch(() => {}); } };

// ---- a fight
const PEND = 'bmt.tn.pending';
// 400 is an answer about the fight itself. Everything else (no connection, login, server busy) may still work later.
async function send(body) {
  for (let i = 0; ; i++) {
    try { return await host.edge(body); } catch (e) { if ((e.status >= 400 && e.status < 500) || i >= 3) throw e; delete body.next; await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
  }
}
async function sendPending() {
  let p = null; try { p = JSON.parse(localStorage.getItem(PEND)); } catch { /* broken: forget it */ }
  if (!p) return null;
  if (p.who !== host.id()) { localStorage.removeItem(PEND); return null; }
  try { const r = await host.edge({ act: 'finish', id: p.id, mine: p.mine }); localStorage.removeItem(PEND); return r; } catch (e) { if (e.status === 400) localStorage.removeItem(PEND); return null; }
}
let tapKey = ''; // kept until a start is answered, so a lost answer never costs a second attack
async function attack(what) {
  if (busy) return; busy = true; clearTimeout(teamT); teamT = 0;
  ask('SEBENTAR', 'Nyiapin tarung...', []);
  tapKey ||= `${Date.now()}-${Math.random()}`;
  let m; try {
    if (await sendPending()) await refresh(); // a new fight would turn an unsent win into a loss
    if (localStorage.getItem(PEND)) throw new TypeError();
    const limit = foes?.[what.i]?.bot && 'pw' in foes[what.i]; // a bot that is only for teams up to some power
    m = (!limit && sameTeam() && await quick('tn_go', { p_have: S.me.team, p_key: tapKey.slice(0, 40), ...(what.revenge == null ? { p_i: what.i } : { p_revenge: what.revenge }) })) || await send({ act: 'start', ...what, key: tapKey, units: team }); tapKey = ''; await faces([m.foe]);
  } catch (e) { busy = false; return ask('GAGAL MULAI', esc(errText(e)), [['OKE', async () => { try { await refresh(); } catch { /* shown on the next try */ } paintList(); if (live() && !busy) loadFoes(); }]]); }
  busy = false; modal(false); foes = null;
  if (S.me) S.me.left = m.left;
  fight(m);
}
// both sides walk in: photo, border, tier and the three machines with their levels. A tap skips it.
function versus(box, m) {
  const el = document.createElement('div'), half = (p, t, i) => { const d = document.createElement('div'); d.className = `vs-s vs${i}`; d.append(badge(p, 1.25), nameEls(p, true)); d.insertAdjacentHTML('beforeend', `<div class="vs-m">${t.map((u) => `<span><img src="${img(u, { size: 128, flip: !!i })}" alt="">${gradeEl(u)}<b>${esc(u.name)}</b><small>${lvTag(u)}</small></span>`).join('')}</div>`); return d; };
  el.className = 'vs-in'; el.append(half(me(), m.a, 0), half(m.foe, m.b, 1)); el.insertAdjacentHTML('beforeend', '<b class="vs-x">VS</b>');
  return new Promise((done) => { const end = () => { el.remove(); done(); }; queueMicrotask(() => { box.append(el); sfx.ult(); }); el.onclick = end; setTimeout(end, 2600); });
}
function fight(m) {
  const D = newDuel(m.a, m.b, m.seed), box = $('#duel'), old = me().trophy;
  $('#lobby').hidden = true; box.hidden = false; host.fighting(true); if (host.musicOn()) music.play('war');
  const close = () => { duel?.destroy(); duel = null; box.hidden = true; $('#lobby').hidden = false; music.play(null); host.fighting(false); };
  let next = null; // the next opponents, when they came along with the result
  const back = () => { close(); go('arena'); paintMe(); if (live()) loadFoes(next); };
  const finish = async (mine, why) => {
    const r0 = rankOf(old);
    localStorage.setItem(PEND, JSON.stringify({ id: m.id, mine, who: host.id() }));
    ask('SEBENTAR', 'Hasilnya lagi dicek server...', []);
    let won = false; try { won = replay(m.a, m.b, m.seed, mine).winner === 0; } catch { /* given up */ } // the same look the server takes
    let r; try { r = (!won && await quick('tn_lose', { p_id: m.id, p_next: !spent() })) || await send({ act: 'finish', id: m.id, mine, next: !spent() }); } catch (e) {
      if (e.status === 400) localStorage.removeItem(PEND);
      return ask('HASIL BELUM KEKIRIM', `${esc(errText(e))}<small>Buka arena lagi dalam 30 menit biar hasilnya kekirim. Lewat dari itu dihitung kalah.</small>`, [['COBA LAGI', () => finish(mine, why)], ['LOBI', back]], 'lose');
    }
    localStorage.removeItem(PEND); next = r.next; tops = {};
    const had = new Set(S.titles || []);
    const now = await refresh().then(() => true, () => false); if (S.me) S.me.trophy = r.trophy;
    const coin = r.win ? await host.take(now ? S.me?.coin : undefined).catch(() => 0) : 0, r1 = rankOf(r.trophy), fresh = (S.titles || []).filter((k) => !had.has(k));
    if (fresh.length) S.flair = await syncTitles();
    r.win ? sfx.win() : sfx.lose();
    ask(r.win ? 'MENANG!' : 'KALAH', `${why === 'waktu' ? 'Waktu habis, dihitung dari sisa HP.<br>' : ''}<span class="tro ${r.win ? 'up' : 'dn'}">${signed(r.da)} TROFI${coin ? ` · +${num(coin)} KOIN` : ''}</span>${rankBar(r.trophy)}${r1 !== r0 && r.win ? `<p class="up"><b>NAIK TIER: ${r1[1]}!</b></p>` : ''}<small>Sisa jatah hari ini: ${S.me?.left ?? 0}x</small>`,
      [['LANJUT', () => { back(); if (fresh.length) unlocked(fresh[0]); }]], r.win ? 'win' : 'lose');
  };
  duel = createDuelView(box, D, {
    sfx, head: [me(), m.foe].map((p) => [badge(p, 0.75), nameEls(p, true)]), col: rankOf(old)[2], ready: versus(box, m),
    onQuit: () => { ask('NYERAH?', 'Kalau keluar sekarang, dihitung kalah.', [['LANJUT TARUNG', () => {}], ['KELUAR', () => { if (D.winner == null) { duel?.destroy(); duel = null; finish([], ''); } }]]); },
    onEnd: ({ why }) => finish(D.log.filter((c) => c[2] === 0).map(([k, t]) => [k, t]), why),
  });
}

// ---- border
function border() {
  const p = me(); let show = borderNow(p);
  view.innerHTML = `<section class="bd-l"><div class="bd-big"></div><div class="bd-info"></div></section>
    <section class="bd-r"><div class="sim"><span>POWER SKUAD TERTINGGI LU <b>${num(p.peak)}</b></span></div>
    <div class="bds">${BORDERS.slice(1).map((b, i) => `<button data-b="${i + 1}" style="--c:${b.col}"><span></span><b>${b.name}</b><small>${p.peak >= b.need ? 'KEBUKA' : num(b.need)}</small></button>`).join('')}</div></section>`;
  const big = borderEl(show, faceOf(p), innerHeight > 520 ? 2 : 1.15); $('.bd-big').append(big);
  const paint = () => {
    const B = BORDERS[show], open = p.peak >= B.need, used = show === borderNow(me());
    big.setTier(show);
    $('.bd-info').innerHTML = `<b style="color:${B.col}">${B.name}</b><span>${B.text}</span><small>${!show ? '' : open ? (used ? 'KEBUKA · lagi dipakai' : 'KEBUKA') : `KEKUNCI · butuh ${num(B.need)} power, kurang ${num(B.need - p.peak)}`}</small>`;
    view.querySelectorAll('[data-b]').forEach((b) => { const i = Number(b.dataset.b); b.classList.toggle('lock', p.peak < BORDERS[i].need); b.classList.toggle('on', i === show); b.setAttribute('aria-pressed', i === show); });
  };
  view.querySelectorAll('[data-b]').forEach((b) => { b.querySelector('span').append(borderEl(Number(b.dataset.b), faceOf(p), 0.75, b.dataset.b * 0.6)); b.onclick = () => { sfx.click(); show = Number(b.dataset.b); if (p.peak >= BORDERS[show].need) wear({ border: show }); paint(); }; });
  paint();
}
// put it on right away, take it back when the server says no
async function wear(set) {
  const was = S.flair; S.flair = { ...S.flair, ...set }; paintMe();
  try { S.flair = await host.flair(set); if (set.border && S.flair?.border !== set.border) ask('BORDER BELUM KEPASANG', `Power yang kecatat di server baru <b>${num(S.flair?.peak || 0)}</b>. Pasang tim terkuat lu di SKUAD, terus coba lagi.`, [['OKE', () => {}]]); } catch (e) { S.flair = was; ask('GAGAL DISIMPAN', esc(errText(e)), [['OKE', () => {}]]); }
  tops = {}; paintMe(); if (tab === 'title' || tab === 'border') { const y = view.scrollTop; go(tab); view.scrollTop = y; }
}

// ---- titles
function title() {
  const got = new Set(S.flair?.titles || []), on = S.flair?.title ?? null, groups = [...new Set(TITLES.map((t) => t.group))];
  view.innerHTML = `<p class="hint">Punya <b>${got.size}/${TITLES.length}</b> title. Tap yang kebuka buat dipakai, tap lagi buat dilepas.</p>${groups.map((g) => `<h2>${g}</h2><div class="tts">${TITLES.filter((t) => t.group === g).map((t) => { const ok = got.has(t.key), secret = !ok && t.how.startsWith('RAHASIA'); return `<button data-t="${t.key}" ${ok ? '' : 'disabled'} class="${ok ? '' : 'lock'} ${on === t.key ? 'on' : ''}" aria-pressed="${on === t.key}">${secret ? '<span class="tt"><b>? ? ?</b></span>' : titleHtml(t.key)}<small>${secret ? 'Title rahasia. Cari tahu sendiri.' : t.how.replace('RAHASIA: ', '')}</small></button>`; }).join('')}</div>`).join('')}`;
  view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { sfx.click(); wear({ title: on === b.dataset.t ? null : b.dataset.t }); }; });
}
function unlocked(k) {
  sfx.win(); pop.className = 'gain';
  pop.innerHTML = `<div class="box"><small>TITLE BARU</small><div class="gain-t">${titleHtml(k)}</div><p>${titleBy(k).how.replace('RAHASIA: ', '')}</p><div class="row"><button class="btn ghost" data-x>SIMPAN</button><button class="btn" data-y>PAKAI</button></div></div>`;
  const done = (use) => { sfx.click(); modal(false); if (use) wear({ title: k }); };
  modal(true); $('[data-x]', pop).onclick = () => done(false); $('[data-y]', pop).onclick = () => done(true); $('[data-y]', pop).focus();
}

// ---- boards: the top ten, and me
const BOARDS = { trophy: ['TOP TROFI', 'TROFI', 'Yang udah nyerang minimal sekali'], power: ['TOP POWER', 'POWER', 'Power skuad tertinggi yang pernah dicapai'], titles: ['TOP KOLEKTOR', 'TITLE', 'Title terbanyak. Ngejarnya nggak harus kuat'] };
let tops = {}; // kind -> { at, rows }, kept for two minutes; dropped when my own line may have changed
async function rank() {
  const kind = board, unit = BOARDS[kind][1];
  view.innerHTML = `<div class="lb-tabs">${Object.entries(BOARDS).map(([k, b]) => `<button data-lb="${k}" aria-pressed="${k === kind}">${b[0]}</button>`).join('')}<small>${BOARDS[kind][2]}.</small></div><div data-lbx><p class="load">MEMUAT...</p></div>`;
  view.querySelectorAll('[data-lb]').forEach((b) => { b.onclick = () => { sfx.click(); board = b.dataset.lb; rank(); }; });
  const box = $('[data-lbx]'), kept = tops; let rows;
  try { if (!(Date.now() - kept[kind]?.at < 12e4)) kept[kind] = { rows: await faces(await host.rpc('tn_board', { p_kind: kind })), at: Date.now() }; rows = kept[kind].rows; } catch (e) { if (box.isConnected) box.innerHTML = `<p class="load">${esc(errText(e))}</p>`; return; }
  if (!box.isConnected) return;
  if (!rows.length) { box.innerHTML = '<p class="load">Belum ada yang masuk. Jadi yang pertama!</p>'; return; }
  box.innerHTML = '<div class="lb"><div class="pod"></div><ol class="rows"></ol></div>';
  const mine = (p) => (p.id === host.id() ? 'mine' : '');
  for (const i of [1, 0, 2]) { const p = rows[i], d = document.createElement('div'); d.className = `p${i + 1} ${p ? mine(p) : ''}`; if (p) { d.append(badge(p, i ? 1 : 1.25), nameEls(p, kind === 'trophy')); d.insertAdjacentHTML('beforeend', `<em>${num(p.val)}</em><i>#${p.place}</i>`); } else d.innerHTML = `<i>#${i + 1} KOSONG</i>`; $('.pod').append(d); }
  rows.slice(3).forEach((p) => { const li = document.createElement('li'); li.className = mine(p); li.innerHTML = `<i>${p.place}</i>`; li.append(badge(p, 0.75), nameEls(p, kind === 'trophy')); li.insertAdjacentHTML('beforeend', `<em>${num(p.val)}<small>${unit}</small></em>`); $('.rows').append(li); });
}

// ---- popups: nothing behind an open one can be reached; Escape = its first (safe) button
function modal(on) { pop.hidden = !on; $('#lobby').inert = $('#duel').inert = on; }
function ask(head, html, btns, cls = '') {
  pop.className = cls; pop.innerHTML = `<div class="box"><h2>${head}</h2><div class="body">${html}</div><div class="row">${btns.map(([t], i) => `<button class="btn ${i === btns.length - 1 ? '' : 'ghost'}" data-i="${i}">${t}</button>`).join('')}</div></div>`;
  modal(true); pop.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { sfx.click(); modal(false); btns[b.dataset.i][1](); }; }); $('[data-i]', pop)?.focus();
}
// the phone's back button (asked by the game): popup first, then the fight, then out
window.arenaBack = () => {
  if (!pop.hidden) { pop.querySelector('.row button')?.click(); return true; }
  if (duel) { $('#duel [data-quit]')?.click(); return true; }
  return busy;
};
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !arenaBack()) host.close(); });

if (host) {
  $('#tabs').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b && S?.season) { sfx.click(); go(b.dataset.tab); } };
  $('#me').onclick = () => { if (S?.season) { sfx.click(); go('border'); } };
  $('#out').onclick = () => { sfx.click(); host.close(); };
  paintMe(); boot();
} else { $('#lobby').hidden = true; location.replace('./'); }
