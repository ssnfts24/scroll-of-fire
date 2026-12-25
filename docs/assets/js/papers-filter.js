/* Papers — find a paper in the room.
 *
 * The papers room carries the whole set as cards on one long page.
 * This module gives the room its working form: a visitor types a word
 * and the cards narrow to the papers that carry it, with the count
 * spoken aloud and any room heading whose papers have all narrowed
 * away stepping aside with them. Clearing the box restores the room
 * whole. Filtering is presentational only — every card stays in the
 * page, its seal and its links untouched.
 */
(() => {
  "use strict";

  const input = document.getElementById("papers-search");
  const count = document.getElementById("papers-count");
  const empty = document.getElementById("papers-empty");
  if (!input || !count) return;

  const cards = Array.from(document.querySelectorAll(".paper"));
  if (!cards.length) return;

  // Group the room's headings with the cards that follow each one, in
  // document order, so a heading never stands over an emptied room.
  const container = cards[0].parentElement;
  const groups = [];
  if (container) {
    let current = null;
    Array.from(container.children).forEach((el) => {
      if (el.tagName === "H2") {
        current = { heading: el, cards: [] };
        groups.push(current);
      } else if (el.classList && el.classList.contains("paper")) {
        if (!current) {
          current = { heading: null, cards: [] };
          groups.push(current);
        }
        current.cards.push(el);
      }
    });
  }

  const normalize = (value) =>
    String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

  function apply() {
    const query = normalize(input.value);
    let visible = 0;
    cards.forEach((card) => {
      const show = !query || normalize(card.textContent).includes(query);
      card.hidden = !show;
      if (show) visible += 1;
    });
    groups.forEach((group) => {
      if (!group.heading || !group.cards.length) return;
      group.heading.hidden = !group.cards.some((card) => !card.hidden);
    });
    count.textContent = query
      ? `${visible} of ${cards.length} papers stand under that word.`
      : `All ${cards.length} papers stand in the room.`;
    if (empty) empty.hidden = visible !== 0;
  }

  input.addEventListener("input", apply);
  apply();
})();
