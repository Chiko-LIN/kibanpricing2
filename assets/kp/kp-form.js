(function () {
  var form = document.getElementById('quote-form');
  if (!form) return;
  var lenI = form.elements.namedItem('length'), widI = form.elements.namedItem('width'), qty = form.elements.namedItem('qty');

  // 単位切り替え時に数値を換算
  var lastUnit = 'mm';
  form.querySelectorAll('input[name=unit]').forEach(function (r) {
    r.addEventListener('change', function () {
      if (!r.checked || r.value === lastUnit) return;
      var k = r.value === 'inch' ? 1 / 25.4 : 25.4, d = r.value === 'inch' ? 2 : 1;
      [lenI, widI].forEach(function (i) { var v = parseFloat(i.value); if (isFinite(v)) i.value = (v * k).toFixed(d).replace(/\.0+$/, ''); });
      lastUnit = r.value;
    });
  });

  // 数量チップ
  var chips = form.querySelectorAll('[data-qty]');
  function markChip() { chips.forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-qty') === qty.value); }); }
  chips.forEach(function (c) { c.addEventListener('click', function () { qty.value = c.getAttribute('data-qty'); markChip(); }); });
  qty.addEventListener('input', markChip); markChip();

  // URL の値をフォームへ反映（結果ページ用）
  KP.fillForm = function (q) {
    Object.keys(q).forEach(function (k) {
      var els = form.elements.namedItem(k); if (!els) return;
      if (els.length && els[0] && els[0].type === 'radio') {
        Array.prototype.forEach.call(els, function (r) { r.checked = (r.value === q[k]); });
      } else if (els.type !== 'radio') { els.value = q[k]; }
    });
    lastUnit = q.unit === 'inch' ? 'inch' : 'mm';
    markChip();
  };

  var sf = document.getElementById('start-fill');
  if (sf) sf.addEventListener('click', function () {
    KP.fillForm({ layer: '2', thickness: '1.6', surface_finish: 'HASL Lead Free', color: 'Green' });
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  form.addEventListener('submit', function () {
    if (window.kpTrack) kpTrack('quote_submit', { layer: form.elements.layer.value, qty: qty.value });
  });
})();
