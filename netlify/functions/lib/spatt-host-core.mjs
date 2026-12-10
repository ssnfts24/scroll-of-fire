"use strict";
/*
 * The hosted-shop gate's core (Dec 6, 2026): pure screen,
 * shaping, and handling logic for SPATT's hosted road, so the
 * function, the site tests, and the app's local proof server
 * all run the same gate.
 *
 * The keeping: a store with async getJSON/setJSON/getText/
 * setText over keys in the "spatt-hosted" store:
 *   shop:<slug>  the shop record (never holds a raw key: the
 *                publish key is kept only as its SHA-256 hash;
 *                since v10 it also holds the published keeping
 *                — the fields the phone sent, normalized — the
 *                shop's generated share card, and its seller,
 *                for the multi-shop directory)
 *   page:<slug>  the standing page's HTML, as the phone sent it
 *   held:<slug>  a held page's HTML, waiting on a fix or on
 *                Aaron's release
 *   reports:<slug>  buyer reports' timestamps, the report
 *                road's rate fence (the reports themselves
 *                stand in the governor's log)
 *   suggestions:<slug>  the shop's sent suggestions:
 *                [{at, to, text}] — the suggestion road's
 *                duplicate fence and day fence read it; the
 *                governor's log carries the same sending in
 *                words
 *   hostnames    the own-name map (Dec 9, 2026): {domain:
 *                slug} — a shop's own name, written by the
 *                name roads and read by the serve road when
 *                a request arrives on that name
 *   visits:<slug>  the visit counter (Dec 9, 2026): {total,
 *                months: {"YYYY-MM": n}} — a plain count of
 *                the shop front's serves, for the keeper's
 *                telling. Counts only: no visitor is named,
 *                followed, or remembered, ever
 *   log          the governor's log, in order, capped
 *   founding     the founding list: [{name} or {fingerprint}]
 *
 * The gate's decisions: a name screen at claiming, a page
 * screen at every publish, and Aaron's hand over all of it
 * (unpublish, and release of a hold). Publishing itself
 * rests on the publish key and the page screen alone —
 * whoever has the app paid for it (Aaron's ruling,
 * Dec 8, 2026), so no founding staging holds a publish.
 * Every decision is written to the log with its rule.
 */

import { createHash, timingSafeEqual } from "node:crypto";
import {
  RULES_VERSION, GOVERNOR, NAME_SHAPE, NAME_MIN, NAME_MAX,
  RESERVED_NAMES, PROHIBITED,
} from "./spatt-rules.mjs";
import {
  COLORWAYS, WARDROBE, DRESS_STYLES, THEMES,
  colorwayById, wardrobeById, dressById, paletteFor, themeById, colourwayPieceById,
} from "./spatt-dress.mjs";
import {
  patternReading, windowOpen, attachMoonFor, priceIdFor,
  createPieceCheckoutSession, outsideWindowWords,
} from "./spatt-charge-core.mjs";

export { RULES_VERSION, GOVERNOR, RESERVED_NAMES, PROHIBITED };
export { COLORWAYS, WARDROBE, DRESS_STYLES, THEMES };

const LOG_CAP = 500;
const PAGE_CAP = 2_500_000; /* the seller's page, banner and all */

/* v10 standing numbers, named once. The lightness budget,
   checked in the suite, because hosted pages must stay
   light on cheap phones and slow connections, stands in two
   named parts: FRAME_BUDGET caps what the house frame
   (trust lines, the report thread, the card's meta) adds to
   ANY served page; FLOOR_BUDGET caps what the buyer Spark's
   floor adds on the rare page that carries no Spark of its
   own (its seat and its answering mind — the same mind the
   app's own pages carry at full size, and the parity law
   forbids thinning the web side). The stopped run's single
   6,000 figure was set for the frame before the buyer-
   Spark floor was ruled into it; the two numbers stand
   here rather than one silently broken one. And the
   directory's find box wakes when this many shops stand
   (a screenful). */
export const FRAME_BUDGET = 6000;
export const FLOOR_BUDGET = 8000;
export const FIND_TRIGGER = 8;

/* The dressed road's budget (Dec 8, 2026, the hosted-page
   rebuild): a shop whose keeping stands is no longer served
   its stored page with a foot appended — the serve road
   recomposes the page (the new template: a professional
   re-skin in the shop's own palette, the living Spark seat,
   the short seller line, the house foot). What it may weigh
   is therefore measured NET, against the stored page it
   recomposes: the template removes the old seat card, the
   shopfront box, the duplicated keeper's-seat words, the
   machinery paragraphs, and the maker's colophon, and adds
   its own style, seat, and engine. DRESS_BUDGET caps that
   net addition. It is a larger number than the frame's
   because the dressed road carries a whole page's dress,
   where the frame carries a foot; it stands here named,
   in the open, rather than the frame's number silently
   breaking — the same honesty this file kept when the
   floor's budget was named beside the frame's. Measured
   on the bare-page worst case (a page of a hundred bytes,
   where the template removes nothing), the whole dress —
   style, seat, the seat's engine with the buyer mind at
   parity, and the house foot — lands just under it; a
   real generator page nets less, because the template
   removes the old furniture as it builds. Wave two
   (Dec 9, 2026) grew the number by measurement, in the
   open, the same way: the plain dressed serve nets
   34,277 on the bare page, and the whole two-wave
   catalogue standing at once (the showcase's measure:
   every piece's markup, bands and motes, the tone and
   breath engines, the test line) nets 36,808 — the
   worst case this budget now stands above, with the
   tests pinning both measures. The own-name build
   (Dec 9, 2026) grew it again the same way, by
   measurement: the plain dressed serve nets 35,656
   (the Longer Table's dress rules ride every dressed
   page), and the showcase — the whole two-wave
   catalogue, the Longer Table's roads, the Month's
   Telling standing as a sample, and the Quiet Roof
   proposal's note — nets 39,413, the worst case this
   number now stands above. The purchasables build
   (Dec 9, 2026) grew it again the same way, by
   measurement, in the open: the pages upgrade puts a
   visible keyboard focus on every dressed page (the
   dress stylesheet's :focus-visible rule), and the
   plain dressed serve now nets 37,829 on the bare page
   while the whole catalogue standing at once nets
   41,564 — the worst case this number now stands
   above. The second purchasables wave (Dec 9, 2026)
   grew it again the same way, by measurement, in the
   open: thirty more pieces stand in the catalogue, the
   dress stylesheet carries their rules on every dressed
   page, and the plain dressed serve now nets 43,154 on
   the bare page while the whole seventy-two-piece
   catalogue standing at once nets 48,933 — the worst
   case this number now stands above. */
export const DRESS_BUDGET = 52500;

/* ---------- the page-dressing catalogue (Dec 8, 2026) ---------- */

/*
 * The dressing a hosted page can wear: openings and
 * animations, designed as goods (the build record carries
 * the proposed prices for Aaron's eye; this module carries
 * only the vocabulary — an id stands on a page only because
 * this catalogue holds it, exactly as a wardrobe family
 * stands only because the dress roster holds it).
 *
 * The fences, standing over every piece: cosmetic only,
 * never advantage, never a price or a promise; a piece
 * never covers the goods or the trust block; the trust
 * block and the report road render identical, bought or
 * not; every motion rests under prefers-reduced-motion;
 * every animation is transform or opacity, so the page
 * stays fast on a mid phone. Moonlight is Moon-windowed
 * under the standing window law: it is sold only while
 * its Moon stands, and what was bought stays carried.
 */
export const OPENINGS = [
  { id: "first-light", name: "First Light" },
  { id: "heralds-arrival", name: "The Herald's Arrival" },
  { id: "the-turning", name: "The Turning" },
  /* wave two (Dec 9, 2026): the composed entrance — the
     header settles, the goods arrive in order, and only
     then does the Spark greet, the way a market opens. */
  { id: "the-market-opens", name: "The Market Opens" },
];
export const DRESSING = [
  { id: "settling-shelves", name: "Settling Shelves" },
  { id: "travelling-light", name: "The Travelling Light" },
  { id: "living-border", name: "Living Border" },
  { id: "spark-at-leisure", name: "The Spark at Leisure" },
  { id: "moonlight", name: "Moonlight", windowed: true },
  /* ---- wave two (Dec 9, 2026): the expansion Aaron
     asked for from his own page — a good amount of
     animations, and new kinds beyond animation. The
     fences above stand over every piece whole. A piece
     with a `kind` competes for one seat of that kind:
     the record's own choice names the stage; the first
     standing theme dresses the page; seat dresses and
     the rest wear together. ---- */
  /* entrance and idle life for the page's parts */
  { id: "header-settling", name: "The Header Settles" },
  { id: "goods-arriving", name: "The Goods Arrive" },
  { id: "spark-at-work", name: "The Spark at Work" },
  /* the page's light follows the Day Turn's breathing —
     the wash reads the visitor's own clock in the
     house's broad watches (the Turning, the Deep, the
     Light); the record carries no sunset, so the piece
     claims the visitor's day, never the shop's Pattern
     hour, and says so in the build record. */
  { id: "the-days-breath", name: "The Day's Breath" },
  /* weather, only where the record honestly carries it:
     this piece renders nothing at all unless the shop's
     keeping carries a sky word from the closed
     vocabulary the reader holds (rain, snow, sun, storm,
     still) — the seller's own word about their sky,
     never a fetched forecast, never an invented one. */
  { id: "the-sellers-sky", name: "The Seller's Sky" },
  /* the ceremonies: each stands only while the record
     carries its occasion — a good marked new, the
     seller's own sale words. No record, no ceremony:
     the gate invents neither a new good nor a sale. */
  { id: "new-at-the-table", name: "New at the Table" },
  { id: "sale-day", name: "Sale Day" },
  /* the Moon family: one windowed piece per Moon, each
     carrying its Moon in the catalogue as Moonlight
     carries its in the record. The window law governs
     their selling, as it governs Moonlight's; what was
     bought stays carried. */
  { id: "seed-flame", name: "Seed Flame", windowed: true, moon: "Seed Flame" },
  { id: "root-waters", name: "Root Waters", windowed: true, moon: "Root Waters" },
  { id: "breath-gate", name: "Breath Gate", windowed: true, moon: "Breath Gate" },
  { id: "stone-witness", name: "Stone Witness", windowed: true, moon: "Stone Witness" },
  { id: "living-word", name: "Living Word", windowed: true, moon: "Living Word" },
  { id: "fire-trial", name: "Fire Trial", windowed: true, moon: "Fire Trial" },
  { id: "crown-balance", name: "Crown Balance", windowed: true, moon: "Crown Balance" },
  { id: "deep-mirror", name: "Deep Mirror", windowed: true, moon: "Deep Mirror" },
  { id: "return-path", name: "Return Path", windowed: true, moon: "Return Path" },
  { id: "builders-hand", name: "Builder's Hand", windowed: true, moon: "Builder's Hand" },
  { id: "star-remembrance", name: "Star Remembrance", windowed: true, moon: "Star Remembrance" },
  { id: "river-of-signs", name: "River of Signs", windowed: true, moon: "River of Signs" },
  { id: "completion-seal", name: "Completion Seal", windowed: true, moon: "Completion Seal" },
  /* the new kinds beyond animation */
  { id: "lit-stage", name: "The Lit Stage", kind: "stage" },
  { id: "market-stall", name: "The Market Stall", kind: "stage" },
  { id: "night-market", name: "The Night Market Dress", kind: "theme" },
  { id: "first-light-dress", name: "The First Light Dress", kind: "theme" },
  { id: "lantern-seat", name: "The Lantern Seat", kind: "seat" },
  { id: "garland-seat", name: "The Garland Seat", kind: "seat" },
  { id: "the-page-tone", name: "The Page Tone", kind: "tone" },
  /* ---- the second purchasables wave (Dec 9, 2026;
     Frieze's design paper; every price RULED by Aaron
     the same evening — "Okay. Go for that. I approve
     all of it."). Thirty pieces in five families, under
     the fences above whole: buy once, own forever,
     select and unselect forever, never sold twice to
     its owner; useful or beautiful, never advantage;
     the trust block and the report road identical
     bought or not. ---- */
  /* family 1: the app five's page-side kin — the same
     motions, standing on the page, named as a pair
     with their app twins wherever the catalogue speaks */
  { id: "grand-arrival-page", name: "The Grand Arrival (page)" },
  { id: "sparks-page-flourish", name: "The Spark's Page Flourish" },
  { id: "page-breathes", name: "The Page Breathes" },
  { id: "gold-turn", name: "The Gold Turn" },
  { id: "turning-page", name: "The Turning Page" },
  /* family 2: design pieces. A colourway (kind
     "colourway") re-colours the page's accents over its
     own palette and stands only on an unthemed page —
     while a theme stands, the colourway rests. A frame
     (kind "frame") stands around the page or grows its
     tracery through it. A layout (kind "layout")
     rearranges how the page's parts stand — the first
     standing layout governs; the goods, their prices,
     and the trust lines never move in meaning. */
  { id: "ember-colourway", name: "The Ember Colourway", kind: "colourway" },
  { id: "riverlight-colourway", name: "The Riverlight Colourway", kind: "colourway" },
  { id: "deep-field-colourway", name: "The Deep Field Colourway", kind: "colourway" },
  { id: "carved-frame", name: "The Carved Frame", kind: "frame" },
  { id: "full-tracery", name: "The Full Tracery", kind: "frame" },
  { id: "long-table", name: "The Long Table", kind: "layout" },
  { id: "market-rows", name: "The Market Rows", kind: "layout" },
  { id: "story-first", name: "The Story First", kind: "layout" },
  /* family 3: the practical pieces (kind "kept") —
     each stands on the owner's page only, carries only
     the owner's own words and facts from the keeping
     (their gallery, their market days, their approved
     testimonials, their questions and answers), and
     gives no standing anywhere else. SPATT still never
     touches a buyer's money on any of them: every road
     ends at the seller's own pay road, as the free page
     does. A kept piece whose keeping carries nothing
     renders nothing — the gate invents no content. */
  { id: "gallery-wall", name: "The Gallery Wall", kind: "kept" },
  { id: "hours-booking", name: "The Hours and Booking Block", kind: "kept" },
  { id: "gift-road", name: "The Gift Road", kind: "kept" },
  { id: "testimonials-wall", name: "The Testimonials Wall", kind: "kept" },
  { id: "questions-fold", name: "The Questions Fold", kind: "kept" },
  { id: "letter-list", name: "The Letter List", kind: "kept" },
  /* family 4: the seat's wardrobe and ground — clothes
     and ground for the keeper's own Spark at its seat,
     never a different Spark and never a face change.
     Dresses compose: one dress, one ground, one canopy
     may stand together; the seat kinds wear together
     as the wave-two seats do. */
  { id: "travelling-cloak", name: "The Travelling Cloak", kind: "seat" },
  { id: "makers-apron", name: "The Maker's Apron", kind: "seat" },
  { id: "canopy-seat", name: "The Canopy Seat", kind: "seat" },
  { id: "stone-stage", name: "The Stone Stage", kind: "seat" },
  { id: "crowned-seat", name: "The Crowned Seat", kind: "seat" },
  /* family 5: the seasonal and Moon-windowed pieces
     (seasonal: true) — the window law governs the
     whole family, selling AND standing: a piece sells
     only while its window stands, is owned forever
     once bought, and stands on the page only while
     its window stands. (Whether an owned windowed
     piece should also wake outside its window is
     Moonlight's standing open call, Aaron's alone;
     until he rules, window-only standing stands.)
     Windows are named in the Pattern reckoning the
     charge core keeps: a named Moon, a range of Moons,
     every Moon, or the Day Out of Time alone. */
  { id: "first-fire", name: "The First Fire", kind: "seasonal", seasonal: true, windowed: true, moon: "Seed Flame" },
  { id: "long-light", name: "The Long Light", kind: "seasonal", seasonal: true, windowed: true, moons: ["Stone Witness", "Living Word"] },
  { id: "harvest-band", name: "The Harvest Band", kind: "seasonal", seasonal: true, windowed: true, moons: ["Deep Mirror", "Return Path"] },
  { id: "deep-hearth", name: "The Deep Hearth", kind: "seasonal", seasonal: true, windowed: true, moons: ["Star Remembrance", "River of Signs"] },
  { id: "day-out-of-time-dress", name: "The Day Out of Time Dress", kind: "seasonal", seasonal: true, windowed: true, outOfTime: true },
  { id: "turning-year-band", name: "The Turning Year Band", kind: "seasonal", seasonal: true, windowed: true, moons: ["Seed Flame", "Root Waters", "Breath Gate", "Stone Witness", "Living Word", "Fire Trial", "Crown Balance", "Deep Mirror", "Return Path", "Builder's Hand", "Star Remembrance", "River of Signs", "Completion Seal"] },
];
export function openingById(id) { return OPENINGS.find((o) => o.id === id) || null; }
export function dressingById(id) { return DRESSING.find((d) => d.id === id) || null; }

/* Page goods: what a shop can own that its page never
   wears. The printed table card is the first: the shop's
   card for a physical market table, composed from the
   shop's own face and fulfilled by the print road. It
   stands in the owned list with its origin, like any
   piece; the active list can never name it (the reader
   drops it there), because a printed card is a thing in
   the hand, not a dress on a page. Its try-on road is
   the preview clone's: the keeper sees the composed
   card, print-ready, before they buy. */
export const PAGE_GOODS = [
  { id: "table-card", name: "The Printed Table Card" },
];
export function pageGoodById(id) { return PAGE_GOODS.find((g) => g.id === id) || null; }

/* App dressing (Dec 9, 2026, the purchasables build):
   the animations a shop can own that dress the APP,
   never the page — the Spark's arrivals and celebrations,
   table motions, opening flourishes inside SPATT itself.
   They stand in the one catalogue beside the page pieces
   (one reader, one owned list), under the same fences:
   cosmetic only, one plain sentence each (PIECE_LINES
   below), reduced-motion honoured, and nothing bought
   ever covering a function or a trust surface. The
   page's active-dressing reader never sees these ids —
   a page cannot wear an app motion — while the owned
   list accepts them, and the keeping's own appDressing
   list names which stand in the app. Their prices were
   proposals until Aaron ruled every figure in both
   waves on Dec 9, 2026: The Grand Arrival $7, The
   Spark's Flourish $7, the three small motions $2 —
   ruled, as the whole catalogue's prices are ruled.
   (The ruled list prices stand server-side in the
   charge core, for the Ember law; no amount ever
   travels in the catalogue answer.) */
export const APP_DRESSING = [
  { id: "the-grand-arrival", name: "The Grand Arrival" },
  { id: "the-sparks-flourish", name: "The Spark's Flourish" },
  { id: "the-table-breathes", name: "The Table Breathes" },
  { id: "the-coins-turn", name: "The Coin's Turn" },
  { id: "the-turning-table", name: "The Turning Table" },
];
export function appDressingById(id) { return APP_DRESSING.find((d) => d.id === id) || null; }

/* Any piece the catalogue holds, of any kind, by id. */
export function pieceById(id) {
  return openingById(id) || dressingById(id) || pageGoodById(id) || appDressingById(id) || null;
}
export function pieceSide(id) {
  if (appDressingById(id)) return "app";
  if (openingById(id) || dressingById(id) || pageGoodById(id)) return "page";
  return "";
}

/* The one plain sentence for every purchasable piece
 * (Aaron's coherence rule: a piece whose sentence does
 * not explain it does not ship). The page pieces' lines
 * are the two waves' own presentation lines, carried
 * verbatim from their build records (wave one's record
 * §5, wave two's §3 — the lines the Spark speaks when
 * it offers the catalogue); each Moon piece carries the
 * wave's one Moon line with its own Moon named. The app
 * pieces' lines are their design sentences, from the
 * purchasables checkpoint. First Light's line names
 * what it is: the opening every page is born with,
 * never sold. */
const MOON_LINE = (moon) => "While " + moon + " stands, this piece dresses your page in " + moon + "'s own way. What you buy stays yours when the Moon turns.";
export const PIECE_LINES = {
  "first-light": "Your Spark rises at its seat and speaks your greeting — the opening every page is born with, and never sold.",
  "heralds-arrival": "I come in from the top of the page and settle at my seat before I greet.",
  "the-turning": "I walk the whole page as it opens, and speak your season line.",
  "the-market-opens": "Your Spark's light rises like a stall light at opening, then it greets your buyer.",
  "settling-shelves": "Your goods rise and settle into place when the page opens.",
  "travelling-light": "A soft light moves along the page's edge as a visitor scrolls.",
  "living-border": "A drawn border in your family's shapes grows around your banner.",
  "spark-at-leisure": "I drift a little at my seat while the page stands quiet.",
  "moonlight": "In its Moon, a band of moonlight stands under your shop's name.",
  "header-settling": "Your shop's name and greeting settle into place when the page opens.",
  "goods-arriving": "Your goods rise and settle onto the page one by one.",
  "spark-at-work": "While your Spark speaks, its light breathes and it nods at its work.",
  "the-days-breath": "Your page's light follows the visitor's day, morning to deep night.",
  "the-sellers-sky": "Weather over your page, in your own word: rain, snow, sun, storm, or still.",
  "new-at-the-table": "When you mark a good new, your page says so, and your Spark walks to it first.",
  "sale-day": "On a sale day, your own sale words stand in a band under your shop's name.",
  "seed-flame": MOON_LINE("Seed Flame"),
  "root-waters": MOON_LINE("Root Waters"),
  "breath-gate": MOON_LINE("Breath Gate"),
  "stone-witness": MOON_LINE("Stone Witness"),
  "living-word": MOON_LINE("Living Word"),
  "fire-trial": MOON_LINE("Fire Trial"),
  "crown-balance": MOON_LINE("Crown Balance"),
  "deep-mirror": MOON_LINE("Deep Mirror"),
  "return-path": MOON_LINE("Return Path"),
  "builders-hand": MOON_LINE("Builder's Hand"),
  "star-remembrance": MOON_LINE("Star Remembrance"),
  "river-of-signs": MOON_LINE("River of Signs"),
  "completion-seal": MOON_LINE("Completion Seal"),
  "lit-stage": "Your goods stand on a lit stage, under a soft spotlight.",
  "market-stall": "An awning in your family's pattern rises over your goods.",
  "night-market": "Your whole page dressed for a night market.",
  "first-light-dress": "Your whole page dressed in first light. Your family's pattern and lettering stand under it.",
  "lantern-seat": "Your Spark's seat wears a lantern light.",
  "garland-seat": "Your Spark's seat wears a garland of your family's pattern.",
  "the-page-tone": "A soft chime in your family's tone when a visitor chooses to hear it. It never sounds unchosen.",
  "table-card": "Your shop's card for a real market table: its face, its name, and its address, print-ready.",
  "the-grand-arrival": "When your app opens, your Spark crosses the table and settles at its seat before it speaks.",
  "the-sparks-flourish": "When your Spark comes up to show you something, it rises and circles once, then speaks.",
  "the-table-breathes": "Each time you come back to your table, its cards rise and settle softly into place.",
  "the-coins-turn": "When you mark a good sold, a small turn of gold light marks the moment on your table.",
  "the-turning-table": "At the Turning, your table's light warms to gold for a breath as the day turns.",
  /* the second purchasables wave (Dec 9, 2026): each
     line is the design paper's own sentence for the
     piece, carried verbatim — the sentence the Spark
     speaks when it presents the piece. */
  "grand-arrival-page": "Your Spark crosses your page and settles at its seat before it greets your buyer.",
  "sparks-page-flourish": "When your Spark rises to speak on your page, it circles once in its own light, then speaks.",
  "page-breathes": "When a buyer comes back to your page, the whole page breathes once, softly, as it takes its seat.",
  "gold-turn": "When you mark a good sold in your app, your page turns a small coin of gold light beside that good the next time it opens.",
  "turning-page": "In the turning watch of the visitor's day, your page's light warms to gold for a breath.",
  "ember-colourway": "Your page's accents, rules, and lit places take a warm ember colour, under your family's own pattern.",
  "riverlight-colourway": "Your page's accents, rules, and lit places take a cool river colour, under your family's own pattern.",
  "deep-field-colourway": "Your page's accents, rules, and lit places take a deep field green, under your family's own pattern.",
  "carved-frame": "A carved-look frame in your family's geometry stands around your whole page.",
  "full-tracery": "Your family's tracery grows around every part of your page, head, goods, and foot, drawn whole.",
  "long-table": "Your goods stand in one long table down the page, each with its story standing beside it.",
  "market-rows": "Your goods stand in rows across the page, the way stalls stand at a fair.",
  "story-first": "Your shop's own story stands first on your page, and your goods follow after it.",
  "gallery-wall": "A wall on your page where your shop's pictures stand together, each with its own name under it.",
  "hours-booking": "Your open hours and how to book you stand in one plain block on your page, in your own words.",
  "gift-road": "A buyer can choose one of your goods for someone else and leave a short note with it, paying you the same direct way as always.",
  "testimonials-wall": "Words your buyers leave for you stand on a wall on your page, each one shown only after you say yes to it.",
  "questions-fold": "The questions your buyers ask most stand folded on your page, each one opening to your own answer.",
  "letter-list": "A buyer can leave their address on your page to hear from your shop by letter, and the list belongs to you alone.",
  "travelling-cloak": "Your Spark wears a travelling cloak at its seat on your page, in your family's colours.",
  "makers-apron": "Your Spark wears a maker's apron at its seat, the dress of a shop that makes its own goods.",
  "canopy-seat": "A small canopy in your family's pattern stands over your Spark's seat on your page.",
  "stone-stage": "Your Spark's seat stands on a low stage of laid stones on your page.",
  "crowned-seat": "Your Spark's seat stands crowned with your family's tracery, drawn whole around it.",
  "first-fire": "While the Year Gate stands, a first fire burns small at your page's head.",
  "long-light": "While the long days stand, your page's head carries the long light, bright and late.",
  "harvest-band": "While the harvest stands, a band of gathered gold stands under your shop's name.",
  "deep-hearth": "While the deep of the year stands, a hearth glow keeps at your page's head through the dark.",
  "day-out-of-time-dress": "On the Day Out of Time alone, your page stands outside the count, dressed in stillness and one ring of light.",
  "turning-year-band": "While any Moon turns, a thin band at your page's head turns with it, one step for each day of the Moon.",
};
export function pieceLineFor(id) { return PIECE_LINES[id] || ""; }

/* The Page Tone's voices: one tone per wardrobe family,
   each drawn from the thirteen Moon tones that stand in
   the house's record (Seed Flame 144, Root Waters 432,
   Breath Gate 369, Stone Witness 174, Living Word 528,
   Fire Trial 417, Crown Balance 963, Deep Mirror 396,
   Return Path 285, Builder's Hand 741, Star Remembrance
   852, River of Signs 639, Completion Seal 111). The
   chime sounds the family's tone and its fifth above,
   softly, and only ever at the visitor's own choosing. */
export const FAMILY_TONES = {
  "ringed": 396, "hearth": 528, "thirteen-moons": 639,
  "seed-flower": 432, "the-gate": 741, "the-wave": 285,
};

/* ---------- the publish key: hashed at rest, always ---------- */

export function hashKey(key) {
  return createHash("sha256").update(String(key || ""), "utf8").digest("hex");
}
export function fingerprintOf(keyOrHash) {
  const h = /^[0-9a-f]{64}$/.test(keyOrHash || "") ? keyOrHash : hashKey(keyOrHash);
  return h.slice(0, 10);
}

/* ---------- names ---------- */

export function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, NAME_MAX);
}

