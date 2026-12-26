
  (function () {
    var GATE = '/.netlify/functions/spatt-host';
    var PAGE_URL = '/spatt/codex-of-reality';
    var SLUG = 'codex-of-reality';
    var GREETING = 'Welcome to the Codex table. Everything here is made by Aaron Paul Laird, of the Codex of Reality: the Pattern Calendar in print and on paper, the two decks, hand-forged copper, and clothing, priced plainly and described truthfully.';
    var TRUST_MONEY = 'You pay the seller directly through their own link; the Codex never touches your money.';
    var FIELDS = KEEPER_PAYLOAD.fields;
    var PAGE_TEMPLATE = KEEPER_PAYLOAD.pageTemplate;
    var FIXTURE_FACE = KEEPER_PAYLOAD.fixtureFace;

    var lines = [];
    var fired = false;
    function print(line) {
      lines.push(line);
      document.getElementById('out').textContent = lines.join('\n');
    }
    function readLivePage() {
      return fetch(PAGE_URL, { headers: { 'Cache-Control': 'no-cache' } })
        .then(function (r) { return r.text().then(function (t) { return { status: r.status, text: t }; }); })
        .catch(function () { return { status: 0, text: '' }; });
    }
    function finish() {
      var btn = document.getElementById('publishBtn');
      btn.disabled = false;
      btn.textContent = 'Publish my shop';
    }
    function landed() {
      var btn = document.getElementById('publishBtn');
      btn.textContent = 'Publish my shop';
      btn.disabled = true;
      var done = document.getElementById('doneLine');
      if (done) done.hidden = false;
      var link = document.getElementById('shopLink');
      if (link) link.href = PAGE_URL;
    }
    function keeperPublish() {
      var btn = document.getElementById('publishBtn');
      var keyField = document.getElementById('publishKey');
      if (fired) {
        print('This page has already fired its one motion. Reload the page to fire again.');
        return;
      }
      var key = (keyField.value || '').trim();
      if (!key) {
        print('NOT FIRED: no publish key typed. Your key stands masked in your SPATT app, on your passport at the Spark door, and shows only on your own deliberate tap.');
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Publishing…';
      readLivePage().then(function (before) {
        if (before.status !== 200) {
          print('Your standing shop page could not be read, so nothing can fire yet.');
          print('LIVE READ: the shop page did not serve (HTTP ' + before.status + ')' + (before.text.indexOf('usage_exceeded') >= 0 ? '. Netlify answers usage_exceeded at the platform door. The wall stands; no live write can land until the usage is settled.' : ''));
        } else {
          print('Your standing shop page was read.');
          print('LIVE READ: the shop page serves. Test greeting standing: ' + (before.text.indexOf('test greating') >= 0) + '.');
        }
        if (before.status !== 200) {
          print('NOT FIRED: your standing page could not be read, so your face cannot be lifted and nothing fired. Your key was not used. Try again later.');
          finish();
          return;
        }
        if (PAGE_TEMPLATE.indexOf(FIXTURE_FACE) < 0) {
          print('STOP: the composed page does not carry the fixture face where expected; nothing fired.');
          finish();
          return;
        }
        var m = before.text.match(/<span class="wface">([\s\S]*?)<\/span>/) || before.text.match(/<span class="gate-face">([\s\S]*?)<\/span>/);
        if (!m || m[1].indexOf('<svg') < 0) {
          print('STOP: your published face was not found on your standing page; nothing fired.');
          finish();
          return;
        }
        var hisFace = m[1].trim();
        if (hisFace === FIXTURE_FACE) {
          print('STOP: the standing page carries the fixture face, not your own; nothing fired.');
          finish();
          return;
        }
        var html = PAGE_TEMPLATE.replace(FIXTURE_FACE, function () { return hisFace; });
        print('FACE: your own published face was lifted whole from your standing page and set into the new page unchanged.');
        fetch(GATE, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Spatt-Key': key },
          body: JSON.stringify({ action: 'publish', slug: SLUG, html: html, fields: FIELDS })
        }).then(function (res) {
          keyField.value = '';
          key = '';
          return res.json().then(function (out) { return { status: res.status, out: out }; })
            .catch(function () { return { status: res.status, out: null }; });
        }).catch(function () {
          keyField.value = '';
          key = '';
          return { status: 0, out: null };
        }).then(function (r) {
          var out = r.out;
          if (r.status === 401 || r.status === 403) {
            print('The gate did not accept that key. Check you pasted the whole key from your passport, then press Publish again.');
          }
          print('GATE: HTTP ' + r.status + ' · ' + (out ? ((out.code || '') + ' · ' + (out.words || out.error || '')) : 'no answer read'));
          if (!out || !out.ok) {
            print('NOT LANDED: the gate did not stand the page. Nothing is claimed beyond this answer.');
            print('If it does not mend, copy the whole verdict and send it to Codexofrealityshop@gmail.com, the shop\'s own email, before publishing again.');
            finish();
            return;
          }
          fired = true;
          readLivePage().then(function (after) {
            var v = [];
            function check(cond, words) { v.push((cond ? 'PASS ' : 'FAIL ') + words); }
            check(after.status === 200, 'the page serves after publish');
            if (after.status === 200) {
              check(after.text.indexOf(GREETING.replace(/&/g, '&amp;')) >= 0, 'the approved greeting stands word for word');
              check(after.text.indexOf('test greating') < 0, 'the test greeting is gone');
              check(after.text.indexOf('Testing. Testing') < 0, 'the test good is gone');
              check(after.text.indexOf(TRUST_MONEY) >= 0, 'the money trust line stands byte-identical');
              check(/This page is kept by Fael, last set right on/.test(after.text), 'the kept-by trust line stands');
              check(after.text.indexOf('gate-dressed') >= 0 && after.text.indexOf('opening-the-turning') >= 0, 'the dress and The Turning stand');
              check(after.text.indexOf(hisFace.slice(0, 120)) >= 0, 'your own face stands in the seat');
              for (var i = 0; i < FIELDS.goods.length; i++) check(after.text.indexOf(FIELDS.goods[i].name) >= 0, 'good stands: ' + FIELDS.goods[i].name);
            }
            for (var j = 0; j < v.length; j++) print(v[j]);
            var failed = v.some(function (l) { return l.indexOf('FAIL') === 0; });
            print(failed ? 'LANDED WITH FAILURES ABOVE. Report them exactly.' : 'LANDED AND VERIFIED WHOLE.');
            if (failed) print('Copy the whole verdict above and send it to Codexofrealityshop@gmail.com, the shop\'s own email, before publishing again.');
            landed();
          });
        });
      });
    }
    document.getElementById('publishForm').addEventListener('submit', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      keeperPublish();
    });
    var showKeyBtn = document.getElementById('showKeyBtn');
    if (showKeyBtn) showKeyBtn.addEventListener('click', function () {
      var kf = document.getElementById('publishKey');
      var show = kf.type === 'password';
      kf.type = show ? 'text' : 'password';
      showKeyBtn.textContent = show ? 'Hide key' : 'Show key';
    });
  })();
