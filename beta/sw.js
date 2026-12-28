// Installed app: always take the newest file from the server, and use the saved copy when there is no connection.
// Files are kept under their full address (with ?v=). The page itself is saved last, once everything it uses is here,
// so an update that breaks off halfway leaves the previous version working offline.
const CACHE = 'bmt-1', FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'], PAGE = self.registration.scope;
const wanted = (url) => { const u = new URL(url); return (u.origin === location.origin && !u.pathname.endsWith('.mp4')) || FONTS.includes(u.host); };
const store = async (url, res) => { if (res.status === 200 || res.type === 'opaque') await (await caches.open(CACHE)).put(url, res); };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request: q } = e, page = q.mode === 'navigate' && q.destination === 'document';
  if (q.method !== 'GET' || !wanted(q.url)) return;
  // the page is always asked for anew: the browser may otherwise show the previous version for 10 minutes
  e.respondWith((page ? fetch(q.url, { cache: 'no-cache', redirect: 'manual' }) : fetch(q)).then((res) => {
    if (!page) e.waitUntil(store(q.url, res.clone()).catch(() => {})); // a full disk must not break the game
    return res;
  }, async (err) => { const hit = await caches.match(page ? PAGE : q.url, { ignoreVary: true }); if (hit) return hit; throw err; }));
});
// a page that finished loading sends the list of files it used
self.addEventListener('message', (e) => { if (Array.isArray(e.data)) e.waitUntil(keep(e.data.filter(wanted)).catch(() => {})); });
async function keep(urls) {
  const own = urls.filter((u) => new URL(u).origin === location.origin);
  await Promise.all(urls.map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return store(u, r); }).catch((err) => { if (own.includes(u)) throw err; })));
  const res = await fetch(PAGE), html = await res.clone().text(), app = own.find((u) => u.includes('/js/app.js'));
  if (!res.ok || !app || !html.includes(app.split('/').pop())) return; // a newer version came out meanwhile: next time
  await store(PAGE, res);
  const c = await caches.open(CACHE), now = new Map(own.map((u) => [new URL(u).pathname, u]));
  for (const k of await c.keys()) { const u = now.get(new URL(k.url).pathname); if (u && u !== k.url) await c.delete(k); } // the same file from an older version
}