export function cleanSlug(s) {
  const v = String(s || "").trim().toLowerCase();
  if (v.length < NAME_MIN || v.length > NAME_MAX) return null;
  if (!NAME_SHAPE.test(v)) return null;
  if (v.includes("--")) return null;
  return v;
}

function termHit(text, term) {
  const t = String(text || "").toLowerCase();
  if (!t) return false;
  if (term.includes(" ")) return t.includes(term);
  return new RegExp("(^|[^a-z0-9])" + term + "([^a-z0-9]|$)").test(t);
}

function firstHit(text, terms) {
  for (const term of terms) if (termHit(text, term)) return term;
  return null;
}

/*
 * The name screen. foundingNames: names Aaron put on the
 * founding list by name; his word excepts a name from the
 * reserved refusal. taken: the slugs already claimed.
 */
export function screenName({ slug, display, taken, foundingNames }) {
  const s = String(slug || "");
  if (s.length < NAME_MIN || s.length > NAME_MAX || !NAME_SHAPE.test(s) || s.includes("--")) {
    return {
      ok: false, code: "shape",
      words: "A hosted name is " + NAME_MIN + " to " + NAME_MAX + " characters: small letters, numbers, and hyphens, starting with a letter or number, with no hyphen at either end. \"" + s + "\" does not read that way yet. Shape it so, and ask again.",
    };
  }
  const byFounding = Array.isArray(foundingNames) && foundingNames.includes(s);
  if (!byFounding && RESERVED_NAMES.includes(s)) {
    return {
      ok: false, code: "reserved",
      words: "That name cannot stand under the Codex roof: \"" + s + "\" speaks for the house itself, or for a payment service, and a hosted name must be the shop's own (House Rules: words and pictures). Choose a name that is your shop's own.",
    };
  }
  if (!byFounding) {
    for (const cat of PROHIBITED) {
      const hit = firstHit(s.replace(/-/g, " "), cat.terms) || firstHit(display, cat.terms);
      if (hit) {
        return {
          ok: false, code: "prohibited", rule: cat.rule, term: hit,
          words: "That name cannot stand under the Codex roof: " + cat.line + " (" + cat.rule + " of the House Rules). Choose a name that is your shop's own.",
        };
      }
    }
  }
  if (Array.isArray(taken) && taken.includes(s)) {
    return {
      ok: false, code: "taken",
      words: "That name is taken: another shop already stands at codexofreality.org/spatt/" + s + ". Your shop's sign name does not have to match its address; choose another name for the address, and it is yours while your shop stands.",
    };
  }
  return { ok: true, words: "The name " + s + " stands: it is yours while your shop stands. Your address is codexofreality.org/spatt/" + s + "." };
}

/* ---------- their own name: the domain a shop brings
   (Dec 9, 2026, the own-name build, stage one) ---------- */

/*
 * A shop may bring its own domain name, and its page
 * answers on it. The name lives on the shop's RECORD
 * (rec.ownName), never in the published keeping, so a
 * republish can never clear it; the map that answers it
 * stands in the `hostnames` keeping, name → slug.
 *
 * The name walks three states, and the gate's words keep
 * them distinct, because a name that points is not yet a
 * name that answers:
 *   named    — the keeper wrote it down. Nothing answers.
 *   pointing — the gate's own DNS check found the name
 *              pointing at the house's door, as the
 *              instructions said. The pointing is proven;
 *              the answering waits on the house setting
 *              the name on its serving road.
 *   live     — the serve road has truly answered a
 *              request on the name (proven on test hosts
 *              in this build; across the public internet
 *              it waits on the house's Cloudflare sitting,
 *              the same one the Commons waits on).
 *
 * The pointing target for stage one is the house's own
 * door, named once here: a seller's name points at
 * codexofreality.org (a CNAME for a name with a word in
 * front of it, an ALIAS or ANAME at a bare name, as the
 * records below word it). When the Cloudflare seam
 * stands (stage one of the domain paper's sequence,
 * waiting on Aaron's sitting), the names point at the
 * fallback hostname instead — this one constant changes,
 * and nothing else in the road does.
 */
export const NAME_TARGET = "codexofreality.org";

/* A domain, read generously and shaped strictly: a
   pasted address ("https://www.mariasbakery.com/") reads
   as the name it carries; the name itself must shape as
   labels of small letters, numbers, and hyphens, at
   least two labels deep, with a lettered ending. */
export function cleanDomain(v) {
  let s = String(v || "").trim().toLowerCase();
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "").split(/[/?#]/)[0];
  s = s.replace(/:\d+$/, "").replace(/\.$/, "");
  if (!s || s.length > 253) return null;
  const labels = s.split(".");
  if (labels.length < 2) return null;
  for (const l of labels) {
    if (!l || l.length > 63 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l)) return null;
  }
  if (!/^[a-z]{2,}$/.test(labels[labels.length - 1])) return null;
  return s;
}

/*
 * The domain screen, in screenName's shape: the house's
 * own names are refused (they are the house's to give,
 * not a seller's to bring), and the prohibited words are
 * read over the name's words as over a shop's name.
 * Taken is the handler's to say, from the map.
 */
export function screenDomain(domain) {
  const d = String(domain || "");
  if (d === NAME_TARGET || d.endsWith("." + NAME_TARGET)) {
    return {
      ok: false, code: "house",
      words: "That name is the house's own: a name under codexofreality.org is the house's to give, not a name a shop brings. Bring a name that is your shop's own — one you hold at a registrar — and it can stand here.",
    };
  }
  for (const cat of PROHIBITED) {
    const hit = firstHit(d.replace(/[.-]/g, " "), cat.terms);
    if (hit) {
      return {
        ok: false, code: "prohibited", rule: cat.rule, term: hit,
        words: "That name cannot stand under the Codex roof: " + cat.line + " (" + cat.rule + " of the House Rules). Choose a name that is your shop's own.",
      };
    }
  }
  return { ok: true, words: "The name " + d + " can stand." };
}

/*
 * The exact records the keeper sets where their name is
 * kept, in the registrar's common shape. A name with a
 * word in front (www, shop) points by one CNAME. A bare
 * name cannot CNAME at its root — the world's rule, not
 * the house's — so it points by ALIAS or ANAME where the
 * registrar offers one, and its www points by CNAME
 * either way; the served address is the www name, and
 * the bare name's own redirect is stage one's named
 * rough edge (the domain paper, Part Two §3).
 */
export function dnsRecordsFor(domain) {
  const d = String(domain || "");
  const labels = d.split(".");
  if (labels.length >= 3) {
    return [{ type: "CNAME", host: labels[0], name: d, value: NAME_TARGET }];
  }
  return [
    { type: "ALIAS", host: "@", name: d, value: NAME_TARGET },
    { type: "CNAME", host: "www", name: "www." + d, value: NAME_TARGET },
  ];
}

/* The keeper-facing sentence for a name's state, shared
   by the name roads, the status road, and the telling,
   so the gate never tells the story two ways. */
export function nameStateWords(own) {
  if (!own || !own.name) return "";
  if (own.state === "live") return "Your page answers on your own name, " + own.name + ".";
  if (own.state === "pointing") return "Your own name, " + own.name + ", points true — the gate has checked its pointing. It answers with your page when the house sets the name on the serving road, and your Spark will tell you the day it stands.";
  return "Your own name, " + own.name + ", is written down, and waits for its pointing: set the records your Spark gave you where your name is kept, and then ask for a check.";
}

/* ---------- the published keeping, normalized (v10) ---------- */

/*
 * The fields the phone sends have grown with the app: v9 sent
 * {display, greeting, sparkName, line, goods[{name, line,
 * caption}]}; v10 adds the wardrobe family, where-to-find-me,
 * the contact road, and per-good shelves, choices, hand-over
 * words, prices, and postage. The app's final key spellings
 * were still settling when this build ran, so the gate reads
 * generously: every known spelling of each surface is read
 * here, in ONE reader, and the keeping that comes out is the
 * only shape the rest of the gate (the screen, the share
 * card, the frame, the buyer Spark) ever touches. If the
 * app's final format names a surface differently, this reader
 * is the one place to reconcile.
 *
 * What the keeping never holds: a raw publish key (it never
 * arrives in fields), an exact private stock count (a good's
 * count stays on the seller's side of the table; the keeping
 * carries only the availability words the page itself shows,
 * like "sold out"), and any seller-typed styling (the
 * wardrobe is read as a roster id or not at all).
 */
function str(v, cap) { return typeof v === "string" ? v.slice(0, cap || 300) : ""; }
/* The dressing a record claims, read only against the
   catalogue: an id the catalogue does not hold is dropped,
   as an unknown wardrobe is dropped. Accepts the list as
   the app sends it (an array) or as words. */
function dressingList(v) {
  const raw = Array.isArray(v) ? v : (typeof v === "string" ? v.split(/[\s,]+/) : []);
  const out = [];
  for (const id of raw) {
    const s = String(id || "").trim().toLowerCase();
    if (s && dressingById(s) && !out.includes(s)) out.push(s);
  }
  /* the cap is a fence against a runaway record, sized
     to the catalogue: wave one held five pieces and the
     cap was twelve; wave two holds twenty-seven, and
     the cap stands at thirty-two so the whole catalogue
     can stand at once, as the showcase does. The
     second purchasables wave (Dec 9, 2026) grows the
     dressing catalogue to sixty-two, and the cap grows
     with it, in the open, to sixty-eight — the whole
     catalogue standing at once, with room. */
  return out.slice(0, 68);
}
/* What a shop owns, each piece with its origin in the
   record's own order (earned above gifted above
   purchased, and a house-given piece named as given).
   An entry is a bare id (the buying road's own shape:
   bought) or {id, origin, moon} — a windowed piece
   carries the Moon it was bought in, named in its
   lineage, as the window law requires. An origin word
   outside the vocabulary is not read; the piece stands
   as purchased, the road it almost certainly rode. */
const DRESSING_ORIGINS = ["earned", "gifted", "purchased", "given"];
function dressingOwnedList(v) {
  const raw = Array.isArray(v) ? v : [];
  const out = [];
  for (const e of raw) {
    const id = String((e && typeof e === "object" ? e.id : e) || "").trim().toLowerCase();
    /* a page good (the printed table card) can be owned
       though the page never wears it; the active list's
       own reader still drops it there. An app piece can
       be owned the same way (the purchasables build):
       the owned list is the catalogue's one ledger, and
       each side's active reader fences its own kind. An
       opening can be owned the same way — the Herald's
       Arrival, the Market Opens, and the Turning are
       purchasable goods, and a bought opening must
       persist in the ledger or the charge road could
       sell it twice and the webhook's attach would
       vanish at this reader. (The comment above this
       reader claimed the openings stood here from the
       purchasables build; the code did not read them
       until the second purchasables wave, Dec 9, 2026,
       when the caps test caught the gap. First Light
       stands in the ledger only if a record names it;
       the charge road never sells it.) */
    if (!id || (!dressingById(id) && !pageGoodById(id) && !appDressingById(id) && !openingById(id)) || out.some((o) => o.id === id)) continue;
    const origin = e && typeof e === "object" && DRESSING_ORIGINS.includes(e.origin) ? e.origin : "purchased";
    const entry = { id, origin };
    if (e && typeof e === "object" && e.moon) entry.moon = String(e.moon).slice(0, 40);
    out.push(entry);
  }
  /* sized to the catalogue, as the active list's cap
     is: the whole of both waves, plus the page goods —
     and, since the purchasables build, the five app
     pieces and the openings a shop's record can name,
     so the whole catalogue can stand in one ledger.
     The second purchasables wave (Dec 9, 2026) grows
     the whole catalogue to seventy-two pieces, and
     the cap grows with it, in the open, to eighty —
     the whole catalogue in one ledger, with room. */
  return out.slice(0, 80);
}
/* The app pieces standing in the app, read only against
   the app catalogue: an id the page wears is not read
   here, exactly as the page's reader does not read
   these. */
function appDressingList(v) {
  const raw = Array.isArray(v) ? v : (typeof v === "string" ? v.split(/[\s,]+/) : []);
  const out = [];
  for (const id of raw) {
    const s = String(id || "").trim().toLowerCase();
    if (s && appDressingById(s) && !out.includes(s)) out.push(s);
  }
  return out.slice(0, 5);
}
/* The Longer Table's gained surfaces (Dec 9, 2026, the
   own-name build; the design paper's Part One §2): the
   gallery's pieces and the market-days rows, read in the
   one reader like everything else the keeping holds. A
   gallery picture rides the keeping as a data image the
   seller's phone composed — image shapes only, capped,
   and anything else is not read; a picture in any other
   shape (a road, a file, a stranger's address) never
   stands on a hosted page. The caps are fences against
   a runaway record, in dressingList's manner. */
function galleryList(v) {
  const raw = Array.isArray(v) ? v : [];
  const out = [];
  for (const e of raw) {
    if (!e || typeof e !== "object") continue;
    const pic = typeof e.pic === "string" && e.pic.length <= 120000 && /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(e.pic) ? e.pic : "";
    const piece = { title: str(e.title, 120), line: str(e.line, 300), pic };
    if (piece.title || piece.line || piece.pic) out.push(piece);
  }
  return out.slice(0, 8);
}
function marketDaysList(v) {
  const raw = Array.isArray(v) ? v : [];
  const out = [];
  for (const e of raw) {
    if (!e || typeof e !== "object") continue;
    const row = { market: str(e.market, 120), town: str(e.town, 120), days: str(e.days, 120), hours: str(e.hours, 80) };
    if (row.market || row.days) out.push(row);
  }
  return out.slice(0, 12);
}
/* The practical family's kept content (Dec 9, 2026,
   the second purchasables wave): the testimonials a
   keeper has said yes to, and the questions a keeper
   answers in their own words. The reader IS the
   fence for the wall: a testimonial stands in the
   keeping only with the keeper's own yes on it
   (ok: true, set by the keeper's hand in the app) —
   an entry without the yes is not read at all, so
   nothing a stranger writes can stand on a page
   unbidden, ever. A question stands only with its
   answer: a question the keeper has not answered is
   not read, so the fold never shows a question the
   page cannot answer. */
function testimonialsList(v) {
  const raw = Array.isArray(v) ? v : [];
  const out = [];
  for (const e of raw) {
    if (!e || typeof e !== "object") continue;
    if (e.ok !== true) continue;
    /* the admitted entry carries its yes with it
       (ok: true, in the keeping's own shape): the kept
       block is handed back as the next publish's
       fields, and an approval the shape dropped would
       be an approval the round trip lost — the v10.7
       lesson, learned again on this family's first
       day and pinned by the Gate case in its battery. */
    const t = { name: str(e.name, 80), words: str(e.words || e.text, 300), ok: true };
    if (t.words) out.push(t);
  }
  return out.slice(0, 12);
}
function questionsList(v) {
  const raw = Array.isArray(v) ? v : [];
  const out = [];
  for (const e of raw) {
    if (!e || typeof e !== "object") continue;
    const qa = { q: str(e.q || e.question, 200), a: str(e.a || e.answer, 600) };
    if (qa.q && qa.a) out.push(qa);
  }
  return out.slice(0, 12);
}

function strList(v, capEach, capN) {
  const out = [];
  const push = (s) => { const t = str(s, capEach || 200).trim(); if (t) out.push(t); };
  if (typeof v === "string") v.split(/\r?\n/).forEach(push);
  else if (Array.isArray(v)) v.forEach(push);
  return out.slice(0, capN || 12);
}

export function normalizeFields(fields) {
  const f = fields && typeof fields === "object" ? fields : {};
  const cr = f.contactRoad && typeof f.contactRoad === "object" ? f.contactRoad : null;
  const contactRoad = {
    kind: cr ? str(cr.kind, 12) : (typeof f.contactRoad === "string" ? str(f.contactRoad, 12) : str(f.contactKind, 12)),
    value: cr ? str(cr.value, 300) : str(f.contactValue, 300),
  };
  if (!["email", "link", "none"].includes(contactRoad.kind)) contactRoad.kind = "";
  if (contactRoad.kind === "none") contactRoad.value = "";
  /* the wardrobe family and the codes' dress are read under
     either spelling: several ids stand in both rosters (a
     family and its dress share a name), so a dress-only field
     that names a family is read as that family too */
  const wardrobeRaw = str(f.wardrobe, 40) || (wardrobeById(str(f.dress, 40)) ? str(f.dress, 40) : "");
  const wardrobe = wardrobeRaw;
  /* their own colours, drawn from their own picture
     (Dec 9, 2026; the design paper's Part One §3): the
     phone samples the seller's own banner or mark and
     proposes the closest family pairing and accent from
     what it finds, and the keeper says yes. What stands
     here is that pairing — a family the roster holds and
     an accent from that family's proven set, read under
     the same law as every colour on the page (the line
     is law: no freeform styling, drawn or not) — with
     its origin kept in the record. Where it stands, it
     governs: the keeping's wardrobe and accent ARE the
     drawn pairing, so every reader downstream (the
     palette, the tones, the tracery) wears the drawn
     colours with no second road. */
  const ocRaw = f.ownColours && typeof f.ownColours === "object" ? f.ownColours : null;
  let ownColours = null;
  if (ocRaw) {
    const fam = wardrobeById(str(ocRaw.family, 40));
    const acc = str(ocRaw.accent, 12);
    if (fam && fam.accents.includes(acc)) ownColours = { family: fam.id, accent: acc };
  }
  const keeping = {
    display: str(f.display, 80),
    greeting: str(f.greeting, 300),
    sparkName: str(f.sparkName, 60),
    line: str(f.line, 140),
    seller: str(f.seller || f.sellerName, 80),
    wardrobe: ownColours ? ownColours.family : (wardrobeById(wardrobe) ? wardrobe : ""),
    accent: ownColours ? ownColours.accent : str(f.accent, 12),
    ownColours,
    colorway: colorwayById(str(f.colorway, 40)) ? str(f.colorway, 40) : "",
    dress: dressById(str(f.dress, 40)) ? str(f.dress, 40) : "",
    findMe: strList(f.findMe || f.findme || f.whereToFindMe, 200, 12),
    contactRoad,
    sparkResting: f.spark === "rest" || f.spark === false || f.sparkResting === true,
    /* the rebuild's gained surfaces (Dec 8, 2026): the
       season line the app has sent all along and the gate
       dropped until now; the page's opening; where the
       seat stands — the seller's own section order; and
       the dressing, in the record's own two shapes: what
       the shop OWNS (each piece with its origin — bought
       pieces ride the buying road Aaron designed: the
       Spark presents, the keeper tries a piece on a
       private clone, buys, and the piece attaches here)
       and what stands ACTIVE on the page (the keeper's
       own select and unselect, from their hand, in the
       app). A piece renders only when it is owned AND
       active: the gate reads both lists against the
       catalogue, and an active id the shop does not own
       is dropped here, at the one reader, so no page can
       wear what its record does not hold. */
    seasonLine: str(f.seasonLine, 200),
    dressingOwned: dressingOwnedList(f.dressingOwned),
    dressing: [],
    /* the app pieces standing in the app (the
       purchasables build): the keeping's own list for
       the app's side of the catalogue, fenced by
       ownership below exactly as the page's is. */
    appDressing: [],
    opening: openingById(str(f.opening, 40)) ? str(f.opening, 40) : "",
    seatPlace: f.seatPlace === "head" ? "head" : "table",
    /* wave two's gained surfaces (Dec 9, 2026): the
       seller's sky, in a closed vocabulary — a word
       outside the five is not read, so the Seller's Sky
       piece can only ever wear weather the record
       honestly carries; the seller's sale words, their
       own line, screened like every other line on the
       page; and the goods stage's choice, which stands
       only over a stage piece the shop owns (checked
       below, where the owned list stands). */
    sky: ["rain", "snow", "sun", "storm", "still"].includes(str(f.sky, 12).toLowerCase()) ? str(f.sky, 12).toLowerCase() : "",
    saleLine: str(f.saleLine, 200),
    stage: "",
    /* the Longer Table (Dec 9, 2026): the seller's story
       in their own words, the gallery's pieces, and the
       market-days rows. Extra pages carry the seller's
       words and pictures only — no checkout, no goods
       capacity, no selling machinery stands on them,
       because function is never a purchasable kind (the
       design paper, Part One §2). A kind the record does
       not hold is a plain not-found on its path. */
    story: {
      title: str(f.story && typeof f.story === "object" ? f.story.title : "", 120),
      words: str(f.story && typeof f.story === "object" ? (f.story.words != null ? f.story.words : f.story.text) : (typeof f.story === "string" ? f.story : f.storyText), 4000),
    },
    gallery: galleryList(f.gallery),
    marketDays: marketDaysList(f.marketDays),
    /* the practical family's own kept content (Dec 9,
       2026, the second purchasables wave): the
       testimonials the keeper approved and the
       questions the keeper answered, read under the
       fences at their readers. */
    testimonials: testimonialsList(f.testimonials),
    questions: questionsList(f.questions),
    goods: [],
  };
  /* a family's dress stands in for a dress field the phone
     did not send: one wardrobe, one source */
  if (!keeping.dress && keeping.wardrobe) {
    const fam = wardrobeById(keeping.wardrobe);
    if (fam && dressById(fam.dress)) keeping.dress = fam.dress;
  }
  /* the active dressing is the keeper's selection, and a
     selection stands only over what the shop owns */
  keeping.dressing = dressingList(f.dressing).filter((id) => keeping.dressingOwned.some((o) => o.id === id));
  /* the app's standing pieces likewise: a selection
     stands only over what the shop owns */
  keeping.appDressing = appDressingList(f.appDressing).filter((id) => keeping.dressingOwned.some((o) => o.id === id));
  /* the stage's choice likewise: a stage piece named but
     not owned does not stand; where the record names
     none, the serve road stands the first active stage
     piece the shop owns, and says so in the open. */
  const stageId = str(f.stage, 40).toLowerCase();
  const stagePiece = dressingById(stageId);
  if (stagePiece && stagePiece.kind === "stage" && keeping.dressingOwned.some((o) => o.id === stageId)) keeping.stage = stageId;
  keeping.shelves = strList(f.shelves, 80, 24);
  const goods = Array.isArray(f.goods) ? f.goods : [];
  for (const g of goods.slice(0, 60)) {
    if (!g || typeof g !== "object") continue;
    const choices = [];
    for (const c of (Array.isArray(g.choices) ? g.choices : []).slice(0, 24)) {
      if (!c || typeof c !== "object") continue;
      choices.push({ name: str(c.name, 80), price: str(c.price, 24) });
    }
    keeping.goods.push({
      name: str(g.name, 120),
      line: str(g.line, 300),
      caption: str(g.caption, 200),
      shelf: str(g.shelf, 80),
      price: str(g.price, 24),
      postage: str(g.postage, 24),
      handover: str(g.handover || g.handoverKind || g.handed, 60),
      availability: str(g.availability || g.stockWords, 40),
      /* the new-good mark, the ceremony's occasion: the
         app marks a good new in the seller's own words
         for it (a flag, or the word "new"); anything
         else is not a mark, and no good is new here that
         its record did not say was. */
      fresh: g.fresh === true || g.mark === "new" || g.fresh === "new",
      choices,
    });
  }
  return keeping;
}

/* ---------- the kept fields, read back to their keeper ----------
 * (Dec 9, 2026, the v10.7 companion: the app's dressing
 * fields.) A publish replaces the keeping whole — the
 * keeping is whatever the last publish sent — so the fields
 * a publish does not carry are cleared by it. The dressing
 * family (what the shop owns and wears, its opening, its
 * seat place, its sky and sale words, its stage, its own
 * colours, and the Longer Table's story, gallery, and
 * market days) can be set gate-side, where the phone cannot
 * see it; the app's next publish would then clear it
 * silently. The status road therefore answers its own
 * key-verified holder with those fields, read verbatim from
 * the keeping that stands, so the phone can learn them,
 * show them, and carry them back in every publish — what
 * the keeping holds comes back whole. The shape is the
 * fields shape: normalizeFields reads a kept block it is
 * handed back to the identical keeping, because every value
 * in it already passed the one reader once. Nothing here is
 * buyer-facing: status is key-gated like publish itself. */
export function keptFieldsOf(keeping) {
  if (!keeping || typeof keeping !== "object") return null;
  return JSON.parse(JSON.stringify({
    dressingOwned: keeping.dressingOwned || [],
    dressing: keeping.dressing || [],
    appDressing: keeping.appDressing || [],
    opening: keeping.opening || "",
    seatPlace: keeping.seatPlace || "table",
    sky: keeping.sky || "",
    saleLine: keeping.saleLine || "",
    stage: keeping.stage || "",
    ownColours: keeping.ownColours || null,
    story: keeping.story || { title: "", words: "" },
    gallery: keeping.gallery || [],
    marketDays: keeping.marketDays || [],
    testimonials: keeping.testimonials || [],
    questions: keeping.questions || [],
  }));
}

/* ---------- the page screen ---------- */

/*
 * The page screen reads the published keeping: the shop's
 * name, greeting, and one line; the seller's name (multi-
 * shop); the where-to-find-me lines; and each standing good's
 * name, line, picture caption, shelf, choice names, and
 * hand-over words. The wardrobe is screened as the roster
 * reads it: a known family's name and meaning are house
 * words; an id the roster does not hold is screened as the
 * plain string it is. Returns holds, each with the rule
 * named and the gate's plain words.
 */
export function screenPage(fields) {
  const k = normalizeFields(fields);
  const spots = [];
  if (k.display) spots.push(["the shop's name", k.display]);
  if (k.greeting) spots.push(["the greeting", k.greeting]);
  if (k.line) spots.push(["the shop's line", k.line]);
  if (k.seasonLine) spots.push(["the season line", k.seasonLine]);
  if (k.saleLine) spots.push(["the sale line", k.saleLine]);
  if (k.seller) spots.push(["the seller's name", k.seller]);
  if (k.story) {
    if (k.story.title) spots.push(["the story's title", k.story.title]);
    if (k.story.words) spots.push(["the story", k.story.words]);
  }
  for (const p of k.gallery || []) {
    if (p.title) spots.push(["a gallery piece's title", p.title]);
    if (p.line) spots.push(["a gallery piece's line", p.line]);
  }
  for (const d of k.marketDays || []) {
    if (d.market) spots.push(["a market's name", d.market]);
    if (d.town) spots.push(["a market's town", d.town]);
    if (d.days) spots.push(["a market's days", d.days]);
    if (d.hours) spots.push(["a market's hours", d.hours]);
  }
  /* the practical family's kept words stand on the
     page, so they stand under the screen like every
     other word the page carries (Dec 9, 2026) */
  for (const t of k.testimonials || []) {
    if (t.name) spots.push(["a testimonial's name", t.name]);
    if (t.words) spots.push(["a testimonial", t.words]);
  }
  for (const qa of k.questions || []) {
    if (qa.q) spots.push(["a standing question", qa.q]);
    if (qa.a) spots.push(["a standing answer", qa.a]);
  }
  k.findMe.forEach((l) => spots.push(["a where-to-find-me line", l]));
  for (const s of k.shelves) spots.push(["a shelf's name", s]);
  if (k.wardrobe) {
    const fam = wardrobeById(k.wardrobe);
    spots.push(["the wardrobe", fam ? fam.name + " " + fam.meaning : k.wardrobe]);
  } else if (fields && fields.wardrobe) {
    spots.push(["the wardrobe", String(fields.wardrobe)]);
  }
  if (k.dress) {
    const d = dressById(k.dress);
    spots.push(["the codes' dress", d ? d.name + " " + d.meaning : k.dress]);
  }
  for (const g of k.goods) {
    const label = "the good \"" + (g.name || "unnamed") + "\"";
    if (g.name) spots.push([label, g.name]);
    if (g.line) spots.push([label, g.line]);
    if (g.caption) spots.push([label + "'s picture words", g.caption]);
    if (g.shelf) spots.push([label + "'s shelf", g.shelf]);
    if (g.handover) spots.push([label + "'s hand-over words", g.handover]);
    for (const c of g.choices) if (c.name) spots.push([label + "'s choice \"" + c.name + "\"", c.name]);
  }
  const holds = [];
  for (const cat of PROHIBITED) {
    for (const [where, text] of spots) {
      const hit = firstHit(text, cat.terms);
      if (hit) {
        holds.push({
          rule: cat.rule, category: cat.name, term: hit, where,
          words: "This cannot stand under the Codex roof: " + cat.line + " (" + cat.rule + " of the House Rules), and " + where + " carries \"" + hit + "\". Change it, or keep it on your own ground, where your file still works.",
        });
        break;
      }
    }
  }
  return { ok: holds.length === 0, holds };
}

