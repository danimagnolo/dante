'use strict';
/* Motore degli esercizi: ogni tipo restituisce { controlla() -> quota 0..1, svela() } */
const Es = (() => {
  const chi = k => k[0] === 's' ? 'Disegno' : 'Incisione di Gustave Doré';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const evi = s => fmt(s).replace(/~/g, '').replace(/_([^_]+)_/g, '<mark>$1</mark>');
  const ver = s => evi(s).replace(/ \/ /g, '<br>').replace(/\((?:[IVX]+, |vv?\. )[\d-]+\)/g, x => `<span class="nr">${x}</span>`);
  const nz = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mixDiv = a => { if (a.length < 2) return a; let b; do b = mix(a); while (b.every((x, i) => x === a[i])); return b; };
  const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  const dist = (a, b) => { const m = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return m[a.length][b.length]; };
  const senzaArt = s => s.replace(/^(il|lo|la|i|gli|le|un|uno|una|san|santa) /, '').replace(/^(l|un)'/, '');
  const uguale = (a, b) => { a = senzaArt(nz(a)); b = senzaArt(nz(b)); return !!a && (a === b || a.replace(/[' ]/g, '') === b.replace(/[' ]/g, '') || (b.length > 5 && dist(a, b) < 2)); };
  const POS = { '02-021': '50% 70%', '03-031': '50% 45%', '04-043': '50% 78%', '08-089': '50% 45%', '09-097': '50% 25%', '10-109': '50% 62%', '11-115': '50% 45%', '17-167': '50% 78%', '17-171': '50% 32%', '19-187': '50% 68%', '25-239': '50% 55%', '26-245': '50% 48%', '28-265': '50% 26%', '29-269': '50% 40%', '30-283': '50% 45%', '31-297': '50% 40%', '34-323': '50% 40%' , '32-305': '48% 60%', '15-155': '35% 40%', '23-225': '60% 78%', '12-127': '50% 50%', '08-093': '35% 45%', '13-135': '50% 25%', '18-181': '50% 25%', '18-183': '50% 35%', '05-053': '50% 35%', '05-061': '50% 55%', '05-063': '45% 45%', '34-329': '50% 40%', '34-331': '65% 30%', '33-313': '50% 45%', '24-233': '50% 45%', '31-291': '50% 35%', '28-259': '50% 65%', '29-273': '50% 80%', '01-002': '50% 62%' };
  const inc = (k, alt = '', extra = '') => `<div class="inc" ${extra}><img src="img/${k}.jpg" alt="${esc(alt)}" loading="lazy" style="object-position:${POS[k] || '50% 50%'}"></div>`;
  const TIPI = { mc: 'Scelta singola', mr: 'Risposte multiple', vf: 'Vero o falso', br: 'Risposta breve', nu: 'Risposta numerica', gap: 'Completa il testo', ab: 'Abbinamento', ord: 'Metti in ordine', cat: 'Dividi in gruppi', ev: 'Evidenzia le parole', imb: 'Colloca nell’imbuto', et: 'Etichette sull’immagine', seg: 'Segnaposto sull’immagine', imm: 'Abbina le immagini', imo: 'Ordina le immagini', cru: 'Cruciverba' };
  const nomeTipo = (e, lv) => e.k === 'gap' ? ['', 'Trascina le parole nel testo', 'Scegli la parola dal menu', 'Scrivi le parole mancanti'][lv] : TIPI[e.k];

  /* ---- finestra di scelta: serve quando la vaschetta è lontana dallo spazio da riempire ---- */
  function scelta(tit, passo, voci, fatto) {
    const d = document.createElement('dialog'); d.className = 'fog scg'; d.setAttribute('aria-label', tit);
    d.innerHTML = `<button type="button" class="chi" data-chiudi aria-label="Chiudi"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><p class="tt">${esc(tit)}</p>${passo ? `<div class="pas">${passo}</div>` : ''}<div class="scv">${voci.map((v, i) => `<button type="button" data-v="${i}">${v}</button>`).join('')}</div>`;
    document.body.append(d); d.addEventListener('close', () => d.remove());
    d.addEventListener('click', e => { const v = e.target.closest('[data-v]'); if (v) { d.close(); fatto(+v.dataset.v); } else if (e.target === d || e.target.closest('[data-chiudi]')) d.close(); });
    d.showModal();
  }
  const inVista = x => { const r = x.getBoundingClientRect(); return r.bottom > 110 && r.top < innerHeight - 110; };

  /* ---- trascinamento: puntatore, tocco e tastiera ---- */
  function trascina(root, { multi = '.gr' } = {}) {
    let sel = null, drag = null, giro = 0;
    const banca = root.querySelector('.banca');
    /* la vaschetta resta in vista solo se è bassa e contiene ancora qualcosa */
    const fissa = () => { const n = banca.childElementCount; banca.classList.remove('fissa'); banca.classList.toggle('vuota', !n); banca.classList.toggle('fissa', n > 0 && !root.dataset.fermo && banca.offsetHeight < innerHeight * .24); };
    requestAnimationFrame(fissa); root.addEventListener('mosso', fissa); root.addEventListener('fermo', fissa);
    const scegli = c => { sel?.classList.remove('sel'); sel = sel === c ? null : c; sel?.classList.add('sel'); };
    const metti = (c, t) => {
      if (t.matches(multi)) t.querySelector('.chs').append(c);
      else if (t.matches('.slot')) { const v = t.querySelector('.chip'), da = c.closest('.slot'); if (v && v !== c) (da || banca).append(v); t.append(c); }
      else banca.append(c);
      root.dispatchEvent(new CustomEvent('mosso'));
    };
    const bersaglio = (x, y) => document.elementFromPoint(x, y)?.closest('.slot,.banca,' + multi);
    const su = t => { root.querySelectorAll('.su').forEach(x => x !== t && x.classList.remove('su')); t && root.contains(t) && t.classList.add('su'); };
    /* vicino ai bordi la pagina scorre finché si tiene la parola */
    const scorri = () => { if (!drag?.o) { giro = 0; return; } const y = drag.y1, giu = innerHeight - (innerWidth < 1000 ? 84 : 30); const v = y < 120 ? (y - 120) / 4 : y > giu ? (y - giu) / 4 + 2 : 0; if (v) { scrollBy({ top: Math.max(-16, Math.min(16, v)), behavior: 'instant' }); su(bersaglio(drag.x1, y)); } giro = requestAnimationFrame(scorri); };
    root.addEventListener('pointerdown', e => {
      const c = e.target.closest('.chip'); if (!c || root.dataset.fermo || e.button) return;
      drag = { c, x: e.clientX, y: e.clientY, o: null, id: e.pointerId };
    });
    const muovi = e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.x1 = e.clientX; drag.y1 = e.clientY;
      if (!drag.o) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
        const r = drag.c.getBoundingClientRect(), w = Math.min(r.width, 340); drag.dx = Math.min(drag.x - r.left, w - 20); drag.dy = drag.y - r.top;
        drag.o = drag.c.cloneNode(true); drag.o.classList.add('ombra'); drag.o.style.width = Math.ceil(w) + 'px';
        document.body.append(drag.o); drag.c.classList.add('via2'); try { drag.c.setPointerCapture(drag.id); } catch { /* facoltativo */ }
        giro ||= requestAnimationFrame(scorri);
      }
      e.preventDefault();
      drag.o.style.left = e.clientX - drag.dx + 'px'; drag.o.style.top = e.clientY - drag.dy + 'px';
      su(bersaglio(e.clientX, e.clientY));
    };
    const fine = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag; drag = null;
      if (!d.o) return;
      d.o.remove(); d.c.classList.remove('via2'); su(null);
      if (e.type === 'pointerup') { const t = bersaglio(e.clientX, e.clientY); if (t && root.contains(t)) metti(d.c, t); }
      root.dataset.salta = '1'; setTimeout(() => delete root.dataset.salta, 0);
      sel?.classList.remove('sel'); sel = null;
    };
    root.addEventListener('pointermove', muovi); root.addEventListener('pointerup', fine); root.addEventListener('pointercancel', fine);
    root.addEventListener('click', e => {
      if (root.dataset.fermo || root.dataset.salta) return;
      const c = e.target.closest('.chip'), t = e.target.closest('.slot,' + multi);
      if (c && !(sel && t && sel !== c)) {
        scegli(c); const G = [...root.querySelectorAll(multi)];
        if (sel && G.length && !G.some(inVista)) scelta('Dove va?', c.querySelector('.tx').innerHTML, G.map(g => esc(g.querySelector('h3').textContent)), i => { sel = null; c.classList.remove('sel'); metti(c, G[i]); });
        return;
      }
      if (!sel && t?.matches('.slot') && banca.childElementCount) {
        const L = [...banca.children]; scelta('Che cosa va qui?', t.closest('li')?.querySelector('.sx')?.innerHTML || (/^(spazio|punto|didascalia)/.test(t.ariaLabel || '') ? '' : esc(t.ariaLabel || '')), L.map(x => x.querySelector('.tx').innerHTML), i => { metti(L[i], t); L[i].focus({ preventScroll: true }); });
        return;
      }
      const d = t || e.target.closest('.banca');
      if (sel && d) { const s = sel; scegli(s); metti(s, d); s.focus({ preventScroll: true }); }
    });
    root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.slot,' + multi)) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && sel) scegli(sel); });
  }
  const chip = (t, i, lun) => `<button type="button" class="chip${lun ? ' lun' : ''}" data-i="${i}"><span class="tx">${t}</span></button>`;
  const slot = (i, nome = 'spazio vuoto', txt = '') => `<span class="slot" role="button" tabindex="0" data-s="${i}" aria-label="${esc(nome)}">${txt}</span>`;
  const banca = (L) => `<div class="banca" aria-label="Da collocare">${L.join('')}</div>`;
  const detto = x => x.querySelector('.chip .tx')?.textContent;
  /* correzione: la risposta giusta sotto quella data, poi la spiegazione */
  const segna = (x, ok, giusto) => { x.classList.add(ok ? 'ok' : 'ko'); if (!ok && giusto) x.insertAdjacentHTML('afterend', `<span class="giu">Qui va ${giusto}</span>`); };
  const sp = t => t ? `<p class="sp">${fmt(t)}</p>` : '';
  /* figura retorica a cui appartiene la voce i di un esercizio, con la sua definizione (DEF la riempie app.js) */
  const DEF = {};
  const figura = (e, i) => { const c = e.c?.[i]; if (!c || !['ab', 'cat'].includes(e.k)) return ''; const f = e.k === 'cat' ? e.g[c[1]] : c[1]; if (DEF[f]) return f; const p = c[0].split(',')[0]; return e.k === 'ab' && DEF[p] ? p : ''; };
  const defin = f => DEF[f] ? `<b>${esc(f)}.</b> ${fmt(DEF[f].d)}` : '';
  /* definizione e spiegazione, insieme, sotto la voce */
  const nota = (e, i, tag = 'p') => { const f = figura(e, i), t = e.sp?.[i], L = [defin(f), t && !(f && t === DEF[f].d) ? fmt(t) : ''].filter(Boolean); return L.map(x => `<${tag} class="sp">${x}</${tag}>`).join(''); };

  /* ---- elenco da riordinare ---- */
  function ordina(ol) {
    let d = null;
    const num = () => ol.querySelectorAll('.n').forEach((n, i) => n.textContent = i + 1);
    ol.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b || ol.dataset.fermo) return; const li = b.closest('li'); if (b.dataset.v === '-' && li.previousElementSibling) li.previousElementSibling.before(li); if (b.dataset.v === '+' && li.nextElementSibling) li.nextElementSibling.after(li); num(); b.focus({ preventScroll: true }); });
    ol.addEventListener('pointerdown', e => { if (ol.dataset.fermo || e.button || e.target.closest('[data-v]')) return; const li = e.target.closest('li'); if (!li || (e.pointerType === 'touch' && !e.target.closest('.man'))) return; d = { li, id: e.pointerId }; li.classList.add('mv'); try { li.setPointerCapture(e.pointerId); } catch { /* facoltativo */ } });
    ol.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; e.preventDefault();
      const altri = [...ol.children].filter(x => x !== d.li), dopo = altri.find(x => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
      if (dopo ? dopo.previousElementSibling !== d.li : ol.lastElementChild !== d.li) { dopo ? dopo.before(d.li) : ol.append(d.li); num(); }
      if (e.clientY > innerHeight - (innerWidth < 1000 ? 90 : 40)) scrollBy({ top: 12, behavior: 'instant' }); else if (e.clientY < 120) scrollBy({ top: -12, behavior: 'instant' });
    });
    const fine = () => { d?.li.classList.remove('mv'); d = null; };
    ol.addEventListener('pointerup', fine); ol.addEventListener('pointercancel', fine);
    num();
  }
  const FR = '<span class="fr"><button type="button" data-v="-" aria-label="Sposta su"><svg viewBox="0 0 16 16"><path d="M3 11l5-6 5 6"/></svg></button><button type="button" data-v="+" aria-label="Sposta giù"><svg viewBox="0 0 16 16"><path d="M3 5l5 6 5-6"/></svg></button></span>';

  const ferma = h => { h.dataset.fermo = '1'; h.querySelectorAll('input,select,.chip,.fr button').forEach(x => x.disabled = true); h.dispatchEvent(new CustomEvent('fermo')); };

  const T = {
    mc(e, h) { h.innerHTML = `${e.im ? `<div class="tela" style="margin-bottom:18px"><div class="inc"><img src="img/${e.im}.jpg" alt="Incisione di Gustave Doré"></div></div>` : ''}${e.v ? `<p class="v" style="margin-bottom:20px">${e.v.map(l => `<span class="l">${evi(l)}</span>`).join('')}</p>` : ''}<div class="op" role="radiogroup">${e.o.map((o, i) => `<label><input type="radio" name="o" value="${i}"><span>${fmt(o)}</span></label>`).join('')}</div>`;
      return { controlla() { const s = h.querySelector(':checked'); if (!s) return null; h.querySelectorAll('label').forEach((l, i) => { if (i === e.a) l.classList.add('ok'); else if (i == s.value) l.classList.add('ko'); }); h.dataset.scelta = s.value; return +(s.value == e.a); } }; },
    vf(e, h) { return T.mc({ o: ['Vero', 'Falso'], a: e.a ? 0 : 1 }, h); },
    mr(e, h) { h.innerHTML = `<p class="att">Le risposte giuste possono essere più di una.</p><div class="op">${e.o.map((o, i) => `<label><input type="checkbox" value="${i}"><span>${fmt(o[0])}</span></label>`).join('')}</div>`;
      return { controlla() { const s = [...h.querySelectorAll('input')]; if (!s.some(x => x.checked)) return null; let g = 0; const tot = e.o.filter(o => o[1]).length; s.forEach((x, i) => { const v = e.o[i][1]; if (v) x.closest('label').classList.add('ok'); else if (x.checked) x.closest('label').classList.add('ko'); if (x.checked) g += v ? 1 : -1; }); return Math.max(0, g / tot); } }; },
    br(e, h) { h.innerHTML = '<label class="att" for="rb">Scrivi una o due parole.</label><br><input type="text" id="rb" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:min(100%,340px);margin-top:6px">';
      return { controlla() { const i = h.querySelector('input'); if (!i.value.trim()) return null; const g = e.a.some(a => uguale(i.value, a)); i.classList.add(g ? 'ok' : 'ko'); return +g; }, giusta: e.a[0] }; },
    nu(e, h) { h.innerHTML = '<label class="att" for="rb">Scrivi un numero in cifre.</label><br><input type="text" inputmode="numeric" id="rb" autocomplete="off" style="width:150px;margin-top:6px">';
      return { controlla() { const i = h.querySelector('input'); if (!i.value.trim()) return null; const g = +i.value.replace(/\D/g, '') === e.a; i.classList.add(g ? 'ok' : 'ko'); return +g; }, giusta: e.a }; },
    gap(e, h, lv) {
      let k = -1; const parole = []; e.v.forEach(l => l.replace(/\{\{(.+?)\}\}/g, (_, w) => parole.push(w)));
      const campo = w => { k++; if (lv === 1) return slot(k, 'spazio ' + (k + 1)); if (lv === 2) return `<select data-s="${k}" aria-label="spazio ${k + 1}"><option value="">scegli</option>${mix([w, ...e.alt[k]]).map(o => `<option>${esc(o)}</option>`).join('')}</select>`; return `<input type="text" data-s="${k}" aria-label="spazio ${k + 1}" autocomplete="off" autocapitalize="off" spellcheck="false">`; };
      const riga = l => fmt(l).replace(/([«(‘“]*)\{\{(.+?)\}\}([^\s<]*)/g, (_, a, w, z) => { const c = campo(w.replace(/&#39;/g, "'").replace(/&amp;/g, '&')); return a || z ? `<span class="nb"><span class="np">${a}${c}</span>${z}</span>` : c; });
      h.innerHTML = (e.fmt === 'v' ? `<p class="v buco">${e.v.map((l, i) => `<span class="l">${(e.a + i) % 3 === 0 ? `<i>${e.a + i}</i>` : ''}${riga(l)}</span>`).join('')}</p>` : e.v.map(p => `<p class="let buco">${riga(p)}</p>`).join('')) + (lv === 1 ? banca(mix([...parole, ...e.ex]).map((w, i) => chip(esc(w), i))) : '');
      if (lv === 1) trascina(h);
      return { controlla() {
        const c = [...h.querySelectorAll('[data-s]')], val = x => lv === 1 ? detto(x) || '' : x.value.trim();
        if (!c.some(val)) return null; let g = 0;
        c.forEach((x, i) => { const ok = lv === 3 ? uguale(val(x), parole[i]) || nz(val(x)) === nz(parole[i]) : val(x) === parole[i]; g += ok; x.classList.add(ok ? 'ok' : 'ko'); if (!ok) (x.closest('.np') || x).insertAdjacentHTML('afterend', ` <span class="giu">${esc(parole[i])}</span>`); }); return g / c.length;
      } };
    },
    ab(e, h) {
      const lun = Math.max(...e.c.map(c => c[1].length)) > 60;
      h.innerHTML = `<ol class="cop">${e.c.map((c, i) => `<li><span class="sx">${ver(c[0])}</span><div class="dx">${slot(i, c[0].replace(/_/g, '').slice(0, 60))}</div></li>`).join('')}</ol>${banca(mix(e.c.map(c => c[1])).map((t, i) => chip(fmt(t), i, lun)))}`;
      trascina(h);
      return { controlla() {
        const s = [...h.querySelectorAll('.slot')]; if (!s.some(detto)) return null; let g = 0;
        s.forEach((x, i) => {
          const c = e.c[i], ok = detto(x) === el(`<i>${fmt(c[1])}</i>`).textContent, t = e.sp?.[i]; g += ok;
          segna(x, ok, e.pa ? '' : `<b>${fmt(c[1])}</b>`);
          if (e.pa) { if (ok && t) x.querySelector('.tx').innerHTML = fmt(t); else if (!ok) x.insertAdjacentHTML('afterend', `<span class="giu"><b>La parafrasi giusta</b></span>${sp(t || c[1])}`); } else x.closest('li').insertAdjacentHTML('beforeend', nota(e, i));
        });
        return g / s.length;
      } };
    },
    ord(e, h) {
      const L = mixDiv(e.it.map((_, i) => i));
      h.innerHTML = `<ol class="lst">${L.map(i => `<li data-i="${i}"><span class="man"><span class="n"></span></span><span class="${e.vs ? 'sx' : ''}">${ver(e.it[i])}<span class="att dt"></span></span>${FR}</li>`).join('')}</ol>`;
      const ol = h.firstElementChild; ordina(ol);
      return { controlla() { ol.dataset.fermo = '1'; const c = [...ol.children]; let g = 0; c.forEach((li, p) => { const i = +li.dataset.i, ok = i === p; g += ok; li.classList.add(ok ? 'ok' : 'ko'); li.querySelector('.dt').innerHTML = (e.y ? ` (${esc(e.y[i])})` : '') + (ok ? '' : ` <b class="giu">va al ${i + 1}° posto</b>`); li.insertAdjacentHTML('beforeend', sp(e.sp?.[i])); }); return g / c.length; } };
    },
    imo(e, h) {
      const L = mixDiv(e.it.map((_, i) => i));
      h.innerHTML = `<ol class="lst">${L.map(i => `<li data-i="${i}"><span class="man"><span class="n"></span></span><span class="cim">${inc(e.it[i][0], e.it[i][1])}<span>${esc(e.it[i][1])}<span class="att dt"></span></span></span>${FR}</li>`).join('')}</ol>`;
      const ol = h.firstElementChild; ordina(ol);
      return { controlla() { ol.dataset.fermo = '1'; const c = [...ol.children]; let g = 0; c.forEach((li, p) => { const i = +li.dataset.i, ok = i === p; g += ok; li.classList.add(ok ? 'ok' : 'ko'); li.querySelector('.dt').innerHTML = `, ${esc(e.it[i][2])}` + (ok ? '' : ` <b class="giu">va al ${i + 1}° posto</b>`); li.insertAdjacentHTML('beforeend', sp(e.sp?.[i])); }); return g / c.length; } };
    },
    cat(e, h) {
      const lun = e.c.some(c => c[0].length > 40);
      h.innerHTML = `<div class="grs">${e.g.map((g, i) => `<div class="gr" tabindex="0" role="button" data-g="${i}" aria-label="${esc(g)}"><h3>${esc(g)}</h3><div class="chs"></div></div>`).join('')}</div>${banca(mix(e.c.map((_, i) => i)).map(i => chip(ver(e.c[i][0]), i, lun)))}`;
      trascina(h);
      return { controlla() {
        if (!h.querySelector('.gr .chip')) return null; let g = 0; const G = [...h.querySelectorAll('.gr')];
        h.querySelectorAll('.chip').forEach(c => {
          const i = +c.dataset.i, v = e.c[i][1], gr = c.closest('.gr'), ok = gr && +gr.dataset.g === v; g += !!ok; c.classList.add(ok ? 'ok' : 'ko');
          if (!ok) { c.insertAdjacentHTML('beforeend', `<span class="giu">${gr ? `La risposta è <b>${esc(e.g[v])}</b>` : 'Mancava, e va qui'}</span>`); if (!gr) G[v].querySelector('.chs').append(c); }
          c.insertAdjacentHTML('beforeend', nota(e, i, 'span'));
        });
        return g / e.c.length;
      } };
    },
    imb(e, h) {
      const n = e.r.length;
      h.innerHTML = `<div class="cono" style="--n:${n}">${e.r.map((r, i) => `<div style="--i:${i}"><span>${esc(r[0])}</span><div class="dx">${slot(i, r[0])}</div></div>`).join('')}</div>${banca(mix(e.r.map(r => r[1])).map((t, i) => chip(esc(t), i)))}`;
      trascina(h);
      return { controlla() { const s = [...h.querySelectorAll('.slot')]; if (!s.some(detto)) return null; let g = 0; s.forEach((x, i) => { const ok = detto(x) === e.r[i][1]; g += ok; segna(x, ok, `<b>${esc(e.r[i][1])}</b>`); x.closest('.cono>div').insertAdjacentHTML('beforeend', sp(e.sp?.[i])); }); return g / n; } };
    },
    et(e, h) {
      const c = e.p || e.z.map(z => [(z[1] + z[3]) / 2, (z[2] + z[4]) / 2].map(v => Math.max(6, Math.min(94, v))));
      h.innerHTML = `${/numero/.test(e.q) ? '' : '<p class="att">Metti ogni nome accanto al suo numero.</p>'}<div class="etg"><div class="tela"><div class="inc"><img src="img/${e.im}.jpg" alt="${chi(e.im)} con ${e.z.length} punti da riconoscere"></div>${e.z.map((z, i) => `<span class="pt" style="left:${c[i][0]}%;top:${c[i][1]}%">${i + 1}</span>`).join('')}</div><ol class="pun">${e.z.map((z, i) => `<li><b>${i + 1}</b><div class="dx">${slot(i, 'punto ' + (i + 1))}</div></li>`).join('')}</ol></div>${banca(mix(e.z.map(z => z[0])).map((t, i) => chip(esc(t), i)))}`;
      trascina(h);
      return { controlla() { const s = [...h.querySelectorAll('.slot')]; if (!s.some(detto)) return null; let g = 0; s.forEach((x, i) => { const ok = detto(x) === e.z[i][0]; g += ok; segna(x, ok, `<b>${esc(e.z[i][0])}</b>`); }); return g / s.length; } };
    },
    seg(e, h) {
      h.innerHTML = `<div class="tela seg" tabindex="0" role="application" aria-label="${chi(e.im)}. Tocca il punto richiesto, oppure sposta il segnaposto con le frecce"><div class="inc"><img src="img/${e.im}.jpg" alt="${chi(e.im)}"></div></div><p class="att" style="margin-top:12px">Tocca l’immagine per mettere il segnaposto. Puoi spostarlo toccando un altro punto.</p>`;
      const t = h.firstElementChild; let p = null;
      const metti = (x, y) => { p = [Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y))]; let s = t.querySelector('.pin'); if (!s) t.append(s = el('<span class="pin"></span>')); s.style.left = p[0] + '%'; s.style.top = p[1] + '%'; };
      t.addEventListener('click', ev => { if (h.dataset.fermo) return; const r = t.getBoundingClientRect(); metti((ev.clientX - r.left) / r.width * 100, (ev.clientY - r.top) / r.height * 100); });
      t.addEventListener('keydown', ev => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[ev.key]; if (d && !h.dataset.fermo) { ev.preventDefault(); metti((p?.[0] ?? 50) + d[0], (p?.[1] ?? 50) + d[1]); } });
      return { controlla() { if (!p) return null; const ok = e.z.some(z => p[0] >= z[0] && p[0] <= z[2] && p[1] >= z[1] && p[1] <= z[3]); e.z.forEach(z => t.append(el(`<span class="zona" style="left:${z[0]}%;top:${z[1]}%;width:${z[2] - z[0]}%;height:${z[3] - z[1]}%"></span>`))); return +ok; } };
    },
    imm(e, h) {
      const o = mix(e.c.map((_, i) => i));
      h.innerHTML = `<div class="gim">${o.map(i => `<div>${inc(e.c[i][0], 'Incisione da abbinare')}${slot(i, 'didascalia')}</div>`).join('')}</div>${banca(mix(e.c.map(c => c[1])).map((t, i) => chip(esc(t), i)))}`;
      trascina(h);
      return { controlla() { const s = [...h.querySelectorAll('.slot')]; if (!s.some(detto)) return null; let g = 0; s.forEach(x => { const i = +x.dataset.s, w = e.c[i][1], ok = detto(x) === w; g += ok; segna(x, ok, `<b>${esc(w)}</b>`); x.parentElement.insertAdjacentHTML('beforeend', sp(e.sp?.[i])); }); return g / s.length; } };
    },
    ev(e, h) {
      let n = 0; const giuste = new Set(), libere = new Set();
      h.innerHTML = `<p class="att">Tocca le parole per evidenziarle.</p><p class="evd">${e.v.map(l => { let on = false, fac = false; return l.split(/(_|~|\s+)/).filter(x => x && x.trim()).map(t => { if (t === '_') { on = !on; return ''; } if (t === '~') { fac = !fac; return ''; } if (/^[^A-Za-zÀ-ÿ]+$/.test(t)) return esc(t); const i = n++; if (on) giuste.add(i); if (fac) libere.add(i); return `<button type="button" aria-pressed="false" data-w="${i}">${esc(t)}</button>`; }).join(' '); }).join('<br>')}</p>`;
      h.addEventListener('click', ev => { const b = ev.target.closest('[data-w]'); if (b && !h.dataset.fermo) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
      return { controlla() { const b = [...h.querySelectorAll('[data-w]')], s = b.filter(x => x.getAttribute('aria-pressed') === 'true'); if (!s.length) return null; let g = 0; b.forEach((x, i) => { const on = s.includes(x), v = giuste.has(i); x.setAttribute('aria-pressed', 'false'); if (on && v) { g++; x.classList.add('ok'); } else if (on && libere.has(i)) x.classList.add('ok'); else if (on) { g -= .5; x.classList.add('ko'); } else if (v) x.classList.add('man'); }); return Math.max(0, g / giuste.size); } };
    },
    cru(e, h) {
      const G = e.g, C = {}, P = G.p; P.forEach(([num, w, , x, y, d], k) => [...w].forEach((ch, i) => { const c = (d === 'o' ? x + i : x) + ',' + (d === 'o' ? y : y + i); (C[c] ||= { ch, p: [] }).p.push(k); if (!i) C[c].n = num; }));
      const lista = d => P.map((p, k) => p[5] === d ? `<button type="button" data-p="${k}"><b>${p[0]}.</b> ${esc(p[2])} <span class="att">(${p[1].length})</span></button>` : '').join('');
      h.innerHTML = `<div class="cru"><div class="gri" style="grid-template-columns:repeat(${G.w},minmax(0,1fr));width:min(100%,${G.w * 40}px)">${[...Array(G.h)].flatMap((_, y) => [...Array(G.w)].map((_, x) => { const c = C[x + ',' + y]; return c ? `<div>${c.n ? `<small>${c.n}</small>` : ''}<input data-c="${x},${y}" maxlength="1" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="colonna ${x + 1}, riga ${y + 1}"></div>` : '<div></div>'; })).join('')}</div><div class="def2"><h3>Orizzontali</h3>${lista('o')}<h3>Verticali</h3>${lista('v')}</div></div>`;
      let att = 0; const cella = c => h.querySelector(`[data-c="${c}"]`), celle = k => { const [, w, , x, y, d] = P[k]; return [...w].map((_, i) => (d === 'o' ? x + i : x) + ',' + (d === 'o' ? y : y + i)); };
      const accendi = k => { att = k; h.querySelectorAll('.at').forEach(x => x.classList.remove('at')); celle(k).forEach(c => cella(c).classList.add('at')); h.querySelector(`[data-p="${k}"]`).classList.add('at'); };
      h.addEventListener('click', ev => { const b = ev.target.closest('[data-p]'); if (b) { accendi(+b.dataset.p); (celle(att).map(cella).find(x => !x.value) || cella(celle(att)[0])).focus(); } const i = ev.target.closest('[data-c]'); if (i) { const q = C[i.dataset.c].p; accendi(q.includes(att) && q.length > 1 && document.activeElement === i && i.dataset.g ? q.find(z => z !== att) : q.includes(att) ? att : q[0]); h.querySelectorAll('[data-g]').forEach(z => delete z.dataset.g); i.dataset.g = 1; i.select(); } });
      h.addEventListener('input', ev => { const i = ev.target; i.value = i.value.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(-1).toUpperCase(); if (i.value) { const L = celle(att), n = L[L.indexOf(i.dataset.c) + 1]; n && cella(n).focus(); } });
      h.addEventListener('focusin', ev => { const c = ev.target.dataset?.c; if (c && !C[c].p.includes(att)) accendi(C[c].p[0]); });
      h.addEventListener('keydown', ev => { const c = ev.target.dataset?.c; if (!c) return; const [x, y] = c.split(',').map(Number), m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (m) { ev.preventDefault(); cella(`${x + m[0]},${y + m[1]}`)?.focus(); } if (ev.key === 'Backspace' && !ev.target.value) { const L = celle(att), p = L[L.indexOf(c) - 1]; if (p) { cella(p).focus(); cella(p).value = ''; ev.preventDefault(); } } });
      accendi(0);
      return { controlla() { if (![...h.querySelectorAll('[data-c]')].some(x => x.value)) return null; let g = 0; P.forEach((p, k) => { const ok = celle(k).every(c => cella(c).value === C[c].ch); g += ok; const b = h.querySelector(`[data-p="${k}"]`); b.classList.add(ok ? 'ok' : 'ko'); if (!ok) b.insertAdjacentHTML('beforeend', `<span class="giu">${p[1]}</span>`); b.insertAdjacentHTML('afterend', sp(e.sp?.[k])); }); Object.keys(C).forEach(c => { const i = cella(c); i.classList.remove('at'); i.classList.add(i.value === C[c].ch ? 'ok' : 'ko'); i.value = C[c].ch; }); return g / P.length; } };
    }
  };
  const MAX = { ab: [0, 4, 5, 9], ord: [0, 4, 6, 9], imm: [0, 3, 4, 6], imo: [0, 4, 5, 9] };
  const riduci = (e, lv) => { const m = MAX[e.k]?.[lv], c = e.c || e.it; if (!m || !c || c.length <= m || e.vs) return e; const s = mix(c.map((_, i) => i)).slice(0, m).sort((a, b) => a - b), p = L => L && s.map(i => L[i]); return { ...e, c: p(e.c), it: p(e.it), y: p(e.y), sp: p(e.sp) }; };
  const monta = (e0, h, lv) => { const e = riduci(e0, lv), r = T[e.k](e, h, lv); return { e, giusta: r.giusta, controlla() { const g = r.controlla(); if (g !== null) ferma(h); return g; } }; };
  return { DEF, figura, defin, nota, POS, monta, TIPI, nomeTipo, esc, fmt, evi, ver, nz, mix, inc };
})();
