
  (function () {
    var box = document.getElementById('shopList');
    var findBox = document.getElementById('shopFindBox');
    var findInput = document.getElementById('shopFind');
    /* The find box wakes on its trigger: when the standing
       shops pass a screenful (eight), named in the gate's
       core as FIND_TRIGGER and mirrored here. */
    var FIND_TRIGGER = 8;
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function card(s) {
      return '<div class="shop" data-find="' + esc((s.shop + ' ' + (s.spark || '') + ' ' + (s.seller || '') + ' ' + s.name).toLowerCase()) + '"><h3><a href=\'/spatt/' + encodeURIComponent(s.name) + '\'>' + esc(s.shop) + '</a></h3>'
        + (s.spark ? '<p class="spark">Kept at the table by ' + esc(s.spark) + ', its Shop Spark</p>' : '')
        + (s.line ? '<p class="line">' + esc(s.line) + '</p>' : '')
        + '</div>';
    }
    fetch('/.netlify/functions/spatt-host?action=directory')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d || !d.ok || !Array.isArray(d.shops)) throw new Error('directory');
        if (!d.shops.length) {
          box.innerHTML = '<p class="fine">No hosted shop stands yet. The first shops will stand here as their sellers publish them.</p>';
          return;
        }
        /* One seller may stand several shops: the directory
           shows them as one seller's shops where the keeping
           says so. */
        var groups = [], byKey = {};
        d.shops.forEach(function (s) {
          var key = s.seller || s.shop;
          if (!byKey[key]) { byKey[key] = { seller: s.seller || '', shops: [] }; groups.push(byKey[key]); }
          byKey[key].shops.push(s);
        });
        box.innerHTML = groups.map(function (g) {
          var head = (g.seller && (g.shops.length > 1 || g.seller !== g.shops[0].shop))
            ? '<h2 class="seller-head" data-find="' + esc(g.seller.toLowerCase()) + '">Shops of ' + esc(g.seller) + '</h2>' : '';
          return head + g.shops.map(card).join('');
        }).join('');
        if (d.shops.length >= FIND_TRIGGER) {
          findBox.hidden = false;
          findInput.addEventListener('input', function () {
            var q = findInput.value.trim().toLowerCase();
            box.querySelectorAll('[data-find]').forEach(function (el) {
              el.style.display = (!q || el.getAttribute('data-find').indexOf(q) >= 0) ? '' : 'none';
            });
          });
        }
      })
      .catch(function () {
        box.innerHTML = '<p class="fine">The directory did not answer just now. The shops themselves stand at their own addresses; try again in a moment.</p>';
      });
  })();