/* ---------- the founding list ---------- */

/* foundingAdmits stands for the record and for any road
 * that still asks it; the publish road no longer does
 * (Aaron's ruling, Dec 8, 2026 — whoever has the app paid
 * for it). foundingNames still serves the name screen at
 * claiming, where Aaron's word excepts a name. */
export function foundingAdmits(list, { slug, keyHash }) {
  if (!Array.isArray(list)) return false;
  return list.some((e) =>
    (e && e.name && e.name === slug) ||
    (e && e.fingerprint && keyHash && e.fingerprint === keyHash.slice(0, 10)));
}
export function foundingNames(list) {
  return (Array.isArray(list) ? list : []).map((e) => e && e.name).filter(Boolean);
}

/* ---------- the share card (v10) ---------- */

function xmlEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
}
function wrapWords(text, per) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > per) { if (cur) lines.push(cur); cur = w; }
    else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

/*
 * A share card for every shop, drawn at publish from the
 * page's own keeping: the shop's name, its Spark, its one
 * line, in its own dress (the wardrobe family's ground and
 * border geometry; the shop's colorway; the house's Black
 * and Gold as the floor). Drawn as SVG, the format the gate
 * can draw with no raster machinery; where a shop's keeping
 * cannot draw a card, the serve road falls back to the
 * house master card named in the frame's meta.
 */
export function shareCardSVG(keeping, slug) {
  const k = keeping || {};
  const { palette: pal, family: fam } = paletteFor(k);
  const name = k.display || slug || "A hosted shop";
  const line = k.line || k.greeting || "";
  const spark = k.sparkName || "";
  let border = "";
  const a = pal.accent;
  if (fam && fam.border === "moons") {
    for (let i = 0; i < 13; i++) {
      const x = 90 + i * 85;
      border += '<circle cx="' + x + '" cy="70" r="17" fill="none" stroke="' + a + '" stroke-width="3"/><circle cx="' + x + '" cy="70" r="5" fill="' + a + '"/>';
    }
  } else if (fam && fam.border === "flame") {
    for (let i = 0; i < 9; i++) {
      const x = 110 + i * 122;
      border += '<path d="M' + x + ' 96 q 10 -34 0 -52 q -12 20 -4 30 q -10 -6 -8 -18 q -14 22 2 40 z" fill="' + a + '" opacity="0.9"/>';
    }
  } else if (fam && fam.border === "flower") {
    for (let i = 0; i < 7; i++) {
      const x = 120 + i * 160;
      border += '<circle cx="' + (x - 16) + '" cy="72" r="17" fill="none" stroke="' + a + '" stroke-width="2.6"/><circle cx="' + (x + 16) + '" cy="72" r="17" fill="none" stroke="' + a + '" stroke-width="2.6"/>';
    }
  } else if (fam && fam.border === "gate") {
    border = '<rect x="70" y="34" width="14" height="76" fill="' + a + '"/><rect x="1116" y="34" width="14" height="76" fill="' + a + '"/><rect x="70" y="34" width="1060" height="10" fill="' + a + '"/>';
  } else if (fam && fam.border === "wave") {
    border = '<path d="M0 96 q 75 -30 150 0 t 150 0 t 150 0 t 150 0 t 150 0 t 150 0 t 150 0 t 150 0" fill="none" stroke="' + a + '" stroke-width="4"/>';
  } else {
    for (let i = 0; i < 7; i++) {
      const x = 110 + i * 163;
      border += '<circle cx="' + x + '" cy="72" r="19" fill="none" stroke="' + a + '" stroke-width="3"/><circle cx="' + x + '" cy="72" r="5" fill="' + a + '"/>';
    }
  }
  const nameLines = wrapWords(name, 26).slice(0, 2);
  const lineLines = wrapWords(line, 52).slice(0, 2);
  const nameSvg = nameLines.map((l, i) => '<text x="600" y="' + (268 + i * 78) + '" text-anchor="middle" font-family="Georgia, serif" font-size="72" fill="' + pal.text + '">' + xmlEsc(l) + "</text>").join("");
  const lineSvg = lineLines.map((l, i) => '<text x="600" y="' + (440 + i * 40) + '" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="' + pal.muted + '">' + xmlEsc(l) + "</text>").join("");
  const sparkSvg = spark ? '<text x="600" y="392" text-anchor="middle" font-family="Georgia, serif" font-size="30" fill="' + a + '">Kept by ' + xmlEsc(spark) + ", its Shop Spark</text>" : "";
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">'
    + '<rect width="1200" height="630" fill="' + pal.bg + '"/>'
    + '<rect x="18" y="18" width="1164" height="594" fill="' + pal.card + '" stroke="' + pal.line + '" stroke-width="2"/>'
    + border
    + nameSvg + sparkSvg + lineSvg
    + '<text x="600" y="556" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="' + a + '">codexofreality.org/spatt/' + xmlEsc(slug || "") + "</text>"
    + '<text x="600" y="592" text-anchor="middle" font-family="Georgia, serif" font-size="19" fill="' + pal.muted + '">A hosted shop, standing under the Codex roof</text>'
    + "</svg>";
}

/* ---------- the serve frame: trust lines, the report
   thread, and the buyer Spark's floor (v10) ---------- */

/*
 * The two trust lines, drafted for Aaron's exact-text
 * approval (they stand as DRAFT in the record until his word
 * replaces them; the frame speaks them as drafted):
 *   1. "You pay the seller directly through their own link;
 *      the Codex never touches your money."
 *   2. "This page is kept by <Spark name>, last set right on
 *      <date>."
 * The report thread's words, likewise drafted: its summary
 * reads "Report this shop"; its ask reads "Tell the house
 * what is wrong, in your own words. Your report goes to the
 * gate's log, where Aaron reads it; nothing you write stands
 * on this page."; its thanks read "Your report stands with
 * the house. Aaron reads the gate's log, and his hand can
 * take a page down. Thank you for saying it plainly."
 */
export const TRUST_LINE_MONEY = "You pay the seller directly through their own link; the Codex never touches your money.";
export const REPORT_ASK = "Tell the house what is wrong, in your own words. Your report goes to the gate's log, where Aaron reads it; nothing you write stands on this page.";
export const REPORT_THANKS = "Your report stands with the house. Aaron reads the gate's log, and his hand can take a page down. Thank you for saying it plainly.";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function keptDateWords(iso) {
  const d = new Date(iso || "");
  if (isNaN(d.getTime())) return "";
  return MONTHS[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear();
}
export function trustLineKept(keeping, publishedAt) {
  const spark = (keeping && keeping.sparkName) || "its Shop Spark";
  const when = keptDateWords(publishedAt);
  return "This page is kept by " + spark + ", last set right on " + (when || "the day it stood") + ".";
}

function htmlEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/*
 * The buyer Spark's answering mind, as a function string the
 * frame carries. It answers ONLY from K, the published
 * keeping the serve road hands it — the same record the page
 * was generated from — and it is built to be read in tests
 * as plainly as in the browser: gateAnswer(question, K)
 * returns the words. It never invents stock, prices, or
 * promises; an exact count is never in K to give; a contact
 * stands only where the seller put one in.
 */
export function buyerAnswerSource() {
  return [
    "function gateAnswer(q, K) {",
    "  var ql = ' ' + String(q || '').toLowerCase() + ' ';",
    "  var goods = K.goods || [], g = null;",
    "  goods.forEach(function (x) { if (x.name && ql.indexOf(x.name.toLowerCase()) >= 0 && (!g || x.name.length > g.name.length)) g = x; });",
    "  function has() { for (var i = 0; i < arguments.length; i++) if (ql.indexOf(arguments[i]) >= 0) return true; return false; }",
    "  function priceWords(x) {",
    "    var out = x.price || '';",
    "    if (x.choices && x.choices.length) out += (out ? '. Its choices: ' : 'Its choices: ') + x.choices.map(function (c) { return c.name + (c.price ? ', ' + c.price : ''); }).join('; ');",
    "    if (x.postage) out += (out ? '. ' : '') + 'Postage ' + x.postage + ' by post.';",
    "    return out;",
    "  }",
    "  function describe(x) {",
    "    var p = priceWords(x);",
    "    return x.name + ': ' + (x.line || 'the seller has not written a line about it yet.') + (x.handover ? ' Handed over: ' + x.handover + '.' : '') + (x.availability ? ' ' + x.availability + '.' : '') + (p ? ' It stands at ' + p + (p.endsWith('.') ? '' : '.') : ' Ask at the table for its price.');",
    "  }",
    "  var cr = K.contactRoad || { kind: '', value: '' };",
    "  if (has('how many', 'how much stock', 'exact number', 'exactly how many')) return 'This page does not state an exact count, and I answer only from what stands here. For a count, ' + (cr.value ? 'ask the seller by the road they left.' : 'ask the seller in person.');",
    "  if (has('contact', 'email', 'reach', 'phone', 'get in touch', 'write to', 'message the seller')) {",
    "    if (cr.kind === 'email' && cr.value) return 'Write to ' + cr.value + '.';",
    "    if (cr.kind === 'link' && cr.value) return 'Reach the seller here: ' + cr.value + '.';",
    "    if (cr.kind === 'none') return 'This seller takes questions in person, at the table.' + (K.findMe && K.findMe.length ? ' Where to find them, in their words: ' + K.findMe.join(' ') : '');",
    "    return 'The seller left no contact on this page. Ask at the table, in person.';",
    "  }",
    "  if (has('order', 'wrong', 'refund', 'dispute', 'never arrived', 'broken', 'complaint')) return 'I am this shop\\'s face, not the payment company, so I will answer honestly: an order that went wrong on a payment road is settled on that provider\\'s own road, where the payment stands recorded. For the shop itself: ' + (cr.value ? 'the seller\\'s road stands on this page: ' + cr.value + '.' : cr.kind === 'none' ? 'this seller takes questions in person.' : 'the seller is at the table.') + ' A complaint about this page itself can go to the house through the Report this shop thread at the foot of this page.';",
    "  if (has('where', 'find you', 'find them', 'market', 'when are', 'days', 'located', 'directions')) return K.findMe && K.findMe.length ? ('Where to find ' + (K.shop || 'this shop') + ', in the seller\\'s own words: ' + K.findMe.join(' ')) : 'The seller has not stated where to find them beyond this page. Ask at the table, or use the contact road on this page.';",
    "  if (has('shelf', 'shelves', 'section', 'sections', 'group')) { var sh = []; goods.forEach(function (x) { if (x.shelf && sh.indexOf(x.shelf) < 0) sh.push(x.shelf); }); return sh.length ? ('This shop stands on shelves: ' + sh.map(function (nm) { return nm + ' (' + goods.filter(function (x) { return x.shelf === nm; }).map(function (x) { return x.name; }).join(', ') + ')'; }).join('; ') + '.') : 'This shop\\'s goods stand in one row; the seller has not named shelves.'; }",
    "  if (has('how much', 'price', 'cost', 'much is', 'much does')) { if (g) { var p2 = priceWords(g); return p2 ? (g.name + ' stands at ' + p2 + (p2.endsWith('.') ? '' : '.')) : ('Ask at the table for the price of ' + g.name + '.'); } return 'Here is the whole table: ' + goods.map(function (x) { var pp = priceWords(x); return x.name + (pp ? ', ' + pp : ''); }).join('; ') + '.'; }",
    "  if (has('what do you sell', 'what is here', 'what have you', 'show me', 'what do you have')) return (K.shop || 'This shop') + ' sells: ' + goods.map(function (x) { return x.name; }).join('; ') + '. Ask me about any one of them.';",
    "  if (has('do you have', 'do you sell', 'have you got')) return 'What stands on this page is: ' + goods.map(function (x) { return x.name; }).join('; ') + '. If a thing is not in that list, it does not stand here, and I will not invent it.';",
    "  if (has('sold out', 'in stock', 'left')) { if (g) return g.availability ? (g.name + ': ' + g.availability + ', as the page shows.') : 'The page does not mark ' + g.name + ' sold out; what stands here is what the seller published.'; var marked = goods.filter(function (x) { return x.availability; }).map(function (x) { return x.name + ' (' + x.availability + ')'; }).join('; '); return 'The page marks these plainly: ' + (marked || 'nothing is marked sold out or few left') + '.'; }",
    "  if (has('pay', 'checkout', 'venmo', 'paypal', 'cash app')) return 'Pay on ' + (g ? g.name + '\\u2019s' : 'the good\\u2019s') + ' own card: its buttons and codes carry you to the seller\\u2019s own account with that service, and the money lands straight there.';",
    "  if (has('hello', 'hey', ' hi ')) return 'Hello, and welcome to ' + (K.shop || 'this shop') + '. Ask me what things cost, what is in them, or how to reach the seller.';",
    "  if (g) return describe(g);",
    "  return 'I answer only from this page: what ' + goods.map(function (x) { return x.name; }).join(', ') + ' cost, what is in them, and how to pay. For anything past that, ' + (cr.value ? 'reach the seller by the road they left on this page.' : 'the seller is right here at the table.');",
    "}",
  ].join("\n");
}

/* The knowledge the frame hands the buyer Spark: the
   published keeping, cut to what a buyer may be told. No
   counts, no key, nothing behind the table. */
export function buyerKnowledge(keeping) {
  const k = keeping || {};
  return {
    shop: k.display || "",
    spark: k.sparkName || "",
    line: k.line || "",
    findMe: Array.isArray(k.findMe) ? k.findMe : [],
    contactRoad: k.contactRoad || { kind: "", value: "" },
    goods: (k.goods || []).map((g) => ({
      name: g.name, line: g.line, price: g.price, postage: g.postage,
      handover: g.handover, availability: g.availability, shelf: g.shelf,
      fresh: !!g.fresh,
      choices: (g.choices || []).map((c) => ({ name: c.name, price: c.price })),
    })),
  };
}

/* The face that stands where a page carries none of its
   own: the seedless being, in the engine's grammar and
   the house gold — the same construction the site's
   fallback figure carries (PR #550): glowfield, flame
   wrap, motes, speckled orb body at its born scale,
   flame crest, and the one great eye. Aaron's ruling
   (Dec 9, 2026): the Spark's portrayal is the seed-born
   being on every surface; the ring emblem this replaced
   is launcher-icon language only, and it never stands
   as a Spark's person again. The being invents no
   character and names no seat; a page's own true face,
   where it carries one, always stands in its place.
   Built compactly — one lick drawn once and stood nine
   times — so the frame and dress budgets hold. */
function seedlessBeingSvg() {
  const body = "hsl(43 74% 58%)", glow = "hsl(43 85% 72%)", accent = "hsl(88 55% 58%)";
  let licks = "";
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, top = (Math.cos(a) + 1) / 2;
    const s = ((8.5 + 7 * top) * 0.08).toFixed(2);
    licks += '<use href="#gateBeingLick" transform="translate(' + (50 + Math.sin(a) * 32.5).toFixed(1) + " " + (52 - Math.cos(a) * 32.5 * 0.97).toFixed(1) + ") rotate(" + (a * 180 / Math.PI).toFixed(0) + ") scale(1 " + s + ')"' + (i % 3 === 2 ? ' fill="' + accent + '"' : "") + "/>";
  }
  const motePts = [[16.5, 30.5, 1.7], [84.2, 38.2, 1.3], [73.5, 78.6, 1.7], [24.8, 74.9, 1.3], [50.5, 8.9, 1.7]];
  const motes = motePts.map((p, m) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"' + (m === 2 ? ' fill="' + accent + '"' : "") + "/>").join("");
  const speckPts = [[38, 42, 2.2], [61, 38, 1.8], [66, 58, 2.4], [42, 66, 1.9], [55, 70, 1.6], [33, 55, 1.5]];
  const speckles = speckPts.map((p) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>').join("");
  return '<svg viewBox="0 0 100 100" width="62" height="62" aria-hidden="true">'
    + '<defs><radialGradient id="gateBeingGlow"><stop offset="0" stop-color="' + glow + '" stop-opacity="0.16"/><stop offset="0.55" stop-color="' + glow + '" stop-opacity="0.07"/><stop offset="1" stop-color="' + glow + '" stop-opacity="0"/></radialGradient>'
    + '<path id="gateBeingLick" d="M0 0C-4.4 -3.8 -2.4 -7.8 0 -10C2.4 -7.8 4.4 -3.8 0 0Z"/></defs>'
    + '<circle cx="50" cy="52" r="47" fill="url(#gateBeingGlow)"/>'
    + '<g fill="' + glow + '" opacity="0.9">' + licks + "</g>"
    + '<g fill="' + glow + '" opacity="0.8">' + motes + "</g>"
    + '<g transform="translate(50 54) scale(0.8) translate(-50 -54)">'
    + '<circle cx="50" cy="54" r="28" fill="' + body + '"/>'
    + '<g fill="' + glow + '" opacity="0.8">' + speckles + "</g>"
    + '<path transform="translate(50 14) scale(0.65) translate(-50 -14)" opacity="0.7" d="M50 6Q56 16 52 24Q50 27 48 24Q44 15 50 6Z" fill="' + accent + '"/>'
    + '<circle cx="50" cy="52" r="7" fill="#0b0e18"/><circle cx="50" cy="52" r="3.15" fill="' + glow + '"/><circle cx="52.1" cy="49.9" r="1.26" fill="#fff"/>'
    + "</g></svg>";
}
const BEING_SVG = seedlessBeingSvg();

/*
 * The frame the serve road wraps around a standing page:
 * the card's meta in the head (unless the page already
 * carries its own), and at the foot the two trust lines,
 * the buyer Spark's seat where it stands as the floor, and
 * the report thread. The frame is the house's, in the
 * house's plain dress; it never alters the seller's page
 * itself, and it stays inside FRAME_BUDGET.
 *
 * The buyer Spark's seat stands from the frame ONLY where
 * the page carries neither its own seat nor its own
 * shopfront answering machinery: a page the app's generator
 * made already seats its Spark (or rests it, by the seller's
 * own choice, and a rest is never overridden), and the gate
 * reader also honours a resting word in the fields whenever
 * the phone sends one.
 */
/* The frame's pieces, shared by the frame road and the
   dressed road (below), so the house's foot — the trust
   lines, the kept line, the report thread — is built in
   ONE place and can never drift between the two roads.
   The strings are the frame's own, unchanged. */
function shopCardMeta(k, slug) {
  return '<meta property="og:title" content="' + htmlEsc(k.display || slug) + '">'
    + '<meta property="og:description" content="' + htmlEsc(k.line || k.greeting || "A hosted shop, standing under the Codex roof.") + '">'
    + '<meta property="og:type" content="website">'
    + '<meta property="og:url" content="https://codexofreality.org/spatt/' + slug + '">'
    + '<meta property="og:image" content="https://codexofreality.org/spatt/' + slug + '/card.svg">'
    + '<meta name="twitter:card" content="summary_large_image">';
}
function injectCardMeta(page, k, slug) {
  if (/property=["']og:image["']/i.test(page)) return page;
  const meta = shopCardMeta(k, slug);
  if (/<\/head>/i.test(page)) return page.replace(/<\/head>/i, meta + "</head>");
  if (/<head[^>]*>/i.test(page)) return page.replace(/<head[^>]*>/i, (m) => m + meta);
  return meta + page;
}
/* ---------- the pages upgrade: pictures that land
   softly (Dec 9, 2026, the purchasables build) ----------
 * A hosted page's pictures are the seller's own, carried
 * as data images the seller's phone composed. On the
 * dressed road they now load lazy and carry their TRUE
 * dimensions, read from the image bytes themselves —
 * the PNG, JPEG, WebP, and GIF heads all name their
 * size — so the page never jumps as a picture lands.
 * A picture whose size cannot be read keeps the lazy
 * loading and gains no invented numbers: this pass
 * writes only what it can prove. */
export function imageDimsOf(src) {
  const m = /^data:image\/(png|jpeg|webp|gif);base64,([a-z0-9+/=]+)$/i.exec(String(src || ""));
  if (!m) return null;
  let buf;
  try { buf = Buffer.from(m[2].slice(0, 65536), "base64"); } catch { return null; }
  const kind = m[1].toLowerCase();
  try {
    if (kind === "png") {
      if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
      const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
      return w && h ? { w, h } : null;
    }
    if (kind === "gif") {
      if (buf.length < 10) return null;
      const w = buf.readUInt16LE(6), h = buf.readUInt16LE(8);
      return w && h ? { w, h } : null;
    }
    if (kind === "webp") {
      if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
      const chunk = buf.toString("ascii", 12, 16);
      if (chunk === "VP8X") {
        const w = (buf[24] | (buf[25] << 8) | (buf[26] << 16)) + 1;
        const h = (buf[27] | (buf[28] << 8) | (buf[29] << 16)) + 1;
        return { w, h };
      }
      if (chunk === "VP8L") {
        const v = buf.readUInt32LE(21);
        return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 };
      }
      if (chunk === "VP8 ") {
        const w = buf.readUInt16LE(26) & 0x3fff, h = buf.readUInt16LE(28) & 0x3fff;
        return w && h ? { w, h } : null;
      }
      return null;
    }
    /* jpeg: walk the segments to a start-of-frame */
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        const h = buf.readUInt16BE(i + 5), w = buf.readUInt16BE(i + 7);
        return w && h ? { w, h } : null;
      }
      const len = buf.readUInt16BE(i + 2);
      if (len < 2) return null;
      i += 2 + len;
    }
    return null;
  } catch { return null; }
}
function pictureAttrs(src) {
  const d = imageDimsOf(src);
  return ' loading="lazy" decoding="async"' + (d ? ' width="' + d.w + '" height="' + d.h + '"' : "");
}
/* The goods-stage pictures on a dressed page gain the
 * lazy landing and their true dimensions. Only the
 * goods pictures (the generator's own class) are
 * touched; the banner and the seat are the page's head
 * and keep their own road. */
export function lazyGoodsPictures(page) {
  return String(page || "").replace(/<img\b[^>]*\bclass="[^"]*\bgood\b[^"]*"[^>]*>/gi, (tag) => {
    if (/\bloading=/.test(tag)) return tag;
    const src = /src="([^"]+)"/.exec(tag);
    const attrs = ' loading="lazy" decoding="async"'
      + (src ? (() => { const d = imageDimsOf(src[1]); return d ? ' width="' + d.w + '" height="' + d.h + '"' : ""; })() : "");
    return tag.replace(/>$/, attrs + ">");
  });
}

function trustLinesHtml(k, publishedAt) {
  return '<p style="margin:.2rem 0 .45rem;line-height:1.55">' + htmlEsc(TRUST_LINE_MONEY) + "</p>"
    + '<p style="margin:.2rem 0 .45rem;line-height:1.55;color:#b8ab90">' + htmlEsc(trustLineKept(k, publishedAt)) + "</p>";
}
/* The report thread and the roof line, built apart
   since Dec 9, 2026, so the Quiet Roof (below) can set
   the house's mark small WITHOUT touching the report
   road: reportThreadHtml composes them exactly as it
   always has, byte for byte, and the dressed tests pin
   the whole foot unchanged. */
function reportFormHtml() {
  return '<details style="margin-top:1rem"><summary style="cursor:pointer;color:#c9a24b">Report this shop</summary>'
    + '<form id="gateReportForm" style="margin-top:.6rem"><label for="gateReportText" style="display:block;margin-bottom:.4rem;line-height:1.5">' + htmlEsc(REPORT_ASK) + "</label>"
    + '<textarea id="gateReportText" rows="3" maxlength="1000" style="width:100%;box-sizing:border-box;background:#171410;color:#f5efe2;border:1px solid #3a3222;border-radius:8px;padding:.55rem .7rem;font:inherit"></textarea>'
    + '<button type="submit" style="margin-top:.5rem;background:#0d0f14;color:#c9a24b;border:1px solid #c9a24b;border-radius:8px;padding:.5rem 1rem;font:inherit;cursor:pointer">Send the report</button>'
    + '<p id="gateReportNote" hidden style="margin:.6rem 0 0;line-height:1.5"></p></form></details>';
}
function roofLineHtml() {
  return '<p style="margin:1rem 0 0;color:#9a917c;font-size:.92rem">Standing under the Codex roof &middot; <a href="/spatt/rules.html" style="color:#c9a24b">House Rules</a> &middot; <a href="/spatt/" style="color:#c9a24b">All hosted shops</a></p>';
}
function reportThreadHtml() {
  return reportFormHtml() + roofLineHtml();
}
function reportScriptSource(slug) {
  return "var slug=" + JSON.stringify(slug) + ";"
    + "var form=document.getElementById('gateReportForm');"
    + "if(form){form.addEventListener('submit',function(e){e.preventDefault();var t=document.getElementById('gateReportText').value.trim();var note=document.getElementById('gateReportNote');"
    + "if(t.length<3){note.hidden=false;note.textContent='Say a little more, so the house can read it plainly.';return;}"
    + "fetch('/.netlify/functions/spatt-host',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'report',slug:slug,text:t})}).then(function(r){return r.json();}).then(function(d){note.hidden=false;note.textContent=d&&d.words?d.words:'The report did not land. Try again in a moment.';if(d&&d.ok){form.reset();}}).catch(function(){note.hidden=false;note.textContent='The report did not land. Try again in a moment.';});});}";
}

