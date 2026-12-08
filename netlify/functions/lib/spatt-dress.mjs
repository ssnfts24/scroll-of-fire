"use strict";
/*
 * The dress data for hosted shops, mirrored (Dec 7, 2026).
 *
 * ONE WARDROBE, THREE FACES (Aaron's ruling, Dec 7, 2026):
 * the same named families dress the hosted page, the app's
 * own surfaces, and the QR price cards, so a shop wears one
 * face everywhere, and the wardrobe and the QR dress set are
 * ONE design source, not two.
 *
 * The colorways and wardrobe families mirror the SPATT
 * app's page (COLORWAYS and WARDROBE in the app's
 * index.html). The QR dress roster below no longer mirrors
 * the app's old set: Aaron ruled (Dec 8, 2026) that Codex
 * Pay's thirteen styles are the ONE roster and SPATT
 * conforms, so this roster stands as the shared engine's
 * roster (qr-dress.js, carried byte for byte by both apps),
 * and the app took up the same thirteen in v10.2. The mirror
 * carries each dress's id, name, and meaning only; the
 * geometry itself lives in the engine and is never copied
 * here. This mirror names its source and its duty on its
 * face: when a roster changes, this file is reconciled to
 * it, in one place, and the gate below reads only from here.
 *
 * THE LINE IS LAW: no freeform styling anywhere. A family,
 * a colorway, or a dress stands on a hosted page only
 * because this roster holds it; a seller-typed color, font,
 * or code is never read.
 */

export const COLORWAYS = [
  { id: "blackgold", name: "Black and Gold", bg: "#0a0a0a", card: "#171410", card2: "#201b14", accent: "#c9a24b", accentInk: "#171204", text: "#f5efe2", muted: "#b8ab90", line: "#3a3222" },
  { id: "forest", name: "Forest and Cream", bg: "#0e2117", card: "#173324", card2: "#1e4230", accent: "#e3c878", accentInk: "#1d1503", text: "#f2f0e2", muted: "#a9bfa8", line: "#33543d" },
  { id: "deepsea", name: "Deep Sea and Silver", bg: "#0a1c2c", card: "#122a3f", card2: "#183650", accent: "#c3d3de", accentInk: "#0d1a24", text: "#eef4f8", muted: "#9db4c4", line: "#2c4a61" },
  { id: "plum", name: "Plum and Rose", bg: "#22101f", card: "#33182e", card2: "#42203c", accent: "#e6a9bc", accentInk: "#2a0f1e", text: "#f8edf1", muted: "#c4a3b6", line: "#57304e" },
  { id: "sky", name: "Sky and Sand", bg: "#17333f", card: "#21434f", card2: "#2a5261", accent: "#ecd096", accentInk: "#241a05", text: "#f5f2e7", muted: "#b3c4bd", line: "#3d6472" },
];

/* The wardrobe families: each a complete dress (colors,
   banner art, lettering, border tracery), drawn by the
   house, each named with its meaning in one line. */
export const WARDROBE = [
  { id: "ringed", name: "Ringed", meaning: "A ring around everything: the shop's mark, worn plainly and whole.", colorway: "blackgold", banner: "ring", border: "ring", dress: "ringed-eye", font: "Georgia, 'Times New Roman', serif", fontName: "the house serif", accents: ["#c9a24b", "#e8dcc0", "#b98a1e", "#d97742"] },
  { id: "hearth", name: "Hearth", meaning: "The fire at the centre of the house: warm ground, flames at the border.", colorway: "blackgold", banner: "flame", border: "flame", dress: "hearth-fire", font: "Palatino, 'Palatino Linotype', Georgia, serif", fontName: "the palatino hand", accents: ["#e07840", "#e3c878", "#c9a24b", "#e6a9bc"] },
  { id: "thirteen-moons", name: "Thirteen Moons", meaning: "The year the house keeps: thirteen moons over the shop, one for each Moon.", colorway: "deepsea", banner: "moons", border: "moons", dress: "moons-arc", font: "'Trebuchet MS', Verdana, sans-serif", fontName: "the clear hand", accents: ["#c3d3de", "#ecd096", "#9fd8e8", "#e3c878"] },
  { id: "seed-flower", name: "Seed and Flower", meaning: "The seed inside the flower: overlapping circles, the oldest geometry the house draws.", colorway: "forest", banner: "flower", border: "flower", dress: "flower-road", font: "Georgia, 'Times New Roman', serif", fontName: "the house serif", accents: ["#e3c878", "#c9e8b0", "#e6a9bc", "#f2f0e2"] },
  { id: "the-gate", name: "The Gate", meaning: "Two posts and a road between them: the gate a buyer passes through.", colorway: "sky", banner: "gate", border: "gate", dress: "the-gate", font: "Verdana, Geneva, sans-serif", fontName: "the plain hand", accents: ["#ecd096", "#c3d3de", "#e8b4b8", "#f5f2e7"] },
  { id: "the-wave", name: "The Wave", meaning: "Water under everything: a wave along the border, the road that carries.", colorway: "deepsea", banner: "wave", border: "wave", dress: "river-wave", font: "'Segoe UI', Tahoma, sans-serif", fontName: "the open hand", accents: ["#9fd8e8", "#c3d3de", "#ecd096", "#b0e8d8"] },
];

