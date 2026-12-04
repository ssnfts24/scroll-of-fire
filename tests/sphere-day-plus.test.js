const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const renderer = fs.readFileSync(
  'docs/assets/js/sphere/living-time-sphere-renderer-3d.js',
  'utf8'
);

const labels = fs.readFileSync(
  'docs/assets/js/sphere/living-time-sphere-label-manager.js',
  'utf8'
);

const css = fs.readFileSync(
  'docs/assets/css/living-time-sphere.css',
  'utf8'
);

const sphere = fs.readFileSync(
  'docs/living-time-sphere.html',
  'utf8'
);

const armillaryCss = fs.readFileSync(
  'docs/assets/css/sphere-armillary.css',
  'utf8'
);

test('day-plus: the renderer stands the selected day\'s own card from its marker', () => {
  assert.match(
    renderer,
    /_semanticTargetFromObject\("selected-day", "Selected Day", _objects\.selectedDayMarker, \{ kind: "selected-day", priority: 99, showDistance: 5\.4, resetDistance: 5\.85, detail: selectedDetail, pinned: true, selected: true, moon: selectedMoon \|\| null \}\)/
  );
});

test('day-plus: the selected-day card is one card, not a swarm — it rides the marker that hides on today', () => {
  // _semanticTargetFromObject returns null for a hidden object, and
  // the selected marker is hidden exactly when the selected day is
  // today (B7.60 pair law), so the card can never duplicate the
  // live-today card.
  assert.match(
    renderer,
    /function _semanticTargetFromObject\(id, label, object, options = \{\}\) \{\s*if \(!object\?\.position \|\| object\.visible === false\) return null;/
  );
});

test('day-plus: the live-today target knows when today is the selected day', () => {
  assert.match(
    renderer,
    /_semanticTargetFromObject\("live-today", "Today", _objects\.todayMarker, \{ kind: "pattern-day", priority: 97, showDistance: 5\.4, resetDistance: 5\.85, detail: todayDetail, selected: selectedMatchesToday \}\)/
  );
});

test('day-plus: the + Schedule visibility rule covers the selected day in both its dresses', () => {
  assert.match(
    labels,
    /target\.id ===\s*"selected-day"[\s\S]*target\.kind ===\s*"moon"\s*&& target\.selected[\s\S]*target\.kind ===\s*"pattern-day"\s*&& target\.selected/
  );
});

test('day-plus: the button\'s click guard matches the visibility rule', () => {
  assert.match(
    labels,
    /current\?\.id ===\s*"selected-day"[\s\S]*current\?\.kind ===\s*"moon"\s*&& current\?\.selected[\s\S]*current\?\.kind ===\s*"pattern-day"\s*&& current\?\.selected/
  );
});

test('day-plus: the button still opens the standing planner road, pre-set by the cursor', () => {
  // The B7.58 road is untouched: cursor date authority, the pending
  // request, the event, and the Living Planner opening on that day.
  assert.match(labels, /__SOF_PENDING_SCHEDULE_DAY__/);
  assert.match(labels, /"sof:sphere-schedule-selected-day"/);
  assert.match(labels, /"living-planner-open"/);
  assert.match(labels, /textContent =\s*"\+ Schedule"/);
});

test('day-plus: the today card\'s button is a live button (B7.61 exception)', () => {
  assert.match(
    css,
    /\.sphere-semantic-label\[data-semantic-id="selected-day"\] button,\s*\.sphere-semantic-label\[data-semantic-id="live-today"\] button,/
  );
  assert.match(
    css,
    /\.sphere-semantic-label\[data-semantic-id="selected-day"\] \.sphere-semantic-label-schedule,\s*\.sphere-semantic-label\[data-semantic-id="live-today"\] \.sphere-semantic-label-schedule,/
  );
});

test('day-plus: the frame sheet\'s stand-down lifts for the day\'s own cards only', () => {
  // The armillary sheet stood every card's + Schedule down in the
  // frame (display: none !important) — the layer the first probe
  // found still hiding the button after the manager unhid it.
  // The scoped rule keeps the stand-down for every other card.
  assert.match(
    armillaryCss,
    /\.sphere-semantic-label:not\(\[data-semantic-id="selected-day"\]\):not\(\[data-semantic-id="live-today"\]\)\s*\.sphere-semantic-label-schedule \{\s*display: none !important;/
  );
  assert.doesNotMatch(
    armillaryCss,
    /html\.living-time-sphere-page \.sphere-semantic-label-schedule \{\s*display: none !important;/
  );
});

test('day-plus: the page carries the build\'s cache stamps on the touched files only', () => {
  const stamped = sphere.split('\n').filter((line) => line.includes('dp=20261203-1'));
  assert.equal(stamped.length, 5, 'stylesheet, renderer preload + script, label-manager script, armillary sheet');
  for (const line of stamped) {
    assert.ok(
      line.includes('living-time-sphere.css')
        || line.includes('living-time-sphere-renderer-3d.js')
        || line.includes('living-time-sphere-label-manager.js')
        || line.includes('sphere-armillary.css'),
      `dp stamp on an untouched file: ${line.slice(0, 120)}`
    );
  }
});