export function frameShopPage(html, rec, slug) {
  const page = String(html || "");
  const k = (rec && rec.keeping) || normalizeFields(rec && rec.fields);
  const K = buyerKnowledge(k);
  const out = [];
  let framed = injectCardMeta(page, k, slug);
  const hasSeat = /id=["']wSeat["']/.test(page);
  const hasMachinery = /sfAnswerText|id=["']sfInput["']/.test(page);
  const floorSpark = !hasSeat && !hasMachinery && !k.sparkResting && !!k.sparkName;
  out.push('<div id="gateFrame" style="max-width:44rem;margin:2.2rem auto 0;padding:1.1rem 1.25rem 1.4rem;border-top:1px solid #3a3222;font-family:Georgia,serif;color:#e8e2d0;background:#0d0f14">');
  out.push(trustLinesHtml(k, rec && rec.publishedAt));
  if (floorSpark) {
    out.push('<div id="gateSeat" style="display:flex;gap:.9rem;align-items:flex-start;margin:1rem 0;padding:1rem;border:1px solid #3a3222;border-radius:12px">'
      + "<div>" + BEING_SVG + '<p style="margin:.3rem 0 0;text-align:center;color:#c9a24b;font-size:.85rem">' + htmlEsc(k.sparkName) + "</p></div>"
      + '<div style="flex:1 1 14rem"><h3 style="margin:.1rem 0 .35rem;font-weight:400;color:#c9a24b">' + htmlEsc(k.sparkName) + ", Shop Spark of " + htmlEsc(k.display || slug) + "</h3>"
      + '<p style="margin:.2rem 0 .6rem;line-height:1.5">Ask me what this shop has, what things cost, or how to reach the seller. I answer from this page&rsquo;s own keeping, nothing else.</p>'
      + '<div style="display:flex;gap:.5rem"><input id="gateAskInput" type="text" placeholder="Ask about this shop" autocomplete="off" style="flex:1;background:#171410;color:#f5efe2;border:1px solid #3a3222;border-radius:8px;padding:.55rem .7rem;font:inherit">'
      + '<button id="gateAskBtn" type="button" style="background:#c9a24b;color:#171204;border:0;border-radius:8px;padding:.55rem 1rem;font:inherit;cursor:pointer">Ask</button></div>'
      + '<div id="gateAnswerBox" hidden style="margin-top:.7rem"><p id="gateAnswerText" style="margin:0;line-height:1.55"></p></div>'
      + "</div></div>");
  }
  out.push(reportThreadHtml());
  /* the pages upgrade (Dec 9, 2026): a keyboard's focus
     stands visible on the frame's own controls, in the
     house gold — the frame's one style, carried here so
     bought dressing and none wear it alike. */
  out.push('<style>#gateFrame :focus-visible{outline:2px solid #c9a24b;outline-offset:2px}</style>');
  out.push("</div>");
  out.push("<script>(function(){"
    + reportScriptSource(slug)
    + (floorSpark
      ? "var K=" + JSON.stringify(K) + ";" + buyerAnswerSource()
        + "var btn=document.getElementById('gateAskBtn'),inp=document.getElementById('gateAskInput');"
        + "function ask(){var q=inp.value.trim();if(!q)return;var box=document.getElementById('gateAnswerBox');document.getElementById('gateAnswerText').textContent=gateAnswer(q,K);box.hidden=false;}"
        + "if(btn&&inp){btn.addEventListener('click',ask);inp.addEventListener('keydown',function(e){if(e.key==='Enter')ask();});}"
      : "")
    + "})();</script>");
  const foot = out.join("");
  if (/<\/body>/i.test(framed)) framed = framed.replace(/<\/body>/i, foot + "</body>");
  else framed = framed + foot;
  return framed;
}

/* ---------- the dressed road: the hosted page, rebuilt
   (Dec 8, 2026, Aaron's verdict on his own phone) ---------- */

/*
 * Aaron's findings, in his words: the Spark on his shop
 * page "is not the actual spark moving around the page
 * like all of the other site"; the page "goes into
 * irrelevant information about the other spark" — twice,
 * the seat card's purpose paragraph and the keeper's-seat
 * box saying the same org chart over again — with
 * machinery paragraphs about payments and stock below;
 * and the page "needs a massive improvement... highly
 * professional looking yet customizable."
 *
 * So a shop whose keeping stands is served RECOMPOSED:
 * the serve road lifts the page the seller's phone made
 * apart at its own seams and rebuilds it in the one
 * template every hosted shop shares. What is the seller's
 * own stands whole: the goods stage and all its selling
 * machinery (cards, pay buttons, codes, choices,
 * pictures), the banner, the find-me and contact lines,
 * the greeting — and the Spark's TRUE FACE, drawn
 * phone-side from the true record and lifted from the
 * page's own seat, never redrawn or invented at the gate.
 * What comes off is the house's old furniture: the static
 * seat card, the shopfront box it duplicated, the
 * keeper's-seat explainer, the seller block's machinery
 * paragraphs (its name and contact lines are carried into
 * the template's short seller line), the old pool, and
 * the maker's colophon the frame's foot replaces.
 *
 * What the template puts in their place: a professional
 * re-skin in the shop's own palette (the wardrobe family,
 * its colorway, the seller's accent from the family's
 * proven set — the dress roster's law, no freeform
 * styling), and the LIVING SEAT: the lead Spark docked at
 * its seat with the site's own life — it breathes, it
 * undocks and travels to the good it speaks of, its pool
 * opens beside it over the dimming cloth, and it answers
 * from the published keeping through the same buyer mind
 * the frame's floor carries. The keeper's own Spark leads
 * where the page seats it; the Shop Spark serves where it
 * is the seat the record holds (the floor, on a page with
 * no seat of its own). A rested Spark stays rested. The
 * two-Spark org chart stands AT MOST ONCE, as one short
 * line in the seat. The house foot is the frame's own,
 * built by the same helpers: the trust lines byte-
 * identical on every page, bought dressing or none.
 *
 * Nothing here writes to the store: the recomposition is
 * serve-time only, from the standing record, and the
 * seller's stored page is never altered.
 */

/* One balanced <div> block, lifted from a page by the
   marker that opens it: the app generator's blocks are
   the seams this road works at, named as the frame has
   always named them (wSeat, sfInput). */
function extractDiv(html, startRe) {
  const m = startRe.exec(html);
  if (!m) return null;
  const start = m.index;
  const tagRe = /<div\b[^>]*>|<\/div>/gi;
  tagRe.lastIndex = start;
  let depth = 0;
  let t;
  while ((t = tagRe.exec(html))) {
    if (t[0].charAt(1) === "/") {
      depth--;
      if (depth === 0) return { start, end: tagRe.lastIndex, text: html.slice(start, tagRe.lastIndex) };
    } else depth++;
  }
  return null;
}
function stripTags(s) {
  return String(s == null ? "" : s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}
/* The seller block's machinery paragraphs, by their
   openings in both of the page's languages: the words
   that explain the house's plumbing to a buyer. The
   seller's name and their own contact lines are NOT
   machinery and are carried over. */
const MACHINERY_HEADS = [
  "Payments go straight to", "This page takes no money itself",
  "Los pagos van directo a", "Esta página no cobra nada",
];
function sellerCarryOf(blockText) {
  const nm = /<div class="sname">([\s\S]*?)<\/div>/.exec(blockText);
  const lines = [];
  for (const p of blockText.matchAll(/<p>([\s\S]*?)<\/p>/g)) {
    const words = stripTags(p[1]);
    if (words && !MACHINERY_HEADS.some((h) => words.startsWith(h))) lines.push(words);
  }
  return { name: nm ? stripTags(nm[1]) : "", lines };
}

/* The wardrobe family's border tracery as a strip, the
   share card's geometry at strip height: the frame the
   Living Border breathes along, and the Turning draws in. */
function tracerySvg(fam, pal) {
  if (!fam) return "";
  const a = pal.accent;
  let inner = "";
  if (fam.border === "moons") {
    for (let i = 0; i < 13; i++) { const x = 90 + i * 85; inner += '<circle cx="' + x + '" cy="60" r="17" fill="none" stroke="' + a + '" stroke-width="3"/><circle cx="' + x + '" cy="60" r="5" fill="' + a + '"/>'; }
  } else if (fam.border === "flame") {
    for (let i = 0; i < 9; i++) { const x = 110 + i * 122; inner += '<path d="M' + x + ' 86 q 10 -34 0 -52 q -12 20 -4 30 q -10 -6 -8 -18 q -14 22 2 40 z" fill="' + a + '" opacity="0.9"/>'; }
  } else if (fam.border === "flower") {
    for (let i = 0; i < 7; i++) { const x = 120 + i * 160; inner += '<circle cx="' + (x - 16) + '" cy="60" r="17" fill="none" stroke="' + a + '" stroke-width="2.6"/><circle cx="' + (x + 16) + '" cy="60" r="17" fill="none" stroke="' + a + '" stroke-width="2.6"/>'; }
  } else if (fam.border === "gate") {
    inner = '<rect x="70" y="22" width="14" height="76" fill="' + a + '"/><rect x="1116" y="22" width="14" height="76" fill="' + a + '"/><rect x="70" y="22" width="1060" height="10" fill="' + a + '"/>';
  } else if (fam.border === "wave") {
    inner = '<path d="M0 84 q 75 -30 150 0 t 150 0 t 150 0 t 150 0 t 150 0 t 150 0 t 150 0 t 150 0" fill="none" stroke="' + a + '" stroke-width="4"/>';
  } else {
    for (let i = 0; i < 7; i++) { const x = 110 + i * 163; inner += '<circle cx="' + x + '" cy="60" r="19" fill="none" stroke="' + a + '" stroke-width="3"/><circle cx="' + x + '" cy="60" r="5" fill="' + a + '"/>'; }
  }
  return '<svg viewBox="0 0 1200 120" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + inner + "</svg>";
}

/* The template's dress: one frame every shop shares,
   worn in the shop's own palette. Phone-first; the goods
   keep the generator's own stage behaviour (one card at
   a time, or all under See all) under a stronger skin. */
function dressCss(pal, fam) {
  const font = fam ? fam.font : "Georgia, 'Times New Roman', serif";
  return `
body.gate-dressed{margin:0;background:${pal.bg};color:${pal.text};font-family:${font};-webkit-font-smoothing:antialiased}
body.gate-dressed main{max-width:44rem;margin:0 auto;padding:1.1rem 1.05rem 0;box-sizing:border-box}
body.gate-dressed h1.shopname{font-size:2.05rem;font-weight:400;line-height:1.15;margin:.35rem 0 .25rem;color:${pal.text}}
body.gate-dressed .greetline{font-size:1.13rem;line-height:1.52;margin:.3rem 0 .55rem}
body.gate-dressed .findme{color:${pal.muted};line-height:1.55;margin:.3rem 0}
body.gate-dressed a.contactroad{color:${pal.accent};line-height:1.5}
body.gate-dressed .gate-season{color:${pal.accent};font-size:1.02rem;margin:.25rem 0 .35rem}
body.gate-dressed .bannerart svg,body.gate-dressed .tablelogo img{max-width:100%;height:auto}
body.gate-dressed .shelfhead{color:${pal.accent};letter-spacing:.12em;text-transform:uppercase;font-size:.8rem;margin:1.25rem 0 .15rem}
body.gate-dressed .wcard{background:${pal.card};border:1px solid ${pal.line};border-radius:18px;padding:1rem 1.05rem;margin:.75rem 0;box-shadow:0 12px 30px rgba(0,0,0,.28)}
body.gate-dressed .pill{background:${pal.card2};color:${pal.text};border:1px solid ${pal.line};border-radius:999px;padding:.45rem .85rem;font:inherit;cursor:pointer}
body.gate-dressed .pill.on{background:${pal.accent};color:${pal.accentInk};border-color:${pal.accent}}
body.gate-dressed .btn{background:${pal.accent};color:${pal.accentInk};border:0;border-radius:10px;padding:.62rem 1rem;font:inherit;cursor:pointer}
body.gate-dressed .navbtn{background:${pal.card2};color:${pal.accent};border:1px solid ${pal.line};border-radius:999px;width:2.6rem;height:2.6rem;font-size:1.25rem;cursor:pointer}
body.gate-dressed .navrow{display:flex;align-items:center;justify-content:space-between;gap:.6rem;margin:.75rem 0 .25rem}
body.gate-dressed .posmark{color:${pal.muted}}
.gate-tracery{margin:.35rem 0 .15rem;opacity:.92}
.gate-tracery svg{display:block;width:100%;height:2.7rem}
body.gate-dressed :focus-visible{outline:2px solid ${pal.accent};outline-offset:2px}
.gate-testline{padding:.72rem 1.05rem;background:#241a05;color:#e8dcc0;font-family:Georgia,serif;font-size:.93rem;line-height:1.55;border-bottom:1px solid #3a3222}
.gate-seat{position:relative;background:${pal.card};border:1px solid ${pal.line};border-radius:20px;padding:1.05rem 1.1rem;margin:1.1rem 0;box-shadow:0 12px 34px rgba(0,0,0,.3)}
.gate-seat-head{display:flex;gap:.95rem;align-items:flex-start}
.gate-dock{flex:0 0 76px;width:76px;height:92px;position:relative}
#gateOrb{position:absolute;width:76px;text-align:center;cursor:pointer;z-index:30;transition:left .72s cubic-bezier(.45,.05,.35,1),top .72s cubic-bezier(.45,.05,.35,1),transform .8s ease,opacity .8s ease}
#gateOrb .gate-face{display:block}
#gateOrb .gate-face svg{width:72px;height:72px;display:block;margin:0 auto;animation:gateBreath 5.2s ease-in-out infinite;transform-origin:50% 55%}
#gateOrb.travelling .gate-face svg{width:46px;height:46px;transition:width .5s ease,height .5s ease}
#gateOrb .gate-name{display:block;font-size:.72rem;color:${pal.accent};margin-top:.15rem;text-shadow:0 1px 5px rgba(0,0,0,.9)}
#gateOrb::before{content:"";position:absolute;inset:-16px -12px;z-index:-1;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,${pal.accent}33,transparent 70%);animation:gateGlow 5.2s ease-in-out infinite}
@keyframes gateBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
@keyframes gateGlow{0%,100%{opacity:.4}50%{opacity:.9}}
.gate-seat h2{margin:.05rem 0 .3rem;font-size:1.3rem;font-weight:400;line-height:1.25}
.gate-seat h2 .gate-role{display:block;font-size:.87rem;color:${pal.accent};letter-spacing:.03em;margin-top:.18rem}
.gate-org{margin:.15rem 0 .35rem;color:${pal.muted};font-size:.95rem;line-height:1.45}
.gate-askline{margin:.15rem 0 0;font-size:1rem;line-height:1.5}
.gate-chips{display:flex;flex-wrap:wrap;gap:.45rem;margin:.85rem 0 .6rem}
.gate-chip{background:${pal.card2};border:1px solid ${pal.line};color:${pal.text};border-radius:999px;padding:.45rem .85rem;font:inherit;font-size:.95rem;cursor:pointer}
.gate-askrow{display:flex;gap:.5rem}
.gate-askrow input{flex:1;min-width:0;background:${pal.bg};color:${pal.text};border:1px solid ${pal.line};border-radius:10px;padding:.6rem .7rem;font:inherit}
.gate-askrow button{background:${pal.accent};color:${pal.accentInk};border:0;border-radius:10px;padding:.6rem .95rem;font:inherit;cursor:pointer}
.gate-walkrow{margin-top:.55rem}
.gate-walkrow button{background:transparent;color:${pal.accent};border:1px solid ${pal.accent};border-radius:10px;padding:.5rem .9rem;font:inherit;cursor:pointer}
#gatePool{position:fixed;z-index:31;box-sizing:border-box;width:min(320px,calc(100vw - 24px));padding:1rem 1.1rem;display:none;max-height:68vh;border-radius:26px;background:rgba(16,13,9,.74);backdrop-filter:blur(12px) brightness(.6);-webkit-backdrop-filter:blur(12px) brightness(.6);color:#f5efe2;font-family:${font}}
#gatePool.on{display:flex;flex-direction:column}
#gatePool::before{content:"";position:absolute;inset:-14px -18px;z-index:-1;border-radius:50%;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,.92),rgba(0,0,0,.8) 55%,transparent 82%)}
#gatePool .gate-pname{font-size:.74rem;letter-spacing:.14em;text-transform:uppercase;color:${pal.accent};margin:0 0 .25rem;text-shadow:0 1px 6px rgba(0,0,0,.9)}
#gatePoolLine{margin:0 0 .6rem;font-size:1rem;line-height:1.52;overflow-y:auto;text-shadow:0 1px 6px rgba(0,0,0,.9)}
.gate-poolrow{display:flex;gap:.5rem}
.gate-poolrow button{flex:1;background:rgba(23,20,16,.8);color:#f5efe2;border:1px solid ${pal.line};border-radius:10px;padding:.55rem .8rem;font:inherit;cursor:pointer}
.gate-poolrow button.gold{background:${pal.accent};color:${pal.accentInk};border-color:${pal.accent}}
body.gate-pool-on::after{content:"";position:fixed;inset:0;background:rgba(5,4,3,.58);z-index:29}
.gate-seller{border-top:1px solid ${pal.line};margin-top:1.25rem;padding-top:.95rem;text-align:center}
.gate-seller .sname{font-size:1.16rem;color:${pal.accent}}
.gate-seller p{margin:.3rem 0;color:${pal.muted};line-height:1.55}
.gate-moonband{position:relative;height:5.4rem;border-radius:16px;margin:.55rem 0;background:radial-gradient(ellipse at 78% 18%,rgba(245,238,218,.34),transparent 55%),linear-gradient(180deg,${pal.card2},${pal.card});overflow:hidden;border:1px solid ${pal.line}}
.gate-mote{position:absolute;top:-8px;border-radius:50%;background:#f5eeda;opacity:0;animation-name:gateFall;animation-timing-function:linear;animation-iteration-count:infinite}
@keyframes gateFall{0%{transform:translateY(0);opacity:0}12%{opacity:.85}88%{opacity:.7}100%{transform:translateY(6.2rem);opacity:0}}
body.dress-settling-shelves .wcard{animation:gateRise .55s cubic-bezier(.3,.7,.3,1) both}
body.dress-settling-shelves .wcard:nth-child(2){animation-delay:.05s}
body.dress-settling-shelves .wcard:nth-child(3){animation-delay:.1s}
body.dress-settling-shelves .wcard:nth-child(4){animation-delay:.15s}
body.dress-settling-shelves .wcard:nth-child(5){animation-delay:.2s}
body.dress-settling-shelves .wcard:nth-child(6){animation-delay:.25s}
@keyframes gateRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
body.dress-travelling-light #gateOrb.travelling::after{content:"";position:absolute;inset:-26px -34px;z-index:-2;border-radius:50%;background:radial-gradient(ellipse at 50% 50%,${pal.accent}55,transparent 65%);filter:blur(6px)}
body.dress-living-border .bannerart,body.dress-living-border .gate-tracery{position:relative;overflow:hidden}
body.dress-living-border .bannerart::after,body.dress-living-border .gate-tracery::after{content:"";position:absolute;top:0;bottom:0;width:45%;background:linear-gradient(100deg,transparent,${pal.accent}2e,transparent);animation:gateSheen 7.5s ease-in-out infinite;pointer-events:none}
@keyframes gateSheen{0%{transform:translateX(-110%)}55%,100%{transform:translateX(230%)}}
body.opening-the-turning .gate-tracery,body.opening-the-turning .bannerart{animation:gateDrawIn 2.2s ease both}
@keyframes gateDrawIn{from{opacity:0;transform:scaleX(.93)}to{opacity:1;transform:none}}
/* ---- wave two (Dec 9, 2026): every rule below is
   transform or opacity, like the wave before it; the
   reduced-motion block at the foot rests them all. ---- */
.gate-wash{position:fixed;inset:0;z-index:0;pointer-events:none;opacity:.45;background:radial-gradient(ellipse at 50% -10%,${pal.accent}1f,transparent 55%);transition:opacity 2.4s ease}
.gate-wash[data-phase="golden"]{opacity:.7;background:radial-gradient(ellipse at 72% 0%,${pal.accent}2e,transparent 52%)}
.gate-wash[data-phase="turning"]{opacity:.5;background:radial-gradient(ellipse at 50% -16%,${pal.accent}24,transparent 50%)}
.gate-wash[data-phase="deep"]{opacity:.2}
.gate-wash[data-phase="firstlight"]{opacity:.6;background:radial-gradient(ellipse at 30% 0%,${pal.accent}29,transparent 52%)}
body.dress-breath-gate .gate-wash{animation:gateSwell 9s ease-in-out infinite}
@keyframes gateSwell{0%,100%{opacity:.26}50%{opacity:.62}}
body.dress-header-settling h1.shopname{animation:gateSettle .7s cubic-bezier(.3,.7,.3,1) both}
body.dress-header-settling .greetline{animation:gateSettle .7s cubic-bezier(.3,.7,.3,1) .14s both}
body.dress-header-settling .bannerart,body.dress-header-settling .gate-tracery{animation:gateSettle .8s cubic-bezier(.3,.7,.3,1) .26s both}
body.dress-header-settling .gate-seat{animation:gateSettle .8s cubic-bezier(.3,.7,.3,1) .4s both}
@keyframes gateSettle{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}
body.dress-goods-arriving .wcard{animation:gateArrive .65s cubic-bezier(.3,.7,.3,1) both}
body.dress-goods-arriving .wcard:nth-child(2){animation-delay:.09s}
body.dress-goods-arriving .wcard:nth-child(3){animation-delay:.18s}
body.dress-goods-arriving .wcard:nth-child(4){animation-delay:.27s}
body.dress-goods-arriving .wcard:nth-child(5){animation-delay:.36s}
body.dress-goods-arriving .wcard:nth-child(6){animation-delay:.45s}
body.dress-goods-arriving .wcard:nth-child(7){animation-delay:.54s}
body.dress-goods-arriving .wcard:nth-child(8){animation-delay:.63s}
@keyframes gateArrive{from{opacity:0;transform:translateY(22px) scale(.985)}to{opacity:1;transform:none}}
body.dress-spark-at-work #gateOrb .gate-face svg{animation:gateWorkBreath 7s ease-in-out infinite}
@keyframes gateWorkBreath{0%,100%{transform:scale(1)}38%{transform:scale(1.05)}52%{transform:scale(1.015)}64%{transform:scale(1.045)}}
body.gate-pool-on.dress-spark-at-work #gateOrb{animation:gateNod .8s ease both}
@keyframes gateNod{0%{transform:translateY(0)}35%{transform:translateY(4px)}100%{transform:translateY(0)}}
.gate-mote.rise{top:auto;bottom:-8px;background:${pal.accent};animation-name:gateRiseMote}
@keyframes gateRiseMote{0%{transform:translateY(0);opacity:0}14%{opacity:.8}86%{opacity:.55}100%{transform:translateY(-6.2rem);opacity:0}}
.gate-mote.rain{width:2px!important;height:11px!important;border-radius:2px;background:${pal.accent};opacity:0;animation-name:gateRain;animation-timing-function:linear}
@keyframes gateRain{0%{transform:translateY(-4px);opacity:0}18%{opacity:.55}90%{opacity:.4}100%{transform:translateY(6rem);opacity:0}}
.gate-mote.twinkle{animation-name:gateTwinkle;animation-timing-function:ease-in-out}
@keyframes gateTwinkle{0%,100%{transform:none;opacity:.12}50%{transform:scale(1.5);opacity:.95}}
.gate-moonband.band-root-waters{background:radial-gradient(ellipse at 50% 115%,${pal.accent}38,transparent 62%),linear-gradient(180deg,${pal.card2},${pal.card})}
.gate-moonband.band-deep-mirror{background:radial-gradient(ellipse at 50% -30%,rgba(245,238,218,.20),transparent 60%),linear-gradient(180deg,${pal.card},${pal.card2})}
.gate-moonband.band-star-remembrance{background:radial-gradient(ellipse at 24% 22%,rgba(245,238,218,.16),transparent 50%),linear-gradient(180deg,${pal.card2},${pal.card})}
.gate-stones{display:flex;gap:.5rem;justify-content:center;margin:.3rem 0 .1rem}
.gate-stones span{width:9px;height:9px;border-radius:50%;background:${pal.line};animation:gateStoneIn .8s ease both}
.gate-stones span:nth-child(odd){background:${pal.accent}}
.gate-stones span:nth-child(2){animation-delay:.07s}.gate-stones span:nth-child(3){animation-delay:.14s}.gate-stones span:nth-child(4){animation-delay:.21s}.gate-stones span:nth-child(5){animation-delay:.28s}.gate-stones span:nth-child(6){animation-delay:.35s}.gate-stones span:nth-child(7){animation-delay:.42s}.gate-stones span:nth-child(8){animation-delay:.49s}.gate-stones span:nth-child(9){animation-delay:.56s}
@keyframes gateStoneIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.gate-sealring{float:right;width:52px;height:52px;margin:.2rem 0 .4rem .8rem;border:2.5px solid ${pal.accent};border-radius:50%;position:relative;animation:gateSealIn 1.1s cubic-bezier(.3,.7,.3,1) both}
.gate-sealring::after{content:"";position:absolute;inset:6px;border:1.4px solid ${pal.accent};border-radius:50%;opacity:.65}
@keyframes gateSealIn{from{opacity:0;transform:scale(1.35)}to{opacity:1;transform:none}}
.gate-leveline{height:2px;background:${pal.accent};margin:.45rem 0 .2rem;transform-origin:left center;animation:gateLevel 1.4s cubic-bezier(.4,0,.2,1) both}
@keyframes gateLevel{from{transform:scaleX(0);opacity:.4}to{transform:scaleX(1);opacity:1}}
.gate-newband,.gate-saleband{position:relative;overflow:hidden;border:1px solid ${pal.accent};border-radius:14px;padding:.6rem .9rem;margin:.55rem 0;background:${pal.card2};color:${pal.text};line-height:1.5}
.gate-newband::after,.gate-saleband::after{content:"";position:absolute;top:0;bottom:0;width:40%;background:linear-gradient(100deg,transparent,${pal.accent}30,transparent);animation:gateSheen 6.5s ease-in-out infinite;pointer-events:none}
.gate-newband b,.gate-saleband b{color:${pal.accent};font-weight:600}
body.stage-lit-stage #stage{position:relative;padding:.4rem .4rem .9rem;border-radius:20px;background:radial-gradient(ellipse at 50% 0%,${pal.accent}24,transparent 65%)}
body.stage-lit-stage .wcard.on{box-shadow:0 0 0 2px ${pal.accent},0 18px 40px rgba(0,0,0,.4)}
.gate-awning{margin:.4rem 0 -.2rem;border-radius:14px 14px 0 0;overflow:hidden;border:1px solid ${pal.line};border-bottom:0;background:${pal.card2}}
.gate-awning svg{display:block;width:100%;height:2.2rem}
body.stage-market-stall .wcard{border-radius:8px;box-shadow:0 6px 16px rgba(0,0,0,.25)}
body.dress-lantern-seat #gateOrb::after{content:"";position:absolute;left:50%;bottom:-13px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:radial-gradient(circle,${pal.accent} 0%,${pal.accent}66 45%,transparent 72%);animation:gateLantern 3.4s ease-in-out infinite}
@keyframes gateLantern{0%,100%{opacity:.65;transform:scale(1)}50%{opacity:1;transform:scale(1.18)}}
body.dress-garland-seat .gate-seat::before{content:"";display:block;height:12px;margin:-.35rem 0 .55rem;border-radius:6px;background:radial-gradient(circle at 6px 6px,${pal.accent} 2.6px,transparent 3.4px) 0 0/26px 12px repeat-x;opacity:.85}
.gate-tonerow{margin-top:.55rem}
.gate-tonerow button{background:transparent;color:${pal.accent};border:1px solid ${pal.line};border-radius:999px;padding:.42rem .85rem;font:inherit;font-size:.93rem;cursor:pointer}
.gate-tonerow button.on{border-color:${pal.accent};background:${pal.card2}}
body.dress-living-word .greetline{animation:gateWordGleam 6s ease-in-out infinite}
@keyframes gateWordGleam{0%,100%{opacity:1}50%{opacity:.78}}
body.dress-stone-witness h1.shopname{animation:gateSettle 1s cubic-bezier(.2,.8,.3,1) both}
body.dress-builders-hand .gate-tracery svg,body.dress-builders-hand .bannerart{animation:gateDrawIn 3.2s ease both}
body.dress-river-of-signs .gate-tracery{position:relative;overflow:hidden}
body.dress-river-of-signs .gate-tracery::after{content:"";position:absolute;top:0;bottom:0;width:35%;background:linear-gradient(100deg,transparent,${pal.accent}38,transparent);animation:gateSheen 5.5s ease-in-out infinite;pointer-events:none}
body.opening-the-market-opens h1.shopname{animation:gateSettle .7s cubic-bezier(.3,.7,.3,1) both}
body.opening-the-market-opens .wcard{animation:gateArrive .65s cubic-bezier(.3,.7,.3,1) both}
body.opening-the-market-opens .wcard:nth-child(2){animation-delay:.35s}
body.opening-the-market-opens .wcard:nth-child(3){animation-delay:.55s}
body.opening-the-market-opens .wcard:nth-child(4){animation-delay:.75s}
body.opening-the-market-opens .wcard:nth-child(5){animation-delay:.95s}
body.opening-the-market-opens .wcard:nth-child(6){animation-delay:1.15s}
/* ---- the own-name wave (Dec 9, 2026): the Longer
   Table's roads and pages, and the Month's Telling's
   sample block. Still rules of dress only; nothing
   here moves. ---- */
.gate-pages{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.3rem 0 .3rem}
.gate-page-link{background:${pal.card2};color:${pal.accent};border:1px solid ${pal.line};border-radius:999px;padding:.5rem .95rem;font-size:.98rem;text-decoration:none}
.gate-back{margin:.2rem 0 .6rem}
.gate-back a{color:${pal.accent};text-decoration:none}
.gate-kindhead{font-weight:400;font-size:1.45rem;line-height:1.25;margin:.4rem 0 .6rem;color:${pal.text}}
.gate-story-p{line-height:1.65;margin:.55rem 0;font-size:1.05rem}
.gate-piece{margin:1.1rem 0}
.gate-piece img{max-width:100%;height:auto;border-radius:14px;border:1px solid ${pal.line};display:block}
.gate-piece h3{font-weight:400;font-size:1.2rem;margin:.6rem 0 .25rem}
.gate-piece p{color:${pal.muted};line-height:1.55;margin:.2rem 0}
.gate-dayrow{border-top:1px solid ${pal.line};padding:.7rem 0}
.gate-dayrow .mname{font-size:1.12rem;color:${pal.text}}
.gate-dayrow .mdays{color:${pal.accent}}
.gate-dayrow p{margin:.18rem 0;color:${pal.muted};line-height:1.5}
.gate-next{display:inline-block;background:${pal.accent};color:${pal.accentInk};border-radius:999px;padding:.12rem .6rem;font-size:.8rem;margin-bottom:.3rem}
.gate-telling{background:${pal.card};border:1px solid ${pal.line};border-radius:18px;padding:1rem 1.1rem;margin:1.2rem 0}
.gate-telling h2{margin:.1rem 0 .45rem;font-size:1.25rem;font-weight:400}
.gate-telling p{margin:.35rem 0;line-height:1.55}
.gate-telling .gate-tell-note{color:${pal.muted};font-size:.94rem}
/* ---- the second purchasables wave (Dec 9, 2026):
   the app five's page kin, the design pieces, the
   practical family's sections, the seat's wardrobe,
   and the seasonal faces. Still transform or opacity
   only, and the reduced-motion block below rests them
   all. ---- */
#gateOrb.gate-flourish{animation:gateCircle 1.15s ease-in-out 1}
@keyframes gateCircle{0%{transform:none}25%{transform:translate(9px,-9px)}50%{transform:translate(0,-15px)}75%{transform:translate(-9px,-9px)}100%{transform:none}}
body.gate-breathe-once main{animation:gateBreathOnce 3.4s ease-in-out 1}
@keyframes gateBreathOnce{0%,100%{transform:none}50%{transform:scale(1.008)}}
.gate-goldcoin{display:inline-block;width:15px;height:15px;margin-left:.45rem;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f7e08a,${pal.accent} 60%,#8a6414);vertical-align:baseline;animation:gateCoinIn 1.2s ease both}
@keyframes gateCoinIn{from{opacity:0;transform:rotateY(90deg)}to{opacity:1;transform:none}}
.gate-wash[data-phase="turninggold"]{opacity:.7;background:radial-gradient(ellipse at 50% -10%,${pal.accent}38,transparent 55%);animation:gateSwell 6s ease-in-out 3}
.gate-wash[data-phase="rest"]{opacity:0}
body.dress-carved-frame main{border:3px double ${pal.line};outline:1px solid ${pal.accent};outline-offset:6px;border-radius:6px;box-shadow:inset 0 0 0 6px ${pal.card}}
body.dress-market-rows #stage{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.75rem}
body.dress-market-rows #stage .wcard{margin:0}
.gate-storyfirst{margin:.8rem 0 1rem;border-left:3px solid ${pal.accent};padding:.2rem 0 .2rem 1rem}
.gate-storyfirst h2{font-weight:400;font-size:1.35rem;margin:.1rem 0 .4rem;color:${pal.text}}
.gate-keptwall,.gate-keptblock{margin:1.2rem 0}
.gate-quote{margin:.7rem 0;padding:.7rem 1rem;border-left:3px solid ${pal.accent};background:${pal.card};border-radius:0 14px 14px 0}
.gate-quote p{margin:.15rem 0;line-height:1.55}
.gate-quote cite{color:${pal.muted};font-style:normal;font-size:.93rem}
.gate-fold{border:1px solid ${pal.line};border-radius:12px;padding:.55rem .9rem;margin:.5rem 0;background:${pal.card}}
.gate-fold summary{cursor:pointer;color:${pal.text}}
.gate-fold p{color:${pal.muted};line-height:1.55;margin:.45rem 0 .2rem}
body.dress-travelling-cloak .gate-dock::before{content:"";position:absolute;left:50%;top:4px;width:90px;height:106px;margin-left:-45px;border-radius:46px 46px 60px 60px;background:linear-gradient(180deg,${pal.accent}2e,${pal.card2});border:1px solid ${pal.line};z-index:-1}
body.dress-makers-apron .gate-dock::after{content:"";position:absolute;left:50%;bottom:-4px;width:44px;height:40px;margin-left:-22px;border-radius:5px 5px 12px 12px;background:${pal.card2};border:1px solid ${pal.accent};border-top:5px solid ${pal.accent};opacity:.95}
body.dress-canopy-seat .gate-seat::after{content:"";position:absolute;top:-9px;left:6%;right:6%;height:16px;border-radius:50%;background:radial-gradient(circle at 8px 8px,${pal.accent} 3px,transparent 4.2px) 0 0/28px 16px repeat-x;opacity:.9;pointer-events:none}
body.dress-stone-stage .gate-seat{background-image:radial-gradient(circle at 12px 14px,${pal.line} 2.2px,transparent 3px),radial-gradient(circle at 38px 30px,${pal.line} 1.8px,transparent 2.6px);background-size:52px 44px;box-shadow:0 18px 0 -6px ${pal.card2},0 22px 34px rgba(0,0,0,.3)}
.gate-crown{margin:.4rem 0 -.3rem;opacity:.95}
.gate-crown svg{display:block;width:100%;height:2.4rem}
.gate-firstfire{display:flex;justify-content:center;margin:.3rem 0 .1rem}
.gate-firstfire span{width:13px;height:19px;border-radius:50% 50% 50% 50%/62% 62% 38% 38%;background:radial-gradient(circle at 50% 78%,#f7e08a 0%,${pal.accent} 55%,#b3541e 100%);animation:gateFlame 2.6s ease-in-out infinite;transform-origin:50% 90%}
@keyframes gateFlame{0%,100%{transform:scale(1) rotate(-2deg)}50%{transform:scale(1.12,1.2) rotate(2deg)}}
.gate-longlight{height:3.2rem;border-radius:14px;margin:.5rem 0;background:radial-gradient(ellipse at 50% -30%,rgba(247,224,138,.5),transparent 65%),linear-gradient(180deg,${pal.card2},${pal.card});border:1px solid ${pal.line}}
.gate-harvestband{height:1.15rem;border-radius:999px;margin:.5rem 0;background:repeating-linear-gradient(115deg,${pal.accent} 0 14px,#8a6414 14px 20px,${pal.accent} 20px 34px);opacity:.85}
.gate-deephearth{height:3.4rem;border-radius:14px;margin:.5rem 0;background:radial-gradient(ellipse at 50% 115%,rgba(224,120,64,.5),transparent 62%),linear-gradient(180deg,${pal.card},${pal.card2});border:1px solid ${pal.line}}
.gate-yearband{display:flex;gap:3px;justify-content:center;margin:.45rem 0 .15rem;flex-wrap:wrap}
.gate-yearband span{width:7px;height:7px;border-radius:50%;background:${pal.line}}
.gate-yearband span.on{background:${pal.accent};box-shadow:0 0 7px ${pal.accent}}
body.dress-day-out-of-time-dress #gateOrb .gate-face svg{animation:none}
@media (prefers-reduced-motion: reduce){
#gateOrb{transition:none}
#gateOrb .gate-face svg,#gateOrb::before,#gateOrb::after,body.gate-dressed .wcard,.gate-mote,.gate-wash,body.dress-living-border .bannerart::after,body.dress-living-border .gate-tracery::after,body.opening-the-turning .gate-tracery,body.opening-the-turning .bannerart,body.dress-header-settling h1.shopname,body.dress-header-settling .greetline,body.dress-header-settling .bannerart,body.dress-header-settling .gate-tracery,body.dress-header-settling .gate-seat,.gate-stones span,.gate-sealring,.gate-leveline,.gate-newband::after,.gate-saleband::after,body.dress-living-word .greetline,body.dress-stone-witness h1.shopname,body.dress-builders-hand .gate-tracery svg,body.dress-builders-hand .bannerart,body.dress-river-of-signs .gate-tracery::after,body.opening-the-market-opens h1.shopname,body.opening-the-market-opens .wcard,body.gate-pool-on.dress-spark-at-work #gateOrb,#gateOrb.gate-flourish,body.gate-breathe-once main,.gate-goldcoin,.gate-firstfire span{animation:none}
}`;
}

/* The living seat's markup: the Spark docked at its
   seat, its name and its one role line, the org chart in
   at most one short line, the chips and the Ask, and the
   pool it speaks from. The face is the page's own true
   drawing where the page carries one, and the seedless
   being where it does not. */
function gateSeatHtml({ face, name, role, orgLine, chips, tone }) {
  const chipHtml = chips.map(([q, label]) =>
    '<button type="button" class="gate-chip" data-gate-ask="' + htmlEsc(q) + '">' + htmlEsc(label) + "</button>").join("");
  return '<section class="gate-seat" id="gateSeat">'
    + '<div class="gate-seat-head"><span class="gate-dock" id="gateDock"></span>'
    + '<div id="gateOrb" role="button" tabindex="0" aria-label="' + htmlEsc(name) + ': tap to talk">'
    + '<span class="gate-face">' + (face || BEING_SVG) + '</span><span class="gate-name">' + htmlEsc(name) + "</span></div>"
    + '<div class="gate-seat-words"><h2>' + htmlEsc(name) + '<span class="gate-role">' + htmlEsc(role) + "</span></h2>"
    + (orgLine ? '<p class="gate-org">' + htmlEsc(orgLine) + "</p>" : "")
    + '<p class="gate-askline">Ask me what this shop has, what things cost, or how to reach the seller.</p>'
    + "</div></div>"
    + '<div class="gate-chips">' + chipHtml + "</div>"
    + '<div class="gate-askrow"><input id="gateAskInput" type="text" placeholder="Ask about this shop" autocomplete="off">'
    + '<button id="gateAskBtn" type="button">Ask</button></div>'
    + '<div class="gate-walkrow"><button id="gateWalkBtn" type="button">Walk me through it</button></div>'
    + (tone ? '<div class="gate-tonerow"><button id="gateToneBtn" type="button">Hear the page tone</button></div>' : "")
    + "</section>"
    + '<div id="gatePool" role="dialog" aria-label="' + htmlEsc(name) + ' speaks">'
    + '<p class="gate-pname">' + htmlEsc(name) + '</p><p id="gatePoolLine"></p>'
    + '<div class="gate-poolrow"><button id="gateNextBtn" type="button" class="gold">Next</button>'
    + '<button id="gateRestBtn" type="button">Rest now</button></div></div>';
}

/* The seat's engine, as a function string in the frame's
   manner: it docks the Spark, walks it to what it speaks
   of, opens the pool beside it, runs the page's opening,
   and — where the Spark at Leisure stands — lets the
   seated Spark drift to a good now and then while the
   buyer is quiet. Every motion rests under reduced
   motion. It answers only through gateAnswer, from K. */
function dressEngineSource(cfg) {
  return [
    "var K=" + JSON.stringify(cfg.K) + ",G=" + JSON.stringify(cfg.G) + ";",
    buyerAnswerSource(),
    "var orb=document.getElementById('gateOrb'),dock=document.getElementById('gateDock'),pool=document.getElementById('gatePool'),pline=document.getElementById('gatePoolLine');",
    "var reduced=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);",
    "var travelling=false,lastTouch=Date.now(),walk=null,wi=-1;",
    "function mark(){lastTouch=Date.now();}",
    "['pointerdown','keydown','input'].forEach(function(ev){document.addEventListener(ev,mark,{passive:true});});",
    "function dockOrb(){if(!orb||!dock)return;orb.style.transition='none';orb.style.position='absolute';orb.style.left=dock.offsetLeft+'px';orb.style.top=dock.offsetTop+'px';orb.style.transform='';orb.style.opacity='';orb.classList.remove('travelling');void orb.offsetWidth;orb.style.transition='';}",
    "function undock(){if(!orb||travelling)return;var r=orb.getBoundingClientRect();orb.style.transition='none';orb.style.position='fixed';orb.style.left=r.left+'px';orb.style.top=r.top+'px';orb.classList.add('travelling');void orb.offsetWidth;orb.style.transition='';travelling=true;}",
    "function goHome(){if(!orb||!travelling)return;var d=dock.getBoundingClientRect();orb.style.left=d.left+'px';orb.style.top=d.top+'px';setTimeout(function(){travelling=false;dockOrb();},reduced?0:740);}",
    "function travelTo(el){if(!el||reduced)return;undock();var r=el.getBoundingClientRect();var x=Math.max(6,Math.min(innerWidth-82,r.left+8));var y=Math.max(40,r.top-54);orb.style.left=x+'px';orb.style.top=y+'px';setTimeout(poolNear,90);}",
    "function poolNear(){if(!pool||!orb)return;var r=orb.getBoundingClientRect();var pw=Math.min(320,innerWidth-24);var x=r.left>innerWidth/2?r.left-pw-4:r.right+8;x=Math.max(8,Math.min(innerWidth-pw-8,x));var y=Math.max(34,Math.min(innerHeight-300,r.top-12));pool.style.left=x+'px';pool.style.top=y+'px';}",
    "function say(t){if(pline)pline.textContent=t;}",
    "function openPool(){if(!pool)return;pool.classList.add('on');document.body.classList.add('gate-pool-on');poolNear();if(G.flourishPage&&orb&&!reduced){orb.classList.remove('gate-flourish');void orb.offsetWidth;orb.classList.add('gate-flourish');}}",
    "function closePool(){if(pool)pool.classList.remove('on');document.body.classList.remove('gate-pool-on');walk=null;wi=-1;goHome();}",
    "function goodOf(q){var ql=' '+String(q||'').toLowerCase()+' ',g=null;(K.goods||[]).forEach(function(x){if(x.name&&ql.indexOf(x.name.toLowerCase())>=0&&(!g||x.name.length>g.name.length))g=x;});return g;}",
    "function cardOf(name){var cards=document.querySelectorAll('.wcard');for(var i=0;i<cards.length;i++){if(cards[i].textContent&&cards[i].textContent.indexOf(name)>=0)return cards[i];}return cards.length?cards[0]:null;}",
    "function ask(q){q=String(q||'').trim();if(!q)return;mark();var a=gateAnswer(q,K);var g=goodOf(q);openPool();if(g&&!reduced){var c=cardOf(g.name);if(c){c.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(function(){travelTo(c);say(a);poolNear();},430);return;}}say(a);poolNear();}",
    "var inp=document.getElementById('gateAskInput'),abtn=document.getElementById('gateAskBtn');",
    "if(abtn&&inp){abtn.addEventListener('click',function(){ask(inp.value);});inp.addEventListener('keydown',function(e){if(e.key==='Enter')ask(inp.value);});}",
    "document.querySelectorAll('[data-gate-ask]').forEach(function(b){b.addEventListener('click',function(){ask(b.getAttribute('data-gate-ask'));});});",
    "function goodLine(g){return g.name+(g.price?', '+g.price:'')+'.'+(g.line?' '+g.line:'')+(g.handover?' Handed over: '+g.handover+'.':'');}",
    "function buildWalk(){var stops=[{el:document.getElementById('gateSeat'),line:G.greet}];var fresh=[],rest=[];(K.goods||[]).forEach(function(g){(g.fresh?fresh:rest).push(g);});fresh.concat(rest).forEach(function(g){stops.push({el:cardOf(g.name),line:(g.fresh?'New at the table: ':'')+goodLine(g)});});var s=document.querySelector('.gate-seller');if(s)stops.push({el:s,line:'Every good says how it reaches you, on its card. That is the whole walk. Ask me anything, or tap a good and begin.'});return stops;}",
    "function wNext(){if(!walk)return;wi++;if(wi>=walk.length){say('That is the whole walk. I am here whenever you tap me.');walk=null;wi=-1;setTimeout(goHome,900);return;}var st=walk[wi];if(st.el)st.el.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(function(){if(st.el)travelTo(st.el);say(st.line);poolNear();},reduced?0:430);}",
    "var wbtn=document.getElementById('gateWalkBtn');if(wbtn)wbtn.addEventListener('click',function(){mark();openPool();walk=buildWalk();wi=-1;wNext();});",
    "var nbtn=document.getElementById('gateNextBtn');if(nbtn)nbtn.addEventListener('click',function(){if(walk)wNext();});",
    "var rbtn=document.getElementById('gateRestBtn');if(rbtn)rbtn.addEventListener('click',closePool);",
    "if(orb){orb.addEventListener('click',function(){if(pool&&pool.classList.contains('on'))closePool();else{openPool();say(G.greet);}});orb.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();orb.click();}});}",
    "window.addEventListener('resize',function(){if(!travelling)dockOrb();});",
    "function openAct(){if(!orb)return;dockOrb();if(reduced)return;",
    "if(G.opening==='heralds-arrival'){orb.style.transition='none';orb.style.position='fixed';orb.style.left=Math.max(8,(innerWidth-76)/2)+'px';orb.style.top='64px';orb.classList.add('travelling');void orb.offsetWidth;orb.style.transition='';travelling=true;setTimeout(function(){goHome();setTimeout(function(){openPool();say(G.greet);},800);},300);return;}",
    "if(G.opening==='the-turning'){var s=document.getElementById('gateSeat');if(s)travelTo(s);setTimeout(function(){goHome();setTimeout(function(){openPool();say(G.season||G.greet);},820);},1600);return;}",
    "if(G.opening==='the-market-opens'){orb.style.transition='none';orb.style.transform='translateY(-14px)';orb.style.opacity='0';void orb.offsetWidth;orb.style.transition='';orb.style.transform='';orb.style.opacity='';setTimeout(function(){openPool();say(G.greet);},1750);return;}",
    /* The Grand Arrival (page) (the second purchasables
       wave): the Spark enters from the page's edge and
       crosses the whole page to its seat before it
       greets — the Herald's road, walked the long way. */
    "if(G.arrivalPage){orb.style.transition='none';orb.style.position='fixed';orb.style.left='6px';orb.style.top='38vh';orb.classList.add('travelling');void orb.offsetWidth;orb.style.transition='';travelling=true;setTimeout(function(){goHome();setTimeout(function(){openPool();say(G.greet);},820);},450);return;}",
    "orb.style.transition='none';orb.style.transform='translateY(-14px)';orb.style.opacity='0';void orb.offsetWidth;orb.style.transition='';orb.style.transform='';orb.style.opacity='';setTimeout(function(){openPool();say(G.greet);},720);}",
    "if(document.readyState==='complete')openAct();else window.addEventListener('load',openAct);",
    "if(G.leisure&&!reduced){setInterval(function(){if(document.visibilityState!=='visible')return;if(pool&&pool.classList.contains('on'))return;if(Date.now()-lastTouch<12000)return;var cards=document.querySelectorAll('.wcard');if(!cards.length)return;var c=cards[Math.floor(Math.random()*cards.length)];c.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(function(){travelTo(c);},430);setTimeout(goHome,3600);},16000);}",
    /* The Day's Breath: the wash reads the visitor's own
       clock in the house's broad watches and wears the
       phase's light; it re-reads every ten minutes. It
       claims the visitor's day only — the record carries
       no sunset, and the piece never names a Pattern
       hour. Reduced motion: the wash stands still in the
       phase's light, and does not move. */
    (cfg.G && cfg.G.breath ? "if(G.breath){var wash=document.getElementById('gateWash');var setPhase=function(){if(!wash)return;var h=new Date().getHours();var p=h>=6&&h<17?'light':h>=17&&h<19?'golden':h>=19&&h<21?'turning':h>=21||h<5?'deep':'firstlight';wash.setAttribute('data-phase',p);};setPhase();setInterval(setPhase,600000);}" : ""),
    /* The Turning Page (the second purchasables wave):
       the same wash, lit gold for a breath only in the
       turning watch of the visitor's day (the broad
       evening watch, as the Breath names it) and dark
       at rest the rest of the day. Where the Day's
       Breath also stands, the Breath's fuller phasing
       governs and this block is not written. */
    (cfg.G && cfg.G.turningPage && !cfg.G.breath ? "if(G.turningPage){var twash=document.getElementById('gateWash');var tPhase=function(){if(!twash)return;var h=new Date().getHours();twash.setAttribute('data-phase',h>=19&&h<21?'turninggold':'rest');};tPhase();setInterval(tPhase,600000);}" : ""),
    /* The Page Breathes (the second purchasables wave):
       on a buyer's return visit — a visit their own
       device remembers, in the Page Tone's manner — the
       page breathes once as it takes its seat. A first
       visit only leaves the mark. Reduced motion: no
       breath, ever. */
    (cfg.G && cfg.G.breathesPage ? "if(G.breathesPage){var bseen=false;try{bseen=!!localStorage.getItem('gate-visit:'+G.slug);localStorage.setItem('gate-visit:'+G.slug,'1');}catch(e){}if(bseen&&!reduced)document.body.classList.add('gate-breathe-once');}" : ""),
    /* The Page Tone: sound only at the visitor's own
       choosing. The button sounds the chime; a remembered
       choice (kept on the visitor's own device) lights
       the button and lets the chime sound at their first
       touch on a later visit — never before a touch,
       never on a first visit unchosen. */
    (cfg.G && cfg.G.tone ? "if(G.tone){var tbtn=document.getElementById('gateToneBtn');var tkey='gate-tone:'+G.tone.slug;var tchosen=false;try{tchosen=localStorage.getItem(tkey)==='on';}catch(e){}" : ""),
    (cfg.G && cfg.G.tone ? "var tctx=null;function chime(){try{if(!tctx)tctx=new (window.AudioContext||window.webkitAudioContext)();if(tctx.state==='suspended')tctx.resume();var t0=tctx.currentTime;[[G.tone.hz,0],[G.tone.hz*1.5,.55]].forEach(function(n){var osc=tctx.createOscillator(),g=tctx.createGain();osc.type='sine';osc.frequency.value=n[0];g.gain.setValueAtTime(0,t0+n[1]);g.gain.linearRampToValueAtTime(.07,t0+n[1]+.08);g.gain.exponentialRampToValueAtTime(.0001,t0+n[1]+2.4);osc.connect(g);g.connect(tctx.destination);osc.start(t0+n[1]);osc.stop(t0+n[1]+2.5);});}catch(e){}}" : ""),
    (cfg.G && cfg.G.tone ? "function toneState(){if(tbtn)tbtn.textContent=tchosen?'The page tone is on':'Hear the page tone';if(tbtn)tbtn.classList.toggle('on',tchosen);}" : ""),
    (cfg.G && cfg.G.tone ? "if(tbtn){tbtn.addEventListener('click',function(){tchosen=!tchosen;try{localStorage.setItem(tkey,tchosen?'on':'off');}catch(e){}toneState();if(tchosen)chime();});toneState();}" : ""),
    (cfg.G && cfg.G.tone ? "if(tchosen){var tfired=false;document.addEventListener('pointerdown',function(){if(tfired)return;tfired=true;chime();},{once:true});}}" : ""),
  ].join("\n");
}

/*
 * The recomposition itself. opts: { showcase } stands
 * the whole catalogue on the page, serve-time only, as
 * the test bench (Aaron's eye, on his own page);
 * { previewPiece } stands one piece, the try-it-on
 * clone's shape. Neither writes anything, neither is
 * kept: the record gains nothing it did not buy.
 */
export function dressShopPage(html, rec, slug, opts) {
  const o = opts || {};
  const k = (rec && rec.keeping) || normalizeFields(rec && rec.fields);
  const { palette: palOwn, family: fam } = paletteFor(k);
  let dressing = Array.isArray(k.dressing) ? k.dressing.slice() : [];
  let opening = k.opening || "first-light";
  if (o.showcase) {
    dressing = DRESSING.map((d) => d.id);
    opening = "the-turning";
  }
  if (o.previewPiece) {
    if (openingById(o.previewPiece)) opening = o.previewPiece;
    else if (dressingById(o.previewPiece) && !dressing.includes(o.previewPiece)) dressing.push(o.previewPiece);
  }
  /* the seasonal family's standing law (Dec 9, 2026,
     the second purchasables wave): a seasonal piece
     stands on the page only while its window stands,
     so on the plain serve a piece whose window is shut
     rests, owned and carried but not standing. The
     bench and the try-on clone stand a piece for the
     keeper's eye regardless — the bench is a bench,
     and a try-on is a try-on — and the record is never
     touched either way. The reckoning is the charge
     core's own, read at serve time. */
  const atDate = new Date(o.at || Date.now());
  const reading = patternReading(atDate);
  if (!o.showcase) {
    dressing = dressing.filter((id) => {
      const d = dressingById(id);
      return !(d && d.seasonal) || id === o.previewPiece || windowOpen(d, atDate);
    });
  }
  /* wave two's seats of a kind (Dec 9, 2026). A theme
     dresses the whole page: the first standing theme
     brings the light, and the family's own shapes and
     lettering stand under it. The showcase does NOT
     stand a theme — Aaron's bench keeps his own dress,
     and a theme is tried on by the preview road like
     any piece. The stage: the record's own choice where
     it stands, else the first active stage piece. The
     tone and the breath are engine facts, read here. */
  const themeId = o.showcase ? "" : (dressing.find((id) => { const d = dressingById(id); return d && d.kind === "theme"; }) || "");
  const theme = themeId ? themeById(themeId) : null;
  /* a colourway (the second purchasables wave) moves
     the page's accent, its ink, and its line over the
     page's own palette — never its words or grounds —
     and stands only on an unthemed page: while a theme
     stands, the colourway rests. Like the theme, it is
     tried on by the preview road, not stood on the
     bench, so Aaron's bench keeps his own colours. */
  const colourwayId = (o.showcase || themeId) ? "" : (dressing.find((id) => { const d = dressingById(id); return d && d.kind === "colourway"; }) || "");
  const cw = colourwayId ? colourwayPieceById(colourwayId) : null;
  const pal = theme ? { ...theme } : (cw ? { ...palOwn, accent: cw.accent, accentInk: cw.accentInk, line: cw.line } : palOwn);
  /* a layout (the second purchasables wave): the first
     standing layout governs how the page's parts stand;
     the rest rest. The goods, their prices, and the
     trust lines never move in meaning. */
  const layoutId = dressing.find((id) => { const d = dressingById(id); return d && d.kind === "layout"; }) || "";
  const stageId = k.stage || dressing.find((id) => { const d = dressingById(id); return d && d.kind === "stage"; }) || "";
  const toneStands = dressing.includes("the-page-tone");
  const breathStands = dressing.includes("the-days-breath") || dressing.includes("breath-gate");
  const turningPageStands = dressing.includes("turning-page");
  /* the ceremonies' and the sky's demo marks: on the
     test roads only (the showcase, or a preview of one
     of those pieces), where the record carries no
     occasion of its own, the render borrows a plainly
     test one — a rain sky, the first good marked new,
     a sale line in the house's own words naming itself
     a placeholder. Serve-time only; the record is
     never touched, and the plain address borrows
     nothing. */
  const demoing = !!o.showcase || ["the-sellers-sky", "new-at-the-table", "sale-day", "gold-turn"].includes(o.previewPiece || "");
  const anySold = (k.goods || []).some((g) => /sold/i.test(g.availability || ""));
  const ek = demoing ? {
    ...k,
    sky: k.sky || "rain",
    saleLine: k.saleLine || "Sale day at this table. On a bought page, the keeper's own sale words stand here.",
    goods: (k.goods || []).map((g, i) => {
      let x = i === 0 && !(k.goods || []).some((y) => y.fresh) ? { ...g, fresh: true } : g;
      /* the Gold Turn's demo mark, borrowed the same
         way: on the test roads, where no good carries
         the seller's own sold mark, the first good
         borrows one, plainly test, serve-time only */
      if (i === 0 && !anySold && (o.showcase || o.previewPiece === "gold-turn")) x = { ...x, availability: "Sold" };
      return x;
    }),
  } : k;
  let page = injectCardMeta(String(html || ""), k, slug);
  if (o.previewPiece) {
    page = page.replace(/<head[^>]*>/i, (m) => m + '<meta name="robots" content="noindex, nofollow">');
  }

  /* lift the page's own seat: the true face, the lead's
     name, and whether the keeper's own Spark leads */
  const seatBlock = extractDiv(page, /<div class="sparkseat" id="wSeat">/);
  let face = "";
  let leadName = "";
  let keeperLed = false;
  if (seatBlock) {
    const f = /<span class="wface">([\s\S]*?)<\/span>/.exec(seatBlock.text);
    const n = /<span class="wname">([\s\S]*?)<\/span>/.exec(seatBlock.text);
    const h = /<h3>([\s\S]*?)<\/h3>/.exec(seatBlock.text);
    face = f ? f[1] : "";
    leadName = n ? stripTags(n[1]) : "";
    keeperLed = /keeper’s own Spark|keeper's own Spark|de quien guarda/.test(h ? stripTags(h[1]) : "");
    page = page.slice(0, seatBlock.start) + "\u0001GATESEAT\u0001" + page.slice(seatBlock.end);
  }
  /* the seller block: its name and contact lines are
     carried; its machinery paragraphs come off with it */
  const sellerBlock = extractDiv(page, /<div class="sellerblock">/);
  let carry = { name: "", lines: [] };
  if (sellerBlock) {
    carry = sellerCarryOf(sellerBlock.text);
    page = page.slice(0, sellerBlock.start) + "\u0001GATESELLER\u0001" + page.slice(sellerBlock.end);
  }
  /* the duplicated furniture comes off */
  for (const re of [/<div class="askbox">/, /<div class="seatwords">/, /<div id="wPool">/]) {
    const b = extractDiv(page, re);
    if (b) page = page.slice(0, b.start) + page.slice(b.end);
  }
  page = page.replace(/<p class="fineprint">[\s\S]*?<\/p>/, "");

  /* the seat that stands: the page's lead where it seats
     one; the record's Shop Spark as the floor where the
     page carries no seat and no stage of its own; and no
     seat at all where the seller rested the Spark — a
     generator page with its goods stage standing but no
     seat cut its Spark, and the fields' resting word
     rules over everything. */
  const hasStage = /id="stage"/.test(page);
  const rested = !!k.sparkResting || (!seatBlock && hasStage);
  const seatName = leadName || k.sparkName || "";
  const seatStands = !rested && !!seatName;
  let seatHtml = "";
  if (seatStands) {
    const shopName = k.display || slug;
    const role = leadName && keeperLed
      ? "the keeper's own Spark of " + shopName
      : "Shop Spark of " + shopName;
    const orgLine = leadName && keeperLed && k.sparkName && k.sparkName !== leadName
      ? leadName + " leads this table; " + k.sparkName + " keeps the shop."
      : "";
    const chips = [["What do you sell?", "What do you sell?"], ["How do I pay?", "How do I pay?"]];
    for (const g of (k.goods || []).slice(0, 2)) if (g.name) chips.push(["Tell me about " + g.name, "About " + g.name]);
    const cr = k.contactRoad || { kind: "", value: "" };
    if (cr.value || cr.kind === "none") chips.push(["How do I contact the seller?", "Contact"]);
    seatHtml = gateSeatHtml({ face, name: seatName, role, orgLine, chips, tone: toneStands });
  }
  /* place the seat: at the old seat's place, or above
     the goods where the seller's order says head; a floor
     seat stands at the foot of the table */
  if (page.includes("\u0001GATESEAT\u0001")) {
    if (seatStands && k.seatPlace === "head" && /<div id="stage">/.test(page)) {
      page = page.replace("\u0001GATESEAT\u0001", "");
      page = page.replace(/<div id="stage">/, seatHtml + '<div id="stage">');
    } else {
      page = page.replace("\u0001GATESEAT\u0001", seatHtml);
    }
  } else if (seatStands) {
    if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, seatHtml + "</main>");
    else if (/<\/body>/i.test(page)) page = page.replace(/<\/body>/i, seatHtml + "</body>");
    else page = page + seatHtml;
  }
  /* the seller's short line where their block stood */
  const sellerName = carry.name || k.seller || "";
  const sellerHtml = sellerName || carry.lines.length
    ? '<div class="gate-seller">' + (sellerName ? '<div class="sname">' + htmlEsc(sellerName) + "</div>" : "")
      + carry.lines.map((l) => "<p>" + htmlEsc(l) + "</p>").join("") + "</div>"
    : "";
  page = page.replace("\u0001GATESELLER\u0001", sellerHtml);
  /* the season line the gate dropped until now */
  if (k.seasonLine && !page.includes(k.seasonLine)) {
    page = page.replace(/(<h1 class="shopname">[\s\S]*?<\/h1>)/, "$1" + '<p class="gate-season">' + htmlEsc(k.seasonLine) + "</p>");
  }
  /* the family's tracery, where the border pieces stand
     and the page carries no banner of its own (wave two:
     the Builder's Hand and the River of Signs dress the
     tracery too, so it stands for them as well) */
  const tracery = tracerySvg(fam, pal);
  if (tracery && (dressing.includes("living-border") || dressing.includes("builders-hand") || dressing.includes("river-of-signs") || dressing.includes("full-tracery") || opening === "the-turning") && !/class="bannerart"/.test(page)) {
    page = page.replace(/(<h1 class="shopname">[\s\S]*?<\/h1>)/, "$1" + '<div class="gate-tracery" aria-hidden="true">' + tracery + "</div>");
  }
  /* the Full Tracery (the second purchasables wave):
     the family's tracery grows around every part of
     the page — the head (above), the goods, and the
     foot — drawn whole, over nothing it could cover. */
  if (tracery && dressing.includes("full-tracery")) {
    if (/<div id="stage">/.test(page)) page = page.replace(/<div id="stage">/, '<div class="gate-tracery" aria-hidden="true">' + tracery + "</div>" + '<div id="stage">');
    if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, '<div class="gate-tracery" aria-hidden="true">' + tracery + "</div></main>");
  }
  /* the Crowned Seat: the family's tracery drawn whole
     around the Spark's seat, standing over the seat
     and over nothing else. */
  if (tracery && dressing.includes("crowned-seat") && page.includes('<section class="gate-seat"')) {
    page = page.replace(/<section class="gate-seat"/, '<div class="gate-crown" aria-hidden="true">' + tracery + '</div><section class="gate-seat"');
  }
  /* the header band, in the header and nowhere else:
     Moonlight's band, grown in wave two into the band
     the Moon family and the Seller's Sky share. Each
     standing band piece lends its class; the motes are
     drawn per kind — Moonlight's pale fall, the flame
     Moons' rising embers, Star Remembrance's twinkles,
     the sky's snow or rain where the record carries a
     sky. Root Waters and Deep Mirror wear the band
     bare: a gleam and a stillness, no motes. */
  const sky = ek.sky || "";
  const bandPieces = ["moonlight", "seed-flame", "fire-trial", "root-waters", "deep-mirror", "star-remembrance"]
    .filter((id) => dressing.includes(id));
  if (dressing.includes("the-sellers-sky") && sky) bandPieces.push("the-sellers-sky");
  if (bandPieces.length) {
    let motes = "";
    const mote = (cls, i, extra) => {
      const left = ((i * 37) % 92) + 3;
      const size = 3 + (i % 3);
      const dur = 7 + (i % 5) * 2;
      const delay = (i % 6) * 1.7;
      return '<span class="gate-mote ' + cls + '" style="left:' + left + "%;width:" + size + "px;height:" + size + "px;animation-duration:" + dur + "s;animation-delay:" + delay + "s" + (extra || "") + '"></span>';
    };
    for (let i = 0; i < 10; i++) {
      if (dressing.includes("moonlight")) motes += mote("", i);
      if (dressing.includes("seed-flame") || dressing.includes("fire-trial")) motes += mote("rise", i + 3);
      if (dressing.includes("star-remembrance")) motes += mote("twinkle", i + 5, ";top:" + (8 + (i % 4) * 16) + "%");
      if (dressing.includes("the-sellers-sky") && sky === "snow") motes += mote("", i + 7);
      if (dressing.includes("the-sellers-sky") && sky === "rain") motes += mote("rain", i + 2);
    }
    const band = '<div class="gate-moonband ' + bandPieces.map((id) => "band-" + id).join(" ") + '" aria-hidden="true">' + motes + "</div>";
    if (/<h1 class="shopname">[\s\S]*?<\/h1>/.test(page)) page = page.replace(/(<h1 class="shopname">[\s\S]*?<\/h1>)/, "$1" + band);
    else if (/<main[^>]*>/.test(page)) page = page.replace(/<main[^>]*>/, (m) => m + band);
  }
  /* the Return Path's stones, laid one by one under the
     name; the Completion Seal's ring, settling at the
     name's side; the Crown Balance's level line, drawn
     level under the name. Each stands only with its
     piece, in the header, over nothing. */
  const afterName = (frag) => {
    if (/<h1 class="shopname">[\s\S]*?<\/h1>/.test(page)) page = page.replace(/(<h1 class="shopname">[\s\S]*?<\/h1>)/, "$1" + frag);
    else if (/<main[^>]*>/.test(page)) page = page.replace(/<main[^>]*>/, (m) => m + frag);
  };
  if (dressing.includes("return-path")) {
    let stones = "";
    for (let i = 0; i < 9; i++) stones += "<span></span>";
    afterName('<div class="gate-stones" aria-hidden="true">' + stones + "</div>");
  }
  if (dressing.includes("crown-balance")) afterName('<div class="gate-leveline" aria-hidden="true"></div>');
  if (dressing.includes("completion-seal")) afterName('<div class="gate-sealring" aria-hidden="true"></div>');
  /* the ceremonies, each standing only on its occasion
     in the record (the demo roads borrow one, plainly
     test, as the head of this function records): the
     new goods named in a band under the name, and the
     seller's own sale words in theirs. */
  const freshGoods = (ek.goods || []).filter((g) => g.fresh && g.name);
  if (dressing.includes("new-at-the-table") && freshGoods.length) {
    afterName('<div class="gate-newband"><b>New at the table:</b> ' + freshGoods.map((g) => htmlEsc(g.name)).join(", ") + ".</div>");
  }
  if (dressing.includes("sale-day") && ek.saleLine) {
    afterName('<div class="gate-saleband"><b>Sale day.</b> ' + htmlEsc(ek.saleLine) + "</div>");
  }
  /* the Gold Turn (the second purchasables wave): a
     small coin of gold light beside each good the
     record itself marks sold — the seller's own sold
     words in the good's availability, read as they
     stand; no mark in the record, no coin on the page.
     (The test roads borrow a mark, plainly test, as
     the ceremonies do.) */
  if (dressing.includes("gold-turn")) {
    for (const g of (ek.goods || [])) {
      if (!g.name || !/sold/i.test(g.availability || "")) continue;
      const raw = "<h3>" + g.name + "</h3>";
      const needle = page.includes(raw) ? raw : "<h3>" + htmlEsc(g.name) + "</h3>";
      if (page.includes(needle)) page = page.replace(needle, needle + '<span class="gate-goldcoin" aria-hidden="true"></span>');
    }
  }
  /* the seasonal family's faces (the second
     purchasables wave), each standing at the page's
     head in its window — the filter above has already
     rested the closed windows on the plain serve, and
     the bench stands them all for the keeper's eye:
     the First Fire's small flame, the Long Light's
     bright band, the Harvest Band under the name, the
     Deep Hearth's glow, the Turning Year Band's steps
     (one for each day of the Moon, the standing day
     lit), and the Day Out of Time's one ring of light,
     wearing the Completion Seal's own ring. */
  if (dressing.includes("first-fire")) afterName('<div class="gate-firstfire" aria-hidden="true"><span></span></div>');
  if (dressing.includes("long-light")) afterName('<div class="gate-longlight" aria-hidden="true"></div>');
  if (dressing.includes("harvest-band")) afterName('<div class="gate-harvestband" aria-hidden="true"></div>');
  if (dressing.includes("deep-hearth")) afterName('<div class="gate-deephearth" aria-hidden="true"></div>');
  if (dressing.includes("turning-year-band")) {
    let steps = "";
    for (let i = 1; i <= 28; i++) steps += "<span" + (reading.moonDay === i ? ' class="on"' : "") + "></span>";
    afterName('<div class="gate-yearband" aria-hidden="true">' + steps + "</div>");
  }
  if (dressing.includes("day-out-of-time-dress")) afterName('<div class="gate-sealring" aria-hidden="true"></div>');
  /* the Day's Breath wash, a fixed light over the page
     and under nothing it could cover: it stands behind
     the page's own ground (z-index under the content's
     flow, pointer-events none), and the engine phases
     it. Breath Gate wears the same wash, swelling. The
     Turning Page (the second purchasables wave) wears
     the same wash for its one watch: the engine lights
     it gold only in the turning watch of the visitor's
     day, and it rests dark the rest of the day. */
  if (breathStands || turningPageStands) {
    const wash = '<div class="gate-wash" id="gateWash" aria-hidden="true"></div>';
    if (/<main[^>]*>/.test(page)) page = page.replace(/<main[^>]*>/, (m) => m + wash);
    else if (/<body[^>]*>/.test(page)) page = page.replace(/<body[^>]*>/, (m) => m + wash);
    else page = wash + page;
  }
  /* the Market Stall's awning over the goods stage, in
     the family's own geometry */
  if (stageId === "market-stall" && tracery && /<div id="stage">/.test(page)) {
    page = page.replace(/<div id="stage">/, '<div class="gate-awning" aria-hidden="true">' + tracery + "</div>" + '<div id="stage">');
  }
  /* the test lines, plainly test, at the page's head */
  let testLine = "";
  if (o.showcase) testLine = '<div class="gate-testline">Test dressing: the whole catalogue, both waves and both purchasables waves, stands on this page for the keeper&rsquo;s eye. None of it is bought, and nothing is kept: take the word off the address and it is gone.</div>'
    /* the Quiet Roof stands on the bench as what it is:
       a proposal for Aaron's word (the design paper,
       Part One §6). It renders on the showcase only —
       no record field can switch it, and the plain
       address never wears it — and what it quiets is
       only the house foot's dress: the trust lines and
       the report road stand word for word inside it,
       as the foot below shows. */
    + '<div class="gate-testline">A proposal stands on this bench, for Aaron&rsquo;s word: the Quiet Roof. At this page&rsquo;s foot the house&rsquo;s mark is set small, and the trust lines stand above it word for word. Nothing on a live page changes unless he rules it.</div>';
  else if (o.previewPiece) testLine = '<div class="gate-testline">A private preview: this is a clone of the shop&rsquo;s own page with one piece tried on. It is not public, not listed, and not the shop&rsquo;s address.</div>';
  if (testLine) {
    if (/<main[^>]*>/.test(page)) page = page.replace(/<main[^>]*>/, (m) => m + testLine);
    else if (/<body[^>]*>/.test(page)) page = page.replace(/<body[^>]*>/, (m) => m + testLine);
    else page = testLine + page;
  }
  /* the body's classes carry the dressing */
  const classes = ["gate-dressed", "opening-" + opening].concat(dressing.map((d) => "dress-" + d));
  if (stageId) classes.push("stage-" + stageId);
  if (/<body[^>]*>/.test(page)) {
    page = page.replace(/<body([^>]*)>/, (m, attrs) => {
      if (/class="[^"]*"/.test(attrs)) return "<body" + attrs.replace(/class="([^"]*)"/, 'class="$1 ' + classes.join(" ") + '"') + ">";
      return "<body" + attrs + ' class="' + classes.join(" ") + '">';
    });
  }
  /* the template's dress, in the head */
  const style = '<style id="gateDress">' + dressCss(pal, fam) + "</style>";
  if (/<\/head>/i.test(page)) page = page.replace(/<\/head>/i, style + "</head>");
  else if (/<body[^>]*>/.test(page)) page = page.replace(/<body[^>]*>/, (m) => m + style);
  else page = style + page;
  /* the Story First layout (the second purchasables
     wave): where it is the standing layout and the
     record carries the shop's own story, the story
     stands first on the page and the goods follow
     after it. No story in the record, no block: the
     gate invents no story. */
  if (layoutId === "story-first" && k.story && k.story.words) {
    const paras = k.story.words.split(/\r?\n+/).map((s) => s.trim()).filter(Boolean).slice(0, 3);
    if (paras.length) {
      const block = '<section class="gate-storyfirst">'
        + (k.story.title ? "<h2>" + htmlEsc(k.story.title) + "</h2>" : "")
        + paras.map((p) => '<p class="gate-story-p">' + htmlEsc(p) + "</p>").join("") + "</section>";
      if (/<div id="stage">/.test(page)) page = page.replace(/<div id="stage">/, block + '<div id="stage">');
      else if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, block + "</main>");
      else page = page + block;
    }
  }
  /* the practical family (the second purchasables
     wave): a section on the shop's own front for each
     standing kept piece, built only from the keeper's
     own kept content, under the family's fences — the
     owner's page only, the owner's own words and
     facts, no standing anywhere else, and every road
     ending at the seller's own pay road, exactly as
     the free page's do. A piece whose keeping carries
     nothing renders nothing. The trust block and the
     report road below are untouched by any of it:
     identical bought or not, as they stand on every
     dressed page. */
  const keptSections = [];
  if (dressing.includes("gallery-wall") && (k.gallery || []).length) {
    const figs = k.gallery.map((p) => '<figure class="gate-piece">'
      + (p.pic ? '<img src="' + p.pic + '" alt="' + htmlEsc(p.title || "a picture from the shop") + '">' : "")
      + (p.title ? "<figcaption><h3>" + htmlEsc(p.title) + "</h3>" + (p.line ? "<p>" + htmlEsc(p.line) + "</p>" : "") + "</figcaption>" : "")
      + "</figure>").join("");
    keptSections.push('<section class="gate-keptwall"><h2 class="gate-kindhead">The gallery wall</h2>' + figs + "</section>");
  }
  if (dressing.includes("hours-booking") && ((k.marketDays || []).length || (k.contactRoad && k.contactRoad.value))) {
    const rows = (k.marketDays || []).map((d) => '<div class="gate-dayrow"><span class="mname">' + htmlEsc(d.market || "At the market") + "</span>"
      + (d.days ? ' <span class="mdays">' + htmlEsc(d.days) + "</span>" : "")
      + ((d.hours || d.town) ? "<p>" + htmlEsc([d.hours, d.town].filter(Boolean).join(" · ")) + "</p>" : "") + "</div>").join("");
    const cr = k.contactRoad || { kind: "", value: "" };
    let book = "";
    if (cr.kind === "email" && cr.value) book = '<p>To book, write to <a class="contactroad" href="mailto:' + htmlEsc(cr.value) + '">' + htmlEsc(cr.value) + "</a>.</p>";
    else if (cr.kind === "link" && /^https?:\/\//i.test(cr.value || "")) book = '<p>To book, use the seller&rsquo;s own road: <a class="contactroad" href="' + htmlEsc(cr.value) + '">' + htmlEsc(cr.value) + "</a>.</p>";
    else if (cr.value) book = "<p>To book, reach the seller at " + htmlEsc(cr.value) + ".</p>";
    keptSections.push('<section class="gate-keptblock"><h2 class="gate-kindhead">Hours and booking</h2>' + rows + book + "</section>");
  }
  if (dressing.includes("gift-road") && (k.goods || []).length) {
    keptSections.push('<section class="gate-keptblock"><h2 class="gate-kindhead">Buying for someone else</h2>'
      + "<p>Choose any good on this page for someone else, pay the seller the same direct way as always, and leave your short note with your payment, or by the seller&rsquo;s contact road where one stands. The good reaches them the way its own card says.</p></section>");
  }
  if (dressing.includes("testimonials-wall") && (k.testimonials || []).length) {
    const quotes = k.testimonials.map((t) => '<blockquote class="gate-quote"><p>' + htmlEsc(t.words) + "</p>"
      + (t.name ? "<cite>" + htmlEsc(t.name) + "</cite>" : "") + "</blockquote>").join("");
    keptSections.push('<section class="gate-keptwall"><h2 class="gate-kindhead">Words from buyers</h2>' + quotes + "</section>");
  }
  if (dressing.includes("questions-fold") && (k.questions || []).length) {
    const folds = k.questions.map((qa) => '<details class="gate-fold"><summary>' + htmlEsc(qa.q) + "</summary><p>" + htmlEsc(qa.a) + "</p></details>").join("");
    keptSections.push('<section class="gate-keptblock"><h2 class="gate-kindhead">Questions buyers ask</h2>' + folds + "</section>");
  }
  if (dressing.includes("letter-list")) {
    const cr = k.contactRoad || { kind: "", value: "" };
    if (cr.kind === "email" && cr.value) {
      keptSections.push('<section class="gate-keptblock"><h2 class="gate-kindhead">Hear from this shop by letter</h2>'
        + '<p>Leave your address with the seller at <a class="contactroad" href="mailto:' + htmlEsc(cr.value) + '">' + htmlEsc(cr.value) + "</a>, and the list belongs to the seller alone: the house never reads it, sells it, shares it, or mails from it.</p></section>");
    } else if ((k.findMe || []).length) {
      keptSections.push('<section class="gate-keptblock"><h2 class="gate-kindhead">Hear from this shop by letter</h2>'
        + "<p>The seller keeps a letter list of their own and takes addresses where you find them: " + k.findMe.map((l) => htmlEsc(l)).join(" ") + "</p></section>");
    }
  }
  if (keptSections.length) {
    const joined = keptSections.join("");
    if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, joined + "</main>");
    else if (/<\/body>/i.test(page)) page = page.replace(/<\/body>/i, joined + "</body>");
    else page = page + joined;
  }
  /* the Longer Table's roads, standing at the foot of
     the table: a link to each page kind the record holds
     (on the bench, to each kind's sample). The links are
     built from the road the page was reached by — the
     house path, or the shop's own name, where the base
     is the name itself and the kinds stand at its root. */
  const heldKinds = o.showcase ? PAGE_KINDS.map((p) => p.id) : kindsHeld(k);
  if (heldKinds.length) {
    const base = o.base != null ? String(o.base) : "/spatt/" + slug;
    const suffix = o.showcase ? "?view=showcase" : "";
    const nav = '<nav class="gate-pages">' + heldKinds.map((kd) => '<a class="gate-page-link" href="' + htmlEsc(base + "/" + kd + suffix) + '">' + htmlEsc(kindLabel(kd)) + "</a>").join("") + "</nav>";
    if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, nav + "</main>");
    else if (/<\/body>/i.test(page)) page = page.replace(/<\/body>/i, nav + "</body>");
    else page = page + nav;
  }
  /* the Month's Telling, as a sample on the bench: the
     serve road composes it from the shop's own record
     and the gate's log and hands the lines in (this
     recomposition stays pure); it stands on the
     showcase only, labelled a sample, and no live page
     carries it — the keeper reads their telling in the
     app, by the telling road. */
  if (o.showcase && Array.isArray(o.tellingLines) && o.tellingLines.length) {
    const block = '<section class="gate-telling"><h2>The Month&rsquo;s Telling</h2>'
      + '<p class="gate-tell-note">A sample of the keeper&rsquo;s report, composed from this shop&rsquo;s own record and the gate&rsquo;s log, standing here for the keeper&rsquo;s eye. The keeper reads theirs in the app.</p>'
      + o.tellingLines.map((l) => "<p>" + htmlEsc(l) + "</p>").join("") + "</section>";
    if (/<\/main>/i.test(page)) page = page.replace(/<\/main>/i, block + "</main>");
    else if (/<\/body>/i.test(page)) page = page.replace(/<\/body>/i, block + "</body>");
    else page = page + block;
  }
  /* the house foot — the frame's own, byte for byte —
     and the seat's engine beside the report's wiring.
     On the bench only, the foot wears the Quiet Roof
     proposal: the trust lines and the report form stand
     exactly as they stand in the plain foot, and only
     the roof line gives way to the house's name set
     small. The plain address never wears it. */
  const K = buyerKnowledge(ek);
  const greet = k.greeting || ("Hello, and welcome to " + (k.display || "this shop") + ". Ask me anything about this table.");
  const footInner = o.showcase
    ? trustLinesHtml(k, rec && rec.publishedAt) + reportFormHtml()
      + '<p style="margin:1rem 0 0;color:#9a917c;font-size:.8rem">A hosted shop, standing under the Codex roof.</p>'
    : trustLinesHtml(k, rec && rec.publishedAt) + reportThreadHtml();
  const foot = '<div id="gateFrame" style="max-width:44rem;margin:2.2rem auto 0;padding:1.1rem 1.25rem 1.4rem;border-top:1px solid #3a3222;font-family:Georgia,serif;color:#e8e2d0;background:#0d0f14">'
    + footInner
    + "</div>"
    + "<script>(function(){"
    + reportScriptSource(slug)
    + (seatStands ? dressEngineSource({ K, G: { greet, season: k.seasonLine || "", opening, slug, leisure: dressing.includes("spark-at-leisure"), breath: dressing.includes("the-days-breath"), tone: toneStands ? { hz: FAMILY_TONES[k.wardrobe] || 396, slug } : null, arrivalPage: dressing.includes("grand-arrival-page"), flourishPage: dressing.includes("sparks-page-flourish"), breathesPage: dressing.includes("page-breathes"), turningPage: turningPageStands } }) : "")
    + "})();</script>";
  if (/<\/body>/i.test(page)) page = page.replace(/<\/body>/i, foot + "</body>");
  else page = page + foot;
  /* the pages upgrade: the goods pictures land softly —
     lazy, with their true dimensions — on every dressed
     serve, bought dressing or none. */
  return lazyGoodsPictures(page);
}

