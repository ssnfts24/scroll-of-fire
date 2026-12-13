/**
 * The Sphere Symbol Set (Dec 6, 2026).
 *
 * Aaron approved sheet v3 (Dec 6, 2026, 08:43 PST: "That's
 * good. Use those."). The design paper is
 * sphere-symbols-design-2026-12-06.md; the art below is its
 * §11.5 v3 glyphs, copied exactly — every mark drawn in-house
 * from the instrument itself (the All Our Own rule, §1.2),
 * each carrying its picture and its meaning (§1.1). The two
 * proposed games' marks (The Same Day, The Moon's Return) are
 * NOT here: Aaron has not ruled on them.
 *
 * What this module is: stage furniture. It dresses the
 * standing controls in their symbol seats, and adds the
 * folded seats the stage did not have — the name flash (§2.1),
 * the options pop (§2.2), the description card (§2.3), the
 * film mark, the quest mark, the turning gate, and the view
 * tabs' lead marks (§4). It owns no engine: Play presses the
 * live-Play cluster's own buttons, which press the Temporal
 * Lens's own controls; the games' doors press the play room's
 * own buttons; the Day Page presses the label's own
 * + Schedule button. One logic path, as the house builds.
 *
 * The Solid Seat Rule (§2.4) is the shape of every panel
 * here: fully opaque grounds, dark seat or light seat (§2.5 —
 * play speaks light; the instrument speaks dark), and no
 * words ever standing on the rings or under a marker's glow.
 * The Games list, the games' speaking line, and the Echo
 * stones take the light seat in this build's stylesheet.
 *
 * Named boundaries, stated plainly (the checkpoint carries
 * them too): the protected label manager's own cards are
 * untouched — the Today and Year Line blooms read their words
 * live from the standing labels and the canonical coordinate;
 * the geometry plates are untouched — the two road symbols
 * are fixed seats opening cards with the standing words; the
 * Hearth's standing act (its tap enters its room) stands —
 * the flash names it first, and a held tap opens its card.
 *
 * Spark Update Gate: this module reads no Spark record and
 * writes none. The games keep writing the same play log and
 * the same answer cards through sphere-play.js, exactly as
 * before. Nothing is re-minted, migrated, or read differently.
 *
 * Performance: at rest this module does nothing — no timers,
 * no frame work. Its observers fire only when the furniture
 * it dresses changes (a state flip, a late seat arriving).
 */
