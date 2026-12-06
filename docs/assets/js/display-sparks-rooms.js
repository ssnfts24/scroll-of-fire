"use strict";

/*
 * The display Sparks' room knowledge (Dec 5, 2026). Lazy-
 * loaded by the mount at the first ask, on the same road as
 * the room mind: the always-loaded mount stays slim (the
 * page-weight law), and this file, which is heavy only with
 * each room's own live data read off its page, costs no page
 * weight until a visitor actually asks.
 *
 * Every builder reads the page's own standing data — the
 * shelf's cards, the shop's JSON-LD catalogue and family
 * headings, the downloads door's build sections, the
 * calendar and lunar authorities the Sphere page already
 * carries — and hands the room mind a knowledge built from
 * nothing else. Nothing here is copied from a second source,
 * and nothing is guessed: what a page does not hold, the
 * builder does not claim.
 *
 * THE CAST LAW stands whole, as in the mind beside it: this
 * file reads no Spark record, writes no storage, and never
 * touches the visitor's own Spark seat.
 */
(function () {

  /* --------------------------------------------- Shop */

  // The page's own families, read in the page's order: each
  // family heading names the goods whose cards stand under
  // it, until the next heading.
  function shopFamilies() {
    var map = {};
    var family = null;
    var nodes = document.querySelectorAll(
      "h3.goods-family, h4.catalogue-family, article");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.tagName === "H3" || n.tagName === "H4") {
        family = n.textContent.trim();
        continue;
      }
      if (!family) continue;
      var h = n.querySelector("h3, h4");
      if (!h) continue;
      var name = h.textContent.trim();
      if (name && !map[name]) map[name] = family;
    }
    return map;
  }

  function buildShopKb(Mind, Core, goods, featured) {
    var famMap = shopFamilies();
    var items = goods.map(function (good, idx) {
      var family = famMap[good.name] || null;
      return {
        id: "shop-" + idx, name: good.name, line: good.description || "",
        more: good.description || "",
        subjects: family ? [family].concat(Mind.keyWords(family)) : [],
        where: family ? "in " + family : "on the shelves",
        tail: Core.priceLine(good) + (family ? " · " + family : ""),
        priceLine: Core.priceLine(good), group: family || "the shelves",
        links: [{ label: good.name, href: good.url }]
      };
    });
    var topics = [];
    topics.push({ id: "featured", keys: ["featured", "stands forward", "today's shelf", "spotlight", "rotation"],
      line: "Today's featured shelf: " + featured.map(function (g) {
        return g.name + " (" + Core.priceLine(g) + ")";
      }).join(" · ") + ". Every good stands every day; this is a rotation, never a scarcity.",
      links: featured.map(function (g) { return { label: g.name, href: g.url }; }) });
    var priced = goods.filter(function (g) { return g.price != null; });
    if (priced.length) {
      var low = priced.slice().sort(function (a, b) { return a.price - b.price; })[0];
      var high = priced.slice().sort(function (a, b) { return b.price - a.price; })[0];
      topics.push({ id: "cheapest", keys: ["cheapest", "lowest price", "least expensive"],
        line: "The lowest price on the shelves is " + low.name + " at " + Core.priceLine(low) + ".",
        links: [{ label: low.name, href: low.url }] });
      topics.push({ id: "priciest", keys: ["most expensive", "highest price", "priciest"],
        line: "The highest price on the shelves is " + high.name + " at " + Core.priceLine(high) + ".",
        links: [{ label: high.name, href: high.url }] });
    }
    var famNames = [];
    var famGoods = {};
    items.forEach(function (item) {
      var f = item.group;
      if (!famGoods[f]) { famGoods[f] = []; famNames.push(f); }
      famGoods[f].push(item);
    });
    famNames.forEach(function (f) {
      if (f === "the shelves") return;
      var list = famGoods[f];
      var famAnd = f.toLowerCase().replace(/&/g, " and ").replace(/\s+/g, " ").trim();
      topics.push({ id: "family-" + f, keys: [f.toLowerCase(), famAnd, "in " + famAnd],
        line: "In " + f + " stand: " + list.slice(0, 6).map(function (i) { return i.name; }).join(", ") +
          (list.length > 6 ? ", and " + (list.length - 6) + " more on that shelf" : "") + ".",
        links: list.slice(0, 3).map(function (i) { return { label: i.name, href: i.links[0].href }; }) });
    });
    topics.push({ id: "families", keys: ["families", "what kinds", "the shelves", "sections", "what do you sell", "what is here"],
      line: "The goods stand in families: " + famNames.map(function (f) {
        return f + " (" + famGoods[f].length + ")";
      }).join(", ") + ". Ask me by a family, a good's name, or a price.",
      links: [] });
    topics.push({ id: "ember", keys: ["ember", "embers", "discount"],
      line: "Embers are discount credit here: 10 Embers take $1 off a Fourthwall good, up to half its price, and they are earned by living the days, never bought. Sign in with your C.O.R. Account and your purse stands on this page, with a one-use code for the good you choose, made at Fourthwall itself.",
      links: [{ label: "How Buying Works", href: "how-buying-works.html" }] });
    topics.push({ id: "buying", keys: ["how does buying work", "how do i buy", "how buying works", "checkout"],
      line: "Each good's own road is its page at Fourthwall; buying stands there. The plain-words account of the whole road stands at How Buying Works.",
      links: [{ label: "How Buying Works", href: "how-buying-works.html" }] });
    return {
      room: "shop", items: items, topics: topics, doors: [], priced: true, gifted: true,
      giftLead: "These fit those words:",
      missLine: function (part, names) {
        return "Nothing on the shelves goes by the words \"" + part + "\"." +
          (names.length ? " The nearest standing goods are " + names.join(" and ") + "."
            : " Try the words of the thing itself: mug, tee, hoodie, copper, calendar.");
      },
      widenLine: function (group, rest) {
        if (!group) return "Everything on the shelves:";
        return rest ? "The rest of " + group + ":" : "The whole of " + group + ":";
      },
      wholeLine: "Everything on the shelves:"
    };
  }

  /* ------------------------------------------ Library */

  function buildLibraryKb(Mind, cards, archiveHref) {
    var items = cards.map(function (card, idx) {
      var main = card.links[0];
      return {
        id: "lib-" + idx, name: card.name, line: card.description, more: card.description,
        subjects: Mind.LIBRARY_SUBJECTS[main.href] || [],
        where: "on the top shelf", tail: "From the top shelf.",
        priceLine: null, group: "shelf", links: card.links
      };
    });
    var topics = [];
    topics.push({ id: "archive", keys: ["archive", "every file", "all the files", "integrity archive",
        "full archive", "seals", "sha-256", "sha", "verify a file", "verify"],
      line: "The full integrity archive stands behind the door below this shelf: every file, with its SHA-256 seal, in plain order.",
      links: archiveHref ? [{ label: "Open the full archive", href: archiveHref }] : [] });
    return {
      room: "library", items: items, topics: topics,
      doors: [{ label: "Search the Scroll", href: "scroll/search.html" }],
      missLine: function (part, names) {
        return "Nothing on this shelf goes by the words \"" + part + "\"." +
          (names.length ? " The nearest standing things are " + names.join(" and ") + "."
            : " The whole shelf stands below, in plain order.");
      },
      widenLine: function (group, rest) { return rest ? "The rest of the shelf:" : "The whole shelf:"; },
      wholeLine: "The whole shelf:"
    };
  }

  /* --------------------------------------------- Game */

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

  function gameAboutText() {
    var h = document.getElementById("game-build-h");
    if (!h) return null;
    var sec = h.closest("section") || h.parentElement;
    var gp = sec ? sec.querySelector("p") : null;
    return gp ? gp.textContent.trim().replace(/\s+/g, " ").slice(0, 260) : null;
  }

  function buildGameKb(Core, opts) {
    var summary = opts.summary, days = opts.days, todayPos = opts.todayPos;
    var items = Core.WORLDS.map(function (name, pos) {
      var tail = "World " + (pos + 1) + " of the road";
      if (pos === Core.HIDDEN_POSITION) tail = "In the list, and never dealt";
      else if (pos === todayPos) tail += " · today's world";
      else if (days != null && pos === Core.worldPositionForDays(days + 1)) tail += " · tomorrow's world";
      return {
        id: "world-" + pos, name: name, line: "", more: "", subjects: [],
        where: "at world " + (pos + 1) + " of the road", tail: tail,
        priceLine: null, group: "worlds",
        links: [{ label: "The game build", href: "#game-build-h" }]
      };
    });
    var topics = [];
    if (summary && summary.isDayOutOfTime) {
      topics.push({ id: "today", keys: ["today", "world of the day", "dealt today", "today's world"],
        line: "Today is the Day Out of Time, and the road rests: no World of the Day is dealt today. Rest is part of the road.", links: [] });
    } else if (days != null) {
      topics.push({ id: "today", keys: ["today", "world of the day", "dealt today", "today's world"],
        line: "Today's World of the Day is " + Core.worldNameForDays(days) + ". The same world is dealt to every keeper today, by the game's own deal; it is a door, not a duty, and nothing is won or lost by walking it.", links: [] });
      topics.push({ id: "tomorrow", keys: ["tomorrow"],
        line: "Tomorrow's World of the Day is " + Core.worldNameForDays(days + 1) + ", by the same deal.", links: [] });
    }
    topics.push({ id: "count", keys: ["how many worlds", "many worlds", "how many are there", "number of worlds",
        "never dealt", "not dealt", "hidden world", "never dealt world"],
      line: "The road names " + Core.WORLDS.length + " worlds. " + (Core.SPOKEN) +
        " are dealt, one a day; one stands in the list and is never dealt.", links: [] });
    var facts = [];
    var appV = versionNear("app-build-h");
    var gameV = versionNear("game-build-h");
    if (appV) facts.push("Spark. Living Day stands at " + appV + " on this page");
    if (gameV) facts.push("SPARK! Wake the World stands at " + gameV);
    if (facts.length) {
      topics.push({ id: "versions", keys: ["version", "build", "latest", "update", "newest"],
        line: facts.join("; ") + ". The downloads themselves stand on this page with their seals.", links: [] });
    }
    topics.push({ id: "about-game", keys: ["what is the game", "about the game", "wake the world",
        "how does the game work", "how do i play", "how to play"],
      line: gameAboutText() || "Waking worlds is the whole of the game: one world is dealt to every keeper each day, and walking it is the play. No power is sold here, ever.",
      links: [{ label: "The game build", href: "#game-build-h" }] });
    topics.push({ id: "download", keys: ["download", "install", "get the game", "get the app", "android", "phone"],
      line: "The downloads stand on this page with their seals: the app first, the game below it.",
      links: [{ label: "The app build", href: "#app-build-h" }, { label: "The game build", href: "#game-build-h" }] });
    return {
      room: "game", items: items, topics: topics, doors: [],
      missLine: function (part, names) {
        return "No world or fact here goes by the words \"" + part + "\"." +
          (names.length ? " The nearest standing worlds are " + names.join(" and ") + "."
            : " Ask me a world by name, or ask for today's world.");
      },
      widenLine: function (group, rest) { return rest ? "The rest of the road:" : "All the worlds of the road:"; },
      wholeLine: "All the worlds of the road:"
    };
  }

  /* ----------------------------------- the Sphere seat */

  function nextPhase(wanted) {
    if (!window.CodexLunarAuthority) return null;
    var start = new Date();
    for (var i = 0; i < 40; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var r = null;
      try {
        r = window.CodexLunarAuthority.forCivil({
          year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate()
        });
      } catch (e) { return null; }
      if (r && r.name === wanted) return { days: i, date: d, reading: r };
    }
    return null;
  }

  function buildSphereKb(opts) {
    var summary = opts.summary, lunar = opts.lunar;
    var dayLine = opts.dayLine, shortDate = opts.shortDate;
    var items = [];
    var data = window.PatternCalendarData;
    if (data && data.moons) {
      items = data.moons.map(function (moon) {
        return {
          id: "moon-" + moon.idx,
          name: "Moon " + moon.idx + ", the " + moon.name + " moon",
          line: moon.essence + " " + moon.practice,
          more: moon.essence + " " + moon.practice,
          subjects: [moon.name, moon.name + " moon", "moon " + moon.idx, moon.element],
          where: "on Pattern Days " + ((moon.idx - 1) * 28 + 1) + " to " + (moon.idx * 28) + " of the year",
          tail: moon.element + " · " + moon.essence,
          priceLine: null, group: "moons",
          links: [{ label: "The Moons page", href: "moons.html" }]
        };
      });
    }
    var topics = [];
    topics.push({ id: "today", keys: ["today", "what day is it", "what moon are we in", "this moon", "where are we", "the day"],
      line: dayLine(summary) + (summary && summary.moonName
        ? " Moon " + summary.moon + " is the " + summary.moonName + " moon." : ""), links: [] });
    topics.push({ id: "year", keys: ["how long is the year", "364", "thirteen moons", "13 moons",
        "how many moons", "the pattern year", "the pattern calendar"],
      line: "The Pattern year is 13 Moons of 28 days: 364 counted days, and the Day Out of Time standing outside the count.",
      links: [{ label: "The Moons page", href: "moons.html" }] });
    var full = nextPhase("Full Moon");
    if (full) {
      topics.push({ id: "next-full", keys: ["next full moon", "when is the full moon", "full moon", "when does the moon stand full"],
        line: full.days === 0
          ? "The Moon stands full tonight."
          : "The next full Moon stands on " + shortDate(full.date) + ", " +
            full.days + (full.days === 1 ? " day" : " days") + " from today, by the one lunar reckoning.",
        links: [] });
    }
    var newM = nextPhase("New Moon");
    if (newM) {
      topics.push({ id: "next-new", keys: ["next new moon", "when is the new moon", "new moon", "when does the moon turn"],
        line: newM.days === 0
          ? "The Moon is new tonight: the road is dark and the year turns a fresh page."
          : "The next new Moon stands on " + shortDate(newM.date) + ", " +
            newM.days + (newM.days === 1 ? " day" : " days") + " from today, by the one lunar reckoning.",
        links: [] });
    }
    if (lunar) {
      topics.push({ id: "lunar-today", keys: ["the moon tonight", "moon phase", "how lit", "lit tonight", "the moon today"],
        line: "Tonight the Moon is " + lunar.name + ", " + lunar.illuminationPercent + "% lit, by the one lunar reckoning the whole Sphere keeps.",
        links: [] });
    }
    var dootLine = null;
    if (summary && summary.isDayOutOfTime) {
      dootLine = "The Day Out of Time is today: the one day of the year that stands outside the count.";
    } else if (summary && summary.dayOfPatternYear && summary.effectiveDateObject) {
      var left = 365 - summary.dayOfPatternYear;
      var when = new Date(summary.effectiveDateObject.getTime() + left * 86400000);
      dootLine = "The Day Out of Time is the one day of the year outside the count, when no Moon claims the day. " +
        "This year it stands on " + shortDate(when) + ", " + left + (left === 1 ? " day" : " days") + " from today.";
    }
    if (dootLine) {
      topics.push({ id: "doot", keys: ["day out of time", "outside the count", "the rest day", "day out"],
        line: dootLine, links: [{ label: "The Moons page", href: "moons.html" }] });
    }
    return {
      room: "moon", items: items, topics: topics, doors: [],
      missLine: function (part, names) {
        return "Nothing in the reckoning goes by the words \"" + part + "\"." +
          (names.length ? " The nearest standing Moons are " + names.join(" and ") + "."
            : " Ask me a Moon by name or number, or ask when the next full Moon stands.");
      },
      widenLine: function (group, rest) { return rest ? "The rest of the Moons:" : "All thirteen Moons:"; },
      wholeLine: "All thirteen Moons:"
    };
  }

  /* --------------------------------------------- Lost */

  function buildLostKb(roads) {
    function door(name, href, subjects, tail) {
      return {
        id: "door-" + href, name: name, line: tail, more: tail, subjects: subjects,
        where: "among the standing roads home", tail: tail, priceLine: null, group: "doors",
        links: [{ label: "Go to " + name, href: href }]
      };
    }
    var items = [
      door("The Living Sphere", "living-time-sphere.html",
        ["sphere", "living sphere", "calendar", "the year", "living time", "pattern", "today"], "The turning year, whole."),
      door("The Shop", "shop.html",
        ["shop", "buy", "goods", "store", "merch", "mug", "tee"], "The goods and their roads."),
      door("The Library & Downloads", "downloads.html",
        ["library", "downloads", "books", "papers", "files", "read", "archive"], "The shelf and the archive."),
      door("The Downloads Door", "app.html",
        ["app", "android", "phone", "game", "install", "spark living day"], "Spark. Living Day and the game."),
      door("Companions", "companions.html",
        ["companions", "my spark", "the stall", "adopt"], "Your Spark and what it carries."),
      door("The Moons", "moons.html",
        ["moons", "moon", "phases", "thirteen moons"], "The thirteen Moons in plain words."),
      door("The White Paper", "codex-white-paper.html",
        ["white paper", "whitepaper", "framework", "the paper"], "The document the site stands behind."),
      door("Start Here", "start.html",
        ["start", "begin", "new here", "front door", "home", "beginning"], "The front door of the whole place.")
    ];
    return {
      room: "lost", items: items, topics: [
        { id: "where", keys: ["where am i", "what happened", "404", "lost", "this page"],
          line: "You followed a road that does not stand, or its name has changed. Nothing is lost: the day is kept, and the doors stand. Name a place, and I will find its door.", links: [] }
      ],
      doors: roads,
      useSiteUnknown: true,
      missLine: function (part, names) {
        return "No door here goes by the words \"" + part + "\"." +
          (names.length ? " The nearest standing doors are " + names.join(" and ") + "."
            : " Name a place, or take one of the standing roads below.");
      },
      widenLine: function (group, rest) { return "Every door I keep:"; },
      wholeLine: "Every door I keep:"
    };
  }

  window.DisplaySparksRooms = {
    buildShopKb: buildShopKb,
    buildLibraryKb: buildLibraryKb,
    buildGameKb: buildGameKb,
    buildSphereKb: buildSphereKb,
    buildLostKb: buildLostKb
  };
})();
