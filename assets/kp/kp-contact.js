// Contact form: posts to /api/contact (the server forwards it by email; no address is ever shown here).
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var d = form.dataset, out = document.getElementById('ct-status'), btn = form.querySelector('button[type=submit]');
  var sent = false;
  function say(kind, text) { out.className = 'notice ' + kind; out.textContent = text; out.hidden = false; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent) return;
    btn.disabled = true; out.hidden = true;
    var body = {
      type: document.getElementById('ct-type').value,
      message: document.getElementById('ct-msg').value,
      reply_to: document.getElementById('ct-email').value,
      website: document.getElementById('ct-website').value,
      lang: d.lang
    };
    fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, json: j }; }); })
      .then(function (res) {
        if (res.status === 200) { sent = true; form.reset(); say('ok', d.okMsg); if (window.kpTrack) window.kpTrack('contact_submit', { type: body.type }); return; }
        btn.disabled = false;
        if (res.status === 429) say('err', d.err429);
        else if (res.status === 503) say('err', d.errDown);
        else if (res.status === 422) say('err', res.json.error === 'invalid_email' ? d.errEmail : d.errInput);
        else say('err', d.errGeneric);
      })
      .catch(function () { btn.disabled = false; say('err', d.errGeneric); });
  });
})();
