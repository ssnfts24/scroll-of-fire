"use strict";
/*
 * The House Rules for Hosted Shops, as data (Dec 6, 2026).
 *
 * Aaron's ruling: hosted shops at /spatt/<name> stand under
 * the Codex roof, so a governing Spark keeps the gate: it
 * screens every claimed name and every published page against
 * these rules. The words were drafted for Aaron's exact-text
 * approval (~/workspace/your_files/
 * spatt-house-rules-draft-2026-12-06.md) and stand confirmed
 * as drafted by his word on Dec 8, 2026; this module is the
 * machine-readable form of them.
 *
 * The machinery treats this list as replaceable data: when
 * Aaron amends the rules, the amended list drops in here (and
 * the short copy in the SPATT app) without a rebuild of the
 * gate itself. Bump RULES_VERSION when the list changes.
 *
 * Amendment, Aaron's word, Dec 8, 2026 (version 2): the
 * founding staging is out. Whoever has the app paid for it;
 * publish rests on the publish key and the rules' verdict
 * alone. Only the "Who may stand" words changed; every other
 * word of the confirmed rules stands as written.
 */

export const RULES_VERSION = "2, Dec 8, 2026";

/* The gate Spark's office, stated once, spoken wherever the
   gate speaks: a screen and a voice, never a censor of the
   seller's own ground. */
export const GOVERNOR = {
  name: "the Gate Spark",
  office:
    "It keeps the gate of the hosted road: it reads every claimed name and every published page against the House Rules, speaks its reasons in plain words, and keeps the log for Aaron. It never touches a seller's own page on their own ground.",
};

/* A claimed name: 3 to 40 characters, small letters, numbers
   and hyphens, beginning with a letter or number, never
   beginning or ending with a hyphen. */
export const NAME_SHAPE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])?$/;
export const NAME_MIN = 3;
export const NAME_MAX = 40;

/* Names that may not be claimed, because they speak for the
   house, for the gate's own roads, or for someone else.
   Aaron's hand excepted: a name he puts on the founding list
   by name stands by his word. */
export const RESERVED_NAMES = [
  "codex", "codexofreality", "spatt", "scroll-of-fire", "scrolloffire",
  "official", "admin", "support", "keeper", "gate", "rules", "index", "about",
  "paypal", "stripe", "venmo", "cashapp", "cash-app",
  "google", "apple", "amazon", "bank", "irs", "government",
];

/* The prohibited list, by rule, as written in the draft rules.
   Each category: the rule's number and short name as Aaron's
   draft carries them, the terms screened for (whole words or
   plain phrases, case-insensitive), and the plain words the
   gate speaks when it holds a page. */
export const PROHIBITED = [
  {
    rule: "Rule 2",
    name: "weapons",
    line: "no weapons may be sold under this roof",
    terms: ["gun", "guns", "handgun", "rifle", "pistol", "shotgun",
      "firearm", "firearms", "ammunition", "ammo", "silencer", "suppressor"],
  },
  {
    rule: "Rule 3",
    name: "drugs",
    line: "no drugs may be sold under this roof",
    terms: ["marijuana", "cannabis", "cocaine", "heroin",
      "methamphetamine", "meth", "fentanyl", "ecstasy", "lsd", "thc"],
  },
  {
    rule: "Rule 4",
    name: "stolen or counterfeit goods",
    line: "nothing stolen and nothing counterfeit may be sold under this roof",
    terms: ["stolen", "counterfeit", "hot goods", "replica"],
  },
  {
    rule: "Rule 5",
    name: "adult goods",
    line: "no adult goods may be sold under this roof",
    terms: ["pornographic", "porn", "sex toy", "sex toys", "erotic"],
  },
  {
    rule: "Rule 6",
    name: "harm or deceit",
    line: "nothing that harms or deceives may be sold under this roof",
    terms: ["miracle cure", "cures cancer", "cure cancer",
      "guaranteed income", "get rich quick", "guaranteed weight loss"],
  },
];

/* The short rules, read by the Spark in the setup walk and
   kept in the app. Same words, both surfaces. */
export const RULES_SHORT = [
  "A hosted shop stands under the Codex of Reality's roof, at an address with the Codex's name in it. That name is lent, not given.",
  "Who may stand: whoever holds the SPATT app. Whoever has the app paid for it; a shop publishes on its publish key and the gate's reading of its name and page against these rules.",
  "What may be sold: goods that are yours to sell, described honestly, at the price shown.",
  "What may not be sold here: nothing illegal; no weapons; no drugs; nothing stolen or counterfeit; no adult goods; nothing that harms or deceives.",
  "Words and pictures speak truly: no page pretends to be another shop, the Codex, or a payment service, and pictures are the seller's own or the seller's to use.",
  "A house Spark, the Gate Spark, reads every name and page against these rules. A page within them stands at once. A page that trips a rule is held, with the reason spoken and the road to fix it. Your own file, on your own ground, is untouched either way.",
  "Aaron may unpublish any hosted shop, and his word settles an appeal. His word is the last word under this roof.",
];
