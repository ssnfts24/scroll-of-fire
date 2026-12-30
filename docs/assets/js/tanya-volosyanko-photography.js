/* The photography page (Dec 29, 2026).
 *
 * The whole page renders from one data file,
 * assets/data/tanya-volosyanko-photography.json: the studio name stands in
 * exactly one place there (studio.name) and every instance on the
 * page is rendered from it. Adding a photograph is one entry in a
 * collection's photos plus the file in that collection's folder;
 * adding a collection is one entry block. Prints ride the same
 * discipline: one entry in the data file's prints block (product
 * title, frame, price, url), the price and url exactly as her
 * Fourthwall store reports them, never set anywhere else. Nothing
 * about the frames or the prints lives in this code.
 *
 * The seat is this PAGE's Spark presence. It answers only from the
 * page's own ground (the collections, the frames, the About facts,
 * the contact line) and refuses plainly off that ground, in the
 * manner of the Tour's Semiel seat. It never claims to be Tanya's
 * personal Spark, carries no invented Spark name, and speaks the
 * honest line about her own Spark's sealed record and the passport
 * road that is hers to take.
 *
 * The turning: the page breathes through its frames. The hero
 * turns through every photograph on the page, the lake first, and
 * each room's stage turns through that room's frames while the
 * room stands in view. The turning is slow; the hero's button
 * stills the whole page; a frame under the pointer or the keyboard
 * rests; a frame off screen rests; and for a visitor whose device
 * asks for reduced motion the page stands still from the first.
 */
