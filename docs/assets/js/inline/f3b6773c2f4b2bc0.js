
  (function () {
    var FN = '/.netlify/functions/spatt-host';
    function key() { return document.getElementById('houseKey').value || ''; }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function say(t) { document.getElementById('out').textContent = t; }
    function call(body) {
      return fetch(FN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Spatt-House-Key': key() },
        body: JSON.stringify(body)
      }).then(function (r) { return r.json(); });
    }
    document.getElementById('readLogBtn').addEventListener('click', function () {
      say('Reading…');
      call({ action: 'log' }).then(function (d) {
        if (!d.ok) { say(d.words || d.error || 'The readout did not answer. Check the house key.'); return; }
        say('Rules: ' + d.rulesVersion + '. ' + d.log.length + ' decision(s), oldest first.');
        document.getElementById('logBox').innerHTML = d.log.map(function (e) {
          return '<div class="entry"><span class="kind">' + esc(e.kind) + '</span> '
            + (e.slug ? '<strong>' + esc(e.slug) + '</strong> ' : '')
            + '<span class="when">' + esc(e.at) + '</span><br>' + esc(e.detail) + '</div>';
        }).join('') || '<p class="fine">The log is empty.</p>';
      }).catch(function () { say('The readout did not answer.'); });
    });
    document.getElementById('readWaitlistBtn').addEventListener('click', function () {
      var out = document.getElementById('wlOut');
      out.textContent = 'Reading…';
      fetch('/.netlify/functions/spatt-waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Spatt-House-Key': key() },
        body: JSON.stringify({ action: 'list' })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d.ok) { out.textContent = d.words || d.error || 'The list did not answer. Check the house key.'; return; }
        out.textContent = d.count + ' founding hand(s) raised.';
        document.getElementById('wlBox').innerHTML = d.list.map(function (e) {
          return '<div class="entry"><strong>' + esc(e.name) + '</strong> · ' + esc(e.email) + '<br><span class="when">' + esc(e.at) + '</span></div>';
        }).join('') || '<p class="fine">No hand raised yet.</p>';
      }).catch(function () { out.textContent = 'The list did not answer.'; });
    });
    document.getElementById('readFoundingBtn').addEventListener('click', function () {
      call({ action: 'founding-list' }).then(function (d) {
        if (!d.ok) { say(d.words || d.error || 'The readout did not answer. Check the house key.'); return; }
        say('Founding list: ' + (d.founding.length ? d.founding.map(function (e) { return (e.name || '') + (e.fingerprint ? ' (fingerprint ' + e.fingerprint + ')' : ''); }).join('; ') : 'empty. No shop may publish yet.'));
      }).catch(function () { say('The readout did not answer.'); });
    });
    document.getElementById('unpublishBtn').addEventListener('click', function () {
      var slug = document.getElementById('handSlug').value.trim();
      if (!slug) { say('Name the shop first.'); return; }
      call({ action: 'keeper-unpublish', slug: slug }).then(function (d) { say(d.words || d.error || 'Done.'); }).catch(function () { say('The readout did not answer.'); });
    });
    document.getElementById('releaseBtn').addEventListener('click', function () {
      var slug = document.getElementById('handSlug').value.trim();
      if (!slug) { say('Name the shop first.'); return; }
      call({ action: 'release', slug: slug }).then(function (d) { say(d.words || d.error || 'Done.'); }).catch(function () { say('The readout did not answer.'); });
    });
    document.getElementById('foundAddBtn').addEventListener('click', function () {
      var body = { action: 'founding-add' };
      var n = document.getElementById('foundName').value.trim();
      var f = document.getElementById('foundFp').value.trim();
      if (n) body.name = n;
      if (f) body.fingerprint = f;
      call(body).then(function (d) { say(d.ok ? 'Added. The founding list now holds ' + d.founding.length + ' entr' + (d.founding.length === 1 ? 'y' : 'ies') + '.' : (d.words || d.error || 'Not added.')); }).catch(function () { say('The readout did not answer.'); });
    });
  })();
