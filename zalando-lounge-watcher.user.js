// ==UserScript==
// @name         Zalando Lounge - czujnik rozmiaru
// @namespace    local.zalando.watcher
// @version      1.0
// @description  Odświeża stronę produktu, wykrywa dostępny rozmiar i alarmuje (dźwięk, powiadomienie, ntfy). Opcjonalnie sam klika rozmiar i "Dodaj do koszyka".
// @match        https://www.zalando-lounge.pl/campaigns/*/articles/*
// @grant        GM_xmlhttpRequest
// @connect      ntfy.sh
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // ===================== USTAWIENIA =====================
  const SIZE = '40';             // szukany rozmiar
  const MIN_SEC = 8;             // minimalny odstęp między odświeżeniami (s)
  const MAX_SEC = 15;            // maksymalny odstęp (s); losowość zmniejsza ryzyko blokady
  const AUTO_ADD_TO_CART = true; // true = sam kliknie rozmiar i "Dodaj do koszyka"
  const NTFY_TOPIC = '';         // np. 'moje-buty-40-xyz123' (wymyśl trudną nazwę); puste = wyłączone
  const DEBUG = true;            // loguje w konsoli (F12) co znalazł
  // =======================================================

  const KEY = 'zlw_enabled';
  const enabled = () => localStorage.getItem(KEY) !== '0';

  const log = (...a) => DEBUG && console.log('[ZLW]', ...a);
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

  // --- panel ON/OFF ---
  const panel = document.createElement('div');
  panel.style.cssText =
    'position:fixed;z-index:999999;bottom:12px;right:12px;background:#111;color:#fff;' +
    'padding:8px 12px;border-radius:8px;font:13px sans-serif;cursor:pointer;opacity:.9';
  const refreshPanel = (txt) => {
    panel.textContent = (enabled() ? '🟢 Czujnik ON' : '⚪ Czujnik OFF') + (txt ? ' – ' + txt : '') + ' (klik = przełącz)';
  };
  panel.onclick = () => {
    localStorage.setItem(KEY, enabled() ? '0' : '1');
    location.reload();
  };
  document.body.appendChild(panel);
  refreshPanel();

  if (!enabled()) return;

  // --- szukanie rozmiaru ---
  const looksUnavailable = (el) => {
    let n = el;
    for (let i = 0; i < 3 && n; i++, n = n.parentElement) {
      if (n.disabled || n.getAttribute('aria-disabled') === 'true') return true;
      const cls = (n.className && n.className.toString().toLowerCase()) || '';
      if (/(disabled|soldout|sold-out|unavailable|reserved|inactive)/.test(cls)) return true;
      const t = norm(n.textContent).toLowerCase();
      if (/zarezerwowan|wyprzedan|niedostępn|brak/.test(t) && t.length < 80) return true;
    }
    return false;
  };

  const sizeRe = new RegExp('^(eu\\s*)?' + SIZE + '(\\s*\\(.*\\))?$', 'i');

  function findSizeElement() {
    const nodes = document.querySelectorAll('button, [role="button"], [role="radio"], label, li, div, span');
    const hits = [];
    for (const el of nodes) {
      // bierzemy elementy, których własny tekst to dokładnie "40" (lub "EU 40")
      const own = norm(el.childElementCount === 0 ? el.textContent : '');
      if (own && sizeRe.test(own)) hits.push(el);
    }
    return hits;
  }

  function clickable(el) {
    return el.closest('button, [role="button"], [role="radio"], label, li') || el;
  }

  function findAddToCart() {
    return [...document.querySelectorAll('button, [role="button"], a')].find((b) =>
      /dodaj do koszyka|do koszyka/i.test(norm(b.textContent)) && !b.disabled
    );
  }

  // --- alarm ---
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      let t = ctx.currentTime;
      for (let i = 0; i < 8; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.value = i % 2 ? 880 : 1175;
        o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.3, t);
        o.start(t); o.stop(t + 0.25);
        t += 0.3;
      }
    } catch (e) { log('beep error', e); }
  }

  function notify(msg) {
    beep();
    document.title = '🔥 ROZMIAR ' + SIZE + '! ' + document.title;
    try {
      if (Notification.permission === 'granted') new Notification('Zalando Lounge', { body: msg });
      else if (Notification.permission !== 'denied') Notification.requestPermission().then((p) => p === 'granted' && new Notification('Zalando Lounge', { body: msg }));
    } catch (e) {}
    if (NTFY_TOPIC && typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({
        method: 'POST',
        url: 'https://ntfy.sh/' + encodeURIComponent(NTFY_TOPIC),
        data: msg + ' ' + location.href,
        headers: { Title: 'Zalando Lounge', Priority: 'urgent', Tags: 'shoe' },
      });
    }
  }

  // --- główna logika ---
  function check() {
    const hits = findSizeElement();
    log('trafienia dla rozmiaru ' + SIZE + ':', hits.length);
    const available = hits.map(clickable).find((el) => !looksUnavailable(el));

    if (available) {
      refreshPanel('ZNALEZIONO ' + SIZE + '!');
      panel.style.background = '#0a7d2c';
      notify('Rozmiar ' + SIZE + ' wygląda na dostępny!');
      if (AUTO_ADD_TO_CART) {
        available.click();
        setTimeout(() => {
          const add = findAddToCart();
          log('przycisk koszyka:', add);
          if (add) add.click();
        }, 400);
      }
      return; // nie odświeżamy dalej
    }
    scheduleReload();
  }

  function scheduleReload() {
    const s = MIN_SEC + Math.random() * (MAX_SEC - MIN_SEC);
    let left = Math.round(s);
    refreshPanel('odśw. za ' + left + ' s');
    const iv = setInterval(() => {
      left--;
      refreshPanel('odśw. za ' + left + ' s');
      if (left <= 0) { clearInterval(iv); location.reload(); }
    }, 1000);
  }

  // daj stronie chwilę na wyrenderowanie rozmiarów (SPA)
  setTimeout(check, 2500);
})();
