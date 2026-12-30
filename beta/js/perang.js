// PERANG BESAR (Sunday 20:00): plays back the war that supabase/serbu.sql (clan_war_run) worked out. Nothing is decided here.
// The three queues of both clans fight one against one; a duel is one number: +n the left machine wins with n HP left, -n the right one.
// Shown one duel at a time on the big stage of panggung.js, with the aura of the owner's garage: this is where people show off their machine.
import { CLANS, art } from './clan.js?v=1';
import { createPanggung, actor, kindOf, colOf } from './panggung.js?v=4';

export const LANES = ['BERAT', 'SEDANG', 'RINGAN'], ROUND = ['SEMIFINAL 1', 'SEMIFINAL 2', 'REBUTAN JUARA 3', 'FINAL'];
const ORDER = [2, 1, 0], HOLES = [[-52, -60], [44, -78], [0, -120]]; // the strongest lane closes the match
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// how a match went: lanes won, and knock-outs per machine
export function tally(v, m) {
  const ko = new Map(), won = [0, 0];
  m.l.forEach((L, k) => {
    const A = v.q[m.a][k], B = v.q[m.b][k]; let i = 0, j = 0;
    for (const d of L) { const w = d > 0 ? A[i] : B[j]; ko.set(w, (ko.get(w) || 0) + 1); if (d > 0) j++; else i++; }
    won[i < A.length ? 0 : 1]++;
  });
  return { ko, won };
}
// all duels of a lane: who (a, b), HP before and after, wins in a row of the winner
function script(v, m, k) {
  const A = v.q[m.a][k], B = v.q[m.b][k], out = []; let i = 0, j = 0, ha = v.buff[m.a], hb = v.buff[m.b], row = 0, last = null;
  for (const d of m.l[k]) {
    const w = d > 0 ? A[i] : B[j]; row = w === last ? row + 1 : 1; last = w;
    out.push({ k, d, a: A[i], b: B[j], ia: i, ib: j, a0: ha, b0: hb, a1: d > 0 ? d : 0, b1: d > 0 ? 0 : -d, row });
    if (d > 0) { j++; ha = d; hb = v.buff[m.b]; } else { i++; hb = -d; ha = v.buff[m.a]; }
  }
  return { k, A, B, out, left: i < A.length ? A.slice(i) : B.slice(j) }; // left: machines of the winner that still stand, the last fighter first
}

