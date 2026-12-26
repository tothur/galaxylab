// The offline copy. The page comes from the network first, so a new version shows at once; it names every other file with its
// fingerprint (?v=..., written by pipeline/release.py), so a copy once kept stays right and is never fetched again.
const NAME = 'galaxylab', HOME = new URL('./', self.location).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const mine = u => u.href.startsWith(HOME) && !u.pathname.endsWith('/sw.js'), marked = u => mine(u) && u.searchParams.has('v'), extra = u => mine(u) && /\/icons\/|\.webmanifest$/.test(u.pathname);
async function keep(url, res) {
  try {
    const c = await caches.open(NAME); await c.put(url, res);
    if (new URL(url).search) for (const k of await c.keys(url, { ignoreSearch: true })) if (k.url !== url) await c.delete(k);      // the version before
  } catch { /* no room: it works without a copy */ }
}
async function kept(e) {
  const c = await caches.open(NAME), url = e.request.url, hit = await c.match(url); if (hit) return hit;
  try { const res = await fetch(e.request); if (res.ok) e.waitUntil(keep(url, res.clone())); return res; }
  catch (err) { const old = await c.match(url, { ignoreSearch: true }); if (old) return old; throw err; }                      // cut off half-way through an update
}
async function fresh(e, url) {
  const c = await caches.open(NAME), net = fetch(e.request).then(res => { if (res.ok) e.waitUntil(keep(url, res.clone())); return res; }), hit = await c.match(url); if (!hit) return net;
  return Promise.race([net.then(r => r.ok ? r : hit, () => hit), new Promise(r => setTimeout(r, 4000, hit))]);                 // offline, or as good as
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url);
  if (e.request.mode === 'navigate') { if (u.href.split(/[?#]/)[0].replace(/index\.html$/, '') === HOME) e.respondWith(fresh(e, HOME)); return; }
  if (marked(u)) e.respondWith(kept(e)); else if (extra(u)) e.respondWith(fresh(e, u.href));
});
self.addEventListener('message', e => {                                    // what the first visit loaded before this worker was there
  if (!Array.isArray(e.data?.keep)) return;
  e.waitUntil((async () => {
    const c = await caches.open(NAME), todo = [...new Set(e.data.keep.map(s => s.replace(/index\.html$/, '')))].map(s => new URL(s)).filter(u => u.href === HOME || marked(u) || extra(u));
    const one = async () => { for (let u; (u = todo.pop());) { if (await c.match(u.href)) continue; try { const res = await fetch(u.href); if (res.ok) await keep(u.href, res); } catch { /* next time */ } } };
    await Promise.all([one(), one(), one()]);
  })());
});
