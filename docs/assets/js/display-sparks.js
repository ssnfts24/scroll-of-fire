/* The display Sparks, standing in their places (Dec 5, 2026).
 *
 * Six of the site's OWN Sparks, each with one job, each plainly
 * framed as the site's cast — never the visitor's own Spark,
 * whose record this file never reads or writes. All reckoning
 * comes from the standing authorities on each page:
 * PatternCalendar for the day, CodexLunarAuthority for the
 * Moon, the shop page's own JSON-LD for the catalogue, and
 * each page's own printed words for versions and shelves.
 * If an authority is missing on a page, the Spark says so
 * plainly in its panel instead of guessing.
 */
(function () {
  "use strict";

  var Core = window.DisplaySparksCore;
  if (!Core) return;

  var CAST_LINE = "One of the site's own Sparks, here to keep this room. Not your Spark; yours is your own.";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function orb(label) {
    var wrap = el("div", "ds-orb");
    wrap.setAttribute("aria-hidden", "true");
    wrap.innerHTML =
      '<svg viewBox="0 0 64 64" width="54" height="54" role="presentation">' +
      '<circle cx="32" cy="32" r="26" fill="#f2b63c"/>' +
      '<circle cx="32" cy="32" r="26" fill="none" stroke="#a86e12" stroke-width="2"/>' +
      '<circle cx="24" cy="24" r="7" fill="#ffe9ad" opacity="0.85"/>' +
      '<circle cx="32" cy="34" r="4.5" fill="#7a4d08"/>' +
      '<circle cx="20" cy="40" r="2.4" fill="#7a4d08"/>' +
      '<circle cx="44" cy="40" r="2.4" fill="#7a4d08"/></svg>';
    wrap.appendChild(el("span", "ds-orb-name", label));
    return wrap;
  }

  function todaySummary() {
    var engine = window.PatternCalendar;
    if (!engine || typeof engine.fromCivilDate !== "function") return null;
    // The site's own road: the day reads at LOCAL midnight, in the visitor's
    // own time zone, exactly as the site Spark reads it (spark-intro.js).
    var tz;
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { tz = undefined; }
    try { return engine.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "midnight" }); }
    catch (e) { return null; }
  }

  function dayLine(summary) {
    if (!summary) return "The calendar could not be read here, so I will not guess at the day.";
    if (summary.isDayOutOfTime) return "Today is the Day Out of Time, the day outside the count.";
    return "Today is Pattern Day " + summary.dayOfPatternYear + ", Moon " +
      summary.moon + ", Day " + summary.day + " of the Pattern year.";
  }

  function panel(mount, title) {
    mount.classList.add("ds-panel");
    mount.appendChild(orb(title));
    var body = el("div", "ds-body");
    body.appendChild(el("h2", "ds-title", title));
    body.appendChild(el("p", "ds-cast", CAST_LINE));
    mount.appendChild(body);
    return body;
  }

  /* ------------------------------------------- Shop Spark */

  function shopSpark() {
    var mount = document.getElementById("display-shop-spark");
    if (!mount) return;
    var body = panel(mount, "The Shop Spark");
    var summary = todaySummary();
    body.appendChild(el("p", "ds-line", "Welcome in. " + dayLine(summary) +
      " I keep this shop: I know every good on its shelves and what each one costs today."));

    var texts = [];
    var scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < scripts.length; i++) texts.push(scripts[i].textContent || "");
    var goods = Core.catalogueFromJsonLdTexts(texts);
    if (!goods.length) {
      body.appendChild(el("p", "ds-line", "The shelves would not open for me just now, so I cannot name a good or a price honestly. The goods themselves stand below, each with its own road."));
      return;
    }

    var featured = Core.featuredForDay(goods, summary ? summary.dayOfPatternYear : 1);
    body.appendChild(el("h3", "ds-sub", "Today's featured shelf"));
    body.appendChild(el("p", "ds-note", "Three goods stand forward today, dealt by the Pattern Day. Every good stands every day; this is a rotation, never a scarcity."));
    var list = el("ul", "ds-list");
    featured.forEach(function (good) {
      var li = el("li");
      var a = el("a", null, good.name);
      a.href = good.url;
      li.appendChild(a);
      li.appendChild(el("span", "ds-price", " — " + Core.priceLine(good)));
      if (good.description) li.appendChild(el("p", "ds-desc", good.description));
      list.appendChild(li);
    });
    body.appendChild(list);

    body.appendChild(el("h3", "ds-sub", "What fits a person who…"));
    var form = el("form", "ds-form");
    var input = el("input");
    input.type = "text";
    input.placeholder = "…loves the night sky, keeps a garden, is learning the calendar";
    input.setAttribute("aria-label", "Describe the person");
    var button = el("button", null, "Ask the Shop Spark");
    button.type = "submit";
    form.appendChild(input);
    form.appendChild(button);
    body.appendChild(form);
    var answer = el("div", "ds-answer");
    body.appendChild(answer);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      answer.textContent = "";
      var fits = Core.fitAnswer(goods, input.value);
      if (!fits.length) {
        answer.appendChild(el("p", "ds-line", "Nothing on the shelves speaks to those words. Try the words of the thing itself: calendar, copper, mug, poster, tee, hoodie, print."));
        return;
      }
      var ul = el("ul", "ds-list");
      fits.forEach(function (good) {
        var li = el("li");
        var a = el("a", null, good.name);
        a.href = good.url;
        li.appendChild(a);
        li.appendChild(el("span", "ds-price", " — " + Core.priceLine(good) +
          ". Its own road is its page at Fourthwall; buying stands there, and I will walk you to the door."));
        ul.appendChild(li);
      });
      answer.appendChild(ul);
    });
  }

  /* ---------------------------------------- Library Spark */

  function librarySpark() {
    var mount = document.getElementById("display-library-spark");
    if (!mount) return;
    var body = panel(mount, "The Library Spark");
    var summary = todaySummary();
    body.appendChild(el("p", "ds-line", "I keep this shelf. " + dayLine(summary) +
      " Ask me for a thing by what it is about, and I will find where it stands here."));

    var items = [];
    var articles = document.querySelectorAll("article.card");
    for (var i = 0; i < articles.length; i++) {
      var h3 = articles[i].querySelector("h3");
      var p = articles[i].querySelector("p");
      var a = articles[i].querySelector("a");
      if (!h3 || !a) continue;
      items.push({
        name: h3.textContent.trim(),
        description: p ? p.textContent.trim() : "",
        url: a.getAttribute("href") || "",
        shelf: "the top shelf"
      });
    }
    if (!items.length) {
      body.appendChild(el("p", "ds-line", "The shelf would not open for me just now. The things themselves stand below with their own roads."));
      return;
    }

    var form = el("form", "ds-form");
    var input = el("input");
    input.type = "text";
    input.placeholder = "…the white paper, the moons, scripture, the app";
    input.setAttribute("aria-label", "What are you looking for");
    var button = el("button", null, "Ask the Library Spark");
    button.type = "submit";
    form.appendChild(input);
    form.appendChild(button);
    body.appendChild(form);
    var answer = el("div", "ds-answer");
    body.appendChild(answer);

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      answer.textContent = "";
      var fits = Core.fitAnswer(items, input.value);
      if (!fits.length) {
        answer.appendChild(el("p", "ds-line", "Nothing on this shelf speaks to those words. The whole shelf stands below, in plain order."));
        return;
      }
      fits.forEach(function (item) {
        var box = el("div", "ds-found");
        var a = el("a", null, item.name);
        a.href = item.url;
        box.appendChild(a);
        box.appendChild(el("p", "ds-desc", "From " + item.shelf + ". " + item.description));
        var speak = el("button", "ds-speak", "Read it aloud");
        speak.type = "button";
        speak.addEventListener("click", function () {
          if (!("speechSynthesis" in window)) {
            speak.textContent = "This device has no voice fitted, so I cannot read aloud here.";
            speak.disabled = true;
            return;
          }
          try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(item.name + ". " + item.description);
            window.speechSynthesis.speak(u);
          } catch (e) {
            speak.textContent = "The voice would not start on this device.";
          }
        });
        box.appendChild(speak);
        answer.appendChild(box);
      });
    });
  }

  /* ------------------------------------------- Game Spark */

  function versionNear(headingId) {
    var h = document.getElementById(headingId);
    if (!h) return null;
    var section = h.closest("section") || h.parentElement;
    if (!section) return null;
    var text = section.textContent || "";
    var m = /v\d+\.\d+(?:\.\d+)?/.exec(text);
    if (m) return m[0];
    var links = section.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var mm = /[-/]v(\d+(?:\.\d+){0,2})(?:[-./]|$)/.exec(links[i].getAttribute("href") || "");
      if (mm) return "v" + mm[1];
    }
    return null;
  }

  function gameSpark() {
    var mount = document.getElementById("display-game-spark");
    if (!mount) return;
    var body = panel(mount, "The Game Spark");
    var summary = todaySummary();
    var days = Core.daysFromSummary(summary);
    if (summary && summary.isDayOutOfTime) {
      body.appendChild(el("p", "ds-line", "Today is the Day Out of Time, and the road rests: no World of the Day is dealt, in the game or here. Rest is part of the road."));
    } else if (days != null) {
      body.appendChild(el("p", "ds-line", "Today's World of the Day is " +
        Core.worldNameForDays(days) + ". The same world is dealt to every keeper today, by the game's own deal; it is a door, not a duty, and nothing is won or lost by walking it."));
    } else {
      body.appendChild(el("p", "ds-line", dayLine(summary)));
    }
    var appV = versionNear("app-build-h");
    var gameV = versionNear("game-build-h");
    var facts = [];
    if (appV) facts.push("Spark. Living Day stands at " + appV + " on this page");
    if (gameV) facts.push("SPARK! Wake the World stands at " + gameV);
    if (facts.length) {
      body.appendChild(el("p", "ds-line", facts.join("; ") +
        ". The downloads themselves stand on this page with their seals. Waking worlds is the whole of the game; no power is sold here, ever."));
    } else {
      body.appendChild(el("p", "ds-line", "The builds' own words would not open for me just now; the downloads stand on this page with their seals, and those are the true numbers."));
    }
  }

  /* ------------------------------ the Sphere's seat Sparks */

  function sphereSeat() {
    var mount = document.getElementById("display-sphere-seat");
    if (!mount) return;
    var summary = todaySummary();
    var seat = Core.restDaySeat(summary);
    var lunar = null;
    if (!seat && window.CodexLunarAuthority && summary) {
      var now = new Date();
      try {
        lunar = window.CodexLunarAuthority.forCivil({
          year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate()
        });
      } catch (e) { lunar = null; }
      seat = Core.moonSeat(lunar);
    }
    if (!seat) { mount.remove(); return; }
    var body = panel(mount, seat.kind === "rest" ? "The Day Out of Time Spark" : "The Moon Spark");
    body.appendChild(el("p", "ds-line", seat.line));
    if (lunar && seat.kind !== "rest") {
      body.appendChild(el("p", "ds-note", "By the one lunar reckoning the whole Sphere keeps: " +
        lunar.name + ", " + lunar.illuminationPercent + "% lit."));
    }
  }

  /* ------------------------------------------- Lost Spark */

  function lostSpark() {
    var mount = document.getElementById("display-lost-spark");
    if (!mount) return;
    var body = panel(mount, "The Lost Spark");
    var summary = todaySummary();
    body.appendChild(el("p", "ds-line", "You have come to a gate that did not open, and that is all that has happened. " +
      dayLine(summary) + " I keep this broken gate; let me walk you somewhere real."));
    var roads = [
      ["living-time-sphere.html", "The Living Sphere"],
      ["shop.html", "The Shop"],
      ["downloads.html", "The Library & Downloads"],
      ["app.html", "The Downloads Door"]
    ];
    var nav = el("nav", "ds-roads");
    nav.setAttribute("aria-label", "Roads home");
    roads.forEach(function (r) {
      var a = el("a", "ds-road", r[1]);
      a.href = r[0];
      nav.appendChild(a);
    });
    body.appendChild(nav);
  }

  function init() {
    shopSpark();
    librarySpark();
    gameSpark();
    sphereSeat();
    lostSpark();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