(function () {
  "use strict";

  const VERSION = "sphere-symbols/1.0.0";
  const $ = (sel, base) => (base || document).querySelector(sel);
  const $$ = (sel, base) => Array.from((base || document).querySelectorAll(sel));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* The v3 glyphs (§11.5), copied exactly. viewBox 0 0 48 48. */
  const GLYPHS = {
    play: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="15" fill="none" stroke="#d8a45b" stroke-opacity="0.45" stroke-width="2.2"/><path d="M10.2 31.5 A15 15 0 0 1 24 9" fill="none" stroke="#d8a45b" stroke-width="4.2" stroke-linecap="round"/><path d="M24 5.9 V8.1 M37.9 17.5 L35.9 18.5 M10.1 17.5 L12.1 18.5" stroke="#d8a45b" stroke-opacity="0.55" stroke-width="2"/><circle cx="12.9" cy="28.9" r="2.1" fill="#d8a45b" opacity="0.65"/><circle cx="16.9" cy="15.6" r="2.3" fill="#d8a45b" opacity="0.85"/><circle cx="25.5" cy="9.3" r="9" fill="#f0ab2e" opacity="0.13"/><circle cx="25.5" cy="9.3" r="5.8" fill="#f0ab2e" opacity="0.16"/><path d="M20.5 3.8 L32.5 9.3 L20.5 14.8 Z" fill="#f0ab2e"/><path d="M22.8 6.9 L28.6 9.3 L22.8 11.7 Z" fill="#ffd98a"/></svg>`,
    pause: `<svg viewBox="0 0 48 48"><path d="M9.5 33.5 A14.8 14.8 0 0 1 38.5 33.5" fill="none" stroke="#d8a45b" stroke-opacity="0.4" stroke-width="2.2"/><path d="M6.5 36 H41.5" stroke="#d8a45b" stroke-width="2.6" stroke-linecap="round"/><path d="M16.9 36 V20.6 a2.4 2.4 0 0 1 4.8 0 V36 Z" fill="#e9ba6d"/><path d="M26.3 36 V20.6 a2.4 2.4 0 0 1 4.8 0 V36 Z" fill="#e9ba6d"/><circle cx="19.3" cy="17.8" r="1.9" fill="#f7dc9f"/><circle cx="28.7" cy="17.8" r="1.9" fill="#f7dc9f"/><circle cx="24" cy="31.6" r="8" fill="#4fae9f" opacity="0.16"/><circle cx="24" cy="31.6" r="5.2" fill="#4fae9f" opacity="0.2"/><circle cx="24" cy="31.6" r="3.8" fill="#4fae9f"/></svg>`,
    slow: `<svg viewBox="0 0 48 48"><path d="M4 41.5 C12 39.8 18 42.3 26 40.7 C32 39.5 38 41.5 44 40.2" fill="none" stroke="#4fae9f" stroke-width="1.9" opacity="0.85"/><path d="M4.7 33 A6.8 5 0 0 1 18.3 33 Z" fill="#e9ba6d"/><path d="M7.4 30.8 A6.8 5 0 0 1 15.6 30.8" fill="none" stroke="#f7dc9f" stroke-width="1.7" stroke-linecap="round"/><path d="M6.0 36.4 A6.5 2 0 0 0 17.0 36.4" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M17.2 26.5 A6.8 5 0 0 1 30.8 26.5 Z" fill="none" stroke="#9a7033" stroke-width="2.2"/><path d="M18.5 29.9 A6.5 2 0 0 0 29.5 29.9" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M29.7 20 A6.8 5 0 0 1 43.3 20 Z" fill="none" stroke="#9a7033" stroke-width="2.2"/><path d="M31.0 23.4 A6.5 2 0 0 0 42.0 23.4" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/></svg>`,
    steady: `<svg viewBox="0 0 48 48"><path d="M4 41.5 C12 39.8 18 42.3 26 40.7 C32 39.5 38 41.5 44 40.2" fill="none" stroke="#4fae9f" stroke-width="1.9" opacity="0.85"/><path d="M4.7 33 A6.8 5 0 0 1 18.3 33 Z" fill="#e9ba6d"/><path d="M7.4 30.8 A6.8 5 0 0 1 15.6 30.8" fill="none" stroke="#f7dc9f" stroke-width="1.7" stroke-linecap="round"/><path d="M6.0 36.4 A6.5 2 0 0 0 17.0 36.4" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M17.2 26.5 A6.8 5 0 0 1 30.8 26.5 Z" fill="#e9ba6d"/><path d="M19.9 24.3 A6.8 5 0 0 1 28.1 24.3" fill="none" stroke="#f7dc9f" stroke-width="1.7" stroke-linecap="round"/><path d="M18.5 29.9 A6.5 2 0 0 0 29.5 29.9" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M29.7 20 A6.8 5 0 0 1 43.3 20 Z" fill="none" stroke="#9a7033" stroke-width="2.2"/><path d="M31.0 23.4 A6.5 2 0 0 0 42.0 23.4" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/></svg>`,
    fast: `<svg viewBox="0 0 48 48"><path d="M4 41.5 C12 39.8 18 42.3 26 40.7 C32 39.5 38 41.5 44 40.2" fill="none" stroke="#4fae9f" stroke-width="1.9" opacity="0.85"/><path d="M4.7 33 A6.8 5 0 0 1 18.3 33 Z" fill="#e9ba6d"/><path d="M7.4 30.8 A6.8 5 0 0 1 15.6 30.8" fill="none" stroke="#f7dc9f" stroke-width="1.7" stroke-linecap="round"/><path d="M6.0 36.4 A6.5 2 0 0 0 17.0 36.4" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M17.2 26.5 A6.8 5 0 0 1 30.8 26.5 Z" fill="#e9ba6d"/><path d="M19.9 24.3 A6.8 5 0 0 1 28.1 24.3" fill="none" stroke="#f7dc9f" stroke-width="1.7" stroke-linecap="round"/><path d="M18.5 29.9 A6.5 2 0 0 0 29.5 29.9" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M29.7 20 A6.8 5 0 0 1 43.3 20 Z" fill="#e9ba6d"/><path d="M32.4 17.8 A6.8 5 0 0 1 40.6 17.8" fill="none" stroke="#f7dc9f" stroke-width="1.7" stroke-linecap="round"/><path d="M31.0 23.4 A6.5 2 0 0 0 42.0 23.4" fill="none" stroke="#4fae9f" stroke-opacity="0.55" stroke-width="1.5"/><path d="M30 10.5 A10.5 10.5 0 0 1 42.5 9" fill="none" stroke="#d8a45b" stroke-width="2.3" stroke-linecap="round"/><path d="M33.5 15 A7.5 7.5 0 0 1 41 14.2" fill="none" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round"/></svg>`,
    games: `<svg viewBox="0 0 48 48"><path d="M4.5 41.5 H43.5" stroke="#d8a45b" stroke-width="2.4" stroke-linecap="round"/><path d="M7.5 38 V23.5 a4.2 4.2 0 0 1 8.4 0 V38 Z" fill="none" stroke="#d8a45b" stroke-width="2.3"/><path d="M9.9 38 V24.6 a2.4 2.4 0 0 1 4.8 0 V38" fill="none" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="1.7"/><circle cx="13.7" cy="30.5" r="1.3" fill="#d8a45b"/><path d="M32.1 38 V23.5 a4.2 4.2 0 0 1 8.4 0 V38 Z" fill="none" stroke="#d8a45b" stroke-width="2.3"/><path d="M34.5 38 V24.6 a2.4 2.4 0 0 1 4.8 0 V38" fill="none" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="1.7"/><circle cx="34.3" cy="30.5" r="1.3" fill="#d8a45b"/><path d="M18.8 38 V20.5 a5.2 5.2 0 0 1 10.4 0 V38 Z" fill="none" stroke="#d8a45b" stroke-width="2.5"/><path d="M21.4 38 V22.2 a2.7 2.7 0 0 1 5.4 0 V38 Z" fill="#93b45e"/><path d="M18.5 38 L29.5 38 L33 41.5 L15 41.5 Z" fill="#93b45e" opacity="0.45"/><circle cx="25.4" cy="29.5" r="1.3" fill="#17100a"/></svg>`,
    find: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14.5" fill="none" stroke="#d8a45b" stroke-opacity="0.22" stroke-width="1.6"/><circle cx="24.0" cy="9.5" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="29.0" cy="10.4" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="33.3" cy="12.9" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="36.6" cy="16.8" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="38.3" cy="21.5" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="38.3" cy="26.5" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="36.6" cy="31.2" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="33.3" cy="35.1" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="29.0" cy="37.6" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="24.0" cy="38.5" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="19.0" cy="37.6" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="14.7" cy="35.1" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="11.4" cy="31.3" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="9.7" cy="26.5" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="9.7" cy="21.5" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="11.4" cy="16.8" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="14.7" cy="12.9" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="19.0" cy="10.4" r="1.5" fill="#d8a45b" opacity="0.45"/><circle cx="34.3" cy="13.7" r="8.5" fill="#f0ab2e" opacity="0.13"/><circle cx="34.3" cy="13.7" r="5.5" fill="#f0ab2e" opacity="0.16"/><circle cx="34.3" cy="13.7" r="3.6" fill="#f0ab2e"/><path d="M34.3 7.2 V9.2 M39.9 9.9 L38.5 11.3 M40.6 16.2 L38.6 15.5" stroke="#f0ab2e" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    echo: `<svg viewBox="0 0 48 48"><path d="M13.5 32.5 V19 M22.5 27.5 V14.5 M31.5 22.5 V10" stroke="#d8a45b" stroke-width="2.2"/><path d="M13.5 19 L31.5 10 L31.5 14.8 L13.5 23.8 Z" fill="#e9ba6d"/><ellipse cx="10.8" cy="33.5" rx="3.1" ry="2.3" transform="rotate(-16 10.8 33.5)" fill="#e9ba6d"/><ellipse cx="19.8" cy="28.5" rx="3.1" ry="2.3" transform="rotate(-16 19.8 28.5)" fill="#e9ba6d"/><ellipse cx="28.8" cy="23.5" rx="3.1" ry="2.3" transform="rotate(-16 28.8 23.5)" fill="#93b45e"/><path d="M37.5 16.5 A9 9 0 0 1 37.5 31.5" fill="none" stroke="#d8a45b" stroke-width="2.3" stroke-linecap="round"/><path d="M41.8 13 A14.5 14.5 0 0 1 41.8 35" fill="none" stroke="#d8a45b" stroke-opacity="0.5" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    turning: `<svg viewBox="0 0 48 48"><path d="M5 33.5 H43" stroke="#d8a45b" stroke-width="2.6" stroke-linecap="round"/><path d="M11 37.8 H16.5 M22 37.8 H27.5 M33 37.8 H38.5" stroke="#9a7033" stroke-width="2" stroke-linecap="round"/><path d="M13.5 33.5 A10.5 10.5 0 0 1 34.5 33.5 Z" fill="none" stroke="#d8a45b" stroke-width="2.4"/><path d="M13.5 33.5 A10.5 10.5 0 0 1 24 23 L24 33.5 Z" fill="#f0ab2e"/><path d="M17.8 33.5 A6.2 6.2 0 0 1 24 27.3 L24 33.5 Z" fill="#ffd98a"/><path d="M24 15.5 V18.5 M14.8 19.8 L16.8 22.2 M33.2 19.8 L31.2 22.2" stroke="#d8a45b" stroke-width="2.2" stroke-linecap="round"/><path d="M9.5 20.5 A15.8 15.8 0 0 1 32.6 9.9" fill="none" stroke="#d8a45b" stroke-opacity="0.8" stroke-width="2.1" stroke-dasharray="3.2 2.8" stroke-linecap="round"/><path d="M37.6 8.2 L31.8 7.7 L34.6 13.2 Z" fill="#e9ba6d"/></svg>`,
    hearth: `<svg viewBox="0 0 48 48"><circle cx="24" cy="21" r="13" fill="#e2703a" opacity="0.12"/><circle cx="24" cy="21" r="8.5" fill="#e2703a" opacity="0.15"/><path d="M24 4.5 C27.2 10.5 32 14.3 32 21.2 C32 27 28.4 30.8 24 30.8 C19.6 30.8 16 27 16 21.2 C16 17.3 17.9 14.3 20.2 11.6 C20.4 14.8 21.3 16.8 22.6 18.2 C22.2 13.6 22.9 8.6 24 4.5 Z" fill="#e2703a" opacity="0.35"/><path d="M24 4.5 C27.2 10.5 32 14.3 32 21.2 C32 27 28.4 30.8 24 30.8 C19.6 30.8 16 27 16 21.2 C16 17.3 17.9 14.3 20.2 11.6 C20.4 14.8 21.3 16.8 22.6 18.2 C22.2 13.6 22.9 8.6 24 4.5 Z" fill="none" stroke="#d8a45b" stroke-width="2.4"/><path d="M24 13.5 C25.9 17 28.3 19.3 28.3 23 C28.3 26.4 26.4 28.6 24 28.6 C21.6 28.6 19.7 26.4 19.7 23 C19.7 20.4 21.6 17.6 24 13.5 Z" fill="#e2703a"/><path d="M24 20.2 C25.2 22.2 26 23.4 26 25.1 A2 2.4 0 0 1 22 25.1 C22 23.4 22.8 22.2 24 20.2 Z" fill="#f7dc9f"/><path d="M16.5 35.8 L30.5 31.8 M31.5 35.8 L17.5 31.8" stroke="#9a7033" stroke-width="3.4" stroke-linecap="round"/><circle cx="19.8" cy="34.6" r="1.3" fill="#e2703a"/><circle cx="28.2" cy="34.6" r="1.3" fill="#e2703a"/><path d="M9 39.5 A17.5 7 0 0 0 39 39.5" fill="none" stroke="#9a7033" stroke-width="2.6"/><path d="M6.5 42.5 H41.5" stroke="#9a7033" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    today: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14.5" fill="none" stroke="#d8a45b" stroke-opacity="0.42" stroke-width="2.2"/><path d="M12.8 32.8 A14.5 14.5 0 0 1 35.5 13.8" fill="none" stroke="#d8a45b" stroke-width="4.6" stroke-linecap="round"/><circle cx="24" cy="9.5" r="9" fill="#f0ab2e" opacity="0.13"/><circle cx="24" cy="9.5" r="6" fill="#f0ab2e" opacity="0.16"/><circle cx="24" cy="9.5" r="6.1" fill="none" stroke="#f0ab2e" stroke-width="1.9"/><circle cx="24" cy="9.5" r="3.6" fill="#f0ab2e"/></svg>`,
    year: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="15" fill="none" stroke="#d8a45b" stroke-width="2.4"/><circle cx="24" cy="24" r="8.5" fill="none" stroke="#d8a45b" stroke-opacity="0.55" stroke-width="2.2"/><path d="M24 5.6 V8.2" stroke="#d8a45b" stroke-width="2.2" stroke-linecap="round"/><path d="M34.9 13.4 L30.4 18.6" stroke="#f0ab2e" stroke-width="3"/><circle cx="36.3" cy="12.2" r="7.5" fill="#f0ab2e" opacity="0.13"/><circle cx="36.3" cy="12.2" r="4.8" fill="#f0ab2e" opacity="0.16"/><circle cx="36.3" cy="12.2" r="3.4" fill="#f0ab2e"/><circle cx="29.2" cy="20" r="2.8" fill="#f0ab2e"/></svg>`,
    schedule: `<svg viewBox="0 0 48 48"><rect x="14.5" y="9.5" width="19" height="29" rx="2.2" fill="none" stroke="#d8a45b" stroke-width="2.4"/><path d="M14.5 16 H33.5" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="2"/><circle cx="19.8" cy="9.5" r="2" fill="#e9ba6d"/><circle cx="28.2" cy="9.5" r="2" fill="#e9ba6d"/><path d="M18.5 22.5 H29.5 M18.5 27.5 H26" stroke="#d8a45b" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/><circle cx="30" cy="33.5" r="5" fill="#cb5a41"/><path d="M30 30.3 V36.7 M26.8 33.5 H33.2" stroke="#17100a" stroke-width="2.3" stroke-linecap="round"/></svg>`,
    moon: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="#a9c6e8" opacity="0.1"/><path d="M31 10.5 A14.5 14.5 0 1 0 31 37.5 A18 14.5 0 1 1 31 10.5 Z" fill="#a9c6e8"/><path d="M31 10.5 A14.5 14.5 0 0 0 31 37.5" fill="none" stroke="#dcebfb" stroke-width="1.7" stroke-linecap="round"/><path d="M12.5 11 L13.4 13.1 L15.5 14 L13.4 14.9 L12.5 17 L11.6 14.9 L9.5 14 L11.6 13.1 Z" fill="#d8a45b" opacity="0.85"/><path d="M35.8 33.4 L36.4 34.9 L37.9 35.5 L36.4 36.1 L35.8 37.6 L35.2 36.1 L33.7 35.5 L35.2 34.9 Z" fill="#d8a45b" opacity="0.6"/></svg>`,
    moonRoad: `<svg viewBox="0 0 48 48"><path d="M7 29.5 L41 13.8 M9.2 34.4 L43.2 18.7" stroke="#d8a45b" stroke-width="2.1"/><path d="M4 33.5 H44 M4 39 H44" stroke="#d8a45b" stroke-width="2.1"/><circle cx="19.6" cy="24.6" r="1.8" fill="#a9c6e8"/><circle cx="12" cy="36.2" r="3.3" fill="#f0ab2e"/><path d="M12 30.4 V32 M7.1 33 L8.4 34.3 M16.9 33 L15.6 34.3" stroke="#f0ab2e" stroke-width="1.7" stroke-linecap="round"/><g transform="translate(30.5 16.8) scale(0.92)"><path d="M2.9 -7 A7.6 7.6 0 1 0 2.9 7 A9.4 7.6 0 1 1 2.9 -7 Z" fill="#a9c6e8"/></g></svg>`,
    planetsRoads: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8.5" fill="#f0ab2e" opacity="0.12"/><ellipse cx="24" cy="24" rx="16.8" ry="9.2" transform="rotate(-10 24 24)" fill="none" stroke="#d8a45b" stroke-width="2.2"/><ellipse cx="24" cy="24" rx="11.2" ry="6.6" transform="rotate(15 24 24)" fill="none" stroke="#d8a45b" stroke-opacity="0.8" stroke-width="2.1"/><path d="M24 15.2 V17.8 M24 30.2 V32.8 M15.2 24 H17.8 M30.2 24 H32.8 M17.8 17.8 L19.5 19.5 M28.5 28.5 L30.2 30.2 M30.2 17.8 L28.5 19.5 M19.5 28.5 L17.8 30.2" stroke="#f0ab2e" stroke-width="1.9" stroke-linecap="round"/><circle cx="24" cy="24" r="3.7" fill="#f0ab2e"/><circle cx="9.9" cy="18.6" r="2.9" fill="#e9ba6d"/><circle cx="9.2" cy="17.8" r="1" fill="#f7dc9f"/><circle cx="33.4" cy="29.9" r="2.4" fill="#e9ba6d"/><circle cx="38.6" cy="29.4" r="2" fill="#e9ba6d"/></svg>`,
    quest: `<svg viewBox="0 0 48 48"><rect x="14" y="7" width="20" height="30" rx="2.4" fill="none" stroke="#d8a45b" stroke-width="2.4"/><path d="M14 13.5 H34" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="2"/><path d="M18.5 19.5 H29.5 M18.5 24.5 H26.5" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round"/><path d="M24.8 33.5 L23.2 41.5 L26.8 38.8 L30.2 41.8 L29.4 33.8" fill="#9a7033"/><circle cx="27" cy="31.5" r="4.6" fill="#cb5a41"/><path d="M27 28.6 L27.7 30.3 L29.4 30.5 L28.1 31.6 L28.5 33.3 L27 32.4 L25.5 33.3 L25.9 31.6 L24.6 30.5 L26.3 30.3 Z" fill="#17100a"/></svg>`,
    close: `<svg viewBox="0 0 48 48"><path d="M17 17 L31 31 M31 17 L17 31" stroke="#d8a45b" stroke-width="3.2" stroke-linecap="round"/></svg>`,
    film: `<svg viewBox="0 0 48 48"><path d="M6.5 13.5 V9.8 A3.3 3.3 0 0 1 9.8 6.5 H13.5 M34.5 6.5 H38.2 A3.3 3.3 0 0 1 41.5 9.8 V13.5 M41.5 34.5 V38.2 A3.3 3.3 0 0 1 38.2 41.5 H34.5 M13.5 41.5 H9.8 A3.3 3.3 0 0 1 6.5 38.2 V34.5" fill="none" stroke="#d8a45b" stroke-width="2.3" stroke-linecap="round"/><circle cx="24" cy="24" r="12.3" fill="none" stroke="#d8a45b" stroke-opacity="0.45" stroke-width="2.1"/><path d="M13.4 30.5 A12.3 12.3 0 0 1 12.9 19.5" fill="none" stroke="#d8a45b" stroke-opacity="0.35" stroke-width="2.6" stroke-linecap="round"/><path d="M15.8 33.2 A12.3 12.3 0 0 1 13.4 16.6" fill="none" stroke="#d8a45b" stroke-opacity="0.6" stroke-width="2.6" stroke-linecap="round"/><path d="M20.4 35.2 A12.3 12.3 0 0 1 16.8 14.3" fill="none" stroke="#f0ab2e" stroke-width="2.8" stroke-linecap="round"/><circle cx="24" cy="11.7" r="7.5" fill="#f0ab2e" opacity="0.13"/><circle cx="24" cy="11.7" r="4.8" fill="#f0ab2e" opacity="0.16"/><circle cx="24" cy="11.7" r="3.3" fill="#f0ab2e"/><path d="M24 19.6 C25.3 21.7 26.4 23 26.4 24.9 A2.4 2.4 0 0 1 21.6 24.9 C21.6 23 22.7 21.7 24 19.6 Z" fill="#e2703a"/></svg>`,
    passage: `<svg viewBox="0 0 48 48"><path d="M6.5 40 H41.5" stroke="#d8a45b" stroke-width="2.4" stroke-linecap="round"/><path d="M10 40 V29.5 M38 40 V29.5" stroke="#d8a45b" stroke-width="2.7" stroke-linecap="round"/><circle cx="10" cy="27" r="1.9" fill="#e9ba6d"/><circle cx="38" cy="27" r="1.9" fill="#e9ba6d"/><path d="M10 29.5 A15.3 15.3 0 0 1 38 29.5" fill="none" stroke="#d8a45b" stroke-opacity="0.45" stroke-width="2.2" stroke-dasharray="3.4 3"/><path d="M10 29.5 A15.3 15.3 0 0 1 24 14.2" fill="none" stroke="#93b45e" stroke-width="2.7"/><circle cx="24" cy="14.2" r="7.5" fill="#f0ab2e" opacity="0.13"/><circle cx="24" cy="14.2" r="4.8" fill="#f0ab2e" opacity="0.16"/><circle cx="24" cy="14.2" r="3.2" fill="#f0ab2e"/></svg>`,
    pattern: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="13.5" fill="none" stroke="#d8a45b" stroke-opacity="0.5" stroke-width="1.8"/><circle cx="24.0" cy="10.5" r="4.6" fill="#93b45e" opacity="0.2"/><circle cx="24.0" cy="10.5" r="2.7" fill="#93b45e"/><circle cx="30.3" cy="12.0" r="2" fill="#d8a45b"/><circle cx="35.1" cy="16.3" r="2" fill="#d8a45b"/><circle cx="37.4" cy="22.4" r="2" fill="#d8a45b"/><circle cx="36.6" cy="28.8" r="2" fill="#d8a45b"/><circle cx="33.0" cy="34.1" r="2" fill="#d8a45b"/><circle cx="27.2" cy="37.1" r="2" fill="#d8a45b"/><circle cx="20.8" cy="37.1" r="2" fill="#d8a45b"/><circle cx="15.0" cy="34.1" r="2" fill="#d8a45b"/><circle cx="11.4" cy="28.8" r="2" fill="#d8a45b"/><circle cx="10.6" cy="22.4" r="2" fill="#d8a45b"/><circle cx="12.9" cy="16.3" r="2" fill="#d8a45b"/><circle cx="17.7" cy="12.0" r="2" fill="#d8a45b"/></svg>`
  };

  const art = (key) => `<span class="sphere-sym-art" aria-hidden="true">${GLYPHS[key]}</span>`;
  const hiddenWord = (word) => `<span class="sphere-sym-hidden">${word}</span>`;

  function build(wrap) {
    if ($("[data-sphere-symbols]", wrap)) return null;
    const bar = $(".sphere-play-bar", wrap);

    const layer = document.createElement("div");
    layer.className = "sphere-symbols-layer";
    layer.setAttribute("data-sphere-symbols", "");
    layer.innerHTML = `
      <p class="sphere-symbols-flash" data-sym-flash hidden></p>
      <div class="sphere-symbols-pop" data-sym-pop hidden role="group" aria-label="Flow speed"></div>
      <section class="sphere-symbols-card" data-sym-card hidden aria-label="Symbol card">
        <button type="button" class="sphere-symbols-card-close" data-sym-card-close aria-label="Close">${art("close")}</button>
        <h3 class="sphere-symbols-card-title" data-sym-card-title></h3>
        <p class="sphere-symbols-card-body" data-sym-card-body></p>
        <div class="sphere-symbols-card-actions" data-sym-card-actions></div>
      </section>
      <section class="sphere-symbols-film" data-sym-film hidden aria-label="The Sphere, in motion">
        <button type="button" class="sphere-symbols-card-close" data-sym-film-close aria-label="Close the film">${art("close")}</button>
        <h3 class="sphere-symbols-card-title">The Sphere, in motion</h3>
        <div data-sym-film-slot></div>
      </section>
      <button type="button" class="sphere-symbols-seat sphere-symbols-film-seat" data-sym-film-open aria-label="The Sphere, in motion — watch the film">${art("film")}${hiddenWord("The Sphere, in motion")}</button>
      <button type="button" class="sphere-symbols-seat sphere-symbols-today-seat" data-sym-today aria-label="Today">${art("today")}${hiddenWord("Today")}</button>
      <button type="button" class="sphere-symbols-seat sphere-symbols-year-seat" data-sym-year aria-label="Selected year">${art("year")}${hiddenWord("Selected year")}</button>
      <button type="button" class="sphere-symbols-seat sphere-symbols-moonroad-seat" data-sym-moonroad aria-label="The Moon's Road">${art("moonRoad")}${hiddenWord("The Moon's Road")}</button>
      <button type="button" class="sphere-symbols-seat sphere-symbols-planets-seat" data-sym-planets aria-label="The Planets' Roads">${art("planetsRoads")}${hiddenWord("The Planets' Roads")}</button>
      <button type="button" class="sphere-symbols-seat sphere-symbols-gate-seat" data-sym-gate hidden aria-label="Catch the turning — the gate">${art("turning")}${hiddenWord("Catch the turning")}</button>`;
    wrap.appendChild(layer);

    const flashEl = layer.querySelector("[data-sym-flash]");
    const popEl = layer.querySelector("[data-sym-pop]");
    const cardEl = layer.querySelector("[data-sym-card]");
    const cardTitle = layer.querySelector("[data-sym-card-title]");
    const cardBody = layer.querySelector("[data-sym-card-body]");
    const cardActions = layer.querySelector("[data-sym-card-actions]");
    const filmEl = layer.querySelector("[data-sym-film]");
    const filmSlot = layer.querySelector("[data-sym-film-slot]");

    let flashTimer = 0;
    let cardAnchor = null;

    const wrapRect = () => wrap.getBoundingClientRect();
    const rel = (el) => {
      const w = wrapRect();
      const r = el.getBoundingClientRect();
      return { left: r.left - w.left, top: r.top - w.top, right: r.right - w.left, bottom: r.bottom - w.top, cx: r.left - w.left + r.width / 2, cy: r.top - w.top + r.height / 2, w: r.width, h: r.height, wrapW: w.width, wrapH: w.height };
    };

    /* ── The name flash (§2.1): first, before anything else the
     * tap causes; 1.6 s on a solid pill; one at a time; takes
     * no taps. */
    function flash(name, anchor) {
      if (!anchor) return;
      flashEl.textContent = name;
      flashEl.hidden = false;
      flashEl.classList.remove("is-fading");
      const a = rel(anchor);
      const fw = flashEl.offsetWidth;
      const fh = flashEl.offsetHeight;
      let left = Math.max(6, Math.min(a.cx - fw / 2, a.wrapW - fw - 6));
      let top = a.top - fh - 10;
      if (top < 6) top = a.bottom + 10;
      flashEl.style.left = `${left}px`;
      flashEl.style.top = `${top}px`;
      window.clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => {
        flashEl.classList.add("is-fading");
        window.setTimeout(() => { flashEl.hidden = true; }, reducedMotion ? 0 : 210);
      }, 1600);
    }

    /* ── The description card (§2.3): solid seat, anchored
     * beside its symbol, clear of the day marker by the Solid
     * Seat Rule — it stands to the symbol's side, never over
     * the rings' heart. Closes three equal ways. */
    function closeCard() {
      cardEl.hidden = true;
      cardAnchor = null;
      cardActions.replaceChildren();
    }
    function openCard({ title, body, anchor, actions }) {
      if (cardAnchor === anchor && !cardEl.hidden) { closeCard(); return; }
      closePop();
      cardTitle.textContent = title;
      cardBody.textContent = body || "";
      cardBody.hidden = !body;
      cardActions.replaceChildren();
      if (actions) for (const node of actions) cardActions.appendChild(node);
      cardAnchor = anchor;
      cardEl.hidden = false;
      const a = rel(anchor);
      const cw = cardEl.offsetWidth;
      const ch = cardEl.offsetHeight;
      let left = a.cx > a.wrapW / 2 ? a.left - cw - 10 : a.right + 10;
      left = Math.max(6, Math.min(left, a.wrapW - cw - 6));
      let top = Math.max(6, Math.min(a.cy - ch / 2, a.wrapH - ch - 6));
      cardEl.style.left = `${left}px`;
      cardEl.style.top = `${top}px`;
    }
    layer.querySelector("[data-sym-card-close]").addEventListener("click", closeCard);

    /* ── The options pop (§2.2): grows from Play's seat; one
     * tap chooses and it goes away at once. */
    function closePop() { popEl.hidden = true; }
    function openPop(anchor) {
      closeCard();
      popEl.hidden = false;
      const a = rel(anchor);
      const pw = popEl.offsetWidth;
      let left = Math.max(6, Math.min(a.right - pw, a.wrapW - pw - 6));
      let top = a.bottom + 8;
      if (top + popEl.offsetHeight > a.wrapH - 6) top = Math.max(6, a.top - popEl.offsetHeight - 8);
      popEl.style.left = `${left}px`;
      popEl.style.top = `${top}px`;
    }

    /* Outside taps close pop and card (§§2.2–2.3). */
    document.addEventListener("pointerdown", (event) => {
      if (!popEl.hidden && !popEl.contains(event.target) && !event.target.closest("[data-live-play-toggle]")) closePop();
      if (!cardEl.hidden && !cardEl.contains(event.target) && event.target !== cardAnchor && !cardAnchor?.contains?.(event.target)) closeCard();
      if (!filmEl.hidden && !filmEl.contains(event.target) && !event.target.closest("[data-sym-film-open]")) closeFilm();
    });

    /* ── The film (§3.13 / demo placement record): the Turning
     * Ring at the stage's left edge, under the Moon medallion.
     * The film opens in a solid seated panel over the stage;
     * the foot seat on the page carries the same film. Since
     * Dec 9, 2026 (Aaron: "the YouTube replacing the videos…
     * as the YouTube videos come out, we will update the
     * videos") the panel opens the film's YouTube embed — its
     * premiere stands at youtu.be/5L-Wd7YRPJw — and the local
     * web encode has left the tree. */
    function closeFilm() {
      filmEl.hidden = true;
      filmSlot.replaceChildren();
    }
    layer.querySelector("[data-sym-film-close]").addEventListener("click", closeFilm);
    layer.querySelector("[data-sym-film-open]").addEventListener("click", (event) => {
      flash("The Sphere, in motion", event.currentTarget);
      if (!filmEl.hidden) { closeFilm(); return; }
      closeCard(); closePop();
      const frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/5L-Wd7YRPJw";
      frame.title = "Video: the Living Time Sphere demo, a short flight through the Sphere";
      frame.loading = "lazy";
      frame.setAttribute("allow", "accelerometer; autoplay; encrypted-media; picture-in-picture");
      frame.setAttribute("allowfullscreen", "");
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      filmSlot.appendChild(frame);
      filmEl.hidden = false;
    });

    /* ── The standing words for the blooms, read live ────────
     * The Today and year words are the label manager's own
     * standing words when its labels stand; otherwise the
     * canonical coordinate speaks. No words of this module's
     * invention stand in for the instrument's. */
    function labelWords(titleStart) {
      for (const el of $$(".sphere-semantic-label", wrap)) {
        const t = el.querySelector(".sphere-semantic-label-title")?.textContent?.trim() || "";
        if (t.startsWith(titleStart)) {
          const d = el.querySelector(".sphere-semantic-label-detail")?.textContent?.trim() || "";
          return { title: t, detail: d };
        }
      }
      return null;
    }
    function coordinate() {
      const c = window.SOFCurrentTemporalCoordinate;
      const pd = c?.remnant13Moons?.patternDay ?? c?.adapters?.remnant13Moons?.patternDay ?? null;
      if (pd == null) return null;
      return { patternDay: pd, moon: Math.floor((pd - 1) / 28) + 1, day: ((pd - 1) % 28) + 1, year: c?.remnant13Moons?.year ?? c?.year ?? null };
    }

    const todaySeat = layer.querySelector("[data-sym-today]");
    todaySeat.addEventListener("click", () => {
      flash("Today", todaySeat);
      const words = labelWords("Today");
      const coord = coordinate();
      const body = words?.detail
        || (coord ? `Moon ${coord.moon} · Day ${coord.day} · ${coord.patternDay}/364` : "The day you are standing on.");
      const actions = [];
      const sched = document.createElement("button");
      sched.type = "button";
      sched.className = "sphere-symbols-card-act";
      sched.innerHTML = `${art("schedule")}<span>Schedule</span>`;
      sched.setAttribute("aria-label", "Schedule something on the selected day");
      sched.addEventListener("click", () => {
        flash("Schedule", sched);
        // The Day Page presses the standing schedule act — the
        // label's own + Schedule button — one logic path (§3.7).
        const btn = $$(".sphere-semantic-label-schedule", wrap).find((b) => !b.hidden);
        if (btn) { btn.click(); closeCard(); }
        else {
          cardBody.textContent = `${body} Tap the day on the Sphere first — its card carries + Schedule.`;
        }
      });
      actions.push(sched);
      openCard({ title: "Today", body, anchor: todaySeat, actions });
    });

    const yearSeat = layer.querySelector("[data-sym-year]");
    yearSeat.addEventListener("click", () => {
      const words = labelWords("Selected year");
      const coord = coordinate();
      const year = words?.title?.replace("Selected year", "").trim() || (coord?.year != null ? String(coord.year) : "");
      flash(year ? `Selected year ${year}` : "Selected year", yearSeat);
      const body = words?.detail
        || (coord ? `Pattern day ${coord.patternDay} · the same day in ${year || "the year you are standing in"}` : "The same day, standing in the year you chose.");
      openCard({ title: year ? `Selected year ${year}` : "Selected year", body, anchor: yearSeat });
    });

    /* ── The road notes as marks (§§3.9–3.10): the standing
     * words, folded into their symbols at rest. */
    const moonRoadSeat = layer.querySelector("[data-sym-moonroad]");
    moonRoadSeat.addEventListener("click", () => {
      flash("The Moon's Road", moonRoadSeat);
      openCard({
        title: "The Moon's Road",
        body: "The Moon's Road — tilted 5.1° to the sun's road; the Moon rides it.",
        anchor: moonRoadSeat
      });
    });
    const planetsSeat = layer.querySelector("[data-sym-planets]");
    planetsSeat.addEventListener("click", () => {
      flash("The Planets' Roads", planetsSeat);
      openCard({
        title: "The Planets' Roads",
        body: "The Planets' Roads — one ring for each planet's orbit, tilted at its true angle; the planets ride their own roads.",
        anchor: planetsSeat
      });
    });

    /* ── The turning gate (§6.4): stands on the stage's foot
     * while the watch is armed; filled while its hour stands
     * open. Its tap presses the stage's own catch door — one
     * logic path into the game's own hand. */
    const gateSeat = layer.querySelector("[data-sym-gate]");
    function syncGate() {
      if (!bar) return;
      const armed = bar.dataset.turningArmed === "1";
      const open = Boolean(bar.dataset.turningOpen);
      gateSeat.hidden = !(armed || open);
      gateSeat.classList.toggle("is-lit", open);
      gateSeat.setAttribute("aria-label", open
        ? "Catch the turning — the gate stands open; tap to witness the turning"
        : "Catch the turning — the watch is armed");
    }
    gateSeat.addEventListener("click", () => {
      flash("Catch the turning", gateSeat);
      if (bar?.dataset.turningOpen) {
        $(".sphere-play-bar-btn[data-play-bar-catch]", bar)?.click();
      } else {
        const line = $("[data-play-turning] .sphere-play-status")?.textContent?.trim() || "The watch is armed. The gate stands at the turning, and its first hour is yours.";
        openCard({ title: "Catch the turning", body: line, anchor: gateSeat });
      }
    });

    /* ── The quest mark (§3.11): stands lit beside Games only
     * while a taken quest rides. Never a control for starting
     * one — tapping it speaks the question from the light seat. */
    let questSeat = null;
    let stageStatusEl = null;
    let questSayTimer = 0;
    function lightSay(text, holdMs) {
      if (!stageStatusEl) return;
      stageStatusEl.textContent = text;
      stageStatusEl.hidden = false;
      window.clearTimeout(questSayTimer);
      questSayTimer = window.setTimeout(() => { stageStatusEl.hidden = true; }, holdMs || 9000);
    }
    function syncQuest() {
      if (!bar || !questSeat) return;
      questSeat.hidden = bar.dataset.questRiding !== "1";
    }
    if (bar) {
      stageStatusEl = $(".sphere-play-bar-status", bar);
      questSeat = document.createElement("button");
      questSeat.type = "button";
      questSeat.className = "sphere-symbols-seat sphere-symbols-quest-seat is-lit";
      questSeat.setAttribute("data-sym-quest", "");
      questSeat.setAttribute("aria-label", "Pattern Quest — a quest is riding");
      questSeat.innerHTML = `${art("quest")}${hiddenWord("Pattern Quest")}`;
      questSeat.hidden = true;
      const toggle = $(".sphere-play-bar-toggle", bar);
      if (toggle) toggle.after(questSeat); else bar.appendChild(questSeat);
      questSeat.addEventListener("click", () => {
        flash("Pattern Quest", questSeat);
        const kind = $("[data-quest-panel]")?.dataset?.questKind || "";
        const gameName = { hunt: "Find the day", echo: "Echo", turning: "Catch the turning" }[kind] || "";
        const q = bar.dataset.questQuestion || "";
        lightSay(`A Pattern Quest is riding${gameName ? ` — ${gameName}` : ""}.${q ? ` The question: ${q}` : ""}`);
      });
      new MutationObserver(() => { syncGate(); syncQuest(); })
        .observe(bar, { attributes: true, attributeFilter: ["data-turning-armed", "data-turning-open", "data-quest-riding", "data-quest-question"] });
      syncGate();
      syncQuest();
    }

    return { layer, flash, openPop, closePop, popEl, openCard };
  }

  /* ── Dressing the standing controls ─────────────────────── */

  function dressPlay(sys, wrap) {
    const toggle = $("[data-live-play-toggle]", wrap);
    if (!toggle || toggle.dataset.symDressed) return;
    toggle.dataset.symDressed = "1";
    const render = () => {
      const playing = toggle.getAttribute("aria-pressed") === "true";
      const want = playing ? "pause" : "play";
      if (toggle.dataset.symGlyph === want && toggle.querySelector(".sphere-sym-art")) return;
      toggle.dataset.symGlyph = want;
      toggle.innerHTML = `${art(want)}${hiddenWord(playing ? "Pause" : "Play")}`;
      toggle.setAttribute("aria-label", playing ? "Pause" : "Play");
    };
    render();
    new MutationObserver(render).observe(toggle, { attributes: true, attributeFilter: ["aria-pressed"], childList: true });

    // The speed pop (§3.1–3.2): the Stepping Stones live only
    // here. A tap on Play at rest opens the pop; choosing a
    // pace presses the cluster's own speed step, then its own
    // Play — the lens's one path. A tap while flowing pauses,
    // as the live build rules, and the flash names the pause.
    const speedBtns = $$("[data-live-speed]", wrap);
    const glyphFor = (ms) => (ms === "1400" ? "slow" : ms === "280" ? "fast" : "steady");
    for (const b of speedBtns) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "sphere-symbols-pop-row";
      row.innerHTML = `${art(glyphFor(b.dataset.liveSpeed))}<span>${b.textContent.trim()}</span>`;
      row.setAttribute("aria-label", `${b.textContent.trim()} — set the flow's pace`);
      const syncRow = () => row.classList.toggle("is-chosen", b.getAttribute("aria-pressed") === "true");
      syncRow();
      new MutationObserver(syncRow).observe(b, { attributes: true, attributeFilter: ["aria-pressed"] });
      row.addEventListener("click", () => {
        sys.flash(b.textContent.trim(), toggle);
        b.click();
        if (toggle.getAttribute("aria-pressed") !== "true") toggle.click();
        sys.closePop();
      });
      sys.popEl.appendChild(row);
    }
    wrap.addEventListener("click", (event) => {
      if (!event.target.closest("[data-live-play-toggle]")) return;
      const playing = toggle.getAttribute("aria-pressed") === "true";
      if (playing) {
        sys.flash("Pause — the day stands where you left it", toggle);
      } else {
        // Stop the lens press this once: the pop chooses first.
        event.stopPropagation();
        event.preventDefault();
        sys.flash("Play", toggle);
        sys.openPop(toggle);
      }
    }, true);
  }

  function dressGames(wrap) {
    const toggle = $(".sphere-play-bar-toggle", wrap);
    if (toggle && !toggle.dataset.symGlyph) {
      toggle.dataset.symGlyph = "games";
      toggle.innerHTML = `${art("games")}${hiddenWord("Games")}`;
      toggle.setAttribute("aria-label", "Games");
      toggle.addEventListener("pointerdown", () => {
        const sys = wrap.__sphereSymbols;
        sys?.flash("Games", toggle);
      });
    }
    const doorGlyphs = [["[data-play-bar-hunt]", "find"], ["[data-play-bar-echo]", "echo"], ["[data-play-bar-arm]", "turning"], ["[data-play-bar-catch]", "turning"]];
    for (const [sel, key] of doorGlyphs) {
      const btn = $(sel, wrap);
      if (btn && !btn.dataset.symGlyph) {
        btn.dataset.symGlyph = key;
        btn.insertAdjacentHTML("afterbegin", art(key));
      }
    }
  }

  /* The Echo stones (§6.3): the numbered squares retire. Each
   * stone carries its note's step-mark — its place in the
   * motif's climb, drawn as a staircase with its own step lit. */
  function stepMark(index) {
    const ticks = [0, 1, 2, 3].map((i) => {
      const x = 5 + i * 6.5;
      const y = 21 - i * 4.5;
      return `<path d="M${x} 24 V${y}" stroke="#d8a45b" stroke-opacity="${i === index ? "1" : "0.4"}" stroke-width="2.2" stroke-linecap="round"/>${i === index ? `<circle cx="${x}" cy="${y - 2.6}" r="2.7" fill="#f0ab2e"/>` : ""}`;
    }).join("");
    return `<svg viewBox="0 0 32 28" aria-hidden="true">${ticks}</svg>`;
  }
  function dressPads(root) {
    $$(".sphere-play-pad", root).forEach((pad, i) => {
      if (pad.dataset.symStone) return;
      pad.dataset.symStone = "1";
      pad.innerHTML = `<span class="sphere-sym-stone-mark" aria-hidden="true">${stepMark(i % 4)}</span>`;
    });
  }

  /* The Hearth (§3.4): its button takes the symbol seat. The
   * flash names it first; its standing act (entering its room)
   * stands; a held tap opens its description card. It never
   * takes the filled state and never moves. */
  function dressHearth(sys, wrap) {
    const enter = document.getElementById("hearth-centre-enter");
    if (!enter || enter.dataset.symGlyph) return;
    enter.dataset.symGlyph = "hearth";
    enter.innerHTML = `${art("hearth")}${hiddenWord("The Hearth")}`;
    enter.setAttribute("aria-label", "The Hearth");
    let holdTimer = 0;
    let suppress = false;
    enter.addEventListener("pointerdown", () => {
      sys.flash("The Hearth", enter);
      holdTimer = window.setTimeout(() => {
        suppress = true;
        const actions = [];
        const go = document.createElement("button");
        go.type = "button";
        go.className = "sphere-symbols-card-act";
        go.innerHTML = `${art("hearth")}<span>Enter the Hearth</span>`;
        go.addEventListener("click", () => { enter.click(); });
        actions.push(go);
        sys.openCard({
          title: "The Hearth",
          body: "The Hearth — the fire at the centre. It stands always, and the Sphere is run from here.",
          anchor: enter,
          actions
        });
      }, 550);
    });
    enter.addEventListener("pointerup", () => window.clearTimeout(holdTimer));
    enter.addEventListener("pointerleave", () => window.clearTimeout(holdTimer));
    wrap.addEventListener("click", (event) => {
      if (suppress && event.target.closest("#hearth-centre-enter")) {
        event.stopPropagation();
        event.preventDefault();
        suppress = false;
      }
    }, true);
  }

  /* The Moon medallion (§3.8): the disc already stands as a
   * symbol, phase-true. This gives it its tap: the flash
   * carries the Moon's own line, read live from the one lunar
   * authority's standing line — the flash and the face never
   * tell two stories. */
  function dressMoon(sys) {
    const disc = $(".sphere-sky-phase-disc");
    if (!disc || disc.dataset.symGlyph) return;
    disc.dataset.symGlyph = "moon";
    disc.addEventListener("click", () => {
      const line = $(".sphere-sky-phase-line")?.textContent?.trim() || "";
      const spoken = line ? line.replace(/^Moon:\s*/, "The Moon — ") : "The Moon";
      sys.flash(spoken, disc);
    });
  }

  /* The view tabs (§4): mark and word together — each tab
   * gains its lead mark and keeps its word beside it. */
  function dressTabs() {
    const marks = [["sphere-mode-today", "today"], ["sphere-mode-passage", "passage"], ["sphere-mode-years", "year"], ["sphere-mode-pattern", "pattern"]];
    for (const [id, key] of marks) {
      const btn = document.getElementById(id);
      if (btn && !btn.dataset.symGlyph) {
        btn.dataset.symGlyph = key;
        btn.insertAdjacentHTML("afterbegin", `<span class="sphere-sym-tab-mark" aria-hidden="true">${GLYPHS[key]}</span>`);
      }
    }
    const orrery = $(".sphere-orrery-toggle");
    if (orrery && !orrery.dataset.symGlyph) {
      orrery.dataset.symGlyph = "planetsRoads";
      orrery.insertAdjacentHTML("afterbegin", `<span class="sphere-sym-tab-mark" aria-hidden="true">${GLYPHS.planetsRoads}</span>`);
    }
  }

  function boot(attempt) {
    const wrap = $(".sphere-canvas-wrap");
    if (!wrap) {
      if (attempt < 40) window.setTimeout(() => boot(attempt + 1), 150);
      return;
    }
    let sys = wrap.__sphereSymbols || null;
    if (!sys) {
      const built = build(wrap);
      if (!built) return;
      sys = { layer: built.layer, flash: built.flash, openPop: built.openPop, closePop: built.closePop, popEl: built.popEl, openCard: built.openCard };
      wrap.__sphereSymbols = sys;
      if ($(".sphere-play-bar", wrap)) wrap.querySelector(".sphere-play-bar").classList.add("sphere-symbols-on");
    }
    dressPlay(sys, wrap);
    dressGames(wrap);
    dressPads(document);
    dressHearth(sys, wrap);
    dressMoon(sys);
    dressTabs();
    // Late seats arrive on their own clocks (the Hearth's
    // button, the Orrery toggle, the Moon disc, the Echo
    // stones): a quiet watch that only ever dresses, never
    // drives a frame.
    if (!boot._watched) {
      boot._watched = true;
      new MutationObserver(() => {
        const w = $(".sphere-canvas-wrap");
        const s = w?.__sphereSymbols;
        if (!w || !s) return;
        // Cheap gate: nothing to do unless an undressed piece
        // actually stands in the document.
        if (!document.querySelector(".sphere-play-pad:not([data-sym-stone]), #hearth-centre-enter:not([data-sym-glyph]), .sphere-orrery-toggle:not([data-sym-glyph]), .sphere-sky-phase-disc:not([data-sym-glyph]), [data-live-play-toggle]:not([data-sym-dressed])")) return;
        dressPlay(s, w);
        dressGames(w);
        dressPads(document);
        dressHearth(s, w);
        dressMoon(s);
        dressTabs();
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  window.SphereSymbols = Object.freeze({ VERSION });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => boot(0));
  else boot(0);
})();
