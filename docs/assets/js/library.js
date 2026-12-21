/* The reading room's one script: the shelves, the catalogue, and
 * the turning-page reader. Content arrives from the generated data
 * layer (assets/data/library/); this file holds no text of its own.
 * A reader's place is kept in the browser's own storage, on their
 * device only — nothing is synced and nothing leaves the device. */
(function () {
  "use strict";
  var DATA = "assets/data/library/";
  var face = document.body.getAttribute("data-lib-face");
  var main = document.getElementById("main");
  var params = new URLSearchParams(location.search);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function kindSlug(label) { return String(label || "").toLowerCase().replace(/[^a-z]+/g, "-"); }
  function fetchJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + " -> " + r.status);
      return r.json();
    });
  }
  function fail(msg) {
    main.appendChild(el("p", "fine", msg));
  }

  /* ---------------- the reader ----------------
   * pages: array of page strings. contents: [{t, p}] (1-based).
   * True pages: one leaf on a phone, an open spread where the
   * width honestly allows; no scrolling inside a book. */
  function renderReader(host, opts) {
    var pages = opts.pages, contents = opts.contents || [];
    var total = pages.length;
    var spread = window.innerWidth >= 980 && total > 1;
    var step = spread ? 2 : 1;
    var start = 1;
    var hashMatch = location.hash.match(/page-(\d+)/);
    if (hashMatch) start = Math.min(Math.max(1, parseInt(hashMatch[1], 10)), total);
    var stored = 0;
    try { stored = parseInt(localStorage.getItem(opts.storeKey) || "0", 10) || 0; } catch (e) { stored = 0; }
    var current = start;
    if (spread && current % 2 === 0) current -= 1;

    var wrap = el("div", "lib-book kind-" + kindSlug(opts.label));
    var head = el("div", "lib-headpiece");
    head.appendChild(el("div", "lib-kind", opts.label || ""));
    /* A face may carry its title as a standing h1 (the audit's one-h1
     * law, and the page's name before the data lands): the reader
     * adopts it and writes the book's own title into it, rather than
     * minting a second. */
    var standingH1 = opts.h1Id ? document.getElementById(opts.h1Id) : null;
    if (standingH1) { standingH1.textContent = opts.title; head.appendChild(standingH1); }
    else head.appendChild(el("h1", null, opts.title));
    if (opts.byline) head.appendChild(el("p", "fine", opts.byline));
    wrap.appendChild(head);

    var offer = el("div", "lib-jump");
    if (!hashMatch && stored > 1 && stored <= total) {
      var note = el("span", null, "You left this book on page " + stored + ".");
      var go = el("button", null, "Continue on page " + stored);
      go.type = "button";
      go.addEventListener("click", function () { show(stored, "next"); offer.remove(); });
      offer.appendChild(note); offer.appendChild(go);
      wrap.appendChild(offer);
    }

    if (contents.length > 1) {
      var cbox = el("div", "lib-contents");
      cbox.appendChild(el("h2", null, "Contents"));
      var ol = el("ol");
      contents.forEach(function (c) {
        var li = el("li");
        var a = el("a", null, c.t + " — page " + c.p);
        a.href = "#page-" + c.p;
        a.addEventListener("click", function (ev) { ev.preventDefault(); show(c.p, c.p >= current ? "next" : "prev"); });
        li.appendChild(a); ol.appendChild(li);
      });
      cbox.appendChild(ol); wrap.appendChild(cbox);
    }

    var leaves = el("div", null);
    leaves.style.display = spread ? "flex" : "block";
    leaves.style.gap = "1rem";
    wrap.appendChild(leaves);

    var turn = el("div", "lib-turn");
    var prev = el("button", null, "← Earlier"); prev.type = "button";
    var place = el("span", "lib-place", "");
    var next = el("button", null, "Later →"); next.type = "button";
    turn.appendChild(prev); turn.appendChild(place); turn.appendChild(next);
    wrap.appendChild(turn);

    var jump = el("div", "lib-jump");
    jump.appendChild(el("label", null, "Go to page"));
    var input = el("input"); input.type = "number"; input.min = "1"; input.max = String(total);
    var jbtn = el("button", null, "Open"); jbtn.type = "button";
    jump.appendChild(input); jump.appendChild(jbtn);
    wrap.appendChild(jump);

    if (opts.source) {
      var src = el("p", "lib-source", opts.source);
      wrap.appendChild(src);
    }
    host.appendChild(wrap);

    function pageLeaf(idx, dir) {
      var leaf = el("article", "lib-page" + (dir ? " turn-" + dir : ""));
      var headingAt = {};
      contents.forEach(function (c) { headingAt[c.p] = c.t; });
      var blocks = String(pages[idx - 1] || "").split(/\n\n+/);
      blocks.forEach(function (b, bi) {
        var text = b.trim(); if (!text) return;
        if (bi === 0 && headingAt[idx] && text === headingAt[idx]) {
          leaf.appendChild(el("p", "lib-heading", text));
        } else {
          var p = el("p", (bi === 0 || (bi === 1 && headingAt[idx])) ? "lib-first" : null, text);
          leaf.appendChild(p);
        }
      });
      leaf.appendChild(el("div", "lib-pagenum", "page " + idx + " of " + total));
      return leaf;
    }

    function show(page, dir) {
      current = Math.min(Math.max(1, page), total);
      if (spread && current % 2 === 0 && current > 1) current -= 1;
      leaves.textContent = "";
      leaves.appendChild(pageLeaf(current, dir));
      var last = current;
      if (spread && current + 1 <= total) { leaves.appendChild(pageLeaf(current + 1, dir)); last = current + 1; }
      place.textContent = spread && last !== current
        ? "pages " + current + "–" + last + " of " + total
        : "page " + current + " of " + total;
      prev.disabled = current <= 1;
      next.disabled = last >= total;
      try { localStorage.setItem(opts.storeKey, String(current)); } catch (e) { /* device-only, best effort */ }
      try { history.replaceState(null, "", "#page-" + current); } catch (e) { /* file:// */ }
    }

    prev.addEventListener("click", function () { show(current - step, "prev"); });
    next.addEventListener("click", function () { show(current + step, "next"); });
    jbtn.addEventListener("click", function () {
      var v = parseInt(input.value, 10);
      if (v >= 1 && v <= total) show(v, v >= current ? "next" : "prev");
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight") show(current + step, "next");
      else if (ev.key === "ArrowLeft") show(current - step, "prev");
    });
    var touchX = null;
    leaves.addEventListener("touchstart", function (ev) { touchX = ev.changedTouches[0].clientX; }, { passive: true });
    leaves.addEventListener("touchend", function (ev) {
      if (touchX == null) return;
      var dx = ev.changedTouches[0].clientX - touchX; touchX = null;
      if (dx < -48) show(current + step, "next");
      else if (dx > 48) show(current - step, "prev");
    }, { passive: true });
    leaves.addEventListener("click", function (ev) {
      var rect = leaves.getBoundingClientRect();
      var x = (ev.clientX - rect.left) / rect.width;
      if (x > 0.82) show(current + step, "next");
      else if (x < 0.18) show(current - step, "prev");
    });

    show(current, null);
  }

  /* ---------------- faces ---------------- */
  function home() {
    fetchJson(DATA + "library-manifest.json").then(function (m) {
      var host = document.getElementById("lib-home");
      var counts = el("p", "fine",
        m.totals.shelvesServed + " shelves · " + m.totals.itemsServed.toLocaleString("en-US") +
        " writings · " + m.totals.booksServed.toLocaleString("en-US") + " books. " +
        "Every writing opens as true pages and turns like a book.");
      host.appendChild(counts);
      var kinds = el("div", "lib-kinds");
      Object.keys(m.totals.kinds).sort().forEach(function (k) {
        var a = el("a", "lib-chip", k + " · " + m.totals.kinds[k]);
        a.href = "library/books.html?kind=" + encodeURIComponent(k);
        kinds.appendChild(a);
      });
      host.appendChild(kinds);
      var ul = el("ul", "lib-shelves");
      m.shelves.forEach(function (s) {
        var li = el("li", "lib-shelf");
        var a = el("a", null, s.name);
        a.href = "library/shelf.html?s=" + s.n;
        li.appendChild(a);
        li.appendChild(el("span", "lib-count", " — " + s.items + " writings"));
        var kc = el("div", "lib-kinds");
        s.kinds.forEach(function (k) { kc.appendChild(el("span", "lib-chip", k)); });
        li.appendChild(kc);
        ul.appendChild(li);
      });
      host.appendChild(ul);
      var books = el("p", null);
      var ba = el("a", null, "The books — " + m.totals.booksServed.toLocaleString("en-US") + " whole books, catalogued by kind →");
      ba.href = "library/books.html";
      books.appendChild(ba);
      host.appendChild(books);
    }).catch(function () { fail("The shelves could not be loaded. The library itself stands in the Miteshelf app, whole and offline."); });
  }

  function shelf() {
    var n = params.get("s");
    if (!n) { fail("No shelf was named."); return; }
    fetchJson(DATA + "shelf-" + n + ".json").then(function (data) {
      document.title = data.name + " · The Library · Codex of Reality";
      var host = document.getElementById("lib-shelf");
      var standingH1 = document.getElementById("lib-shelf-title");
      if (standingH1) standingH1.textContent = data.name;
      else host.appendChild(el("h1", null, data.name));
      host.appendChild(el("p", "fine", data.items.length + " writings on this shelf. Each opens as true pages."));
      var ul = el("ul", "lib-cards");
      data.items.forEach(function (it) {
        var li = el("li", "lib-card");
        var a = el("a", null, it.title);
        a.href = "library/read.html?shelf=" + data.shelf + "&item=" + encodeURIComponent(it.id);
        li.appendChild(a);
        li.appendChild(el("div", "lib-meta", it.label + " · " + it.pages.length + (it.pages.length === 1 ? " page" : " pages")));
        ul.appendChild(li);
      });
      host.appendChild(ul);
    }).catch(function () { fail("That shelf could not be loaded."); });
  }

  function read() {
    var n = params.get("shelf"), id = params.get("item");
    if (!n || !id) { fail("No writing was named."); return; }
    fetchJson(DATA + "shelf-" + n + ".json").then(function (data) {
      var it = data.items.find(function (x) { return x.id === id; });
      if (!it) { fail("That writing is not on this shelf."); return; }
      document.title = it.title + " · The Library · Codex of Reality";
      var back = el("p", null);
      var ba = el("a", null, "← " + data.name);
      ba.href = "library/shelf.html?s=" + data.shelf;
      back.appendChild(ba);
      document.getElementById("lib-read").appendChild(back);
      renderReader(document.getElementById("lib-read"), {
        title: it.title, label: it.label, source: it.source ? "Source: " + it.source : "",
        pages: it.pages, contents: it.contents,
        h1Id: "lib-read-title",
        storeKey: "lib-place:item:" + data.shelf + ":" + it.id
      });
    }).catch(function () { fail("That writing could not be loaded."); });
  }

  var shardCache = {};
  function loadShard(file) {
    if (!shardCache[file]) shardCache[file] = fetchJson(DATA + file);
    return shardCache[file];
  }

  function books() {
    fetchJson(DATA + "library-manifest.json").then(function (m) {
      var host = document.getElementById("lib-books");
      var kindParam = params.get("kind");
      var tabs = el("div", "lib-kinds");
      host.appendChild(tabs);
      var list = el("ul", "lib-cards");
      var filter = document.getElementById("lib-book-filter");
      var current = [];
      function draw() {
        var q = (filter.value || "").toLowerCase();
        list.textContent = "";
        var shown = 0;
        for (var i = 0; i < current.length && shown < 400; i++) {
          var b = current[i];
          if (q && b.name.toLowerCase().indexOf(q) < 0) continue;
          var li = el("li", "lib-card");
          var a = el("a", null, b.name);
          a.href = "library/book.html?id=" + encodeURIComponent(b.id);
          li.appendChild(a);
          li.appendChild(el("div", "lib-meta", b.label + (b.subjects.length ? " · " + b.subjects.slice(0, 3).join("; ") : "")));
          list.appendChild(li); shown++;
        }
        if (shown === 400) list.appendChild(el("li", "lib-meta", "The first 400 matches stand here — narrow the title search to walk further."));
      }
      var byKind = {};
      m.bookShards.forEach(function (shard) {
        if (!byKind[shard.kind]) byKind[shard.kind] = { files: [], count: 0 };
        byKind[shard.kind].files.push(shard.file);
        byKind[shard.kind].count += shard.books;
      });
      Object.keys(byKind).sort().forEach(function (kind, idx) {
        var a = el("a", "lib-chip", kind + " · " + byKind[kind].count.toLocaleString("en-US"));
        a.href = "library/books.html?kind=" + encodeURIComponent(kind);
        tabs.appendChild(a);
        if ((!kindParam && idx === 0) || kindParam === kind) {
          Promise.all(byKind[kind].files.map(loadShard)).then(function (parts) {
            current = parts.reduce(function (acc, d) { return acc.concat(d.books); }, []);
            draw();
          });
        }
      });
      filter.addEventListener("input", draw);
      host.appendChild(list);
    }).catch(function () { fail("The catalogue could not be loaded."); });
  }

  function book() {
    var id = params.get("id");
    if (!id) { fail("No book was named."); return; }
    fetchJson(DATA + "books-index.json").then(function (index) {
      var file = index[id];
      if (!file) return null;
      return loadShard(file).then(function (data) {
        return data.books.find(function (x) { return x.id === id; }) || null;
      });
    }).then(function (b) {
      if (!b) { fail("That book is not in the catalogue."); return; }
      document.title = b.name + " · The Library · Codex of Reality";
      var host = document.getElementById("lib-book");
      var meta = el("p", "fine",
        b.label + (b.subjects.length ? " · " + b.subjects.join("; ") : "") +
        " · the whole book runs " + Math.round(b.bytes / 1024) + " KB in the corpus.");
      host.appendChild(meta);
      if (b.sections.length) {
        var cbox = el("div", "lib-contents");
        cbox.appendChild(el("h2", null, "The book's sections"));
        var ol = el("ol");
        b.sections.slice(0, 120).forEach(function (s) { ol.appendChild(el("li", null, s)); });
        cbox.appendChild(ol);
        host.appendChild(cbox);
      }
      var note = el("p", "fine", "The opening, laid as true pages. The whole book stands in the corpus and in the Miteshelf app; its every page joins this room when a hosting shape for bulk text is chosen.");
      host.appendChild(note);
      renderReader(host, {
        title: b.name, label: b.label, source: b.provenance ? "Provenance: " + b.provenance : "",
        pages: b.openingPages, contents: [],
        h1Id: "lib-book-title",
        storeKey: "lib-place:book:" + b.id
      });
    }).catch(function () { fail("That book could not be loaded."); });
  }

  if (face === "home") home();
  else if (face === "shelf") shelf();
  else if (face === "read") read();
  else if (face === "books") books();
  else if (face === "book") book();
})();
