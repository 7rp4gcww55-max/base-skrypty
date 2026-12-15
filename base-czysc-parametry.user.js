// ==UserScript==
// @name         Base CZYSZCZENIE PARAMETRÓW – zostaw tylko wagę
// @namespace    base-skrypty-marcel
// @version      2026.12.15-3
// @description  Leci po wszystkich katalogach Base i w Parametrach Allegro kasuje wszystkie reguły poza wagą. Ma tryb podglądu.
// @match        https://*.baselinker.com/*
// @match        http://*.baselinker.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/7rp4gcww55-max/base-skrypty/main/base-czysc-parametry.user.js
// @downloadURL  https://raw.githubusercontent.com/7rp4gcww55-max/base-skrypty/main/base-czysc-parametry.user.js
// ==/UserScript==
//
// Panel „🧹 Czyszczenie parametrów” (prawy GÓRNY róg Base).
//  🔍 Podgląd – przechodzi po wszystkich katalogach i tylko WYPISUJE, co by usunął. Nic nie kasuje.
//  🧹 Kasuj   – to samo, ale usuwa.
//
// ZOSTAJĄ dokładnie dwie reguły, reszta leci:
//  • „Waga produktu z opakowaniem jednostkowym” ← Wstaw wagę (z mnożnikiem)
//  • „EAN” ← Wstaw SKU      (UWAGA: EAN z inną regułą, np. „Wstaw EAN”, zostanie usunięty)
//  ⏸ / ⏹      – pauza i stop; stan siedzi w localStorage, więc po odświeżeniu rusza od miejsca, gdzie stanął.
//
// WAŻNE: na czas czyszczenia zatrzymaj AutoMap (on też pracuje na stronie parametrów i kasuje mapowanie EAN).
// Panel sam ostrzega, jeśli widzi, że AutoMap jest w cyklu.