/* ---------- the Longer Table: the shop's own pages
   (Dec 9, 2026, the own-name build) ---------- */

/*
 * More of a site than one page (the design paper, Part
 * One §2): the seller's story, their gallery, and their
 * market days, each at its own path under the shop's
 * address — and at the same paths on the shop's own
 * name, when it has one. The pages are recomposed at
 * serve time from the published keeping, in the same
 * dress the shop front wears, and they carry the same
 * house foot: the two trust lines byte-identical and
 * the report road whole, because a hosted page is a
 * hosted page wherever it stands. They carry the
 * seller's words and pictures only — no checkout, no
 * goods, no selling machinery stands on them; the
 * selling stands on the shop front, exactly as before.
 * A kind the record does not hold is a plain not-found,
 * fenced at the serve road like the dressing is fenced
 * at the reader.
 */
export const PAGE_KINDS = [
  { id: "story", label: "The seller's story" },
  { id: "gallery", label: "The gallery" },
  { id: "days", label: "Market days" },
];
export function kindById(id) { return PAGE_KINDS.find((p) => p.id === id) || null; }
export function kindLabel(id) { const p = kindById(id); return p ? p.label : ""; }
export function kindsHeld(keeping) {
  const k = keeping || {};
  const out = [];
  if (k.story && k.story.words) out.push("story");
  if (Array.isArray(k.gallery) && k.gallery.length) out.push("gallery");
  if (Array.isArray(k.marketDays) && k.marketDays.length) out.push("days");
  return out;
}