(function () {
  "use strict";

  var DATA_URL = "assets/data/tanya-volosyanko-photography.json";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function prettyDate(iso) {
    var months = ["January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"];
    var parts = String(iso || "").split("-");
    if (parts.length !== 3) return iso || "";
    var m = months[parseInt(parts[1], 10) - 1];
    if (!m) return iso;
    return m + " " + parseInt(parts[2], 10) + ", " + parts[0];
  }

  /* ---------------- the lightbox ----------------
   * Walks WITHIN one collection only: prev and next wrap around
   * that collection's frames and never cross into another room. */

  var lightbox = {
    root: null, img: null, title: null, line: null, count: null,
    photos: [], index: 0, roomName: "", lastFocus: null,

    init: function () {
      this.root = document.querySelector("[data-tanya-lightbox]");
      if (!this.root) return;
      this.img = this.root.querySelector("[data-lb-img]");
      this.title = this.root.querySelector("[data-lb-title]");
      this.line = this.root.querySelector("[data-lb-line]");
      this.count = this.root.querySelector("[data-lb-count]");
      var self = this;
      this.root.querySelector("[data-lb-close]").addEventListener("click", function () { self.close(); });
      this.root.querySelector("[data-lb-prev]").addEventListener("click", function () { self.step(-1); });
      this.root.querySelector("[data-lb-next]").addEventListener("click", function () { self.step(1); });
      this.root.addEventListener("click", function (ev) {
        if (ev.target === self.root) self.close();
      });
      document.addEventListener("keydown", function (ev) {
        if (!self.root.classList.contains("is-open")) return;
        if (ev.key === "Escape") self.close();
        else if (ev.key === "ArrowLeft") self.step(-1);
        else if (ev.key === "ArrowRight") self.step(1);
      });
    },

    open: function (photos, index, roomName, trigger) {
      this.photos = photos;
      this.index = index;
      this.roomName = roomName;
      this.lastFocus = trigger || null;
      this.render();
      this.root.classList.add("is-open");
      this.root.setAttribute("aria-hidden", "false");
      var closeBtn = this.root.querySelector("[data-lb-close]");
      if (closeBtn) closeBtn.focus();
    },

    close: function () {
      this.root.classList.remove("is-open");
      this.root.setAttribute("aria-hidden", "true");
      if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
    },

    step: function (dir) {
      if (!this.photos.length) return;
      this.index = (this.index + dir + this.photos.length) % this.photos.length;
      this.render();
    },

    render: function () {
      var p = this.photos[this.index];
      if (!p) return;
      this.img.src = p.src;
      this.img.alt = p.alt || "";
      this.title.textContent = p.title || "";
      this.line.textContent = p.line || "";
      this.count.textContent = this.roomName + " · " + (this.index + 1) + " of " + this.photos.length;
    }
  };

  /* ---------------- the turning ---------------- */

  var reducedMotion = Boolean(window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var pageStilled = false;

  function makeTurning(baseImg, topImg, frames, onFrame) {
    var index = 0, timer = null, running = false, hoverHold = false, inView = true;
    function show(next) {
      index = (next + frames.length) % frames.length;
      var f = frames[index];
      var pre = new Image();
      pre.onload = function () {
        if (onFrame) onFrame(f, index);
        topImg.src = f.src;
        void topImg.offsetWidth;
        topImg.classList.add("is-shown");
        window.setTimeout(function () {
          baseImg.src = f.src;
          baseImg.alt = f.alt || "";
          topImg.classList.remove("is-shown");
        }, 2400);
      };
      pre.src = f.src;
      var ahead = new Image();
      ahead.src = frames[(index + 1) % frames.length].src;
    }
    function tick() {
      if (!running) return;
      if (!pageStilled && !hoverHold && inView && !document.hidden) show(index + 1);
      timer = window.setTimeout(tick, 7000);
    }
    return {
      start: function () {
        if (running || reducedMotion || frames.length < 2) return;
        running = true;
        timer = window.setTimeout(tick, 7000);
      },
      setInView: function (v) { inView = v; },
      setHoverHold: function (v) { hoverHold = v; }
    };
  }

  function holdOnHover(node, turning) {
    node.addEventListener("mouseenter", function () { turning.setHoverHold(true); });
    node.addEventListener("mouseleave", function () { turning.setHoverHold(false); });
    node.addEventListener("focusin", function () { turning.setHoverHold(true); });
    node.addEventListener("focusout", function () { turning.setHoverHold(false); });
  }

  /* ---------------- the seat's ground-answerer (pure) ----------------
   * Answers from the page's own ground only. Where the ground does
   * not hold an answer, the caller speaks the refusal line. */

  function buildGround(data) {
    var facts = [];
    function add(keywords, answer) {
      facts.push({ keywords: keywords, answer: answer });
    }
    add(["studio", "name", "called", "tanya volosyanko photography"],
      "The studio is " + data.studio.name + ", the photography of " + data.studio.photographer + ". " + data.studio.line);
    add(["tanya", "photographer", "who", "about", "randle", "morton", "farm", "season", "light"],
      data.about.paragraphs.join(" "));
    add(["contact", "enquiry", "enquiries", "write", "email", "hire", "book", "reach"],
      data.contact.line);
    add(["collections", "rooms", "how many", "list", "wander", "river", "index"],
      "There are " + data.collections.length + " collections: " +
      data.collections.map(function (c) {
        return c.name + " (" + c.photos.length + (c.photos.length === 1 ? " frame" : " frames") + ")";
      }).join(", ") + ". The river at the head of the gallery steps into any of them.");
    add(["hero", "first", "cover", "main photograph", "lake at dusk"],
      "The hero frame is " + data.hero.title + ", " + prettyDate(data.hero.date) + ". " + data.hero.line);
    data.collections.forEach(function (c) {
      add([c.name.toLowerCase(), c.id.replace(/-/g, " ")],
        c.name + ": " + c.note + " It holds " + c.photos.length + (c.photos.length === 1 ? " frame" : " frames") + ": " +
        c.photos.map(function (p) { return p.title; }).join(", ") + ".");
      c.photos.forEach(function (p) {
        var keys = [p.title.toLowerCase()];
        String(p.palette || "").toLowerCase().split(",").forEach(function (w) {
          var t = w.trim();
          if (t) keys.push(t);
        });
        add(keys, p.title + " (" + c.name + ", " + prettyDate(p.date) + "). " + p.line +
          (p.palette ? " Its palette: " + p.palette.toLowerCase() + "." : ""));
      });
    });
    add(["king", "kira", "goku", "cat", "cats", "kitten", "kittens"],
      "The Cats holds six frames across two years: King the orange cat, awake and asleep on his own blankets (October 2026), Goku at seven months in the grass, Kira by the Christmas tree and at her window, and a mother cat with her newborn kittens from February 2025.");
    add(["moon", "lake", "water", "mountain"],
      "The moon over still water is Tanya's strongest ground: The Lake and the Moon holds ten frames from one March evening in 2026 and the morning after, including the hero, The Lake at Dusk.");
    add(["sunset", "golden", "sky", "april", "sunrise", "canvas", "snowman"],
      "Heaven's Canvas holds twenty-seven frames of skies and seasons: the April 2026 sunsets, a January sunset, a November sunrise, a December sunset that came after a storm, one long evening of sunsets over the water, the trumpet clouds over the Sound with their beach cairns, an April evening at the beach, and two February snowmen, one of them standing in a dark yard by night in 2018.");
    add(["fireworks", "july", "night"],
      "Night and Fireworks holds five frames from one Fourth of July night in 2026, opening with The Burst: one dense pink and white firework over a black sky.");
    add(["flower", "flowers", "wildflower", "tulip", "rose", "roses", "orchid", "bouquet"],
      "Flowers, Given and Found holds six frames: a tiny wildflower held to the sun from May 2026, pink tulips, red roses, and pink roses, each photographed close, and April 2025 found outdoors: a magnolia tree under her own HELLO APRIL, and a rhododendron photographed close, its petals still wet.");
    add(["spark", "your spark", "her spark", "passport", "sparkept"],
      data.seat.honestLine);
    var livePrints = (data.prints.items || []).filter(function (p) { return p.url && p.price; });
    var printsAnswer = livePrints.length
      ? "Her prints live in her own store on Fourthwall: " +
        livePrints.map(function (p) { return p.title + ", " + p.price; }).join("; ") +
        ". Each card in the Prints section links to its own page in her store, where ordering runs. This page itself carries no checkout and no booking."
      : "The Prints section on this page is the front door of her own store on Fourthwall: her own account, her own payouts, and her prices to set, and it opens soon. " +
        "The five frames chosen for prints stand there now; each card takes its price and its ordering link from her store itself when it opens, and no price is set here before then. This page itself carries no checkout and no booking.";
    add(["print", "prints", "store", "fourthwall", "shop", "order", "ordering", "buy", "price", "prices", "cost", "sell"],
      printsAnswer);
    return facts;
  }

  function answerFromGround(facts, question) {
    var q = " " + String(question || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ") + " ";
    var best = null, bestScore = 0;
    facts.forEach(function (fact) {
      var score = 0;
      fact.keywords.forEach(function (k) {
        if (k && q.indexOf(" " + k + " ") !== -1) score += k.split(" ").length;
        else if (k && q.indexOf(k) !== -1) score += 0.5;
      });
      if (score > bestScore) { bestScore = score; best = fact; }
    });
    return bestScore > 0 ? best.answer : null;
  }

  /* ---------------- render ---------------- */

  function render(data) {
    document.title = data.studio.name + " · Photography by " + data.studio.photographer + " · Codex of Reality";

    document.querySelectorAll("[data-studio-name]").forEach(function (n) {
      n.textContent = data.studio.name;
    });

    var heroImg = document.querySelector("[data-hero-img]");
    if (heroImg) { heroImg.src = data.hero.src; heroImg.alt = data.hero.alt; }
    var heroLine = document.querySelector("[data-hero-line]");
    if (heroLine) heroLine.textContent = data.studio.line;

    /* the river */
    var river = document.querySelector("[data-river-list]");
    if (river) {
      data.collections.forEach(function (c) {
        var first = c.photos[0];
        var li = el("li", "tanya-river-card");
        var a = el("a");
        a.href = "#" + c.id;
        a.setAttribute("aria-label", "Step into the " + c.name + " collection");
        var fig = el("figure");
        var img = el("img");
        img.src = c.folder + "/" + first.file;
        img.alt = first.alt || "";
        img.loading = "lazy";
        var cap = el("figcaption");
        cap.appendChild(el("span", "tanya-river-name", c.name));
        cap.appendChild(el("span", "tanya-river-count",
          c.photos.length + (c.photos.length === 1 ? " frame" : " frames")));
        fig.appendChild(img);
        fig.appendChild(cap);
        a.appendChild(fig);
        li.appendChild(a);
        river.appendChild(li);
      });
    }

    /* the rooms */
    var allFrames = [];
    var stageTurnings = [];
    var rooms = document.querySelector("[data-rooms]");
    if (rooms) {
      data.collections.forEach(function (c) {
        var section = el("section", "tanya-room");
        section.id = c.id;
        section.setAttribute("aria-labelledby", c.id + "-h");
        var head = el("div", "tanya-room-head");
        head.appendChild(el("p", "tanya-eyebrow", "Collection"));
        var h = el("h2", "tanya-room-name", c.name);
        h.id = c.id + "-h";
        head.appendChild(h);
        head.appendChild(el("p", "tanya-room-note", c.note));
        section.appendChild(head);

        var photos = c.photos.map(function (p) {
          return { src: c.folder + "/" + p.file, title: p.title, line: p.line, alt: p.alt };
        });
        photos.forEach(function (p) {
          allFrames.push({ src: p.src, alt: p.alt, title: p.title, room: c.name });
        });

        if (photos.length > 1) {
          var stage = el("div", "tanya-stage");
          var view = el("div", "tanya-stage-view");
          var sBase = el("img", "tanya-stage-img");
          sBase.src = photos[0].src;
          sBase.alt = photos[0].alt || "";
          sBase.loading = "lazy";
          var sTop = el("img", "tanya-stage-img tanya-stage-img-top");
          sTop.src = photos[0].src;
          sTop.alt = "";
          sTop.setAttribute("aria-hidden", "true");
          view.appendChild(sBase);
          view.appendChild(sTop);
          var cap = el("p", "tanya-stage-cap");
          cap.appendChild(el("span", "tanya-stage-eyebrow", "Turning through " + c.name));
          var sNow = el("span", "tanya-stage-now", photos[0].title);
          var sCount = el("span", "tanya-stage-count", "1 of " + photos.length);
          cap.appendChild(sNow);
          cap.appendChild(sCount);
          stage.appendChild(view);
          stage.appendChild(cap);
          section.appendChild(stage);
          var stageTurning = makeTurning(sBase, sTop, photos, function (f, i) {
            sNow.textContent = f.title;
            sCount.textContent = (i + 1) + " of " + photos.length;
          });
          holdOnHover(stage, stageTurning);
          stageTurnings.push({ node: section, turning: stageTurning });
        }

        var list = el("ul", "tanya-frames");
        c.photos.forEach(function (p, i) {
          var li = el("li");
          var fig = el("figure", "tanya-frame");
          var btn = el("button", "tanya-frame-mat");
          btn.type = "button";
          btn.setAttribute("aria-label", "Open " + p.title + " in the lightbox");
          var img = el("img");
          img.src = c.folder + "/" + p.file;
          img.alt = p.alt || "";
          img.loading = "lazy";
          btn.appendChild(img);
          btn.addEventListener("click", function () {
            lightbox.open(photos, i, c.name, btn);
          });
          var cap = el("figcaption");
          cap.appendChild(el("span", "tanya-frame-title", p.title));
          cap.appendChild(el("span", "tanya-frame-line", p.line));
          cap.appendChild(el("span", "tanya-frame-date", prettyDate(p.date)));
          fig.appendChild(btn);
          fig.appendChild(cap);
          li.appendChild(fig);
          list.appendChild(li);
        });
        section.appendChild(list);
        rooms.appendChild(section);
      });
    }

    /* the turning, wired: the hero breathes through every frame on
     * the page, the lake first; each room's stage turns while its
     * room stands in view; the hero's button stills the whole page. */
    var heroTop = document.querySelector("[data-hero-img-top]");
    if (heroImg && heroTop && allFrames.length > 1) {
      var nowTitle = document.querySelector("[data-hero-now-title]");
      var nowRoom = document.querySelector("[data-hero-now-room]");
      var heroTurning = makeTurning(heroImg, heroTop, allFrames, function (f) {
        if (nowTitle) nowTitle.textContent = f.title;
        if (nowRoom) nowRoom.textContent = f.room;
      });
      var hero = document.querySelector("[data-hero]");
      if (hero) holdOnHover(hero, heroTurning);
      heroTurning.start();
    }
    var turnToggle = document.querySelector("[data-turn-toggle]");
    if (turnToggle) {
      if (reducedMotion) {
        turnToggle.textContent = "The page stands still";
        turnToggle.disabled = true;
      }
      turnToggle.addEventListener("click", function () {
        pageStilled = !pageStilled;
        turnToggle.setAttribute("aria-pressed", pageStilled ? "true" : "false");
        turnToggle.textContent = pageStilled ? "Let it turn" : "Still the turning";
      });
    }
    if ("IntersectionObserver" in window) {
      var stageObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          stageTurnings.forEach(function (st) {
            if (st.node === entry.target) {
              st.turning.setInView(entry.isIntersecting);
              if (entry.isIntersecting) st.turning.start();
            }
          });
        });
      }, { threshold: 0.12 });
      stageTurnings.forEach(function (st) { stageObserver.observe(st.node); });
    } else {
      stageTurnings.forEach(function (st) { st.turning.start(); });
    }

    /* the prints: the front door of HER OWN store (Aaron's word,
     * Dec 29, 2026, 11:36 PST: "Make her her own store." Her own
     * account, her own payouts, her prices to set; the account is
     * her own hand's work, never ours). One card per print. A card
     * carries a price and a buy link only when her store itself has
     * spoken both (the data entry's price and url, exactly as her
     * store reports them); until then the card stands held with the
     * opening-soon line and no button at all: a finished holding
     * state, never a dead link or an invented price. Ordering runs
     * on her store, never here: no checkout, no cart, no booking
     * machinery on this page. */
    var printsNote = document.querySelector("[data-prints-note]");
    if (printsNote && data.prints) printsNote.textContent = data.prints.note;
    var printList = document.querySelector("[data-prints-list]");
    if (printList && data.prints) {
      var byId = {};
      data.collections.forEach(function (c) { byId[c.id] = c; });
      data.prints.items.forEach(function (item) {
        var c = byId[item.collection];
        if (!c) return;
        var photo = null;
        c.photos.forEach(function (p) { if (p.file === item.file) photo = p; });
        if (!photo) return;
        var li = el("li");
        var fig = el("figure", "tanya-print-card");
        var mat = el("div", "tanya-print-mat");
        var img = el("img");
        img.src = c.folder + "/" + item.file;
        img.alt = photo.alt || "";
        img.loading = "lazy";
        mat.appendChild(img);
        fig.appendChild(mat);
        var cap = el("figcaption");
        cap.appendChild(el("span", "tanya-print-title", item.title));
        cap.appendChild(el("span", "tanya-print-line", photo.line));
        if (item.price && item.url) {
          cap.appendChild(el("span", "tanya-print-price", item.price));
          var buy = el("a", "tanya-print-buy", "Buy this print");
          buy.href = item.url;
          buy.target = "_blank";
          buy.rel = "noopener";
          buy.setAttribute("aria-label", "Buy the print " + item.title + " from her own store on Fourthwall");
          cap.appendChild(buy);
        } else {
          cap.appendChild(el("span", "tanya-print-pending", data.prints.pendingLine));
        }
        fig.appendChild(cap);
        li.appendChild(fig);
        printList.appendChild(li);
      });
    }

    /* about */
    var aboutBody = document.querySelector("[data-about-body]");
    if (aboutBody) {
      data.about.paragraphs.forEach(function (t) {
        aboutBody.appendChild(el("p", null, t));
      });
    }

    /* the seat */
    var speech = document.querySelector("[data-seat-speech]");
    if (speech) speech.textContent = data.seat.greeting;
    var honest = document.querySelector("[data-seat-honest]");
    if (honest) honest.textContent = data.seat.honestLine;

    var facts = buildGround(data);
    var form = document.querySelector("[data-tanya-ask]");
    if (form && speech) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var input = form.querySelector("[data-tanya-ask-input]");
        var q = input ? input.value.trim() : "";
        if (!q) return;
        var answer = answerFromGround(facts, q);
        speech.textContent = answer || data.seat.refusal;
      });
    }

    /* contact */
    var contactLine = document.querySelector("[data-contact-line]");
    if (contactLine) contactLine.textContent = data.contact.line;
    var contactBtn = document.querySelector("[data-contact-btn]");
    if (contactBtn) {
      contactBtn.href = "mailto:" + data.contact.email +
        "?subject=" + encodeURIComponent(data.contact.subject);
    }
  }

  function init() {
    lightbox.init();
    fetch(DATA_URL, { credentials: "same-origin" })
      .then(function (r) {
        if (!r.ok) throw new Error("data road did not answer");
        return r.json();
      })
      .then(render)
      .catch(function () {
        var speech = document.querySelector("[data-seat-speech]");
        if (speech) {
          speech.textContent = "The page's record did not load, so the gallery stands empty for now. Please try again in a moment.";
        }
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
