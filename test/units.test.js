// Units method (grade 5) and the bar-model engine: thousands of generated
// problems per tier, checked against the story's own numbers.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/bars.js', 'js/templates/shared.js', 'js/templates/g5_units.js']);
const tpl = MG.templates['g5.units_method'];
const N = 2000;

// Arithmetic left to right: [475, '÷', 5] → 95. Words ('units') are skipped.
function evalSide(tokens) {
  const t = tokens.filter((x) => typeof x === 'number' || ['+', '−', '×', '÷'].includes(x));
  let v = t[0];
  for (let i = 1; i < t.length; i += 2) {
    const n = t[i + 1];
    v = t[i] === '+' ? v + n : t[i] === '−' ? v - n : t[i] === '×' ? v * n : v / n;
  }
  return v;
}

// "5 units → 547 − 72 = □": the part after → must work out to the box.
function checkNumberStep(st) {
  assert.ok(Number.isInteger(st.answer) && st.answer > 0 && st.answer < 10000, `${st.id} answer ${st.answer}`);
  assert.ok(String(st.answer).length <= (st.maxDigits || 3), `${st.id} answer fits the keypad`);
  assert.strictEqual(st.eq.filter((t) => t === '□').length, 1, `${st.id} has one box`);
  const filled = st.eq.map((t) => (t === '□' ? st.answer : t));
  const after = filled.includes('→') ? filled.slice(filled.indexOf('→') + 1) : filled;
  const eq = after.indexOf('=');
  if (eq > 0) assert.strictEqual(evalSide(after.slice(0, eq)), evalSide(after.slice(eq + 1)), `${st.id}: ${filled.join(' ')}`);
}

function check(p, tier) {
  assert.strictEqual(p.skill, 'g5.units_method');
  assert.strictEqual(p.tier, tier);
  assert.ok(p.speak && p.prompt.text && p.prompt.question);
  const steps = Object.fromEntries(p.steps.map((s) => [s.id, s]));
  assert.strictEqual(p.steps[0].kind, 'bars', 'starts by drawing the bars');
  for (const st of [...p.steps, p.solve]) {
    assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
    if (st.kind === 'number') checkNumberStep(st);
    if (st.kind === 'tiles') {
      assert.ok(st.answer.every((n) => st.tiles.includes(n)), 'answer tile offered');
      assert.strictEqual(new Set(st.tiles).size, st.tiles.length, 'tiles distinct');
    }
  }

  const bars = steps.bars;
  const rows = bars.rows;
  assert.strictEqual(new Set(rows.map((r) => r.name)).size, rows.length, 'names distinct');
  for (const r of rows) assert.ok(r.units >= 1 && r.units <= bars.maxUnits, `${r.name} units fit the + button`);
  assert.strictEqual(bars.extras, rows.some((r) => r.extras > 0));

  const U = steps.one_unit.answer;
  const d = p.data;
  assert.strictEqual(U, d.unit, '1 unit is the unit the story was made from');
  const unitsAll = rows.reduce((n, r) => n + r.units, 0);
  const k = d.k || 0;
  const extraAll = rows.reduce((n, r) => n + r.extras, 0) * k;

  // The bars must agree with the story.
  if (d.type === 'timesDiff') {
    assert.strictEqual((rows[0].units - rows[1].units) * U, d.value);
    assert.strictEqual(steps.units.answer, rows[0].units - rows[1].units);
  } else {
    const total = d.value ?? d.total;
    assert.strictEqual(unitsAll * U + extraAll, total, 'units and extra pieces make the total');
    assert.strictEqual(steps.units.answer, unitsAll, 'units altogether');
    assert.ok(p.prompt.text.includes(String(total)), 'the story states the total');
  }

  // The answer is the asked row's value (one item for the price problems).
  let expected;
  if (d.type === 'prices') expected = d.ask === undefined ? null : (rows[0].name.toLowerCase().startsWith(d.ask) ? U + k : U);
  else {
    const askRow = bars.model.rows.find((r) => r.ask);
    const r = rows.find((x) => x.name === askRow.name);
    expected = r.units * U + r.extras * k;
  }
  assert.strictEqual(p.data.answer, expected, `answer for ${d.type}`);
  assert.strictEqual(p.solve.answer, expected);
  assert.strictEqual(p.final.eq[0], expected);
  assert.strictEqual(p.steps[p.steps.length - 1].answer, expected, 'the last step reaches the answer');
  assert.strictEqual(bars.model.rows.filter((r) => r.ask).length, 1, 'one row is asked');

  // The model draws.
  const svg = MG.bars.svg(bars.model);
  assert.match(svg, /^<svg class="bars/);
  assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), 'no broken numbers in the drawing');
  JSON.parse(JSON.stringify(p));
}

for (const tier of [1, 2, 3]) {
  test(`Units method: tier ${tier} makes good problems`, () => {
    const types = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      check(p, tier);
      types.add(p.data.type);
    }
    const want = { 1: ['timesTotal', 'timesDiff'], 2: ['three', 'chain'], 3: ['more', 'prices'] }[tier];
    for (const t of want) assert.ok(types.has(t), `tier ${tier} makes ${t} problems`);
  });
}

test('Units method is ready and registered', () => {
  assert.strictEqual(MG.skills.byId('g5.units_method').status, 'ready');
  assert.strictEqual(tpl.tiers, 3);
});

test('bar engine: widths, re-split segments and brackets', () => {
  const row = { name: 'A', units: 3, extras: 2, extraW: 0.5 };
  assert.strictEqual(MG.bars.widthOf(row), 4);
  assert.strictEqual(MG.bars.segmentsOf(row).filter((s) => s.kind === 'extra').length, 2);
  // "5/9, then 5/8 of the rest": 5 shaded units, then the 4 left split into 8
  const svg = MG.bars.svg({ rows: [{ name: 'Stock', segments: [{ w: 5, shade: true, sub: 5 }, { w: 4, sub: 8 }] }], total: { label: '?' } });
  assert.strictEqual((svg.match(/class="sub"/g) || []).length, 4 + 7, 'sub-lines for both splits');
  assert.match(svg, /class="brace"/);
  const diff = MG.bars.svg({ rows: [{ name: 'A', units: 3 }, { name: 'B', units: 1 }], diff: { label: 48, from: 1, to: 3 } });
  assert.match(diff, />48</);
  assert.match(MG.bars.svg({ rows: [{ name: 'Empty', units: 0 }] }), /class="empty"/);
});
