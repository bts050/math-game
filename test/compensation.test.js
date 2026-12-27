// Mental math by compensation: thousands of problems per tier, every step's
// equation holds, and the steps follow the method.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g5_compensation.js']);
const MINUS = '−';
const N = 3000;

function side(t) {
  let v = t[0];
  for (let i = 1; i < t.length; i += 2) {
    const x = t[i + 1];
    v = t[i] === '+' ? v + x : t[i] === MINUS ? v - x : t[i] === '×' ? v * x : NaN;
  }
  return v;
}
function holds(eq) {
  const i = eq.indexOf('=');
  return side(eq.slice(0, i)) === side(eq.slice(i + 1));
}

test('Mental math by compensation: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g5.compensation'];
  const kinds = { 1: ['addNear', 'subNear'], 2: ['addRound', 'subRound'], 3: ['times', 'timesHundred'] };
  assert.strictEqual(MG.skills.byId('g5.compensation').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, answer } = p.data;
      seen.add(form);
      assert.strictEqual(p.skill, 'g5.compensation');
      assert.ok(holds(p.final.eq), `final ${p.final.eq.join(' ')}`);
      assert.ok(Number.isInteger(answer) && answer > 0 && answer < 100000, `answer ${answer}`);
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        if (st.kind === 'number') {
          assert.ok(Number.isInteger(st.answer) && st.answer >= 0);
          assert.ok(String(st.answer).length <= st.maxDigits, `${st.id}: keypad takes ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          assert.ok(holds(st.eq.map((t) => (t === '□' ? st.answer : t))), `${st.id}: ${st.eq.join(' ')} = ${st.answer}`);
        } else {
          assert.ok(st.options.some((o) => o.id === st.correct), `${st.id} correct option exists`);
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length);
          assert.ok(st.options.length >= 2);
        }
      }
      const byId = (id) => p.steps.find((s) => s.id === id);
      const R = Number(byId('near').correct);
      const [a, op, b] = p.final.eq;
      const near = op === '×' ? a : b;
      assert.ok(R % 10 === 0 && near !== R, 'a round number, not the number itself');
      const d = Math.abs(R - near);
      assert.ok(d >= 1 && d <= 4, 'close by');
      assert.ok(byId('near').options.every((o) => Number(o.label) === R || Math.abs(Number(o.label) - near) > d), 'the round number is the closest option');
      assert.strictEqual(byId('how_far').answer, d);
      assert.strictEqual(byId('sign').correct, byId('fix').eq[1]);
      // compensation goes the right way: work with R, then the fix gives the true answer
      assert.strictEqual(byId('fix').answer, answer);
      assert.strictEqual(p.steps[p.steps.length - 1].answer, answer);
      assert.strictEqual(p.solve.answer, answer);
      if (tier === 1) assert.ok([100, 1000].includes(R) && near < R);
      if (op === MINUS) assert.ok(answer > 0);
      assert.strictEqual(p.picture.kind, 'jump');
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});