// o: { sum(n) -> summary of machine n, with .unit, me: own name, sfx, onEnd(), onQuit() }
export function playWar(host, v, no, o) {
  const m = v.m[no], ids = [m.a, m.b], C = ids.map((k) => CLANS[k]), S = ORDER.map((k) => script(v, m, k)), own = v.f.findIndex((f) => f.k && f.n === o.me), isOwn = (q) => own >= 0 && (q.a === own || q.b === own);
  // the whole match as a list of scenes [kind, seconds, ...]
  const n = S.reduce((a, s) => a + s.out.length, 0), u = clamp(16 + 0.8 * n, 22, 50) / (n + 3.6), first = S.flatMap((s) => s.out).find(isOwn), scenes = [{ t: 'vs', d: 2.2 }];
  S.forEach((s, z) => { scenes.push({ t: 'lane', d: 1.4, s }); s.out.forEach((q, i) => { const d = clamp(i && i < s.out.length - 1 ? u : u * 1.6, 1, 3.2); scenes.push({ t: 'duel', d: q === first ? 4.5 : isOwn(q) ? Math.max(2.2, d) : d, s, q }); }); scenes.push({ t: 'hole', d: 3, s, z, w: s.out.at(-1).d > 0 ? 0 : 1 }); });
  scenes.push({ t: 'end', d: 3 });
  const mine = scenes.findIndex((x) => x.q && x.q === first);

  const side = (i) => `<b class="${i ? 'r' : ''}" style="--c:${C[i].col}"><img src="${art(`${ids[i]}-s`)}" alt=""><span>${C[i].name}</span><i data-won>0</i></b>`;
  host.innerHTML = `<div class="pb-play adu"><canvas></canvas><header>${side(0)}<small></small>${side(1)}</header><div class="adu-pl l" hidden></div><div class="adu-pl r" hidden></div>
    <b class="adu-word" role="status"></b><div class="pb-vs" hidden><img src="${art(m.a)}" alt=""><span><small>${ROUND[no]}</small><b><u style="color:${C[0].col}">${C[0].name}</u> VS <u style="color:${C[1].col}">${C[1].name}</u></b></span><img src="${art(m.b)}" alt=""></div>
    <footer>${mine > 0 ? '<button class="u-act" data-own>ROBOT GUA</button>' : ''}<button class="u-act ghost" data-spd>1X</button><button class="u-act" data-skip>LEWATI</button></footer><div class="pb-win" hidden></div><button class="adu-x" aria-label="Tutup tayangan">X</button></div>`;
  const root = host.querySelector('.pb-play'), $ = (q) => root.querySelector(q), cv = $('canvas'), P = createPanggung(cv, { cols: C.map((c) => c.col), seed: no + 3 }), sfx = o.sfx;
  P.sfx = { shot: (a, big) => sfx.shot({ side: 'ally', arm: a.kind.armKind, melee: a.kind.melee, dmgType: a.kind.dmg, big }), boom: (big) => sfx.boom(big) };
  const base = ids.map((k, i) => P.base(k, i ? 0.86 : 0.14, { sc: 0.62, flip: !i, ratio: Math.max(0.05, (v.buff[k] - 100) / 20) }));
  let cur = 0, t0 = 0, raf = 0, last = performance.now(), over = false, stand = [null, null], shown = '';

  const word = (t, col = '#ffd34a', small = '') => { const w = $('.adu-word'); w.style.color = col; w.innerHTML = t ? `${t}${small ? `<small>${small}</small>` : ''}` : ''; w.classList.remove('go'); void w.offsetWidth; if (t) w.classList.add('go'); };
  const make = (i, id, f = {}) => { const s = o.sum(id); return Object.assign(actor(s, i, kindOf(s.unit), { fx: i ? 0.72 : 0.28, ...f }), { id }); };
  const plate = (i, q, L) => { const e = $(i ? '.adu-pl.r' : '.adu-pl.l'), id = i ? q.b : q.a, f = v.f[id], s = o.sum(id), k = i ? q.ib : q.ia; e.hidden = false; e.classList.toggle('own', id === own); e.innerHTML = `<b>${esc(f.n)}</b><em>${esc(f.m)} <i style="color:${colOf(s)}">${s.grade}</i></em><span class="adu-hp"><u></u><s></s><small></small></span><span class="pb-pip" style="--c:${C[i].col}">${L.map((_, n) => `<i class="${n < k ? '' : 'on'}"></i>`).join('')}</span>`; };
  const bars = (q, f) => { // HP of both, f = how far the duel is
    const a = Math.round(q.a0 + (q.a1 - q.a0) * f), b = Math.round(q.b0 + (q.b1 - q.b0) * f), key = `${a}|${b}`; if (key === shown) return; shown = key;
    for (const [e, hp] of [[$('.adu-pl.l'), a], [$('.adu-pl.r'), b]]) { e.querySelector('u').style.width = `${Math.min(100, hp)}%`; e.querySelector('s').style.width = `${clamp((hp - 100) * 5, 0, 100)}%`; e.querySelector('small').textContent = `${hp}%`; }
  };
  const score = (to) => { const w = [0, 0]; scenes.slice(0, to).forEach((x) => { if (x.t === 'hole') w[x.w]++; }); root.querySelectorAll('[data-won]').forEach((e, i) => { e.textContent = w[i]; }); return w; };
  const hole = (x) => { const s = x.s.out.at(-1); P.stamp(base[1 - x.w], o.sum(x.w ? s.b : s.a), ...HOLES[x.z], 0.42); };

  const play = {
    vs() { P.dark = P.darkTo = 0.7; $('.pb-vs').hidden = false; sfx.intro(); },
    lane(x) { stand = [null, null]; P.L = P.R = null; P.actors = P.actors.filter((a) => a.dead != null); P.darkTo = 0.35; word(`BARISAN ${LANES[x.s.k]}`, '#ffffff', `${x.s.A.length} LAWAN ${x.s.B.length}`); sfx.lit(3); },
    duel({ q, d, s }) {
      const me = isOwn(q), at = (f, fn) => P.at(f * d * 1000, fn), to = d - 0.55 < 0.72 * d ? (d - 0.55) / d : 0.72, w = q.d > 0 ? 0 : 1, close = Math.abs(q.d) <= 15, easy = Math.abs(q.d) >= 90;
      word(''); if (q === first) { word('INI ROBOT LU!', '#7dffb0'); at(0.4, () => word('')); }
      [q.a, q.b].forEach((id, i) => {
        if (stand[i]?.id === id) return; const a = stand[i] = make(i, id);
        if (d >= 1.3) { a.ox = (i ? 1 : -1) * P.VW * 0.45; a.dash = { t: P.T, d: Math.min(0.5, 0.22 * d), from: a.ox, to: 0 }; at(0.13, () => { P.light(a); sfx.lit(i * 2); }); } else { a.flash = 1; a.q = 0.3; P.light(a); }
      });
      const [L, R] = stand, W = stand[w], X = stand[1 - w]; P.L = L; P.R = R; P.actors = [...P.actors.filter((a) => a.dead != null && a.alpha > 0), L, R]; P.seam = 0.5; P.lean = 0;
      P.darkTo = me ? 0.55 : 0.35; P.zoomTo = me ? 1.08 : 1; if (me) P.zx = (q.a === own ? 0.28 : 0.72) * P.VW;
      plate(0, q, s.A); plate(1, q, s.B); shown = ''; bars(q, 0);
      P.warm = [L.s, R.s, ...[s.A[q.ia + 1], s.B[q.ib + 1]].filter((id) => id != null).map((id) => o.sum(id))];
      at(0.22, () => { P.line = true; L.qTo = R.qTo = 0.85; if (d < 1.8) return; const out = w ? -1 : 1;
        if (close) { [0.24, 0.36, 0.48, 0.6].forEach((f, i) => at(f - 0.22, () => { P.lean = (i % 2 ? 0.34 : -0.34) * out; })); word('TIPIS!', '#ffd34a'); } else if (easy) at(0.18, () => { P.lean = 0.36 * out; X.qTo = 0.2; word('SEKALI HEMBUS!', C[w].col); }); else at(0.2, () => { P.lean = 0.12 * out; }); });
      at(to, () => { const big = d >= 1.8; W.qTo = 1.1; P.strike(W, X, big, () => { bars(q, 1); P.burst(X); P.line = false; P.lean = 0; W.qTo = 0.6 * Math.min(1.24, 1.08 ** q.row); if (q.row >= 3) word(`${esc(v.f[W.id].n)} NGAMUK!`, '#ffd34a', `${q.row} TUMBANG`); else word(''); }); });
    },
    hole(x) {
      const { s, w, z } = x, last = s.out.at(-1), id = w ? last.b : last.a, a = stand[w]?.id === id ? stand[w] : make(w, id); P.line = false; P.zoomTo = 1; P.darkTo = 0.08; word('');
      const back = s.left.filter((q) => q !== id).slice(0, 3).map((q, i) => make(w, q, { fx: (w ? 1 : 0) + (w ? -1 : 1) * [0.13, 0.05, 0.2][i], dy: -14 - i * 5, sc: 0.95, plain: true })); // they never had to fight
      stand = [null, null]; stand[w] = a; P.L = P.R = null; P.actors = [...P.actors.filter((q) => q.dead != null && q.alpha > 0), ...back, a]; back.forEach((q, i) => P.at(200 + i * 160, () => P.light(q, 0.7))); P.light(a, 1);
      P.at(900, () => { const to = P.onBase(base[1 - w], ...HOLES[z]); P.strike(a, to, true, () => { hole(x); P.F.boom(to[0], to[1], 34); P.jolt(10); sfx.boom(true); score(cur + 1); word(`BARISAN ${LANES[s.k]}`, C[w].col, `${C[w].name} MENANG`); }); });
    },
    end() {
      const w = m.w === m.a ? 0 : 1, b = base[1 - w]; word(''); P.darkTo = 0; P.jolt(6);
      [[-50, -40], [40, -70], [-10, -120], [10, -30]].forEach(([x, y], i) => P.at(250 + i * 280, () => { const [X, Y] = P.onBase(b, x, y); P.F.boom(X, Y, 30); sfx.boom(true); P.jolt(9); if (i === 2) { b.ratio = 0; b.n = 0; b.at = -1; } }));
      P.at(1300, () => { const q = score(cur); word(`${C[w].name} MENANG!`, C[w].col, `${q[w]} LAWAN ${q[1 - w]} BARISAN`); });
    },
  };
  function go(i, jump) {
    if (over) return; if (i >= scenes.length) return finish(); const x = scenes[i];
    if (jump) { P.clear(); P.actors = []; stand = [null, null]; P.line = false; P.zoomTo = 1; base.forEach((b, k) => { b.n = 0; b.m = null; b.at = -1; b.ratio = Math.max(0.05, (v.buff[ids[k]] - 100) / 20); }); scenes.slice(0, i).forEach((q) => { if (q.t === 'hole') hole(q); }); }
    cur = i; t0 = P.T; score(i); $('header > small').textContent = x.s ? `${ROUND[no]} · ${LANES[x.s.k]}` : ROUND[no]; if (x.t !== 'vs') $('.pb-vs').hidden = true; if (x.t !== 'duel') { $('.adu-pl.l').hidden = $('.adu-pl.r').hidden = true; }
    play[x.t](x); P.at(x.d * 1000, () => go(i + 1));
  }

  // ---- after the match
  const panel = (html, cls = '') => { const b = $('.pb-win'); b.className = `pb-win ${cls}`; b.innerHTML = html; b.hidden = false; return new Promise((r) => { b.querySelector('[data-next]').onclick = () => { sfx.click(); r(); }; }); };
  function still(clan, list) { // a quiet picture: machines in front of a base
    P.clear(); P.line = false; P.L = P.R = null; P.zoomTo = P.zoom = 1; P.bases.length = 0; P.darkTo = 0.3; P.base(clan, 0.5, { sc: 0.95 }); P.warm = list.map((a) => a.s); P.actors = list; list.forEach((a) => { a.rest = true; }); list.forEach((a, i) => P.at(150 + (list.length - i) * 260, () => { P.light(a, a.sc > 1.5 ? 0.85 : 0.9); sfx.lit(i * 2); }));
  }
  async function finish() {
    if (over) return; over = true; P.clear(); word(''); for (const q of ['header', 'footer', '.pb-vs', '.adu-pl.l', '.adu-pl.r', '.adu-x']) $(q).hidden = true; P.speed = 1;
    if (no !== 3) { await panel(`<img src="${art(m.w)}" alt=""><small>${no === 2 ? 'JUARA 3' : 'LOLOS KE FINAL'}</small><b style="color:${CLANS[m.w].col}">${CLANS[m.w].name}</b><button class="btn" data-next>LANJUT</button>`, 'veil'); stop(); return o.onEnd(); }
    // the champion's three best machines
    const k = v.place[0], ko = new Map(); v.m.forEach((q) => tally(v, q).ko.forEach((c, i) => ko.set(i, (ko.get(i) || 0) + c)));
    const top = v.f.map((f, i) => ({ f, i, ko: ko.get(i) || 0 })).filter((x) => x.f.c === k).sort((a, b) => !!b.f.k - !!a.f.k || b.ko - a.ko).slice(0, 3), who = (x, c) => `<span class="${c}"><b>${esc(x.f.n)}</b><small>${esc(x.f.m)} · ${x.ko} TUMBANG${v.mvp?.i === x.i ? ' · <u>MVP</u>' : ''}</small></span>`;
    still(k, [make(0, top[1].i, { fx: 0.2, sc: 1.25, dy: -8 }), make(1, top[2].i, { fx: 0.8, sc: 1.25, dy: -8 }), make(0, top[0].i, { fx: 0.5 })]); sfx.done();
    await panel(`<div class="pb-top"><small>JUARA MINGGU INI</small><b style="color:${CLANS[k].col}">${CLANS[k].name}</b></div>${who(top[1], 'l')}${who(top[0], 'm')}${who(top[2], 'r')}<button class="btn" data-next>LANJUT</button>`, 'champ');
    if (own >= 0) {
      let lost = null, fought = false; v.m.forEach((q) => ORDER.forEach((l) => script(v, q, l).out.forEach((d) => { if (!isOwn(d)) return; fought = true; const foe = d.a === own ? d.b : d.a; if ((d.d > 0) !== (d.a === own)) lost = v.f[foe]; }))); const c = ko.get(own) || 0;
      still(v.f[own].c, [make(0, own, { fx: 0.5 })]); await panel(`<div class="pb-top"><small>${esc(v.f[own].m)}</small><b>${c ? `NUMBANGIN ${c} ROBOT` : 'BELUM NUMBANGIN SIAPA-SIAPA'}</b><small>${lost ? `TUMBANG SAMA ${esc(lost.m)}${lost.k ? ` PUNYA ${esc(lost.n)}` : ''}` : fought ? 'NGGAK TERKALAHKAN' : 'MUSUHNYA KEBURU HABIS'}</small></div><button class="btn" data-next>LANJUT</button>`, 'champ');
    }
    stop(); o.onEnd();
  }

  const frame = (now) => {
    if (!cv.isConnected) return; raf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    if (now - last < 30) return; const real = (now - last) / 1000; last = now; // 30 pictures a second are plenty
    const x = scenes[cur]; if (!over && x.t === 'duel' && P.line) bars(x.q, 0.8 * clamp((P.T - t0 - 0.22 * x.d) / (0.5 * x.d), 0, 1));
    P.frame(real);
  };
  const stop = () => { over = true; cancelAnimationFrame(raf); };
  $('[data-spd]').onclick = (e) => { P.speed = P.speed === 1 ? 2 : P.speed === 2 ? 4 : 1; e.currentTarget.textContent = `${P.speed}X`; };
  $('[data-skip]').onclick = () => finish();
  $('[data-own]')?.addEventListener('click', () => go(mine, true));
  $('.adu-x').onclick = () => { stop(); o.onQuit(); };
  P.size(); go(0); raf = requestAnimationFrame(frame);
  return stop;
}
