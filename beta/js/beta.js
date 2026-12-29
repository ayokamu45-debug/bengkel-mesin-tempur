// BETA: only the test version loads this file (tools/bikin_beta.py puts it in). A personal code at the door, a copy of the save from
// before the first start, and LAPOR BUG: a text about the phone, the speed and the last errors for the tester to send on. Nothing is sent by itself.
const KODE = ['1e42a05d20534e94278d1a83', '8a489b9bbb91059ab29db2ca', '222138a58dfa5b694e8f0b2d', '1492b29f50a239ecca17e30a', 'e5b80e6fc9c6ade3214b5ecb', '7012b93c97b90ab77af01e88', 'ea2ddb4330746950047670e5'], SAVE = 'bmt.game.v8', OLD = 'bmt.game.cadangan', IN = 'bmt.beta';
const errs = [], fps = [], el = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; };
const note = (e) => { const t = String(e?.stack || e?.message || e).replace(/https?:\/\/[^/\s]+/g, '').slice(0, 260); if (errs.at(-1)?.t === t) errs.at(-1).n++; else { errs.push({ t, n: 1, at: new Date().toTimeString().slice(0, 5) }); if (errs.length > 5) errs.shift(); } };
addEventListener('error', (e) => { if (e.error || e.message) note(e.error || e.message); }); addEventListener('unhandledrejection', (e) => note(e.reason));
// speed per screen: pictures a second over five seconds, the newest eight
{ let n = 0, t0 = performance.now(), was = ''; const tick = (t) => { const s = document.body.dataset.screen || '?'; n++; if (s !== was || t - t0 > 9000) { was = s; n = 0; t0 = t; } else if (t - t0 > 5000) { fps.push(`${s} ${Math.round(n * 1000 / (t - t0))}`); if (fps.length > 8) fps.shift(); n = 0; t0 = t; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }

document.head.append(el(`<style>
  .bt { position: fixed; inset: 0; z-index: 10000; display: grid; place-content: safe center; justify-items: center; gap: 12px; padding: 20px; overflow: auto; background: #070a10; color: #e6edf2; font: 18px Tiny5, ui-monospace, Consolas, monospace; text-align: center; } .bt h1 { margin: 0; font: inherit; font-size: 28px; color: #ffd36b; } .bt p { margin: 0; max-width: 460px; line-height: 1.35; color: #b9c6d2; }
  .bt input, .bt textarea { width: min(440px, 84vw); box-sizing: border-box; padding: 12px; font: inherit; color: #fff; background: #0f1722; border: 2px solid #3a4a5a; border-radius: 0; } .bt input { text-align: center; text-transform: uppercase; letter-spacing: .12em; } .bt textarea { height: 110px; resize: none; user-select: text; -webkit-user-select: text; }
  .bt div { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; } .bt button { min-height: 46px; padding: 0 22px; font: inherit; color: #2a1600; background: #ffc62e; border: 0; } .bt button.g { color: #e6edf2; background: #24333f; } .bt b { color: #ff8a8a; font-weight: 400; min-height: 1.3em; }
</style>`));
const hash = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`bmt|${s}`)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);

if (!KODE.includes(localStorage.getItem(IN))) {
  const g = el(`<form class="bt"><h1>VERSI BETA</h1><p>Masukin kode yang dikasih atmin. Progres lu yang sekarang ikut kebawa, dan salinannya disimpen dulu.</p><input maxlength="12" autocomplete="off" autocapitalize="characters" aria-label="Kode beta"><b></b><button>MASUK</button></form>`);
  document.documentElement.append(g);
  g.onsubmit = async (e) => {
    e.preventDefault(); const h = await hash(g.querySelector('input').value.toUpperCase().replace(/[^A-Z0-9]/g, '')); if (!KODE.includes(h)) { g.querySelector('b').textContent = 'KODENYA SALAH, CEK LAGI'; return; }
    try { const s = localStorage.getItem(SAVE); if (s && !localStorage.getItem(OLD)) localStorage.setItem(OLD, s); } catch { /* storage full: the account keeps its own copy */ }
    localStorage.setItem(IN, h); g.remove();
  };
}

async function report() {
  if (document.querySelector('.bt')) return; const nav = navigator, S = (() => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } })();
  let hp = ''; try { const d = await nav.userAgentData.getHighEntropyValues(['model', 'platformVersion']); hp = `${d.model || '?'} · ${nav.userAgentData.platform} ${d.platformVersion}`; } catch { hp = (nav.userAgent.match(/\(([^)]+)\)/) || [])[1] || '?'; }
  const info = `\n\n--- INFO HP (jangan dihapus) ---\n${document.title.split('· ').pop()} beta · ${new Date().toLocaleString('id-ID')}\nHP: ${hp}\nLayar: ${innerWidth}x${innerHeight} x${devicePixelRatio} · RAM ${nav.deviceMemory || '?'} GB · ${nav.hardwareConcurrency || '?'} inti\nMode kentang: ${document.documentElement.classList.contains('kentang') ? 'nyala' : 'mati'}\nLagi di: ${document.body.dataset.screen || '?'} · ${S.units?.length || 0} mesin\nGambar per detik: ${fps.join(', ') || '-'}\nError: ${errs.length ? errs.map((x) => `\n[${x.at}${x.n > 1 ? ` x${x.n}` : ''}] ${x.t}`).join('') : 'nggak ada'}`;
  const r = el(`<section class="bt"><h1>LAPOR BUG</h1><p>Ceritain apa yang aneh dan lagi ngapain waktu itu. Info HP sama error-nya ditambahin otomatis, tanpa email atau password.</p><textarea placeholder="Contoh: abis menang misi 2-3, layarnya diem"></textarea><b></b><div>${nav.share ? '<button data-k="kirim">KIRIM KE GRUP</button>' : ''}<button data-k="salin" ${nav.share ? 'class="g"' : ''}>SALIN LAPORAN</button><button data-k="x" class="g">TUTUP</button></div></section>`);
  document.documentElement.append(r); const box = r.querySelector('textarea'), say = (t) => { r.querySelector('b').textContent = t; };
  r.onclick = async (e) => {
    const k = e.target.dataset.k; if (!k) return; if (k === 'x') { r.remove(); return; }
    if (!box.value.trim()) { say('ISI CERITANYA DULU'); return; } const text = `LAPOR BUG\n${box.value.trim()}${info}`;
    if (k === 'kirim') { try { await nav.share({ text }); r.remove(); } catch (er) { if (er.name !== 'AbortError') say('NGGAK BISA KIRIM, PAKAI SALIN'); } return; }
    try { await nav.clipboard.writeText(text); say('KESALIN. TEMPEL DI GRUP WA'); } catch { box.value = text; box.select(); say('TAHAN TULISANNYA, TERUS SALIN'); }
  };
}
const row = el('<button class="row-btn">LAPOR BUG (BETA)</button>'); row.onclick = report; document.querySelector('.menu-panel').prepend(row);