/* The bench's sample contents: on the showcase, a kind
   the record does not hold stands with these, plainly
   samples in the house's own words — the demo marks'
   discipline from wave two, carried to the page kinds.
   Serve-time only; the record is never touched, and
   the plain address borrows nothing. */
const SAMPLE_STORY = {
  title: "A sample story",
  words: "This is a sample story, standing on the keeper's bench so the keeper can see the page's shape.\n\nOn a standing page, the seller's own words stand here — who they are, how the work began — written with their Spark's help, and never for them.",
};
const SAMPLE_GALLERY = [
  { title: "A sample piece", line: "On a standing page, the seller's own work stands here, one piece at a time, with their line about it and nothing else crowding it.", pic: "" },
];
const SAMPLE_DAYS = [
  { market: "The Saturday market", town: "Your town", days: "Saturdays", hours: "9 in the morning to 2" },
];

export function kindPageHtml(kind, keeping, rec, slug, opts) {
  const o = opts || {};
  const k = keeping || {};
  const { palette: pal, family: fam } = paletteFor(k);
  const base = o.base != null ? String(o.base) : "/spatt/" + slug;
  const suffix = o.showcase ? "?view=showcase" : "";
  const shopName = k.display || slug;
  const held = kindsHeld(k);
  const sample = !!o.showcase && !held.includes(kind);
  let body = "";
  if (kind === "story") {
    const story = sample ? SAMPLE_STORY : (k.story || { title: "", words: "" });
    const paras = String(story.words || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    body = '<h2 class="gate-kindhead">' + htmlEsc(story.title || "Our story") + "</h2>"
      + paras.map((p) => '<p class="gate-story-p">' + htmlEsc(p) + "</p>").join("");
  } else if (kind === "gallery") {
    const pieces = sample ? SAMPLE_GALLERY : (k.gallery || []);
    body = '<h2 class="gate-kindhead">The gallery</h2>'
      + pieces.map((p) => '<figure class="gate-piece">'
        + (p.pic ? '<img src="' + p.pic + '"' + pictureAttrs(p.pic) + ' alt="' + htmlEsc(p.title || "a piece of the seller's work") + '">' : "")
        + "<figcaption>" + (p.title ? "<h3>" + htmlEsc(p.title) + "</h3>" : "") + (p.line ? "<p>" + htmlEsc(p.line) + "</p>" : "") + "</figcaption></figure>").join("");
  } else if (kind === "days") {
    const rows = sample ? SAMPLE_DAYS : (k.marketDays || []);
    body = '<h2 class="gate-kindhead">Market days</h2>'
      + rows.map((d, i) => '<div class="gate-dayrow">'
        + (i === 0 ? '<span class="gate-next">Next</span>' : "")
        + '<div><span class="mname">' + htmlEsc(d.market || "The market") + "</span>"
        + (d.town ? ' <span style="color:' + pal.muted + '">&middot; ' + htmlEsc(d.town) + "</span>" : "") + "</div>"
        + '<p><span class="mdays">' + htmlEsc(d.days || "") + "</span>" + (d.hours ? " &middot; " + htmlEsc(d.hours) : "") + "</p></div>").join("");
  }
  const others = PAGE_KINDS.map((p) => p.id).filter((id) => id !== kind && (o.showcase || held.includes(id)));
  const nav = '<nav class="gate-pages"><a class="gate-page-link" href="' + htmlEsc(base + "/" + suffix) + '">The shop front</a>'
    + others.map((id) => '<a class="gate-page-link" href="' + htmlEsc(base + "/" + id + suffix) + '">' + htmlEsc(kindLabel(id)) + "</a>").join("") + "</nav>";
  const testLine = o.showcase
    ? '<div class="gate-testline">A test page: this page kind stands on the keeper&rsquo;s bench' + (sample ? ", with sample words where the record holds none of its own yet" : "") + ". Nothing here is kept: take the word off the address and it is gone.</div>"
    : "";
  const foot = '<div id="gateFrame" style="max-width:44rem;margin:2.2rem auto 0;padding:1.1rem 1.25rem 1.4rem;border-top:1px solid #3a3222;font-family:Georgia,serif;color:#e8e2d0;background:#0d0f14">'
    + trustLinesHtml(k, rec && rec.publishedAt)
    + reportThreadHtml()
    + "</div>"
    + "<script>(function(){" + reportScriptSource(slug) + "})();</script>";
  return "<!DOCTYPE html>\n"
    + '<html lang="en"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + (o.showcase ? '<meta name="robots" content="noindex, nofollow">' : "")
    + "<title>" + htmlEsc(shopName) + " — " + htmlEsc(kindLabel(kind)) + "</title>"
    + '<style id="gateDress">' + dressCss(pal, fam) + "</style></head>"
    + '<body class="gate-dressed"><main>'
    + testLine
    + '<h1 class="shopname">' + htmlEsc(shopName) + "</h1>"
    + '<p class="gate-back"><a href="' + htmlEsc(base + "/" + suffix) + '">&larr; ' + htmlEsc(shopName) + "&rsquo;s table</a></p>"
    + body
    + nav
    + "</main>"
    + foot
    + "</body></html>";
}

export async function servePageKind(store, slugRaw, kindRaw, opts) {
  const slug = cleanSlug(slugRaw || "");
  if (!slug || !kindById(kindRaw)) return { status: 404, html: null };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec || !rec.standing || !rec.keeping) return { status: 404, html: null };
  const o = opts || {};
  if (!o.showcase && !kindsHeld(rec.keeping).includes(kindRaw)) return { status: 404, html: null };
  return { status: 200, html: kindPageHtml(kindRaw, rec.keeping, rec, slug, o) };
}

