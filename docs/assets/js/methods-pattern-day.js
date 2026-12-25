/* Methods — the date-to-Pattern-Day converter.
 *
 * The Methods page explains how a civil date becomes a Pattern Day and
 * already loads the canonical PatternCalendar stack for its other work.
 * This module gives that explanation its working form: a visitor picks a
 * civil date and the page runs the very count it describes — the same
 * PatternCalendar.fromCivilDate engine every surface reads, sunset
 * boundary, the visitor's own timezone — and prints the day's place.
 * No private calendar math lives here; if the engine is absent the
 * control stays silent rather than guessing.
 */
(() => {
  "use strict";

  const input = document.getElementById("meth-date");
  const button = document.getElementById("meth-convert");
  const out = document.getElementById("meth-result");
  if (!input || !button || !out) return;

  function visitorTimeZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch (error) {
      return "UTC";
    }
  }

  function civilLabel(iso) {
    const parts = String(iso || "").split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];
    return `${months[parts[1] - 1]} ${parts[2]}, ${parts[0]}`;
  }

  function convert() {
    const value = input.value;
    if (!value) {
      out.textContent = "Pick a date and the count runs here.";
      return;
    }
    if (
      !window.PatternCalendar ||
      typeof window.PatternCalendar.fromCivilDate !== "function"
    ) {
      out.textContent = "The calendar engine has not loaded on this page.";
      return;
    }
    // Noon UTC keeps the picked civil day whole in any visitor timezone;
    // the sunset boundary is then applied by the engine itself.
    const summary = window.PatternCalendar.fromCivilDate({
      date: new Date(`${value}T12:00:00Z`),
      timeZone: visitorTimeZone(),
      boundaryMode: "sunset"
    });
    if (!summary) {
      out.textContent = "That date stands outside the calendar's count.";
      return;
    }
    const label = civilLabel(value);
    if (summary.isDayOutOfTime || summary.isDeepTimeDay) {
      out.textContent =
        `${label} stands outside the count: ${summary.moonName}, ` +
        "which belongs to no moon and no week.";
      return;
    }
    out.textContent =
      `${label} is Pattern Day ${summary.dayOfPatternYear} — ` +
      `Moon ${summary.moon}, ${summary.moonName}, Day ${summary.day}, ` +
      `week ${summary.weekOfMoon} of the moon, Pattern Year ${summary.patternYear}.`;
  }

  button.addEventListener("click", convert);
  input.addEventListener("change", convert);
  input.addEventListener("input", convert);

  // Stand alive on arrival: today's own date is already in the box.
  if (!input.value) {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    input.value = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }
  convert();
})();
