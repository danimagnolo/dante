'use strict';
/* Installazione sul dispositivo, uso senza rete, aggiornamenti */
window.Inst = (() => {
  const $ = s => document.querySelector(s), ua = navigator.userAgent, NO = 'dante-installa-no';
  const app = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const interno = /FBAN|FBAV|Instagram|WhatsApp|Line\/|Teams|; wv\)/.test(ua), safari = /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg|Android/.test(ua), firefox = /Firefox|FxiOS/.test(ua);
  let invito = null, installata = false, no = false, stato = '';
  try { no = !!sessionStorage.getItem(NO); } catch { /* memoria non disponibile */ }

  const passi = () => {
    if (interno) return ['Questo link si è aperto dentro un’altra app, e da qui non si può installare.', ['Apri il menu (tre puntini o icona di condivisione).', `Scegli «Apri nel browser»${ios ? ' o «Apri in Safari»' : ''}.`, 'Torna su questa pagina e tocca di nuovo «Installa».']];
    if (ios) return ['Su iPhone e iPad si installa dal menu di condivisione.', ['Tocca il pulsante Condividi, il quadrato con la freccia verso l’alto. Se non lo vedi, apri prima il menu con i tre puntini.', 'Scorri l’elenco e scegli «Aggiungi alla schermata Home».', 'Conferma con «Aggiungi». L’icona compare fra le tue app.']];
    if (android) return ['Su Android si installa dal menu del browser.', ['Apri il menu con i tre puntini, in alto o in basso.', 'Scegli «Installa app» oppure «Aggiungi a schermata Home».', 'Conferma con «Installa». L’icona compare fra le tue app.']];
    if (safari) return ['Su Mac si installa da Safari.', ['Apri il menu File e scegli «Aggiungi al Dock».', 'Conferma con «Aggiungi».', 'L’app si apre dal Dock, in una finestra sua.']];
    if (firefox) return ['Firefox sul computer può non offrire l’installazione.', ['Apri questa pagina con Chrome o con Edge.', 'Tocca l’icona di installazione a destra nella barra degli indirizzi.', 'Conferma con «Installa».']];
    return ['Sul computer si installa dal browser, con Chrome o con Edge.', ['Cerca l’icona di installazione a destra nella barra degli indirizzi. Se non c’è, apri il menu con i tre puntini e cerca la voce «Installa».', 'Conferma con «Installa».', 'L’app si apre in una finestra sua, con l’icona fra i programmi.']];
  };
  async function installa() {
    if (invito) { const i = invito; invito = null; i.prompt(); const { outcome } = await i.userChoice; if (outcome === 'accepted') { installata = true; ridisegna(); } return; }
    const [t, L] = passi(), d = document.createElement('dialog'); d.className = 'inst'; d.setAttribute('aria-labelledby', 'it');
    d.innerHTML = `<h2 id="it">Installa l’app</h2><p>${t}</p><ol>${L.map(x => `<li>${x}</li>`).join('')}</ol><form method="dialog"><button class="b">Ho capito</button></form>`;
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.showModal();
  }
  const dentro = () => installata ? '<p><b>L’app è installata.</b> La trovi fra le tue applicazioni.</p>' : '<p><b>Mettila fra le tue app.</b> Avrai l’icona sul telefono o sul computer e potrai ripassare anche senza rete.</p><div class="riga"><button type="button" class="b" data-inst="si">Installa</button><button type="button" class="lk" data-inst="no">Non ora</button></div>';
  const fascia = () => app || no ? '' : `<aside class="fins" aria-label="Installazione"><div class="w">${dentro()}</div></aside>`;
  const ridisegna = () => { const f = $('.fins .w'); if (f) f.innerHTML = dentro(); piede(); };
  function piede() {
    const p = $('#rete'); if (!p) return;
    p.innerHTML = `${stato}${app || installata ? '' : ' <button type="button" class="lk" data-inst="si">Installa l’app</button>'}`; p.hidden = !p.textContent.trim();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-inst]'); if (!b) return; const k = b.dataset.inst;
    if (k === 'si') installa();
    if (k === 'no') { no = true; try { sessionStorage.setItem(NO, '1'); } catch { /* memoria non disponibile */ } $('.fins')?.remove(); }
    if (k === 'img') immagini();
    if (k === 'agg') location.reload();
  });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; });
  addEventListener('appinstalled', () => { installata = true; invito = null; ridisegna(); immagini(); });

  /* lavoro senza rete */
  let ultimo = 0;
  const posta = async t => (await navigator.serviceWorker.ready).active?.postMessage({ t });
  const immagini = () => { navigator.storage?.persist?.().catch(() => {}); if ('serviceWorker' in navigator) posta('immagini'); };
  const controlla = () => { if (!navigator.onLine || Date.now() - ultimo < 6e5) return; ultimo = Date.now(); posta('controlla'); };
  function avviso() {
    if ($('.agg')) return; const d = document.createElement('div'); d.className = 'agg'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>Ci sono contenuti aggiornati.</span><button type="button" class="b" data-inst="agg">Mostrali</button>'; document.body.append(d);
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', ({ data: m }) => {
      if (m.t === 'nuovo') avviso();
      if (m.t === 'img') { stato = m.n >= m.tot ? 'Tutto il materiale è sul dispositivo e si apre anche senza rete.' : m.fermo ? `Mancano ${m.tot - m.n} incisioni per l’uso senza rete. <button type="button" class="lk" data-inst="img">Scaricale</button>` : `Scarico le incisioni per l’uso senza rete, ${m.n} di ${m.tot}.`; piede(); }
    });
    addEventListener('load', async () => {
      try { await navigator.serviceWorker.register('sw.js'); } catch (e) { console.warn('Uso senza rete non disponibile', e); return; }
      piede(); setTimeout(controlla, 2500);
      if (app) { if (navigator.connection?.saveData) posta('conta'); else setTimeout(immagini, 4000); }
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) controlla(); });
  }
  return { fascia, app };
})();