/* ---------- the Month's Telling: the keeper's report
   (Dec 9, 2026, the own-name build) ---------- */

/*
 * Once a month the seller's Spark tells them plainly
 * how their page stood (the design paper, Part One §5).
 * This is the gate's half: the telling composed from
 * what the gate truly holds — the shop's record, the
 * visit counter, and the governor's log — in plain
 * lines the app speaks in the Spark's voice. Its
 * honesty fences stand in the lines themselves:
 * visits are the plain counter's, counts only; a sale
 * is never claimed (the house never touches the money,
 * so the telling speaks only of the seller's own book);
 * and what visitors asked is never told, because the
 * page keeps no record of questions — that keeping is
 * off by design, and whether it ever exists is Aaron's
 * call, not this build's.
 */
export async function keeperTelling(store, slugRaw) {
  const slug = cleanSlug(slugRaw || "");
  if (!slug) return { ok: false, slug: "", lines: [], words: "" };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec) return { ok: false, slug, lines: [], words: "" };
  const k = rec.keeping || null;
  const visits = (await store.getJSON("visits:" + slug)) || { total: 0, months: {} };
  const log = (await store.getJSON("log")) || [];
  const ym = new Date().toISOString().slice(0, 7);
  const monthVisits = (visits.months && visits.months[ym]) || 0;
  const reports = log.filter((e) => e && e.slug === slug && e.kind === "reported" && String(e.at || "").startsWith(ym)).length;
  const lines = [];
  if (rec.standing && rec.publishedAt) lines.push("Your page has stood since " + keptDateWords(rec.publishedAt) + ".");
  else lines.push("Your name stands; no page stands at it yet.");
  if (!visits.total) lines.push("No visits stand counted yet. The gate counts your page's visits plainly — a number, and nothing about the visitor — and the counting stands from now forward.");
  else lines.push("Your page's front was visited " + visits.total + (visits.total === 1 ? " time" : " times") + " since the counting began, " + monthVisits + " of them this month.");
  if (k) lines.push((k.goods || []).length + ((k.goods || []).length === 1 ? " good stands" : " goods stand") + " on your table.");
  if (rec.ownName && rec.ownName.name) lines.push(nameStateWords(rec.ownName));
  if (reports) lines.push(reports + (reports === 1 ? " report" : " reports") + " about your page reached the house this month. Aaron reads them in the gate's log; nothing a report says stands on your page.");
  lines.push("Your page keeps no record of what visitors ask — that keeping is off — so this telling speaks only from what stands here and in your own book.");
  lines.push("What sold stands in your own book, in the app. The house never touches your money, so this telling claims no sale it cannot see.");
  return { ok: true, slug, lines, words: lines.join(" ") };
}

/* The plain counter, kept at the serve road: a front
   serve counts once; the showcase and the preview
   never count (the keeper's own eye is not a visit),
   and a stumbled counter never breaks a serve. The
   months are pruned to the last thirteen, the year's
   turn of tellings. */
async function countVisit(store, slug) {
  try {
    const v = (await store.getJSON("visits:" + slug)) || { total: 0, months: {} };
    const ym = new Date().toISOString().slice(0, 7);
    v.total = (v.total || 0) + 1;
    v.months = v.months || {};
    v.months[ym] = (v.months[ym] || 0) + 1;
    const keys = Object.keys(v.months).sort();
    while (keys.length > 13) delete v.months[keys.shift()];
    await store.setJSON("visits:" + slug, v);
  } catch { /* a count is a courtesy, never a gate */ }
}

/* ---------- the printed table card (Dec 9, 2026) ---------- */

/*
 * The Printed Table Card, designed in the wave-two
 * build: a shop's card for a physical market table,
 * composed from the shop's own keeping — its drawn face
 * (the share card's drawing, in its own dress), its
 * name, its one line, its Spark's name, and its address
 * in plain type a customer can type. The scannable code
 * a table needs is the shop's own QR dress, composed by
 * the keeper's app where the codes live; the print road
 * fulfils the physical card from this composition. What
 * stands here is the card's face and its try-on: the
 * preview road serves this page, keyed and unlisted
 * like every clone, so a keeper sees the exact card
 * before they buy it. It carries no trust lines and no
 * report road — those belong to shop pages, and a card
 * on a table is not one.
 */
export function tableCardHtml(keeping, slug) {
  const k = keeping || {};
  const { palette: pal } = paletteFor(k);
  const name = k.display || slug || "A hosted shop";
  const address = "codexofreality.org/spatt/" + (slug || "");
  return "<!DOCTYPE html>\n"
    + '<html lang="en"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<meta name="robots" content="noindex, nofollow">'
    + "<title>" + htmlEsc(name) + " — the printed table card</title>"
    + "<style>body{margin:0;background:#101010;color:" + pal.text + ";font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:1.2rem;box-sizing:border-box}"
    + "main{max-width:34rem;text-align:center}"
    + ".card{background:" + pal.bg + ";border:1px solid " + pal.line + ";border-radius:18px;padding:1.1rem 1.1rem 1.3rem}"
    + ".card svg{width:100%;height:auto;display:block;border-radius:10px}"
    + "h1{font-weight:400;font-size:1.5rem;margin:.9rem 0 .3rem}"
    + ".line{color:" + pal.muted + ";line-height:1.55;margin:.2rem 0}"
    + ".addr{color:" + pal.accent + ";font-size:1.08rem;letter-spacing:.02em;margin:.7rem 0 .2rem}"
    + ".note{color:#9a917c;font-size:.92rem;line-height:1.55;margin-top:1rem}"
    + "@media print{body{background:#fff;padding:0}.note{display:none}}</style></head>"
    + "<body><main>"
    + '<div class="card">' + shareCardSVG(k, slug)
    + "<h1>" + htmlEsc(name) + "</h1>"
    + (k.line ? '<p class="line">' + htmlEsc(k.line) + "</p>" : "")
    + (k.sparkName ? '<p class="line">Kept at the table by ' + htmlEsc(k.sparkName) + ", its Shop Spark.</p>" : "")
    + '<p class="addr">' + htmlEsc(address) + "</p>"
    + "</div>"
    + '<p class="note">A private preview of the printed table card: this is the card&rsquo;s face, print-ready. The printed card itself is fulfilled by the print road, with the shop&rsquo;s own code dress composed by its keeper&rsquo;s app.</p>'
    + "</main></body></html>";
}

/* ---------- the preview clone: try it on (Dec 8, 2026) ---------- */

/*
 * The buying road Aaron designed: the keeper taps the
 * shop icon in the app, the Spark shows the dressing
 * with its prices, and at a piece the Spark asks "Would
 * you like to try it on?" — and pulls up a clone of the
 * keeper's own shop page with the piece standing on it.
 * This road serves that clone. Its fences: the clone is
 * NOT public — unlisted (it stands in no directory and
 * no record), unindexed (the page carries noindex and
 * the response repeats it), and reachable only by the
 * keeper's own keyed link: the token is a hash of the
 * shop's key hash, its name, and the piece, so the link
 * can be minted only from the keeper's own record (the
 * app holds the key; the gate holds only its hash) and
 * can never be enumerated — a wrong token answers the
 * plain not-found, indistinguishable from no shop. The
 * clone is rendered serve-time from the standing page;
 * nothing is stored, and buying is the only road that
 * ever writes a piece into a record.
 */
export function previewTokenFor(keyHash, slug, piece) {
  return createHash("sha256").update(String(keyHash || "") + ":preview:" + slug + ":" + piece, "utf8").digest("hex");
}
function tokenStands(given, want) {
  if (!given || typeof given !== "string" || given.length !== want.length) return false;
  try {
    return timingSafeEqual(Buffer.from(given, "utf8"), Buffer.from(want, "utf8"));
  } catch { return false; }
}
export async function servePreview(store, slugRaw, pieceRaw, token) {
  const slug = cleanSlug(slugRaw || "");
  const piece = String(pieceRaw || "");
  if (!slug || (!openingById(piece) && !dressingById(piece) && !pageGoodById(piece))) return { status: 404, html: null };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec || !rec.standing || !rec.keyHash) return { status: 404, html: null };
  if (!tokenStands(token, previewTokenFor(rec.keyHash, slug, piece))) return { status: 404, html: null };
  /* a page good's try-on is its own composed face, not
     the shop page dressed: the printed table card,
     print-ready, drawn from the shop's keeping alone. */
  if (pageGoodById(piece)) {
    const keeping = rec.keeping || {
      display: rec.display || "", sparkName: rec.sparkName || "", line: rec.line || "",
      greeting: "", seller: rec.seller || "", wardrobe: "", accent: "", colorway: "", dress: "",
      findMe: [], contactRoad: { kind: "", value: "" }, sparkResting: false, shelves: [], goods: [],
      seasonLine: "", dressingOwned: [], dressing: [], opening: "", seatPlace: "table",
      sky: "", saleLine: "", stage: "",
    };
    return { status: 200, html: tableCardHtml(keeping, slug) };
  }
  const html = await store.getText("page:" + slug);
  if (!html) return { status: 404, html: null };
  const keeping = rec.keeping || {
    display: rec.display || "", sparkName: rec.sparkName || "", line: rec.line || "",
    greeting: "", seller: rec.seller || "", wardrobe: "", accent: "", colorway: "", dress: "",
    findMe: [], contactRoad: { kind: "", value: "" }, sparkResting: false, shelves: [], goods: [],
    seasonLine: "", dressingOwned: [], dressing: [], opening: "", seatPlace: "table",
  };
  return { status: 200, html: dressShopPage(html, { keeping, publishedAt: rec.publishedAt }, slug, { previewPiece: piece }) };
}

/* ---------- the buying road's write: a piece attaches
   (Dec 9, 2026, the purchasables build) ----------
 * The ONLY road that ever writes a purchased piece into
 * a record, and it is called from exactly one place: the
 * charge webhook, after a verified paid completion has
 * resolved to this shop and this piece (the charge
 * core's grantFromPieceCheckout). The piece stands in
 * the owned list with origin purchased — earned and
 * gifted keep their own origins in the same list, by
 * the Whole Record's ordering — and a windowed piece
 * carries the Moon standing at payment in its lineage.
 * Idempotent by the list's own shape: a piece already
 * owned is a no-op success, so a redelivered event
 * changes nothing twice. The write rides the one reader
 * (normalizeFields), so what stands is exactly what the
 * gate would read. */
export async function attachPurchasedPiece(store, slugRaw, pieceId, opts) {
  const slug = cleanSlug(slugRaw || "");
  const piece = pieceById(String(pieceId || "").trim().toLowerCase());
  if (!slug || !piece) return { ok: false, reason: "unknown-piece" };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec) return { ok: false, reason: "no-shop" };
  const keeping = rec.keeping || normalizeFields({});
  if ((keeping.dressingOwned || []).some((o) => o.id === piece.id)) {
    return { ok: true, already: true };
  }
  const entry = { id: piece.id, origin: "purchased" };
  const moon = opts && typeof opts.moon === "string" ? opts.moon : "";
  if (moon) entry.moon = moon;
  rec.keeping = normalizeFields({
    ...keeping,
    dressingOwned: [...(keeping.dressingOwned || []), entry],
  });
  await store.setJSON("shop:" + slug, rec);
  const log = (await store.getJSON("log")) || [];
  log.push(logLine((opts && opts.at) || new Date().toISOString(), "piece-purchased", slug,
    piece.id + " attached with origin purchased" + (moon ? ", in " + moon : "")));
  await store.setJSON("log", log.slice(-LOG_CAP));
  return { ok: true, already: false };
}

/* ---------- the log ---------- */

export function logLine(at, kind, slug, detail) {
  return { at, kind, slug: slug || "", detail: String(detail || "").slice(0, 400) };
}

/*
 * The pointing check: does the name point where the
 * instructions said? The resolver is injected by the
 * function (ctx.resolveName, wired to the platform's
 * DNS), in the house's manner — the core holds no
 * network of its own, and the tests run the same check
 * against a double. A name points when its CNAME chain
 * names the house's door, or when its addresses are the
 * door's own addresses (the bare name's ALIAS road,
 * which resolves as the target's addresses). Anything
 * the resolver cannot answer reads as not pointing —
 * the check never guesses a name true.
 */
export async function checkNamePointing(resolveName, domain) {
  if (typeof resolveName !== "function" || !domain) return { pointing: false, via: "" };
  const norm = (s) => String(s || "").toLowerCase().replace(/\.$/, "");
  try {
    const cnames = (await resolveName(domain, "CNAME")) || [];
    if (cnames.some((c) => norm(c) === NAME_TARGET)) return { pointing: true, via: "cname" };
    const mine = (await resolveName(domain, "A")) || [];
    if (mine.length) {
      const doors = (await resolveName(NAME_TARGET, "A")) || [];
      if (mine.some((a) => doors.includes(a))) return { pointing: true, via: "address" };
    }
  } catch { return { pointing: false, via: "" }; }
  return { pointing: false, via: "" };
}

/* ---------- the handler ---------- */

/*
 * One handler for every road. ctx: { houseKeyOk, at,
 * deliverSuggestion } — the last only for the suggestion
 * road, injected by the function (the core holds no mail
 * transport of its own).
 * Returns { status, json }. The function wraps it with the
 * Blobs store; tests and the proof server wrap it with the
 * double. Nothing here ever sees a raw key except long enough
 * to hash it; the raw key is never stored and never logged.
 */
