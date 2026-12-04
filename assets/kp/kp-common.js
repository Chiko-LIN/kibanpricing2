(function () {
  var KP = window.KP = window.KP || {};

  KP.esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  // ---- currency ----
  KP.currency = (function () {
    try { return localStorage.getItem('kp_currency') || KP.defaultCurrency || 'JPY'; } catch (e) { return KP.defaultCurrency || 'JPY'; }
  })();
  KP.rate = KP.fallbackRate || 150;
  KP.rateInfo = { fallback: true, at: null };

  KP.getRate = function () {
    if (KP._ratePromise) return KP._ratePromise;
    KP._ratePromise = fetch((KP.base || '') + '/api/exchange-rate?from=USD&to=JPY')
      .then(function (r) { if (!r.ok) throw new Error('rate'); return r.json(); })
      .then(function (d) {
        if (d && d.rate > 0) {
          KP.rate = d.rate;
          KP.rateInfo = { fallback: !!d.fallback, at: new Date() };
        }
        return KP.rate;
      })
      .catch(function () { return KP.rate; })
      .then(function (r) { document.dispatchEvent(new CustomEvent('kp:currency', { detail: KP.currency })); return r; });
    return KP._ratePromise;
  };

  KP.fmtMoney = function (usd) {
    var n = parseFloat(usd);
    if (!isFinite(n)) return '—';
    if (KP.currency === 'JPY') return '¥' + Math.round(n * KP.rate).toLocaleString(KP.lang === 'en' ? 'en-US' : 'ja-JP');
    return '$' + n.toFixed(2);
  };

  function syncSwitch() {
    document.querySelectorAll('[data-currency]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-currency') === KP.currency ? 'true' : 'false');
    });
  }
  KP.setCurrency = function (c) {
    KP.currency = c;
    try { localStorage.setItem('kp_currency', c); } catch (e) {}
    syncSwitch();
    document.dispatchEvent(new CustomEvent('kp:currency', { detail: c }));
  };

  // ---- vendors ----
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  KP.vendorFor = function (name) {
    var n = norm(name), list = KP.vendors || [];
    for (var i = 0; i < list.length; i++) {
      var v = list[i], keys = [v.slug, v.name].concat(v.aliases || []);
      for (var j = 0; j < keys.length; j++) if (norm(keys[j]) === n) return v;
    }
    return { name: name, slug: null, color: '#6b7a83', country: '', city: '', sponsored: false };
  };
  KP.goUrl = function (slug) { return (KP.base || '') + '/go/?v=' + encodeURIComponent(slug); };

  KP.syncLangLinks = function () {
    document.querySelectorAll('a[data-keep-query]').forEach(function (a) {
      if (!a.hasAttribute('data-base')) a.setAttribute('data-base', a.getAttribute('href'));
      a.href = a.getAttribute('data-base') + location.search;
    });
  };

  // ---- init ----
  document.addEventListener('DOMContentLoaded', function () {
    var t = document.querySelector('[data-nav-toggle]'), nav = document.getElementById('site-nav');
    if (t && nav) t.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      t.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('[data-currency]').forEach(function (b) {
      b.addEventListener('click', function () { KP.setCurrency(b.getAttribute('data-currency')); });
    });
    syncSwitch();
    // 言語切り替えリンクに現在の検索条件を引き継ぐ
    KP.syncLangLinks();
  });
})();
