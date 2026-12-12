/* Release-notification boxes. Sends the address to the signup Worker (data-endpoint) and nothing else: no cookies, no third party.
   Without JavaScript the form does nothing, so the boxes stay hidden until this script runs. */
(function () {
  var boxes = document.querySelectorAll('[data-notify]');
  Array.prototype.forEach.call(boxes, function (box) {
    var form = box.querySelector('form'), msg = box.querySelector('.nf-msg'), input = box.querySelector('input[type=email]'), btn = box.querySelector('button');
    box.hidden = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { input.setAttribute('aria-invalid', 'true'); msg.className = 'nf-msg bad'; msg.textContent = 'That does not look like an email address.'; input.focus(); return; }
      input.removeAttribute('aria-invalid'); btn.disabled = true; msg.className = 'nf-msg'; msg.textContent = 'Sending…';
      fetch(box.getAttribute('data-endpoint'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, source: box.getAttribute('data-source') || 'other', website: form.elements.website.value })
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
        .then(function (r) {
          if (r.j && r.j.ok) { msg.className = 'nf-msg ok'; msg.textContent = r.j.confirm ? 'Check your inbox and confirm the address.' : 'Done. You will get one email when a new version is out.'; form.reset(); }
          else { msg.className = 'nf-msg bad'; msg.textContent = (r.j && r.j.message) || 'That did not work. Try again in a minute, or watch the releases on GitHub.'; btn.disabled = false; }
        }).catch(function () { msg.className = 'nf-msg bad'; msg.textContent = 'Could not reach the list. Try again in a minute, or watch the releases on GitHub.'; btn.disabled = false; });
    });
  });
})();