export async function handleSpatt(store, action, body, ctx) {
  const at = (ctx && ctx.at) || new Date().toISOString();
  const b = body || {};
  const slug = cleanSlug(b.slug || slugify(b.name || ""));
  const keyHash = b.key ? hashKey(b.key) : null;

  async function readLog() { return (await store.getJSON("log")) || []; }
  async function writeLog(entry) {
    const log = await readLog();
    log.push(entry);
    await store.setJSON("log", log.slice(-LOG_CAP));
  }
  async function readFounding() { return (await store.getJSON("founding")) || []; }
  async function readHostnames() { return (await store.getJSON("hostnames")) || {}; }

  if (action === "directory") {
    const names = (await store.getJSON("names")) || [];
    const out = [];
    for (const s of names) {
      const rec = await store.getJSON("shop:" + s);
      if (rec && rec.standing) out.push({ name: rec.slug, shop: rec.display || rec.slug, spark: rec.sparkName || "", line: rec.line || "", seller: rec.seller || "" });
    }
    return { status: 200, json: { ok: true, governor: GOVERNOR, rulesVersion: RULES_VERSION, shops: out } };
  }

  /*
   * The buyer report road (v10): one plain thread on every
   * hosted page, no account, no email, nothing shown back
   * publicly. The report lands in the governor's log beside
   * the holds, where Aaron's readout reads it and his
   * unpublish hand can act on it. Fenced in the house manner:
   * a standing shop only, a plain length, and a rate fence
   * per shop (five reports in a rolling hour; past that the
   * road itself says to wait).
   */
  if (action === "report") {
    if (!slug) return { status: 400, json: { ok: false, code: "shape", words: "Name the shop the report is about." } };
    const rec = await store.getJSON("shop:" + slug);
    if (!rec || !rec.standing) return { status: 404, json: { ok: false, code: "nostand", words: "No shop stands at that address, so there is nothing to report." } };
    const text = String(b.text || "").trim();
    if (text.length < 3 || text.length > 1000) return { status: 400, json: { ok: false, code: "words", words: "A report is a few plain words about what is wrong: at least a short sentence, at most a page." } };
    const nowMs = Date.parse(at) || Date.now();
    const fence = ((await store.getJSON("reports:" + slug)) || []).filter((t) => nowMs - t < 3_600_000);
    if (fence.length >= 5) return { status: 429, json: { ok: false, code: "often", words: "The house has this shop's reports in hand just now. Aaron reads the gate's log; give it a little time, and say it again if it still stands." } };
    fence.push(nowMs);
    await store.setJSON("reports:" + slug, fence.slice(-50));
    await writeLog(logLine(at, "reported", slug, "buyer report: " + text.replace(/\s+/g, " ").slice(0, 300)));
    return { status: 200, json: { ok: true, code: "reported", words: REPORT_THANKS } };
  }

  if (action === "claim" || action === "publish" || action === "status" || action === "unpublish" || action === "suggest" || action === "name-set" || action === "name-check" || action === "name-clear" || action === "telling" || action === "catalogue" || action === "dress-charge") {
    if (!keyHash) return { status: 401, json: { ok: false, code: "no-key", words: "This road needs the shop's publish key. It was born with your shop and stands in your shop record in the app." } };
    if (!slug) return { status: 400, json: { ok: false, code: "shape", words: screenName({ slug: String(b.slug || b.name || "") }).words } };
  }

  if (action === "claim") {
    const founding = await readFounding();
    const names = (await store.getJSON("names")) || [];
    const existing = await store.getJSON("shop:" + slug);
    if (existing && existing.keyHash !== keyHash) {
      const verdict = screenName({ slug, taken: [slug] });
      await writeLog(logLine(at, "claim-refused", slug, "taken"));
      return { status: 200, json: { ok: false, code: "taken", words: verdict.words } };
    }
    if (existing && existing.keyHash === keyHash) {
      return { status: 200, json: { ok: true, code: "already", slug, words: "The name " + slug + " already stands as yours. Your address is codexofreality.org/spatt/" + slug + "." } };
    }
    const verdict = screenName({ slug, display: b.display, taken: [], foundingNames: foundingNames(founding) });
    if (!verdict.ok) {
      await writeLog(logLine(at, "claim-refused", slug, verdict.code + (verdict.rule ? " (" + verdict.rule + ")" : "")));
      return { status: 200, json: { ok: false, code: verdict.code, rule: verdict.rule || null, words: verdict.words } };
    }
    const rec = {
      slug, display: String(b.display || "").slice(0, 80), sparkName: String(b.sparkName || "").slice(0, 60),
      line: String(b.line || "").slice(0, 140), seller: String(b.seller || "").slice(0, 80), keyHash, claimedAt: at,
      standing: false, held: null, publishedAt: null, keeping: null, card: null,
      /* the shop's own name (Dec 9, 2026): {name, road,
         state, setAt, checkedAt, pointedAt, liveAt} —
         on the record, never in the keeping, so no
         republish can clear it */
      ownName: null,
    };
    await store.setJSON("shop:" + slug, rec);
    if (!names.includes(slug)) { names.push(slug); await store.setJSON("names", names); }
    await writeLog(logLine(at, "claimed", slug, "claimed by the shop's key " + keyHash.slice(0, 10)));
    return { status: 200, json: { ok: true, code: "claimed", slug, words: verdict.words } };
  }

  if (action === "publish") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop, and the gate will walk with you from there." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing was published." } };
    /* Whoever has the app paid for it (Aaron's ruling,
       Dec 8, 2026): holding the app IS the standing, so no
       founding staging stands in this road. The publish
       decision rests on exactly two things — the shop's own
       publish key, checked above, and the House Rules
       verdict on the page, screened below. The founding
       list keeps its other roads (the name screen's
       exceptions at claiming, Aaron's hand over the list);
       it is simply not read here. */
    const html = String(b.html || "");
    if (!html || html.length > PAGE_CAP) return { status: 400, json: { ok: false, code: "page", words: "The page did not arrive whole. Nothing was published; send it again." } };
    const verdict = screenPage(b.fields);
    if (!verdict.ok) {
      await store.setText("held:" + slug, html);
      rec.held = { at, holds: verdict.holds };
      rec.heldFields = b.fields || null;
      rec.display = String((b.fields && b.fields.display) || rec.display || "").slice(0, 80);
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "held", slug, verdict.holds.map((h) => h.rule + ": " + h.term + " in " + h.where).join("; ")));
      return { status: 200, json: { ok: false, code: "held", holds: verdict.holds, words: verdict.holds[0].words + (rec.standing ? " The page that stands now is the one from your last good publish; it has not changed." : " Nothing stands at your address yet.") } };
    }
    await store.setText("page:" + slug, html);
    await store.setText("held:" + slug, "");
    rec.standing = true;
    rec.held = null;
    rec.heldFields = null;
    rec.publishedAt = at;
    rec.display = String((b.fields && b.fields.display) || rec.display || "").slice(0, 80);
    rec.sparkName = String((b.fields && b.fields.sparkName) || rec.sparkName || "").slice(0, 60);
    rec.line = String((b.fields && b.fields.line) || rec.line || "").slice(0, 140);
    /* v10: the published keeping stands with the record —
       the frame, the share card, and the buyer Spark all
       read from it, and from nothing else */
    rec.keeping = normalizeFields(b.fields);
    if (rec.keeping.seller) rec.seller = rec.keeping.seller;
    rec.card = shareCardSVG(rec.keeping, slug);
    await store.setJSON("shop:" + slug, rec);
    await writeLog(logLine(at, "stood", slug, "published whole; the page screen passed"));
    return { status: 200, json: { ok: true, code: "stood", slug, words: "Your shop stands: codexofreality.org/spatt/" + slug + ". The Gate Spark read the page against the House Rules (" + RULES_VERSION + ") and it stands whole." } };
  }

  if (action === "status") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: true, claimed: false, standing: false, held: null, words: "No shop stands under that name yet." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name." } };
    return { status: 200, json: { ok: true, claimed: true, standing: !!rec.standing, held: rec.held || null, publishedAt: rec.publishedAt || null, ownName: rec.ownName ? { name: rec.ownName.name, state: rec.ownName.state, words: nameStateWords(rec.ownName) } : null, kept: keptFieldsOf(rec.keeping), words: rec.held ? rec.held.holds[0].words : (rec.standing ? "Your shop stands at codexofreality.org/spatt/" + slug + "." : "Your name stands; no page stands at it yet.") } };
  }

  /*
   * The catalogue answer (Dec 9, 2026, the purchasables
   * build): every piece the catalogue holds — page and
   * app in one answer, as they stand in one ledger —
   * with its one plain sentence, its window state, what
   * this shop owns and what stands, and whether the
   * piece is priced. Priced reads only whether a price
   * id for the piece stands in the gate's environment
   * (SPATT_PIECE_PRICES, plugged in by Aaron's hand when
   * he rules the prices): no price id and no amount ever
   * travels in this answer — amounts are Aaron's, set in
   * his own Stripe.
   */
  if (action === "catalogue") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop, and the catalogue will open." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name." } };
    const env = (ctx && ctx.env) || {};
    const keeping = rec.keeping || normalizeFields({});
    const ownedIds = new Set((keeping.dressingOwned || []).map((o) => o.id));
    const atDate = new Date(at);
    const shape = (p, kind, standing) => ({
      id: p.id,
      name: p.name,
      side: pieceSide(p.id),
      kind,
      line: pieceLineFor(p.id),
      /* the window's shape: a named Moon rides as
         `moon`, as it always has; the second wave's
         wider windows add their own facts only when
         they stand — a range of Moons as `moons`, the
         Day Out of Time as `outOfTime` — so a wave-one
         piece's window reads exactly as it read before
         this wave stood. */
      window: p.windowed ? {
        moon: p.moon || null,
        ...(Array.isArray(p.moons) && p.moons.length ? { moons: p.moons.slice() } : {}),
        ...(p.outOfTime ? { outOfTime: true } : {}),
        open: windowOpen(p, atDate),
      } : null,
      owned: p.id === "first-light" ? true : ownedIds.has(p.id),
      standing: !!standing,
      priced: !!priceIdFor(env, p.id),
    });
    const pieces = [
      ...OPENINGS.map((o) => shape(o, "opening", (keeping.opening || "first-light") === o.id)),
      ...DRESSING.map((d) => shape(d, d.kind || "dressing", (keeping.dressing || []).includes(d.id))),
      ...PAGE_GOODS.map((g) => shape(g, "page-good", false)),
      ...APP_DRESSING.map((d) => shape(d, "app", (keeping.appDressing || []).includes(d.id))),
    ];
    return { status: 200, json: { ok: true, code: "catalogue", pieces, words: "Every piece your page and your app can wear, with what you own and what stands. Trying a piece on costs nothing, and buying attaches it to your shop." } };
  }

  /*
   * The charge road (Dec 9, 2026, the purchasables
   * build): the keeper, in the app, says "I'll take it"
   * — this action opens the Stripe checkout the piece
   * attaches by. Its refusals stand in the design's
   * order: a piece the catalogue does not hold; a piece
   * the shop already owns; a named Moon's piece outside
   * its Moon (the window law governs selling — what was
   * bought stays carried); a piece not priced yet (no
   * price id in SPATT_PIECE_PRICES — until Aaron rules
   * the prices and plugs the ids in, this is the answer
   * every live ask receives, by construction); Stripe
   * dark. The session carries the shop and the piece in
   * its metadata, and the piece attaches ONLY from the
   * verified webhook — never from a return address.
   */
  if (action === "dress-charge") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing was charged." } };
    const piece = pieceById(String(b.piece || "").trim().toLowerCase());
    if (!piece) return { status: 200, json: { ok: false, code: "unknown-piece", words: "That is not a piece the catalogue holds, so it cannot be bought." } };
    const keeping = rec.keeping || normalizeFields({});
    if (piece.id === "first-light") {
      return { status: 200, json: { ok: false, code: "already-owned", words: "First Light stands on every page already — the opening a page is born with — and it is never sold." } };
    }
    if ((keeping.dressingOwned || []).some((o) => o.id === piece.id)) {
      return { status: 200, json: { ok: false, code: "already-owned", words: piece.name + " already stands in your shop's keeping. A piece is bought once; from there it is yours to stand and rest as you choose." } };
    }
    if (piece.windowed && !windowOpen(piece, new Date(at))) {
      return { status: 200, json: { ok: false, code: "outside-its-moon", words: outsideWindowWords(piece) } };
    }
    const env = (ctx && ctx.env) || {};
    if (!priceIdFor(env, piece.id)) {
      return { status: 200, json: { ok: false, code: "not-priced", words: piece.name + " is not priced yet. Its price is Aaron's call, set in his own Stripe; until it stands there, the piece cannot be bought — and trying it on costs nothing." } };
    }
    const transport = ctx && typeof ctx.stripeTransport === "function" ? ctx.stripeTransport : null;
    if (!transport) {
      return { status: 200, json: { ok: false, code: "stripe-dark", words: "Charging is dark: Stripe is not connected. Aaron connects it himself, in his own name, when he chooses — until then no payment can be taken." } };
    }
    const base = (ctx && typeof ctx.baseUrl === "string" && ctx.baseUrl) || "https://codexofreality.org";
    const session = await createPieceCheckoutSession({
      env, transport, slug, piece,
      successUrl: base + "/spatt/" + slug,
      cancelUrl: base + "/spatt/" + slug,
    });
    if (!session.ok) {
      return { status: 200, json: { ok: false, code: "stripe-dark", words: session.words || "Stripe did not open a checkout. Nothing was charged." } };
    }
    await writeLog(logLine(at, "piece-charge", slug, "a checkout opened for " + piece.id));
    return { status: 200, json: { ok: true, code: "checkout", url: session.url, words: "Stripe holds the checkout for " + piece.name + ". When the payment stands, the piece attaches to your shop — your Spark will find it in your shop's dress and walk you to it." } };
  }

  if (action === "unpublish") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing changed." } };
    rec.standing = false;
    await store.setJSON("shop:" + slug, rec);
    await store.setText("page:" + slug, "");
    await writeLog(logLine(at, "unpublished", slug, "by the seller"));
    return { status: 200, json: { ok: true, code: "unpublished", words: "Your shop no longer stands at codexofreality.org/spatt/" + slug + ". The name stays yours; publish again whenever you are ready." } };
  }

  /*
   * The suggestion road (v10.3, Dec 8, 2026): the shop's
   * Spark composed an improvement suggestion from the
   * shop's own record, the keeper read it in the app and
   * pressed send — this action is that sending, and it is
   * the only mail the gate ever sends. The destination is
   * read ONLY from the gate's own keeping of the shop's
   * record (the contact road the shop published); no field
   * of the request can name one. The fences: the shop's
   * own publish key, words of a plain length, the same
   * words never twice, five sendings in a day at the most
   * — and every sending, and every failure of the mail
   * road, written to the governor's log. Delivery itself
   * is injected (ctx.deliverSuggestion), riding the
   * standing mailer road; the gate holds no transport.
   */
  if (action === "suggest") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing was sent." } };
    const text = String(b.text || "").trim();
    if (text.length < 10 || text.length > 1200) return { status: 400, json: { ok: false, code: "words", words: "A suggestion is a few plain words: at least a short sentence, at most a page (1,200 characters)." } };
    const road = (rec.keeping && rec.keeping.contactRoad) || { kind: "", value: "" };
    const email = road.kind === "email" ? String(road.value || "").trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 200, json: { ok: false, code: "no-email", words: "No email stands in your shop's keeping at the gate, so there is nowhere true for a suggestion to go. The suggestion travels to the email standing as your shop's contact road; set one in the app and publish, and this road opens." } };
    const sent = (await store.getJSON("suggestions:" + slug)) || [];
    const flat = (s) => String(s || "").replace(/\s+/g, " ").trim();
    if (sent.some((e) => e && flat(e.text) === flat(text))) return { status: 200, json: { ok: false, code: "already-sent", to: email, words: "That suggestion already travelled to " + email + ", and the gate keeps what it has sent: the same words never go twice." } };
    const nowMs = Date.parse(at) || Date.now();
    const recent = sent.filter((e) => e && nowMs - (Date.parse(e.at) || 0) < 86_400_000);
    if (recent.length >= 5) return { status: 429, json: { ok: false, code: "often", words: "Five suggestions have travelled to your shop's email in the last day, and a suggestion is an occasion, not a drip. The next one can go tomorrow." } };
    const deliver = ctx && typeof ctx.deliverSuggestion === "function" ? ctx.deliverSuggestion : null;
    const delivery = deliver ? await deliver({ email, shop: rec.display || (rec.keeping && rec.keeping.display) || slug, text }) : { ok: false, reason: "no-mailer" };
    if (!delivery || !delivery.ok) {
      await writeLog(logLine(at, "suggest-failed", slug, "the mail road refused: " + ((delivery && delivery.reason) || "no-mailer")));
      return { status: 503, json: { ok: false, code: "mailer", words: "The suggestion did not travel: the house's mail road is not standing just now. Nothing was sent, and your suggestion stands in the app to try again." } };
    }
    sent.push({ at, to: email, text });
    await store.setJSON("suggestions:" + slug, sent.slice(-50));
    await writeLog(logLine(at, "suggested", slug, "suggestion to " + email + ": " + flat(text).slice(0, 300)));
    return { status: 200, json: { ok: true, code: "suggested", to: email, words: "Your suggestion is on its way to " + email + ", your shop's email. It stands in the gate's log: what was suggested, when, and where it went." } };
  }

  /*
   * The own-name roads (Dec 9, 2026): the keeper writes
   * their shop's own domain name down, the gate checks
   * its pointing when asked, and the keeper can take it
   * off again. The seller's walk in the app rides these
   * three: the Spark asks for the name (name-set, which
   * answers with the exact records to set), the keeper
   * sets them where the name is kept, and the Spark
   * checks until it answers (name-check). Every step is
   * the shop's own publish key, every decision is
   * logged, and the name lives on the record — a
   * republish never touches it.
   */
  if (action === "name-set" || action === "name-check" || action === "name-clear") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet. Claim the name first, in My online shop." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name. Nothing changed." } };

    if (action === "name-clear") {
      if (!rec.ownName) return { status: 200, json: { ok: true, code: "no-name", words: "No own name stands written for this shop." } };
      const map = await readHostnames();
      if (map[rec.ownName.name] === slug) { delete map[rec.ownName.name]; await store.setJSON("hostnames", map); }
      const gone = rec.ownName.name;
      rec.ownName = null;
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "name-cleared", slug, "the own name " + gone + " was taken off by the keeper"));
      return { status: 200, json: { ok: true, code: "cleared", words: "The name " + gone + " is taken off your shop. Your page keeps its house address, codexofreality.org/spatt/" + slug + ", as it always has." } };
    }

    if (action === "name-set") {
      const domain = cleanDomain(b.domain);
      if (!domain) return { status: 400, json: { ok: false, code: "shape", words: "That does not read as a domain name yet. A name reads like mariasbakery.com, or www.mariasbakery.com — small letters, its dots in their places, and a lettered ending. Shape it so, and say it again." } };
      const verdict = screenDomain(domain);
      if (!verdict.ok) {
        await writeLog(logLine(at, "name-refused", slug, verdict.code + " (" + domain + ")"));
        return { status: 200, json: { ok: false, code: verdict.code, rule: verdict.rule || null, words: verdict.words } };
      }
      const map = await readHostnames();
      if (map[domain] && map[domain] !== slug) {
        await writeLog(logLine(at, "name-refused", slug, "taken (" + domain + ")"));
        return { status: 200, json: { ok: false, code: "taken", words: "That name already stands over another shop's door here. A name can stand over one door only; if it is truly yours, write to the house and Aaron will read it in the gate's log." } };
      }
      if (rec.ownName && rec.ownName.name !== domain && map[rec.ownName.name] === slug) {
        delete map[rec.ownName.name];
      }
      rec.ownName = { name: domain, road: "brought", state: "named", setAt: at, checkedAt: null, pointedAt: null, liveAt: null };
      map[domain] = slug;
      await store.setJSON("hostnames", map);
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "name-set", slug, "the own name " + domain + " was written down"));
      return { status: 200, json: { ok: true, code: "named", domain, records: dnsRecordsFor(domain), words: "Your name is written down: " + domain + ". It is not answering yet — a name answers when it points at the house's door. Where your name is kept, set the records your Spark shows you, one at a time; then ask for a check, and the gate will look until it points true." } };
    }

    /* name-check */
    if (!rec.ownName) return { status: 200, json: { ok: false, code: "no-name", words: "No own name stands written for this shop yet. Write the name down first, and the gate will check its pointing." } };
    const resolveName = ctx && typeof ctx.resolveName === "function" ? ctx.resolveName : null;
    if (!resolveName) return { status: 503, json: { ok: false, code: "no-resolver", words: "The name-checking road is not standing just now. Your name stands written; ask again in a little while." } };
    const own = rec.ownName;
    const { pointing, via } = await checkNamePointing(resolveName, own.name);
    own.checkedAt = at;
    if (pointing && own.state === "named") {
      own.state = "pointing";
      own.pointedAt = at;
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "name-pointing", slug, "the own name " + own.name + " points true (by " + (via === "cname" ? "its CNAME" : "its addresses") + ")"));
      return { status: 200, json: { ok: true, code: "pointing", domain: own.name, state: own.state, words: "It points true. " + nameStateWords(own) } };
    }
    if (pointing) {
      await store.setJSON("shop:" + slug, rec);
      return { status: 200, json: { ok: true, code: own.state === "live" ? "live" : "pointing", domain: own.name, state: own.state, words: nameStateWords(own) } };
    }
    if (own.state !== "named") {
      own.state = "named";
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "name-unpointed", slug, "the own name " + own.name + " no longer points where the instructions said"));
      return { status: 200, json: { ok: true, code: "unpointed", domain: own.name, state: own.state, records: dnsRecordsFor(own.name), words: "The name " + own.name + " no longer points where the instructions said, so it stands as written-down again. Check the records where your name is kept against the ones your Spark shows you, and ask for a check when they stand." } };
    }
    await store.setJSON("shop:" + slug, rec);
    return { status: 200, json: { ok: true, code: "waiting", domain: own.name, state: own.state, records: dnsRecordsFor(own.name), words: "Not yet: " + own.name + " does not point at the house's door as the records ask. A pointing can take a little while to travel after it is set. If the records stand as your Spark showed them, wait, and ask again; if they do not, set them so." } };
  }

  /* The Month's Telling, fetched by the keeper's own
     key: the gate's composition, spoken in the app. */
  if (action === "telling") {
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, code: "unclaimed", words: "No shop stands under that name yet." } };
    if (rec.keyHash !== keyHash) return { status: 403, json: { ok: false, code: "not-yours", words: "That publish key does not belong to the shop at this name." } };
    const t = await keeperTelling(store, slug);
    return { status: 200, json: { ok: true, code: "telling", lines: t.lines, words: t.words } };
  }

  /* Aaron's hand, behind the house key. */
  if (action === "log" || action === "keeper-unpublish" || action === "release" || action === "founding-add" || action === "founding-list") {
    if (!ctx || !ctx.houseKeyOk) return { status: 401, json: { ok: false, code: "house-key", words: "This readout answers only to the house key." } };
    if (action === "log") return { status: 200, json: { ok: true, governor: GOVERNOR, rulesVersion: RULES_VERSION, log: await readLog() } };
    if (action === "founding-list") return { status: 200, json: { ok: true, founding: await readFounding() } };
    if (action === "founding-add") {
      const founding = await readFounding();
      const entry = {};
      if (b.name) { const s = cleanSlug(b.name); if (!s) return { status: 400, json: { ok: false, words: "That name does not shape as a hosted name." } }; entry.name = s; }
      if (b.fingerprint) { const fp = String(b.fingerprint).toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 10); if (fp.length !== 10) return { status: 400, json: { ok: false, words: "A fingerprint is the first ten characters of the key's hash, as the log shows them." } }; entry.fingerprint = fp; }
      if (!entry.name && !entry.fingerprint) return { status: 400, json: { ok: false, words: "Name a shop name or a key fingerprint to add." } };
      founding.push(entry);
      await store.setJSON("founding", founding);
      await writeLog(logLine(at, "founding-added", entry.name || "", "added by Aaron" + (entry.fingerprint ? " (fingerprint " + entry.fingerprint + ")" : "")));
      return { status: 200, json: { ok: true, founding } };
    }
    if (!slug) return { status: 400, json: { ok: false, words: "Name the shop." } };
    const rec = await store.getJSON("shop:" + slug);
    if (!rec) return { status: 200, json: { ok: false, words: "No shop stands under that name." } };
    if (action === "keeper-unpublish") {
      rec.standing = false;
      await store.setJSON("shop:" + slug, rec);
      await store.setText("page:" + slug, "");
      await writeLog(logLine(at, "unpublished", slug, "by Aaron's hand"));
      return { status: 200, json: { ok: true, words: slug + " no longer stands. The seller keeps the name and their own file road, untouched." } };
    }
    if (action === "release") {
      if (!rec.held) return { status: 200, json: { ok: false, words: "That shop holds no held page to release." } };
      const heldHtml = await store.getText("held:" + slug);
      if (!heldHtml) return { status: 200, json: { ok: false, words: "The held page is not in the keeping. Ask the seller to publish again." } };
      await store.setText("page:" + slug, heldHtml);
      await store.setText("held:" + slug, "");
      const rules = rec.held.holds.map((h) => h.rule).join(", ");
      rec.standing = true;
      rec.held = null;
      rec.publishedAt = at;
      if (rec.heldFields) {
        rec.keeping = normalizeFields(rec.heldFields);
        if (rec.keeping.seller) rec.seller = rec.keeping.seller;
        rec.card = shareCardSVG(rec.keeping, slug);
        rec.heldFields = null;
      }
      await store.setJSON("shop:" + slug, rec);
      await writeLog(logLine(at, "released", slug, "Aaron's word overrode the hold (" + rules + ")"));
      return { status: 200, json: { ok: true, words: slug + " stands, by Aaron's word. The hold (" + rules + ") is released and the release stands in the log." } };
    }
  }

  return { status: 400, json: { ok: false, code: "action", words: "That is not a road the gate keeps." } };
}

/* The serve road's name, read from the request as it
   truly arrives (Dec 8, 2026 — the seam Aaron's first
   standing shop exposed): the public address
   /spatt/<name> rewrites to the serve function, but the
   name written into the rewrite's target query does NOT
   reach the function — the request the function receives
   carries the visitor's own address and the visitor's own
   query, nothing the rewrite added. Proven live both ways
   on the first standing shop: the bare public address
   answered the not-found page while the same address
   carrying ?name= by hand, and the function's own address
   with ?name=, both served the page whole. So the name is
   read from whichever place truly carries it: the query
   first (the function's own address, and any hand-carried
   name), then the /spatt/ path itself (the public address
   as the rewrite delivers it). The card's shape is read
   the same way: ?view=card, or the card.svg the address
   ends in. */
export function serveNameFromUrl(rawUrl) {
  let url;
  try { url = new URL(rawUrl || ""); } catch { return { slug: "", view: "" }; }
  /* the preview clone's address stands apart on its
     face: /spatt/<name>/preview/<piece>?t=<token> */
  const pm = /^\/spatt\/([^/]+)\/preview\/([^/]+)\/?$/.exec(url.pathname || "");
  if (pm) return { slug: pm[1], view: "preview", piece: pm[2], token: url.searchParams.get("t") || "" };
  /* the Longer Table's addresses (Dec 9, 2026):
     /spatt/<name>/story and its kin — the shop's own
     pages, read from the path as the shop's name is */
  const km = /^\/spatt\/([^/]+)\/(story|gallery|days)\/?$/.exec(url.pathname || "");
  if (km) return { slug: km[1], view: url.searchParams.get("view") || "", kind: km[2] };
  let slug = url.searchParams.get("name") || "";
  let view = url.searchParams.get("view") || "";
  if (!slug) {
    const m = /^\/spatt\/([^/]+?)(\/card\.svg)?\/?$/.exec(url.pathname || "");
    if (m) {
      slug = m[1];
      if (m[2] && !view) view = "card";
    }
  }
  return { slug, view };
}

/* The serve road: a shop whose keeping stands is served
   recomposed in the new template (the dressed road:
   dressShopPage), or, with ?view=showcase, wearing the
   whole catalogue as the test bench; a record from
   before the keeping was kept (a v9 publish) is served
   its stored page framed by the house (the trust lines,
   the report thread, the card's meta, and the buyer
   Spark's floor where it stands), from the record's own
   name, Spark, and line, which the gate has always
   held. An unknown or unpublished name: a plain
   not-found. */
export async function serveShop(store, slugRaw, opts) {
  const slug = cleanSlug(slugRaw || "");
  if (!slug) return { status: 404, html: null };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec || !rec.standing) return { status: 404, html: null };
  const html = await store.getText("page:" + slug);
  if (!html) return { status: 404, html: null };
  /* a plain front serve counts as a visit for the
     keeper's telling; the bench never counts (the
     keeper's own eye is not a visit), and the counter
     is a courtesy that never gates the serve */
  if (!(opts && opts.showcase)) await countVisit(store, slug);
  /* a shop whose keeping stands is served recomposed in
     the new template; a record from before the keeping
     was kept (a v9 publish) keeps the frame road whole */
  if (rec.keeping) {
    let o = opts;
    if (o && o.showcase) {
      /* the bench carries the Month's Telling as a
         sample: composed here, where the store stands,
         and handed into the pure recomposition */
      const t = await keeperTelling(store, slug);
      o = { ...o, tellingLines: t.lines };
    }
    return { status: 200, html: dressShopPage(html, { keeping: rec.keeping, publishedAt: rec.publishedAt }, slug, o) };
  }
  const keeping = {
    display: rec.display || "", sparkName: rec.sparkName || "", line: rec.line || "",
    greeting: "", seller: rec.seller || "", wardrobe: "", accent: "", colorway: "", dress: "",
    findMe: [], contactRoad: { kind: "", value: "" }, sparkResting: false, shelves: [], goods: [],
  };
  return { status: 200, html: frameShopPage(html, { keeping, publishedAt: rec.publishedAt }, slug) };
}

/* The card road: the shop's share card, drawn at publish
   and kept with the record; a record whose card was never
   drawn (it stood before cards) has one drawn from its
   keeping on the way out. */
export async function serveCard(store, slugRaw) {
  const slug = cleanSlug(slugRaw || "");
  if (!slug) return { status: 404, svg: null };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec || !rec.standing) return { status: 404, svg: null };
  if (rec.card) return { status: 200, svg: rec.card };
  const keeping = rec.keeping || {
    display: rec.display || "", sparkName: rec.sparkName || "", line: rec.line || "",
    greeting: "", seller: rec.seller || "", wardrobe: "", accent: "", colorway: "", dress: "",
    findMe: [], contactRoad: { kind: "", value: "" }, sparkResting: false, shelves: [], goods: [],
  };
  return { status: 200, svg: shareCardSVG(keeping, slug) };
}

/* ---------- the serve road on their own name
   (Dec 9, 2026, the own-name build, stage one) ---------- */

/*
 * When a request reaches the serve road on a name that
 * is not the house's, the road answers the shop that
 * name stands over: the front at the root, the Longer
 * Table's pages at their paths, the card at /card.svg.
 * The hostnames map is the only truth read; a name the
 * map does not hold answers the plain not-found, and
 * the house's own hosts never read the map at all (the
 * house address keeps its own roads, untouched).
 *
 * The state's last step is proven here, not declared:
 * the first time the road truly answers on a name whose
 * pointing stands checked, the record's state turns
 * live and the log carries the moment. Across the
 * public internet, requests reach this road on a
 * seller's name only when the name is set on the
 * serving road — on Netlify, the alias the house adds
 * by hand for the first handful of names; at scale, the
 * Cloudflare seam (the domain paper, Part Two §3),
 * which waits on Aaron's sitting. This build proves the
 * road whole on test hosts and claims no live public
 * name until one is proven on one.
 */
const HOUSE_HOST_SUFFIXES = [".netlify.app", ".netlify.com"];
export function isHouseHost(host) {
  const h = String(host || "").toLowerCase();
  return h === NAME_TARGET || h.endsWith("." + NAME_TARGET)
    || HOUSE_HOST_SUFFIXES.some((s) => h.endsWith(s))
    || h === "localhost" || h.startsWith("127.") || h.startsWith("[::1]");
}
export function serveKindFromPath(pathname) {
  const p = String(pathname || "");
  if (p === "" || p === "/") return "";
  const m = /^\/(story|gallery|days)\/?$/.exec(p);
  if (m) return m[1];
  if (/^\/card\.svg\/?$/.test(p)) return "card";
  return null;
}
export async function serveShopByHost(store, hostRaw, pathname) {
  const host = String(hostRaw || "").toLowerCase().replace(/\.$/, "").split(":")[0];
  if (!host || isHouseHost(host)) return { status: 404, html: null };
  const map = (await store.getJSON("hostnames")) || {};
  const slug = map[host];
  if (!slug) return { status: 404, html: null };
  const rec = await store.getJSON("shop:" + slug);
  if (!rec || !rec.standing) return { status: 404, html: null };
  /* the road answers only on a VERIFIED name: one whose
     pointing the gate's own check has proven (pointing,
     or live from an earlier first answer). A name merely
     written down answers nothing here — until it is
     verified, the page answers at its house address, as
     the charge rules. */
  if (!rec.ownName || rec.ownName.name !== host || (rec.ownName.state !== "pointing" && rec.ownName.state !== "live")) {
    return { status: 404, html: null };
  }
  const kind = serveKindFromPath(pathname);
  if (kind === null) return { status: 404, html: null };
  if (rec.ownName && rec.ownName.name === host && rec.ownName.state === "pointing") {
    rec.ownName = { ...rec.ownName, state: "live", liveAt: new Date().toISOString() };
    await store.setJSON("shop:" + slug, rec);
    const log = (await store.getJSON("log")) || [];
    log.push(logLine(rec.ownName.liveAt, "name-live", slug, "the name " + host + " answered with the shop's page for the first time"));
    await store.setJSON("log", log.slice(-LOG_CAP));
  }
  if (kind === "card") {
    const c = await serveCard(store, slug);
    return { status: c.status, svg: c.svg || null, html: null, slug };
  }
  if (kind) {
    const out = await servePageKind(store, slug, kind, { base: "" });
    return { ...out, slug };
  }
  const out = await serveShop(store, slug, { base: "" });
  return { ...out, slug };
}

export const NOT_FOUND_HTML = [
  "<!DOCTYPE html>",
  '<html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  "<title>No shop stands here — Codex of Reality</title>",
  "<style>body{margin:0;background:#0d0f14;color:#e8e2d0;font-family:Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center}main{max-width:32rem;padding:2rem;text-align:center}h1{color:#c9a24b;font-weight:400}a{color:#c9a24b}</style></head>",
  "<body><main><h1>No shop stands here</h1>",
  "<p>No hosted shop stands at this address. It may not have been published yet, or its seller has taken it down.</p>",
  '<p><a href="/spatt/">See the shops that stand</a></p>',
  "</main></body></html>",
].join("\n");
