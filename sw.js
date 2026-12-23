'use strict';
/* Conserva l'app sul dispositivo e la tiene aggiornata.
   TESTI: pagine, codice, caratteri e materiali, salvati alla prima visita.
   Incisioni: salvate quando si vedono, e tutte insieme quando l'app è installata. */
const TESTI = ["./", "app.js", "esercizi.js", "installa.js", "manifest.webmanifest", "dati/c01.json", "dati/c02.json", "dati/c03.json", "dati/c04.json", "dati/c05.json", "dati/c06.json", "dati/c07.json", "dati/c08.json", "dati/c09.json", "dati/c10.json", "dati/c11.json", "dati/c12.json", "dati/c13.json", "dati/c14.json", "dati/c15.json", "dati/c16.json", "dati/c17.json", "dati/c18.json", "dati/c19.json", "dati/c20.json", "dati/c21.json", "dati/c22.json", "dati/c23.json", "dati/c24.json", "dati/c25.json", "dati/c26.json", "dati/c27.json", "dati/c28.json", "dati/c29.json", "dati/c30.json", "dati/c31.json", "dati/c32.json", "dati/c33.json", "dati/c34.json", "dati/def.json", "dati/fig.json", "dati/gen.json", "dati/immagini.json", "dati/indice.json", "font/alegreya-latin-500-italic.woff2", "font/alegreya-latin-500-normal.woff2", "font/alegreya-latin-700-normal.woff2", "font/alegreya-sans-latin-500-normal.woff2", "font/alegreya-sans-latin-700-normal.woff2", "font/bodoni-moda-latin-500-italic.woff2", "font/bodoni-moda-latin-600-normal.woff2", "icone/icona-180.png", "icone/icona-192.png"];
const C = 'dante-testi', G = 'dante-incisioni', BASE = new URL('./', location).href, url = f => new URL(f, BASE).href;
const VIVI = TESTI.filter(f => !/\.(woff2|png)$/.test(f));

let cera = false;
addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C); cera = !!await c.match(BASE); await c.addAll(TESTI.map(f => new Request(url(f), { cache: 'no-cache' }))); await skipWaiting();
})()));
/* dopo una versione nuova si tolgono i file che non servono più e si avvisano le pagine aperte */
addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(C), si = new Set(TESTI.map(url));
  for (const r of await c.keys()) if (!si.has(r.url)) await c.delete(r);
  await clients.claim(); if (cera) for (const p of await clients.matchAll({ type: 'window' })) p.postMessage({ t: 'nuovo' });
})()));

addEventListener('fetch', e => {
  const r = e.request, u = r.url.split(/[?#]/)[0];
  if (r.method !== 'GET' || !u.startsWith(BASE)) return;
  e.respondWith((async () => {
    const pagina = r.mode === 'navigate', im = /\/img\//.test(u), k = pagina && (u === BASE || u.endsWith('/index.html')) ? BASE : u;
    const c = await caches.open(im ? G : C), x = await c.match(k); if (x) return x;
    try { const n = await fetch(r); if (n.ok && n.status === 200 && (im || !pagina)) await c.put(k, n.clone()); return n; }
    catch (er) { const h = pagina && await c.match(BASE); if (h) return h; throw er; }
  })());
});

const aGruppi = async (L, n, f) => { const c = [...L]; await Promise.all(Array.from({ length: n }, async () => { while (c.length) await f(c.shift()); })); };
let inCorso = false;
async function controlla(a) {
  if (inCorso) return; inCorso = true;
  try {
    const c = await caches.open(C), nuovi = [];
    /* si aggiorna solo quando tutti i file sono arrivati interi, così le parti restano coerenti */
    await aGruppi(VIVI, 5, async f => {
      const r = await fetch(url(f), { cache: 'no-cache' }); if (!r.ok) throw Error(f);
      const t = await r.clone().text(), v = await c.match(url(f)); if (v && await v.text() === t) return;
      if (/\.json$/.test(f)) JSON.parse(t);
      nuovi.push([url(f), r]);
    });
    for (const [k, r] of nuovi) await c.put(k, r);
    if (nuovi.length) a?.postMessage({ t: 'nuovo', n: nuovi.length });
  } catch (er) { console.warn('Aggiornamento rimandato', String(er)); } finally { inCorso = false; }
}
let scarico = false;
async function immagini(a, solo) {
  const c = await caches.open(G), L = await (await (await caches.open(C)).match(url('dati/immagini.json'))).json();
  const ci = new Set((await c.keys()).map(r => r.url)), manca = L.map(url).filter(u => !ci.has(u)); let n = L.length - manca.length;
  const di = fermo => a?.postMessage({ t: 'img', n, tot: L.length, fermo }); di(solo); if (solo || scarico || !manca.length) return;
  scarico = true; let ko = 0;
  try { await aGruppi(manca, 3, async u => { if (ko > 2) return; try { const r = await fetch(u); if (!r.ok) throw 0; await c.put(u, r); n++; if (n % 4 === 0) di(); } catch { ko++; } }); } finally { scarico = false; }
  di(n < L.length);
}
addEventListener('message', e => { const { t } = e.data || {}; if (t === 'controlla') e.waitUntil(controlla(e.source)); if (t === 'immagini') e.waitUntil(immagini(e.source)); if (t === 'conta') e.waitUntil(immagini(e.source, true)); });
