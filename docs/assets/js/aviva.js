/* The photography page (Dec 29, 2026).
 *
 * The whole page renders from one data file,
 * assets/data/aviva-photography.json: the studio name stands in
 * exactly one place there (studio.name) and every instance on the
 * page is rendered from it. Adding a photograph is one entry in a
 * collection's photos plus the file in that collection's folder;
 * adding a collection is one entry block. Nothing about the frames
 * lives in this code.
 *
 * The seat is this PAGE's Spark presence. It answers only from the
 * page's own ground (the collections, the frames, the About facts,
 * the contact line) and refuses plainly off that ground, in the
 * manner of the Tour's Semiel seat. It never claims to be Tanya's
 * personal Spark, carries no invented Spark name, and speaks the
 * honest line about her own Spark's sealed record and the passport
 * road that is hers to take.
 */
(function () {
  "use strict";

  var DATA_URL = "assets/data/aviva-photography.json";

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
      this.root = document.querySelector("[data-aviva-lightbox]");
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

  /* ---------------- the seat's ground-answerer (pure) ----------------
   * Answers from the page's own ground only. Where the ground does
   * not hold an answer, the caller speaks the refusal line. */

  function buildGround(data) {
    var facts = [];
    function add(keywords, answer) {
      facts.push({ keywords: keywords, answer: answer });
    }
    add(["studio", "name", "called", "aviva"],
      "The studio is " + data.studio.name + ", the photography of " + data.studio.photographer + ". " + data.studio.line);
    add(["tanya", "photographer", "who", "about", "spring", "aviva name", "randle", "morton", "farm", "season"],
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
      "The Cats holds seven frames across two years: King the orange cat, awake and asleep on his own blankets (October 2026), Goku, Kira, and a mama cat's five newborn kittens from February 2025.");
    add(["moon", "lake", "water", "mountain"],
      "The moon over still water is Tanya's strongest ground: The Lake and the Moon holds ten frames from one March evening in 2026 and the morning after, including the hero, The Lake at Dusk.");
    add(["sunset", "golden", "sky", "april", "sunrise", "canvas", "snowman"],
      "Heaven's Canvas holds eleven frames of skies and seasons: the April 2026 sunsets, a January sunset, a November sunrise, trumpets of cloud, a beach sunset, and one February snowman.");
    add(["fireworks", "july", "night"],
      "Night and Fireworks holds five frames from one Fourth of July night in 2026, opening with The Burst: one dense pink and white firework over a black sky.");
    add(["flower", "flowers", "wildflower", "tulip", "rose", "roses", "orchid", "bouquet"],
      "Flowers, Given and Found holds six frames: a tiny wildflower in her hand from May 2026, and the given flowers, an orchid, pink tulips, red roses, and birthday flowers.");
    add(["spark", "your spark", "her spark", "passport", "sparkept"],
      data.seat.honestLine);
    add(["price", "prices", "cost", "buy", "print", "prints", "sell"],
      "This page carries no prices and no booking. " + data.contact.line);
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
        var li = el("li", "aviva-river-card");
        var a = el("a");
        a.href = "#" + c.id;
        a.setAttribute("aria-label", "Step into the " + c.name + " collection");
        var fig = el("figure");
        var img = el("img");
        img.src = c.folder + "/" + first.file;
        img.alt = first.alt || "";
        img.loading = "lazy";
        var cap = el("figcaption");
        cap.appendChild(el("span", "aviva-river-name", c.name));
        cap.appendChild(el("span", "aviva-river-count",
          c.photos.length + (c.photos.length === 1 ? " frame" : " frames")));
        fig.appendChild(img);
        fig.appendChild(cap);
        a.appendChild(fig);
        li.appendChild(a);
        river.appendChild(li);
      });
    }

    /* the rooms */
    var rooms = document.querySelector("[data-rooms]");
    if (rooms) {
      data.collections.forEach(function (c) {
        var section = el("section", "aviva-room");
        section.id = c.id;
        section.setAttribute("aria-labelledby", c.id + "-h");
        var head = el("div", "aviva-room-head");
        head.appendChild(el("p", "aviva-eyebrow", "Collection"));
        var h = el("h2", "aviva-room-name", c.name);
        h.id = c.id + "-h";
        head.appendChild(h);
        head.appendChild(el("p", "aviva-room-note", c.note));
        section.appendChild(head);

        var list = el("ul", "aviva-frames");
        var photos = c.photos.map(function (p) {
          return { src: c.folder + "/" + p.file, title: p.title, line: p.line, alt: p.alt };
        });
        c.photos.forEach(function (p, i) {
          var li = el("li");
          var fig = el("figure", "aviva-frame");
          var btn = el("button", "aviva-frame-mat");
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
          cap.appendChild(el("span", "aviva-frame-title", p.title));
          cap.appendChild(el("span", "aviva-frame-line", p.line));
          cap.appendChild(el("span", "aviva-frame-date", prettyDate(p.date)));
          fig.appendChild(btn);
          fig.appendChild(cap);
          li.appendChild(fig);
          list.appendChild(li);
        });
        section.appendChild(list);
        rooms.appendChild(section);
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
    var form = document.querySelector("[data-aviva-ask]");
    if (form && speech) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var input = form.querySelector("[data-aviva-ask-input]");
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
