/**
 * The account home — the signed-in face of the account
 * page, dressed as what it is (Dec 3, 2026, Aaron's word
 * on the call: "there should be a very obvious wallet…
 * everything should be stylized so people know what
 * they're looking at, not just text boxes… It needs to
 * look like a real game account… and our web account
 * too, everything on the web needs to look like a
 * legitimate professional account").
 *
 * PRESENTATION ONLY. This module reads the keeper's own
 * standing record through the record module's own roads
 * (SparkWholeRecord.refreshStored over its own key) and
 * the companion core's own drawings, and paints four
 * rooms inside the signed-in block of account.html:
 *
 *   - YOUR SPARK: the Spark itself — its own seed-born
 *     figure (the core's renderSVG, the same drawing
 *     every surface uses), its name, its kind and
 *     temperament, the day it was born, today in Living
 *     Time, and its voice line.
 *   - THE EMBER WALLET: the purse made obvious — the
 *     ember mark, the balance the ledger computes, one
 *     plain line saying what Ember is, and the recent
 *     movements as a statement, each in plain words with
 *     its amount. The balance is the record module's own
 *     emberBalance over the record's own ledger; nothing
 *     here counts anything itself, and nothing is written.
 *   - WHAT YOUR SPARK CARRIES: the goods as pictured
 *     tiles (the catalogue's name and DOES line, and how
 *     each came — Bought / Earned / Gifted), the cards as
 *     cards (the First Card first), the honours as
 *     honours, and what the Spark is wearing.
 *   - THE PASSPORT: the Spark's passport code standing in
 *     a plate of its own, with what it is and what it
 *     does said in one plain line, and the road to the
 *     passport door.
 *
 * THE GOVERNING SPARK. What stands here is the Spark
 * standing on THIS device — the passport-seated Spark,
 * the one the keeper's own deliberate acts placed here.
 * This module never reaches into the account's stored
 * copy to present a different Spark, and it writes
 * nothing anywhere: no record write, no sync, no seat
 * change. (The account-record dealer's different-spark
 * fence is a separate, named matter — see the restyle
 * checkpoint of Dec 3, 2026.)
 *
 * FAIL-SOFT, like its neighbours: any missing module,
 * any unreadable record, any failed catalogue read folds
 * the affected room to its plain line and changes
 * nothing else on the page. A device with no standing
 * Spark is told so plainly, with the doors that remedy
 * it — no stand-in Spark is ever presented as the
 * keeper's own.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkAccountHome = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-account-home/1.0.0";

    /* The wardrobe's names — the record module's own
     * table (spark-whole-record.js, WARDROBE_NAME),
     * carried here because that module does not export
     * it; the ids are the game's, and an id this table
     * does not know is shown as itself, never renamed. */
    const WARDROBE_NAMES = {
      "ember-cap": "Ember Cap", "moon-circlet": "Moon Circlet",
      "star-crown": "Star Crown", "comet-crest": "Comet Crest",
      "dawn-wrap": "Dawn Wrap", "river-wrap": "River Wrap",
      "storm-wrap": "Storm Wrap", "petal-trail": "Petal Trail",
      "comet-trail": "Comet Trail", "prism-trail": "Prism Trail",
      "candle-glow": "Candle Glow", "hearth-glow": "Hearth Glow",
      "aurora-glow": "Aurora Glow",
    };
    const SLOT_NAMES = { hat: "Hat", wrap: "Wrap", trail: "Trail", glow: "Glow" };
    /* How a thing came, in plain words — the shelf core's
     * own words (spark-goods-shelf-core.js, ORIGIN_WORDS). */
    const ORIGIN_WORDS = { purchased: "Bought", earned: "Earned", gifted: "Gifted" };

    function wardrobeName(id) {
      return WARDROBE_NAMES[id] || id;
    }
    function originWord(origin) {
      return ORIGIN_WORDS[origin] || "";
    }

    /* ---------------- the wallet ---------------- */

    /* One ledger movement in plain words, from the
     * record module's own parse of the event. The label
     * says the act; the amount is the event's own. */
    function emberEventLine(ev) {
      if (!ev || typeof ev.amount !== "number") return null;
      switch (ev.kind) {
        case "w": return { label: `Witnessed Pattern Day ${ev.day}`, amount: ev.amount };
        case "c": return { label: `Closed Pattern Day ${ev.day}`, amount: ev.amount };
        case "p": return { label: `Practice — Pattern Day ${ev.day}`, amount: ev.amount };
        case "g": return { label: `Garden witness — Pattern Day ${ev.day}`, amount: ev.amount };
        case "v":
          return ev.deep
            ? { label: `The game, gone deep — World ${ev.world}`, amount: ev.amount }
            : ev.par
            ? { label: `The game, at par — World ${ev.world}`, amount: ev.amount }
            : ev.oneShot
            ? { label: `The game, in one shot — World ${ev.world}`, amount: ev.amount }
            : { label: `The game — World ${ev.world}, place ${ev.place}`, amount: ev.amount };
        case "k":
          return ev.great
            ? { label: `A Great Waking — Country ${ev.world}`, amount: ev.amount }
            : { label: `The game — a new country, Country ${ev.world}`, amount: ev.amount };
        case "t":
          return { label: `The game — a giant met, World ${ev.world}`, amount: ev.amount };
        case "m":
          return { label: "The game — the comet met", amount: ev.amount };
        case "f":
          return { label: "The game — a field guide page opened", amount: ev.amount };
        case "s":
          return {
            label: ev.day > 0
              ? `Spent on things for your Spark — Pattern Day ${ev.day}`
              : "Spent on things for your Spark",
            amount: ev.amount,
          };
        case "y": return { label: `Pattern Year ${ev.year}, folded into one line`, amount: ev.amount };
        default: return null;
      }
    }

    /* The wallet's view of a record: the balance the
     * ledger itself computes, whether a year anchor
     * folds the days, and the recent movements — most
     * recent first, in the ledger's canonical order read
     * backwards. Pure over (rec, Whole). */
    function walletView(rec, Whole, limit) {
      let events = (rec && Array.isArray(rec.embers)) ? rec.embers : [];
      /* The ledger's canonical order, by the record
       * module's own reading — the statement never trusts
       * the order the events arrived in. */
      if (Whole && typeof Whole.parseEmbers === "function") {
        events = Whole.parseEmbers(events.join(","));
      }
      const balance = Whole && typeof Whole.emberBalance === "function"
        ? Whole.emberBalance(events) : 0;
      const parsed = (Whole && typeof Whole.parseEmberEvent === "function")
        ? events.map((raw) => Whole.parseEmberEvent(raw)).filter(Boolean) : [];
      const folded = parsed.some((ev) => ev.kind === "y");
      const recent = [...parsed].reverse()
        .map(emberEventLine).filter(Boolean)
        .slice(0, limit || 8);
      return { balance, debt: balance < 0, folded, count: parsed.length, recent };
    }

    /* ---------------- the Spark ---------------- */

    /* The Spark's own facts, read from its passport and
     * its device record. Pure over (rec, parsed, record). */
    function sparkView(rec, parsed, sparkRecord) {
      if (!parsed) return null;
      const c = parsed.companion || {};
      const name = parsed.name || c.name || "Your Spark";
      const kindLine = c.kindName
        ? `${c.kindName} Spark — ${c.temperament || ""}${c.trait ? `, and ${c.trait}` : ""}`
        : "";
      const seedParts = parsed.seedParts || null;
      const bornLine = seedParts && seedParts.patternDay
        ? `Born of its seed on Pattern Day ${seedParts.patternDay}` +
          (seedParts.moon ? `, Moon ${seedParts.moon}` : "")
        : "";
      const days = sparkRecord && Array.isArray(sparkRecord.daysSeen)
        ? sparkRecord.daysSeen.length : 0;
      const voice = rec && (rec.voiceProfile || (rec.voice ? { encoded: rec.voice } : null));
      return { name, kindName: c.kindName || "", kindLine, bornLine, daysSeen: days, hasVoice: Boolean(voice) };
    }

    /* ---------------- what it carries ---------------- */

    /* A card's name as the album knows it: the First Card
     * is the First Card; a Moon card carries its Moon's
     * name; anything else stands under its own id, dressed
     * but never renamed. moonNameFor(n) is the calendar's
     * own naming, injected by the page side. */
    function cardNameFor(id, moonNameFor) {
      if (id === "first-card") return "The First Card";
      const moon = /^moon-(\d{1,2})$/.exec(id || "");
      if (moon && typeof moonNameFor === "function") {
        const name = moonNameFor(Number(moon[1]));
        if (name) return `${name} — Moon Card`;
      }
      if (/^word-/.test(id || "")) return "A Word Card";
      return id;
    }

    /* The carries view of a record. catalogueById maps a
     * good's id to its catalogue row ({name, does}) — the
     * catalogue is the stall's own (spark-goods.json); a
     * good the catalogue does not know stands under its
     * id, honestly. Pure over its inputs. */
    function carriesView(rec, catalogueById, moonNameFor) {
      const goods = Object.keys((rec && rec.goods) || {}).map((id) => {
        const row = catalogueById && catalogueById[id];
        return {
          id,
          name: (row && row.name) || id,
          does: (row && row.does) || "",
          origin: rec.goods[id],
          originWord: originWord(rec.goods[id]),
        };
      });
      const cards = Object.keys((rec && rec.cards) || {}).map((id, i) => ({
        id,
        name: cardNameFor(id, moonNameFor),
        first: i === 0,
        origin: rec.cards[id],
        originWord: originWord(rec.cards[id]),
      }));
      const honours = ((rec && rec.honours) || []).map((id) => ({
        id, name: wardrobeName(id),
      }));
      const wardrobe = Object.keys((rec && rec.wardrobe) || {}).map((slot) => ({
        slot, slotName: SLOT_NAMES[slot] || slot,
        id: rec.wardrobe[slot], name: wardrobeName(rec.wardrobe[slot]),
      }));
      const team = (rec && Array.isArray(rec.team)) ? rec.team : [];
      return { goods, cards, honours, wardrobe, teamCount: team.length };
    }

    /* Which face the home paints, given whether a
     * record stands here and where the dealer's sync
     * stands. Pure, so the proofs can pin it. "waiting"
     * is the honest middle state (Dec 11, 2026): while
     * the record is still travelling, an unloaded seat
     * is NOT an empty seat and an uncounted purse is
     * NOT 0 Embers; only a settled sync (or no dealer,
     * the fail-soft road) may say the device holds
     * nothing. sync = { present, pending, settled,
     * sessionHeld }. */
    function paintMode(hasRecord, sync) {
      if (hasRecord) return "record";
      if (!sync || !sync.present) return "settled";
      if (sync.pending) return "waiting";
      if (sync.sessionHeld && !sync.settled) return "waiting";
      return "settled";
    }

    const api = {
      VERSION,
      WARDROBE_NAMES,
      SLOT_NAMES,
      ORIGIN_WORDS,
      wardrobeName,
      originWord,
      emberEventLine,
      walletView,
      sparkView,
      cardNameFor,
      carriesView,
      paintMode,
    };

    /* ---------------- browser wiring ---------------- */

    if (root && root.document && typeof root.document.getElementById === "function") {
      const doc = root.document;

      function el(id) { return doc.getElementById(id); }
      function make(tag, cls, text) {
        const node = doc.createElement(tag);
        if (cls) node.className = cls;
        if (text != null) node.textContent = text;
        return node;
      }

      function standingSpark() {
        try {
          const Core = root.SparkCompanion;
          if (!Core || !Core.STORAGE_KEY) return null;
          const raw = root.localStorage.getItem(Core.STORAGE_KEY);
          if (!raw) return null;
          const record = JSON.parse(raw);
          if (!record || !Core.parseSeed(record.seed)) return null;
          return { record, companion: Core.generate(record.seed) };
        } catch (e) { return null; }
      }

      /* The account figure's stage is its Whole Record's
       * growth stage — the same stage it stands at everywhere
       * (Spark Visual Standard §5, the site sweep). The whole
       * record this page already holds serves when it stands;
       * otherwise the stored record is read through the
       * module's own road. Any failure gives the born stage. */
      function visualStageOf(spark, wholeHint) {
        try {
          const Core = root.SparkCompanion;
          if (!Core || typeof Core.visualGrowthFor !== "function" || !spark) return 0;
          let whole = wholeHint && wholeHint.passportCode ? wholeHint : null;
          if (!whole) {
            const W = root.SparkWholeRecord;
            if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
              const text = W.readStored(root.localStorage);
              whole = text ? W.parse(text, Core) : null;
            }
          }
          let pdNow = null;
          try {
            const pos = root.SOFTemporalCursor && typeof root.SOFTemporalCursor.resolvePosition === "function"
              ? root.SOFTemporalCursor.resolvePosition(new Date()) : null;
            pdNow = pos ? pos.dayOfPatternYear : null;
          } catch (e2) { pdNow = null; }
          return Core.visualGrowthFor({ whole, seed: spark.record.seed, patternDayNow: pdNow }).stage;
        } catch (e) { return 0; }
      }

      function moonNameFor(n) {
        try {
          const moons = root.PatternCalendarData && root.PatternCalendarData.moons;
          return (moons && moons[n - 1] && moons[n - 1].name) || null;
        } catch (e) { return null; }
      }

      function todayLine() {
        try {
          const Cal = root.PatternCalendar;
          if (!Cal || typeof Cal.fromCivilDate !== "function") return "";
          const t = Cal.fromCivilDate({ date: new Date() });
          if (!t) return "";
          if (t.isDayOutOfTime) return "Today is the Day Out of Time.";
          if (t.isDeepTimeDay) return "Today is the Deep Time Day.";
          if (!t.dayOfPatternYear) return "";
          return `Today is Pattern Day ${t.dayOfPatternYear} — ` +
            `Moon ${t.moon} (${t.moonName}), Day ${t.day}, of Pattern Year ${t.patternYear}.`;
        } catch (e) { return ""; }
      }

      /* The packed data road: the goods catalogue is a packed
       * surface (assets/js/packed-data.js, loaded on demand where
       * a document stands); any refusal falls back to the plain
       * file, and off the page (the bench) the plain road serves. */
      let packedDataReady = null;
      function catalogueFetch(url) {
        if (root.CodexPackedData) return root.CodexPackedData.fetch(url);
        const doc = root.document;
        if (!doc || typeof doc.createElement !== "function") {
          return root.fetch(url);
        }
        if (!packedDataReady) {
          packedDataReady = new Promise((resolve) => {
            let done = false;
            const finish = () => { if (!done) { done = true; resolve(); } };
            try {
              let base = "";
              const tags = doc.getElementsByTagName("script");
              for (let i = 0; i < tags.length; i++) {
                const m = /^(.*\/assets\/js\/)/.exec(tags[i].src || "");
                if (m) { base = m[1]; break; }
              }
              const s = doc.createElement("script");
              s.src = base + "packed-data.js";
              s.onload = finish;
              s.onerror = finish;
              doc.head.appendChild(s);
              setTimeout(finish, 1500);
            } catch (e) { finish(); }
          });
        }
        return packedDataReady.then(() =>
          root.CodexPackedData ? root.CodexPackedData.fetch(url) : root.fetch(url));
      }

      let catalogueById = null;
      function loadCatalogue() {
        if (catalogueById || typeof root.fetch !== "function") {
          return Promise.resolve(catalogueById);
        }
        return catalogueFetch("assets/data/spark-goods.json")
          .then((res) => (res && res.ok ? res.json() : null))
          .then((data) => {
            const list = data && Array.isArray(data.items) ? data.items
              : (data && Array.isArray(data.catalogue) ? data.catalogue : []);
            catalogueById = {};
            for (const row of list) if (row && row.id) catalogueById[row.id] = row;
            return catalogueById;
          })
          .catch(() => { catalogueById = {}; return catalogueById; });
      }

      function paintSpark(rec, parsed, spark) {
        const box = el("acct-home-spark-body");
        if (!box) return;
        box.textContent = "";
        const view = sparkView(rec, parsed, spark && spark.record);
        if (!view) {
          box.appendChild(make("p", "fine",
            "No Spark stands on this device yet, so there is nothing " +
            "to show. Bring yours by its passport, and it will stand here."));
          return;
        }
        if (spark && root.SparkCompanion && root.SparkCompanion.renderSVG) {
          try {
            const fig = make("div", "acct-home-figure");
            /* The account's Spark wears what its record says
             * it wears — the wardrobe and the dressing stand
             * on the figure here as in the apps (the
             * attachment law, Dec 21, 2026). */
            const dress = typeof root.SparkCompanion.dressFor === "function"
              ? root.SparkCompanion.dressFor({ whole: rec, seed: parsed && parsed.seed })
              : null;
            fig.innerHTML = root.SparkCompanion.renderSVG(spark.companion, { stage: visualStageOf(spark, rec), dress });
            fig.setAttribute("role", "img");
            fig.setAttribute("aria-label", `${view.name}, a ${view.kindName} Spark`);
            box.appendChild(fig);
            /* Aaron, Dec 11, 2026: the keeper's Spark has
             * evolved past the flat disc this card used to
             * show. Where the device can grow his 3D body, it
             * stands here in the drawing's place — the same
             * mount the flying Spark wears. The body rides in
             * lazily, only when a Spark stands here to wear
             * it, so the page's first load grows by nothing.
             * Where it cannot be grown, the drawing stands,
             * honestly, as it always did. */
            const growBody = () => {
              /* While a dress stands, the dressed flat
               * figure takes the seat — the 3D body does
               * not wear the dress yet (the house's standing
               * law for a dressed figure). */
              if (dress) return;
              if (!(root.Spark3D && typeof root.Spark3D.mount === "function")) return;
              try {
                const ctrl3d = root.Spark3D.mount(fig, spark.companion, { stage: visualStageOf(spark, rec), px: 132 });
                if (ctrl3d) fig.classList.add("has-3d");
              } catch (e) { /* the drawing stands */ }
            };
            if (root.Spark3D) growBody();
            else {
              try {
                const s3d = doc.createElement("script");
                s3d.src = "assets/js/spark-3d.js?v=20261119-1";
                s3d.onload = growBody;
                doc.head.appendChild(s3d);
              } catch (e) { /* the drawing stands */ }
            }
          } catch (e) { /* no figure rather than a broken one */ }
        }
        let shownName = view.name;
        try {
          const Core = root.SparkCompanion;
          if (spark && Core && typeof Core.displayName === "function") {
            shownName = Core.displayName(spark.record, spark.companion) || shownName;
          }
        } catch (e) { /* the passport's name stands */ }
        box.appendChild(make("p", "acct-home-name", shownName));
        if (view.kindLine) box.appendChild(make("p", "acct-home-kind", view.kindLine));
        if (view.bornLine) box.appendChild(make("p", "fine", view.bornLine));
        if (view.daysSeen) {
          box.appendChild(make("p", "fine",
            `${view.daysSeen} ${view.daysSeen === 1 ? "day" : "days"} witnessed together on this device.`));
        }
        const today = todayLine();
        if (today) box.appendChild(make("p", "fine", today));
        if (view.hasVoice) {
          box.appendChild(make("p", "fine", "Its own voice travels with it, born of its seed."));
        }
      }

      function paintWallet(rec) {
        const box = el("acct-home-wallet-body");
        const balEl = el("acct-wallet-balance");
        if (!box || !balEl) return;
        const Whole = root.SparkWholeRecord;
        const view = walletView(rec, Whole, 8);
        balEl.textContent = Whole && typeof Whole.emberFmt === "function"
          ? Whole.emberFmt(view.balance) : String(view.balance);
        box.textContent = "";
        if (view.debt) {
          box.appendChild(make("p", "acct-wallet-debt",
            `The purse stands ${Whole && typeof Whole.emberFmt === "function" ? Whole.emberFmt(-view.balance) : -view.balance} Ember${view.balance === -10 ? "" : "s"} in debt — ` +
            "goods already delivered are never taken back; new Ember spends " +
            "wait until earnings refill the purse."));
        }
        if (!view.count) {
          box.appendChild(make("p", "fine",
            "No Embers yet. They come from living the days — the first " +
            "witnessed day pays the first ones."));
          return;
        }
        const list = make("ul", "acct-wallet-list");
        for (const line of view.recent) {
          const row = make("li", "acct-wallet-row");
          row.appendChild(make("span", "acct-wallet-what", line.label));
          row.appendChild(make("span",
            line.amount >= 0 ? "acct-wallet-plus" : "acct-wallet-minus",
            (line.amount >= 0 ? "+" : "−") + (Whole && typeof Whole.emberFmt === "function"
              ? Whole.emberFmt(Math.abs(line.amount)) : Math.abs(line.amount))));
          list.appendChild(row);
        }
        box.appendChild(list);
        if (view.folded) {
          box.appendChild(make("p", "fine",
            "A Pattern Year's days fold into one anchor line; the " +
            "balance above is the folded truth."));
        }
        if (view.count > view.recent.length) {
          box.appendChild(make("p", "fine",
            `The last ${view.recent.length} movements stand here; ` +
            `${view.count} stand in the ledger in all.`));
        }
      }

      function paintCarries(rec) {
        const box = el("acct-home-carries-body");
        if (!box) return;
        box.textContent = "";
        const view = carriesView(rec, catalogueById, moonNameFor);
        const empty = !view.goods.length && !view.cards.length &&
          !view.honours.length && !view.wardrobe.length && !view.teamCount;
        if (empty) {
          box.appendChild(make("p", "fine",
            "Your Spark carries nothing yet. What it earns, is given, " +
            "and wakes will stand here."));
          return;
        }
        if (view.goods.length) {
          box.appendChild(make("h4", "acct-home-sub", "Things carried"));
          const grid = make("div", "acct-home-goods");
          for (const good of view.goods) {
            const tile = make("div", "acct-home-good");
            tile.appendChild(make("p", "acct-home-good-name", good.name));
            if (good.does) tile.appendChild(make("p", "acct-home-good-does", good.does));
            if (good.originWord) {
              tile.appendChild(make("p", "acct-home-chip", good.originWord));
            }
            grid.appendChild(tile);
          }
          box.appendChild(grid);
        }
        if (view.cards.length) {
          box.appendChild(make("h4", "acct-home-sub", "Cards"));
          const row = make("div", "acct-home-cards");
          for (const card of view.cards) {
            const plate = make("div", card.first ? "acct-home-card is-first" : "acct-home-card");
            plate.appendChild(make("p", "acct-home-card-name", card.name));
            if (card.originWord) {
              plate.appendChild(make("p", "acct-home-chip", card.originWord));
            }
            row.appendChild(plate);
          }
          box.appendChild(row);
          const album = make("p", "fine");
          const link = make("a", "btn", "Open the card album");
          link.setAttribute("href", "./card-album.html");
          album.appendChild(link);
          box.appendChild(album);
        }
        if (view.honours.length) {
          box.appendChild(make("h4", "acct-home-sub", "Honours — earned by waking"));
          const row = make("div", "acct-home-honours");
          for (const honour of view.honours) {
            const chip = make("span", "acct-home-honour");
            chip.appendChild(make("span", "acct-home-honour-mark", "✦"));
            chip.appendChild(make("span", "", honour.name));
            row.appendChild(chip);
          }
          box.appendChild(row);
        }
        if (view.wardrobe.length) {
          const worn = view.wardrobe
            .map((w) => `${w.slotName}: ${w.name}`).join(" · ");
          box.appendChild(make("h4", "acct-home-sub", "Worn now"));
          box.appendChild(make("p", "fine", worn));
        }
        if (view.teamCount) {
          box.appendChild(make("h4", "acct-home-sub", "The crew"));
          box.appendChild(make("p", "fine",
            `${view.teamCount} ${view.teamCount === 1 ? "friend" : "friends"} aboard, ` +
            "travelling with your Spark."));
        }
      }

      function paintPassport(rec) {
        const codeEl = el("acct-home-passport-code");
        const sumEl = el("acct-home-passport-summary");
        if (!codeEl) return;
        const Whole = root.SparkWholeRecord;
        const Core = root.SparkCompanion;
        if (rec && rec.passportCode) {
          codeEl.textContent = rec.passportCode;
          if (sumEl && Whole && typeof Whole.linkSummary === "function" && Core) {
            try { sumEl.textContent = Whole.linkSummary(rec, Core); }
            catch (e) { sumEl.textContent = ""; }
          }
        } else {
          codeEl.textContent = "No passport stands on this device yet.";
          if (sumEl) sumEl.textContent = "";
        }
      }

      /* The passport card (Dec 19, 2026 — Aaron's rulings
       * of the morning: the cards made better, and the
       * download offered once per account). The card is
       * drawn on the canvas in the app card's own measured
       * layout (the same proportions, zones, and fitting:
       * every line measured and shrunk to its zone, the
       * square in its own tile, the fence wrapped inside
       * the margins, the card grown taller on a narrow face
       * rather than spilling its foot). The figure is the
       * companion core's own drawing (renderSVG), the
       * square the vendored writer's own modules.
       *
       * The download strikes the ACCOUNT's mark, here as
       * in the app: before the strike the button serves;
       * once struck, the button reads the strike and its
       * date and serves no more. The words say plainly
       * what the once is and is not: a picture can be
       * copied like any picture; the once is the ceremony
       * and the record of the striking, and the card's
       * safety stands in its own line. */
      const CARD_STRUCK_WORDS = (date) =>
        "This card has been struck. Its one download was taken on " + date +
        ". The picture is yours wherever you kept it. If the card is lost, " +
        "ask support: on your word alone, the offer can be struck open " +
        "once more. That road stands closed today, waiting on its key; " +
        "it opens when the key is set.";
      const CARD_OPEN_LINE =
        "The card's picture is offered once on this account. Saving it " +
        "strikes the account's mark, here as in the app; after that, this " +
        "button reads the strike instead. The picture itself is a " +
        "picture, copyable like any picture. The once is the ceremony " +
        "and the record of it, and the card's safety stands in its own " +
        "line: it shows the passport, it holds no seed, and the code " +
        "alone moves nothing without the account door.";

      let cardQrLib = null;
      function loadCardQrLib() {
        if (typeof root.qrcode === "function") return Promise.resolve(true);
        if (!cardQrLib) {
          cardQrLib = new Promise((resolve) => {
            try {
              const s = doc.createElement("script");
              s.src = "assets/vendor/qrcode/qrcode.js";
              s.onload = () => resolve(typeof root.qrcode === "function");
              s.onerror = () => resolve(false);
              doc.head.appendChild(s);
            } catch (e) { resolve(false); }
          });
        }
        return cardQrLib;
      }

      function drawAccountCard(rec, parsed, spark) {
        const canvas = el("acct-home-card-canvas");
        if (!canvas || !parsed) return;
        const Core = root.SparkCompanion;
        const c = (parsed && parsed.companion) || {};
        const view = sparkView(rec, parsed, spark && spark.record);
        const name = view ? view.name : "Your Spark";
        const kind = c.kindName
          ? c.kindName + " · " + (c.temperament || "") : "";
        const sp = parsed.seedParts || {};
        const birth = sp.patternDay
          ? "Born Moon " + (sp.moon || "—") + ", Pattern Day " + sp.patternDay
          : "";
        const code = rec.passportCode || "";
        const S = 3; // units: 1 unit = 1dp at 3x
        const W = 340;
        const ctx = canvas.getContext("2d");
        const fit = (text, asked, floor, bold, italic, mono, width) => {
          let size = asked;
          const setF = () => {
            ctx.font = (italic ? "italic " : "") + (bold ? "bold " : "") +
              (size * S) + "px " + (mono ? "monospace" : "sans-serif");
          };
          setF();
          if (ctx.measureText(text).width / S > width) {
            let lo = 7.5, hi = asked;
            for (let i = 0; i < 14; i++) {
              const mid = (lo + hi) / 2;
              size = mid; setF();
              if (ctx.measureText(text).width / S <= width) lo = mid; else hi = mid;
            }
            size = Math.floor(lo * 10) / 10; setF();
          }
          return size;
        };
        const wrap = (sentence, size, width) => {
          ctx.font = size * S + "px sans-serif";
          const out = [];
          let cur = "";
          for (const word of sentence.split(" ")) {
            const trial = cur ? cur + " " + word : word;
            if (cur && ctx.measureText(trial).width / S > width) {
              out.push(cur); cur = word;
            } else cur = trial;
          }
          if (cur) out.push(cur);
          return out;
        };
        // The layout, in the app layout's own numbers.
        let H = W * 0.66;
        const pad = Math.max(14, W * 0.047);
        const figR = H * 0.205, figCx = pad + H * 0.245, figCy = H * 0.245;
        const tx = figCx + figR * 1.30 + 12;
        const textW = W - pad - tx;
        const dividerY = H * 0.52;
        const tile = Math.min(H - dividerY - 22, W * 0.235);
        const tileX = W - pad - tile, tileY = dividerY + 11;
        const bandW = tileX - 12 - pad;
        const fenceText = ["This card shows the passport.",
          "It holds no seed, and nothing carried."];
        let fence = [];
        for (const s of fenceText) fence = fence.concat(wrap(s, 10, bandW));
        const codeBase = dividerY + 44;
        let lastFence = codeBase + fence.length * 14.5;
        if (lastFence > H - 8) H = lastFence + 8;
        canvas.width = W * S;
        canvas.height = Math.round(H * S);
        // body
        const grad = ctx.createLinearGradient(0, 0, 0, H * S);
        grad.addColorStop(0, "#2E2718");
        grad.addColorStop(1, "#1B1712");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(1, 1, W * S - 2, H * S - 2, 22 * S);
        ctx.fill();
        ctx.strokeStyle = "#C9A86A";
        ctx.lineWidth = 1.2 * S;
        ctx.stroke();
        const draw = (text, x, base, size, color, bold, italic, mono) => {
          ctx.font = (italic ? "italic " : "") + (bold ? "bold " : "") +
            (size * S) + "px " + (mono ? "monospace" : "sans-serif");
          ctx.fillStyle = color;
          ctx.fillText(text, x * S, base * S);
        };
        // the figure: the companion core's own drawing
        const finish = (figImg) => {
          if (figImg) {
            const d = figR * 2 * 1.35;
            ctx.drawImage(figImg, (figCx - d / 2) * S, (figCy - d / 2) * S,
              d * S, d * S);
          }
          let ty = H * 0.155;
          draw(name, tx, ty, fit(name, 22, 14, true, false, false, textW),
            "#F2EAD8", true, false, false);
          ty += 23;
          if (kind) draw(kind, tx, ty,
            fit(kind, 13.5, 10, false, false, false, textW),
            "#F5C86B", false, false, false);
          ty += 20;
          if (birth) draw(birth, tx, ty,
            fit(birth, 12.5, 9.5, false, false, false, textW),
            "#B8AE97", false, false, false);
          ctx.fillStyle = "rgba(201,168,106,0.35)";
          ctx.fillRect(pad * S, dividerY * S, (W - 2 * pad) * S, 1);
          draw("THE PASSPORT CODE", pad, dividerY + 20,
            fit("THE PASSPORT CODE", 10, 8.5, false, false, false, bandW),
            "#8A8171", false, false, false);
          draw(code, pad, codeBase,
            fit(code, 14.5, 11, false, false, true, bandW),
            "#F0E8D4", false, false, true);
          let fy = codeBase;
          for (const f of fence) {
            fy += 14.5;
            draw(f, pad, fy, fit(f, 10, 8.5, false, false, false, bandW),
              "#8A8171", false, false, false);
          }
          // the square, in its own tile
          loadCardQrLib().then((ok) => {
            if (!ok || typeof root.qrcode !== "function") return;
            try {
              const qr = root.qrcode(0, "M");
              qr.addData(code);
              qr.make();
              ctx.fillStyle = "#F7F2E6";
              ctx.beginPath();
              ctx.roundRect(tileX * S, tileY * S, tile * S, tile * S, 8 * S);
              ctx.fill();
              const n = qr.getModuleCount();
              const sq = tile - 10;
              const cell = sq * S / n;
              ctx.fillStyle = "#14110B";
              for (let r = 0; r < n; r++) {
                for (let col = 0; col < n; col++) {
                  if (qr.isDark(r, col)) {
                    ctx.fillRect((tileX + 5) * S + col * cell,
                      (tileY + 5) * S + r * cell, cell + 0.5, cell + 0.5);
                  }
                }
              }
            } catch (e) { /* the code stands in print regardless */ }
          });
        };
        if (Core && typeof Core.renderSVG === "function" && spark) {
          try {
            const cardDress = typeof Core.dressFor === "function"
              ? Core.dressFor({ whole: rec, seed: parsed && parsed.seed })
              : null;
            const svg = Core.renderSVG(spark.companion, { stage: visualStageOf(spark, rec), dress: cardDress });
            const img = new Image();
            img.onload = () => finish(img);
            img.onerror = () => finish(null);
            img.src = "data:image/svg+xml;charset=utf-8," +
              encodeURIComponent(svg);
          } catch (e) { finish(null); }
        } else finish(null);
      }

      function paintCard(rec, parsed, spark) {
        const block = el("acct-home-card");
        if (!block) return;
        const acct = root.SparkAccount;
        const sessionHeld = Boolean(acct && typeof acct.session === "function"
          && acct.session());
        if (!rec || !rec.passportCode || !sessionHeld) {
          block.hidden = true;
          return;
        }
        block.hidden = false;
        drawAccountCard(rec, parsed, spark);
        const line = el("acct-home-card-line");
        const btn = el("acct-home-card-download");
        if (line) line.textContent = "Reading the card's mark…";
        if (btn) {
          btn.disabled = true;
          btn.onclick = () => {
            if (typeof acct.cardStrike !== "function") return;
            btn.disabled = true;
            acct.cardStrike().then((r) => {
              const data = (r && r.data) || {};
              if (!data.ok) {
                if (line) line.textContent =
                  "Your account could not strike the card's mark just " +
                  "now, so the picture was not saved. Nothing was struck; " +
                  "try again when the account answers.";
                btn.disabled = false;
                return;
              }
              if (data.alreadyStruck) {
                if (line) line.textContent = CARD_STRUCK_WORDS(data.struckAt);
                btn.textContent = "The card is struck";
                return;
              }
              const canvas = el("acct-home-card-canvas");
              const done = () => {
                if (line) line.textContent =
                  "Saved, and the card is struck. Your account carries " +
                  "the mark from today: this was the card's one download.";
                btn.textContent = "The card is struck";
              };
              if (canvas && canvas.toBlob) {
                canvas.toBlob((blob) => {
                  if (!blob) { done(); return; }
                  const a = doc.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = "passport-card.png";
                  doc.body.appendChild(a);
                  a.click();
                  a.remove();
                  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
                  done();
                }, "image/png");
              } else done();
            }).catch(() => {
              if (line) line.textContent =
                "Your account could not strike the card's mark just " +
                "now, so the picture was not saved. Nothing was struck; " +
                "try again when the account answers.";
              btn.disabled = false;
            });
          };
        }
        if (acct && typeof acct.cardStrikeGet === "function") {
          acct.cardStrikeGet().then((r) => {
            const data = (r && r.data) || {};
            if (!data.ok) {
              if (line) line.textContent =
                "The card's mark could not be read just now. The card " +
                "stands; the download waits for the account's answer.";
              return;
            }
            if (data.struck) {
              if (line) line.textContent = CARD_STRUCK_WORDS(data.struckAt);
              if (btn) {
                btn.disabled = true;
                btn.textContent = "The card is struck";
              }
            } else {
              if (line) line.textContent = CARD_OPEN_LINE;
              if (btn) {
                btn.disabled = false;
                btn.textContent = "Download the card (once)";
              }
            }
          }).catch(() => {
            if (line) line.textContent =
              "The card's mark could not be read just now. The card " +
              "stands; the download waits for the account's answer.";
          });
        }
      }

      /* The dealer's sync standing, in paintMode's
       * shape. Fail-soft: a missing module reads as no
       * dealer at all. */
      function syncStanding() {
        const dealer = root.SparkAccountRecord;
        if (!dealer || typeof dealer.state !== "function") {
          return { present: false, pending: false, settled: 0, sessionHeld: false };
        }
        let st = null;
        try { st = dealer.state(); } catch (e) { st = null; }
        if (!st) return { present: false, pending: false, settled: 0, sessionHeld: false };
        let sessionHeld = false;
        try {
          const acct = root.SparkAccount;
          sessionHeld = Boolean(acct && typeof acct.session === "function" && acct.session());
        } catch (e) { sessionHeld = false; }
        return {
          present: true,
          pending: Boolean(st.pending),
          settled: st.settled || 0,
          sessionHeld,
        };
      }

      /* The waiting face: the seat reads as loading,
       * the wallet as counting — never an empty seat,
       * never a 0 balance; the carries and passport
       * rooms rest at their plain lines, claiming no
       * "nothing here" while the truth still travels. */
      function paintWaiting() {
        const sparkBox = el("acct-home-spark-body");
        if (sparkBox) {
          sparkBox.textContent = "";
          sparkBox.appendChild(make("p", "fine",
            "Your Spark is on its way — your record is still " +
            "travelling to this device."));
        }
        const balEl = el("acct-wallet-balance");
        if (balEl) balEl.textContent = "…";
        const walletBox = el("acct-home-wallet-body");
        if (walletBox) {
          walletBox.textContent = "";
          walletBox.appendChild(make("p", "fine",
            "Counting your Embers — your ledger is still travelling."));
        }
        const carriesBox = el("acct-home-carries-body");
        if (carriesBox) {
          carriesBox.textContent = "";
          carriesBox.appendChild(make("p", "fine",
            "Everything your Spark carries stands here."));
        }
        const codeEl = el("acct-home-passport-code");
        if (codeEl) codeEl.textContent = "";
        const sumEl = el("acct-home-passport-summary");
        if (sumEl) sumEl.textContent = "";
        const cardBlock = el("acct-home-card");
        if (cardBlock) cardBlock.hidden = true;
      }

      function render() {
        const home = el("acct-home");
        if (!home) return;
        const Whole = root.SparkWholeRecord;
        const Core = root.SparkCompanion;
        let rec = null;
        try {
          rec = Whole && Core ? Whole.refreshStored(root.localStorage, Core) : null;
        } catch (e) { rec = null; }
        if (paintMode(Boolean(rec), syncStanding()) === "waiting") {
          paintWaiting();
          return;
        }
        const spark = standingSpark();
        let parsed = null;
        if (rec && rec.passportCode && Core) {
          try { parsed = Core.parsePassportCode(rec.passportCode); } catch (e) { parsed = null; }
        }
        if (parsed && parsed.seed && Core.parseSeed(parsed.seed)) {
          parsed.seedParts = Core.parseSeed(parsed.seed);
        }
        paintSpark(rec, parsed, spark);
        paintWallet(rec);
        loadCatalogue().then(() => paintCarries(rec));
        paintPassport(rec);
        paintCard(rec, parsed, spark);
      }

      function start() {
        render();
        /* The account-record dealer may seat or merge the
         * Spark after sign-in; when its first sync settles,
         * paint again from the record as it then stands. */
        const dealer = root.SparkAccountRecord;
        if (dealer && dealer.ready && typeof dealer.ready.then === "function") {
          dealer.ready.then(() => render()).catch(() => {});
        }
        /* And whenever a sync starts or settles — above
         * all the sync a sign-in kicks, whose record the
         * load-time paint could not wait for (Dec 11,
         * 2026: the first-load face stood empty until a
         * reload, because nothing repainted when the
         * record landed). */
        if (typeof root.addEventListener === "function") {
          root.addEventListener("sof:spark-record-sync", () => render());
        }
        /* And whenever the signed-in face itself is shown
         * anew (a sign-in on this page), paint fresh. */
        const inn = el("signed-in");
        if (inn && typeof MutationObserver === "function") {
          new MutationObserver(() => { if (!inn.hidden) render(); })
            .observe(inn, { attributes: true, attributeFilter: ["hidden"] });
        }
        const syncBtn = el("acct-sync-now");
        if (syncBtn) {
          syncBtn.addEventListener("click", () => {
            root.setTimeout(render, 1500);
          });
        }
      }

      if (doc.readyState === "loading") {
        doc.addEventListener("DOMContentLoaded", start);
      } else {
        start();
      }
    }

    return api;
  }
);
