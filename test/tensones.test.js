// Tens and ones: thousands of problems per tier, every step's equation holds,
// and the steps follow the method (tens first, then ones).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g1_tensones.js']);
const N = 3000;
const MINUS = '−';

// Evaluates + and − left to right, with "3 tens" and "4 ones" as numbers.
function side(t) {
  const v = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i + 1] === 'tens' || t[i + 1] === 'ten') { v.push(10 * t[i]); i++; continue; }
    if (t[i + 1] === 'ones' || t[i + 1] === 'one') { v.push(t[i]); i++; continue; }
    v.push(t[i]);
  }
  // Words side by side ("3 tens 4 ones") add up.
  let total = 0; let op = '+';
  for (const x of v) {
    if (x === '+' || x === MINUS) { op = x; continue; }
    total = op === '+' ? total + x : total - x;
    op = '+';
  }
  return total;
}
function holds(eq) {
  const i = eq.indexOf('=');
  return side(eq.slice(0, i)) === side(eq.slice(i + 1));
}

test('Tens and ones: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g1.tens_ones'];
  const kinds = { 1: ['build', 'split'], 2: ['build', 'split', 'moreLess'], 3: ['onesFirst', 'compare', 'moreLess', 'split'] };
  assert.strictEqual(MG.skills.byId('g1.tens_ones').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    let sameTens = 0; let compares = 0;
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, n, answer } = p.data;
      seen.add(form);
      assert.strictEqual(p.skill, 'g1.tens_ones');
      assert.ok(p.steps.length >= 2 && p.speak && p.prompt.question);
      assert.ok(n >= 11 && n <= (tier === 1 ? 40 : 99), `range ${n} at tier ${tier}`);
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        if (st.kind === 'number') {
          assert.ok(Number.isInteger(st.answer) && st.answer >= 0 && st.answer <= 99, `${st.id} answer ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          if (st.eq.includes('=')) assert.ok(holds(st.eq.map((t) => (t === '□' ? st.answer : t))), `${st.id}: ${st.eq.join(' ')} with ${st.answer}`);
        } else {
          assert.strictEqual(st.kind, 'choice');
          assert.ok(st.options.some((o) => o.id === st.correct));
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length, `${st.id} labels distinct`);
        }
      }
      if (form === 'compare') {
        compares++;
        const { m, greater } = p.data;
        assert.strictEqual(answer, greater ? Math.max(n, m) : Math.min(n, m));
        assert.strictEqual(p.solve.correct, String(answer));
        const tensSame = Math.floor(n / 10) === Math.floor(m / 10);
        if (tensSame) sameTens++;
        assert.strictEqual(p.steps[0].correct, tensSame ? 'same' : String(Math.max(n, m)));
        assert.strictEqual(p.steps.length, tensSame ? 3 : 2);
        assert.strictEqual(p.final.eq[1], n > m ? '>' : '<');
        continue;
      }
      assert.ok(holds(p.final.eq), `final ${p.final.eq.join(' ')}`);
      const last = p.steps[p.steps.length - 1];
      if (form === 'split') {
        assert.strictEqual(p.solve.correct, `${Math.floor(n / 10)}_${n % 10}`);
        assert.strictEqual(p.steps[0].answer, Math.floor(n / 10));
        assert.strictEqual(last.answer, n % 10);
      } else {
        assert.strictEqual(last.answer, answer, 'the last step is the answer');
        assert.strictEqual(p.solve.answer, answer);
      }
      if (form === 'build' || form === 'onesFirst') assert.strictEqual(answer, n);
      if (form === 'onesFirst') {
        assert.strictEqual(p.steps[0].correct, String(Math.floor(n / 10)));
        assert.ok(p.prompt.text.indexOf('ones') < p.prompt.text.indexOf('ten'), 'ones told first');
      }
      if (form === 'moreLess') {
        const { by, up } = p.data;
        assert.strictEqual(answer, up ? n + by : n - by);
        assert.ok(answer >= 10 && answer <= 99);
        // Only one digit changes.
        const changed = [Math.floor(n / 10) !== Math.floor(answer / 10), n % 10 !== answer % 10].filter(Boolean).length;
        assert.strictEqual(changed, 1);
        assert.strictEqual(p.steps[0].correct, by === 10 ? 'tens' : 'ones');
      }
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
    if (compares) assert.ok(sameTens / compares > 0.3, `same tens comes up (${sameTens} of ${compares})`);
  }
});
