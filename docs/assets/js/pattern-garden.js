/**
 * The Pattern Garden — the Garden (garden.html)
 *
 * Aaron's design (Nov 20, 2026): Shroom Search is remade entirely —
 * mushrooms out — for a game that goes with the site. The Pattern
 * Garden is keyed to the two real systems it stands between:
 *
 *   1. Thirteen beds, one per Moon. The Pattern Calendar keys WHEN
 *      a bed is open: Moon 1's bed opens at the Year Gate (April 17)
 *      and each Moon's bed is the open one for that Moon's 28 days.
 *      Every coordinate is read from PatternCalendar, the canonical
 *      converter — never hand-computed.
 *   2. The farm data keys WHAT goes in a bed. Planting choices come
 *      from the site's Western Washington farm datasets
 *      (farm-western-wa.json, farm-homestead-western-wa.json):
 *      a crop is offered for a Moon when one of its real planting
 *      windows — counted from the county's last spring frost, or
 *      the fall chart's own month-days — overlaps that Moon's real
 *      dates, and the offer names its window and its sources. Moon
 *      lines are never passed off as farm facts: the calendar says
 *      when the bed is open; the farm record says what belongs in
 *      the ground. The ground is the keeper's own county: the farm
 *      dataset carries all thirty-nine Washington counties, each
 *      anchored on its real frost record and labeled published or
 *      computed in its provenance, never one dressed as the other.
 *      The keeper's county is remembered on their device, and every
 *      planting record carries the county it was planted under, so
 *      changing ground never rewrites a planting already in the
 *      ground.
 *   3. Tending is witnessing. A planting grows on the days its
 *      keeper keeps — days the keeper's own Life Atlas record
 *      holds, counted inside the planting's Moon — and the bed's
 *      own Witness act is one of those kept days. Growth follows
 *      the Moon's real 28 days; there are no timers divorced from
 *      the calendar and nothing grows while nothing is kept.
 *   4. Harvest at the Moon's turn — graded, kindly. When the Moon
 *      turns, the planting's witnessed days name what happened:
 *      0 — it slept; 1–6 — it was tended, and goes to seed with
 *      its seed gathered back (next year that crop heads the same
 *      bed's table, from the keeper's own seed); 7–13 — kept,
 *      harvested into a keepsake in the Life Atlas; 14 or more —
 *      flourished, and its keepsake carries the grade. The harvest
 *      line itself never moved: seven, Aaron's ruling. And the
 *      harvest WAITS: a Ready planting from a past year stands at
 *      the garden's head as a waiting harvest until the keeper's
 *      hand gathers it — nothing earned quietly evaporates, and
 *      nothing is ever gathered in the keeper's absence.
 *   5. A planting returns — and the return waits too. When the
 *      same Moon comes round the next year, a keepsake from that
 *      Moon's bed returns to its keeper: a return record joins
 *      the keepsake in the Atlas. An unwelcomed return stays
 *      offered at the garden's head until it is welcomed, this
 *      Moon, next Moon, next year.
 *   6. The Still Bed (Nov 23, 2026 — the play redesign's Ask 3,
 *      approved by Aaron with its fence). At the garden's foot
 *      stands a fourteenth place, not numbered among the
 *      thirteen, open only on the still days — the Day Out of
 *      Time, and the Deep Time Day beside it in a long year —
 *      and on no other day. There the keeper may lay one
 *      keepsake of the year now ending down in the still ground
 *      (a garden-still record naming the keepsake; the
 *      keepsake's own record is never edited). It does not grow,
 *      is not witnessed, cannot be harvested, and is never lost;
 *      at the next still day, a full year on, it is found and
 *      its return is written beside it, and the garden's head
 *      carries the year's reading — thirteen beds, one line
 *      each: kept, flourished, tended, slept, rested. The fence:
 *      the still record can hold only the keeper's own earned
 *      keepsake. Nothing else in the garden — no planting, no
 *      quest, no find — ever points at this bed.
 *   7. The keeper's Spark helps: it can find a seed of the season —
 *      a crop the farm data plants in the open Moon — as part of
 *      the hidden-finds layer. Early finds come readily; later
 *      ones are rarer, by a rule computed from the keeper's own
 *      record and the day, on this device only.
 *   8. The garden teaches (Aaron, Nov 20, 2026: "if the garden's
 *      advantage is to teach people how and what to plant then it
 *      needs a ton more information"). Every crop carries a full
 *      growing guide (farm-garden-teaching.json): depth, spacing,
 *      germination, method, sun, soil, water, companions, harvest,
 *      storage, and the troubles this region meets — every field
 *      sourced, and an unsourced field left out rather than
 *      filled from habit. The guide's dates are derived at render
 *      time from the keeper's chosen county record (the same
 *      cropWindows reading the offers use), so a guide and an
 *      offer can never disagree, changing county re-derives the
 *      guide, and no planting already written is ever rewritten.
 *      The separation stands on the guide's face: the Moon opens
 *      the bed; the farm record sets the dates.
 *
 * RECORD SAFETY (standing law): this module keeps to its own
 * records. It never writes, edits, or deletes a record of the old
 * garden's subtypes ("garden-tend", "garden-tier", "garden-pass"),
 * and its own records ride the schema's type + subtype extension
 * path under their own names: "garden-planting", "garden-witness",
 * "garden-seed", "garden-return", and the keepsake, type
 * "artifact" / subtype "garden-keepsake". The old garden's passes
 * are not read, counted, or shown here: Aaron removed the Shroom
 * Search passes legacy entirely (Nov 20, 2026), and this garden
 * keeps no window onto it.
 *
 * The pure functions (moonSpan, cropWindows, plantableForSpan,
 * foldGarden, seedFindFor, the record builders) carry no DOM or
 * storage dependency and are unit-tested in
 * tests/pattern-garden.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexPatternGarden = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "pattern-garden/1.2.0";

    const RECORD_TAG = "pattern-garden";
    const PLANT_SUBTYPE = "garden-planting";
    const WITNESS_SUBTYPE = "garden-witness";
    const SEED_SUBTYPE = "garden-seed";
    const RETURN_SUBTYPE = "garden-return";
    const STILL_SUBTYPE = "garden-still";
    const KEEPSAKE_SUBTYPE = "garden-keepsake";
    const KEEPSAKE_TYPE = "artifact";
    const EVENT_TYPE = "event";

    /* Growth stages by witnessed (kept) days inside the Moon. */
    const STAGES = Object.freeze([
      Object.freeze({ name: "Seed", glyph: "·", at: 0 }),
      Object.freeze({ name: "Sprout", glyph: "⌒", at: 1 }),
      Object.freeze({ name: "Leafing", glyph: "❧", at: 3 }),
      Object.freeze({ name: "Flowering", glyph: "✿", at: 5 }),
      Object.freeze({ name: "Ready", glyph: "❦", at: 7 })
    ]);
    const HARVEST_WITNESS_MIN = 7;

    /* The turn's grades (Nov 23, 2026 — the play redesign's
     * grading, Aaron's go-ahead): the harvest line stays 7, and
     * what happened below and above it is named honestly, in kind
     * words, with nothing counted against the keeper. A tended planting's
     * seed is gathered back; a flourished keepsake carries its
     * count with honour. */
    const GRADE_FLOURISH_MIN = 14;
    const GRADES = Object.freeze(["slept", "tended", "kept", "flourished"]);

    function gradeFor(witnessedDays) {
      const value = Math.max(0, Math.floor(Number(witnessedDays) || 0));
      if (value <= 0) return "slept";
      if (value < HARVEST_WITNESS_MIN) return "tended";
      if (value < GRADE_FLOURISH_MIN) return "kept";
      return "flourished";
    }

    /* The one record layer: record cleaning, the temporal shape,
     * repository resolution, and change notices live in
     * life-atlas/record-helpers.js (CodexRecordHelpers) — one shared
     * module for every door. Do not re-define them here. */
    const RecordHelpers =
      (typeof globalThis !== "undefined" ? globalThis.CodexRecordHelpers : null) ||
      (typeof module === "object" && module.exports
        ? (() => {
            try {
              return require("./life-atlas/record-helpers.js");
            } catch {
              return null;
            }
          })()
        : null);

    if (!RecordHelpers) {
      throw new Error(
        "CodexRecordHelpers is required — load life-atlas/record-helpers.js first."
      );
    }

    const cleanText = RecordHelpers.cleanText;
    const finiteOrNull = RecordHelpers.finiteOrNull;
    const temporalFromConversion = RecordHelpers.temporalFromConversion;
    const notifyRecordsChanged = RecordHelpers.notifyRecordsChanged;
    const resolveRepository = RecordHelpers.createRepositoryResolver();

    /* --------------------------- dates --------------------------- */

    const DAY_MS = 86400000;

    function isoOf(date) {
      return date.toISOString().slice(0, 10);
    }

    function addDaysISO(iso, days) {
      const d = new Date(`${iso}T12:00:00Z`);
      if (Number.isNaN(d.getTime())) return null;
      return isoOf(new Date(d.getTime() + days * DAY_MS));
    }

    function monthDayInYear(monthDay, year) {
      const m = /^(\d{2})-(\d{2})$/.exec(String(monthDay || ""));
      if (!m) return null;
      return isoOf(new Date(Date.UTC(year, Number(m[1]) - 1, Number(m[2]), 12)));
    }

    /* --------------------- the calendar's key -------------------- */

    /* One Moon's real dates in one Pattern year. The anchor is
     * April 17 of the anchor civil year (PatternCalendar's epoch);
     * Moon m runs 28 days from anchor + (m-1)*28. This is the same
     * fixed-epoch arithmetic PatternCalendar itself converts with —
     * stated here once so the garden's spans and the calendar's
     * coordinates can be tested against each other. */
    function moonSpan(anchorYear, moon) {
      const m = Math.floor(Number(moon) || 0);
      if (!anchorYear || m < 1 || m > 13) return null;
      const anchor = isoOf(new Date(Date.UTC(anchorYear, 3, 17, 12)));
      const start = addDaysISO(anchor, (m - 1) * 28);
      const end = addDaysISO(start, 27);
      return { anchorYear, moon: m, start, end };
    }

    function bedIdFor(moon) {
      return `moon-${moon}`;
    }

    /* Days of the Moon that remain, counted inclusively from a
     * civil date inside the span to the span's end — the number
     * the plant button speaks, so a late planting is never a
     * trap: the arithmetic stands on the button before the tap.
     * Outside the span there is nothing to count: null. */
    function daysRemainingInMoon(span, civilDate) {
      if (!span || !civilDate) return null;
      if (civilDate < span.start || civilDate > span.end) return null;
      const ms = Date.parse(`${span.end}T12:00:00Z`) - Date.parse(`${civilDate}T12:00:00Z`);
      if (!Number.isFinite(ms)) return null;
      return Math.round(ms / DAY_MS) + 1;
    }

    /* Is `today` (a temporal summary: { patternYear (anchor civil
     * year), moon, outsideDay }) past the given Moon of the given
     * anchor year? The Moon's turn is the boundary: the Day Out of
     * Time stands past Moon 13. */
    function isPastMoon(today, anchorYear, moon) {
      if (!today) return false;
      if (today.patternYear > anchorYear) return true;
      if (today.patternYear < anchorYear) return false;
      if (today.outsideDay) return true;
      return (today.moon || 0) > moon;
    }

    function isCurrentMoon(today, anchorYear, moon) {
      return Boolean(
        today &&
        today.patternYear === anchorYear &&
        !today.outsideDay &&
        today.moon === moon
      );
    }

    /* ----------------------- the farm's key ---------------------- */

    /* A crop's real planting windows in one civil year, from the
     * farm dataset's own fields — the same reading the Sphere's
     * farm layer gives them: spring windows counted in weeks from
     * the county's average last spring frost; fall windows in the
     * extension chart's own month-days. A window with no sourced
     * value is left out, never guessed. */
    function cropWindows(crop, location, year) {
      if (!crop || !location || !year) return [];
      const out = [];
      const lsf = monthDayInYear(location.lastSpringFrost, year);
      const push = (kind, start, end, sources) => {
        if (start && end && start <= end) {
          out.push({ kind, start, end, sources: Array.isArray(sources) ? sources : [] });
        }
      };
      if (crop.indoorStart && Array.isArray(crop.indoorStart.weeksBeforeLastFrost) && lsf) {
        const [lo, hi] = crop.indoorStart.weeksBeforeLastFrost;
        push("indoor", addDaysISO(lsf, -hi * 7), addDaysISO(lsf, -lo * 7), crop.indoorStart.sources);
      }
      if (crop.transplant && lsf) {
        if (Array.isArray(crop.transplant.weeksFromLastFrost)) {
          const [lo, hi] = crop.transplant.weeksFromLastFrost;
          push("transplant", addDaysISO(lsf, lo * 7), addDaysISO(lsf, hi * 7), crop.transplant.sources);
        } else if (crop.transplant.fixed) {
          push(
            "transplant",
            monthDayInYear(crop.transplant.fixed.start, year),
            monthDayInYear(crop.transplant.fixed.end, year),
            crop.transplant.sources
          );
        }
      }
      if (crop.directSow && Array.isArray(crop.directSow.weeksFromLastFrost) && lsf) {
        const [lo, hi] = crop.directSow.weeksFromLastFrost;
        push("sow", addDaysISO(lsf, lo * 7), addDaysISO(lsf, hi * 7), crop.directSow.sources);
      }
      if (crop.fall && crop.fall.startMonthDay && crop.fall.endMonthDay) {
        push(
          "fall",
          monthDayInYear(crop.fall.startMonthDay, year),
          monthDayInYear(crop.fall.endMonthDay, year),
          crop.fall.sources
        );
      }
      return out;
    }

    const METHOD_LABELS = Object.freeze({
      indoor: "Start indoors",
      transplant: "Transplant out",
      sow: "Direct sow",
      fall: "Sow for fall"
    });

    /* What belongs in the ground during one Moon's span: every
     * crop with a real window overlapping the span, in either of
     * the civil years the span touches. Each offer carries its
     * window and its sources — the farm record speaks, the Moon
     * only says the bed is open. */
    function plantableForSpan(crops, location, span) {
      if (!Array.isArray(crops) || !location || !span) return [];
      const years = [...new Set([Number(span.start.slice(0, 4)), Number(span.end.slice(0, 4))])];
      const out = [];
      for (const crop of crops) {
        for (const year of years) {
          for (const w of cropWindows(crop, location, year)) {
            if (w.start <= span.end && w.end >= span.start) {
              out.push({
                cropId: crop.id,
                name: crop.name,
                method: w.kind,
                methodLabel: METHOD_LABELS[w.kind] || w.kind,
                windowStart: w.start,
                windowEnd: w.end,
                sources: w.sources,
                frostClass: crop.frostClass || null
              });
            }
          }
        }
      }
      return out.sort((a, b) => a.name.localeCompare(b.name) || a.method.localeCompare(b.method));
    }

    /* ------------------- the teaching layer --------------------- */

    const MONTH_NAMES = Object.freeze([
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ]);

    /* "2026-04-22" → "April 22". Display only; the ISO date is
     * always the value carried. */
    function longDate(iso) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
      if (!m) return String(iso || "");
      return `${MONTH_NAMES[Number(m[2]) - 1]} ${Number(m[3])}`;
    }

    /* The guide's "when", derived from the county record alone:
     * the same cropWindows reading the bed offers use, so a guide
     * and an offer can never disagree, plus the county's own frost
     * anchors the dates were counted from — named on the guide's
     * face, so a keeper can see which county dates were used.
     * Nothing here comes from the calendar: the Moon opens the
     * bed; these dates are the farm record's. */
    function guideWhenLines(crop, location, year) {
      if (!crop || !location || !year) return null;
      const lines = cropWindows(crop, location, year).map(w => ({
        method: w.kind,
        methodLabel: METHOD_LABELS[w.kind] || w.kind,
        start: w.start,
        end: w.end,
        sources: w.sources
      }));
      let indoorLead = null;
      if (crop.indoorStart && Array.isArray(crop.indoorStart.weeksBeforeLastFrost)) {
        const [lo, hi] = crop.indoorStart.weeksBeforeLastFrost;
        indoorLead = { weeksMin: lo, weeksMax: hi, sources: crop.indoorStart.sources || [] };
      }
      return {
        county: location.county || null,
        station: location.station || null,
        anchor: location.anchor || null,
        year,
        lastSpringFrost: monthDayInYear(location.lastSpringFrost, year),
        safeLastSpringFrost: monthDayInYear(location.safeLastSpringFrost, year),
        firstFallFrost: monthDayInYear(location.firstFallFrost, year),
        safeFirstFallFrost: monthDayInYear(location.safeFirstFallFrost, year),
        indoorLead,
        fallText: crop.fall && crop.fall.text ? crop.fall.text : null,
        lines
      };
    }

    /* Which year's dates a guide should speak in: the current
     * year while any of the crop's windows is still ahead; once
     * every window has closed, the coming year — a guide read in
     * November teaches next spring's planting, and says which
     * year it means. */
    function guideYearFor(crop, location, todayISO) {
      const year = Number(String(todayISO || "").slice(0, 4));
      if (!crop || !location || !year) return year || null;
      const when = guideWhenLines(crop, location, year);
      if (!when || !when.lines.length) return year;
      const lastEnd = when.lines.map(l => l.end).sort().pop();
      return lastEnd && lastEnd < todayISO ? year + 1 : year;
    }

    /* The keeper's ground. The county is a choice, remembered on
     * the keeper's device, and stamped on every planting; the
     * default is Lewis County, the garden's home ground, so an
     * existing keeper's garden reads exactly as it always did. */
    const DEFAULT_COUNTY_ID = "lewis";
    const COUNTY_STORAGE_KEY = "sof.pattern-garden.county.v1";

    function resolveCountyId(locations, requested) {
      const list = Array.isArray(locations) ? locations : [];
      if (!list.length) return null;
      if (requested && list.some(l => l && l.id === requested)) return requested;
      if (list.some(l => l && l.id === DEFAULT_COUNTY_ID)) return DEFAULT_COUNTY_ID;
      return list[0].id || null;
    }

    /* --------------------------- records -------------------------- */

    function gardenPayload(record) {
      return record?.payload?.patternGarden || null;
    }

    function isPatternRecord(record, subtype = null) {
      if (!record || typeof record !== "object") return false;
      if (subtype && record.subtype !== subtype) return false;
      return Boolean(
        gardenPayload(record) ||
        (Array.isArray(record.tags) && record.tags.includes(RECORD_TAG))
      );
    }

    function recordInstant(record) {
      return record?.temporal?.instant || record?.createdAt || record?.temporal?.civilDate || "";
    }

    function byInstant(a, b) {
      const left = String(recordInstant(a));
      const right = String(recordInstant(b));
      if (left < right) return -1;
      if (left > right) return 1;
      return String(a?.id || "").localeCompare(String(b?.id || ""));
    }

    /* ---------------------------- fold ---------------------------- */

    function stageFor(witnessedDays) {
      const value = Math.max(0, Math.floor(Number(witnessedDays) || 0));
      let stage = STAGES[0];
      for (const s of STAGES) if (value >= s.at) stage = s;
      return stage;
    }

    /* How a planting began, in one word the record keeps: a
     * seed the Spark found, a seed gathered back from the
     * keeper's own tended planting, or a plain choice from the
     * bed's table. Payload v2 names it directly; v1 records read
     * it back from the fields they already carry. */
    function provenanceOf(p) {
      if (!p) return "chosen";
      if (p.provenance) return p.provenance;
      if (p.seedBackPlantingId) return "gathered";
      if (p.foundSeed) return "found";
      return "chosen";
    }

    /* A keepsake's grade: payload v2 carries it; a v1 keepsake
     * reads it from the witnessed count it already holds. */
    function keepsakeGradeOf(p) {
      if (!p) return null;
      if (p.grade) return p.grade;
      const days = finiteOrNull(p.witnessedDays);
      if (days == null) return null;
      return days >= GRADE_FLOURISH_MIN ? "flourished" : "kept";
    }

    /* A still day: a day outside the 364-day count — the Day
     * Out of Time, and in a long year the Deep Time Day beside
     * it. No bed is open on a still day; the garden rests with
     * the calendar, and the Still Bed — alone — opens. */
    function isStillDay(today) {
      return Boolean(today && today.outsideDay);
    }

    /* Has a laid keepsake's still return come due? What was
     * laid down in the stillness is met again in the stillness:
     * due from the still days of the year after the laying, and
     * — like everything earned in this garden — still due on
     * every day after them until its return is written.
     * laidYear is the year that was ending when the keepsake
     * was laid (the still record's anchor year). */
    function stillReturnIsDue(laidYear, today) {
      const laid = finiteOrNull(laidYear);
      const year = today ? finiteOrNull(today.patternYear) : null;
      if (laid == null || year == null) return false;
      if (year > laid + 1) return true;
      if (year === laid + 1) return isStillDay(today);
      return false;
    }

    /* Has a keepsake's return come due — its Moon come round a
     * full year on — whether or not its Moon is the open one
     * today? A return is due from the first day of its Moon in
     * the return year, and stays due: it waits to be welcomed. */
    function returnIsDue(keepsake, today) {
      if (!keepsake || !today) return false;
      const year = finiteOrNull(keepsake.anchorYear);
      const moon = finiteOrNull(keepsake.moon);
      const thisYear = finiteOrNull(today.patternYear);
      if (year == null || moon == null || thisYear == null) return false;
      const returnYear = year + 1;
      if (thisYear > returnYear) return true;
      if (thisYear < returnYear) return false;
      if (today.outsideDay) return true;
      return (finiteOrNull(today.moon) || 0) >= moon;
    }

    /**
     * Fold the garden from records alone.
     *
     * input: {
     *   records,    — every Life Atlas record on the device
     *   keptDates,  — the civil dates the keeper's record holds
     *                 (the page builds this from all records; the
     *                 garden's own witness days are unioned in here
     *                 regardless, so the fold is true even from a
     *                 partial date list)
     *   today,      — today's temporal summary { civilDate,
     *                 patternYear (anchor civil year), moon,
     *                 outsideDay }
     *   moonNames,  — the record's Moon names, index 0 = Moon 1
     * }
     *
     * The garden shown is the current Pattern year's thirteen
     * beds. A planting's witnessed days are the distinct kept
     * dates inside its Moon's span, on or after its planting day.
     * Past years fold too, because the garden's waiting lives
     * there: a past year's Ready planting is a waiting harvest,
     * a past year's tended planting holds a gathered seed for
     * its bed, and a keepsake whose return has come due and
     * stands unwelcomed is a waiting return.
     */
    function foldGarden(input = {}) {
      const records = Array.isArray(input.records) ? input.records : [];
      const today = input.today || null;
      const moonNames = Array.isArray(input.moonNames) ? input.moonNames : [];
      const anchorYear = today ? today.patternYear : null;

      const mine = records.filter(record => isPatternRecord(record));
      const plantings = mine.filter(r => r.subtype === PLANT_SUBTYPE).sort(byInstant);
      const witnesses = mine.filter(r => r.subtype === WITNESS_SUBTYPE);
      const keepsakes = mine
        .filter(r => r.subtype === KEEPSAKE_SUBTYPE)
        .sort(byInstant)
        .reverse()
        .map(record => {
          const p = gardenPayload(record) || {};
          return {
            recordId: record.id || null,
            plantingId: p.plantingId || null,
            cropId: p.cropId || null,
            cropName: p.cropName || p.cropId || "A planting",
            moon: finiteOrNull(p.moon),
            anchorYear: finiteOrNull(p.anchorYear),
            witnessedDays: finiteOrNull(p.witnessedDays),
            foundSeed: Boolean(p.foundSeed),
            seedBackPlantingId: p.seedBackPlantingId || null,
            provenance: provenanceOf(p),
            grade: keepsakeGradeOf(p),
            civilDate: record.temporal?.civilDate || null
          };
        });
      const seeds = mine
        .filter(r => r.subtype === SEED_SUBTYPE)
        .sort(byInstant)
        .map(record => {
          const p = gardenPayload(record) || {};
          return {
            recordId: record.id || null,
            cropId: p.cropId || null,
            cropName: p.cropName || p.cropId || "A seed",
            moon: finiteOrNull(p.moon),
            anchorYear: finiteOrNull(p.anchorYear),
            civilDate: record.temporal?.civilDate || null,
            /* A seed is used when a planting names it — records
             * are never edited to mark the fact. */
            used: mine.some(
              r =>
                r.subtype === PLANT_SUBTYPE &&
                (gardenPayload(r) || {}).seedId === record.id
            )
          };
        });
      const returns = mine.filter(r => r.subtype === RETURN_SUBTYPE);

      const kept = new Set(Array.isArray(input.keptDates) ? input.keptDates : []);
      for (const w of witnesses) {
        const day = w.temporal?.civilDate;
        if (day) kept.add(day);
      }

      /* Every planting, of every year, read once against its own
       * Moon's span: the beds below show this year's; the waiting
       * shelves read the rest. A planting's grade at its turn is
       * a fact of its witnessed count — computed here, spoken by
       * the page only where the turn has actually come. */
      const plantingViews = plantings.map(record => {
        const p = gardenPayload(record) || {};
        const viewYear = finiteOrNull(p.anchorYear);
        const viewMoon = finiteOrNull(p.moon);
        const span = viewYear && viewMoon ? moonSpan(viewYear, viewMoon) : null;
        const plantedDate = p.plantedCivilDate || record.temporal?.civilDate || null;
        const witnessed = new Set();
        if (span) {
          for (const day of kept) {
            if (day >= span.start && day <= span.end && (!plantedDate || day >= plantedDate)) {
              witnessed.add(day);
            }
          }
        }
        const witnessedDays = witnessed.size;
        const stage = stageFor(witnessedDays);
        return {
          recordId: record.id || null,
          cropId: p.cropId || null,
          cropName: p.cropName || p.cropId || "A planting",
          method: p.method || null,
          moon: viewMoon,
          anchorYear: viewYear,
          plantedDate,
          witnessedDays,
          stageName: stage.name,
          stageGlyph: stage.glyph,
          foundSeed: Boolean(p.foundSeed),
          seedBackPlantingId: p.seedBackPlantingId || null,
          provenance: provenanceOf(p),
          countyId: p.countyId || null,
          countyName: p.countyName || null,
          harvested: mine.some(
            r =>
              r.subtype === KEEPSAKE_SUBTYPE &&
              (gardenPayload(r) || {}).plantingId === record.id
          ),
          turnGrade: gradeFor(witnessedDays)
        };
      });

      /* Waiting harvests: past years' Ready plantings, earned at
       * their turn and never gathered. They stand at the garden's
       * head until the keeper's hand collects them — this year,
       * next year, whenever the hand comes. (This year's past
       * Moons keep their harvest on their own bed cards, as
       * before.) Oldest first: the longest-waiting at the head. */
      const waitingHarvests = plantingViews
        .filter(v =>
          v.anchorYear != null &&
          anchorYear != null &&
          v.anchorYear < anchorYear &&
          !v.harvested &&
          v.witnessedDays >= HARVEST_WITNESS_MIN
        )
        .map(v => ({ ...v, grade: v.turnGrade }));

      /* Returns that have come due, welcomed or waiting. A due
       * return rides its own bed while that bed is open; every
       * other due return waits at the garden's head. A welcomed
       * return — one a garden-return record names — offers
       * itself to no one again. */
      const returnedIds = new Set(
        returns.map(r => (gardenPayload(r) || {}).keepsakeId).filter(Boolean)
      );

      /* The Still Bed's ground: what has been laid down and not
       * yet met again. A keepsake lying in the still ground is
       * out of the Moon returns' way — its return is the still
       * one, found at the next still day and written beside it —
       * and a still return that has come due and stands
       * unwritten waits at the garden's head like every other
       * earned thing in this garden. */
      const stillLaid = mine
        .filter(r => r.subtype === STILL_SUBTYPE)
        .sort(byInstant)
        .map(record => {
          const p = gardenPayload(record) || {};
          const keepsake = keepsakes.find(k => k.recordId === p.keepsakeId) || null;
          if (!keepsake) return null;
          return {
            recordId: record.id || null,
            keepsake,
            laidYear: finiteOrNull(p.anchorYear),
            laidCivilDate: p.laidCivilDate || record.temporal?.civilDate || null
          };
        })
        .filter(Boolean);
      const inGround = stillLaid.filter(l => !returnedIds.has(l.keepsake.recordId));
      const inGroundIds = new Set(inGround.map(l => l.keepsake.recordId));

      const dueReturns = keepsakes.filter(
        k => returnIsDue(k, today) && !returnedIds.has(k.recordId) && !inGroundIds.has(k.recordId)
      );

      const beds = [];
      for (let moon = 1; moon <= 13; moon += 1) {
        const span = anchorYear ? moonSpan(anchorYear, moon) : null;
        const past = isPastMoon(today, anchorYear, moon);
        const bedPlantings = plantingViews
          .filter(v => v.anchorYear === anchorYear && v.moon === moon)
          .map(v => ({
            ...v,
            past,
            /* The grade is spoken only once the turn has come;
             * a planting still inside its Moon is growing, and
             * the fold does not grade a growing thing. */
            grade: past ? v.turnGrade : null,
            canHarvest: Boolean(past && !v.harvested && v.witnessedDays >= HARVEST_WITNESS_MIN),
            goneToSeed: Boolean(past && !v.harvested && v.witnessedDays < HARVEST_WITNESS_MIN)
          }));

        /* Gathered seed: a tended planting of an earlier year,
         * in this same bed, whose seed no planting has taken up
         * yet. It heads this bed's table whenever the bed stands
         * open and unplanted — a gathered seed keeps for its
         * Moon, the way a found seed does, until it is planted
         * or the keeper chooses otherwise from the table. Like
         * the used-seed reading, this is derived, never written:
         * no record is made in the keeper's absence. */
        const seedBacks = plantingViews
          .filter(v =>
            v.moon === moon &&
            v.anchorYear != null &&
            anchorYear != null &&
            v.anchorYear < anchorYear &&
            !v.harvested &&
            v.turnGrade === "tended" &&
            !plantingViews.some(w => w.seedBackPlantingId === v.recordId)
          )
          .map(v => ({
            plantingId: v.recordId,
            cropId: v.cropId,
            cropName: v.cropName,
            method: v.method,
            anchorYear: v.anchorYear,
            witnessedDays: v.witnessedDays
          }));

        beds.push({
          moon,
          bedId: bedIdFor(moon),
          name: moonNames[moon - 1] ? `Moon ${moon} — ${moonNames[moon - 1]}` : `Moon ${moon}`,
          span,
          state: !today || !anchorYear
            ? "unknown"
            : isCurrentMoon(today, anchorYear, moon)
              ? "open"
              : isPastMoon(today, anchorYear, moon)
                ? "past"
                : "coming",
          plantings: bedPlantings,
          seedBacks,
          returnable: dueReturns.filter(
            k => k.moon === moon && isCurrentMoon(today, anchorYear, moon)
          )
        });
      }

      const openBed = beds.find(b => b.state === "open") || null;
      const moonWaiting = dueReturns.filter(
        k => !(openBed && k.moon === openBed.moon)
      );

      /* The Still Bed, folded: whether today is a still day,
       * what may be laid down (one keepsake of the year now
       * ending, and only if none has been laid in this still
       * cycle), what lies in the ground, and what is found
       * there. On a still day the found keepsakes stand at the
       * bed itself; on every later day, until their return is
       * written, they wait at the garden's head. */
      const stillDay = isStillDay(today);
      const dueStill = inGround.filter(l => stillReturnIsDue(l.laidYear, today));
      const still = {
        isStillDay: stillDay,
        laidThisCycle: stillDay && stillLaid.some(l => l.laidYear === anchorYear),
        eligible: stillDay
          ? keepsakes.filter(k =>
              k.anchorYear === anchorYear &&
              !returnedIds.has(k.recordId) &&
              !stillLaid.some(l => l.keepsake.recordId === k.recordId)
            )
          : [],
        inGround: inGround.map(l => ({
          keepsakeId: l.keepsake.recordId,
          cropId: l.keepsake.cropId,
          cropName: l.keepsake.cropName,
          moon: l.keepsake.moon,
          anchorYear: l.keepsake.anchorYear,
          laidYear: l.laidYear,
          laidCivilDate: l.laidCivilDate,
          due: dueStill.includes(l)
        })),
        dueFinds: stillDay
          ? dueStill.map(l => ({
              ...l.keepsake,
              laidYear: l.laidYear,
              laidCivilDate: l.laidCivilDate
            }))
          : []
      };
      const waitingReturns = stillDay
        ? moonWaiting
        : [
            ...moonWaiting,
            ...dueStill.map(l => ({
              ...l.keepsake,
              stillReturn: true,
              laidYear: l.laidYear,
              laidCivilDate: l.laidCivilDate
            }))
          ];

      /* The year's reading: thirteen lines, one per bed of the
       * year now ending — kept, flourished, tended, slept,
       * rested — read at the gate on the still days, when the
       * beds behind the keeper are that year's, complete. A bed
       * never planted rested. */
      const yearReading = stillDay
        ? beds.map(bed => {
            const planting = bed.plantings[0] || null;
            if (!planting) return { moon: bed.moon, outcome: "rested", cropName: null };
            if (planting.harvested) {
              const keep = keepsakes.find(k => k.plantingId === planting.recordId) || null;
              return {
                moon: bed.moon,
                outcome: keep && keep.grade === "flourished" ? "flourished" : "kept",
                cropName: planting.cropName
              };
            }
            return { moon: bed.moon, outcome: planting.turnGrade, cropName: planting.cropName };
          })
        : null;

      return {
        anchorYear,
        beds,
        keepsakes,
        seeds,
        waitingHarvests,
        waitingReturns,
        still,
        yearReading,
        openBed
      };
    }

    /* ------------------------- the Spark's finds ------------------ */

    function hashText(text) {
      let h = 2166136261;
      const s = String(text || "");
      for (let i = 0; i < s.length; i += 1) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return Math.abs(h);
    }

    /* The hidden-finds rule for the garden, computed from the
     * keeper's own record and the day: a keeper who holds fewer
     * than two found seeds is offered one readily (the layer's
     * early spawns); after that, a find rests on the day itself —
     * roughly one day in three — and never twice in a day. */
    function seedFindFor({ civilDate, seedsHeld = 0, lastSeedCivilDate = null } = {}) {
      if (!civilDate) return false;
      if (lastSeedCivilDate === civilDate) return false;
      if (seedsHeld < 2) {
        if (!lastSeedCivilDate) return true;
        return civilDate >= addDaysISO(lastSeedCivilDate, 3);
      }
      return hashText(`pattern-garden-seed:${civilDate}`) % 3 === 0;
    }

    /* ------------------------- record builders -------------------- */

    function baseRecord({ type, subtype, title, summary, temporal, extraTags, payload }) {
      return {
        type,
        subtype,
        title,
        summary: summary || "",
        temporal: temporal || {},
        tags: [RECORD_TAG, ...(extraTags || [])],
        provenance: {
          sourceType: "pattern-garden",
          sourceId: "garden.html",
          calculationAuthority: "PatternCalendar"
        },
        privacy: {
          visibility: "private",
          containsPersonalData: true,
          shareAllowed: false
        },
        payload: {
          patternGarden: payload
        }
      };
    }

    function buildPlantRecord(input = {}, temporal = null) {
      const moon = Math.floor(Number(input.moon) || 0);
      return baseRecord({
        type: EVENT_TYPE,
        subtype: PLANT_SUBTYPE,
        title: `Planted ${cleanText(input.cropName, 60) || "a crop"} in Moon ${moon}'s bed`,
        summary:
          "A planting in the Pattern Garden. The Moon keyed when its bed was open; the farm record keyed what went in. It grows on the days its keeper keeps.",
        temporal,
        extraTags: ["garden-planting"],
        payload: {
          version: 2,
          action: "plant",
          moon,
          anchorYear: Math.floor(Number(input.anchorYear) || 0) || null,
          cropId: cleanText(input.cropId, 60) || null,
          cropName: cleanText(input.cropName, 60) || null,
          method: cleanText(input.method, 20) || null,
          plantedCivilDate: cleanText(input.plantedCivilDate, 20) || null,
          foundSeed: Boolean(input.foundSeed),
          countyId: cleanText(input.countyId, 40) || null,
          countyName: cleanText(input.countyName, 60) || null,
          seedId: cleanText(input.seedId, 80) || null,
          /* Where this planting began, named in the record: a
           * gathered seed names the tended planting it was
           * gathered from, so its keepsake can one day say
           * "grown from your own gathered seed." */
          seedBackPlantingId: cleanText(input.seedBackPlantingId, 80) || null,
          provenance: input.seedBackPlantingId
            ? "gathered"
            : input.foundSeed
              ? "found"
              : "chosen"
        }
      });
    }

    function buildWitnessRecord(input = {}, temporal = null) {
      const moon = Math.floor(Number(input.moon) || 0);
      return baseRecord({
        type: EVENT_TYPE,
        subtype: WITNESS_SUBTYPE,
        title: `Witnessed Moon ${moon}'s bed`,
        summary:
          "One kept day in the Pattern Garden: the keeper stood at the bed and witnessed it. Kept days are what plantings grow on.",
        temporal,
        extraTags: ["garden-witness"],
        payload: {
          version: 1,
          action: "witness",
          moon,
          anchorYear: Math.floor(Number(input.anchorYear) || 0) || null,
          plantingId: cleanText(input.plantingId, 80) || null
        }
      });
    }

    function buildKeepsakeRecord(input = {}, temporal = null) {
      const moon = Math.floor(Number(input.moon) || 0);
      return baseRecord({
        type: KEEPSAKE_TYPE,
        subtype: KEEPSAKE_SUBTYPE,
        title: `Pattern Garden keepsake — ${cleanText(input.cropName, 60) || "a crop"}, Moon ${moon}`,
        summary:
          "A harvest kept in the keeper's Life Atlas: this planting was witnessed through its Moon and harvested at the Moon's turn. When the same Moon comes round next year, it returns to its keeper.",
        temporal,
        extraTags: ["garden-keepsake"],
        payload: {
          version: 2,
          action: "harvest",
          moon,
          anchorYear: Math.floor(Number(input.anchorYear) || 0) || null,
          cropId: cleanText(input.cropId, 60) || null,
          cropName: cleanText(input.cropName, 60) || null,
          plantingId: cleanText(input.plantingId, 80) || null,
          witnessedDays: Math.max(0, Math.floor(Number(input.witnessedDays) || 0)),
          foundSeed: Boolean(input.foundSeed),
          /* The turn's grade, written with the keepsake
           * (payload v2; v1 keepsakes read their grade back
           * from their witnessed count in the fold). A harvest
           * is kept or flourished — the line is 7, the honour
           * at 14. The planting's provenance rides along, so
           * the keepsake remembers how its planting began. */
          grade:
            cleanText(input.grade, 20) ||
            (Math.floor(Number(input.witnessedDays) || 0) >= GRADE_FLOURISH_MIN
              ? "flourished"
              : "kept"),
          provenance:
            cleanText(input.provenance, 20) ||
            (input.seedBackPlantingId ? "gathered" : input.foundSeed ? "found" : "chosen"),
          seedBackPlantingId: cleanText(input.seedBackPlantingId, 80) || null,
          status: "kept"
        }
      });
    }

    function buildSeedRecord(input = {}, temporal = null) {
      const moon = Math.floor(Number(input.moon) || 0);
      return baseRecord({
        type: EVENT_TYPE,
        subtype: SEED_SUBTYPE,
        title: `The Spark found a seed — ${cleanText(input.cropName, 60) || "a crop"}, Moon ${moon}`,
        summary:
          "A seed of the season, found by the keeper's Spark in the Pattern Garden as part of the hidden-finds layer. Plant it in the open bed and its keepsake, if earned, remembers where it came from.",
        temporal,
        extraTags: ["garden-seed"],
        payload: {
          version: 1,
          action: "seed-found",
          moon,
          anchorYear: Math.floor(Number(input.anchorYear) || 0) || null,
          cropId: cleanText(input.cropId, 60) || null,
          cropName: cleanText(input.cropName, 60) || null,
          usedPlantingId: null
        }
      });
    }

    function buildReturnRecord(input = {}, temporal = null) {
      const moon = Math.floor(Number(input.moon) || 0);
      return baseRecord({
        type: EVENT_TYPE,
        subtype: RETURN_SUBTYPE,
        title: `Returned with Moon ${moon} — ${cleanText(input.cropName, 60) || "a keepsake"}`,
        summary:
          "A Pattern Garden keepsake returned to its keeper as its Moon came round again, a full year on. The keepsake itself is untouched; this record marks its return.",
        temporal,
        extraTags: ["garden-return"],
        payload: {
          version: 1,
          action: "return",
          moon,
          anchorYear: Math.floor(Number(input.anchorYear) || 0) || null,
          keepsakeId: cleanText(input.keepsakeId, 80) || null,
          cropId: cleanText(input.cropId, 60) || null,
          cropName: cleanText(input.cropName, 60) || null
        }
      });
    }

    /**
     * The Still Bed's record (Nov 23, 2026 — the play redesign's
     * Ask 3, approved by Aaron with its fence): on a still day
     * the keeper lays one keepsake of the year now ending down
     * in the still ground. A planting of record, not of crop:
     * this record names the keepsake; the keepsake's own record
     * is never edited, moved, or deleted. What is laid down does
     * not grow, is not witnessed, cannot be harvested, and is
     * never lost — at the next still day, a full year on, it is
     * found, and its return is written beside it with the same
     * garden-return record the Moon returns use.
     *
     * The fence stands in the shape of the thing itself: this
     * record can only name a keepsake from the keeper's own
     * Atlas. There is no other kind of thing it can hold.
     */
    function buildStillRecord(input = {}, temporal = null) {
      const moon = Math.floor(Number(input.moon) || 0);
      return baseRecord({
        type: EVENT_TYPE,
        subtype: STILL_SUBTYPE,
        title: `Laid in the Still Bed — ${cleanText(input.cropName, 60) || "a keepsake"}`,
        summary:
          "On a still day, the keeper laid one keepsake of the year now ending down in the Still Bed — the garden's fourteenth place, unnumbered, open only on the Day Out of Time and the Deep Time Day. It does not grow and is never lost; at the next still day it will be found, and its return written beside it. The keepsake itself is untouched; this record marks the laying down.",
        temporal,
        extraTags: ["garden-still"],
        payload: {
          version: 1,
          action: "lay-down",
          moon,
          anchorYear: Math.floor(Number(input.anchorYear) || 0) || null,
          keepsakeId: cleanText(input.keepsakeId, 80) || null,
          cropId: cleanText(input.cropId, 60) || null,
          cropName: cleanText(input.cropName, 60) || null,
          laidCivilDate: cleanText(input.laidCivilDate, 20) || null
        }
      });
    }

    /* ------------------------- temporal (canonical) ---------------- */

    function coordinateForInstant(instant = new Date(), options = {}, patternCalendar = null) {
      const calendar =
        patternCalendar ||
        (typeof globalThis !== "undefined" ? globalThis.PatternCalendar : null);
      if (!calendar?.fromCivilDate) return null;
      const timeZone =
        options.timeZone ||
        (() => {
          try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone;
          } catch {
            return "UTC";
          }
        })();
      try {
        const conversion = calendar.fromCivilDate({
          date: instant instanceof Date ? instant : new Date(instant),
          timeZone,
          boundaryMode: options.boundaryMode || "sunset",
          sunsetTime: options.sunsetTime || "18:00"
        });
        return temporalFromConversion(conversion, instant);
      } catch {
        return null;
      }
    }

    function coordinateLabel(temporal) {
      if (!temporal) return "coordinate unavailable";
      if (temporal.outsideDay || temporal.patternDay === null) {
        return temporal.civilDate
          ? `${temporal.civilDate} · Day Out of Time · outside the 364-day count`
          : "Day Out of Time · outside the 364-day count";
      }
      const moon = temporal.moon != null ? `Moon ${temporal.moon}` : "Moon —";
      const day = temporal.moonDay != null ? `Day ${temporal.moonDay}` : "Day —";
      return `${moon} · ${day} · Pattern Day ${temporal.patternDay}`;
    }

    /* ------------------------- page wiring ------------------------ */

    let allRecords = [];
    let farmData = null;
    let state = null;
    let todayTemporal = null;
    let countyId = DEFAULT_COUNTY_ID;

    function readStoredCountyId() {
      try {
        return globalThis.localStorage?.getItem(COUNTY_STORAGE_KEY) || null;
      } catch { return null; }
    }

    function storeCountyId(id) {
      try {
        globalThis.localStorage?.setItem(COUNTY_STORAGE_KEY, id);
      } catch { /* the choice still holds for the session */ }
    }

    function moonNames() {
      try {
        const data = typeof globalThis !== "undefined" ? globalThis.PatternCalendarData : null;
        if (data && Array.isArray(data.moons)) return data.moons.map(m => m?.name || null);
      } catch { /* names are a courtesy */ }
      return [];
    }

    /* The farm files ride the packed road (the Living Site
     * strike, Dec 23, 2026): farm-western-wa and
     * farm-garden-teaching stand in the packed store, and
     * this reader fetched all three files plain — the garden
     * page's whole data weight, 224,691 B, on every visit.
     * The packed client loads on demand the house's way and
     * falls back to the plain file on any refusal, so a file
     * with no packed form (the homestead record) and an
     * older bundled copy both keep working exactly as
     * before. */
    let packedDataReady = null;
    function packedFetch(url) {
      if (typeof window === "undefined" || !window.document) return fetch(url);
      if (window.CodexPackedData) return window.CodexPackedData.fetch(url);
      if (!packedDataReady) {
        packedDataReady = new Promise((resolve) => {
          let done = false;
          const finish = () => { if (!done) { done = true; resolve(); } };
          try {
            let base = "";
            const tags = window.document.getElementsByTagName("script");
            for (let i = 0; i < tags.length; i++) {
              const m = /^(.*\/assets\/js\/)/.exec(tags[i].src || "");
              if (m) { base = m[1]; break; }
            }
            const s = window.document.createElement("script");
            s.src = base + "packed-data.js";
            s.onload = finish;
            s.onerror = finish;
            window.document.head.appendChild(s);
            setTimeout(finish, 1500);
          } catch { finish(); }
        });
      }
      return packedDataReady.then(() =>
        window.CodexPackedData ? window.CodexPackedData.fetch(url) : fetch(url));
    }

    async function loadFarm() {
      if (farmData) return farmData;
      try {
        const [west, home, guideFile] = await Promise.all([
          packedFetch("assets/data/farm-western-wa.json").then(r => (r.ok ? r.json() : null)),
          packedFetch("assets/data/farm-homestead-western-wa.json").then(r => (r.ok ? r.json() : null)),
          /* The teaching layer. Absent file, absent guides — the
           * garden plants exactly as before (this is also how an
           * older bundled copy of the garden keeps working until
           * the guides file reaches it). */
          packedFetch("assets/data/farm-garden-teaching.json").then(r => (r.ok ? r.json() : null)).catch(() => null)
        ]);
        const crops = [...((west && west.crops) || [])];
        /* Cover crops are real bed plantings too; the homestead
         * file's entries carry month-day sowing windows in their
         * own shape, read as fall-style windows. */
        for (const cc of (home && home.coverCrops) || []) {
          if (cc && cc.id && cc.name && cc.sowWindow) {
            crops.push({
              id: cc.id,
              name: cc.name,
              frostClass: "cover",
              purpose: cc.purpose || null,
              rateText: cc.rateText || null,
              rateSources: cc.sources || [],
              fall: { startMonthDay: cc.sowWindow.start, endMonthDay: cc.sowWindow.end, sources: cc.sources || [] }
            });
          }
        }
        const sourceNames = {};
        for (const file of [west, home, guideFile]) {
          for (const s of (file && file.sources) || []) {
            if (s && s.id) sourceNames[s.id] = s.name || s.title || s.id;
          }
        }
        const cropById = {};
        for (const crop of crops) if (crop && crop.id) cropById[crop.id] = crop;
        farmData = {
          crops,
          cropById,
          locations: (west && west.locations) || [],
          guides: (guideFile && guideFile.guides) || {},
          sourceNames
        };
      } catch {
        farmData = { crops: [], cropById: {}, locations: [], guides: {}, sourceNames: {} };
      }
      return farmData;
    }

    function location() {
      if (!farmData) return null;
      return farmData.locations.find(l => l.id === countyId) || farmData.locations[0] || null;
    }

    async function loadRecords() {
      const repository = await resolveRepository();
      if (!repository) return false;
      try {
        allRecords = await repository.query({});
        todayTemporal = coordinateForInstant(new Date());
        const keptDates = [
          ...new Set(
            allRecords.map(r => r?.temporal?.civilDate).filter(Boolean)
          )
        ];
        state = foldGarden({
          records: allRecords,
          keptDates,
          today: todayTemporal,
          moonNames: moonNames()
        });
        return true;
      } catch {
        return false;
      }
    }

    async function put(record) {
      const repository = await resolveRepository();
      if (!repository) return false;
      try {
        await repository.put(record);
        return true;
      } catch {
        return false;
      }
    }

    function setStatus(message) {
      if (typeof document === "undefined") return;
      const el = document.getElementById("garden-status");
      if (el) el.textContent = message;
    }

    function sourceLabel(ids) {
      if (!farmData) return "";
      const names = (ids || []).map(id => farmData.sourceNames[id] || id);
      return names.length ? `Sources: ${names.join("; ")}` : "";
    }

    function plantableNow() {
      const bed = state?.openBed;
      const loc = location();
      if (!bed || !bed.span || !loc || !farmData) return [];
      return plantableForSpan(farmData.crops, loc, bed.span);
    }

    /* ------------------------- the guides ------------------------ */

    let openGuideCropId = null;

    function guideFor(cropId) {
      if (!farmData || !cropId) return null;
      return farmData.guides[cropId] || null;
    }

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }

    /* One crop's full guide, in the keeper's chosen county. The
     * "when" is derived from the county record at render time —
     * never stored — so changing county re-derives the guide,
     * and a planting already written is never touched. The "how"
     * is the teaching record (farm-garden-teaching.json): every
     * field carries its sources, and the guide names them. */
    function renderGuide() {
      if (typeof document === "undefined") return;
      const host = document.getElementById("garden-guide");
      if (!host) return;
      host.replaceChildren();
      const crop = openGuideCropId && farmData ? farmData.cropById[openGuideCropId] : null;
      const guide = openGuideCropId ? guideFor(openGuideCropId) : null;
      if (!crop || !guide) {
        host.appendChild(el("p", "garden-guide-empty",
          "Choose “Growing guide” on a crop in the open bed — or on a planting in any bed — and its guide opens here."));
        return;
      }
      const loc = location();
      const usedSources = new Set();
      const take = field => {
        if (field && Array.isArray(field.sources)) for (const s of field.sources) usedSources.add(s);
      };

      const card = el("article", "garden-guide-card");
      const head = el("div", "garden-guide-head");
      head.appendChild(el("h3", null, `${crop.name} — growing guide`));
      const closeBtn = el("button", "garden-btn garden-btn-guide-close", "Close the guide");
      closeBtn.type = "button";
      closeBtn.addEventListener("click", () => {
        openGuideCropId = null;
        const select = document.getElementById("garden-guide-crop");
        if (select) select.value = "";
        renderGuide();
      });
      head.appendChild(closeBtn);
      card.appendChild(head);

      if (crop.purpose) card.appendChild(el("p", "garden-guide-purpose", crop.purpose));

      /* When — the county's dates, derived in the open. */
      const todayISO = todayTemporal?.civilDate || isoOf(new Date());
      const year = guideYearFor(crop, loc, todayISO);
      const when = loc ? guideWhenLines(crop, loc, year) : null;
      card.appendChild(el("h4", null, "When — your county's dates"));
      if (when) {
        card.appendChild(el("p", "garden-guide-county",
          `For ${when.county} — counted from ${when.station}: average last spring frost ` +
          `${longDate(when.lastSpringFrost)} · the safe line ${longDate(when.safeLastSpringFrost)} · ` +
          `first fall frost ${longDate(when.firstFallFrost)}. The dates below are for ${when.year}.`));
        const list = el("ul", "garden-guide-when");
        const dated = iso => {
          const text = longDate(iso);
          /* A window can open in the December before its season
           * (an early county's indoor starts) — name the year
           * whenever a date falls outside the guide's own. */
          return iso && Number(iso.slice(0, 4)) !== when.year ? `${text}, ${iso.slice(0, 4)}` : text;
        };
        for (const line of when.lines) {
          take(line);
          list.appendChild(el("li", null,
            `${line.methodLabel}: ${dated(line.start)} – ${dated(line.end)}`));
        }
        if (when.indoorLead) {
          take(when.indoorLead);
          list.appendChild(el("li", null,
            `Indoor starts run ${when.indoorLead.weeksMin}–${when.indoorLead.weeksMax} weeks before that last spring frost.`));
        }
        if (when.fallText) list.appendChild(el("li", null, when.fallText));
        card.appendChild(list);
        if (crop.daysToMaturity && crop.daysToMaturity.min) {
          take(crop.daysToMaturity);
          const d = crop.daysToMaturity;
          card.appendChild(el("p", "garden-guide-maturity",
            `About ${d.min === d.max ? d.min : `${d.min}–${d.max}`} days to harvest, ${d.basis || "from planting"}, by the farm record.`));
        }
      }
      card.appendChild(el("p", "garden-guide-fence",
        "The Moon opens the bed. These dates are the farm record's, counted from your county's frost record — no Moon line sets them."));

      const section = (title, rows) => {
        const filled = rows.filter(r => r && r.text);
        if (!filled.length) return;
        card.appendChild(el("h4", null, title));
        const list = el("ul", "garden-guide-rows");
        for (const row of filled) {
          take(row.field);
          const item = el("li", null);
          const label = el("strong", null, `${row.label}: `);
          item.append(label, document.createTextNode(row.text));
          list.appendChild(item);
        }
        card.appendChild(list);
      };
      const fieldText = field => (field && field.text ? field.text : null);

      section("How", [
        { label: "Depth", field: guide.depth, text: fieldText(guide.depth) },
        crop.rateText
          ? { label: "Seed", field: { sources: crop.rateSources }, text: `${crop.rateText} per the farm record.` }
          : null,
        { label: "Spacing", field: guide.spacing, text: fieldText(guide.spacing) },
        { label: "Germination", field: guide.germination, text: fieldText(guide.germination) },
        { label: "The work", field: guide.sowHow, text: fieldText(guide.sowHow) },
        { label: "Succession", field: guide.succession, text: fieldText(guide.succession) }
      ]);

      const companionText = guide.companions
        ? [
            guide.companions.good && guide.companions.good.length ? `Good neighbours: ${guide.companions.good.join(", ")}.` : null,
            guide.companions.avoid && guide.companions.avoid.length ? `Keep apart: ${guide.companions.avoid.join(", ")}.` : null
          ].filter(Boolean).join(" ") || null
        : null;
      section("Growing", [
        { label: "Sun", field: guide.sun, text: fieldText(guide.sun) },
        { label: "Soil", field: guide.soil, text: fieldText(guide.soil) },
        { label: "Water", field: guide.water, text: fieldText(guide.water) },
        { label: "Companions", field: guide.companions, text: companionText }
      ]);

      section("Harvest", [
        { label: "Signs", field: guide.harvest, text: fieldText(guide.harvest) },
        { label: "Storage", field: guide.storage, text: fieldText(guide.storage) }
      ]);

      section("Finishing", [
        { label: "Turning under", field: guide.termination, text: fieldText(guide.termination) }
      ]);

      if (Array.isArray(guide.troubles) && guide.troubles.length) {
        card.appendChild(el("h4", null, "Troubles — the ones this region meets"));
        const list = el("ul", "garden-guide-rows");
        for (const t of guide.troubles) {
          if (!t || !t.text) continue;
          take(t);
          const item = el("li", null);
          item.append(el("strong", null, `${t.name}: `), document.createTextNode(t.text));
          list.appendChild(item);
        }
        card.appendChild(list);
      }

      if (Array.isArray(guide.notes)) {
        for (const note of guide.notes) {
          if (note) card.appendChild(el("p", "garden-guide-note", note));
        }
      }

      const names = [...usedSources].map(id => (farmData.sourceNames || {})[id] || id);
      if (names.length) {
        card.appendChild(el("p", "garden-guide-sources", `Sources: ${names.join("; ")}`));
      }

      host.appendChild(card);
    }

    function openGuide(cropId) {
      openGuideCropId = cropId;
      const select = typeof document !== "undefined" ? document.getElementById("garden-guide-crop") : null;
      if (select) select.value = cropId;
      renderGuide();
      const host = typeof document !== "undefined" ? document.getElementById("garden-guide") : null;
      if (host && host.scrollIntoView) host.scrollIntoView({ block: "start" });
    }

    function guideButton(cropId) {
      const btn = el("button", "garden-btn garden-btn-guide", "Growing guide");
      btn.type = "button";
      btn.addEventListener("click", () => openGuide(cropId));
      return btn;
    }

    /* One harvest act, spoken from the bed card and from the
     * waiting shelf alike: the keepsake is stamped with the
     * planting's own Moon and year — a waiting harvest gathered
     * a year late still belongs to the year that grew it. */
    async function harvestPlanting(item, moon, anchorYear) {
      const ok = await put(
        buildKeepsakeRecord(
          {
            moon,
            anchorYear,
            cropId: item.cropId,
            cropName: item.cropName,
            plantingId: item.recordId,
            witnessedDays: item.witnessedDays,
            foundSeed: item.foundSeed,
            grade: item.grade || null,
            provenance: item.provenance || null,
            seedBackPlantingId: item.seedBackPlantingId || null
          },
          coordinateForInstant(new Date())
        )
      );
      if (ok) {
        notifyRecordsChanged({ source: "pattern-garden", kind: "keepsake" });
        await loadRecords();
        render();
        setStatus(`The ${item.cropName} keepsake is in your Life Atlas. It returns when Moon ${moon} comes round next year.`);
      } else setStatus("The harvest could not be written — the record is unavailable.");
    }

    /* The laying down: one still record naming the keepsake.
     * The keepsake's own record is never edited, moved, or
     * deleted — what lies in the Still Bed lies there by this
     * record alone, and leaves it the same way, by a return
     * record written when it is found. */
    async function layDownKeepsake(k) {
      const ok = await put(
        buildStillRecord(
          {
            moon: k.moon,
            anchorYear: state.anchorYear,
            keepsakeId: k.recordId,
            cropId: k.cropId,
            cropName: k.cropName,
            laidCivilDate: todayTemporal?.civilDate || null
          },
          coordinateForInstant(new Date())
        )
      );
      if (ok) {
        notifyRecordsChanged({ source: "pattern-garden", kind: "still" });
        await loadRecords();
        render();
        setStatus(`The ${k.cropName} keepsake lies in the Still Bed. At the next still day, a full year on, you will find it there.`);
      } else setStatus("The laying down could not be written — the record is unavailable.");
    }

    /* The still day's own name, from the calendar itself: the
     * Day Out of Time, or the Deep Time Day in a long year. */
    function stillDayName() {
      try {
        const conv = globalThis.PatternCalendar?.fromCivilDate?.({ date: new Date() });
        if (conv && !conv.insideCountedYear && conv.moonName) return conv.moonName;
      } catch { /* the plain name stands */ }
      return "Day Out of Time";
    }

    /* One return act, from the bed card and the waiting shelf
     * alike: the return record names the keepsake; the keepsake
     * itself is never edited. */
    async function welcomeReturn(k) {
      const ok = await put(
        buildReturnRecord(
          { moon: k.moon, anchorYear: state.anchorYear, keepsakeId: k.recordId, cropId: k.cropId, cropName: k.cropName },
          coordinateForInstant(new Date())
        )
      );
      if (ok) {
        notifyRecordsChanged({ source: "pattern-garden", kind: "return" });
        await loadRecords();
        render();
        setStatus(`The ${k.cropName} keepsake's return is written beside it in your Atlas.`);
      } else setStatus("The return could not be written — the record is unavailable.");
    }

    function render() {
      if (typeof document === "undefined" || !state) return;
      const coords = document.getElementById("garden-today-coords");
      if (coords) {
        coords.textContent = todayTemporal
          ? `${todayTemporal.civilDate || ""} · ${coordinateLabel(todayTemporal)}`
          : "Today's coordinate is unavailable";
      }
      const count = document.getElementById("garden-today-count");
      if (count) {
        count.textContent = state.openBed
          ? `Moon ${state.openBed.moon}'s bed is the open one — ${state.openBed.span.start} to ${state.openBed.span.end}.`
          : "No bed is open today — the Day Out of Time stands outside the Moons, and the garden rests with it.";
      }

      /* The Spark's seed find. */
      const findHost = document.getElementById("garden-seed-find");
      if (findHost) {
        findHost.replaceChildren();
        const offers = plantableNow();
        const lastSeed = state.seeds.length ? state.seeds[state.seeds.length - 1] : null;
        const found =
          todayTemporal &&
          offers.length &&
          seedFindFor({
            civilDate: todayTemporal.civilDate,
            seedsHeld: state.seeds.length,
            lastSeedCivilDate: lastSeed ? lastSeed.civilDate : null
          });
        if (found) {
          const pick = offers[Math.abs(hashText(todayTemporal.civilDate)) % offers.length];
          const p = document.createElement("p");
          p.textContent = `Your Spark has found a seed of the season: ${pick.name}. It belongs in Moon ${state.openBed.moon}'s bed.`;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "garden-btn";
          btn.textContent = "Keep the seed";
          btn.addEventListener("click", () => {
            void (async () => {
              const ok = await put(
                buildSeedRecord(
                  { moon: state.openBed.moon, anchorYear: state.anchorYear, cropId: pick.cropId, cropName: pick.name },
                  todayTemporal
                )
              );
              if (ok) {
                notifyRecordsChanged({ source: "pattern-garden", kind: "seed" });
                await loadRecords();
                render();
                setStatus(`The ${pick.name} seed is kept in your record. Plant it from the open bed's list.`);
              } else setStatus("The seed could not be kept — the record is unavailable.");
            })();
          });
          findHost.append(p, btn);
        }
      }

      /* The garden's head: what waits for the keeper's hand —
       * harvests earned in past years and returns that came due
       * while their Moon was not the open one. Nothing here is
       * gathered or welcomed by the page itself; the keeper's
       * hand does it, whenever it comes. */
      const waitHost = document.getElementById("garden-waiting");
      if (waitHost) {
        waitHost.replaceChildren();
        for (const item of state.waitingHarvests || []) {
          const row = document.createElement("p");
          row.className = "garden-waiting-row";
          const line = document.createElement("span");
          line.textContent =
            `A harvest is waiting: ${item.cropName}, from Moon ${item.moon}'s bed in ${item.anchorYear} — witnessed ${item.witnessedDays} days` +
            (item.grade === "flourished" ? ", and it flourished" : "") +
            ". It was earned at its Moon's turn and waits for your hand, however long the wait.";
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "garden-btn garden-btn-harvest";
          btn.textContent = `Gather the ${item.cropName} keepsake`;
          btn.addEventListener("click", () => { void harvestPlanting(item, item.moon, item.anchorYear); });
          row.append(line, btn);
          waitHost.appendChild(row);
        }
        for (const k of state.waitingReturns || []) {
          const row = document.createElement("p");
          row.className = "garden-waiting-row";
          const line = document.createElement("span");
          line.textContent = k.stillReturn
            ? `Your ${k.cropName} keepsake, laid in the Still Bed in ${k.laidYear}, was found at the still day, and its return still waits to be written. What was laid down in the stillness is met again in the stillness — or here, whenever your hand comes.`
            : `Your ${k.cropName} keepsake from ${k.anchorYear} came back with Moon ${k.moon} and is still waiting to be welcomed. A return is a meeting, and meetings here are not missed forever because a month was busy.`;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "garden-btn";
          btn.textContent = "Welcome it back";
          btn.addEventListener("click", () => { void welcomeReturn(k); });
          row.append(line, btn);
          waitHost.appendChild(row);
        }
      }

      /* The year's reading stands at the garden's head on the
       * still days only: the year now ending, read whole, bed
       * by bed — kept, flourished, tended, slept, rested. */
      const readingHost = document.getElementById("garden-year-reading");
      if (readingHost) {
        readingHost.replaceChildren();
        if (state.yearReading) {
          const head = document.createElement("p");
          head.className = "garden-reading-head";
          head.textContent = "The year's reading — the year now ending, bed by bed:";
          readingHost.appendChild(head);
          const list = document.createElement("ul");
          list.className = "garden-reading-list";
          for (const line of state.yearReading) {
            const li = document.createElement("li");
            li.textContent = line.cropName
              ? `Moon ${line.moon} — ${line.cropName}: ${line.outcome}.`
              : `Moon ${line.moon} — rested.`;
            list.appendChild(li);
          }
          readingHost.appendChild(list);
        }
      }

      /* The beds. */
      const host = document.getElementById("garden-beds");
      if (host) {
        host.replaceChildren();
        const loc = location();
        for (const bed of state.beds) {
          const card = document.createElement("article");
          card.className = "garden-bed" + (bed.state === "open" ? " garden-bed-open" : "");
          card.dataset.bedId = bed.bedId;

          const name = document.createElement("h3");
          name.textContent = bed.name;
          card.appendChild(name);

          const spanLine = document.createElement("p");
          spanLine.className = "garden-bed-tier";
          spanLine.textContent = bed.span
            ? `${bed.span.start} → ${bed.span.end} · ${bed.state === "open" ? "open now" : bed.state}`
            : bed.state;
          card.appendChild(spanLine);

          for (const planting of bed.plantings) {
            const line = document.createElement("p");
            line.className = "garden-bed-growth";
            line.textContent =
              `${planting.stageGlyph} ${planting.cropName} — ${planting.stageName} · witnessed ${planting.witnessedDays} day${planting.witnessedDays === 1 ? "" : "s"}` +
              (planting.provenance === "gathered"
                ? " · grown from your own gathered seed"
                : planting.foundSeed
                  ? " · from a found seed"
                  : "") +
              (planting.countyName ? ` · ground: ${planting.countyName}` : "") +
              (planting.harvested
                ? " · harvested — its keepsake is in your Atlas"
                : planting.goneToSeed
                  ? planting.grade === "slept"
                    ? " · slept — never witnessed; it went to seed in silence"
                    : " · went to seed at the Moon's turn — its seed is gathered back for this bed"
                  : "");
            card.appendChild(line);
            if (guideFor(planting.cropId)) card.appendChild(guideButton(planting.cropId));
            if (planting.canHarvest) {
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "garden-btn garden-btn-harvest";
              btn.textContent = `Harvest the ${planting.cropName} — keep its keepsake`;
              btn.addEventListener("click", () => { void harvestPlanting(planting, bed.moon, state.anchorYear); });
              card.appendChild(btn);
            }
          }

          for (const k of bed.returnable) {
            const note = document.createElement("p");
            note.className = "garden-bed-note";
            note.textContent = `Your ${k.cropName} keepsake from last year returns with this Moon.`;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "garden-btn";
            btn.textContent = "Welcome it back";
            btn.addEventListener("click", () => { void welcomeReturn(k); });
            card.append(note, btn);
          }

          if (bed.state === "open") {
            const witnessedToday = allRecords.some(
              r =>
                r.subtype === WITNESS_SUBTYPE &&
                (gardenPayload(r) || {}).moon === bed.moon &&
                (gardenPayload(r) || {}).anchorYear === state.anchorYear &&
                r.temporal?.civilDate === (todayTemporal && todayTemporal.civilDate)
            );
            const witnessBtn = document.createElement("button");
            witnessBtn.type = "button";
            witnessBtn.className = "garden-btn";
            witnessBtn.disabled = witnessedToday;
            witnessBtn.textContent = witnessedToday ? "Witnessed today ✓" : "Witness this bed today";
            witnessBtn.addEventListener("click", () => {
              void (async () => {
                const ok = await put(
                  buildWitnessRecord(
                    { moon: bed.moon, anchorYear: state.anchorYear, plantingId: bed.plantings[0]?.recordId || null },
                    coordinateForInstant(new Date())
                  )
                );
                if (ok) {
                  notifyRecordsChanged({ source: "pattern-garden", kind: "witness" });
                  /* The Ember purse (Build 1, Dec 1, 2026): this
                   * Witness act is the garden's record-kept
                   * tending act, and it pays +1 (first 3 paid per
                   * Pattern day) into the Whole Record's ledger —
                   * derived from the garden-witness records
                   * themselves, so it is paid once, ever, and
                   * never for a page view. */
                  try {
                    const Whole = globalThis.SparkWholeRecord;
                    const Core = globalThis.SparkCompanion;
                    if (Whole && Core && typeof Whole.syncEmberLedger === "function" &&
                        typeof Whole.gatherEmberActs === "function") {
                      let sparkRecord = null;
                      try {
                        const raw = globalThis.localStorage.getItem(Core.STORAGE_KEY);
                        sparkRecord = raw ? JSON.parse(raw) : null;
                      } catch { sparkRecord = null; }
                      const acts = await Whole.gatherEmberActs(globalThis, sparkRecord);
                      Whole.syncEmberLedger(globalThis.localStorage, Core, acts);
                    }
                  } catch { /* the purse rests; the witness stands */ }
                  await loadRecords();
                  render();
                  setStatus("Today is kept. What grows here grows on kept days.");
                } else setStatus("The witness could not be written — the record is unavailable.");
              })();
            });
            card.appendChild(witnessBtn);

            const choices = plantableNow();
            const unusedSeeds = state.seeds.filter(s => !s.used && s.moon === bed.moon);
            const seedBacks = bed.seedBacks || [];
            if (bed.plantings.length === 0 && (choices.length || seedBacks.length)) {
              const list = document.createElement("div");
              list.className = "garden-plant-choices";
              const head = document.createElement("p");
              head.textContent = loc
                ? `What belongs in this bed, from the farm record for ${loc.county} (${loc.anchor}):`
                : "What belongs in this bed, from the farm record:";
              list.appendChild(head);
              /* The button speaks the true remaining days, so a
               * late planting is a known choice, never a trap. */
              const daysLeft = daysRemainingInMoon(bed.span, todayTemporal?.civilDate || null);
              const remainText = daysLeft
                ? ` — ${daysLeft} day${daysLeft === 1 ? "" : "s"} of this Moon remain`
                : "";

              /* Gathered seed heads the table: a crop the keeper
               * tended in an earlier year, its seed gathered
               * back. It is planted by the same act as any table
               * choice, and its record names where it came from. */
              for (const back of seedBacks) {
                const match = choices.find(c => c.cropId === back.cropId);
                const row = document.createElement("p");
                row.className = "garden-plant-choice garden-plant-seedback";
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "garden-btn";
                btn.textContent = `Plant ${back.cropName} — from your own seed, gathered in ${back.anchorYear}${remainText}`;
                btn.addEventListener("click", () => {
                  void (async () => {
                    const ok = await put(
                      buildPlantRecord(
                        {
                          moon: bed.moon,
                          anchorYear: state.anchorYear,
                          cropId: back.cropId,
                          cropName: back.cropName,
                          method: match ? match.method : back.method,
                          plantedCivilDate: todayTemporal?.civilDate || null,
                          countyId: loc?.id || countyId,
                          countyName: loc?.county || null,
                          foundSeed: false,
                          seedId: null,
                          seedBackPlantingId: back.plantingId
                        },
                        coordinateForInstant(new Date())
                      )
                    );
                    if (ok) {
                      notifyRecordsChanged({ source: "pattern-garden", kind: "plant" });
                      await loadRecords();
                      render();
                      setStatus(`${back.cropName} is planted in Moon ${bed.moon}'s bed, from your own gathered seed. Witness the bed on the days you keep, and it grows.`);
                    } else setStatus("The planting could not be written — the record is unavailable.");
                  })();
                });
                const why = document.createElement("span");
                why.textContent =
                  ` Gathered back from a planting you tended in ${back.anchorYear} — tending is never wasted.` +
                  (match
                    ? ` ${match.methodLabel} window ${match.windowStart} → ${match.windowEnd}. ${sourceLabel(match.sources)}`
                    : "");
                row.append(btn, why);
                if (guideFor(back.cropId)) row.appendChild(guideButton(back.cropId));
                list.appendChild(row);
              }

              /* The whole table, grouped by method — nothing
               * silently withheld behind a cap, so a rich Moon
               * (the flood bed deals twenty-eight) reads at a
               * glance instead of hiding half its offers. */
              for (const method of ["indoor", "transplant", "sow", "fall"]) {
                const group = choices.filter(c => c.method === method);
                if (!group.length) continue;
                const groupHead = document.createElement("p");
                groupHead.className = "garden-plant-group";
                groupHead.textContent = METHOD_LABELS[method] || method;
                list.appendChild(groupHead);
                for (const choice of group) {
                  const row = document.createElement("p");
                  row.className = "garden-plant-choice";
                  const seed = unusedSeeds.find(s => s.cropId === choice.cropId);
                  const btn = document.createElement("button");
                  btn.type = "button";
                  btn.className = "garden-btn";
                  btn.textContent = `Plant ${choice.name} — ${choice.methodLabel.toLowerCase()}${remainText}`;
                  btn.addEventListener("click", () => {
                    void (async () => {
                      const ok = await put(
                        buildPlantRecord(
                          {
                            moon: bed.moon,
                            anchorYear: state.anchorYear,
                            cropId: choice.cropId,
                            cropName: choice.name,
                            method: choice.method,
                            plantedCivilDate: todayTemporal?.civilDate || null,
                            countyId: loc?.id || countyId,
                            countyName: loc?.county || null,
                            foundSeed: Boolean(seed),
                            seedId: seed ? seed.recordId : null
                          },
                          coordinateForInstant(new Date())
                        )
                      );
                      if (ok) {
                        notifyRecordsChanged({ source: "pattern-garden", kind: "plant" });
                        await loadRecords();
                        render();
                        setStatus(`${choice.name} is planted in Moon ${bed.moon}'s bed. Witness the bed on the days you keep, and it grows.`);
                      } else setStatus("The planting could not be written — the record is unavailable.");
                    })();
                  });
                  const why = document.createElement("span");
                  why.textContent =
                    ` ${choice.methodLabel} window ${choice.windowStart} → ${choice.windowEnd}. ${sourceLabel(choice.sources)}` +
                    (seed ? " Your Spark's found seed is of this crop." : "");
                  row.append(btn, why);
                  if (guideFor(choice.cropId)) row.appendChild(guideButton(choice.cropId));
                  list.appendChild(row);
                }
              }
              card.appendChild(list);
            } else if (bed.plantings.length === 0) {
              const none = document.createElement("p");
              none.className = "garden-bed-note";
              none.textContent = "The farm record names nothing to plant in this Moon's span for this county — the bed rests, honestly fallow.";
              card.appendChild(none);
            }
          }

          host.appendChild(card);
        }
      }

      /* The Still Bed, at the garden's foot: a fourteenth
       * place, not numbered among the thirteen. It stands here
       * on every day — what lies in it is never hidden — and it
       * opens only on the still days. Nothing grows here, no
       * crop is planted, and nothing about it is ever offered
       * anywhere else on the page. */
      const stillHost = document.getElementById("garden-still-body");
      if (stillHost && state.still) {
        stillHost.replaceChildren();
        const still = state.still;
        const stillLine = (text) => {
          const p = document.createElement("p");
          p.className = "garden-bed-note";
          p.textContent = text;
          stillHost.appendChild(p);
        };
        if (!still.isStillDay) {
          stillLine("The Still Bed opens only on the still days — the Day Out of Time, and the Deep Time Day beside it in a long year — and on no other day. Nothing grows here and no crop is ever asked of this ground; it is where one keepsake of a year may be laid down in the stillness, and found again a year on.");
          for (const l of still.inGround) {
            stillLine(`In the still ground: your ${l.cropName} keepsake, laid down on ${l.laidCivilDate || "a still day"}. It is not lost. You will find it at the next still day.`);
          }
        } else {
          stillLine(`Today is the ${stillDayName()} — a still day, outside the count. The thirteen beds rest, the year is read at the garden's head, and the Still Bed is open.`);
          for (const find of still.dueFinds) {
            const row = document.createElement("p");
            row.className = "garden-waiting-row";
            const line = document.createElement("span");
            line.textContent = `You find what you laid down in the stillness: your ${find.cropName} keepsake, laid on ${find.laidCivilDate || "last year's still day"}. Its return is written beside it, the way keepsakes return.`;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "garden-btn";
            btn.textContent = "Write its return";
            btn.addEventListener("click", () => { void welcomeReturn(find); });
            row.append(line, btn);
            stillHost.appendChild(row);
          }
          if (!still.laidThisCycle) {
            if (still.eligible.length) {
              stillLine("Lay one keepsake of the year now ending in the still ground. It will not grow, will not be witnessed, cannot be harvested, and will not be lost. At the next still day, a full year on, you will find it here.");
              for (const k of still.eligible) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "garden-btn";
                btn.textContent = `Lay the ${k.cropName} keepsake down`;
                btn.addEventListener("click", () => { void layDownKeepsake(k); });
                stillHost.appendChild(btn);
              }
            } else if (!still.dueFinds.length) {
              stillLine("No keepsake of the year now ending stands ready to be laid down, and the bed rests empty — which is also an honest stillness.");
            }
          } else {
            const laid = still.inGround.find(l => l.laidYear === state.anchorYear);
            stillLine(laid
              ? `Your ${laid.cropName} keepsake lies in the still ground. It will be found at the next still day.`
              : "A keepsake of this year lies in the still ground. It will be found at the next still day.");
          }
          for (const l of still.inGround) {
            if (!l.due && l.laidYear !== state.anchorYear) {
              stillLine(`In the still ground: your ${l.cropName} keepsake, laid down on ${l.laidCivilDate || "a still day"}. You will find it at the next still day.`);
            }
          }
        }
      }

      /* Keepsakes. */
      const keepHost = document.getElementById("garden-keepsakes");
      const keepEmpty = document.getElementById("garden-keepsakes-empty");
      if (keepHost) {
        keepHost.replaceChildren();
        for (const k of state.keepsakes) {
          const item = document.createElement("li");
          item.className = "garden-pass";
          const main = document.createElement("span");
          main.className = "garden-pass-main";
          main.textContent =
            `Keepsake — ${k.cropName}, from Moon ${k.moon}'s bed · harvested ${k.civilDate || "on an unstamped day"} · witnessed ${k.witnessedDays ?? "—"} days` +
            (k.grade === "flourished" ? " · flourished" : "") +
            (k.provenance === "gathered"
              ? " · grown from your own gathered seed"
              : k.foundSeed
                ? " · grown from a found seed"
                : "");
          const held = document.createElement("span");
          held.className = "garden-pass-held";
          held.textContent = "Kept on this device";
          item.append(main, held);
          keepHost.appendChild(item);
        }
        if (keepEmpty) keepEmpty.hidden = state.keepsakes.length > 0;
      }

      /* An open guide re-derives with the county in view. */
      renderGuide();
    }

    async function init() {
      if (typeof document === "undefined") return;
      const host = document.getElementById("garden-beds");
      if (!host) return;
      const countySelect = document.getElementById("garden-county");
      await loadFarm();
      if (farmData) countyId = resolveCountyId(farmData.locations, readStoredCountyId()) || DEFAULT_COUNTY_ID;
      if (countySelect && farmData) {
        countySelect.replaceChildren();
        for (const loc of farmData.locations) {
          const opt = document.createElement("option");
          opt.value = loc.id;
          opt.textContent = `${loc.county} — ${loc.anchor}`;
          if (loc.id === countyId) opt.selected = true;
          countySelect.appendChild(opt);
        }
        countySelect.addEventListener("change", () => {
          countyId = resolveCountyId(farmData.locations, countySelect.value) || DEFAULT_COUNTY_ID;
          storeCountyId(countyId);
          render();
          renderGuide();
        });
      }
      /* The guide library: every crop with a guide, openable in
       * any season — the teaching stands even when a bed rests. */
      const guideSelect = document.getElementById("garden-guide-crop");
      if (guideSelect && farmData) {
        guideSelect.replaceChildren();
        const blank = document.createElement("option");
        blank.value = "";
        blank.textContent = "Choose a crop to read its guide…";
        guideSelect.appendChild(blank);
        const guided = farmData.crops
          .filter(c => c && farmData.guides[c.id])
          .sort((a, b) => a.name.localeCompare(b.name));
        for (const crop of guided) {
          const opt = document.createElement("option");
          opt.value = crop.id;
          opt.textContent = crop.name;
          guideSelect.appendChild(opt);
        }
        guideSelect.addEventListener("change", () => {
          if (guideSelect.value) openGuide(guideSelect.value);
          else { openGuideCropId = null; renderGuide(); }
        });
      }
      const ok = await loadRecords();
      if (!ok) {
        host.innerHTML = "<p>The garden could not read your Life Atlas on this device. Your records are untouched; the beds return when the Atlas does.</p>";
        renderGuide();
        return;
      }
      render();
    }

    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => { void init(); });
      } else {
        void init();
      }
    }

    return {
      VERSION,
      STAGES,
      HARVEST_WITNESS_MIN,
      GRADE_FLOURISH_MIN,
      GRADES,
      gradeFor,
      daysRemainingInMoon,
      returnIsDue,
      isStillDay,
      stillReturnIsDue,
      SUBTYPES: Object.freeze({
        PLANT: PLANT_SUBTYPE,
        WITNESS: WITNESS_SUBTYPE,
        SEED: SEED_SUBTYPE,
        RETURN: RETURN_SUBTYPE,
        STILL: STILL_SUBTYPE,
        KEEPSAKE: KEEPSAKE_SUBTYPE
      }),
      moonSpan,
      bedIdFor,
      isPastMoon,
      isCurrentMoon,
      cropWindows,
      plantableForSpan,
      longDate,
      guideWhenLines,
      guideYearFor,
      DEFAULT_COUNTY_ID,
      COUNTY_STORAGE_KEY,
      resolveCountyId,
      METHOD_LABELS,
      stageFor,
      foldGarden,
      seedFindFor,
      buildPlantRecord,
      buildWitnessRecord,
      buildKeepsakeRecord,
      buildSeedRecord,
      buildReturnRecord,
      buildStillRecord,
      coordinateForInstant,
      coordinateLabel,
      isPatternRecord,
      gardenPayload
    };
  }
);