/* The QR dress roster: the one roster of thirteen, from
   the shared engine (qr-dress.js) — id, name, and meaning
   only; the geometry lives in the engine. A family's
   `dress` names its style here. The twelve dresses SPATT
   wore through v10.1 retired on Aaron's ruling (Dec 8,
   2026); a kept style from the old set is carried onto this
   roster by the app's migration, never read here. */
export const DRESS_STYLES = [
  { id: "plain-keeper", name: "The Plain Keeper", meaning: "Nothing around it: the code, whole and quiet." },
  { id: "ringed-eye", name: "The Ringed Eye", meaning: "A ring around the code, and the eye at its heart." },
  { id: "moons-arc", name: "The Moons' Arc", meaning: "Thirteen moons in an arc over the code: the year the house keeps." },
  { id: "seed-of-life", name: "The Seed of Life", meaning: "Six circles around one: the seed inside the flower, the oldest geometry the house draws." },
  { id: "flower-road", name: "The Flower Road", meaning: "The flower geometry carried at the corners of the road." },
  { id: "hearth-fire", name: "The Hearth Fire", meaning: "Flames at the corners: the fire at the centre of the house." },
  { id: "the-gate", name: "The Gate", meaning: "Two posts standing at the sides: the gate a buyer passes through to pay." },
  { id: "standing-stone", name: "The Standing Stone", meaning: "A plain square frame, standing like a stone at the road's edge." },
  { id: "river-wave", name: "The River Wave", meaning: "A wave along the foot: water under the code, the road that carries it." },
  { id: "moss-ring", name: "The Moss Ring", meaning: "Concentric rings in moss green: the quiet ring, with nothing at its centre." },
  { id: "ember-dots", name: "The Ember Dots", meaning: "A line of embers along the border, and the flame at the centre." },
  { id: "star-motes", name: "The Star Motes", meaning: "Stars scattered at the border, and one star at the centre." },
  { id: "deep-mirror", name: "The Deep Mirror", meaning: "Rings within rings in deep blue, and the eye at the centre: the mirror that remembers." },
];

export function colorwayById(id) {
  return COLORWAYS.find((c) => c.id === id) || null;
}
export function wardrobeById(id) {
  return WARDROBE.find((f) => f.id === id) || null;
}
export function dressById(id) {
  return DRESS_STYLES.find((d) => d.id === id) || null;
}

/* The palette a hosted page's house frame and share card
   wear: the wardrobe family's ground first, the seller's
   accent from the family's proven set over it; no family,
   and the shop's own colorway stands; neither, and the
   house's Black and Gold stands as the floor. An accent
   outside the family's proven set is never read. */
export function paletteFor(keeping) {
  const k = keeping || {};
  const fam = k.wardrobe ? wardrobeById(k.wardrobe) : null;
  let base = fam ? colorwayById(fam.colorway) : (k.colorway ? colorwayById(k.colorway) : null);
  if (!base) base = COLORWAYS[0];
  const pal = { ...base };
  if (fam && k.accent && fam.accents.includes(k.accent)) pal.accent = k.accent;
  return { palette: pal, family: fam };
}