(() => {
  'use strict';
  if (location.protocol === 'http:') { location.replace(location.href.replace(/^http:/, 'https:')); return; }
  if (window.__baseCzyscParam) return;
  window.__baseCzyscParam = true;

  const L = 'czpStan', L_LOG = 'czpLog', L_WZOR = 'czpZostaw';

  const czytaj = () => { try { return JSON.parse(localStorage.getItem(L) || 'null'); } catch { return null; } };
  const pisz = s => localStorage.setItem(L, JSON.stringify(s));
  const wyczysc = () => localStorage.removeItem(L);
  const czekaj = ms => new Promise(r => setTimeout(r, ms));
  const czekajNa = async (f, ms = 15000) => {
    const t = Date.now();
    for (;;) { let v; try { v = f(); } catch {} if (v) return v; if (Date.now() - t > ms) return null; await czekaj(250); }
  };
  const widoczny = el => !!(el && el.offsetParent);
  const naStronie = p => location.pathname.startsWith(p);
  const idz = u => { location.href = u; };
  const adresParam = id => '/allegro_link_parameters.php?storage=' + encodeURIComponent('db|' + id);
  const wzorWaga = () => { try { return new RegExp(localStorage.getItem(L_WZOR) || 'waga', 'i'); } catch { return /waga/i; } };
  const toEAN = n => /^(EAN|GTIN)(\s*\((GTIN|EAN)\))?$/i.test(n);

  /* ---------------- log (przeżywa odświeżenia) ---------------- */
  const logLista = () => { try { return JSON.parse(localStorage.getItem(L_LOG) || '[]'); } catch { return []; } };
  function dopisz(m) {
    const l = logLista(); l.push(m);
    localStorage.setItem(L_LOG, JSON.stringify(l.slice(-400)));
    console.log('[CzyscParam]', m);
    const el = document.getElementById('czp-log');
    if (el) { el.textContent = logLista().join('\n'); el.scrollTop = el.scrollHeight; }
  }

  function powiadom(tytul, tresc, prio = 3) {
    const temat = localStorage.getItem('autoNtfyTemat');
    if (!temat) return;
    fetch('https://ntfy.sh/', {
      method: 'POST',
      body: JSON.stringify({ topic: temat, title: '🧹 ' + tytul, message: tresc, priority: prio, tags: ['broom'] })
    }).catch(() => {});
  }

  /* ---------------- lista katalogów (/inventory_settings) ---------------- */
  const wierszeKat = () => [...document.querySelectorAll('[id^="row-options-"]')]
    .map(b => ({ id: b.id.replace('row-options-', ''), tr: b.closest('tr') })).filter(w => w.tr);

  async function zbierzKatalogi() {
    if (!await czekajNa(() => wierszeKat().length, 30000)) return [];
    const pager = document.getElementById('table_inventory_inventories_pager_rows_per_page');
    if (pager && pager.value !== '100000') {
      const przed = wierszeKat().length;
      pager.value = '100000';
      pager.dispatchEvent(new Event('change', { bubbles: true }));
      try { if (window.jQuery) window.jQuery(pager).trigger('change'); } catch {}
      await czekajNa(() => wierszeKat().length > przed, 15000);
      await czekaj(1500);
    }
    return wierszeKat().map(w => ({
      id: w.id,
      nazwa: ([...w.tr.cells].map(td => td.innerText.trim()).find(t => t && !/^\d+$/.test(t)) || w.id)
    }));
  }

  /* ---------------- strona parametrów ---------------- */
  const wiersze = () => [...document.querySelectorAll('tr.paramMappingRow')];
  const nazwaParam = r => (r.querySelector('td[id^="cellServiceParam_"] a') || r.querySelector('td[id^="cellServiceParam_"]'))
    ?.textContent.replace(/\s+/g, ' ').trim() || '';
  const regulaParam = r => {
    const td = [...r.cells].find(c => !/^cellServiceParam_/.test(c.id || '') && !c.classList.contains('del') && c.innerText.trim());
    return td ? td.innerText.replace(/\s+/g, ' ').trim() : '';
  };
  const wczytana = () => wiersze().length ||
    [...document.querySelectorAll('button')].some(b => /Dodaj parametr/.test(b.textContent) && widoczny(b));

  async function obrobKatalog(kasuj) {
    if (!await czekajNa(wczytana, 60000)) return { blad: 'strona parametrów się nie wczytała' };
    await czekajNa(() => wiersze().length, 15000);     // wiersze dochodzą chwilę po przycisku
    await czekaj(1500);

    // ZOSTAJE: waga (dowolna reguła) oraz EAN/GTIN, ale TYLKO z regułą wstawiającą SKU
    const zostaje = r => {
      const n = nazwaParam(r);
      if (!n) return true;                                   // pusty wiersz – nie ruszamy
      if (wzorWaga().test(n)) return true;
      if (toEAN(n) && /\bSKU\b/i.test(regulaParam(r))) return true;
      return false;
    };
    const doKasacji = () => wiersze().filter(r => !zostaje(r));
    const wszystkie = wiersze().map(r => nazwaParam(r));
    const start = doKasacji().length;

    if (!kasuj) {
      wiersze().forEach(r => {
        dopisz('   ' + (zostaje(r) ? 'zostaje   ' : 'DO KASACJI') + ' · ' + nazwaParam(r) + '  ←  ' + regulaParam(r));
      });
      return { wszystkie: wszystkie.length, doKasacji: start, usuniete: 0 };
    }

    let usuniete = 0, blad = null;
    for (let g = 0; g < 60 && doKasacji().length; g++) {
      const r = doKasacji()[0], n = nazwaParam(r);
      r.scrollIntoView({ block: 'center' });
      await czekaj(300);
      const link = r.querySelector('td.del a');
      if (!link) { blad = 'brak przycisku kasowania przy „' + n + '”'; break; }
      link.click();
      const ok = await czekajNa(() => {
        const b = document.querySelector('#delete_modal button[data-tid="deleteRow"]');
        return b && widoczny(b) ? b : null;
      }, 6000);
      if (ok) { await czekaj(400); ok.click(); }
      const znikl = await czekajNa(() => !r.isConnected || !document.body.contains(r), 10000);
      await czekaj(700);
      if (znikl) { usuniete++; dopisz('   − ' + n); }
      else { blad = 'nie zniknął wiersz „' + n + '”'; break; }
    }
    return { wszystkie: wszystkie.length, doKasacji: start, usuniete, zostalo: doKasacji().length, blad };
  }

  /* ---------------- przebieg ---------------- */
  let pracuje = false;

  async function bieg() {
    if (pracuje) return;
    const s = czytaj();
    if (!s || s.pauza) return;
    pracuje = true;
    try {
      // 1) lista katalogów
      if (!s.lista) {
        if (!naStronie('/inventory_settings')) { dopisz('→ przechodzę na listę katalogów…'); return idz('/inventory_settings'); }
        const lista = await zbierzKatalogi();
        if (!lista.length) { dopisz('! nie widzę katalogów na /inventory_settings – zatrzymuję'); wyczysc(); rysuj(); return; }
        s.lista = lista; s.i = 0; s.suma = { usuniete: 0, doKasacji: 0, bledy: [] };
        pisz(s);
        dopisz('── ' + (s.tryb === 'kasuj' ? 'KASOWANIE' : 'PODGLĄD') + ': katalogów ' + lista.length + ' ──');
      }

      // 2) koniec?
      if (s.i >= s.lista.length) return koniec(s);

      // 3) właściwy katalog
      const kat = s.lista[s.i];
      if (!naStronie('/allegro_link_parameters') || !decodeURIComponent(location.search).includes('db|' + kat.id)) {
        return idz(adresParam(kat.id));
      }

      dopisz('(' + (s.i + 1) + '/' + s.lista.length + ') ' + kat.nazwa);
      const w = await obrobKatalog(s.tryb === 'kasuj');
      if (w.blad) { s.suma.bledy.push(kat.nazwa + ': ' + w.blad); dopisz('   ! ' + w.blad); }
      s.suma.usuniete += (w.usuniete || 0);
      s.suma.doKasacji += (w.doKasacji || 0);
      if (s.tryb !== 'kasuj' && w.doKasacji != null) dopisz('   = do kasacji ' + w.doKasacji + ' z ' + w.wszystkie);

      s.i++; pisz(s); rysuj();
      await czekaj(600);
      if (s.i >= s.lista.length) return koniec(s);
      idz(adresParam(s.lista[s.i].id));
    } finally { pracuje = false; }
  }

  function koniec(s) {
    const t = s.tryb === 'kasuj'
      ? 'usunięto ' + s.suma.usuniete + ' reguł w ' + s.lista.length + ' katalogach'
      : 'do usunięcia ' + s.suma.doKasacji + ' reguł w ' + s.lista.length + ' katalogach';
    dopisz('══ KONIEC – ' + t + (s.suma.bledy.length ? ' · błędów: ' + s.suma.bledy.length : '') + ' ══');
    s.suma.bledy.forEach(b => dopisz('   ! ' + b));
    powiadom(s.tryb === 'kasuj' ? 'Czyszczenie parametrów – koniec' : 'Podgląd parametrów – koniec',
      t + (s.suma.bledy.length ? '\nBłędy: ' + s.suma.bledy.length : ''), s.suma.bledy.length ? 4 : 3);
    wyczysc(); rysuj();
  }

  /* ---------------- panel ---------------- */
  function start(tryb) {
    const wzor = localStorage.getItem(L_WZOR) || 'waga';
    if (tryb === 'kasuj' && !confirm(
      'KASOWANIE we WSZYSTKICH katalogach Base.\n\n' +
      'ZOSTAJĄ tylko:\n' +
      '  • „' + wzor + '” (waga) – dowolna reguła\n' +
      '  • EAN ← Wstaw SKU\n\n' +
      'Cała reszta (Stan, Dostawa z Polski, SKU, EAN←Wstaw EAN, ISBN, ISSN…) zostanie usunięta.\n\n' +
      'Zrobiłeś najpierw Podgląd? Ruszamy?')) return;
    localStorage.setItem(L_LOG, '[]');
    pisz({ tryb, i: 0, lista: null, suma: { usuniete: 0, doKasacji: 0, bledy: [] }, start: Date.now() });
    rysuj(); bieg();
  }

  function rysuj() {
    const s = czytaj();
    let box = document.getElementById('czp-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'czp-box';
      box.style.cssText = 'position:fixed;top:70px;right:10px;z-index:2147483000;width:420px;background:#14181d;color:#e8eaed;' +
        'font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;border:1px solid #39414a;border-radius:10px;padding:9px;' +
        'box-shadow:0 10px 30px rgba(0,0,0,.5)';
      document.body.appendChild(box);
    }
    const post = s && s.lista ? ' · ' + s.i + '/' + s.lista.length : '';
    const b = (id, t, c) => '<button id="' + id + '" style="background:' + c + ';color:#fff;border:0;border-radius:6px;' +
      'padding:5px 8px;margin:0 4px 4px 0;cursor:pointer;font:600 11px ui-monospace,monospace">' + t + '</button>';
    const automap = localStorage.getItem('autoCyklEtap');
    box.innerHTML =
      '<div style="font-weight:700;margin-bottom:5px">🧹 Czyszczenie parametrów' + post + '</div>' +
      (automap ? '<div style="background:#5d1a1a;padding:5px 7px;border-radius:5px;margin-bottom:6px">⚠️ AutoMap jest w cyklu (' + automap + ') – zatrzymaj go, zanim ruszysz.</div>' : '') +
      '<div style="margin-bottom:6px;opacity:.8">zostaje: <b>EAN ← Wstaw SKU</b> + wzorzec wagi: <input id="czp-wzor" value="' +
        (localStorage.getItem(L_WZOR) || 'waga').replace(/"/g, '&quot;') +
        '" style="width:120px;background:#0c0f12;color:#e8eaed;border:1px solid #39414a;border-radius:4px;padding:2px 5px"></div>' +
      '<div>' +
        (s ? b('czp-pauza', s.pauza ? '▶ Wznów' : '⏸ Pauza', '#ef6c00') + b('czp-stop', '⏹ Stop', '#c62828')
           : b('czp-podglad', '🔍 Podgląd', '#2e7d32') + b('czp-kasuj', '🧹 Kasuj', '#c62828')) +
        b('czp-log-btn', '🧽 Wyczyść log', '#455a64') + b('czp-ukryj', '✕', '#37474f') +
      '</div>' +
      '<pre id="czp-log" style="max-height:230px;overflow:auto;background:#0b0e11;padding:7px;border-radius:6px;' +
        'margin:6px 0 0;white-space:pre-wrap"></pre>';

    const logEl = box.querySelector('#czp-log');
    logEl.textContent = logLista().join('\n');
    logEl.scrollTop = logEl.scrollHeight;

    const w = box.querySelector('#czp-wzor');
    w.onchange = () => localStorage.setItem(L_WZOR, w.value.trim() || 'waga');
    const on = (id, f) => { const e = box.querySelector('#' + id); if (e) e.onclick = f; };
    on('czp-podglad', () => start('podglad'));
    on('czp-kasuj', () => start('kasuj'));
    on('czp-pauza', () => { const x = czytaj(); if (!x) return; x.pauza = !x.pauza; pisz(x); dopisz(x.pauza ? '⏸ pauza' : '▶ wznowione'); rysuj(); if (!x.pauza) bieg(); });
    on('czp-stop', () => { wyczysc(); dopisz('⏹ zatrzymane'); rysuj(); });
    on('czp-log-btn', () => { localStorage.setItem(L_LOG, '[]'); rysuj(); });
    on('czp-ukryj', () => box.remove());
  }

  rysuj();
  if (czytaj()) setTimeout(bieg, 2500);
})();
