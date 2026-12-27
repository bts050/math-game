// Multiply and divide by tens: thousands of problems per tier, every step's
// equation holds, and the steps follow the method.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g5_tens.js']);
const N = 3000;

// Evaluates an equation of numbers with + × ÷ (left to right), = in the middle.
function side(t) {
  let v = t[0];
  for (let i = 1; i < t.length; i += 2) {
    const x = t[i + 1];
    v = t[i] === '+' ? v + x : t[i] === '×' ? v * x : t[i] === '÷' ? v / x : NaN;
  }
  return v;
}
function holds(eq) {
  const i = eq.indexOf('=');
  return side(eq.slice(0, i)) === side(eq.slice(i + 1));
}

test('Multiply and divide by tens: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g5.tens'];
  const kinds = { 1: ['mul10', 'div10'], 2: ['mulMult', 'divMult'], 3: ['mulBoth', 'divBoth'] };
  assert.strictEqual(MG.skills.byId('g5.tens').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, answer } = p.data;
      seen.add(form);
      assert.strictEqual(p.skill, 'g5.tens');
      assert.ok(p.steps.length >= 3, 'has process steps');
      assert.ok(holds(p.final.eq), `final ${p.final.eq.join(' ')}`);
      assert.ok(Number.isInteger(answer) && answer >= 2 && answer <= 9999999, `answer ${answer}`);
      const [a, op, by] = p.final.eq;
      assert.ok(a <= 999999 && by >= 10);
      if (tier === 1) assert.ok([10, 100, 1000].includes(by));
      if (tier >= 2) assert.ok(by % 10 === 0 && ![10, 100, 1000].includes(by), `${by} is a multiple, not a power, of ten`);
      if (tier === 3) assert.ok(a % 10 === 0, 'both numbers end in zero');
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        if (st.kind === 'number') {
          assert.ok(Number.isInteger(st.answer) && st.answer >= 0);
          assert.ok(String(st.answer).length <= (st.maxDigits || 3), `${st.id}: keypad takes ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          const filled = st.eq.map((t) => (t === '□' ? st.answer : t));
          if (st.eq.includes('=')) assert.ok(holds(filled), `${st.id}: ${filled.join(' ')}`);
        } else {
          assert.strictEqual(st.kind, 'choice');
          assert.ok(st.options.some((o) => o.id === st.correct));
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length);
        }
      }
      assert.strictEqual(p.steps[p.steps.length - 1].answer, answer, 'the last step is the answer');
      assert.strictEqual(p.solve.answer, answer);
      const byId = (id) => p.steps.find((s) => s.id === id);
      if (byId('zeros')) assert.strictEqual(byId('zeros').answer, String(byId('zeros').eq[0]).match(/0*$/)[0].length);
      if (byId('shift')) assert.strictEqual(byId('shift').correct, `${op === '×' ? 'L' : 'R'}${String(by).length - 1}`);
      assert.strictEqual(p.picture.kind, 'placevalue');
      assert.ok(!JSON.stringify(p.picture).includes(`"${answer}"`));
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});

test('big numbers get commas, everything else is left alone', () => {
  assert.strictEqual(MG.util.bigNum(72000), '72,000');
  assert.strictEqual(MG.util.bigNum('1240000'), '1,240,000');
  assert.strictEqual(MG.util.bigNum(4800), 4800);
  assert.strictEqual(MG.util.bigNum('×'), '×');
});
