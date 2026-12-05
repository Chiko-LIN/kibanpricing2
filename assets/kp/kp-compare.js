(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = KP.esc, base = KP.base || '', T = KP.t;
  var SEP = KP.lang === 'en' ? ' · ' : '・';
  function tpl(str, o) { return String(str).replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  var q = {}, demo = false, gen = 0;
  function readQuery() { q = {}; new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; }); demo = q.demo === '1'; }
  readQuery();

  var rows = {};          // key -> {v, data, pcb, car}
  var failed = [];        // {v, msg}
  var pending = [];       // vendors still waiting
  var expected = 0, timers = [], pollT = null, finished = false;
  var raw = {};           // vendor name -> backend data, kept so a finished search can be cached

  // ---------- result cache (sessionStorage) ----------
  // Reloading, going back or reopening a shared link with the same spec reuses the last result
  // instead of making the backend query every manufacturer again.
  var CACHE_TTL = 30 * 60e3, CACHE_PREFIX = 'kp_q:';
  function cacheKey() { return CACHE_PREFIX + JSON.stringify(toParams()); }
  function cacheGet() {
    try {
      var c = JSON.parse(sessionStorage.getItem(cacheKey()) || 'null');
      return c && Date.now() - c.at < CACHE_TTL && c.quotes ? c.quotes : null;
    } catch (e) { return null; }
  }
  function cachePut() {
    if (demo || !Object.keys(rows).length) return;
    try { sessionStorage.setItem(cacheKey(), JSON.stringify({ at: Date.now(), quotes: raw })); } catch (e) {}
  }

  // ---------- helpers ----------
  function maxNum(s) {
    var m = String(s == null ? '' : s).match(/\d+(\.\d+)?/g);
    return m ? Math.max.apply(null, m.map(parseFloat)) : null;
  }
  function addBiz(n) {
    var d = new Date(), left = Math.ceil(n);
    while (left > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) left--; }
    return d;
  }
  function fmtDate(d) {
    if (KP.lang === 'en') return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + '日月火水木金土'[d.getDay()] + ')';
  }
  function num(x) { var n = parseFloat(x); return isFinite(n) ? n : null; }
  function qtyN() { return Math.max(1, parseInt(q.qty, 10) || 1); }

  function calc(r) {
    var p = r.pcb, c = r.car;
    var price = num(p && p.price_usd), ship = c ? num(c.money) : null;
    var total = price == null ? null : price + (ship || 0);
    var pd = maxNum(p && p.delivery_days), cd = c ? maxNum(c.days) : null;
    var days = pd == null ? null : pd + (cd || 0);
    return { price: price, ship: ship, total: total, unit: total == null ? null : total / qtyN(), days: days, hasShip: !!c };
  }
  function pickCheapest(list, f) {
    var bi = -1, bv = Infinity;
    list.forEach(function (x, i) { var v = f(x); if (v != null && v < bv) { bv = v; bi = i; } });
    return bi < 0 ? 0 : bi;
  }

  // ---------- spec / form ----------
  function specText() {
    var u = q.unit === 'inch' ? 'inch' : 'mm';
    var c = T.colors[q.color || 'Green'] || '';
    var bits = [tpl(T.spec_layers, { n: q.layer || 2 }), (q.length || '') + '×' + (q.width || '') + u, tpl(T.spec_qty, { n: qtyN() }), (q.thickness || '1.6') + 'mm'];
    if (q.color) bits.push(c);
    if (q.surface_finish) bits.push(q.surface_finish);
    return bits.join(SEP);
  }
  function toParams() {
    var k = q.unit === 'inch' ? 25.4 : 1;
    return {
      thickness: parseFloat(q.thickness || '1.6'),
      qty: qtyN(),
      length: Math.round(parseFloat(q.length) * k * 100) / 100,
      width: Math.round(parseFloat(q.width) * k * 100) / 100,
      layer: parseInt(q.layer || '2', 10),
      outer_cu: q.outer_cu || '1',
      color: q.color || 'Green',
      surface_finish: q.surface_finish || 'HASL Lead Free',
      line_weight: q.line_weight || '6/6mil'
    };
  }
  function valid() {
    return parseFloat(q.length) > 0 && parseFloat(q.width) > 0 && parseInt(q.qty, 10) > 0;
  }

  // ---------- render ----------
  function sorted() {
    var mode = (document.querySelector('input[name=sort]:checked') || {}).value || 'total';
    var maxd = parseInt($('maxdays').value, 10) || 0;
    var list = Object.keys(rows).map(function (k) { var r = rows[k]; r.c = calc(r); return r; });
    list = list.filter(function (r) { return r.c.total != null && (!maxd || r.c.days == null || r.c.days <= maxd); });
    var key = { total: 'total', days: 'days', unit: 'unit' }[mode];
    list.sort(function (a, b) {
      var x = a.c[key], y = b.c[key];
      if (x == null) return 1; if (y == null) return -1;
      return x - y || (a.c.total - b.c.total);
    });
    return list;
  }

  function badges(list) {
    var cheap = null, fast = null, val = null, cv = Infinity, fv = Infinity, vv = Infinity;
    list.forEach(function (r) {
      if (r.c.total < cv) { cv = r.c.total; cheap = r; }
      if (r.c.days != null && r.c.days < fv) { fv = r.c.days; fast = r; }
    });
    list.forEach(function (r) {
      if (r === cheap || r === fast || r.c.days == null) return;
      var s = r.c.total * r.c.days; if (s < vv) { vv = s; val = r; }
    });
    return { cheap: cheap, fast: fast, val: val };
  }

  var errored = false;   // a fatal error is on screen: keep it instead of the empty-state message
  function render() {
    if (errored) return;
    var list = sorted(), b = list.length > 1 ? badges(list) : { cheap: list[0] || null };
    var focus = document.activeElement && document.activeElement.getAttribute('data-k');
    var h = list.map(function (r) {
      var v = r.v, c = r.c, tags = '';
      if (b.cheap === r) tags += '<span class="badge badge--cheap">' + esc(T.cheap) + '</span>';
      if (b.fast === r) tags += '<span class="badge badge--fast">' + esc(T.fast) + '</span>';
      if (b.val === r) tags += '<span class="badge badge--value">' + esc(T.value) + '</span>';
      if (v.sponsored) tags += '<span class="badge badge--pr">' + esc(T.pr) + '</span>';
      var key = esc(v.name);
      var pcbOpts = (r.data.PCB || []).map(function (p, i) {
        return '<option value="' + i + '"' + (i === r.pi ? ' selected' : '') + '>' + esc(p.type || T.demo_std) + SEP + KP.fmtMoney(p.price_usd) + '</option>';
      }).join('');
      var cars = (r.data.logistic && r.data.logistic.carriers) || [];
      var carOpts = cars.map(function (x, i) {
        return '<option value="' + i + '"' + (i === r.ci ? ' selected' : '') + '>' + esc(x.name || T.ship_default) + SEP + KP.fmtMoney(x.money) + '</option>';
      }).join('');
      var go = v.slug ? KP.goUrl(v.slug) : null;
      return '<article class="q-row' + (b.cheap === r ? ' best' : '') + '">' +
        '<div class="q-vendor"><span class="mono" style="background:' + esc(v.color) + '">' + esc(String(v.name).charAt(0)) + '</span><div><b>' + esc(v.name) + '</b>' +
        '<span class="s">' + esc((KP.lang === 'en' ? [v.country_en, v.city_en] : [v.country, v.city]).filter(Boolean).join(KP.lang === 'en' ? ', ' : SEP)) + (v.japanese_site ? (KP.lang === 'en' ? ', ' : SEP) + esc(T.jp_site) : '') + '</span>' +
        (tags ? '<div class="badges">' + tags + '</div>' : '') + '</div></div>' +
        '<div class="q-opts"><div><label>' + esc(T.pcb_opt) + '</label><select data-k="p:' + key + '">' + pcbOpts + '</select></div>' +
        (cars.length ? '<div><label>' + esc(T.ship_opt) + '</label><select data-k="c:' + key + '">' + carOpts + '</select></div>' : '<div class="q-sub">' + esc(T.ship_later) + '</div>') + '</div>' +
        '<div class="q-price"><div class="q-total">' + KP.fmtMoney(c.total) + '</div>' +
        '<div class="q-sub">' + esc(c.hasShip ? T.with_ship : T.without_ship) + ' · ' + esc(T.unit_price) + ' ' + KP.fmtMoney(c.unit) + '</div>' +
        '<div class="q-sub">' + esc(c.days != null ? tpl(T.eta, { n: c.days, date: fmtDate(addBiz(c.days)) }) : T.eta_unknown) + '</div>' +
        (go ? '<a class="btn btn--sm" href="' + go + '" target="_blank" rel="nofollow noopener noreferrer" data-vendor="' + esc(v.slug) + '" data-total="' + c.total + '">' + esc(T.order) + '</a>' : '') +
        '</div></article>';
    }).join('');
    var sk = pending.map(function () { return '<div class="skeleton" aria-hidden="true"></div>'; }).join('');
    $('results').innerHTML = h + sk;
    if (!h && !sk && finished) $('results').innerHTML = '<div class="notice">' + esc(T.none_match) + '</div>';

    $('failed').hidden = failed.length === 0;
    $('failed-sum').textContent = tpl(T.failed_sum, { n: failed.length });
    $('failed-list').innerHTML = failed.map(function (f) { return '<li><b>' + esc(f.v.name) + '</b>: ' + esc(f.msg) + (f.v.slug && finished && !demo && retries < MAX_RETRIES ? ' <button class="btn btn--sm btn--ghost" type="button" data-retry="' + esc(f.v.slug) + '">' + esc(T.retry) + '</button>' : '') + '</li>'; }).join('');
    $('filters').hidden = Object.keys(rows).length === 0;
    var done = expected - pending.length;
    $('progress').hidden = finished;
    $('progress-text').textContent = tpl(T.progress, { done: done, total: expected });
    $('progress-bar').style.width = (expected ? done / expected * 100 : 0) + '%';
    if (focus) { var f = document.querySelector('[data-k="' + focus.replace(/"/g, '\\"') + '"]'); if (f) f.focus(); }
  }

  function rateNote() {
    var el = $('rate-note');
    if (KP.currency !== 'JPY') { el.textContent = ''; return; }
    el.textContent = ' ' + tpl(T.rate, { rate: Math.round(KP.rate * 100) / 100 }) + (KP.rateInfo.fallback ? T.rate_approx : '');
  }

  // ---------- data intake ----------
  function ingest(name, data) {
    var v = KP.vendorFor(name);
    raw[name] = data;
    pending = pending.filter(function (p) { return p.slug !== v.slug; });
    var hasPcb = Array.isArray(data.PCB) && data.PCB.length > 0;
    var cars = data.logistic && data.logistic.carriers;
    var hasCars = Array.isArray(cars) && cars.length > 0;
    failed = failed.filter(function (f) { return f.v.name !== v.name; });
    delete rows[v.name];
    if (!hasPcb) { failed.push({ v: v, msg: data.error || T.no_quote }); return; }
    var r = { v: v, data: data };
    r.pi = pickCheapest(data.PCB, function (p) { return num(p.price_usd); });
    r.ci = hasCars ? pickCheapest(cars, function (x) { return num(x.money); }) : 0;
    Object.defineProperty(r, 'pcb', { get: function () { return data.PCB[r.pi]; } });
    Object.defineProperty(r, 'car', { get: function () { return hasCars ? cars[r.ci] : null; } });
    rows[v.name] = r;
  }
  // Disable the submit button while a search runs, so double clicks can't start two backend searches.
  function setBusy(on) {
    var f = $('quote-form'), b = f && f.querySelector('button[type=submit]');
    if (b) b.disabled = !!on;
  }
  function finish() {
    finished = true; setBusy(false);
    pending.forEach(function (v) { failed.push({ v: v, msg: T.no_answer }); });
    pending = [];
    cachePut();
    render();
    if (window.kpTrack) kpTrack('quote_result_view', { count: Object.keys(rows).length });
  }
  function showError(msg) {
    errored = true; finished = true; pending = []; setBusy(false);
    $('progress').hidden = true;
    $('results').innerHTML = '<div class="notice err"><p>' + esc(msg) + '</p><button class="btn btn--sm" type="button" id="retry">' + esc(T.retry) + '</button></div>';
    var rt = $('retry'); if (rt) rt.addEventListener('click', function () { run(); });
  }

  // ---------- real backend ----------
  function start(only) {
    var g = gen;
    fetch(base + '/api/get-quotes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ params: toParams() }) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.status === 503) throw new Error(T.err_503);
          if (r.status === 429) throw new Error(T.err_429);
          if (!r.ok) throw new Error(d.error || T.err_generic);
          if (!d.request_id) throw new Error(T.err_noid);
          return d.request_id;
        });
      })
      .then(function (id) { if (g === gen) poll(id, g, only); })
      .catch(function (e) { if (g === gen) showError(e.message || T.err_generic); });
  }
  // Polls with a growing gap (2.5 s -> 6 s), still giving up after about 90 s.
  // Most vendors answer within the first seconds, so later polls are spaced out to cut backend reads.
  function poll(id, g, only) {
    var t0 = Date.now(), delay = 2500;
    function next() { pollT = setTimeout(tick, delay); delay = Math.min(6000, delay + 500); }
    function tick() {
      if (g !== gen) return;
      if (Date.now() - t0 > 90000) { showError(T.err_slow); return; }
      fetch(base + '/api/quotes?request_id=' + encodeURIComponent(id))
        .then(function (r) { if (r.status === 429) { var e = new Error('rl'); e.rl = true; throw e; } if (!r.ok) throw new Error('poll'); return r.json(); })
        .then(function (d) {
          if (g !== gen) return;
          if (d.status === 'failed' || d.status === 'error') { showError(T.err_generic); return; }
          if (d.quotes && typeof d.quotes === 'object') Object.keys(d.quotes).forEach(function (k) { if (d.quotes[k] && (!only || KP.vendorFor(k).slug === only)) ingest(k, d.quotes[k]); });
          if (d.status === 'completed') finish(); else { render(); next(); }
        })
        .catch(function (e) { if (g !== gen) return; showError(e && e.rl ? T.err_429 : T.err_poll); });
    }
    next();
  }

  // ---------- demo ----------
  function demoData() {
    var base = { jlcpcb: 2.0, pcbway: 5.0, pcbgogo: 3.6, elecrow: 4.4, pcbcart: 14.0 };
    var mult = (parseInt(q.layer || '2', 10) > 2 ? 3 : 1) * Math.max(1, qtyN() / 10);
    var out = {}, i = 0;
    Object.keys(base).forEach(function (k) {
      var vd = KP.vendorFor(k), p = base[k] * mult;
      if (k === 'pcbcart') { out[vd.name] = { PCB: [], error: T.demo_err }; return; }
      out[vd.name] = {
        PCB: [{ type: T.demo_std, price_usd: p.toFixed(2), delivery_days: 3 + (i % 3) }, { type: T.demo_rush, price_usd: (p * 1.8).toFixed(2), delivery_days: 2 }],
        logistic: { carriers: [{ name: 'Economy', money: (6 + i).toFixed(2), days: '8-12 business days' }, { name: 'DHL', money: (18 + i * 2).toFixed(2), days: '3-5 business days' }] }
      };
      i++;
    });
    return out;
  }
  function runDemo() {
    $('demo-banner').hidden = false;
    var d = demoData();
    Object.keys(d).forEach(function (name, i) {
      timers.push(setTimeout(function () { ingest(name, d[name]); if (!pending.length) finish(); else render(); }, 400 + i * 350));
    });
  }

  // ---------- retry one vendor ----------
  var retries = 0, MAX_RETRIES = 2; // each retry still makes the backend run a search, so cap them per search
  function retryVendor(slug) {
    if (!finished || retries >= MAX_RETRIES) return;
    retries++;
    var f = failed.filter(function (x) { return x.v.slug === slug; })[0];
    if (!f) return;
    failed = failed.filter(function (x) { return x !== f; });
    pending = [f.v]; expected = 1; finished = false; setBusy(true);
    render();
    start(slug);
  }

  // ---------- run ----------
  function run() {
    gen++;
    timers.forEach(clearTimeout); timers = []; clearTimeout(pollT); setBusy(false);
    rows = {}; raw = {}; failed = []; finished = false; errored = false;
    var sec = $('results-section'); if (sec) sec.hidden = false;
    if ($('spec')) $('spec').textContent = valid() ? specText() : '';
    $('demo-banner').hidden = true;
    var md = $('maxdays'); if (md) md.value = Array.prototype.some.call(md.options, function (o) { return o.value === q.max_days; }) ? q.max_days : '0';
    if (!valid()) {
      if ($('edit-panel')) $('edit-panel').hidden = false;
      $('filters').hidden = true; $('progress').hidden = true; $('failed').hidden = true;
      $('results').innerHTML = '<div class="notice">' + esc(T.need_input) + '</div>';
      return;
    }
    pending = (KP.vendors || []).filter(function (v) { return v.quoting; });
    expected = pending.length;
    render(); rateNote();
    if (demo) { runDemo(); return; }
    retries = 0;
    var cached = cacheGet();
    if (cached) { Object.keys(cached).forEach(function (k) { ingest(k, cached[k]); }); finish(); return; }
    setBusy(true);
    start();
  }

  // ---------- init ----------
  document.addEventListener('DOMContentLoaded', function () {
    var form = $('quote-form');
    var onCompare = !!$('edit-btn');
    if (KP.fillForm) KP.fillForm(q);
    if ($('edit-btn')) $('edit-btn').addEventListener('click', function () {
      var p = $('edit-panel'); p.hidden = !p.hidden; this.setAttribute('aria-expanded', String(!p.hidden));
    });
    if ($('copy-btn')) $('copy-btn').addEventListener('click', function () {
      var b = this, ok = function () { b.textContent = T.copied; setTimeout(function () { b.textContent = T.copy; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(ok, ok); else ok();
    });
    document.querySelectorAll('input[name=sort]').forEach(function (r) { r.addEventListener('change', render); });
    $('maxdays').addEventListener('change', render);
    $('results').addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-k'); if (!k) return;
      var r = rows[k.slice(2)]; if (!r) return;
      if (k.charAt(0) === 'p') r.pi = +e.target.value; else r.ci = +e.target.value;
      render();
    });
    $('results').addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-vendor]');
      if (a && window.kpTrack) kpTrack('vendor_click', { vendor: a.getAttribute('data-vendor'), total_usd: a.getAttribute('data-total') });
    });
    $('failed-list').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-retry]');
      if (b) retryVendor(b.getAttribute('data-retry'));
    });
    document.addEventListener('kp:currency', function () { rateNote(); render(); });
    KP.getRate(); // 為替レート取得（完了すると kp:currency が発火して再描画される）

    // 異常に大きい寸法の確認（単位の入力ミス対策）
    var warn = $('size-warn');
    function hideWarn() { if (warn) warn.hidden = true; }
    function oversize(f) {
      if (!warn) return false;
      var k = (f.elements.namedItem('unit').value === 'inch') ? 25.4 : 1;
      var l = parseFloat(f.elements.namedItem('length').value) * k, w = parseFloat(f.elements.namedItem('width').value) * k;
      if (!(Math.max(l, w) > 500)) { hideWarn(); return false; }
      var size = f.elements.namedItem('length').value + ' × ' + f.elements.namedItem('width').value + ' ' + f.elements.namedItem('unit').value;
      warn.querySelector('p').textContent = warn.getAttribute('data-tpl').replace('{size}', size);
      warn.hidden = false; warn.scrollIntoView({ block: 'nearest' });
      return true;
    }
    if (warn && form) {
      $('size-yes').addEventListener('click', function () { form.setAttribute('data-ok', '1'); hideWarn(); form.requestSubmit(); });
      $('size-no').addEventListener('click', function () { hideWarn(); form.elements.namedItem('length').focus(); });
      ['length', 'width'].forEach(function (n) { form.elements.namedItem(n).addEventListener('input', hideWarn); });
      form.querySelectorAll('input[name=unit]').forEach(function (r) { r.addEventListener('change', hideWarn); });
    }

    // フォーム送信：ページ遷移せず、同じページの下に結果を表示（URLは共有できるよう更新）
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (oversize(form) && form.getAttribute('data-ok') !== '1') return;
      form.removeAttribute('data-ok');
      var fd = new FormData(form), u = new URLSearchParams();
      fd.forEach(function (v, k) { u.set(k, v); });
      if (demo) u.set('demo', '1');
      history.replaceState(null, '', location.pathname + '?' + u.toString());
      readQuery();
      if (KP.syncLangLinks) KP.syncLangLinks();
      run();
      if (onCompare && $('edit-panel')) { $('edit-panel').hidden = true; $('edit-btn').setAttribute('aria-expanded', 'false'); }
      var sec = $('results-section') || $('results');
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, true);

    // Crawlers that run JS (and headless browsers) would otherwise trigger a full backend search
    // for every /compare?... URL they visit. They get the form only; a real click still works.
    var isBot = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(navigator.userAgent || '');
    if ((onCompare || valid()) && !(isBot && valid())) run();
  });
})();
