// Install as an app: service worker + the PASANG buttons (title screen and the turn-your-phone screen).
const standalone = () => navigator.standalone === true || ['fullscreen', 'standalone'].some((m) => matchMedia(`(display-mode: ${m})`).matches) && !document.fullscreenElement;
const UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(UA);
const IN_APP = /FBAN|FBAV|Instagram|TikTok|musical_ly|Bytedance|Line\/|; wv\)/i.test(UA); // a browser inside another app cannot install
const HOW = IN_APP ? `Buka dulu di <b>${IOS ? 'Safari' : 'Chrome'}</b> (menu titik tiga di pojok), baru bisa dipasang.`
  : IOS ? 'Tap tombol <b>Bagikan</b> (kotak panah ke atas), terus <b>Tambah ke Layar Utama</b>. Pasang dulu baru main: progres di aplikasi kepisah dari Safari.'
    : 'Tap <b>menu titik tiga</b> di browser, terus <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.';

const boxes = document.querySelectorAll('[data-app]');
let done = false;
function show() {
  const on = !done && !standalone() && (!!window.bmtInstall || IOS || ANDROID);
  boxes.forEach((b) => { b.hidden = !on; });
}
boxes.forEach((b) => {
  b.querySelector('button').onclick = async () => {
    const ask = window.bmtInstall, how = b.querySelector('p');
    if (!ask) { how.innerHTML = HOW; how.hidden = !how.hidden; return; }
    window.bmtInstall = null; // the browser allows one question per event
    ask.prompt();
    await ask.userChoice;
    show();
  };
});
addEventListener('bmt-install', show);
addEventListener('appinstalled', () => { done = true; show(); });
show();

navigator.serviceWorker?.register('sw.js').then(() => navigator.serviceWorker.ready).then((reg) => {
  const send = () => setTimeout(() => reg.active?.postMessage([...new Set(performance.getEntriesByType('resource').map((r) => r.name))]), 3000);
  if (document.readyState === 'complete') send(); else addEventListener('load', send, { once: true });
}).catch(() => { /* private window or old browser: the game works without it */ });
