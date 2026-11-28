/* Google Analytics 4 behind a cookie-consent banner (ES / EN / DE).
   Nothing is sent to Google, and no gtag script is even loaded, until the
   visitor presses "Accept". The choice is remembered in localStorage.
   Self-contained on purpose: it also runs on links.html, which doesn't load
   i18n.js. To change the Analytics property, edit GA_ID below. */
(function () {
  var GA_ID = 'G-H2GX3RMRF7';
  var KEY = 'ar_consent';          // 'granted' | 'denied'
  var LANG_KEY = 'ar_lang';        // same key i18n.js uses

  var TEXT = {
    es: { msg: 'Usamos cookies de Google Analytics para entender cómo se usa el sitio. ¿Las aceptas?', yes: 'Aceptar', no: 'Rechazar' },
    en: { msg: 'We use Google Analytics cookies to understand how the site is used. Do you accept them?', yes: 'Accept', no: 'Decline' },
    de: { msg: 'Wir verwenden Google-Analytics-Cookies, um zu verstehen, wie die Website genutzt wird. Stimmst du zu?', yes: 'Akzeptieren', no: 'Ablehnen' }
  };

  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function lang() {
    var l = read(LANG_KEY) || (navigator.language || 'es').slice(0, 2).toLowerCase();
    return TEXT[l] ? l : 'es';
  }

  var loaded = false;
  function loadAnalytics() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);

    // mailto: isn't covered by GA's enhanced measurement.
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
      if (a) window.gtag('event', 'email_click', { link_url: a.getAttribute('href') });
    });
  }

  function injectStyles() {
    var st = document.createElement('style');
    st.textContent =
      '.consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:2000;max-width:560px;margin:0 auto;' +
      'display:flex;gap:16px;align-items:center;flex-wrap:wrap;justify-content:space-between;' +
      'background:rgba(15,15,15,.96);color:#F5F3EE;border:1px solid rgba(245,243,238,.2);border-radius:12px;' +
      'padding:14px 16px;font:400 13px/1.4 Grift,system-ui,sans-serif;backdrop-filter:blur(8px)}' +
      '.consent p{margin:0;flex:1 1 260px}' +
      '.consent__btns{display:flex;gap:8px}' +
      '.consent button{font:inherit;font-weight:500;cursor:pointer;border-radius:999px;padding:8px 16px;' +
      'border:1px solid rgba(245,243,238,.35);background:transparent;color:#F5F3EE}' +
      '.consent button[data-yes]{background:#F5F3EE;color:#000;border-color:#F5F3EE}' +
      '.consent button:hover{opacity:.85}' +
      '.consent button:focus-visible{outline:2px solid #F5F3EE;outline-offset:2px}';
    document.head.appendChild(st);
  }

  var box = null;
  function render() {
    if (!box) return;
    var t = TEXT[lang()];
    box.querySelector('p').textContent = t.msg;
    box.querySelector('[data-yes]').textContent = t.yes;
    box.querySelector('[data-no]').textContent = t.no;
  }

  function decide(value) {
    write(KEY, value);
    if (box) { box.remove(); box = null; }
    if (value === 'granted') loadAnalytics();
  }

  function showBanner() {
    injectStyles();
    box = document.createElement('div');
    box.className = 'consent';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookies');
    box.innerHTML = '<p></p><div class="consent__btns"><button type="button" data-no></button><button type="button" data-yes></button></div>';
    box.querySelector('[data-yes]').addEventListener('click', function () { decide('granted'); });
    box.querySelector('[data-no]').addEventListener('click', function () { decide('denied'); });
    document.body.appendChild(box);
    render();
    // The language switcher stores the new language on click; re-read it.
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.lang-switch button')) setTimeout(render, 0);
    });
  }

  // Lets a "Cookies" link elsewhere reopen the choice: <a data-cookie-settings>
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (!el) return;
    e.preventDefault();
    try { localStorage.removeItem(KEY); } catch (err) {}
    if (!box) showBanner();
  });

  function init() {
    var saved = read(KEY);
    if (saved === 'granted') loadAnalytics();
    else if (saved !== 'denied') showBanner();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
